import type { LayoutServerLoad } from './$types';

// hooks.server.ts garantit qu'il y a une session sous /app.
export const load: LayoutServerLoad = ({ locals }) => {
	return { user: locals.user!, business: locals.business! };
};
