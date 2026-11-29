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
console.log(`sitemap.json: ${entries.length} stations`);
