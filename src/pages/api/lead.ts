/**
 * Node runtime lead endpoint (local preview and Node hosting). Cloudflare Pages uses
 * functions/api/lead/index.ts instead; both share src/lib/lead-core.ts.
 */
import type { APIRoute } from 'astro';
import { appendFile, mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { handleLead, postToWebhook, type LeadStore } from '@/lib/lead-core';

export const prerender = false;

const FIXTURE_DIR = path.resolve(process.cwd(), '.data');
const FIXTURE_FILE = path.join(FIXTURE_DIR, 'leads.jsonl');
const seen = new Set<string>();
let loaded = false;

async function loadFixtureIds() {
  if (loaded) return;
  loaded = true;
  try {
    const raw = await readFile(FIXTURE_FILE, 'utf8');
    raw.split('\n').filter(Boolean).forEach((line) => { try { seen.add(JSON.parse(line).leadId); } catch { /* skip */ } });
  } catch { /* no fixture yet */ }
}

const store: LeadStore = {
  async has(id) { await loadFixtureIds(); return seen.has(id); },
  async deliver(record) {
    const webhook = process.env.LEAD_WEBHOOK_URL;
    if (webhook) await postToWebhook(webhook, process.env.LEAD_WEBHOOK_TOKEN, record);
    else {
      if (process.env.LEAD_FIXTURE_FAIL === 'true') throw new Error('fixture failure requested');
      await mkdir(FIXTURE_DIR, { recursive: true });
      await appendFile(FIXTURE_FILE, JSON.stringify(record) + '\n', 'utf8');
    }
    seen.add(record.leadId);
  },
};

export const POST: APIRoute = ({ request, clientAddress }) =>
  handleLead(request, {
    store,
    clientIp: clientAddress ?? 'unknown',
    rateMax: Number(process.env.LEAD_RATE_MAX) || 8,
    failMarker: process.env.LEAD_WEBHOOK_URL ? undefined : /fail\.fixture\.test/i,
  });
