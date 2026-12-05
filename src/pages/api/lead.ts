import type { APIRoute } from 'astro';
import { appendFile, mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { validateStep, isValidLeadId, normaliseWebsite, type FormType, type LeadInput } from '@/lib/lead';

export const prerender = false;

const FIXTURE_DIR = path.resolve(process.cwd(), '.data');
const FIXTURE_FILE = path.join(FIXTURE_DIR, 'leads.jsonl');
const MIN_FILL_MS = 1500;
const RATE_WINDOW_MS = 60_000;
const RATE_MAX = Number(process.env.LEAD_RATE_MAX) || 8;

const seenLeadIds = new Set<string>();
const hits = new Map<string, number[]>();
let fixtureLoaded = false;

async function loadFixtureIds() {
  if (fixtureLoaded) return;
  fixtureLoaded = true;
  try {
    const raw = await readFile(FIXTURE_FILE, 'utf8');
    raw.split('\n').filter(Boolean).forEach((line) => {
      try { seenLeadIds.add(JSON.parse(line).leadId); } catch { /* skip */ }
    });
  } catch { /* no fixture yet */ }
}

function rateLimited(ip: string) {
  const now = Date.now();
  const list = (hits.get(ip) ?? []).filter((t) => now - t < RATE_WINDOW_MS);
  list.push(now);
  hits.set(ip, list);
  return list.length > RATE_MAX;
}

async function parse(request: Request): Promise<{ data: Partial<LeadInput>; wantsHtml: boolean }> {
  const type = request.headers.get('content-type') ?? '';
  const wantsHtml = !type.includes('application/json');
  if (type.includes('application/json')) {
    return { data: (await request.json()) as Partial<LeadInput>, wantsHtml };
  }
  const fd = await request.formData();
  const get = (k: string) => (fd.get(k) ?? '').toString();
  return {
    wantsHtml,
    data: {
      formType: get('formType') as FormType, leadId: get('leadId'), source: get('source'),
      website: get('website'), goal: get('goal'), details: get('details'), name: get('name'),
      email: get('email'), company: get('company'), market: get('market'), message: get('message'),
      consent: get('consent') === 'yes', attribution: get('attribution'),
      startedAt: Number(get('startedAt')) || undefined, fax: get('fax'),
    },
  };
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
}

function htmlPage(title: string, body: string, status: number) {
  return new Response(
    `<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${title} | Rankingfy</title>
<style>body{font-family:system-ui,sans-serif;background:#F5F8FC;color:#19253A;max-width:40rem;margin:4rem auto;padding:0 1.25rem;line-height:1.6}a{color:#2556cc}li{margin:.3rem 0}</style></head>
<body><h1>${title}</h1>${body}<p><a href="javascript:history.back()">Go back to the form</a> · <a href="/">Rankingfy home</a></p></body></html>`,
    { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } },
  );
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

export const POST: APIRoute = async ({ request, clientAddress, redirect }) => {
  let parsed;
  try { parsed = await parse(request); } catch { return json({ ok: false, error: 'bad_request' }, 400); }
  const { data, wantsHtml } = parsed;
  const formType: FormType = (['audit', 'contact', 'newsletter'] as const).includes(data.formType as FormType)
    ? (data.formType as FormType) : 'audit';

  const thankYou = (leadId: string) => redirect(`/thank-you/?type=${formType}&ref=${encodeURIComponent(leadId)}`, 303);

  // Bot protection: honeypot and minimum fill time. Bots receive a neutral success without storage.
  const tooFast = data.startedAt && Date.now() - Number(data.startedAt) < MIN_FILL_MS;
  if ((data.fax && data.fax.trim()) || tooFast) {
    const fakeId = isValidLeadId(data.leadId) ? data.leadId : 'filtered';
    return wantsHtml ? thankYou(fakeId) : json({ ok: true, leadId: fakeId, stage: 'received' });
  }

  if (rateLimited(clientAddress ?? 'unknown')) {
    return wantsHtml
      ? htmlPage('Too many attempts', '<p>Please wait a minute and try again.</p>', 429)
      : json({ ok: false, error: 'rate_limited', retryable: true }, 429);
  }

  if (!isValidLeadId(data.leadId)) {
    data.leadId = crypto.randomUUID();
  }
  const errors = validateStep(formType, 'all', data);
  if (Object.keys(errors).length) {
    return wantsHtml
      ? htmlPage('Please check the form', `<ul>${Object.values(errors).map((e) => `<li>${esc(e!)}</li>`).join('')}</ul>`, 422)
      : json({ ok: false, error: 'validation', fields: errors }, 422);
  }

  await loadFixtureIds();
  const leadId = data.leadId!;
  if (seenLeadIds.has(leadId)) {
    // Duplicate submit (double click, retry after a slow response): acknowledge without a second record.
    return wantsHtml ? thankYou(leadId) : json({ ok: true, leadId, stage: 'received', duplicate: true });
  }

  let attribution: unknown = null;
  try { attribution = data.attribution ? JSON.parse(String(data.attribution).slice(0, 4000)) : null; } catch { attribution = null; }

  const record = {
    leadId,
    stage: 'received' as const,
    formType,
    source: String(data.source || 'unknown').slice(0, 120),
    receivedAt: new Date().toISOString(),
    fields: {
      website: data.website ? normaliseWebsite(data.website) : undefined,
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
  };

  const webhook = process.env.LEAD_WEBHOOK_URL;
  const fixtureFail = process.env.LEAD_FIXTURE_FAIL === 'true' || /fail\.fixture\.test/i.test(`${data.website} ${data.email}`);

  try {
    if (webhook) {
      const res = await fetch(webhook, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          ...(process.env.LEAD_WEBHOOK_TOKEN ? { authorization: `Bearer ${process.env.LEAD_WEBHOOK_TOKEN}` } : {}),
          'idempotency-key': leadId,
        },
        body: JSON.stringify(record),
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) throw new Error(`webhook ${res.status}`);
    } else {
      if (fixtureFail) throw new Error('fixture failure requested');
      await mkdir(FIXTURE_DIR, { recursive: true });
      await appendFile(FIXTURE_FILE, JSON.stringify(record) + '\n', 'utf8');
    }
  } catch (err) {
    console.error('[lead] delivery failed', leadId, (err as Error).message);
    return wantsHtml
      ? htmlPage('We couldn’t send that just now', '<p>Your request was not delivered. Please go back and try again in a moment.</p>', 503)
      : json({ ok: false, error: 'delivery_failed', retryable: true, leadId }, 503);
  }

  seenLeadIds.add(leadId);
  return wantsHtml ? thankYou(leadId) : json({ ok: true, leadId, stage: 'received' });
};

