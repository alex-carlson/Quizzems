import { error } from '@sveltejs/kit';
import { fetchPublicApi, getPublicApiStatus } from '$lib/server/publicApi.js';
import { pageCanonical } from '$lib/server/seo.js';

export async function load({ fetch, params, url }) {
	const tag = params.tag;
	const title = `${tag} Trivia Quizzes | Quizzems`;
	const description = `Play free ${tag} trivia quizzes and practice questions on Quizzems.`;
	const meta = { title, description, canonical: pageCanonical(url) };

	try {
		const collections = await fetchPublicApi(
			fetch,
			`/collections/byTag/${encodeURIComponent(tag)}`
		);
		if (!Array.isArray(collections)) throw new Error('Invalid collections by tag response');

		return {
			tag,
			collections: collections.filter((collection) => collection?.private !== true),
			meta
		};
	} catch (cause) {
		console.error(`Failed to load collections for tag "${tag}":`, cause);
		const status = getPublicApiStatus(cause);
		if (status === 404) return { tag, collections: [], meta };
		throw error(502, 'Unable to load quizzes for this tag.');
	}
}
