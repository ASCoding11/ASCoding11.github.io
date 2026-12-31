# Sloped

`e63334287a3deaa3/rollaway/` · [All notes](../../README.md)

Sloped (formerly Overdrop; Back Room; formerly Rollaway, and the folder, saved data, stats names and the
Leaderboards' `d: 'rollaway'` keep the old name), an endless single-player downhill runner (Three.js r128, no
Firebase except stats.js). It is three files: `index.html` (the game), `skyway.js` (the models and materials of the
track, hazards and ball) and `city.js` (the city and the glow). A heavy ball drops on its own down a steep skyway of
dark lit panels plunging through a city at night; the player only steers, and rolling over an edge or touching a
hazard ends the run.

**Slope and speed:** the course falls at about 38° to 43° (grade `dy/ds` around -0.75 to -0.95; the old track was
about -0.07), with flatter shelves, steeper plunges, drop-offs and kickers. Speed is not scripted: when a module is
laid down, its speed is worked out metre by metre from its own grade (`P.GA` of pull per unit of grade, against a
drag set so the normal grade (`P.GB`) settles at `vTop(s)`, which rises from 22 m/s toward `P.VT1` 60 m/s over the
first kilometres), plus speed pads (`c.pad`, a push) and brake strips (`c.brake`, extra drag). So a steeper stretch
really is faster and a shelf really slows you, while the speed at every metre (`Track.V`) and the arrival time
(`Track.TT`, `tr.tAt(s)`, inverse `tr.sAt(t)`) are still known in advance, and the ball's clock is set from its
distance every step, so every moving hazard is exactly in phase. In practice: 20 m/s (about 80 km/h along the deck)
at the gate, about 35 by 10 to 15 s, 50 by 40 s and 55 to 63 from about a minute on (all speeds are along the ground
plan; the HUD shows km/h along the deck, a third more). A module that changes the grade must plan it
(`c.grade(x0, x1, offset)`) before it asks for a speed or a time (`c.vx`, `c.T`); asking first is flagged as `late`
and the tests fail on it. A bend over into something steeper must be long enough not to throw the ball (`c.crest`).
Steering is a sideways force (`A_STEER` 28 m/s², 1.5× against the drift) damped by `GRIP` (4.2/s, 6.5 with no
input); both grow by up to 40 % between 25 and 60 m/s (`STEER_K`), so the drift feels the same and the answers come
quicker at speed. Curves pull outward by v²κ unless banked; walls and banks push back by gravity (`G` 22 m/s²); 35 %
steering in the air.

**Opening and pacing:** every run starts the same way: a dodge (one pylon) about 3 s in, a three-row weave from
about 4.5 s, then the plunge (the deck bends over into a dive of about 50°, bottoms out and kicks the ball over a
gap onto a landing off to one side) between about 8 and 12 s. After that modules are seeded; rests are short and
most have a pylon in them, so there is never more than about 3 s without something to steer round. Difficulty
(`diffAt`) starts at 0.22 and reaches 1 after 2,600 m; a breather (a flatter shelf with a ring of shards) comes
every 950 m. 36 modules in four groups: rests (straight, banked turn, flat curve, S-bend, rollers, shelf), layout
(narrow beam, tube, curving tube, fork, zigzag, eye, crossing beams, missing panels, stepping pads, tilting slabs,
wall ride), air (kicker onto an offset landing, double gap, drop-offs, kicker onto islands, the plunge) and hazards
(pylon slalom, pylon gates with one gap, sliders, hammers, hammers over a beam, crusher rhythm, rotors, moving
walls, speed pad into a slalom, brake strip into fast crushers, a mixed gauntlet). The run-in before a module's
first row, and the spacing between rows, are worked out from how far apart the ways through are (`leadTo`, `moveT`).

**Checking it:** `RA.validate(track, metres)` follows every reachable state with 80 % steering, hazards 12 cm bigger
and decks 6 cm narrower and reports any module nothing gets through; `RA.sight(track, s0, s1)` checks every hazard
is in plain sight from the camera at least `P.SEE` (0.8 s) before the ball reaches it (no crest hides it);
`new RA.Bot(track)` looks 1.5 s ahead. After changing a module or a physics number, run validate and sight in Node
on a few hundred kilometres of seeds (the RA module between `// ==CORE==` and `// ==/CORE==` still has no DOM or
Three.js in it).

**Look:** night, neon and chrome (our own design, not modelled on any other game): a violet sky with stars, a
magenta and amber horizon band, a slotted sun on the horizon and a skyline of far megastructures, all painted by one
sky shader (and once into a panorama for reflections); a city that streams upward as you drop (`city.js`, below),
its towers placed in 320 m cells away from the track; specks of light fixed in the world round the camera and a
light rain falling plumb; arches of light over the deck every 72 m (`FRAME_EVERY`; an 8-sided frame 6.1 m tall, well
clear of the ball) and invented holo glyph boards beside it. Several things are there to make the slope read in a
single frame: rungs of light across the deck every 4 m (they bunch up as it dives), plumb masts beside the deck
every 44 m ringed with level lights, short plumb beacons along every drop edge, a plumb warning light above each
pylon, the rain, a pool of light the ball throws down the deck ahead of it, and a horizon and city that stay level
while the deck drops under them. The deck is bolted steel plates with hatches, vents, tread and faint circuit traces
(`Skyway.panels()`: a colour map and a bump map drawn once on a canvas, repeating every 8 m) over a girder-shaped
underside, and the light of its own edges spills across it (`wash` in `sectionOf`). `Skyway.mat` is the material for
everything solid: a standard material with a per-vertex glow colour (`emi`), metalness and roughness (`pbr`), a thin
rim light and, on Medium and High, the bumps. Drop edges always glow cyan (a band and a light strip), safe walls end
in a raised magenta rail, kickers have amber chevrons, beams a cyan centre line, and an amber pool of light lies on
the deck under each hazard (`spill`). Hazards are built part by part in `Skyway.models` (dark steel with hot amber
bands and white-hot parts, so they read by shape and brightness as well as colour): pylons are caged lanterns with a
pointed tip, sliders are ribbed rolling drums on end wheels, hammers a flanged head on a jointed arm under a ribbed
gantry, crushers a press on guide rails, rotors a bladed arm on a bolted hub, moving walls a braced panel with white
posts at the gap.

**Their outlines match the hit shapes in the RA module, so change both together.** Shards (the gems) are cut pink
crystals with halos. The ball is a marble sphere in a steel cage whose seam lights up in its own colour
(`Skyway.models.ballCage`, `ballLight`), with a light trail; landings throw sparks and a shockwave ring, crashes a
burst and a soft flash.

**City** (`city.js`): six tower designs (each one instanced mesh; the windows, floor lines and crown lights are
worked out in its shader), signs in an invented script, lanes of flying traffic, and a street floor drawn by one
shader on a plane that follows the ball: blocks with roofs sunk or raised to look solid from above, avenues with
moving traffic, highways, a river and mist. The floor writes depth and is drawn just before the sky, and the deck is
drawn first of all, so hidden pixels are not worked out. `city.quality(false)` (Low) drops the second street level,
the signs and the air traffic.

**Glow:** emissive colour and additive sprites, plus on Medium and High `Skyway.bloom`, which copies the finished
picture, keeps the bright parts, blurs them at a quarter and a twelfth of the size and adds them back. The camera
sits above the deck behind the ball and pitches down most of the grade ahead, so the horizon stays near the top and
the track falls away below it; field of view widens with speed. Reduce effects (on by default when the system asks
for reduced motion) turns off speed streaks, motes, rain, the shockwave, the lean and the flash, and narrows the
widening of the view.

**Score:** distance times a multiplier that rises 0.1 per shard and 0.25 per close call (passing a hazard within 0.6
m) and settles back after 4 s. A milestone gate every 500 m; an amber strip with two BEST flags where your best run
ended.

**Balls** (cosmetic, by best distance on either track; the ids and distances are Rollaway's, the shown names are
new): Ion (`lapis`), Flare (`sunstone`) 500 m, Cryo (`glacier`) 1,000 m, Circuit (`jade`) 1,500 m, Ember 2,000 m,
Volt (`tiger`) 3,000 m, Nightfall 4,000 m, Prism (`pearl`) 5,000 m.

**Audio** is all Web Audio, synthesised: a rolling hiss and a low turbine hum that climb with speed, rushing air,
landing thumps with a zap, a close-call whoosh panned to the side, shard chimes up a C minor pentatonic, boost and
brake sounds, and an original 124 BPM loop (pad, saw bass, kick and clap, hats, arpeggio) whose layers come in and
whose filter opens as the speed rises; Volume, Music, Effects and Mute (M).

**Controls:** A/D or the arrow keys (rebindable, `keybinds:rollaway`), optional mouse steering; touch: drag left and
right anywhere (a floating stick, the default), or hold either side, and optional tilt; a sensitivity slider; R or
Space restarts at once. On a phone held sideways the pause card is as wide as its four buttons, and Settings says
"Mute" without the M key. Controllers go through [controls.js](../site/controls.md) (`PAD`): the stick steers as finely
as a dragged thumb (times the sensitivity), the D-pad steers fully, Y starts again, and A does once the run is over.
Its test is `_tests/controls/rollaway.mjs`.

**Drawing:** the deck is built in 10 m chunks (one rebuilt per frame at most, so no frame does much work) from a
pool of meshes rewritten in place; the piers under it, the arches, the masts and lamps and each part of each hazard
are instanced meshes, shards one plus one for their halos; Low swaps most of them for plainer copies (the `lite`
flag, `fitModels`); a floating origin keeps numbers small. Graphics Auto / Low / Medium / High (`QP`: resolution,
view distance, shadows on High only, glow blur on Medium and High, how many towers and motes), plus `../autores.js`.

**Loading:** the menu (or How to play) comes first; the world is made behind it. In `index.html` everything heavy
sits in `later(() => { … })` blocks (a generator where one block is long, such as `Skyway.panels()`), run by
`drive` / `work` about 10 ms at a time, then the first chunks two at a time, then the shaders one object at a time
(`warmUp`, which hands `renderer.compile` one object by swapping `scene.traverse` for that call; the glow's four come
from `Skyway.bloom().warm()`). The world's names are declared in one `let` list near the top: new world code goes in a
`later` block and its name in that list, and nothing that runs before the world stands may touch them (`jobs` is null
once it does; `resize`, `setBall` and the Graphics buttons check). The blocks run in the order written. Start pressed
early shows "Loading…", works 45 ms at a time and then starts the run. `locker.js` waits in `LOOK.waiting`. `__ra`
exists only once the world is made, `__ra.warming` says the shaders are still being made and `__ra.run` finishes them.
`sun.castShadow` must be set as `draw` sets it, or shaders are made twice; shader error checks are on only on
localhost.

**Pausing:** behind the pause screen (and Settings opened from it) the picture is drawn once and left: a press, key,
input, new window size or ball change draws it again, so anything else that changes the picture while paused must call
`redraw()`. `AutoRes` is held meanwhile, and the sound is suspended 1.2 s after the last press (`AU.sleep`; `AU.init`
wakes it).

**Saved in the browser only**, in Rollaway's keys and format: `rollaway:save` (`{v: 1, best, bestD, runs, gems,
ball, daily: {day, best, bestD, g}, how, od: {best, bestD}}`) and `rollaway:set` (quality, sensitivity, reduce
effects, volumes, mute, touch mode, tilt, mouse). `od` holds the bests on the new track; `best`/`bestD` are the
classic Rollaway bests, kept and shown on the title as "Classic Rollaway best" but no longer raised; a daily best
set on the new track has `g: 2`, and an older one from the same day is kept as `dailyC`. The Daily run's seed is now
`hashStr('overdrop-daily-' + day)`. Stats hooks at the end of every run: `max('od-distance', metres)`,
`max('od-score', score)`, `add('runs', 1)`; the Sloped row in `../leaderboard.js` shows those, with the old
`distance` and `score` kept as the classic Rollaway boards.

**When a best is saved:** at the end of a run, and also when a live run is left (Restart, R, Quit) or the page is
hidden or closed (`leaveRun`, on `visibilitychange` and `pagehide`). Leaving keeps only the bests (and so the balls
they open) and sends the two `max` stats, and only when one went up; shards and `add('runs')` are for a run that ends.
`keepBests` is the one place that writes them. "New best" at the end compares with the best as the run began. A Daily
run's day is read once, as it starts (`G.day`): its course and its best are that day's, even if it ends after
midnight, and then it never writes over a `daily` entry of a later day (one left by a clock that was ahead is replaced). An older tab cannot undo a newer one
(`../keepsave.js`).

**Spanish:** `rollaway/es.js` (ball names stay English); text built in code goes through `TX()`,
including the "BEST" flag on the track, which is painted once when the page loads. In an automated
browser `window.__ra` drives it (`startRun(daily, seed)`, `bot(true)`, `run(seconds, hz, draw)`, `state()`, `info()`
for draw calls and triangles).

**Looks (December 2026):** 46 to win from its drops (20 balls, 10 trails, 8 skyways, 8 crash effects), drawn by
`rollaway/locker.js` on `../lockerkit.js` and `../lookfx.js`; names and rarities in `../shop/catalog/rollaway.js`.
It hooks in through `LOOK` in `index.html`. A skyway recolours only the plates: edges, rails, ramps, pads and
hazards keep the colours players read the track by, and what trails behind the ball fades out near the camera.
