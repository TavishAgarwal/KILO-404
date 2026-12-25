# KILO-404 · the numbers station for lost pages

**Every dead link is a station that went off air. We built the receiver.**

Live: **https://kilo-404.kilo-404.workers.dev**. Try a page that doesn't exist:
- [/logbok](https://kilo-404.kilo-404.workers.dev/logbok) (a typo, so the station finds the page you meant)
- [/deep/lost/page](https://kilo-404.kilo-404.workers.dev/deep/lost/page) (nothing close, so it sends you home)

Built for the [404 Hackathon](https://hax.baby/hack404/problem) (haX.baby), world **04-A Haunted · The Last Transmission**.

![The KILO-404 receiver on /logbok: a plain banner offering The Logbook, then the station spelling the typo in the radio alphabet above its code groups](docs/receiver.jpg)

## The idea

Real numbers stations read groups of digits over shortwave to listeners nobody can see. When you land on a page that doesn't exist here, **Station Kilo-Four is already broadcasting it**:

1. **Plain help first.** The top of the page says what broke, offers the page you most likely meant, and has Home and Back. Skip everything else and you still get home.
2. **The station reads your typo back to you,** letter by letter in the radio alphabet (`/ghost` → `STROKE · GOLF · HOTEL · OSCAR · SIERRA · TANGO`). Then come five-digit code groups, one block per path segment. Your broken path sets the frequency, the code and a short tune, so `/ghost` and `/deep/lost/page` look and sound different, and the same typo always sounds the same.
3. **The secret.** Something rattles inside the receiver. Unscrew the back panel (or press **P**, or wait for the amber **Incoming transmission** lamp after the broadcast) to find a one-time pad. Apply it, and the digits decrypt into a message from the night operator: **the address of the page you were looking for.** The helpful answer *is* the hidden reward.
4. **The dial.** Every real page is a station. The closer it is to what you typed, the stronger its signal.
5. **The intercept log.** A guestbook of the lost: leave a short, kind message for the next listener.
6. **It remembers you.** On the second visit the station welcomes you back by call sign. On the third, the operator's story moves on. After three different lost addresses, a hidden station appears at the far end of the dial.

Also: sound with a visible mute (off until you click), three languages (English, हिन्दी, Español), and it works offline.

![The back panel after applying the pad: digit-by-digit subtraction and the decoded message pointing to /logbook](docs/decoded.jpg)

## How the cipher works

The cipher is real, implemented from scratch in [`cipher.js`](public/assets/404/cipher.js):
- A **straddling checkerboard** turns the message into digits. The 7 most frequent letters take one digit; everything else takes two, behind the blank columns 2, 5 and 8.
- A **one-time pad**, seeded from your broken path, is added digit by digit **mod 10 without carrying**, the way paper pads were used.
- Decoding subtracts the pad and reads the board backwards. Tests prove the round trip for 1,000 random strings.

## A true HTTP 404

```
$ curl -I https://kilo-404.kilo-404.workers.dev/ghost
HTTP/2 404
content-type: text/html

$ curl -I https://kilo-404.kilo-404.workers.dev/deep/lost/page
HTTP/2 404
```

- [`wrangler.jsonc`](wrangler.jsonc) sets `assets.not_found_handling: "404-page"`. Any path that matches no file gets [`public/404.html`](public/404.html) **with status 404**, at any depth ([Cloudflare docs](https://developers.cloudflare.com/workers/static-assets/routing/static-site-generation/)). No redirects and no SPA catch-all.
- Only `/api/*` runs Worker code, and unknown API routes return the same page with 404.
- Offline, the service worker serves real pages from its cache and answers every unknown path with the cached receiver, still with `status: 404`.
- `npm run gate -- <url>` checks 9 paths: 6 invented (shallow, nested, with a query string, under `/api`) must return 404, and 3 real ones must return 200.

## Accessibility and performance
- The banner comes first. Tab order: Skip to Home → best match → Home → Back → All stations.
- The dial is a real `role="slider"`: arrows (Shift for big steps), PageUp/PageDown between stations, Home/End, Enter to visit. It announces values like "7.550 megahertz, The Logbook, strong signal".
- Screws, pad and buttons are native buttons; results go to `role="status"` regions. The radio-alphabet line is read as the plain path for screen readers.
- `prefers-reduced-motion` stops all drift, typing and wobble, and decoding becomes instant.
- Every text color pair we checked passes WCAG AA (lowest 5.27:1).
- [axe-core](tests/e2e/a11y.spec.js) finds 0 serious or critical WCAG 2.1 A/AA issues on the 404 page (fresh and decoded) and the home page.
- Lighthouse (mobile, simulated throttling, local server) on the 404 page: accessibility 100, performance 99, CLS 0.04 ([report](docs/evidence/lighthouse-404-mobile.json)). SEO is 50 on purpose: a 404 with `noindex`.
- All 12 modules are preloaded in parallel and the station list is inlined, so the best match appears without a second round trip.
- No framework, no images in the page, no web fonts, no audio files. The whole 404 page (HTML, CSS, JS) is about 27 KB gzipped.

## Stack
- Static site in `public/`, no runtime dependencies.
- Cloudflare Workers static assets + a small Worker ([`src/worker.js`](src/worker.js)) for `/api/intercepts`, backed by Cloudflare D1.
- Moderation ([`src/moderate.js`](src/moderate.js)): mostly preset phrases, plus a 40-character free slot that rejects links, contacts, HTML and a word-level blocklist. Before matching it folds leetspeak, fullwidth and look-alike (Cyrillic/Greek) letters and strips invisible characters; an unkind-looking lost path is dropped (stored empty), never published. One post per minute per daily-salted IP hash, enforced by a unique index so parallel posts can't slip through. Posting is refused if the salt secret is missing. Only short, plain paths are stored; query strings never are.
- Security headers on every page ([`public/_headers`](public/_headers)): a strict Content-Security-Policy (`'self'` only, no inline script), `nosniff`, `no-referrer`.
- Web Audio (generated in the browser), optional speechSynthesis, a service worker.
- Tests: 88 unit tests on Node's built-in `node:test` (matcher, cipher, broadcast, moderation incl. an adversarial set, API, shared limits), and 19 Playwright browser tests (gates, decode, keyboard, offline, 360px, reduced motion, axe). Judges: see [`docs/JUDGES.md`](docs/JUDGES.md).

## Run locally (no install needed)
```bash
npm test
```
```bash
npm run serve
```
`npm run serve` starts http://localhost:8787 and mimics Cloudflare: real files return 200, misses return `404.html` with status 404, same API checks and headers, and the guestbook is kept in memory.

Browser tests (uses your installed Google Chrome; without it run `npx playwright install chromium` and set `PW_CHANNEL=chromium`):
```bash
npm install && npm run e2e
```

## Deploy
```bash
npm install && npx wrangler login
```
```bash
npx wrangler d1 create kilo404
```
Put the `database_id` in `wrangler.jsonc`. Set the salt for the IP hash (any long random string; posting is refused without it):
```bash
npx wrangler secret put IP_HASH_SALT
```
```bash
npx wrangler d1 migrations apply kilo404 --remote && npm run deploy
```
```bash
npm run gate -- https://YOUR-WORKER.workers.dev
```

## AI disclosure
- **Claude (Anthropic), in Claude Code with the WOZCODE plugin:**
  - researched existing 404 pages and techniques
  - proposed and compared concepts, then chose the numbers-station direction
  - wrote the code, tests, styles, copy and the Hindi and Spanish translations
  - ran the local and live checks
  - reviewed the project with AI sub-agents
  - set up the deploy scripts and ran the approved deploys
  - drafted the submission text and the walkthrough video (rendered with Remotion)
- **ElevenLabs (elevenlabs.io):** AI voiceover in the walkthrough video only (voice "Roger").
- No AI-generated images or music, and no AI voice in the site itself.
- **Tavish Agarwal:** set the goal, chose the direction, made the decisions, approved each deployment, and handled the accounts, sign-in and submission.


## Credits
- No third-party code, fonts, images or audio. All sounds are generated in the browser.
- Palette from the hax.baby Haunted world brief. Station names, call signs, story and copy are original.
- Straddling checkerboard and one-time pad: historical techniques, implemented from scratch.

## License
MIT, see [`LICENSE`](LICENSE).
