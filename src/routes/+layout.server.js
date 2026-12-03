import { absoluteSiteUrl, pageCanonical } from '$lib/server/seo.js';

export const ssr = true;

export function load({ url }) {
	return {
		meta: {
			title: 'Quizzems - Bar Trivia with Attitude',
			description:
				'Practice bar trivia with free quizzes across a variety of topics. Create, share, and play trivia with friends.',
			image: absoluteSiteUrl('/ogimage.jpg'),
			url: pageCanonical(url),
			siteName: 'Quizzems',
			themeColor: '#6F1D1B'
		}
	};
}
