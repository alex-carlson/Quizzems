export const SITE_ORIGIN = 'https://quizzems.com';
export const SITE_NAME = 'Quizzems';
export const DEFAULT_TITLE = 'Quizzems - Bar Trivia with Attitude';
export const DEFAULT_DESCRIPTION =
	'Practice bar trivia with free quizzes across a variety of topics. Create, share, and play trivia with friends.';

export function absoluteSiteUrl(path) {
	return new URL(path, SITE_ORIGIN).href;
}

export function pageCanonical(url) {
	return absoluteSiteUrl(url.pathname);
}

/**
 * Builds the page metadata rendered by the root layout.
 * @param {URL} url
 * @param {Record<string, unknown>} [overrides]
 */
export function pageMeta(url, overrides = {}) {
	return {
		title: DEFAULT_TITLE,
		description: DEFAULT_DESCRIPTION,
		image: absoluteSiteUrl('/ogimage.jpg'),
		imageWidth: 1200,
		imageHeight: 675,
		url: pageCanonical(url),
		siteName: SITE_NAME,
		themeColor: '#6F1D1B',
		type: 'website',
		jsonLd: /** @type {Record<string, any>[]} */ ([]),
		...overrides
	};
}

/** @param {{ name: string, path: string }[]} items */
export function breadcrumbJsonLd(items) {
	return {
		'@context': 'https://schema.org',
		'@type': 'BreadcrumbList',
		itemListElement: items.map((item, index) => ({
			'@type': 'ListItem',
			position: index + 1,
			name: item.name,
			item: absoluteSiteUrl(item.path)
		}))
	};
}

export function websiteJsonLd() {
	return [
		{
			'@context': 'https://schema.org',
			'@type': 'WebSite',
			name: SITE_NAME,
			url: SITE_ORIGIN,
			description: DEFAULT_DESCRIPTION,
			inLanguage: 'en'
		},
		{
			'@context': 'https://schema.org',
			'@type': 'Organization',
			name: SITE_NAME,
			url: SITE_ORIGIN,
			logo: absoluteSiteUrl('/logo.png')
		}
	];
}
