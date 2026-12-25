# Submission: KILO-404 (404 Hackathon, haX.baby)

## Project title
```
KILO-404: a radio station for pages that don't exist
```

## What did you build, and how?
```
I picked the Haunted world, The Last Transmission.

KILO-404 treats a dead link as a radio station that went off air, and the 404 page is the receiver. Numbers stations always creeped me out a little: a voice reading digits to somebody, and you never find out who. Here the digits are for you.

Say you type /operater. The page tells you it doesn't exist and suggests The Operator, with a Home button next to it. You can leave right there. If you stay, the station spells your typo back in the radio alphabet and sends it as groups of five digits. After a few seconds a lamp comes on. Click it (or press P, or undo the four screws on the back panel) and you get a one-time pad. The digits decode one group at a time into a message that names the page you were looking for. So the secret is also the directions home.

There's a dial where every real page is a station. Each wrong address gets its own tune, but sound stays off until you turn it on. You can leave a short note for the next lost person. It works in English, Hindi and Spanish, remembers you if you come back, and loads offline once you've visited.

It's plain HTML, CSS and JavaScript with no framework, hosted on Cloudflare Workers. Missing paths return a real 404 at any depth. The guestbook is a small Worker with a D1 database and a word filter. The cipher is a straddling checkerboard plus a one-time pad, worked out from the URL, so it's a puzzle and not real security. Tests: 88 unit and 19 browser. Axe found no serious issues, and Lighthouse gave accessibility 100 on mobile in a local run.

No third-party art, fonts or sound in the site. Dev tools: Wrangler, Playwright, axe-core, Lighthouse. The video was made in Remotion with an AI voice from ElevenLabs (elevenlabs.io).
```

## Live site URL
```
https://kilo-404.kilo-404.workers.dev
```

## A broken link that shows your 404
```
https://kilo-404.kilo-404.workers.dev/operater
```

## Public repository
```
https://github.com/TavishAgarwal/KILO-404
```

## 60-second video (optional)
```
https://youtu.be/5C6-Uv8G6AU
```

## AI tools used, and what for
```
Claude, in Claude Code with the WOZCODE plugin, did most of the building. It researched other 404 pages, compared ideas with me, wrote the code, tests, styling and copy, translated the Hindi and Spanish, reviewed the project (including with AI sub-agents), ran the checks and the deploys I approved, and drafted and edited these answers. It also made the video in Remotion.

ElevenLabs made the voiceover in the video (voice: Roger). The site has no AI voice, and there are no AI-generated images or music.

I set the goal, picked the direction, made the decisions, approved the deploys, and handled the accounts and submission.
```
