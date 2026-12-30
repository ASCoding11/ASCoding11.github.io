# Sumo Duel

`e63334287a3deaa3/ringout/` · [All notes](../../README.md)

Sumo Duel (formerly Ringout; Back Room), a sumo wrestling duel in a round ring seen from above and a little in
front: you lose a bout by leaving the ring or by touching the floor with anything but your feet. For one player
against a bot or through a 15-bout tournament, two players on one computer, or two players online (one file, one
canvas, Web Audio, no libraries; Firebase only for online rooms and stats.js). It is our own take on the sumo-style
push-out genre: the name, the six animal wrestlers, the rings, art, sounds, words and numbers are all ours, and
there are no real wrestlers or ceremonial details (it's a sport with its own setting: a courtyard, an ice floe and a
rooftop).

**Two sets of rules** live in the core. Rules 2 (December 2026) is the game everyone plays now; rules 1 is the first
version, where only the edge ends a bout, kept bit for bit for online matches against a page still open from before
(see Online), so nothing under `S.rules > 1` may leak into it. What rules 2 adds is under Sumo rules below.

**Modes**: Vs Bot (four levels, Easy, Normal, Hard and Expert, with your win–loss record against each), Online (1v1,
see below) and 2 Players (P1 on WASD, Space to shove, Q to brace, E to sidestep; P2 on the arrows (or I, J, K, L), /
or U to shove, . or O to brace, , or ; to sidestep; or two controllers, the first one P1: stick or d-pad, A shove, X
/ LB / triggers brace, B or RB sidestep; every key can be changed under Change keys). Controllers go through
[controls.js](../site/controls.md) (`PAD`): `pollPads` reads each player's own from `PAD.seat`, the shared script moves through the menus,
`padName` gives the print on that player's controller, and in 2 Players pulling out either one pauses. Tournament (see below) is the
third way to play alone. A match is first to 3 bouts, or first to 2 (Quick); the menu also picks the ring. Against
the bot either player's keys work. The menu and the pause screen show both players' keys.

**The core** is the `<script id="core">` block (`window.ROCore`): the whole match as plain functions on plain
objects, with no page, clock or `Math.random` (one seeded random stream per match), so node can run it headless:
`newMatch({ chars, ring, first, bots, seed, rules, chg })` (`rules` 1 if left out; `chg: false` for no opening
charge) and `step(S, inputA, inputB)` every 1/120 s, where an input is `{ mx, my }` (the stick, -1 to 1) plus `br`
(Brace held) and `shP`, `ssP` (Shove, Sidestep pressed this step); what should be heard or shown goes into `S.ev`.
Units are metres and seconds, seen from above: the ring's centre is (0, 0), x runs right and y runs down the screen.
Both wrestlers move, then contact is settled (`contact()`: shove hits, then bodies pushing apart and trading
momentum, then each one leaning in), then the edge (`edges()`), and the two take turns to move first, step by step
(`S.flip`), the same fix as Rimshot's.

**Physics**: each wrestler is a disc with a mass, a radius, a drive and friction (`k`, per ring: the ice floe's is
under half the courtyard's and its grip is half, so you slide); walking into the other wrestler adds a steady push,
so a heavy, strong wrestler wins a plain shoving match.

**Moves** (`stepP()`): **Shove** is a wind-up (about 0.24 s, quicker for nimble wrestlers; the tell is a lean back
with the arms pulled in, a wedge on the floor and a yellow "!" over the head) and then a 0.15 s burst; it lands on
someone within 48° of where it was aimed when the wind-up ended (the aim turns slowly during the wind-up), as an
impulse divided by their mass at that moment (lighter while they are off balance). A shove that lands on nobody is a
whiff: the shover slides on for 0.6 s, toward the edge if that's where they were aimed.

**Brace** (held) makes you 3 to 4.4 times heavier from the front (within 72°), stops you moving and drains stamina;
a shove into its front bounces off, throwing the shover back and leaving them staggered for 0.42 s, but a shove from
the side still moves you. A wind-up can be pulled back into a brace.

**Sidestep** is a 0.17 s hop to the side (the side the stick points, or toward the middle) and a little back, then a
short landing (0.16 s) when a shove takes you further. So Shove beats a sidestep that comes too early, Brace beats
Shove, and a Sidestep gets you round a Brace.

**Sumo rules** (rules 2): **Balance** (`p.blc`, 1 to 0) is the white bar over the green stamina one. Shoves that
land, charges, whiffs, bouncing off a brace and failed throws cost it (`upset()`, divided by the wrestler's
`poise`), it comes back by itself, and at 0 they are on the floor and have lost (`floor()`).

**The opening charge**: both start on their lines, a ring closes on the start mark at a moment that varies by up to
0.75 s, and Shove in the first 0.5 s is a charge instead of a shove, faster and harder the sooner it comes (full
strength in the first 0.08 s). Two charges that meet give the better timed and heavier one a small edge (`meet()`;
between Expert bots whoever wins it wins the bout about 57% of the time). Going early is a false start and both go
again; a second one in the same bout isn't stopped, but costs that wrestler their charge; a press less than 0.07 s
early isn't called and counts as perfect (`GO_EARLY`).

**The grip**: lean on the other wrestler for 0.2 s with neither of you doing anything else and you have hold of each
other (a brace doesn't stop it, so a grip is the answer to someone who only braces). The two then move as one
(`clinch()`): push at them to drive them out, heavier and stronger pushes more, whoever is winning builds up speed,
and heels on the edge hold for a while. The three buttons change: Shove **throws** (0.36 s of wind-up, stronger the
harder they are driving at you and the less balance they have, `throwPow()`), Brace **digs in** (stops a throw and
tips the thrower, but you can't push), Sidestep **breaks free** (a 0.26 s tug; someone driving hard, or winding up a
throw, falls forward). So a throw beats a hard drive, digging in beats a throw, driving beats digging in, and
breaking free beats overcommitting. After 7 s in a grip everyone's footing gets worse, so it can't stall.

**Techniques** (`TECHS`): every bout ends with a named one, in plain English beside the Japanese (Push out,
Oshidashi): 15 of them, 13 winning techniques and two for beating yourself (Isamiashi and Koshikudake, which real
sumo also keeps apart from its 82). The point banner and the results name them, and Techniques on the menu lists all
15 with how many times you've won by each.

**Tournament**: 15 single bouts, one a day, against the other wrestlers in a shuffled order; 8 wins is a winning
record (the real kachi-koshi) and moves you up one of eight ranks of our own (Newcomer, Trainee, Contender,
Challenger, Headliner, Ring Star, Champion, Legend), 5 to 7 keeps your rank (kinder than the real thing, and the
panel says so), 4 or fewer drops you one, and 13 takes the cup. The bot's level comes from your rank and the day
(`tourLvl()`). It saves after every bout; leaving in the middle of one doesn't count it, and there is no Restart.
Its bouts add only to the Bouts won stat, not to wins, the streak or your record against each level.

**The coach** (`TIPS`, `coachStep()`): against the bot, one line at a time names the key (or controller button, or
touch button) for what is happening right now, goes away for good once you've done it a few times, and slows the
match down the first two times an answer has to be quick. How to play has Show me the tips again. In a grip a small
panel shows the three moves with their keys; against Easy and Normal the right one lights up. R, Enter or a
controller's A is a rematch, or the next tournament bout.

**Stamina**: shoves, sidesteps and bracing cost it and walking brings it back; below half a bar every move gets
weaker, down to 38% at empty. **The edge**: you're out when your middle crosses the edge. Reach the last 0.32 m
moving outward slower than 3.3 m/s and you **teeter** instead: a balance meter that fills by itself, faster while
the other wrestler pushes on you, and empties while you push back toward the middle; empty it and you're back in,
fill it and you fall. A bout that runs past 18 s makes the ring close in (to 2.1 m), and one that somehow reaches 60
s goes to the wrestler nearer the middle (never seen in testing).

**Wrestlers** (`CHARS`): Moss (tortoise, The Boulder), Rhubarb (rhino, Battering Ram), Bramble (boar, Brawler),
Tansy (badger, Grinder), Kip (otter, Slippery) and Juniper (hare, Quickstep), each with weight, power, speed,
agility and stamina from 1 to 5, turned into numbers in `mkPlayer()` and tuned with bot-vs-bot round robins. Under
rules 2 each has one more number, `k2`, that evens the six out, and `FORM` makes each bot level play some of them a
touch sharper or sleepier (reaction, reading, throws), because some wrestlers suit slow bots and some quick ones;
the wrestler itself is the same one a player gets. Every wrestler against every other both ways, 1,800 matches per
level: each wins 44–55% at Easy, 47–53% at Normal, 44–54% at Hard and 44–58% at Expert (Rhubarb is the 58, Juniper
the 44). Seat 1 wins 49–51% of bouts at every level.

**Bots** (`BOTS`, `botInput()`): they press the same buttons a player can, see the other wrestler's moves `react`
seconds late, and differ only in the numbers in `BOTS`: how fast they react, how often they answer a wind-up with
the right counter (a brace, or a sidestep timed to the end of the wind-up), how well they keep between you and the
middle, how often they punish a stumble, go round a brace, and save themselves at the edge. Better bots also notice
a player who mashes Shove and brace for it.

**Made tougher in December 2026** (the owner found it too easy): Easy has `iq: 0` and plays exactly as before, as
the level for beginners; Normal, Hard and Expert have `iq` (0.5, 0.7, 1) and `edge`, which switch on smarter play:
they stand just out of reach while you could shove and step in to strike first when you walk into reach (judged from
where both will be when their shove bursts, `gapAt` against `reach`), never start a shove into one of yours that
will land first, pull their own wind-up back into a brace when yours will land first, brace when they are being
leaned on at their edge, walk round you rather than into you to get back to the middle, skip a shove that would
carry them out of the ring if you sidestep it (`rayEdge`), save stamina for shoves that can finish (`worth`), keep
answering a wind-up they first see while busy, and brace rather than hop when their back is to the edge or they are
tired. `BOT2` holds what they add under rules 2 (when they charge, how keen they are on a grip, how often they
throw, dig in and break free) and a few replaced numbers. They also react sooner (Normal 0.25 s, 0.215 under rules
2, Hard 0.2 s, Expert 0.14 s, against wind-ups of 0.21–0.26 s). Headless numbers under rules 2 (first to 3, random
wrestlers and rings; share of matches won against Easy / Normal / Hard / Expert, 200 each): a player who walks in
and shoves whenever in reach 100 / 55 / 9 / 2%; a decent scripted player (answers wind-ups 0.28 s late, digs in
against some throws, punishes stumbles, keeps off its edge) 100 / 80 / 61 / 25%; one that sidesteps every wind-up 90
/ 40 / 34 / 34%; one that only braces 83 / 1 / 0 / 0%; one that only walks in and grips 98 / 20 / 3 / 1%. Bot
against bot: Normal beats Easy 100%, Hard beats Normal 88%, Expert beats Hard 80%. Bouts between bots last 7 to 9 s
in the middle (half are longer), 66–75% take 4 to 15 s, and about a fifth end sooner. How they end at Normal, Hard
and Expert: pushed out 35–39%, forced out in a grip 16–21%, thrown 15–24%, thrust or crushed out 9–11%, pushed down
4–12%, the rest in small shares; Easy bots lean more, so 48% are forced out. Nothing ran to the 60 s limit. Humans
play differently from scripts, so this wants checking against real games; the numbers to turn are in `BOTS`, `BOT2`
and `FORM`.

**They remember a sidestepped start** (December 2026): Normal, Hard and Expert used to charge at the start just as often
however many times you stepped aside, so a player who always sidestepped at 0.2 s took 84% of matches from Expert
(44% without it). Now each start you sidestep makes the next charge less likely (`m.ducks`, up to 3, in `botInput()`), and
it fades by three quarters a bout once you stop. `resetBout` must not clear `ducks` or `duk`. A player who never sidesteps
at the start meets exactly the same bot as before, and so does everyone on Easy. Known miss: on Hard
charging is back to 87% of normal within three bouts of you stopping, where the goal was 90%. Scripted players, 2,000 matches each: the
same trick now wins 77% on Hard (was 90) and 52% on Expert. A player who only mashes Shove and also sidesteps every
start drops from 26 to 20% on Normal. Online matches have no bots.

**Drawing**: the wrestlers are drawn by `drawWrestler` (December 2026: both feet always planted under the body,
outlined arms from `arm(h)` drawn before the head and hands after it, a belt clipped to the body, and a head that
only goes behind the body when the wrestler really faces away, `headFront`; `portrait` shrinks the same drawing to
fit a card); the rings and their surroundings (Courtyard: clay on a low round platform with onlookers and planters;
Ice Floe: a floe in dark water; Rooftop: a mat with a glowing edge, string lights and the city) are a look only
apart from their size and friction (the rooftop ring is 3.9 m across the middle instead of 4.4, and the floe is
slippery); each is painted once into its own canvas, and the wrestlers are drawn in code (no pictures).

**Sound** is made in the page (`SFX`), with no music; nobody has listened to it on many devices yet, so the loudness
wants a check by ear. **Online** (rooms at `rooms/rg-<code>/players/<uid>` in the shared Firebase Realtime Database,
the same project and config as Smash Dudes; prefix `rg`; invite links `ascoding11.github.io/#rg-<code>`): the menu's
Online card has a name box (`#name`), a room code box (`#room`) and Play in room (`#joinRoom`), the ids party.js
fills in. Two people per room; a third is turned away. Each browser writes only its own node, about 20 times a
second while a match is on and once a second otherwise, and every node carries the six fields the shared rules ask
for (`n` name, `c` seat colour, `x`, `z` and `h` always 0, `ts` the time, server-corrected) plus `j` (when it
joined), `ch` (its wrestler), `rd` (ready in the lobby) and `mid` (the match it last played). Whoever has been in
the room longest is the host, seat 1 (P1, orange); the other is seat 2. The host's node also has `hs` (`ph` lobby or
play, `mid`, `seed`, `ring`, `first`, `ch` both wrestlers, `n` both names, `g` the guest's uid), and during a match
`s`, the whole match as a flat list of numbers (`snapOf()`: phase, score, bout, ring size and so on, then 19 numbers
per wrestler), and `e`, its last 16 events (`hostEvents()`, numbered `n` so none is played twice). The guest's node
has `in`: its stick, Brace, and running counts of its Shove and Sidestep presses, so a quick tap is never lost
between updates.

**Rules between old and new pages**: every node carries `rv`, the newest rules that page knows (`RV`, 2; a page from
before has none), and `hs.rv` is the lower of the two, set by the host when the match starts. Two new pages play
rules 2, without the timed charge (`chg: false`), because the guest sees the start late; a new page with an old one
plays rules 1, whichever is the host, and the lobby on the new page says why. Under rules 2 `s` has 7 more numbers
per wrestler after the ones above (`EXTRA`), so an old layout still reads.

**The host's browser runs the match** with the same core and seed as offline play, using the guest's `in` for seat 2
(`hostGuestIn()`); the guest runs nothing and draws both wrestlers from the host's updates with `../netsmooth.js`
(`guestFrame()`: updates stamped with the host's `ts`, positions and facing between updates, everything else from
the latest one at that moment), and plays each event when its view reaches it. So a ring-out can't come out
differently on the two screens; the price is that the guest's own wrestler answers its keys a little late (a round
trip plus netsmooth's delay, roughly a quarter to two fifths of a second on good Wi-Fi; not measured on school
Wi-Fi). The lobby (`#lobby`) shows both players, a wrestler picker (‹ ›, saved as `c1` like the menu's pick), Ready,
the invite link with Copy link, and the host's ring and match length (set on the menu). The host starts the match
when both are ready; after it, Rematch (ready) goes back to the lobby already ready. Pause doesn't stop an online
match (the screen says Still playing; Menu becomes Leave room), and neither does How to play. Online results don't change your record against the bots or the stats. Sumo Duel is
also listed in party.js (up to 2), social.js, playingnow.js, hot.js and the phone page's invite list, and loads
gamechat.js. Tested with two Playwright Chromium windows in one live room (keyboard, and a phone guest using the
touch stick and buttons upright and sideways): moves, shoves, three ring-outs and the result agree on both screens,
and rematch and leaving work. A hidden host tab keeps the match running on a timer. The host lets go of the guest's
stick when nothing has been heard for 1.6 s, so a wrestler whose player has no signal stands still instead of walking on.

**A lost connection doesn't end a match** (`matchTick()`, December 2026). The two seats are fixed until it is over
(`NET.mate`, `NET.amHost`). When the other page hasn't been heard for 3 s (`AWAY_MS`), the match stands still on both
screens with a countdown, and goes on with the same score once they are back. A guest who reloads and presses Play
again gets the same match back too. So does the host, whose page holds the match: it takes the match along over the
reload (`carryMatch()`, `carried()`, `backToMatch()`, see `NetKeep.carry` in `_docs/site/netkeep.md`) and has it in the
very first thing it writes, because a guest who sees the host without a match goes to the lobby. The bout that was on
starts again. The match stands still until the room has the host again and the guest is there too, so it also outlasts a guest whose connection drops during that reload. A guest who gave up (a page from before December 2026 does so within seconds) is in the lobby by then: their entry still has that match's `mid`, but no `in`, which is only sent in a match. The host sees that, goes to the lobby too, and a new match can start there. After
45 s (`WAIT_MS`), or at once when the other player leaves on purpose (`bye: 1` in their node just before it goes; a closed tab can't
be told from a reload, so that one is waited for), you are back in the lobby. Somebody else who comes into the room
meanwhile can't take a seat or touch the match, and is told the room is full. A page from before December 2026 still
ends the match by itself after a few seconds, and sends no `bye`. The page leaves its room when it is put away
(`pagehide`) but keeps the room in the address; if the browser shows that same page again (Back, Forward), it loads
itself afresh (`pageshow`), so the player can go back in.

**Saved in this browser only**: `ringout:save` (`{ v: 1, lvl, first, ring, c1, c2, rec: { easy, normal, hard,
expert: [wins, losses] }, streak, best, help, lastMode }`), `ringout:career` (new with rules 2: `{ v: 1, t: {
technique: times won by it }, coach: { tip: times shown, 9 once learned }, rank, best, cups, clean, tours, tour: {
res: 'wlw…', opp: [15], ch } or null }`), `ringout:mute`, `ringout:name` (your online name), keys under
`keybinds:ringout`.

**Stats** (stats.js, games against the bot only, since two players on one keyboard share one account): `add('wins')`
and `max('beat', 1 to 4)` for a win, `add('bouts', n)` for the bouts you won in a match, and `max('streak')` for
wins in a row against Normal or harder; the Leaderboards show Wins against bots, Bouts won and Most wins in a row,
and the Top player badge goes by the streak (3 or more).

**On touch screens** (`body.touch`): a stick on the left and SHOVE, BRACE (hold) and STEP on the right; upright they
sit in a band under the ring, sideways in the spaces either side of it. They show against the bot and online, and
are hidden in 2 Players, which needs a keyboard or two controllers (the menu says so on a phone). The phone page's
row has `land` off: both ways play, and upright the ring is bigger. The Tournament panel is
tighter on a screen under 420 px tall and its buttons stick to the bottom, so First bout / Next bout is in view as it
opens; it always opens scrolled to the top, so the new score shows after a bout.

**Looks** (`ringout/locker.js`, the shared Locker, fetched only for someone who may see it): 51 wrestlers, belts,
rings, emotes and ring-out effects, drawn with `look2d.js` through the `LOOKS` hooks in `index.html` (all null for
everyone else; the plain wrestler is `drawWrestler()`). Looks only: a dressed wrestler is still the one you picked,
at its size, with its feet, hands and facing where they always are and nothing wide at its feet (this game is all
about where you stand); a belt keeps its player's colour along both edges and in the knot; a ring look changes the
ground and what's around it, never where the edge is, and the Ice Floe always keeps its own picture, because it's
slippery and has to look it. Everyone sees their own ring look. Emotes (what the winner does) and ring-out effects
(what the winner's look does to the loser) are pictures only, played after a bout is decided, at full speed through
the slow motion, and stop when the next bout begins. The first wrestler wears yours, against the bot and in 2
Players; bots are always plain. Online, what's worn travels as `lk` on the player's node (left out when nothing is),
and the other player sees it if they have the Locker's files. A test hook (`window.__ro`: `start(cfg)`, `G`, `V`,
`layout()`, `freeze()` and more) exists only when `navigator.webdriver` is set. It has Spanish: its words are in
`ringout/es.js` (lang.js); the wrestlers' names stay as they are.

**Reduced motion (December 2026):** when the device asks for less movement (`prefers-reduced-motion`), the ring doesn't shake (`CALM` in `index.html`; drawing only, read once when the page opens). Everyone else sees the game exactly as before.
