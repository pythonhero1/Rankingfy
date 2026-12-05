// Lab proxy for Core Web Vitals using installed Chrome: Pixel 7 emulation, 4x CPU slowdown,
// throttled network (~1.6 Mbps down, 150 ms RTT). Reports LCP, CLS, transfer size per page.
import { chromium, devices } from '@playwright/test';
const base = process.argv[2] || 'http://localhost:4321';
const paths = process.argv.slice(3).length ? process.argv.slice(3) : ['/', '/locations/london/', '/services/technical-seo/', '/ai-search/aeo/', '/ai-search/geo/', '/seo-audit/', '/campaigns/london-seo-audit/'];
const browser = await chromium.launch({ channel: 'chrome' });
console.log('page'.padEnd(32), 'LCP(ms)'.padStart(8), 'CLS'.padStart(7), 'KB'.padStart(7), 'LCP element');
for (const p of paths) {
  const ctx = await browser.newContext({ ...devices['Pixel 7'] });
  await ctx.addInitScript(() => {
    localStorage.setItem('rf_consent_v1', 'denied');
    window.__cls = 0; window.__lcp = 0; window.__lcpEl = '';
    new PerformanceObserver((l) => l.getEntries().forEach((e) => { if (!e.hadRecentInput) window.__cls += e.value; })).observe({ type: 'layout-shift', buffered: true });
    new PerformanceObserver((l) => { const e = l.getEntries().at(-1); window.__lcp = e.startTime; window.__lcpEl = e.element ? e.element.tagName + '.' + String(e.element.className).slice(0, 30) : ''; }).observe({ type: 'largest-contentful-paint', buffered: true });
  });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  let bytes = 0;
  cdp.on('Network.loadingFinished', (e) => { bytes += e.encodedDataLength; });
  await page.goto(base + p, { waitUntil: 'load' });
  await page.waitForTimeout(2500);
  await page.mouse.wheel(0, 3000); await page.waitForTimeout(1500); // include below-fold shifts
  const r = await page.evaluate(() => ({ lcp: window.__lcp, cls: window.__cls, el: window.__lcpEl }));
  console.log(p.padEnd(32), String(Math.round(r.lcp)).padStart(8), r.cls.toFixed(3).padStart(7), String(Math.round(bytes / 1024)).padStart(7), r.el);
  await ctx.close();
}
await browser.close();
