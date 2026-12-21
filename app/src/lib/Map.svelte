<script lang="ts" module>
	export type MapPin = {
		lat: number;
		lng: number;
		/** Texte dans la pastille (numéro d'arrêt), vide pour un simple point. */
		label?: string;
		/** Infobulle au survol et texte lu par les lecteurs d'écran. */
		title: string;
		kind: 'todo' | 'done' | 'failed' | 'next' | 'depot' | 'home';
		color?: string;
	};
	export type MapLine = { points: Array<[number, number]>; color: string; dashed?: boolean };
</script>

<script lang="ts">
	/**
	 * Carte Leaflet sur le Plan IGN (Géoplateforme, gratuit, sans clé).
	 * Chargée côté navigateur seulement ; se recadre quand l'ensemble des points change.
	 */
	import 'leaflet/dist/leaflet.css';
	import type * as Leaflet from 'leaflet';

	let {
		pins,
		lines = [],
		label,
		class: klass = ''
	}: { pins: MapPin[]; lines?: MapLine[]; label: string; class?: string } = $props();

	let L: typeof Leaflet | undefined = $state();
	let map: Leaflet.Map | undefined = $state();
	let layer: Leaflet.LayerGroup | undefined;
	let fittedFor = '';

	const TILES =
		'https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2' +
		'&STYLE=normal&TILEMATRIXSET=PM&FORMAT=image/png&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}';

	function mount(node: HTMLDivElement) {
		let cancelled = false;
		let instance: Leaflet.Map | undefined;
		import('leaflet').then((mod) => {
			if (cancelled) return;
			L = mod.default ?? mod;
			instance = L.map(node, { zoomControl: true, attributionControl: true, scrollWheelZoom: false });
			L.tileLayer(TILES, {
				minZoom: 5,
				maxZoom: 18,
				attribution: '<a href="https://www.ign.fr/" target="_blank" rel="noopener">IGN</a> · Plan IGN'
			}).addTo(instance);
			instance.attributionControl.setPrefix(false);
			layer = L.layerGroup().addTo(instance);
			map = instance;
		});
		return () => {
			cancelled = true;
			instance?.remove();
		};
	}

	const colors = {
		todo: '#ffffff',
		next: '#ffb52e',
		done: '#0b7a6e',
		failed: '#a3290f',
		depot: '#12201e',
		home: '#0b7a6e'
	} as const;

	function icon(pin: MapPin) {
		const fill = pin.color && pin.kind === 'todo' ? '#ffffff' : colors[pin.kind];
		const ring = pin.color ?? '#12201e';
		const text = pin.kind === 'todo' || pin.kind === 'next' ? '#12201e' : '#ffffff';
		if (pin.kind === 'depot' || pin.kind === 'home') {
			return L!.divIcon({
				className: '',
				iconSize: [26, 26],
				html: `<span style="display:flex;width:26px;height:26px;align-items:center;justify-content:center;border-radius:8px;background:${colors[pin.kind]};color:#fff;border:2px solid #fff;box-shadow:0 1px 3px rgba(0,0,0,.35)"><svg width="14" height="14" viewBox="0 0 16 16"><path d="M2 8l6-5 6 5v6H2z" fill="currentColor"/></svg></span>`
			});
		}
		return L!.divIcon({
			className: '',
			iconSize: [28, 28],
			html: `<span style="display:flex;width:28px;height:28px;align-items:center;justify-content:center;border-radius:50%;background:${fill};color:${text};border:2.5px solid ${ring};font:700 13px/1 Inter Variable,system-ui,sans-serif;box-shadow:0 1px 3px rgba(0,0,0,.3)">${pin.label ?? ''}</span>`
		});
	}

	// Redessine les points et lignes ; recadre seulement quand l'ensemble des points change.
	$effect(() => {
		if (!map || !L || !layer) return;
		layer.clearLayers();
		for (const line of lines) {
			if (line.points.length < 2) continue;
			L.polyline(line.points, { color: line.color, weight: 3, opacity: 0.7, dashArray: line.dashed ? '6 8' : undefined }).addTo(layer);
		}
		for (const pin of pins) {
			L.marker([pin.lat, pin.lng], {
				icon: icon(pin),
				title: pin.title,
				alt: pin.title,
				keyboard: false,
				zIndexOffset: pin.kind === 'next' ? 500 : 0
			}).addTo(layer);
		}
		if (!pins.length) return;
		const key = pins.map((p) => `${p.kind}:${p.lat.toFixed(4)},${p.lng.toFixed(4)}`).join('|');
		if (key !== fittedFor) {
			fittedFor = key;
			if (pins.length === 1) map.setView([pins[0].lat, pins[0].lng], 15);
			else map.fitBounds(L.latLngBounds(pins.map((p) => [p.lat, p.lng])), { padding: [32, 32], maxZoom: 16 });
		}
	});
</script>

<div class="bg-muted relative z-0 overflow-hidden {klass}" role="img" aria-label={label}>
	<div class="absolute inset-0" {@attach mount}></div>
</div>
