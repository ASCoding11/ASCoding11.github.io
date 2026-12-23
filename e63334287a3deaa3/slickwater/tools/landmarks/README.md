# Tools for the landmarks

- `tile.py` reads the finished tiles in `assets/city/t/`. `python3 tile.py <x> <z> <r> <n>` lists the buildings round a place: middle, height, box, `(tile x, tile z, number)`.
- `python3 sect.py <x> <z> <r> <n> [tolerance]` prints what a building looks like in plan at every height, in the world's metres: the outlines the files in `js/city/landmarks/` are built from.

They need Python 3 with `numpy` and `shapely`.

- `aerial.py <x> <z> <half-width> <out.jpg>` a place from above, turned as in the game, with a grid of the world's metres (needs pyproj and pillow; for looking at only)
- `camd.js` a camera on the real game that stays open and reads a changed landmark file again in seconds; how to ask it for pictures is at its top
- `highline.py` the High Line's middle line and outline from the City's parks data (needs pyproj)
- `under.py` what lies under each East River bridge, metre by metre: land, water or no data (where its towers and piers can stand)
- `onroad.py` which of the City's buildings stand through a bridge's or viaduct's deck (they are cut in `js/city/bridges.js`)

Checks in the real game: `node tests/play.js tests/landmarks-check.js` (built, budget, walking over the Brooklyn Bridge) and `node tests/play.js tests/landmarks-drive.js` (a car over every bridge, the ramps round Grand Central).
