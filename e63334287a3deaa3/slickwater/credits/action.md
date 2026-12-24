# Action: notes and credits

No outside models, pictures or sounds: every gun, tool and mark is made in code (`js/gunmodels.js`, `js/fx.js`); recordings come from the Sound part.

## WWII: Frontline or Agent 00X, which shoots better? (read from their code, December 2026)

**WWII: Frontline is better at the shot itself.** Every round kicks the gun on springs. The climb follows a side-to-side path you can learn, but each burst scales it at random and a slow wander is laid over it, so it is never the same twice. About 70% of the climb comes back 0.1 s after the last round and never undoes your own pull. Hot barrels smoke. Bolts are worked by hand.

**Agent 00X is better at hitting from over the shoulder.** The view snaps, slows and drifts onto a target; a near miss bends onto the body; the crosshair is the true cone of fire; rounds do not start behind a wall the muzzle pokes into; blind fire and shotguns are fair.

**Taken here:** 00X's aiming, whole. Frontline's recoil path, wander, give-back and barrel smoke. **Better than both:** the action moves (slide, pump, bolt, cylinder, tipping barrels), ammunition counts from the moment the magazine is in, empty guns lock open, the lock lets go after 2.25 s and flicks on after somebody falls.
**Still worse than Frontline:** hands. They reach for the magazine, but the fingers do not work the bolt or the shells.

### Compared again, part by part (December 2026)
Read from the code of all three; pictures only of our own hits (before and after, on one wall). Nobody has felt the three side by side with a mouse in the hand.

| | Agent 00X | WWII: Frontline | Here | Best |
|---|---|---|---|---|
| Recoil | climbs, then weaves on a sine; no way to learn it | a path to learn, scaled at random, 70% given back | Frontline's, with a path of its own for each gun | here and Frontline |
| Picture at the shot | shake, which also moved the aim | roll, hard short knock, view pushed back | the same three now; the aim never moves | Frontline and here |
| Sway | none | scope drifts with the breath, hold it for 4 s | now the same; less in cover, sneaking and on touch | Frontline and here |
| Spread | cone and bloom, crosshair shows it | cone and heat | cone and bloom, crosshair shows it, still first shot is true | 00X and here |
| Tracer | every round | one in three | now one in three for automatic guns | Frontline and here |
| Bodies | stops in the first | goes on through, wound and mark on the wall | now goes on through at 55% (rifles, never into a bystander) | Frontline |
| Hit on stone, wood, earth, metal, water | one puff and chips, and it all flies up | flash, jet, chips, puff that hangs, glow | now flash, jet, chips, puff, glow | Frontline by a little (chips by the scene's light) |
| Glass | burst | crack and glitter | cracks, then the pane falls out | here |
| Car | sparks | none to compare | dents, holes, windows, tyres | here |
| Marks | one hole for everything | one per surface, lit in the crater | one per surface, on moving cars too | even |
| Sound | made in code; late by distance, one tail a burst | made in code from layers, late by distance, dulled by it | recordings, late by distance, tail by street, park or room | here |
| Reload | by timer, one length | staged by hand, longer when empty | staged, shorter with a round in, counts once the magazine is in | Frontline for the hands, here for the rules |
| Hit reaction | flinch, stagger, thrown | by the part struck, with its own fall | flinch by direction, stagger, limp, gun shot from the hand | Frontline for the fall |
| Aim help | never holds you: looking away from somebody is as free as with the help off | little | 00X's newer set, plus a thumb's snap on Fire and a flick on after somebody falls | 00X and here |

**What Agent 00X should take:** (1) a bug: `js/fx.js`, `F.impact`, `ny = h.ny || 1` turns an upright wall's 0 into 1, so everything a wall throws off flies up it: `h.ny == null ? 1 : h.ny`; (2) recoil with a path (`WP.path`, `js/weapons.js`) in place of the sine; (3) `C.jolt` in place of `C.shake` at each shot, and `C.aimRay` from the look, not the drawn camera, so shake stops moving rounds; (4) the layered hits (`flash`, `jet`, `hang` in `js/fx.js`); (5) one tracer in three; (6) breath in the scope (`breathe`, `js/camera.js`); (7) marks by surface and panes that fall out (`js/scars.js`); (8) a shorter reload with a round still in.
**What WWII: Frontline should take:** (1) a reload counts only at its very end (`js/weapon.js`, `t >= rDur`): count it when the magazine is in, so one broken off after that keeps it (ours: `r.in`); (2) the tail of a shot by where you stand (street, open, room), not only the outdoor one; (3) panes that crack and then fall out.

## Fights (js/ai.js)
Own code, no outside material. How they think: one squad a side with a shared last-seen place; at most two or three may fire; a shout before the first
round and before any round from outside the picture; the first rounds miss, then the aim closes in while you stay in sight; cover and peeking spots come
from the city itself (`W.coverNear`), one goes round while another keeps you busy; nerve falls with friends down, wounds and no way out, and then they
give up (`g.out = 'yield'`) or run (`'run'`). Checked by `tests/fights-check.js` (`PART=front,back,nerve,quiet,fists,bot,look`).
What a plain bot with a rifle did there (three goes each): two guards 3/3, two guards and a Response 3/3, two Response and a Heavy 3/3, five at once 1/3 (one of the other two ran out of the minute, one was lost).

### Every mission's fights, played (`tests/mission-fights.js`, December 2026)
The test starts at each checkpoint where Bastion men stand, wakes all of them at once and plays with a Corsa 9, no vest, no partner and nothing to heal with: the worst
way it can go. `HAND=clumsy` turns half as fast and wobbles, `HOW=still` just stands there, `HOW=list` only looks whether anybody stands in a wall.
What it found, and what changed in `js/ai.js`:
- **Men inside houses.** Nine guards in three fights (Safe Deposit "fight" and "throw", Evidence "inside") stood in solid walls or in a parked car, and never came out: missions
  spread them along a straight line on the map. `seat` now puts them on the nearest open ground the street can be reached from, for every mission.
- **A fight over in four seconds.** One man down brought the hands of the other three up. While others stand beside him nobody gives up in the first ten seconds, or within
  five seconds of somebody else.
- **Squads that never fired.** All four in an alley hid where they couldn't shoot. At most half of a squad may do that now.
- The damage, the aim and the number who fire at once are as they were. Softer numbers were tried and taken out again: the fights were lost by a test that stopped firing, not by the guards.

## Without shooting (js/player.js, `tests/hands-check.js`)
Own code; the bag and the coin are made in js/gunmodels.js. On the Use button: tie somebody who gave up, take a gun from somebody within arm's reach (a Heavy
won't let go), throw down somebody off balance or after a dodge. A gun held on somebody for half a second from behind, or when they are hurt or unarmed, and
they may give up (their own nerve decides). Melee button while keeping low with nobody near: a whistle. Coins are thrown like a brick. Either brings only the
nearest one. `player.load` from 4 kg shows a bag on the back.

## Two people (js/switch.js, `tests/switch-check.js`)
Own code; the bodies are the People part's. Until now you always had Mara's body, whoever the save said you were. Saved in `two` (the one you are not) beside
`you`. Free to change outside missions (N, or the action `switch` once input.js has one); inside them only while the story allows it.

## What stays behind (js/scars.js, `tests/scars-check.js`)
Own code; the sixteen pictures of holes, cracks and scorch marks are worked out when the game loads, nothing is downloaded. Which pane a round hit is found with
the same sums the city's wall shader uses (js/city/facade.js, shopfront.js): if the windows change there, `RP.Scars.pane` must change with them.

## The river (js/shore.js, `tests/shore-check.js`, `tools/action/shore.py`)
Own code. The shore points and pier landings are made from `assets/city/map.png`; run the tool again when that picture changes.

## What each gun still needs from an animator
No new clips are being made for now. Today every gun shares one set of motions: the left hand is steered by sums (`js/chars.js`, "reloading: to the magazine well"),
the gun's own parts by `GM.pose` and `GM.work` (`js/gunmodels.js`), and the timing comes from `reload` in `js/weapons.js`. A new clip must fit that time, or be stretched to it.

| Gun | Seconds | Used now | Still needed |
|---|---|---|---|
| Corsa 9, Hush 22 | 1.5, 1.6 | hand to the grip, belt and back; a small kick | magazine reload with one round left, and one from empty that lets the slide go; draw and holster |
| Marrow .44 | 2.7 | the same hand path as a pistol with a magazine | swing the cylinder out, tip the cases, load, close; a heavy kick with both arms; cocking |
| Wren | 1.6 | pistol pose and path | reload under the grip; bracing for long bursts |
| Vespa SMG | 2.0 | rifle pose and path | reload with a charging handle at the end when empty |
| Tern Carbine, Gale AR | 2.3, 2.5 | rifle pose and path | reload with one left and from empty (bolt catch, charging handle), one set may serve both |
| Breaker Pump | 0.5 a shell | `shellLoad` for each shell | a start and an end to loading; the pump stroke seen in both arms |
| Twinbore Short | 2.1 | hand path only | break it open, two shells out, two in, snap shut |
| Longreach | 3.0 | rifle path, `boltCycle` | reload with the bolt open; a slower bolt with the cheek leaving the stock |
| Volt Stun Gun | 1.3 | pistol path | change the cartridge at the front |
| Things to throw | - | one `throw` for all | underarm for the coin and the smoke, a push for the door charge |

For all of them: turning on the spot with the sights up, walking backwards and sideways while aiming, leaning out of cover to each side, and going from running to aiming.

## Up to the roofs (js/escape.js)

The fire escapes the city draws are now real: Space or E at the foot of the drop ladder, up the stairs, the ladder to the roof, and all of it back down.
- On a ladder: forward and back climb, sprint is faster, sprint and back slides, Space lets go and pushes off. The gun is put away and comes back.
- Floors, stairs and rails are solid boxes, only for the ones within 26 m. Bullets and sight go through the rails. They are marked `live`, so guards don't plan ways or take cover there: nobody follows you up on foot yet.
- `js/city/fronts.js` is not touched: the places are read from what it drew. If its model changes (3.9 wide, 1.05 deep, 3.2 from floor to floor), change the numbers at the top of `escape.js`.
- Where the drawn ladder ends below the roof, `escape.js` draws the missing piece in the same paint.
- There is no climbing clip: hands and feet are put on the rungs by arm and leg IK over the standing pose. A real clip (ladder up, ladder down, stepping over the rail, stepping off at the top) would add the weight in the hips.
- `js/world.js`, one line (the lead's file): beside a higher roof the height picture starts before the wall does, and the player fell through the lower roof to the street.
- Tests: `tests/escape-check.js` (street, roof and back; `AT=x,z;x,z PER=2 PICS=1`), `tests/street-check.js` (jumps at everything between knee and arm's reach at random corners).
- The Village blocks draw theirs with `V.escape` (js/city/landmarks/villagekit.js). Those can't be climbed: their flights go back and forth in one strip and cut through each other, the floors have no holes, and no ladder leads to the roof. Drawn like `J.escape` and handed over with `RP.Escape.put`, they work.

## Over the roofs

- Sprint and Space at the edge of a roof: over the parapet and across to the next one, as far as a jump of 8.3 m/s goes (gaps of 3.5 m always, 5 m from close to the edge). `leap` in `js/player.js`.
- Space at a parapet with a deep drop behind it: onto it. It used to vault off the house.
- A shop's awning takes a fall and throws you off toward the street (`RP.Escape.cloth`). It doesn't sag yet.
- Test: `tests/roof-check.js` (`N` places, `V=1`).

## Cover in the street

- Q with nothing in arm's reach runs you to the nearest spot, up to 15 m away (`runToCover` in `js/player.js`). Pushing the stick another way, aiming, or Q again lets go. With somebody after you it only takes spots that shield you from them.
- With somebody after you, a wall between you and them beats the nearest wall.
- Anything solid in the street that is big enough to crouch behind counts as cover for guards too (`js/inside.js`, `W.coverNear`).
- Test: `tests/cover-check.js` (`SEED`, `IN`, `V=1`). At 20 random corners the nearest real cover is still further than four steps from about half the sides. That needs things at the corners (a mailbox, news boxes, a signal cabinet), which the streets place.

## The camera in narrow places

- Scaffold decks, awnings and canopies have no box; the camera keeps its own list of them (`hang`, `under` in `js/camera.js`), so it stays under them with you. The floors of fire escapes stop it too.
- A car's roof or a low wall between the camera and your chest lifts the view up to 0.85 m (not while aiming or in cover).
- With your back to a wall the camera comes in over your shoulder and you leave the picture.
- Test: `tests/tight-check.js` draws every view with you and without, and counts the pixels that are you.

## Against Agent 00X once more (December 2026)

Agent 00X had moved on since its aiming was taken over. Only two differences were left where its code is better. The third is animation and waits for the new skills; nothing was made up to fill the list.

| | Before, here | Agent 00X | Now, here |
|---|---|---|---|
| Aim help | looking away from somebody 6 to 18 m off turned the view only 10 to 76% as far as your hand asked; with the hand still, the view crept 1.3 to 1.6 degrees a second toward them | any look of your own is left alone (`AA`, `toward`, `_aaLeft`, `aimAt` with a cap) | mouse and pad: 100% at every distance and speed; thumb: 91 to 95%, a very slow creep 40 to 53%; 0 degrees at rest |
| Rounds that bend | to somebody 0.6 m from the crosshair at 12 m, with a mouse | in metres from the body's middle line: 0.32 mouse, 0.45 pad, 0.5 thumb | 0.32, 0.45, and 0.7 for a thumb (0.95 from the hip) |
| Reload and sprint | holding Sprint threw every reload away; an empty gun stayed empty after a run | the last one asked for wins: a reload slows a run to a jog, a new press of Sprint breaks it off, an empty gun carries on after the run (`sprintNew`, `reloadDue`, `stopReload`) | the same |
| Pistol carried ready | arm hangs | both hands at the chest (`readyPistol`) | not taken: it is motion, and belongs to People |

**The other way:** Agent 00X still lacks two things of ours that sit on top of its aim help. By touch, pressing Fire close to somebody brings the sights onto them for 0.12 s (`C.snapT`); and for 0.75 s after somebody falls a quick look to one side goes on to the next (`C.flickT`).

- Test: `tests/aim-check.js` (`V=1` prints every movement), after Agent 00X's own. The old `camera.js` fails four of its lines.
- **Its touch help does not survive a real thumb, and Agent 00X should look at that.** Taken over as it was, a thumb that shakes and sees things 0.3 s late (`tests/thumb-check.js`) put about 16% of its aimed rounds on somebody, against 79% before, and won one fight of four in 20 s. Every tremble counted as "moving off", which shuts the help out for 0.6 s; Agent 00X's own check only moves cleanly. Here a thumb has moved off only when it has pulled 0.045 rad away within about a quarter of a second, counted from its last move toward the target (`leaving`, `_net` in `js/camera.js`). Eight fights each: aimed 60% on target and all won (the old, sticky help 71%, all won); from the hip 39% and six won (old 44%, six won).

**A push through a wall** (`js/world.js`, `W.move`): when something solid loaded in on top of you, you were pushed out by its shortest side, even if that was the house wall behind it. Now by the nearest side with room to stand.

## A controller

- `tests/pad-check.js`: a made-up pad with real button numbers and an imprecise thumb (0.25 s late, shaking). 16 fights against two sentries, all won: 3.9 s and 59% on target aimed, 4.1 s and 56% from the hip.
- A stick pushed half way crawled at 0.55 m/s and jumped to nearly 3 at eight tenths: the push was counted twice. Now one curve (`pace` in `js/player.js`): 1.05, 1.3, 1.7, 2.8, 3.9 m/s at 0.3, 0.45, 0.6, 0.8 and all the way. The same for the thumb's stick on a phone and while aiming or sneaking; keys are as they were. Agent 00X has the same double count.
- **Getting into a car did nothing on a pad and on a phone.** The prompt said Drive, but only F was listened to on foot. Now their one button for everything does it, after things on the ground and things to use, in the order of the prompt (`P.step` in `js/player.js`). A locked car at the kerb is still picked by holding it; breaking its window (F) has no button of its own there yet.
- `tests/long-play.js` (`DEV=pad|touch MIN=20 SEED=1`): goes round ten quarters with only that device's own controls. 32 rounds of one to one and a half minutes on the two devices: never hung on foot, no errors. It is a simulator: nobody has held a real pad or phone.

## What beats a thumb (`tests/thumb-fights.js`)
Real fights by touch with damage on: three guards awake, five streets, standing still or using cover, 60 fights a version (Low, simulated thumb).

| | won | died | nobody won in 45 s |
|---|---|---|---|
| before | 32 | 7 | 21 |
| aim help sees heads | 42 | 3 | 15 |

- **The cause was the aim help, not the thumb.** It only knew somebody whose chest showed. A guard behind a parked car shows his head, so the help let go of him just where most fights are. Now it takes the chest, or the head when that is all there is, with a smaller catch (`shows`, `targets` and `C.magnet` in camera.js). **Agent 00X has the same gap** (its camera.js, `targets` and the magnet).
- **Tried and taken out again:** guards who fight nearer (each gun with a distance it likes, and standing up to fire when no cover near them has a clear line). Same streets, same aim help, 48 fights each: 28 won and 10 died with the guards as they are, 18 and 19 with the change. It also cost them cover (57% of a fight down to 50%). Guards still go back from car to car and shoot from 30 m and more now and then; whoever takes that up again should measure it with this test first.
- Try several streets, and many rounds. On one street alone that change looked like 8 of 8 against 1 of 8. In fights-check a small loss of cover looked like chance until it had run eight times.
- In Hell's Kitchen (-551,462) the simulated player dies in cover in 5 to 7 of 8 fights with either version: what stands there doesn't shield from guards 10 m away.

Corners where nothing gives cover within four steps on three sides or more (`tests/cover-check.js`), for Streets: Hell's Kitchen -840,486 (nothing at all: Q finds no cover from any side), Lower East Side 749,2633, Chelsea -807,1205, Upper West Side -814,-1918.

## Glass in rooms (js/scars.js `roomPane`, `K.open`; js/combat.js `flight`; `tests/panes-check.js`)
- Windows, partitions and door panes in a room crack, go on the third round (or one heavy and one more), and let the next round through, for guards too. Teeth stay round the frame, except on a door, which swings. The glass is whole again when the room is next loaded. Mirrors and cooler doors that are not glass quads stay; the cases of js/rooms/rob.js break as before.
- What hangs on a pane goes with it (`strip`): the deli's posters and its OPEN and COLD, the diner's OPEN, notices on a door. Papers count within 3 cm of the glass, what glows within 10; frames, lock plates and the lamp in a jeweller's case stay, and so do the goods. The search is spread over a few pictures (up to 1.7 ms each on Low). `tests/hung-check.js`.
- The hole is for rounds only: nobody climbs through yet.
- The event is `broke` with kind `pane`, not `glass`: js/rooms/auction.js takes any `glass` for the gull's case.
- In the diner only 3 of 11 windows let a round through since the hand-made houses of the Lower East Side came in: `le13` has a solid wall right behind them (js/city/landmarks/lowereast.js; the same with `le208` at the loan office and `le140` at the garage). Nothing to mend here: when that wall opens for the room, the check passes again.
- `tests/thumb-check.js` still fails now and then (2 of 8 runs): one aimed fight in eight can take 17 to 20 seconds, when the second sentry stays behind something.

## Somebody follows you up (js/escape.js `E.follow`, js/ai.js; `tests/follow-check.js`)
- A guard with a gun who knows where you went climbs after you: ladder, stairs, roof ladder, over the roofs and the walls between houses (up to 2.2 m). Two at most on one fire escape. Slower than you everywhere: 1.15 m/s on a ladder (you 1.55), 3.7 on a roof. He lets go when you are over two houses and 18 m ahead, out of sight for 8 seconds, or down again, and climbs back. Killed on the ladder, he falls.
- Not yet: City Patrol (js/police.js is not this part's file), guards with a bat, heavies. A guard doesn't jump the gap between two houses. He slides along his way at even speed: on the stairs his feet are not on the steps, and stepping over the rail and the roof's edge uses the player's `climb` and `mantle` clips. No new clips made. For the new skills: walking up stairs, getting on and off a ladder.
- Space at the edge of a roof could drop you into a narrow shaft with another wall behind it: player.js looks at the ground under both feet now (`deep`).
- `tests/roof-check.js` has new places (the old ones are hand-made houses now, unknown to `RP.City.height`), no longer counts runs that something on the roof stopped, nor falls onto a ledge instead of an awning.

## Guards in rooms: no cover they can't walk to (js/inside.js `X.area`, js/ai.js `pickCover`, `elbow`)
- Each room's floor is split into areas that hang together (`reg`, made once with the grid). A guard only takes cover in the area he stands in: he used to pick the clerk's side of a counter that has no way in, lean on the customers' side of it and never fire.
- Two don't take spots less than 0.8 m apart any more (both sides of one door frame); they pushed each other out of it.
- `tests/inside-check.js`, jewel shop, 25 s against three: one of them fired 18-20 rounds before; now 6, 19 and 15.

## A house's ledge through a room's floor (one line in js/rooms.js `houses`, Rooms' file; `tests/slab-check.js`)
- The hand-made front of 35th Street's precinct (`wpub`, landmarks/midwest11.js) has ledges that are solid across the whole house. One ran through the squad room 30 cm above its floor: whoever stood upstairs was pushed out into the street within a second, and the officers, with no floor to walk on, fell to the street when they noticed you. A room now switches such ledges off while it is in.
- `tests/slab-check.js` looks for that in every room and stands on every floor for two seconds. Only the precinct had it.

## The first time (`tests/first-check.js`)
- Every gun taken out and fired, a hit, a ragdoll, a burning car, explosions, everything thrown, once each: 4 shaders are built at that moment, on Low and on Medium, none of them a gun's or an effect's. So there is no warm-up behind the loading screen, and none is needed. The test fails above 6.

## City Patrol up the fire escapes (`js/escape.js` `E.cop`, `tests/patrol-up-check.js`)
- `js/police.js` calls `RP.Escape.cop(c, p, dt, UP)` first in an officer's step and hands over its own walk, draw, shoot, armed and say. True means the step is done. Two climb with one or two stars, three from three stars on; the others stand at the foot of the ladder and along the house.
- They shoot only when they would in the street. Otherwise they run up to you, and standing still next to one on a roof is an arrest. They let you go by the guards' rules, call it out on the radio, climb down and go back to their car.
- From three stars on they try a gap of up to about 2.5 m, in about one of three times. A hit on the ladder makes them fall; they are knocked out as in the street.
- Not there: a post at the house's street door (nothing in the game says where a door leads to the roof, so they stand along the front); a helicopter before level 5; voices for the three new radio lines (subtitles only until Sound records them).
- Movement still missing: hands on the rungs come from `E.pose`, but the step from the ladder over the edge borrows `mantle`.

## Stuck with City Patrol behind you (`tests/stuck-check.js`)
- A driver who hits a house, hesitates 0.8 to 2 s, then goes back and forth: before, 6 of 7 were arrested, some already 15 m away. Now none of 6. Whoever just sits there is still arrested, after 7.6 s.
- In `js/police.js`: an officer at a car door needs 3 s (`A.door`; on foot still 1.35), and only a third as fast while you are on the pedals. Officers get out after 1.2 s next to a stopped car, not 0.4.
- A locked car: "Hit" at its door breaks the window (`stepMelee` in `js/player.js`, `tests/window-check.js`), so a pad and a phone have the quick way in that F is on a keyboard. A hint says so, twice at most.
- Safe Deposit from start to end (Low, December 2026): the arrests were the test driver's own manners. `K.drive` waits 5 s behind a queue at a light, with an officer at the door. Told to wait 1 s when City Patrol is after it, it got away 2 of 2 times from the last checkpoint and played the whole mission through, with two wrecked cars and no arrest. The second wreck: the last step began with the car at 9 of 100 after a long drive and shots while getting in.

## What goes with a broken pane (js/scars.js `beside`, `hung`, `tell`; `goneAt` in js/city/shopfront.js)
- The papers, letters, OPEN tubes and boards in a shop window are painted into the wall's shader, so they stayed when the glass went. The wall now gets twelve of the panes that broke, those nearest the camera (`uGone`), and leaves all of that out there, and the mirror with it. The goods stay: they stand behind the glass. With more than twelve broken in one place, the thirteenth nearest and beyond show their papers until you come closer (`PART=many`: 16 broken, the first is still bare; when it was the last twelve, it was not).
- A shop with one big pane used to break across its own door. Now a pane ends at the door: left, right, or the light over it.
- SoHo's shop windows (the panes of js/city/shops.js, also in many hand-made houses) were stone to a bullet: no pane was ever found there. Now 148 of 148 tried on Greene Street are glass, crack and go.
- Test: `PART=glass,many,iron tests/scars-check.js`.

## A chase that ends in the river (`js/police.js` `harbor`, `eyes`, `X.nab`; `js/shore.js`; `tests/swim-check.js`)
- Before: jump in, tread water, and City Patrol was gone after 42 to 56 s, every time, with no boat. Now, from two stars on, a patrol boat comes after 10 s in the water. It arrests whoever lets it lie within 6.5 m for 2.5 s, and says so first: "Get ashore, or they'll haul you in!"
- Played: treading water, arrested after 28 to 43 s; swimming on along the shore, after 38 to 46 s; ashore in time, free of the boat. At one star no boat comes.
- Drifting past the limit with City Patrol after you ends in an arrest, not in a free lift to dry land. Without them the harbour launch still sets you ashore.
- Not good yet: officers on the shore don't come down to the water's edge to wait for a swimmer.

## Shoot-outs in known places (`tests/places-check.js`)
Five guards at 12 to 24 m, once hiding, once shooting with a mouse-like aim. Numbers from Low.
- **The High Line**: its deck didn't tell the walking grid that people stand on it, so guards up there planned their way along the street nine metres below, and there was no cover at all. One word in `js/city/landmarks/uptown.js` (`deck: true`): 44 places for cover, guards use them for two thirds of the fight.
- **Piers under every raised road** (Park Avenue at Grand Central, the West Side, the FDR; `legs` in `js/city/bridges.js`) were painted air: you walked and shot through them. Now solid, except where one stands in a lane.
- **Cover** (`js/inside.js`): what is taller than 3.5 m or up to 16 m long and isn't a house counts too: monuments, piers, the red steps. Times Square: nearest cover from 13 to 16 m down to 3 to 6.
- **Washington Square**: the plaza is as open as the real one, the nearest cover 17 to 22 m away. A fight there starts badly for whoever stands in the middle.
- SoHo and Mott Street: parked cars, cover within 3 m on every side. A player who hides behind one car and never moves loses 180 to 280 health in 25 s there, because guards come round it.
- Grand Central's main hall can't be entered, and the closed station and the whispering arch are only there in their missions.

## What is worth carrying to the other two games (read again from their newest code, late December 2026)
Smallest first in each list. Nothing in either game was changed. "Checked" means read in their code today, not played.

**Already there, take it off the older lists above.** Agent 00X now shows one tracer in three of your own (`F.tracer`), keeps the rounds of a reload broken off after the magazine is in (`stopReload`), and pushes the view back at a shot (`C.punch`).

### To Agent 00X (`blacktie/js/`)
| | What | Where there | Ours to copy | Size |
|---|---|---|---|---|
| 1 | Hits on an upright wall fly upward: `h.ny \|\| 1` turns a wall's 0 into 1 | `fx.js` `F.impact`, first line | `h.ny == null ? 1 : h.ny` | one word |
| 2 | A stick or thumb pushed part way crawls: the push picks walk or jog and then multiplies it again (`target *= ... * mag`) | `player.js` `stepMove` (three lines from `var target`) | `pace` in `player.js` | 5 lines |
| 3 | The aim help lets go of a guard who shows only his head over cover | `camera.js` `targets` and `C.magnet` | `shows`, `targets`, `C.magnet` | 10 lines |
| 4 | A trembling thumb counts as moving off, which shuts the aim help out | `camera.js`, the touch part of the assist | `leaving`, `_net` | 10 lines |
| 5 | The shake at a shot turns the camera, and rounds go where the camera points (`C.aimRay`), so shake moves rounds | `camera.js` `C.aimRay`; `player.js` `shoot` (`C.shake`) | `C.aimRay` (from the look), `C.jolt` | 20 lines, run its aim test after |
| 6 | Reloading takes as long with a round still in as from empty | `player.js` `startReload` | `r.empty` in `stepReload` | 5 lines |
| 7 | Sideways recoil is a sine with a random start each burst, so its way can't be learnt | `player.js` `shoot`, `var side` | `WP.path` in `weapons.js` | one function and a number for each gun |
| 8 | One hole for every surface | `fx.js` `F.decal` | `js/scars.js`, `js/tex.js` | large |
| 9 | Panes that crack, then fall | `fx.js` `F.glassBurst` | `js/scars.js` | large, and only where its walls have panes |

Numbers 1 to 4 are clear mistakes and the best value. In our measured fights, number 3 alone took a thumb from 32 to 42 wins of 60.

### To WWII: Frontline (`ironveil/js/`)
| | What | Where there | Ours to copy | Size |
|---|---|---|---|---|
| 1 | A reload counts only at its very end; broken off just before, everything is lost | `weapon.js`, `if (t >= rDur)` | `r.in` in `stepReload` (`player.js`) | 3 lines |
| 2 | Every shot has the outdoor tail, indoors too | `audio.js`, the gunshot recipes (tail baked into the sound) | `SPACE`, `tail` in `audio.js` | medium: the tail must come out of the recipe first |
| 3 | A pane takes marks but never falls | `fx.js`, style 5 (glass) | `js/scars.js` | large |

Frontline has little to gain from us in how it shoots. It is still the better one at recoil you feel, hands and falls.

### And the other way: what we took this time
- **An empty gun brings up a loaded one** (Agent 00X, `loaded`, `spent`). Ours clicked for as long as you pulled. Here with one difference: a quiet gun is followed by another quiet one, or none, until somebody shoots at you. Test: `PART=empty tests/guns-check.js`.
- Not taken: Frontline's hands on bolt and shells, Agent 00X's `readyPistol`. Both are motion, which is on hold.

## The first time, once more (`tests/first-check.js`, Medium, December 2026)
Seven shaders were built in the middle of a fight. Two were the skid marks (made at the first skid; now made at the start: one word in `js/skids.js`), one the ring under a thing on the ground (`js/items.js`, one hidden ring from the start). What is left, two to four a run, are houses and street things that arrive while the test runs. The test now also says which part of the city a shader belongs to.

## Held down, and taken elsewhere (`tests/thumb-fights.js`, `tests/jump-check.js`, December 2026)
**A guard held down for good.** Every near miss makes a guard duck again, so whoever kept firing at the same van held the last one behind it for ever and nothing came of it. After five seconds held down a guard now breaks out to other cover, closer and never further off; the last one alone comes round your side (`js/ai.js`, `pinT`, `press`). By thumb on Low, 8 fights with three guards at each of four places: before 15 of 32 won, 7 lost, 10 without a winner in 45 s; now 19, 4 and 9. That is a little better and may be chance. On Medium, 5 at each of three places: 11 of 15 won, 3 lost, 1 without a winner.

**Taken elsewhere while aiming from cover.** Whoever was aiming from cover when the game put them down somewhere else (a ride by phone, the other lead, a jump in the story) was pulled back to the old cover a moment later, 3 km across the city. `RP.Player.loose(p)` lets go of everything first; `Game.go` calls it. `tests/jump-check.js` fails without it and passes with it.

**What earlier thumb results are worth.** Until now the test itself had three faults: on the High Line it fought in the street below, it began before the walking grid was ready, and the bug above left the "Washington Square" fights in Times Square. It also never turned round to whoever was hitting it. All four are mended; thumb results from before this section don't count for those places.

**Still open.** On the High Line round -877,1650 there is nothing to hide behind: railings along the sides, benches 40 cm high. Guards stand in the open there because there is nothing else.

## One floor up was out of the world (`tests/roofdoor-check.js`, December 2026)
In the precinct (Evidence, `inside`) you begin on the stair to the roof door. That second flight was missing from the room's list (`flights` in `js/rooms/precinct.js`), so nobody but the player knew a way up: the guards crowded on the spot right under you, searched there and went back to doing nothing with you in plain view above them. Now they know the way and fire up the stairs from its foot. The careful bot won 6 of 11 goes before (22 to 50 s) and 4 of 4 after, in 8 to 10 s and without a scratch: it looks down on them. That is likely too easy now.

## The Quiet Room's front door: no fight that hangs (`tests/mission-fights.js`)
- `uplift` and `upfront` had ended with guards left. They are one fight: the test doesn't set this mission's plan, so asking for `uplift` (a ride in an elevator, no fight) starts at the front door too.
- 18 goes on Low with up to 120 or 180 s: 14 won, 1 lost, 3 without an end. Two of those were traced or read at the end: the test's player had fired all its rounds and has no second gun, or kept backing off at half health until it stood 60 m away. The guards were changing cover, flanking and firing all the while. Nothing changed in the game.
- The test kept hold of the lead it began with; this mission swaps to the other one. It asks again now.

## The guns once more, read and looked at (`tests/guns-check.js`, `tests/hits-look.js`, December 2026)
- Numbers on Low: every gun at its own rate, the first aimed round where you look, about 30% of the kick given back, the sideways way of the automatics learnable.
- Reload with a round left in: 1.98 s against 2.32 s (Tern), the same 14% for every gun with a magazine; the pump gun takes only the shells it lacks (0.52 s for one). Never more than a full magazine: no extra round for the one in the chamber.
- Looked at on Medium: brick (puff, hole), shop window (falls out, teeth stay), car sheet (sparks, dents, holes), a guard (head back, gun falls, no blood). Sparks were 3 cm wide lozenges from close by; now thin streaks whose width goes by how far off they are. **Agent 00X and WWII: Frontline:** not looked at for the same fault.
- Street and room each play their own echo (`tail.*.open`, `tail.*.room`). Read from what the game asks for, nobody has listened.
- By thumb at (897,212), 10 fights a row on Low: two and three guards 40 of 40 won; four 17 of 20 (2 lost); five 12 of 20 (3 lost, 5 without a winner in 45 s).
- `Ow! Ow!` is now `That hurt!` (*¡Eso dolió!*): Sound has to record it.
