<script lang="ts">
	import { enhanced } from '#lib/forms.ts';
	import Logo from '#lib/Logo.svelte';
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();
	let pending = $state(false);
</script>

<svelte:head><title>Connexion · Arrivo</title></svelte:head>

<main class="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-8 px-5 py-10">
	<Logo size={26} />

	{#if form?.sent}
		<section class="card flex flex-col gap-3 p-6">
			<h1 class="text-3xl font-bold">Regardez vos emails</h1>
			<p class="text-ink-2">
				Si <strong class="text-ink">{form.email}</strong> a un compte, un lien de connexion vient de lui être envoyé. Il est
				valable 20 minutes.
			</p>
			{#if form.devLink}
				<p class="bg-note text-note-ink rounded-lg p-3 text-sm">
					Mode développement : <a class="font-semibold break-all underline" href={form.devLink}>ouvrir le lien</a>
				</p>
			{/if}
			<a class="text-brand-ink mt-2 font-semibold" href="/connexion">Utiliser une autre adresse</a>
		</section>
	{:else}
		<section class="flex flex-col gap-6">
			<div class="flex flex-col gap-2">
				<h1 class="text-4xl font-bold">Connexion</h1>
				<p class="text-ink-2 text-lg">Pas de mot de passe : on vous envoie un lien par email.</p>
			</div>

			<form
				method="POST"
				class="flex flex-col gap-4"
				{@attach enhanced((p) => (pending = p))}
			>
				<label class="flex flex-col gap-1.5 text-sm font-semibold">
					Votre adresse email
					<input class="field text-base font-normal" type="email" name="email" autocomplete="email" required defaultValue={form?.email ?? ''} />
				</label>
				{#if form?.error}<p class="text-danger text-sm font-medium" role="alert">{form.error}</p>{/if}
				<button class="btn bg-brand text-lg text-white" disabled={pending}>Recevoir mon lien</button>
			</form>

			<p class="text-ink-2">Pas encore de compte ? <a class="text-brand-ink font-semibold" href="/inscription">Créer mon espace</a></p>
		</section>
	{/if}
</main>
