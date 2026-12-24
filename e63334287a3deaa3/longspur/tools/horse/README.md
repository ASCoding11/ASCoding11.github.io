# Horse build scripts (Longspur)

Make `../../assets/horse/horse.glb` and `horse_s.glb` from one free model, "HORSE [DRAFT HORSE]" by BlueMesh (CC BY 4.0;
the credit the licence asks for, and the list of what is changed, are in `../../CREDITS.md`). The game never runs these.
How the game uses the files is at the top of `../../js/horse.js`; the saddle and bridle are made in `../../js/tack.js`
from measurements these scripts write into the file.

- Needs Python 3 with `numpy`, `scipy` and `pillow`, and Node with `meshoptimizer` (`npm install meshoptimizer` in any
  folder outside the repo; point `MESHOPT_DIR` at it).
- Source (not committed): the model's glTF download, a folder holding `scene.gltf`, `scene.bin`, `textures/` and
  `license.txt`. Get it from its Sketchfab page (free account) or from the public copy named in `CREDITS.md`. Only its
  mesh "BASE LOW" is used.

```
export MESHOPT_DIR=~/meshopt
python3 -I -B horse.py ~/horse-model /tmp/horse-out          # about 12 seconds: raw meshes, pictures and horse.json
node pack.mjs /tmp/horse-out ../../assets/horse              # writes horse.glb and horse_s.glb
```

Then bump `VERSION` in `../../js/horse.js`, so browsers fetch the new file, and look at the horse again in the game:
standing from every side, the head close up, and each gait as a film strip (bare and ridden). `-B` keeps Python from
leaving a `__pycache__` folder here.

## Files

- `gltfio.py`: reads the source's `.gltf` and `.bin`.
- `skel.py`: the game's own skeleton, 38 joints placed on this body: a real horse's leg joints (shoulder blade,
  shoulder, elbow, knee, fetlock, hoof; hip, stifle, hock, fetlock, hoof), four in the back, three in the neck, head,
  jaw, ears and five in the tail. `../../js/horse.js` poses these by name.
- `shape.py`: the body. Works out how each joint moves the skin (the skin weights), then reshapes it joint by joint:
  `shapes` holds how much each part is thinned or shrunk (finer legs, smaller hooves and head, a lighter neck, a
  narrower barrel), `trim_feather` takes the long hair off the lower legs and `close_mouth` shuts the hanging lip. It
  then scales the horse to 1.66 m at the withers (`WITHERS`), hands the head to `head.py`, sets eyes in the sockets and
  grows the tail's dock. The ear joints are only allowed the ear's own flap: left to itself the weighting gave them the
  top of the skull, and the forehead moved when an ear turned.
- `head.py`: the head, reshaped from a draft horse's to a stock horse's, working in the head's own directions (down
  the face, toward the forehead, sideways). `sculpt` tucks the throat up behind the jaw, makes the muzzle shallower and
  the face narrower, and adds the bone that shows (the facial crest, the arch over the eye, the hollow above it).
  `eye` rebuilds each socket: the source's is a funnel with the lids' edge a centimetre out from a hole, so the ball is
  brought forward, the lids' edge is redrawn as an almond and laid on the ball, and the skin round it is smoothed. It
  also works out the blink: how far each point of the lids turns, about a line through the middle of the ball, when
  the eye shuts. That goes into the body's spare vertex attribute (`_MAT`: x upper lids, y lower lids) and the line
  into `info.lids`; eyelashes carry the same turn, with a `kind` of 0.5 to mark them.
- `paint.py`: the pictures. `detail` (how light the hair is against a plain coat, its roughness, the white the source
  painted down the face), `masks` (bare skin, hoof horn, the eye and the dock) and `normal` (the muscle and hair
  relief). The game colours the coat from these, so there is one set for every coat.
- `hair.py`: the mane, forelock, eyelashes and tail as cards, and the picture of strands they carry (two kinds of lock for the
  mane, two for the tail, which fray toward the tip).
- `horse.py`: runs the others in order and writes the measurements the game needs into `horse.json` (`info`: the
  joints, the eyes and the lines their lids turn about, muzzle, mouth corner and brow, the girth, and `rings`, the barrel's outline every 4 cm, which the
  saddle and blanket are laid on).
- `pack.mjs`: writes the `.glb` files: the body, two lower-detail copies (`LOD1`, `LOD2`: 40% and 13% of the
  triangles), the hair, and the pictures as WebP, in small vertex formats with meshopt compression. `_s` is the same
  with half-size pictures.

## Changing it

- A different build of horse: change the numbers in `shapes` in `shape.py`, then check that the hooves still stand on y = 0 and that
  the saddle still sits (the game reads the new measurements by itself).
- A different head: the numbers in `sculpt` in `head.py` (each is a distance in metres or a share of the width), then
  look at the bridle: `../../js/tack.js` fits it to the measurements, but check the bit still sits at the mouth's corner.
- A new coat: nothing here. Add a line to `COATS` in `../../js/horse.js`.
- Longer or fuller hair: the numbers in `hair.py` (`mane(...)` rows and the tail's `rings`).
