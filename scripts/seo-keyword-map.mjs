// Applies docs/seo/KEYWORD-MAP.tsv to docs/seo/PAGE-TRACKER.tsv (target, secondary, questions),
// adds search volume and difficulty from the keyword exports in docs/seo/keywords/, and sets
// SEO/AEO/GEO statuses from the measured columns plus checks on the built HTML.
// Run after `npm run build && npm run seo:baseline`.
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const tsv = (f) => readFileSync(f, 'utf8').trim().split('\n').map((l) => l.split('\t'));
const csvRows = (f) => readFileSync(f, 'utf8').trim().split('\n').slice(1).map((l) => (l.match(/"([^"]*)"/g) ?? []).map((c) => c.slice(1, -1)));

// Keyword metrics from the exports
const metrics = new Map();
for (const f of readdirSync(path.join(root, 'docs/seo/keywords')).filter((f) => f.endsWith('.csv'))) {
  for (const [kw, , vol, kd] of csvRows(path.join(root, 'docs/seo/keywords', f))) if (kw) metrics.set(kw.toLowerCase(), { vol: Number(String(vol).replace(/,/g, "")), kd: Number(String(kd).replace(/,/g, "")) });
}
const fmt = (kw) => { const m = metrics.get(kw.toLowerCase()); return m ? `${kw} (${m.vol}/KD${m.kd})` : kw; };

const [mapHead, ...mapRows] = tsv(path.join(root, 'docs/seo/KEYWORD-MAP.tsv'));
const map = new Map(mapRows.map((r) => [r[0], Object.fromEntries(mapHead.map((h, i) => [h, r[i] ?? '']))]));

const trackerPath = path.join(root, 'docs/seo/PAGE-TRACKER.tsv');
const [head, ...rows] = tsv(trackerPath);
const col = (n) => head.indexOf(n);
const today = new Date().toISOString().slice(0, 10);
// Pages whose main job is a form or a listing: word count and inlink heuristics don't apply.
const UTILITY = new Set(['/', '/seo-services/', '/ai-search/', '/industries/', '/platforms/', '/locations/', '/results/', '/insights/', '/topics/', '/faq/', '/contact/', '/seo-audit/', '/insights/newsletter/', '/tools/ai-visibility-checklist/', '/tools/seo-roi-calculator/', '/about/', '/approach/', '/pricing/']);
const html = (p) => { const f = path.join(root, 'dist/client', p, 'index.html'); return existsSync(f) ? readFileSync(f, 'utf8') : ''; };
const norm = (s) => s.toLowerCase().replace(/e-commerce/g, 'ecommerce').replace(/optimization/g, 'optimisation').replace(/&amp;/g, '&');
const STOP = new Set(['in', 'for', 'the', 'a', 'of', 'and', 'to', 'near', 'me', 'best', 'top', 'how', 'uk']);
const covers = (text, kw) => kw.split(/\s+/).filter((w) => !STOP.has(w)).every((w) => norm(text).includes(norm(w).replace(/s$/, '')));

let done = { seo: 0, aeo: 0, geo: 0 };
for (const r of rows) {
  const p = r[col('path')];
  const m = map.get(p);
  if (m) {
    r[col('target_keyword')] = fmt(m.target_keyword);
    r[col('secondary_keywords')] = m.secondary_keywords.split(';').map((s) => s.trim()).filter(Boolean).map(fmt).join('; ');
    r[col('questions_to_answer')] = m.questions_to_answer;
  }
  const page = html(p);
  const title = r[col('title')] ?? '';
  const h1 = (page.match(/<h1[\s\S]*?<\/h1>/) ?? [''])[0].replace(/<[^>]+>/g, ' ');
  const kw = (m?.target_keyword ?? '').toLowerCase();
  const n = (k) => Number(r[col(k)] || 0);
  const flags = r[col('auto_flags')];
  const notes = [];
  // SEO
  const metaOk = n('title_len') <= 60 && n('meta_len') >= 120 && n('meta_len') <= 160 && !flags.includes('h1 count');
  const kwOk = !kw || (covers(title, kw) && covers(h1 + ' ' + title, kw));
  const depthOk = UTILITY.has(p) || (n('words') >= 540 && n('links_in') >= 3);
  if (!metaOk) notes.push('title/meta/h1');
  if (!kwOk) notes.push('keyword not in title+H1');
  if (!depthOk) notes.push(n('words') < 540 ? 'thin' : 'few inlinks');
  const seo = metaOk && kwOk && depthOk;
  // AEO: direct answer near the top + FAQ (or question H2s)
  const hasAnswer = /answer-sec|aria-label="Summary"/.test(page) || n('question_h2s') >= 1 || p === '/faq/';
  const aeo = n('faq_items') >= 3 && hasAnswer;
  if (!aeo && !['/contact/', '/seo-audit/', '/insights/newsletter/', '/insights/', '/topics/'].includes(p)) notes.push(n('faq_items') < 3 ? 'needs FAQ' : 'needs direct answer');
  // GEO: sources + visible review date + editorial authorship
  const geo = n('sources_out') >= 1 && /Reviewed/.test(page) && /Rankingfy editorial team/.test(page);
  if (!geo && !UTILITY.has(p)) notes.push('needs sources/review line');
  const status = (ok, na) => (ok ? 'Done' : na ? 'N/A' : 'In progress');
  // Form pages and listing hubs have no single question to answer.
  const formPage = ['/contact/', '/seo-audit/', '/insights/newsletter/', '/insights/', '/topics/'].includes(p);
  r[col('seo_status')] = status(seo);
  r[col('aeo_status')] = status(aeo, formPage);
  r[col('geo_status')] = status(geo, UTILITY.has(p));
  r[col('last_optimised')] = today;
  r[col('notes')] = [m?.notes, notes.length ? `Open: ${notes.join(', ')}` : ''].filter(Boolean).join(' · ');
  if (seo) done.seo++; if (aeo) done.aeo++; if (geo) done.geo++;
}
writeFileSync(trackerPath, [head, ...rows].map((r) => r.join('\t')).join('\n') + '\n');
console.log(`Keyword map applied to ${rows.length} pages. Done: SEO ${done.seo} · AEO ${done.aeo} · GEO ${done.geo}`);
