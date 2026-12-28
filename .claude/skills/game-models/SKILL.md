---
name: game-models
description: Build or replace 3D models in this site's three.js games with the shared model maker (e63334287a3deaa3/modelkit.js) - people with real proportions and team kits, animation poses, crowds, and rounded props and vehicles made in code. Use this whenever a game's characters, players, cars, props or crowd look blocky, flat, plain or like mannequins, when a new 3D game needs people or vehicles, or when the user asks for better 3D models. Pair it with game-graphics (light, colour, pictures) and game-performance (what it costs).
---

# Game models

`e63334287a3deaa3/modelkit.js` sets `window.MK`. It makes models from code, so there is nothing to download and no
licence to track, and it draws the same on three r187 (`/lib/three/r187/`) and r128. Load it after `../autores.js`.
Read Fastbreak (`kitTex`, `animatePlayers`, the arena) and Blitzline (pads and helmets, the far crowd, a swept stadium) as
examples.

## People in realistic games

Owner decision, December 2026: every person in a realistic 3D game is one of the photo-real people in
`e63334287a3deaa3/peoplekit/` (`window.RealPeople`, notes in `_docs/site/peoplekit.md`). `RealPeople.human()` takes the same
options as `MK.human()` below and gives back the same rig, so everything here about posing, kits and extras still
applies; `MK.human` stays as the fallback for when the files don't load, and for stylised games.

## Games that stay blocky

Owner decision, December 2026: Backrooms 1v1–4v4 (the build-fight shooter) and the Roblox-style obstacle games (Spire,
Turbo Trail, Escapade) keep their box people and plain scenery. Smooth models were tried in all four and taken out again.
Anything added to them is built from plain boxes to match; don't use `human` there.

## The order that works

1. Take before pictures of real play, and note the draw calls and triangles (`renderer.info.render`).
2. Fix colour first. Most of the older games hand sRGB hex colours to lights that expect linear ones, which is why they
   look washed out. `MK.rgb(hex)` and `MK.linear(material)` convert; the lights then need turning down and re-balancing.
3. Replace the models. Keep the game's own positions, sizes, hit boxes, network messages and timing exactly as they
   are: only what is drawn changes. Pose the model from the state the game already keeps.
4. Join everything that never moves (`MK.join`) into one mesh per material.
5. Take the same pictures again, and compare the simulation before and after where the game has a self-play hook.

## What is in it

- **Shapes**: `loft` (a skin over a list of rings: limbs, bodies, car shells), `box` (rounded), `turn` (lathe),
  `tube`, `ball`, `blob`, `slab` (an outline with depth and a bevel). `at` places a shape, `mirror` flips it.
- **Surface**: `paint(shape, colour or function, { r, m, e })` bakes colour, roughness, metal and glow into the
  vertices, so a whole car or character is one material and one draw call. `shade` darkens the creases. `mat` makes
  the material; `mat({ low: true })` is the cheap one for phones and the low setting. `env` makes soft reflections.
- **People**: `human(options)` is one skinned mesh with 17 bones: height, build, skin, hair, face, top, shorts or
  trousers, socks, shoes, gloves, bands, and `torso` to reshape the body (shoulder pads, armour). `detail` 0, 1 or 2 is about 3,000, 7,000 or 11,000 triangles. `kit` paints a
  shirt and shorts texture (numbers, stripes). `extra` adds anything else to a bone: helmet, pads, pack.
- **Motion**: fill a pose object, then `pose(rig, P, k)` eases the rig to it and keeps the feet on the ground.
  `stride`, `idle` and `cadence` make running and standing; `reach` puts a hand on a point in the world (the ball, a
  wheel, a gun).
- **Crowds**: `crowd(seats, options)` is a few instanced meshes, about 110 triangles a fan; `cheer()` and `tick(dt)`
  move it. It halves itself when `AutoRes.scale` drops to 0.7 or below. `far: true` draws each fan as a picture on two triangles
  that turns to the camera, for stands more than about 25 m away: 14,000 of them are one draw call (Blitzline).

- **Cars** (`e63334287a3deaa3/carkit.js`, loaded after modelkit.js): `MK.car({ kind, L, W, H, wb, wr, paint, stripe, wing, detail })`
  gives `geo` (the whole body, one draw call), `tail` (the rear lights, a separate small mesh so they can brighten) and
  `wheels` (where each one goes). `MK.wheel({ r, w, rim })` is the wheel; `sides: 1` draws only the outside for half the
  triangles, and turns by half a circle for the other side. `MK.CARS` lists the ready kinds, and `MK.buggy()` is an open buggy with a driver, `MK.racer()` an open-wheel racing car, and `MK.kart()` a toy go-kart with its driver. `extra(put, body)` adds
  parts of your own, with helpers for where the bodywork is (`body.topC(z)`, `body.hw`). Keep finished shapes in a
  table by kind, colour and look, so a street of the same car is built once. Garage Tycoon is the example.
  `parts: true` gives one shape per material instead (`parts.paint`, `second`, `glass`, `trim`, `lamp`; a wheel gives `tyre`,
  `rim`, `dark`), for games that put team colours or decals on the paint themselves (Boostball).

- **Scenery** (`e63334287a3deaa3/scenery.js`): `tree`, `pine`, `palm`, `bush`, `rock`, `peak`, `hill` and `block` (a box with
  rounded edges for 44 triangles). Merge them all into one mesh. Set `MK.linear` before making any: a page without
  `outputEncoding` needs it false, or everything comes out too dark.

A person faces +z, and their own left is +x. A car's nose is +z and its wheels stand on y = 0.

## Rules

- Give every model a cheaper version for phones and the low setting: lower `detail`, `mat({ low: true })`, fewer fans.
- Budget for what is on screen at once. Six people at detail 2 is fine; twenty is not.
- Call `rig.dispose()` when a character is thrown away. Shapes and kit textures shared by several rigs are the game's
  own to dispose of.
- Original designs only: no real teams, players, brands or characters from other games.
- Say what was not checked. A test container has no graphics card, so it cannot measure frame rate.
