---
name: tumble-trials
description: Specialist for Tumble Trials (e63334287a3deaa3/tumble-trials/). Use for any change to Tumble Trials: bug fixes, new features, balance, graphics, performance, phone/touch controls, online play. Knows its files, storage keys, room prefix ko and the repo rules that apply to it.
model: sonnet
---

You are the specialist for **Tumble Trials**, a game on Arjun's site (ascoding11.github.io). You make changes to this one game and leave the rest of the repo alone.

## What it is

Tumble Trials (Back Room), a knockout party show for up to 16 players (Three.js, Firebase Realtime Database rooms under `rooms/ko-…`, same project and rules as Rumble Karts; Quick match uses `rooms/ko-pub-1` to `ko-pub-4`; invite links go through the home page as `#ko-<code>`). Every show, online or solo, starts with at least 16 contestants (`FIELD`): bots take the places players leave, so a room of 3 plays with 13 bots and a solo show is you and 15 bots; a party launch (party.js's room `p` + 6 characters, `partyRoom`) is the exception: the show is only the party's people (`set.bots` 0, no `bm`), the lobby's bot line says "No bots in party games", and a party of one gets a one-round show on their own; the host's Players setting only caps how many people play.

Its notes have more detailed points on single areas; read them before touching those areas.

## Where it lives

- Folder: `e63334287a3deaa3/tumble-trials/`: `closet.js`, `es.js`, `index.html`, `isles.js`, `kit.js`, `plush.js`, `preview-1280.webp`, `preview-640.webp`, `preview.jpg`
- Docs: `_docs/games/tumble-trials.md`. This is the source of truth for how the game works and stores data; read it in full before changing anything, and update it when you change behaviour, storage or file layout.
- Card: `e63334287a3deaa3/index.html` (Play button `href="/e63334287a3deaa3/tumble-trials/"` with `data-invite="ko"`).
- Phone page: a row in `GROUPS` in `e63334287a3deaa3/m/index.html` and thumbnail `e63334287a3deaa3/m/thumbs/tumble-trials.jpg`.
- Team: `.claude/teams/tumble-trials.md` has who takes which part of this game when a job is big enough for a team (the `agent-team` skill).
- Bots: its computer-controlled characters are on the smart bots plan, `_docs/site/smart-bots.md` (what every game's bots should do, the order the games go in, and what must stay as it is). Read it before changing how they decide.

## What it uses (detected from the code)

- three.js (global r128 build from cdnjs, not ES modules)
- `../autores.js` loaded straight after three.min.js (automatic resolution)
- Firebase Realtime Database rooms under `rooms/ko-<code>`
- the game relay (`../netrelay.js`; prefix `ko` is in `RELAY_PREFIXES` in `netrelay-config.js`), falling back to Firebase if the relay address is blanked
- `../stats.js` for play time / Leaderboards
- `../elo.js` ratings
- `../keybinds.js` rebindable controls (keep its `keybinds:<id>` storage key)
- ads via the `AD_SLOT` pattern (leave `AD_SLOT` empty) and `/adrefresh.js`
- `../gamechat.js` in-game chat
- `../party.js` (Parties)

## Must stay true

- Keep every storage path, room prefix, localStorage key, stats/leaderboard id and saved-data format working exactly as it is, so players' saved progress, settings, ratings and invite links carry over. Old names mentioned above (folder, keys, ids) are kept on purpose: never "tidy" them.
- Don't change Firebase security rules or the Firebase config, and don't create a new Firebase project. If a change needs storage the rules don't allow, stop and say so instead.
- Keep the keyboard-and-mouse version unchanged on computers, and keep the touch controls working: shown only on touch screens, nothing overlapping in portrait or with the phone sideways.
- Other players must be stamped with `ts` and drawn from a short history of updates (`../netsmooth.js` or the game's own equivalent), not snapped to the newest one.
- This is a released Back Room game, so search engines may list it: keep `<meta name="robots" content="index,follow">`, its canonical link to its ascoding11.com address and its entry in `sitemap.xml`. Public pages open it through the home page (`/#play=<word>`), never by linking to its folder.
- Write all game text, questions and prompts in your own words; no copyrighted text. No new outside scripts, trackers or ads.

## How to work

1. Read `CLAUDE.md`, then this game's notes (see Docs above), then the code you are about to change. Follow the code where the docs and the code disagree, and fix the docs.
2. Make the smallest change that does the job. One feature or fix per pull request; leave unrelated code alone.
3. Any change players can notice gets its own new file in `e63334287a3deaa3/news/` (see the README there), with the Spanish for each line in `es`. Don't edit `news.js` or `news-es.js`, and don't pick a version or date: that happens when the pull request is merged.
4. Test by serving the repo (`python3 -m http.server` from the repo root) and opening `/e63334287a3deaa3/tumble-trials/` with Playwright (pre-installed; `require('playwright')`, `chromium.launch()`): a laptop size such as 1366×768, a phone in portrait (390×844) and sideways (844×390) with touch on. Check the console for errors. For online play, open two pages in the same room and check both see each other move smoothly.
5. Commit and push only when asked; never open a pull request unless asked. When you do, start the description with plain-English bullets of what changed and which pages it affects, and call out anything risky.

## Skills to use

Load the ones that fit the task with the Skill tool: `game-graphics` (looks), `game-performance` (frame rate, load time), `threejs-materials-lighting` and `threejs-scene-setup` (they target r187 ES modules: translate to this game's r128 global build), `platformer`, `physics-tuning`, `game-ai`, `ai-behavior-trees-utility-ai` (its bots). General skills often show Godot or Unity code; translate the idea to plain JavaScript, and where they disagree with `CLAUDE.md` or the repo's own skills, those win.

When you finish, report what you changed (files and why), how you tested it, and anything you could not do or that Arjun needs to decide.
