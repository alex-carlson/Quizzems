<script>
	import Collections from '$lib/Collections.svelte';
	import Tags from '$lib/components/Tags.svelte';
	import AdUnit from '$lib/components/AdUnit.svelte';
	export let data;

	const title = 'Free Bar Trivia Quizzes and Practice | Quizzems';
	const description =
		'Practice bar trivia with free quizzes across a variety of topics. Create, share, and play trivia with friends.';
</script>

<svelte:head>
	<title>{title}</title>
	<meta name="description" content={description} />
	<meta property="og:title" content={title} />
	<meta property="og:description" content={description} />
	<meta property="og:image" content="https://quizzems.com/ogimage.jpg" />
	<meta name="twitter:title" content={title} />
	<meta name="twitter:description" content={description} />
	<meta name="twitter:image" content="https://quizzems.com/ogimage.jpg" />
</svelte:head>

<div class="image-section py-3">
	<div class="image-content my-3 container text-center">
		<img
			class="my-2"
			src="/logo_yellow.webp"
			alt="Quizzems Logo"
			fetchpriority="high"
			aria-label="Quizzems Logo"
		/>
		<h4 class="pt-4">
			{data.cardCount} questions across {data.collectionCount} quizzes!
		</h4>
	</div>
	<div class="hero-discovery container pb-4">
		<section aria-labelledby="daily-quizzes-heading">
			<h2 id="daily-quizzes-heading">Quizzes of the Day</h2>
			<Collections
				collections={data.daily}
				sortmode="quiz-of-the-day"
				limit={4}
				compact={true}
				grid={true}
			/>
		</section>
		<section aria-labelledby="popular-categories-heading">
			<h2 id="popular-categories-heading">Popular Categories</h2>
			<Tags tags={data.popularTags} count={4} list={true} />
		</section>
	</div>
</div>
<AdUnit slot="5378886857" />
<div class="container mt-5">
	<h2>Latest Quizzes</h2>
	<Collections collections={data.latest} sortmode="latest" limit={4} showAuthor={true} />
</div>

<div class="container mt-5">
	<h2>Try something different</h2>
	<Collections collections={data.random} sortmode="random" limit={8} showAuthor={true} />
</div>

<div class="container mt-5">
	<h2><a href="/potpourri">Try Potpourri!</a></h2>
</div>

<AdUnit slot="4009964862" />

<style>
	.hero-discovery {
		position: relative;
		z-index: 2;
		display: grid;
		grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
		gap: 0.5rem;
	}
	.hero-discovery h2 {
		margin-bottom: 1rem;
	}
	.hero-discovery :global(.collections-container.quiz-of-the-day .collections-list) {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 0.5rem;
	}
	.hero-discovery :global(.quiz-of-the-day .collections-list li) {
		min-width: 0;
		max-width: none;
	}
	@media (max-width: 767px) {
		.hero-discovery {
			grid-template-columns: minmax(0, 1fr);
			gap: 1.5rem;
		}
	}
	@media (max-width: 575.98px) {
		.hero-discovery :global(.quiz-of-the-day .collection-card) {
			flex-direction: column;
		}
		.hero-discovery :global(.quiz-of-the-day .card-image) {
			width: 100%;
			min-width: 0;
			aspect-ratio: 5 / 4;
			border-top-right-radius: inherit;
			border-bottom-left-radius: 0;
		}
	}
</style>
