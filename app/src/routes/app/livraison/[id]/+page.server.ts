import { error, fail, redirect } from '@sveltejs/kit';
import { addDays, dayOf } from '#lib/format.ts';
import { readDeliveryForm } from '#lib/server/delivery-form.ts';
import { activeDrivers, loadDelivery, removeDelivery, updateDelivery } from '#lib/server/rounds.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params }) => {
	const businessId = locals.user!.businessId;
	const found = await loadDelivery(businessId, params.id);
	if (!found) error(404, 'Livraison introuvable.');
	const today = dayOf();
	const drivers = await activeDrivers(businessId);
	return {
		today,
		tomorrow: addDays(today, 1),
		day: found.day,
		editable: found.delivery.status === 'todo' && found.day >= today,
		delivery: found.delivery,
		driverId: found.driverId,
		drivers: drivers.map((d) => ({ id: d.id, name: d.userId === locals.user!.id ? 'Moi' : d.name }))
	};
};

export const actions: Actions = {
	save: async ({ locals, params, request }) => {
		const businessId = locals.user!.businessId;
		const found = await loadDelivery(businessId, params.id);
		if (!found) error(404, 'Livraison introuvable.');
		const read = await readDeliveryForm(await request.formData(), businessId, found.delivery);
		if ('error' in read) return fail(400, { values: read.values, error: read.error });
		const saved = await updateDelivery(businessId, params.id, read.delivery);
		if (!saved) return fail(409, { values: read.values, error: 'Cette livraison est déjà faite : elle ne peut plus être modifiée.' });
		redirect(303, `/app?jour=${read.delivery.day}`);
	},

	remove: async ({ locals, params }) => {
		const found = await loadDelivery(locals.user!.businessId, params.id);
		if (!found) error(404, 'Livraison introuvable.');
		await removeDelivery(locals.user!.businessId, params.id);
		redirect(303, `/app?jour=${found.day}`);
	}
};
