---
title: Shopify SEO checklist
metaTitle: "Shopify SEO checklist: collections and products"
description: A Shopify-specific SEO checklist covering collection-product URLs, filters, apps, structured data, international markets and content.
answer: On Shopify, make internal links point to canonical /products/ URLs, control indexing of tag and filter pages, remove leftover app code, validate product structured data, set up hreflang correctly for Markets, and give collections useful buying content.
kind: checklist
reviewed: 2026-12-22
readingMinutes: 7
related: [technical-seo-audit-checklist, seo-migration-checklist]
sources:
  - label: Shopify Help Center, search engine optimisation
    url: https://help.shopify.com/en/manual/promoting-marketing/seo
  - label: Google Search Central, product structured data
    url: https://developers.google.com/search/docs/appearance/structured-data/product
nextAction:
  label: Read our Shopify SEO guide
  href: /platforms/shopify/
faqs:
  - q: "Do Shopify Markets need hreflang?"
    a: "Shopify adds hreflang for Markets that use different languages or regional URLs. Check that each version returns the right alternate links and that content is genuinely localised, not just converted to another currency."
  - q: "What are the most common Shopify SEO issues?"
    a: "Internal links to collection-filtered product URLs, indexable tag and filter pages, leftover app code slowing pages down and thin collection pages without buying guidance."
  - q: "Can you change Shopify URLs?"
    a: "You can change the handle (the last part of the URL), but not the fixed /products/ or /collections/ paths. Shopify creates a redirect when you change a handle if you tick the option."
  - q: "Does Shopify add structured data automatically?"
    a: "Many themes include product structured data, but quality varies. Validate it with Google’s Rich Results Test and fill any gaps, such as missing brand or availability."
---

## Structure

- Internal links on collection grids use `/products/handle`, not collection-scoped paths.
- Collections map to real search demand; merge collections that overlap heavily.
- Tag-filtered collection pages are controlled so thin combinations aren’t indexed.

## Products

- Titles describe the product clearly, not just the brand name.
- Descriptions are unique, especially for products also sold by other retailers.
- Variants: decide whether demand justifies separate pages.
- Out-of-stock products stay live if they will return; discontinued products redirect to the closest alternative.

## Apps and theme

- List installed apps and check for leftover code from removed ones.
- Check that only one source outputs product [structured data](/topics/structured-data/).
- Review theme performance on product and collection templates using field data.

## International

- Shopify Markets set-ups output correct [hreflang](/topics/hreflang/) and locale-specific URLs.
- Currency and language versions don’t compete for the same queries.

## Content

- Collections include short buying guidance and FAQs where helpful.
- Size guides and care information are indexable HTML, not images or PDFs.
- Blog content links to the collections it supports.
