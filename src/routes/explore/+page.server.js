import { fetchPublicApi } from '$lib/server/publicApi.js';
import { breadcrumbJsonLd, pageMeta } from '$lib/server/seo.js';

export async function load({ fetch, url }) {
	const meta = pageMeta(url, {
		title: 'Explore Trivia Quizzes | Quizzems',
		description:
			'Discover and practice free trivia quizzes across a variety of topics on Quizzems. Browse the newest quizzes, filter by topic, and play with friends.',
		jsonLd: breadcrumbJsonLd([
			{ name: 'Home', path: '/' },
			{ name: 'Explore', path: '/explore' }
		])
	});

	try {
		const result = await fetchPublicApi(fetch, '/collections/page/1/20', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ sortMode: 'date', sortOrder: 'desc', filter: '' })
		});
		if (!Array.isArray(result?.collections)) throw new Error('Invalid public quiz page response');

		return {
			collections: result.collections.filter((collection) => collection?.private !== true),
			totalCount: result.totalCount || 0,
			totalPages: result.totalPages || 0,
			meta
		};
	} catch (error) {
		console.error('Failed to load initial explore quizzes:', error);
		return { collections: [], totalCount: 0, totalPages: 0, meta };
	}
}
