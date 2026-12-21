import { fail, redirect } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import { db } from '#lib/server/db/index.ts';
import { businesses } from '#lib/server/db/schema.ts';
import { addDays, dayOf, isDay } from '#lib/format.ts';
import { sendSms } from '#lib/server/notify.ts';
import { issueDriverLink, loadDay, moveDelivery, optimizeRound, removeDelivery } from '#lib/server/rounds.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, url }) => {
	const today = dayOf();
	const param = url.searchParams.get('jour');
	const day = isDay(param) ? param : today;
	const rounds = await loadDay(locals.user!.businessId, day);
	const [depot] = await db
		.select({ lat: businesses.lat, lng: businesses.lng, address: businesses.address })
		.from(businesses)
		.where(eq(businesses.id, locals.user!.businessId));
	return {
		depot: depot?.lat != null && depot.lng != null ? { lat: depot.lat, lng: depot.lng } : null,
		day,
		today,
		previous: addDays(day, -1),
		next: addDays(day, 1),
		rounds: rounds.map((r) => ({ ...r, isMe: r.driver.userId === locals.user!.id }))
	};
};

const field = (form: FormData, name: string) => {
	const v = form.get(name);
	return typeof v === 'string' ? v : '';
};

export const actions: Actions = {
	move: async ({ locals, request }) => {
		const form = await request.formData();
		const direction = field(form, 'direction') === 'up' ? -1 : 1;
		await moveDelivery(locals.user!.businessId, field(form, 'id'), direction);
	},

	/** Ordre le plus court pour les livraisons restantes d'une tournée. */
	optimize: async ({ locals, request }) => {
		const form = await request.formData();
		const result = await optimizeRound(locals.user!.businessId, field(form, 'round'));
		if (!result) return fail(404, { error: 'Tournée introuvable ou terminée.' });
		return { optimized: { round: field(form, 'round'), ...result } };
	},

	remove: async ({ locals, request }) => {
		const form = await request.formData();
		await removeDelivery(locals.user!.businessId, field(form, 'id'));
	},

	/**
	 * Envoie la tournée à son livreur. Si c'est le commerçant lui-même, on ouvre directement
	 * sa tournée ; sinon on envoie le lien par SMS et on l'affiche une fois pour pouvoir le copier.
	 */
	send: async ({ locals, request }) => {
		const form = await request.formData();
		const day = field(form, 'day');
		const all = await loadDay(locals.user!.businessId, isDay(day) ? day : dayOf());
		const round = all.find((r) => r.id === field(form, 'round'));
		if (!round) return fail(404, { error: 'Tournée introuvable.' });
		if (round.deliveries.length === 0) return fail(400, { error: 'Cette tournée est vide.' });

		const issued = await issueDriverLink(locals.user!.businessId, round.id);
		if (!issued) return fail(404, { error: 'Tournée introuvable.' });

		if (round.driver.userId === locals.user!.id) redirect(303, issued.url);

		const smsSent = round.driver.phone
			? await sendSms(round.driver.phone, `${locals.business!.name} vous envoie votre tournée : ${round.deliveries.length} arrêts. ${issued.url}`)
			: false;
		return { sentRound: round.id, link: issued.url, smsSent, hasPhone: Boolean(round.driver.phone) };
	}
};
