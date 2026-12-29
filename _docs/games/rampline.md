# Rampline

`e63334287a3deaa3/rampline/` · [All notes](../../README.md)

Rampline (Back Room), a low-poly stunt time-trial racer with a track builder, online boards and community tracks
(Three.js; Firebase Realtime Database only for the boards and community tracks, under the prefix `rl`, plus
stats.js). One small car, one track, the clock: 30 built-in tracks in four tiers (`TIERS`: Green, Blue, Red, Black),
your own tracks from the builder, and tracks other players publish. Everything that isn't drawing is the `RL` module
between `// ==CORE==` and `// ==/CORE==`, with no DOM or Three.js in it, so a Node script can run it on its own: the
pieces (`PIECES`), building a track (`buildTrack`), the car physics (`newCar`, `step`), share codes, ghost
recordings, the checks (`validate`), the track-writing cursor (`Course`), the tracks (`TRACKS`, `trackOf`) and the
checking bot (`runBot`).

**Pieces** sit on a grid of 10 m tiles and 2 m height steps with a quarter-turn (`{t, x, y, z, r, w}`: type, tile,
height, turn, side walls); each has the tiles it covers (`fp`), how many height steps above it it keeps clear (`hh`)
and its ports (where road leaves it). Pieces: straight, curves (tight, normal, wide, huge), S-bends left and right,
slope, steep slope and long climb (+1, +2, +3 steps), climbing curves left and right (+1 step while turning), bump,
two banked curves, boost pad, kicker and big ramp (no exit port: they launch you), loops leaning left and right,
wall ride, narrow road, gap, platform, start, checkpoint, checkpoint ring (an arch instead of posts), finish, and
scenery (tree, rock, arrow sign). The order of `PIECES` is part of the share-code format: only ever add to the end
(the pieces from curveXL on were added with the handling pass). Raised road gets **pillars** down to the ground
automatically (`pillars` in `buildTrack`), every 10 m or so, only where no other piece is below that tile and always
below the road surface.

**One set of triangles:** `buildTrack` turns every piece into triangles that are both the collision geometry (type 0
road, 1 solid; `FX` 1 marks a boost pad, 2 a slab end that meets another piece's (inside the road), 3 the side of a
piece that twists, 5 the open end of a barrier and 6 a barrier end that meets the next piece's (inside the wall);
the barrier ends, 5 and 6, were added with contact rules 4, and older rules never touch them) and, merged with one
colour each, the single drawn mesh; positions are rounded to 1/1024 m. Pieces that twist (`tw`: the two banked
curves and the wall ride) also keep, per road triangle, the surface's real normals, the twist of its quad, how far
across the road each corner is and the way across (`X3`, `XD`), used only by the newer contact rules below.

**Physics** (`PH`, `PHYS_V` 2, fixed 1/120 s step, only + − × ÷ and √ while stepping, so a recording of inputs
replays to exactly the same run on any device): the car is a point riding 0.55 m above the road with two 0.75 m
spheres for hitting things.

**Contact rules** (`car.pv`; `PHYS_NOW` 4 for every new run since December 2026, 3 for recordings from the side-ramp
fix until then and 2 for recordings from before it, each replayed with its own rules bit for bit (`pvOk`); same car,
same boards): on flat road, curves, slopes and loops the two are the same run for the same inputs, except where
rules 2 hit a slab end. Rules 3 differ in four ways. (1) A road that twists climbs or drops along the way you drive
anywhere off the line it twists round, by up to 40°, which the frame's up (`n`, what the driving uses, so banks and
wall rides handle as before) doesn't know: the body now leans with the real surface (`car.bd`, `bodyPose`: where the
car is drawn and where its spheres sit), so the nose no longer digs through the road into the slab's underside (a
dead stop anywhere off the middle of a wall ride, and on the outside of a bank above about 200 km/h) and the car no
longer sinks into or floats over the road by up to 0.8 m. (2) The ride height there follows the smooth surface
through each quad's four corners instead of the ridge or dip its two triangles make (up to 13 cm, at every quad).
(3) A car on the road never hits a slab end where two pieces join (it used to when its nose dipped below road level:
landing nose-down near a join, or at the bottom of a slope above about 290 km/h: a dead stop, a shove or a bounce),
nor the side of the twisting piece it is riding (the wall ride's low edge used to bounce cars back up the wall; now
they drop off it). Open ends (a ramp's lip, the two sides of a gap) are as solid as ever, so jumps are unchanged.
(4) The wall ride lifts its middle as it rolls up, which slid the road about 2 m sideways under a car that wasn't
steering, towards the low edge; now a car on it keeps its place across the road (`laneKeep`). Not changed: too fast
into a bank still throws you off at its exit, and the blunt start of a barrier after a piece with none (wall ride,
loop, gap) still stops a car that hits it head-on.

**Rules 4** (the glitch fix, December 2026) add five more, each found with `rampline/tests/glitch-check.js` (below)
and none of them changing a clean run on flat road, curves, banks or slopes away from an edge: (5) every surface is
one-sided: a sphere whose centre is behind a face doesn't touch it, so the lip of a kicker, a big ramp or a gap no
longer catches the front of a fast car on its way up (it stopped a car at 260 km/h on a gap's lip, and a car slowed
there could get stuck), and the sides of loops no longer snag a car riding them; and a car on the road is never
stopped by an edge within 20 cm of the road it is on, by an edge right under a sphere, or by the side of a slab from
above (`B.SD`), so going over a lip no longer kicks it up and back and the edge of a loop no longer stops a car
riding along it. (6) Barriers have ends (`FX` 5, drawn too) and, met by a car still inside the line of the barrier's
inner face (leaving a loop, a wall ride, a gap or a platform near the edge), the blunt start pushes it back onto the
road as the rest of the barrier would (`B.CI`: the inner face's way and place), where before it stopped the car on
the corner or threw it across the road; a car in line with the barrier still hits it head-on. (7) The car is on the
road while either side of it is (`edgeHold`: a ray `edgeW` 0.7 m to each side when the one from the middle misses,
the road found there carried across under the middle), so at the edge of a road with no barriers it keeps its grip
instead of hanging off the edge on its spheres with none. (8) A car in the air whose sphere meets the near edge of a
road from above (landing a little short) lands on the road's surface, where it used to bounce back off the edge and
lose up to three quarters of its speed. (9) Brakes, and go while rolling backwards, hold only as hard as the tyres
are pressed on, like the engine, so a slow car slides down a loop's wall instead of hanging on it by holding go. The
bot's times with rules 4 are within 0.35 s of rules 3 (a little quicker where it runs close to an unwalled edge), so
`MED` is unchanged.

**Glitch check:** `node e63334287a3deaa3/rampline/tests/glitch-check.js` (`--quick`, `--pv 3` to compare,
`--part tracks,pieces,wander`, `--file` for another copy of the page) loads the `RL` module from the page, drives
the checking bot over every track, a line-following driver over every piece and every pair of pieces both ways round
at 30, 50 and 75 m/s on three lines, and a driver that wanders across the road over every track, and counts snags (a
sphere caught on an edge or the back of a face), falls, stuck cars, sinking and replays that don't match. On the day
rules 4 went in it gave, rules 3 then 4: bot runs 34 snags then 0; every pair of pieces 3759 snags then 2838, 6521
falls then 4635 and 126 stuck then 48 (most of what is left is a car already off its line meeting a narrow road's or
a barrier's top in the air); wandering 1109 snags then 147 and 1293 falls then 597; no sinking and no replay
mismatch with either. Acceleration 20 m/s² tapering to nothing at 82 m/s with drag: 0–100 km/h in 1.5 s, 0–200 in
3.8 s, top speed about 252 km/h. Steering lock and rate fall off with speed (full lock turns in 6 m at 30 km/h and
about 55 m at 150 km/h), and the turn rate is capped a little above what the tyres hold, so holding full lock at
speed slides a little.

**Drifting:** let go of go and tap brake while steering at more than 50 km/h: the nose holds an angle set by the
steering (`driftAng`), grip is a little higher than normal (`driftK`), so you get round a tight corner at speed
(about 75 % of the grip turn's radius, for 3–8 % of your speed); it lasts while you keep steering and the car is
sideways. Downforce grows with speed (`stick` plus `stickHi` above 30 m/s), which keeps you on loops, wall rides and
most crests; the fastest cars still fly over sharp crests. A share of the road's turn at take-off carries into the
air as spin (`carryW`); in the air the **air brake** (input 32, Space or Left Shift, or the brake) damps the spin
and levels the car for the landing; landing square keeps your speed, crooked costs up to 70 % (with the air brake
the bot's landings cost 2–5 %, without it up to 70 % and falls). Boost pads give 1.4 s of extra push up to 1.3 × the
top speed. Walls take the speed into them, turn the nose along them and never push a car on the road upwards
(barriers on banks and loops lean); of the speed along the wall a light brush keeps 96% and a square hit 40%
(`walls()`; 92% and 35% until November 2026, eased a little because every touch felt costly once tight corners had
real inside barriers). Falling off (or 6 s in the air) puts you back at the last checkpoint 0.25 s later with the
speed you had there; Backspace does it at once.

**A run that went back to a checkpoint doesn't count** (no best, ghost, medal, stats or board), and the HUD shows
"Practice". Starting a track and R are both instant and plain (restart under a millisecond): no countdown, no camera
move and no fade; the car waits on the line with the camera already in place, and the clock starts with your first
drive key. The menu sits over a still view of a track. Splits against your best show at every checkpoint and at the
finish.

**Gates:** a checkpoint counts when you cross it either way; the finish only counts going forwards, once every
checkpoint has been passed. **Tracks** are written with the `Course` cursor (`s`, `L`/`R` curves with `S`, `M`, `L`,
`X` sizes, `sL`/`sR`, `bL`/`bR`, `up`/`down`, `climb`/`drop`, `cuL`/`cuR`/`cdL`/`cdR`, `bump`, `boost`, `ring`,
`loop`, `wall`, `narrow`, `gap`, `ramp` + `jump(n, dy, speed cap)`, `plat`, `cp`, `fin`), each with its look (`th`).
After changing a track or the physics, run the bot: it drives with the real `step` and only a player's keys (it
slows for crests that lead into corners and for jumps' speed caps, uses the air brake, and never starts a drift by
accident; `pv` picks the contact rules, and with rules 3 it doesn't steer against the wall ride's old sideways
slide), in 13 styles; every track must be finished cleanly by at least one, and the same inputs must replay to the
same time. `MED` ([builder, gold, silver, bronze] in ms) comes from it: builder is the bot's best clean time rounded
up to 10 ms, gold 1.05 ×, silver 1.2 ×, bronze 1.45 ×, rounded up to 0.1 s. Built-in tracks run 24–49 s for the
builder time. The 20 tracks from the first version got longer layouts (layout 2) with the handling pass: a best from
the first layout is kept in the save as `pb[id].old = {t, m}` (shown on the track card as "Old layout", and its
medal `m`, worked out with `OLD_MED`, still counts).

**Looks:** three environments of our own, chosen per track (`th`, or Look in the builder): Summer valley, Snowy
pass, Desert canyon (`THEME`: sky, fog, ground, hills, the colours of its light (`hs`, `hg`, `sun`, `em`, so hills
and trees take the look's colours), its dust colour, and recolouring of trees, rocks and road sides).

**Ghosts:** a ghost is a recording of inputs driven through the same physics once (`GTrack`, every step's pose kept,
built a little ahead of where it's needed), so up to 10 race at once with almost no cost and never collide: your
best (the Ghost setting) plus any you tick on a board. Switching the setting in the pause takes your
best's ghost away, or brings it back, at once.

**Online** (signed in anonymously only when first used; the shared rules only let a player write their own node,
which needs n, c, x, z, h, ts): `rooms/rl-b2-<key>/players/<uid>` is a player's board entry for a track (`t` best
ms, `k` car, `p` paint, `pa`, `a`, and `lk` only when a Captain's garage look is worn, see below),
`rooms/rl-g2-<key>/players/<uid>` the ghost behind it (`t`, `g` the inputs, `f` 2, `v` the contact rules it was
driven with: 2, 3 or 4), where `<key>` is a built-in track's id or a custom track's `trackKey` and "2" is PHYS_V
(new physics, new boards; the contact rules share one board). A clean new best is uploaded if it beats the account's
entry; one that couldn't be (no signal, or the page was closed at once) goes up the next time that track's board is opened.
The top 10 shows only entries whose ghost, fetched and driven again on this device, finishes cleanly in
exactly the claimed time with the contact rules it names (`Online.verify`; results cached in `rampline:vc`), so a
made-up time or an edited recording never shows. A page from before rules 3 (or 4) checks every run it doesn't know
the rules of with rules 2, so until it is reloaded it doesn't list runs driven with the newer rules.
`rooms/rl-tracks/players/<uid>` holds a player's published tracks (`tr: {<trackKey>: {nm, code, at}}`, at most 5, at
most 800 pieces each, and only after a clean finish of it), `rooms/rl-plays/players/<uid>` who raced which published
track (`p: {<trackKey>: [best ms, last played]}`, 150 at most).

**Community** lists published tracks (newest, most raced, raced this week), with the featured track of the week on
top (the most raced in the last 7 days, else one picked by the week number), each with its own top 10; names and
track names go through `/namefilter.js`. Hide and Report hide a track in this browser only (`rampline:hidden`);
there is no shared report list, so Report tells the player to use Tell us. Tracks the site's owners want there without publishing them
from a browser are in `HOUSE` in `index.html` (share code, author, date; first one Arjun's Shortcut, December 2026):
listed for everyone like the rest, with a board under the same `trackKey`, and only a code change takes one out. If
someone publishes the same track the owner's entry stays, except for whoever published it. The Share window has Put
it in Community, the same as Publish. The list is one big download (every published
track and everybody's races), so it is kept for two minutes; publishing or unpublishing fetches it again.

**Replay viewer:** watch any of your last 12 runs (`rampline:runs`) or a board run, with play/pause, frame steps, ¼×
to 2×, a timeline, and a graph of speed over distance that can lay a second run (your best or a board run) over the
first.

**Builder:** a free camera (middle-drag to look round, right-drag, Shift-drag or WASD to pan, wheel to zoom, Shift +
wheel or Q/E for the build height), a palette (keys 1–0 for the first ten), click or tap to place (R turns it; the
preview shows arrows where the road leaves), right-click, X then click, or the bin to delete, the select tool (V:
click, Shift-click or drag a box) to move (M, or M over a piece to pick it up), copy (Ctrl+C), cut (Ctrl+X), paste
(Ctrl+V, R turns the group, Esc cancels and puts a moved group back) or delete pieces, Ctrl+Z / Ctrl+Y undo and redo
(200 steps, each holding the pieces and the look: `edSnap`), Look (theme), a check, Test drive (T), Share, and Publish (in Track builder's list).

**Share codes:** `RL1.` + base64url of: version 1, name length + UTF-8 name (≤ 40 bytes), piece count (2 bytes), 5
bytes a piece (type, x + 128, z + 128, y, turn + 4 × walls), then an FNV-1a checksum (4 bytes); version 2 is the
same with a theme byte after the version (theme 0 is still written as version 1, so older copies read it).
`decodeTrack` checks everything and returns a plain message for anything wrong.

**Saved in the browser:** `rampline:save` (`{v: 1, pb: {<key>: {t, sp, n, name, lv, old}}, runs}`),
`rampline:ghost:<key>` (`{v: 2, 3 or 4 (the contact rules), f: 2, t, g}`: your best run as inputs, one byte per step
(1 go, 2 brake, 4 left, 8 right, 16 back to checkpoint, 32 air brake) in runs of varint(count × 64 + input),
base64url; version 1 ghosts used count × 32 and the old physics, and are left alone), `rampline:runs` (each with
`v`, the contact rules; none means 2), `rampline:tracks`, `rampline:hidden`, `rampline:vc`, `rampline:set`
(`vol, mute, cam, gfx, car, col, ghost`), `rampline:garage` (`{v: 1, car, col, pat, acc, rim, trail, name}`: car,
paint, pattern (plain, stripe, twin stripes, two-tone) and its colour, rims, exhaust trail (off, smoke, flame,
rainbow) and the name on the boards; account-nudge.js syncs it) and keys under `keybinds:rampline`. Stats hooks:
`min('r2-<track id>', seconds)` for every clean built-in finish (stats.js's `LOWER`; the old `t-<id>` names stay
there for first-layout times), `max('medals', n)` (1 to 4 a track, old-layout medals included) and
`max('golds', n)`. Drawing: the track is one merged mesh, each gate banner its own mesh, the car one mesh plus its
wheels as one `InstancedMesh`, each ghost the same plus a name tag, dust and the exhaust trail a point cloud each,
speed lines one line set; with no ghosts racing is about 17 draw calls, with 10 ghosts about 43 (logic under 1 ms a
frame).

**Drawn-only extras** (none of them is in the `RL` module, the physics or the track format, so times and share codes
don't change): the **ground** is one mesh made in `buildScenery`, a patchwork of flat triangles in slightly
different tones round the track (at most 32 × 32 cells, tones fading out at its edge) plus four plain sheets out to
the horizon, with patches and grain added in the shader from the world position (`detail()` with `detailTex`, on
`patchMat` and the road's `trackMat`; one texture, no extra draw calls), so every bit of ground is drawn once
(drawing a second ground under it cost about a fifth of the frame on slow graphics); the **centre dashes** on the
road are their own mesh (`makeRoadLines`), swept from the same frames as the road (`RL.framesWorld`), on every other
segment so they line up with the kerb stripes, a hair above the surface, skipped where the road twists (bank and
wall-ride entries), on boost pads and at gates; dust and exhaust use one small shader (`fxPointsMat`) that gives
each point its own colour, fade and size, so puffs grow and fade instead of popping: landings throw a ring in the
look's dust colour, sliding leaves pale tyre smoke from the back wheels, and a boost pad's push shows as a flame
from the exhaust when no garage trail is chosen; on the Fast graphics setting (`gfx: 'low'`, where nothing casts
shadows) the car gets one soft dark patch under it (`blobStep`: on the road while driving, on whatever is below
while flying, one ray a frame only in the air). The camera widens its view and pulls back with speed, and speed
lines (short streaks kept to the edges of the view, never across the car) fade in above about 90 km/h; the Speed
effects setting (menu and pause, `set.fx` in `rampline:set`, on by default) turns both the widening and the lines
off. On touch screens the page adds `touch` to `body` (steer bottom left, GO and BRAKE bottom right, BRAKE in the
air is the air brake, checkpoint/restart/camera/sound/pause top right); the builder works by tapping, with one
finger to look round, two to pan and pinch, and the select tool's bar (Move, Copy, Delete, Done) above the palette.
Words that name a key ("Retry (R)", "raise it (E)") go through `noKeys()`, which leaves the key out on a touch screen;
those shorter lines have their own Spanish in `es.js`. The builder's messages sit under the top buttons on phones.

**Controllers** go through [controls.js](../site/controls.md) (`PAD`): RT or A go, LT or X brake, stick or D-pad steer, RB
air brake, B checkpoint, Y restart, LB camera. A run is stored as key presses and its ghost is driven again to check it,
so a half-turned stick can't be stored as such: `padSteer` presses the left and right inputs just often enough that the
car's wheel stays where the stick is (it chooses every second step, and after `PAD_MAX` changes in one run it only
presses fully, so a recording stays well under what the boards accept). The physics and the recording are the same as
with keys. The track builder still needs a mouse or a finger. On phones one thumb slides between the two arrows
(`Controls.pair`). The test is `_tests/controls/rampline.mjs`.

**Captain's garage (hidden, not public yet):** 42 more cars (normal cars, work vehicles, toy cars and silly cars,
from a muscle car to a rubber duck, and from the second wave in November 2026 sports cars, a team bus, ice
resurfacer, golf cart racer, football helmet and soccer ball, and pirates, suits and robots, a pirate ship, black
sedan, VIP limo, armoured van, robo walker and lowrider: car numbers 32 to 42), 25 paints, 12 wheel designs, 10 tyre
smokes and 13 horns, all drawn in code in `garage.js` beside the page and numbered as in `cosmetics.js` (game
`rampline`). `RAMPLINE_PUBLIC = false` in `index.html` is the one switch; until it is flipped, `garageOn()` asks
`captains.js` (`may(false, 'garage', 'rampline-garage')`), so only the site's captains, or `?garage=1` on localhost
or in an automated browser, see the "Captain's garage" button at the end of the Garage card and its screen (front
and back pictures rendered from the real models, tabs for cars, paint, wheels, tyre smoke and horn). Everything is
free to wear; nothing is bought and the shop stays shut. What a captain wears is saved as `rampline:cos`
(`{v: 1, car, paint, wheels, smoke, horn}`, item numbers, 0 for none; not synced to the account) and, for what shows
on a ghost, goes on their board entries as `lk` = `"1.<car>.<paint>.<wheels>"` beside the old `k` and `p` (which
stay the garage car and colour, so pages from before it draw the garage car as before). Reading a board, `lkOf`
checks the string's shape and `garage.js`'s `parse` every number; unknown numbers are drawn plain. `garage.js` is
fetched only for a captain or when a board row has an `lk`; for everyone else nothing changes. A paint repaints the
car's own paintwork (with none, a car with a colour of its own, such as the school bus or the taxi, keeps it; the
rest take the garage swatch); wheels replace the car's own wheels or the garage rims. Tyre smoke recolours the slide
smoke and the horn plays on H (only if no control is bound to H) or a horn button above the steering on touch
screens; both are yours only. Looks only: every car is still one mesh plus one `InstancedMesh` of wheels (up to six,
each its own size), 120 to 650 triangles, so the draw calls are unchanged; all fit about the same box as the garage
cars; a car that would sit in front of the Hood camera hides its body in that camera only. A test hook
(`window.__rl`) exists only when `navigator.webdriver` is set; with `GX` it has `sheet()` and `wheelSheet()`
(contact sheets of every car and wheel). It has Spanish (`rampline/es.js`, through `../lang.js`; EN | ES switch next
to Speed effects in both settings panels): menus, how-to-play, results, boards, community, the track builder and its
checks, and the captains' garage; the builder's checks stay English inside the code (the page translates them with
`_t()` when it shows them, because `T` is the tile size there), and track names and players' track names are never
translated.

**Models:** the three cars come from `../carkit.js` (`CARSPEC` and `carGeo`: Pebble is its compact, Dart its
hypercar, Hopper `MK.buggy`), built to the sizes the game always had and standing `PH.ride` below the car's middle;
patterns are the kit's stripes and two-tone, shapes are kept and shared (`userData.keep`, so a car's `dispose`
leaves them), and ghosts, phones and Fast graphics get the lighter shape. Trees, rocks and grass are instanced
(`makeDeco`, `decoGeo`): the track's own triangles for a tree or rock are still what a car hits and what the builder
clicks, sorted to the end of the track mesh in a group that is not drawn, and `RL.decoAt(pc)` says where the drawn
one stands, so change it together with the deco part of `buildPiece`. Grass is on Pretty only. The captain's garage
cars still draw themselves in `garage.js`.

**Reduced motion (December 2026):** when the device asks for less movement (`prefers-reduced-motion`), Speed effects start switched off until the player picks for themselves (`fxOn()`; picking saves `fxPick:1` next to `fx` in `set`), and the finish flash is off (`CALM` in `index.html`; drawing only, read once when the page opens). Everyone else sees the game exactly as before.
