<script lang="ts">
	import { page } from '$app/state';
	import Logo from '#lib/Logo.svelte';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();

	const links = [
		{ href: '/app', label: 'Aujourd’hui' },
		{ href: '/app/reglages', label: 'Réglages' }
	];
	const current = (href: string) =>
		href === '/app' ? page.url.pathname === '/app' || page.url.pathname === '/app/ajouter' : page.url.pathname.startsWith(href);
</script>

<div class="min-h-screen">
	<header class="border-line border-b bg-white">
		<div class="mx-auto flex min-h-16 max-w-6xl items-center gap-x-4 px-4 sm:gap-x-8 sm:px-8">
			<a href="/app" class="text-ink no-underline"><Logo /></a>
			<nav aria-label="Navigation principale" class="flex flex-1 gap-1">
				{#each links as link (link.href)}
					<a
						href={link.href}
						aria-current={current(link.href) ? 'page' : undefined}
						class="rounded-lg px-3 py-3 font-medium no-underline sm:px-4 {current(link.href)
							? 'bg-brand-soft text-brand-ink font-semibold'
							: 'text-ink-2 hover:bg-ground'}">{link.label}</a
					>
				{/each}
			</nav>
			<div class="text-ink-3 hidden items-center gap-3 text-sm sm:flex">
				<span>{data.business.name}</span>
				<form method="POST" action="/deconnexion">
					<button class="text-ink-2 hover:text-ink min-h-11 cursor-pointer px-2 font-medium underline-offset-2 hover:underline">Déconnexion</button>
				</form>
			</div>
		</div>
	</header>

	<main class="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-6 sm:px-8 sm:py-8">
		{@render children()}
	</main>
</div>
