# Sitewide SVG review

Local preview on the design/sitewide-svg-refresh branch for pythonhero1/Rankingfy. The homepage review was extended to all templates. Brand files, content, metrics and production configuration are unchanged.

- Checked the homepage discovery tabs with Chrome at 375, 768 and 1440 CSS pixels. Used reduced motion at 375. The hero screenshots show all three modes.
- Built 95 pages and checked all non-draft paths in docs/ROUTES.tsv at the same three widths. No viewport overflow or unresolved SVG fill or stroke references. Metadata, links, robots and sitemap checks passed.
- Inspected London, technical SEO, SEO, topics, GEO and ROI calculator graphics. The screenshots crop to the SVG bounds, so adjacent floating labels can appear partially visible.
- Astro reported zero errors and zero warnings, with two unrelated unused-variable hints.
- All 36 Playwright tests passed with local fixtures. The hero switcher exceeded the initial 30-second timeout and passed in 14.5 seconds on an isolated rerun with a 90-second limit.

Review the branch before merging. Cloudflare Pages Git builds may run automatically. Production deployment remains subject to owner approval.
