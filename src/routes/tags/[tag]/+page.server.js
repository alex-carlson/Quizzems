import { error } from '@sveltejs/kit';
import { fetchPublicApi, getPublicApiStatus } from '$lib/server/publicApi.js';
import { absoluteSiteUrl, breadcrumbJsonLd, pageMeta } from '$lib/server/seo.js';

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
		description: `Play free ${tag} trivia quizzes and practice questions on Quizzems.`,
		jsonLd: [
			breadcrumbJsonLd([
				{ name: 'Home', path: '/' },
				{ name: `${tag} Trivia Quizzes`, path: url.pathname }
			]),
			quizListJsonLd(collections)
		].filter(Boolean)
	});
}

export async function load({ fetch, params, url }) {
	const tag = params.tag;

	try {
		const collections = await fetchPublicApi(
			fetch,
			`/collections/byTag/${encodeURIComponent(tag)}`
		);
		if (!Array.isArray(collections)) throw new Error('Invalid collections by tag response');

		const publicCollections = collections.filter((collection) => collection?.private !== true);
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
