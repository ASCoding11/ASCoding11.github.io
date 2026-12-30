# Rimshot

`e63334287a3deaa3/rimshot/` · [All notes](../../README.md)

Rimshot (Back Room), one-on-one basketball at a single hoop, in side view, for one player against a bot, two players
on one computer, or two players online (one file, one canvas, Web Audio, no libraries; Firebase only for stats.js
and the online rooms). It is our own take on the 1v1 arcade basketball genre: the name, the nine ballers and six
heroes (all men), courts, art, sounds, words and numbers are all ours, and only the genre's ideas are used (one
hoop, a jump shot timed by letting go at the top of the jump, dunks, blocks and steals).

**Modes**: Vs Bot (four levels, Easy, Normal, Hard and Expert, with your win–loss record against each), 2 Players
(P1 on A/D, W or Space to shoot, S to steal, Q to dash, E for Heat; P2 on the arrows (or J, L, I, K), U or / to
dash, O or . for Heat; or two controllers through [controls.js](../site/controls.md), the first one P1, each picking their own
baller; every key can be changed under Change keys) and
Practice (no clock and no defender, the ball comes back after every shot, and a count of jump shots made in a row;
layups and dunks don't count toward it), with a Free / Shootout switch on its card: **Shootout** (December 2026) is
60 seconds of practice in which jump shots score 2 inside the arc and 3 behind it, layups and dunks score nothing,
and every 5th shot is a money ball (drawn gold) worth double; a shot in the air at the buzzer still counts. It lives
in the page, not the core (`G.so`, `shootoutMade()`, `shootoutTick()`, `shootoutOver()`): the core runs ordinary
practice (started without the Gold ball) and the page keeps the clock and score, so it can't touch the balance
numbers below. And Online (below). Matches last 45, 60 or 90 seconds, or go to 11, 15 or 21 (House rules, below);
the menu also picks the court (six, below) and turns Take it back, Fouls, 1s and 2s, Make it take it, Gold ball,
Tips and Music on or off. The **Street Tour** (below) has its own card under the modes. Against a bot or in practice
either player's keys work.

**The core** is the `<script id="core">` block (`window.RSCore`): the whole match as plain functions on plain
objects, with no page, clock or `Math.random` (one seeded random stream per match), so node can run it headless:
`newMatch({ chars, len, to, one, make, foul, gold, clear, bots, seed })` and `step(S, inputA, inputB)` every 1/120
s, where an input is `{ l, r, sh }` (held) plus `shP, stP, spP` (pressed this step) and `dash` (-1, 0 or 1); what
should be heard or shown goes into `S.ev`. Units are metres and seconds: x runs from the half-court line (0) to the
baseline (14.6) with the rim at 13.02 and the three-point line at 6.62 (6.4 m from the rim), y is height (rim 3.05).
Both players move, then reach-ins are checked (`steals()`), and the two take turns to move first, step by step: with
a fixed order the second seat saw the first one's dribble a step later than the other way round, and Expert bots
stole far more often from seat 0 (seat 1 won 64% of mirror matches; now every level is 49–52%).

**Rules**: inside the arc is 2, behind it 3, a dunk or layup 2. After a basket the other player checks the ball at
the top (4.7 m) and play starts 1.35 s later. With Take it back on, whoever gets a steal or rebound must carry the
ball behind the arc before a basket counts. 12-second shot clock (a shot already in the air when it runs out is
played out; until December 2026 a layup under way when it ran out also counted), which only the rim resets (the
glass did too until December 2026). A ball that bounces on the floor past the baseline, flies over the hoop or
crosses the half-court line is out and goes to the player who didn't touch it last (`outOfPlay()`, `b.last`; off the
padded pole it stays live: calling that out as well stopped an Easy match about seven times, now about 1.7 on Easy,
0.7 on Normal and 0.3 or fewer above that). Once half the time is gone, the next check brings the Gold ball: the
next basket counts double. A shot in the air at the buzzer still counts, and a tie goes to sudden death (next basket
wins). The player 3 or more points behind slowly gains Heat.

**House rules** (December 2026, switches in the menu, all off in the core when left out): *To 11, 15 or 21* (`to`)
has no clock: first there with a lead of two wins (`toWon()`), the Gold ball comes when someone is halfway, and GAME
POINT is announced once for each player. *1s and 2s* (`one`) is streetball scoring, 1 inside the arc and 2 behind
it. *Make it, take it* (`make`) gives the scorer the ball again. *Fouls* (`foul`, on unless switched off): a Steal
swipe or Lockdown that reaches a player who has already gone up to shoot (`hacked()`) is a foul. The shot plays on;
if it drops it counts (AND ONE), and either way he gets one free throw (phase `'ft'`, `setFT()`, `stepFT()`): both
walk to their marks, he shoots with the ordinary meter, unhurried (8 s, then it is the other player's ball), nobody
can contest or block it, it is worth 1, the gold ball and streaks ignore it, and a miss is a live rebound. A blocked
or jumped-at shot is never a foul; only reaching in is, so there is about one every two to four matches between bots
at Normal and up.

**Shooting**: Shoot with the ball is a jump shot, a layup when close to the rim (or running in from under 2.7 m), or
a dunk when running at the rim faster than 2.3 m/s from within the baller's dunk range (1.7 m plus 0.22 m per jump
point, 0.6 m more while dashing). A jump shot is released when Shoot is let go, and the release decides it
(`releaseShot()`, numbers in `SHOT` and `GOOD` at the top of the core): within the baller's green window of the top
of the jump (0.013 s plus 0.0025 s per shooting point either side, so 18 to 25.5 ms; bots have their own multiplier
per level) it is green, within `GOOD` (2.2) times that it is Good, otherwise Early or Late. The launch speed is off
by a spread that grows with how many green windows from the top it was let go, and the shot is pulled short by the
same measure (early or late; a late one, on the way down, is also flatter). It is pulled short rather than long on
purpose: in this side-on view a long miss off the board banks in, so late releases used to go in anyway. A defender
close in front, in the air and facing the shooter adds spread to any release, green included (`contest()`), less for
good shooters, and every error grows with distance. Measured headless (Rosa, now Ross, with 4 shooting at the time,
500 shots per point, before → after this tuning in December 2026): an open 4.5 m jumper goes in 100% → 100% at the
top, 100% → 78% at 35 ms early, 100% → 49% at 50 ms late and 93% → 12% at 100 ms late; an open three 100% → 98% at
the top, 100% → 22% at 35 ms late and 61% → 3% at 100 ms late; with a set defender's hand up in front, a perfect
release goes in about 65% (mid-range) and 40% (three). By the game's own label, green releases go in 94% (was 100%),
Good 54% (67%) and Early or Late 11% (51%). A standing layup goes in about 93% open and 72% guarded (both were
100%). A defender's hand (`blockBox()`, from 90% of their height up to their reach) touching the ball on the way up
blocks it; touching it on the way down within 1 m of the rim is goaltending and the basket counts, unless the shot
was never going to reach the rim (`b.short`), which either player may catch. A dunk can be blocked on the way up,
until the ball is slammed through.

**Steals**: Steal swipes in front of you; it takes the ball only while the dribble is away from the hand (better
handles keep it there for less of each bounce) or while the holder is dashing, at a chance set by both players'
handles and defence. With the ball the same key is a pump fake, and a defender who jumps at it gives you some Heat.
On the move (over 2.3 m/s the way you are holding) that key is a **hesitation** instead (state `hesi`, December
2026): 0.2 s nearly stopped with the dribble alive, then 0.45 s of 12% more speed toward the rim and quicker starts
(`p.burst`); a bot that bites stands still for a quarter of a second. Dash (or a double tap of a direction) is a
short burst; dashing away from the rim with the ball, 2.2 to 9 m out with a defender within 2.4 m in front
(`stepRoom()`; in practice always), is a **step-back** (state `step`): a hop back still facing the rim that Shoot
goes straight up from, with a green window 0.9 times as wide (`gwOf()`); driving with the ball into a set defender
slows you down.

**Heat** fills with baskets, blocks, steals and rebounds; when it is full, Heat with the ball is a crossover that
knocks a defender within 2.3 m down (ANKLES!) and makes your next shot within 3.6 s hot (a green window 2.8 times as
wide, and a windmill if it's a dunk); on defence it is a lunge that takes the ball if it can reach it.

**Ballers** (`CHARS`, all men since December 2026): Jax (Jet), Otis (The Wall), Marco (Splash), Dez (Hops), Kai
(Handles), Ross (Glue), Bo (Bulldozer), Pip (Spark) and Nav (Big Body) (Jax, Marco and Ross were Juno, Mara and
Rosa; their ids `juno`, `mara`, `rosa` and their place in the list are kept, since saves and online rooms store the
index), each with speed, jump, shooting, handles, defence and physicality from 1 to 5 (`ST_MIN`, `ST_MAX`) and a
height (1.82 to 2.04 m), turned into numbers in `mkPlayer()` (physicality is used in the body contact in `stepP()`:
the gap between the two players' physicality sets how fast a driver pushes through a set defender and how far the
defender is pushed back).

**Every baller has exactly the same 20 skill points** (`BUDGET` in the core; the page warns in the console at load
if a built-in one doesn't add up): Jax 5/3/3/4/2/3 (1.86 m), Otis 3/4/2/3/5/3 (1.94), Marco 3/3/5/3/3/3 (1.88), Dez
3/5/3/3/3/3 (1.92), Kai 4/3/3/5/2/3 (1.87), Ross 3/3/3/4/4/3 (1.90), Bo 4/2/2/3/4/5 (1.97), Pip 5/3/5/3/2/2 (1.82)
and Nav 3/2/4/3/5/3 (1.94) (speed/jump/shooting/handles/defence/physicality). Before December 2026 the totals went
from 18 to 21 and Nav was a joke pick with 1 in everything but physicality; to make them even, the eight others lost
or gained a point where it fitted (Bo got his in physicality, Marco lost a point of handles, Kai and Ross one of
shooting, Jax gained one of handles and Dez one of shooting), and Nav became the big body who can shoot and defend.
A second pass the same month moved Otis a point from physicality to shooting, Pip one from handles to shooting, and
Nav to 2/2/5/3/5/3 (he was still last at Hard and Expert). Height isn't part of the 20 and counts for a lot (see the
third pass below), and Nav is drawn wider (`bulk: 1.3`, read by `drawPlayer()` and the limb shapes `armQ()`,
`legQ()`, `sockQ()` and `handQ()`).

**Points are not all worth the same**: fitting a line through every possible build's results (all 1,506 ways to
spread 20 points from 1 to 5 over the six skills, a 1.90 m baller against the nine at Hard), one point of speed was
worth about 9 points of win rate more than one of physicality, jump 5, shooting 2, defence 2 and handles 1.6
(physicality only matters when two bodies meet). The built-in ballers are balanced by testing, not by the points.

**Third pass (late December 2026)**: some still won far too rarely or too often, and more so in longer games (to 21
at Normal Voltrex won 31%, Pip 33% and Otis 68%). The reason was mostly height: random 20-point builds from 1.76 to
2.08 m against all fifteen (3,000 matches a level) put 10 cm at 7 to 11 points of win rate at every level (a higher
release, rebounds, blocks), while a point of speed is worth 8 to 9 at Hard and Expert but nothing at Easy and
Normal, where shooting and height do the work. So the heights moved toward the middle (Jax +2 cm, Otis −14, Dez −4,
Kai +5, Bo −5, Pip +6, Voltrex +11) and six ballers moved a point or two (Otis 2/4/3/3/5/3 → 3/4/2/3/5/3, Bo
3/3/2/3/4/5 → 4/2/2/3/4/5, Pip 5/3/4/3/2/3 → 5/3/5/3/2/2, Nav 2/2/5/3/5/3 → 3/2/4/3/5/3, Voltrex 5/3/3/4/2/3 →
5/3/5/2/2/3, Cinder 4/3/4/3/3/3 → 3/4/4/3/3/3); Bulwark's Force Field went from 5 to 7 s. Shooting 2 is a step of
its own: a bot with it (`sht < 3`) sets up closer to the rim, which cost Otis about 10 points at Normal.

**Measured with the round robin of all fifteen** (`gold`, `clear` and Fouls on, both seats, 1,120 matches a baller
at each of the four levels and each length, 60 s and to 11, 15 and 21, so ±1.5 points), before → after: Easy 34–65%
→ 42–59%, Normal 31–68% → 42–56%, Hard 39–62% → 44–56%, Expert 40–60% → 43–56%. The most one-sided pairing at any
level (320 matches each, ±2.8) went from 77–23 to 67–33. A second run to 21 with other seeds (1,120 a baller a
level) gave 43–58% at every level. The bots' settings didn't change and the levels stand as they did (to 11: Normal
beats Easy 90 → 92%, Hard beats Normal 81 → 79%, Expert beats Hard 65 → 67%, 1,260 matches each, ±1.3); the first
seat wins 49 to 51% at every level and length. Humans play differently from bots, so this wants checking against
real games.

**Heroes** (December 2026, `HEROES` in the core, `pw` and `POW`): six superhero ballers of our own, all men, each
with the same 20 skill points and a power in place of the Heat move: when Heat is full, Heat (E, O or ., Y on a
controller, POWER on touch) sets it off, with or without the ball (`usePower()`), and the bar in the score bug turns
his colour and runs down while it lasts (`p.pwT`).

**Voltrex** (Overdrive, 5/3/5/2/2/3): 4 s of 30% more speed and quicker starts, and dashes with no wait.
**Skyburst** (Rocket Hops, 3/5/3/3/3/3): 5 s of 22% higher jumps (`jvOf()`, which the shot meter and the bots'
release use too) and dunks from 2.2 m further out.

**Lodestar** (Magnet Hands, 4/3/5/3/3/2): 6 s in which his jump shots go much straighter (spread × 0.25, the
early/late pull × 0.2, the defender's contest × 0.3), a loose ball or rebound within 3.5 m curves toward his hands
and his reach-in is 0.45 m longer.

**Glacier** (Deep Freeze, 3/3/3/3/5/3): freezes the other player for 1.6 s if he is within 4.5 m (`p.frozen`: no
moving, jumping, blocking or contesting, and his dribble can be stolen at any point of the bounce; a shot, dunk or
layup already started is played out first); if nobody is in range the press does nothing and the Heat is kept.

**Cinder** (Fireball, 3/4/4/3/3/3): for 6 s his next shot (jump shot, layup or dunk) is a fireball (`b.fire`): it
can't be blocked, isn't contested, and a jump shot's green window is 2.5 times as wide. **Bulwark** (Force Field,
2/3/3/3/4/5, drawn wider, `bulk: 1.18`): 7 s in which reach-ins and Lockdowns bounce off, a crossover can't knock
him down, a drive into him (or his drive into a defender) counts as 3 more physicality, and his block box is 0.24 m
wider each side and 0.25 m taller. Powers are off in Practice (its streak counts for the Leaderboards). Bots use a
power when they would use the Heat move (with Magnet Hands or Fireball they shoot next instead of driving; on
defence a hero bot fires it from up to 2.5 m away, twice as often). The heroes are in the round robin above
(Lodestar was 35–39% at Hard and Expert with 3/3/5/3/3/3 and a weaker magnet, so he got a point of speed for one of
physicality). A power is worth less to a bot than the Heat move at Easy and Normal, most of all Overdrive (a longer
one, or bots saving it for offence, made no measurable difference there), which is why Voltrex is tall and shoots
well. The first seat wins 49–51% at every level, and 49.8% over 7,000 more matches of every length and rule. Bots
step back by `BOTS.step`, their shooting and `STEP_SPD`: with one rate for everyone the quickest (Jax, Voltrex) gave
up drives for it and lost about 12 points at Expert. An average match between bots, a player, before → after: Easy
5.8 → 6.0 points on 27 → 26% shooting, Normal 10.6 → 10.8 on 41 → 41% (threes 38 → 39%), Hard 11.8 → 12.2 on 41 →
42% (32 → 34%), Expert 13.2 → 13.5 on 47 → 46% (24 → 32%, since a step-back makes room for one). A game to 11
between Normal bots takes about 1:05, to 21 about 2:25, and to 11 with 1s and 2s about 2:15 (Easy bots take about
twice as long). They are drawn in code like the others, with a mask (`mask`), a cape (`cape`, which streams out
behind with speed and in the air) and an emblem on the chest in place of the number (`emblem`: bolt, star, magnet,
snowflake, flame or hexagon), plus effects while a power runs (`heroAura()`, `heroOver()`, `heroFX()`: a glow,
sparks, rocket jets, a block of ice with a cold beam from Glacier, a hex-patterned bubble, rings round Lodestar's
hands and a dotted pull line to the ball). They come after your own player in the page's `CH` (indexes 10 to 15,
`HERO0`), so every older index (the nine, your own player at 9) means what it did; the cards and the online picker
show them first (`ORDER`), and random bots and the menu's demo pick from all fifteen built-ins (`ROSTER`; the demo
always has a hero in it).

**Create player** (December 2026): a tenth card, after Nav, opens a creator (`#mk`, `openMk()`, `mkSave()`) for one
baller of your own: a name (up to 10 characters, through `namefilter.js`), skin, hair (short, buzz cut, high top,
mohawk, cap or bald), hair colour, beard, kit (8 colour sets) and number, and the six skills with − and + buttons.
He starts at 1 in each with 14 points left and Save only works once all 20 points are spent. Because points aren't
worth the same (above), his skills go from 1 to 4 (`MK_MAX`) and speed + jump is at most 6 (`MK_SJ`), checked by
`mkCanAdd()`; his height is always 1.90 m. With the first version's limits (1 to 5 anywhere) a fast, well-rounded
build beat the roster (5/3/3/4/3/2 won 68% at both Hard and Expert, 5/5/5/2/2/1 69% at Hard); with these limits a
search of every allowed build (3 matches a pairing, then the best 6 at each level again with 15) found nothing above
about 52% at Hard, 56% at Expert, 52% at Normal and 56% at Easy, at or under the best built-in baller at each level.
Searched again against the third pass's numbers (to 11, Fouls on, the best three at 1,200 matches each, ±1.4): 53,
57, 51 and 51%. A player saved under the old limits is moved inside them when he loads (`mkFit()`: anything over 4
and any speed + jump over 6 comes off and goes to his lowest other skills), so nobody loses their player. He is
saved in `rimshot:custom` (below) and always sits at index 9 of the page's `CH` (`CUSTOM`; the core's `CHARS` is
untouched; the heroes follow him at 10 to 15), so `c1`, `c2` and the online `ch` work as before; until he is made
the card shows a plus, the arrows skip it and a random bot never picks him. Anything read back (from storage or from
the other player online) goes through `mkClean()`, which throws out skills that aren't whole numbers from 1 to 5
adding up to 20 and then fits them to the limits. The creator fits on a screen without scrolling down to an iPhone
SE turned sideways (568 × 320; smaller buttons below 420 and 360 px tall); on short upright phones the panel
scrolls. Every overlay keeps clear of a notch (`env(safe-area-inset-*)` on `.ov`). The pick grid shows eight across
(four across on a narrow screen, eight on a short sideways one), heroes first with a HERO badge and a tint of their
power's colour, and the selected hero's power is described in his slot (for anyone else, his two best skills in
words, `bestAt()`; a phone's cards have no skill bars). Where the cards do have bars, a line under them says what the
short names stand for (`#statKey`). The online lobby picker shows four across
(eight on a short sideways screen).

**Street Tour** (December 2026; `TOURS`, `openTour()`, `#tour`): twelve stops through the six courts, each against a
set baller at a set level (two Easy, four Normal, four Hard, two Expert), some timed and some to a score. Win one to
open the next; each also has a bonus star for something done in a match you win (`GOALT`, `goalMet()`: green
releases, rebounds, dunks, blocks, steals, baskets from behind the arc or the winning margin). When all twelve are
won, New lap starts again with every bot a level up. It is an ordinary match against a bot (`G.cfg.mode` is `'bot'`
with `cfg.tour` the stop), so it counts for the record and the Leaderboards; your own baller, Fouls and Tips come
from the menu, the rest from the stop.

**Tips** (`TIPT`, `tipNow()`, `tipEv()`, `#tip`): one line under the court naming the key (or button) for the
moment; each goes away for good once it has been followed a few times (`TIPN`), and switching Tips off and on starts
them over. They took the place of the How to play page that used to open before the first match (two players on one
keyboard still get it). After every jump shot the word over the shooter says how the release was, which way to fix
it and how closely he was guarded.

**Bots** (`BOTS`, `botInput()`): they press the same buttons a player can, see the other player's moves `react`
seconds late, and differ only in the numbers in `BOTS` (reactions, release accuracy (`rel`, the spread of their
release time: 60, 35, 22 and 14 ms from Easy to Expert, so they hit green about 15%, 35%, 55% and 73% of the time),
how often they contest, block, bite on fakes, reach in, step back, dash and use Heat). A skilled reach-in waits for
the bounce, at a different point of it each time.

**Drawing**: the court is seen from the side with its depth squeezed (`K`); the ballers are drawn in code (no
pictures), the background of each court (Rooftop, Park, Gym, and since December 2026 Blacktop, Skyline and Hero HQ;
a look only, the rules are the same) is drawn once into its own canvas (`paintRoof()`, `paintPark()`, `paintGym()`,
`paintBlacktop()`, `paintSkyline()`, `paintHQ()`).

**Players** (redrawn in December 2026; before that they were lines of one width with round ends): each baller is
built from outlined, cel-shaded parts in `drawPlayer()`. Arms and legs are chains of circles joined by their
tangents, so they taper and bulge like real limbs (`armQ()`, `legQ()`, `sockQ()`, `handQ()`); `outline()` traces
each chain as one closed shape (tangent lines, an arc round the outside of a bend, the crossing point on the inside)
and `limb()` draws it with three fills (the shape grown by the line width in the ink colour, the shape in its shadow
colour, the shape shrunk and moved toward the light in its own colour), with no stroke and no clip, both slow where
the canvas is drawn in software. The torso and jersey (`TORSO`), shorts (`shortsPath()`), high-top sneakers
(`shoePath()`) and the head in profile (`HD` and `headDraw()`: nose, lips, ear, eyes that blink, go dizzy and look
up, an open mouth) are curves drawn by `part()`: outlined, filled in their shadow colour, then filled again in their
own colour a little toward the light inside a clip, which leaves a band of shadow along the back and underside
(`pal()` gives each colour its set: shadows lean violet on cloth and red-violet on skin). Hair is `crop`, `buzz`,
`flat` (a high-top with faded sides), `mohawk`, `spiky` (Voltrex), `cap` or `bald` (`band` adds a headband). Heroes
wear a supersuit: sleeves and tights in the suit colours with a glowing seam, gloves, tall boots, side panels, a
collar, a belt with a glowing buckle, the cape clasped at the shoulder, and a mask with white lenses tied with two
tails that blow out behind (`maskTails()`; Skyburst's and Glacier's masks are dark, white ones read as headbands).
The head, the torso with its number or emblem, the waistband and the shoes only move and turn as a whole, so each is
drawn once per look, size and state (blink, open mouth, brow, dizzy, looking up; the torso also per facing, so its
number reads the right way) into a small canvas and then stamped with one `drawImage` (`sprite()`, `stamp()`, held
in `SPR`, which empties itself past 300); the key is built by `lookKey()` from the baller's look, so a new look
field must be added there or a changed look keeps its old stamp. The floor reflection and slow machines (`V.fxLow`)
draw the parts flat (`PQ = 0`), and the smallest details (laces, the inside of the ear, the nostril, the shine in
the eye, shading on small parts) only show when a baller is drawn big enough in real pixels (`FINE`). Measured with
a software canvas (the slowest case), a baller costs about twice what the old line figures did (it was five times
before the stamps and single outlines); with the CPU slowed 2x, frames take within about 2 ms of the old ones on
every court. The test hook (`window.__rs`, only under webdriver) also gives `drawPlayer`, `portrait`, `drawBall`,
`CH`, `CUSTOM` and `BR`, for drawing character sheets.

**Blacktop**: cracked, patched asphalt (`asphalt` in `COURTS`), brick walk-ups with lit windows and fire escapes, a
tall chain-link fence on a low wall and two streetlights throwing cones and pools of light (`pools`).

**Skyline**: a rooftop court at night above the city, with a moon, searchlights, towers with red lights, a glass
railing lit along its top and landing lights on the deck. **Hero HQ**: a training hall with hex-panelled walls, neon
strips, a glowing crest, a balcony crowd behind lit glass and a glass floor with a glowing grid and glowing lines
(`neon`); like the Gym it has the screen over the court (`jumbo`). A screen wider than it is tall always shows the
court from 0.3 m to 15.95 m (16.9 m with touch buttons, which stand past the baseline where the ball never goes); a
screen taller than it is wide follows the ball instead.

**Looks that are only looks** (December 2026, `LOOK` in the page, worked out from the core's events and never sent
online or fed back into the match): three baskets in a row without the other player scoring (in practice, three jump
shots in a row) sets that player **on fire** (a banner, burning sneakers, a fire trail on the ball, a flame burst
through the net on each make, a warm glow round the screen and a flame on the score bug) until the other player
scores; two in a row shows HEATING UP. A shot in the air leaves a trail: white, green after a perfect release, gold
for a gold or money ball, flames when on fire. The net is a spring that stretches and snaps back on a make (hardest
on a swish). Big plays flash the arena and set off phone cameras in the crowd. The Gym (and Hero HQ) has a screen
hung over the court with the score and clock that shows the word for each make, its floor mirrors the players and
the ball (`drawReflections()`, drawn at half resolution around the players only; Hero HQ about as strongly, the
Rooftop and Skyline faintly, the Park and Blacktop not at all, set by `gloss` in `COURTS`), and the ceiling lights
are mirrored in the floor; the Rooftop and Park have a pool of light on the court. The ball has a fixed shine over
its spinning seams. On a slow machine the existing check in the loop first drops to 1x pixels and then, if frames
still take over 22 ms on average, turns the reflections off (`V.fxLow`), which also drops the force field's hex
pattern, the glow round a hero whose Heat is full, and half of the hero particles.

**Sound** is made in the page (`SFX`) with a loose street beat (`musicTick()`); a make sounds by how it went in
(`pure` for a swish snaps the net, `brush` off the rim or the glass), and on fire, heating up and the money ball
have their own sounds; nobody has listened to it on many devices yet, so the loudness wants a check by ear.

**Online** (rooms `rooms/rs-<code>`, which since December 2026 go through the game relay (`../netrelay.js`, prefix
`rs` in `netrelay-config.js`; `colyseus.js`, `netrelay.js` and `netrelay-config.js?v=…` are loaded only when someone
presses Play in room) and fall back to the Firebase Realtime Database, same project and rules as Rumble Karts, if
the relay's address is blanked or can't load; invite links `#rs-<code>` through the home page and the phone page, in
the Parties list as `{ k: 'rs', … max: 2, nk: 'rimshot:name' }`, in social.js's and hot.js's game lists, and
`gamechat.js` for party chat): the Online card opens a box for your name (`#name`), a room code (`#room`; empty
makes a new one) and Play in room (`#joinRoom`), then the room's lobby: both players, your baller, the host's
settings and Ready. Two players to a room. The player who has been in the room longest is the host, whose menu
settings (length, court, Gold ball, Take it back) are used; when both are ready the host starts the match.

**The host's browser runs the whole match** (the core, with its own keys for seat 0 and the guest's for seat 1), so
the score can't disagree. A snapshot's player list ends with the hero's power time left and time left frozen, and
the ball's with whether it is a fireball (added December 2026 at the end of each array, so an older page simply
ignores them). A page from before the heroes reads a hero (`ch` 10 to 15) or a court above 2 as Jax and the Gym;
both players need the new page to see the heroes. Each player writes only their own node
`rooms/rs-<code>/players/<uid>`: `n, c, x, z, h, ts` as the shared rules require (`c` the seat colour, `x z h`
always 0), plus `j` (join time), `ch` (baller), `rd` (ready), and `cc` (their own baller's look and skills, as in
`rimshot:custom`) when `ch` is 9; the host adds `cf` (settings), `m` (the match: id, seed, ballers, `cc` with either
player's own baller, settings and the guest's uid) and, while it runs, `g` (a snapshot of the clock, score, both
players and the ball, 30 a second on the relay and 16 on Firebase, with `gt`: up to when on the guest's clock its
keys have been played) and `e` (the events of the last 1.5 s, numbered, for sounds and words on screen); the guest
adds `i` (its key changes of the last 1.5 s, `[seq, time, bits]`) and `mi` (the match it is in).

**Lag (December 2026):** during a match only what changes is sent, with `update()` rather than a `set()` of the
whole node (`liveOf()`, `netPulse()`; the whole node again every 2 s and a lobby heartbeat every 1 s), the guest
sends its key changes the moment they happen (at most one message per 12 ms, plus a heartbeat every 250 ms), and
events and key changes are kept for 0.6 s on the relay (1.5 s on Firebase). The host plays the guest's key changes
back on its own clock, held back only by the trip's jitter (`inLag()`: the 97th percentile of recent trip times over
the fastest, plus 10 ms; a `NetSmooth.lag` waited a whole send gap too) ("recent" is the last `IN_RECENT` 1.5 s and
never fewer than 6 trips, the fastest still the fastest of the last 80; until 16 December 2026 both were the last 80
trips, 15 to 20 s of play, so one Wi-Fi hiccup with three late messages held every key back by up to 0.3 s until
those trips had left the list: simulated with 60 to 100 ms trips and two hiccups in a minute, the guest's keys were
more than 80 ms late for 38 of 58 s, now 6; the hold still comes up for the hiccup itself, so keys pressed during it
keep their spacing, and is back down in about 3 s), so the time between pressing and letting go of Shoot stays as
the guest pressed it (measured with 120 ms ± 80 ms each way: host-side hold times matched the guest's to within a
frame). The guest draws the other player and the ball from the snapshots through `../netsmooth.js`
(`NetSmooth.sample`, events played when their moment comes), runs its own shot meter from its own keys, and moves
**its own baller at once** (`predictOwn()`, `ownRun()`): from the newest snapshot it replays its own keys since `gt`
through the same running rules as the core's `stepP` (speed, quick starts, dash, Overdrive, backing off while
guarding, driving into a set defender), drags the ball with him while he holds it, and eases each snapshot's
correction out over about a tenth of a second; shots, dunks, layups, knockdowns, freezes and the check are drawn as
the host sent them. If the core's running rules change, change `ownRun()` to match. Measured in a two-browser test
with a local relay and a simulated network (60 ms + up to 20 ms each way): from the guest pressing a key to its
baller moving on its own screen went from about 500 ms to about 55 ms (about 1 s to 55 ms at 120 ms + up to 80 ms),
the host sees the guest about 200 ms after the press (two trips through the relay), and the host sends about 10
KB/s. Online, Esc opens the pause menu but the match runs on (Restart is hidden; Menu leaves the room); Rematch and
Change ballers go back to the lobby. A hidden host tab keeps the match running on a timer, and the host lets go of the
guest's keys when nothing has been heard for 1.5 s. Online games don't count for
the record against bots or the Leaderboards.

**A lost connection doesn't end a match** (`matchTick()`, December 2026). The two seats are fixed until it is over
(`NET.mate`, `G.me`). When the other page hasn't been heard for 3 s (`AWAY_MS`), the match stands still on both
screens with a countdown, and goes on with the same score once they are back. A guest who reloads and presses Play
again gets the same match back too. So does the host, whose page holds the match: it takes the match along over the
reload (`carryMatch()`, `carried()`, `backToMatch()`, see `NetKeep.carry` in `_docs/site/netkeep.md`) and has it in the
first thing it writes to the room, because a guest who sees the host without the match goes back to the lobby. The
possession that was on starts again with the same score and clock (`R.resume()`); a free throw that was due still comes,
and a match that was already won, or whose clock had run out, ends. A shot in the air when the page goes is played out
first, so one at the buzzer counts. The match stands still until the room has the host again and the guest is there too,
so it also outlasts a guest whose connection drops during that reload. A guest on a page from before December 2026 may be
in the lobby by then; a new match can start there. A guest can also give up just as the host is coming back and still
has the match: a host who sees them in the room without it for 5 s (`OUT_MS`) goes to the lobby too. After 45 s (`WAIT_MS`), or at once when the other player leaves on
purpose (`bye: 1` in their node just before it goes; a closed tab can't be told from a reload, so that one is waited
for), you are back in the lobby. Somebody else who comes into the room meanwhile can't take a seat or touch the match,
and is told the room is full. A page from before December 2026 still ends the match by itself after a few seconds, and
sends no `bye`.

**House rules online**: each node also carries `rv` (`RULES_V`, now 3); the host adds `to, one, make, foul` to `cf`
and `m` only when the other player's node has 2 or more (`roomRules()`), so with a copy of the page from before them
the match is a timed one by the old rules (the host still plays by the new shot clock, out of bounds and goaltending
calls, and the older page draws a step-back as an ordinary run). `'ft'` went on the end of `PH_C`, `'step'` and
`'hesi'` on the end of `ST_C`, and a snapshot's player list now ends with `STATS2` (offensive rebounds, free throws
taken and made, fouls) and `burst`; `STATS` itself must never grow, or an older page's places move.

**Changed numbers online** (late December 2026): the host's page runs the match, but the guest's page moves its own
baller and runs its shot meter from its own copy of the numbers, so both must use the same ones. A page with the
third pass's numbers sends `rv: 3`; the host sets `nb: 1` in `m` when the other page has 3 too, and without `nb`
both sides play the ballers as they were before (`OLD_NUM`, `oldBaller()` in the page). A power's length needs none
of this, since the host sends the time left. The next time a baller's numbers change, raise `RULES_V` and keep the
old ones the same way.

**Saved in this browser only**: `rimshot:save` (`{ v: 1, lvl, len, court (0 to 5: Rooftop, Park, Gym, Blacktop,
Skyline, Hero HQ; it already remembered the court, so the new ones needed no new key), gold, clear, music, c1, c2,
rec: { easy, normal, hard, expert: [wins, losses] }, best, help, lastMode, pm, sbest, to, one, make, foul, tips, tl
}`, where `to` is 0 (timed) or 11, 15 or 21, `one`, `make`, `foul` and `tips` are switches and `tl` counts how often
each tip has been followed (all added in December 2026; an older save loads with `to` 0, 1s and 2s and Make it take
it off, Fouls on, and Tips off if it already has three games against bots), `pm` is the Practice switch (0 Free, 1
Shootout) and `sbest` the best Shootout score (saved with the basket that passes it, so leaving early keeps it), both
added in December 2026; older saves without them load as 0;
`c1`/`c2` of 9 means your own baller, 10 to 15 a hero), `rimshot:custom` (your own baller from Create player:
`{ v: 1, made, n, sk, hr, hc, bd, kit, num, st: { spd, jmp, sht, hnd, def, phy } }`, the look fields being indexes
into `MKL` in the page; added in December 2026), `rimshot:tour` (the Street Tour:
`{ v: 1, st: [a number per stop: 1 won, 2 its bonus star, 3 both], lap }`, December 2026), `rimshot:mute`,
`rimshot:name` (your online name), keys under `keybinds:rimshot`.

**Stats** (stats.js, games against the bot only, since two players on one keyboard share one account): `add('wins')`
and `max('beat', 1 to 4)` for a win, `add('dunks')` for each of your dunks, `max('streak')` for a new practice best;
the Leaderboards show Wins against bots, Dunks and Most shots in a row, and the Top player badge goes by the
practice streak (10 or more).

**On touch screens** (`body.touch`): a left and right pad, SHOOT (JUMP on defence), STEAL (FAKE with the ball), DASH
and HEAT (POWER for a hero); upright they sit in a band under the court, sideways in a column past the baseline.
They are hidden in 2 Players, which needs a keyboard or two controllers (the menu says so on a phone); online they
work for either seat.
The results (`#over`) put the score and the buttons left of the box score from 700 px wide, and from 560 px on a
screen under 420 px tall, where the table is also tighter, so a small phone on its side shows Rematch and Menu with no
scrolling (12 rows at 640 × 300, with free throws and fouls).

**Looks** (`rimshot/locker.js`, the shared Locker, fetched only for someone who may see it): 60 pairs of shoes,
jerseys, balls, courts, celebrations and accessories, drawn with `look2d.js` through the `LKS` hooks in `index.html`
(all null for everyone else; `LOOK` there is the game's own effects). Looks only: `LKS.dress()` hands `drawPlayer` a
copy of the baller in other colours, so height, reach and stride are his own, and a hero keeps his sleeves, tights,
mask, cape and emblem so everyone can see whose power is coming; the gold ball and the Shootout's money ball always
look like themselves; a shop court (`COURT`, an entry like one in `COURTS` with `wall()`, `deco()` and `live()`) has
the same lines, hoop and board in the same places, and the Street Tour keeps its own six; a celebration (`CEL`, a
pose, and `OVER`, what flies about) moves only the drawing, for about a second after your basket while your legs
keep running, and in full once you have won. The first player wears yours (never Player 2, the bots or the match
behind the menu); online each player's node carries `lk` (the short code `kit.wire()` makes, 24 characters at most,
left out when nothing is worn), so everyone who has the Locker's file sees both players' (if both wear the same
jersey, the other player's is drawn as their own on your screen), and the ball and the court are yours on your own
screen, or the other player's if you wear none. `window.RimLooks` lends the game's drawing to the Locker; call
`RimLooks.redo()` when a look that is baked into the backdrop or the stamps changes. A test hook (`window.__rs`:
`start(cfg)`, `G`, `V`, `NET`, `layout()` and more) exists only when `navigator.webdriver` is set. It has Spanish:
its words are in `rimshot/es.js` (lang.js); the ballers' names stay as they are.

**Going online when the relay's files don't load (fixed 16 December 2026):** in `netInit()` the `.catch()` that lets
the rooms fall back to Firebase had ended up inside the comment on the line above it, so if `colyseus.js`,
`netrelay.js` or `netrelay-config.js` failed to load (a dropped request on bad Wi-Fi) Play in room failed outright;
it is its own line again, and a two-window test with those three files blocked now joins and plays over Firebase.

**Reduced motion (December 2026):** when the device asks for less movement (`prefers-reduced-motion`), the court doesn't shake and the full-screen arena flash is off (`CALM` in `index.html`; drawing only, read once when the page opens). Everyone else sees the game exactly as before.
