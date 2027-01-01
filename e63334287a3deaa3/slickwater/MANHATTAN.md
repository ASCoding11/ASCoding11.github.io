# Manhattan, right

The owner's order of work since 23 December 2026, in short: the **map is the most important thing now**. Play on Manhattan only; everything **south of Central Park "to a T"**, north of it can be simpler. Somebody who knows New York should be able to walk through and **recognise everything they see**, as they would in a map app. "Certain buildings" must be in it. The **bridges are the edge** ("a cutoff, so that you can't cross", as in Lego Marvel Super Heroes). **Animations wait**: the owner is making new skills for them.

What we already have is right in its bones: every street, sidewalk, tree and building outline and height comes from the City's own surveys. What was wrong until now: which style and colour a building got was a guess, most famous buildings were ordinary boxes, and Times Square had bagel shops where the screens should be. That is what this file is about. DESIGN.md stays the contract for everything else.

## 1. Where facts come from

Google's terms forbid copying or tracing its maps, Street View or 3D buildings into another product. So: never use them, not even "to check". Use:

| What | Where |
|---|---|
| outline, height and roof of every building | our tiles (`tools/landmarks/tile.py`, `sect.py`), from the City's 3D model |
| age, use, floors, address; wall materials (landmark commission; facade inspections of everything over six floors); register of every storefront; restaurants with their cuisine | [NYC Open Data](https://opendata.cityofnewyork.us/): the lead turns these into the tiles |
| what a protected building looks like, front by front, with photos | the Landmarks Preservation Commission's designation reports: `https://s-media.nyc.gov/agencies/lpc/lp/<number>.pdf` |
| names, shop kinds, street furniture, statues | OpenStreetMap (credit "© OpenStreetMap contributors"; keep anything made from it in a file of its own, under the ODbL) |
| photos to look at | Library of Congress (`https://www.loc.gov/pictures/search/?q=...&fo=json`; the Highsmith and Historic American Buildings pictures are free of rights), Wikimedia Commons when it lets you in |
| street photos, openly licensed | Panoramax: `python3 -I tools/photos/near.py <folder outside the repo> x z` puts the ones near a place on a sheet, with place and yaw, to compare with the game from the same spot. About 700 south of 59th: W 40 St (Seventh to Ninth), the Hudson greenway (W 46 to 55), First Avenue (E 54 to the bridge), the East River walk (E 53 to 60), City Hall to Bowling Green, the Brooklyn Bridge. For looking only; name the photographers in `credits/<part>.md` |
| **street photos of 1,866 houses by address** | Wikimedia Commons, through `python3 -B tools/photos/byaddress.py` (its first lines say how): photograph and game side by side, two dozen on a sheet. For looking only |
| **real fronts of nearly every building** | the government's aerial photos (NAIP, U.S. Department of Agriculture, public domain). Buildings lean in them and show their street walls. `tools/photos/air.py` knows how far each flight leans at every spot south of 61st Street: `above x z half out.jpg` shows the same place in every flight side by side (start here: true colours of walls, how wide windows and piers are, setbacks, roofs, tanks, courts), `house x z out.jpg` stands the building's street fronts up straight, `strip x0 z0 x1 z1 out.jpg 60` a whole block front. A front with 0.8 pixels a metre up or more shows every floor and window (tall buildings on the East Side above 38th Street, looking west, best of all), one with less only its colour. Needs `pip install rasterio`. For looking and measuring; no picture goes into the repo |
| **how high everything is, to the centimetre** | the public laser scan of 2017 (NOAA). `tools/photos/scan.py`: the floors of a house, its setbacks, a block from above. `tools/photos/compare.py list tools/photos/heights.json x0 z0 x1 z1 --low`: what our New York lacks there, worst first. The 53,000 real trees come from it too (`assets/city/trees.bin`): don't plant any below 59th Street yourself |
| aerial photos (roofs, plazas, courts) | New York State: `https://orthos.its.ny.gov/arcgis/rest/services/wms/2024/MapServer` |

Ask such sites slowly, one thing at a time, with a neutral client name and nothing about us or the owners. And use what you know: you know these buildings.

**Names.** Streets, squares, parks, public buildings, churches, museums, bridges and historic buildings keep their names. Companies, shops, hotels, theatres' shows, restaurants, sports teams and police get names of our own that make a New Yorker smile, with the right colours and the right kind of sign: never a real logo, slogan or trade dress copied outright. Buildings may be shown as they are. Sculptures and artworks younger than about 1930 may not be copied: put something of our own of the same size, colour family and place there.

**The World Trade Center memorial** is made with care and left in peace: quiet, no missions, no jokes, no vehicles, no names shown.

## 2. Who makes what

| Chat | Branch | Makes | Files |
|---|---|---|---|
| Lead | the game's branch | every ordinary building's true material, colour, floors and windows; the tiles; merging | `js/city/facade.js`, `worker.js`, `tools/city/`, `tools/looks/` |
| Landmarks (engine, midtown west) | `claude/gb-landmarks` | the landmarks' engine for 400 buildings; list `midwest` | `js/city/landmarks.js`, `landmarks/midwest.js`, and the files it has |
| Times Square | `claude/gb-timessquare` | list `timessquare`: the screens, the towers, the theatres, 42nd Street | `js/city/landmarks/timessquare.js`, `js/city/screens.js`, `tools/screens/`, `assets/screens/` |
| Midtown East | `claude/gb-mideast` | list `mideast`, Fifth Avenue's east side to the river | `js/city/landmarks/mideast.js` |
| Chelsea, Flatiron, Gramercy | `claude/gb-chelsea` | list `chelsea`, 14th to 34th, from the Hudson to Lexington and Irving Place | `js/city/landmarks/chelsea*.js` |
| East Side, 14th to 42nd | `claude/gb-eastside` | Murray Hill (34th to 42nd, east of Fifth), Kips Bay, Stuyvesant Square and Town, everything east of Lexington between 14th and 34th | `js/city/landmarks/eastside*.js` |
| The Villages, SoHo | `claude/gb-villages` | list `villages`, Canal to 14th without the next row | `js/city/landmarks/villages*.js`, `village*.js` |
| Lower East Side, Chinatown, Nolita, Little Italy | `claude/gb-lowereast` | south of Houston and east of Lafayette and Centre, down to the Brooklyn Bridge's approach and the East River | `js/city/landmarks/lowereast*.js` |
| Downtown | `claude/gb-downtown` | list `downtown`, the Battery to Canal | `js/city/landmarks/fidi.js`, `civic.js` |
| Squares and parks | `claude/gb-parks` | every park, square and plaza south of 59th, Central Park's southern third, Hudson River Park, Little Island, the High Line's planting | `js/city/parks.js`, `js/city/parks/`, `assets/parks/` |
| Shops and signs | `claude/gb-shops` | the street floor of every shopping street, by neighbourhood | `js/city/shopfront.js`, `js/city/shops.js`, `tools/signs/`, `assets/tex/signs*` |
| Streets | `claude/gb-streets` | what stands on every sidewalk and in every roadway | as before |
| Light | `claude/gb-light` | sun, sky, night, weather, ground materials | as before, without `facade.js` |
| Yards | `claude/gb-yards` | the pound, closed bridges and tunnels, concrete piers, boats, lots | as before, `js/city/edges.js` |
| Screens | `claude/gb-screens` | the map you open in the game reads like a map app: streets, neighbourhoods, places, search, routes | as before |

## 3. Landmarks

`python3 -B tools/landmarks/known.py` counts what is made; `known.py downtown A todo` prints a list with place, height, year and what everybody knows it by. The ids there are the ids to use in `L.add`. **A** first, all of it, then **B**, then what you find missing: walk your streets in the game and ask "would I know where I am?"

- The kit is documented at the top of `js/city/landmarks.js`; good examples are in `landmarks/midtown.js`. `sect.py` gives you the true outline at every height: build from it, not from memory. `check` in the list means the position was found by a neighbouring house number: make sure you have the right building before you cut anything.
- **`local: true`** on everything that isn't seen over the roofs from more than a kilometre away: such a landmark is only there while its square of the city is, and the skyline shows the plain building further off. (The Landmarks chat is building this into the engine now; write it from the start.)
- Budget for the shell: famous towers 2,500 triangles, others 1,200, small houses 500. Detail: 6,000, seldom 12,000. Put the triangles where people look: the street floors, the entrance, the top.
- What makes a building itself, in this order: outline and setbacks · colour and material · the rhythm of windows and piers · the top · the entrance and street floor · its one odd thing (a clock, a globe, a gilded figure). If the odd thing is missing, it isn't done.
- Collision: the ordinary building's walls still count unless you cut it; use `k.solid` for porches, steps and columns. People must be able to walk where they can in life: arcades, porticoes, plazas, through-block passages.
- At night: floodlights (`k.flood`), lit crowns, lanterns.
- Compare every one with a photo or a description, from the spot where people take their pictures. Add that spot to `tests/tour.json`.

## 4. The test

`node tests/tour.js out.jpg` takes a picture from each place in `tests/tour.json` (or of one area: `node tests/tour.js out.jpg downtown`). For each ask: *a New Yorker gets this picture without a name: do they know where it is?* Yes, no, or "only because of the street sign". Say so honestly in your messages to the lead. "It looks nice" is not the test.

Speed counts as much: Medium stays under 300 draw calls and about 900,000 triangles anywhere below 59th Street, and nothing you add may cost more than half a millisecond of script a frame. What isn't needed for the first picture loads after the title.
