import { error } from '@sveltejs/kit';
import { fetchPublicApi, getPublicApiStatus } from '$lib/server/publicApi.js';
import { breadcrumbJsonLd, pageCanonical, pageMeta } from '$lib/server/seo.js';

export async function load({ fetch, params, url }) {
	const authorSlug = params.author_slug;
	let userData;

	try {
		userData = await fetchPublicApi(fetch, `/users/username/${encodeURIComponent(authorSlug)}`);
	} catch (cause) {
		console.error(`Failed to load author "${authorSlug}":`, cause);
		if (getPublicApiStatus(cause) === 404) throw error(404, 'Author not found.');
		throw error(502, 'Unable to load this author profile.');
	}

	if (!userData?.id || !userData.username) throw error(404, 'Author not found.');
	if (userData.public_id == null || userData.public_id === '') {
		console.error(`Missing public ID for author "${authorSlug}"`);
		throw error(502, 'Unable to load this author profile.');
	}

	let collections;
	try {
		collections = await fetchPublicApi(
			fetch,
			`/collections/user/all/${encodeURIComponent(userData.public_id)}`
		);
		if (!Array.isArray(collections)) throw new Error('Invalid author collections response');
	} catch (cause) {
		console.error(`Failed to load quizzes for author "${authorSlug}":`, cause);
		throw error(502, "Unable to load this author's quizzes.");
	}

	const publicCollections = collections
		.filter((collection) => collection?.private !== true)
		.map((collection) => ({
			...collection,
			profiles: {
				...collection.profiles,
				username: collection.profiles?.username || userData.username,
				username_slug: collection.profiles?.username_slug || userData.username_slug || authorSlug,
				public_id: collection.profiles?.public_id || userData.public_id
			}
		}));
	const description = userData.bio
		? `${userData.username}: ${userData.bio}`.slice(0, 160)
		: `Explore public trivia quizzes created by ${userData.username} on Quizzems.`;
	const title = `${userData.username}'s Trivia Quizzes | Quizzems`;

	return {
		userData,
		collections: publicCollections,
		meta: pageMeta(url, {
			title,
			description,
			type: 'profile',
			jsonLd: [
				breadcrumbJsonLd([
					{ name: 'Home', path: '/' },
					{ name: userData.username, path: url.pathname }
				]),
				{
					'@context': 'https://schema.org',
					'@type': 'ProfilePage',
					mainEntity: {
						'@type': 'Person',
						name: userData.username,
						url: pageCanonical(url),
						...(userData.bio ? { description: userData.bio } : {})
					}
				}
			]
		})
	};
}
