import type { Handle } from '@sveltejs/kit/hooks';
import { SESSION_COOKIE, clearSessionCookie, setSessionCookie, validateSession } from '#lib/server/auth.ts';

export const handle: Handle = async ({ event, resolve }) => {
	event.locals.user = null;
	event.locals.business = null;

	const token = event.cookies.get(SESSION_COOKIE);
	if (token) {
		const session = await validateSession(token);
		if (session) {
			event.locals.user = session.user;
			event.locals.business = session.business;
			setSessionCookie(event.cookies, token, session.expiresAt);
		} else {
			clearSessionCookie(event.cookies);
		}
	}

	// Tout l'espace commerçant exige une session, pages comme actions de formulaire.
	const path = event.url.pathname;
	if ((path === '/app' || path.startsWith('/app/')) && !event.locals.user) {
		return new Response(null, { status: 303, headers: { location: '/connexion' } });
	}

	const response = await resolve(event);
	response.headers.set('Referrer-Policy', 'no-referrer');
	response.headers.set('X-Content-Type-Options', 'nosniff');
	return response;
};
