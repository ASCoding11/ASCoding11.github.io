# Tools for the open ground

`node --max-old-space-size=6000 tools/yards/find.js [cache folder]` cuts all open ground of the city into rectangles and writes `assets/yards/lots.json`, which
`js/city/yards.js` dresses. It takes about a minute and a half; with a cache folder (outside the repository) only 25 seconds from the second time on.
Run it again (and raise `?v=` in `js/city/yards.js`) when the city's tiles change, or when a mission gets new places: every `x: …, z: …` in `js/story`, `js/rooms` and
`js/places.js` is written into the file as `keep`, and nothing solid is put within 5 m of those.

`ground.js` reads the tiles through the game's own `js/city/worker.js`, so what it finds is what the game has.

## The edges of the map

`node --max-old-space-size=4000 tools/yards/edge.js [cache folder]` (2 s with the cache) writes `assets/yards/edge.json` for `js/city/edges.js`: the fences and closed streets along the three straight cuts (north, east, south), the row of houses across the way (each borrows its looks from a real building nearby) and the pieces of street where no traffic goes. Raise `?v=` in `edges.js` when it changes. Checks: `tests/edges-check.js` and `tests/edges-current.js`, both through `tests/play.js`.

## Pools and running tracks

`node tools/yards/play.js` (1 s) writes `assets/yards/play.json` for `js/city/play.js`: the exact outline of every pool and the lanes of every track, out of the tiles. Which pools are for swimming is the list `SWIM` in it. Raise `?v=` in `play.js` when it changes. Check: `node tests/play.js tests/play-check.js`.
