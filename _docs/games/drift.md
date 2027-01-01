# Slide Squad

`e63334287a3deaa3/drift/` · [All notes](../../README.md)

Slide Squad (Back Room, in Cars; open to everyone since 27 December 2026, an admin-only preview before that: the switch
is still `window.DRIFT_PREVIEW` at the top of its `index.html`, now `false`; its own addresses are ascoding11.com/slide-squad
and /drift), an original 3D drift racing game: race five rivals on six circuits, slide to fill a boost, or slide for points alone;
build a garage (three.js r187 from `/lib/three/r187/` with `../autores.js`, `../modelkit.js`, `../carkit.js` and
`../scenery.js`; Web Audio; Firebase only for stats.js and online rooms under the prefix `df`). The ten cars, six
places, names, art and sounds are ours: no real car makers, badges or models, and nothing from other drifting games.
Credits are only ever earned by driving; nothing is for real money.

- **Files.** `js/core.js` (window.DR) is the driving, scoring, cars, parts and bots with no drawing, stepped 120
  times a second, and runs in node. `js/places.js` has the six places (Overflow Lot, Rustwater Dock, Kettle Ring,
  Owl Pass, Neon Nine, Glass Lake), their loops, walls, grip (`mu`), marker posts and goals; `js/world.js` builds
  and lights each one, race dressing included; `js/race.js` is the racing, also with no drawing; `js/cars.js` the looks (paint, stripes, kits, wheels, smoke, and `details`: panel gaps,
  vents, lamps, door numbers; its last argument, `rival`, draws the other five in a race more cheaply, and nothing else
  may use it, so battles and online cars keep their looks); `js/fx.js` the pooled smoke and tyre marks, both with a hard cap (smoke is the
  dearest thing on screen, so its puffs are eight-sided, lit per corner, and few; `ease` in `game.js` thins it on a
  computer that can't hold about 42 frames a second, and `light` watches for a slow computer from the title screen
  on: it turns Low graphics on within 1 to 3 seconds, cuts the resolution to as little as half, and calls `relight`,
  which swaps in a new canvas and carries on where the player was, because edge smoothing can only be chosen when a
  canvas is new. The cut is remembered in `drift:lite`; a setting the player picked is kept); `js/garage.js` the
  garage scene; `js/audio.js` every sound, made in code; `js/net.js` online; `js/game.js` the menus, modes, camera,
  controls and saving; `es.js` the Spanish; `places/` the pictures on the place cards.
  `earlytap.js` is the first script in the page, so a menu tap made while the game is still loading counts
  ([earlytap.md](../site/earlytap.md)); keep it first.
  On Low graphics nothing casts a shadow, so races at the lot, pass, lake and city don't keep casting scenery apart
  from the rest (`put` in `world.js`), which saves draw calls; a race on the pass also draws its big still meshes in
  32 m patches (`slice`, `look`), only the ones in view. A race may cost 131,000 triangles and 100 calls on Low.
- **Driving.** Two axles, a rear tyre whose grip is shared between drive and side force, weight that moves under gas
  and brake, turbo lag and an automatic gearbox. `help` (Steering help, 80% to start) is a co-driver that finds the
  countersteer for the angle asked for and leans against a spin; the handbrake turns most of it off, so spinning
  stays possible. Letting go of the gas straightens the car.
- **Speed.** `QUICK` at the top of `core.js` makes every car quicker than the numbers in the car list (grip, power,
  gears and how willingly it turns), for you, bots, rivals and online alike. The garage bars divide it out again, so
  they read as they always did. Change it and the places' goals, medals and bots need checking with it.
- **Race** (offline only; the first choice on the Drive screen). `DR.raceOf(id)` in `places.js` is a place's circuit
  and laps, `DR.newRace({place, car, up, tune, level, name, seed})` in `race.js` the race: you and five rivals, a
  grid, lights, laps, order, wrong way, contact, and Did not finish if you are still out when every
  rival is home and the winner has been for 60 seconds. The same seed gives the same
  race. Rivals drive the same cars and tyres through `DR.step`. Rookie, Pro and Ace differ in how well they drive
  (`BRAIN`, and `EVEN` for a circuit that suits people more or less than it suits them) and in how many of your
  garage parts they get too: none, half or all of them. **Nobody is ever sped up for being behind.**
  `EVEN` touches only the rivals, not the test driver in your seat. December 2026: it eases Pro on the pass, the city and
  the lake so a practised player in the first car with no parts wins about half of the Pro races on all six circuits (it was
  none on the lake), and eases Ace so that car can win there at all (race-lab's best driver won 0 of 72 in it). Ace is still the hardest everywhere.
  Rustwater Dock's Ace is not eased: race-check's R5 wants 75 km/h laps from it and it has nothing to spare. On the lake, easing
  Rookie under 0.87 leaves some of them never using boost (R16). Measure with `tests/race-lab.js`, 24 races or more: 12 is noise.
  The quicker rivals tend to start further up, but not in order, so they have cars to pass, and they use boost to get by as
  well as on the way out of a bend. Lined up fastest first they strung out from the first corner. A rival stopped nose to
  tail behind a parked car backs straight off to about 13 m and then swings round it (`A.wall`): with 10 m it can't turn
  in time, and backing slower than 5 m/s lets three of them block each other. On ice a slow getaway takes longer to count as stuck.
  In a race `W.env` is still the open place with its buildings and `G.race.env` is the circuit: the camera has to ask
  `W.env` what is in its way, and `parked()` in `world.js` leaves out any parked car that would stand on the circuit.
  Sliding, a clean pass and a little drafting fill the boost bar; Boost is `nitro` in the key settings (left Shift
  or E, gamepad B or X, a touch button that shows only in a race). If older saved keys already use one of those, the
  default moves to a free key (`boostKeys` in `game.js`) and the player's saved keys are left as they were. Racing pays
  credits (a race you didn't finish pays 60, "Taking part"), adds one to the `runs` stat and sends nothing to Elo.
- **Cup** (offline only; the second choice on the Drive screen). `DR.CUPS` in `race.js`: Street (3 races), Mountain (3) and Squad
  (all 6 places), at the strength picked for races. The rules are pure: `cupNew`, `cupAdd(cup, result)` (gives back a new cup, so one
  race can't count twice) and `cupPay`. 10, 7, 5, 3, 2, 1 points; not finishing scores 0; level on points goes to more wins, then the
  better last race. Each race pays as usual, and the top three get a prize after the last one, paid once with that race's credits,
  before the final standings show. The same five rivals come back (`newRace`'s `crew`), with off days (`3.5 * rnd()`): without them
  the same one won almost every Pro and Ace race. Without `crew` a race comes out exactly as before. A cup is never saved:
  `G.o.cup` is the cup before this race, `G.cup` after it, and leaving or closing the game ends it. A race in a cup can't be
  started over. Tests: race-check part C and the cup rule in `_tests/games/drift.mjs`.
- **What you read while racing** (computer sizes, tested). The race list redraws in the same frame as the big place
  number. The gaps ahead and behind sit on dark plates, vanish when there is nobody there, and never read 0.0. All six
  place cards fit on "Where to?" without scrolling (the pictures take whatever height is left), and a message goes to
  the top of the screen while that page or a dialog is open, so it never covers a card or a button.
- **Scoring.** A chain earns by angle, speed and time; swapping sides, posts, walls and tandems raise its multiplier
  (up to x8). It banks 1.7 seconds (`SC.grace`) after the car straightens, and is lost to a spin, a hard hit or a
  reset. Call `DR.bank` when a run ends.
- **Modes.** Race and cup (above), lesson, score run (2 minutes; three medals, one chain goal and one posts goal a place), free drift,
  battle against five bots, Daily slide (one place and loaned car a day, from the date), online battle and relaxed
  rooms. Bots are driven before the start from the round's id (`makeBots`, always all five in order, because each
  keeps clear of the ones before it), so every browser has the same ones and they need no messages; offline ones
  score less until you have won four battles (`G.ease`), online ones always score 70% (`EASY`).
- **Online.** Rooms `rooms/df-<code>`, up to 8, open ones `cruise-1…5` and `clash-1…5`, through the game relay. Each
  browser writes only its own node: `n, c, x, z, h, ts` (what the shared rules need) plus car, look, speed, turning,
  slide and points. The Ranked switch and Leaderboard button from stats.js sit in the Drive online panel
  (`data-board-in="#netRank"`), so they can never cover the steering. Whoever has been there longest is the host and
  carries `rd` (round id, place, start time); if they leave, the next one keeps the same round. A page that lost its own
  signal judges who is still here by `Net.asOf()` (`NetRelay.keepUp`), so it doesn't think everyone else left. A host who
  comes back after the others began the next battle joins theirs (`nextRound`), and a host looking at another tab still
  starts the next one (`Net.hid`, called from the send timer). A guest looking at another tab takes on the host's new battle
  there too, so that it carries that one on if the host leaves and it is next in line. The result of a battle is worked out 1.6 s after the end,
  so everybody's last score has arrived. `G.due` does it at once when the player leaves or the page closes first, and it
  counts whoever was there at the end, even if they have gone since. The last seat is checked by `NetKeep.enter`, so two
  people who press Join for it at the same moment don't both get in. Other cars are
  projected forward along their curve (`Net.move`), and cars only nudge each other.
- **Sheets on a short window:** the last buttons of Settings and How to drift sit in `.acts`, which sticks to the bottom
  of the sheet, so Done is always in view (its offsets are the padding of `.box`). While a sheet is open a message shows
  at the top, off those buttons.
- **Looks are slow to earn on purpose** (owner decision, January 2027: playing shouldn't buy looks quickly): stripes, kits,
  wheels and smoke cost 15,000 to 150,000 credits (`js/cars.js`), 25 times the old prices, against about 450 to 500 credits
  a minute. Cars, parts and what driving pays are as before, so nobody falls behind. Looks are saved by their place in
  those lists: never reorder them.
- **Looks with a price are on sale** since January 1, 2027, for credits from play: `LOOKS_OPEN = true` in `js/game.js`.
  Set to `false`, the Look tab leaves out stripes, kits, wheels and smoke a save doesn't own, and a heading with nothing left under it but
  the free one. Owners (`captains.js`, which arrives after the game) see and can buy them all. What a save owns stays
  its own, and paint, wheel colours, cars and parts are not touched.
- **Saved** in this browser: `drift:save` (credits, cars, parts, tuning, looks, bests, daily, settings,
  and `race`: last strength picked, and best time, lap and finish for each circuit, repaired by `DR.raceClean`; a save without it is fine),
  `drift:name`, `keybinds:drift`. `clean()` repairs whatever it reads. While `DRIFT_PREVIEW` was on, Settings had
  **Unlock everything** (`drift:unlock`): it plays on a copy of the save, `drift:test`, with every car, part and
  look open, sends nothing to stats or Elo, and never writes the real save; with the preview off, the switch and the
  copy are ignored. Stats: `run-<place>`, `chain`, `golds`, `cars`, `daily`, `runs`, `botwins`, `wins`.
- **Tests.** `node e63334287a3deaa3/drift/tests/core-check.js` (add `quick`, or a place id) drives every car on
  every place with on/off keys and times the basic moves, then checks three race rules (who is home, what an unfinished race
  pays, the reset key). Run it after any change to `core.js`, `places.js` or `race.js`.
  `node e63334287a3deaa3/drift/tests/race-check.js` (two to four minutes; `--part=`, `--place=`, `--full`) runs whole races
  on every circuit at every strength; run it after a change to `core.js`, `places.js` or `race.js`.
  Two checks came with the closer racing: R19, the last Rookie is home within 28 s of the first on each circuit and 22 s over
  all of them, and R20, a rival set down nose to tail behind a parked car gets round it in 15 s without being put back.
