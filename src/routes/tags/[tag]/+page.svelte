<script>
	import Collections from '$lib/Collections.svelte';
	import { page } from '$app/stores';

	export let data;
	$: tag = data.tag || $page.params.tag;
</script>

<svelte:head>
	<title>{data.meta.title}</title>
	<meta name="description" content={data.meta.description} />
	<meta property="og:title" content={data.meta.title} />
	<meta property="og:description" content={data.meta.description} />
</svelte:head>

<div class="container white pt-4">
	<h2>Collections tagged <span class="badge bg-primary">{tag}</span></h2>
	{#if data.collections.length === 0}
		<p>No collections found for this tag.</p>
	{:else}
		<Collections collections={data.collections} grid list limit={-1} />
	{/if}
</div>
