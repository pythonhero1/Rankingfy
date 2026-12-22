import { test, expect } from '@playwright/test';
import { readFileSync, existsSync } from 'node:fs';

// The test server runs with SNAPSHOT_FIXTURES=true: *.snapshot-fixture.dev and its PageSpeed results
// are served from tests/fixtures/snapshot, so these tests never touch the internet.
const leads = () => (existsSync('.data/leads.jsonl') ? readFileSync('.data/leads.jsonl', 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []);

test.beforeEach(async ({ context }) => {
  await context.addInitScript(() => localStorage.setItem('rf_consent_v1', 'granted'));
});

test('snapshot API refuses internal and malformed targets', async ({ request }) => {
  for (const url of ['localhost', '127.0.0.1', 'http://10.0.0.1/', 'intranet.local', 'example.com:8080', 'ftp://example.com', '']) {
    const res = await request.get(`/api/snapshot/?part=page&url=${encodeURIComponent(url)}`);
    expect(res.status(), url).toBe(400);
    expect((await res.json()).ok).toBe(false);
  }
});

test('snapshot API reports on-page, technical and tag findings', async ({ request }) => {
  const res = await request.get('/api/snapshot/?part=page&url=bare.snapshot-fixture.dev');
  const { ok, data } = await res.json();
  expect(ok).toBe(true);
  const status = (id: string) => data.checks.find((c: { id: string }) => c.id === id)?.status;
  expect(status('indexable')).toBe('fail');
  expect(status('viewport')).toBe('fail');
  expect(status('robots')).toBe('warn');
  expect(status('alt')).toBe('warn');
  expect(data.tags.map((t: { id: string }) => t.id)).toContain('tiktok');
  expect(data.consentTool).toBeNull();
  expect(JSON.stringify(data)).not.toContain('<body');
});

test('audit page runs a handed-over snapshot and sends its summary with the request', async ({ page }) => {
  await page.goto('/seo-audit/?website=good.snapshot-fixture.dev');
  const report = page.locator('[data-snap-report]');
  await expect(report).toBeVisible();
  await expect(page).toHaveURL(/\/seo-audit\/$/); // website removed from the address bar
  await expect(page.locator('h1')).toHaveText('Request an SEO audit');
  await expect(page.locator('[data-snap-status]')).toContainText('good.snapshot-fixture.dev');
  await expect(report.getByRole('heading', { name: 'good.snapshot-fixture.dev' })).toBeVisible();
  await expect(report.locator('[data-snap-chips]')).toContainText('Built with Shopify');
  await expect(report.locator('[data-score="performance"] text')).toHaveText('62');
  await report.getByRole('button', { name: 'Desktop' }).click();
  await expect(report.locator('[data-score="performance"] text')).toHaveText('89');
  await expect(report.getByRole('img', { name: /Desktop screenshot/ })).toBeVisible();
  await expect(report.getByRole('img', { name: /Mobile screenshot/ })).toBeAttached();
  await expect(report.locator('[data-tags]')).toContainText('Google Analytics 4');
  await expect(report.locator('[data-tags]')).toContainText('Meta Pixel');
  await expect(report.locator('[data-tags]')).toContainText('Hotjar'); // only seen in the speed test's network log
  await expect(report.locator('[data-snap-consent]')).toContainText('Google consent mode');
  await expect(report.locator('[data-serp-title]')).toHaveText(/Fixture Bakery/);
  await expect(report.locator('[data-tally]')).toContainText('passed');

  const form = page.locator('#audit-form');
  await expect(form.getByLabel('Website')).toHaveValue('good.snapshot-fixture.dev');
  await form.getByLabel('Main goal').selectOption('sales');
  await form.getByRole('button', { name: /Continue to contact details/ }).click();
  const email = `qa+snap${Date.now()}@example.com`;
  await form.getByLabel('Your name').fill('Test Person');
  await form.getByLabel('Work email').fill(email);
  await form.getByLabel('Main market').selectOption('uk-wide');
  await form.getByLabel(/Rankingfy may contact me/).check();
  await page.waitForTimeout(1600);
  await form.getByRole('button', { name: 'Submit audit request' }).click();
  await page.waitForURL(/thank-you/);
  const rec = leads().find((l) => l.fields.email === email);
  expect(rec.snapshot.url).toBe('https://good.snapshot-fixture.dev/');
  expect(rec.snapshot.mobile.performance).toBe(62);
  expect(rec.snapshot.tags).toContain('ga4');
});

test('without a handed-over website, the snapshot starts once the visitor enters one in the form', async ({ page }) => {
  await page.goto('/seo-audit/');
  const form = page.locator('#audit-form');
  await expect(page.locator('[data-snap-report]')).toBeHidden();
  await expect(page.locator('[data-snap-status]')).toBeHidden();
  await form.getByLabel('Website', { exact: true }).fill('not a website');
  await form.getByLabel('Website', { exact: true }).press('Tab');
  await expect(page.locator('[data-snap-report]')).toBeHidden();
  await form.getByLabel('Website', { exact: true }).fill('bare.snapshot-fixture.dev');
  await form.getByLabel('Main goal').focus(); // leaving the field starts the check, before any submit
  await expect(page.locator('[data-snap-report]')).toBeVisible();
  await expect(page.locator('[data-snap-status]')).toContainText('bare.snapshot-fixture.dev');
  await expect(page.locator('[data-checks="technical"]')).toContainText('Mobile viewport');
  await expect(page.locator('[data-snap-consent]')).toContainText('didn’t detect a known cookie consent tool');
  await expect(page.locator('[data-snap-status]')).toContainText('is ready');
  await expect(page).toHaveURL(/\/seo-audit\/$/);
});
