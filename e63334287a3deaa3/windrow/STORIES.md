# Leaf Sweep stories: how to write one

Leaf Sweep (`e63334287a3deaa3/windrow/`) now plays any number of *stories*. A story is one plain object, a **plan**,
registered as `WR.PLANS.<id>` by its own file `js/story-<id>.js`. The engine (`world.js`, `leaves.js`, `game.js`)
builds whatever plan is active and knows nothing about any one place. The original five walled gardens are the story
`main` (`js/story-main.js`), which is also the biggest worked example. A small complete example is at the end of these
notes (section 18), tested.

Contents: 1 Rules · 2 Loading and choosing a story · 3 Saves · 4 The plan, field by field · 5 Areas · 6 Things that
stand still · 7 Ground types and moving water · 8 The light (look) and changing it during play · 9 Scenery: draw(ctx)
· 10 The game ctx · 11 Leaves: the extension object X and leaf hooks · 12 Held leaves · 13 Blocks placed during play
· 14 Nets · 15 Tools, upgrades, prompts, HUD · 16 Sound · 17 Testing · 18 Example plan

---------------------------------------------------------------------------------------------------------------------

## 1. Rules for story writers

- A story is **one file**, `js/story-<id>.js`, plus a `<script>` line for it in `index.html` among the other story
  files (before `surfaces.js`). It does not change `surfaces.js`, `parts.js`, `plants.js`, `places.js`, `world.js`,
  `leaves.js`, `game.js`, `audio.js`, `hands.js`, `models.js`, `es.js` or `story-main.js`. If the framework lacks something, build it inside the story's file with the hooks below; if that is
  impossible, add it to the engine in a form every story can use, and check that the Walled Gardens still plays,
  looks and saves exactly as before (section 17).
- The file only defines the plan (and its Spanish). **All code runs inside hooks** (`draw`, `afterBuild`, `onLoad`,
  `tick`, `animate`, `prompts`, ...). At file load time THREE exists but `WR.kit`, `WR.surf`, `WR.AREAS`, `WR.leaves` and the rest do not.
- Start the file with `var WR = window.WR = window.WR || {}; WR.PLANS = WR.PLANS || {};` (never replace
  `window.WR`; tests inject plans before the page's scripts run).
- Everything is made in code: no downloads, images, fonts or outside scripts. Colours are screen colours: pass them to
  `Builder` methods as strings (they are linearised for you) or through `ctx.lin('#rrggbb')` for your own materials.
- Anything that must come out the same on every load (layout, `leafStart`, scattered props) must not use
  `Math.random()`: use `ctx.rng(seed)` / `WR.rng(seed)`, or the leaf/cell index.
- All text is in your own words, and every player-visible string has Spanish (section 15.6).
- Never change the order of `areas` once players have saves (arrays in the save are by area index); add new areas at
  the end. Moving solid things over ground where saved leaves lie makes those leaves count as gone.
- Hooks that run every frame (`tick`, `animate`, `WR.leafHooks.force`/`step`, tool `use`) must not allocate much;
  `force` runs once per awake leaf per frame (up to a few thousand), so keep it to a few arithmetic operations.
- The Walled Gardens must stay exactly as it is: do not touch `WR.PLANS.main`, `windrow:v1` or `keybinds:windrow`.

**Plain stories.** A story with no mechanics of its own (only areas, walls, props, bins, chutes and scenery) can be
written as `WR.PLANS.<id> = WR.storyKit.plan({ ... })` (`js/story-kit.js`): it adds the rake start, `wallList` (a list
of `['x', z, from, to, [gaps], height]` / `['z', x, ...]`, height `'low'` or a number), `ring` (trees and hills beyond
the walls). No story can soft-lock: in every story `game.js` (`keeper`) opens the cheapest gate that may be opened,
free, when every open area is 100% clear and no such gate is affordable (checked every 2 s, so stuck saves recover on
load); stories need no rule of their own for that. `js/story-farm.js` is the shortest example. `js/story-weekly.js` (Weekly Garden) builds its whole plan from the
week's number at load time, so its layout changes every Monday (00:00 UTC) with no hand-made level.

## 2. Loading and choosing a story

Script order in `index.html`: `lang.js`, `es.js` (head) ... `three.min.js`, `../autores.js`, `../keybinds.js`,
`js/story-main.js`, `js/story-kit.js`, `js/story-weekly.js`, `js/story-gull.js`, `js/story-brook.js`, `js/story-lantern.js`, `js/story-farm.js`,
`js/story-allot.js`, `js/story-college.js`, `js/story-castle.js`, then `world.js`, `leaves.js`,
`audio.js`, `models.js`, `game.js`. A story file runs before the engine, after `lang.js` (so `BackRoomLang.add` works).

`WR.STORY` (the active id) is chosen once, in `world.js`:

1. `?story=<id>` in the address, if a plan with that id and an `areas` list is registered (`[A-Za-z0-9_-]{1,24}`);
2. else localStorage **`windrow:story`** (the story last picked), if registered;
3. else `main`.

`WR.PLAN` is that plan (`plan.id` is set to the id). `WR.fillPlan(plan)` fills defaults (below) before anything reads it.

**The picker.** When more than one story is registered *and* the Walled Gardens' Front Yard is clear (`done[first]`
in `windrow:v1`) or any other story has a save, the title shows the story's name and a **Stories** button. The list
(the Walled Gardens first, then the others in file order) shows each name, premise and progress: *New*, *N% cleared*
(at least 1% once anything is cleared) or *All clear*, with *Playing now* on the current one (it has keyboard focus;
Tab/Enter work; every row is a 44 px+ tap target). Picking one stores `windrow:story`, saves the current game if it
has changes, shows a short cover in the story's `card.color` and reloads with `?story=<id>` (other query parts such as
`?gardens=1` are kept). With only `main` registered none of this shows.

## 3. Saves (one per story)

| story | localStorage key |
|---|---|
| `main` | `windrow:v1` (unchanged) |
| any other id | `windrow:v1:<id>` |
| which story was picked last | `windrow:story` |

A story's save has the same JSON shape as `windrow:v1` (acorns, earned, up, unlocked, done, rewards, bagUnits,
bagFill, gone, tool, seen, pos, secs, binFill, set, leaves, leafMul, ...) plus:

- `story`: `{}` at first, **yours** to fill with anything JSON-safe and small (`ctx.state.story.rang = 2`). Call
  `ctx.changed()` after changing it (it saves 8 s later, on pause and on leaving) or `ctx.save()` to save now.
- `nets`: one entry per `chutes` entry: `null` for a chute, `{ n, u }` for a net (n = leaves in it, u = their units per
  area). Kept by the game.
- `up` also holds your own upgrades' levels (0 until bought).

**First visit.** A story with no save starts from a fresh save with your plan's `start` merged in (one level deep:
`start.up` is merged into `up`, `start.seen` into `seen`, arrays and plain values replace). Without `start` it gets
`{ up: { rake: 1, rakePush: 1 }, tool: 1, seen: { grab: 1, bin: 1, chute: 1, shop: 1 } }` (rake in hand, tutorial
lines skipped). The player's settings (`set`: look speed, volume, quality, flipped look, chosen) are copied from
`windrow:v1` when the story save is first made; after that each story keeps its own. Key bindings
(`keybinds:windrow`), `autores.js`'s scale and play time (`stats.js`, `data-game="windrow"`) are shared by all stories.

**Leaves in the save.** `leaves[ai]` is a base64 string of two uint16 per leaf (centimetres from the grid corner
`grid.x0, grid.z0`), `65535, 65535` = gone, **`65534, h` = held by holder `h`** (section 12), or `''` when the area is
untouched (it is scattered again from its seed, and `leafStart` runs again) or has no leaves left. Saved positions
are rounded to the centimetre, so a leaf against a wall can come back up to 3 cm away. If the number of leaves an area
should have changes (you changed its ground, or the quality setting changed) the area is scattered again keeping its
cleared share.

Saving happens 8 s after a change, on pause, when the tab is hidden or closed, after a bin, a net, a gate, a purchase
or a cleared area, and when switching story.

## 4. The plan, field by field

Defaults in brackets. Positions are metres on the ground plane (x to the east, z to the south, y up); the player looks
along -z when `yaw` is 0.

| field | meaning |
|---|---|
| `name` | Story name (title, list). [id] Passed through `T`. |
| `premise` | One sentence for the list. [''] `T`. |
| `intro` | Big line of the opening card. ['The old gardens ...'] `T`. |
| `introDo` | Second line of the card: a string or `function (touch) { return '...'; }`. [stories: "hold the left mouse button / hold *Rake* to work the leaves at your feet" when the start tool is not the hands] `T`. |
| `card` | `{ color }`: the list's accent and the cover shown while switching. ['#3f6b52'] |
| `grid` | **Required.** `{ x0, z0, w, h }`: the grid corner (m) and size in 0.25 m cells. Everything must lie inside. Keep it small (the Walled Gardens: 248 x 216). |
| `S` | Information only (main's scale). |
| `grounds` | Ground types by index (section 7). [lawn, pave, deck, gravel] |
| `areas` | **Required.** The areas (section 5). |
| `order` | Area indexes in the order the journal lists them. [0, 1, ...] |
| `first` | The area the player starts in (`WR.YARD`); it is open from the start. [`order[0]`] |
| `reveal` | Opening this area shows the full HUD (blower in the shed, map, finder button). [`first`] |
| `gates`, `bins`, `chutes`, `trees`, `hedges`, `benches` | Section 6. [] |
| `canopy` | Tree crown colours. [autumn list] |
| `overlays` | Ground patches (section 7). [] |
| `gateGround` | Ground index painted in gate gaps. [min(3, last)] |
| `spawn` | `{ x, z, yaw }` where a new player stands. [middle of `first`] |
| `walls(W)` | Builds the walls (section 6). |
| `solids(G)` | Marks your own solid cells, water, currents, bridges (sections 6, 7). |
| `sealKeep(c)` | Return true to keep a free cell that the reachability seal would close (e.g. the middle of a wide river whose current carries leaves out). |
| `scatterOk(c)` | Return false to keep leaves from being scattered on cell `c` (e.g. a pond); such cells also do not count toward the area's leaf number. |
| `countGateCells` | Main only (keeps old saves loading). Leave unset: gateways are never scattered on and never counted. |
| `look` | Light, fog and sky (section 8). [the Walled Gardens' afternoon] |
| `wallStyle` | `{ surf ('brick'; or 'rubble', 'ashlar', 'stone', 'render', a surface of section 9), color ('#a86c54'), cap (colour, or null for none; '#d6cdbb'), piers (true; 'gates': only beside gates; false) }` |
| `hedgeStyle` | `{ h (1.9 m), color ('#4a7a38') }` |
| `dress` | `false`: no long grass at the feet of walls and no creepers on them. [both] |
| `arches` | `false`: no iron arch over gates whose `from` is an area. [arches] |
| `titleCam` | Camera behind the title card: `{ x, y, z, sx, sz, at: [x, y, z], speed }` (it circles sx by sz around x, z at `speed` radians a ms), or `function (now, camera)`. [6 m behind the spawn, 4.2 m up]. Check it is not inside a tree. |
| `map` | Journal map: `{ x, z, s }` (canvas x = (x - map.x) * s). [fitted to the grid] |
| `mapDraw(g, X, Z, s, ctx)` | Draw your own shapes on the map canvas `g`; `X(x)`, `Z(z)` map a position; `s` px a metre. |
| `draw(ctx)`, `afterBuild(ctx)` | Your scenery (section 9). |
| `start` | First-visit save values (section 3). |
| `upgrades`, `hide`, `tools` | Section 15. |
| `leafStart(ai, X)` | Section 12. |
| `onLeaves(ctx)` | After every new leaf set (load, and each quality change). |
| `onLoad(ctx)` | Once, after the game is built and the save loaded (title showing). Register leaf hooks, sounds, re-apply saved blocks and looks here. |
| `tick(dt, ctx)` | Every simulation step while playing, before the leaves move. |
| `animate(dt, ctx)` | Every drawn frame while playing, and on the title (every other frame, dt doubled): moving scenery only. |
| `prompts(ctx)` | Things to use (section 15.3). |
| `widget(ctx)` | One short HUD line (section 15.4). |
| `hint(ctx)` | The bottom line when nothing else is shown (section 15.4). |
| `onClear(ai, ctx)` | An area was just cleared to 100%. |
| `onUnlock(ai, ctx)` | An area was just opened (bought, freed by `opens`, or `ctx.open`). Not called for captains. |
| `onNet(k, ctx)` | Net `k` (index in `chutes`) was just emptied. |
| `gone(ai, how, idx, ctx)` | A leaf of area `ai` left the garden by your own way (`X.collect(i, how, idx)` with a `how` that is not 'chute'); it has already been paid. |
| `shedShows(u, state, isOpen)` | Return true or false to show or hide a built-in upgrade in the shed (null: the usual rule). |

## 5. Areas

`areas: [ { ... }, ... ]`, indexed from 0 (saved by index):

| field | meaning |
|---|---|
| `id` | Short word. |
| `name` | Shown on the HUD, map, signs, toasts (`T`). |
| `x0, x1, z0, z1` | Its rectangle (m). Areas must not overlap; walls go on their edges. |
| `ground` | Index into `grounds`. |
| `leaves` | Its size in sack units (how much sack all its leaves fill). The sack holds 30 units at first. |
| `units` | What all its leaves are worth together, in acorns before upgrades (the same at every quality). |
| `cost` | Acorns to open its gate (0 for open ones). |
| `need` | `[area, share]`: that area must be at least `share` cleared before this one can be bought, or null. |
| `bonus` | Acorns for clearing it. |
| `reward`, `rewardName`, `rewardText`, `rewardTouch` | Given on clearing: `state.rewards[reward] = 1`. Built-in effects: `'sprint'` (Shift / Run button), `'crouch'` (kneel: C / Kneel button), `'spring'` (higher jump), `'magnet'` (chutes pull leaves in). Any other word is just remembered (read `ctx.state.rewards.yourWord`). `rewardText` is shown on clearing, `rewardTouch` instead on touch screens. |
| `pal` | Five leaf colours. [autumn] |
| `open` | 1: open from the start (the `first` area always is). |
| `opens` | Clearing this area opens that area's gate for free (its gate then says "Clear every leaf in *this area* and this gate opens", or its own `text`). |
| `dense` | Leaf thickness multiplier (main's yard: 1.5). [1] |

How many leaves: open ground of the area (m², minus walls, props, chutes, gateways and `scatterOk` refusals) times the
quality (Low 14, Medium 24, High 40 a m²) times `dense`, at least 40. Each leaf is worth `units / count` acorns and
fills `leaves / count` of the sack, so prices and progress do not depend on the quality.

An area counts as cleared when it has no leaves left on the ground, none **held** (section 12) and none in the sack or
a net. `ctx.leaves.share(ai)` is its cleared share (0..1).

## 6. Things that stand still

- `gates: [{ area, axis, x, z, from, reach, text }]`: a 3 m gap in a wall, closed by a swinging gate until `area` is
  open. `axis: 'x'`: the wall runs along x (the gap spans x - 1.5..x + 1.5); `'z'`: along z. `from`: the area that must
  be open before its sign shows [first; -1: never]. `reach`: how near the prompt shows [3.6]. `text`: its own words
  instead of the price (then it cannot be bought: open it with `opens` or `ctx.open`). Put a matching gap in your wall.
- `bins: [{ area, x, z }]`: compost crates (1.4 m square, solid) where the sack is emptied for acorns (+20% when full).
  Put them flush against a wall or well clear of it: a slot behind a bin traps leaves (the seal closes it).
- `chutes: [{ area, x, z, kind, cap, half, reach, axis, draw }]`: `kind: 'chute'` [default] is a grate in the ground
  (1.5 m square, `half` 0.75) that takes any leaf reaching it and pays at once; `kind: 'net'` is section 14.
- `trees: [[x, z, size, fine]]`: a trunk (solid disc of radius 0.38 x size) and a crown in `canopy` colours; `fine`:
  rounder crown (for trees seen up close).
- `hedges: [[x0, x1, z0, z1]]`: solid hedge boxes. `benches: [[x, z, turned]]`: slatted benches (1.8 x 0.6 m; turned
  1 = along z).
- `walls(W)`: `W.x(z, xa, xb, gaps, h)` a wall along x at z from xa to xb; `W.z(x, za, zb, gaps, h)` along z; `gaps` is
  a list of gap centres (3 m gaps for gates); `h` = `W.TALL` (2.6, default) or `W.LOW` (1.15) or any height;
  `W.add(x0, x1, z0, z1, h)` a free box. Walls are 0.5 m thick and block leaves and player.
- `solids(G)` runs after everything above is marked (and after it is copied to the player layer). Shapes are
  rectangles `(x0, x1, z0, z1)` or discs `(x, z, r)`:
  `G.both`/`G.bothDisc` (blocks leaves and player), `G.player`/`G.playerDisc` (player only: water you cannot wade),
  `G.leaf`/`G.leafDisc` (leaves only: a grating, a low net you can step over), `G.walk` (open for the player again: a
  bridge), `G.current(x0, x1, z0, z1, vx, vz)` (moving water, section 7), `G.ground(x0, x1, z0, z1, g)` (ground type
  under the leaves). Raw arrays and helpers: `G.rect(arr, ...)`, `G.disc(arr, ...)`, `G.solid`, `G.pblock`, `G.gtype`,
  `G.flow`, `G.curX`, `G.curZ`, `G.areaOf`, `G.cellOf`, `G.CELL`, `G.X0`, `G.Z0`, `G.GW`, `G.GH`. **Draw** these things
  yourself in `draw(ctx)`: `solids` only changes the grid.
- **The seal.** After `solids`, with every gate open, the engine finds every cell a player can stand in (walking from
  `spawn`) and closes (for both layers) any free cell with no standing spot within 2 m in a clear line, so no leaf can
  ever be stranded. `WR.sealed` is how many cells it closed (main: 4). Water the player cannot stand in is fine while
  its middle is within 2 m of a bank; for wider water return true from `sealKeep(c)` for cells the current clears.

Grid arrays (one entry a 0.25 m cell, `c = WR.cellOf(x, z)`, -1 outside; `WR.cellX(c)`, `WR.cellZ(c)` its middle):
`WR.solid` (leaves), `WR.pblock` (player), `WR.gtype`, `WR.inlet` (chute/net index or -1), `WR.areaOf`, `WR.flow`,
`WR.curX`, `WR.curZ`, `WR.gateCell`. `WR.solidAt(x, z)` (player), `WR.leafSolidAt(x, z)`, `WR.rectCells(x0, x1, z0,
z1)`, `WR.discCells(x, z, r)` (cell lists). Do not write the arrays after loading except through section 13.

## 7. Ground types and moving water

`grounds: [{ id, surf, tint, friction, map, step }]`, indexed by `gtype`:
`surf` is one of `WR.surf.KINDS` ('lawn', 'pave', 'deck', 'gravel', 'turf', 'meadow', 'field', 'cobble', 'flag',
'board', 'soil', 'path', 'water'), [the `id`, or 'pave' if that is not one]; `tint`: its colour instead of the usual
one. All ground is one material that reads which kind a cell is, so soft kinds wander into each other at the edge and
hard ones keep it straight; at most 8 kinds. (`tex` and `scale` of older plans are not used.) `friction`: how fast a
sliding leaf stops (lawn 7.5, gravel 6, deck 4.2, paving 3.2; water about 0.6); `map`: its colour on the journal map;
`step: 'wood'`: hollow footsteps. An area's `ground` covers its rectangle; `overlays: [{ ground, rects: [[x0, x1, z0,
z1], ...], y, gates }]` paint patches on top (drawn at height `y` [0.012], `gates: true` also paints the gate gaps) and
set `gtype` under them.

**Moving water.** `G.current(x0, x1, z0, z1, vx, vz)` marks cells whose leaves are carried at (vx, vz) m/s (`WR.flow`,
`WR.curX`, `WR.curZ`, `WR.flowOn` true when any exist). A leaf lying on such a cell eases toward the current's speed
(about 5% a frame), never sleeps while it is moving, falls asleep when it is held still (against a bank, a full cell, a
full net), and wakes again when the leaf in front moves on downstream (so a queue behind a net advances when it is
emptied). Leaves lying on water are woken when the game loads. Combine with `G.player` (nobody wades in) and a low
`friction` ground, draw the water in `draw`. A current ending in a net or chute carries leaves into it.

## 8. The light (`look`) and changing it during play

```
look: {
  exposure: 1.0,
  sun: { pos: [-36, 30, 42], at: [-1.6, 0, 2], color: '#ffe2b4', intensity: 1.0, shadow: 40, near: 5, far: 150 },
  hemi: { sky: '#bcd6f2', ground: '#9a8563', intensity: 0.62 }, ambient: 0.05,
  fog: { color: '#f1d9b0', near: 50, far: 230 },
  far: '#74904a',              // the ground plane beyond the walls (null: none)
  sky: { stops: [[0, '#3a74bd'], ..., [1, '#f1d3a2']], clouds: 11, cloud: 'rgba(255,250,240,.3)', glow: [[0, rgba], ...] or false, glowR: 300, sunY: 0.36, seed: 31, paint: function (g, w, h, rnd) {} }
}
```
Anything left out keeps the Walled Gardens' value (deep merge). `shadow` is the half-size of the sun's shadow box (m):
cover your grid. The shadow map is drawn once (Medium and High) and again only when something calls for it.

**During play:** `ctx.setLook(o)` with any of `exposure`, `sun { pos, at, color, intensity }`, `hemi { sky, ground,
intensity }`, `ambient`, `fog { color, near, far }`, `sky { tint }` (multiplies the painted sky: cheap; `'#ffffff'`
restores it), `sky { map }` (a sky texture you made earlier with `skyTexture`: also cheap) or `sky { stops / paint / ... }` (paints the sky again: tens of milliseconds, do it rarely), `far`. Moving the
sun more than about half a degree redraws the shadow map once. Looks are not saved: keep what you need in
`state.story` and apply it again in `onLoad` (see the example). Low-level access: `ctx.world.sun` (DirectionalLight),
`.hemi`, `.amb`, `.sky` (sphere mesh), `.far`, `scene.fog`; after changing `world.sun` yourself set
`ctx.world.sun.shadow.needsUpdate = true`.

## 9. Scenery: `draw(ctx)` and `afterBuild(ctx)`

`draw(ctx)` runs once while the world is built, after walls, hedges, trees and benches, before chutes, nets, bins and
gates. Add your things:

- `ctx.B`: the shared Builder for props (one merged mesh, vertex colours, casts and receives shadows). Methods:
  `box(x, y, z, w, h, d, color, ry)`, `cyl(x, y, z, rTop, rBottom, h, color, segments)`, `blob(x, y, z, r, color,
  squashY, seed)` (lumpy), `ball(x, y, z, rx, ry, rz, color, segments)`, `add(geometry, color, x, y, z, ry, jitter)`,
  `raw(positions, normals, linearColours)`. Positions are the centre of the shape.
- `ctx.glow`: a second Builder drawn unlit (windows, lamps, embers).
- `ctx.scene`: add your own meshes (water planes, moving things you animate later). Use `MeshLambertMaterial` and
  colours through `ctx.lin`.
- Helpers (also `WR.kit`): `rng(seed)`, `lin(colour)`, `Builder`, `tex(canvas, repeat)`, `canvas(n, fn)`,
  `speckle(g, n, count, colours, min, max, rnd)`, `signTexture([line1, line2])`, `skyTexture(az, o)`, everything in
  `js/plants.js` (`tree`, `bush(B, x, y, z, rx, ry, rz, colour, { size })`, `hedge`, `climber`, `flowers`, `pumpkin` ...)
  and `js/places.js` (`house(B, glow, { x0, x1, z0, z1 }, pots, { wall, trim, roof, roof2, door })`, `shed`, `roof`,
  `face(...)` for windows and doors on any wall, `lampPost`, `bench(B, x, z, turned)`, `barrel`, `cart`, `heap(rng)` ...);
  the comment above each one says what it takes.
- **Surfaces.** What a piece is made of is guessed from its colour (greys are stone, browns wood, greens leaves);
  `B.as('timber')` says it outright for everything after it, until `B.as()`. The names are the keys of `WR.kit.LAY`. More
  shapes: `bar` (a box from corner to corner), `turn(profile, x, y, z, color, seg, matrix)` (a lathe), `rod`, `pipe`,
  `disc`, `face`. `B.leaf` is the Builder for leaf cards (`card`, `clump`) and `B.panes` the one for windows (`glass`).
  `B.plain = true` draws what follows without eased edges, for things far off or behind a wall.
- `ctx.surf` / `WR.surf`: materials for your own meshes: `skin()` (what `Builder.mesh()` uses), `leaves({ sway })`,
  `water(o)`, `pane({ dim })` (glass whose lamps can be turned down). Check `WR.fine` before adding detail: it is false
  on phones and on Low.
- `ctx.out` is what `buildWorld` returns (later `ctx.world` in the game ctx); `ctx.plan`, `ctx.T`, `ctx.cellOf`.

`afterBuild(ctx)` runs at the very end (chutes, nets, bins and gates exist: `ctx.out.collectors[k]`, `ctx.out.bins`,
`ctx.out.gates`). Keep references to things you will move in your file's own variables.

## 10. The game ctx (`ctx`, also `WR.ctx`)

Given to every hook after loading. Fixed: `plan`, `story` (id), `WR`, `T(text, vars)` (translate; use for every
string you show), `p` / `player` (`{ x, y, z, yaw, pitch, vx, vz, eye, ground }`), `camera`, `scene`, `renderer`,
`world` (sun, hemi, amb, sky, far, gates, bins, collectors, props, glow, walls, hedges, groundMats, blobs, setLook,
refreshSigns, ctx), `vm` (view models), `fx` (`fx.spawn(x, y, z, vx, vy, vz, life, colour, size, floorY)`: a falling
particle leaf), `Audio`, `kit`, `vmKit`.
Live (getters): `state` (the save object), `leaves` (the Leaves object), `X` (section 11), `bag` (Vector3 the sack
is at), `tool` (0 hands, 1 rake, 2 blower, 3/4 yours), `touch` (touch controls on), `area` (area the player is in),
`playing`.
Functions: `toast(html, big, secs)` (a notice; html: translate first), `say(text, secs)` (the bottom line for a while),
`pay(units, mult)` (adds acorns as leaves do, with the compost upgrade; returns the amount), `isOpen(ai)`, `open(ai)`
(open an area free, with its sound and line), `save()`, `changed()`, `refresh()` (redraw the HUD's fixed parts after
changing tools or upgrades), `room()` (how many leaves of the current area still fit in the sack), `setLook(o)`,
`block(cells, o)`, `unblock(h)`.

The leaves object (`ctx.leaves`): `N`, `counts[ai]`, `alive[ai]` (on the ground or held), `share(ai)`, `pend(ai)`,
`w[ai]` (acorns a leaf), `fill[ai]` (sack a leaf), `awakeCount()`, and the tools the game uses:
`blow(ox, oy, oz, dx, dy, dz, range, halfAngle, power, dt)` (cone push; returns leaves hit), `rake(ax, az, bx, bz,
radius, vx, vz)` (carry leaves under a line), `scoop(x, z, radius, max, fromX, fromZ, ignoreLine)` (into the sack;
respect `ctx.room()`), `kick(x, z, r, kx, kz)`, `burst(x, z, r, power)`, `pull(x, z, r, power, dt)`, `nearest(x, z,
ai, n, out)`, `countIn(x, z, r)`, `eachAlive(fn(x, z, ai), stride)`.

## 11. Leaves: the extension object `X` and leaf hooks

`ctx.X` (= `ctx.leaves.X`) is the leaf simulation's own arrays and safe operations. A leaf is an index `i` in
`0 .. X.N - 1`; area `ai`'s leaves are `X.firstOf[ai] .. X.firstOf[ai] + X.counts[ai] - 1`. A new X is made on every
quality change (re-read `ctx.X`, never keep it across `onLeaves`).

Read (and in hooks, change velocities): `px, py, pz` (position), `vx, vy, vz` (m/s), `yaw, pit, rol, spin`, `scl`,
`st` (state), `area`, `holder`, `lcell` (cell), `rank` (height in its cell's stack). Per cell: `head[c]` / `next[i]`
(linked list of the leaves in a cell, -1 ends), `cnt[c]`. Constants: `DEAD 0, SLEEP 1, AWAKE 2, TOBAG 3, SINK 4,
HELD 5`, `CAP` (26 leaves a cell turn sliders away), `HARD` (40), `LH` (stack step), `BASE`, `CELL, GW, GH, X0, Z0`.
Also `w`, `fill`, `alive`, `touched`, `counts`, `firstOf`, `N`.

Operations (do not set `st`, `px`, `pz` or the lists directly; use these):

| call | does |
|---|---|
| `X.wake(i)` | A sleeping leaf starts moving (needed before you push a sleeping leaf: sleeping leaves are not simulated). |
| `X.move(i, x, z)` | Put a resting leaf somewhere else at once (false if blocked). |
| `X.hold(i, h)` / `X.release(i, x, y, z, vx, vy, vz)` | Section 12. |
| `X.toBag(i)` | Send a leaf into the sack (check `ctx.room()` first). |
| `X.collect(i, how, idx)` | The leaf leaves the garden now and is paid: `'chute'` (default; chute sound) or your own word (then `plan.gone(ai, how, idx, ctx)` is called). |
| `X.evict(cells)` | Move the leaves out of cells that have just turned solid. |
| `X.wakeNear(cells, r)` | Wake leaves within r cells of these cells. `X.wakeRect(x0, z0, x1, z1)`. |
| `X.eachIn(x0, z0, x1, z1, fn(i))` | Every leaf on the ground in a box (fast: by cell). |
| `X.freeNear(c, R)` | Nearest free, not-full cell to `c` within R cells (-1 none). `X.freeDist(ox, oz, dx, dz, max)`: free distance along a direction. |
| `X.heldIn(h)`, `X.heldCount(h)` | Section 12. |
| `X.rest(i)` | The height a leaf rests at in its stack. `X.draw(i)`: redraw after changing yaw/pit/rol yourself. `X.widen(i)`: call after placing a leaf outside its area. |
| `X.awakeCount()`, `X.isAwake(i)`, `X.time()`, `X.cellOf(x, z)` | |

**Leaf hooks** (`WR.leafHooks`, set them in `onLoad`):
- `WR.leafHooks.force = function (i, dt, X) { ... }` (one function, or null): called for every awake leaf every step,
  after friction and the current, before it moves. Change `X.vx[i]`, `X.vy[i]`, `X.vz[i]`, `X.spin[i]`. Gusts,
  whirlpools, a fan. Keep it cheap; to affect sleeping leaves, wake them first (e.g. with `X.eachIn` in `tick`).
- `WR.leafHooks.step.push(function (dt, X) { ... })`: called once at the start of every simulation step.

Leaves never touch each other; a cell is a stack. Moves are limited to 0.22 m a step so nothing passes through walls.

## 12. Held leaves

A held leaf is off the ground, invisible and not simulated, but still counts as one of its area's leaves (the area
cannot be cleared while any are held). `h` is a holder number 0..65533 of your choosing (a tree, a gull, a lantern).

- `X.hold(i, h)`: take a leaf that is on the ground (false otherwise).
- `X.release(i, x, y, z, vx, vy, vz)`: put it back at (x, y, z) with a speed; it falls and tumbles. A blocked spot
  uses the nearest free cell.
- `X.heldIn(h)` (list of indexes; walks all leaves, so not every frame), `X.heldCount(h)` (cheap).
- **`leafStart(ai, X)`** in the plan: called for every area that is being scattered fresh (never touched; on every
  load, since untouched areas are not saved). Hold some leaves here to start them up in a tree. It must be
  deterministic. Areas stay "untouched" afterwards (holding here does not count as touching).
- Saved as `65534, h`; a quality change keeps the same share of each area held by each holder.
- To show held leaves (a full nest, a lantern glow) draw your own mesh; `widget` can show `X.heldCount(h)`.

## 13. Blocks placed during play

```
var h = ctx.block(cells, { leaf: true, player: true, seal: <player>, leaves: ctx.leaves });   // = WR.block
ctx.unblock(h);                                                                              // = WR.unblock
```
`cells` from `WR.rectCells` / `WR.discCells`. `leaf: false` blocks only the player; `player: false` only the leaves.
Blocks are counted per cell (two overlapping blocks do not open a hole when one goes; cells already solid stay solid).
Leaves in cells that become solid move to the nearest free cell (none are lost) and wake. **Seal guarantee:** a block
that stops the player (default) first works out which ground it would cut off from every standing spot
(`WR.strands(cells)`, about 20 ms on a big grid: once per placement, not per frame) and blocks that too, for both,
until it is removed, so no leaf can be stranded. Removing a block wakes the leaves next to it. `WR.runtimeSolid(c)`:
is `c` solid for leaves only because of a block. Blocks are not saved: keep what is placed in `state.story` and place it
again in `onLoad`. Draw the thing yourself (show/hide a mesh). Leaf counts never change because of blocks.

## 14. Nets

`chutes: [..., { area, x, z, kind: 'net', cap: 40, half: 0.75, reach: 2.6, axis: 'x', draw: true }]`: leaves reaching
its cells drop in (like a chute) but are kept, not paid: `state.nets[k] = { n, u }`. At `cap` leaves the net's cells
turn solid for leaves only, and arriving leaves pile up in front. Standing within `reach` shows "Empty the net" (or
"The net is full: empty it"); Use empties it for acorns (`pay(units)`), opens it again and wakes the leaves waiting
(`plan.onNet(k, ctx)` is called). `cap: 0` or none: never full. Units in a net count as not yet cleared. The engine
draws two posts, a frame and a see-through panel across `axis` (`'x'`: the panel runs along x; `'z'`: along z) and a
hidden heap (`ctx.world.collectors[k].panel`, `.heap`: scale or show the heap yourself); `draw: false` draws nothing.
The leaves' Draught grates reward pulls toward chutes only.

## 15. Tools, upgrades, prompts, HUD

### 15.1 Tools (`tools`, at most two: keys 4 and 5, slots 4 and 5, touch Use button)
```
tools: [{
  id: 'net', name: 'Net', verb: 'Swish',          // slot label; touch Use button text [name]
  icon: '<path d="..." fill="currentColor"/>',    // inside a 24 x 24 svg [a star / a target]
  upgrade: 'net',                                  // buying this upgrade puts the tool in hand
  owns: function (state) { return !!state.up.net; },   // [owned when `upgrade` is bought; no upgrade: always]
  locked: 'Buy the net in the shed first',         // said when picked but not owned
  altName: 'Wide',  altText: 'Net: wide or narrow', // second action: touch button label / keyboard line (string or fn(state))
  overlay: true,                                   // false: do not draw the first-person overlay while in hand
  model: function (vmKit, vm, scene) { return mesh; }, // in front of the camera (added to the overlay scene unless you parent it)
  use: function (dt, ctx, held, how) { ...; return { hits: n, scrape: bool, blow: bool }; }
}]
```
`use` runs every frame while the tool is in hand. `held`: the button (mouse, or touch Use) is down. `how.press`: clicked
or tapped this frame; `how.alt`: the second action this frame (right mouse button, R / the rake-mode key, the touch
mode button); `how.raise` 0..1 as it comes up; `how.t` seconds in hand; `how.fwd` the camera direction (Vector3),
`how.right`, `how.ahead` (`{ x, z }` unit vectors). Return `hits` (leaves touched: the first use dismisses the opening
card), `scrape` / `blow` (play the rake scrape or blower sound) or null. Do the work with `ctx.leaves.blow/rake/
scoop/...` or `ctx.X`. `vmKit` (`WR.vmKit`, `js/hands.js`): `Builder` (its meshes are lit like the hands), `lin`,
`tube`, `openGlove(side)`, `fist(side)` (closed round a handle; side 1 right, -1 left), `arm(length)`, `hold(fist, side,
at, thumbDirection, elbow, arm, true)` (puts a closed hand on a handle and leads its sleeve to the elbow), `motor`
(the blower's housing), `shell` (cloth), glove colours `GLOVE, DIP, CUFF, SLEEVE`. A tool parented to `scene` stands in the
garden: give its hands and meshes `vmKit.out` as their material. Keys 4/5 are rebindable ("tool4"/"tool5"), registered only in stories that have the tools.

### 15.2 Upgrades (`upgrades`, `hide`)
`upgrades: [{ id, name, text, costs: [lv1, lv2, ...], needs: 'otherId', show: function (state, isOpen) {...},
bought: function (ctx, level) {...} }]` are listed in the shed after the built-in ten (sack, hands, rake, rake push,
wider rake, blower, stronger motor, long nozzle, rich compost, light boots). `state.up[id]` is the level. Without
`bought` a "Name ✓" notice shows. `hide: ['shoes', ...]` removes built-in ones (their effects then stay at level 0
unless `start` gives them). `shedShows(u, state, isOpen)` decides when built-in ones appear.

### 15.3 Prompts (`prompts(ctx)`)
Return a list (it is called five times a second, keep it cheap):
`{ id, x, z, r: 2.5, text, ok: true, act: function (ctx) {...}, hold: 0 }`. The nearest prompt within `r` wins against
bins (when the sack has leaves), gates and nets. It shows as the bottom pill with the Use key (E) on computers and as
the gold action button on touch; Use or the button runs `act(ctx)`. `ok: false` shows the text without a key (a
reason it cannot be used yet). `hold: seconds`: Use must be held (key, or the touch button) while a bar fills; letting
go resets it. `text` is shown as given: translate it with `ctx.T`.

### 15.4 HUD line, hints, notices
- `widget(ctx)`: an HTML string (or null to hide) shown as a chip under the sack, one line, cut with "…" past about
  300 px: keep it to a few words (`'<b>Gulls</b> 3 · nests 2'`). Checked five times a second; translate text with
  `ctx.T`. On touch portrait the area chip moves down to make room.
- `hint(ctx)`: text for the bottom line when no prompt, notice or tutorial line is showing (null: none).
- `ctx.say(text, secs)`: the bottom line for a while. `ctx.toast(html, big, secs)`: a notice at the top.
- The opening card shows `intro` and `introDo` until the first leaf is touched.

### 15.5 Area HUD and shed
The area name and percentage, the shed key and the journal show once the player has earned any acorns in this story
(`earned > 0`), as in the Walled Gardens. The finder button and map show once `reveal` is open.

### 15.6 Spanish
Add your story's Spanish in your file, after the plan:
```
if (window.BackRoomLang) BackRoomLang.add({ 'Your phrase': 'Tu frase', 'Gull {n}': 'Gaviota {n}' });
```
The engine passes these through `T` itself: `name`, `premise`, `intro`, `introDo`, area `name`, `rewardName`,
`rewardText`, `rewardTouch`, gate `text`, tool `name`, `verb`, `altName`, `altText`, `locked`, upgrade `name`, `text`.
Everything you return from functions (prompt `text`, `widget`, `hint`, `say`, `toast`, sign lines you draw) you must
pass through `ctx.T(...)` yourself. Keys with `{n}` parts are copied across. Write Latin American Spanish like `es.js`
("mouse", "tocar").

## 16. Sound (`ctx.Audio`, also `WR.Audio`)

Sound starts on the first tap or key (browser rule). `Audio.onInit(function (A) { ... })` runs once it has started
(at once if it already has): make steady loops there with `A.loop(type, freq, q)` (filtered noise: 'lowpass',
'bandpass', 'highpass'; returns `{ g: gainNode, f: filterNode }`, silent until you set `g.gain.value` or
`g.gain.setTargetAtTime(v, A.ctx().currentTime, 0.3)`; null before sound has started). One-offs any time:
`Audio.tone(type, f0, f1, dur, vol, delay)` (a sliding note: 'sine', 'triangle', 'square', 'sawtooth'),
`Audio.noise(freq, q, dur, vol, delay)` (a puff), and the game's own: `pick, chute, bin, coin, buy, no, click, full,
fanfare, gate, step(wood), jump, grab(v), miss, thud(v), burst(v)`. Ambience: `Audio.amb.wind` and `Audio.amb.birds`
(1 = as in the Walled Gardens, 0 = off, between: quieter); replace `Audio.bird = function () {...}` for your own call
(it is played every 4-13 s while `amb.birds > 0`). `Audio.ctx()`, `Audio.master()` for anything else (connect to
`master()`, which follows the volume setting). Keep volumes low (0.02-0.1).

## 17. Testing

Serve the repository root (`python3 -m http.server 8000`) and open `/e63334287a3deaa3/windrow/?story=<id>`
(`?story=<id>&gardens=1` on localhost or in an automated browser opens every gate for that visit, as captains do).
Check the console. Your file is loaded in the real place, so this is the normal way to test.

Playwright (`require('playwright')`, `chromium.launch()`; Chromium needs `--use-angle=swiftshader
--enable-unsafe-swiftshader` without a GPU). Without a GPU the game runs slowly, so drive it with `WR.test`:
`WR.test.start()` (skip the title), `WR.test.touch()` (touch controls), `WR.test.step(n, dt)` (n simulation steps
without drawing), `WR.test.p` (the player: set `x`, `z`, `yaw`, `pitch`), `WR.test.hold(on)` (mouse button),
`WR.test.grab()`, `WR.test.alt()`, `WR.test.useHold(on)` (hold Use), `WR.test.interact()` (press Use),
`WR.test.prompt()`, `WR.test.info()` (`{ hint, prompt, awake, n, alive, acorns, bag, playing }`), `WR.test.state()`,
`WR.test.give(n)`, `WR.test.buy(id)`, `WR.test.unlock(ai)`, `WR.test.tool(t)`, `WR.test.emptyNet(k)`,
`WR.test.open('journal' | 'settings' | 'stories')`, `WR.test.close()`, `WR.test.save()`, `WR.test.refresh()`,
`WR.test.stories()`, `WR.test.pickStory(id)`, `WR.test.bench(steps)`, and `WR.ctx`. The prompt is looked for five times
a second: step at least 13 steps after moving before reading it.

To try a plan without its file (a sandbox), inject it before the page's scripts and pick it with `?story=`:
```
await context.addInitScript({ path: 'myplan.js' });   // its BackRoomLang.add runs too early to count: serve it instead
// or, to load it exactly where a story file loads (Spanish included):
await page.route('**/windrow/js/story-gull.js', r => r.fulfill({ body: fs.readFileSync('myplan.js', 'utf8'), contentType: 'application/javascript' }));
await page.goto('http://127.0.0.1:8000/e63334287a3deaa3/windrow/?story=myid');
```
Clean `localStorage` between runs (`windrow:v1:<id>`, `windrow:story`). Check at 1366 x 768, at 390 x 844 and
844 x 390 with `hasTouch: true, isMobile: true` (call `WR.test.touch()`), that nothing overlaps your widget or prompt,
and that `WR.sealed` is small (it is printed nowhere; read it in the console).

After any change to the engine, check the Walled Gardens against a copy of the page from before the change, served
side by side: the collision grids (`WR.solid`, `WR.pblock`, `WR.gtype`, `WR.inlet`, `WR.areaOf`), the number of leaves
in each area at each quality, a mid-game `windrow:v1` save loaded and saved again (every area's string the same), and
screenshots of the same views with the same save must all match.

## 18. A complete small example plan

Tested (loads, Spanish, shake, sluice, lamp, save and reload, no console errors). Two plots, a gate, a bin, a chute, a
brook with a current into a net, a footbridge, a pear tree holding 30 leaves, a story tool bought in the shed, three
prompts (one held), a runtime block that is saved, a look change that is saved, a breeze force hook, a sound loop, a
HUD line, a hint, and its Spanish.

```js
/* Leaf Sweep: the story 'example', a small worked example for the story notes (not part of the game).
   Two walled plots: a lawn with a bin, a chute and a pear tree that holds some leaves back until it is shaken, and
   a gravel plot behind a gate with a brook that carries leaves into a net. */
(function () {
  'use strict';
  var WR = window.WR = window.WR || {};
  WR.PLANS = WR.PLANS || {};
  var PEAR = 1;                 // the holder number for leaves still up in the pear tree
  var LAWN = 0, GRAVEL = 1, WATER = 2;
  var dam = null;               // the WR.block handle while the sluice is shut (state.story.shut remembers it)
  var SLUICE = function () { return WR.rectCells(4, 6, -9.75, -9.25); };

  WR.PLANS.example = {
    name: 'The Two Plots',
    premise: 'A lawn and a gravel plot with a brook, and a pear tree that will not let go.',
    intro: 'Two small plots under a pear tree. Clear them both.',
    card: { color: '#6a7d3a' },
    grid: { x0: -12, z0: -12, w: 96, h: 96 },          // 24 x 24 m of 0.25 m cells, from (-12, -12)
    grounds: [
      { id: 'lawn', friction: 7.5, map: '#86a85c' },
      { id: 'gravel', friction: 6.0, map: '#d6c8a4' },
      { id: 'water', friction: 0.6, map: '#5f93a0' }
    ],
    areas: [
      { id: 'lawn', name: 'Pear Lawn', x0: -10, x1: 0, z0: -10, z1: 10, ground: LAWN, leaves: 300, units: 150, cost: 0, need: null, bonus: 40,
        reward: 'sprint', rewardName: 'Running shoes', rewardText: 'Hold Shift to sprint' },
      { id: 'plot', name: 'Brook Plot', x0: 0, x1: 10, z0: -10, z1: 10, ground: GRAVEL, leaves: 300, units: 250, cost: 30, need: [0, 0.5], bonus: 60,
        reward: 'plotDone', rewardName: 'A tidy plot', rewardText: 'Both plots are clear' }
    ],
    gates: [{ area: 1, axis: 'z', x: 0, z: 0 }],           // a gap in the wall at x = 0 (the wall runs along z)
    bins: [{ area: 0, x: -8.6, z: 8.6 }],
    chutes: [{ area: 0, x: -6, z: -8 }, { area: 1, x: 5, z: 8.2, kind: 'net', cap: 40 }],
    trees: [[-6, 3, 0.9]],
    benches: [[-9.4, -2, 1]],
    overlays: [{ ground: WATER, rects: [[4, 6, -9.75, 7]], y: 0.01 }],
    spawn: { x: -5, z: -2, yaw: 0 },
    titleCam: { x: -1.5, y: 4.4, z: 8.8, sx: 1.2, sz: 0.6, at: [-4, 0.8, -2], speed: 0.00005 },   // behind the title card (keep it out of the tree)
    walls: function (W) { W.x(-10, -10.25, 10.25); W.x(10, -10.25, 10.25); W.z(-10, -10, 10); W.z(10, -10, 10); W.z(0, -10, 10, [0]); },
    solids: function (G) {
      G.player(4, 6, -9.75, 7);                  // the brook: leaves float on it, nobody walks in it
      G.current(4, 6, -9.75, 7.4, 0, 1.1);       // its current runs towards +z, into the net
      G.walk(4, 6, -1, 0);                       // a footbridge over it
    },
    look: { sun: { pos: [30, 26, 34], color: '#ffd9a8' }, fog: { color: '#e8dcc0' } },
    // first visit: the rake (with push) in hand, the tutorial lines already seen, 5 acorns
    start: { up: { rake: 1, rakePush: 1 }, tool: 1, seen: { grab: 1, bin: 1, chute: 1, shop: 1 }, acorns: 5 },
    upgrades: [{ id: 'pole', name: 'Shaking pole', text: 'Reach up into a tree and shake it', costs: [25] }],
    tools: [{
      id: 'pole', name: 'Pole', verb: 'Poke', upgrade: 'pole', altName: 'Lift', altText: 'Pole: lift or lower',
      icon: '<path d="M4 20L20 4" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" fill="none"/>',
      model: function (kit) { var b = new kit.Builder(); b.box(0, 0, 0, 0.05, 0.05, 0.9, '#8a6a3a'); var m = b.mesh(); m.position.set(0.22, -0.26, -0.6); m.rotation.x = 0.5; return m; },
      // held: the button is down; how.press: pressed this frame; how.alt: the second action this frame
      use: function (dt, ctx, held, how) {
        var s = ctx.state.story;
        if (how.alt) { s.lift = !s.lift; ctx.refresh(); }
        if (!held) return null;
        var p = ctx.p, hit = ctx.leaves.blow(p.x, 0.3, p.z, -Math.sin(p.yaw), 0, -Math.cos(p.yaw), 2.5, 0.35, s.lift ? 14 : 8, dt);
        return { hits: hit, blow: false, scrape: hit > 0 };
      }
    }],
    // an area seen for the first time: 30 of the lawn's leaves start up in the pear tree (must not use Math.random)
    leafStart: function (ai, X) {
      if (ai !== 0) return; var n = 0;
      for (var k = X.firstOf[0]; k < X.firstOf[0] + X.counts[0] && n < 30; k++) if (X.st[k] === X.SLEEP && X.hold(k, PEAR)) n++;
    },
    draw: function (ctx) {
      var B = ctx.B;
      B.box(4.6, 0.12, -0.5, 2.6, 0.08, 1.1, '#8a6a3a');                                   // the footbridge
      B.box(5, 0.5, -9.4, 2.4, 1.0, 0.25, '#7b7366');                                     // the sluice board
      var water = new THREE.Mesh(new THREE.PlaneGeometry(2, 16.75), new THREE.MeshLambertMaterial({ color: ctx.lin('#3d6f8a'), transparent: true, opacity: 0.55 }));
      water.rotation.x = -Math.PI / 2; water.position.set(5, 0.02, -1.375); ctx.scene.add(water);
    },
    onLoad: function (ctx) {
      // a breeze by the brook pushes loose leaves gently towards the water
      WR.leafHooks.force = function (i, dt, X) { if (X.px[i] > 1 && X.px[i] < 4 && X.py[i] < 0.3) X.vx[i] += 0.8 * dt; };
      ctx.Audio.onInit(function (A) { var l = A.loop('bandpass', 900, 0.7); if (l) l.g.gain.value = 0.025; });   // the brook
      ctx.Audio.amb.birds = 0.6;
      if (ctx.state.story.shut) dam = ctx.block(SLUICE(), { player: false });   // blocks are not saved: put it back
      if (ctx.state.story.dusk) ctx.setLook({ exposure: 0.85, sun: { pos: [-24, 10, 30], color: '#ff9f6a' }, sky: { tint: '#c0a8c8' } });
    },
    prompts: function (ctx) {
      var T = ctx.T, s = ctx.state.story, list = [];
      if (ctx.X.heldCount(PEAR) > 0) list.push({ id: 'shake', x: -6, z: 3, r: 2.4, text: T('Shake the pear tree'), ok: !!ctx.state.up.pole,
        act: function (c) { c.X.heldIn(PEAR).forEach(function (i, n) { c.X.release(i, -6 + Math.cos(n) * 1.5, 3.2, 3 + Math.sin(n) * 1.5, Math.cos(n) * 0.6, 0, Math.sin(n) * 0.6); }); c.Audio.noise(1800, 0.7, 0.4, 0.12); c.changed(); } });
      list.push({ id: 'sluice', x: 3.4, z: -9, r: 2, hold: 1.2, text: s.shut ? T('Open the sluice') : T('Shut the sluice'),
        act: function (c) { if (s.shut) { c.unblock(dam); dam = null; } else dam = c.block(SLUICE(), { player: false }); s.shut = !s.shut; c.changed(); } });
      list.push({ id: 'lamp', x: -9, z: -8.6, r: 1.8, text: s.dusk ? T('Put out the lamp') : T('Light the lamp'),
        act: function (c) { s.dusk = !s.dusk; c.setLook(s.dusk ? { exposure: 0.85, sun: { pos: [-24, 10, 30], color: '#ff9f6a' }, sky: { tint: '#c0a8c8' } } : { exposure: 1, sun: { pos: [30, 26, 34], color: '#ffd9a8' }, sky: { tint: '#ffffff' } }); c.changed(); } });
      return list;
    },
    widget: function (ctx) { var n = ctx.X.heldCount(PEAR); return n ? ctx.T('Pear tree: {n} leaves', { n: n }) : null; },
    hint: function (ctx) { return ctx.X.heldCount(PEAR) && !ctx.state.up.pole ? ctx.T('Some leaves are still up in the pear tree') : null; },
    onClear: function (ai, ctx) { if (ai === 1) ctx.say(ctx.T('The brook runs clear')); }
  };

  // the story's own words in Spanish (lang.js translates what the game passes through T)
  if (window.BackRoomLang) BackRoomLang.add({
    'The Two Plots': 'Las dos parcelas', 'A lawn and a gravel plot with a brook, and a pear tree that will not let go.': 'Un césped y una parcela de grava con un arroyo, y un peral que no quiere soltar sus hojas.',
    'Two small plots under a pear tree. Clear them both.': 'Dos parcelas pequeñas bajo un peral. Límpialas las dos.',
    'Pear Lawn': 'Césped del peral', 'Brook Plot': 'Parcela del arroyo', 'A tidy plot': 'Una parcela ordenada', 'Both plots are clear': 'Las dos parcelas están limpias',
    'Shaking pole': 'Vara para sacudir', 'Reach up into a tree and shake it': 'Llega a lo alto de un árbol y sacúdelo', 'Pole': 'Vara', 'Poke': 'Pinchar', 'Lift': 'Subir', 'Pole: lift or lower': 'Vara: subir o bajar',
    'Shake the pear tree': 'Sacudir el peral', 'Open the sluice': 'Abrir la compuerta', 'Shut the sluice': 'Cerrar la compuerta', 'Light the lamp': 'Encender el farol', 'Put out the lamp': 'Apagar el farol',
    'Pear tree: {n} leaves': 'Peral: {n} hojas', 'Some leaves are still up in the pear tree': 'Todavía quedan hojas arriba del peral', 'The brook runs clear': 'El arroyo corre limpio'
  });
})();
```
