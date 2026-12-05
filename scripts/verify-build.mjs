// Verifies the static build against docs/ROUTES.tsv and basic SEO hygiene.
// Usage: node scripts/verify-build.mjs   (reads PUBLIC_SITE_ENV / SITE_URL / ENABLE_DRAFTS like the build)
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const out = path.join(root, 'dist', 'client');
const site = (process.env.SITE_URL || 'https://rankingfy.example').replace(/\/$/, '');
const production = process.env.PUBLIC_SITE_ENV === 'production';
const drafts = process.env.ENABLE_DRAFTS === 'true';
const errors = [];
const warn = [];
const fail = (m) => errors.push(m);

const manifest = readFileSync(path.join(root, 'docs/ROUTES.tsv'), 'utf8').trim().split('\n').slice(1)
  .map((l) => { const [p, template, status] = l.split('\t'); return { path: p, template, status }; });

const fileFor = (p) => (p === '/404/' ? path.join(out, '404.html') : path.join(out, p, 'index.html'));
const htmlFiles = [];
(function walk(d) { for (const f of readdirSync(d)) { const fp = path.join(d, f); statSync(fp).isDirectory() ? walk(fp) : fp.endsWith('.html') && htmlFiles.push(fp); } })(out);
const routeOf = (fp) => { const r = '/' + path.relative(out, fp).replace(/index\.html$/, '').replace(/\\/g, '/'); return r === '/404.html' ? '/404/' : r; };

// 1. Manifest coverage
const expected = manifest.filter((r) => r.status !== 'draft' || drafts);
for (const r of expected) if (!existsSync(fileFor(r.path))) fail(`MISSING route ${r.path} (${r.status})`);
for (const r of manifest.filter((x) => x.status === 'draft')) if (!drafts && existsSync(fileFor(r.path))) fail(`DRAFT route generated without ENABLE_DRAFTS: ${r.path}`);
const known = new Set(manifest.map((r) => r.path));
for (const fp of htmlFiles) { const r = routeOf(fp); if (!known.has(r)) warn.push(`Extra route not in manifest: ${r}`); }

// 2. Per-page checks
const titles = new Map();
const internal = new Set();
for (const fp of htmlFiles) {
  const route = routeOf(fp);
  const html = readFileSync(fp, 'utf8');
  const row = manifest.find((r) => r.path === route);
  const title = html.match(/<title>([^<]*)<\/title>/)?.[1];
  if (!title) fail(`${route}: missing <title>`);
  else { if (titles.has(title)) fail(`${route}: duplicate title with ${titles.get(title)}`); titles.set(title, route); if (title.length > 70) warn.push(`${route}: long title (${title.length})`); }
  const desc = html.match(/<meta name="description" content="([^"]*)"/)?.[1];
  if (!desc || desc.length < 50) fail(`${route}: missing/short meta description`);
  const h1s = (html.match(/<h1[\s>]/g) || []).length;
  if (h1s !== 1) fail(`${route}: expected 1 <h1>, found ${h1s}`);
  const canonical = html.match(/<link rel="canonical" href="([^"]*)"/)?.[1];
  if (canonical !== site + route) fail(`${route}: canonical ${canonical} != ${site + route}`);
  const robots = html.match(/<meta name="robots" content="([^"]*)"/)?.[1] || '';
  const shouldNoindex = !production || ['campaign', 'utility', 'draft'].includes(row?.status ?? '');
  if (shouldNoindex !== robots.includes('noindex')) fail(`${route}: robots "${robots}" (expected noindex=${shouldNoindex})`);
  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) { try { JSON.parse(m[1]); } catch { fail(`${route}: invalid JSON-LD`); } }
  for (const m of html.matchAll(/href="(\/[^"#?]*)/g)) internal.add(`${m[1]}|${route}`);
  if (/LEAD_WEBHOOK_TOKEN=|Bearer [A-Za-z0-9]{12,}/.test(html)) fail(`${route}: possible credential in output`);
}

// 3. Internal links resolve
const broken = new Map();
for (const key of internal) {
  const [href, from] = key.split('|');
  if (href.startsWith('/api/') || href.startsWith('/_astro/')) continue;
  const target = href.endsWith('/') ? path.join(out, href, 'index.html') : path.join(out, href);
  if (!existsSync(target)) broken.set(href, [...(broken.get(href) || []), from]);
}
for (const [href, froms] of broken) fail(`BROKEN link ${href} (from ${froms.slice(0, 3).join(', ')}${froms.length > 3 ? '…' : ''})`);

// 4. Sitemap + robots
const sm = path.join(out, 'sitemap-0.xml');
if (production) {
  if (!existsSync(sm)) fail('production build has no sitemap');
  else {
    const xml = readFileSync(sm, 'utf8');
    const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replace(site, ''));
    for (const r of manifest.filter((x) => x.status === 'launch')) if (!locs.includes(r.path)) fail(`sitemap missing ${r.path}`);
    for (const l of locs) { const r = manifest.find((x) => x.path === l); if (!r || r.status !== 'launch') fail(`sitemap includes non-launch URL ${l}`); }
  }
} else if (existsSync(sm) || existsSync(path.join(out, 'sitemap-index.xml'))) fail('preview build must not publish a sitemap');
const robotsTxt = existsSync(path.join(out, 'robots.txt')) ? readFileSync(path.join(out, 'robots.txt'), 'utf8') : '';
if (!robotsTxt) fail('robots.txt missing');
else if (!production && !/Disallow: \/\s*$/m.test(robotsTxt)) fail('preview robots.txt should disallow all');
else if (production && !robotsTxt.includes('Sitemap:')) fail('production robots.txt should reference the sitemap');

const counts = manifest.reduce((a, r) => ((a[r.status] = (a[r.status] || 0) + 1), a), {});
console.log(`Mode: ${production ? 'production' : 'preview'} · drafts: ${drafts}`);
console.log(`Manifest: ${JSON.stringify(counts)} · HTML pages built: ${htmlFiles.length} · internal links checked: ${internal.size}`);
warn.forEach((w) => console.log('WARN', w));
if (errors.length) { errors.forEach((e) => console.log('FAIL', e)); console.log(`\n${errors.length} failure(s)`); process.exit(1); }
console.log('All route, metadata, link, robots and sitemap checks passed.');
