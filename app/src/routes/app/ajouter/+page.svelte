<script lang="ts">
	import DeliveryFields from '#lib/DeliveryFields.svelte';
	import { enhanced } from '#lib/forms.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	// Après une erreur, on remet ce qui a été saisi ; après « Ajouter et en saisir une autre »,
	// on garde seulement le jour et le livreur.
	const initial = $derived({
		customerName: form?.values?.customerName ?? '',
		address: form?.values?.address ?? '',
		phone: form?.values?.phone ?? '',
		note: form?.values?.note ?? '',
		day: form?.values?.day ?? form?.day ?? data.day,
		driverId: form?.values?.driverId ?? form?.driverId ?? ''
	});
	let day = $state<string>();
	let pending = $state(false);
</script>

<svelte:head><title>Nouvelle livraison · Arrivo</title></svelte:head>

<div class="mx-auto flex w-full max-w-xl flex-col gap-6">
	<div class="flex flex-col gap-1">
		<a href="/app?jour={day ?? data.day}" class="text-brand-ink flex min-h-11 items-center self-start font-medium no-underline">‹ Retour</a>
		<h1 class="text-4xl font-bold">Nouvelle livraison</h1>
	</div>

	{#if form?.added}
		<p class="bg-brand-soft text-brand-deep rounded-xl px-5 py-3" role="status">
			<strong>{form.added}</strong> est ajouté{form.located ? '' : ', mais l’adresse n’a pas été trouvée sur la carte : vérifiez-la'}.
		</p>
	{/if}

	{#key form}
		<form method="POST" class="flex flex-col gap-5" {@attach enhanced((p) => (pending = p))}>
			<DeliveryFields {initial} today={data.today} tomorrow={data.tomorrow} drivers={data.drivers} bind:day />

			{#if form?.error}<p class="text-danger font-medium" role="alert">{form.error}</p>{/if}

			<div class="flex flex-col gap-1 pt-2">
				<button class="btn bg-brand min-h-14 text-lg text-white" disabled={pending}>Ajouter</button>
				<button class="text-brand-ink min-h-11 cursor-pointer font-semibold" name="again" value="1" disabled={pending}>Ajouter et en saisir une autre</button>
			</div>
		</form>
	{/key}
</div>
