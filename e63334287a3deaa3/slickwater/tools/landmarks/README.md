# Tools for the landmarks

- `tile.py` reads the finished tiles in `assets/city/t/`. `python3 tile.py <x> <z> <r> <n>` lists the buildings round a place: middle, height, box, `(tile x, tile z, number)`.
- `python3 sect.py <x> <z> <r> <n> [tolerance]` prints what a building looks like in plan at every height, in the world's metres: the outlines the files in `js/city/landmarks/` are built from.

They need Python 3 with `numpy` and `shapely`.
