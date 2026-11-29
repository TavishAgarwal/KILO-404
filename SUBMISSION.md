# Submission kit: KILO-404 (404 Hackathon, haX.baby)

Paste these into the haX.baby workspace. Submissions open 30 Nov 05:17 IST and close at 17:17 IST.

## Links
- Live site: https://kilo-404.kilo-404.workers.dev
- Verified 404 (shallow): https://kilo-404.kilo-404.workers.dev/logbok
- Verified 404 (nested): https://kilo-404.kilo-404.workers.dev/deep/lost/page
- Repository: https://github.com/TavishAgarwal/KILO-404

## World
04-A Haunted · The Last Transmission

## Project story (about 170 words)
Every dead link is a station that went off air. We built the receiver.

KILO-404 is a shortwave numbers station that broadcasts pages that don't exist. Land on a missing address and the top of the page tells you, in plain words, what broke and where you probably meant to go. Below it, Station Kilo-Four is already on air: it spells your typo back to you in the radio alphabet, then reads it out as five-digit code groups. Your broken path sets the frequency, the code and a little tune, so no two wrong turns sound the same.

If you're curious, something rattles inside the receiver. Unscrew the back panel and you'll find a one-time pad. Apply it and the code decrypts, using a real straddling checkerboard and mod-10 pad, into a note from the night operator: the address you were looking for. The helpful answer is the secret.

The dial treats every real page as a station; the closer it is to your typo, the stronger the signal. Lost visitors can leave a kind message for the next listener. The station remembers you, speaks three languages, and keeps working offline.

## AI disclosure (short version)
Claude (Anthropic) in Claude Code: research, concept comparison, code, tests, copy, Hindi/Spanish translations, verification and deploy scripts. Human: direction, decisions, review, testing, accounts and deployment. No third-party assets. Full version in the README.

## 60-second video script
- 0:00–0:10: type `/logbok`, open DevTools → Network → Doc and show **404**.
- 0:10–0:20: the banner offers The Logbook. Point out Home and Back.
- 0:20–0:40: turn Sound on, show the radio-alphabet line, press **P**, Apply pad, and let the message type out.
- 0:40–0:50: go to `/deep/lost/page`: three code blocks, a different tune, and the decoded message says go home.
- 0:50–1:00: Tab to the dial, use arrows and PageUp, switch to हिन्दी, then open Home in a fresh tab.

## Final checks before pressing submit
- [ ] `npm run gate -- https://kilo-404.kilo-404.workers.dev` prints 9 PASS.
- [ ] Two invented URLs in a fresh browser window: both show the receiver, and DevTools Doc shows 404.
- [ ] Home works from a fresh tab with no history.
- [ ] The README AI disclosure lists every tool you used.
