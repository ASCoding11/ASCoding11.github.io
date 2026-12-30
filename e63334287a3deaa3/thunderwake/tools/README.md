# How Thunderwake's models, places, people and sound are made

Everything in `assets/` is made by a script here, so it can be changed and made again. Nothing in this folder is loaded by
the game. The scripts need, once per machine (all of it outside the repo):

```sh
python3 -m venv venv && venv/bin/pip install bpy numpy scipy pillow shapely trimesh embreex xatlas soundfile kokoro-onnx   # bpy is Blender without its window
npm i meshoptimizer                                  # set MESHOPT_DIR to the folder this was run in
apt-get install -y ffmpeg                            # if it is not there: for the MP3s
```

| What | Scripts | From |
|---|---|---|
| **People** (`assets/people/*.glb`) | `people/people.py` binds an avatar; `people/dress.py` cuts its clothes, beard and hair on the body (`cast.py` who they are, `wardrobe.py` what they wear); `pack.mjs` packs; `look.py` draws a picture | Microsoft Rocketbox avatars (MIT): `git clone --filter=blob:none --no-checkout https://github.com/microsoft/microsoft-rocketbox`, then `git sparse-checkout set` only the ones wanted. Each is bound to one 67-joint skeleton (`people/skeleton.json`), so every clip plays on everybody |
| **Motion** (`assets/anim/`) | `../blacktie/tools/anims/` (its README); `anims/add.py` adds the clips only this game has (the two jumps backwards) | Rocketbox clips (MIT), 100STYLE (CC BY 4.0), CMU motion capture, Quaternius (CC0), retargeted, looped, grounded |
| **Beasts** (`assets/beasts/*.glb`) | `beasts/beasts.py` (animals), `serpent.py`, `clay.py`, `chariot.py`; `build.sh` | The animals are Rocketbox's (MIT) reshaped; the rest is cut from distance fields in code |
| **Places and props** (`assets/world/`) | `world/geo.py`, `bits.py`, `land.py` are the kit; `yard`, `ch1`, `selvik`, `mound`, `floe` are the maps, `props.py` the hammer and everything held or thrown; `textures.py` the shared sheet; `build.sh <map> [-q]` makes one (`-q`: rough light, for trying things; **always finish without it**) | Light and openness are worked out once and read by every material; scans from Poly Haven (CC0) |
| **Voices** (`assets/audio/vo*.bin`) | `audio/voices.py <folder with kokoro.onnx and voices.bin> <cache>` reads `js/lines.js` | Kokoro (Apache-2.0), the v1.0 files from github.com/thewh1teagle/kokoro-onnx/releases. Only lines that changed are said again |
| **Sounds** (`assets/audio/sfx.bin`) | `audio/sfx.py <cache> [names]` | Worked out from numbers |

Lessons worth keeping:

* three.js r187 with the site's r128 layer: `TextureLoader` callbacks are `undefined`, never `null`; the meshopt decoder must
  be ready before the first GLB; `Material.clone()` drops `onBeforeCompile` and `customProgramCacheKey`.
* Meshes with `KHR_mesh_quantization` and meshopt compression are a fifth of the size of plain ones and load faster.
* The game steps at a fixed 60 Hz and draws in between. Tests step it by hand (`../tests/`).
* Look at everything from the camera the player has, in the light it will be seen in, before calling it done.
