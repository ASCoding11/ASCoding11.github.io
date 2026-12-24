# Tools for the landmarks

- `tile.py` reads the finished tiles in `assets/city/t/`. `python3 tile.py <x> <z> <r> <n>` lists the buildings round a place: middle, height, box, `(tile x, tile z, number)`.
- `python3 sect.py <x> <z> <r> <n> [tolerance]` prints what a building looks like in plan at every height, in the world's metres: the outlines the files in `js/city/landmarks/` are built from.

They need Python 3 with `numpy` and `shapely`.

- `tiers.py` makes clean outlines, tier by tier, for `js/city/landmarks/mideast-data.js` from `mideast.json`

- `aerial.py <x> <z> <half-width> <out.jpg>` a place from above, turned as in the game, with a grid of the world's metres (needs pyproj and pillow; for looking at only)
- `camd.js` a camera on the real game that stays open and reads a changed landmark file again in seconds; how to ask it for pictures is at its top
- `highline.py` the High Line's middle line and outline from the City's parks data (needs pyproj)
- `under.py` what lies under each East River bridge, metre by metre: land, water or no data (where its towers and piers can stand)
- `onroad.py` which of the City's buildings stand through a bridge's or viaduct's deck (they are cut in `js/city/bridges.js`)
- `plans.py who <x> <z>` lists the buildings round a point; `plans.py <id> <x> <z> ... [-t tolerance] [-s metres]` prints their outlines level by level, in decimetres from the middle, ready for `L.plans` in `js/city/landmarks/fidi.js` and `civic.js`
- `ground.py <x> <z> <r> <n>` what the ground is made of round a point (road, sidewalk, lot, plaza, grass) and the outline of each piece
- `eastside/build.py <db.pkl> <edges.json>` outlines, floors, years and street fronts of the East Side's buildings for `js/city/landmarks/eastsidedata.js`: the City's records joined with the tiles; `SKIP` holds the ones somebody else has made
- `siderows.py <folder>` the ordinary houses between Fifth and Eighth Avenue, 42nd to 59th: runs westrows.py, westcakes.py and westtowers.py with those bounds and writes `sidehouses.js`, `siderows.js`, `sidecakes.js` and `sidetowers.js` (how is at the top of the file).
- `eastside/lofts/` how the East Side's second list and its low rows were made, run from the game's folder with `WORK=<a folder of your own>`: `db.py` (tiles joined with the City's lots), `edges.py`, `pick.py`, then `eastside/build.py … west` for the outlines (`eastsidedata2.js`); `both.py` measures storeys, stoops, fire stairs and cornices in the laser scan (`floors.py`, `fronts.py`), `houses.py` puts them on the houses, `tanks3.py` finds the water tanks; `lines.py` writes `eastsidelofts.js` and `eastside/low.py` writes `eastsiderows.js`. The scripts as they were run: the downloads they start from are not in the repo
- `eastside/low.py <cuts> <houses> north` and `eastside/build.py ... north` make the last ordinary fronts of the whole area, 14th to 42nd Street, Fifth to the river (`eastsiderows2.js`, `eastsidedata3.js`); with `turtle` instead of `north` 42nd to 49th, Lexington to the river (`eastsiderows3.js`, `eastsidedata4.js`).

Checks in the real game: `node tests/play.js tests/landmarks-check.js` (built, budget, walking over the Brooklyn Bridge), `node tests/play.js tests/landmarks-solid.js` (walls you could walk through) and `node tests/play.js tests/landmarks-drive.js` (a car over every bridge, the ramps round Grand Central). `node tests/play.js tests/downtown-check.js`: Downtown's triangles, the walk through the Municipal Building's arch, up the courthouse steps and into Castle Clinton, and the memorial's parapet (`ONLY=arch,steps` does some of them). `js/city/landmarks/walls.js` makes the walls solid that a file forgot, for every landmark that cuts a building.

`ads.md` tells how the advertisements of Times Square are drawn. `beyond.py` makes the land beyond the map (`assets/landmarks/beyond.bin`): what to download stands at its top.

# How to make a landmark, from the outline to the finished building

The kit, line by line, stands at the top of `js/city/landmarks.js`. This is the order of work, an example, and the mistakes already made.

1. **Which.** `python3 -B known.py chelsea A todo`. Use the id it prints. Where it says `check`, the place was found by a neighbour's house number: look first.
   Then the city's own list: `Q=low AREA=own BOX=x0,z0,x1,z1 node tests/play.js tests/register.js` prints how many protected buildings of each historic district stand in the game by hand and which are still plain, with their place, address, year, style, material and architect (`register.json`: 6,220 buildings south of 59th Street from the Landmarks Preservation Commission's open data; `AREA=soho`, `noho`, `gansevoort` ... for a district, `ALL=1` for the made ones too).
2. **What stands there.** `python3 -B tile.py <x> <z> 40 6` lists the buildings: `c` is the point to cut at. A big one is often several (a tower, its wing, its mechanical floor): cut each. `sect.py <x> <z> 30 2 1.5` prints the outline at every height. Never draw an outline from memory. Heights in the City's data can be badly wrong for buildings newer than the survey (45 m for a tower of 268): compare with a published one.
3. **Shell**, then look, then **detail**, then look again by day, at night and on Low.

```js
S('stud',  { bay: 4.6, fh: 6.6, w: 3.3, h: 5.2, sill: 0.8, n: 2, px: 3, py: 5, tex: 'brickbuff', wall: '#84675c', mu: '#4b3f35' });   // bays of 4.6 m, floors of 6.6
S('studP', { kind: 0, tex: 'stucco', wall: '#c4b092' }, 'stud');                       // the same, but plain, for cornices
L.add('west40_80', {                                                                   // the id from known.py, written out
  x: 302, z: 419, near: 140, local: true, cut: [[298.3, 421.5, 2]],                    // cut: c from sect.py and 2 m round it
  shell: function (k) {
    var A = k.rect(287.4, 409.9, 317.6, 428);                                          // x0, z0, x1, z1
    k.prism(A, 0, 7, 'studP', { plain: true }); k.prism(A, 7, 48.8, 'stud', { t: 1.6 });
    k.cornice(A, 47.4, [[0, 0], [0.3, 0.2], [0.5, 0.8], [1.2, 1.2], [1.2, 1.7], [0, 2]], 'studP'); k.cap(A, 49, 'gravel');
    k.solid(302.5, 419, 15.1, 9, 0, 48);                                               // middle and HALF its size. The cut took the old walls with it
  },
  detail: function (k) {                                                               // only within 140 m
    k.at(302.5, 409.9, Math.PI); k.quad([-1.2, 0.05, 0.2], [1.2, 0.05, 0.2], [1.2, 3, 0.2], [-1.2, 3, 0.2], 'door'); k.at();
  }
});
```

- **Roofs colour themselves.** A flat roof (`k.cap`, or `top:` of a prism) in one of the plain coverings (`gravel`, `tar`, `vTar`, `tsRoof`: styles with `top: 1`) shows what the photographs from the air show at that place, felt, white or silver paint, tiles, gravel or plants, in its own colour, drawn like the City's own roofs. A roof that needs its own look (copper, a lawn, a deck) takes a style without `top`.
- **`local: true`** for everything that isn't seen over the roofs from a kilometre away: it costs nothing while you are elsewhere. Its x and z must lie in the same square of 256 m as the building it cuts.
- **Which way things face.** +z is downtown, +x is east. `k.at(x, z, yaw)`: 0 faces downtown, `Math.PI` uptown, `Math.PI / 2` east, `-Math.PI / 2` west. In the test cameras it is different: 0 looks uptown, 90 east.
- **Landmarks added in a loop**: write `// made: id1 id2` in the file, or known.py doesn't count them.

Look and measure (a server on the repo's root first: `python3 -m http.server 8971`):

- `PAGE=landmarks.html node tests/shot.js "q=medium" /tmp/a_ "front:275,1.7,392,140,20"`: x, y, z, yaw, pitch. `&dark=1` is ten at night, `q=low` a slow laptop.
- `node tests/play.js tests/landmarks-each.js`: builds and weighs every landmark, and fails when two styles share a name. In the page, `RP.Landmarks.weigh(RP.Landmarks.by.west40_80)` weighs one.
- `node tests/play.js tests/landmarks-local.js`: they come and go. `tests/landmarks-check.js`: the budget.

Mistakes already made:

- **Two styles with one name.** Styles are shared by all files, and the later one repaints the earlier one's buildings: Rockefeller Center turned black granite this way. Begin yours with letters of your area (`chBrick`). The console warns.
- **Which colour?** A wall comes out on average in the hex you write (the scan only brings the variation), a little warmer in the sun. Red tenements on open photographs of Ninth Avenue: hue 11 to 17 degrees, (max - min) / max
  .45 to .57 in the sun, so write bricks of about .44 (`#815548`, dark `#664239`, orange `#946653`): less looks like dust, more like toys. Which house is red, tan or pale is not for the dice: `tools/looks/check.py` compares every hand-made
  front with what eight flights of the government's aerial photographs show, and `tile.py` gives the measured material (`tools/looks/measured.bin`) to everything that makes fronts from the tiles.
- **Windows gone.** `k.face` laid over a wall of the shell needs `deep` around -0.1 to -0.15, or the glass in its openings lies behind that wall.
- **A picture that is all brick or all black**: the camera stands inside a house. Take a point in the street.
- **k.solid counts in the world's metres**, whatever `k.at` says, and takes half sizes.
- **Flat bands on a wall** must lie clear of it (0.1 to 0.3 m), or they flicker from afar or vanish on a curve.
- **`k.box` with `plain: true`** unless you want windows in a pillar.
- **Beauty in the wrong place.** The outline, the colour, the rhythm of the windows and the one odd thing decide whether a New Yorker knows it. The door handles don't.

`chelsea-rows.py <folder>` writes `js/city/landmarks/chelsearows.js`, the old houses between 14th and 34th Streets, the way `villages/rows.py` does for the Villages (`chelsea-cuts.js` tells it which buildings the chelsea landmarks already take). Run it again whenever the tiles are made anew. `chelsea-lofts.py <big.json>` does the same for the lofts of Ladies' Mile, Madison Square North and West Chelsea (`chelsealofts.js`); run it after `chelsea-rows.py`. `chelsea-fronts.py` measures the fronts along a street, for the signs and stalls of `chelsea-street.js`.

Midtown East's other towers (glass slabs, hotels, setback brick): `mideast-towers.json` says where they stand, `python3 -B tools/landmarks/tiers.py tools/landmarks/mideast-towers.json js/city/landmarks/mideast-towersdata.js` makes their outlines, and `js/city/landmarks/mideast-towers.js` has one line for each: its skin, colours, ground floor and top. To add one: a line in the json, one in `T` and its middle in `CUT`.

The small landmarks between them (mansions, stables, clubs, modern houses) are in `mideast-small.js`: one entry each, with its front, outline and a list of openings. After adding any landmark here, refresh `cuts.json` and run `mideastrows.py` again so no town house stands in the same place.

More tools: `wallgaps.py` finds roof edges in the tiles with no wall under them (see its first lines). `mideastrows.py` makes `js/city/landmarks/mideast-rows.js`, the East Side's town houses, from three downloads; run it again when the tiles change, like `villages/rows.py`.

**Chelsea's rows and lofts from the register:** `chelsea-register.py <folder>` turns `register.json` into `lpc_z.json` (houses) and `big_z.json` (stores, lofts, markets) there; then `chelsea-rows.py <folder>` and `chelsea-lofts.py <folder>/big.json <folder>/big_z.json`, in that order. Whatever a hand-made Chelsea landmark cuts is left out by itself; what other parts made by hand is in `chelsea-others.json`. ALWAYS run `node tests/play.js tests/chelsea-doubles.js` afterwards (WRITE=1 adds what it finds there): the makers once hid the Flatiron. Covers 14th to 34th Street and the meatpacking district (`Gansevoort Market`), whose buildings get the iron awning.

**SoHo west of Broadway's middle:** `chelsea-soho.py <folder>` reads the two designation reports (LP-0768, LP-2362 as `pdftotext -layout`) and `made.txt` (what others built; how to make each is at the top of the file) and writes `js/city/landmarks/sohofronts.js`; `chelsea-soho.js` draws it. `show` prints what the reports gave for each house. Run `tests/chelsea-doubles.js` and `tests/landmarks-twice.js` afterwards.
