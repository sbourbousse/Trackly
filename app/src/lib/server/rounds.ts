import { and, asc, desc, eq, inArray, isNotNull, isNull, max, ne, sql } from 'drizzle-orm';
import { APP_URL } from '$app/env/private';
import { formatTime } from '#lib/format.ts';
import { db } from './db';
import { businesses, deliveries, drivers, rounds } from './db/schema';
import { estimateArrivals, type Point } from './eta';
import { bestOrder, routeKm } from './order.ts';
import { sendSms } from './notify';
import { hashToken, newToken } from './tokens';

/*
 * Toutes les fonctions qui reçoivent un businessId filtrent dessus : c'est la seule
 * barrière entre les données de deux commerçants. Ne jamais lire une tournée ou une
 * livraison par son seul identifiant depuis l'espace commerçant.
 */

export type Delivery = typeof deliveries.$inferSelect;

export async function activeDrivers(businessId: string) {
	return db
		.select()
		.from(drivers)
		.where(and(eq(drivers.businessId, businessId), isNull(drivers.archivedAt)))
		.orderBy(asc(drivers.createdAt));
}

/** Les tournées d'un jour, avec leur livreur et leurs livraisons dans l'ordre. */
export async function loadDay(businessId: string, day: string) {
	const roundRows = await db
		.select({ round: rounds, driver: drivers })
		.from(rounds)
		.innerJoin(drivers, eq(drivers.id, rounds.driverId))
		.where(and(eq(rounds.businessId, businessId), eq(rounds.day, day)))
		.orderBy(asc(drivers.createdAt));

	const ids = roundRows.map((r) => r.round.id);
	const stops = ids.length
		? await db
				.select()
				.from(deliveries)
				.where(and(eq(deliveries.businessId, businessId), inArray(deliveries.roundId, ids)))
				.orderBy(asc(deliveries.position))
		: [];

	// Une tournée vidée (livraisons déplacées ou supprimées) n'est plus affichée.
	return roundRows
		.map(({ round, driver }) => ({
			...round,
			driver,
			deliveries: stops.filter((d) => d.roundId === round.id)
		}))
		.filter((r) => r.deliveries.length > 0);
}

/** Une livraison du commerçant, avec le jour et le livreur de sa tournée. */
export async function loadDelivery(businessId: string, deliveryId: string) {
	const [row] = await db
		.select({ delivery: deliveries, day: rounds.day, driverId: rounds.driverId, roundStatus: rounds.status })
		.from(deliveries)
		.innerJoin(rounds, eq(rounds.id, deliveries.roundId))
		.where(and(eq(deliveries.id, deliveryId), eq(deliveries.businessId, businessId)));
	return row ?? null;
}

/**
 * Modifie une livraison encore à faire. Si le jour ou le livreur change, elle passe en fin
 * de l'autre tournée et devra être annoncée à nouveau au client.
 */
export async function updateDelivery(
	businessId: string,
	deliveryId: string,
	values: {
		customerName: string;
		address: string;
		lat: number | null;
		lng: number | null;
		phone: string | null;
		note: string | null;
		day: string;
		driverId: string;
	}
) {
	const current = await loadDelivery(businessId, deliveryId);
	if (!current || current.delivery.status !== 'todo') return false;
	const { day, driverId, ...fields } = values;
	const moving = day !== current.day || driverId !== current.driverId;
	const target = moving ? await findOrCreateRound(businessId, day, driverId) : null;
	const phoneChanged = (fields.phone ?? '') !== (current.delivery.phone ?? '');
	await db
		.update(deliveries)
		.set({
			...fields,
			...(target ? { roundId: target.id, position: await nextPosition(target.id), etaAt: null } : {}),
			...(moving || phoneChanged ? { notifiedAt: null } : {})
		})
		.where(and(eq(deliveries.id, deliveryId), eq(deliveries.businessId, businessId)));
	await roundChanged(current.delivery.roundId);
	if (target) await roundChanged(target.id);
	return true;
}

/**
 * Remet les livraisons à faire d'une tournée dans l'ordre le plus court (à vol d'oiseau),
 * depuis le départ ou le dernier point connu du livreur. Les livraisons sans coordonnées
 * passent à la fin. Renvoie les km gagnés, ou null si la tournée est introuvable.
 */
export async function optimizeRound(businessId: string, roundId: string) {
	const [row] = await db
		.select({ round: rounds, business: businesses })
		.from(rounds)
		.innerJoin(businesses, eq(businesses.id, rounds.businessId))
		.where(and(eq(rounds.id, roundId), eq(rounds.businessId, businessId)));
	if (!row || row.round.status === 'finished') return null;

	const stops = await db.select().from(deliveries).where(eq(deliveries.roundId, roundId)).orderBy(asc(deliveries.position));
	const done = stops.filter((s) => s.status !== 'todo');
	const todo = stops.filter((s) => s.status === 'todo');
	const located = todo.filter((s) => s.lat != null && s.lng != null) as Array<Delivery & Point>;
	const unlocated = todo.filter((s) => s.lat == null || s.lng == null);

	const from = row.round.status === 'started' ? await lastKnownPoint(roundId, row.business) : depot(row.business);
	const ordered = bestOrder(from, located);
	const savedKm = routeKm(from, located) - routeKm(from, ordered);

	await db.transaction(async (tx) => {
		for (const [i, stop] of [...done, ...ordered, ...unlocated].entries()) {
			await tx.update(deliveries).set({ position: i + 1 }).where(eq(deliveries.id, stop.id));
		}
	});
	await roundChanged(roundId);
	return { savedKm, unlocated: unlocated.length };
}

export async function findOrCreateRound(businessId: string, day: string, driverId: string) {
	await db.insert(rounds).values({ businessId, day, driverId }).onConflictDoNothing();
	const [round] = await db
		.select()
		.from(rounds)
		.where(and(eq(rounds.businessId, businessId), eq(rounds.day, day), eq(rounds.driverId, driverId)));
	return round;
}

export async function nextPosition(roundId: string): Promise<number> {
	const [row] = await db
		.select({ last: max(deliveries.position) })
		.from(deliveries)
		.where(eq(deliveries.roundId, roundId));
	return (row?.last ?? 0) + 1;
}

/** Échange une livraison avec sa voisine (direction -1 : plus tôt, +1 : plus tard). */
export async function moveDelivery(businessId: string, deliveryId: string, direction: -1 | 1) {
	const roundId = await db.transaction(async (tx) => {
		const [stop] = await tx
			.select()
			.from(deliveries)
			.where(and(eq(deliveries.id, deliveryId), eq(deliveries.businessId, businessId)));
		if (!stop || stop.status !== 'todo') return;
		const siblings = await tx
			.select()
			.from(deliveries)
			.where(eq(deliveries.roundId, stop.roundId))
			.orderBy(asc(deliveries.position));
		const i = siblings.findIndex((s) => s.id === stop.id);
		const other = siblings[i + direction];
		if (!other || other.status !== 'todo') return;
		await tx.update(deliveries).set({ position: other.position }).where(eq(deliveries.id, stop.id));
		await tx.update(deliveries).set({ position: stop.position }).where(eq(deliveries.id, other.id));
		return stop.roundId;
	});
	if (roundId) await roundChanged(roundId);
}

export async function removeDelivery(businessId: string, deliveryId: string) {
	const [removed] = await db
		.delete(deliveries)
		.where(
			and(eq(deliveries.id, deliveryId), eq(deliveries.businessId, businessId), eq(deliveries.status, 'todo'))
		)
		.returning({ roundId: deliveries.roundId });
	if (removed) await roundChanged(removed.roundId);
}

/**
 * Crée un nouveau lien pour le livreur (l'ancien cesse de fonctionner) et passe la tournée
 * à « envoyée ». Renvoie le lien en clair : c'est le seul moment où il est connu.
 */
export async function issueDriverLink(businessId: string, roundId: string) {
	const token = newToken();
	const [round] = await db
		.update(rounds)
		.set({
			driverTokenHash: hashToken(token),
			status: sql`case when ${rounds.status} = 'draft' then 'sent'::round_status else ${rounds.status} end`,
			sentAt: new Date()
		})
		.where(and(eq(rounds.id, roundId), eq(rounds.businessId, businessId)))
		.returning();
	if (!round) return null;
	return { round, url: `${APP_URL}/l/${token}` };
}

/** La tournée ouverte par un lien de livreur, avec tout ce qu'il lui faut. */
export async function loadRoundForDriver(token: string) {
	const [row] = await db
		.select({ round: rounds, driver: drivers, business: businesses })
		.from(rounds)
		.innerJoin(drivers, eq(drivers.id, rounds.driverId))
		.innerJoin(businesses, eq(businesses.id, rounds.businessId))
		.where(eq(rounds.driverTokenHash, hashToken(token)));
	if (!row) return null;
	const stops = await db
		.select()
		.from(deliveries)
		.where(eq(deliveries.roundId, row.round.id))
		.orderBy(asc(deliveries.position));
	return { ...row, deliveries: stops };
}

function depot(business: { lat: number | null; lng: number | null }): Point | null {
	return business.lat != null && business.lng != null ? { lat: business.lat, lng: business.lng } : null;
}

/** Recalcule l'heure d'arrivée des livraisons restantes, à partir d'un point et d'une heure. */
async function refreshEtas(roundId: string, from: Point | null, at: Date) {
	const todo = await db
		.select()
		.from(deliveries)
		.where(and(eq(deliveries.roundId, roundId), eq(deliveries.status, 'todo')))
		.orderBy(asc(deliveries.position));
	const etas = estimateArrivals(from, at, todo);
	for (const [i, stop] of todo.entries()) {
		await db.update(deliveries).set({ etaAt: etas[i] }).where(eq(deliveries.id, stop.id));
	}
	return todo.map((stop, i) => ({ ...stop, etaAt: etas[i] }));
}

/** Prévient par SMS les clients de la tournée qui ont un numéro et n'ont pas encore été prévenus. */
async function notifyCustomers(businessName: string, todo: Delivery[]) {
	for (const stop of todo) {
		if (!stop.phone || stop.notifiedAt) continue;
		const when = stop.etaAt ? `vers ${formatTime(stop.etaAt)}` : "aujourd'hui";
		const sent = await sendSms(stop.phone, `${businessName} : votre livraison arrive ${when}. Suivez-la : ${APP_URL}/s/${stop.trackingCode}`);
		// SMS raté : notifiedAt reste vide, il sera retenté au prochain changement de la tournée.
		if (sent) await db.update(deliveries).set({ notifiedAt: new Date() }).where(eq(deliveries.id, stop.id));
	}
}

/**
 * Dernier point connu du livreur : son dernier arrêt validé, sinon le départ.
 * Pas de suivi GPS continu (décidé le 2026-12-21) : peu fiable depuis une page web, et
 * encadré par la CNIL pour des salariés, pour un bénéfice faible.
 */
async function lastKnownPoint(roundId: string, business: { lat: number | null; lng: number | null }): Promise<Point | null> {
	const [lastStop] = await db
		.select({ lat: deliveries.lat, lng: deliveries.lng })
		.from(deliveries)
		.where(and(eq(deliveries.roundId, roundId), ne(deliveries.status, 'todo'), isNotNull(deliveries.lat), isNotNull(deliveries.doneAt)))
		.orderBy(desc(deliveries.doneAt))
		.limit(1);
	return lastStop?.lat != null && lastStop.lng != null ? { lat: lastStop.lat, lng: lastStop.lng } : depot(business);
}

/**
 * À appeler après tout changement sur une tournée (ajout, ordre, suppression, annulation).
 * Si le livreur est parti : heures recalculées depuis son dernier point connu, et les
 * nouveaux clients prévenus. Une tournée terminée qui reçoit une livraison repart.
 */
export async function roundChanged(roundId: string) {
	const [row] = await db
		.select({ round: rounds, business: businesses })
		.from(rounds)
		.innerJoin(businesses, eq(businesses.id, rounds.businessId))
		.where(eq(rounds.id, roundId));
	if (!row) return;
	let { status } = row.round;
	if (status === 'finished') {
		const [left] = await db
			.select({ id: deliveries.id })
			.from(deliveries)
			.where(and(eq(deliveries.roundId, roundId), eq(deliveries.status, 'todo')))
			.limit(1);
		if (!left) return;
		await db.update(rounds).set({ status: 'started', finishedAt: null }).where(eq(rounds.id, roundId));
		status = 'started';
	}
	if (status !== 'started') return;
	const todo = await refreshEtas(roundId, await lastKnownPoint(roundId, row.business), new Date());
	await notifyCustomers(row.business.name, todo);
}

/** Le livreur part : calcul des heures et SMS aux clients qui ont un numéro. */
export async function startRound(token: string) {
	const data = await loadRoundForDriver(token);
	if (!data || data.round.status === 'finished') return;
	const now = new Date();
	if (data.round.status !== 'started') {
		await db.update(rounds).set({ status: 'started', startedAt: now }).where(eq(rounds.id, data.round.id));
	}
	const todo = await refreshEtas(data.round.id, depot(data.business), now);
	await notifyCustomers(data.business.name, todo);
}

/** Le livreur termine un arrêt (livré ou non). Met à jour les heures suivantes et clôt la tournée au dernier. */
export async function completeStop(
	token: string,
	deliveryId: string,
	outcome: { status: 'delivered'; note: string | null } | { status: 'failed'; reason: string | null }
) {
	const data = await loadRoundForDriver(token);
	if (!data || data.round.status !== 'started') return;
	const stop = data.deliveries.find((d) => d.id === deliveryId);
	if (!stop || stop.status !== 'todo') return;

	const now = new Date();
	await db
		.update(deliveries)
		.set(
			outcome.status === 'delivered'
				? { status: 'delivered', doneAt: now, proofNote: outcome.note }
				: { status: 'failed', doneAt: now, failureReason: outcome.reason }
		)
		.where(eq(deliveries.id, stop.id));

	const here = stop.lat != null && stop.lng != null ? { lat: stop.lat, lng: stop.lng } : null;
	const remaining = await refreshEtas(data.round.id, here, now);
	if (remaining.length === 0) {
		await db.update(rounds).set({ status: 'finished', finishedAt: now }).where(eq(rounds.id, data.round.id));
	}
}

/** Remet un arrêt à faire (le livreur s'est trompé de bouton). */
export async function undoStop(token: string, deliveryId: string) {
	const data = await loadRoundForDriver(token);
	if (!data) return;
	const stop = data.deliveries.find((d) => d.id === deliveryId);
	if (!stop || stop.status === 'todo') return;
	await db
		.update(deliveries)
		.set({ status: 'todo', doneAt: null, proofNote: null, failureReason: null })
		.where(eq(deliveries.id, stop.id));
	await roundChanged(data.round.id);
}
