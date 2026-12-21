import { describe, expect, it } from 'vitest';
import { bestOrder, routeKm } from './order.ts';

const start = { lat: 43.6115, lng: 3.88 };

function permutations<T>(items: T[]): T[][] {
	if (items.length <= 1) return [items];
	return items.flatMap((x, i) => permutations([...items.slice(0, i), ...items.slice(i + 1)]).map((p) => [x, ...p]));
}

// Générateur déterministe : les tests donnent toujours le même résultat.
function points(n: number, seed: number) {
	let s = seed;
	const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
	return Array.from({ length: n }, (_, id) => ({ id, lat: 43.58 + r() * 0.06, lng: 3.84 + r() * 0.08 }));
}

describe('bestOrder', () => {
	it('range des points alignés dans l’ordre', () => {
		const line = [5, 1, 4, 2, 3].map((k) => ({ id: k, lat: 43.6, lng: 3.8 + k / 100 }));
		const ordered = bestOrder({ lat: 43.6, lng: 3.8 }, line);
		expect(ordered.map((p) => p.id)).toEqual([1, 2, 3, 4, 5]);
	});

	it('garde tous les arrêts, sans doublon', () => {
		const stops = points(12, 7);
		const ordered = bestOrder(start, stops);
		expect(new Set(ordered.map((p) => p.id))).toEqual(new Set(stops.map((p) => p.id)));
		expect(ordered).toHaveLength(12);
	});

	it('ne rallonge jamais le trajet', () => {
		for (let seed = 1; seed <= 20; seed++) {
			const stops = points(10, seed);
			expect(routeKm(start, bestOrder(start, stops))).toBeLessThanOrEqual(routeKm(start, stops) + 1e-9);
		}
	});

	it('trouve un trajet à moins de 2 % du meilleur possible (7 arrêts)', () => {
		for (let seed = 1; seed <= 30; seed++) {
			const stops = points(7, seed);
			const best = Math.min(...permutations(stops).map((p) => routeKm(start, p)));
			expect(routeKm(start, bestOrder(start, stops))).toBeLessThanOrEqual(best * 1.02);
		}
	});

	it('ne change rien sous 3 arrêts', () => {
		const two = points(2, 3);
		expect(bestOrder(start, two)).toEqual(two);
	});
});
