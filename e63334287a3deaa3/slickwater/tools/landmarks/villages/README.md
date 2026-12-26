# The Villages, SoHo and the Lower East Side: data behind the landmarks

- `iron.py` joins the designation report's text (LP-0768) and the commission's open data to our tiles: `iron.json` (kept out of the repo).
- `cuts.js` runs the landmark files `js/city/landmarks/village*.js` without a browser and lists every `V.cut(x, z, ...)` they ask for.
- `build.py iron.json` writes `js/city/landmarks/villagedata.js`: `V.IRON`, the groups of iron fronts, and `V.MID`, the exact middle of every building named in a `V.cut`.
- `rows.py <folder of downloads>` writes `js/city/landmarks/villagerows.js`: some 2,500 houses of the historic districts from the commission's building records (NYC Open Data, gpmc-yuvp) joined to our outlines. The record gives address, date, style, kind and material. The rest is worked out or left to chance from the address: windows across, storeys, stoop, trim paint, brick shade, shop names. Run it after `build.py`: it leaves out the buildings made by hand. Buildings it cannot place for certain are left out, and its last line says how many and why.

**Run both again, in this order, after adding a `V.cut(...)`.** After a rebuild of the tiles it is not needed: the point a building goes by (`bX`) never moves, though it can lie outside the building. Only when outlines or heights change much, run all three (`iron.py` too: its list names buildings by their number in the tile), and compare.

A point that several houses share means one outline of ours that `rows.py` cut up along the commission's; all its houses are built or none.

How to use the houses for another district: the top of `js/city/landmarks/villagehouse.js`.

Only the textures of `RP.TEX` exist (brick, brickbuff, brickold, concrete, planks, stone, stucco, tar): one unknown name in one style switches every landmark of the city off.

Solid: a building that is left out of the tiles takes its walls with it. `V.hard` (villagekit.js) puts a box or walls in for each hand-made one; `V.harden()` at the end of
the last file does it for every prism and big box of a landmark with a cut. `node tests/play.js tests/villages-solid.js` tries all of them from inside, in 16 directions.

The Bowery from Houston to Grand Street isn't in the commission's data: `rows.py` takes our own outlines there (addresses `Bowery kitchens <z>` and `Bowery lamps <z>`), and `villagehouse.js` gives them lamp shops and kitchen suppliers. Shop rows of single corners: `V.CORNERS`; signs painted on party walls: `V.GHOSTS`. Ordinary fronts put right without a model: `tools/city/fixes/villages.json`.

Everything of the City's register that is no row house (flats, apartment houses, stables, garages, shops, stores and lofts): `Q=low OUT=<file> node tests/play.js tools/landmarks/villages/missing.js`
lists what nobody makes, `python3 -B blocks.py <file>` writes `js/city/landmarks/villageblocksdata.js`. `V.BLOCKS` is drawn by `villageblocks.js`; `V.BLOFTS` joins the lofts of `chelsea-lofts.js`, so it must load
between `chelsealofts` and `chelsea-lofts`. `byhand.json`: the points it leaves for buildings of their own. A record of an old house on a tower's outline (before 1880, over 24 m) is taken as a post-war block.

`left.json` and `left.py`: what the City's register still had plain in the area after the houses, flats and lofts (121 churches, schools, clubs, banks, shops). `python3 -B tools/landmarks/villages/left.py` writes their outlines, street fronts and higher and lower parts to `js/city/landmarks/villagesleftdata.js`; `villagesleft.js` draws them.

`plain.py`: the ordinary buildings that no record of the commission's names, `east` (Houston to 14th Street, Third Avenue to Avenue D) -> `villageplain.js`, `west` (West Village, Hudson Square, NoHo, round the university) -> `villageplainwest.js`: houses for `V.ROWS`, wide ones for `V.MOREBLOCKS`, lofts for `V.PLAINLOFTS`. Their shops stay the City's own (`V.realShops`). How to run it: its first lines; for another district give it another `AREA`.

`colours.py`: which hand-listed and ordinary houses are red, brown or white in the aerial photos but not here -> `villagecolours.js` (run it again after `plain.py`; how to, and how far to trust it, at its top). `tests/villages-garden.js` walks up into the garden of Washington Square Village.

`shapes.py` (`--dry`: only says what it would do): gives every listed row house, block, loft and iron front the body that the laser scan measured (outline, height, setbacks, lower wings), read from the City's tiles. Run it after `rows.py`, `blocks.py`, `plain.py` or `iron.py`; `js/city/landmarks/villageshapes.js` builds lower parts with a street front as houses of their own. It takes a new shape only where that is clearly nearer to the scan. `left.py` uses the same shapes for the single buildings and keeps by hand the churches and `jones16`; `steps.py` makes `villagesteps.js`, the masses of the big buildings drawn by hand.

`off.py`: how far our roofs are from the scan, worst first. `OUT=/tmp/heights Q=low node tests/play.js tools/landmarks/heights.js`, then `python3 -B tools/landmarks/villages/off.py /tmp/heights 100`. Right to differ: churches with spires and pitched roofs, and what was built after 2017 (550 Washington Street, 181 Mercer Street).

`ironstoreys.py`: how fast the storeys of SoHo's iron fronts get lower toward the top, from the raw scan -> `villageironstoreys.js`. 49 of the 140 fronts were clear enough to measure; the others have the middle of those, each storey 0.925 of the one below.

## Where the photo check stands (24 December 2026, stopped with the rest of the rebuild)

`tools/photos/byaddress.py`, the boxes `(-1200, 2456, 583, 3500)` and `(583, 2456, 1190, 3500)`: numbers 870 to 1154 are judged (`tools/photos/checked.txt`). The numbers
1155 to 1260 were looked at and **not yet put right**; everything after them in those boxes is not looked at.
New houses by hand from this check are in `js/city/landmarks/villagesbeside.js`, colours by address in `HOUSE` (`villagesaddress.js`), blocks in `PAINT` (`villagesturn.js`).

Wrong in the game, most important first:

- 86 Bedford Street (1254): grey plaster, two dormers, a blank wall with one small door and no sign. Ours has a steak house's shop window.
- 39 and 41 Commerce Street (1255, 1251): twin red houses with grey slate mansards round a garden court. Ours are pale brick with cream mansards.
- 392 West Street (1232): a tiny old wooden house, grey shingles above, white boards and a blue door below. Ours is a stone front.
- 396 West Street (1230): dark red corner house, round-headed windows, a round oriel on the corner, orange awnings. 398 (1229): blue-grey with a slate mansard. 394 (1231): sand-coloured paint.
  391 (1233): dark red with white windows and a green shop. 388 (1234): one floor of brick.
- 77 Bedford Street (1258): white boards with a gable to the side street, its windows bricked up. 95 Bedford (1247): orange brick over three wide arches.
- 34 Commerce Street (1257): an old brick house of two floors up a few steps. Ours is a garage.
- 70 Barrow Street (1249): dark red, big round-headed windows, no engine doors any more. 185 Christopher (1238): cream paint over dark red, no cornice brackets.
- 18 Grove (1246): rough grey plaster, not cream. 81 Barrow (1248): orange-red with grey shutters. 59 Morton (1250): orange brick. 72 Bedford (1260): yellow brick, dark cornice.
- 18 Jones (1160): old dark red brick, a purple door; ours grey. 140 West 4th (1169): red with white bands. 108 Waverly (1172): rough grey stone. 2 Cornelia (1166): greyer, wide windows.

Left from before it: 154 West 14th's corner bays at Sixth Avenue (918), white corner stones on 607 Hudson Street (1008), Greenwich Avenue and West 12th, the lofts of Broadway 693 to 834,
Avenues C and D (almost no usable photographs), 88 measured heights, painted walls of our own on party walls.
