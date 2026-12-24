# Slide Squad

`e63334287a3deaa3/drift/` · [All notes](../../README.md)

Slide Squad (Back Room; **preview, admin page only**: `window.DRIFT_PREVIEW` at the top of its `index.html` sends
anyone without the `drift:preview` flag, which the admin page's "Slide Squad (preview)" button sets, back to the
Back Room before the game loads; localhost always opens it. While it is a preview it has no Back Room card, phone
row, typed address, Games page, leaderboard, Parties or Online entry, or What's new entry, and invite links open
nothing: to play together, everyone opens it from the admin page and types the same room code. `new-games-launch.md`
has the steps to open it), an original 3D drifting game: slide, hold it, link corners, bank the points, build a
garage (three.js r187 from `/lib/three/r187/` with `../autores.js`, `../modelkit.js`, `../carkit.js` and
`../scenery.js`; Web Audio; Firebase only for stats.js and online rooms under the prefix `df`). The ten cars, six
places, names, art and sounds are ours: no real car makers, badges or models, and nothing from other drifting games.
Credits are only ever earned by driving; nothing is for real money.

- **Files.** `js/core.js` (window.DR) is the driving, scoring, cars, parts and bots with no drawing, stepped 120
  times a second, and runs in node. `js/places.js` has the six places (Overflow Lot, Rustwater Dock, Kettle Ring,
  Owl Pass, Neon Nine, Glass Lake), their loops, walls, grip (`mu`), marker posts and goals; `js/world.js` builds
  and lights each one; `js/cars.js` the looks (paint, stripes, kits, wheels, smoke, and `details`: panel gaps,
  vents, lamps, door numbers); `js/fx.js` the pooled smoke and tyre marks, both with a hard cap (smoke is the
  dearest thing on screen, so its puffs are eight-sided, lit per corner, and few; `ease` in `game.js` thins it on a
  computer that can't hold about 42 frames a second, and `light` watches for a slow computer from the title screen
  on: it turns Low graphics on within 1 to 3 seconds, cuts the resolution to as little as half, and calls `relight`,
  which swaps in a new canvas and carries on where the player was, because edge smoothing can only be chosen when a
  canvas is new. The cut is remembered in `drift:lite`; a setting the player picked is kept); `js/garage.js` the
  garage scene; `js/audio.js` every sound, made in code; `js/net.js` online; `js/game.js` the menus, modes, camera,
  controls and saving; `es.js` the Spanish; `places/` the pictures on the place cards.
- **Driving.** Two axles, a rear tyre whose grip is shared between drive and side force, weight that moves under gas
  and brake, turbo lag and an automatic gearbox. `help` (Steering help, 80% to start) is a co-driver that finds the
  countersteer for the angle asked for and leans against a spin; the handbrake turns most of it off, so spinning
  stays possible. Letting go of the gas straightens the car.
- **Scoring.** A chain earns by angle, speed and time; swapping sides, posts, walls and tandems raise its multiplier
  (up to x8). It banks 1.7 seconds (`SC.grace`) after the car straightens, and is lost to a spin, a hard hit or a
  reset. Call `DR.bank` when a run ends.
- **Modes.** Lesson, score run (2 minutes; three medals, one chain goal and one posts goal a place), free drift,
  battle against five bots, Daily slide (one place and loaned car a day, from the date), online battle and relaxed
  rooms. Bots are driven before the start from the round's id (`makeBots`, always all five in order, because each
  keeps clear of the ones before it), so every browser has the same ones and they need no messages; offline ones
  score less until you have won four battles (`G.ease`), online ones always score 70% (`EASY`).
- **Online.** Rooms `rooms/df-<code>`, up to 8, open ones `cruise-1…5` and `clash-1…5`, through the game relay. Each
  browser writes only its own node: `n, c, x, z, h, ts` (what the shared rules need) plus car, look, speed, turning,
  slide and points. The Ranked switch and Leaderboard button from stats.js sit in the Drive online panel
  (`data-board-in="#netRank"`), so they can never cover the steering. Whoever has been there longest is the host and
  carries `rd` (round id, place, start time); if they leave, the next one keeps the same round. Other cars are
  projected forward along their curve (`Net.move`), and cars only nudge each other.
- **Saved** in this browser: `drift:save` (credits, cars, parts, tuning, looks, bests, daily, settings),
  `drift:name`, `keybinds:drift`. `clean()` repairs whatever it reads. While `DRIFT_PREVIEW` is on, Settings has
  **Unlock everything** (`drift:unlock`): it plays on a copy of the save, `drift:test`, with every car, part and
  look open, sends nothing to stats or Elo, and never writes the real save; once the game opens, the switch and the
  copy are ignored. Stats: `run-<place>`, `chain`, `golds`, `cars`, `daily`, `runs`, `botwins`, `wins`.
- **Tests.** `node e63334287a3deaa3/drift/tests/core-check.js` (add `quick`, or a place id) drives every car on
  every place with on/off keys and times the basic moves. Run it after any change to `core.js` or `places.js`.
