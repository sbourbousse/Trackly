<script lang="ts">
	/**
	 * Champs d'une livraison, communs à l'ajout et à la modification.
	 * Les valeurs de départ sont lues une seule fois.
	 */
	import { untrack } from 'svelte';
	import AddressInput from '#lib/AddressInput.svelte';
	import { formatDay } from '#lib/format.ts';

	type Values = { customerName: string; address: string; phone: string; note: string; day: string; driverId: string };

	let {
		initial,
		today,
		tomorrow,
		drivers,
		day = $bindable()
	}: {
		initial: Values;
		today: string;
		tomorrow: string;
		drivers: Array<{ id: string; name: string }>;
		day?: string;
	} = $props();

	day = untrack(() => initial.day);
	let driverId = $state(untrack(() => initial.driverId || drivers[0]?.id || ''));
	let address = $state(untrack(() => initial.address));
	let otherDay = $state(untrack(() => initial.day !== today && initial.day !== tomorrow));

	const choice = (on: boolean) =>
		`btn min-h-12 border text-[15px] ${on ? 'border-ink bg-ink text-white' : 'border-field bg-white text-ink'}`;
</script>

<label class="flex flex-col gap-1.5 text-sm font-semibold">
	Pour qui ?
	<input class="field text-base font-normal" name="customerName" required autocomplete="off" defaultValue={initial.customerName} />
</label>

<div class="flex flex-col gap-1.5">
	<label for="address" class="text-sm font-semibold">À quelle adresse ?</label>
	<AddressInput bind:value={address} />
</div>

<label class="flex flex-col gap-1.5 text-sm font-semibold">
	<span>Son numéro <span class="text-ink-3 font-normal">(facultatif)</span></span>
	<input class="field text-base font-normal" type="tel" name="phone" autocomplete="off" placeholder="06 12 34 56 78" defaultValue={initial.phone} />
	<span class="text-ink-3 text-[13px] font-normal">Avec un numéro, le client reçoit son heure d’arrivée par SMS.</span>
</label>

<label class="flex flex-col gap-1.5 text-sm font-semibold">
	<span>Un mot pour le livreur <span class="text-ink-3 font-normal">(facultatif)</span></span>
	<textarea class="field resize-none text-base font-normal" name="note" rows="2" placeholder="Code porte, étage, « avant 13 h si possible »…" defaultValue={initial.note}></textarea>
</label>

<fieldset class="flex flex-col gap-2">
	<legend class="mb-2 text-sm font-semibold">Quel jour ?</legend>
	<div class="grid grid-cols-3 gap-2">
		<button type="button" aria-pressed={!otherDay && day === today} class={choice(!otherDay && day === today)} onclick={() => ((day = today), (otherDay = false))}>Aujourd’hui</button>
		<button type="button" aria-pressed={!otherDay && day === tomorrow} class={choice(!otherDay && day === tomorrow)} onclick={() => ((day = tomorrow), (otherDay = false))}>Demain</button>
		<button type="button" aria-pressed={otherDay} class={choice(otherDay)} onclick={() => (otherDay = true)}>Autre jour</button>
	</div>
	{#if otherDay}
		<label class="flex flex-col gap-1.5 text-sm font-semibold">
			Date
			<input class="field text-base font-normal" type="date" min={today} bind:value={day} required />
		</label>
	{:else if day}
		<span class="text-ink-3 text-[13px]">{formatDay(day)}</span>
	{/if}
	<input type="hidden" name="day" value={day} />
</fieldset>

{#if drivers.length > 1}
	<fieldset class="flex flex-col gap-2">
		<legend class="mb-2 text-sm font-semibold">Qui livre ?</legend>
		<div class="flex flex-wrap gap-2">
			{#each drivers as d (d.id)}
				<button type="button" aria-pressed={driverId === d.id} class={choice(driverId === d.id)} onclick={() => (driverId = d.id)}>{d.name}</button>
			{/each}
		</div>
	</fieldset>
{/if}
<input type="hidden" name="driverId" value={driverId} />
