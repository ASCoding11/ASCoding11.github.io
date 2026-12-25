# Grand Burglary: the plan every part follows

Grand Burglary (folder `slickwater/`, kept so links and saves go on working) is being rebuilt from scratch: an open-world crime caper in a real New York, made from the City's own map data. It is built by several Claude sessions at once, one for each part. This file is what keeps them fitting together: read all of it before you write anything.

The owner's words: "make the map like a map of NYC, basically a 3D model of NYC, very clean and working", "avatars realistic and like humans", "graphics have to be top notch", "missions are thorough and guns work well", "super high level". And always: be honest about how good something really is.

- `research/README.md` is the research on what makes this kind of game good, with numbers; `research/gta5.md`, `gta6.md` and `craft.md` have the detail. Use the numbers. Don't research it again.
- **The new game can be played** (`index.html`, `js/main.js`): walk, run, climb, shoot, get into a car and drive through the real streets, small map, saves, missions. Run it, don't only look at pictures of your part.
- `old/` is the first version of the game, still there to play from the title until the new one has its own missions. Don't add to it.
- The engine comes from Agent 00X (`../blacktie/`, namespace `RP`). `js/` has our own copies of its files: change ours, never theirs.

## 1. What it is

New York today, summer. **Mara Quill** and **Jonah Vale** are half-siblings who haven't spoken in six years. Their father, the safecracker Walter Quill, has died and left them a garage, a debt and one unfinished job. You play both and switch between them. They rob people who deserve it, with a crew, a plan and as little shooting as possible; when it goes wrong it goes wrong loudly.

| Id | Who | Look |
|---|---|---|
| `mara` | Mara Quill, 34. Locks, climbing, planning. Dry, careful, hates being rushed. **Player** | dark hair tied back, work jacket, jeans, boots |
| `jonah` | Jonah Vale, 38. Former stunt driver and boxer. Warm, impulsive, funny. **Player** | short hair, stubble, bomber jacket over a T-shirt |
| `odell` | Odell Price, 61. Ran with Walter; owns the garage on Henry Street, under the Manhattan end of the Manhattan Bridge | grey beard, overalls |
| `nell` | Nell Haskins, 57. Owns the diner on the Lower East Side; hears everything | short silver hair, apron |
| `dov` | Dov Rell, 45. Inside man, brilliant with paperwork, bad nerves | rumpled suit, glasses |
| `fenn` | Fenn Adair, 26. Radios, cameras, computers. Uses they/them | hoodie, headphones round the neck |
| `hale` | Corwin Hale, 52. Developer of the Hale Meridian tower; Walter's last job was against him | perfect suit |
| `marlow` | Detective Ines Marlow, 44, City Patrol. Honest, tired, always one step closer | long coat |

**Tone.** A clever, funny caper that a 13-year-old may play. Guns are in it; people fall over, nobody bleeds unless the (off by default) Blood setting is on, and there is no gore. **Bystanders are never killed**: they dive clear, run, cower, get knocked down and get up. Hale's private guards (Bastion Security) and armed robbers are who you fight; City Patrol officers can be fought off and knocked out, never executed. No sexual content, no slurs, no drugs as goods, no real people, no real brands, companies, team or police names, badges or logos: invent them. Real streets, buildings and parks are fine by name; never use artworks or signs that are still in copyright or trademarked (no Charging Bull, no real billboards). The World Trade Center memorial is quiet: no weapons, no jobs, no jokes there.

**Works on** a normal laptop (the target is 60 pictures a second at Medium on built-in graphics), a Chromebook or phone at Low, and looks best at High. Keyboard and mouse, gamepad and touch. English and Spanish.

## 2. Rules for working together

1. **Own your files.** Sections 7 and 8 say which files are whose. Change only yours. If you need something from another part, or this plan is wrong, ask the lead (send a message to the lead session) and carry on with something else; for a one-line bug in someone else's file, fix it and tell the lead.
2. **Small steps, often, on your own branch.** The game comes together on one branch, `claude/peaceful-cori-5rai6h`, which the lead looks after. You work on yours (`claude/gb-<part>`): begin each step by taking in the game's branch (`git fetch origin claude/peaceful-cori-5rai6h && git merge --no-edit FETCH_HEAD`), make one thing that works, test it, commit, push your branch, and tell the lead what is new, how you checked it and what isn't good yet. The lead merges it into the game. **Nobody but the lead opens a pull request or merges anything into `main`** (this replaces the usual rule in `/CLAUDE.md` for this game). Half-finished is fine; **broken is not**: the game must start and play after every step.
   Commit big files (models, sound, pictures) only when they're nearly final: every version stays in the repo for ever.
3. **Never add outside scripts, trackers or ads. Never change** Firebase, workflows, `sitemap.xml`, `robots.txt` or another game. Agent 00X's assets are used by path (`../blacktie/assets/…`): read them, never edit them; if you need a changed one, put your own copy in our `assets/`.
4. **Everything that isn't ours has a licence** that allows a public website: CC0, public domain, MIT or CC BY. Write each source into `credits/<part>.md` (what, who, link, licence) in the same step. Nothing from other games, no ripped models, textures, sounds or music.
5. **Look at it.** A change to what is seen isn't done until you've looked at pictures of it in the game (not only on a grey floor) by day, at dusk and at night, near and far, on Medium and Low, and compared them with how the real thing looks. Write down what still looks wrong and fix the worst first. A change to how something plays isn't done until a script has played it and you've checked the numbers.
6. **Keep notes for whoever comes next**: each file starts with a comment that says what it does and how to use it. Keep your part's notes in this file true. Tools you wrote to make assets live in `tools/<part>/` with a short README, so anything can be made again.
7. Words players see go through `RP.t('English')`, and their Spanish goes in `js/es/<part>.js` in the same step (`BackRoomLang.add({ 'English': 'Español' })`, "tú", neutral Latin American).
8. No console errors, no `alert`, no `Math.random()` for things that must be the same each time (use `RP.M.rng(seed)`).

## 3. The world

- **Metres, seconds, radians.** +X is crosstown east, +Z is downtown, −Z is uptown, +Y is up. The avenues run exactly along Z and the numbered streets along X. The middle of Times Square is (0, 0). `yaw` 0 faces +Z, and grows toward +X; forward is `(sin yaw, 0, cos yaw)`.
- **What is there:** Manhattan from the Battery (z ≈ 6,700) to 110th Street (z ≈ −5,300), Central Park (z −5,278 to −1,155), and the Brooklyn and Queens waterfront as far as x ≈ 4,600, to look at. **The game is played on Manhattan only**: it ends in the middle of the East River. `RP.Roads.over(x, z)` says how many metres past that line a place is (below 0: ours), `RP.Roads.cuts` where the four bridges are shut (barriers and City Patrol stand there), and the way there never crosses it (streets beyond have `e.far`). Put nothing to do on the other side; a swimmer is carried back (`js/shore.js`), boats and helicopters are turned round. The land is flat: road at 0, sidewalks and lots 0.15, lakes drawn at −0.35 (you wade: the floor is −0.85), pools drawn at 0.05, the rivers and harbour at `RP.City.SEA` (−1.9; `js/city/water.js`), sea walls down to −3. Tunnels are closed. The rest of the city is scenery. The data covers x −1,792 to 4,864 and z −5,376 to 7,168: to the west it ends in open river, to the north, east and south in land that is cut off.
- **Named places:** see `js/places.js` (`RP.PLACES.<id>` = `{ x, z, door: [x, z, yaw], name }`; `door` is where you stand in the street in front of it). Add places there (one line each, keep it sorted), run `node tools/city/doors.js`, which finds the `door` of new ones, and use them instead of bare numbers.
- **A day** lasts 48 minutes (2 minutes an hour); one block between streets is about 80 m, between avenues 150 to 280 m.

### The city (`RP.City`, lead)

1,100 tiles of 256 m stream in round the player: 58,872 real buildings (position, height, shape and roof from the City's 3D model; form, material and colour from its records: `tools/looks/`), real sidewalks, curbs, crossings and lane paint, and 387,000 street things from the City's own lists. About 7,200 buildings south of 59th Street are made one by one instead: some 1,200 landmarks by hand, 5,900 old houses, shops and lofts as rows in a list (`js/city/landmarks.js`; MANHATTAN.md says who makes which). **The tiles are not made again** for small changes: one export adds 40 MB to the repo for ever.

| Call | What it gives |
|---|---|
| `RP.City.at(x, z)` | the tile there, or null if it isn't in yet |
| `RP.City.on('tile', fn)`, `on('drop', fn)` | told when a tile comes in or goes, far off one listener a frame (`t.told` when all have had it; give back a function to go on in the next frame): `t` has `x0, z0` (its corner), `props`, `txt`, `h`, buildings `bI` (8 bytes each), `bH`, `nb` |
| `RP.City.on('near', fn)`, `on('far', fn)` | a tile is within 230 m and its walls are in, or no longer: the moment to add and drop the boxes of your own solid things (one listener after the other, so with hundreds of boxes give back a function with the rest: `C.steps`; `t.near`: the walls are in, `t.here`: everything) |
| `RP.City.height(x, z)` | the roof's height there (0 on open ground) · `RP.City.building(x, z)` the one that stands there: `{ k, t, b, style, top }` |
| `RP.City.floor(x, z)` | the height of the ground people walk on |
| `RP.City.kind(x, z)` | what the ground is: 0 road, 1 sidewalk, 2 curb, 3 lot, 4 grass, 5 path, 6 plaza, 7 parking, 8 median, 9 pier, 10 court, 11 dirt, 12 turf, 13 playground, 14 pool, 15 lake, 16 track, 17 boardwalk, 254 under a building, 255 water |
| `RP.City.cutAt(id, x, z)`, `cut(id, x, z, r)`, `uncut(id)` | leaves out the generic building that stands there (or all with their middle within r), drawn and solid, for a hand-made one; `uncut` puts it back. Its neighbours have no side walls of their own where they touched it: bring yours |
| `RP.City.nearMissing` | how many tiles round you are still on their way (0: all in); `RP.Collide.ready(x, z)`: the walls there are in |

`t.props[k]` is a `Float32Array` of `x, y, z, yaw, v1, v2` for each thing of kind `k`: 0 tree (v1 kind of tree 0–5, v2 trunk width ×5 cm), 1 hydrant, 2 lamp, 3 parked car, 4 litter basket, 5 newsstand, 6 bus shelter, 7 subway entrance (v1: its sign in `t.txt`, "routes|stop name"), 8 mailbox, 9 rubbish bags, 10 newspaper boxes, 11 parking meter, 12 bike rack, 13 bench, 14 planter, 15 wifi kiosk, 16 sign, 17 rooftop water tank, 18 cooling tower (v1, v2 size ×10), 19 vent, 20 air conditioner, 21 chimney stack, 22 dish, 23 traffic signal, 24 stop sign.

### Roads (`RP.Roads`, lead)

The real street network, 10,800 pieces between 6,900 junctions, with directions, lanes, lights, names and the bridges' decks: `snap(x, z, yaw, r, y)` (nearest lane; give your height `y` where one road runs over another), `at(e, s, off, out)`, `lane`, `next`, `route(x0, z0, x1, z1, y0, y1)` (the way there by car), `signal(n, e, t)` and `walk` (the lights), `ends`, `name(x, z)`, `corner(x, z)`. The top of `js/city/roads.js` has them all.

### What you bump into (`RP.W`, lead)

Boxes, ground, rays: see the top of `js/world.js`. Building walls come from the tiles by themselves (within 230 m). For your own solid things: `var b = RP.W.addBox({ x, z, y0, y1, hx, hz, yaw, mat, cover })` (`cover`: true, or 'ends'), `RP.W.shift(b, x, z, yaw, y0, y1)` when one moves (a door, a parked car), `RP.W.drop(b)` when it goes, and `RP.W.navStale = true` when people should find new ways round it. `mat` decides sounds and sparks: stone, plaster, metal, wood, glass, dirt, water, car, cloth. `RP.W.ground(x, z, yFrom, step)` is where feet stand (roofs and bridges too), `move` pushes a body round walls, `ray` is for bullets, `los` for sight.

### Water (`RP.Sea`, `js/city/water.js`)

The rivers and the harbour, with a low swell and the skyline in them. `RP.Sea.height(x, z, t)`, `ride` (how a hull lies), `wake(v)`, `land(x, z)`. Lakes and pools belong to the ground.

## 4. The shared pieces (`js/sys.js`; read its comments)

- **Systems.** Every part is one or more systems: `RP.sys.add('name', { order, load, init, start, clear, step, frame })`. The main loop knows nothing else about you. Order: 10 city · 11 walls · 12 water · 20 player · 21 people · 30 cars · 40 traffic · 41 crowd · 50 police · 60 fights · 70 rooms and props · 75 use · 80 missions · 81 story · 90 hud and map · 91 sound. `step(dt)` is the 60 Hz simulation, `frame(dt, sdt, on)` once a picture (`on`: in the game, not on the title; `sdt` 0 while paused), `start(how)` and `clear()` when a new game, a load or a retry begins, and `clear` must leave nothing of yours behind.
- **Taking over from the copied files.** At the bottom of `js/main.js` the files that came from Agent 00X are wrapped as the systems `player, people, cars, fights, use, hud, map, sound`, and `js/stand.js` has stand-ins called `traffic` (a few parked cars), `crowd` (a few walkers) and `map0`. Each steps aside as soon as your file has registered a system of the same name: copy what the wrapper does, then make it better.
- **The game** (`RP.Game`): `go(place, { car, fresh, then })` takes the player somewhere else behind a dark picture while the streets come in; `keep()` saves; `lost(why, def)`. `RP.after(seconds, fn)`: later, on the game's own clock. **Missions** (`RP.Run`): `cur, start(id), fail(why), retry(), quit(), done(id), offers()`.
- **A press lasts one step.** `RP.In.pressed(a)` is for `step`: true in the first step after the press and gone after it, so that a phone at 30 pictures a second (two steps in each) doesn't use one press twice. In `frame` it is never there: remember `RP.In.down(a)` from the picture before, as `assist` in `js/camera.js` does, or use `RP.In.take(a)`, which also keeps the press from whoever reads it after you. `tests/press-check.js` tries it at 60, 30 and 15.
- **`G.player.locked` holds the car too** (a scene, the count before a race): no driving off, no getting out (`stepDriver`, js/vehicles.js; `tests/next-check.js`).
- **Never do much in one frame.** Nothing may take more than 4 ms at once while playing: spread building over frames, or do it in a Worker. Make no garbage per frame (reuse vectors and arrays).
- **Save:** `RP.part('yourpart', { defaults })`, then `RP.writeSave()`. The first version's fields (`missions`, `garage`, `gold`, `hints`, …) stay as they are, untouched: its saves must still load. New progress is in `RP.save.story` and `RP.save.you` (where you are, health, guns, the hour).
- **Prompts** (press E): `RP.Use.add({ id, at, r, label, hold, when, fn })`. **Marks** on the maps and the way there: `RP.Marks.add({ id, x, z, icon, name, goal })`. **Money:** `RP.Cash.add/pay`.
- **State:** `RP.G.focus` (`{x, y, z, vx, vz}`: where the city is built round: the player, or a test page's camera; use it for what to stream and which detail to draw), `RP.G.player` (`pos, yaw, vel, hp, armour, state, car, room, who: 'mara'|'jonah', mask`), `RP.G.ents` (everyone alive or down near you: `{ actor, pos, yaw, team: 'player'|'crew'|'guard'|'crook'|'police'|'civ', alive, hp, radius, takeDamage(amount, info) }`), `RP.G.time`, `RP.Vehicles.list`.
- **Events** (`RP.on(name, fn)`, `RP.emit(name, …)`). Send the ones that happen in your part; listen to anyone's:

| Event | With | Means |
|---|---|---|
| `crime` | `{ kind, pos, by, victim, loud }` | the player broke the law: `shot`, `brandish`, `assault`, `robbery`, `burglary`, `carjack`, `theft`, `hitrun`, `crash`, `damage`, `trespass`, `speeding`. `loud`: metres it can be heard. Police decide what comes of it |
| `heat` | `level, was` | 0 to 5 |
| `crash` | `{ v, with, dv, pos }` | a vehicle hit something at dv m/s |
| `broke` | `{ kind, pos, by }` | a street thing or window broke |
| `enter`, `leave` | `vehicle` | the player got in or out |
| `switched` | `'mara'` or `'jonah'` | you play the other one now |
| `room` | `id` or null | the player went indoors or out |
| `cash` | `n, why` | money came or went |
| `mission` | `id, state` | `start`, `step`, `fail`, `done`, `quit` |
| `hour`, `weather` | `h` · `name` | the clock struck; the weather changed |
| `busted`, `wasted` | | arrested; knocked out |
| `toast`, `callout` | `text` | a line in the corner; a line under the crosshair |
| `line` | `{ who, name, text, via, mood, dur }` or null | somebody says something (`js/talk.js`); `choice` `{ opts, left, time }`, `speech` true/false, `scene` |

**What the parts ask of each other.** Build these as they stand here; whoever needs them has a stand-in until then.

| From | Calls |
|---|---|
| Street life | `RP.Police.report({ level, x, z, car: { kind, color }, clothes, easy })`, `.forget('car' or 'clothes' or 'face' or 'all')`, `.clear()`, `.level`, `.seen` (an officer sees you now). `RP.Traffic.hit(v, from)`, `.eject(v, pos)`, `.reseat(v)` (vehicles.js calls them when you ram or take a car with a driver). Cars and people with `keep` or `mission` set are never taken away, by anybody |
| Action | `RP.Switch.to(who, { x, z, yaw })`, `.allow(on)`, event `switched`; `G.player.locked` (no moving), `.load` (kilos carried: slower, no climbing over about 10); `RP.AI.spawnGuard(type, place, o)`, `spawnCiv(place, o)`; `RP.FX.light` |
| Screens | `RP.HUD.meter(name, 0..1, warn)`, `.fade(fn)`, `.line` and `.choice` set to true once it shows talk itself, `.card(kicker, title, sub, seconds)`, `.objective(text, sub)` |
| Cars | `v.ctl = { throttle, steer, brake, hand }` on a car nobody of ours drives, `RP.Vehicles.paint(v, '#hex')`, `spawn(type, x, z, yaw, color, y)`, `remove`, types for every car in the story (`duchess`, `bastionVan`, `bastionTruck`, `coupe`, …: `js/story/kit.js`) |
| Rooms | `RP.Rooms.spot('loan.desk')` → `{ x, y, z, yaw }` or null, `RP.Rooms.at(x, y, z)` the room you're in |
| People | `actor.say(seconds)`, `actor.look(point)`, `actor.mood(name)`, `actor.wear({...})`, `RP.Crowd` |
| Sound | the calls `js/audio.js` has now (`shot, mech, impact, step, punch, glass, horn, bark, ui, listen, ambient` …) and what it adds; need a sound that isn't there? ask for it by name through the lead |

## 5. Drawing

- three.js r187 behind the site's r128 layer: the global `THREE`, `WebGLRenderer`, WebGL 2, **colour management off**. Author colours as sRGB hex and pass them through `RP.col('#aabbcc')`. Pictures with colour are tagged `texture.encoding = THREE.sRGBEncoding`. One place tone maps (the last pass; the renderer on Low).
- **On Low the tone curve and the haze run inside every material** (there is no last pass). Whatever is laid over the picture with its colour already multiplied by its alpha has to scale both by that alpha, or it glows: the shade under cars was violet at night. A plain dark blob gets `toneMapped: false`.
- **Give every material you patch its own `customProgramCacheKey`.** three.js shares one compiled shader between materials whose patch text looks the same, and then one of them draws nonsense. This has already cost us an afternoon.
- **Sun, sky and haze are done for you.** Any lit material with fog on gets the whole city's sun shadows, the dimmer sky light at the bottom of a street and the haze (`js/city/light.js`, `js/sky.js` patch three's own shader chunks). Don't add lights: there is one sun, one sky, and a small fixed pool of point lights in `RP.FX.light`. Things that glow use emissive colour times `RP.night` (0 by day, 1 at night; a shared uniform `RP.nightU`).
- `RP.windU` (a clock for wind; every plant, flag and awning uses it), `RP.wetU` (0 dry to 1 soaked; scripts read `RP.Weather.wet`), `RP.R.qname` (`low`, `medium`, `high`), `RP.R.q` (its numbers).
- **Many of a thing is one draw call:** `InstancedMesh`, merged geometry, texture arrays. Three or four levels of detail, swapped by distance with a little overlap so nothing flickers on the line, and nothing pops into view closer than 60 m.
- **Electric light is done for you too** (`js/night.js`): the street lamps, open shops, headlights and the like are painted into a picture of the ground round the player, and every lit material with fog on reads it. Never add a light for a lamp. Things that move ask for theirs **every frame**: `RP.Night.beam(x, y, z, dx, dz, reach, spread, r, g, b)` (headlights, a torch) and `RP.Night.spot(x, y, z, radius, r, g, b)` (a flash, a fire, a siren); 1 is as bright as under a street lamp, at most 96 at once, within about 90 m. A street lamp's model must put its head where the light comes from: `RP.Night.HEAD[v1]` gives how far it reaches over the road and how high it hangs, in metres. `RP.night` (0 to 1) says how much night it is, `RP.Night.on` how many street lamps are on, `RP.Night.k` how strongly electric light shows: use the last for a glowing lens or a lit sign.
- For the lens of a head or tail light, a traffic signal and the like: `RP.Night.glow(x, y, z, size, r, g, b)`, every frame (size 1 is a street lamp, at most 256). It draws the glow and, when it rains, its streak on the wet street; it lights nothing.
- **Where a wall's floors and windows are** (`js/city/facade.js`; anything built onto a front has to work it out the same way). `fh` is the tile's floor height, `gh` the street floor's, `H` the wall's top without its parapet. Floors are stretched to fill the wall: `f = (H - gh) / max(1, floor((H - gh) / fh + 0.5))`, used in place of `fh` if it lies between `0.85 fh` and `1.18 fh`. Floor `n` starts at `gh + n * f`. Bays: `edge = min(style.edge, 0.12 L)`, `floor((L - 2 edge) / bay + 0.5)` of them, all equally wide. Houses of flats (a style with `mix`) have windows of several widths in them, the same on every floor: `RP.Facade.col` says how wide those of a column are; under 1 it is the small frosted one of a bathroom (no air conditioner there).
- **Weather** (`js/weather.js`): `RP.Weather.set(name, seconds)` (`clear`, `cloudy`, `fog`, `rain`, `storm`) holds one, for a mission; **call `RP.Weather.free()` when the mission ends**, or it stays for good. Left alone it changes every four game hours by a plan that is the same in every game. Read `RP.Weather.rain` (how hard it falls, 0 to 1), `.wet` (`RP.wetU` in shaders), `.wind` (m/s, x and z). Event `lightning` gives `{ d, delay }`: metres away and seconds until the thunder is heard. Rain is not drawn below a roof or in a room of `RP.map.rooms`.
- **Under cover in the rain**: `RP.Weather.cover(x, z)` tells what stands above a spot within 24 m of the camera while it rains or is wet: `{ solid, top, under }`, metres above the ground (0: nothing) of an awning, canopy, scaffold deck, bus shelter or parasol, and of a tree's crown; null when it isn't known. No drop falls below a solid one and the ground under it stays nearly dry. A new thing with a roof on posts: add its model's name to `SHAPES` there.
- Shadows close to the player come from a 34 m map (`castShadow`, or a light stand-in on layer 2); everything further away is lit by the city's own shadow picture (`js/city/light.js`, on every quality), which only knows buildings. The sun moves, in steps of a tenth of a degree, and both follow it: never bake a shadow or a time of day into anything. `RP.R.sunDir` is the sun, or the moon at night.
- The sky is computed, clouds included (`js/sky.js`); there is no reflection map. `skyAt(dir, lod)` and `skyLight(normal)` give what it mirrors and how it lights, and every standard material already uses both. Brightness follows an eye that gets used to the dark (`RP.Sky.X`), so judge your colours at several hours, not one.
- **How the light part works, for whoever changes it.** Lawns: `grass.js` draws blades round the camera (none on Low) where `RP.City.kind` is 4; bare spots come from `worn()` in `ground.js`, which both read. Paving: `assets/tex/paving.png` (`tools/tex/paving.py`) says what every street and sidewalk is made of. Gutters: `RP.Ground.gutters` keeps a picture of the distance to the nearest kerb. Depth first: nearby landmarks are drawn twice, like the walls (`RP.CityLight.first`), a third off the frame at Times Square. The leaves too, and stricter: the first pass alone decides what is cut out, the second lights only what lies at exactly that depth (`leaves()` in `light.js`, built from the leaf material of `pool.js`: keep the names in its shader, or change both). `RP.CityLight.leafFirst` says whether this computer can do it. Screens in the wet: `RP.CityLight.shine` picks the sixteen pieces of screen that matter most, the ground's mirrored ray meets them (`SCREENS`). Rivers at night: every lamp within 100 m throws a streak (`night.js`, `seaInit`).
- **Windows and the low sun** (`gLean` in facade.js): below about 20 degrees of sun every pane leans a little its own way and flares when its mirror image of the sun meets the eye; panes under a pixel share a faint gleam. Landmarks draw their own glass (`landmarks.js`): a change to one shader's windows belongs in the other too. On just over half of the office floors all lamps go together (`litWork` gets the floor's number instead of the office's). **Blinds and curtains** are cloth: their colour (`cBl`) goes into the wall's own, so sun, shadow and sky light them like the wall; only the lamp behind them glows. Homes have many, mostly white, each window its own; an office has the same at all its panes, dimmer behind dark glass. Real streets by day live from exactly that: put one of our streets next to a photo before you change it.
- **What isn't drawn.** Walls: only those that can face the camera (`before`, `turn` in facade.js). The drawn copy is sorted again every few metres you move; `t.wallBuf` and the order of `aShop` stay as they are, and the copy stands in for `t.walls.geometry` only while the picture is drawn. If you change a wall list in place, raise its version (`needsUpdate`) or make a new mesh, or the old walls stay. Landmarks: only those in the picture, with 18 degrees to spare (`L.view` in landmarks.js, called before every picture), so `geometry.drawRange` of a landmark mesh is never all of it: read `userData.thin.all`. Landmarks and the far skyline are also left out where they stand wholly behind the houses near you (`js/city/hidden.js`: `RP.Hidden.behind(x, z, r, top)` works for anything over 150 m away that rises above eye level). `node tests/walls-facing.js [q] [far]` compares pictures with and without all three. Rooms: one in place is 40,000 to 150,000 triangles, so its shell is left out while its box is outside the picture (`X.view` in rooms.js; `RP.Rooms.cull = false` to compare; `tests/rooms-seen.js`). Each piece is still drawn once as soon as it stands, so that the card has it before you turn round. The subway station hangs 600 m over its stairs and used to be drawn in every street. The far skyline: squares more than 1,100 m off are drawn in blocks of three by three, one call each (`RP.Far.joined`, `tests/far-check.js`).
- **Shade**: `bounceK` (sky.js) is the light that houses and the sunlit street send on; with the film's `lift` and `con` (`R.LOOK` in render.js, and Low's own in `lowToneMapping`: change both) leaf shade on a road lies about two to two and a half stops under the sun on screen. A corner made with `g.v` needs its u and v: without them the color is not a number, and the glow makes a white blot of it.
- **Bridges and tops at night.** `night.js` lists the bridges' lamps itself (`bridges()`, at the places `bridges.js` builds them: change both together) and finds every roof above 120 m and every spire at dusk for its red light (`redFind`, 1 ms a frame). The loading picture `load.webp` is the game itself; how it was taken stands in `index.html`.

- **Memory: a page that eats two gigabytes dies on a school laptop.** Three tools, use them for every new mesh and picture:
  - `RP.upOnly(geometry, keep)` (`js/core.js`): once a mesh is on the graphics card, the page's own copy of its numbers goes, except the attributes named in `keep` (`'position'` if a script reads it later). Give it a bounding sphere first. Never let it free a list that other meshes share (every flat piece of ground and roof has the same `position`): the next one that asks for it breaks the whole picture.
  - `RP.onCard(attribute)` and `RP.numbers(attribute)`: for numbers read now and then. Only the card keeps them; `numbers` fetches a copy (the corners of the landmarks' shells: read once for the red lamps, and again when a helicopter needs the tops).
  - **What is put away must be let go everywhere.** One object that still points at a mesh keeps all its lists: famous buildings that had left with their part of town did, 74 MB after a tour (`tests/away-lists.js` looks for that). And whoever reads a list from a mesh asks `RP.numbers` for it, never `.array`: it may be on the card only (`tests/fronts-open.js`).
  - The landmarks' `Kit` writes its corners into long number lists that are used again by the next house (`K.use`, `K.more`, `K.free`): `k.P.length` is the room there is, `k.n * 3` what is filled.
  - `RP.picOnce(texture)`: the same for a picture; a canvas shrinks to a dot after its first upload, a list of numbers goes. Not for one you draw on again.
  - `RP.Squeeze` (`js/squeeze.js`; its comments say how): packs pictures into what the card reads directly (BC7, BC5 and BC4 on a computer, ASTC 4 x 4 and EAC on a phone), a quarter to an eighth of the room, in a helper beside the page. `RP.Squeeze.array(w, h, n, kind, {repeat, aniso})` for a texture array filled a layer at a time (`lay(i, {px} or {url} or {bmp})`, `strip()` for a part that changes), `.canvas(canvas, kind)` for a single drawing, `.sizes(list, w, h, kind)` where the smaller sizes are made by hand, `.settle(texture, kind)` for a texture whose canvas never changes again (it stays the same texture; the canvas goes), `.model()` for a glTF. Kinds: `c` colour, `a` colour with a cut-out, `n` directions (two numbers), `r` one number, `d` four numbers. It gives back `null` where the card can't read them: keep the old way for that. `?plain` in the address switches it off, to compare. `tests/packed-check.js` unpacks both kinds and compares every dot; `tests/memory-check.js` with `INIT=tests/memory-init.js` says how much memory the game takes, on a phone's card with `TOUCH=1`.
  - Never read a mesh's `.array` later on without having kept it; never keep what builds a thing (a kit, a parsed model) once it stands.

**What each part may cost** on Medium in a busy street (draw calls / thousand triangles / MB to download). Low is a third of it, High up to double. The whole picture: at most 300 calls and 1.0 million triangles on Medium, 170 and 450 k on Low; 44th Street's theatres may have 1.1 million. `AT="x,z,yaw" node tests/play.js tests/weigh.js` lists what a view is made of.

| Part | Calls | Triangles | Download |
|---|---|---|---|
| City shell and ground | 90 | 150 k | streamed, 1 to 3 MB a minute |
| Streets (trees, street things, near fronts) | 50 | 300 k | 8 MB |
| Yards, piers, courts, sets | 25 | 100 k | 5 MB |
| Landmarks, bridges, skyline, screens | 25 | 80 k | 15 MB |
| People near / crowd | 90 / 6 | 250 k / 60 k | 45 MB |
| Cars (yours, traffic, parked) | 45 | 250 k | 10 MB |
| Rooms (only while in or near one) | 40 | 150 k | 12 MB |
| Guns, effects, items | 15 | 40 k | 5 MB |
| Light, sky, weather | 12 passes | | 15 MB |
| Sound and music | | | 35 MB |
| Story (voices, pictures) | | | 25 MB |

No single file over 25 MB. What isn't needed for the first minute loads later.

**The look by day, measured against photographs** (`tools/photos/pairs.py tone`). The sky's light on streets and walls is almost grey (`S.neutral`, sky.js) and the sun takes over the blue it gives up. `R.PUNCH` (render.js) is the day's lift and contrast; `R.punch` fades it out at dusk, under rain clouds and indoors, so those keep their own look. On Low the same number rides along in whole eights of `toneMappingExposure`. The contrast has a soft foot: without it dark bronze and wet stone go solid black. Windows and the river mirror through `paneMirror` (js/city/light.js), which takes most of the blue out by day. Aim: the darkest 10 % at about .35, shade no bluer than b -.008.

**The clear sky by day** is shown darker and bluer than what falls from it (`S.FILM`, `film()` in sky.js; the dome, its mirror and the haze, not the light on the streets): cameras expose for the sunlit walls. Measured beside a photograph from the Brooklyn Bridge (15 June 2024, 8:38; camera x 2066.6, y 44.7, z 5528, yaw 258.4, pitch 2.2, 26.2 degrees high) at eight places between 7 and 14 degrees over the horizon: #6189ce to #8cb9f2 there, within a few steps of that here. So glass towers mirror a sky that is blue by itself: give a mirror tower a nearly neutral light `gl` ('#dcedf6'), a high `f0` (.4 to .6), a low `bl`, and joints (`wall`, `sp`, `mu`) a little darker than the glass, or it speckles from afar.

**Night, dusk and rain beside photographs** (24 December 2026; the Empire State Building's deck on 21 May 2024 and an older full night, 42nd Street, Times Square and MacDougal Street of October 2024). Street lamps are white LEDs (`N.color`). `S.glow` is a third of what it was: a clear night sky is nearly black, .09 as in the photograph. `nightAir()` (night.js): from 40 to 220 m up lamps on the ground and small lit windows get brighter and the general glow on the walls darker. Beyond 500 to 1,100 m lamplight is single sparks (`fd`). Where many lamps and shop windows meet the light is squeezed. Sun 2.5 to 6.5 degrees down: `film()` turns the sky blue. Measured, photograph | game, brightness of the city from the deck at night: middle .09 | .12, brightest tenth .59 | about .50, brightest 3 % .90 | .68. Times Square's road is still too bright (.22 | .37), a Village side street too dark (.31 | .15), the river at night too dark, the far shore too even. The river: `wide` asks the land picture what stands behind the water, open water mirrors the blue sky, water before a shore the grey houses. Measured from the bridge, far .35 | .37, middle distance .29 | .24: still too dark and flat there. Roofs from high up are not too white (brightest tenth .73 | .71), but the middle tones are too light (.34 | .40): what is missing is dark clutter and shade between the roofs, not a darker white.
`tools/tex/landmarks-wet.diff` is a tried rule for landmarks.js, NOT applied: landmark walls, decks and terraces get dark and shine in rain (now only flat roofs do). Try it with `git apply` from the repository's root. Lamp streaks still lie on the ground only, so a raised deck gets none; and by night the FDR's deck is bright because its concrete (#807870) is paler than asphalt, which only its own colour can change.

**Far shade, river and crowns by day** (measured beside the same photograph and its neighbour down the East River, 8:37). `farK` (sky.js) takes light from shaded walls more than 90 to 420 m off while the sun shines, up to 62 % from a street or a bridge and 34 % from high up; near shade is as it was. `up1` (water.js) makes the river, seen from 4 to 34 m up and higher, mirror the blue high in the sky instead of its pale edge, with the clouds blurred. Crowns: a median lightness of .28 to .34 in four street photographs. The pictures of far trees (`far.webp`) hold the leaves' colour: after any change to it in pool.js or trees.js run `tools/streets/far.js` and `far.py`.

A building that is cut for a hand-made one stays in the light's picture of the heights (`hf`, worker.js), with the City's own roofs, so it shades its street, darkens its corners and shows in windows; `h`, for walking and driving, leaves it out as before. In the shade of the houses the eye opens (`RP.CityLight.eye`, `EYE`: how far), as every camera does; by night it doesn't. The ground gets extra light in the shade (it looks up at the sunlit walls; `bounceK`, sky.js), so don't make a paving darker to look right in the sun: in the photos asphalt in the sun lies between .41 and .68 (new lanes .41 to .50, old crossings .63 to .68, concrete .60 to .72, white paint about .72; 1 is white), in the shade around .50, and tree crowns seen from below are around .35, never black.

## 6. Checking your work

There is no graphics card in these containers: pictures come from a software renderer at about 10 a second, so use it for how things look and whether they work, and judge speed by draw calls, triangles, overdraw and milliseconds of script (`performance.now()` round your own code), not by frame rate.

```
python3 -m http.server 8971                      # in the repo's root, once
W=1120 H=630 node e63334287a3deaa3/slickwater/tests/shot.js "q=medium&reach=300" /tmp/shots/a_ "vill:-549,1.7,3164,-129,4"
```

- `tests/shot.js` takes pictures anywhere in the city through `tests/fly.html` (its comments list the options: quality, hour, weather, which parts to load). It runs every system's `load`, `init` and `frame`, so what you registered with `RP.sys.add` shows there, and it prints draw calls and triangles; without `test=1` it also shows each system's milliseconds (`RP.sys.cost()`). Its yaw is the camera's own, in degrees: 0 looks uptown, 90 east. Good places: `tests/tour.json` (over 400 views, by part of the city); `node tests/spot.js "Canal St & Mott St, east, right, 6, 5"` turns a corner into a view. From the air: `240,330,1290,0,-60` and, with `reach=900`, `300,420,1500,-10,-22`.
- Make your own page `tests/<part>.html` for the thing you're building (a person on a turntable, a car on a skid pad, a room), with `window.__ready` and `window.__go`, so `PAGE=<part>.html node tests/shot.js …` can photograph it. Then look at it in the city as well.
- **The game itself: `node tests/play.js tests/smoke.js`** starts it, walks, runs, shoots, takes a car, drives, saves and goes on, in 40 seconds, and prints anything that broke. Run it before every push. `tests/play.js` runs any script of yours the same way (its comments say how: size, touch, quality, Spanish, pictures); in the page `window.__RP__` starts, steps, presses, moves, looks and tells the state.
- **`tests/real.js`: the game as a player sees it**, with traffic, people, weather and the small map, at corners you name in words (as for `tests/spot.js`) and an hour: `SPOTS="a: 7 Av & W 46 St, up, right, 12, 3 @ 15; b: Canal St & Mott St, east, right, 6, 3 @ 21" OUT=/tmp/shots/r_ Q=high W=1280 H=720 node tests/play.js tests/real.js`. `fly.html` shows neither cars nor people: judge a street here before you call it done.
- **`tools/photos/byaddress.py`: our house beside its photograph.** 1,866 buildings below 59th Street have street photographs whose name is their address. `list x0 z0 x1 z1` names those in your area nobody has looked at yet, `sheet <folder outside the repo> out.jpg 900-923` puts photograph and game side by side (two dozen on a sheet, in two minutes), `house` shows all photographs of one, `done <number> "what you found"` writes it down in `tools/photos/checked.txt`. Ordinary houses are put right in `tools/city/fixes/<part>.json` and shown by `tools/city/fixes.py` and `tools/city/look.py`; hand-made ones (the sheet names them) in their own file.
- **Sizes to test at:** 1366 × 620 (a school laptop: 768 less the browser's own bars), 1920 × 1000, a phone sideways 844 × 390 and upright 390 × 844, in English and Spanish.
- `tests/bump-check.js` (walls, roofs, bridges), `tests/roads-check.js` (streets and ways). Write one for each thing of yours that must keep working: `tests/<part>-check.js`, under a minute, says what it checked and exits with 1 when something is wrong.
- Run things side by side when they don't depend on each other, but no more than four at once.

## 7. The files

`index.html` is the page and its markup, `game.css` its styles. **`js/list.js` is the list of scripts, a list for each part, one file a line, in the order they load:** add your files to your own list. Git joins it (and `tests/tour.json`) by itself when two chats have added lines; `node tests/list-check.js` after a merge says whether all is well. A part owns the files on its list, `assets/<part>/`, `tools/<part>/`, `tests/<part>…`, `js/es/<part>.js` (Spanish) and `credits/<part>.md`. Section 8 has the few files that stand on somebody else's list.

**When things load.** The title comes after about **9.5 MB** on every quality (measured with `tools/screens/load.js`; the loading bar's `kb` in `index.html` is a little less than that number), people and cars (4 MB) while it is up. 4.2 MB of it are the city's 357 scripts, 262 of them landmarks. Bring it down, not up: everything new comes after the title unless the first picture can't do without it.

- `load()` of a system is waited for before the title. Keep it for what the first street needs, and small.
- `RP.sys.soon(name, fn)`: what play needs from its first moment and the title doesn't: the first people and cars. It starts when the title's own files are in, and `Game.go` lets nobody into the city before `RP.sys.all()` is through (somebody quick reads "People and cars"). So at the title `RP.Chars` and `RP.Cars` may still have no bodies: `RP.Cars.add` gives null then. `tests/early-check.js`.
- `RP.sys.later(name, fn, rank)`: fetched once the title is up and those are in, one after the other, lowest rank first (50 if you don't say). `RP.sys.need(name)` moves one to the front, `RP.sys.rest()` resolves when all are in. Until it is there your part draws something plain, never nothing, and swaps without a jump.
- `RP.sys.bit(name, fn, most)`: for what you build a little at a time while the player goes on (houses, yards, shop windows, walls, people's bodies). It calls `fn` unless others have had their 3 ms of this picture (6 at 30 pictures a second), and never puts you off for more than `most` pictures in a row (5). So don't call your builder yourself in `frame`, and let one call take 2 ms at the most. `tests/stutter.js` shows who holds up the drive.
- `RP.Sharp` (`js/sharp.js`): how many dots the picture is drawn with. It starts where it was last time and tries itself upwards while pictures come on time (a phone's Low from 1 to 1.7 dots to a point, a computer's from 0.85 to 1, Medium and High never above their own `pr`), down to 0.55 of `pr` when they don't. Never call `setPixelRatio` yourself. `node tests/sharp-check.js` tries it on made-up phones; in tests it is off (`?test&sharp` puts it on).
- **Nothing is worked out before the title that nobody can see there.** The bullet holes are painted after it, a few rows with each picture (`js/scars.js`; all that is left at the first shot). The list of roofs a landmark takes its color from is kept in squares of 64 m (`near64` in landmarks.js).
- **A file that doesn't arrive is asked for again** (`js/again.js`): every `fetch('assets/…')`, in the page and in the workers, waits 0.5 to 16 s between tries, waits out a phone without any connection and cuts a download that hangs. So no code of its own for that, but keep no failed promise in a list for good (a room did, and its door stayed shut). `RP.picture(url)` is the same for an `<img>`, `RP.retry(fn)` for anything else. A worker brings it in with `importScripts`. `tests/lost-check.js` lets every file fail once.
- **The game waits for a street that isn't there yet** (`gap` in js/main.js: under you, or where you will be in 0.7 s): 0.3 s in the picture, then behind the dark with the count of blocks, or "No connection". Before that a dead spot let you drive on over water and through the houses. Tests that step by hand ask for it with `RP.waits`. The font server is not waited for (`#letters` in index.html; `tests/letters-check.js`).
- How it runs on a real phone: Settings, Screen, "How it runs here" (`js/report.js`): pictures a second on foot and in a car, stutters, the slowest places, loading, and whether the browser threw the page out. It stays on the device. `tests/report-check.js`.
- The people's movements are packed (`assets/people/*.pack`, `tools/people/pack.js`): two fifths of the size, not a byte lost.
- People: `RP.Chars.need('nell', 'patrol')` fetches these at once and gives a Promise; anyone spawned earlier is an ordinary New Yorker until their own body arrives.
- The pictures of walls and ground start small (`.low.webp`, 0.7 MB for all 21) and the sharp ones are put in after the title (`js/scans.js`, unpacked in `js/scanwork.js`). Ranks after the title: first cars 0.5 to 0.9, sharp surfaces 0.95, signs 1, rooms 2, everything else later.
- City files carry `?v=` (`VERSION` in `js/city/city.js`, `js/city/roads.js` and the one in `js/city/paint.js`): raise it when a file changes that players may have kept.

**What is easy to get wrong**

- **Back** (Android's key or swipe, a sideways swipe on a Mac) pauses instead of leaving, and goes back one menu; from the pause screen or the title it leaves (`js/page.js`, one extra entry in the browser's history while there is something to go back to). The page can't be zoomed with two fingers: a menu left zoomed in could not be zoomed out again in play. `tests/back-check.js`.
- **On a phone** the talk stands right over the use button: `--uh` on the body is how high that button is (js/hud.js, `useButton`), because a long label takes two or three lines, more often in Spanish. `body.blind` hides the buttons while a cut is black. Full screen and the screen that stays awake: `js/page.js`.
- **The tiles** (`assets/city/t/`) are never exported again as a whole (40 MB in the repo for ever). To put right what the City's tables have wrong about single buildings (material, colour, floors, windows, a tower that is missing), write a line into `tools/city/fixes/<part>.json` and run `tools/city/fixes.py` to look at it; don't commit `assets/city`: the lead runs it when your branch comes in.
- **Lanes and paint** are two files that belong together: after every new `paint.json` from `tools/streets/paint.py` the lead runs `tools/city/lanes.py`, which moves the driving lanes back onto the roadway.
- **One building in two lists**: the list that comes first in `js/list.js` wins, `RP.Landmarks.spared` says what was left out. The same for shop fronts between columns (`RP.Villages.IRON` and `GRAND`: `a, b` the ends, `n` bays, `d` which have doors, `c` the paint, `gap: [[from, to], …]` where the building's own entrance is, so that no pane, sign, awning or table comes there).
- **Walls** (`js/city/facade.js`, `walls.js`) use 15 of the 16 textures a laptop is sure to have. The last one belongs to Shops: ask there and the lead before you add any.
- **A landmark's number** (`js/city/landmarks.js`) is one bit in `uNear`, not a float: read it with `L.HIDE` in a vertex shader (`L.NEARS` declares it) or `L.near`. `L.NOBODY` is the number of nobody. Ids are unique over all files.
- **Far landmarks are drawn lighter by themselves**: every piece of a shell (what one call of the kit adds) is left out once it is thinner than about a pixel and a half. A thin thing that must be seen from afar has to be one long piece, not a hundred short ones. `RP.Landmarks.whole = true` shows everything, to compare.
- **Hand-made walls are solid by themselves** (`js/city/landmarks/walls.js` reads your shell). `walls: false` on a landmark leaves it to you. `k.solid` for steps, porches, columns.
- **No near copies of real brands** on signs, packaging or clothes: a name of our own that fits the street, never one that only changes a letter.

## 8. The parts

Each part is one session with a branch `claude/gb-<part>`. What to do next comes in messages from the lead; after that, keep making your part better: play the game, find what looks or feels worst in it, fix that.

| Part (branch) | Makes | Owns besides its list |
|---|---|---|
| Lead | city data, streaming, collisions, roads, the main loop, the mission runner, saves, places; merges, plays, measures; keeps this file true | `js/city/{facade,walls,far}.js`, `js/city/landmarks.js` together with Landmarks, `tools/{city,looks}/`, `assets/city/` |
| Streets (`streets`) | everything at eye level that isn't a wall, a car, a shop or a person: trees, lamps, signals, signs, subway entrances, stands, paint on the road; what breaks | `js/city/{pool,shapes,trees,furniture,subway,paint,props,fronts,streets}.js` |
| Parks (`parks`) | every park, square and plaza south of 59th, the High Line, the southern third of Central Park, the river parks | `js/city/parks.js`, `js/city/parks/`, `js/city/park.js` |
| Shops (`shops`) | the street floor of every shopping street: signs, windows, goods, awnings, stalls | `js/city/{shopfront,shops}.js`, `tools/{shops,signs}/`, `assets/tex/signs*` |
| Landmarks (`landmarks`) | the landmark kit; midtown west, uptown, the bridges, what lies beyond the map | `landmarks/{parts,towers,midtown,uptown,midwest*,walls}.js`, `js/city/{bridges,beyond}.js` |
| Times Square (`timessquare`) | the screens, theatres and towers round it, 42nd Street | `landmarks/timessquare.js`, `js/city/screens*.js` |
| Midtown East (`mideast`) | Fifth Avenue's east side to the river, 34th to 59th | `landmarks/mideast*.js` |
| Chelsea (`chelsea`) | 14th to 34th, river to river | `landmarks/chelsea*.js` |
| Villages (`villages`) | Canal to 14th; the house kit | `landmarks/village*.js` |
| Downtown (`downtown`) | the Battery to Canal | `landmarks/{fidi,civic,downtown*,bridgefoot}.js` |
| Yards (`yards`) | piers, lots, courts, building sites, bridges and tunnels that are shut, mission sets, the map's edges | `js/city/{yards,edges,play}.js`, `js/sets/` |
| Light (`light`) | sun, sky, night, weather, the ground's materials, the water, the speed of the picture | `js/city/{light,ground,grass,water}.js`, `assets/{sky,tex}/` |
| People (`people`) | bodies, faces, clothes and how they move; the crowd's bodies | `assets/people/` |
| Cars (`cars`) | everything you drive, row or fly: look, handling, damage; what stands parked | `assets/cars/` |
| Street life (`life`) | traffic, walkers, City Patrol, what happens in the street | |
| Action (`action`) | moving, camera, guns, fights, the two leads' switch | |
| Rooms (`rooms`) | every room you can enter and rob | `js/rooms/`, `assets/rooms/` |
| Story (`story`) | the missions, side work, talk, calls | `js/story/`, `js/talk.js`; `js/story/BIBLE.md` is the story |
| Sound (`sound`) | effects, the city's own noise, engines, music, radio | `assets/sound/` |
| Screens (`screens`) | title, HUD, maps, phone, menus, controls, Spanish on the screens | `index.html`, `game.css`, `assets/{screens,map}/` |

MANHATTAN.md says how the map chats work and where their facts come from. Animation of people follows `.claude/skills/character-animation/SKILL.md`.

## 9. Missions as data

`RP.missions.register({...})`, run by `js/missions.js` in the living city (it is never reset for a mission; put your people and things in with `setup`, take them out in `clear`):

```js
RP.missions.register({
  id: 'borrowed-time', num: 1, title: 'Borrowed Time', kind: 'story',      // story | heist | side
  who: 'jonah',                    // mara | jonah | either
  giver: 'odell', at: 'garage',    // where it is picked up: an RP.PLACES id or {x, z}
  needs: [], pay: 400, hours: null, // hours: [22, 5] to be there only at night
  setup: function (mm) {},         // mm is this run's own object: keep your people and flags in it
  clear: function (mm) {},
  steps: [{
    id: 'drive', text: 'Get the car to the garage', sub: 'Hint shown for a few seconds',
    at: { x: 0, z: 0, r: 6 },      // or a function giving one: marked on the maps, the way there is shown
    checkpoint: true,              // try again from here
    enter: function (mm) {},       // the step begins (also when trying again from it: put the world right)
    check: function (mm, dt) { return false; },    // true when it is done
    fail: function (mm) { return null; }           // 'The van is wrecked' when it is lost
  }],
  medals: [{ id: 'clean', text: 'No scratches', test: function (mm) { return true; } }]
});
```

`mm.step` is the number of the step, `RP.Run.time()` the seconds so far. `reward(mm)` instead of `pay` when it depends on how it went. A step with `plan: 'loud'` belongs to `mm.plan === 'loud'` only and is skipped by the others. **A retry begins with a blank `mm`**: `setup`, then `enter` of the checkpoint's step, with the health and guns you had there; what must be remembered across it (which plan was chosen) you keep in your own part of the save. The next open mission is marked on the maps, and E at its place starts it. `tests/play.js` can start any of them: `RP.Run.start('golden-gull', 3)`.
