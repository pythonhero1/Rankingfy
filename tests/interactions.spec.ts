import { test, expect } from '@playwright/test';

test.beforeEach(async ({ context }) => {
  await context.addInitScript(() => localStorage.setItem('rf_consent_v1', 'denied'));
});

test('audit launcher hands the website to step one and removes it from the URL', async ({ page }) => {
  await page.goto('/');
  await page.locator('#hero-site').fill('launch-test.co.uk');
  await page.locator('#hero-site').press('Enter');
  await page.waitForURL(/\/seo-audit\//);
  await expect(page.getByLabel('Website', { exact: true })).toHaveValue('launch-test.co.uk');
  expect(new URL(page.url()).searchParams.get('website')).toBeNull();
});

test('snippet lab updates the preview and checks as you type', async ({ page }) => {
  await page.goto('/');
  const lab = page.locator('[data-lab]');
  await expect(lab.locator('[data-lab-score]')).toHaveText('4/4');
  await page.getByLabel('Page title').fill('Totally unrelated heading about gardening tools and other things for sale online today');
  await expect(lab.locator('[data-lab-out="title"]')).toContainText('…');
  await expect(lab.locator('[data-check="kwTitle"]')).toHaveClass(/is-fail/);
  await expect(lab.locator('[data-lab-score]')).not.toHaveText('4/4');
  await lab.getByRole('button', { name: 'Reset example' }).click();
  await expect(lab.locator('[data-lab-score]')).toHaveText('4/4');
});

test('markets tabs switch panels with mouse and keyboard', async ({ page }) => {
  await page.goto('/');
  const tabs = page.getByRole('tablist', { name: 'Markets' });
  await tabs.getByRole('tab', { name: 'United Kingdom' }).click();
  await expect(page.getByRole('heading', { name: 'One plan, many locations' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Dense, competitive, local' })).toBeHidden();
  await page.keyboard.press('ArrowRight');
  await expect(tabs.getByRole('tab', { name: 'International' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('heading', { name: 'New markets, one at a time' })).toBeVisible();
});

test('legal pages are linked from the footer and forms', async ({ page }) => {
  await page.goto('/');
  for (const name of ['Privacy', 'Cookies', 'Terms']) await expect(page.locator('#site-footer').getByRole('link', { name, exact: true })).toBeVisible();
  await page.goto('/contact/');
  await expect(page.locator('#contact-form').getByRole('link', { name: 'privacy notice' })).toHaveAttribute('href', '/privacy/');
});

test('homepage walkthrough video plays in a dialog, then restores focus', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('Video placeholder')).toHaveCount(0);
  const open = page.getByRole('button', { name: /Play: Walkthrough/ });
  await open.click();
  const dialog = page.getByRole('dialog', { name: /Walkthrough/ });
  await expect(dialog).toBeVisible();
  await expect.poll(() => dialog.locator('video').evaluate((v: HTMLVideoElement) => v.currentTime), { timeout: 20_000 }).toBeGreaterThan(0);
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(open).toBeFocused();
});

test('audit example offers a PDF and Word template, and names its data source', async ({ page, request }) => {
  await page.goto('/results/sample-seo-audit/');
  for (const f of ['/downloads/seo-audit-example.pdf', '/downloads/seo-audit-report-template.docx']) {
    await expect(page.locator(`a[href="${f}"]`).first()).toBeVisible();
    expect((await request.get(f)).status()).toBe(200);
  }
  await expect(page.getByText('This is not a client project.')).toBeVisible();
  await expect(page.locator('#find-h ~ ol > li')).toHaveCount(7);
});

test('audit example page has the full walkthrough video', async ({ page }) => {
  await page.goto('/results/sample-seo-audit/');
  await page.getByRole('button', { name: /Play: The online shop audit/ }).click();
  const video = page.getByRole('dialog', { name: /The online shop audit/ }).locator('video');
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime), { timeout: 20_000 }).toBeGreaterThan(0);
  expect(await video.evaluate((v: HTMLVideoElement) => v.muted)).toBe(false);
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => { v.textTracks[0].mode = 'hidden'; return v.textTracks[0].cues?.length ?? 0; })).toBeGreaterThan(5);
});

test('real captures load with a source on the matching pages', async ({ page }) => {
  for (const url of ['/ai-search/', '/topics/crawl-and-index/', '/topics/core-web-vitals/']) {
    await page.goto(url);
    const img = page.locator('.shot img').first();
    await img.scrollIntoViewIfNeeded();
    await expect.poll(() => img.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(0);
    await expect(page.locator('figcaption', { hasText: 'Source: Google' })).toBeVisible();
  }
});

test('live search data appears on the homepage and SEO reporting page', async ({ page }) => {
  for (const url of ['/', '/services/seo-reporting/']) {
    await page.goto(url);
    await expect(page.getByRole('img', { name: /Bar chart of daily Google impressions/ })).toBeVisible();
  }
});

test('Lottie animations load and replace their static frames', async ({ page }) => {
  await page.goto('/');
  const tile = page.locator('[data-lottie="/lottie/audit-scan.json"]').first();
  await tile.scrollIntoViewIfNeeded();
  await expect(tile).toHaveClass(/is-ready/, { timeout: 10000 });
  await expect(tile.locator('.lottie-stage svg')).toHaveCount(1);
});

test('reduced motion keeps static Lottie frames and reveals all content', async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  await page.goto('/');
  const tile = page.locator('[data-lottie="/lottie/audit-scan.json"]').first();
  await tile.scrollIntoViewIfNeeded();
  await page.waitForTimeout(800);
  await expect(tile).not.toHaveClass(/is-ready/);
  await expect(tile.locator('.lottie-fallback svg')).toBeVisible();
  const hidden = await page.locator('[data-reveal]:not(.is-in)').count();
  expect(hidden).toBe(0);
  await ctx.close();
});

test('article table of contents tracks the section in view and wraps tables', async ({ page }) => {
  await page.goto('/insights/seo-vs-aeo-vs-geo/');
  const toc = page.getByRole('navigation', { name: 'On this page', exact: true });
  await expect(toc.locator('a[aria-current="location"]')).toHaveText(/Definitions/);
  await toc.getByRole('link', { name: /How they compare/ }).click();
  await expect(page).toHaveURL(/#how-they-compare$/);
  await expect(toc.locator('a[aria-current="location"]')).toHaveText(/How they compare/);
  await expect(page.locator('.prose-r .table-wrap[role="region"] > table')).toHaveCount(1);
});

test('article table of contents collapses into a sticky bar on mobile @mobile', async ({ page }) => {
  await page.goto('/insights/seo-vs-aeo-vs-geo/');
  const bar = page.locator('[data-toc-mobile]');
  await bar.locator('summary').click();
  await bar.getByRole('link', { name: /Where they differ/ }).click();
  await expect(bar).not.toHaveAttribute('open', '');
  await expect(bar.locator('[data-toc-current]')).toHaveText('Where they differ');
  await expect(bar).toBeInViewport();
});

test('section bar highlights the section in view on long pages', async ({ page }) => {
  await page.goto('/results/sample-seo-audit/');
  const nav = page.getByRole('navigation', { name: 'Sections on this page' });
  await nav.getByRole('link', { name: /Findings/ }).click();
  await expect(nav.locator('a[aria-current="location"]')).toHaveText(/Findings/);
});

test('every capability in the marquee links to a live page, and topics are cited elsewhere', async ({ page, request }) => {
  await page.goto('/');
  const links = page.locator('[data-marquee] .m-copy:not(.is-dupe) a');
  await expect(links).toHaveCount(16);
  const hrefs = await links.evaluateAll((as) => as.map((a) => a.getAttribute('href')!));
  for (const href of hrefs) expect((await request.get(href)).status(), href).toBe(200);
  await expect(page.locator('[data-marquee] .is-dupe a[tabindex="-1"]')).toHaveCount(16);
  const hreflang = page.locator('[data-marquee] .m-copy:not(.is-dupe)').getByRole('link', { name: 'Hreflang', exact: true });
  await page.keyboard.press('Tab'); // switch Chromium into keyboard modality so :focus-visible applies
  await hreflang.focus();
  await expect(hreflang).toBeInViewport();
  await hreflang.press('Enter');
  await expect(page).toHaveURL(/\/topics\/hreflang\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hreflang');
  await page.goto('/services/international-seo/');
  await expect(page.getByRole('region', { name: /SEO topics in/ }).getByRole('link', { name: /Hreflang/ })).toBeVisible();
});

test('marquee lays out statically for keyboard users', async ({ page }) => {
  await page.goto('/');
  const wrap = page.locator('[data-marquee]');
  await expect(wrap.getByRole('button')).toHaveCount(0);
  await page.keyboard.press('Tab');
  await wrap.locator('.m-copy:not(.is-dupe) a').first().focus();
  await expect(wrap.locator('.marquee-row').first()).toHaveCSS('animation-name', 'none');
  await expect(wrap.locator('.m-copy:not(.is-dupe) a').first()).toBeInViewport();
});
