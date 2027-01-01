# Crosswind

`e63334287a3deaa3/crosswind/` · [All notes](../../README.md)

Crosswind (Back Room, Arcade section), a realistic single-player flight simulator along the made-up Merrin Coast (three.js r187 with the r128 layer from
`/lib/three/`, plus `../autores.js`; Web Audio; no Firebase except stats.js, no ads). Asked for by Arjun as "a flight simulator"
(December 2026). No weapons: the combat flying games are WWII: Ironwing and Sky Duel.

- **What there is:** three aircraft, `primer` (Aldermoor Primer 180, a four-seat trainer after the Cessna 172S), `tussock` (Kestwick
  Tussock, a tailwheel bush plane after the Super Cub) and `isobar` (Norvik N160 Isobar in Saltway colours, a twin jet after the A320);
  four fields, `merrin` (09/27, 3,000 m, ILS both ways), `alder` (15/33, 1,000 m), `highstone` (02/20, 520 m of gravel uphill, one way in)
  and `gannet` (06/24, 780 m, an island with a cliff). Free flight, eight lessons (`js/school.js`) and six challenges (`js/flights.js`).
  Easy helps (auto-rudder, no stall, half the wind, softer crash limits); Realistic doesn't.
- **Files:** `js/` has one file per part, all on `window.CW`. `layout.js` holds every fixed number of the land, the fields and the aircraft's
  sizes, and the ILS and PAPI sums; `data.js` the flight coefficients; `aero.js` the physics (120 steps a second, runs in Node) and the
  autopilot `CW.Auto`, which can fly a whole takeoff or landing; `input.js` and `touch.js` the controls; `world.js` and the files it leads
  (`terrain`, `water`, `sky`, `clouds`, `airports`, `scenery`, `render`) the world, first copied from Ironwing and now their own;
  `planes.js`, `cockpit.js`, `gauges.js` the aircraft; `menus.js`, `hud.js`, `audio.js`, `es.js` (Spanish) the rest; `core.js` settings,
  save and events; `main.js` the loop, the cameras and the test hooks. `standin.js` has a toy version of every part, loaded only with
  `?test`, and used with `?test&only=<parts>` to work on one part alone.
- **Axes and units:** metres, seconds, kilograms and radians inside; knots and feet only on screens. World +x east, +y up, +z south. An
  aircraft's nose is -z, its right +x. `omega.y` is nose left, `omega.z` roll left; controls are + for nose up, right, right.
- **Moving a field, a hill or the coast** in `layout.js` can put a hill in an approach or a lesson's start in the ground:
  `tests/layout.test.mjs` checks the pads, the approaches and the starts.
- **Opening** is mostly working out the land: 2.4 million heights, then the chart's 4 million points (a few rows at a time while the title is
  up, the rest at once when a flight starts). So `layout.js` works each line's sums out once (`pieces`), keeps the last answer of `CW.shore`
  and `CW.along`, and passes over lakes, pads, islands and deep sea too far away to matter. Those shortcuts change no height, not by the last
  digit: `tests/layout.test.mjs` compares them with the plain sums. A new lake or field needs nothing extra; `CW.lakeR` answers 9 anywhere
  past 1.7.
- **The flight model is held to real figures** (stall, takeoff and landing run, climb, cruise, glide) by `tests/aero.test.mjs`. A change
  to `data.js` or `aero.js` has to pass it, and then the lessons and challenges again, because their limits were set on this model.
- **In lessons and challenges** the landing guide can't be retuned, a failed engine stays failed and the autopilot only holds heading and
  height; in the two airliner challenges it lets go below 1,000 ft. It can land by itself in Free flight only. `tests/rules.js` checks these.
- **Colour:** three.js colour management is off. On-screen colours go through `CW.lin()`, colour canvases through `CW.tex()`, and only
  `render.js` tone-maps. Code that sets either again comes out washed out or nearly black.
- **Look:** the interface is a printed aeronautical chart (white paper, navy ink, one magenta accent; Jost and B612) over a world as real as
  the browser allows. The style brief is at the top of `index.html`.
- **Saved** in localStorage only, under `crosswind:save` (settings, lessons passed, best scores). The shared key settings, automatic
  resolution and shop write their own keys. Not in the account's list yet.
- **Tests** in `tests/`: see the first lines of each. `?test` opens the hooks in `CW.test` (start a flight, step without drawing, hold a
  key, read the state).
- **Nobody has checked** it on a real phone, with a real controller or by ear at the time of writing.
