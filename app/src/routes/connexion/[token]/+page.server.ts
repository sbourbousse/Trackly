import { redirect } from '@sveltejs/kit';
import { consumeLoginToken, createSession, isLoginTokenValid, setSessionCookie } from '#lib/server/auth.ts';
import type { Actions, PageServerLoad } from './$types';

// Le lien n'est consommé que par le bouton (POST) : les antivirus de messagerie qui
// ouvrent les liens à l'avance ne le grillent pas.
export const load: PageServerLoad = async ({ params }) => {
	return { valid: await isLoginTokenValid(params.token) };
};

export const actions: Actions = {
	default: async ({ params, cookies }) => {
		const userId = await consumeLoginToken(params.token);
		if (!userId) redirect(303, `/connexion/${params.token}`);
		const session = await createSession(userId);
		setSessionCookie(cookies, session.token, session.expiresAt);
		redirect(303, '/app');
	}
};
