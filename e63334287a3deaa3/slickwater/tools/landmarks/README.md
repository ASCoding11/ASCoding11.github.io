# Tools for the landmarks

- `tile.py` reads the finished tiles in `assets/city/t/`. `python3 tile.py <x> <z> <r> <n>` lists the buildings round a place: middle, height, box, `(tile x, tile z, number)`.
- `python3 sect.py <x> <z> <r> <n> [tolerance]` prints what a building looks like in plan at every height, in the world's metres: the outlines the files in `js/city/landmarks/` are built from.

They need Python 3 with `numpy` and `shapely`.

- `highline.py` the High Line's middle line and outline from the City's parks data (needs pyproj)
- `under.py` what lies under each East River bridge, metre by metre: land, water or no data (where its towers and piers can stand)
- `onroad.py` which of the City's buildings stand through a bridge's or viaduct's deck (they are cut in `js/city/bridges.js`)
- `plans.py who <x> <z>` lists the buildings round a point; `plans.py <id> <x> <z> ... [-t tolerance] [-s metres]` prints their outlines level by level, in decimetres from the middle, ready for `L.plans` in `js/city/landmarks/fidi.js` and `civic.js`
- `ground.py <x> <z> <r> <n>` what the ground is made of round a point (road, sidewalk, lot, plaza, grass) and the outline of each piece

Checks in the real game: `node tests/play.js tests/landmarks-check.js` (built, budget, walking over the Brooklyn Bridge) and `node tests/play.js tests/landmarks-drive.js` (a car over every bridge, the ramps round Grand Central). `node tests/play.js tests/downtown-check.js`: Downtown's triangles, the walk through the Municipal Building's arch, up the courthouse steps and into Castle Clinton, and the memorial's parapet (`ONLY=arch,steps` does some of them).
