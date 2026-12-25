# Updraft

`e63334287a3deaa3/updraft/` · [All notes](../../README.md)

Updraft (Back Room), a third-person climbing game: one continuous course from a city street to the Crown 3000 m up
through ten zones (Scrapyard Streets round a three-block tower, Lost and Found's giant floating everyday things,
Cloud Isles, Thin Air and the Edge of Space up to the old summit at 1000 m, then Aurora Drift, Storm Front, Skyport,
Orbit Yard and The Crown above it), and through a gate on the Crown 3000 m more to the Lodestar at 6000 m through
six zones of another world (The Black River, The Burning River, The Hound's Gate, The Runestones, The Spellworks and
The Orrery), with one checkpoint (the gate on the Crown, for anyone who has reached the Crown), so a missed jump
means falling until something catches you, or, beyond the gate, until the black river at the bottom carries you back
to the gate (Three.js, Firebase Realtime Database rooms under `rooms/up-…`, same project and rules as Rumble Karts;
Quick match uses `rooms/up-pub-1` to `up-pub-4`; invite links go through the home page as `#up-<code>`). The page
has two scripts of its own and loads `pieces.js`, `climber.js` and `moves.js` (how everything looks and moves; see Models below). The
first, `UpCore` (between `/*CORE-START*/` and `/*CORE-END*/`), has no DOM or Three.js in it: the movement constants
`C` (a fixed 1/120 s step; keep them as they are, the whole course is measured against them), the collision (upright
boxes, optionally turned or sloped, and cylinders, in an 8 m grid; the vertical move is swept, so even at full fall
speed you can't pass through a thin plank), the course (`build`, from a fixed seed, so every player gets the same
world), the checker (`check`: every jump between neighbouring path platforms against the jump envelope, plus blocked
jumps and low ceilings) and the climb bot (`runBot`, `botInput`), which plays the course with a player's inputs. The
course is the zone scripts in `build` (the zones themselves, with their heights, are `ZONES`; `SUMMIT` is the old
summit at 1000 m and `TOP` the Crown at 3000 m): each places the next path platform relative to the last (`go`: gap
past its edge, height step, turn) while the route circles the middle; set pieces (the scaffold, the crane, the
tower's terraces and ledges, the keyboard, swings, lifts, fans, switchbacks with launch-pad shortcuts) are functions
there too. `K.maxFrac` caps every jump between path platforms as a share of a perfect sprint jump: 62% in Scrapyard
Streets, which teaches the moves, and 80% from Lost and Found on.

**The 2000 m above the old summit** (added later) is built after everything else in `build`, from the same random
numbers carrying on, so none of it moves anything below: every new piece is marked `nz`, and a hash of everything
else (colliders, path, scenery, signs, fans, shortcuts, secrets) is the same as before it was added; keep it that
way (add new things at the end, never in the middle, or every platform after them moves). The new zones each have
something the lower course doesn't: **Aurora Drift** (1000–1400 m, night, curtains of light) has pulse platforms
(`kind: 'blink'`, `blink: {T, on, ph}`) that are lit for 70% of a beat on the shared clock, the next one coming on
half a beat later, so two in a row are lit together for a fifth of every beat (`check` makes sure of that window; a
dark one leaves a faint outline and the one you stand on flickers and ticks before it goes); **Storm Front**
(1400–1800 m, rain and lightning) has gusts (`course.winds`: layers of air, each blowing one way, `acc` 9 m/s², for
about 2 s of every 7–8 s after a 1 s warning of streaks and a whoosh; `windAt`) that only push you in the air, and
every jump there still makes it with a full gust in your face if you steer against it (`check`), plus wind-turbine
blades that turn about their middle (a spinning box, `spinArm`: ride one end to the other and step off when it lines
up again); **Skyport** (1800–2200 m, a floating town at sunset) has conveyor belts (`belt: [vx, vz]`, 2.6 m/s:
walkways with you and treadmills against you, each starting right by the one before), lanes of barges crossing the
route, cannons (`kind: 'cannon'`, `shot`: step onto the pad and it throws you from its middle, the same arc every
time, onto the next platform; `check` plays the throw out with no input) and a blimp whose gondola ferries you 20 m
across and up; **Orbit Yard** (2200–2600 m, over the curve of the world) has low gravity (`ZONES[i].g`, 0.55;
`gAt(y)`, used by the physics, `check` and the bot; a jump from below 2200 m into it is sized for normal gravity),
satellites whose panel arms turn, and long moon leaps; **The Crown** (2600–3000 m) has waves of steps that rise and
fall one after another, a great pendulum, a carousel of moons on a slow ring round the middle (`type: 'ring'`, which
the bot may jump off while it moves), and a last spiral of jewels up to the Crown (`summit: 2`).

**Through the gate (3000–6000 m)**, added later still, is built the same way: after everything else in `build`
(after the old scenery clean-up), from the same random numbers carrying on, every new piece marked `nw` (with `dim`:
0 for the gate on the Crown, 1 for everything beyond it; their signs are the ones above `DIM_Y`), so the hash of
everything else is still the same as before it (check that after any change), and `check` reports nothing new below
the Crown. It's built in the same column, straight above the Crown: nothing on this side ever gets as high as
`DIM_Y` (3004 m: a jump on the Crown tops out at 3003.5 with your head) and nothing on the far side is below it, so
a height says which side a climber is on (`dimAt`), and nothing on one side can touch anything on the other (`World`
keeps the moving pieces of each side in `dynBy` and only looks through the side a query is on). The page draws one
side at a time (`DR[0]` and `DR[1]`, `VD` the side of the climber the camera follows, `applyDim`), with its own
skies (`ATMO1`), and the side not drawn isn't moved either (`W.only`, unless you're watching someone across it); the
far side's geometry keeps its normals and colours as bytes (`bucketsToMesh` in `pieces.js`).

**The gate** (`course.portal`: two solid posts and an arch on the Crown, `gatepost`/`gate`) opens once you've
reached the Crown on this run (`gateOpen`, `run.fin`); walk into its opening (`inPortal`) and a ride (`ride` kind
`portal`, `ridePlan`; `PORTAL_T` 3.6 s, which `runBot` adds when it walks the bot through) carries you through a
swirl of light (the far side is drawn from its middle) and out of the twin gate onto **the bank** (`portal.bank`,
3007 m, the path's first platform past the Crown, `arrive`).

**The river** at `RIVER_Y` (3005.5 m) is the floor of the far side and isn't a collider: fall below it from anywhere
over there and a ride (kind `river`) sinks you and puts you back on the bank by the gate (a fall of over 10 m counts
as a fall); nobody on the far side can fall back into the first 3000 m.

**The far side's own clock**: `run.u` starts at zero as you step out of the gate (the ride itself doesn't count) and
stops at the Lodestar (`run.top`, `summit: 3`), the same for a run from the street and a run from the gate, and is
what the HUD's clock shows over there; `run.t`, `fin` and `mile` mean what they always did, and a run started at the
gate (`run.cp`) never sets them, so it never posts a `summit` or `summit2` time.

**The checkpoint**: anyone whose `updraft:best` shows they've reached the Crown (`t2` or `w2`, or `h` of 2995 or
more, which covers records from before the gate; or `fin` in the saved run) gets "Start at the Crown gate · 3,000 m"
on the menu (and "Restart from the Crown gate" on the pause screen, "Again from the Crown gate" on the Lodestar's
screen): `newRun('gate')` puts you on the bank where the ride comes out, with the far side's clock at zero. Jumps
there go up to 85% of a perfect sprint jump (`K.maxFrac`; the largest in each zone is 0.84–0.85). The six zones,
each with something nothing below has (all on the shared clock except the sinking rafts, which are each player's
own, like the cracking ice): **The Black River** (3004–3500 m, a dark pit with a black river, ferries, stone docks,
mooring posts, urns and ribs of stone) has ferry currents (`ferry`, `type: 'lane'`: boats ride one way along a lane
from beside one dock to beside another and dive under at the end; the boats are one platform in `path` with the
others in its `group`, and the bot boards whichever comes first) and rafts that sink while you stand on them
(`rafts`, `type: 'sink'`: `sinkStep`, 0.3 m/s, back up when you're off, gone and back after sinking 2.4 m; `check`
makes sure a jump off one still makes it after standing 2 s); **The Burning River** (3500–4000 m, a river of fire
round the pit's wall pouring down it in falls, obsidian, cinder columns, braziers) has heat vents (`vent`: a fan
with a beat, `course.fans` entries with `T`, `on` and `ph`, `ventOn`; `check` plays a full blow from the grate to
make sure it lifts you past the ledge, and the bot drops back onto the grate if one stops early); **The Hound's
Gate** (4000–4500 m, grey stone and ash, chains, and at its top a gate with a three-headed hound in stone, `hgate`,
whose columns are pushed out until they clear the route) has the great wheel (`wheel`, `type: 'wheel'`: gondolas
turning in the upright plane, boarded beside a bottom landing and left beside a top one) and boulder slopes
(`boulders`, kind `boulder`, `type: 'roll'`: boulders roll down lanes across the route; one that touches you knocks
you down its lane, `knock`; the bot waits until none will cross its jump); **The Runestones** (4500–5000 m, over the
pit's rim into an open sky of spells: rune stones, broken columns, stone rings) has warp glyphs (`glyph`, kind
`glyph` with `warp`: land on one and you're put on its twin, further on and higher; `check` makes sure each warps to
the next platform); **The Spellworks** (5000–5500 m, tomes, cauldrons, lecterns, potion jars, shelves) has crystal
discs that grow and shrink on a beat (`discs`, kind `grow`, `grow: {T, on, e, lo, ph}`, `growS`; each a third of a
beat after the one before; `check` measures them at 80% and makes sure two in a row are both that big for at least a
second); **The Orrery** (5500–6000 m, brass plates and gears among the stars) has planets that circle a pivot with a
moon circling each (`planets`: the planet is an ordinary `orbit`, the moon `type: 'epi'`), then everything at once,
and a last spiral of star steps up to **the Lodestar** (`TOP3`, 6000 m, `summit: 3`). `check` also makes sure
nothing hangs in the way of anyone riding a moving platform anywhere along where it goes, and that nothing on the
far side reaches below `DIM_Y`. Each zone has its `intro`, sky, music (`CHORDS`, `ROOTS`, `STYLE`), far scenery and
signs, and its own colour of lantern along the route. Each new zone has an `intro` line shown under its name when
you get there, its own sky (`ATMO`), music (`CHORDS`, `ROOTS`, `STYLE`) and far scenery. After changing it, run
`check` and `runBot` (in an automated browser `window.__up` has them, and `__up.bot(true, 0)` with
`__up.advance(seconds)` climbs the whole course in the page; the bot takes about 1233 s to the old summit, 4400 s to
the Crown, about 8057 s to the Lodestar (it walks into the gate at 4405 s; one retried miss, into the river), and
about 3647 s from the Crown gate to the Lodestar; any stretch can be climbed on its own with `runBot`'s `from` and
`path`, which is how each set piece was tried from many start times). Moving platforms are functions of a clock
everyone shares (server time), so they're in the same place for every player. Online, each climber writes only their
own node `rooms/up-<code>/players/<uid>`: `n, c, x, z, h, ts` as the rules require, plus `y` (height), `a` (pose),
`m` (highest this run), `t` (run clock), `f` (time at the top, the Crown, 0 until then; others ignore an `f` from
anyone whose `m` is under 2995, which is what a copy of the page from before the course grew sends at 1000 m), `b`
(best height), `j` (join time) and `k` (time from the gate on the Crown to the Lodestar, only once there; others
ignore a `k` from anyone whose `m` is under 5995); there's no host. A climber above `DIM_Y` is on the far side of
the gate: they're drawn only by those on the same side (their dot on the height bar shows for everyone), and a copy
of the page from before the gate draws them over the Crown (it keeps heights under 3100) and never sees a `k`. A tab
in the background keeps its node's `ts` fresh from a 1 s timer, so the others don't drop the climber. Parties can
launch it (its row in `GAMES` in `party.js`). The run is saved in the browser under `updraft:run` (`ver: 3`; where
you stand, clock, falls, jumps, highest, `fin` the time at the Crown and `mile` the time at the old summit, and from
the gate `u` the far side's clock, `top` its time at the Lodestar and `cp` 1 for a run started at the Crown gate; a
`ver: 2` run, from before the gate, has none of those, so it's a run from the street that hasn't been through and
carries on exactly as it was; a run saved before the course grew has no `ver`, and its `fin`, its time at what was
then the top, becomes `mile`, so it carries on climbing with its clock; standing on a moving platform, also which
path platform it is and where on it, `on`/`lx`/`lz`, so a reload puts you back on it; in the air, your speed `v` and
where the fall started `ff`, so the fall carries on), and a saved spot that's inside something or over nothing
(after a course change) puts you on the nearest clear spot on the same level within 3 m, or failing that on the
nearest path platform below it; records under `updraft:best` (`h` best height; `time` and `wins` the fastest climb
to the old summit and how many, still the `summit` and `summits` stats so times from before the course grew stay
comparable; `t2` and `w2` the same for the Crown, the `summit2` stat, lower is better, in stats.js's `LOWER`, with
its own Leaderboards row; `t3` and `w3` the fastest climb from the gate on the Crown to the Lodestar and how many,
the `summit3` stat, the same way). A saved spot through the gate that's inside something or over nothing is put on
the nearest path platform below it on the same side. Reaching the old summit shows a banner ("Old summit · 1,000 m",
your time and best) instead of the finish screen; a marker post stands there and its sign reads "Old summit"; the
height bar runs to 6000 m with a gold mark at 1000 m and a violet one at 3000 m (the Crown and its gate). The finish
screen and fireworks are at the Crown, and at the Lodestar (with the far side's time). Moving pieces more than the
fog's distance above or below the camera aren't drawn, and other climbers are drawn at any height on the same side
of the gate, settings and name under other `updraft:` keys, and keys under `keybinds:updraft`. Slow motion (hold F
by default, rebindable as `slowmo`; Slow on touch screens) works only in the air: the climber's own simulation runs
at `SLOW` (0.35×) speed, easing in and out over 0.15 s and stopping at once on landing or a ledge grab. It takes the
same fixed `C.DT` steps, just fewer per second, so a fall lands in exactly the same place; moving platforms, the
shared clock and the run clock keep real time (so it costs time in a race), and the climber is drawn between steps
so it stays smooth. Nothing about it is saved or sent: others just see you fall more slowly. V (the `view` action)
switches between the camera behind you and first person, as does zooming all the way in (and out again); the choice
is saved as `updraft:view`. In first person the camera sits at eye height (1.58 m, between the last two physics
steps so it's smooth at any frame rate), your own figure is hidden but its drop shadow stays so you can judge
landings, you always face where you look (so others see you turn), the pitch goes down to 1.52 rad so you can look
at your feet, landings dip the view slightly, the eyes are kept clear of anything right beside or above you, and
computers show a small dot in the middle; it uses the same mouse capture (Pointer Lock) as third person. Watching
someone is always from behind them. Online, after a change, one more update is written once you stop changing, so
others don't see you carried on past where you stopped (a quick turn in first person otherwise showed up to 50°
over-turned until the 2-second heartbeat). On touch screens: a stick, Jump (hold for a full jump), Sprint (a
toggle), Slow (hold), an eye button for first person (hidden while watching), drag to look and pinch to zoom; the
`body.touch` rules at the end of the stylesheet place the HUD for phones held upright or sideways.

**Controllers** (`PAD`, through [controls.js](../site/controls.md)): sticks move and look, A jumps (hold for a full jump, and wherever a touch screen
says to hold Jump), RT sprints while held, a click on the left stick turns sprinting on or off, LT slow motion, Y first or third person, LB and RB
the camera. Watching someone, A goes to the next climber and B stops. The mouse is not caught while a controller is in use.

**Secrets** (nothing in the game points to them or hints at them; this is the only place they're written down).
There are three, and each is a ride: a short scripted path (`ride`, `ridePlan`) with the physics switched off, so
there's nothing to fall off and no input, slow motion never starts (and lets go at once if it was on), it carries on
while paused like the rest of the world, a save mid-ride puts you where it comes out, and positions are published as
usual so the others see it. Every ride comes out on the normal route, never above it and never past it. (1) The
**staff lift**: stand at the foot of the crane's mast down on the street (within 3.3 m of its middle) and hold the
`lift` key for a second (G by default; it's in the Controls list as just "Hold to use" and has its own keybind
context), or hold Jump on a touch screen; a small "Hold G" ("Hold Jump") prompt shows only on that spot and fills up
as you hold. You walk round to a plain yellow door in the mast's +x face and a cab rides up inside the mast (about 6
s, with a hum and a bell) to the top grate, where the route carries on along the jib, skipping the 22 m spiral.
Others see a cab round anyone riding in the mast. (2) The **service elevator**: once you're up the crane, cross the
jib and drop onto the terrace round the top tower block (112 m), as the route does, then walk round that terrace to
the side of the block facing away from the crane (in the shipped course its +x face; the door is 6.8 m from the
middle of that face, toward +z). A plain grey steel double door in a plain panel sits at terrace level there; stand
in front of it and hold the lift key (Jump on touch) for a second, with the same prompt. You walk in, a cab rides up
inside the block (7 s, hum and bell) and you step out of a small lift room on the roof (168 m) onto the roof itself,
which is on the route, so it skips the ledges round the top block. Where it goes is worked out from where the mast
is (`secrets.elev`: the face `n`, how far along it `s`); the lift room is the only collider, and `check` makes sure
its exit is on the roof. The shaft and the cab are a separate scene (`inScene`) drawn over the world only while the
camera is inside the shaft (the block's own walls face outward); in third person the camera follows you through the
door and sits up in a corner of the cab. Others see you walk in and come out on the roof, and the doors open for
them. (3) The **hidden updraft**: the first stack of books past the roof (the second book of Lost and Found, top at
about 169.7 m; `secrets.gust.stack`) has a column of rising air off its far side, away from the tower and from the
jumps either side of it: 4.4 m out from the book's edge, 2.4 m across in radius, from just under the book's top down
20 m. Take a running or walking jump (or step) off that book's top straight outward, within about 15°, and as you
fall into the column it catches you with a burst of wind and streaks, carries you tumbling round the middle of the
course and up about 106 m in about 10 s, and sets you down on the book just after the cage lift
(`secrets.gust.land`, path 254, 275.8 m). It only counts if the last thing you stood on was that top book and you
left it from up there, so a missed jump on the route never triggers it (a fuzz of 22,500 jumps between the
neighbouring route platforms, aimed sloppily, found none), and neither do the bot or a watcher. Its path (`way`,
smoothed by `curve`) spirals up 13 m from the tower's axis, outside the roof and inside the route's ring, and
`check` reports anything solid in its way. Its pose code is `a: 10` (tumbling; older pages show it as standing).
Found secrets are kept per browser under `updraft:secrets` (`{lift: 1, elev: 1, gust: 1}`; an old `roof: 1`, from
back stairs that used to be in the top block, is just ignored), and the first find of each adds 1 to a `secrets`
stat through `BackRoomStats.add` and shows "Secret found: …" in the feed (recorded by stats.js; the Leaderboards
don't show it).

**Gear (November 2026, captains only for now):** skins, backpacks, height rewards, fall screams and plummet trails,
all drawn and played in code, in `updraft/gear.js`. The switch is `GEAR_PUBLIC` (false) near the end of the page's
script: `gearOn()` asks `captains.js` (`may(GEAR_PUBLIC, 'gear', 'updraft-gear')`, so `?gear=1` works on localhost
or in an automated browser), and only then is `gear.js` fetched and a Gear button added to the menu and the pause
screen; for everyone else the page, the menu, the saved data and the node are exactly as before. Captains wear
everything free and nothing is bought: 54 skins (15 adventurers, 7 silly ones and, since the November 2026 wave, 16
sports kits, 3 robots, 3 pirates with eye patches, 7 suits and costume-party bosses and 3 more, each group under its
own heading in the Gear screen; skin 0 is the climber as before, in the player's colour; shirt numbers are drawn in
bars by `digits()`), 10 backpacks (pack 0 is the old climbing pack; the skateboarder, surfer, rock star and tin
robot wear their board, guitar or key in its place, and a chosen pack replaces it), 5 fall screams and 4 trails. The
three **height rewards** are earned from the player's own saved best height (`updraft:best` `h`), checked every
frame: the 1,000 m Badge at 1000 m (the old summit), the Space Helmet at 2200 m (Orbit Yard, the first zone that is
really in space: low gravity over the curve of the world; Edge of Space below it is only the edge) and the Golden
Crown at 3000 m, the Crown itself, which only a finished climb reaches (`onSummit` sets `h` to 3000); a new one says
"New in your Gear" in the feed, and a locked one shows the height it needs. Captains may wear all three before
reaching the height (`reach()` in `gear.js`, since 17 December 2026; the description says so), on their own page
only: other players still draw a reward only once the sender's best height has reached it. The Space Helmet and the
Crown take the place of a skin's hat. Gear opens on its own screen with the climber turning slowly in the open part
of the screen (drag to turn) and thumbnails drawn once with the game's own renderer; trying a scream or trail plays
a short falling demo. What is worn is saved as `updraft:gear` `{s, p, r, x, t}` and sent as one field in the
player's own node, `o`: `"s.p.r.x.t"` (e.g. `"13.2.3.2.1"`), only while Gear is open to them and something is worn
(taking everything off writes `o: null`). Older pages ignore it; newer pages fetch `gear.js` just to draw that
player, draw the plain climber for any number they don't know, and draw a reward only if the sender's `b` has
reached it. A scream plays once a fall passes 18 m/s (others' screams fade out by 45 m away, and only after their
pose has said "falling" for 0.35 s), and a trail is a camera-facing ribbon of the last 0.5 s, one extra draw call
while it's on screen. Looks only: collision is UpCore's capsule and never reads the figure. A dressed climber is the
same jointed figure rebuilt as one vertex-coloured mesh per joint with shared materials, 11 draw calls (one more for
a glowing bit, one more for the helmet's glass), the same as the plain climber; its shapes are cached per look and
never disposed. Item numbers are permanent and match the 'updraft' items in `cosmetics.js` (add new ones at the end
of their slot).

**Models (December 2026):** nothing here touches `UpCore`, so the course, the jumps and every collider are exactly
as before. `updraft/pieces.js` (`UpPieces`) draws the world: `collider(c, …)` has a case for each platform `kind`,
`deco` and `far` the scenery, and its pictures are painted on canvases when they are first needed; each top is flat at the collider's
top, and shapes that stick out stay below it. `updraft/climber.js` (`UpClimber`) makes the climber, one coloured
mesh per joint, and a look in `gear.js` is still a list of parts written for the old figure of boxes and tubes,
which `fit` moves onto the real body (so a new skin is written the same way as before; `mask: true` marks a face
part the Space Helmet replaces). To keep the busy first 700 m light, each stretch of the course has a simpler copy
(`farCopy`, made by `pieces.js`'s `coarse` a bit each frame) that's drawn once the stretch is more than `FAR_OFF` metres
above or below the camera (80 on High, 55 otherwise). Triangles in view: about 160,000 on High and 110,000 on a
phone, up from 64,000. The heat vents' columns of fire are a small shader (`ventFx`).

**The camera on a touch screen** (`followCam`, December 2026): one thumb has to jump and look, and the route turns at
nearly every platform, so there the camera helps. While you run it comes round behind you (at most 1.5 rad/s, nothing
within 10° of straight ahead, nothing when you run towards it); it never turns in the air, where the stick is read
through the camera and a jump would bend, and it waits 0.7 s after your own drag. In a fall faster than 11 m/s it looks
down, and goes back to the angle you had once you've landed. A drag that starts on Jump or Slow looks round too, past
14 px, without letting go of the button. "Camera follows you" in Settings turns the helping off (`updraft:follow`, on
by default; only shown on touch screens). It does nothing on computers, with a controller, in first person, in rides or
while watching. Measured with a player who only uses the stick and Jump, upright: the next platform was on the screen
37–78% of the time before and 88–100% now.

**How the climber moves** (picture only; `UpCore` never sees it): `updraft/moves.js` (`UpMoves`) turns the 11 joints that
`makeAvatar` builds; `poseAvatar` only calls it. Standing, walking, running, sprinting, the running leap, the windmilling
arms of a long fall and the hard landing are real people's moves from `motionkit/`. The game doesn't load MotionKit (1.9 MB
with its clips): `node e63334287a3deaa3/updraft/tools/bake-moves.js` puts the moves on this figure and writes them as a
13 KB table at the end of `moves.js`. Run it again after changing which moves are used, and keep the names in `moves.js`
and in Settings, which the licences ask for. The standing jump, the slide and the pull up onto a ledge are posed by hand,
because the captured ones looked worse (a stiff jump, a slide flat on the back).
- Clips play straight, with no smoothing, and only a change of move fades (0.13 s, less for a landing). The old way eased
  every joint all the time, which let the shoes slide. The stride is as long as the ground covered (`pace`), the lower shoe
  sets the height of the hips, and a jump goes off the foot that is down and lands on the other. Measured: the shoe on the
  ground slides under 1 cm a frame at every speed. Before December 2026 it slid 14.6 cm at a run: that run played backwards.
- A step is heard when a foot lands (`go` returns the count), no longer once every so many metres.
- Other climbers' height in a jump is worked out from their path on your screen, so nothing new is sent.
- To compare moves, film them side by side before choosing; the test plays every speed and every change of move.

`st.lean` and `st.bank` tip the whole body as you speed up,
stop and turn; other climbers bank from how fast they turn, worked out here, so nothing new is sent. In the air your
shadow has a pale ring (`myRim`): it is how you judge a landing, and a dark spot couldn't be seen on the far side's dark
stone. The view widens a little as a fall gets fast (not with reduced motion), and a phone buzzes on a hard landing, a
knock and a cannon. The gold ↑ number by the zone's name is how far its end is.

**What sits where on a phone** (`#toast`, `#board`, `#feed`, `#runStats`): upright, big messages are at 28% of the
screen, under the room's list and above the climber's head; on short phones the list shows four climbers and small
messages keep to a column on the left. Sideways, big messages are at the top between the chips (a column) and the list.
`_tests/games/updraft.mjs` checks nine sizes with a full room and the longest zone message.

**The far hills** fade into the haze at their feet (`hm.onBeforeCompile`); they used to end in a hard straight line.

**Tests:** `node _tests/run.mjs updraft` (add `--prove`) and `node _tests/controls.mjs updraft`.

**Starting quickly (December 2026):** the course is worked out in full at once (it's only numbers), but what you see is
built in stretches of 48 m, the nearest first and the rest over the next frames: `buildChunk` and `makeFar` are
generators that stop after a few milliseconds and carry on in the next frame (`buildAhead`, with more time per frame
while you're in the menu), and the fog comes closer while a stretch in view is still missing (`keepAhead`). In
`pieces.js` a picture is painted when something first needs it (`later`; the two big ones, `cloudsea` and `world`, a
bit per frame before you're high enough to see them). Taking away scenery that blocks a jump means checking
every jump, seconds of work on a phone, so the answer is written down in `CLEARED` with a tally of the course it's
for. If you change the course, the tally no longer fits and the game works it out again on every visit (right, but
slow): run it in an automated browser and copy `__up.U.cleared` into `CLEARED`. While paused the picture is drawn once and kept.
A frame takes as many physics steps as its time needs (up to 0.1 s), so the game no longer slows down on a phone that
draws under 20 pictures a second.

**Spanish:** it loads `../lang.js` and its own words (and Gear's) in `updraft/es.js`; zone names, signs and Gear are
translated. Text drawn on canvases or built in code uses `TX()` (`T` is the textures here); signs in the world are
drawn when the course is built, so they change language on the next load. The EN | ES switch is in Settings. A climber
with no name is sent as `Climber`; `shownName()` puts that in the viewer's language only where it is shown.

**Two controls lists (December 2026):** How to play has one list for a touch screen (`dl.keys.tOnly`, the names on the buttons) and one for
keys (`dl.keys.kbOnly`). When a control changes, change both.
