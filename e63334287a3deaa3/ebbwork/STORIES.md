# Flood Crew stories: how to add one

Flood Crew's jobs are grouped into **stories**. The first six jobs in `core.js` are the first story, *After the Storm*
(id `storm`). Every other story lives in one file, `stories/<id>.js`, loaded by `index.html` after `models.js` and
before `game.js` (add a `<script>` line there for a new one). The README's Flood Crew bullet describes the game; this
file is the reference for writing a story. Read `core.js` (the water and every world function), `models.js` (how things
are drawn) and `game.js` (tools, HUD, screens) first: the original six jobs are the best examples of how a job is built.

How stories open: inside a story a job opens when the one before it has a star; a story's first job opens once Marlow
Row (the tutorial) has a star, so any story can be played next. The depot's job board has a tab for each story. Pay
from every story goes into the same purse, and the gear bench appears after the second job of any story.

## The file

```js
/* Flood Crew story: <Name> (id <id>). A header saying what the story is and how its new idea works. */
(function(root){
'use strict';
var EW=root.EW,EWMaps=root.EWMaps,T=EW.T,bump=EWMaps.bump,dist=EWMaps.dist;
// 1. rules and maps: plain JS that runs in node too (a test bot loads this file)
var JOBS=[ {id:'...',...}, ... ];
EWMaps.addStory({id:'<id>',name:'<Name>',place:'<Place>',col:'#3f9fc4',
  blurb:'one line under the tabs',intro:'2-4 sentences for the card shown the first time',outro:'2-3 sentences for when the last job first gets a star'},JOBS);
// 2. browser-only registrations (there is no EWLook or THREE in node, so guard them)
if(root.EWLook){ root.EWLook.kind(...); root.EWLook.debrisKind(...); root.EWLook.toolModel(...) }
root.EWTools=root.EWTools||{}; root.EWTools.mytool={...};      // fine in node: just functions
root.EWEnvs=root.EWEnvs||{}; root.EWEnvs.harbour={...};
root.EWSfx=root.EWSfx||{}; root.EWSfx.gull=function(A,v){...};
if(root.BackRoomLang)root.BackRoomLang.add({'English':'Español',...});
})(typeof window!=='undefined'?window:global);
```

Code that only runs in the browser (a job's `look`, a tool's `use`) uses `root.THREE` or the `api` it is given.

## The story (`EWMaps.addStory(meta, jobs)`)

`id` (kept in nothing but the jobs' ids; never change it), `name`, `place`, `col` (CSS colour for its tab and card),
`blurb`, `intro`, `outro`. All in English; their Spanish goes in the file's `BackRoomLang.add`. The jobs are pushed onto
`EWMaps` after everything already there, so a new story never moves an older job. **Job ids are saved**
(`save.jobs[id]`): pick them once and never rename them. Ids already used: `yard street field under cellar mill depot`,
and those of every story in `stories/`.

## A job: the original fields

`id, name, sub, w, h` (metres; cells are 0.5 m), `seed, pay, par` (seconds), `brief, build(b), needs` (gear ids worth
bringing), `digFloor, sky` (`'day'`, `'cellar'` or a name in `EWEnvs`). Stars: one for finishing, a second inside
1.6 × `par`, a third inside `par` with 1.5% or less left. Pay is `pay × (0.6 + 0.2 × stars)`, halved for a repeat.

## A job: what a story can add (all optional)

- `env`: a name in `EWEnvs` or an env object (it overrides `sky`). Fields left out take the day's: `fog, zen` (sky
  top), `hor` (horizon), `sunC` (sun in the sky and the water's glints), `sunL` (sunlight colour), `sun`
  (intensity), `hemi, hemiSky, hemiGnd, fogN, fogF, torch` (the player's torch; 1.3 is the cellar's), `day` (water
  and ground daylight, 0 to 1), `dome` (0 hides the sky dome, for indoors), `sunDir [x, y, z]`, `air` (background air
  noise, default 0.05). `api.mixEnv(a, b, t)` blends two (a dusk, a dawn): call it from the look's `update`.
- `lend: ['pump', 'sandbags', 'mytool', ...]`: tools the client lends for this job, standard gear or the story's own
  from `EWTools`; `lendInv: {sandbags: 6, boards: 3}` sets counts. Owned upgrades still apply. Lent tools are never
  sold, saved or carried on the van. A player fresh from the tutorial owns only the rake, bucket and wrench, so lend
  everything else the job needs.
- `init(w)`: after `build`, before the water starts: set up the job's own state on `w`.
- `tick(w, dt)`: called at the start of every water step (30 a second) in node and the browser alike: a tide, a thaw,
  a rain schedule, timed events. It must be deterministic: use `w.rand()`, never `Math.random`.
- `incoming(w)`: true while water is still arriving by the story's own means (the job cannot finish). Already built
  in: a leak running, `w.rain > 0`, a drain with `back > 0`, and water flowing in from held cells (`w.holdIn`).
- `done(w)`: one more condition for finishing (a sluice must be shut). Make sure the HUD or journal explains it.
- `hud(w, api)`: one short line for the pill at the top left, a string or `{t: '...', warn: true}`, translated
  inside (`api.T('Tide {h} m and rising', {h: ...})`). Called every frame: keep it cheap and round the numbers.
- `tasks(w, api)`: more journal lines: `[{t: 'Stop the sea coming up the gully', s: 'The flap is jammed open.', done: false}]`.
- `weather(w, api)`: `{rain: 0-1, snow: 0-1, wind: [x, z]}` for the rain and snow drawn round the camera (without it,
  rain is drawn whenever `w.rain > 0`). That is only the look: the water rain adds is `w.rain` (m/s; 1e-5 is 36 mm an
  hour, heavy), set in `tick`. Rain wakes the whole water grid every step, so keep raining maps modest and watch
  `__ew.simMs`. Rain stops at roofs: `w.roofArea(x0, z0, x1, z1)` in `build` or `init`, drawn stopping at `roofY` m.
- `amb(w, pl, api)`: background sound levels, 0 to 1: `{surf, wind, rain, hum}` (`hum` is a city or a machine).
  Change them over time (a swell, gusts) and the place sounds alive.
- `sfx: {name: function(A, v){...}}`: one-shot sounds made in code: `A.nz(dur, type, f0, f1, vol, q)` (filtered
  noise sweep, `'lowpass'`, `'bandpass'` or `'highpass'`), `A.tone(dur, type, f0, f1, vol, delay)`, `A.AC`, `A.out`.
  Play them with `api.sfx('name', vol)`. The game's own: `splash wade step thud rake swish dig squee scoop pour gulp
  unblock valve shut tick scan buy good done burst lever`.
- `guide: [{t: 'line', tt: 'line on touch screens', ok: function(api){...}, give: 'toolid'}]`: a story's first job
  can teach its new idea the way Marlow Row does, one short line at a time, each gone when done. It runs until the job
  has a star, and the job cannot finish while it runs, so make every `ok` reachable in any order.
- `look(L, w, H, B, grp, opt)`: draws the story's own things, once, when the job is built. Still things go into the
  merged batches `B.brick, B.wood, B.roof, B.plain, B.glass` (`box(x0, y0, z0, x1, y1, z1, col, layer, cut)`, `cyl(x,
  y0, z, r, h, col, six, layer)`, `cone`, `rod(ax, ay, az, bx, by, bz, r, col, layer)`, `blob(x, y, z, rx, ry, rz, col,
  rotY, layer)`, `turn(profile, x, y, z, col, layer)` for anything round, `pipe(points, r, col, layer)`, `pitch(...)`),
  so they cost no draw calls; things that move are their own meshes in `grp` (keep them few). `layer` is the close-up
  picture the surface wears, from `H.LAY` (`brick, board, timber, slate, paint, render, grass, stone, soil, road, gravel,
  sand, snow, metal, rubble, bark, cloth, cobble, cloud, tile`; each batch has its own when it is left out) and `cut` how
  far a box's edges are rounded off (0 for none). `B.win.glass(...)` (or a face's `pane`) is a window with a room behind
  it: its last two numbers are how lit it is (1 and over is a cold light) and what kind of room (0 a home, 0.33 a
  launderette, 0.42 to 0.66 a shop, 1 bare; see `pane` in `surfaces.js`). `B.leaf.clump(...)` is a spray of leaves. It
  returns
  `{enter(api), update(dt, time, api)}`: `update` runs every frame while playing (gates, the sea, lamps, a wheel,
  `api.mixEnv`, `api.splash / ring / drop / rip`). `H` holds the helpers (`Batch, UNIT, LAY, K` (`K.hi` is High
  graphics), `shade, rnd, house, fence, hedge, shed, thing, deco, tree, car, signTex, tex, bake, dress, merge, skirt,
  town, tube, linePts`, three's maths and the materials), and `H.parts` the finer ones (`Face` (a wall you can cut holes
  in), `sash, lintel, door, shopFront, bag, pump, generator, grate, wheel`). A geometry of your own needs
  `H.dress(geometry, layer)` before it can use the shared materials. Code that pushes points straight into a `Batch`
  must also push three point numbers per triangle into its `i`. A story's own sky needs `renderOrder` 11 and `.xyww`
  at the end of its vertex shader (see the one in `night.js`).
  `L` has the level's meshes (`L.drains, L.valves, L.leaks, L.deb, L.wm` (the water), `L.mats`).
- `around(B, H, w, o)`: what lies past the edge of the map (by default grass and a ring of houses). `o = {bg (ground
  height at the edge), cx, cz}`. `H.skirt(B, w, bg, col, F)` lays a flat skirt and `H.town(B, w, bg, {skip(angle, x,
  z), cols, n, R, trees, leaves})` houses, leaving gaps for the sea or the fells; `'none'` draws nothing (indoors).
- `typeCol: {8: [r, g, b]}`, `typePat: {9: 0.3}`: recolour a ground type for this job. Types added for stories:
  `T.SAND` 7, `T.SNOW` 8, `T.COBBLE` 9, `T.ICE` 10 (soft or not is set in `b.surf(..., soft)`). To change a cell
  while playing: `w.type[i] = T.PAVE; w.dirty.push(i)`.
- `debrisSpare: 20` (or `{3: 20}` by kind): room to draw debris that arrives while playing (`w.spawnDebris`).

## What a map can build (`core.js`)

- `b.fixture(x, z, {id, kind, y, nx, nz, reach, hold, label, act, can, tool, need, sfxHold, sfxDone, state, data})`:
  something worked by holding Do (E, or the Do button): a flood board slot, a sluice wheel, a flap, a breaker. `hold`
  is in seconds (0 is a tap), `label(w, f)` is the English after "Hold E: " (game.js translates it, so add the
  Spanish), `act(w, f, api)` runs when the hold completes, `can(w, f)` false hides it, `tool: 'id'` means the player
  must be holding that tool and works it by holding Use (click, or the Use button) instead of Do (`need` is the line
  shown otherwise). Either way a fixture goes once per press: after its hold completes, the player lets go before it
  starts again. The story draws its fixtures. `w.fixtureById(id)`.
- `w.setBar(cells, h, block)`: a fixed barrier h high on those cells (boards, a gate, an ice dam, a snow wall);
  `block: true` with h over 0.45 also stops the player. Water standing there moves to the lowest neighbour.
- `w.river(x0, z0, x1, z1, level)` returns the river; `w.setRiver(r, level)` moves its level (a tide). Held cells feed
  anything lower that touches them and swallow water that runs onto them when they are lower.
- `b.drain(x, z, {rate, cap, kind, id, mul})`: `d.mul`, 0 to 1, throttles it (ice: 0); `d.back` (m³/s) above 0 makes
  it fountain (a surcharged sewer). `w.drainById(id)`. `EW.World.CLOGW[k]` is how much one piece of debris kind `k`
  blocks a grate.
- `b.leak(x, z, {..., at, id})`: with `at`, the pipe bursts that many seconds in (the page plays the burst and says
  "<label> has burst!"). `w.leakById(id)`.
- `b.socket(x, z, {live: false, id})`: dead until something sets `s.live = true` (a breaker). Pumps prefer live
  sources and say the socket is dead when only a dead one is in reach.
- `w.roofArea(...)`, `w.rain`, `w.spawnDebris(x, z, k, {sz, vx, vz})`, `w.removeDebris(p)`.

## In the browser (`models.js`, `game.js`)

- `EWLook.kind('name', function(B, b, H, rnd, seed, cx, cz){...})`: draws a block kind used by `b.wall(..., 'name')`.
- `EWLook.debrisKind(k, {geo: function(){return new THREE.BufferGeometry(...)}, cols: [hex...], lift: 0.02, scale: 1,
  shadow: false, layer: EWLook.H.LAY.cloth})`, for k of 3 and up (0 leaves, 1 twigs and 2 litter are taken; each story keeps to its own numbers).
- `EWLook.toolModel('id', function(k){... return group})`: the held model of a lent tool, from the parts the existing
  tools use (`k.pole(headFn, len)`, `k.carry(buildFn, x, y, z)`, `k.box, rod, ball, grip`, `k.L(color)` and the
  materials). See `hands.js`.
- `window.EWTools.id = {name, desc, icon: '<path .../>' (inside a 24 × 24 SVG), tip, ttip, alt: 0 or 1, reach, auto,
  use(api, alt), ghost(api), anim(model, s, api, t)}`: a lent tool. `use` runs on a click or Use (`alt` on a right
  click or Alt; `alt: 1` shows the Alt button on touch); call `api.cool(sec)` and `api.swing(0.42, 1)` for a stroke,
  `api.updateAim(r)` and `api.aim` for where the player points. `auto: true` repeats while held. `ghost(api)` returns
  `{cells: [i...], ok}` for the green or red outline. Counts live in `api.inv.id`, started by `lendInv`.
- `window.EWEnvs.name = {...}`, `window.EWSfx.name = function(A, v){...}`.

## The api (`API` in `game.js`, `__ew.api` in the console)

`world, def, lv, pl {x, y, z, yaw, pitch, ...}, inv, bar, aim, inp, WX {rain, snow, wx, wz}, U` (shader uniforms),
`scene, camera, renderer, THREE, T(s, vars), toast(text, secs), sfx(name, vol), ring(x, y, z, size, dur), splash(x, y,
z, n, power, dirt), drop(...), rip(x, z, r, a), hitFx(x, z, power, dirt), updateAim(reach), tool(), held, touch,
quality(), setEnv(name or obj), mixEnv(a, b, t), envs, note(text)` (the journal), `give(toolId, count), placed()`
(redraw what the player put down), `shadows()` (redraw the still shadows after moving something big), `swing(t, kind),
cool(t), kick(v), scanning, seen(key), see(key), starred(jobId)`.

## Rules

- A story only edits its own file. The shared files (`core.js`, `models.js`, `game.js`) change only for something
  every story can use, and then the six original jobs must stay exactly as they were (check them as below).
- Never `Math.random` in `build`, `init` or `tick`: use `w.rand()`, so node and the browser agree. Randomness that is
  only for looks (in `look` or `update`) is fine.
- A job must always be recoverable: no tool lost for good, no water that can no longer be reached.
- Spanish for every line a player sees (brief, notes, fixture labels, guide lines, toasts, HUD line, tasks, the story's
  meta). Painted signs in the world stay in English, as in the first story.
- Our own words and made-up places; no real brands.
- Phones: everything works with the touch controls, upright and sideways, with nothing overlapping the HUD line.
- Cost: still props go into the batches; watch `__ew.simMs` and `__ew.renderer.info.render.calls` against the first
  story's jobs (Marlow Row runs about 1 to 3 ms of water a frame on a desktop).

## Checking a story

1. **Finish every job in node first.** A bot loads the files and calls the same world functions the page calls:
   ```js
   var m = require('./core.js'); global.EW = m.EW; global.EWMaps = m.EWMaps; require('./stories/<id>.js');
   var def = EWMaps.filter(function (j) { return j.id === '<job>'; })[0], w = new EW.World(def, {hoseLen: 9, cableLen: 8});
   // walk (time passes at about 3.7 m/s between actions), then act: w.rake(x, z, dx, dz), w.fixLeak(l), w.setValve(v, true),
   // w.dig(x, z), w.placeBarrier(x, z, rot), w.placePump(x, z) + w.setHose(p, hx, hz), w.placeGen(x, z), w.scoop / w.pour,
   // w.takeDebris(x, z, r, n), a fixture's f.act(w, f, api) after its hold, and w.step(1 / 30) in between, until w.isDone().
   ```
   Time it, and set `par` to about 1.3 times the bot's time. Try the obvious wrong orders too.
2. **Check the first story is untouched** after any change to a shared file: run the six original jobs and the depot
   through the same fixed actions before and after the change and compare the water depths (a hash of every cell's
   depth and height, and the debris positions); they must match exactly.
3. **Play it in the browser:** serve the repository (`python3 -m http.server`) and open
   `/e63334287a3deaa3/ebbwork/index.html?floodcap=1` (on localhost this stands in for a captain: every job open, every
   tool), then `__ew.start('<job>')`. `__ew.ff(seconds)` runs the water ahead, `__ew.act(true)` holds Do, `__ew.use()`
   uses the tool in hand, `__ew.select(k)` picks a tool, `__ew.world` and `__ew.def` are the live job. Look at it at
   1366 × 768 and on a phone, upright (390 × 844) and sideways (844 × 390), with touch.
