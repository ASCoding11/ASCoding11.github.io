# Slickwater: design and code contract

Slickwater is an original open-world driving and getaway game set in an invented port city of the same name. It is
in the genre of open-city crime games, and it must stay its own thing: its own name, city, map, characters, vehicles,
police force (the Harbor Patrol), HUD design and words. Nothing from any existing game is copied: no names, no map
shapes, no star meter, no fonts, no sounds. Vehicles carry no real maker names or badges. The tone is light: chases,
deliveries and getaways. Nobody dies on screen: people who are hit tumble, get up and run; the player is "knocked
out" or "caught", never killed. No gore, no real-world symbols.

This file is the contract between the game's files. `js/core.js`, `js/city.js`, `js/render.js`, `js/input.js` and
`js/main.js` are the skeleton: read them before writing anything, they are short and their comments are the API.

## Stack and rules

- three.js r187 with the site's r128 compatibility layer (`/lib/three/README.md`), one global `THREE`, plain
  `<script>` files, no modules, no build step, no other library. Write three.js the r128 way: `SW.lin(hex)` for
  every colour (colours are authored in sRGB in `SW.PAL` and used in linear light), `outputEncoding`, no
  `colorSpace`, no `three/addons`.
- Everything is made in code. No model, texture or sound files.
- One namespace, `window.SW`. Each file is one IIFE that adds its part (`SW.vehicles`, `SW.traffic`, ...) and
  registers a system with `SW.system({ name, order, init, reset, step, frame })`.
- Every feel number lives in `SW.TUNING` with its unit in a comment. A file adds its own block
  (`SW.TUNING.vehicle = {...}`) at load; the shared blocks are in `core.js`.
- Colours come only from `SW.PAL`. Add a key there if one is missing (say so in your report), never a bare hex.
- No allocation in `step` or `frame`: reuse vectors and arrays, pool anything that comes and goes.
- Never change the number of lights at run time. Shadows come from the one sun (`SW.R.sun`).
- Few materials: `SW.R.mat('palKey')` gives a shared material; `SW.R.vc` is the shared vertex-coloured material for
  merged geometry. Both are smooth-shaded: a shape brings its own normals, so a hard edge needs its own corners. Repeated things use `THREE.InstancedMesh`.
- Each system must work with any other system missing (`?only=stream,player`): check `SW.vehicles && ...` before
  using another system, and talk through events where you can.
- Gameplay never reads rendered meshes. Collision, sight and navigation come from `SW.city`.

## Coordinates

Metres, Y up, flat ground at y = 0. The world is the square (0, 0) to (`SW.city.W`, `SW.city.W`), 976 m a side.
Heading `yaw`: 0 faces +Z and the forward vector is `(sin yaw, 0, cos yaw)`; an `Object3D` with `rotation.y = yaw`
has local +Z forward. The right-hand side of a heading is `(-cos yaw, 0, sin yaw)`. Build models facing +Z.

## Frame budget (60 fps on a school laptop, 16.6 ms a frame; aim for 12 ms)

| System | Budget a frame | Hard caps |
|---|---|---|
| Rendering | 7 ms, at most 200 draw calls and 300k triangles a frame, shadows included (High); 115k on Low | fog hides the load edge |
| City streaming | 1.5 ms of building work a frame | load 2 chunks out, keep 3 |
| Vehicles | 1 ms | 18 live cars (10 on Low), 7 with full physics |
| Traffic and people | 1.5 ms | 28 people (14 on Low) |
| Heat and patrol | 0.5 ms | 4 patrol cars |
| HUD | 0.5 ms; DOM writes only when a value changes; minimap redrawn at most 10 times a second | |

These are targets to be replaced by measurements once the game runs on real hardware.

## Shared state and who owns it

| State | Owner | Shape |
|---|---|---|
| `SW.state`, `SW.time`, `SW.game` | main.js | `'boot' 'title' 'play' 'pause' 'caught' 'down'`; `SW.game.start() pause() resume() quit() end(why) respawn()` |
| `SW.city` | city.js | data and queries: see that file |
| `SW.R` | render.js | `renderer, scene, camera, sun, mat(), vc, follow(x, z), draw()` |
| `SW.input` | input.js | `axis() held() pressed() look() set() addLook()` |
| `SW.player` | player.js | `{ pos: Vector3, yaw, vel: Vector3, mode: 'foot' or 'car', vehicle: veh or null, health, cash, camYaw, camPitch }` |
| `SW.vehicles` | vehicle.js | `{ TYPES, list, spawn(), remove(), enter(), exit(), nearest() }` |
| `SW.traffic` | traffic.js | `{ count, density }` |
| `SW.peds` | peds.js | `{ list, nearby(x, z, r, out), witnesses(x, z, r, out) }` |
| `SW.heat` | heat.js | `{ level, state, zone: {x, z, r}, seen, units, suppress(on), add(n, x, z, phonedIn), clear() }` |
| `SW.missions`, `SW.mission` | mission.js | `SW.missions.register(def)`, `SW.mission.{ active, objective: {text, x, z, r} or null, start(id), fail(why), list }` |
| `SW.hud` | hud.js | `{ toast(text, secs), prompt(text or null), banner(title, sub) }` |
| `SW.audio` | audio.js | `{ play(name, opts), out }`; `out` is where the music comes in |
| `SW.music` | music.js | `{ now, mix, next(), wants() }`; reads the game, and nothing in the game reads it |

### The camera

`SW.R.camera` is moved in `frame()` by player.js when `SW.player.mode === 'foot'` and by vehicle.js when it is
`'car'`. `SW.player.camYaw` and `camPitch` are shared so the view does not jump at the handover. Whoever owns the
camera also calls `SW.R.follow(x, z)` for the sun's shadow. Camera moves use `SW.damp`, never linear steps.

### Vehicles (vehicle.js)

A vehicle is `{ id, type, spec, pos: Vector3, yaw, vel: Vector3, speed, ctrl: { throttle, steer, brake, handbrake },
driver, sim, mesh, radius, length, width, health, siren, parked, owner }`.

- `speed` is the signed forward speed in m/s. `ctrl.throttle` -1..1 (negative reverses), `steer` -1..1 (positive
  turns right), `brake` 0..1, `handbrake` boolean.
- `driver`: `'player'`, `'ai'` (traffic), `'patrol'` (police) or `null` (empty).
- `sim`: `'full'` (vehicle.js integrates it from `ctrl`), `'rail'` (its owner sets `pos`, `yaw` and `speed` every
  step and vehicle.js only draws it and treats it as a moving obstacle) or `'parked'` (still, an obstacle).
- `SW.vehicles.spawn(typeId, x, z, yaw, { driver, sim, colour, owner })` returns the vehicle; `remove(veh)` frees
  it (pooled meshes). `TYPES` is the handling table; ids used elsewhere: `hatch, sedan, coupe, pickup, van, cruiser`.
- `SW.vehicles.enter(veh)` puts the player in (emits `player:enter`), `exit()` puts them out beside the door
  (`player:exit`). player.js decides when (the `use` action near a door); vehicle.js does the handover.
- vehicle.js owns all vehicle collision: against the city (`SW.city.resolveCircle` on circles along the car),
  against other vehicles, and against people (it emits, it does not move people).

### Events (`SW.on`, `SW.emit`)

| Event | Arguments | Emitted by |
|---|---|---|
| `state` | new, old | main.js |
| `game:start`, `respawn` | (why) | main.js |
| `player:enter`, `player:exit` | veh | vehicle.js |
| `veh:crash` | veh, other vehicle or null for a wall, closing speed m/s | vehicle.js |
| `veh:hitped` | veh, ped, speed m/s | vehicle.js |
| `crime` | `{ type, x, z, severity }`; types `carjack` (1), `hitcar` (1), `hitped` (2), `hitpatrol` (2), `reckless` (1) | whoever sees it happen: vehicle.js for crashes by the player, player.js for taking a car with a driver |
| `ped:report` | ped, crime | peds.js, when a witness finishes calling it in |
| `heat:change` | level, old | heat.js |
| `heat:lost`, `heat:spotted` | | heat.js |
| `mission:start`, `mission:objective`, `mission:done`, `mission:fail` | mission, (detail) | mission.js |
| `cash` | amount, total | mission.js |

### Crime, witnesses and heat

A crime does not raise heat by itself. Somebody has to see it and call it in: a person within
`TUNING.peds.witnessR` with a clear line (`SW.city.sees`), who then takes `reportTime` seconds (the player can get
away or scare them off first), or a patrol unit that sees it, which counts at once. heat.js listens for `crime`,
asks `SW.peds.witnesses(...)`, and raises `SW.heat.level` on `ped:report` or a patrol sighting. If peds.js is
missing, every crime counts as seen.

Heat has levels 0 to 5; this milestone builds 1 and 2 (`TUNING.heat.built`). The search zone is a circle fixed where
the player was last seen, radius `TUNING.heat.zoneR[level]`; it re-centres whenever a unit sees the player. Heat
clears after the player has been outside the zone and unseen for `TUNING.heat.lose` seconds. When nobody has seen them
for `coldT` seconds the zone closes in by `coldV` m/s to `coldR` m round the last place, so a chase nobody can follow
ends. Level 1: patrol cars follow and box in. Level 2: they ram. A unit that holds the player near standstill for
`bustTime` ends it: `SW.game.end('caught')`.

**A chase leaves a way out** (December 2026). Units stop `gapCar` m from a stopped car, back off when nearer, and ram
only a car doing more than `ramV`; one that has rammed drops back `ramBack` m for `ramRest` seconds. The bar at the
bottom says "Hemmed in! Go" (on foot "Cornered! Run") while it fills. Rocking to and fro does not empty it: a car
that is moving but getting nowhere fills it at `turnShare` of the speed, which is time for a three-point turn. Until
Borrowed Time has been done once, that job sets `SW.heat.easy`: level 1 at most, one car, `easyBust` seconds to be caught.
A pursuit that goes on eases off after `tireT` seconds (top speed and sight), so it ends one way or the other. On foot
it takes `bustFoot` seconds to be caught.
Traffic gives way to a siren (`sirenR` and the rest in `TUNING.trafficAI`): cars ahead of it move to the kerb in either
direction, one waiting at the lights does not set out across it, and one bumped or blocked beside a chased player
drives off. No car is taken away for it. `tests/esc.js` measures how often a scripted player gets away.

Patrol cars spawn out of view, on a road, and never in the camera's sight.
`SW.heat.suppress(true)` stops crimes counting (missions use it for scripted moments).

The heat meter is Slickwater's own: a row of signal-flag chevrons, one for each level that is built, that fill and flash, labelled HEAT. Not stars.

### Missions

`SW.missions.register({ id, title, giver, brief, start: placeName, reward, setup(ctx), step(dt, ctx), cleanup(ctx) })`.
A mission is started from its marker in the world (walk or drive into it). `ctx` gives helpers:
`ctx.objective(text, x, z, r)`, `ctx.done()`, `ctx.fail(why)`, `ctx.spawnCar(type, x, z, yaw, opts)` (removed at
cleanup), `ctx.say(who, line)`, `ctx.timer(secs)`. Crimes that are part of the mission's script do not raise heat;
anything else the player does still can. A mission has more than one way through where it can.


## Second milestone: enough game to open

Everything below is built from the systems above. No weapons, nobody hurt, heat stays at levels 1 and 2.

### The save (still `v: 1`)

New optional fields, each checked on load in core.js, so an older save simply lacks them:

| Field | Shape | Owner |
|---|---|---|
| `hints` | `{ id: 1 }`, and `finds` (finds.js) | hints.js |
| `orders` | `{ n, best }`: orders delivered, most earned by one | orders.js |
| `garage` | `{ owned: { slot: [n] }, worn: { slot: n } }` | garage.js |
| `settings.farCam` | boolean | player.js |
| `gold` | `{ id: 1 }`: jobs whose prize for a first gold time has been paid | mission.js |
| `left` | `{ id, hot }`: the job going on now; gone once it ends, however it ends | mission.js |

### Filled lots (the end of city.js)
The generator makes a plot a little square (a tree and two benches) two times in five, so some lots came out nearly bare. `FILL` lists six
of them in Gull Heights; a second pass puts houses and shops on their leftover plots, on the street corners first. A plot over
30 m wide gets a row of small buildings, not one big box, and the plot furthest from the corners stays open, with two more trees
and a bench. It has random numbers of its own, so no other lot, tree or parking bay moved. The alleys, the parking and one way
through by car stay. Fourteen more bare lots were tried and left as they are: seen by a driver on the busiest street beside them, parking or
an older building hides whatever is added. Empty on purpose: the parks, Midtown's plazas, the docks' yards and quay, and the
lots sites.js builds on. `tests/fill-check.js` holds all of it.

### Named places are real places (sites.js, drawn by stream.js)

`js/sites.js` runs right after city.js and rebuilds five lots or parts of lots by hand: it clears a rectangle
(buildings, props, parking) and puts in its own boxes and props. `SW.sites[name]` holds the points jobs use. Rules:
collision, sight and the minimap still come only from the chunk data; paving is `{ type: 'pave' }` rectangles; a sign's
colour must not be `sea` or `seaDeep`, which carry the shiny water surface; a new building kind needs a drawing function in
stream.js; signs are props `{ type: 'sign', text, x, z, yaw, y, h, col, bg }` in block letters made of quads. A box with
`thin: true` (walls, hedges, crates) is left out of the far backdrop. `SW.city.addBox(box)` and `removeBox(box)` open
and shut a gate at run time.

| Site | Lot | What is there |
|---|---|---|
| Pier 4 | (4, 1), front | the ferry hut, the player's own car's bay |
| Odell's Garage | (1, 6), front | the garage, a forecourt with the garage bay and the order bay |
| The Brine Diner | (5, 3), front | the diner |
| Gull Lookout | (7, 8), whole | a villa round a court, a walled garden with hedges, a front gate and a gap at the back |
| Harbor Patrol Depot | (8, 5), whole | the depot, a fenced impound yard with containers, a locked side gate, the evidence cage |

### The figures (people.js)

`SW.people` draws the player and the people in jobs with the shared `../modelkit.js`: one skinned mesh and one draw call
each, in the city's `SW.R.vc`. About 6,500 to 7,400 triangles (9,600 at most in an outfit and
a hat), 3,000 for guards and patrols and for everyone on Low (5,400 at most dressed). `model(spec)` makes a shape (clothes, colours, build, `draw(S)` for markings and solid
pieces, `hat`), `rig(model)` gives it joints, `walk` and `still` fill in a pose, `show` puts it on and `stride` puts it on
with the feet on the real ground; the top of the file explains each. Only looks live here: where a figure stands and when it steps are player.js's and actors.js's. The people on
the street are drawn by crowd.js (below). A driver is never drawn.

**Feet.** `stride` takes the body, arms and head from modelkit's cycle but works the legs out from where the feet are. A
foot that is down keeps its place in the world while the body passes over it, rolls up on to the toe, then swings to where
the next step lands, so it does not slide when speed, stride length or direction changes. Its timing is the phase and stride
length player.js and actors.js already had (0 is the left foot down, pi the right, when `step` is emitted), and nothing
reads the feet back. Standing still, a foot left out of place takes one small step to it. Feet stand on the ground as it is
drawn: 4 cm up on pavements and lots, 15 cm on the kerb's lip. The numbers are in `SW.people.gait`; `tests/player-check.js`
fails if a foot that is down travels 5 cm or more in a step (it measures the drawn sole, with `tests/feet.js`).

### People who are part of a job (actors.js)

`SW.actors.add({ x, z, yaw, look })` makes a standing person (one mesh, a collision circle, turns to face the
player within 7 m). `thing(kind, x, y, z)` is something to carry off; `setGate(shut)` is the depot's side gate. `look` names a set of palette keys (`odell`, `nell`, `guard`, `patrol`, `dov`, `fenn`).
`SW.actors.remove(a)`. Odell waits at Pier 4 until Borrowed Time is done, then at his garage; Nell is at the diner.

**Guards.** `SW.actors.guard({ path: [[x, z, wait]], look, zone })` walks a loop and sees with a cone drawn on the
ground (`TUNING.guard`: range, half angle). The cone is cut by walls, exactly like the test it stands for: inside the
range and angle with `SW.city.sees` clear. While a guard sees the player on foot in `zone`, their notice fills, faster
when close; running within `hearR` turns them round. Below full it drains, and they walk on. At full the guard
calls out and `actors:alarm (guard)` is emitted, once. `SW.actors.notice` is the highest notice, 0..1.
Guards never touch or chase the player: being noticed is the failure, and the Harbor Patrol does the rest.

### The runner, extended (mission.js)

- `requires` may be an array: all of them.
- `ctx.gauge(label, v, bad)`: one bar under the objective (`SW.mission.gauge`); `ctx.gauge(null)` hides it.
- `ctx.hold(label, x, z, r, secs)`: true once the player has stood still, on foot, in the circle for that long; shows
  itself as the gauge. Used for locks and for lifting things, so no extra key or touch button.
- `ctx.actor(opts)`, `ctx.guard(opts)`, `ctx.thing(kind, x, y, z)`, `ctx.gate(shut)`: removed or put back at cleanup.
  `ctx.own(fn)` runs `fn` at the end, however the run ends.
- `ctx.patrol(n)`: "somebody called it in" (`SW.heat.add`) where the player is. `ctx.patrol(n, x, z)` is phoned in: the
  Patrol is told a car and a place, not where the player is now. Units come to that place and comb the streets round
  it, get no later tips, and know the player only from half their usual distance until one of them has seen them.
- `SW.mission.replay(id)`: a job again from the Jobs list (title and pause menus): a finished one, one that went wrong,
  or the one going on. Ends whatever is active, clears the heat, puts the player at the start (`SW.player.place`) with
  their own car beside them and starts it. A finished job pays half (plus any bonus), or `again: n` dollars where its def
  says so (`SW.mission.againPay`): *The Golden Gull* 200 and *Evidence* 175, plus the whole "unseen" bonus, so a clean one
  again is $400 or $425 and being seen costs half of it or more. At half pay they earned $8,000 to $9,000 an hour, far above
  everything else; now it is about $6,000, still the best there is. hud.js reads the same numbers for the Jobs list and
  the result card.
- **A job cut short.** Caught or knocked out in the middle of one, the card offers "Try again" (`SW.mission.lost`,
  `SW.mission.retry({ id, hot })`): the same job from its start at once, hot if it was hot, car orders and first tries too;
  the fine is paid as before. A page closed in the middle leaves `save.left`; the title says which job and offers it
  again, once: pressing Play, or starting any job, replaces it. There are no checkpoints.
- `no`: a job's place in the list. `SW.missions.list` is sorted by it, whatever file it is in.
- `SW.traffic.scripted(type, colour, nodes, opts)` is an ordinary traffic car with a list of crossroads to drive through
  (Fenn); `unscript(rec)` lets it go. `SW.hud.openSub(name)` pauses on one screen that closes back into the game.
- `repeat: true`: never "done"; its marker stays. Only car orders use it.
- Two available jobs that start at the same place: only the first shows its ring.

### The jobs

| # | id | Needs | From, where | What you do | Pay |
|---|---|---|---|---|---|
| 1 | `borrowed-time` | | Odell, Pier 4 | fetch a car, lose the Patrol | 400 |
| 2 | `lunch-rush` | 1 | Nell, diner | three drops, a clock each; a cold one pays half | 250 + 150 |
| 3 | `wedding-cake` | 2 | Nell, diner | a van with a cake in it: knocks, hard corners and hard braking cost cake; twice the van is phoned in to the Patrol | 450 + up to 200 |
| 4 | `slow-tail` | 2 | Odell, garage | follow Fenn's car across town, near enough to see and far enough not to be seen | 400 |
| 5 | `golden-gull` | 4 | Odell, Gull Lookout | **burglary**: past two guards, lift the gull, out unseen, to the pier | 700 + 200 |
| 6 | `shopping-list` | 4 | Odell, garage | three marked cars back to the garage on one clock | 600 + condition |
| 7 | `keep-it-running` | 3 | Nell, diner | take Nell's Skimmer, wait for Dov, get out of the Patrol's sight, swap cars, drop him | 650 + 150 |
| 8 | `evidence` | 5, 7 | Odell, the depot | **burglary**: pick the gate, three patrol guards, take the ledger, get out, get it to Nell | 1000 + 250 |

Clocks (`TUNING.jobs`, `TUNING.missions`): in Lunch Rush every lunch has a clock of its own, the road at 7.5 m/s plus 70 s
(`legSpare`), and nothing carries over. Late never fails the job: that lunch is cold and pays half its third
(`coldPay`), and the bonus needs all three hot and no crashes. Only being caught, knocked out or giving up ends it. Set
so that `tests/esc.js lunch`, which waits in every queue, gets all three hot in about 6 goes of 20. Shopping List allows 7.2 m/s over the road there and back, plus 90 s.

Heat level 1 was made for a coupe and is now met in anything from a Pip to a van, so its row in heat.js `LEVELS` slows
the units (`vmax`), shortens their sight (`see`) and makes them corner wider (`corner`). Level 2 has three cars; with four, a driver turning at random got away in 1 chase in 10.

Noticed *before* the thing is taken: the job fails and can be tried again at once. Noticed *after*: the Patrol is
called (heat 1) and the "unseen" bonus is gone, but the job goes on.

**Hot runs.** A finished job marked `hot: true` can be played again *hot* from the Jobs list (`SW.mission.replay(id, true)`,
`SW.mission.hot`, `canHot(def)`, `best(def, hot)`): heat 2 (`TUNING.mission.hotLevel`) from the first second, without the
first-chase rules, for the full pay and bonus. It starts as a call, not a sighting: the Patrol is told where the player stands, the
caller watches them for `hotTip` seconds more, and then the units comb the streets round there. The scripted driver finished 7
Shopping Lists and 7 Keep It Runnings in 40 when it was a sighting (10 s of tips, and the car known); with no watching at all it
finished 24 and 18, as many Shopping Lists as an ordinary run. As it is: 15 and 15 in 40. Shaking the Patrol off early is fair play and the run stays hot; being caught
fails it. Its best time is `SW.save.missions[id].hot` (seconds, there only once a hot run is finished; anything but a number
above 0 is read as none); `best` stays the ordinary one. Hot: 1, 6 and 7. Not hot, tried with `hot: true` and a scripted
driver: *Lunch Rush* (its clocks run on through the chase, unlike Shopping List's, and it is done in the slow free Pip: 1 go in 40, two
of its three lunches cold), *Wedding Cake* (heat 2 rams, and the cake is ruined in under a minute), *Slow Tail* (nobody can hang back behind
Fenn and run from the Patrol at once), *The Golden Gull* and *Evidence* (hiding from a guard means standing still on foot,
which is how the Patrol catches people). A new job says which it is in this list.

**Medals.** `medals: [gold, silver, bronze]` in a job's def, seconds from start to done on an ordinary run, first or replayed. Hot runs
keep their own best time and earn none; car orders have none. The medal is read from the best time (`SW.mission.medal`, `held`, `next`), so
old saves have theirs at once and only `save.gold[id]` is new.

| Job | Gold | Silver | Bronze | Prize |
|---|---|---|---|---|
| Borrowed Time | 1:55 | 2:20 | 4:20 | 100 |
| Lunch Rush | 3:25 | 4:15 | 7:00 | 65 |
| Wedding Cake | 2:25 | 3:00 | 4:30 | 115 |
| The Golden Gull | 3:35 | 3:55 | 4:30 | 175 |
| Shopping List | 4:05 | 4:40 | 5:35 | 150 |
| Keep It Running | 2:20 | 2:50 | 4:00 | 165 |
| Evidence | 3:25 | 3:45 | 4:35 | 250 |

They come from 40 scripted goes a job: gold is about the best 1 in 5 of the finishes, silver about half, bronze about 9 in 10. The driver that
managed *Wedding Cake* saw every car at once, so its times (gold would be 1:54) have about a quarter added. *Slow Tail* has none (`noMedal`):
Fenn's car and the traffic set its time, and hurrying loses the job.
The first gold on a job pays a quarter of its first pay (`TUNING.mission.goldPay`, to the nearest $5), $1,020 for all seven, about a tenth of
the garage. The flag, the best time and the cash are saved in one write, so a reload or a second tab cannot pay twice; golds from before medals
are paid together at the first quiet moment, and with a damaged `gold` field they count as paid.
A medal asks for time alone, and care is paid separately and every time: a clean Lunch Rush adds $150, a neat cake up to $200, an unseen burglary
$200 or $250, more than most of the prizes, which come once. Every gold burglary in the goes was also unseen, because being seen means
shaking off the Patrol. In *Lunch Rush* and *Wedding Cake* the two do pull apart: a gold run and a clean one are two goals, for two goes.

**Car orders** (`car-order`, repeatable, needs 1): Odell names a type; any car of that type will do, taken any way.
Pay is `min(600, 300 + 40 x orders done)` times the car's condition (half at worst), plus a quarter if it is quick.
The marked car stays marked until it is out of reach; parked ones are preferred.

### The garage (garage.js)

Stop in the teal bay on Odell's forecourt (after Borrowed Time). It mends the player's own car and opens the garage.
**An item is worn by slot and number.** Slots: `paint`, `wheels`, `horn`, `car`. Cash items are numbers 1 to 99,
listed in garage.js; nothing here takes emeralds or real money. Numbers 101 and up are the Locker's looks (`locker.js`, on
`../lockerkit.js`), added and granted through the same calls, with a hidden `livery` slot. They are saved and worn here but
listed only in the Locker; the paint or horn picked last, there or here, is the one on the car. `locker.js` is not part of the
simulation: nothing but `SW.Locker.dress`, `instead`, `isOpen` and `won` may be called from the game, each guarded, and no
rule may read what is worn. Its key is `slickwater:locker`.

`SW.garage.{ slots, addSlot({ id, name, apply(veh, item) }), add(slot, { n, name, cost, ... }), items(slot), item(slot, n),
owned(slot, n), grant(slot, n), drop(slot, n), buy(slot, n), wear(slot, n), worn(slot), apply(veh), bring(x, z, yaw), own }`.
Event `garage:worn (slot, n, item)`. Slot 0 worn = as it left the factory. `own` is the player's own car in the world or null; it is never cleared away as
traffic, and it is back in its bay at the pier or the garage after a new start, being caught or being knocked out.
What is worn shows on the player's own car only. Prices: paint 150 to 600, wheels 150 to 500, horns 100 to 400, cars 900 to
3000. The Pip is a present after Borrowed Time.

### Music (music.js)

Played by code, no files, every tune written for this game. Five tunes, all in the notes of C major and A minor like audio.js's cues:

| Tune | When | Pace |
|---|---|---|
| Radio Brine (`brine`) | radio: sunny surf with a whistled tune; the default | 108 |
| The Bilge (`bilge`) | radio: dockside funk, brass | 98 |
| Night Ferry (`ferry`) | radio: slow synths | 92 |
| `job` | a job is on: marimba, finger snaps, a walking bass | 116 |
| `chase` | HEAT above 0: searching or in pursuit, at heat 1 or 2, is four strengths of one tune (`MIX`) | 152 |

- The station plays on the title screen, in the garage, on foot (no drums, softer) and driving. "Off" leaves only jobs and
  chases with music. R changes it; on a phone it is in Settings, because the HUD has no room for another button at 667 x 375.
  Changed during a job, the station takes that job's music over until the job ends.
- A chase takes over on the next beat and gives way on a beat, with a short rest for the "you lost them" cue; other changes
  wait for the bar. It calms down only after `easeT` out of their sight and plays at least `chaseMin`, so a patrol car losing and
  finding you does not make it flap. Each tune goes on from its next section when it comes back, not from the top.
- Job done, caught and knocked out: the band stops for audio.js's stinger and signs off after it (`END`).
- It goes softer under cues, while someone's words are up and behind the map. Paused it is silent and keeps its place, except in
  the garage and Settings. It comes in at `SW.audio.out`: under Volume and the compressor, past the gate that shuts the game's sounds
  in a pause.
- `section(id, i)` turns a tune into notes, eight bars at a time and always the same for the same `i`. To change a tune, edit
  `SONGS` and run `tests/music-check.js notes`, which reads ten minutes of it: keys, chords, what rubs, how much comes back.
- Oscillators are what it costs: waves in step are added into one wave form, and Low drops the room, the vibrato and the
  second of each detuned pair. It makes nodes as it books notes (they end by themselves), the one exception to "no
  allocation in `frame`". With Music or Volume at 0 it returns before doing anything.
- Settings: `music` (0 to 1, default 0.7) and `radio` (`brine`, `bilge`, `ferry`, `off`). Anything else is read as the default.
- Loudness (Volume 80%, Music 70%): stations -29 to -31 LUFS, a job -30, a chase -28, against about -24 for cruising,
  -22.6 at full throttle and -17 with a siren close by. Measured, not heard.

### Words

Every word goes through `SW.T`. `js/es.js` is the Spanish, loaded with the Back Room's lang.js in the `<head>`; missions
are registered in English and turned into Spanish when shown. The language is chosen in Settings (the Back Room's shared
setting) and applies on reload. `tests/es-check.js` fails when a string has no Spanish.

## Test hooks

`?test` exposes `window.__sw` (main.js): `step(n)` advances n fixed steps and draws, `start()`, `tp(x, z, yaw)`,
`press(action, value)`, `snapshot()`. `?test&manual` stops the game running by itself so a script steps it.
`?autostart` skips the title. `?low` forces Low quality. `?only=a,b` loads only those systems. The preview gate
needs `localStorage 'slickwater:preview' = '1'`. Headless Chromium draws about a frame a second with the software
renderer, so tests advance with `__sw.step(n)` and never measure speed.

Serve the repo root (`python3 -m http.server <port>`) and use Playwright from `/opt/node-tools/node_modules/playwright`
with `chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })`.
`tests/` holds the checks; `/tmp/boot.js` in the build session is the smallest example.

## Additions made while the first milestone was built

These came out of building the systems and are part of the contract now.

- **Ground heights.** Gameplay is flat at y = 0. stream.js draws sidewalks and lots 4 cm up with a 15 cm lip along
  the carriageway; nothing in gameplay steps up a curb. Building parts above 2.5 m (awnings, eaves, tower shafts)
  may leave the collision box; at ground level every building is exactly on its box.
- **`SW.stream`** is `{ loaded, pending, ready(x, z), prime(x, z), stats }`. Call `prime` after any teleport.
  `game:start` and `respawn` are primed already.
- **`SW.vehicles`** also has `fullCount`. `veh.bumped` is the closing speed in m/s of the last hit on a rail car
  (its owner clears it) and `veh.bumpedAt` the time; `veh.slip` is 0..1; `veh.removed` is true on a freed vehicle.
  `spawn` may downgrade `sim: 'full'` when the full-physics budget is used up, and `veh:sim (veh, 'rail')` is
  emitted when a car is demoted later: owners must handle both. A driverless `full` car parks itself when it stops.
  `nearest()` measures to the body's side, not its centre.
- **`SW.traffic`** is `{ count, parked, density, cars, parkedList, clearNear(x, z, r) }`. **`SW.peds`** also has
  `density, TYPES, add(x, z, type), eject(x, z)`.
- **`SW.hud`** also has `say(who, line)`, `toggleMap()` and `screen()`; `banner` takes an optional third argument
  in seconds. mission.js calls `banner` on start, done and fail; hud.js ignores banners while its result card shows.
- **`SW.mission`**: an objective with `x: null` has no place to mark ("Lose the Harbor Patrol"). Definitions may
  carry `on: { eventName(ctx, a, b, c) }`, forwarded only while that mission is active. Finished missions
  can be replayed from the Jobs list (second milestone).
- **More events:** `player:enter (veh, previousDriver)`, `player:down (x, z)`, `step (x, z, running)`,
  `horn (veh)`, `veh:sim (veh, sim)`, `mission:phase (def, name)`, `mission:say (who, line)`,
  `settings (key, value)`, and for tests `traffic:spawn`, `traffic:despawn`, `peds:spawn`, `peds:despawn`.
  `ped:report` carries peds.js's own copy of the crime, with `.src` the original object.
- **The map key** is handled by hud.js on the key itself, because `SW.input.pressed` is cleared by the fixed step
  before `frame` runs. Anything that must react to a press in `frame` has the same problem. The pause key is read in
  main.js *before* that frame's steps, for the same reason.
- **Pausing.** Also when the mouse is let go (`pointerlock`, false) and while `SW.hud.covered()` (a phone held
  upright).
- **Touch or mouse.** `SW.touch` is true only when a finger is the main pointer (`pointer: coarse`), so a laptop with
  a touch screen gets the mouse and keyboard game.
- **Job clock.** `ctx.timer(secs)` shows in the objective plate through `SW.mission.clock`; pass `true` as the second
  argument for a timer the player should not see.
- **First-run tips** (`js/hints.js`): one plate, one tip at a time, each remembered in `SW.save.hints[id]`.
- **Two camera distances**: C or the setting, `SW.settings.farCam`, times `TUNING.cam.far`.
- **Damage.** `veh.health` under 50 smokes (soft puffs that face the camera, two triangles each, one draw call); at 0 the
  speed plate says Wrecked and a line says so once a car; under 30 the player's car loses power (`TUNING.vehicle.limp*`). The
  Patrol's cars never slow down, so chases are as before.
- **Light knocks.** The player's car closing at 2 to 5 m/s emits `veh:tap` (a warning); from 5 m/s it is a crime.
- **Street furniture is solid** (lamp posts, traffic lights, benches are circles in `chunk.circles`), and the traffic
  lights the cars obey are drawn: a pole per arriving lane, the lit lenses one InstancedMesh.
- **Per-file tuning blocks:** `TUNING.vehicle`, `.foot`, `.stream2`, `.audio`, `.mission`, `.missions`, and the
  patrol block in heat.js.

## Graphics (the High look)

`render.js` draws two looks, chosen at boot by `SW.low`. **High** (desktops) uses physically based materials, a sky
dome with drifting clouds (`R.sky`), an environment map made once from that sky (glass, water and paint reflect it), a
small saturation grade after tone mapping, and auto quality (`R.adapt`: pixel ratio steps down, then shadows go off,
when the rolling frame time stays above `TUNING.render.slowMs`; off in tests). **Low** (phones on Auto, `?low`, the
Low setting) keeps the flat Lambert look with no shadows; only the sky dome is added.

- **Surface kinds.** `R.vc` reads a per-vertex `surf` attribute (`SW.R.SURF`: asphalt, paving, plaster, brick, glass,
  roof, grass, water, metal, lamp, rubber, marking, leaf, sand, cladding) and draws the detail in its shader from
  world position: tyre wear and cracks, paving joints, grime at wall bases, brick courses, window mullions and rooms,
  moving water. stream.js picks the kind from the palette colour passed to `col()` / `mix()` (`ovr` forces one);
  vehicle.js maps its colour keys (`glass`, `tyre`, `steel`, `sun`, `roof`). **Any new geometry drawn with `R.vc`
  must carry a `surf` attribute** (zeros are fine), or WebGL reads whatever was last bound.
- The sky dome writes its colour without tone mapping, like the scene's fog, so the horizon meets the fogged city.
- Car paint is `R.paint(key)` (glossy on High, `R.mat` on Low). Every car has a soft contact shadow (one
  InstancedMesh multiplied onto the road, `TUNING.vehicle.contactShadow`).
- Cost: two extra draw calls (sky, contact shadows) and a heavier pixel shader on High. Not yet timed on a real
  laptop or phone.

### Shapes (shapes.js)

`SW.shapes` is where every modelled thing in the city comes from, built at load with the shared `../modelkit.js`,
`../carkit.js` and `../scenery.js`: the six cars and their wheel, trees, palms, planters, lamps, traffic lights, benches,
roof units, the container ship, trawlers, harbour cranes and sailing boats. The top of the file lists them. It turns
modelkit's roughness, metal and glow into this game's `surf` kinds, so everything is drawn with `SW.R.vc` or `SW.R.paint`.

- **Cars.** `S.car(id)` gives a full body for close up and a plain one. Both are in one geometry (`paintBoth`, the plain
  one from index `paintAt`), so the player's car keeps one paint mesh and one material whatever the distance; vehicle.js
  picks the part to draw in `onBeforeRender`. Shadows always use the plain body. The size of a car on screen is not the
  size it collides at: that is `spec` in vehicle.js.
- **Street and buildings.** While a chunk is built, `layer(PROPS | FINE | FLAT | SOLID | FAR)` in stream.js says what the
  next triangles are for. They end up sorted in the chunk's one mesh, and the range drawn is picked by distance: PROPS to
  SOLID close up, FLAT to FAR further off, SOLID and FAR in the shadow map. Put small things that nobody sees from across
  the street in FINE, and give anything in PROPS a plainer twin in FAR.
- **Harbour and beach.** The moored ships and cranes, and the parasols, are two meshes of their own, drawn within
  `TUNING.stream2.shoreSee` of their shore (High; see Low below).
- **Low** has only the plain shapes, and three savings of its own, none of which touch High:
  - `plainCar()` makes a car of 450 to 580 triangles (2,200 to 3,300 for the body High uses further off) by reading its
    points off carkit's own curves for that type and its normals off the fuller body, so both have the same outline, colours,
    lamps and markings. Every car is one, at any distance, except the car the player is in, their own from the garage, and
    one they got out of until they are `TUNING.vehicle.nearOut` m away. Change a type in `CARS` and look at both: its `more`
    parts are written a second time, plainly, at the end of `plainCar()`. `S.wheelPlain()` is the wheel, 66 triangles.
  - Wheels of cars out of view are not drawn (`rolling()`). There are no shadows on Low, so nothing can miss them. It is not
    done on High, where wheels cast shadows into view from behind the camera.
  - Ships, cranes, boats and parasols are remembered one by one (`stand()`), and only the stretch of them that is in view and
    within `TUNING.stream2.lowSee` is drawn, still in one call each for the harbour and the beach.
  Over 152 street views (19 places, 8 directions, 844 x 390) Low draws 53k triangles in the middle view and 90k in the worst,
  with 31 and 48 draw calls. `tests/low-check.js` watches all of this.

### The people on the street (crowd.js)

peds.js decides who somebody is, where they are and what they do; `SW.crowd` draws them. They are people.js's figures with
the same joints and the same planted walk as the player, in 13 looks (`LOOKS`). Nobody has a mesh of their own: each
frame a person's 17 joints and colours go into one row of a small float texture, and the vertex shader bends one shared shape
per look for everybody who wears it. The nearest 8 within 15 m wear their look's close shape (2,900 to 3,900 triangles);
everybody else, and everybody on Low, wears one plain figure of about 1,100 triangles that can show every kind of hair, hat,
sleeve and skirt. So the whole street is one draw call for people further off, one for each look close by and one for
their shadows. The close shapes are made one a frame after the game starts, about 50 ms each in the test browser.
To add a look: add it to `LOOKS`, paint the parts that differ from person to person in the `TAG` colours, and give it the
`BIT`s the plain figure needs. `tests/peds-check.js` then stands it up, walks it, puts a phone in its hand and lays it down.

## Things to find (finds.js)

One landmark, four hidden things of one kind and a jump or two for each district, as one row each of `DISTRICTS` in `js/finds.js`, with
what is hidden as a row of `KINDS` (its shape, who speaks, the lines). Built: the Old Quarter, the docks and Midtown. Another district is
a row, a landmark shape with its map icon and a kind of thing; the save, the maps, the drawing, the pay and `tests/finds-check.js` go
through the rows.

- **The landmarks.** The Wrong Anchor (docks, 46 m, mustard, on the corner of lot (7, 0)), The Mayor's Umbrella (Midtown, 62 m, plum and cream, lot
  (3, 2)) and The Bent Light, a lighthouse in the middle of town, 54 m, three blocks that lean three ways, on the empty corner of
  lot (0, 6). Each is so near a crossroads that it shows down two streets the length of the city, and has an outline and a colour of its own. All landmarks are one mesh (one draw call,
  at most 320 triangles each on Low) in the city's material with thinner haze (`TUNING.finds.haze`). The top of the lighthouse can be seen from 98%
  of the road within 100 m, 63% at 100 to 250 m and 37% at 250 to 400 m (worked out from the buildings, trees left out). It is solid
  (`kind: 'find'` in the chunk's boxes, not in `buildings`), so walls, sight and people know of it and the far backdrop does not draw it.
- **The hidden things.** Barnaby Quill's lost suitcases, messages in bottles, desk plants that walked out of an office: picked up on foot, each says something. The first of a district marks the blocks the others
  are in on the big map. The fourth pays the district's prize, once (`paid`). `finds:done` and `SW.finds.total()` are there for
  whatever finding all twenty will do. Never renumber one.
- **The jump.** The rest of the game is flat; a car also has `veh.up` (m), `veh.vy`, `veh.tilt` and `veh.air`, which only `SW.jumps`
  changes. On a ramp its height is the ramp's. Past the lip it is a thrown thing: no engine, grip or steering, `TUNING.finds.g` down.
  The distance is from the lip to where the middle of the car comes down. A ramp is a solid box (`ramp.box`) to everybody but a car on it or
  driving on to it from its foot: `SW.jumps.open(veh)` sets `box.open` for the length of one collision, and `resolveCircle` and
  `raycast` skip an open box. A car as high as another is tall passes over it. Jumps pay nothing. A new ramp needs 55 m clear before
  it and 80 m after (the fastest car goes 68 m), and must stand along x or z. Its `sign`, an arrow board on a post, stands side on to
  the street the run-up starts from. A player caught or knocked out on a ramp or in the air leaves the car where it is: it comes down by itself.
- **The save** is `SW.save.hints.finds` (its shape is at the top of the file): inside `hints` because a copy of the game from before it
  keeps all of that and would drop a new field at the top, and with it the note that a prize is paid.
- `{ type: 'stamp', x, z, yaw, stamp }` is a prop: any ready shape, drawn into its chunk's mesh by stream.js.
- The first district was paid for by the sky dome, now 224 triangles instead of 960 on both looks: its shader works from each pixel's direction, so the
  picture is the same.

## The ground of the blocks (blocks.js)

What is on the bare ground, in `js/blocks.js` and nowhere else. Built for the Old Quarter, the docks and Midtown.

- **`GROUND`**: a pattern on every lot of a district (chequered paving with brick bands; concrete with tarred joints, stains and a yellow line; bands of
  granite), 6 cm up: over the lot's own ground, under the bays, the paving round buildings and the named places. Every layer
  of ground is at least 5 mm from the next (`blocks-check.js`), which at the grazing angles of a street is metres along the ray, so nothing flickers.
- **`BLOCKS`**: one idea a lot, in rectangles worked out from the lot: off bays, trees, jobs, hidden things and the way to and from
  every ramp, 4 m from one another, 4.6 m from walls (at 3 m a car got wedged between) and off the lane in front of a yard's bays, 12 m wide, out to the street. An idea belongs to one district: laundry, market, orange garden, cafe, boules and fountain; boats on trestles, buoys,
  ropes and chain, pallets, a sail being mended and berths; planters, desks outdoors, court, pool, giant chess and giant stationery.
- An idea is one function, run at load for what is solid and where people may be, and again when the lot is drawn. What is solid does not depend on Low.
- **Solid**: `box.low` (under 1.1 m) stops feet and wheels but not `C.sees`, cameras or guards; `C.raycast(..., true)` counts it, which is
  what the patrol's cars feel their way with.
- **Drawing**: a `{ type: 'block', make(low) }` prop: ground in the FLAT layer, things in SOLID and small things in PROPS, all in the lot's own
  mesh, so not a draw call more. On Low the things are in the close-up layer, shown within `TUNING.stream2.lowIn` (62 m) of the lot.
- **People**: `chunk.spots`; three in ten of the people who appear are found on one ('idle' in peds.js, sitting or standing, for 40 to 100 s) and not on the
  sidewalk, inside the same limit on how many. They witness, report, run and are knocked over like anybody else, then walk off along the sidewalk.
- **What paid for it on Low**: trees a block away are a simpler shape (a quarter of the triangles), every job's start ring is one instanced draw and every
  chevron another, the impound yard's gate is not drawn beyond 200 m, and the lit lenses of the traffic lights have six sides.

## Checks

From the repo root with `python3 -m http.server 8801` running: `BASE=http://localhost:8801 node
e63334287a3deaa3/slickwater/tests/<name>-check.js` for `stream`, `vehicle`, `player`, `traffic`, `peds`, `heat`,
`mission`, `finds`, `blocks`, `hud`, `audio`, `music`, `low` (Low graphics) and `locker` (parts: `looks horns rules garage earned shop screen`). `medals` holds the medal times and that a prize is paid once; `again` holds what replays pay, "Try again" and jobs left unfinished. Each exits 1 on a failure. `vehicle-check.js` includes the handling routine: a bot
drives a fixed 864 m loop and reports lap time, wall hits and spin-outs for every vehicle type; run it before and
after any handling change and keep the numbers in that file's header. The sound mix has been measured, not heard.
