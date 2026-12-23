# Agent 00X credits

Every outside asset in this game, where it came from and its licence. Everything else is made in code in `js/`: the
land, the two towns and every building, the sea, trees (their shapes; the leaves are photographs), cars, boats, weapons,
furniture and props, signs, paintings and tiles, the music, the animation layers laid over the clips (aiming, weapon grips,
reloads, draws, planted feet, the fingers) and the clothes tints.

## Characters (`assets/*.glb`)

All seventeen people are avatars from the **Microsoft Rocketbox Avatar Library**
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
| `partym1.glb` | Professions/Business_Male_01 | `partyf1.glb` | Adults/Female_Adult_11 |
| `partym2.glb` | Professions/Business_Male_02 | `partyf2.glb` | Adults/Female_Party_02 |
| `waiter.glb` | Professions/Business_Male_06 | | |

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

## Surfaces (`assets/tex/`)

Scanned materials, all **CC0**, made smaller, evened out and packed by `tools/tex/` (`layers.json` says which scan is which
surface). From **Poly Haven** (https://polyhaven.com/a/ and the name):

| Scan | Made by | Used for |
|---|---|---|
| `marble_cliff_05`, `marble_cliff_06`, `marble_rock_01` | Amal Kumar | cliffs and rock |
| `ganges_river_pebbles` | Amal Kumar | the shingle beaches |
| `clay_roof_tiles_02` | Amal Kumar | tiled roofs |
| `rocks_ground_03` | Rob Tuytel | earth and stones |
| `castle_wall_slates` | Rob Tuytel | dry-stone terrace walls |
| `sandstone_blocks_08` | Rob Tuytel | dressed stone |
| `floor_tiles_02`, `large_grey_tiles` | Rob Tuytel | paving |
| `stone_wall` | Dario Barresi, Charlotte Baglioni | rubble walls |
| `cobblestone_pavement` | Charlotte Baglioni | setts |
| `bark_willow_02` | Charlotte Baglioni | olive and lemon bark |
| `pine_bark` | Dimitrios Savva | pine bark |
| `palm_tree_bark`, `concrete_wall_003` | Dimitrios Savva, Rico Cilliers | palm trunks; old plaster |
| `asphalt_04` | Jenelle van Heerden, Sergej Majboroda | roads |
| `weathered_planks` | Dario Barresi, Dimitrios Savva | wood |
| `concrete_wall_007` | Dario Barresi, Rico Cilliers, Charlotte Baglioni | concrete |

From **ambientCG** (https://ambientcg.com/view?id= and the name), created by Lennart Demes: `Plaster006` (house walls),
`Ground037` (dry meadow), `Grass004` (lawns).

The leaf pictures (`leaves.2048.webp`, `leaves.low.webp`) are drawn by `tools/flora/sprays.py` from photographs of single
leaves and stalks, also ambientCG, **CC0**: `LeafSet002`, `LeafSet013`, `LeafSet017`, `LeafSet018`, `LeafSet019`,
`LeafSet022`, `LeafSet024`, `LeafSet025`, `Foliage001`, `Foliage002`, `Foliage004`, `Foliage006`, `Foliage008`.

## Rocks (`assets/rocks.bin`)

Scanned rocks from Poly Haven, **CC0**, thinned to four levels of detail and drawn in the coast's own limestone
(`tools/rocks/`): `namaqualand_cliff_02`, `rock_face_02` and `mountainside` (Dario Barresi, Rico Cilliers), `rock_face_01`
(Dario Barresi), `boulder_01` (Rico Cilliers), `namaqualand_boulder_05` (Jenelle van Heerden, Dario Barresi) and
`rock_moss_set_01` (Kless Gyzen).

## Skies (`assets/sky/`)

Photographed skies from Poly Haven, **CC0**, unrolled and packed by `tools/sky/`: `kloofendal_48d_partly_cloudy_puresky`
(afternoon) and `kloppenheim_06_puresky` (golden hour), both by Greg Zaal and Jarod Guest, and `belfast_sunset_puresky`
(dusk) by Greg Zaal, Dimitrios Savva and Jarod Guest.

## Sounds (`assets/sfx/`)

Every sound effect is made by `tools/sfx/` (see its README) from recordings: cut, cleaned, layered and mixed, with some parts
made in code (sub-bass, clicks, the ringing in your ears, the interface). The recordings come from **FSD50K**
(https://huggingface.co/datasets/Fhrozen/FSD50k, https://zenodo.org/record/4060432; Eduardo Fonseca, Xavier Favory, Jordi
Pons, Frederic Font and Xavier Serra, "FSD50K: an Open Dataset of Human-Labeled Sound Events", 2020), a collection of
Freesound clips that is as a whole under **CC BY 4.0**; each clip keeps the licence its maker gave it, and only clips given
to the public domain (**CC0**) are used here. Clip n is at `https://freesound.org/s/n/`. The music is made in code in
`js/music.js`.

| Recorded by | Freesound clips | Used for |
|---|---|---|
| Adam_N | 164646, 164595, 164626, 164627 | shots, splashes, horns |
| alexftw123 | 152661 | engines |
| amholma | 376799 | the sea, wind and insects |
| AnthonyChan0 | 159706 | shots, how shots ring on |
| Anthousai | 406272, 406278, 337233 | impacts, cartridge cases |
| AugustSandberg | 231248, 231245 | shots, how shots ring on |
| BeeProductive | 395629 | birds |
| BlacklightKabuki | 368805 | how shots ring on |
| blaukreuz | 195876, 195877 | splashes, the sea, wind and insects |
| Brokenphono | 344142 | shots, how shots ring on |
| C_Rogers | 203372 | glass |
| Callum_Sharp279 | 196400 | shots, how shots ring on |
| cedarstudios | 148838, 148837 | shots far off |
| Chippy569 | 162525, 162540 | engines, horns |
| ClaudeDebussy | 428679 | the sea, wind and insects |
| cognito perceptu | 174229 | the party |
| dADDoiT | 57070 | bells |
| dauser | 328842 | voices |
| DCPoke | 387981 | car doors |
| duesto | 156904 | shots |
| eardeer | 401198, 400997 | falls and blows |
| Ellenskellington | 220311 | screams |
| EpicWizard | 316589, 316593, 316579 | swimming |
| EricSueiro | 220822, 220818 | screams |
| euroblues | 20062 | the sea, wind and insects |
| extrafonia | 321628 | bells |
| FngerSounds | 249791 | screams |
| Frankie01234 | 201667 | shots, how shots ring on |
| gevaroy | 173600, 173608, 173622, 173611 | glass |
| GiocoSound | 401346, 421134 | footsteps |
| Halgrimm | 218894, 218895 | voices |
| harleto | 415333 | blasts |
| haydensayshi123 | 138679 | shots |
| hmilleo | 404845 | gun handling |
| hsaunier10 | 254678 | horns |
| ihitokage | 395336, 395339, 395341 | swings and rounds going by |
| jamesabels | 166969, 166966 | footsteps |
| Jon285 | 49513 | shots |
| Juanele96 | 390621 | gun handling |
| Kodack | 256603 | voices |
| kyles | 405043 | magazines |
| ldezem | 386111, 386113, 386108, 386226, 386224, 386196 | impacts, metal |
| LeMudCrab | 163460 | shots |
| lipalearning | 427972 | voices |
| meggiepie | 389692 | impacts |
| michorvath | 427592 | shots |
| mickyman5000 | 340583 | impacts |
| missozzy | 169810 | screams |
| monte32 | 405112, 353799 | footsteps |
| moosegravy | 431831 | shots |
| morganpurkis | 394175, 394287 | shots far off, engines |
| NicoTech | 404300 | car doors |
| nilbul | 404829 | splashes |
| partykus2 | 425158 | starters |
| qubodup | 182790, 239138, 54850, 187681 | shots, how shots ring on, impacts, the helicopter |
| ra_gun | 77468 | the sea, wind and insects |
| Reitanna | 343954 | screams |
| SamuelGremaud | 429181 | the sea, wind and insects |
| scorpion67890 | 396799 | voices |
| Sevin7 | 269771 | engines |
| SpliceSound | 156578 | glass |
| straget | 404816 | shots far off |
| sturmankin | 273109, 273117, 273400, 278931 | footsteps |
| SuperPhat | 432366 | shots |
| swordofkings128 | 398038 | splashes |
| tlcolbe | 406670 | footsteps |
| TylerAM | 389665 | falls and blows |
| vabadus | 151065 | shots |
| victormalloy | 113209 | engines |
| Vurca | 318092 | birds |
| wormer2 | 417992 | splashes |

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
