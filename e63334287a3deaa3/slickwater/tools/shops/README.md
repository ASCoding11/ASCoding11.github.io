# Which shops stand where

`build.py` makes `assets/city/shops.bin`: for every building front of the city its shops in order, each with a kind, a width and one of our own signs. The game reads it in
`js/city/shopfront.js` (the start of that file says how the bytes become pictures on the walls).

**Only the kind, the place and the size of a shop come from the data. No name does.** Names are ours: `tools/signs/names*.txt`.

1. Put the open data in `<work>/dl/` (outside the repo; it is untrusted, so run Python with `-I` on it):
   - `store.json`: Storefronts Reported Vacant or Not (NYC Open Data `92iy-9c3n`), Manhattan, the last three years
   - `rest.json`: Restaurant Inspection Results (NYC Open Data `43nn-pn8j`), Manhattan, one row for each restaurant
   - `ovt.json`: Overture Maps places (theme places, CDLA-Permissive 2.0) in Manhattan's box
2. `python3 -B tools/shops/fronts.py <work>` finds every front that looks at a street in the game's own tiles (`fronts.json`). Run it again when the tiles change.
3. `node tools/signs/make.js <work>/signs` (it also writes `signs.json`, which build.py needs), then `python3 -I tools/signs/pack.py <work>/signs assets/tex`.
4. `python3 -B tools/shops/build.py <work> [part of a street's name]` writes the file; with a street it also prints that street, front by front.

`kinds.py` says which words in the data mean which kind, which look a kind has, how wide shops are and what is usual in each neighbourhood.
Needs numpy and pyproj. If the tiles are made again, fronts are matched by where they stand, so most shops stay; a front that moved more than a metre and a half shows
a street floor without shops until steps 2 and 4 are run again.

Buildings made by hand (landmarks) are left out of the tiles, so a front there has no wall to show its shops on. SoHo's iron fronts (`V.IRON`, `V.GRAND`) are the exception:

The old houses of the Villages (`V.ROWS`, `js/city/landmarks/villagehouse.js`) are the other one: `V.realShops()` finds each house's front in shops.bin, the house then leaves its street floor open, and `houses()` in `shopfront.js` puts the tile's own shopfront there. A house up a high stoop stays a home; the corners in `V.CORNERS` and `V.NAMED` keep the shops drawn for them.

Curry Row (E 6th St, south side): the records of today have few Indian restaurants left there; `build.py` makes three in four of its restaurants Indian, because that is what the block is known for.

Chinatown: a Korean restaurant of the records becomes a Chinese one, and names in Hangul hang only in Koreatown (`own` in the list's head: names one flight up that belong to one neighbourhood).

The garment blocks (W 35th to 39th St): three in four of the clothes, gift and book shops of the records become fabric, trimmings or wholesale (`CLOTH`), and lofts without a known shop get such fronts too.

Sidewalk cafes: `assets/streets/dining.json` (made by `tools/streets/dining.py`; without it `<work>/streets/dining.json`) says where the City has licensed tables. The place to eat nearest to
each comes first on its front, and where the records know none within 7 m, a restaurant is put there. `js/city/shops.js` (`seats`) then stands tables there and nowhere else; without `RP.Dining` it throws dice as before.
`js/city/shopfront.js` gives them back their shops and `js/city/shops.js` draws the glass between the columns.

What the data can't tell: the register's column for the kind of business is scrambled (its "educational services" are shops), so it is only used for how many shops a lot has and
which are empty; the kind comes from the restaurant list and Overture. Where nothing is known, a front that has a shop gets what is usual there.

## The goods in the windows

`windows.py` models 52 shop displays in code (no outside models, pictures or brands), renders them with Blender's Cycles and packs them:

    python -I tools/shops/windows.py <work>/win [numbers ...]      # needs bpy, numpy, pillow; about 12 s a picture, DRY=1 only builds them
    python -I tools/shops/windows.py <work>/win pack assets/tex    # windows.webp, windows.low.webp

A picture is 3 m by 1.5; its number is the `display` of KINDS in `js/city/shopfront.js`, whose `S.WINDOW` puts it behind the glass. Check the lot with `node tests/shops-check.js`.

## How many are right, and what is not drawn

- `drawn.js` writes down every shop as the game draws it below 60th Street; `match.py` compares that with the places known by address, street by street (and with chance). Run both after any change to `build.py`.
- `undrawn.py` and `undrawn.js` find the shops that nobody sees, because a hand-made building stands there without a street floor of its own, and measure how its wall stands. `floors.py` picks the ones that can have one (`floors.json`, put into `shops.bin` by `build.py`, into the city by `houses()` in `shopfront.js`). To keep a building as it is, take its name out of `ONE` there.
- `panes.js` writes down every street-floor window of the hand-made buildings as their own files lay it (`WORK/panes.json`), and `panes.py` makes `panes.json` from that: the ones on Fifth, Seventh, Eighth, Broadway and 42nd (and 16 m round their corners) that were still black get the trade the lists know within 11 m, or a lit hall where they know nothing. `build.py` adds them to `bays`. It needs a fresh `drawn.json`; its own lines of last time do not count as drawn.
- `bays.py` makes `bays.json` from the same measures: shops between the piers of hand-made buildings on Fifth, 42nd, Broadway and Fulton Street, and on the first 16 m of the side streets there, whose walls are not flat enough for a street floor. `build.py` puts it into `shops.bin`, `js/city/shops.js` adds it to its list `OWN`. The middle of a front stays free for the house's own doors; `NOT` and `NO` are the buildings and pieces that were looked at and refused. Look at every new one: python3 -B tools/shops/bays.py WORK, then build.py.
- `build.py WORK --towers` deals the feet of glass towers over 130 m anew: a few wide shops of the kinds towers have (bank, clothes, pharmacy, coffee), no awnings.
- The City's storefront register gives numbers of shops and of vacant ones. Its trades are mixed up and are not used.
- Everything here is measured from `x0, z0`, which is a front's **right** end as you stand before it; the game lays shops out from the left. `build.py` turns the order round once, when it writes.
- `byhand.json` is for a shop that somebody knows and the lists have wrong: `[x, z on the building line, kind, why]`. It goes before everything else at that spot.
- A garage gets a way in of at least 2.9 m, out of the widest shop beside it, or goes; a front under 5.2 m with nothing but a garage door is a plain house (end of `build.py`).
- `square.js` and `square.py` make `square.json`: the street floors of Times Square's big buildings (`js/city/landmarks/timessquare.js`), which `js/city/screens.js` deals from some thirty adverts. The shops that belong there hang a hand's breadth before them, as high as they are. `grand()` in `build.py` makes them few and wide, and in `shopfront.js` such a front is `tall`: big signs lit by day too, open until past midnight, no gates. After a change to `timessquare.js` run `square.js`, `undrawn.py`, `square.py` and `build.py` again (`undrawn.json` has to be made without the lines of `square.json`, or these fronts count as drawn).
- Goods in the windows of buildings that keep their own street floor (the store at 58th and Fifth, Rockefeller Center's low houses, the Empire State Building) are the list `OWN` in `js/city/shops.js`: sizes by hand, one line a wall. `TIERS` below it does the same for the 22 corner buildings of `chelsea-fifth.js` and `chelsea-gramercy.js`: a trade for each name over the glass, the sizes from the building's own list.

- `ironfloors.py` makes `ironfloors.json`: how high the shop floor of SoHo's iron fronts really is, from the laser scan of 2017 (`tools/photos/scan.py floors`, credit in `credits/city.md`). `js/city/landmarks/villageironfloors.js` puts these heights on the houses (`q.g`), and `hand()` in `shopfront.js` follows them.
- When the tiles change, run `fronts.py` and then `build.py` again and raise `VERSION` in `js/city/shopfront.js`: a wall cut into pieces or moved has lost its shops until then. `fronts.py` also lists the fronts with another building between them and their street (`hidden`); those get no shops.
- `shopfloors.json`: 16 hand-made houses on Canal, 14th and Mulberry Street whose floors the laser scan shows clearly, `[x, z, shop floor, storey, street]` in metres (x, z: the point the building goes by in the tiles). Nothing reads it yet: `tools/city/fixes` changes only the tiles, and these houses are drawn by `js/city/landmarks`.
- `build.py` keeps what is there: a front that stands within a metre and a half of where one stood in `assets/city/shops.bin` keeps its shops, names and looks; only cut, moved and new fronts are dealt anew. So after a change to `kinds.py`, `byhand.json` or the rules in `build.py`, run it with `--new`: then the whole city is dealt again and many shops change their names. New signs, looks or kinds do that by themselves.

**After a change of the rules or the names.** `build.py` keeps every shop that is in the game. `--again=w38st:300:560,14st` deals those streets anew (from x to x). Up to nine signs may be renamed in their own lines; shops whose sign now belongs to another trade get a right one by themselves, and a trade whose names all belong to other neighbourhoods borrows them.

**Hand-made buildings.** Flat glass gets a whole street floor (`floors.py`: `ONE`, or `HAND` with its measures; floors made before are kept). A front with bays of its own gets goods behind its windows, a line in `OWN` (js/city/shops.js); with a height at the end of the line every shop there gets a door and a board with one of the names of its trade (`trade` in shops.bin), with the height below 0 only the board. `byhand.json` puts a trade where the lists are wrong; deal that street anew afterwards (`--again`).

`match.py` counts the windows of `OWN`, but not Times Square's own shops (landmarks/timessquare.js), nor the great stores and stations that are modelled by hand: 42nd Street and Fifth Avenue are a little better than their numbers.

**Churches, schools, firehouses and police stations** have no shops. `mkdir <work>/civ; python3 -I tools/shops/civic_fetch.py <work>` asks the City which lots they are (PLUTO, building classes M, W, Y1, Y2) and for the outlines of the
buildings there; `build.py` (`CIVIC`) then leaves their fronts plain, but for a front where the register of storefronts knows a shop, a shop you can walk into, or a university's front with three or more places that are certain. Without that file nothing is taken out.

W 28th Street: under the florists' boards of `landmarks/chelsea-street.js` every shop is a florist and hangs nothing of its own (`FLOWERS` in build.py and in js/city/shops.js: the same stretches in both).
