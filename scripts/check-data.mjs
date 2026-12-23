// Fails fast when a content data file doesn't parse. Astro's file loader only logs YAML errors
// and can keep serving stale cached entries, so a broken file would otherwise build silently.
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { parse } from 'yaml';

const dir = path.resolve('src/content');
let failed = 0;
for (const f of readdirSync(dir).filter((f) => /\.ya?ml$/.test(f))) {
  try { parse(readFileSync(path.join(dir, f), 'utf8')); }
  catch (e) { failed++; console.error(`✗ src/content/${f}: ${e.message.split('\n')[0]}`); }
}
if (failed) { console.error(`${failed} data file(s) failed to parse.`); process.exit(1); }
console.log('Content data files parse cleanly.');
