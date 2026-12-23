# Downtown: notes and credits

The buildings from the Battery to Canal Street (`js/city/landmarks/fidi.js`, `civic.js`), the memorial and its trees.

| What | From | Licence |
|---|---|---|
| Outlines and heights | New York City's 3D building model and building footprints (NYC Open Data), printed by `tools/landmarks/plans.py` | public, see `city.md` |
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
