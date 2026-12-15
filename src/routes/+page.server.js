import { fetchPublicApi } from '$lib/server/publicApi.js';
import { pageMeta, websiteJsonLd } from '$lib/server/seo.js';

async function optionalList(fetch, endpoint, label) {
	try {
		const result = await fetchPublicApi(fetch, endpoint);
		if (!Array.isArray(result)) throw new Error(`Invalid ${label} response`);
		return result;
	} catch (error) {
		console.error(`Failed to load ${label} for the homepage:`, error);
		return [];
	}
}

async function optionalCount(fetch, endpoint, label) {
	try {
		const result = await fetchPublicApi(fetch, endpoint);
		if (!Number.isFinite(result?.count)) throw new Error(`Invalid ${label} response`);
		return result.count;
	} catch (error) {
		console.error(`Failed to load ${label} for the homepage:`, error);
		return 0;
	}
}

async function loadDailyCollections(fetch) {
	try {
		const daily = await fetchPublicApi(fetch, '/collections/quiz-of-the-day');
		if (!Array.isArray(daily)) throw new Error('Invalid quizzes of the day response');
		if (daily.length) return daily.slice(0, 4);
	} catch (error) {
		console.error('Failed to load quizzes of the day:', error);
	}

	return optionalList(fetch, '/collections/daily-quizzes', 'daily fallback quizzes');
}

export async function load({ fetch, url }) {
	const [daily, popularTags, latest, random, cardCount, collectionCount] = await Promise.all([
		loadDailyCollections(fetch),
		optionalList(fetch, '/collections/tags/popular?limit=4', 'popular tags'),
		optionalList(fetch, '/collections/latest?limit=4', 'latest quizzes'),
		optionalList(fetch, '/collections/random/8', 'random quizzes'),
		optionalCount(fetch, '/items/cardCount', 'question count'),
		optionalCount(fetch, '/items/collectionCount', 'quiz count')
	]);

	return {
		daily,
		popularTags,
		latest,
		random,
		cardCount,
		collectionCount,
		meta: pageMeta(url, {
			title: 'Free Bar Trivia Quizzes and Practice | Quizzems',
			jsonLd: websiteJsonLd()
		})
	};
}
