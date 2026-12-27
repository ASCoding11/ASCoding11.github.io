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

**Off switch:** blank the `url` in `netrelay-config.js` and every game goes back to Firebase at once. **One game
back to Firebase:** take its prefix out of `RELAY_PREFIXES` (for Rumble Karts, set `RELAY_RUMBLE_KARTS` to false).

**Ping:** `netrelay-config.js` also loads `ping.js` on a game's page for players who switched on Show ping in games ([ping.md](ping.md)).

**Moving another game over:** load the three files before its script, change its database line, add its prefix to
`RELAY_PREFIXES` (`playingnow.js` reads `RELAY_ROOMS` too, so it counts players in relay rooms), and test with two
browser windows in the same room. Games on the relay can send positions more often than on Firebase, since relay
traffic has no per-gigabyte cost: Spire, Turbo Trail, Escapade, Chromaflage, Updraft, Tumble Trials, Sky Duel and
Kartwheel send 20 a second when `NetRelay.enabled` and 10 on Firebase (`NET_DT`, `SEND_MS` or `PUB_MS` in each),
which cuts how far in the past `netsmooth.js` shows other players by about 50 ms. `netrelay.js` is a copy of
`client/netrelay.js` in the game-server repo: change it there (its tests run against it) and copy it here.
