<script lang="ts">
	import { enhanced } from '#lib/forms.ts';
	import Logo from '#lib/Logo.svelte';
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();
	let pending = $state(false);
</script>

<svelte:head><title>Créer mon espace · Arrivo</title></svelte:head>

<main class="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-8 px-5 py-10">
	<Logo size={26} />

	{#if form?.sent}
		<section class="card flex flex-col gap-3 p-6">
			<h1 class="text-3xl font-bold">Regardez vos emails</h1>
			<p class="text-ink-2">Un lien pour ouvrir votre espace vient d’être envoyé à <strong class="text-ink">{form.email}</strong>.</p>
			{#if form.devLink}
				<p class="bg-note text-note-ink rounded-lg p-3 text-sm">
					Mode développement : <a class="font-semibold break-all underline" href={form.devLink}>ouvrir le lien</a>
				</p>
			{/if}
		</section>
	{:else}
		<section class="flex flex-col gap-6">
			<div class="flex flex-col gap-2">
				<h1 class="text-4xl font-bold">Créer mon espace</h1>
				<p class="text-ink-2 text-lg">Trois informations, et vous pouvez noter vos premières livraisons.</p>
			</div>
			<form
				method="POST"
				class="flex flex-col gap-4"
				{@attach enhanced((p) => (pending = p))}
			>
				<label class="flex flex-col gap-1.5 text-sm font-semibold">
					Le nom de votre commerce
					<input class="field text-base font-normal" name="business" autocomplete="organization" required defaultValue={form?.business ?? ''} />
				</label>
				<label class="flex flex-col gap-1.5 text-sm font-semibold">
					Votre prénom
					<input class="field text-base font-normal" name="name" autocomplete="given-name" required defaultValue={form?.name ?? ''} />
				</label>
				<label class="flex flex-col gap-1.5 text-sm font-semibold">
					Votre adresse email
					<input class="field text-base font-normal" type="email" name="email" autocomplete="email" required defaultValue={form?.email ?? ''} />
				</label>
				{#if form?.error}<p class="text-danger text-sm font-medium" role="alert">{form.error}</p>{/if}
				<button class="btn bg-brand text-lg text-white" disabled={pending}>Créer mon espace</button>
			</form>
			<p class="text-ink-2">Déjà un compte ? <a class="text-brand-ink font-semibold" href="/connexion">Me connecter</a></p>
		</section>
	{/if}
</main>
