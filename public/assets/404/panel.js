// F5 UI: 4 screws (buttons) -> the pad appears -> "Apply pad" subtracts digit by digit -> plaintext.
// Everything is a real button; reduced motion decodes instantly. The result lands in a role="status".
import { padSub, checkerboardDecode } from './cipher.js';
import { t, stationTitle } from './i18n.js';
import { wait, reduced } from './motion.js';

export function initPanel(els, getState) {
  const { screws, pad, grid, apply, decoded, plaintext, human, follow, followLink, chapter, fromListener } = els;
  let removed = 0, done = false;

  function renderScrews() {
    const lang = getState().lang;
    screws.innerHTML = '';
    for (let n = 1; n <= 4; n++) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'screw';
      b.dataset.n = String(n);
      const out = n <= removed;
      b.disabled = out;
      b.classList.toggle('out', out);
      b.setAttribute('aria-label', t(lang, out ? 'screwOut' : 'screw', { n }));
      b.innerHTML = '<span aria-hidden="true">+</span>';
      if (n === removed + 1 && n === 1) b.classList.add('loose');
      b.addEventListener('click', async () => {
        if (n !== removed + 1) return; // screws come out in order, like real ones
        removed = n;
        b.classList.add('turning');
        await wait(250);
        renderScrews();
        if (removed === 4) revealPad();
        else screws.querySelector(`[data-n="${removed + 1}"]`)?.focus();
      });
      screws.append(b);
    }
  }

  function revealPad() {
    const { broadcast } = getState();
    grid.innerHTML = '';
    broadcast.cipherGroups.forEach((g, i) => {
      const cell = document.createElement('div');
      cell.className = 'cell';
      cell.innerHTML = `<span class="c">${g}</span><span class="k">−${broadcast.padGroups[i]}</span><span class="r">·····</span>`;
      grid.append(cell);
    });
    pad.hidden = false;
    apply.focus();
  }

  apply.addEventListener('click', () => decode());

  async function decode() {
    if (done) return;
    done = true;
    apply.disabled = true;
    const { broadcast, match, lang } = getState();
    apply.textContent = t(lang, 'decoding');
    const cells = [...grid.children];
    for (let i = 0; i < cells.length; i++) {
      cells[i].querySelector('.r').textContent = padSub(broadcast.cipherGroups[i], broadcast.padGroups[i]);
      cells[i].classList.add('solved');
      await wait(45);
    }
    const text = checkerboardDecode(padSub(broadcast.cipherGroups.join(''), broadcast.pad))
      .slice(0, broadcast.plaintext.length);
    decoded.hidden = false;
    plaintext.textContent = '';
    if (reduced()) plaintext.textContent = text;
    else for (const ch of text) { plaintext.textContent += ch; await wait(18); }
    apply.textContent = t(lang, 'apply');
    renderHuman();
    (match?.confident ? followLink : decoded).focus?.();
    els.onDecoded?.();
  }

  function renderHuman() {
    if (!done) return;
    const { match, lang, path, memory, notes } = getState();
    const route = match?.confident ? t(lang, 'routeTo', { title: stationTitle(lang, match) }) : t(lang, 'routeHome');
    human.textContent = t(lang, 'human', { path, route });
    follow.hidden = false;
    followLink.href = match?.confident ? match.path : '/';
    followLink.textContent = t(lang, match?.confident ? 'follow' : 'home');
    const chapters = t(lang, 'chapter');
    chapter.textContent = chapters[Math.min(chapters.length, memory.visits) - 1];
    const note = notes().find((n) => n.text);
    fromListener.hidden = !note;
    if (note) fromListener.textContent = `${t(lang, 'fromListener')} “${note.text}”`;
  }

  renderScrews();
  return {
    /** Shortcut for the curious: all four screws out at once. */
    openAll() { if (removed < 4) { removed = 4; renderScrews(); revealPad(); } else apply.focus(); },
    decode,
    isDone: () => done,
    relabel() { renderScrews(); if (!done) apply.textContent = t(getState().lang, 'apply'); renderHuman(); } };
}
