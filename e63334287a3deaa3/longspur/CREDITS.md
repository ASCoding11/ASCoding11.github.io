# Credits for Longspur

Everything you see and hear in Longspur is made in code for this game (the land, the town, the animals, the guns, the
hats, gun belts, bandanas and skirts people wear, the sounds and the tune), except what is listed here. The town, the
basin, the people and the story are invented.

| What | From | Licence |
|---|---|---|
| How people stand, walk, run, creep, flinch and fall | The site's MotionKit (`../motionkit/`), whose moves were cut from motion capture. Longspur uses moves from all four of its sources: **the 100STYLE Dataset** by Ian Mason (https://ianxmason.github.io/100style/), the **CMU Graphics Lab Motion Capture Database** (https://mocap.cs.cmu.edu/, created with funding from NSF EIA-0196217), the **Universal Animation Library** by Quaternius (https://quaternius.com/) and the **Microsoft Rocketbox Avatar Library** (https://github.com/microsoft/microsoft-rocketbox) | CC BY 4.0; free to use inside a product; CC0; MIT. The full list of clips and the licence notices are in `../motionkit/CREDITS.md`, which stays with the moves |
| The people: their bodies, faces, hair and hands, and the cloth they wear (`assets/people/`) | Avatars from the **Microsoft Rocketbox Avatar Library** (https://github.com/microsoft/microsoft-rocketbox), changed for this game by `tools/people/` (the table and the notice are below) | MIT, Copyright (c) 2020 Microsoft |
| The horse: its body, and the coat, skin and muscle pictures on it (`assets/horse/`) | **"HORSE [DRAFT HORSE]"** by **BlueMesh** (https://sketchfab.com/3d-models/horse-draft-horse-725065392aad4b04b7a172f8cd965497), changed for this game by `tools/horse/` (what was changed is below) | CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/) |
| Unpacking those files | **meshoptimizer** decoder by Arseny Kapoulkine (`../motionkit/meshopt_decoder.js`) | MIT, notice in the file |
| Lettering | Rye and Zilla Slab, from Google Fonts | SIL Open Font License 1.1 |
| Drawing | three.js r187 (`/lib/three/r187/`) | MIT |

The 100STYLE and CMU licences, and the horse's, ask that players can find these names: they are at the bottom of the
Settings screen, in English and Spanish (`js/hud.js`, `es.js`). Which move each kind of person uses is in `js/motion.js` (`motion.TEXT` and
`FALLS`); each clip's own source is its `src` in `../motionkit/clips/clips.json`.

## The horse (`assets/horse/`)

This work is based on "HORSE [DRAFT HORSE]" (https://sketchfab.com/3d-models/horse-draft-horse-725065392aad4b04b7a172f8cd965497)
by BlueMesh (https://sketchfab.com/VapTor) licensed under CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/).

What was changed, all by `tools/horse/` (its README says how to run it): only the body was kept (not the model's
strand hair or its eye spheres); the heavy draft horse was reshaped into a lighter riding horse (finer legs, smaller
hooves and head, a lighter neck, the leg feathers trimmed, the hanging lower lip closed), its head was reshaped (a
shallower muzzle, a rounder jaw with the throat tucked up behind it, a narrower face, longer ears, and the eye sockets
rebuilt so that the lids lie on the eyes) and it was scaled to 1.66 m at the withers; it was given this game's own skeleton of 38 joints and new skin weights; its colour picture was turned into a
picture of how light the hair is, so the game can colour five coats and their markings itself; eyes that can shut, a
tail dock, and a mane, forelock, eyelashes and tail made of hair cards were added; two lower-detail copies and a half-size copy of the pictures were
made. The saddle, bridle, the dark under its hooves and the way the horse moves are made in code for this game.

The model's files were taken from a public copy on GitHub (github.com/yuhandemian/Web_MID_G-1, `myWebMid/models/horse/`,
with the licence file Sketchfab puts in every download); the licence was checked against the model's own Sketchfab page.

## The people (`assets/people/`)

Every body and every head is cut from a Rocketbox avatar by `tools/people/` (its README says how): each avatar is cut in
two at the base of the neck, bound to the game's own skeleton, given two lower-detail copies and a half-size copy of its
pictures for phones, and its clothes are bleached so the game can dye them. Modern lettering and badges are painted out.
All the men share one skeleton and all the women another, so the game puts any head on any body. The library's people
are made-up characters, not real ones, and so is everyone in Longspur.

| File | Rocketbox avatar | File | Rocketbox avatar |
|---|---|---|---|
| `b_vest`, `h_vest` | Professions/Business_Male_04 | `b_suit`, `h_suit` | Professions/Business_Male_05 |
| `b_hunter`, `h_hunter` | Adults/Male_Adult_05 | `b_duster`, `h_duster` | Professions/Medical_Male_03 |
| `b_wool`, `h_wool` | Adults/Male_Adult_07 | `b_plaid` | Professions/Delivery_Male_01 |
| `b_tweed`, `h_tweed` | Adults/Male_Adult_03 | `b_work` | Professions/Wood_Male_01 |
| `b_linen`, `h_linen` | Adults/Male_Adult_14 | `b_ranch` | Professions/Gardener_Male_01 |
| `b_rolled`, `h_rolled` | Adults/Male_Adult_08 | `h_h_curly` | Adults/Male_Adult_12 |
| `b_shirt`, `h_shirt` | Professions/Business_Male_06 | `h_h_dark` | Professions/Medical_Male_01 |
| `b_jacketf`, `h_jacketf` | Professions/Business_Female_02 | `b_apron` | Professions/Chef_Female_01 |
| `b_coatf`, `h_coatf` | Adults/Female_Adult_09 | `h_sheriff` | Adults/Female_Adult_04 |
| `b_blouse`, `h_blouse` | Adults/Female_Adult_15 | `h_leatherf` | Adults/Female_Adult_07 |
| `b_knit`, `h_knit` | Adults/Female_Adult_02 | `b_brownf`, `h_brownf` | Professions/Business_Female_03 |

Each name is a `.glb` and a `_s.glb` (the copy with half-size pictures). `tools/people/fbx.py`, which reads the
library's files, is a copy of Agent 00X's (`../blacktie/tools/chars/fbx.py`), made for this site.

### Microsoft Rocketbox Avatar Library: licence notice

MIT License

Copyright (c) 2020 Microsoft

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation
files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy,
modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the
Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the
Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE
WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR
COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR
OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

## Everything else

The animals began as a copy of Long Hunt's (`../longhunt/js/animals.js`), which was made for this site; the horse is Longspur's own build.
