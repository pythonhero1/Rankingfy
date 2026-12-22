/** Chooses the illustration type for a page from its path. Shared by hero scenes and card art. */
export type SceneVariant = 'search' | 'technical' | 'ai' | 'commerce' | 'growth' | 'links' | 'local' | 'content';

export function sceneFor(path: string): SceneVariant {
  const has = (...keys: string[]) => keys.some((k) => path.includes(k));
  if (has('/hreflang')) return 'links';
  if (has('citation-sampling', 'ai-search-measurement', 'seo-vs-aeo')) return 'ai';
  if (has('google-business-profile', 'local-seo-checklist')) return 'local';
  if (has('shopify-seo-checklist')) return 'commerce';
  if (has('core-web-vitals', 'crawl-and-index', 'structured-data', 'hreflang', 'migration', 'audit-checklist')) return 'technical';
  if (has('choosing-an-seo-agency', 'agency-selection')) return 'search';
  if (has('internal-linking')) return 'content';
  if (path.startsWith('/ai-search/ai-visibility-audit')) return 'technical';
  if (path.startsWith('/ai-search')) return 'ai';
  if (has('shopify', 'woocommerce', 'magento', 'bigcommerce')) return 'commerce';
  if (has('technical-seo', 'seo-audit', 'seo-migrations', '/platforms/')) return 'technical';
  if (has('ecommerce', '/industries/fashion')) return 'commerce';
  if (has('local-seo', 'small-business-seo', '/locations', '/industries/trades', '/industries/home-and-garden', '/industries/property', '/industries/automotive', '/industries/hospitality')) return 'local';
  if (has('link-building', 'digital-pr', 'white-label', 'international-seo')) return 'links';
  if (has('google-ads', 'conversion-rate', 'seo-reporting', '/results', '/pricing', '/industries/saas', '/industries/b2b', '/industries/financial-services')) return 'growth';
  if (has('/insights', '/topics', '/guides', 'content-seo', '/glossary')) return 'content';
  return 'search';
}
