# KILO-404 feature spec

Code comments cite these IDs (`F3`, `F8`, …). Acceptance checks are what the tests, `scripts/gate.sh`
and the e2e suite verify.

| ID | Feature | Acceptance |
|---|---|---|
| F1 | True 404 on any path | `npm run gate -- https://HOST`: shallow, nested, `/api/nope` and query-string paths return 404; `/` and assets return 200 |
| F2 | Banner + escape | Above the fold at 360×640; first Tab = best match, then Home; Back hidden when `history.length<=1`; Home works in a fresh tab |
| F3 | Fuzzy route matcher | `test/matcher.test.js`: typos find the right page; garbage is never confident; never auto-redirects |
| F4 | Broadcast | Deterministic per path; NATO spelling of the path; one 5-digit block per path segment; typed into `role="log"` |
| F5 | Back panel + one-time pad | `test/cipher.test.js`: checkerboard round trip, pad add/sub inverse ×1000. UI: screws (or the decode lamp, or P) → pad → Apply pad → plaintext naming the matched path; instant under reduced motion |
| F6 | Station dial | `role="slider"`; arrows ±0.005 MHz, PageUp/PageDown between stations, Enter visits; `aria-valuetext` gives title + signal; touch drag at 360px |
| F7 | Sound | No AudioContext before the first click; toggle with `aria-pressed`; static + per-URL melody; Narrate hidden if unsupported |
| F8 | Intercept log (guestbook) | GET latest 20; POST preset + ≤40-char slot; rejects links, HTML, contacts and unkind words (incl. look-alike letters and the path); 1 post per minute per hashed IP, enforced by a UNIQUE index |
| F9 | Accessibility | Keyboard-only run; screen reader reads banner, slider, plaintext; contrast ≥4.5:1; reduced motion; 0 serious/critical axe violations |
| F10 | Offline | Network off: known pages come from cache; unknown paths get the cached receiver with status 404 and a "carrier lost" banner |
| F11 | Docs | README run steps, AI disclosure, credits; `npm test` and the gate pass |
| F12 | Visit memory | Call sign; "welcome back" on visit 2; chapter 3 on visit 3; hidden station after 3 distinct lost paths |
| F13 | Sidebands | EN / हिन्दी / Español, follows `navigator.language` |
| F14 | Ghost stations (not built) | Paths lost by ≥3 visitors, labelled "not a real page", never navigate |
