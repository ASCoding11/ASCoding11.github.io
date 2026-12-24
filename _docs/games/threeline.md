# Threeline

`e63334287a3deaa3/threeline/` · [All notes](../../README.md)

Threeline (**preview, admin page only**: `window.TL_PREVIEW` at the top of its `index.html` shows "Not available
yet" to anyone without the `threeline:preview` flag, which the admin page's "Threeline" card sets; localhost always
opens; `noindex`, no Back Room card, phone row, typed address, sitemap or What's new entry until it opens), a
single-player third-person story action game in five chapters (three.js r187 with `../autores.js`; no Firebase, no
ads). Three people in three versions of one city, Marlow (brick and trams), Dez (rain and neon) and Pip (glass and
gardens), can each throw a *line*, a living cord to swing from; the first three chapters are one each, then the
cities are sewn together and you change between them at once while the other two fight beside you. A free-swing mode
has any of the three in any city.

**It is an original story:** it was asked for as "like" well-known films about a swinging hero, and only the feel is
meant. Never add masks, webs, spiders, wrist shooters, a red-and-blue suit, or those films' people, villains,
scenes, lines, faces or voices. No gore, swearing or sexual content. Read its `DESIGN.md` before changing it;
`CREDITS.md` lists every outside asset.

- **Files:** plain scripts in `js/`, all on `window.TL`: `body.js` (moving: the pendulum, wall runs, dives; every
  number is there, and `tests/sim.js` checks it without a picture), `lines.js` (what a line may hold: only real
  walls and beams), `hero.js`, `fight.js`, `foes.js`, `machines.js` (bosses), `mates.js` (the other two), `geo.js`
  and `city.js` (buildings: one material, a block to a draw), `street.js`, `cam.js`, `kit.js` and `levels/base.js`
  (what chapters are written with), `script.js` (every spoken line), `es.js` (Spanish), `sound.js`, and
  `levels/ch1.js` to `ch5.js`. The renderer and animation began as another of the site's games; these copies are its
  own.
- **Saved** in localStorage only: `threeline:save` (chapter reached, save point, best times) and
  `threeline:settings`. Neither is in the account's list yet.
- **Rules worth keeping:** a line never holds to thin air; the tremble before a blow is the cue to dodge, so every
  attack needs one; a fall off a fighting roof brings you back up (`ringStep` in `kit.js`); Ctrl is never a control.
  Voices are computer-made and in English only. After changing a line in `script.js`, change `es.js` and make its
  voice again with `tools/audio/voices.py`. `tests/README.md` says how to play a chapter by script.
