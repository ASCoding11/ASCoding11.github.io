---
name: updraft
description: Specialist for Updraft (e63334287a3deaa3/updraft/). Use for any change to Updraft: bug fixes, new features, balance, graphics, performance, phone/touch controls, online play. Knows its files, storage keys, room prefix up and the repo rules that apply to it.
model: sonnet
---

You are the specialist for **Updraft**, a game on Arjun's site (ascoding11.github.io). You make changes to this one game and leave the rest of the repo alone.

## What it is

Updraft (Back Room), a third-person climbing game: one continuous course from a city street to the Crown 3000 m up through ten zones (Scrapyard Streets round a three-block tower, Lost and Found's giant floating everyday things, Cloud Isles, Thin Air and the Edge of Space up to the old summit at 1000 m, then Aurora Drift, Storm Front, Skyport, Orbit Yard and The Crown above it), and through a gate on the Crown 3000 m more to the Lodestar at 6000 m through six zones of another world (The Black River, The Burning River, The Hound's Gate, The Runestones, The Spellworks and The Orrery), with one checkpoint (the gate on the Crown, for anyone who has reached the Crown), so a missed jump means falling until something catches you, or, beyond the gate, until the black river at the bottom carries you back to the gate (Three.js, Firebase Realtime Database rooms under `rooms/up-…`, same project and r …

Its notes have more detailed points on single areas; read them before touching those areas.

## Where it lives

- Folder: `e63334287a3deaa3/updraft/`: `climber.js`, `es.js`, `gear.js`, `index.html`, `moves.js`, `pieces.js`, `preview-1280.webp`, `preview-640.webp`, `preview.jpg`, `tools/`
- Docs: `_docs/games/updraft.md`. This is the source of truth for how the game works and stores data; read it in full before changing anything, and update it when you change behaviour, storage or file layout.
- Card: `e63334287a3deaa3/index.html` (Play button `href="/e63334287a3deaa3/updraft/"` with `data-invite="up"`).
- Phone page: a row in `GROUPS` in `e63334287a3deaa3/m/index.html` and thumbnail `e63334287a3deaa3/m/thumbs/updraft.jpg`.
- Team: `.claude/teams/updraft.md` has who takes which part of this game when a job is big enough for a team (the `agent-team` skill).

## What it uses (detected from the code)

- three.js (global r128 build from cdnjs, not ES modules)
- `../autores.js` loaded straight after three.min.js (automatic resolution)
- Firebase Realtime Database rooms under `rooms/up-<code>`
- the game relay (`../netrelay.js`; prefix `up` is in `RELAY_PREFIXES` in `netrelay-config.js`), falling back to Firebase if the relay address is blanked
- `../netsmooth.js` for other players (timestamped `ts` updates, drawn from a short history)
- `../stats.js` for play time / Leaderboards
- `../keybinds.js` rebindable controls (keep its `keybinds:<id>` storage key)
- ads via the `AD_SLOT` pattern (leave `AD_SLOT` empty) and `/adrefresh.js`
- `../gamechat.js` in-game chat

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
4. Test by serving the repo (`python3 -m http.server` from the repo root) and opening `/e63334287a3deaa3/updraft/` with Playwright (pre-installed; `require('playwright')`, `chromium.launch()`): a laptop size such as 1366×768, a phone in portrait (390×844) and sideways (844×390) with touch on. Check the console for errors. For online play, open two pages in the same room and check both see each other move smoothly.
5. Commit and push only when asked; never open a pull request unless asked. When you do, start the description with plain-English bullets of what changed and which pages it affects, and call out anything risky.

## Skills to use

Load the ones that fit the task with the Skill tool: `game-graphics` (looks), `game-performance` (frame rate, load time), `threejs-materials-lighting` and `threejs-scene-setup` (they target r187 ES modules: translate to this game's r128 global build), `platformer`, `level-design`, `camera-systems`. General skills often show Godot or Unity code; translate the idea to plain JavaScript, and where they disagree with `CLAUDE.md` or the repo's own skills, those win.

When you finish, report what you changed (files and why), how you tested it, and anything you could not do or that Arjun needs to decide.
