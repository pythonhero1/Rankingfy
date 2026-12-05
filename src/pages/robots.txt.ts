import type { APIRoute } from 'astro';

/**
 * Preview builds block crawling and publish no sitemap. Production allows crawling of launch pages.
 * AI crawler (search vs training) directives are an owner decision; see handoff/README.md.
 */
export const GET: APIRoute = ({ site }) => {
  const production = import.meta.env.PUBLIC_SITE_ENV === 'production';
  const body = production
    ? [
        'User-agent: *',
        'Disallow: /api/',
        'Disallow: /thank-you/',
        'Disallow: /campaigns/',
        '',
        '# Owner decision pending: training-only crawlers (e.g. GPTBot, Google-Extended, CCBot).',
        '# Add explicit rules here once the owner chooses. Search crawlers remain allowed.',
        '',
        `Sitemap: ${new URL('/sitemap-index.xml', site).href}`,
      ].join('\n')
    : ['# Preview build: not for indexing', 'User-agent: *', 'Disallow: /'].join('\n');
  return new Response(body + '\n', { headers: { 'content-type': 'text/plain; charset=utf-8' } });
};
