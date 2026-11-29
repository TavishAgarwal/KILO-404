// I-F12: visit memory in localStorage (this device only, never sent anywhere).
const KEY = 'kilo404.v1';

export function loadMemory() {
  try { return JSON.parse(localStorage.getItem(KEY)) ?? null; } catch { return null; }
}

/** Record this visit. Returns { callsign, visits, paths, prev, firstTime }. */
export function recordVisit(path) {
  const mem = loadMemory() ?? { callsign: 'K-' + (1 + Math.floor(Math.random() * 98)), visits: 0, paths: [], lang: null };
  const prev = mem.paths.at(-1) ?? null;
  mem.visits += 1;
  mem.paths = [...mem.paths.filter((p) => p !== path), path].slice(-20);
  try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch { /* private mode: fine */ }
  return { ...mem, prev: prev !== path ? prev : null, firstTime: mem.visits === 1 };
}

export function saveLang(lang) {
  const mem = loadMemory();
  if (!mem) return;
  mem.lang = lang;
  try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch { /* ignore */ }
}

/** The operator's hidden station appears after 3 distinct lost paths. */
export const hiddenUnlocked = (mem) => (mem?.paths?.length ?? 0) >= 3;
