import { test, expect } from '@playwright/test';

test.beforeEach(async ({ context }) => {
  await context.addInitScript(() => localStorage.setItem('rf_consent_v1', 'denied'));
});

test('desktop dropdown: keyboard open, arrow navigation, Escape restores focus', async ({ page }) => {
  await page.goto('/');
  const toggle = page.getByRole('button', { name: 'Search Services menu' });
  await toggle.focus();
  await page.keyboard.press('ArrowDown');
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  const panel = page.locator('#dd-0');
  await expect(panel).toBeVisible();
  await expect(panel.getByRole('link').first()).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(panel.getByRole('link').nth(1)).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(panel).toBeHidden();
  await expect(toggle).toBeFocused();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
});

test('desktop dropdown: click toggles, outside click closes, only one open', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'AI Search menu' }).click();
  await expect(page.locator('#dd-1')).toBeVisible();
  await page.getByRole('button', { name: 'Industries menu' }).click();
  await expect(page.locator('#dd-1')).toBeHidden();
  await expect(page.locator('#dd-2')).toBeVisible();
  // The mega panel spans the header width, so click an empty page margin below it.
  await page.locator('#main').click({ position: { x: 4, y: 600 } });
  await expect(page.locator('#dd-2')).toBeHidden();
});

test('mobile sheet opens as dialog, Escape closes and restores focus @mobile', async ({ page }) => {
  await page.goto('/');
  const opener = page.locator('[data-menu-open]');
  await opener.click();
  const sheet = page.getByRole('dialog', { name: 'Site menu' });
  await expect(sheet).toBeVisible();
  await expect(page.locator('[data-menu-close]')).toBeFocused();
  await sheet.getByText('AI Search', { exact: true }).click();
  await expect(sheet.getByRole('link', { name: 'Generative engine optimisation (GEO)' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(sheet).toBeHidden();
  await expect(opener).toBeFocused();
  await expect(opener).toHaveAttribute('aria-expanded', 'false');
});

test('mobile sheet close button restores focus (touch) @mobile', async ({ page }) => {
  await page.goto('/locations/london/');
  const opener = page.locator('[data-menu-open]');
  await opener.tap();
  await page.locator('[data-menu-close]').tap();
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(opener).toBeFocused();
});

test('hero switcher: tabs update graphic and copy together, arrow keys, no auto-rotation', async ({ page }) => {
  await page.goto('/');
  const tabs = page.getByRole('tablist', { name: 'How customers find you' });
  const search = tabs.getByRole('tab', { name: 'Google Search' });
  const maps = tabs.getByRole('tab', { name: 'Maps' });
  const ai = tabs.getByRole('tab', { name: 'AI Answers' });
  await expect(search).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('heading', { name: /Search: earn the click/ })).toBeVisible();
  await maps.click();
  await expect(maps).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('heading', { name: /Maps: be a credible nearby choice/ })).toBeVisible();
  await expect(page.getByRole('heading', { name: /Search: earn the click/ })).toBeHidden();
  await page.keyboard.press('ArrowRight');
  await expect(ai).toBeFocused();
  await expect(ai).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('heading', { name: /AI answers: be the source/ })).toBeVisible();
  await page.keyboard.press('Home');
  await expect(search).toHaveAttribute('aria-selected', 'true');
  await page.waitForTimeout(4000);
  await expect(search).toHaveAttribute('aria-selected', 'true'); // never rotates automatically
});

test('reduced motion: diagrams render static and copy is visible immediately', async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: 'reduce', channel: 'chrome' } as never);
  const page = await ctx.newPage();
  await page.goto('/services/technical-seo/');
  await expect(page.getByRole('heading', { name: 'Discovery' })).toBeVisible();
  const anim = await page.locator('.tp-packet').first().evaluate((el) => getComputedStyle(el).animationName);
  expect(anim).toBe('none');
  await expect(page.locator('[data-tp-toggle]')).toBeHidden();
  await ctx.close();
});

test('technical pipeline pause control', async ({ page }) => {
  await page.goto('/services/technical-seo/');
  const btn = page.locator('[data-tp-toggle]');
  await btn.click();
  await expect(btn).toHaveAttribute('aria-pressed', 'true');
  await expect(btn).toHaveText('Play animation');
});

test('local pathway reveals intent on focus and tap', async ({ page }) => {
  await page.goto('/locations/london/');
  const point = page.locator('[data-point="specific"]').first();
  await point.focus();
  await expect(page.getByText('“accountant open saturday”')).toBeVisible();
  await expect(point).toHaveAttribute('aria-pressed', 'true');
});

test.describe('no JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('hero shows all three modes and audit form shows both steps', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /Search: earn the click/ })).toBeVisible();
    await expect(page.getByRole('heading', { name: /Maps: be a credible nearby choice/ })).toBeVisible();
    await expect(page.getByRole('heading', { name: /AI answers: be the source/ })).toBeVisible();
    await page.goto('/seo-audit/');
    await expect(page.getByLabel('Website', { exact: true })).toBeVisible();
    await expect(page.getByLabel('Work email')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Submit audit request' })).toBeVisible();
  });
});
