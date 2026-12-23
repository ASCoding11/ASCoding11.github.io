# WWII: Ironwing models: how to rebuild `assets/aircraft.glb`, `ships.glb`, `ground.glb` and `campaign.glb`

Every aircraft, ship, building, tree and munition in WWII: Ironwing is modelled and textured by these scripts in Blender.
Nothing is downloaded and no outside models or textures are used. The site has no build step; these files are only for
changing the models later.

## What you need

- Blender as a Python module: `pip install bpy numpy pillow` (built and tested with bpy 5.3 on Python 3.13).
- Node 18 or newer with `npm i @gltf-transform/core@4 @gltf-transform/extensions@4 @gltf-transform/functions@4 meshoptimizer sharp`.
- Nothing else: the shape helpers (`geo.py`, first written for WWII: Frontline's weapons) live in this folder.

## Rebuild

```sh
cd e63334287a3deaa3/ironwing/tools/vehicles; export GT_MODULES=/path/to/node_modules O=/tmp/iw CACHE=/tmp/iwcache
TEX=2048 THREADS=2 python build.py $O all   # or any of: fighter raider bomber torpedo dive jet ejet heron | aircraft | ships | tanker | ground
node pack.mjs ../../assets/aircraft.glb $O/air_fighter.glb $O/air_raider.glb $O/air_bomber.glb $O/air_torpedo.glb $O/air_dive.glb
node pack.mjs ../../assets/ships.glb $O/ship_carrier.glb $O/ship_destroyer.glb $O/ship_cruiser.glb
node pack.mjs ../../assets/ground.glb $O/ground.glb
# the campaign's later types (the two jets, the Heron bomber, the fleet tanker) are one file of their own
node pack.mjs ../../assets/campaign.glb $O/air_jet.glb $O/air_ejet.glb $O/air_heron.glb $O/ship_tanker.glb
# last, after any change to any of the four: the lighter copies that Low draws (assets/lite.gz)
node lite.mjs ../../assets
```

`TEX` is the size of the largest baked texture sets (2048 shipped, for the two aircraft you fly, each ship and the ground;
the other aircraft get half of it). `TEX=0` skips the bake and leaves plain colours: a type then takes seconds instead of
minutes, which is the way to work on a shape. With 2048 on 2 Cycles threads an aircraft you meet takes about 1½ minutes, the
two you fly 5, a ship 5 to 9 and the ground 10. **`CACHE=<folder>`** keeps what Cycles baked for each set
(`<kind>_<size>.npz`), so a change to a painter alone (the `*paint.py` files) runs again in a fraction of that; a
kept bake that no longer fits the model is noticed and baked again (aircraft nearly always are: Blender's decimation comes
out a little different on every run, and moves their whole atlas; ships and the ground come out the same each time). The maps are also written as PNGs to
`$O/tex/`. The pack step prints the size of every texture.
`view.html` is a small model viewer: serve the repo, then open
`/e63334287a3deaa3/ironwing/tools/vehicles/view.html?f=../../assets/aircraft.glb&n=fighter` (`&az=`, `&el=`, `&d=`
set the camera, `&lod` shows the far mesh, `&dead` the wrecked building).

## Files

- `lib.py`: scene reset, named materials, per-face vertex-colour paint, a ray-cast ambient-occlusion bake into the
  vertex colours (Cycles can't bake vertex colours without a display), box-projected UVs in metres for the game's
  tiling detail textures, pivots, decimation, export.
- `aircraft.py`: the eight types (`fighter`, `raider`, `bomber`, `torpedo`, `dive`, and for the later missions `jet`
  the Whistler, `ejet` the enemy Wraith and `heron` our twin-engined bomber): lofted fuselages, wings with real aerofoil
  sections, radial engines with their cylinders behind the cowl or in-line and jet intakes and pipes, twisted propeller
  blades, gear with doors and tyres, framed canopies over a cockpit with its panel, seat and crew, gunners' positions,
  aerials, and the two bombs and eight rockets under the fighter; `_lod1` is a decimated far copy. While it is built every
  part has a material named for what it is (`z_fus`, `z_wing`, `z_tyre` ...), which `planepaint.py` reads. A type's livery
  is baked in, so the type decides the side: `jet` and `heron` are ours, `ejet` theirs.
- `kit.py`: `Kit`, the shape helper of the ships and the ground (box, prism, lathe, tube, railings, nets). What is added
  inside `with k.big():` also goes into the far copy; the rest is left out of it.
- `ships.py`: the carrier, destroyer, cruiser and the fleet `tanker` (an oiler: bridge amidships, funnel aft, catwalks,
  kingposts): a hull lofted from waterlines, superstructure with bridge windows and wings, gun turrets, light guns with
  their crews, torpedo tubes, directors, tripod masts with radars and rigging, boats, rafts, a floatplane on the cruiser.
- `ground.py`: hangars, fuel tanks, AA and flak sites, radar mast, control tower, barracks, bunker, depot and the practice
  raft (each intact and as a wreck of its own, with a far copy of both), palms, broadleaf trees and a bush made of leaf
  cards, and the bomb, rocket and torpedo.
- `texbake.py`: the texture sets, the same way as WWII: Frontline's weapons
  (`../../../ironveil/tools/weapons/build.py`): every part of a model is unwrapped into one atlas, then Cycles bakes what
  the surface is (the paint scheme, position, normal, which material, convex edges and occlusion) and a painter works out
  in numpy what happened to it. A height field becomes the normal map. Out come `<kind>_albedo` (sRGB), `<kind>_normal`
  and `<kind>_orm` (occlusion, roughness, metal) as the material `tex_<kind>`. `deck_set` makes the flight deck's tiling
  planks (34 m square, repeating along the deck).
- `planepaint.py`: camouflage, panel lines with rows of rivets, hatches, chipped paint, walkways, exhaust, gun soot, oil.
  `shippaint.py`: splinter camouflage, plating seams, portholes, rust, weed at the waterline, salt, soot, deck planks.
  `groundpaint.py`: board-marked concrete, corrugated iron, sandbags, canvas, scorching on the wrecks.
- `lite.mjs`: reads the four packed files and writes `assets/lite.gz`: for every larger piece, two or three shorter lists of
  triangles over the same points (how far a surface may move is set at the top: 1 to 8 cm for aircraft, 5 to 50 cm for
  ships). The model files themselves are not changed. `tests/play.js low` fails when the lists no longer fit the models.
- `split.mjs` (run by `pack.mjs`): moves the normal and the occlusion-roughness-metal pictures of a packed file into
  `<file>-maps.bin` beside it, byte for byte. three.js fetches that file by itself when a material asks for one of them; on
  Low, `js/art.js` takes the asking out, so Low downloads 3.2 MB less. Commit both files together.
- `build.py`: the driver. `pack.mjs`: welds, de-duplicates and meshopt-compresses a GLB (it keeps materials apart
  and keeps empty nodes, because the game reads both by name), turns the baked textures into WebP and points each
  `tex_` material's occlusion at its ORM map.

## Conventions the game relies on

- Blender frame: nose or bow along -Y, up +Z, the right side is -X. The glTF export turns that into the game's
  forward +Z, up +Y. Sizes are real metres.
- The baked sets (`tex_<kind>`, `tex_ground`, `tex_deck`) carry their textures and `js/art.js` keeps them; ships and ground
  still get their team's tint. The people aboard are the same set under a second name, `tex_<kind>_crew`, so that the game
  can hide them once a ship is sinking or an aircraft is lost. Every other material is only a name (`paint`, `dark`,
  `glass`, `canopy`, `rail`, `net`, `leaf`, `bark` ...) that `js/art.js` swaps for its own. The far copies (`_lod1`) are
  vertex-coloured (linear), with occlusion multiplied in.
- Node names are the contract listed in the WWII: Ironwing section of the repo `README.md`. Moving parts are separate nodes
  with their origin on the hinge: besides the gear, props and control surfaces, every aircraft has `<kind>_wingOut`
  (its left wing's outer panel, which breaks off when it is shot down), the fighter `fighter_canopy` (the hood, which
  slides back along -Z), `fighter_bomb0`/`1` and `fighter_rocket0..7` (even numbers left, odd right, counted from the
  wing root out; the game hides each as it leaves), the jets `<kind>_gearN` (the nose leg, folding forward), the level bomber `bomber_bayL` / `bomber_bayR` (bomb-bay doors, hinged on their outer edges)
  and every ship `<kind>_radar0..` (aerials that turn about Y). Root names must be unique
  across all four files: the game puts every root in one table (two models once both called `torpedo` broke the
  torpedo bomber).
- Gameplay never reads the meshes. If a ship's deck height, length or beam, or the carrier's island, changes here,
  change `SHIP` in `js/art.js` and the matching numbers in `js/units.js` too.
- Budgets: 20k to 45k triangles per aircraft and 30k to 51k per ship, with far copies of 2k to 5k that take over at 450 m
  for aircraft and at twelve ship's lengths for ships (sooner on Low); buildings 2k to 8k each; trees about 400 because
  they are instanced by the hundred.
- No national, political or hate symbols and no hull numbers: our side wears a yellow band, theirs a white chevron.
