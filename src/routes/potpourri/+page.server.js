import { pageMeta } from '$lib/server/seo.js';

export function load({ url }) {
	return {
		meta: pageMeta(url, {
			title: 'Potpourri Trivia Questions | Quizzems',
			description:
				'Get a random mix of trivia questions from across every Quizzems quiz, including image and audio rounds. Pick how many you want and start practicing.'
		})
	};
}
