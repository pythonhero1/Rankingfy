// Loads every manifest route at given widths and reports horizontal overflow and console errors.
import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';
const base = process.argv[2] || 'http://localhost:4321';
const widths = (process.env.WIDTHS || '375,768,1440').split(',').map(Number);
const routes = readFileSync('docs/ROUTES.tsv', 'utf8').trim().split('\n').slice(1).map((l) => l.split('\t')).filter((r) => r[2] !== 'draft').map((r) => r[0]);
const browser = await chromium.launch({ channel: 'chrome' });
let problems = 0;
for (const w of widths) {
  const ctx = await browser.newContext({ viewport: { width: w, height: 800 } });
  const page = await ctx.newPage();
  const errs = [];
  page.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  page.on('pageerror', (e) => errs.push(e.message));
  for (const r of routes) {
    errs.length = 0;
    const res = await page.goto(base + r, { waitUntil: 'load' });
    const status = res?.status();
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    if (r === '/404/') errs.length = 0;
    if (over > 0 || errs.length || (status !== 200 && r !== '/404/')) { problems++; console.log(`${w}px ${r} status=${status} overflow=${over}px ${errs.join(' | ')}`); }
  }
  await ctx.close();
}
await browser.close();
console.log(problems ? `${problems} problem(s)` : `No overflow, console errors or bad statuses across ${routes.length} routes × ${widths.length} widths.`);
process.exit(problems ? 1 : 0);
