import { RATE_LIMIT } from '$app/env/private';

/**
 * Limite de débit en mémoire. Suffisant tant que l'application tourne sur une seule instance.
 * Renvoie false quand la clé a dépassé `max` essais dans la fenêtre.
 */
const hits = new Map<string, number[]>();

export function allow(key: string, max: number, windowMs: number): boolean {
	if (RATE_LIMIT === 'off') return true;
	const now = Date.now();
	const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
	if (recent.length >= max) {
		hits.set(key, recent);
		return false;
	}
	recent.push(now);
	hits.set(key, recent);
	if (hits.size > 10_000) {
		for (const [k, times] of hits) if (times.every((t) => now - t >= windowMs)) hits.delete(k);
	}
	return true;
}
