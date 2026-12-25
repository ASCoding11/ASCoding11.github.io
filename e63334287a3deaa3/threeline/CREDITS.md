# Threeline credits

Every outside asset in this game, where it came from and its licence. Everything else is made in code: the three cities and
every building, trams, cars, trees and machines, the lines, the shading, every sound effect and all the music
(`tools/audio/sfx.py`, `music.py`), and the poses laid over the clips (`js/poses.js`), and the particle sheet (`assets/fx/atlas.webp`). The story, names and lines are our own.

## People (`assets/people/*.glb`)

All are avatars from the **Microsoft Rocketbox Avatar Library** (https://github.com/microsoft/microsoft-rocketbox), MIT
License, Copyright (c) 2020 Microsoft (the full notice is at the end of this file). They were changed for this game by
`tools/people/`: bound to the game's own skeleton, given lower-detail copies, their textures packed into one atlas each and
resized, clothes repainted, hair changed, and scarves, capes, goggles, straps and tools made and added. The library's people
are made-up characters, not real ones.

| File | Rocketbox avatar |
|---|---|
| `marlow` | Adults/Male_Adult_05 |
| `dez` | Adults/Male_Adult_04 |
| `pip` | Adults/Female_Adult_12 |
| `ada` | Adults/Female_Adult_14 |
| `nell` | Adults/Female_Adult_09 |
| `benny` | Professions/Construction_Male_02 |
| `jo` | Adults/Female_Adult_11 |
| `win` | Adults/Male_Adult_12 |
| `mags` | Adults/Female_Adult_04 |
| `mum` | Professions/Medical_Female_02 |
| `teo` | Children/Male_Child_01 |
| `clipper` | Professions/Wood_Male_01 |
| `clipper2` | Professions/Construction_Male_04 |
| `brute` | Professions/Construction_Male_02 |
| `crake` | Adults/Male_Adult_14 |
| `glow` | Professions/Police_Male_02 |
| `glow2` | Adults/Male_Adult_18 |
| `halogen` | Professions/Business_Male_05 |
| `hem, hembig` | Professions/Sports_Male_01 |
| `pa` | Adults/Male_Adult_13 |
| `pb` | Adults/Female_Adult_05 |
| `pc` | Adults/Male_Adult_10 |
| `pd` | Children/Female_Child_02 |
| `pe` | Professions/Business_Female_01 |
| `pf` | Adults/Male_Adult_18 |

The skeleton's bone names and rest orientations are those of the Universal Animation Library by Quaternius (CC0).

## Animation (`assets/anim/`)

The same baked set as Agent 00X's (`../blacktie/tools/anims/`): cut, looped, grounded and moved onto the game's skeleton, so
every clip is a changed copy of its source. Some are not used here. The poses for swinging, zipping, climbing, diving, landing and tricks are our own (`js/poses.js`), and so is how the body follows on and finds its holds (`js/flow.js`, `js/holds.js`).

| What | Source | Licence |
|---|---|---|
| The standing idles and the small habits (looking round, brushing a sleeve, rolling the neck), the agent's walk and sprint, the women's walk and run, the slow run with a weapon up, stopping, squatting behind cover, waiting, talking, listening, phoning, texting, sitting | Microsoft Rocketbox Avatar Library animations, https://github.com/microsoft/microsoft-rocketbox: `m_idle_neutral_01`, `_02`, `_08`, `m_idle_look_around_01`, `m_idle_dust_01`, `_02`, `m_idle_roll_head_01`, `m_idle_waiting_01`, `m_walk_neutral`, `m_run_slow_01`, `m_run_neutral_01` (its hands), `m_run_fast_02`, `m_run_stop`, `m_crouch_idle`, `m_gestic_talk_neutral_01`, `m_gestic_talk_relaxed_01`, `m_gestic_listen_neutral_01`, `m_cell_phone_talk_01`, `m_cell_phone_textmessage`, `m_sit_chair_idle_neutral_01`, `f_idle_neutral_02`, `f_idle_waiting_01`, `f_walk_neutral_02`, `f_run_neutral`, `f_gestic_talk_neutral_01`, `f_gestic_talk_relaxed_01`, `f_cell_phone_textmessage` | MIT, Copyright (c) 2020 Microsoft (notice below) |
| Standing, walking and sidestepping with a weapon up | **The 100STYLE Dataset - Ian Mason**, https://ianxmason.github.io/100style/, https://zenodo.org/record/8127870 (Mason, Starke and Komura, "Real-Time Style Modelling of Human Locomotion via Feature-Wise Transformations and Local Motion Phases", 2022): takes `Swat_ID`, `Swat_FW`, `Swat_BW`, `Swat_SW`, `Neutral_SR`, cut, looped and changed for this game | CC BY 4.0, https://creativecommons.org/licenses/by/4.0/ |
| The jog, walking backwards, crouched standing, walking, running and sidestepping, cowering, the rifle aim, the hooks, uppercut and kick, the swings and the chop, the throw, both jumps, the dodges, the vault, the stumble, the fall forward, the fall onto the side and the get-up from face down | CMU Graphics Lab Motion Capture Database, https://mocap.cs.cmu.edu/, trials 09_02, 14_01, 16_03, 22_12, 49_04, 77_03, 77_09, 77_10, 79_96, 80_71, 83_01, 124_07, 127_25, 135_04, 136_09, 136_11, 139_14, 139_16, 139_18, 143_20, 143_39; as glTF on each capture's own skeleton (joint rotations unchanged) from https://huggingface.co/datasets/codepawl/cmu-mocap-glb | Free to use, including in products; the data itself may not be resold (https://mocap.cs.cmu.edu/faqs.php). The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217. |
| The jab and the cross and their guard, the pistol aim, driving, swimming, landings, the roll, climbing up, picking up, being hit, the stagger, the fall back, the fall from a blast, the get-up from face up, and both sides of the takedown (made in `tools/anims/pair.py` from `Idle_Shield_Break` and `LayToIdle`) | Universal Animation Library and Universal Animation Library 2, Standard editions, by Quaternius (https://quaternius.com/), from OpenGameArt | CC0 |
| Moves added by `../groundbreaker/tools/moves/bake.js` from the site's own animation engine (`../motionkit/`, whose `CREDITS.md` has the same sources), changed again on the way: Marlow's straight right (`Punch_Cross`), left hook and big swing (14_01), Dez's spinning kick (88_06), Pip's jumping kick (90_05), an enemy's throw (`OverhandThrow`) and the landings (16_03, 75_03) | Universal Animation Library and Universal Animation Library 2 by Quaternius; CMU Graphics Lab Motion Capture Database | CC0; free to use, including in products, as above |

## Voices (`assets/audio/vo*.bin`)

Computer voices, not recordings of anybody: made by `tools/audio/voices.py` with **Kokoro** (the 82M text-to-speech model,
https://huggingface.co/hexgrad/Kokoro-82M, Apache License 2.0, https://www.apache.org/licenses/LICENSE-2.0), mixing its own
stock voices and moving their pitch and pace. None is meant to sound like a real person or a character from anything else.

## Code

| What | Source | Licence |
|---|---|---|
| three.js r187 and its add-ons | the site's own build in `/lib/three/r187/` | MIT |
| `assets/lib/meshopt_decoder.js` | meshoptimizer, Copyright (c) 2016-2020 Arseny Kapoulkine | MIT |
| Font: Overpass | Google Fonts | SIL Open Font License 1.1 |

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
