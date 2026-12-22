/**
 * Cloudflare Pages Function for GET /api/snapshot/ (same contract as the Node endpoint).
 * Set PAGESPEED_API_KEY as an encrypted environment variable in the Pages dashboard for the speed test,
 * scores and site preview. Without it, Google's shared keyless quota is usually exhausted.
 */
import { handleSnapshot } from '../../../src/lib/snapshot-core';

interface Env { PAGESPEED_API_KEY?: string; SNAPSHOT_RATE_MAX?: string; SITE_URL?: string }
interface Ctx { request: Request; env: Env }

export const onRequestGet = ({ request, env }: Ctx) =>
  handleSnapshot(request, {
    clientIp: request.headers.get('cf-connecting-ip') ?? 'unknown',
    psiKey: env.PAGESPEED_API_KEY || undefined,
    rateMax: Number(env.SNAPSHOT_RATE_MAX) || 10,
    siteUrl: env.SITE_URL,
  });
