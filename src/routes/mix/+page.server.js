import { pageMeta } from '$lib/server/seo.js';

export function load({ url }) {
	return {
		meta: pageMeta(url, {
			title: 'Mixed Quiz | Quizzems',
			description:
				'Play a custom trivia quiz built from several Quizzems collections. Mix topics, test your knowledge, and challenge friends with free bar trivia.'
		})
	};
}
