# Decisions
Astro and TypeScript. British English. London primary, UK nationwide, global delivery. Production domain, offer scope and factual evidence need owner verification.

- 2026-12-05: Astro 7 static output with @astrojs/node standalone for the single on-demand route `/api/lead/` (trailingSlash: always, so the endpoint path ends in `/`).
- 2026-12-05: Tailwind 4 via @tailwindcss/vite. Use `font-display` (theme token) and `text-[length:var(--…)]`; `font-[var(--x)]` compiles to font-weight.
- 2026-12-05: Env switches: PUBLIC_SITE_ENV (preview|production), SITE_URL, ENABLE_DRAFTS, LEAD_WEBHOOK_URL/TOKEN, LEAD_RATE_MAX. Preview = noindex everywhere, robots Disallow all, no sitemap.
- 2026-12-05: Drafts never build unless ENABLE_DRAFTS=true; always noindex and excluded from sitemap.
- 2026-12-05: Case studies require approval, baseline, dates, work, outcome and published: true. None exist; proof is the illustrative sample audit.
- 2026-12-05: No analytics vendor loaded; dataLayer events only after consent, personal fields stripped. Click IDs stored only with consent.
- 2026-12-05: Brand mark is the "lens R" from tools/brand/build_logo.py → public/brand/ (added during the build session; adopted).
- 2026-12-05: Lottie not used; SVG/CSS covers every sequence.
- Tests use installed Google Chrome (`channel: 'chrome'`) and run against `node dist/server/entry.mjs` on port 4322 (Astro 7 `astro preview` runs as a singleton background daemon).
