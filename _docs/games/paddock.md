# Full Paddock

`e63334287a3deaa3/paddock/` · [All notes](../../README.md)

Full Paddock (Back Room; public since 1 January 2027, with **online play switched off**: `window.PADDOCK_ONLINE` at the
top of its `index.html` is `false`, which hides Race online, and room links open the game as usual. Turning it on also
needs the invites: `fp: 'paddock'` in the prefix lists of the root `index.html` and `m/index.html`, `data-invite="fp"`
on the card's Play button, and its `party.js` entry changed from solo), an original circuit racing game with 27 cars of every
kind, from a town hatchback to a stock car and a Grand Prix single-seater, on eight circuits (three.js r187 with
`../autores.js`, `../modelkit.js` and `../scenery.js`; Web Audio; no picture files needed to play). Cars have real
maker and model names (see Real car names below); every circuit, driver and sponsor is invented. Nothing is for real
money.

- **Files.** `js/core.js` (window.FP) is the driving: four tyres with load and slip, weight transfer, drivetrains,
  gears, downforce, the helps, walls, car-to-car contact and the rivals (`FP.Driver`); no drawing, fixed step, runs
  in node. `js/cars.js` is the one file with every maker, model, spec and engine sound; `js/tracks.js` the circuits
  (points, height, width, banking, kerbs, walls) and the racing line and braking speeds worked out from them;
  `js/career.js` prices, events, licence tests, rivals' fields and medal times; `js/career-ui.js` their screens;
  `js/world.js` draws a circuit and `js/trackside.js` what stands round it (below); `js/body.js` and `js/shapes.js` the car bodies; `js/view.js` cameras, racing line
  and the studio; `js/fx.js`, `js/audio.js`, `js/menus.js`, `js/game.js` the rest.
- **Real car names** (an owner decision, December 2026): every car is a real model, named only in `js/cars.js`, with
  where its figures came from beside it. Names only: no logos, badges, real liveries, sponsors, drivers or series
  names, and Settings says the names belong to their owners. Bodies are drawn by hand in `js/shapes.js`. The short
  ids are what saves use and don't match the names; never change them.
- **Menu layout.** `room()` in `js/menus.js` measures the space the words leave free and `Studio.fit` in
  `js/view.js` keeps the turning car inside it, so a new heading or a longer car never covers text. In a pop-up
  taller than the window (`.sheet`) the row of buttons at the bottom stays in view while the rest scrolls.
- **Brake helper** (`FP.helper` in `js/core.js`, on by default, numbers in `AID`): brakes for 85% of the ideal
  corner speed, sooner when off the line, and guides the wheel back when the car is about to leave the road. It lets
  go of a player who isn't steering, so it never drives for them. `tests/keys-check.js` plays a slow-reacting
  keyboard player through the game's own key code (`FP.keyTurn`); run it after any change to either.
- **Quicker than the real thing.** The numbers in `CARS` are the real car's: `pull` is its launch grip, set so that
  0-100 km/h matches published times. On a circuit every car is quicker than that by `QUICK`, under the list in
  `js/cars.js` (more engine and more grip, the slowest cars the most, never a different order; the optional third number is extra air
  drag, which keeps the order at Copperhead), put on in one place,
  `FP.spec`, for the player, rivals, licences and online alike. `FP.spec(id, tune, true)` gives the car on paper, and
  only `FP.rating` uses it: ratings, event caps, prices and rivals' fields never move when the cars get quicker. No car
  may pass 125 m/s, because online play carries at most 130. `tests/speed-check.js` holds all of this (times, order,
  ratings, gears, rivals that don't speed up); after a change also print new licence times with `licence-check.js print`.
- **Trackside.** `LAYOUT` in `js/trackside.js` is one table per circuit: what stands where, on which side, from and to
  in metres round the lap, and how far behind the barrier. One small function per word builds it (`bank`, `hedge`, `wood`,
  `marshal`, `cars`, `cliff` and so on), and each circuit has its own landmarks. Nothing may stand on the road, verge or
  run-off, over 1.1 m close behind the barrier inside a bend, or in front of a braking board. It has its own random
  numbers, so adding something moves nothing else. `js/audio.js` reads the same tables for where people murmur and
  bridges whoosh.
- **Landmarks you can see from the car.** Larkfield has a church, a windmill, a farm and balloons; Aldermoor a castle, a
  church village, an old engine house, a farm and an airship. A landmark in `LAYOUT` is `[x, z, facing x, facing z]`, and
  `views` lists the places on the lap (as a share of it) that must see it: trees, hedges and hills keep out of that line
  (`inView`), and `SPACE` is the room kept clear round each kind. Move a landmark and its `views` have to be checked again.
- **Drawing budget** (`DESIGN.md`), counted from 30 to 40 places on each lap (12 is too few and misses the peaks): Medium
  has room everywhere, Aldermoor is the heaviest at 149,000 of 180,000 triangles. Low is full at Aldermoor and Meridian
  Quay: both peak at 79,000 to 83,000 against 80,000, at one place on the lap. Anything added there on Low has to be paid
  for. What keeps Low there: the road and grass are cut in 4 m slices except in bends tighter than 45 m (`step` in
  `js/world.js`), straight walls use pieces twice as long, far lamps are flat, and tall blocks have no roof edge. The
  adverts on a wall (`seat()` in `js/trackside.js`) read the wall's own pieces from `w.railAt`, so they always lie flat on it.
- **Banks under the road.** The drawn land is pushed below any lower road near by, so where the lap climbs past itself the
  edge of the verge used to hang in the air with sky under it (up to 15 m at Passo Corvo). `banks()` in `js/world.js`
  closes every gap over 1.5 m with a slope of grass, or rock on the mountain, and keeps it off other roads. It skips
  points to save drawing, but stops at each one where the edge of the verge jumps, or a slit shows between the two.
- **Feeling of speed.** The lens opens from 4 m/s while the camera moves in, and wind and tyre roar grow from low speed,
  so the slowest car feels quick too. With reduced motion the lens stays still and nothing shakes or sways.
- **Chase camera height.** `Rig.follow` (`view.js`) sets the near camera high enough that the road is back in sight
  within about 17 m of your nose in every car, and lifts further for bodies over 1.5 m (the pickup). A car right in
  front used to be hidden behind your own roof. The far camera is as it was.
- **Places.** `places()` (`game.js`) says who you passed and who passed you, with a sound and a green or red flash on
  the position box. A change counts once it has held for `PLACE` seconds, so two cars side by side don't set it off, and
  never in the first 6 s, when facing the wrong way, after the finish or online. It only runs on drawn frames.
- **Driving help.** Steering, braking, anti-lock, traction, stability, gears and racing line are all on at the start
  and each can be switched off. With `help.hum` (a person driving) the keys ask for a rate of turn, not a steering
  angle; rivals never use that path. `G.lim` is the true limit the brake helper uses, `G.prof` the slightly cautious
  one the line is coloured by.
- **Rivals** use the same cars and tyres as the player, make mistakes, and are never sped up for being behind. Races
  pick cars of about your rating (`FP.field`).
- **Career.** Seventeen events and championships (`EVENTS`), locked behind three licences of five tests each
  (`TESTS`, watched by `FP.Test`; the medal times in `TT` come from `tests/licence-check.js print`). Each event says
  which cars may enter and a rating cap, and its rivals' cars and pace are fixed. Credits come from prizes, medals
  and quick races only; parts (`FP.TUNE`) cost more on dearer cars. Quick races and time trials can use any car for
  nothing. After a race the last ten minutes can be watched back (`Game.replay`, trackside cameras in `js/view.js`).
- **What to do next.** The Career page opens with a Next up panel: the next round of a championship under way, else
  the first open event you haven't won that one of your cars may enter, else the licence tests, else the car you are
  missing (`nextUp`, `carFor` in `career.js`). Each event shows its circuit's shape and whether a car of yours fits.
  Both are worked out from the save each time and store nothing. The event buttons stay in `EVENTS` order: tests count on it.
- **Online** (switched off for the public: see the top of this page; the tests turn it on with `window.__paddockOnline`;
  `js/net.js`, `js/online.js`; rooms `rooms/fp-<code>`, open rooms `fp-open-1…5`, up to 8 people,
  through the game relay, prefix `fp`). Everybody drives a standard car. The host (longest in the room) sends the
  settings and the race in `rd`: its grid, and `t0`, the server time of the green light, which every browser runs
  its race clock from. Each browser drives its own car and sends where it is, how fast and how it is turning; the
  others carry it forward from that (`Net.move`). The computer cars that fill the grid are driven by the
  longest-standing racer whose page is showing and travel in that player's `bt`; if they leave, the next one takes
  the cars over. Open rooms choose the circuit and class and start by themselves. No Elo yet.
- **Spanish** is in `es.js`; `tests/lang-check.js` lists text that has none.
- **Saved** in this browser: `paddock:save` (name, credits, cars and their parts, events, licences, a championship
  half way through, settings, bests, medals, last choices), `paddock:ghosts` (the last 12 best laps),
  `keybinds:paddock`.
- **Tests.** `node e63334287a3deaa3/paddock/tests/core-check.js [circuit]` and `tests/race-check.js [circuit]`; run
  both after any change to `core.js`, `cars.js` or `tracks.js`, and `licence-check.js` and `career-check.js` too,
  which prove every test can be passed and every event won.
- **Computer drivers in traffic** (`Driver` in `core.js`) look about 30 times a second at every car in their way within
  60 m, not only the nearest, which in a pack is often the one alongside, and on street circuits aim no closer than
  1.65 m to the wall. They move across at 1.3 m/s at most and ease off when about to run off the edge. For a car stopped
  or crawling they brake from up to 120 m, also when only their line ahead goes through it. `race-check.js` fails a race
  with more than 12 hard hits; the most is now 6.
- **A parked car in the way** (`around` in `Driver`). A rival under 6 m/s with a car within 16 m that has stood still for
  a second picks one side of it and keeps it, turns its nose out and crawls round, and backs up first when it is too
  close to turn and has 5.6 m free behind it. It backs until it has room, not for a set time (uphill, a set time gains
  about a metre), and stops if another car is close behind. It aims at the car that is standing still, never at the next one in the
  queue: aiming at each other is what used to jam the small cars there for good. `race-check.js` parks a car on every
  circuit and fails if seven rivals aren't all past it in 60 s; the slowest is now 52. It changes nothing in a race where
  nobody stops.
- **Far rivals** (over 42 m from the camera) have simple wheels in one piece at Low and Medium (`plain` in `js/view.js`),
  and at Medium only the player's wheels throw a shadow.
