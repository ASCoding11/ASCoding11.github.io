# How Stormrig's models, places, people and sound are made

Everything in `assets/` is made by a script here, so it can be changed and made again. Nothing in this folder is loaded by
the game. The scripts need, once per machine (all of it outside the repo):

```sh
python3 -m venv venv && venv/bin/pip install bpy numpy scipy pillow shapely trimesh embreex xatlas soundfile kokoro-onnx   # bpy is Blender without its window
npm i meshoptimizer                                  # set MESHOPT_DIR to the folder this was run in
apt-get install -y ffmpeg                            # if it is not there: for the MP3s
```

| What | Scripts | From |
|---|---|---|
| **People** (`assets/people/*.glb`) | `people/all.sh <Avatars> <work> [kinds]`; who they are: `people/cast.py` | Microsoft Rocketbox avatars (MIT): `git clone --filter=blob:none --no-checkout https://github.com/microsoft/microsoft-rocketbox`, then `git sparse-checkout set` only the ones wanted. Each is bound to one 67-joint skeleton (`people/skeleton.json`), so every clip plays on everybody, and the avatars' 28 small bones of the face become 14 joints of our own (`FACE` in `people.py`). Several avatars share one head: look at the whole cast side by side before choosing. `'head'` in `cast.py` puts somebody else's head on a body |
| **Motion** (`assets/anim/`) | `../blacktie/tools/anims/` (its README) | Rocketbox clips (MIT), 100STYLE (CC BY 4.0), CMU motion capture, Quaternius (CC0), retargeted, looped, grounded |
| **More walks and runs** (also `assets/anim/`) | `node tools/moves/bake.js` writes every recipe of `moves/moves.json` into the library (and takes out the ones it wrote before); `--check` says how far a MotionKit move is from the game's own. Then raise `ANIM_VERSION` in `js/chars.js` | `../motionkit/`: a move and its sliders, put on the game's skeleton |
| **Suits, machines, props** (`assets/rigs/*.glb`) | `rigs/hs.py` is the kit (lofts, panels, rivets, tubes, lathes, text, ambient shade); `kettle.py`, `kittiwake.py`, `machines.py`, `props.py` use it; `rigpack.mjs` packs | Drawn in code. `PEOPLE_RAW` is the people's work folder: the suits are cut to fit Kit's body. One skinned mesh a machine, its "bones" the rigid plates, two levels of detail |
| **Places** (`assets/world/`) | `world/geo.py` and `bits.py` are the kit; `mine.py` is a level: its rooms, props, lamps, solids and named spots; `textures.py` makes the shared texture array; `pack.mjs` packs; then `see.js` lists what can be seen from where in the mine (run it after every change to the mine) | Rock is cut from a distance field; light and openness are worked out once and read by every material; scans from Poly Haven and ambientCG (CC0) |
| **Smoke, fire, splashes, foam** (`assets/fx/*.webp`) | `fx/foam.py <out.webp>` (half a minute), then `fx/atlas.py <out.webp> <foam.webp>`: the sheet of sixteen little pictures the particles use, one of them cut from the foam; `fx/cloud.py <out.webp>` (two minutes, 4 GB): a square of storm cloud, lit from five sides | Worked out from numbers |
| **Voices** (`assets/audio/vo*.bin`) | `audio/voices.py <folder with kokoro.onnx and voices.bin> <cache>` reads `js/lines.js` | Kokoro (Apache-2.0), the v1.0 files from github.com/thewh1teagle/kokoro-onnx/releases. Only lines that changed are said again |
| **Mouths** (`js/mouths.js`) | `audio/mouths.py <folder with kokoro.onnx and voices.bin> <the voices' cache>`, after `voices.py` | The speech model says every line once more and also tells how long each sound is; it stops if that is not the recording we have. Needs `pip install onnx` |
| **Sounds** (`assets/audio/sfx.bin`) | `audio/sfx.py <cache> [names]` | Worked out from numbers; the five grunts start from the speech model, so the first build needs `TTS=<folder with kokoro.onnx and voices.bin>` |
| **Music** (`assets/audio/mu_*.mp3`) | `audio/music.py <cache> [names]` | Written and played in the script; loop points go into `audio.json`. `mine` and `eye` have a second, harder layer for `SR.Audio.heat(k)` |

Lessons worth keeping:

* three.js r187 with the site's r128 layer: `TextureLoader` callbacks are `undefined`, never `null`; the meshopt decoder must
  be ready before the first GLB; `Material.clone()` drops `onBeforeCompile` and `customProgramCacheKey`.
* Meshes with `KHR_mesh_quantization` and meshopt compression are a fifth of the size of plain ones and load faster.
* Wear and rust are drawn to one scale in metres, so the texture positions of a machine have to be honest ones. `rigpack.mjs`
  lays out again every flat piece (over 4 cm, and open enough to be seen) whose texture was stretched or ran round a disc, and
  moves each connected piece into the 0..16 range whole. Wrapped point by point, half the Hermit looked like polished wood.
  `reorderMesh` renumbers the index list it is given, in place: read the old numbers before calling it.
* The game steps at a fixed 60 Hz and draws in between. Tests step it by hand (`../tests/`).
* Look at everything from the camera the player has, in the light it will be seen in, before calling it done. Most of what
  was wrong here was only wrong from there: a suit that read as a slim man with a barrel, a headlamp that burned out every
  wall, a camera inside a boss.
