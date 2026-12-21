<script lang="ts">
	let { size = 22 }: { size?: number } = $props();
</script>

<span class="font-display inline-flex items-center gap-2 font-bold tracking-tight" style="font-size: {size}px">
	<svg aria-hidden="true" width={size + 4} height={size + 4} viewBox="0 0 26 26">
		<path d="M13 2a8 8 0 0 0-8 8c0 6 8 14 8 14s8-8 8-14a8 8 0 0 0-8-8z" fill="#0B7A6E" />
		<circle cx="13" cy="10" r="3" fill="#FFFFFF" />
	</svg>
	Arrivo
</span>
