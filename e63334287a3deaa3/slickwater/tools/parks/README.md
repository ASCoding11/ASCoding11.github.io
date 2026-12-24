# Squares and parks: from the map to the game

`js/city/parks.js` lays the parks out from `assets/parks/<id>.json`. Those files are made here, from OpenStreetMap (© OpenStreetMap contributors, ODbL; the files in `assets/parks/` are a derived database under the same licence). To make them again:

    sh tools/parks/fetch.sh /tmp/osm                          asks an Overpass server once, slowly, for everything of Manhattan below 72nd Street
    python3 -I tools/parks/load.py /tmp/osm                   osm.pkl: the same in the game's metres (needs numpy, shapely)
    python3 -B -I tools/parks/bake.py /tmp/osm assets/parks bryant union       the parks named, or all of parks.py

`parks.py` holds what the map doesn't know, park by park: levels and steps, kinds of tree and fence, what to leave out. After a change raise `VERSION` in `js/city/parks.js`. `blds.js` prints the City's plain buildings inside a box, which a park that builds its own kiosks must leave out (`cut`). Never use Google's maps, pictures or 3D data.

`over=True` in `parks.py` (Central Park, `cp0` to `cp7`) leaves the City's own ground, trees, lamps and benches where they are and adds only rocks, walls, fences and playgrounds.
Climbable rocks are the rows `r` of a park's file. The memorial and the High Line's way through its buildings are written by hand: `js/city/parks/memorial.js`, `through.js`.

`node tests/play.js tests/parks-check.js` walks over the stairs, bridges and rocks (`ONLY=bow,rock` for some) and pushes a body along the whole High Line
(`ONLY=line`, `PART=0/3` for a third of it): run it after anything changes near the deck.

An estate (Stuyvesant Town, Penn South) takes its blocks and towers from the City: `node tools/parks/kinds.js x0 z0 x1 z1 out.bin`, then `python3 -I tools/parks/blocks.py name x0 z0 x1 z1 out.bin`
writes them into `blocks.json`, and `blocks='name'` in `parks.py` keeps lawns and trees off the towers.

`python3 tools/parks/lots.py` lists the Yards' open lots that lie in a park (`assets/parks/lots.json`). The Yards leave those alone, or every pier would get a second railing. Run it after a park is added
or `assets/yards/lots.json` changes. `nobench` and `norail` in `parks.py` keep benches and the railing at the water out of a box; `lift` in `js/city/parks/*.js` puts a whole park on a roof (the Elevated
Acre); `forms` are shapes of our own one can walk on (skate bowls, boulders).

After `bake.py`: `python3 -B tools/parks/stairs.py` takes fences and low walls out of the subway's stairs (`look` only tells what it would do); running it twice changes nothing. A park house (`h` in a park's file) can also be in the
lists of plain houses in `js/city/landmarks/`, then two stand in one place: `js/city/parks/heraldfree.js` takes those out of the lists and keeps shop fronts off them.

After `bake.py`: `python3 tools/parks/shore.py` lays a railing along every stretch of quay on the East River that no park has railed (`shore<n>.json`, lines only; ferry slips, the heliport and the marina
stay open). `rings.py` finds the strips of grass the City has round small squares and `bake.py` paves them (`rings.json`). Pier 15 and the Seaport's piers are in `js/city/parks/eastriver.js`: Pier 15's
upper decks are slabs (solids) one can walk on and under, its stairs and ramp slopes in the ground (`steps` in `parks.py`, a hidden form).

The Reservoir's railing, stone edge and running track (`res0` to `res7`) come from `reservoir.py`; how to run it stands at its top. `bake.py` drops their rows (and those of `shore`) from `index.json`: run it and `shore.py` again afterwards.

`hand='riverpark'` in `parks.py` takes a park's ground, fences, trees and places to play from a module (`riverpark.py`: East River Park, traced from air photos and the City's plan) in place of the map's; `gridIn=[x0, z0, x1, z1, size]` cuts the ground small only
where `h` in `js/city/parks/*.js` bends it. After baking `east0` to `east3` put back the `shore` and `res` rows of `index.json` (their files don't change) and run `roadbeds.js` and `offroad.py` for the four.

## Central Park's knolls

`hills.py` writes `assets/parks/hills.json`: how far each lawn between 59th and 72nd Street stands above the paths round it. Paths, drives, lakes, courts and what we built stay level.
The ground heights come from the U.S. Geological Survey in one picture (keep it outside the repo):

    curl -o dem.tif "https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer/exportImage?bbox=-73.9845,40.7625,-73.9615,40.7785&bboxSR=4326&imageSR=4326&size=1940,1780&format=tiff&pixelType=F32&interpolation=RSP_BilinearInterpolation&f=image"
    node tools/parks/kinds.js -270 -2470 572 -1140 kinds.bin
    python3 -B -I tools/parks/hills.py dem.tif kinds.bin assets/parks/hills.json '<boxes>'

`<boxes>` are the places in `js/city/parks/central.js` that stay level, [x0, z0, x1, z1] each:

    [[150,-2235,262,-2105],[200,-2050,345,-1965],[22,-2325,90,-2272],[255,-2400,345,-2280],[355,-1385,402,-1330],[92,-1614,134,-1570],[240,-1455,322,-1370],[495,-1600,530,-1562],[205,-1196,316,-1143],[416,-1776,432,-1758],[470,-2455,494,-2432],[416,-2348,432,-2332],[-160,-2160,-130,-2130]]

Run it again when a building or a rock is added there. `js/city/parks/hills.js` reads the file and lifts the floor, the lawn, the trees and the undergrowth.

## Highways that run through a park

OpenStreetMap's outline of a park beside a highway often reaches across it. After `bake.py`, or after lanes moved in `assets/city/roads.json`, with the parks concerned:

```
node tools/parks/roadbeds.js /tmp/roads.json ungarden east0 corlears vietnam eastway0 hud14
python3 tools/parks/offroad.py /tmp/roads.json
```

The first lists the asphalt and lanes in those parks, the second takes ground, trees and benches off them. It can run twice. Raise VERSION in `js/city/parks.js` afterwards.
