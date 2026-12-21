/**
 * Estimation des heures d'arrivée sans service d'itinéraire : distance à vol d'oiseau,
 * majorée pour suivre les rues, à vitesse moyenne de ville, plus un temps fixe par arrêt.
 * Suffisant pour annoncer « vers 9 h 50 » ; à remplacer par un vrai calcul d'itinéraire plus tard.
 */
const SPEED_KMH = 25;
const DETOUR = 1.35;
const STOP_MINUTES = 4;

export type Point = { lat: number; lng: number };

export function distanceKm(a: Point, b: Point): number {
	const rad = Math.PI / 180;
	const dLat = (b.lat - a.lat) * rad;
	const dLng = (b.lng - a.lng) * rad;
	const h =
		Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
	return 2 * 6371 * Math.asin(Math.sqrt(h));
}

export function travelMinutes(a: Point, b: Point): number {
	return ((distanceKm(a, b) * DETOUR) / SPEED_KMH) * 60;
}

/**
 * Heure d'arrivée de chaque arrêt, dans l'ordre donné, en partant de `from` à `startAt`.
 * Un arrêt sans coordonnées n'a pas d'heure ; le calcul repart de l'arrêt connu précédent.
 */
export function estimateArrivals(
	from: Point | null,
	startAt: Date,
	stops: Array<{ lat: number | null; lng: number | null }>
): Array<Date | null> {
	let here = from;
	let clock = startAt.getTime();
	return stops.map((stop) => {
		if (stop.lat == null || stop.lng == null) return null;
		const point = { lat: stop.lat, lng: stop.lng };
		if (here) clock += travelMinutes(here, point) * 60_000;
		const arrival = new Date(clock);
		clock += STOP_MINUTES * 60_000;
		here = point;
		return arrival;
	});
}
