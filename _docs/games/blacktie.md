# Agent 00X

`e63334287a3deaa3/blacktie/` · [All notes](../../README.md)

Agent 00X (formerly Black Tie, and Riviera Protocol during development; Back Room, open to everyone since January 2027;
its card is in Shooters, its own address is ascoding11.com/agent-00x and its public page is `play/agent-00x/`. The preview
gate is still at the top of `index.html`, switched off: setting `window.BT_PREVIEW` to true closes the game again to anyone
without the `blacktie:preview` flag. Its Locker stays shut until `live` is on in its catalogue file), a
single-player third-person spy action game in the manner of an open-world crime game, set on a hand-built Amalfi
Coast (no map data was downloaded; laid out from public photos and maps). Everything in the story is invented: the
agent of the Lantern Bureau, the Halcyon Group and its guards, every weapon, car and shop name; no real businesses,
brands, cars or people. Free roam, mission 1 *Lemon Light* (a stealth infiltration of the invented Villa Calcara at
dusk; Ghost rating for never being seen) mission 2 *Saint's Square* (a firefight in Piazza Duomo) mission 3 *Coast
Road* (a car chase east along the coast road with saloons and a helicopter after you and two road blocks ahead, the
last stretch down through the far town on foot, then out to sea on the launch) mission 4 *Forty Paces* (pick a
courier out of the harbour crowd by his hat, case and walk, follow him through town unnoticed, overhear a meeting,
then take his case or follow the woman he met) and mission 5 *The Blue Door* (knock for the accountant, Nora, and
bring her out past the people looking for her: by the back stairs to the beach, or through the harbour and a fight;
the same launch and the same last scene either way). Mission 4 is nearly all in `js/tail.js` (route, lookouts,
crowd, the one suspicion meter, losing and regaining the trail; all rates are per second, never per step), with the
seven small things to notice or decide on the way in `js/tailbeats.js` (a dropped list, a stand-in, a man behind
you, two doorways, lane or garden, somebody who knows your face, two people out walking; a wrong one costs suspicion
or time and counts as a mistake, a right one takes one off, and the third, or the fourth on Easy, loses him;
checkpoints keep them in `m.own.b` and the count in `m.own.w`, which comes back as one at most); its people run on a
`brain` that `guards.js` and `ai.js` call in place of their own; its last scene plays in the court behind the
cathedral (`js/court.js`; what must stay free there stands in `WORLD.md`), under a light of its own (`market` in
`R.ATMOS`), and `tests/tail-check.js` plays it through with the controls only (`TRIES`, `FPS`; parts `case`,
`door`, `beats`, `missed`, `wary`, `careless`, `rate`, `who`, `keep`, `end`, `lines`, `fit`). Mission 5 is nearly all in `js/door.js`: Nora is a townswoman with a `brain` who walks where
you walked, stops short of anybody's view, waits or comes on one press of Use, and can be caught (a clock to free
her; lost twice, the mission is over) but never hurt; the men after her are `brain`s too until you give them a
reason to think about you. `m.own` (way, times caught and lost, book, who is down) is all a checkpoint keeps.
`tests/door-check.js` plays both ways with the controls only (`tests/door-bot.js`).
In its last stand, while Nora opens the lock, a man with a lamp comes twice to signal to Halcyon's boat (`LAMPS`,
`lampMan()`): stop him in time (`SIGNAL`: 7 s on Normal) and nothing comes of it; let him finish and three men land, two
who shoot at you (one on Easy, one more after a second signal) and one for Nora, and whoever takes her must be stopped within 18 s
instead of 48 (`SHORT`), with no second chance. Never an instant defeat: whoever stays beside her all the time can still win. A man who has
given up on her does not call her out again for 20 s, so the lock can't be held up for ever.

**Films.** Every story mission opens with a short film that glides into play and closes with a last shot that runs on
behind the results. `js/cine.js` plays them (its head comment lists everything a shot can have), `js/story.js` says what
is shown and said, `es.js` has the Spanish. A film runs in the mission's own world, set up but not begun: the game's
clock, the guards' heads and the mission's checks stand still, and the stage puts everything back when the film ends, is
skipped or the mission is left, so the mission after it is exactly the one without it. An opening plays by itself only
the first time a mission is started from the menu, and again from the small Film button on its card; retries, checkpoints
and `?test` go without. **Skip** (owner's wish, December 2026: less story, and one key to skip it): the button, or one press
of Space, Enter, Esc or the pad's A, but not in the first half second. A skipped opening goes to one dark slide with the
mission's name and two lines that say what matters (`recap` in `js/story.js`); the same press, or a few seconds, begins play.
A skipped last shot goes to the results. Openings are about 20 seconds; a new one needs a `recap` and its Spanish. Which
openings have been watched is a note of its own in the browser (`blacktie:films`); the saved game is not touched. Every
shot is drawn once before the film begins (`prime` in `js/cine.js`), when no shot's `on` has run: what `sharp`, `cam` or
`look` ask for must not count on something `on` makes. A film's `mood` is 0, 1 or 2; the music knows no other. `tests/film-check.js` (`open`,
`close`, `skip`, `menu`, `fit`) checks all that, that the camera is never inside anything, and that no words overlap.

**Built** on three.js r187 from `/lib/three/r187/` (the r128 layer; colours are authored in sRGB and run through
`RP.col()`), then `../autores.js`, as plain scripts in `js/` under one namespace `RP` (every feel number is in
`RP.TUNING` in `js/core.js`). The world (rebuilt from the ground up in December 2026 from scanned surfaces, rocks
and leaves and photographed skies, all CC0, listed in `CREDITS.md`): `render.js`, `sky.js`, `sunmap.js` (the shadows
of the town, the land and the plants, on Low too), `shades.js` (those of people and cars on Low, worked out in the
shader), `lamplight.js` (every lamp at the villa after sunset), `scans.js`, `maptex.js`, `landmat.js`, `build.js`,
`openings.js`, `flora.js`, `grass.js` (real blades near the camera), `rocks.js`, `cars.js`, `craft.js`, `mapkit.js`,
`houses.js`, `landmarks.js`, `rooms.js`, `roads.js`, `court.js` (the court behind the cathedral), `sea.js`, `far.js`
and the map itself, `maps/amalfi.js` (a new
city is a new file calling `RP.maps.register`).

**Before touching any of it read `blacktie/WORLD.md`**: what each file makes, the rules that keep the town from
moving (while a map builds, `Math.random` is the map's own seeded stream), and the places gameplay leans on.
Gameplay never touches drawn meshes: `world.js` has the collision boxes, terrain heights, ground/wall/ray queries,
nav grid with A* and cover points. The rest: `anim.js` (the motion library), `chars.js`, `ragdoll.js` (Verlet),
`gunmodels.js` + `weapons.js`, `items.js`, `vehicles.js`, `aboard.js` (getting into and out of them), `marks.js`
(dents, scratches, tyre marks), `traffic.js`, `pursuit.js` (Halcyon's cars and the crews in them), `roadblock.js`,
`heli.js`, `fx.js`, `combat.js`, `player.js`, `camera.js`, `ai.js` (people's bodies, voices and the alert level),
`guards.js` (what goes on in the guards' heads), `hud.js`, `missions.js` (missions as data, `RP.missions.register`),
`tail.js` (mission 4), `door.js` (mission 5), `jobs.js`, `main.js`.

**Spanish:** `js/es.js` (loaded right after `../lang.js`; the Locker's words are in `locker.js`) has every word,
with the EN | ES switch in Settings; a new string needs an entry there, and a sentence put together in code goes
through `RP.t('Picked up {w}', { w: RP.t(name) })` (`js/core.js`), because the HUD is `data-noi18n` and says its own
words, again whenever the language changes; saved data and comparisons stay in English ids; `tests/es-check.js`
(parts `words`, `switch`, `desktop`, `side`, `upright`) fails on a string with no Spanish, and on anything cut off
or overlapping.

**Characters** (December 2026: the seven MakeHuman-built bodies were deleted): seventeen people made by
`tools/chars/` (see its README) from avatars of the Microsoft Rocketbox library (MIT; which avatar is who is in
`CREDITS.md`), one GLB each in `assets/` (about 4.4 MB for all): the agent in a near-black suit and black silk tie,
two site officers, the tactical team, a bodyguard, a marksman, six passers-by, three men and three women, and the
villa's party (two men in dinner suits, two women in evening dresses, a waiter), which loads behind the title screen
(`late` in `BODIES`; `guest` stands in until then). `BODIES` and `KINDS` in `chars.js` say who there is; bodies and
tints are dealt like shuffled cards (`deal`), so two that look alike never come one after the other. Halcyon's
people wear its colours, petrol, slate and grey (`tools/chars/cast.py`), so that a guard reads as one in shade as
well as in sun, and the kinds can be told apart. Each person is one skinned mesh with one texture atlas (one draw
call), a layer of hair cards, and two far versions (36% and 12% of the triangles) that share the near one's
vertices. The mesh carries what each part is made of in `_mat` (skin, gloss, eyeball, tintable cloth), which `shade`
turns into skin, cloth and leather; cloth's soft edge light fades out again at the very edge, because at full
strength there it drew a pale outline round an arm in front of the chest. Phones take the textures at half size.
The bodies come with the lips a little apart and nothing behind them, so the sky showed through a mouth: `closeLips`
sews that slit shut when a body is loaded.
Lettering, flags and badges are painted out: nobody may read as police or wear a real name. People are solid: the
player stops against anyone standing (`bodyBlock` in `player.js`; bodies on the ground are stepped over), and guards
and passers-by walk round someone in their way, starting about 2.5 m out and passing on the side they are not on
(`moveBody` in `ai.js`). Walkers that stop getting anywhere (`moveBody` keeps `e.stuckT`, the seconds spent walking
with almost no progress the way they mean to go) give up: a civilian drops the stroll after 2.5 s and chooses again,
a fleeing one runs another way after 1.5 s, a patrolling guard moves on to his next point after 3 s. Before, someone
whose waypoint was behind a parked car or a tree walked on the spot for good. `e.stuckT` also counts half-second
windows in which a walker barely moved (jostling to and fro in a corner never added up step by step), and every
other walk gives up too: a guard running to cover takes it where he is if he is within 1.2 m, else chooses again
(nobody tries that spot for the next ten seconds); one strafing turns the other way; one searching looks round where
he stands and goes on to the next place; one coming to see looks from where he stands; one who can't get back to his
post makes that spot his post; a bystander who hears shots ducks for a moment, then runs to a place that nobody
shooting can see, by a way that passes none of them (`refuge` in `ai.js`), and stays down there, or runs on if the
fight comes after them. Paths end at the goal itself rather than the middle of its 1 m cell (a guard stopped half a
metre short of his cover and ran on the spot there), a walker too near a wall for their own cell to count starts
from a cell they can walk straight to (`W.navSnap` with a height; `path.snapped` says to walk to the path's first
point before the rest, which used to be skipped, cutting through the end of the villa terrace's balustrade), a
waypoint someone is standing on is passed by, guards closing in on the player follow a path instead of running at
the nearest wall, and `W.buildCover` makes no cover spot where a bollard, post or crate stands.

**Animation** (rebuilt from scratch in December 2026, and the library again with the new people): `js/anim.js`
(`RP.Anim`) loads `assets/anim.json` + `anim.bin` (about 820 KB), 80 clips baked onto the characters' skeleton by
`tools/anims/` (see its README: it downloads the sources and rebuilds the same bytes) from four sources credited in
`CREDITS.md`: Rocketbox's own clips (made for these very bodies, so they play as authored: the idles, walks, sprint,
talking, phones, sitting), the 100STYLE dataset (standing and moving with a weapon up), CMU motion capture (the jog,
everything crouched, fighting, falls) and Quaternius' Universal Animation Library 1 and 2; every locomotion loop
starts on its left foot's strike and records its speed, stride and foot contacts, and the clips' hip motion is
scaled to each body. Each frame `chars.js` builds the pose in layers, the way shipped third-person games do (listed
at the top of the file): legs and hips from the gait, one of three sets (`GAIT`: at ease, weapon up with the knees
bent, crouched; women at ease have a walk and run of their own), where walk, jog and sprint take over from each
other by speed on one shared phase that moves by the ground covered, so the feet keep pace with the ground (each
gait is kept to about 1.3 times its own speed before the next takes over, so nobody moves half a walk and half a
run; any speed left over lengthens or shortens the stride by leg IK), in four directions (forward, back and the two
sidesteps) with the hips turned toward the way of travel between them and the chest turned back to the aim, and, too
fast for a sidestep, a run forward or back with the hips up to 100 degrees off the aim; an idle when standing, with
a small habit now and then (`HABITS`: a look round, a sleeve brushed), and whole-body clips over that (deaths,
get-ups, hits, the takedown, sitting); the upper body's reference pose for what the hands are doing (a rifle aimed,
a pistol aimed, a boxing guard: `REF`); the hips' turn, the chest held on the aim, a lean into turns and with
acceleration, a flinch, and the aim spread over the spine, neck and head; feet locked to the ground while standing
(turning on the spot takes steps) and, on the move, from the moment one comes down until it lifts (`_fp` in `_legs`;
without it planted feet drifted 0.1 to 0.3 m/s in the blends between clips) and raised or lowered to stairs and
slopes with the hips coming down; then the hands, placed by rules for what the weapon is doing (`_gunMode`:
shouldered on the aim line, low ready, port arms at a sprint, a pistol out in both hands, a reload with the magazine
out, dropped and replaced, a draw from or a holster to the shoulder holster, the sling or the hip, `REACH`), the
right arm reaching the grip by IK with part of the wrist's turn going into the forearm, the left hand on the
handguard (`foreHand`), and the fingers closed round the grip (`handRig` finds each finger's bend axis once per
body; `_fingers`). What someone does standing still is `setIdle`: guests wait in one of several ways (`IDLES`),
those chatting talk, listen, phone or text (`CHAT`, with a phone in the hand: `_phone`), frightened ones cower, and
anyone behind low cover squats (`hide`); arms swing as captured, with nothing swinging them in code. Bone edits
after the clips go through `rotWorld`; `endMove` takes a name or a pattern (`/^jump/` ends either jump).

**Nothing jumps between two frames** (December 2026): everything that switches is faded: the gait (`gaitAt`, `_gx`: a run into a
wall brakes through a jog and a walk), the leg IK (`_lgs`), a move cut off by another (0.1 s), a strike's reach, the draw over the
shoulder (`m.cold`), the turn to a wall before a climb (`p.trav.yaw`), leaning out of cover. Getting up from a ragdoll keeps one way
round for every joint (`oneWay` in `_ragBlend`): a plain slerp changes its mind near half a turn, and a hand skipped half a metre.
`tests/jump-check.js` plays three missions at random and fails if a limb moves more than 20 cm in a frame more than in the frames
around it (a jab at full speed is 18). Run it after touching `chars.js` or `player.js`.

**Swimming** (`AP._post` in `js/chars.js`): the head's height above the water he is in is set after posing, by where the
hands are: chin clear while the arms sweep in, down to about the eyes as they reach forward. The crown stays 17 to 28 cm
out; held lower, he can't be seen at all from the camera behind him.

**Fights** (`MOVES`): a jab and a cross out of a high guard, two hooks and an uppercut from one boxer's rounds (CMU
14_01), a front kick (135_04), a baseball swing for the bat, the nine iron and the pry bar (124_07: both hands on
the handle, the whole body turning through, facing forward at contact), an overhead chop for the claw hammer and the
cane knife (80_71), a straight thrust for the knife; each strike's clip is time-warped so its moment of contact
lands a frame after the move's hit window opens, when the combat code deals the blow (`contactT`). The clip's own mark
is where the hand is furthest from the hips; a swung blow is past its man by then, so the cross, hook, uppercut and gun
whip name their own moment (`at`). The striking hand or foot is pulled onto a victim in reach around then: a fist so that
the knuckles touch the skin and don't sink in, the chest leaning in as far as the arm is short, and whoever is struck
stays put for that one frame (`kb.hold`), because the hit pause holds it on the screen. Punches, chops and thrusts play over the upper body, so
they work on the move; the kick and the swing take the whole body. Motion capture records no roll of the wrist, so a
one-handed weapon is steered at the wrist from wind-up through contact to follow-through (`WD`, `_wristAim`). The
gun whip (yours and the guards') is a wound-up swing from the hip across the head (`slash`), and with a long gun in
the hands a butt strike (`gunButt`), played at the speed that lands it when the blow lands. The stomp has no clip:
the heel is driven down onto the body lying there by leg IK with the hips going over it, the arms coming up with the
knee and thrown down with the heel (they only play bare-handed). A move with `wind` is drawn
back first (`COCK`, `_coil`: the fist behind the jaw or by the hip, that shoulder turned away, the hips down), so a
guard's blow can be read from behind your own shoulder. The takedown is a clip for two (`tools/anims/pair.py`): the
attacker's place behind the other man at each moment is in the clip (`path`), and `stepTakedown` in `player.js` puts
him there. The roll, dodges and the hard landing are kept above the ground (`_fit`: the lowest of head, chest, hips,
hands, calves and feet, `ROLL_CLEAR`), and every skinned mesh culls by the same body-sized sphere, because three.js
otherwise measures its own once from the first pose and the hair and eyes vanished when the head moved far from it.
Climbing, mantling and vaulting take hold of the obstacle: `startTraverse` (player.js) notes where its near side is
and `gripLedge` puts the hands on its top edge by arm IK; a climb follows a path for the feet (spring up to hang
from the edge, pull up to the chest, a knee over the edge, stand up onto the top) under a captured climb-up
(`climb`; a low top is mantled through the same capture, faster: `mantle`), and a vault's root peaks just under a
metre below the top, crossing the near side when the feet are highest, under a captured run and jump over (`vault`,
CMU 127_25) with the hands on the top. In cover the back is to the wall, the body turned 35 degrees toward the side
it last moved or will peek (`coverFace`, player.js), and moving along the wall walks that way rather than
side-stepping; the body is drawn up to 10 to 15 cm nearer the wall than its collision circle allows (`_covOff`), so
the back rests on it, but only as near as keeps the slung gun (each part's outermost points, `extremes`) and the
arms, chest and head 2 cm clear of the wall's face (`coverClear` measures it after posing; with the body turned, one
end of a rifle across the back reached 11 cm into the wall), and aiming or blind fire turns to the camera. Before,
the player stood facing the wall and side-stepped along it.

**Fighting from cover** (`js/player.js`, reworked December 2026): Q takes anything solid within 3.2 m that is at
least 0.75 m high. Low cover is shot over; at high cover only the ends can be shot from, and aiming or firing in the
middle walks you to the nearer one (`seekEnd`). Firing without aiming shoots blind over the top or round the end,
pushing on past an end swings you round the corner (`cornerSwing`), a jump goes over something low, and Q, a sprint
or 0.22 s of walking away lets go. Behind a low edge the head ducks under it (`coverRoom`, `tuck`, `duckTo`). Kept
down you are nearly safe (a guard's chance to hit falls to a quarter), leaning out to shoot less so.

**Weapons and items:** guns and melee weapons are made in code (`gunmodels.js`, rebuilt in December 2026: each gun
is a design in millimetres of lofted stocks and grips, turned barrels, rails, vents, sights and screws, with dark
hollows and worn edges in its vertex colours, the parts that move as pieces of their own near by, and two cheaper
shapes for further off; every shape is made once and shared); gun metal is fairly rough (about 0.6) and polymer
matte (about 0.75), because a glossier receiver caught the sun like a mirror for a frame at some angles and a slung
rifle flashed white as the player turned; one weapon per slot (melee, pistol, SMG, rifle, shotgun, sniper, heavy;
throwables stack), chosen on a wheel. Guns take shadows (`receiveShadow`), or a low
sun shines through the man onto the gun on his back. Guards drop their guns as the real model; walking over one takes it or its
ammo, E swaps it for the one in that slot, B (or Drop in the wheel) drops yours; health, armour and ammo are touch
pickups, and every other man in body armour leaves a plate beside him (a quarter of a full set; `items.js`); weapon
mods (suppressor, extended magazine, scope, foregrip) are pickups fitted to the gun in hand (`RP.Weapons.eff`;
`GM.fit` puts the part on the model, and it stays on when the gun is slung or shown in the wheel). How a gun is
carried and loaded is written as data at the top of `chars.js`: `CARRY` (low ready, port arms, a reload: where the
butt lies from the right shoulder joint, where the barrel points, where the elbow goes), `LOAD` (one reload for each
kind: magazine, pistol, drum, single shells, breech, belt box, rocket; the left hand's places over 0 to 1 and how
the gun is turned meanwhile), `PLACE` and `HOLD` (how a hand closes on each thing). The gun's own parts go with it
(`_works`: slide, bolt, pump, barrels, drum; a pistol run dry keeps its slide back), the magazine or round is in the
fingers (`_rounds`), empties drop and roll (`RP.Items.debris`, `RP.FX.eject`), and the ammo counts from the moment
it is in, not at the end. One suppressed round to the head, or to a chest without armour, kills a guard who has
noticed nothing (`AI.damage` in `js/guards.js`). Only those who see him go down or find him react (within 16 m that
is an alarm at once, further off one comes to look), and kills nobody noticed never raise the alarm
(`mission-check.js quiet`).

**Guards** (`js/guards.js`, written from scratch in December 2026; how it works is at the top of the file and every
number in `AI.TUNE`): each man looks about six times a second, and how plainly he can see you (distance, the edge of
his sight, how much of you shows, light, stance, pace, a raised gun) fills his awareness (at the villa the dark
hides you only where no lamp and no searchlight reaches: `p.vis` in `player.js`, `RP.Lamps.at`): he stops and turns,
then comes to look, then has seen you. Sounds are duller through walls and floors and give him a place, not you. The
squad shares one idea of where you are, right while any of them sees you and stale after that, so breaking their
sight and moving on works. Two or three may shoot at once (`fire.tokens`; a mission can ask for fewer with
`shooters`); the others change cover, go round, or come at you while you reload, are hurt or stay hidden. Their
first rounds go past you and their aim settles over a second or two, they fire short bursts with a pause between
them, and each round starts at the shooter's eyes, not at the muzzle, so a wall he can see over is never in its way.
A place to fight from comes from `W.buildCover`: out of your sight, with a shot from it, 5 m from his friends, not
past you. A thrower tosses one grenade when you stay put, and they run from yours, and from a car that is about to
go up (`TN.hot`, `danger`). The marksman has a post (one of two in the square, never the one beside you), and his
glint shows for the last 0.8 s before he fires. When nobody has seen you for 8 s they all go looking: one to where
you were last seen, the rest to the cover round it, wider the longer it lasts, and the alarm's clock only starts
then. Without a gun in your hands those beside you fight with their hands too, one at a time (`fists`, `strike`,
`blow`; numbers in `AI.TUNE.fist`): each blow is drawn back for about half a second to three quarters, a ring closes
on the man who strikes, and it can be met with a blow of your own that stops him, or dodged (Space), which opens him
for a counter worth double (`RP.Player.slipped`). Hitting the same man without a pause makes him block. A gun you walk over
in a fight or between two of your own blows goes into the kit, not into your hands (`takeWeapon`). Your blows
go for the man you push towards or look at (`foeFor` in `player.js`), you keep facing him, and the camera steps back
and to the side so that he isn't hidden behind you (`C.brawl`). Whoever joins later (`AI.arrive`, reinforcements)
starts on a spot neither you nor the camera can see, never against a wall (they were pushed into view from there).
In the villa the alarm spreads by ear, then by radio, the men at the main gate and the terrace keep their places, at
most two shoot at once below Hard, and one team comes (two on Hard); in free roam the alert climbs more slowly and
only men near you count against the next team. Saint's Square comes in three fights with nine seconds between them (five on Hard),
the first and last in two halves. Testing a change: `mission-check.js stealth`, `quiet`, `sneak-check.js`,
`jobs-check.js hold`. The pistol is drawn from a shoulder holster and an unused long gun hangs on the back. The
slung gun (`AP.setBack`, `_placeBack`) is placed every frame in the torso's own frame (up from pelvis to `spine_03`,
across between the upper arms, out from the back): grip a hand right of the spine at mid-back, stock over the right
hip, muzzle showing over the left shoulder; it was fixed to `spine_03` with an offset taken from whatever pose the
body was in, and hung vertical at the hip. Hands close on what they hold (`AP._grip`): the clips are unarmed motion
capture, so each finger joint is curled from its rest pose about its own bend axis (found once per body in
`handRig`: the axis that carries the fingertip furthest toward the palm, which is index-minus-pinky crossed with the
fingers' direction on a left hand and the opposite on a right; the nearest-to-the-wrist test it used before was a
toss-up between a curl and a sideways swing, so fingers bent sideways or back and the hands looked open) and blended
over the clip, the right hand round the grip with the trigger finger along the guard (a fist round a melee weapon),
the left round the fore-grip as its IK pulls it on. Skin has a little sheen (roughness 0.62) and a warm tint on the
light that reaches it instead of an added warm glow, which lit faces orange in shade.

**Vehicles:** `vehicles.js` has three invented cars (Lucciola, Brezza Spider, Halcyon saloon) and a launch (Marea):
F gets in and out (out at sea there is no wall round the map: a current turns the bow for home and carries swimmers
back, `W.edge` in `world.js`), arcade handling, a chase camera, one-handed guns and SMGs fire from the driver's
seat, also at whoever is behind (over the right shoulder); map data can list them in `RP.map.vehicles`. Their
shapes, and those of the small boats, scooters, van and coach standing about, are made in code in `cars.js` and
`craft.js`. At speed a wheel's windows, slots or fins melt into a smooth ring (`BLUR`, `C.spinBlur`: a ring that
doesn't turn, over each wheel, in the colour they come to on average); without it they stood still or ran backwards.
Boats ride the sea's real swell (`RP.Sea.ride`), and the launch stops at walls, piers, moored boats and
the beach; a wake and whatever falls in leave froth and rings on the water (`S.wake`, `S.ring`, `F.splash`).

**Getting in and out** (`aboard.js`; what it does is written at its top): everybody, bystanders and Halcyon's men
too, walks to the door, opens it and sits down, or hops over the side of the open Spider, or jumps down into a
launch; a car's front doors are cut out of its one-piece shell the first time one is needed (`V.prewarm`). The game
has them in the seat or on their feet at once, the rest is only what is seen, and `p.busyT` holds the controls for
up to about a second.

**Damage:** `V.harm` is the one way a car is hurt: under 45 % it smokes, under 20 % it burns, at nothing the engine
is dead and seconds later it goes up (`V.blow`), never with you in it. Cars push each other with real weight
(`knock`), can be rolled (`V.roll`) and thrown over the parapet (`V.fling`). `marks.js` dents and scratches the
place that was struck, knocks small parts off, throws sparks along walls and lays tyre marks and tyre smoke: cars of
a kind share their shapes, so one that was hit shows its own copy, worked out again from the shared shape with all
its dents (at most seven). Set a new shape on a car with `RP.Marks.wear`, and call `RP.Marks.free` before throwing
one away.

**The chase** (mission 3; rebuilt in December 2026): each of Halcyon's saloons has a driver and a gunner, ordinary
guards with a `seat`; `pursuit.js` drives, poses and wounds them while they sit, and once out they are `guards.js`'s
like anybody else. It knows the road as a line with a point every 2 m (`RP.Pursuit.road()`: `where` says how far
along it and how far to the sea side something is, `at` finds such a place). One car at a time does more than follow
(draws level and leans on you, gets ahead, runs into the back of you), and one left far behind, out of sight, turns
up again nearer. Stop, and they pull up and get out. You are rid of one by shooting its driver through the glass or
the car until it burns, with a grenade, or by shoving it into the rock or over the parapet while it leans on you.
All numbers are in `PU.TUNE`. The two road blocks (`roadblock.js`, the mission's `blocks`) are set up and cleared
away while you can't see them: a barrier any car goes through, gas bottles that throw the car beside them over the
wall when shot, and men who use the cars as cover. A thumb that leaves the throttle for the trigger or to look round
keeps its foot down for a moment (`goT` in `input.js`). `tests/chase-check.js` (parts `goon`, `crews`, `gone`,
`hurt`, `marks`, `blocks`, `heli`, `aboard`, `foot`, `town`, `touch`, `sky`) covers all of it; how hard it is was
measured with a scripted driver, so play it after changing a number.

**Traffic** (`traffic.js`, missions with `traffic: true`: free roam and mission 3): bystanders' cars drive both ways
along `RP.map.driveLine` (its points carry the road height as a third number), keeping right, slowing for bends,
braking and sounding the horn for whatever is in the lane, and overtaking a stopped car; they appear and leave out of
sight around the player (4/7/10 on Low/Medium/High). In a bend they steer for a nearer point, or they would cut it
into the wall. Where their road ends (`TR.len`; mission 3 begins beside the western end) they pull over at the kerb,
one behind the other, and wait there until nobody has seen them for a while (`toKerb`): keep people posted by the
coast road off its lanes, or every car waits behind them. `tests/drive-check.js traffic` drives every kind of car both
ways along the whole road and watches both ends. F by a slow one pulls the driver out (they run off unhurt, keeping
their own look) and the car is yours; shooting or ramming a car, or a fight on foot nearby, makes its driver pull over
to the edge of the road, get out and run, and people on foot jump out of a car's way. `heli.js`: at alert level 4 a
helicopter comes in from the sea. While you are on foot it goes from one open side of you to the next, about 38 m off,
where its crew can see you and there is air to fly in (`orbit`: never through rock, and leaves count as hiding you);
it keeps level with you over the water while you drive the coast road, waits beyond a tunnel, and flies gun runs along
the road whose line of dust a late swerve gets out of; its door gunner can be shot out of the door, and the helicopter
shot down. At dusk it carries a searchlight (`searchlight.js`: one moving light that every lit material reads, stopped
by walls, with the shadows of whoever stands in it). It sweeps round where you were last seen; caught in it for a
moment you are held, the guards on the ground hear where you are, and only then may the gunner fire; under a roof,
leaves or smoke for two seconds and it has lost you.

**Content:** fights are only against the Halcyon Group's armed guards; there is no police: an alert level (five
tiers, radio chatter, reinforcements, a search circle on the minimap, the helicopter) replaces a wanted level and
falls when you stay out of sight. Bystanders can't be hurt (they run, cower, or are shoved clear of a car), and
whoever comes between the camera and you dissolves, as leaves, awnings and lamp posts do. No blood unless the Blood
setting is turned on (off by default; hits show dust). A content note shows on first open (`blacktie:note`).

**Saving:** `localStorage` `blacktie:save` =
`{v: 1, done: {missionId: {done, best (s), ghost}}, goals: {missionId: [goal ids]}}` (`goals` is optional, and so is
`day: {last: 'YYYY-MM-DD', row, n}`, the assignment of the day; bump `v` and migrate in `js/core.js` if the shape changes) and `blacktie:settings` (quality, targeting mode, difficulty, look
speed (`sens`, and `aimSens` while aiming), FOV, volume, invert, subtitles, camera shake, vibration, blood). Nothing
goes to Firebase except the Back Room's shared play-time counter (`stats.js`, `data-game="blacktie"`). Multiplayer
is not in: each person sits behind one entity interface (`RP.G.ents`), so later co-op can add a remote player drawn
with `../netsmooth.js` under `rooms/<prefix>-<code>` with a new prefix.

**Phones:** on touch screens (`body.touch`) a move stick (push past the ring to sprint), drag-to-look on the right
(a drag that starts on Fire or Aim looks too), and buttons that fan out round the right thumb: Fire in the corner,
then Aim, Cover and Jump, then Reload, Hit, Throw and Sneak, each placed by its distance from the corner (`--x`,
`--y`; `--k` scales the lot). In a car the stick only steers and Go, Brake and Slide take over from the buttons that
do nothing there. The gun's outline with its rounds is the button for the weapon cards (tap one to take it, or
Drop), and one more button appears only when there is something to do, with what it does written on it (`#tUse`:
use, pick up, take down, drive, get out, put a throw away). With bare hands or a blade the big button shows a fist,
and in a fist fight Jump reads Dodge (`fightButtons` in `hud.js`). `js/input.js` follows every finger by its own id,
so a button that changes or hides under a thumb can't stick. Low quality is the default there.

**Keys** (December 2026): WASD, mouse, double-tap W sprint (a short press of W, then another within 0.3 s of letting
go; it lasts while W is held), Shift or RMB aim (Shift while held; RMB held, or tapped to latch), Alt walk, Space
jump/vault/roll/handbrake, C or Ctrl stealth (teach C: Ctrl with W closes the browser tab, which no page can stop;
the page only asks first), LMB fire, Q cover, R reload, Tab wheel, 1 to 8 a weapon of that kind (again: the next of
the kind), mouse wheel through what you carry (only the one you stop at is drawn; `H.stepWheel` in `hud.js`), G
throw (hold it: the arm stays back and a line and a ring show where it will go off, worked out with the grenade's
own flight, `C.throwTo` in `combat.js`; let go to throw, R puts it away; from cover it looks past the wall you lean
on), E use/swap, B drop, F vehicle, X previous weapon, T melee, V camera. A press lasts one step of the simulation,
not one frame (`clearEdges` after every step in `js/main.js`): a slow machine runs two to six steps a frame, and a
press read in all of them undid itself, so nobody could sneak or get into a car at 30 frames a second. A press that
starts and ends between two frames still counts (`fresh` in `js/input.js`). `tests/press-check.js` tries every
button at 60 down to 12; the other checks run one step a frame and can't see this (`step(n, dt)` with a longer `dt`
can). What is worked out once a frame rather than once a step (the camera: recoil, the look, aim assist) must add up
to the same at any rate, so ease with `Math.exp(-dt * k)` and never add `dt * k` of something that fades that way:
the recoil did, and guns climbed 28 to 45% more at 30 frames a second than at 60 (`tests/rate-check.js`). Sprinting
and reloading use the same hands, and whichever was asked for last goes first: starting to sprint stops a reload
(`stopReload` in `js/player.js`; shells already in stay in, and a gun left empty loads itself when the sprint ends),
and reloading with sprint held slows you to a jog until the gun is loaded. The reload after the last round waits for
a sprint to end; a quick sneak never stops one (`tests/reload-check.js`). `tests/feel-check.js` (`switch`, `throw`,
`fight`, `edge`) plays all of this: the number keys and the wheel, throws that must go off where the ring lay, a
guard's blow that must be seen coming, the counter, and the current at the edge of the map. The pause screen's
Restart mission and Quit ask first (`ask` in `main.js`; a job starts again at once). Until graphics are chosen,
`R.init` takes Low on touch screens, ChromeOS and machines that report 4 GB or less, or two cores or fewer, on one
that draws without a graphics card or hides its name, and Medium elsewhere; nothing is saved as the player's choice.
Medium picked that way is timed in play (`RP.R.watch` in `render.js`): under about 40 frames a second for six
seconds with `../autores.js` at its lowest, or eight frames in a row over 250 ms, is remembered as `autoLow` in the
settings and said once, and the page reloads on Low at the next start, retry or return to the title (`Run.swap` in
`main.js`), with the run waiting behind Continue. A quality chosen in Settings is never overruled
(`tests/pause-check.js`, part `slow`). Browsers click only for a finger that is alone on the screen, so
`js/input.js` presses a button itself when another finger is down (`secondFinger`); a swimmer is offered a launch
alongside. Free roam is kept in `blacktie:run` too (`roam`: the nearest safe place), each time a guard goes down and
as the page is left, and goes on from there. A wall with a drop or water behind it is vaulted into a fall. These and
more, each as a player met it: `tests/loose-check.js`. Every screen can be opened and shut by a real tap on an
upright, a sideways and a small phone (`tests/taps-check.js`): add a new one there. Free Roam has no failing: a
fall, or a lost launch, starts it again in place (`again` in `main.js`) at the nearest of its `safe` spots with no
guard near or in sight, with the same record kept as at a checkpoint (`tests/roam-check.js`). A mission can name the
throwable in hand at the start (`_throw` in its `loadout`), and tips of its own for a fall on foot (`footTips`). In
Three Cases each case in hand is a checkpoint (`own` in `Run.cpS` keeps which, and when the clock started); in any
job the clock runs on through a retry. Nobody walks off a quay into the sea, and a guard posted over water stands on
the deck above it (`tests/shore-check.js`). Bullets go through balustrades and railings both ways
(`RP.Combat.through`, by the box's `kind`), except into a player in cover behind one (`tests/rails-check.js`).
Gamepad: click the left stick to sprint (until the stick returns to the middle), R3 stealth, d-pad up previous
weapon, down throw, left drop, right camera (L3 used to set both stealth and sprint at once). `input.js` was
rewritten for this: game code reads the same `RP.In` (`down`, `pressed`, `take`, `move`, `look`, `wheel`), and the
merged state of a frame is `RP.In.now`.

**Tests:** `?test` exposes `window.__RP__` (`start(id)`, `step(n)`, `sim(n)`, `press(action, on)`, `move(x, y)`,
`look(dx, dy)`, `state()`) and skips `stats.js`; `?fps` shows frame rate, draw calls and triangles.

**Shooting feel:** `fx.js` draws particles from one sheet of eight shapes (glow, muzzle flash, puff, chip, two
tongues of flame, thrown water, drops; `tile`) and can stretch one along the way it flies (`align`); the camera
gives back 65% of a burst's climb after the last shot (`RP.Cam.kick`); the crosshair's gap is the real cone of fire;
the hit marker pops, gold for a head shot. Things handled once a frame rather than in the simulation (pause, the
first-person switch) read their key with `RP.In.take`, which is true once per press. Low has no post stack, so the
exposure, curve and tints of Medium's final pass run inside every material instead (`lowToneMapping` and `R.gradeU`
in `render.js`; a shader of its own takes them as `uGrade`, or it draws black); that lifts black towards blue, which
is wrong for light laid over the picture, so whatever glows takes it back out (`SHINE`, `THIN` in `fx.js`: look at
flashes, sparks and fire on Low, by day and at dusk, after touching either).

**Smoothness:** the simulation runs in fixed 60 Hz steps and each frame draws people, vehicles and the camera's
pivot part-way between the last two (`keepPrev` / `blend` in `main.js`: gameplay reads `pos`, drawing reads `rpos` /
`ryaw`). Guns fire on a clock that keeps the unused part of each interval, so rates are exact at any frame rate.
Thrown grenades, rockets and the helicopter are drawn in between the same way. Anything that happens a moment later
(a grenade leaving the hand, the reload after the last round, a guard going limp after a takedown, the results
screen) is set with `RP.after(seconds, fn)`, which runs on the game's clock: it waits while the game is paused or
slowed and is dropped when a mission starts over. Don't use `setTimeout` for gameplay: a timer left over from a
mission that was restarted used to fire into the new one (dying, then restarting from the pause menu, showed
"Mission failed" a moment into the fresh try).

**Deaths** (December 2026, `AP.die` in `chars.js`): people die through whole-body death clips (`deathBack`, by
Quaternius; `deathFront` and `deathSide`, captures of people getting up run backwards at a fall's pace; `deathBlast`
when an explosion throws them back; `takedownVictim` after a takedown), picked by the direction the shot came from
in the body's own frame, by whether he was running or down behind low cover, and by the room there is. Before it
plays, `fallRoom` tries the clip's fall at a few turns (0, ±0.6, ±1.2 rad, from where the head ends up in `FALLS`)
against walls (`W.ray` at knee and chest height) and drops or rises in the ground, and turns the fall toward the
clearest one; while it plays, `_deadFit` eases that turn in, slides a body a blast or a car shoved (stopping at
walls), tilts it to the slope from feet to head and lifts or lowers it so its lowest point rests on the ground, and
once it has come to rest it is no longer updated. `AP.lying` gives head, feet and pelvis for the long ground shade
in `fx.js`. (Until then every death went limp into the ragdoll, which heaped bodies up.)

**Knockdowns** (`ragdoll.js`, a blast, a car or a heavy blow that someone survives; one killed while tumbling stays
in it): each joint has its own size (`RAD`), so a body lies on the ground rather than half in it, with the two torso
joints resting lower face up than face down; joints on the ground that have moved under 3 mm in a step stay put
(static friction), which is what lets a body come to rest in two to four seconds (without it the solver walks a body
resting on a few joints across the floor for ever); a staircase is one sloping box, so the collision uses the box's
top at the joint's own spot (it used the top at the middle, which slammed bodies into the lower half of every
staircase and threw them sideways); a few minimum distances stop the body folding shut at the waist; one thrown out
of a car at speed slides on (`rag.slide`), clear of the car it falls out of (`from`), and the gun in hand or on the
back goes down with the body (`AP._gunDown`). Getting up, the captured get-up for the way the body lies (face up,
Quaternius; face down, CMU 139_16) is lined up with it, its first frame lying where the body lies, and the bones
blend from the ragdoll's pose into it (`fromRagdoll`, `GETUP`). A body at rest is posed once and then costs nothing
(`RP.Rag.atRest`) until a shot or a blast pushes it again; its ground shade (`fx.js`) is a long one lying along the
body. The look slows with the zoom by the ratio of the views' tangents. On a narrow screen (a phone held upright)
the vertical view widens by up to a third toward what a 4:3 screen shows across (`narrowFov`, camera.js) and the
shoulder offset comes in (less when aiming, to keep the body clear of the crosshair): it was 31 degrees across, with
the player cut off at the edge of the screen and the aimed view zoomed in past them; 4:3 and wider screens are
unchanged.

**HUD** (`js/hud.js`, rebuilt from scratch December 2026; the styles are in `index.html`): the middle of the screen
is for aiming, so only the crosshair, hit feedback and the pointers go there; the rest keeps to the edges, on a soft
shadow instead of in boxes, and goes quiet when nothing changes. Top left the objective: `H.objective(text, sub)`
ticks the finished one off before the next shows; the hint fades after nine seconds (a tap on it brings it back on a
phone, and the pause menu always shows it), and a hint that names a button is written `{ keys, pad, touch }`. Bottom
left (top left on phones) the map: `K.minimap` gives it the ground as a small picture and the roads and buildings as
shapes in metres, so it stays sharp while it turns, and the ring round it is health (the notch is how far it comes
back by itself while anybody is after you; once nobody is, `AI.hunted` in `ai.js`, all of it does), armour and
stamina. Bottom right the weapon: `H.gunIcon(id, mods)` draws every gun's outline from its real model with the parts
fitted to it, once, on the game's own renderer (`H.warmIcons` does one a frame behind the title). Top right the
alert pips, which blink over a line running out once nobody can see you. `toast` events go to the list above the
weapon, `callout` events (what you just tried) under the crosshair. Texts that can grow are stacked in the flow of
`#hud`, so a long hint or subtitle pushes its neighbours and never covers them; a phone shows one subtitle at a time
(a shout doesn't cut off the radio) and all messages take turns in one place. Two guards saying the same line at
once show it once. The current objective's place (`G.objPos`, a step's `at`) has a gold diamond over it in the world
with the distance (`#objMark`): off screen it waits at the screen's edge with a pointer, behind you on the bottom
edge, stepping round what is in the corners; it hides within 3 m and when scoped, and fades while aiming. A guard
growing suspicious shows as an eye on a ring round the middle of the screen, on the side that guard is on
(`#aware`), filling as they grow sure, its pointer turning red just before the alarm; phones have no room for the
ring, so there the eyes stand in a row above the crosshair, the pointer going round each eye, and a phone held
sideways puts the goal's small print away meanwhile.

**Menus** open with a control focused and work from the keyboard (arrows, Enter, Esc) and a gamepad (d-pad or stick,
A, B); the HUD and weapon wheel are drawn for a 900 px tall window and grow on taller ones (`--ui`).

**Keeping it light:** `W.ground` and `W.ray` hand back one of a ring of 64 reused results (read it at once, never
keep it; `W.ground` can be given its own `out`, and its `mat` is worked out only when read), `W.near`'s scratch
lists are read with `W.nearN`, the path grid's edge checks run behind the title screen, and each kind and colour of
vehicle is built once and copied (`modelCopy` in `vehicles.js`). Measured with the game-performance skill's probe on
Low in free roam: memory churn 11.6 MB/s before, 1.5 after; script time per frame less than half.

**Touching things at speed** (after an outside playtest, December 2026): a wall or a bank met at a slant turns the
car along it, squarely it stops (`hillside` and `drive` in `vehicles.js`; a driven car's tilt is limited, so none
lies on its side unless it is thrown there), the launch slides along piers and breakwaters, and the tunnels have a
floor of their own; `tests/drive-check.js` drifts a car off every 12 m of the coast road and runs the launch at
every breakwater and its boulders.

**Being seen**: the first guard to see you needs about 1.7 s (by difficulty) to call it in (`g.callT`, `TUNE.call`
in `guards.js`), and stopped in time nobody else knows, though the Ghost rating is gone; guards who have not noticed
you can't see through the crowns of trees and bushes (`B.leavesBetween`; the crowns come from `flora.js`) or, in a
mission's first 5 s, further than 6 m; `tests/sneak-check.js`. A chase sets `RP.Alert.floor` so the alert does not
cool while it lasts. A checkpoint keeps the mods and armour you had (for this visit only, not in the save).

**What a mission leaves behind:** nothing on the graphics card may outlive its mission. A person's bone textures are
theirs alone and go in `Actor.dispose` (call it for anybody taken out of the world, not just `root.parent.remove`);
the shapes of guns, weapon mods, pickups, cars, road blocks and the helicopter are made once and shared by every
copy, so never dispose those and never change one in place (a dented car's own copies are `marks.js`'s to free).
`tests/memory-check.js` starts every mission and job six times and fails if the counts climb.

**Draw-call budget:** Low is meant to stay near 115 calls and 285k triangles a view. `tests/dusk-check.js` (parts
`light`, `air`, `lamps`, `grass`, `crowd`) covers the searchlight, where the helicopter flies, which places the
villa's lamps light and which stay dark, where grass grows and what bystanders do under fire. `tests/sun-check.js`
(parts `bodies`, `shade`, `pool`, `drive`, `colours`) checks that whatever something solid stands in front of lies
in the shade, that people's and cars' shadows on Low have their true shape, that the villa's pool looks as deep from
every side, that keeping the shadows up to date along the coast road costs next to nothing, and that every material
has the shared colours. `tests/draw-check.js` looks round every mission on Low and counts (a part a mission:
`villa`, `piazza`, `chase`, `free`; `crowns` checks that every plant and rock in the picture is drawn exactly once,
`whole` that nothing in it is left out and that drawing first what hides the most, see `WORLD.md`, changes nothing
in it, `parked` that every parked car and boat in it is there however fast the view turns), always from the same
fixed seed, so two runs give the same numbers (`SEED=2` before it for another street full of people). The limits
hold with seeds 1 to 4. The heaviest views there are the ones with cars in them, so on Low only the car nearest to
you is drawn in full beyond 9 m, parked ones turn simple at 21 m, and from 75 m on, where a car is a few pixels
wide, all of them are drawn with a few hundred triangles (`small` in `cars.js`; 160 m on Medium, 240 m on High). The
busiest views draw about 140 calls and 300k triangles, the middle one of each mission 122k to 180k. What keeps it
there: every kind of scenery is one mesh for the whole map, of which only the 32 m pieces in the picture are drawn
(`B.low` in `build.js`; pieces that don't lie side by side go out as one multi-draw, which counts as one call though
the graphics driver still handles each), small things are built from plainer shapes (`B.lite`: fewer sides, no backs
nobody sees), rocks are a step coarser, people change to their simpler bodies sooner and of a crowd only the nearest two
are drawn in full (`full` in `RP.QUALITY`; five on Medium, all on High), a pickup is one mesh and
its ring one pass (`items.js`), guns and pickups have one-mesh far versions (`RP.farMesh` in `core.js`, a box per
part for the farthest guns), cars and boats plain far shapes (`C.far` in `cars.js`), and what is small is hidden
past the draw range. Low may change only shapes: never how many random numbers a builder uses up, nor where anything
solid stands (see `WORLD.md`, which also has what Medium and High draw).

**Shooting at a wall:** up against a wall the gun reaches into it, and a ray that starts inside a wall box doesn't
see that box, so rounds used to leave from the far side of a thin wall or fly backwards out of a thick one: when the
crosshair is on something the muzzle has already reached (`reached` in `shoot`, player.js), the round goes down the
sight line from just short of that point (`RP.Cam.aimStart` gives where the sight line starts to count) and lands
where the crosshair is. Shooting round a corner from cover is unchanged (the crosshair is then on something far
beyond the muzzle).

**Camera and walls** (`camera.js`): the camera stays 22 cm clear of every solid box (`CAM_R`), because the near
plane reaches 13 to 16 cm out to the corners of the view and a camera that merely isn't inside a wall still shows
through it along one edge of the screen. Both casts start on the player's own axis, which is never inside a wall (a
cast that starts inside a box doesn't see that box, which is how the camera used to end up inside house walls):
sideways to the shoulder, then back from there, then `pushOut` moves it clear of anything it is still within reach
of (sides, floors that are boxes, the underside of a ceiling). It comes in at once and goes back out eased. Lamp
posts, palm trunks and other thin posts are ignored and pass through the view. Three things keep the player in the
picture: the shoulder comes in when the end of a wall stands between the two of you (`shIn`: in a doorway, say), the
camera comes in over something broad whose top is just under the view (`loCut`), and leaves (`flora.js`) and
awnings, umbrellas and washing (flags 64 and 16 in `maptex.js`) melt away round the camera and across the line to
the player; while you aim, leaves near you also open round the crosshair. When all that leaves the camera within
0.62 m of the player's head (back against a wall), the player isn't drawn, instead of the back of the head filling a
third of the screen.

**Slopes** (`W.move`): ground that rises more than 0.95 m over the next 0.6 m (about 58 degrees) can't be walked up;
before, a slope was only refused when one move climbed more than a step, so pushing against a cliff a little at a
time walked you up it. Steep climbs (over about 35 degrees, `p.grade`) are walked more slowly, and on stairs the
feet follow the steps fast enough not to fall behind (falling behind by more than a step made the staircase count as
a wall and threw the walker off its side). The villa's cliff steps now start flush with the terrace edge (there was
a half-metre gap at the top). The guards' path grid (`W.buildNav`, 1 m cells) tests each cell at its centre, so
across a thin wall (under 1 m thick) it uses half a cell of clearance instead of 0.3 m: a wall lying on a
whole-metre line, like the villa terrace's east balustrade, used to fall between two cell centres and paths ran
straight through it. Neighbouring cells on the same flight of stairs connect however steep it is (`riseOk`;
`nav.ramp` holds the stairs box under each cell), so guards can follow the player down the villa's cliff steps (1.3
m of drop per metre) and back up. The top of a hedge is never a floor, and a floor built over a hollow counts only
with `deck: true` (without it the front of the cathedral's porch was closed to everybody but you). Aiming: Shift or
the right mouse button aims while held, and a quick tap of the right button latches aim on until the next tap,
because a trackpad can't hold a right click while clicking to fire; sprinting, pausing or leaving the window lets go
(`input.js`). How guns are held (`_gunMode`, `MODES`, `_we` and `grips` in `chars.js`): a pistol that isn't raised
is carried in a one-handed ready hold (`readyPistol`, mode `pRdy`: elbow bent, gun low and out to the right so it
shows beside the body from the game's camera), by the player and by pistol guards; `holdPistol` (`pLow`) is for
sneaking and cover. People in the distance hold theirs by the same rules, posed less often. Aiming (`pAim`,
`shoulder`) keeps the elbows bent and the gun to the right of the head. The aiming camera is `aimDist`,
`aimShoulder`, `aimHeight` and `aimFov` in `core.js`; judge any pose change from there, not from the side. The
mission title card clears as soon as the player aims, fires or gets into a fist fight. Aim assist (`camera.js`,
`assist` and `C.magnet`; per-device numbers in `AA`): the player's hand always wins. It used to slow the mouse to
half and pull the view to the chest every frame whatever the mouse was doing, so a slow move off a guard at 5 m
while firing turned the view only 15 % as far as with assist off; now a look that points away gets no slowdown and
no pull from that frame on, ends a snap or a lock (1 degree of it), and a guard moved off isn't taken hold of again
for 0.6 s (`g._aaLeft`). A mouse gets a snap of 0.12 s at most, only to somebody the crosshair is right beside (0.8
of their size on screen, never over about 4 degrees aimed at the hip view), and the look 18 % slower on the way onto
a target; nothing moves by itself. A stick or a thumb gets a wider snap, more slowdown, up to 40 % more turn in a
direction already toward the target, and a gentle follow while running or firing.

**Full** snaps and follows, **Partial** (the default, `settings.targeting`; the saved names are unchanged) snaps and
lets go, **Light** never snaps, **Off** does nothing at all; Settings shows a line about the one chosen (`AA_NOTE`
in `main.js`). `C.magnet` sends a shot whose sight line only just misses a guard (0.32 m from the line between hips
and head when aiming with a mouse, 0.45 from the hip, up to 0.7 for a thumb; the body reaches about 0.22, and it
used to be 0.75 for everybody) onto that line, all or nothing, and never to somebody the player is moving away from
or has just left; assisted shots get 70 % less spread (30 % for pellets), and a line already on the body is left
alone, so head shots stay head shots. `tests/aim-check.js` replays the same movements with assist on and off
(`node tests/aim-check.js print` shows the numbers). The snap and lock turn the view (`aimAt`) from where the camera
will settle at the shoulder, solved a few rounds (angle, then the camera position that angle gives, then the angle
again), so the target ends dead under the crosshair; it used to aim from the camera's current spot, still pulling in
from the hip view, plus a fixed 2 degree nudge, and left targets about 2 degrees right of the crosshair (measured at
12 m: 0.08 to 0.09 of the screen's half-height off, now under 0.003).

**Blasts** (`C.explode` in `combat.js`): full harm within a third of the radius, then falling evenly to nothing;
half of it from your own, 0.6 from guards' and from a falling helicopter; it knocks you over only within half the
radius. Weight: the player's own guns have recordings of their own, all round you with a sub-bass thump in them
(`own.*`, see **Sounds**), and push the field of view back a touch (`Cam.punch`), a kill holds the world for a beat
(`G.hitstop`), and hit, head-shot and kill sounds have a body thwack or thump under the tick. Haptics (`RP.haptic`
in `core.js`; Settings > Vibration, on by default): `navigator.vibrate` on Android phones, the iOS 18
switch-checkbox tick on iPhones (the fire button also asks for one from inside the touch, since iOS may only play it
there) and gamepad rumble, for firing, hits, head shots, kills, damage and nearby explosions. Missions open with
their name and place at the lower left for five and a half seconds (`HUD.card`), and nothing covers the middle. Free
roam has a point: its one step counts down the guards placed at the start, moves the objective marker to the nearest
one still standing, and ends with the results screen when they are all down.

**Checkpoints** belong to one run of one mission: `Run.start(id)` forgets the last one, and a retry
(`Run.start(id, Run.cp)`) takes back the time, kills, shots, hits, takedowns and "unseen" it had there (`Run.cpS`),
so best times and the Ghost rating stay true. The guards who were down stay down, and no team that has already come
comes twice (`down` and `groups` in `Run.cpS`; notes without them still work). Every try lost at the same checkpoint
of a mission takes 20 % off the harm done to you, three times at most, never on Hard and never in a job (`Run.mercy`;
nothing on screen says so). The last checkpoint also waits in the tab (`sessionStorage` `blacktie:run`), so after a
reload, or new graphics, the title offers Continue; quitting or finishing clears it.

**Extra goals** (`js/goals.js`, `LIST`): two or three for each mission and one for three of the jobs, each asking
for another way to play it (among the party guests unseen, no gun but a pistol, into the next town in a Halcyon
saloon). They are optional, shown on the mission's card, on the pause screen (achieved, still possible or lost, each
with its own sign and word) and on the results, say one line when earned or broken, and are kept for good. A goal
marked `end` is judged at a win; what a run has already broken goes into the checkpoint (`goals` in `blacktie:run`),
so a retry or a reload can't mend it. `tests/goals-check.js` earns and breaks every one. Five jobs in `js/jobs.js`
(`job: true`, listed under the missions) are there to play again: two road runs, a launch circuit, waves in the
piazza and three cases to collect. Each has a clock or a count, gold, silver and bronze targets (`medals`), and
keeps its best in the save beside the missions' (`done['job-…'] = { done, best }`; a time in seconds, or a count
when `more` is set). A wrecked car or launch ends a driving job with its own screen and Retry
(`RP.Run.lose(title, why)`), a launch finished at sea ends any mission, a mission step marked `boat: true` ends when
the launch waiting there is wrecked, and traffic nudged in a job drives on instead of being left in the lane.
Clearing free roam is saved too, and its results, like the last mission's, lead to the jobs. `RP.Audio.hold`
silences everything while paused, on the title and in a hidden tab, and leaving the page (a call, another app) pauses
the game. A phone may take the graphics away from a page in the background: `R.watchLoss` (`render.js`) pauses, and
when they come back `R.repaint` paints again what was only on the card: the sky's light, the shadows, the waves, and
the shared pictures of walls, ground and leaves (`Scans.load`, `Flora.load`, which keep no copy). Whatever new is drawn
once to a texture, or drops its copy after upload, has to be added there. Not back within six seconds: `#glost` offers
Reload. `tests/loose-check.js`, part `away`.

The title and the missions page show one total, goals and medals (`RP.Goals.total()`: every extra goal, and one to three
for each job's medal). It is only read from the save, nothing new is kept.

**The assignment of the day** (`js/day.js`, `PLAN`): the first card on the missions page, one mission or job and one way
to do it (an extra goal, or silver or better in a job), the same for everybody that day by the player's own clock.
Nothing is fetched and nothing is chance: the ten places take turns, each time round with another of their ways. It is
done when a run of that mission begun that day is finished with the thing done in that same run, however long ago the
goal itself was earned (`RP.Goals.did`; a checkpoint remembers it as `goals.did`, and the day as `day`, so a run that goes
past midnight still counts for the day it began on). The card and the results show it with
the days in a row. It gives no look and does not count in the total. `tests/day-check.js`.

The first minutes teach (`tests/first-check.js` plays them as somebody new). In Lemon Light the man at the service
gate (`gateman()` in `js/missions.js`) walks a short beat, turns his back on the steps for about 25 s and does not
turn round on somebody sneaking up behind him (14 s at most, not on Hard); the radio names him before you can reach
him, and says why if he sees you. In Saint's Square you take cover beside the archway once before the first shot;
whoever walks past it isn't held up. Off Hard its second and third fights have one easier man each, two men firing at
a time and worse aim, the last fight's elite come one at a time, and between fights all of your health comes back and,
with your armour shot away, a vest is laid near you (`nextWave`). A mission's own aim (`g.ty.acc`) counts for every
shot, the marksman's and those from right beside you too; it used to be ignored there, which is what killed people.
Each fall at the same checkpoint makes their hits hurt a fifth less, three fifths at most, not on Hard and not in jobs
(`Run.mercy`). Measured with a clumsy player who never takes cover, 23 seeded runs: 2.4 falls on average and three or
more in 48% before, 1.3 and 9% after. In free roam nobody sees you from afar until you set off.

**The full map** (`js/map.js`, `RP.Map`): M, a tap on the small map on a phone (`#tMap` lies over it) or Map in the
pause menu; `openMap` in `main.js` stops the game behind it. It is drawn from the small map's own shapes
(`K.minimap`), north up, only when something changes: streets, buildings, the inside of every indoor zone
(`W.addZone`), place names and gates (`PLACES`, `GATES`; their Spanish is in `es.js`), you, the goal, and the
mission's way out (`out: { x, z }` in `missions.js`). A guard is on it only once the camera has had a clear view of
them (`Mp.watch`, five times a second), where you last saw them (`g.known`). `tests/map-check.js` checks all of that
and the layout at three sizes in both languages.

**Sounds** (`js/audio.js`, `RP.Audio`; the ones made in code were deleted and all of them made again in December
2026): 135 sounds, most in several versions so that none is heard twice running, cut and layered from 105 recordings
(all CC0, credited one by one in `CREDITS.md`) and shipped as three MP3s in `assets/sfx/` (about 3.3 MB, fetched and
decoded behind the title screen, never at volume 0; until they are in, the game is silent, not stuck).

**`tools/sfx/README.md` says how they are made and how to change one**; never edit the MP3s by hand. How loud each
is in the game, how far it carries and what gives way to what is one table, `MIX`, at the top of `audio.js`. What is
heard depends on where: a gun has a near and a far recording and is heard as late as sound travels, walls dull what
is behind them, open ground, a street, a room and a hall ring differently (`feel`), a near blast closes your ears
for a moment, and at most 40 sounds play at once (24 on Low and on phones). Each engine is four loops, one for each
stretch of revs, crossfaded and geared (`engine`); feet sound when the walk puts them down, on whatever they stand
on. `tests/sound-check.js` (parts `pack`, `calls`, `life`, `without`) checks that every sound exists, is credited,
starts when asked for and stops when it should; it can't hear, so listen to what you change.

**Music** (`js/music.js`, `RP.Music`): one tune of our own made in code, in three layers over the same chords: calm,
tense (a guard suspicious or searching) and fight (seen, or shot at). `M.read` takes the mood from the guards and
the alert; it rises at once and sinks a step at a time after some quiet, so it never flickers. Notes are booked a
third of a second ahead on the audio clock, which `RP.Audio.hold` stops, so the tune waits with a paused game.
Settings has a Music slider (`music`, saved all along but unused before); at 0 no note is made.
`tests/music-check.js` checks the mix, the moods and the slider, and saves a minute to listen to with
`WAV=<folder>`. `stats.js` is loaded with `data-board="off"`: play time only, no boards and no Ranked switch. In the
chase, eight seconds on foot with no usable car within 40 m brings one to the road (`spareCar` in `missions.js`),
and abandoned traffic cars go after ten seconds out of sight. `V.spawn` takes the road's height as its last argument
wherever a bridge or viaduct is above the land. `node e63334287a3deaa3/blacktie/tests/mission-check.js` checks both,
plus the coast road's hills and tunnel floors and stealth takedowns (about a minute); `jobs-check.js` beside it
plays every job to its end.

**The Locker** (`locker.js`, `../lockerkit.js`, `../shop/catalog/blacktie.js`): looks only, never power, and no
trace of it for anyone but the captains until its shop opens. 44 looks: suits, gun finishes, sunglasses and paints
for the Brezza Spider. The 14 numbered from 61 were earned by playing (six of them by extra goals and job medals)
until 24 December 2026; now they are in the drops like the rest, the goals and medals give no look, and `e` in the
save keeps what somebody had already earned. Saved in this browser as `blacktie:locker`
(`{ v, w: worn, like "s3f7g5c2", e: earned back then, c, n, q }`); an unknown look is drawn plain. Suits are drawn
in the agent's own shader by where each part sits on the picture (`REGIONS`), so **if the agent's body is rebuilt,
measure `REGIONS` again**. The game calls it from five one-line `if (RP.Locker)` hooks (`player.js` twice, `main.js`
twice, `missions.js` once).

**To open its shop: put `live: true` in `shop/catalog/blacktie.js`, then run
`node e63334287a3deaa3/shop/tools/server-data.js` and commit what it writes**; it only counts once payments are on.
Check with `node e63334287a3deaa3/blacktie/tests/locker-check.js` (about 25 seconds).
