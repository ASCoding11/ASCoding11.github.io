# Fastbreak

`e63334287a3deaa3/fastbreak/` · [All notes](../../README.md)

Fastbreak (Back Room, Arcade section), original full-court basketball against the computer, five on five (or three
on three), in 3D seen from the sideline (one file, three.js from `/lib/three/r187/` + `../autores.js`, Web Audio, no
Firebase except stats.js). Our own take on the TV-style basketball sim: the name, the six teams (Riverton Foxes,
Glacier Bay Orcas, Ember City Drakes, Lakeshore Herons, Prairie Bison, Neon Vipers), their players, art, sounds and
numbers are ours; no real league, team, player or logo. It differs from Rimshot (one-on-one at one hoop, side view):
here it's whole teams, the whole court, both hoops.

**Units** are metres: the court runs along x (baselines ±14.33, sidelines z = ±7.62), hoops at x = ±12.75 with the
rim 3.05 up and the backboard's face at ±13.1; you (team 0) always attack +x, and the camera sits on the near
sideline, so screen-right is +x and screen-up is -z. The painted lines are pro size: a 7.24 m arc, 6.7 m in the
corners, and a 4.88 m lane.

**The code between `// ==core==` and `// ==/core==` is the whole game without the page or the 3D**: it only calls
the small functions named at its top, so a script can cut it out, stub those, set `G.auto` and play whole games to
measure a change (that is how everything below was tuned). It runs 120 steps a second, with the thinking
(`brains()`) every fourth.

**Rules**: tip-off (`startTip()`), then the possession arrow; every restart is a real inbound with 5 seconds to
throw it in; a 24-second shot clock (14 after an offensive rebound off the rim or a foul), 8 seconds to cross half
court, over-and-back, three seconds in the lane, goaltending, stepping out; shooting, reaching, blocking and
charging fouls, team fouls and the bonus, personal fouls and fouling out, free throws with and-ones, and timeouts.
`LENS` scales the foul limits, timeouts and overtime to the quarter length (1, 2, 3, 5 or 12 minutes, 2 by default),
so they still matter in a short game. Left out: defensive three seconds, flagrant and technical fouls, coach's
challenges and any tactics for fouling on purpose. The setup screen can turn fouls off.

**Squads** (`SQUADS`, `makeSquad()`): eight players a team, five starters with a position and three on the bench,
each with twelve ratings from his role (`ARCH`: playmaker, sharpshooter, rim protector...); a rating is a small
nudge around the role's number, the same every game. Energy drains with running and comes back on the bench, tired
players shoot worse and run slower, and `autoSubs` swaps them at dead balls. In three on three the point guard,
small forward and center start.

**Shots fly for real** (`launchShot()`, `stepBall()`): the make or miss is decided at the release, then the ball is
launched on a real arc at the middle of the rim for a make or off it for a miss, and bounces off the rim, the
backboard and the floor, so misses become rebounds. `shotChance()` is the chance by kind of shot, distance, rating,
energy and how well it is guarded (`contestAt()`); `greenW()` turns that into **the green window**, about 5 to 30 ms
either side of the top of the jump and smallest when you're guarded: let go inside it and the shot goes in unless it
is blocked, and outside it the chance falls off the earlier or later you are. The meter shows the same window live,
so a hand in the face visibly shrinks it, and it can be hidden in setup. The timing is measured from the key or
finger event, not the frame, so a slow laptop doesn't make you late. A quick tap is a pump fake.

**Moves**: one move button (F, MOVE, B or the right stick) picks the move from how you're moving: crossover, behind
the back, spin, hesitation or step-back, and can put a defender on the floor (`userMove()`); held near the hoop it
posts up. Shoot does the right thing for the spot: jump shot, floater, layup, euro step (push sideways), hook from
the post, or a dunk. Lob throws an alley-oop to a cutter, Pick calls a big man over for a screen (`callScreen()`),
and 1–5, a tap or click on a teammate, or holding RB on a controller passes to that player. On defense the same
button guards close, Jump contests, and players box out by themselves.

**AI**: offense runs motion, pick and roll, isolation or post-up sets (`offense()`, `spotsFor()`, `handler()`) and
picks shots by what they're worth against the clock; defense plays man to man, a 2-3 zone or a full-court press
(`defense()`), with help at the rim and switches on screens. Each team leans to its own sets and schemes (`TEAMS`),
and the computer changes them during the game; you can choose yours with R or in the pause screen.
With under 0.65 s left in a quarter whoever has the ball lets it go from anywhere, unless that team is ahead in the last
quarter or overtime (near the top of `handler()`; 0.65 because a jump shot leaves the hand at about 0.43).

**Difficulty** (`DIFFS`) is only how the computer plays: how fast it reacts, how close it stays to its men and to a
shooter, how often it helps, goes up for the ball, reaches, drives and plays zone, and how picky it is about shots.

**There is no hidden help for either side**: shots, blocks, steals, fouls, rebounds, running and jumping follow the
same rules whichever team it is (only your own jumpers, floaters, hooks and free throws are decided by your timing),
so keep teams and levels out of those. Your teammates play by `MATES` on every level, and so do both teams when the
computer plays itself. The levels were set with scripted players pressing the real keys, so that Pro is a fair
fight: an average one wins about 81%, 43% and 10% of five-on-five games on Rookie, Pro and All-Star (64%, 34% and
13% in three-on-three), and one with good timing about half on Pro. Thirty-two headless full-length games of the
computer against itself came out at 109 points a team, 47.0% shooting, 36.7% from three on 41% of the shots, 78% at
the line, 26% of misses rebounded by the offense, 12 turnovers per 100 possessions and 68% of baskets assisted.
Behind the title the computer plays itself.

**Saved in this browser only**: `fastbreak:save` (`{ v: 1, mine, opp, diff, len, rec: { rookie, pro, allstar: [wins,
losses] }, mute, size: 5 or 3, fouls, meter, assist }`; the last four are newer and get defaults, so older saves
still load, and both sizes share one record). A part that can't be read goes back to how a new player has it as the
game opens, and the rest stays.

**Stats** (stats.js): `add('wins')` and `max('beat', 1 to 3)` for a win, `add('threes')` and `add('dunks')` for
yours. **On touch screens**: a stick and six buttons whose names follow the moment: Shoot, Pass, Turbo, Move, Pick
and Lob on offense; Jump, Steal, Turbo, Guard and Switch on defense. On a sideways phone (under 500 px
tall) the turbo bar (`#who`) hides while a banner is up, because it lay across the banner's title, and the banner
keeps below the scoreboard.

**Controllers** go through [controls.js](../site/controls.md) (`PAD`): the buttons change with the moment, so `padPoll()` asks `PAD.me` what was
pressed, the shared script does the menus, `HINTS` has `{a}` where the player's own controller names the button, and `table` puts those names in
How to play. **The look** (December 2026):
colours are converted for the lights (`lin()`). Players are the photo-real people of
[peoplekit](../site/peoplekit.md) (`../peoplekit/people.js`, body `hoops`), one skinned mesh each; if their files are
blocked or take more than 12 seconds, everyone is an `MK.human` from `../modelkit.js` instead (`real()` decides once, with
the first man). `human(o, mem)` makes either from the same look, `faceOf()` gives each squad spot the same head every game
(picked by skin tone from `FACE_POOL`, hardly any twins in a team; half-size pictures, and the full-size face only for the player in
the Locker, `rig.sharpen()` in `locker.js`) and `sizePeople()` tells each how big he is on screen.
Each has a kit texture per team (`kitTex()`: number, name and one of six patterns) and a fixed look per squad
spot, so a player is the same person every game; `dress()` changes a rig over when someone subs in (see **The start**).
`animatePlayers()` poses them from the state the simulation already keeps, and the ball is drawn at `ballAt`, eased
off the simulated ball so it meets the hand; neither changes where anyone is or whether a shot drops. The arena
(stands, rails, LED boards, hoops) is built once and joined, and the fans are instanced (`MK.crowd` with
`people: true`, [photographs of the photo-real people](../site/peoplekit.md)): two triangles each, which pays for the ten players. The LED boards are one mesh, and
so are the backboards; the nets, the lamps' glow and the soft spots under the players and the ball are instanced.

**The shadows** come from `shade`, one instanced mesh with a plain round shape inside each limb of every player
(`shapes()`, `castShadows()`), so the ten figures are drawn once a frame, not twice; a new bone or prop needs its own
shape there to cast a shadow. `shade` itself is sent to the graphics chip for the shadows only. Phones and Low get
half-size pictures for the people, simpler lighting, fewer rows and no reflections or real shadows. About 21 draw calls and
117,000 triangles on High in play, and about 20 calls and 37,000 triangles on a phone; three on three is lighter.

**The start** (December 2026). The menu is plain HTML and is there before the scripts are: a small script right under
it fills in your record and remembers a button pressed too early (`soon`). Behind it `building()` makes the court and
the ten starters in steps of about 10 ms (`run()`, `STAGE`), asks for the shaders without waiting for them, and draws
everything once onto a picture of 4 dots nobody sees (`drawOnce()`, `unseen()`); only then does `arrive()` start the
game behind the menu. The six on the bench follow, one small step a picture (`bench()`): behind the menu, while
paused, during the tip-off and while the ball is dead. Tip off and Play again start at once if both teams and the
floor are there; someone who presses before that, or picks other teams, waits behind the loading screen (`kickOff()`). While it waits, `loadSay()` says under the name what for: "Loading the players" with a moving bar while the people's files come in (side by side, so there is nothing to count), then "Getting the game ready" with a bar that fills with what has been made. It shows only after 0.7 s.
Tests don't wait: a game started before that makes whatever is missing itself (`allNow()`, from `dress()`). What has to
stay true:
- **The men and the floor stay for the next game.** `newSquads()` makes new squads and `handOn()` gives them the last
  ones' figures, put back as they were made; a new thing that changes a figure has to be put back there too. A figure
  is thrown away when his team isn't playing, or changes sides (your side can wear a look), and `undress()` is still
  how the Locker has everybody made again. `isLaid()` says whether the floor is right for these teams and this court.
- **Pictures are held once.** `send()` gives a shirt or the floor to the graphics chip and empties its canvas, so
  `repaint()` paints them again when the chip has lost them. The Locker has its own renderer: `figure()` without `ours`
  gives it a copy that keeps its canvas, and `drawCourt()` gives it a floor of its own.
- **Nothing is drawn while paused** after the first two pictures. Whatever changes what a paused game shows calls `stir()`.
- **What is behind is drawn last**: the men and fans, then the arena, the floor and the ground (`renderOrder`), so no dot
  is worked out just to be painted over. The soft spot under the ball has a fixed `boundingSphere`, because three.js
  sorts see-through things by it and the spot has to lie over the ring.
- `G.simT` counts the seconds played, for the speed check.

**Looks** (`fastbreak/locker.js`, the shared Locker, fetched only for someone who may see it): 50 shoes, jerseys,
balls, courts and celebrations, drawn with `lookfx.js` and `sportlooks.js` through the `LKF` hooks in `index.html`
(`window.FastLooks`, empty for everyone else). Looks only: nothing between `// ==core==` and `// ==/core==` reads
them. Your whole team wears your shoes (`SHOE`, modelled round the foot by `sportlooks.js`'s `shoe()` and joined to
the figure through `MK.human`'s `extra`) and jersey (`JERSEY`, painted by `kitOf()` with the player's own number and
the team's letters; `cloth()` adds what glows or shifts); when the two teams' colours come close, `apart()` puts the
other team in a light or dark strip, and the scoreboard's team pill takes the jersey's colour. Only the player you
control leaves a shoe trail. A court (`COURT`) is handed to the game's own `drawCourt()`, so every line is where it
always is; three of them have no roof: `skyMaker()` draws the sky once into a picture (the aurora again 14 times a
second), which the dome and the floor's reflection both look up, and `cutStands()` leaves only the front rows. A
celebration (`ACT`, a pose, and `extras()`, what flies about) moves only the drawing, after your team's baskets, and
gives way when that player is jumping, down or in contact; after a win your five celebrate in front of the camera
for about three seconds before the results card (a tap or key skips it). `window.__lockers.fastbreak` puts looks on
in tests. A test hook (`window.__fb`) exists only when `navigator.webdriver` is set.

**Spanish (December 2026):** `es.js` has the game's words for [lang.js](../site/lang.md), which changes them on the page by itself; the
EN | ES switch is the last line of the setup. A new message, play or referee's call needs its line there. Lines the game puts together
from pieces (the quarter names, the hint bar, the shot timing, the player of the game) go through `WORDS` in `index.html`, which looks the
pieces up in `es.js`. Team names, player names, positions (PG, SG and so on) and the signs painted in the arena stay in English. The
controller's button list has its own words in `es.js` too.
