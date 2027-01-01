# WWII: Ironwing

`e63334287a3deaa3/ironwing/` · [All notes](../../README.md)

WWII: Ironwing (formerly Ironwing; **open to everyone since January 2027**; Back Room folder; the display name lives in ONE
constant, `IW.GAME_NAME` in `js/core.js`), the air entry in the WWII: Frontline war series: a single-player story
campaign of ten missions over the sea and the islands, in a carrier fighter and later a jet, flown from a
third-person chase camera (three.js r187 with the r128 compatibility layer from `/lib/three/`, plus `../autores.js`;
Web Audio; no Firebase, nothing online).

**Open to everyone** (January 2027): `window.IW_PREVIEW = false` at the top of `index.html`. Players find it by its card
at the end of Shooters, its phone row, the typed addresses `/ironwing` and `/wwii-ironwing`, its Games page
(`play/wwii-ironwing/`, from `play/games.json`) and search engines. Setting `IW_PREVIEW` to true takes it back to a
private preview: the page then says "Not available yet" and loads none of the game unless the browser holds
`ironwing:preview` = `1` (the admin page's button for that is gone, so set the key by hand). The unlock order applies
either way (see Campaign; `?unlock` opens every mission for testing).

**No leaderboard, on purpose:** opening the game turns on play-time counting (`stats.js`), with `data-board="off"`, so
there is no Leaderboard button or Ranked switch. The whole game runs in the browser, so any score it sent could be made
up. Medals, ranks and best times are the player's own, kept in their own save.

**Missions** (`js/missions/`, registered as data with `IW.missions.register({id, num, title, kind, line, mood, sky,
aircraft, briefing, loadout: {bombs, rockets}, build(M, data), setup(M, cp, data), step(M, dt), medals})`, the same
shape as WWII: Frontline'; `sky` lays a mission's own changes over its mood, `aircraft: 'jet'` puts you in the
Whistler, and `step` is an optional hook run every simulation step): 0 **Flight School** (training: catapult launch
from the carrier Resolute, five ring gates on a course that bends back towards the ship, four target drones, a
practice raft to bomb, land back aboard: the rings are set out from the ship as she is at take-off (`GATES`), drones
and raft near where she is by then, so the way home is never more than 1.5 km), 1 **Dawn Strike** (carrier strike:
sink two destroyers of a flotilla steaming east, a cruiser for the bonus, fighters overhead; it does not wait for
somebody who stays on the deck: the radio asks after 60 s and again after 150, and after four minutes the attack has
gone in without you), 2 **Hold the Atoll** (base defence: scramble from Kestrel Field and break up three raids of
level and dive bombers with escorts, which come in at 1,000 to 1,400 m because that is as high as a Kestrel can be
by the time they are near: she needs about 90 s from the runway to 1,000 m and 135 s to 1,900 m; on Recruit and
Regular the first raid is three bombers from 14.1 km out, on Veteran four from 12, which is 25 s less (`FIRST`,
`RAIDS`), and Regular's fighters there have an aim of their own (`regular`), set so that a scripted pilot who aims
like a person holds the field about eight tries in ten and mostly breaks up one raid or two; a scout circles the
field first, and shot down in time he takes 40% off what the first raid costs; the last escort of each raid flies
ahead of it to meet you (`sent`; on Regular one more than the escort in the third), so that the minute a raid takes
to come is not empty; the base is lost under 35% integrity), 3 **Long Reach** (bomber escort: four of our Heron
bombers go from Kestrel Field for the stores on Tern Rock; fighters come for them twice on the way in, the second
time in two halves and sooner if the first lot is beaten early, and meet them head on on the way out, and flak waits
over the target; fewer than two Herons bombing fails the strike, and so does reaching the end without having fired
once since this start, "You left it to your wingmen.", with a word from Hale on the way; the results say how many of
the four came home, and three are enough for the goal), 4 **Fleet Shield** (fleet defence: torpedo bombers low from
the east, dive bombers out of the clouds in the west, then both; between two attacks a scout goes round the ship,
two and a half kilometres or so from you and as far as that allows over to the side the next attack comes from: shot
down in time he takes 40% off what it costs, as in Hold the Atoll (`M.scout`, for both); keep the Resolute afloat;
on Regular the last attack has one fighter more, each of them a little less good, set so that a scripted pilot who
aims like a person wins between six and seven and a half tries in ten: 10 of 16), 5 **Fire on Kalder Reef** (base
attack at sunset: fuel tanks, radar mast and heavy flak, fighters scrambling from the runway, a first sight of the
enemy's Wraith jets, which look and leave, then home to land), 6 **Black Water** (night strike: find two blacked-out
fleet tankers and their destroyers by moonlight and sink both; a burning tanker brings night fighters), 7
**Thunderhead** (escorting the jets: four unarmed Whistler jets are ferried to Kestrel Field under a line of
thunderstorms, about three minutes of flying, through three attacks set by the clock, the last with Wraiths in it,
and past one or two fighters waiting over the runway; an attack has one fighter less below Veteran; two of the four
must land, then you do; the list says so from the start, each one lost is told with what that leaves, and more than
2.6 km from them the screen says BACK TO THE JETS), 8 **The Narrows** (flown in the Whistler: up the fjord that cuts
Skarn Island, under a 430 m radar ceiling, to destroy two radar masts; more than about 2.5 s above the ceiling wakes
the guns on the rim, scrambles the Wraiths early and shows the order to stay under it as failed; a first pass that
leaves a mast standing is followed on the radio by how to come round for the next, and from there on the failed
screen's tip for flying into the ground is about that dive (`ridge` in `js/debrief.js`); then out past them, one of
the Wraiths coming head on; the height on the dial is the height above the sea there, with the ceiling beside it,
`M.ceil`), 9 **Last Light** (the finale, in the Whistler: clear the enemy carrier Hadrun's fighters ahead of six
Herons, sink her before dark, land on the Resolute). A mission's `id` is what saves key on and never changes; `num`
only orders the list (Fleet Shield and Kalder Reef moved from 3 and 4 to 4 and 5 when the campaign grew from five
missions to ten). The script API is `M.obj/done/lose/isDone/when/after/say/checkpoint/fail/complete`; **PULL UP** on
the screen is `P.pullUp()` in `js/flight.js`: the path a hand that starts 1.6 s from now and pulls with 60% of the
wing would fly, against the sea and the land ahead (level, only a hillside in the way counts), so it comes early
enough to be saved by it from a dive at 600 to 1,000 km/h among the mountains (`tests/play.js helper`); `M.ship()`
and `M.structure()` spawn things that stay destroyed when a checkpoint is restored (each has a `uid`, and the
checkpoint keeps the list of uids destroyed so far); `M.bandits({n, pos, toward, kind, tag, hunt, skill})` spawns a
flight of enemy fighters or jets, `M.ward(list, title, need)` puts the aircraft you must keep alive on the HUD, each
with what is left of it (on a phone a pip that empties; it blinks red while he is being hit) and under them how many
it takes (`need`), `M.alert` shows a mission's own warning (the radar ceiling), and a radio line said during `setup`
is held and said when play begins (`M.opening`), so a film can come first; `M.behind(say)` is for a mission with
something to escort: when what you escort has flown on without you and nobody is near, one of the fighters round it
comes back to meet you, `M.lull(fit, rest, fn)` is the pause before the next attack (short if you are sound and have
rounds, longer if not), `M.site` puts what you defend on the HUD (`{title, short, left(), floor, parts}`: how much
is left of it, where it is lost, and a pip for each building), `plus: {text, ok}` is one more way to a bronze,
`verdict()` gives the results screen its own closing words, and `again()` is where a mission begins after you failed
it; three medal goals give gold, silver or bronze. To add a mission, copy one in `js/missions/`, give it the next
`num`, add its `<script>` line to the loader list at the bottom of `index.html`, and give it a chapter in
`js/story.js` and a film in `js/films.js`.

**Campaign** (the progression is WWII: Frontline'): one connected story. A mission opens when the one before it is
done (`IW.unlocked` in `js/core.js`: Flight School and Dawn Strike are open from the start, a finished mission stays
open, `?unlock` opens everything). The title screen shows the mission you are on with ten pips and one main button
(Deploy, Continue from a checkpoint, or Flight plan once everything is flown; `IW.missions.pick()` chooses the
checkpoint's mission, else the one last started if it is still to do, else the one after the furthest finished), and
under the pips one total: "17 of 30 medal goals" (bronze 1, silver 2, gold 3 for each mission's best medal, so
nothing new is saved) with the name you go by, which rises with it from Cadet to Ace of the Kalder Sea (`RANKS`,
`UI.goals()` in `js/menus.js`; words only: nothing is unlocked or sold by it), also on the results, which say when
it changes. Back in a mission's orders goes to where you came from, the title or the flight plan; the flight plan
lists every mission as Done with its medal and your best score at the difficulty chosen, Next, Ready or Locked, with
Scramble at the foot, and each of the three difficulty buttons says in one line what it changes; the results screen
shows the score, the story's next paragraph and leads to the next briefing (after the finale, to the story).

**The end screens** (`js/debrief.js`): a failed mission says what brought you down (`IW.debrief.hit` keeps who hit
you in the last 25 seconds: a fighter, a Wraith, a bomber's gunner, a ship's or a ground gun's flak or light guns;
else the sea, the ground, a bad landing, or what you were guarding) and gives one piece of advice (`TIPS`, by cause
and then by mission, `*` for the rest; out of rounds, badly hurt with a deck near, a landing that came up short and
torpedoes in the ship have their own). A won one adds up a **score** line by line: 100 an aircraft or a target on
the ground, 300 a ship, 500 each of the three goals, 1,000 less 10 for every point of damage, and 2 for every second
under the mission's `par` (none in Long Reach and Thunderhead, whose pace is not yours).

**Scramble** (`js/missions/scramble.js`, `endless: true`, so only in `IW.missions.byId`, never in `list` and never
the mission you are on) opens when Hold the Atoll or Fleet Shield is won (its own `open()`), on the title screen and
in the flight plan: waves without end over the Resolute in a Kestrel, two waves of fighters, dive bombers after the
ship in the third, torpedo bombers in the fourth, Wraiths in the fifth (gone after 55 s, a Kestrel cannot hold
them), from the eighth all of them, one aircraft more a wave up to 15; from the fourth wave the enemy also aims,
turns and hits better each time, and from the seventh and the eleventh one more comes for you at once (`better()`,
kept in `M.row`, which `IW.diff()` uses first), so that even Recruit ends (an attack you met costs the ship 13% if
all of it drops, `COST`): the scripted pilot reached wave 11 on Recruit (31 minutes), 7 on Regular (17) and 4 on
Veteran (8), the middle of eight goes each. The first wave is there after five seconds; between waves a quarter of a
minute while you are flying with a sound aircraft and rounds to spare, half a minute if not, to land and rearm; the
ship mends 5%, and for a wingman you lost one of those who have not flown yet joins you, or else he comes back
himself, picked up from the sea (`reserves()`). A wave whose last jets simply went home is called over, not beaten.
No checkpoint, no medals, always from the deck; it ends with you or the ship, or when you give up, and `M.bank()`
keeps the best wave and score (500 a wave, 250 more if nothing touched the ship, 100 an aircraft).

**The story so far** (`js/story.js`: a prologue and, for each mission, a `before` and an `after` paragraph) shows
the prologue, both paragraphs of every finished mission and the `before` of the current one; its **Reset the story**
button takes two presses (the first lights it for four seconds) and erases progress, the films seen and the
checkpoint, keeping settings and difficulty (`IW.resetStory`). Launch, Watch the film and Restart leave the checkpoint
you had alone: it goes when the mission is won, when that flight reaches one of its own, or with Reset the story.

**Films** (`js/cine.js` plays them, `js/films.js` holds one per mission): a mission opens with a short film the
first time it is started from its beginning, and again from the briefing's Watch the film button: a chart of the
Kalder Sea drawn on a 2D canvas (invented islands, the campaign's places, the leg ahead drawing itself, a mark where
something waits; a phone on its side gets a window on the part of the sheet the leg crosses), then a shot of the
mission's own world between two black bars with the narrator's lines under it, then a move that ends at the game's
own camera behind your aircraft, so play begins without a cut. During a film the world is alive but the mission's
clock and script wait (`filmStep` in `js/main.js` steps aircraft, ships and effects but not `M.step`; under the
chart nothing is stepped or drawn), and your aircraft holds its deck or flies itself straight and level (`P.hold` in
`js/flight.js`). A film is about 14 seconds with one line a shot (owner's wish, December 2026: less story, and one key
to skip it). **Skip** with the button, or one press of Space, Enter or Esc (not in the first half second): the film goes to
one dark slide with the chart's heading, the chart's line and one more shot's line (the second shot, or the one the film's
`say` names); the same press, or a few seconds, begins play. `tests/play.js skip` checks it. `?cine` plays the film on every start and `?nocine` never; under `?test` films are off unless `?cine` is
given. A shot is data (`at`, `cam`, `look`, `fov`, `slug`, `cap`, `chart`, `toPlayer`; the comment at the top of
`js/cine.js` describes each).

**Flight model** (`js/flight.js`; two player aircraft: the Kestrel, every number in `IW.TUNING.fighter` with its
unit, and the Whistler jet of the last two missions, `IW.TUNING.jet`, which is the fighter's numbers with some
changed: slow off the mark because its engine takes time to spool, thrust that holds up with speed where a
propeller's fades, about 235 m/s flat out against the Kestrel's 146, wider turns, a nose wheel, and a g limit of 8
that the stick eases off at; `P.create(kind)` picks one from the mission's `aircraft`): lift from angle of attack
with a stall, parasite and induced drag plus gear and flaps, side force from sideslip, propeller thrust that fades
with speed, gravity; the stick commands rotation rates scaled by airspeed, the nose weathervanes into the airflow,
and an auto-trim makes a centred stick hold level flight at any speed. With a mouse the default is **mouse aim**:
the camera points where you want to go and an instructor flies the stick toward it (banking for sideways errors,
keeping the wing under `aoaLimit`, leading a circle that moves, holding height in a hard turn, and pulling out by
itself at the last safe moment before the sea or a hillside, `mustPull()`, except on final: gear down, lined up on a
friendly deck or runway and with the aim on it, he flies the path down to the touchdown spot, `P.finalDeck()`);
Settings can switch to direct (mouse moves the stick). With the mouse still for three seconds, the arrows and A D
move the aim instead of the stick (`steer()`), so the game can be flown from a keyboard. On a touch screen the stick
**asks for a turn** (mode `turn`, `askTurn()`, `TUNING.touch`) and the same instructor flies it: sideways banks her
that far and she comes round holding her height, past 85% of the way she turns as hard as a mouse can make her, down
climbs and up dives (up to 45 and 60 degrees), and let go she is level on the heading she has reached. The stick is
fine in the middle (`TC.curve` in `js/touch.js`: a quarter of the way is a tenth; further out as it was, or a
turning dive would hardly turn), a small push counts for half with an enemy aircraft close in front (`P.thumb()`),
and while the thumb is on it the nose is drawn a little to where the guns must point for the enemy aircraft nearest
to it (`drawn()`, `touch.draw`, by Aim assist and the difficulty; 0 turns it off), but not when the thumb pushes away
from him (`away`): on Recruit a scripted thumb then brings down 24 of 32 fighters in a minute each (none with the
help off), and goes over from one enemy to the one beside him in 2 s, where the pull used to hold it for 4.6. A thumb
a little off the straight line still turns level. A dive goes the way the thumb points (`bankAsk`): nearly straight up, straight down with the wings
level; further to the side she comes round while the nose goes down (`slant`, 3 to 12 degrees a second), banked as
far as that takes, which in the steepest is a little past upright on her side, and never on her back as the
instructor's own way down would be. She flattens a dive out by herself over the sea and pulls up before a hillside,
however the thumb is held; pushed right up (past `touch.deep`) she does it later, for a dive attack, but she always
does it. The setting **Full stick control** (`settings.fullStick`, optional, off, shown on touch screens only) gives
the plain stick back, for loops and rolls: there the sea is yours to miss.

**Nothing jerks** (December 2026, `play.js smooth`): when something else starts to point the view (the mouse, the nose
in auto-land and rearming, the wreck), the view swings there in 0.7 s (`SWING`, `C.frame` in `js/flight.js`);
`C.reset()` is a cut, `C.reset(true)` is not. Auto-land follows its path by the directions at its points (`tan`), eases
from how you were flying into it (`q0`) and banks by a smoothed turn. After a touchdown the nose comes down at `NOSE`.
The other aircraft keep the way up they had over the top of a loop and roll upright from there (`orient(dt)` in
`js/units.js`, `ROLLOUT`); `orient()` without dt sets one level, for a new place.

**Decks and runways** come from `IW.units.decks()` (a carrier's deck moves with the ship): touching down with the
gear down, sinking slower than `crashVy`, wings within `crashRoll` and slower than `maxRel` over the deck is a
landing, anything else a crash; a carrier's wires stop you anywhere in its landing zone (the hook reaches `hook`
metres below the wheels, not at full power) and nothing you do to the stick lifts you off a wire, and its catapult
throws you down the deck at full throttle. Stopped on a deck or runway, the aircraft is refuelled, rearmed and
repaired (`TUNING.rearm` s) and put back at the launch spot. Holding L (or the Land button) flies a scripted
approach and landing in the deck's own moving frame when a friendly deck is within `autoland.range` and no fighter
is after you (`P.canAutoland()`): one within `autoland.clear` that is chasing you, or one on your tail; bombers, and
fighters busy with somebody else, do not stop it. Within `autoland.home` (1,500 m) of the deck only a fighter close
behind you does (`autoland.tail`, 800 m, and pointing at you), and on Recruit nothing at all; the deck's guns cover
you there while you hold Land or have your wheels down (`U.cover()`: they shoot first and twice as well at whoever
is after you, and he breaks off after `autoland.drive` seconds); from far out it fades and comes back on short
finals (`autoland.cut`, and nearer still, `autoland.again`, after a mission's first landing), L, the gear or opening
the throttle hands the aircraft back, and enemy fighters leave you alone while it lands or rearms you (`P.safe`);
the gear has a weight-on-wheels interlock, and the flaps go with it (in by themselves after the wheels once you are
fast enough, half out again with the gear; F still sets them by hand, and the first F after a launch brings them
in). On a ship the speed panel shows the speed over the deck, so it says 0 standing still, and goes over to the
speed through the air in the two seconds after the launch (`dial` in `js/hud.js`).

**The way out:** in Dawn Strike, Fire on Kalder Reef and Black Water the Resolute starts seven or eight kilometres
from the target and steams at 4 or 5 m/s, so the first shot comes about half a minute after you leave the deck and
she does not run into the enemy later (the briefing, the radio and the film name the distance: change them
together). Dawn Strike says how to fire a rocket the first time a ship is close in front (`teach: 'rockets'`,
`rocketTime` in `js/hud.js`), until you fire one or have won it.

**The way back out:** on a strike mission (`strike: true` in its file: Dawn Strike, Fire on Kalder Reef, Black
Water, Last Light) the empty flight after rearming is cut: the picture fades and you are in the air again,
`TUNING.rejoin.from` metres short of the objective with your wingmen, at about the height and speed a launch from
the deck would have given you there (from higher and faster, the ships' guns hurt more: the scripted pilot won Black
Water 4 times in 8 instead of 8). `wayBack()` in `js/flight.js` never picks a place within `rejoin.clear` of an
enemy aircraft or `rejoin.flak` of heavy guns; when it finds none, or the carrier is already near, you launch from
the deck as everywhere else. Fire on Kalder Reef (two fuel tanks, the radar, three heavy guns) saves after the first
tank, and after the first of the radar and the flak: those checkpoints are numbered 0.6 and 1.5 (a 0.3 was kept when
there were three tanks, and still opens), so that 1 and 2 in older saves mean what they did, and the menus show them
rounded up.

**Units** (`js/units.js`): AI aircraft fly a kinematic model (turn toward where they want to go within a g limit,
bank into the turn; a fighter's turn is also limited by lift when it is slow, and costs it speed: `ai.lift`,
`bleed`, `push`) with roles `fighter` (hunts aircraft; wingmen keep formation on you; on Recruit and Regular they
cover you, fighters first and within `ai.cover` of you, leaving only for a bomber about to reach its target or
whoever is after an aircraft in `M.wards`, and on Veteran they roam and go for bombers first; escorts stay near
their bombers), `bomber` (level bombing with a sight), `torpedo` (runs in at 32 m and leads the ship by the
torpedo's run time), `dive` (comes in at 1,400 to 1,600 m, dives and releases at about 600 m), `scout` (goes round a
place in a ring and flies home when he is told to), `ferry` (a flight being delivered: it flies its route and does
nothing else, and lands itself on a runway given as `landOn`) and `drone`; bombers carry gunners. Kinds: `fighter`
(the Kestrel), `raider`, `bomber`, `torpedo`, `dive`, and for the later missions `jet` (our Whistler), `ejet` (the
enemy's Wraith) and `heron` (our twin-engined bomber); a jet does everything half as fast again. A fighter given
`hunt` (a tag) goes for those aircraft first, `tough` scales how much of the AI's fire an escorted aircraft feels
(so an escort lasts minutes, not seconds), and `quit` (a direction) makes a fighter break off and leave. Fighters keep
out of the hills: ten times a second each looks ten seconds ahead (`clearHills`, `HILL` metres to spare) and climbs in
time, and one who sees a slope too late scrapes over it at `SKIM` metres (`skim`) instead of going inside. A hill never
kills them, and far from an island nothing about their flying changes. Bombers and torpedo planes do not use it. Ships are
`carrier`, `destroyer`, `cruiser` and the fleet `tanker`, whose cargo burns on the water long after she is gone.
Ships steer routes or zigzag, ride the same wave function the sea draws (`W.waveAt` and `iwWave` in `js/ocean.js`
must stay identical), and fire light AA (tracers) and heavy flak (timed bursts). Ground targets (hangars, fuel
tanks, AA and flak guns, radar, tower, barracks, bunkers) show rubble and burn when destroyed.

**Damage you can see** (all visual, in `js/fx.js`, nothing here changes a hit or a kill): a damaged aircraft trails
smoke from where it was first hit (`fx.trail`: thin grey wisps from about a third of its strength gone, thickening
to black smoke, then fire near the end; puffs are spaced by distance so the trail stays joined at any speed,
wider-spaced on Low); a shot-down aircraft throws out torn panels (`fx.debris`, one instanced draw), may lose its
outer wing panel (`art.breakup`: a bright flash where it tears, then the `_wingOut` node falls on its own, tumbling,
burning for two seconds and smoking for five; half the time the aircraft is mirrored first so either wing can go),
then spirals down rolling toward the missing wing and burns; it hits the sea with a splash and a patch of foam
(`fx.foam`, flat foam on the water in one instanced draw) or the ground with a fire that burns on (`fx.burn`). A
sinking ship has secondary blasts, foam boiling up along the hull, steam where fires meet the water and a last surge
of spray and foam as the deck goes under. The player's aircraft does the same when shot down, and `model.reset()`
puts its wing back on the next start.

**Sea and effects** (`js/fx.js`): each ship has a foam track behind it that follows its path and spreads over half a
minute, and bow waves in its own frame: a bright, piled-up wave hugging each side of the bow that spreads into the
long diverging lines (about 19 degrees each side) of a moving ship's wave pattern, longer and stronger with speed;
all of it rides `W.waveAt`. The track is brightest for the first few ship lengths and dissolves over its last third
into broken patches of foam with feathered sides. A bomb, crash or torpedo in the sea throws up a soft column of
spray about mast height that hangs and falls back as curtains, a ring of white water and mist rolling out from its
base and a patch of foam; spray and foam take the scene's light (`fx.tint`: white water with a little of the sun's
and sky's colour, dimmer when the sun is low); rounds hitting the water raise small spouts. Heavy flak bursts with a
flash, a short fireball, fragments and one soft black puff (with a few smaller ones) that holds its shape for 10 to
16 s and drifts downwind (`fx.wind`), so a barrage leaves a field of smudges. Explosions are layered: flash,
fireball cooling from yellow-white to deep orange, smoke lit orange from inside and then dark, burning fragments,
and on the ground or a ship a shock ring, a smoke column and late secondary bursts for big ones. The particle atlas
has eight tiles (smoke, fire, glow, ring, spray, billow, falling sheet, mist); particles can change colour over
their life, hold their opacity before fading, drift with the wind and start after a delay. Low uses fewer particles
per effect. Smoke and spray are lit by the sun and the sky (soft and lumpy, breaking into wisps as they thin), fire
cools from white through orange to red, tracers are camera-facing streaks in one draw, and a blast lights the scene
round it from the pooled point lights; all of it is drawn after the world, fades where it meets a surface and sinks
into the cloud like everything else. AA damage against AI aircraft is scaled down (`TUNING.aaVsAI`) so stopping
raids is the player's job.

**No mission wins itself:** the bombers of Hold the Atoll, Fleet Shield and Scramble belong to a raid (`U.newRaid()`
in `js/units.js`), which is *met* while the player is in the air with a hand on the controls (`P.hands`). Flying is
not fighting, though: once two raids with bombers in a row have gone by without the player firing within `ai.shot`
(1,800 m) of an enemy aircraft or hitting one (`U.fought`, `mission.flags.quiet`), the next is met only by fighting,
so circling over the field wins nothing either. Until a raid is met your side's guns and wingmen only wound it and
turn back at most a quarter of its bombers, those bombers aim properly, on Kestrel Field each at a building of its
own (an unmet raid sinks the Resolute or flattens the field on every difficulty, in about four to five minutes), and
its hits on our ships count one and a half times, whatever the setting; once met, everything is as it always was. A
raid is over only when none of it is on its way in and none of its bombs or torpedoes is still in the air, and
counts as stopped only if at most half of its bombers got their load away (`stopped()`); otherwise the order shows
as failed and the mission goes on if there is something left to defend.

**What a raid is worth:** an attack you met and did not stop costs the field or the ship about a fifth of its
strength (`ai.raidCost`, 21%, shared out over its bombers in `toll()`; Hold the Atoll's scout and Scramble's `COST`
lower it), with the buildings that were hit smoking afterwards, so three of them leave Kestrel Field at 37%, just
above where it is lost. A bomber hurt past `ai.turn` (half its strength) lets its load go and turns for home, and if
that is the leader (double diamond, LEADER) while bombs are still aboard, another goes with him; they hold a steady
course at `ai.raidSpeed` (84 m/s, so that a Kestrel at climb speed catches them), and the gunners of a raid hit you
with `ai.raidGun` (by difficulty; 1.4 is any other gunner; Fleet Shield on Veteran sets its own, `R.gun`). Your side
follows your lead: until you have hit one of a raid's bombers yourself (`raid.yours`), guns and wingmen turn back
one in four at most and the leader takes nobody with him, so a raid is broken up by you or not at all. In Hold the
Atoll and Fleet Shield the medal goes by the raids broken up, one goal each: with none broken up there is no medal
(but in Hold the Atoll 70% of the field saved is a bronze too: `plus`, a fourth way to one, shown in the briefing,
and in the results when no goal was met), the results are headed "the field held" or "the ship held", and both the
last radio line and the results say how many got through.

**What is said must be what happened:** a raid counts what its bombs did (`hits`) and how many of its bombers were
shot down after dropping (`paid`), so an attack that is broken up as its torpedo goes in is not "beaten off", and
one whose bombers all fell just after dropping is not said to have got away with it; Last Light sends the Herons in
only while the Hadrun floats, and its closing chapter knows whether Hale was shot down (`IW.story.told()`); in The
Narrows "unseen" is settled for the medal when the order is ticked (`flags.unseen`). In Scramble a wave nobody meets
for 115 s gets the next one on top of it. `M.complete()` without having flown (`M.flew`) is a failure ("You never
took off."), and gives no medal and no score. `js/debrief.js` has the advice for that. All hit testing uses gameplay
volumes (spheres for aircraft, oriented boxes for hulls and buildings), never meshes (`js/combat.js`); every round,
bomb, rocket and torpedo is a projectile in the fixed 60 Hz step, and the HUD's bomb ring and rocket mark come from
the same sums as a real bomb and rocket (`predictBomb`, `predictRocket`); near an enemy ship under way the ring is
drawn moved back by as far as she goes while the bomb falls (`show`), so with the ring on the ship the bomb hits
her.

**Art** (`js/art.js`): every aircraft, ship, building, tree and munition is a real 3D model built and textured in
Blender by `tools/vehicles/` (its README says how to rebuild them) and loaded from `assets/aircraft.glb`,
`ships.glb`, `ground.glb` and `campaign.glb` (the later missions' types: the two jets, the Heron and the tanker),
meshopt-compressed, about 13 MB together; the normal and occlusion-roughness-metal pictures lie beside each in
`<file>-maps.bin` (3.2 MB of the 13; `tools/vehicles/split.mjs`, run by `pack.mjs`), which three.js fetches by
itself on Medium and High and Low never does (the r187 `GLTFLoader` comes from `/lib/three/r187/three-addons.min.js`
and `meshopt_decoder.js` from `../ironveil/assets/lib/`, not copied). The game opens on the aircraft and the ships
(7.4 MB, 5.5 on Low); the ground, then the later missions' types follow once the menu is up (`IW.art.loadRest()`,
which a mission's start and the Locker wait for).

**Light copies on Low:** `assets/lite.gz` (0.2 MB, fetched on Low only, made by `tools/vehicles/lite.mjs`) holds
shorter triangle lists over the same points, two or three levels to a model, near to far; `js/art.js` (`lighten`,
`setLite`, distances in `LITE_AT`) changes over where the difference is about a pixel or less, and draws no aircraft
past 9 km. Beside the carrier that is about 70,000 triangles instead of 125,000, on a bombing run 55,000 instead of
110,000.

**Run `lite.mjs` again whenever a model file changes**: a list that no longer fits its model is left out and the
full model drawn (the test part `low` says so). **Aircraft** have aerofoil wings, engines with their cylinders
behind the cowl, twisted propeller blades, a cockpit with its panel, seat and crew under a framed canopy, gunners at
their guns, and under the Kestrel's wings the bombs and rockets it is carrying:
`model.stores(bombs, rockets, racks)`, called each frame from `flight.js`, hides each one as it leaves (outermost
first, right wing then left, as the rockets are fired).

**Ships** have plated hulls with portholes, bridges with windows, gun turrets, light guns with their crews, torpedo
tubes, radars, rigging, boats, rafts and railings. **Structures** each have a wreck of their own. The people aboard
are a separate part of a model (materials named `tex_<kind>_crew`), hidden by `IW.art.crew` the moment a ship starts
to sink or an aircraft is lost, and no wreck has anyone in it: keep it that way.

**Baked texture sets** (albedo in sRGB, normal, and occlusion-roughness-metal, WebP inside the GLB; made by
`texbake.py` and the painters beside it): one for each aircraft and ship and one shared by all the ground
structures, 2048 square for the Kestrel, the Whistler, the ships and the ground and 1024 for the rest, with panel
lines and rivets, chipped paint, soot and oil on aircraft; splinter camouflage, plating seams, rust, weed, salt and
soot on ships; board-marked concrete, corrugated iron and scorching on the ground. The flight deck has its own
tiling plank set, with the landing-zone overlay from `art.deckMarks` on top. `art.js` keeps these materials as they
come (`tex_<kind>`, `tex_ground`, `tex_deck`; ships and ground take their team's tint) and gives every other
material, which is only a name in the files (`paint`, `dark`, `glass`, `canopy`, `rail`, `net`, `leaf`, `bark` ...),
one of its own; railings, ladders and nets are flat strips with a picture of wires, and leaves are cards with a
picture of a spray. On Low the baked sets keep only their colour maps, at half size (the normal and ORM lookups over
a screen of deck doubled the frame time in the software renderer). The far copies are vertex-coloured. Node names
are the contract: aircraft `<kind>_body`, `_glass`, `_wingOut` (the left wing's outer panel, which can break off),
`_prop0..` (spin pivots; the blur disc is added in game), `_gearL`/`R` and on a jet `_gearN` (the nose leg, which
folds back), `_aileronL`/`R`, `_flapsL`/`R`, `_elevatorL`/`R` and `_rudder` (the fighter's moving surfaces),
`_gunL0..`/`_gunR0..`, `_cockpitEye`, `_lod1` (one decimated mesh past 450 m, 260 m on Low), `fighter_canopy` (the
sliding hood), `fighter_bomb0`/`1`, `fighter_rocket0..7` (even left, odd right, from the wing root out) and
`bomber_bayL`/`R` (bomb-bay doors); ships `_aaL0..`/`_aaH0..` (light and heavy AA mounts), `_funnel0..` (smoke),
`_wakeStern`, `_bridgeEye`, `_radar0..` (aerials that turn) and `_lod1` (past twelve ship's lengths and at least 1.5
km, a little over half that on Low), plus `carrier_deck`; structures `<kind>_live`, `<kind>_dead`, `_turret0` >
`_gun0` (AA and flak), `_antenna` (radar) and `_lod1`/`_deadlod1` (far copies that the game merges into one
vertex-coloured draw past 700 m, `IW.art.structLod`); vegetation `palm0`, `palm1`, `tree0..2`, `bush0`; munitions
`mun_bomb`, `mun_rocket`, `mun_torpedo`. Root names must be unique across the four files (the loader warns
otherwise).

**Moving parts** (`art.js` `animate`, eased, visual only): the gear folds inward into the wing roots over the gear
time and the legs vanish only once inside (AI aircraft lower theirs when low and slow, so fighters scrambling from a
runway climb away and fold them); the player's hood slides back on the deck (`P.ctl.canopy`: grounded with the
throttle under half, or rearming) and closes for flight; a level bomber opens its bay doors for its run; ships'
radar aerials turn. Gameplay never reads the meshes, so if a ship's deck changes in Blender, change `SHIP` in
`art.js` and the numbers in `units.js` to match. The original code-built models stay in `art.js` as stand-ins: they
are used if a file fails to load, or with `?standin`. A downloaded model (see the series skill's list) can replace
one later if it is renamed to the same contract. Our aircraft wear a plain yellow band, the enemy a plain white
chevron; no ship has a hull number or flag.

**Look** (`js/world.js` is the hub and names the parts; each file's top comment explains its method). **Sky**
(`js/sky.js`): nine moods (`W.MOODS`: morning, dawn, noon, overcast, sunset, dusk, night, storm, north), each a time
of day and its weather. Setting one bakes the sky into a small texture by scattering sunlight once through air and
haze (so a low sun gives a real sunset and the moon a real night), sets the haze every surface fades into, the sun
and fill lights, and the reflection map metal and glass use; a mission's `sky` lays its own changes on top.

**Clouds** (`js/clouds.js`): one layer of real volume, marched on the graphics card at a fraction of the picture's
size from a 38.4 km tiling weather map and a block of noise, both made once in JS so the game can ask the same
question the picture does (`W.cloudAt(p)`, `W.rainAt(x, z)`). Every surface drawn afterwards takes the share of the
cloud that lies in front of it, so an aircraft flies into a cloud instead of being pasted over it, and the layer
casts its shadow on the sea and the islands.

**Sea** (`js/ocean.js`): ONE wave function written twice with the same numbers, `W.waveAt` in JS (ships, wakes,
splashes, crashes) and `iwWave` in the shader (the drawn mesh), on rings of mesh round the camera out to 30 km; per
pixel, ripples that fade into roughness before they would shimmer, the baked sky and the clouds mirrored, the sun's
glitter broken by cloud shadow, light scattered back through the crests, whitecaps when the wind is up, and round an
island the real depth: sand showing through, turquoise shallows, surf on the beach.

**Islands** (`js/terrain.js`): a height field baked once per island when the mission loads, from a shape by type
(`isle`, `atoll`, `volcano`, or `range`, which can have a `fjord` cut through it) with levelled airfields (`flats`)
and an optional snow line (an island with one grows no palms; `palms: false` does the same without snow).
`W.landAt`, the drawn mesh, the island's textures (normals, what grows where, the shade in its folds, its own hills'
shadow under this mission's sun) and the sea's depth round its shore all read that one grid, so what you hit is what
you see. Trees are palms, broadleaf trees and a bush from the model files, instanced in 900 m chunks at a distance;
round the camera every wooded spot gets a tree, thousands of them in one draw, each three flat cards cut from
pictures of the same models, placed from a fixed 14 m grid so the same tree always stands in the same place.
Rock (`iwRock` in the ground's shader) is laid on from above where it is flat and from the side where it is a cliff,
only from the sides that show, with layers of uneven thickness that dip a little and moss on what faces up below a
snow line. From above only, with evenly spaced layers, the mountains of The Narrows looked like sackcloth. It is
looked up with `textureLod`: by gradients (`textureGrad`) the same picture took a third to a half longer to draw.
Snow near by (under about 1,500 m) lies in the hollows of that rock (`low`) and ends in a clear edge; further off the
edge is soft, as nothing that fine can be seen there.

**Weather** (`js/weather.js`): rain streaks that live on the graphics card, as hard as the weather map says under
the camera, and lightning that lights the cloud from inside, forks to the sea about half the time, is followed by
thunder at the speed of sound and lifts the exposure in one soft pulse (never a strobe, and not at all with Reduce
motion on).

**The frame** (`js/render.js`): one path for every tier, in unclamped light (half-float targets): the clouds, the
world (anti-aliased by tier), a copy of its depth, the effects (which fade where they meet a surface), bloom, then
exposure, the mood's grade, the film curve, vignette and grain, applied once. Quality is the series' Low/Medium/High
(`W.QUALITY`: pixel ratio 0.85/1/1.5, anti-aliasing samples 0/2/4, sun shadow none/1024/2048 following the player,
pooled point lights 3/5/6, and the cloud march at a quarter, a third and a half of the picture's width); phones
start on Low, and `../autores.js` still lowers the resolution by itself on a slow machine, because the targets
follow the drawing buffer. A new choice in Settings changes the resolution at once and the rest at the next page
load, which the line under Graphics says. If the graphics card is reset (`webglcontextlost`) a mission pauses, and
once it is back the pictures painted on the card (sky, reflections, far trees) are painted again; after 5 s without
it a line asks for a reload. `warmShaders()` runs behind every loading screen, and `?noclouds` turns the cloud layer
off. Nothing is loaded from WWII: Frontline's `env/` any more. Frame rate has not been measured on real hardware
(the sandbox this was built in has only a software renderer), so treat the tier numbers as a starting point. The
camera's near plane is 3 m (chase camera only) so far shorelines don't z-fight.

**HUD** (`js/hud.js`): the gun cross, lead ring, bomb ring, rocket mark, markers, instruments, compass, radar and
the escort list are drawn on a 2D canvas, scaled by the window (a phone's is 0.62 of a computer's, but no text goes
under 10 px); the objectives, the radio line, the toast and the prompt are page elements over it, on a dark backing
that keeps them at 4.5 to 1 or better over pure white (the gun cross and the aim circle have a dark edge). The arrow
at the edge to something out of view slides along its line until it is clear of every panel, list and control and of
your own aircraft (`edge()`, `taken()`), a wingman's name is left out where the radio line lies, and inside a cloud
a thin line shows where the horizon is (`level()`). The radio line, the toast and the flashing warnings never lie
over each other: each keeps its own place unless the one above reaches into it, and then sits just under it
(`keepClear`, worked out when one of them changes, not every frame). A menu that goes on below its edge shows a
"More below" button under its text until you reach the end (`UI.see` in `js/menus.js`). The prompt (what to press
now) runs along the bottom edge: between the two panels on a computer (`--pn`), in the strip under the controls on a
phone, one line, never on your aircraft. On a touch screen there is one small panel (`strip()`, placed by `dash()`:
speed, height, rounds, airframe, wheels) between the throttle and the bomb button, and Bomb and Rkt carry the number
left; your own aircraft stands further off and lower than on a computer (`cam.side`, `cam.tall`), so that what is
ahead is in view; and a mark that would lie under the stick or a button is an arrow beside it (`pressed()`). On a computer the same goes
for a mark behind the radar, a panel or the kill feed (`plates()`, `hidden()`), which are half clear: names showed
through the figures. The kill feed starts under the radar, wherever the window's size puts that (`--rad`). With a
bomb or a rocket left and an enemy ship or building ahead within `cam.clear` (1,800 m), your own aircraft is drawn
at `cam.faint` of its strength (`IW.art.seeThrough`: constant-alpha blending set just around its own draw calls, so
nothing else is touched) so that the ring and the target show through it. What is drawn in gold (your objectives,
the bomb ring, the rocket mark) has a dark edge (`inked`), so it reads against a sunset. What you defend has a panel
of its own (`site()`, fed by `M.site`): how much is left, where it is lost and a pip a building; on a phone one line
and a bar. Marks and fading words count by time, never by drawn frame (`frames` in the tests). An aircraft on its
way home from a raid that is over (or called off, `quit`) gets no bracket and is never picked as your target
(`fled`); it stays on the radar.

**Difficulty** is one table, `IW.TUNING.diff` (Recruit, Regular, Veteran), with what each number does beside it:
enemy aim and turning, how many fighters attack you at once (`onYou`; the rest take wingmen or circle), what your
rounds and your wingmen's do to a fighter, damage taken and aim help. On Regular enemy fighters also come for you
before your wingmen (`seek`) and break away sooner with you on their tail (`react`); a mission can have its own
numbers there (`regular`): Flight School, Dawn Strike, The Narrows and Last Light keep the gentler `IW.GENTLE` (Dawn
Strike and Last Light with a little more damage taken), Thunderhead and Black Water have rows of their own, and Long
Reach's Herons and Thunderhead's jets stand more below Veteran, and the masts of The Narrows fall sooner there, with
shots close beside them counting (`hp`, `wide`; so do the mast and the heavy flak of Kalder Reef
below Veteran: without it on Regular he was still flying after 25 minutes in 14 tries of 16).
Measured with `tests/pilot.js`, first tries won on Regular of 16: Dawn Strike 13, Hold the Atoll 12, Long Reach 13,
Fleet Shield 12, Kalder Reef 14 (in 15 minutes, the middle of them), Black Water 11 (22 of 32), Thunderhead 11, The Narrows 11 (22 of 32), Last Light
10. On Recruit he wins 7 or 8 of 8 in each (Fleet Shield 21 of 24). Sixteen tries still swing by two or three either
way. On Recruit and Regular the guns of all their fighters together take no more than a third of your full health in
any four seconds (`ai.burst`, `ai.burstT`), so there is always time to turn away; flak, ships and tail gunners are
not counted. Veteran has no such limit and is hard by a third fighter on you, wingmen who neither cover you nor
leave you the finish, less aim help and more fighters late in some missions; its enemies aim, turn and hit only a
little better than Regular's, with numbers of its own in most missions (`veteran`), set so that a scripted pilot
wins about three in ten of its first tries (43 of 144 over the nine missions, 18 of 72 on the seeds it was tuned on
and 25 of 72 on new ones; before, with aim 1.05 and damage 1.45, 6 of 144). Going by single missions means little:
with eight tries each, one that wins 5 one time wins 1 the next. `IW.diff()` (`js/core.js`) is the row in force.

**The finish is yours** on Recruit and Regular (`damage()` in `js/units.js`): nobody else's hits take an enemy
aircraft below `ai.lame` of its health. It is `lame` then: out of the fight, slow, sinking and ignored by your side,
a bomber drops its load and turns for home, and one you leave alone goes in after `ai.lameFor` seconds (four times
that while you are near), so no objective waits on it. The feed says "finish it" only to a player in the air within
6 km of it, and every kill in the feed names who made it (you, a wingman, a ship's or the ground's guns) or that it
crashed.

**After a failure** the Restart button begins the mission again in the air, on the way to the fight (`again()` in
the mission's file; `app.retry`), with the clock moved on by what the launch would have taken, so score and time
medals are no easier: Dawn Strike, Hold the Atoll, Long Reach, Fleet Shield, Fire on Kalder Reef and Black Water.
The last three missions begin in the air anyway; Flight School and Scramble begin on the deck, and so does every
mission from Restart mission in the pause menu. In every mission somebody is within 3.5 km no later than 45 s after
you are off the deck (`contact` in the tests).

**The daily sortie** (`js/missions/daily.js`, `daily: true`, so like Scramble only in `IW.missions.byId`; open once
Flight School is flown; on the title and in the flight plan): one short fight a day, mostly one to six minutes for
the test pilots, already in the air, the same for everybody that day. The place, the weather, what is against you
(break up a raid, clear the sky, sink two tankers, catch three scouts) and one of eight twists are worked out from
the player's own date (`IW.daily.plan(day)`: every four days hold all four jobs, never one twice running), from the
pieces the story is built of (`IW.kestrelField` is Hold the Atoll's field); the difficulty is the player's own and
the best score is kept for each. Its page has a row of the last two weeks, with the days flown marked, and arrows
back to 1 December 2026; any past day can be flown whenever you like, nothing expires and days in a row are not
counted. Ten brought home are the second way to the Locker's Veteran's Patchwork. Changing `PLACES`, `JOBS` or
`TWISTS` changes what past days look like; their scores stay. Under `?test`, `&day=yyyy-mm-dd` sets the date.

**Going home**: when a mission's `land` objective appears, `homeward()` in `js/mission.js` sends every enemy
aircraft away, later arrivals after 45 s, because auto-land will not start with a fighter after you (Land held too
early says what to do about it, "Shake him off first: turn hard", then that the guns at the deck will help, and
starts the landing by itself as soon as it can, `tryAutoland`; too far out it says how far it is to fly). Out of
rounds a message says to go and land to rearm, and when it has gone the prompt at the bottom says so for as long as
it is true, never both at once (`dry()`, `H.rearms`); too far out for that prompt the message comes back every 30 s;
nothing is said once landing is the order; a new mission that ends on a deck gets this by calling its last objective
`land`. A mission can set `aa` to scale how good its enemy gunners are (Dawn Strike: 0.75, The Narrows: 0.6). A new
save starts on Recruit; a saved `diff` is never changed.

**Music** (`js/music.js`): two quiet tunes of the game's own, played by code: a slow hymn in the menus and, without
its harp, on the way home once landing is the last thing to do, and a darker one under the films. Nothing plays in
the fight, while paused or before the first tap. Its slider is the setting `music` (0 to 1, 0.5 to begin with); at
0, muted or with Volume at 0 no note is worked out. It lies about 10 dB under the sound of flying.

**Saving:** `localStorage` `ironwing:save` = `{v: 2, diff, missions: {id: {done, medal, best, diff, score: {0: n, 1:
n, 2: n}}}, settings: {...}, cp: {mission, diff, idx, data}, seen: {id: 1}, last: id}` (`score`: the best at each
difficulty, optional, read with `IW.best`, so a save without it opens as before; `missions.scramble` holds only
`{score, wave: {0: n, 1: n, 2: n}}`; `seen`: the opening films already watched; `last`: the mission last started,
never the daily or Scramble; a `v: 1` save from the five-mission build is taken as it stands, since the mission ids
did not change, and only gains the two new fields; `daily`, optional and made the first time a daily sortie ends:
`{days: {'yyyy-mm-dd': {won: 1, medal, score: {0: n, 1: n, 2: n}}}}`, a day flown and lost has no `won`, read only
through `IW.daily`, and Reset the story leaves it alone; bump `v` and migrate in `load()` in `js/core.js` if the
shape changes again; `load()` puts a setting of the wrong type or range back to its default, and a checkpoint in a
mission that is still locked is kept but not offered, `IW.missions.cp()`); the content note is `ironwing:terms`.

**Locker** (`js/locker.js`; **not public yet**): looks for the player's own aircraft, both the Kestrel and the
Whistler jet, never a wingman's: camouflage (13), nose art (12, on both sides of the nose, facing forward on each),
wing badges (8, on top of both wings, where the chase camera sees them) and wingtip trails (7, two thin ribbons that
stop once the aircraft is damaged enough to smoke). 39 are in the drops once its shop opens (9 of them, numbered
from 61 in the catalogue, were earned by flying until 24 December 2026); the 40th, the Triple Gold badge, means
"three golds", so it is in no drop (`hid`) and shows only to a player who had earned it. Looks only: nothing in
flight, guns, hits or the AI reads any of it, and the yellow band and wing tips of our side keep their colour. There
is no pilot slot: the pilot is a head and shoulders under the canopy, too small in the chase view to dress. Nose art
cannot be seen from the chase camera in level flight: it shows in the opening films, when looking round, and on the
title screen, where a dressed aircraft flies beside the menu. The gate is `LOCKER_PUBLIC` in `js/core.js`
(`IW.lockerOn()`: that, or a captain by `../captains.js`, or `?locker=1` on localhost or in an automated browser);
while it is false everyone else gets no button, no download of `js/locker.js` and no key. The Locker loads
`../cosmetics.js`, `../wallet.js` and `../shop/catalog/ironwing.js` only when it opens (or when something sold is
worn), for the real prices: while the shop is shut a captain wears anything free and sold looks say "Not on sale
yet"; once it is open a look has to be owned, is bought in two steps, and draws as the plain aircraft for anyone who
does not own it. What is worn is `localStorage` `ironwing:locker` =
`{v: 1, wear: {camo, decal, badge, smoke}, kept: [item ids]}` (unknown or broken values draw the plain aircraft; a
look that used to be earned had a short id, `was` in `LOOKS`, still understood in `wear`); `sessionStorage`
`ironwing:lockernote` keeps the one line on the results screen to once a session. Nothing is earned by flying any
more: `HAD()` works out from `ironwing:save`, once, what a player had already earned and puts it in `kept`, and
those stay theirs. The paint is worked out in the material's shader from where each point sits on the aircraft at
rest, over the original textures, so panel lines, rivets and soot stay. *To add a look:* a row in `LOOKS`
(camouflage: a new branch in `iwCamo`; nose art and badges: a drawing on a 256 x 256 canvas; trails: a `uKind`),
then its name in `../shop/catalog/ironwing.js` (its id is `iw-<slot>-<name>`) and
`node e63334287a3deaa3/shop/tools/server-data.js`. *To open it to everyone, one step:* set `LOCKER_PUBLIC` to `true`
and add `live: true` to `../shop/catalog/ironwing.js`, then run `server-data.js`.

**Things on the ground:** past 700 m each one is drawn from a single merged copy (`merged()` in `js/art.js`; the
copies were once a millimetre across, so nothing on the ground could be seen from attack height, which the `ground`
test now catches), and `IW.terrain.worn(structures)`, called once a mission's `build` is done, paints trodden bare
earth round the guns, mast, huts and stores on an island's levelled ground (one small picture per island, mixed into
the terrain's own shader, so it takes the same light, hill shadow and haze as the grass).

**Spanish** (`js/es.js`, over `../lang.js`; the EN | ES switch is on the title screen and in Settings and works in
the middle of a mission): the game always holds English. `lang.js` turns over whole texts on the page by itself;
anything put together from parts or drawn on a canvas asks with `IW.t('... {n} ...', {n})` (`js/core.js`; `T` in
`js/hud.js` and `js/menus.js`), and the parts of the HUD that do so are marked `data-noi18n`. Saves, ids and tests
keep the English. A new or changed text needs its line in `js/es.js`, or the `spanish` test fails. Tests: `node
e63334287a3deaa3/ironwing/tests/play.js` flies the game (landing, `deck`: the camera, the first prompts, the flaps
and the speed panel at a launch, the mouse helper, `bombs`: a bomb lands where its ring was, on a moving ship too,
`marks`: the words and distances at your targets, rockets, the keyboard, the target drones, going home, the finish,
the fighters, pausing as a mission ends, `ground`: everything on the ground is drawn from 1,000 m, `low`: Low's
light copies fit the models and keep the triangles down, `touch`: a phone is never told to press a key, `music`:
when it plays, that off means off, and how loud it is, `laptop`: the letters on a computer's flying screen are large
enough and clear of each other, and 25 km from everything the game says to return to the fight (`M.far` in
`js/mission.js`), `menus`: the title, Settings and Controls fit small screens, P resumes, damaged saves and a
graphics reset do no harm, `layout`: nothing overlapping or off the screen on a phone at eight sizes in both
languages, `spanish`: every text has its Spanish and every screen, film chart, HUD state and message shows only
that, the page as it will be once open; `advice`: the failed screen names what did it and gives advice that fits,
`score`: the score adds up, the best is kept and announced, older saves open, `opening`: half a minute from the deck
to the first shot in a strike, `teach`: the rocket prompt, `scramble`: how it opens, what each wave brings, the time
between them and how it ends, `trips`: the way back out is fair, older checkpoints still open, and the time medals
(kept in step with how long a mission takes) ask for what they say; `straight`: what the mouse or a finger does in
the film or while loading is thrown away (`I.settle` in `js/input.js`; the browser hands that movement over late,
while the pointer is being locked), so play begins looking straight down the deck, `clear`: the see-through aircraft
and the prompt's place, `truth`: the messages and orders say what is so, `raids`: what a raid costs, the leader, the
closing words and the field after a checkpoint, `again`: Restart in the air, and lost without having left the deck
the deck first, `contact`: how soon somebody is there and how far home it is in Flight School, `daily`: the same
sortie by date, its save field and older saves, `frames`: the same flight at 60, 30 and 20 frames a second, `small`:
the dark edge, More below and the centred stick, `thumb`: the stick of a touch screen, ten minutes of it without the
sea, and Full stick control, `homing`: when auto-land takes over with fighters behind you, and what it says when it
does not, `words`: after an attack, on the way home and in the medals it says what really happened, `late`: Dawn
Strike is lost if nobody leaves the deck, `quiet`: how long nobody is near in six missions, flown by a plain hand,
`sight`: the arrows clear of every panel, the words 4.5 to 1 on pure white, the height in The Narrows and the
horizon inside a cloud, `taps`: everything that opens on a phone, by real taps, and the thing that shuts it in view,
`phone`: the view, the marks and the finer stick by touch, `total`: the medals' total, Back, and what the escorts
and their results say; one part by name), `node e63334287a3deaa3/ironwing/tests/pilot.js` (no check but a measure of
how hard the missions are: a scripted pilot who sees late, aims badly and obeys the radio flies each one several
times; what he wins on Regular stands with `IW.TUNING.diff`), `node e63334287a3deaa3/ironwing/tests/parked.js`
(every mission on all three difficulties with nothing pressed, also from every checkpoint, from the air as after a
failure, circling over the two without firing, and the daily sorties of nine days: none may win itself; run it after
any change to raids, guns or wingmen), `node e63334287a3deaa3/ironwing/tests/bots.js` (fighters and hills: a slope, a
wall and a wingman joining you on the runway) and `node e63334287a3deaa3/ironwing/tests/locker.mjs` (needs Playwright; it
serves the repo itself, checks every look on both aircraft, and fails if those two disagree).

**Test hooks:** `?test` exposes `window.__IW__` (`start(id, cp)`, `pauseLoop(on)`, `step(n)`, `render`,
`press(action, on)`, `stick`, `aim`, `teleport`, `god`, `kill(tag)` for enemies, `snapshot`, `info`, and `film:
{step(n), render(dt), shot()}` to play a film by hand), and under it `IW.persist()` does nothing, so a test never
writes the save; `?q=0|1|2` forces a quality, `?unlock` opens every mission, `?m=<id>` makes the title offer that
mission, `?cine` and `?nocine` force the films on or off, `?standin` uses the code-built models and `?noclouds`
drops the cloud layer. On touch screens the page adds `touch` to `body`; the stick, throttle bar and buttons are in
`js/touch.js` (with Full stick control a thumb at the middle of the stick, or off it, levels the wings, and with
nobody pulling she eases out of a dive by herself), played sideways (an upright phone gets a "turn your phone" card
that pauses the flight). "Play upright anyway" on that card has a layout of its own: the `(orientation:portrait)`
block in the page's styles places the buttons, `keepClear()` in `js/hud.js` stacks the words under the objectives
and the radar, `dash()` puts the panel between the buttons, and the camera looks 7 degrees lower so the aircraft
stays clear of them. The radio line, messages and warnings never lie on the gun sight where it rests in level flight
(0.51 of the way down sideways, 0.41 upright). Upright, what doesn't fit above it goes on just below (`past()` in
`js/hud.js`); sideways, the message makes way for the warnings and then DAMAGED does, which the airframe bar shows
too (`warnings()`). Pulled up hard, the sight climbs over the words, and those it touches go faint until it has
passed (`faint()`, `data-faint`). An upright phone under 700 px high gets smaller controls, lower down, and one
message at a time; so does the lowest one held sideways (under 340 px high, 568x320), where an order that is done
also leaves the list, and under 380 px the pause menu stands in two columns; below about 600 px the panels cover
part of the aircraft. The "turn your phone" card is up during flight only. A line that names a key is written
`IW.byTouch('... (G)', '... tap Gear ...')`, and whatever shows it asks `IW.words(line)`; on the page, `.nt` shows
only with keys and a mouse and `.ot` only by touch (Controls has a list for each). There is no blood: aircraft are
shot down and ships sunk, and their crews are gone from the model the moment that happens.

**Phones and interruptions (24 December 2026).** Sound comes back at the next touch whatever the phone calls the pause (an
iPhone says `interrupted` after a call). Pause lets go of both thumbs (`IW.touchUI.reset()`), and the throttle lets go when
the phone takes a touch away. When the graphics are lost the mission waits, Resume is off until they are back (`W.lost`),
and the message has a Reload button. The radar's place is worked out from where the Pause button really is (`pauseX`), so a
notch moves both. No text on the canvas goes under 11 px. On Low by touch the canvas is drawn at 1.5 with no blurred
shadows. The daily flight's clock cannot fail it after it is won. How to brake is said by touch too: pull the throttle bar
all the way down. `tests/play.js away` checks this.
