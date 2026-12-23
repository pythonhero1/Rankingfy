# Page optimisation programme (SEO, AEO, GEO)

Goal: every indexable page targets one clear search intent and is optimised for classic search (SEO), extractable answers (AEO) and citation in AI-generated answers (GEO). Progress lives in [PAGE-TRACKER.tsv](PAGE-TRACKER.tsv). This document defines what "Done" means for each column.

## Launch blockers (nothing ranks until these are cleared)

| # | Blocker | Owner | Status |
|---|---|---|---|
| 1 | Production build on the real domain (`PUBLIC_SITE_ENV=production`, `SITE_URL=https://<domain>`). Preview builds send `noindex` and `robots.txt` blocks all crawling. rankingfy.pages.dev is a preview build. | Owner approves production deployment | Open |
| 2 | Final domain connected in Cloudflare Pages | Owner | Open |
| 3 | Google Search Console and Bing Webmaster Tools verified; sitemap submitted | Owner (access), Rankingfy (setup) | Open |
| 4 | Keyword export (volumes and difficulty) supplied and mapped to pages | Owner supplies CSV | Done 2026-12-22: three exports in `keywords/`, mapped in `KEYWORD-MAP.tsv` |

## Files and commands

- `keywords/*.csv`: the owner's keyword exports. `seo-agency-*` (2026-12-22, 1,075 unique keywords) and `seo-service-*` (2026-12-23, "SEO services" research for the hub). Volumes with thousands separators ("2,900") are parsed correctly.
- `KEYWORD-MAP.tsv`: one target keyword per page, secondary keywords, questions and notes. Edit this file to change targeting.
- `PAGE-TRACKER.tsv`: measured columns plus statuses.
- Refresh after any content change: `npm run build && npm run seo:baseline && npm run seo:keywords`. `seo:keywords` applies the map, adds volume/KD from the exports (shown as `keyword (volume/KDn)`) and recomputes statuses from the measured columns and the built HTML. Hubs, company and form pages are exempt from the word-count and inlink heuristics; form pages and listing hubs are `N/A` for AEO, and hubs, company pages and tools are `N/A` for GEO.

## Keyword gaps for later phases

From the `content-seo-*` exports (2026-12-23), not targeted yet:
- "seo tips" (9,900, KD49) and the "how to get my website to the top of Google" family (about 2,500 combined, KD30–43). These are broad beginner guides; worth writing once the domain has some authority.
- "seo for engineering companies" (about 450 combined): could become an engineering industry page if there's demand from real clients.
- Web development and web design + SEO terms: same owner decision as below.
- Off-topic rows in the export (TV guides, size guides, game guides, competitor brands) were ignored.

From the `seo-service-*` exports (2026-12-23), not targeted yet:
- Web design plus SEO ("web design and seo services" and similar, about 10k combined). Rankingfy doesn't offer web design today: owner decision before any page.
- County and town "seo services {place}" terms (Essex, Southampton, Leicester and others): same rule as below, only with genuine local substance.
- Competitor brand names, Amazon and YouTube SEO, and "cheap" or "guaranteed" SEO: not targeted. The hub and cost guide answer the guarantee and cheap-SEO questions honestly.
- "mobile seo services" (about 1,200): recorded as a technical SEO secondary; worth a section on that page later.
- "seo services near me" (1,900): answered on the hub with the remote service area. Ranking in Maps needs a verified Business Profile.

The exports also show demand for regional and county terms not yet covered, such as "seo agency essex" (1,900), "seo agency hampshire" (1,300), "seo agency surrey" (1,300), "seo agency yorkshire" (1,300), "seo agency derby" (1,300), "seo agency lancashire" (1,000), "seo agency hertfordshire", "seo agency belfast", "seo agency cardiff", "seo agency leicester" and "seo agency southampton". Add a city or county page only when it can carry genuine local substance like the existing 12 city pages; never as a template with a swapped place name. "Near me" queries are mostly Maps results and need a verified Business Profile (owner input: verified address or service area).

## Workflow per page

1. Map keywords from the export: one `target_keyword`, three to six `secondary_keywords`, and the `questions_to_answer` (People Also Ask style) to the page whose intent matches. One primary keyword per page, so pages don't compete with each other. Note any keyword with no matching page as a gap.
2. Optimise the page against the three checklists below.
3. Rebuild, then run `npm run seo:baseline` to refresh the measured columns.
4. Set each status to `Done` only when every item in that checklist is met. Fill in `last_optimised` (YYYY-MM-DD) and short `notes`.

Status values: `Not started`, `In progress`, `Done`, `Blocked` (give the reason in `notes`).

## SEO checklist

- Title of 60 characters or fewer, primary keyword near the start, unique sitewide.
- Meta description of 120–160 characters, with the keyword and a clear reason to click.
- One H1 that states the topic, with the primary keyword or a close variant.
- Primary keyword in the first 100 words; secondary keywords used naturally in H2s and body text.
- Depth matched to intent. Service, industry, platform and topic pages are usually 800 words or more of genuinely useful copy, with no padding.
- At least three contextual internal links in (`links_in` counts links in the main content only; navigation and footer are excluded) and relevant links out with descriptive anchor text.
- Valid structured data matching visible content: BreadcrumbList, plus Article, Service or FAQPage where they genuinely apply.
- A self-referencing canonical, included in the sitemap (automatic in production builds).

## AEO checklist

- A direct one- or two-sentence answer to the page's main question near the top.
- H2s phrased as the questions people search, each answered in its first sentence.
- Steps, definitions or comparisons as lists or tables where that suits the content.
- A FAQ of three to six real questions from the keyword export or sales conversations.

## GEO checklist

- Clear, attributable claims with sources cited (official documentation, standards).
- Original material where we genuinely have it: method, checklists, worked examples clearly marked as examples. Never fabricate figures, clients, reviews or credentials.
- Entity consistency: the same business name, service area and description everywhere.
- A visible review date, and authorship that names the Rankingfy editorial team.

## Rules that always apply

Follow AGENTS.md and `.claude/rules/`. Use British English. A London service area is not an office, so never imply an address. Never promise rankings or AI citations. Sample data stays recognisable as an example, through its wording or a caption.
