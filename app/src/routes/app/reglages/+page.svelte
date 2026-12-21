<script lang="ts">
	import { enhanced } from '#lib/forms.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<svelte:head><title>Réglages · Arrivo</title></svelte:head>

<h1 class="text-4xl font-bold">Réglages</h1>

<div class="grid items-start gap-6 lg:grid-cols-2">
	<section class="card flex flex-col gap-5 p-6" aria-labelledby="commerce">
		<h2 id="commerce" class="text-2xl font-bold">Votre commerce</h2>
		<form method="POST" action="?/business" class="flex flex-col gap-4" {@attach enhanced(undefined, { reset: false })}>
			<label class="flex flex-col gap-1.5 text-sm font-semibold">
				Nom affiché aux clients
				<input class="field text-base font-normal" name="name" required defaultValue={data.business.name} />
			</label>
			<label class="flex flex-col gap-1.5 text-sm font-semibold">
				Téléphone
				<input class="field text-base font-normal" type="tel" name="phone" defaultValue={data.business.phone} />
				<span class="text-ink-3 text-[13px] font-normal">Les clients peuvent vous appeler depuis la page de suivi.</span>
			</label>
			<label class="flex flex-col gap-1.5 text-sm font-semibold">
				Adresse de départ des tournées
				<input class="field text-base font-normal" name="address" defaultValue={data.business.address} />
				<span class="text-ink-3 text-[13px] font-normal">
					{data.business.address && !data.business.located
						? 'Adresse introuvable sur la carte : les heures d’arrivée seront moins précises.'
						: 'Sert à calculer l’heure d’arrivée du premier client.'}
				</span>
			</label>
			{#if form?.section === 'business' && form.error}<p class="text-danger font-medium" role="alert">{form.error}</p>{/if}
			{#if form?.section === 'business' && form.saved}<p class="text-brand-ink font-medium" role="status">Enregistré.</p>{/if}
			<button class="btn bg-brand self-start text-white">Enregistrer</button>
		</form>
	</section>

	<section class="card flex flex-col gap-5 p-6" aria-labelledby="livreurs">
		<div class="flex flex-col gap-1">
			<h2 id="livreurs" class="text-2xl font-bold">Livreurs</h2>
			<p class="text-ink-2">Chaque livreur reçoit sa tournée par un lien SMS, sans compte ni application.</p>
		</div>

		<ul class="flex flex-col gap-3">
			{#each data.drivers as d (d.id)}
				<li class="border-line-soft rounded-xl border p-4">
					<form method="POST" action="?/updateDriver" class="flex flex-wrap items-end gap-3" {@attach enhanced(undefined, { reset: false })}>
						<input type="hidden" name="id" value={d.id} />
						<label class="flex min-w-36 flex-1 flex-col gap-1 text-sm font-semibold">
							Prénom {#if d.isMe}<span class="text-ink-3 font-normal">(vous)</span>{/if}
							<input class="field text-base font-normal" name="name" required defaultValue={d.name} />
						</label>
						<label class="flex min-w-36 flex-1 flex-col gap-1 text-sm font-semibold">
							Téléphone
							<input class="field text-base font-normal" type="tel" name="phone" defaultValue={d.phone} />
						</label>
						<div class="flex gap-2">
							<button class="btn border-ink border bg-white">Enregistrer</button>
							{#if !d.isMe}
								<button
									class="btn text-danger hover:bg-danger-soft"
									formaction="?/archiveDriver"
									onclick={(e) => {
										if (!confirm(`Retirer ${d.name} des livreurs ?`)) e.preventDefault();
									}}>Retirer</button
								>
							{/if}
						</div>
					</form>
				</li>
			{/each}
		</ul>

		<form method="POST" action="?/addDriver" class="flex flex-wrap items-end gap-3" {@attach enhanced()}>
			<label class="flex min-w-36 flex-1 flex-col gap-1 text-sm font-semibold">
				Prénom du nouveau livreur
				<input class="field text-base font-normal" name="name" required />
			</label>
			<label class="flex min-w-36 flex-1 flex-col gap-1 text-sm font-semibold">
				Téléphone
				<input class="field text-base font-normal" type="tel" name="phone" />
			</label>
			<button class="btn bg-brand text-white">Ajouter</button>
		</form>
		{#if form?.section === 'drivers' && form.error}<p class="text-danger font-medium" role="alert">{form.error}</p>{/if}
	</section>
</div>

<form method="POST" action="/deconnexion" class="sm:hidden">
	<button class="btn border-field w-full border bg-white">Se déconnecter</button>
</form>
