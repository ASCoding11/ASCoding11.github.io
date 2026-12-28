# Sandspike

`e63334287a3deaa3/sandspike/` · [All notes](../../README.md)

Sandspike (Back Room), beach volleyball in side view, two a side (doubles) or one-on-one, for one player with a bot
partner against bots, two players on one computer, or two players online one-on-one (one file, one canvas, Web
Audio, no libraries; Firebase only for stats.js and the online rooms). It is our own take on the genre: the name,
the five players, beaches, art, sounds, words and numbers are all ours; the players are drawn people, not blobs, and
nothing copies the look of another volleyball game.

**Modes**: Vs Bots (Doubles, the default, or One-on-one; four levels, Easy, Normal, Hard and Expert, with your
win–loss record against each, kept apart for doubles) and 2 Players (Partners against two bots, Rivals each with a
bot partner, or 1v1; P1 on A/D to move, W or Q to jump, Space or E to hit; P2 on the arrows (or J, L, I, K), Up, I
or U to jump, `/`, `.` or O to hit; or two controllers through [controls.js](../site/controls.md), the first one
P1, each picking their own player; every key can be changed under Change
keys; the menu and the pause screen show both players' keys). Against the bot either player's keys work. Matches are
Quick (first to 7), Standard (first to 15) or a Full match (best of three sets to 21, 21 and 15, not online), always
win by 2, on one of three beaches (Noon, Sunset, Night under floodlights; a look only, the rules are the same).

**The one-on-one core** is the `<script id="core">` block (`window.SSCore`): the whole match as plain functions on
plain objects, with no page, clock or `Math.random` (one seeded Mulberry32 stream per match), so node can run it
headless: `newMatch({ chars, to, bots, seed, best })` (`best: 3` for a Full match; nothing changes without it) and
`step(S, inputA, inputB)` every 1/120 s, where an input is `{ l, r, h }` (held; `h` is Hit, held for a serve) plus
`jP, hP` (pressed this step); what should be heard or shown goes into `S.ev`. Units are metres and seconds: x runs
along the court with the net at 0 (seat 0 on the left), the end lines are 6.4 m from the net, the net is 2.2 m high,
y is height, and the ball (radius 0.27 m, a deliberately big ball) falls at 8.2 m/s² so it can be read. Both players
move, then contact is checked (`canTouch()`, `hit()`); the two take turns to move first, step by step, and when both
could touch the ball on the same step the one that moved second goes first (the lesson from Rimshot's seat bias).
The ball step (`ballStep()`) is shared by the match and by `predict()`, which the bots and the landing shadow use,
so they always agree with what happens.

**Rules**: rally scoring, the rally's winner serves next, and the first server is picked by the seeded stream. The
ball landing in on your side, or out after your touch, is a point to the other player; a ball off the net just
bounces (a soft mesh and a springier tape). Up to three touches a side, more than one in a row allowed; a fourth is
a point to the other side, and the serve counts as the server's three (they can't touch it again before it crosses).
A rally longer than 30 s ends as out (a safety net; bots never get there).

**One Hit button** (`hit()`): on the sand a bump, high and soft, aimed at the front of your own court (1.7 m from
the net); holding toward the net bumps it over (about 4.2 m deep on the other side); holding back sets it up for
yourself (a little toward the net); in the air it is a spike, sharp and short (about 2 m past the net) when holding
toward the net, deep (about 5.3 m) with nothing held, a soft tip with back held; a spike is lifted just enough to
clear the tape when it's hit from above the net, so a spike from too far back sails long. Running fast at a low ball
ahead of you, Hit is a dive with longer reach (0.36 s), then 0.62 s getting up. A hard incoming ball (a spike) makes
a pass less exact, less so with more Control.

**Serve**: hold Hit to charge for a second (a meter over the server shows the safe band), let go to serve; the power
sets how deep it lands (1 m to 6.9 m past the net), so too little hits the net and too much goes long; let go in the
air for a faster, flatter jump serve, which is lifted over the tape and so goes long when overcharged.

**Doubles** (December 2026) has its own core, `<script id="core2">` (`window.SSDuo`), so one-on-one and its online
rooms can't be affected by it: same style (`newMatch({ chars: [4], to or best: 3, bots: [4 levels, or null for a
person], ends, auto, seed })`, `step(S, [4 inputs])` at 120 Hz, seeded, headless), but on a court with width and at
true size: 16 × 8 m, a 2.43 m net, a 0.21 m ball. Players 0 and 1 are the left team at the start, 2 and 3 the right.
x is steered by the player; z (across the court) is walked for everyone, people included (`assist`, `p.zt`), which
is what keeps it a side-view game with two directions, Jump and Hit. One-on-one keeps its smaller court (12.8 m
long, 2.2 m net): it is tuned for one player covering a side, and the online match depends on it.

**Doubles rules:** three contacts a side, nobody twice in a row (a second touch by the same player simply does
nothing, so it is never whistled), a block counts as the first contact and the blocker may play the next, rally
scoring, partners take turns to serve, ends change every 7 points (5 in a set to 15; the Switch ends switch turns it
off), a ball that crosses outside the antennas or under the net is lost. Not modelled: whistled doubles, lifts and
open-hand tips, net touches, foot faults, time-outs.

**Doubles shots:** on the sand the touch number decides (pass, set, over; toward the net is over on any touch); in
the air nothing held is hard and cross-court, toward the net a cut shot, back a pokey, and with Down held (`p1down`,
`p2down`, stick or d-pad down) or Jump pressed again in the air the same three go down the line (back and line is a
roll shot); on touch the JUMP button reads LINE while you're in the air. Jumping at the net while the other side
attacks puts the arms up: a stuff, a touch that stays in play, or a tool off the hands. A float serve drifts, a jump
serve is faster; the meter's green part is worked out for each serve (`serveBand()`).

**The bot partner** takes whichever job the person leaves (`netter()`: come within about 3 m of the net and you are
the blocker), and `S.ask` is always the one player whose ball it is, so two never chase the same ball; on your side
it calls Mine! or Yours!. Your partner plays at the bots' level, but at Normal when they are on Easy.

**Drawing must never call `brain()`** (doubles). It works out `S.ask` and `S.atkT` once a touch, and only `step()` may
do it. Until 26 December 2026 `aid()`, which draws the landing ring, called it too, between steps, with the ball's path
from before the touch: about half of the balls bumped over then belonged to nobody and about half of the sets lost
their spike (nearly all of them on a 120 Hz screen). Matches that are never drawn didn't show it, so test doubles with
`D.predict()` and `D.aid(S, 0)` after each step.

**Doubles numbers** (bots of one level against each other, 150 matches to 15 per level): rallies average 7.9, 6.6,
6.1 and 5.8 s from Easy to Expert, side-outs 52, 61, 62 and 62%, aces 15, 7, 4 and 2% of rallies, block points 0.3,
4, 8 and 8%, kills 35, 42, 49 and 51% of attacks; Normal beats Easy 99%, Hard beats Normal 99%, Expert beats Hard
89%; mirrored teams win 49–52% (1,500 matches to 15 each); no rally got stuck in 16,000 (a 120 s rally would end as
out). Each player wins 48–52% at Normal and 47–53% at Expert. Only bots have been measured; nobody has checked it
against real games yet.

**Help for new players** (each a switch on the menu): Coach (a strip under the score that names the key for the
moment; one player only; the first few rallies run a fifth slower while the ball is yours; it turns itself off after
a finished match, and with it on the How to play page isn't forced first), Landing marks (where the ball will land,
and a ring to stand in with a second ring closing on it: hit, or jump for a spike, when they meet) and Auto-run
(doubles only, off by default: your player walks to the ball while no direction is held).

**Players** (`CHARS`): Lani (Quick feet), Bram (Heavy hitter), Ines (Sky high), Tavo (Steady) and Wren (Digger),
each with speed, jump, power and control from 1 to 5 and a height (1.70 to 1.90 m). Tuned with bot-vs-bot round
robins (every player against every other both ways, 600 matches to 7 per level): each wins 42–57% at Normal (Bram
lowest, Tavo highest), 46–56% at Easy, 46–55% at Hard and 43–58% at Expert. Humans play differently from bots, so
this wants checking against real games.

**Bots** (`BOTS`, `botInput()`, `plan()`): they press the same buttons a player can, read each new hit `react`
seconds late and `err` metres off (the error shrinks as the ball comes closer), and differ only in the numbers in
`BOTS` (reaction, read error, footwork speed, missed timing, how often they build a rally into a spike, how often a
spike goes where the other player isn't, tips, leaving balls that are going out, jump serves and serve power).
Expert mixes sharp spikes, deep spikes and tips into the open court. Bot-vs-bot (1,000 matches to 7 each): Normal
beats Easy 98%, Hard beats Normal 99% and Expert beats Hard 91% of the time, and in mirror matches seat 0 wins
50–52.5% at every level.

**Drawing**: the court is seen from the side with its width squeezed into a slight slant (`KX`, `KY`); the sky, sea
and the sand layer (court ropes, crowd, umbrellas, palms, floodlights) are drawn once per size and beach
(`buildBG()`, `buildWorld()`); the ball's shadow sits where `predict()` says it will land and sharpens as it drops.
A screen wider than it is tall always shows the whole court; a screen taller than it is wide follows the ball, and
keeps the player you steer in view (always in doubles, and against a bot once the ball is coming your way). A big
spike heading for open sand gets a short slow-motion beat (the page only; the core runs the same).

**Sound** is made in the page (`SFX`, plus a wave and crowd loop that Crowd and waves turns off); nobody has
listened to it on many devices yet. **Saved in this browser only**: `sandspike:save` (`{ v: 1, lvl, to, beach, amb,
c1, c2, rec: { easy, normal, hard, expert: [wins, losses] }, streak, help, lastMode, typ, typ2, full, c3, rec2,
coach, aid, auto, ends }`; the ones from `typ` on came with doubles and older saves get their defaults: the match
type of each card, a Full match, the partner last picked, the doubles record and the four switches),
`sandspike:mute`, keys under `keybinds:sandspike`.

**Stats** (stats.js, games against the bot only, since two players on one keyboard share one account):
`add('wins')`, `max('beat', 1 to 4)` and, against Normal or harder, `max('streak')` for a win; `add('kills')` with
your spike winners after every bot game. Doubles counts the same way, with only your own spike winners. The
Leaderboards show Wins against bots, Most wins in a row and Spike winners; the Top player badge goes by the win
streak (3 or more).

**On touch screens** (`body.touch`): a left and right pad, JUMP and HIT (hold HIT to power a serve; in one-on-one
hold the arrow away from the net while tapping HIT to set), in the band of sand under the court; best played
sideways. They are hidden in 2 Players, which needs a keyboard or two controllers (the menu says so on a phone). On an
upright phone the score bar puts each name over its score (and the sets won beside it), and a long middle line such
as MATCH POINT takes two rows when it has to, so the names always show whole. Sideways, the results keep Rematch,
Change players and Menu pinned to the bottom of the panel. The painted beach is 26 m wide, or as wide as the screen
sees on a short, wide phone (`BG.wx0`, `BG.wx1`).

**Online 1v1** (added December 2026; the gameplay and tuning are untouched; doubles and Full matches are not
online): the menu's third card has a name box (`#name`, saved as `sandspike:name`, falling back to `ol:name`), a
room code (`#room`, after a fixed `vb-`), Join (`#joinRoom`) and New room (a random 4-digit code); those ids are the
ones party.js fills in. Rooms are `rooms/vb-<code>` in the shared Firebase Realtime Database (Smash Dudes' config
and SDK loading, the same rules): each browser writes only its own node `players/<uid>`, which must carry `n`, `c`
(a colour string), `x`, `z`, `h` and `ts` for the shared rules (`c`, `x`, `z` and `h` mean nothing here; the game's
own fields are `ch`, the player picked, `j`, the join time, and `hs`, `s` or `g` below), and one-off messages go in
`events/<push>`, which must carry a `type` string (removed after 5 s, or by the server if the page goes first, `NetKeep.brief`): `'h'` a touch and `'s'` a serve from the
guest, `'rm'` a rematch request. Two players at most. Invites are `#vb-<code>` (the root `index.html` invite chain,
`data-invite="vb"` on the Back Room card, `PREFIX` on the phone page; party.js, social.js, hot.js and playingnow.js
list it too); opened with one, the page fills in the code and points at Join, and while in a room the address shows
`#vb-<code>`. The player who has been in the room longest is the **host**: P1, on the left. Their node carries `hs`
(`{ ph: 'lobby' | 'play', mid, c: [p1, p2], to, bch, seed }`); they pick the match length and beach in the room
screen (`#lobby`), and Start (or Enter) begins a match with a fresh seed, which both browsers build with
`newMatch()`.

**Who decides what:** the host runs the real match (`S.remote = 1`): ball, touches and points. It writes a snapshot
`s` (the match's numbers, the ball, both players as short lists from `pk()`, and the last 12 events to show) about
20 times a second. The guest (seat 1, `S.remote = 0`, `S.mirror = true`) runs its own player at once and a copy of
the match: the ball only changes course at a touch, so it moves the host's ball on by the time the update took
(server-clock stamps) and plays it where it really is. Its own touches are worked out by the core and sent to the
host with the ball, its player and the keys held. The host keeps the last 1.25 s of states (`N.hist`), finds the
step whose ball matches, goes back, applies the touch with the core's own `hit()` or `serve()` and runs the steps
since again (`rollback()`); a touch is dropped if anyone touched the ball since, or the point was already given. A
ball landing on the guest's side shows on the host's screen half a second late (`GRACE`, `N.pend`) in case a dig is
on its way. The guest's player record (`g`) is stamped with `ts` and drawn on the host with `../netsmooth.js`; the
host's player is drawn on the guest the same way. Corrections to the ball ease out over about a tenth of a second
(`N.vis`). The core's only changes are behind those online flags: `S.remote` (that seat isn't moved, touched or
served by `step()`), `S.mirror` (`point()` only sets phase `'wait'`), and `hit`, `serve` and `ballStep` are
exported; offline, 200 bot matches run headless give identical results before and after. Online there's no
slow-motion beat (the host's clock has to keep pace), the pause screen doesn't stop the match (Menu there leaves the
room), a hidden host tab keeps running on a timer. Online
matches don't count for the Leaderboards or the record against the bot. Touch controls and both players' keys work
online as they do against the bot. gamechat.js is loaded for party chat. `hs.g` names the match's guest; the host takes
touches only from them, and only ones their player could make (`fairTouch()`: on their side, the ball where it was, within reach).

**A lost connection doesn't end a match** (`matchTick()`, December 2026). The two seats are fixed until it is over
(`N.mate`, `N.seat`). When the other page hasn't been heard for 3 s (`AWAY_MS`), the match stands still on both
screens with a countdown, and goes on with the same score once they are back. A guest who reloads and presses Play
again gets the same match back too. So does the host, whose page holds the match: it takes the match along over the
reload (`carryMatch()`, `carried()`, `backToMatch()`, see `NetKeep.carry` in `_docs/site/netkeep.md`) and has it in the
very first thing it writes, because a guest who sees the host without a match goes to the lobby. The rally that was on
starts again. The match stands still until the room has the host again and the guest is there too, so it also outlasts a guest whose connection drops during that reload. A guest who gave the match up (`toLobby()`) never goes back into it, so a host who sees them in the room without it for 5 s (`OUT_MS`) goes to the lobby too. A guest whose tab was in the background when the match started has no picture of it yet: their record says `g: {w: mid}` until they do, and the host keeps waiting for them. A point the page was still holding back (`N.pend`) counts after the reload, in the score and in the statistics. A guest on a page from before December 2026 may be in the lobby by then; a new match can start there. After
45 s (`WAIT_MS`), or at once when the other player leaves on purpose (`bye: 1` in their node just before it goes; a closed tab can't
be told from a reload, so that one is waited for), you are back in the lobby. Somebody else who comes into the room
meanwhile can't take a seat or touch the match, and is told the room is full. A page from before December 2026 still
ends the match by itself after a few seconds, and sends no `bye`. The page leaves its room when it is put away
(`pagehide`) but keeps the room in the address; if the browser shows that same page again (Back, Forward), it loads
itself afresh (`pageshow`), so the player can go back in.

**Looks** (`sandspike/locker.js`, the shared Locker, fetched only for someone who may see it): 60 outfits, balls,
beaches, spike effects and celebrations, drawn with `look2d.js` through the `LKS` hooks in `index.html` (all null
for everyone else). Looks only: `LKS.dress()` hands `drawPlayer` a copy of the player in other clothes, so height,
speed and reach are their own; a shop beach (`BEACH`, an entry like one in `BEACHES` with `back()`, `water()`,
`world()` and `live()`) has the same lines, net, posts and crowd in the same places; where a beach's moving things
go is worked out as it is painted and kept on the entry, so the Locker's preview saves and puts back those fields
for each size it draws. A spike effect (`SPIKE`: `hit`, `go`, `trail`, `land`) follows only the wearer's own spikes,
drives and cuts, from the hand to the next touch, in place of the white streak; a celebration (`CEL`, a pose, and
`OVER`, what flies about) moves only the drawing, for about a second after a point you win and over and over once
you have won the match, and on an upright phone the picture comes back from the ball to show it. The first player
wears yours (never Player 2, your partner, the bots or the match behind the menu); online each player's node carries
`lk` (the short code `kit.wire()` makes, 24 characters at most, left out when nothing is worn), so everyone who has
the Locker's file sees both players', and the ball and the beach are yours on your own screen, or the other player's
if you wear none. `window.SandLooks` lends the game's drawing to the Locker; call `SandLooks.redo()` when a look
that is baked into the backdrop changes. A test hook (`window.__ss`: `start(cfg)`, `G`, `V`, `layout()` and more)
exists only when `navigator.webdriver` is set. It has Spanish: its words are in `sandspike/es.js` (lang.js); the
players' names stay as they are.

**Reduced motion (December 2026):** when the device asks for less movement (`prefers-reduced-motion`), the court doesn't shake and the full-screen white flash is off (`CALM` in `index.html`; drawing only, read once when the page opens). Everyone else sees the game exactly as before.
