<script>
	import '../scss/custom.scss';
	import Header from '$lib/Header.svelte';
	import Footer from '$lib/Footer.svelte';
	import Toasts from '$lib/components/Toasts.svelte';
	import { onDestroy } from 'svelte';
	import { page } from '$app/stores';
	import { cleanupAuthSubscriptions } from '$store/user';

	export let data;

	// Pages override the layout's metadata by returning `meta` from their own load function.
	$: meta = { ...data.meta, ...$page.data.meta };
	$: jsonLd = [meta.jsonLd ?? []].flat().map(serializeJsonLd);

	// Escaping "<" keeps page content from closing the script element.
	function serializeJsonLd(value) {
		return JSON.stringify(value).replace(/</g, '\\u003c');
	}

	// Cleanup auth subscriptions on app unmount
	onDestroy(() => {
		cleanupAuthSubscriptions();
	});
</script>

<svelte:head>
	<title>{meta.title}</title>
	<meta name="description" content={meta.description} />
	<meta name="theme-color" content={meta.themeColor} />
	<meta property="og:type" content={meta.type} />
	<meta property="og:title" content={meta.title} />
	<meta property="og:description" content={meta.description} />
	<meta property="og:site_name" content={meta.siteName} />
	<meta property="og:url" content={meta.url} />
	<meta property="og:image" content={meta.image} />
	{#if meta.imageAlt}
		<meta property="og:image:alt" content={meta.imageAlt} />
		<meta name="twitter:image:alt" content={meta.imageAlt} />
	{/if}
	{#if meta.imageWidth && meta.imageHeight}
		<meta property="og:image:width" content={meta.imageWidth} />
		<meta property="og:image:height" content={meta.imageHeight} />
	{/if}
	<meta name="twitter:card" content={meta.twitterCard} />
	<meta name="twitter:title" content={meta.title} />
	<meta name="twitter:description" content={meta.description} />
	<meta name="twitter:image" content={meta.image} />
	<link rel="canonical" href={meta.url} />
	{#each jsonLd as json}
		{@html `<script type="application/ld+json">${json}<\/script>`}
	{/each}
</svelte:head>

<Header />
<main>
	<slot />
	<Toasts position="top-right" />
</main>
<Footer />
