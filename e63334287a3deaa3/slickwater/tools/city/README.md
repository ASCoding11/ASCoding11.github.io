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
| `stage2c.py <cell>` | buildings: footprint + 3D model + tax lot joined into clean walls and roofs |
| `net.py`, `decks.py`, `roadg.py` | the drivable street graph, the bridges and viaducts, and the paved areas |
| `work3.py all` | each cell's ground (road, sidewalk, curb, park, lot, water) and its paint: lanes, crossings, stop bars |
| `style.py` | what each building looks like, from its age, use, size and district |
| `export.py` | writes `out/t/<x>_<z>.bin` and `out/tiles.json`: copy both into `assets/city/` |
| `graph.py` | `out/roads.json`: the drivable streets with names, lanes, lights and bridge decks (read by `js/city/roads.js`): copy it into `assets/city/` |
| `far.py` | `out/far.bin`, the skyline: every building again with a fifth of the walls, for everything further off than the tiles (read by `js/city/far.js`): copy it into `assets/city/` |
| `node over.js`, `node doors.js` (here) | `assets/city/over.bin` (buildings that reach into the next tile) and the `door` of each place in `js/places.js` |

`drawt.py` draws the finished tiles as a flat map, which is the quickest way to see a mistake.
