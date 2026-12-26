# Stormrig credits

Every outside asset in this game, where it came from and its licence. Everything else was made for it by the scripts in
`tools/` or in code in `js/`: the coast, the mine, the town, the boats and everything in them, the suits, the machines, the
props, the effect pictures, the sounds, the music, the authored poses, the story and every word of it. The people, places,
companies and machines are invented.

## Characters (`assets/people/*.glb`)

All the people are avatars from the **Microsoft Rocketbox Avatar Library** (https://github.com/microsoft/microsoft-rocketbox),
MIT License, Copyright (c) 2020 Microsoft (the full notice is at the end of this file). They were changed for this game by
`tools/people/`: bound to one skeleton with a simpler set of joints in the face, given lower-detail copies, their textures packed into one picture each and resized,
clothes recoloured and dirtied, lettering and badges painted out. The library's people are made-up characters, not real ones.

| File | Rocketbox avatar | In the game |
|---|---|---|
| `kit.glb` | Adults/Male_Adult_12 | Kit Tregear (the face under the helmet too: `kitsuit.glb`) |
| `kitsuit.glb` | Professions/Sports_Male_01 | the under-suit, with Kit's head |
| `morwenna.glb` | Professions/Construction_Female_01 | Morwenna Nance |
| `vane.glb` | Professions/Business_Female_02 | Hester Vane |
| `hand.glb` | Professions/Delivery_Male_01 | a Wrecker, hand |
| `lampman.glb` | Professions/Fire_Male_02, with the head of Professions/Fire_Male_05 | a Wrecker, lampman |
| `stoker.glb` | Professions/Fire_Male_07 | a Wrecker, stoker |
| `foreman.glb` | Adults/Male_Adult_05 | the foreman |
| `denzil.glb` | Adults/Male_Adult_03 | Denzil, taken prisoner |
| `jago.glb` | Adults/Male_Adult_04 | Jago, taken prisoner |
| `tamsin.glb` | Adults/Female_Adult_07 | Tamsin, taken prisoner |

The skeleton's bone names and rest orientations are those of the Universal Animation Library by Quaternius (CC0).

## Animation (`assets/anim/`)

The same motion library as Agent 00X's, made by `../blacktie/tools/anims/` (see its README): cut, looped, grounded and moved
onto the game's skeleton, so every clip is a changed copy of its source. Five more walks and runs come from the site's own
`../motionkit/` (its `CREDITS.md` has every source), changed with its sliders and put into the library by `tools/moves/bake.js`. How the suits hang, fly, land and fire is not
motion capture: those poses are written in `js/poses.js`.

| What | Source | Licence |
|---|---|---|
| The standing idles and the small habits (looking round, brushing a sleeve, rolling the neck), the agent's walk and sprint, the women's walk and run, the slow run with a weapon up, stopping, squatting behind cover, waiting, talking, listening, phoning, texting, sitting | Microsoft Rocketbox Avatar Library animations, https://github.com/microsoft/microsoft-rocketbox: `m_idle_neutral_01`, `_02`, `_08`, `m_idle_look_around_01`, `m_idle_dust_01`, `_02`, `m_idle_roll_head_01`, `m_idle_waiting_01`, `m_walk_neutral`, `m_run_slow_01`, `m_run_neutral_01` (its hands), `m_run_fast_02`, `m_run_stop`, `m_crouch_idle`, `m_gestic_talk_neutral_01`, `m_gestic_talk_relaxed_01`, `m_gestic_listen_neutral_01`, `m_cell_phone_talk_01`, `m_cell_phone_textmessage`, `m_sit_chair_idle_neutral_01`, `f_idle_neutral_02`, `f_idle_waiting_01`, `f_walk_neutral_02`, `f_run_neutral`, `f_gestic_talk_neutral_01`, `f_gestic_talk_relaxed_01`, `f_cell_phone_textmessage` | MIT, Copyright (c) 2020 Microsoft (notice below) |
| Standing, walking and sidestepping with a weapon up | **The 100STYLE Dataset - Ian Mason**, https://ianxmason.github.io/100style/, https://zenodo.org/record/8127870 (Mason, Starke and Komura, "Real-Time Style Modelling of Human Locomotion via Feature-Wise Transformations and Local Motion Phases", 2022): takes `Swat_ID`, `Swat_FW`, `Swat_BW`, `Swat_SW`, `Neutral_SR`, cut, looped and changed for this game | CC BY 4.0, https://creativecommons.org/licenses/by/4.0/ |
| The jog, walking backwards, crouched standing, walking, running and sidestepping, cowering, the rifle aim, the hooks, uppercut and kick, the swings and the chop, the throw, both jumps, the dodges, the vault, the stumble, the fall forward, the fall onto the side and the get-up from face down | CMU Graphics Lab Motion Capture Database, https://mocap.cs.cmu.edu/, trials 09_02, 14_01, 16_03, 22_12, 49_04, 77_03, 77_09, 77_10, 79_96, 80_71, 83_01, 124_07, 127_25, 135_04, 136_09, 136_11, 139_14, 139_16, 139_18, 143_20, 143_39; as glTF on each capture's own skeleton (joint rotations unchanged) from https://huggingface.co/datasets/codepawl/cmu-mocap-glb | Free to use, including in products; the data itself may not be resold (https://mocap.cs.cmu.edu/faqs.php). The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217. |
| The stokers' heavy walk | **The 100STYLE Dataset - Ian Mason** (as above): take `Heavyset_FW`, through MotionKit, slowed, the look lifted and the arms held wider | CC BY 4.0, https://creativecommons.org/licenses/by/4.0/ |
| The stokers' heavy run | CMU Graphics Lab Motion Capture Database (as above), MotionKit's jog, made heavier | as above |
| The easy walk and run of the foremen, the lampmen and half of the deckhands, and Vane's walk | Microsoft Rocketbox Avatar Library animations: `m_walk_cool_01`, `m_run_neutral`, `f_walk_self-assured`, through MotionKit | MIT, Copyright (c) 2020 Microsoft (notice below) |
| The jab and the cross and their guard, the pistol aim, driving, swimming, landings, the roll, climbing up, picking up, being hit, the stagger, the fall back, the fall from a blast, the get-up from face up, and both sides of the takedown (made in `tools/anims/pair.py` from `Idle_Shield_Break` and `LayToIdle`) | Universal Animation Library and Universal Animation Library 2, Standard editions, by Quaternius (https://quaternius.com/), from OpenGameArt | CC0 |

## Surfaces (`assets/world/world.*.webp`)

Scanned materials from **Poly Haven** (https://polyhaven.com/a/ and the name), all **CC0**, made smaller, evened out and
packed into one sheet by `tools/world/textures.py`:

| Scan | Made by | Used for |
|---|---|---|
| `rock_face_03` | Dario Barresi, Rico Cilliers | the mine's rock |
| `rock_face` | Greg Zaal, Dario Barresi | cliffs and stacks |
| `leafy_grass` | Charlotte Baglioni | grass |
| `rocky_terrain_02` | Amal Kumar | the moor from far off |
| `brown_mud_02` | Rob Tuytel | mud |
| `gravel_road` | Amal Kumar | gravel |
| `weathered_planks` | Dario Barresi, Dimitrios Savva | planks |
| `rough_wood`, `distressed_painted_planks` | Rob Tuytel | timber; painted wood |
| `brick_wall_02`, `old_sandstone_02` | Dimitrios Savva | brick; dressed stone |
| `old_stone_wall` | Charlotte Baglioni | rubble walls |
| `plastered_stone_wall`, `roof_slates_02`, `cobblestone_floor_01` | Rob Tuytel | plaster; slates; cobbles |
| `concrete_floor_worn_001` | Dimitrios Savva, Rico Cilliers | concrete |
| `rusty_metal_04` | Amal Kumar | rust |
| `metal_plate_02`, `blue_metal_plate` | Rob Tuytel | plate; painted plate (grey here) |
| `corrugated_iron_02` | Jenelle van Heerden, Sergej Majboroda | corrugated iron |

## Voices (`assets/audio/vo*.bin`)

Spoken by the **Kokoro** text-to-speech model (Kokoro-82M by hexgrad, Apache License 2.0, https://huggingface.co/hexgrad/Kokoro-82M),
run as ONNX with `kokoro-onnx` (thewh1teagle, MIT). The lines are the game's own (`js/lines.js`); no real person's voice was
copied. The five grunts in `sfx.bin` start from the same model. Every other sound, and all the music, is worked out from
numbers by `tools/audio/`.

## Code and type

| What | Source | Licence |
|---|---|---|
| three.js r187 with `GLTFLoader` and `SkeletonUtils` | the site's own build in `/lib/three/r187/` | MIT |
| `assets/lib/meshopt_decoder.js` | three.js examples (Arseny Kapoulkine) | MIT |
| Big Shoulders Display, Barlow Condensed | Google Fonts, loaded from there | SIL Open Font License 1.1 |

## Places

The Hollin Coast, Porthveor, Wheal Sorrow and the rest are invented. No map data was used and no real business, brand or
person appears.

## Microsoft Rocketbox Avatar Library: licence notice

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
