// Guestbook validation + moderation. Pure functions, shared by the Worker and the local dev server.
// Kind by construction: most of a message is a preset phrase; the free slot is short and filtered.

import { PRESET_COUNT, SLOT_MAX, LANG_CODES } from '../public/assets/404/limits.js';

export { PRESET_COUNT, SLOT_MAX };
const LANGS = new Set(LANG_CODES);
const SAFE_PATH = /^\/[a-z0-9/_-]{0,39}$/;

// Short stem list, matched after leetspeak folding. Extend if needed; keep it in code review.
const BLOCK = ['fuck', 'shit', 'cunt', 'bitch', 'whore', 'slut', 'rape', 'nazi', 'porn', 'nigg', 'fagg', 'retard', 'dick', 'cock', 'pussy', 'bastard', 'asshole', 'chutiya', 'madarchod', 'bhenchod', 'randi', 'puta', 'mierda', 'pendejo', 'cabron', 'gilipollas'];
const FOLD = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's', '!': 'i' };
// Letters that look Latin but aren't (Unicode TR39 confusables, the common subset): Cyrillic,
// Greek and a few IPA forms. Mapped, not stripped, so "fuсk" with a Cyrillic с still reads "fuck".
const CONFUSABLE = {
  а: 'a', в: 'b', е: 'e', ё: 'e', к: 'k', м: 'm', н: 'h', о: 'o', р: 'p', с: 'c', т: 't', у: 'y', х: 'x',
  і: 'i', ї: 'i', ј: 'j', ѕ: 's', ԁ: 'd', ԛ: 'q', ԝ: 'w', һ: 'h', ү: 'y', ʂ: 's', ɡ: 'g', ı: 'i',
  α: 'a', β: 'b', ε: 'e', η: 'n', ι: 'i', κ: 'k', ν: 'v', ο: 'o', ρ: 'p', τ: 't', υ: 'u', χ: 'x', ω: 'w',
};
const CONFUSABLE_RE = new RegExp(`[${Object.keys(CONFUSABLE).join('')}]`, 'g');
// Zero-width, joiners, bidi controls, word joiner, BOM, soft hyphen: invisible, so they only hide words.
const INVISIBLE = /[\u00AD\u200B-\u200F\u202A-\u202E\u2060-\u2064\u2066-\u2069\uFEFF]/g;

/** NFKC (fullwidth and math letters become plain), drop invisibles, map look-alikes. */
export function clean(s) {
  return String(s).normalize('NFKC').replace(INVISIBLE, '').toLowerCase().replace(CONFUSABLE_RE, (c) => CONFUSABLE[c]);
}

export function fold(s) {
  return clean(s)
    .normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .replace(/[013457@$!]/g, (c) => FOLD[c])
    .replace(/[^a-z]/g, '')
    .replace(/(.)\1+/g, '$1');
}

/** Word-level check, so "Scunthorpe" or "assess" pass. Spaced-out letters ("f u c k") are re-joined. */
export function isUnkind(text) {
  const words = [];
  let run = '';
  for (const raw of clean(text).split(/[\s._*/-]+/)) {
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
  const slot = String(body.slot ?? '').replace(INVISIBLE, '').replace(/\s+/g, ' ').trim();
  if (slot.length > SLOT_MAX) return { ok: false, error: 'too long' };
  if (/[<>]|https?:|www\.|\.(com|net|org|io|in|xyz|cv)\b|@|\d{6,}/i.test(slot)) return { ok: false, error: 'no links or contacts' };
  if (isUnkind(slot)) return { ok: false, error: 'unkind' };
  const lang = LANGS.has(body.lang) ? body.lang : 'en';
  // The lost path is shown in the public log too, so it gets the same check (segments split on /).
  // An unkind-looking path is dropped, not the note: "/cocktails" shouldn't stop a kind preset.
  const path = isUnkind(String(body.path ?? '').split(/[?#]/)[0]) ? null : safePath(body.path);
  return { ok: true, value: { preset, slot: slot || null, path, lang } };
}

const MAX_BODY = 1024;

/**
 * POST body checks shared by the Worker and scripts/serve.mjs, so local dev answers exactly like production.
 * Returns { value } or { status, error }.
 */
export function readNote(contentType, text) {
  if (!(contentType ?? '').includes('application/json')) return { status: 415, error: 'json only' };
  if (text.length > MAX_BODY) return { status: 413, error: 'too large' };
  let body;
  try { body = JSON.parse(text); } catch { return { status: 400, error: 'bad json' }; }
  const v = validateNote(body);
  return v.ok ? { value: v.value } : { status: 422, error: v.error };
}
