<script>
	import Collections from '$lib/Collections.svelte';
	import { page } from '$app/stores';

	export let data;
	$: tag = data.tag || $page.params.tag;
</script>

<div class="container white pt-4">
	<h2>Collections tagged <span class="badge bg-primary">{tag}</span></h2>
	{#if data.collections.length === 0}
		<p>No collections found for this tag.</p>
	{:else}
		<Collections collections={data.collections} grid list limit={-1} />
	{/if}
</div>
