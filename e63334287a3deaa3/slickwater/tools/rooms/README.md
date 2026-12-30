# Rooms

Every room of Grand Burglary is written as a Python script, lit here, once, by following light about (embree), and packed as `assets/rooms/<id>.bin`. The game only shows the result, so a room with thirty lamps costs no more than one with none. `packs.py` reads and writes that file for every tool here: most of what is in it lies turned round, which loses nothing and packs far smaller (all 53: 70 MB, not 115), and `undo` in `js/rooms.js` turns it back. Change one with the other, and raise `VERSION` in `js/rooms.js` when files change.

    python3.13 -m venv v && . v/bin/activate && pip install bpy embreex trimesh shapely mapbox_earcut numpy pillow
    export ROOMS=/tmp/rooms                          # a work folder outside the repo: downloads, thinned models, fonts
    python tools/rooms/surfs.py                      # surfaces (Poly Haven, and some made here) -> assets/rooms/tex/s_*, surfs.json
    python tools/rooms/props.py $ROOMS [page ...]    # scanned things listed in props.json -> assets/rooms/tex/p_*, $ROOMS/props/*.npz
    python tools/rooms/sculpt.py $ROOMS [name ...]   # statues made from formulas (no downloads) -> assets/rooms/tex/p_statues0.*, $ROOMS/props/<name>@<stuff>.npz
                                                     # new things are made in code like these: nothing more is downloaded (owner rule, December 2026, CLAUDE.md)
    python tools/rooms/bake.py garage --quick        # 15 s, blotchy light, for finding out where things stand
    python tools/rooms/bake.py garage                # 40 s on four processors, the real one

| File | What |
|---|---|
| `kit.py` | what a room is built with: walls with holes, boxes, tubes, turned shapes, scanned things, lamps, windows, pictures, parts that move. Its docstring is the manual |
| `holes.py` | finds where one can stand and there is no floor to see (a doorway between two floors, the foot of a flight): run it on a room after building it; `sill()` in `stuff.py` mends a doorway. Places outside the walls that it names can be left |
| `stuff.py` | what many rooms have: doors, light fittings, benches, racks, books, pipes, dirt, signs |
| `rooms/<id>.py` | one room: `make()` returns a `Room` |
| `bake.py` | light and packing; the format is in its docstring |
| `drawn.py` | what is drawn on a picture by hand (the names behind the clock) |
| `repaint.py` | draws a room's own pictures (signs, posters, labels) again and swaps the ones you name in its pack, without lighting it again: `ROOMS=... python3 tools/rooms/repaint.py auction.i9`; `--look` shows which differ first. Needs what `bake.py` needs, less the props. One go for each room: the rest of its sheet is packed again every time |
| `unprop.py` | takes the things of others (chairs, cans, plants ...) back out of the finished packs into `$ROOMS/props/`, so a room that has some can be lit again without fetching them: `ROOMS=... python3 tools/rooms/unprop.py precinct records` before `bake.py` |
| `surfs.py` | the surfaces. Relief of a shiny, nearly smooth one (chrome, steel, paint, marble ...) is kept without loss by its `relief()`: packed the usual way, all that is left of it is the packing's own blocks, and chrome looks tiled. Relief is only made at 512 and 256, the sizes `js/rooms.js` asks for; the older `s_*.1024.nr.webp` still there are the scans' only copy with their real grain, and `smooth.py` made the 512 and 256 of ten of them again from it |
| `smooth.py` | the relief of a shiny floor or panel again from its 1024 picture, without the packing's blocks: `python3 tools/rooms/smooth.py herring marble` (done for herring, terrazzo, enamel, laminate, cherry, planks, marble, rusty, smoothfloor, lino) |
| `even.py` | takes the blotches (the lighting's own noise) out of the light map: along narrow faces such as window frames and shelf ends, and across wide faces that carry them, leaving shadows and edges alone. `bake.py` calls its `even()` before it packs; `python3 tools/rooms/even.py diner` does the same to a room that is already packed. Once for each room, never twice: the picture is packed again every time. `--look` only prints the numbers |

The room's own frame: the origin is on the floor in the middle of its street front, z goes in, **x runs to the left** as you walk in. Lamps are in two groups, A (open, awake) and B (shut, asleep), and daylight is a third; `js/rooms.js` mixes them. The fonts (all Open Font Licence, from github.com/google/fonts) go in `$ROOMS/fonts/<Name>.ttf`: AbrilFatface AlfaSlabOne Anton ArchivoBlack BebasNeue Caveat CourierPrime Limelight Lobster Monoton Oswald Pacifico PermanentMarker PlayfairDisplay RobotoCondensed SpecialElite. CourierPrime is the Bold (700), the others the regular one (400).

To find a front for a room: the wall must be at least as wide as the hole and stand on the ground, and the building behind it deep enough. The hole's top is the building's ground floor height (`gh`, less 0.15), its sides best on the shop bays (n = floor(L / 6.2 + .5) of them).

**Pictures have the size in their name.** `js/squeeze.js` lays each sheet in a stack of sheets of just that size and gives up on any other; a room with such a sheet doesn't come in at all (the museum and the cathedral on High, until 27 December 2026). `tests/list-check.js` looks at every file.

Look at it: `PAGE=rooms.html node tests/shot.js "room=garage&q=medium&reach=60" /tmp/a_ "in:0,1.6,1,0,-5"` (the room's own metres and degrees; `a`, `b`: the lamps, `open=street,roll0`). Check it: `node tests/rooms-check.js garage`.

**Two streets.** `R.side(x, z, yaw, w, h)` opens a second front (the corner shop's side street); `yaw` as the way you'd walk in there. Everything after `R.shell` can use both.
**Signs of use** (`dress.py`): what makes a room look worked in, all made here: door mats, notice boards, pigeonholes, typewriters, paper stacks, hats, umbrella stands, fans, blinds, bottles, a laundry basket on wheels, and `heap`, clothes dropped in a pile. `shell` in `corner.py` takes `skirt` and `crown` (height, colour) for boards along the floor and the ceiling.

**Things to sell** (`goods.py`): `row` fills a shelf, `gondola` a double shelf with its ends, `cooler` lit glass doors, `fruitbox` a heaped crate; brands are made up in its table `P`.

## Robbing one

`rob: {...}` in the room's `RP.Rooms.add` and names in its script do it all (`js/rooms/rob.js`, its first lines have the fields): points `counter`, `clerk`, `till`, `safe`, `fuse`; parts `safe` (kind `door`, `auto=False, lock=True`), `dial`, `cash`; kind `camera`; kind `break` with a `R.solid(..., 'glass', see=True)` in it. Every room gets **two ways in, one of them out of the clerk's sight**, and a way to win without the bell.

`node tests/play.js tests/rooms-rob.js` robs the corner shop quietly, with a gun, and shoots out its glass and a camera. `node tests/rooms-cost.js` prints what a room costs a frame while it comes in and stands.

**Glass cases.** `cases: { a: [dollars, seconds] }` goes with parts `case.a` (kind `break`) and points `case.a`: a blow, a bullet or the prompt breaks the glass, which rings the bell; then it can be emptied. `gems.py` has the goods (`showcase`, `vitrine`, `bust`, `tray`, `watch`), all counted: a bust is 200 triangles, so no more than you can see. `not: ['mission']`: while that mission runs, the room's own clerk and prompts step back.

**Upstairs.** `with R.frame(0, 3, 0):` builds a floor 3 m up; its planks need `R.solid` slabs, with a gap where the way down is. A part of kind `boards` over the gap comes up on a prompt (`js/rooms/jewel.js`).

**Where things are.** `bake.py` writes `assets/rooms/spots.json` (`spots.py`): where each room stands and its points, known from the start, so a mission may name `jewel.counter` from the other end of the city. `RP.Game.go` waits, in the dark, for a room at or right beside the place it goes to.

**Grand rooms.** `grand.py` has what banks and big old houses are made of: columns, coffers, chandeliers, a tellers' counter, balustrades, ropes, a round vault door. `art.py` has pictures in ten manners (`hang`), all painted from numbers, plinths under glass (`pedestal`), vases, a clock, a crown, the bear and Lot 47. `R.upright(z)` stands polygons, lathes and cylinders against a wall; `R.poly(cut=...)` takes a shape out of one.

**Doors that aren't on hinges.** A part of kind `slide` moves `dx` metres along the room's x when its `want` is 1 (lift doors). Any part may have a `rate`: how much of its way it goes in a second (a vault door: .45).

**Several openings in one wall.** A room may have a second front (`R.side`), in the same wall or another; rooms beside each other in one wall share its cut. `RP.Rooms.front(x, z)` says whether a stretch of wall belongs to a room: the city hangs no awning or canopy of its own there, and a shop front shouldn't be put there either.

## The everyday shops

Pizza, grocery, laundromat, coffee, barber, second-hand books, pharmacy, bar, and one kind each for Chinatown (bakery), the Village (records) and the Garment District (buttons): 150-odd places from eleven packs. Each kind is one file in `rooms/` on the shell in `corner.py` (a front with four signs, a back room with a door, the cash box); `js/rooms/corner.js` says what each sells, who stands there, and puts them all on the map (`MAP`: the signs in the same order as in the Python file).

**Where they stand** is worked out, not typed: `node tools/rooms/sites.js cuts.json` writes `js/rooms/corners.js`. Each takes the place of a shop of its kind that the city has there anyway. `cuts.json` comes from `CUTS=cuts.json node tests/play.js tools/rooms/cuts.js`; make a fresh one after new hand-made houses come in. In the Villages and on the Lower East Side (`HAND`), where nearly every house is made by hand, a shop may take the place of a house from a list (that one steps aside, `once()` in `js/city/landmarks.js`), never of one that was made singly. A place that still fits stays where it was; `new` as a last word starts afresh. A kind with a box of ground as the last entry of its line in `PACKS` stays in that neighbourhood, takes over any shop named there and may stand nearer to other rooms (`OWN`). Nothing is put past the middle of the East River: the bridges are shut.

**A new kind:** the Python file, a line in `PACKS` in `sites.js`, one in `KIND` and one in `MAP` in `corner.js`, the Spanish in `js/es/rooms.js`. Then `bake.py`, `sites.js`, `spots.py`, `node tools/story/points.js`, `credits.py`.

**Check:** `tests/rooms-corner.js` walks from the street to the counter and the back room and out (`ONLY=slice3,cafe2`, `PART=0/2`), and says 'a hand-made house stands there' where one clears its ground only when you come near: put that place in `NEAR` in `sites.js`. `tests/rooms-counter.js` buys, steals and robs. `tests/rooms-map.js` finds them on the map.

**Rooms you go into by a prompt** (`noWall: true`: the Clock Hotel, Daisy's, the subway, The Cellar, the Monarch, the closed station). They have no hole in a wall; the prompt in the street and the one inside call `RP.HUD.fade`. `lift` holds such a room in the air and **must be above the roof it stands in**, or the building's own solid block fills it. A room with a `lift` also needs a floor to stand on: `R.solid(0, -.3, …)` under the whole of it, or you drop through on to the roof. `R.inside` must reach over everything one can stand in (the head of the stairs, backstage): outside it you are nowhere, and the city comes back. A path to a place on another height there needs that height (`W.path(…, ay, by)`), and steps higher than 0.4 m go in `flights`.

**A small house that stands by itself** (the Chrome Diner): `landmark: 'id', whole: [x0, x1, z0, z1, y1]` in `RP.Rooms.add`. All of the landmark inside that box gives way while the room is in, and the room brings its own outside.

**The subway** (`rooms/subway.py`, `js/rooms/subway.js`) is one room for every way down in the city: `RP.Rooms.move(id, x, z, yaw)` puts it at the entrance you take, and the signs are drawn then, with that stop's name and lines. The trains are copies of the car that stands in the dark under the mezzanine, which is also the one you ride in, so its outside is baked with lamps of its own.

Sitting down: `RP.Sit.down(at, yaw, back, look)` (`js/rooms/sit.js`), used by the theatre, the church, the Cellar, the Chrome Diner and the hotel's shoe-shine chair. The seat must be 0.46 m above the feet: a bar stool is too high.

A hall under a vault (`rooms/concourse.py`): the sun is kept out by an unseen roof made from a room's flat ceilings, and a vault has none, so give it one: `R.roof = [(height, [(x, z), ...])]`. If no street sun may fall in by its front either, `sun: false` in `RP.Rooms.add`. The daylight is then all in the light map.

**A room longer than 60 m** (`rooms/cathedral.py`, `rooms/oculus.py`): places are kept in 16 bits, 64 m either way from the origin, and from its pivot for a loose part; what lies further is squashed flat at 64 m without a word. Put the origin in the room's middle (`with R.frame(0, 0, -42): fill(R)`), move the pivot of a part that spans the room there too, and say `mid: true` in `RP.Rooms.add`, or half the room counts as outside.

**Pictures don't repeat.** They lie on one sheet, so a picture's own uv must stay within 0..1: a pattern along a rail is one quad for every repeat (`screen` in `rooms/cathedral.py`).

**Stained glass** (`stained`, `glassy` in `rooms/cathedral.py`): dark on the wall itself, the lit picture in the part `day`. Glow 1.25 and dark bars; brighter, or with pale bars, and it looks like a cartoon.
