# Landmarks, bridges, skyline, screens

| What | From | Licence |
|---|---|---|
| Outlines and heights of the buildings | [NYC Open Data](https://opendata.cityofnewyork.us/): 3D Building Model, Building Footprints | free to use |
| The High Line's outline | NYC Open Data: Parks Properties | free to use |
| What the fronts of protected buildings look like: number of floors and bays, stone, brick, dates (read, not copied) | designation reports of the New York City Landmarks Preservation Commission | public documents |
| The buildings themselves, their ornament, the screens and every company on them | made in code for this game | ours |
| The things on the advertisements of Times Square: croissant, cake, rubber duck, security cameras, megaphone, pocket watch, ukulele, avocado, boombox, lime, pomegranate | scanned models by [Poly Haven](https://polyhaven.com/models), photographed in `tools/landmarks/studio.html` | CC0 |
| The figures on the show posters | silhouettes of the game's own people (Microsoft Rocketbox) | MIT |
| Everything else on them: the can, phone, scent bottle, pigeon, skylines, all names and slogans | made for this game; every company and show is invented | ours |
| Lettering on them | Google Fonts (Anton, Bebas Neue, Lobster, Montserrat, Limelight and others) | SIL Open Font License |
| The land beyond the map: borough outlines and tall buildings of Harlem, the Bronx, Queens and Brooklyn (`tools/landmarks/beyond.py`) | [NYC Open Data](https://opendata.cityofnewyork.us/) | free to use |
| The shore of New Jersey and Staten Island | US Census Bureau, cartographic boundary files 2023 | public domain |
| Stone, brick, metal and roof surfaces | the scans in `assets/tex` (see the Light part's credits) | CC0 |

**The West Side's ordinary buildings, 34th to 59th Street** (`js/city/landmarks/midwest-rows.js`, `midwest-blocks.js`, made by `tools/landmarks/westrows.py`): class, year, floors and address from the City's tax lots (PLUTO, NYC Open Data 64uk-42ks); outline, height and colour from our own tiles. Style, trim, fire stairs and shops are our own guess at what is usual for the kind and year, not a record of each house.

**From the government's aerial photos** (NAIP, USDA, flights of 2019, 2022 and 2023, public domain; read with `tools/photos/air.py`, no picture in the repo):
- The apartment houses, pavilions and fountain of Worldwide Plaza, 49th to 50th Street (`midwest7.js`): colour, cream stripes, terraces, the green pyramids and the fountain's place compared by eye with the 2022 and 2023 flights; windows, shops, doors, the garden's planters and the fountain's height are our guess.
- Roofs of the West Side's ordinary buildings, 34th to 59th Street (`midwest-rows.js`, `midwest-blocks.js`, `midwest-cakes.js`): plain coverings take kind and colour from our tiles through the shared engine (style `top: 1`).
- Their wall materials are the ones measured for each building in eight public flights (`js/city/walls.js`, read by `tools/landmarks/tile.py`). On these streets a flight shows a front with only 0.5 to 0.7 pixels for a metre of height, so a single front can still be wrong.
- The West Side's 50 tall old lofts and houses with steps, 34th to 59th Street (`midwest-cakes.js`, `midwest8.js`, made by `tools/landmarks/westcakes.py`): every step's outline and height from our tiles, class and year from the City's tax lots (PLUTO). The stepping, pale walls and paired water tanks were compared by eye with the flights over 35th to 39th Street only. Window style, piers, entrances and their names, loading docks and where each tank stands are our guess.
- Tenth and Eleventh Avenue, 48th to 59th Street (`midwest9.js`: Mercedes House, Haaren Hall, the college's new house, the telephone exchange, 611 West 56th, the Helena, 555 West 57th, the broadcast centre, three car dealers, the trades school): outlines and heights from our tiles; the climbing steps, roof lawns, gables and the glass wedge compared by eye with the 2022 to 2024 flights and, for Mercedes House and Haaren Hall, the laser scan of 2017 (NOAA, public domain; `tools/photos/scan.py`). Window sizes, fins, doors, louvres, dishes, signs and their names are our guess.
- The West Side's 86 newer towers, 34th to 59th Street (`midwest-towers.js`, `midwest10.js`, made by `tools/landmarks/westtowers.py`): outlines, setbacks and storey heights from our tiles, class and year from the City's tax lots (PLUTO), wall material as measured in the aerial photos. Balconies only where the laser scan of 2017 (NOAA, public domain) has points outside the wall on more than half of the floors (`tools/landmarks/westbalcony.py`): 16 stacks on 6 houses; towers finished later have none, and some real balconies will have been missed. Window pattern, entrances, hotel signs, names and roof houses are our guess.
