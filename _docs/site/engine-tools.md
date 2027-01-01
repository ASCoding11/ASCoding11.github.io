# Engine tools

`lib/engine/` · [All notes](../../README.md)

free, open-source tools for new high-end 3D games, asked for by Arjun (December 2026) from a list of ten in a video.
**Used by:** Longspur (Jolt for barrels, crates and bottles; Recast for walking). `engine.js` (`window.Engine`) downloads only the ones a
game names in `Engine.load()`. How a game uses them: `.claude/skills/engine-tools/SKILL.md`. A small working example:
`/lib/engine/demo.html` (owners only, behind [tools-gate.js](tools-gate.md); open on localhost).

| Tool | Version | Folder | Download (gzip) | Licence |
|---|---|---|---|---|
| Jolt Physics (JoltPhysics.js, one thread) | 1.1.2 | `jolt/` | 883 KB | MIT |
| Recast Navigation (recast-navigation-js) | 0.44.0 | `recast/` | 236 KB | MIT, and zlib for Recast itself |
| meshoptimizer | 1.3.0 | `meshopt/` | 52 KB | MIT |
| FastNoise Lite | 1.1.1 | `noise/` | 16 KB | MIT |
| Effekseer for WebGL | 1.70 | `effekseer/` | 344 KB | MIT |

Each folder has its licence, which has to stay beside the files.

**The other five on the list** can't run in a browser game as they are:

- **Voxel Tools** and **Terrain3D** are add-ons for the Godot engine.
- **Wicked Engine** is a whole C++ engine for desktop and consoles; it would replace three.js, not join it.
- **Material Maker** is a desktop app for making textures. The site's textures are drawn in code.
- **ozz-animation** is a C++ library. It can be compiled to WebAssembly, but nobody publishes a JavaScript version, so it
  would need one written for it. MotionKit and three.js's own `AnimationMixer` do that job here.

**Updating:** `lib/engine/build.mjs` (how to run it is at its top) takes everything but Effekseer from npm. Effekseer's
two files are the ones in `docs/` of https://github.com/effekseer/EffekseerForWebGL (commit accb827). They are version
1.70; 1.80.8 is only in that project's release downloads. An effect has to be exported by an editor no newer than the player.
Afterwards open the demo with `?hold` off and on, at desktop and phone size.

**Checked in December 2026** with the site's r187 file and with r128, in Chrome without a graphics card: 90 crates came to
rest on the hills, 20 walkers crossed the map around the rocks, a 6,016-triangle rock became 537, an Effekseer sample
played, and a download that failed worked when asked for again. Physics and walkers together took about 1.6 ms a
step there. Not timed on a phone or a school laptop.
