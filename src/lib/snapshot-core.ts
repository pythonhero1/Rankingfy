/**
 * Instant website snapshot for the SEO audit request page. Runtime-neutral: used by the Node
 * endpoint (src/pages/api/snapshot.ts) and the Cloudflare Pages Function (functions/api/snapshot/).
 *
 * GET /api/snapshot/?url=<site>&part=page                → on-page SEO, technical checks, platform, marketing tags
 * GET /api/snapshot/?url=<site>&part=speed&strategy=…    → Google PageSpeed Insights (Lighthouse) scores,
 *                                                           Core Web Vitals, screenshot, runtime tags
 *
 * Safety: only public http(s) hosts on default ports; IP literals and internal names are refused, each
 * redirect hop is re-checked (plus a DNS check on Node), responses are size- and time-limited, and only
 * derived facts are returned, never the fetched HTML. Results are cached briefly and rate limited per IP.
 */

export type Status = 'pass' | 'warn' | 'fail' | 'info';
export interface Check { id: string; group: 'seo' | 'technical' | 'social'; label: string; status: Status; detail: string }
export interface Tag { id: string; name: string; category: string; ids: string[]; via: 'source' | 'network' }
export interface PageReport {
  url: string; finalUrl: string; status: number; redirects: string[]; responseMs: number; htmlBytes: number;
  platform: string | null;
  seo: {
    title: string | null; description: string | null; h1: string[]; h2Count: number; canonical: string | null;
    robotsMeta: string | null; xRobots: string | null; lang: string | null; viewport: boolean;
    ogTitle: string | null; ogDescription: string | null; ogImage: string | null; twitterCard: string | null;
    schemaTypes: string[]; microdata: boolean; hreflangCount: number; images: number; imagesMissingAlt: number;
    internalLinks: number; externalLinks: number; wordCount: number; favicon: boolean;
  };
  robotsTxt: { found: boolean; blocksAll: boolean; sitemaps: string[] };
  sitemap: { found: boolean; url: string | null };
  tags: Tag[];
  consentTool: string | null;
  checks: Check[];
}
export interface Metric { value: number | null; display: string | null; score: number | null }
export interface FieldMetric { p75: number; category: string }
export interface SpeedReport {
  strategy: 'mobile' | 'desktop';
  scores: { performance: number | null; seo: number | null; accessibility: number | null; bestPractices: number | null };
  lab: { fcp: Metric; lcp: Metric; tbt: Metric; cls: Metric; si: Metric };
  field: { scope: 'page' | 'origin'; lcp?: FieldMetric; inp?: FieldMetric; cls?: FieldMetric } | null;
  screenshot: string | null;
  weightBytes: number | null; requests: number | null;
  opportunities: { title: string; savingsMs: number }[];
  runtimeTags: Tag[];
}

export interface SnapshotOptions {
  clientIp: string;
  psiKey?: string;
  rateMax?: number;
  siteUrl?: string;
  /** Extra host check (Node resolves DNS and refuses private addresses). Return false to refuse. */
  hostAllowed?: (hostname: string) => Promise<boolean>;
  fetchImpl?: typeof fetch;
}

const PAGE_TIMEOUT = 12_000;
const PSI_TIMEOUT = 70_000;
const MAX_HTML = 3_000_000;
const CACHE_MS = 15 * 60_000;
const RATE_WINDOW = 10 * 60_000;

const cache = new Map<string, { at: number; body: unknown }>();
const hits = new Map<string, number[]>();

function limited(key: string, max: number) {
  const now = Date.now();
  const list = (hits.get(key) ?? []).filter((t) => now - t < RATE_WINDOW);
  list.push(now);
  hits.set(key, list);
  if (hits.size > 5000) hits.clear();
  return list.length > max;
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } });

// ---------- URL safety ----------

const BLOCKED_SUFFIX = /(^|\.)(localhost|local|internal|intranet|lan|home|corp|arpa|test|invalid|example)$/i;
export function normaliseTarget(raw: string): URL | null {
  const v = (raw || '').trim().slice(0, 300);
  if (!v) return null;
  let u: URL;
  try { u = new URL(/^https?:\/\//i.test(v) ? v : `https://${v}`); } catch { return null; }
  if (!/^https?:$/.test(u.protocol) || u.username || u.password || (u.port && u.port !== '80' && u.port !== '443')) return null;
  const h = u.hostname.toLowerCase().replace(/\.$/, '');
  if (!h.includes('.') || h.length > 253) return null;
  if (/^[\d.]+$/.test(h) || h.includes(':') || h.startsWith('[')) return null; // IP literals
  if (BLOCKED_SUFFIX.test(h)) return null;
  u.hash = '';
  return u;
}

const PRIVATE_V4 = [/^0\./, /^10\./, /^127\./, /^169\.254\./, /^172\.(1[6-9]|2\d|3[01])\./, /^192\.168\./, /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./, /^19[89]\.1[89]\./, /^2(2[4-9]|[3-5]\d)\./];
export function isPrivateAddress(ip: string) {
  const v = ip.toLowerCase().replace(/^::ffff:/, '');
  if (/^[\d.]+$/.test(v)) return PRIVATE_V4.some((r) => r.test(v));
  return v === '::' || v === '::1' || /^f[cd]/.test(v) || /^fe[89ab]/.test(v);
}

async function safeFetch(start: URL, opts: SnapshotOptions, init: RequestInit = {}, maxHops = 5) {
  const f = opts.fetchImpl ?? fetch;
  const redirects: string[] = [];
  let url = start;
  for (let hop = 0; hop <= maxHops; hop++) {
    if (!normaliseTarget(url.href)) throw new SnapshotError('blocked_target');
    if (opts.hostAllowed && !(await opts.hostAllowed(url.hostname))) throw new SnapshotError('blocked_target');
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), PAGE_TIMEOUT);
    let res: Response;
    try {
      res = await f(url.href, {
        ...init, redirect: 'manual', signal: ctrl.signal,
        headers: { 'user-agent': ua(opts), accept: 'text/html,application/xhtml+xml,text/plain;q=0.9,*/*;q=0.5', 'accept-language': 'en-GB,en;q=0.8', ...(init.headers ?? {}) },
      });
    } catch (e) {
      throw new SnapshotError((e as Error).name === 'AbortError' ? 'timeout' : 'unreachable');
    } finally { clearTimeout(timer); }
    const loc = res.headers.get('location');
    if (res.status >= 300 && res.status < 400 && loc) {
      try { await res.body?.cancel(); } catch { /* ignore */ }
      redirects.push(url.href);
      url = new URL(loc, url);
      continue;
    }
    return { res, finalUrl: url, redirects };
  }
  throw new SnapshotError('too_many_redirects');
}

async function readLimited(res: Response, max = MAX_HTML) {
  if (!res.body) return '';
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    chunks.push(value);
    if (size >= max) { try { await reader.cancel(); } catch { /* ignore */ } break; }
  }
  const all = new Uint8Array(Math.min(size, max));
  let o = 0;
  for (const c of chunks) { const part = c.subarray(0, Math.max(0, all.length - o)); all.set(part, o); o += part.length; if (o >= all.length) break; }
  return new TextDecoder('utf-8', { fatal: false }).decode(all);
}

const ua = (o: SnapshotOptions) => `Mozilla/5.0 (compatible; RankingfySnapshot/1.0; +${(o.siteUrl || 'https://rankingfy.pages.dev').replace(/\/$/, '')}/seo-audit/)`;

class SnapshotError extends Error { constructor(public code: string) { super(code); } }

// ---------- HTML parsing (regex based: no DOM in Workers) ----------

const ENT: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', hellip: '…', pound: '£', copy: '©' };
export const decode = (s: string) => s.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, e: string) => {
  if (e[0] === '#') { const n = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10); return Number.isFinite(n) && n > 0 && n < 0x10ffff ? String.fromCodePoint(n) : m; }
  return ENT[e.toLowerCase()] ?? m;
});
const clean = (s: string) => decode(s.replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
function attrs(tag: string): Record<string, string> {
  const out: Record<string, string> = {};
  const re = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*(?:=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  const body = tag.replace(/^<\s*[a-zA-Z0-9-]+/, '').replace(/\/?>$/, '');
  let m: RegExpExecArray | null;
  while ((m = re.exec(body))) out[m[1].toLowerCase()] = decode(m[2] ?? m[3] ?? m[4] ?? '');
  return out;
}
const all = (html: string, re: RegExp) => Array.from(html.matchAll(re));

interface Sig { id: string; name: string; category: string; test: RegExp; idRe?: RegExp }
export const TAGS: Sig[] = [
  { id: 'gtm', name: 'Google Tag Manager', category: 'Tag manager', test: /googletagmanager\.com\/gtm\.js|GTM-[A-Z0-9]{4,}/, idRe: /GTM-[A-Z0-9]{4,9}/g },
  { id: 'ga4', name: 'Google Analytics 4', category: 'Analytics', test: /gtag\/js\?id=G-|['"]G-[A-Z0-9]{6,12}['"]|google-analytics\.com\/g\/collect/, idRe: /\bG-[A-Z0-9]{6,12}\b/g },
  { id: 'ua', name: 'Universal Analytics (retired)', category: 'Analytics', test: /\bUA-\d{4,10}-\d{1,4}\b|google-analytics\.com\/analytics\.js/, idRe: /\bUA-\d{4,10}-\d{1,4}\b/g },
  { id: 'gads', name: 'Google Ads tag', category: 'Ads pixel', test: /\bAW-\d{6,12}\b|googleadservices\.com|googleads\.g\.doubleclick\.net/, idRe: /\bAW-\d{6,12}\b/g },
  { id: 'meta', name: 'Meta Pixel', category: 'Ads pixel', test: /connect\.facebook\.net\/[^"']*fbevents\.js|fbq\(\s*['"]init|facebook\.com\/tr\?/, idRe: /fbq\(\s*['"]init['"]\s*,\s*['"](\d{8,20})['"]/g },
  { id: 'tiktok', name: 'TikTok Pixel', category: 'Ads pixel', test: /analytics\.tiktok\.com|ttq\.load\(/, idRe: /ttq\.load\(\s*['"]([A-Z0-9]{10,30})['"]/g },
  { id: 'linkedin', name: 'LinkedIn Insight Tag', category: 'Ads pixel', test: /snap\.licdn\.com|_linkedin_partner_id|px\.ads\.linkedin\.com/, idRe: /_linkedin_partner_id\s*=\s*['"]?(\d{4,12})/g },
  { id: 'bing', name: 'Microsoft Advertising (UET)', category: 'Ads pixel', test: /bat\.bing\.com/, idRe: /\bti\s*:\s*['"](\d{5,12})['"]/g },
  { id: 'pinterest', name: 'Pinterest Tag', category: 'Ads pixel', test: /s\.pinimg\.com\/ct\/|pintrk\(|ct\.pinterest\.com/ },
  { id: 'snap', name: 'Snap Pixel', category: 'Ads pixel', test: /sc-static\.net\/scevent|snaptr\(|tr\.snapchat\.com/ },
  { id: 'x', name: 'X (Twitter) Pixel', category: 'Ads pixel', test: /static\.ads-twitter\.com|twq\(|analytics\.twitter\.com/ },
  { id: 'reddit', name: 'Reddit Pixel', category: 'Ads pixel', test: /redditstatic\.com\/ads|rdt\(\s*['"]init|alb\.reddit\.com/ },
  { id: 'hotjar', name: 'Hotjar', category: 'Behaviour analytics', test: /static\.hotjar\.com|hotjar\.com\/c\/hotjar|\bhjid\b/ },
  { id: 'clarity', name: 'Microsoft Clarity', category: 'Behaviour analytics', test: /clarity\.ms\/tag|\bclarity\(\s*['"]/ },
  { id: 'hubspot', name: 'HubSpot tracking', category: 'Marketing automation', test: /js\.hs-scripts\.com|js\.hs-analytics\.net|track\.hubspot\.com/ },
  { id: 'klaviyo', name: 'Klaviyo', category: 'Marketing automation', test: /static\.klaviyo\.com|klaviyo\.js/ },
  { id: 'segment', name: 'Segment', category: 'Analytics', test: /cdn\.segment\.com|api\.segment\.io/ },
  { id: 'plausible', name: 'Plausible', category: 'Analytics', test: /plausible\.io\/(js|api)/ },
  { id: 'fathom', name: 'Fathom', category: 'Analytics', test: /cdn\.usefathom\.com/ },
  { id: 'matomo', name: 'Matomo', category: 'Analytics', test: /matomo\.(js|php)|piwik\.(js|php)/ },
  { id: 'cfanalytics', name: 'Cloudflare Web Analytics', category: 'Analytics', test: /static\.cloudflareinsights\.com\/beacon/ },
];
const CONSENT: [string, RegExp][] = [
  ['Cookiebot', /consent\.cookiebot\.com|cookiebot/i], ['OneTrust', /cdn\.cookielaw\.org|onetrust/i], ['CookieYes', /cookieyes/i],
  ['Didomi', /sdk\.privacy-center\.org|didomi/i], ['Usercentrics', /usercentrics/i], ['Termly', /app\.termly\.io/i],
  ['Iubenda', /iubenda/i], ['Osano', /osano\.com/i], ['Complianz', /complianz/i], ['Civic Cookie Control', /cc\.cdn\.civiccomputing\.com/i],
  ['Google consent mode', /gtag\(\s*['"]consent['"]\s*,\s*['"]default/i],
];
const PLATFORMS: [string, RegExp][] = [
  // Signatures match asset paths, generator tags or framework globals, never ordinary page text.
  ['Shopify', /cdn\.shopify\.com|Shopify\.theme\s*=/], ['WooCommerce', /wp-content\/plugins\/woocommerce|class="[^"]*\bwoocommerce\b/],
  ['WordPress', /\/wp-content\/|\/wp-includes\/|<meta[^>]+content="WordPress/i],
  ['Wix', /static\.wixstatic\.com|static\.parastorage\.com/], ['Squarespace', /static1\.squarespace\.com|assets\.squarespace\.com/], ['Webflow', /data-wf-site=|assets\.website-files\.com|\/webflow\.[a-z0-9.]*js/],
  ['BigCommerce', /cdn\d*\.bigcommerce\.com/], ['Magento / Adobe Commerce', /\/static\/version\d+\/frontend\/|data-mage-init=/], ['Drupal', /<meta[^>]+content="Drupal|\/sites\/default\/files\/|drupal-settings-json/i],
  ['Joomla', /<meta[^>]+content="Joomla|\/media\/jui\//i], ['Ghost', /<meta[^>]+content="Ghost/i], ['HubSpot CMS', /\.hubspotusercontent[-\w]*\.net|\.hs-sites\.com/], ['Framer', /framerusercontent\.com/],
  ['Next.js', /id="__NEXT_DATA__"|\/_next\/static\//], ['Nuxt', /window\.__NUXT__|\/_nuxt\//], ['Gatsby', /id="___gatsby"/], ['Astro', /<astro-island|\/_astro\//],
];

export function detectTags(text: string, via: Tag['via']): Tag[] {
  const out: Tag[] = [];
  for (const s of TAGS) {
    if (!s.test.test(text)) continue;
    const ids = new Set<string>();
    if (s.idRe) for (const m of text.matchAll(s.idRe)) ids.add(m[1] ?? m[0]);
    out.push({ id: s.id, name: s.name, category: s.category, ids: [...ids].slice(0, 5), via });
  }
  return out;
}

export function analyseHtml(html: string, finalUrl: URL, headers: Headers) {
  const head = html.slice(0, 400_000);
  const metas = all(head, /<meta\b[^>]*>/gi).map((m) => attrs(m[0]));
  const links = all(head, /<link\b[^>]*>/gi).map((m) => attrs(m[0]));
  const meta = (k: string) => metas.find((a) => (a.name ?? a.property ?? '').toLowerCase() === k)?.content?.trim() || null;
  const title = head.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const htmlTag = html.match(/<html\b[^>]*>/i);
  const body = html.replace(/<(script|style|noscript|svg|template)\b[\s\S]*?<\/\1>/gi, ' ');
  const schemaTypes = new Set<string>();
  for (const m of all(html, /<script\b[^>]*type\s*=\s*["']?application\/ld\+json["']?[^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const walk = (n: unknown): void => {
        if (Array.isArray(n)) return n.forEach(walk);
        if (n && typeof n === 'object') {
          const t = (n as Record<string, unknown>)['@type'];
          (Array.isArray(t) ? t : t ? [t] : []).forEach((x) => typeof x === 'string' && schemaTypes.add(x));
          const g = (n as Record<string, unknown>)['@graph'];
          if (g) walk(g);
        }
      };
      walk(JSON.parse(m[1].trim()));
    } catch { schemaTypes.add('(invalid JSON-LD)'); }
  }
  const imgs = all(body, /<img\b[^>]*>/gi).map((m) => attrs(m[0]));
  let internal = 0, external = 0;
  for (const m of all(body, /<a\b[^>]*>/gi)) {
    const href = attrs(m[0]).href;
    if (!href || /^(#|javascript:|mailto:|tel:)/i.test(href)) continue;
    try { new URL(href, finalUrl).hostname.replace(/^www\./, '') === finalUrl.hostname.replace(/^www\./, '') ? internal++ : external++; } catch { /* skip */ }
  }
  const text = clean(body.replace(/<(header|nav|footer)\b[\s\S]*?<\/\1>/gi, ' '));
  const canonical = links.find((l) => (l.rel ?? '').toLowerCase().split(/\s+/).includes('canonical'))?.href ?? null;
  return {
    title: title ? clean(title[1]) || null : null,
    description: meta('description'),
    h1: all(body, /<h1\b[^>]*>([\s\S]*?)<\/h1>/gi).map((m) => clean(m[1]).slice(0, 160)).filter(Boolean).slice(0, 5),
    h2Count: all(body, /<h2\b/gi).length,
    canonical: canonical ? safeAbs(canonical, finalUrl) : null,
    robotsMeta: meta('robots'),
    xRobots: headers.get('x-robots-tag'),
    lang: htmlTag ? attrs(htmlTag[0]).lang || null : null,
    viewport: !!meta('viewport'),
    ogTitle: meta('og:title'), ogDescription: meta('og:description'),
    ogImage: meta('og:image') ? safeAbs(meta('og:image')!, finalUrl) : null,
    twitterCard: meta('twitter:card'),
    schemaTypes: [...schemaTypes].slice(0, 12),
    microdata: /\bitemscope\b/i.test(body),
    hreflangCount: links.filter((l) => (l.rel ?? '').toLowerCase() === 'alternate' && l.hreflang).length,
    images: imgs.length,
    imagesMissingAlt: imgs.filter((a) => !('alt' in a)).length,
    internalLinks: internal, externalLinks: external,
    wordCount: text ? text.split(/\s+/).filter((w) => /[a-z0-9]/i.test(w)).length : 0,
    favicon: links.some((l) => /(^|\s)(icon|shortcut icon|apple-touch-icon)(\s|$)/i.test(l.rel ?? '')),
  };
}
function safeAbs(href: string, base: URL) { try { const u = new URL(href, base); return /^https?:$/.test(u.protocol) ? u.href.slice(0, 500) : null; } catch { return null; } }

// ---------- checks ----------

export function buildChecks(r: Omit<PageReport, 'checks'>, compressed: boolean, hsts: boolean): Check[] {
  const c: Check[] = [];
  const add = (id: string, group: Check['group'], label: string, status: Status, detail: string) => c.push({ id, group, label, status, detail });
  const s = r.seo;
  const tl = s.title?.length ?? 0;
  add('title', 'seo', 'Title tag', !s.title ? 'fail' : tl < 30 || tl > 60 ? 'warn' : 'pass',
    !s.title ? 'No title tag found. The title is the main headline in search results.' : `${tl} characters${tl > 60 ? ': long titles are often cut off in search results' : tl < 30 ? ': short titles leave room for more descriptive wording' : ''}.`);
  const dl = s.description?.length ?? 0;
  add('description', 'seo', 'Meta description', !s.description ? 'warn' : dl < 70 || dl > 160 ? 'warn' : 'pass',
    !s.description ? 'Missing. Search engines will write their own snippet from the page.' : `${dl} characters${dl > 160 ? ': likely to be shortened in results' : dl < 70 ? ': short; there is room to say more' : ''}.`);
  add('h1', 'seo', 'Main heading (H1)', s.h1.length ? 'pass' : 'warn', s.h1.length ? `${s.h1.length} found: “${s.h1[0]}”` : 'No H1 found. A clear main heading helps people and search engines understand the page.');
  const indexBlocked = /noindex/i.test(`${s.robotsMeta ?? ''} ${s.xRobots ?? ''}`);
  add('indexable', 'seo', 'Indexable', r.status !== 200 ? 'fail' : indexBlocked ? 'fail' : 'pass',
    r.status !== 200 ? `The page returned HTTP ${r.status}.` : indexBlocked ? 'A noindex directive tells search engines not to show this page.' : 'No noindex directive found.');
  let canonDetail = 'No canonical tag. Adding one helps consolidate duplicate URLs.';
  let canonStatus: Status = 'warn';
  if (s.canonical) {
    const same = s.canonical.replace(/\/$/, '') === r.finalUrl.replace(/\/$/, '');
    canonStatus = same ? 'pass' : 'info';
    canonDetail = same ? 'Points to this page.' : `Points to another URL: ${s.canonical}`;
  }
  add('canonical', 'seo', 'Canonical tag', canonStatus, canonDetail);
  add('schema', 'seo', 'Structured data', s.schemaTypes.length || s.microdata ? 'pass' : 'warn',
    s.schemaTypes.length ? `JSON-LD found: ${s.schemaTypes.join(', ')}.` : s.microdata ? 'Microdata found.' : 'No structured data found. Schema markup can make you eligible for rich results.');
  add('lang', 'seo', 'Language attribute', s.lang ? 'pass' : 'warn', s.lang ? `lang="${s.lang}"` : 'The <html> tag has no lang attribute.');
  add('alt', 'seo', 'Image alt text', !s.images ? 'info' : s.imagesMissingAlt ? 'warn' : 'pass',
    !s.images ? 'No images found in the page source.' : s.imagesMissingAlt ? `${s.imagesMissingAlt} of ${s.images} images have no alt attribute.` : `All ${s.images} images have an alt attribute.`);
  add('content', 'seo', 'Text content', s.wordCount < 250 ? 'warn' : 'pass', `About ${s.wordCount.toLocaleString('en-GB')} words of main text in the page source${s.wordCount < 250 ? '. Thin pages often struggle to rank; content loaded by JavaScript is not counted here' : ''}.`);
  add('links', 'seo', 'Internal links', s.internalLinks ? 'pass' : 'warn', `${s.internalLinks} internal and ${s.externalLinks} external links.`);

  add('https', 'technical', 'HTTPS', r.finalUrl.startsWith('https:') ? 'pass' : 'fail', r.finalUrl.startsWith('https:') ? `Served securely${hsts ? ' with HSTS' : ''}.` : 'The page is not served over HTTPS.');
  add('status', 'technical', 'Response', r.status === 200 ? 'pass' : 'fail', `HTTP ${r.status}${r.redirects.length ? ` after ${r.redirects.length} redirect${r.redirects.length > 1 ? 's' : ''}` : ''}.`);
  if (r.redirects.length > 1) add('redirects', 'technical', 'Redirect chain', 'warn', `${r.redirects.length} redirects before the final page. Each hop adds delay.`);
  add('robots', 'technical', 'robots.txt', !r.robotsTxt.found ? 'warn' : r.robotsTxt.blocksAll ? 'fail' : 'pass',
    !r.robotsTxt.found ? 'No robots.txt found.' : r.robotsTxt.blocksAll ? 'robots.txt blocks all crawlers from the whole site.' : 'Found, and it does not block the whole site.');
  add('sitemap', 'technical', 'XML sitemap', r.sitemap.found ? 'pass' : 'warn', r.sitemap.found ? `Found at ${r.sitemap.url}` : 'No sitemap found at /sitemap.xml or in robots.txt.');
  add('viewport', 'technical', 'Mobile viewport', s.viewport ? 'pass' : 'fail', s.viewport ? 'Viewport meta tag present.' : 'No viewport meta tag: the page may not display properly on phones.');
  add('compression', 'technical', 'Compression', compressed ? 'pass' : 'warn', compressed ? 'HTML is compressed.' : 'HTML is not compressed (gzip or Brotli), so it downloads more slowly.');
  add('ttfb', 'technical', 'Server response time', r.responseMs > 1800 ? 'warn' : 'pass', `${r.responseMs.toLocaleString('en-GB')} ms for the page to start responding to our check.`);
  add('hreflang', 'technical', 'Hreflang', 'info', r.seo.hreflangCount ? `${r.seo.hreflangCount} language alternates declared.` : 'None declared (only needed for multi-language or multi-country sites).');

  add('og', 'social', 'Open Graph tags', s.ogTitle && s.ogImage ? 'pass' : s.ogTitle || s.ogImage ? 'warn' : 'warn',
    s.ogTitle && s.ogImage ? 'Title and image set for social sharing.' : 'Incomplete: links shared on social platforms and messaging apps may show a plain preview.');
  add('favicon', 'social', 'Favicon', s.favicon ? 'pass' : 'info', s.favicon ? 'Favicon declared.' : 'No favicon declared in the page head.');
  return c;
}

// ---------- page part ----------

async function pageReport(target: URL, opts: SnapshotOptions): Promise<PageReport> {
  const t0 = Date.now();
  const { res, finalUrl, redirects } = await safeFetch(target, opts);
  const responseMs = Date.now() - t0;
  const type = res.headers.get('content-type') ?? '';
  if (!/html|xml|text\/plain/i.test(type) && type) { try { await res.body?.cancel(); } catch { /* ignore */ } throw new SnapshotError('not_html'); }
  const html = await readLimited(res);
  const seo = analyseHtml(html, finalUrl, res.headers);

  const origin = finalUrl.origin;
  const robotsTxt = { found: false, blocksAll: false, sitemaps: [] as string[] };
  const sitemap = { found: false, url: null as string | null };
  try {
    const r = await safeFetch(new URL('/robots.txt', origin), opts, {}, 3);
    if (r.res.ok && /text\/plain/i.test(r.res.headers.get('content-type') ?? 'text/plain')) {
      const txt = (await readLimited(r.res, 200_000));
      if (!/<html/i.test(txt.slice(0, 500))) {
        robotsTxt.found = true;
        robotsTxt.sitemaps = Array.from(txt.matchAll(/^\s*sitemap:\s*(\S+)/gim)).map((m) => m[1]).slice(0, 5);
        // Blocks all: a "User-agent: *" group containing "Disallow: /" with nothing after the slash.
        for (const group of txt.split(/\n(?=\s*user-agent:)/i)) {
          if (/user-agent:\s*\*/i.test(group) && /^\s*disallow:\s*\/\s*$/im.test(group) && !/^\s*allow:\s*\/\S/im.test(group)) robotsTxt.blocksAll = true;
        }
      }
    } else { try { await r.res.body?.cancel(); } catch { /* ignore */ } }
  } catch { /* robots unreachable */ }
  for (const candidate of [...robotsTxt.sitemaps, new URL('/sitemap.xml', origin).href, new URL('/sitemap_index.xml', origin).href].slice(0, 3)) {
    try {
      const u = normaliseTarget(candidate);
      if (!u) continue;
      const r = await safeFetch(u, opts, {}, 3);
      const head = r.res.ok ? (await readLimited(r.res, 4000)) : '';
      if (!r.res.ok) { try { await r.res.body?.cancel(); } catch { /* ignore */ } }
      if (/<(urlset|sitemapindex)\b/i.test(head)) { sitemap.found = true; sitemap.url = r.finalUrl.href; break; }
    } catch { /* try next */ }
  }

  const platform = PLATFORMS.find(([, re]) => re.test(html))?.[0] ?? null;
  const tags = detectTags(html, 'source');
  const consentTool = CONSENT.find(([, re]) => re.test(html))?.[0] ?? null;
  const base: Omit<PageReport, 'checks'> = {
    url: target.href, finalUrl: finalUrl.href, status: res.status, redirects, responseMs, htmlBytes: new TextEncoder().encode(html).length,
    platform, seo: { ...seo }, robotsTxt, sitemap, tags, consentTool,
  };
  const compressed = /gzip|br|deflate|zstd/i.test(res.headers.get('content-encoding') ?? '');
  const hsts = !!res.headers.get('strict-transport-security');
  return { ...base, checks: buildChecks(base, compressed, hsts) };
}

// ---------- speed part (PageSpeed Insights) ----------

type Json = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
export function parsePsi(data: Json, strategy: 'mobile' | 'desktop'): SpeedReport {
  const lh: Json = data.lighthouseResult ?? {};
  const cat = (k: string) => (typeof lh.categories?.[k]?.score === 'number' ? Math.round(lh.categories[k].score * 100) : null);
  const a: Json = lh.audits ?? {};
  const metric = (k: string): Metric => ({ value: typeof a[k]?.numericValue === 'number' ? a[k].numericValue : null, display: a[k]?.displayValue ?? null, score: typeof a[k]?.score === 'number' ? a[k].score : null });
  const pickField = (src: Json | undefined) => {
    const m: Json | undefined = src?.metrics;
    if (!m) return null;
    const f = (k: string) => (m[k] ? { p75: Number(m[k].percentile), category: String(m[k].category ?? '') } : undefined);
    const out = { lcp: f('LARGEST_CONTENTFUL_PAINT_MS'), inp: f('INTERACTION_TO_NEXT_PAINT'), cls: f('CUMULATIVE_LAYOUT_SHIFT_SCORE') };
    return out.lcp || out.inp || out.cls ? out : null;
  };
  const pageField = data.loadingExperience?.id && data.loadingExperience?.origin_fallback !== true ? pickField(data.loadingExperience) : null;
  const originField = pageField ? null : pickField(data.originLoadingExperience);
  const shot = a['final-screenshot']?.details?.data;
  const items: Json[] = a['network-requests']?.details?.items ?? [];
  const opportunities = Object.values(a)
    .filter((x: Json) => x?.details?.type === 'opportunity' && (x.score ?? 1) < 0.9)
    .map((x: Json) => ({ title: String(x.title), savingsMs: Math.round(Number(x.details.overallSavingsMs ?? x.metricSavings?.LCP ?? 0)) }))
    .filter((o) => o.savingsMs > 0)
    .sort((p, q) => q.savingsMs - p.savingsMs)
    .slice(0, 5);
  return {
    strategy,
    scores: { performance: cat('performance'), seo: cat('seo'), accessibility: cat('accessibility'), bestPractices: cat('best-practices') },
    lab: { fcp: metric('first-contentful-paint'), lcp: metric('largest-contentful-paint'), tbt: metric('total-blocking-time'), cls: metric('cumulative-layout-shift'), si: metric('speed-index') },
    field: pageField ? { scope: 'page', ...pageField } : originField ? { scope: 'origin', ...originField } : null,
    screenshot: typeof shot === 'string' && /^data:image\/(jpeg|webp|png);base64,[A-Za-z0-9+/=]+$/.test(shot) && shot.length < 600_000 ? shot : null,
    weightBytes: typeof a['total-byte-weight']?.numericValue === 'number' ? Math.round(a['total-byte-weight'].numericValue) : null,
    requests: items.length || null,
    opportunities,
    runtimeTags: detectTags(items.map((i) => String(i.url ?? '')).join('\n'), 'network'),
  };
}

async function speedReport(target: URL, strategy: 'mobile' | 'desktop', opts: SnapshotOptions): Promise<SpeedReport> {
  const f = opts.fetchImpl ?? fetch;
  const q = new URLSearchParams({ url: target.href, strategy });
  ['PERFORMANCE', 'SEO', 'ACCESSIBILITY', 'BEST_PRACTICES'].forEach((c) => q.append('category', c));
  if (opts.psiKey) q.set('key', opts.psiKey);
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), PSI_TIMEOUT);
  let res: Response;
  try { res = await f(`https://www.googleapis.com/pagespeedonline/v5/runPagespeed?${q}`, { signal: ctrl.signal }); }
  catch (e) { throw new SnapshotError((e as Error).name === 'AbortError' ? 'speed_timeout' : 'speed_unavailable'); }
  finally { clearTimeout(timer); }
  if (res.status === 429) throw new SnapshotError('speed_quota');
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new SnapshotError(/FAILED_DOCUMENT_REQUEST|ERRORED_DOCUMENT_REQUEST|NOT_HTML|NO_FCP/i.test(body) ? 'speed_page_failed' : 'speed_unavailable');
  }
  return parsePsi((await res.json()) as Json, strategy);
}

// ---------- handler ----------

const MESSAGES: Record<string, string> = {
  invalid_url: 'Enter a public website address, such as yourcompany.co.uk.',
  blocked_target: 'That address can’t be checked. Enter a public website address.',
  timeout: 'The site took too long to respond.',
  unreachable: 'We couldn’t reach that website. Check the address and try again.',
  too_many_redirects: 'The site redirected too many times.',
  not_html: 'That address doesn’t return a web page.',
  rate_limited: 'You’ve run several checks in a short time. Please wait a few minutes.',
  speed_quota: 'The speed test is busy right now. Your request still reaches us, and we run a full speed test as part of the audit.',
  speed_timeout: 'The speed test took too long. We run a full speed test as part of the audit.',
  speed_page_failed: 'Google’s speed test couldn’t load the page. That can happen when a site blocks automated visits.',
  speed_unavailable: 'The speed test isn’t available right now. We run a full speed test as part of the audit.',
};

export async function handleSnapshot(request: Request, opts: SnapshotOptions): Promise<Response> {
  const q = new URL(request.url).searchParams;
  const part = q.get('part') === 'speed' ? 'speed' : 'page';
  const strategy = q.get('strategy') === 'desktop' ? 'desktop' : 'mobile';
  const target = normaliseTarget(q.get('url') ?? '');
  if (!target) return json({ ok: false, error: 'invalid_url', message: MESSAGES.invalid_url }, 400);
  const key = `${part}:${strategy}:${target.href}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_MS) return json(hit.body);
  if (limited(`${part}:${opts.clientIp}`, (opts.rateMax ?? 10) * (part === 'speed' ? 2 : 1))) {
    return json({ ok: false, error: 'rate_limited', message: MESSAGES.rate_limited }, 429);
  }
  try {
    const data = part === 'page' ? await pageReport(target, opts) : await speedReport(target, strategy, opts);
    const body = { ok: true, part, checkedAt: new Date().toISOString(), data };
    cache.set(key, { at: Date.now(), body });
    if (cache.size > 300) cache.delete(cache.keys().next().value!);
    return json(body);
  } catch (e) {
    const code = e instanceof SnapshotError ? e.code : 'unreachable';
    if (!(e instanceof SnapshotError)) console.error('[snapshot]', (e as Error).message);
    return json({ ok: false, error: code, message: MESSAGES[code] ?? MESSAGES.unreachable }, code === 'blocked_target' ? 400 : 502);
  }
}
