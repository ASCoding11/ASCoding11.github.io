# Blitzline

`e63334287a3deaa3/blitzline/` · [All notes](../../README.md)

Blitzline (Back Room, Arcade section), original eleven-on-eleven American football against the computer, in 3D under
stadium lights (one file, three.js from `/lib/three/r187/` + `../autores.js` + `../modelkit.js` +
`../peoplekit/people.js`, Web Audio, no Firebase except stats.js). The name, the six teams (Saltmarsh Gulls, Ironvale Forge, Brightwater Otters, Redrock
Rattlers, Northpine Moose, Volt City Meteors), plays, art, sounds and numbers are ours; no real league, team, player
or logo. Rebuilt in December 2026 from an arcade game (eight a side, alternating drives, a touchdown worth 7) into a
football sim.

**Units** are yards: the field runs along z (your goal line z = 0, theirs z = 100, end zones to -10 and 110,
sidelines x = ±26.67, hashes ±3.08). You (team 0) always attack +z and the camera always sits behind you, so
screen-up is +z and screen-right is -x (the teams don't change ends at the quarters); the field texture is drawn on
a canvas and the plane is turned so the canvas top is the far end.

**Match** (`G`, `G.mode`: choice, call, presnap, kick, live, dead, break, half, over; `G.kind`: scrim, kickoff,
onside, punt, fg, xp): coin toss, kickoffs from the 35 with returns and touchbacks to the 35 (the professional rule
since 2025), four quarters of 2:00, 2:30 or 6:00 (Quick, Standard, Long). `SAVE.qlen` holds which: 3, 4 or 6,
numbers that were once the drives a side and then the minutes, and `QMIN` says what they are worth now, so an old
save keeps the length it picked (one with only `len` gets the same name, and `len` is left as it was), halftime with
the other side receiving, three timeouts a half, a two-minute warning (Long only: `twoMinute` needs quarters over
three minutes), and overtime in which each side gets the ball once before the next score wins. The game clock
(`clockTick`) runs between plays unless the last one was incomplete, went out of bounds (it restarts at the ready
signal, except late in a half) or changed sides. The play clock is 40 seconds (25 after a stoppage); the
**accelerated clock** (`skipHuddle`) jumps both clocks forward as soon as a play is called, to 15 on the play clock
for you and 12 for the computer, except at the end of a half (`hurry`: the last two minutes at most, less in a short
quarter: the last minute of a 2:30 half, the last 75 seconds of a game a side is not winning).

**Length**: a Standard game is meant to take about as long as the old four-drive one did, about 6½ minutes for a
player who takes a few seconds over each play, with about 36 plays and 7 drives in all (Quick: 5½ minutes and 31
plays; Long: 13 minutes and 74). The waits are `G.deadFor` (after a play), `G.snapAt` (the computer's snap),
`K.wait` (its kicks) and `later` (breaks); Space, A or a tap on the field cuts any of them short (`userAction`). If
nobody picks a play in time the coach sends one in. Touchdown 6, then a kick for 1 or a play from the 2 for 2; field
goal 3 (a needle swings across a bar, stop it in the green, which narrows with distance); safety 2 and a free kick.
Fourth down, tries, onside kicks, kneeling, spiking and timeouts by the computer are in `fourthDown`, `tryNow`,
`kickoff`, `cpuPlay` and `cpuTimeout`.

**Playbook** (`FORMS`, `PLAYS`, `DPLAYS`, `ZONES`): 21 plays from five formations (Shotgun, Singleback, I-Form,
Empty, Goal line) with routes in offense coordinates (`rx` across from the ball, + = the offense's right; `d`
depth), plus Kneel, Spike, Punt and Field goal; eight defenses (Man, Cover 2, Cover 3, Prevent, Blitz, Zone Blitz,
All-Out Blitz, Goal Line). The play screen shows them as cards with SVG diagrams drawn from the same data; its first
tab is the coach's pick (`coachOffense`, `coachDefense`), one press of Space or a tap.

**Simulation** (`sim()`, 120 steps a second): every player steers toward a goal (`moveTo`) with an acceleration
limit; before the snap each blocker is given a man (`assignBlocks`), and rushers get free after their own shed time
(`shed`, scaled by difficulty); tackles are rolled once per contact (`tackles()`), and each move (`MOVE`: juke,
spin, stiff arm, truck, dive) is good against a tackler from a different side. Hard hits and trucking can cause a
fumble, and the ball is then loose until someone falls on it. A tapped throw is a lob, held for 0.17 seconds a
bullet; the error grows with pressure and movement, and at arrival (`resolveCatch()`) a defender who got there first
can intercept or knock it away. The computer's quarterback weighs each receiver's chance of a catch against the gain
(`cpuQB`) and throws it away under pressure.

**Penalties** (`FOUL`, `SAVE.pen`, a switch in setup, on by default): false start, offside, delay of game, holding
and pass interference, accepted or declined automatically by whoever was fouled (`wantFoul`). Not modelled: blocked
kicks, intentional grounding, facemask, roughing, kick-catch interference and running back a failed two-point try.

**Controls**: keyboard, touch (`setButtons` swaps the buttons with the moment) and a controller through
[controls.js](../site/controls.md) (`GPAD`, because `PAD` is the field's border). Its buttons change with the moment too, so `pollPad` asks
`GPAD.me` what was pressed, on the play screen as well; the shared script does the other screens. `HINTS` holds the wording for each, with
`{a}` where the player's own controller names the button, `iconTex` draws those names over the receivers and `table` puts them in How to play. **Drawing**: 22 players cost about the same as the old 16 because linemen,
linebackers and the kicker use half-size kit textures (`farMan()`; the fallback players a low-detail body too).

**Storage**: `localStorage['blitzline:save']` (`mine`, `opp`, `diff`, `len`, `qlen`, `pen`, `rec` wins and losses by
difficulty, `mute`). **Difficulty** (`DIFFS`: Rookie, Pro, All-Star) scales the computer's speed, tackling,
coverage, pass rush, reactions and interceptions, and on your side how often your moves work (`juke`), how well your
team tackles and picks passes off (`userTk`), how fast sprint runs out (`stam`) and how wide the kick meter's green
is (`fgWin`). In headless games of the computer against itself (`G.auto = true`, Standard length, 100 games each)
your side wins 58% on Rookie, 29% on Pro and 4% on All-Star. With a modelled average player in charge of your side
it is about 78%, 47% and 13%, with 13 to 15 points between the two sides and one game in ten (Rookie, All-Star) to
one in seven (Pro) going to overtime. `intc` is how often the computer picks off a throw it gets to first (about 5%
of an average player's throws on Pro), and `front` how fast your side gets off its blocks against the run (lower is
slower; set so the computer gains 3 to 5 yards a carry at every level). A computer side one point down after a
touchdown in the last 45 seconds usually goes for two. `help` only counts for throws you make: how much your
receivers win a ball a defender is also near.

**Tuning**: the code between `// ---------- teams (all made up)` and the renderer, and between
`// ---------- game state` and `// ---------- HUD`, touches no page, so Node can run it with stand-ins for the
sound, scene and screen functions; set `G.log = []` to collect every play. Two level teams (every scale at 1) came
out at 63% completions, 7.2 yards an attempt, 3% picked off, 6.4% of dropbacks sacked, 4.6 yards a carry, 42% of
third downs made, 23.5 points and 3.6 penalties a team per 60 minutes, close to the professional game.

**The look** (December 2026): players are the photo-real people of [peoplekit](../site/peoplekit.md) (`buildMesh`):
its `kit` body and ten of its heads (`FACES`, none with loose hair; `faceOf()` picks by team and number, no two alike
in a team until the ten run out; half-size pictures, and the full-size face only for the player in the Locker, `rig.sharpen()`). The game shapes them for football with the kit's options: shoulder, thigh and knee
pads (`pads`), extra arm, belly and thigh for linemen and linebackers and less for receivers and backs (`girth`),
long tight trousers with a belt and stripe (`trousers`), sleeves arm by arm (`armSleeves`), and `helmet`, which draws
in whatever of a head would come through the shell. The helmet's paint, stripe and team badge (`LOGO`) share the kit
texture with the shirt and number (`kitTex`, numbers 1.16 times bigger on the real chest), and the helmet, face mask,
chin strap, visor and towel are `extra` parts joined into his own mesh (`oneMesh`), so a player is still one draw call.
They look the same every game. Phones and slow computers take the half-size pictures (`small`); `building()` waits up
to 12 seconds for the files and carries on with the old `MK.human` players (from `../modelkit.js`, same kit, about
8,400 triangles on computers and 4,000 on phones) if they are blocked or late.
`animatePlayers()` fills in a pose from what the simulation says he is doing and eases to it: a run cycle matched to
his speed, three-point and two-point stances before the snap, defensive backs backpedalling while facing the
quarterback, the quarterback dropping back with both hands on the ball (`p.df` is only the way he is drawn facing;
`p.face` still belongs to the simulation), the throw (`throwT`), receivers' hands going to the ball, blockers' hands
on the other man's pads (`MK.reach`), dives, falls in the direction of the hit (`fallS`), the kicker's swing
(`kickT`) and a touchdown celebration (the scorer leaps, the camera closes in, fireworks over the posts, the big
screen says TOUCHDOWN). `drawBall()` puts the ball in whichever hands have it and eases it across when it changes
hands. The field texture includes a white out-of-bounds border, end zones in the team colour with pinstripes, a
double-width goal line, arrows by the numbers and the coaching boxes; orange pylons stand at the end-zone corners,
orange down markers on the right sideline show the ball, the line to gain and the down, a yellow curtain rises at
the goal line as the carrier nears it (`boundaryGlow`) and the sideline glows red when he's about to step out. The
stadium is one bowl with rounded corners swept round the field (`bowl()`, `sweep()`): two stepped decks, light
boards, a roof, light towers, a sky with stars and a big screen with the score (`drawJumbo`). Its fans (about 14,000
on computers, 8,000 on phones) are `MK.crowd` with `far: true, people: true` ([photographs of the photo-real people](../site/peoplekit.md)), one draw call of little pictures that stand and wave
when `roar()` plays; each sideline has benches and players in the colours of whoever is playing (`sideline()`).
Over a match it averages about 65 draw calls and 155,000 triangles on computers, shadows included, and 45 and 73,000
on phones (the code-made players were 187,000 and 113,000).

**Loading** (December 2026): the menu is plain HTML and shows before the scripts are in; a small script under it fills
in the record and the sound button and remembers a button pressed that early (`soon`), which is pressed again at the
end of the main script. Behind it `building()` asks the browser for the shaders (`askShaders()`), waits up to 1.5 s
for the lettering, paints the field (`paintField()`, a generator), then makes the sidelines and the 22 men in steps of
about 10 ms (`run()`, `STAGE`), gets every shader ready one by one (`shaders()`) and draws each thing once onto a
picture of 4 dots nobody sees (`drawOnce()`); only then does `arrive()` show the field behind the menu. The other men
of the two teams (28 more, for kicks and other formations) are made after that in small steps by `nextRig()`, never
while a play is live, kickoff men first (`queueRigs()`); one needed sooner is made on the spot by `getMesh()`. `nextRig()`
works 2 ms in one picture, or 6 on a computer that draws slowly (`frameMs`); with more than that a busy computer
stutters through the coin toss. Kick off starts at once if the field and nearly all the 22 are there. Before
that, or with other teams, it waits behind the loading screen (`kickOff()`). After 0.7 seconds that screen says what it is waiting for, with a bar (`loadSay()`): "Loading the players" while the people's files download, then "Getting the game ready" as the players and the field are made. Tests don't wait: `startGame()` calls
`allNow()`, which makes the rest at once. Anything new that is drawn in a game should be in the scene when
`drawOnce()` runs, or its first showing is a hitch. Every wait for the graphics chip has a limit of about a second, so
one that never answers can't keep a player out.

**What is kept**: field, sidelines, men and kits stay for the next game; those of teams no longer playing are thrown
away (`freeRigs()`, `layField()`). `send()` gives a kit or the field to the graphics chip and empties its canvas (they
were 130 MB, held twice), so nothing may draw on that canvas later: paint a new one, as `repaint()` does when the
lettering comes late or the browser loses its graphics. Only the game's own kits and field go premultiplied (`solid`),
never a look's: some of those glow where the picture is see-through and would come out dark. The Locker has its own
renderer, so it asks `kitTex()` for a copy that keeps its canvas (`fine`, a name ending in `+`), and paints its own
field with `drawField()`.

**Sizes**: `lighten()` runs after the camera moves (on phones too), tells each photo-real player how tall he is on
screen (`size(px)`, one of peoplekit's three levels) and, on computers, leaves out the shadow of anyone who is out of
the picture together with his shadow.

**Second bodies** (only the old `MK.human` fallback players): `slim()` (computers only) gives every body two more lists of triangles over the same points: a
coarse one for anyone under `SMALL` drawn pixels tall, and one for every shadow. They are made once the field is up
(`toSlim`, `nextRig()`); until then a man is drawn in full. Three things must stay as they are, because each showed
when it was wrong: the thin parts lying on the body (belt, cuffs, socks) and the head keep every triangle, the coarse
leg stops at the top of its sock, and the helmet's lining is in the shadow list (a shadow is drawn from the far side
of a shape, and an open shell has none). `lighten()` picks who gets which.

**Drawing order**: the field, the ground around it and the sky are drawn last (`renderOrder` 1 to 3), only where
nothing covers them. A paused game is drawn twice and then not at all; whatever changes the picture while it is paused
has to call `stir()` (clicks, keys, a resize and new looks do). `G.simT` counts the seconds played, for the speed
check only.

**Saved in this browser only**: `blitzline:save`
(`{ v: 1, mine, opp, diff, len, rec: { rookie, pro, allstar: [wins, losses] }, mute }`). A part that can't be read goes
back to how a new player has it as the game opens, and the rest stays. **Stats** (stats.js):
`add('wins')` and `max('beat', 1 to 3)` for a win, `add('tds')` for each of your touchdowns.

**On touch screens** (`body.touch`): a stick at the bottom left and buttons at the bottom right that change with the
moment (Snap; the four receivers' shapes and Sprint while passing; Juke and Sprint with the ball; Dive, Switch and
Sprint on defense; Kick); in portrait the camera looks down from higher up so the wide receivers stay on screen.

**Looks** (`blitzline/locker.js`, the shared Locker, fetched only for someone who may see it): 50 uniforms, helmets,
cleats, stadiums and touchdown celebrations, drawn with `lookfx.js` and `sportlooks.js` through the `LKF` hooks in
`index.html` (`window.BlitzLooks`, empty for everyone else). Looks only: the simulation never reads them. Your whole
team wears your uniform (`UNI`, painted by `shirtOf()` with each player's own number), helmet (`HELM`, painted on
the same picture; three have a visor and one a crown) and cleats (`CLEAT`, on `sportlooks.js`'s `shoe()`); when the
uniform is close to the other team's colour, `strip()` puts them in a light or dark one. Only the player you control
leaves a trail, and only with the four rarest cleats. A stadium (`FIELD`) is paint handed to the game's own
`drawField()`, so every line and number is where it always is and the end zones stay in the teams' colours, plus
lights and recoloured stands (`stadium()`); four of them stop at the front rows (`cut`) and show a sky from
`skyMaker()`, and `FXF` is what the light does on the grass. A celebration (`ACT`, a pose, and `extras()`, what
flies about) moves only the drawing, fits inside the 2.2 seconds the game waits after a touchdown, and has whoever
stands in front of the scorer drawn a step aside; after a win your team celebrates in front of the camera for about
three seconds before the results card (a tap or key skips it). `window.__lockers.blitzline` puts looks on in tests.
A test hook (`window.__bl`) exists only when `navigator.webdriver` is set; `?shot=title|pass|run|call` on localhost
sets up scenes for pictures.

**Phones held sideways (December 2026):** the hint bar sits at the bottom edge between the stick and the buttons (it used
to lie across the receivers), and the final screen keeps Play again and Menu stuck to the bottom while the stats scroll.

**Spanish (December 2026):** `es.js` has the game's words for [lang.js](../site/lang.md), which changes them on the page by itself; the
EN | ES switch is the last line of Game setup. A new message, play name or official's call needs its line there. Lines the game puts
together from pieces (the down and distance, the hint bar, the call before the snap, the clock) go through `WORDS` in `index.html`,
which looks the pieces up in `es.js`. Shotgun, Singleback, I-Form, team names and the signs painted in the stadium stay in English. The
coach's pick label sits on the play's drawing, so keep it to one line. The controller's button list has its own words at the end of `es.js`.
