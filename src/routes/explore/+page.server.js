import { fetchPublicApi } from '$lib/server/publicApi.js';

export async function load({ fetch }) {
	try {
		const result = await fetchPublicApi(fetch, '/collections/page/1/20', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ sortMode: 'date', sortOrder: 'desc', filter: '' })
		});
		if (!Array.isArray(result?.collections)) throw new Error('Invalid public quiz page response');

		return {
			collections: result.collections.filter((collection) => collection?.private !== true),
			totalCount: result.totalCount || 0,
			totalPages: result.totalPages || 0
		};
	} catch (error) {
		console.error('Failed to load initial explore quizzes:', error);
		return { collections: [], totalCount: 0, totalPages: 0 };
	}
}
