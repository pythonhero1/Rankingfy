/**
 * Node runtime snapshot endpoint (local preview and Node hosting). Cloudflare Pages uses
 * functions/api/snapshot/index.ts instead; both share src/lib/snapshot-core.ts.
 * SNAPSHOT_FIXTURES=true serves *.snapshot-fixture.dev and its PageSpeed result from tests/fixtures/snapshot
 * so tests never depend on the internet or on a PageSpeed quota.
 */
import type { APIRoute } from 'astro';
import { lookup } from 'node:dns/promises';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { handleSnapshot, isPrivateAddress } from '@/lib/snapshot-core';

export const prerender = false;

const FIXTURES = process.env.SNAPSHOT_FIXTURES === 'true';
const FIXTURE_HOST = /(^|\.)snapshot-fixture\.dev$/;
const FIXTURE_DIR = path.resolve(process.cwd(), 'tests/fixtures/snapshot');

async function hostAllowed(hostname: string) {
  if (FIXTURES && FIXTURE_HOST.test(hostname)) return true;
  try {
    const addrs = await lookup(hostname, { all: true });
    return addrs.length > 0 && addrs.every((a) => !isPrivateAddress(a.address));
  } catch { return false; }
}

const fixtureFetch: typeof fetch = async (input, init) => {
  const url = new URL(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url);
  const send = async (file: string, type: string, status = 200, headers: Record<string, string> = {}) =>
    new Response(await readFile(path.join(FIXTURE_DIR, file)), { status, headers: { 'content-type': type, ...headers } });
  if (url.hostname === 'www.googleapis.com') {
    const target = new URL(url.searchParams.get('url')!);
    if (!FIXTURE_HOST.test(target.hostname)) return fetch(input, init);
    return send(`psi-${url.searchParams.get('strategy')}.json`, 'application/json');
  }
  if (!FIXTURE_HOST.test(url.hostname)) return fetch(input, init);
  const site = url.hostname.split('.')[0];
  if (url.pathname === '/old/') return new Response(null, { status: 301, headers: { location: '/' } });
  if (url.pathname === '/robots.txt') return send(`${site}-robots.txt`, 'text/plain').catch(() => new Response('not found', { status: 404 }));
  if (url.pathname === '/sitemap.xml') return send(`${site}-sitemap.xml`, 'application/xml').catch(() => new Response('not found', { status: 404 }));
  if (url.pathname === '/') return send(`${site}.html`, 'text/html; charset=utf-8', 200, site === 'good' ? { 'content-encoding': 'identity', 'strict-transport-security': 'max-age=31536000' } : {});
  return new Response('not found', { status: 404 });
};

export const GET: APIRoute = ({ request, clientAddress }) =>
  handleSnapshot(request, {
    clientIp: clientAddress ?? 'unknown',
    psiKey: process.env.PAGESPEED_API_KEY || undefined,
    rateMax: Number(process.env.SNAPSHOT_RATE_MAX) || 10,
    siteUrl: process.env.SITE_URL,
    hostAllowed,
    fetchImpl: FIXTURES ? fixtureFetch : undefined,
  });
