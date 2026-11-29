// Local stand-in for Cloudflare: static files from public/, any miss -> public/404.html with
// status 404 (same as not_found_handling "404-page"), /api/intercepts kept in memory.
// Usage: npm run serve  (PORT=8787 by default). No dependencies.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateNote } from '../src/moderate.js';

const ROOT = fileURLToPath(new URL('../public/', import.meta.url));
const PORT = Number(process.env.PORT ?? 8787);
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml' };
const notes = [];
const lastPost = new Map();

async function file(p) {
  const full = normalize(join(ROOT, p));
  if (!full.startsWith(ROOT)) return null;
  try { const s = await stat(full); return s.isFile() ? full : null; } catch { return null; }
}

async function resolve(pathname) {
  if (pathname.endsWith('/')) return (await file(pathname + 'index.html'));
  return (await file(pathname)) ?? (await file(pathname + '.html'));
}

const send = (res, status, type, body) => { res.writeHead(status, { 'content-type': type, 'cache-control': 'no-store' }); res.end(body); };

createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  let pathname;
  try { pathname = decodeURIComponent(url.pathname); } catch { pathname = url.pathname; }

  if (pathname === '/api/intercepts') {
    if (req.method === 'GET') return send(res, 200, 'application/json', JSON.stringify({ intercepts: notes.slice(-20).reverse() }));
    if (req.method === 'POST') {
      let raw = ''; for await (const c of req) raw += c;
      let body; try { body = JSON.parse(raw); } catch { return send(res, 400, 'application/json', '{"error":"bad json"}'); }
      const v = validateNote(body);
      if (!v.ok) return send(res, 422, 'application/json', JSON.stringify({ error: v.error }));
      const ip = req.socket.remoteAddress;
      if (Date.now() - (lastPost.get(ip) ?? 0) < 60_000) return send(res, 429, 'application/json', '{"error":"slow down"}');
      lastPost.set(ip, Date.now());
      notes.push({ ...v.value, created_at: Date.now() });
      return send(res, 201, 'application/json', '{"ok":true}');
    }
  }

  const hit = pathname.startsWith('/api/') ? null : await resolve(pathname);
  if (hit && !hit.endsWith('404.html')) return send(res, 200, TYPES[extname(hit)] ?? 'application/octet-stream', await readFile(hit));
  send(res, 404, TYPES['.html'], await readFile(join(ROOT, '404.html')));
}).listen(PORT, () => console.log(`KILO-404 local: http://localhost:${PORT}  (misses return 404)`));
