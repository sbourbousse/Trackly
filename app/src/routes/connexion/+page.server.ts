import { fail, redirect } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import { dev } from '$app/env';
import { createLoginLink, normalizeEmail } from '#lib/server/auth.ts';
import { db } from '#lib/server/db/index.ts';
import { users } from '#lib/server/db/schema.ts';
import { sendEmail } from '#lib/server/notify.ts';
import { allow } from '#lib/server/rate-limit.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals }) => {
	if (locals.user) redirect(303, '/app');
};

export const actions: Actions = {
	default: async ({ request, getClientAddress }) => {
		const form = await request.formData();
		const email = normalizeEmail(form.get('email'));
		if (!email) return fail(400, { email: String(form.get('email') ?? ''), error: 'Cette adresse email ne semble pas valide.' });

		if (!allow(`login:${getClientAddress()}`, 10, 15 * 60_000) || !allow(`login:${email}`, 5, 15 * 60_000)) {
			return fail(429, { email, error: 'Trop de demandes. Réessayez dans un quart d’heure.' });
		}

		const [user] = await db.select().from(users).where(eq(users.email, email));
		let devLink: string | undefined;
		if (user) {
			const link = await createLoginLink(user.id);
			await sendEmail(
				email,
				'Votre lien de connexion à Arrivo',
				`Bonjour ${user.name},\n\nPour ouvrir Arrivo, cliquez sur ce lien (valable 20 minutes) :\n${link}\n\nSi vous n'avez rien demandé, ignorez cet email.`
			);
			if (dev) devLink = link;
		}
		// Même réponse que le compte existe ou non : on ne révèle pas qui est inscrit.
		return { sent: true, email, devLink };
	}
};
