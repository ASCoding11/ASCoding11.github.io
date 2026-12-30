# Craft reference: an open-world crime game in New York, in a browser

Researched 23 December 2026. Sizes are given in metres because three.js works in metres.

**Labels.** A link in brackets means I opened that page or file and took the claim from it. **Search only** means I saw the claim in search results but could not open the page, so treat it as a lead. **General knowledge** means I checked no source. **Derived** is my arithmetic from the sourced numbers beside it. **Measured** is my calculation from the city's open data files. Lines starting **Use it** are my suggestions, not findings.

## Ten things to copy first

1. **Choose density over size.** A full-size, GPS-accurate Manhattan did not save True Crime: New York City (A4).
2. **Load 128 m tiles in a 3 × 3 block**, and keep one very simple model of the whole map in memory (A3).
3. **Let the city's records choose each facade.** Tax and landmark files give storeys, style, material and shops per building (B7).
4. **Don't extrude old towers.** The data stores the Empire State Building as one 378 m box; a short formula fixes it (B5).
5. **Settle the renderer first.** The city tools built into three.js r187 need WebGPURenderer, which is still slower with many separate objects (F1).
6. **React to input within 2–3 frames** and let the animation catch up (C1).
7. **Build hit reactions before recoil, sparks or sound** (C3).
8. **Let one enemy hit at a time.** Taking turns, changing cover and talking read as clever (C5).
9. **Let tyres hold grip to a large slide angle** (D1).
10. **Aim for 8–12 minute missions** with a checkpoint after every drive (E).

## A. New York in games

### A1. Size, and what was cut

| Game | Size | What it did to the real city |
|---|---|---|
| GTA IV | About three times GTA III's map [[Wikipedia](https://en.wikipedia.org/wiki/Development_of_Grand_Theft_Auto_IV)] | Four boroughs and a New Jersey stand-in [[Wikipedia](https://en.wikipedia.org/wiki/Development_of_Grand_Theft_Auto_IV)], no Staten Island [[GameRant](https://gamerant.com/grand-theft-auto-iv-liberty-city-details-only-new-yorkers-appreciate/)]. Its Manhattan has about 23 named cross streets and 7 avenues [[Grand Theft Wiki](https://www.grandtheftwiki.com/Streets_in_GTA_IV)]; the 1811 plan had 155 and 12 [[Wikipedia](https://en.wikipedia.org/wiki/Commissioners%27_Plan_of_1811)]. That is about one cross street in seven (derived) |
| Marvel's Spider-Man | About 800 square tiles of 128 m [[PlayStation Blog](https://blog.playstation.com/2018/09/06/insomniac-interview-the-tech-behind-marvels-spider-man)], roughly 5.5 km north to south [[talk summary](https://www.youtube.com/watch?v=49DF1gKp2cY)] | Houdini laid out plain blocks with cars and people; artists then changed heights and colours, and exaggerated brick, cabs and water towers [[Yahoo: building the city](https://www.yahoo.com/lifestyle/em-marvel-apos-spider-man-161641128.html)] |
| Spider-Man 2 | About 6.8 × 4.4 km [[Nerd Stash](https://thenerdstash.com/how-big-spider-man-2s-map-is-compared-to-manhattans-map/)] | Adds parts of Queens and Brooklyn (general knowledge) |
| The Division | About 6 km² [[Game Developer](https://www.gamedeveloper.com/design/enemy-ai-design-in-tom-clancy-s-the-division)] | Streets "almost 1:1" to one writer [[Xbox Wire](https://news.xbox.com/en-us/?p=38014)], though some are missing and proportions shift [[PC Gamer](https://pcgamer.com/the-divisions-locations-overlaid-on-real-life-nyc-map)] |
| City Sample (The Matrix Awakens) | About 4 × 4 km [[Epic](https://dev.epicgames.com/documentation/en-us/unreal-engine/city-sample-project-unreal-engine-demonstration)] | Invented city |
| True Crime: New York City | 65 km², GPS-accurate Manhattan [[Wikipedia](https://en.wikipedia.org/wiki/True_Crime:_New_York_City)] | Full size, thin content |

### A2. What kept Liberty City recognisable

- **Research.** Sixty to seventy staff made trips, a team in New York worked full time, and they filmed traffic, studied satellite views of blocks and used car sales figures. Each area got its own look and languages [[Wikipedia](https://en.wikipedia.org/wiki/Development_of_Grand_Theft_Auto_IV)].
- **Editing.** The art director's rule: "We compress, we edit, we emphasise certain things." [[DualShockers](https://www.dualshockers.com/grand-theft-auto-vs-art-director-on-creating-los-santos-id-never-want-to-rebuild-a-city/)] Players know a city from film and television, so the team built that impression [[PlayStation LifeStyle](https://www.playstationlifestyle.net/2014/01/02/rockstar-art-director-id-never-want-to-rebuild-a-city-thinks-it-would-be-less-satisfying-for-everyone/)].
- **Order of work.** Areas came first and missions second. Materials blend so nothing meets at a hard edge, and props have several variants [[Wikipedia](https://en.wikipedia.org/wiki/Development_of_Grand_Theft_Auto_IV)].
- **Names as a map.** Cross streets are minerals and avenues are cities, both alphabetical [[Grand Theft Wiki](https://www.grandtheftwiki.com/Streets_in_GTA_IV)].
- **Landmarks.** Its Times Square covers about eight blocks, and the Empire State Building, Grand Central, St Patrick's and Coney Island all have stand-ins [[GameRant](https://gamerant.com/grand-theft-auto-iv-liberty-city-details-only-new-yorkers-appreciate/)].
- **Colour.** Yellow cabs, haze, and autumn orange against cool blue [[PC Gamer](https://www.pcgamer.com/uk/ten-years-on-gta-4s-liberty-city-is-still-an-incredible-virtual-city/)].

### A3. Spider-Man's streaming recipe

Most rows come from a video that summarises Elan Ruskin's GDC 2019 talk, not from the talk itself.

| Item | Number | Source |
|---|---|---|
| Loaded at once | 9 tiles; crossing an edge loads 3 and drops 3 | [[talk summary](https://www.youtube.com/watch?v=49DF1gKp2cY)] |
| Time allowed | At about 70 mph a tile takes 4 s, so about 1.3 s per new tile | [[talk summary](https://www.youtube.com/watch?v=49DF1gKp2cY)] |
| Size per tile | 20 MB planned, 28 MB in a 2015 test, just under 12 MB shipped | [[talk summary](https://www.youtube.com/watch?v=49DF1gKp2cY)] |
| Always loaded | One rough model of all Manhattan, about 200 MB | [[talk summary](https://www.youtube.com/watch?v=49DF1gKp2cY)] |
| Skyline props | About 600,000 water towers, AC units and fire escapes, 40 bytes each when far away | [[talk summary](https://www.youtube.com/watch?v=49DF1gKp2cY)] |
| Loaded only when you slow down | Sharpest textures, plants, café tables | [[talk summary](https://www.youtube.com/watch?v=49DF1gKp2cY)] |
| Far buildings (sequel) | Simplified past about 145 m; 4 bytes per corner point, storing position only | [[GCORES](https://www.gcores.com/articles/183848)] |
| Far clean-up (sequel) | Flatten nearly flat walls, delete hidden inner shells, put "backstop" shapes behind cracks (about 1% more geometry) | [[GCORES](https://www.gcores.com/articles/183848)] |

Swinging gains its speed in the kick phase, because streaming limited overall speed [[Game Watch](https://game.watch.impress.co.jp/docs/news/1175860.html)]. **Use it:** set the fastest car's top speed from how quickly tiles load on a slow laptop.

### A4. Kits, counts and warnings

- **The Division's method.** Start from Street View of the real spot. Block out true width, floor count and distance to the street. Then draw the footprint, assign wall-panel kits and pick a panel per wall tile [[80 Level](https://80.lv/articles/division-pt-1)]. That suits open footprint data exactly.
- **The Division's combat streets.** Cover was blocked out as orange boxes beside the art, streets were closed off, and gaps between props were set so players can't squeeze in and snag [[80 Level](https://80.lv/articles/division-pt-1)].
- **City Sample's counts.** 7,000 buildings, 45,073 parked cars, over 260 km of road and 1,248 junctions [[PlayStation Blog](https://blog.playstation.com/?p=358112)]. That is about 173 parked cars per km and 5–6 buildings per junction (derived).
- **City Sample's buildings and crowds.** Each building is hundreds of repeated pieces, with separate rules for base and top. Far people are baked animations on simple meshes [[Epic](https://dev.epicgames.com/documentation/en-us/unreal-engine/city-sample-project-unreal-engine-demonstration)].
- **True Crime.** Despite the accurate map, critics hit pop-in, drab textures, frame drops and falling through the ground; scores were 54–60 [[Wikipedia](https://en.wikipedia.org/wiki/True_Crime:_New_York_City)].
- **Watch Dogs.** One downtown stands for all Chicago, and a local critic wrote "I only see a set" [[AV Club](https://www.avclub.com/the-chicago-of-watch-dogs-vs-the-chicago-of-realit)].
- **Mafia: Definitive Edition.** Its city was called closer to a film set than a playground, with little to do between missions [[Game Informer](https://www.gameinformer.com/review/mafia-definitive-edition/mafia-definitive-edition-review-loyal-to-a-fault)].

## B. The real New York

**The best source turned out to be the city's own data.** Rows marked **measured** are my calculations, made on 23 December 2026 from the files listed in B7. They are medians unless stated.

### B1. Streets and blocks

| What | Real size | Metres | Source |
|---|---|---|---|
| Avenue, wall to wall | 100 ft | 30.5 | [[1811 plan](https://en.wikipedia.org/wiki/Commissioners%27_Plan_of_1811)] |
| Ordinary cross street, wall to wall | 60 ft | 18.3 | [[1811 plan](https://en.wikipedia.org/wiki/Commissioners%27_Plan_of_1811)] |
| Wide cross streets: 14, 23, 34, 42, 57, 72, 79, 86, 96, 106, 116, 125, 135, 145, 155 | 100 ft | 30.5 | [[1811 plan](https://en.wikipedia.org/wiki/Commissioners%27_Plan_of_1811)] |
| Block, north to south | 200 ft, 260 with its street | 61 / 79 | [[1811 plan](https://en.wikipedia.org/wiki/Commissioners%27_Plan_of_1811)] |
| Block, east to west | 610–920 ft as planned | 186–280 | [[1811 plan](https://en.wikipedia.org/wiki/Commissioners%27_Plan_of_1811)] |
| Roadway, ordinary numbered street: 1 traffic lane, 2 parking; 92% one-way | 30 ft | 9.1 | measured [[centrelines](https://data.cityofnewyork.us/d/inkn-q76z)] |
| Roadway, wide cross street: 4 traffic, 2 parking; 94% two-way | 60 ft | 18.3 | measured [[centrelines](https://data.cityofnewyork.us/d/inkn-q76z)] |
| Roadway, First, Third and Eighth Avenues: 4 traffic, 2 parking | 70 ft | 21.3 | measured; a [[DOT plan](https://www.nyc.gov/html/dot/downloads/pdf/20111206_1st_2nd_aves_bicycle_paths_cb11.pdf)] agrees on First |
| Roadway, Second, Sixth, Seventh and Tenth Avenues: 3–4 traffic, 2 parking | 60 ft | 18.3 | measured [[centrelines](https://data.cityofnewyork.us/d/inkn-q76z)] |
| Roadway, Madison and Lexington: 3 traffic, 2 parking | 52 and 50 ft | 15.8, 15.2 | measured [[centrelines](https://data.cityofnewyork.us/d/inkn-q76z)] |
| Roadway, Greene, Wooster, Mott and Mulberry Streets: 1 traffic, 2 parking | 24 ft | 7.3 | measured [[centrelines](https://data.cityofnewyork.us/d/inkn-q76z)] |
| Sidewalk, avenue / side street | 15–20 / 13–15 ft (derived: width left over, halved) | 4.6–6.1 / 4.0–4.6 | |
| Parking lane, traffic lane | 8, 11 ft | 2.4, 3.4 | [[DOT 52nd/55th](https://www.nyc.gov/html/dot/downloads/pdf/52-st-55-st-mar2019.pdf)] |
| Kerb height | 6–7 in | 0.15–0.18 | [[Design Manual: geometry](https://www.nycstreetdesign.info/sites/default/files/2020-03/Geometry_SDM_v3_2020_1.pdf)] |
| Clear walking path | 8 ft or half the sidewalk, whichever is more | 2.4 | [[Design Manual: geometry](https://www.nycstreetdesign.info/sites/default/files/2020-03/Geometry_SDM_v3_2020_1.pdf)] |
| Concrete sidewalk squares | 5 × 5 ft | 1.5 | [[Design Manual: materials](https://www.nycstreetdesign.info/sites/default/files/2020-03/Materials_SDM_v3_2020_0.pdf)] |
| Street trees | 25 ft apart or more, 35 ft from corners | 7.6, 10.7 | [[Design Manual: landscape](https://www.nycstreetdesign.info/sites/default/files/2020-03/Landscape_SDM_v3_2020_0.pdf)] |

Divided roads such as Park Avenue and Houston Street are stored as two one-way halves, so add the pair (measured).

### B2. Markings and signals

- **Crosswalk.** White bars 0.30 m wide at 0.91 m centres, no edge lines, as wide as the sidewalk. The stop bar is 0.61 m thick and sits 3.05 m behind [[DOT markings](https://nyc.gov/html/dot/downloads/pdf/nycdot_highwaydesign_typicalmarkings.pdf)].
- **Lane lines.** 0.10 m wide, 3.05 m dash, 9.14 m gap, solid for the last 9.14 m before a signal. The centre is double yellow. Bus lanes are red with a 0.20 m white line [[DOT markings](https://nyc.gov/html/dot/downloads/pdf/nycdot_highwaydesign_typicalmarkings.pdf)].
- **Signal posts.** One octagonal steel post on each of two diagonally opposite corners, with a 6.1 m arm; an extended post also carries a street lamp [[Design Manual: lighting](https://www.nycstreetdesign.info/sites/default/files/2020-03/Lighting_SDM_v3_2020_0.pdf)]. Post centres stand 0.81 m from the kerb face [[DOT lighting rules, 2026](https://www.nycstreetdesign.info/sites/default/files/2026-03/Street%20Lighting%20RFP%20Requirements%2003-11-26.pdf)].
- **Timing.** Neighbours share a cycle of 60, 90 or 120 s. Seventh Avenue at 34th Street runs 90 s, split 50/40. Walk time is at least 7 s plus crossing length at 1.07 m/s [[DOT crossing study](https://www.nyc.gov/html/dot/downloads/pdf/barnes-dance-study-sept2017.pdf)].
- **Green wave.** At 25 mph over a 264 ft block, each light turns green 7.2 s after the last [[Streetsblog](https://nyc.streetsblog.org/2018/11/30/hey-dot-smarter-signal-timing-could-resolve-bike-car-pedestrian-conflict)]. Parts of First, Second and Eighth Avenues are set to 15 mph [[amNY](https://www.amny.com/nyc-transit/dot-green-wave-signal-timing-manhattan/)].
- **One-way rule.** Even streets generally run east and odd streets west, with many exceptions [[numbered streets](https://en.wikipedia.org/wiki/List_of_numbered_streets_in_Manhattan)]. Read the real direction from the centreline file's `trafdir`.

### B3. Street objects

| Object | Size (m) | Look and placement | Source |
|---|---|---|---|
| Standard lamp | 9.1 high, 2.4 arm | Octagonal galvanised post, LED "cobra head", 3000 K | [[Design Manual: lighting](https://www.nycstreetdesign.info/sites/default/files/2020-03/Lighting_SDM_v3_2020_0.pdf)] |
| Bishop's Crook lamp | 8.0 high | Black, curled top, teardrop light; historic areas with roadways under 11 m | [[Design Manual: lighting](https://www.nycstreetdesign.info/sites/default/files/2020-03/Lighting_SDM_v3_2020_0.pdf)] |
| Lamp brightness | – | Local street 0.8–1.0 foot-candles, junction 1.5–2.5, sidewalk 0.6–0.8 (1 is about 10.8 lux, general knowledge) | [[light levels](https://www.nycstreetdesign.info/lighting/photometric-standards)] |
| Bus shelter | 4.3 × 1.5 × 2.7 | Steel and glass, adverts at the ends | [[Design Manual: furniture](https://www.nycstreetdesign.info/sites/default/files/2020-03/Furniture_SDM_v3_2020_1.pdf)] |
| LinkNYC kiosk | 0.89 × 0.28 × 2.9 | Slim screen tower | [[Design Manual: furniture](https://www.nycstreetdesign.info/sites/default/files/2020-03/Furniture_SDM_v3_2020_1.pdf)] |
| Newsstand | up to 1.8 × 3.7 × 2.7 | 3 m or more from hydrants, 4.6 m from subway stairs | [[newsstand rules](https://www.nyc.gov/assets/dca/downloads/pdf/businesses/Newsstand-Size-Clearance-Requirements.pdf)] |
| Subway stair | 2.4 wide or more | New or rebuilt stairs: 2.3 m headroom, a landing after 14 steps at most | [[zoning text](https://zr.planning.nyc.gov/node/18187)] |
| Subway globes | – | Green or half green: open entrance. Red or half red: exit only, closed or private | [[Untapped Cities](https://untappedcities.com/2018/04/12/cities-101-the-actual-purpose-of-nyc-subway-globes/)] |
| Hydrant | about 0.9 high in three.js's own model [[three.js package](https://registry.npmjs.org/three/-/three-0.187.0.tgz)] | Black with a bright aluminium dome; nozzles at 45° to the kerb; steel guard pipes | [[city hydrant spec](https://www.nyc.gov/assets/ddc/downloads/publications/infrastructure/SB_21-002_HYDRANTS_WITH%20ATTACHMENTS_SIGNED.pdf)] |
| Mailbox, large | 0.64 × 0.88 × 1.33 | Dark blue | [[Postal Service history](https://about.usps.com/who/profile/history/pdf/mail-collection-boxes.pdf)] |
| Steam stack | 3.0 high | Orange and white; steam runs from the Battery to 96th Street on the west and 89th on the east | [[Wikipedia](https://en.wikipedia.org/wiki/New_York_City_steam_system)] |
| Sidewalk shed | 3.7 high under 2025 rules [[shed law](https://www.nyc.gov/mayors-office/news/2025/04/mayor-adams-signs-historic-legislation-get-sheds-down-remove-unsightly-scaffolding-across)] | Dark green pipe and plywood, like a tunnel [[2025 designs](https://www.nyc.gov/mayors-office/news/2025/11/mayor-adams-unveils-new-designs-for-sidewalk-sheds-and-scaffoldi)]. Fewer than about 6,800 remain city-wide (derived) | [[Mayor's Office, 2026](https://www.nyc.gov/mayors-office/news/2026/10/mamdani-administration-announces-1-200-sidewalk-sheds-taken-down)] |
| Water tank | 3.0–3.7 high | Wooden barrel, cone roof, steel legs, on buildings over six storeys; over 5,600 exist | [[Vital City](https://www.vitalcitynyc.org/nyc-wooden-water-tanks-architecture-history.md)] |
| Trash bags | – | Black bags piled at the kerb in the evening (general knowledge) | |

### B4. Facades by era

Sizes are measured medians for Manhattan's landmark-listed buildings, 119 to 1,888 per row [[footprints](https://data.cityofnewyork.us/d/5zhs-2jue)] [[tax lots](https://data.cityofnewyork.us/d/64uk-42ks)] [[historic buildings](https://data.cityofnewyork.us/d/gpmc-yuvp)]. The links in the table are for the look.

| Type | Storeys, height, front | Street level | Body and top | Look |
|---|---|---|---|---|
| Federal house, 1790–1835 | 3, 12.5 m, 6.4 m | Low stoop, iron railings | Brick in Flemish bond, pitched roof with dormers | [[Greenwich Village report](https://s-media.nyc.gov/agencies/lpc/lp/0489.pdf)] |
| Greek Revival house, 1828–1848 | 3, 13.4 m, 6.4 m | Stoop; stone or wood frame round the door | Six-over-six windows, tiny attic windows under the cornice | [[Greenwich Village report](https://s-media.nyc.gov/agencies/lpc/lp/0489.pdf)] |
| Brownstone rowhouse | 4, 16.6 m, 5.8 m | Wide high stoop, double doors, sunken yard | Flat brown stone, heavy bracketed cornice | [[Greenwich Village report](https://s-media.nyc.gov/agencies/lpc/lp/0489.pdf)] |
| Tenement, before 1901 | 5, 17.5 m, 7.6 m | Shops with cast-iron posts | Red brick, light stone ornament, fire escapes, metal cornice; 3 ft side air shafts after 1879 | [[Old Law](https://en.wikipedia.org/wiki/Old_Law_Tenement)] [[East Village report](https://s-media.nyc.gov/agencies/lpc/lp/2491.pdf)] |
| New-law tenement, from 1901 | 6, 20.2 m, 12.6 m | Shops, often on corners | Red brick with white stone or terracotta; arched and oval windows; courts | [[New Law](https://en.wikipedia.org/wiki/New_Law_Tenement)] [[East Village report](https://s-media.nyc.gov/agencies/lpc/lp/2491.pdf)] |
| Cast-iron front | 5, 23.5 m, 7.9 m | Iron columns, big shop windows | 3–6 bays of repeated iron columns, heavy cornice | [[SoHo report](https://s-media.nyc.gov/agencies/lpc/lp/0768.pdf)] |
| Store-and-loft, 1890–1930 | 8, 32.9 m, 13.4 m | 2–3 storey base | Plain middle, 1–2 storey crown | [[SoHo report](https://s-media.nyc.gov/agencies/lpc/lp/0768.pdf)] |
| Apartment house, 1905–1935 | 12, 43.5 m, 24.4 m | Limestone base | Red, buff or brown brick, stone and terracotta trim, unbroken street wall | [[Park Avenue report](https://s-media.nyc.gov/agencies/lpc/lp/2547.pdf)] |
| Setback tower, 1916–1961 | see B5 | Tall stone base | Vertical piers, stepped crown | general knowledge |
| International Style slab | Seagram: 38, 157 m | Plaza 27 × 46 m | Bronze fins, pinkish-grey glass, 1.41 m interior grid | [[Wikipedia](https://en.wikipedia.org/wiki/Seagram_Building)] |
| 1970s–80s; recent glass | – | Blank or arcaded; glass lobby | Brown or mirror glass; then clear full-height glass | general knowledge |

**From height to storeys** (measured, all single-building Manhattan lots):

| Storeys | 2 | 3 | 4 | 5 | 6 | 8 | 12 | 20 | 30 |
|---|---|---|---|---|---|---|---|---|---|
| Middle roof height, m | 9.0 | 13.3 | 15.3 | 18.0 | 21.0 | 28.9 | 46.0 | 64.0 | 102 |

- **Metres per storey** (measured): walk-ups with shops 3.5, pre-war elevator flats 3.5, 1946–79 flats 3.0, flats since 2000 3.2, cast iron 4.3, offices 3.9, offices since 1980 4.3.
- **Rowhouse trap.** The tax file leaves out raised basements [[tax lot guide](https://s-media.nyc.gov/agencies/dcp/assets/files/pdf/data-tools/bytes/pluto_datadictionary.pdf)], so add a row of basement windows.
- **Window template.** A 2026 design drawn to match a Harlem brownstone row has six windows across 9.8 m, floors of 3.25 m, windows 0.9–1.0 m wide and 1.9 m tall (2.3 m on the parlour floor), and a 1.2 m cornice [[Harlem drawings](https://www.nyc.gov/assets/lpc/downloads/pdf/presentation-materials/20260310/68-West-119th-Street.pdf)]. Cast-iron fronts run about 2.5 m per bay, later lofts 4.3–5.1 m (derived from the [[SoHo report](https://s-media.nyc.gov/agencies/lpc/lp/0768.pdf)]).
- **Colours.** The r187 city generator ships limestone `#c6c0b2`, red brick `#a8553c`, brownstone `#8a6a52`, buff `#c4a370` and grey `#9a988f`. Its parked cars, "sampled from Manhattan street photos", are 22% yellow cabs, 20% black, 17% white, 13% silver and 12% dark grey [[three.js package](https://registry.npmjs.org/three/-/three-0.187.0.tgz)].

### B5. Stepped towers from flat data

- **The trap.** The footprint file has one shape and one height per building, so the Empire State Building extrudes into a 378 m box. In 1916–1961 towers of 30 or more storeys, real floor area fills only 62% of that box; at 12–19 storeys it fills 98% (measured).
- **The law behind the shape.** The street wall may rise 1 to 2½ times the street width, counted as 50–100 ft. Above that, each foot back adds 2 to 5 ft of height. A tower on a quarter of the lot has no limit [[1916 text](https://biotech.law.lsu.edu/cphl/history/laws/1916NYCode_clean.pdf)]. In a 2½ district that means a 76 m wall on an avenue and 46 m on a side street (derived).
- **The fix.** Make the shaft a quarter of the footprint and solve for the wall: `wall storeys = (floor area − ¼ · footprint · storeys) ÷ (¾ · footprint)`, with `bldgarea` converted from square feet. For towers of 30 or more storeys this gives a middle wall height of 69 m, inside the legal range (measured, 100 towers). The Empire State gets 10 storeys, which I'd spread over three or four steps. If the answer is near full height, keep the plain box.
- **Unit trap.** The file's `shape_area` is about 1.75 times true square metres (checked on five buildings). Measure the polygon yourself.
- **Times Square.** Lots on Seventh Avenue and Broadway from 43rd to 50th Street must carry at least 50 sq ft of lit sign per foot of frontage, 10–120 ft up, lit until 1 am [[zoning text](https://zr.planning.nyc.gov/index.php/node/19985)].

### B6. Districts

Percentages are the main material recorded for buildings in that area's historic districts (measured, [[historic buildings](https://data.cityofnewyork.us/d/gpmc-yuvp)]). Rows without a link, and all paint and light colours, are general knowledge.

| District | Look | Material and colour |
|---|---|---|
| Financial District | Narrow, crooked streets under stepped and glass towers; 7.6 m Alliance lamps [[Design Manual: lighting](https://www.nycstreetdesign.info/sites/default/files/2020-03/Lighting_SDM_v3_2020_0.pdf)] | Grey stone, deep shade |
| Tribeca | Store-and-lofts 25 or 50 ft wide; loading platforms, awnings, granite-block streets [[report](https://s-media.nyc.gov/agencies/lpc/lp/1713.pdf)] | Iron somewhere on 69% of fronts; red, brown and tan masonry |
| SoHo | Five-storey fronts, bracketed cornices [[report](https://s-media.nyc.gov/agencies/lpc/lp/0768.pdf)] | Brick 51%, iron 23% (iron somewhere on 51%); cream and grey paint |
| Chinatown | Tenements behind stacked vertical signs; stalls on the sidewalk | Red, gold, green |
| Little Italy | Tenements, café tables, street garlands | Brick with red, white and green |
| Lower East Side, East Village | Tenements, basement shops [[report](https://s-media.nyc.gov/agencies/lpc/lp/2491.pdf)] | Brick 75%; fire escapes, graffiti |
| Greenwich Village | Low houses, trees, winding streets, hidden courts [[report](https://s-media.nyc.gov/agencies/lpc/lp/0489.pdf)] | Brick 68%; middle date 1851 |
| Chelsea | Rowhouses, brick warehouses, the High Line | Brick 58%, brownstone 26% |
| Flatiron | 6–12 storey lofts over tall shop windows [[report](https://s-media.nyc.gov/agencies/lpc/lp/1609.pdf)] | Brick 35%, limestone 14%, buff brick 9% |
| Midtown | Stepped towers beside glass slabs and plazas | Stone, steel blue |
| Times Square | Sign walls (B5) | Bright mixed light, even in rain |
| Hell's Kitchen | Tenements on side streets, glass towers west | Dark brick, neon bars |
| Upper East Side | 15-storey brick walls on Park Avenue [[report](https://s-media.nyc.gov/agencies/lpc/lp/2547.pdf)]; limestone townhouses beside older brownstones [[report](https://s-media.nyc.gov/agencies/lpc/lp/1051.pdf)] | Brick 23%, brownstone 20%, limestone 16% |
| Upper West Side | Rowhouse side streets; big apartment houses on avenues | Brick 47%, brownstone 36% |
| Harlem | Brownstones over basements, stoops, even setback, many trees [[report](https://s-media.nyc.gov/agencies/lpc/lp/2607.pdf)] | Brownstone 37%, brick 18%, buff brick 7% |
| Dumbo | Mills and factories; granite block wall to wall; old rails; bridge arches [[report](https://s-media.nyc.gov/agencies/lpc/lp/2279.pdf)] | Brick 76%, concrete 19% |
| Downtown Brooklyn | 1920s office towers beside glass housing towers | Brick 62%, limestone 14% (21 buildings) |
| Williamsburg | Small rowhouses, factories, murals, riverside glass | Mixed siding, brick |
| Long Island City | Low factories under elevated tracks; glass at the river | Concrete, rust, blue glass |

**What lines the street** (measured by lot frontage, [[tax lots](https://data.cityofnewyork.us/d/64uk-42ks)]):

| Community district | 1–3 storeys | 4–7 | 8–20 | 21+ | Lots with shops |
|---|---|---|---|---|---|
| Financial District, Tribeca | 13% | 29% | 26% | 32% | 70% |
| Village, SoHo, Little Italy | 23% | 55% | 21% | 2% | 56% |
| Lower East Side, Chinatown | 18% | 62% | 15% | 5% | 61% |
| Chelsea, Hell's Kitchen | 18% | 46% | 24% | 12% | 44% |
| Midtown, Times Square, Flatiron | 6% | 21% | 40% | 33% | 81% |
| East Midtown, Gramercy | 10% | 35% | 34% | 21% | 42% |
| Upper West Side | 15% | 43% | 32% | 9% | 19% |
| Upper East Side | 8% | 50% | 31% | 11% | 31% |
| Central Harlem | 29% | 57% | 12% | 2% | 19% |
| Dumbo, Downtown Brooklyn | 48% | 32% | 15% | 5% | 17% |
| Williamsburg, Greenpoint | 65% | 31% | 3% | 1% | 21% |
| Long Island City, Sunnyside | 80% | 14% | 4% | 2% | 9% |

### B7. City files worth joining

| File | Useful fields | Gives you |
|---|---|---|
| [[Footprints](https://data.cityofnewyork.us/d/5zhs-2jue)] | `height_roof` and `ground_elevation` (feet), `construction_year`, `mappluto_bbl` | Shape, height, era, and the key to the tax file |
| [[Tax lots](https://data.cityofnewyork.us/d/64uk-42ks)] | `numfloors`, `bldgarea`, `bldgclass`, `yearbuilt`, `retailarea` | Storeys, setbacks, building kit, shopfronts |
| [[Historic buildings](https://data.cityofnewyork.us/d/gpmc-yuvp)], 38,110 rows | `style_prim`, `mat_prim`, `build_type`, `date_low`, `bin` | The exact facade kit and material |
| [[Centrelines](https://data.cityofnewyork.us/d/inkn-q76z)] | `streetwidth` (feet), `number_travel_lanes`, `number_park_lanes`, `trafdir`, `from_level_code` | Road width, lanes, direction, bridges |
| [[Kerbs](https://data.cityofnewyork.us/d/5xvt-8cbk)], [[roadbeds](https://data.cityofnewyork.us/d/i36f-5ih7)], [[sidewalks](https://data.cityofnewyork.us/d/52n9-sdep)] | shapes | True kerb lines |
| [[Hydrants](https://data.cityofnewyork.us/d/5bgh-vtsn)], [[trees](https://data.cityofnewyork.us/d/hn5i-inap)] (keep `tpstructure` = Full), [[bus shelters](https://data.cityofnewyork.us/d/t4f2-8md7)], [[newsstands](https://data.cityofnewyork.us/d/w9zq-xm8b)], [[LinkNYC](https://data.cityofnewyork.us/d/s4kf-3yrf)], [[subway entrances](https://data.ny.gov/d/i9wp-a4ja)] | points | Props where they really stand |

**Class trap.** `bldgclass` starts with A or B for houses, C for walk-up flats (C4 is old-law tenements), D for lift flats, H hotels, K shops and O offices [[tax lot guide](https://s-media.nyc.gov/agencies/dcp/assets/files/pdf/data-tools/bytes/pluto_datadictionary.pdf)]. The guide still lists L for lofts, but no lot in the current file uses it (measured). Find SoHo and Tribeca lofts in the historic-buildings file instead.

## C. Third-person action

### C1. Movement, camera and response

| Setting | Number | Source |
|---|---|---|
| Walk and sprint | 2.0 and 5.3 m/s | [[Unity controller](https://gist.github.com/bzgeb/715653b15b143a243a7992c5f4d6c5b1)] |
| Turn smoothing | 0.12 s | [[Unity controller](https://gist.github.com/bzgeb/715653b15b143a243a7992c5f4d6c5b1)] |
| Jump | 1.2 m with gravity at −15 m/s²; 0.15 s in the air before the fall animation | [[Unity controller](https://gist.github.com/bzgeb/715653b15b143a243a7992c5f4d6c5b1)] |
| Shoulder camera | 2 m behind, 0.4 m to the side, 0.2 m collision radius, 0.1–0.5 s damping | [[Cinemachine example](https://docs.unity3d.com/Packages/com.unity.cinemachine@2.9/manual/Cinemachine3rdPersonFollow.html)] |
| Aiming view | 45° in third person, 30° down sights, for one example GTA V gun | [[5mods weapons](https://github-wiki-see.page/m/5mods/tutorials/wiki/Basic-Editing-of-Weapons.meta.)] |
| Frames before the character reacts | Red Dead Redemption 2: 11. Uncharted: The Lost Legacy: 6. Assassin's Creed Odyssey: 4. Spider-Man: 3. Destiny 2: 1 | [[Mein-MMO](https://mein-mmo.de/en/red-dead-redemption-2-experte-steuerung-traege,288771)] |

- **Sluggishness** in Red Dead Redemption 2 is blamed on that delay plus long animations tied to many actions [[Mein-MMO](https://mein-mmo.de/en/red-dead-redemption-2-experte-steuerung-traege,288771)].
- **Change the shot with the activity:** knees-up for walking, medium close-up for aiming, wide for melee and cover, low and swaying for sprinting [[Game Developer](https://www.gamedeveloper.com/design/camera-evolution-in-third-person-games)].
- **Fake sprint speed.** Gears of War's sprint was only about 1.2 times faster; the low, shaking camera sold it (search only: [GameSpot](https://www.gamespot.com/news/6167213.html)).
- **Camera and walls.** Pull in almost at once, ease out slowly after a short clear spell, and hide the player when the camera is under 1 m away [[Cinevva 30](https://app.cinevva.com/blog/2026-06-04-open-world-browser-part-30-collision-aware-camera)].

### C2. Where the bullet goes

The camera and the gun sit in different places, so the crosshair can disagree with the barrel. Two shipped answers:

- **Three rays (Monday Night Combat).** Hand to muzzle catches a gun poking through a wall. Camera through crosshair finds the intended point. Muzzle to that point decides the hit [[Forrest Smith](https://www.forrestthewoods.com/blog/adventures_with_guns_in_a_third_person_shooter/)].
- **Trust the crosshair (The Last of Us Part II).** The camera shot decides. A second shot from the character hits only enemies, so someone standing right in front still gets hit. The designer says this favours the player, so keep it for single-player [[Naughty Dog notes](https://media.gdcvault.com/gdc2024/Slides/GDC+slide+presentations/Mattson_Derek_ASecondShot_Notes.pdf)].

The same team stored how much of the crosshair covered an enemy over the last few frames. At 30 fps players react to a picture up to 0.1 s old, so a shot that just missed could still count, and about 95% cover was treated as 100% [[Naughty Dog notes](https://media.gdcvault.com/gdc2024/Slides/GDC+slide+presentations/Mattson_Derek_ASecondShot_Notes.pdf)]. This is cheap to copy and helps slow laptops most.

### C3. Hits

- The Last of Us Part II's weapon designer on gun feel: "It is almost entirely hit reactions." [[Naughty Dog notes](https://media.gdcvault.com/gdc2024/Slides/GDC+slide+presentations/Mattson_Derek_ASecondShot_Notes.pdf)]
- That team swapped a rigid torso box for capsules along the spine, and made leg shots stun instantly for less damage, which gave players crowd control [[Naughty Dog notes](https://media.gdcvault.com/gdc2024/Slides/GDC+slide+presentations/Mattson_Derek_ASecondShot_Notes.pdf)].
- GTA V runs full physics reactions on at most three characters at once [[GTA Wiki](https://gta.wiki/w/Euphoria)]. **Use it:** cap ragdolls at three and freeze the oldest.
- Mafia: Definitive Edition shows the failure: enemies soaked up headshots and the guns felt weak [[Game Informer](https://www.gameinformer.com/review/mafia-definitive-edition/mafia-definitive-edition-review-loyal-to-a-fault)].

### C4. Aim help, kill speed, recoil and cover

| Topic | Numbers | Source |
|---|---|---|
| Aim help, Halo 3 magnum | Bullets bend within 2° out to 15 units; turning slows within 6° out to 20 units (a unit is about 3 m, general knowledge) | [[Halopedia](https://www.halopedia.org/H3:Magnum)] |
| Lock-on, GTA V | Every aim mode's lock runs out on a timer; free aim still slows near targets | [[Game Informer](https://gameinformer.com/games/grand_theft_auto_v/b/xbox360/archive/2013/07/09/grand-theft-auto-v-gun-combat)] |
| Time to kill, Call of Duty rifles | Black Ops 6 just over 0.30 s; Black Ops 4 over 0.35 s | [[Dexerto](https://dexerto.com/call-of-duty/black-ops-6-will-have-one-of-slowest-ttks-in-call-of-duty-history-2828733)] |
| Damage, example GTA V gun | 26 a shot; half on limbs; three quarters against light armour; range 120 | [[5mods weapons](https://github-wiki-see.page/m/5mods/tutorials/wiki/Basic-Editing-of-Weapons.meta.)] |
| Spread, Halo 3 magnum | 0.05° at best, 0.5° at worst, 2.5 shots a second | [[Halopedia](https://www.halopedia.org/H3:Magnum)] |
| Cover spacing | 2–3 m between pieces; halls 2.7–3.6 m; main path about 5 m, side path 3 m | [[level metrics](https://docs.google.com/document/d/1fAlf2MwEFTwePwzbP3try1H0aYa9kpVBHPBkyIq-caY/mobilebasic)] |
| Cover height | Low about 1.1 m, high 1.8 m or more | general knowledge |

- **Recoil and spread are separate.** In Counter-Strike recoil follows a fixed pattern a player can learn, and spread is randomness on top [[Refrag](https://refrag.gg/blog/spray-science-how-does-weapon-recoil-function-in-cs2)].
- **Kill time** is (shots − 1) × 60 ÷ rounds per minute. At 26 damage against 100 health and 600 rounds a minute that is 0.3 s (derived).
- **Doorways.** Put cover at every door, on the side that suits a gun held on the right shoulder [[Game Developer](https://gamedeveloper.com/design/level-design-for-combat)].

### C5. Enemies that seem to think

| Trick | How it works | Source |
|---|---|---|
| One may hit | Everyone fires, but only the token holder can hit. Base delay 0.5 s; halved within 5 m; doubled if the player crouches, is in cover, or the enemy is behind them; halved if they charge | [[Game AI Pro 3](http://www.gameaipro.com/GameAIPro3/GameAIPro3_Chapter33_Using_Your_Combat_AI_Accuracy_to_Balance_Difficulty.pdf)] |
| Slots round the player | 8 places, a budget of 12, 4 per soldier. Extras wait outside opposite free slots, which looks like flanking | [[Game AI Pro](http://www.gameaipro.com/GameAIPro/GameAIPro_Chapter28_Beyond_the_Kung-Fu_Circle_A_Flexible_System_for_Managing_NPC_Attacks.pdf)] |
| Choosing cover | Nearest 20 spots each, 4 rays per spot, 160 rays a frame at most; reject routes that run at the player | [[The Last of Us](http://www.gameaipro.com/GameAIPro2/GameAIPro2_Chapter34_Human_Enemy_AI_in_The_Last_of_Us.pdf)] |
| Hunting | If the player slips more than 5 m from where they were last seen, one enemy goes at once. Fight cycles fell from about 2 minutes to 30 s | [[The Last of Us](http://www.gameaipro.com/GameAIPro2/GameAIPro2_Chapter34_Human_Enemy_AI_in_The_Last_of_Us.pdf)] |
| Flanking | F.E.A.R. had no flanking behaviour. It came from moving to nearer cover while one enemy kept firing | [[Orkin](https://pages.cs.wisc.edu/~dyer/cs540/handouts/gdc2006_orkin_jeff_fear.pdf)] |
| Talking | Two or three line exchanges. The call for reinforcements did nothing, yet reviewers believed it | [[Game AI Pro 2](http://www.gameaipro.com/GameAIPro2/GameAIPro2_Chapter02_Combat_Dialogue_in_FEAR_The_Illusion_of_Communication.pdf)] |
| Nerve | Five levels from panicked to heroic, from the balance of the two sides; it drops when the player charges | [[Days Gone](http://www.gameaipro.com/GameAIProOnlineEdition2021/GameAIProOnlineEdition2021_Chapter12_Squad_Coordination_in_Days_Gone.pdf)] |
| Shape of a fight | Hold ground while over 75% live, fall back while over 50%, then a last stand | [[Halo 3 slides](https://web.cs.wpi.edu/~rich/courses/imgd4000-d09/lectures/halo3.pdf)] |

The Division names nine enemy types by job: heavies pin you, throwers flush you out, rushers close in and snipers keep their distance [[Game Developer](https://www.gamedeveloper.com/design/enemy-ai-design-in-tom-clancy-s-the-division)]. Halo fights last about 30 s [[Bungie](https://gamedeveloper.com/game-platforms/in-depth-bungie-on-eight-years-of-i-halo-i-ai)].

### C6. Sound

- **The player's gun** is a stack: close body, mechanical clicks, punch, low end and tail, a few milliseconds apart. One example uses 4 body, 3 mechanical and 4 tail recordings so shots don't repeat. Other people's guns need only a close and a distant layer. Swap the tail to suit the place [[Splice](https://splice.com/blog/design-weapon-sound-video-games/)].
- **The city** in GTA V has 949 sound zones against GTA IV's 86, traffic in near, middle and far layers plus a general "city noise", simple loops for other cars' engines, and music in eight parts that follow the mood [[Rockstar slides](https://gta.com.ua/img/news/sound-of-gta5-gdc2014.pdf)].

## D. Driving, police, traffic and crowds

### D1. Tyres

| Value | Realistic example | A stock GTA V car, the Phoenix |
|---|---|---|
| Slide angle where side grip peaks | About 3° [[Marco Monster](https://rsms.me/etc/car-physics/)] | 22.5° [[5mods handling](https://github-wiki-see.page/m/5mods/tutorials/wiki/Handling-%E2%80%90-Understanding-and-editing-GTAV's-Handling)] |
| Grip at best, and when sliding | About 1.0 on street tyres [[Marco Monster](https://rsms.me/etc/car-physics/)] | 2.15, then 1.75 [[5mods handling](https://github-wiki-see.page/m/5mods/tutorials/wiki/Handling-%E2%80%90-Understanding-and-editing-GTAV's-Handling)] |
| Wheelspin where forward grip peaks | About 6% [[Marco Monster](https://rsms.me/etc/car-physics/)] | – |
| Front share of braking | – | 0.65 [[5mods handling](https://github-wiki-see.page/m/5mods/tutorials/wiki/Handling-%E2%80%90-Understanding-and-editing-GTAV's-Handling)] |
| Top speed on the flat | – | 145 mph [[5mods handling](https://github-wiki-see.page/m/5mods/tutorials/wiki/Handling-%E2%80%90-Understanding-and-editing-GTAV's-Handling)] |

That car keeps gaining grip until it is far sideways, and loses only 19% once sliding (derived). That is why its slides feel safe.

- **Grip curve.** `F = load · D · sin(C · atan(Bk − E(Bk − atan Bk)))`. Dry road uses B 10, C 1.9, D 1, E 0.97; wet uses 12, 2.3, 0.82, 1; ice uses 4, 2, 0.1, 1 [[MathWorks](https://www.mathworks.com/help/sdl/ref/tireroadinteractionmagicformula.html)]. So wet peak grip is about 18% lower (derived).
- **Low speed.** Below a crawl, slip formulas misbehave. Turn by geometry instead: radius = wheelbase ÷ sin(steer angle) [[Marco Monster](https://rsms.me/etc/car-physics/)].
- **Steering.** One guide shrinks the maximum wheel angle from about 10° when slow to 2° when fast, and fakes body lean visually [[Game Developer](https://gamedeveloper.com/design/implementing-racing-games-an-intro-to-different-approaches-and-their-game-design-trade-offs)].

### D2. Feeling fast

- A wider view clearly raises perceived speed, and strong motion blur lowers it (search only: [Holm and others, 2017](https://rd.springer.com/chapter/10.1007/978-3-319-55834-9_14)).
- A separate study of the racing game Split/Second found motion blur changed neither enjoyment, results nor perceived speed [[CSAIL](https://people.csail.mit.edu/lavanya/motionblur.html)].

**Use it:** skip motion blur. Widen the view by 10–15° with speed, let the camera fall back slightly, and add small high-speed shake.

### D3. Police

| Stars in GTA V | Example trigger | Response |
|---|---|---|
| 1 | Blocking a patrol car for about 10 s | 1–2 cars, arrest at gunpoint |
| 2 | 5 pedestrians hurt | 3 or more cars, shoot to kill, ramming |
| 3 | 15 more pedestrians | 4 or more cars, helicopter, roadblocks, spike strips |
| 4 | 10 officers | 5 or more vehicles, tactical teams, 2 helicopters |
| 5 | 40 officers | Several roadblocks, almost no civilian traffic |

All from [[GTA Wiki](https://gta.wiki/wiki/Wanted_Level_in_GTA_V)], which adds three good details. Police have vision cones and search the last known spot. Stars flash slower as you near escape. Patrol cars wait parked ahead with lights off.

- **GTA 6.** Response scales with the level, less fit officers can give up a foot chase, and police ram, block and shoot tyres. Designers control unit numbers and roadblock spots [[Mixed News](https://mixed-news.com/en/gta-6-police-wanted-system-david-hynd-seriousness-actions/)].
- **Fair chasers.** Driver: San Francisco's pursuers use the player's physics with no extra grip. They replan about once a second over some 100 m, with one node per lane, keep the best five routes, and work corner speeds backwards from the far end [[Game AI Pro 3](http://www.gameaipro.com/GameAIPro3/GameAIPro3_Chapter17_The_AI_of_Driver_San_Francisco.pdf)].
- **Catch-up help.** Leave a dead zone around the player where nothing changes, then ramp to a cap (roughly 0.7–1.3 times by 200 m in the example). Change driver skill before engine power, and switch it off just after a crash [[Game AI Pro](http://www.gameaipro.com/GameAIPro/GameAIPro_Chapter42_A_Rubber-Banding_System_for_Gameplay_and_Race_Management.pdf)].
- **Chase roles.** Cyberpunk 2077's rebuilt police use seven strategies modelled on Pac-Man's ghosts: one car comes straight at you, another cuts you off at a crossroads. They surround you but always try to leave one way out [[iXBT](https://ixbt.games/en/news/2025/12/04/policiia-cyberpunk-2077-poxorosela-blagodaria-pac-man-cdpr-obieiasnila-kak-nastraivala-strazei-poriadka.html)]. Each strategy pairs a way of appearing with a way of driving, and wanted level steers the driving [[Shazoo](https://shazoo.ru/2025/12/04/176396/obnovlennuiu-sistemu-policeiskix-pogon-v-cyberpunk-2077-vdoxnovil-klassiceskii-pac-man)].
- **Moves.** For a PIT, match speed, put the nose beside the target's rear wheel and steer gently in. For a box, put one car ahead, one beside and one behind, then slow together (general knowledge).

### D4. Traffic and crowds

| System | Numbers | Source |
|---|---|---|
| Spawning, PS2-era GTA | In view: appear about 70 m away, vanish at 90 m. Out of view: appear at 15 m, vanish at 25 m. San Andreas cars must be off screen 2 s before removal | [[Liberty City](https://libertycity.net/news/8122-how-cars-appear-and-disappear-in-the.html)] [[Mein-MMO](https://mein-mmo.de/en/there-are-so-many-cars-in-gta-that-rockstar-needs-a-trick-to-manage-the-traffic,1191346)] |
| Full car physics | Only within 20 m, then stays on | [[Mein-MMO](https://mein-mmo.de/en/there-are-so-many-cars-in-gta-that-rockstar-needs-a-trick-to-manage-the-traffic,1191346)] |
| Following the car ahead (IDM) | Gap 1.5 s plus 2 m, speed-up 0.8–2.5 m/s², braking about 2 m/s². A red light is a stopped car of no length at the stop line | [[traffic-simulation.de](https://traffic-simulation.de/info/info_IDM.html)] |
| Entering a junction | Four checks: signal, no crash, room on the exit for the whole car, nobody crossing | [[Midtown Madness 2](https://www.gamedeveloper.com/programming/ai-madness-using-ai-to-bring-open-city-racing-to-life)] |
| Pedestrians | States: wander, approach kerb, wait, cross. Aim 3 m ahead; check 10 m for a car, then dive or hug a wall | [[Midtown Madness 2](https://www.gamedeveloper.com/programming/ai-madness-using-ai-to-bring-open-city-racing-to-life)] |
| Crowd detail, Assassin's Creed Unity | Full within 12 m (40 at most), puppets to 40 m, then bodies of about 1,700–2,000 polygons and 11 bones. Cost each: 0.5–5 ms, under 0.15 ms, under 0.025 ms | [[Game Watch](https://game.watch.impress.co.jp/docs/news/20150307_691715.html)] |
| Animated people in three.js | 50 cost about 13 ms of JavaScript a frame the ordinary way; one shared bone buffer gives one draw per body part | [[Cinevva 23](https://app.cinevva.com/blog/2026-05-08-open-world-browser-part-23-avatars-and-voice)] |

- **Traffic can be fake.** Driver's civilian cars ran on fixed looping tracks built never to collide [[Game AI Pro 3](http://www.gameaipro.com/GameAIPro3/GameAIPro3_Chapter17_The_AI_of_Driver_San_Francisco.pdf)].
- **Panic is cheap** if everyone shares one flow field: a grid of arrows computed once. A phone game steered thousands of units this way [[Game AI Pro](http://www.gameaipro.com/GameAIPro/GameAIPro_Chapter24_Efficient_Crowd_Simulation_for_Mobile_Games.pdf)].

## E. Missions

### E1. How long

| Measure | Number | Source |
|---|---|---|
| GTA V gold-medal target times, 39 missions | Median 9.5 minutes, middle half 6.5–12, range 3–21.5 (derived; fast play, cutscenes skipped) | [[time list](https://docs.google.com/document/d/1S9HmPZJ3EtJxf0qo7qm3XcFqSMuFAsmVP7_yHGr5c3s/mobilebasic)] |
| One Payday 2 stealth heist | 10–15 minutes, with steps of about 2 minutes that shrink by a third to a half once learned | [[Payday 2 design](https://www.gamedeveloper.com/design/designing-highly-replayable-stealth-levels-for-payday-2)] |
| Extra goals in GTA V | 60–70% accuracy, 10–12 headshots, little damage taken | [[PowerPyx](https://www.powerpyx.com/gta-v-gold-medals-walkthrough-all-missions/)] |

### E2. Heist shape

GTA V's template is a planning board, a choice of quiet or loud, hired crew, small preparation jobs, the job, the escape and a results screen. Crew choices matter: a cheap hacker gives 30 s, an expert 60 s for a bigger cut [[Game Informer](https://gameinformer.com/games/grand_theft_auto_v/b/xbox360/archive/2013/05/02/the-art-of-the-heist-in-gta-v)]. One critic called heists the game's best idea, but found the preparation jobs too short and simple [[Shamus Young](https://www.shamusyoung.com/twentysidedtale/?p=43611)].

**Three Leaf Clover, beat by beat** [[GTA Wiki](https://gta.wiki/w/Three_Leaf_Clover)]: collect the crew, drive, open the vault, a hostage kills a crew member, street fight, alley, down into the subway to lose the helicopter, run the tracks past an oncoming train, steal a car, get home at five stars. The crew talks through the disaster on the drive home. It is loved for how messily it escalates, and hated because failing repeats everything, including the opening drive [[TheGamer](https://www.thegamer.com/gta4-three-leaf-clover-bank-heist-mission/)].

**Blitz Play** packs in twelve stages: block the road, ram the truck, blow the doors, survive three waves and a helicopter, flee, burn the evidence and split up [[PowerPyx](https://www.powerpyx.com/gta-v-blitz-play-gold-medal-walkthrough/)].

### E3. Rules with evidence

| Rule | Evidence |
|---|---|
| Write the end state, not the steps | An open-world designer hunts for the word "then" in a mission plan. One mission just asked for eight snipers dead in four buildings, in any order [[Game Developer](https://www.gamedeveloper.com/design/embracing-the-chaos-freedom-as-the-cornerstone-for-open-world-mission-design)] |
| Don't fail players for wandering | Red Dead Redemption 2 is faulted for one rigid path, capped horse speed and back-and-forth deliveries [[DualShockers](https://www.dualshockers.com/red-dead-redemption-2-least-replayable-rockstar-game/)] |
| No instant-fail stealth | In Mafia: Definitive Edition "raise the alarm means game over" frustrates [[Game Informer](https://www.gameinformer.com/review/mafia-definitive-edition/mafia-definitive-edition-review-loyal-to-a-fault)]. Payday 2 only sounds the alarm after four kills [[Payday 2 design](https://www.gamedeveloper.com/design/designing-highly-replayable-stealth-levels-for-payday-2)] |
| Vary the verbs | Sleeping Dogs' police cases, with camera hacking and disguises, were called better paced than its gang missions [[PC Gamer](https://www.pcgamer.com/uk/sleeping-dogs-review)] |
| Rest between peaks | Uncharted 2 repeats rise and fall, puts its calmest chapter after the longest peak, and avoids the same obstacle twice running [[Game Developer](https://gamedeveloper.com/design/charting-through-pacing-of-uncharted-2-part-1---pacing-principles)]. Its helicopter fight is split in two, with a quiet climb between [[World of Level Design](https://worldofleveldesign.com/categories/wold-members-tutorials/peteellis/level-design-pacing-gameplay-beats-part3.php)] |
| Eyes on the world, not the minimap | A GTA V critic says the minimap does the navigating and shooting is nearly automatic [[Game Developer](https://www.gamedeveloper.com/design/opinion-the-tragedy-of-i-grand-theft-auto-v-i-)] |
| Randomise what changes play | Payday 2 varies vault type, key places and escape route, and dropped from 8 guards per area to about 4 [[Payday 2 design](https://www.gamedeveloper.com/design/designing-highly-replayable-stealth-levels-for-payday-2)] |
| Hide the clock | In Payday an objective quietly starts a countdown to the next police wave [[Payday analysis](https://www.gamedeveloper.com/design/a-big-score-a-payday-the-heist-analysis)] |
| Avoid tailing missions | Reviewers of Watch Dogs singled them out as frustrating (search only: [Giant Bomb](https://giantbomb.com/reviews/watch-dogs-review/1900-644/)) |

### E4. A mission skeleton

**Use it**, about 10 minutes: hook (0:30), drive with talk (1:30), scout and choose quiet or loud (1:00), the job in two steps (3:00), one twist that breaks the plan (0:30), escape that changes vehicle or level once (3:00), results (0:30). Save after the drive, after each step and at the twist. Teach a skill in a small safe form one mission before it matters. A 90-second drive holds about 200 spoken words (derived from 135–150 words a minute, general knowledge), so write to the drive's length and resume the line after a crash.

## F. Drawing the city in a browser

### F1. Which renderer

| Fact | Number | Source |
|---|---|---|
| Browsers with WebGPU | 83% overall; Windows 87%, iOS 86%, Android 75% | [[Web3D Survey](https://web3dsurvey.com/webgpu)] |
| 5,000 separate cubes, M4 Pro, r181 | WebGLRenderer 350 fps; WebGPURenderer 140 fps, or 50 fps in its WebGL fallback | [[three.js forum](https://discourse.threejs.org/t/webgpu-performance-issue/87939)] |
| Is that fixed? | Issue still open; the fallback was still slower in r186, September 2026 | [[GitHub](https://github.com/mrdoob/three.js/issues/30560)] |
| What WebGPURenderer can't run | `ShaderMaterial`, `onBeforeCompile`, `EffectComposer`; still called experimental | [[three.js manual](https://threejs.org/manual/pages/webgpurenderer)] |

So WebGPURenderer is only sensible if nearly everything is instanced or merged. If the game stays on WebGLRenderer, the r187 tools below serve as designs to port, not drop-in parts.

### F2. What r187 already contains

All from the [[three.js package](https://registry.npmjs.org/three/-/three-0.187.0.tgz)] (MIT licence) unless linked.

- **CityGenerator and SkyscraperGenerator** build tripartite towers with shopfronts, plus lamps, signals, hydrants, bins, benches, trees, cars and people. Each tower is one mesh with a part number per corner point, so one material covers the whole city. Defaults are 4 m floors, 2.6 m bays and 5 m sidewalks. They lay out a simple grid, so real footprints need adapting. They need WebGPURenderer.
- **Fake rooms.** The building material takes `interiors: true` for ray-traced rooms, `'average'` for a flat room colour on far towers, or `false` for dark glass.
- **ClusteredLighting** handles 1,024 lights, with 32-pixel tiles and 64 lights per cluster, on WebGPURenderer only [[docs](https://threejs.org/docs/pages/ClusteredLighting.html)].
- **Cascaded shadows** default to 3 cascades, but `maxFar` defaults to 100,000, so set it yourself.
- **BatchedMesh** draws different shapes together, and culls and sorts each one [[docs](https://threejs.org/docs/pages/BatchedMesh.html)]. It relies on multi-draw, which 93% of browsers have but only 1% of Firefox [[Web3D Survey](https://web3dsurvey.com/webgl2/extensions/WEBGL_multi_draw)]. Without it, three.js draws objects one at a time. One test saw 1 draw call in WebGL but 1,001 in native WebGPU [[three.js forum](https://discourse.threejs.org/t/three-js-plant-instancing-benchmark-240-desktop-samples-csv-json-and-a-standalone-harness/95719.md)].

### F3. Numbers to budget with

| Fact | Number | Source |
|---|---|---|
| One GTA V frame on PC | 4,155 draw calls: about 1,900 scene, 1,000 shadow, 650 water reflection | [[Courrèges 1](https://www.adriancourreges.com/blog/2015/11/02/gta-v-graphics-study/)] |
| GTA V's distant hills | Several square km in one draw call of 2,500 triangles | [[Courrèges 2](https://www.adriancourreges.com/blog/2015/11/02/gta-v-graphics-study-part-2/)] |
| Draw calls, web advice | 100–200 on low-end phones; thousands on strong desktops | [[PlayCanvas](https://developer.playcanvas.com/user-manual/optimization/guidelines/)] |
| Flat stand-ins for far objects | One scene fell from 6,500 calls and 45 million triangles to 200 and 150,000 | [[three.js forum](https://discourse.threejs.org/t/about-dynamic-imposters/27330)] |
| Real players, Slow Roads | Only 52% get above 55 fps. First world takes 3.2 s on average; over 97% load within 10 s | [[web.dev](https://web.dev/case-studies/slow-roads)] |
| Shadows | 3 cascades at 1,024 pixels stayed within 2 ms of GPU time in one browser open world | [[Cinevva 5](https://app.cinevva.com/blog/2026-02-25-open-world-browser-part-05-budgeting-the-pretty)] |
| Ambient occlusion (N8AO, 1080p) | About 0.7 ms at Medium on an M5 Max; half resolution is 2–4 times faster | [[N8AO](https://github.com/N8python/n8ao)] |
| Layers in a texture array | 512 or more on nearly every device; 2,048 on all iOS, Mac and Windows | [[Web3D Survey](https://web3dsurvey.com/webgl2/parameters/MAX_ARRAY_TEXTURE_LAYERS)] |
| Texture memory | A 4,096-pixel texture takes about 90 MB plain, 11–22 MB in GPU formats | [[Don McCurdy](https://www.donmccurdy.com/2024/02/11/web-texture-formats/)] |

I found no measured frame rate for a WebGL city on integrated graphics. Streets GL, a browser city with every modern effect, asks for a discrete GPU [[README](https://raw.githubusercontent.com/StrandedKitty/streets-gl/dev/README.md)], so don't copy its whole effect list. Old tests on Intel graphics in Chrome found merging and instancing no faster than separate meshes [[three.js forum](https://discourse.threejs.org/t/merge-or-use-instance-and-native-render-make-no-difference-with-chrome-plus-integrated-graphics-card/12257)], which hints that pixels, not draw calls, can be the limit there.

**iPhone memory.** Safari can kill a texture-heavy page with no error and then reload it in a loop [[WebKit](https://bugs.webkit.org/show_bug.cgi?id=300782)]. No official limit is published, and developers' figures range from about 80 MB to 512 MB [[Unity forum](https://discussions.unity.com/t/webgl-memory-increment-issue-and-crash-on-ios/894771)].

**Use it:** test from these starting points, which are guesses, not measurements.

| Device | Draw calls | Triangles | Shadows | Extras |
|---|---|---|---|---|
| Phone | 150 | 300,000 | 1 cascade, near only | Average-colour windows, no ambient occlusion |
| Laptop, integrated | 400 | 1 million | 2 cascades at 1,024 | Fake rooms near, half-resolution occlusion |
| Desktop GPU | 1,500 | 4 million | 3–4 cascades | Everything |

### F4. Windows, night and rain

- **Rooms without geometry.** For each window pixel, trace a ray into an imaginary box and shade the wall it hits. Only 3 of the 6 planes need testing; a furniture layer costs extra [[Game Developer](https://gamedeveloper.com/programming/interior-mapping-rendering-real-rooms-without-geometry)]. Give each room a random picture from one sheet, and look up a noise texture by room number to decide which are lit. Spider-Man uses the technique, down to doors where windows should be [[Habr](https://habr.com/post/424827)].
- **Night lights far away.** GTA V draws distant lights as small squares with a 32 × 32 texture, and distant cars as two headlight dots [[Courrèges 2](https://www.adriancourreges.com/blog/2015/11/02/gta-v-graphics-study-part-2/)]. Paint pools of light under far lamps and keep real lights for the nearest few (general knowledge).
- **Reflections.** GTA V redraws a 128-pixel cube map each frame, about 30 draws per side [[Courrèges 1](https://www.adriancourreges.com/blog/2015/11/02/gta-v-graphics-study/)], from the low-detail city, leaving out people and small objects [[Courrèges 2](https://www.adriancourreges.com/blog/2015/11/02/gta-v-graphics-study-part-2/)]. **Use it:** update one side per frame.
- **Wet streets.** Darken by how porous the surface is, and make it shinier: `porosity = clamp((1 − gloss − 0.5) / 0.4)`, `factor = mix(1, 0.2, porosity)`, `colour *= mix(1, factor, wet)`, `gloss = mix(1, gloss, mix(1, factor, 0.5 · wet))`. Leave metals alone; flatten bumps in puddles [[Lagarde](https://seblagarde.wordpress.com/2013/04/14/water-drop-3b-physically-based-wet-surfaces/)].
- **Popping.** GTA V fades between detail levels by skipping pixels in a checkerboard [[Courrèges 1](https://www.adriancourreges.com/blog/2015/11/02/gta-v-graphics-study/)], which avoids sorting transparent buildings.
- **Tone mapping.** ACES adds contrast and shifts hues, orange towards yellow. AgX is flatter, keeps colours and grades better [[three.js forum](https://discourse.threejs.org/t/tone-mapping-overview/75204)].
- **Haze.** Use two layers: a pale distance fade matched to the sky at the horizon, and a thin low layer that thickens towards the rivers. It hides tile loading and separates avenues into depth steps (general knowledge).

## G. Not verified

- **GTA IV's area.** Search results mostly give 16.1 km², some 13.2 or 17.6; I could open none of them.
- **GTA V's** running speeds, ordinary camera angle, and seconds to lose each star.
- **Street-lamp spacing.** The manuals give brightness targets, not distances. A common game figure is 30–45 m (general knowledge).
- **A frame rate** for any WebGL city on integrated graphics, or Apple's memory limit.
- **Everything marked search only,** especially the field-of-view study.
- **Insomniac's talks** came through write-ups and captions, not slides.
- **Measured rows** trust the city's records, which contain errors. Historic-district shares describe protected buildings, not whole neighbourhoods.

## Sources opened

**A.** [PlayStation Blog: Spider-Man](https://blog.playstation.com/2018/09/06/insomniac-interview-the-tech-behind-marvels-spider-man) · [Spider-Man talk summary, captions](https://www.youtube.com/watch?v=49DF1gKp2cY) · [GCORES](https://www.gcores.com/articles/183848) · [Habr](https://habr.com/post/424827) · [Game Watch: swinging](https://game.watch.impress.co.jp/docs/news/1175860.html) · [Nerd Stash](https://thenerdstash.com/how-big-spider-man-2s-map-is-compared-to-manhattans-map/) · [80 Level: Manhattan](https://80.lv/articles/spider-man-a-deep-dive-into-the-look-creation-of-manhattan) · [80 Level: postmortem](https://80.lv/articles/marvels-spider-man-a-technical-postmortem) · [Yahoo: streaming](https://www.yahoo.com/lifestyle/insomniac-tells-us-spider-man-095420586.html) · [Yahoo: building the city](https://www.yahoo.com/lifestyle/em-marvel-apos-spider-man-161641128.html) · [GTA IV development](https://en.wikipedia.org/wiki/Development_of_Grand_Theft_Auto_IV) · [Grand Theft Wiki](https://www.grandtheftwiki.com/Streets_in_GTA_IV) · [GTA Wiki: Algonquin](https://gta.wiki/w/Algonquin) · [WikiGTA](https://en.wikigta.org/wiki/Liberty_City_(GTA_IV)) · [DualShockers: Garbut](https://www.dualshockers.com/grand-theft-auto-vs-art-director-on-creating-los-santos-id-never-want-to-rebuild-a-city/) · [PlayStation LifeStyle](https://www.playstationlifestyle.net/2014/01/02/rockstar-art-director-id-never-want-to-rebuild-a-city-thinks-it-would-be-less-satisfying-for-everyone/) · [GameRant](https://gamerant.com/grand-theft-auto-iv-liberty-city-details-only-new-yorkers-appreciate/) · [PC Gamer: Liberty City](https://www.pcgamer.com/uk/ten-years-on-gta-4s-liberty-city-is-still-an-incredible-virtual-city/) · [80 Level: The Division](https://80.lv/articles/division-pt-1) · [PC Gamer: Division map](https://pcgamer.com/the-divisions-locations-overlaid-on-real-life-nyc-map) · [Xbox Wire](https://news.xbox.com/en-us/?p=38014) · [Division enemies](https://www.gamedeveloper.com/design/enemy-ai-design-in-tom-clancy-s-the-division) · [PlayStation Blog: Matrix](https://blog.playstation.com/?p=358112) · [Epic City Sample](https://dev.epicgames.com/documentation/en-us/unreal-engine/city-sample-project-unreal-engine-demonstration) · [True Crime](https://en.wikipedia.org/wiki/True_Crime:_New_York_City) · [Nintendo World Report](https://nintendoworldreport.com/review/4468) · [AV Club](https://www.avclub.com/the-chicago-of-watch-dogs-vs-the-chicago-of-realit)

**B.** City data, read through its API: [footprints](https://data.cityofnewyork.us/d/5zhs-2jue), [tax lots](https://data.cityofnewyork.us/d/64uk-42ks), [historic buildings](https://data.cityofnewyork.us/d/gpmc-yuvp), [centrelines](https://data.cityofnewyork.us/d/inkn-q76z), [kerbs](https://data.cityofnewyork.us/d/5xvt-8cbk), [roadbeds](https://data.cityofnewyork.us/d/i36f-5ih7), [sidewalks](https://data.cityofnewyork.us/d/52n9-sdep), [hydrants](https://data.cityofnewyork.us/d/5bgh-vtsn), [trees](https://data.cityofnewyork.us/d/hn5i-inap), [bus shelters](https://data.cityofnewyork.us/d/t4f2-8md7), [newsstands](https://data.cityofnewyork.us/d/w9zq-xm8b), [LinkNYC](https://data.cityofnewyork.us/d/s4kf-3yrf), [subway entrances](https://data.ny.gov/d/i9wp-a4ja) · [Tax lot guide](https://s-media.nyc.gov/agencies/dcp/assets/files/pdf/data-tools/bytes/pluto_datadictionary.pdf) · [1811 plan](https://en.wikipedia.org/wiki/Commissioners%27_Plan_of_1811) · [Greatest Grid](https://thegreatestgrid.mcny.org/greatest-grid/sidewalks) · [DOT avenues](https://www.nyc.gov/html/dot/downloads/pdf/20111206_1st_2nd_aves_bicycle_paths_cb11.pdf) · [DOT crosstown](https://www.nyc.gov/html/dot/downloads/pdf/midtown-crosstown-bike-lanes-mar2018.pdf) · [DOT 52nd/55th](https://www.nyc.gov/html/dot/downloads/pdf/52-st-55-st-mar2019.pdf) · Street Design Manual: [geometry](https://www.nycstreetdesign.info/sites/default/files/2020-03/Geometry_SDM_v3_2020_1.pdf), [furniture](https://www.nycstreetdesign.info/sites/default/files/2020-03/Furniture_SDM_v3_2020_1.pdf), [lighting](https://www.nycstreetdesign.info/sites/default/files/2020-03/Lighting_SDM_v3_2020_0.pdf), [materials](https://www.nycstreetdesign.info/sites/default/files/2020-03/Materials_SDM_v3_2020_0.pdf), [landscape](https://www.nycstreetdesign.info/sites/default/files/2020-03/Landscape_SDM_v3_2020_0.pdf), [lighting page](https://www.nycstreetdesign.info/lighting), [light levels](https://www.nycstreetdesign.info/lighting/photometric-standards) · [DOT lighting rules](https://www.nycstreetdesign.info/sites/default/files/2026-03/Street%20Lighting%20RFP%20Requirements%2003-11-26.pdf) · [DOT markings](https://nyc.gov/html/dot/downloads/pdf/nycdot_highwaydesign_typicalmarkings.pdf) · [DOT signals](https://www.nyc.gov/html/dot/html/infrastructure/signals.shtml) · [DOT crossing study](https://www.nyc.gov/html/dot/downloads/pdf/barnes-dance-study-sept2017.pdf) · [amNY](https://www.amny.com/nyc-transit/dot-green-wave-signal-timing-manhattan/) · [Streetsblog](https://nyc.streetsblog.org/2018/11/30/hey-dot-smarter-signal-timing-could-resolve-bike-car-pedestrian-conflict) · [Steam](https://en.wikipedia.org/wiki/New_York_City_steam_system) · Sheds: [2025 law](https://www.nyc.gov/mayors-office/news/2025/04/mayor-adams-signs-historic-legislation-get-sheds-down-remove-unsightly-scaffolding-across), [2025 designs](https://www.nyc.gov/mayors-office/news/2025/11/mayor-adams-unveils-new-designs-for-sidewalk-sheds-and-scaffoldi), [2026](https://www.nyc.gov/mayors-office/news/2026/10/mamdani-administration-announces-1-200-sidewalk-sheds-taken-down) · [Subway globes](https://untappedcities.com/2018/04/12/cities-101-the-actual-purpose-of-nyc-subway-globes/) · [Numbered streets](https://en.wikipedia.org/wiki/List_of_numbered_streets_in_Manhattan) · [Harlem drawings](https://www.nyc.gov/assets/lpc/downloads/pdf/presentation-materials/20260310/68-West-119th-Street.pdf) · [Water tanks](https://www.vitalcitynyc.org/nyc-wooden-water-tanks-architecture-history.md) · [Newsstands](https://www.nyc.gov/assets/dca/downloads/pdf/businesses/Newsstand-Size-Clearance-Requirements.pdf) · [Hydrants](https://www.nyc.gov/assets/ddc/downloads/publications/infrastructure/SB_21-002_HYDRANTS_WITH%20ATTACHMENTS_SIGNED.pdf) · [Mailboxes](https://about.usps.com/who/profile/history/pdf/mail-collection-boxes.pdf) · [Old Law](https://en.wikipedia.org/wiki/Old_Law_Tenement) · [New Law](https://en.wikipedia.org/wiki/New_Law_Tenement) · [Brownstone](https://en.wikipedia.org/wiki/Brownstone) · [Seagram](https://en.wikipedia.org/wiki/Seagram_Building) · Landmark reports: [Greenwich Village](https://s-media.nyc.gov/agencies/lpc/lp/0489.pdf), [SoHo](https://s-media.nyc.gov/agencies/lpc/lp/0768.pdf), [Upper East Side](https://s-media.nyc.gov/agencies/lpc/lp/1051.pdf), [Ladies' Mile](https://s-media.nyc.gov/agencies/lpc/lp/1609.pdf), [Tribeca](https://s-media.nyc.gov/agencies/lpc/lp/1713.pdf), [Dumbo](https://s-media.nyc.gov/agencies/lpc/lp/2279.pdf), [East Village](https://s-media.nyc.gov/agencies/lpc/lp/2491.pdf), [Park Avenue](https://s-media.nyc.gov/agencies/lpc/lp/2547.pdf), [Harlem](https://s-media.nyc.gov/agencies/lpc/lp/2607.pdf) · Zoning: [1916](https://biotech.law.lsu.edu/cphl/history/laws/1916NYCode_clean.pdf), [heights](https://zoningresolution.planning.nyc.gov/node/18085), [Times Square](https://zr.planning.nyc.gov/index.php/node/19985), [subway stairs](https://zr.planning.nyc.gov/node/18187)

**C.** [Unity controller](https://gist.github.com/bzgeb/715653b15b143a243a7992c5f4d6c5b1) · [Cinemachine](https://docs.unity3d.com/Packages/com.unity.cinemachine@2.9/manual/Cinemachine3rdPersonFollow.html) · [Camera evolution](https://www.gamedeveloper.com/design/camera-evolution-in-third-person-games) · [Gears](https://www.gamedeveloper.com/game-platforms/post-gdc-cliff-bleszinski-says-iteration-won-i-gears-of-war-i-) · [Mein-MMO: input delay](https://mein-mmo.de/en/red-dead-redemption-2-experte-steuerung-traege,288771) · [Naughty Dog notes](https://media.gdcvault.com/gdc2024/Slides/GDC+slide+presentations/Mattson_Derek_ASecondShot_Notes.pdf) · [Forrest Smith](https://www.forrestthewoods.com/blog/adventures_with_guns_in_a_third_person_shooter/) · [5mods weapons](https://github-wiki-see.page/m/5mods/tutorials/wiki/Basic-Editing-of-Weapons.meta.) · [GTA V gunplay](https://gameinformer.com/games/grand_theft_auto_v/b/xbox360/archive/2013/07/09/grand-theft-auto-v-gun-combat) · [Euphoria](https://gta.wiki/w/Euphoria) · [Halo 3 magnum](https://www.halopedia.org/H3:Magnum) · [Aim assist](https://www.halopedia.org/Aim_assist) · [Dexerto](https://dexerto.com/call-of-duty/black-ops-6-will-have-one-of-slowest-ttks-in-call-of-duty-history-2828733) · [Refrag](https://refrag.gg/blog/spray-science-how-does-weapon-recoil-function-in-cs2) · [Level metrics](https://docs.google.com/document/d/1fAlf2MwEFTwePwzbP3try1H0aYa9kpVBHPBkyIq-caY/mobilebasic) · [Combat levels](https://gamedeveloper.com/design/level-design-for-combat) · [Attack slots](http://www.gameaipro.com/GameAIPro/GameAIPro_Chapter28_Beyond_the_Kung-Fu_Circle_A_Flexible_System_for_Managing_NPC_Attacks.pdf) · [The Last of Us AI](http://www.gameaipro.com/GameAIPro2/GameAIPro2_Chapter34_Human_Enemy_AI_in_The_Last_of_Us.pdf) · [Accuracy](http://www.gameaipro.com/GameAIPro3/GameAIPro3_Chapter33_Using_Your_Combat_AI_Accuracy_to_Balance_Difficulty.pdf) · [F.E.A.R. AI](https://pages.cs.wisc.edu/~dyer/cs540/handouts/gdc2006_orkin_jeff_fear.pdf) · [F.E.A.R. dialogue](http://www.gameaipro.com/GameAIPro2/GameAIPro2_Chapter02_Combat_Dialogue_in_FEAR_The_Illusion_of_Communication.pdf) · [Days Gone](http://www.gameaipro.com/GameAIProOnlineEdition2021/GameAIProOnlineEdition2021_Chapter12_Squad_Coordination_in_Days_Gone.pdf) · [Halo 3 slides](https://web.cs.wpi.edu/~rich/courses/imgd4000-d09/lectures/halo3.pdf) · [Bungie](https://gamedeveloper.com/game-platforms/in-depth-bungie-on-eight-years-of-i-halo-i-ai) · [Splice](https://splice.com/blog/design-weapon-sound-video-games/) · [GTA V sound](https://gta.com.ua/img/news/sound-of-gta5-gdc2014.pdf)

**D.** [Marco Monster](https://rsms.me/etc/car-physics/) · [MathWorks](https://www.mathworks.com/help/sdl/ref/tireroadinteractionmagicformula.html) · [5mods handling](https://github-wiki-see.page/m/5mods/tutorials/wiki/Handling-%E2%80%90-Understanding-and-editing-GTAV's-Handling) · [Racing guide](https://gamedeveloper.com/design/implementing-racing-games-an-intro-to-different-approaches-and-their-game-design-trade-offs) · [CSAIL](https://people.csail.mit.edu/lavanya/motionblur.html) · [Driver AI](http://www.gameaipro.com/GameAIPro3/GameAIPro3_Chapter17_The_AI_of_Driver_San_Francisco.pdf) · [Rubber-banding](http://www.gameaipro.com/GameAIPro/GameAIPro_Chapter42_A_Rubber-Banding_System_for_Gameplay_and_Race_Management.pdf) · [Wanted levels](https://gta.wiki/wiki/Wanted_Level_in_GTA_V) · [Mixed News](https://mixed-news.com/en/gta-6-police-wanted-system-david-hynd-seriousness-actions/) · Cyberpunk police: [iXBT](https://ixbt.games/en/news/2025/12/04/policiia-cyberpunk-2077-poxorosela-blagodaria-pac-man-cdpr-obieiasnila-kak-nastraivala-strazei-poriadka.html), [Shazoo](https://shazoo.ru/2025/12/04/176396/obnovlennuiu-sistemu-policeiskix-pogon-v-cyberpunk-2077-vdoxnovil-klassiceskii-pac-man) · [Liberty City](https://libertycity.net/news/8122-how-cars-appear-and-disappear-in-the.html) · [Mein-MMO: traffic](https://mein-mmo.de/en/there-are-so-many-cars-in-gta-that-rockstar-needs-a-trick-to-manage-the-traffic,1191346) · [IDM](https://traffic-simulation.de/info/info_IDM.html) · [Midtown Madness 2](https://www.gamedeveloper.com/programming/ai-madness-using-ai-to-bring-open-city-racing-to-life) · [Unity crowds](https://game.watch.impress.co.jp/docs/news/20150307_691715.html) · [Mobile crowds](http://www.gameaipro.com/GameAIPro/GameAIPro_Chapter24_Efficient_Crowd_Simulation_for_Mobile_Games.pdf) · [LOD Trader](http://www.gameaipro.com/GameAIPro/GameAIPro_Chapter14_Phenomenal_AI_Level-of-Detail_Control_with_the_LOD_Trader.pdf) · [Ambient scenes](http://www.gameaipro.com/GameAIPro3/GameAIPro3_Chapter35_Ambient_Interactions_Improving_Believability_by_Leveraging_Rule-Based_AI.pdf)

**E.** [Time list](https://docs.google.com/document/d/1S9HmPZJ3EtJxf0qo7qm3XcFqSMuFAsmVP7_yHGr5c3s/mobilebasic) · PowerPyx: [medals](https://www.powerpyx.com/gta-v-gold-medals-walkthrough-all-missions/), [Blitz Play](https://www.powerpyx.com/gta-v-blitz-play-gold-medal-walkthrough/), [Long Stretch](https://www.powerpyx.com/gta-v-the-long-stretch-gold-medal-walkthrough/), [Meltdown](https://www.powerpyx.com/gta-v-meltdown-gold-medal-walkthrough/), [Franklin and Lamar](https://www.powerpyx.com/gta-v-franklin-and-lamar-gold-medal-walkthrough/) · [Heists](https://gameinformer.com/games/grand_theft_auto_v/b/xbox360/archive/2013/05/02/the-art-of-the-heist-in-gta-v) · [Shamus Young](https://www.shamusyoung.com/twentysidedtale/?p=43611) · [Three Leaf Clover](https://gta.wiki/w/Three_Leaf_Clover) · [TheGamer](https://www.thegamer.com/gta4-three-leaf-clover-bank-heist-mission/) · [OpenCritic](https://opencritic.com/news/27545/former-rockstar-dev-reveals-that-iconic-gta-4-mission-laid-the-groundwork-for-gta-5s-three-protagonist-system) · [Payday 2 design](https://www.gamedeveloper.com/design/designing-highly-replayable-stealth-levels-for-payday-2) · [Payday analysis](https://www.gamedeveloper.com/design/a-big-score-a-payday-the-heist-analysis) · [Uncharted pacing](https://gamedeveloper.com/design/charting-through-pacing-of-uncharted-2-part-1---pacing-principles) · [World of Level Design](https://worldofleveldesign.com/categories/wold-members-tutorials/peteellis/level-design-pacing-gameplay-beats-part3.php) · [Red Dead critique](https://www.dualshockers.com/red-dead-redemption-2-least-replayable-rockstar-game/) · [GTA V critique](https://www.gamedeveloper.com/design/opinion-the-tragedy-of-i-grand-theft-auto-v-i-) · [Open missions](https://www.gamedeveloper.com/design/embracing-the-chaos-freedom-as-the-cornerstone-for-open-world-mission-design) · [Mafia review](https://www.gameinformer.com/review/mafia-definitive-edition/mafia-definitive-edition-review-loyal-to-a-fault) · Sleeping Dogs: [PC Gamer](https://www.pcgamer.com/uk/sleeping-dogs-review), [Game Informer](https://gameinformer.com/games/sleeping_dogs/b/xbox360/archive/2012/08/14/review)

**F.** [three.js 0.187.0 package](https://registry.npmjs.org/three/-/three-0.187.0.tgz) · three.js docs: [CityGenerator](https://threejs.org/docs/pages/CityGenerator.html), [SkyscraperGenerator](https://threejs.org/docs/pages/SkyscraperGenerator.html), [ClusteredLighting](https://threejs.org/docs/pages/ClusteredLighting.html), [BatchedMesh](https://threejs.org/docs/pages/BatchedMesh.html), [WebGPURenderer](https://threejs.org/manual/pages/webgpurenderer) · three.js forum: [WebGPU speed](https://discourse.threejs.org/t/webgpu-performance-issue/87939), [plants](https://discourse.threejs.org/t/three-js-plant-instancing-benchmark-240-desktop-samples-csv-json-and-a-standalone-harness/95719.md), [impostors](https://discourse.threejs.org/t/about-dynamic-imposters/27330), [integrated graphics](https://discourse.threejs.org/t/merge-or-use-instance-and-native-render-make-no-difference-with-chrome-plus-integrated-graphics-card/12257), [tone mapping](https://discourse.threejs.org/t/tone-mapping-overview/75204) · [Issue 30560](https://github.com/mrdoob/three.js/issues/30560) · Web3D Survey: [WebGPU](https://web3dsurvey.com/webgpu), [multi-draw](https://web3dsurvey.com/webgl2/extensions/WEBGL_multi_draw), [array layers](https://web3dsurvey.com/webgl2/parameters/MAX_ARRAY_TEXTURE_LAYERS) · GTA V graphics: [1](https://www.adriancourreges.com/blog/2015/11/02/gta-v-graphics-study/), [2](https://www.adriancourreges.com/blog/2015/11/02/gta-v-graphics-study-part-2/), [3](https://www.adriancourreges.com/blog/2015/11/02/gta-v-graphics-study-part-3/) · Cinevva: [5](https://app.cinevva.com/blog/2026-02-25-open-world-browser-part-05-budgeting-the-pretty), [23](https://app.cinevva.com/blog/2026-05-08-open-world-browser-part-23-avatars-and-voice), [30](https://app.cinevva.com/blog/2026-06-04-open-world-browser-part-30-collision-aware-camera) · [Slow Roads](https://web.dev/case-studies/slow-roads) · [Streets GL](https://raw.githubusercontent.com/StrandedKitty/streets-gl/dev/README.md) · [PlayCanvas](https://developer.playcanvas.com/user-manual/optimization/guidelines/) · [N8AO](https://github.com/N8python/n8ao) · [Interior mapping](https://gamedeveloper.com/programming/interior-mapping-rendering-real-rooms-without-geometry) · Wet surfaces: [3a](https://seblagarde.wordpress.com/2013/03/19/water-drop-3a-physically-based-wet-surfaces/), [3b](https://seblagarde.wordpress.com/2013/04/14/water-drop-3b-physically-based-wet-surfaces/) · [Don McCurdy](https://www.donmccurdy.com/2024/02/11/web-texture-formats/) · [WebKit bug](https://bugs.webkit.org/show_bug.cgi?id=300782) · [Unity forum](https://discussions.unity.com/t/webgl-memory-increment-issue-and-crash-on-ios/894771)
