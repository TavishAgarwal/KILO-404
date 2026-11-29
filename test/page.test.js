// blaze C3/C5: the 404 page preloads every module, carries a fresh inline sitemap, and the
// service worker precaches every module. Catches "added a module, forgot the list".
import { it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const pub = new URL('../public/', import.meta.url);
const html = readFileSync(new URL('404.html', pub), 'utf8');
const modules = readdirSync(new URL('assets/404/', pub)).filter((f) => f.endsWith('.js')).map((f) => `/assets/404/${f}`);

it('404.html modulepreloads every module', () => {
  const pre = [...html.matchAll(/rel="modulepreload" href="([^"]+)"/g)].map((m) => m[1]).sort();
  assert.deepEqual(pre, [...modules].sort());
});
it('inline sitemap equals assets/sitemap.json (run npm run sitemap)', () => {
  const inline = JSON.parse(html.match(/<script type="application\/json" id="sitemap">([\s\S]*?)<\/script>/)[1]);
  assert.deepEqual(inline, JSON.parse(readFileSync(new URL('assets/sitemap.json', pub), 'utf8')));
});
it('sw.js precaches every module', () => {
  const sw = readFileSync(new URL('sw.js', pub), 'utf8');
  for (const m of modules) assert.ok(sw.includes(`'${m}'`), m);
});
