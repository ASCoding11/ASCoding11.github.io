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

After `bake.py`: `python3 tools/parks/shore.py` lays a railing along every stretch of quay on the East River that no park has railed (`shore<n>.json`, lines only; ferry slips, the heliport and the marina
stay open). `rings.py` finds the strips of grass the City has round small squares and `bake.py` paves them (`rings.json`). Pier 15 and the Seaport's piers are in `js/city/parks/eastriver.js`: Pier 15's
upper decks are slabs (solids) one can walk on and under, its stairs and ramp slopes in the ground (`steps` in `parks.py`, a hidden form).
