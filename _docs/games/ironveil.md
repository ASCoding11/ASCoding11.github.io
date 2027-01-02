# WWII: Frontline

`e63334287a3deaa3/ironveil/` · [All notes](../../README.md)

WWII: Frontline (formerly Midnight Ops), a Back Room game **open to everyone since January 2027**: a card at the end of
Shooters, a phone row, the typed addresses `/wwii-frontline`, `/ironveil` and `/midnight-ops`, its Games page
`play/wwii-frontline/`, and indexed by search engines. Setting `window.IV_PREVIEW` in `index.html` to `true` takes it
back to a private preview (take the card, phone row, addresses, Games page and sitemap lines out with it). Warzone runs
on the same page and has been open to everyone since January 2027 too (`window.WZ_PREVIEW = false`): the page gives it its
own canonical link and description, and keeps its online play off until `window.WZ_ONLINE` is `true`. Blood is off until the player turns it on. The card picture
`ironveil/preview.jpg` (1920 × 1200) and the phone thumbnail `m/thumbs/ironveil.jpg` (560 × 350) are real pictures of
The Crossroads; retake both when the look changes. The folder keeps the working title `ironveil`, and the display name
is `MO.GAME_NAME` in `js/core.js`. It is a single-player first-person Second World War shooter.

**Rebuilt from scratch** so that everything but the soldiers' bodies and faces (see The photo-real soldiers) is made
in code when the page opens: there are no other model, texture or sound files, only three.js (`/lib/three/r187/three.min.js`) plus `../autores.js` and `/e63334287a3deaa3/lang.js`
with its own `es.js`; Web Audio; no Firebase, nothing online. The approach (part-list geometry merged per material,
textures baked on the graphics card, an HDR render with bloom and tone mapping, a wet ground with a mirrored
reflection, a separate camera for the gun, effects on fixed budgets, synthesised sound) follows the techniques
documented for the game Saltline; none of Saltline's code is used, and the level, weapon, soldiers, words and sounds
are this game's own.

**Campaign:** the title's Missions list shows every mission (done with its grade, ready, locked until the one before
is done, or coming soon); `?unlock` unlocks all for testing. The world for one mission is built at start-up, so
choosing another reloads the page with `?m=<id>` (the last one chosen is remembered; the menu is back at once, see
"The menu comes first"). In every mission you put
charges on targets (stand at one, look at it, hold E for 2.4 s; the fuse burns 6 s; there must be nothing solid
between you and it and you must be standing level with it, so a charge can't be set through a wall or from the river
under the bridge), each blast brings reinforcements and is a checkpoint (dying restarts from the last one; the HUD
says "Checkpoint" a moment after each is made), and the debrief grades time, accuracy and retries and offers the
next mission. The end card says which of the six grades it was and what the top one takes (22 December 2026).

**Service record (23 December 2026):** `js/service.js` keeps the campaign's own record (`ironveil:service`: missions
finished, those without a retry, men taken silently, points and a name that goes with them) and three small
challenges a day, all of which can be done in any mission. It is `js/record.js` that does the saving, the day's
three and the drawing (`MO.record(options)`), for Warzone's record too; the look is `.rc` in `index.html`. It shows
at the top of Missions and on the last screen. For looking at only: it opens nothing, sells nothing and makes nobody
stronger. Only your own kills count (the third value of the `hit` event says one was silent). Checked by
`tests/service.js`.

**When you fall (24 December 2026; test: `play.js --menus`):** the death screen names tanks (shell, machine gun, run
down), mortars and shells too: whatever hurts the player passes its cause as the last argument of `P.damage`, and
`BY` in `js/mission.js` has the words. On Regular, the second fall at one checkpoint or the third in a mission also
shows "Try again on Recruit" (`#b-easy`), which changes the setting and comes back in at the checkpoint. Men who fell
after your last checkpoint and stand up again when you fall are not counted twice in "Enemies down" (`sure`); one
whose post stays empty when you come back (`downs`) still counts. Those emptied posts are also kept in the checkpoint
save (`cp.dn`, optional, written by `keepDowns()` and cleared at the next checkpoint), so closing the page and pressing
Continue counts him too. A fall goes into the kept checkpoint at once (`keepFall()`:
one retry more, the time and the rounds), so Quit and then Continue counts it just as Try again does. If another tab has
reached a later checkpoint or finished meanwhile (`mine` is the one this tab wrote), that one stays.

**From which side (26 December 2026; same test).** A bullet's line used to give only the distance, so you came back in
without knowing where to look. It now ends with "in front of you", "behind you", "on your left" or "on your right", as
you were facing when it hit. `P.sideOf(x, z)` in `js/player.js` picks the words, and Warzone's death line uses it too.
Blasts keep their own line: they come from the ground beside you, not from whoever fired.

**The Château's quiet way in (23 December 2026):** an old clipped hedge walk (`clip` in `js/maps/chateau.js`, 1.2 m,
tagged `leaf`, so it blocks sight) from the breach to behind the man at the kitchen door, x -21.5 to -18.3, z -57.5
to -36.5. The two patrols' beats end short of it and the first man in the kitchen faces away from the door; keep it
that way if you move a post. `st.alarm` decides which line Dunning says as you get in. Since 24 December 2026 nobody on
the lawn makes you out while you are still in the woods north of the wall (`shade` in the mission, read by `enemy.js`
for a man on his beat or at his post more than 9 m away), and the first patrol starts out walking away from the
breach: before, he saw you two to four seconds after you got control, even if you stood still. Checked by
`play.js chateau`.

**A light for each mission (23 December 2026):** the moods under "A light of its own for each mission" in
`js/sky.js` (`storm`, `fire`, `sea`, `grey`, `moon`, `blizzard`), named by a mission as `mood`, or as `light` where
Warzone builds its map from the same mission (Night Drop; Warzone ignores `light`). `fig` is what makes a man stand
out at 30 m on Low: measure it with `tests/play.js --sight` after any change to a mood.

**No last stand wins itself (24 December 2026):** a mission's `lean` (a share of the squad's usual aim, `squad.js`)
applies once you have not fired or thrown for 15 s. Night Drop's rally point, Bridge at Dawn's hold, The Battery's
roof and The Crossroads' first attack and yard have 0.25. Standing still through them on Regular used to win about
half the time at Night Drop, always in the bridge's first attack, and always at the battery and in the yard. Now it
loses most of the time at the first three (at the battery the stair and the grenades do it, not this) and about one
time in three in the yard, where the second tank is still to come. Somebody who fights notices nothing.

**Officers, grenadiers and runners (23 December 2026):** `js/jobs.js`, campaign only (index.html does not load it
for Warzone, and `enemy.js` works without it). `MIX` says which mission has which, `N` holds the timings. The
officer has the only cap (his loadout `s[0]` in gear.js, `helm: 'peaked'`; pale on purpose, so it reads at 30 m at
night), the grenadier the only gas mask and the only grenades. `EN.fetch(gates, then)` in a
mission sends a man running for help instead of calling a wave at once; if he is stopped, `then` never runs.
While he runs no goal is printed over his mark (`MO.jobs.mark`, read by `hud.js`; test: the end of `tests/jobs.js`): a goal behind it keeps only its
diamond, or waits if that would be under the mark. The compass still shows it.

**Rounds that miss, and grenades (25 December 2026; test: `tests/nerve.js`).** `js/nerve.js`, campaign only (index.html does not
load it for Warzone; `enemy.js`, `weapon.js` and `actions.js` work without it); its numbers are `MO.nerve.N`. Until then a round past a man's
ear changed nothing and he stood by a grenade until it went off. Now each of your rounds within 1.1 m of a man who is in the fight wears on
his nerve (`NV.crack`, called from `fire()`): two from the M1903, three from the M1 or about six from the Thompson and he ducks for about a
second, or makes for cover if he stood in the open, and his next shot is a poor one. Then he holds out for 2 to 4 s whatever comes, so
nobody can be kept down for good. A man on a machine gun ducks too, which gives you time to cross. A man who sees a grenade land within
6.5 m, or hears it within 2.2, runs from it after about a second (later when he did not know about you; one in five in a fight does not
notice), and round a corner if there is one. A man on a machine gun, on a perch or sitting with his legs shot stays. Of five men within
4.2 m a grenade killed 56% before and kills about 30% now, with half the rest hurt and all of them out in the open; of men who do not
know about you, about 46%. Keep it so: a grenade everybody runs from is no use.

**How they come for you when you hide (25 December 2026; test: `tests/flank.js`).** `js/flank.js`, campaign only, as `nerve.js` above; its
numbers are `MO.flank.N`. Every man used to run to where he had last seen you, so of five men 4.5 came round the same corner within
2.5 s of the first. Now those within 28 m of the place who have not seen you for 0.9 s share it out: one comes in (`in`), one goes a longer way
to come at it from another side when there is such a way (`round`, two of them in a fight with five or more), and the others kneel with their
weapons on it (`watch`) and come in one by one, every 3 to 5 s. About 1.7 of five now show themselves in those first 2.5 s, and all have
come after some 20 s, so missions take no longer. A man who was watching needs 0.45 to 0.8 s to fire when you step out, and that shot is as
poor as any first one. An officer stays back while there is somebody to send. Men the mission itself has sent (`onto`, `climb`, `runTo`) are
left alone. A mission file may have `press()`: while it says true they all run in as before. Rail Yard has one at the truck, which waits while
men are about: hanging back let it drive off, so a straight sprint to it on Regular worked 12 times in 12 (`tests/yard.js`; 1 in 12 without the roles, 12 in 30 now).

**Nobody appears in front of your eyes (28 December 2026; test: `tests/arrive.js`).** Reinforcements come in by one of the map's gates (`L.gates`).
The gate only had to be 38 m away, so on open ground men popped up in plain sight: 21 of 24 at one spot on Radio Mast, 12 of 24 on the bridge.
`feed` in `enemy.js` now leaves out every gate you could see (a clear line to a man's head or chest, no farther than `1.5 / fog density`, about where
the fog hides him) while another is left, and picks the nearest two of the rest. On a 6 m grid over all eight maps every spot has a hidden gate. A
wave with gates of its own still always comes, even if you are looking at them all. Campaign only (`!MO.mp`).

**Nobody hangs back to shoot at your squad (25 December 2026; test: the end of `tests/flank.js`).** A man on his way to you stopped as soon as he saw one
of yours, and stayed for as long as he saw him. Where your squad hits a quarter as often on purpose (`lean`), two of them could shoot at each other
for a minute and a half, and an officer behind them waited for that man to go in first. On The Crossroads the first attack so took 99 to 121 s, with
nobody in sight for up to 84 s of it, and The Bridge's hold had gaps of up to 110 s. Now he stops for 4 to 7 s (`mate.stop`) and goes on for 5 to 8
(`mate.go`) before he stops for another; the man whose turn it is to come in for you, or to go round, for 2 s at most
(`mate.sent`; nobody else is sent while he stands there); and an officer does not wait for somebody who went in more than 20 s ago (`over`, `flank.js`). The first
attack takes 34 to 49 s. A slow test player finished The Crossroads in 319 to 325 s (307 to 401) and The Bridge in 226 to 239 s (277 to 407), hurt no more than before.

**When they have lost you (25 December 2026; test: `tests/search.js`).** Campaign only (`FL.lost` and `FL.look` in `js/flank.js`, numbers in
`MO.flank.W`). A man who reached the place where he last saw you and has not seen you for 14 s used to stand there for 7 s with the others and
then go back to his post. Now each looks round for 14 to 21 s: he walks with his weapon up from one place to another 4 to 15 m from there, nearest and out of his
sight first, never within 4.5 m of where one of them has just been, and looks to both sides at each. Then he goes back. He does not know where you are; a
noise or a glimpse of you takes him there. In the test, with you standing still 7 to 15 m from the place, four men find you in about 70% of the
hiding places, some 8 s after they set off (up to 11% before), so it pays to move on while you heal. One path search at a time, as `goTo`. A man
who aims without seeing you (searching, or watching a corner) now holds his weapon level: until then it pointed at your real height, even through a floor.

**Hearing them come, and walls (25 December 2026; test: `tests/heard.js`).** Campaign only. Until then nobody but you made a footstep. Now each
foot that comes down (`feet()` in `enemy.js`) calls `MO.tread` (`js/flank.js`, numbers in `MO.flank.S`): theirs are heard to 24 m at a run,
14 at a walk and 7 bent low, a little louder from behind you, on whatever they tread on; the squad's are much softer. At 8 m a run is about as loud as the
rain. No more than twelve sound in a second and those within 9 m come first, because a whole crowd's steps filled the quiet moments: with them the
loudness range of `play.js --sound` fell from about 5.6 to 5.0 LU, and with the limit it is back at 5.5 (four runs of each, half a unit apart by chance).
`audio.js` `play()` also looks whether something solid stands between you and a placed sound, once, as it starts: a step then loses most of its
top and 40% of its level, a gun 30%, a blast 15%. Warzone has neither (`MO.mp`), since what you hear of other players there is part of the match.

**Who a blast can reach (25 December 2026; test: `tests/cover.js`).** `blast()` in `js/actions.js` measures from where the grenade went off to the man's own chest (`s.y + 1`), and `gap()` adds how far above or below him it was, so a man in a tower, a loft or an upstairs window dies from the one at his feet and not from the one in the street under him (until now it was the other way round: the check always looked 1 m above the ground). For you the height is `P.chest()` in `js/player.js`: 1 m standing or crouched, down to 0.42 m (your eyes) lying down, so whatever hides you while you lie there also keeps the blast off you, a grenade's and a tank shell's (`js/tank.js`). Versus: `gap()` is 0 and nobody can lie down, so its reach is unchanged.

**What an explosion looks like (25 December 2026; test: `tests/blast.js`).** `js/blast.js`, campaign only: `F.explosion` (`fx.js`) hands the
look to `MO.fx.burst` when that file is there and keeps the shake, the buzz and the white burst on snow. Warzone does not load it and shows the
older one, since how much smoke hides you is part of a match. The old one was a soft yellow ball for half a second, a glowing ring and one even grey
puff above the grass. Now: a flash of two or three frames, fire that is smoke a tenth of a second later, earth thrown up in spikes and falling back,
dust running out along the ground, a dirty cloud that stops at once and leaves on the wind, and thin haze to about 6 s. From size 1.2 up (a
charge, a fuel wagon) there is a fireball for about a second and a black column. The earth takes its colour from the ground (`N.earth`; snow, stone, mud), and
nothing is thrown up by one more than 1.6 m in the air. Damage and what men can see are as they were. The puffs are one pool (420; 240 on low) drawn back to
front in one call; their billows come from a 128-texel texture made at the start. Three at once cost no more to draw than three of the
old ones. Numbers are in `MO.fx.B`: `sky` is above 1 because the ground also gets the sky's reflection, and without it the smoke is black beside it.

**How they turn, set off and stop (25 December 2026; test: `tests/steer.js`).** Campaign only, theirs and the squad's: `FL.steer` in `js/flank.js`
(numbers in `FL.C`), asked by `enemy.js` and `squad.js` where a man walks his route. A man at a run used to change course in one picture: some 11
jumps of over 1.2 m/s sideways in every 100 m, and in the squad about 100, some of 9 m/s; and he stopped dead. Now he slows to half before a sharp
corner and looks into it, his course swings round (8 radians a second, 16 near the corner), he runs only once he faces about the way he is
going, and takes a step to stop. Under 1 jump in 100 m is left (the squad 0 to 12, small ones) at the same pace over a route (3.8 m/s), and the lean `pose()` gives
a man who turns or brakes now shows. A route a mission sends up a stair (`climb`) is left as it was. Rail Yard's sprint is no easier for it: 6 of 24 on
Regular with it and without.

**Your hands do the work (28 December 2026; test: `tests/plant.js`, about 2 minutes).** Holding E on a target used
to fill a ring while the gun stayed up. `js/work.js`, campaign only (index.html leaves it out for Warzone), now
lowers the gun (`W.stowK`) and shows both gloved hands on the job, posed from how far along the hold is, so letting
go or walking off stops them there and the gun comes back. A target says which job with `work`: `charge` (none
given), `papers` (the Château's maps), `flare` (the Battery's flare box) or `cut` (the bridge's firing
wires: three thin ones that leave the left fist, arch over and end at the charge, `ARCH` in `js/work.js`, so you can see
what you are cutting and the charge itself. Straight rods there read as one painted pole across the view). A new kind
is a new builder in `work.js`; the kinds a map needs are built on deploy, and one that fails to build goes to
`MO.errors` and leaves the gun up. The hold still takes 2.4 s (`HOLD` in `js/mission.js`). You can't fire while the
hands are busy; a reload or a throw already under way finishes first. The paper is the `paper` line in `js/tex.js`
(`flat` weakens the leather's bumps so it reads as paper).

**What a guard's body says (25 December 2026; test: `tests/tells.js`).** `js/tells.js`, campaign only, as `nerve.js`; its numbers are `MO.TUNE.tells`.
A guard who half saw you looked straight ahead until he was in the fight, his weapon came up with no sign that he was surprised, and one with nothing to do
swayed on the spot. Now his head comes round to you, and his chest after it, while he makes you out (`aware` 0.18 to 0.5, about 0.6 to 1.1 s before he is
sure), and goes back if he loses you. The moment he knows, he jerks back before his weapon comes up. If he has others to tell he stands and points at you,
and so does an officer who whistles a man forward. While he waits he looks about and over his shoulder, checks his weapon or its bolt, eases his neck, tugs
his strap, wipes his face or sets his helmet; your own men do too. Only what you see changed: how far he sees and how fast he notices is still
`enemy.js`, and the 0.2 s a start costs him comes off the wait before his first shot, so that comes when it did. Measured with `yard.js`, before in
brackets: regular, sprint 26 of 72 (20 of 60), fight 57 of 72 (18 of 20); veteran, fight 4 of 24 (3 of 20), sneak 17 of 24 (18 of 24).
To add something he does while he waits: a line in `ACT` and its name in `WAIT`; look at a film strip of it, since a hand can end up in a helmet.

**They work the bolt, run dry and reload (25 December 2026; test: `tests/drill.js`).** `js/drill.js`, campaign only, as `nerve.js`; its numbers are
`MO.TUNE.drill`. A rifleman stood still between his shots and nobody but you ever ran out. Now a rifleman works his bolt after each shot and reloads after
five; a submachine gun has 28 rounds; your own men have eight and the clip's ping. A man who runs dry in the open runs to cover if there is some near and
reloads behind it, or kneels where he is (so do the guards posted to wait for you, `sharp`). For those 2.4 to 2.8 seconds he can't shoot, and you see and
hear it (to 26 m). A man on a machine gun never reloads. What moves is a bone of its own on the weapon, `work` (`enemy.js`; `c.part` in `arms.js` puts the
magazine or the bolt on it), at rest in Warzone and for everyone who is not reloading; `pose()` asks `MO.drill` where the weapon and each hand go. So that a
fight stays as hard, he waits less between shots while he has rounds (`pace`): without that a man who only sprints got to Rail Yard's truck in 14 tries of 20
on Regular; with it in 20 of 60, against 15 of 50 before there were reloads.

**Smarter soldiers (26 December 2026; test: `tests/squad.js`).** Campaign only: `squad.js` is not run in Warzone, and
everything new in `enemy.js` is behind `smart()` (`js/flank.js` is loaded and it is not Warzone), so Warzone's
practice men behave as before. Looks, sounds, damage, aim, rate of fire, health, numbers and saves are unchanged.
The squad's numbers are in `MO.TUNE.squad`, in order of what he does first:
- **A live enemy grenade** lying within `scare` 6.5 m that he saw or heard land: after 0.25 to 0.6 s he runs from it
  and stays down till it has gone off (as `nerve.js` does for the enemy).
- **Under half health (`hurt`), or just hit:** he goes to a spot near his place that hides him, kneeling, from the men
  he has seen (where he saw them), and kneels there. He comes back when better, or when you have moved `reach` 6 m.
  He walks to within 0.2 m of the spot (it was 0.4, but a spot is only 0.3 m in from the end of what hides him, so a
  man at the end of a wall could kneel in plain sight), and a spot must have room to stand (`blocked`).
  Never if he is more than `far` 12 m from you, running in, or holding a post. A hidden man does not shoot.
- **Whom he shoots:** not simply the nearest (`rank`): a man about to throw first, then a machine gunner, then one
  aiming at you or near you, and one your other man has not taken. He stays with a target for about a second
  (`keep`, `stick`, `jump`), so he does not flick. Only men he can see.
The enemy (`enemy.js`):
- **A rifleman under half health falls back once** (`MO.TUNE.enemy.back`) to a spot further from you with something
  solid in the way. Not an officer, a man in the middle of a charge, one sent after you by the mission, or with you
  within 5.5 m. He looks only in the half that leads away from you (240 spots): looking all round with 120, he
  missed the few good ones about once in 25 looks and then walked on towards you, out of reach of them.
  Every place anyone picks for cover is also tested for room to stand (`blocked`, his own 0.3 m): the walking map is in
  squares, so the skin of a wall can count as ground, and about 1 pick in 10 was in there. He then stood against your side of it.
- **Cover is chosen, not first found:** near, at a fair range, and not where a mate is.
- **Without sight of you** he picks cover, faces and moves by where he last saw or heard you, and a hit or a mate's
  death tells him only what he could have heard or felt (`heard`), never your true place through a wall.
  Two older things still do give your true place: a man sent forward by an officer's whistle, and any grenade going off.
**No way there (25 December 2026; test: `tests/routes.js`).** `P.path` (`js/phys.js`, shared with Warzone's bots) used to find out that a place cannot be
walked to by filling the map, 9000 cells at a time and again through a list of crossings each mission named: 5 to 28 ms. A squad man without a route asked again in every picture, so with
you up a stair, on a stage or behind a fence a step of the game took 33 ms on the crossroads, chateau and clocktower maps, against half a millisecond elsewhere. Now
each grid is divided once into areas that hang together (`areas()`), and two places in different ones have no way between them, said at once. The
routes are the same ones as before (40,000 pairs over all eight maps, none different), and a squad man asks again after 0.7 s (`noWay`).

**A way there is always found (25 December 2026; test: `tests/routes.js`).** The search also gave up after those 9000 cells when there *was* a way, only a
long one, and the crossings a mission named (`via`) did not always help: on the battery, with its trenches, 7 in 100 pairs of places up to 100 m apart
came back as "no way" after 8 to 20 ms, and the soldier or squad man who asked stood still for a second or two and asked again. On the nightdrop map, and Warzone's
night map, it was under 1 in 100. Now a search goes on until it is there, and `via` is gone from the maps. The heap never held more than 905 cells of the 73,728 it
has room for. How far a cell still is comes out of a table (`far`), so it is quicker too: the slowest 1 in 100 on the battery went from 15.8 to 3.4 ms. A
route the old search found at the first try is the same one now (25,000 pairs over all ten maps, none different).

**Walking round corners and each other (December 2026).** `PHYS.gridClear` (`js/phys.js`, shared with Warzone's
bots) checks a straight line for the man's middle and both shoulders (0.32 m) and never cuts the corner of a cell,
so a route can't shave a wall he would catch on. In the campaign two men in each other's way step round one another,
and squeeze past after 0.7 s held up (`js/enemy.js`). When `tests/play.js` says a man gave up walking it gives how
far his cover and the nearest other man are.

**Warzone says how it works (December 2026).** Warzone has its own loading tips (`TIPS_MP`, `js/title.js`), so none
talks of checkpoints. Strongpoints is explained in the room (`#mp-rule`), and in three lines the first time a player
is in one (`#mp-how`; `hintsSeen.hold` remembers). Points in the service record: a place you took part in taking is
25 (it was 10), one you stood in while it was attacked and kept is 10, 200 a match at most for both (`PTS`,
`js/record.js`), said on the screen as it happens. In a short window or on an upright phone the room shows the empty
places as one row, so Start stays on the screen.

**A gun kicks the same at any frame rate (December 2026).** The view follows a shot's kick with `MO.chase`
(`js/core.js`), the exact step for one value chasing another that fades; two `MO.damp`s one after the other went
further the longer the frame was. Tuned to feel as it did at 60 frames a second. Test: `tests/kick.js`.

**The crosshair is the cone (25 December 2026; test: `play.js --numbers`).** The gap in the crosshair is exactly as
wide as the cone the next round can go in, in this view on this screen: one sum, `cone()` in `js/weapon.js`, places
the round and sizes the gap (`W.spread`; `hud.js` turns it into pixels by the height of the picture and the field of
view). Until then the crosshair had a sum of its own, the same number of pixels on every screen: over twice too wide
on a phone, the same standing or crouched, and too small in the air, where on a laptop two rounds in three landed
outside it. Where rounds go did not change. An objective's marker is fainter near the crosshair (the compass has it).

**The compass reads on any sky (25 December 2026; test: `versus-hold.js`).** Its letters, diamonds and labels have a
dark edge (`hud.js`): the labels hang below the dark band, and by day A, B and C were pale on a pale sky. Every edge is
drawn before any word, or one label's edge covers its neighbour.

**Falling in Warzone (December 2026).** Beyond 35 m a computer soldier's aim falls off fast and he comes closer
instead (`TB.far`, `js/bots.js`); players' guns are as they were. You are back after 2.5 s (`TV.respawn`, it was 5;
the computer soldiers too), and the view goes down but stays level (`js/player.js`; the campaign's still tips over).

**Ranks beside names (December 2026).** A player's row in the room carries the number of his rank (`rk`, 0 to 11),
and nothing else of his record. His badge (`MO.record`'s `badge`, drawn in lines, our own designs) and title stand
by his name in the room, the table, the list of who got whom and the card when you fall; on a narrow screen only the
badge. Computer soldiers, and rows from before this, show none. It opens nothing and is not a Locker look. Test:
`tests/versus-rank.js`.

**Small things a review found (December 2026).** Warzone: with every player on one side the match has a level (easy,
regular, hard; see Bots in Warzone below). A Table button (`#t-board`) opens the scores by touch, as tapping the
score did. Both games: an enemy grenade within 7 m says to get away, and a hint says why health stops short of full.
Test: `tests/versus-level.js`.

**After the second outside score, 7 of 10 (December 2026).** Rail Yard ends on the burning yard seen from above as
you drive off (the shed hides it from the truck). In a window under about 720 px high the title leaves out its key
list (Controls has it), the place and date stand clear of the first radio line, and the end card's numbers go in two
columns. The aiming hint comes in the first fight. `MO.hud.quiet()` drops whatever the radio was saying.

**Rail Yard's last part (December 2026).** After the third charge the exit marker leads up the coal stage by the
north gate (`coalStage`, `CS`), and the train goes up five seconds after you are on it, in your own view. The
checkpoint comes with the blast itself, wherever you stand (`safe()`: the foot of the stage if that is a bad place
to come back in). From the second fall after the blast on, the death screen also says how to get past the guards
(`cpHint`, any mission can have one). Waiting up there has an end: after 90 s two men come to its foot and 40 s
later climb it (`comeUp()`; `climb` in enemy.js walks a man where the path grid has nothing). `toTheFire()` puts out
the floodlights and sends everybody running (`dash`, enemy.js) to the fire and then to `HUNT`, spread over the north
yard, staring at the fire. `L.exit` is up on the deck until the blast (`foot`: where the path grid can reach), and
it and its words change with `st.phase`; at the foot of the stair the objective says to climb it and Dunning says
so.

**The way out (23 December 2026):** a review ran straight to the truck in 16 s untouched, seen or not. Now nobody
who is not already fighting sees further than 5 m for `GLARE` (11) seconds (`EN.glareT`, enemy.js); three guards do
not run to the fire but walk the passage by the north wall, the shed's south aisle and round the truck (`KEEP`),
each with his back to you half the time; running at them in the open they hit you easily (`sharp`, enemy.js); being
seen brings three more round the shed; and the truck does not leave while someone is fighting close to it
(`st.busy`, 45 s at most) or for three quiet seconds after that (`st.calm`); while it waits, whoever stands near
with the truck between you comes round it instead of firing at Hale and Marsh (`onto`), and after 9 s three more
come. Coming back in at the blast fills both guns, and so does living through it (`W.refill`). `tests/yard.js` plays
the last part four ways (straight sprint, low along the wall, low through the shed, shooting) and doing nothing; on
Recruit, Regular and Veteran (20, 30 and 20 tries) the sprint got through 85%, 13% and 0% of the time (100% on all
three before), low along the wall 100%, 100% and 85%, low through the shed 100%, 97% and 45%, shooting 100%, 83% and
15%, and doing nothing up on the deck never did. Measure 20 or more: ten tries of one kind have come out at 4 and at 9.
Coming down again, nobody is left up there: the men who climbed after you follow (`comeUp`). The death screen says
what killed you in every mission (`P.by`, `BY` in mission.js).

**Story and opening films (December 2026):** the campaign is one story, written in `js/story.js` (`MO.story`: a
prologue and, for each mission, what led to it and how it ended; the header comment there has it in one paragraph).
You are Sergeant Rowan, leading a glider section of twelve on "Operation Midnight"; the names, the operation and the
places are invented. The title menu's **Story** button opens "The story so far": the prologue, then a chapter for
every mission you have opened (its ending is added once the mission is done; later chapters stay locked), "Play this
mission from its opening", and **Reset the story** (`resetStory` in `js/main.js`): pressed twice within 4 seconds
(the first press turns it red and says what it will erase), it puts the campaign back as on a first visit, clearing
every mission's record and grade (`missions`) and which films have played (`seen`), and reopens the page on mission
1; settings, key bindings and the control hints already learnt are kept.

**The menu comes first (25 December 2026; test: `play.js --menus`).** The title used to come up only when the whole
mission was built. Now `boot()` in `js/main.js` shows it as soon as the page is there and builds the world behind it in
small steps (`MO.level.steps`, the two guns one by one with `MO.weapon.ahead`, the three men one by one), so the menu
answers in between; a bar along the foot of the title (`.t-load`) says how far it is. Missions, Story, Settings and
Controls work meanwhile. What needs the world (Deploy, Continue, a film) goes through `whenBuilt`: pressed early, it takes
the mouse on that press, brings the loading screen back (`#boot` loses `away`) and goes in by itself when `booted`. Measured
in the cloud workspace: the menu after 0.5 s in place of 7 to 10, the whole mission built in the same time as before. A
new step of the start must be short, or be split. `window.__ready` still means that everything is there. Asking for the
shaders and the pictures earlier was tried and took longer. Warzone still loads first and then shows its lobby.

**When something goes wrong (22 December 2026):** settings of the wrong kind or out of range go back to their
defaults (`js/core.js`); if a step of the start fails, the loading screen says so and has a Reload button (with no
graphics at all, the site's own box, `#autores-no3d` in `autores.js`, covers the page, so the button goes into that box; Warzone does the same); if the
browser takes the graphics away (`webglcontextlost`), the game pauses and `#glost` offers a reload, since every
texture was drawn on the card at start-up. The campaign closes with one too, after mission 8 and before its grade
(`MO.cine.film('end', …)`, played by `ending()` in `main.js`; the Story screen has it again once the mission is
done; `?nocine` skips it). Each mission opens with a short film, 17 to 27 seconds, played in the mission's own world
by `js/cine.js` (`MO.cine`) from the shot list `story.js` registers for it (`MO.cine.film(id, fn)`): a drawn
campaign map with the route so far (a 2-D canvas, `SHEETS` and `drawMap`), then letterboxed shots with captions
(soldiers walking in, Marcel's lorry, the target seen from a distance, someone speaking to you), and a last shot
that flies into your own eyes, so play starts where the film ends. Mission 1's is the longest: the glider on tow
over the coast, the flak that cuts the rope, the fall, black, and waking beside the wreck. A film's coordinates are
that mission's map, so if a map moves its start, road or targets, check its film
(`node e63334287a3deaa3/ironveil/tests/play.js --films`, which plays every film to its end and tries Skip; the walk
shot finds its own clear ground and camera side from the path grid, the others are fixed points). The film plays by
itself only the first time a mission is started (`seen: {id: 1}` in the save, a new field older saves simply lack),
never on Retry or from a checkpoint; `?cine` plays it every time and `?nocine` never (the tests use it). Skip: the
button in the corner (a 48 px target on touch screens), or one press of Space or Enter; it goes to the film's slide,
see Less story below. While a film runs the mission state
is `cine`: nothing can see or hurt you, the gun and HUD are hidden, the squad is hidden until a shot wants it, and
everything the film added (actors, props, looping sounds) is removed when it ends or is skipped (`Stage.clear`).
Every line of it has its Spanish in `es.js`.

**Less story, and all of it skippable (25 December 2026, an owner's wish):** one press of Space or Enter, or the Skip
button, leaves a film for one plain slide (`#c-brief`, `C.skip` in `js/cine.js`): the place and time, a title and three
short lines that say what happened, why it matters and, in brass, what to do. The words are `MO.story.briefs` in
`js/story.js`, a slide for each mission and one for the closing film. The slide waits; Space, Enter, a click or the
button starts the mission. It takes no press in its first 0.3 s, and a key held down counts once, so nobody runs
through it by accident. The film's actors, props and sounds are already gone while it is up, and the camera stands at
the start point behind it. The mission state is still `cine`. The films were cut from 27 to 35 seconds to 17 to 27 (the
closing one from 42 to about 28): a new film gets a map, the place and the way in, and only the words you need. The
long telling is still on the Story screen. Dunning's first radio line in each mission said the film's words again, so
it is gone: the radio opens with what to do. A new mission needs its slide and the Spanish;
`tests/play.js --films` checks both.

**Men in the films look like men (25 December 2026).** Two helps for telling men apart in a fight spoiled the films. The
squad's pale blue arm bands grow with distance, and in a film nothing sized them for the squad, so they were glaring
plates: `Stage.step` in `js/cine.js` does it now, and `EN.bandSize` goes by how far off a man looks, so a film's long lens or
a scope counts. And on Low the light that picks out men past 24 m (`uFar`, `js/sky.js`) made them white: it is 2.5 at most
while a film runs, and back as it was for the mission (`strike` in `cine.js`).

**The arm bands bend with the sleeve (27 December 2026).** A band used to be a stiff tube hung on the upper arm, so a bent
elbow pushed the sleeve out through its lower edge and the band looked torn. `EN.armBands(s, h, name)` in `js/enemy.js` makes
them for both games now (the squad's here, both sides' marks in Warzone): each point of the cloth follows the same bones as
the sleeve under it. The band is 11 cm tall, and is drawn 3.5 cm nearer than it is, so a fold in the crook of the arm can't
bite a piece out. The two bands are children of the soldier's `group`, not of the arm bones: to find one in a script, use the
arm bone, and to size one, set `userData.grow` (wider, taller), never `scale`.

**Mission 1, Night Drop** (`js/maps/hamlet.js`; reworked in December 2026 to play as a fight through dug-in
positions, longer and harder, instead of a quick run across open ground): a Norman hamlet at night in the rain; you
start in a quiet field beside the crashed glider, out of sight. The three flak guns are spiked in order (farmyard,
orchard, church: each target is `locked` and its marker hidden until the one before is done). The lane is covered by
a machine-gun nest, so the way to the farm is a head-high trench across the glider field and through a breach in the
farm wall into a small walled court (a checkpoint). The only way on from the court is through the farmhouse, which
is held: in by its west door, through two lamp-lit rooms, out by the door on the yard where the gun is
(`PR.farmhouse` in `props.js`: stone walls, a plank floor, a beamed ceiling, doorways 2 m wide so the path grid gets
through, and windows with a sill you can kneel behind and shoot over; no rain falls inside). Two more men used to come
from the barn as you reach the court; since 24 December 2026 both come only on Veteran, one on the other levels, and
none once you have fallen there (`barn()`; a page opened again has forgotten the fall): a scripted beginner on Regular fell 2.3 times before the first gun, and
now 0.5 times. The farmhouse's windows look onto
the gun pit and its east window onto the side of the machine-gun nest, which cannot turn that far; gun B sits at the
end of a trench that fills the only gap in the orchard wall; the lane north of the crossroads is covered by a second
nest, and the way round is a roofless ruined cottage whose back is the breached wall of gun C's yard. More soldiers
come out as you reach each position (the triggers in the mission's `update`; never more than 16 standing), on top of
the reinforcements each blast brings. It ends by holding the wayside cross for 45 seconds (`exitHold`; a checkpoint
when the hold starts, which is when you reach the sandbags in front of the cross), not by touching it; in its last
seconds three more of the stick run up the lane to join you. Ammunition is stacked by the cross (a HUD marker once
the hold begins): walking up to it refills both guns' reserves and your grenades, the breath before the last fight.
The cross is held from two staggered sandbag walls, and the way in between them is wide enough for the path grid, so
the squad and whoever attacks come through it too (until December 2026 a single wall closed the lane to everyone but
the player). Overhead, every gun still standing fires tracer into the cloud, shells burst up there, two searchlights
sweep and transport aircraft cross; now and then, while a gun still stands, one of them is hit, burns, rolls away
and comes down beyond the hedges. Nobody notices you during a mission's opening title card.

**Shooting:** a headshot always kills; the head and body hit zones follow each soldier's real pose (aiming and
kneeling move the head forward). A hit on a soldier shows blood where the round went in and came out, leaves a wound
mark on him and makes its own sound (dust and grey holes with blood off; `wounds.js`); a hit that does not kill
moves him the way it went (see `enemy.js`). Aiming holds the sights well in front of your eye and shows a small
dot-and-ring reticle (`#ads`). Aimed, the M1 rifle brings things twice as near (its `zoom` in `GUNS`, December 2026:
it is the gun for distance), the Thompson the usual (about 1.4 times at the default field of view); turning slows by
the same ratio.

**Mission 8, The Radio Mast** (the winter mission and the last since December 2026: it was mission 2, in Normandy
three hours after Night Drop, and is now set in the Ardennes on 22 December 1944, so the missions that came after it
each moved up one; `js/maps/compound.js`): a fenced signals compound in the woods with three ways in (the gate,
whose approach road is covered by a machine-gun nest; a drainage ditch under the west fence; a broken stretch of
fence behind the generator); silence the transmitter inside the concrete bunker and bring down the 32 m lattice mast
(it topples), then reach the treeline. The woods fill the whole map, with the same 125 trees and 53 bushes on every
quality, since trunks are cover (until December 2026 a cap on the number of trees stopped the rows short from the
north, so the woods you start in were bare on every quality, and on Low bare up to the fence). Inside the fence it
is a dug-in position since December 2026: a second machine gun by the north fence covers the yard and the mast, and
a head-high trench runs from behind the huts to the bunker's door, out of that gun's sight and onto its blind side.
The bunker's doorway is 2 m wide so the path grid has a free cell in it: soldiers and the squad go in and out.
Once the alarm is raised Hale and Marsh run in from the road to join you; with both targets down
the enemy shells his own compound: the shells fall round you until you are through the fence, then behind you, and a
patrol of four (`WOODS`) comes in from the trees to cut you off, once (`st.cut`; 25 December 2026, test:
`tests/woods.js`; until then the last 150 m were 41 s of running with nobody in sight). Every spot they start at must be
open ground with a way to you, 1.5 m to each side as well: the two in the west wood stood inside the map's edge hedge (x below -61
is hedge, below -65 nobody can get out), so two of the four men never moved. `tests/routes.js` now checks this on every map, with `L.woods` and `L.gates`. The generator is optional: blowing it
kills the floodlights and the sweeping searchlight. The searchlight spots you if you stand in its beam for about
half a second. Once the compound is alerted the radio calls the artillery: a 2:30 clock under the objective; if it
runs out, a barrage lands on you and the mission fails. The clock stands still while a charge burns on the
transmitter, and coming back in gives at least 90 s of it (`BACK`; 45 s before 24 December 2026). The barrage is
never carried over a checkpoint: until that day, blowing the mast as the barrage began saved a checkpoint that ended a
second after every retry, for good, and `onBegin` also mends a save already caught in it (test: `play.js radiomast`).
Since December 2026 it is the winter map (mood `snow`: see
The worn world below), its yard crowded with a burning lorry, a burnt car, sandbags and craters, a knocked-out tank
on the road in, and trees down in the woods.

**Mission 2, Bridge at Dawn** (`js/maps/bridge.js`; December 2026): first light (its own mood: a pale sky with the
sun just up in the east, drizzle, mist drifting on the water). A river in flood runs north to south with one low
stone bridge wired to blow; the east bank is yours (the field you start in, hedgerows, a checkpoint, a mill whose
wheel turns), the west bank theirs (nests, an inn, a walled orchard, a barn). Part one: cut the wires on the two
demolition charges on the parapets (hold E; these targets are `instant`: no fuse, no blast); once the roadblock at
the east end is clear there is a checkpoint behind its sentry box, out of sight of the gun across the river; a
machine gun in the north-west nest covers the length of the bridge and can't be flanked, so it is a job for the
rifle or a grenade. Part two: hold the bridge through three counter-attacks from the west bank (each start is a
checkpoint; soldiers can only cross by the bridge); the pause between them is 17 s, or ends some 9 s in once you are set: loaded, restocked, healed and at the sandbags (`W.ready`, 25 December 2026,
test: `tests/pauses.js`); ammunition is stacked at the east sandbags (walk up to it, every
20 s); the last attack brings mortars (a thump, then a bomb where you stood 2.6 s before; see "Mortar bombs" below).
When the third attack is
beaten a tank of ours (plain olive, no markings) comes up the east road and the mission ends where you stand.

**Mission 3, Rail Yard** (`js/maps/railyard.js`; December 2026): the next night, in the rain, a rail yard on the
edge of a town. Eight tracks run east to west between a wall on the south (the road and the town behind it) and one
on the north; rows of parked wagons make lanes about three metres wide, with gaps between them to cross by. On the
fourth track a fuel train stands with steam up: an engine (smoke from the chimney, steam at the cylinders, now and
then a hiss) and six tank wagons. An engine shed with a cold engine inside (an aisle either side of it), a water
tower and coal heaps fill the north-west corner. You start in the town's back gardens and get in through a bomb gap
in the south wall or the gate, which a machine-gun nest covers from inside. The job: satchel charges on three of the
tank wagons (A, B and C, `instant` targets on the lane south of the train). Setting the first lights one fuse for
all three, a 3:00 clock under the objective. A second machine gun at the engine's end of the train looks straight
down that lane; a pile of old sleepers against the train just east of each charge is the cover (crouch behind it).
Setting all three sends you up the coal stage by the north gate to watch the train go up; then the way out opens,
the truck behind the engine shed (see Rail Yard's last part above). Reach it and it drives off (`exitHold`: the
script ends the mission). If the clock runs out with all three set, the train blows wherever you are and kills
anyone within about 15 m; if it runs out before all three are set, the mission fails. When the yard is alerted the
floodlights come on and help comes in from the gates, with more after the second and third charges. Checkpoints:
getting into the yard unseen, each charge, and the blast (back from a checkpoint with the fuse lit, the clock is at
least 1:30). The tank wagons with charges are drawn as their own group (`L.fuel`) so the blast can scorch them;
their colliders are part of the map. Its props are in `props.js` (track, goods wagons, tank wagons, open and flat
wagons in rakes, a steam engine and tender, the engine shed, a water tower, a signal box, a buffer stop, sleeper
piles, coal heaps and the satchel charge), and it added two textures to `tex.js`: `boards`, painted planks that take
a tint (the wagons, `wagon_red`), and `soot`, grimy black paint with no rust chips (the engines and tank wagons,
`loco_black` and `tank_grey`). A material's colour (`c`) only shows
where its texture sets `s.tint`, which starts at 0. The `planks` texture set none until 26 December 2026, so
`planks_dark` (doors, frames, beams, wheels, stair rails) was the same grey as plain planks; now it is about two
thirds as bright and browner, and plain planks are unchanged. The coal, which borrowed the `stone` texture with a near-black colour, was heaps of pale
stone for the same reason. Since 26 December 2026 coal has a texture of its own (`coal`: lumps with small broken faces, some that glint),
with the black in it.
Two more presets: `charred` (`soot`, nearly black and barely wet) takes the place of the scorched tank wagons' paint
once they blow, and `concrete_in` is concrete the rain doesn't wet, for the floor under the shed's roof. `PR.truck`
takes `o.open`, an open dark back, for the truck you escape in. Once you are in it you can't be hurt (`P.god`, set
by the map and cleared again just before the mission completes, so it never carries over into the next mission). The
wagons' running gear leaves out the wheel flange on Low, where it is hidden behind the wheel. The yard is the
heaviest map: about 577k triangles on Low (196k of them the copy the shadow pass draws) and about 1.0M on High (248k
of them that copy), most of it the 64 parked wagons and the six of the fuel train.

**Seeing in the yard** (28 December 2026). The night light of `fire` in `js/sky.js` (only this mission uses it) went
from 1.35 to 3.4, because the dark side of a wagon was one black shape and the lanes between two rows could not be
read; the sky stays black. It is a look only: guards do not read light. The one rule about dark places is a mission's
own `shade`, and only the château has one. The goods wagons' boards (`boards` and `wagon_red` in `js/tex.js`) are a
duller red with soot, chalky patches and dirty water marks; they had bright pale dashes all over that looked like snow.
Each of the three charges has a hand lamp on the ground beside it; only the first had one before.

**Mission 4, The Clocktower** (`js/maps/clocktower.js`; December 2026): the evening after the rail yard, at dusk, a
market town inland. Marcel, the driver who got you out of the yard, has the plans of the coast batteries in his coat
and has to walk across the town square, and you keep him alive from the clock tower with the scoped M1903
(`guns: [2, 0]`: the rifle in your hands, the Thompson slung). The town is terraces of stone and plaster houses
(`row()` in the map: widths and heights vary, neighbours are never the same height, and only the two end houses of a
row have windows in their gables) round a square with a fountain, a column, market stalls and a café with an awning;
the main street runs east to west along the north side of the square, past a checkpoint at its west end, two streets
run south from the square's corners, and a back street runs behind the houses north of the main street. The tower
stands on the north side of the square: 7.6 m square, with a door north (from a courtyard off the back street) and
south, an open-well stair round the walls (four flights of twelve quarter-metre steps, a landing in each corner) to
the belfry floor at 13 m, an arch in each wall, four clock faces and the bell. You start in the gardens behind the
town, come through a passage into the back street, cross it into the courtyard and the tower, and climb; a lookout
in the belfry watches the square, not the stairs (a soldier with `perch` in `enemy.js`: he stands at that height on
a floor the path grid knows nothing about, turns, looks and fights, but never walks). The belfry's sill is thin and
0.85 m above the floor: standing at an arch you see the square, the main street both ways and the mouths of the
streets south; kneeling leaves only your eyes over it, and lying down hides you.
Six men hold the way in: a patrol in the back street, two at the courtyard gate, one walking the courtyard, one inside
the tower and the lookout. Until 25 December 2026 none of them was there: `skipPost` is asked before `onBegin` sets the
first phase, and it left out the part "behind you" (a mission's `skipPost` must read a missing phase as the first one).
`tests/play.js` now counts the men each mission begins with.

**The watch:** Marcel (a civilian rig, kind `c` in `enemy.js`: a long belted brown overcoat, a beret and a satchel,
nothing in his hands, his arms swinging as he walks and over his head when he is pinned down) walks a set route
(`ROUTE`) from the west end of the main street, stops at the checkpoint to show his papers, and crosses the square
to the south-east street. Four times on the way the men posted along it go for him and more run in (`WAVES`: the two
at the checkpoint and one from the end of the street; then up the south-west street with the sergeant from the café;
then from the east end; then up the south-west street behind him). They are soldiers with a `focus`, an object the
mission gives them (a position, `ay` where to aim, `live`, `hit(by, weapon)` and `shotAt(by)`): while it lives they
hunt it and not you, unless you come within 20 m of one or hurt him (`hunt` in `MO.TUNE.enemy`). Every shot at
Marcel is checked against cover when it is fired, as a shot at you is, and the focus's `from(soldier)` lets them
shoot only from where you could see them from one of the arches, so nobody hits him from ground you cannot cover:
elsewhere they keep closing in. With hunters near, he runs to the nearest place they cannot see and you can, and
kneels there; with none near, he walks on, hurrying once they know him. His health (`MO.TUNE.courier`: a rifle hit
takes 6.5 of his 100, a submachine-gun round 3.2, before the Difficulty setting, and it comes back after 7 s without
a hit) is a bar under the objective, and if he dies the mission fails.

The belfry is not out of reach (25 December 2026, test: `tests/stairs.js`): during the watch, whoever is after you comes
up the stairs (`comeUp`, `WAY`, with `enemy.js`'s `climb`, as at The Battery), one man at a time, called out as he steps
onto the first flight, about seven to twelve seconds before he fires; then he goes round the bell till he sees you. The next is sent
nine seconds after he is down. Nobody is sent while Marcel is under fire or under 55 health, so they fill the gaps
between the waves; leave the belfry, or let the shelling start, and he turns round. Until then they ran round the foot of
the tower for as long as you stayed up there.

**Getting out:** once he is out of the square, whoever is left comes for you, and five seconds later mortar bombs
fall round the tower (a falling whistle, `incoming` in `audio.js`, then the burst); the roof is hit after about 8 s
(the bell swings and rings, `bell`), and after 17 s the belfry takes a direct hit that fails the mission if you are
still above 9 m (a "Get down" clock under the objective). Until you are on your way down, a Stairs marker shows
where they leave the belfry floor (`STAIR`), since you are facing the square with them behind you. At the foot of the stairs the town is awake: men in the
courtyard, a machine gun at the east end of the back street, Hale and Marsh waiting in it, and help coming in from
both its ends. Through the bakery (a box of ammunition by the oven), out of its back door and across the gardens to
the truck in the orchard lane (`exitHold`; once you reach it you can't be hurt). Checkpoints: inside the tower, in
the belfry, halfway across the square (only if nobody is after Marcel at that moment), when the shelling starts, and
at the foot of the stairs; coming back to a later one leaves out the soldier posts of the parts behind you
(`skipPost`). The map has its own sky, `dusk` (below), and `PR.house` (`props.js`) takes `o.ends`, which gable ends
have windows (`'l'`, `'r'`, both, or `''` for a house in the middle of a terrace). Since mission 4, a soldier's hit
shapes stand on his own feet: they were measured from the ground, which for the lookout 13 m up made his body a
column reaching down to the street.

**Mission 5, The Battery** (`js/maps/battery.js`; December 2026): the night after the clock tower, on the Normandy
coast. Marcel's plans show four big guns in concrete casemates along the dunes, still shelling the beach where the
supply ships land, and the ships come back at first light. You go in with Dunning, Hale and Marsh, the Thompson in
your hands and the M1 rifle slung (`guns: [0, 1]`). The map, from north to south: the fields you start in, with
hedges, a ruined barn and the road the lorries use; a belt of wire right across at z -10, with a road gate at its
east end (a striped pole and a sentry box); a sap at x -42.5 that runs north through the wire into the trench line;
the trench line, bays 16 m long zig-zagging along the north foot of an earth bank from the command post's door at
the west end to the point at the east (walls 1.8 m high, two machine-gun nests laid north over the wire); under the
bank, the gallery, a lit concrete corridor 3 m wide and 2.8 m high from x -60 to 60 (caged lamps, whose light hangs a metre under the ceiling, over
half a metre below the bulb: level with the lintels and the air duct it left their undersides navy blue; trolleys, store
rooms to the north at x -32, 0 and 32, the middle one the crew room with bunks, a branch south to the back door of
each casemate, a machine gun at the east end laid down its length, and a door out at each end); the command post at
its west end (the officer at the map table, the wireless operator and the man at the periscope, all with their backs
to the door); the four casemates at x -48, -16, 16 and 48, each 13 m by 12 m of concrete, the gun laid south through
a wide slot over the beach, with a shell rack at the back; on the point to the east, the fire-control post, a block
of concrete with a stair up its north face to a roof 4.5 m up behind a parapet, and a flak gun's pit beside it; and
the dunes, the beach (posts with mines on them, steel hedgehogs, wire), the sea, and the landing craft run up on the
sand with its ramp down, rocking on the swell. Outside the concrete the ground is earth under the grass, and the
open fields stand a little higher than the tracks, the road and the trench, so only their real hollows hold water
(until December 2026 the bare patches showed the cobbles underneath, and a field full of shallow pools caught the
low moon as one white sheet, like ice).

**How it plays:** through the wire by the sap, along the trench line to the command post, through it into the
gallery, and a charge on the breech of each gun (`coastGun` targets, `fuse: 14`). The quiet way is open: the
sentries on the way in face away from it, so you can take them with the knife, and the nests' arcs (`arc: 0.75`)
leave out the sap and the hedge gap leading to it. Until the alarm the guns fire at the beach in turn, one every 34
to 50 s divided by the number still firing (about every 10 s with all four): a flash and blast out of the slot,
smoke drifting out to sea, the barrel running back and forward, and, if you are under the bank, the lamps nearly
going out (`gal` on their lights) and dust coming down from the ceiling. After the alarm a gun fires only while a
man is still in its casemate. If they see you before the guns go, the alarm sounds and help comes up the road, round
the west end of the bank or in at the gallery's doors; the first gun to go wakes the whole battery anyway
(`M.alarm`), and after each gun more men come down the gallery from both doors. The last gun, whichever you
left for last, is guarded: three men come in at its end of the gallery when you are within 24 m of it (`st.guard`, 25 December 2026;
test: `tests/pauses.js`), where there used to be nobody at all. The men a gun brings do not wait for the bang:
from the second gun on they set off while its charge burns (14 s), once nobody has been on you for 2 s (`burn` and `st.sent`, `next` in
`js/maps/battery.js`, 26 December 2026), and are not sent again when it goes up; two men come during the last gun's fuse. That took the
longest stretch with nobody to fight from about 35 s a gun to about 16 (same test). The first gun still brings them with its bang: until then
they may not know you are there. With the fourth, men come up the
road and out of the trench line's east end, and there is a man on the post's roof (`perch`). Up the stair, and fire
the red flare from its box on the roof (`flareBox`: an `instant` target 4.5 m up, `y0`, whose `foot` is the walkable
spot at the foot of the stair, which `__mo.reach()` checks instead of a spot round the target). The flare climbs
about 45 m, then sinks slowly and drifts for 48 s, and the sky's fill light goes up to half way to red while it
burns (`tint()` in the map, on `MO.sky.hemi`). Then hold the roof for 60 s (`HOLD`, a "Hold" clock under the
objective) against three counter-attacks, at 1, 21 and 41 s, up the road and along the trench line, the last the
biggest. From the second on, one man at a time comes up the stair after you (`comeUp`, with `enemy.js`'s `climb`, as at
the Rail Yard), called out as he steps onto it, the next a few seconds after he is down; and grenadiers can reach the
roof (`lob` aims at the floor you stand on, not at the ground under it). The minute runs only within 14 m of the post.
Until 24 December 2026 nobody could get at you up there and standing in the middle of the roof won it every time.
Meanwhile the ships' shells land two at a time every 4 to 7 s on the road, the fields and the trench line,
never within 26 m of you, each with the falling whistle 1.1 s before it lands; a shell kills soldiers within 10 m
and can hurt you within 9 m if nothing is in the way. When the minute is up, go down the stair and along the beach
to the boat (`exitHold`): once you reach it the coxswain shouts you in, nothing can hurt you, and 2.5 s later the
mission is over. Ammunition is in the crew room while the guns are the job, and on the post's roof from the fourth
gun on. Checkpoints: in the trench past the wire, at whichever end of the gallery you come in at, after each gun (in
the gallery by its branch), at the flare, and on the roof when the hold is over.

**The soldiers, by part:** every post has a `part` (the wire, the west end of the trench line, the command post, the
gallery, the casemates, the east end of the trench line, the point), and `PART` gives the phases each part is posted
in (the phases, `PH`, are `out`, `trench`, `gal`, `guns`, `point`, `hold` and `boat`). The parts ahead are posted
only as you get near them (`spawnPart`), a restart leaves out the parts behind you (`skipPost`), and a man killed at
his post stays dead after a checkpoint (`st.dead`, the posts' numbers, kept with each checkpoint). Men still at
their posts in parts you have finished, far from you and out of your sight, are stood down as the fight moves on
(`standDown`): on going into the gallery, the ones at the wire who never knew you were there, and with the fourth
gun, all of them, when the help still queued for the gallery is dropped too. That keeps the number alive to about 20
at most, which matters because `EN.wave` sends no more help while 16 are alive: before the stand-down, the hold's
counter-attacks could wait behind men left at the far end of the battery.

**Shared changes for it:** `ground.js` takes a `sea` z from the mission (`def.sea`), past which the world outside
the painted mask is open water instead of fields; `PR.backdrop` (`props.js`) takes `skip(x, z)`, so there are no far
hills out at sea (`def.backdropSkip`); the rain leaves out the first eight roofed boxes in `MO.props.dry` instead of
three (`NDRY` in `fx.js`), so on maps with more roofs it now stops under more of them too; a reinforcement gate can
give its own spread, `r`, for a gate in a narrow place such as a trench (`enemy.js`); and `__mo.reach()` (`main.js`)
checks a target more than 1 m up by its `foot` and leaves out a checkpoint that is up on something. Measured from
six places (the fields, the trench line, the gallery, a casemate, the roof, the beach) with the first three parts'
soldiers all posted, a frame is at most about 430k triangles and 320 draw calls on Low and 1.2M triangles and 650
draw calls on High; inside the gallery the world outside is still drawn (nothing hides what is behind walls), which
is the first place to look if it needs to be cheaper. No mission is listed as coming soon now (`MO.missions.COMING`
in `js/missions.js` is empty).

**Mission 6, The Crossroads** (`js/maps/crossroads.js`, with the tank in `js/tank.js`; December 2026): dawn on 11
June 1944, two days after the battery. Les Quatre-Chemins, a village where four roads meet, is the only road north
for the enemy's armour on this part of the front, and the two men still holding it, Abbott and Reyes, are all that
is left there. You come in with Hale and Marsh, the Thompson in your hands and the M1 rifle slung (`guns: [0, 1]`),
to hold it until a relief column comes up the north road. It is the first mission where you defend instead of
raiding, and the first with armour. The village: two roads 7 m wide cross at a square (a well, a tree, a signpost),
and terraces of houses (the town's `row()`, as in The Clocktower) front them 6 m out from each road's centre line,
with gaps between the rows for lanes; in the village the setts (`cobble` in `js/tex.js`: squared stones laid in 22 rows to 3 m, each row with its own height and
  stone widths, earth packed into some joints; until December 2026 cracked-glass shapes that read as crazy paving) run from house front to house front, and out of it
the roads are earth and gravel. A barricade of sandbags with a cart behind it closes the south road at z 11.5, with
five steel hedgehogs 14 m further out; the bakery (a two-room `PR.farmhouse` with its door on the barricade side)
stands just behind it on the east side of the street. Gardens (low walls, two sheds, apple trees) lie behind the
west side of the south road and an orchard behind its east side, with hedged fields all round. West of the square,
at the end of a lane, is a walled farm: a chest-high wall (1.4 m) with gates east, west and south, the farmhouse
along its north side with a door front and back, and an open barn along its south side. Doorways and gaps are 2 m or
more wide and centred on whole metres, so the path grid gets through them, and the open fields stand a little higher
than the roads and lanes, so only the hollows listed in `PUDDLES` hold water.

**How it plays** (the phases, `PH`, are `setup`, `w1`, `w2`, `tank1`, `fall`, `hold`, `tank2` and `relief`): you get
down to the barricade with Abbott and Reyes (the first attack starts when you get near it, or after 45 s; `lean`:
during it, when you have not fired or thrown anything for 15 s, your own men hit a quarter as often, because they
used to beat that attack without you), and the
attack comes up the street and through the gardens and the orchard either side. When it is beaten (a checkpoint)
there is a breath, with ammunition behind the barricade (they set off after 8 s, or as soon as you are loaded, restocked and healed,
`st.off`; `st.sent` is when it is announced, 25 December 2026), then a second attack by the east road under mortar fire
(`mortar()`: a whistle, then a burst 1.15 s later on open ground 8 to 22 m from you, every 2.6 to 5.4 s). When that
is beaten (a checkpoint), the first tank comes up the south road, stops at the hedgehogs and shells the barricade,
with three men posted round it and a few more coming up behind: you go round through the gardens to the west and set
a charge on its engine deck from behind. That starts the fall-back: more armour is coming, so everyone goes back
through the square to the farm, under mortar fire and with an attack following (Abbott's and Reyes's posts move to
the farm's west and east gates). Once you are in the yard (a checkpoint) the farm's west side is attacked, and when
that is beaten, or after 80 s, the second tank comes in by the east road, turns up the north road and stops in the
lane mouth (a checkpoint), firing down the lane into the yard. It is 35 s on the road (43 before `road: 5.4` on its target, the speed of its first stretch, 25 December 2026), so two riflemen come ahead
of it over the fields to the west (`st.scouts`; not when you come back in at that checkpoint, where the tank has already
stopped); until 25 December 2026 there was nothing to do but wait. Those two were beaten in about ten seconds, which
left 24 s with nobody there, so since 26 December 2026 two more set off as soon as they are, between 11 and 24 s in,
and you are told; a player still busy with the first two never gets the others on top (test: `tests/lull.js`). You go out through the farmhouse's back door and
round by the fields to the north road, and set a charge on that one too; then the relief column's two lorries are on
the north road (`L.relief`), and you go and meet them. Each tank's own checkpoint (`cp` on its target) is for after
it blows.

**The tank** (`js/tank.js`, loaded after `squad.js`) is built in code: a medium tank in worn dark yellow
with soft-edged green and red-brown bands, chips, dust and rain streaks (`paint_armour`, its own texture `armour` in
`tex.js`; only this tank uses it, and it is matte so the big flat plates don't mirror the sky), with a plain
chevron on the turret, spare track links hung on the hull, turret and glacis, a tow cable, stowage, sloped armour, road wheels that turn and track links that run
round the sprocket and idler (each track at its own speed as it turns), a turret that turns at a limited rate, a gun
that rises, recoils and fires high-explosive shells, and two machine guns, one in the hull and one beside the gun.
It drives down its route (`route` on the target, a list of points) without steering round anything, so routes keep
to the roads; it stops now and then on the way for a shot, and at the last point it turns on the spot to its parked
heading (`face`), one track forward and one back, parks and fights from there. It sees you up to 85 m (less crouched
or prone), over its own hull too (its own colliders don't count in `look()`; until 25 December 2026 they hid whoever
stood within about 35 m in front of its gun), remembers where it saw you for 11 s and hears your shots up to 60 m. Its first shell comes 3.2 s after it
sees you, then one every 7.5 to 9.5 s, and shells at the same place land closer each time (5.5 m off, then 3, 1.6
and 1: the first is a warning to run, and never bursts within `warn`, 2.6 m, of you unless walls all round leave no
other spot. On Veteran it took 55 of 100 health as a rule, twice Regular's, because his better aim and the harder hits
both counted; now the first one is aimed as on Regular and keeps about 3.1 m away, so it costs you the same, about 30, and only
the later ones are Veteran's), starting again from the first when you move 3 m (test: `tests/tank.js`); a shell hurts you within 7.5
m (150 right at it, falling off with the square of the distance) and soldiers within 8 m. Its machine guns fire
bursts that walk onto you, each round hitting by the same odds as an enemy machine gunner's, and standing in front
of it while it drives costs 45 health a second. All its numbers are `MO.TUNE.tank`. The links and the cable are drawn in `wreck` (rusty plate): `steel_dark` is
near-black metal, and no tint makes it look like worn steel. None of the hung kit has a collider. Bullets spark off it and
grenades do nothing: only a charge on its engine deck stops it (a target of kind `tank`, `PR.target.tank`, which can
only be planted from the ground and only once it has parked, `t.locked`; its marker hides while it is away or
wrecked, `t.hidden`, and follows it as it drives). The charge wrecks it: the turret lifted and knocked round, the
gun down, the commander's lid blown open, the whole tank blackened and burning, and a second later the ammunition
going up with a jet of flame out of the turret. Its colliders are three boxes along the hull (the front, the middle
with the turret, the engine deck) that move with it (`MO.phys.moveBox`), and the path grid is rebuilt round it when
it parks. The mission works it through `t.tank`: `go()` sends it down its route, `place()` puts it parked at the end
(for coming back in from a checkpoint), `off()` takes it away, `state` is `off`, `drive`, `park` or `dead`, and
`t.onPark(tk)` is called when it parks. Its engine and tracks are looped sounds that follow it and rise with its
speed (`tank_engine` and `tank_tracks`, played through `A.loop` in `audio.js`), and its gun has its own crack and
roll (`tank_gun`).

**The soldiers:** the attacks are waves (`EN.wave`) from gates in the fields south, on the east road and in the
fields north-east, and west and north-west of the farm; the only posts are each tank's escort (`part` `t1` and `t2`,
posted when that tank parks, `spawnPart`), so `skipPost` is always true, and a man killed at his post stays dead
after a checkpoint (`st.dead`). Abbott and Reyes are squad men with a post (`MO.squad.add`'s last argument,
`{x, z, face}`): each goes to his post and holds it, facing out and kneeling to shoot, and does not follow you; Hale
and Marsh follow you as in the other missions. An ammunition box behind the barricade (until the fall-back) and one
in the farmyard's corner (from then on) restock you when you walk up to them.

**Shared changes for it:** `tank.js` (new); `squad.js` (a man's post); `phys.js` (`moveBox`, a collider that moves
without leaving dead copies in the grid cells behind it); `mission.js` (a target's marker reads its place as it
draws, so it follows a target that moves); `audio.js` (`A.loop`, a sound that runs while its owner keeps asking for
it and fades out 0.4 s after the last call, and the tank's three sounds); `tex.js` (`paint_armour`); and
`tests/play.js` (a route step `['ready', id]` that stays put, fighting, until that target can take a charge, and
this mission's route: the scripted player plays it through in about four and a half minutes). Measured from eight
places (the start, the barricade, the square, the gardens, the orchard, the farm, the north road and from 8 m up
over the square), a frame is at most about 330k triangles and 180 draw calls on Low and about 930k and 330 on High,
less than The Battery measured the same way (390k and 310 on Low, 990k and 600 on High).

**Mission 7, The Château** (`js/maps/chateau.js`; December 2026): the night of 13 June 1944, two days after the
crossroads. The armour you stopped there came on orders from a corps headquarters in the Château de Mérival, a few
kilometres behind the enemy's line, and the plans for their next attack are in a safe in the general's study.
Marcel, who drove supplies to the house before the war, brings you, Hale and Marsh to the woods north of its park,
and Dunning talks you through it on the radio; the Thompson in your hands and the M1 rifle slung (`guns: [0, 1]`).
It is the first mission fought mostly indoors. The house is 40 m by 16, two storeys and a mansard roof (slate,
dormers, a pediment over the centre, four chimneys), its fronts in stone with quoins, bands and pilasters. Only its
ground floor is walked: a corridor along the north side, the kitchen across the west end, and off the corridor the
salon (now the officers' mess: the long table, a piano, the fireplace), the hall (a black-and-white floor, the stair
up its west side barricaded at its foot, sandbags inside the front door), the operations room (the old dining room:
the map table, clerks at their desks, filing cabinets, a wall map) and the general's study at the east end (his
desk, bookcases, a fireplace and the safe); a line of doors (an enfilade) also runs through every room along the
south side. The inside walls and ceilings are `plaster_in` (`js/tex.js`), painted plaster that has been looked after:
smoke-yellowed, a few hairline cracks and chips, and no `wall` number, so none of the outdoor weathering (fallen
plaster, brick, water runs, bullet pocks) reaches it; outdoor `plaster` made the general's rooms look like a ruin.
Doorways are 2 m wide and centred on whole metres and the inner walls stand on half metres, so the path
grid gets through every door. The upper floor is a hollow shell on a floor slab: most of its windows are glazed,
some lit, and the four with men posted at them (`perch`) are open, so those men see out and can be shot. Round the
house, inside a 2.6 m park wall: the lawn to the north with cedars and oaks, the walled kitchen garden with its
greenhouse, and a shed by the kitchen door; the breach in the north wall where a beech came down (the wall stepped
down either side of the gap, rubble, the tree with its root plate up); the formal garden to the west (box hedges
round four beds, gravel walks, an urn); the forecourt to the south (a fountain, two staff cars and a lorry,
sandbags), the drive down an avenue of limes to the lodge at the main gate, and the guards' huts in the south-east;
to the east the terrace, and the stable yard behind its wall, with the stables along its north side (a hayloft over
them), the coach house on its east side (its arch leads to the back gate), and on its south side the signals office
(a switchboard, a clerk, the radio against the back wall, the aerial on the roof).
The study's bookcases (`bookcase` and `shelf` in `js/maps/chateau.js`) hold single books, each with its own width, height, depth
and colour, some in matching sets with gilt bands and some leaning. They were blocks half a metre wide before, which read as
brickwork. The books take their sizes from the case's own random stream, so nothing else in the house moves.

**How it plays:** through the breach, across the lawn past its patrols (quietly if you can: if they see you before
you are inside, the alarm goes and men come from the huts and from the west, though the men in the house and at
its front stay at their posts: see `stays` below), and in by the kitchen door; through the house room by room to the
study, past fourteen men in its rooms and three at the front;
the maps on the operations room's table if you want them (an optional `papers` target); a charge on the safe's door
(`safe`: the door swings open and smokes when it goes), then the plans out of it (`papers`, an `instant` target that
is `locked` and `hidden` until the safe is open). The safe wakes the house (`M.alarm`): men come up the drive and
from the huts, men appear at the upper windows over the forecourt and the terrace, and a second lot follows 30 s
later. Out by the study's east door, across the terrace into the stable yard (a man in the hayloft door), and a
charge on the radio in the signals office so that nobody can warn the roadblocks; then through the coach-house arch
to Marcel's car at the back gate (`exitHold`: once you reach it nothing can hurt you, and 2.5 s later the mission is
over). Ammunition is in the kitchen until the alarm and on the terrace after it. Checkpoints: inside whichever door
you got into the house by, in the hall, at the safe, with the plans, with the maps and at the radio.

**The house keeps its posts (`stays`, 25 December 2026):** a mission may say which of its men stay where they are
although a call or a shot has reached them: `stays(s, x, z)`, read by `EN.shout` and the `shot` listener in
`enemy.js` (`s.post.part` is the post's part). Such a man turns to the noise and stands ready for 9 s, and joins in
only if he sees you himself, is hit, or hears you within 9 m. The Château uses it for the house and the front until the
safe goes up: for every call and shot while you are outside, and once you are in for anything more than `ROOM` (11 m)
away, so a fight in a room still brings that room and the next.
Before, each man hit on the lawn called the ones within 22 to 30 m of him, those were hit in their turn, and the calls
ran on through the walls. Six plays each with the weaker player (`--skill human`): before, 7 to 14 men on you at once
on the lawn and three deaths; now 3 to 6, and none. A first try used `ROOM` on the lawn as well: 6 to 10 men and still
three deaths, because one man of the house who saw you through a window called in the rooms round his own. `play.js
chateau` checks who joins in on a call and a shot on the lawn, a call in a room, and the alarm.

**The soldiers:** every post has a `part` (the lawn, the house, the front, the windows, the yard, the loft), as in
The Battery: `PART` gives the phases in which the parts posted from the start are kept (`skipPost` leaves them out
after), `LATE` the parts posted only when the alarm goes (`spawnPart`), and a man killed at his post stays dead
after a checkpoint (`st.dead`).

**Shared changes for it:** `props.js` (the `safe` and `papers` targets); `phys.js` (a path asked for from inside a
blocked cell, as by a man pressed against a wall, now starts from the free cell nearest his real position; it used
to start from the first free cell found, which could be on the far side of a thin wall, so he walked into the wall
and stuck there); `squad.js` (`MO.squad.near(k)`, a free place near you with nothing between you and it, used when a
squad man is put down at a checkpoint or catches up with you; one put down exactly where you stood had nowhere to
step aside to, and stayed in your view); `hud.js` (each compass label goes on whichever of the two rows it fits,
measured, and stays inside the compass; three marks close together used to print over each other); `tests/play.js`
(this mission's route, and where each death happened). Measured from twelve places (the breach, the lawn, the
kitchen, the corridor, the hall, the operations room, the study, the forecourt, the terrace, the yard, the signals
office and from 9 m up over the forecourt), a frame is at most about 470k triangles and 310 draw calls on Low (in
the corridor, with the house's men posted; 250k and 250 without them) and 1.04M and 590 on High, a little less than
The Battery on High.

**Content note and blood:** the first time the game opens a screen says it shows war violence and some blood
(`localStorage` `ironveil:terms` = `1` once accepted); Settings has a Blood effects switch (off turns hit puffs into
dust).

**Hurt, the HUD and the menus (December 2026, after Black Ops 2 and Ghosts):** being hurt puts blood on the screen
(the lens: `LENS` in `render.js`, its shapes baked once into a 512 x 512 texture): smears creep in from the frame,
corners first, with flicks, spatter and runs, further in the more of your cap you have lost (nothing until three
tenths of it is gone; on 22 December 2026 it was cut to about a fifth of what it was and is held off the middle of
the picture, `lensMid`, because at 30 health it had covered over half the screen and a fifth of its middle: Warzone
uses the same code); each hit throws a fresh splash on the side it came from; it dries darker and draws back as you
heal, and with Blood effects off it is grey-brown dirt (the old flat red tint is now only a moment's darkening at
the edges on each hit; the amounts are set in `player.js`). Health wears down: each wound (from a hit taken while
whole until you are whole again) heals to 90% of the cap before it, 100, 90, 81, 72.9 and so on, never under 40
(`capK`, `capMin` in `MO.TUNE.player`; under 40 the heartbeat and the grey "dying" look would stay on, and the test
player's retreat would never end); coming back in at a checkpoint and restarting give it all back, so it is the
price of a fight you came through. The health bar has no word over it; its end past the cap is hatched red and
flashes when the cap drops, and it stays faintly on while you are whole but worn. A round radar (`hud.js`, bottom
left, under the objective on touch screens, redrawn about 15 times a second) turns with you and shows the walls and
buildings from the colliders (baked once into a plan, again when one falls), the water, your view, the squad, the
targets and the way out, your ping and the north; the enemy shows only when he fires (a red dot for about 2.6 s) or
is in a fight with you in his sight, or one of the squad has him in his sights, and a tank while it has you in view.
Nothing on the HUD names what it is: no "Objective" or "Health", the opening card shows only the stamp (place and
time), and the status panel heads with the objective. The type is Black Ops One (big titles, chipped by a speckled
mask, `--grit`), Oswald (the interface), Teko (big numbers) and Barlow Condensed (small text), from Google Fonts;
the typewriter face is gone. `js/title.js` (loaded first, before three.js) draws the loading screen and the title:
dark, a masked soldier on the right, the menu on the left as a stack of thin bars, the chosen one lit, with a line
under it saying what it does (up and down or W and S move it; Deploy shows the mission's line), and on the loading
screen the mission and a tip. The soldier (rebuilt from scratch in December 2026, after the Call of Duty: Ghosts
poster; no skull, logo or national sign) is a close three-quarter bust of an operator in the soldiers' modern kit
(`gear.js`): a high-cut helmet in a camouflage cover with rails, a four-tube night sight swung up, a headset, a
black gas mask with amber eyepieces in clipped steel rings and a filter on the cheek, a knit hood, a plate carrier's
shoulder straps and a radio aerial, lit by a warm key that pools on his head and leaves the near half of the face
dark, a cold back light that rims the far edge and glows in the haze beside it, in the rain, graded nearly black and
white with grain. It is a square picture made by a signed-distance fragment shader of its own, without three.js (so
AutoRes never sees it), once: it starts only after the loading screen's first frame, its program builds off the main
thread where the browser allows (`KHR_parallel_shader_compile`), it draws in bands of about 20 ms and asks once a frame whether
the card is done with one (a WebGL 2 fence; waiting on the spot kept the menu away), is copied into both screens, and its graphics context is let go. On the title it pushes in slowly with a haze drifting over it (no
motion for players who ask for less); once the loading screen has faded it leaves the page with its copy of the
picture. A first visit's content note ("Before you play") has the title's look: the same picture behind it (copied
in while it shows, let go when it closes), a stencil heading and the two choices as bars. Since 22 December 2026 it
also has a **Show blood** box (`#n-blood`, off to begin with since 23 December 2026 (an owner's choice; a player who
had already saved settings keeps what they had), the same setting as Blood effects in Settings; ticking either sets
both). No gore, no hate symbols: the enemy wears a field-grey camouflage (a grey with green in it, about as dark as
the plain `wool_grey` 0x575c4c he wore before; the bluer grey before December 2026 turned pale blue under the moon,
so the enemy looked like ghosts) with charcoal and grey kit, and no markings but plain patches (`gear.js`); his
trucks and flak guns are a dark field grey too, `paint_field` 0x4a4d42 in `tex.js`: they were `paint_grey` until
December 2026, which the moon turned a pale toy blue, and `paint_grey` is still his kit, the mast, the lockers, the
bollards and the searchlight.

**The photo-real soldiers (26 December 2026, Arjun: the shared people in every realistic 3D game).** `js/real.js`
(`MO.real`), for the campaign and Warzone. The uniform, boots and hands are one avatar body of the shared people kit
(`soldier`, `_docs/site/peoplekit.md`), and so are the faces that show: the squad's (`stubble`, `crop`, `fair`), the
enemy sergeant's above his scarf (`goatee`) and Marcel's (`h_dark`, with the `duster` body as his coat; those two files
are only fetched for a mission whose `figures` has `c`). Everything worn over them (helmet, mask, vest, pads, pouches, the
winter smocks, mittens and leggings) and every weapon are still the ones made in code, and so are the skeleton, the
poses, the ragdoll, the wounds and the hit zones: nothing about how the game plays knows which body is drawn. `cut()` stands the avatar in the
game's rest pose with its fists closed, moves every joint to where `enemy.js` has it (`EN.J`) and brings its width at each
height and side to `body.js`'s figure, which is what the kit is cut to, so **`body.js` stays: it is the measure for the
fit and the fallback**. The cloth is the kit's own camouflage laid on by where a point is at rest, shaded by the avatar's creases
(`real_kit_camo_e/f`, `real_kit_snow_e`, `real_kit_olive_w`); boots, gloves and mud are vertex colours. A figure is as many draw calls as
before, give or take one for a face. The far copy uses the avatar's middle size and the shadow its smallest, drawn in by 1.6 cm so
the kit keeps its own shadow. The files come before the figures are built (`main.js` waits up to 25 s); if they don't,
`MO.real.on` stays false and everybody is made in code as before. `?coded` shows that. Small pictures on Low.
A face that shows is alive (`RP.face` in the kit: blinks, moving eyes, skin and eyes drawn as in the other games), brought to
this skull's size in `R.face`; two men with the same head share one material, so they blink together. The glow every figure
gives off at night (`uFig`, `tex.js`) is mostly taken off a face again (`fend`), or pale skin shone orange beside dark cloth.

**Files** (plain scripts on one `window.MO` namespace, loaded in this order by `index.html`): `js/title.js` (the
loading screen and the title menu, first of all: see Hurt, the HUD and the menus), `js/core.js` (maths, seeded
random, events, `MO.T` for words, settings and save), `geo.js` (`MO.Builder`: parts with a baked transform and
vertex colour, one merged mesh per material, UVs projected in metres, hand-written box colliders fitted to what you
see (a car is its running gear, body, bonnet, windscreen and seats or roof, about six boxes, so you can stand on its
body or roof and a round over the bonnet or through a burnt-out car's empty windows goes on through; a lorry is its
front, bonnet, cab, bed and canvas; a crate, a tent and a knocked-out tank likewise; until December 2026 each was
one padded box); bevelled boxes, lathes, extrusions, tubes, leaf cards; on Low quality a mission's world is built
with a lighter bevelled box, 44 triangles in place of 108, and a sandbag (`MO.sandbag`) with 42 in place of 108, because a wall of them is hundreds: the shape is
the same, only the roundness of the edge is less, and the weapon keeps the round one (the figures took it too until
December 2026's kit: on Low they now take the light one); and in the copy of the world that only the shadow pass
draws, each bevelled box stands in as a plain 12-triangle box when its bevel is up to 6 cm (a bigger one, as the
44-triangle light bevel), set by `shadowStand`: a shadow texel is about 8 cm on High and 16 on Low, so the shadow's
outline is the same, and the shadow pass draws back faces, so a caster a little bigger than the box you see never
darkens its own edges. December 2026: on High that copy went from 360k to 173k triangles in The Night Drop, 348k to
294k at The Radio Mast, 274k to 186k at the bridge and 604k to 248k at the Rail Yard, with the same picture (in the
same paused frame, under 1% of pixels changed slightly, along shadow edges and in wet reflections)), `tex.js` (the
texture families as small GLSL `surf(uv)` functions baked to albedo, AO/roughness/metalness and normal maps; the
material presets `MO.mat(name)`; the lines added to `MeshStandardMaterial` for world-space variation and rain
wetness, and for the rim of light on figures: skinned meshes, which are only the soldiers and the squad, get a thin
edge lit by the mood's `fig` light, more on what faces the sky, plus a trace all over, because a soldier at night
was a black shape against a black hedge and he is what you have to see first (the edge takes the colour of what he
wears lit by that light: until December 2026 it added the light's own pale blue, which made soldiers look like
ghosts); and three savings that leave the picture exactly as it was, checked pixel for pixel: a material's
occlusion, roughness and metal are one texture and it is read once instead of three times, a lamp, muzzle flash or
blast is not worked out for a pixel beyond its reach, and a material that sets its own colour, roughness and normal
from its own reads of the maps, `own: true` in `MO.patchStd` (the ground), leaves out three's reads of the same
maps; the baked occlusion/roughness/metal/height texture is 8 bits a channel, and the relief is worked out from a
float copy that is thrown away after baking), `render.js` (quality presets low/medium/high, the HDR target, the gun
pass (its own camera with a 43 degree view, narrower than the world's, so the gun and hands are drawn big in the
lower right as in modern shooters; 52 until December 2026, when each gun's hold `pose` in `weapon.js` was also moved
higher and closer), bloom, the final grade (with no colour fringing: until December 2026 it pulled red and blue
apart toward the edges of the screen, which turned anything a pixel fine, like distant chain-link in the
searchlight, into a magenta and green checkerboard); `R.warm()` builds every shader the scene can need and puts
every shape and texture on the graphics card, behind the loading screen and behind the fade at each deploy, so the
first shot, blast or soldier, or the first look round, does not stall a frame (it draws one frame with everything
shown, in view or not: until December 2026 only what was in view went up then, and the rest the first time it turned
into view). Since 25 December 2026 the loading screen first asks for all of them at once (`R.ask()`) and waits until
the graphics driver has them (`R.built()`, 12 s at most), so a driver that can builds several side by side while the
screen goes on moving; and each camera asks only for what it draws. Before, the whole world was also built as the
gun's camera would see it, 33 shaders of 73 that nothing ever used, and loading took about 2 s longer in the cloud
workspace. **Anything first made in a fight must be made once behind the loading screen too**, or the picture stops
while its shader is built: `MO.jobs.show` (the grenade a grenadier holds up, which used to stop it just when you had a
second to shoot him) and `MO.enemies.prime` (the ammunition pouch) do that in `main.js`. Test: `tests/warm.js`
(`Q=high` or `medium` for the other presets), which names whatever was built late. The same goes for what a wound needs: `MO.wounds.prime`
lists the triangles of every outfit, and an arm band has its own listed when it is put on (`MO.wounds.ready`), so the first
round to hit a squadmate finds them there. Anything new that is worn over the clothes must call it too. **The shadows' shaders come in two sets**
(26 December 2026; test: `tests/shadows.js`, computer size): three gives them one for each number of lights in the drawing, and with the gun out of
sight (behind the scope, in a film, shot down in Warzone) the scene has one light fewer. That second set was built in the middle of play, two or three
of them on Clock Tower at the first look down the scope. `R.warm` now draws the world twice more by itself, very small (`bare`), and has every object
ask for its shadow shader again (`each`), because three only does that where a figure comes next to something else, so what got built hung on the order
of things in the scene. It costs about 0.2 s of loading in the cloud's slow software browser. The same goes for sums: the first wound on a man
needs his figure's triangles sorted by bone, 5 to 20 ms for each loadout, and until 25 December 2026 that was done as the round struck him, so the picture
stopped as you hit your first man of each kind. `MO.wounds.prime` does it for every loadout while the shaders are built (a table for each geometry,
`part()`), and puts one round through a man and lets him fall unseen, so the browser has met that code too: the first hit went from about 23 ms to 3 to 5. **And for people:** the loading screen makes one rifleman, one sergeant
and one of ours; a mission that also shows somebody else must name him in its `figures` (`figures: ['c']`, Marcel, in `clocktower` and `chateau`). Until
25 December 2026 he was made as he walked in, which stopped the picture for about 50 ms on Low and 75 to 100 on High. `tests/play.js` fails if a mission or its film makes a figure
that the loading screen did not (`MO.enemies.figures()`). Each preset also says how often the shadow map is redrawn, `shadowEvery`, how far from you a figure
still casts a shadow, `figShadow`, within how many metres of you a soldier is drawn in full detail, `figFine` (14 on
High, 9 on Medium, further when you aim), beyond how many he is drawn thinned, `figThin` (25 on Low, 36 on Medium,
50 on High), and how sharp a texture stays when seen at a slant, `aniso` (the colour, then the relief and roughness:
4 and 1 on Low, 6 and 2 on Medium, 8 and 2 on High; the ground is most of the picture and all of it is at a slant,
so this is dear: in the software renderer the world took 443 ms to shade with 8 and 8, and 271 with 1 and 1; the
relief had 8 too until 24 December 2026, and 2 looks the same); and the whole HUD
is scaled as one, `MO.uiK`, from a 1366 x 768 laptop up, so its text is about 18 px at 1080p (a browser without CSS
`zoom` keeps it at its own size). **What costs a frame is pixels, not geometry**
(see "Speed" below): timed in the same page, hiding the
shadow copy of the world, the grass or the figures' shadows changes nothing that can be measured, while halving the
pixels cuts the frame by over a third and texture reads are most of the rest, so speed work belongs in the materials
and the resolution), `sky.js` (the sky shader, the moon or sun light and its shadow, the environment map; **moods**:
`MOODS` holds every colour the sky, light and fog use (and `fig`, the rim light on figures, `far`, how much more of
it a man beyond 24 m gets on Low only (`uFar`: lit from over your left shoulder and darker on the other side, so on
a school laptop a man 30 m off at night differs from what is behind him by about 40 of 255 instead of 12 to 25; The
Crossroads, in daylight, sets it to 0, and Warzone does not use it), and `exp`, how bright the frame is made before
the tone curve, with `lift`, how much more its dark part gets (`render.js`: all of it below a brightness of 0.012
before exposure, none of it above 0.09, which is about a moonlit wall): night is `exp` 1.15 with `lift` 1.3, so the
darks get 1.5 and what the moon lights 1.15, and dawn is 1.3 all over. Both were a little too dark until December
2026; night was then made 1.5 times brighter all over, which turned walls and soldiers facing the low moon a
daylight grey, as if floodlit, so a few days later the lift took its place), `cool`, how blue the darkest parts of the
picture are (1 under a moon, 0.5 at dawn, dusk and on a grey day; `cool()` in `render.js` takes four fifths of it away
under a roof (`MO.props.dry`, by where the camera is), eased over a doorway and at once on a cut: it was the same
everywhere until December 2026 and turned black iron, pipes and the player's own gun navy indoors; the locker's gun
pictures use 0.25. At half strength or less it also fades out on near-black, below 0.03: the tint is added, so on black steel it is all there is to see, and by day the held gun looked navy in the open. Under a moon it stays whole), how much rain falls and whether there is lightning; a mission picks one with `mood: 'dawn'`, night if it says nothing; `dusk`, for mission 4, has the sun
just down behind the roofs in the north-west, the cloud breaking up red and the last of a shower blowing through),
`ground.js` (the ground mask and wet-ground shader, the planar reflection on medium and high (its camera sees 260 m,
so for that pass the sky dome, 400 m out, is drawn at half size and centred on it, from the `reflect` event in
`sky.js`; until December 2026 the sky was left out of the reflection and puddles and the river reflected black,
which at dawn looked like holes in the ground), `MO.ground.at(x,z)` for footsteps; rain rings are worked out only
where there is a puddle within 34 m; grass keeps 35% of the moon's own highlight (its blades shade the rest, where a
flat shiny plane would not; only what the moon adds is scaled, so lamps, fires and muzzle flashes glint on wet grass
as before) and soaked grass is rougher than soaked cobbles or mud (0.42 against 0.2), because until December 2026
soaked grass caught a low moon like wet tarmac and showed a big white patch that read as snow or ice (puddles,
cobbles and mud shine as before); a fourth value from a mission's `paint` marks running water, a river or a ditch,
whose surface slides with the mission's `flow`; past a mission's `sea`, a z, the world outside the painted mask is
open water instead of fields), `phys.js` (boxes in a 4 m grid: movement, ray casts, sight lines; a box is
axis-aligned or, when its prop is turned, an oriented box (`ob`: its centre `ox`/`oz`, heading `oc`/`os` and half
sizes `hx`/`hz`, made by `colR` in `geo.js`, and by `col` under a turned `at()` and `colSeg` along a slanting wall),
which movement, ray casts, `floor`, `blocked`, the path grid, the map, the radar and falling bodies all test in its
own frame, while its `minX`..`maxZ` are only the bounds that place it in the grid; until December 2026 every
collider was axis-aligned, so a turned car or hut was stopped by the box round it, up to half as wide again, a
slanting wall was a staircase of boxes thicker than the wall, and a round fired at a car up close stopped in the air
beside it; a 1 m path grid with A*: a cell is shut when its centre is within 0.42 m of a box (a thin turned box
counts at least 1.04 m across, so no row of centres slips past it), and a long wall too thin to reach either row of
centres beside it, as mission 8's wire fence on its whole-metre lines was, shuts the row under its own middle, so
the grid and the collision agree, which the tests check; a box marked `thin` stops walking but not bullets or eyes,
one marked `hide` is left off the map; a mission with a long way round names the crossing in `via` and a failed path
search is tried again through it; the search keeps its open list in fixed arrays, so it makes no garbage; what you
can stand on, `floor`, and whether there is headroom, `blocked`, look in every 4 m cell the body overlaps: until
December 2026 they looked only in the cell under its middle, so a step that began exactly on a cell line, as one in
the middle of mission 4's second flight does, could not be stepped onto while the step after it already stopped
you), `props.js` (walls, hedgerows, trees, houses, the farmhouse you can go into, barn, church, sandbags, flak gun
and clutter; trench walls and duckboards, the roofless ruin, machine-gun nests and their gun, the searchlight beams
and aircraft in the sky, the bridge, the mill wheel and the demolition charge), `vehicles.js` (December 2026: the
army truck, the staff car and the saloon, our tank, the crashed glider's shape, and the burnt-out truck, car and
tank. Until then each was a dozen bevelled boxes. Bodywork is made by `shell()`, rounded sections joined along the
vehicle with a crease wherever one run of sections ends and the next begins (a bonnet, a cab, a cast turret), and by
`sheet()`, a grid of points with a thickness (mudguards, the canvas sagging between its hoops, a sprung bonnet); a
wreck is the same vehicle with its glass, tyres, canvas and seats gone, let down on its rims. A truck is about
25,000 triangles on High and 8,000 on Low. The colliders are the ones each vehicle had, to the centimetre, nothing
in the file draws from the props' shared random stream (what varies comes from `own()`, seeded by where it stands),
and no vehicle carries a mark. `maps/chateau.js` keeps its cars' colliders in `car()`), `missions.js` (the campaign:
registering missions, unlocking, which one to build), `maps/hamlet.js`, `maps/compound.js`, `maps/bridge.js`,
`maps/railyard.js`, `maps/clocktower.js` and `maps/battery.js` (one file per mission: its ground paint, its world as
coordinates, its targets, soldier posts and patrols, reinforcement gates, title-screen camera views, radio lines and
script hooks), `level.js` (builds a mission's world: merges it into 40 m chunks so what is behind the camera is
skipped, one shadow-only merged copy, the targets, the grass (since December 2026 each tuft is a clump of six blades
on High, five on Medium and three on Low, leaning outward, dark at the root and paler at the tip) (and reeds along
water, three to five bent stems to a clump with a bulrush here and there, where a mission gives `reeds(x, z)`; one
mesh for each 52 m square, so what is behind the camera is not drawn; a blade's normal points up like the ground's,
so it is rough (0.8) and keeps a fifth of the moon's or sun's own highlight and about a third of the sky's
reflection, as the ground's grass does: until December 2026 every blade looking toward a low moon or sun caught the
full glare and the field read as white straw, where real blades stand up and scatter it), the path grid, and a fixed
pool of point lights, 4 on low, 6 medium, 8 high, that moves to the lamps nearest the player), `fx.js` (rain in a
vertex shader, which leaves out the first eight roofed boxes in `MO.props.dry` (`NDRY`; three until December 2026,
when mission 5 needed more), two particle pools (the lit one also draws solid chips and splinters, kinds 3 and 4,
that fall, spin and bounce on the floor under where they were made; a streak's quad, kind 1, and a ground ring's,
kind 2, come out back to front, and until December 2026 the pools and the rain drew only the front of a quad, so no
tracer, spark, spray or raindrop had ever been drawn (0 pixels changed with the rain on or off): both sides are
drawn now, the rain at 0.32 of the brightness it was written with (since 25 December 2026 a drop is never thinner than
a pixel and a half, and never takes light away: before, each was a dotted line with black dots down it, because its
shading went below nothing at the edge pixels; `tests/rain.js`), and only one round in three of yours, one in two
of theirs, is a tracer), bullet holes (below), spent cases (`F.shell`, in the shape of what was fired: the Thompson's
short .45, the rifles' long .30-06, the M1's empty clip; until 25 December 2026 one shape did for all three and had no
colours of its own, which a Builder material draws black, so the brass was black blocks), three shared flash lights (two on Low; a flash takes a free
one, else the one closest to going out: from 2 to 5 December 2026 that search was commented out by mistake, so every
flash took the first light and put out the one before, and firing just after a blast cut its glow short; a flash can
light your own gun and hands less than the world, and your own muzzle flash gives them only 0.3 of it,
`MO.weapon.flashOnGun`, set by `F.forGun` around the gun's own pass: at full strength, half a metre from the
receiver, it lit your trigger hand like a lamp on every shot until December 2026; and since 25 December 2026 the shine
of any light on the gun levels off, `gS` in `gunmodel.js`, because the Thompson's flat top was a white slab whenever
you faced the moon: `tests/shot.js`); camera shake is a 0 to 1 "trauma"
that decays, `MO.fx.shake`, which the frame loop turns into a smooth wobble by its square: a blast sets it by
distance, a hit on you adds to it, and so do your own shots up to a limit, `joltCap`; on top of it, since December
2026, the picture's own shake, added to the camera in `F.update` after the gun has fired so it never moves where
rounds go: a short hard judder with each of your shots (`F.fireShake`, by the gun's kick), the heavy shudder of a
blast near you (`F.blast`, nothing past about 35 m) and the nods and turns of the walk from `player.js`, all of it
scaled by Camera shake. **Impacts** (`F.impact`, December 2026, after the way CoD Ghosts answers a shot): each
surface throws its own mix out along the way the round glances off (the player's shots pass the round's direction):
stone, brick and concrete a bright flash, a wide fan of sparks, a jet and a hanging puff of dust and chips that fall
and bounce; metal a shower of sparks, a flash of light, a glow where it struck and a wisp of smoke; wood pale
splinters and brown dust; earth a spray of clods and a brown puff; water a crown of drops, a jet, rings and spray;
glass glitter and shards; fewer bits far off; dust and chips take the scene's light (`F.lit`); where
`MO.weather.impact` finds snow it throws up the powder instead. **Bullet holes stay**: 240 marks in one mesh (`DN`),
the oldest fading as new ones come, each scaling what is under it by a factor (under 1 a hole, over 1 the paler
fresh material; the frame is floating point) and adding a little of that material lit by the sky's fill (`F.amb`),
so a mark is dim by moonlight and bright by day: a dark hole in an irregular crater of broken stone with grit and
cracks round it, a hole split along the grain with pale torn fibres in wood, a dent with a bright ring and a grey
splash of lead on metal, a damp scar on earth, a hole in white powder on plaster, a star of cracks on glass, and a
blast's scorch), `audio.js` (every sound and the four music stems synthesised into buffers;
`MO.audio.play(name, {x,y,z,vol})`), `input.js` (keyboard, mouse, touch; when the browser reports that the mouse was
let go, that is a pause only if the player did it with Esc: when the game let it go itself, for the death screen or
a menu, the report can arrive after you are back in play on a slow machine, and it used to pause the game by itself
right after Retry), `player.js` (walking off a step up to 0.46 m down, on stairs or a kerb, puts you on it at once
and eases the view down, instead of a short fall; a checkpoint keeps its height, so you come back in on the belfry
floor; the view as you move, December 2026, `BOB`: one step phase, `stepPh`, drives the head bob, the gun's bob in
`weapon.js` and the footsteps, so each footfall lands on a dip of the view: about 7 cm up and down at a walk with a
sharp dip into each step, a sway of 2.4 cm and a roll of about a degree over the foot you stand on and a small nod
at each footfall, 1.45 times that sprinting, about half crouched, a fifth aimed; landing drops the view on a spring,
about 12 cm from a 2 m drop, and nods it, a jump dips it, and a sprint leaves you breathing hard for a while; Camera
shake scales the bob, Half to 3/4 and Off to half, and Off leaves out the nods and turns), `gunmodel.js` (the
Thompson, the M1 rifle, the scoped M1903 (with its bolt, a cartridge, and a second right hand closed round the
bolt's knob for working it) and where every bone of the gloved hands goes; `glove.js` (December 2026) grows one
closed leather glove over those bones, so knuckles, the webs between the fingers and the ball of the thumb are one
skin, and makes the sleeve with its folds; the seams, wrist strap, buckle and cuff are laid on it. Until then each
finger was its own tube. The guns share the same two hands: about 37,000 triangles a hand with its sleeve on High
and 16,000 on Low; since December 2026 the guns have their own materials (`gunMats`: blued steel, darker small
parts, bare steel, oiled walnut, webbing and leather, on three texture families added to `MO.FAM`, `gunmetal`,
`gunwood` and `gunweb`), worn bright on every edge that sticks out and dark with old oil and dirt in every recess,
both worked out from the built shape by `finish()` (long triangles split to 12 mm, then the curvature along each
edge and how much of the gun lies within 3 cm round each point, from a grid of 2.5 mm cells; the vertex colour
carries brightness, wear and depth; about a second a gun at load; corners at the same spot share their wear, up to
the sharpest edge of their own triangle, or a bevel's bright line comes and goes like stitching, test: `sights.js`;
a scratch is never drawn thinner than the texture's own dots, or it turns into a row of dashes: `sw` in `gunmetal`
and `gunwood`, which are 1024 across on High, `px`), with slotted screws, domed pin heads, sling
swivels and a sling on each gun hanging in a loose curve below the hands (webbing on the Thompson and the M1,
leather with a brass hook on the M1903), the M1's clip latch, safety and handguard ferrule, and the M1903's grasping
grooves and cross bolts: about 55,000 triangles a gun with the hands; the rifle is drawn round the Thompson's two
hands, with its trigger, wrist and fore-end section where the Thompson's are, so one pair of hands fits both),
`weapon.js` (two guns, one in the hands and one slung, each an entry in `GUNS`: the M1A1 Thompson, 30 rounds,
automatic, 26 damage, three quarters of it past 60 m; and the M1 rifle, 8 rounds, one shot a press, 85 damage at any
range, tight when aimed, a hard kick, its empty clip springing out with a ping after the last round and reloaded
from the top. Since December 2026 a mission can hand out other guns: its `guns` list picks the two (`[0, 1]` when it
has none; `?guns=2,0` overrides it for testing), and the third gun is the scoped M1903: 5 rounds, 150 damage (one
shot kills anyone), a 4x scope, the bolt worked by hand after every shot (about a second: the rifle cants, the right
hand leaves the grip as a fist round the knob, lifts, draws back, the empty case flies, pushes home) and loaded a
round at a time, each pressed in by hand (firing stops the reload with what is in). Behind the scope the view is
four times narrower, turning slows with it by the same rule as aiming (0.8 / 4), the gun is out of sight, and the
aim drifts in a slow figure of eight (less crouched, less again lying down, more when moving or hurt); holding
Sprint (on a touch screen, the Steady button) holds your breath and steadies it for about four seconds, and running
out leaves you gasping and swaying more until it comes back. The drift is in the camera itself, so the round goes
where the reticle is. What you see through it (December 2026, after a period telescopic sight, not a modern one) is
drawn by the gun's camera as a factor on the picture (`SCOPE_FS` in `weapon.js`): a disc of glass a little brighter
in the middle and darker and warmer toward its edge, with specks of dust and a thin lit rim, and a fine cross with
heavy bars in from the sides and a pointed post from below whose tip is the aim; turning, walking, breathing and the
kick slide the disc off the middle (`eyeX`/`eyeY`, loose springs), so a crescent of shadow comes in from the far
side, and the view goes dark a moment as the eye reaches the glass, then opens out. The black round it is the page's
own mask (`#scope .sc-l`, true black over the picture's grade, which lifts the darkest black toward blue), moved
with the eye by `weapon.js`, which also hides that mask's old reticle lines. Its numbers, and how the rifle turns
while the bolt is worked, are in `MO.TUNE.scope`. Springs, recoil, aiming, a reload timeline for each, the swap,
instant-hit shots. In a reload the hands turn to hold what they carry (the hand models are shaped round the gun, so
moved without turning they showed the palm the wrong way round): the Thompson's left hand takes the magazine by its
side, pulls it down and away and pushes a full one home; the M1's right hand leaves the grip for a clip at the belt,
brings it over the opening and presses it in (since 26 December 2026 with a hand of its own for it, see "The M1's
reload"). A shot kicks the gun in the hands (`rc` in `weapon.js`: snapped back
and up at once, then sprung home; about 3.5 cm and 3.3 degrees for the Thompson, 6.5 cm and 6.5 degrees for the
rifles, `vk` per gun, 0.6 of it when aimed; the Thompson's own `hk` is used instead in the campaign since 25 December
2026, since at 2.1 cm, 1.1 aimed, it hardly stirred while it fired, and in Warzone it is as it was; each round a little different; until December 2026 a shot moved the gun
under a millimetre, and until later that month the kick was 1.3 times smaller). The view, per shot and per gun's
`kick` (1.3 for the Thompson, 2.86 for the M1, 3.12 for the M1903: 1.3 times what they were until December 2026;
0.62 of it when aimed, 0.85 crouched, 0.6 lying down): a kick up that comes back (`P.kickP`, 0.019 rad; a third more
for the rifles, whose kick is gone before the next shot), a climb (`P.pitch`, 0.0052 rad: about 9 degrees over two
seconds of Thompson fire from the hip) and the burst's sideways path (`PAT`, in `P.kickY` and `P.yaw`). The climb
recentres the way the view kick does in CoD: 0.1 s after the last round, 70% of it (`owed`) eases back down over
about a third of a second, but never below the pitch the burst began at (`p0`), so pulling down against it is never
undone; a two-second burst ends about 3 degrees up (about 2 until the kick went up by 1.3 in December 2026; aimed,
about 1.7). Then what never moves where the rounds go, all scaled by Camera shake: a roll every shot, half to full
strength, mostly one way (`P.kickR`); a punch of the field of view, wider for a moment as if the stock shoved you
back (`P.fovT`/`P.fovK` in per cent, so it is the same inside the scope: about 1 degree for the Thompson, 1.5 for a
rifle shot); and through a long burst a wobble, each shot adding to the trauma up to a limit (`MO.fx.joltCap`: 0.14
a round up to 0.65 for automatic fire, 0.36 up to 0.5 for a rifle). A hot barrel smokes: each round adds to `smokeH`
(the gun's `smoke`: 0.045 a Thompson round, 0.11 an M1 round, 0.16 a sniper round; it cools by 0.28 a second), and
once the shooting stops, while it is over 0.12, wisps curl up off the muzzle from `MO.fx.barrelSmoke`, a pool of its
own (`F.gunSmoke`) on layer 1, so the gun's camera draws it and it rises from the muzzle as you see it; fainter when
aimed, none from a short burst. The muzzle flash (25 December 2026, `burn` in `weapon.js`) is new every shot: tongues
of uneven length round a small white-hot core, and a ragged flame thrown forward, orange at the edges; aimed it is
0.7 of the size (not in Warzone), and a few grey puffs follow it (`F.shotSmoke`, five for a rifle, two for the
Thompson). Until then it was a round yellow glow that covered what you shot at. The smoke of a shot, of a hot barrel
and of a soldier's shot is as bright as the place it hangs in (26 December 2026, `F.dusk` in `fx.js`: 1 in a day mission, about
0.4 in the Railyard, from the same light sum as `F.lit`), and in the campaign a third thinner when you aim. It was one
light grey everywhere, so in the dark a burst put a white ball over the front sight. Test: `tests/shot.js`. A soldier's
flash (25 December 2026, `F.flash` in `fx.js`, `EN.flash` and `showShot` in `enemy.js`; the campaign's enemies, your
squad, the tank's machine guns and Warzone's practice soldiers; Warzone's players and bots have none, only the light) is the same kind of fire at the end
of his barrel, drawn once he is posed, with a little smoke; past 12 m it swells to 0.9 m so it is as easy to see as the
round yellow ball it replaced, which hung in front of his chest (a submachine gunner's is 0.8 of a rifleman's; at 0.75 it
sat just under that at 20 m and `tests/flash.js` failed every other run); your own men had no flash at all. Only what you see
moved to the muzzle (flash, light, smoke, the tracer's start): the round is still traced from where `shoot()` always
traced it. Test: `tests/flash.js`. From 7 to 8 December 2026 a comment had swallowed the climb and the sideways path,
so the view only kicked and came back. The M1 plays the M1903's report (the same .30-06 round) with its action
cycling after it, and the Thompson's shot has a heavier low end. A hit you score ticks in your ears as the marker
shows (`hitmark`, higher for the head; `killmark`, a heavier double tick, on a kill). Getting hit flinches the view
(`P.damage`). The gun fires on a clock (each round is due one interval after the last, and what is left of a frame
carries over while the trigger is held), so the rate of fire is the same at 20 frames a second as at 144; nothing is
banked while idle. Sideways recoil follows a fixed path through a burst (`PAT`), so it can be learned; a new burst
starts 0.35 s after the last round. On top of it (December 2026, `MO.TUNE.recoil` in `weapon.js`) no two bursts are
the same, as with a real gun: each burst scales the path at random (65% to 135%), each round's kick up and climb
vary by up to a quarter either way, and the burst wanders sideways as a random walk (about a degree over a long
burst), all of it held by pulling down and against it. Pouches from the fallen give rounds for both), `ragdoll.js`
(rebuilt December 2026: how a soldier falls when he dies. A death has two parts. First a short directed fall (a
quarter to two thirds of a second) that `plan()` picks from the part struck, the way the round was going, what it
was and what he was doing: a head shot drops him where he stands, knees first, with the head knocked the way the
round went; a round in the chest from the front knocks him back a step with his arms coming up and puts him on his
back (a rifle round much further than a Thompson round); from behind he arches, stumbles forward and goes down on
his face; a hit off to one side or in an arm spins him round that shoulder; a leg hit knocks that foot away and he
topples to that side; in the belly he doubles over with both hands on the wound and sinks; on the run he pitches
forward and tumbles on; kneeling or ducked he slumps where he is; down on the ground he falls back; a blast throws
him. `drive()` moves the body's 16 points (hips, waist, shoulders, head, elbows, hands, knees, ankles, toes; two
more for the weapon he drops) along a pose built from the one he died in (hips carried and turned, the trunk bent at
the waist, the head at the neck, feet planted or stepping, knees and elbows by a two-bone solve). Then they are
handed over with the speed they have, plus a last shove on the part struck, to the physics: rods and the limits a
body has (the waist bends about 60 degrees, knees and elbows fold one way, the spine does not arch back), the ground
and the level's boxes, friction, and a moment of muscle tone before he goes limp. The figure is posed from the
points each frame, eased in from the pose he died in over 0.15 s; the points stop once he lies still (2 to 3 s, 6 s
at most). Until then the whole fall was physics with muscles letting go part by part, which sat most men down as if
on a chair and put a man shot in the chest from the front on his face. Callers pass
`hit(dmg, head, dx, dz, silent, w)` a sixth argument `w = { x, y, z, dy, f, kind, zone, gun, fx }` (where it landed,
the round's climb, how hard, `'blast'` or `'melee'`, the part struck, `'rifle'` or `'smg'`, and `fx` when the blood
is already shown); the strengths are `MO.TUNE.enemy.fall`. Limits that only push one way make good what this step's
movement added at once and an overrun that was already there a little at a time without counting as speed, because
undoing that at once is what used to throw a leg into the air after the body had landed; keep it that way if you add
a limit), `wounds.js` (December 2026: what a round does to a man. `MO.wounds.zone()` finds the part struck from his
bones as posed (head, chest, belly, an arm, a leg) and where the round went in and came out. Blood puffs back toward
the shooter at the entry and sprays out of the far side the way the round went, with a mist (much more from the
head); a wall close behind him is spattered, and drops spot the ground. Each wound leaves a mark that stays on him
alive or dead: a hole, wet and dark round its edge, and a stain that soaks out through the cloth over a few seconds
and runs down (one small skinned mesh per wounded man, built from the triangles of his figure near his wounds, that
multiplies what is under it), placed where the round's line meets the outside of his figure (a ray test against his
own triangles in their rest pose, so a hole sits on the plate carrier, pouch or cloth it went through). A man hurt
and still standing drips now and then, and blood pools out from under a body once it lies still. (Its colours on the
ground were halved on 22 December 2026: they came out scarlet by starlight.) Blood on the ground and walls is drawn
in the scene's own light, not multiplied, so a pool still reads at night. `MO.wounds.bullet()` takes the player's
round through the men it strikes: a rifle round goes on into a man behind with about half its damage
(`MO.TUNE.wounds.pierce`), a Thompson round only through an arm or a leg; a headshot still always kills. With Blood
effects off: dust off the cloth, grey holes, no stains, drops or pools. It also stops `fx.js` drawing its old round
red puff for a `'flesh'` impact), `body.js` (the soldier under the kit, December 2026: shirt, sleeves, trousers,
boots, gloved and bare hands with fingers and a modelled head, since 26 December 2026 only the fallback and the measure `real.js` cuts the photo-real body to; each lofted from rings of points with creases in the
cloth itself, strongest at the elbow, the knee and over the boot; its header says how, and `weld()` in it shares the
corners of a finished figure), `arms.js` (the weapons soldiers carry, as everyone else sees them: a bolt-action
rifle for the enemy, a self-loading one for ours and a submachine gun, each stock one lofted piece; grips, muzzle
and butt plate are where the older box-built ones had them), `gear.js` (what the soldiers wear, since December 2026
a modern special-forces kit: the loadouts, `MO.gear.KITS`, four for riflemen, two for sergeants and three for ours,
and `MO.gear.pick`, which deals the enemy's out in a shuffled turn so neighbours differ and gives ours theirs by the
order they join the squad, so Hale always looks like Hale; three soldier-only textures added to `tex.js`'s families
(a field-grey camouflage, a tan one and a nylon weave) and the materials made from them, `kit_camo_e`, `kit_camo_f`,
`kit_nylon`, `kit_hard` (`tex.js`'s fine-grained `hide` in white, coloured by the vertex colour: boots, pads, masks,
headsets, radios) and `kit_lens` (glossy, no texture); and `dress()`, which builds the kit onto the rig: a plate
carrier with magazine pouches, a flap pouch and a cummerbund with rows of webbing, a heavier one with shoulder
plates, a collar and a groin flap, or a chest rig; a radio with its aerial, a hydration carrier, an assault pack or
a radio set with a tall whip aerial (the leader's outline); a battle belt with pouches and a pistol on the thigh;
pads at the knees and elbows; and the head: a high-cut helmet with rails, a headset and night-vision flipped up, a
round full-cut one, the old flared shape in a cover, an officer's peaked cap or a boonie, over a balaclava with goggles, a gas
mask, a half-mask respirator, a plain hard face mask with one visor slit, or a scarf and glasses. The officer's scarf is
pulled up over his mouth; it keeps its close weave of points on Low (until 28 December 2026 his mouth and chin came
through it there). Winter (December
2026): on a mission whose mood has snow (The Radio Mast) each loadout is worn in its winter version
(`MO.gear.WINTER`, laid over `KITS` by `MO.gear.kit`, so Hale is still Hale): the enemy in dirty off-white
overwhites with a smock that swings with the thighs, white and grey helmet covers, grey kit and boots, knit gaiters,
mittens and white-taped rifles, a sergeant in a grey greatcoat and one in a pile cap; ours in olive smocks, white
helmet covers or a knit cap, wool scarves, leather gloves and canvas leggings; snow on helmets, shoulders and packs
and caked on boots and knees (`MO.gear.frost`, the `aSnow` attribute read by the winter-only materials `kit_snow_e`,
`kit_olive_w`, `kit_nylon_w`, `kit_hard_w`). Rigs are kept per season (`MO.gear.tag()`), the loading screen's
figures carry that season's loadouts, other missions draw exactly what they did, winter figures cost 0 to 6% more
triangles and no more draw calls, and `MO.gear.season` forces a season for tests), `enemy.js` (the code-built rig,
its posing, and the AI. Hit reactions (December 2026): a hit that does not kill moves him by where it struck and the
way it went (`react()`: twelve damped springs added to his pose, trunk, head, hips and weapon, about a third of a
second to settle), shoves him a step, knocks his aim off (`MO.TUNE.enemy.flinch`: for a moment his rounds go wild)
and puts off his next shot. Leg wounds make him limp (the hurt leg's stance is short and he dips over it; now and
then a hand goes to the wound), and enough of them (`MO.TUNE.enemy.down`) put him on the ground: the leg gives, he
goes down on his hip, sits up with his legs out and fights on from there, lower, slower and less accurately. Aiming,
a rifleman turns his trunk about 53 degrees with the stock in his shoulder, the support hand on the fore-end and
both elbows bent (`GS` in `enemy.js`: until December 2026 the support hand was out of reach and both arms were
locked straight). The rest: sight cone with line of sight, hearing, shouting, at most three shooting at once, every
round checked against cover as it is fired, reinforcements, which a mission can send from gates it names. A soldier
who means to walk and covers under half a metre of ground in two seconds thinks again from where he stands, steps
aside if it happens again within ten seconds, and the third time stays put for a few seconds: he never pushes at a
thing he cannot pass; `MO.enemies.gaveUp` counts the third kind. A soldier taken out of the scene must go through
its own `remove()`, which also frees the texture its skeleton keeps on the graphics card: without that, every retry
left one behind for each soldier. Since December 2026 the figure is sturdier and less like a jointed toy. The trunk,
head, hands and kit are rigid parts, each on one bone (a vest is shared between chest and spine, `bl` in `gear.js`,
so it bends with the body), and after they are placed the trunk is widened about the spine (wider shoulders and
hips). Soldiers wear a camouflage combat shirt and trousers, gloves and laced boots, with mud climbing the trousers,
and `gear.js` dresses them; only the civilian is dressed otherwise (a long coat, a beret, bare face and hands). One
geometry is built per kind, loadout and quality (`rig(kind, ki)`), and the first figure of each kind, the one the
loading screen draws, carries the kind's other loadouts hidden, so all of them are on the graphics card before play
starts. What bends is a skin (`body.js`): each sleeve, each trouser leg and each boot is one continuous surface made
of rings, shared between two bones round the elbow, knee or ankle, so a limb bends as cloth and leather instead of
as two tubes on a ball; thighs are fuller than calves, trousers bag at the knee and hang over the boot top, the foot
is a shaped last with a heel and a rounded toe, and the inside of a limb and the flanks under the arms are shaded
darker. Every soldier is a few percent different in height and girth; hit zones follow the bones, so they are
unchanged. A figure's shadow is cast by one stand-in mesh (its bigger parts merged, drawn once in the shadow pass;
parts under 12 cm and the kit's small details left out, a bevelled box cast as a plain one) instead of its five to
seven meshes, and only within the quality preset's `figShadow` distance of you. A soldier is about 9.5k to 11.6k
triangles on Low and, near you, 28k to 36k on High and Medium, with 6k to 8k and 17k to 22k corners (the plainer
figure before December 2026's rebuild had 26k to 32k corners, because none were shared), in the same five to seven
meshes. Every figure on High and Medium carries both, and `Soldier.detail()` shows the plain one beyond `figFine`
metres; beyond `figThin` metres, on every quality, he is the plain figure with every corner within 3.5 cm merged
(`MO.body.thin`: less than a pixel there, a third to a half of the triangles, and only an index of its own on the
graphics card); bullet wounds are always worked out on the full one (`wounds.js`), and the Locker's figure sets
`close` to stay in full detail. On Low the kit's boxes take the plainer bevel, its round parts have fewer sides and
its smallest details (rows of webbing, cords, laces) are left out. **The numbers that set how a fight feels are in
one place**: `MO.TUNE.enemy` at the top of `enemy.js` (health, damage, how soon he fires after seeing you, how long
between shots, accuracy, how much a hit puts off his next shot, how many may shoot at once), `MO.TUNE.player` in
`player.js` (health and how it comes back) and the `GUNS` table in `weapon.js`, each with its unit in a comment.
They were set from a time-to-kill table (December 2026): a rifleman has 80 health, a sergeant 140, a machine-gunner
80, so a rifleman takes four Thompson rounds, about a quarter of a second of fire (it was two rounds and under a
tenth, which is why fights felt instant), a sergeant six, and the rifle still brings a rifleman down with one round
and a sergeant with two; a headshot always kills. A rifleman's hit takes 20 of your 100, a submachine-gun round 8, a
machine-gun round 9, before the Difficulty setting; he fires 0.55 to 1.1 s after he first sees you, his first shot
is deliberately poor, and a hit that does not kill him puts off his next shot by 0.35 s. **Fairer fights (December
2026, after players found Regular impossible):** his chance to hit is about a third lower (`acc` 0.62 near, less
0.012 a metre, between 0.1 and 0.56; it was 0.78, 0.013, 0.14 and 0.72), his first shot misses more (`first` 0.3),
at most two men shoot at you at once on Recruit and Regular (three on Veteran), and your health comes back sooner
and faster (after 3 s, 30 a second; it was 4 s and 25). Like the big shooters, a bullet that hits you buys a moment
in which the next does not count (0.8 s on Recruit, 0.45 on Regular, 0.15 on Veteran), so a burst from two men is
not a death in a blink, and on Recruit and Regular one bullet that would kill you from above 25 health leaves you at
8 with 1.2 s to get to cover, once until you heal up. Blasts and other heavy hits (60 or more) always count. The
numbers are `MO.applyDiff` in `core.js`, `MO.TUNE.enemy` in `enemy.js` and `MO.TUNE.player` in `player.js`; the
weaker scripted player (`--skill human`) now finishes Night Drop with one death and the Crossroads with none. **Fair
fire (December 2026):** every round is checked against the world at the moment it is fired, from his gun: it goes to
your chest, or to your head when only that shows over cover, and with both behind cover it hits the cover (a tracer,
a puff on the wall and its sound) instead of you. Nothing else of you counts, so he never hits you while your own
view of him is blocked; before, a round was judged by his last look, up to a fifth of a second old and taken from
his eye to yours, so it could hit you just after you stepped behind cover (in a scripted run of mission 1, 9 of the
50 hits on the player came with both chest and head behind cover from his gun; with the check, none of 33). In a
fight one glimpse holds him on you for 0.35 s (`losHold` in `MO.TUNE.enemy`), so you standing half round a corner no
longer make him lower and raise his gun every few frames (in a scripted run of mission 1, sight flips that came
within 0.6 s of the one before fell from about 11 a minute for each soldier in a fight to about 1.3), and losing you
mid-burst costs him 0.15 s once his aim is back (`reacquire`), so each peek does not earn a fresh burst. How he
falls is chosen by `ragdoll.js` from the part struck, the round's way and what he was doing. Soldiers stand on low
raised floors such as the bridge deck. A post marked `mg` is a machine-gunner: he stays low on his nest's gun,
covers an arc of about 66 degrees either side of the way he faces, sees further along it and fires long bursts; he
cannot turn outside the arc, so come at him from the side: close in, or hit him, and he leaves the gun and fights as
a rifleman. In a fight a soldier looks for low cover (a spot near him where he is hidden from you ducked right down
but can see you standing: sandbags, a low wall, crates), goes there, ducks out of sight in a pose lower than
kneeling, and comes up to shoot, over and over, until you close in or move round him; sergeants do it less. When you
drop out of a soldier's sight while he still knows where you are, he may throw a grenade there, if the arc is clear:
most carry one, and only one is thrown every 13 to 22 seconds across the whole force), `squad.js` (the squad: one or
two paratroopers, Hale and Marsh, who go where you go and fight beside you in the manner of a campaign shooter's
allies: your bullets and grenades pass them by and you can walk through them. Since December 2026 the enemy can hurt
them, and they can go down: once a fight is on, a soldier who cannot see you, or has one of ours much nearer than
you, or is one of the share who pick the squad for the next few seconds (`mate` in `MO.TUNE.enemy`), fires at the
nearest of ours he can see instead of at you (his `mark` in `enemy.js`; the shot is the cover-checked `shootAt()` a
hunter fires and needs no token), and his grenades, tank shells and mission 6's mortar bombs reach them
(`MO.squad.blast`). Each has 100 health (`MO.TUNE.squad`: a rifle hit takes 12, a submachine-gun or machine-gun
round 5, before the Difficulty setting), gets it back after 5 s left alone, kneels and shows his name in amber under
half, and at nothing falls as a soldier does (the same ragdoll; "Hale is down" on the HUD, and no more radio lines
from him: `M.say` leaves them out). A man who went down is back at the next restart from a checkpoint and in the
next mission, because each mission adds its squad again: the story's named men (Hale, Marsh, Dunning, Abbott, Reyes)
are hurt in a mission and never written out of the campaign, so the films and the later missions still have them.
Soldiers who have not noticed you take no notice of the squad, so they still never give you away; they hold their
fire until the shooting has started, then each fires an aimed shot every second or two at the most dangerous enemy
he can see (see Smarter soldiers); a name shows over each when he is near. They are the soldiers' rig in its friendly look, kind `f` (`gear.js`):
a tan camouflage kept muted and green (a warmer tan turns mustard in the dawn sun and glows under the moon), tan and
olive kit, a round full-cut helmet or a boonie, a scarf over the face with glasses or goggles, and a big pack or a
radio set, so they read apart from the enemy by outline as well as colour. A mission adds them with
`MO.squad.add(name, x, z)` and keeps how many it has in its own saved state so they are back after a checkpoint: in
Night Drop one joins after each of the first two guns, in The Radio Mast both run in when the alarm is raised, in
Bridge at Dawn both are with you from the start; a mate who joins from far off runs to you, and where there is no
room beside you, in a trench or a doorway, they follow in file; a mission can give a man a post instead,
`MO.squad.add`'s last argument `{x, z, face}`, and he goes there and holds it, kneeling to shoot, and does not
follow you: mission 6's defenders), `tank.js` (the enemy tank: see mission 6), `hud.js` (among the rest, the radar
and the health bar with its cap, a bar a mission can show for someone you must keep alive, `MO.hud.escort(name, k)`,
and a clock under the objective, `MO.hud.clock(text)`; "Under fire" shows only while a soldier is fighting you
(`MO.enemies.onYou`), not while men hunt someone else), `mission.js` (what every mission shares: planting, fuses,
blasts, checkpoints, the way out, failing, music intensity, the debrief; a mission's script can also make a
checkpoint with `M.checkpoint(pos)`, end the mission with `M.complete()`, add its own HUD markers with `marks`, and
keep the way out from ending the mission on touch with `exitHold`; `skipPost(p, st)` leaves out soldier posts, and
`onBegin(M, st, fromCp)` sets the mission's own things up again at every start and checkpoint; a post within 14 m of
where you start or come back in is left out, counting height, so a man upstairs is not), `main.js` (start-up, the
frame loop, menus; a deploy that is still fading in ignores a second click, so a double-click on Deploy or Retry
starts the mission once, and Quit cancels it; `window.__mo` has test hooks: `deploy()`, `tp(x,z,yaw)`, `step(n)` to
run n frames without drawing (a paused game redraws four times a second, not sixty; every menu puts the focus on its
main button when it opens, so the keyboard works them, and drops it when play starts), and `reach()`, which lists
every target, checkpoint, gate and way out that cannot be walked to by the path grid: it should return an empty list
in every mission, and is worth running after any change to a map, because a test that teleports to its targets will
not notice an objective walled off or a checkpoint inside something added later).

**Top stones.** The stones on top of a `PR.wall` made of `stone` use a surface of their own, `coping` (`js/tex.js`): one plain cut stone each, with pits, lichen and a little moss. With the wall's own `stone` its joints ran across every top stone, and from close up they looked like cracked planks.

**Coal.** Rail Yard's heaps, open wagons and engine tender all use one helper, `coal` in `js/props.js`: a rough skin of small coal over the shape of the load, with broken lumps set into it and, round a heap, a few rolled out on the ground. It has its own random stream, so nothing else in the yard moves when it changes, and Low draws about a third of the lumps. The heaps' board wall and what you bump into are unchanged. Before this (28 December 2026) each load was five to seven smooth boulders as big as a person.

**Sandbags.** Each bag is its own filled shape (`MO.sandbag` in `geo.js`): fat in the middle, flat underneath, its two
ends pinched into thin sewn seams that only just meet the next bag, so a row reads as separate bags. With a longer overlap or
fatter ends it turns into one long sausage. Each bag varies by a number made from its place, never by the shared random stream,
so nothing else in a mission moves; the boxes you bump into are as before. The sackcloth (`burlap` in `tex.js`) has 128 threads
across 0.8 m; far fewer looks knitted. Warzone uses the same bags.

**Speed (24 December 2026):** "insane lag". The script takes about 6 ms of a frame in the cloud workspace; the rest is
the graphics card's, and half of that is the ground's and walls' shading. The picture is the same as before (compared
shot by shot on six maps: at most 0.33 of 255 apart, but for a flickering fire) and a frame takes about a third less to draw in the software renderer (High,
four views of Night Drop and The Clocktower: 935 to 628 ms, 590 to 366, 690 to 422, 856 to 576; a real graphics card
was not measured):

- **What hides the most is drawn first** (`R.render`). The gun and hands cover up to a quarter of the screen, so their
  solid parts go first, into the nearest fifth of the depth range (`gl.depthRange`), then the world into the rest,
  then what you can see through (the flash, the smoke off the barrel, the scope). Anything new on the gun's camera
  (layer 1) must hang under `R.camera` to be found, and be `transparent` if it is not solid. The shadow map is redrawn
  in the middle of the world's drawing and needs the whole depth range, so `shadowMap.render` is wrapped (`R.init`).
  In the world, walls go first, then the ground (`renderOrder` 0.5), then the sky (0.9, at the far end of the depth
  range): it was drawn first and then mostly painted over, 2.1 pixels worked out for every one seen, now 1.3.
- **The puddles' mirror** (`ground.js`), a second drawing of the whole scene, is drawn every second frame, on the one
  that does not redraw the shadows, or at once when the view jumps. It is 8% wider than the screen, so a turn does not
  run off its edge, and leaves out what cannot be told there: the short grass (not a river's reeds), the fine figures
  and the walls' small wear (`uLite`, `tex.js`). `G.mirrored` counts its drawings.
- **Auto steps down by itself** (`R.watch`, `render.js`). `autores.js` lowers the resolution first; if frames still take
  over 36 ms with it at 0.6 or less, or over 60 ms at any resolution, for two and a half seconds, it gives up the
  mirror, then the smoothed edges, then the small wear, the fine figures and some shadow updates (`EASE`), one at a
  time, without a reload. A steady 30 frames a second is left alone: a browser saving power gives every page that. What
  it came to is kept for a week (`localStorage` `ironveil:auto` = `{q, n, t}`), and if every step was not enough the
  next visit starts on Low. A quality chosen in Settings is never touched, and picking Auto again forgets it.
- **How sharp it starts** (25 December 2026, both games). `autores.js` remembers its resolution step for the next visit
  (`localStorage` `autores:<page>`). Until later that day it never gave one back on a 60 Hz screen, so the picture ended at
  half size after a few visits, and `index.html` was made to start each visit two steps sharper than the last one ended.
  autores.js now sharpens again by itself while you play (see its notes); the head start stays, because it gets there
  sooner. A computer that really is slow loses it again in seconds. Test: `tests/sharp.js`.
- **One spoilt pixel must not reach the glow** (28 December 2026, both games). When a roof's or wall's corner lies exactly
  level with your eye (in the plane the camera looks out from, seen in The Clock Tower), a graphics chip can hand the
  shader a surface with no slope and painted colours thousands of times too strong. That gave pixels with no colour at
  all, the bloom spread them into a white glow, and up to a third of the picture went black. So `wBump` (`tex.js`) adds
  no bump where there is no slope, the painted colours are held between 0 and 4 (the real ones are 0.015 to 3), and
  `render.js` leaves spoilt pixels out of the glow and draws them black. A new shader that works out its own slope needs
  the same guard. Test: `tests/glow.js`.
- **No graphics card:** if the browser draws in software (graphics acceleration switched off, or no driver), the title
  says so and where to turn it on (`R.noCard`).

**The worn world, winter and wrecks (December 2026):** the world looked new, wet and glossy, so every world material
now carries one weathering layer (`patchStd` in `tex.js`): colour faded by the sun, grime rising from the ground and
dirty runs down the walls, soot round burnt places (`MO.props.scorch`, the first eight on a map), dry dust on what
faces up and along the foot of walls, snow on roofs, sills and ledges in a winter mood, and rain that leaves a
gloss, not a mirror. None of it falls under a roof (`MO.props.dry`, each with its ceiling `y`), and none touches the
figures or the gun in your hands (the gun's own camera is told apart by its 0.01 m near plane). `?noweather` builds
the materials without it (the rain alone, as before), and `MO.weatherLayer(on)` switches it in a running page for
timing side by side: on the software renderer it cost about 5% of a frame on Low (0 to 10% over five views). How
much of each comes from the mission's mood (`sky.js`: `wet`, `dust`, `snow`, `grime`, `fade`, `spec`, `roomAmb`,
`ash`, `snowfall`, `wind`): the night storm (missions 1 and 3) stays wet, dawn and dusk are damp and dusty, `clear`
is a dry night (missions 5 and 7), and `snow` is winter (mission 8: snow lying and falling, a cold light, broadleaf
trees bare through `PR.winter`, dead straw for grass). The ground (`ground.js`) draws its water back into the
deepest hollows as a mood dries and is dusty where dry; under snow it is white but for running water, with trodden
patches and wind ripples; the mirrored pass is drawn only where there is water to mirror. New texture families:
`siding` (weathered boards, flaking paint), `tin` (rusty corrugated sheet), `wreck` (burnt vehicle metal), `char`,
`snow`, `rubble`; plaster shows brick where it has fallen away, paint is matte and chipped to rust, concrete is
spalled. Windows are rooms seen through dirty, often broken glass, not flat panes (`MO.windowMat`, `MO.paneGeo`:
interior mapping, with the stone reveal, wallpaper, floor, ceiling, a curtain, two pieces of furniture, and in a lit
room its lamp), and marks on surfaces are one mesh per map (`MO.decalMat`, `MO.decalGeo`: soot over openings, scorch
on the ground, runs under sills, stains; each mark's seed is its vertex colour); both carry their data in their UVs,
so they are added with `keepUV`. Houses take shell holes, burnt roofs and soot (`damage()` in `props.js`); the huts
were rebuilt (siding, boards gone, tin roofs with sheets missing, a stovepipe, a door ajar). A hut stands on piers 45 cm
high: the space under it is a dark block closed by rough boards between the piers, because the lit ground showing
straight through made the huts look as if they hovered. New props:
`wreckTruck`, `wreckCar`, `wreckTank` (now in `vehicles.js`), `crater`, `rubble` (low cover), `litter`, `kit`,
`brokenWall`, `fallenTree`, `tinSheet`, `timber`, `snowBank`, and `PR.blaze`, a fire that burns on. Each map has a
December 2026 section of wrecks, craters, rubble and cover inside `PR.apart(k, fn)`, which gives it a random stream
of its own so nothing built before it moves; mission 6's tank routes stay clear. `js/weather.js` (new, loaded after
`fx.js`): falling snow (flakes in a box round the camera, worked out in the vertex shader, driven by a gusting wind
and lit by the light pool, plus a near layer that streaks past your eyes), powder kicked up by your steps, a slide
and running soldiers, ash in the air in a dry mood, and the wrecks' fires: layered flames, embers and a column of
smoke that leans with the wind, each with a flickering light from the pool (`MO.props.burning` when the level is
built; `MO.weather.fire(x, y, z, s)` and `unfire(f)` later, which `PR.burn` uses, so a target that blows burns this
way). `MO.weather.impact(point, normal)` throws up powder where a bullet hits snow and returns whether it did;
`MO.weather.blast(x, z, s)` does the same for a blast. Its streaks are drawn double-sided: a streak's corners are
wound the other way round, and single-sided they were never drawn. Measured on Low from the same 22 spots before and
after: 0 to 12% more triangles (10 to 15% fewer in the winter compound, whose grass is sparse straw) and 5 to 38
more draw calls, at most 281.

**The worn world, second pass (December 2026):** walls still looked new, the snow was a flat white sheet and the
maps were open. Every building has a wear of its own (`MO.wear` in `tex.js`: a 512 by 512 map of the level that
`level.js` paints from `MO.props.wear`, one entry per building: its footprint, how worn, how burnt, the top of its
walls and a seed; nearest, not blended, so the houses of a terrace keep their own look up to the party wall), and
the weathering layer reads it on every material that is part of a building (`wall` in the presets: 1 plaster, 2
stone, 3 wood, 4 concrete, 5 a roof): plaster washed a colour of its own and fallen away to the brick, bursts of
bullet pocks, damp rising to a ragged tide line, mud splashed up the foot, stains hanging from the eaves, big
stains, moss low down and on north faces, lichen on roofs, and on a burnt building soot in tongues up the walls (the
relief from how a height changes across the screen, `wBump`). The stone (redrawn 26 December 2026) is rubble
laid in courses, as masons do it: 13 crooked courses in 3 m, none quite the same height, stones of every length with
broken corners, a few split into two thin ones, and lime mortar a little darker than the stone. Until then it was
shapes of all sizes with no courses, which read as crazy paving stood on end. Where the concrete
has broken away (`sp` in `concrete`) gravel of about 2 cm shows, set in cement, close to it in colour; the 5 cm stones
it had before 27 December 2026, near-black next to cream, looked like camouflage paint. `PR.house` takes `wear`, `burnt` (one house in seven burns when
the map does not say), `cave` (a section of its roof fallen in, the charred rafters across the gap) and `shell`
(burnt out to its walls: no roof, the gables broken; its collider stops at the tops of the walls, so a map makes one
only where nothing could see over it before; three at the crossroads' edges and one in Night Drop, none in The
Clocktower); houses take shell holes you see into (`MO.holeGeo`: the window shader's room, burnt), corners shot away
and broken chimneys, and a burnt one shows burnt rooms behind its windows (with the sky where the roof has gone:
`MO.paneGeo(w, h, lit, burnt)`) and soot over every one. Shutters and doors are painted wood peeling to grey
(`shutter`: one material for every colour, the paint's colour in the vertex colour, `vtint` in `patchStd`); a
shutter blown off lies in the street under its window, and fences sag. The smeared band across Battery's fields was
the dust laid along the foot of walls, lying on the hedges' earth banks: grass takes little dust now.
Broken walls show what they are made of: plaster and brick houses break open to `rubble` (nearly half of it red brick), stone
houses to `rubble_stone` (the same pattern with no brick in it). `broken(mat)` in `props.js` picks it; pass it the wall's `mat`.

**Snow** (The Radio Mast) was rebuilt: `MO.ground.snowField` works out, once the colliders are known, how the snow
has drifted (in the lee of what stands up out of it, banked against its windward side), where it is trodden (the
mask's yards and paths, the posts' patrol routes, `def.trodden`), rutted (`def.ruts`: pairs of wheel ruts, with
tread) and dirty (melted and ashy round fires, soot round scorch, earth thrown out of craters: `MO.props.craters`);
the ground shader adds the lie of it, wind ripples, boot prints, dead grass where it is blown thin, debris, frozen
puddles and ruts and the snow's own texture (crust, clods, grain), and skips the ground's own textures wherever the
snow covers it. Under the moon it is a cold grey-blue with deep blue shadows (the `snow` mood: a stronger moon, less
light from the sky and the ground, darker snow; the floodlights are dimmer over snow). For the Ardennes there are
heaps of shovelled snow (`PR.snowHeap`), icicles on the huts and the bunker, your breath and the soldiers' in the
cold (`weather.js`), and steps that crunch (`step_snow` in `audio.js`, played in place of the ground's step wherever
snow lies under you).

**More cover:** every map but The Radio Mast has a second-pass section (`PR.apart` with a seed of its own, so
nothing built before it moves) of wrecks, rubble, broken walls, fallen trees and stacks, clear of the ways in, the
posts, the patrols and the lines the missions depend on (The Clocktower's square, main street and Marcel's way are
untouched). Measured on Low from the same 36 views before and after: 1 to 17% more triangles (the towns most, The
Clocktower 10 to 12%, the crossroads' terraces up to 17%; Low builds fewer pieces of damage than High) and 0 to 10
more draw calls.

**Trees (December 2026):** `PR.tree` (`props.js`) takes a species: `oak` (the default: three to five limbs from a
fork carry one broad crown of lumpy masses that run into each other), `apple` (low and wide, for the orchards),
`poplar` (tall and narrow, along Bridge at Dawn's road and river) and `pine` (a spruce: whorls of branches round the
trunk, every branch a card of needles), or a mix picked tree by tree (`woods`: oak and spruce, round The Radio Mast;
`field`: mostly oak, some poplars; `river`: mostly poplars). Until then every tree was seven to ten balls of leaves
round the top of a trunk. The foot of each trunk spreads into four or five roots that run into the ground (four
cached shapes, chosen by where the tree stands, so they draw nothing from any stream); until December 2026 every
trunk stood on a plinth, a short, wider cylinder with a step at the top. The leaf masses are shaded with normals
turned at random by twig-sized noise and with darker hollows and undersides (a colour built into each cached shape),
so they no longer read as smooth shiny balls, and leaf cards sit over their outer side so a crown's edge is ragged
against the sky. Later that month each mass became a small dark heart inside sprays of leaves (`clump()`: the card,
`leafcard` in `tex.js`, is now a twig with a spray of small leaves, and the cards are spread evenly all round the
mass, none on its buried side), 36 to a mass on High, 28 on Medium and 15 on Low; the cards are smaller, so the
cut-out area a frame draws grew by only 5 to 18% on the four maps measured. A spruce's branches are cards of needles
(`needlecard` in `tex.js`: a stem, bare near the trunk, with two rows of curved shoots, each a bottle brush, out to
a ragged edge) round each whorl's solid mass, which is the dark inside of the tree and casts most of its shadow and
is 62% as wide as the branches reach. On High each branch has three cards (one lying along it, seen from below and
above, one on edge, seen from the side, and one lying beside it), on Low two; until December 2026 the whorls were
the whole tree, solid cones whose undersides made a flat dark roof overhead and whose sides were stacked plates with
hard facets. The needle cards take their numbers from a stream of their own, from where the tree stands, and they
are one mesh for the whole map (a material marked `whole` is not cut into 40 m chunks by `Builder.build`), so they
cost 2 draw calls a frame, not one in every chunk: at the start of The Radio Mast a frame draws about 4% more
triangles at High (1.25 to 1.30 million) and 3% more at Low (325,000 to 334,000). Two rules keep play exactly as it
was. The trunk's collider and the draws from the shared random stream are the old tree's (the shapes take their
numbers from a stream of their own, seeded from those draws and the tree's position), so nothing built after a tree
moves: every collider on every map is unchanged, checked on all three maps at Low and High. And because only the
trunk stops a bullet or a soldier's sight, no leaf hangs below 2.5 times the tree's scale (2 m for the smallest
orchard tree; before, about one tree in ten had leaves below about 1.75 m; a spruce's needle card that would reach
lower droops less, and is shorter if that is not enough, and its whorls keep above the line too, where until
December 2026 the lowest reached about twice the scale), so leaves hide no one the enemy can see. The maps have
fewer triangles than before (The Radio Mast at High about 831,000 to 687,000). On Low the limbs, the spruce whorls
and the trunks have fewer segments, which paid for The Radio Mast's full woods: Low draws about 10% more triangles a
frame where the mission starts and the same as before at the far end. Every quality builds the same map, collider
for collider: until December 2026 each tree's leaves and each hedge's leaf cards took fewer numbers from the props'
shared random stream on Low, which moved everything built after them, so on Low some crates, woodpiles and trunk
heights differed slightly from Medium and High in all three missions. Each tree and hedge now takes High's count of
numbers on every quality, and Low just builds fewer of the shapes (keep it that way: anything quality-dependent
takes its numbers from a stream of its own, or takes the same count on every quality).

**The parachute in the hamlet's oak (January 2027):** `PR.chute` (`props.js`) is sixteen gores of slack cloth with a scalloped
hem, pierced at the top, and a line from every seam down to a kit bag. Before, it was a smooth pale ball with a few straight
lines, which read as a light or a balloon. `maps/hamlet.js` hangs it; the campaign and Warzone's night map both show it.

**Bare winter trees (December 2026):** on a map with snow (`PR.winter`, only The Radio Mast) every tree that is not a
spruce stands without leaves, 68 of them. `bareCrown()` (`props.js`) builds the crown: a leader and four or five
crooked limbs that taper, smaller branches all round each limb, and on every end a card of fine twigs (`twigcard` in
`tex.js`: a crooked stem, side twigs turn about, finer ones on those). The twig cards are lit as part of one round
crown, so the side towards the moon looks frosted and the side against the sky is black. Until then a bare tree was a
trunk with a few straight, thick arms that stopped short. The card's alpha test is lower than the leaves' (`cut: 0.16`
in the material's line, 0.4 without it), because thin twigs fade out first when seen small. The normal passed to
`b.add` is a list of three numbers; a `Vector3` there gives NaN colours, which draw black with a white glow. The
trunk's collider, the shared-stream draws and the rule that nothing hangs below 2.5 x the tree's scale are the old
tree's. At the mission's start High went from 1.28 to 1.34 million triangles and Low from 369,000 to 374,000.

**Hedgerows and bushes (December 2026):** a hedgerow (`PR.hedge`) is a long leafy mass on a rounded earth bank, both
made by `mound` in `props.js`: a tube along the hedge, pushed in and out by noise along it and round it, with a top
that rises and falls and ends that round off. The leafy body is shaded like the trees' leaf masses, its leaf cards
sit on its surface (the lowest hang over the top of the bank), and brambles and weeds grow over the bank's upper
side. The bank spreads at its foot and runs into the field, and its lower sides are overgrown with tufts of long
grass that hang away from the hedge. They are planted by `grass()` in `level.js` (from `b.banks`, which `PR.hedge`
fills), in the same mesh as the field's grass and on numbers of their own, on each side somebody can stand on;
under snow there are fewer and they are straw. (For a while the bank curved back under itself and had nothing on
its lower side, so it lay along every hedge like a smooth dark roll.) Before the hedgerows were made this way, a hedgerow was a flat-sided box of leaves on a box of grass, with leaf cards scattered over it, so
it read as a wall. The bushes in The Radio Mast's woods (`PR.bush`) are a cluster of leaf masses with leaf cards
over them instead of one smooth dark ball. Leaves (`leaves` and `hedge` in `tex.js`) are matte and reflect half as
much sky (the `env` setting on a material preset), since a crown or a bush is thousands of leaves at every angle
with no single shine; before, leaf masses caught the moon like wet balloons and the bushes looked like boulders.
Leaves keep a fifth of the highlight a light makes on them (`shine` in `tex.js`: `leaves`, `hedge`, `leafcard`, `needlecard`; 25 December 2026, test:
`tests/leaves.js`). With the moon behind a tree every leaf caught it edge on, as wet glass would, and a crown was paler than the sky behind it: 8% of what
the leaves covered on Night Drop, 27% at The Château; now 0 and 2%. Snow on a fir stays white. Warzone's day map keeps the 0.15 it had (`dayLeaves`, `mp.js`).
Leaf cards (`leafcard`) are lit the same on both faces, as if they faced out from the crown, hedge or bush they sit
on: three.js turns a double-sided material's lighting direction round on its back face, so until December 2026 every
card that showed you its back was lit as if it faced into the crown, and on the side away from the moon about half
the cards caught it and flashed white like confetti (the `card` option of `MO.patchStd`; the chain-link fence, whose
lighting direction is its real face, still turns round). Grass on banks and mounds (`grass`) is matte too: a hedge's
bank reflected so much sky that at night it read as a pale grey pipe along the foot of the hedge. Play is exactly as
it was: the colliders are the old ones (checked box by box on all three maps at Low and High), and the hedge and
bush shapes take their numbers from streams of their own, seeded from where they stand, so the shared streams are
drawn exactly as before. A hedge is the same shape on every quality (both its shapes come first from its stream),
and so is each of a bush's masses (each has a stream of its own): Low builds coarser hedge bodies and banks, fewer
leaf cards, and three of a bush's ring of masses, a little bigger. They cost about 4 to 8% more triangles a frame on
Low and 6 to 15% on High, with the same number of draw calls.

**A man in plain sight can be seen (25 December 2026; test: `tests/seen.js`, all four with `all`).** In Night Drop, the
Rail Yard, the Chateau and The Clock Tower nearly half of all views of a man in the open at 10 to 30 m had him as dark as
what stood behind him, on Medium and High (Low already had `far`). `fig`, the light on figures, is now three to five times
what it was in the moods `storm`, `fire`, `moon` and `dusk` (`sky.js`), with `far` cut by as much so Low is as it was at a
distance, and the Rail Yard has a little more light from the sky, the fire and the haze (its sky is still black). One
view of 122 is left. The first go at Night Drop (0.7) left it too dim in some places: judge a change by all
four missions and more than one run. Warzone's night is made from `night`, which
did not change.

**The Radio Mast's searchlight is dimmer (26 December 2026).** It holds on you for as long as the fight lasts, and at 70 the
snow round you was flat white with nothing in it. At 22 (`compound.js`) it is still the brightest thing on the map, and the
snow, the grass and the men in it keep their shape. When and how it finds you did not change.

**The M1's reload (26 December 2026; test: `tests/reload.js`).** The hand that brought the clip was the one off the grip, trigger
finger and all: it held nothing you could see and its fingers went through the side of the rifle. Now the rifle has a second
right hand with a clip in it (`buildClipHand` in `gunmodel.js`, shown as `M.chand`; the M1903's `bhand` is the same idea), which takes over
while both are out of sight at the belt: palm to the clip's right side, thumb on the cartridges, and the thumb pushes it in. The
clip itself (`buildClip`) has its eight rounds and its steel. Where the clip, the hand and the rifle go is three lists of keys
in `weapon.js` (`CLIP_K`, `HAND_K`, `RIFLE_K`), with one smooth curve through each (`way()`), so nothing halts half-way: the rifle sags
while the hand is away, gives under the thumb and jumps as the bolt slams, and the hand snatches itself clear just before that.
The bolt stays back until then. With rounds left in it, the old clip springs out first. The time (2.45 s) and when the rounds
count (1.26 s) are what they were. Broken off, the clip hand goes to the grip in 0.14 s, as the other hands do. Warzone's M1
reloads the same way.

**The Thompson moves while you reload it (26 December 2026; same test).** It hung still in the air for 1.9 seconds while the left hand
changed the magazine. Now the old magazine tugs it down as it comes out, it springs back, the new one knocks it up, and if it was
run dry it rolls its right side up and jerks as the bolt is drawn. Two lists of keys in `weapon.js` (`TOMMY_K`, and `DRAW_K` for
the bolt), added to where the gun is held. Times and rounds are what they were, and Warzone's Thompson moves the same way.

**The Thompson is held out to the right while you reload it (26 December 2026; same test).** It was held up across the middle of the
screen, so for 1.9 seconds the gun and the hands covered 82 to 99% of the part round the crosshair, and the street, the men in it and the
objective marker with it. Now it is held lower, further out and to the right (one line in `weapon.js`, the start values that `TOMMY_K` and
`DRAW_K` are added to), and covers 28% of that part at the most while the magazine is changed, and 47% for a moment as the gun swings back.
You still see the magazine change. The M1's reload covers about 50%. Looks only: times, rounds and the moment they count are as they were.
`tests/reload.js` measures it with rays from the gun's own camera. Warzone's Thompson is held the same way.

**The M1903's rounds come up in a hand (26 December 2026; same test).** Its reload hung still for up to 3.4 seconds while a closed fist
waited beside the rifle and each round floated in by itself. Now there is a third right hand, holding a round by its base
(`buildRoundHand` in `gunmodel.js`, shown as `M.ahand`): it fetches each round from the belt, presses it in and goes back for
the next, then takes the knob as a fist (`bhand`). Only ever one of `rhand`, `bhand` and `ahand` shows. In `weapon.js`,
`ROUND_K` is the round's way in, and `OPEN_K`, `LOAD_K` and `SHUT_K` are what the bolt and the thumb do to the rifle, a little
different for each round. Times, rounds, sounds and stopping with a shot are what they were. Warzone's M1903 looks the same.

**The words on the picture read on anything (25 December 2026).** Every word of the HUD has a dark rim (`--shadow`,
`index.html`), the quieter ones are a solid grey (`--dim` on `#hud`), and the bars, pips and diamonds have a thin dark
edge. Before, white over lit snow or a dusk sky was as good as gone, because a see-through white shows its own shadow.
On a computer the goal, the ammunition and the radio line also stand on a soft dark patch (26 December 2026), because the rim alone was not enough: on
the brightest snow the speaker's name had a contrast of 1.1 to 1 and the spare rounds 1.0, now 4.2 and 3.6. Its shadow spreads as far as it blurs, or the edge of the box shows. No goal, no patch; Warzone has it too.
Check a change here on a nearly white picture. On a computer, a goal's marker that would lie on a radio line stands just
over it (`layout` and `H.update`, `hud.js`; test: `tests/lines.js`). Warzone has the same rim, but its letters don't make way for radio lines.

**Words at the foot of the picture on a computer (25 December 2026; test: `tests/lines.js`).** A radio line is up to three lines long and grows upward; the notice
(`#h-msg`, "Stop the runner...") and the prompt (`#h-prompt`) stand at 70% and 62% of the height, or, in a low window, just above where a third line would be, because at 960x540
the notice was printed through it. The test reads every radio line, notice and prompt from the source and tries the longest together in eight windows and both languages.

**The place and date on a computer (27 December 2026; test: `tests/lines.js`).** The line at the start of a mission (`#intro`; in Warzone it says the rules) was printed over the
round map in a big window and through the first hint in a small one. It now stands just above the map, at the left, as big as the rest of the HUD (`--ui`), and on every window size it is
clear of the map, the hint and the radio line. Its place is worked out from the map's own size (`--gb`, `--rs`), so a bigger map moves it too. Touch screens are as they were.

**Nothing on the picture is printed through anything else, on a computer (26 December 2026; test: `tests/labels.js`).** A goal's marker, a Warzone letter or a man's name
used to run straight through a notice, the red words, a hint, a prompt or another name. Now `H.update` (`hud.js`) hides, with a short fade, whichever matters less while
the two share a place: words first, then goal markers (the compass still has them), then names, the nearer man's first. The one that moves instead is a Warzone letter over
the name of a man of yours: both stay, because the name is all that says he is a friend. `layout` finds the words five times a second. It is drawing only, and touch screens are as they were.

**Where the sounds are made (25 December 2026; test: `tests/sounds.js`).** The 188 sounds take about two seconds of sums once Deploy has been pressed (only then is
the sample rate known). They used to be done between the frames, in bites of up to 50 ms, so the first seconds of every mission stuttered. Now `js/audio.js` starts
itself as a Worker (`sendOut()`; the last lines of the file are the Worker's side), two sounds asked for at a time, in the same order as before, and handed over
without a copy; the same samples to the last one. The three menu sounds are still made at once on the page. A browser without Workers, or one whose Worker breaks or
gives no answer in 8 s, makes them on the page as before. `MO.audio._drain()` (tests) fetches everything home and finishes it there.

**Sound mix (December 2026):** every layer (the guns with every other sound, the rain bed with the distant battle,
and the music) goes into the master compressor 8 dB down (`MIX_IN` in `audio.js`), comes out 3.5 dB up (`MIX_OUT`)
and passes a tanh soft clip whose ceiling is 1 dB under full scale (`CEIL`) before the Volume slider. Until then the
guns reached the compressor at up to 8 dB over full scale, so it and the soft clip were turning the whole mix down
and back up all through a fight: the rain dipped with every shot, and because Web Audio's compressor adds about 3 dB
of its own to anything under its threshold, the rain and footsteps came out nearly as loud as the gunfire. A
recording of the scripted player's run through mission 1, replayed through the old and the new settings, shows the
gunfire peaks about where they were (the loudest moment 0.3 dB down, the loudest twentieth of the time about 1 dB
down), the middle of a fight about 4 dB quieter and the quiet moments about 6 dB quieter; the loudness range went
from 4.2 to 9.1 LU, and the soft clip works less than half as often. At the default volume a minute of fighting in
mission 1 now measures about -18 LUFS (about -15.5 before), the usual aim for laptop and phone speakers, with true
peaks under -1 dBTP at full volume. The rain bed and the music are 2 dB further down as well (`RAIN_LEVEL` 0.44 and
`MUSIC_LEVEL` 0.36, from 0.55 and 0.45), so footsteps and movement nearby stand out from the rain. To recheck after
changing a sound or a level, run the tests with `--sound` (below).

**Tests:** `node e63334287a3deaa3/ironveil/tests/play.js` (with the site served on port 8765) stands in for a person
playing: for each mission it checks `reach()`, checks that the path grid agrees with the collision (a soldier-sized
body walked between every pair of neighbouring free cells) and has a scripted player walk the mission to its end by
the path grid, fighting, planting and coming back in from checkpoints, at two skill levels (`--skill human` is slow
to react and wobbly); and it checks the shooting numbers (the time-to-kill table, full-auto round counts at 20, 30,
60 and 144 frames a second, aim sensitivity against the field-of-view ratio) and how soldiers fall (eight kills on
open ground: each at rest within 6 s, never under the ground or high in the air, struck where aimed, on his back
when shot in the head or chest from the front and on his face from behind, in at least three of those four, since a
body now and then rolls over; until December 2026 it wanted the heights of the body's points to give five different
keys, which failed by chance about three runs in five). When no mission is named it also checks the menus and
retries (`--menus` for those alone): the game's own release of the mouse, reported late, must not pause it, and the
player's (Esc) must; a double-click on Deploy or Retry starts the mission once; Retry and then Quit ends at the
title; and four retries leave the same number of textures and geometries on the graphics card as two; Restart
mission asks before it throws a run away (Quit too, before the first checkpoint); a checkpoint survives the page
being opened again and an older save still loads; a death counts once however you leave the death screen, your own
charge included; and only your own death says "Killed in action" (anything else is
"Mission failed"). `--sight` (part of the full run) checks what can be seen on Low: a man 30 m off in The Battery
against what is behind him, and how much of the picture the blood on the lens covers. `--sound` (not part of the
full run; about three minutes) checks the mix: the scripted player plays a minute of mission 1 while the game's
sound is rendered offline (an `OfflineAudioContext` stands in for its `AudioContext`, and the game is stepped 50 ms
at a time between the render's suspend points), and the result is measured the way ITU-R BS.1770 does; it fails if
the true peak at full volume is over -1 dBTP, if the loudness at the default volume is outside -18 ± 2 LUFS, or if
the loudness range is under 4.5 LU (that minute measured about 2.7 LU with the old mix and about 5.7 with the new),
and it prints each layer's loudness where the layers meet (taken from `MO.audio._buses()`), the first place to look
when the balance changes. Its waypoints (`ROUTES`) go through each map, so change them when a map changes. A
waypoint can also be `['until', phase]`, which stays put, fighting, until the mission's phase is that one (mission
5's roof), and `['use', id]` on a target more than 1 m up turns to face it and holds the use key where the
`'straight'` steps before it left the player. After the walk it lists where each death happened (the phase, the
route step and the place), so a checkpoint or a corner that keeps killing you shows up. When the walk stalls it
prints what the scripted player saw (the game's state, health, ammunition, the soldier it was looking at, the
nearest soldiers), and it waits on the game's state, not on fixed times, so it can run while the machine is busy;
running two at once is a cheap way to find a fault that only shows on a slow machine. A check that stops (a browser
that dies, a wait that runs out) counts as a failure and the run goes on.
A test that draws should stub `Element.prototype.requestPointerLock` (as `tests/drill.js` does): a browser without a screen that holds the pointer sends
itself mouse moves without end (145,000 in two pictures), and each picture takes 10 seconds instead of half a one. A real computer does not do this.

**Saving:** `localStorage` `ironveil:save` = `{v: 2, settings: {quality, sens, invertY, vol, music, fov, blood,
keys, autoReload, diff, shake, flash}, missions: {nightdrop: {done, best, time}, radiomast: {...}, bridge: {...}},
hintsSeen: {sprint: 1, reload: 9, ...}, seen: {nightdrop: 1, ...}, last, cp}` (`cp`, since 22 December 2026, is the
last checkpoint reached: `{id, ids, pos, st, time, retries, tl}`, the mission, the targets done, where to come back
in, the mission's own state and the debrief's numbers. One is kept, whichever mission it is from, and while it is
for the mission on the title a **Continue** button there brings you back to it after a reload, a closed tab or Quit
(`M.saved` and `M.resume` in `mission.js`; a damaged one is ignored). Finishing that mission or resetting the story
clears it. It means a mission's `st` may hold only plain numbers, words and flags; `seen` lists the missions whose
opening film has played, see Story and opening films; `diff` is the Difficulty setting, `recruit`, `regular` or
`veteran`: how well the enemy shoots, how often his grenades come and how much a hit hurts you; older saves are
`regular`; `music` is the Music slider, its own level under Volume, and both sliders are squared so loudness changes
evenly along them; `shake` is Camera shake, `full`, `half` or `off`, and `flash` is Softer flashes, which dims every
flash of gunfire and blast: someone whose system asks for reduced motion starts with no shake and softer flashes;
`vibe` is Vibration (shown only on a phone that can buzz, `navigator.vibrate`: Android; iPhones and computers have
nothing a page can buzz): `MO.buzz` in `fx.js` buzzes for your shots, the melee landing, hits you take and
explosions close by; `bright` is the Brightness slider, 0.6 to 1.6 and 1 by default, read by `render.js` every
frame: the dark part of the picture gets all of it and what is lit 0.4 of it (exposure times `bright` to the 0.4,
lift times `bright` to the 0.6), like the brightness setting in other shooters, since screens differ so much;
`hints` is Control hints, and `hintsSeen` counts the control hints already learnt: 1 once one has been on screen for
2.5 s, 9 once the player has done what it teaches; saves without these keys get the defaults) (`best` is the grade,
0 to 5; `last` is the mission the game opens on next time: the one last started, dropped when a mission is finished,
so a return visit opens on a mission being replayed, or else on the first one not yet beaten; until December 2026 it
was saved but never read back, so the game always opened on the first one not yet beaten); a `v: 1` save from the
old game keeps only its look speed and blood setting (old mission progress does not carry over, because those
missions no longer exist). The language is the Back Room's `lang:v1`.
What Auto graphics came down to on this computer is kept apart, in `ironveil:auto` (see "Speed"); losing it costs
nothing.

**Settings on a computer:** from 1000 px wide the Settings card is up to 1060 px across and its menus are as wide as
their longest choice, so none is cut off, in Spanish either (`tests/settings-words.js`, the campaign and Warzone, which
share this screen). A longer choice, or a longer name beside a menu, has to pass it too. Narrower screens are unchanged.

**Controls:** two key layouts, chosen in Settings (`settings.keys`): **Mac** (the default on Macs, for trackpads):
hold Left Shift to aim (right click works too), hold Left Control to sprint (Control+click on a Mac arrives as a
right click and is treated as a left click); **Classic** (the default elsewhere): hold Shift to sprint, right click
to aim. In both, W pressed twice within 0.3 s also sprints, for as long as W stays held (not a toggle: let go of W
and you walk again; December 2026).

**Control hints** (`hud.js`, December 2026), the way CoD teaches its controls: one small panel at a time, each at
the moment it matters and in order of urgency: badly hurt (under half health: get behind cover), reload (a quarter
of the magazine or less, with rounds left), melee (a soldier within the butt stroke's 2.3 m, in front; computers
only, since touch screens have no melee button), aim and fire (the first fight), crouch and prone (a soldier
starting to see you, no fight yet), grenades (12 s into the fighting), sprint (6 s in, on the ground, no fight),
slide (after 1.2 s of sprinting that gets you somewhere: pushing at a wall doesn't count), the map (45 s in) and switching weapons (80 s in). Each shows once, for 6.5 s (8
with a line of text), and goes a second after the player does what it teaches; `hintsSeen` in the save retires it
for good after 2.5 s on screen, or as soon as the player does it, so someone who already sprints never sees the
sprint hint. The first (`move`, 22 December 2026) says how to move and look, to anyone who hasn't yet moved 1.5 s
in.

**On touch screens** (the same day): a **Hit** button (`#t-hit`, the rifle butt) comes up only while a man is in
reach (`near`, checked four times a second), the Nade button carries the number left (`data-n`), radio lines have a
dark plate behind them, and while the map is open (`#touch.map`) the buttons that would lie over it are hidden. On
computers it is a panel on the left with the key caps of the chosen layout; on touch screens a line in the radio's
band near the top (same place and width), which waits while a radio line is showing or queued and gives way to one
that starts (cut short before 2.5 s, it comes back later). Hidden while the map is open or behind a scope. Settings >
Control hints turns them off; turning it back on clears `hintsSeen`. Control isn't the default sprint off Macs
because Control+W closes the browser tab on Windows and Chromebooks and a page can't stop it. Both: WASD, mouse or
trackpad (arrow keys also look), left click fire, Space jump, C crouch (toggle; while sprinting it slides), Z prone
(toggle; very low, slow, much harder to see and hit), R reload (automatic when the magazine runs dry,
`settings.autoReload`), E plant a charge, F melee (a butt stroke: the gun is drawn back, then swung so the stock
sweeps in from the right into the middle of the view; the blow lands 0.19 s after the key, not on it, with a lunge
of up to about a metre at the soldier within reach and the view turned a little toward him, then a thump you feel
(the view knocked back, a jolt, a deep thud); a miss swings on through and a wall in front takes the stock with a
knock. Silent; kills outright from behind or on a soldier who hasn't seen you, 90 damage otherwise: a rifleman from
the front too), G grenade (`js/actions.js`: two per life, a pouch sometimes holds one more; since December 2026 the
throw is a sequence you watch in your own hands, 1.7 s long (`THROW` holds its times): the gun drops out of the way
(`MO.weapon.stowK`, which also blocks firing, aiming, reloading and switching until it is back), your right hand
reaches down to the webbing on your chest, where the grenades you still carry hang by their levers, and pulls one
off; your left hand hooks the ring and draws the pin; the arm goes back and throws, and the lever springs off as it
leaves the hand, which is when the count on the HUD drops and the 3.2 s fuse starts (`release()`), 1.2 s after the
key. Dying or a cutscene mid-throw cancels it and keeps the grenade (`stopThrow`). The webbing, the two bare-handed
fists (`MO.gunModel.buildNadeHands`) and the grenades on it are one small rig on the gun's camera, hidden except
during a throw; the sounds are `nade_off`, `nade_pin` and `nade_lever`; 3.2 s fuse, kills within about 7 m it can
see, hurts you within 6 m, the bang alerts the area; soldiers throw the same grenade through `MO.actions.launch`,
half as hard on their own side, and while one lies within 12 m the HUD shows a red arrow toward it and its distance,
`#h-nade`; since 25 December 2026 it lands in the same place on every screen (test: `tests/lands.js`; numbers: `NADE`):
it flies in steps of 1/180 s whatever the picture rate, with one bounce, where the same throw used to come to rest up
to 5 m apart at 60 and 120 pictures a second, or with the aim a hair higher. A level throw stops about 18 m off, a
raised one 22 to 26. A soldier's rolls about two metres on, so `lob()` aims two metres past you, give or take one and
a half: stand still and it costs you about 26 of your 100, much as before. Warzone has the same
flight, and needs it more: there every player's page works out the flight of every grenade for itself), T inspect the weapon, M map (a paper sketch, north up: the ground from the paint mask (lane, mud, grass,
running water), a 20 m grid, the colliders (buildings, walls, hedges, fences), the mission's place names
(`mapNotes`), then the targets you can act on, the exit once open, your ping and your position, with a key
underneath; nothing about the enemy), V ping a spot for 10 s, Tab or Caps Lock the status panel, Esc pause. 1 and 2
pick a weapon, Q or the mouse wheel swaps between the two; health refills on its own, so there is no heal key. The
Controls card and the title's key list are written out for the chosen layout. On touch screens: a floating move
stick on the left, look on the right, and Fire, Aim, Load, Jump, Duck, Nade, Hold, Map and pause buttons, and a tap
on the ammunition count switches weapons (`#touch`, shown only while the game is played by touch; laid out for
portrait and sideways).

**To add a mission:** copy `js/maps/compound.js`, give it a new `id` and the next `num`, add its `<script>` to the
list in `index.html` (after `missions.js`), remove it from `COMING`, and add its words to `es.js`. A mission file
gives `paint(x, z)` (ground: how low, how muddy, how grassy), `build(b, L, rnd)` (adds the static world to a Builder
and sets `L.targets`, `L.spawn`, `L.posts`, `L.gates`, `L.exit`), optional `after(L, S)` (moving things),
`objective(M)`, `intro`, `onBegin`, `onBlow`, `update`, the debrief and death lines and `par` times. Optional
extras: `mood`, `flow` and a fourth `paint` value (running water), `reeds`, `mapNotes` ([x, z, name] labels
on the map), `marks`, `exitHold`; a target may be `instant` (done when the hold completes, with its own `verb` and
`doneMsg`), `locked(M)` and `hidden(M)`; `MO.enemies.wave(rifles, smgs, gates)` sends an attack from gates of your
choosing. Keep the centre line of any corridor soldiers must walk (a trench, a doorway) on a half metre and at least
1.8 m clear between colliders, or the 1 m path grid has no free cell down it. New target kinds go in
`MO.props.target` (`js/props.js`): `{group, r, h, my, blow(instant), mend(), update?}`.

**Still kept in this folder for WWII: Ironwing:** `env/core.js`, `env/post.js`, `env/texgen.js`, `env/scans/` (with
`CREDITS-env.md`) and `assets/lib/meshopt_decoder.js`; WWII: Frontline itself no longer loads them.

**To test:** serve the repo and open `/e63334287a3deaa3/ironveil/?q=low` (neither game needs a preview flag any more) (`q` forces a quality preset). **Climbing, vaulting and the roll
(December 2026):** a jump only reaches 0.74 m, so most of what stands on a map (crates, walls, lorries, wagons:
about 370 of the 2,200 collision boxes across the eight missions have tops between 1.2 and 2.2 m) could never be
stood on. `player.js` now has three moves, all worked out from the same collision boxes that stop you (`phys.js` is
unchanged).

**Climb:** Jump (Space, or the Jump button on a touch screen) in front of something whose top is `MAN.min` (0.5 m)
to `MAN.reach` (2.15 m) above your feet pulls you up onto it, if there is room on top to crouch and nothing over
your head on the way up (`ledge()`); pushing forward into such an edge while in the air (up to `MAN.air`, 1.75 m)
does it without a second press, so jump-then-forward at a wall climbs it.

**Vault:** a low, thin obstacle (top no more than `MAN.vaultH` 1.3 m up, no more than `MAN.vaultT` 0.95 m through,
lower clear ground beyond) is crossed in one move when you are pushing forward at it. **Roll:** land faster than
`ROLL.v` (7.2 m/s, about a 1.7 m drop) while moving, or land at all after pressing Crouch in the air, and you roll
and come up running (`ROLL.dur` 0.62 s, low, fast, along the way you were going) instead of stopping dead. While a
climb or vault runs (`man`), it alone moves you (no gravity, no collision: both ends were checked before it began);
`P.handsK` lowers the gun and stops it firing (`weapon.js`), and the view dips and leans with the body (with Camera
shake on Full a roll takes the view right over; on Half it dips, on Off it stays level). Online (Warzone) a climbing
or rolling player is sent as crouched, with the flags there already were. Soldiers do not climb. To check: the
page's `window.__mo` and a script that stands in front of every plain box with a top from 0.55 to 2.15 m and presses
Jump (41 tried on mission 1: 33 climbed, 7 of the thin ones vaulted with forward held, the rest had a wall or a
hedge on top), then `tests/play.js nightdrop` (reach, paths and the walk all still pass).

**Your hands on the wall (December 2026).** The view used to rise over a wall by itself, with the gun dipped and no
hand touching anything. `js/climb.js`, campaign only like `work.js` (index.html leaves it out for Warzone), now puts
them there. A climb: both hands go flat on the edge and stay on it while you rise past them, and the gun is down. A
vault: your left hand leaves the gun, goes down on top of the wall and pushes off, while your right keeps the gun
up, muzzle high (`MO.climb.gun`, read by `weapon.js`). The hands are `MO.gunModel`'s `buildPalms()`, made as a
mission starts so the first wall doesn't stutter. They hold a point in the world, taken once from the move
(`P.man`, which `player.js` now shows), and only their way there and back is in front of the camera. `atGun()`
finds the middle of the gun's own left hand, so the hand comes home to where that one appears; with a fixed point
it was 20 cm off and you saw it pop. Nothing about how far, how fast or where you climb changed, and the gun still
can't fire until the move is over. `tests/climb.js` climbs and vaults a box of its own at 60 and 30 frames a second
and with two guns: hands on the edge and still there, never two left hands or none, home within 3 cm, and nothing
left behind when a mission restarts or you fall half way over.

**The glider's wings (mission 1's start):** the raised wing's collider was one block 9 m long and 1.8 m tall with
the wing well above most of it (an invisible wall beside the wreck you wake up next to), and the other wing had no
collider at all; each is now a run of short turned boxes that follow the slab (`wing()` in `PR.glider`, `props.js`):
you can walk under the raised end, crouch further in, and walk up either wing from its tip. A pass over all eight
missions comparing every collision box with the vertices drawn inside it found the rest tight (15 of 2,210 boxes
stand out 30 cm or more past what is drawn, mostly heaps and wall ends).

**Fingers or a mouse (24 December 2026; test: `tests/phone.js`, real taps and a real mouse).** `MO.touch` is no
longer "this device has a touch screen": a laptop with one (many school Chromebooks) never got its mouse caught. It
starts as what the device mainly points with (`pointer: coarse`), and `watch()` in `js/input.js` changes it at the
first real touch, mouse movement or key press (not while a finger is down, not while typing in a box), and emits
`touch`; so read `MO.touch` when you need it and never keep a copy. `MO.canTouch` is whether it could be touched at
all, `MO.startTouch` how the page opened (the graphics go by it, once); `?notouch` still means never. Duck while
sprinting slides, as C does. A grenadier's raised arm comes down after his second (`JB.tick`): he throws, also at a
man he can see (`lob()`, enemy.js), or puts it away. Whatever is placed on the HUD by a position on the screen is
divided by `MO.uiK`.

**Words on a phone:** `.h-msg`, `.h-prompt` and `.h-wave` break over lines there and have places of their own,
upright, sideways and on the smallest phones; `phone.js words` reads every message, thing to do, hint and red line
out of the source and checks each in both languages at 390 x 844, 844 x 390, 568 x 320 and 667 x 375, so a new one is
checked by itself (`CAMPAIGN=1` leaves Warzone out, which halves the time). On a computer the grenade warning's words sit under the crosshair, and above it while a "hold E" prompt is up (`#h-prompt.on ~ #h-nade b`), because both want the same place and a grenade often lands while you are planting; `labels.js` checks that. The prompt and the notices have a soft dark band behind them on a computer (`::before`, takes no room), or they are lost over lit snow. The grenade warning (`#h-nade b`) is two short
lines to the left of the buttons, Hit among them (until 25 December 2026 one long line that ran over Nade, Load, Aim and Jump,
the buttons you need just then), and sideways under 760 px wide the gun's name is left out: the radio's words ran over it.

**The notch (25 December 2026; test: `phone.js notch`).** What is drawn in play keeps `--gl`, `--gr`, `--gt` and `--gb` from the
edges, which are at least what the phone keeps for itself (`safe-area-inset-*`); every card (`.card-wrap`: Settings, Controls,
Missions, Story, the pause menu, the results, Warzone's room and last screen) has it as padding. Until then the cards had
20 px, or 8 above and below sideways, so on an iPhone held sideways the words in Settings were under the notch and its last
rows under the bar at the bottom.

**The clock and the scope on a phone (25 December 2026; test: `phone.js words`, nine shapes of phone, both languages).** A
mission's clock (`MO.hud.clock('Guns called: 2:29')`: words, then ": ", then the time) stands in two lines on a phone, the
words small above the time: in one line it ran into Under fire. Upright it is under the rounds left; sideways it is beside
the radar, and the radio's words begin after it while it runs. Steady stands under the radar and your health sideways (it
lay on the radar), and upright at your left thumb; `--st` is its top, and the breath bar hangs from it. Its words are beside
it sideways and beside the radar upright (they lay under the radio's). On upright screens lower than 600 px there is no
place left, so it stands in for Nade while you look through the scope, and Warzone's buttons fade for the four seconds its
opening line is up. Computers look as they did.

**A long goal on a phone (24 December 2026; test: `phone.js words`).** The goal at the top left takes three or four
lines there. `hud.js` measures where it ends (`--ob`) and the radar, the health bar, the clock, the bar of whoever you
look after and, upright, the compass and the radio hang from `--ru` (`index.html`), which is never above that; they used
to stand at fixed heights and the goal ran into the radar. Move them by `--rt` and `--rs`, not by a `top` of their own.
The radio says a long line in parts on a phone (`short()`, `hud.js`): a sentence or two at a time, 100 letters at most
on a narrow one and 150 on a wide one held sideways, each for its share of the line's time. A marker that would stand on
the compass comes down under it, or is left out while the radio is there (the compass shows it).

**A phone held sideways (24 December 2026):** the title's bars stand three by three in a window under 360 px high, so
the name and the last bar both fit; Missions shows the missions first and the record under them; at 568 x 320 Duck is
below Fire, Nade above Load and Hit low in the middle, so nothing lies on the crosshair, and the radio's words stand
where the red words go while there are none.

**The way out of a page:** the buttons of Missions, Settings, Controls, Story and Pause stay at the bottom of the
card while the rest scrolls; `phone.js pages` and `warzone` open and shut everything by taps, so add a new page
there.

**Leaving and coming back (24 December 2026; test: `phone.js leave`).** `js/audio.js` stops the sound itself whenever
the page is out of sight, on every screen (until then only in play and in Warzone: the title, a film and the death screen
played on in your pocket), and starts it again when you are back. A phone also stops it by itself (a call, an alarm;
iPhones call that state `interrupted`) and may only let it start at a touch, so `wake()` asks again when the state
changes, when the page is shown and at every touch, click or key until it runs; `check()` turns it off and on once when
the phone says it runs but its clock stands still. While it is stopped `play()` drops sounds, so they don't all go off
together afterwards. `I.drop()` (`js/input.js`) lets go of everything held when the game takes the buttons away (you
die, a pause) or you leave: a thumb on the stick or on Fire used to stay there when the phone never said it was lifted.
A finger that is still down is taken up again at its next move, the stick where it was.

**Ammunition (25 December 2026).** A pouch lies on the floor its man stood on (`EN.drop(x, z, y)`, `enemy.js`); one from a man
up at a window or in a loft you are not in yourself still lies on the ground, where you can reach it. Eight lie about at most:
the ninth takes the place of the one furthest from you (there used to be no ninth, so late in a mission nobody dropped any).
Warzone calls it without a height and keeps the old behaviour. The Clocktower has a box of ammunition in the belfry (`BOX`):
the rifle has 30 rounds and nobody falls near enough up there to leave you more. At 10 rounds or fewer its marker comes up and
Dunning says once where it is.
Since 26 December 2026 the other missions' boxes do as much (test: `tests/ammo.js`). A box is a mark with `ammo: true` in its mission's
`marks`. When the gun in your hands is down to its last magazine (12 rounds for the rifles), that mark lights up in the world, on the
compass and on the radar, and one notice says how far the nearest box is (`runningOut()` in `hud.js`; it can say so again once you have
filled up). With nothing in either gun, the click that says so names the box too, if there is one (`MO.hud.box()`), and the fallen only if
there is none. Before that, the box stayed as faint as it is for a man with full pouches: in Bridge at Dawn the scripted player ran his
Thompson dry 6 m from one. `said: true` marks a box its mission has a line of its own for (the belfry's).

**What the HUD costs (25 December 2026).** `H.update` was the dearest single function in the game's own code, in a fight with fourteen
men. Two causes, both in `hud.js`: it asked the browser where the compass, the radar and the radio line
stand every frame, which makes it work the whole layout out on the spot (now `layout()`: five times a second, and at once when
a new line comes up or the screen changes size), and it drew the compass again every frame (now only when you have turned by
0.03 degrees or a marker has changed). With the processor slowed four times: 4.0 to 3.4 ms a frame turning, 3.4 to 1.4 standing
still; with the canvas drawing counted in, about 30% less turning and over 80% less standing still. Tried and dropped: copying
the ticks from a strip drawn once, faded at the ends with `destination-in`; that costs twice what the blurred ticks do.

**How the soldiers move (25 December 2026; test: `tests/moves.js`).** Everyone is posed in code, no recorded clips
(`pose()` and `feet()` in `js/enemy.js`; the numbers are `MO.TUNE.walk`), the same for the campaign, the squad, the films
and Warzone. A foot that is down belongs to the ground, not to the man: he moves and turns over it until it has to leave.
The two take turns by a clock that runs with the ground he really covers, each step going to where he will be when it
lands; the foot comes down on the heel and leaves off the toe. How long a stride is, how long a foot is down, how high it
swings and when the hips are lowest go by his speed, as measured from people walking and running (a run has a moment with
both feet off the ground). Standing, a foot steps only when it is out of place: he turned, raised his weapon, knelt, or
was pushed by a hit (then the foot on that side goes first, to where the push will leave him). Going sideways his hips
turn part of the way while his weapon stays on you; he leans into starts, stops and turns; crouched he walks bent over,
his head as high as when he kneels. Until then the feet hung on the body: they slid 47 cm when he turned on the spot, 55
when he stopped, and a crouched man glided along on one knee without a step. Nothing about where he goes, how fast or when
he shoots changed. Rounds are matched to the head as drawn, so keep the heights that the test asks for. It costs about
0.02 ms a man a picture on a computer, as before. `SHOTS=<folder> node .../tests/moves.js` saves film strips: look at them after any change.

**Mortar bombs (25 December 2026; test: `tests/bombs.js`).** One rule in all four missions that drop them near you (Bridge
at Dawn, The Radio Mast, The Crossroads, The Clocktower): a bomb whistles on its way down (`incoming`), hurts only with a clear
line from the burst to you, and, from a second and a half before it lands, within 9 m and on your level, has the grenade's
arrow and the words "Incoming! Get away" (`hud.js` reads the mission's `bombs()`, those in the air). Until then the first two
only had a thump far off, the bomb came down where you had just been with nothing to say so, and it hurt you through a
wall. Those that are part of the story (the two on the belfry, the ships' shells at The Battery, which never fall near
you) have no arrow. A new mission with bombs needs `bombs: () => list` of `{x, z, t}` (`y` if not on the ground).

**Shots from somebody you cannot see (25 December 2026; test: `play.js --numbers`).** A soldier outside your view used to hit
as often as one in front of you. Now (`fromUnseen`, `js/enemy.js`; numbers in `T.unseen`) his first shot, or his whole first
burst, goes past you and a pale arc round the middle of the picture points at him (`MO.emit('warn')`, drawn by `hud.js` with the
red one of a hit); after that he hits half as often until you have him in view. Five seconds without a shot from him, or a
look at him, and he warns you again. The edge of the view is the real one, kept between 34 and 63 degrees off the middle, so a
phone held upright is treated kindly. On Veteran there is no warning and he hits four times in five of what he would. Both
arcs keep pointing at the place while you turn (not in Warzone, where they are as they were). **The first mission is no longer
the hardest:** the scripted beginner was hit by 35 bullets in Night Drop, and by 2 to 18 in each mission after it,
because you are alone there until the first gun. Its soldiers now find you a quarter less often on Recruit and Regular
(`ease: 0.75` in `js/maps/hamlet.js`; any mission may have one). With both changes: 12 and 19 bullets in two runs, and none
or one death where there were two.

**A press on Fire is a round (24 December 2026 by thumb, 25 December 2026 with a mouse or Enter; tests: `phone.js thumbs`,
`tests/clicks.js`).** In Warzone too since 26 December 2026, but only on a computer (`kept`, `js/weapon.js`; see `warzone.md`). A press is kept for 0.3 s (`I.fireP`, `js/input.js`;
`TAP`, `js/weapon.js`), so one that comes between two rounds of the M1, while the gun is still coming up from a run, just
before the M1903's bolt is closed, or down and up within one slow frame is not lost; and wanting to fire stops a run
(`W.shooting`, read by `js/player.js`), which goes on by itself when you still hold forward and Shift 0.2 s after the last round
(half a second by thumb). A button still down stops no run while no round can come from it (`able`: in a reload, empty, a grenade
in hand, or the M1's one round gone; 26 December 2026), so you can get to cover while you reload; a new click on an empty gun
does, and reloads it. No gun fires any faster for it. Until then Fire did nothing at all while you ran, and the M1,
clicked six times a second, fired three rounds a second, not its five.

**F, G and R while your hands are busy (25 December 2026; test: `tests/hands.js`).** Never in Warzone, where such a press does nothing,
as before. `W.asked` (`js/weapon.js`) is the newest press of the three that has not been answered yet, kept for 0.75 s (R 1.15 s, long
enough for the M1903's bolt; a second F in a swing or G in a throw 0.3 s, so a double tap does it once), and done as soon as the hands
are free: after a change of guns, a swing, a throw or the bolt. F and G do not wait for a reload: they leave it, at once (`W.leave`).
What has gone in stays in: the magazine's rounds count when it is home (`load()`; in Warzone when the reload is over), a bolt left open is
shut on the rounds pressed in so far, and the gun and both hands ease back in 0.14 s from where they were (`fade`, `LP`). A reload left
early gives nothing and costs nothing. A swing in the middle of the bolt's cycle leaves the bolt to be worked after it (`owe`), so it is no
way to skip the bolt; a grenade waits until the bolt is home. G with no grenades left says so and leaves the reload alone. Until then all
of these presses were lost: a man in your face in the middle of a reload could not be hit for up to two seconds, and after a round of
the M1903 for one.

**A gun with nothing left for it (25 December 2026; test: the end of `tests/hands.js`).** In Warzone only while online play is off. The pull that clicks brings up
the other gun, if that has any rounds, in it or in the bag (`W.update`, `js/weapon.js`), with keys as well as by thumb; an automatic
gun does it with the trigger still held after its last round. With nothing in either it clicks and says "Out of ammunition. The fallen
leave some." (every 3 s at most), and stays in your hands. Until then a gun run dry at a computer only clicked until you pressed Q, and
with both empty nothing on the screen said why.

**One swipe of the wheel, one gun (25 December 2026; test: `tests/wheel.js`).** Not in Warzone, where the wheel still swaps once every
350 ms. A firm two-finger swipe on a trackpad glides on for a second or more after your fingers leave it, and that used to bring the
first gun straight back, as did spinning a mouse wheel. Now a swipe or a spin changes guns once (`js/input.js`, the wheel listener).
The next one counts after 300 ms without a wheel event, or when the wheel turns the other way, or when a dying glide picks up again,
which is a second swipe; never sooner than 600 ms after the last change, about as long as the change takes. A glide that began in the
menu does nothing in the fight. With Shift held (aim, on a Mac's keys) some computers send the wheel sideways, and that counts too.

**Resume right after Esc (25 December 2026; test: `tests/mouse.js`).** After the player's own Esc, Chrome refuses to give the mouse back
for more than a second (about 1.3 s, measured with a real key in a real window). The game asked once, so Resume pressed sooner than that
left you in the fight with a loose mouse until you clicked, and that click was not a shot. Now `I.lock` in `js/input.js` asks again every
150 ms after a refusal, for 2.5 s, while the game still wants the mouse. Warzone's menu has it too. A made-up Esc from a test never starts
the browser's pause, so the test acts the refusal itself.

**Cmd on a Mac (25 December 2026; test: `tests/keys.js`).** A Mac does not tell a page that a letter came up while Cmd
was held, so W let go with a thumb on Cmd stayed down and you walked on by yourself until you pressed W again (Enter
fired on in the same way). Now every key except Control, Shift, Option and Caps Lock is let go when Cmd comes up; one
that is still held goes on repeating, and that takes it up again. Cmd and a letter is left to the browser and does
nothing in the game (Cmd and C used to crouch as well); only Cmd and an arrow is held back, as before, so it does not
leave the page in a fight.
Tested with sent key events, not on a real Mac. Shared with Warzone.

**The browser's own keys (25 December 2026; test: `tests/keys.js`).** While you play (`I.active`), Tab, Space, the arrows
and every letter pressed with Control are kept from the browser, in both layouts and for the repeats of a held key too:
before, holding Tab for the map moved the browser's focus off the game, and crouching with Control in the Classic layout
let Control+R load the page again and Control+F open the search bar. Control+W, which closes the tab on Windows and
Chromebooks, can't be stopped by a page, so with Control down in play the browser asks before it closes (`beforeunload`);
if the player stays, every key is let go, because none of them will be heard coming up. With Control up nothing is asked,
and in the menus every key is the browser's own again.
The mouse is kept the same way: its thumb buttons went back a page and out of the mission, Control (crouch) with the wheel (the next
gun) zoomed the whole page, and on a Mac's trackpad two fingers sideways can go back a page and a pinch zooms it. The wheel
still changes guns.

**Controllers (25 December 2026; test: `node _tests/controls.mjs ironveil`).** The game uses the site's shared controller
script ([controls.md](../site/controls.md)); `I.padStart()` in `js/input.js` holds the buttons and `I.padPoll()` reads them once a
frame. Left stick moves and its click sprints (one click, until the stick is let go or you aim; while aiming it holds your
breath), right stick looks and its click is melee, LT aims, RT fires, A jumps, B crouches or slides, X reloads, Y changes gun,
LB uses and plants, RB throws a grenade; on the arrows up is the map, down lies prone, left inspects and right pings; View is
the status, Menu the pause menu, and B goes back in the menus. In a film the first press of A shows the skip button is picked, the second presses it.
Three things to keep: the mouse is never asked for while a controller is in use (`I.lock`, and `C.lostMouse` in `js/cine.js`,
or the browser's "press Esc" bar and the pause menu come up); picking up the mouse or keyboard gives everything back at once
(`change`); and Settings > Aim help works for a stick too, as for a thumb (`aimHelp` in `js/player.js`), so it shows in
Settings then. The hints, the Controls page and the map's "to close" line name the buttons of the controller in hand
(`I.padName`); the game writes its own list, so the shared one is off. The extra help a thumb gets in `js/weapon.js` stays the
thumb's.
Leaving the window pauses the campaign (a controller has no mouse whose release would do it); a Warzone match goes on. The
mouse arrow is hidden on the picture while a controller is in use. `want` in `js/input.js` is whether the game still wants the
mouse: one that the browser hands over after the pause menu opened is given back. Warzone's away clock (`I.padAt`) counts a
button or stick that changes, not one that stays pressed.

**Press once to aim (25 December 2026; test: `tests/tapaim.js`).** A setting, off unless the player turns it on
(`aimTap`, `s-tap` in Settings, hidden with the Keys row on touch screens). With it on, the aim key or the right mouse
button turns aiming on and the next press turns it off, for both sets of keys. Pressing the sprint key while moving
forward also ends the aim, except through a sniper scope, where that key steadies your breath. A pause, a death or
leaving the page ends it too (`I.drop`, `mode`). The touch Aim button always worked this way and controllers always hold
the trigger, so neither reads the setting. Warzone shares it. Old saves have no `aimTap` and get the default.

**Aiming speed (26 December 2026; test: `tests/aimspeed.js`).** A second slider under Look speed (`aimSens`, 0.4 to 1.6, 1 as it
comes, `s-asens`). Look speed moves everything; this one is on top of it and only as far as the gun is up (`P.aimK` in
`player.js`), a scope included, so the hip never feels it. At 1 aiming turns exactly as it did before there was such a setting:
less than at the hip by the narrower view (`adsK`), and through a scope by its power. A thumb and a stick go through the same
line, so they follow it too. Warzone shares it. Old saves have no `aimSens` and get 1; `core.js` puts a wrong value right.

**Where an attack comes from (25 December 2026; test: `tests/attacks.js`).** While you hold The Bridge and The Crossroads a red "Enemy
attack" marker stands on the side the men come in on, in the view, on the compass and on the round map: only while that attack is on,
and with no distance, because it is where to look and not where to go. A mission adds one to its `marks` with `M.foeSide(x, z, on)`
(`js/mission.js`; `on(st)` says when), and its place belongs with the `gates` of its `EN.wave`: move both together (the test fails when
a man comes in more than 62 degrees off). Until then only the radio said it, once. Night Drop's short hold has none: its men come from
whichever of the map's own gates are out of sight, so there is no one side to show. Warzone's letters and rings are not these.
On the paper map (M) it is a red arrow from that side towards you, also only while the attack is on (`drawMap`, `js/hud.js`). For its
first hours the map took these markers for Warzone's strongpoints, stopped with an error and shut itself, so M did nothing in those two
missions. `tests/map.js` now opens and closes the map in all eight. It also fails if two names on the map are written over each other
(English and Spanish; Spanish names are longer): put a new `mapNotes` name clear of the red targets, and leave room on both sides.

**Shooting with your thumbs (24 December 2026; test: `phone.js thumbs`).** On a touch screen, and never in Warzone: Aim is a button you press once, so it is easily
left on: since 25 December 2026 the left thumb pushed far forward for a quarter of a second puts it away and you run (`off` in
`I.poll`, `js/input.js`); an Aim pressed while you already run stays on. Fire on a gun without a round
left for it brings up the other gun (the paragraph above; it began here). **Aim help** (`aimHelp`, `js/player.js`,
numbers in `MO.TUNE.help`; Settings > Aim help, on to begin with, shown only on touch screens; saved as `help`): the look
is half as fast while the middle of the view is on a man, not for a quick swipe; the view goes half the way with him as he
or you move, only while a thumb is busy; and pressing Aim within about 6 degrees of him brings the sights to his edge. It
never fires, needs a clear line to him (the same rays the soldiers see by: no help through walls or hedges) and stops at
45 m. With a mouse there is no aim help.

**The M1's own sights (24 December 2026, the owner's wish; test: `tests/sights.js`).** Aimed, the M1 comes up to the
eye (`line` in `GUNS`, `js/weapon.js`): the tip of its front post stands where the round goes, seen through the ring
of the rear sight, which was made thin and wide for it (`ring`, `hole` in `buildRifle`), and the screen's own mark
is only a small dot. It covers about two and a half times as much of the view as before. The Thompson still stands
below the point with the mark over it, and the M1903 has its scope: leave those as they are.

**Close quarters and the last screen (December 2026):** an enemy in the campaign is solid: he stops at arm's length
(1.15 m) and you cannot walk through him (0.75 m); your own squad still lets you by, so nobody can shut you in a
doorway. Men down, rounds and hits add up over retries (`M.tally()` in `js/mission.js`; the kept checkpoint carries
them as `tl`, and one without it still loads), so dying no longer wipes out bad accuracy. A film skipped in the
middle of a shot runs that shot's `off`, so whatever it changed is put back.

**Locker (December 2026, captains only for now; `js/looks.js` the looks, `js/locker.js` the screen):** 33 looks for
what your own hands hold: 13 weapon camos, 9 charms, 6 sleeves and 5 tracers. All 33 are in the drops once the shop
opens (`../shop/catalog/ironveil.js`, the same names, numbers and rarity; the 8 numbered from 20 were earned by
playing until 24 December 2026). Only the site's captains get the Locker button on the title menu: `IV_LOCKER` at
the top of `index.html` is off, and the end of the page asks `captains.js`'s
`may(false, 'locker', 'ironveil-locker')` (`?locker=1` works on localhost or in an automated browser only) and only
then loads the two files; everyone else gets no button, file or storage key.

**To open its shop (one step, the owners' call):** set the first value of `window.IV_LOCKER` in `index.html` to
`true` and add `live: true` to `../shop/catalog/ironveil.js` in the same change, then run
`node e63334287a3deaa3/shop/tools/server-data.js` (`tests/locker.js` fails if the two disagree). Saved as
`ironveil:locker` = `{v: 1, wear: {slot: item id}}`; anything unknown is the plain look.

**How they are drawn:** a camo is a tiling pattern painted in canvas the first time it is seen and laid under the
gun materials' own wear and dirt (`MO.gunModel.skinMat`), so edges still rub bare; the **sights are never painted**
(a gold post would be easier to see than a black one); sleeves recolour the arms' wool and leather; a charm hangs on
a spring below the left of the receiver and is hidden while you aim; a tracer look recolours the one round in three
of yours that already showed. `L.dress()` swaps materials on the meshes under the camera and keeps each one's own,
so taking a look off gives back exactly the plain gun.

**Nothing is earned by playing any more** (owner decision, December 2026: looks come only from drops). Whoever had
earned one keeps it: the first time the Locker loads, `HAD()` in `looks.js` reads the old records once and writes
what they had earned as `kept: [item ids]` in `ironveil:locker`; a look in `kept` is worn and shown as theirs, shop
open or not. The screen shows the real gun and hands through the gun's camera with the world left out, under its own
lights (`stage` in `locker.js` puts everything back when it closes). While the shop is shut everything is free to
wear and sold looks say "Not on sale yet"; once open, a look you do not own can only be tried on there, and buying
takes two steps (name, price, your emeralds, then Buy or Cancel). Outside the screen there is one quiet line on a
won mission's results: until the Locker has been opened that visit, where the looks are. To check:
`node e63334287a3deaa3/ironveil/tests/locker.js` (`lists`, `gate`, `campaign`, `shop`).

**Locker (November 2026, captains only for now):** skins are built but players can't see them yet. Nothing about the
Locker is on the page or read from storage unless `lockerOn()` says this player may see it: the account signed in is
one of the site's captains (`../captains.js`, see below), or, for testing, the page is opened with `?locker=1` on
localhost or in an automated browser (remembered for that browser tab only: `sessionStorage` `driftfall:locker`;
`?locker=0` forgets it; on the live site the address does nothing). A captain's answer arrives a moment after the
page loads and goes away if they sign out (`lockerSync` shows or hides the button and puts the saved outfit on or
takes it off; an outfit saved by anyone who may not see the Locker is left alone and the Noob is worn). Everyone
else wears the Noob and has only the Face button (see Noob and drawn faces, below). To make it public, change one
line: `LOCKER_PUBLIC` to `true`. With it on, the menu gets an Outfits button beside the name box (the box is moved
into a row with it, so nothing below moves when it appears), which opens the Locker: a grid of the skins (each
card's picture is drawn once, from the skin's own geometry, by `pics`) and your character turning in front of the
island (drag to turn it; it uses the game's one renderer, with the camera moved to a character standing at `SPOT`
and the picture shifted into the free part of the screen by a view offset; on an upright phone the character is on
top and the cards scroll underneath). The choice is saved as `driftfall:skin` (the skin's id) and worn in Practice
and online; while the Locker is on, the practice bots wear skins too, so each can be seen in a match. `OUTFITS`
holds Standard and 24 skins. First twelve built to the contributor's November 2026 sketches in the sketches' own
colours (they don't use the player's colour): Pilgrim, Turkey Person, Noob, Feathercap, Pilot, Golden, Fishface,
Army Soldier, Airline Pilot, Soccer Player (Red/Blue), Soccer Player (All Red), Clown. Then twelve that take the
player's colour for the main garment or the trim: Hooded Jacket, Racing Suit, Overalls, Toy Knight, Space Suit,
Raincoat, Chef, Diver, Robot, Varsity Jacket, Builder, Wizard. Bare skin (face, hands, the footballers' arms and
knees) is the player's own tone, except Noob (yellow), Golden (gold) and Fishface (orange), whose colour is the
costume. A skin is a different set of boxes on the same body (`fitBase` gives every one the same torso, head, arms
and hands, which `bodyRig` then shapes and gives bones: see Body and animation), built by `bodyGeo(hex, skin, fit)`
into the same one merged mesh with vertex colours, so there are no textures and no extra draw calls for a body:
stripes, the Golden sheen and camouflage are painted square by square on rounded boxes (`bagPaint`, `bagCamo`), and
shirt numbers, buttons, feathers and the tail fan are small boxes (`bagTurn` for tilted ones). Legs: the standard
legs are untouched (`legIM`); skins that set `legs` are drawn by one more instanced mesh for all of them together
(`fitLegIM`: one extra draw call for the whole view while anyone in view wears one, none otherwise), whose leg has
the standard leg's shape cut into ten bands (`fitLegGeo`) and takes four colours, a shoe colour and a pattern per
leg (`legSpec`: kit with shorts, bare knee, sock top and a hoop; two-part for boots or the turkey's orange shins;
spots; camouflage), read in the shader of its own copy of the material (`FLMAT`). Triangles per character, legs
included: standard 3,988 (4,192 with the pilgrim hat); skins 2,740 to 3,976 (3,328 to 4,156 with the hat), so never
more than the standard (counted again after the elbows and knees: see Body and animation). Fairness: the collision
box and the hit areas never look at the model, so they are identical for every skin, and every skin has the same
body, height to the top of the head and pose. What differs is only the look, and where the sketches and strict
sameness pull apart the sketches won: the twelve sketch skins carry no backpack, so from the side the outline of the
bare-backed ones is 85 to 98% of the standard's (bare-headed ones are 6 cm shorter than the standard cap); Turkey
Person's tail fan reaches about 18 cm past each shoulder (it is not a hit area); Pilgrim, Pilot, Airline Pilot and
the two football kits are darker than the darkest standard colour (average brightness 0.26 to 0.34 against 0.35);
Army Soldier is green camouflage, shifted a little bluer than the sketch so it is not the grass's own green, but it
is still the hardest to spot on grass. The second twelve are held to the standard: as wide and deep (each has
something on its back as deep as the backpack; since November 2026 everything on every back, the standard's and the
Noob's packs included, is pulled in by the same amount, see Body and animation), 0 to 15% larger in outline and
never smaller, at least 0.98 of its brightness, no ground-coloured parts. During an event the event's hat
(`eventHat`, Turkey Week's pilgrim hat) takes the place of every skin's own headwear, helmets, caps and the clown's
wig included, so everyone keeps the same outline; costume heads stay (Turkey Person's hood and beak, Fishface's
head), with the hat on top. A later event's headwear (the game has no winter look yet) goes in `eventHat` and then
works for every skin. Online, a skin travels as one small number in the player's own node, `sk` (its place in
`OUTFITS`; left out for the Noob). A page from before the Locker ignores it and draws the standard body; a page that
gets no `sk`, or one it doesn't know, draws the Noob (`fitOf`); the map version was not raised, so old and new pages
still share matches. A new page draws another player's skin whether or not its own Locker is on. To add a skin: add
an entry to `OUTFITS` with `id`, `name`, `body(B, c)`, optionally `hat(B, c)`, `legs` and `skin`; add only at the
END and never reorder or remove one, because its place is the number that is sent (`NOOB` is found by its id, but
pages already out there read the numbers). Keep it on `fitBase`, at or under about 4,000 triangles with its legs in
the plain shapes phones use (there `R` is 192, `L` 48, `X` 12; since December 2026 a computer draws the same outfit
from finer ones, up to about 11,000), and away from the ground's colours.

**Locker extras (November 2026, captains only for now):** the Locker has more tabs beside Outfits: Backpacks,
Emotes, Victory, Gliders, Trails, Gun skins and Builds, and sixteen more outfits (Jet Pilot, Lumberjack, Park
Ranger, Scuba Diver, Head Chef, Hazmat Suit, Castle Knight, Astronaut, Farmer, Mail Carrier, Lifeguard, Ninja,
Scarecrow, Skeleton, Banana Suit, Cardboard Box Robot: `OUTFITS` 25 to 40, held to the second twelve's rules:
something on the back as deep as the backpack, average brightness at least the standard's, no grass greens; bodies
1,884 to 2,820 triangles plus the outfit legs). They show only while `lockerOn()` is true, like the Locker.
Everything but the outfits is in `locker-extra.js` beside the page, which is fetched only when the Locker is on for
this player or another player arrives wearing an extra; until then `LX` is null and every hook in `index.html` that
asks it (search for `LX`) does what it always did, so for everyone else the page, its storage, its node and a frozen
practice frame (pixels, draw calls, triangles) are the same as before. What a captain wears is saved as
`driftfall:lx` and sent as one string in the player's own node, `lx`: a letter per slot and the item's number (`g`
glider 1-24, `t` trail 1-6, `w` gun skin 1-19, `b` build skin 1-6, `p` backpack 1-8, `v` victory pose 1-4, `o`
pickaxe, and `e` emote 1-6 only while one plays; each letter once, numbers 1 to 99, at most 24 characters). `lxOf`
lets exactly that through and turns anything else into nothing; a page from before ignores `lx`; numbers a page does
not know draw the standard look. The numbers are the `no` of Battle Royale's items in `../cosmetics.js` (game
`drop-zone`); never reorder `locker-extra.js`'s lists, add at the end. Gliders (24): each is one merged mesh with
vertex colours like the standard one (the same one draw call), and each has its own hold (`HOLDS`: a pose from
`pose()`, where each hand goes, put there by `armIK` at every steering angle, the body's pitch, the legs, how it
opens, any sway or slow spin): the umbrella in one raised hand with the other arm out, popping open; balloons and
the maple seed held overhead; the lawn chair and the broomstick sat on; the carpet, picnic blanket, surfboard, pizza
slice, UFO and cloud stood on, arms out; the pigeon and pterodactyl carry you by the shoulders; cardboard, dragon
and bat wings and the flying squirrel suit spread along your arms, lying flat. Moving parts (spinning, flapping,
bobbing, rippling) are done in the gliders' own copy of the material (`GLX`, `gan` per vertex). The standard glider
and its hold are untouched. Trails (6) are one pool of sprites for everyone (one draw call while there are any),
only while skydiving or gliding, fading out within a few metres of any camera. Gun skins (19) repaint a weapon's
body in its shader from where each point is on the model; the orange toy tip (where the muzzle flash starts),
lenses, red dot and gold beads, the shape, the rarity band and the reticle are untouched; skinned weapons are drawn
by one more instanced mesh per kind of weapon while any is in view. Build skins (6) are one 1024 x 512 picture read
by the plywood's own shader when a piece's `bsk` is not 0 (no extra draw calls); a piece takes its builder's build
skin when it is made (`bsOf`, from the builder's node), so nothing new is sent with a build; health, size and the
damage darkening are unchanged, and every skin is as opaque as plywood (the glass is frosted). Backpacks (8) are
built into the body's own merged mesh in place of the outfit's own pack (`pack`, `back`, `PACK_NOW` in `bodyGeo`),
each keeping the player's colour somewhere. Emotes (6) play on the ground while you stand still: J on a keyboard
(wave four moved it off T, which party chat takes first inside a party frame; while the Locker is on when the page
loads it is the Emote row in Controls, `emote` in `KB`, so it can be rebound; otherwise J while nothing else is on
J: `isEmoteKey` in `LXAPI`) or the Emote button that appears under the pause button on a touch screen; moving,
jumping or shooting stops one. A victory pose plays on the winner while the match's end is shown. Both are poses on
the page's own pose system (`LX.emote`, called just before `posePut`). With the Locker on, the practice bots wear
extras too (`botLx`). Fairness: the hit areas, collision box, speeds and the glide never look at any of this.

**Wave two (19 November 2026, still captains only):** 43 more outfits, `OUTFITS` 41 to 83: sports in the player's
own colour (Goalkeeper, Basketball Player, Linebacker, Baseball Batter, Hockey Player, Tennis Pro, Boxer, Cyclist,
Swim Team, Golfer, Skateboarder, Surfer, Skier, Pit Crew, Referee, Coach, Team Mascot, Fencer, Karate, Cheer
Captain, Jockey), pirates with eye patches (Pirate Captain with a parrot, Pirate Deckhand, Pirate First Mate with a
hook, Ghost Pirate), costume-party suits (Pinstripe Suit, The Boss, Tracksuit and Chain, Bodyguard, White Tuxedo,
Business Suit, Secret Agent, Detective), robots (Android, Mech Pilot, Junkyard Bot, Vacuum Bot) and Firefighter,
Rock Star, DJ, Superhero, Masked Wrestler and Samurai Armour; and in `locker-extra.js` backpacks 9 to 14 (Sports
Bag, Briefcase, Robot Power Pack, Bag of Balls, Spyglass and Map, Lucky Mascot), gliders 25 to 30 with their own
holds (Pirate Sail and Soccer Goal held by their struts, Giant Football on cords, Hockey Stick ridden like the
broom, Robot Rotor, Briefcase Parachute), gun skins 20 to 24 (Team Stripes, Pinstripe, Treasure Map, Circuit Board,
Basketball) and emotes 7 to 10 (Goal Celebration, Tip the Hat, Pirate Arr, Power Down). The outfits are built on
`fitBase` with the helpers beside `bands` (`num` for shirt numbers, `patch`, `tie`, `lapels`, `shades`, `fedora`,
`tricorne`, `gloves`, `hairUp`) and held to the sixteen's rules, checked with numbers for every outfit against the
standard in every player colour: never more triangles than the standard (2,328 to 2,744 for the body), front and
side outline 99.5 to 116% of the standard's, as tall as the standard cap, at least 0.97 of its brightness (so the
suits are light cloth: grey, sky blue, white), and no more grass-coloured surface than the standard; bare arms and
legs are the player's own skin tone. Shirt numbers are plain numbers with no names. A page from before draws the
Noob for outfits 41 and up and the standard look for the new extras.

**Wave four (19 November 2026, still captains only):** the 21 sports kits and the 8 suits were redrawn under the
same numbers so they no longer look alike at a distance: each kit got a bold second colour beside the player's (neon
yellow and pink keeper, gold-trimmed basketball vest with a big 12 and a tall puff of hair, gold face guard and
pants, red-pinstripe batter, polka-dot cyclist, pink-trimmed tennis whites with a visor and ponytail, loud golfer,
red bobble-hat skier and more), a big number on the back where it fits and new headgear; the suits each have their
own colour (cream pinstripe with a red tie, a long gold coat with white fur for The Boss, an electric-blue
tracksuit, an all-white bodyguard with mirror shades and a coiled earpiece cord, white tails with a red bow tie and
a tall white top hat, a sky-blue business suit, a white agent with an orange harness, a rust-orange trench coat). 28
more outfits, `OUTFITS` 84 to 111 (Race Car Driver, Beach Volleyball, Rugby Player, Baseball Catcher, Sprinter,
Bowler, Snowboarder, Hockey Goalie, Golden Robot, Arcade Bot, Wind-Up Robot, Pirate Queen, Pirate Lookout, Pirate
Cook, The Don, Getaway Driver, Card Dealer, Winter Tracksuit, Retro Rocketeer, Star Hero, Golden Knight, Jester,
Disco Star, Shark, Unicorn and Dino Onesies, Burger and Hot Dog Mascots). A new slot, pickaxes (`o`, `PICKS` in
`locker-extra.js`, 12: Hockey Stick, Golf Club, Baseball Bat, Foam Cutlass, Robot Claw, Giant Foam Finger, Trophy,
Guitar, Anchor, Giant Wrench, Closed Umbrella, Giant Lollipop): drawn in place of the crowbar in its own frame by
one more instanced mesh per kind in use (`pickIM`, through `LX.gunIM` with the entity's `lxO`); the swing, reach,
timing, damage and scrap are the crowbar's. Gliders 31 to 42 (Rainbow, Polka Dot, Paper Parasol and Bubble Umbrellas
held like the first, Team Flag, Hot-Air Balloon, Robot Wings, Star Kite, Dragon Kite, Hoverboard, Toy Rocket, Paper
Boat), trails 7 to 14 (Confetti, Hearts, Music Notes, Fire Sparks, Snowflakes, Gold Glitter, Team Colours, Comet
Tail; two more sprites in the trail picture), gun skins 25 to 37 (Tiger Stripes, Polka Dots, Race Check, Watermelon,
Denim, Comic Pop, Sunset, Gold Chevrons, and moving ones on `uT`: Ocean Waves, Rainbow Flow, Heartbeat, Electric,
Molten Gold), backpacks 15 to 22 (Giant Soccer Ball, Pirate Barrel, Boombox, Robot Buddy, Ice Cream Cone, Trophy
Cup, Rocket Pack, Penguin Plush) and emotes 11 to 22 (Slam Dunk, Touchdown Spike, Home Run, Chicken Dance, Arm Wave,
Salute, Star Jump, Pirate Jig, Big Shrug, Mic Drop, Thinking, Air Guitar). Every changed and new outfit was measured
against the standard look in every player colour (triangles, outline from the front and side, brightness, ground
colours) with no event on; with Turkey Week's hat several sit a little over the standard's triangles or just under
its outline, as wave two's did. In `cosmetics.js` Battle Royale has a new slot `pick` and its 246 items.

**Noob and drawn faces (November 2026):** everyone starts as the Noob (`NOOB`, its place in `OUTFITS`): players, the
practice bots and anyone whose node has no `sk`. Players without the Locker can't see or pick anything else, and the
outfit's name is never shown to them. So that players can still be told apart in a fight, the Noob carries the
player's own colour where it shows from every side: a backpack as deep as the standard one, its straps (front, back
and over the shoulders) and the belt (the colour is the same one as the dot beside the player's name in the lobby).
Name tags and the minimap are unchanged (tags show names only; the minimap shows only you or the player you watch),
so nothing there disagrees with the look. The menu has a Face button beside the name box for everyone (a captain's
Outfits button goes after it), which opens the Face screen (`Face`): a grid 12 squares wide and 10 high to draw on
in black only, with a pencil, an eraser, undo, clear and six starter faces to stamp (`FACE_STARTS`), and your
character's head beside it on the island (the Locker's stage, `STAGE`; drag to turn it). Mouse (the right button
rubs out), finger (drag draws a line, the page does not scroll) or keyboard (arrows, Space or Enter fills or empties
a square, P pencil, E eraser, Z undo, Escape is Done). The grid's left is the face's left as you look at it. The
drawing takes the place of the outfit's own eyes and mouth (an empty grid is the outfit's own face); for a captain
it goes on every outfit, on the face or on the front of the headwear (each outfit's `face` or `hatFace` spot says
where; Racing Suit's dark visor opens to the face, Toy Knight's eye slit and Robot's eyes go, Diver wears a
full-face mask with the drawing on its glass, Wizard's beard is trimmed so a mouth shows). Turkey Person's beak and
wattle stand in front of the middle of the lower part of the grid (20 of the 120 squares can't be seen from straight
in front). In the world the black squares are flat quads a centimetre in front of the face, added to the body's own
merged mesh (`bagFace`): vertex colours, no texture and no extra draw call. Squares side by side are one strip, cut
every four squares so it follows the curve of the head: at most 120 triangles more per character (a checkerboard),
60 for a fully black grid, usually 10 to 40. The Noob is much cheaper than the standard look (2,872 triangles with
legs against 3,988), so a frozen practice frame with 12 characters has about 13,000 fewer triangles than the
standard look would and the same draw calls. A body is rebuilt only when its colour, outfit or face changes, and
another player's new face is taken at most once every 3 seconds. Saved as `driftfall:face` and sent in the player's
own node as `fc`, only when there is a drawing: 20 characters from `A-Z a-z 0-9 - _`, six squares to a character,
row by row from the top left. `faceOf` lets through exactly that and nothing else (anything else, and the empty
drawing, is the outfit's own face). A page from before this ignores `fc`, and since a Noob sends no `sk` it draws
new players in its standard look in their own colour; a new page draws an old page's player as a Noob in their
colour with the default eyes. The bots are Noobs wearing the starter faces, picked by their number (with the Locker
on they wear the outfits instead); a player's drawing is never put on a bot. Each viewer has a switch, "Show other
players' drawn faces" (on the menu and the pause screen; saved as `driftfall:faces`, `0` when off): off, every other
player has their outfit's own face on that screen. Nobody checks the drawings: the grid is coarse and black only,
but someone can still draw something rude, and a viewer can only hide everyone's drawings, not one player's.

**Body and animation (November 2026; elbows, knees and the new moves later that month):** the body has a shape,
elbows and knees, still one draw call a body. **Shape:** `bodyRig` takes whatever an outfit drew on `fitBase` and
narrows the waist and widens the chest toward the shoulders (`BODY_W`, a width factor at each height: 0.76 at the
waist, 0.99 at the belt, 1.06 at the chest), and presses the top of the chest down, most near the neck (`SQ_Y`,
`sqK`), so the shoulders slope to the neck. The neck, head and hair (drawn while `BW` is 1), the headwear and
anything in front of the face are left alone, so drawn faces, hats, Turkey Week's hat and the height don't change,
and every outfit's coats, straps, vests and belts follow the same body without any change to the outfits themselves.
Anything an outfit puts on its back (packs, tanks, shields, the cape, the tail fan) is pulled in toward the body by
about a quarter (`BACK_Z`, `BACK_K`: a standard-depth pack now ends 6 cm nearer the back), so outfits sit close to
the body.

**Builds and the head (November 2026, later):** the body is less of a block. The head and everything on it (hair,
drawn face, headwear, and an outfit's own parts above 1.68 or in front of the face) are made smaller (`HEAD_S` 0.68,
a little narrower at the jaw) and raised so the top stays at the top of the head's hit area, and the neck is slimmed
and lengthened to meet it; the arms taper along their length (`ARM_TAPER`: full at the shoulder, narrower at the
elbow and slim at the wrist, the hands unchanged, so every grip still holds); the torso's corners are drawn in
toward an oval and the shoulders are kept within 0.452 of the middle (`SH_MAX`, inside the body's hit area); the
boot is an ankle, a lower toe and a flat sole (108 triangles instead of the old 192-triangle shoe, so every leg is
84 triangles lighter). Every body has a build (`buildOf`): a body type in `BODY_BUILDS` (lean, average or broad:
chest and hip width, waist, depth, arm and leg thickness) and a frame in `FRAMES` (even, or V: wider shoulders,
narrower hips). The outfit decides it (`FIT_BUILD`, by outfit id; outfits not listed are average and even), and the
Noob and the standard look take one from a hash of the player's colour, so nothing new is saved or sent. The legs'
thickness follows the build by scaling each leg `Object3D` across (`legBuild`), which the instanced legs pick up
through `syncLimbs`. Height, pose, bones, collision and hit areas are the same for every build, and no body has more
triangles than before. The Noob's head is its own (`headOf`, `ROUND_HEAD`): rounder than `ROUND_BOX` and cut into
fewer squares (132 triangles instead of 192), a little taller than wide, with ears and a small nose; its drawn faces
follow that shape (`face` in its OUTFITS entry). `fitBase` draws the arms with `armsOf`: each sleeve is a rounded
box cut into eight along its length (`ROUND_ARM`) so the elbow bends smoothly, and each hand is a mitten with a
thumb on the inside; since the audit `bodyRig` stretches every arm 1.3 times along its own line (`ARM_K`; `ARM_H0`
is where the hands are drawn, `ARM_H` where they end up, and the bones, the elbow, the crowbar's default grip
`HAND0` and held heals follow `ARM_H`), so whatever an outfit draws on an arm lengthens with it and the hand and
cuff move out unchanged in shape; the neck is a little longer. Hair is `hairOf`: a shell over the back of the head
and the sides down to the ears, and for the two footballers (`hair: 'top'` in `fitBase`'s options) the crown and a
short fringe as well (not under Turkey Week's hat); every piece hugs the head instead of standing off it as a slab.
Legs are shaped (`LEG_TX`, `LEG_TZ`: a full thigh, a narrower knee, a calf and a slim ankle) and the standard leg is
now the same ten-band shape as the outfit leg (`LEG_GEO` is made from `fitLegGeo`'s shape with its colours baked
in).

**Bones:** the body is a `THREE.SkinnedMesh` with six bones (hips, chest, left and right upper arm about the
shoulder `ARM_P`, left and right forearm about the elbow `ARM_E`, halfway to the middle of the hand `ARM_H`) and its
own copy of the material, `BMAT` (the same shader with skinning on, shadows and Pretty grain included). `bodyRig`
gives each corner its bones: arm parts (marked `BW` 2 by `armsOf`, or centred on an arm's line at shoulder height,
`ARM_SEG`, like cuffs and bands) follow the upper arm or the forearm by how far along the arm they are, easing from
one to the other round the elbow; the rest blends from the hips to the chest between 0.96 and 1.12, so the chest
turns over the hips without a seam. The elbow is a hinge (`ARM_AX`).

**Knees:** the legs are still one instanced mesh each (`legIM`, and `fitLegIM` for outfit legs), with one more
number per leg, `legK`, the knee's bend; the vertex shader (`kneeVS`, in the legs' materials `LMAT` and `FLMAT` and
in the shadow pass's `LDEPTH`) turns the part below the knee (`KNEE_Y`) back about the knee, easing in over a few
centimetres. `syncLimbs` copies each leg's `k` into it.

**Poses** (`POSES`, built by `pose()`, set by `posePut`) are twenty numbers: the chest's lean, turn and roll, each
upper arm's turn about its shoulder (`ARM_P`), a slide outward, each elbow's bend, the crowbar's pitch and turn and
where the right hand holds it, and how much each hand reaches for a handle. 0 is the pose the body is drawn in (both
arms forward on a weapon), which every weapon still uses, so held weapons, aiming, reloads, the pump and the bolt
are exactly where they were and the hands stay on every grip; `heldFollow` carries a weapon along with the hips,
chest, upper arm and forearm.

**Reaching** (`armIK`): a two-bone solve turns an upper arm and forearm so the middle of the hand is at a point,
with the elbow toward a hint (`GLIDE_POLE`, `CB_POLE`, `BAR_POLE`), and blends it in; it puts both hands on the
glider's handles at every steering angle, the right hand where the crowbar pose holds it, and the left hand on the
crowbar's handle during a swing. `animModel` blends toward the pose for what someone is doing over about a fifth of
a second.

**Glider** (`GLIDER_GEO`, its origin between the handles at `GLIDE_Y`, now 1.76 so bent arms reach it; the wing
stayed where it was, `GLU`): the left hand grips the left handle and the right hand the right one, arms up and bent
at the elbow, elbows out. Since later in November 2026 it is a skinned mesh (`BMAT`, still one draw call) with a
bone for each side panel, hinged at `GL_HX`, `GL_HY` (`gliderSkin` weights any glider shape by where its corners
are, so a new glider drawn the same way bends the same way; a glider geometry without skin weights gets them the
first time it is used): it opens on a spring that overshoots and settles (`u.gO`, `u.gV`; it snaps open past its
size, the side panels unfolding from hanging down beside the struts, with a rising whoosh and a snap as it fills,
`gliderOut`), the panels flex in the air and load up in a turn (the outside lifts, the inside drops), it banks with
the body (0.55 of its roll on top), and it folds away fast and without a bounce as you land while the arms come down
(the hands follow the handles all the way); the body hangs 0.3 rad forward under it with the legs trailing, bent a
little, kicking slowly, and swinging like a pendulum out of a turn behind the bank (`u.ls`), and leans into turns,
worked out from how fast the heading turns and how fast it slides sideways.

**Leaving the Drifter and the skydive:** a jump pose (upright, arms up, one knee up) blends over about half a second
into the skydive: belly to the ground (1.38 rad), upper arms out to the sides with the forearms bent up toward the
head, legs apart and bent at the knees, a small shake in the arms, elbows and legs from the air (not with reduced
motion), and a bank of up to 0.35 rad when steering; looking well down (the pitch everyone already sends) tips it
head-first into a dive with the arms swept back along the body and the legs straight and together (`POSES.dive`,
`u.dv`; only the look changes, the fall is the same speed), and widens your view a little; the glider opening blends
out of it.

**Flutter:** in the air the back of the clothes, the hair and whatever is worn on the back ripple (`flutVS` in
`BMAT`'s vertex shader: which parts is decided from where a corner sits on the body as drawn, behind the line of the
shoulders and more on the back of the head, so every outfit flutters unchanged; how hard is the distance of a
seventh, unweighted bone from the hips, so nothing extra is sent to the GPU per body; hardest in a dive, gently
under the glider, none on the ground or with reduced motion).

**Wind** (`windFx`, `windIM`): while the one the camera follows is falling, thin streaks rush past them the way the
air goes: one instanced mesh with a fixed budget (24 streaks; 12 on Fast; 8 on a touch screen; none with reduced
motion), each fading in and out, drawn added to the picture; one draw call while falling, none otherwise. A soft
rushing sound (`windHum`, a looped noise like the storm's) is loudest while you fall and quieter while you glide; in
a dive it is louder and higher and the streaks run longer and brighter.

**Crowbar** (`SWING`, remade later in November 2026 for weight; keyed in seconds from the press, with an easing per
stretch, and joined by a Catmull-Rom curve, `crom`, so the bar's head travels in arcs rather than straight lines
between keys): carried with the right hand up by the chest and the bar standing up and back over the right shoulder,
turned out so its head shows beside the head from behind, the left arm hanging. A swing: anticipation, both hands
bringing the bar up over the right shoulder and cocking it back behind the head (0.08 s, chest turned right and
leaning back), a hang cocked a little further (0.10 s), the strike speeding up through straight overhead (0.12 s) to
contact in front at chest height (0.14 s, `SWING_HIT`, unchanged), follow-through down and across to the left with
the chest bent over (0.27 s), a small rebound (0.33 s), up outside the right arm (0.39 s) and back to the carry by
0.45 s. The hips turn with the chest, and the body dips and the knees give at contact. Each swing starts from
whatever pose was showing (`u.sf`), so swings that cut into each other don't jump, and one that ends or is cut short
blends back over `SWING_REL` (0.16 s) from where it stopped; with the button held (or, for others, swings less than
0.75 s apart) the recovery goes to a half-cocked pose instead (`SWING_CHAIN`), so held swings run into each other.
On a hit the swing holds at contact for `HIT_STOP` (65 ms; `e.swHit`), the bar's head leaves a pale streak for a
tenth of a second (short arcs about the shoulder in the tracers' mesh, close to the camera only), your own camera is
nudged in and down with a slight roll and settles over a fifth of a second (`shakeAt`, in place of the old random
shake), and what was hit decides the effect (`cbImpact`, `CB_FX`, `hitMat`): every map piece now knows what it is
made of (`mt`, set while the island is built from `MATK`: trees and fences wood, rocks stone, cars and railings
metal, crates, hay bales; buildings by their style, `HOUSE_MT`: barn, farmhouse, cabin and shed wood, hut and mine
metal, the rest stone), builds are wood and the ground dirt; wood throws splinters and sounds a dry tok, stone grey
chips with dust and a hard chink, metal fast hot sparks and a ringing clang (inharmonic partials), a crate a hollow
bonk, hay and dirt a soft thud, a body a thump (`sfxCb`, each a few percent different every time). Every swing has a
whoosh timed to the strike (`sfxSwoosh`, which replaced the old whack). Nothing about the hit changed: the damage
still lands at the press, the spark, the sound and the nudge at contact as before. Other players' crowbar events
carry no hit point, so where their bar lands is worked out here from where they stand and look (one ray, within 40
m), only for the effect; their swings hold on a hit too. With reduced motion there is no swing, streak, nudge or
hit-stop (the arms still take each pose).

**Running and walking:** a stride on the ground is as long as the ground it covers (`LEG_L`, hip to sole; the swing
grows with the square root of the speed), and each leg's half-cycle on the ground moves its foot back at a steady
pace (the angle whose sine runs evenly, measured from straight down so the forward lean doesn't tip it), so a
planted foot stays put: measured on the sole with the knee bend, it drifts 0.12, 0.23 and 0.38 m/s on average at 2,
4 and 6 m/s, 0.32 m/s strafing at 5 m/s and 0.26 m/s backing up at 4 m/s (before, the leg swung as a sine, so the
planted foot slid to and fro by up to about the body's own speed, though it averaged out over a step); the legs
swing the way the body moves (forward, backward or sideways, so strafing and backing up step the right way), the
knee of the leg moving with the body bends to lift its foot (more the faster), the body drops by as much as the
straight standing leg would lift it so both feet stay on the ground (which is also the bob), and leans forward a
little more the faster it runs; the hips turn with the legs and the chest turns back against them; with the crowbar
out the left arm swings from the shoulder against the legs with the elbow bent and the bar arm moves a little;
holding anything else the arms stay on it and only the body moves (its lean is kept small so the weapon barely
dips). Touching down from the glider or the skydive is a crouch of 0.36 s with a ring of dust from the feet and a
thump (`touchDown`, heavier straight from the skydive); landing on foot from a jump or a drop bends the knees by how
hard it was (`u.landA`, from the fastest fall since leaving the ground), and your view dips with the knees. On foot
in the air (a jump or a drop) one knee comes up on the way up and both legs reach down on the way down (for others
only a real jump counts, since their height is smoothed; and others now count as on the ground, for drawing only,
when they are within 15 cm of the ground or ramp under them, so someone walking up a ramp or a slope is drawn
walking rather than with trailing legs as before). The body leans forward into a speed-up and back out of a stop
(`u.acc`), and into turns while running; turning on the spot takes small sideways steps instead of sliding the feet
round (`u.tip_`).

**Holding a weapon (`GHOLD`):** weapons are now held by the hands (armIK), not by the straight arms the body is
drawn with: rifle-type weapons (SMGs, shotguns, ARs, snipers) two-handed at the right shoulder (since the audit
later in November 2026: `h` 0.44, 1.42, -0.28, a little outside the shoulder so the back half of the gun shows past
it from behind instead of hiding behind the head), the chest bladed 0.7 rad to the right and the left shoulder slid
in 0.22 so the left hand really reaches the front of the gun, 0.3 in front of the grip (`f`; the SMGs by the
magazine, `ff`), measured from the bones at 0 cm off on all eight long guns at every pitch (before, it stopped 12 to
13 cm short), and goes to the magazine during a reload; pistols in the right hand alone, the left arm hanging and
swinging when running, and (since the audit) the left hand comes up under the grip while you aim one
(`GHOLD.one.PA`; yours only, since aiming isn't sent). The weapon goes with the hips rather than the chest, so the
chest's sway doesn't tip it, and aiming lifts it toward the eye line. The weapon itself is where `gunTip`/`gunPoint`
say, so flashes, tracers and cases follow it; shots still start at `muzzleOf`. Heals (`HHOLD`, since the audit) are
held in both hands in front of the chest, a hand on each side of the box or bottle, elbows bent, and lifted toward
the face with a small rocking while one is being used (no rocking with reduced motion); before, they sat on the
straight arms the body is drawn with. The glider and the skydive hide whatever is in the hand; it comes back as the
glider folds away. Past 70 m a character's arms keep their last pose.

**Effects (November 2026, with the swing):** the hit marker pops in large and settles (gold and bigger for a
headshot), a knockout of yours gets a big red one that holds a moment and its own two-note sound
(`hitmark(head, kill)`, `sfxKO`; Web Animations, so no layout); damage numbers pop in (more for a headshot) and rise
on an arc that slows; a knockout is a bigger burst (a white star in a wider flash of the player's colour, confetti
up and a flat ring of it, pale puffs, and a slow column of gold sparkles), and the one knocked out topples with a
little hop, overshooting a touch, then after a second shrinks away into a puff (reduced motion: they topple and stay
until they go, as before); the big guns (shotguns, snipers, Heavy Pistol, Heavy AR) leave a wisp of smoke at the
muzzle, and every muzzle flash is a little different in size and length, the long ones with a second, smaller burst
further out; out in the storm the edges of the view go a cold violet that slowly breathes (`#stormv`, from the same
`stormK` that turns the sky slate). Fast and phones throw fewer bits; reduced motion drops the pops, sparkles and
smoke.

**Cost:** In a frozen practice frame with 12 Noobs: draw calls unchanged at 34 on a laptop (characters alone 15);
one more on an upright phone (25 to 27, characters alone 12 to 13) and on a sideways phone (34 to 35), which looks
like a character at the edge of the picture no longer being culled now that its bounds grew with the hands and hair
(not checked further); triangles 166,086 to 168,102 on a laptop. Per character, legs included: the Noob 2,704 to
2,872 (the eight-segment sleeves and the thumbs, +168); every outfit +168 for the arms and, for the ones on the
standard legs, +256 because the standard leg is now the ten-band shape (1,024 a pair, as the outfit legs always
were); the hair is up to 144 more. Standard 3,988 (4,192 with the pilgrim hat); outfits 2,740 to 3,976 (3,328 to
4,156 with the hat), still never more than the standard. Wind: one draw call while the camera's character falls (24
thin boxes, 288 triangles), none otherwise. `animModel`, best of seven runs of 300 frames for 12 characters on this
(busy, software-drawing) machine: 1.0 to 1.3 millionths of a second a character before, 2.2 to 3.8 after (idle 2.5,
running with the crowbar 3.3, with a rifle 3.8, swinging 3.4, falling 2.2, gliding 3.5), so about 0.1 ms a frame
with 30 players in view; each body uploads six bone matrices a frame instead of four; building a body takes about 1
ms more. Frame times could not be measured here (software drawing). Hit areas and the collision box are unchanged
and still never look at the model (`hitboxes` reads only the position). Weak: the head is still the big toy head and
the torso one box shaped by `bodyRig`, so the body is more like a person only in its joints, hands, neck, legs and
the way it moves: height, hats, drawn faces and the hit areas all hang on the old proportions; the arms are short
next to the head, so the wind-up can only lift the bar beside the head and cock it behind the shoulder (it is above
the head only on the way over, at about 0.115 s); hands are mittens with a thumb, no fingers, and do not turn to the
handle (no wrist); the elbow is a fixed hinge; held weapons still use the straight-armed pose the body is drawn in
(bending those elbows would move every grip); the clothes don't flutter in the skydive (only the limbs shake, the
body is one rigid mesh); wind streaks are only drawn round the one the camera follows; the spark and whack of a
crowbar hit now come 40 ms later after the press than before (140 ms instead of 100), the damage itself still at the
press; packs and other things on the back were pulled in for every outfit, the Noob included, so the side outline is
a little smaller for everyone; a planted foot still drifts a little (above) and sinks up to about 5 cm at the ends
of a long stride; the very first shadow drawn on Pretty may compile the legs' and the skinned body's shadow shaders
on the spot.

**Cost of the later remake (swing, glider, holds, flutter, effects):** in a fixed frame with 12 characters in view,
draw calls are unchanged standing, holding rifles, swinging, gliding and falling (upright phone 27, 28, 27, 37 and
26 before and after; on a laptop one piece of scenery differed between the two runs in every state alike; the
characters alone 15, 13 and 14 at the three sizes as before); `animModel`, best of seven runs of 300 frames for 12
characters on a busy software-drawing machine, per character: running 2.9 to 3.2 millionths of a second, holding a
rifle 2.2 to 3.9 (two reaches a frame), swinging 3.3 to 5.0, gliding 3.0 to 3.7, falling 2.3 to 2.6, so at most
about 0.15 ms a frame with 30 players in view; an open glider uploads seven bone matrices; the flutter is one bone
read and a few sums per body corner in the vertex shader, and only moves anything in the air.

**Weak (later remake):** the arms were short next to the toy head and body, so the left hand couldn't reach the
front of a long weapon and a rifle hid behind the head (both fixed by the audit, see below, though from right behind
you still see a long gun mostly end-on); pistols stayed one-handed even when aiming (two-handed while you aim since
the audit); the wind-up is only 80 ms (contact stays at 140 ms so nothing about the hit's timing changed), so it
reads best in held swings, where the recovery goes half-way back up; others' crowbar chips, sound and hit-stop come
from a ray worked out here and may show a different spot or material from what they really hit; the flutter is a
ripple on the back half of the body, not cloth, and packs ripple a little too; the dive is only a look (the fall is
the same speed); dust, chips and splashes are small lit boxes from the shared pool; the storm wall itself is
unchanged (only the violet edge of the view is new); none of the new sounds (material hits, the whoosh, the glider
opening, landing, the knockout) has been heard by a person yet.

**The Drifter (November 2026):** the bus everyone rides is a chunky four-engined cargo plane of our own design
(`Plane`, built in code like everything else; it replaced a yellow airship), painted in three blues with a pale
belly: ASCODING in big white stencil letters low on both sides (below the line of the engines, so the nacelles never
cover it from the side) and, split as ASCO and DING, on top of the wings to read from the riding camera and under
them to read from below; a shark mouth on the nose, a lightning bolt, a star, two spray-painted tags (ZOOM and AS11)
with drips, the number 11 and GULLROCK on the fin, panel lines with rivets, airflow streaks and soot over the wings
and nacelles. No real aircraft's markings, roundels, serials or school logos: those belong to their owners. It is
two draw calls (the plane, about 4,700 triangles, one material with vertex colours and one drawn 2048 × 1024 paint
texture, 1024 × 512 on phones and Fast; and one see-through, two-sided mesh of about 290 triangles for a faint blur
disc in front of each prop, the engine haze, the wing-tip trails and the glow of the lights), up from one (the
airship, about 340 triangles); the props spin (thin blades plus the blur disc, its bands still with reduced motion)
and the lights blink in the shaders (`plGlow`: red and green on the wing tips, white strobes on the tail, red
beacons top and bottom, steady with reduced motion), so a frame only moves it. It flies the same line at the same
speed and height as before (`busPos`, `BUS_Y`, `BUS_V` unchanged), placed so the lip of its open rear ramp
(`PLANE_LIP`) is on that line, so people drop off the end of the ramp; it banks and bobs gently from the match
clock, flies in from before the start and on out past the end, and nothing about it is sent, so every page draws it
in the same place. The jump light over the ramp is red until you can jump and green while you can ("Red light ·
green over the island in 5", "Green light · Space to jump"); the match opens with WHEELS UP. While riding, the
camera sits behind, above and well to the right of the tail, so the side lettering and the wing tops are in view
(straight behind and further back on a phone held upright) and still turns with the mouse or a drag. The engines'
drone (`planeDrone`: two slightly mistuned low notes, a buzz and rushing air through one filter) is full while you
ride and fades and dulls with the camera's distance from the plane.

**Audit (November 2026, later):** a pass over everything a player sees, from five practice matches played by a
script at laptop and phone sizes (drop to knockout, two watched to the end) and film strips of every hold. Fixed,
worst first: (1) aiming didn't zoom at all, the menu's 60° view stayed on in a match and each shot's view punch
added up and never eased back (66.6° after 30 SMG shots), because a comment in `updateCamera` had swallowed the line
that eases the field of view (now: AR aimed 46°, Bolt Sniper 16°, back to 72° after a burst); (2) your long gun hid
behind your head and the left hand stopped short of its front (longer arms, `ARM_K`, and the new two-handed hold,
see Holding a weapon); (3) Practice bots shivered while they fought, their drawn body turning about 24° a frame
because their aim error is re-rolled every frame: what is drawn now turns toward the aim over about a tenth of a
second (`u.ey`, `u.ep` in `animModel`, 1.8° a frame; their shots are unchanged); (4) a bot whose guns were all empty
stood next to its target for good with the empty one in hand: `botPickWeapon` now puts it away so the bot swings the
crowbar; (5) the build ghost never turned red (another comment had swallowed its colour line); (6) chests were brown
boxes much like the crates: a chest is now a planked chest on a plinth with gold corner caps, a rounded lid with
gold straps and a lock plate, the open one with its lid thrown back over gold light (`chestGeos`), and unopened
chests glow gold underneath (in the loot glows' instanced mesh, `drawItems`; no pulsing with reduced motion); (7)
rocks, trunks and canopies were flat paint: three more surface layers (see Surfaces); (8) heals sat on stiff
straight arms (`HHOLD`); (9) on a phone held sideways the menu's Quick match and Practice, the lobby's Start match
and the end screen's Play again were below the fold (the menu is two columns there, the lobby's title one line, the
end screen's buttons come before the results); (10) the phone's kill feed cut off weapon names (it names the type
there, AR, SMG, Shotgun…, and is wider); (11) the JUMP! banner repeated the glider hint shown just above it; (12)
aiming an AR (the camera goes to your eye and your body is hidden) showed no gun at all: your gun is now drawn in
front of the camera, low and to the right and turned in toward the middle, raised as you aim and shoved back by each
shot, one more instance in that gun's existing instanced mesh (`VIEWM`, in `syncLimbs`; laid out for 46° and shrunk
to match a narrower zoom), and the flash, tracer and spent case come from it (`gunPoint`, the flash scaled to it, no
smoke or case that close), and it is pulled back and tipped down when a wall is right in front of you (one short ray
a frame while aiming); it has no hands, and on Pretty its shadow falls without yours; (13) pistols take a second
hand while you aim; (14) after the merge with the modes, their own player update (`modePlayer`) fired a Fire still
held from picking an edit's tiles the moment the edit closed (usually into the wall just edited): it now waits for
Fire to be let go (`editLatch`), as Classic does. Nothing new is sent and nothing solid, hit areas, damage, timings,
speeds or the map version changed; a page from before the audit plays in the same room. Cost: in a frozen frame with
12 characters, draw calls are one or two fewer (laptop 35 to 34, upright phone 28 to 26, sideways 36 to 34: the
open-chest mesh is skipped while no chest is open) and triangles about 2 to 3% more (laptop 168,388 to 173,632,
phones about 2,800 more: the new chest model, now drawn only where there is a chest, `drawChest`; the characters'
own triangles are unchanged); `animModel` within the noise of this busy machine (4 to 7 millionths of a second a
character); the surface texture is three layers bigger (about 1 MB more graphics memory on a computer, 0.25 MB on a
phone) and takes a little longer to draw at load. Weak: from right behind you still see a long gun mostly end-on
(the back half beside your shoulder); others' pistols stay one-handed (aiming isn't sent); Practice matches are
usually over in about three minutes because the bots finish each other before the storm's late phases (bot accuracy
and the storm's times were left alone); next to a wall the camera can still show half a screen of it; the new sounds
were never heard by a person here and frame times couldn't be measured (software drawing).

**Modes (November 2026): Duos, Trios, Creative, Box Fights and Zone Wars.** Five more ways to play with friends,
made of Battle Royale's own island, land shader, build pieces, editing, weapons, props and bots; Classic is the
battle royale above, unchanged.

**Picking one:** the menu has a Mode picker (Classic, Duos, Trios, Creative, Box Fights, Zone Wars, with the mode's
options under it: Box Fights' team size 1v1 to 4v4, rounds to win 3, 5 or 7, bots fill in or off; Duos and Trios
have only Bots, set in the lobby); in a party launch (party.js's room `p` + 6 characters, `partyRoom`) a mode's Bots
is shown Off and locked with "No bots in party games", the host stores `bo: 0` and `modeRoster`/`sqRoster` add no
bots whatever `bo` says, so Box Fights, Duos and Trios need people for two teams and wait as they do with Bots off
(Creative's targets and sparring bots, which players add themselves, are unchanged); Practice (offline) plays the
picked mode against practice bots, and a room you make starts in it. In a room the host (the usual host: the
longest-present live player) picks the mode and its options in the lobby, and everyone sees the pick; the host
presses Start (modes have no countdown, and can start with one person when bots fill in; Creative always can). Quick
match rooms (`dz-pub-…`) are always Classic. The pause panel gives the host End for everyone (back to the lobby).
Saved in the browser: `driftfall:mode` (the menu's pick) and `driftfall:opts:<mode>`, and Creative's loadout
`driftfall:crload` and rarity `driftfall:crrar`.

**Arenas:** a mode is played on its own arena, which takes the island's place while it is on (`setArena`): its own
height grid in `TH` (so `terrainH`, walking, shots, builds, the land rules, bots' paths and both maps follow it
unchanged), its own ground and sea meshes on the island's ground shader with its own control map (`arenaCtl`: paving
with the shader's joints on the 4 m build grid, dirt tracks, darker marks), the island's trees, rocks, bushes and
grass tufts (one mesh each, solid but unbreakable, in the arena's hash only), and an empty spatial hash, so none of
the island's buildings, chests or pieces are there. The island's hash, ramps, heights, ground, sea, bots' grid and
map picture are kept aside and put back exactly when the mode ends (`ISL`); an arena is made the first time it is
needed and kept (`ARC`). Creative: a 128 m paved square at 4 m, a grassy rim with two hills, a beach. Box Fights: a
flat paved circle with a fixed edge 24 m out (drawn as a low bank of the storm's cloud; nobody walks or builds past
it), the two teams' boxes 8 m apart. Zone Wars: a round island about 140 m across with rolling ground and five hills
(all under 15 m), rocks, pines and dirt tracks.

**Creative:** unlimited scrap and ammo (∞ on the HUD), no storm, fly (the Fly key, Y, or Jump twice; Jump goes up
and Fly down, Shift, goes down; on a phone FLY and DOWN buttons above the stick), Back to spawn (U), a knockout puts
you back where you fell after 3 s, health and shield come back after 4 s out of a fight. Creative tools (I, or
Creative tools in the pause panel): your four slots from every weapon and heal at any rarity, practice targets
(stand-still bots, up to 12, put 6 m in front of you; knocked out, one stands again 2 s later), sparring bots (up to
4, put 14 m in front of you, with Box Fights' loadout and a mode bot's mind, so they come for whoever is near;
knocked out, one comes back where it was put 3 s later; `pracArm`), Clear them all, Clear my builds and, for the
host, Clear every build. Anyone may edit any build, and everyone in the room is in it whenever they join.

**Box Fights:** two teams, Blue and Orange (colours always with the name), each starting in its own one-cell box of
real build pieces (four walls, a floor and a roof, owned by the team, `T0`/`T1`: the team's to edit, anyone's to
break), with a fixed loadout every round (Epic Pump Shotgun, SMG and Rifle, 3 Shield Fizz, 200 scrap, full shield);
a 4 s countdown (3, 2, 1, FIGHT) with everyone frozen; no damage from team-mates (shots pass through them); last
team standing takes the round, or after 2:30 the team with more health and shield left (a tie is nobody's); first to
N. Team-mates are on the map and name tags are in the team's colour; a knocked-out player watches a team-mate.

**Zone Wars:** everyone for themselves on random spots (`zwSpawns`) with a fixed loadout (Rare Pump Shotgun, Rifle
and Drum SMG, 2 Shield Fizz, 300 scrap, 50 shield) and a fast storm (`ZW_PH`: six phases, closed in under two
minutes) whose next circle jumps from a third of the way to nearly the edge of the last one, so part of it is often
outside the old circle; last one standing takes the round (if the storm takes the last two together, nobody does);
first to N.

**Bots:** Box Fights fills each team, Zone Wars fills up to 8 (on by default, off in the options; Practice always
fills). They use `botThinkM`: no loot, go for the nearest enemy (never a team-mate or a target), shoot through and
break builds in the way, stay out of the storm.

**Sync:** the host decides everything and puts it in its node. A mode's match state goes in a new key, `mx` (`md`
the mode, `op` its options, and per round `rn` the round, `sc` the score as a string, `blue-orange` or `id:wins,…`,
`tm` each roster place's team, `zs` Zone Wars' circles as `x,z,r;…`, `sid` the series, `rw` the round's winner,
`fin`/`wn` at the end), while `ms` then just says lobby: pages from before the modes only read `ms`, so they sit a
mode out in the lobby instead of playing it on the island, and Classic's `ms` is exactly what it was. Every page
writes `gm: 1`, and only pages with it are put in a mode's roster (the lobby says how many people have an older
copy). Each round is a match of its own (a new id), so `setupMatch` puts the arena, builds and everyone back between
rounds and events from an old round are dropped; the boxes are built the same way on every page at a round's start,
and someone arriving mid-round gets the builds as they stand from the host's build list (`bd`, whose owner field now
also says 61/62 for a team's box). The host runs the bots and targets and lists them in its node (`bt`: `{id: [x, y,
z, heading, pitch, health, shield, state, in hand, knockouts, 1 target / 2 sparring bot / 0, 1 down]}`), which the
others draw with `netsmooth.js` like players; a bot's shots, builds and knockouts are the host's events marked `f`
(the bot's id), which pages from before ignore; hits on a bot are sent to the host, as hits on a player go to that
player. If the host leaves, the next one runs the bots from where they are (`takeBots`) and carries on the round and
the score from the last `mx` it saw. Creative's commands (clear my builds, clear every build, add a target or a
sparring bot, `fi: 1`, clear them) are events `k: 'cm'`; the host adds everyone who arrives to Creative's roster
(only ever added to, so builds keep their owners in the build list). No Firebase paths or rules changed.

**Stats:** the modes (Duos and Trios too) record nothing in the Leaderboards (no matches, wins, knockouts, placings
or Elo; `recordStats` returns at once), so Battle Royale's battle-royale boards and the miles worked from them only
ever count Classic (solo). Play time is still counted by stats.js, as for any game, because it is time spent playing
Battle Royale. A separate set of keys would show nowhere (leaderboard.js lists only Battle Royale's Classic stats)
and only make every player's stats node bigger.

**Cost:** an arena is one ground and one sea mesh in place of the island's, one props mesh and one tufts mesh
(Creative measured 12 draw calls on the plain look); making one the first time takes a moment (its ground, sea, map
and bots' grid). Nothing new is made every frame except the HUD's strings a few times a second.

**Duos and Trios (`du`, `tr`):** the battle royale in teams of 2 or 3, on the island with the Drifter, loot and
storm exactly as in Classic: in the code `GM` stays `'br'` and `SQ` is the team size, so everything Classic does is
shared (see "Squads" in the script). Teams (`tm`, one base-36 digit per roster place) are the people in the order
they joined the room (a Party that launches together joins together), filled with bots when Bots is on, plus bot
teams up to 12 players (`sqRoster`); Practice is you and your bot team-mates against bot teams (6 teams of 2, 4 of
3). Online, as in Box Fights, the host runs the bots (`bt`, now also with the Drifter, falling and gliding states)
and sends their shots, loot and knockouts as events marked `f`; a team's bots jump just after their person and land
near them, and catch up with them when they fall 24 m behind.

**No friendly fire:** shots pass through team-mates and a team-mate's hit is never applied. **Name tags:**
team-mates' tags are blue and show through anything from anywhere; team-mates are blue dots on both maps; a dead
player watches a team-mate.

**Down, not out:** when your health runs out while someone on your team is still up, you go down instead (`dn: 1` in
your node; event `k: 'dn'`): 100 health that bleeds away at 3.4 a second, crawling at a third of the speed, lying
face down (lower hit boxes, a lower camera), no shooting, building, editing, opening or healing (on a phone Fire,
Aim, Reload and Edit hide). A team-mate holding Use (G, or the touch button, which reads REVIVE) within 2.4 m for 4
s picks you up with 30 health (event `k: 'rv'`); bots go to a downed team-mate within 45 m and do the same, and a
downed bot crawls to its nearest team-mate. Anyone else's shots, the storm or bleeding out finish you, and once
nobody on the team is up everyone down on it is out. As with every hit, each browser decides this for its own player
(and the host for its bots).

**Winning:** the last team with anyone left (`wt` in the match state); the HUD counts teams left, the end panel
shows the team's place out of the teams. The match state is in `mx`, like the other modes, so a page from before
sits a Duos or Trios match out.

**Tests** (`window.__dz`, webdriver only) add `GM`, `SQ`, `arenaOn`, `setArena`, `modeStart`, `botNet`, `syncBots`,
`sqRoster`, `goDown`, `sqUp` and the rest of the mode functions. **Checked** in Practice for every mode (rounds,
scores, boxes put back, the storm, flying, tools, targets and sparring bots, downs, revives by you and by bots, team
wipes, a team win) and online with two browsers in one room for Creative (shared builds, a sparring bot, clearing),
Box Fights 1v1 (a round won, the next one set up), Zone Wars (the same circles on both) and Duos (both on one team
with 10 host-run bots, no friendly fire, a down seen by the team-mate and a revive by them, a host bot downed by the
other player), at 1280 × 800, 375 × 812 and 812 × 375 with no console errors. Weak or not checked: Trios online, 3v3
and 4v4 Box Fights online, a host leaving mid-match in a mode (the bots carry on with the next host from where they
are, with a basic loadout in Duos and Trios), a full room of 30, and a real phone; you can't pick your team (it's
join order); downed players' lying pose is the falling pose on the ground.

Collision rules (keep them if you touch movement): you and the Entity are boxes 0.72 m wide and 1.95 m tall; map
walls, posts, pillars (0.9 m and 1.5 m), office partitions (1.25 m tall, 12 cm thick: jump onto or over them) and
built walls and floors are solid boxes. A ramp is solid too (`inRamp`): a sloping sheet 0.33 m thick whose top you
walk on. With the middle of a body over a ramp, the body is clear of it only on top (feet no more than a 0.6 m step
below the surface, which is how you step onto the low end or land on it from a jump) or underneath with its head
under the ramp's underside; anything between counts as inside the ramp, and movement never goes there: walking or
jumping into a ramp from the side or from behind stops you (`rampBlocks`), under one you can only stand where there
is head room (the 1.5 m under the high end) and a jump there stops at the underside, and nothing gets up through a
ramp from below. (Until November 2026 ramps were walkable surfaces only and could be walked and jumped through.)
Movement goes one axis at a time so you slide along walls; a move that would enter a solid is dropped unless it is a
step of up to 0.6 m onto something with head room; and a frame that would move you more than 0.25 m (below about 25
fps; frames are capped at 50 ms) is split into shorter steps, so nothing as thin as a wall can be skipped over. You
stand on anything your box overlaps and fall only once you are clear of it, and walking up a ramp into a floor stops
you under it (if a floor dropped on you pushed you down below a ramp's surface, you can still walk back down the
ramp, just not further up). The only way into a solid is a build landing on you (your own, the Entity's or another
player's), and the game then shoves you out the shortest way (sideways out of a wall, up onto or down from under a
floor) that ends inside the map without passing through any other wall or build on the way, rather than trapping you
or letting you walk through it; the same push-out runs at spawn and on every step. A ramp that lands on you
(`rampOut`) lifts you onto it if that is no more than 2 m up, so a ramp placed in the cell you are standing in puts
you on it ready to climb; otherwise you are moved the shortest free way: along the slope to where there is head room
underneath or to where it is low enough to step onto, out of a side, or up or down. Other players' drawn positions
are clamped to the map and pushed out of solid boxes too (not ramps: each player's own page keeps them out of
those), so a corner cut between two updates, or a late update carried on, never draws (or lets you shoot) someone
inside a wall. Shots are rays tested against every solid, ramp surface, the floor and the ceiling before players, so
they can't pass through walls or builds.

**Small phones (24 December 2026).** The low-screen HUD rules need `orientation:landscape`: the smallest phones held upright are as low. Upright, Hold
sits under Aim: it lay under Nade, so planting a charge could throw a grenade. The map's words are scaled with the map and
skipped where two would lie over each other.
Switching language changes the words on the screen at once, in a versus game too (`MP.relang`). `tests/phone.js buttons`
looks at the buttons on ten phone shapes in both languages, and at the size of the map's words.

**Two tabs (December 2026).** `MO.store()` reads what is stored before it writes. A mission finished in the other tab stays
finished, with the better score and time of the two, and the other tab's checkpoint stays unless this tab has made or used
one of its own since it last wrote. Settings are the last writer's. Reset the story writes when it was (`rst`, a new
field older saves lack) and merges nothing (`MO.store(true)`); a tab from before it drops what it still holds. Never
hand `MO.store` itself to an event listener: the event would be its first argument.
