# Thunderwake credits

Every outside asset in this game, where it came from and its licence. Everything else is made in code: the maps and every
building, ship and prop, the hammer, the chariot, the Serpent, the clay giant, all the clothes, beards and hair except where
noted, the sea and the sky, every sound effect and all the music (`tools/audio/sfx.py`, `music.py`), the particle sheet, and
the poses for striking, throwing, catching, rowing and hauling that are laid over the clips (`js/poses.js`).

**The story** is told again in our own words from old Norse poems, chiefly the Lay of Hymir, the Lay of Thrym and the
Prophecy of the Seeress in the Poetic Edda, and the matching parts of Snorri Sturluson's Prose Edda (13th century, public domain).
Nothing in it comes from the comics, the films or another game.

## People (`assets/people/*.glb`)

Avatars from the **Microsoft Rocketbox Avatar Library** (https://github.com/microsoft/microsoft-rocketbox), MIT License,
Copyright (c) 2020 Microsoft (the full notice is at the end of this file). `tools/people/` changed them for this game: their
modern clothes were taken off and new ones cut on each body, builds and skin changed, beards and hair made or recoloured,
everything bound to one skeleton, with lower-detail copies. The library's people are made-up characters, not real ones.

| File | Rocketbox avatar |
|---|---|
| `magni.glb` | Professions/Sports_Male_01 |
| `modi.glb` | Adults/Male_Adult_01 |
| `bride.glb` | Professions/Sports_Male_01 |
| `maid.glb` | Adults/Male_Adult_01 |
| `ragna.glb` | Adults/Female_Adult_02 |
| `bersi.glb` | Professions/Business_Male_07 |
| `tove.glb` | Children/Female_Child_01 |
| `lad.glb` | Children/Male_Child_01 |
| `fisher.glb` | Adults/Male_Adult_13 |
| `netter.glb` | Adults/Female_Adult_09 |
| `weaver.glb` | Adults/Female_Adult_17 |
| `drengr.glb` | Adults/Male_Adult_16 |
| `thrym.glb` | Adults/Male_Adult_05 |
| `busla.glb` | Adults/Female_Adult_12 |
| `jotun.glb` | Adults/Male_Adult_15 |
| `jotunb.glb` | Professions/Sports_Male_02 |
| `draug.glb` | Adults/Male_Adult_14 |
| `draugb.glb` | Adults/Male_Adult_20 |

The skeleton's bone names and rest orientations are those of the Universal Animation Library by Quaternius (CC0).

## Animals (`assets/beasts/*.glb`)

Animals based on Microsoft Rocketbox, (c) 2020 Microsoft Corporation, MIT License (the same notice): the two goats
(`Goat_White_01`, `Goat_Brown_01`), the ox (`Bull_Brown_01`), the hound (`Dog_GermanShepard_01`), the sheep
(`Sheep_White_01`), the hen and the goose. `tools/beasts/beasts.py` gave them new proportions, coats, horns and harness; how they
move is code. `serpent.glb`, `clay.glb` and `chariot.glb` are made in code.

## Animation (`assets/anim/`)

The same baked set as Agent 00X's and Stormrig's (`../blacktie/tools/anims/`): cut, looped, grounded and moved onto the game's skeleton, so
every clip is a changed copy of its source. Some are not used here.

| What | Source | Licence |
|---|---|---|
| The standing idles and the small habits (looking round, brushing a sleeve, rolling the neck), the agent's walk and sprint, the women's walk and run, the slow run with a weapon up, stopping, squatting behind cover, waiting, talking, listening, phoning, texting, sitting | Microsoft Rocketbox Avatar Library animations, https://github.com/microsoft/microsoft-rocketbox: `m_idle_neutral_01`, `_02`, `_08`, `m_idle_look_around_01`, `m_idle_dust_01`, `_02`, `m_idle_roll_head_01`, `m_idle_waiting_01`, `m_walk_neutral`, `m_run_slow_01`, `m_run_neutral_01` (its hands), `m_run_fast_02`, `m_run_stop`, `m_crouch_idle`, `m_gestic_talk_neutral_01`, `m_gestic_talk_relaxed_01`, `m_gestic_listen_neutral_01`, `m_cell_phone_talk_01`, `m_cell_phone_textmessage`, `m_sit_chair_idle_neutral_01`, `f_idle_neutral_02`, `f_idle_waiting_01`, `f_walk_neutral_02`, `f_run_neutral`, `f_gestic_talk_neutral_01`, `f_gestic_talk_relaxed_01`, `f_cell_phone_textmessage` | MIT, Copyright (c) 2020 Microsoft (notice below) |
| Standing, walking and sidestepping with a weapon up | **The 100STYLE Dataset - Ian Mason**, https://ianxmason.github.io/100style/, https://zenodo.org/record/8127870 (Mason, Starke and Komura, "Real-Time Style Modelling of Human Locomotion via Feature-Wise Transformations and Local Motion Phases", 2022): takes `Swat_ID`, `Swat_FW`, `Swat_BW`, `Swat_SW`, `Neutral_SR`, cut, looped and changed for this game | CC BY 4.0, https://creativecommons.org/licenses/by/4.0/ |
| The jog, walking backwards, crouched standing, walking, running and sidestepping, cowering, the rifle aim, the hooks, uppercut and kick, the swings and the chop, the throw, both jumps and the two backwards (standing jumps forwards, played in reverse), the dodges, the vault, the stumble, the fall forward, the fall onto the side and the get-up from face down | CMU Graphics Lab Motion Capture Database, https://mocap.cs.cmu.edu/, trials 09_02, 13_11, 14_01, 16_03, 22_12, 49_04, 77_03, 77_09, 77_10, 79_96, 80_71, 83_01, 105_39, 124_07, 127_25, 135_04, 136_09, 136_11, 139_14, 139_16, 139_18, 143_20, 143_39; as glTF on each capture's own skeleton (joint rotations unchanged) from https://huggingface.co/datasets/codepawl/cmu-mocap-glb | Free to use, including in products; the data itself may not be resold (https://mocap.cs.cmu.edu/faqs.php). The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217. |
| The jab and the cross and their guard, the pistol aim, driving, swimming, landings, the roll, climbing up, picking up, being hit, the stagger, the fall back, the fall from a blast, the get-up from face up, and both sides of the takedown (made in `tools/anims/pair.py` from `Idle_Shield_Break` and `LayToIdle`) | Universal Animation Library and Universal Animation Library 2, Standard editions, by Quaternius (https://quaternius.com/), from OpenGameArt | CC0 |

## Surfaces (`assets/world/world.*.webp`)

Scans from **Poly Haven** (https://polyhaven.com), all CC0, shrunk to 512 px, recoloured and packed in one sheet by
`tools/world/textures.py`: `rock_face_03`, `rock_face`, `clean_pebbles`, `leafy_grass`, `rocky_terrain_02`,
`weathered_planks`, `pine_bark`, `thatch_roof_angled`, `snow_02`, `rusty_metal_04`, `metal_plate_02`, `poly_wool_herringbone`,
`leather_white`, `brown_leather`, `damp_beach_sand`, `brown_mud_02`, `rough_wood`, `old_stone_wall`, `plastered_stone_wall` (each is at
https://polyhaven.com/a/<name>). Birch bark, split shingles, fur, sea ice and the carved knotwork are drawn in code.

## Voices (`assets/audio/vo*.bin`)

Computer voices, not recordings of anybody: made by `tools/audio/voices.py` with **Kokoro** (the 82M text-to-speech model,
https://huggingface.co/hexgrad/Kokoro-82M, Apache License 2.0, https://www.apache.org/licenses/LICENSE-2.0), mixing its own
stock voices and moving their pitch and pace. None is meant to sound like a real person or a character from anything else.

## Code

| What | Source | Licence |
|---|---|---|
| three.js r187 and its add-ons | the site's own build in `/lib/three/r187/` | MIT |
| `assets/lib/meshopt_decoder.js` | meshoptimizer, Copyright (c) 2016-2020 Arseny Kapoulkine | MIT |
| Fonts: Grenze, Alegreya Sans | Google Fonts | SIL Open Font License 1.1 |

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
