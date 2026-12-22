// Builds the Rankingfy brand files (crowned R mark) into public/ and public/brand/.
// Source: the owner-supplied mark (tools/brand/rankingfy-mark-source.svg, 128×128 on a white tile).
// Run: node tools/brand/build_logo.mjs   (PNG export needs Playwright with Chrome)
import { readFileSync, writeFileSync, rmSync, readdirSync } from 'node:fs';
import { chromium } from '@playwright/test';

const BLUE = '#0036FA', GOLD = '#F79F01', INK = '#19253A', WHITE = '#FFFFFF';
const CROWN = 'M46 37.8 41.3 24.2A3.3 3.3 0 1 1 46.3 20.4L55 24.2 60.9 14.4A3.4 3.4 0 1 1 67.1 14.4L73 24.2 81.7 20.4A3.3 3.3 0 1 1 86.7 24.2L82 37.8Q64 28.2 46 37.8Z';
const R = 'M31.5 115V67A31.5 31.5 0 1 1 81.6 92.42L97.4 115H76.6L64.1 98.48Q56 98.8 49 95.22V115Z M82 67A19 19 0 1 0 44 67A19 19 0 1 0 82 67Z';
const glyphs = `<path fill="${GOLD}" d="${CROWN}"/><path fill="${BLUE}" fill-rule="evenodd" d="${R}"/>`;
const CROP = '30.5 10 68 106'; // tight box around crown + R
const markW = (h) => +(h * 68 / 106).toFixed(2);

// Outlined "Rankingfy" wordmark (Bricolage Grotesque, from tools/brand/outline_wordmark.py), kept from the earlier lockup.
const WORD = readFileSync(new URL('./wordmark-path.txt', import.meta.url), 'utf8').trim();

const svg = (vb, body, w, h) => `<svg xmlns="http://www.w3.org/2000/svg"${w ? ` width="${w}" height="${h}"` : ''} viewBox="${vb}" role="img" aria-label="Rankingfy"><title>Rankingfy</title>${body}</svg>\n`;
const tile = (rx = 25) => `<rect width="128" height="128" rx="${rx}" fill="${WHITE}"/>`;

const files = {
  'brand/rankingfy-icon.svg': svg('0 0 128 128', tile() + glyphs),
  'brand/rankingfy-mark.svg': svg(CROP, glyphs),
  // Paper surfaces: bare mark + ink wordmark
  'brand/rankingfy-logo-light.svg': svg('0 0 180.69 48', `<svg x="0" y="0" width="${markW(48)}" height="48" viewBox="${CROP}">${glyphs}</svg><path transform="translate(37.23 34.56)" fill="${INK}" d="${WORD}"/>`),
  // Dark surfaces: mark on its white tile + white wordmark
  'brand/rankingfy-logo-dark.svg': svg('0 0 199.46 48', `<svg x="0" y="0" width="48" height="48" viewBox="0 0 128 128">${tile()}${glyphs}</svg><path transform="translate(56 34.56)" fill="${WHITE}" d="${WORD}"/>`),
};
files['favicon.svg'] = files['brand/rankingfy-icon.svg'];
files['logo.svg'] = files['brand/rankingfy-icon.svg'];

for (const f of readdirSync('public/brand')) if (!files[`brand/${f}`]) rmSync(`public/brand/${f}`);
for (const [p, c] of Object.entries(files)) writeFileSync(`public/${p}`, c);

// Raster fallbacks: 32px favicon, Apple touch icon (square, iOS rounds it), 512px logo for structured data.
const pngs = [
  ['favicon-32.png', 32, tile() + glyphs, true],
  ['apple-touch-icon.png', 180, `<rect width="128" height="128" fill="${WHITE}"/>` + glyphs, false],
  ['brand/rankingfy-icon-512.png', 512, `<rect width="128" height="128" fill="${WHITE}"/>` + glyphs, false],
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
