# The Villages, SoHo and the Lower East Side: data behind the landmarks

- `iron.py` joins the designation report's text (LP-0768) and the commission's open data to our tiles: `iron.json` (kept out of the repo).
- `cuts.js` runs the landmark files `js/city/landmarks/village*.js` without a browser and lists every `V.cut(x, z, ...)` they ask for.
- `build.py iron.json` writes `js/city/landmarks/villagedata.js`: `V.IRON`, the groups of iron fronts, and `V.MID`, the exact middle of every building named in a `V.cut`.
- `rows.py <folder of downloads>` writes `js/city/landmarks/villagerows.js`: some 2,300 houses of the historic districts from the commission's building records (NYC Open Data, gpmc-yuvp) joined to our outlines. The record gives address, date, style, kind and material. The rest is worked out or left to chance from the address: windows across, storeys, stoop, trim paint, brick shade, shop names. Run it after `build.py`: it leaves out the buildings made by hand. Buildings it cannot place for certain are left out, and its last line says how many and why.

**Run both again, in this order, after adding a `V.cut(...)` and every time the city's tiles are made anew**: a landmark leaves out the plain building by its middle, and that middle moves with the tiles. Without it a plain building stands inside ours.

Only the textures of `RP.TEX` exist (brick, brickbuff, brickold, concrete, planks, stone, stucco, tar): one unknown name in one style switches every landmark of the city off.

Solid: a building that is left out of the tiles takes its walls with it. `V.hard` (villagekit.js) puts a box or walls in for each hand-made one; `V.harden()` at the end of
the last file does it for every prism and big box of a landmark with a cut. `node tests/play.js tests/villages-solid.js` tries all of them from inside, in 16 directions.
After a rebuild of the tiles run `iron.py` again too, not only `build.py` and `rows.py`: its list names buildings by their number in the tile.
