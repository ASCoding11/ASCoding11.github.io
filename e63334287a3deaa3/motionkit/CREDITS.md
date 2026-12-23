# Credits for MotionKit

Keep this file next to `motionkit/` wherever it is copied: the licences below ask for it. A page that uses these moves should
also name the 100STYLE dataset and the CMU database somewhere a player can find (Motion Lab does it in its Share box).

Every clip was changed for this project: moved onto one skeleton, trimmed, looped, cleaned up and given timing marks. In
`clips/clips.json` each clip names its source (`from` and `src`).

| From | Used for | Licence |
|---|---|---|
| **The 100STYLE Dataset - Ian Mason**, https://ianxmason.github.io/100style/ (Mason, Starke and Komura, "Real-Time Style Modelling of Human Locomotion via Feature-Wise Transformations and Local Motion Phases", 2022): `Aeroplane_FR`, `Angry_FW`, `BeatChest_FW`, `Cat_FW`, `Chicken_FW`, `Crouched_ID`, `Depressed_FW`, `Dinosaur_FW`, `Elated_FW`, `Heavyset_FW`, `HighKnees_FR`, `InTheDark_FW`, `LimpLeft_FW`, `March_FW`, `Monk_FW`, `Neutral_SW`, `Old_FW`, `Old_ID`, `Penguin_FW`, `Proud_FW`, `Roadrunner_FR`, `Robot_FW`, `Skip_FR`, `Stiff_FW`, `Strutting_FW`, `Superman_FR`, `Tiptoe_FW`, `WildArms_FR`, `Zombie_FR`, `Zombie_FW`, `Zombie_ID` | the walks and runs with character | CC BY 4.0, https://creativecommons.org/licenses/by/4.0/ |
| **CMU Graphics Lab Motion Capture Database**, https://mocap.cs.cmu.edu/, trials 06_02, 09_02, 11_01, 13_11, 13_33, 13_41, 14_01, 16_02, 16_03, 22_12, 22_15, 49_04, 60_10, 64_01, 75_03, 75_09, 77_03, 77_10, 79_86, 80_71, 83_01, 88_01, 88_06, 88_07, 90_05, 90_08, 90_14, 90_16, 90_17, 90_18, 90_28, 93_03, 104_13, 105_39, 113_24, 115_06, 120_02, 124_01, 124_05, 124_07, 124_13, 127_23, 127_25, 127_29, 135_04, 135_07, 135_09, 135_11, 136_09, 139_16, 143_22, 143_23, 143_34, 143_39, as glTF from the `codepawl/cmu-mocap-glb` dataset on Hugging Face | strikes, jumps, flips, falls, sports, some dances | free to use inside a product; the data itself may not be sold on its own. "The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217." |
| **Universal Animation Library 1 and 2**, Standard editions, by Quaternius, https://quaternius.com/ | sword moves, crouching, rolling, climbing, some hits and falls | CC0 |
| **Microsoft Rocketbox Avatar Library**, https://github.com/microsoft/microsoft-rocketbox: `f_idle_neutral_02`, `f_run_funny_01`, `f_run_neutral`, `f_walk_neutral_02`, `f_walk_self-assured`, `m_cheer_01`, `m_claphands_01`, `m_dancing_aggressive`, `m_dancing_cool`, `m_dancing_silly`, `m_gestic_laugh_loud`, `m_gestic_shrug_01`, `m_gestic_talk_angry_01`, `m_idle_angry_01`, `m_idle_breathe_01`, `m_idle_drunk_01`, `m_idle_nervous_01`, `m_idle_neutral_02`, `m_idle_yawn_01`, `m_run_fast_02`, `m_run_funny_02`, `m_run_injured`, `m_run_neutral`, `m_run_neutral_01`, `m_sit_chair_idle_neutral_01`, `m_walk_cool_01`, `m_walk_drunk`, `m_walk_fast_01`, `m_walk_funny_01`, `m_walk_funny_02`, `m_walk_neutral`, `m_walk_stroll_01`, `m_wave_01` | the everyday idles, walks, runs and gestures | MIT, notice below |
| Microsoft Rocketbox avatars: `people/olu.glb` (Professions/Construction_Male_03), `dot.glb` (Adults/Female_Adult_04), `civm1.glb` (Male_Adult_01), `civm2.glb` (Male_Adult_08), `civm3.glb` (Male_Adult_14), `civf2.glb` (Female_Adult_13) | the realistic people. Made-up characters, not real ones; re-rigged and repacked for this site's games | MIT, notice below |
| **meshoptimizer** decoder by Arseny Kapoulkine, `meshopt_decoder.js` | unpacking the people | MIT, notice in the file |

The moves in `moves.js`, the drawn bodies in `figure.js` and everything else here were made for this project.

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
