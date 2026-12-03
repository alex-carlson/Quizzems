<script>
	const title = 'About Quizzems | Free Bar Trivia Quizzes';
	const description =
		'Learn about Quizzems, a free platform for creating, sharing, and practicing bar trivia quizzes.';
</script>

<svelte:head>
	<title>{title}</title>
	<meta name="description" content={description} />
	<meta property="og:title" content={title} />
	<meta property="og:description" content={description} />
</svelte:head>

<div class="about">
	<div class="container align-left white py-3">
		<h1 class="mt-5">About Quizzems</h1>
		<p>
			Quizzems is a platform designed to help study for bar trivia. With the design pillars to load
			quickly so that if you are on the train or otherwise lose connection, you don't have to wait
			to get back online, and also to be free of intrusive ads and bloat.
		</p>
		<p>
			It's also easy for anyone to create their own quizzes, I strive to make the process as
			streamlined as possible so you can quickly and easily set up a new quiz from wherever you are,
			and edit at your leisure. Save drafts, edit images and answers, and keep your quiz private
			until you're ready to share it!
		</p>
		<p>
			Quizzems is created and maintained by <a href="https://acwd.me/" target="_blank"
				>Alex Carlson</a
			>
			for free. As the community grows, so do server costs, so if you enjoy Quizzems, consider
			<a href="https://www.paypal.biz/acwd" target="_blank">beering me a beer!</a>!
		</p>
	</div>
</div>
