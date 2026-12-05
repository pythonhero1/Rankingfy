/**
 * Cloudflare Pages Function for POST /api/lead/ (same contract as the Node endpoint).
 * Destination, in order of preference:
 *   1. LEAD_WEBHOOK_URL (+ LEAD_WEBHOOK_TOKEN) environment variables → owner's CRM/webhook
 *   2. A KV namespace bound as LEADS → each lead stored under key `lead:<leadId>`
 *   3. Neither → 503 "not_configured" (the form shows its retry message; nothing is lost silently)
 */
import { handleLead, postToWebhook, type LeadStore } from '../../../src/lib/lead-core';

interface KV {
  get(key: string): Promise<string | null>;
  put(key: string, value: string, opts?: { metadata?: unknown }): Promise<void>;
}
interface Env {
  LEAD_WEBHOOK_URL?: string;
  LEAD_WEBHOOK_TOKEN?: string;
  LEAD_RATE_MAX?: string;
  LEADS?: KV;
}
interface Ctx { request: Request; env: Env }

function storeFor(env: Env): LeadStore | null {
  if (env.LEAD_WEBHOOK_URL) {
    const url = env.LEAD_WEBHOOK_URL;
    return {
      has: async (id) => (env.LEADS ? (await env.LEADS.get(`lead:${id}`)) !== null : false),
      deliver: async (record) => {
        await postToWebhook(url, env.LEAD_WEBHOOK_TOKEN, record);
        // Keep a dedupe marker (no personal data) when KV is available.
        await env.LEADS?.put(`lead:${record.leadId}`, JSON.stringify({ forwarded: true, receivedAt: record.receivedAt }));
      },
    };
  }
  if (env.LEADS) {
    const kv = env.LEADS;
    return {
      has: async (id) => (await kv.get(`lead:${id}`)) !== null,
      deliver: async (record) => {
        await kv.put(`lead:${record.leadId}`, JSON.stringify(record), {
          metadata: { formType: record.formType, source: record.source, receivedAt: record.receivedAt, stage: record.stage },
        });
      },
    };
  }
  return null;
}

export const onRequestPost = ({ request, env }: Ctx) =>
  handleLead(request, {
    store: storeFor(env),
    clientIp: request.headers.get('cf-connecting-ip') ?? 'unknown',
    rateMax: Number(env.LEAD_RATE_MAX) || 8,
  });
