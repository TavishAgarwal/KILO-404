# TASKS: KILO-404 MVP checklist

Built and unit-tested locally (`npm test`: matcher, cipher, broadcast, moderation). [x] = built; still verify each live.
Spec: `../blaze/idea/IDEA.md` (features I-F1..I-F14, acceptance criteria, build plan).
Owners: **A** design/front · **B** logic · **C** infra/back. H0 = 19:45 IST 29 Nov. **Deadline 17:17 IST 30 Nov. Submit by 16:45.**

## Gate first (H0-1)
- [x] **C · I-F1** `wrangler deploy`, then `npm run gate -- https://HOST`: all PASS (shallow, nested, `/api/nope`, query string → 404; `/`, assets → 200). Re-run after every deploy.

## MVP
- [x] **A · I-F2** Banner + escape: above the fold at 360×640; first Tab = best match, then Home; Back hidden when `history.length<=1`; Home works in a fresh tab.
- [x] **B · I-F3** Matcher: `npm test` → `test/matcher.test.js` green, node:test (typos → right page; garbage never confident; never auto-redirect).
- [x] **B · I-F4** Broadcast: deterministic per path; 1 block per segment; header + groups type into `role="log"`.
- [x] **B · I-F5** Cipher: `test/cipher.test.js` green (node:test) (checkerboard round trip, pad add/sub inverse ×1000).
- [x] **A+B · I-F5 UI** 4 screw buttons → pad → Apply pad → plaintext with the matched path; instant under reduced motion.
- [x] **A · I-F6** Dial: `role="slider"`, arrows ±0.005, PageUp/PageDown between stations, Enter visits; `aria-valuetext` with title + signal; touch drag at 360px.
- [x] **A · I-F7** Sound: no AudioContext before the first click; toggle with `aria-pressed`; static + per-URL melody; Narrate hidden if unsupported.
- [x] **C · I-F8** Intercept log: GET latest 20; POST preset + ≤40-char slot; reject URLs/HTML/profanity; 1 post/60 s per hashed IP; path stored only if it matches `^[a-z0-9/_-]{1,40}$`.
- [ ] **A · I-F9** A11y: keyboard-only run; screen reader reads banner, slider, plaintext; contrast ≥4.5:1; reduced motion; 0 axe violations.
- [x] **C · I-F10** Offline: network off + new path → cached page, status 404, "carrier lost" banner.
- [ ] **C · I-F11** README final, AI disclosure, credits, `npm test` passes, gate script passes.

## Stretch (only after the H12 demo checkpoint)
- [x] **B · I-F12** Visit memory: call sign, "welcome back" on visit 2, chapter 3 on visit 3, hidden station after 3 distinct lost paths.
- [x] **A · I-F13** EN / हिन्दी / Español sidebands (`i18n.js`), follows `navigator.language`.
- [ ] **C · I-F14** Ghost stations for paths lost by ≥3 visitors (labelled "not a real page", never navigate).

## Before submit (H18-21)
- [ ] Judge visit rehearsal: 2 invented URLs, DevTools Doc filter shows 404, zero console errors, leave from a fresh tab.
- [ ] Never reuse the event sample's 40.4 MHz or "Tune to" wording.
- [ ] 60 s video · project story · repo public · live URL in the haX.baby workspace.
