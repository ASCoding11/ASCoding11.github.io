# netrelay.js

`e63334287a3deaa3/netrelay.js` · [All notes](../../README.md)

`e63334287a3deaa3/netrelay.js`, `colyseus.js` and `netrelay-config.js`: the game relay. Online rooms of the games
listed in `netrelay-config.js` (`RELAY_PREFIXES`, and Rumble Karts, whose rooms have no prefix) go through our own
Colyseus server instead of the Firebase Realtime Database: the code is in the separate `ASCoding11/game-server`
repo, hosted on Colyseus Cloud (US East, Newark) at the address in `netrelay-config.js`, and redeployed by every
push to that repo's `main`. `netrelay.js` (copied from that repo's `client/`) wraps `firebase.database()` and looks
like it, so a game only changes the line that makes its database:
`NetRelay.database(firebase.database(), window.RELAY_ROOMS)`.

**On the relay (20 Nov 2026):** the real-time games: Slither Snake, Slipstream, Boostball, Kartwheel, Rumble Karts,
Shell Crackers, Backrooms 1v1, Battle Royale, Blockstorm, Sky Duel, Hail Mary, Updraft, Spire, Tumble Trials, Turbo
Trail, Escapade, Chromaflage, Hush Pools, Putt Putt, Lokop and Tower Defense (Slither Snake first, the rest the same
evening); Rimshot and Keyed Up joined in December 2026.

**Still on Firebase:** the turn-based and word games (Showdown, Deepword, Props vs Hunters, Puffer Party), Quarry
(its worlds stay in the room for days), Rampline (boards and community tracks), and the shared nodes `sc-ratings`,
`br-queue` and `hm-queue` (`KEEP_ON_FIREBASE`), which hold ratings and matchmaking across rooms. Only that game's
`rooms/<prefix>-<code>` go to the relay; leaderboards, ratings, parties and the lobby stay on Firebase. Players
still sign in with Firebase, and the relay checks their sign-in token. Relay rooms live in the server's memory, so
they last while someone is in them and 2 minutes after; games that keep data in their room for days (Quarry's
worlds) must stay on Firebase. `colyseus.js` is the Colyseus browser library (MIT).

**Off switch:** blank the `url` in `netrelay-config.js` and every game but Bed Battles goes back to Firebase at once (Bed Battles keeps its blocks and beds
where the database's rules let nobody write, so it says the room was refused until the relay is back). **One game
back to Firebase:** take its prefix out of `RELAY_PREFIXES` (for Rumble Karts, set `RELAY_RUMBLE_KARTS` to false). Either way `netkeep.js`
then looks after those games as it does the ones that were always on Firebase (`standIn` there): their `me.onDisconnect().remove()` starts `NetKeep.hold(me)`, so a
player who drops is put back whole and is gone after closing the page. That needs the game to get its database from `NetRelay.database(...)` even when the relay is
off, as they all do. `RELAY=off` in front of the online tests (`online-tests.md`) runs all of them that way; Bed Battles' tests fail then, as said above. The host's own check of who is really gone (`keepUp`) is still only as good as what each game has.

**Ping:** `netrelay-config.js` also loads `ping.js` on a game's page for players who switched on Show ping in games ([ping.md](ping.md)).

**Moving another game over:** load the three files before its script, change its database line, add its prefix to
`RELAY_PREFIXES` (`playingnow.js` reads `RELAY_ROOMS` too, so it counts players in relay rooms), and test with two
browser windows in the same room. Games on the relay can send positions more often than on Firebase, since relay
traffic has no per-gigabyte cost: Spire, Turbo Trail, Escapade, Chromaflage, Updraft, Tumble Trials, Sky Duel and
Kartwheel send 20 a second when `NetRelay.enabled` and 10 on Firebase (`NET_DT`, `SEND_MS` or `PUB_MS` in each),
which cuts how far in the past `netsmooth.js` shows other players by about 50 ms. `netrelay.js` is a copy of
`client/netrelay.js` in the game-server repo: change it there (its tests run against it) and copy it here.

**When a connection drops (December 2026).** The server notices after about 15 seconds of silence, holds the seat for 15 more, then runs the
on-disconnect writes: the player's entry is gone. `netrelay.js` then does this by itself, so games need nothing for it:

- It keeps trying to get back in, about every 5 seconds at most, and starts a new connection when a write has waited 7 seconds with nothing heard
  (3.5 just after the phone was unlocked): a dead connection can look open to the browser for a minute.
- Back in as a new session, it puts the page's own entry back **whole** (the paths it had an on-disconnect removal for) before anything else and asks for the
  removal again. Without this a game that only sends what changed came back with no name, colour or join time, and hosts were
  chosen differently on every screen. It does the same when the entry goes while the player is there: their old session, which the server gave up on late.
- Writes that waited go out in the order they were made, without the parts a later write has replaced (`mark`, `current`), so nobody replays a minute of old
  positions and an old round never lands on top of the new one. A whole entry that goes out a second time takes along what was written inside it since.
- While there is no way in, writes wait in one line and go out in order (`wait`): 20 seconds for the page's own entry and for a remove, 17 for anything else
  (longer than the server keeps a seat, but an old hit or round should not land on what the others did since). One that a later write has replaced is left out
  and answered with the rest; not one before a remove of the page's own entry that is still to go out ("I quit", then gone). On a good line nothing is left out.
- What of the own entry never got out (a finish line) is kept field by field (`keep`, `unsent`) and goes out once the page is back.
- A page that is back puts its own entry back whole only if it was taken out (`gone`, or its name is missing). Otherwise it sends just what never got out:
  what others did to the entry meanwhile (a hit, a power-up taken, a new round) stays done.
- When a connection is given up, the requests still out on it end at once and go out on the next one (`flying`).
- A join can hang on a dead line, so every 5 seconds another one goes out beside it and the first that gets in counts; after 20 seconds it all starts again.
  In, but no hello within 10 seconds: given up and tried again.
- `.info/connected` is false while any room the page still uses is lost (`wire`). A page that is signed out is told so; anything else is tried again.
- A write that isn't confirmed yet is shown on top of what the server has, without the parts a later one has replaced (`lay`).
- `netkeep.js` ([notes](netkeep.md)) shows "Connection lost. Reconnecting…"; `netrelay-config.js` loads it.
- Closing the tab leaves the room at once (`pagehide`), not after 15 seconds, and a page the browser brings back (Back, or a restored tab) joins again by
  itself (`pageshow`). So a game on the relay must not leave the room itself on `pagehide`: it would come back to a dead room.
- A game that removes something it wrote a moment ago should wait for the write: a write still waiting to go out is dropped when a remove of the same path follows.

**Who went quiet, them or me?** A page without a signal hears nobody, so everybody looks gone to it, and it would take the round over by itself. Games that
pick a host in the browser call `NetRelay.keepUp(Net)` on every join and judge the others by `Net.asOf()` instead of the clock (`Net.ok`, `Net.heard(t)`; the
comment above `keepUp` says how). Spire, Turbo Trail, Tumble Trials, Tower Defense, Escapade, Slipstream and Slither Snake use it. They also work
without it, with an older copy of `netrelay.js`.

**The spare Firebase connection (December 2026).** A game on the relay still has Firebase's own database object, and `stats.js` and
`elo.js` save and read through it. Firebase allows a limited number of connections at once for the whole site, so `restful()` closes
that one when nobody has called `ref()` on it for 20 seconds, after a last question to the server that shows every earlier save has
been answered, and opens it again on the next `ref()`. So get a new `ref()` for each use, and never leave an `on()` listener on
`firebase.database()` in a relay game: use the object `NetRelay.database()` returned. Once a game asks that object for a path that
isn't a relay room (a queue, ratings), the connection stays open for as long as the page does. It is never closed on a page with the
party on it (`window.Party`: the home page, the Back Room, the phone page): the party, chat and the Online list listen on that same one. The last
question goes to `rooms/none/players/none`, because it is a cancelled `onDisconnect`, and that also cancels the ones waiting below its path.

**Match results (January 2027).** `NetRelay.result(game, { id, won, o, sg, newer }, cb)` sends how a match ended to the
server the page's room is on, which answers once the other players' pages have said the same, or `cb(null)` when it
can't (no room, an older server, or one without a signing key; the server says which in its `hello`). `elo.js` is the
only one that calls it. With more than one room open, it goes to the one whose code is in the match's `id`. If the line
drops before the answer is in, the page asks again once it is back, and a page that leaves the room keeps its connection up
to 90 seconds for the answer (`asks`). `NetRelay.key()` gives the server's public key. Both need the game server's own update first.

**4 KB.** The relay closes the connection on a message of more than 4096 bytes. `netrelay.js` cuts a bigger write into pieces, small fields first, and refuses
a single field that is too big (`maxMessage`; before December 2026 it was sent again for ever, and that player was cut off several times a second). Keep any
one field under about 3.5 KB. Tests: `.claude/scripts/online/tests/shared.mjs` (real browsers) and
`_tests/netrelay.test.js` (quick, with a made-up server; its last test does random writes on a line that keeps breaking. After a change here, run it
with `SEEDS=5000`; `SEED=<n> SEEDS=1` repeats one that failed and lists its steps).
