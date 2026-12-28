# Putt Putt

`e63334287a3deaa3/putterby/` · [All notes](../../README.md)

Putt Putt (formerly Putterby; Back Room), online mini golf for 1 to 8 players in a toy-town garden (Three.js r128
with `../autores.js`, `../netsmooth.js` for other players' balls; Firebase Realtime Database, same project and rules
as Rumble Karts, prefix `qg`; invite links go through the home page as `#qg-<code>`; Quick match uses
`rooms/qg-pub-1` to `qg-pub-4`; rooms hold up to 8; in the Parties list as
`{ k: 'qg', … max: 8, nk: 'putterby:name' }`).

**Course:** eighteen holes written as data in `COURSE`, played as three courses (`COURSES`: front nine, par 27; back
nine, par 26; all eighteen, par 53). `G.from` and `G.len` say where the course being played starts and how long it
is, `G.holeIdx` and `G.card` count from its first hole, and `courseHole(i)` looks one up. A hole is made of floor
pieces `P(x0, x1, z0, z1, height, rails, {h1, dir, t})` (axis-aligned boxes, flat or a ramp rising toward `dir`; `t`
is `g` felt, `s` sand or `w` water; `ov: 1` marks a sand or water patch laid over another piece), extra walls `W`,
bumpers `B`, moving parts `M` (`SLIDE` gates, `SPIN` bars and a `MILL`, a windmill across the lane whose sails sweep
its doorway), loops `L`, and pipes `T` (`PIPE(x, z, dx, dz, ox, oz, odx, odz)`: the mouth and which way in, then the
far end and which way out). A hole can also have a `tip` (the line shown when it starts) and `via` (its corners, so
`faceWay` turns the camera up the lane when the cup is round a bend). `prepHole` trims each sliding gate's travel
(`amp`) so it always stops a ball's width short of every rail (`gateHitsWall`), and `collide` handles moving parts
before walls, so a gate can never squash a resting ball through a rail and off the course; the trimmed travel comes
from the hole data alone, so every player's gates still match. Every piece is a solid block down to the ground, so a
higher piece is a wall to a ball below it, and rails follow the piece's edges. Holes: Welcome Mat (ramp to a
plateau), Bumper Garden, Gatekeepers (two sliding gates round a corner), Sandbar Bend (pond and bunker),
Loop-de-Loop, Top Shelf (a drop off a shelf, then a ramp), Island Hop (jump the pond off a ramp, or take the
bridge), Spin Cycle (a spinning bar) and Grand Tour (ramp, gate, drop, sand, a second loop and a pond); then Corner
Pocket (a slanted rail that banks a straight putt round the corner), Camel Humps, Three Pipes (a gate guards the
mouths; only the middle one comes out in line with the cup), Windmill Lane, Toll Bridge (a narrow arch over the
water, or the long way past a gate), Molehill (the cup on top of a hill with a ramp each side), Double Bank (two
slanted rails and a gate), Cascade (three drops with staggered gaps that one straight line runs through) and
Homeward Bound (a spinner guards the pipe on the top deck; the long way is over the edge). The first nine must stay
as they are: online rooms and saved cards play them. `prepHole` turns a hole into what the physics uses (rails
become wall segments; loops get their frame) and `buildHole` has `garden.js` draw it. A wall with a sixth value of 1
isn’t drawn (`hid`): the windmill's walls (`millWalls`) stand inside its house.

**Look** (`garden.js`, built with the shape tools in `../chromaflage/shapes.js`; colours in linear light):
everything is a painted wooden toy, in one main and one second colour for each hole. `THEME` holds those colours and
what stands round each hole (cottages, toadstool houses, a station and train, beach huts, a big top, toy blocks, a
lighthouse, a windmill, a castle and more; the daily hole picks two from its date), `TOWN` has a function that makes
each of them, and trees, bushes, flowers, stepping stones and the wooden people are placed by a seeded random, so a
hole always looks the same. It only draws: what stands on the course fills the space the physics uses (a bumper's
yellow ring is `q.r` wide where the ball meets it, a gate is an engine as big as its `w` × `l` box, a spinner a bar
with round ends, a windmill's sails are as wide at the bottom as what blocks the door, a pipe's mouth stands where
the ball goes in, ponds and bunkers are cut out of the felt exactly where they start), so change sizes in `COURSE`,
never there. Solid things on the course are one mesh, those round it a second (see-through where they would hide
your ball: `MAT.town`), grass and flowers a third, and only what moves is a mesh of its own, about 20 to 40 draw
calls a frame with shadows. Phones get plainer shapes (`low`), and so does a computer that had to drop to a blurry
picture to keep up (`putterby:light`, set from `AutoRes.scale` in `buildHole`).

**Speed (December 2026).** The menu works as soon as the page's script has run; the garden behind it is made afterwards, a
few milliseconds at a time. Everything in `garden.js` that takes long is a job, a generator that stops often:
`prepare` (the light in the gloss, asking for the shaders, the pictures, the far hills), `hole` (one hole) and `first`
(the first hole drawn once into a single dot, a few things at a time, so the graphics card has it all). `GARDEN.run(job,
ms)` carries on with one, and `run(job, Infinity)` finishes it at once. In `index.html`, `getReady` runs them until
`ready`; someone who presses Play before that sees "Setting out the garden…" (`#loading`) and can't putt yet
(`canAim`). `ahead` makes the next hole early: on the menu the first one of the course picked, then the next one
while a score is up. `buildHole` puts that one up, or makes the hole on the spot if it is another. What must not
break:
- the pictures share one list of random numbers (`rt`) and the far hills another, so keep their order; anything that
  adds shapes between two `yield`s must leave `parts` as it found it;
- a hole made early was made from its own copy of the hole's numbers, so `show` points its moving parts and bumpers
  at the copy being played;
- a new material for the course goes in `MAT` (or in `prepare`'s second argument), or its shader is only made when it
  is first seen. The copies in `kept` stop three.js throwing shaders away between holes;
- things are drawn front to back (`LATER`: the hole, the far hills, the lawn, then the sky, pushed to the very back),
  and shadows are read from a depth picture, which the graphics card blends four dots at a time (`depthToo`; the same
  soft edge as three.js makes with sixteen). Only one light may cast shadows, or it goes back to the old way;
- behind the menu and the cards the garden is drawn about 30 times a second (`carded`);
- the garden fades in with an animation (`#view.up`). A CSS `transition` on the canvas made the page stand still for almost
  two seconds at the start in the test browser;
- pressing Play the moment the page opens is not quicker than before (`computer-speed.md` even shows it a little slower, because the
  speed tool leaves the old version's first picture out of its time). With real pictures drawn, both take about as long; what
  changed is that the menu answers in half a second and nothing holds the page for seconds;
- one picture may cover up to 0.15 s of play. It was 0.05, so below 20 pictures a second the ball rolled in slow motion
  while the gates kept their speed.

**Physics** (`simStep`, 240 steps a second, so a full-power putt moves less than half a ball per step): on the
ground the ball follows the floor, slopes pull it downhill, rolling friction (`MU`: felt, sand much higher) and a
little drag slow it; off a ledge or a ramp's lip it flies and lands with a bounce; walls, rails, bumpers (which kick
the ball out at least 2.4 m/s) and moving parts push it out and bounce it, moving parts adding their own speed. A
loop takes a ball that rolls into its mouth round a circle: too slow and it rolls back out, slow at the top and it
falls off, fast enough and it comes out beside where it went in. A pipe (`pipeStep`) carries a ball underground and
lets it out a little slower, or faster if it runs downhill. The cup takes a ball slower than 1.9 m/s; a quicker one
rattles over the lip and loses some speed. Water and the ground outside the course cost a stroke, and the ball is
dropped where it last lay on flat, dry floor clear of moving parts (`safeSpot`, kept in `G.safe`; back where it was
putted from if there was none). `limit()` is the most putts on a hole and what a picked-up ball scores: the common
mini golf rule of 6, then 7, in solo, daily and pass-and-play rounds, and still 7, then 8 (`MAX_SHOTS`, `PICKUP`)
online, so nobody in a room plays to a different limit from a page cached before. Moving parts are timed off the
shared clock (server time online), so every player sees gates and spinners in the same place. The first nine holes
roll exactly as they did before the back nine was added (the same shot ends in the same place), except that a ball
that crept into a loop could hang at the foot of it for good; now it always rolls back out.

**Controls:** press on or near your ball (90 px, 120 on touch screens), drag back and let go (power is the drag's
length against 38% of the screen's shorter side, direction from the drag projected onto the ground); drag anywhere
else turns the camera, the wheel or a pinch zooms, V or View shows the whole hole, Tab, C or Card opens the
scorecard, arrow keys or A/D/W/S turn and zoom. Holding Space fills the power bar up and down, and letting go putts
the way the camera faces (`chargeStart`). A controller does the same with A, through
[controls.js](../site/controls.md) (`PAD`, `tickPad`: left stick aims, right stick looks round, triggers zoom, Y is View, X or Menu the card,
which then has a Leave button, because the browser's own "Leave this round?" box can't be pressed with a controller).

**Aim line** (`putterby:aim`, on until switched off on the menu, on the scorecard or with L): while you aim,
`tracePutt` rolls a ghost of the ball with the real physics, on a copy of the hole with its moving parts taken off
(`aimHole`), and draws dots as far as the first bounce and 80 cm beyond, with a ring where it bounces or stops; the
words over the power bar say how that putt goes (rolls 4 m, too slow for the loop, into the water), and the little
flag on the bar is the least power that reaches the cup in a straight line (`cupPace`), shown only when nothing is
in the way. With it off you get the old arrow and seven dots.

**Pass and play** (`G.mode` `local`): 2 to 4 players on one device; each finishes the hole, then hands over (`turn`,
`takeTurn`), with one shared card between holes. It keeps no records and sends no stats.
`turn` closes the card (`G.cardOpen`) as it puts up the next player's name: `canAim` refuses while a card is open.

**A hole in one** gets its own banner, tune, three rounds of confetti and a turn round the flag; the end of a solo
round counts birdies, pars and bogeys (`tally`). **Daily hole:** `dailyHole(YYYYMMDD)` builds a straight 2 m lane of
a tee section, three modules picked from the local date (ramps, bumpers, a gate, sand, a pond with paths either
side, a spinner, a drop) and a cup section, so everyone gets the same hole that day. The first finish of the day is
the day's score, and its result card stays up (Card shows the daily hole, not the nine-hole card); `putterby:daily`
keeps `{ k: date, first, best, n: streak }`, and finishing on the day after the last one adds to the streak.

**Online** (the front nine only: a page cached before the back nine opened knows nine holes and ignores a round on a
tenth, so `HOLES` stays 9): each player writes only their own node `rooms/qg-<code>/players/<uid>`:
`n, c, x, z, h, ts` as the shared rules require (`h` is 0; `x, z` and `y` are the ball), plus `j` (join time), `r`
(the round id), `ho` (hole), `s` (shots on it), `hd` (the last hole finished this round) and `sc` (this round's
card, `"2,3,,…"`). Everyone plays the same hole at once and balls pass through each other. The host (newest host
number `he`, else whoever joined first) keeps the round in its node as JSON in `rs`
(`{ id, ph: lobby | play | inter | over, ho, t0, ne }`): it starts the round from the lobby (public rooms start by
themselves 15 s after a second player arrives), moves to a 5 s break once everyone in the round has finished the
hole or after 3 minutes (anyone still putting is picked up), and after the ninth hole shows the final card (public
rooms start again after 30 s). Someone who joins during a round plays from the hole in progress (or the next one, if
they arrive between holes) and, missing the earlier holes, isn't ranked. Other balls are drawn from a short history
of updates (`NetSmooth`), sent at most 10 times a second while the ball moves and every 2 s otherwise.

**Losing the connection** (December 2026): a page only decides who hosts while it knows who is there (`Net.sure()`: its own
connection is up, and after coming back it has heard everyone it knows of again, 10 s at most). Before, a page without
signal took itself for the last one left, became host with a newer number, and pulled everybody back to its own hole when
it returned. Holes the others finished while you were away count as picked up (`pickUpMissed`, 8), so you stay ranked. The
tab keeps your card, and the shots on your hole, in sessionStorage (`putterby:round`), so a reload brings you back with them,
straight onto the hole: the lobby only opens after joining if no hole has come in yet (`G.holeRid`).

**On phones:** under 420 px wide the score against par (`#hInfo i`) sits at the top right of the plate, beside the
hole's name (`#holeBox.tot`), because at the end of the second line it ran under Card; check the longest name,
Homeward Bound, at 360 px. The menu button asks before it drops a solo round with a putt played (touch screens only;
pass and play and online ask everywhere). `setMsg` scrolls the menu to its line when that is below the screen.

**Saved in this browser:** `putterby:name` (plain text, the key party.js puts back after a party launch),
`putterby:color`, `putterby:room`, `putterby:best` (best solo card on the front nine), `putterby:bestBack` and
`putterby:best18` (the same for the back nine and all eighteen), `putterby:holeBest` (18 numbers: the fewest putts
on each hole in solo and online rounds, 0 for none yet), `putterby:course` (the course picked on the menu),
`putterby:aim`, `putterby:locals` and `putterby:localN` (names and colours for pass and play, and how many),
`putterby:daily`, `putterby:sound`, `putterby:hinted`.

**The solo round's best** is saved as the last putt drops (`keepSolo`, called from the hole-out), not when the card
comes up two seconds later, so pressing Menu or closing the page in between loses nothing.

**Stats** (stats.js): `holes` (holes finished in the cup), `aces`, `card9` (fewest strokes for the front nine in one
round, solo or online; in stats.js's `LOWER`. Back nine and eighteen-hole cards aren't sent: they would need their
own names in `LOWER` first), `wins` (online rounds with at least two players who played every hole, lowest total;
ties all count) and `dstreak` (best daily streak). The test hook `window.__qg` (automated browsers only) can step
the physics, putt, try ghost putts (`trial`), play a hole by itself (`autoPutt`) and finish the garden at once
(`settle`; `ready` says whether it is up, `clock` how many seconds the garden has been moving). To check a change to the holes
or the physics, load the block from `const R=0.1` to the drawing section into node and roll the same shots on the
old and new page.

**Looks (December 2026):** 62 to win from its drops (20 balls, 12 trails, 12 putters, 10 flags, 8 hole effects),
drawn by `putterby/locker.js` on `../lockerkit.js` and `../lookfx.js`; names and rarities in
`../shop/catalog/putterby.js`. The Locker button is beside the name, where it makes the menu no taller. A putter is
only a picture beside the ball while it is your turn (there is none without one), its shaft leaning away from the
ball and the aim line; a flag keeps the hole's number. `locker.js` hooks in through `PuttLooks.LOOK` in
`index.html`. Online, a ball and its trail travel as `lk` (24 characters at most) in your own player node, and are
left out when nothing is worn; only someone who has the Locker draws other people's.

**Spanish**: the page is in English and Spanish (`../lang.js`, words in `es.js`). Text built in code that the page
translator can't match whole (the power text, the two `confirm()` boxes, "Player 2", "(you)") goes through `LT`, short for
`BackRoomLang.t`. Player names carry `data-noi18n`. Hole names stay in English.
