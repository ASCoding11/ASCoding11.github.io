# Squares and parks: from the map to the game

`js/city/parks.js` lays the parks out from `assets/parks/<id>.json`. Those files are made here, from OpenStreetMap (© OpenStreetMap contributors, ODbL; the files in `assets/parks/` are a derived database under the same licence). To make them again:

    sh tools/parks/fetch.sh /tmp/osm                          asks an Overpass server once, slowly, for everything of Manhattan below 72nd Street
    python3 -I tools/parks/load.py /tmp/osm                   osm.pkl: the same in the game's metres (needs numpy, shapely)
    python3 -B -I tools/parks/bake.py /tmp/osm assets/parks bryant union       the parks named, or all of parks.py

`parks.py` holds what the map doesn't know, park by park: levels and steps, kinds of tree and fence, what to leave out. After a change raise `VERSION` in `js/city/parks.js`. `blds.js` prints the City's plain buildings inside a box, which a park that builds its own kiosks must leave out (`cut`). Never use Google's maps, pictures or 3D data.
