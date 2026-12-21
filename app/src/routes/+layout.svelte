<script lang="ts">
	import './layout.css';
	import favicon from '#lib/assets/favicon.svg';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	// Signale que la page est interactive (boutons actifs) : les tests automatisés et les
	// scripts de démo attendent ce signal avant de cliquer.
	$effect(() => {
		document.documentElement.dataset.ready = '';
	});
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<title>Arrivo</title>
</svelte:head>

{@render children()}
