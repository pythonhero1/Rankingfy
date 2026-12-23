import { defineCollection } from 'astro:content';
import { file, glob } from 'astro/loaders';
import { z } from 'astro/zod';

const step = z.object({ title: z.string(), detail: z.string() });
const faq = z.object({ q: z.string(), a: z.string() });
const source = z.object({ label: z.string(), url: z.url() });

const services = defineCollection({
  loader: file('src/content/services.yaml'),
  schema: z.object({
    title: z.string(),
    navLabel: z.string(),
    group: z.enum(['organic', 'local-international', 'commerce', 'authority', 'growth']),
    metaTitle: z.string(),
    metaDescription: z.string(),
    outcome: z.string(),
    definition: z.string(),
    graphic: z.enum(['technical', 'local', 'pipeline', 'content', 'authority', 'commerce', 'international', 'report', 'migration', 'paid', 'cro', 'audit']),
    whoNeeds: z.array(z.string()),
    deliverables: z.array(step),
    process: z.array(step),
    clientProvides: z.array(z.string()),
    measures: z.array(z.string()),
    limits: z.string().optional(),
    adjacent: z.array(z.string()),
    resources: z.array(z.string()),
    faqs: z.array(faq).default([]),
    sources: z.array(source).default([]),
    /** Date the page content was last reviewed; defaults to the sitewide CONTENT_REVIEWED. */
    reviewed: z.coerce.date().optional(),
    /** Optional in-depth sections for keyword clusters. Paragraphs may contain [anchor](/internal/path/) links. */
    sections: z.array(z.object({ id: z.string(), nav: z.string().optional(), heading: z.string(), paragraphs: z.array(z.string()), points: z.array(z.string()).default([]) })).default([]),
  }),
});

const industries = defineCollection({
  loader: file('src/content/industries.yaml'),
  schema: z.object({
    title: z.string(),
    navLabel: z.string(),
    metaTitle: z.string(),
    metaDescription: z.string(),
    lead: z.string(),
    discovery: z.array(step),
    conversions: z.array(z.string()),
    constraints: z.array(step),
    example: z.object({
      business: z.string(),
      finding: z.string(),
      rows: z.array(z.object({ query: z.string(), intent: z.string(), page: z.string(), gap: z.string() })),
      nextStep: z.string(),
    }),
    tasks: z.array(z.object({ task: z.string(), service: z.string() })),
    /** Direct answer to the page's main question, shown near the top (AEO). */
    answer: z.string(),
    /** Extra depth: what good SEO looks like in this sector. */
    priorities: z.array(step).default([]),
    faqs: z.array(faq).default([]),
    sources: z.array(source).default([]),
  }),
});

const platforms = defineCollection({
  loader: file('src/content/platforms.yaml'),
  schema: z.object({
    title: z.string(),
    navLabel: z.string(),
    metaTitle: z.string(),
    metaDescription: z.string(),
    lead: z.string(),
    architecture: z.string(),
    problems: z.array(z.object({ title: z.string(), detail: z.string(), check: z.string() })),
    examples: z.array(step),
    limits: z.array(z.string()),
    deliveryNote: z.string(),
    answer: z.string(),
    faqs: z.array(faq).default([]),
    sources: z.array(source).default([]),
  }),
});

const insights = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/insights' }),
  schema: z.object({
    title: z.string(),
    metaTitle: z.string(),
    description: z.string(),
    answer: z.string(),
    kind: z.enum(['guide', 'checklist', 'comparison', 'method']),
    reviewed: z.coerce.date(),
    readingMinutes: z.number(),
    related: z.array(z.string()).default([]),
    sources: z.array(z.object({ label: z.string(), url: z.url() })).default([]),
    nextAction: z.object({ label: z.string(), href: z.string() }),
    faqs: z.array(faq).default([]),
  }),
});

/**
 * SEO topics: focused explainer pages for specific disciplines (crawling, structured data, hreflang…).
 * Linked from the homepage capability marquee and cited from services, guides and other pages.
 */
const topics = defineCollection({
  loader: file('src/content/topics.yaml'),
  schema: z.object({
    title: z.string(),
    navLabel: z.string(),
    category: z.enum(['Technical', 'Local', 'AI search', 'Performance', 'International', 'Architecture']),
    metaTitle: z.string(),
    metaDescription: z.string(),
    lede: z.string(),
    answer: z.string(),
    why: z.array(z.string()).min(1),
    note: z.string().optional(),
    checks: z.array(step).min(3),
    problems: z.array(z.object({ title: z.string(), detail: z.string(), fix: z.string() })).min(2),
    approach: z.array(step).min(3),
    services: z.array(z.string()),
    insights: z.array(z.string()).default([]),
    related: z.array(z.string()).default([]),
    seeAlso: z.array(z.string()).default([]),
    faqs: z.array(faq).default([]),
    sources: z.array(z.object({ label: z.string(), url: z.url() })).min(1),
    reviewed: z.coerce.date(),
  }),
});

/**
 * UK city pages. Each needs genuine local substance (market, search behaviour, worked example).
 * Rankingfy has no office in these cities: pages describe remote delivery, never a local address.
 */
const cities = defineCollection({
  loader: file('src/content/cities.yaml'),
  schema: z.object({
    name: z.string(),
    region: z.string(),
    metaTitle: z.string().max(48),
    metaDescription: z.string().min(120).max(160),
    title: z.string(),
    lede: z.string(),
    answer: z.string(),
    covers: z.string(),
    market: z.array(step).min(3),
    search: z.array(step).min(3),
    example: z.object({
      business: z.string(),
      rows: z.array(z.object({ query: z.string(), type: z.string(), now: z.string(), fix: z.string() })).min(3),
    }),
    services: z.array(z.string()).min(3),
    nearby: z.array(z.string()).default([]),
    faqs: z.array(faq).min(3),
    sources: z.array(source).default([]),
  }),
});

/**
 * Case studies are publishable only with verified client approval, a baseline,
 * dates, the work done and an outcome. Entries without approval are filtered
 * out of every page and never generate a route.
 */
const caseStudies = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/case-studies' }),
  schema: z.object({
    title: z.string(),
    client: z.string(),
    clientApproval: z.object({ approvedBy: z.string(), approvedOn: z.coerce.date(), evidenceRef: z.string() }),
    baseline: z.string(),
    period: z.object({ start: z.coerce.date(), end: z.coerce.date() }),
    work: z.array(z.string()).min(1),
    outcome: z.string(),
    services: z.array(z.string()),
    published: z.boolean().default(false),
  }),
});

export const collections = { services, industries, platforms, insights, topics, cities, caseStudies };
