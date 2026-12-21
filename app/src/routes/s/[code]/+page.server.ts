import { error } from '@sveltejs/kit';
import { and, asc, eq } from 'drizzle-orm';
import { db } from '#lib/server/db/index.ts';
import { businesses, deliveries, drivers, rounds } from '#lib/server/db/schema.ts';
import { allow } from '#lib/server/rate-limit.ts';
import type { PageServerLoad } from './$types';

/**
 * Page de suivi publique du client final. Elle ne montre ni son nom ni son adresse :
 * quelqu'un qui tomberait sur le lien n'apprend que l'heure de passage.
 */
export const load: PageServerLoad = async ({ params, getClientAddress, setHeaders }) => {
	if (!allow(`track:${getClientAddress()}`, 120, 60_000)) error(429, 'Trop de requêtes, réessayez dans une minute.');
	setHeaders({ 'cache-control': 'no-store' });

	const [row] = await db
		.select({ delivery: deliveries, round: rounds, business: businesses, driver: drivers })
		.from(deliveries)
		.innerJoin(rounds, eq(rounds.id, deliveries.roundId))
		.innerJoin(businesses, eq(businesses.id, deliveries.businessId))
		.innerJoin(drivers, eq(drivers.id, rounds.driverId))
		.where(eq(deliveries.trackingCode, params.code.toUpperCase()));
	if (!row) error(404, 'Cette livraison est introuvable. Vérifiez le lien reçu par SMS.');

	const todo = await db
		.select({ id: deliveries.id })
		.from(deliveries)
		.where(and(eq(deliveries.roundId, row.round.id), eq(deliveries.status, 'todo')))
		.orderBy(asc(deliveries.position));
	const ahead = todo.findIndex((d) => d.id === row.delivery.id);

	return {
		business: { name: row.business.name, phone: row.business.phone },
		driverName: row.driver.name.split(' ')[0],
		day: row.round.day,
		roundStatus: row.round.status,
		startedAt: row.round.startedAt,
		status: row.delivery.status,
		etaAt: row.delivery.etaAt,
		doneAt: row.delivery.doneAt,
		/** Nombre d'arrêts avant celui-ci ; 0 = c'est le prochain. */
		ahead: Math.max(ahead, 0)
	};
};
