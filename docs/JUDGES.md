# For judges: KILO-404 in 60 seconds

Live: https://kilo-404.kilo-404.workers.dev

## Try it
1. Open a made-up address, e.g. **/operater** (typo) or **/deep/lost/page** (nested). DevTools → Network → Doc shows **404**.
2. Read the first line: what happened, the strongest nearby signal (best match), Home. That's the help.
3. Watch the teleprinter: the station spells *your* address in the radio alphabet, then sends it as 5-digit groups.
4. When the amber **Incoming transmission** lamp lights (a few seconds after the broadcast), click it. The one-time pad decodes the groups, digit by digit, into a note naming the page you meant. (Or press **P**, or take out the four screws.)
5. Tune the dial (arrow keys work): every real page is a station; closer to your typo means a stronger signal.
6. Open the same lost address in a fresh tab and press Home. It still works.

## Receipts
Run from a clean checkout. Results below are from the latest run.

| Check | Command | Result |
|---|---|---|
| Gates 1-2 on the live host | `npm run gate -- https://kilo-404.kilo-404.workers.dev` | 9/9 PASS |
| Unit tests (matcher, cipher round trip ×1000, moderation incl. 22 adversarial cases, API, limits) | `npm test` | 88/88 pass |
| Browser tests (gates, decode by lamp and by screws, keyboard, offline, 360px, reduced motion) | `npm run e2e` | 19/19 pass |
| Accessibility (axe-core, WCAG 2.1 A/AA) | in `npm run e2e` (`tests/e2e/a11y.spec.js`) | 0 serious or critical on the 404 page (fresh and decoded) and home |
| Lighthouse, mobile, 404 page | [`docs/evidence/lighthouse-404-mobile.json`](evidence/lighthouse-404-mobile.json) | Accessibility 100 · Performance 99 · CLS 0.04 · SEO 50 by design (404 + noindex) |

## How the decode is real
- Your path, spelled out, is encoded with a **straddling checkerboard** (the scheme Cold-War numbers stations used) and added digit-by-digit (mod 10, no carry) to a pad seeded from the URL ([`cipher.js`](../public/assets/404/cipher.js)).
- The back panel subtracts the same pad. Nothing is pre-computed or hardcoded; [`test/cipher.test.js`](../test/cipher.test.js) checks the round trip.

## Kindness and safety
- The guestbook is mostly preset phrases plus a 40-character slot. Links, contacts, HTML and unkind words are refused, including look-alike letters and invisible characters. An unkind-looking lost path is never published.
- One post per minute per daily-salted IP hash, enforced by a unique index. No trackers, no third-party requests, strict CSP.
