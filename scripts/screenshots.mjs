// Captures full-page screenshots of key templates at 375, 768 and 1440 CSS px.
// Usage: node scripts/screenshots.mjs [baseUrl] [outDir] [paths...]
import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';

const base = process.argv[2] || 'http://localhost:4321';
const out = process.argv[3] || 'handoff/screenshots';
const defaults = ['/', '/locations/london/', '/services/technical-seo/', '/ai-search/aeo/', '/ai-search/geo/', '/seo-audit/', '/campaigns/london-seo-audit/'];
const paths = process.argv.slice(4).length ? process.argv.slice(4) : defaults;
const widths = (process.env.WIDTHS || '375,768,1440').split(',').map(Number);

await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
for (const w of widths) {
  const ctx = await browser.newContext({ viewport: { width: w, height: 900 }, deviceScaleFactor: 1 });
  // Pre-set consent so the banner doesn't cover content in screenshots.
  await ctx.addInitScript(() => localStorage.setItem('rf_consent_v1', 'denied'));
  const page = await ctx.newPage();
  for (const p of paths) {
    await page.goto(base + p, { waitUntil: 'networkidle' });
    // Scroll through so scroll reveals, Lottie players and charts initialise, then return to the top.
    const h = await page.evaluate(() => document.body.scrollHeight);
    for (let y = 0; y < h; y += 600) { await page.evaluate((y) => window.scrollTo(0, y), y); await page.waitForTimeout(90); }
    await page.evaluate(() => { window.scrollTo(0, 0); document.querySelectorAll('.bar-chart').forEach((e) => e.classList.add('is-visible')); document.querySelectorAll('[data-reveal]').forEach((e) => e.classList.add('is-in')); });
    await page.waitForTimeout(900);
    const name = (p === '/' ? 'home' : p.replace(/^\/|\/$/g, '').replace(/\//g, '__')) + `@${w}.png`;
    await page.screenshot({ path: path.join(out, name), fullPage: true });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    console.log(`${name}${overflow > 0 ? `  ⚠ horizontal overflow ${overflow}px` : ''}`);
  }
  await ctx.close();
}
await browser.close();
