# Streets: how the pictures are made

Needs Python 3 with numpy and Pillow. All sources are CC0 (`credits/streets.md`).

    mkdir src && cd src && python3 -I ../fetch.py && cd ..     # downloads the photographs (about 100 MB, not kept in the repo)
    python3 -I leaves.py src out [cells]                       # 16 cells of leaves: assets/streets/leaves.2048.webp, leaves.low.webp
    python3 -I surf.py src out                                 # barks, paint, film, boards: assets/streets/surf.512.webp, surf.low.webp
    node far.js && python3 -I far.py                           # the far trees' pictures: assets/streets/far.webp (needs the web server, see far.js)

`far.webp` is photographed from the game's own trees. Run its two commands again, and raise `VERSION` in `js/city/pool.js`, whenever a tree in `js/city/trees.js`, its leaves or its bark change, or trees will change as they go into the distance.

While the game loads, a worker (`js/city/grow.js`) takes these files apart and grows the trees with the same `pool.js` and `trees.js` as the page. So neither file may touch the page while it loads, and `trees()` and `small()` may use only `P`, `RP.M.rng` and `RP.R.qname`. Without a worker the page does it itself, as before (about half a second more of script).

The cells of the leaf sheet, in order: plane, locust, pear, oak, ginkgo, cherry, elm, box, ivy, umbel, grass, straw, fern, yew, herb, blossom. `js/city/trees.js` and `js/city/park.js` use them by name.

`surf.py` prints the average colour of every surface. When one changes, copy its line into `P.MEAN` in `js/city/pool.js` and raise `VERSION` there, or barks and paint come out in the wrong colour.

Where the woods of Central Park are, and how thick, is `RP.Park.wood(x, z)` in `js/city/park.js` (`LAWN` and `THICK` list the open lawns and the thickets).

`python3 farlow.py` (numpy, pillow) makes `far.low.webp` out of `far.webp`: run it whenever that one is made anew. The game shows the small pictures (`*.low.webp`) first and fetches the full ones after the title (`P.rest` in `pool.js`).

`python3 subway.py <folder>` (needs numpy, shapely and pyproj) downloads the State's and the City's records and writes `assets/streets/subway.json`; what the numbers mean stands at its top. Raise `?v=` in `js/city/subway.js` when it changes.

Brown street signs: `python3 -I districts.py <geojson>` writes `assets/streets/old.json`. Tables in the parking lane: `python3 dining.py <folder>` (the folder of `paint.py`, and after it) writes `assets/streets/dining.json`; `js/city/dining.js` draws them. Scaffolding over sidewalks: `python3 sheds.py <folder>` writes `assets/streets/sheds.json`, the permits of that day; `B.shed` in `js/city/fronts.js` finds each one's building.

What is painted on the road: `node kinds.js <folder>` (reads the ground out of the tiles, 288 MB, not kept in the repo), then `python3 paint.py <folder>` (numpy, shapely, pyproj)
writes `assets/streets/paint.json`; `python3 paintsym.py` (pillow) draws `paint.png`. **Run both again whenever `assets/city/roads.json` or the tiles are made anew**: the records name pieces
of street by number. `js/city/paint.js` drops a record that no longer fits and `tests/streets-check.js` says how many. Raise `?v=` in `paint.js` when a file changes.

Granite block: `python3 setts.py permits.json` writes `tools/tex/setts.json` (which piece of street the City calls cobblestone or asphalt); then `python3 ../tex/paving.py` without a file draws only that part of `assets/tex/paving.png` again. Raise its `?v=` in `js/city/ground.js`.

After `paint.py` comes `python3 -B tools/city/lanes.py <ground cache> write` (needs scipy; `node -e "require('./tools/yards/ground.js')('<cache>')"` makes the cache). It moves lanes that lie off the roadway, in roads.json too. Do not run `paint.py` a second time on roads it has already moved: pieces lose their edge lines. When only signals or crossings changed, keep the old `R` and take the new `X`.

## Wear, covers and parking lots (js/city/paint.js, no data of their own)

- White and yellow paint is cracked and chipped in the shader (`material()`): how old it is comes from the place, so whole streets are older than others. The plates are only worked out near the camera; from afar the average of what is left counts.
- Covers on crossings get a patch (kind 19) or a square of concrete (kind 29) under them, and big junctions get a few covers more: our own, by chance from the place.
- `lot()`: ground of the class "parking" gets bays and cars in two of three, in line with the nearest street, none in a mission's set (`RP.Sets.has`). The class is the City's, the arrangement ours.
- Crossings on West St, 12 Av and 11 Av come from the same step as the others (`WIDE` in paint.py); a fifth number in `X` means a stop line. They are put where the lights and curbs are, not taken from a record of crossings.
- Avenues (three lanes and more, and every street with bus or bike lanes) get trenches, square patches, now and then a steel plate (kind 34) and covers in a line: ours, by chance from the place.
- `walks.py`: three pieces where the bike lane was moved behind its islands, with beige walking space (kind 35) and flexible posts beside it. Run it after `lanes.py`; it only changes those three. If paint.json is made anew it must run again.
- `widths.py`: streets of two ways whose lanes lay on top of each other in the middle (West 106th, East 106th, South Street by the bridge, East 59th). Finds them on the tiles' ground, gives each direction its half. Run after `lanes.py`, before `walks.py`.
- `records.py`: kiosks, bus shelters and newsstands from the City's lists, into `assets/streets/records.json` (js/city/records.js).
- `buses.py`: bus lanes that are red in life and Herald Square's broad crossing, from aerial photos. Run last; a second run changes nothing.
- `crossings.py`: crossings still missing at lights where an island lies in the way (122, most on Twelfth Avenue). Needs `kinds.js` first; run after `buses.py`.
- `lines.py`: lane lines for streets of two lanes and more that had none (8). Needs `kinds.js` first; run last.
- `fdr.js`: puts the FDR Drive from 54th to 63rd Street on its real roadway, two lanes each way beside one shared line (both directions had lain on top of each other). Run after `lanes.py` and `widths.py`; it reads the tiles' own ground and can run again. It prints the line on which `js/city/landmarks/fdr.js` stands its barrier (`LINE`). Checks: `node tests/play.js tests/fdr-check.js`, `node tests/traffic-check.js 1942,-1200 5`.
- `shift.js`: three streets whose lanes lay partly on a curb or among parked cars (South, Monroe, E 33 between Second and First, which goes both ways). Run last; it can run again.
- `flat.py`: which islands in the road are only paint (the City's `median` layer, sub_code 360010; 2,927 pieces on the whole island) → `js/city/flat.js`. `js/city/worker.js` lays them level with the road (`painted`, `curbs`), and moves the lamps, hydrants and racks that had been set against their curb to the sidewalk (`ashore`); `js/city/paint.js` paints the outline and stripes. `RP.City.kind` still says 8 there; `RP.City.flat(x, z)` is true. Check: `node tests/flat-check.js`. Raise `WORK` in `city.js` when `worker.js` changes.
- `canal.py`: the lanes of seven pieces of Canal Street, read off aerial pictures, into `assets/streets/paint.json`. Run once; raise `paint.json?v=` in `js/city/paint.js` afterwards.
- `rotary.py`: the road out of the Holland Tunnel south of Canal Street: two nodes and two edges at the end of `assets/city/roads.json`, the lanes of its pieces in `assets/streets/paint.json`. Can be run again; raise `VERSION` in `js/city/roads.js` and `paint.json?v=` afterwards.
- `yellow.py`: marks in `js/city/flat.js` which painted islands lie between two directions and are yellow. Run it again after `canal.py` or any change to the lanes.

## Where the streets part stands (24 December 2026, for whoever takes over)

Not in the lead branch yet: the blue square at the foot of Tenth Avenue, the road out of the Holland Tunnel, Fulton Street's crossing of West Street. Files of others touched with them:
`js/city/ramps.js` (`hoout`: only the first piece of its floor stays), `js/city/worker.js` (one line in `STRIP`), `js/city/parks.js` (`touch: 'cut'` in `erase`: a pool is cut out of the
ground's triangles instead of dropping them, open water lay along Fulton Street; no bicycle symbols on Route 9A's roadway), `js/city/parks/memorial.js` (uses it), `tools/tex/paving.py`.
Tested: smoke, streets-check, bridges-check, ramps-check with `ONLY=hoout`, traffic, flat, list, cars-rows. Not run: ramps-check for the other tunnels, a walk over the Memorial's ground.

Guesses: where the board at the tunnel's mouth hangs, the stairs of the southern footbridge, the lanes of exits 2 to 5. Not built, no photograph found: the gantry over Canal Street near x 107,
the "Exit 4" sign. Missing: lane arrows and "ONLY" on the tunnel road's bend; cars start at the top of its ramp, not in the tunnel. Crossings nobody has confirmed: Broadway at 23rd,
Fourth Avenue at Union Square, Forsyth at Houston, Christopher at Bleecker. Glass subway elevators, black cast bollards at City Hall and the Hudson River Park's paving symbols are still to do.
