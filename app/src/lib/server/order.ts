import { distanceKm, type Point } from './eta.ts';

/**
 * Meilleur ordre de passage à vol d'oiseau, sans service d'itinéraire.
 * Trajet ouvert (le livreur ne revient pas au départ), quelques dizaines d'arrêts au plus.
 * On part de plusieurs ordres (plus proche voisin, ordre actuel, ordres tirés au hasard),
 * on améliore chacun localement et on garde le plus court.
 */
export function bestOrder<T extends Point>(start: Point | null, stops: T[], tries = 12): T[] {
	if (stops.length < 3) return [...stops];

	let random = 1;
	const rand = () => ((random = (random * 48271) % 2147483647) / 2147483647); // déterministe
	const shuffled = () => {
		const a = [...stops];
		for (let i = a.length - 1; i > 0; i--) {
			const j = Math.floor(rand() * (i + 1));
			[a[i], a[j]] = [a[j], a[i]];
		}
		return a;
	};

	let best = improve(start, nearestNeighbour(start, stops));
	const seeds = [stops, ...Array.from({ length: tries }, shuffled)];
	for (const seed of seeds) {
		const candidate = improve(start, [...seed]);
		if (routeKm(start, candidate) < routeKm(start, best) - 1e-9) best = candidate;
	}
	return best;
}

function nearestNeighbour<T extends Point>(start: Point | null, stops: T[]): T[] {
	const left = [...stops];
	const route: T[] = [];
	let here: Point = start ?? left[0];
	while (left.length) {
		let best = 0;
		for (let i = 1; i < left.length; i++) {
			if (distanceKm(here, left[i]) < distanceKm(here, left[best])) best = i;
		}
		here = left[best];
		route.push(...left.splice(best, 1));
	}
	return route;
}

/** Améliorations locales tant que le trajet raccourcit : inverser un morceau (2-opt), déplacer un arrêt (or-opt). */
function improve<T extends Point>(start: Point | null, route: T[]): T[] {
	let length = routeKm(start, route);
	const tryRoute = (r: T[]) => {
		const l = routeKm(start, r);
		if (l >= length - 1e-9) return false;
		route = r;
		length = l;
		return true;
	};
	let improved = true;
	while (improved) {
		improved = false;
		for (let i = 0; i < route.length - 1; i++) {
			for (let j = i + 1; j < route.length; j++) {
				if (tryRoute([...route.slice(0, i), ...route.slice(i, j + 1).reverse(), ...route.slice(j + 1)])) improved = true;
			}
		}
		for (let i = 0; i < route.length; i++) {
			for (let j = 0; j < route.length; j++) {
				if (i === j) continue;
				const moved = [...route];
				moved.splice(j, 0, ...moved.splice(i, 1));
				if (tryRoute(moved)) improved = true;
			}
		}
	}
	return route;
}

/** Longueur du trajet, en km à vol d'oiseau. */
export function routeKm(start: Point | null, stops: Point[]): number {
	let total = 0;
	let here = start;
	for (const stop of stops) {
		if (here) total += distanceKm(here, stop);
		here = stop;
	}
	return total;
}
