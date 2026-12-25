---
name: engine-tools
description: Use the site's shared engine tools (lib/engine) - Jolt Physics, Recast Navigation, meshoptimizer, FastNoise Lite and Effekseer - in a three.js game. Use for every new high-end or "AAA" 3D game on this site, and whenever a 3D game needs real physics (crates, ragdolls, vehicles, debris), enemies or crowds that find their way around walls, large terrain, far-away versions of heavy models, or editor-made effects. Not for 2D, puzzle or simple blocky games, and not a reason to rewrite a game that already works.
---

# Engine tools

Free tools that big games use, already in `lib/engine/` and tested with this site's three.js. Arjun asked for them to be
used in the new high-end games (December 2026). `CLAUDE.md` and `new-game` still apply: these are code, so they are
allowed, but models, textures and sounds are still made from scratch.

## Pick what the game needs

| The game needs | Tool | Name in `load()` | Download |
|---|---|---|---|
| Things that fall, stack, roll, crash or break; ragdolls; realistic vehicles | Jolt Physics | `jolt` | 883 KB |
| Enemies or crowds that walk around walls and each other | Recast Navigation | `recast` | 236 KB |
| Heavy models that need a lighter copy for far away | meshoptimizer | `meshopt` | 52 KB |
| Terrain, clouds, wear and patches that look natural | FastNoise Lite | `noise` | 16 KB |
| Effects an owner made in the Effekseer editor | Effekseer | `effekseer` | 344 KB |

For a big open 3D game, start with the first four. Leave out what the game doesn't use: every one is a download on school
Wi-Fi. A racing game on flat track, or a shooter whose walls are all boxes, may not need Jolt.

**On the same list, but not for the browser:** Voxel Tools and Terrain3D (Godot only), Wicked Engine (its own desktop
engine), Material Maker (a desktop app), ozz-animation (C++ with no JavaScript version). Instead: terrain from
FastNoise in chunks (`city-streaming`), textures in code (`game-graphics`), movement with MotionKit
(`character-animation`). Don't tell an owner that a game uses these five.

## Load

After `three.min.js` and `autores.js`. Works on r187 and r128.

```html
<script src="/lib/engine/engine.js"></script>
```
```js
const { Jolt, Recast, Meshopt, FastNoiseLite } = await Engine.load('jolt', 'recast', 'meshopt', 'noise');
```

Do it behind the loading screen (`../loadscreen.js`), and catch a failure: calling `load()` again retries it.
`lib/engine/demo.html` is a complete small scene using all of them. Copy from it.

## Physics: Jolt

```js
const world = Engine.physicsWorld(Jolt, { gravity: -9.81 });
world.addStillMesh(groundMesh);                       // exact triangles, for things that never move
const half = new Jolt.Vec3(0.5, 0.5, 0.5), box = new Jolt.BoxShape(half, 0.03);
Jolt.destroy(half);
box.AddRef();                                         // several bodies share it
const body = world.add(box, { x: 0, y: 8, z: 0, change: (s) => { s.mFriction = 0.6; } });
// every frame
world.step(dt);                                       // fixed 1/60 s steps inside
world.place(body, crateMesh);
```

- Moving things get simple shapes (box, sphere, capsule, convex hull), never `addStillMesh`.
- **Free what you make.** Every `new Jolt.X()` lives until `Jolt.destroy(x)`. One leaked `Vec3` a frame fills the memory.
  Make a few once and reuse them. Values that `Get...()` hands back are not yours to destroy; copy the numbers out at once.
- Players: use `Jolt.CharacterVirtual`, not a box with forces. Cars: `VehicleConstraint`. Jolt's own examples
  (`character_virtual.html`, `vehicle_wheeled.html` in github.com/jrouwe/JoltPhysics.js) show the calls.
- An older game with its own walls and bullets doesn't have to change them: Longspur's `js/loose.js` lets Jolt move the barrels
  and has the game's own collider follow each one, and only simulates what has been touched.
- Online games: one player's computer or the existing room logic still decides what happened. Physics on two computers
  drifts apart, so send positions as now (`netsmooth.js`) and use Jolt for local debris.

## Paths and crowds: Recast

```js
const cs = 0.3, ch = 0.2;                             // size of one cell, in metres
const nav = Recast.threeToSoloNavMesh(solidMeshes, { cs, ch,
  walkableRadius: Math.ceil(0.5 / cs), walkableHeight: Math.ceil(1.8 / ch), walkableClimb: Math.ceil(0.4 / ch), walkableSlopeAngle: 40 });
if (!nav.success) throw new Error(nav.error);
const query = new Recast.NavMeshQuery(nav.navMesh), crowd = new Recast.Crowd(nav.navMesh, { maxAgents: 40, maxAgentRadius: 0.5 });
const { point } = query.findClosestPoint(spawn, { halfExtents: { x: 3, y: 4, z: 3 } });
const agent = crowd.addAgent(point, { radius: 0.45, height: 1.8, maxAcceleration: 10, maxSpeed: 3.2 });
agent.requestMoveTarget(goal);                        // when the goal changes, not every frame
// every frame
crowd.update(Math.min(dt, 0.1));
const p = agent.position();
```

- The `walkable...` numbers are in cells, not metres: divide by `cs` or `ch` as above.
- **Don't use `crowd.update(step, dt, n)` with `agent.interpolatedPosition`.** In 0.44.0 it stands still when the frame
  time equals the step. Use the one-number form and `agent.position()`.
- `requestMoveTarget` looks only 1 m around the goal. Put the goal through `findClosestPoint` first on hilly ground.
- The path floor is approximate, so set feet from the real ground height.
- **Big maps, or walls the game keeps as circles and boxes:** `Engine.pathWorld(Recast, {...})` makes the walkable map one
  square at a time, only where someone is walking (about 5 ms a square of 36 m, so ask before a fight starts, not during it), and can make one again when something
  solid moves. What it wants is written above it in `lib/engine/engine.js`; copy from Longspur's `js/paths.js`.
- Doors and walls that change often: `threeToTileCache`.

## Lighter copies: meshoptimizer

```js
const far = Engine.lighter(Meshopt, geometry, 0.1, 0.03);   // aim for 10% of the triangles, move at most 3% of its size
```

Put both in a `THREE.LOD`. It stops early if the shape would suffer, so read `far.index.count` instead of assuming. It
works on still models, not on people with bones. Flat-shaded models with no shared corners barely shrink: merge corners first.

## Terrain: FastNoise Lite

```js
const noise = new FastNoiseLite(seed);
noise.SetNoiseType(FastNoiseLite.NoiseType.OpenSimplex2);
noise.SetFractalType(FastNoiseLite.FractalType.FBm);
noise.SetFractalOctaves(5);
noise.SetFrequency(0.018);
const y = noise.GetNoise(x, z) * 5;                   // -1 to 1, so about 5 m up and down
```

Keep one `height(x, z)` function and use it for the ground, feet, trees and spawns. The same seed gives the same land for
everyone, so an online game only sends the seed.

## Effects: Effekseer

Only when an owner has made an effect: they are drawn in a desktop editor, so Claude can't make one, and downloaded effects
break the from-scratch rule. Otherwise make effects in code (`game-graphics`).

```js
const fx = effekseer.createContext();
fx.init(renderer.getContext());
const boom = fx.loadEffect('fx/boom.efk', 1, onReady, onError);
fx.play(boom, x, y, z);
// every frame, after renderer.render(scene, camera)
fx.update(dt * 60);
fx.setProjectionMatrix(camera.projectionMatrix.elements);
fx.setCameraMatrix(camera.matrixWorldInverse.elements);
fx.draw();
renderer.resetState();                                // or three.js draws wrongly afterwards
```

This player is version 1.70: export from an Effekseer editor no newer than that.

## Before shipping

Measure with `game-performance` on the Low setting too, and give Low fewer bodies and walkers. List the tools used in the
game's notes file.
