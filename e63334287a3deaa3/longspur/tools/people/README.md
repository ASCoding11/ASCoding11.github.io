# People build scripts (Longspur)

Make the bodies and heads in `../../assets/people/` from avatars of the Microsoft Rocketbox library (MIT; credits in
`../../CREDITS.md`). The game never runs these. They began as a copy of Agent 00X's `../../../blacktie/tools/chars/`.

What is different here: each avatar is cut in two at the base of the neck, so the game can put any head on any body of
the same build, and the cloth is bleached, so the game can dye it. How that works is at the top of `people.py`; how the
game uses the files is at the top of `../../js/people.js`.

- Needs Python 3 with `numpy`, `scipy` and `pillow`, and Node with `meshoptimizer` (`npm install meshoptimizer` in any
  folder outside the repo; point `MESHOPT_DIR` at it).
- Sources (not committed): a checkout of https://github.com/microsoft/microsoft-rocketbox. Only the avatars named in
  `cast.py` are needed, each one's `Export/<name>.fbx` and `Textures/` folder (a blobless clone and a checkout of just
  those paths is a few hundred MB instead of several GB).

```
export MESHOPT_DIR=~/meshopt
sh all.sh ~/microsoft-rocketbox/Assets/Avatars [kinds]      # about 25 seconds a kind; no kinds named: all of them
```

`all.sh` writes straight into `../../assets/people/` (or into `$OUT`, to look at a build before it replaces the files): `b_<kind>.glb` and `h_<kind>.glb`, and each again as `..._s.glb`
with its pictures at half size, which phones and the Low setting load. Delete the old files first if a kind lost its
body or its head, then bump `VERSION` in `../../js/people.js`. The working files go to `$RAW` (default
`/tmp/longspur-people`), one folder a kind; `zones.jpg` there shows what each dye will colour (red the first, blue the
second), which is the thing to look at after changing a rule.

`../../../peoplekit/tools/` uses these scripts too, with its own cast (`CAST_DIR`), for the people in other games. Two rules
in a cast are only for it: `bw` (how strongly the second dye takes, point by point) and `zone` (which garment a point is on).

## Files

- `cast.py`: who is in the cast. Per kind: the avatar (`src`), which half to make (`only`), the two dye rules (`a`, `b`:
  which part of the picture takes each dye, said in terms of where it is on the body and what colour it is now), and
  small fixes: `ops` recolour or paint something out of a picture, `cut` leaves triangles off (a name badge). The rules
  are built from the little helpers at the top (`hue`, `lum`, `isle`, `both`, `either`, `no`).
- `people.py`: one avatar to raw meshes, joints and pictures. The mesh is never re-posed: each game joint takes its Biped
  bone's place, turned the way the game's joint would be in that same pose. It also measures what the game's hats and
  bandanas are fitted to (`eyes`, `skull`) and the skin colours the game matches hands and collars to (`tone`, `throat`).
- `pack.mjs`: writes the `.glb` files: the main mesh, two lower-detail copies that share its vertices (`LOD1`, `LOD2`:
  42% and 15% of the triangles), the `Collar` or the `Hair`, in small vertex formats with meshopt compression.
- `fbx.py`: reads the avatars' binary FBX files (Agent 00X's, and `shapes()`, which reads the face shapes in `<name>_facial.fbx`).

A head built since 26 December 2026 also has a face that moves: `people.py` (`SHAPES`, `moves()`) adds up some of the avatar's
face shapes into a blink, an open jaw, a smile, a raised brow and effort, and `pack.mjs` writes them as `_MOVE0` to `_MOVE3`.
The manifest gains `moves` (metres for a full one of each), `ball` (the middle of each eye) and `iris` (its colour). The
head's picture is 1024 across (512 in `_s`), some of the light baked into the photograph is evened out, and the inside of the
mouth is kept (`'shut': 1` in a cast leaves it out). Longspur's own heads in `../../assets/people/` were built before that and
have none of it (nor of `../../../peoplekit/tools/sculpt.py`, which a cast entry's `sculpt` turns on: features with real height, the light taken out of the skin): its game would need `../../../peoplekit/people.js`'s `RP.face` first, so don't rebuild them on their own.

## Adding a person

1. Pick an avatar whose clothes could pass for the 1880s once dyed (a shirt, a waistcoat, a jacket, a long coat, plain
   trousers; nothing with lettering, zips that show, or shorts). Add it to `cast.py` with rules for its two dyes.
2. Build it and look at `zones.jpg`. Cloth the rules miss stays its modern colour.
3. Add the kind to `BODY` or `HEAD` in `../../js/people.js` (what its dyes are, and who may wear it) and to the table in
   `../../CREDITS.md`.

Heads with a modern cap or hat modelled on them are left out (`'only': 'body'`): a hat here is made by the game.
