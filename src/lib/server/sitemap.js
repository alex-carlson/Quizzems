import { fetchPublicApi } from '$lib/server/publicApi.js';
import { absoluteSiteUrl } from '$lib/server/seo.js';

export const SITEMAP_PAGE_SIZE = 100;
export const SITEMAP_PAGES_PER_FILE = 100;

export const staticSitemapEntries = ['/', '/about', '/explore', '/potpourri'].map((path) => ({
	location: absoluteSiteUrl(path),
	lastModified: null
}));

export async function fetchSitemapPage(fetch, page) {
	const result = await fetchPublicApi(fetch, `/collections/page/${page}/${SITEMAP_PAGE_SIZE}`, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ sortMode: 'date', sortOrder: 'desc', filter: '' })
	});

	if (
		!Array.isArray(result?.collections) ||
		!Number.isInteger(result.totalPages) ||
		result.totalPages < 0
	) {
		throw new Error('Invalid public quiz sitemap response');
	}

	return result;
}

export function sitemapEntries(collections) {
	const entries = new Map();

	for (const collection of collections) {
		if (collection?.private === true || !collection?.slug) continue;

		const profile = collection.profiles;
		const authorSlug =
			profile?.username_slug ||
			(profile?.username
				? profile.username
						.toLowerCase()
						.trim()
						.replace(/\s+/g, '-')
						.replace(/[^a-z0-9-]/g, '')
				: '');
		if (!authorSlug) continue;

		const paths = [
			`/quiz/${encodeURIComponent(authorSlug)}/${encodeURIComponent(collection.slug)}`,
			`/author/${encodeURIComponent(authorSlug)}`
		];
		const lastModified = collection.last_modified || collection.updated_at || collection.created_at;
		const lastModifiedDate =
			lastModified && !Number.isNaN(Date.parse(lastModified))
				? new Date(lastModified).toISOString()
				: null;

		for (const path of paths) {
			entries.set(absoluteSiteUrl(path), lastModifiedDate);
		}

		// Tag pages are derived from public quizzes, so every listed tag page has content.
		if (typeof collection.tags === 'string') {
			for (const tag of collection.tags.split(',')) {
				const trimmed = tag.trim();
				if (!trimmed) continue;
				const location = absoluteSiteUrl(`/tags/${encodeURIComponent(trimmed)}`);
				const previous = entries.get(location);
				if (previous === undefined || (lastModifiedDate && lastModifiedDate > (previous ?? ''))) {
					entries.set(location, lastModifiedDate);
				}
			}
		}
	}

	return [...entries].map(([location, lastModified]) => ({ location, lastModified }));
}

export function renderSitemap(entries) {
	const urls = entries
		.map(
			({ location, lastModified }) =>
				`  <url><loc>${escapeXml(location)}</loc>${lastModified ? `<lastmod>${lastModified}</lastmod>` : ''}</url>`
		)
		.join('\n');

	return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>`;
}

export function renderSitemapIndex(count) {
	const maps = Array.from({ length: count }, (_, index) => {
		const location = absoluteSiteUrl(`/sitemap/${index + 1}.xml`);
		return `  <sitemap><loc>${escapeXml(location)}</loc></sitemap>`;
	}).join('\n');

	return `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${maps}\n</sitemapindex>`;
}

export function escapeXml(value) {
	return value
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&apos;');
}
