# Implementation plans

## Milestone 1: local launch build (2026-12-05) · DONE
1. Toolchain, Git init, Astro + TS + Tailwind scaffold ✔
2. Design system, header/nav, footer, consent, early homepage screenshots ✔
3. Shared lead contract + endpoint + attribution ✔
4. Proving set: home, London, Technical SEO, AEO, GEO, campaign ✔
5. All templates: services, industries, platforms, insights, hubs, tools, company, results, campaigns, utility, gated drafts ✔
6. Verification: check, build, route verifier, Playwright, overflow, a11y, contrast, lab perf ✔
7. Handoff with screenshots and owner inputs ✔

## Blockers
- Remote `origin` = https://github.com/pythonhero1/Rankingfy.git (empty; target branch main). Push needs explicit approval. Git author identity not yet set for the first local commit.
- Production domain, company facts, legal drafts and lead destination (see handoff/README.md).

## Next actions
- Owner review of local preview → revisions.
- Add remote once URL supplied; ask explicit push approval.
- Fill owner inputs, then production build with PUBLIC_SITE_ENV=production.
