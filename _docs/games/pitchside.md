# Pitchside

`e63334287a3deaa3/pitchside/` · [All notes](../../README.md)

Pitchside (Back Room, Arcade section; first released December 2026, the laws of the game, squads and set pieces
added later that month), original eleven-a-side soccer against the computer, in 3D from a high sideline camera like
a TV broadcast, played on the keyboard, a controller or a phone (one file, three.js from `/lib/three/r187/` +
`../autores.js`, Web Audio, no Firebase except stats.js). Our own take on the genre: the name, the six clubs
(Northgate Rovers, Bayside Albion, Old Mill United, Pine Valley Athletic, Copper Hill Town, Riverside Wanderers),
every player's name, the ad boards (PITCHSIDE, KICK OFF, MATCHDAY, GOLAZO), art, sounds and numbers are ours; no
real league, club, player or badge.

**Units** are metres on a full-size pitch: it runs along x (goal lines at x = ±52.5, touchlines at z = ±34; boxes
16.5 deep and 40.3 wide, goals 7.32 × 2.44 with 2 m deep nets); you (team 0) always attack +x in both halves, and
the camera sits high on the near touchline (+z) and follows the ball, so screen-right is +x and screen-up is -z (on
an upright phone it looks down from higher up). A team's own frame is x × `sgn(team)`.

**Match flow** (`G.mode`: `title`, `live`, `dead` while everyone walks to a restart, `break`, `so` for a shoot-out,
`over`): two halves of 2, 4 or 6 minutes (the clock shows match minutes and stops while a restart waits), then
stoppage time shown on a board (`clock()`: a minute or two plus the goals, changes, cards and fouls that half; the
referee lets an attack finish). A league match can end level; a cup match (`SAVE.type`) goes to two 15-minute
periods of extra time and then a penalty shoot-out. `stopPlay()` blows up, `layout()` says where each man goes (the
box for a corner, a wall and a line for a free kick), `doRestart()` waits for the taker and the wall, and the
computer takes its own after about a second while yours wait for you. Nobody from the other side may stand within
9.15 m (2 m at a throw).

**Laws**, each with a switch in the setup's Rules and tactics: **offside** (`judgeOffside()` marks everyone past the
ball, the halfway line and the second-last opponent at the instant the ball is played, never from a throw-in, corner
or goal kick; it's only given if a marked man plays the ball or stands in the keeper's way at a goal; a tackle or a
new pass clears it), with the assistant's flag, a line across the grass and an indirect free kick; **fouls and
cards** (`tackle()`, `slideHit()`, `foul()`: a slide is a foul when the leading foot reaches the man before the
ball, a standing tackle by a chance that rises from behind and at speed; `sev` over 0.92 is a yellow and over 1.2 a
red, a clear run at goal stopped is a red, or a yellow with a penalty, and the third foul is usually booked;
`stepAdv()` plays advantage for up to 2 seconds and keeps the card for the next whistle). A man sent off walks, his
side plays on with ten and a forward drops into a hole at the back; a keeper sent off is replaced by the reserve
keeper for a forward, or by an outfield player if there are no changes left; under seven players the match is
abandoned as a 3–0 defeat. Nothing scores straight from a throw-in or an indirect free kick, and a taker can't play
the ball twice (`b.nog`, `b.two`). Not modelled: handball, back-pass free kicks (the keeper just plays it with his
feet), injuries, a VAR check and wind or rain.

**Set pieces** (`G.sp`, `beginSP()`, `stepSP()`, `strike()`): a penalty, or a direct free kick inside about 34 m,
opens a view over the taker's shoulder with a ring to aim, the ball's path dotted in, bend and power; against you a
penalty is yours to save by holding a side (the taker's run-up usually gives it away, less often on a higher
difficulty). About three in four penalties go in.

**Teams**: `TEAMS` holds each club's colours, shape (`form`), boldness (`ment`), strengths (`st`) and 18 surnames;
`squadOf()` turns them into ratings by position (`RATE`: pace, shooting, passing, dribbling, defending, physical,
goalkeeping), always the same for the same man, and `tune()` turns ratings into what the simulation uses. `FORMS`
has 4-4-2, 4-3-3, 4-2-3-1, 3-5-2 and 5-3-2; `homeSpot()` puts everyone off the ball at his place in the shape, moved
with the ball, the offside line and the approach (defensive, balanced or attacking, `G.tac`), with defenders picking
up the man in their zone (`mark`) and forwards holding the line; `plan()` picks who chases a loose ball, who presses
(one, two on World Class) and who makes a run in behind.

**Legs and changes**: sprinting burns a player's wind (the small bar over your man, back in seconds) and slowly his
fitness for the match; five changes each (a sixth in extra time), made by the bench from the 55th minute or by you
on the team sheet (T, or Team on the pause and half-time screens), at the next stoppage; the computer also attacks
late when it's behind and sits back when it's ahead.

**The computer on the ball** (`holderAI()`): shoots inside about 26 m, crosses from wide, plays a runner in, passes
when pressed (`bestPass()` scores teammates by progress, a clear lane, room and whether they look onside), clears
under pressure, tries a skill move now and then, and otherwise dribbles toward the gap with the most room.

**The ball** (`flyBall()`, `stepBall()`) flies with gravity, a little drag and bend (`b.curl`, `b.dip`), bounces,
and rolls with constant friction (`FR`, 4.2 m/s²), so a ground pass is struck at the speed that makes it arrive at
about 9 m/s (through balls 5.5, driven passes 14); lobs and crosses land on the receiver. It hits the posts and
crossbar (`collideSeg()`), bodies (`blockShot()`), and a goal ball stays in the net. A player within 0.85 m of a low
loose ball takes it (`control()`); a pass going by an opponent is cut out by a chance (`read`), and a dropping ball
between 1.05 and 2.35 m up is headed (`header()`).

**Keepers** (`keeperAI()`, `keeperTouch()`) stand on the line between the ball and the middle of the goal, sweep up
behind the line, come out to a man clean through, shuffle across to a shot and dive in its last half second (diving
at first sight used to leave them on the floor for slow shots), then save by a chance set by `gk`, the ball's speed,
the distance and how far they stretch, holding it, turning it behind or pushing it back out.

**Shots** (`shoot()`): power 0–1 sets the speed (15–32 m/s) and height; over 0.88 the shot starts to sail; the error
grows with distance, pressure, sprinting and tired legs. Measured headless, unopposed from 18 m against the Pro
keeper: power 0.3 scores about 26%, 0.6 36%, 0.85 51% and full power 12% (mostly over); at 0.77 it's 62% from 12 m
and 27% from 24 m, a curled shot is as good from 18 m, a chip scores 13% past a keeper on his line and 84% when he's
8 m off it, and a well-aimed free kick from 22 m about 20%.

**Controls** (you control the player with the green ring and the number chip (`markMe()`), which waits at the screen
edge with an arrow when he's off camera; the ring under the teammate a pass would go to turns red when he's offside;
the box bottom left shows the keys for the moment, `keyGuide()`, H hides it): WASD or the arrows, Shift to sprint;
with the ball J passes, L plays a through ball, I a lob or cross, hold K or Space to shoot (or to clear it near your
own goal), E changes the next pass or shot to driven or curled, Q to a one-two or a chip, F is a skill move (ahead a
step-over, sideways a ball roll, back a drag-back); pressed before the ball arrives, J and K play it first time.
Without it J tackles and, held, closes down, K slides, Q switches, hold E to call a second man, hold F to jockey. 1,
2 and 3 set the approach. A controller ([controls.js](../site/controls.md): `PAD`, asked in `readPad()`) has A pass, B shoot, X lob, Y through ball, LB
and RB as Q and E, LT jockey, RT sprint, the right stick for skill moves, and works the menus; prompts name its
buttons once one is touched. Control follows your passes to the receiver, moves to whoever wins the ball for your
team, and jumps to the teammate nearest the ball when play runs 18 m away (`autoSwitch()`). Your standing tackle
reaches 2.4 m with a short lunge (the computer's 1.8 m). The power bar marks the sweet zone (0.66–0.88).

**On touch screens**: a stick and six fixed buttons that change with the moment (`TBTN`, `modeNow()`): SKILL, LOB,
THRU, SPRINT, PASS and SHOOT with the ball (hold SHOOT and slide your thumb up to chip, left to curl); HELP, SWITCH,
JOCKEY, SPRINT, SLIDE and TACKLE without it; CROSS, CURL, PASS and SHOOT at a free kick. How to play has two
versions of the control parts: `.tc` names these buttons and shows on touch screens, `.kb` names the keys and is
hidden on phones (a touch laptop gets both, buttons first), `.nt` is the short phone note computers keep. Change a
control in both. While a menu is open on a touch screen the banner is hidden, or it showed through PAUSED.

**The look**: players and officials are photo-real people from `../peoplekit/people.js` ([notes](../site/peoplekit.md)) in
the game's own kits, socks and boots (`buildMesh()`, `human()`). Their files load behind the menu; if they fail, or take
over 12 seconds, everyone is an `MK.human` from `../modelkit.js` instead, with the same kit, so keep both working.
`faceOf()` shares 15 faces out over a club's eighteen so that few look alike; each club has its own cloth pattern (`kitTex()`: hoops, stripes, a sash, thin hoops, halves,
chevrons) with a crest, a number front and back and the surname; face, height, skin and boots are fixed by club and
place in the squad, so a club always fields the same men. A player is one draw call. `animatePlayers()` fills a pose
from what the simulation says (`MK.stride()` for running, then jockeying, the shot wind-up, strike and
follow-through, poke tackles, slides, falls, headers, the keeper's set stance, dives and catches with both hands on
the ball, throw-ins, celebrations) and eases to it; it only draws, apart from counting `p.ph`, which `stepBall()`
uses for the dribble, so keep that line. During a throw-in the ball is drawn over the taker's head (`ballOff`) while
the simulation still has it at his feet. The referee and two assistants (`officials`, `moveOfficials()`) are drawing
only: the simulation never looks at them. A goal is followed by a short replay from the side of the box that any key
skips (`REC`: 30 frames a second of plain numbers for the last 8 seconds, put back into the players while the
simulation waits). Stands (`stand()`) are stepped rows with an LED ribbon, a roof on trusses and floodlight masts,
filled by `MK.crowd({ far: true, people: true })` (about 9,600 fans on computers, 5,500 on phones, one draw call a stand) who get
up when `roar()` or `G.cheer` says so. There's also a sky dome with a hazy town and parkland under the skyline, seen
in the gaps between the stands (its clouds are painted three times, one picture-width apart, so there is no line
where the picture's ends meet), a mowed pitch with worn goalmouths, contact shadows and a close camera on the scorer
(`G.cele`). In play it draws about 35 calls and 40,000 triangles on computers, shadows included (46 and 62,000 in the busiest
moments), and about 30 and 30,000 on phones; before the photo-real people it was 36 and 90,000 on computers. What they cost
is the download (the limit in `budgets-computer.json` was raised for it); a simulated second costs about 2 ms. Computers load the heads
half-size (`small: 'heads'`), and only the player in the Locker gets the full-size face (`rig.sharpen()` in `buildMesh`).
Two functions keep it there. A photo-real player has three sizes of his own (`m.size()`). `slim()` gives every `MK.human` body a second, coarser list of triangles over the same points,
used for every shadow and for anyone under `SMALL` drawn pixels tall, so a player is still one shape and one draw
call. `lighten()` runs after the camera moves and picks who gets it, and leaves out any stand, and the shadow of any
player or goal, that is out of the picture. The default camera is a lower, closer TV camera; C switches to the old
wide one (saved as `cam: 'wide'`). The scene has no fog: it misfired on some frames and washed out the far half of
the pitch.

**Loading**: the menu is plain HTML and shows before the scripts are in; a small script under it fills in the sound
and the record and remembers a button pressed that early (`early`), which is pressed again at the end of the main
script. Behind it `building()` makes the officials, 22 men and the grass in steps of about 10 ms (`run()`, `STAGE`),
waits up to 1.5 s for the lettering, gets every shader ready one by one (`shaders()`) and draws each thing once onto
a picture of 4 dots nobody sees (`drawOnce()`); only then does `arrive()` start the match behind the menu. Kick off
before that, or with other clubs, waits behind the loading screen (`kickOff()`). While it waits, `loadSay()` says under the name what for:
the people's files (a bar that only moves, as they all come in side by side), then the match itself (a bar filled by
how much of `toMake()` is done, never guessed). Neither shows for a wait under 0.7 s. Tests don't wait: `startGame()`
calls `finish()`, which makes the rest at once. Anything new that is drawn in a match should be in the scene when
`drawOnce()` runs, or its first showing is a hitch. Both waits for the graphics chip end after about a
second, so one that never answers can't keep a player out (and the tests' own clock can't run out first).

**What is kept**: the men stay for the next match (`spare`, `fits()`, `manFor()`, which puts one back as he was on
the day he was made, so anything new that a match changes on a man has to be reset there); men and kits of clubs no
longer playing are thrown away in `newPlayers()`. The grass is painted again only when the home club or the look's
mowing changes (`setPitch()`, `cut()`). `send()` gives a kit or the grass to the graphics chip and empties its
canvas (they were 110 MB, held twice), so nothing may draw on that canvas later: paint a new one, as `repaint()`
does when the lettering comes late or the browser loses its graphics. Only the game's own kits and grass go
premultiplied (`solid`); some of a look's shirts glow where the picture is see-through and would come out dark. The
Locker has its own renderer, so it asks `kitTex()` for a copy that keeps its canvas (`fine`).

**Drawing order**: the pitch, the ground around it and the sky are drawn last (`renderOrder` 1 to 3), only where
nothing covers them, which saves about a fifth of a picture. A paused match is drawn twice and then not at all;
whatever changes the picture while it is paused has to call `stir()` (clicks, keys, a resize and new looks do). Not
solved: on a computer that draws without a graphics card, at the lowest sharpness, the far part of the grass now and
then shows as flat green for a moment. It did that before too, and lowering the ground under the pitch doesn't cure it.

**Difficulty** (`DIFFS`: Amateur, Pro, World Class) changes only the computer's team: pace, thinking time, tackling,
shooting, passing, marking, reading passes, its keeper and how many close you down. Your AI teammates and keeper use
`MINE`.

**Tuning**: computer against computer on Pro with 4-minute halves gives about 3.2 goals, 21 shots (39% on target),
77% of passes completed, 11 or 12 fouls, 2 yellows, a red every 7 or 8 matches, 6 corners and 1.4 offsides. Goals,
shots, the share on target and reds are set near a real 90 minutes; fouls, yellows, corners and offsides are about
half of it, because the match is a tenth as long. Everything follows the time played, so 2-minute halves give about
half as much and 6-minute halves half as much again. Change one number at a time and measure over at least 24
matches. Behind the title the computer plays itself.

**Saved in this browser only**: `pitchside:save` (`{ v: 1, mine, opp, diff, len, rec: { amateur, pro, world: [wins,
draws, losses] }, mute, keys, cam, type, form, ment, offside, fouls, replay, subs }`; everything after `mute` may be
missing in an older save and has a default). A part that can't be read goes back to how a new player has it as the
game opens, and the rest stays. A shoot-out win counts as a win.

**Stats** (stats.js): `add('wins')` and `max('beat', 1 to 3)` for a win, `add('goals')` for each of your team's
goals (not shoot-out kicks); the Leaderboards show Wins and Goals. **Looks** (`pitchside/locker.js`, the shared
Locker, fetched only for someone who may see it): 60 kits, boots, balls, stadiums, tifos, anthems and goal
celebrations, drawn with `lookfx.js` and `sportlooks.js` through the `LKF` hooks in `index.html`
(`window.PitchLooks`, empty for everyone else). Looks only: the simulation never reads them. Your whole team wears
your kit (`KIT`, painted by `kitOf()` with each player's own name and number) and boots (`BOOT`, on
`sportlooks.js`'s `shoe()`); when the kit is close to the other team's colour, `strip()` puts them in a light or
dark one. A ball (`BALL`) is a texture on the game's own ball, the same size, and only the four rarest leave a
trail; the four rarest boots leave one behind the player you control. A stadium (`GROUND`) is paint handed to the
game's own `drawPitch()`, so every line is where it always is, plus lights and new stands (`stadium()`), a sky from
`skyMaker()` and what the light does on the grass (`FXP`). A tifo (`TIFO`) is the picture your fans hold up at the
title, in the line-up, after your goals and after a win, and it drops within a second of play going on (`TUP`). With
a tifo or an anthem on, the teams line up before kick-off for five to eight seconds (`F.intro()`, any key, tap or
button skips it); an anthem (`TUNE`, original tunes played with Web Audio) plays then and a few bars of it after
your goals and wins, and stays silent when the sound is off. A celebration (`ACT`, a pose, and `extras()`, what
flies about) moves only the drawing, fits inside the pause the game takes after a goal, and has whoever stands in
front of the scorer drawn a step aside; after a win your team celebrates in front of the camera for about three
seconds before the results card (a tap or key skips it). `window.__lockers.pitchside` puts looks on in tests. A test
hook (`window.__ps`) exists only when `navigator.webdriver` is set.

**Spanish (December 2026):** `es.js` has the game's words for [lang.js](../site/lang.md), which changes them on the page by itself; the
EN | ES switch is the last line of the setup. A new message, banner or hint needs its line there, in capitals if it is a title in the
corner box, because the game makes those upper case first. The names of the keys and touch buttons inside a hint go through `WORDS` in
`index.html`, which looks them up in `es.js`. Team names, player names and formations stay as they are. The controller's button list has
its own words in `es.js` too.
