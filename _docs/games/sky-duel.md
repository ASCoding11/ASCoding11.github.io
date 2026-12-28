# Sky Duel

`e63334287a3deaa3/sky-duel/` · [All notes](../../README.md)

Sky Duel (Back Room), an original arcade dogfighting game for up to 8 planes (three.js r128 with `../autores.js` and
`../modelkit.js`; the game is in `index.html`, the planes, missiles, rings and wreckage are built in `airframes.js`
and the land, water, sky, clouds, trees, cabins and boats in `landscape.js`, both looks only; everything is drawn
and synthesised in code).

**Modes:** Duel (1v1), free-for-all and 2v2 (Blue vs Orange), first to the kill target (5 to 20) or most kills when
the clock runs out; solo against bots, or online. **The map** is one height function (`terrainRaw`, whole-number
hash noise so every browser builds the same land) sampled on a 150 × 150 grid over 6 km: green hills, lakes and
sharp peaks in the west, a red-rock plateau cut by canyons in the east (`CANYONS` are the centre lines), a ring of
mountains round it, and clouds you can fly through (the screen whites out inside one). `terrainH` reads the same two
triangles per grid square that the mesh draws, so what you see is what you hit. Past `ARENA_R` a pilot gets 8
seconds to turn back.

**Flight** (`stepPlane`) is deliberately simple: a plane is a heading, a pitch (kept within ±75°, so no loops) and a
bank; it steers toward an aim direction at a turn rate that falls as speed rises, climbing costs speed, hard turns
cost a little, and under `STALL` the nose drops until it has picked speed back up. Above `CEIL` the engine fades.
Boost drains a meter; a barrel roll (0.8 s, 2.4 s cooldown) slides the plane sideways, makes half the bullets miss
and usually shakes off a missile that is about to arrive. The ground, the water and the canyon walls are always
fatal. All four planes (`PLANE_GEO`: Puffin, Swift, Heron, Dart) fly the same. They are drawn at `PLANE_SIZE` (1.15
× `PLANE_GROW`, which is 1.12 × 1.15: made 12% bigger in November 2026 and 15% more after that), and the bullet hit
sphere `HIT_R` (9 × `PLANE_GROW`, 11.6 m), the spawn shield, the HUD boxes and the Paint Shop pictures (`pvShot`
scales its distances by `PLANE_SIZE`) grew with them, so what you see is what you hit; the cockpit view scales with
it too (`EYE` is in built units). The hit of a bullet is decided only by the browser that fired it, so a page from
before a change in the same room still agrees with everyone (its own bullets just use its older radius), and the
missile fuse, the ground clearance (2.2 m; only the Puffin's wheels hang lower than that) and the camera are
unchanged.

**Weapons:** machine guns that overheat (`HEAT_UP` per shot, jammed until they cool to 35%; since late November 2026
a bullet does 9 hull at 600 m/s, was 6 at 540, because a kill took 12 to 28 s from the first hit; the browser that
fires decides hits and damage, so in a room with an older page each player's bullets do what their own page says),
homing missiles that need the target held within `LOCK_CONE` of the nose for `LOCK_T` seconds (two to start, four at
most, one back every 22 s), flares (a 70% chance to pull away each missile within `FLARE_R`), and rings to fly
through (`PICKS`: green repairs 45 hull, orange two missiles, white two flares; back after 20 s). For `MSL_GRACE` (6
s) after spawning nobody can lock on to you and a missile that reaches you does nothing: like the shield, the
plane's own browser decides it and sends it as flag 64, which older pages ignore (they can still lock and fire, and
the missile then does no damage).

**Spawning** (`spawn`) puts a plane back about a kilometre from the nearest enemy (never under 650 m, never in front
of an enemy's guns, inside the arena, at the fight's height, pointed at it), so the next fight is a couple of
seconds away; with no enemy up it uses the old ring at 1450 m facing the middle.

**Effects** (looks only, each browser draws its own): tracers are camera-facing glowing ribbons (one draw call;
WebGL lines are one pixel wide), muzzle flashes, hit pops, an explosion in layers (`boom`: a flash with one pooled
point light `FLASH`, fireball, smoke, sparks, a shock puff and, for planes, tumbling debris `DEB`), a shot-down
plane falls burning and spinning (`wrecks`, drawn with the airframe instances) and blows up again where it lands
(`groundBurst`: dust, or spray over water), speed streaks past your plane when fast or boosting (`STREAK`, none with
reduced motion or in the cockpit), and the chase camera (17 m above the plane, looking 13 m up) keeps your plane
well below the middle, so the aim point and the target sit clear above it, and drops back a little with speed.
Tracers grow longer with distance (18 to 70 m) so they read as streaks at any range. Sounds go through a compressor;
the guns, hits and explosions are layered, far explosions arrive late (343 m/s) and a close fly-by whooshes.

**HUD:** the ring is the aim, the amber cross is where the guns point, the diamond is the lead marker (where to
shoot so the bullets meet the target); boxes with names, distance and hull on other planes, arrows for the ones off
screen, a lock ring, a radar that turns with the plane, a kill feed and warnings (missile, on your tail, stall, pull
up, turn back, overheated); every enemy within 2.4 km gets an edge arrow (fainter past 1.3 km), only the nearest two
enemies and the target show a name (to the right of the box, so names never pile up in the middle), a hit shows a
white X and a kill a red one, red arcs round the middle point at whoever just hit you (`dmgFrom`), banners are a
short line under the score, so they never cover the fight; at your kill the aim ring, gun cross, lead and target
boxes fade for 0.7 s (`killFade`) with a small camera kick, so the explosion is seen; and the key hint fades after
10 s of flying or once each of its keys has been used (the pause menu brings it back); "Click to take the controls"
also goes once you fly on the keys.

**Bots** (`botThink`, levels in `DIFF`: Rookie, Veteran, Ace) fly the same plane through the same controls: each
frame a bot only chooses where to aim, the throttle and which buttons to press; `avoidGround` looks up to 2.6 s
ahead and pulls up or turns toward lower ground. Veterans and Aces ease the throttle in a turn fight (slower turns
tighter), everyone fires a little further out head-on, after 4 to 9 s in a flat circle a bot zooms up or runs out
and back, and Veterans and Aces break when someone sits on their tail. A plane that has just spawned (missile grace
or shield) is engaged by one bot at most, and in a solo free-for-all only `HUNT_CAP` bots (1 Rookie, 2 Veteran, 3
Ace) hunt the human at once, so the bots fight each other too; solo starts on Rookie until the player picks a level
(`skyduel-slvl`). Bots are flown by the host, so the host's page decides how they fight.

**What bots decide (December 2026):** `botPlan` runs about twice a second and sets `ai.mode`: `repair`, `rearm`, `fight` or
`roam`, with `ai.ring` the ring it is flying to. The choices and their numbers per level (`SB.T`) are a pure block between
`// [BOT CHOICES` and `// BOT CHOICES]`, checked by `node e63334287a3deaa3/sky-duel/tests/bots-check.js`; `DIFF` (aim, turn,
range) is separate. A bot uses only what a player can see: where planes are, who smokes (hull under 45), who just hit it
and which rings are up, never an enemy's missiles or lock.
- **Rings:** `flyable` leaves bots the five they can really get through (0, 2, 4, 6 and 10). The canyon rings and the two
  far out are for people only: bots sent there circled or crashed. `gate` finds the side with the lowest ground to come
  in from, and a trip that takes 20 s or three failed passes is given up for 15 s. If you move a ring, check again
  which ones bots can fly. Only Veterans and Aces top up when nobody is about.
- **Hills and clouds:** `sight` says what is between a bot and its target. Behind a hill it can't shoot or lock and climbs
  to see over; through a cloud it aims worse and can't start a lock.
- **Peaks:** `peakAhead` looks closely along the flight path because the peaks are thin; too steep to climb means round it.
- **Endless circles:** 16 s near an enemy without a hit either way and the bot runs out and comes back. Aces don't do this
  against a person: it made them much deadlier.
All of it runs only in solo play and on the online host; nothing new is sent or saved.

**Controls:** the mouse aims and the plane follows (pointer lock), with rebindable keys through `keybinds.js` (saved
as `keybinds:sky-duel`; the arrow keys and A/D steer without a mouse); on touch screens a stick, a throttle slider
and Roll, Flare, Missile, Boost and Fire buttons, with the radar, feed and score moved so nothing overlaps upright
or sideways. Sideways, the status box and the scores panel (which takes its place while open, `#hud.scores`) stay in
the gap between the throttle and the buttons, and the result's buttons sit beside its title so the table can't push
them off a short screen. Upright, the status box stays in the cockpit view, because the dials end up behind the
controls. Missile without a lock says why for a moment (`noLockT`, touch and controllers), and the key list and Change keys are
hidden on touch.

**Leaving the app on a phone (December 2026):** in solo play, going out of the app opens the pause menu, so a call never costs
a game. Online play never pauses. Solo time (`netNow()`) leaves out every paused moment, so the match clock really stops.

**Controllers** (`PAD`, through [controls.js](../site/controls.md)): the left stick is the touch stick (let go, the plane flies straight on), the right
stick moves the throttle, RT guns, LT boost, A missile, B flare, X next target, LB and RB barrel roll, Y cockpit view, View scores. Invert up/down counts
here too. The mouse is not caught while a controller is in use.

**Online:** rooms under `rooms/vq-<code>` in the Firebase Realtime Database (same project and rules as the other
games), up to 8 people (`MAX_ROOM`), invite links `#vq-<code>`. Quick match uses the public rooms `vq-pub-1` to `4`,
which run free-for-alls by themselves (to 15 kills or 5 minutes, Veteran bots filling to 6, the next match 12 s
after one ends); any other code is a private room with a briefing room where the host picks the mode, kill target,
time, bots and bot level and presses Take off. In a party launch (party.js's room `p` + 6 characters,
`isPartyRoom`/`partyRoom`) the Bots buttons are locked on Off with "No bots in party games", `hostStart` seats only
the people (not even the one bot that normally makes a lone pilot's match two, so a party of one flies alone) and
writes `fill: 0`, and `fixRoster` drops any bot and never puts one in a leaver's place. A duel is for two pilots and
2v2 for four: with more people in the room the host's choice becomes a free-for-all, and someone who joins a full
duel or 2v2 watches until the next match. The shared rules only let a browser write its own node and expect
`n, c, x, z, h, ts`, so everything is in `players/<uid>`: `n` name, `c` colour, `fr` plane, `x y z` position,
`h p r` heading, pitch and bank, `s` speed, `f` flags (1 firing, 2 boosting, 4 rolling, 8 alive, 16 spawn shield, 32
sitting out), `hp`, `k` kills, `d` deaths, `j` join time, `v` format (1), and `ev/e0`…`ev/e31`, a ring of events
with a number `i` that only goes up (`h` hits one of your planes landed, added up per target every 0.1 s; `k` one of
your planes died, and who gets the credit; `m` a missile launched, `c` it lost its target, `x` it blew up; `f` a
flare; `p` a ring taken). The host is the live player with the smallest `j` (a tab that is hidden while hosting
moves itself to the back of the line, and so does one the server has stopped answering or that has just woken up: it
takes a new `j`, drops its own `rs` and `bt`, and counts nobody as host until 1.5 s after it is answered again,
`Net.check`); its node also carries `rs` (the match: `id`, `st` 0 briefing / 1 flying / 2
over, `md` mode, `kl`, `tl`, `lvl`, `fill`, `t0` start time, `sky`, `tm` who is on which team, `bl` which bot seats
are in use, `rev`, `et`, `win`) and `bt` (each bot's position, flags, hull and score). Nodes are sent 10 times a
second and every other plane is drawn from those time-stamped updates with `netsmooth.js`. Each browser decides the
hits of its own bullets and missiles against where it sees the other planes, the browser that owns the plane hit
takes the damage and announces the kill, and the killer's own browser adds the kill to its score, so nobody writes
anyone else's data. A hit counts only for what that weapon does and, for guns, from as far as bullets fly, and shots sent
more than 2.5 s ago (`at` in each event) no longer count. Your kills and losses in the match are kept for the tab
(`skyduel:score` in sessionStorage), so a reload keeps them. The page doesn't leave the room itself when it closes: `netrelay.js` says goodbye, and joins again if the
browser shows the page again (Back and Forward), which then counts as out of touch. A ring taken carries its place in `pi`, because `i` is the
event's own number. If the host leaves, the next in line carries on from the last `rs` it
heard and flies the bots from where they were; a newcomer takes a bot's seat and a bot takes the seat of someone who
left (`fixRoster`). Solo and the dogfight behind the menu run the same code with this browser as the host.

**Saved in this browser:** `skyduel-name`, `-color`, `-frame`, settings and the last room. **Leaderboards:** play
time through `stats.js`, and `kills`, `kdkills`, `deaths` (solo and online), `mkills` (most in a match) and `wins`
(online only, with at least one other person flying); the boards are in `leaderboard.js`.

**Ranked:** online matches move a rating through `../elo.js` (`rateMatch`, called from `endMatch`, once per match:
`id` is the room and `rs.id`): you are rated against every opponent who was still flying at the end (bots count as
1000, teammates and pilots sitting out don't count), by the final standings in a free-for-all (more kills wins, then
fewer losses, equal both is a draw) and by the result in a duel or 2v2. It is only rated with at least one other
real person among those opponents, and only if you flew at least a minute of the match (`RANK_MIN`, from the start
or from when you joined), or were there from the start of one that ended on the kill target (before its clock ran
out); it waits 1.5 s (`RANK_SETTLE`) after the end for the last scores to arrive from the other browsers, redraws
the standings with them (closing the page, Menu or the next match starting before that rates it at once, `settleRank`),
and the host's winner always counts as having beaten you; solo, the menu's dogfight,
leaving early and watching never count. The end screen shows the new rating and the change (or why the match was
unranked) under the standings, as well as elo.js's own pill, and the Elo board comes first among Sky Duel's boards.
The briefing room also shows your current rating after the room code (`BackRoomElo.get()`, "Your rating"), so it's
in view before a match too. Graphics has Pretty and Fast (sharpness, shaders and particle counts at once; how
detailed the planes are and how many trees and clouds there are on the next load); phones start on Fast. Pretty
draws at up to 1.5 pixels per CSS pixel and Fast at 1 (1.25 on phones). Fast lights the land per corner, without
bumps, cloud shadows or anisotropic filtering, and builds plainer planes; in the test browser it cost the same per
frame as the old flat-shaded Fast.

**Drawing (December 2026):** every plane goes through instanced meshes (`PLANE_INST`, one set per airframe: a body,
whose instance colour is the plane's colour; a trim, with engine, struts, wheels, guns and lights in vertex colours;
a top, with the see-through canopy and the pilot; plus `PROP_INST` and `SHIELD_INST`), all missiles through
`MSL_INST` and the twelve rings through `PICK_RING`/`PICK_CORE` (a spanner, a missile or a flare floats in the
middle of each), so `e.mesh`, `m.mesh` and `p.mesh` are plain `Object3D`s that only hold a position and rotation,
and an instanced mesh with nothing in it is hidden. `airframes.js` (`window.SkyPlanes`, read its header) builds the
four planes from `modelkit.js` lofts at the old wingspans, so the hit sphere and HUD boxes still fit; panel lines,
rivets and the cream markings are one drawn picture for all four (`livery`: red shade, green cream, blue shine), and
shiny parts reflect the sky's three colours (`AIR.sky`, set by `setSky`). The ailerons, elevators and rudders move:
`moveCtl` works out how far from how fast a plane is turning, rolling and pitching (looks only, for other people's
planes too), passes it as one vec4 per plane (`aCtl`), and the body's shader moves the vertices behind each hinge
(`surf`). `landscape.js` (`window.SkyLand`, read its header) draws the land from the same corners and the same
diagonal as `terrainH`, so keep it that way if either changes. Its shader colours the ground per pixel by height,
slope (`level` is how level the faces round a corner are, so sharp peaks are bare rock) and noise: grass, rock,
snow, sand, and banded red rock in the east. Hill shadows are worked out once per sky (`shadows`), cloud shadows are
a small picture, and the land's depth is drawn first (`landZ`), so hills behind other hills are never coloured in.
The shoreline is smoothed between the grid's corners, so the water's edge is a curve; land just under the smoothed
line is painted as shallow water. The water has ripples, depth colours, foam and (Pretty) a sun glint. Clouds are
ellipsoids whose soft edges are worked out per pixel, sorted far to near, in the same two layers as before (big
banks at 980 to 1300 m, above where fights happen, a few small ones at 780 to 920 m), and `LAND.blobs` is what the
whiteout reads. Firs, round trees, cactuses and boulders are instanced over a 5 × 5 grid of squares with a plainer
model far away; hamlets, sailing boats and one lighthouse are a single joined mesh. The four planes in the menu's
picker are pictures of the real models in your colour, drawn off screen by the game's own renderer half a second
after the menu shows (`PICS`; the flat outlines in `SIL` are what shows until then, or if that fails). The HUD only
writes to the page when a value changes (`put`, `setOp`, `setBar`, `css`, and `txt` for text, which rewrites the
element's one text node instead of swapping nodes, because every swap wakes lang.js's page-wide watcher); the
distance under each HUD box changes at most five times a second, and the keyboard bindings aren't looked up while no
key is down. `AD_SLOT` is empty. A webdriver-only test hook is `window.__skd`.

**Paint Shop** (`hangar.js`, November 2026, captains only for now): `SD_PUBLIC` near the top of the page is the one
switch that opens it to everyone; until then `kitOn()` asks `../captains.js`
(`may(false,'paints','skyduel-paints')`, test switch `?paints=1`), and `hangar.js` (with `../cosmetics.js` for a
captain) is only fetched for a captain or when another plane in the room arrives wearing something, so for everyone
else nothing extra loads (`captains.js` in the head is the only other script). A Paint Shop button under the colour
swatches opens 19 paints, 5 noses (spinner pattern and propeller tint), 6 trails and 5 shoot-down effects (ids
`sd-…` in `../cosmetics.js`), free to wear, saved as `skyduel-kit` and sent in the player's node as `ck`, four
base-36 characters (paint, nose, trail, shoot-down; each the item's number, 0 for none); pages from before it ignore
`ck`, and an unknown number draws the plain plane. Paints are drawn in the plane shaders themselves
(`BODY_MAT`/`TRIM_MAT` get a second `onBeforeCompile` patch, on top of the one in `airframes.js`, once `hangar.js`
arrives: the paint replaces the plane's colour at the line marked `/*skin*/`, so it gets the same panel lines and
shine): each body instance carries two more vec4s (`aSk1`, `aSk2`: colours and the paint's number) and each trim
instance two for the nose, and every vertex knows its airframe's wing tips, fins and nose (`aSkF`, `aSkG`, `aSkT`),
so a paint costs no draw call and the planes stay instanced; propeller tints use `PROP_INST`'s instance colour. In
2v2 paints are left off (team colours stay plain); in a duel a paint's own-colour parts take the team colour, and
the HUD boxes, radar and feed keep the pilot's colour. Trails recolour the same contrail puffs (Skywriter makes them
bigger with gaps), and a shoot-down effect is a burst of the game's own sprites where a plane you shot down blew up,
on top of the usual explosion. No paint is sky blue, sea blue or dark: every paint was rendered on all four
airframes from three angles over nine backgrounds (sky top and horizon, golden and dusk sky, water, grass, forest,
red rock, cloud) and its average colour distance from each background is at least that of the hardest-to-see plain
colour there; paints with a stripe in the pilot's own colour pick red, navy or yellow for it by the plane's colour
so that stays true. Keep that check if you add a paint.

**Cockpit view** (`CP`, November 2026): V (rebindable, `view`), the View setting in the menus or the Cockpit/Chase
button on a touch screen switches between the chase camera and the pilot's seat, saved as `skyduel-view`; it only
applies while your own plane is flying (the menu's dogfight, spectating and the time before a respawn use the chase
camera). Looks only: nothing is sent to the room and controls, bullets and hits are unchanged. The cockpit is a
small scene of its own in the plane's frame with the eye at the origin (+z the nose, +x the pilot's left), drawn in
a second pass after the world (`CP.render`: depth cleared, its own camera with a 4 cm near plane), so the world
keeps its depth precision; your plane is left out of the world pass (`mine` in `drawEnts`) and drawn in the cockpit
pass instead, so you see your own nose, wings, struts and a faint propeller disc. `EYE` is where the pilot sits in
each airframe and `STYLE` its canopy (open biplane cockpit, fighter windscreen, cabin, jet bubble); the airframe's
own canopy and pilot (its `top`) are left out, and the body is not drawn inside the space the pilot sits in
(`userData.tub`). The reflector gunsight (a head-up glass on the Dart) has its reticle dead ahead along the guns, so
the amber gun cross and the HUD bars are hidden in this view (`#hud.cockpit`). The instrument panel works: airspeed,
attitude, altimeter, RPM (thrust on the Dart), heading and climb, gun temperature and hull, plus lamps for lock,
incoming missile, stall and overheated guns, a boost bar and missile/flare lights. The dial faces are drawn once
into a canvas; the needles are one mesh rewritten every frame, the attitude ball and heading card are discs whose
picture is moved, and the lamps' small canvas is re-uploaded only when a lamp changes. The head turns part of the
way toward your aim (as a pilot looks into a turn), the view shakes slightly when firing, boosting or near an
explosion, hard pulls push the eye down a little and darken the edges (`#gvign`); none of that motion with reduced
motion on. Upright phones get a wider view so the whole panel fits. Everything is built the first time the view is
used; it costs about 10 more draw calls and six small textures. `window.__skd.CP` is exposed for tests.

**Spanish** (lang.js): its words are in `sky-duel/es.js`, banners, warnings, the lock ring and the scores go through
`TX()` (those HUD parts are `data-noi18n`), and plane names and bot callsigns stay as they are.
