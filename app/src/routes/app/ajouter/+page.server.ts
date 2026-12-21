import { fail, redirect } from '@sveltejs/kit';
import { addDays, dayOf, isDay } from '#lib/format.ts';
import { db } from '#lib/server/db/index.ts';
import { deliveries } from '#lib/server/db/schema.ts';
import { readDeliveryForm } from '#lib/server/delivery-form.ts';
import { activeDrivers, findOrCreateRound, nextPosition, roundChanged } from '#lib/server/rounds.ts';
import { newTrackingCode } from '#lib/server/tokens.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, url }) => {
	const today = dayOf();
	const param = url.searchParams.get('jour');
	const drivers = await activeDrivers(locals.user!.businessId);
	return {
		today,
		tomorrow: addDays(today, 1),
		day: isDay(param) && param >= today ? param : today,
		drivers: drivers.map((d) => ({ id: d.id, name: d.userId === locals.user!.id ? 'Moi' : d.name }))
	};
};

export const actions: Actions = {
	default: async ({ locals, request }) => {
		const businessId = locals.user!.businessId;
		const form = await request.formData();
		const read = await readDeliveryForm(form, businessId);
		if ('error' in read) return fail(400, { values: read.values, error: read.error });

		const { day, driverId, ...fields } = read.delivery;
		const round = await findOrCreateRound(businessId, day, driverId);
		await db.insert(deliveries).values({
			...fields,
			businessId,
			roundId: round.id,
			position: await nextPosition(round.id),
			trackingCode: newTrackingCode()
		});
		await roundChanged(round.id);

		if (form.get('again')) {
			return { added: fields.customerName, located: fields.lat != null, day, driverId };
		}
		redirect(303, `/app?jour=${day}`);
	}
};
