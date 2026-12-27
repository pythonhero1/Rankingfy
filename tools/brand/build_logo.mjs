// Builds the Rankingfy brand files into public/ and public/brand/.
// Source: the owner-supplied "Rankingfy.com" logo, where the crowned R is also the first letter of the wordmark
// (tools/brand/rankingfy-logo-source-light.png and -dark.png), traced into vector layers in
// tools/brand/logo-paths.json (crown, R mark, "ankingfy", ".com"; pixel coordinates).
// Run: node tools/brand/build_logo.mjs   (PNG export needs Playwright with Chrome)
import { readFileSync, writeFileSync, rmSync, readdirSync } from 'node:fs';
import { chromium } from '@playwright/test';

const L = JSON.parse(readFileSync(new URL('./logo-paths.json', import.meta.url), 'utf8'));
const round = (d) => d.replace(/-?\d+\.\d+/g, (n) => String(Math.round(+n * 10) / 10));
const P = Object.fromEntries(Object.entries(L.paths).map(([k, d]) => [k, round(d)]));

// Brand colours: blue and gold as recorded for the mark; ink, and the lighter blue for dark surfaces, measured from the owner's files.
const BLUE = '#0036FA', GOLD = '#F79F01', INK = '#041028', BLUE_ON_DARK = '#568AFF', WHITE = '#FFFFFF';
const path = (fill, d) => `<path fill="${fill}" fill-rule="evenodd" d="${d}"/>`;

const svg = (vb, body, w, h) => `<svg xmlns="http://www.w3.org/2000/svg"${w ? ` width="${w}" height="${h}"` : ''} viewBox="${vb}" role="img" aria-label="Rankingfy"><title>Rankingfy</title>${body}</svg>\n`;

// Full lockup (crown + R + "Rankingfy" + ".com"), tight to the artwork.
const [x0, y0, x1, y1] = L.box;
const LOCKUP = `${x0} ${y0} ${x1 - x0} ${y1 - y0}`;
const lockup = (blue, word) => path(GOLD, P.gold) + path(blue, P.mark) + path(word, P.ink) + path(blue, P.dotcom);

// Mark only (crown + R), tight, and centred on a 128 square for icons.
const mb = [Math.min(L.bbox.gold[0], L.bbox.mark[0]), Math.min(L.bbox.gold[1], L.bbox.mark[1]), Math.max(L.bbox.gold[2], L.bbox.mark[2]), Math.max(L.bbox.gold[3], L.bbox.mark[3])];
const MARK = `${mb[0]} ${mb[1]} ${mb[2] - mb[0]} ${mb[3] - mb[1]}`;
const markGlyphs = path(GOLD, P.gold) + path(BLUE, P.mark);
const iconBody = (bg, rx = 25, markHeight = 104) => {
  const s = markHeight / (mb[3] - mb[1]);
  const tx = (128 - (mb[2] - mb[0]) * s) / 2 - mb[0] * s, ty = (128 - (mb[3] - mb[1]) * s) / 2 - mb[1] * s;
  return `${bg ? `<rect width="128" height="128"${rx ? ` rx="${rx}"` : ''} fill="${bg}"/>` : ''}<g transform="translate(${tx.toFixed(2)} ${ty.toFixed(2)}) scale(${s.toFixed(5)})">${markGlyphs}</g>`;
};

const files = {
  // Paper surfaces: ink wordmark, brand blue.
  'brand/rankingfy-logo-light.svg': svg(LOCKUP, lockup(BLUE, INK)),
  // Dark surfaces: white wordmark, lighter blue so the R and ".com" stay legible.
  'brand/rankingfy-logo-dark.svg': svg(LOCKUP, lockup(BLUE_ON_DARK, WHITE)),
  'brand/rankingfy-mark.svg': svg(MARK, markGlyphs),
  'brand/rankingfy-icon.svg': svg('0 0 128 128', iconBody(WHITE)),
};
files['favicon.svg'] = files['brand/rankingfy-icon.svg'];
files['logo.svg'] = files['brand/rankingfy-icon.svg'];

for (const f of readdirSync('public/brand')) if (!files[`brand/${f}`]) rmSync(`public/brand/${f}`);
for (const [p, c] of Object.entries(files)) writeFileSync(`public/${p}`, c);

// Raster fallbacks: 32px favicon (mark fills more of the tile), Apple touch icon (square, iOS rounds it), 512px logo for structured data.
const pngs = [
  ['favicon-32.png', 32, iconBody(WHITE, 25, 112), true],
  ['apple-touch-icon.png', 180, iconBody(WHITE, 0), false],
  ['brand/rankingfy-icon-512.png', 512, iconBody(WHITE, 0), false],
];
const b = await chromium.launch({ channel: 'chrome' });
for (const [p, size, body, transparent] of pngs) {
  const page = await b.newPage({ viewport: { width: size, height: size } });
  await page.setContent(`<style>html,body{margin:0;background:transparent}</style>${svg('0 0 128 128', body, size, size)}`);
  await page.screenshot({ path: `public/${p}`, omitBackground: transparent });
  await page.close();
}
await b.close();
console.log('Brand files written:', [...Object.keys(files), ...pngs.map((x) => x[0])].join(', '));
