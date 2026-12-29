# Handoff: Rankingfy website (local build)

Status: **visual redesign complete and verified locally (2026-12-05). The redesign is committed locally and not yet pushed.** The earlier build was pushed to `origin/main` (b4d1cc8).
Date: 2026-12-05 · Stack: Astro 7 (static output + Node adapter for the lead endpoint), TypeScript, Tailwind CSS 4.

## Git target

| Item | Value |
|---|---|
| Repository | https://github.com/pythonhero1/Rankingfy.git |
| Remote | `origin` (added 2026-12-05; was free) |
| Branch | `main` (remote had no branches at setup, confirmed with `git ls-remote`) |
| Pushed | **No.** Each push needs explicit owner approval. |
| Local commits | Pending: Git author name and email not configured on this machine |

## Run it locally

Requires Node ≥ 22.23.4 (this machine: `~/.local/node/bin`, Node 22.23.5).

```bash
export PATH="$HOME/.local/node/bin:$PATH"
npm install
npm run build
PORT=4321 npm start            # http://localhost:4321
# or: npm run dev              # hot-reload dev server
npm run verify                 # type check + build + route verification + browser tests
```

Lead submissions in local mode are written to `.data/leads.jsonl` (git-ignored). Set `LEAD_WEBHOOK_URL` to deliver to a CRM instead.

## Route coverage (docs/ROUTES.tsv)

| Status | Manifest | Built | Notes |
|---|---|---|---|
| launch | 63 | 63 | Indexable in production; all in sitemap |
| campaign | 5 | 5 | `noindex, follow` in production, excluded from sitemap, short nav, one form |
| utility | 2 | 2 | `/thank-you/`, `/404/` noindex |
| draft | 12 | 0 by default | Generated only with `ENABLE_DRAFTS=true`, always noindex, never in sitemap, red DRAFT banner listing owner inputs |

`scripts/verify-build.mjs` checks every manifest route exists, that drafts are not generated, unique titles, descriptions, exactly one H1, self-referencing canonicals, robots rules per mode, valid JSON-LD, every internal link resolves (4,240 checked), sitemap contents and robots.txt. Passed in preview, production and drafts-enabled builds.

## Verification evidence (2026-12-05)

| Check | Result |
|---|---|
| `astro check` | 0 errors, 0 warnings, 0 hints |
| Production build | passes (preview, production and `ENABLE_DRAFTS` modes) |
| Route/metadata/link verifier | all passed, 70 pages |
| Playwright (installed Chrome) | 26/26 passed: 24 desktop, 2 mobile (Pixel 7), including 6 new interaction tests |
| Overflow scan | no horizontal overflow, console errors or bad statuses on 70 routes at 375, 768 and 1440 px |
| Accessibility scan | names for links/buttons/fields, alt text, duplicate IDs, heading order, aria-controls: no issues on 70 routes |
| Contrast | every token text/background pair used meets WCAG AA (lowest 5.31:1) |
| External sources in guides | all 13 URLs return 200 |
| Lab performance proxy | see below |

**Browser tests cover:** dropdowns (keyboard, ArrowDown/Up, Escape focus return, outside click), mobile sheet (dialog, Escape, touch close, focus restore), hero switcher (graphic and copy change together, arrow keys, Home, no auto-rotation), reduced motion (static diagrams), pause control, local pathway focus reveal, no-JS rendering of hero and both form steps, audit funnel step validation and Back, field errors and summary, success → thank-you, server record with UTM and click-ID attribution, campaign source and first-touch persistence, consent denied (no click IDs, no events), consent banner, server failure → retry with the same lead ID (one record), double-click → one request, real 503 fixture path, API 422 contract, duplicate lead ID dedupe, honeypot and too-fast filtering, native no-JS POST → thank-you. They also check that no personal values (email, name, website) reach `dataLayer` and that the conversion fires once per lead ID.

**Lab performance proxy** (`npm run perf:lab`): Pixel 7 emulation, 4× CPU slowdown, ~1.6 Mbps / 150 ms RTT, installed Chrome, local server.

| Page | LCP | CLS | Transfer |
|---|---|---|---|
| / | 2.32 s | 0.000 | 647 KB |
| /locations/london/ | 1.91 s | 0.000 | 289 KB |
| /services/technical-seo/ | 1.66 s | 0.000 | 323 KB |
| /ai-search/aeo/ | 1.89 s | 0.028 | 282 KB |
| /ai-search/geo/ | 1.86 s | 0.000 | 290 KB |
| /seo-audit/ | 1.62 s | 0.001 | 274 KB |
| /campaigns/london-seo-audit/ | 1.43 s | 0.040 | 210 KB |

After the redesign the homepage is heavier: the lazy Lottie player (lottie-web light, about 45 KB gzipped) and animation JSON. LCP remains under 2.5 s in this throttled lab run.

These are lab proxies, not field data. **Lighthouse was not run.** Downloading it through `npx` was blocked in this session, so run `npx lighthouse` yourself or check PageSpeed Insights once the site is deployed. INP needs field data.

## Screenshots

`handoff/screenshots/`: home, London, Technical SEO, AEO, GEO, audit funnel and London campaign at 375, 768 and 1440 px (full page).
`handoff/screenshots/states/`: mobile menu open, desktop dropdown, hero Maps and AI Answers modes, audit step-1 errors, server-failure retry state.

## Redesign (2026-12-05, owner feedback: "too basic, too much deep blue")

- **Light-led system:** paper canvas with aurora washes, line grid, glass panels, gradient display type, gradient primary buttons and pill eyebrows. Midnight is kept as an accent only (AI tile, footer, small accent cards, technical diagrams). Recorded in `memory/decisions.md`.
- **Header:** light glass bar with full-width mega menus, each with an illustrated feature panel. Keyboard behaviour and test selectors are unchanged.
- **Homepage:**
  - Hero with an audit launcher (website field → `/seo-audit/?website=`, pre-filled into step one) and a parallax scene around the Search/Maps/AI switcher.
  - Capability marquee.
  - Services bento with Lottie and SVG illustrations, spotlight and tilt.
  - **Snippet lab:** a live search-result and AI-citation preview with pixel-width meters and checks, run in the browser.
  - Sticky scroll-story of the five campaign stages with illustrated scenes.
  - Sample audit beside a video placeholder (designed poster plus a modal).
  - Interactive markets globe (London / UK / International).
  - Resource rail.
  - Illustrated CTA launcher.
- **Lottie:** four original animations generated by `npm run lottie` into `public/lottie/`. They load lazily, pause off-screen and fall back to static SVG for reduced motion and no-JS.
- **Shared templates:**
  - The page hero now has layered generated art.
  - Link tiles carry generated cover art (`CoverArt`, deterministic per URL).
  - FAQ accordion is numbered.
  - Footer has a large statement.
  - Service pages: audience list, deliverable bento, stepper, "you bring / we measure" split panel, related tiles.
  - Industry and platform pages: the same components.
  - Article headers carry cover art.
  - Page-level dark sections on 14 pages were converted to light surfaces.
- **Video:** `VideoPlaceholder` accepts `src`. Until a recording exists, the dialog says the walkthrough is being recorded. **Owner input:** supply the walkthrough video.

## Placeholders removed and SEO tracker (2026-12-22)

- Removed (owner request): the preview banner, all team content on About (no team section, profiles or bios; "How the team operates" is now "How engagements run") and the "Illustrative" badges. Kept: the video placeholder, the case-study and sample audit area, and the ROI calculator disclaimer. Example content keeps a plain-text note where the badge was its only disclosure.
- SEO/AEO/GEO programme: `docs/seo/README.md` (standard, workflow, launch blockers) and `docs/seo/PAGE-TRACKER.tsv` (71 launch pages; refresh with `npm run build && npm run seo:baseline`). Baseline on 2026-12-22: 0/71 done for each of SEO, AEO and GEO; 45 pages without FAQ, 44 under 600 words, 26 with fewer than three contextual inlinks, 21 without sources, 14 titles over 60 characters, 12 meta descriptions outside 120–160.
- Waiting on the owner: the keyword export (volumes and difficulty), and approval for a production deployment on the real domain (required before anything can be indexed).

## Motion and depth upgrade (2026-12-21, owner feedback: "too plain and too simple")

- Site-wide motion layer (`global.css` "Motion layer v2" and `src/scripts/fx.ts`). It needs no extra markup: ambient drifting light in tinted, paper and white sections; section h2s reveal word by word; staggered rise-in for section content and card grids; bordered panels lift, glow and follow the cursor; magnetic buttons with a rotating glow; a soft cursor aura; card hairlines; and link-card arrows.
- Every page: a scroll-progress bar (CSS scroll timeline) and cross-page view transitions (supporting browsers).
- Page heroes (`PageHero.astro`): words rise in on load, the last two words use an animated gradient, a grid lights up around the pointer, and particles drift.
- New `FeatureGrid.astro`: interactive numbered tiles with icons, now used on About and Pricing.
- Page redesigns: About (principle tiles, animated team diagram, profile placeholders that publish only after approval), Pricing (plan cards with an animated gradient border on the ongoing model, labelled "Ongoing partnership" rather than making a popularity claim), Approach (scroll-filled timeline, animated pipeline diagram) and Contact (interactive hero, "What happens next" steps; no response-time claims).
- Reduced motion: every animation stops. Without JavaScript, all content stays visible.
- Build gotcha: the CSS minifier folds `animation-timeline` into the `animation` shorthand, which Chrome rejects. Declare timelines in a separate rule (see `.scroll-progress` and Approach `.tl`).
- Verified: astro check 0 errors; verify-build passed; Playwright 31/31; a11y and overflow scans clean on 78 routes × 3 widths; perf lab LCP 1.74–1.99s, CLS ≤ 0.031.

## SEO topic pages and a clickable marquee (2026-12-05, owner request)

- Every homepage marquee item is now a link (`src/lib/links.ts` → `CAPABILITIES`). Nine go to existing service or AI search pages. Seven new topic explainers cover the items that had no page: `/topics/crawl-and-index/`, `/topics/structured-data/`, `/topics/google-business-profile/`, `/topics/citation-sampling/`, `/topics/core-web-vitals/`, `/topics/hreflang/` and `/topics/internal-linking/`. There is also a hub at `/topics/`.
- Content lives in `src/content/topics.yaml` (`topics` collection), and the template is `src/pages/topics/[slug].astro`. Every claim is backed by an official source (Google Search Central, Google Business Profile Help, web.dev, schema.org); all URLs were checked on 2026-12-05. Problems are labelled as general patterns, not client findings.
- Other pages link to the topics through `TopicChips.astro` ("Related SEO topics"). It appears on every service page and AI search page, on guides that list the topic, and on the London and UK pages. Guides also have inline links, and topics appear in the Insights menu and the footer.
- Marquee accessibility: pauses on hover (the pause button was removed at the owner’s request on 2026-12-05, so touch users cannot pause it); keyboard focus and reduced motion switch to a static, wrapped layout; duplicate copies are aria-hidden with tabindex -1.
- Route manifest: added 8 launch rows to `docs/ROUTES.tsv`.
- Verified: astro check 0 errors; verify-build passed (78 pages, 5,158 internal links); Playwright 31/31; overflow and a11y scans clean on 78 routes.

## Tables of contents and long-form styling (2026-12-05, owner feedback on the plain "On this page" box)

- Insight articles (`src/pages/insights/[slug].astro`, `src/components/sections/Toc.astro`): sticky table-of-contents rail on desktop with numbered sections, nested sub-sections, active-section tracking, a reading percentage and back-to-top. On mobile it collapses into a sticky bar that names the current section and shows progress. A reading-progress bar runs across the top of the page. The header has meta pills (reviewed date, reading time, section count, editorial team). Also new: a short-answer card, numbered sources and a next-step card.
- Long pages get a sticky section bar (`src/components/sections/PageNav.astro`): sample SEO audit, London, UK, GEO, AEO, AI visibility audit, FAQ and every service page.
- Prose (`.prose-r` in `global.css`): numbered h2 kickers, styled lists, callout blockquotes and framed tables (header band, zebra rows, bold first column). A script on the article template wraps each table in a keyboard-scrollable region. With JavaScript off, the table itself scrolls. Astro 7's default Markdown processor rejects rehype plugins unless `@astrojs/markdown-remark` is installed, so no dependency was added.
- Verified: astro check 0 errors; verify-build passed; Playwright 29/29 (3 new tests for the TOC and section bar); overflow scan clean (70 routes × 3 widths); a11y scan clean.

## What was built

- **Design system:** midnight/deep/paper/ink/electric/mint tokens, Bricolage Grotesque and Inter (self-hosted), fluid rem type, 4/8/12-column grid, light reading and dark interactive sections. The logo is the owner-supplied crowned R (gold crown, blue R) in `public/brand/`, generated by `tools/brand/build_logo.mjs` from `tools/brand/rankingfy-mark-source.svg`. The same script writes favicon.svg, favicon-32.png, apple-touch-icon.png and the 512px schema logo.
- **Original motion graphics:** hero "How customers find you" (Search, Maps and AI Answers; one data pulse per selection, no rotation), technical crawl→render→index→eligibility pipeline (pausable, pauses offscreen), local search pathway with focus/tap intent reveal, AEO question→answer→source sequence, GEO sourced answer and sampled citation-monitoring grid, data-driven flow diagrams per service. All are SVG/CSS with HTML labels, reduced-motion static states and no-JS fallbacks. Lottie was not needed: no sequence was complex enough to justify it.
- **Content collections:** services (17), industries (10), platforms (6), insights (7 Markdown guides with short answer, sources, reviewed date, next action), and case studies. A case study is gated by its schema: it needs client approval, baseline, dates, work and outcome, plus `published: true`. None exist yet.
- **Lead backend:** one contract (`src/lib/lead.ts`) shared by the audit funnel, 5 campaigns, contact and newsletter, served by `POST /api/lead/`. It validates on client and server, uses a honeypot and minimum fill time, rate-limits per IP, dedupes by lead ID (idempotency key also sent to the webhook), stores to the fixture or webhook, and returns 422/503 JSON or HTML for no-JS. It starts each lead at stage `received`.
- **Attribution and consent:** UTMs and landing/referrer kept in session storage. Click IDs and cross-session persistence happen only after consent. `dataLayer` events are emitted only with consent and strip personal fields. No analytics vendor is loaded.
- **SEO:** canonicals, Organization (areaServed only, no address), BreadcrumbList, Service, Article and FAQPage JSON-LD, sitemap (production only, launch URLs only), and robots.txt. Preview blocks all crawling with no sitemap; production blocks `/api/`, `/thank-you/` and `/campaigns/`.

## Cloudflare Pages deployment (rankingfy.pages.dev)

- `wrangler.toml` sets `pages_build_output_dir = "./dist/client"`. Pages Git builds read it, so the site is served from the root. (The first deploy published `dist/`, which is why pages only existed under `/client/`.)
- Dashboard build command: `npm run build`. Node is pinned by `.node-version` (22.23.5).
- `functions/api/lead/index.ts` is a Pages Function serving `POST /api/lead/`, sharing `src/lib/lead-core.ts` with the Node endpoint.
- Lead destination on Cloudflare: `LEAD_WEBHOOK_URL`/`LEAD_WEBHOOK_TOKEN` env vars (production), or a KV namespace bound as `LEADS` (previews). **With neither, forms return 503 "not configured" and show the retry message.**
- Local test of the Cloudflare shape: `npm run build && npx wrangler pages dev dist/client --kv LEADS`. Verified 2026-12-05: pages at root, 404 for unknown paths, lead stored, duplicate dedupe, 422 validation. Browser tests: navigation 9/9; form UI tests passed except one assertion that reads the Node-only local file.
- Optional build env vars in the dashboard: `SITE_URL` (canonicals; defaults to rankingfy.example) and `PUBLIC_SITE_ENV=production` only for the real launch.

## Owner inputs required before production

1. **Production domain** → set `SITE_URL`, then build with `PUBLIC_SITE_ENV=production`.
2. **Company facts:** legal entity name and number, registered address, contact email/phone. No address or office is published; London is described only as a service area.
3. **Approve operating-model statements** on About, Approach, Pricing, London and FAQ: named lead per client, monthly report and review call, quarterly review, remote delivery, typical stage timings, the "free initial review" offer and "a person reviews every request".
4. **Lead delivery:** CRM or webhook URL and token (`LEAD_WEBHOOK_URL`, `LEAD_WEBHOOK_TOKEN`), recipient, retention. Real receipt was **not** tested: no credentials were supplied.
5. **Bot protection:** decide whether to add a CAPTCHA or Turnstile-type service on top of the honeypot, timing and rate limit. The in-memory rate limit and dedupe reset on restart; use a shared store if running several instances.
6. **Analytics vendor** and consent copy (cookie notice draft), Search Console and Bing Webmaster Tools verification on the final domain.
7. **Legal drafts:** privacy, cookies and terms (currently draft-gated). The forms link to no privacy notice until these exist, and the site **should not launch without a privacy notice**.
8. **AI crawler policy:** which training-only crawlers to allow or block (placeholder comment in `src/pages/robots.txt.ts`).
9. **Proof:** approved case studies (client approval, baseline, dates, work, outcome) and any reviews. None are published or invented. The site does not feature team members or bios (owner decision, 2026-12-22).
10. **Pricing:** approved fees, or confirmation that scope-first wording stays.
11. **Newsletter:** confirm monthly frequency and the email platform.
12. **Platform claims:** confirm delivery scope per platform page (Shopify, WooCommerce, WordPress, Wix, Magento, BigCommerce) and for Google Ads and e-commerce PPC.
13. **Google Business Profile:** only if eligibility and real in-person customer contact are verified.
14. **Campaigns:** budgets, targeting, ads and outreach recipients need separate approval. No spend or messages were sent.

## Unfinished or unverified

- Lighthouse and field Core Web Vitals (see above).
- Actual CRM/email receipt and the staging integration.
- Screen-reader walkthrough (VoiceOver/NVDA) beyond automated name and role checks.
- Homepage walkthrough video (placeholder until recorded).
- Hosting and deployment target; the build runs anywhere Node 22 runs.

## Keyword research mapped and SEO/AEO/GEO pass (2026-12-22)

- Owner keyword exports saved in `docs/seo/keywords/`; every launch page has one target keyword in `docs/seo/KEYWORD-MAP.tsv`, applied to `docs/seo/PAGE-TRACKER.tsv` by `npm run seo:keywords`.
- **New pages (17):** 12 UK city pages (`/locations/<city>/`: Manchester, Birmingham, Leeds, Bristol, Nottingham, Newcastle, Liverpool, Sheffield, Edinburgh, Glasgow, Oxford, Cambridge), each with its own market, search behaviour, worked example and FAQs and a plain "no office in this city" statement; industries Automotive, Financial services and Hospitality; service Small business SEO; guide "How to choose the best SEO agency in the UK".
- **Site-wide:** keyword-led titles (≤60 characters including the suffix) and meta descriptions (120–160) on all pages; "Short answer" boxes; FAQ sections with FAQPage markup on services, industries, platforms, guides, cities, hubs and company pages; verified source lists with a visible review date and "Rankingfy editorial team" on service, industry, platform, location and AI search pages; contextual links between services, sectors, platforms and cities. All cited source URLs were checked to return 200 on 2026-12-22.
- **Navigation:** Locations menu lists the 12 cities; Industries menu adds the three sectors; footer links Manchester and Birmingham; the homepage links every city.
- **Status:** SEO Done 88/88; AEO Done 83, N/A 5 (form pages and listing hubs); GEO Done 70, N/A 18 (hubs, company, form and tool pages). Checks after the change: astro check 0 errors, verify-build passed (95 pages, 8,093 internal links), Playwright 31/31, a11y and overflow scans clean on 95 routes.
- **Still needed to rank:** production deployment on the real domain (separate approval), Search Console and Bing verification, a verified Business Profile for "near me" and Maps queries, and approved case studies.

## City pages: service-area map and on-page audit form (2026-12-22)

- Each of the 12 `/locations/<city>/` pages now has an "Area we cover" section with a schematic map (`src/components/graphics/ServiceAreaMap.astro`, inline SVG, with no Google embed, third-party requests or cookies). Town positions come from `src/data/city-areas.ts`, and the build fails if a city has no entry there. The city is marked as the "city centre (not an office)" and never with a pin, because Rankingfy has no office in these cities. Swap in a real map only for a city where a verified office and Business Profile exist.
- The closing CTA band is replaced by the audit form on the page (`#audit-form`). The goal defaults to local and the market to a UK region. Leads are recorded with source `city:<id>`. The hero and map buttons scroll to the form. Live delivery still needs the LEADS KV or webhook.
- Tested: astro check 0 errors; verify-build passed; Playwright 32/32, including a new Manchester map and form submission test; a11y and overflow scans clean on 95 routes; seo:keywords unchanged (SEO 88, AEO 83, GEO 70).

## Two-column heroes on every page (2026-12-22)

- Every page hero now has the content on the left and an illustration on the right. On phones the illustration is hidden and the content stacks, as with the shared PageHero.
- Pages on PageHero already had this layout. The seven custom heroes now use `src/components/graphics/HeroScene.astro`, which draws a topic-specific SVG for each: `local` (London and the 12 cities: a searcher's view of Maps results, not an office), `geo`, `roi`, `checklist`, `audit`, `received` (thank-you) and `notfound` (404).
- Form pages (contact, SEO audit request, newsletter, campaign landing pages) keep the form in the right column, because the form is the page's main action.
- Tested: astro check 0 errors; verify-build passed; Playwright 32/32; a11y and overflow scans clean on 95 routes × 3 widths.

## Instant website snapshot on /seo-audit/ (2026-12-22)

- A visitor who submits their website from any audit launcher (or types it on /seo-audit/) gets an automated snapshot before the request form. It shows:
  - desktop and mobile screenshots
  - Google PageSpeed scores (Performance, SEO, Accessibility, Best practices) for mobile and desktop
  - Core Web Vitals from the Chrome UX Report, where Google has data
  - lab speed metrics, page weight and the biggest speed opportunities
  - 20 on-page, technical and social checks
  - a search result preview and a share preview
  - the marketing and analytics tags found (GA4, GTM, Google Ads, Meta, TikTok, LinkedIn, Microsoft UET, Pinterest, Snap, X, Reddit, Hotjar, Clarity, HubSpot, Klaviyo and others), with IDs and whether a cookie consent tool was detected
  - the CMS or platform
- The request form follows underneath. If the visitor sends it, a short summary (URL, scores, failing check IDs, tag IDs) is stored with the lead as `snapshot`. Nothing is stored otherwise.
- Code:
  - `src/lib/snapshot-core.ts` (shared)
  - `src/pages/api/snapshot.ts` (Node; adds a DNS check against private addresses)
  - `functions/api/snapshot/index.ts` (Cloudflare)
  - `src/components/audit/SiteSnapshot.astro` (page UI)
- Safety:
  - only public http(s) hosts on default ports are checked; IP literals and internal names are refused, and every redirect is re-checked
  - fetches are time- and size-limited, and only derived facts are returned, never the fetched HTML
  - page text is rendered with textContent, and there are no live iframes of visitor sites
  - per-IP rate limit (`SNAPSHOT_RATE_MAX`) and a 15-minute cache
- **Owner input needed:** a free Google PageSpeed Insights API key, set as `PAGESPEED_API_KEY` (encrypted variable in Cloudflare Pages; `.env` locally). Without it, Google's shared keyless quota is usually exhausted, as it was during testing. The speed panel then says the speed test is busy, and the preview falls back to a text note. The on-page, technical and tag checks work without a key.
- Tests: `tests/snapshot.spec.ts` uses fixtures in `tests/fixtures/snapshot/`, served when `SNAPSHOT_FIXTURES=true` (set by the Playwright web server). On this machine, port 4322 is used by another project, so the suite was run with `PW_BASE_URL=http://localhost:4323` against a fixture-mode server: 36/36 passed. astro check 0 errors; verify-build passed; a11y clean on 95 routes plus the open report; overflow clean on 95 routes × 3 widths. A real-site check of rankingfy.pages.dev returned correct findings (preview noindex and robots block-all, as configured).
- Also removed 17 test screenshots that had been committed to the repository root by mistake, and added a `.gitignore` rule for them.

### Snapshot page order (2026-12-22, revised)

- /seo-audit/ now opens with the request form section: content on the left, form on the right, H1 "Request an SEO audit". The snapshot results follow underneath. The separate snapshot hero and its own input were removed.
- The snapshot starts straight away when a website is handed over (?website=). Without one, it starts once the visitor enters a usable website in the form's Website field, when they leave the field or press "Continue to contact details", before they submit. A status note under the intro links down to the results. The same address is never re-checked twice in a row.
- Tested: Playwright 36/36 (fixture server on :4323), including a new test for the no-hand-off case; verify-build passed; a11y clean on 95 routes plus the open report; overflow clean on 95 routes × 3 widths.

### Snapshot report redesign (2026-12-22)

- The results are now laid out as one report:
  1. a dark report cover with the site, check date, platform, Mobile/Desktop toggle, the four Lighthouse score rings, a "checks passed" panel and real-user Core Web Vitals
  2. the website preview beside a "What to fix first" priorities list (issues first, then items to improve, plus mobile speed and consent where relevant)
  3. a tabbed details card (On-page SEO, Technical, Speed, Tracking tags, Search & social), each tab with a pass count
  4. a closing "What the full audit adds" card
- The tabs follow the WAI-ARIA pattern: arrow keys and Home/End move between tabs.
- Tested: Playwright 36/36; a11y clean on 95 routes plus the open report; overflow clean on 95 routes × 3 widths and on the open report at 360–1440 px; verify-build passed.

## Premium hero illustrations (design/premium-svg)

- New `src/components/graphics/PremiumScene.astro`: dark glass "app window" scenes with layered interface cards, glows and gentle motion (motion is off when reduced motion is set). Eight compositions: search, technical, ai, commerce, growth, links, local, content. All labels are generic and illustrative, with no figures, names, ratings or platform logos.
- `HeroArt` picks the scene from the page path. It now covers service, industry, platform, AI search, hub, topic and insight heroes. Topic and insight pages now use `HeroArt` in place of the plain cover art.
- Card illustrations (services and other hub cards, resource rails, topics index) use the new light `CardArt`: a pastel canvas with one white interface card that matches the linked page type, plus a floating detail. Accent colours vary by link. The owner preferred light cards to the dark version. `CoverArt` stays light for the menu and section art.
- `src/lib/scene.ts` chooses the page type from the path for both heroes and cards. Hreflang uses the links scene.
- `HeroScene` (cities, London, GEO, tools, sample audit, 404, thank-you) uses the same premium gradient frame.
- Checks: astro check 0 errors; build complete; verify:routes passed (95 pages); scan:overflow clean (95 routes × 3 widths); scan:a11y no issues; Playwright 36/36. One form test needed a longer timeout because the machine's load average was about 390 at the time.
- Light theme throughout (owner request): the hero scenes (`PremiumScene`) are now light, with a pastel canvas, white panels and dark text. The crawl pipeline, local search journey, citation monitor, the answer-diagram source row and the video poster also moved from deep blue to light panels. Dark page sections and the dark service tile on the homepage are layout, not illustrations, and are unchanged. a11y scan clean; Playwright 36/36.
- Card illustrations are now unique per page: CardArt maps each service, AI page, topic, insight, tool, industry and platform to its own composition, and city cards vary their map style and floating detail by slug. Cards under a page badge (CardLinks `meta`, ResourceRail) shrink the art slightly so the badge never covers it. All labels are generic and illustrative.
- Card illustrations now render as realistic windows: browser chrome with an address bar, real interface copy in place of placeholder bars, product shapes and two-layer shadows. Sample domains are yourcompany/yourstore placeholders or `example-*` names; prices, times and dates are illustrative.

## SEO services hub moved to /seo-services/ and keyword exports mapped (2026-12-23, branch seo/seo-service-hub)

- The services hub moved from `/services/` to `/seo-services/` (owner request). `public/_redirects` sends `/services/` and `/services` to `/seo-services/` with a 301 on Cloudflare Pages. The local node preview ignores `_redirects`, so check the redirect on the deployed preview. Child service pages stay at `/services/{slug}/`. The nav, footer, breadcrumbs, 404 and "All services" links point to the new path, and the Search Services menu stays highlighted on `/services/*` pages.
- The hub was rewritten for "seo services" (22,200) and its variants: professional, UK, search engine optimisation, managed, monthly, management, company. It now covers what's included (anchor links to each service), the full catalogue, a "Which SEO service do I need?" table, the managed monthly process, cost factors, industry, platform and city links with keyword anchors, six FAQs, sources, and a review date with the editorial byline.
- New service `/services/on-page-seo/` covers the on-page and off-page cluster (about 4,400 searches) and links to link building for off-page work.
- New guides: `/insights/what-are-seo-services/` and `/insights/seo-services-cost/`. The cost guide publishes no fee figures, matching `/pricing/`.
- Retargeted titles and meta to the higher-volume "… services" variants on these pages: services (local, e-commerce, technical, audit, international, enterprise, small business, content, link building, white label, organic SEO), industries (B2B, financial, healthcare and dental, legal, hospitality, trades), all platforms, all 12 cities and `/ai-search/`. See `docs/seo/KEYWORD-MAP.tsv`.
- The homepage service count is computed from the collection, so it updates when a service is added.
- Owner decisions: web design plus SEO terms, county pages, and a Business Profile for "near me". Also whether the slug should be `/seo-services/` (plural), which matches the head term exactly.
- Owner feedback (2026-12-23): the hub targets the general service, not a location. H1: "Professional SEO services for local businesses & big firms". The UK variants ("professional seo services in uk", "uk seo services", "seo services in uk", about 4,800 searches a month) moved to `/locations/uk/`, which is retitled "SEO services UK" with H1 "UK SEO services, …". City intent stays on the city pages.
- Owner decisions (2026-12-23): the slug is plural, `/seo-services/` (`/services/` and `/seo-service/` both 301 there). Google title "Professional SEO services that grow your revenue"; H1 "Professional SEO services that turn search into sales". "Professional seo services" (2,900, KD12) beats "affordable seo services" (1,900, KD40), and "affordable" clashes with the no-published-prices, no-cheap-SEO position. The affordable terms go to `/services/small-business-seo/` (meta description and two FAQs).

## Content SEO keyword exports mapped (2026-12-23, branch seo/content-seo)

- `/services/content-seo/` keeps "seo content writing services" (1,600, KD10) as its target. Secondaries include SEO content services, SEO content agency, content marketing, copywriting, SEO-friendly writing and creation services. Four in-depth sections were added (what we write, content marketing, writer vs agency, audits and gap analysis), plus two FAQs. The page now has about 1,480 words.
- New optional `sections` field on services (heading, paragraphs and points with `[anchor](/path/)` links, and an optional `nav` label). Any service page can now take keyword-led sections without template changes. Links are rendered by `src/lib/inline-links.ts`, which allows only internal paths and https URLs.
- New guides: `/insights/seo-content-strategy/`, `/insights/how-to-write-seo-content/`, `/insights/seo-content-audit-checklist/` and `/insights/how-to-add-keywords-to-your-website/`. They link to each other, to content SEO, to on-page SEO and to the platform pages.
- Smaller mappings in KEYWORD-MAP.tsv: SEO management and Google SEO services (hub), SEO for businesses (`/services/seo/`), SEO packages (`/pricing/`), technology and IT companies (SaaS), global SEO (international), SEO support (consulting).
- Bug found and fixed: unquoted colons in `cities.yaml` meta descriptions (added in the previous push) broke YAML parsing. Astro only logged the error and kept stale cached data, so the live city pages still showed the old descriptions. The values are now quoted, and `npm run build` runs `scripts/check-data.mjs` first, which fails the build when a content data file doesn't parse. `yaml` is now a dev dependency.
- In-depth sections render through `src/components/sections/InDepthSections.astro`. Each has a numbered "In depth" label, a heading and a lead paragraph on the left (sticky on desktop). On the right are a card with the supporting copy, icon tiles for the points, and generated art (beside the tiles, or inside the card when a section has no points).
- Service pages accept an optional `reviewed` date (shown in the sources block). Set it when a page's content changes; pages without one use the sitewide `CONTENT_REVIEWED`.

## Launch preparation (2026-12-27)

- Added `/privacy/`, `/cookies/` and `/terms/` (launch routes), linked from the footer and every form. The text is a working draft: the owner should check it, ideally with a solicitor.
- Business registration details (legal name, company number, registered address, VAT) are not published (owner decision, 2026-12-27). `src/data/company.json` now holds only an optional public email, the name of the form delivery service and the retention period. Empty values are left out of the page; with no email, the legal pages point to the contact form. A production build stops only if `SITE_URL` is not a real domain.
- The owner confirmed the live search data and real captures can be used.
- Replaced the video placeholder with a finished 57-second walkthrough (`VideoPlayer.astro`, files in `public/video/`).
- Added a detailed walkthrough (2 minutes 9 seconds) to the sample audit page.
- Both videos have a British English voiceover (computer generated) and captions (`.vtt` files beside them).
- Added real, dated captures to the AI search, crawling and Core Web Vitals pages. Edit `src/data/live-captures.json` to replace them.
- Added a live search data chart to the homepage and SEO reporting page. Edit `src/data/live-search.json` to replace the figures.
- Shortened the consent banner and gave both choices equal weight.
- To launch: optionally add a contact email and the form service name to `company.json`, set `LEAD_WEBHOOK_URL` (secret), `PAGESPEED_API_KEY` (secret), `PUBLIC_SITE_ENV=production` and `SITE_URL`, redeploy, then send a real test enquiry.

## New logo (2026-12-27)

- The owner's "Rankingfy.com" logo replaces the earlier mark-plus-text logo in the header, mobile menu, campaign header, footer and Open Graph image. Favicons, the Apple touch icon and the 512px schema logo now use the crowned R from the same artwork.
- Source PNGs: `tools/brand/rankingfy-logo-source-light.png` and `-dark.png`. They were traced into vector layers (`tools/brand/logo-paths.json`), so the logo stays sharp at every size. Rebuild with `node tools/brand/build_logo.mjs`, then `npm run og-image`.
- The light version (ink wordmark, brand blue) is used on paper surfaces. The dark version (white wordmark, lighter blue #568AFF) is used on the footer and Open Graph card.
- The crowned R doubles as the first letter of "Rankingfy" (owner revision, same day). The header logo is 32px tall between 1280 and 1535px, so the full desktop menu and audit button still fit; 36px from 640px up elsewhere.
- `scripts/og-image.mjs` now embeds the site's own font files, so the card looks the same on any machine.

## Homepage "How a campaign runs" redesign (2026-12-29, branch design/process-tabs)

- `src/components/home/ProcessTabs.astro` replaces the scroll-driven `ProcessScroll` and `ProcessScene`, which are now removed. It's a five-stage timeline built as WAI-ARIA tabs: click, or use the arrow keys and Home/End. A gradient progress line ends at the active stage, and there are previous/next buttons. Each panel shows the stage, its timing, a description, "What you receive" and an illustrative preview window of the deliverable: project brief, findings list, 90-day roadmap, changes log and monthly report. Timings and outputs match `/approach/`. Previews carry the "Illustrative" tag and contain no client names or result figures. Without JavaScript all five panels show in order.
- Fixed (29 Dec): the walkthrough video now starts loading when a visitor hovers over, focuses or touches the poster, and the two video tests wait up to 20 seconds for playback. Playwright 40/40.
- Process section v2 (29 Dec): the timeline now joins one stage card, with a pointer under the active stage. Finished stages show ticks. A seven-second guided tour runs while the section is in view: it pauses on hover or focus, has a pause button, is off for reduced motion, and stops for good on any click or key press. Next/previous controls name the next stage. Previews have staggered entrances. The Measure preview uses a line chart, bars and a sampled-prompt grid, with no figures. a11y and overflow clean on 105 routes.

## Launch clean-up (29 Dec)

- Placeholder sweep of all 105 built pages: no visible placeholder, pending or dummy text remains. Third-party "example" domains in illustrations became descriptive labels ("Competitor agency", "Industry directory", "Trusted source", "Running retailer", "Outdoor retailer", "Developer documentation", "trade-press"). The white-label mock-up says "Agency brand" instead of "Your logo".
- `yourcompany.co.uk` is kept on purpose in illustrations and the snippet lab: it stands for the visitor's own website. The form fields keep their input hints ("yourcompany.co.uk", "Enter your website").
- robots.txt (production): removed the "owner decision pending" comment. All crawlers, including AI search crawlers, stay allowed, in line with the SEO, AEO and GEO goal.
- A test production build with `SITE_URL=https://rankingfy.com` passes verify-build (105 pages, 9,451 internal links, robots and sitemap). The domain must be confirmed before launch.
