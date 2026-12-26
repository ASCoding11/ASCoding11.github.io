# modelkit.js

`e63334287a3deaa3/modelkit.js` · [All notes](../../README.md)

the shared 3D model maker (`window.MK`), used by Fastbreak, Blitzline, Pitchside, Garage Tycoon, Rampline,
Boostball, Slipstream, Rumble Karts, Dark Splash, Tumble Trials, Updraft, Blockstorm and Bed Battles so far. It
builds people (realistic games now use [the photo-real ones](peoplekit.md), which take the same options), clothes, crowds and rounded props from code, with no downloaded art, and draws the same on three r187
and r128. Load it after `autores.js`. `MK.human()` is a person as one skinned mesh with 17 bones, `MK.pose()`,
`stride()`, `idle()` and `reach()` animate it, `MK.kit()` paints its shirt and shorts, `MK.crowd()` fills stands
with instanced fans, and `loft`, `patch` (a thin skin on part of a loft, for stripes and stickers), `box`, `cube` (a
soft-edged box in 44 triangles), `turn`, `tube`, `slab`, `paint` and `join` make everything else, with colour,
roughness, metal and glow stored in the vertices so a whole model is one draw call. It only draws: no storage, no
network. How to use it is in `.claude/skills/game-models/SKILL.md`; changing a shape here changes it in every game
that uses it, so look at each of them afterwards.
