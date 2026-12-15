import { pageMeta } from '$lib/server/seo.js';

export function load({ url }) {
	return {
		meta: pageMeta(url, {
			title: 'Mixed Quiz | Quizzems',
			description: 'Quiz made from multiple collections.'
		})
	};
}
