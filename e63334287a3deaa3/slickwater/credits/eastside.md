# The East Side, 14th to 42nd Street (js/city/landmarks/eastside*.js)

- **Outlines, heights, floors, years, addresses:** the City of New York's records (NYC Open Data: MapPLUTO, Building Footprints, the 3D building model already used by the map). Made into `eastsidedata.js` by `tools/landmarks/eastside/build.py`.
- **Shops:** what `shops.bin` has on each front, under the game's own names.
- **Looks:** no pictures were copied or traced. There is hardly any openly licensed street photo of this quarter, so skins, window rhythms, balconies and colours are from memory of the
  buildings and from their age, use and size. No company's name or logo is used; only public buildings, churches and historic houses keep theirs.

## Compared with aerial photos (National Agriculture Imagery Program, U.S. Department of Agriculture, public domain; flights of 2019, 2022 and 2023, looked at with `tools/photos/air.py`)

- Every house in the table was looked for from every flight; where a taller neighbour stands in the way was worked out from the heights, and those points were left out. 300 of 476 show enough of a wall to measure
  a colour. Each measured colour that differed was then judged by eye: about 150 houses got another brick, among them many this file used to call sure (330 E 39, 604 and 747 Second, 34 E 47, 368 Third, East Midtown Plaza).
- A second, independent reading (`tools/looks/seen.txt`, eight flights) covers 320 of them: 225 agreed, 95 didn't. Those were looked at once more, now with the 2024 flight; 45 were corrected and the rest kept, where the
  picture is clear or the two readings contradict each other (597 First, 463 First, 240 E 38, 42 E 214 and others). A dozen more that only the 2024 flight shows were corrected too. About 60 show in no flight: still guesses.
- The photos have about 0.6 pixels a metre here: good for colour and big stripes, not for counting windows. The rhythm of the windows stays judged.

## Measured in the laser scan of 2017 (NOAA data set 9306, "2017 NYC Topobathy Lidar", public domain; read with `tools/photos/scan.py`)

- **Shapes** (`eastsidedata.js`): base, setbacks, wings and penthouses of 478 houses follow the bodies the scan measured, in at most seven steps each. Compared with those bodies, about a twentieth of the roof area is still more
  than 3 m off (it was over a quarter). Ten towers keep the City's outline because the scan's body took their balconies for wall. What was built after 2017 has the City's shape. Two houses drawn twice (230 East 18th, 167 Third) are left to
  `chelsearest.js`.
- **Water tanks** (`eastsidebays.js`): on 50 houses where the scan found a tank (`tools/photos/shape/blocks.npz`: place, top, radius). On 32 more the scan shows something of a tank's size and height on the roof; that it is a tank is a
  guess. 43 I had put up from memory are gone: nothing like it stands there in the scan.
- **Balconies** (`eastsidebays.js`, worked out by `tools/landmarks/eastside/balconies.py`): 240 houses from 1946 to 2015 were looked at. Of the 105 houses I had given balconies from memory only a handful had them on the sides
  I had put them; on 76 the scan shows none, and they are gone. 39 houses now have them where the scan has them (side, place, width, depth, height). A few by hand from the plan of the points: 157 E 32, 134 E 22, 34 E 47,
  319 E 24, 105 Lexington, 290 Third, 151 E 31. The finder misses about one in four, so some houses still lack a few. Low houses of the fifties and sixties: what stands out there is taken for a fire escape (judged by its depth).
  The kind of rail (glass, bars) is still a guess, and so is every balcony on what was built after 2017. Balconies set back INTO the wall don't show in this reading.
- **Stuyvesant Town and Peter Cooper Village** (`STUY` in `chelsea-east.js`, written by `tools/landmarks/eastside/stuy.py`): roofs, lower wings and lift houses from the tiles.
- **Bellevue** (same file): heights of the 1973 tower (95 m, was 103), the brick pavilions and the low yard buildings from the tiles; the plan of the pavilions is still simplified to rectangles.
- **470 Park Avenue South** (`eastside-own.js`): two lofts, outlines and heights from the tiles; the white wall and the bronze clock after one street photograph on Panoramax (jmapb, March 2026, CC BY-SA 4.0), looked at only. The clock's
  figures and relief are our own. That the white foot goes round both houses, the number of floors and the colour of the brick above are guesses.
- **Con Edison's tower** (`chelsea-union.js`), **Baruch's vertical campus** (`chelsea-more.js`), **the two copper towers and St. George's** (`chelsea-east.js`), **145 East 39th** (`mideast-reg.js`): plan and heights corrected to the scan or the tiles
  made from it; their looks are by whoever made them. New on Con Edison: the colonnade 14 m high at the corner (its height and plan are measured, the columns are from memory) and the storey set back on the wings.
  Checked and left as they were, a few metres off: the Tudor City towers (3 m too high) and Washington Irving's school (3 m too low).
- **Storeys of the bigger houses:** 444 were tried, about a quarter gave a clear reading; 46 houses got another storey height, street floor or number of window rows from it (some postwar houses had up to three rows too few).
  Everywhere else the storeys are still worked out from the City's number of floors and the height of the roof.
- **Storeys of the low houses** (`tools/city/fixes/eastside.json`): 347 ordinary houses on the avenues and side streets get the height of their ground floor and storeys as measured. The number of storeys follows the City's
  record, but for eight houses where every floor in the scan says otherwise. Brownstones and row houses on the side streets were left alone: their stoops are made for the old height.

## The second list, 14th to 34th Street, Fifth Avenue to the river (December 2026)

What was still ordinary there: 244 bigger buildings (`eastsidelofts.js`, outlines in `eastsidedata2.js`) and about 780 low houses (`eastsiderows.js`).

- **From records:** outline, setbacks and height (the City's building model), address, class, year and number of floors (MapPLUTO), shops on each front (`shops.bin`).
- **Measured in the laser scan of 2017:** the height of the street floor and the storeys of the low houses where the reading was clear (about 950 of 1,375 fronts tried, high and low); on 131 fronts a stoop with its place and height; fire stairs on
  about 600; how far cornices stand out; water tanks on 60 of the bigger buildings. The finder takes some other things in front of a wall for stoops or fire stairs, and misses some. It was checked against a handful of houses only.
- **Drawn after what is known of the house:** 80 of the 244 have a line written by hand, from memory of the building or its type; no picture was used. The rest follow from year, class and wall material by rule: how windows are grouped, whether the
  top is Beaux-Arts, round-arched or Gothic, and what the street floor is made of is a GUESS there. The colours are the map's own.
- **Low houses:** cornice, lintels and style follow from year and class, the same for neighbours that look built together: a judgement, not a record. The names on their shops, the spice shops of Curry Hill among them, are invented.
- **By hand, from memory:** the folded glass corner at 23rd and Lexington (`ew23e122`; the real folds are finer and lie differently) and the arches behind the glass at 15 Union Square West (`ewUnionsquarewest15`; their number is a guess).
- The landmark report on Madison Square North (LP-2094) was read; none of the houses still missing here stands in it.
- About 38 schools, churches and other public buildings among the low ones were left out and are still ordinary.

## Gaps in the City's outlines (`tools/landmarks/chelsea-holes.py`, December 2026)

- The scan of 2017 shows 95 patches between 14th and 42nd Street, Fifth Avenue and the river, where the game has no house. Most are ramps of the F.D.R. Drive, sheds and sidewalk bridges. The bigger ones were looked at in the aerial photos up to 2024 and in the City's tax lots of 2026.
- **Cleared lots:** 329 E 22, 205-213 E 38 with 579 Third, 335 Fifth and 120-124 Lexington had houses in the scan. The tax lots now call them vacant (120 Lexington: a new house, to be finished 2027 or 2028). A green construction fence stands there; that it is a fence, and green, is a guess.
- **38 Gramercy Park East** (`esGramercy38`): topped out in 2026, 12 floors on the park and about 20 on Third Avenue, limestone and warm gray brick, from search summaries of 6sqft.com, traded.co and credaily.com. Where the two parts meet and the heights in metres are reckoned.
- **585 Third** (`esThird585`): outline and height from the scan; the face is a guess.
- 45 E 33, 160 Madison and 10 E 15 had feet too high or a front too far back in the City's model; corrected to the scan.

## Towers corrected in December 2026

- **501 and 511 Third** follow the aerial photo of 2024 (NAIP, USDA, public domain): the white walls, the strips of windows, the terrace at about 25 m and the east wing's steps, and at 511 the three steps of the tower's downtown side, its white piers and the wide bays of its low part; the balconies in its second bay are judged. The hanging glass rooms of 501 on Third Avenue show in the photo and eastlight.com describes them; how high each starts and ends is estimated. The avenue fronts can't be seen in any flight and are judged.
- **34 E 35:** 191 feet, fieldcondition.com. **201 E 23** (brick, loggias: fieldcondition.com, profilenewyork.com), **350 E 18** (pale brick, bronze, curved glass corner, balconies above: nyrej.com, commercialobserver.com), **38 Gramercy Park East** (two parts, stepped toward the park: 6sqft.com): which floors and where is judged. No description was found of 538 Third.
- **Tudor City, Washington Irving school, 332 E 20, 242 E 25, 152 E 34, 299 Madison:** heights and steps from the laser scan of 2017.
- **512 low houses** in `mideast-rows.js` and `eastsiderows.js` got their measured back wings and steps from `tools/landmarks/eastside/shapes.py`.

## Hospitals and the cinema (`eastsidedoors.js`)

The names of Bellevue and the veterans' hospital are the real ones; the private hospital and the cinema on Kips Bay Plaza have names of ours. The canopies, the lettering, the ambulances and exactly where each door is are judged, not taken from photos: none with an open licence was found.

## How sure the looks are

(This is about character; for colour and balconies the two measurements above come first.)

- **From memory of the real one (material and character meant to be right, details simplified):** 655 and 630 Third, 214 E 42, 222 E 41, 235 and 250 E 40, 300 E 40, 330 E 39, 260/261/270/285 Madison,
  560 Third, 45, 64 and 77 Park, 630 First, 415 E 37, 155 E 34, 200 Madison, 10 Park, 604 Second, 400 E 35, 151 E 31, 200 E 32, the N.Y.U. hospital blocks, 516 and 520 First, 430 E 29,
  Kips Bay Court, the Phipps houses, East Midtown Plaza, the V.A. hospital, 141 E 25, 149 E 23, 340 and 300 E 23, 381 Second, 205 E 20, 305 Second, Beth Israel, 38 Irving Place, 17 Lexington.
- **A fair guess from age, use and height (white, red or beige brick for the houses of 1950 to 1975, brown for the seventies, stone and brick for the twenties):** all the others in `eastsidetowers.js`.
- **Newest houses:** nothing describing the outside was found for 729 Second, 397 Third, 23 E 39 and the one on Second at 34th: a plain modern front stands there.
- **Newest houses after published descriptions, no picture used** (`eastsideshapes.js`, `eastsidetowers.js`): 150 E 23 (pale stone and glass, the upper floors lean back in facets; from which floor and how is a guess), 234 E 23 (red brick, grid of metal
  casements), 250 E 25 (brick and bronze, round corner, banded; the red of the brick and the radius are guesses), 350 E 18 (pale long brick, bronze windows, round corner, top set back; the City measured it half built, so 41 m for 13 floors is reckoned; its arched
  windows and bronze lattice are NOT made), 210 E 39 (terracotta and cement panels, all glass above the 14th floor; the colour is a guess), 16 E 39 (glass and white metal panels), 201 E 23 (hand-laid red brick, cast stone, arches, uneven setbacks: at which floors is
  a guess, its loggias are not made), 200 E 20 (its round glass corner is made now, the radius a guess), 250 E 21 (a slate mansard over the top two floors, dormers guessed). From search summaries of fieldcondition.com, 6sqft.com, naftaligroup.com, profilenewyork.com,
  theroeblingteam.com, nyrej.com, commercialobserver.com and newempire.com; three of the pages were read, the others only in the search's summary.
- **From published descriptions, no picture used:** 200 E 20 (bronze-coloured front), 200 E 21 (grey masonry grid, steps back above the 14th and 17th floor; how far is a guess),
  591 Third (tan brick, big casement windows; it was dark metal here before, which was wrong), 538 Third (grey glazed brick, stacked balconies: where they hang is a guess), 250 E 21 (limestone), 766 Second (light stone, recessed windows), 511 Third (glass, white panels, upright fins; the rest from the aerial, see 501 and 511 Third), 165 Lexington (pale
  cast masonry), 181 E 28 (pale limestone, narrow balconies: where they hang is a guess), 34-38 E 35 (bronze-coloured metal; the City measured it half built, so its height is the published 191 feet; it is clad in porcelain panels with rounded aluminium edges, says the maker's press release; its steps back above the twelfth floor are a guess),
  501 Third (all glass; its overhanging parts are not made), 368 Third (glass, pale metal grid, bronze accents). From search summaries of cityrealty.com, newyorkyimby.com, bkskarch.com, fieldcondition.com, profilenewyork.com and bldup.com; the pages themselves were not opened.
- **The 150 middling houses and the ten small ones at the end of the table:** a fair guess, one and all, except the inn at 56 Irving Place (two plain fronts of 1834, steps, no sign) and 167 Third (the City's
  landmarks report gives 1890-91, late Romanesque, brick; the front here is simpler than that).
- **Made by hand in `eastside-own.js`, from memory:** the ventilation building's louvres, the ferry landing, the heliport (its two pads stand where the river deck is on the
  City's map; the little house is a guess), Church of Our Saviour, the post office on 23rd, the 13th Precinct and old Police Academy, the old Lying-In Hospital's temple on the roof, the sawtooth balconies at 200 E 32.
- **Small churches, libraries and firehouses:** place, size and name are real, the faces are one simple design each (gable, window, door), NOT portraits. Whoever finds an openly licensed picture should start here.
- **The garage on the pier at 23rd, and 417 E 37:** outline and number of decks from the City; the open decks, orange ramps and lettering are ours, from memory of the place and simplified.
- **The low rows and ordinary fronts, 14th to 42nd (`eastsiderows2.js`, `eastsidedata3.js`):** outline, height, floors and year from the City; the fronts are fair guesses by year and type, not portraits.
  No open street photo was found on Fifth between 34th and 42nd: colours there (445 and 487 Fifth) are judged from the aerial photos or from memory.
  461 Fifth is from published descriptions (pale precast, green mansard).
- **The library at 40th and Fifth:** green sloping roof and terrace from published descriptions; the arrangement of the windows, doors and lettering is judged.
- **The hospital tower at 34th (in `chelsea-street.js`):** heights and setbacks from the scan and the aerial photo of 2024; its height and floors are published; the pattern of the glass is judged.
- **First Avenue, 26th to 33rd (`eastsidehospital.js`):** the tunnel's brick air shaft from the scan, its colour judged; Bellevue's gate, fence and lettering are judged; the glass louvres on the science building are from published descriptions.
- **The three glass pyramids on 42nd Street:** 17, 21 and 22 m, grey glass on steel, between two low granite blocks, from published descriptions (Wikipedia's article on the Chrysler Building and others, read in a search's summary);
  where they stand is from the scan and the aerial photo of 2023, which way each one leans is judged. The two shops' names are ours.
- **Buildings since 2016:** checked against the City's list of footprints, 14th to 42nd, Fifth to the river: each one stands with its present outline, and its height within the roof machinery. Colours of the newest are as described above.
- **Turtle Bay, 42nd to 49th, Lexington to the river (`eastsideturtle.js`, `eastsidedata4.js`, `eastsiderows3.js`):** outlines, heights, floors and years from the City; stoops, fire stairs and storeys of the low houses from the laser scan of 2017; colours as the map has them, from the aerial photos.
  The fronts are fair guesses by year and type, none is a portrait. 303 E 44 (35 floors of glass, still being finished in 2026) and the 21-floor residence at 45th from published descriptions; the tower's wavy glass is drawn flat.
  The church centre at First and 44th: its chapel's wall of coloured glass is our own pattern, its place on the front a guess, its walls judged from memory. The signs on it and at 47th are worded by us.
- **The small public houses (`eastsidepublic.js`, `eastsidedata5.js`), 14th to 42nd:** outlines, heights, floors, years and owners from the City; colours as the map has them. No open photo of any of them was found, so every front is judged.
  Known from published accounts: the ballroom at 17 Irving Place (rebuilt 1927, four floors, a marquee like its old one), the picture house of 1937 at 127 E 23 (streamlined, between two taller neighbours), the synagogue at 133 E 29
  (here since 1863, remodelled 1945 and 1994, its star kept), the chapel at 325 E 33 (2009; its copper cross really hangs inside, here it is on the front). The ballroom's sign says Irving Hall and the cinema's Gramercy Park Theatre, names from their past; what is on tonight is ours.
- **The tunnel's open cuts at Second Avenue, 36th to 37th (`eastsidecut.js`):** parapets, lanes, medians, the green steel and the striped lot follow the State's aerial photos of 2019 to 2024 (public domain). The house that stood on the lot
  in the City's older map is gone since about 2018 and was taken out. The level pictures of the road drawn here first are gone: the real ramps (`ramps.js`) stand in their place and use this file's road and paint. Height and stone of the parapets are judged.
- **The flags of the missions (`eastsideflags.js`, 51 of them, 32nd to 51st Street):** which house a government owns is from the City's tax records (MapPLUTO, owner's name), the line of each front from the City's 3D model. A flag hangs
  only where a government owns the house, not where a mission rents a floor, so many missions are missing. The flags are the countries' own, small emblems left out or made simple (Egypt's eagle, Bhutan's dragon, Brunei's crest). That there
  is one pole, how high it sits and the brass plate are judged. Records can be older than the last sale. No photo was used.
- **The green signs to the tunnel (`eastsidecut.js`, 8):** that Second and Third Avenue and 34th and 36th Street lead there is known; which corners have a sign and what it looks like is judged.
- **Four houses that had no windows and should have:** the seamen's guest house at Irving Place and 15th Street and the home at 335 East 17th Street (both without a photo), and the garages at 148 East 33rd and 329 East 21st Street. Rhythm judged.
- **Houses that follow a photograph (`eastsidephoto.js`; the brewery, Good Shepherd and a few towers in `eastside-own.js` and `eastsidetowers.js`).** Pictures on Wikimedia Commons, only looked at, none copied into the game: 102-112, 105, 142, 155-159 East 35th Street;
  132-134 East 36th; 124-128 and 130 East 37th; 31, 116-120, 124, 126, 134-136 East 38th Street; 137, 138 ("St theatre") and 222 East 27th; 207 East 32nd; 217 East 28th; 209, 231-235, 239-243, 245 (Sidney Webster House) and 325 East 17th; 235-237 East 18th Street doorways; 315 and 321 Second Avenue; 365 First Avenue;
  Air rights 318 Third Ave; American Dream Hostel HDR 2022 jeh; 25th St 3rd Av 01 - Fitzgerald's Pub; Armenia Mission to UN 119 E36 jeh; Chadian Embassy to the UN in NYC 01; Church of the Good Shepherd 238 East 31st Street; Kips Bay Brewing Company Building; NYU Langone 227 E30 jeh;
  Ninth Church of Christ, Scientist 223 East 25th Street; PIT 123 E24 jeh; St. Gregory the Illuminator YAI 314 East 35th Street. What was followed: colour and material, number and shape of the windows, the door, balconies, gables, the street floor. Judged all the same: carving (left plain), widths of windows within a front,
  the rear, what a tree or a car hid. The bowed front of 209 East 17th is drawn flat. Shops' and the theatre's names are ours.
- **Side walls of 25 corner houses** had been left blank on the side street; they have windows now, their number judged from the wall's length (336 and 318 Third Avenue and 134 East 38th follow photographs).
- **Seven small public buildings and a farmhouse (`eastsidephoto2.js`), after Commons pictures too:** NYPL Epiphany Branch, Manhattan; St. Illuminator's Armenian Apostolic Cathedral; Engine 16 Ladder 7 234 E29 jeh; 203 E 29th St and 203 East 29th Street (55313964453); Sacred Hearts chapel 307 E33 jeh; PS 116 Mary Lindley Murray Sch 210 E33 jeh;
  Civic Club (Estonian House) 243 East 34th Street; 326-330 East 18th townhouses. Not seen in any picture and judged: the back walls, the cathedral's side windows, the far end of the school. The stone carvings on the school's old wing are left out. This replaces what is said above about the chapel's cross and about these fronts being guesses.
- **Corners after photographs (`eastsidephoto3.js`), Commons again, looked at only:** 14th and 2nd (14672156833), 231-235 Second Avenue, 231 Second Avenue entrance; Manhattan Comprehensive Night & Day HS, Hebrew Technical School for Girls Initials; Morton Williams - Bank for Savings in the City of New York (54571215157), 280 Park Avenue South,
  Bank for Savings (2962727691); 300 Park Avenue South, 300 Park Avenue South 22nd Street entrance; East Midtown Plaza (55314034359), East Midtown Plaza Apartments I (2938112052); 19 Gramercy Park South (54574028491), 86 Irving Place 19 Gramercy Park S, Number 86 Irving Place; Gramercy House 235 East 22nd St; Gramercy Theatre (51709672993),
  Gramercy Theatre 127 E23 St sun jeh; Murray Hill Annex USPS jeh, Murray Hill PO Annex sunny jeh, Murray Hill USPS 205 E36 jeh; 50 Lexington Avenue (4116477098). Outlines and heights stay the City's. Judged: the terraces' pattern at East Midtown Plaza (deep and staggered, but not each one where it is), the street floor of 300 Park
  Avenue South between its arches, the tiles of Gramercy House away from its door, the far sides of all of them. The bank's tower keeps its shape and only turns from white to tan. 160 Lexington, 400 Park Avenue South, 600 Third and 685 First were compared the same way and needed nothing.
- **Houses after photographs, 22nd to 49th Street (`eastsidephoto4.js`), Commons again, looked at only:** 50 Lexington Avenue (4116477098); 240 E 38th St (13548), 240 East 38th Street (55313964013); 34th St 2nd Av td (2018-11-20) 08 - 300 East 34th Street; 166 East 34th Street (5963143132); 385 Third Avenue; 556 3rd Avenue (5963140140);
  747 3rd Avenue (5962336655), 47th St 3rd Av td 10 and 11 - 747 Third Avenue; 47th St 3rd Av td 04 to 09 - 750 Third Avenue; 130 East 37th Street, 292 Lexington Avenue; 331 Lexington Avenue entrance; 134-136 East 38th Street; 815 2nd Ave NYC; Midtown Comics Grand Central Lex 45 jeh; Club Quarters 45 & Lex 2025 jeh; Kuwait mission to UN 321 E44 St door jeh; Bernic Hotel 145 E47 2021 (1) jeh; Vanderbilt Y E47 jeh; 235 E42 St 2025 jeh. Outlines and heights stay the City's. The old house at 112 East 40th Street is not built: the State's 2024 aerial photo shows bare ground, so a fenced lot stands there; the fence is judged.
  Judged: every back wall and side the pictures don't show, how many balconies 50 Lexington has on each stack, the number of fins on 815 Second, the stone carving (plain or left out). The clock-like seal over the golden doors on 44th Street is a plain disc, not the country's arms. The comics shop, cafe, wedding tailor and other shops at 459 Lexington carry our own names and plain figures;
  235 East 42nd is shown as the glass block of 2025 without its building fence. The corner balconies of 554 Third Avenue are left out.
- **More houses after photographs (`eastsidephoto5.js`), Commons again, looked at only:** Malaysia Consulate 313 E43 jeh; Comnw of Bahamas 231 E46 jeh; Beekman Panhellenic Tower May 2021 01 to 06; 48th St 3rd Av td 05 - The Buchanan (160 East 48th); 34 Gramercy Park entrance; Lexington and E 36th; 330 East 38th Street 2023 (it shows 673 First Avenue from its
  38th Street side); Consulate of Peru 241 E 49 St jeh. Outlines and heights stay the City's. Judged: that the pink granite covers both of the City's houses at 305-313 East 43rd and how high it goes, everything above the Bahamas' porch, the arches of the Beekman Tower on First Avenue, the bays of 34 Gramercy above the second floor,
  the windows on the red side of 135 East 36th (the photo is taken from across the avenue). Known and not mended: in life the gate of Amster Yard (211 East 49th) stands at the west end of its front, ours stands between the two houses, because the court behind is reached through it.

**The river side of Kips Bay and six more houses (24 December 2026).** Looked at on Wikimedia Commons, nothing copied: "Franklin D. Roosevelt East River Drive" (2024-05-20 11 01 42, 11 02 52 and 11 05 52, from the footbridge at 25th Street): Bellevue's
  block, Waterside's car decks, the baths from the east; "Asser Levy Public Baths" and "... Women", "Free Public Baths", "Waterside Plaza & Public Baths"; "From the QM7 27 (2017-9-7) - Gulf Oil Garage", "E23 Marine & Aviation jeh" (the round garage and the gas station);
  "Amster Yard Jun 2021 01 to 14", "Instituto Cervantes 213 E49 jeh"; "Hotel Bedford 118 East 40th Street" (four pictures); "LAU 211 E46 jeh"; "305 East 47th Street NYC"; "821 1st Av 2020-09 jeh", "Turkish House, 2021", "Turkish House November 2024 002 to 004", "Turkish House, NYC". New York State's aerial photo of 2024
  for the garage, the gas station and the school's tennis bubble. Our own names: the garage's oil company, the gas station, the hotel, the school at 211 East 46th. Judged for ourselves: which floors of Bellevue have louvres, Waterside's bays (thirteen) and the cars in them, the baths' small windows in the pool wing and where their chimney
  stands, the garage's back half, the gas station's hut, a second group of carved windows on the hotel (the pictures show one), how high the bay of Amster Yard is (12.6 m by the photo; the City says 10.6), the bend in the way into its court, how the Turkish House's top is cut (about 16 m down to the south-east corner), its star
  lattice as a plain grid, everything above the second floor of 305 East 47th. Not done: 554 Third Avenue's balconies and 128 Madison Avenue, because no open photo shows them.

**Every house beside its photograph (24 December 2026).** 271 addresses between Fifth Avenue and the river were looked at beside the picture `tools/photos/byaddress.py` finds on Wikimedia Commons, nothing copied; what was found for each stands in `tools/photos/checked.txt`. About 94 were put right or built anew, 112 agreed,
  53 pictures could not judge the house (a door, an ornament, an old engraving, a house that is gone or the one next door), 12 are known to be wrong or could not be seen and say so there. Colours and kinds of windows are in the lines of `eastsidetowers.js`, `eastsidelofts.js`, `eastsidephoto.js` and `eastsidepatch.js`.
  Built by hand in `eastsidephoto7.js`, after: "144 East 39th Street English Speaking Union", "ESU US 144 E39 jeh"; "128 East 38th Street entrance"; "Tiffany & Co 401 5th Av HDR 2022 jeh"; "23 Park Avenue Robb House" (two); "Lanier House 123 East 35th Street", "Lanier-house1"; "Grolier Club 29 East 32nd Street"; "140 East 30th Street",
  "142 East 30th Street"; "St. Francis Residence 125 East 24th Street" (and its entrance); "157 East 23rd Street"; "124 East 19th Street carriage house"; "150 East 22nd Street Carriage House" (two); "206 East 20th Street"; "857 Broadway"; "105 East 15th Street" (two); "27 Union Square West". Outlines and heights stay the City's.
  Judged for ourselves: all sides and backs the pictures don't show; that the picture named 157 East 23rd is the City's house 155 and the one named 27 Union Square West the glass corner at 29; the height of 206 East 20th's front (12.4 m to the cornice, the City's 15.8 with the skylight), the stable at 150 East 22nd's front (6.7 m, the City says 4.5)
  and the glass house behind it; the narrow windows and the street floor in 857 Broadway's side wall. The shops in these houses and their names are ours.
