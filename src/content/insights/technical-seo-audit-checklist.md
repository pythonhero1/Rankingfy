---
title: Technical SEO audit checklist
metaTitle: "Technical SEO audit checklist: step by step"
description: A step-by-step technical SEO audit checklist organised by crawling, rendering, indexing and eligibility, with what to check and how.
answer: A technical SEO audit checks four stages in order. Can search engines discover your URLs? Does the content appear once rendered? Is the right version indexed? Can it display well in results? Work through each stage with evidence from a crawl, Search Console and, ideally, server logs.
kind: checklist
reviewed: 2026-12-22
readingMinutes: 9
related: [seo-migration-checklist, shopify-seo-checklist]
sources:
  - label: Google Search Central, how Search works
    url: https://developers.google.com/search/docs/fundamentals/how-search-works
  - label: Google Search Central, sitemaps overview
    url: https://developers.google.com/search/docs/crawling-indexing/sitemaps/overview
  - label: Google Search Central, JavaScript SEO basics
    url: https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics
nextAction:
  label: See an SEO audit example
  href: /results/sample-seo-audit/
faqs:
  - q: "How long does a technical SEO audit take?"
    a: "It depends on the site’s size and complexity. A small site can be audited in days; large sites with many templates take longer. The output should be a prioritised list, not a long export of warnings."
  - q: "What tools do you need for a technical SEO audit?"
    a: "A crawler, Google Search Console, analytics and, for larger sites, server logs. Tools find symptoms; judgement decides which ones matter."
  - q: "How often should you run a technical audit?"
    a: "A full audit once a year for most sites, plus checks after major releases, redesigns or migrations. Larger sites benefit from ongoing monitoring."
---

## Before you start

Gather Search Console access, an export of analytics landing pages, your XML sitemaps and, if possible, a week of server logs. Crawl the site with a tool that can render JavaScript, and crawl once without rendering for comparison.

## 1. Discovery: can crawlers find your URLs?

New to the terms? Read [crawling and indexing explained](/topics/crawl-and-index/) first.

- robots.txt allows important sections and blocks only what it should.
- XML sitemaps list canonical, indexable URLs that return 200.
- Every important page is [linked internally](/topics/internal-linking/) from at least one crawlable link.
- Orphan pages found in analytics or sitemaps but not in the crawl are explained.
- Pagination and faceted navigation don’t create endless crawl paths.

## 2. Rendering: does the content appear?

- Main content, links and metadata exist in the rendered HTML.
- Key content doesn’t require clicks, scrolling or user input to load.
- JavaScript errors don’t break rendering on key templates.
- Resources needed to render pages aren’t blocked.

## 3. Indexing: is the right version kept?

- Canonical tags point to the preferred, indexable URL.
- Duplicate clusters (parameters, trailing slashes, case, http/https) consolidate.
- noindex is used deliberately, not left over from staging.
- Status codes are correct: 301 for permanent moves, 404 or 410 for removed content.
- Search Console’s page indexing report matches expectations by template.

## 4. Eligibility: can it display well?

- Unique, descriptive titles and meta descriptions per page.
- Structured data validates and matches visible content.
- Field performance data ([Core Web Vitals](/topics/core-web-vitals/)) is reviewed by template.
- Images have descriptive alt text and appropriate dimensions.
- Snippet controls such as `nosnippet` aren’t applied by mistake.

## Prioritising what you find

Score each issue by the revenue of the pages affected, the size of the problem and the effort to fix it. Group findings by template so one fix solves many URLs. Write acceptance criteria developers can test against.
