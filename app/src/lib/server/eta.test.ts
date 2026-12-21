import { describe, expect, it } from 'vitest';
import { distanceKm, estimateArrivals } from './eta.ts';

describe('distanceKm', () => {
	it('mesure environ 1,11 km pour 0,01° de latitude', () => {
		expect(distanceKm({ lat: 43.6, lng: 3.88 }, { lat: 43.61, lng: 3.88 })).toBeCloseTo(1.112, 2);
	});
});

describe('estimateArrivals', () => {
	const start = new Date('2026-12-21T09:00:00+01:00');
	const depot = { lat: 43.6, lng: 3.88 };

	it('donne des heures croissantes, avec 4 minutes d’arrêt entre deux clients', () => {
		const stops = [
			{ lat: 43.6, lng: 3.88 },
			{ lat: 43.6, lng: 3.88 }
		];
		const [a, b] = estimateArrivals(depot, start, stops);
		expect(a?.getTime()).toBe(start.getTime());
		expect(b!.getTime() - a!.getTime()).toBe(4 * 60_000);
	});

	it('laisse sans heure un arrêt sans coordonnées et continue depuis le précédent', () => {
		const stops = [{ lat: 43.61, lng: 3.88 }, { lat: null, lng: null }, { lat: 43.61, lng: 3.88 }];
		const [a, missing, c] = estimateArrivals(depot, start, stops);
		expect(missing).toBeNull();
		expect(c!.getTime() - a!.getTime()).toBe(4 * 60_000);
	});
});
