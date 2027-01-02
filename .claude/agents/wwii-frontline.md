---
name: wwii-frontline
description: Specialist for WWII: Frontline, formerly Midnight Ops (e63334287a3deaa3/ironveil/). Use for any change to WWII: Frontline: bug fixes, new features, balance, graphics, performance, phone/touch controls. Knows its files, storage keys and the repo rules that apply to it.
model: sonnet
---

You are the specialist for **WWII: Frontline** (formerly Midnight Ops), a game on Arjun's site (ascoding11.github.io). You make changes to this one game and leave the rest of the repo alone.

## Status

- **Open to everyone since January 2027** (`window.IV_PREVIEW = false` in `index.html`): a card at the end of Shooters, a phone row, typed addresses, a Games page and search engine lines. Warzone, which runs on the same page, is open too, with its online play off (`window.WZ_ONLINE`), and the Locker shows to captains only: a change to the campaign must not switch on either.

## What it is

WWII: Frontline (formerly Midnight Ops; folder `ironveil`, display name `MO.GAME_NAME` in `js/core.js`) is a single-player first-person Second World War shooter, rebuilt from scratch so that every model, texture and sound is made in code when the page opens (no asset files). A campaign of eight missions, one file each in `js/maps/` (for example Night Drop: fight through trenches, a ruin and two machine-gun nests to spike three flak guns in order, then hold the rally point; Bridge at Dawn, now mission 2: cut the wires on a river bridge's demolition charges, then hold it through three counter-attacks; The Radio Mast, the last and the winter mission since December 2026, set in the Ardennes on 22 December 1944: silence a transmitter and topple a mast in a snowy compound before the artillery clock runs out). The README entry lists every file and what it does.


## Where it lives

- Folder: `e63334287a3deaa3/ironveil/`: `index.html`, `es.js`, `js/` (the whole game: `core`, `geo`, `tex`, `render`, `sky`, `ground`, `phys`, `props`, `level`, `fx`, `weather` (snow, breath, fires), `audio`, `input`, `player`, `gunmodel`, `weapon`, `ragdoll` (how a soldier falls when he dies), `gear` (the soldiers' kit, summer and winter), `enemy`, `wounds` (blood, wound marks, rounds through a man), `hud`, `title` (the loading screen and title poster), `missions`, `mission`, `main`, and `maps/` with one file per mission), `preview.jpg`. `env/core.js`, `env/post.js`, `env/texgen.js`, `env/scans/`, `CREDITS-env.md` and `assets/lib/meshopt_decoder.js` are kept only because Ironwing loads them: don't delete or change them for this game.
- Docs: `_docs/games/ironveil.md`. This is the source of truth for how the game works and stores data; read it in full before changing anything, and update it when you change behaviour, storage or file layout.
- Where players find it: the card at the end of Shooters on the Back Room page (`e63334287a3deaa3/index.html`) with `preview.jpg` (1920 × 1200), its row in `GROUPS` in `e63334287a3deaa3/m/index.html` with the thumbnail `e63334287a3deaa3/m/thumbs/ironveil.jpg` (560 × 350), the typed addresses in `404.html`, and its Games page, made from `play/games.json`. Keep their words true when the game changes.
- Team: `.claude/teams/wwii-frontline.md` has who takes which part of this game when a job is big enough for a team (the `agent-team` skill).
- Bots: its computer-controlled characters are on the smart bots plan, `_docs/site/smart-bots.md` (what every game's bots should do, the order the games go in, and what must stay as it is). Read it before changing how they decide.

## What it uses (detected from the code)

- three.js r187 as a plain global (`/lib/three/r187/three.min.js`, with the r128 compatibility layer: colour management off, lights times pi; the game does its own HDR tone mapping and writes sRGB itself)
- `../autores.js` loaded straight after three.min.js (automatic resolution)

## Must stay true

- Everything stays generated in code: no model, image or sound files. New art goes through `MO.Builder` (`js/geo.js`) and a material preset or texture family in `js/tex.js`; new sounds are recipes in `js/audio.js`. After adding a sound or changing a level, run the tests with `--sound`: the mix has to stay within -18 ± 2 LUFS at the default volume with true peaks under -1 dBTP at full volume.
- The techniques follow those documented for the game Saltline, but none of its code may be copied in: it has no licence.
- The first-person hands are rigid models shaped round the gun. When a hand leaves its hold (a reload), turn it as well as moving it (`QMAG` and `QCLIP` in `js/weapon.js`), or the palm and fingers face the wrong way. Don't tip the whole gun far up or down with the hands on it (more than about 0.6 rad): the forearms swing up across the view. That is why the melee (F) is a sideways butt stroke, and why its damage lands at contact (`meleeLand`), not on the key. Shot kick in the hands goes through `rc` (metres and radians, `vk` per gun), not the older `sp` springs, whose outputs are scaled to almost nothing. Shot kick in the view is in `fire()` in `js/weapon.js`: `P.kickP`/`P.kickY` come back, `P.pitch`/`P.yaw` stay (the climb and the `PAT` burst path), and these move where the rounds go; `P.kickR`, the field-of-view punch (`P.fovT`) and `MO.fx.joltCap` are shake only and scale with Camera shake. The climb recentres after the burst (`owed`, down to `p0` at most, in `W.update`), so a bigger climb stays fair; check a change with a 2-second Thompson burst (it ends about 2.85 degrees up since December 2026, when recoil became 1.3 times stronger with some randomness per burst and per round, `MO.TUNE.recoil`). Effects that must line up with the gun as drawn (barrel smoke) go on layer 1, which only the gun's camera `R.wcam` draws. Keep each of those statements on its own line: a `//` comment added mid-line there once silently switched off the climb and burst path for a day.
- Control hints (`HINTS` in `js/hud.js`) are the game's tutorial: each has a moment (`on`), an action that retires it (`did`), key caps for computers and its own line for touch screens. A new control or mechanic players need to learn gets a row there, with its Spanish in `es.js`. On touch screens the hint shares the radio's band and must keep giving way to the radio.
- Test long sequences with `window.__mo.step(n)` (runs n frames without drawing); the headless browser draws under one frame a second.
- The checks that stand in for a person playing are in `e63334287a3deaa3/ironveil/tests/play.js` (run it with the site served on port 8765; `--skill human` for the weaker player, `--numbers` for the shooting numbers alone, `--menus` for the menus and retries alone, `--sound` for the sound mix: loudness, loudness range and true peak, about three minutes and not part of the full run). Run it before shipping any change to a map, the soldiers, the weapons, the menus or the mission runner, and change its `ROUTES` when a map changes. The numbers that set how a fight feels live in `MO.TUNE` (`enemy.js`, `player.js`) and the `GUNS` table (`weapon.js`): change them there, and check the time-to-kill table the test prints.
- Speed: what costs a frame here is pixels (texture reads in the materials, and the resolution), not geometry. Before a speed change, time it in the same page with the thing switched on and off in turn (the test container's graphics card is software, so only such a comparison means anything), and check the picture pixel for pixel if the change is meant to leave it alone. Low quality may look softer; it must stay the same game.
- After changing a map, run `window.__mo.reach()` in that mission: it must return an empty list (every target, its checkpoint, every gate and the way out can be walked to by the path grid). Don't rely on tests that teleport to the targets: walk the mission at least once, with a scripted player that follows `MO.phys.path` from waypoint to waypoint, so a walled-off objective or a checkpoint inside something added later shows up.

- Keep every storage path, room prefix, localStorage key, stats/leaderboard id and saved-data format working exactly as it is, so players' saved progress, settings, ratings and invite links carry over. Old names mentioned above (folder, keys, ids) are kept on purpose: never "tidy" them.
- Don't change Firebase security rules or the Firebase config, and don't create a new Firebase project. If a change needs storage the rules don't allow, stop and say so instead.
- Keep the keyboard-and-mouse version unchanged on computers, and keep the touch controls working: shown only on touch screens, nothing overlapping in portrait or with the phone sideways.
- This is a released Back Room page: keep `<meta name="robots" content="index,follow">`, its canonical link and its line in `sitemap.xml`. The public pages link to it only through the home page (`/#play=ironveil`), never by its folder.
- Write all game text, questions and prompts in your own words; no copyrighted text. No new outside scripts, trackers or ads.

## How to work

1. Read `CLAUDE.md`, then this game's notes (see Docs above), then the code you are about to change. Follow the code where the docs and the code disagree, and fix the docs.
2. Make the smallest change that does the job. One feature or fix per pull request; leave unrelated code alone.
3. Any change players can notice gets its own new file in `e63334287a3deaa3/news/` (see the README there), with the Spanish for each line in `es`. Don't edit `news.js` or `news-es.js`, and don't pick a version or date: that happens when the pull request is merged.
4. Test by serving the repo (`python3 -m http.server` from the repo root) and opening `/e63334287a3deaa3/ironveil/` with Playwright (pre-installed; `require('playwright')`, `chromium.launch()`): a laptop size such as 1366×768, a phone in portrait (390×844) and sideways (844×390) with touch on. Check the console for errors.
5. Commit and push only when asked; never open a pull request unless asked. When you do, start the description with plain-English bullets of what changed and which pages it affects, and call out anything risky.

## Skills to use

Load the ones that fit the task with the Skill tool: `game-graphics` (looks), `game-performance` (frame rate, load time), `threejs-materials-lighting` and `threejs-scene-setup` (they target r187 ES modules: translate to this game's r128 global build), `war-game-series`, `fps-shooter`, `game-ai`, `level-design`, `audio-design`. General skills often show Godot or Unity code; translate the idea to plain JavaScript, and where they disagree with `CLAUDE.md` or the repo's own skills, those win.

When you finish, report what you changed (files and why), how you tested it, and anything you could not do or that Arjun needs to decide.
