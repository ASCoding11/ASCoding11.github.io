# The East Side, 14th to 42nd Street (js/city/landmarks/eastside*.js)

- **Outlines, heights, floors, years, addresses:** the City of New York's records (NYC Open Data: MapPLUTO, Building Footprints, the 3D building model already used by the map). Made into `eastsidedata.js` by `tools/landmarks/eastside/build.py`.
- **Shops:** what `shops.bin` has on each front, under the game's own names.
- **Looks:** no pictures were copied or traced. There is hardly any openly licensed street photo of this quarter, so skins, window rhythms, balconies and colours are from memory of the
  buildings and from their age, use and size. No company's name or logo is used; only public buildings, churches and historic houses keep theirs.

## Compared with aerial photos (National Agriculture Imagery Program, U.S. Department of Agriculture, public domain; flights of 2019, 2022 and 2023, looked at with `tools/photos/air.py`)

- Every house in the table was looked for from every flight; where a taller neighbour stands in the way was worked out from the heights, and those points were left out. 300 of 476 show enough of a wall to measure
  a colour. Each measured colour that differed was then judged by eye: about 150 houses got another brick, among them many this file used to call sure (330 E 39, 604 and 747 Second, 34 E 47, 368 Third, East Midtown Plaza).
- Not changed: 25 or so houses from before 1946 whose photo shows only the plain side wall and not the front, and all that no flight shows (about 175). Those colours are still guesses.
- The photos have about 0.6 pixels a metre here: good for colour and big stripes, NOT for counting windows or balconies. Those stay judged.

## How sure the looks are

(This is about character and balconies; for colour the photos above come first.)

- **From memory of the real one (material and character meant to be right, details simplified):** 655 and 630 Third, 214 E 42, 222 E 41, 235 and 250 E 40, 300 E 40, 330 E 39, 260/261/270/285 Madison,
  591 Third, 560 Third, 45, 64 and 77 Park, 630 First, 415 E 37, 155 E 34, 200 Madison, 10 Park, 604 Second, 400 E 35, 151 E 31, 200 E 32, the N.Y.U. hospital blocks, 516 and 520 First, 430 E 29,
  Kips Bay Court, the Phipps houses, East Midtown Plaza, the V.A. hospital, 141 E 25, 149 E 23, 340 and 300 E 23, 381 Second, 205 E 20, 305 Second, Beth Israel, 38 Irving Place, 17 Lexington.
- **A fair guess from age, use and height (white, red or beige brick for the houses of 1950 to 1975, brown for the seventies, stone and brick for the twenties):** all the others in `eastsidetowers.js`.
  Which fronts have balconies, and where along them, is mostly judged and not measured.
- **Newest houses (538 Third, 729 Second, 34 E 35, 201 E 23, 34th at Second):** finished after anything I know; a plain modern front stands there.
- **The 150 middling houses and the ten small ones at the end of the table:** a fair guess, one and all, except the inn at 56 Irving Place (two plain fronts of 1834, steps, no sign) and 167 Third (the City's
  landmarks report gives 1890-91, late Romanesque, brick; the front here is simpler than that).
- **Made by hand in `eastside-own.js`, from memory:** the tunnel's mouth at 36th/37th with its sign bridge, the ventilation building's louvres, the ferry landing, the heliport (its two pads stand where the river deck is on the
  City's map; the little house is a guess), Church of Our Saviour, the post office on 23rd, the 13th Precinct and old Police Academy, the old Lying-In Hospital's temple on the roof, the sawtooth balconies at 200 E 32.
- **Small churches, libraries and firehouses:** place, size and name are real, the faces are one simple design each (gable, window, door), NOT portraits. Whoever finds an openly licensed picture should start here.
- **The garage on the pier at 23rd, and 417 E 37:** outline and number of decks from the City; the open decks, orange ramps and lettering are ours, from memory of the place and simplified.
