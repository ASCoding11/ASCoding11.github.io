# Stormrig

`e63334287a3deaa3/stormrig/` · [All notes](../../README.md)

Stormrig (working title; the name lives in `SR.GAME_NAME` in `js/core.js` and in the loading screen at the top of
`<body>`; **preview, admin page only**: `window.SR_PREVIEW` at the top of its `index.html` shows "Not available yet"
to anyone without the `stormrig:preview` flag, which the admin page's "Stormrig" card sets; localhost always opens;
`noindex`, no Back Room card, phone row, typed address, sitemap or What's new entry until it opens; the phone
thumbnail waits in `m/thumbs/stormrig.jpg`), a single-player third-person story action game in five chapters and a
Patrol mode (three.js r187 with `../autores.js` and `../loadscreen.js`; no Firebase, no ads). Kit, a lifeboat
mechanic, is held in a mine under the sea, builds a walking boiler out of scrap behind the guards' backs, breaks out
in it, goes home to a lighthouse and builds a suit that flies.

**It is an original story:** it was asked for as "like" a well-known armoured-hero film, and only the kind of game
is meant. Never add that film's names, suit shapes, red and gold, round chest light, face plate, villains, scenes,
lines or music. Nobody is killed: people are knocked out cold. No swearing or sexual content. Read its `DESIGN.md`
(world, suits, chapters, look, rules, code) before changing it.

- **Files:** plain scripts in `js/`, one per system, all on `window.SR`, each with its use written at the top:
  `core.js` (every feel number is in `SR.TUNING`), `foot.js`, `kettle.js` and `bird.js` (Kit on foot, in the scrap
  suit, in the flying one), `foes.js`, `guard.js`, `machine.js`, `hermit.js` and `breakwater.js` (who is in the
  way), `combat.js`, `rag.js` (falling bodies), `chars.js`, `anim.js` and `poses.js` (how people move), `rig.js`,
  `suit.js` and `suitup.js` (suits made of plates), `build.js` (the building jobs), `render.js`, `mat.js`,
  `rooms.js` (the lit rooms behind the ferry's windows), `water.js` and `fx.js`, `cam.js`, `hud.js`, `menu.js`,
  `wait.js` (the loading screen before a chapter), `touch.js`, `audio.js`, `lines.js` (every spoken line), `es.js`
  (Spanish), and `js/levels/`. People move with Agent 00X's library of real motion capture; it was built before the
  shared `motionkit/` and doesn't use it. Groundbreaker and Threeline began as copies of this engine, so a fix in
  one doesn't reach the others.
- **Saved** in localStorage only: `stormrig:save` (chapter and save point reached, best times, patrol lamps, paint)
  and `stormrig:settings`. Neither is in the account's list yet.
- **Rules worth keeping:** going down is never the end, you always get back up near the fight; on foot, light is
  what gives you away; every blow of a boss shows itself first; whatever a scene sets must also hold when the player
  skips it; every new effect has to be looked at on Low too, which draws without the HDR steps; Ctrl is never a
  control.
- **Words:** voices are computer-made and in English only; Spanish has subtitles, menus and tips. After changing a
  line in `lines.js`, change `es.js`, run `python3 tools/es-check.py`, and make its voice again with
  `tools/audio/voices.py`.
- **Made by script:** the suits, machines, both worlds, people's packing, sounds and music all come out of `tools/`
  (`tools/README.md`; Blender's Python, no hand-made files), so change the script and run it again. Outside assets
  and licences: `CREDITS.md`.
- **Tests** (`tests/README.md`): `tests/whole.js` plays the whole story from title to last end card by itself, on a
  phone's screen too. Measured at Medium: up to about 60 draw calls and 390,000 triangles a frame. Not yet checked
  on a real graphics card, on loudspeakers, on a real phone, or in Safari or Firefox.
