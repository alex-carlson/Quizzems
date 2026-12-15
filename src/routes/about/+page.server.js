import { breadcrumbJsonLd, pageMeta } from '$lib/server/seo.js';

export function load({ url }) {
	return {
		meta: pageMeta(url, {
			title: 'About Quizzems | Free Bar Trivia Quizzes',
			description:
				'Learn about Quizzems, a free platform for creating, sharing, and practicing bar trivia quizzes.',
			jsonLd: breadcrumbJsonLd([
				{ name: 'Home', path: '/' },
				{ name: 'About', path: '/about' }
			])
		})
	};
}
