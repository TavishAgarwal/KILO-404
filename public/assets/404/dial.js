// I-F6: station dial. A real role="slider": arrows nudge 5 kHz (Shift: 50), PageUp/PageDown jump
// stations, Home/End ends, Enter visits the tuned station. Signal strength = similarity to the typo.
import { pathScore } from './matcher.js';
import { t, stationTitle } from './i18n.js';
import { reduced } from './motion.js';

const MIN = 7000, MAX = 7999, LOCK = 15, SNAP = 30; // kHz

export function initDial(el, { sitemap, path, yourFreq, lang, hidden, onTune }) {
  const stations = sitemap
    .map((s) => ({ ...s, title: stationTitle(lang, s), khz: Math.round(s.freq * 1000), strength: s.path === '/' ? 0.5 : pathScore(path, s.path) }))
    .concat(hidden ? [{ path: '/operator#light', title: t(lang, 'hidden'), khz: MAX, strength: 1, hidden: true }] : []);
  const yours = { khz: Math.round(yourFreq * 1000), title: t(lang, 'yourFreq'), dead: true };
  const best = stations.filter((s) => s.path !== '/').sort((a, b) => b.strength - a.strength)[0];

  el.innerHTML = '';
  const track = document.createElement('div');
  track.className = 'dial-track';
  const needle = document.createElement('div');
  needle.className = 'needle';
  needle.setAttribute('role', 'slider');
  needle.tabIndex = 0;
  needle.setAttribute('aria-label', t(lang, 'dialLabel'));
  needle.setAttribute('aria-valuemin', String(MIN));
  needle.setAttribute('aria-valuemax', String(MAX));
  needle.setAttribute('aria-orientation', 'horizontal');

  const pct = (khz) => ((khz - MIN) / (MAX - MIN)) * 100;
  for (const s of [...stations, yours]) {
    const m = document.createElement('span');
    m.className = 'mark' + (s.dead ? ' dead' : '') + (s === best ? ' best' : '') + (s.hidden ? ' hidden-st' : '');
    m.style.left = pct(s.khz) + '%';
    m.style.setProperty('--strength', String(0.35 + 0.65 * (s.strength ?? 0)));
    m.setAttribute('aria-hidden', 'true');
    m.textContent = s.dead ? '×' : '';
    track.append(m);
  }
  track.append(needle);
  const meter = document.createElement('div');
  meter.className = 'meter';
  meter.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 10; i++) meter.append(document.createElement('i'));
  el.append(track, meter);

  let value = yours.khz;
  let current = null;

  const nearest = (khz) => stations.reduce((a, s) => (Math.abs(s.khz - khz) < Math.abs(a.khz - khz) ? s : a), stations[0]);

  function render(announce = true) {
    value = Math.max(MIN, Math.min(MAX, Math.round(value)));
    const n = nearest(value);
    const off = Math.abs(n.khz - value);
    // Sitting exactly on your own frequency is dead air, even if a station is close by.
    current = off <= LOCK && value !== yours.khz ? n : null;
    const clarity = current ? 1 - off / (LOCK * 2) : 0;
    const level = current ? Math.round(10 * clarity * (0.4 + 0.6 * current.strength)) : Math.round(Math.random() * 2);
    [...meter.children].forEach((b, i) => b.classList.toggle('on', i < level));
    needle.style.left = pct(value) + '%';
    needle.setAttribute('aria-valuenow', String(value));
    const mhz = (value / 1000).toFixed(3);
    const sig = !current ? t(lang, 'signal.none') : current.strength >= 0.72 ? t(lang, 'signal.strong') : t(lang, 'signal.faint');
    const where = current ? current.title : value === yours.khz ? t(lang, 'yourFreq') : t(lang, 'dead');
    needle.setAttribute('aria-valuetext', `${mhz} megahertz, ${where}, ${sig}`);
    onTune?.({ value, station: current, clarity, announce, mhz, sig, where });
  }

  function snap() {
    const n = nearest(value);
    if (Math.abs(n.khz - value) > SNAP) return render();
    if (reduced()) { value = n.khz; return render(); }
    const step = () => { // magnetic detent: ease toward the station
      const d = n.khz - value;
      if (Math.abs(d) < 1) { value = n.khz; return render(); }
      value += d * 0.35; render(false); requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  const sorted = [...stations].sort((a, b) => a.khz - b.khz);
  needle.addEventListener('keydown', (e) => {
    const big = e.shiftKey ? 50 : 5;
    const k = e.key;
    if (k === 'ArrowRight' || k === 'ArrowUp') value += big;
    else if (k === 'ArrowLeft' || k === 'ArrowDown') value -= big;
    else if (k === 'PageUp') value = (sorted.find((s) => s.khz > value + 1) ?? sorted.at(-1)).khz;
    else if (k === 'PageDown') value = ([...sorted].reverse().find((s) => s.khz < value - 1) ?? sorted[0]).khz;
    else if (k === 'Home') value = MIN;
    else if (k === 'End') value = MAX;
    else if (k === 'Enter' && current) { location.href = current.path; return; }
    else return;
    e.preventDefault();
    render();
  });

  const fromPointer = (e) => {
    const r = track.getBoundingClientRect();
    value = MIN + ((e.clientX - r.left) / r.width) * (MAX - MIN);
    render(false);
  };
  let dragging = false;
  track.addEventListener('pointerdown', (e) => { dragging = true; track.setPointerCapture(e.pointerId); needle.focus({ preventScroll: true }); fromPointer(e); });
  track.addEventListener('pointermove', (e) => dragging && fromPointer(e));
  track.addEventListener('pointerup', () => { dragging = false; snap(); });
  track.addEventListener('pointercancel', () => { dragging = false; });

  render(false);
  return {
    tuneTo(khz) { value = khz; render(); },
    get station() { return current; },
    best,
  };
}
