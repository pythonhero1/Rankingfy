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
  '/topics/': 'SEO topics',
  '/topics/crawl-and-index/': 'Crawling and indexing',
  '/topics/structured-data/': 'Structured data',
  '/topics/google-business-profile/': 'Google Business Profile',
  '/topics/citation-sampling/': 'AI citation sampling',
  '/topics/core-web-vitals/': 'Core Web Vitals',
  '/topics/hreflang/': 'Hreflang',
  '/topics/internal-linking/': 'Internal linking',
};

export const topicHref = (id: string) => `/topics/${id}/`;

/**
 * Homepage capability marquee: every item links to the page that covers it, either a service,
 * an AI search page or an SEO topic page.
 */
export const CAPABILITIES: { label: string; href: string; kind: 'Service' | 'AI search' | 'Topic' }[][] = [
  [
    { label: 'Technical SEO', href: '/services/technical-seo/', kind: 'Service' },
    { label: 'Local SEO', href: '/services/local-seo/', kind: 'Service' },
    { label: 'Answer engine optimisation', href: '/ai-search/aeo/', kind: 'AI search' },
    { label: 'Digital PR', href: '/services/digital-pr/', kind: 'Service' },
    { label: 'E-commerce SEO', href: '/services/ecommerce-seo/', kind: 'Service' },
    { label: 'Site migrations', href: '/services/seo-migrations/', kind: 'Service' },
    { label: 'International SEO', href: '/services/international-seo/', kind: 'Service' },
    { label: 'Content strategy', href: '/services/content-seo/', kind: 'Service' },
  ],
  [
    { label: 'Crawl & index', href: topicHref('crawl-and-index'), kind: 'Topic' },
    { label: 'Structured data', href: topicHref('structured-data'), kind: 'Topic' },
    { label: 'Google Business Profile', href: topicHref('google-business-profile'), kind: 'Topic' },
    { label: 'Citation sampling', href: topicHref('citation-sampling'), kind: 'Topic' },
    { label: 'Core Web Vitals', href: topicHref('core-web-vitals'), kind: 'Topic' },
    { label: 'Hreflang', href: topicHref('hreflang'), kind: 'Topic' },
    { label: 'Internal linking', href: topicHref('internal-linking'), kind: 'Topic' },
    { label: 'Search reporting', href: '/services/seo-reporting/', kind: 'Service' },
  ],
];

/** Small line icons per SEO topic category (16×16 viewBox). */
export const CATEGORY_ICON: Record<string, string> = {
  Technical: 'M3 8h10M8 3v10',
  Local: 'M8 14s-4.5-4.2-4.5-7.5a4.5 4.5 0 0 1 9 0C12.5 9.8 8 14 8 14zM8 8.2a1.6 1.6 0 1 0 0-3.2 1.6 1.6 0 0 0 0 3.2',
  'AI search': 'M8 2.5 13.5 8 8 13.5 2.5 8z',
  Performance: 'M3 12 7 4l2 5 4-6',
  International: 'M8 2a6 6 0 1 0 0 12A6 6 0 0 0 8 2zM2 8h12M8 2c1.8 1.7 2.6 3.7 2.6 6S9.8 12.3 8 14C6.2 12.3 5.4 10.3 5.4 8S6.2 3.7 8 2',
  Architecture: 'M3 3h4v4H3zM9 9h4v4H9zM7 5h3.5v4',
};
