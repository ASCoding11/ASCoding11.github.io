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
- Roofs of the West Side's ordinary buildings, 34th to 59th Street (`midwest-blocks.js`): kind and colour as in our tiles. Compared by script with the 2023 flight on 2,153 roofs of the area, lightness agrees at 0.77 (1 would be perfect).
- Their wall colours are NOT corrected from the photos: on these streets the flights show a front with 0.5 to 0.7 pixels for a metre of height, and two flights disagree about the same front's colour (0.1 for hue, 0.4 for lightness). They stay as our tiles have them.
- The West Side's 51 tall old lofts and houses with steps, 34th to 59th Street (`midwest-cakes.js`, `midwest8.js`, made by `tools/landmarks/westcakes.py`): every step's outline and height from our tiles, class and year from the City's tax lots (PLUTO). The stepping, pale walls and paired water tanks were compared by eye with the flights over 35th to 39th Street only. Window style, piers, entrances and their names, loading docks and where each tank stands are our guess.
