# netkeep.js

`e63334287a3deaa3/netkeep.js` · [All notes](../../README.md)

Keeps a player in their online room through a bad connection, and tells them when it is gone. December 2026.

- **The notice**, `NetKeep.line(up)`: "Connection lost. Reconnecting…" at the top of the screen after 2.5 seconds without a connection, "Back online" for a moment
  after. It takes no taps, sits inside whatever is full screen, and speaks Spanish through `lang.js`. Games on the relay get it from `netrelay.js`
  ([notes](netrelay.md)); nothing to do in the game.
- **`NetKeep.hold(me)`**, for the games whose rooms are straight on Firebase: Showdown, Props vs Hunters, Deepword, Puffer Party, Scribble Live, Smash Dudes, Glidepuck,
  Tank Duel, Sumo Duel, Sandspike and Golf Tour. Called right after joining instead of `me.onDisconnect().remove()`; it returns a function that the
  game calls first thing when it leaves (`refs.keep`). It asks for the on-disconnect removal again on every reconnect (Firebase forgets it after one use, which left
  ghosts), puts the entry back whole when it was removed or only bits of it are there, keeps one newest state while there is no connection instead
  of a queue of old positions, and opens a new connection when Firebase has answered nothing for 12 seconds. While there is no connection it starts
  Firebase's tries afresh every 8 seconds at first (they get up to half a minute apart by themselves), so players are back within seconds of the signal.

What it writes is the entry the game writes itself, so a page still open from before plays on with a new one. A page without this file (it failed to load)
falls back to the old line. A new game on Firebase rooms should use it the same way; `tests/shared.mjs` in the [online tests](online-tests.md) covers it.
