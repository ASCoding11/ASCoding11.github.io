# Real photographs we may use

| Tool | What it gives | Whose pictures |
|---|---|---|
| `air.py` | The front of any building, stood up straight out of aerial photographs: colour, floors, windows, setbacks (how to at its top) | National Agriculture Imagery Program, US Department of Agriculture: public domain. Eight flights, 2015 to 2025, 0.3 to 0.6 m a pixel |
| `scan.py` | **How high everything really is, to the centimetre**: the floors of a house (`floors x z`), its setbacks, bulkheads and tanks (`tiers`), a street wall seen from the side (`cut`), a block from above (`top`). As it stood in May 2017 | The laser scan of New York of 2017 (NOAA's Digital Coast, data set 9306, collected for the City and the U.S. Geological Survey): public |
| `compare.py` | **What is wrong with our New York**: every house of the game laid over that scan from above, worst first; for one neighbourhood, for what is missing or too high only (how to at its top) | the scan |
| `shape/` | **The true shape of every building** south of 59th Street, in flat blocks: setbacks, wings, penthouses, light courts, and the water tanks (below) | the scan |
| `trees/` | Every tree south of 59th Street: where it stands, how high it is, how wide its crown (below) | the scan and the flights |
| `solve.py` | **Where a photograph was taken**, from a few corners whose place is known, and then where everything else in it lies: heights, window rows, doors (how to at its top) | any street photo we may look at |
| `airbox.py` | The State's newest aerial photo of a block or a square, with a grid of the game's metres | New York State, 2024 |
| `near.py` | Street photographs near a point, with who took them and under which licence | Panoramax, CC BY-SA 4.0 or etalab 2.0; name the photographer in `credits/` when a building follows one |
| `commons.py` | **Photographs of a building, a corner or a street by its name**: "37 West 22nd Street (Manhattan)", "14th Street and 7th Avenue", "Broadway from Canal to 14th Streets". `find` searches the list of categories (`commons.txt`), `show` puts a category's pictures on a sheet, `one` fetches a bigger one | Wikimedia Commons: public domain or a Creative Commons licence, by file. We only look; name the files that helped in `credits/` |
| `colour/` | The colour of 11,600 buildings' walls, measured in the eight flights | as `air.py` |

Not usable: Google Maps, Street View and its 3D buildings, Bing, Apple (their terms forbid copying from them), 1940s.nyc, 80s.nyc, Flickr without a licence. No picture goes into the repo, only what was read off it.

## How the trees were found (`trees/`)

The City counted its street trees in 2015: 25,000 below 59th Street, their kind and trunk, not their height. Nobody counts the ones in courts, back yards and housing estates, and those are more than half.

1. `nodes.py` and `fetch.py` fetch the pieces of the laser scan that lie over Manhattan south of 60th Street (5.2 GB, 985 million points); `grid.py` makes pictures of them, half a metre a dot: highest point, lowest point,
   and how many pulses came back more than once. Leaves let part of a pulse through, roofs don't.
2. `veg.py` and `odds.py` read from the infrared of eight flights how green every spot is, having learned from the counted street trees and from bare road what each flight's green looks like; the four flights since 2022 again by themselves.
3. `crowns.py` finds the crowns: high enough, green, with leaves that let light through, not a house. A counted street tree takes the crown over it; every other top is a tree of its own.
4. `alltrees.py` makes the list: 54,000 crowns; 700 that are gone since are left out; small ones the count or a park's map knows and the photographs still show green come in, and 1,100 young ones on the sidewalks.
   A tree nobody has named gets a kind that fits its height, its shape and its place (back yards here are mostly tree of heaven, which has the locust's feathered leaf).
5. `tools/city/treesbin.py` writes them to `assets/city/trees.bin` (53,000 trees, 263 KB; a crown that leans out over the roadway is given a trunk at the curb, and what grows on the High Line or on roofs is left out). The streets, the yards and the parks all draw from it (`js/city/worker.js`, `js/city/parks.js`).

Checked by eye against the photographs at five places, from Turtle Bay's gardens to Seward Park. What it can't do: tell a tree from the one that grew into it, or see a tree under a bigger one.

To run it again: `WORK=<folder for 20 GB>`, with `gcache/` (from `tools/yards/ground.js`), `naip/` (the flights, from `colour/get.py`) and `lidar/ept.json` in it, then the scripts in the order above.

## How the buildings got their shapes (`shape/`)

The City's 3D model is from 2014 and simple: of 22,000 buildings south of 59th Street 5,100 had half of their roof more than 1.5 m too high or too low, mostly because setbacks, rear wings and penthouses were missing. The scan knows better.

1. `tanks.py` finds the water tanks: round, 3 to 6 m wide, with a pointed lid, standing free. 1,800 of them. Nearly all that stand in the open, about half where walls stand round them (the Garment District).
2. The City's table of footprints lies 0.93 m beside everything else (its 3D model, the curbs and the scan agree to 10 cm): `foot.py` moves the outlines by `FOOT` in `tools/city/common.py` first. The East Side chat found it; before that,
   the rebuilt houses stood 0.7 m inside their uptown neighbours. `blocks.py` cuts every footprint into flat blocks. Along the outline the scan often shows the wall of the taller house next door: `mine()` takes what stands further in there. (Before that, 270 low houses had a blade of their neighbour on them, up to 200 m high.) A building's steps run along a few straight lines, nearly always parallel to its own walls: it finds those, cuts along them and joins what is level again. Down to a step of 1 m in
   depth and in height. `draw x z out.jpg` shows one beside the scan.
3. `leafy.py`: in low houses with a tree over the back, what the laser met lowest counts, or the tree becomes a wing.
4. `choose.py` lays the City's roofs and the blocks over the scan and takes the blocks only where they are clearly better: 9,413 buildings. What was finished after May 2017 keeps the City's shape (`later()`: 345 buildings, by the year and height in the City's table, with two lists for where the table is wrong); so do buildings under a bridge (the laser met the deck) and those with a room you can go into, which was
   made for the City's own wall (`under.py`). `spikes()` takes off what isn't part of a house: cranes, corners of the tower next door, trees over small houses.
5. `pack.py` keeps them in `blocks.npz` (1.4 MB), so that the tiles can be made again without the scan: `pack.py <folder of tools/city>/shape.pkl back`, then `tools/city/stage2d.py` and `style.py` take them.

After that 600 buildings have half of their roof more than 1.5 m off, and more than half of those were put up since (there the scan is out of date, not the tiles). Of all roof area 22 % is more than 1.5 m off, before it was 44 %. Checked by eye against the scan for eight buildings, from a tower with an eighth-turn corner to a 7 m wide house. What it can't do:
slanted and round roofs (they become steps), ledges narrower than a metre, anything under a roof or a tree.

## How the walls' colours were measured (`colour/`)

The records of the City say brick, stone or nothing at all about an ordinary building, never which brick. The aerial photographs know: they are laid out for the ground, so
every building leans away from the camera and shows the walls on its near side.

1. `get.py` cuts the eight flights out over Manhattan south of 61st Street and turns them like the game; `geom.py` takes walls and roofs from our tiles.
2. `fit3.py` and `smooth3.py` find for every 100 m of every flight how far the roofs lean, by laying the City's roof edges on the edges in the picture; `table.py` writes that to `air.json`.
3. `sun.py` finds where the sun stood from the shadows, `gather3.py` collects the pixels of every wall that nothing hides, those in the sun apart from those in the shade,
   and `feat3.py` turns them into redness, blueness, lightness and near infrared **against the other walls of the same flight that look the same way** (so haze, camera and time of day fall out).
4. `pool.py` joins the flights, without those from before a house was built; `write_seen.py` writes `tools/looks/seen.txt`.
5. `tools/looks/seen.py` says how likely each material of `js/city/walls.js` would read like that. I named 237 buildings by eye first (`eyelab.py`, `eyelab2.py`); the 153 of the second round were never used for the fit:
   red from pale brick is right every time, red from tan 97 in 100, tan from white 99, pale from white 88; the material itself 69 in 100, itself or its neighbour (tan for pale stone, brown for red) 93. From a wall in the shade alone: 36 and 72.
6. `tools/looks/looks.py` multiplies that with what the City's records allow. Of 148 ordinary buildings named by eye 59 had the right colour before and 105 after; plainly wrong were 84 and now 26 to 30.
7. `tools/city/seenbin.py` puts the result over the tiles as they load (`assets/city/seen.bin`, 48 KB) and into `tools/looks/measured.bin` for the tools that make fronts by the hundred.
8. `tools/looks/check.py` lists the hand-made fronts that have another colour than the photographs.

What it can't do: see glass (it shows the sky), narrow courts, walls behind trees; tell limestone from white brick for sure; or read a sign. About one building in ten of those it corrects gets a neighbouring colour.

To run it again: `WORK=<folder for 5 GB> CITY=<folder with all.pkl, see tools/looks/looks.py>`, then the scripts in the order above (numpy, scipy, numba, rasterio, pillow).
