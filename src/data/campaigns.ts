export interface Campaign {
  slug: string;
  channel: string;
  title: string;
  metaDescription: string;
  eyebrow: string;
  promise: string;
  lede: string;
  bullets: string[];
  visual: 'search' | 'commerce' | 'b2b' | 'ai' | 'local';
  form: { heading: string; defaultGoal?: string; defaultMarket?: string; submitLabel: string; websiteHint?: string; detailsLabel?: string; detailsHint?: string };
  steps: [string, string][];
  receive: string[];
  faqs: { q: string; a: string }[];
}

export const CAMPAIGNS: Campaign[] = [
  {
    slug: 'london-seo-audit', channel: 'Google Search non-brand',
    title: 'London SEO audit for your business', eyebrow: 'For London businesses',
    metaDescription: 'Request a London SEO audit: organic and Maps visibility reviewed against the searches your London customers make.',
    promise: 'See why London competitors outrank you, and what to fix first',
    lede: 'We review your organic rankings and Maps visibility for the searches London customers actually make, then send you a prioritised view of what’s holding you back.',
    bullets: ['Organic and Maps visibility reviewed separately', 'Your top London competitors compared', 'Prioritised fixes, not a 200-point report'],
    visual: 'search',
    form: { heading: 'Start your London SEO audit', defaultMarket: 'london', submitLabel: 'Request my London audit' },
    steps: [['Tell us your site and goal', 'Two short steps, about two minutes.'], ['We review your London visibility', 'Organic results, Maps and the competitors you’re up against.'], ['You get a prioritised view', 'What to fix first and why, with an optional call.']],
    receive: ['Organic visibility snapshot for priority London searches', 'Maps profile and local ranking observations', 'Top three competitor comparison', 'Your first three priorities'],
    faqs: [
      { q: 'Is there a cost?', a: 'The initial review and reply are free. If a full audit or ongoing work makes sense, we agree scope and fees before any paid work starts.' },
      { q: 'Do I need to be based in London?', a: 'This audit is designed for businesses serving London customers. If your market is wider, choose a different market in the form and we’ll adapt.' },
      { q: 'Do you guarantee results?', a: 'No. We show you what we find and what we’d recommend. Outcomes depend on competition and implementation.' },
    ],
  },
  {
    slug: 'ecommerce-seo-audit', channel: 'E-commerce prospecting and outreach',
    title: 'E-commerce SEO audit for online stores', eyebrow: 'For online retailers',
    metaDescription: 'Request a store-specific e-commerce SEO diagnostic: categories, filters, product data and indexing reviewed for your catalogue.',
    promise: 'A store-specific diagnostic of what’s limiting your organic revenue',
    lede: 'We look at your categories, filters, product templates and indexing, the places where e-commerce sites most often lose organic revenue, and tell you what we find.',
    bullets: ['Faceted navigation and crawl waste', 'Category and product template review', 'Product data and structured data checks'],
    visual: 'commerce',
    form: { heading: 'Request your store diagnostic', defaultGoal: 'sales', submitLabel: 'Request my store diagnostic', websiteHint: 'Your store’s homepage or a category URL.', detailsLabel: 'Platform and catalogue size (optional)', detailsHint: 'For example: Shopify, about 2,000 products, 40 categories.' },
    steps: [['Share your store', 'Website, platform and goal.'], ['We run the diagnostic', 'Crawl, index and template checks on your catalogue.'], ['You get the findings', 'Store-specific issues ranked by likely revenue impact.']],
    receive: ['Crawl and index summary for your catalogue', 'Top category template issues', 'Filter and parameter observations', 'Priority list by likely revenue impact'],
    faqs: [
      { q: 'Which platforms do you cover?', a: 'Shopify, WooCommerce, Magento (Adobe Commerce), BigCommerce, WordPress and Wix, plus custom builds. We confirm specifics when we reply.' },
      { q: 'Do you need admin access?', a: 'Not for the diagnostic. Read access to Search Console helps if you can share it later.' },
    ],
  },
  {
    slug: 'b2b-search-growth', channel: 'LinkedIn and B2B outreach',
    title: 'B2B search growth discovery review', eyebrow: 'For B2B marketing leads',
    metaDescription: 'Book a B2B search discovery review: how buyers research your category, where you’re missing and how search can feed pipeline.',
    promise: 'Find where your buyers search, and where you’re missing from their shortlist',
    lede: 'A discovery review of how buyers research your category, from problem-aware searches to vendor comparisons and AI summaries, mapped against the content you have today.',
    bullets: ['Buying-journey search map', 'Comparison and AI answer presence', 'Pipeline-focused measurement recommendations'],
    visual: 'b2b',
    form: { heading: 'Request your discovery review', defaultGoal: 'enquiries', submitLabel: 'Request my discovery review', detailsLabel: 'Industry and typical deal (optional)', detailsHint: 'For example: logistics software, mid-market, six-month sales cycle.' },
    steps: [['Tell us about your category', 'Website, goal and sales context.'], ['We map buyer searches', 'Problem, solution, comparison and validation stages.'], ['We walk you through it', 'A short call to discuss gaps and options.']],
    receive: ['Search map across the buying journey', 'Gaps in comparison and validation content', 'Sampled AI answer presence for category questions', 'Measurement recommendations tied to CRM stages'],
    faqs: [
      { q: 'Who is this for?', a: 'Marketing and growth leads at B2B companies with considered purchases and multi-person buying decisions.' },
      { q: 'How do you measure B2B SEO?', a: 'By qualified leads and pipeline stages (received, qualified, booked, proposal, won), alongside visibility.' },
    ],
  },
  {
    slug: 'ai-visibility-audit', channel: 'AI-search thought leadership and email',
    title: 'AI visibility audit with a sample citation baseline', eyebrow: 'AI search',
    metaDescription: 'Request an AI visibility audit: a sample citation baseline showing where your brand is mentioned, cited or absent in AI answers.',
    promise: 'See where AI answers mention you, cite you, or leave you out',
    lede: 'We sample AI answers for questions in your category and record whether your brand is cited, mentioned or absent, with the method stated so you can trust the numbers.',
    bullets: ['Sample citation baseline with method', 'Sources AI answers prefer over you', 'Fixes ranked by effort and value'],
    visual: 'ai',
    form: { heading: 'Request your AI visibility baseline', defaultGoal: 'ai', submitLabel: 'Request my baseline', detailsLabel: 'Questions you want to appear for (optional)', detailsHint: 'A few questions customers ask before choosing a provider like you.' },
    steps: [['Share your site and questions', 'Website, goal and the questions that matter.'], ['We sample AI answers', 'Agreed prompts, platforms and locale, recorded.'], ['You get the baseline', 'Mentions, citations and the gaps behind them.']],
    receive: ['Sample citation baseline across agreed prompts', 'Cited competitor and source list', 'Entity and content gap observations', 'Recommended first fixes'],
    faqs: [
      { q: 'Is a baseline the same as market share?', a: 'No. It shows presence in a defined sample on given dates. We report it that way.' },
      { q: 'Which AI platforms?', a: 'We agree platforms with you, typically including Google’s AI features and widely used assistants in your market.' },
    ],
  },
  {
    slug: 'local-visibility-review', channel: 'Local service outreach',
    title: 'Local visibility review: Maps and organic checklist', eyebrow: 'For local service businesses',
    metaDescription: 'Request a local visibility review: your Maps profile and local organic pages checked against a practical checklist.',
    promise: 'A practical check of your Maps listing and local pages',
    lede: 'We check your business profile, local pages and reviews practice against a practical Maps and organic checklist, then tell you the fixes most likely to bring more calls and visits.',
    bullets: ['Business profile accuracy and eligibility', 'Local page and citation consistency', 'Reviews practice and local actions'],
    visual: 'local',
    form: { heading: 'Request your local visibility review', defaultGoal: 'local', submitLabel: 'Request my local review', detailsLabel: 'Areas you serve (optional)', detailsHint: 'Towns, boroughs or postcodes you cover.' },
    steps: [['Tell us your business and area', 'Website, goal and service area.'], ['We run the checklist', 'Profile, local pages, citations and reviews.'], ['You get the fixes', 'The changes most likely to bring calls and visits.']],
    receive: ['Maps profile checklist results', 'Local page observations', 'Citation consistency spot-check', 'Prioritised local fixes'],
    faqs: [
      { q: 'I don’t have a shop. Can I still appear in Maps?', a: 'Service-area businesses can, if they meet the platform’s guidelines. We never recommend virtual offices or false addresses.' },
      { q: 'Is this only for London?', a: 'No. It works for local businesses anywhere in the UK.' },
    ],
  },
];
