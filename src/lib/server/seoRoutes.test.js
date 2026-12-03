import { afterEach, describe, expect, it, vi } from 'vitest';
import { load as loadQuiz } from '../../routes/quiz/[author_slug]/[slug]/+page.server.js';

afterEach(() => {
	vi.unstubAllEnvs();
});

describe('quiz route SEO responses', () => {
	it('returns an HTTP 404 when the author is missing', async () => {
		vi.stubEnv('VITE_API_URL', 'https://api.example.test');
		const fetch = vi.fn().mockResolvedValue(new Response(null, { status: 404 }));

		await expect(
			loadQuiz({
				fetch,
				params: { author_slug: 'missing-author', slug: 'missing-quiz' },
				url: new URL('https://quizzems.com/quiz/missing-author/missing-quiz')
			})
		).rejects.toMatchObject({ status: 404 });
		expect(fetch).toHaveBeenCalledOnce();
	});
});
