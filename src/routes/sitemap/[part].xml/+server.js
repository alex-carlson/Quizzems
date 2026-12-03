import { error } from '@sveltejs/kit';
import {
	fetchSitemapPage,
	renderSitemap,
	SITEMAP_PAGES_PER_FILE,
	sitemapEntries
} from '$lib/server/sitemap.js';
import { getPublicApiStatus } from '$lib/server/publicApi.js';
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

export async function GET({ fetch, params }) {
	const part = Number(params.part);
	if (!Number.isSafeInteger(part) || part < 1 || String(part) !== params.part) {
		throw error(404, 'Sitemap not found.');
	}

	try {
		const firstPage = await fetchSitemapPage(fetch, 1);
		const startPage = (part - 1) * SITEMAP_PAGES_PER_FILE + 1;
		if (startPage > firstPage.totalPages) throw error(404, 'Sitemap not found.');
		const endPage = Math.min(startPage + SITEMAP_PAGES_PER_FILE - 1, firstPage.totalPages);
		const pages = startPage === 1 ? [firstPage] : [];

		for (let start = Math.max(startPage, 2); start <= endPage; start += 5) {
			const end = Math.min(start + 4, endPage);
			const batch = await Promise.all(
				Array.from({ length: end - start + 1 }, (_, index) =>
					fetchSitemapPage(fetch, start + index)
				)
			);
			pages.push(...batch);
		}

		return xmlResponse(
			renderSitemap([
				...(part === 1 ? staticEntries : []),
				...sitemapEntries(pages.flatMap((page) => page.collections))
			])
		);
	} catch (cause) {
		if (getPublicApiStatus(cause) === 404) throw cause;
		console.error(`Failed to generate sitemap part ${part}:`, cause);
		throw error(502, 'Unable to generate sitemap.');
	}
}
