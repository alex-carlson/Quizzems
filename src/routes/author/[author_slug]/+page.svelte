<script>
	import ProfilePicture from '$lib/ProfilePicture.svelte';
	import CollectionCard from '$lib/components/CollectionCard.svelte';
	import { goto } from '$app/navigation';

	export let data;
	$: author = data.userData;

	function handleCollectionNavigate(collection) {
		return goto(
			`/quiz/${encodeURIComponent(collection.profiles.username_slug)}/${encodeURIComponent(collection.slug)}`,
			{ state: { collectionId: collection.id } }
		);
	}
</script>

<svelte:head>
	<title>{data.meta.title}</title>
	<meta name="description" content={data.meta.description} />
	<meta property="og:type" content="profile" />
	<meta property="og:title" content={data.meta.title} />
	<meta property="og:description" content={data.meta.description} />
	<meta property="og:image" content={data.meta.image} />
	<meta property="og:url" content={data.meta.url} />
	<meta name="twitter:title" content={data.meta.title} />
	<meta name="twitter:description" content={data.meta.description} />
	<meta name="twitter:image" content={data.meta.image} />
</svelte:head>

<div class="container mb-4">
	<div class="row align-items-center align-items-md-center white p-4">
		<div class="col-12 col-md-auto text-center text-md-start mb-3 mb-md-0">
			<ProfilePicture userId={author.id} size={150} isRound={true} />
		</div>
		<div class="col-12 col-md text-center text-md-start">
			<h1 class="mb-1">{author.username}</h1>
			<p class="mb-2">{data.collections.length} quizzes published</p>
			{#if author.bio}
				<p class="mb-0" style="border: 1px solid #ddd; padding: 0.75rem; border-radius: 0.5rem;">
					{author.bio}
				</p>
			{/if}
		</div>
	</div>
</div>
<div class="container list grid pt-3">
	<ul>
		{#each data.collections as collection (collection.id)}
			<CollectionCard {collection} showAuthor={false} onNavigate={handleCollectionNavigate} />
		{/each}
	</ul>
</div>
