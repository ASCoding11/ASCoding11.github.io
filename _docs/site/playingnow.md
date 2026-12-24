# playingnow.js

`e63334287a3deaa3/playingnow.js` · [All notes](../../README.md)

Playing now (Back Room). A panel right above the Party panel (`#playingnow`) that lists the online games anyone can
join right now: every **public** party's game, and the game of every player who lets people join their games (on by
default, see social.js), **grouped by game and room**, one row each: the game's thumbnail (`m/thumbs/<folder>.jpg`)
and name ("Shell Crackers", or "Shell Crackers · party of 6" when a public party is there), up to three avatars,
who's there ("Room with Ava, Ben and 3 others", or "Led by Ava · with Ben and 2 others" for a party; only people who
advertise the room are named, everyone else in it is a number), how long since the first of them got there, how many
are in the room out of its limit, and a button.

**Join** opens the same game in the same room through party.js's own launch (`Party.launch`: the name and room are
filled in and the game's Play in room button is pressed), without making you a party member. When the room is full,
games played in rounds (Shell Crackers, Rumble Karts, Slipstream, Boostball, Slither Snake, Showdown, Backrooms,
Chromaflage, Spire, Turbo Trail, Escapade, Updraft, Props vs Hunters, Tumble Trials) offer **Queue for next game**:
the tab checks the room every 3 s and launches you as soon as there's a spot (after a short random wait and a second
look, so two people queued for one spot don't both rush in; one queue at a time, stops after 30 minutes or when that
game ends or nobody there lets people join any more, or you open a game).

**The room is told:** while you're queued your Online node carries `qg`, `qr`, `qt` (written by social.js; see
there), so the people in that room get a toast "Ben is queued for your game"; your message says "…and the people in
that room have been told you're waiting", or, with Hide me on, that they can't see you're waiting. The room's row
adds "· 2 queued" after the count (you included while you're queued), with the other queuers' names and seats in its
tooltip (`BackRoomOnline.queued`, which leaves out people you blocked). Deepword and Puffer Party show **Full**
instead. Room limits are each game's own (its join check), in `CAP` at the top of the file: Shell Crackers 8, Rumble
Karts 12, Slipstream 22, Boostball 2 × the room's team size (read from its `round.sz`, else 6), Slither Snake and
Showdown 10, Backrooms, Chromaflage and Putt Putt 8, Spire, Turbo Trail, Escapade, Updraft, Deepword and Puffer
Party 12, Props vs Hunters and Tumble Trials 16; a player counts if their node in `rooms/<prefix>-<room>/players`
was heard from within the game's own live window (8–12 s). A game added to party.js's `GAMES` later without a `CAP`
row uses party.js's `max`, a 10 s window and no queue.

**Public parties:** the Party panel's leader view has a Public / Private control ("Who can join", see party.js;
Public also lets anyone join the party itself from the Online panel). Parties are **Public by default**; the
leader's choice is remembered in the browser (localStorage `party:pub`, `'1'` or `'0'`, saved with the account by
account-nudge.js), so a leader who switched to Private keeps getting Private parties. While the leader's party is
Public it writes `pub: 1` and `pn` (party size) to the leader's own party node, and members see "This party is
public". Only the leader's setting counts: a new leader's own choice takes over. Private (invite only) also stops
every member's own game from being advertised (`Party.priv`).

**How the list is built (no rules change):** the rules don't let a browser list `rooms/`, so it can't look through
every `rooms/pt-<code>` or game room. Instead everything is advertised on each player's own Online node
`rooms/ol-lobby/players/<uid>` (social.js; the same listener data the Online panel already downloads), and checked
before it's shown. A public party: while the leader's party is public and the game it launched the party into is
open (`Party.pub` in party.js), the leader's node has `pp` (party code), `pg` (game key), `pr` (room), `pn` (size)
and `pt` (launch time), and outside that game only `pp` and `pn`, which this panel ignores; playingnow.js checks it
against the party's own nodes (`rooms/pt-<pp>/players`, read at most every 15 s): the advertising node must be the
party's leader (earliest `j` among nodes with a heartbeat in the last 2 minutes, party.js's rule) with `pub: 1` and
`go` naming that game and room. A player's own game: `jg` (game key), `jr` (room code after the game's prefix, e.g.
`ab12` or `pub-3`) and `jt` (when they got there); playingnow.js checks it against the game's own room
(`rooms/<prefix><jr>/players`, the same read as the player count): that player's uid must be there, heard from
within the game's live window. Private parties, games not in party.js's `GAMES`, your own party, Online nodes over
75 s (players) or 2 minutes (parties) without a heartbeat, and anyone with Hide me on (no Online node) or "Let
people join my games" off (no `jg`/`jr`) are never listed. The room counts and checks are read every 5 s, only while
the page is visible and no game is open (or while the Online list is open over a game, for its Join buttons).

**For the Online panel:** `window.BackRoomPlaying` gives social.js a Join button for each person's row: `state(uid)`
(`{ label, game, pri, off }`, or null when they aren't in a listed room) and `act(uid)` (join, or start or leave the
queue); the file fires `backroom:playing` on `document` whenever the list or a button changes; `canQueue(k)` says
whether a game offers the queue. This file writes nothing itself: the queue fields are written by social.js, asked
through `window.BackRoomOnline.queue({ g, r })` when a queue starts and `queue(null)` when it ends.
