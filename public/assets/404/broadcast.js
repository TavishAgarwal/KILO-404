// I-F4: URL -> broadcast. Deterministic per path: frequency, header, one block per path segment,
// the encrypted message, its pad, and a short interval-signal melody.
import { hash, prng, checkerboardEncode, padAdd, makePad, groups, sanitize } from './cipher.js';

// A minor pentatonic over two octaves (Hz). Each URL picks its own short tune from it.
const SCALE = [220, 261.63, 293.66, 329.63, 392, 440, 523.25, 587.33, 659.25, 783.99];

// ICAO/NATO spelling alphabet, as radio operators read call signs. '/' is "STROKE" in radio procedure.
const NATO = {
  a: 'ALFA', b: 'BRAVO', c: 'CHARLIE', d: 'DELTA', e: 'ECHO', f: 'FOXTROT', g: 'GOLF', h: 'HOTEL', i: 'INDIA',
  j: 'JULIETT', k: 'KILO', l: 'LIMA', m: 'MIKE', n: 'NOVEMBER', o: 'OSCAR', p: 'PAPA', q: 'QUEBEC', r: 'ROMEO',
  s: 'SIERRA', t: 'TANGO', u: 'UNIFORM', v: 'VICTOR', w: 'WHISKEY', x: 'X-RAY', y: 'YANKEE', z: 'ZULU',
  0: 'ZERO', 1: 'ONE', 2: 'TWO', 3: 'TREE', 4: 'FOWER', 5: 'FIFE', 6: 'SIX', 7: 'SEVEN', 8: 'AIT', 9: 'NINER',
  '/': 'STROKE', '-': 'DASH', '.': 'DECIMAL',
};

/** Spell a path the way the station reads it: "/ghost" -> "STROKE GOLF HOTEL OSCAR SIERRA TANGO". */
export function spellPath(path, max = 24) {
  const chars = [...String(path).toLowerCase()];
  const words = chars.slice(0, max).map((c) => NATO[c] ?? 'UNKNOWN');
  if (chars.length > max) words.push('…');
  return words;
}

/** The station's own band, 7.000-7.999 MHz (never the event sample's 40.4). */
export const freqFor = (seed) => 7 + (seed % 1000) / 1000;

/** The secret message, before encryption. Plain English, upper case, board-safe. */
export function plaintextFor(path, match, freq) {
  const where = sanitize(path.length > 40 ? path.slice(0, 40) + '...' : path);
  const route = match?.confident ? `NEAREST SIGNAL ${sanitize(match.path)}` : 'NO SIGNAL NEARBY · GO HOME /';
  return `TO ${freq.toFixed(3)} · PAGE ${where} NEVER WRITTEN · ${route} · K4`;
}

export function buildBroadcast(path, match = null) {
  const seed = hash(path);
  const freq = freqFor(seed);
  const plaintext = plaintextFor(path, match, freq);
  const plain = checkerboardEncode(plaintext);
  const pad = makePad(seed, Math.ceil(plain.length / 5) * 5);
  const cipherGroups = groups(padAdd(plain.padEnd(pad.length, '0'), pad));
  const padGroups = groups(pad);

  // One block per path segment (1..5), so /ghost and /deep/lost/page look different.
  const segCount = Math.min(5, Math.max(1, path.split('/').filter(Boolean).length));
  const per = Math.ceil(cipherGroups.length / segCount);
  const blocks = Array.from({ length: segCount }, (_, i) => cipherGroups.slice(i * per, (i + 1) * per))
    .filter((b) => b.length);

  const r = prng(seed);
  const padId = String(seed % 10000).padStart(4, '0');
  const melody = Array.from({ length: 4 + segCount }, () => SCALE[Math.floor(r() * SCALE.length)]);

  return {
    seed, freq, padId, plaintext, pad, padGroups, cipherGroups, blocks, melody,
    spelled: spellPath(path),
    header: ['KILO · KILO · KILO', `PAD ${padId.split('').join(' ')}`, `GROUPS ${cipherGroups.length}`],
  };
}
