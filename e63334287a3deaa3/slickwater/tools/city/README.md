# The city pipeline

Turns New York City's open data into the 256 m tiles in `assets/city/`. The game never runs any of this: it only reads the tiles. Run it again only to change the map itself.

Everything comes from [NYC Open Data](https://opendata.cityofnewyork.us/) and the State's [data.ny.gov](https://data.ny.gov/), which are free to use; `CREDITS.md` names each table. You need Python 3 with `numpy`, `shapely`, `pyproj`, `pillow` and `mapbox_earcut`, about 4 GB of free disk and four processor cores (about 25 minutes, most of it downloads).

Run these inside an **empty working folder** (they read and write the current folder), with this folder on the path, for example `W=/tmp/city; mkdir -p $W/{cells,st2,gt,bt,out/t}; cd $W; export PYTHONPATH=<this folder>; python3 -B <this folder>/fetch.py`.

| Step | What it does |
|---|---|
| `fetch.py`, `fetch2.py` | downloads the tables (roads, sidewalks, footprints, parks, trees, hydrants, tax lots, shelters, subway entrances, …) for one box of the city |
| `curl -O https://maps.nyc.gov/download/3dmodel/DA_WISE_GML.zip`, `gml.py DA12` (and `DA13 DA10 DA19`) | the City's own 3D building model, split into walls and roofs per building |
| `stage1.py`, `lev.py` | longitude and latitude to the game's metres (Times Square is 0, 0; +X is east along the streets, −Z is uptown); which road is above which |
| `split.py` | work cells, so four can run at once |
| `stage2d.py [cell …]` (uses `wallrect.py`) | buildings: footprint + 3D model + tax lot joined into clean walls and roofs, each wall with what is in front of it (the neighbour's lot, a street, a yard) and whether it reaches the ground → `st3/`. With `shape.pkl` in the folder (`python3 -B ../photos/shape/pack.py <folder>/shape.pkl back`) 9,413 buildings south of 59th Street get the shape the laser scan of 2017 found in place of the 3D model's, and `style.py` the 1,777 real water tanks (`tanks.npy`, from the same command) |
| `gapsall.py st3` | the check for it: how much of every street front has no wall |
| `roofcol.py` | what each roof is covered with (felt, white or silver paint, tiles, gravel, plants) and its colour, read from the State's 2024 aerial photos → `rk/` |
| `../looks/looks.py <folder> <all.pkl>` | what each building is made of and which of the 44 forms it has (see below) → `looks.pkl` |
| `net.py`, `decks.py`, `roadg.py` | the drivable street graph, the bridges and viaducts, and the paved areas |
| `bridges.py` | the four East River bridges as the laser scan of 2017 measured them: heights, lanes and the Manhattan Bridge's line through its arch, written into `roads.json` (run it last; it may be run again) |
| `work3.py all` | each cell's ground (road, sidewalk, curb, park, lot, water) and its paint: lanes, crossings, stop bars |
| `style.py` | everything on the front that is not in a table: storeys and their heights, shops, stoops, fire escapes, tanks, the dice for the rest → `bt/` |
| `anchor.py` | once only: the point each building goes by (`bX`), so that the landmarks' `cut` lines keep finding theirs after the walls change → `anchor.pkl` |
| `export.py` | writes `out/t/<x>_<z>.bin` and `out/tiles.json`: copy both into `assets/city/` |
| `graph.py` | `out/roads.json`: the drivable streets with names, lanes, lights and bridge decks (read by `js/city/roads.js`): copy it into `assets/city/` |
| `far.py` | `out/far.bin`, the skyline: every building again with a fifth of the walls, for everything further off than the tiles (read by `js/city/far.js`): copy it into `assets/city/` |
| `fixes.py` (here) | puts right in the finished tiles and in `far.bin` what the tables get wrong, from the lists in `fixes/`: `towers.json` has the 78 buildings south of 59th Street the 3D survey lacks (built since about 2015), measured on aerial photos; a line without `tiers` only gives a building another front |
| `seenbin.py` (here) | what the photographs from the air say, laid over the finished tiles as they load: `assets/city/seen.bin` (the material and form of single buildings, the far colour of buildings a hand-made one stands in for, and the roofs of the landmarks that stand for good). Run it again after a merge that brings hand-made houses: how at the top of the file. Raise `LOOKS` in `js/city/city.js` when `seen.bin` has changed since the last push |
| `treesbin.py` (here) | `assets/city/trees.bin`: the 53,000 real trees below 59th Street with their height and width, in place of the count of 2015 in the tiles (which stays in them, for uptown). Raise `WOOD` in `js/city/city.js` when it changes |
| `node over.js`, `node doors.js` (here) | `assets/city/over.bin` (buildings that reach into the next tile) and the `door` of each place in `js/places.js` |

`drawt.py` draws the finished tiles as a flat map, which is the quickest way to see a mistake.

**After every new export** run `python3 -B fixes.py`, `node over.js`, `node ../yards/find.js`, `python3 ../landmarks/villages/build.py` (if it is there) and `node tests/play.js tests/landmarks-each.js`, and commit the tiles only when everything is right: one export adds about 38 MB to the repo's history for good.

## What a tile says about a building

| Field | Meaning |
|---|---|
| `bI` ×8 | form (`F.STYLES` in `js/city/facade.js`), tint (0–7 the form's own colours, from 8 on the material `tint − 8` of `js/city/walls.js`), seed (bits 0–1 trim, 2–3 how dark, 4–6 plain brick behind, 7 dice), flags (1 shop, 2 portal, 4 balconies, 8 glass keeps the form's rhythm, 16–64 dice, 128 a raised door with a stoop), (storey height − 2) · 50, ground floor · 10, storeys, 0 |
| `bH` ×2 | height of the main roof and of the highest point |
| `bX` ×2 | the point the building goes by, in 1/64 m from the middle of the tile (`far.bin`: 1/32 m). `RP.City.cut` looks for this point, so it must stay where it is when the walls change |
| `wX wY wF` | walls. The byte in `wF`: bits 0–1 what is in front (0 the neighbour's lot, 1 a street, 2 a street or park further off, 3 a yard), 4 avenue front, 8 side-street front (for a house: the front with the door), 16 shop, 32 fire escape, 64 cornice, 128 touches the ground |
| `rY rC rX rI` | roofs, triangulated |
| `rK` ×4 | what the roof is covered with (0 felt, 1 white or silver paint, 2 tiles or deck, 3 gravel, 4 plants) and its colour, `sqrt(albedo / 0.5) · 255` |

## A building looks wrong

`python3 tools/landmarks/tile.py <x> <z>` prints the building nearest to a place: the point it goes by, its height and form. Then write one line in a `fixes/<part>.json` of your own (how to: top of `fixes.py`), run `python3 -B tools/city/fixes.py` and look at it:

```json
{"name": "Hudson Commons, 441 9 Av (the old warehouse under it)", "at": [-606.22, 825.16], "form": "daylight", "mat": "blackbrick", "floors": 8, "ground": 5.4, "shop": "a"}
```

It can also stand for a building that isn't there at all (`tiers`). Tiles are binary and don't merge, so a part commits only its list, not `assets/city`; the lead runs the script when the part comes in. Buildings everybody knows are made by hand instead (`js/city/landmarks/`).

## The raised FDR Drive (`fdr.py`, `climb.js`)

Its six roadways (edges 10792 to 10797 of `assets/city/roads.json`, decks 4 to 9) lie where the 2017 laser scan has them: `fdr.py` holds their points, every one [x, z, height over the street], and writes them. Three stretches: South Street from Old Slip to Montgomery Street, the Stuyvesant curve from E 15th to E 25th, Kips Bay from E 27th to E 39th. A roadway is 11.74 m wide, the middles of the two lie exactly that far apart, one barrier stands between them. `js/city/fdrdrive.js` builds it from there; the ground under its low ends becomes road in `js/city/worker.js` (STRIP, half width -6.1), where the City's own paint and painted islands go as well.

After `middle.js`, `graph.py` or `decks.py`, always all four in this order: `python3 -B tools/city/fdr.py && node tools/city/climb.js write && python3 -B tools/city/fdrramps.py && python3 -B tools/city/drive.py lanes` (the last is the drive on the ground, below; after a change to it run the chain twice, since the gaps in the parapets are measured from the ground lanes). The second opens the parapets where an exit or entrance leaves the roadway (`decks[i].gap` = [[side, from, to], ...], side 1 right, -1 left; drawn by `js/city/fdrdrive.js`, solid in `js/city/collide.js`) and moves the lanes in its list LANES away from walls, lawns and islands (in `roads.json` and `paint.json`): `edge: [street, lanes forward, lanes back, width left, width right, parking]` in cm, the last three only where the roadway itself was read wrong (Tenth Avenue below Gansevoort Street). Where the City draws no lines at all (the drive under the platform of the United Nations), its list PAINT gives the whole row for `paint.json`: `edge: [[kind, offset, width, way], ...]`, kinds as at the top of `js/city/paint.js`. A second run of either changes nothing. Raise VERSION in `js/city/roads.js` and `?v=` of `paint.json` in `js/city/paint.js` after them. Look at `tests/cars-lanes.js`, `tests/cars-posts.js`, `tests/cars-ground.js` and `tests/fdr-check.js`.

**Its ramps (`fdrramps.py`, `js/city/fdrramps.js`).** The third command cuts a roadway where a ramp leaves it and adds the ramp as a deck of its own. Everything it writes stands at the very end of `roads.json` (the key `fdr` says where that begins: [nodes, edges, decks]), so a second run first takes it all away again; `climb.js` refuses to write while ramps are there, `fdr.py` removes them. Each ramp is one entry of `RAMPS`: where it leaves (`leave`), its own points [x, z, metres from the lane to the left edge, to the right edge, height over the street], where the roadway is wider beside it (`widen`), the node on the ground where it ends, lamps, one of its portal frames. The heights are the scan's, less the real ground beside the ramp, because our ground is flat. A ramp's deck carries: `ramp` 1, `id`, `w` (left and right edge at every point, metres), `on` ([[deck, 1 = joins, 0 = leaves], ...]), `lamp` ([metres, side]), `foot` (one frame; the others follow every 16 m), `start`/`stop` (where its road begins or ends at a curb), `sign`, `no`. A roadway with a ramp is cut into two edges, but stays one deck: ask `RP.Roads.line(deck)` for the whole line. What it looks like is in `js/city/fdrramps.js` (retaining walls, frames, the striped tongue, the cushion, the overhead signs `SIGNS` at the places the scan has them); how one drives on and off in `js/traffic.js` (`slip`). Steel is violet along South Street and pale green everywhere else (`steel` in `js/city/fdrdrive.js`), as in photographs and on the State's aerial photo of 2024.

## The FDR Drive on the ground (`drive.py`, `drive.json`)

From Corlears Hook to E 15th Street (`park`), from E 25th to E 37th (`kips`) and from E 42nd to E 59th (`un`) the drive runs on the ground. Its barriers and walls are read out of the 2017 scan, its lanes and paint off the State's aerial photo of 2024 (`tools/photos/airbox.py`). A place on it is (s, o): metres along a guide line, northward, and metres to its right, the river's side. `unroll` rolls the scan out flat along the guide, `picture` shows it, `fit` slides every line of `LINES` onto the barrier the scan has there and writes `drive.json`.

`python3 -B tools/city/drive.py lanes` (needs numpy and scipy) is the **last step after `fdr.py`, `climb.js` and `fdrramps.py`** and writes four files from `drive.json`: lanes, widths and junctions of the drive's own edges into `assets/city/roads.json`, their rows in `assets/streets/paint.json`, the flat road under them into `js/city/worker.js` (STRIP, between the two `drive.py` markers: don't edit there), and `js/city/drivedata.js` (`RP.Drive`: `own` = its edges, `lines`, `walls`, `lamps`). It writes whole new values, so it can be run any number of times. Raise VERSION in `js/city/roads.js`, `?v=` in `js/city/paint.js` and WORK in `js/city/city.js` after it.

- `ROADS` and `RAMPS` in it say which edges are the drive and which lead on or off, `LANE` and `CURB` where the lanes lie from the middle, `GORES`, `CHEVRONS`, `BARS` the painted tongues, `OPEN` where a street still crosses at grade (Houston Street, until its overpass stands).
- Field 19 of an edge (`e.beside` in `js/city/roads.js`): 1 = its line begins at its first inner point instead of at its node, 2 = it ends at its last one, 3 = both. A ramp that leaves beside the lanes, not out of their middle, needs it.
- `js/city/drive.js` paints the lines, `js/city/drivewalls.js` builds the median (a low curb, two steel rails, posts of three timbers), the concrete barriers, the retaining walls, the park's iron fence and the two-armed lamps, a piece for every square of the city. `js/traffic.js` keeps cars side by side where the drive has more lanes than the piece before (`onto`) and leaves a lane that only goes up a ramp to those who want it (`leaves`).
- Where a strip of new road cuts an old sidewalk, `js/city/worker.js` takes the curbs away that would stand in the road (`overrun`) and gives the cut a curb of its own (`onNew`).

## Lanes put right (`middle.js`)

`node tools/city/middle.js write` moves, narrows, shuts and joins lanes in `assets/city/roads.json` and writes `assets/streets/paint.json` to match, from the lists NARROW, SHUT and JOIN at its top (piece numbers); HOUSTON and NORTH further down take lights away and open the drive as far as E 111th Street, where traffic leaves the map (`c.out` in `js/traffic.js`). It must start from
files it hasn't changed yet: put both back from the game's branch first. Then run `roadbeds.js` and `offroad.py` (`tools/parks/README.md`), and look at `tests/roads-check.js` and `tests/cars-lanes.js`. Ground under a lane that isn't
road is mended while the tile is unpacked: RELAY (a whole patch becomes road), STRIP (a strip along a line is cut out of the lawn) and GATE (an opening in a building over the road) in `js/city/worker.js`; raise WORK in `js/city/city.js` after any change there.
