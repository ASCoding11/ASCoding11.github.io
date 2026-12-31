# Battle Royale

`e63334287a3deaa3/drop-zone/` · [All notes](../../README.md)

Battle Royale (formerly Driftfall; Back Room; the folder is `drop-zone`), a third-person battle royale for up to 30
players on Gullrock Isle (Three.js; Firebase Realtime Database rooms under `rooms/dz-…`, same project and rules as
Rumble Karts; invite links go through the home page as `#dz-<code>`; Quick match uses the public rooms `dz-pub-1` to
`dz-pub-4`, the fullest one still boarding first; online matches are people only, at least 2). It runs on the site's
own three.js r187 (`/lib/three/r187/three.min.js` with its r128 layer, see `lib/three/README.md`; `../autores.js`
still loads right after it) instead of r128 from cdnjs, and looks and plays as before: every edit the page and
`locker-extra.js` make to a built-in shader goes through `shRep` / `shEd` (near the renderer), which names the place
in the console if r187 hasn't got the text it searches for, and the few r187 differences that showed are handled
where they arise (comments there say r187). Everyone rides the Drifter (a big blue cargo plane, see The Drifter
below) across the island, jumps when they like on a line that changes every match, jumps when they like (Space, or
Jump on a phone; anyone still aboard drops automatically as it leaves the island), falls, opens a steerable glider
(Space again, or automatically about 44 m up) and lands anywhere, on roofs and hillsides too. Then it's loot, build
and fight until one is left.

**Leaving the app on a phone (December 2026):** in solo play, going out of the app opens the pause menu, so a call never costs
a game. Online play never pauses.

**The mouse (computers):** `requestLock` asks the browser for it once at a time. Play again used to ask twice in one go, the
browser dropped the mouse for a moment in between, and the new match opened on the pause screen. Whenever you are in a match
without the mouse (the browser said no), the HUD chip says Click to play, solo and online. Escape still pauses.

**One countdown, and nothing over the hotbar (December 2026):** before the Drifter sets off, the red-light line in the middle
is the only countdown; the line under the map says just Boarding (it used to count down too, so a 3 and a 9 stood
on screen together). The replay panel of `../replay.js` sits bottom right, on the hotbar: `shutReplay` presses its
close button as a match starts (`showHud`), and, through a `MutationObserver`, when it only turns up once a match is
on. The results and the lobby keep it, and the clip is still saved to My replays. It finds the panel by its
`role=dialog` and its `aria-label` in both languages, so change those here if `replay.js` changes them.

**Storm chip:** the line under the minimap is as wide as the map, and wider only when its words need it (the web font has not
loaded and a wider one stands in); it then grows leftward, so it never runs off the right edge of the screen.

**Island:** 240 × 240 m, with real terrain since map version 5 (hills, a ridge, cliffs, a reservoir and a shore: see
Land) (it was 320 m until map version 2: the seven places were moved closer together as whole blocks on the 4 m
grid, the buildings themselves are unchanged), about 40 s' run across and 57 s corner to corner at 6 m/s, built by
`buildWorld()` from a few tools; each place is built inside `grp(dx, dz, dy, …)` with its shift from the old layout
and the height of its pad in `OFS`, so the place code still reads in the old coordinates: `house()` (walls with
doors and windows, a floor per 4 m level and a flat roof, both sitting between the walls rather than under them,
zigzag ramp stairs from `zigzag()` that need a free cell at each end, a parapet, and a trim band round the outside
between levels; how each is drawn is in Buildings below), `wallRun`, `slab`, `staticRamp`, props (`crate`, `bale`,
`car`, `fence`, `pine`, `oak`, `rock`, `bush`). Seven places: Haybale Farm (barn with a loft and roof stairs,
farmhouse, silo), Signal Point (a 20 m lattice tower with zigzag ramps), Pinecone Plaza (a two-level mall round an
atrium, shops along the north side, car park), Spillway Dam (a 12 m dam wall with stair towers at both ends, a pump
house), Moonbeam Motel (two wings of rooms, a balcony reached by a ramp, an empty pool), Starfall Crater (a ring of
boulders round a fallen star, two sheds) and Timber Camp (log cabins and a sawmill shed), plus sheds along the
tracks. Every floor and roof is at a multiple of 4 m on the same 4 m grid as builds (each place's pad is too). All
static geometry is merged into 16 chunk meshes with vertex colours (one material; on the plain look no textures
except the builds', the ground's and the buildings' own (see Buildings), which are mipmapped and anisotropic, and no
shadow maps), the ground is one mesh over the height grid, chests, floor loot, each build kind, tracers and
particles are one instanced mesh each, so a view with 30 players in the match measured 16–55 draw calls; each player
is one mesh (the merged body, plus the glider when it's out), and everyone's legs are one instanced mesh and the
held items one instanced mesh per kind (`legIM`, `gunIM`, filled by `syncLimbs()` just before each render from the
models' leg and item `Object3D`s, which only carry the pose), so 30 players close together cost about 36 draw calls
instead of about 120 (legs and items are hidden past 70 m). Solid boxes sit in a spatial hash of 8 m cells (`hash`,
`rhash` for ramps), which movement, `groundAt` and the ray walk (`raycast`, cell by cell) use instead of the whole
list.

**Rock hitboxes (December 2026):** a rock (`rock()`, and the arenas' rocks in `arenaProps`) is no longer one square
box round the rotated stone, which stood out past its foot (an invisible wall under the overhang) and fell short of
its sides; `hullBoxes()` cuts the rock's own shape into slabs about 0.8 m high (more than a step, less than a jump,
so a face that leans back can be climbed and a steep one can't be walked up), each split into strips about 1.2 m
wide that follow the rock's outline, with strips that line up merged into one taller box (about 1,100 more boxes on
the island, most of them in Starfall Crater; movement there costs about 0.1 ms more a frame with 30 bodies). A
rock's turn now comes from where it stands instead of `Math.random()`, so every browser has the same rock and the
same solid. Its slabs carry `rk` and the bots' grid (`buildNav`) closes cells by its old single box, kept in
`navBlk`, so bots path round rocks as before. Tree trunks' boxes are now as wide as the trunk (0.32 and 0.38 × size,
from 0.42 and 0.48). The crater's star keeps its flat-topped box, which is a loot spot.

**Look:** characters are built from `ROUND_BOX` (a box with rounded edges and smooth shading, added with `bagRBox`),
still one merged body per player with instanced legs; hitboxes were unchanged by that (they shrank with the
characters later, see Character size).

**Shapes (December 2026):** every shape that isn't a plain box comes from `shapes.js` (`window.DZShapes`, `SHP` in
the page; its header lists them): the heads, ears, noses, eyes, hair, hands, legs and boots of the people, the cut
of belts, skirts, hats, helmets and beards, and the island's firs, broadleaf trees, bushes, boulders, cars, tractor,
bales, logs, crystals and the glider's wing. Outfits are still written as lists of boxes: `bagPiece` looks at each
box's size and place (`pieceKind`) and draws it as the right shape, and a thin piece (a badge, a stripe, a pocket)
is laid on the surface behind it (`HOSTS`, `hostAdd`, `hostAt`, `lieOn`), so it follows a round chest instead of
floating over it. A bare human head gets ears, a nose and eyes by itself (`endFace`), hidden under glasses and
helmets. An island shape can carry a shade for every corner (`userData.k`: dark under a branch, moss on top of a
stone), and `sideOf` gives each of its triangles one side for its surface pattern, so the pattern isn't smeared
across a curve.

**What is solid is measured from the old shapes, not these:** a tree, rock or log is still sized for breaking and
support by the cone, ball or stone it used to be (`ghost`), and rocks still take their boxes from
`hullBoxes(DODE, …)`, so all 2,198 solid boxes, the pieces, the chests and the three arenas are exactly what they
were and `MAPV` was not raised; keep it that way when changing a shape. In the arenas each tree still takes two
random turns, because everything placed after it depends on them. Drawn figures were measured against the old ones
for all 112 outfits: the body is as wide and as deep as before, and the head is now 42 cm wide where it was 34 (its
hit area is, and was, 45). There are plainer versions of every shape for phones and Fast (`PLAIN`), and also from
the next visit on a computer that Automatic has had to turn all the way down (`driftfall:light`; changing the
Graphics setting clears it). Cost: draw calls are unchanged; the whole island is about 430 thousand triangles on a
computer (was 196) and 230 on a phone (was 170), and a figure about 9,700 with its legs (was 3,300), or about 3,400
plain. The Graphics setting (`driftfall:gfx`, Pretty or Fast) and `fxWatch()` pick one of three levels, applied by
`lookSync()` from `drawScene()`: 0 is the plain look above (always on touch screens and on Fast); 1 adds a surface
grain to the one shared material (`MAT.onBeforeCompile` lays a drawn noise texture over every face from three sides
using each mesh's own coordinates, compiled in only while `MAT.defines.FINE` is set), real shadows from the sun (one
2048 px map covering 92 m around the camera, moved in whole-texel steps by `followSun()`; everything using `MAT` and
the builds cast and receive, flagged by `shadowFlags()`), a sky dome with a soft sun (hidden inside the storm, where
the flat purple sky takes over) and a sea that catches the light; 2 adds a light colour grade (`grade`: the finished
frame is copied to a texture and redrawn with darker corners; there is no bloom, because in daylight most pale
surfaces are already at full brightness).

**Look after the move to r187 (November 2026):** *Both looks:* the sky is a dome whose colours come from
`skySample()` (haze at the horizon equal to the fog colour, deeper blue overhead, a warm halo round the sun, soft
clouds from `detailTex`); the plain look draws it baked once at load into the corners of a dome (`skyLoGeo()`, 160 ×
43 corners, no texture, still clouds) in the place of the old low-poly cloud mesh (`cloudMesh`, same draw call), and
Pretty works it out per pixel (`skyDome`, drifting clouds), so there is one kind of cloud on each look. The open sea
pales toward the haze colour with distance from the island, baked into its corner colours (`waterGeo`). The haze
opens up as the camera climbs (`lookSync`, fog numbers only), so the island reads clearly from the drop. Cliff rock
is warm layered stone, dirt has broad trodden and dusty patches and grass warm and cool patches (sums in the ground
shader, no extra texture reads); the pebbles in the detail texture are fewer and fainter (they read as polka dots on
dirt). *Pretty only:* a little more colour and contrast from three's custom tone mapping (`CustomToneMapping`,
replaced in `THREE.ShaderChunk.tonemapping_pars_fragment` at load, switched on by `lookSync()`, gentler in dark
tones so players in shade stay visible): it is the colour half of the old level-2 grade, which now only darkens the
corners; drawings into render targets (icons, the Locker's pictures) never get it, so items look as they did. The
sea (`fineSea()`) ripples from a 256 px smooth-noise slope texture read at two sizes and angles (no tiling),
reflects the sky by view angle and has a sun glint (powers by squaring, not `pow()`, which is slow in software
drawing). Haze starts at 72 m instead of 110; the light is `LIGHT1` (a touch more sun, a touch less fill; the plain
look keeps `LIGHT0`); indoors keeps its old brightness with darker upper walls and ceilings. Effects, from their own
random numbers (`fxR`, never `Math.random`): a soft glowing line where the storm wall meets the ground (`lStormU` in
the ground shader), upright beams over Rare, Epic and Legendary floor weapons and a short column in a player's
colour where they are knocked out (`beamIM`, one instanced mesh, a draw call only while one is in view; `drawBeams`,
`koColumn`), a few clods kicked out when a piece is built or edited (`buildDust`, the shared bit pool), and a quick
flat ring of fine sparks on top of the usual pop when a shot lands on a player (`hitSpark`, called from `hitPop`;
shield blue, the player's colour or gold on a headshot). All of these take their random numbers from `fxR`, never
`Math.random`. *Cost,* measured side by side: the plain look has the same draw calls, the same programs and textures
and the same texture reads per pixel, about 11,000 more triangles (the baked sky dome replaces the cloud mesh);
Pretty has one draw call fewer (no cloud mesh) plus one while beams are in view, one more program (the beams), one
texture fewer and about 0.3 MB more texture memory. Which look a computer gets is unchanged: Pretty unless Graphics
is Fast or the screen is touch-first, so a Chromebook with a trackpad starts on Pretty and drops to the plain look
only if its frames stay slow. Nothing played, sent or saved changed. Because it is a shooter the frame rate comes
first: it starts at level 1, steps up to 2 only after about 6 s of frames under 12.5 ms, and steps down after 2 s
over 18 ms once `autores.js` has lowered the resolution to 0.8 or less; a level it had to leave is not tried again
that visit (`fxMax`). Level 1 roughly doubles the draw calls near buildings (the shadow pass draws the chunks around
you again). Nothing about the look is sent to other players.

**Flicker fixes (map version 2):** no two faces share a plane any more (floors and roofs used to share the walls'
outer faces, partitions reached into the floor above, posts shared faces with slabs and railings, and the trim band
was a solid slab over each upper floor that also hid the mall's atrium and the stair holes); the camera's near plane
follows the view (0.08 m pulled in against a wall, 0.15 m on foot, 0.5 m in the air, 1 m on the Drifter) and the far
plane is 800 m, so distant faces a few centimetres apart don't fight; the farm's stripes were 4 m wide to match the
ground's 2 m vertex grid (they are 1 m furrows now that the ground is a picture, see Ground). Keep new boxes off
each other's faces (stop a box 1–2 cm short, or let it pass through the other) rather than flush with them.

**Movement, building and shooting** started as a copy of Backrooms 1v1–4v4 (the same jump, step and
`moveEntity`/`pushOut`; the speed, the collision box and the ramp rules have since changed, see Collision, Character
size and Pace), the same wall/floor/ramp binds (Q/Z, F/X, C/E) and pieces on the 4 m grid (up to 8 levels above the
land under them; see Land for how they meet a slope), the same over-the-shoulder aim from the camera with rays from
the muzzle, headshots and damage numbers. Builds cost 10 scrap (you start with 30); the Crowbar (V or 5, or an empty
slot) gathers scrap from trees (14 a hit), rocks and walls (6–10), and loot has scrap bundles.

**Destruction:** builds and most of the map break. Each weapon has its own structure damage `sd` per bullet (Pistol
24, Heavy Pistol 55, SMG 12, Drum SMG 15, Pump Shotgun 13 and Auto Shotgun 9 a pellet with their close-range
falloff, AR 22, Heavy AR 40, Bolt Sniper 150, Scout Sniper 80; the Crowbar 50), scaled by rarity and distance like
player damage. Builds have 150 (walls) or 140 health and darken in three stages. On the map, `buildWorld()` makes
breakable *pieces* with `brk(health, scrap, fn)` (everything `fn` adds is one piece): each 4 m cell of a house wall
per level (with its trim band and, on top, its parapet; 240), each 4 × 4 m cell of a floor or roof (200), partitions
(150 a cell), trees (170), rocks (80 + 60 per metre of size), cars (260), the farm truck, crates, bales, fence
sections, railings (in up to 4 m lengths), the motel's balcony, posts and sign, the sawmill's posts and roof and the
log pile. The ground, the dam's wall, ribs and stair towers, the tower's posts and floors, the silo, the star,
stairs and ground-level decorations never break, so the map stays playable. A piece is a range of vertices in the
chunk meshes plus its boxes; breaking it squashes the vertices to a point (one small buffer update a frame,
`mpFlush`, no extra draw calls) and takes its boxes out of the hash, so players, shots, builds and bots go through;
the pieces left standing round a broken wall, floor or railing keep a ragged edge (see Buildings). Damage darkens a
piece in three stages the same way. Boxes of pieces in a line (a wall's cells, a floor's row) are merged into one
solid per unbroken stretch (`runs()`), so movement and rays check about as many boxes as before. `mpLink()` records
which pieces touch and which touch the ground or something unbreakable; when a piece breaks, anything that has lost
every path to the ground breaks too (a roof whose walls are gone), and chests and loot on it drop (`mpBreak`). The
breaker gets twice the piece's crowbar scrap. Pieces are numbered in build order (1,185 of them), the same in every
browser; a new match restores them (`resetMap`).

**What a broken map piece flies apart into (December 2026):** `debris(P)`, by the piece's material (`P.bk` when set,
else `P.mt`): wood and crates into boards and splinters, stone into uneven lumps (`chunkIM`, the one other instanced
mesh), metal into thin plates and dark rods, hay into straws; a tree also sheds leaf flakes (`P.leaf`). `bk` is for
pieces built with no material that would otherwise count as stone (the tractor, the log pile, the timber posts); it
changes only how they look breaking, not health or sound. Pieces share the `BIT_CAP` pool; Fast graphics and phones
get about half.
A crate is small and was hard to see breaking from a few metres off, so it throws more and bigger boards, a little
higher and for longer, in a puff of pale sawdust (small cubes from the same pool that drift up; none with reduced motion).
Boards, lumps and a broken build's planks come to rest on whatever is under each one where it has got to (`bitRest`:
`groundAt` from just above where it was a frame ago, so the land, a floor or a ramp), flat ones tipped to the slope.
One height for the whole break used to leave them hanging in the air downhill and buried uphill.

**Hits and broken builds you can see (December 2026):** what the pickaxe hits (yours, a bot's or another player's)
shakes for `JOLT_T` (0.32 s) along the swing: `jolt(piece, direction)` and `joltTick`, run from `piecesTick`. A map
piece's own vertices move (more at the top) and go back to the built ones (`B.p0`); a build's instance is nudged
(`jx`, `jz`). Solids never move, so shots, movement and messages are as before; with reduced motion nothing shakes.
A build that breaks comes apart into its own boards (`planks()`: 12, or 4 on Fast graphics and phones), which drop,
land flat on the ground and shrink away. They are bits from the shared pool (`bitMesh`, `BIT_CAP`) with a box shape;
with reduced motion they drop without spinning.

**Loot** is decided by the match seed, so nobody has to send it: about 82% of the 40 chest spots have a chest each
match (`spawnLoot`), and each floor spot has a 72% chance of an item (`FLOOR_R` odds); a chest gives a weapon
(`CHEST_R` odds, better than the floor's) with its ammo, often a heal and sometimes scrap (`chestLoot`). Weapons
(`WEAP`): ten, two in each of five families (`fam`: pistols, SMGs, shotguns, rifles, snipers), each with its own
model, colour, sound, damage, fire rate, spread, range and falloff, magazine and reload, and ammo type (light,
rifle, shells, heavy); see Weapons below; rarity (Common to Legendary, grey/green/blue/purple/gold) adds 7% damage a
step and trims the reload. Heals (`HEALS`): Bandage +25 health (2.5 s), Medkit to full (6 s), Shield Fizz +25 shield
(2 s), Shield Jug +50 shield (4.5 s); shield caps at 100 and you walk slowly while using one. Four slots (1–4, the
mouse wheel, or tapping the slots); ammo, scrap, heals and weapons are picked up by walking over them when there's
room, and G (or the touch Open/Take/Swap button) opens chests and swaps the item in your hand for one on the floor
(with nothing in reach it edits the build you are aiming at, see Building and editing). Knocked-out players drop
everything. Those things are on the ground, and can be picked up, at once; while the body is still there they are only
drawn small and low (`dropsUnder`), so it can be seen falling, and they grow to full size as it puffs away.

**Reaching** (drawing only): opening a chest or taking something with G, or walking over a gun or a heal, shows the
free hand going to it (`reach`, `reachArm`): for `REACH_END` seconds the figure leans, tips its head down and turns it toward the thing (the head bone turns about its middle), and the gun drops
out of the way; over a chest the hand then lifts the lid, otherwise it brings the thing in to the chest. The chest opens and
the item is taken at once, as before. Ammo and scrap walked over show nothing. Others' reaches come from the `o` and `u`
events already sent. Shooting, swinging, reloading or healing cuts it off; reduced motion has none. The head is kept
where a shot counts it. So the figure can't crouch: for something low the shoulder slides down (`REACH_DROP`) and the
upper arm draws out (`REACH_LONG`, `armIK`'s last argument) until the hand is about at the ground, and `posePut` puts
both back every frame. Something farther off than the arm is long gets the hand down toward it, short of it.
For a thing on the floor (not a chest) the right foot also steps out toward it and the left goes back (`PL_STEP`, in
`plantFeet`; only standing still), and for one a stride or more off the chest turns the reaching shoulder forward. Down a
slope or a ramp, where the thing is below your feet (`u.rdn`, 0 to 1 by how far below), the foot steps down the slope too,
the knees give (`kneeDip`, `REACH_SINK`; the head comes down with them by about 14 cm at most, still inside what a shot
counts as your head) and the shoulder and arm draw further (`REACH_MORE`). Up a slope nothing steps. Looks only: you
don't move, so for a far item, or one well down the slope, the hand stops short and the thing makes up the rest: `reach` keeps
what was taken (`e.rch.it`) and `drawTaken` draws it coming up to the hand (`TAKE_UP`), then going with the hand to the chest
and shrinking away (`TAKE_IN` to `TAKE_END`). It is a picture only: the item has already left the ground and is in your slots.
A gun that goes straight into the hands isn't drawn twice. Beside a wall the gun is already tipped up, so it can't just drop out
of the way: `gunLower` swings the muzzle down across the body by the left, as far as it was tipped up, and draws it in by the
barrel's height over the grip so it stays out of the wall; it comes up again after.

**Healing** (drawing only, `healAt`): the chest turns right so the thing being used shows past the body from the camera
behind. A bandage or medkit is held at chest height with the eyes down on it (the head bone turns about its middle, so it
stays where a shot counts it) while the right hand works from it to the wound. The Medkit does more (`medWork`, `medHand`):
first the right hand lifts the lid, which swings up and away on a hinge along the case's far side (the held Medkit is
two meshes, `MED_GEO`, `medIM`; `u.lid`; the Medkit is held lower and further out than a bandage, so the fist on the lid is below the chin and not in front of the face), and at the end pushes it shut, with the left hand under the case meanwhile;
then by turns winds a dressing round the left arm and pats a
pad on the right side, twice each, while the chest breathes and leans to the place, the head turns to it and the hips give.
The times are the heal's own (6 s) and nothing about the heal itself differs. A Fizz or Jug is drunk with the head back.
Putting it away part-way, the chest and arms come back over a moment. Only your own heals and your machine's bots' are
seen: other players' heals aren't sent.

**Shotgun reload** (drawing only): the Pump Shotgun is held out to the right, belly up, with the chest turned after it
(`reloadTurn`) so it shows from behind; the free hand takes a shell (drawn a little large) to it five times and then works
the pump, inside the weapon's own reload time. Cut off by switching, the chest comes back over a moment. Other players'
reloads aren't sent, so you only see yours and your machine's bots'.

**Storm** (`STORM`, `makeStorm`): the circle (180 m radius, `R0`) covers the island at first, then closes in six
phases toward seeded centres, each pulled toward the middle if it would fall at sea (first close 70 s after the
Drifter sets off; the last closes to nothing about 4¾ minutes in), and damage outside (health only) grows from 1 to
15 a second. The Drifter's line starts and ends 230 m either side of a point within 37 m of the middle, so it's
always over the sea at both ends. The minimap (tap it, or M, for the big map with place names) shows the circle, the
next one (dashed), the Drifter's line with a little plane on it, and you. On phones `#mapBox` needs its `z-index:1`:
without it the look layer (`#tLook`) lies on top and takes the tap. Menu sliders put their value back when a touch
turns into a scroll (`pointercancel`).

**Rooms and matches:** each player writes only their own node `rooms/dz-<code>/players/<uid>`: `n, c, x, z, h, ts`
always (as the shared rules expect), plus `y`, `p` (pitch), `hp`, `sh`, `st` (state: `l` lobby, `b` on the Drifter,
`f` falling, `g` gliding, `a` on the ground, `d` knocked out, `o` watching), `w` (what's in hand), `m` (the match),
`j` (join time), `k` (knockouts), `pl` (placing), `dm` (damage), `oc` (chests they opened this match, dot-separated)
and `pk` (loot they took, comma-separated, so a late joiner or a new host sees the right island), and
`ev/e0`…`ev/e23`, a ring of their recent events (each with a number `i` that only goes up, the match `m` and a time
`t`): `s` shots (muzzle, tracer ends, the new health of builds hit `pd` `[key, hp]` and of map pieces hit `md`
`[id, hp]`, hits on players `hs`), `b` builds and edits of them (see Building and editing), `o` chest opened, `u`
item taken, `dr` item dropped, `x` knocked out (by whom, placing, the dropped items). Writes are `update()`s of only
the fields that changed: about 12 a second while you're moving in a match (10 with 10+ others in the room, 8 with
20+), a heartbeat every second or two otherwise. Every node also carries `mv`, the map version (2 since the island
shrank, 3 for the slower pace, 4 for the November 2026 fixes: solid ramps, and later the smaller characters, the
pace and the new weapons, 5 for real terrain, 6 for edited builds; a node without it is version 1). The host is the
live player on the same map version who has been in the room longest; its node also carries `ms`, the match state
(`{id, ph: 'lobby'|'play'|'end', ce: countdown end, sd: seed, t0: when the Drifter sets off, ro: roster, nh: people
at the start, wn: winner, we: when the results end, mv: map version}`), and during a match `br: {m: match, b: …}`,
the broken map pieces as a base64 bitset with trailing zeros dropped (about 200 characters with everything broken).
Players apply the shooter's reported health for builds and pieces, the lowest anyone reports, but never more than
one shot of that weapon could take; a late joiner, anyone who missed an event, and the next host take the rest from
`br`. The host's node also lists the builds standing (`bd`, see Building and editing), so a late joiner gets them
too; there's no list of broken builds, because a broken one is just not in it.

**Map versions:** the host only counts people on its own version for the lobby, the countdown and the roster, and
only those elect a host; a page that sees someone on a newer version says "This match uses a newer map, reload to
join." with a Reload button and sits matches out; the host's lobby says how many people have an older copy. Pages
from before map versions existed don't know any of this: they're simply left out of the new pages' matches. Next
time the island changes, raise `MAPV`. A match starts when the host presses Start (with 2 or more people) or 60 s
after a second person joins the lobby; a lone player can't start one; the Drifter line, the storm and the loot all
come from `sd`, and the clock from `t0` (server time), so everyone agrees without sending them.

**Bots** are in Practice only (11 of them; online matches are people only, so no bot slots, no bot list in the
host's node and no bot hand-over). They're marked BOT in tags, the feed and the results, and this browser runs them:
they jump, glide to a chest, loot, fight, heal, run from the storm and now and then wall up when shot; they walk
straight at things where the way is clear, round cliffs, boulders and buildings by `landPath` (see Land) and in and
out of buildings by the nearest ground-floor door (`setGoal`), stepping to one side when something holds them up,
shoot through breakable cover (builds, walls, trees) at someone within 35 m, break through a breakable thing they're
stuck against (up to ten tries) or a line of builds they can't get round (see Building and editing), and leave loot
they get stuck on alone for 25 s; they don't use stairs, so upstairs loot is for people. They're tuned to be
beatable: a reaction of 1–1.6 s, loose aim (0.085–0.135 rad error, more until they've watched you a while), a little
over half their weapon's fire rate and rare building; a rifle bot 20 m from someone standing still does about a
quarter of the damage it used to.

**How bots choose** (December 2026; the `SB` block between `// [BOT CHOICES` and `// BOT CHOICES]`, plain functions
with no game state, checked by `tests/bots-check.js`). **Solo and Zone Wars only.** About every 0.4 s a bot looks (`botLook`) and then settles on
one thing to do (`botDecide`), most urgent first: get out of the storm; when hurt with something to heal with, put a
wall or cover between it and the enemy and heal (6 s at a time, at most twice a fight, once in solo, and never with the
enemy within 8 m or, in solo, one it has hit in the last 8 s); turn on whoever is hitting it from out of sight; fight; go to where it last saw somebody; go to where
it heard shots or steps; then loot and wandering as before. A bot knows only what a player could: it sees what is in front of it with nothing between (within 6 m all
round), hears shots within 60 m and moving at a normal run (over 4.6 m/s: walking while aiming or healing is silent), chopping or
building within 15 m, and feels which way a hit came from. A sound or a hit
gives a rough spot, not a live position; it forgets after 8 s, or at once when that player is out. It shoots through a
wall or build only at someone it saw or heard there in the last 1.5 s. Its aim,
reaction time and fire rate are as they were. Solo bots only go looking within 30 m (further, and every shot pulled the
lobby together and left few to meet); Zone Wars bots fight the nearest one they can see and look at any distance.
**Duos, Trios, Box Fights and Creative's sparring bots** keep the older bots, move for move (`botNearest`, `botThinkP`):
the nearest enemy in sight whichever way they face, and then the team, loot or the way over. That was measured over 1,000
Trios matches and 96 Box Fights series each way: with the new choices 15% more bots died in the storm in Trios, and Box
Fights rounds ran a quarter longer with 11% fewer knock-outs for the person. In Zone Wars the person wins more often than
before (about 28% of series, from 11%); in Solo a little more (19%, from 16%). Measure whole matches again before changing any of it.

**Hits:** the shooter's browser decides what its shots hit (`resolveShot`) and lists hits in the shot event; the
victim's browser applies them only after a sanity check (`acceptHit`: a real weapon, no more than one shot of it can
do, from within 16 m of where the shooter really is, within the weapon's range, and not faster than it fires), and
reports its own knockout, which credits the shooter; hits on bots go to the host. A hit sent more than 3 s ago no
longer counts. If the host leaves, the next in line carries on the same match from the last `ms` it saw, with the
broken pieces it already has. A page the server has stopped answering, or that has just woken up, takes a new join time
(`stepBack`), so it goes to the back of the line for host and follows the others' match, and it goes by nobody's
silence until 1.5 s after it is answered again. A player who has only gone quiet (`e.gone`) is in the match again as
soon as their page says so. Where you are, what you carry and your knockouts are kept for the tab (`dropzone:here` in
sessionStorage, once a second), so a reload carries on from there; someone already knocked out stays out. Whoever goes without `q` (written on leaving from
the menu) may only be reloading, and counts as still in for 10 seconds (`e.goneT`). The page doesn't leave the room itself when it closes: `netrelay.js` says goodbye, and joins again if the
browser shows the page again (Back and Forward), which then counts as out of touch. Someone who joins
mid-match waits in the lobby panel or watches (Watch the match), and drops in at the next one; a room holds 30
(`MAX_ROOM`). Other players and bots are drawn with `netsmooth.js`. Results: placing, knockouts, damage and time,
with the room's final order when the match ends. Leaderboards hooks (online matches only, which always start with at
least two people): `add('matches', 1)`, `add('wins', 1)`, `max('kills', n)` (most knockouts in a match) and
`min('place', n)` (best placing; `place` is in stats.js's `LOWER`). Saved in the browser under `driftfall:` keys:
`name`, `col` (your colour), `sens`, `room`; keys in `keybinds:drop-zone`. Touch: a move stick, drag-to-look, Fire
(Place, Use or Hit as it fits), Jump, Aim, Reload, an Open/Take/Swap button that appears when something's in reach,
an Edit button that appears when the crosshair is on a build of yours, and the Crowbar, four slots and the scrap
chip as buttons along the top (tap the chip to build: the three pieces come up round Place, see Phone screen; tap the
chip or the lit piece again, or a slot, to stop); the map is top right. Practice (offline) is the same match against 11 bots with no database at all, on its
own clock that stops while paused. A slow frame is played in steps of at most 1/20 s (up to a quarter of a second),
since the Drifter and the storm run on the clock.

**The sound mix (December 2026):** sounds go into `sfxBus`, and wind, storm, thunder and the plane into `ambBus`; both feed
`master` (the player's volume) and then a limiter that stops a big fight from crackling. New sounds connect to `sOut()` or
`ambBus`, never straight to the speakers. A sound that happens somewhere is wrapped in `sndAt(point)` and `sndAt()`: it comes
from that side of the camera, and is duller far off or behind you. Your own sounds stay in the middle. `vary` makes each shot,
pump, bolt, build and break a little different. The **Sound volume** slider (menu and pause) is saved as `driftfall:vol`, 0 to 1,
0.8 by default, which is the loudness the game had before; 0 is silent. Nothing about sound is sent to other players.

**Keeping it smooth (November 2026 audit):** every shader is compiled while the page loads (`warmShaders`, with the
hidden meshes shown for a moment; the storm wall's used to compile, and freeze a frame, the first time it closed
in), and the minimap's island picture is drawn during the menu rather than on a match's first frame (it takes about
30 ms). Sounds have a budget (`voice`: 14 nodes per 1/20 s, then only loud ones, and your own hit, hurt and pick-up
sounds always), so a big fight or a building coming down doesn't build hundreds of audio nodes in one frame. The HUD
only writes a value to the page when it changes (`hudSet`), name tags reuse their vectors and only move when they
move a pixel, banners restart their slide-in without forcing a layout, and the storm (`stormAt`), hitboxes, the
camera and movement no longer make new objects every frame. The lobby list is only drawn while the lobby is showing
(every update from anyone used to redraw it, four times a second, mid-match), player names go through the name
filter once (`cleanName` keeps them), and an update with no new events doesn't sort the event ring, so taking in
another player's update costs about a fifth of what it did with 30 in a room. Writes are unchanged (`update()`s of
the changed fields, about 50 bytes each, 10–12 a second while moving), so it plays with pages from before the audit.
Each browser is trusted for its own health and hits, so it isn't cheat-proof. A test hook (`window.__dz`) exists
only when `navigator.webdriver` is set.

**Loading and pausing (December 2026):** the longest freeze while loading was the page making the island and its
surfaces in one go. It makes the same ones with less work: noise reads its grid of random values from a table kept for
each seed (`latOf`, used by `pnoise`, `detailPx` and `KIT_TEX`), the shapes of a building are added in plain numbers
instead of a new object for each corner (`bagAdd`), and the island's meshes are collected in growing number arrays
(`Nums`, `bagPacked`) instead of long lists. Any change here must leave the textures and the island exactly as they are,
to the last number: every map, cover spot and bot path comes from them. A solo match that is paused stops working and
drawing after a second, once any banner has gone (`holdStill`), so the sea and the storm stand still behind the pause
menu. A key, a click, a setting, a new window size, the language or a graphics card that comes back draws it again for
a while. Anything new that changes the picture while paused has to set `stillT` back too. An online match never stops.
`check.mjs drop-zone` (`_docs/site/computer-speed.md`) fails if it draws while paused again.

**Turkey Week** (`../events.js`, November 15 to 26, 2026): every player's cap is a pilgrim hat, built into the same
body geometry (`bodyGeo`), so no extra draw calls; the game reads the one Turkey Week switch on the Back Room page
(see `events.js` below) once, when it loads, and has no button of its own.

**Collision (November 2026 fix):** ramps used to be a walking surface only, so a body could walk into one from the
side or from under its high end and jump up through it from below, which is how people came up through stairs, ramp
builds and the floors the stairs lead to. A ramp is now also a solid slab 0.36 m thick under its surface (`rampIn`,
`rampBlocked`, `rampUnder` next to `moveEntity`): its side and its underside stop a body, its underside is a ceiling
for a jump, and like a box it carries a body whose footprint overlaps it at all. So the map's zigzag stairs have to
be walked round to the foot of each flight (the free cell at each end is for that), and two ramps built in one cell
facing opposite ways no longer make a staircase. A body on the ground follows a ramp up as it moves rather than
afterwards. Something built on a body (`pushOut`) moves it out the side its middle is already on, by no more than
1.2 m, never across the piece and never into a ramp; while a body is inside something it can only move back out, and
can't rise. A piece built by this browser (you, a Practice bot) isn't placed if someone here would be left inside it
(a floor through the head of someone on a ramp used to pop them up through it); a ramp built on someone stands them
on it. Pieces arriving from other players are always placed. Loot heights come from `groundAt`, which now counts a
ramp's edge, one more reason old and new pages mustn't share a match (see map versions).

**Character size (November 2026):** characters were a fifth too big for the world, so everything about them is 0.8
of what it was (`BS`): the model is 1.72 m tall with its cap instead of 2.15 m and about 0.8 m across the shoulders
instead of 1.0 m (the group is scaled, so the legs, the held item and the glider shrink with it); the collision box
is 0.6 m wide and 1.6 m tall (`R` 0.3, `H` 1.6; was 0.72 and 1.95); the hit areas are a head box 0.45 m wide from
1.2 to 1.67 m up and a body box 0.67 m wide up to 1.2 m (were 0.56 m, 1.5 to 2.08 m, and 0.84 m up to 1.5 m), so
everyone is a smaller target by about a third in area; the eye and bot-aim heights (`EYE` 1.3, `AIM_Y` 0.9), the
muzzle (`MUZ_Y` 1.1) and the name tag (2 m up) follow. The camera sits 4 m behind instead of 3.5 m and 0.7 m to the
side instead of 0.78 m, so a character takes about a third of the screen's height instead of nearly half. Jump
height (1.7 m), step height (0.6 m), doors, walls and builds are unchanged, so doors and windows are roomier and a
jump clears relatively more than it did.

**Pace:** everything that sets how fast a match feels is in one block near the top (`SPEED`, `AIR`, `BUS_V`, then
`WEAP`'s `dmg` and `STORM`'s times). In November 2026 it was all slowed by a sixth to a fifth (running 6.6 to 5.4
m/s, weapon damage about a sixth lower, the storm's times 1.2 times longer so the last circle closes 5:41 in rather
than 4:44); running then felt sluggish, so the movement speeds came most of the way back while damage and the
storm's times stayed: running 5.4 to 6.0 m/s (bots still 0.92 of it; aiming 0.7 and healing 0.45 of it as before),
steering while falling 13.5 to 15 m/s and falling 25 to 28 m/s, gliding 9.2 to 10.3 m/s forward and 5.5 to 6.1 m/s
down, the Drifter 20 to 22.5 m/s (it crosses the island in about 20 s instead of 23 s).

**Weapons (November 2026: ten instead of five):** each family has a quick, light one and a slow, hard-hitting one,
so two finds of the same family play differently. Damage a shot (headshot), seconds between shots, magazine, reload:
Pistol 20 (35), 0.2, 12, 1.3 s and Heavy Pistol `hc` 42 (74), 0.55, 6, 1.7 s (silver, a fat cylinder, wood grip);
SMG 12 (18), 0.075, 28, 2 s and Drum SMG `ds` 15 (23), 0.11, 40, 2.6 s (yellow, a drum under it; slower but tighter,
longer range, a bigger magazine); Pump Shotgun 9 pellets of 8, 0.9, 5, 2.1 s and Auto Shotgun `as` 7 pellets of 6,
0.4, 8, 2.6 s (dark red; wider spread, 32 m instead of 40 m); AR 18 (27), 0.12, 30, 1.9 s and Heavy AR `hr` 34 (54),
0.28, 18, 2.2 s (dark teal; the most accurate when aimed, 180 m); Bolt Sniper 82 (164), 1.3, 4, 2.5 s and Scout
Sniper `ss` 44 (88), 0.5, 8, 2.8 s (pale slate, a small green scope, less zoom). The old five keep their ids (`pi`,
`sm`, `sg`, `ar`, `sr`) and numbers; the Shotgun and Sniper are now called Pump Shotgun and Bolt Sniper.

**Names (November 2026, clearer guns):** every name is "<word> <type>" with the type one of Pistol, SMG, Shotgun, AR
or Sniper, so it always says what kind of gun it is (the Rifle and Heavy Rifle became AR and Heavy AR; ids, saved
data and network messages are unchanged); `name` is shown everywhere (hotbar, pickup prompt, pickup line, kill feed,
ammo panel) and `short`, the type alone, only in a hotbar slot too narrow for the whole name (`fitSlotName`, so on a
phone a slot reads PISTOL, SMG, SHOTGUN, AR or SNIPER and the ammo panel above the slots gives the whole name of the
gun in hand). The two of a family share a colour, light and dark (pistols cream and silver, SMGs orange and yellow,
shotguns red and dark red, ARs teal and dark teal, snipers slate and pale slate). Chests and floor loot roll all ten
(`W_ODDS`: 12, 10, 11, 9, 11, 9, 15, 11, 7, 5 in the order above), so the loot a seed gives is different from
before; the new ids travel in `w` (what's in hand), in shot events and in dropped and taken items, and a page from
before them would reject them, which is why the map version went to 4: old pages are kept out of new matches and
told to reload. To add a weapon: a row in `WEAP` (with `fam` and `col`), its id in `WIDS` and `W_ODDS`, a model in
`GUN_GEO` (with the end of its barrel, which goes into `GUN_TIP`), a rarity-band position in `RTAG`, a sound in
`sfxShot`, and optionally `TR_W`, `FLASH`, `KICK`, `PUNCH`, `RECOIL` and `RELOAD_ST`; then raise `MAPV`. Bots pick
and use weapons by family. `ICONS` holds a small picture of every weapon, the crowbar, the two heal models and the
three build pieces, drawn from the same geometry the game uses (`makeIcons`). Each one is drawn the first time something
asks for it, so read them through `iconUrl(k)`, never `ICONS[k]`; `iconsRest` draws the others one at a time after load.

**Aiming (November 2026):** holding Aim is different for every weapon, set by four fields in its `WEAP` row: `fov`
(the zoom; the normal view is 72), `ad` and `as` (how far behind and to the side the camera sits; the normal view is
4 m and 0.7 m) and `pose` (where the gun is held while aiming, seen over the shoulder: since the models were remade
it is only a small lift from the normal hold, because the arms stay in the pose the body is drawn in while a weapon
is held). Pistol fov 58, Heavy Pistol 50, SMG 62, Drum SMG 56, Pump Shotgun 60, Auto Shotgun 66: these six stay over
the shoulder at 3 to 3.4 m; the two ARs go to the eye (`ad` 0, your own character hidden), AR fov 46 and Heavy AR 34.

**Reticles (November 2026, clearer guns):** one style per family, the same from the hip and aimed (aiming only pulls
it in, because the spread is smaller and the view zoomed), drawn by `RET` into `#cross` (an inline SVG, one CSS
pixel per unit, put on a whole pixel in the middle of the view, 2 px white lines over a 1 px dark edge on each side
so they stay sharp and read on bright sky and in dark rooms): Pistol a dot in a thin ring; SMG a small ring with
four short ticks outside it; Shotgun a wide ring broken into four arcs; AR the classic four lines and a dot (the dot
turns red when aimed, like a red-dot sight); Sniper from the hip a ring with cross hairs through it; the crowbar,
heals and building a dot. Rings and gaps are the real spread of the shot in pixels at the current zoom (`RET.size`:
`hip` or `ads`, more while moving, from `curSpread`, the same numbers the shot uses), plus a short kick of a few
pixels after each of your own shots (`retKick`, `RET_KICK`) that eases back in about a tenth of a second. The
snipers aim through a real scope (`#scope`: a round lens in a black surround with a rim and a darker edge to the
glass, `SCOPE` sets its size and colours; Bolt Sniper fov 16, Scout Sniper fov 30 with a wider, green-rimmed lens),
both with the same plain reticle (`SNIPER_RET`): thin cross hairs 1.5 px wide at any size with an open middle and a
red centre point, two small marks on each arm and thick posts from the edge, with a faint pale edge so they show in
a dark room. (Before, every weapon had its own sight picture in `SIGHT` and `#sight`; both are gone.) Look
sensitivity already scales with the zoom. Nothing about aiming is sent to other players, so they don't see your gun
raised.

**Weapon models and feel (November 2026 remake):** all ten were rebuilt to the standard of Shell Crackers' guns;
only looks, motion and sound changed, so damage, fire rates, magazines, spread, ranges and everything sent to other
players are as they were and the map version is still 4. Each is still one merged mesh with its colours in the
corners (one draw call for everyone holding that weapon and one for all of them on the ground, as before), now 300
to 770 triangles instead of 110 to 240 (Pistol 304, Heavy Pistol 508, SMG 504, Drum SMG 536, Pump Shotgun 612, Auto
Shotgun 552, AR 556, Heavy AR 536, Bolt Sniper 772, Scout Sniper 676). In the clearer-guns pass (November 2026) each
was pushed towards its stereotype so the family shows at a glance: the Pistol lost its under-barrel lamp (a plain
slide on a frame); the Pump Shotgun's barrel is thicker; the Auto Shotgun lost its carry handle (it read as a rifle)
and got shorter and chunkier: a fat barrel with a big square brake, a low rail, a fat box magazine and a solid
stock; the AR has the classic black carry handle with the rear sight on it, a tall front sight post, a round ringed
handguard and a black stock; the Heavy AR has a top rail with a small boxy red-dot sight, a long square handguard
with a front grip, a big curved magazine and a shorter, thicker barrel with a brake (no bipod or wood any more,
which made it look like a sniper); the Bolt Sniper's bipod legs now hang down and forward instead of lying folded.
The Heavy Pistol stays a revolver (its reload works the cylinder) and the SMG, Drum SMG and Scout Sniper keep their
shapes. `GUN_GEO` builds them from a few kinds of part: `bx` a box (optionally tilted), `ob` a bar with its long
edges cut off and shaded smooth (so a body reads as rounded plastic), `cyl`, `pin` and `peg` a cylinder along the
barrel, across it or upright, and `ex` a side outline pushed out sideways with bevelled edges (the stocks); `grip`
and `guard` add the grip and the trigger guard every weapon shares. In a weapon's own coordinates -z is forward and
the right hand (a 0.146 cube) is centred on (0, 0, 0.12): the grip goes down through the hand, the body sits on top
of it, and a stock runs back over the forearm and stops at the chest (z 0.4), so with any outfit the weapon is in
the hand and nothing passes through the arm or the body (before, the hand was inside the body of the gun and the
stock ran through the forearm). `HOLD` is where a weapon is held: a little outside and above the middle of the hand
and turned 4° outward, so its top shows over your shoulder from behind; it also tips up and down with the aim
(yours, bots' and other players', from the pitch already sent). From directly behind your own character you still
only see the back half of it past your shoulder (the colour, the scope, the drum, the carry handle of the AR),
because the arms hold every weapon in the pose the body is drawn in; the whole outline shows on other players, on
the ground, in the hotbar and when you aim over the shoulder. `GUN_TIP[id]` is the end of the barrel: the flash, the
tracer and the spent case are drawn from the weapon as it is held (`gunTip`, `gunPoint`), while the shot itself
still starts at `muzzleOf` and what is sent is unchanged; looking down the rifles' sights the flash and the tracer
start just under the sight, and a scope shows no flash. `poseModel` adds the motion, all of it turning about the
hand: `KICK[id]` (how far a shot shoves the weapon back, how far the muzzle jumps and how fast it settles; the
crowbar has its own swing, `SWING`, see Body and animation), the pump of the Pump Shotgun and the bolt of the Bolt
Sniper worked between shots (0.2 to 1.1 s after the shot, two sounds and the case hopping out, `gunAct`; other
players' too, from their shot events), a reload motion for each kind (`RELOAD_ST`: magazine out, magazine in, rack;
the Pump Shotgun a shell at a time; the Heavy Pistol's cylinder; the Bolt Sniper's bolt) with a sound at each stage,
and a swap when another item is taken out (`userData.sw`, counted in `animModel`: 1/`SW_RATE` s, the same as `switchT`, so
it is over when you can fire). For its first part (`SW_IN`) the figure is posed still holding the old thing (`gq`; `gd` is the
one drawn), which is lowered: a long gun to the front of the right thigh, a pistol to the hip, muzzle down (`GSTOW`). Around
the change over (`SW_HIDE` either side, `swE`) nothing is drawn in the hand, then the new thing comes up and the left hand
joins last. The same for guns, heals and the crowbar. Another swap part way (`swapTo`) carries on from where the hands are:
while the old thing is still going down it keeps going (back to it, it comes straight back up), and once the new one is
coming up that one goes down again from as low as it is. A rifle aimed with the camera at your eye (`atEye`: the two ARs) is drawn in front of the view instead of on the
body, and swaps there the same way (`swDown`, in `syncLimbs`): down out of the view, nothing for a moment, the new one up; a
thing that was not in that view (a pistol, the crowbar) is not shown going down there. Swapped for one of those, or for a sniper,
the rifle carries on down in the view (`vmG`) and the camera stays at your eye, aiming it, until it is down out of sight
and your body, putting it away too, is seen again; then the camera goes back, so the two read as one motion. The scope
waits for it (`gunLeaving`; you cannot fire during a swap anyway, and the new item is in your hand as soon as before). Reloads show for you and for bots only, since a
reload is not sent. The left hand does the work (`rlHands`, timed per gun in `RLH`): down to the belt and back with the
magazine or a shell, then to the rack. While it is out the gun is drawn without its magazine (`userData.rlE`, cut out
with the corner ranges in `GUN_MAG`) and the loose one is drawn in the hand (`rlK`, `rlM`; at most `RL_N` at once; a
gun over that number just keeps its magazine). `RL_POLE` turns the elbow outward meanwhile, or the upper arm sinks into the chest. With reduced motion
the hand stays on the gun and only the gun moves. `FLASH[id]` is the size of the muzzle flash and the length of its tongue (shotguns wide and
short, rifles and snipers long, SMGs a flicker; the big ones add a dimmer glow), `TR_TL` how long each family's
tracer is, `shell` the spent case (a bit from the shared pool, only within 30 m; shotgun shells are red, the Heavy
Pistol keeps its cases), and `PUNCH[id]` widens your view by up to 1.7° for a moment with each of your own shots
(zoom only, so the aim point does not move; `updateCamera` eases it back). With reduced motion there is no kick,
action, swing, case or view punch. Sounds are still made on the spot: `sfxShot` has ten shots that differ in pitch,
length and tail (`burst` can now start late and sweep its filter), and `sfxPump`, `sfxBolt`, `sfxReload` (out, in,
rack, shell, open, shut), `sfxSwitch` and `sfxDry` (the click of an empty weapon with nothing left to load) are new.
Floor loot is the same model, turning about its own middle (`GUN_MID`) and nearly level so the outline reads, over a
glow in the rarity colour with a clearer ring; past 75 m a weapon is only its glow. The rarity band on a held weapon
is a cut-edged sleeve to match the bodies (`RTAG`, drawn by `rarIM` as before).

**A gun doesn't go into what you stand against (drawing only, December 2026):** each frame `poseModel` casts one ray from
the held gun along the aim (only for a figure on the ground, holding a gun, within 70 m). If something is nearer than the
barrel is long, the gun is first drawn back and then tipped up (`u.tb`, `u.tk`, eased), and on a two-handed gun the left
hand lets go and hangs at the side. While it is tipped up (`gunUp`), a shot's flash comes out of the raised muzzle and points along the
barrel (`barrelDir`). A shot that lands within 1.5 m of where it starts draws no tracer, only its spark at
the hit; a longer one (aimed past the thing) has its tracer from the muzzle. Other players' shots are
drawn the same way. The crowbar and items are drawn as before, and shots and what is sent are unchanged.
Other players are drawn this way from their position and aim, which are already sent.

**Hotbar (November 2026):** every slot shows a picture of what is in it, taken from `iconUrl` (so it is the item's
real model: the ten weapons, the crowbar, a first-aid box for Bandage and Medkit, a bottle for the two shields, and
the three build pieces), with the rounds loaded or the count in the top right corner, the name underneath (a
weapon's whole name, or just its type where the slot is too narrow) and the rarity as a bar along the bottom
(`slotIcon`, `slotLabel`). Scrap has its own chip in the hotbar (`#matsBox`: a stack of planks and the count in big
figures, which jumps when it changes and turns red below the cost of a piece) instead of a small line in the health
panel, and each build piece shows its cost (10) next to the same little plank, greyed and red when you can't afford
it. The three build pieces are only in the hotbar while you are building (`#slots.building`): the new Build key (B,
`build` in the key settings, `toggleBuild`) or a tap on the scrap chip goes in with the piece you last used and
comes back out, and Q/Z, F/X and C/E still go straight to a piece as before; a slot key, the crowbar or Aim leaves
build mode and the pieces go away again.

**The pickaxe swing goes round the chest (December 2026):** `SWING`'s hand targets (`h`, `SWING_CHAIN`) stay wide of
the chest and well ahead of it: over the shoulder in the wind-up, out in front of the right hip in the follow-through.
The left hand only comes to the bar (`lw`) as the bar comes forward, or its arm has to reach through the chest.
A swing at a wall, a tree or a rock stops at its face (`room`, from a short ray ahead of the chest): the hand stays
short of it, the bar is tipped up and its head held out to the right, past your own body, and close in the swing goes one-handed out to the right,
the left arm low by the side with its elbow bent (`CB_FREE`, eased in and out by `u.cbk`).
Drawing only: what a swing hits, its damage and its timing are unchanged.

**Moves flow into each other (December 2026):** `poseModel` works out what a body should be doing now (it was
`animModel`), and `animModel` around it eases the legs (`EASE_LEG`, 0.13 s) and the arms (`EASE_ARM`, 0.16 s) from where
they were last drawn whenever that changes kind: `u.lk` for the legs (1 on the ground, 2 skydive, 3 a jump on foot, 4 and
5 under a glider, 6 down) and `u.gk` for the item in the hands, which goes along with the right hand meanwhile. The
arms are left alone during a crowbar swing. A new way of moving needs its own `u.lk`, or it snaps in. The stride's length
and direction follow the speed over a twentieth of a second; a jump while running is a stride through the air (`u.hj`,
the leading leg) that comes down on the leading foot. The legs of a jump on foot follow how fast the body is rising or
falling (`T`, `R` in `animModel`): the knees gather over the top and the legs reach down on the way to the ground. The
legs splay out, never in under each other. While sidestepping the foot that was in front on the ground is the one that
leads through the air, and at touchdown the lanes are open at once (nothing is planted yet), so the shoes stay apart from
take-off to landing. Stopping from a sidestep, the foot that steps comes down at least `PL_APART` out to its own side of
the other (`plantFeet`), so the two don't close up. Above the legs
(`u.jw` in `poseModel`, December 2026) the free arm (the crowbar's left, or a pistol held one-handed) is flung up and out
to the side as the feet leave and stays wide on the way down, the crowbar's hand lifts with it, and the chest rocks back
rising and forward falling, turned with the leading leg. A two-handed weapon stays in both hands: only the chest moves.
thighs stay low in front, so they don't come up over the belt; most of the gather is in the knee. It is drawing only, the same for you, bots and other players;
hit areas and shots don't use it. Measured at 60 pictures a second, the most a leg or knee turned in one picture at a
take-off, landing or glider opening went from 50 to 80 degrees to about 25. Setting off and stopping (`u.ln`, a spring on how fast the speed changes,
beyond 3 m/s a second): the chest tips into a start, rocks back to a stop with the knees giving a little (`kneeDip`: the hips drop and each leg folds to match, so the boots stay where they stood), and settles; the
head partly stays level. Less while aiming, none with reduced motion, in the air, gliding or down. `headKeep` runs after
it, so hit areas are as before.

**Aiming up and down (December 2026):** with a gun out on foot the chest and head tip with the aim (`u.aim`, up to
`AIM_MAX`) and the gun swings round the shoulders (`AIM_PIV`) so its muzzle points where you look, on your own body,
bots and other players. `headKeep` still runs after it, so the head stays where a shot at it counts.

**Real steps, hits and falls (December 2026):** how the body moves on foot comes from motion capture, as small tables of
numbers in `index.html` (no files to load) taken from the site's MotionKit; whose moves they are is in
`motionkit/CREDITS.md`. `GAIT` is a walk, a jog and a sprint: the path of the foot seen from the hip, how low the hips
are, and how the chest, hips, left arm and elbow turn. `gaitMix` picks the mix for a speed, `gaitLeg` says where a foot
is, `legTo` bends the leg to get there. While a foot is down it goes back exactly as fast as the body goes forward, so
it doesn't slide (`LEG_U`, the drawn leg, sets the length of a step). The legs
turn up to 46 degrees toward the way the body is moving, sideways too, and step sideways
or backward for the rest (`u.lt_`). Sideways and at a slant each foot has its own lane, `LANE` apart across the way it
goes, so the feet step past each other; straight forward and back have no lanes. When the other foot has to lead (strafing,
then forward or back pressed too) the lanes swing round through a wider stance instead of crossing on one spot: they are
eased as a width and a direction, never as two straight numbers. Stepping sideways, the passing foot is
lifted less than going straight: with the lanes, a knee raised as high as running forward brought the thigh up in front
of the belt. A wider lane did the same, so the boots can still brush. The hips come down as far as the legs need
to reach their lanes, so planted feet don't slide. The thigh is closed and rounded at the top (`fitLegGeo`), about the
joint it turns on: with an open end, a leg swung or stepped aside showed a hole under the belt. A quick change of
direction can still brush the boots for a moment. A figure left standing
with nothing to do for three seconds (`u.still`, `u.iw`, December 2026) shifts its weight and turns its chest a little, breathes,
looks to one side and the other and now and then hefts what's in its hand; moving, aiming, firing, swinging, reaching, reloading,
healing, building, crawling or being hit puts it away at once, it isn't worked out past 70 m, and reduced motion has none.
The head only turns about its own middle, so it stays where a shot counts it. `hurtFx`
is a hit seen on this screen, your own, a bot's, or from another player's `s` event (nothing new is sent): the chest is
pushed the way the shot went and comes back (`FLINCH`), further for a head shot, and the other way for a shot in the
legs, which takes them from under it. Whoever fired looks along the push, where that tip can't be seen, so it also shows in
ways that leave the head where it is (`hitboxes` doesn't move, so a shot at the drawn head must still count): the
struck shoulder twists back and that arm is flung (with a weapon in both hands, the left lets go or the gun is
kicked back), whichever side it lands on the free arm (the crowbar's left, or a one-handed pistol's) is thrown out to
catch the balance, the head and hat tilt about their own middle (an eighth bone) and the knees give (all of it made
bigger and a little slower in December 2026, because from the camera a hit hardly showed); somebody already
down only tips. The head box is .225 m either way of where they stand, and the drawn head is about that deep,
so its middle has to be nearly on the spot. On their feet `headKeep` turns the chest back under the head to within `HEAD_RUN`
(.2 m) whatever leans them (running, speeding up, a jump on foot, building; within `HEAD_OFF`, .1 m, while a hit shows), and
in a run it also draws the whole figure back by what is over `HEAD_STAND` (.03 m, at most .17 m; scaled by the run, `u.rn`, which is full from half speed and follows in about .05 s,
and eased out when going down). The lean stays as it was and a shot anywhere on a runner's head from the side counts, as it
does standing. Only the drawing moves: boxes, speeds and what is sent are as before. **Recoil seen from outside (`bodyKick`, `BODY_KICK`, December 2026):** every shot throws the drawn figure, yours, a bot's or another player's, as a spring started by the shot itself (a new `e.shotAt`, which `muzzleFlash` sets from the `k:'s'` event, so nothing new is sent): the right shoulder turns back with the gun still in it, held in both hands (`armIK`), and the face stays on the target. Per gun in `BODY_KICK`: turn, lean, spring rate, build over a burst and how far the hips' weight goes back. The AR's is short and builds a little over a burst, the SMG's lighter and faster, the shotgun's and sniper's one heavy shove onto the back foot with a slower return. The feet stay planted (`u.rwx`, `u.rwz` are taken back out in `plantFeet`; no hip shift in a run). Not gliding, down, holding something to heal with or while a hit shows, and going down, gliding, taking a heal in hand, kneeling or dying drops what is left of a kick (`kickClear`), so it doesn't show later; a gun or item switch lets it run out with the gun that made it. Off with reduced motion. Shots, spread, fire rate, your camera and the hit boxes are untouched. **Slopes (December 2026):** on a ramp, map
stairs or a hillside the feet are fitted to the ground (`slopeUnder`, `fitFeet`). The slope under the figure is looked up
again only when it has moved a quarter metre, so it works for others' figures too and isn't a world query every frame.
Running uphill the body leans in a little and the feet are set further back. Each shoe is then placed so it is as far above
the slope as it would be above flat ground, and tipped at the ankle (`legF`, beside the knee's `legK` in `kneeVS`) so the sole
lies along it. Uphill the front knee drives up and the back leg trails long, about the same stride as on the flat. A raised
thigh turns about a point set a little back in the hips (`THIGH_BACK`, .09 units at most), which keeps it behind the belt.
No thigh is drawn further forward than `THIGH_MOST` from the hips: past that the foot goes back and the knee folds behind
(`thighBack`). The cap is the same facing downhill (a lower one there pulled the foot back up the slope, where the higher
ground folded the knee and asked for more, until the foot jumped forward in one frame); facing downhill the forward step is a
little shorter instead (`STEP_DOWN`). A shoe can tip `ANK_MOST` rad against its shin: with less, the foot behind could not
lie on the slope and the step shrank and grew back in jumps. The feet are a little closer on a slope
(`STEP_IN`), except stepping sideways, where they are set a little further apart and the thigh cap is slightly looser: without
this the two shoes nearly touched. A leg
that can't reach stretches a little (hip down up to .09 units, 14% longer at most: drop it further and a leaning thigh shows its
open end under the belt). **Beside a build ramp or the map's stairs** the ground is asked for under each point of a shoe
(`footY`), not under the body, so a foot already on the ramp, or still behind on the flat, is fitted to what it is really over;
a ramp's foot is a 15 cm lip, and its slope is carried on down to the land for this. Shoes stay within 5 cm of the surface going
on and off (they went up to 28 cm in). The rules that stand a wide build on a built ramp and on the map's stairs hold this and
the belt, so they don't depend on which colour or hill a test run draws. It costs more than before: with 12 figures all
running on a ramp at once, about 0.4 ms more a frame on the test machine. A knee can still go from bent to straight in a frame
or two running down a ramp, where the leg comes to the end of its reach. On flat ground nothing changes. Head and body stay where they
were, so the head counts the same on a ramp. A crowbar swing and an emote
are left free (`HEAD_FREE`), so a swing still carries the head up to about .4 m out; skydiving, gliding and lying down
are not touched. `fallPose` is a knockout: thrown over by 40 damage or more or a
head shot (`FALLS.back`), otherwise the knees give way (`FALLS.limp`), backward or forward by where the shot came from,
no further than there is room. Someone running keeps going for a step (a light hit then drops them the way they were
running), and someone in the air comes down to the ground first (`F.air`); a crowbar's victim waits for the bar to land (`SWING_HIT`); somebody already down
sinks flat. It is all drawing: hit areas, aim, speed and damage don't use any of it. With reduced motion there is no flinch
and no fall: a knocked-out body is at once lying where the fall would have left it, flat on the ground with nothing in its hand
(December 2026; before, it rolled onto its side 15 cm into the ground, still holding what it had). Against the sine curves it replaced: the body goes up and down 5 cm in a run
instead of 18, a planted foot stays put (it slipped 1.1 cm a picture), and nothing goes under the ground (3 cm
before); one character costs about 0.001 ms more. On a slope (hills and ramps) the lying body is tipped to the ground under it (December 2026, `slopeQ` and
`tiltAbout`, worked out from `groundAt` on each screen; nothing is sent): each way it takes the gentler of the two sides, so
that a ledge or a crate beside the body does not tip it.
**A knock-out at a ramp's ends (br36, `rampSettle`):** that tilt is nothing across a ramp's foot or top lip, so a body there
sank into the bend or hung out over a drop. Now a body that would lie across one (reach `KO_HEAD`, `KO_FEET`, `KO_HALF` from
the hips, along the way it falls) is carried on along the ramp as it falls, at most `KO_SLIDE` (1.5 m), to the side its hips
are on, or the other if that side has no floor or a wall in the way; on the ramp it lies at the ramp's own tilt. Where another
ramp carries straight on (stacked stairs) nothing moves. Drawing only, on each screen: the position, hits, dropped things and
what is sent are unchanged. A body that was already knocked down on the ground (Duos) stays where it lay.

**Building (December 2026):** building used to have no movement at all (the rifle stayed up as walls appeared).
Now, in build mode, the gun is put away and both hands come out in front (`POSES.build`). Each piece placed takes both hands
and the chest for `BUILD_MS` (420 ms), set by the kind of piece (`BUILD_ACT`, hands placed with `armIK`): a wall is shoved and
heaved up, a floor pressed down, a ramp scooped up, with a dip at the knees when standing. One movement runs start to finish
before the next, so turbo building pumps rather than twitches. The piece appears when it always did.
Everyone gets it from `tryBuild` noting `owner.builtAt` and `builtKind`: you, bots, and other players from their build events,
who show the building pose for `BUILD_HOLD` (450 ms) after a piece and drop it at once when they shoot or swing (their build
mode itself is not sent). Going into build mode or swapping piece flicks both hands out wide, the right one higher, for
`FLICK_MS` (`FLICK`; yours only). It is drawing only. Reduced motion keeps the pose without the movement.
The hands are held wide of the body with the elbows out, because anything in front of the chest is hidden from the camera
behind (December 2026).

**Landing hard (December 2026):** off the glider, or coming down faster than a jump does (from 9 m/s, fully at 14), a
fighter drops into a squat quickly and rises more slowly over `LAND_HARD` (0.55 s): hips down, chest over the knees, the free
arm out to the side (`u.hdA`, less deep when running through it), with a little dust after a drop on foot (`landDust`). A jump
on the flat lands as before. Drawing only: nothing about falling or speed changed, and reduced motion leaves it out.

**Riding the air (December 2026):** in the skydive the shins kick one after the other and the arms paddle with the chest
rocking (`u.aph` gives each fighter its own beat), much less in a head-first dive. Reduced motion holds still.

**Feet on the spot (December 2026):** standing, turning and coming to a stop, each foot holds its own spot on the ground and
the way it points (`plantFeet`, `u.pl`). The head, chest and gun follow the view at once; the hips twist over the feet up to
`PL_TWIST` (50 degrees), then the feet step round one after the other. A whip round swings the foot left furthest behind along
(`PL_MOST`). Planting starts while still braking and fades into the run in `PL_OUT` seconds, so nothing waits for it. It only
moves legs: hit boxes, the head, speeds and what is sent are as before. Off with reduced motion, past 70 m, down, crawling,
kneeling and in the air. `u.tn` is each leg's own twist, which `fitFeet` uses on a slope.

**Bot team-mates and a knocked-down team-mate (December 2026):** in Duos and Trios a bot goes to the nearest team-mate who is
down, however far off and on whatever floor or height (`sqBotGoal`), and picks them up. A fight it can see and the storm still
come first. Before, it only noticed one within 45 m and less than 2 m higher or lower, and otherwise went looting while you bled out.
Measured with the other teams standing still (30 knock-downs, 30 to 120 m and from upstairs): picked up 11 before, 25 now; the rest
are mostly 90 m and more, where the 29 s of bleeding runs out (measured before the rules below were added). Bot behaviour only:
nothing new is sent. Online the host runs the bots, so the host's page is the one that has to be up to date.
- **It keeps track of them:** it sets its route again once they have moved 0.6 m along the ground (it stops 1.2 m from the spot and
  picks up within 1.9 m) or 1 m in height (knocked down mid-jump or off a ledge).
- **No way up** (a tower, a roof): after 1.5 s standing under them (`sqUnder`) it goes back to other things for 8 s, then tries
  again; sooner if they move more than 1.5 m or come down. A bot that cannot get as close as 2.4 m (the edge of a wide roof) is
  handled by the stuck rule below instead.
- **The storm:** it takes anyone at least 3 m inside the circle, and in the last 35 s before the storm moves, at least 2 m inside
  the next one. On its way it may go 1 m nearer both lines than that (`aid` in `botThink`; otherwise a bot keeps 6 m and 4 m in),
  so a way round a wall does not turn it back.
- **Two down (Trios):** the nearer one counts each metre of height as two more (`sqDownMate` with `anyY`), and on the way it picks
  up whichever team-mate is in reach.
- **Stuck on the way:** `botElse` sends it off to one side for 3 s before it heads for them again.

**Down, picking up and healing (December 2026):** knocked down in Duos or Trios, the knees give, then the body comes down on its hands
(`u.dk`, .55 s), and getting up is the same backward; the camera goes down and up with it (`camLow`). They crawl on hands and
knees, left hand with right knee (`lowBody`, `lowArms`, `crawlAt`): each stays where it came down while the body goes over it, also
sideways and turning on the spot, the hips ride over the lower knee, and on a slope the body lies along it. The height is set by
the hit area for a downed player (0.55 m, the head 0.6 m, 1.35 m ahead): keep the two together. Whoever picks somebody up goes down on
one knee, bent over them (`u.rk`, `kneelBy`). Nothing new is sent for it: online, a person of your own team is taken to be
picking somebody up after standing still for half a second, facing them; other teams' bots online stay upright, because the area a
shot can hit does too. In a match on one machine that area follows the kneeling body (`hitboxes`), so a shot at the head you see
is a head shot. Healing (`healAt`, only you and this machine's bots, as others' heals aren't sent): the Shield Fizz is drunk from one hand, the
Shield Jug from both with a breath halfway, with a Bandage the right hand goes from the box to the chest and the belly by turns, and
with a Medkit it opens the lid, then works on the left arm and the right side ("Healing", above).
The "Down" line stands lower while you are down, so it isn't across your body (`#prompt.low`).
  **Being picked up (December 2026):** what is drawn depends on who is looking (`ownSide`). On your own side (you, or your team),
whose figure nobody on this screen can shoot, the one on the ground lifts head and shoulders as the revive fills, plants a hand
under the chest and comes up, most of it in the last 1.3 s (`u.rp` follows the reviver's `revT`, `revOf`; `u.up` = `liftAt` of it
takes back that share of `u.dk` in the drawing only), so standing has no jump. Anyone else (another team, and everyone if you have
none, as a spectator from outside a team) keeps the head inside the low hit box until it is done: looks up, plants the hand,
shifts the weight, then gets up in about 0.7 s once picked up, eased through the middle so the head never leaps (it took 1.1 s, long after they could be hit standing). Let go and either sinks back. The helper presses (`pressAt`, no sine wave) and
comes up with them. Drawn only where the progress is known: a revive by you or by a bot this machine runs. Nothing is sent for it,
so other windows, including that of someone picked up by another player, see them lie until it is done and then get up (also about
0.7 s when the figure never rose). Hit boxes are untouched, so during that get-up the box is already standing.
  A bot kneels only while its pick-up is really going on (`revT` stays behind when it is called away), and a team-mate online who has
  shot in the last seconds doesn't. Getting up, the hands take the weapon again halfway. Knocked out on one knee, the fall goes on from
  there (`F.sk`). Sideways the steps are shorter, because a knee only reaches so far out: past that the shin flips over.
**The bottle meets the mouth (br36):** while drinking, the held bottle is moved the last few centimetres so the top of its cap
(`CAP_TOP`) is on the drawn face at the mouth's height (`MOUTH_Y`), found once for each look (`mouthZ`: a mask, a beard or a
costume head stands further forward than a bare face), and the hands go with it. During the Jug's breath halfway it comes
away as before. Drawing only.

**Winning and being knocked out (December 2026):** when a match is over, whoever has won (each of the winning team in Duos
and Trios; in Box Fights and Zone Wars only after the last round, `MS.fin`) puts the gun away, leaps with both arms up and
dances until the lobby (`cheerPose`). The leap and the two dances are motion capture from MotionKit (`jumpHigh`,
`danceSilly`, `danceChicken`), kept as rows of numbers in `cheer.js`; the match's seed picks the dance, so every screen shows the
same one. A victory pose from the Locker comes first. `cheerCamera` brings the view round to the front of them, to the side
with the most room and no team-mate in the way (walled in on all sides it stays behind; far off, or with a wall on the way round, it
cuts), with confetti
(one instanced mesh, 150 strips, 70 on Fast and touch screens). `camTarget` gives everyone out of the match the winner to look at. The
end screen waits 4.6 s (`cheerWait`; 2.8 s when nobody dances or a panel is up already) and, on a wide screen, stands on the left with the
winner beside it (`#end.hero`). Meanwhile a winner's controls do nothing but the pause menu (`cheering`), and the rest of the HUD is hidden
(`#hud.cheer`). A winner still in the plane or the air keeps the controls until they land; one who is down watches the team-mate who won.
In Duos and Trios the "Knocked out" panel waits 1.8 s after the last of your team (`sqGone`), so the last fight ends with the dance.
Knocked out, half a second on your own fall and then the view turns to whoever did it and closes in on them if they are in sight
(`killCam`, until 2.9 s), with their name showing through walls; the message says the weapon and the distance, and the end screen
also what they had left (`gotMe`). In Duos and Trios this is only for a shot that puts you straight out, not for bleeding out. The
modes with rounds have no such end screen, so they say the weapon and the distance only.
Reduced motion: arms up without the leap or dance, no confetti, and the camera cuts. **It is all drawing:** nothing is sent, the
result, stats and rating are written exactly when they were before, and a page without `cheer.js` simply skips it.

**Where a shot came from (`hitFrom`, `drawFrom`):** each of the last four players who hit you gets a red arrowhead on a
wide ring round the crosshair, clear of your body (up is ahead, down is behind you), wider for a harder hit, gone after
1.5 s. The red edge of the view (`#hurt`) is heavier on the side of the latest hit for its first 0.9 s. It points at the
spot the shot was fired from and turns as you turn, but doesn't follow the shooter, so it can't be used to track
somebody. The storm shows none (its red edge stays even). It is worked out on your own screen from the hit you already
receive; nothing is sent.

**Steps and the camera:** `moveEntity` puts a step up or down into `e.sy` (how far the body is still drawn from where it
is, at most 0.65 m), which eases away; the camera follows it, so stairs and kerbs don't jolt the view. Touching down
from the glider, the camera comes in from 7 m to 4 m over about a third of a second (`camAir`) instead of in one
picture. Shots still go from the camera through the crosshair, so they land where you see it.

**Looking steeply up (`liftFor`, `camLift`, December 2026):** the camera and its shoulder pivot move up the view's own
screen-up (nothing turns), from a pitch of about 0.1 to 1.4 m at 0.8 and over, so your body drops under the crosshair
instead of filling the view. A ray up from the pivot keeps it under ceilings. The view direction is always the yaw and
pitch (`lookAt` from the camera, not from the pivot), so the shot line is the crosshair's, also when the ground has
pushed the camera up.
Aiming a gun held over the shoulder brings the camera from 4 m to about 3 m and narrows the view, so the look-up lift is
scaled by both (`liftFor`'s `size`, about 0.6): your body stays at the height on screen it has from the hip, where the
full lift had pushed it off the bottom of the picture.
When a low wall or rock behind you would hide your body (no line from the camera to your hips, then your chest), it
lifts further, up to 2.4 m, to the first height that sees you; a whole wall can't be cleared, so it comes in closer as before.

**Jump (`wantsJump`):** a press up to 0.13 s before the feet touch down jumps as they do, and one up to 0.1 s after walking
off an edge still jumps. Not while sliding down a cliff, and never a second jump in the air.
`jumpClock` runs both times down every frame, before any early return of `updatePlayer`, so no press is left over from a
flight in Creative, a round's end or being down.

**Fire rate (`shotGap`):** the time between two shots is `WEAP[id].rate` rounded up to a whole sixtieth of a second, which
is what it always came to at 60 pictures a second, and a gun that gets ready part-way through a picture carries the rest
over to its next shot (`useHeld`). So every gun fires at the same pace at 24, 30, 45, 60, 120 and 144 pictures a second;
before, an SMG held down fired 10 shots a second at 30, 12 at 60 and 13.3 at 144. Bots keep their own timing, and what the
shot target's browser accepts (`acceptHit`) still goes by `rate`.

**Computer screen (December 2026):** the menu puts each label beside its buttons and the name on one line (`#menu` under
`(hover:hover) and (pointer:fine)`), so Quick match, Play in room and Practice are on the first screen in every mode and
both languages from a 1280 × 665 window up; under 760 px high the intro goes, because the mode's text says the same. A
name too long for its hotbar slot shrinks (`fitSlotName`, no smaller than 8.5 px; 6.5 on a phone) instead of being cut.
On a computer it leaves 1 px spare, because the browser rounds the widths it reports and a fraction too much still cuts the
name; in windows up to 960 px wide the name also gets the slot's side padding.

**Phone screen (December 2026):** on a touch screen Wall, Floor and Ramp are not in the hotbar: `setTouchUI` moves
`#slotwall`, `#slotfloor` and `#slotramp` into `#touch`, round Place, where Reload, Open and Aim are the rest of the
time (`#hud.building`). A computer keeps them in the hotbar; their places are under `body.touch`, because a bare
`#slotwall{right:…}` moves them there too. The rounds left are on the Reload button instead of `#ammo`, which lay under
the knockout list. `banner(…, low)` is for a banner in the middle of a fight (a knockout, the storm closing): on a phone
it is small and below the crosshair (`#banner.low`); on a computer it is as it was. Slots widen with the screen (36 to
54 px) and `fitSlotName` then shrinks a name that still doesn't fit. An aimed rifle sits nearer the middle on a tall
screen (`syncLimbs`), where its usual place is out of view. A tap that ends before the next picture is drawn, which a
slow phone can do, still lasts for one picture (`tButton`, `frameN`), so a quick Fire or Jump is never lost. Checked at
320x568, 390x844, 568x320, 667x375 and 844x390 in English, and at 390x844 and 667x375 in Spanish, with nothing on top
of anything else.

**Land (November 2026, map version 5):** the island is no longer flat. `designLand()` fills a grid of heights (`TH`,
one every 2 m, reaching 16 m past the 240 m square for the sea bed) and `terrainH(x, z)` reads it with the very
triangles the ground is drawn with, so what you see is what you stand on. Everything asks that one function: the
drawn ground (`landGeo`), walking, falling, gliding and landing (`walkH`, `groundAt`, `moveEntity`), shots, sight
lines and the camera (`rayTerrain` inside `raycast`), where loot, chests, props, trees and bots stand, builds, the
storm's centres, the bots' paths and both maps. The grid is made from whole-number hashes, + − × ÷ and square roots
only and rounded to 1/32 m, so every browser has the same land to the last bit and loot lies at the same height for
everyone. Sea level is 0. Shape (`designH`): rolling noise for the low ground; smooth mounds measured from points
pushed about by noise, the highest winning where they meet (Signal Point's hill at 16 m, a ridge from it east to the
top of the dam at 20 m, the plateau that holds the reservoir, the farm's tableland at 8 m, a knoll on the west
shore, a hillock south of the plaza, the timber shelf at 8 m); creased, ridged noise on the high ground; the crater
is a real bowl whose rim is lower at four gaps; a wandering coast with round corners and beaches, and cliffs where
the high north and east meet the sea. Each place stands on a level pad (`PADS`, `LVL`: farm 8 m, Signal Point 16,
plaza 4, dam yard 8, motel 4, crater floor 4, timber camp 8; the five sheds on the multiple of 4 m nearest the land
under them, `SHED_Y`) that blends back into the land over 6 to 12 m, and `grp()` raises everything the place adds by
its level (`OFY`), so buildings, doors, stairs and ramps are exactly as they were. Single props (`onLand`: trees,
rocks, bales, crates, fence sections, the crater's boulders) stand on the land under them, sunk a little. What
moved: the farm's field is smaller and lies on the slope below the yard; the dam's paved yard is shorter (the valley
closes in at both ends of the wall); the reservoir is real water 9 m above the yard and narrower than its old
painted rectangle; one shed moved 12 m south; trees stand in clumps; two crater boulders that sat across a shed's
doors are gone; a chest against a wall keeps its loot inside the room.

**Slopes:** the steepest ground a body can walk up is 45° (`SLOPE_MAX`: 1 m up per metre along). Steeper land is a
cliff: it stops a body like a wall, and a body that lands on one slides down it at 7.5 m/s (`SLIDE_V`) and can't
jump until it is off (`e.slide`). Gentler ground is followed up as you move and stuck to on the way down, so nobody
hops downhill. Where the sea is deeper than 1 m a body stays 1 m under the surface (`WADE`), and wading waist-deep
is slower (0.72 of running). The camera is pushed in by the land as by a wall and is never under it.

**Surface** (`landMaterial`; it replaces the 2048 px picture of the whole island, which was a blur up close): the
shader decides what each pixel of ground is from its height, its slope and a small control map drawn once at load
(`paintControl`: 1024 px, 512 on Fast and on phones; red is dirt, green is paving, blue is how much darker): grass
with broad paler and darker patches, sand below about 1.4 m that is wet at the waterline with a line of foam, bare
rock on faces steeper than about 40°, dirt for the tracks, yards, clearings and the ploughed field, paving with its
joints drawn on the 4 m grid. Fine detail comes from one tiling texture made in code (`landDetail`: 512 px, 256 on
Fast; blades, grain and pebbles, rock strata and concrete in its four channels), read once every 5 m and, for broad
variation, at a 47 m scale, so it is sharp at your feet and the tiling never shows from the air; where two materials
meet the grain decides which wins, so a track's edge is a crisp ragged line of pebbles and tufts rather than a fade.
Every corner of the ground carries a baked shade: darker in hollows and where a hill or cliff stands between it and
the sun. Pretty reads the 47 m scale from the texture, adds a finer layer of detail, strata mapped from both sides
on cliffs and wind in the grass (six reads a pixel, as many as the old Pretty ground, one of them filtered at a
slant); Fast reads two textures a pixel (the old ground read one) and takes its broad variation from a value stored
at each corner of the ground. Water (`waterGeo`): the sea and the reservoir are sheets whose colour and clearness
are set at each corner from the depth under them (clear turquoise shallows, solid blue further out). Scatter
(`scatterLand`): grass tufts where the ground is grass (4,400 on Pretty, 1,600 on Fast, 1,200 on phones; they shrink
away between 40 and 65 m) and small stones (420, or 150), two instanced meshes, neither solid.

**Cost,** at the same five views before and after: draw calls are up by one to four (Pretty 18–32 before, 20–35
after; Fast 8–22 before, 9–24 after: the ground is still one mesh, the sea and the reservoir replace the sea and its
shallow ring, tufts and stones add two); triangles went from 55–84 thousand to 84–114 thousand on Pretty and from
51–80 thousand to 64–94 thousand on Fast (the ground's own 37 thousand are unchanged; the rest is tufts, stones and
a few more trees); the ground's textures went from about 21 MB of graphics memory to 7 MB on a computer and from 5.3
MB to 1.8 MB on Fast and phones. Frame times could only be measured in software drawing, where they were too noisy
to rank (between the same and half as long again in both looks), so try it on a real school laptop before trusting
it. Nothing new runs every frame except height lookups (one grid read and a few multiplies each) and the wind's
clock; a 150 m ray over the land costs about 8 millionths of a second (6 before).

**Builds on slopes:** the grid stays level, at multiples of 4 m, so builds still line up with buildings and each
other. A wall must show at least 1.5 m above the highest land along it, and where its foot is above the land a skirt
of darker planks fills the gap down to the ground (`skirtOf`, `skirtIM`: part of the same solid, one more draw call
while any exist); a floor may not be more than 0.3 m under the land at the highest point of its cell; a ramp's top
must stand 0.5 m clear of the land, its foot may run into the hillside and you walk onto it where it comes out;
nothing may be more than 8 levels above the land under it (`landOk`). `playerBuildSpec()` and the bots take the
lowest level that passes (`landFit`), so a piece is never placed underground; on a place's pad the levels are what
they always were. The rule that a piece isn't built where it would trap someone is unchanged and counts the skirt.
Every browser has the same land, so everyone agrees which pieces are allowed and nothing new is sent.

**Builds on roofs, indoors and upstairs (December 2026, map version 7):** a skirt used to run from any raised wall down to
the bare land. On a roof that went through the whole building, so 99% of rooftop walls and every upstairs one were refused,
and a second-storey wall sealed the door cut in the wall below it. Now only the lowest wall the land allows has a skirt: none
where a wall could stand one level below (`skirtOf`, foot `LOW`, 1.5 m, or more above the land). That asks the land and never
what is built, so a broken lower wall leaves a hole and a late joiner gets the same builds. A wall is stopped only by what
stands between 1.5 m and 3.65 m above its foot and more than 0.3 m from its ends: it may cross a crate or a roof's edge, run
into a ceiling and end inside a building's outer wall. A ramp may go over something low that stays under its slope
(`rampClears`), not over a crate that would block its foot. Nothing up to 1.3 m across (a trunk, a post) stops any build. A
building's own walls still do. Walls are drawn 2 cm low so their tops don't show through the floor above. A page on version 6
doesn't share matches with one on 7.

**Which ramp you get (December 2026):** `playerBuildSpec` only picks the piece, so none of this is a rule and the map version
stays. On a ramp already (`rampUnderfoot`), the next one joins its top. It used to round your height down when you were low on a
ramp, so running up also built a ramp a level too low at every step, at double the scrap. From the bare ground, `rampMeets`
walks ahead over the land and asks whether you would end up on the ramp (a foot more than a step up, one over your head and a
cliff all say no); if not, `rampNear` looks for one you would: the one leading up to that foot, or the next one up the hill.
What is left out of reach is mostly cliffs, and land where every lower ramp would be buried (`landOk`).

**Bots on the land:** `buildNav()` cuts the island into 4 m cells and closes the ones that are cliff, inside a
building, or filled by a boulder, the dam's wall or the foot of a stair; when the straight line to a goal crosses a
closed cell (`landClear`), `landPath()` finds a way round (A*, run only when a bot picks a goal) and hands back a
few corners to walk through. Deep water costs three times as much as land and high ground a little less than low; of
two places to wander to, a bot usually takes the higher. Held up by a trunk or a corner, a bot steps to one side,
then the other, before giving up. In stepped bots-only matches (tests only: `__dz.step`, `STUCK_LOG`) no bot gave up
on a goal.

**Bots indoors (on the island, in practice and online, `inOn`):** `inPath()` looks for a way through one building over a 2 m grid (A*). Every
step is tried with the rules a body moves by (`inWalk`: walls, stairs, headroom, one jump over a low wall, a drop to the floor
below), so what it finds can be walked. Steps are remembered (`inN`), worked out a few at a time while the bots are on the plane
(`inWarm`), and forgotten round a piece of the map or a build that breaks or goes up (`inTouch`). A building's balconies and
landings count as part of it (`inBld`). With no way there, the bot leaves that thing alone for 25 s. Caught indoors it looks for a
way again (`inAgain`); out on the land it first breaks the build in its way, as ever, or a row of walls in front of a door keeps
bots out for good. When a boulder stands before the only door (the building at x 100-108, z 192-200) no step starts there: the bot goes up to
the door the old way, breaks what is in it, and the look begins just inside. Bots reach for a chest only from its own floor (the
check used to be flat, and a roof over a chest was no roof). A bot sticks to the loot it
is going for unless something else is a good deal nearer, and with the storm about to move it stays well inside the next circle:
both used to have it turning round on the spot. Over whole matches of 11 bots, the time spent stuck went from 24% (8 matches) to
about 0.2% (26 matches; none at all in the last 8). They also find more guns, so matches with bots are a bit harder. Online (Duos and Trios) only
the host's browser works this out, as with everything bots do, and nothing about it is sent: the others get the bots' positions as ever. When the
host leaves, the next one starts looking afresh.

**Maps:** `buildMapBg` draws the minimap and the big map from the land itself: sea by depth, sand, grass that pales
with height, rock on steep faces, tracks and paving from the control map, lit from the north-west so slopes read,
and a darker line every 4 m of height. To change the land: edit `designH` or `PADS` (keep every pad a multiple of 4
m), check that no cliff cuts a place off, then raise `MAPV`.

**Buildings (November 2026, still map version 5):** every building, the props round them and the light they stand in
were remade, without changing what is solid. `house()` makes exactly the boxes it always did, in the same order, so
the 1,185 breakable pieces keep their numbers, sizes and neighbours, and stairs, doors, loot spots and the bots'
paths are where they were (checked with a fingerprint of every box, piece, ramp, loot spot and nav cell before and
after; a page from before the change and a new one play in the same room and break the same pieces). What changed is
what is drawn. Each building has a style (`KS`: barn, farmhouse, hut, mall, pump, motel, office, mine, cabin, shed;
pass `st` to `house()`): an outer and an inner wall surface, trim, a plinth, corners (boards, log ends, steel angles
or concrete pilasters), window and door frames with sills, the door (a sliding barn pair, a leaf folded back against
the wall, a steel leaf with a hazard band, or none), shutters, flower boxes, a canopy or porch roof over doors, the
roof edge (eaves on rafter ends, a stepped cornice, or a fascia with a neon tube), a capped parapet, the roof,
floors, a floor laid on the ground indoors, ceilings and skirting. `kitWall()` adds all of that to a wall cell
inside the cell's own `brk()`, so it breaks with the cell and nothing is left hanging; a building can add its own
extras per wall cell (`x`), roof cell (`rx`) and floor cell (`fx`): the barn's hatch, hoist, beams and vents, the
mall's name, skylights, coolers and strip lights, the hut's cooler and dish, the pump house's risers, the office's
and motel's signs, the cabins' chimney breasts. The drawing tools: `kb()` (a detail box: drawn only, never solid,
only the faces asked for), `wk()` (the same in a wall's own terms: along it, up, out from its face), `deco()` (any
other shape, turned any way), `sign()` (raised block letters from a small dot font, `FONT`, drawn cell by cell so
each letter breaks with its piece of wall), `lampPost()` and `bays()`; `FK` makes `sbox()` draw its box with a
different surface on each face, and `NOVIS` makes it count toward its piece's size without being drawn (the kit
draws it instead). Detail drawn while `DECO` is set, and everything from `kb()`, doesn't count toward a piece's
size, because that size decides which pieces touch and hold each other up. To add detail: draw it with these inside
the piece's `brk()` and never call `solid()`; keep anything that isn't solid thin, low (under about 0.4 m), flat
against a wall or above head height, so nobody can hide inside something shots pass through. Anything that changes a
solid box, a doorway, a stair or the number or order of pieces needs `MAPV` raised.

**Surfaces** (`KIT_TEX`, `TX`): one array texture with eighteen layers, each a 2 m tile drawn in code at load
(upright boards, clapboard, brick, stucco, corrugated sheet, cast concrete, shingles, logs, floor tiles, roofing
felt, glass, riveted panels, straw, stone blocks, hazard stripes, and since the audit natural rock (redrawn December
2026: faint beds, a few cracks between cells, pale lichen) for `rock()`, bark for trunks and small overlapping
leaves for canopies and bushes, `TX.RK`, `TX.BK`, `TX.LV`), laid on in metres from each face's own position, so a
plank or a brick is the same size on every wall (128 pixels a metre; 64 on phones). A layer is a pale pattern tinted
by the wall's paint (its vertex colour), except where its alpha is 0, where it keeps its own colour (mortar, nail
heads, stripes). The island's chunks carry one more attribute, `dzA`: the layer, the height above the foot of the
thing (the shader darkens and dirties the bottom metre or so of every wall, post and trunk) and how far indoors a
face is (indoor faces are dimmer, more so on Fast, which has no shadows to do it). Each building has its own slight
colour cast (`TINT`). It needs WebGL 2; without it the island keeps plain paint. One texture read a pixel on both
looks, and no new passes.

**Stairs, railings, props:** the map's stairs are drawn as sixteen steps over a soffit (what is walked on is still
the smooth ramp); railings are panels with a cap rail and a post; cars and the farm's tractor are whole vehicles
from `shapes.js` (panels, glass, arches, wheels, lights) round the same solid boxes; crates are banded planks and
bales are straw; the motel has loungers, a tiled pool with lane lines and a ladder and its name in raised letters
with neon round it; the plaza's planters have a timber seat round the rim and its cars stand in painted bays under
lamp posts (drawn only: a pole is 12 cm thick); the silo is ribbed and hooped with a ladder; the tower has white
bands, cross braces above the first floor and a mast with drums, panels and a beacon; the dam is cast concrete with
sluice gates, its name and lamps along the walkway; the sawmill stands on stone pads under a tin roof on rafters,
with plank stacks and stumps; shards stand out of the fallen star.

**Broken edges:** a wall, floor, roof or railing piece that breaks no longer leaves a clean hole: the pieces still
standing round it keep a few jagged stubs of it where it joined them, and a wall that stood on the ground leaves
rubble along its foot (`shardsFor`, one instanced mesh, `shardIM`, up to 1,200 stubs, a draw call only while
something is broken). Stubs are drawn only; a stub goes when the piece it hangs on goes (`shardsOff`); which stubs
exist depends only on what is broken, so everyone sees the same and a late joiner gets them from the broken list.

**Light:** the sun is where it was (a roof, the two sunlit sides and the two shaded sides of a building are
different tones); the fill light's ground colour is pale stone instead of grass green and a little stronger (0.58,
ambient 0.11), so walls in shade keep their own colour instead of going olive. Shadows (Pretty) are unchanged and
sit under the new eaves, canopies, sills and the balcony; the darker foot round every building on the ground was
already there.

**Cost,** at five views, before and after: draw calls are unchanged (16–25 on Pretty, 16–24 on Fast, not counting
the shadow pass, which draws the chunks near you again); triangles went from 96–111 thousand to 121–150 thousand on
Pretty and from 79–94 thousand to 99–125 thousand on Fast (Fast, as set when the page loads, and phones leave out
the kit's smallest pieces, `KLITE`); the chunks' vertices went from 109 thousand to 224 thousand (about 4 MB to 11
MB of graphics memory with the new attribute); the surfaces add one texture of 5.2 MB (1.3 MB on phones). Frame
times could not be measured here (software drawing), so try it on a real school laptop and a phone. Not done: a
simpler version of far buildings (the island is 240 m across and already 16 meshes), filmic tone mapping and sRGB
output (they would change every colour in the game, guns and characters included), ambient occlusion and bloom
passes, glass in windows (windows stay open holes because shots pass through them), pitched roofs (roofs are walked
on), benches and big roof clutter such as tanks (they would need new solid boxes, which needs a new map version).

**Building and editing (November 2026, map version 6):** building was a copy of Backrooms 1v1–4v4's from the start
(the same placing from your own cell and the way you face, the same 0.09 s build clock, so holding Place while you
move or turn puts up about ten pieces a second, the same ghost and sounds), and it now has Backrooms' editing too,
on Battle Royale's own pieces, so there is still one build system. Also carried over: a new piece pops in from 0.82
of its size in about a ninth of a second (`piecesTick`; not with reduced motion); the ghost shows what you will get,
a wall's skirt included (it used to show only the 4 m box, which floats above a slope); every piece knows who built
it (`owner`: a player's id, a Practice bot's, `me` in Practice). Kept from Battle Royale: 10 scrap a piece (an edit
is free), the land rules and skirts, the rule that a piece isn't built where it would trap someone, the 4 m grid,
health and the three shades, build mode and the hotbar.

**Editing:** aim at a wall, floor or ramp you built from within 6 m (`EDIT_RANGE`) and press Edit (H, `edit` in the
key settings, because G is Open / Take here and T is the chat; G does it too when nothing is in reach to open or
take; on a touch screen an Edit button appears while the crosshair is on a build of yours): the piece turns into a
grid of tiles, 3 × 3 on a wall and 2 × 2 on a floor or a ramp (a ramp's are its low and high halves, left and
right). It works as in Backrooms (one copy of the code, see there): **Edit on release** is a setting, on by default,
in the menu next to the faces switch and on the pause screen (`driftfall:editOnRelease`): hold Edit (or G when it is
doing the editing), the tiles the crosshair sweeps across are picked, and letting go confirms; a quick tap leaves
the grid open, and then (or with the setting off) Fire opens or closes the tile under the crosshair and Edit again
confirms. Reload resets the piece to whole and Aim cancels; the touch buttons read Tile, Done, Reset and Cancel
meanwhile, and a finger put down on the grid picks the tiles it touches, so on a phone you hold Edit, drag the other
thumb over the tiles and let go. The line of help names the shape and spells everything out until your first
confirmed edit (`driftfall:editHelp`); targeting is as generous as Backrooms' (`edTileAt`, `EDIT_FAN`), and your own
body is hidden while the grid is up. At least one tile has to stay. Nothing changes until you confirm, and then the
new shape is there at once (it used to land 0.4 s later); you can't shoot while the grid is up, and a Fire still
held from picking tiles doesn't fire until it's let go. Battle Royale has no teams, so your side is you: the only
builds you can edit are the ones you placed, never another player's or a bot's. Picking a slot, the crowbar or a
build piece, opening the big map, being knocked out or going more than 10 m away closes the grid and changes
nothing.

**Shapes:** a piece's shape is `ed`, one bit per tile cut out (tile (u,v) is bit `v*n+u`; 0 is the whole piece),
with Backrooms' own `ED_N`, `edRects` and `pieceShape`: the tiles left are joined into as few rectangles as it
takes, and each rectangle is one ordinary box in the spatial hash, or for a ramp one ordinary ramp sheet with a
smaller footprint, so there is no second collision system: you walk through a door and shoot through a window
because no box is there. For that, every ramp (the map's stairs too) is now a sheet with a footprint `ax0`…`az1` and
a range `t0`…`t1` up its slope (`addRamp` gives the map's the whole cell), and `rampH`, `rampUnder`, `rayRamp` and
the ceiling test in `moveEntity` read those instead of assuming the cell; a whole piece is the one box or sheet it
always was. A wall's skirt is not part of the grid: under an edited wall it is a box of its own, the full width,
from the land up to the wall's foot, so a door cut where the land is lower has a sill (walked over if it is under
0.6 m, jumped onto if it is more). The trap rule covers edits: tiles are not put back onto someone in this browser
who can't simply be nudged clear (`wouldTrap`; you are told someone is in the way), and a door put back with you
standing in it moves you out.

**Drawing:** whole pieces stay in the three instanced meshes; an edited piece's rectangles are unit boxes in one
more instanced mesh shared by every edited piece of every kind (`partIM`, `partsOf`; each box's window of the plank
texture is a per-instance attribute, `uvw`, so the planks run on across a cut), which makes thirty edited pieces one
draw call, not thirty (measured: 36 calls with thirty whole pieces in view, 34 with the same thirty edited, the
three kinds' own meshes then being empty); the grid you see while editing is three more, in place of the piece, and
only on your screen.

**Online:** an edit travels as the build event for that spot again with `ed` and `n` added (`n` counts the piece's
edits, so an older shape never replaces a newer one), and is taken only from the player who built the piece. The
host's node also carries `bd: {m, s}`, the builds standing, nine characters a piece (kind and direction, x, z,
level, `ed`, `n`, and the builder as a place in the roster; `buildList`), written again at most every two seconds. The
game relay takes 4 KB in one message, so after 370 pieces the list goes on in `bd2`, `bd3`… (`BD_PART`, put together
by `buildParts`; a page from before the parts reads only the first 370). A late joiner gets every piece in its shape from it, and a page that missed a build or an edit catches up
(`applyBuilds`). A page never removes a piece because of the list (a build the host itself missed stays missing for
the host), and doesn't put back one it saw break in the last 8 s. A page from before this would keep the whole piece
where a door was cut, and the two would disagree about what is solid, so the map version went to 6: older pages are
kept out of new matches and told to reload, the usual way.

**Bots** don't edit. They see and shoot through openings only (their sight line and their shots are the game's
rays), walk through a door that is in their way, and break the part of a build that holds them, looking at head and
shin height as well as chest height (`botBreak`), since an edited piece can hold a body by its top or its bottom
alone. A bot that slides to and fro along a line of builds for two seconds without getting nearer its goal now
breaks through it (stepping aside never came to a stop, so it never counted as stuck; that was so before editing
too).

**Checked** with the game's own movement and shots against the tiles themselves: on flat ground every one of the 511
wall shapes both ways round (275,940 shots straight and slanted through every tile from both sides, 14,308 walks,
840,000 moves of thrown and jumping bodies at 60, 30 and 20 frames a second), all 15 floor shapes and all 15 ramp
shapes in all four directions; on slopes 14 walls with skirts of 0.5 to 3.7 m in 20 shapes each (shots at every tile
and at the skirt, 1.7 million moves, doors walked through where the land allows and stopped by the sill where it
doesn't), and 8 floors and 8 ramps in every shape; whole pieces compared number for number with the page before (37
pieces on flat and sloping ground, 444,000 moves and 11,100 rays, all identical). Weak or not done: the first wall
on rising ground can still show as little as 1.5 m above it (the land rule from map version 5 was left alone); you
still start with 30 scrap, three pieces, so a build fight needs the crowbar first; a body that another player's build lands on can still be left inside it (as before:
only this browser's own builds and edits are refused).

**Spanish (November 2026):** the whole game has Spanish through `../lang.js` (switch in the menu's settings and the
pause menu), with Battle Royale's words in `drop-zone/es.js`; the menus, lobby, results, Creative tools, Face and
Locker are translated by lang.js, while the HUD, banner and kill feed are `data-noi18n` and put their words through
`T()` (an exact lookup in es.js's list, cheap enough for every frame), and player names, room codes and place names
are never translated, nothing translated is sent, and a weapon's rarity is written out per weapon in es.js because
Spanish adjectives agree with the noun (`'Rare Pump Shotgun'`), with an extra shorter word (`'Shotgun (tight)'`) for
the narrowest phone slots.

**Two controls lists (December 2026):** the menu's Controls has one list for a touch screen (`dl.keys.tOnly`, the names on the buttons) and
one for keys (`dl.keys.kbOnly`). When a control changes, change both.

**Keys that never stick.** A Mac doesn't send the `keyup` of a letter or arrow pressed while Cmd is down, so letting go of Cmd lets go of
every held key too (`keys.clear()` in `index.html`), the same as leaving the window does.
