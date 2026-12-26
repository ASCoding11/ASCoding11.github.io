# Flood Crew

`e63334287a3deaa3/ebbwork/` · [All notes](../../README.md)

Flood Crew (Back Room; first built as Ebbwork, and the folder, the `ebbwork:v1` save key and the names in the code
keep that name), a single-player first-person flood-drainage game: each job is a flooded place, and you work out why
it flooded and get it dry (three.js r187 from the site's own build with its r128 layer, then `../autores.js`; no
Firebase, no rooms, no stats.js, no ads). It is our own design: the name, the six places, the tools, the prices and
the text are ours.

**Files:** `index.html` (the page and its styles), `game.js` (shaders, effects, controls, sound, HUD and menus),
`surfaces.js`, `kit.js`, `things.js`, `hands.js` and `models.js` (everything modelled, as `EWLook`; see **Models and
surfaces** below), `core.js` (everything that is not drawing, with no DOM and no three.js in it, so `node` can load
it: `require('./core.js')` gives `{EWSim, EW, EWMaps}`), `es.js` (its Spanish for `../lang.js`), `preview.jpg`,
`stories/` (one file for each story after the first; see **Stories** below) and `STORIES.md` (how to write a story).

**The water (`EWSim` in `core.js`, rewritten 26 Nov 2026 because the first version looked wrong: a checkerboard
shimmer and a slow slosh):** the shallow-water equations on a grid of 0.5 m cells. Each cell has a ground height
`g`, a barrier height `bar` laid on top and a depth `d` (kept in 64-bit numbers: with 32-bit ones a slow seep into a
deep cell rounded away and volume drifted); each edge between two cells has a water speed (`u` across a cell's east
edge, `v` across its south edge, m/s), so the water carries momentum: a current keeps going round a corner, piles up
against a wall and swirls behind it. Every step (1/30 s, fixed): the speeds are carried along by the flow itself
(semi-Lagrangian advection), speed up downhill on the water surface (`GRAV`), and are slowed by Manning friction
(`mann`, 0.018), a drag on thin films (`film`) so a wet floor creeps rather than races, and a gentle linear drag
(`drag`, 0.2 per second) so a pool settles instead of sloshing for minutes; then each edge carries speed × the depth
on its upstream side (`fx`, `fy`), no cell may give more than it holds (flows out of a cell are scaled down
together, and so are their speeds), and depths change by what flowed, so volume is conserved exactly: water only
appears through `add()` and leaves through `take()`. Walls are `solid` cells. A 3 mm film (`FILM`) never flows, so
floors keep real puddles in their dips. `push(x, z, vx, vz, r, f, dt)` shoves the water near a point along a
velocity without adding or removing any (the player wading: a bow wave ahead and a wake behind). `vel(i, out)` gives
a cell's current for drawing and for debris. Blocks of 8 × 8 cells sleep when nothing in or next to them is
changing; an edge into a sleeping block carries nothing and wakes it (leaving that out loses water across the edge).
One step with every block awake costs a few ms for the biggest job (68 × 48) on a desktop. `drag` and `film` were
tuned so every job drains at least as fast as with the old water (node bot times, old to new: Marlow Row 152 to 157
s, Pell Street 182 to 181, Tanners Field 343 to 304, Fenny Underpass 246 to 255, Wharf Cellar 221 to 213, Mill Lane
411 to 346); raising them makes the long jobs drag on.

**A job site (`EW.World`):** built from a map's `build(b)` with metres as the unit (x east, z south): `ground`,
`shape` and `noise` set heights; `surf` sets the surface type and whether it can be dug; `wall` makes solid blocks
(its `kind` is only for drawing); `drain` (a `rate` in m³/s and a `cap`: how much debris blocks it fully),
`sinkArea` (water there leaves the map: a ditch or storm channel), `river` (cells held at a level: a stream that
both feeds and takes water), `leak` (fed by a `valve` id, or `wrench: true` for a dripping joint), `valve`,
`socket`, `litter`, `flood`, `spot` (a note the player gets when they walk near, kept in the journal), `sign`,
`station` (the depot's board, bench and van) and `noJob` (cells that don't count). `step(dt)` runs leaks, the river,
pumps, drains, sinks, the water and the debris, in that order. Debris floats in more than 5 cm of water, drifts with
the current and towards a running drain, strands when the water drops, and blocks a drain by lying within 0.85 m of
it (`clog`): a drain's rate is `rate × World.DRAINX × (0.03 + 0.97 × clear^1.25)`, and it takes that from its own
cell and, when that runs short, from the cells within about a metre (`catchment`), so a cleared drain visibly pulls
the level down. `World.DRAINX` and `World.PUMPX` (on `pumpRate`) were added on 26 Nov 2026 when the owner found
draining too slow (2.5 and 2), then eased to 2.1 and 1.8 on 27 Nov when it felt a bit too quick; node bot times
since: Marlow Row 80 s, Pell Street 151, Tanners Field 250, Fenny Underpass 165, Wharf Cellar 175, Mill Lane 311.
The `par` times were tightened at the same time (150, 240, 380, 290, 310, 480 s), because the jobs had got much
quicker than when they were set. Debris that has just been raked lies in a sodden heap for 45 seconds (`heavy`)
before it can float off again, so a cleared drain stays clear long enough for the level to fall away from the heap.
The job is done (`isDone`) when the water left in the job's cells is at most 3% of the most there has been
(`World.DONE`) and nothing is still coming in; a skin of water under 8 mm (`World.SKIN`) is wet ground, not flood,
and is not counted, which is what stops a job ending in minutes of waiting for a thin sheet to creep away.

**Tools (each one a function on the world, so a test can call it):** `rake` (push or pull debris), `scoop` and
`pour` (the 30-litre bucket), `squeegee` (moves water under 7 cm one cell along), `dig` and `pile` (soft ground
only, down to `DIGMAX` 0.64 m below where the cell started, or to the map's `digFloor` level if that is lower
(`digLow`): Tanners Field has `digFloor: -0.5`, so its bank can be cut as deep as the field beside it and a trench
through it never has to stay a pond; one stroke takes the cell down 0.24 m and pulls its four neighbours down with
it, so a trench is a few strokes and is wide enough to run; piling uses the spoil you dug), `placeBarrier` (three
cells in a row, four directions, `BARH` 0.36 m; refused on drains, ditches and the river), `placePump` / `setHose` /
`placeGen` (a pump runs when it is on, has a socket or a live generator within cable reach and has a hose end; water
it takes goes to the hose end's cell, so emptying into the same pool does nothing, and it only leaves the map if the
hose end is on a sink or the river; a generator standing in more than 14 cm of water stops), `takeDebris` (the sack:
removes debris for good), `setValve` and `fixLeak`.

**The jobs (`EWMaps`, in order; a job opens when the one before has a star):** Marlow Row (a back yard: a drain
buried in leaves and a split pipe whose copper supply pipe, drawn along the house wall with `pipe`, leads round the
corner to its tap; a dripping joint on that pipe for the wrench, a second smaller drain by the side path, and a
hollow in the lawn with a lip round it (in `ground`) that keeps a puddle only the bucket can empty; a new player
starts here, standing in it: the yard starts shin to knee deep, half a metre at the drain, so that it plainly is a
flood and the before and after are obvious; see **The start** below), Pell Street (three hidden drains, a dripping
joint, a paving dip that keeps a puddle; made harder on 27 Nov 2026: about 31 cm of water, a slower loading-bay
drain, and plenty of extra rubbish afloat that washes back onto the gullies), Tanners Field (allotments in a hollow
with no drain: a trench through the bank to the ditch, the ditch slopes south along the hedge and only its far end
(`sinkArea`) takes water away, so water can be seen running into it and along it, and the ditch is `noJob`; a choked
culvert, drawn with a concrete pipe through the bank (`drain` option `pipe`), that sits too high to finish the job),
Fenny Underpass (a dead sump: pump from a wall socket with the hose over the crest to the storm channel, and a water
main valve at the far end), Wharf Cellar (the river seeps in through a doorway: sandbags, then pump up the steps; it
is dark, so `sky: 'cellar'` gives a head torch) and Mill Lane (a stream through its bank, a culvert under a raft of
debris, a walled garden that needs the pump and the generator, a hollow to trench). `EWMaps.depot` is the depot: not
a job, a yard with the job board, the gear bench and the van, and a puddle.

**The start (rebuilt 26 Nov 2026 after the owner found the first version confusing, and given more to do the same
day after they found it too basic):** Play puts a new player straight into Marlow Row holding the rake and nothing
else. `GUIDES.yard` gives one short line at a time at the bottom of the screen and each goes when it has been done:
move, rake the drain, shut the tap, the dripping joint (the wrench joins the bar, key 2), the lawn puddle (the
bucket joins the bar, key 3). The second drain by the side path gets no line: it is there to be noticed. A step's
`give` adds its tool to the bar, the guide runs until the yard has a star, and the job cannot finish while it is
running. Later jobs have no guide (the owner found the step-by-step lines on Tanners Field too easy): only the
brief, the notes (`spot`) and one hint, said once, when the player has dug, nothing is coming in and the level has
not dropped by 1% in 40 seconds of water time (`stuck`): look for where water stands in the trench and dig the high
part deeper. What a new player has not met yet is not on screen: `firstJob()` hides the scan and journal buttons,
the other tools and the job's notes; the depot appears only after that job, with just the job board working (taking
a job from it sets off at once); the gear bench appears after the second job (`shopOpen()`), and the van and its
loadout only once the player owns more tools than it holds (`vanNeeded()`). The HUD in a job is a crosshair, one
water bar, the tool, and one line of words (`#say`, which carries the instruction or else the latest message); there
is no clock or coin count in a job. Each map has `pay`, `par` (the target time in seconds) and `needs` (what the job
board suggests bringing, shown only after the player has been there once, so the first visit is for finding out).
Stars: one for finishing, a second inside 1.6 × `par`, a third inside `par` with 1.5% or less left; pay is
`pay × (0.6 + 0.2 × stars)`, halved when the job has been done before.

**Gear** (`GEAR` in the page): tools with `slot: 1` take one of the van's five places (seven with Van racking); the
rest are upgrades (more sandbags, long hose, cable reel, second pump, waders, racking). Prices are set so that
one-star pay alone affords each next job's tool.

**Captains** (`BackRoomCaptains.perks('floodcrew')` from `../captains.js`, loaded in the page's `<head>`; on
localhost and in test browsers `?floodcap=1` stands in) with their owner perks switched on (Settings, Owner perks On
/ Off, shown to captains only, `perkRow`; on by default): Play goes straight to the depot, every job on the board is
open, and in a job the bar holds every tool that job's `needs` lists as well as their own (with the usual sandbags,
pump and generator). Nothing of it is saved: their save keeps only the stars and pay they earn. Ordinary players are
unchanged.

**Storage:** localStorage `ebbwork:v1` only: `{v, coins, gear, load, jobs: {<id>: {stars, best, n, seen}}, set:
{sens, vol, q, inv}, tut}`; keep `v: 1` and these names working if you change it. Nothing is sent anywhere.
A part of the save that can't be read goes back to how a new player has it as the game opens, and the rest stays.

**Drawing:** the ground and the water are each one mesh with a vertex at every cell centre. The ground
(`terrainMat`) is three's own lit material with our patterns added in `onBeforeCompile` (grain, paving joints, and
wet ground that is darker and shiny until it dries over about half a minute, so the band the water has just left is
plain to see), which lets it take the sun's shadows and the cellar torch. The water (`waterMat`) is our own shader:
its vertices carry depth and speed, a dry cell beside water takes its neighbours' surface height with a negative
depth, and the shader throws away everything shallower than 3 mm, so the shoreline is a smooth line where the
surface meets the ground and no squares show; it is brown where deep and clear where thin, with a pale lapping line
a few centimetres wide at the edge (measured with screen-space derivatives of the depth, so it stays thin on a
gentle slope and only shows where the water is under about 9 cm). Between two water steps the vertices are blended
from the last step to this one (`aPrev`, `uLerp`), so the surface moves at the screen's frame rate, not 30 times a
second. The surface slope of the simulation (`aSlope`) tilts the lighting, so a wake or a bow wave shows as a darker
or brighter band. Up to four running drains (`uDr`) each get a whirlpool: a dip in the surface, the pattern twisted
round the drain, a dark eye and thin spiral streaks. The ground under shallow water is tinted and gets moving
caustics (High only).

**Ripples** are a separate wave-equation height field on the graphics card (`RIP`: two half-float pictures swapped
each step, 0.07 m texels on High at 60 steps a second, 0.12 m at 30 on Low, damped, and faded out where the flood is
under about 2 cm, from a small picture of the depths, `tSim`, updated each water step). `rip(x, z, r, a)` drops a
ring-shaped bump in (up to 16 a frame): the legs when wading, and everything that calls `ring()` (splashes and the
like), which uses it in place of flat ring sprites. The water shader reads the ripple slope to bend the reflection
and the light, with pale crests where it is steep. Without WebGL2 and half-float render targets ripples are off
(`RIP.ok`) and `ring()` falls back to sprites. `__ew.U.uRipDbg.value = 1` shows the ripple heights in false colour,
for tuning. The light is a low warm sun with a cool sky fill; shadows come from one shadow map that is drawn once
per site and again only when something is put down (`shadowMap.autoUpdate` is off), 2048 on High and 1024 on Low.
Splashes, rings, drops and the pale flecks that ride the current are small pools in `fx` (`ring`, `splash`, `drop`,
`fleckSpawn`). The scene is drawn once more upside down into a picture (`renderReflection`) so the water mirrors the
buildings and sky: half the screen's resolution every frame on High, a third of it (at least 256 × 160) every other
frame on Low; the sun's disc is left out of that pass (`uNoSun`) because a mirrored sun clipped to white blotches,
and the water adds its own sharp sun glint instead. That picture is skipped when no water is in view, and on High
only the part of it the water can show is drawn (`mirrorArea`, from the wet stretch of each row of the site, with a
margin for the waves; if the water shader ever reads further than 0.12 of the picture to the side, widen it there).
On Low the water also skips its two finest pattern layers, the silt layer and two of the four ripple reads (`uHi`).
Low gets it too because without it the water did not read as water on a phone. The walls' materials carry one
clipping plane all the time (it only bites during the mirror pass), because switching the renderer's planes on and
off each frame made three re-check every material. Graphics: Phones ask for a pixel ratio of up to 2 on any setting,
so that `../autores.js`, which can halve it, never takes them under 1. Auto starts High on computers and Low on
touch screens and Chromebooks, and steps down to Low for the rest of the visit if frames stay under about 34 a
second for nine seconds, after `../autores.js` has had its chance to lower the resolution (`quality`, `autoLow`); it
never steps back up by itself. On Low there is one more step for slow phones: if frames stay under about 27 a second
for nine seconds, the mirror pass is switched off for the visit (`mirrorOff`) and the water shows the sky only.

**What keeps it fast (Dec 2026).** The biggest waste in a picture was the sky, painted over the whole screen
and then covered up. So:

- The sky is drawn after every solid thing (`renderOrder` 10, a story's own sky 11) and pushed to the far end in its
  shader (`.xyww`), so it only costs where it shows. Hands come first (-5), then walls (0), then the ground (5). A new
  sky dome needs the same two things.
- Behind a panel nothing moves, so one picture is drawn and then none until the panel closes (`still` in `frame`).
  Anything that changes what is seen behind an open panel must set `still=false`.
- While the title is up, `getReady` gets the site that Start opens ready a few milliseconds at a time: the graphics
  card's programs, the site, the rake, the surface pictures and one dot of a first picture, then the other tools.
  `enter()` uses it if it is still the right one (`siteKey`) and otherwise builds the site itself. What is not ready
  yet is done in short pieces behind a plain cover (`#cover`, `getting`), and no time passes in the game until the
  cover goes (`__ew.covered`). `__ew.world` is there straight after `start(id)`; reading `__ew.lv` or calling `ff()`
  finishes the site at once. Some places change their light in their first moment (Canal Street Station), which takes
  other programs: `fresh` waits for those behind the cover too.
- Nothing in getting ready may use `Math.random`. A site depends only on its own seed, so building it early changes
  nothing a player meets.
- The nine tools are made when first wanted (`need`, `ahead` in `hands.js`), not all at the start.
- In a `Batch`, corners that triangles share are stored once: `i` holds three point numbers for each triangle, so code
  that pushes its own points must push their numbers into `i` too.
- Debris that lies still, words on screen that have not changed and sound levels that have not moved are left alone.
- three only checks the programs for errors on localhost, because asking makes the page wait for each one in turn.

`core.js` was not touched: old and new were run side by side in all 19 places with the same moves and gave the same
water, drains, debris and player position at every sample.

**Models and surfaces (rebuilt Dec 2026):** scripts load in the order three.js, `../autores.js`, `../modelkit.js`
and `../carkit.js` (the site's shared model makers), `core.js`, `surfaces.js`, `kit.js`, `things.js`, `hands.js`,
`models.js`, the stories, `game.js`. `surfaces.js` (`EWSurf`) draws 20 close-up pictures in code on the graphics
card, one at a time while the title is up (`EWSurf.work`; `finish` draws the rest at once) (`LAY`: brick, board,
timber, slate, paint, render, grass, stone, soil, road, gravel, sand, snow, metal, rubble, bark, cloth, cobble,
cloud, tile), each with its bumps and how shiny it is, kept as the layers of one texture array, so one material
(`skin`) covers every wall and prop and a whole place still costs few draw calls. Each point of a model says which
picture it wants (`aL`), its colour tints the picture, and walls darken towards the ground and by the water line.
The ground has a material of its own (`earth`), which mixes the pictures where two kinds of ground meet; leaves
(`leaf`) are cards with see-through edges that sway; and window glass (`pane`) is one flat face with a room worked
out behind it in the shader: curtains, a picture on the wall, or, for a shop, shelves of what it sells (the kind
number: 0 a home, 0.33 a launderette, 0.42 loaves, 0.46 fruit, 0.50 mixed goods, 0.54 a cafe, 0.58 clothes, 0.62
tins, 0.66 books, 1 a bare room), with how lit it is beside it. `kit.js` (`EWKit`) is the shape maker: `Batch` puts
rounded boxes, pipes, turned shapes, plates and leaf clumps into merged meshes (brick, wood, roof, plain, glass,
win, leaf), and `K.hi` says whether to use the fuller shapes. `things.js` (`EWThings`) draws each kind of block a
map declares (`thing()`: houses with sash windows, sills, gutters and chimneys, the Pell Street shop fronts, fences,
hedges, sheds, bins, the van and cars from `../carkit.js`), decorations (`deco()`), and the pumps, generator,
sandbags and drain grates. `hands.js` makes the gloved hands and all nine tools with real grips, and `models.js`
puts a place together (`level`), draws leaves and litter as instanced meshes, and rebuilds the things the player
puts down together when they change (`EWLook.dyn`). None of it touches `core.js`: depths, ground, barriers and solid
cells were compared with the old version in all 19 places after using every tool and are the same. High draws 50,000
to 215,000 triangles in 11 to 37 draw calls; Low uses the plainer shapes, half-size pictures and no bumps (45,000 to
80,000). The Low or High shapes are chosen when a job starts, so a change in the pause menu shows fully from the
next job. To check a change, look at `yard`, `street`, `quay`, `chapel`, `arches`, `metro` and `pumphouse` on both
settings.

**Sound** is all made in the page with the Web Audio API (`sfx`, `audioTick`): steps and wading, splashes, raking,
digging, a gulp when a drain runs shallow, the pump's hum, and a lapping that fades as the place dries.

**Touch:** a walk stick on the left (push it right out to run), drag anywhere else to look, and Use and Jump buttons
in `#touch`, with Alt (only for tools that have a second use), Do (when you face something to work) and Turn
(sandbags) appearing when they apply, all shown only on touch screens; the tool bar moves to the top there. A slow
frame is caught up rather than played in slow motion: up to a quarter of a second, as up to eight water steps and
the walking split into 40 ms pieces.

**Controls.** Controllers go through [controls.js](../site/controls.md) (`PAD` in `game.js`, read at the top of every
frame): the left stick walks and the right stick looks, RT uses the tool, LT is Alt, X is E, A jumps, B crouches, LS
runs until the stick is let go, LB and RB change tool, up turns the sandbags, Y scans, View opens the journal. Tool tips
and guide lines are written once for keys (`tip`, `t`) and once for touch (`ttip`, `tt`); with a controller the touch
words are used and `padWords()` swaps Use and Alt for the player's own button names (`{rb}` in a line is the next-tool
button; a guide step can also have its own `tp`). `api.touch` is true for both, so a story's own lines never name a key
to someone without one. Held keys let go through `Controls.letGo`, and leaving the page pauses on computers. The thumb on
Use can slide to look. `useTouch()` goes to the touch layout on any tap and back to the keys as soon as W, A, S or D is
pressed. Test: `node _tests/controls.mjs ebbwork`.

**Tests:** `window.__ew` (the world, the player, `start(id)`, `ff(seconds)` to run the water ahead, `use()`,
`select()`) is for tests and tuning from the console. To check a changed map can still be finished, load `core.js`
in node, build `new EW.World(map)` and call the tool functions and `step(1/30)` until `isDone()`; every job was
checked that way when it was made.

**To add a job** to the first story: push a map onto `MAPS` in `core.js` after the last one (ids are saved, so never
rename or reorder them), give it `needs`, `pay` and `par`, put its Spanish in `es.js`, and finish it with a node
script before trying it by hand. To add a job to another story, add it at the end of that story's list in its file;
to add a story, follow `STORIES.md`.

**Stories (added Dec 2026):** the six jobs above are the first story, **After the Storm** (id `storm`). Other
stories sit beside it on the job board: three so far, each described below, Spring Tide (`tide`), The Big Thaw
(`thaw`) and Night Shift (`night`), and `STORIES.md` is the guide to writing another (every hook, map builder and
check, with examples). Each is in its own file, `stories/<id>.js` (loaded by `index.html` after `models.js` and
before `game.js`; node can load it after `core.js` too), which calls `EWMaps.addStory(meta, jobs)`: `meta` is `{id,
name, place, col (the tab's colour), blurb (one line under the tabs), intro (a card shown the first time a job of
that story is taken), outro (shown on the results when its last job first gets a star)}`, and its jobs are pushed
onto `EWMaps` after everything already there, each marked with its `story`, so a new story never moves an older job.
Job ids are saved: never rename them. Inside a story a job opens when the one before it has a star; a story's first
job opens once Marlow Row has a star, so the stories are alternatives to each other, not sequels (`unlocked()` in
`game.js`). The board has a tab for each story (its place and how many jobs have a star, and "New" until its first
job has been visited) and opens on the tab last looked at (`save.seen.tab`); the gear bench appears after the second
job of any story, and pay from every story goes into the same purse.

**What a story's job can add** (all optional; each is commented where `core.js` or `game.js` calls it): `lend` and
`lendInv` (tools the client lends for that job only: standard gear, or the story's own tools from `window.EWTools`,
which are never sold, saved or carried on the van; a new player owns only the rake, bucket and wrench, so a story
lends everything else its jobs need), `init(w)` and `tick(w, dt)` (its own rules, such as the tide or the thaw, run
at the start of every water step in node and the browser alike, so they use `w.rand()`, never `Math.random`),
`incoming(w)` and `done(w)` (more conditions for finishing), `env` (its own light and sky, from `window.EWEnvs`;
`api.mixEnv(a, b, t)` blends two, for a dusk or a dawn), `hud` (one line in a pill at the top left), `tasks` (more
journal lines), `weather` (rain, snow and wind drawn round the camera; the water that rain adds is `w.rain` in m/s
and stays off roofed cells, `w.roofArea`), `amb` (levels for surf, wind, rain and a hum in the background sound) and
`sfx` (its own sounds), `guide` (lines that teach its new skill the way Marlow Row's do), `look(L, w, H, B, grp)`
(its own drawing: still things go into the merged batches, so they cost no draw calls; it returns an `update` called
every frame), `around` (what lies past the edge of the map, with `H.skirt` and `H.town`), `typeCol` and `typePat`
(ground colours; the new ground types are `SAND`, `SNOW`, `COBBLE` and `ICE`) and `debrisSpare` (room to draw debris
that arrives while playing). A map can also build a `fixture` (something worked by holding Do, or by holding Use
with the tool it names: a flood board, a sluice wheel, a breaker, a manhole cover; either way once per press), set a
fixed barrier whose height changes (`setBar`), move a river's held level (`setRiver`: a tide), give a drain `mul`
(throttled or frozen) or `back` (a sewer pushing water up out of it), give a leak `at` (a pipe that bursts that many
seconds in; it is off until then), have a socket that is dead until a breaker sets `live`, and spawn or remove
debris while playing; `EW.World.CLOGW` says how much each kind of debris blocks a grate. In the browser a story
registers block kinds (`EWLook.kind`), debris shapes (`EWLook.debrisKind`, kinds 3 and up) and its lent tools' held
models (`EWLook.toolModel`). Everything a story's code may touch while playing is the `API` object in `game.js`
(`__ew.api` in the console).

**Checking a story:** finish every job with a node bot first (load `core.js`, then the story's file), and wrong
orders too, to show none of them soft-locks the job; the six original jobs are checked unchanged by running them
with fixed moves and comparing a fingerprint of their water, and their first frames were compared pixel for pixel
with the build before stories.

**Spring Tide (`stories/tide.js`, story id `tide`, set in Saltmouth):** a harbour town at the mouth of an estuary
during a run of spring tides with an onshore gale behind them. You cannot stop the sea, so the story is about when
water may leave. Four jobs, in order: Harbour Steps (`quay`), The Promenade (`prom`), Tide Mill (`tidemill`) and
Lifeboat Station (`lifeboat`); the ids are saved in `ebbwork:v1` like any job, so never rename them. Nothing new is
stored.

**The tide:** each job has `tide: {hi, lo, p, th}` (high and low water in metres, the period in seconds and the time
of the first high water) and `sea: {side, wall}`; the level is a cosine (`lvAt`), set in `tick` (`seaStep`), so node
and the page agree. The sea is a strip of held cells (`b.river(...).tide = true`). `seaInit` takes them out of
`w.holdList` (they stay in `w.hold`, so pumps, buckets and sandbags still treat them as the sea) and `seaHold`
refills them itself, so the page does not count the refill as water from outside; what crosses from outside into the
job's own cells is measured on the edges between them (`tideS.inR`, m³/s) and keeps `incoming` true (the "Still
filling" pill), as does a wave that came over in the last 5 s. The HUD line (`tideHud`) reads "Tide 2.2 m ▲ high in
0:41": the sea's height above a chart datum 1.8 m below the map's zero, and the time to the next turn.

**Flaps:** `flap(w, drainId, {inv, jam, maxBack, kb})` turns a drain into a tide flap: it runs (`mul` from the head)
only while the water behind it is above both the sea and its outfall (`inv`), and shuts while the sea is higher. A
jammed one (`jam`) runs backwards while the sea is higher (`back` up to `maxBack`: its gully fountains) until it is
freed with the boat hook (`flapFix`: a fixture with `tool: 'tide_hook'`, one 1.3 s hold; `can` is false once it is
free, so it never relied on the old repeat-while-held).

**Waves** (`tide.waves`): scheduled from the job's own seeded random numbers (`tideS.rng`, not the world's, so
raking never changes the sea), every `every` seconds once the sea is above `min`, with a height from `H` that grows
as the tide comes up; every fourth is `big` and the times in `bigAt` are `huge`. Each wave is checked against every
0.5 m column of each `section` (a low part of a wall): where the column's crest (ground plus boards plus sandbags,
or a solid block's top) is below the sea plus the wave, `cw × over^1.5 × 0.5` m³ lands on the cell behind.

**Fixtures:** flood boards (`boardSlot`: hold Do to drop a board into the grooves, 0.3 m each with `setBar`, three
per slot; once all three are in, the same hold lifts them out one at a time), the mill's sluice gate (`setBar` 2.3 m
on the race while shut), and the lifeboat's floodlight switch (refused, with the reason, until the doors are
boarded, the flap is free, the winch pit is pumped and the yard is under 5%).

**Lent tools:** the boat hook (`tide_hook` in `window.EWTools`, never sold or saved), sandbags and pumps; the mill
lends the shovel. Two new debris kinds: 3, seaweed (`CLOGW[3] = 1.3`; raked into a heap it stays put) and 4, wrack
(rope ends, net floats, driftwood, `CLOGW[4] = 1.7`).

**The jobs:** Harbour Steps (introduce: the lane below the harbour wall floods at every high tide because a flap on
the gully's outfall is jammed open with rope and kelp, so the gully fountains at high water; climb the steps, free
the flap with the boat hook as the tide peaks, rake the weed off two grates, and the lane drains as the tide falls),
The Promenade (develop: a storm tide on a sea wall with beach huts behind; board the slipway gap before the sea
reaches it, sandbag the low stretch before the waves come over it, free a jammed flap on the beach face, then hold
through high water; the first big wave hits the boards and stops), Tide Mill (twist: the surge filled the mill pond
and someone shut the sluice on it, so the yard and gardens are flooded; raise the sluice at low water and the pond
pours out through the race and turns the wheel, dig through the soft bank of a sunken lawn, and shut the sluice
before the tide comes back the same way; `done` needs the sluice opened once and shut) and Lifeboat Station (test:
at dusk on top of a spring tide, board the boathouse doors (two slots), free a flap with a fender rope round it,
sandbag the low wall, pump the winch pit, and switch on the floodlights once the yard is dry; `done` also waits for
the last huge wave plus 2 s, and for the lights to have been on 4 s, so the lit yard is seen before the results).
Pars 160, 110, 90 and 170 s, about 1.3 times a bot that knows the job.

**Looks** (page only; nothing in them changes the rules): the sea to the horizon (`seaMesh`, a grid in world
coordinates whose rows grow by a tenth out to `R`, wound to face up whichever side the sea is on; its shader does
the swell, the breaker the rules have scheduled rolling in so it reaches the wall as the wave's countdown runs out,
deep and shallow colours with the bed showing through, sky in it at low angles, sun glints and foam), with the
page's own water mesh blanked over the sea's cells (`blankSea`); spray and the crash where a wave hits; jammed flaps
on protruding outfalls with kelp, a float and a fender marking them, and the gully fountaining while the sea is
higher; boards dropping into their grooves; tide gauges; boats, gulls, a lighthouse and the town and far shore
(`around`); per job: the quay's steps and tide post, the promenade's lamps, huts and pier, the mill's sluice gate on
its rack, the race seen through railings, foam below the gate and the wheel turning with the race's flow, the
boathouse and its launching rails, and floodlights (glows, beams, pools on the ground) over a dusk that turns to
night. Its own light (`tide_day`, `tide_day2`, `tide_day3`, `tide_dusk`, `tide_night`, `tide_lit` in
`window.EWEnvs`), sounds (`tide_*` in `window.EWSfx`), background levels (`amb`) and Spanish (`BackRoomLang.add`,
106 lines) are in the same file. `window.TIDE_DEBUG` exposes a few helpers for the node test bots only. As
everywhere in the rules, never use `Math.random` in `build`, `init` or `tick`.

**The Big Thaw (`stories/thaw.js`, story id `thaw`, set in Holloway Fell):** a hill village after a week of snow,
then a warm wind. The drains are frozen solid, the pipes split as they thaw, and every drift on the hill turns to
water. One file: the rules first (plain JavaScript that node loads, so a bot can finish every job), then the
drawing, the tools, the sounds and the Spanish (browser only). Four jobs, opened in order like the first story's;
their ids are saved in `ebbwork:v1` under `jobs` exactly like the first six (never rename them): `chapel` (Chapel
Lane), `school` (Fell School), `beck` (Beck Green), `inn` (The Drovers Inn). The story saves nothing new.

**The thaw:** Each job's `thaw` setting gives the temperature over time (`t0` to `t1` over `ramp` seconds, then a
slow climb; or a function `fn(t)`, which the inn uses for a night that warms to 2.2 °C near midnight and then
freezes again). `temp(w)` is on the HUD line. Snow is a barrier: `w.thaw.sn[i]` is how much of a cell's `S.bar` is
snow, so water runs round a drift and the player stands on it. Every sixth step `melt()` takes the snow down by
`k × meltF(temp)` metres a second (nothing melts at -2 °C), faster where water lies against it and at 0.35 of the
rate where it was packed by the shovel, and puts 0.4 of the melted depth (`RHO`) back as water on that cell: the
melt is where most of the water comes from, so a job keeps filling while the snow goes. A job cannot finish while
snow is still running off at more than 3 litres a second (`melting`, used as `incoming`).

**Ice:** `iceDrain()` makes a drain the world does not know about yet (it is taken off `drains`) and a fixture of
kind `thaw_ice` that needs the ice bar (`tool: 'thaw_icebar'`, `hold` 2.2 s). Breaking it (`breakIce`) puts the
drain back and throws off four to six chunks of ice: debris kind 5 (`World.CLOGW[5] = 2`), which jump clear, lie a
moment, float, are pulled back by the running drain and jam its grate, and melt back into water over about a minute
(quicker afloat, and quicker again once struck with the bar). Snapped fir branches are debris kind 6 (`CLOGW 1.5`).
Each job's `debrisSpare` keeps room in the debris pools for the chunks. The beck's ice dam is a fixture of kind
`thaw_dam` (`hold` 4.5 s) whose cells are a barrier until `breakDam` drops it. Each of these breaks in one completed
hold; `can` is false once broken.

**The tools the parish lends** (each job's `lend`; not bought, not in the van, not saved). The ice bar
(`thaw_icebar`, `auto`): hold Use; on a frozen grate or the dam it chips every 0.45 s, cracks spreading over the
ice, until the fixture's hold completes; on a chunk lying on the ground it breaks it smaller, so it melts faster.
The snow shovel (`thaw_shovel`): one stroke scoops up to 30 cm of snow off three cells across the way you face (0.2
m³ at most), the next drops it on three cells there, packed (`pk`), so a few strokes build a wall that holds water
until it melts; snow dropped in water over 30 cm deep just melts into it. Its ghost shows the three cells, and
nothing when there is no snow to scoop.

**Burst pipes:** A leak with a `valve` and an `at` time bursts at that time and stays burst; `pipesTick` marks it
(`ran`). `goodShut()` lists stop taps shut on pipes that never burst: the school will not finish while one is shut,
and its task line names the tap. A timed leak is off until its time (core.js; before that fix, a computer quick
enough to draw a frame before the first water step played every pipe's burst at the start), and `thawInit` also
marks them so, which is harmless.

**The jobs:** (1) Chapel Lane (par 105 s): a steep lane down to a chapel. The plough's bank of snow is melting into
the lane, both gullies are frozen and the porch is lower than the forecourt. Teaches the ice bar with a guide
(`chapel.guide`, five lines, each reachable whatever order you work in). The moment: the first chunk of ice comes
free and the gully gulps (a toast warns that the chunks will jam the grate, and they do). Done also needs the kerb
gutter down the lane under 12 litres (`w.lane`), so the job ends when the last of the melt has run down to the
gully, not while it still runs. (2) Fell School (par 270 s): the pipes burst one after another (kitchen at 14 s,
Class 2 at 75 s, toilets at 130 s), each fed from one of five labelled stop taps on a board in the boiler room; the
yard drain is iced; the caretaker's snow pile melts straight into the sunken infants' garden through its gap unless
a snow wall goes across it (the garden's frozen soil soaks water away only very slowly). A snowman slumps as it
warms. The moment: the second burst, and knowing the tap from the board. Done needs no wrong tap shut and under 6
litres left round the yard drain. (3) Beck Green (par 62 s): ice jammed in the narrows has dammed the beck, which is
over the green; the culvert under the road is stuffed with branches; a hollow on the lower green has a frozen field
gully. Breaking the dam before the culvert is cleared lands the whole pond on the green: worse, but it can still be
finished. The moment: the dam lets go and the surge runs through the cleared culvert. Done needs the lower green
under 5 litres (`BASIN`). (4) The Drovers Inn (par 170 s): night on the pass, still snowing. Meltwater off the fell
runs down the road and turns in at the yard gate, the yard gullies are frozen, the cellar main bursts at 30 s (its
stop tap is by the cellar door), the barn pipe at 72 s, and a bank of snow gives way up the road at about 100 s (a
toast, a sound and a surge). The gate needs a snow wall (without one the road water keeps coming and the job never
ends; the note at the gate and the task line say so), the cellar steps well needs the pump and the generator. After
midnight it freezes again; once the yard is all but dry (`innFin`, from 118 s), the snow stops, the sky clears and
the moon comes out (`thaw_night` to `thaw_moon`), and the lit windows and the lanterns shine in the puddles in front
of the inn. The HUD line is the time of night and the temperature.

**The inn's puddles** (`PUDS`, `PR`, `puddleLights`). Three dips where the setts have sunk (1.1 m across, 8 cm
deep), filled at the start, in front of the door and its two lanterns and two lit windows. They are not part of the
job (a yard with a puddle in it is dry), except the middle cell of the first, which stays in the job so that
game.js's own mirror plane (`waterH`, worked out from job cells over 3 cm deep) sits at puddle height once the yard
is dry; that cell holds about 8 litres, under 0.2% of the night's water. game.js's water shows little reflection at
the steep angle you look down into a puddle, so `puddleLights` adds one mesh (one draw call, 168 vertices): for each
puddle, a quad for every lit window and lantern, which the vertex shader lays on that puddle's water where the
light's mirror image falls as the camera sees it, and which the fragment shader keeps to the middle of the puddle;
it fades if the puddle is bailed dry or drowned by the flood, brightens with the windows at the end, and draws
nothing in the mirror pass (the camera there is under the water). The lit windows are collected as `building()`
draws them (`X.lit`, south faces).

**Drawing:** Walls are `EWLook.kind`s (`thaw_drystone`, `thaw_chapel`, `thaw_porch`, `thaw_school`, `thaw_boiler`,
`thaw_kerb`, `thaw_cottage`, `thaw_inn`, `thaw_barn`) drawn into three extra batches (`LK`: dry stone, snow, lit
windows; one draw call each) that `thawLook` turns into meshes; the snow on the ground is drawn from the simulation
and redrawn as it melts or is shovelled; the fells round each job are `fellsAround`. Lights and skies are `EWEnvs`
`thaw_grey`, `thaw_bright`, `thaw_sleet`, `thaw_night` and `thaw_moon`. Sounds are made in code (`EWSfx`:
`thaw_chip`, `thaw_crack`, `thaw_scrape`, `thaw_thump`, `thaw_drip`, `thaw_creak`, `thaw_boom`, `thaw_surge`). The
Spanish for every line a player reads is in `BackRoomLang.add` at the end of the file; place and job names stay
English.

**For a later editor:** Job ids, the story id and the order of `JOBS` are saved progress: never rename or reorder.
Changing a job's water (snow amounts, `k`, drain rates, `at` times) changes its finish time: rerun a node bot (see
`STORIES.md`) and keep `par` at about 1.3 × the bot's time. The extra `done` rules (chapel lane under 12 L, school
yard round the drain under 6 L, beck basin under 5 L) decide when the third star can be had; loosen them and jobs
end with a visible sheet still running. `win()` in `building()` records lit south-facing windows into `X.lit` for
the inn's puddles; the colour's random draw is made in the same place as before, so every building looks as it did.
The inn's first puddle's middle cell must stay in the job (see above), or the puddles stop mirroring the windows.
`CW` is the world being built (set by `thawInit`), for walls that follow the ground; `LK` is reset by each job's
`thawLook`. `thawInit` must stay the first thing in every job's `init` (it sets up the snow tables and `CW`).

**Night Shift (`stories/night.js`, story id `night`, set in Brackwater):** a city on a wet night, and the water
board's night crew. Four jobs, in order: Arches Road (`arches`), Level Minus One (`carpark`), Canal Street Station
(`metro`) and Ferry Lane Pumping Station (`pumphouse`); the ids are saved in `ebbwork:v1` like any job, so never
rename them. Nothing new is stored.

**Rain that comes and goes:** each job has its own showers in `init` (`[start s, end s, strength]`, fading in and
out over 8 s; `RMAX` is 1.2e-5 m/s, about 43 mm an hour, on open ground through `world.rain`), and a runoff level
(`nt.run`) follows the rain about 8 s behind and feeds the job's `src` cells (downpipes off the railway, a street
running in, the top of a ramp or of the station steps). `incoming` stays true while the runoff is above 0.04 (or
water stands on the ramp or the steps, or a floor gully is fountaining), so a job cannot finish while it rains. The
HUD line (`rainLine`) says Downpour, Rain or Drizzle and when that changes ("easing in 30 s", "Dry spell · rain in 1
min").

**The sewer:** `nt.sew`, where 1 is full to the brim. The story's gullies (`gully()`) are not in `world.drains` at
first: while the sewer is over full they fountain (water added in `tick`, `F` m³/s scaled by how far over it is),
and the first time one has room it joins `world.drains` for good, so it whirls, gulps and clogs like any drain.

**Lent tools** (in `window.EWTools`, given by the job's `lend` and `lendInv`): gully bungs (`night_bung`: click
seals the gully you point at, right click pulls one out to use again) and a manhole lifter (`night_lifter`: the work
is done by the manhole fixtures, which have `tool: 'night_lifter'`, so you hold Use or click on a cover). An open
manhole is a big drain (it swallows floating rubbish) or, with the sewer over full, a big fountain.

**The jobs:** Arches Road (introduce, with the only guide in the story: rake the two kerb gullies, then lift the
manhole in the dip under the streetlight, then wait for the rain to stop; the cover comes off and the street swirls
down it; a train crosses the arches about a minute apart), Level Minus One (develop: sandbags across the top of the
ramp, a pump in the flooded bays emptying into the sump pit, a tripped breaker on a fuse box to make the socket by
the ramp live, and a second pump in the pit with its hose to the street gully; a pump whose hose ends in the pit
counts as relaying, not as pumping water back, and when the second pump first runs to the street "the hose at the
top of the ramp runs full"), Canal Street Station (twist: the sewer is over full, so the street gullies push water
up (and so would the manhole, if lifted) and the two floor gullies in the ticket hall fountain into the station; a
fuse board with four unlabelled breakers, of which the third lights the platform and starts the sump pumps; bungs
for the floor gullies, sandbags for the top of the steps; the sewer falls slowly in the rain and faster once it
eases) and Ferry Lane Pumping Station (test: a standby generator in a bay lower than the yard, which drowns if water
reaches it and will not start again until it is dry; a changeover switch; three pumps started in order from the
panel, each waiting for the wet well to fill; a trash screen that rubbish from the culvert piles up against (it
raises a barrier on the screen's cells and trips the last pump when the well runs low behind it) and that has to be
raked; the job is done when the sewer is below full (`done`), and the sky turns to dawn as the sewer falls, with
`api.mixEnv` from `night_city` to `night_dawn`). Bot times and pars: Arches Road 99 s (par 130), Level Minus One 78
s (100), Canal Street Station 107 s (140), Ferry Lane 272 s (355); ten wrong orders (manhole first, never lifting
it, pump 2 before pump 1, no sandbags, a hose laid back onto the ramp, the manhole lifted while the sewer is full,
the wrong breakers, no bungs, starting pumps before the generator, letting the generator drown) all still finish.

**Look** (browser only, all in `look`): few real lights (one point light at Arches Road's dip and one by Ferry
Lane's screen), and the rest faked: lamp heads and lit windows as unlit bright boxes (each lit window dressed in the
same batches: a curtain and the frame's bars, a shop's shelves of goods, a launderette's washing machines, an
office's desks and screens), an additive pool and a long streak on the wet ground under each lamp (laid on the water
surface five times a second), halos, light cones, rain lit inside up to eight lamps' cones (fewer drops on touch
screens), fluorescent tubes (one failing in the car park), the station's lights coming back one by one, city blocks
with lit windows beyond the map, steam from a grate, and spray, boils and rings from the gullies, pumps and culvert
through a shared budget of drops. The river at Ferry Lane is its own shader, left out of the mirror pass. Registered
for this story only, all prefixed `night_`: skies in `window.EWEnvs` (`night_city`, `night_carpark`,
`night_station_dark`, `night_station`, `night_dawn`), sounds in `window.EWSfx` (lever, clank, roar, burst, bung,
breaker, diesel, motor, train, gush, car, flick, beep, splutter, all made with Web Audio like the game's own), wall
kinds in `EWLook.kind` (`night_conc`, `night_brick`, `night_col`, `night_car`, and `night_none` for things the look
draws itself), debris kinds 7 (bottles, `CLOGW` 1.2) and 8 (bags, `CLOGW` 2.0), and tool models for the lifter and
the bungs.

**Spanish** is at the end of the file (`BackRoomLang.add`); place names stay in English. The signs on walls and
over the shops go through `opt.T` in `models.js` when a job is built, so give a new sign its Spanish there too (the chapters paint some of their own: `say` in `stories/night.js`, `opt.T` in `stories/thaw.js` and `tr` in `stories/tide.js`). **Tests:** every rule uses the world's clock and `w.rand()`, never `Math.random`, so a node bot plays the
same jobs; `EWTools.night_bung.set` and `.near` are exported for it.

**Looks:** `locker.js` draws the game's 46 looks (`shop/catalog/ebbwork.js`): 10 pumps (held, put down and out on
the depot's bench), 10 hoses, 10 sets of work gear (gloves and sleeves in your hands, and the whole outfit on a crew
mate who sits on the gear bench and looks round at you), 8 crew vans and 8 pairs of boots (seen when you look down,
and on the crew mate). It is fetched by `gameshop.js` (`data-looks`) only for someone who may see it, and hooks in
through `window.FloodLooks` (`LK`, made in `kit.js`: `arm` and `held` in `hands.js`; `pump`, `hose`, `fresh`, `van`
and `depot` in `models.js`; `tick` and `changed` in `game.js`); with nothing worn the game draws exactly what it
drew before. Nothing in `core.js` or the jobs knows about them: a pump moves as much water, reaches as far and
stands on the same spot whatever it looks like, and once it is put down, its lever, float or flywheel moves only
while the real one is pumping. The Locker opens from the title only, so a depot or a site is always drawn after a
look is put on.

**Drawing them:** everything but the crew mate goes through the game's own `EWSurf.skin`, so wet shade, the water
line and the close-up grain work on looks as on the rest; pictures on them (`pic`) are canvases drawn once each. The
boots are one smooth skin from `hands.js` (`EWHands.skin`, `limb`, `lump`), and the crew mate is `MK.human` with its
clothes printed from one 1024 × 1024 picture per outfit (`cloth`: a strip each for body, arm, leg and what goes over
them, drawn in metres), laid on by a second set of picture coordinates (`uv1`) because `MK.join` keeps none. Skirts,
aprons and the cape are cut short on the sitting one.

**Phones (December 2026):** upright, the prompt ("Hold Do: shut the tap") sits above the crosshair and the instruction box
below it, so neither can cover the other. With no tool in hand (the depot) Use does what Do does, or says to walk up to the
job board. The yard's bucket step changes to "Tip it out by the drain" once the bucket is full. On touch every card's
buttons (`.card>.row.end`) stay at the bottom of the screen while the card scrolls, the pause menu is in two columns
sideways, and the tool buttons drop their keyboard numbers. All of it hangs on `body.touch`.
