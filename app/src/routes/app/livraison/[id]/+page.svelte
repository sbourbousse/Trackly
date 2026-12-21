<script lang="ts">
	import DeliveryFields from '#lib/DeliveryFields.svelte';
	import { enhanced } from '#lib/forms.ts';
	import { formatDay, formatTime } from '#lib/format.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const d = $derived(data.delivery);
	const initial = $derived(
		form?.values ?? {
			customerName: d.customerName,
			address: d.address,
			phone: d.phone ?? '',
			note: d.note ?? '',
			day: data.day,
			driverId: data.driverId
		}
	);
	let pending = $state(false);
</script>

<svelte:head><title>{d.customerName} · Arrivo</title></svelte:head>

<div class="mx-auto flex w-full max-w-xl flex-col gap-6">
	<div class="flex flex-col gap-1">
		<a href="/app?jour={data.day}" class="text-brand-ink flex min-h-11 items-center self-start font-medium no-underline">‹ Retour</a>
		<h1 class="text-4xl font-bold">{data.editable ? 'Modifier la livraison' : d.customerName}</h1>
	</div>

	{#if data.editable}
		{#key form}
			<form method="POST" action="?/save" class="flex flex-col gap-5" {@attach enhanced((p) => (pending = p), { reset: false })}>
				<DeliveryFields {initial} today={data.today} tomorrow={data.tomorrow} drivers={data.drivers} />

				{#if form?.error}<p class="text-danger font-medium" role="alert">{form.error}</p>{/if}

				<div class="flex flex-col gap-1 pt-2">
					<button class="btn bg-brand min-h-14 text-lg text-white" disabled={pending}>Enregistrer</button>
					<button
						class="text-danger min-h-11 cursor-pointer font-semibold"
						formaction="?/remove"
						formnovalidate
						disabled={pending}
						onclick={(e) => {
							if (!confirm(`Supprimer la livraison de ${d.customerName} ?`)) e.preventDefault();
						}}>Supprimer cette livraison</button
					>
				</div>
			</form>
		{/key}
	{:else}
		<div class="card flex flex-col gap-2 p-6">
			<p class="text-ink-2">{d.address}</p>
			<p class="font-semibold">
				{#if d.status === 'delivered'}Livrée {d.doneAt ? `à ${formatTime(d.doneAt)}` : ''}
				{:else if d.status === 'failed'}Pas livrée{d.failureReason ? ` : ${d.failureReason}` : ''}
				{:else}Prévue {formatDay(data.day)}, jour passé{/if}
			</p>
			{#if d.proofNote}<p class="text-ink-2">« {d.proofNote} »</p>{/if}
			<p class="text-ink-3 text-sm">Une livraison faite ou passée ne se modifie plus.</p>
		</div>
	{/if}
</div>
