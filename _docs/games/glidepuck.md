# Glidepuck

`e63334287a3deaa3/glidepuck/` · [All notes](../../README.md)

Glidepuck (Back Room), air hockey seen from above, for one player against a bot, two players online (1v1, rooms
`rooms/gk-<code>`) or two players on one computer or one touch screen (one file, one canvas, Web Audio, no
libraries; Firebase only for online play and stats.js). It is our own take on the air hockey genre: the name, the
tables, art, sounds, words and numbers are ours.

**Modes**: Vs Bot (four levels, Easy, Normal, Hard and Expert, with your win–loss record against each), Bot ladder
and Practice (see **The ladder** and **Practice** below), Online 1v1 (see **Online** below) and 2 Players (P1 on
WASD, P2 on the arrows or IJKL, every key changeable under Change keys; or two controllers, the first one P1; or, on
a touch screen, two people with the phone or tablet lying flat between them). A game is first to 7 (Standard) or
first to 5 (Quick), and a match is one game or the best of 3, 5 or 7 (Games on the menu, kept in `games`, for Vs
Bot, 2 Players and, as the host, Online); the menu also picks the table. Against the bot either player's keys work,
and on a computer the mouse does too (the mallet follows the pointer once it moves; a key press hands control back
to the keys).

**The core** is the `<script id="core">` block (`window.GPCore`): the whole match as plain functions on plain
objects, with no page, clock or `Math.random` (one seeded random stream per match), so node can run it headless:
`newMatch({ to, best, bots, seed, first, flip, face })` and `step(S, inputA, inputB)` every 1/120 s, split into two
1/240 s substeps for the puck so a fast puck never passes through a mallet or a rail. An input is `{ dx, dy }` (a
direction to push, keys and sticks, length up to 1) or `{ pt: 1, x, y }` (a point to chase, mouse, finger and bots),
both in table coordinates; what should be heard or shown goes into `S.ev` (`hit`, `rail`, `goal`, `warn`, `stall`,
`serve`, `over`; `face` and `drop` for a face-off; `game` and `next` between games; `set` and `res` in practice).
Units are metres: the table is 1 m wide (x from -0.5 to 0.5) and 2 m long (y from -1 to 1), puck radius 0.04, mallet
radius 0.06, goal slot 0.3 m wide. Seat 0 (P1) defends y = +1 and seat 1 (P2) y = -1, so turning the table half a
turn swaps the seats exactly.

**Fairness**: both mallets move, then contact is resolved, with the two mallets taking turns to be checked first,
substep by substep; the bots both read the table before anyone moves, also taking turns, and which seat goes first
on even steps is random per match. A match and its mirror image (same seed, seats and starting phase swapped) stay
identical to the last bit for a whole minute of bot play (checked in node), and bot-vs-bot mirror matches came out
49.4–53.0% for seat 0 over 1,000 matches per level (first to 7; Easy re-checked over 3,000 fresh seeds: 50.2%) and
49.3–51.3% at first to 5.

**Physics**: a mallet is treated as far heavier than the puck, so a hit bounces the puck off a moving wall: its own
speed comes back at 0.6 and 70% of the mallet's speed along the line between their centres is added (`HIT_K`; (1 +
0.6) × 0.7 > 1, so the puck still leaves a moving mallet), so moving fast into the puck shoots hard and a still
mallet only blocks. Rails give back 0.8; the air cushion takes 30% of the speed per second; top speed 4.5 m/s (shown
as km/h in the results).

**Slowed down in December 2026** after "Glidepuck moves way too fast": before, a mallet passed on all its speed,
mallets gave back 0.72, rails 0.88, drag was 20% and the top speed was 7 m/s. Bot vs bot, the puck's median speed
while moving went from 2.3 to 1.9 m/s and its 90th percentile from 4.3 to 3.4 m/s; a hit's median from 3.0 to 2.6
m/s (90th percentile 5.3 to 4.2); a full-speed keyboard hit on a still puck from 7.0 to 4.5 m/s. The effects
(sparks, rings, shake, trail) and the hit sounds were scaled to match, and so were the Hard shots and Saves counts
in the results. A goal counts once the puck is wholly past the goal line inside the slot; the slot has posts and
side walls, and a puck resting in the mouth slides in. A puck pushed by a mallet into a rail moves the mallet back
instead of leaving the table.

**Rules** (checked against the published competition rules in December 2026): each mallet stays in its own half and
off its goal line; whoever concedes gets the puck, placed still on their side, after a 1.25 s pause (mallets go
home); an own goal counts for the other player.

**Seven seconds**: a puck on one side for 4 s brings a warning (a ring closing round the puck and "Play it!"), and
at 7 s (`STALL_T`, 8 before) it is put down on the other side; the warning stays 3 s ahead so an older page online
says the right thing.

**Face-off** (`face: true`, every local match except your very first against a bot; never online, where the delay
would decide it, so a coin toss picks who starts): the puck waits on the centre spot for 1.2–1.9 s (phase `face`),
mallets may come within 3 cm of it but not touch it, and a bot answers the drop after its reaction time plus 0.1 s.

**Best of 3, 5 or 7** (`best`): the toss loser starts games 2, 4 and 6 and the winner 3, 5 and 7, `S.games` and
`S.log` keep the games and their scores, and the phase between games is `break` (3.7 s, no button to press). The
players change ends after each game (`S.swap`; the core's table never turns, only the page's view of it,
`setFlip()`): on a sideways screen only, since upright your arm would lie across the table, and never when a phone
lies flat between two players; Change ends on the menu (`ends`) turns it off. Left out: what a top-down mallet can't
do (covering the puck, using a hand, knocking the puck off the table, and the free shot those give), time-outs
(Pause does that), and spin on the puck (the online messages carry only a position and a speed, so the two pages
would drift apart). The mallets, puck and slot are drawn larger than a real table's for its width (0.12, 0.08 and
0.30 of the width, where a competition table is, from memory, about 0.085, 0.07 and 0.25) so they can be seen and
dragged on a phone; changing them would change every bot's balance and break online play with older pages.

**Statistics** (`tally()`, `S.shot`): each touch works out whether the puck now goes in by itself. A shot on goal is
one that would, a save is one the other mallet turned away for good (judged once the puck is over the centre line or
1.5 s later, so a rebound that trickles in is the shooter's goal), a goal off a rail touched one after the shooter's
last hit, and an own goal went in off a player who had the puck to themselves. The results show them over all the
games of the match, with the fastest and the average shot.

**Keyboard feel** (`HUMAN`): 4.2 m/s top speed, 0 to full in about 75 ms, and a stop or turn round at 120 m/s², so a
released key stops the mallet within about 6 cm. Pointer and finger chase their point at the same 4.2 m/s cap, a
little tighter than the bots do (`g: 34` against 26 since December 2026: the mallet trails a hand moving at 1 m/s by
25 mm, was 34, and covers 90% of a 20 cm jump in 82 ms, was 98, measured in the page; both start to move on the next
frame).

**Bots** (`BOTS`, `botInput()`): they play in their own frame (their goal always at +1), see the puck `react`
seconds late, add their level's error to its speed and angle, and run that forward with the core's own `movePuck`
(rail bounces included) to get a 1.2 s path. A slow puck on their side gets lined up and hit; a puck coming their
way is met where they can get to in time and struck back if they are early enough, else they block the mouth;
otherwise they wait in front of the goal, shaded toward the puck. Levels differ only in the numbers: top mallet
speed (3.0, 3.2, 4.0, 4.3 m/s; 1.7, 2.4, 3.1, 3.8 before the slower puck), reaction (0.24 to 0.07 s), reading error,
aim spread, how often they rethink, how often a smart bot aims away from your mallet, and bank shots off the rails
(Hard sometimes, Expert often, mostly when the straight line is blocked). Re-tuned for the slower puck (a bot's
shots come from its mallet speed, so slower hits made every level weaker): against a stand-in player bot with a
human's 4.2 m/s mallet, each level now wins about what it won before (Easy 13.5% (was 15%), Normal 40% (37%), Hard
61.5% (65%), Expert 76% (73%), 300–400 matches each). Bot vs bot over 400 matches each: Normal beats Easy 86%, Hard
beats Normal 68%, Expert beats Hard 63% (80.7, 66.6 and 66.9% before, over 1,000); matches to 7 now last about two
and a half to three minutes (one goal per 14–17 s, was 11–12 s). Humans play differently from bots, so the levels
want checking against real players. Re-checked with the face-off and the seven seconds (the stand-in being Normal's
numbers with a 4.2 m/s mallet, 1,800 matches each; the page before, over 800, in brackets): Easy wins 13% (12%),
Normal 39% (39%), Hard 53% (56%), Expert 75% (75%); mirror matches came out 48.8% (Easy, 5,000 matches), 50.1%
(Normal, 2,500), 51.3% (Hard, 5,500) and 50.2% (Expert, 2,500) for seat 0, and whole best-of-3 matches are
identical, goal by goal, to their mirror image.

**The ladder** (`RIVALS`; its screen is `#ladderOv`): eight rivals in order, each unlocked by beating the one
before, games to 7, the last a best of three, replayable once met. They are more rows of `BOTS` with a few extra
numbers that make a style (the comment there lists them; the four levels leave them out and play exactly as before):
blockers wait 0.2 m from their slot and hit softly, hard hitters step out and swing with a faster mallet, bank
players line up a slow puck and bank about four shots in five. Against the stand-in they win 16, 26, 34, 47, 51, 58,
64 and 79% of games to 7, over 400 each. Names, colours and words are in the page's `RV`; a rival's mallet takes
their colour (`SEAT[1]`, back to blue for everyone else).

**Practice** (`newDrill({ kind, seed })`, `DRILLS`): Shooting is ten pucks past a scripted keeper sliding across the
slot, quicker as they go, 1 point for a goal and 2 off a rail, stars at 3, 6 and 10; Saving is fifteen shots from
the wings, 2 to 4.4 m/s, over half of the later ones off a rail, 1 point each, stars at 8, 11 and 13. A simulated
hand a few millimetres off line scores 4 to 6 shooting straight and 12 with banks; standing still saves 7, the Easy
bot 12.

**Drawing**: upright screens show the table standing up with P1 at the bottom, wide ones lay it on its side with P1
on the left (`layout()`, `tableXf()`, `toTable()`), clear of the notch and the home bar (`--sat` and the others); keys and sticks push in screen directions, turned into table
directions to match. The still parts (room, rim, surface, air holes, markings, slots) are painted once per table and
size into one canvas. Three tables (Classic: cream surface, wooden rim; Ice: a pale rink with skate scratches;
Sunset: warm in the middle and violet at both ends, with a low banded sun on the centre line), a look only. The
score is printed faintly in each half of the table; the bar at the top also shows it, except in the flat two-player
mode. Juice: sparks and a ring at each hit, scaled to its speed, a tapering streak behind a fast puck (each table's
own colour, `streak`), a flash of the scorer's colour with the slot lighting up, a small shake on hard hits and
goals.

**Controllers** go through [controls.js](../site/controls.md) (`PAD`): with two players `PAD.seat` gives each their own, with one `PAD.me` is the
one in use. The shared script moves through the menus, starting on the mode you played last.

**Smoothness**: the match moves in 1/120 s steps and the puck and mallets are drawn between the last two
(`setView()`), so they glide on 75, 90 and 144 Hz screens too. **First match**: no help page first; you start with
the puck and three hints at the top of the table (`CO`, `#tip`), the first naming the control in use (finger,
controller, or your keys and the mouse), each gone once you've done it.

**The winning goal** is shown again at half speed before the results (`REP`, the last 1.4 s; any key, tap or button
skips it; never online). **Flat two-player mode** (`body.flat`, 2 Players on a touch screen): each finger belongs to
the half it first touched (pointer ids are tracked, so both can drag at once), and the words for each player (GOAL!,
Play it!, the start hint) and their score face that player's end of the table.

**Sound** is made in the page (`SFX`): a plastic knock for hits, a wooden clack for rails, a ping for posts, a goal
sting, and a soft air hiss under play; nobody has listened to it on many devices yet, so the loudness wants a check
by ear.

**Online** (Online 1v1 on the menu; `rooms/gk-<code>` in the shared Firebase Realtime Database, the Firebase config
and SDK loading copied from Smash Dudes): a name box (`#name`, saved as `glidepuck:name`), a room box (`#room`,
after a fixed `gk-`) and Play in room (`#joinRoom`), the ids party.js presses for a Play together launch (`gk` in
its `GAMES`, max 2; also in social.js and hot.js). An invite (`ascoding11.com/#gk-<code>`, routed by the home page's
invite chain and `data-invite="gk"` on the card's Play button, and by the phone page's `PREFIX`) opens the game with
the code filled in. Each browser writes only its own `rooms/gk-<code>/players/<uid>` (removed on disconnect), about
20 times a second in a match and once a second otherwise. It carries `n`, `c` (a colour), `x`, `z`, `h` (always 0
here) and `ts`, the six fields the shared rules require, plus `j` (join time), `rd` (ready for a rematch after match
`mid`) and `m` (its mallet, table coordinates). A room takes two; whoever joined first is the **host**: seat 0
(red), and its browser runs the match with the same core (`step()`), so the puck, the rules and the score, goals
included, are the host's call. The host's node adds `g`: the match id, the puck, phase, score, stall timer and the
last 10 events (goals, the host's hits, warnings, serves, the end) for the guest's sounds and effects, and the
results at the end. The **guest** is seat 1 (blue) and sees the table turned half a turn (`V.flip`), so both players
defend the bottom (or the left, sideways). Each player's own mallet moves at once in their browser; the other one is
drawn through `../netsmooth.js` from its `ts`-stamped updates. The guest's browser moves its own copy of the puck
between the host's updates (from the host's puck, moved on by the update's age with `movePuck`, the jump eased out
over about 0.1 s) and bounces it off its own mallet straight away; such a hit goes to the host as `hk` (where the
puck was and how fast it left), and the host takes it, moved on by its delay, unless the host's own mallet has
touched the puck since or a new point has started. In the host's core the guest's mallet is a `ghost` (drawn, never
touched), and a goal on the guest's side waits 0.4 s (`holdT`) for such a hit before it counts, so a save the guest
saw isn't lost to the delay. The match starts on its own once two people are in the lobby, at the host's match
length; Rematch starts again once both have pressed it.

**A best of 3, 5 or 7 online** is a run of ordinary matches: 4 s after a game the host starts the next with a new
`mid`, and `g.sr` (`[best, host's games, guest's games, game number]`) tells the guest how the match stands. Older
pages still work both ways: an older guest sees each game end and the next begin, an older host just plays one game.
`g.bx` has four more numbers at its end (shots on goal, goals off a rail, own goals, average shot) and a goal event
a seventh (1 off a rail, 2 an own goal). The pause button and How to play only open their screens
online (play goes on), and a hidden host tab keeps the match running on a timer. Online matches don't count for the stats or your
bot record. gamechat.js is loaded, so a party's chat works over it. Tested with two Playwright pages in one room (a
desktop page and a phone-sized touch page): start, scores, the guest's hits (taken by the host), a full match to the
end, Rematch, and a player leaving; and again in December 2026 with a faked database for best of 3, new page against
new, an older guest and an older host; not yet tried by two people on school Wi-Fi.

**A lost connection doesn't end a match** (`matchTick()`, December 2026). The two seats are fixed until it is over
(`ON.oppUid`, `ON.seat`). When the other page hasn't been heard for 3 s (`AWAY_MS`), the match stands still on both
screens with a countdown, and goes on with the same score once they are back. A guest who reloads and presses Play
again gets the same match back too. So does the host, whose page holds the match: it takes the match along over the
reload (`carryMatch()`, `carried()`, `backToMatch()`, see `NetKeep.carry` in `_docs/site/netkeep.md`) and has it in the
very first thing it writes, because a guest who sees the host without a match goes to the lobby. The point that was on
starts again. The match stands still until the room has the host again and the guest is there too, so it also outlasts a guest whose connection drops during that reload. A goal the page was still holding back (`S.pend`) counts after the reload. A guest on a page from before December 2026 may be in the lobby by then; a new match can start there. After
45 s (`WAIT_MS`), or at once when the other player leaves on purpose (`bye: 1` in their node just before it goes; a closed tab can't
be told from a reload, so that one is waited for), you are back in the lobby. Somebody else who comes into the room
meanwhile can't take a seat or touch the match, and is told the room is full. A page from before December 2026 still
ends the match by itself after a few seconds, and sends no `bye`.

**Saved in this browser only**: `glidepuck:save` (`{ v: 1, lvl, to, table, games, ends, rec: { easy, normal, hard,
expert: [wins, losses] }, run, help, lastMode }`, `run` being the current winning streak against any level; `games`
1, 3, 5 or 7 and `ends` 1 or 0, both absent in older saves), `glidepuck:ladder`
(`{ v: 1, up, rec: { rival: [wins, losses] } }`, `up` being how many are beaten), `glidepuck:practice`
(`{ v: 1, shoot, save }`, the best scores), `glidepuck:mute`, `glidepuck:name` (your online name), keys under
`keybinds:glidepuck`.

**Stats** (stats.js, games against the bot only, since two players on one device share one account): `add('wins')`,
`max('beat', 1 to 4)` and `max('streak')` for a win (a best of 3, 5 or 7 is one win), `add('goals')` for each of
your goals; a ladder match adds its win and goals but leaves `beat` and `streak` alone, and practice adds nothing;
the Leaderboards show Wins against bots, Goals against bots and Most wins in a row, and the Top player badge goes by
the win streak (3 or more).

**On touch screens** (`body.touch`) there are no buttons: you drag your mallet, which chases your finger at the
capped speed. **Looks** (`glidepuck/locker.js`, the shared Locker, fetched only for someone who may see it): 60
pucks, mallets, tables, goal effects and trails, drawn with `look2d.js` through the `LOOK` hooks in `index.html`
(all null for everyone else). Looks only: a puck and a mallet fill exactly the circle they hit with (only light goes
past it), every mallet keeps a ring in its player's own colour, a table changes colours and pictures but never the
lines, slots or rails, and a goal effect is over before the next puck. A worn table takes the place of the menu's
three; picking one there takes it off. Your puck, table and trail are your own view; online, the mallet and goal
effect travel as `lk` on the player's node (left out when none is worn) and the other player sees them if they have
the Locker's files. A test hook (`window.__gp`: `start(cfg)`, `cfgFor(mode)`, `G`, `V`, `toTable()`, `SX()`/`SY()`,
`run(seed, secs, hz)` for two bots that play the same match every time, and more) exists only when
`navigator.webdriver` is set. It has Spanish: its words are in `glidepuck/es.js` (lang.js).

**Short screens:** `#lvlSeg` (the four bot levels) shares out the card's width, so Expert isn't cut off sideways.

**The notch:** on short screens `.ov` keeps at least the phone's own side margins (`safe-area-inset-left/right`).
