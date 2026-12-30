# How Agent 00X's world is made

Notes for whoever edits the scenery next (rebuilt from the ground up in December 2026). Each file starts with a longer
note on its own part; this page is the map of them, the rules that are easy to break, and the places gameplay leans on.

## Who does what

| File | What it makes |
|---|---|
| `js/render.js` | the renderer, the three qualities (`RP.QUALITY`), the five kinds of light (`R.ATMOS`), the sharp shadows round the player, contact shading, the final grade |
| `js/sky.js` | the photographed sky, and everything that reads it: reflections, the light in the shade, the haze, the light inside rooms and tunnels |
| `js/sunmap.js` | the shadows the town, the land, the plants and everything parked throw, on all three qualities |
| `js/shades.js` | the shadows of people, cars and launches, worked out without drawing: on land on Low, on water on all three |
| `js/lamplight.js` | the light of every lamp, chandelier and candle at the villa after sunset, on all three qualities |
| `js/scans.js` | loads the scanned surfaces (`assets/tex/`) |
| `js/maptex.js` | the town's one material: every wall, floor, sign and cloth is a line in its table (`def`) |
| `js/landmat.js` | the land's one material: ground, cliffs, beaches, paving, loose rock |
| `js/build.js` | merges boxes, quads and shapes into chunks and streams them; draws the land at three distances |
| `js/openings.js` | windows, doors and shops, all drawn by one shader, with real frames and shutters near by |
| `js/flora.js` | every plant, four levels of detail each |
| `js/grass.js` | real blades of grass on lawns and meadows near the camera, on all three qualities |
| `js/rocks.js` | scanned rock faces and boulders set into the slopes |
| `js/cars.js`, `js/craft.js` | the shapes of cars, the launch, small boats, scooters, van, coach, nets |
| `js/mapkit.js` | the builders the map is written with (`RP.Kit`): land, stairs, lamps, tables, trees, planters |
| `js/houses.js`, `js/landmarks.js`, `js/rooms.js`, `js/roads.js` | houses; cathedral, church, tower, fountains; the villa inside and out; roads, walls, terraces, tunnels, the bridge |
| `js/court.js` | the court behind the cathedral, where mission 4 ends: the walk with its crossing arches, the two fountains, the niches, the sailors' shrine, the alley; and `K.gardenWall`, the wall that holds up the villa's garden |
| `js/sea.js` | the sea, its swell (`S.height`, `S.ride`), boats' wakes (`S.wake`), the rings and froth of a splash (`S.ring`), pools, the net of light on the bottom |
| `js/maps/amalfi.js` | the map itself: heights, roads, pads, and what stands where |
| `js/cine.js`, `js/story.js` | the films before and after a mission: the player of them and their scripts |
| `js/far.js` | the coast past either end, the islets and the mountains behind: seen, never reached |
| `js/fx.js` | smoke, dust, fire and explosions, lit by the sun and the sky like everything else; bullet marks; the dark patch under a car |
| `js/marks.js` | tyre marks on the road (and dents in cars) |
| `js/searchlight.js` | the helicopter's light at dusk: a moving light in every lit material, its beam and its glare |

## Rules that are easy to break

**The town is laid out by one stream of random numbers.** While a map builds, `Math.random` is that seeded stream, and
three.js draws four numbers from it for every geometry, mesh and material made. One number more or less and every house
and plant after it moves. So:

- make shapes inside `K.quiet(fn)`;
- when a builder is rewritten, wrap it in `K.keepDraws(n, fn, seed)`: `fn` runs on a stream of its own and exactly the `n`
  numbers the old code drew are used up. `K.skip(n)` just uses up `n`;
- a house's own numbers depend on the ground under it, so levelling ground moves the town too. Pads and roads added
  after the town was laid out carry `late: true`, and `K.laidOut(bounds, pads, roads)` remembers the ground as it was there
  (`K.was(x, z)`, `K.asWas(x, z, fn)`);
- rocks and wild plants are dealt out by the ground as well. To shape one place anew without moving a single one elsewhere, as was done for the
  court behind the cathedral: mark its pads `anew: true` and list its outline (`COURT` in the map). `K.before` rebuilds the ground there as it was, the
  main passes of rocks and plants run over that and put nothing into the outline (`F.keepOff`, `anew` in `Rk.clothe`), and then the place gets its
  own builder and passes of its own. A house whose ground moved is named in `K.raiseHouses([[x, z, numbers it drew before], …])`, or the creepers on
  every house after it move. Where nothing is built, the ground can simply be cut once the houses and walls stand, as for the spur below the
  villa's garden (`SPUR`, `FOOT` and `lowered` in the map): only take away, never fill up, and give the place its own passes in the same way.

**Colours.** `K.C('#hex')` hands back a shared colour: `clone()` it before changing it. Vertex colours in `build.js` stop at 1; a
surface that must be brighter needs a `def` with a higher `mean`. Planks: `wood` has its boards standing upright on a wall, `board` (and `timber`, darker) lying down,
  for slats, rails and beams; the wrong one shows a joint every few centimetres. `water` is for basins only: it ripples and mirrors walls, not the low sky. The table in `maptex.js` has a fixed number of slots
(`IDS`); `def` throws when it is full or a name comes twice.

**Low draws the same town more cheaply.** All of one kind of scenery (walls, small things, cloth, the shade under things, land) is one mesh for the
whole map there, and `pickLow` in `build.js` draws only the 32 m pieces of it that are in the picture. `B.lite` tells the makers of small
things to use plainer shapes. They may change shapes only: a builder must use up the same random numbers at every quality, and boxes that
stop people stay as they are, or the town would differ from one quality to the next. `tests/draw-check.js whole` checks that nothing goes missing.

**What hides the most is drawn first,** so that what it hides is never coloured in: the depth of the ground within 48 m (no colour, `depthOnly` in
`build.js`), the walls, nearest first, scanned rocks (the kind with the nearest one first), then everything else, and the sky in what is left
(`renderOrder` -4, -3, -2 to -1, 0, 0.5). It takes about 45% off the time of a picture in the test browser, on every quality, and changes nothing in it.
A cut-out or half see-through surface can't go first: it has to know what is behind it. Something solid and new that hides a lot belongs in class `shell`.

**Collision is separate from what is drawn.** `B.box(…, { collide })`, `W.addBox` and the heightfield are all that people, cars and
bullets touch. `ramp` slopes a box's top, `deck: true` lets the path grid walk on it, `cover: true` offers it as cover
(a hiding place every 1.3 m along each side somebody can stand at). A floor laid over a hollow, such as a porch or a terrace on a slope, needs
`deck: true`: the grid takes the land for the floor wherever the floor is more than 0.45 m above it, and closes the place to guards. The top of
a hedge (`kind: 'hedge'`) is never a floor. Plants never
collide; trunks, pots and big boulders have boxes of their own. `K.steps` are laid on the land and walked on as land; where such a flight stands
clear of it, `K.holdSteps` (run at the end) gives it a sloping box to walk on.

**The path grid** has a cell to the metre. A way goes from cell to cell only where the real mover gets across (`edgeOk`), slantwise only
round an open corner or where the slant itself has been walked (`slantOk`), and straightened only along such cells (`walkLine`); a walker makes for
the next point of his way once that is open from where he stands (`W.passed`). It keeps off the brink of a drop where there is room beside
it (`rim`) and off parked cars (`markCars`). Two things still trip people, so build without them: a gap of more than a few centimetres between a flight and
its landing (`W.tread` spans a small one), and a hollow beside a flight that one can step into but not out of.

## The land

`K.makeLand` turns the map's height formula into a grid of heights 2 m apart, then lays **pads** (`{x0, z0, x1, z1, y, blend}` or a
disc; `cut: true` only ever lowers; `post: metres` is laid again after the roads) and **roads** over it. The mesh splits each square along
its flatter diagonal, so the drawn ground can stand a little above `W.terrainH`; `K.drawnY(x, z)` is its height as drawn, and
`K.sinkLand` / `L.bed` lower it under floors and streets. `landColour` in the map says what the ground is at a point: tint, plants,
dry-stone, lawn, beach (in the towns a step in the ground is a dry-stone wall, but a drop of more than about six metres in four is the hill's own rock); `K.pave(…)` lays setts, flagstones or asphalt by distance to a shape's edge.

Beyond the map (`far.js`) the coast carries on from the same formulas: 384 m on every landward side as real ground with rock
and trees (4 m apart either end, 8 m behind; twice that on Low), then a coarse ring out to the mountains.

Steep open slopes are clothed with scanned rock (`Rk.clothe`): big overlapping slabs on walls, smaller pieces between,
boulders where a cliff meets ground or sea. Nothing may reach over a road, a building or ground people walk on, and a rock that would
come up through a road is let down until it doesn't. Every quality has the same rocks in the same places, so the boxes that stop people
are the same too (only the coast beyond the map has fewer on Low). Low reads no relief pictures: `lRise` in `landmat.js` makes the rock's
relief from how light its colour picture is.

## Roads and walls

Roads are data in the map (`ROADS`; only the first two are asphalt). `K.roads` draws ribbons, kerbs, steps where a street is steep, stairs
where it is steeper, and the sea-side parapet. Road walls are only noted while roads are laid (`K.RUNS`) and drawn together at the end
(`K.raiseWalls`), mitred at corners, with coping, weep holes and climbers. The ground under a road has points 2 m apart, so a
street, a stair or a quay cut in beside it drags its edge down. Name such places in the road's `hold: [[x, z, radius], …]`: there it keeps
its own level, `K.holdRoads` builds what carries it (a floor to walk and drive on, an edge, a wall and a parapet on an open side), and
`K.clearRoads` lowers the drawn land wherever it would show through a strip. Where a street or stair lane meets a road, end it at the road's
edge and at its height, never at its middle; `rows` keeps the line its houses stand along and `was` the heights they were laid out by. `K.bridge`, `K.tunnel`, `K.roadside` (signs, posts, kilometre stones)
and `K.terraces` (the lemon farm's dry-stone walls, following the hill's own contours) are called from the map.

Stairs: `K.sinkLand` lowers the land under a flight, and the points beside it go down too. Once everything stands, and before the wild scrub is
sown, `K.verges` closes the slots that leaves between the steps and the houses with a sloping pavement, and `K.landings` lays a slab
behind a top step that would end in a dip and a tread on the outside of a bend; `K.apron` is the same along a round square. They work from what stands there, so
a new flight gets them by itself. New floors of any kind belong at that point too: laid earlier, they change the ground the plants are placed by.

A house dug into the hill can have a street on both sides: `back: true` gives its other front shops and a door too, at the level of the
ground there (the three tall houses over the coast road's start).

## Plants

`F.plant(kind, x, y, z, yaw, scale, squash, tint)`, `F.patch(…)` for climbers and hedges. A crown is a few hundred cards of photographed
leaves, lit as part of the whole crown and darker the deeper they sit. `K.tree` adds the trunk's collision box. Wild plants are first only
noted and then placed by `K.plantWild`: one that would stand in paving becomes a tree in a kerbed bed, a pot against a wall, or
nothing. Ivy and bougainvillea are noted by `K.climbers` and grown at the very end, cut back round every window and door.

Grass needs no placing: `RP.Grass.build` runs last and puts blades wherever the land's own pictures say lawn or meadow, in the same colours, so where
the blades stop the ground carries on. A floor keeps them off if it is a box, a ramp, a ribbon or `K.pave`; anything drawn on
the ground by other means will have blades coming through it. People press them down (`feet`). How many, how far and how wide: `SIZE`.

## Light

Afternoon, `market`, `late`, `golden` and `dusk` (the villa, the only mission with `night: true`) are entries of `R.ATMOS`. `late` borrows the golden
sky and stands the sun higher, so the square isn't all in shade; `market` (mission 4) is the afternoon with the sun in the west, because with the usual
one in the south-east the church keeps most of the court behind it in shade. The shade is lit by the sky's own picture. Inside rooms and tunnels (`K.room` notes
them) that light is cut down, the shadows lose the sky's blue, and lamps take over. Haze takes the sky's colour in the direction looked along, from
sixteen colours round the compass at two heights that `tools/sky/pack.py` prints.
`after` in an entry is light added low in the sky across from the sun (`uAfter` and `ringOf` in `sky.js`: the dome, the haze, the sea and the
reflection map all have it). Dusk uses it: its picture is nearly black there, and that is the whole eastern sea in missions 1 and 5.

**The sun's shadows** come from three places:

- What stands still (`js/sunmap.js`; all three qualities). Neither the sun nor the town moves, so these shadows are drawn once and kept: two sheets,
  a fine one for about 100 m round the player and a coarse one out to 400 m or more, that say how high the highest thing on each ray of the sun
  stands. As the player goes along, one small square a picture is drawn at the edge; a mission's start, a jump or another time of day draws them all
  at once. Walls, roofs and furniture (the classes 'shell' and 'detail'), tunnels, land, rocks and plants are in it by themselves (`B.casters`,
  `F.casters`), and so are parked cars and boats (`C.casters`; the swell rocks a boat too little to show). Nothing that moves is, so something that is
  there in one step of a mission and gone in the next must not be built into the map.
- A sharp map round the player (Medium and High, 34 m each way), drawn for every picture, with people and cars in it as well. It goes over into the
  kept one across its last fifth.
- Whoever and whatever moves, where nothing draws them into a map (`js/shades.js`): on Low, and on water on all three. A person is a dozen rods from joint
  to joint, a car up to three boxes, and every pixel near them asks whether one stands between it and the sun. The nearest eight within 32 m whose
  shadow can be in the picture have one. It costs no draw calls, but time for every pixel, so a material that is on screen in many layers
  can leave it out (`#define NO_BODIES`). Everybody also has a faint soft patch under them.

**Low has Medium's colours.** It has no final pass, but the exposure, the curve and the tints of that pass run inside every material instead
(`R.gradeU` and `lowToneMapping` in `render.js`; a material of one's own takes them as `uGrade`). What it lacks is contact shading, which on Medium and
High darkens corners and the ground under things (how far it looks round shrinks close to the camera, and its strength is worked out for what
it looked at: `buildAO`), and bloom. Where that made a place far too bright, its corners are painted darker for Low (`B.lite` in
`K.steps` and `K.greatStair`; lawns in `landmat.js` and `grass.js`). Compare the two when you build something with deep corners.

The sun is switched off inside rooms and tunnels, but for the first steps behind a door (`roomSun` in `sky.js`; Low only, the others have the sharp map).

**Lamps after sunset** (`js/lamplight.js`; only `night: true` missions, only inside `RP.map.lit`). Each lamp is lit at every pixel from where it
hangs; what stands in its way, and the light that comes back off walls and ceilings, is worked out once, behind the loading screen, on a grid of
half a metre. It costs no draw calls and no shadow maps, and Low gets the same light. To add a lamp, call `K.light(x, y, z, kind, how strong)` in
its builder (`LP.KINDS` lists the kinds). What to know:

- Walls keep their lamplight in because they run along the grid's own lines (whole and half metres); a wall that crosses a cell leaks into it.
- At most 36 lamps get a light of their own, and four at any one place; the rest (the candles on the party's tables) only add to the soft light.
- The sharp map is drawn from the faces turned away from the sun, so a hollow building needs faces inside its walls (`core` in `maps/amalfi.js`), or the
  low sun shines in along the ceiling and down the corners. A wall's hidden ends are left out (`noEnds` in `B.box`): seen exactly edge-on they
  showed through the plaster in front of them as a thin line. Two linings that meet at an outside corner need something over the joint.
- `tests/dusk-check.js lamps` checks that the rooms are lit, that the garden is dark and that nothing shines through a wall.

## Places gameplay leans on

- **Villa Calcara:** the house stands at x -182..-158, z 18..36, floor 24, storeys 3.6 m; the roof terrace's slab is at 31.5 (the
  marksman). The garden falls to about 20 m; its north wall is 2.2 m high over the lemon terrace and can be climbed, with the service gate
  at x -172.6..-169.4. East of the stairs, where the garden stands 7 m above the lower lemon terrace, `K.gardenWall` holds it up (face at z 1.85,
  x -162..-143; a planted strip on top at 24 m, from which one can climb into the garden or jump down), and beyond it a rock spur
  runs up to the cliff. The first step counts you in above 19.5 m. The front gate stands in the east wall at x -138; behind it `K.forecourt`
  lays the cobbled yard with the pine in its bed and the booth.
- **Cathedral square:** the great stair's side walls and end piers are cover with sloping tops. The porch floor starts at the top step
  (x 26.5): anything higher than 0.42 m there stops people. A wall and balustrades close its north edge and the end of its south one
  (one could step off there and walk down under the slab). The square's cover (boxes, flower troughs, planters, urns on the stair)
  stands where the three fights were measured; move a piece and measure again.
- **The court behind the cathedral** (`js/court.js`; x 33..66, z -46..-6, floor 13) is mission 4's last scene, and an open one on purpose: nothing in it
  is tall enough to hide behind. Keep z -45..-37 free from x 33 to 66 (the courier, the couple out walking and the player go along it), and east of x 59 anything that isn't tight against
  a wall: the player listens at (61.4, -32.2), the two meet at (64.4, -20.6), and the woman leaves down the alley and west along z -7.6. The shrine
  hangs right in front of where the courier stands, at z -21.6. The walk begins as far east as x 46 for a reason: from the top of the lane (x 22..32, z -55..-47) the player
  has to see him all the way along it, so nothing in the corner before it (x 39..46, z -51..-45) may stand higher than 1.4 m, but for what is tight against the walls. A niche that holds something is built from real faces (`niche`): the blind arches
  of `RP.Open` are a picture of depth on a flat wall. A cached shape (`K.mason.lathe`) is kept by its name and its profile.
- **The harbour and the far pier:** the launch lies at (30.2, 52) and (1361.9, 40), beside a gap in the railing; `V.near` boards a boat
  from up to 2.6 m above it.
- **Second town:** the last leg of the chase goes on foot from the square (1458, -56) down the stair lane whose head is at (1452.4, -49.8),
  across the church square and the beach to the far pier: the stone troughs, the boats hauled out and the freight there are its cover.
- **The driving line** (`RP.map.driveLine`) is the coast road's own points: traffic, the pursuit and jobs follow it. The chase's road
  blocks stand at about (599, 21) and (1316, -80), 587 m and 1380 m along it, and its helicopter waits beyond the tunnels.

## What it costs

Measured in this repo's test browser (software drawing, so only counts are meaningful), busiest views found:

| | Low | Medium | High |
|---|---|---|---|
| draw calls | 140 | 310 | 370 |
| triangles | 307,000 | 2.0 million | 3.0 million |
| scenery downloaded | 1.6 MB | 5.0 MB | 11.5 MB |

The first start of the villa also works out its lamplight, once a page: about 0.7 s in that browser.

Low has a budget, about 115 draw calls and 285,000 triangles for most views, and `tests/draw-check.js` holds it to that. Run it after adding
anything to the map. The squares of the sun's shadows come on top: at most one a picture, 27 calls and 60,000 triangles at the worst on Low along
the coast road (34 and 156,000 on Medium), and most pictures need none. `tests/sun-check.js` holds them to that, and checks that whatever something
solid stands in front of is in the shade, and that people's and cars' shadows on Low have the shape their own triangles would throw.

## Making the assets again

Each tool says how to run it at the top of its file, and none is ever run by the game: `tools/tex/` (scanned surfaces),
`tools/flora/` (leaf pictures), `tools/rocks/` (rocks), `tools/sky/` (skies), `tools/chars/` and `tools/anims/` (people and their movement). After
replacing files in `assets/`, raise the `VERSION` in the script that loads them, and credit anything new in `CREDITS.md`.
