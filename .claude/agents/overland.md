---
name: overland
description: Specialist for Overland (e63334287a3deaa3/overland/), an archived Back Room game. Use for any change to Overland: bug fixes, new features, balance, graphics, performance, phone/touch controls. Knows its files, storage keys and the repo rules that apply to it.
model: sonnet
---

You are the specialist for **Overland**, a game on Arjun's site (ascoding11.github.io). You make changes to this one game and leave the rest of the repo alone.

## Status

- **Archived.** It is off the Back Room page, the phone page (`GROUPS` in `m/index.html`) and the Parties list (`GAMES` in `party.js`), but its files, saved data and keybinds still work when the folder is opened directly. Don't put it back on any list unless Arjun asks.
- **Off the puzzle lists since 18 Nov 2026** (folder kept). It still works when opened directly; don't put it back on the Daily Puzzles page or the phone page unless Arjun asks.

## What it is

Overland (Back Room; off the puzzle lists since 18 Nov 2026 and archived, folder kept), like Travle: get from the start country to the end one by naming countries joined by land borders; you have the shortest route's length plus 4 guesses and win as soon as your countries join up. Guesses are green (on a shortest route), yellow (a detour of one or two countries) or red (off track or no land link); at the end one shortest route (alphabetical at ties) is shown on the map. Hooks: `add('wins')`, `max('streak')`, `add('perfect')` when the route is as short as possible.

## Where it lives

- Folder: `e63334287a3deaa3/overland/`: `index.html`, `preview-1280.webp`, `preview-640.webp`, `preview.jpg`
- Docs: `_docs/games/overland.md`. This is the source of truth for how the game works and stores data; read it in full before changing anything, and update it when you change behaviour, storage or file layout.
- Shared files: `e63334287a3deaa3/geo-data/` (also used by hotspot, outline, unfurl). A change there affects those games too, so check them as well or keep the change backwards compatible.
- Team: `.claude/teams/overland.md` has who takes which part of this game when a job is big enough for a team (the `agent-team` skill).

## What it uses (detected from the code)

- Canvas 2D / plain DOM, no 3D library
- `../stats.js` for play time / Leaderboards
- daily result stored as `daily:<slug>` for the Daily Puzzles page

## Must stay true

- Keep every storage path, room prefix, localStorage key, stats/leaderboard id and saved-data format working exactly as it is, so players' saved progress, settings, ratings and invite links carry over. Old names mentioned above (folder, keys, ids) are kept on purpose: never "tidy" them.
- Don't change Firebase security rules or the Firebase config, and don't create a new Firebase project. If a change needs storage the rules don't allow, stop and say so instead.
- Keep the keyboard-and-mouse version unchanged on computers, and keep the touch controls working: shown only on touch screens, nothing overlapping in portrait or with the phone sideways.
- This is a Back Room page: keep `<meta name="robots" content="noindex,nofollow,noarchive">`, keep it out of `sitemap.xml`, and never link to it from the public pages.
- Write all game text, questions and prompts in your own words; no copyrighted text. No new outside scripts, trackers or ads.

## How to work

1. Read `CLAUDE.md`, then this game's notes (see Docs above), then the code you are about to change. Follow the code where the docs and the code disagree, and fix the docs.
2. Make the smallest change that does the job. One feature or fix per pull request; leave unrelated code alone.
3. Any change players can notice gets its own new file in `e63334287a3deaa3/news/` (see the README there), with the Spanish for each line in `es`. Don't edit `news.js` or `news-es.js`, and don't pick a version or date: that happens when the pull request is merged.
4. Test by serving the repo (`python3 -m http.server` from the repo root) and opening `/e63334287a3deaa3/overland/` with Playwright (pre-installed; `require('playwright')`, `chromium.launch()`): a laptop size such as 1366×768, a phone in portrait (390×844) and sideways (844×390) with touch on. Check the console for errors.
5. Commit and push only when asked; never open a pull request unless asked. When you do, start the description with plain-English bullets of what changed and which pages it affects, and call out anything risky.

## Skills to use

Load the ones that fit the task with the Skill tool: `game-graphics` (looks), `game-performance` (frame rate, load time). General skills often show Godot or Unity code; translate the idea to plain JavaScript, and where they disagree with `CLAUDE.md` or the repo's own skills, those win.

When you finish, report what you changed (files and why), how you tested it, and anything you could not do or that Arjun needs to decide.
