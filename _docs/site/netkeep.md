# netkeep.js

`e63334287a3deaa3/netkeep.js` · [All notes](../../README.md)

Keeps a player in their online room through a bad connection, and tells them when it is gone. December 2026.

- **The notice**, `NetKeep.line(up)`: "Connection lost. Reconnecting…" at the top of the screen after 2.5 seconds without a connection, "Back online" for a moment
  after. It takes no taps, sits inside whatever is full screen, and speaks Spanish through `lang.js`. Games on the relay get it from `netrelay.js`
  ([notes](netrelay.md)); nothing to do in the game.
- **Nobody else here**, `NetKeep.alone(typed, n)`: a wrong code opens an empty room, and the player used to stand there alone without a word. Now the same
  notice says "Nobody else is here yet. Check the room code with your friends, or wait for them here.", after 3 seconds alone, for 12 seconds or until
  somebody comes in. `typed` is the room's code; `n()` is how many others are in the room, or -1 once this page has left. It only speaks up for a code
  typed by hand on this visit, which it sees for itself: many games fill the box in (made up, or the last one used) or have a Create button, and there
  the player has nothing to check. So a game can pass whatever code it joined. Nothing is said in public rooms (`pub-…`) or for a party's code, and "Connection lost" goes first. Called right after joining a
  typed code by Slipstream, Slither Snake, Spire, Turbo Trail, Tumble Trials, Escapade, Updraft, Putt Putt, Shell Crackers, Backrooms 1v1–4v4, Battle Royale,
  Blockstorm, Sky Duel, Bed Battles, Dark Splash, Patch Attack and Curb Club. The other online games already say it in their own lobby or waiting screen.
- **`NetKeep.hold(me)`**, for the games whose rooms are straight on Firebase: Showdown, Props vs Hunters, Deepword, Puffer Party, Scribble Live, Smash Dudes, Glidepuck,
  Tank Duel, Sumo Duel, Sandspike, Golf Tour and Road Rascals. Called right after joining instead of `me.onDisconnect().remove()`; it returns a function that the
  game calls first thing when it leaves (`refs.keep`). It asks for the on-disconnect removal again on every reconnect (Firebase forgets it after one use, which left
  ghosts), puts the entry back whole when it was removed or only bits of it are there, keeps one newest state while there is no connection instead
  of a queue of old positions (a part the game names by its path, `'ev/e5'`, goes to its place in it: Firebase takes a path in an update, never in a set), and opens a new connection when Firebase has answered nothing for 12 seconds. While there is no connection it starts
  Firebase's tries afresh every 8 seconds at first (they get up to half a minute apart by themselves), so players are back within seconds of the signal.
  The games on the game relay don't call it: their entry isn't on Firebase. If their room ever is (the relay's off switch, see `netrelay.md`), `standIn` calls it for them.
- **`NetKeep.leave(me, stop, bye)`**, for the same games, when a player leaves the room: it stops `hold()` (`stop` is what that returned) and takes
  the entry away. With `bye` the entry first says `bye: 1`, so the others know the player left on purpose and don't wait to see whether they come
  back. The goodbye and the removal must not be sent straight after each other: Firebase may hand both to the other pages as one change, and then they only see
  somebody gone, as with a lost connection. So `leave()` waits for the goodbye to arrive and a quarter of a second more (`BYE_MS`), takes the entry
  away at once if the page closes, and leaves it alone if the player is back in the room by then. `bye` is `true`, or the fields to write (Glidepuck: `{ bye: 1, rd: -1 }`).
- **The connection closes after the last room.** Firebase's free plan allows a hundred connections at once for the whole site, and somebody back in the
  menu needs none. From the first `hold()` or `leave()` on, the page's own connection is closed 20 seconds (`REST_MS`) after the last room was left and the last
  `ref()` was asked for, once the server has answered everything before it. The next `db.ref(…)` opens it again. So in these games ask for a new
  `ref()` each time: one kept from before doesn't wake the connection, and what is written to it waits. Pages with `netrelay.js` do this there instead.
- **`NetKeep.enter(refs, uid, node, max, now, live)`**, for every game with more than two seats, on the game relay too: writes the player's first entry in
  place of `refs.me.set(node)`. Counting the room before joining isn't enough: two people who press Join for the last seat at the same moment each count
  the room without the other. So the entry gets the server's own time (`sa`), the page then reads the room once more, and only the one who came last steps
  out. Two entries can have the very same millisecond, and then the lower uid was first. The page that wrote its entry first may not have the other one
  yet, so whoever takes the last seat looks again after 250 ms (`AGAIN_MS`). It fails with an error that has `full: true`, which the game turns into its own "That room is full" text. `sa` is gone after the game's next whole
  write; an entry without it was there before (or is from an older page). What the game writes in the meantime waits. No answer in 4 seconds counts as in,
  so a slow line keeps nobody out. `live` is how old (in ms) an entry may be in the game's own count before it joins, 10 s when left out: both
  counts have to see the same players, or somebody is refused a free seat. **A new game calls it as `window.NetKeep && NetKeep.enter ? NetKeep.enter(...) : refs.me.set(node)`** and sets its
  `refs` to `null` when it fails, or it would go on writing to a room it isn't in.
- **`NetKeep.brief(ref, data)`**: writes an event the others act on once (a hit in Smash Dudes, a serve in Sandspike) and takes it away
  after 5 seconds (`BRIEF_MS`). The server is asked first to take it away when the connection ends: a page that closes gets only some of
  its last messages out, and an event whose removal was lost stayed in the room for good. For the same reason leaving removes the player's
  entry first and only then calls off the server's own clean-up. A new game on Firebase that pushes events should use this too.
- **`NetKeep.carry(room, uid, match)`** and **`NetKeep.carried(room, uid, found, now)`**: a match that only the host's page knows,
  taken along over a reload. The five duels (Tank Duel, Glidepuck, Sumo Duel, Sandspike, Rimshot) call `carry()` on `pagehide`
  in the middle of a match and `carried()` when they join. It is kept in `sessionStorage`, so only the same tab gets it
  back, only in the same room as the same player, and only for a minute (`CARRY_MS`). `carry()` with nothing takes it
  away: the games do that once they are in a room. `found` is what the room held on joining: with the other player gone for
  the moment (their connection dropped too) the match still comes back and waits for them, with `match.them`, the entry last
  known of them; with somebody else there instead it doesn't. The game itself checks that the other player is still in that match.
- **`hold()` also sends less.** The duels write their whole entry 20 times a second, and most of it is the same as the last time. Of a `me.set()` or
  `me.update()` only what differs from the entry in Firebase goes out, as one update by path (`{ ts, 's/ball/x': … }`), a part whole where that is shorter.
  A list item by item too: Firebase hands a list in an update to the others with a number in front of every item, twice as long as it was sent. The entry
  everybody reads is the same as before. It goes whole after joining, after a lost connection, when it was removed, and when the rules refuse the short form
  (three times refused short and taken as the game gave it, and that page stops trying). A refused write never sends its own old values again: if the entry went out
  whole since, that has it or something newer; if not, the newest goes. Before this was so, a hit from before a lost connection could undo a later one. A match in KB a minute, up from the host and down to the guest, before and after:
  Glidepuck 725/730 and 227/226, Tank Duel 874/1243 and 219/422, Sumo Duel 1130/1137 and 248/246, Sandspike 1065/1543 and 237/461 (a page also
  gets its own writes back, which is the rest of what the guest gets). `_tests/netkeep.test.js` writes ten thousand random entries and compares;
  `tests/duels.mjs` measures a real match and fails above 400 up or 600 down. So a game can go on writing its whole entry; leave out what nobody reads.

What it writes comes to the entry the game writes itself, so a page still open from before plays on with a new one. A page without this file (it failed to load)
falls back to the old line. A new game on Firebase rooms should use it the same way; `tests/shared.mjs` in the [online tests](online-tests.md) covers it.
