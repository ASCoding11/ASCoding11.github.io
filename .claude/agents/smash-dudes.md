---
name: smash-dudes
description: Specialist for Smash Dudes (e63334287a3deaa3/kerfuffle/). Use for any change to Smash Dudes: bug fixes, new features, balance, graphics, performance, phone/touch controls, online play. Knows its files, storage keys, room prefix kf and the repo rules that apply to it.
model: sonnet
---

You are the specialist for **Smash Dudes**, a game on Arjun's site (ascoding11.github.io). You make changes to this one game and leave the rest of the repo alone.

## What it is

Smash Dudes (Back Room; it was called Kerfuffle, and the folder, storage keys, room prefix and stats keep that name so saved settings, keys and Leaderboard numbers carry over), an original platform fighter for 1 to 4 (the genre of Super Smash Bros: nobody has a health bar, every hit adds to a damage percent, and the higher it is the further the next hit launches you, until you leave the screen; the fighters, moves, stages, names and art are all our own). One self-contained `index.html` (Canvas 2D and Web Audio, no libraries, no image files: everything is drawn in code; fonts Anton and Kanit), `es.js` for its Spanish (lang.js; fighter, move and stage names stay in English), `preview.jpg`.

Its notes have more detailed points on single areas; read them before touching those areas.

## Where it lives

- Folder: `e63334287a3deaa3/kerfuffle/`: `es.js`, `index.html`, `locker.js`, `preview-1280.webp`, `preview-640.webp`, `preview.jpg`
- Docs: `_docs/games/kerfuffle.md`. This is the source of truth for how the game works and stores data; read it in full before changing anything, and update it when you change behaviour, storage or file layout.
- Card: `e63334287a3deaa3/index.html` (Play button `href="/e63334287a3deaa3/kerfuffle/"` with `data-invite="kf"`).
- Phone page: a row in `GROUPS` in `e63334287a3deaa3/m/index.html` and thumbnail `e63334287a3deaa3/m/thumbs/kerfuffle.jpg`.
- Team: `.claude/teams/smash-dudes.md` has who takes which part of this game when a job is big enough for a team (the `agent-team` skill).
- Bots: its computer-controlled characters are on the smart bots plan, `_docs/site/smart-bots.md` (what every game's bots should do, the order the games go in, and what must stay as it is). Read it before changing how they decide.

## What it uses (detected from the code)

- Canvas 2D / plain DOM, no 3D library
- Firebase Realtime Database rooms under `rooms/kf-<code>`
- `../netsmooth.js` for other players (timestamped `ts` updates, drawn from a short history)
- `../stats.js` for play time / Leaderboards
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
4. Test by serving the repo (`python3 -m http.server` from the repo root) and opening `/e63334287a3deaa3/kerfuffle/` with Playwright (pre-installed; `require('playwright')`, `chromium.launch()`): a laptop size such as 1366×768, a phone in portrait (390×844) and sideways (844×390) with touch on. Check the console for errors. For online play, open two pages in the same room and check both see each other move smoothly.
5. Commit and push only when asked; never open a pull request unless asked. When you do, start the description with plain-English bullets of what changed and which pages it affects, and call out anything risky.

## Skills to use

Load the ones that fit the task with the Skill tool: `game-graphics` (looks), `game-performance` (frame rate, load time), `game-feel`, `game-ai`, `input-systems`, `ai-behavior-trees-utility-ai` (its bots). General skills often show Godot or Unity code; translate the idea to plain JavaScript, and where they disagree with `CLAUDE.md` or the repo's own skills, those win.

When you finish, report what you changed (files and why), how you tested it, and anything you could not do or that Arjun needs to decide.
