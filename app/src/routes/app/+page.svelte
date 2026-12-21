<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import Map, { type MapLine, type MapPin } from '#lib/Map.svelte';
	import { enhanced } from '#lib/forms.ts';
	import { formatDay, formatTime, plural } from '#lib/format.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	type Round = (typeof data.rounds)[number];
	type Stop = Round['deliveries'][number];

	const all = $derived(data.rounds.flatMap((r) => r.deliveries));
	const done = $derived(all.filter((d) => d.status !== 'todo').length);
	const isToday = $derived(data.day === data.today);

	/** La prochaine livraison d'une tournée partie : c'est celle qui est « en route ». */
	const nextStop = (round: Round) =>
		round.status === 'started' ? round.deliveries.find((d) => d.status === 'todo') : undefined;

	const enRoute = $derived(
		data.rounds.flatMap((r) => {
			const stop = nextStop(r);
			return stop ? [{ who: r.isMe ? 'Vous arrivez' : `${r.driver.name} arrive`, stop }] : [];
		})
	);

	function chip(round: Round, stop: Stop) {
		if (stop.status === 'delivered') return { label: 'Livrée', cls: 'bg-brand-soft text-brand-ink' };
		if (stop.status === 'failed') return { label: 'Pas livrée', cls: 'bg-danger-soft text-danger' };
		if (nextStop(round)?.id === stop.id) return { label: 'En route', cls: 'bg-going text-ink' };
		return { label: 'À livrer', cls: 'bg-muted text-ink-2' };
	}

	function time(stop: Stop) {
		if (stop.doneAt) return formatTime(stop.doneAt);
		if (stop.etaAt) return `vers ${formatTime(stop.etaAt)}`;
		return '';
	}

	function roundStatus(round: Round) {
		const total = round.deliveries.length;
		const finished = round.deliveries.filter((d) => d.status !== 'todo').length;
		switch (round.status) {
			case 'draft':
				return 'Pas encore envoyée';
			case 'sent':
				return round.isMe ? 'Prête, pas encore partie' : `Lien envoyé à ${formatTime(round.sentAt)} · pas encore partie`;
			case 'started':
				return `Partie à ${formatTime(round.startedAt)} · ${finished} sur ${total} faites`;
			case 'finished':
				return `Terminée à ${formatTime(round.finishedAt)}`;
		}
	}

	let pending = $state(false);

	/** Une couleur par tournée, reprise sur la carte et en tête de chaque carte. */
	const ROUND_COLORS = ['#0b7a6e', '#6d3fc0', '#c2410c', '#1d4ed8', '#a16207'];
	const colorOf = (i: number) => (data.rounds.length > 1 ? ROUND_COLORS[i % ROUND_COLORS.length] : '#12201e');

	const located = (d: Stop): d is Stop & { lat: number; lng: number } => d.lat != null && d.lng != null;

	const pins = $derived.by(() => {
		const out: MapPin[] = [];
		if (data.depot) out.push({ ...data.depot, kind: 'depot', title: 'Départ des tournées' });
		data.rounds.forEach((round, r) => {
			const next = nextStop(round);
			round.deliveries.forEach((stop, i) => {
				if (!located(stop)) return;
				const kind = stop.status === 'delivered' ? 'done' : stop.status === 'failed' ? 'failed' : next?.id === stop.id ? 'next' : 'todo';
				out.push({ lat: stop.lat, lng: stop.lng, label: String(i + 1), kind, color: colorOf(r), title: `${i + 1}. ${stop.customerName}` });
			});
		});
		return out;
	});

	// Trajet restant de chaque tournée, en pointillés, dans l'ordre de passage.
	const lines = $derived(
		data.rounds.map((round, r): MapLine => {
			const todo = round.deliveries.filter((d) => d.status === 'todo').filter(located);
			const lastDone = round.deliveries.filter((d) => d.status !== 'todo').filter(located).at(-1);
			const from = lastDone ?? (round.status === 'started' || round.deliveries.every((d) => d.status === 'todo') ? data.depot : null);
			const points = [...(from ? [from] : []), ...todo].map((p): [number, number] => [p.lat, p.lng]);
			return { points, color: colorOf(r), dashed: true };
		})
	);

	const hasMap = $derived(all.some(located));

	// Aujourd'hui, tant qu'une tournée est en cours, la page se met à jour toute seule.
	$effect(() => {
		if (!isToday || !data.rounds.some((r) => r.status === 'started')) return;
		const t = setInterval(() => invalidateAll(), 30_000);
		return () => clearInterval(t);
	});
</script>

<svelte:head><title>{isToday ? 'Aujourd’hui' : formatDay(data.day)} · Arrivo</title></svelte:head>

<div class="flex flex-wrap items-end justify-between gap-5">
	<div class="flex flex-col gap-2">
		<nav aria-label="Changer de jour" class="text-ink-3 flex flex-wrap items-center gap-x-1 text-[15px] whitespace-nowrap">
			<a class="text-brand-ink flex min-h-11 items-center px-1 no-underline" href="?jour={data.previous}">‹ Veille</a>
			<span class="text-ink px-2 font-semibold">{formatDay(data.day)}</span>
			<a class="text-brand-ink flex min-h-11 items-center px-1 no-underline" href="?jour={data.next}">Lendemain ›</a>
			{#if !isToday}<a class="text-brand-ink ml-2 flex min-h-11 items-center px-1 font-semibold" href="/app">Revenir à aujourd’hui</a>{/if}
		</nav>
		<h1 class="text-4xl leading-none font-bold sm:text-5xl">{isToday ? 'Aujourd’hui' : formatDay(data.day)}</h1>
		<p class="text-ink-2 text-lg">
			{#if all.length === 0}
				Aucune livraison prévue.
			{:else}
				{plural(all.length, 'livraison', 'livraisons')}{done ? `, ${done} déjà ${done > 1 ? 'faites' : 'faite'}` : ''}.
				{#each enRoute as e (e.stop.id)}
					{e.who} chez <strong class="text-ink">{e.stop.customerName}</strong>{e.stop.etaAt ? ` vers ${formatTime(e.stop.etaAt)}` : ''}.
				{/each}
			{/if}
		</p>
	</div>
	<a class="btn bg-brand text-white" href="/app/ajouter?jour={data.day}">
		<svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18"><path d="M9 3v12M3 9h12" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" /></svg>
		Ajouter une livraison
	</a>
</div>

{#if form?.error}<p class="bg-danger-soft text-danger rounded-xl px-5 py-3 font-medium" role="alert">{form.error}</p>{/if}

{#if hasMap}
	<Map
		{pins}
		{lines}
		class="card h-56 sm:h-80"
		label="Carte des livraisons du jour, numérotées dans l’ordre de chaque tournée. Le détail est dans les listes ci-dessous."
	/>
{/if}

<div class="grid gap-6 {data.rounds.length > 1 ? 'lg:grid-cols-2' : ''}">
	{#each data.rounds as round, r (round.id)}
		<section class="card overflow-hidden" aria-label="Tournée de {round.driver.name}">
			<header class="border-line-soft flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b px-5 py-4">
				<h2 class="flex items-center gap-2 text-xl font-bold">
					{#if data.rounds.length > 1 && hasMap}<span aria-hidden="true" class="size-3 rounded-full" style="background:{colorOf(r)}"></span>{/if}
					{round.isMe ? 'Vous' : round.driver.name}
				</h2>
				<span class="text-ink-3 text-sm">{plural(round.deliveries.length, 'livraison', 'livraisons')} · {roundStatus(round)}</span>
			</header>

			<ol>
				{#each round.deliveries as stop, i (stop.id)}
					{const c = $derived(chip(round, stop))}
					{const editable = $derived(stop.status === 'todo' && round.status !== 'finished')}
					<li class="border-line-soft flex gap-3 border-b px-4 py-3 sm:px-5">
						<span
							aria-hidden="true"
							class="flex size-8 flex-none items-center justify-center rounded-full border-2 text-sm font-bold {stop.status === 'todo'
								? 'border-ink bg-white'
								: 'border-brand bg-brand text-white'}">{i + 1}</span
						>
						<div class="flex min-w-0 flex-1 flex-col gap-1">
						<div class="flex items-start justify-between gap-3">
						<div class="flex min-w-0 flex-col">
							<a class="text-ink font-semibold underline-offset-2 hover:underline" href="/app/livraison/{stop.id}" aria-label="{stop.customerName}, voir ou modifier">{stop.customerName}</a>
							<span class="text-ink-3 text-sm">{stop.address}</span>
							{#if stop.note}<span class="text-ink-2 text-[13px]">{stop.note}</span>{/if}
							{#if stop.status === 'todo' && !stop.phone}<span class="text-ink-3 text-[13px]">Pas de numéro : client non prévenu</span>{/if}
							{#if stop.proofNote}<span class="text-ink-2 text-[13px]">« {stop.proofNote} »</span>{/if}
							{#if stop.failureReason}<span class="text-danger text-[13px]">{stop.failureReason}</span>{/if}
							{#if stop.status === 'todo' && round.status === 'started'}<a class="text-brand-ink text-[13px] font-medium" href="/s/{stop.trackingCode}" target="_blank" rel="noopener">Page de suivi du client</a>{/if}
						</div>
						<div class="flex flex-none flex-col items-end gap-1">
							<span class="rounded-full px-3 py-1 text-[13px] font-semibold whitespace-nowrap {c.cls}">{c.label}</span>
							{#if time(stop)}<span class="text-ink text-sm font-semibold whitespace-nowrap tabular-nums">{time(stop)}</span>{/if}
						</div>
						</div>
						{#if editable}
							<form method="POST" class="-ml-3 flex" {@attach enhanced()}>
								<input type="hidden" name="id" value={stop.id} />
								<button
									formaction="?/move&jour={data.day}"
									name="direction"
									value="up"
									aria-label="Livrer {stop.customerName} plus tôt"
									disabled={i === 0}
									class="text-ink-2 hover:bg-ground flex size-11 cursor-pointer items-center justify-center rounded-lg disabled:opacity-30"
								>
									<svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16"><path d="M3 10l5-5 5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" /></svg>
								</button>
								<button
									formaction="?/move&jour={data.day}"
									name="direction"
									value="down"
									aria-label="Livrer {stop.customerName} plus tard"
									disabled={i === round.deliveries.length - 1}
									class="text-ink-2 hover:bg-ground flex size-11 cursor-pointer items-center justify-center rounded-lg disabled:opacity-30"
								>
									<svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16"><path d="M3 6l5 5 5-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" /></svg>
								</button>
								<button
									formaction="?/remove&jour={data.day}"
									aria-label="Supprimer la livraison de {stop.customerName}"
									onclick={(e) => {
										if (!confirm(`Supprimer la livraison de ${stop.customerName} ?`)) e.preventDefault();
									}}
									class="text-ink-3 hover:bg-danger-soft hover:text-danger flex size-11 cursor-pointer items-center justify-center rounded-lg"
								>
									<svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" stroke-width="2" stroke-linecap="round" /></svg>
								</button>
							</form>
						{/if}
						</div>
					</li>
				{/each}
			</ol>

			{#if round.status !== 'finished'}
				<div class="flex flex-col gap-3 px-5 py-4">
					{#if form?.optimized?.round === round.id}
						<p class="bg-brand-soft text-brand-deep rounded-xl px-4 py-3" role="status">
							{form.optimized.savedKm >= 0.1
								? `Nouvel ordre : environ ${form.optimized.savedKm.toFixed(1).replace('.', ',')} km de moins (à vol d’oiseau).`
								: 'L’ordre était déjà le plus court.'}
							{form.optimized.unlocated ? ' Les adresses introuvables sur la carte sont placées à la fin.' : ''}
							Vérifiez les clients qui ont une contrainte d’heure.
						</p>
					{/if}
					{#if form?.sentRound === round.id && form.link}
						<div class="bg-brand-soft text-brand-deep flex flex-col gap-2 rounded-xl p-4">
							<p>
								<strong>{form.smsSent ? `Lien envoyé par SMS à ${round.driver.name}.` : form.hasPhone ? `Le SMS à ${round.driver.name} n’est pas parti : envoyez-lui ce lien.` : `${round.driver.name} n’a pas de numéro : envoyez-lui ce lien.`}</strong>
								Les clients recevront leur heure d’arrivée à son départ.
							</p>
							<div class="flex flex-wrap gap-2">
								<input class="field min-h-11 flex-1 text-sm" readonly value={form.link} aria-label="Lien de la tournée" />
								<button type="button" class="btn bg-brand-deep min-h-11 text-white" onclick={() => navigator.clipboard.writeText(form.link)}>Copier</button>
							</div>
						</div>
					{/if}
					<form method="POST" action="?/send" class="flex flex-wrap items-center justify-end gap-3" {@attach enhanced((p) => (pending = p))}>
						<input type="hidden" name="round" value={round.id} />
						<input type="hidden" name="day" value={data.day} />
						{#if round.deliveries.filter((d) => d.status === 'todo' && d.lat != null).length >= 3}
							<button class="btn border-field mr-auto border bg-white" formaction="?/optimize&jour={data.day}" disabled={pending}>
								Remettre dans le bon ordre
							</button>
						{/if}
						{#if round.isMe}
							<button class="btn bg-brand text-lg text-white" disabled={pending}>Ouvrir ma tournée</button>
						{:else}
							<button class="btn text-lg text-white {round.status === 'draft' ? 'bg-brand' : 'bg-ink-2'}" disabled={pending}>
								<svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18"><path d="M2 9l14-6-5 13-2.5-5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" /></svg>
								{round.status === 'draft' ? `Envoyer à ${round.driver.name}` : `Renvoyer le lien à ${round.driver.name}`}
							</button>
						{/if}
					</form>
				</div>
			{/if}
		</section>
	{:else}
		<section class="card flex flex-col items-start gap-4 p-8">
			<h2 class="text-2xl font-bold">Rien de prévu {isToday ? 'aujourd’hui' : 'ce jour-là'}</h2>
			<p class="text-ink-2">Notez vos livraisons au fil de l’eau : l’ordre et les heures se règlent ensuite.</p>
			<a class="btn bg-brand text-white" href="/app/ajouter?jour={data.day}">Ajouter une livraison</a>
		</section>
	{/each}
</div>
