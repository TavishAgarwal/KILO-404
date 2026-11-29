// API only. wrangler.jsonc sends /api/* here first (run_worker_first); static assets and the
// 404-page setting handle everything else. Every unknown /api route returns the real 404 page.
import { readNote } from './moderate.js';
import { SECURITY_HEADERS } from './headers.js';

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' },
  });

async function ipHash(request, salt) {
  const ip = request.headers.get('cf-connecting-ip') ?? 'unknown';
  const day = new Date().toISOString().slice(0, 10); // daily salt: hashes can't be linked across days
  const data = new TextEncoder().encode(`${ip}|${day}|${salt}`);
  const buf = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function list(env) {
  const { results } = await env.DB.prepare(
    'SELECT path, preset, slot, lang, created_at FROM intercepts WHERE hidden = 0 ORDER BY created_at DESC LIMIT 20',
  ).all();
  return json({ intercepts: results });
}

async function create(request, env) {
  // Fail closed: with no secret the hash would use a public value, so don't take posts at all.
  if (!env.IP_HASH_SALT) {
    console.error('intercepts: IP_HASH_SALT is not set (wrangler secret put IP_HASH_SALT)');
    return json({ error: 'carrier lost' }, 503);
  }
  const note = readNote(request.headers.get('content-type'), await request.text());
  if (note.error) return json({ error: note.error }, note.status);

  const hash = await ipHash(request, env.IP_HASH_SALT);
  const now = Date.now();
  const recent = await env.DB.prepare('SELECT 1 FROM intercepts WHERE ip_hash = ? AND created_at > ? LIMIT 1')
    .bind(hash, now - 60_000).first();
  if (recent) return json({ error: 'slow down' }, 429);

  // The UNIQUE(ip_hash, minute) index makes the limit atomic: of two parallel posts, one inserts nothing.
  const { preset, slot, path, lang } = note.value;
  const res = await env.DB.prepare(
    'INSERT INTO intercepts (path, preset, slot, lang, created_at, ip_hash, minute) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING',
  ).bind(path, preset, slot, lang, now, hash, Math.floor(now / 60_000)).run();
  if (!res.meta?.changes) return json({ error: 'slow down' }, 429);
  return json({ ok: true }, 201);
}

async function notFound(request, env) {
  // '/404' not '/404.html': html_handling auto-trailing-slash redirects .html URLs.
  const page = await env.ASSETS.fetch(new Request(new URL('/404', request.url)));
  return new Response(page.body, { status: 404, headers: { ...SECURITY_HEADERS, 'content-type': 'text/html; charset=utf-8' } });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/intercepts') {
      try {
        if (request.method === 'GET') return await list(env);
        if (request.method === 'POST') return await create(request, env);
        return json({ error: 'method not allowed' }, 405);
      } catch (err) {
        console.error('intercepts', err);
        return json({ error: 'carrier lost' }, 503);
      }
    }
    return notFound(request, env);
  },
};
