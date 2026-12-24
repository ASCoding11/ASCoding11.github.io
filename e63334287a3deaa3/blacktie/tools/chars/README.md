# People build scripts (Agent 00X)

Make the seventeen people in `../../assets/` from avatars of the Microsoft Rocketbox library (MIT; credits in
`../../CREDITS.md`). The game never runs these.

- Needs Python 3 with `numpy`, `scipy` and `pillow`, and Node with `meshoptimizer` (`npm install meshoptimizer` in any
  folder outside the repo; point `MESHOPT_DIR` at it).
- Sources (not committed, about 1 GB): `ANIM_WORK=~/animwork sh ../anims/fetch.sh people` fetches just the avatars named in
  `cast.py` into `$ANIM_WORK/rocketbox`.

```
export MESHOPT_DIR=~/meshopt
sh all.sh ~/animwork/rocketbox/Assets/Avatars ~/people [kinds]      # about 20 seconds; no kinds named: all seventeen
cp ~/people/glb/*.glb ../../assets/                                 # then bump VERSION in ../../js/chars.js
```

The same sources give the same bytes. `all.sh` also rewrites `rig.json`, which the motion library is baked on: after
changing `agent` or `civf1`, bake the library again (`../anims/README.md`).

## Files

- `cast.py`: who is in the cast. Per kind: the avatar, texture sizes, parts left off (`skip`: a holstered pistol), whether
  the arms or legs are bare, and `ops`, small functions that recolour cloth or paint something out of a texture (the
  agent's suit to near-black, his tie to black silk and his hair to dark brown, the guards' clothes to Halcyon's petrol, slate and
  grey with its orange badge over whatever was sewn on there, name tapes, flags and lettering to blank cloth). `hair` says where hair
  is painted on the head, `sleeves` how the jacket's sleeves are cut to the arm (`taper` in `people.py`). Nothing on
  anyone may read as police or carry a real name, flag or brand.
- `people.py`: one avatar to `raw.json` and `raw.bin` (mesh, skin weights, joints) and its texture atlas. The mesh is never re-posed:
  each game joint takes its Biped bone's place, turned the way the game's joint would be in that same pose (the notes at
  the top say how).
- `pack.mjs`: writes the `.glb`: `Body`, two lower-detail copies (`LOD1`, `LOD2`, 36% and 12% of the triangles, made here:
  they share the full one's vertices) and the `Hair` cards, in small vertex formats with meshopt compression.
- `rig.py`: writes `rig.json`: the agent's skeleton, and how each Biped bone is turned from its game joint, for
  Rocketbox's own clips.
- `skeleton.json`: the 67 joints' names, parents and rest pose (the names and directions of Quaternius' Universal
  Animation Library).
- `fbx.py`: a small reader for binary FBX files.

## Adding a person

Pick an avatar (each folder in the library has a picture of its avatar), add a line to `CAST` in `cast.py`, name the kind
in `all.sh`, build, look at the atlas in `~/people/raw/<kind>/`, then list the body in `BODIES` and `KINDS` in
`../../js/chars.js` and credit it in `../../CREDITS.md`.
