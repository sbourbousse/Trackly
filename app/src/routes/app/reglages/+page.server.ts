import { mobileNumber } from '#lib/sms.ts';
import { fail } from '@sveltejs/kit';
import { and, eq } from 'drizzle-orm';
import { db } from '#lib/server/db/index.ts';
import { businesses, drivers } from '#lib/server/db/schema.ts';
import { geocode } from '#lib/server/geocode.ts';
import { activeDrivers } from '#lib/server/rounds.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	const businessId = locals.user!.businessId;
	const [business] = await db.select().from(businesses).where(eq(businesses.id, businessId));
	const list = await activeDrivers(businessId);
	return {
		business: { name: business.name, phone: business.phone ?? '', address: business.address ?? '', located: business.lat != null },
		drivers: list.map((d) => ({ id: d.id, name: d.name, phone: d.phone ?? '', isMe: d.userId === locals.user!.id }))
	};
};

const text = (form: FormData, name: string) => {
	const v = form.get(name);
	return typeof v === 'string' ? v.trim() : '';
};

export const actions: Actions = {
	business: async ({ locals, request }) => {
		const form = await request.formData();
		const name = text(form, 'name');
		const address = text(form, 'address');
		if (!name) return fail(400, { section: 'business', error: 'Le nom du commerce est obligatoire.' });
		const place = address ? await geocode(address) : null;
		await db
			.update(businesses)
			.set({ name, phone: text(form, 'phone') || null, address: address || null, lat: place?.lat ?? null, lng: place?.lng ?? null })
			.where(eq(businesses.id, locals.user!.businessId));
		return { section: 'business', saved: true };
	},

	addDriver: async ({ locals, request }) => {
		const form = await request.formData();
		const name = text(form, 'name');
		if (!name) return fail(400, { section: 'drivers', error: 'Indiquez le prénom du livreur.' });
		const phone = text(form, 'phone');
		if (phone && !mobileNumber(phone))
			return fail(400, { section: 'drivers', error: 'Le numéro du livreur doit être un portable : c’est là qu’il reçoit sa tournée.' });
		await db.insert(drivers).values({ businessId: locals.user!.businessId, name, phone: phone || null });
		return { section: 'drivers', saved: true };
	},

	updateDriver: async ({ locals, request }) => {
		const form = await request.formData();
		const name = text(form, 'name');
		if (!name) return fail(400, { section: 'drivers', error: 'Le prénom ne peut pas être vide.' });
		const phone = text(form, 'phone');
		if (phone && !mobileNumber(phone))
			return fail(400, { section: 'drivers', error: 'Le numéro du livreur doit être un portable : c’est là qu’il reçoit sa tournée.' });
		await db
			.update(drivers)
			.set({ name, phone: phone || null })
			.where(and(eq(drivers.id, text(form, 'id')), eq(drivers.businessId, locals.user!.businessId)));
		return { section: 'drivers', saved: true };
	},

	/** On archive au lieu de supprimer : les tournées passées gardent leur livreur. */
	archiveDriver: async ({ locals, request }) => {
		const form = await request.formData();
		await db
			.update(drivers)
			.set({ archivedAt: new Date() })
			.where(and(eq(drivers.id, text(form, 'id')), eq(drivers.businessId, locals.user!.businessId)));
		return { section: 'drivers', saved: true };
	}
};
