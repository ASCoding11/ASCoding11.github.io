# Lokop

`e63334287a3deaa3/lunge-line/` · [All notes](../../README.md)

Lokop (Back Room; first released as Lunge Line, and the folder, the room prefix `gd`, the `lungeline:` storage keys,
`keybinds:lunge-line` and the stats id `lunge-line` all keep that name on purpose, so saved settings, stats,
leaderboard rows and invite links carry over), an 8-bit side-on sword tug-of-war for two (one small canvas, Web
Audio, no libraries; Firebase Realtime Database, same project and rules as Rumble Karts, prefix `gd`; invite links
go through the home page as `#gd-<code>`; Quick match uses `rooms/gd-pub-1` to `gd-pub-6`, preferring a room where
someone is waiting alone, and always plays the standard rules on a random arena; in the Parties list as
`{ k: 'gd', … max: 8 }`).

**Rules:** one touch of a blade kills; a blade is deadly on contact (thrust, lunge, or walking or jumping into the
point), unless the other blade is held at the same height in the way. Three heights (low, middle, high); moving your
sword across theirs disarms them; switching into a thrust within 8 ticks of it landing is a parry (white flash, the
attacker staggers). Up above high raises the sword to throw; a high guard deflects throws, crouching and rolling
dodge them.

**Facing:** a fencer always faces the way they last pressed and turns at once (a press the other way while standing
turns on the spot; a tap the way you face is a short step; holding runs); standing still never turns you, there is
no auto-turn or backpedal, so walking away turns your back; the finisher and stomp only work facing the fencer on
the floor (or standing over them).

**Going down:** a tap of down lowers the sword one height; holding down for 8 ticks (`crouchHold`), or pressing it
with the sword already low or with no sword, crouches (`p.cr`, a deep squat drawn about 40% of standing height, body
22 px high instead of 54: under a middle or high blade, a low one still hits; the sword is tucked in, so it neither
blocks nor cuts; shuffle at `crawl`; let go to stand; `p.hd` counts how long down is held). Down while running rolls
(under middle and high blades, not low ones).

**The kick** (down held + attack on the ground, armed or not, with no need to wait for the crouch; state `SWEEP`,
how `kick`): a 7-tick wind-up on one hand, a slide of about 60 px along the floor until tick 21 that hits with the
whole leg (body to foot, 30 px ahead, so it lands from blade range out to about 100 px), then getting up until tick
36; a sword held low and facing the kick stops it (the kicker is touched); it knocks the other fencer flat and their
sword flies off a short way (they can mash any button to get up sooner); it goes under a middle or high guard, but a
sword held low touches the kicker first, and a low thrust started on reaction beats it. Pushing into a ledge from a
jump climbs it (never out of a pit).

**Hanging:** a fencer falling past an edge (`world.edges`: any corner of ground or end of a platform with a drop of
50 px or more beside it and room to stand above) whose hands (`REACH`, 50 px above the feet) pass its level within 8
px of it grabs it and hangs (state `HANG`: feet `HANG_D` = 44 px below the edge, facing it, sword put away so it
neither blocks nor cuts; `p.ex`, `p.ey`, `p.es` are the edge). Holding down while falling drops past on purpose; the
runner dropping into their own winning pit never grabs (anyone else does grab a pit's lip). Up or jump pulls you up
(the `CLIMB` state, 14 ticks, onto the ledge 12 px in); down or a new press away from the wall lets go, and you
can't grab again for `regrab` (30) ticks. You can hang as long as you like, but the hands and head come up to the
ledge, so a low blade from up there touches you (a middle or high one goes over), and a kick or a stamp (attack
standing over them unarmed, or with the sword up) knocks you off (`kd` with how `off`). Of several edges or ledges
in reach, the nearest (then the highest) is taken, so the choice never depends on list order. Bots pull themselves
up (Easy after about 0.75 s), or let go when the opponent is right below on firm ground. Unarmed: punch, the kick
and dive kick (attack in the air) knock down; a high guard skewers dive kicks; attack near someone lying down
finishes them. Crouching over a dropped sword picks it up (the nearest, the one in front on a tie; two reaching for
one, the closer gets it).

**Long stages and the camera:** each stage is a long stretch you can roam both ways (2,400 to 2,880 px; the camera
shows 640 of it). The camera's focus is part of the match state (`S.cam`, with its speed `S.cv` and the runner's
look-ahead `S.la`, all in `hashState`), so every mode and both online players agree on it and the rules use it. With
nobody on the run it follows the midpoint of the fencers, and the edges of its 640-px window (`VIEW`) are soft
walls: they stop you going further out but never push, so the two can't get more than a screen apart, but together
they can walk anywhere along the stage. With a runner it looks ahead of them (`look` 150 px, so they sit about a
third of the way in from the trailing edge), swings round (`lookV` 5 px a tick) only when the runner actually moves
the other way (turning on the spot does nothing), and keeps a defender who is ahead of the runner in the picture;
the defender can't run off its leading edge (nor more than 580 px ahead of the runner). A defender off the trailing
edge for more than `lost` (45) ticks is left behind (`lost` event): they vanish with a puff (no paint, no touch, no
death counted) and come back like after a touch. The camera eases (`camK`), speeds up gently (`camA`), slows in
proportion to the distance left so it never overshoots, has a top speed (`camV`, 10 px a tick) and a 1.5 px dead
zone; it never shows past a stage's ends; a stage change cuts straight to the new stage. The only solid walls are
the two ends of the stage: the winner of the last duel (Tide right, Bloom left) passes through the end on their side
into the next stage; nobody else can leave it. The loser respawns after about a third of a second (`respawn`) 250 to
320 px ahead of the runner (or, with nobody on the run, on their own side of the opponent at a similar distance),
found by searching the ground (`findSpot`/`spotOK`): inside the stage and the window, on level ground with the same
height a little either side, not by a ledge, not under a roof lower than 60 px, not on top of anyone; if the runner
is about to leave the stage there is no room, so they wait for the next stage. Gaps kill.

**The ending:** the last stage at each end finishes in a pit (the last `PIT` = 92 px of the line, `world.goal`); the
fencer who has the run wins by dropping into their own end pit (`S.win`, a `win` event, and the simulation then
stands still), while anyone else who falls in just dies and comes back like any other fall. The page then plays the
drop: a moment of falling, a cut to a long shaft with walls and streaks rushing past and the winner tumbling (about
2.5 s, with a falling-whistle sound), then a big pixel banner "<name> WINS" and a bar with Next game and Menu; any
key (Esc goes to the menu) or a tap on the picture starts the next game with the same settings (online: back to the
lobby and ready at once, winner stays on; tournament: the bracket).

**Code:** everything that decides the match is in `<script id="core">` (`window.LLCore`): a fixed 60 Hz step
`step(S, world, input0, input1)` on plain objects, with no `Math.random`, clocks or trig, and positions and speeds
kept on a 1/256 grid with rounding that's the same either side of zero, so the same inputs give the same match in
every browser and a mirrored match plays out as an exact mirror (fair to both sides; ties such as facing when two
fencers stand on the same spot, or which sword is picked up or cleared away, are settled by position, never by
player order; checked by swapping players and left/right over 400 bot matches, comparing fencers, facing, loose
swords and the camera; walls are met in the order you reach them, loose swords are capped once at the end of each
tick, and two fencers coming back on the same tick place themselves independently, all so player order never
matters). Timings and distances are in `BASE_T`, tuned to be calm and readable (run 3.7 px a tick, about 220 px/s or
a screen in 3 s, top speed in 6 ticks, stops in 4; lunge 17 ticks; roll 5.5 px a tick for 16 ticks; a slightly
floaty jump that hangs at the top while held; a dive kick of 4.6/4.8 px a tick; respawn 36 ticks; inputs buffered
for 8 ticks, 6 ticks of coyote time); variants change them in `tuning()` (`lowg`; `turbo` puts back the old quick
numbers: 324 px/s in 3 ticks, lunge 14, roll 7.4, respawn 22); `thr` turns throwing off, `bounce` lets thrown swords
bounce twice, `N` is 3 (the default, since stages became long: a novice's match against Easy then has a median of
about two minutes), 5 or 7 stages; `prac` is practice (below). The match settings travel online as 7 numbers whose
4th (it used to be hazards) is always 0.

**Arenas** (`ARENAS`): each has a middle stage and three stage layouts (`st`, built into `LAYOUTS` by `layout()`)
for the runner heading right, mirrored for the left half, so both sides are fair by construction; layout C is always
the last stage and ends in the pit (7 stages use the middle, A, B and C each side; 5 use the middle, A and C; 3 the
middle and C). Stages are long: the middle 2,880 px (4.5 screens), A and B 2,560, the pit stage 2,400, so the whole
line is 7,680 px (12 screens) with 3 stages, 12,800 (20) with 5 and 17,920 (28) with 7, where it used to be one
640-px screen per stage (1,920, 3,200 and 4,480). A layout is a short list of features (`G` gap, `T` low tunnel, `P`
lone platform, `W` upper walkway with open ground under it, `U`/`D` a raised section with three 20-px steps up to a
plateau 54 to 60 px high and a cliff or walkway at the other end, `S` a bump of steps) spread evenly along flat
ground, so there is at least 200 px of flat ground at both ends and between features; the middle stage is built from
half a list mirrored about a centre feature, so it is the same both ways. They are plain fencing ground with no
moving or changing parts: the Lantern Market (night rooftops, awnings and a covered lane), the Old Aqueduct (sunset
over the sea, stone arches and low tunnels), the Dune Observatory (dusk dunes, a raised dais in the middle, steps,
domes) and the Signal Yard (a rail yard at night, freight-car walkways and gantries). Every layout has flat ground
at y 300 at both ends so stages join up.

**Bot:** `botInput` sets the same buttons a player presses (it turns round by pressing a direction, like a player);
it sees the opponent's sword height `react` ticks late, and the four levels differ only in the numbers in `BOT`:
**Easy** (the default for new players) is a clumsy beginner: 34-tick reactions, long pauses (`idle`), a visible stop
before each strike (`tele`), often the wrong height (`match`, `wrongH`), sometimes walks onto a held blade
(`blunder`), slow to chase a runner (`chase`), slow to turn (`face`), and never parries, disarms, throws or dodges a
throw; **Normal** has a short `tele` and the odd pause; **Expert** is the old Hard. Normal and Hard make plans (below). The level is saved as `lungeline:bot`; an older `lungeline:diff` maps easy to Normal, normal to
Normal and hard to Expert, and a saved tournament list without `lungeline:tourv` is mapped the same way. First tuned
against a scripted novice human (walks at the bot, sees it 15 ticks late, picks its height at random half the time,
attacks every 40 to 90 ticks in reach, never rolls, kicks or dive-kicks; the bot's pathing, without those moves,
gets it round the arena): over 200 matches on 3 long stages the novice beat Easy 198 times (99 %, median match 145
s; with one-screen stages it was 179 times and 40 s), Normal 43 (21.5 %, median 177 s), Hard 1 and Expert 1; on 5
stages the median against Easy is 266 s, which is why 3 is the default. It mirrors heights, strikes when they
differ, parries (Hard), disarms, throws, picks swords up, reads the guard for sweeps and dive kicks when unarmed,
plays out its jump arc (with the real hang-time gravity, `gravAt`) before jumping a gap, looks further ahead before
stepping off a platform, and as the runner treats its own end pit as the way out rather than a hazard. Headless,
Expert beats Easy 60–0 (median 64 s) and Hard beats Normal 60–0 (median 84 s). Equal bots are a long tug-of-war on
long stages (160 matches per level over 3, 5 and 7 stages and every arena, capped at 20 minutes: median 509 s for
Easy, 267 for Normal, 193 for Hard and 240 for Expert, with 42, 13, 5 and 11 matches still going at the cap, but
never 40 s without a touch, a knock-down, a stage change or someone left behind); a median duel lasts 1.4–2.0 s.
Bots break a long standoff with matched blades by switching height every couple of seconds once nothing has happened
for 6 s, keep running as the runner when the other is right behind them, attack a turned back, and settle a tie over
a dropped sword by punching or shuffling closer. Before a change to the bots, play old against new headlessly over a
couple of hundred matches; single results swing a lot.

**Bots that plan** (December 2026, offline only; online duels have no bot): **Normal** (`plans: 1`) and **Hard**
(`plans: 2`) know the other fencer only as they were `react` ticks ago, carried forward from that late speed. They hit
back at a missed strike (`punish`), guard against one (`parryO`), choose after a kill between running and fighting
(`seize`), set up strikes (`setup`), and when unarmed and cornered for 3 s rush in and punch. Only Hard feints and
learns what you do most (`habit`). **Easy** and **Expert** have `plans: 0` and must play tick for tick as before:
they read the other's height late but where they are live. The choices are the pure functions in `BOTC`, and
`tests/bots-check.js` (`node`, 44 checks) guards all of this. Easy must never get harder.
Old against new, scripted players, 200 to 400 matches a row (wins of the player, median match):

| | before | after |
|---|---|---|
| novice v Normal | 38 %, 335 s | 37.5 %, 229 s |
| ordinary v Normal | 86 %, 207 s | 86.5 %, 149 s |
| novice v Hard | 2 %, 96 s | 6 %, 83 s |
| ordinary v Hard | 14 %, 135 s | 25 %, 108 s |

Normal's shorter matches are under the limit set beforehand (75 % of the old length); Arjun was shown this and
said to go on. Each level still beats the one below: Normal beats Easy 97 %, Hard beats Normal 92 %, Expert beats Hard 95.5 %.
Upgrading Expert was tried and dropped: no setting both beat the old Expert and stayed fair to ordinary players.

**Drawing:** the canvas is 180 game pixels high and up to 320 wide (the camera's whole 640-px window; narrower on
upright phones, which show the part of the window nearest the focus that keeps your own fencer at least 100 px from
the edges, gliding rather than jumping when that has to move a long way, with a small arrow in the other fencer's
colour at the edge when they're out of the picture); the camera is rounded to a whole game pixel once and everything
is drawn from that number, rounded relative to the fencer it's keeping pace with while it does, so nothing shimmers;
on a 60 Hz screen each frame counts as exactly one tick, so frame-time jitter never shows as a stutter while
scrolling, and one game pixel is 2 world px; `layout()` scales it up by a whole number when that loses less than a
fifth of the room (4× at 1280×800, 5× at 1920×1080, 2× on phones), else by the exact fit, always with
`image-rendering: pixelated`. Everything is drawn in game pixels: a dithered sky, two repeating parallax strips per
arena (`buildLayer`), each stage drawn once per match into its own long canvas (`buildRoom`, its set pieces laid out
a screen at a time and mirrored on the left half); the sky stays put and the two strips scroll at a tenth and a
third of the ground's speed. Arena colours are mixed toward near-black (`DIM`) so the fencers and paint are the
brightest things on screen.

**Stages:** each stage has its own look: the sky and strips take a tint by stage template (`STAGE_TINT`: the middle
as it is, the first pair cooler, the second warmer, the pit stages deep red; the new one fades in over 0.4 s when
the view moves on) and `stageProps` draws its own set pieces behind the floor (a landmark in the middle stage,
stalls, columns, telescopes or freight cars, chimneys, a broken arch, tents or a water tower further out, and chains
and warning posts in the colour of the fencer who wins there on the pit stages); crossing into the next stage shows
a banner ("STAGE 4 OF 7", counted from the runner's own end, or "LAST STAGE") for under a second with a small sound,
without stopping play; the bar at the top shows the stages as blocks (the lit one with a dark tick that slides along
it as the camera moves through the stage), the pit stages at the ends in the colour of who wins there (Tide right,
Bloom left) with a pit notch and an arrow outside, cleared stages in the runner's colour and the current one lit
white; the fencers as plain flat pixel figures, one solid colour each (Tide teal, Bloom rose) with a blocky head, a
thick body, thin limbs and a 1-pixel pale sword, no face, outline or shading, about 27 game pixels tall, posed frame
by frame from the simulation state (`pose`/`sprite`: idle at three heights, step, run, crouch, shuffle, jump,
thrust, lunge, parry flick, roll, dive kick, punch, the kick's wind-up, slide and getting up, raised sword and
throw, disarmed, stagger, knocked down, getting up, finisher, stomp, ledge climb, hanging from a ledge (arms up,
sword on the back) and pulling up, unarmed, and a buckling pose while a touched fencer flashes), and text in a 5×7
pixel font defined in the page (`FONT`, `text()`). The sword is always drawn at its height (low, middle, high), even
in a roll.

**Paint:** a touched fencer flashes white for the hit-stop (`hitstop`, 8 ticks, in the simulation) with a small
screen shake, then bursts into paint of their colour (drawing only, never read by the simulation, so rollback,
checksums and spectators are unaffected; checked by replaying a real-time match's recorded inputs headless and
comparing `hashState`). Drops fly with gravity and stick where they land on floors (2 to 3 pixels thick), walls and
ceilings (with short drips) and platform tops (with drips hanging under the ends); a pool 20 to 35 pixels wide and
up to 6 thick spreads where the fencer fell, stops at the floor's ends and runs down the front of the floor there
and under itself. It is all drawn straight into one transparent canvas per stage (`R.decal`) that lasts the whole
match, on every stage, through respawns, banners and stage changes, and nothing is ever trimmed (a canvas holds any
number of stamps; only drops still in the air are capped, at 900). Before this, the splats were 1-pixel stamps on
the floor's bright edge line in mixed shades with a 15-pixel pool, so they read as speckle and seemed to vanish, and
each stage stopped taking new stamps after 1,400 (about ten touches). The sword drops from the simulation as before.

**Online (rollback):** every node carries `v`, the simulation version (`NETV`, 3 since the long stages, camera and
ledge hanging; 2 was the calmer movement, facing and kick; pages from before have none and count as 1). Only players
on the same version are seated, watched or played; anyone else in the room is named in the lobby as having an older
copy that needs a refresh, while they're there you can't press Ready, and Quick match avoids rooms with them. (An
old page can't be told anything, but it never gets a match from a new one.) The first two people in the room by join
time `j` fence (seat 0 Tide is the host); others watch; after a match the loser re-queues behind anyone waiting
(winner stays on). Each player writes only their own node `rooms/gd-<code>/players/<uid>`: `n, c, x, z, h, ts` (x,
z, h are their position and sword height, for the shared rules only), plus `j` join time, `rd` ready, `m` (host
only: `id|seed|cfg|D|T0|uid0|uid1`, the match), `ma` accepted match, `i` their input log
`id.<first tick>.<run-length codes>` covering the last 240 ticks, `tk` tick, `ad` how far ahead they run, `hc` a
state checksum every 60 settled ticks, `ss` (host only) a snapshot of the settled state every 120 ticks for watchers
and repairs, `fx` the finished match and winner, and `pq`/`pe` a ping counter and its echo. Both run the same
simulation: your own inputs go in `D` ticks ahead (2–5, picked by the host from the measured ping), the opponent's
are guessed (their last input) and, when the real ones arrive and differ, the game rewinds to that tick from a ring
of saved states and plays forward again (at most `MAXR` 30 ticks ahead of what it knows, else it waits); the one
running ahead slows by a tick now and then. Effects play once per event key after a rewind, and a touch (its sound,
paint burst, "runs" banner and the stats) and the win (the drop into the pit) are only shown once both players'
inputs for that tick are in, with the victim drawn where they stood meanwhile, which the 8-tick hit-freeze mostly
covers. Kills, wins and stats come only from settled ticks, so both players always agree; if the checksums ever
differ the guest reloads the host's snapshot and replays. Watchers play both input logs a few ticks behind from the
host's latest snapshot, and are let go when either fencer's page calls the match off (`fx` `<id>|q`) or no inputs come for 35
seconds. **Lost signal:** the match stands still and waits half a minute while either fencer has no connection
(`foeAway`, `Net.linked`); if both are here and no inputs come for 9 seconds, it's over, and `fx` says so to the others.
Closing the page sends the same `<id>|q`. With the relay switched off (`Net.relayed`) a player's entry goes the moment their
connection ends, so there a missing entry only counts as a lost signal; on the relay it means they left.
After a gap of more than a second both pages go on from the tick they stopped at, at the normal speed (`skew`). The
other player is drawn from the simulation, not from position updates, so `netsmooth.js`
isn't used; small corrections after a rewind glide out over a few frames. A background tab keeps stepping on a 250
ms timer.

**Modes:** Vs bot (Easy/Normal/Hard/Expert), **Practice** (alone in the chosen arena straight away, no score or win
and no stats or room: `prac` in the match settings lets you walk through every stage either way with the camera
following you (looking ahead the way you're going) and a fall puts you back in the middle stage; a move list beside
the picture on a computer, above it on an upright phone and across the top between the button gutters on a phone on
its side, shows each move with your own bound keys or the touch buttons and ticks it when you do it: move, jump,
sword up and down, stab, lunge, crouch, kick, roll, dive kick, throw, hang and climb; a Dummy switch
(`lungeline:dummy`) adds player 1 as a target that stands still changing height every few seconds, or fights back as
the Easy bot, and comes back 1.5 s after a touch in front of you (or behind, if there's no room), and is brought
back the same way if it ends up off the screen; Leave goes back to the menu), Local 2 players on one keyboard (and
gamepads 1 and 2), a knockout Tournament for 3–8 people or bots on one computer (byes for odd numbers; bot-vs-bot
matches can be decided instantly with the same simulation, up to 6 minutes of play, then by who has the run or which
side of the line the fight is on), Quick match and rooms. Keys are rebindable in two sets in the Controls panel
(`keybinds.js`, saved as `keybinds:lunge-line`): Player 1 WASD, F jump (or Space), G attack; Player 2 arrows, K jump
(or Numpad 1), L attack (or Numpad 2); playing alone, both sets work at once (move with WASD or the arrows, jump
with F, Space or K, attack with G or L: a key for each on either hand); P or Esc pauses, M mutes. Closing How to play ("Got it", P or Esc)
starts the duel again, unless the pause panel is under it (`closeHelp`). Touch screens get
left/right on one side and sword up, sword down (hold it to crouch), jump and attack on the other (under the picture
upright, beside it sideways), hidden once the match is over; local 2P and the tournament's two-person matches need a
keyboard or two gamepads. Controllers go through [controls.js](../site/controls.md) (`PAD`): `pollPads` turns each player's own (`PAD.seat`)
into the same bits as the keys, the shared script does the menus, `pracMoves` names its buttons, and pulling one out pauses. `onePhone()` says when there is only the screen to play on (touch, no mouse, no key pressed
yet, fewer than two gamepads) and sets `body.phone`: Local 2 players then stays on the menu and says why, a new
tournament starts with one person and three bots, a list with two people (a saved one too, which is left as it was)
says so under the names and isn't drawn, and the pause panel and How to play list the touch buttons instead of the
keys. A phone held sideways shows the five ways to play first, under a small logo. Music and sound are chip voices made in the page (pulse waves, triangle and a shift-register noise): a pad
arpeggio and bass always, a duel layer that rises as the two close in, a run layer (drums and an arpeggio lead)
while someone has a clear run, and a bright line in the last two stages. Menus use the Silkscreen and Pixelify Sans
fonts from Google Fonts (falling back to monospace) and square, hard-shadowed panels; the logo is drawn with the
game's own pixel font. Leaderboards hooks: `kills` (touches), `streak` (most in a row), `wins` (online).

**Looks** (`lunge-line/locker.js`, the shared Locker, fetched only for someone who may see it): 51 fighters, swords,
emotes, knockout effects and podiums, drawn in the game's own pixels through the `LOOK` hooks in `index.html` (all
null for everyone else, and then every frame is the same as before; `window.LokopLooks` lends the Locker the game's
own drawing for its previews). Looks only: the simulation never sees them. A fighter is dressed over the game's own
pose: the body stays Tide's or Bloom's colour, and the head, arms, legs, boots and what hangs off the back are the
look's. A sword skin is only colours, a guard and a faint glow on exactly the pixels the plain blade has, so its
height and reach read the same; it is worn while the sword is held or in the air after its wearer threw it, and a
sword nobody holds is plain. A knockout effect is the winner of the touch's, plays where the loser fell once the
paint bursts, and is drawn under the swords and the fencers. A podium or an emote changes the end of a match only:
once the banner is up the winner lands at the bottom of the shaft instead of falling on, and on wide screens the
results sit to the right (`#over.aside`); Next game comes at the same moment as always. Who wears them: you against
a bot, in Practice, and as the first fencer in Local 2 players; nobody in a Tournament; online each player's node
carries `lk` (what they wear, 24 characters at most, left out when nothing is), so both players and anyone watching
see them if they have the Locker's files. A test hook (`window.__ll`) exists only when `navigator.webdriver` is set.
It has Spanish: its words and a Spanish How to play are in `lunge-line/es.js` (lang.js), with a Language switch on
the menu and the pause screen; the big pixel-font words on the duel canvas (WINS, STAGE 2 OF 5, NEXT GAME) and the
arena names stay English, because the pixel font has no accented letters.

**Reduced motion (December 2026):** when the device asks for less movement (`prefers-reduced-motion`), the view doesn't shake and the full-screen flashes on hits, parries and wins are off (the touched fencer still turns white, so a hit is still clear) (`CALM` in `index.html`; drawing only, read once when the page opens). Everyone else sees the game exactly as before.
