import { error, fail } from '@sveltejs/kit';
import { and, eq } from 'drizzle-orm';
import { db } from '#lib/server/db/index.ts';
import { deliveries } from '#lib/server/db/schema.ts';
import { completeStop, loadRoundForDriver, startRound, undoStop } from '#lib/server/rounds.ts';
import type { Actions, PageServerLoad } from './$types';

/** Page du livreur. Le jeton du lien est la seule autorisation : il ne donne accès qu'à cette tournée. */
export const load: PageServerLoad = async ({ params }) => {
	const data = await loadRoundForDriver(params.token);
	if (!data) error(404, 'Ce lien ne fonctionne plus. Demandez-en un nouveau à la boutique.');
	return {
		business: { name: data.business.name, phone: data.business.phone },
		driverName: data.driver.name,
		status: data.round.status,
		day: data.round.day,
		deliveries: data.deliveries.map((d) => ({
			id: d.id,
			customerName: d.customerName,
			address: d.address,
			lat: d.lat,
			lng: d.lng,
			phone: d.phone,
			note: d.note,
			status: d.status,
			etaAt: d.etaAt,
			doneAt: d.doneAt,
			proofNote: d.proofNote
		}))
	};
};

const text = (form: FormData, name: string) => {
	const v = form.get(name);
	return typeof v === 'string' ? v.trim() : '';
};

export const actions: Actions = {
	start: async ({ params }) => {
		await startRound(params.token);
	},

	deliver: async ({ params, request }) => {
		const form = await request.formData();
		const id = text(form, 'id');
		await completeStop(params.token, id, { status: 'delivered', note: null });
		return { delivered: id };
	},

	fail: async ({ params, request }) => {
		const form = await request.formData();
		const reason = text(form, 'reason');
		if (!reason) return fail(400, { failId: text(form, 'id'), error: 'Choisissez une raison.' });
		await completeStop(params.token, text(form, 'id'), { status: 'failed', reason });
	},

	/** Mot laissé après coup sur une livraison faite (« remis au voisin du 3e »). */
	note: async ({ params, request }) => {
		const form = await request.formData();
		const data = await loadRoundForDriver(params.token);
		const stop = data?.deliveries.find((d) => d.id === text(form, 'id'));
		if (!stop || stop.status === 'todo') return;
		await db
			.update(deliveries)
			.set({ proofNote: text(form, 'note') || null })
			.where(and(eq(deliveries.id, stop.id), eq(deliveries.roundId, stop.roundId)));
		return { noted: stop.id };
	},

	undo: async ({ params, request }) => {
		const form = await request.formData();
		await undoStop(params.token, text(form, 'id'));
	}
};
