// src/routes/[author_slug]/[slug]/+page.server.ts
export const prerender = false;

import { error } from '@sveltejs/kit';
import { fetchPublicApi, getPublicApiStatus } from '$lib/server/publicApi.js';
import { absoluteSiteUrl, breadcrumbJsonLd, pageCanonical, pageMeta } from '$lib/server/seo.js';

export const load = async ({ fetch, params, url }) => {
	const { author_slug, slug } = params;

	if (!author_slug || !slug) {
		throw error(400, 'Invalid quiz URL.');
	}

	try {
		const author = await fetchPublicApi(
			fetch,
			`/users/username/${encodeURIComponent(author_slug)}`
		);
		if (!author?.public_id) throw error(404, 'Author not found.');

		const collectionResult = await fetchPublicApi(
			fetch,
			`/collections/user/collection/${encodeURIComponent(author.public_id)}/${encodeURIComponent(slug)}`
		);
		const collectionId = collectionResult?.id;
		if (!collectionId) throw error(404, 'Quiz not found.');

		const collection = await fetchPublicApi(
			fetch,
			`/collections/user/public/${encodeURIComponent(collectionId)}`
		);
		if (!collection || collection.private === true) throw error(404, 'Quiz not found.');
		const score = getScoreByQuizId(author.quizzes_completed ?? [], collectionId);
		let seoQuestions = [];
		try {
			const items = await fetchPublicApi(
				fetch,
				`/items/collection-items/${encodeURIComponent(collectionId)}`
			);
			const cards = Array.isArray(items) ? items : items?.data;
			if (Array.isArray(cards)) {
				seoQuestions = cards
					.map((card) => card?.question)
					.filter((question) => typeof question === 'string' && question.trim())
					.slice(0, 5);
			}
		} catch (cause) {
			console.error(`Failed to load sample questions for quiz ${collectionId}:`, cause);
		}
		const canonical = pageCanonical(url);
		const title = `${collection.category || 'Trivia Quiz'} by ${author.username} | Quizzems`;
		const description =
			collection.description ||
			`Play the ${collection.category} trivia quiz by ${author.username} on Quizzems.`;
		const hasThumbnail = Boolean(collection.thumbnail_url);
		const image = hasThumbnail
			? new URL(collection.thumbnail_url, 'https://quizzems.com').href
			: absoluteSiteUrl('/ogimage.jpg');
		const lastModified = collection.last_modified || collection.updated_at;

		const result = {
			author: author.username,
			category: collection.category,
			thumbnail: collection.thumbnail_url || null,
			collectionId: collection.id || collectionId,
			timesPlayed: collection.times_played || 0,
			quizScore: score,
			seoQuestions,
			meta: pageMeta(url, {
				title,
				description,
				image,
				// Quiz thumbnails have unknown dimensions, so only the default image declares them.
				...(hasThumbnail ? { imageWidth: undefined, imageHeight: undefined } : {}),
				jsonLd: [
					breadcrumbJsonLd([
						{ name: 'Home', path: '/' },
						{ name: author.username, path: `/author/${encodeURIComponent(author_slug)}` },
						{ name: collection.category || 'Trivia Quiz', path: url.pathname }
					]),
					{
						'@context': 'https://schema.org',
						'@type': 'Quiz',
						name: collection.category || 'Trivia Quiz',
						description,
						url: canonical,
						image,
						inLanguage: 'en',
						isAccessibleForFree: true,
						author: {
							'@type': 'Person',
							name: author.username,
							url: absoluteSiteUrl(`/author/${encodeURIComponent(author_slug)}`)
						},
						...(lastModified && !Number.isNaN(Date.parse(lastModified))
							? { dateModified: new Date(lastModified).toISOString() }
							: {}),
						...(seoQuestions.length
							? {
									hasPart: seoQuestions.map((question) => ({
										'@type': 'Question',
										name: question
									}))
								}
							: {})
					}
				]
			})
		};

		return result;
	} catch (cause) {
		const status = getPublicApiStatus(cause);
		if (status === 404 || status === 400) throw cause;
		console.error('Error loading quiz page:', cause);
		throw error(502, 'Unable to load this quiz.');
	}
};

function getScoreByQuizId(data, quizId) {
	const entry = data.find((item) => item.quiz_id === quizId);
	return entry ? entry.percentage : null;
}
