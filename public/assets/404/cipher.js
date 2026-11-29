// I-F5: straddling checkerboard + mod-10 one-time pad (no carry): the scheme numbers stations used.
// Unit-tested in test/cipher.test.js (round trip encode -> decode === input).

/** Seeded PRNG (mulberry32). Same seed -> same pad, so the same typo gives the same broadcast. */
export function prng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** FNV-1a 32-bit hash of a string. */
export function hash(str) {
  let h = 0x811c9dc5;
  for (const ch of String(str)) { h ^= ch.codePointAt(0); h = Math.imul(h, 0x01000193) >>> 0; }
  return h >>> 0;
}

// The checkerboard. Top row: 7 frequent letters, one digit each. Blank columns 2, 5, 8 are the
// row prefixes for everything else (two digits each). '#' is the figure shift: the next digit is literal.
export const BLANKS = [2, 5, 8];
export const TOP = ['E', 'T', null, 'A', 'O', null, 'N', 'I', null, 'R'];
export const ROWS = {
  2: ['B', 'C', 'D', 'F', 'G', 'H', 'J', 'K', 'L', 'M'],
  5: ['P', 'Q', 'S', 'U', 'V', 'W', 'X', 'Y', 'Z', ' '],
  8: ['/', '.', '-', '#', ':', ',', "'", '?', '!', '·'],
};

const ENC = new Map();
TOP.forEach((ch, i) => ch && ENC.set(ch, String(i)));
for (const [r, row] of Object.entries(ROWS)) row.forEach((ch, i) => ENC.set(ch, r + i));

/** Upper-case and replace anything the board can't carry with '?'. */
export function sanitize(text) {
  return [...String(text).toUpperCase()].map((c) => (ENC.has(c) || /[0-9]/.test(c) ? c : '?')).join('');
}

/** Text -> digit string. Digits are sent as figure shift + the digit. */
export function checkerboardEncode(text) {
  let out = '';
  for (const ch of sanitize(text)) out += /[0-9]/.test(ch) ? ENC.get('#') + ch : ENC.get(ch);
  return out;
}

/** Digit string -> text. Stops cleanly on a trailing partial symbol (pad zeros in the last group). */
export function checkerboardDecode(digits) {
  let out = '';
  for (let i = 0; i < digits.length; i++) {
    const d = Number(digits[i]);
    if (!BLANKS.includes(d)) { out += TOP[d]; continue; }
    if (i + 1 >= digits.length) break;
    const ch = ROWS[d][Number(digits[++i])];
    if (ch === '#') { if (i + 1 < digits.length) out += digits[++i]; continue; }
    out += ch;
  }
  return out;
}

/** Digit-wise (d + k) mod 10, and its inverse (d - k) mod 10. No carries, exactly like a paper pad. */
export function padAdd(digits, pad) {
  return [...digits].map((d, i) => (Number(d) + Number(pad[i % pad.length])) % 10).join('');
}
export function padSub(digits, pad) {
  return [...digits].map((d, i) => (Number(d) - Number(pad[i % pad.length]) + 10) % 10).join('');
}

/** A pad of n digits from a seed. */
export function makePad(seed, n) {
  const r = prng(seed ^ 0x404404);
  let s = '';
  for (let i = 0; i < n; i++) s += Math.floor(r() * 10);
  return s;
}

/** Split a digit string into 5-digit groups, padding the last with 0s. */
export function groups(digits) {
  const out = [];
  for (let i = 0; i < digits.length; i += 5) out.push(digits.slice(i, i + 5).padEnd(5, '0'));
  return out;
}
