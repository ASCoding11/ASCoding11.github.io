# Downtown's old commercial blocks: data behind the landmarks

`rows.py` writes `js/city/landmarks/downtownrows.js`: some 590 buildings of the Tribeca, Seaport, Stone Street and Fraunces Tavern historic districts, from the
landmark commission's building records (NYC Open Data, gpmc-yuvp: address, date, style, material, kind) joined to our outlines and heights. Windows across,
storeys, the shade of a brick or a stone where the record only says "brick" or "masonry", and which building has fire stairs are worked out, not recorded.
`js/city/landmarks/downtownlofts.js` draws them.

    curl -G https://data.cityofnewyork.us/resource/gpmc-yuvp.json --data-urlencode "$where=hist_dist like '%Tribeca%'" --data-urlencode '$limit=2000' -o lpc_Tribeca.json   (and Seaport, Stone Street -> lpc_StoneStreet, Fraunces)
    node tests/play.js tools/landmarks/downtown/cuts.js | grep '^\[\[' > cuts.json
    python3 -I -B tools/landmarks/downtown/rows.py <folder with lpc_*.json> cuts.json

**Run it again after every new cut downtown and every time the city's tiles are made anew**: the middle of a building moves with the tiles.

`fronts.py`: the outline of a building at every height and which of its walls look at a street, for `js/city/landmarks/downtownmarks.js` (`python3 -B fronts.py <id> <x> <z> ...`).

`rows.py` also reads `lpc_Individual.json`: the records of `gpmc-yuvp` with `hist_dist='Individual Landmark'`, without lamp posts, bridges, churches, libraries and the houses other files draw.
