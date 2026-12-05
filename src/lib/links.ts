const AI = new Set(['aeo', 'geo', 'ai-visibility-audit']);
export const serviceHref = (id: string) => (AI.has(id) ? `/ai-search/${id}/` : `/services/${id}/`);

/** Human titles for internal resource paths used in "useful resources" lists. */
export const RESOURCE_TITLES: Record<string, string> = {
  '/insights/technical-seo-audit-checklist/': 'Technical SEO audit checklist',
  '/insights/seo-vs-aeo-vs-geo/': 'SEO vs AEO vs GEO',
  '/insights/seo-migration-checklist/': 'SEO migration checklist',
  '/insights/shopify-seo-checklist/': 'Shopify SEO checklist',
  '/insights/local-seo-checklist/': 'Local SEO checklist',
  '/insights/ai-search-measurement/': 'How to measure AI search visibility',
  '/insights/london-seo-agency-selection/': 'Choosing a London SEO agency',
  '/tools/seo-roi-calculator/': 'SEO ROI scenario calculator',
  '/tools/ai-visibility-checklist/': 'AI visibility checklist',
  '/results/sample-seo-audit/': 'Sample SEO audit (illustrative)',
  '/locations/london/': 'SEO for London businesses',
  '/locations/uk/': 'UK-wide SEO',
  '/approach/': 'Our approach',
  '/pricing/': 'Pricing and engagement models',
  '/platforms/': 'Platform guides',
  '/industries/ecommerce/': 'E-commerce industry guide',
  '/seo-audit/': 'Request an SEO audit',
  '/ai-search/aeo/': 'Answer engine optimisation',
  '/ai-search/geo/': 'Generative engine optimisation',
};
