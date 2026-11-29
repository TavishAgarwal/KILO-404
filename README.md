# KILO-404

**A numbers station that broadcasts your lost page.** Built for the [404 Hackathon](https://hax.baby/hack404/problem) (haX.baby), world **04-A Haunted · The Last Transmission**.

Every dead link is a station that went off air. When you land on a missing page, Station Kilo-Four is already broadcasting it. Your broken URL is read out as coded five-digit groups, one block per path segment. Find the one-time pad hidden in the receiver's back panel and decrypt the message: it tells you where the page you wanted really is. If you don't want to play, the first thing on screen already says what broke and links you to the right page and to Home.

**Live:** https://kilo-404.kilo-404.workers.dev · try a page that doesn't exist, like https://kilo-404.kilo-404.workers.dev/blog/2024/helo

> Status: MVP deployed. Checklist: [TASKS.md](TASKS.md).

## What's in the page
- **Plain help first.** What broke, the most likely page you meant (fuzzy matching on every path segment), Home, and Back only if there is history.
- **The broadcast.** Your broken path decides the frequency, the code groups (one block per path segment) and a short tune. The same typo always sounds the same.
- **The secret.** Unscrew the receiver's back panel, find the one-time pad, apply it. The digits are a real straddling-checkerboard + mod-10 pad cipher, and the decoded message names the page you wanted.
- **The dial.** Every real page is a station. The closer it is to your typo, the stronger its signal. Keyboard: arrows, Shift+arrows, PageUp/PageDown, Home/End, Enter.
- **The intercept log.** A guestbook of the lost: leave a message for the next listener (a preset phrase plus up to 40 characters, moderated).
- **It remembers.** Visit 2 welcomes you back by call sign. Visit 3 moves the operator's story on. After 3 different lost paths, a hidden station appears at the end of the dial.
- **Sound with a mute** (off until you click), **three languages** (EN, हिन्दी, Español), **works offline**.

## Stack
- Static site in `public/`, no framework, no runtime dependencies, no build step except `sitemap.json`.
- Cloudflare Workers with static assets. A small Worker (`src/worker.js`) serves only `/api/*`.
- Cloudflare D1 for the intercept log. Moderation in `src/moderate.js` (word-level blocklist with leetspeak folding, no links, no contacts, honeypot, 1 post per minute per hashed IP).
- Web Audio (procedural, no audio files), speechSynthesis (optional), a service worker for offline use.
- Tests use Node's built-in `node:test` (Node 20+).

## Run locally (no install needed)
```bash
npm test
```
```bash
npm run serve
```
`npm run serve` starts `scripts/serve.mjs` on http://localhost:8787. It copies Cloudflare's behavior: real files return 200, any miss returns `404.html` with status 404, and `/api/intercepts` is kept in memory.

## Deploy to Cloudflare
```bash
npm install
```
```bash
npx wrangler login
```
```bash
npx wrangler d1 create kilo404
```
Paste the printed `database_id` into `wrangler.jsonc`, then:
```bash
npx wrangler d1 migrations apply kilo404 --remote
```
```bash
npx wrangler secret put IP_HASH_SALT
```
```bash
npm run deploy
```
```bash
npm run gate -- https://kilo-404.YOUR-SUBDOMAIN.workers.dev
```

## How the 404 works (true HTTP 404)
- `wrangler.jsonc` sets `assets.not_found_handling: "404-page"`. Any path that matches no file gets the nearest `public/404.html` **with status 404**, at any depth ([Cloudflare docs](https://developers.cloudflare.com/workers/static-assets/routing/static-site-generation/)).
- No redirects, no SPA catch-all. The 404 page uses absolute asset URLs, so it renders the same at `/ghost` and `/deep/lost/page`.
- `run_worker_first: ["/api/*"]` sends only API calls to the Worker, and unknown `/api/*` routes return 404 too.
- Offline, the service worker answers navigations with the cached page and `status: 404`.

Check it yourself:
```bash
curl -I https://YOUR-HOST/this-route-does-not-exist
```
```bash
npm run gate -- https://YOUR-HOST
```
Expect `404` for invented shallow and nested paths, and `200` for `/` and assets.

## Accessibility
- Plain-language banner first.
- First tab stops: the best match, then Home.
- The dial is a keyboard `role="slider"` and the transcript is a `role="log"`.
- `prefers-reduced-motion` gives a static receiver with an instant decode.
- Sound stays off until you click.
- Tested at 360px.

## AI disclosure
- TODO: list every AI tool used and what it assisted with, before submitting. For example: Claude (Claude Code), which planned the idea and generated this scaffold.

## Credits
- No third-party code, fonts, images or audio. Sounds are generated in the browser.
- Palette from the hax.baby Haunted world brief.
- The cipher scheme (straddling checkerboard + one-time pad) is a historical technique, implemented from scratch.
- Station lore, call signs and copy are original.
