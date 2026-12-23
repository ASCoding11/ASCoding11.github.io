---
name: open-world-game
description: Build or extend Grand Burglary (e63334287a3deaa3/slickwater/), the site's open-world crime caper in a real Manhattan, or start another open-city game on the same pattern. Use for any change to its systems, missions, City Patrol, districts, vehicles, people, rooms or screens, and read it before the narrower skills city-streaming, vehicle-handling and traffic-and-crowds.
---

# Open-world game (Grand Burglary)

Grand Burglary (folder `slickwater/`, its old name) is the reference. Its `DESIGN.md` is the contract every part follows and
wins over this file; `MANHATTAN.md` says how the map is made and where its facts come from; `js/story/BIBLE.md` is the story;
`research/README.md` has what makes the genre good, with numbers. Read `DESIGN.md` whole before changing anything. The repo's
`CLAUDE.md` wins over everything. (`old/` is the game's first version, still playable: don't build on it.)

## Stay original

The genre's mechanics are free to use. Nothing else is. The streets, buildings and parks are New York's real ones, by name.
Everything else is ours: people, City Patrol, vehicles without maker badges, shops, hotels, stations' voices, screens, words.
Never add a name, place, character, font, sound, radio station, meter design or screen wording from an existing game: no row
of stars for heat, no "busted" or "wasted" on the screen. No real brands, and none that only change a letter. No sculptures
still in copyright: our own design stands there. The tone is a light caper a 13-year-old may play: bystanders tumble, run and
get up, nobody dies on the street, no gore. The World Trade Center memorial stays quiet: no weapons, no jobs, no jokes.

## How it is put together

- three.js r187 behind the site's r128 layer, plain scripts, no build step. One namespace, `RP`. `js/list.js` is the list of
  scripts, one file a line, a list for each part; Git joins it by itself, `node tests/list-check.js` says whether all is well.
- Every part is a system: `RP.sys.add(name, { order, load, init, start, clear, step, frame })`. `step` is the 60 Hz simulation,
  `frame` once a picture. `clear` leaves nothing behind. The main loop knows nothing else about you.
- `load` holds up the title, so it stays small: the player is in the street after about 11 MB. Everything else goes through
  `RP.sys.later(name, fn, rank)`, after the title. Until it is there you draw something plain, never nothing.
- Nothing takes more than 4 ms in one frame while playing: spread it over frames or do it in a worker. No garbage per frame.
- Colour management is off: `RP.col('#aabbcc')`. Every patched material has its own `customProgramCacheKey`, or three.js draws
  it with somebody else's shader. No lights of your own: sun, sky, lamps and headlights are done once for the whole city.
- Saves: `RP.part('yours', { defaults })`. Never rename or reuse a field that is already in players' saves.
- Every word a player sees goes through `RP.t('English')`, its Spanish into `js/es/<part>.js` in the same step.

## Budgets on Medium (no graphics card has been measured yet)

At most 300 draw calls and 1.0 million triangles in the busiest street, shadows included; Low 170 and 450 thousand. DESIGN.md
has the share of each part. `tests/weigh.js` lists what a view is made of. The full texture budget of a laptop is used up:
walls take 15 of 16.

## City Patrol (js/police.js)

- A crime does not raise heat by itself. Whoever saw or heard it steps away and calls it in, about eight seconds with a phone
  over their head: stop them, or be gone. What they saw becomes clues: face, clothes, car, weapon, and where.
- Officers come to that place and look round it. One who sees you has to know you by a clue that still holds. Out of sight,
  change clothes, car or its colour and that clue is dead. Out of sight long enough and it is over.
- Five levels: one car; two that box you in; shots if you are armed, and a road block; spike strips; a helicopter's light.
  There is always a gap to get out by. Being caught costs a fine and what you just took, never your guns.
- Units obey the same roads and physics as you. No rubber-banding, nothing appears in view.

## Missions (js/missions.js, js/story/)

Data, not code paths: `RP.missions.register({ id, who, giver, at, steps: [{ id, text, at, enter, check, fail, checkpoint }] })`
(DESIGN.md, 9). The city is never reset for one: `setup` puts your people in, `clear` takes them out. Few reasons to fail, each
said in plain words; a checkpoint before anything hard; more than one way through; short lines in your own words. A step's
`enter` must put the world right when somebody tries again from it. Play it start to finish with `tests/story-play.js`.

## Several chats at once

One lead, one chat a part, each on its own branch and its own files; only the lead merges. What made it work: a written contract
first; lists that Git can join (one line a thing); a check for every rule that has been broken once; each hand-over says what is
new, how it was checked and what isn't good yet. What went wrong: two parts building the same district (a rule now decides who
wins), and big data files committed again for small changes (they stay in the repo for ever: collect the corrections in a list,
make the file once).

## Checking

Serve the repo's root on port 8971 and run `node tests/play.js tests/smoke.js` before every push, then the `tests/<part>-check.js`
of what you touched. Pictures come from `tests/tour.js` and `tests/shot.js`: look at them by day, at dusk and at night, on Medium
and Low, next to what you know of the real place. The containers have no graphics card: judge speed by calls, triangles and
milliseconds of script, and say that nobody has measured a real one.
