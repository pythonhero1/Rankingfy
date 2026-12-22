---
title: SEO migration checklist
metaTitle: "SEO migration checklist for website redesigns"
description: A practical SEO migration checklist covering benchmarking, URL mapping, redirects, staging QA, launch day and post-launch monitoring.
answer: To protect search visibility in a migration, benchmark current performance, map every important old URL to its closest new equivalent with a 301 redirect, QA the new site on staging, check redirects and robots on launch day, then monitor index coverage and traffic against the benchmark for several weeks.
kind: checklist
reviewed: 2026-12-22
readingMinutes: 8
related: [technical-seo-audit-checklist, shopify-seo-checklist]
sources:
  - label: Google Search Central, site moves with URL changes
    url: https://developers.google.com/search/docs/crawling-indexing/site-move-with-url-changes
  - label: Google Search Central, redirects and Google Search
    url: https://developers.google.com/search/docs/crawling-indexing/301-redirects
nextAction:
  label: Talk to us about a migration
  href: /services/seo-migrations/
faqs:
  - q: "How long does it take for rankings to recover after a migration?"
    a: "A well-planned migration may show only small, short-lived fluctuations. Poorly planned ones can lose traffic for months. Monitor closely for the first few weeks and fix issues as soon as they appear."
  - q: "Should I use 301 or 302 redirects in a migration?"
    a: "Use permanent (301 or 308) redirects for URLs that have moved for good. Temporary redirects are for genuinely temporary changes."
  - q: "Do I need to keep redirects forever?"
    a: "Keep them for as long as possible, and at least a year. Links and bookmarks to old URLs keep arriving long after launch."
---

## Planning

- Define what is changing: domain, platform, URLs, templates, content or all of these.
- Agree a launch date away from your peak season.
- Set rollback criteria before launch.

## Benchmark

- Export rankings for a tracked keyword set.
- Export organic landing pages with clicks and conversions for the last 12 months.
- Crawl the current site and save the full URL list.
- Record indexed page counts by section.

## URL mapping

- Map every URL with traffic, links or conversions to its closest new equivalent.
- Avoid redirecting everything to the homepage.
- Check for chains and loops in existing redirects and flatten them.
- Plan what happens to retired content: redirect to the closest match, or return 404/410 when nothing equivalent exists.

## Staging QA

- Staging is protected from indexing (password or IP restriction).
- Titles, descriptions, headings and canonicals carried over correctly.
- [Structured data](/topics/structured-data/) validates.
- [Internal links](/topics/internal-linking/) point to new URLs directly, not via redirects.
- XML sitemaps list new canonical URLs.

## Launch day

- Remove staging protection and any noindex directives on the live site.
- Test redirects for priority URLs.
- Submit new sitemaps and use the change of address tool for domain moves.
- Check robots.txt.

## After launch

- Monitor crawl errors and [indexing](/topics/crawl-and-index/) daily for the first two weeks.
- Compare traffic and conversions against the benchmark weekly.
- Keep redirects in place for at least a year, ideally permanently.
