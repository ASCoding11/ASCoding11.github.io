# How the people are made

`python -I build.py <kind> <Rocketbox Assets/Avatars folder> <out>` and then `node pack.mjs <out>/<kind> ../../assets/people/<kind>.glb`. Who is who (body, face, hair, colours) is in `who.py`.

1. `fit.py` bends the MakeHuman head until it has the shape of an invented face photograph (landmarks: `marks.py`).
2. `skin.py` puts the photograph on it as skin, with its light taken out, and paints what the photograph does not show.
3. `head.py` adds eyeballs, teeth, lashes and the 21 shapes the face moves with (`MORPHS`; `js/faces.js` plays them).
4. `groom.py` grows the hair as cards (`STYLES`), all cut from one picture, `assets/people/strands.webp` (`python groom.py strands.webp`).
5. `build.py` takes the head off a Rocketbox body at the collar, joins the new neck to it, brings the hands and chest to the face's colour, and writes one atlas and far versions. It uses Agent 00X's `tools/chars` as they are.

Needs Python with numpy, scipy, Pillow, OpenCV and MediaPipe, plus the MakeHuman data and the packs named in `credits/people.md`.

## Why this way

Looked at side by side: Rocketbox as it comes has good bodies and cloth but faceted, waxy heads with strips for hair; ready MakeHuman hair looks like a wig. Rocketbox bodies with fitted photographic heads came out clearly ahead at 1.5 m, for about 0.8 MB a person. Whole MakeHuman bodies were not tried on the turntable.
