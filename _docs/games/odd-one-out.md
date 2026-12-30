# Props vs Hunters

`e63334287a3deaa3/odd-one-out/` · [All notes](../../README.md)

Props vs Hunters (formerly Odd One Out; Back Room), Props vs Hunters (prop hunt) for up to 16 players (Three.js,
Firebase Realtime Database rooms under `rooms/ph-…`, same project and rules as Rumble Karts; Quick match uses
`rooms/ph-pub-1` to `ph-pub-4`; invite links go through the home page as `#ph-<code>`). Props aim at an object and
turn into an exact copy of it; hunters wait in a closed room during the hide time, then hunt with a hitscan rifle,
and a shot that hits a real object is free by default (the host can switch a 3 or 5 HP penalty on in the lobby:
`pen` in the settings; a penalty saved by an older page is ignored unless the host picked it again,
`oddone-hostpen`). Props move by size, the smaller the slower, and by enough to feel: from 2.4 m a second for a soda
cup through about 3.05 for a letter block, 3.7 for a cardboard box (what everyone starts as) and 4.05 for a bench to
4.6 for a tall plant and 4.65 for a sofa (`speed` where each object type is defined: 4 + 0.9 × log10(volume / 0.3),
kept between 2.4 and 4.7; until December 2026 it only ran from 3.0 to 4.3, and before November 2026 it was the other
way round; the hunter runs at 5.2), so the hard-to-spot small ones can't also outrun anyone; health also goes by
size (40 to 200) unless the host sets All 100.

**Small disguises have a fair hit box** (December 2026; a soda cup is 10 cm across and was close to impossible to
shoot): an object type whose box is smaller than a half-metre cube (`HIT_MIN`; everything from the soda cup up to
the TV box) also keeps `hit`, its own box grown about its middle to at least 0.5 m wide, deep and tall. A shot that
hasn't landed on a player's real shape still hits the first small disguised player whose `hit` box it passes through
before it lands on anything, as long as nothing stands between that stretch of the shot and the player (`fairHit`,
called by `fire` and by the practice hunters' `botShot`): walls, floors, furniture and real objects block it, so
nobody is hit through a wall, a shelf or a table top, and the sparks and the tracer end on the object itself. A shot
that lands on a real object standing inside a small player's box therefore counts as a hit on the player, not as a
wrong shot. Bigger types have no `hit` box and are still hit exactly where they are drawn, real objects never have
one, and collisions, the camera, what you can turn into and where you fit are untouched. Hits are still judged on
the shooter's page and sent as the same totals (`hd`), so nothing in the room data changed; a page opened before the
change just keeps judging its own shots the old way until it is reloaded. A match is 3 to 10 rounds and the hunters
are picked so everyone takes turns (`newRound`, by how often each player has hunted, `hn`). Every object you can
turn into is a type in `buildProps` (`defProp(id, name, parts)`, where parts are plain Three.js shapes merged into
one geometry per material, with the origin in the middle of the base and the front facing +z); since December 2026
those shapes are only what shots, sizes and boxes are worked out from, and what is seen comes from `props.js` (see
Models below); a map draws its copies of a type as instanced meshes (`buildInstances`) and a disguised player draws
the very same geometries and materials (`propModel`), so the two can't be told apart, and both use the type's own
box for collisions and shots. Health scales with the type's size (40 to 200) unless the host picks All 100. To add a
type, add a `defProp` line (and `{elig: false}` for things players shouldn't turn into); to add a map, write a
`build…` function with the `Builder` helpers (`box` for walls and fixed furniture, `at` for turned furniture,
`place(id, x, z, yaw, y)` for turnable objects, `kit` for walls with doors, floors, ceilings and lights,
`hunterRoom` for the waiting room outside the map) and add it to `MAPS`; keep every placed object where a player can
walk up to it.

**Leaving the app on a phone (December 2026):** in solo play, going out of the app opens the pause menu, so a call never costs
a game. Online play never pauses. While paused in practice `now()` stands still, so the clock on screen does too.

**Maps** (`MAPS`, in the order the Map switches show them): Starlight Galleria (a shopping mall; short name Mall),
Willow Lane (a house with a garage and a yard; House), Brightside Office (Office) and, since December 2026, Kapok
Creek (an expedition camp in a rainforest clearing; Jungle) and Comet Clipper (a starship; Ship). The practice
switch on the menu and the host's switch in the lobby are built from `MAPS` with each map's `short` name, and each
stretches across a row of its own (`.opt.wide` on the menu, `.full` in the lobby's settings), so a new map needs no
markup; Rotate goes through them all. A round only carries the map's place in that list (`map`), so a page opened
before a map was added can't build it: it keeps the number inside the maps it knows, shows the last of those
instead, and goes on drawing a player who has turned into an object type it doesn't know as whatever they were
before, until it is reloaded. Object types that belong to one map are defined beside it, in a function run once just
before `MAPS` (`jungleProps`, `shipProps`), and a map can paint its own sky by giving `skyDraw` to `B.finish`
(otherwise it gets the usual day sky from its `skyCols`).

**Kapok Creek (December 2026):** an expedition's base camp in a rainforest clearing (`buildJungle`, with its object
types in `jungleProps`, both in the block headed `map 4: the rainforest`), 52 × 40 m and the first map that is out
of doors. The hunters start at the trailhead gate in the north. Base camp is in the middle (three tents, a fire
ring, a signpost, a supply dump and a cloth-roofed mess tent); round it are a kapok grove with buttress roots, a
rock tunnel, a mushroom hollow with a pool, a creek and a waterfall, stone ruins (a court of columns and a roofed
chamber with an altar), a two-room field lab with a back lane and a yard, and a river bank with a dock and two
canoes. It has 430 placed objects of 44 types, 18 of them its own (ids start with `jg`, from a pebble pile, a bunch
of bananas and a camp lantern to a mossy boulder, a clay urn and a stone idol). Everything the map adds is in its
block and starts with `jg` (its painters are `P.jg…`, and its sky, `jgSky`, goes to `B.finish` as `skyDraw`);
nothing in it moves, adds a light or runs every frame. The edge is a 7.5 m wall of jungle on three sides (`mass`,
which makes `wall` boxes) and, along the line of floats in the river, an unseen wall of the same height that shots
pass through (`hide` with `noRay`). Out of doors the height limit comes from `outLid` (1.35 m; the tallest thing
outdoors that may be stood on is 1.3 m); the tunnel, the mess tent, the chamber and the lab are indoor areas with
ceilings of their own. It draws fewer triangles than the Starlight Galleria (about 114 draw calls and 126,000
triangles a frame on High before shadows, against 131 and 158,000, both before the new models; see Models below),
yet under a software renderer it took about a tenth more frame time on High (up to about a third more in its widest
views) and the same on Low, and its first build takes about twice as long. It has not been timed on a real graphics
card. Rules it was laid out by, worth keeping when editing it: anything low and narrow that is not furniture (a
root, a post, a broken wall) carries on up as an unseen wall to 2.7 m (`above`), so no long shape can come down
astride it; the back of the lab's shelves is closed by an unseen wall; the piece of wall over each of the hut's
doorways is only drawn (`hutWall` builds the stretches between doorways) and the giant mushroom caps are `fix`,
because a place counts as inside a wall when a point 30 cm above the feet is in a wall box; its own object types are
centred on their own middle (`jgDef`); and most objects that stand close to a wall were put at a distance that no
object type only just fits (the odd centimetres in the `put` lines), which mattered until the game got `wallStop`
(see Walls have the last word below) and no longer does. Two places were laid out again after the wall test (below)
found a body it could not get back out of them: the lab's two filing cabinets now stand against the wall and each
other (a monitor wedged itself for good in the 5 cm they stood off the wall), and the two tall plants behind the lab
stand in the corner against both walls and each other (a crate squeezed in behind them could not get out).

**Comet Clipper (December 2026):** the inside of a small, friendly starship (`buildShip`, with its object types in
`shipProps`, both in the block headed `map 5: the spaceship`), 56 × 36 m and all indoors: a ring corridor 3.5 m wide
round the mess hall and galley, with the cargo hold and the greenhouse to the north, the airlock (where the hunters
start), the sick bay and the bunks to the south, the drive room with its reactor to the west and the flight deck
with its wide viewport to the east. Ceilings are 3.2 m, and 4.6 m in the drive room and the cargo hold. It has 431
placed objects of 58 types, 18 of them its own (ids start with `sp`, from an energy cell and a space helmet to a
helper bot, a freight pod and a spare spacesuit), which, with Kapok Creek's, brings the game to 95 types. Everything
the map adds is in its block, and every name, material key and type id there starts with `sp`. Hull panels, floors
and ceilings are ordinary tiling materials on `Builder` boxes; everything else that is fixed (door frames, trims,
furniture, machines, the reactor, the freight containers) is painted from one atlas (`spProps`: colour swatches plus
small painted regions), collected in a few layers (`spLayer`) and added as one mesh per layer, with collisions from
separate invisible `Builder` boxes. Lights and screens come from a second small atlas (`spGlow`), viewports from
`spView`, and signs and floor markings from `spDecal`. Space is never a hole in the hull: every viewport and the
mess hall's skylight is an unlit picture, and the map paints its own sky (`skyDraw`: stars, a nebula and a ringed
planet), which is only seen from outside. It adds no lights. It costs about the same to draw as the Starlight
Galleria (about 124 draw calls and 151,000 triangles a frame on High before shadows, against 131 and 158,000, and
within a few percent of its frame time on High and on Low under a software renderer); its first build takes about
half as long again, because it paints all of its own surfaces. Rules it was laid out by, worth keeping when editing
it: nothing solid has space underneath it (a body that gets under an overhang is pushed out through the nearest
side, which can be a wall); fixed furniture is `fix`, and only what reaches the ceiling is `wall`; each area has one
tall fixed piece, so the area's height limit sits above the things on its counters; and long object types (benches,
the sofa) stand clear of thin shared walls, because a bot hides an object's length from the one it copies, in any
direction, without looking for a wall between (`planHide`), and would otherwise sometimes pick a spot on the far
side of the wall (it still does now and then: about 0.3% of picks on this map, every one of them a bench). Two
places were laid out again after the wall test (below) found a body it could not get back out of them: the two tall
plants in the greenhouse's corner now touch both walls and each other (a suitcase wedged itself for good with one
end between the plants and the other between them and the wall), and the cargo hold's two barrels stand side by side
clear of the crates in its corner (one beside the crates closed the corner into a pocket that a planter, squeezed
in, could not leave). Bullets and sight lines pass the reactor's rail; only the reactor itself stops them.

**Walls have the last word, and long bodies slide (every map, December 2026):** `pushOut` moves a body out of walls
first and out of furniture and objects last, so where a body did not quite fit between an object and a wall the
object won and held the body's middle in the wall, which counts as out of bounds, and at a low frame rate the next
step could carry it out of the wall's far side. A body that stepped up onto a box under a shelf it then did not fit
under, or a small one that jumped in under an object standing on a crate, was thrown out of that thing's nearest
side, wall or no wall. Willow Lane and Brightside Office had hundreds of such places and Comet Clipper a few. Now
`moveEnt` checks every step (`wallStop`): if the straight line from where the body's middle was to where `pushOut`
left it enters a wall or fence that the middle was not already inside, the body stops 2 mm short of that face and
keeps the part of the move that runs along the wall, so it slides instead of sticking (a wall counts at every height
where it pushes a body, its top included; a body that is somehow inside one is still let out). That check comes
before the long body's own (`spineHit`: the line through a sofa's or a bench's circles may not cross anything),
because an object can push a long body flat against a wall with that line just inside it, and checked first, that
held the body there for good. The long body's check changed with it. A step that would take the line across
something used to be lost whole, every time, so a sofa squeezed between two things (one pushing it, its line against
the other) froze there for good; now it keeps the part of the step that runs along one axis (z, else x) when that
crosses nothing new and enters no wall, and loses the step only otherwise, so it slides along what it cannot cross.
And what the line already crossed before a step (a shelf the body got under, another player who walked into it) no
longer holds it in place, only crossing something more does (`spineHit`'s `skip`). Turning and changing form are as
strict as they were (`overlapping`). So a map needs no layout rule to keep players out of its walls. The check to
run on a new or edited map, or after touching this code: let every object type on the map, and a hunter, wander and
jump for six seconds round each thing that stands within 65 cm of a wall, at 20 and at 30 frames a second, and count
the frames the game calls out of bounds while standing, the passes through a thin wall, and the runs that end with
the body unable to get away (eight directions tried for 0.4 s each, walking and jumping, without turning). Before
and after this change that gave, over about 297,000 runs and 45 million steps on the five maps: Willow Lane 200
frames out of bounds and 400 passes, then none; Brightside Office 267 and 375, then none; Comet Clipper 33 and 2,
then none; Starlight Galleria and Kapok Creek none either time; and 25 runs that ended stuck before against 5 after
(with twenty-second runs, 148 million steps: 1,329 frames and 1,767 passes before, none after, and 30 runs that
ended stuck against 13, eight of those in one corner of Willow Lane). Still true afterwards: a body can be held
where it does not fit, between an object and two walls or between objects, without being out of bounds. Turning or a
jump gets most of them out (every one the test left stuck on Kapok Creek, Comet Clipper and in Brightside Office got
away when tried for longer or after turning), but a few places hold a body for good, as they did before: found so
far, a bench beside the floor lamp at about x 29.2, z 40.1 in Starlight Galleria, and a paint can behind the floor
lamp in the corner of Willow Lane's living room (x 11.8, z 19.8), which got out only by jumping at 20 frames a
second. And `oobAt` looks 30 cm above the feet, so a small body whose head touches the piece of wall over a doorway
counts as in a wall for the moment it is up there. Like Chromaflage, everything travels through each player's own
node at `rooms/ph-<code>/players/<uid>`, because the shared rules expect `n, c, x, z, h, ts` there and refuse other
paths for new prefixes: position and look (`y`, `p` aim pitch, `d` the type you've turned into), the last shot
(`sh`, for tracers), running hit totals for the round (`hd`: `round|uid:hits,…|hits on real objects|session`, where
the session is when that browser joined, so a reload starts the totals again) and, from the host, the round state as
JSON in `rs` with host number `he`. The host (newest host number, else whoever has been in the room longest, and
only once the room's players have loaded) runs the phases (`lobby`, `hide`, `hunt`, `end`, `over`) and works out
health from the hit totals, checking them loosely (the shooter must be a living hunter, the target a living prop
within 90 m, and no more hits than the rifle could fire); if it leaves, the next player carries on from the last
round state it saw. Every page notes which hit totals had been reported when that state came (`noteHits`, `G.hdAt`): the
new host takes those as counted and counts everything reported since, so shots fired while nobody was host still land,
once. A page picks a host and runs the round only while
it is in touch with the database (`Net.inTouch`: something it sent was answered in the last 8 s). Somebody whose phone
locks, drops or reloads still counts as in the round for 15 s (`gone`, `AWAY_MS`); **Leave** writes `bye: 1` just
before the entry goes, and that counts at once. A page the browser puts aside and shows again (Back, Forward) reloads,
with its room filled in on the menu. Each browser reports its own hits, so it isn't
cheat-proof. Anything read from another player's node is untrusted: a round state is rebuilt by `sanitizeRS` (only
the fields the page uses, numbers clamped, player and prop ids checked; match settings kept in range by `cleanSet`),
so a new field in the round state has to be added there too, and anything from a node that goes into the page as
HTML must be escaped (`esc`) or turned into a number first. The round state goes out whole every time it changes
(1-2 KB with 16 players) and during a hunt it changes with every hit, so the host coalesces hit-driven changes
(health `hf`, eliminations `el`, finds `k`) to at most 4 publishes a second (`Net.rsDue`; a new phase or round goes
straight away); the shape of `rs` is unchanged, so old and new hosts and guests mix freely. A tab in the background
keeps its node fresh (and, if it's the host, the round moving) with a one-second timer; a player whose page stops
altogether stops counting after 12 s but stays drawn where it was for up to a minute. Sounds a hiding prop makes go
through `propSfx`, which keeps them from hunters in the waiting room. Pings are worked out on every screen from the
hunt's start time (every 10–30 s, every 10 s in the last minute) and play from each prop's position. Points: 100 per
prop found, 10 per 15 s survived, 150 for surviving the round and 50 to everyone on the winning team. Late joiners
watch the hunters until the next round; players who are out watch their own team (← →, or tap Next). Practice: Hunt
practice against prop bots that copy an object standing in a group and park beside its twins, and Hide practice
against hunter bots that notice movement, things out of place and pings (and now and then shoot a real object).
A prop bot that is hit sometimes runs to a new hiding place; on Normal it looks at up to eight (`fleeSpot`) and takes
one whose way there keeps clear of the hunter, so it seldom runs right past the gun. On Easy and Hard it takes the first it thinks of.
Settings, name and keys are saved only in the browser (`oddone-…` and `keybinds:odd-one-out`). Parties can launch it
(its row in `GAMES` in `party.js`). **Controllers** (`PAD`, through [controls.js](../site/controls.md)): sticks walk and look, and each button does its nearest
job in each role: RT becomes what you aim at or shoots, LT locks your rotation or aims, X lines you up or reloads, LB and RB turn you or change
who you watch, Y is ready or skips the wait, View shows the scores while held. In the online lobby you can walk about, so View hands the
stick to the lobby panel (`padLobby`) and B hands it back. The hints under the picture name the buttons (`PAD_FOR`). On touch screens the page adds `touch` to `body`; the `body.touch` rules near
the end of the stylesheet place the HUD for phones upright or sideways (the touch buttons keep their places in their
grid by hiding with `visibility`, see `updateTouch`). `#board` sits in the HUD, whose text is white, so it sets its own
dark text. On a screen under 480 px tall the result's buttons stick to the bottom while the table scrolls. A test hook (`window.__ph`, with `advance(seconds)` to run the
game without drawing) exists only when `navigator.webdriver` is set.

**Where players may stand:** the `kit` helpers tag what they build (`kind`: `floor`, `wall`, `fence`, `ceil`;
everything else from `box` is furniture, `fix`), and `standRules` (run by `Builder.finish`) turns that into rules
every map gets for free: each ceiling is an indoor area whose height limit is the top of its tallest furniture or
object base plus 0.12 m (outdoors: 0.3 m under the lowest roof); tops of walls, fences and ceilings, anything above
its area's limit, and other players are caps (`b.cap`): `groundAt` never stands you on one and `pushOut` slides you
off it, as if it were a wall. You also can't stand where your head would be in the ceiling, ceilings only stop heads
(they never push sideways), a long form can't straddle a thin wall (`spineHit`), movement is split into steps
shorter than your radius (so a small prop on a slow laptop can't pass through a wall), and a form change (`tfCheck`,
used by you and the bots) is refused ("No room to become that here") if it would move you through anything, up onto
something higher, or out of bounds.

**Out of bounds** (`oobAt`: off the map's floor, under it, on a cap, inside a wall, or more than 0.4 m above the
height limit (`high`: a jump from the highest allowed spot is there for under half a second, so your own warning
waits 0.6 s and other screens 1 s); the hunters' waiting room only counts for hunters while the props hide): on your
own screen a one-line warning counts down from 3 and then puts you back where you last stood; everyone else draws
(and can shoot) a player whose drawn position is out of bounds at the nearest walkable floor (`nearestAllowed`); and
the host takes out anyone out of bounds for 5 s of a hunt, recording it in the round state's `ob` (kept by
`sanitizeRS`) so the feed says "was out of bounds". Older pages ignore `ob` and show such an elimination as "Someone
found …"; they don't warn their own player, but are drawn and timed out by newer pages like anyone else. Before
these rules players got onto the Willow Lane roofs (up the shed's shelves, or onto a tall disguised player beside
the house) and, as a small prop on high furniture next to an outside wall, up past the wall onto the roof (Willow
Lane and Brightside Office). For whoever adds the next map, the reachability search used to check this asserts: from
every spawn, walking, jumping (running, standing, straight up then over), jumping onto every object, fixture and
other player (a tall helper with a low one beside it, on the floor and on furniture), changing form on the spot,
beside walls and at the top of a jump, and walking into thin walls at 20 frames a second, no form reaches a wall,
fence or ceiling top, a top above the height limit, anywhere off the floor, or another player's head; every raised
spot a prop can stand on can be seen from somewhere a hunter can walk to; and 200 practice rounds with bots give no
out-of-bounds warning. Landing also counts everything passed on the way down in a frame, so a fast fall at a low
frame rate can't skip the floor, and a tab in the background sends its position once a second (so a hunter with a
hidden tab isn't left "in the waiting room" when the hunt starts).

**Graphics:** a custom tone curve (`CustomToneMapping`, patched into three's shader chunk: colours stay as painted
and only the brightest part of each channel is eased off; a filmic curve was tried and greyed the cream walls and
the sky) with a key light, fill and exposure per map, a sky dome with sun and clouds, light distance haze, glowing
ceiling lights, skirting boards, door trims, soft darkening where walls meet floors and ceilings and under
furniture, and a soft contact shadow under every object. The contact shadow is part of the object type (`t.blob`):
real objects draw theirs in one instanced mesh per map and disguised players in another (`playerBlobs`, filled just
before each render from where each player is drawn), with the same quad, material and matrix maths, so the two still
can't be told apart (checked by rendering each type both ways at every quality level and comparing the pixels: like
the objects themselves, which are drawn instanced for real ones and as plain meshes for players, they differ only by
rounding, at most a few dozen edge pixels per type). Quality (`oddone-gfx`): Low (`fast`, as the old Fast: no shadow
maps, sharpness up to 1.1, and none of the tone curve, sky dome, haze, light glow, darkening decals or contact
shadows, `applyExtras`), Medium (`med`, everything with a 1024 shadow map, up to 1.35) and High (`high`, a soft 2048
shadow map, up to 1.75, as the old Pretty). Whatever is left out is left out for real objects and disguised players
alike. With nothing saved, touch screens start on Low and computers on High, stepping down a level by themselves if
the first 4 s of play run slower than about 30 frames a second.

**The hunter** (`HG`, `hunterModel`, drawn by `hunter.js`) is a toy figure built in code: navy jumpsuit with a belt,
pouches and knee pads, laced boots, gloves, hi-vis vest with two pale bands, zip and pockets, pack with a rolled mat
and an aerial, helmet with an orange band, headset, orange goggles, and a toy blaster with a scope, a ribbed barrel
and an orange tip. It has three levels of detail by distance (about 19,900, 9,200 and 6,000 triangles; Low never
uses the first); the legs, the arms and the rifle are still separate parts because they swing, aim and kick back. It
stands on the floor (the old figure hung 36 cm above it) and is still 1.87 m to the top of the helmet, with the
muzzle where it was, so the camera, tracers and aim are unchanged; hunters are never shot at, so there is no hit box
to keep in step. On Medium and High it has its own soft contact shadow (a child of the model, not in `playerBlobs`,
which is only for disguised players). Nothing about the hunter touches the objects or the players disguised as them.

**Shots:** on Medium and High the tracer has a soft glow, the muzzle a short cone of flame and a halo, and every
shot leaves a quick pale ring where it lands; the ring is the same colour whatever was hit, so it tells nobody
anything new (the sparks were already yellow on a disguised player and still are). Low keeps the plain line and dot.

**Models (December 2026):** everything seen was redrawn in code, on top of `../chromaflage/shapes.js` (the same
shape tools, so check both games after changing that file). `props.js` (`PHLook`) draws all 95 object types,
`fixtures.js` (`PHFix`) the furniture built into the maps (counters, kitchens, shelves of books and toys, beds, the
car, desks, server racks, fountains, hedges, trees, fences, frames, the jungle's thickets and tents), and
`hunter.js` (`PHHunter`) the hunter.

**None of them changes what the game works with:** each type's old plain shapes (`t.geos`) are still what shots are
tested against and what its size, health, speed and hit box come from, a map's boxes are still the walls, and a
drawn shape fills its box to about a centimetre (furniture: a few). In `Builder` a box with
`look: [name, face, opts]` is a wall as before but is drawn by `fixtures.js` (`look: 0`: not drawn), and
`draw(name, x0, y0, z0, x1, y1, z1, face, opts)` adds a drawing with no wall. The order and number of a map's seeded
`r()` calls must stay the same, or its objects move. To check a change, compare every map's boxes, objects, floors
and a few thousand shots with the version before (they were identical).

**Detail goes by distance:** each object type has three sets of shapes (`lookOf`: `hi`, `lo` and `far`, the last
made from `lo` by `melt`, which joins points closer than an eighth of its size), and `levelOf` picks one from the
type's size, the distance, the zoom and the quality. Real objects (`showProps`) and disguised players
(`scene.onBeforeRender`) both use `levelOf`, which is what keeps them alike; never give one a rule the other hasn't
got. `showProps` also leaves out objects the camera can't see, and switches each 12 m patch of furniture between
plain and detailed shapes. Low only ever makes the plainer sets. The outline round
what a prop is aiming at pushes every point out by the same width (`outlineMat`). A type missing from `props.js`, or
replaced for Turkey Week, falls back to its old shapes.

**Loading and speed (December 2026):** the menu is up before any map is. What must not break:

- **Maps are built a step at a time.** `MAPS[i].build()` ends in `Builder.finish`, a generator, and each `yield` in it is a
  place to stop. `prepare(i)` starts a map, `work(ms)` carries on with it for a few milliseconds, `mapReady(i)` is a promise,
  `showMap(i)` puts it up in the menu when it is ready, and `loadMap(i)` puts it up now, finishing whatever is left at once.
  Everything a map decides (its `r()` calls, objects, boxes) still happens in the same order. A map's own last touches
  go in the function given to `finish(info, after)`. Pressing a practice button before the map is ready says "Getting the
  map ready…" and starts as soon as it is. Online, the next round's map is got ready during the results (`soonMap`).
- **Shaders are asked for first** (`early`): all five maps use the same 25 or so, so they are listed there and the graphics
  chip works through them while the first map is built. A new kind of material still works if it isn't on the list, it is
  only made later. `warm` then draws every new thing once, onto one dot, before a map is shown. Both lean on how three.js
  r128 works inside; check them if three.js is ever updated.
- **Nothing in a map moves**, so its matrices are worked out once and `group.updateMatrixWorld` does nothing. Anything
  added to `MAP.group` later has to set its own `matrixWorld`.
- **Shadows** (see SHADOWS in the code): the map's shadows are drawn once and kept. Each picture only puts back the places
  where players were (`mend`) and draws the players again. Set `still.ok = false` if anything changes in the map's shadows or the sun.
  Objects and disguised players cast from the same joined shape (`castOf`), always in full detail, so distance and a player's own view
  never make a disguise's shadow differ from the real thing's. A browser without WebGL 2 draws all of them every time, as before.
- **Furniture** is one mesh per material for the whole map (`Builder.fixtures`), with the list of triangles put together again
  in `showProps` when a patch comes into view or changes detail. See-through materials keep one mesh a patch.
- **Time:** `frame` counts up to 0.15 s a picture and works through it in steps of at most 0.05 s (`tick`), so the game keeps
  its speed down to about 7 pictures a second (it used to slow down under 20). Positions are still sent at most once a picture.
- **A paused practice game stops drawing** after two pictures. `fresh()` asks for another one; call it after changing anything that
  can be seen while paused.
- **Two of each shared material:** instanced copies use `copiesOf(material)`, plain meshes the material itself. One material on both
  makes three.js work its shader out again every time it goes from one to the other. Change both when changing one (as `shine` does).

Measured with hunt practice on High at 1440 x 900, without a graphics card: the menu after 0.9 s (2.9 before), the longest freeze
while loading 0.16 s (1.5), a picture 285 draw calls (504). Nothing here has been timed on a real graphics card.

**Menu backdrop:** the camera looks slowly from side to side from a spot inside the chosen map (`menu` in `MAPS`: x,
y, z, the way it faces and how far it turns) instead of circling above the roof; a new map needs a `menu` entry, or
it falls back to the old circling view.

**Turkey Week** (`../events.js`, November 15 to 26, 2026): five object types are drawn as Thanksgiving things, on
the maps and as disguises alike (`TK_PROPS` in `tkProps`, used by `defProp`): beach ball as a pumpkin, the gift
boxes as a pumpkin pie and a basket of apples, the wooden crate as a hay bale, the garden gnome as a turkey in a
pilgrim hat. Each type's box, health and speed are still worked out from its usual parts, so players with the look
on and off agree on everything but the picture. Object types are built once at page load, which is also when the
game reads the one Turkey Week switch on the Back Room page (see `events.js` below); it has no button of its own.

**Wardrobe (November 2026, captains only for now):** hunter outfits, hunter tools, prop taunts and catch poofs, all
drawn and played in code by `wardrobe.js` beside the page. Nobody else can see it yet: `ODD_PUBLIC = false` and
`wardOn()` asks `../captains.js` (`may(false, 'wardrobe', 'oddone-wardrobe')`), so it opens for the site's captains,
or with `?wardrobe=1` on localhost or in an automated browser; to open it to everyone, change `ODD_PUBLIC` to
`true`. For everyone else `wardrobe.js` is never fetched (the page asks for it only when `wardOn()` is true or
another player arrives wearing something), `WD` stays `null` and the menu, saved data, node fields and draw calls
are exactly as before. Captains get a Wardrobe button under their name on the menu and on the pause screen; every
item is free and nothing is bought (the shop stays off). There are 14 outfits (Police Officer, Sheriff, Mall Cop,
Security Guard, Detective, Store Manager, Janitor, Park Ranger, Exterminator, Construction Worker, Cowboy, Pirate,
and the usual hunter with a Top Hat or a Traffic Cone in place of the helmet), 6 tools held in place of the rifle
(Flashlight, Price Scanner, Flyswatter, Butterfly Net, Broom, Rubber Chicken), 8 taunts (Bike Horn, Squeaky Duck,
Slide Whistle, Boing, Cuckoo, Kazoo, Doorbell, Party Blower) and 5 poofs (Cloud, Feather, Bubble, Star, Price Tag);
on 19 Nov 20 more outfits (15 to 34: Soccer Striker, Basketball Star, Gridiron, Baseball Slugger, Hockey Skater,
Tennis Ace, Golfer, Boxer, Referee, Racing Driver, Pirate Deckhand with a parrot, First Mate with a hook, Ghost
Pirate, The Boss, Pinstripe Suit, Tracksuit, Bodyguard, Butler, Tin Robot, Android) and 9 more tools (7 to 15:
Tennis Racket, Hockey Stick, Foam Finger, Golf Club, Spyglass, Walking Cane, Serving Tray, Megaphone, Robot Claw)
were added, every one keeping the orange arm bands, brighter overall than the usual hunter, hats inside the 0.28 m
and tools inside the rifle's space; their names and numbers are in `../cosmetics.js` under `odd-one-out`, and
`wardrobe.js` keeps one list per slot in number order (never reorder: add at the end). What a captain wears is saved
as `oddone-wear` (`[outfit, tool, taunt, poof]`) and travels in their own node as one short field, `cz`:
`'outfit.tool.taunt.poof.count'`, checked strictly by `parse` (anything else is ignored, and a number this page
doesn't know draws the usual hunter, rifle or burst); older pages ignore it.

**Fairness:** outfits and tools are drawn only on hunters (`hunterModel(color, wear)`; a prop is still `propModel`
and looks exactly like the real object whatever its player wears), they change no hit box, height, speed, camera,
aim or reach (shots still come from the camera and tracers from the rifle's muzzle point), hats stay within 0.28 m
of the head's centre line and tools within the rifle's own space below the line of sight (checked with rays through
the crosshair at every pitch, aimed and not, on a laptop and an upright phone: none touches the hunter), every
outfit keeps an orange hunter band on both arms and is no darker overall than the usual hunter, and the flashlight
has a lit lens but no real light. An outfit hunter is 7 meshes (one vertex-coloured geometry each for the legs, body
and arms, sharing one material, plus the tool, its accent and the contact shadow) instead of 16.

**Taunts** didn't exist before, so they are strictly opt-in: nothing plays unless a captain prop with a taunt chosen
presses T (only while T is bound to nothing else; the hint line shows it) or taps the Taunt button that appears
beside Menu and Scores on a touch screen. It plays from the prop's position for everyone in range, like a ping, so
it gives the prop away on purpose; hunters in the waiting room don't hear it (like every prop sound), and in Hide
practice the hunter bots go after it as after a ping once the hunt is on. One every 10 s (`TAUNT_CD`), and other
pages ignore a player's taunts closer together than 8 s (`TAUNT_GAP`); a taunt is the count in `cz` going up by one.

**Poofs** play only when a prop is caught (`onElim`, in place of the usual confetti burst), chosen by the hunter who
caught it, using the same small effect meshes as the burst. Pictures in the Wardrobe are rendered once with the
game's own renderer into a small render target (no second WebGL context). A test hook: `__ph.WD` (the hooks, the
item lists and `figShot`/`toolShot` for contact sheets) and `__ph.wdSync`. It has Spanish: its words, prop names and
Wardrobe items are in `odd-one-out/es.js` (lang.js; map names and the signs inside the maps stay in English), with a
Language switch in Settings and the pause menu; prop names are translated on each page when shown, never sent.

**Phone screen, hunter waiting (December 2026):** upright, the "You're a hunter" box starts at 208 px, below the three buttons
on the right (Menu, Scores, Skip wait); at 180 px it covered Skip wait. If a button is added there, move the box too. Fire,
Lock/Turn and Skip wait have dark text (white on teal or orange was 2.5:1), and the menu's map, bot and rule buttons are
38 px high on a touch screen.

**Alone in a public lobby (December 2026):** Quick match with nobody else there starts a round against bots after 2 seconds (`FILL_WAIT`, `fillTick`); Play again switches sides. It is the practice round (`startPractice`) on this player's computer only, with `G.fill` holding the lobby's own round state. Meanwhile their node in the room still says `lobby` and only its heartbeat moves, so Quick match keeps sending people there and older copies of the game see an ordinary waiting lobby. **Nothing about the bots, and no result, may be written to the room.** The first real player (`onNode`) calls `fillEnd`: the bots go and the lobby comes back. Left alone again, the bots return. Never in a private room, and never when the database hasn't answered for 5 seconds (`Net.heard`): a stalled connection sees nobody either, but isn't alone. A paused bot round keeps the heartbeat going from the one-second timer. While the lobby panel is up, the key hints (`#hint`) sit beside it instead of under it.

**Two controls lists (December 2026):** Controls has one list for a touch screen (`dl.keys.tOnly`, the names on the buttons) and one for keys
(`dl.keys.kbOnly`), and the first line of How to play has both versions too. When a control changes, change both.
