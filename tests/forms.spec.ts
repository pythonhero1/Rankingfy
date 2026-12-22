import { test, expect, type Page } from '@playwright/test';
import { readFileSync, existsSync } from 'node:fs';

const FIXTURE = '.data/leads.jsonl';
const leads = () => (existsSync(FIXTURE) ? readFileSync(FIXTURE, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []);

async function fillStep1(page: Page, website = 'example-shop.co.uk') {
  await page.getByLabel('Website', { exact: true }).fill(website);
  await page.getByLabel('Main goal').selectOption('sales');
}
async function fillStep2(page: Page, email: string) {
  await page.getByLabel('Your name').fill('Test Person');
  await page.getByLabel('Work email').fill(email);
  await page.getByLabel('Main market').selectOption('london');
  await page.getByLabel(/Rankingfy may contact me/).check();
}
const uniq = () => `qa+${Date.now()}${Math.floor(Math.random() * 1e4)}@example.com`;

test.beforeEach(async ({ context }) => {
  await context.addInitScript(() => localStorage.setItem('rf_consent_v1', 'granted'));
});

test('audit funnel: step validation, step 2, success, server record with attribution', async ({ page }) => {
  await page.goto('/seo-audit/?utm_source=google&utm_medium=cpc&utm_campaign=london-audit&gclid=TESTCLICK123');
  const form = page.locator('#audit-form');
  await expect(form.getByText('Step 1 of 2')).toBeVisible();
  await expect(page.getByLabel('Work email')).toBeHidden();

  // Field errors on step 1
  await page.getByRole('button', { name: /Continue to contact details/ }).click();
  await expect(form.locator('[data-error-for="website"]')).toHaveText(/Enter your website address/);
  await expect(page.getByLabel('Website', { exact: true })).toHaveAttribute('aria-invalid', 'true');
  await expect(page.getByLabel('Website', { exact: true })).toBeFocused();
  await page.getByLabel('Website', { exact: true }).fill('not a site');
  await page.getByRole('button', { name: /Continue to contact details/ }).click();
  await expect(form.locator('[data-error-for="website"]')).toHaveText(/doesn’t look like a website/);

  await fillStep1(page);
  await page.getByRole('button', { name: /Continue to contact details/ }).click();
  await expect(form.getByText('Step 2 of 2')).toBeVisible();
  await expect(page.getByLabel('Work email')).toBeVisible();

  // Back keeps answers
  await page.getByRole('button', { name: /Back/ }).click();
  await expect(page.getByLabel('Website', { exact: true })).toHaveValue('example-shop.co.uk');
  await page.getByRole('button', { name: /Continue to contact details/ }).click();

  // Step 2 errors
  await page.getByRole('button', { name: 'Submit audit request' }).click();
  await expect(form.locator('[data-error-summary]')).toBeVisible();
  await expect(form.locator('[data-error-for="email"]')).toHaveText(/Enter your email/);

  const email = uniq();
  await fillStep2(page, email);
  await page.waitForTimeout(1600); // minimum fill time used by bot protection
  await page.getByRole('button', { name: 'Submit audit request' }).click();
  await page.waitForURL(/\/thank-you\/\?type=audit&ref=/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/received your request/);

  const rec = leads().find((l) => l.fields.email === email);
  expect(rec).toBeTruthy();
  expect(rec.stage).toBe('received');
  expect(rec.source).toBe('seo-audit-page');
  expect(rec.fields.website).toBe('https://example-shop.co.uk');
  expect(rec.attribution.first.params).toMatchObject({ utm_source: 'google', utm_campaign: 'london-audit', gclid: 'TESTCLICK123' });

  // Analytics: conversion fired once with lead id and no personal data
  const dl = await page.evaluate(() => window.dataLayer ?? []);
  const conv = dl.filter((e: Record<string, unknown>) => e.event === 'lead_submitted');
  expect(conv).toHaveLength(1);
  expect(conv[0].lead_id).toBe(rec.leadId);
  expect(JSON.stringify(dl)).not.toContain(email);
  expect(JSON.stringify(dl)).not.toContain('example-shop');
  expect(JSON.stringify(dl)).not.toContain('Test Person');

  // Reload must not fire a duplicate conversion
  await page.reload();
  const dl2 = await page.evaluate(() => window.dataLayer ?? []);
  expect(dl2.filter((e: Record<string, unknown>) => e.event === 'lead_submitted')).toHaveLength(0);
});

test('campaign attribution persists across pages and records campaign source', async ({ page }) => {
  await page.goto('/campaigns/ecommerce-seo-audit/?utm_source=outreach&utm_medium=email&utm_campaign=ecom-q1');
  await page.goto('/campaigns/ecommerce-seo-audit/'); // second view without params keeps first touch
  await fillStep1(page);
  await page.getByRole('button', { name: /Continue to contact details/ }).click();
  const email = uniq();
  await fillStep2(page, email);
  await page.waitForTimeout(1600);
  await page.getByRole('button', { name: 'Request my store diagnostic' }).click();
  await page.waitForURL(/thank-you/);
  const rec = leads().find((l) => l.fields.email === email);
  expect(rec.source).toBe('campaign:ecommerce-seo-audit');
  expect(rec.attribution.first.params.utm_campaign).toBe('ecom-q1');
  expect(rec.fields.goal).toBe('sales');
});

test('denied consent: click IDs are not stored and no analytics events', async ({ browser }) => {
  const ctx = await browser.newContext();
  await ctx.addInitScript(() => localStorage.setItem('rf_consent_v1', 'denied'));
  const page = await ctx.newPage();
  await page.goto('/?utm_source=linkedin&li_fat_id=SECRETCLICK');
  const attr = await page.evaluate(() => sessionStorage.getItem('rf_attr') || '');
  expect(attr).toContain('linkedin');
  expect(attr).not.toContain('SECRETCLICK');
  const persisted = await page.evaluate(() => localStorage.getItem('rf_attr_persist'));
  expect(persisted).toBeNull();
  await page.goto('/seo-audit/');
  await page.getByLabel('Website', { exact: true }).focus();
  expect(await page.evaluate(() => (window.dataLayer ?? []).length)).toBe(0);
  await ctx.close();
});

test('consent banner: appears when unset, choice hides it and can be reopened', async ({ browser }) => {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await page.goto('/');
  const banner = page.getByRole('region', { name: 'Measurement choices' });
  await expect(banner).toBeVisible();
  await banner.getByRole('button', { name: 'Essential only' }).click();
  await expect(banner).toBeHidden();
  await page.reload();
  await expect(banner).toBeHidden();
  await page.getByRole('button', { name: 'Cookie choices' }).click();
  await expect(banner).toBeVisible();
  await ctx.close();
});

test('server failure shows retry; retry succeeds with the same lead id (no duplicate)', async ({ page }) => {
  let calls = 0;
  const ids: string[] = [];
  await page.route('**/api/lead/', async (route) => {
    calls++;
    ids.push(JSON.parse(route.request().postData() || '{}').leadId);
    if (calls === 1) return route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ ok: false, error: 'delivery_failed', retryable: true }) });
    return route.continue();
  });
  await page.goto('/seo-audit/');
  await fillStep1(page);
  await page.getByRole('button', { name: /Continue to contact details/ }).click();
  const email = uniq();
  await fillStep2(page, email);
  await page.waitForTimeout(1600);
  await page.getByRole('button', { name: 'Submit audit request' }).click();
  await expect(page.getByText('We couldn’t send your request.')).toBeVisible();
  const retry = page.getByRole('button', { name: 'Try again' });
  await expect(retry).toBeEnabled();
  await expect(page.getByLabel('Work email')).toHaveValue(email); // answers kept
  await retry.click();
  await page.waitForURL(/thank-you/);
  expect(calls).toBe(2);
  expect(ids[0]).toBe(ids[1]);
  expect(leads().filter((l) => l.fields.email === email)).toHaveLength(1);
});

test('pending state blocks duplicate submits (double click sends one request)', async ({ page }) => {
  let calls = 0;
  await page.route('**/api/lead/', async (route) => { calls++; await new Promise((r) => setTimeout(r, 800)); return route.continue(); });
  await page.goto('/contact/');
  await page.getByLabel('Your name').fill('Test Person');
  await page.getByLabel('Email').fill(uniq());
  await page.getByLabel('How can we help?').fill('Testing the pending state of the form.');
  await page.getByLabel(/may reply to me/).check();
  await page.waitForTimeout(1600);
  const btn = page.getByRole('button', { name: 'Send enquiry' });
  await btn.dblclick();
  await expect(page.getByRole('button', { name: 'Sending…' })).toBeDisabled();
  await page.waitForURL(/thank-you\/\?type=contact/);
  expect(calls).toBe(1);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/message is with us/);
});

test('real fixture server failure path returns 503 and keeps the form usable', async ({ page }) => {
  await page.goto('/seo-audit/');
  await fillStep1(page, 'shop.fail.fixture.test');
  await page.getByRole('button', { name: /Continue to contact details/ }).click();
  await fillStep2(page, uniq());
  await page.waitForTimeout(1600);
  const [res] = await Promise.all([
    page.waitForResponse('**/api/lead/'),
    page.getByRole('button', { name: 'Submit audit request' }).click(),
  ]);
  expect(res.status()).toBe(503);
  await expect(page.getByRole('button', { name: 'Try again' })).toBeEnabled();
});

test.describe('API contract', () => {
  const base = { formType: 'newsletter', source: 'test', email: 'api-test@example.com', consent: true, startedAt: Date.now() - 5000 };
  test('validation errors return 422 with field messages', async ({ request }) => {
    const res = await request.post('/api/lead/', { data: { formType: 'audit', leadId: 'abcdefgh-1', email: 'bad', consent: false, startedAt: Date.now() - 5000 } });
    expect(res.status()).toBe(422);
    const body = await res.json();
    expect(body.fields).toHaveProperty('website');
    expect(body.fields).toHaveProperty('email');
    expect(body.fields).toHaveProperty('consent');
  });
  test('duplicate lead id is acknowledged without a second record', async ({ request }) => {
    const leadId = `dup-${Date.now()}`;
    const email = uniq();
    const a = await request.post('/api/lead/', { data: { ...base, email, leadId } });
    const b = await request.post('/api/lead/', { data: { ...base, email, leadId } });
    expect((await a.json()).ok).toBe(true);
    expect((await b.json()).duplicate).toBe(true);
    expect(leads().filter((l) => l.leadId === leadId)).toHaveLength(1);
  });
  test('honeypot and too-fast submissions are silently filtered', async ({ request }) => {
    const email = uniq();
    const r1 = await request.post('/api/lead/', { data: { ...base, email, leadId: `bot-${Date.now()}`, fax: 'spam' } });
    const r2 = await request.post('/api/lead/', { data: { ...base, email, leadId: `fast-${Date.now()}`, startedAt: Date.now() } });
    expect(r1.status()).toBe(200);
    expect(r2.status()).toBe(200);
    expect(leads().filter((l) => l.fields.email === email)).toHaveLength(0);
  });
});

test.describe('no JavaScript submission', () => {
  test.use({ javaScriptEnabled: false });
  test('native form post redirects to thank-you and stores the lead', async ({ page }) => {
    await page.goto('/insights/newsletter/');
    const email = uniq();
    await page.getByLabel('Email').fill(email);
    await page.getByLabel(/Send me the Rankingfy newsletter/).check();
    // No JS: startedAt is empty, so timing check is skipped; honeypot still applies.
    await page.getByRole('button', { name: 'Subscribe' }).click();
    await page.waitForURL(/thank-you\/\?type=newsletter/);
    expect(leads().find((l) => l.fields.email === email)?.formType).toBe('newsletter');
  });
});

test('city page: service-area map and on-page audit form record the city as the source', async ({ page }) => {
  await page.goto('/locations/manchester/');
  const map = page.locator('figure.service-map');
  await expect(map.getByRole('img', { name: /area Rankingfy serves around Manchester/ })).toBeVisible();
  await expect(map).toContainText('Manchester city centre (not an office)');
  await page.getByRole('link', { name: 'Request a Manchester SEO review' }).click();
  await expect(page).toHaveURL(/#audit-form$/);
  const form = page.locator('#audit-form');
  await expect(form.getByLabel('Main goal')).toHaveValue('local');
  await form.getByLabel('Website', { exact: true }).fill('example-salford.co.uk');
  await form.getByRole('button', { name: /Continue to contact details/ }).click();
  await expect(form.getByLabel('Main market')).toHaveValue('uk-region');
  const email = uniq();
  await form.getByLabel('Your name').fill('Test Person');
  await form.getByLabel('Work email').fill(email);
  await form.getByLabel(/Rankingfy may contact me/).check();
  await page.waitForTimeout(1600); // minimum fill time used by bot protection
  await form.getByRole('button', { name: 'Send my request' }).click();
  await page.waitForURL(/thank-you/);
  const rec = leads().find((l) => l.fields.email === email);
  expect(rec?.source).toBe('city:manchester');
});
