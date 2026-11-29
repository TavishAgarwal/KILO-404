// I-F7: sound is OFF until the user clicks. No AudioContext exists before that click.
// Static bed: looped white noise through a bandpass; it fades as the dial locks onto a station.
// Interval signal: a short sine melody unique to this URL, repeated every 9 s while sound is on.
import { t } from './i18n.js';

export function initSound(button, narrateBtn, getState) {
  let ctx = null, master = null, staticGain = null, timer = null, on = false;

  function build() {
    ctx = new AudioContext();
    master = ctx.createGain(); master.gain.value = 0.0001; master.connect(ctx.destination);
    const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource(); noise.buffer = buf; noise.loop = true;
    const band = ctx.createBiquadFilter(); band.type = 'bandpass'; band.frequency.value = 1800; band.Q.value = 0.7;
    staticGain = ctx.createGain(); staticGain.gain.value = 0.18;
    noise.connect(band).connect(staticGain).connect(master);
    noise.start();
  }

  function playMelody() {
    if (!ctx || !on) return;
    const { melody } = getState().broadcast;
    let tt = ctx.currentTime + 0.1;
    for (const f of melody) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, tt);
      g.gain.exponentialRampToValueAtTime(0.22, tt + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, tt + 0.38);
      o.connect(g).connect(master); o.start(tt); o.stop(tt + 0.4);
      tt += 0.42;
    }
  }

  function setOn(next) {
    on = next;
    const lang = getState().lang;
    button.setAttribute('aria-pressed', String(on));
    button.textContent = t(lang, on ? 'soundOn' : 'soundOff');
    if (on) {
      if (!ctx) build();
      ctx.resume();
      master.gain.setTargetAtTime(0.6, ctx.currentTime, 0.2);
      playMelody();
      timer = setInterval(playMelody, 9000);
    } else {
      clearInterval(timer);
      if (ctx) master.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.05);
      if ('speechSynthesis' in window) speechSynthesis.cancel();
      setNarrating(false);
    }
  }

  button.addEventListener('click', () => setOn(!on));

  // Optional narration: reads the header and the groups, digit by digit, in the chosen language.
  let narrating = false;
  function setNarrating(v) {
    narrating = v;
    narrateBtn.textContent = t(getState().lang, v ? 'stop' : 'narrate');
    narrateBtn.setAttribute('aria-pressed', String(v));
  }
  if ('speechSynthesis' in window) {
    narrateBtn.hidden = false;
    narrateBtn.addEventListener('click', () => {
      if (narrating) { speechSynthesis.cancel(); return setNarrating(false); }
      const { broadcast, lang } = getState();
      const text = [...broadcast.header, broadcast.spelled.join(' '), ...broadcast.cipherGroups.map((g) => g.split('').join(' '))].join('. ');
      const u = new SpeechSynthesisUtterance(text);
      u.lang = { en: 'en-GB', hi: 'hi-IN', es: 'es-ES' }[lang];
      u.rate = 0.8; u.pitch = 0.6;
      u.onend = u.onerror = () => setNarrating(false);
      speechSynthesis.speak(u);
      setNarrating(true);
    });
  }

  return {
    /** Called by the dial: tuned in = less static. */
    setClarity(c) { if (staticGain && ctx) staticGain.gain.setTargetAtTime(0.18 * (1 - 0.85 * c), ctx.currentTime, 0.08); },
    relabel() { setNarrating(narrating); button.textContent = t(getState().lang, on ? 'soundOn' : 'soundOff'); },
  };
}
