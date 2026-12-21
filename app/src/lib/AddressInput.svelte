<script lang="ts">
	/**
	 * Champ d'adresse avec suggestions de la Géoplateforme (adresses françaises).
	 * Remplit les champs cachés lat/lng quand une suggestion est choisie.
	 */
	type Suggestion = { label: string; lat: number; lng: number };

	let { value = $bindable(''), id = 'address' }: { value?: string; id?: string } = $props();

	let suggestions = $state<Suggestion[]>([]);
	let active = $state(-1);
	let picked = $state<Suggestion | null>(null);
	let timer: ReturnType<typeof setTimeout> | undefined;
	let controller: AbortController | undefined;

	function search(q: string) {
		clearTimeout(timer);
		controller?.abort();
		if (q.trim().length < 4) {
			suggestions = [];
			return;
		}
		timer = setTimeout(async () => {
			controller = new AbortController();
			const url = new URL('https://data.geopf.fr/geocodage/search');
			url.searchParams.set('q', q);
			url.searchParams.set('index', 'address');
			url.searchParams.set('limit', '5');
			url.searchParams.set('autocomplete', '1');
			try {
				const res = await fetch(url, { signal: controller.signal });
				const json = (await res.json()) as {
					features: Array<{ geometry: { coordinates: [number, number] }; properties: { label: string } }>;
				};
				suggestions = json.features.map((f) => ({
					label: f.properties.label,
					lng: f.geometry.coordinates[0],
					lat: f.geometry.coordinates[1]
				}));
				active = -1;
			} catch {
				// hors ligne ou requête annulée : on garde la saisie libre
			}
		}, 250);
	}

	function pick(s: Suggestion) {
		picked = s;
		value = s.label;
		suggestions = [];
	}

	function onkeydown(e: KeyboardEvent) {
		if (!suggestions.length) return;
		if (e.key === 'ArrowDown') {
			e.preventDefault();
			active = (active + 1) % suggestions.length;
		} else if (e.key === 'ArrowUp') {
			e.preventDefault();
			active = (active - 1 + suggestions.length) % suggestions.length;
		} else if (e.key === 'Enter' && active >= 0) {
			e.preventDefault();
			pick(suggestions[active]);
		} else if (e.key === 'Escape') {
			suggestions = [];
		}
	}
</script>

<div class="relative">
	<input
		{id}
		name="address"
		class="field text-base"
		autocomplete="off"
		required
		role="combobox"
		aria-expanded={suggestions.length > 0}
		aria-controls="{id}-list"
		aria-activedescendant={active >= 0 ? `${id}-opt-${active}` : undefined}
		bind:value
		oninput={() => {
			picked = null;
			search(value);
		}}
		{onkeydown}
		onblur={() => setTimeout(() => (suggestions = []), 150)}
	/>
	<input type="hidden" name="lat" value={picked?.lat ?? ''} />
	<input type="hidden" name="lng" value={picked?.lng ?? ''} />
	{#if suggestions.length}
		<ul id="{id}-list" role="listbox" class="border-field absolute inset-x-0 top-full z-10 mt-1 overflow-hidden rounded-xl border bg-white shadow-lg">
			{#each suggestions as s, i (s.label)}
				<li
					id="{id}-opt-{i}"
					role="option"
					aria-selected={i === active}
					class="flex min-h-12 cursor-pointer items-center px-4 text-[15px] {i === active ? 'bg-brand-soft' : 'hover:bg-ground'}"
					onmousedown={(e) => {
						e.preventDefault();
						pick(s);
					}}
				>
					{s.label}
				</li>
			{/each}
		</ul>
	{/if}
</div>
