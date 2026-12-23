export const SITE = {
  name: 'Rankingfy',
  tagline: 'Be found in search. Be cited in answers.',
  support: 'SEO and AI search campaigns for businesses in London, across the UK and worldwide.',
  /** Service area, not a physical office. No street address is published until the owner verifies one. */
  serviceArea: 'London, the UK and international markets',
  locale: 'en-GB',
};

export const ENV = {
  siteEnv: (import.meta.env.PUBLIC_SITE_ENV ?? 'preview') as 'preview' | 'production',
  get isProduction() { return this.siteEnv === 'production'; },
  enableDrafts: import.meta.env.ENABLE_DRAFTS === 'true',
};

/** Review date shown on service, industry, platform and location pages (update when content is re-checked). */
export const CONTENT_REVIEWED = new Date('2026-12-22');

export const PRIMARY_CTA = { label: 'Request an SEO audit', href: '/seo-audit/' };
export const SECONDARY_CTA = { label: 'Explore our approach', href: '/approach/' };

export type NavLink = { label: string; href: string; note?: string };
export type NavGroup = { heading: string; links: NavLink[] };
export type NavItem = { label: string; href: string; groups: NavGroup[] };

export const NAV: NavItem[] = [
  {
    label: 'Search Services', href: '/seo-services/',
    groups: [
      { heading: 'Organic search', links: [
        { label: 'SEO', href: '/services/seo/' },
        { label: 'Technical SEO', href: '/services/technical-seo/' },
        { label: 'On-page SEO', href: '/services/on-page-seo/' },
        { label: 'SEO audit', href: '/services/seo-audit/' },
        { label: 'Content SEO', href: '/services/content-seo/' },
        { label: 'SEO migrations', href: '/services/seo-migrations/' },
        { label: 'Enterprise SEO', href: '/services/enterprise-seo/' },
        { label: 'SEO consulting', href: '/services/seo-consulting/' },
        { label: 'Small business SEO', href: '/services/small-business-seo/' },
      ] },
      { heading: 'Local & international', links: [
        { label: 'Local SEO', href: '/services/local-seo/' },
        { label: 'International SEO', href: '/services/international-seo/' },
        { label: 'E-commerce SEO', href: '/services/ecommerce-seo/' },
        { label: 'Platforms', href: '/platforms/' },
      ] },
      { heading: 'Authority & growth', links: [
        { label: 'Link building', href: '/services/link-building/' },
        { label: 'Digital PR', href: '/services/digital-pr/' },
        { label: 'Google Ads', href: '/services/google-ads/' },
        { label: 'E-commerce PPC', href: '/services/ecommerce-ppc/' },
        { label: 'Conversion rate optimisation', href: '/services/conversion-rate-optimisation/' },
        { label: 'SEO reporting', href: '/services/seo-reporting/' },
        { label: 'White label SEO', href: '/services/white-label-seo/' },
      ] },
    ],
  },
  {
    label: 'AI Search', href: '/ai-search/',
    groups: [
      { heading: 'Services', links: [
        { label: 'Answer engine optimisation (AEO)', href: '/ai-search/aeo/', note: 'Question coverage and extractable answers' },
        { label: 'Generative engine optimisation (GEO)', href: '/ai-search/geo/', note: 'Citation readiness and sampled monitoring' },
        { label: 'AI visibility audit', href: '/ai-search/ai-visibility-audit/', note: 'A sampled baseline of mentions and citations' },
      ] },
      { heading: 'Learn', links: [
        { label: 'SEO vs AEO vs GEO', href: '/insights/seo-vs-aeo-vs-geo/' },
        { label: 'Measuring AI search', href: '/insights/ai-search-measurement/' },
        { label: 'AI visibility checklist', href: '/tools/ai-visibility-checklist/' },
      ] },
    ],
  },
  {
    label: 'Industries', href: '/industries/',
    groups: [
      { heading: 'Industries', links: [
        { label: 'E-commerce', href: '/industries/ecommerce/' },
        { label: 'B2B', href: '/industries/b2b/' },
        { label: 'SaaS', href: '/industries/saas/' },
        { label: 'Professional services', href: '/industries/professional-services/' },
        { label: 'Legal', href: '/industries/legal/' },
      ] },
      { heading: '', links: [
        { label: 'Healthcare', href: '/industries/healthcare/' },
        { label: 'Property', href: '/industries/property/' },
        { label: 'Fashion', href: '/industries/fashion/' },
        { label: 'Home and garden', href: '/industries/home-and-garden/' },
        { label: 'Trades', href: '/industries/trades/' },
        { label: 'Automotive', href: '/industries/automotive/' },
        { label: 'Financial services', href: '/industries/financial-services/' },
        { label: 'Hospitality', href: '/industries/hospitality/' },
      ] },
      { heading: 'Platforms', links: [
        { label: 'Shopify', href: '/platforms/shopify/' },
        { label: 'WooCommerce', href: '/platforms/woocommerce/' },
        { label: 'WordPress', href: '/platforms/wordpress/' },
        { label: 'Wix', href: '/platforms/wix/' },
        { label: 'Magento (Adobe Commerce)', href: '/platforms/magento/' },
        { label: 'BigCommerce', href: '/platforms/bigcommerce/' },
      ] },
    ],
  },
  {
    label: 'Locations', href: '/locations/',
    groups: [
      { heading: 'Where we work', links: [
        { label: 'London', href: '/locations/london/', note: 'Service area across Greater London' },
        { label: 'United Kingdom', href: '/locations/uk/', note: 'Nationwide and multi-location' },
        { label: 'International', href: '/services/international-seo/', note: 'Market selection and hreflang' },
      ] },
      { heading: 'UK cities', links: [
        { label: 'Manchester', href: '/locations/manchester/' },
        { label: 'Birmingham', href: '/locations/birmingham/' },
        { label: 'Leeds', href: '/locations/leeds/' },
        { label: 'Bristol', href: '/locations/bristol/' },
        { label: 'Nottingham', href: '/locations/nottingham/' },
        { label: 'Newcastle', href: '/locations/newcastle/' },
      ] },
      { heading: '', links: [
        { label: 'Liverpool', href: '/locations/liverpool/' },
        { label: 'Sheffield', href: '/locations/sheffield/' },
        { label: 'Edinburgh', href: '/locations/edinburgh/' },
        { label: 'Glasgow', href: '/locations/glasgow/' },
        { label: 'Oxford', href: '/locations/oxford/' },
        { label: 'Cambridge', href: '/locations/cambridge/' },
      ] },
    ],
  },
  {
    label: 'Results', href: '/results/',
    groups: [
      { heading: 'Proof of process', links: [
        { label: 'Results overview', href: '/results/' },
        { label: 'Sample SEO audit', href: '/results/sample-seo-audit/', note: 'Illustrative deliverable with methodology' },
      ] },
      { heading: 'Working together', links: [
        { label: 'Our approach', href: '/approach/' },
        { label: 'Pricing', href: '/pricing/' },
        { label: 'About Rankingfy', href: '/about/' },
        { label: 'FAQ', href: '/faq/' },
      ] },
    ],
  },
  {
    label: 'Insights', href: '/insights/',
    groups: [
      { heading: 'Guides', links: [
        { label: 'Choosing an SEO agency in the UK', href: '/insights/choosing-an-seo-agency-uk/' },
        { label: 'Choosing a London SEO agency', href: '/insights/london-seo-agency-selection/' },
        { label: 'Technical SEO audit checklist', href: '/insights/technical-seo-audit-checklist/' },
        { label: 'SEO migration checklist', href: '/insights/seo-migration-checklist/' },
        { label: 'Shopify SEO checklist', href: '/insights/shopify-seo-checklist/' },
        { label: 'Local SEO checklist', href: '/insights/local-seo-checklist/' },
      ] },
      { heading: 'SEO topics', links: [
        { label: 'Crawling and indexing', href: '/topics/crawl-and-index/' },
        { label: 'Structured data', href: '/topics/structured-data/' },
        { label: 'Core Web Vitals', href: '/topics/core-web-vitals/' },
        { label: 'Hreflang', href: '/topics/hreflang/' },
        { label: 'All SEO topics', href: '/topics/' },
      ] },
      { heading: 'Tools', links: [
        { label: 'SEO ROI scenario calculator', href: '/tools/seo-roi-calculator/' },
        { label: 'AI visibility checklist', href: '/tools/ai-visibility-checklist/' },
        { label: 'Newsletter', href: '/insights/newsletter/' },
      ] },
    ],
  },
];

export const FOOTER: NavGroup[] = [
  { heading: 'Services', links: [
    { label: 'All services', href: '/seo-services/' },
    { label: 'Technical SEO', href: '/services/technical-seo/' },
    { label: 'Local SEO', href: '/services/local-seo/' },
    { label: 'E-commerce SEO', href: '/services/ecommerce-seo/' },
    { label: 'International SEO', href: '/services/international-seo/' },
    { label: 'SEO audit', href: '/services/seo-audit/' },
  ] },
  { heading: 'AI search', links: [
    { label: 'AI search overview', href: '/ai-search/' },
    { label: 'AEO', href: '/ai-search/aeo/' },
    { label: 'GEO', href: '/ai-search/geo/' },
    { label: 'AI visibility audit', href: '/ai-search/ai-visibility-audit/' },
  ] },
  { heading: 'Explore', links: [
    { label: 'Industries', href: '/industries/' },
    { label: 'Platforms', href: '/platforms/' },
    { label: 'London', href: '/locations/london/' },
    { label: 'United Kingdom', href: '/locations/uk/' },
    { label: 'Manchester', href: '/locations/manchester/' },
    { label: 'Birmingham', href: '/locations/birmingham/' },
    { label: 'Insights', href: '/insights/' },
    { label: 'SEO topics', href: '/topics/' },
    { label: 'Tools', href: '/tools/seo-roi-calculator/' },
  ] },
  { heading: 'Company', links: [
    { label: 'About', href: '/about/' },
    { label: 'Approach', href: '/approach/' },
    { label: 'Pricing', href: '/pricing/' },
    { label: 'Results', href: '/results/' },
    { label: 'FAQ', href: '/faq/' },
    { label: 'Contact', href: '/contact/' },
  ] },
];

export const SERVICE_GROUP_LABELS: Record<string, string> = {
  organic: 'Organic search',
  'local-international': 'Local, international & commerce',
  commerce: 'Commerce',
  authority: 'Authority',
  growth: 'Growth & measurement',
};
