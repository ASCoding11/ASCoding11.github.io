# Dark Splash

`e63334287a3deaa3/hush-pools/` · [All notes](../../README.md)

Dark Splash (formerly Blackwade; Back Room, Horror section; first released as Hush Pools, and the folder, the room
prefix `hp`, the `hushpools:` storage keys and the stats, Elo and leaderboard id `hush-pools` all keep that name on
purpose, so invite links, saved progress, coins, upgrades and ratings carry over), an original co-op horror obby for
1 to 4 players in flooded pool halls that were shut and left dark for decades (`index.html` for the game and
`figures.js` for the models, `real.js` for the photo-real swimmers, the site's three.js r187 (`/lib/three/r187/`, which
lights and colours as r128 did) with `../autores.js`, `../modelkit.js`, `../netsmooth.js` for teammates,
Web Audio, Firebase Realtime Database rooms under `rooms/hp-<code>`, same project and rules as Rumble Karts; invite
links go through the home page as `#hp-<code>`; Quick match uses `hp-pub-1` to `hp-pub-6`; rooms hold up to 4). The
name, the monster, the rooms, the art and the sounds are all our own (everything is drawn and synthesised in code,
with no image or sound files, except the swimmers' bodies and faces, which come from `../peoplekit`).

**Models** (`figures.js`, `DarkFigures(THREE, …)`): shapes only; every position, pose value and rule stays in
`index.html`. Swimmers are the site's photo-real people (`real.js`, below) in wetsuits, swim caps and goggles. Until
their files have come, and for good if they are blocked or take over 12 s, they are the built ones: `MK.human` people
whose suit is painted pink, which `teamMask` turns into "the player's own colour" (`S.cm.color`), with skin tone and
eyes picked from the colour.

**Photo-real swimmers** (`real.js`, `DarkReal(THREE, MK)`; `_docs/site/peoplekit.md`): one bare body (`swim`) and eight heads, one for each player colour (`FACES`), so faces match in every browser.
The wetsuit, and an outfit's shirt, shorts, hem, sleeves, gloves, socks and the cap, are painted on him by where a point
is on the figure as modelled, keeping the body's creases; the pale strips and belt of the plain suit are paint too. The
material is the game's own `wet`, so lamps, rim, team colour and the Locker's glow are unchanged. Goggles, hats, shoes
and loose cloth are still made by the old code round the old figure, then moved onto this body joint by joint
(`retarget`; `BACKOUT` and `FRONTOUT` keep them clear of the chest and back, and `puff` is how loose a shirt and trousers hang). Under a hat that covers the whole crown
(`hair: 'bald'`) the cap is painted too, so no hair comes through. Plain swimmers are barefoot. Phones and Low load the
half-size files. The files are asked for when the page opens (`FIG.real.load`); the menu's warm-up waits for them unless
somebody presses Play, and if they land after that, `upgrade()` builds and compiles the new swimmers a step a frame and
swaps them in. Rules, hit boxes, poses and what is sent to the room don't change.
 `S.pose(o, dt)` has poses for standing, walking, creeping, wading, jumping, landing,
floating (down) and being held. The monster is one skinned mesh of about 40,000 triangles whose bones are the same
pivots `poseMonster` has always turned (hip, knee, ankle, torso, neck, head, jaw, arms, fingers, hair), so the way
it moves is unchanged; keep `headP`'s face where it is, because the scare camera aims at (0, 0.13, 0.19) in it.
Everything uses the `wet` material: painted colour and gloss, the working lamps with a wet highlight, and a rim;
`FLESH` adds blotches and veins. The ladder, lifebuoy, valve, stones, thrown things, pipe joints and light trays are
`FIG.props`, drawn with one shared material (`FMAT`); a room's light trays are hidden when it is more than 20 m
away. Touch screens get simpler shapes.

**Built behind the menu (December 2026).** The opening script makes only the rules' world (`buildWorld`). `warming()`
then makes the level's meshes (`levelSteps`; `buildLevel` runs the same steps at once), your swimmer (`spare`, used by
the first Play only if colour and look still match), sends one thing of every kind to the graphics card (`firstDraw`,
into a 4-dot picture) so its shader is ready, and last the monster (`FIG.monsterSteps`). Behind the menu that is about
10 ms a frame. Once a button needs it (`whenBuilt`, which every Play button goes through; the menu says "Loading the
pools…") it runs 45 ms at a time by `MessageChannel`, not once a frame, and doesn't wait for the graphics card. The
lobby has no monster, so the player goes in as soon as the rest stands (`playable`) and the monster follows (`tail`:
2 ms a frame, 6 on a slow one, from one second after going in; if a run needs it sooner it is made at once).
`ensureWorld` finishes whatever is left of the level, so nothing can meet half of one. Only one thing of each kind is
sent ahead on purpose: sending everything added 18 MB of memory. Of the eight faces only your own goes ahead (`R.textures(colour)`);
a friend's goes when they turn up, and faces nobody wears never do. The monster is made once and put back to its start
pose (`newPose`) for every new world, and the last level's materials are let go after the new one has been drawn
(`oldMats`), so their shaders aren't made again.
`__hp.W` is null until the level stands. `G.simT` counts the seconds played, for the speed check.

**A slow screen (December 2026):** alone and in a room, one frame moves the game on by up to 0.15 s (`MOST`), in steps of at
most 0.05 s (`TICK`, `playStep`), so down to 7 frames a second it keeps real time, and at 20 or more nothing differs. In a
room the host works out speed from the stamps on the reports, and three steps stamped at once would look like a sprint or a
cheat, so a report carries the moment its own step ends. `Net.played` is that moment: `playFrame` sets it before every step,
counting back from when the picture began (not from when it ran, which varies on a slow computer). `Net.at()` gives it to
whatever stamps something, so nothing is stamped later than a step still to come; it falls back to the real time in a hidden tab or when the two are more than a second apart. A landing partway through a
step passes how much of the step was left (`late`). Stamps always rise (`Net.sent`), since the host skips a report no newer
than the last; when the room's clock is put back a little they go on at nine tenths of their real spacing until it has caught
up, because the host would hear reports squeezed together as running. A message without a place (chat, a marked spot, an item)
keeps the last report's stamp (`Net.same`), or the host would take it for a report that you stood still and hear you as
quieter than you are. The host judges its own player every step too, but sends the run once a frame, after the last step
(`pubDue`), so its place, clock and stamp agree. A guest works out the run's clock from the host's stamp, so moving tiles are
where the host has them. A slow computer now sends as often as a fast one; the fields sent, and what the host does with
them, haven't changed.

**Leaving the app on a phone (December 2026):** in solo play, going out of the app opens the pause menu, so a call never costs
a game. Online play never pauses.

**Paused means paused (December 2026):** alone, the pause menu, and Party, Settings and How noise works opened during a run, stop
the run (`halted()`, asked in the frame loop), and a computer tab in the background waits too. Online the host has to keep going.
Behind those panels (alone, in the lobby too) nothing is drawn again unless something changes the picture (`dirty`, set by
a click, a setting, a new size), and `AutoRes` is held meanwhile. Behind the pause menu and How noise works, and in a
solo game in a hidden tab, the sound engine is suspended (`hushSound`); Settings and Party keep it, so you hear what you
change.

**Controllers** go through [controls.js](../site/controls.md) (`PAD`): left stick walks, right stick looks, A jumps (and changes who you
watch while down), X is E, RT aims while held and throws when let go, B and pressing the left stick turn creeping and running on and off
(running ends when the stick rests), LB and RB change item, the d-pad pings, View opens the party. Words with a key in them go through
`eKey()`, and signs in the level that name keys are drawn again when the player picks up a controller (`keySigns`, `padSigns()`): only the
picture changes. Pausing while aiming never throws.

**Look:** dark on purpose, but the way across must read on a dim laptop: the mist is a dim green-grey (`FOG`), a
cold fill (hemisphere and ambient light) keeps tiles, edges and the monster visible, and real light comes only from
the few ceiling panels that still work and the lamps over the doors (`LV.lamps`, built in `buildLevel`: working
panels are picked over the route stops, one panel in a hall may flicker, the rest are dead and some hang loose).
Each frame `lampFrame` hands the nearest eight to every lit material and to the water (`LAMPU`, `GLSL_LAMPS`;
`lampPatch` adds them to Lambert and Phong materials, with a rim light so the monster and swimmers separate from the
dark). A flickering panel steps between on, dim and off at most about twice a second and changes only its own pool
of light; with Reduced motion it stays dim and steady. `tileMat` layers age onto every tiled surface from one small
noise texture (`NOISE_TEX`): stained grout, cracked and missing tiles, grime, green-black mould rising from the
water, rust runs under the wall pipes and peeling paint on the ceiling; tops you can stand on have a dark rim
exactly `TUNING.edgeMargin` wide and a worn, cleaner middle. The water (`WATER`) is murky with a scum film, lamp
glints and, now and then, something pale under the surface (off with Reduced motion); light cones fall from working
panels (`CONE_MAT`, off on Low graphics, fading when the camera is close so they never wash over the screen). The
dressing (pipes, ladders, lifebuoys, broken tile, rubbish on the water) is a few instanced meshes seeded from the
difficulty, the same in every browser. The camera stays in front of walls and pillars (`camFree`); closer to you than
about 1.15 m your own swimmer isn't drawn until it is 1.35 m away again (`G.camIn`), or it would fill the screen. Ambience adds far-off clanks and pipe groans, never anything that sounds like
a splash. Players hop between floating tiles across nine big, misty halls of knee-deep water while one tall, blind,
very fast monster hunts them **by sound only**. The water is shallow (you wade, slowly and noisily, and can always
jump back out; nobody drowns), and the mist (`FOG_NEAR`/`FOG_FAR` in the renderer, about 15 m in the halls, clear in
the lobby) hides the far wall and the monster until they're close.

**Rules** are in the `// ==CORE==` … `// ==/CORE==` part of the script: plain data and pure functions with no DOM or
three.js, the same in every browser and loaded as they are by the tests (below). `TUNING` holds every number worth
tuning (gravity, jump, walk 4 / run 6.2 / creep 2 m/s, how loud each thing is in `TUNING.loud`, hearing radius 20 m
× loudness × difficulty (× the hall's `hallK` for the player's own body noises), with water noises carrying
`waterCarry` (2.8) times as far and going into the water heard anywhere in the hall (`hallHear`), memory 8 s, the
monster's speeds and reach, grab 1.6 s, revive 2.6 s, shield 3 s, and so on); `DIFFS` is Easy (bigger tiles; the
monster is 0.8× as fast, hears less and waits longer before it rushes; 50% coins), Normal and Hard (smaller tiles;
1.2× as fast, hears more, rushes sooner; 160% coins; opened by two Normal escapes). Each difficulty's `ramp` (Easy
0.025, Normal 0.04, Hard 0.05) makes the same monster sharper each hall further in: `hallK(df, room)` is 1 in the
first hall and 1 + ramp × (hall number − 1) after that (Normal 1.32 in the ninth), and how far it hears the players'
own noises (`BODY_SRC`: water, landings, running, climbing, bumps) and its reactions (the freeze before a rush)
scale by it and its speeds by half as much, so the first hall teaches and the last is the most dangerous. Valves,
the keypad and thrown things carry the same in every hall (scaling them too made the valve hall close to unwinnable
solo in the bot runs).

**Noise** is the core: every event is `{ x, y, z, l (loudness), src }` (`emit`), heard by a monster in the same room
when it's within `hearRadius(l, df, src, room)` (src and room are optional: they add the water carry and the hall's
`hallK`; the noise rings on the water and the How noise works card use the same numbers); going into the water is
loudest (1.0; `clip`, 0.7, is feet in and out again between two reports), a landing with your middle on a tile's rim
(within `TUNING.edgeMargin`, 0.2 m) or a big drop (faster than `hardLandVy`) 0.42 (`landNoise`, used by the host and
by the landing marker), running on tiles 0.16, wading 0.45 every `wadeStep` (0.62 running, 0.24 creeping), pulling
yourself up onto a tile 0.3 (out of the water, or a jump that came up just short: `mantle`), valves 1.05, a bottle
1.25 and its echo; walking, creeping and landing on the middle of a tile are silent. One mistake makes one noise: a
landing or pull-up within `TUNING.oneNoise` (0.3 s) after the same player's last landing noise, pull-up, dip or
splash makes no noise of its own (going into the water is always heard). Your browser reports your position on the
very step you land, splash or pull up (`sendReport`), so the host judges the rim where you came down, not up to 50
ms later.

**Showing it:** every noise gets a label and icon where it happened (bigger for louder; water noises red, other loud
ones amber, quiet ones outlined; a teammate's carries their name) and on the noise meter, which also says how you're
moving and whether that's silent; while you're in the air `predictLanding` (in the CORE: the real `stepPlayer` run
forward) puts a marker where you'll land, a thin pale ring for quiet, a thick amber ring with notches for loud (rim,
drop or pull-up) and a red ring with a cross for water, with a red line on the water around your legs when you're
about to go in; a clean landing says "quiet". One-line tips (`TIPS`) show once each the first time you do the thing
(remembered in `set.tips`), and the How noise works card (menu and pause) lists every cause from loudest to quietest
with how far it carries on that difficulty.

**Floating tiles** (drawing and sound only; collision and the rules never see it): the stepping tiles and the
moving, sinking and memory tiles bob slightly out of step, and a landing kicks its tile (`landKick`, `floatFrame`)
with a damped dip and rock sized by the same loudness as the noise label (a clean landing is a soft dip, a small
ring and a watery whumph; a rim landing a big tilt, a slosh over the side, a loud ring and a slap). Standing on a
tile settles it and leans it toward you, and the drawn player moves with the tile so feet stay planted. Teammates'
landings show the same (from their pose flags, made bigger when the host's noise names them). The static tiles move
in the vertex shader (`MAT.float`, up to `FLOAT_N` moving at once, nearest first); Reduced motion halves the dip and
turns off the rocking and the bob. Each noise shows as rings spreading on the water (the water shader's `uRings`, 14
at a time) and on the HUD's noise meter.

**The monster** (`monStep`): there is one, and it follows the party from hall to hall. It drifts (0), goes to look
at the loudest thing it remembers (1), freezes and turns towards a fresh noise close by (7, for `TUNING.react` s),
then rushes at it at about 14 m/s (2), holds someone (3) or is stunned by a flare (4). When most of the party is in
another hall it sinks under the drains (5, `partyRoom`) and shows itself in that hall: it comes up out of the water
on the way ahead of the party, 10 to 14 m (`showNear`, `showFar`) from the nearest player, near the route if it can
(6, `showSpot`), with a gurgle, a long low call from where it stands (softer with the gentler scare) and a message,
about 5 s after the party walks in. A run, and a retry from a checkpoint, start the same way (`surface`,
`firstRise`), so it is there in every hall, the first one included; it hears nothing while it's under or coming up.
`riseSpot` (as far from everyone as it can get) is now only where it backs off to after taking someone. Because
wading carries so far, someone who wades a hall is heard from most of it and every step pulls it closer, so they get
caught well before the far door unless they get out and go quiet. Memory fades over 8 s (`memWeight`), and it paths
around tiles and pillars on a 0.5 m grid (`gridPath`). A rush takes anyone within 2 m at the end of it, so the way
to survive one is to be far away or to get moving the moment you hear its shriek; otherwise it only takes someone
who has just made a noise right next to it (walking into someone makes a bump that counts), so standing still and
quiet beside a wandering monster is safe. While it drifts, brushing against someone who hasn't moved half a metre
(`stillMove`) or made a noise for a second (`stillFor`) isn't a bump: `hostSense` keeps `P.movT`, when they last moved
themselves. Riding a floating tile counts as still; a turning plank carries you too far, so there it can still bump you,
and so can a monster that has come to look at a noise (1). Being grabbed shows a short face-to-face scare (a hard cut to its face
lunging at you, a red strobe and a distorted screech, then black with TAKEN; no blood), with a gentler version in
Settings.

**Halls** (`ROOMS`, built from a seed by `buildWorld(df, seed)`): each is 56 m wide (`RHW`) and 56 to 70 m long. Its
obstacle course is placed somewhere across the hall (`newRoom`), and `furnish` adds stepping-stone trails from the
door you came in by to the course and from the course to three doors in the far wall, only one of them open
(`W.doors`, `real`; the open one leads into the next hall), plus dead-end trails, lone stones and pillars, all from
the seed. The courses: Pillar Hall, Broken Walkway (two routes), Sinking Tiles (light-edged tiles sink a moment
after you land), Turning Bridge (planks that line up every 4 s), Moving Tiles, Currents (the water pushes you
sideways), Memory Bridge (six rows of three tiles: the safe one in each row lights up in turn, the others sink under
you), Crushing Walls (one lane in three is safe, shown by a green light) and the Maintenance Lock: two red valves
(hold E, loud) raise the water and a stair, four number pillars give the keypad code, and the door out opens.
Everything that moves is worked out from the run's clock and seed (`updateDyn`, `plankAngle`, `moverPos`,
`crushOut`, `memLit`), so every browser agrees without sending it. A moving tile or a turning plank carries you by how far
it has gone since your own last step (`p.gx`, `gy`, `gz` in `stepPlayer`), never by its own last move (`b.dx`): tiles and
players don't take the same number of steps in a picture, and adding the tile's move on each of yours slid you off in one to
two seconds. A jump of more than a metre (or a radian) is a jump in time, and carries nobody.

**Items** (1–5): pebbles (6 to start, 3 more from each grey stone pile every 20 s; they skip on the water), bottles
(loud, with an echo), wind-up toys (rattle for 8 s), flares (stun the monster for 5 s if it's within 6 m, and free
anyone it's holding) and rescue ropes (pull a downed teammate out from 8 m). A thrown item's flight is the same
function in the thrower's browser (shown straight away) and on the host (which decides what it does: `stepProj`,
`throwVel`). Being held by the monster for its full grab puts you **down**: a teammate holds E next to you (2.6 s)
or throws a rope, and you come back with a 3 s shield; while down you watch a teammate. Everyone down sends the
party back to the last checkpoint (the start of the furthest room reached).

**Online:** each player writes only their own node `rooms/hp-<code>/players/<uid>`: `n`, `c`, `x`, `z`, `h`, `ts`
(the six the shared rules need), `y`, `j` (when they joined), `my`/`li`/`lv` (their lowest feet since the last
update, their landing count and last landing speed: the host decides what those mean), `tp` (how many host moves
they've applied), `hd` (what they're holding E on), `a` (pose flags), `up` (upgrade levels, 6 digits), `pk` (items
packed for the run), `rd` (ready), `ac` (their last few actions as JSON, each with a rising `i` and the run number
`g`), `ch` (proximity chat) and `pg` (a ping). The host is whoever has the highest `he` with a published state, else
whoever joined first; it runs the run (`hostSense` turns each player's reported position into noises, falls, downs,
checkpoints and coins, and checks speed and floating; `hostAct` checks every throw, pebble pickup, keypad try and
rope; `hostStep` runs the monsters, items, valves, revives and the exit) and publishes it as JSON in its own node's
`rs` about 10 times a second (`encodeRS`; clients check every value in `decodeRS`). Players move themselves (so
jumps feel instant) and the host moves them only by teleport (`tp`), after a fall, a too-fast move, a revive or a
checkpoint retry. If the host leaves, the next player rebuilds the run from the last snapshot (`stateFromRS`; it says how far each player's `ac` was handled, so a throw made while there was no host still counts, once, wherever the player is by then) and
carries on. (A host on an older page doesn't say; then every action so far counts as done, so nothing is thrown or used twice.) A page the
server has stopped answering, or that has just woken up or joined, neither makes itself host nor runs the run until it
has been answered again for a moment (`Net.sure`), so somebody coming back never pulls the party into an old run. The page doesn't leave the room itself when it closes: `netrelay.js` says goodbye, and joins again if the
browser shows the page again (Back and Forward), which then counts as out of touch. Someone who drops out keeps their place for 60 s (`TUNING.rejoin`) and the menu offers Rejoin
(`hushpools:last`). `?dev=1` adds a fake-lag slider to Settings for testing.

**Saved in this browser** (localStorage, all `hushpools:`): `name`, `set` (settings: sensitivity, field of view,
volumes, gentler scare, invert, graphics, dev lag, and `tips`, the tips already shown), `save` (coins, upgrade
levels, items owned (at most 3 of each), Normal and Hard escapes, best time), `last` (the room of a run in progress,
for Rejoin). Items you take into a run leave the shelf and whatever you didn't use comes back after it. The host is
another player's page, so your own page keeps count too: it counts your throws (`packLeft`: the host can give a refused
throw back, but not take more than you used), and it banks no more coins than a run pays, and online no more than one
whole Hard run for each minute in the room (`coinsDue`).

**Coins** (no real money anywhere): 10 a room cleared and 50 for the escape, times the difficulty's factor; the
lobby's Equipment stall sells bottles 15, toys 25, flares 30 and ropes 25, and the Upgrades stall has six upgrades
at 40/90/160 coins a level (throw range, pebble skips and rescue speed from the start; toy battery, flare radius and
rope reach once you've owned that item). **stats.js:** `add('escapes')`, `min('fastest', seconds)` (Normal or Hard
only), `add('revives')`, `add('rooms')` and `add('hard')`; the Leaderboards show Elo, Fastest escape, Escapes and
Rescues (see elo.js for how a co-op escape is rated).

**Finding the start ring on a phone (December 2026):** the ring is 17 m from where you start, across the lobby pool, so touch
screens get a "START HERE" marker over it with the distance (`place('go', …)`), and the ring glows through the fog. In the
pool, the hint box says how to climb out: push the stick at the edge and tap JUMP. Computers are as they were.

**Touch:** shown only on touch screens (`body.touch`): a stick on the left, drag anywhere else to look, and Jump, E,
Throw (hold to aim), Run, Creep and Ping buttons; the HUD rearranges itself for an upright or sideways phone.

**Looks:** `locker.js` (`window.SplashLooks`) draws every item in `../shop/catalog/hush-pools.js` (15 outfits, 12
heads, 10 lights and 10 charms) and opens the game's Locker (the Locker button beside Settings on the menu, from
`../lockerkit.js`; captains only while payments are off). `DarkFigures.swimmer(colour, me, look)` builds the suit as
usual (painted on the photo-real body when there is one) and then hands its parts to `SplashLooks.suit`, which swaps the suit's painting, the head and the loose cloth;
with no look it builds exactly the plain swimmer. Cloth (capes, coats, the gown) is made of flat squares hung on the
same bones as the body, and `SplashLooks.carry` hangs the light and the charm from the hips, where they swing as you
move. An outfit always keeps the player's own colour as its main colour (paint it with `own` or `TM(f)`, never mixed
with another colour, or it shows up pink), because that is how teammates tell each other apart. Lights glow but
light nothing, and nothing a look does makes noise or changes how far anyone can see or be heard. Your look travels
as `lk` (a short string such as `o15h12t4c7`) on your player node, only when you wear something; a client without it
draws the plain swimmer.

**Tests** aren't in this repo (it has no build step or packages): the core is checked from outside with Node
(`node:test`: noise and hearing, wading and climbing out, the monster's states, rush, forgetting and following the
party, item checks, seeds, the halls' doors and stepping stones, the memory tiles and keypad, coins and upgrades,
checkpoints, wipes, revives and valves), headless bots that play whole runs with the real physics (1 to 4 bots
escape on Easy, Normal and Hard), and two headless browsers in one online room (joining, ready, falling in and
wading, being grabbed and going down, a rescue and the host leaving). Automated browsers get a test hook,
`window.__hp` (`hold(true)` freezes your body, for screenshots of the landing marker). The Dark Splash rework was
checked with its own Node tests of the CORE (one noise per mistake, the landing marker against the real physics, the
body, saves, seeds, halls and loudness unchanged) and a jump matrix comparing the host's verdicts with the real
landing spots, also kept outside the repo.

**The shop is open** (`SHOP_OPEN = true` above `buyUpgrade`): it was closed in 1.65.1 with the cosmetic shops and
reopened straight after, because equipment and upgrades are how you progress here. `false` closes it again
(`buyItem` and `buyUpgrade` refuse and the buttons say "Coming soon"; what a save owns is kept).

**Phones (December 2026):** the stick rests in the corner (`#stick`) and jumps to the thumb (`.held`). The level's signs
name keys, and `signTex()` swaps them for the touch buttons on a phone; only the picture changes, so every browser still
builds the same level. The keypad shows the numbers you snapped (`#kpHave`, touch only) and is two columns sideways. In
the lobby you start facing the glowing ring.

**The Menu button on a touch screen (December 2026):** it looks 47 by 25 px but takes a tap up to 12 px around it (`#clock button::after`).
Keep that space free if the top right corner changes.

**Spanish (December 2026):** the page's words are in `es.js` (loaded in the head after `lang.js`); text built in code goes through
`LT()`, and so do the painted signs. Every sign is kept in `keySigns` so `backroom:lang` can redraw it when the language changes.
Player names, chat and the text at the top that changes during a run are `data-noi18n`. A new room, sign or stall needs its line in
`es.js`. The default name "Swimmer" stays in English because it is saved and sent to the others in the room.
