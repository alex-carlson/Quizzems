import { error } from '@sveltejs/kit';
import { cachePublicPage } from '$lib/server/cache.js';
import { fetchPublicApi, getPublicApiStatus } from '$lib/server/publicApi.js';
import { absoluteSiteUrl, breadcrumbJsonLd, fitDescription, pageMeta } from '$lib/server/seo.js';

function quizListJsonLd(collections) {
	const itemListElement = collections
		.filter((collection) => collection?.slug && collection.profiles?.username_slug)
		.slice(0, 50)
		.map((collection, index) => ({
			'@type': 'ListItem',
			position: index + 1,
			url: absoluteSiteUrl(
				`/quiz/${encodeURIComponent(collection.profiles.username_slug)}/${encodeURIComponent(collection.slug)}`
			)
		}));

	return itemListElement.length
		? { '@context': 'https://schema.org', '@type': 'ItemList', itemListElement }
		: null;
}

function tagMeta(url, tag, collections) {
	return pageMeta(url, {
		title: `${tag} Trivia Quizzes | Quizzems`,
		description: fitDescription(
			null,
			collections.length
				? `Play ${collections.length} free ${tag} trivia ${collections.length === 1 ? 'quiz' : 'quizzes'}. Practice questions, test your knowledge, and challenge friends on Quizzems.`
				: `Play free ${tag} trivia quizzes and practice questions on Quizzems. Test your knowledge and challenge friends.`
		),
		jsonLd: [
			breadcrumbJsonLd([
				{ name: 'Home', path: '/' },
				{ name: `${tag} Trivia Quizzes`, path: url.pathname }
			]),
			quizListJsonLd(collections)
		].filter(Boolean)
	});
}

export async function load({ fetch, params, url, setHeaders }) {
	const tag = params.tag;

	try {
		const collections = await fetchPublicApi(
			fetch,
			`/collections/byTag/${encodeURIComponent(tag)}`
		);
		if (!Array.isArray(collections)) throw new Error('Invalid collections by tag response');

		const publicCollections = collections.filter((collection) => collection?.private !== true);
		cachePublicPage(setHeaders);
		return {
			tag,
			collections: publicCollections,
			meta: tagMeta(url, tag, publicCollections)
		};
	} catch (cause) {
		console.error(`Failed to load collections for tag "${tag}":`, cause);
		const status = getPublicApiStatus(cause);
		if (status === 404) return { tag, collections: [], meta: tagMeta(url, tag, []) };
		throw error(502, 'Unable to load quizzes for this tag.');
	}
}
