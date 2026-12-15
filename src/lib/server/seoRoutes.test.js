import { afterEach, describe, expect, it, vi } from 'vitest';
import { load as loadQuiz } from '../../routes/quiz/[author_slug]/[slug]/+page.server.js';
import { load as loadAuthor } from '../../routes/author/[author_slug]/+page.server.js';
import { load as loadTag } from '../../routes/tags/[tag]/+page.server.js';
import { sitemapEntries } from './sitemap.js';

afterEach(() => {
	vi.unstubAllEnvs();
});

describe('sitemap entries', () => {
	it('lists each public quiz tag page once', () => {
		const entries = sitemapEntries([
			{ slug: 'a', tags: 'movies, 90s ', profiles: { username_slug: 'author' } },
			{ slug: 'b', tags: 'movies,,', profiles: { username_slug: 'author' } },
			{ slug: 'c', tags: 'secret', private: true, profiles: { username_slug: 'author' } }
		]);
		const locations = entries.map((entry) => entry.location);

		expect(locations).toContain('https://quizzems.com/tags/movies');
		expect(locations).toContain('https://quizzems.com/tags/90s');
		expect(locations).not.toContain('https://quizzems.com/tags/secret');
		expect(locations.filter((location) => location.endsWith('/tags/movies'))).toHaveLength(1);
	});
});

describe('tag route', () => {
	it('returns canonical metadata and structured data', async () => {
		vi.stubEnv('VITE_API_URL', 'https://api.example.test');
		const fetch = vi.fn().mockResolvedValue(
			Response.json([
				{ slug: 'quiz-one', profiles: { username_slug: 'author' } },
				{ slug: 'hidden', private: true, profiles: { username_slug: 'author' } }
			])
		);

		// @ts-expect-error The load function only uses these event fields.
		const { meta } = await loadTag({
			fetch,
			params: { tag: 'movies' },
			url: new URL('https://quizzems.com/tags/movies')
		});

		expect(meta.url).toBe('https://quizzems.com/tags/movies');
		expect(meta.jsonLd.map((item) => item['@type'])).toEqual(['BreadcrumbList', 'ItemList']);
		expect(meta.jsonLd[1].itemListElement).toHaveLength(1);
	});
});

describe('author route', () => {
	it('loads public quizzes using the author public ID', async () => {
		vi.stubEnv('VITE_API_URL', 'https://api.example.test');
		const fetch = vi
			.fn()
			.mockResolvedValueOnce(
				Response.json({ id: 'internal-id', public_id: 42, username: 'Author' })
			)
			.mockResolvedValueOnce(
				Response.json([
					{ id: 1, slug: 'public-quiz', private: false },
					{ id: 2, slug: 'private-quiz', private: true }
				])
			);

		// @ts-expect-error The load function only uses these event fields.
		const result = await loadAuthor({
			fetch,
			params: { author_slug: 'author' },
			url: new URL('https://quizzems.com/author/author')
		});

		expect(fetch).toHaveBeenNthCalledWith(
			2,
			'https://api.example.test/collections/user/all/42',
			{}
		);
		expect(result.collections).toHaveLength(1);
		expect(result.collections[0]).toMatchObject({
			id: 1,
			profiles: { username: 'Author', username_slug: 'author', public_id: 42 }
		});
	});

	it('fails explicitly when the author has no public ID', async () => {
		vi.stubEnv('VITE_API_URL', 'https://api.example.test');
		const fetch = vi
			.fn()
			.mockResolvedValue(Response.json({ id: 'internal-id', username: 'Author' }));
		const log = vi.spyOn(console, 'error').mockImplementation(() => {});

		try {
			await expect(
				// @ts-expect-error The load function only uses these event fields.
				loadAuthor({
					fetch,
					params: { author_slug: 'author' },
					url: new URL('https://quizzems.com/author/author')
				})
			).rejects.toMatchObject({ status: 502 });
			expect(fetch).toHaveBeenCalledOnce();
		} finally {
			log.mockRestore();
		}
	});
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
