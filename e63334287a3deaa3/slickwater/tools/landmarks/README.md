# Tools for the landmarks

- `tile.py` reads the finished tiles in `assets/city/t/`. `python3 tile.py <x> <z> <r> <n>` lists the buildings round a place: middle, height, box, `(tile x, tile z, number)`.
- `python3 sect.py <x> <z> <r> <n> [tolerance]` prints what a building looks like in plan at every height, in the world's metres: the outlines the files in `js/city/landmarks/` are built from.

They need Python 3 with `numpy` and `shapely`.

- `tiers.py` makes clean outlines, tier by tier, for `js/city/landmarks/mideast-data.js` from `mideast.json`
- `wallgaps.py` finds roof edges in the tiles with no wall under them (see its first lines)
- `mend.py` puts back walls that the tiles lack (see its first lines); it only writes to a folder you name

- `highline.py` the High Line's middle line and outline from the City's parks data (needs pyproj)
- `under.py` what lies under each East River bridge, metre by metre: land, water or no data (where its towers and piers can stand)
- `onroad.py` which of the City's buildings stand through a bridge's or viaduct's deck (they are cut in `js/city/bridges.js`)

Checks in the real game: `node tests/play.js tests/landmarks-check.js` (built, budget, walking over the Brooklyn Bridge), `node tests/play.js tests/landmarks-solid.js` (walls you could walk through) and `node tests/play.js tests/landmarks-drive.js` (a car over every bridge, the ramps round Grand Central).
