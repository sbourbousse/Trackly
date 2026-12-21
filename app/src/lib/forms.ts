import { enhance } from '$app/forms';
import { fromAction } from 'svelte/attachments';

/**
 * Formulaire amélioré (sans rechargement de page) qui signale quand il est en cours d'envoi.
 * Usage : <form method="POST" {@attach enhanced((p) => (pending = p))}>
 * `reset: false` garde ce qui a été tapé après l'envoi (formulaires de modification).
 */
export function enhanced(onPending?: (pending: boolean) => void, options: { reset?: boolean } = {}) {
	return fromAction(enhance, () => () => {
		onPending?.(true);
		return async ({ update }) => {
			await update({ reset: options.reset ?? true });
			onPending?.(false);
		};
	});
}
