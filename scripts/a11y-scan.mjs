// Lightweight accessibility scan across all routes: accessible names for links/buttons/inputs,
// image alt text, duplicate ids, heading order jumps, aria-controls targets and landmarks.
import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';
const base = process.argv[2] || 'http://localhost:4321';
const routes = readFileSync('docs/ROUTES.tsv', 'utf8').trim().split('\n').slice(1).map((l) => l.split('\t')).filter((r) => r[2] !== 'draft').map((r) => r[0]);
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage();
let issues = 0;
for (const r of routes) {
  await page.goto(base + r);
  const found = await page.evaluate(() => {
    const out = [];
    const name = (el) => (el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') && document.getElementById(el.getAttribute('aria-labelledby'))?.textContent || el.textContent || el.getAttribute('title') || '').trim();
    document.querySelectorAll('a[href], button').forEach((el) => { if (!name(el)) out.push(`unnamed ${el.tagName} ${el.outerHTML.slice(0, 80)}`); });
    document.querySelectorAll('input:not([type=hidden]), select, textarea').forEach((el) => {
      if (el.closest('[aria-hidden="true"]')) return;
      const lab = el.id && document.querySelector(`label[for="${el.id}"]`);
      if (!lab && !el.getAttribute('aria-label') && !el.closest('label')) out.push(`unlabelled field ${el.name}`);
    });
    document.querySelectorAll('img').forEach((el) => { if (!el.hasAttribute('alt')) out.push('img without alt'); });
    const ids = {}; document.querySelectorAll('[id]').forEach((el) => { ids[el.id] = (ids[el.id] || 0) + 1; });
    Object.entries(ids).filter(([, n]) => n > 1).forEach(([id]) => out.push(`duplicate id #${id}`));
    document.querySelectorAll('[aria-controls]').forEach((el) => { if (!document.getElementById(el.getAttribute('aria-controls'))) out.push(`aria-controls target missing ${el.getAttribute('aria-controls')}`); });
    let prev = 1;
    document.querySelectorAll('main h1, main h2, main h3, main h4').forEach((h) => { const lvl = +h.tagName[1]; if (lvl > prev + 1) out.push(`heading jump h${prev}→h${lvl}: ${h.textContent.trim().slice(0, 40)}`); prev = lvl; });
    if (!document.querySelector('main')) out.push('no main landmark');
    return out;
  });
  if (found.length) { issues += found.length; console.log(r, '\n  ' + [...new Set(found)].join('\n  ')); }
}
await browser.close();
console.log(issues ? `${issues} issue(s)` : `No issues across ${routes.length} routes.`);
