# Downtown: notes and credits

The buildings from the Battery to Canal Street (`js/city/landmarks/fidi.js`, `civic.js`), the memorial and its trees.

| What | From | Licence |
|---|---|---|
| Outlines and heights | New York City's 3D building model and building footprints (NYC Open Data), printed by `tools/landmarks/plans.py` | public, see `city.md` |
| Heights of the storeys of 100 Church Street, 101 Barclay Street, 75 Park Place, 32 and 42 Broadway, 1 York Street, the house at Church and Vesey Street and the loft at White Street | measured in the laser scan of 2017 (NOAA, `tools/photos/scan.py`) | public domain, see `city.md` |
| Streets, sidewalks and squares they stand on | NYC Open Data, through the game's own city tiles (`tools/landmarks/ground.py`) | public, see `city.md` |
| How these fronts look: 25 and 26 Broadway, 48 and 14 Wall Street, the Custom House, the Potter Building, Delmonico's, 70 Pine Street | read and looked at in the Landmarks Preservation Commission's designation reports LP-1928, 1930, 2025, 1949, 0020, 1948, 1944, 2441 | reference only: nothing is copied from them |
| Some 590 stores, lofts, warehouses and counting houses of Tribeca, the Seaport, Stone Street and the Fraunces Tavern block: address, date, style, material | NYC Landmarks Preservation Commission, Individual Landmark and Historic District Building Database (NYC Open Data, gpmc-yuvp) | public data; joined to our outlines by `tools/landmarks/downtown/rows.py` |

Everything else (windows, columns, crowns, the falling water, lettering, night light) is made in code. No photograph, scan or model of a building is in the game, and nothing from Google. The other fronts were made from general knowledge and have **not** been compared with a report or a photograph yet (LP-0040, 0079, 1935, 1936, 1941, 2024, 2029 and 2194 were read in part and showed nothing wrong; 120 Broadway still lacks its great arched doorways).

## Ours, not real

- Companies, shops, hotels and the police have no real names or logos: the ferry says HARBOR FERRY, police headquarters says CITY PATROL, the firehouse has no number.
- The red shape on the plaza at Broadway and Liberty Street is our own. The real one is a sculpture by a modern artist and is not copied.
- The memorial shows no names, on purpose, and nothing in the game happens there.

## Known to be simplified

- Many inside details, back walls and rooftop machines are left out or guessed.
- The open arcade under the south end of the Municipal Building is closed in the game.
- Independence Plaza, the federal building and 375 Pearl Street are plain masses with the right outline, height and rhythm of windows.

## The protected landmarks of `downtownmarks.js`

Which buildings are protected, their dates and architects: NYC Landmarks Preservation Commission, *Individual Landmark Sites* (`buis-pvji`) and
*Individual Landmarks and Historic District Building Database* (`gpmc-yuvp`), NYC Open Data. Outlines and heights: the city's building footprints, as everywhere in the game.
The fronts were drawn after the descriptions in the commission's designation reports LP-1243 (Liberty Tower), 2056 (Whitehall), 1999 (21 West Street), 2038 (American Tract
Society), 1937 (Bennett), 1753 (Broadway-Chambers), 2191 (Morse), 2031 (Times, 41 Park Row), 1751 (Home Life and Postal Telegraph), 1927 (Bowling Green Offices), 1942 (Beaver),
2431 (Mutual Reserve), 1951 (56-58 Pine), 0077 (Evening Post), 1955 (American Bank Note), 2515 (Curb Exchange), 1943 (Seligman), 1759 (Ahrens), 2178 (Keuffel & Esser), 2432
(Rogers, Peet), 0962 (Excelsior), 1950 (Down Town Association), 1224 (Cary), 0076 (Lawyers' Association), 0087 (Engine 31), 1719 (Engine 7), 0829 (Battery Park Control House),
0078 (St Peter's), 0092 (St James), 0055 (John Street Methodist) and 2167 (St George's Syrian). Only the facts were used; exact measures, window counts and shades are estimates.
Drawn from the database alone, without a report: Mariners' Temple, the First Precinct, the Dickey house and 94 Greenwich Street.

120 Broadway (Equitable Building): base, entrance arches, bays and bands after the designation report LP-1935 (1996), text and photographs read, nothing copied.

100 Broadway (LP-1934), 65 Broadway (LP-1932), 71 Broadway (LP-1933) and 25 Broad Street (LP-2074): bays, storeys, bases and tops after the designation reports.

1 Broadway (LP-1926), the Church of Sea and Land (LP-0094), the Pike Street synagogue (LP-1960) and the Chatham Square library (LP-2098): after the designation reports and the photographs in them.

SoHo (js/city/landmarks/sohorows.js): the building records of the two SoHo-Cast Iron historic districts, NYC Open Data gpmc-yuvp, joined to the City's 3D model. Shades of brick, shops, fire stairs, water tanks and painted advertisements are ours, and so are the firms on them.

The Seaport (js/city/landmarks/fultonstreet.js, downtownrows.js): Schermerhorn Row and its neighbours from the same records of the City (South Street Seaport Historic District); the furniture of Fulton Street, its strings of bulbs and the anchor are ours.

478 Broadway (js/city/landmarks/downtownmore.js): SoHo-Cast Iron Historic District designation report (LP-0768, 1973), New York City Landmarks Preservation Commission.

The Commons (four buildings in downtownrows.js): African Burial Ground & The Commons Historic District, NYC Open Data gpmc-yuvp.
Barclay-Vesey Building and 60 Hudson Street (downtowntowers.js): Landmarks Preservation Commission designation reports LP-1745 (1991) and LP-1749 (1991), texts, plans and photographs used as reference only.
32 Sixth Avenue, 90 West Street and the Downtown Athletic Club (downtowntowers.js): designation reports LP-1747 (1991), LP-1984 (1998) and LP-2075 (2000), used as reference only.

Open street photos, looked at only (no textures, signs or artworks taken over), from Panoramax (panoramax.xyz): City Hall Park's fountain, Trinity Church, the Custom House, the paving at Wall and Broad Street, the Trade Center's painted sheds (jg13, October 2025, Licence Ouverte 2.0), the school square and the ball court at Chambers and West Street (motocultrice, May 2024, CC BY-SA 4.0). The basin's outline: OpenStreetMap contributors (ODbL).
Custom House, Bowling Green (fidi.js): designation report LP-0020 (1965), text used as reference only.

Aerial photos of the National Agriculture Imagery Program (USDA, public domain; flights of 2019, 2022 and 2023), looked at with tools/photos/air.py for wall colours, window rhythm, setbacks and roofs, no picture used in the game: 29, 39, 45, 50, 52, 55, 290 and 401 Broadway, 2 Rector Street, 88 Greenwich Street, the savings bank on Church Street at Cortlandt Street, the two blocks on Greenwich Street from Chambers to Murray Street, 32 and 42 Broadway, 10 and 101 Barclay Street, 75 Park Place, 100 Church Street, the house at Church and Vesey Street, the three-cornered loft at White Street, 1 York Street (downtownbway.js), and the colours of nine houses in Tribeca (tools/city/fixes/downtown.json); colours of 376 and 395 Broadway (tools/city/fixes/downtown.json).

Heights, setbacks and roofs of the Downtown landmarks and loft rows were compared with the laser scan of 2017 (NOAA, public domain) and corrected where they differed; no scan data is in the game. Colours of a further fifteen loft fronts and houses (Hudson, Laight, Walker, Church, Front and South Streets, Broadway, Canal Street) were read off the aerial photos of the National Agriculture Imagery Program (USDA, public domain).

80 and 111 Centre Street, 125 Worth Street and the Family Court (downtowncourts.js): shapes from the laser scan of 2017 (NOAA) and the City's roofs, windows and colours read off the aerial photos of 2015, 2019 and 2023 (USDA); doors and street floors are our own reading. No picture used in the game.

388 Greenwich Street (downtownwest.js) and Independence Plaza's three towers: shapes from the laser scan and the City's roofs, fronts from the same aerial photos.

The old buildings outside the historic districts (downtownside.js): NYC Open Data, tax lots (PLUTO: address, year, storeys, class) and building footprints; wall colours measured on the government's aerial photos where a flight saw the wall, otherwise our guess, like the style of each front.

The plaza round 28 Liberty Street (libertyplaza.js) and the tower's fronts (fidi.js): places of the sculpture, the round garden and the parasols from New York State's aerial photo of 2024 (NYS ITS, public), the sculpture's height and width from the laser scan of 2017, granite and aluminium after an open street photo looked at only (Panoramax, jg13, October 2025, Licence Ouverte 2.0). The sculpture that stands there is somebody's work, so ours is another one: clouds on four crooked legs, our own shapes and lines, only its size and its black and white are true. The garden's stones are ours too.

The office towers of downtownoffice.js: shapes from the laser scan (NOAA) and the City's roofs, addresses and years from the tax lots (NYC Open Data), fronts from the aerial photos (USDA, New York State, New Jersey); the high school on Chambers Street also after street photos on Panoramax (motocultrice, CC BY-SA 4.0), only looked at. The table in the file says for each tower whether its front was read off a photo or is our guess.

The office towers of downtownoffice.js: shapes from the laser scan (NOAA) and the City's roofs, addresses and years from the tax lots (NYC Open Data), fronts from the aerial photos (USDA, New York State, New Jersey); the high school on Chambers Street also after street photos on Panoramax (motocultrice, CC BY-SA 4.0), only looked at. The table in the file says for each tower whether its front was read off a photo or is our guess. The last rows of the table (rest) follow a rule: year, use and height from the tax lots, the wall colour where a flight saw it in the sun.

Eaves and ridges of Schermerhorn Row (downtownlofts.js): the laser scan of 2017 (NOAA).

The corner of Vesey and Church Street (downtownvesey.js, 30 Vesey Street and 10 Barclay Street in downtownbway.js, 15 Park Row in fidi.js, 1, 25 and 33 Park Row, 222 and 225 Broadway in downtownoffice.js): measured in an open street photo of 25 October 2025 on Panoramax (jg13, etalab-2.0; tools/photos/pairs.json, number 20), only looked at. The paintings on the lot are our own. The footbridge over Trinity Place: place, length and height from the laser scan (NOAA) and the City's outline; what it is made of is our guess.

Trinity Church's tower and the corner of the Exchange's annex at Wall and New Street (fidi.js), 90 Church Street's front on Church Street (downtownvesey.js) and St. Peter's on Barclay Street (downtownmarks.js): after open street photos of 25 October 2025 on Panoramax (jg13, Licence Ouverte 2.0), only looked at. The eagles and the seals on 90 Church Street are our own.

South William Street 9 to 23 and the Stone Street side of number 13 (downtownstone.js): after the words and photographs of the Landmarks Preservation Commission's Stone Street Historic District Designation Report (LP-1938, 1996), only looked at, and the City's building heights. The substation at Leonard Street and the brick plaza beside 85 Broad Street: aerial photos of the National Agriculture Imagery Program (USDA, public domain) and the City's tax lots. Shop names are invented.

25, 26 and 29 Broadway beside Bowling Green (fidi.js, downtownbway.js): after open street photos of 25 October 2025 on Panoramax (jg13, Licence Ouverte 2.0), only looked at.

Office towers and hotels, corrected after street photos on Wikimedia Commons (free licences; only looked at, nothing copied): 99 Washington Street, 8 Stone Street, 41 and 50 Broad Street, 33 Beekman Street (lot 169 William), 161 Front Street, 91 Leonard Street, 99 John Street, 85 West Street, 3 Hanover Square, 18-20 Pine Street (files "Holiday Inn Manhattan Financial District", "Murphy's Tavern and the DoubleTree", "Lee, Higginson & Company Bank Building", "50 Broad Street", "33 Beekman December 2022", "Lower Manhattan January 2026 013", "161 Front Street, Manhattan", "Tribeca Manhattan January 2023 080", "Financial District Jul 2026 16-33", "New York Marriott Downtown", "3 Hanover Square front jeh", "Financial District Sep 2020 71").
10 Liberty Street's brick and the green kiosk beside it (downtownstone.js): an open street photo of 25 October 2025 on Panoramax (jg13, Licence Ouverte 2.0) and aerial photos of New York State and New Jersey.
14 White Street: outline from aerial photos of 2023 to 2025 (New York State, New Jersey), seven floors from the City's tax lots; its look is a guess.

28 Liberty Street seen whole (floors, plant floors and crown in fidi.js) and the roof ring, mast, machine floors and glass of One World Trade Center (towers.js): measured in photographs on [Wikimedia Commons](https://commons.wikimedia.org/) in the categories "28 Liberty Street" (among them 001 to 007 and the view west from the middle of the Brooklyn Bridge of 15 June 2024, 8:38, whose camera we worked out) and "Exterior of One World Trade Center" ("CBP Returns to the Freedom Tower WTC", "1WTC at Sunset", "1 & 7 World Trade Center", "NY By Helicopter 01" and "38" and the pictures of May 2023); free licences, only looked at, nothing copied.

Towers of downtownoffice.js, fidi.js and civic.js, corrected after photos on Wikimedia Commons (free licences; only looked at, nothing copied): the skyline from the middle of the Brooklyn Bridge (2024) and from Pier 2 (2019), 291 Broadway, 170 Broadway, 37 Wall Street, 52 William Street, 161 William Street, 7 Platt Street, 100 Trinity Place and 90 Trinity Place, 117 Duane Street, 19 Dutch Street, 161 Front Street, 151 Maiden Lane; and views from the One World Observatory (2015 to 2017).

Battery Park City's towers (200, 225, 333 and 380 Rector Place, 99 Battery Place, 70 Battery Place, 10 and 30 Little West Street, the rows along the river), 85 West Street and 90 Washington Street after photos on Wikimedia Commons (only looked at): "Lower Manhattan from New York Harbor 02" and "03", "Lower-Manhattan-skyline-September-2014", "One World Trade Center and Lower Manhattan skyline from the harbor, New York", "The Visionaire 001" to "007". Another two dozen towers after the views from the One World Observatory, whose camera places we worked out from known roofs.

Liberty Street's wall of leaves and the vehicle entrance under Liberty Park after "Liberty Park Sep 2018 33" and "34" on Wikimedia Commons (only looked at).

The Seaport's front against the sky (Fulton Market's tin roof, Pier 17, the Tin Building, 130 William Street, the tower at 5 Beekman Street, 161 Maiden Lane, 127 John, 80 Pine, 60 Wall, 70 Pine, Southbridge Towers) after "2024-06-15 08 38 00 View west towards Lower Manhattan from the middle of the Brooklyn Bridge" on Wikimedia Commons, solved and measured, only looked at; 140 Broadway's street floor after two photographs of 2008 in the category "28 Liberty Street".

The Stone Street and alley sides of 21-23 South William Street after "Financial District Jun 2022 80", "82" and "New York City, July 2009 (3735977289)" on Wikimedia Commons (only looked at).

200, 211 and 455 North End Avenue, 85 West Broadway, 157 Chambers Street, 86 Warren Street, 311 Greenwich Street, 57 Worth Street, 39 Whitehall Street, 102 Broad Street, 50 Trinity Place, 40 Exchange Place, 80 John Street and 76 Beaver Street after photos on Wikimedia Commons in the categories "Liberty Luxe (200 North End Avenue)", "Liberty Green (300 North End Avenue)", "The Hallmark (455 North End Avenue)", "The Smyth (85 West Broadway)", "Bertrand Building (157 Chambers Street)", "Warren Street Hotel (86 Warren Street)", "Apartment buildings in Tribeca, Manhattan", "Worth Street (Manhattan)", "State Street, Water Street, and Whitehall Street, Manhattan", "Trinity Place and Rector Street, Manhattan", "Exchange Place (Manhattan)", "Gold Street (Manhattan)", "Beaver Street (Manhattan)", "P.S./I.S. 276 Battery Park City School" (55 Battery Place) and "Hubert Street (Manhattan)" (7 Hubert Street) (only looked at). The other towers of downtownoffice.js marked "guess" have their height and steps from the City's model and a front that fits their year and kind; no open photo of them was found.

Houses of downtownseen.js and downtownphoto.js (6 Harrison Street, 408 Greenwich Street, 2 White Street, 8 Thomas Street, 287 Broadway, 108 and 115 Chambers Street, the Corbin Building and about 35 others from Canal to John Street) after photographs of the same addresses on [Wikimedia Commons](https://commons.wikimedia.org/) (free licences; only looked at, nothing copied): the file names stand in tools/photos/byaddress.json, what was found in tools/photos/checked.txt.

The rest of the photographs by address (tools/photos/byaddress.py, Wikimedia Commons, December 2026) were looked at in the same way for the houses from Fulton Street to the Battery, among them 7 State Street, 1 Hanover Square, 90 Maiden Lane, 175 Water Street, 60 Wall Street and 65 Broadway. None of them is in the game.
