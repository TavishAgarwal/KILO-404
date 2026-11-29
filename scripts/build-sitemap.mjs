// Builds public/assets/sitemap.json from the station pages (title + kilo:callsign + kilo:freq meta).
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../public/', import.meta.url));

async function* htmlFiles(dir) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) yield* htmlFiles(p);
    else if (e.name.endsWith('.html') && e.name !== '404.html') yield p;
  }
}

const meta = (html, name) => html.match(new RegExp(`<meta name="${name}" content="([^"]*)"`))?.[1] ?? '';
const entries = [];
for await (const file of htmlFiles(ROOT)) {
  const html = await readFile(file, 'utf8');
  let path = '/' + relative(ROOT, file).replace(/\\/g, '/').replace(/(index)?\.html$/, '');
  path = path.replace(/\/$/, '') || '/';
  const title = (html.match(/<title>([^<·]*)/)?.[1] ?? path).trim();
  entries.push({ path, title, callsign: meta(html, 'kilo:callsign'), freq: Number(meta(html, 'kilo:freq')) });
}
entries.sort((a, b) => a.freq - b.freq);
await writeFile(join(ROOT, 'assets/sitemap.json'), JSON.stringify(entries, null, 2) + '\n');
// Also inline it into the 404 page (data block, never executed). Escape "<" so no title can close the tag.
const page = join(ROOT, '404.html');
const inline = JSON.stringify(entries).replace(/</g, '\\u003c');
const html = await readFile(page, 'utf8');
const next = html.replace(/(<script type="application\/json" id="sitemap">)[\s\S]*?(<\/script>)/, (_, a, b) => a + inline + b);
if (next === html && !html.includes(inline)) throw new Error('404.html: sitemap block not found');
await writeFile(page, next);
console.log(`sitemap.json + 404.html: ${entries.length} stations`);
