# Rooms

Every room of Grand Burglary is written as a Python script, lit here, once, by following light about (embree), and packed as `assets/rooms/<id>.bin`. The game only shows the result, so a room with thirty lamps costs no more than one with none.

    python3.13 -m venv v && . v/bin/activate && pip install bpy embreex trimesh shapely mapbox_earcut numpy pillow
    export ROOMS=/tmp/rooms                          # a work folder outside the repo: downloads, thinned models, fonts
    python tools/rooms/surfs.py                      # surfaces (Poly Haven, and some made here) -> assets/rooms/tex/s_*, surfs.json
    python tools/rooms/props.py $ROOMS [page ...]    # scanned things listed in props.json -> assets/rooms/tex/p_*, $ROOMS/props/*.npz
    python tools/rooms/bake.py garage --quick        # 15 s, blotchy light, for finding out where things stand
    python tools/rooms/bake.py garage                # 40 s on four processors, the real one

| File | What |
|---|---|
| `kit.py` | what a room is built with: walls with holes, boxes, tubes, turned shapes, scanned things, lamps, windows, pictures, parts that move. Its docstring is the manual |
| `stuff.py` | what many rooms have: doors, light fittings, benches, racks, books, pipes, dirt, signs |
| `rooms/<id>.py` | one room: `make()` returns a `Room` |
| `bake.py` | light and packing; the format is in its docstring |

The room's own frame: the origin is on the floor in the middle of its street front, z goes in, **x runs to the left** as you walk in. Lamps are in two groups, A (open, awake) and B (shut, asleep), and daylight is a third; `js/rooms.js` mixes them. The fonts (all Open Font Licence, from github.com/google/fonts) go in `$ROOMS/fonts/<Name>.ttf`: AbrilFatface AlfaSlabOne Anton ArchivoBlack BebasNeue Caveat CourierPrime Limelight Lobster Monoton Oswald Pacifico PermanentMarker PlayfairDisplay RobotoCondensed SpecialElite.

To find a front for a room: the wall must be at least as wide as the hole and stand on the ground, and the building behind it deep enough. The hole's top is the building's ground floor height (`gh`, less 0.15), its sides best on the shop bays (n = floor(L / 6.2 + .5) of them).

Look at it: `PAGE=rooms.html node tests/shot.js "room=garage&q=medium&reach=60" /tmp/a_ "in:0,1.6,1,0,-5"` (the room's own metres and degrees; `a`, `b`: the lamps, `open=street,roll0`). Check it: `node tests/rooms-check.js garage`.

**Two streets.** `R.side(x, z, yaw, w, h)` opens a second front (the corner shop's side street); `yaw` as the way you'd walk in there. Everything after `R.shell` can use both.
**Things to sell** (`goods.py`): `row` fills a shelf, `gondola` a double shelf with its ends, `cooler` lit glass doors, `fruitbox` a heaped crate; brands are made up in its table `P`.

## Robbing one

`rob: {...}` in the room's `RP.Rooms.add` and names in its script do it all (`js/rooms/rob.js`, its first lines have the fields): points `counter`, `clerk`, `till`, `safe`, `fuse`; parts `safe` (kind `door`, `auto=False, lock=True`), `dial`, `cash`; kind `camera`; kind `break` with a `R.solid(..., 'glass', see=True)` in it. Every room gets **two ways in, one of them out of the clerk's sight**, and a way to win without the bell.

`node tests/play.js tests/rooms-rob.js` robs the corner shop quietly, with a gun, and shoots out its glass and a camera. `node tests/rooms-cost.js` prints what a room costs a frame while it comes in and stands.

**Glass cases.** `cases: { a: [dollars, seconds] }` goes with parts `case.a` (kind `break`) and points `case.a`: a blow, a bullet or the prompt breaks the glass, which rings the bell; then it can be emptied. `gems.py` has the goods (`showcase`, `vitrine`, `bust`, `tray`, `watch`), all counted: a bust is 200 triangles, so no more than you can see. `not: ['mission']`: while that mission runs, the room's own clerk and prompts step back.

**Upstairs.** `with R.frame(0, 3, 0):` builds a floor 3 m up; its planks need `R.solid` slabs, with a gap where the way down is. A part of kind `boards` over the gap comes up on a prompt (`js/rooms/jewel.js`).

**Where things are.** `bake.py` writes `assets/rooms/spots.json` (`spots.py`): where each room stands and its points, known from the start, so a mission may name `jewel.counter` from the other end of the city. `RP.Game.go` waits, in the dark, for a room at or right beside the place it goes to.
