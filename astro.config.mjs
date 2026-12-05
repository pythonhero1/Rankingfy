// @ts-check
import { defineConfig } from 'astro/config';
import node from '@astrojs/node';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

const SITE_URL = process.env.SITE_URL || 'https://rankingfy.example';
const isProduction = process.env.PUBLIC_SITE_ENV === 'production';

// Routes that must never appear in the sitemap (campaign, utility, draft).
const SITEMAP_EXCLUDE = [/\/campaigns\//, /\/thank-you\/$/, /\/404\/?$/, /\/api\//, /\/draft\//];
const DRAFT_PATHS = ['privacy', 'cookies', 'terms', 'careers', 'podcasts', 'events', 'shopify-web-design',
  'ecommerce-email-marketing', 'paid-social', 'microsoft-ads', 'reddit-visibility', 'chatgpt-ads'];

export default defineConfig({
  site: SITE_URL,
  trailingSlash: 'always',
  output: 'static',
  adapter: node({ mode: 'standalone' }),
  integrations: isProduction
    ? [sitemap({
        filter: (page) => !SITEMAP_EXCLUDE.some((r) => r.test(page)) &&
          !DRAFT_PATHS.some((d) => new URL(page).pathname === `/${d}/`),
      })]
    : [],
  vite: { plugins: [tailwindcss()] },
  build: { inlineStylesheets: 'auto' },
  prefetch: { prefetchAll: false, defaultStrategy: 'hover' },
});
