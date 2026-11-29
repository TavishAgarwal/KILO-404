// KILO-404 entry. Order matters: plain help first, weirdness after.
import { normalizePath, bestMatches } from './matcher.js';
import { buildBroadcast } from './broadcast.js';
import { initDial } from './dial.js';
import { initSound } from './audio.js';
import { initPanel } from './panel.js';
import { initLog } from './log.js';
import { t, pickLang, LANGS, stationTitle } from './i18n.js';
import { recordVisit, loadMemory, saveLang, hiddenUnlocked } from './memory.js';
import { wait, reduced } from './motion.js';

const LAMP_DELAY = 6000; // ms after the broadcast ends (0 under reduced motion: wait() is instant)

const $ = (id) => document.getElementById(id);

async function loadSitemap() {
  // Inlined in the page (instant); the JSON file is the fallback for an old cached copy.
  try {
    const inline = JSON.parse(document.getElementById('sitemap')?.textContent || '[]');
    if (inline.length) return inline;
  } catch { /* fall through to the network */ }
  try {
    const res = await fetch('/assets/sitemap.json');
    return res.ok ? await res.json() : [];
  } catch {
    return []; // offline and not cached: the banner still works with Home.
  }
}

const state = {
  lang: pickLang(navigator.language, loadMemory()?.lang),
  raw: decodeURIComponentSafe(location.pathname),
  path: normalizePath(location.pathname),
  sitemap: [], match: null, broadcast: null, memory: null, notes: () => [],
};
const getState = () => state;

function decodeURIComponentSafe(s) { try { return decodeURIComponent(s); } catch { return s; } }

/** Static strings marked with data-i18n, plus everything computed. */
function applyLang() {
  const { lang } = state;
  document.documentElement.lang = lang;
  for (const el of document.querySelectorAll('[data-i18n]')) el.textContent = t(lang, el.dataset.i18n);
  for (const el of document.querySelectorAll('[data-i18n-label]')) el.setAttribute('aria-label', t(lang, el.dataset.i18nLabel));
  $('miss-detail').textContent = t(lang, 'missDetail', { path: state.raw });
  if (state.match?.confident) {
    $('best-link').textContent = `${stationTitle(lang, state.match)} (${state.match.path})`;
  }
  const m = state.memory;
  if (m) {
    $('memory').hidden = false;
    $('memory').textContent = m.prev ? t(lang, 'welcomeBack', { cs: m.callsign, prev: m.prev }) : t(lang, 'listener', { cs: m.callsign });
  }
  if (!navigator.onLine || document.body.dataset.offline) { $('offline').hidden = false; $('offline').textContent = t(lang, 'offline'); }
  $('rx-status').textContent = t(lang, 'broadcastStatus', { n: state.broadcast.cipherGroups.length, b: state.broadcast.blocks.length });
  for (const b of document.querySelectorAll('.langs button')) b.setAttribute('aria-pressed', String(b.dataset.lang === lang));
  const call = document.querySelector('.tp-call');
  if (call) {
    call.setAttribute('aria-label', t(lang, 'forListener') + ' ' + state.raw);
    call.querySelector('.tp-label').textContent = t(lang, 'forListener') + ' ';
  }
}

function renderLangs(onChange) {
  const box = document.querySelector('.langs');
  for (const [code, label] of Object.entries(LANGS)) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'btn tiny'; b.dataset.lang = code; b.textContent = label;
    b.lang = code;
    b.addEventListener('click', () => onChange(code));
    box.append(b);
  }
}

async function typeBroadcast(el, broadcast, lang) {
  el.innerHTML = '';
  const head = document.createElement('p'); head.className = 'tp-head';
  el.append(head);
  for (const line of broadcast.header) { head.textContent += (head.textContent ? '  /  ' : '') + line; await wait(160); }
  // The station reads YOUR broken address back, letter by letter, in the radio alphabet.
  const call = document.createElement('p'); call.className = 'tp-call';
  call.setAttribute('aria-label', t(lang, 'forListener') + ' ' + state.raw);
  const label = document.createElement('span'); label.className = 'tp-label'; label.textContent = t(lang, 'forListener') + ' ';
  const words = document.createElement('span'); words.setAttribute('aria-hidden', 'true');
  call.append(label, words);
  el.append(call);
  for (const w of broadcast.spelled) { words.textContent += (words.textContent ? ' · ' : '') + w; await wait(90); }
  for (const block of broadcast.blocks) {
    const p = document.createElement('p'); p.className = 'tp-block';
    el.append(p);
    for (const g of block) { p.textContent += (p.textContent ? ' ' : '') + g; await wait(55); }
  }
}

async function main() {
  // F2: explain the miss and offer the exits first.
  if (history.length > 1) {
    $('back').hidden = false;
    $('back').addEventListener('click', () => history.back());
  }
  state.memory = recordVisit(state.path);

  // F3: best match.
  state.sitemap = await loadSitemap();
  const matches = bestMatches(state.path, state.sitemap);
  state.match = matches[0] ?? null;
  if (state.match?.confident) {
    $('best-link').href = state.match.path;
    $('best-match').hidden = false;
    $('no-best').hidden = true;
  }

  // F4: the broadcast.
  state.broadcast = buildBroadcast(state.path, state.match);
  $('freq').textContent = state.broadcast.freq.toFixed(3);
  applyLang();

  // F7 sound + F6 dial.
  const sound = initSound($('sound'), $('narrate'), getState);
  let dial;
  const mountDial = () => {
    dial = initDial($('dial'), {
      sitemap: state.sitemap, path: state.path, yourFreq: state.broadcast.freq, lang: state.lang,
      hidden: hiddenUnlocked(state.memory),
      onTune: ({ station, clarity, announce, mhz, sig, where }) => {
        sound.setClarity(clarity);
        $('freq').textContent = mhz;
        const out = $('tuned');
        out.innerHTML = '';
        if (station) {
          out.append(`${t(state.lang, 'tuned', { title: station.title })} · ${sig} · `);
          const a = document.createElement('a'); a.href = station.path; a.textContent = t(state.lang, 'go');
          out.append(a);
        } else if (announce) out.textContent = `${where} · ${sig}`;
      },
    });
  };
  mountDial();

  // F8 log, F5 panel.
  const log = initLog({ list: $('intercepts'), form: $('leave-note'), status: $('note-status'), path: state.path, getLang: () => state.lang });
  state.notes = log.notes;
  const panel = initPanel({
    screws: $('screws'), pad: $('pad'), grid: $('pad-grid'), apply: $('apply'), decoded: $('decoded'),
    plaintext: $('plaintext'), human: $('human'), follow: $('follow'), followLink: $('follow-link'),
    chapter: $('chapter'), fromListener: $('from-listener'),
    onDecoded: () => { $('lamp').hidden = true; },
  }, getState);

  // The secret, made findable: the rattle link and the P key both open the back panel.
  const openPanel = (e) => { e?.preventDefault(); panel.openAll(); $('panel-title').scrollIntoView({ block: 'start' }); };
  $('rattle').addEventListener('click', openPanel);
  document.addEventListener('keydown', (e) => {
    if ((e.key === 'p' || e.key === 'P') && !e.metaKey && !e.ctrlKey && !e.altKey && !/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) openPanel(e);
  });

  // F13: sidebands.
  renderLangs((code) => {
    state.lang = code; saveLang(code);
    applyLang(); sound.relabel(); panel.relabel(); log.relabel(); mountDial();
  });
  applyLang();

  // C4: the decode is the payoff, so after the broadcast an in-world lamp offers it in one click.
  // The screws stay for the curious; reduced motion lights the lamp at once (no waiting game).
  const lamp = $('lamp');
  lamp.addEventListener('click', () => {
    lamp.hidden = true;
    panel.openAll();
    $('pad').scrollIntoView({ block: 'center', behavior: reduced() ? 'auto' : 'smooth' });
    panel.decode();
  });
  typeBroadcast($('teleprinter'), state.broadcast, state.lang)
    .then(() => wait(LAMP_DELAY))
    .then(() => { if (!panel.isDone()) lamp.hidden = false; });

  // F10: keep a copy of this page for offline use.
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
}

main();
