// Builds or refreshes docs/seo/PAGE-TRACKER.tsv from the static build.
// Measured columns are recomputed on every run; planning and status columns are preserved.
// Usage: npm run build && npm run seo:baseline
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const dist = path.join(root, 'dist/client');
const out = path.join(root, 'docs/seo/PAGE-TRACKER.tsv');

const manifest = readFileSync(path.join(root, 'docs/ROUTES.tsv'), 'utf8').trim().split('\n').slice(1)
  .map((l) => { const [p, template, status, intent] = l.split('\t'); return { path: p, template, status, intent }; })
  .filter((r) => r.status === 'launch');

const KEEP = ['target_keyword', 'secondary_keywords', 'questions_to_answer', 'seo_status', 'aeo_status', 'geo_status', 'last_optimised', 'notes'];
const MEASURED = ['title', 'title_len', 'meta_len', 'h1', 'words', 'h2s', 'question_h2s', 'faq_items', 'schema', 'sources_out', 'links_out', 'links_in', 'auto_flags'];
const COLS = ['path', 'template', 'primary_intent', ...KEEP.slice(0, 3), ...KEEP.slice(3, 6), ...MEASURED, ...KEEP.slice(6)];

const prev = new Map();
if (existsSync(out)) {
  const [head, ...rows] = readFileSync(out, 'utf8').trim().split('\n');
  const h = head.split('\t');
  for (const r of rows) { const c = r.split('\t'); const o = Object.fromEntries(h.map((k, i) => [k, c[i] ?? ''])); prev.set(o.path, o); }
}

const strip = (s) => s.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/gi, ' ').replace(/\s+/g, ' ').trim();
const fileFor = (p) => path.join(dist, p, 'index.html');

const pages = new Map();
for (const r of manifest) {
  if (!existsSync(fileFor(r.path))) continue;
  const html = readFileSync(fileFor(r.path), 'utf8');
  const main = html.match(/<main[\s\S]*?<\/main>/)?.[0] ?? html;
  const internal = [...main.matchAll(/href="(\/[^"#?]*)/g)].map((m) => m[1]).filter((h) => !h.startsWith('/_astro') && h !== r.path);
  pages.set(r.path, { html, main, internal: new Set(internal) });
}
const inbound = new Map();
for (const [p, d] of pages) for (const h of d.internal) if (pages.has(h)) inbound.set(h, (inbound.get(h) ?? 0) + 1);

const rows = [];
for (const r of manifest) {
  const d = pages.get(r.path);
  const keep = prev.get(r.path) ?? {};
  const row = { path: r.path, template: r.template, primary_intent: r.intent };
  for (const k of KEEP) row[k] = keep[k] ?? '';
  for (const k of ['seo_status', 'aeo_status', 'geo_status']) row[k] ||= 'Not started';
  if (!d) { row.auto_flags = 'NOT BUILT'; rows.push(row); continue; }
  const { html, main } = d;
  const title = html.match(/<title>([^<]*)<\/title>/)?.[1]?.trim() ?? '';
  const meta = html.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? '';
  const h1s = [...main.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/g)].map((m) => strip(m[1]));
  const h2s = [...main.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/g)].map((m) => strip(m[1])).filter((t) => t && t.length < 140);
  const words = strip(main).split(' ').filter(Boolean).length;
  const faq = (main.match(/<details class="faq/g) ?? []).length;
  const schema = [...new Set([...html.matchAll(/"@type":"([A-Za-z]+)"/g)].map((m) => m[1]))].join(', ');
  const sourcesOut = new Set([...main.matchAll(/href="(https?:\/\/[^"]+)"/g)].map((m) => m[1])).size;
  Object.assign(row, {
    title, title_len: title.length, meta_len: meta.length, h1: h1s.join(' | '), words, h2s: h2s.length,
    question_h2s: h2s.filter((t) => t.endsWith('?')).length, faq_items: faq, schema, sources_out: sourcesOut,
    links_out: d.internal.size, links_in: inbound.get(r.path) ?? 0,
  });
  const flags = [];
  if (title.length > 60) flags.push('title>60');
  if (meta.length < 120 || meta.length > 160) flags.push(`meta ${meta.length}`);
  if (h1s.length !== 1) flags.push(`h1x${h1s.length}`);
  if (words < 600 && !['hub', 'utility', 'tool'].includes(r.template)) flags.push('thin<600w');
  if (!faq && !['hub', 'utility'].includes(r.template)) flags.push('no FAQ');
  if (!sourcesOut && ['insight', 'topic', 'ai-search', 'service'].includes(r.template)) flags.push('no sources');
  if ((inbound.get(r.path) ?? 0) < 3) flags.push('few inlinks');
  row.auto_flags = flags.join('; ') || 'ok';
  rows.push(row);
}

mkdirSync(path.dirname(out), { recursive: true });
const clean = (v) => String(v ?? '').replace(/[\t\n]/g, ' ');
writeFileSync(out, [COLS.join('\t'), ...rows.map((r) => COLS.map((c) => clean(r[c])).join('\t'))].join('\n') + '\n');

const done = (k) => rows.filter((r) => r[k] === 'Done').length;
console.log(`Tracker: ${rows.length} launch pages → docs/seo/PAGE-TRACKER.tsv`);
console.log(`Done: SEO ${done('seo_status')}/${rows.length} · AEO ${done('aeo_status')}/${rows.length} · GEO ${done('geo_status')}/${rows.length}`);
const flagged = rows.filter((r) => r.auto_flags && r.auto_flags !== 'ok').length;
console.log(`Pages with automatic flags: ${flagged}`);
