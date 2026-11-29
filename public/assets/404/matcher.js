// I-F3: fuzzy route matcher. Pure functions, unit-tested in test/matcher.test.js.
// Segment-wise weighted Damerau-Levenshtein (QWERTY-adjacent substitutions are cheaper),
// plus a token-overlap bonus and a confidence threshold. Never auto-redirect: that would lose the 404.

/** Lowercase, decode, drop query/hash, strip .html/.php and trailing slash, map _ and space to -. */
export function normalizePath(raw) {
  let p = String(raw ?? '/').split(/[?#]/)[0];
  try { p = decodeURIComponent(p); } catch { /* keep raw on malformed escapes */ }
  p = p.toLowerCase()
    .replace(/[_\s]+/g, '-')
    .replace(/\/{2,}/g, '/')
    .replace(/\/index(\.html?)?$/, '/')
    .replace(/\.(html?|php|aspx?)$/, '')
    .replace(/\/+$/, '');
  if (!p.startsWith('/')) p = '/' + p;
  return p || '/';
}

const ROWS = ['1234567890', 'qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
const POS = new Map();
ROWS.forEach((row, y) => [...row].forEach((ch, x) => POS.set(ch, [x + y * 0.5, y])));

/** Substitution cost: 0.5 for keys next to each other on QWERTY, else 1. */
function subCost(a, b) {
  if (a === b) return 0;
  const pa = POS.get(a), pb = POS.get(b);
  if (pa && pb && Math.abs(pa[0] - pb[0]) <= 1.5 && Math.abs(pa[1] - pb[1]) <= 1) return 0.5;
  return 1;
}

/** Weighted Damerau-Levenshtein (optimal string alignment) distance. */
export function distance(a, b) {
  a = String(a); b = String(b);
  const n = a.length, m = b.length;
  if (!n) return m;
  if (!m) return n;
  const d = Array.from({ length: n + 1 }, (_, i) => {
    const row = new Array(m + 1).fill(0);
    row[0] = i;
    return row;
  });
  for (let j = 0; j <= m; j++) d[0][j] = j;
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      let v = Math.min(
        d[i - 1][j] + 1,
        d[i][j - 1] + 1,
        d[i - 1][j - 1] + subCost(a[i - 1], b[j - 1]),
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        v = Math.min(v, d[i - 2][j - 2] + 0.5); // transposition: a very human typo
      }
      d[i][j] = v;
    }
  }
  return d[n][m];
}

/** 0..1 similarity of two strings, from the weighted distance. */
export function similarity(a, b) {
  const len = Math.max(a.length, b.length);
  return len ? Math.max(0, 1 - distance(a, b) / len) : 1;
}

const segs = (p) => p.split('/').filter(Boolean);
const tokens = (p) => new Set(p.split(/[/\-.]+/).filter(Boolean));

/**
 * Score a typed path against one real path, 0..1.
 * Segments are aligned position by position; missing or extra segments cost a full segment.
 */
export function pathScore(typed, real) {
  const t = segs(typed), r = segs(real);
  if (!t.length && !r.length) return 1;
  if (!t.length || !r.length) return 0;
  const len = Math.max(t.length, r.length);
  let sum = 0;
  for (let i = 0; i < len; i++) sum += t[i] && r[i] ? similarity(t[i], r[i]) : 0;
  let score = sum / len;
  // Whole-string view catches joined or split segments ("/blog-2024-hello").
  score = Math.max(score, similarity(t.join('/'), r.join('/')) * 0.9);
  // Token overlap bonus: reordered words still match.
  const tt = tokens(typed), rt = tokens(real);
  const shared = [...tt].filter((x) => rt.has(x)).length;
  const overlap = shared / Math.max(tt.size, rt.size);
  return Math.min(1, score + overlap * 0.15);
}

export const CONFIDENT = 0.72;

/**
 * @param {string} path normalized path
 * @param {{path:string,title:string,callsign?:string,freq?:number}[]} sitemap
 * @returns {{path:string,title:string,callsign?:string,freq?:number,score:number,confident:boolean}[]} top 3, best first
 */
export function bestMatches(path, sitemap) {
  if (!Array.isArray(sitemap) || !sitemap.length) return [];
  return sitemap
    .filter((s) => s.path !== '/') // Home is always offered separately
    .map((s) => {
      const score = Math.round(pathScore(path, s.path) * 1000) / 1000;
      return { ...s, score, confident: score >= CONFIDENT };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);
}
