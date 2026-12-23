# WWII: Ironwing credits

WWII: Ironwing uses no downloaded art, models, textures or sounds. Every aircraft, ship, building, tree and munition was
modelled for this game in Blender by the scripts in `tools/vehicles/` and ships as `assets/*.glb`; the sky, clouds,
sea, islands, weather and effects are worked out in code and on the graphics card (`js/sky.js`, `js/clouds.js`,
`js/ocean.js`, `js/terrain.js`, `js/weather.js`, `js/render.js`, `js/fx.js`), and every sound is synthesised with
Web Audio (`js/audio.js`), the music too: both tunes were written for this game (`js/music.js`). The story, briefings,
radio lines and film captions are written for this game.

## Code

| What | Source | Licence |
|---|---|---|
| three.js r187 with the r128 compatibility layer (`three.min.js`, and `GLTFLoader` in `three-addons.min.js`) | The site's own copy in `/lib/three/r187/`, not copied here | MIT (three.js authors) |
| `meshopt_decoder.js` | meshoptimizer, loaded from WWII: Frontline's `../ironveil/assets/lib/`, not copied | MIT (Arseny Kapoulkine) |
| Shape helpers for the model scripts (`tools/vehicles/geo.py`) | First written for WWII: Frontline's weapon pipeline; this folder has its own copy | This site's own code |
| The picture: sky, clouds, sea, islands, weather, the frame and its grade | Written for this game. Nothing is loaded from WWII: Frontline's `env/` kit any more. | This site's own code |

## Read for technique, nothing copied

The methods are ones that are published and widely used: sunlight scattered once through air and haze for the sky, a
cloud layer marched through a weather map and a block of billowy noise, waves summed from a few swells, islands as
height fields with maps baked from them. All of the code here was written from scratch for this game.

| What | Source | Licence |
|---|---|---|
| Three.js WebGPU Skill Pack (agent skills for three.js graphics: sky and haze, volumetric clouds, ocean and water, weather, bloom and grading among them) | github.com/linegel/threejs-complete-set-of-skill | ISC. Read as a reference for approach; no code, shader or asset from it is in this game. |

## Fonts

| What | Source | Licence |
|---|---|---|
| Big Shoulders Stencil Display, Special Elite, Barlow Condensed | Google Fonts, the same three WWII: Frontline uses | SIL Open Font License 1.1 |

No real aircraft type, ship, unit, place or person is modelled or named: the Kestrel, the Whistler, the Wraith, the
Heron, the Resolute, the Hadrun and the Kalder Sea with its islands are invented. No national, political or hate
symbols appear anywhere: our side's aircraft carry a plain yellow band and wingtips, the other side's a plain white
chevron (the series' invented marking), and no ship carries a hull number or flag.
