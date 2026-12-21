import { fail, redirect } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import { dev } from '$app/env';
import { createLoginLink, normalizeEmail } from '#lib/server/auth.ts';
import { db } from '#lib/server/db/index.ts';
import { businesses, drivers, users } from '#lib/server/db/schema.ts';
import { sendEmail } from '#lib/server/notify.ts';
import { allow } from '#lib/server/rate-limit.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals }) => {
	if (locals.user) redirect(303, '/app');
};

const text = (v: FormDataEntryValue | null) => (typeof v === 'string' ? v.trim() : '');

export const actions: Actions = {
	default: async ({ request, getClientAddress }) => {
		const form = await request.formData();
		const values = { business: text(form.get('business')), name: text(form.get('name')), email: text(form.get('email')) };
		const email = normalizeEmail(values.email);

		if (!values.business || !values.name) return fail(400, { ...values, error: 'Indiquez le nom de votre commerce et votre prénom.' });
		if (!email) return fail(400, { ...values, error: 'Cette adresse email ne semble pas valide.' });
		if (!allow(`signup:${getClientAddress()}`, 5, 60 * 60_000)) {
			return fail(429, { ...values, error: 'Trop de demandes. Réessayez dans une heure.' });
		}

		const [existing] = await db.select().from(users).where(eq(users.email, email));
		let userId = existing?.id;
		let name = existing?.name ?? values.name;
		if (!existing) {
			userId = await db.transaction(async (tx) => {
				const [business] = await tx.insert(businesses).values({ name: values.business }).returning();
				const [user] = await tx.insert(users).values({ businessId: business.id, email, name: values.name }).returning();
				// Le commerçant est son propre premier livreur.
				await tx.insert(drivers).values({ businessId: business.id, name: values.name, userId: user.id });
				return user.id;
			});
		}

		// Compte existant : on envoie simplement un lien de connexion, sans le dire à l'écran.
		const link = await createLoginLink(userId!);
		await sendEmail(
			email,
			'Votre espace Arrivo',
			`Bonjour ${name},\n\nPour ouvrir votre espace Arrivo, cliquez sur ce lien (valable 20 minutes) :\n${link}`
		);
		return { sent: true, email, devLink: dev ? link : undefined };
	}
};
