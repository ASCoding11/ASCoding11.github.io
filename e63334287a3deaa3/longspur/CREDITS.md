# Credits for Longspur

Everything you see and hear in Longspur is made in code for this game (the land, the town, the people, the animals, the
guns, the sounds and the tune), except what is listed here. The town, the basin, the people and the story are invented.

| What | From | Licence |
|---|---|---|
| How people stand, walk, run, creep, flinch and fall | The site's MotionKit (`../motionkit/`), whose moves were cut from motion capture. Longspur uses moves from all four of its sources: **the 100STYLE Dataset** by Ian Mason (https://ianxmason.github.io/100style/), the **CMU Graphics Lab Motion Capture Database** (https://mocap.cs.cmu.edu/, created with funding from NSF EIA-0196217), the **Universal Animation Library** by Quaternius (https://quaternius.com/) and the **Microsoft Rocketbox Avatar Library** (https://github.com/microsoft/microsoft-rocketbox) | CC BY 4.0; free to use inside a product; CC0; MIT. The full list of clips and the licence notices are in `../motionkit/CREDITS.md`, which stays with the moves |
| Lettering | Rye and Zilla Slab, from Google Fonts | SIL Open Font License 1.1 |
| Drawing | three.js r187 (`/lib/three/r187/`) | MIT |

The 100STYLE and CMU licences ask that players can find these names: they are at the bottom of the Settings screen, in
English and Spanish (`js/hud.js`, `es.js`). Which move each kind of person uses is in `js/motion.js` (`motion.TEXT` and
`FALLS`); each clip's own source is its `src` in `../motionkit/clips/clips.json`.

The animals began as a copy of Long Hunt's (`../longhunt/js/animals.js`), which was made for this site; the horse is Longspur's own build.
