# Full Paddock

`e63334287a3deaa3/paddock/` · [All notes](../../README.md)

Full Paddock (Back Room; **preview, admin page only**: `window.PADDOCK_PREVIEW` at the top of its `index.html` sends
anyone without the `paddock:preview` flag, which the admin page's "Full Paddock (preview)" button sets, back to the
Back Room; localhost always opens it. No card, phone row, typed address, Games page, leaderboard or What's new entry
until an owner opens it; `new-games-launch.md` has the steps), an original circuit racing game with 27 cars of every
kind, from a town hatchback to a stock car and a Grand Prix single-seater, on eight circuits (three.js r187 with
`../autores.js`, `../modelkit.js` and `../scenery.js`; Web Audio; no picture files needed to play). Cars have real
maker and model names (see Real car names below); every circuit, driver and sponsor is invented. Nothing is for real
money.

- **Files.** `js/core.js` (window.FP) is the driving: four tyres with load and slip, weight transfer, drivetrains,
  gears, downforce, the helps, walls, car-to-car contact and the rivals (`FP.Driver`); no drawing, fixed step, runs
  in node. `js/cars.js` is the one file with every maker, model, spec and engine sound; `js/tracks.js` the circuits
  (points, height, width, banking, kerbs, walls) and the racing line and braking speeds worked out from them;
  `js/career.js` prices, events, licence tests, rivals' fields and medal times; `js/career-ui.js` their screens;
  `js/world.js` draws a circuit; `js/body.js` and `js/shapes.js` the car bodies; `js/view.js` cameras, racing line
  and the studio; `js/fx.js`, `js/audio.js`, `js/menus.js`, `js/game.js` the rest.
- **Real car names** (an owner decision, December 2026): every car is a real model, named only in `js/cars.js`, with
  where its figures came from beside it. Names only: no logos, badges, real liveries, sponsors, drivers or series
  names, and Settings says the names belong to their owners. Bodies are drawn by hand in `js/shapes.js`. The short
  ids are what saves use and don't match the names; never change them.
- **Menu layout.** `room()` in `js/menus.js` measures the space the words leave free and `Studio.fit` in
  `js/view.js` keeps the turning car inside it, so a new heading or a longer car never covers text.
- **Brake helper** (`FP.helper` in `js/core.js`, on by default, numbers in `AID`): brakes for 85% of the ideal
  corner speed, sooner when off the line, and guides the wheel back when the car is about to leave the road. It lets
  go of a player who isn't steering, so it never drives for them. `tests/keys-check.js` plays a slow-reacting
  keyboard player through the game's own key code (`FP.keyTurn`); run it after any change to either.
- **0-100 km/h** is matched to published times: `pull` in `js/cars.js` is a car's launch grip, and
  `tests/core-check.js` prints the times.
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
- **Online** (`js/net.js`, `js/online.js`; rooms `rooms/fp-<code>`, open rooms `fp-open-1…5`, up to 8 people,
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
  1.65 m to the wall. `race-check.js` fails a race with more than 12 hard hits; the most is now 6.
