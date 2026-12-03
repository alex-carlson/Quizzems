export const SITE_ORIGIN = 'https://quizzems.com';

export function absoluteSiteUrl(path) {
	return new URL(path, SITE_ORIGIN).href;
}

export function pageCanonical(url) {
	return absoluteSiteUrl(url.pathname);
}
