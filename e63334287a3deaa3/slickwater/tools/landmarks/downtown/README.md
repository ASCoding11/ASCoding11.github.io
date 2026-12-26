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

SoHo: the same script with `SOHO=1` before it and a folder of its own with `lpc_SoHo.json` (`hist_dist like '%SoHo%'`) writes `js/city/landmarks/sohorows.js`: some 410 stores, lofts and houses in brick and stone. Its iron fronts are
the Villages' (`V.IRON`), buildings after 1930 stay the City's. New there: `grand`, the three-part stores of 1885 to 1916 with arches over several storeys; flag 16, iron and glass at the street on every side, filled with shops by `shopfront.js`;
and painted advertisements on side walls that stand clear of a lower neighbour.

`side.py`, then `SIDE=1 rows.py`: the old buildings that stand in no historic district -> `js/city/landmarks/downtownside.js`. Its cuts.json is the list `tests/cuts.js` writes, with every landmark there is; run it last, after `rows.py` and `SOHO=1 rows.py`. In both scripts' heads: what they read.

`rest.py`: the rows at the end of `downtownoffice.js` (163 ordinary buildings): front by year, use and height, colour where a flight saw it. Everything it marks as a guess should give way to an open photo.

`farlook.js`: after any change of a look in `downtownoffice.js`, writes the material and the form of each tower into `tools/city/fixes/downtown.json`, so that the tile drawn from afar has them too (it shows once the map is baked with `tools/city/fixes.py`, `near.js` and `seenbin.py`).
