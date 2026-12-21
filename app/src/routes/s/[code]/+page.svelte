<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import { dayOf, formatDay, formatTime, plural } from '#lib/format.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const isToday = $derived(data.day === dayOf());
	const onTheWay = $derived(data.status === 'todo' && data.roundStatus === 'started');

	const title = $derived.by(() => {
		if (data.status === 'delivered') return `Livrée à ${formatTime(data.doneAt)}`;
		if (data.status === 'failed') return 'La livraison n’a pas pu se faire';
		if (onTheWay && data.etaAt) return `Votre livraison arrive vers ${formatTime(data.etaAt)}`;
		if (onTheWay) return 'Votre livraison est en route';
		return isToday ? 'Votre livraison est prévue aujourd’hui' : `Votre livraison est prévue le ${formatDay(data.day)}`;
	});

	const subtitle = $derived.by(() => {
		if (data.status === 'delivered') return 'Merci et bonne journée !';
		if (data.status === 'failed') return `${data.business.name} va vous recontacter.`;
		if (onTheWay) return data.ahead === 0 ? `${data.driverName} est en route. Vous êtes son prochain arrêt.` : `${data.driverName} est en route. Encore ${plural(data.ahead, 'arrêt', 'arrêts')} avant vous.`;
		return 'L’heure précise vous sera envoyée par SMS au départ de la tournée.';
	});

	// Rafraîchissement toutes les 30 secondes tant que la livraison n'est pas faite.
	$effect(() => {
		if (data.status !== 'todo') return;
		const t = setInterval(() => invalidateAll(), 30_000);
		return () => clearInterval(t);
	});

	const steps = $derived([
		{ label: `Partie de ${data.business.name}`, time: data.startedAt ? formatTime(data.startedAt) : '', state: data.roundStatus === 'started' || data.roundStatus === 'finished' || data.status !== 'todo' ? 'done' : 'todo' },
		{ label: 'En route vers chez vous', time: onTheWay && data.etaAt ? `vers ${formatTime(data.etaAt)}` : '', state: onTheWay ? 'now' : data.status !== 'todo' ? 'done' : 'todo' },
		{ label: data.status === 'failed' ? 'Pas livrée' : 'Livrée', time: data.doneAt ? formatTime(data.doneAt) : '', state: data.status === 'delivered' ? 'done' : data.status === 'failed' ? 'failed' : 'todo' }
	]);
</script>

<svelte:head>
	<title>Suivi de livraison · {data.business.name}</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<main class="mx-auto flex min-h-screen max-w-md flex-col bg-white">
	<header class="flex flex-col gap-2 px-5 pt-7 pb-6">
		<span class="text-brand-ink text-[15px] font-semibold">{data.business.name}</span>
		<h1 class="text-[34px] leading-[1.08] font-bold">{title}</h1>
		<p class="text-ink-2 text-[17px]">{subtitle}</p>
	</header>

	<section aria-label="Étapes" class="border-line-soft border-y px-5 py-5">
		<ol class="flex flex-col gap-3.5">
			{#each steps as step (step.label)}
				<li class="flex items-center gap-3">
					{#if step.state === 'done'}
						<span aria-hidden="true" class="bg-brand flex size-[22px] flex-none items-center justify-center rounded-full">
							<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l5 5L19 7" /></svg>
						</span>
					{:else if step.state === 'now'}
						<span aria-hidden="true" class="bg-going border-ink size-[22px] flex-none rounded-full border-2"></span>
					{:else if step.state === 'failed'}
						<span aria-hidden="true" class="bg-danger size-[22px] flex-none rounded-full"></span>
					{:else}
						<span aria-hidden="true" class="border-field size-[22px] flex-none rounded-full border-2"></span>
					{/if}
					<span class="flex-1 {step.state === 'now' ? 'font-bold' : step.state === 'todo' ? 'text-ink-3' : 'text-ink-2'}">{step.label}</span>
					{#if step.time}<span class="text-sm {step.state === 'now' ? 'font-semibold' : 'text-ink-3'}">{step.time}</span>{/if}
				</li>
			{/each}
		</ol>
	</section>

	<div class="mt-auto flex flex-col gap-3 px-4 pt-6 pb-5">
		{#if data.business.phone}
			<a class="btn border-ink text-ink min-h-13 rounded-xl border" href="tel:{data.business.phone.replace(/\s/g, '')}">
				<svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M5 3h3l1.5 4-2 1.5a9 9 0 0 0 4 4l1.5-2 4 1.5v3a2 2 0 0 1-2 2C8.4 17 3 11.6 3 5a2 2 0 0 1 2-2z" /></svg>
				Appeler {data.business.name}
			</a>
		{/if}
		<span class="text-ink-3 text-center text-[13px]">Suivi fourni par Arrivo</span>
	</div>
</main>
