// Renders the default Open Graph image (1200×630) from an original HTML card.
import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';
// Uses the outlined brand logo from public/brand so the card matches the site header.
const logo = readFileSync('public/brand/rankingfy-logo-dark.svg', 'utf8').replace('<svg ', '<svg height="56" ');
// Embed the site's own font files so the card looks the same on any machine, whatever fonts are installed.
const font = (family, file) => `@font-face{font-family:"${family}";font-weight:100 900;src:url(data:font/woff2;base64,${readFileSync(`node_modules/@fontsource-variable/${file}`).toString('base64')}) format("woff2")}`;
const html = `<!doctype html><html><head><style>
${font('Bricolage Grotesque', 'bricolage-grotesque/files/bricolage-grotesque-latin-wght-normal.woff2')}
${font('Inter', 'inter/files/inter-latin-wght-normal.woff2')}
body{margin:0;width:1200px;height:630px;background:#0A1324;color:#fff;font-family:"Bricolage Grotesque",system-ui,sans-serif;position:relative;overflow:hidden}
.grid{position:absolute;inset:0;background-image:linear-gradient(rgba(255,255,255,.05) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.05) 1px,transparent 1px);background-size:48px 48px}
.glow{position:absolute;right:-200px;top:-200px;width:700px;height:700px;border-radius:50%;background:rgba(86,138,255,.22);filter:blur(80px)}
.c{position:absolute;left:80px;top:90px;right:80px}
.logo{display:flex;align-items:center;gap:16px;font-size:36px;font-weight:600;letter-spacing:-1px}
h1{font-size:84px;line-height:1.02;letter-spacing:-3px;margin:70px 0 0;font-weight:650}
h1 span{color:#61E3BA}
p{font-family:Inter,system-ui,sans-serif;color:#B9C6DC;font-size:28px;margin-top:28px}
</style></head><body><div class="grid"></div><div class="glow"></div><div class="c">
<div class="logo">${logo}</div>
<h1>Be found in search.<br><span>Be cited in answers.</span></h1>
<p>SEO and AI search for London, the UK and worldwide</p></div></body></html>`;
const b = await chromium.launch({ channel: 'chrome' });
const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
await p.setContent(html);
await p.evaluate(() => document.fonts.ready);
await p.screenshot({ path: 'public/og-default.png' });
await b.close();
console.log('public/og-default.png written');
