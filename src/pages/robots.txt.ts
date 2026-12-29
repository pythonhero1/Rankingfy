import type { APIRoute } from 'astro';

/**
 * Preview builds block crawling and publish no sitemap. Production allows crawling of launch pages.
 * All crawlers, including AI search and answer crawlers, are allowed (SEO, AEO and GEO are the goal).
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
        `Sitemap: ${new URL('/sitemap-index.xml', site).href}`,
      ].join('\n')
    : ['# Preview build: not for indexing', 'User-agent: *', 'Disallow: /'].join('\n');
  return new Response(body + '\n', { headers: { 'content-type': 'text/plain; charset=utf-8' } });
};
