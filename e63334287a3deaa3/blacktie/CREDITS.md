# Agent 00X credits

Every outside asset in this game, where it came from and its licence. Everything else is made in code in `js/`: the
town, buildings, sea, sky, textures, weapons, props, sounds, the animation layers laid over the clips (aiming, weapon
grips, reloads, draws, planted feet, the fingers) and the clothes tints.

## Characters (`assets/*.glb`)

All twelve people are avatars from the **Microsoft Rocketbox Avatar Library**
(https://github.com/microsoft/microsoft-rocketbox), MIT License, Copyright (c) 2020 Microsoft (the full notice is at the
end of this file). They were changed for this game by `tools/chars/`: bound to the game's own skeleton, given lower-detail
copies, their textures packed into one atlas each and resized, some clothes recoloured, and lettering, badges and flags
painted out. The library's people are made-up characters, not real ones.

| File | Rocketbox avatar | File | Rocketbox avatar |
|---|---|---|---|
| `agent.glb` | Professions/Business_Male_03 | `civm1.glb` | Adults/Male_Adult_01 |
| `sentry.glb` | Professions/Security_Male_01 | `civm2.glb` | Adults/Male_Adult_08 |
| `sentry2.glb` | Professions/Police_Male_04 | `civm3.glb` | Adults/Male_Adult_14 |
| `enforcer.glb` | Professions/Police_Male_02 | `civf1.glb` | Adults/Female_Adult_03 |
| `elite.glb` | Professions/Business_Male_05 | `civf2.glb` | Adults/Female_Adult_13 |
| `marksman.glb` | Professions/Military_Male_06 | `civf3.glb` | Adults/Female_Adult_17 |

The skeleton's bone names and rest orientations are those of the Universal Animation Library by Quaternius (CC0).

## Animation (`assets/anim.json`, `anim.bin`)

Baked for this game by `tools/anims/` (see its README): cut, looped, grounded and moved onto the game's skeleton. Every
clip here is therefore a changed copy of its source.

| What | Source | Licence |
|---|---|---|
| The standing idles and the small habits (looking round, brushing a sleeve, rolling the neck), the agent's walk and sprint, the women's walk and run, the slow run with a weapon up, stopping, squatting behind cover, waiting, talking, listening, phoning, texting, sitting | Microsoft Rocketbox Avatar Library animations, https://github.com/microsoft/microsoft-rocketbox: `m_idle_neutral_01`, `_02`, `_08`, `m_idle_look_around_01`, `m_idle_dust_01`, `_02`, `m_idle_roll_head_01`, `m_idle_waiting_01`, `m_walk_neutral`, `m_run_slow_01`, `m_run_neutral_01` (its hands), `m_run_fast_02`, `m_run_stop`, `m_crouch_idle`, `m_gestic_talk_neutral_01`, `m_gestic_talk_relaxed_01`, `m_gestic_listen_neutral_01`, `m_cell_phone_talk_01`, `m_cell_phone_textmessage`, `m_sit_chair_idle_neutral_01`, `f_idle_neutral_02`, `f_idle_waiting_01`, `f_walk_neutral_02`, `f_run_neutral`, `f_gestic_talk_neutral_01`, `f_gestic_talk_relaxed_01`, `f_cell_phone_textmessage` | MIT, Copyright (c) 2020 Microsoft (notice below) |
| Standing, walking and sidestepping with a weapon up | **The 100STYLE Dataset - Ian Mason**, https://ianxmason.github.io/100style/, https://zenodo.org/record/8127870 (Mason, Starke and Komura, "Real-Time Style Modelling of Human Locomotion via Feature-Wise Transformations and Local Motion Phases", 2022): takes `Swat_ID`, `Swat_FW`, `Swat_BW`, `Swat_SW`, `Neutral_SR`, cut, looped and changed for this game | CC BY 4.0, https://creativecommons.org/licenses/by/4.0/ |
| The jog, walking backwards, crouched standing, walking, running and sidestepping, cowering, the rifle aim, the hooks, uppercut and kick, the swings and the chop, the throw, both jumps, the dodges, the vault, the stumble, the fall forward, the fall onto the side and the get-up from face down | CMU Graphics Lab Motion Capture Database, https://mocap.cs.cmu.edu/, trials 09_02, 14_01, 16_03, 22_12, 49_04, 77_03, 77_09, 77_10, 79_96, 80_71, 83_01, 124_07, 127_25, 135_04, 136_09, 136_11, 139_14, 139_16, 139_18, 143_20, 143_39; as glTF on each capture's own skeleton (joint rotations unchanged) from https://huggingface.co/datasets/codepawl/cmu-mocap-glb | Free to use, including in products; the data itself may not be resold (https://mocap.cs.cmu.edu/faqs.php). The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217. |
| The jab and the cross and their guard, the pistol aim, driving, swimming, landings, the roll, climbing up, picking up, being hit, the stagger, the fall back, the fall from a blast, the get-up from face up, and both sides of the takedown (made in `tools/anims/pair.py` from `Idle_Shield_Break` and `LayToIdle`) | Universal Animation Library and Universal Animation Library 2, Standard editions, by Quaternius (https://quaternius.com/), from OpenGameArt | CC0 |

## Code in `assets/`

`assets/lib/meshopt_decoder.js` (for the characters' compressed meshes): three.js examples (Arseny Kapoulkine), MIT.

## Code

| What | Source | Licence |
|---|---|---|
| three.js r187 with `GLTFLoader` and `SkeletonUtils` | the site's own build in `/lib/three/r187/` | MIT |

## Places

Amalfi is a real town. The map was laid out by hand from public photos and maps; no map data (OpenStreetMap or other)
was downloaded or used, so no map-data attribution applies. Villa Calcara, the Lantern Bureau, the Halcyon Group,
every character, weapon and vehicle name are invented. No real businesses, brands or people appear.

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
