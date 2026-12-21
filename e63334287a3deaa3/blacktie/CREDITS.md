# Agent 00X credits

Every outside asset in this game, where it came from and its licence. Everything else is made in code in `js/`: the
town, buildings, sea, sky, textures, weapons, props, sounds, the animation layers laid over the clips (aiming, weapon
grips, reloads, draws, the fingers), the headwear and the recolouring.

## Characters (`assets/agent.glb`, `suit.glb`, `tac.glb`, `civm1.glb`, `civm2.glb`, `civf1.glb`, `civf2.glb`)

Built for this game by `tools/chars/` (Blender as a Python module) from these sources:

| What | Source | Licence |
|---|---|---|
| MakeHuman base mesh (hm08), shape targets, `game_engine` rig and skin weights | MPFB 2 data, https://files.makehumancommunity.org/plugins/mpfb2-latest.zip (data files only, not the GPL add-on code) | CC0 (https://static.makehumancommunity.org/about/license.html) |
| MakeHuman system assets: skins, eyes, eyebrows, eyelashes, hair (`short01-04`, `ponytail01`, `bob02`), clothes (`male_elegantsuit01`, `male_casualsuit01`, `male_casualsuit06`, `female_elegantsuit01`, `female_casualsuit01`) and shoes (`shoes01`, `03`, `04`, `05`, `06`) | https://files.makehumancommunity.org/asset_packs/makehuman_system_assets/makehuman_system_assets_cc0.zip | CC0 (each file: "explicitly released as CC0 in september 2020") |
| Skeleton bone names and rest orientations | the Universal Animation Library skeleton by Quaternius, taken from WWII: Frontline's `hero.glb` | CC0 |

Every clothes texture is recomputed in code from the MakeHuman UV layouts (recoloured fabric, satin lapels, shirt
front and studs, linen slub, stripes; source prints and logos are flattened out); the bow tie and the plate carrier
are modelled in code. No real person is modelled; faces are mixes of MakeHuman's generic shape targets.

## Animation (`assets/anim.json`, `anim.bin`)

Baked for this game by `tools/anims/` (see its README), retargeted onto the characters' skeleton:

| What | Source | Licence |
|---|---|---|
| Walking (forward, back, sideways), jogging, sprinting, crouched walking and running, standing idles, the rifle aim, the boxing guard and punches, the kick, the long-weapon swing and the overhead chop, dodges, the vault, the sudden stop, the stumble, the forward and slipping falls, the get-up from face down | CMU Graphics Lab Motion Capture Database, https://mocap.cs.cmu.edu/, trials 07_01, 09_02, 09_12, 14_01, 22_12, 35_01, 77_02, 77_03, 77_10, 79_01, 79_08, 79_96, 83_01, 90_16, 90_18, 124_07, 127_05, 127_07, 127_25, 135_04, 136_09, 136_11, 137_28, 139_02, 139_14, 139_16, 143_23, 143_40; as glTF on each capture's own skeleton (joint rotations unchanged) from https://huggingface.co/datasets/codepawl/cmu-mocap-glb | Free to use, including in products; the data itself may not be resold (https://mocap.cs.cmu.edu/faqs.php). The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217. |
| Talking, on the phone, arms folded, sitting, driving, swimming, the pistol aim, jumps and landings, the roll, climbing up, picking up, the throw, being hit, the stagger, the get-up from face up, the fall back and to the sides, and the relaxed finger pose put on the CMU clips (the captures have no finger motion) | Universal Animation Library and Universal Animation Library 2, Standard editions, by Quaternius (https://quaternius.com/), from OpenGameArt | CC0 |
| The takedown pair (`takedown`, `takedownVictim`) | kept unchanged from the game's previous animation library, a copy of WWII: Frontline's build, made from the Universal Animation Library (Standard) by Quaternius and CMU motion capture | CC0 and the CMU terms above |

`assets/lib/meshopt_decoder.js` (for the characters' compressed meshes): three.js examples (Arseny Kapoulkine), MIT.

## Code

| What | Source | Licence |
|---|---|---|
| three.js r187 with `GLTFLoader` and `SkeletonUtils` | the site's own build in `/lib/three/r187/` | MIT |

## Places

Amalfi is a real town. The map was laid out by hand from public photos and maps; no map data (OpenStreetMap or other)
was downloaded or used, so no map-data attribution applies. Villa Calcara, the Lantern Bureau, the Halcyon Group,
every character, weapon and vehicle name are invented. No real businesses, brands or people appear.
