/**
 * Runtime-neutral lead handler shared by the Node endpoint (src/pages/api/lead.ts, local and
 * Node hosting) and the Cloudflare Pages Function (functions/api/lead/index.ts).
 * Only storage differs between runtimes; validation, bot protection, dedupe and responses are identical.
 */
import { validateStep, isValidLeadId, normaliseWebsite, type FormType, type LeadInput } from './lead';

export interface LeadRecord {
  leadId: string;
  stage: 'received';
  formType: FormType;
  source: string;
  receivedAt: string;
  fields: Record<string, string | boolean | undefined>;
  attribution: unknown;
  /** Summary of the instant snapshot the visitor ran before requesting an audit, if any. */
  snapshot?: unknown;
}

export interface LeadStore {
  /** True when this lead ID was already stored (duplicate submit or retry). */
  has(leadId: string): Promise<boolean>;
  /** Persist or forward the lead. Throw to signal a retryable delivery failure. */
  deliver(record: LeadRecord): Promise<void>;
}

export interface HandlerOptions {
  store: LeadStore | null;
  clientIp: string;
  rateMax?: number;
  /** Test hook: website or email containing this marker forces a delivery failure. */
  failMarker?: RegExp;
}

const MIN_FILL_MS = 1500;
const RATE_WINDOW_MS = 60_000;
const hits = new Map<string, number[]>();

function rateLimited(ip: string, max: number) {
  const now = Date.now();
  const list = (hits.get(ip) ?? []).filter((t) => now - t < RATE_WINDOW_MS);
  list.push(now);
  hits.set(ip, list);
  return list.length > max;
}

async function parse(request: Request): Promise<{ data: Partial<LeadInput>; wantsHtml: boolean }> {
  const type = request.headers.get('content-type') ?? '';
  if (type.includes('application/json')) {
    return { data: (await request.json()) as Partial<LeadInput>, wantsHtml: false };
  }
  const fd = await request.formData();
  const get = (k: string) => (fd.get(k) ?? '').toString();
  return {
    wantsHtml: true,
    data: {
      formType: get('formType') as FormType, leadId: get('leadId'), source: get('source'),
      website: get('website'), goal: get('goal'), details: get('details'), name: get('name'),
      email: get('email'), company: get('company'), market: get('market'), message: get('message'),
      consent: get('consent') === 'yes', attribution: get('attribution'), snapshot: get('snapshot') || undefined,
      startedAt: Number(get('startedAt')) || undefined, fax: get('fax'),
    },
  };
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

function htmlPage(title: string, body: string, status: number) {
  return new Response(
    `<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${title} | Rankingfy</title>
<style>body{font-family:system-ui,sans-serif;background:#F5F8FC;color:#19253A;max-width:40rem;margin:4rem auto;padding:0 1.25rem;line-height:1.6}a{color:#2556cc}li{margin:.3rem 0}</style></head>
<body><h1>${title}</h1>${body}<p><a href="javascript:history.back()">Go back to the form</a> · <a href="/">Rankingfy home</a></p></body></html>`,
    { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } },
  );
}

const redirect = (request: Request, path: string) =>
  new Response(null, { status: 303, headers: { location: new URL(path, request.url).href, 'cache-control': 'no-store' } });

export async function handleLead(request: Request, opts: HandlerOptions): Promise<Response> {
  let parsed;
  try { parsed = await parse(request); } catch { return json({ ok: false, error: 'bad_request' }, 400); }
  const { data, wantsHtml } = parsed;
  const formType: FormType = (['audit', 'contact', 'newsletter'] as const).includes(data.formType as FormType)
    ? (data.formType as FormType) : 'audit';
  const thankYou = (leadId: string) => redirect(request, `/thank-you/?type=${formType}&ref=${encodeURIComponent(leadId)}`);

  // Bot protection: honeypot and minimum fill time. Bots receive a neutral success without storage.
  const tooFast = data.startedAt && Date.now() - Number(data.startedAt) < MIN_FILL_MS;
  if ((data.fax && data.fax.trim()) || tooFast) {
    const fakeId = isValidLeadId(data.leadId) ? data.leadId : 'filtered';
    return wantsHtml ? thankYou(fakeId) : json({ ok: true, leadId: fakeId, stage: 'received' });
  }

  if (rateLimited(opts.clientIp || 'unknown', opts.rateMax ?? 8)) {
    return wantsHtml
      ? htmlPage('Too many attempts', '<p>Please wait a minute and try again.</p>', 429)
      : json({ ok: false, error: 'rate_limited', retryable: true }, 429);
  }

  if (!isValidLeadId(data.leadId)) data.leadId = crypto.randomUUID();
  const errors = validateStep(formType, 'all', data);
  if (Object.keys(errors).length) {
    return wantsHtml
      ? htmlPage('Please check the form', `<ul>${Object.values(errors).map((e) => `<li>${esc(e!)}</li>`).join('')}</ul>`, 422)
      : json({ ok: false, error: 'validation', fields: errors }, 422);
  }

  const leadId = data.leadId!;
  if (!opts.store) {
    console.error('[lead] no lead destination configured; set LEAD_WEBHOOK_URL or bind a LEADS KV namespace');
    return wantsHtml
      ? htmlPage('We couldn’t send that just now', '<p>Enquiries are not yet connected on this preview. Please try again later.</p>', 503)
      : json({ ok: false, error: 'not_configured', retryable: true, leadId }, 503);
  }

  try {
    if (await opts.store.has(leadId)) {
      // Duplicate submit (double click, retry after a slow response): acknowledge without a second record.
      return wantsHtml ? thankYou(leadId) : json({ ok: true, leadId, stage: 'received', duplicate: true });
    }
  } catch { /* if the duplicate check fails, continue: the destination dedupes by idempotency key */ }

  let attribution: unknown = null;
  try { attribution = data.attribution ? JSON.parse(String(data.attribution).slice(0, 4000)) : null; } catch { attribution = null; }
  let snapshot: unknown;
  try { snapshot = data.snapshot && String(data.snapshot).length <= 6000 ? JSON.parse(String(data.snapshot)) : undefined; } catch { snapshot = undefined; }

  const record: LeadRecord = {
    leadId,
    stage: 'received',
    formType,
    source: String(data.source || 'unknown').slice(0, 120),
    receivedAt: new Date().toISOString(),
    fields: {
      website: data.website ? normaliseWebsite(data.website) ?? undefined : undefined,
      goal: data.goal || undefined,
      details: data.details?.trim() || undefined,
      name: data.name?.trim() || undefined,
      email: data.email!.trim().toLowerCase(),
      company: data.company?.trim() || undefined,
      market: data.market || undefined,
      message: data.message?.trim() || undefined,
      consent: true,
    },
    attribution,
    ...(snapshot ? { snapshot } : {}),
  };

  try {
    if (opts.failMarker?.test(`${data.website} ${data.email}`)) throw new Error('fixture failure requested');
    await opts.store.deliver(record);
  } catch (err) {
    console.error('[lead] delivery failed', leadId, (err as Error).message);
    return wantsHtml
      ? htmlPage('We couldn’t send that just now', '<p>Your request was not delivered. Please go back and try again in a moment.</p>', 503)
      : json({ ok: false, error: 'delivery_failed', retryable: true, leadId }, 503);
  }

  return wantsHtml ? thankYou(leadId) : json({ ok: true, leadId, stage: 'received' });
}

/** Forwards a lead to the owner's CRM/webhook with the lead ID as idempotency key. */
export async function postToWebhook(url: string, token: string | undefined, record: LeadRecord) {
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      'idempotency-key': record.leadId,
    },
    body: JSON.stringify(record),
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`webhook ${res.status}`);
}
