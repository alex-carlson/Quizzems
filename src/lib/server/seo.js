export const SITE_ORIGIN = 'https://quizzems.com';
export const SITE_NAME = 'Quizzems';
export const DEFAULT_TITLE = 'Quizzems - Bar Trivia with Attitude';
export const DEFAULT_DESCRIPTION =
	'Practice bar trivia with free quizzes across a variety of topics. Create, share, and play trivia with friends, or build your own quiz in minutes.';

export function absoluteSiteUrl(path) {
	return new URL(path, SITE_ORIGIN).href;
}

export function pageCanonical(url) {
	return absoluteSiteUrl(url.pathname);
}

const DESCRIPTION_MIN = 120;
const DESCRIPTION_MAX = 160;
const DESCRIPTION_SUFFIX = 'Free to play on Quizzems.';

/**
 * Normalizes a meta description to the 120-160 character range search engines display in full.
 * @param {unknown} text
 * @param {string} fallback
 */
export function fitDescription(text, fallback) {
	let value = typeof text === 'string' ? text.replace(/\s+/g, ' ').trim() : '';
	if (!value) value = fallback;

	if (value.length > DESCRIPTION_MAX) {
		const cut = value.slice(0, DESCRIPTION_MAX - 1);
		const lastSpace = cut.lastIndexOf(' ');
		value = `${(lastSpace > DESCRIPTION_MIN ? cut.slice(0, lastSpace) : cut).replace(/[\s,;:.-]+$/, '')}…`;
	} else if (value.length < DESCRIPTION_MIN && !value.includes(DESCRIPTION_SUFFIX)) {
		const terminated = /[.!?]$/.test(value) ? value : `${value}.`;
		const padded = `${terminated} ${DESCRIPTION_SUFFIX}`;
		if (padded.length <= DESCRIPTION_MAX) value = padded;
	}

	return value;
}

/** Leads with the quiz name without repeating "quiz" or "trivia" when the name already has it. */
export function quizTitle(name) {
	const base = typeof name === 'string' && name.trim() ? name.trim() : 'Trivia';
	return /\b(quiz|trivia)\b/i.test(base)
		? `${base} | ${SITE_NAME}`
		: `${base} Trivia Quiz | ${SITE_NAME}`;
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
		imageAlt: 'Quizzems - Bar Trivia with Attitude',
		imageWidth: 1200,
		imageHeight: 675,
		twitterCard: 'summary_large_image',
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
