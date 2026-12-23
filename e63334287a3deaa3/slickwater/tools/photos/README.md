# Real photographs we may use

| Tool | What it gives | Whose pictures |
|---|---|---|
| `air.py` | The front of any building, stood up straight out of aerial photographs: colour, floors, windows, setbacks (how to at its top) | National Agriculture Imagery Program, US Department of Agriculture: public domain. Eight flights, 2015 to 2025, 0.3 to 0.6 m a pixel |
| `scan.py` | **How high everything really is, to the centimetre**: the floors of a house (`floors x z`), its setbacks, bulkheads and tanks (`tiers`), a street wall seen from the side (`cut`), a block from above (`top`). As it stood in May 2017 | The laser scan of New York of 2017 (NOAA's Digital Coast, data set 9306, collected for the City and the U.S. Geological Survey): public |
| `near.py` | Street photographs near a point, with who took them and under which licence | Panoramax, CC BY-SA 4.0 or etalab 2.0; name the photographer in `credits/` when a building follows one |
| `colour/` | The colour of 11,600 buildings' walls, measured in the eight flights | as `air.py` |

Not usable: Google Maps, Street View and its 3D buildings, Bing, Apple (their terms forbid copying from them), 1940s.nyc, 80s.nyc, Flickr without a licence. No picture goes into the repo, only what was read off it.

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
