# The Lower East Side, Chinatown, Little Italy, the Bowery: what the houses are based on

Looked at and read, never copied into the game (everything is drawn by our own code, all shop names are ours):

- Outlines, heights: the City's 3D building model, as for the rest of the city. Which lot a house stands on, its address, year and floors: NYC Open Data, *Building Footprints* (5zhs-2jue) and *MapPLUTO* (64uk-42ks).
- West of the Bowery, 570 fronts follow what the National Register nominations say of each lot (storeys, bays, brick, window heads, cornice, fire stairs, names and years on the cornice, Chinese balconies and roofs):
  *Chinatown and Little Italy Historic District* (2010, NRIS 10000012) and *The Bowery Historic District* (2013, NRIS 13000027), public records of the National Park Service.
- **Worked out, not looked up:** every other front, so nearly all of them east of the Bowery. The nomination of the Lower East Side district (00001015) isn't online. There a house's family comes from its year, width and floors; its colour from the City's records where they tell; the kind of cornice, window heads and trim is a guess that fits the family.
- The new blocks at Delancey and Essex: how low halls and towers share each lot was measured in the aerial photos of the National Agriculture Imagery Program (USDA, 2019 and 2022, public domain); the fronts' colours and windows are read off the same pictures, so roughly.
- The merchants' hall at Mott and Canal, the post office, the shops of Doyers Street and in the bridge's vaults, the telephone booths: outlines and heights from the City's model, looks from written descriptions and general knowledge, not checked against a photograph.

`tools/landmarks/lowereast.py` makes the list of houses (`js/city/landmarks/lowereastdata.js`) out of those records; `E.FIX` in `lowereast.js` has the corrections by hand.
- The high school at Grand and Ludlow Street: outline and height from the City's footprints and 3D model; its painted roofs only roughly, as blocks of colour seen in the USDA's pictures, not copied; piers, doors and window groups are our reading.

- Most Precious Blood, San Salvatore, St Barbara and Our Lady of Sorrows with its friary (`lowereastchurch.js`): outlines and heights from the City's footprints and 3D model, colours from the USDA's aerial photos, materials of the first two from the nomination; how the fronts are divided is our reading.
- St Teresa, the Stanton Street synagogue, the Italian School and St Mary's rectory (same file): outlines from the City's footprints, St Teresa's heights from NOAA's laser scan of 2017. St Teresa's ashlar, battlements, angled buttresses, brownstone trim and old clock after Wikipedia and "Daytonian in Manhattan"; the synagogue's four pilasters, pediment and year 1913 after published descriptions (Wikipedia, Lower East Side Preservation Initiative). Facts only. The round window's place, the star in it, the clock's place and the window groups are our reading.

The colour of a brick comes from the nomination where it says one, then from the City's tiles as corrected by the aerial photos (`tools/looks/`). Checked on houses whose nomination names the brick: the corrected tiles have the right family of colour for 40 of 121 (32 before), so most colours without a nomination stay a guess. A reading in the sun that is more than 60% sure (right for 7 of 10) also overrules a guess: 24 houses.
Roofs, wings, light courts and houses on the roof follow the tiles as corrected by NOAA's laser scan of 2017 (public domain): about 2 % of the houses' ground is more than 2 m off it, 20 % before. The same scan gave the steps of the hotels at 107 Rivington Street and 335 Bowery and 105 Norfolk Street, and the heights of Seward Park Library and the old Essex Street market.

Tried and dropped: storeys counted by the laser scan of 2017. Where a nomination says how many, the City's lots are right for about 9 in 10, the scan for 4 to 7 in 10.

## The Bowery's trades, temple houses, river estates

- **Kitchen supply and lamp shops on the Bowery**: that the trades stood there, supply from Houston down and lamps from Delancey to Grand, is common knowledge; which house has which shop today isn't in the City's register, so the 18 houses and all names are ours.
- **Temple houses**: which old houses belong to Buddhist or Taoist congregations is read from the owners' names in the City's tax lots (PLUTO, NYC Open Data, `ownername`). The names on the signs are ours, the fronts are our own design and not those of the real halls. The two characters say "Buddhist temple". Left as plain buildings: 245 Canal, 152 Henry and 22 Chatham Square, which the house builder can't draw well.
- **River estates** (`tools/city/fixes/lowereast.json`): one brick for each estate, the one most like the walls in the government's aerial photographs (USDA NAIP, public domain, `tools/looks/seen.txt`); floors worked out from the scanned height at 2.67 m each. Riis (pale pinkish tan) is clear in all 19 buildings, Vladeck, Wald and LaGuardia in most; Baruch, Smith and Rutgers lean one way; Gompers rests on one reading. No balconies: from memory, not from a source.

## What stands between the tenements (`lowereastnew.js`)

515 parts of newer, larger or public buildings: schools, firehouses, flats from the fifties on, condominiums, glass houses, hotels, low shops, garages, big lofts, and the smaller churches and synagogues.

- **Measured**: outline, setbacks and height (the City's model as corrected by NOAA's laser scan of 2017), the wall's colour and material (aerial photographs of the USDA), kind of building, year and floors (MapPLUTO).
- **Real names** of public schools, firehouses, the police station and the museums: the City's *Facilities Database* (NYC Open Data ji82-xba5), by lot.
- **Guessed**: everything a photograph of the front would tell: how the windows are grouped, lobbies, canopies, doors, fire stairs, flags, hedges. They follow the kind and the year only. No street photograph was used. All hotel names are ours, and no real hotel's.
- **Houses of worship** (same file, the table `PRAY`): the Allen Street church was a public bath of 1905 by York & Sawyer with a limestone front and shells on it (6tocelebrate.org, the Tenement Museum's blog, read only); St Joseph's two towers stand where the laser scan has them, that they are domed is from its history on Wikipedia.
  Names of the congregations: the owners in MapPLUTO. All other doors, windows, gables and signs are our reading of year, size and shape; nobody has compared them with a photograph.

## Old trades, and what was missing (`lowereast.js`, `lowereastsite.js`)

- **Old trades**: pickles from the barrel at 49 Essex Street (an NBC News walk through the quarter), underwear at 73 Orchard Street (JTA, 2023), candy at 108 Rivington, knishes at 137 East Houston (general knowledge). The leather, suit, tailor, hat, linen, bialy and prayer-book shops are right for their street only; the house is our choice. All names are ours.
- **The New Museum's second building** (opened March 2026): 174 feet, seven floors, folded laminated glass with a metal mesh in it, a stair where the two meet, a three-cornered forecourt (dezeen, New York YIMBY, metalocus, Architectural Record; read only). The ground it stands on follows from its neighbours' outlines. Where the folds lie is our estimate.
- **Building sites** at 156 to 166 Bowery and 188 Grand Street: the laser scan (2017) and the aerial photo of 2024 (at the Bowery) still show houses, the City's lots call them vacant and its footprints have none. So a fence stands there. For the Bowery the lead chat names a report that demolition was about to begin in November 2024 (newyorkyimby.com/2024/11/demolition-set-to-begin-at-156-166-bowery-in-nolita-manhattan.html) and renderings of September 2026; the page refuses automatic reading, so it was not checked here. If the houses at Grand Street turn out to stand, this is the place to correct.
- **165 Essex Street**: the City's lots say public transit property, nothing more. Pale wall and two dark openings from the USDA's photo of 2015 (0.7 pixels a metre: enough for that, not for more), roof from the laser scan; what fills the openings is a guess.
- Searched with `tools/landmarks/chelsea-holes.py` over the whole part: 40 gaps over 45 m2. At 35 of them the City has no footprint within reach, at the other five the building is in the game already. Six were also looked at in the 2024 aerial photo; the rest were judged by the footprints alone.

## West 14th to 23rd Street, Seventh Avenue to the river (`lowereastwest*.js`, `lowereaststoops*.js`)

What the Chelsea files had left as ordinary walls: 155 private houses, about 446 tenements and lofts, 147 newer, larger or public buildings. Same method as above (`PART=west`), City lots 685 to 773.

- **The stoops are measured** (`tools/landmarks/lowereaststoops.py`) from the laser scan of 2017, about 40 points on a square metre: 88 houses here, and the sides, heights and reach of the stoops of the Chelsea and Gramercy houses (`tools/landmarks/chelsea-stoops.json`). Only a hard surface 1.1 m high or more, coming down from the wall, counts. Looked at as pictures: of 18 spread over those that count, 16 were clearly steps on that side, one was planters and one can't be told; of 18 that don't count, one or two were stoops after all. "Surely none" (34 Chelsea houses) needs the ground seen all along the wall: right in all 6 looked at. Where hedges, sheds or trees hide the wall's foot, the Chelsea house keeps what it had (a guess), and a house of this list gets a door at the street.
- The years in the City's lots are round guesses for most of these houses (1900, 1910, 1920), so whether a front is Greek Revival or Italianate follows from its height and stoop, and is often a guess. Shops, colours not seen from the air, cornices and window heads: worked out, as on the Lower East Side.
- **The seminary's hall on Tenth Avenue** (1895, Charles C. Haight, red brick, Collegiate Gothic; Wikipedia's article on the hotel in it). Wings and roof from the City's model and the scan; gable window, dormers and doorway are ours.
- Names of schools and the police station: the City's register of facilities and its lots.

## Fronts put right from photographs (December 2026)

About eighty houses in `js/city/landmarks/lowereastphotos.js` (wall colour, window heads, cornice, fire stairs) and the hall at 62 Mott Street were compared with these pictures on Wikimedia Commons. They were only looked at; none is in the game, and shop names and signs are ours.

- Categories "Mott Street (Manhattan)", "Mulberry Street (Manhattan)", "Bayard Street (Manhattan)", "Grand Street (Manhattan)", "Orchard Street (Manhattan)", "Ludlow Street (Manhattan)", "Essex Street (Manhattan)", "East Broadway (Manhattan)", "Canal Street (Manhattan)", "Bowery".
- Most used: "Chinatown Manhattan October 2021 026 / 030 / 121 / 124 / 127 / 131 / 133", "Chinatown-manhattan-2004" (62 Mott's lattice), "Mott Street Chinatown Manhattan at night 2", "Chinatown - panoramio (1)" (Canal at Baxter), "Chinatown, July 2019 (48612688146)" (Canal at Eldridge), "Chinatown-little-italy-manhattan-2004" (Canal at Mulberry), "Forsyth St Chinatown", "85, 83, 81 Bowery today", "Bowery Lodge 81 Bowery", "101 Bowery", "345 Grand Street", "218 Grand Street", "186 Grand St sun jeh", "Fukien Benevolent Association of America (55380818666)".
- Not certain: some pictures are fifteen or twenty years old and houses get painted. Where two disagreed, the later one was taken if its date was known. Fire stairs, window counts and cornices of houses no picture shows are still worked out from the year and width.
- About fifty shops on the main streets that the City's register of businesses leaves out are filled with names of ours, by street and house number.

### East Village (St. Mark's Place, Avenue A, First and Second Avenue)

`js/city/landmarks/lowereastvillage.js` (sixteen houses), `lowereastbank.js` (72 Second Avenue), `lowereastneon.js`. Looked at on Wikimedia Commons, none of it in the game: "119 Second Avenue (54835699164)", "132 Second Avenue (52148426516)", "144 Second Avenue", "188 Second Avenue (49916042806)", "50 Second Avenue (51937548020)", "72 Second Avenue", "84 Second Ave", "35 St. Marks Place (51231844145)", "122-126 St. Mark's Place", "'Corner of 1st Avenue and East 9th Manhattan' (NY) April 2016", "171 First Avenue", "1st Ave and 3rd St (4683775802)", and the categories "Avenue A (Manhattan)" (109 and 211 Avenue A, the Boys' Club at 10th Street, the night pictures) and "St. Mark's Place".
House numbers: the City's lots and building footprints (NYC Open Data 64uk-42ks, 5zhs-2jue, blocks 427 to 473). The mural at 147 First Avenue is not copied: its wall is plain sky blue; the picture is of 2016 and the wall may have been painted again since. The neon says only what trade a shop is in.

### Second round: Eldridge, Orchard, Ludlow, Hester, Mott, Mulberry; the paper lanterns

Looked at on Wikimedia Commons, none of it in the game: "38-60 Eldridge Street", "20 Eldridge Street", "22 Eldridge Street", "Ben Meat Market" (288 Grand), "121 Ludlow Street", "Lower East Side October 2022 112" (167 Orchard), "218 Grand Street" (grey-blue with red window heads; the first round had it white), "2013 Hester Street (Manhattan) (1) Mott St" (173 Hester), "Chinatown, NYC (2014) - 12 / 13" (109, 121 and 123 Mott), "Chinatown Manhattan October 2021 088 / 109 / 111" (28 to 32 Mott, the glass hotel at 46 Mulberry and its neighbours), "Chinatown Manhattan January 2023 054" (22 to 28 Mott), "Chinatown Manhattan March 2023 002" (214 Centre).
`js/city/landmarks/lowereastlanterns.js`: the strings of pink, yellow and orange lanterns over Bayard Street and the red knots on the lamp posts follow "Chinatown Manhattan January 2023 010 to 050" and "October 2021 004 to 034". The characters written on the real lanterns are left out, how often a string crosses the street is estimated, and such decorations change from year to year.
`js/city/landmarks/lowereastdispensary.js`, 75 Essex Street: "75 Essex Street 2021 jeh". Its spray paint is left out, its shutters are down as in the picture; the Broome Street side is estimated.

### The field beside the Manhattan Bridge, 220 South Street, 190 and 339 Grand Street

`js/city/landmarks/lowereastfield.js`: track, turf, clay, pitch, stands and dugouts are measured in New York State's aerial photo of 2024 (orthos.its.ny.gov, public), to about 0.3 m; the board's look, the backstop's height and the lamps are estimated.
`js/city/landmarks/lowereaststorage.js`: the City's 3D model for outline and heights; fronts after "220 South Street 001", "220 South Street" and "2024-06-15 09 15 19 View south along the Franklin Delano Roosevelt-East River Drive from the Manhattan Bridge" (Wikimedia Commons, looked at only). The company's name and the three boards are our own; the Cherry Street side is estimated.

### Delancey Street, Bowery to Norfolk Street

`js/city/landmarks/lowereastdelancey.js` (43, 77, 85, 40 Delancey, 101 Ludlow, the gantries) and colours of 9, 47, 55, 61, 80, 81 and 86 Delancey. Looked at on Wikimedia Commons, none of it in the game: the drive "Mapillary (a3 XsPSEXRWmtreEiLQQhA) (mdroads) 2017-11-25 18H40M06S836" to "18H43M02S216" (CC BY-SA), "Delancey Street From Essex Crossing (51366604604)", "A Rainy Day on Delancey Street (featuring The Essex) 20200910", "Delancey St bikeway at Orchard 2019 jeh".
The figure painted on 77 Delancey is an artist's; ours is another picture, a cat. Shop names are ours. Gantries: three pairs, their places read off the drive to a few metres; there are more towards the bridge. The north and east sides of 40 Delancey, and the shops of 2017, may have changed since.

### Delancey Street, Essex to Suffolk Street; 100 Norfolk; Orchard at Stanton

`js/city/landmarks/lowereastnorfolk.js`: outlines and heights of the City's model; how far the glass boxes of 100 Norfolk hang out is read off photographs, to about a metre. Looked at on Wikimedia Commons, none of it in the game: "100 Norfolk From Delancey (51366090638)", "Essex & Delancey (51366878540)", "Essex and Delancey, Lower East Side - Invader, Blue Condominium", "Delancey and Essex Streets, NYC", "Lower East Side October 2022 112" (167 Orchard).
Every company name and sign is our own (the real shops are chains); "MUST" and "STAY" are our joke. The Suffolk Street side of the old cinema, the back of 100 Norfolk and the Norfolk Street side of 134 Delancey are estimated.

### The school yard on Essex Street; 70 East Broadway

`js/city/landmarks/lowereastschool.js`: track, pitch, courts, wall and benches are measured in New York State's aerial photo of 2024 (orthos.its.ny.gov, public), to about 0.2 m. The wall's height (4.9 m) is estimated from its shadow, the fences' height and gates are estimated; the school's drawn emblem in the middle of the turf is left out, a plain star lies there.
`js/city/landmarks/lowereastbroadway.js`: "2024-05-20 13 32 04 View west along East Broadway from the Manhattan Bridge" (Wikimedia Commons, looked at only). Its side towards the viaduct is only partly in the picture; the rest of it is worked out. Shop names are ours.
Also from Wikimedia Commons, looked at only: "Lower East Side September 2026 05" (145 Clinton with its dark panels, 165 Broome in brown brick with solar panels on a frame; which building is which is read off the aerial photo), "Substation 409 NYC a" (the doorway of 165 Essex; that it stands between the two tall openings is a guess), "39-49 Essex Street tenements", "13-23 Essex Street street".
Tenth Avenue at West 18th Street, looked at only: "459 W 18 May 2017 01", "459 W 18 May 2017 02", "459 West 18th from High Line", "459 West 18th St and Chelsea Modern", "459 West 18th St", "459 West 18th Street", "Chelsea Manhattan April 2025 012", "... 017", "... 022", "Chelsea Modern", "View from High Line Park to Artichoke Basille's Pizza - panoramio" (Wikimedia Commons). The number and place of the drawn curtains in the blue glass are chance. The Ludlow Street side of the Canal Street cinema: length and height measured, everything on it a guess; its front was compared with "Loew's Canal Street Theatre 31 Canal Street" and "Lower East Side Apr 2024 82-88".
Seward Park, looked at only: "Hester-Street-Fair-Packed" (the arch), "WTM sheila 0016" and "Seward Park, NYC (WTM sheila 0017)" (the climbing frames), "Manhattan in Seward Park on the Lower East Side" and "Lunar New Year (52642901680)" (the fence). Its line is the City's park edge; which gates stand open, and the number of decks, are our own choice.
The high school at 350 Grand Street, looked at only: "Seward Park Campus", "Seward Park Campus 001-010", "Seward Park Campus jeh" (Wikimedia Commons). That the three arches stand in the middle of the Grand Street side is read off the address, not off a picture of the whole front.
