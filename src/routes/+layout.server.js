import { pageMeta } from '$lib/server/seo.js';

export const ssr = true;

export function load({ url }) {
	return { meta: pageMeta(url) };
}
