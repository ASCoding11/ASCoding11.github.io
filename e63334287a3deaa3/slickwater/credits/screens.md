# Screens: what comes from others

| What | From | Licence |
|---|---|---|
| Jost (also the outlines in `assets/screens/wordmark.svg`) | Owen Earl / Indestructible Type, by Google Fonts | SIL Open Font License 1.1 |
| Hanken Grotesk | Alfredo Marco Pradil / Hanken Design Co., by Google Fonts | SIL Open Font License 1.1 |

Icons, the dial, the maps' drawing: made for this game. The maps' data: below, and `credits/city.md`.

## The big map (`assets/map/`, made by `tools/map/build.py`)

- **Parks**: the outlines and names in *Parks Properties* (`enfh-gkve`), NYC Open Data, free to use.
- **Subway**: *MTA Subway Stations* (`39hk-dx4f`) and *MTA Subway Service Lines* (`s692-irgq`), data.ny.gov, free to use. Only the letters, the numbers and the names of the stops; no MTA map or logo.
- **Community gardens, corner shops, rooms**: from the game's own lists (`js/city/landmarks/villagesgreensdata.js`, `js/rooms/`), whose sources `credits/villages.md` and `credits/rooms.md` name.
- **Coast, streets, houses**: from the game's own city files in `assets/city/`, whose sources `credits/city.md` names.
- **Names of quarters, squares and waters** (`tools/map/names.txt`) and **every line on the cards** (`tools/map/places.txt`): written for this game. Nothing was taken from another map, and no other map was used to check it.
- **The small pictures on the cards** (`assets/map/shots/`): taken in the game itself by `tools/map/shots.js`. No photographs.
- **House numbers** (`assets/map/doors.bin`, made by `tools/map/doors.py`): every address of Manhattan as far north as the map goes and the place of its door, from *AddressPoint* (`uf93-f8nk`, Office of Technology and Innovation), NYC Open Data, free to use. Read December 2026.
- **What each house is** (`assets/map/lots.bin`, made by `tools/map/more.py`): address, year, floors and use from *Primary Land Use Tax Lot Output, PLUTO* (`64uk-42ks`, Department of City Planning), joined to our houses by *Building Footprints* (`5zhs-2jue`), both NYC Open Data, free to use. The City's years are estimates for many houses before 1940; the card says "about" for the round ones.
- **Year, architect and style on the cards** (`assets/map/more.json`): the landmark commission's register as in `tools/landmarks/register.json` (`gpmc-yuvp`, NYC Open Data); for newer buildings plain facts, written down by hand in `tools/map/facts.txt` and `tools/map/more.txt`, and compared with Wikidata (CC0) and the City's own table where those know the building; 93 of the 350 are not in Wikidata. The lines on the cards are our own.

## The boards on the roofs (`assets/screens/roof.webp`)

Twelve posters of invented firms, drawn in code for this game (`tools/screens/roofs.html`). The letters in the picture: Abril Fatface, Alfa Slab One, Archivo Black, Cinzel, Josefin Sans, Lobster, Montserrat, Oswald, Pacifico, Righteous (Google Fonts, SIL Open Font License); the font files are not in the game.

## The lines on the cards of `tools/map/more.txt`

In our own words. The facts behind 112 of them (December 2026) were read in the introductions of the buildings' articles on Wikipedia; no text was taken. `tools/map/addresses.txt`: the well-known house numbers, written down by hand.
