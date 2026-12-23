# Tools for the open ground

`node --max-old-space-size=6000 tools/yards/find.js [cache folder]` cuts all open ground of the city into rectangles and writes `assets/yards/lots.json`, which
`js/city/yards.js` dresses. It takes about a minute and a half; with a cache folder (outside the repository) only 25 seconds from the second time on.
Run it again (and raise `?v=` in `js/city/yards.js`) when the city's tiles change, or when a mission gets new places: every `x: …, z: …` in `js/story`, `js/rooms` and
`js/places.js` is written into the file as `keep`, and nothing solid is put within 5 m of those.

`ground.js` reads the tiles through the game's own `js/city/worker.js`, so what it finds is what the game has.
