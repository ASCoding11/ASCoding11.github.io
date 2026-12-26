# Tools

How the files in `assets/` were made. Nothing here is loaded by the game, and none of it runs when the site is published. The inputs are not in the repo.

- `people/`: everybody but the lead, who is built by `js/lead.js` when the game loads. `sh all.sh <Rocketbox Avatars folder> <work folder> [kinds]`, then copy `<work folder>/glb/*.glb` to `assets/people/`. `PY` is a Python with numpy, scipy and Pillow; `MESHOPT_DIR` is a folder with the `meshoptimizer` npm package. `cast.py` says who is who and what is repainted.
- `audio/sfx.py <cache>`: every sound effect. `audio/music.py`: the music, a calm and a hot mix of each fighting track. `audio/voices.py`: every line of `js/lines.js` (needs `kokoro_onnx` and its two model files, in the folder given first). Give it an older copy of `lines.js` as well and only lines that changed are said again. `audio/pack.py` puts them in the `.bin` banks that `audio.json` lists.
- `fx/atlas.py <out.webp>`: the particle sheet.
- The animation set is Agent 00X's (`../blacktie/tools/anims/`), with a few moves added from the site's animation engine by
  `moves/bake.js` (`node tools/moves/bake.js`; its list says which, and running it again replaces them). After it, raise `ANIM_VERSION` in `js/chars.js`.
