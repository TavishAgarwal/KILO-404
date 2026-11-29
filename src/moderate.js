// Guestbook validation + moderation. Pure functions, shared by the Worker and the local dev server.
// Kind by construction: most of a message is a preset phrase; the free slot is short and filtered.

export const PRESET_COUNT = 4; // keep in sync with i18n.js presets
export const SLOT_MAX = 40;
const LANGS = new Set(['en', 'hi', 'es']);
const SAFE_PATH = /^\/[a-z0-9/_-]{0,39}$/;

// Short stem list, matched after leetspeak folding. Extend if needed; keep it in code review.
const BLOCK = ['fuck', 'shit', 'cunt', 'bitch', 'whore', 'slut', 'rape', 'nazi', 'porn', 'nigg', 'fagg', 'retard', 'dick', 'cock', 'pussy', 'bastard', 'asshole', 'chutiya', 'madarchod', 'bhenchod', 'randi', 'puta', 'mierda', 'pendejo', 'cabron', 'gilipollas'];
const FOLD = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's', '!': 'i' };

export function fold(s) {
  return String(s).toLowerCase()
    .normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .replace(/[013457@$!]/g, (c) => FOLD[c])
    .replace(/[^a-z]/g, '')
    .replace(/(.)\1+/g, '$1');
}

/** Word-level check, so "Scunthorpe" or "assess" pass. Spaced-out letters ("f u c k") are re-joined. */
export function isUnkind(text) {
  const words = [];
  let run = '';
  for (const raw of String(text).split(/[\s._*-]+/)) {
    const w = fold(raw);
    if (w.length === 1) { run += w; continue; }
    if (run) { words.push(run); run = ''; }
    if (w) words.push(w);
  }
  if (run) words.push(run);
  const stems = BLOCK.map(fold);
  return words.some((w) => stems.some((b) => w.startsWith(b) || w.endsWith(b)));
}

/** Keep a lost path only if it is short and boring (no tokens, emails or queries). */
export function safePath(p) {
  const s = String(p ?? '').toLowerCase().split(/[?#]/)[0];
  return SAFE_PATH.test(s) ? s : null;
}

/**
 * Validate a POST body. Returns { ok: true, value } or { ok: false, error }.
 * value = { preset, slot, path, lang }
 */
export function validateNote(body) {
  if (!body || typeof body !== 'object') return { ok: false, error: 'bad body' };
  if (body.website) return { ok: false, error: 'bot' }; // honeypot
  const preset = Number(body.preset);
  if (!Number.isInteger(preset) || preset < 0 || preset >= PRESET_COUNT) return { ok: false, error: 'bad preset' };
  const slot = String(body.slot ?? '').replace(/\s+/g, ' ').trim();
  if (slot.length > SLOT_MAX) return { ok: false, error: 'too long' };
  if (/[<>]|https?:|www\.|\.(com|net|org|io|in|xyz|cv)\b|@|\d{6,}/i.test(slot)) return { ok: false, error: 'no links or contacts' };
  if (isUnkind(slot)) return { ok: false, error: 'unkind' };
  const lang = LANGS.has(body.lang) ? body.lang : 'en';
  return { ok: true, value: { preset, slot: slot || null, path: safePath(body.path), lang } };
}
