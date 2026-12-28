# Tank Duel

`e63334287a3deaa3/tread-duel/` · [All notes](../../README.md)

Tank Duel (formerly Tread Duel; Back Room), a top-down tank duel on a one-screen tile arena, for one player against
a bot, two players on one computer, or two players online (one file, one canvas, Web Audio, no libraries; Firebase
only for online rooms and stats.js). It is our own take on the tank duel genre: the name, the tanks, the six arenas,
art, sounds, words and numbers are ours, and none of the well-known tank games' looks, mazes or exact rules are used
(the arenas are hand-made and fixed, not random mazes).

**Modes**: Online (below), Vs Bot (four levels, Easy, Normal, Hard and Expert, with your win–loss record against
each) and 2 Players (P1 on W/S to drive, A/D to turn, Space to fire, Q or E to use a pickup; P2 on the arrows (or I,
J, K, L), / or O to fire, . or U for a pickup; or two controllers, the first one P1, where the d-pad is tank
controls and the stick points and drives like the touch stick; every key can be changed under Change keys). Controllers go through
[controls.js](../site/controls.md) (`GPAD`, because `PAD` is the margin round the board): `pollPads` reads each player's own from
`GPAD.seat`, the shared script moves through the menus, and in 2 Players pulling out either one pauses. P2 fires
on / or O rather than K because K is already Back in the I J K L cluster. Against a bot either player's keys work.
On a phone the 2 Players card has no Play button until a key is pressed or two controllers are connected (`twoOk()`,
`body.notwo`). The menu picks the arena (one of six, or Mixed: a different one each round, always in the same order from a random first one), the rounds
to win (3, 5 or 7) and turns Pickups on or off.

**The core** is the `<script id="core">` block (`window.TDCore`): the whole match as plain functions on plain
objects, with no page, clock or `Math.random` (one seeded random stream per match), so node can run it headless:
`newMatch({ arena, target, picks, bots, seed })` and `step(S, inputA, inputB)` every 1/120 s, where an input is
`{ turn, drive }` (-1 to 1, held), `fire` and `use` (pressed this step), and optionally `ja`, `jm` (a stick angle
and strength: the tank turns toward it and drives once it roughly faces that way); what should be heard or shown
goes into `S.ev`. Units are tiles: the grid is 17 × 11 with the border walls, x runs right and y down, and angles
turn clockwise on screen.

**Rules**: tank controls (left and right turn the hull, up and down drive; reverse is slower), and the gun points
the way the hull faces. A shell flies at 5.4 tiles/s and bounces off walls twice; the third wall it meets ends it.
Shells use a grid walk from cell edge to cell edge (`cast()`), so they can't pass through a wall at any speed. At
most 3 of your own shells at once, 0.3 s between shots, and you can't fire with the barrel against a wall. One hit
knocks a tank out and ends the round, your own shells included (a fresh shell can't hit the tank that fired it for
0.15 s unless it has bounced). Two shells that meet knock each other out. If both tanks go in the same step the
round is a draw; a round with no hit in 60 s is a draw too. First to the set number of round wins takes the match.

**Arenas** (`ARENAS` in the core): Dust Depot, Frozen Lake (mostly ice: tanks slide, with grip of 1.7 against 16 on
the ground), Hedge Garden, Crate Roof, Kiln Yard and Canal Docks. Each map is mirrored through its centre when read
(the first half wins), so both spawns and every pickup spot are equal; `#` is a wall, `x` a crate (one shell breaks
it and ends the shell), `w` water (stops tanks, shells fly over), `~` ice, `o` a pickup spot. How each one looks
(`THEMES` in the page) is drawing only.

**Pickups** (when on): from 5 s into a round, every 8 s, a pair of the same kind appears on mirrored spots (or one
in the middle), up to two on the floor; drive over one to carry it (one at a time), use it when you like: Rush (7 s
of faster shells and shorter reloads), Shield (takes the next hit, your own shells included) or Mine (dropped behind
you, arms after 0.9 s, goes off when a tank comes close or a shell hits it, and knocks out any tank within 0.8
tiles).

**Seat fairness**: the two tanks take turns to move first, step by step, and shells, mines, pickups and hits are
dealt with after both have moved. The second seat's bot runs its path search in the arena turned through 180 degrees
and its wall collisions in the turned order, so ties break the same way for both seats; before that, Easy mirror
matches went 32–68 between the seats.

**Bots** (`BOTS`, `botInput()`): they press the same controls a player has. They find their way with grid A* (8
ways, no corner cutting, around mines); they aim by tracing shells with the core's own `shellPath()` (straight shots
at every level, one-bounce shots at Hard, two-bounce shots at Expert, at where the other tank will be by the time
the shell gets there); at Hard and Expert they dodge shells they have noticed (each shell is noticed or not once, at
a chance per level, after their reaction time) by trying seven moves ahead of time. Levels differ only in the
numbers in `BOTS`: reaction time, how often they rethink, aim error, bounces, `selfCare` (the chance a shot that
could come back at them is turned down; a shot that would surely hit themselves is always turned down), dodging,
time between shots, lead and speed. In 1,000-match mirror runs each seat wins about half at every level, and each
level beats the one below it most of the time (see the pull request for the numbers).

**Drawing**: the arena is drawn once into its own canvas per size (floor, shadows) with the walls on a second layer
drawn over the tanks, so a tank just above a wall slips behind it; tread prints and scorch marks go on a third layer
cleared each round; crates, pickups, mines, tanks, shells, trails and effects are drawn each frame. A dotted line
shows where each human player's barrel points. On phones, YOU stands over your own tank until about 3 s into each
round (against the bot and online), an upright phone's score bar has the names over the dots, the turn-your-phone line
sits under the arena (`--ty` from `layout()`), and Rematch and Menu stay pinned to the bottom of the results sideways.

**Sound** is made in the page (`SFX`) with a quiet engine hum per tank; there is no music, and nobody has listened
to it on many devices yet. **Online** (`rooms/td-<code>` in the shared Firebase Realtime Database, the same config,
SDK loading and room pattern as Smash Dudes' `Net`; prefix `td`, `data-invite="td"` on its Play button, in the home
page's invite chain and in party.js's `GAMES` with `max: 2`; loads `gamechat.js`, `namefilter.js` and
`../netsmooth.js`): Play online opens a panel with a name (`#name`, saved as `tread-duel:name`) and a room code
(`#room`, blank makes a 4-digit one) and Play in room (`#joinRoom`); an invite `#td-<code>` fills the code in. A
room holds two people (a third is turned away); whoever has been in it longest (smallest `j`) is the host and drives
the orange tank (seat 0), the other the blue one (seat 1). The room screen lists both, lets the host change the
arena, rounds and pickups (the menu's own `.opts` controls, moved in) and press Start; Rematch on the results is the
host's too, and a player who leaves sends the other back to the room screen. Each player's node
`rooms/td-<code>/players/<uid>` carries `n`, `c` (the seat colour), `x`, `z`, `h` (always 0) and `ts` (the shared
rules require all six), `j`, and: from the host, `m` (`{ id, gu, ph: 'lobby'|'play', ar, tg, pk, sd }`, the match, its
guest and its seed) and, during a match, `s`, the world (`mid`, round, arena index, phase, score, round time, over/winner, the
host's tank, alive/item/shield/rush for both, shells, mines, pickups, broken crate cells, the results table numbers,
`fq` and `uq` the last guest shot and pickup use it took (a guest who reloaded counts on from there), and `e`, the last 2 s of core events with a sequence number and time); from the
guest, `g` (`mid`, its round, its own tank, and its recent shots `f` [seq, x, y, angle, time] and pickup uses `u`).

**Who decides what**: the host's browser runs the match in the core exactly as offline, with the guest's tank marked
`ext` (the core then doesn't drive it; the page places it from the guest's updates through NetSmooth, and fires a
guest shot from the position and angle the guest sent, if that is within 1.5 tiles of where the host has it and not
in a wall), so every shell, bounce, crate, pickup, mine, hit and score is the host's and the two screens can't
disagree. The guest's browser drives its own tank with the core's `drive()` (the same steering, ice and wall
collisions at the same 1/120 s steps, pushed out of the other tank), so it feels the same as offline; it checks a
shot the way the core does (reload, three shells out, barrel against a wall), plays it at once and sends it straight
away. It shows the host's tank, shells (moved on along `shellPath()` from each update), pickups, mines, crates,
score and events at the same moment in the past (a NetSmooth lag on the host's `ts`), so a shell meets the tank it
hits on screen. The guest's own shell appears once the host has fired it, a round trip plus that delay after the
press (about a third of a second in testing), and hits are judged where the host sees each tank, which favours the
host by about that much. Updates go about 20 times a second while a match is on; a hidden host tab keeps the match
running on a timer. Online games don't touch the save, the record or stats.js. The core's online additions (`ext` in
`stepTank`, `control()` shared by `step()` and `drive()`, `FIRE_CD` and `RUSHV` exported) leave offline play step
for step the same.

**A lost connection doesn't end a match** (`matchTick()`, December 2026). The two seats are fixed until it is over
(`ON.opp`, `ON.host`). When the other page hasn't been heard for 3 s (`AWAY_MS`), the match stands still on both
screens with a countdown, and goes on with the same score once they are back. A guest who reloads and presses Play
again gets the same match back too. So does the host, whose page holds the match: it takes the match along over the
reload (`carryMatch()`, `carried()`, `backToMatch()`, see `NetKeep.carry` in `_docs/site/netkeep.md`) and has it in the
very first thing it writes, because a guest who sees the host without a match goes to the lobby. The round that was on
starts again. The match stands still until the room has the host again and the guest is there too, so it also outlasts a guest whose connection drops during that reload. A guest on a page from before December 2026 may be in the lobby by then; a new match can start there. After
45 s (`WAIT_MS`), or at once when the other player leaves on purpose (`bye: 1` in their node just before it goes; a closed tab can't
be told from a reload, so that one is waited for), you are back in the lobby. Somebody else who comes into the room
meanwhile can't take a seat or touch the match, and is told the room is full. A page from before December 2026 still
ends the match by itself after a few seconds, and sends no `bye`. The page leaves its room when it is put away
(`pagehide`) but keeps the room in the address; if the browser shows that same page again (Back, Forward), it loads
itself afresh (`pageshow`), so the player can go back in.

**Saved in this browser only**: `tread-duel:save` (`{ v: 1, lvl, arena (-1 for Mixed), target, picks, rec: { easy,
normal, hard, expert: [wins, losses] }, run, best, help, lastMode }`), `tread-duel:mute`, keys under
`keybinds:tread-duel`, the online name in `tread-duel:name`.

**Stats** (stats.js, games against the bot only, since two players on one keyboard share one account): `add('wins')`
and `max('beat', 1 to 4)` for a win, `add('kos', n)` for the tanks you knocked out in a match, and `max('streak')`
for your run of match wins in a row against Normal or harder (`run` in the save; a loss at those levels ends it);
the Leaderboards show Wins against bots, the win streak and Knockouts, and the Top player badge goes by the win
streak (3 or more).

**On touch screens** (`body.touch`): a stick on the left (push the way you want to go: the tank turns that way and
drives) and FIRE and USE on the right; sideways they stand in columns either side of the arena, upright in a band
under it (the phone page opens it sideways). They are hidden in 2 Players, which needs a keyboard or two controllers
(the menu says so on a phone), and shown online.

**Looks** (`tread-duel/locker.js`, the shared Locker, fetched only for someone who may see it): 53 camouflages,
decals, shell tracers, wreck effects and badges, drawn with `look2d.js` through the `LOOK` hooks in `index.html`
(all null for everyone else; the plain tank is `drawHull()`). Looks only: a tank keeps its size, treads and barrel,
and its player's colour stays on the rim of the hull, the turret's ring and the mark on the back deck; a shell is
always the game's own, a tracer only the tail behind it, in solid colours so it shows on snow and sand; a wreck
effect plays over the usual fire when you knock the other tank out (not when a tank hits itself) and is over before
the next round. The first tank wears yours, against the bot and in 2 Players; bots are always plain. The badge
stands beside the name in the score bar (not on screens 400 px wide or less, where the names are hidden too), in the
room's list, and large when its owner takes a round or the match. Online, what's worn travels as `lk` on the
player's node (left out when nothing is), and the other player sees it if they have the Locker's files. A test hook
(`window.__td`: `start(cfg)`, `G`, `R`, `V`, `input(i)`, `freeze()`, `ON`, `Net`, `hostStart()` and more) exists
only when `navigator.webdriver` is set. It has Spanish: its words are in `tread-duel/es.js` (lang.js).
