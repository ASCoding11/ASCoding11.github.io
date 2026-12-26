# Times Square: the screens and the buildings round them

| What | From | Licence |
|---|---|---|
| Outlines and heights of the buildings | [NYC Open Data](https://opendata.cityofnewyork.us/): 3D Building Model (2014), Building Footprints | free to use |
| Checking where plazas, kerbs and roofs lie (nothing of it is in the game) | [New York State Orthoimagery](https://gis.ny.gov/orthoimagery) | public |
| Comparing materials and street furniture around Eighth Avenue and 40th to 41st Street (looked at only; no picture of it is in the game) | [Panoramax](https://panoramax.xyz/) street photos, among them those of W 40th Street in March 2024 by iragersh1 (uploaded by motocultrice) | CC BY-SA 4.0 |
| The photographs in some adverts (below) | StockSnap | CC0 |
| Lettering on the screens | Google Fonts: Anton, Oswald, Bebas Neue, Pacifico, Lobster, Playfair Display, Abril Fatface, Montserrat, Righteous, Permanent Marker (Apache 2.0), Alfa Slab One, Archivo Black, Yellowtail (Apache 2.0), Cinzel, Josefin Sans, Bungee, Limelight, UnifrakturCook, Inter | SIL Open Font Licence unless noted; only pictures of the words are in the game |
| The buildings, every other picture, every company, show and slogan | made for this game | ours |

No picture generator was used. Every brand, film and show is invented; theatres keep their historic names.

| Advert | Photograph |
|---|---|
| burger | https://stocksnap.io/photo/food-burger_WYL5KWIPUD |
| coffee | https://stocksnap.io/photo/coffee-latte_LIB0TB3A8K |
| kerb | https://stocksnap.io/photo/fashion-style_F5VNBCQSFX |
| tardy | https://stocksnap.io/photo/watch-accessory_R9ALLZAUS8 |
| goat | https://stocksnap.io/photo/animal-goat_0QJJYBAVZ1 |
| fluff | https://stocksnap.io/photo/animal-face_GZW89D8X6K |
| slurp | https://stocksnap.io/photo/ramen-noodles_KKMQPWQK6H |
| gloss | https://stocksnap.io/photo/woman-blowingkiss_BU5E9XJKGC |
| jelly | https://stocksnap.io/photo/halloween-candy_W4KSQU8PTS |
| toys | https://stocksnap.io/photo/children-toys_R8U6CVZ24Q |
| hush | https://stocksnap.io/photo/headphones-desk_KKOQ2ZWHO1 |
| band | https://stocksnap.io/photo/dark-night_NBP6GJVR0M |
| band2 | https://stocksnap.io/photo/music-guitar_BWLHIIOGVX |
| air | https://stocksnap.io/photo/airplane-window_IIAIE88XUI |
| jersey | https://stocksnap.io/photo/ferriswheel-amusementpark_0ZFL9WO3TN |
| pigeon | https://stocksnap.io/photo/bird-pigeon_6CBY6JPOFE |
| pigeon2 | https://stocksnap.io/photo/blackandwhite-people_G1ZQVQN1EC |
| express | https://stocksnap.io/photo/commuter-waiting_OHE5RTNTOX |
| express2 | https://stocksnap.io/photo/oslo-subway_RQVK47SD96 |
| express3 | https://stocksnap.io/photo/crafts-hobby_E1YEHQZOIO |
| tide | https://stocksnap.io/photo/waves-crashing_N53IDRCMRC |
| tap | https://stocksnap.io/photo/ocean-wave_TN8UVQGPYD |
| stiff | https://stocksnap.io/photo/fashion-waist_95MWBBQI3S |
| huff | https://stocksnap.io/photo/weights-fitness_3H89EH3WIJ |
| baritone | https://stocksnap.io/photo/mask-theatre_70L5UYL0FO |
| automat | https://stocksnap.io/photo/steaming-hot_0WYTHJ2XNH |
| duchess | https://stocksnap.io/photo/wedding-marriage_B5WTUK5EVS |
| rent | https://stocksnap.io/photo/love-valentine'sday_U7HD0CO2AS |
| maybe | https://stocksnap.io/photo/love-valentine'sday_HGRDXGMZ8C |
| fizzbg | https://stocksnap.io/photo/beautiful-sunset_FPWCPEUOJY |
| burst | https://stocksnap.io/photo/color-zoom_ARQATNJ9Q4 |
| burst2 | https://stocksnap.io/photo/color-glitter_TKKXWOLYJ9 |
| market | https://stocksnap.io/photo/stock-market_BI0OXVDDLY |
| bank | https://stocksnap.io/photo/piggy-bank_ZLEVSWFWZC |
| knock | https://stocksnap.io/photo/door-window_B3NYWQI0FG |
| donut | https://stocksnap.io/photo/sprinkles-donuts_BVQILZMJUQ |
| crowd | https://stocksnap.io/photo/concert-stage_F01WSFHEJY |
| gold | https://stocksnap.io/photo/teatrocolon-buenosaires_B1234F8746 |
| clouds | https://stocksnap.io/photo/sky-clouds_MH6QL5VQHI |

## Sixth and Seventh Avenue and Broadway, 42nd Street to the park (`js/city/landmarks/timessquare-avenues.js`)

- Outlines, heights and setbacks: the City's building footprints and height model, as everywhere (tools/landmarks/plans.py). Address, year, floors and use: PLUTO, the City's lot records (NYC Department of City Planning, open data).
- What a front is made of was read, as facts, in public descriptions for: 810 Seventh (glass, grey aluminium), 761 Seventh (a hotel of 1926 with a new granite foot), 180 Central Park South, 1745 Broadway (grey granite and dark glass), 1740 Broadway (a weather star on a mast), 1775 Broadway (brick wrapped in mirror glass), 1710 Broadway (pale green glass; still being built in December 2026, finished here).
- From general knowledge, not from a document read for this: 106 Central Park South's gilded crown, the hotel at 58th and Sixth whose first floors are grown over, the piers and glass of 1285, 1290, 1330, 1350 and 1100 Sixth, the three red doors of the firehouse at 48th and Eighth, the red letters on the roof at 55th and Seventh, the rice cart at 53rd and Sixth and its line. Colours, window sizes, which corner of 53rd exactly, and the wording of every sign are our own.
- All the other houses of these avenues are the city's own, from its records and the common set of fronts. The brick of 21 of them, on Sixth, Seventh, Eighth and the corners between, was put right in `tools/city/fixes/timessquare.json` after looking at the National Agriculture Imagery Program's photos (USDA, public domain, by way of Microsoft's Planetary Computer; `tools/photos/air.py`). Those show a wall's colour, not its ornament; nothing of them is in the game.

## Times Square against the laser scan of 2017

- The east and west walls of Seventh Avenue and Broadway, 43rd to 47th Street, were compared with the public airborne laser scan of 2017 (NOAA, public domain; `tools/photos/scan.py`). Put right from it: the upper steps, clock head (117 to 127 m) and globe (139 m) of the tower at 1501 Broadway; the pinwheel plan, stone corners, crown and four fins (to about 225 m) of 1515 Broadway; the line, height and overhang of the great screen of the hotel at 45th Street (8 to 33 m, up to 6 m out over the pavement); the two roof signs (to 35 and 37 m) and the square lattice mast of 1540 Broadway.
- Every hand-made building of this part was then laid over the scan, metre by metre. The roofs of 31 theatres (auditorium, stage house, bulkheads) and twelve of their front heights come from it, as do the shoulders and the four signs of 4 Times Square (196, 214 and 224 m), the curved roof sign of 1530 Broadway, the floors between the two slabs of the hotel at 45th Street, and the upper parts of 3 Times Square, 701 Seventh Avenue, 1605 and 1675 Broadway, the hotel at 43rd and Eighth and the house at 46th and Seventh.
- The scan is from 2017: what was rebuilt after it (the tower over the theatre at 47th Street) was not changed by it. What the screens show is made up.
- The church on 42nd Street west of Eighth Avenue is red brick (general knowledge, and the colour measured from the air photos); it was grey-brown before.
- December 2026, a second round with the scan (roofs and outlines as `tools/photos/compare.py` measures them): 36 small houses of Midtown's side streets, the towers of Broadway, Seventh, Fifth, Sixth and 57th Street that were missing or stood wrong, and the houses behind the theatres of 42nd Street. 51 hand-made Midtown house rows were taken out again because the City's measured house is nearer to the truth. The glass flats at 53rd and Broadway were half built when the scan was flown: their full height (226 m) is general knowledge.
- The side streets, 44th to 56th: that these theatres have a stage door with barriers before it, and that these hotels have a canopy or a tall sign, is general knowledge; on which side of the front the door is, colours and all names are our own.

## Sixth Avenue, 51st to 55th Street

Compared with 18 open street photos of April 2026 by "spork_in_the_road" on Panoramax (panoramax.xyz), CC BY-SA 4.0. They were only looked at: colours, how wide the
ribs and fins are, which wall is stone and which is glass, where the squares, pools and beds lie. No picture or part of one is in the game. The sculptures in the game
(cloaked travellers in green bronze, a blue walker with an umbrella, an egg of steel straps, a pile of turned stones) are our own designs; the works that really stand
there are other people's and are not copied. The name on the hotel is invented.
- Sixth Avenue's other corners (50 Central Park South, 60 and 100 West 57th, 65 West 54th, 1180, 1212 and 1370 Sixth): outlines from the City's tiles, year and floors from the City's lot records. The two old hotels after Wikipedia ("Hotel St. Moritz", "Warwick New York Hotel", CC BY-SA 4.0) and Daytonian in Manhattan (brown brick over a stone foot of three floors, red tiles on the towers). For the five modern ones no description of the walls was found: pale brick, white bands, dark stone and all balconies are our own judgement.

## Side streets between Broadway and Sixth Avenue, 44th to 58th Street (`js/city/landmarks/sidestreets.js`)

No open street photo of these houses was found, so nothing here was compared with a picture. Outlines and heights are the City's; what the fronts are like was read in descriptions (no text or picture copied): Wikipedia (Millennium Times Square, 125 West 55th Street, Calvary Baptist Church, Thompson Central Park), the City's list of privately owned public spaces at apops.mas.org (114 W 47th, 119 W 56th, 135 W 52nd, 1700 Broadway, 1325 Sixth, 1752 Broadway), Commercial Observer (Tower 45, 135 W 50th), Daytonian in Manhattan (Buckingham Hotel), architects' and owners' own pages (FXCollaborative, CetraRuddy, Perkins Eastman, Kamber), and search summaries of New York YIMBY, CityRealty and The City Review.

Guessed, because no description said: the walls of 119 and 145 W 57th, 119 W 56th, 133 W 44th, 116 Central Park South and 1700 Broadway; colours of 135 W 45th and 145 W 47th; heights of the steps of 125 W 57th and 106 W 56th; where in the front of 120 W 45th the open hall is, and its gate (it may have gone since 2016). Left out: the passage under 135 W 52nd.

## The Garment District and the south side of Bryant Park (`garment.js`), Hearst Tower, Carnegie Hall

Outlines, heights and lots: the City of New York's building footprints and lot records, and its 2017 laser scan. No photo: Panoramax has none here, so nothing below was compared with one.

| House | What the description says | What is a guess |
|---|---|---|
| 7 Bryant Park | Two cones cut out of the corner, steel along the floors, round steel canopy of 46 feet ([Vitro](https://projects.vitroglazings.com/7-bryant-park?lang=en), [AISC](https://www.aisc.org/globalassets/modern-steel/archives/2015/10/park.pdf)); shape of the cones and the canopy's place: the laser scan | width of the panes on the curve |
| World's Tower, 110 W 40th | White Gothic terracotta and windows on all four sides, gold bronze windows, sea creatures under the canopy ([Daytonian in Manhattan](https://daytoninmanhattan.blogspot.com/2012/09/the-1913-worlds-tower-building-no-110-w.html)) | the rhythm of the windows, the arches and the pinnacles at the top |
| 452 Fifth Avenue, the tower | Green glass to 40th Street, bronze to Fifth, no bars outside ([Wikipedia](https://en.wikipedia.org/wiki/452_Fifth_Avenue)) | green on the south and west sides; the granite staircase shape of the old shop at its foot is left out |
| 16 W 40th | Posts and beams of polished concrete with marble chips ([Wikipedia](https://en.wikipedia.org/wiki/The_Bryant)) | width of the bays |
| 1375 Broadway | Four floors of stone, upright piers, patterned brick under the windows, even steps ([Skyscraper Museum](https://old.skyscraper.org/EXHIBITIONS/URBAN_FABRIC/wall02.php); that its page means this house is our reading) | colours |
| 1400 and 1410 Broadway, 1411 and 1430 Broadway, 25 W 39th, 1 W 37th | only year, use and height | the walls and their colours |

Hearst Tower (8 m too high before) and Carnegie Hall's roofs were set to the laser scan.

## Third round, December 2026: compared with street photos spot by spot, and One Times Square after its rebuilding

Photos (looked at only; none is in the game or the repository), all on [Panoramax](https://panoramax.xyz/):

| Where | Whose, when, licence | What was put right after them |
|---|---|---|
| W 40th Street, Seventh to Ninth Avenue, 67 pictures | iragersh1 (uploaded as "motocultrice"), March 2024, CC BY-SA 4.0 | the low wing of the glass tower on Eighth: dark steel, storeys of glass behind grey screens of rods, lattice posts, a canopy; the hoop fences with hedges and the round granite bollards at its foot. The bus terminal's side was already built after them |
| Broadway and Seventh Avenue, 45th to 47th Street, 3 pictures | jg13, 2018, Etalab 2.0 | only to see the square as it was before the rebuilding |
| Sixth Avenue and 53rd Street, 10 pictures | spork_in_the_road, April 2026, CC BY-SA 4.0 | 1330 Sixth: grid of grey aluminium, bronze glass, stone piers two floors high; its small square on 53rd Street, where the blue walker now stands (he stood on the wrong side of the avenue) |
| Sixth Avenue near 48th Street, 2 pictures | thetornado76, CC BY-SA 4.0 | nothing: they show one sculpture and a wall |

One Times Square. Published: roof 110.6 m ([Skyscraper Center](https://www.skyscrapercenter.com/building/wd/15984)); mirror glass with screens built into it, the deck on the 19th floor reaching 55 feet out, the glass lift shaft outside
([ENR](https://www.enr.com/articles/64164-best-renovation-restoration-one-times-square), [DeSimone](https://www.desimone.com/pages/projects/one-times-square-redevelopment)); the deck's size to every side, its glass of 8 feet and the ribbon of light
([AIA New York](https://www.aiany.org/news/in-the-news-april-22-2026/)). The north half's 69 m: the City's laser scan of 2017. Guesses, because no open photo of it as it is now was found: that the deck lies over the north half and the screens end under it,
which wall the lifts run up (here 42nd Street), how many screens there are and where, the glass top's shape, the height of the pole. The deck's glass is shown by its posts and rails only.

The 41st Street side of the glass tower's wing was not seen in any photo: it is made like the 40th Street side.

## The walk of December 2026: Seventh Avenue and Broadway, 34th to 59th Street, a picture every 60 m both ways

Ten weak spots were built anew or put right:

- **463, 469, 491, 501 and 729 Seventh Avenue**: their walls on 35th, 36th, 37th, 38th and 48th Street were bare down to the sidewalk, because `tools/landmarks/westcakes.py` looks for streets only up to x = 150. `garment-sides.js` gives them their second street front.
- **478 Seventh Avenue**: after the photo [478 Seventh Avenue.jpg](https://commons.wikimedia.org/wiki/File:478_Seventh_Avenue.jpg) by Beyond My Ken, Wikimedia Commons, CC BY-SA 4.0 (looked at only). Its street floor isn't in the photo and is a guess; the height is the City's.
- **1407 Broadway**: bands of green brick and ribbons of windows, streamlined shopfronts, after the [Historic Districts Council](https://hdc.org/ely-jacques-kahn-skyscraper-throwing-out-its-windows). The windows of 1950 were being replaced in 2007; what the new ones look like, the shade of the green and the steel hood over the shops are guesses.
- **790 Seventh Avenue** and **230 W 55th Street**: outlines and steps are the City's, the brick's colour comes from the government's aerial photos (`tools/photos/air.py`, public domain); how the windows are grouped is a guess.
- **The Winter Garden's back on Seventh Avenue**: piers, posters and the iron balcony are guesses; no open photo was found.

## The walk at 21:00, and two houses of Automobile Row (December 2026)

All 132 pictures along Seventh Avenue and Broadway (34th to 59th, every 60 m, both ways) looked at again at 21:00. Made anew from them, `js/city/landmarks/motorrow.js`: **1760 Broadway** and **1790 Broadway**, which had shown a wall with small holes and no shops to Broadway. From the City's own landmark reports, LP-2082 (Jay Shockley, 2000) and LP-2078 (Virginia Kurshan, 2000), New York City Landmarks Preservation Commission: only the facts, no text or picture. Our guesses: the heights of the single floors, the shades, how far the piers and the oriel stand out; the carved shields, lions and gargoyles are left out.

## The side streets between Fifth and Eighth Avenue, 42nd to 59th (December 2026)

About 270 houses in four generated files (`sidehouses.js`, `siderows.js`, `sidecakes.js`, `sidetowers.js`, made by `tools/landmarks/siderows.py`): place, outline, height and setbacks from the City's 3D model, use, year and number of floors from the City's tax lots (PLUTO, NYC Open Data, public). Colour is our tile's; ornament, fire stairs and which shop is where are chance within what is usual for that kind and age, so a single house is right in its bulk but not in its face.

By hand, `js/city/landmarks/sideown.js`, 19 houses, among them **214 W 43rd** (the theatre front of 1903), **4 W 43rd** and **227 W 46th** (two clubhouses that the City's model had given church windows), **556 Fifth Avenue**, **1567 Broadway** and the 44th Street side of the old newspaper building. Outlines and steps are the City's. That 556 Fifth is white with three windows a floor was seen in the government's aerial photos (`tools/photos/air.py`). No open street photo was compared for any of them: the order of arches, piers and doors is from general knowledge and the ornament is a guess.

**The electricity yard on 41st Street** (`substation42`): built again after the State's laser scan of 2017 and the aerial photos (`tools/photos/scan.py`, `air.py`, public domain): three high blocks of bays of 15 m, gaps between them, a spine of 12 m behind and a brick house round a court. The first version was an open yard, which was wrong. Louvres, gates and posters are guesses.

## 42nd Street from Seventh to Eighth Avenue, compared with photographs (December 2026)

`js/city/landmarks/fortysecond.js`, both glass towers at the ends (`fiveTimes`, `elevenTimes`) and the hotel in two colours (`splitHotel`) were built again beside photographs on Wikimedia Commons. They were looked at only: none is in the game or the repository, no texture comes from them, and real signs were replaced by our own.

| Photographs (names on Commons) | By, licence | Used for |
|---|---|---|
| Times Sq Sep 2021 94, 99, 106, 111; Times Sq Oct 2021 04, 07, 11, 13, 68, 72; W 42 St Dec 2021 05, 17 | Epicgenius, CC BY-SA 4.0 | the theatre of 1900 and its stoop, the narrow musical house, the pylon theatre, the drum and red letters of the corner tower, the subway door |
| 42nd St 7th 8th Avs Mid td (2018-05-18) 01, 08, 09, 13; 42nd St 8th Av td (2018-05-18) 04, 06; 42nd St 8th Av td 01 | Tdorante10, CC BY-SA 4.0 | the white tower of 1914, the wax museum, the red net, the cinema |
| At New York City 2023 103, 104, 106, 108, 109 | Mike Peel (www.mikepeel.net), CC BY-SA 4.0 | the round corner at Eighth Avenue, the old playhouse |
| 5 Times Square I (8156007823), II (8156029768) | Eden, Janine and Jim, CC BY 2.0 | the corner tower's glass |
| AMC Empire 25 jeh; AMC Empire 25 NYC; Amc Empire 25 Manhattan TK | Jim.henderson, public domain; Andreas Praefcke, GFDL; Tero Koistinen, CC BY-SA 4.0 | the old playhouse |
| Madame Tussauds New York (51494328416); Madam tussads new york 2013-10-14 22-49 | ajay_suresh, CC BY 2.0; Petemali7, CC BY-SA 3.0 | the wax museum by day and night |
| Times Square Theatre NYC 3 | Found5dollar, CC BY-SA 4.0 | the front with the six columns |
| The Westin New York at Times Square (55282653197); … - panoramio; WestinTimesSquare | ajay_suresh, CC BY 4.0; Pablo Costa Tirado, CC BY-SA 3.0; Pixuk, GFDL | the hotel's colours: blue with upright strips to the west, copper with lying strips to the east |
| 42nd Street New York 201; 42nd Street, Manhattan (5562891623); 42nd Street, New York with Loews and AMC Empire 25 - panoramio; 42ndStreetNightscape; 8th Avenue looking northeast from 42nd Street | Jérôme, GFDL; InSapphoWeTrust, CC BY-SA 2.0; qwesy qwesy, CC BY 3.0; Boston, CC BY-SA 3.0; Franz Golhen, public domain | the street as a whole |

Outlines and roof heights: the City's 3D model. Heights inside a front were read off the photographs and can be half a metre out. Guesses: the shops' floors, which colour each window of the studios takes at night, where each single panel of the hotel's folded wing changes colour. The photographs are from 2004 to 2023; signs have changed since.

## The square itself, compared with photographs from the same spots (December 2026)

Looked at on Wikimedia Commons only (`tools/photos/commons.py`); no picture or part of one is in the game. Mended after them: the paving of 2016 (`timessquare-paving.js`: charcoal slabs, steel discs, white strips,
paler speckled slabs in Duffy Square), the two statues' plinths and beds, 1501 Broadway from the walk to the globe (`timessquare-paramount.js`), the boards and the glass drum of the hotel at 45th Street,
the colours and bands of 4 Times Square, 1500, 1540 and 1560 Broadway, the bent board over the shoemaker's.
Our guesses: which slab lies where, where the gratings are, the pale panes of 1540 Broadway, the backs of the buildings. The statues are stand-ins of our own, not copies.

- 1501 Broadway (55284019580).jpg (Ajay Suresh, CC BY 4.0)
- 2024 in Times Square 20240523.jpg (颐园居, CC BY-SA 4.0)
- 2025-10-19 02.41.42 Choi Kwang-mo Nongshim Shin Ramyun Light Ups New York Times Square with KPop Demon Hunters.jpg (Choikwangmo25, CC0)
- At New York City 2024 098.jpg (Photograph by Mike Peel (www.mikepeel.net)., CC BY-SA 4.0)
- Bertelsmann Building Times Square 001.jpg (Kidfly182, CC BY-SA 4.0)
- Broadway (9073682978).jpg (Matias Garabedian from Montreal, Canada, CC BY-SA 2.0)
- Clock on the Paramount Building (4672393664).jpg (Tony Hisgett from Birmingham, UK, CC BY 2.0)
- Conde Nast building (8831669074).jpg (Filip Maljković from Pancevo, Serbia, CC BY-SA 2.0)
- Condé Nast Building Times Square.jpg (Kidfly182, CC BY-SA 4.0)
- Father Duffy by Charles Keck (May 2023).JPG (author as named on the file page, CC0)
- George M. Cohan by Georg Lober - DSC06435.JPG (Daderot, Public domain)
- George M Cohan statue and Duffy Square.jpg (Beyond My Ken, GFDL)
- Good Riddance Day 2024 14.jpg (SWinxy, CC BY 4.0)
- Good Riddance Day 2024 15.jpg (SWinxy, CC BY 4.0)
- Maersk Drilling stock exchange.jpg (MaerskDrilling1972, CC BY-SA 4.0)
- NYC 43 1 (6629462385).jpg (Javier Losa, CC BY 2.0)
- New York Marriott Marquis (54077363060).jpg (ajay_suresh, CC BY 2.0)
- New York, New York (2327070063).jpg (Jazz Guy from New Jersey, United States, CC BY 2.0)
- Nova iorque (16082733527).jpg (Gabriel Fernandes from São Paulo, Brasil, CC BY-SA 2.0)
- Summer Solstice Mind Over Madness Yoga in Times Square.jpg (MsGeverett, CC BY-SA 4.0)
- Times Square - New York, NY, USA - August 2015 02.jpg (Giorgio Galeotti, CC BY 4.0)
- Times Square Marriott by Matthew Bisanz.JPG (MBisanz talk, GFDL)
- Times Sq Apr 2017 05.jpg (Epicgenius, CC BY-SA 4.0)
- Times Sq Apr 2017 08.jpg (Epicgenius, CC BY-SA 4.0)
- Times Sq Nov 2021 106.jpg (Epicgenius, CC BY-SA 4.0)
- 2024-06-17 10 13 52 View north from near the intersection of Broadway and 43rd Street in Times Square, Manhattan, New York City, New York.jpg (Famartin, CC BY-SA 4.0)
- 2024-06-17 10 15 14 View south-southwest from near the intersection of 7th Avenue, Broadway and 44th Street in Times Square, Manhattan, New York City, New York.jpg (Famartin, CC BY-SA 4.0)
- 2024-06-17 10 18 23 View north-northeast from near the intersection of 7th Avenue, Broadway and 45th Street in Times Square, Manhattan, New York City, New York.jpg (Famartin, CC BY-SA 4.0)

## Seventh Avenue and Broadway, 47th to 53rd Street, and Eighth Avenue, 42nd to 45th, compared with photographs (December 2026)

Looked at on Wikimedia Commons, beside our own pictures from the same corners: the shape and place of the screens, the colour of the walls, the windows, the shop floors. Nothing was copied from them, no picture is in the game, and every name on a sign is ours. Changed after them: 1515, 1585, 1601, 1619 and 1633 Broadway, 3 Times Square, the recruiting station, the ticket booth, 701, 745 and 811 Seventh Avenue, the theatre at 1634 Broadway, 700 Eighth Avenue, the hotel at 43rd Street and its folded wing, 11 Times Square.

- 1585 Broadway - Morgan Stanley Building (55283615766).jpg (Ajay Suresh, CC BY 4.0)
- Morgan Stanley Building NY.jpg (Icc1977, CC BY-SA 4.0)
- MorganStanley HQ TimesSquare May 2019.jpg (Icc1977, CC BY-SA 4.0)
- 745 Seventh Avenue (55284019830).jpg (Ajay Suresh, CC BY 4.0)
- Barclays - NYC Headquarters (48105882878).jpg (Ajay Suresh from New York, NY, USA, CC BY 2.0)
- 1601Broadway.jpg (Jimormond, CC BY-SA 4.0)
- Crowne Plaza Times Square Exterior.jpg (Crowne Plaza Times Square, CC BY-SA 3.0)
- Crowne Plaza Times Square Manhattan (54077363125) (cropped).jpg (ajay_suresh, CC BY 2.0)
- Crowne Plaza Hotel Times Square 20100618.JPG (Estormiz, Public domain)
- View of Times Square (May 2023).JPG (see its page, CC0)
- Back To the Future- The Musical at the Winter Garden Theatre, August 2023, night.jpg (Joshcoin, CC BY-SA 4.0)
- Mamma Mia! - The Smash Hit Musical Based On The Songs Of ABBA (4763412369).jpg (Yusuke Kawasaki from Tokyo, Japan, CC BY 2.0)
- Much Ado About Nothing Winter Garden Marquis.jpg (Engrigg22, CC BY 4.0)
- Paramount Plaza - 1633 Broadway (55282696692).jpg (Ajay Suresh, CC BY 4.0)
- Paramount Plaza Nov 2021 01.jpg (Epicgenius, CC BY-SA 4.0)
- Paramount Plaza Nov 2021 10.jpg (Epicgenius, CC BY-SA 4.0)
- 7th Av north from 51 St quiet 2020-05 jeh.jpg (Jim.henderson, CC BY-SA 4.0)
- Sheraton New York Times Square Hotel (51494330596).jpg (ajay_suresh, CC BY 2.0)
- Sheraton New York Times Square Hotel - 2026 (55283846704).jpg (Ajay Suresh, CC BY 4.0)
- Sheraton New York Times Square Hotel alternate exterior view.jpg (Nielsoncaetanosalmeron, CC BY 4.0)
- Brill Building Dec 2021 01.jpg (Epicgenius, CC BY-SA 4.0)
- Brill Building Dec 2021 12.jpg (Epicgenius, CC BY-SA 4.0)
- Brill Building Dec 2021 17.jpg (Epicgenius, CC BY-SA 4.0)
- Brill Building Dec 2021 07.jpg (Epicgenius, CC BY-SA 4.0)
- Milford Plaza Hotel.jpg (Fletcher6, CC BY-SA 3.0)
- Row NYC Hotel (55283801674).jpg (Ajay Suresh, CC BY 4.0)
- W 44 St Jun 2025 07.jpg (Epicgenius, CC BY-SA 4.0)
- The Westin New York at Times Square - panoramio.jpg (Pablo Costa Tirado (…, CC BY-SA 3.0)
- Westin New York.jpg (Beyond My Ken, GFDL)
- 42nd St 8th Av td (2018-05-18) 02 - 11 Times Square.jpg (Tdorante10, CC BY-SA 4.0)
- 11 Times Square (51985985604).jpg (Eden, Janine and Jim from New York City, CC BY 2.0)
- One Astor Plaza (55283615616).jpg (Ajay Suresh, CC BY 4.0)
- Times Sq Feb 2022 20.jpg (Epicgenius, CC BY-SA 4.0)
- Times Sq Nov 2021 116.jpg (Epicgenius, CC BY-SA 4.0)
- 3 Times Square (55283615431).jpg (Ajay Suresh, CC BY 4.0)
- Times Sq Sep 2021 146.jpg (Epicgenius, CC BY-SA 4.0)
- Chase Bank Times Square (August 2025).jpg (Busition, CC BY 4.0)
- TKTS 47 st jeh.JPG (Jim.henderson, Public domain)
- NASA Mars Perseverance Live at One Times Square (NHQ202102180103).jpg (NASA Headquarters / NASA/Emma Howells, Public domain)
- Time Square - TKTS Stand (48193461362).jpg (Ajay Suresh from New York, NY, USA, CC BY 2.0)
- New York City am 20.4.2014 8.jpg (Christian Alexander Tietgen, CC BY 4.0)
- From Murray Hill to Sutton Place - panoramio (12).jpg (Patrick Nouhailler's…, CC BY-SA 3.0)
- 2024-06-17 10 13 20 View north-northeast from the intersection of 7th Avenue and 43rd Street in Times Square, Manhattan, New York City, New York.jpg (Famartin, CC BY-SA 4.0)

## Eighth Avenue, 43rd to 50th Street, and 42nd Street once more, compared with photographs (December 2026)

Only looked at, nothing of them is in the game. `js/city/landmarks/eighthavenue.js` is made after them: the office tower from 49th to 50th (its outline floor by floor and its heights are the City's), the bar on the
corner of 44th, the former bank on the corner of 43rd, the firehouse of 48th, three little houses north of 45th. On 42nd Street the Empire's front of pale stone, the wax museum's silver hand and disc, and the concrete
blocks along the kerbs. Guessed: what lies behind the tower's tall doorways, its sides to the plaza, the exact height of single floors; the names, shops and numbers on the signs are ours. All from Wikimedia Commons:

- 4.28.11WorldwidePlazaByLuigiNovi.jpg (Nightscream, CC BY 3.0)
- 50th St IND 8th Av 22 - One Worldwide Plaza.jpg (Tdorante10, CC BY-SA 4.0)
- 50th St IND 8th Av 23 - One Worldwide Plaza.jpg (Tdorante10, CC BY-SA 4.0)
- 50th St IND 8th Av 24 - One Worldwide Plaza.jpg (Tdorante10, CC BY-SA 4.0)
- 8th Ave. between 45th and 46th street 02.jpg (Kritzolina, CC BY-SA 4.0)
- 8th Ave. between 45th and 46th street 03.jpg (Kritzolina, CC BY-SA 4.0)
- A great day in Manhattan, NYC. (2954334939).jpg (Jazz Guy from New Jersey, United States, CC BY 2.0)
- Engine 54 firehouse 20261003.jpg (VynedJ, CC BY 4.0)
- Engine 54, Ladder 4, Battalion 9 - firehouse - 16C243.jpg (RHaworth (talk · contribs), GFDL)
- NYC - One Worldwide Plaza - panoramio.jpg (giggel, CC BY 3.0)
- OneWorldwidePlaza.JPG (Jonathan71, CC BY-SA 2.5)
- OneWorldwidePlaza (cropped).JPG (Jonathan71, CC BY-SA 2.5)
- OneWorldwidePlaza (cropped 2).JPG (Jonathan71, CC BY-SA 2.5)
- One Worldwide Plaza.jpg (Kidfly182, CC BY-SA 4.0)
- One Worldwide Plaza (55283758213).jpg (Ajay Suresh, CC BY 4.0)
- One Worldwide Plaza (6330275625).jpg (Alec Perkins from Hoboken, USA, CC BY 2.0)
- Second Stage Theatre.jpg (Beyond My Ken, GFDL)
- Second Stage Theatre NYC exterior 2.jpg (Second Stage Theatre at English Wikipedia., CC BY-SA 3.0)
- Smith's Bar (5402746686).jpg (momentcaptured1 from NYC, USA, CC BY 2.0)
- South side of Worldwide Plaza bldgs 2008 jeh.jpg (Jim.henderson, Public domain)
- WorldWidePlazafrom6thAve.JPG (David Shankbone at en.wikipedia, CC BY-SA 2.5)
- Worldwide-plaza-facingeast-small.jpg (see its page, CC BY-SA 2.5)
- Worldwide-plaza-fountain-small.jpg (Dmadeo, CC BY-SA 2.5)
- Worldwide Plaza.jpg (Arturoramos, CC BY-SA 3.0)
- Worldwide Plaza (8612371865).jpg (Eden, Janine and Jim from New York City, CC BY 2.0)
- Worldwide Plaza Building (4707111732).jpg (Tony Hisgett from Birmingham, UK, CC BY 2.0)
- Worldwide Plaza Sep 2021 series, 41 pictures (Epicgenius, CC BY-SA 4.0)
- AMC Times Square (51495036834).jpg (ajay_suresh, CC BY 2.0)
- Madame Tussauds New York (51494328416).jpg (ajay_suresh, CC BY 2.0)
- New Victory Theater (48296064687).jpg (Ajay Suresh from New York, NY, USA, CC BY 2.0)
- Nomura Holdings - NYC (55283758308).jpg (ajay_suresh, CC BY 4.0)
- W 42 St Dec 2021 05.jpg, 17.jpg (Epicgenius, CC BY-SA 4.0)

## The theatre streets, 44th to 52nd, compared with photographs (December 2026)

Every playhouse of 44th to 49th and 52nd Street that stands by itself now has a front of its own (`js/city/landmarks/playhouses.js`): wall colour, bays, arches, balconies, cornices, canopy and hanging sign,
drawn by eye next to these pictures. Names, shows and posters are invented. Heights come from the City's data, everything finer is judged by eye, so a ledge may sit a metre off. The hanging signs are built of raised letters
and are plainer than the real ones. Still general: the old playhouse of 51st Street, the houses inside newer towers, the row west of Ninth Avenue and the annex on 48th. The cleared block on Eighth Avenue, 45th to 46th, has a
builders' fence, huts, a digger and earth; what lies behind the fence is made up. Nothing was copied out of a picture.

- 45th St theatres NYC.JPG (Andreas Praefcke, GFDL)
- AA 1913 pl 961.jpg (Unnamed author, Public domain)
- About 150 in line for the 20 lotto tickets for The Book of Mormon Musical..jpg (Andrew Hyde, CC BY 2.0)
- Al Hirschfeld Theatre - Moulin Rouge (48296061427).jpg (Ajay Suresh from New York, NY, USA, CC BY 2.0)
- Ambassador Theatre - Chicago (48296059772).jpg (Ajay Suresh from New York, NY, USA, CC BY 2.0)
- August Wilson (Virginia) Theatre NYC 2003.jpg (Photo: Andreas Praefcke, GFDL)
- August Wilson Theatre (52302250226).jpg (ajay_suresh, CC BY 2.0)
- A great day in Manhattan, NYC. (2954276065).jpg (Jazz Guy from New Jersey, United States, CC BY 2.0)
- A great day in Manhattan, NYC. (2955177576).jpg (Jazz Guy from New Jersey, United States, CC BY 2.0)
- Barrymore Theatre (52302264853).jpg (ajay_suresh, CC BY 2.0)
- Booth Theatre (48295953591).jpg (Ajay Suresh from New York, NY, USA, CC BY 2.0)
- Broadhurst Theater - Frankie and Johnny in the Clair de Lune (48193410426).jpg (Ajay Suresh from New York, NY, USA, CC BY 2.0)
- Come From Away on Broadway, January 22, 2017 (35119537240).jpg (Steam Pipe Trunk Distribution Venue from Harrisburg, PA, Uni, CC BY 2.0)
- Hayes Theater (51495253685).jpg (ajay_suresh, CC BY 2.0)
- Hudson Theatre (52302264678).jpg (ajay_suresh, CC BY 2.0)
- Imperial Theater - ain't too proud (48193459947).jpg (Ajay Suresh from New York, NY, USA, CC BY 2.0)
- James Earl Jones Theater - 2025 (54816369318).jpg (ajay_suresh, CC BY 4.0)
- John Golden Theatre - Operation Mincemeat (55282653092).jpg (Ajay Suresh, CC BY 4.0)
- Lunt-Fontanne Theatre - Dave Chappelle (48296060697).jpg (Ajay Suresh from New York, NY, USA, CC BY 2.0)
- Lunt Fontanne Theatre, New York City, NY.jpg (Elisa.rolle, CC BY-SA 4.0)
- Lyceum Theatre (Broadway) 1 2023-05-17.jpeg (FASTILY, CC BY-SA 4.0)
- Majestic Theatre (Broadway).jpg (Yair-haklai, CC BY-SA 4.0)
- Majestic Theatre - NYC (52302522949).jpg (ajay_suresh, CC BY 2.0)
- Music Box Theater - Front (48193460267).jpg (Ajay Suresh from New York, NY, USA, CC BY 2.0)
- Neil Simon Theatre (48269598196).jpg (Ajay Suresh from New York, NY, USA, CC BY 2.0)
- Rodgers Theater - Hamilton (48193460677).jpg (Ajay Suresh from New York, NY, USA, CC BY 2.0)
- Samuel J. Friedman Theatre - The Balusters (55283572741).jpg (Ajay Suresh, CC BY 4.0)
- St James Theatre - Frozen (48296062327).jpg (Ajay Suresh from New York, NY, USA, CC BY 2.0)
- W 48 St Nov 2021 47.jpg (Epicgenius, CC BY-SA 4.0)
- W 48 St Nov 2021 52.jpg (Epicgenius, CC BY-SA 4.0)

The steel bollards at both ends of every plaza, the Patrol's steel barriers and the flower bed round the songwriter's statue: from the pictures of the square listed above. The rows follow the City's kerb lines; how far
apart the posts stand, and where the barriers happen to be left, is our guess.

750 Seventh Avenue (the boards over the shops, the number over the door, bright metal slopes on every setback; which setbacks is the City's data, how steep is judged by eye), 165 West 46th, 33 West 46th and the old
playhouse front on 43rd Street (its name here is invented), compared with:

- 1 Bryant Park Sep 2021 50.jpg (Epicgenius, CC BY-SA 4.0)
- 33 West 46th Street (4688640248).jpg (Tony Hisgett from Birmingham, UK, CC BY 2.0)
- 7 Av Feb 2022 04.jpg (Epicgenius, CC BY-SA 4.0)
- 7 Av Feb 2022 18.jpg (Epicgenius, CC BY-SA 4.0)
- 7 Av Feb 2022 22.jpg (Epicgenius, CC BY-SA 4.0)
- Actors Equity Building 165 W46 in 2021 jeh.jpg (Jim.henderson, CC BY 4.0)

1285 Sixth Avenue (pale net, black bands, the dark row three fifths up, pillars and lobby; heights are the City's, floors counted by eye), compared with:

- 1285 Avenue of the Americas.jpg (Kidfly182, CC BY-SA 4.0)
- 1285 Avenue of the Americas 001.jpg (Kidfly182, CC BY-SA 4.0)
- 52nd St 6th Av td 11 - 1285 Avenue of the Americas.jpg (Tdorante10, CC BY-SA 4.0)

The street floors of 162 West 56th and 501 West 49th were not compared with a photograph.

The playhouse on 51st Street (rebuilt: tower, pillars, panel, copper hood) and the new wing beside the one on 48th, compared with:

- James Earl Jones Theater - 2025 (54816369318).jpg (ajay_suresh, CC BY 4.0)
- Times Square Church (51494549693).jpg (ajay_suresh, CC BY 2.0)
- Times Square Church Mar 2022 05.jpg (Epicgenius, CC BY-SA 4.0)
- Times Square Church Mar 2022 06.jpg (Epicgenius, CC BY-SA 4.0)

The theatre upstairs on 51st Street, the great one on Broadway at 53rd and the playhouse on 42nd west of Ninth, compared with:

- Broadway Theatre Nov 2021 01.jpg (Epicgenius, CC BY-SA 4.0)
- Broadway Theatre Nov 2021 03.jpg (Epicgenius, CC BY-SA 4.0)
- Broadway Theatre Nov 2021 07.jpg (Epicgenius, CC BY-SA 4.0)
- Broadway Theatre Nov 2021 11.jpg (Epicgenius, CC BY-SA 4.0)
- Gershwin Theatre - Wicked (54077363135).jpg (ajay_suresh, CC BY 2.0)
- Gershwin Theatre NYC.jpg (Photo: Andreas Praefcke, GFDL)
- Gershwin Theatre, September 2024 01.jpg (DaHuzyBru, CC BY-SA 4.0)
- King Kong at the Broadway Theater (48047447453).jpg (Ajay Suresh from New York, NY, USA, CC BY 2.0)
- Playwrights-horizons.jpg (Americasroof, CC BY-SA 3.0)
- Playwrights Horizons (55283801874).jpg (Ajay Suresh, CC BY 4.0)

The old front on 43rd Street and the dance hall on 54th, compared with:

- 54-ny.jpg (Americasroof (talk), CC BY-SA 3.0)
- Ny-lyric-theatre.jpg (Americasroof at en.wikipedia, CC BY-SA 3.0)
- Studio 54 (48269674087).jpg (Ajay Suresh from New York, NY, USA, CC BY 2.0)
- W 43 St Dec 2021 01.jpg (Epicgenius, CC BY-SA 4.0)
- W 43 St Dec 2021 05.jpg (Epicgenius, CC BY-SA 4.0)
- W 43 St Dec 2021 10.jpg (Epicgenius, CC BY-SA 4.0)
