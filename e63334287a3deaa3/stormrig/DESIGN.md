# Stormrig: design and code contract

Working title **Stormrig** (`SR.GAME_NAME` in `js/core.js`). An original armoured-hero action game. The brief from the
owner was the *kind* of game: be held captive, build a suit from scrap while hiding from guards, break out, go home,
build a better one, fly, be betrayed, fight a giant armoured machine. The world, people, suits, story and look here are
our own. **Keep them that way**: no other property's names, suit shapes, colours, chest lights, lines or scenes.

## The world

The Hollin Coast: tin mines that run out under the sea, fishing towns, one old lighthouse. For two winters the storms
have been wrong: too many, too strong, too regular. Ships steer for a harbour light that is not there and break up on the
rocks. The Storm Board charges every town a levy for protection from the weather.

| Who | What |
|---|---|
| **Kit Tregear** (you) | Mechanic on the lifeboat *Merrin*. Mends things. Does not talk much. |
| **Morwenna Nance** | Engineer taken off an earlier wreck. Runs the mine's pumps and talks to Kit down the speaking pipes; later, Kit's ground crew at the lighthouse. Dry, quick, brave. She gets out alive; so does everybody. |
| **Tern** | The lighthouse's weather computer. Has read the shipping forecast aloud to nobody for thirty years. Speaks in forecasts ("Wreckers, south, six. Good, occasionally poor.") and is thrilled to be asked to do anything else. The voice in Kit's helmet. |
| **The Wreckers** | The gang that lights false lamps, sinks ships and strips them in Wheal Sorrow, a flooded mine. Tarred oilskins, lamps on their heads. |
| **Harbourmaster Hester Vane** | Chair of the Storm Board. Tweed, spectacles, kind words. Taught Kit the trade. Owns the Storm Engine, the Wreckers and the levy. |

## The rigs (suits)

A suit is a **rig**. They are named, never numbered.

* **The Kettle** (scrap, chapters 1-2). Boiler plate, a brass diving helmet with a barred porthole, a winch for one arm,
  a steam ram for the other, a boiler and two chimneys on the back, lifeboat-orange straps. It hisses, whistles and
  shakes the floor. Slow, heavy, nearly unstoppable. Power is **steam** (a round gauge): it builds by itself and with hits.
* **Kittiwake** (the flying rig, chapter 3 on). Named for the small white gull. Warm ivory shell, ink-navy under-plates,
  signal-orange edges. A swept beak brow over one wide wrap-round visor; a tall ribbed lighthouse lens behind shutters in
  the breastbone (upright, like the lamp it came from: never a disc); two turbine pods and folding vanes on the back; a
  two-pronged spark fork that folds out over each fist. Power is **charge** (three upright bars up the spine, on show
  to the player from behind): it refills slowly, or all at once by **catching lightning**.

Powers: flight (hover, cruise, dive), **sparkcasters** (hand blasts), **sprats** (a shoal of little missiles, paint several
targets), the **Big Light** (the chest lens at full power: a huge beam), a punch and a **dive strike** from height, and the
**storm catch**: raise a fist under a storm and take the bolt.

## Chapters

1. **Wheal Sorrow.** On foot. Wake at the bench where the Wreckers make you mend their Storm Engine. Four parts to steal
   (boiler plate, winch, diving helmet, pressure bottle) past guards with lamps; light is what gives you away. Between
   thefts, an **inspection**: be back at the bench looking busy. Each part is fitted by hand: hammer, weld, plumb, boil.
   Being seen is never death: you are marched back to the bench.
2. **Boiling Point.** The Kettle wakes. Break out, free the prisoners, hold the lift while they go up, fight the
   **Hermit** (a crane-crab living in a shipping container), then the sea comes in: one shot of steam up the shaft into the
   storm. Lightning finds the rig, and the rig drinks it.
3. **The Penny Light.** Home. Build Kittiwake (press the shell, wind the coil, seat the lens), the long suit-up, then learn
   to fly over the islands and catch a bolt on purpose.
4. **False Light.** The Wreckers raid Porthveor under a storm. Land hard on the quay, clear it, sink the gunboats, push the
   ferry *Merrin* off the rocks, chase the false light home. It answers in a voice Kit knows.
5. **The Eye.** Through the storm wall to the Storm Engine. Break its three masts, then Vane stands up inside the
   **Breakwater**: a harbour crane, a dredger and half a ship on two legs. Three phases, finished with the lightning she made.
* **Patrol** (after chapter 3): fly the coast freely; light gates against the clock; Storm Watch waves.

## Look

Storm-blue against lamp-gold. Sea near-black teal, sky bruised violet-grey with a sulphur break at the horizon, every
warm light man-made. The player's ivory and orange is always the strongest contrast in the picture. The HUD is a weather
chart: isobars, wind barbs and front symbols drawn in thin lines on the visor (Kittiwake), a brass pressure gauge (Kettle),
almost nothing (on foot). Type: Big Shoulders Display for headings, Barlow Condensed for the rest.

## Code

Plain scripts under one namespace `SR`, one system per file, three.js r187 with the r128 layer. Load order in
`index.html`. Units: metres, seconds, radians; +Y up; yaw 0 faces +Z, positive yaw turns toward +X; a character's left is +X.

* Simulation runs at a fixed 60 Hz (`SR.STEP`); drawing interpolates. Nothing in the simulation reads a drawn mesh.
* `SR.TUNING` (core.js) holds every feel number. `SR.on / SR.emit` is the event bus.
* The world is `SR.W` (world.js): boxes with yaw, cylinders, height grids; `ground`, `ray`, `push`, `los`.
* People are `SR.Chars` on the shared 67-joint skeleton, moved by `SR.Anim` (the motion library).
* A rig is one skinned mesh whose "bones" are its **plates** (`SR.Rig`): every plate follows a body joint, and can be moved by
  itself (suit-up, shutters, vanes, forks, pods, damage) without another draw call.
* Quality: `low`, `medium`, `high` (`SR.QUALITY`); `../autores.js` handles slow frames on top.
* Saves: `localStorage` `stormrig:save` `{ v:1, ch, done:{}, best:{}, livery }`, settings in `stormrig:settings`.
* `?test` exposes `window.__sr` for the checks in `tests/`.
