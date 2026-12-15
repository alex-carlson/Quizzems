<script>
	import { onMount } from 'svelte';

	export let slot;
	export let format = 'auto';
	export let fullWidthResponsive = true;

	const client = 'ca-pub-4273308271158789';

	onMount(() => {
		try {
			(window.adsbygoogle = window.adsbygoogle || []).push({});
		} catch (e) {
			console.error('AdSense error', e);
		}
	});
</script>

<div class="container my-3">
	<ins
		class="adsbygoogle"
		style="display:block"
		data-ad-client={client}
		data-ad-slot={slot}
		data-ad-format={format}
		data-full-width-responsive={fullWidthResponsive ? 'true' : 'false'}
	></ins>
</div>

<style>
	/* Collapse the slot when AdSense has no ad to serve */
	.container:has(ins[data-ad-status='unfilled']) {
		display: none;
	}
</style>
