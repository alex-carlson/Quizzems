import { absoluteSiteUrl } from '$lib/server/seo.js';

export function GET() {
	const body = [
		'User-agent: *',
		'Allow: /',
		'Disallow: /dashboard',
		'Disallow: /login',
		'Disallow: /mix',
		'Disallow: /party',
		'Disallow: /upload',
		`Sitemap: ${absoluteSiteUrl('/sitemap.xml')}`,
		''
	].join('\n');

	return new Response(body, {
		headers: {
			'Content-Type': 'text/plain; charset=utf-8',
			'Cache-Control': 'public, max-age=3600, stale-while-revalidate=86400'
		}
	});
}
