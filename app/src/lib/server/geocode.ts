/**
 * Géocodage des adresses françaises par la Géoplateforme (IGN), gratuit et sans clé.
 * https://data.geopf.fr/geocodage
 */
export type Place = { label: string; lat: number; lng: number };

export async function geocode(address: string): Promise<Place | null> {
	const url = new URL('https://data.geopf.fr/geocodage/search');
	url.searchParams.set('q', address);
	url.searchParams.set('index', 'address');
	url.searchParams.set('limit', '1');
	try {
		const res = await fetch(url, { signal: AbortSignal.timeout(4000) });
		if (!res.ok) return null;
		const json = (await res.json()) as {
			features?: Array<{ geometry: { coordinates: [number, number] }; properties: { label: string; score: number } }>;
		};
		const f = json.features?.[0];
		if (!f || f.properties.score < 0.5) return null;
		return { label: f.properties.label, lng: f.geometry.coordinates[0], lat: f.geometry.coordinates[1] };
	} catch {
		return null;
	}
}
