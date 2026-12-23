# The car maker

Every car in Grand Burglary is made here, by script, from curves and a few measures: no downloaded models. The game only gets the finished
shapes in `assets/cars/`.

```
npm i --prefix tools/cars meshoptimizer        # once (don't commit node_modules)
node tools/cars/bake.mjs saloon cab            # those kinds; none: all of them. About a minute each, up to three side by side
node tools/cars/bake.mjs saloon --fast         # rough shade, 15 seconds, for trying a shape out
```

| File | What it does |
|---|---|
| `kinds/*.mjs` | the designs: measures, curves, lamps, wheels, writing. **Start here for a new car**; copy the nearest one |
| `shape.mjs` | makes the body's curves from a few measures (width, nose, tail, roof, screens) |
| `body.mjs` | carves the body as a smooth solid, cuts doors, glass and lamps out along exact lines, builds the wheel arches |
| `fit.mjs` | what is fixed to it: lamp innards, handles, mirrors, plates, wipers, the inside |
| `wheels.mjs`, `parts.mjs`, `materials.mjs`, `kit.mjs` | wheels · small shapes and writing · the table of materials · the mathematics |
| `kinds/street.mjs` | ice-cream truck, tagged box truck, school bus, open-top bus, scooter |
| `kinds/story.mjs` | cars of the fleet in the story's colours (Bastion's truck and van, the cake van, the wedding car) |
| `kinds/boats.mjs` | the sports boat: slices, no carving, y = 0 is the waterline (`water: true`); it moves by `js/boats.js` |
| `kinds/helis.mjs` | the light helicopter (`air: true`): its two "wheels" are its rotors, one shape at two sizes; it flies by `js/helis.js` |
| `fleet.mjs` | the list of kinds: a new file in `kinds/` goes in here |
| `bake.mjs` | four levels of detail, the shade in every corner, and the files |

Measures are metres. The nose is +z, the car's left is +x, the wheels stand on y = 0. All makes, badges and numbers are invented.
See a car on its turntable: `tests/cars.html?show=saloon:%23223344,cab`. Take pictures of it: `tests/cars-shot.js`. Drive it:
`tests/cars.html?drive=saloon`. How it drives is a row in `HANDLING` in `js/vehicles.js`; `node tests/cars-check.js` measures them all.

Two-wheelers are `built: true` (nothing is carved: `boxes()` makes it all); where the rider's hands and feet go is `RIDE` in
`js/vehicles.js`. The fifth level, a shell of about a hundred triangles for cars a street away, is made by the game as it loads
(`shell` in `js/cars.js`). `node tests/play.js tests/cars-take.js` picks a lock and breaks a window in the real game.
