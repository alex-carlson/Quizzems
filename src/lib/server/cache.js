/** Short CDN cache for public pages; browsers always revalidate. */
export const PUBLIC_PAGE_CACHE_CONTROL =
	'public, max-age=0, s-maxage=300, stale-while-revalidate=3600';

/** @param {(headers: Record<string, string>) => void} setHeaders */
export function cachePublicPage(setHeaders) {
	setHeaders({ 'cache-control': PUBLIC_PAGE_CACHE_CONTROL });
}
