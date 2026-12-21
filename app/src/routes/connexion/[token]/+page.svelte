<script lang="ts">
	import Logo from '#lib/Logo.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head><title>Connexion · Arrivo</title></svelte:head>

<main class="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-8 px-5 py-10">
	<Logo size={26} />
	{#if data.valid}
		<form method="POST" class="flex flex-col gap-4">
			<h1 class="text-4xl font-bold">Bienvenue</h1>
			<button class="btn bg-brand text-lg text-white">Ouvrir Arrivo</button>
		</form>
	{:else}
		<section class="flex flex-col gap-4">
			<h1 class="text-3xl font-bold">Ce lien ne fonctionne plus</h1>
			<p class="text-ink-2 text-lg">Il a déjà servi ou il a plus de 20 minutes. Demandez-en un nouveau, ça prend dix secondes.</p>
			<a class="btn bg-brand text-white" href="/connexion">Recevoir un nouveau lien</a>
		</section>
	{/if}
</main>
