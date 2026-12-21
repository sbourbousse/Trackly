import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

// Pas encore de page d'accueil publique : on envoie vers l'application ou la connexion.
export const load: PageServerLoad = ({ locals }) => {
	redirect(303, locals.user ? '/app' : '/connexion');
};
