---
name: open-world-game
description: Build or extend Slickwater (e63334287a3deaa3/slickwater/), the site's original open-world driving and getaway game, or start another open-city game on the same pattern. Use for any change to its systems, missions, heat and patrol, districts, vehicles, people or HUD, and read it before the narrower skills city-streaming, vehicle-handling and traffic-and-crowds.
---

# Open-world game (Slickwater)

Slickwater is the reference. Its `DESIGN.md` is the code contract and wins over this file; the style brief is at the
top of `js/core.js`. Read both, then `_docs/games/slickwater.md`, before changing anything. The repo's `CLAUDE.md`
wins over everything.

## Stay original

The genre's mechanics are free to use. Nothing else is. The game has its own name, city, map, districts, people,
police force (the Harbor Patrol), vehicles with invented names and no maker badges, HUD and words. Never add a
name, place, character, map shape, font, sound, radio station, meter design or screen wording taken from an
existing game: no row of stars for heat, no "busted" or "wasted". Other games' footage and write-ups are reference
for how systems behave. The tone is light: nobody dies, people who are hit tumble and run, the player is "caught"
or "knocked out". No gore, no real-world symbols or brands.

## How it is put together

- three.js r187 with the site's r128 layer, plain scripts, no build step, everything made in code. One namespace
  `SW`; one IIFE per file; each registers `SW.system({ name, order, init, reset, step, frame })`. Fixed 60 Hz step,
  interpolated draw.
- Every system must run with any other missing (`?only=a,b`). Guard `SW.other && ...` and talk through events.
- Gameplay reads `SW.city` data, never rendered meshes. A visual change must not move a wall.
- Feel numbers live in `SW.TUNING` with units. Colours come from `SW.PAL` through `SW.lin`.
- No allocation in `step` or `frame`. Never change the number of lights.
- Graphics: High and Low looks in `render.js` (see DESIGN.md, "Graphics"). Geometry on `SW.R.vc` carries a `surf`
  attribute (`SW.R.SURF`) so the detail shader knows asphalt from glass; detail is drawn from world position, not
  textures.
- Update order: player 10, vehicles 20, traffic 30, peds 40, heat 50, mission 60, stream 70, hud 80, audio 90.
- `SW.input.pressed()` is cleared by the fixed step, so anything that reacts to a press must do it in `step`.

## Budgets (targets until measured on a real laptop and phone)

200 draw calls and 300k triangles a frame, shadows included; 18 ambient cars (10 on Low), 7 with full physics, 10 parked; 28 people
(14 on Low); 4 patrol cars; 1.5 ms of chunk building a frame. Measured in the first milestone with the software
renderer: about 45 to 80 draw calls; since the new models (December 2026) 190k to 296k triangles in a busy street on High
and 90k to 112k on Low. Frame time on real hardware has
not been measured: do that before raising any cap.

## Heat and the Harbor Patrol (heat.js)

- A crime does not raise heat by itself. A person with line of sight calls it in after `TUNING.peds.reportTime`
  (the player can leave or scare them first), or a patrol unit sees it, which counts at once.
- The search zone is a circle fixed where the player was last seen and re-centres only on a sighting. Heat clears
  after `TUNING.heat.lose` seconds outside the zone and unseen. Changing cars while unseen halves the distance at
  which units recognise the player.
- Levels are rows of a `LEVELS` table (units, tactics, zone radius). Levels 1 and 2 exist; add 3 to 5 as rows, not
  as new code paths.
- Units spawn on a road, 90 to 160 m away, out of view and with no line of sight. They drive through `veh.ctrl`
  only: perceive, pick a role (chase, flank, block), path on the road graph, steer. No rubber-banding.
- Tune to the measured escape rate from `tests/heat-check.js` (10 seeded bot runs a level): about 40 to 80% at
  level 1 and 20 to 60% at level 2. The first milestone measured 40% and 40%. That driver has the streets to itself:
  `tests/esc.js` measures the same with traffic, on foot and in the first two jobs. Use 40 goes or more; 20 is mostly luck.

## Missions (mission.js, js/missions/)

A mission is a registered object: `SW.missions.register({ id, title, giver, brief, start, requires, reward, setup,
step, cleanup, on })` with the `ctx` helpers in `DESIGN.md`. Adding one is adding a file to `js/missions/` and to
the list in `index.html`. Rules: few fail states; more than one way through; crimes that are part of the script do
not raise heat (`ctx.scripted`, `ctx.suppress`) and everything else the player does still can; lines are short and
written in your own words; expose phases with `ctx.phase()` so a test can follow.

## Build order for a new game of this kind

1. Identity and style brief. 2. Skeleton and contract (core, city data, render, input, main) by one author.
3. In parallel, one owner per file, each tested alone: streaming, vehicle, player, traffic and people, heat, HUD,
missions, sound. 4. Integrate and play through headless. 5. Content as data. 6. Measure on real hardware.
Systems where one wrong choice damages the others (streaming, handling, population, pursuit) go to the strongest
model; content and interface under a written rule can go to a cheaper one.

## Checking

Serve the repo root and run `tests/<name>-check.js` for the system you touched (list at the end of `DESIGN.md`).
They step the game with `window.__sw` and never measure speed. Look at screenshots of anything visual. The sound
mix has been measured only; say so until someone has listened. Report which checks ran.
