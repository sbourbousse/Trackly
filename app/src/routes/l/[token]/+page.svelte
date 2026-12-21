<script lang="ts">
	import { page } from '$app/state';
	import { enhanced } from '#lib/forms.ts';
	import { formatTime, plural } from '#lib/format.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const stops = $derived(data.deliveries);
	const todo = $derived(stops.filter((d) => d.status === 'todo'));
	const done = $derived(stops.length - todo.length);
	const next = $derived(todo[0]);
	const after = $derived(todo.slice(1));
	const justDelivered = $derived(form?.delivered ? stops.find((d) => d.id === form.delivered) : undefined);

	let failing = $state(false);
	let pending = $state(false);

	const directions = (s: { address: string; lat: number | null; lng: number | null }) =>
		`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(s.lat != null ? `${s.lat},${s.lng}` : s.address)}`;

	const reasons = ['Personne sur place', 'Adresse introuvable', 'Refusée par le client', 'Autre problème'];
</script>

<svelte:head>
	<title>Ma tournée · {data.business.name}</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<main class="mx-auto flex min-h-screen max-w-md flex-col gap-4 px-4 pt-5 pb-8">
	<header class="flex flex-col gap-2 px-1">
		<div class="flex items-baseline justify-between gap-3">
			<h1 class="text-[26px] font-bold">Bonjour {data.driverName}</h1>
			<span class="text-ink-3 text-sm">{data.business.name}</span>
		</div>
		{#if data.status !== 'sent'}
			<div class="flex items-center gap-3">
				<div role="img" aria-label="{done} livraisons faites sur {stops.length}" class="bg-line h-2 flex-1 overflow-hidden rounded">
					<div class="bg-brand h-full" style="width: {stops.length ? (done / stops.length) * 100 : 0}%"></div>
				</div>
				<span class="text-sm font-semibold">{done} sur {stops.length}</span>
			</div>
		{/if}
	</header>

	{#if justDelivered}
		<section class="flex flex-col gap-4" aria-live="polite">
			<div class="flex flex-col gap-3 px-1">
				<span aria-hidden="true" class="bg-brand flex size-16 items-center justify-center rounded-full">
					<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l5 5L19 7" /></svg>
				</span>
				<h2 class="text-[32px] leading-tight font-bold">Livré chez {justDelivered.customerName}</h2>
				<p class="text-ink-2 text-[17px]">Enregistré à {formatTime(justDelivered.doneAt)}. La boutique est prévenue.</p>
			</div>
			<form method="POST" action="?/note" class="card flex flex-col gap-3 p-5" {@attach enhanced(undefined, { reset: false })}>
				<input type="hidden" name="id" value={justDelivered.id} />
				<label class="flex flex-col gap-1.5 text-sm font-semibold">
					<span>Laisser un mot <span class="text-ink-3 font-normal">(si besoin)</span></span>
					<textarea class="field resize-none text-base font-normal" name="note" rows="2" placeholder="Ex. : remis au voisin du 3e" defaultValue={justDelivered.proofNote ?? ''}></textarea>
				</label>
				<button class="btn border-ink self-start border bg-white">Enregistrer le mot</button>
			</form>
			<div class="flex flex-col gap-1">
				<a href={page.url.pathname} class="btn bg-ink flex min-h-16 flex-col gap-0 text-white">
					{#if next}
						<span class="text-lg font-bold">Arrêt suivant</span>
						<span class="text-line text-sm font-normal">{next.customerName} · {next.address}</span>
					{:else}
						<span class="text-lg font-bold">Terminer</span>
					{/if}
				</a>
				<form method="POST" action="?/undo" {@attach enhanced()}>
					<input type="hidden" name="id" value={justDelivered.id} />
					<button class="text-ink-2 min-h-11 w-full cursor-pointer font-semibold">Annuler, ce n’est pas encore livré</button>
				</form>
			</div>
		</section>
	{:else if data.status === 'sent'}
		<section class="card flex flex-col gap-4 p-5">
			<h2 class="text-2xl font-bold">{plural(stops.length, 'arrêt', 'arrêts')} aujourd’hui</h2>
			<p class="text-ink-2">Quand vous partez, chaque client qui a un numéro reçoit un SMS avec son heure d’arrivée.</p>
			<form method="POST" action="?/start" {@attach enhanced((p) => (pending = p))}>
				<button class="btn bg-brand min-h-16 w-full text-xl text-white" disabled={pending}>Je pars</button>
			</form>
		</section>
	{:else if data.status === 'finished' || !next}
		<section class="card flex flex-col gap-3 p-6">
			<h2 class="text-3xl font-bold">Tournée terminée</h2>
			<p class="text-ink-2 text-lg">{plural(done, 'arrêt fait', 'arrêts faits')}. Merci !</p>
		</section>
	{:else}
		<section aria-label="Prochain arrêt" class="border-ink flex flex-col gap-3 rounded-2xl border-2 bg-white p-5">
			<span class="text-ink-3 text-[13px] font-semibold tracking-wider uppercase">Prochain arrêt{next.etaAt ? ` · vers ${formatTime(next.etaAt)}` : ''}</span>
			<div class="flex flex-col gap-0.5">
				<h2 class="text-[32px] leading-tight font-bold">{next.customerName}</h2>
				<span class="text-ink-2 text-lg">{next.address}</span>
			</div>
			{#if next.note}<p class="bg-note text-note-ink rounded-lg px-3 py-2.5 font-medium">{next.note}</p>{/if}
			<div class="grid gap-2.5 {next.phone ? 'grid-cols-2' : 'grid-cols-1'}">
				<a class="btn border-ink text-ink min-h-13 rounded-xl border" href={directions(next)} target="_blank" rel="noopener">
					<svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3 10l14-7-7 14-1.5-5.5z" /></svg>
					Itinéraire
				</a>
				{#if next.phone}
					<a class="btn border-ink text-ink min-h-13 rounded-xl border" href="tel:{next.phone.replace(/\s/g, '')}">
						<svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M5 3h3l1.5 4-2 1.5a9 9 0 0 0 4 4l1.5-2 4 1.5v3a2 2 0 0 1-2 2C8.4 17 3 11.6 3 5a2 2 0 0 1 2-2z" /></svg>
						Appeler
					</a>
				{/if}
			</div>

			{#if failing}
				<form method="POST" action="?/fail" class="bg-ground flex flex-col gap-2 rounded-xl p-3" {@attach enhanced((p) => (pending = p))}>
					<input type="hidden" name="id" value={next.id} />
					<p class="font-semibold">Pourquoi ?</p>
					{#each reasons as reason (reason)}
						<button name="reason" value={reason} class="btn border-field min-h-12 justify-start border bg-white text-left font-medium" disabled={pending}>{reason}</button>
					{/each}
					<button type="button" class="text-ink-2 min-h-11 cursor-pointer font-semibold" onclick={() => (failing = false)}>Retour</button>
				</form>
			{:else}
				<form method="POST" action="?/deliver" {@attach enhanced((p) => (pending = p))}>
					<input type="hidden" name="id" value={next.id} />
					<button class="btn bg-brand min-h-16 w-full rounded-xl text-xl font-bold text-white" disabled={pending}>
						<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l5 5L19 7" /></svg>
						C’est livré
					</button>
				</form>
				<button type="button" class="text-ink-2 min-h-11 cursor-pointer font-semibold" onclick={() => (failing = true)}>Je n’ai pas pu livrer</button>
			{/if}
		</section>
	{/if}

	{#if !justDelivered && after.length}
		<section aria-labelledby="ensuite" class="flex flex-col gap-1.5">
			<h2 id="ensuite" class="text-ink-3 px-1 font-sans text-sm font-semibold tracking-normal">{data.status === 'sent' ? 'Dans l’ordre' : 'Ensuite'}</h2>
			<ol class="card overflow-hidden">
				{#each data.status === 'sent' ? todo : after as s (s.id)}
					<li class="border-line-soft flex min-h-14 items-center gap-3 border-b px-4 py-2 last:border-b-0">
						<span aria-hidden="true" class="text-ink-3 w-6 flex-none font-bold">{stops.indexOf(s) + 1}</span>
						<span class="flex min-w-0 flex-1 flex-col">
							<span class="text-[15px] font-semibold">{s.customerName}</span>
							<span class="text-ink-3 truncate text-[13px]">{s.address}</span>
						</span>
						{#if s.etaAt}<span class="text-ink-2 flex-none text-[13px] font-medium">vers {formatTime(s.etaAt)}</span>{/if}
					</li>
				{/each}
			</ol>
		</section>
	{/if}

</main>
