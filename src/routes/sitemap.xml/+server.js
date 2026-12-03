import { error } from '@sveltejs/kit';
import {
	fetchSitemapPage,
	renderSitemap,
	renderSitemapIndex,
	SITEMAP_PAGES_PER_FILE,
	sitemapEntries
} from '$lib/server/sitemap.js';
import { absoluteSiteUrl } from '$lib/server/seo.js';

const staticEntries = ['/', '/about', '/explore', '/potpourri'].map((path) => ({
	location: absoluteSiteUrl(path),
	lastModified: null
}));

function xmlResponse(body) {
	return new Response(body, {
		headers: {
			'Content-Type': 'application/xml; charset=utf-8',
			'Cache-Control': 'public, max-age=3600, stale-while-revalidate=86400'
		}
	});
}

export async function GET({ fetch }) {
	try {
		const firstPage = await fetchSitemapPage(fetch, 1);
		const pageCount = firstPage.totalPages;
		const fileCount = Math.ceil(pageCount / SITEMAP_PAGES_PER_FILE);

		if (fileCount > 1) return xmlResponse(renderSitemapIndex(fileCount));

		const pages = [firstPage];
		for (let start = 2; start <= pageCount; start += 5) {
			const end = Math.min(start + 4, pageCount);
			const batch = await Promise.all(
				Array.from({ length: end - start + 1 }, (_, index) =>
					fetchSitemapPage(fetch, start + index)
				)
			);
			pages.push(...batch);
		}

		return xmlResponse(
			renderSitemap([
				...staticEntries,
				...sitemapEntries(pages.flatMap((page) => page.collections))
			])
		);
	} catch (cause) {
		console.error('Failed to generate sitemap:', cause);
		throw error(502, 'Unable to generate sitemap.');
	}
}
