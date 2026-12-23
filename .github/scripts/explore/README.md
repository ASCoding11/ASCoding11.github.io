# How a place in `explore/` gets its map

These scripts turn public survey data into the three files a place loads: `place.json`, `ground.bin` and `sky.bin`. They run by hand, on a computer with Python; the site never runs them. The downloads are large (about 1 GB a place), so work in a folder outside the repo.

```
pip install numpy scipy shapely scikit-image pyarrow laspy lazrs pillow
npm install straight-skeleton            # in this folder, for the roofs (don't commit node_modules)
cd /some/folder/outside/the/repo && S=/path/to/repo/.github/scripts/explore

python3 -I $S/fetch_map.py princeton -74.670,40.336,-74.644,40.353                             # 1. outlines, walks, lawns, names
python3 -I $S/fetch_lidar.py USGS_LPC_DE_DelawareValley_HD_2015_LAS_2017 pr_lidar.npz \
        -74.6594 40.3487 -850 950 -1250 350                                                            # 2. laser heights (usgs.entwine.io lists the surveys)
python3 $S/rasters.py pr -850 950 -1250 350                                                    # 3. bare ground, and what stands on it
python3 $S/survey.py pr                                                                        # 4. each building's height and roof, each tree
python3 $S/build.py pr out && cp out/* /path/to/repo/explore/princeton/                        # 5. the files
```

For the University of Chicago (`ch`) the survey is `USGS_LPC_IL_4County_Cook_2017_LAS_2019`, round -87.5997 41.7886. For the National Mall (`ma`) it is `USGS_LPC_MD_VA_Sandy_NCR_2014_LAS_2015`. For the Statue of Liberty (`li`) it is `NY_NewYorkCity` (2014), which stops at the state line: the New Jersey shore in the view gets its ground from `land` in the table, and its buildings their heights from the map.

- A place has a short name (`pr`), used for its files and its table. Its centre goes in `PLACE` in `common.py` and its edges in `WORLD` in `survey.py`.
- `table_<short name>.py` holds what the data can't know, building by building: the style (`FA` in `explore/js/surfaces.js` lists them), a height for a building newer than the survey, a tower, a building left out because it is modelled by hand, or walls cut back so that a passage goes through.
- `PARTS` in the same table splits a building that the map draws as one shape but that has several heights (International House at Chicago is 16 parts). Each part is a rectangle, a box cut from the outline, or `None` for whatever is left, with its own style and height.
- Princeton's heights are from the 2015 Delaware Valley survey, so anything built since (the new Art Museum, for one) has its height in the table. Chicago's are from 2017.
- **A view beyond the map** (optional): `far.py ma out` makes `far.json` and `far.webp`, the land, buildings, trees and streets out to `FAR` in the table. It needs a wider `fetch_map.py` and a coarser `fetch_lidar.py` first. `place.js` then sets `far` to how many metres you can see.
- **Water:** `JOIN` in the table joins sheets of water that the map draws a few metres apart (under a bridge, say). `FLAT` levels the ground where something modelled by hand stands, and `NOTREE` clears trees the survey saw in a statue or a pinnacle.
- **An island** (the Statue of Liberty): `areas()` in the table changes the map's lawns and paving (brick where the plaza is brick), `open=True` on a building leaves its walls to `landmarks.js` so that people can walk in, `shrubs()` adds hedges and bushes, and `EXTRA` puts anything else the place's own scripts need into `place.json` (the shore, fences, planting pits).
- For a big city in the view, `FAR` can say `city` (how many buildings to keep, the ones that show most), `grove` (trees where the survey has none) and `lawn` (ground to draw as grass whatever the map says).
- **Statues** (optional): `sculpt_ma.py out` makes `statues.bin` (`sculpt_li.py` for the Statue of Liberty, `sculpt_ei.py` for Paris, `sculpt_gi.py` for the Sphinx and the camels, which also saves how light each corner is). `clay.py` is the clay (balls, bones and slabs that melt into one another) and `people.py` has the heads, hands and clothes; `sculpt_ma.py out lincoln` makes one figure and a picture of it to check. It needs `pip install fast-simplification`. `P.mesh` in `parts.js` puts a figure in its place, and `place.js` sets `statues: true`.
- **A place with no laser survey** (the Eiffel Tower, `ei`): skip steps 2 to 4 and run `paris.py` instead, then `build.py ei out` and `city_far.py ei out`. Fetch the map twice, `eiffel` round 2.277,48.848,2.310,48.869 and `eiffelfar` round 2.156,48.767,2.433,48.949. The heights are the Copernicus 30 m model: the tile `Copernicus_DSM_COG_10_N48_00_E002_00_DEM` from the public bucket `copernicus-dem-30m`, saved as `cop.npy` (`np.save('cop.npy', tifffile.imread(...))`). `table_ei.py` holds the river, the quays and the hill by hand, and `up` in `common.py` turns the map. `roofs.mjs` works out the steep Paris roofs, and needs `npm install straight-skeleton`. `city_far.py` takes about three minutes.
- **The pyramids of Giza** (`gi`): no laser survey either, so run `giza.py`, `build.py gi out` and `city_far.py gi out`. Fetch the map twice, `giza` round 31.122,29.968,31.143,29.986 and `gizafar` round 31.055,29.897,31.280,30.071. The height model is the tile `N29_00_E031_00`, saved as `gcop.npy`, and `gcop2.npy`, which is the lower half of `N30_00_E031_00` (its last 1800 rows) with that tile under it. `table_gi.py` holds the level of each pyramid's foot, what was cut into the rock, which outlines on the map are tombs (`FIELDS`), what the map draws but isn't there or is built by hand (`BYHAND`), and how Cairo's houses look and how tall they are, since the map rarely knows.
- `look.py` draws the laser heights with the outlines on top, to check a building.
- Overture takes old releases down after a couple of months, so put the newest date in `fetch_map.py` first.
- After building, run `node explore/tests/places.test.mjs`.
