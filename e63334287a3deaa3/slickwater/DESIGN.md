# Grand Burglary: the plan every part follows

Grand Burglary (folder `slickwater/`, kept so links and saves go on working) is being rebuilt from scratch: an open-world crime caper in a real New York, made from the City's own map data. It is built by several Claude sessions at once, one for each part. This file is what keeps them fitting together: read all of it before you write anything, then the notes for your part at the end.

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

1. **Own your files.** Section 8 says which files are whose. Change only yours. If you need something from another part, or this plan is wrong, ask the lead (send a message to the lead session) and carry on with something else; for a one-line bug in someone else's file, fix it and tell the lead.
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

1,100 tiles of 256 m stream in round the player: 58,872 real buildings (position, height, shape and roof from the City's 3D model; form, material and colour from its records: `tools/looks/`), real sidewalks, curbs, crossings and lane paint, and 387,000 street things from the City's own lists. About 1,600 buildings south of 59th Street are made by hand instead (`js/city/landmarks.js`; MANHATTAN.md says who makes which). **The tiles are not made again** for small changes: one export adds 40 MB to the repo for ever.

| Call | What it gives |
|---|---|
| `RP.City.at(x, z)` | the tile there, or null if it isn't in yet |
| `RP.City.on('tile', fn)`, `on('drop', fn)` | told when a tile comes in or goes: `t` has `x0, z0` (its corner), `props`, `txt`, `h`, buildings `bI` (8 bytes each), `bH`, `nb` |
| `RP.City.on('near', fn)`, `on('far', fn)` | a tile is within 230 m and its walls are in, or no longer: the moment to add and drop the boxes of your own solid things |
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
- **Give every material you patch its own `customProgramCacheKey`.** three.js shares one compiled shader between materials whose patch text looks the same, and then one of them draws nonsense. This has already cost us an afternoon.
- **Sun, sky and haze are done for you.** Any lit material with fog on gets the whole city's sun shadows, the dimmer sky light at the bottom of a street and the haze (`js/city/light.js`, `js/sky.js` patch three's own shader chunks). Don't add lights: there is one sun, one sky, and a small fixed pool of point lights in `RP.FX.light`. Things that glow use emissive colour times `RP.night` (0 by day, 1 at night; a shared uniform `RP.nightU`).
- `RP.windU` (a clock for wind; every plant, flag and awning uses it), `RP.wetU` (0 dry to 1 soaked; scripts read `RP.Weather.wet`), `RP.R.qname` (`low`, `medium`, `high`), `RP.R.q` (its numbers).
- **Many of a thing is one draw call:** `InstancedMesh`, merged geometry, texture arrays. Three or four levels of detail, swapped by distance with a little overlap so nothing flickers on the line, and nothing pops into view closer than 60 m.
- **Electric light is done for you too** (`js/night.js`): the street lamps, open shops, headlights and the like are painted into a picture of the ground round the player, and every lit material with fog on reads it. Never add a light for a lamp. Things that move ask for theirs **every frame**: `RP.Night.beam(x, y, z, dx, dz, reach, spread, r, g, b)` (headlights, a torch) and `RP.Night.spot(x, y, z, radius, r, g, b)` (a flash, a fire, a siren); 1 is as bright as under a street lamp, at most 96 at once, within about 90 m. A street lamp's model must put its head where the light comes from: `RP.Night.HEAD[v1]` gives how far it reaches over the road and how high it hangs, in metres. `RP.night` (0 to 1) says how much night it is, `RP.Night.on` how many street lamps are on, `RP.Night.k` how strongly electric light shows: use the last for a glowing lens or a lit sign.
- For the lens of a head or tail light, a traffic signal and the like: `RP.Night.glow(x, y, z, size, r, g, b)`, every frame (size 1 is a street lamp, at most 256). It draws the glow and, when it rains, its streak on the wet street; it lights nothing.
- **Where a wall's floors and windows are** (`js/city/facade.js`; anything built onto a front has to work it out the same way). `fh` is the tile's floor height, `gh` the street floor's, `H` the wall's top without its parapet. Floors are stretched to fill the wall: `f = (H - gh) / max(1, floor((H - gh) / fh + 0.5))`, used in place of `fh` if it lies between `0.85 fh` and `1.18 fh`. Floor `n` starts at `gh + n * f`. Bays: `edge = min(style.edge, 0.12 L)`, `floor((L - 2 edge) / bay + 0.5)` of them, all equally wide.
- **Weather** (`js/weather.js`): `RP.Weather.set(name, seconds)` (`clear`, `cloudy`, `fog`, `rain`, `storm`) holds one, for a mission; **call `RP.Weather.free()` when the mission ends**, or it stays for good. Left alone it changes every four game hours by a plan that is the same in every game. Read `RP.Weather.rain` (how hard it falls, 0 to 1), `.wet` (`RP.wetU` in shaders), `.wind` (m/s, x and z). Event `lightning` gives `{ d, delay }`: metres away and seconds until the thunder is heard. Rain is not drawn below a roof or in a room of `RP.map.rooms`.
- Shadows close to the player come from a 34 m map (`castShadow`, or a light stand-in on layer 2); everything further away is lit by the city's own shadow picture (`js/city/light.js`, on every quality), which only knows buildings. The sun moves, in steps of a tenth of a degree, and both follow it: never bake a shadow or a time of day into anything. `RP.R.sunDir` is the sun, or the moon at night.
- The sky is computed, clouds included (`js/sky.js`); there is no reflection map. `skyAt(dir, lod)` and `skyLight(normal)` give what it mirrors and how it lights, and every standard material already uses both. Brightness follows an eye that gets used to the dark (`RP.Sky.X`), so judge your colours at several hours, not one.

**What each part may cost** on Medium in a busy street (draw calls / thousand triangles / MB to download). Low is a third of it, High up to double.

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

## 6. Checking your work

There is no graphics card in these containers: pictures come from a software renderer at about 10 a second, so use it for how things look and whether they work, and judge speed by draw calls, triangles, overdraw and milliseconds of script (`performance.now()` round your own code), not by frame rate.

```
python3 -m http.server 8971                      # in the repo's root, once
W=1120 H=630 node e63334287a3deaa3/slickwater/tests/shot.js "q=medium&reach=300" /tmp/shots/a_ "vill:-549,1.7,3164,-129,4"
```

- `tests/shot.js` takes pictures anywhere in the city through `tests/fly.html` (its comments list the options: quality, hour, weather, which parts to load). It runs every system's `load`, `init` and `frame`, so what you registered with `RP.sys.add` shows there, and it prints draw calls and triangles; without `test=1` it also shows each system's milliseconds (`RP.sys.cost()`). Its yaw is the camera's own, in degrees: 0 looks uptown, 90 east. Good street spots, as `x, z, yaw`: Village −549, 3164, −129 · SoHo 58, 4088, −21 · FiDi 500, 5908, −90 · Brooklyn Heights 2367, 6340, 171 · Upper West Side −900, −2997, −90 · East Village 1400, 3314, 90 · Lower East Side 1542, 4295, −7 · Dumbo 2531, 5451, 151 · West 54th Street 300, −723, −90 · Chelsea −700, 1916, −90 · Times Square 0, 20, 0. From the air: `240,330,1290,0,-60` and, with `reach=900`, `300,420,1500,-10,-22`.
- Make your own page `tests/<part>.html` for the thing you're building (a person on a turntable, a car on a skid pad, a room), with `window.__ready` and `window.__go`, so `PAGE=<part>.html node tests/shot.js …` can photograph it. Then look at it in the city as well.
- **The game itself: `node tests/play.js tests/smoke.js`** starts it, walks, runs, shoots, takes a car, drives, saves and goes on, in 40 seconds, and prints anything that broke. Run it before every push. `tests/play.js` runs any script of yours the same way (its comments say how: size, touch, quality, Spanish, pictures); in the page `window.__RP__` starts, steps, presses, moves, looks and tells the state.
- `tests/bump-check.js` (walls, roofs, bridges), `tests/roads-check.js` (streets and ways). Write one for each thing of yours that must keep working: `tests/<part>-check.js`, under a minute, says what it checked and exits with 1 when something is wrong.
- Run things side by side when they don't depend on each other, but no more than four at once.

## 7. The files

`index.html` is the page and its markup, `game.css` its styles. `js/list.js` is the list of scripts, one line for each part: add your files to your own line.

```
js/list.js                                        everyone: your own line
js/core.js sys.js main.js missions.js world.js places.js stand.js   lead: names, numbers, saves · systems · loop · running missions · collisions · places · stand-ins
js/city/city.js worker.js collide.js roads.js     lead: streaming · unpacking · walls to bump into · the street network
js/city/light.js facade.js ground.js grass.js water.js     light: sun and shade over the city · building fronts · roads and paving · the rivers
js/city/trees.js props.js fronts.js park.js       streets
js/city/landmarks.js landmarks/ bridges.js far.js screens.js   landmarks
js/render.js sky.js scans.js clock.js weather.js night.js      light
js/chars.js anim.js crowd.js ragdoll.js faces.js  people
js/cars.js vehicles.js parked.js                  cars
js/player.js camera.js weapons.js gunmodels.js combat.js ai.js items.js fx.js tex.js switch.js   action
js/traffic.js peds.js police.js                   street life
js/rooms.js rooms/                                rooms
js/city/yards.js sets.js sets/                    yards
js/story/ talk.js                                 story
index.html game.css js/hud.js map.js phone.js input.js gps.js menu.js   screens
js/audio.js music.js radio.js                     sound
js/es/<part>.js · credits/<part>.md · tools/<part>/ · tests/<part>…   each part its own
assets/city assets/tex                            lead and light · assets/<part>/ each part its own
```

## 8. The parts

Each part is one session. Go in the order given and hand over each step as it works. After that, keep making your part better: play the game, find what looks or feels worst in it, fix that.

### Lead (map data, the loop, putting it together)
Streaming, collisions, roads, the main loop, the mission runner, saves, places, README. Merges the parts into one game, plays it, tells each part what to fix, keeps this file true, and in the end compares the result with Agent 00X and WWII: Frontline and carries the best of each across.

### 1. Streets (everything at eye level that isn't a wall, a car or a person)
**Now:** the tiles say where every tree, lamp, hydrant and water tank is; nothing draws them, so streets look empty and parks are flat green. `js/city/trees.js` is a straight copy of Agent 00X's plants (Mediterranean kinds; its leaf pictures, crown builder, wind and shading are good, its placement code builds one fixed list and must become per-tile).
**Do, in order:**
1. `trees.js`: New York's street trees from the real census: London plane, honey locust, callery pear, pin oak, ginkgo, cherry and their like (`v1` 0 to 5, `v2` the real trunk width, which sets the size). Limbs, bark (planes have that patchy bark), full crowns lit as one soft volume with light coming through the leaves, wind, near, middle and far shapes that fade into each other and are never bare in the distance. Tree pits with earth, iron guards, some with flowers.
2. `props.js`: hydrants, lamps (cobra heads on avenues, Bishop's Crook in the old districts), baskets, newsstands, bus shelters, subway entrances (stairs, railings, green globes, the real routes and stop name from `t.txt`), mailboxes, rubbish bags, newspaper boxes, meters, racks with bikes, benches, planters, kiosks, street signs with the real street names (`RP.Roads`), traffic signals that follow `RP.Roads.signal`, stop signs, steam stacks, scaffolding sheds, food carts, dining sheds; on the roofs water tanks, cooling towers, vents, units, dishes. True sizes: `research/craft.md` has them.
3. Things break: `RP.Props.hit(x, z, r, speed)` for cars and bullets. A hydrant sprays, baskets and bags fly, shelter glass shatters, a lamp falls over at speed. Emit `broke`.
4. `fronts.js`: real shapes on the fronts near you (within about 60 m): fire escapes, stoops with railings, awnings, cornices, window units, canopies, shop doors and roll-down shutters. The facade shader draws flat stand-ins of the first four; they must line up and swap without a jump.
5. `park.js`: Central Park as a wood you can get lost in (undergrowth, grass close by, schist outcrops, lamps, the paths and lakes already in the tiles) and the smaller squares.
**Owns:** `js/city/{trees,props,fronts,park}.js`, `assets/streets/`. **Skills:** realistic-trees-and-foliage, realistic-grass, game-3d-buildings-and-lighting, interiors-props-and-clutter, game-models.

### 2. Landmarks (what makes it New York from any distance)
**Now:** every building is there at its true size and place with a generic front. The bridges have decks in the data but no towers or cables. Past the streamed tiles there is only haze.
**Do, in order:**
1. The skyline of the real city is done (`js/city/far.js`, `assets/city/far.bin`: every building beyond the tiles, less what `RP.City.cut` leaves out). Yours: what lies beyond the map, New Jersey with the Jersey City towers, Harlem and the Bronx, Queens and Brooklyn, as low cheap shapes, so there is a city on every horizon.
2. The great ones, near and far, each clearly itself: Empire State, Chrysler, One World Trade, Rockefeller Center, Flatiron, Grand Central, the Public Library (its own lions), St Patrick's, MetLife, the UN, Madison Square Garden (under its own name for a hall), the Vessel's site as an invented thing, the High Line, Washington Square Arch, Woolworth, City Hall, the Stock Exchange and Federal Hall, the Oculus, the Guggenheim, the Met, Natural History, Columbus Circle, Lincoln Center, the Intrepid as an invented carrier, South Street Seaport, the Statue of Liberty, and Hale Meridian (our own super-tall on 57th Street).
3. `bridges.js`: Brooklyn, Manhattan, Williamsburg and Queensboro, with towers, cables, walkways and rails you can drive and walk across (the lead's deck strips give the road and its height); the FDR and West Side viaducts.
4. `screens.js`: Times Square: animated screens on the real building fronts, dozens of them, all for invented companies and shows, a few with news about what you've done; theatre signs, the red steps, neon elsewhere in town.
**Owns:** `js/city/{landmarks,bridges,far,screens}.js`, `js/city/landmarks/`, `assets/landmarks/`, `tools/landmarks/`. **Skills:** web-3d-building-map, game-3d-buildings-and-lighting, photoreal-materials-and-pipeline, game-models.

### 3. Light (graphics as a whole)
**Now:** a running day with a computed sky and clouds, sun shadows from a city-wide height picture that follow the sun, contact shading, bloom, film curve); a facade shader with recessed windows, blinds, rooms behind the glass and 27 building styles; scanned brick, stone, asphalt and paving. Known weak spots: night is nearly black, plain curtain walls are nearly blank, plaza paving is blotchy, glass towers look the same as each other.
**Do, in order:**
1. `clock.js` and the sky: a day that runs (48 minutes), with the sun where it really is over Manhattan in the second week of July (when it sets at the end of the numbered streets), through dawn, noon, golden hour, dusk and night, without a jump; `RP.night`, `RP.Clock.h`.
2. **Done.** Night: lit windows that go on and off building by building, street lamps that light the ground, walls, cars and people (painted into a light picture round the player, not real lights), shop windows spilling on the sidewalk, headlights, glow in the haze, a dark sky with the city's own glow. Night has to be beautiful **and** readable.
3. **Done.** `weather.js`: clear, cloudy, fog, rain (streaks, splashes, wet and mirrored streets, puddles in the gutters, drips under ledges), a thunderstorm. `RP.Weather.set(name, seconds)`.
4. **Done for the ground. The walls (`facade.js`) are the lead's now (MANHATTAN.md); telling the glass towers apart is offered to the lead in commit 7afc7c15.** **Lawns:** `grass.js` draws real blades round the camera (one draw call, Medium 8 m, High 12 m, Low none) wherever `RP.City.kind` is 4; bare trodden spots come from `worn()` in `ground.js`, which both read, so change it there. The blades write no depth: contact shading would blacken them. **Paving:** `assets/tex/paving.png` (made by `tools/tex/paving.py`, which lists the streets and districts; south of 59th Street only) says where the road is Belgian block, how worn each block's asphalt is (the City's own ratings), what the sidewalk is made of and which way the street runs; `ground.js` reads it. **Depth first:** nearby landmarks are drawn twice, like the walls (`RP.CityLight.first`): a third off the frame at Times Square; the screens are drawn before what is behind them. **Screens in the wet:** `RP.CityLight.shine` picks the sixteen pieces of screen that matter most to you; the ground's mirrored ray meets them (`SCREENS`) and shows their picture, blurred. **Gutters:** `RP.Ground.gutters` keeps a picture of how far the road round the camera is from the nearest kerb (from `RP.City.kind`); silt, leaves and rainwater lie by it. Lots and piers are poured concrete, partly asphalted. **Bridges and tops at night:** `night.js` lists the bridges' lamps itself (`bridges()`, from `RP.Bridges.list`, at the places `bridges.js` builds them: change both together) and finds every roof above 120 m and every spire once at dusk for its red light (`redFind`, 1 ms a frame). **Loading picture:** `load.webp` is the game itself; how it was taken stands in `index.html`. **Water at night:** every lamp within 100 m of a river throws a long broken streak on it (`night.js`, `seaInit`; the waves are `RP.Sea.SLOPE`, shared with `water.js`), and the river mirrors lit windows up to about 480 m off on Medium. Clear air hides 18% of what is 1 km away. Fronts and ground: go through all 27 styles and make each look like the real thing from 2 m and from 200 m; glass that mirrors the street; less repetition; signs, dirt, stains.
5. **Under way: walls and sky shade each pixel once, Low has smooth edges, the far city has streets, parks and lamps; rain darkens and shines cars, people and props through the shared light code (`uNK.z`; a material with `MIRROR_N` does its own); mirrored outlines in wet roads and the grade are left.** The picture as a whole: exposure, grading, reflections on cars and wet streets, smooth edges, no shimmer; and the speed of all of it on built-in graphics. Low must still look like New York.
**Owns:** `js/{render,sky,scans,clock,weather,night}.js`, `js/city/{light,facade,ground,water}.js`, `assets/{sky,tex}/`, `tools/{tex,signs}/`. **Skills:** cinematic-lighting-and-grading, weather-sky-and-atmosphere, rain-and-night-missions, photoreal-materials-and-pipeline, game-render-performance.

### 4. People (avatars and how they move)
**Now:** Agent 00X's seventeen people (Microsoft Rocketbox, MIT) with an 80-clip motion library, a layered animation system (legs, upper body, aim, feet that stay put, hands that hold), ragdolls. Good bodies and motion; faces, hair, skin and cloth are ten years old, and there are far too few of them for a city.
**Do, in order:**
1. The two leads and the cast in section 1, then City Patrol, Bastion guards, robbers, and at least forty different New Yorkers of every age (adults only), size, colour and job. Free and re-usable sources only (Rocketbox has 115 people; also look at MakeHuman/MPFB and CC0 scans): pick what looks most human, and say honestly how it compares.
2. Skin, eyes, hair and cloth that hold up at 1.5 m in a talking shot: skin that lets light through, wet eyes with a proper highlight, hair in cards rather than a helmet, real folds and weave from normal maps, no plastic shine. Faces that move: blinking, glances, the mouth when they talk (`actor.say`), a few moods.
3. The crowd: 70 or more people in view. About 20 near ones in full, the rest instanced with baked walks (`RP.Crowd`), nobody the same twice in view, a swap you can't see.
4. Motion: starts, stops and turns with weight, leaning on walls, sitting on stoops, phones, bags, coffee, umbrellas in rain, hailing a cab, carrying loot, driving, getting in and out of cars, climbing, masks on and off. Reactions: startled, dive, run, hands up, film with a phone.
5. Clothes: `actor.wear(...)` for the wardrobe, masks and disguises.
**Owns:** `js/{chars,anim,crowd,ragdoll,faces}.js`, `assets/people/`, `tools/people/`. Keep the actor calls at the top of `chars.js` working: everyone uses them. **Skills:** realistic-game-characters, threejs-skinned-characters, realistic-faces-skin-and-hair, clothing-and-tactical-gear, realistic-locomotion-animation, ragdolls-and-hit-reactions.

### 5. Cars (what drives, how it looks, how it feels)
**Now:** Agent 00X's code-made cars: a real car-body builder (smooth skins, panel gaps, clear coat, glass, interiors) with three small Italian cars, and simple arcade handling.
**Do, in order:**
1. The New York fleet, all invented makes: modern saloon, hatchback, small and large SUV, the yellow cab (saloon and SUV), black car, pickup, minivan, sports car, muscle car, cargo van, box truck, city bus, rubbish truck, City Patrol saloon and SUV with light bars, ambulance, fire engine, food truck, motorbike, delivery e-bike. Each believable at arm's length, with the driver visible inside, working lights, number plates (invented), dirt; four levels of detail; the far ones instanced (`RP.Cars.pool`).
2. Handling with the research numbers: side grip that peaks near 22° of slip, forgiving slides, weight on the springs, each car with its own character, curbs that bump, wet roads that slide, a camera that breathes with speed. Forgiving first, then deep. Three input kinds.
3. Damage: dents that show where you hit it, glass, lights, bumpers, tyres; smoke, then it stops (a car catches fire and burns out; no chain of explosions). `crash` events.
4. `parked.js`: the 90,000 parked cars in the tiles, drawn in pools; any of them can be taken (a short lock-pick or window), and then it is a real one. Yours come back at the garage. Boot space for loot.
5. Driving for others: `v.ctl = { throttle, steer, brake, hand }`, so traffic and police drive the same cars you do.
6. Later: a boat, a helicopter.
**Owns:** `js/{cars,vehicles,parked}.js`, `assets/cars/`, `tools/cars/`. **Skills:** ground-vehicles, vehicle-handling, game-models, photoreal-materials-and-pipeline, physics-tuning.

### 6. Rooms (going inside)
**Now:** nothing of ours. Agent 00X's `rooms.js`, `houses.js`, `openings.js` and `mapkit.js` show how that game builds rooms, doors and furniture.
**Do, in order:**
1. A room kit and the way in: you walk through the door of a real building on the real street, without a loading screen; the room is lit by its windows and lamps, solid, and closes again behind you. (The street front opens where your door is: agree with the lead how to cut it.)
2. The hideout: Odell's garage in Dumbo, with a workshop, the planning table, beds, a wardrobe and room for four cars. Then Nell's diner.
3. Places to rob, each a small level with more than one way in and working parts (cases that break, tills, cameras, alarms, a safe): a corner shop, a jeweller's, a bank with a vault, an art gallery, a penthouse, an auction house, a warehouse on the piers, an office floor in Hale Meridian, a subway station with a platform.
4. Shops you can use: clothes, a barber, a hardware shop (tools and weapons under the counter), a car body shop, food.
5. The same kit dressed several ways, so there are dozens of doors that open.
**Owns:** `js/rooms.js`, `js/rooms/`, `assets/rooms/`, `tools/rooms/`. **Skills:** interiors-props-and-clutter, shooter-level-design, game-3d-buildings-and-lighting, photoreal-materials-and-pipeline.

### 7. Sound
**Now:** Agent 00X's sounds, all synthesised, and one tune in three moods; the first version's three radio stations in `old/js/music.js`.
**Do, in order:**
1. Real recordings where they're free to use (CC0 or public domain), layered and varied: guns with a crack, a body and a street or indoor tail; footsteps by surface; doors, glass, metal, cloth; crashes.
2. New York itself: a bed for each district and hour (traffic hum, horns far away, sirens that pass, subway under a grating, pigeons, a park, the river, rain), closer when you're near it, quieter indoors.
3. Engines that follow the revs, for each kind of car; tyres, wind, road; traffic that passes with the right pitch.
4. `radio.js`: at least six stations of our own music in different styles, with invented hosts and adverts, that carry on where they were; and a score for sneaking, for the chase and for the job that follows what is happening.
5. The mix: speech first, quiet moments quiet, a limiter, everything placed in space, all of it cheap on a phone.
**Owns:** `js/{audio,music,radio}.js`, `assets/sound/`, `tools/sound/`. Keep the calls `audio.js` has now. **Skills:** game-audio, audio-design, battlefield-audio.

### 8. Story (missions, side work, talk)
**Now:** the first version's eight small jobs (`old/js/missions/`), and Agent 00X's mission format.
**Do, in order:**
1. `story/BIBLE.md`: the story from start to finish in our own words, the people in section 1, about sixteen story missions of which four are proper heists (scout, choose loud, clever or quiet, prepare, do it, get out), the side work, and what each mission teaches or changes. The first eight carry on the first version's jobs (`borrowed-time, lunch-rush, wedding-cake, slow-tail, golden-gull, shopping-list, keep-it-running, evidence`) with the same ids and names. (Progress starts afresh, in `RP.save.story`; the first version's stays where it is.)
2. `talk.js`: people talking in the car, in the street and in close shots: lines with a speaker, a mood and timing, interruptions, choices, subtitles, and a voice if there is one.
3. The missions as code in the format of section 9, with a check for every step that a script can play from start to finish. In a car and in trouble within two minutes of the first start. Eight to twelve minutes each, a checkpoint after every drive and every step, no following slowly, no instant failure for being seen, more than one way to do the big ones, medals for doing them well.
4. Side work that never runs out: hold up a corner shop, car orders for Odell, cab fares, deliveries, races, burglaries of real homes by night, bounty jobs for Nell, collectables that show off the city.
5. Phone calls, messages and news that react to what you've done.
**Owns:** `js/story/`, `js/talk.js`, `assets/story/`. **Skills:** missions-and-scripted-moments, dialogue-systems, level-design, game-docs.

### 9. Action (moving, guns, fights)
**Now:** Agent 00X's player, camera, weapons, guards, items and effects run in the real city: walk 3.9 m/s, sprint 6.6, cover, vault, climb, roll, takedowns, fists; aim and fire work. They were made for a small sunny town and one man in a suit. Nobody has tuned them for New York's streets, alleys, stairs, crowds and cars, and nobody has switched people yet.
**Do, in order:**
1. **Moving and the camera** with the research numbers: weight in starts, stops and turns; answers at once; nothing to fight in a doorway, an alley, a stairwell or beside a wall; shoulder swap; the camera never inside a wall, a car or a person. Stairs, curbs, railings, car bonnets, swimming and climbing out of the river (the quay is about 2 m above the water).
2. **Guns** (`weapons, gunmodels, combat, fx`): study WWII: Frontline (`../ironveil/`), the site's best gun feel, and Agent 00X's newest aim assist, and take the best of both. A pistol, a silenced pistol, a revolver, a pump and a sawn-off shotgun, a compact and a full machine pistol, a rifle, a long rifle, plus flash, smoke and a brick to throw, and a taser and a bat; all invented makes. Each has its own kick, spread, sound, flash, casings, reload you can see, and a real model at arm's length. They hit where you aim; hit marks, near misses, aim help on pad and touch.
3. **Fights:** guards and robbers who see, hear, warn, talk to each other, take cover behind the real city's cars, stoops and corners, flank, throw, fall back, give up and run. Three kinds of guard and two of robber. They miss first, then get better, and never shoot you in the back without a word. Hits from different sides look different.
4. **Without shooting:** melee with weight, grabs, disarms, takedowns from behind, hands up when you point a gun at somebody, tying, whistles and thrown coins, carrying a loot bag (`player.load`).
5. **Two people** (`switch.js`, `RP.Switch`): play Mara or Jonah, change in the street in under two seconds (the picture pulls up and comes down on the other one), each with their own health, guns and one thing the other can't do (Mara: quieter, climbs faster, picks locks quicker; Jonah: hits harder, carries more, a moment of slow time at the wheel). The other one helps in a fight when they're there.
6. **What stays:** bullet holes by material, broken glass that falls, dust, sparks, smoke, casings on the ground, tyres that burst; cheap on Low.
**Owns:** `js/{player,camera,weapons,gunmodels,combat,ai,items,fx,tex,switch}.js`, `assets/action/`, `tools/action/`. **Skills:** gunplay-and-ballistics, shooter-enemy-ai, tactical-fps-movement, camera-systems, game-3d-movement-and-camera, game-feel, realistic-weapons-and-aircraft, destruction-and-bullet-damage, explosions-smoke-and-fire, war-game-series.

### 10. Street life (traffic, crowds, City Patrol)
**Now:** `js/stand.js` puts up to twelve parked cars and nine walkers near you. `RP.Roads` knows every lane, junction, light and one-way street. The first version's traffic, people and Harbor Patrol are in `old/js/` (`traffic.js, peds.js, police.js`); the People chat builds the instanced crowd (`RP.Crowd`), the Cars chat the fleet and `v.ctl`.
**Do, in order:**
1. **`traffic.js`:** 25 to 45 moving cars round you on Medium (12 on Low), a third of them yellow cabs in midtown and few in the back streets; they keep lanes, gaps and speed, stop at lights and stop signs, give way when turning, let people cross, change lanes round a double-parked van, use the bridges, never stand locked for ever. Horns, cabs that pull over, buses on the avenues, sirens that make cars pull aside. They react to you: brake, swerve, honk, get out and shout, drive off in fright. They appear and go where you can't see it, never closer than about 90 m in view. Cheap: no physics beyond 80 m.
2. **`peds.js`:** 70 or more in view in a busy place (dense in midtown by day, thin in back streets by night: a number for each district and hour), who walk to places, wait at crossings and use the `walk` signal, stop at windows, talk in pairs, sit, wait for the bus, hail cabs, walk dogs, film. They look, then act, 0.1 to 0.6 s late: dive out of the way, cower, run, call it in, film from behind a car. Never killed: knocked down, they get up and give you a piece of their mind.
3. **`police.js`, City Patrol on clues:** a crime counts when somebody saw or heard it and has had time to call it in (stop the caller and nobody knows). What they know is a list: a face, clothes, a car (kind and colour, then its plate), a weapon, last seen where. Five levels of force. They search where you were last seen, in a widening area shown on the small map; what they see again is confirmed; change clothes, car or colour out of sight and that clue is dead. Chases with patterns of their own (follow, box in, block a junction ahead, spike strip, later a helicopter with a light), close, and always with a way out. Arrest when you stop or are down: you lose the loot and some money, never your guns for good. Officers can be shaken off, knocked out and fought off, never executed. Fair and readable first.
4. **Districts with a feel:** what walks and drives past in the Village, Midtown, Chinatown, Wall Street, the Upper East Side, Brooklyn; morning and evening rush, Sunday, 3 a.m.
5. **Small things that happen:** a robbery you can stop or join, a street musician, a broken-down cab, an argument, a chase that isn't about you, film crew, a purse snatcher. At least twelve, never the same twice in ten minutes.
**Owns:** `js/{traffic,peds,police,events}.js`, `assets/life/`. **Skills:** traffic-and-crowds, game-ai, ai-behavior-trees-utility-ai, shooter-enemy-ai, open-world-game.

### 11. Screens (HUD, map, phone, menus, controls)
**Now:** Agent 00X's HUD, menus and controls with new colours (`index.html`, `game.css`), and a small map painted from `assets/city/map.png` and the real streets (`js/stand.js`: `map0`), with no way to the goal on it. It works; it looks like somebody else's game.
**Do, in order:**
1. **One look of our own** for title, HUD, map, phone and menus: New York at dusk, confident, quiet, readable; a wordmark for GRAND BURGLARY. Write it down in `assets/screens/STYLE.md`, then use it everywhere.
2. **The HUD** says little until it matters: health and armour round the small map, weapon and rounds, what City Patrol knows about you (level, and the clues that are still alive as small pictures), prompts, the objective, talk with the speaker's name, choices, meters. Everything can be made larger, and off.
3. **The way there:** the small map with real streets, names and the route from `RP.Roads.route` (it turns with you, zooms out with speed), marks at its edge, and marks and arrows in the street itself; the big map with street names, districts, places, jobs, shops, a mark of your own and the way to it; mouse, pad and fingers.
4. **The phone** (up on `T` or the d-pad): contacts, messages, jobs, map, camera with pictures you can keep, news, music, the bank, settings. It comes up from the corner in the player's hand and the city goes on.
5. **Menus:** title, pause, settings (every one that matters, for each kind of control), saves, jobs done with medals, wardrobe, shop and garage screens, the weapon wheel, the switch wheel (Mara and Jonah).
6. **Controls:** keyboard and mouse, gamepad with aim help and vibration, touch sideways and upright with nothing overlapping, all of them changeable; hints in the first ten minutes that go away once you've done it.
7. **Spanish** for every word on the screens, and that it fits; readable colours, big text, subtitles with a background, no flashing.
**Owns:** `index.html`, `game.css`, `js/{hud,map,phone,input,gps,menu}.js`, `assets/screens/`; the menus' code in `js/main.js` moves to `menu.js` (agree with the lead when). **Skills:** shooter-hud-and-menus, game-hud-and-feel, game-ui-graphic-design, game-ui-ux, input-systems, ascoding-art-direction.

### 12. Yards (piers, lots, courts, building sites, mission sets, the edges of the map)
**Now:** the ground says what every bit of land is (lot, parking, pier, court, playground, pool, dirt), but nothing stands on it: piers and lots are bare concrete, car parks have no lines or booths, courts no nets. The first mission starts in a car pound on Pier 36 that is an empty slab. And the map simply stops at its north, east and south edges.
**Do, in order:**
1. **The pound on Pier 36**, because it's the first thing anybody sees (`js/story/BIBLE.md`, section 4, and `js/story/m01.js`): a chain-link fence that a car goes through, a gate that closes, a booth, rows of towed cars, tyres, floodlights, a tow truck, a sign. Working parts: `RP.Sets.get('pound')`, events `broke`.
2. **`yards.js`:** fills lots, car parks, piers and building sites near you, each kind by its own rules and never the same twice, from the tiles' ground classes, the buildings round it and a seed: fences and gates, painted bays and booths, dumpsters, pallets, containers, vans, generators, weeds, murals of our own, water-front railings, bollards, cranes, scaffolds, hoardings with peepholes. Things to drive through, jump on and hide behind, with their boxes (`near`, `far`).
3. **Play:** basketball courts with hoops, handball walls, playgrounds, pools, running tracks, ball fields, dog runs, chess tables.
4. **The edges:** where the land is cut off, a reason to turn round that a New Yorker would believe (a closed bridge ramp, road works, a police line, a tunnel mouth with a barrier) at every street that leaves the map, something behind it that looks like more city (agree with Landmarks), and in the river a current that brings you back.
5. **Sets for the other missions** as the Story chat asks for them (each named in `js/story/*.js` by `K.spot` or by place): the yard on Pier 36 in Slow Tail, the Navy Yard, the car wash on Allen Street, the wedding under Washington Arch, the street outside the auction house, roofs with a way across.
**Owns:** `js/city/yards.js`, `js/sets.js`, `js/sets/`, `assets/yards/`, `tools/yards/`. **Skills:** shooter-level-design, interiors-props-and-clutter, game-models, dusty-weathered-surfaces, destruction-and-bullet-damage.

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
