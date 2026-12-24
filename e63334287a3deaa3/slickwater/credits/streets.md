# Credits: the streets

Trees, plants, street furniture and the parks are our own work, built in code. The photographs under the leaves and barks are from two libraries that give everything away with no conditions (CC0 1.0, https://creativecommons.org/publicdomain/zero/1.0/).

- **ambientCG** (Lennart Demes), https://ambientcg.com/ , CC0: LeafSet001, 002, 004, 010, 013, 014, 016, 017, 018, 019, 020, 024, 029 and Foliage001, 002, 004, 006, 008. Cut apart, dyed and put together again as sprays of leaves by `tools/streets/leaves.py` (`assets/streets/leaves.*.webp`). Each is at https://ambientcg.com/view?id= followed by its name.
- **Poly Haven**, https://polyhaven.com/textures , CC0: `bark_platanus`, `bark_brown_02`, `sakura_bark`, `trident_maple_bark`. Reworked by `tools/streets/surf.py` (`assets/streets/surf.*.webp`).
- The pictures of far trees (`assets/streets/far.webp`) are taken from the game's own trees by `tools/streets/far.js`.

Where the subway comes up (`assets/streets/subway.json`, made by `tools/streets/subway.py`):

- **State of New York open data**, https://data.ny.gov/d/i9wp-a4ja : "MTA Subway Entrances and Exits: 2024", the Metropolitan Transportation Authority's list of every entrance, its kind, station and lines.
- **State of New York open data**, https://data.ny.gov/d/39hk-dx4f : "MTA Subway Stations", which stations make up a complex, so an entrance carries the name and lines of its own.
- How an entrance looks (rail, lamps, signs, poster) was studied on Wikimedia Commons, looked at only, nothing copied: "14th St 7th Av td (2019-07-11) 02 - IRT", "... 03 - IRT", "... 06 - 154 West 14th Street IRT", "14th St 8th Av td (2019-01-03) 09 - 77 8th Avenue IND", "... 12 - 77 8th Avenue IND", "14th St Union Sq E td (2018-03-22) 07 - Subway".
- **NYC Open Data**, https://data.cityofnewyork.us/d/dwer-xbgx : "Planimetric Database: Railroad Structure", the City's outlines of stairs, ventilation grates and emergency exits; and the borough's outline (gthc-hcne).

The kiosk at Astor Place was modelled after a photograph of 1905 in the Library of Congress, https://www.loc.gov/ (Detroit Publishing Co., det 4a12443, no known restrictions). The photograph itself is not in the game.

What is painted on the road (`assets/streets/paint.json`, made by `tools/streets/paint.py`), from **NYC Open Data**:

- https://data.cityofnewyork.us/d/ycrg-ses3 : "Bus Lanes - Local Streets"
- https://data.cityofnewyork.us/d/mzxg-pwib : "New York City Bike Routes"

The words, bicycles and arrows (`assets/streets/paint.png`) are our own drawing (`tools/streets/paintsym.py`).

Where the trees stand and how thick their trunks are comes from the City's street tree census: see `credits/city.md`.

Where the kiosks with screens, the bus shelters and the newsstands stand (`assets/streets/records.json`, made by `tools/streets/records.py`): **NYC Open Data**, https://data.cityofnewyork.us : "LinkNYC Kiosk Locations" (s4kf-3yrf), "Bus Stop Shelters" (t4f2-8md7), "NewsStands" (w9zq-xm8b), read on 23 December 2026. Only the places are used; what stands there is ours.

Which corners have brown street signs and old lamps (`assets/streets/old.json`, made by `tools/streets/districts.py`): **NYC Open Data**, https://data.cityofnewyork.us/d/skyk-mpzq : "Historic Districts" (Landmarks Preservation Commission).

Where restaurants have tables in the parking lane or on the sidewalk (`assets/streets/dining.json`, made by `tools/streets/dining.py`): **NYC Open Data**, https://data.cityofnewyork.us/d/fpeh-f7ci : "Dining Out NYC Locations". Only the places are used, no restaurant's name; what they look like is our own.

Which buildings have scaffolding over the sidewalk (`assets/streets/sheds.json`, made by `tools/streets/sheds.py`): **NYC Open Data**, https://data.cityofnewyork.us/d/rbx6-tga4 : "DOB NOW: Build – Approved Permits", sidewalk sheds with a permit on 23 December 2026. Only the places are used.

Which streets are granite block (`tools/tex/setts.json`, made by `tools/streets/setts.py`, drawn into the red of `assets/tex/paving.png`): **NYC Open Data**, https://data.cityofnewyork.us/d/tqtj-sjs8 : "Street Construction Permits (2022 - Present)", the pavement each permit names for its block, as of 23 December 2026. That Ericsson Place still has its blocks: Landmarks Preservation Commission, Tribeca West Historic District report (LP-1713, 1991).

**Looked at, not used:** street photos on [Panoramax](https://panoramax.xyz) by motocultrice, iragersh1 and cquest (CC BY-SA 4.0 or the French open licence): how road paint cracks and chips, the greens of the bike lanes, the squares of concrete round manhole covers. Nothing in the game is made from the photos themselves.

- Subway house at 72nd Street (`js/city/landmarks/stations.js`): described in the Landmarks Preservation Commission's designation report LP-1021 (City of New York, 1979). Its size and roof, those of the glass house across the street, and the stair at Eighth Avenue and 40th Street: "2017 NYC Topobathy Lidar" (NOAA, public domain), measured. The painted corner at Ninth Avenue and 40th Street: looked at in pictures of the National Agriculture Imagery Program (USDA, public domain). No picture is in the game.

Bus lanes of 42nd Street and Madison Avenue, how deep crossings are painted and Herald Square's crossing: measured on aerial photos of the National Agriculture Imagery Program (USDA, public domain, 2023). No picture is in the game.

Islands that are only paint: "NYC Planimetric Database: Median" (City of New York, NYC Open Data, public domain), checked against "2017 NYC Topobathy Lidar" (NOAA, public domain).

The deck over the FDR Drive at Sutton Place (`js/city/landmarks/fdr.js`): its outline, that it is level, and where the houses stand on it were measured on "2017 NYC Topobathy Lidar" (NOAA, public domain). Columns, wall, stair and planting are our own.
- Where cars stand on 50 blocks of side street (`G` in `assets/streets/paint.json`, made by `tools/streets/curbs.py`): City of New York, Department of Transportation, "Parking Regulation Locations and Signs", NYC Open Data, https://data.cityofnewyork.us/d/nfid-uabd . The aerial photo of 2023 of West 35th Street was looked at only.
- The missing pieces of the Hudson River path (`js/city/greenway.js`): their ends are where `assets/parks/hud*.json` (OpenStreetMap, ODbL) leaves off; the bends and the lines were looked up on New Jersey's public air photograph of 2023. YIELD TO PEDS is our own lettering.
- Bus stops (`assets/streets/stops.json`, made by `tools/streets/busstops.py`): Metropolitan Transportation Authority / State of New York, "MTA Bus Stops", Open Data NY, https://data.ny.gov/d/2ucp-7wg5 (the 2026 timetable), with the City's borough boundaries (NYC Open Data, gthc-hcne). The sign, the plate and the machines are our own drawing; how they stand was looked up in photographs named "23rd St 3rd Av", "23rd St 10th Av td" and "23rd St 11th Av td" on Wikimedia Commons, none copied.
- Fire alarm boxes (`assets/streets/callboxes.json`, made by `tools/streets/callboxes.py`): Fire Department of New York, "In-Service Alarm Box Locations", NYC Open Data, https://data.cityofnewyork.us/d/v57i-gtxb (which corner of the crossing is our choice: the list gives only its middle). The box is our own model, its shape looked up in the photographs "14th St 9th Av Hudson St td (2019-01-03) 03" and "04 - Call Box" on Wikimedia Commons; the steel posts in "42nd St 6th Av td (2018-05-18) 02", "10" and "11" there and in the State of New Jersey's aerial pictures of 2023, none copied.
- The colours of the street signs (black Downtown, blue round 34th Street and Grand Central) and the red foot of the bus sign were looked up in photographs on Wikimedia Commons, none copied: "Broadway Street Sign 007", "Lower Manhattan August 2025 026", "Broad St & Wall St", "34th Street (6279769200)", "East 42nd St. at Madison Ave. - New York, NY, USA - August 18, 2015 - panoramio", "Citicorp Center Oct 2020 19", "57th St Lex Av td 07". The white lattices on five junctions were traced from the State of New Jersey's aerial pictures of 2023.
- The green vent post of a street vault is our own model; its shape was looked up in the photograph "New York City street vent" on Wikimedia Commons (not copied, its graffiti left off). Where they stand is our guess: we found no public list.
- West Street and Twelfth Avenue, Route 9A (`js/city/highway.js`): the pale concrete, the low stone walls, the green lamps, signals and bollards and the big green signs are our own models and drawing. Looked up, none copied, in photographs on Wikimedia Commons: the series "2024-05-20 … View north / south along … New York State Route 9A (West Side Highway)" from the Battery Park Underpass, the West Thames Street, Liberty Street and Tribeca bridges and "2024-06-17 …" from the overpass at West 46th Street; for the signs and bollards "West Side Highway - panoramio", "West Side Highway 008", "WTM3 Buddy Crew 0041", "At New York, USA 2017 276", "NY 9A north exit 3", "5", "7", "8", "NY 9A south 42nd St" and "NY 9A shields". Lanes, islands and planting were compared with the State of New Jersey's aerial pictures of 2023 and the State of New York's of 2024. Where the signs hang is read off those photographs to about a block.
- The bicycle path from Chambers Street to Battery Place (`js/city/bikeway.js`, traced by `tools/streets/bikeway.py`): its strip and its beds are the City of New York's planimetric sidewalk map (NYC Open Data, public domain), checked against "New York City Bike Routes" (https://data.cityofnewyork.us/d/mzxg-pwib). Plants, lines and posts are ours, after the photographs above.
