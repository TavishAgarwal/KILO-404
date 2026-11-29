// F8: intercept log (guestbook of the lost). GET/POST /api/intercepts.
// Offline or API down: a calm "carrier lost" line and no console error. Text is set with textContent only.
import { t, presetCount } from './i18n.js';
import { SLOT_MAX } from './limits.js';

export function initLog({ list, form, status, path, getLang }) {
  let items = null; // null = unreachable
  const preset = form.querySelector('#preset');
  const slot = form.querySelector('#slot');
  slot.maxLength = SLOT_MAX;

  const noteText = (it, lang) => {
    const p = t(lang, 'presets')[it.preset] ?? '';
    const s = (it.slot ?? '').trim();
    return p.includes('___') ? p.replace('___', s || '…') : s ? `${p} — ${s}` : p;
  };

  function render() {
    const lang = getLang();
    list.innerHTML = '';
    if (items === null) {
      const li = document.createElement('li'); li.className = 'quiet'; li.textContent = t(lang, 'carrierLost'); list.append(li);
      form.hidden = true;
      return;
    }
    if (!items.length) {
      const li = document.createElement('li'); li.className = 'quiet'; li.textContent = t(lang, 'logEmpty'); list.append(li);
    }
    for (const it of items) {
      const li = document.createElement('li');
      const time = document.createElement('time');
      const d = new Date(it.created_at);
      time.dateTime = d.toISOString();
      time.textContent = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const where = document.createElement('code'); where.textContent = it.path ?? '/·····';
      const msg = document.createElement('span'); msg.textContent = noteText(it, lang);
      li.append(time, ' · ', where, ' · ', msg);
      list.append(li);
    }
    preset.innerHTML = '';
    t(lang, 'presets').forEach((p, i) => preset.append(new Option(p, String(i))));
    form.hidden = false;
  }

  async function load() {
    try {
      const r = await fetch('/api/intercepts', { headers: { accept: 'application/json' } });
      items = r.ok ? (await r.json()).intercepts ?? [] : null;
    } catch { items = null; }
    render();
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const lang = getLang();
    const body = { preset: Number(preset.value), slot: slot.value.trim(), path, lang, website: form.querySelector('#website').value };
    if (!(body.preset >= 0 && body.preset < presetCount)) return;
    status.textContent = '…';
    try {
      const r = await fetch('/api/intercepts', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
      if (r.status === 201) {
        status.textContent = t(lang, 'sent');
        slot.value = '';
        await load();
      } else status.textContent = t(lang, r.status === 429 ? 'tooFast' : 'rejected');
    } catch { status.textContent = t(lang, 'carrierLost'); }
  });

  load();
  return {
    relabel: render,
    /** Notes from other listeners (not this path's own), newest first, for the decoded message. */
    notes: () => (items ?? []).filter((it) => it.path !== path).map((it) => ({ text: it.slot ? noteText(it, getLang()) : '' })),
  };
}
