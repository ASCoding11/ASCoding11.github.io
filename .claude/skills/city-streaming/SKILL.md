---
name: city-streaming
description: Add or change city content in Slickwater (districts, blocks, building kinds, roads, props, the world edge) or its chunk streaming in js/city.js and js/stream.js, or build a streamed city for another three.js game on this site. Use when the map grows, a building type is added, chunks pop, memory climbs, or draw calls rise.
---

# City streaming

Read `open-world-game` first. Two files, two jobs: `js/city.js` is the city as data, `js/stream.js` draws it.

## The data comes first

- The world is square chunks of `TUNING.world.chunk` (96 m). Each chunk holds one crossroads, one north-south and
  one east-west road strip, and one 80 m lot. Everything is generated at load from a seed, so it is the same on
  every visit.
- A chunk's data: `buildings` (boxes `x0, z0, x1, z1, h, kind, wall, seed`), `props`, `parking`, and the colliders
  `boxes` and `circles`. Collision (`resolveCircle`), sight (`raycast`, `sees`), the road graph (`nodes`, `edges`,
  `lanePos`, `nextEdges`, `nearestEdge`, `light`) and sidewalks all read this data.
- To add content, change the data: a district is a row in `SW.DISTRICTS` plus a rule in `city.district()`; a
  building kind is a new `kind` string that stream.js learns to draw. Never add a wall in stream.js alone.
- Traffic lights are stored on road nodes, so the rule holds whatever is drawn.

## Drawing rules

- One merged, vertex-coloured mesh per chunk on `SW.R.vc`, props included, plus one always-drawn low-detail
  backdrop of the whole city so an unbuilt chunk shows a simpler city in the haze and never a hole.
- At ground level a building is exactly on its collision box. Parts above 2.5 m may lean out.
- Gameplay is flat at y = 0. Sidewalks are drawn 4 cm up with a lip; do not raise them for real.
- Keep a chunk under about 6k triangles (the first city averages 1.6k, largest 4.9k).

## Streaming rules

- Build chunks within `TUNING.stream.load` of the target, nearest first; dispose beyond `TUNING.stream.keep`. The
  gap between the two stops chunks flickering at a boundary.
- Spend at most `TUNING.stream.msPerFrame` a frame, in resumable steps (ground, one building, props, mesh).
- `SW.stream.prime(x, z)` builds everything at once: call it after any teleport, start or respawn.
- The fastest vehicle must not outrun the loader. If a faster vehicle is added, re-run the round-trip check; the
  alternatives are a larger load radius or a lower top speed.
- Fog uses the sky's colour and hides the load edge.

## Check before finishing

`tests/stream-check.js`: no frame with the chunk under the camera missing during a full-speed round trip; geometry
count back where it started (no leak); nothing rebuilt when stepping back and forth over a chunk line; zero shader
errors, also with `?low`. Then look at screenshots at street level in every district and from above. Report draw
calls and triangles for a Midtown street view (first city: 23 and 64k with shadows, 13 and 29k on Low).
