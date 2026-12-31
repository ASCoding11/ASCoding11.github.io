# Online tests

`.claude/scripts/online/` · [All notes](../../README.md) · [The other tests](tests.md)

Several real players, each in a separate browser with a separate network, in one room of a game. [`_tests/`](tests.md) checks quickly that a game
plays and that two windows meet; this is slower and is about what goes wrong between phones: bad signal, dropped connections, locked
phones, hosts who leave, full rooms, players who cheat.

**Nothing live is ever touched.** Each browser's only way out is a proxy in `lab.mjs`, and it only knows stand-ins on this machine: the site from
a folder, Google's own emulators for the Realtime Database and Firestore, the real game relay code from the `game-server` repo, and a fake
sign-in. Anything else gets a 404, and the run lists it as blocked. The kept copy of the relay (`~/.cache/ascoding-online/game-server`) is brought
up to that repo's main branch at the start of each run; `GAME_SERVER=<folder>` tests with another copy, which is left as it is.

```
node .claude/scripts/online/run.mjs                    every online game through the same bad days (45 minutes with SLOTS=3)
node .claude/scripts/online/run.mjs spire coil         only these; STEPS=drop30,host picks the steps, OUT=file.json saves it all
node .claude/scripts/online/test.mjs                   the tests in tests/: one for each fault that was fixed
node .claude/scripts/online/test.mjs shared "tab"      only the file "shared", and in it the tests with "tab" in the title (big or small letters)
OLD=<folder> node .claude/scripts/online/test.mjs ...  also the tests of an old open page with a new one (a git worktree of the version before)
RELAY=off node ...                                     the site with the game relay switched off (netrelay.md), so every room is on Firebase
SITE_ROOT=<folder> node ...                            tests another copy of the site: a new test should fail on the copy from before its fix
```

Needs Java 21, git and npm. The first run downloads the emulators, the Firebase library and the relay into `~/.cache/ascoding-online`. One game
at a time runs on a machine, whoever starts it; `SLOTS=3` allows three (about what 4 cores can take).

## The files

- `lab.mjs`: the stand-ins and the players. `lab.player()` gives a browser with `line` (`libs = ms` makes every Firebase or library file take that long to arrive, for faults that need a slow first load, `slow(ms, jitter)`, `stall()` a dead spot where nothing arrives and
  nothing says so, `cut()` Wi-Fi off, `restore()`), `lock(ms)` (a locked phone: hidden, then frozen, then its connections gone), `reload()`, `leave()`
  (closes the tab), `errors`. `lab.stranger('relay' | 'fb', room)` is somebody who isn't a browser and writes what it likes: for full rooms and cheats.
  `lab.db(method, path, value, uid)` and `lab.peek(room, path)` read the rooms themselves.
- `games.mjs`: every game with rooms: prefix, most players, relay or Firebase, its test hook, its join boxes, and where its page keeps the other players.
  **A new online game adds its line here**, and nothing else, to get all the steps of `run.mjs`.
- `play.mjs`: open, join, `view(p)` (who this page thinks is there and who runs the round), `says(p)` (messages on the screen), `nodes()` (the room's players).
  `p.line.docs` counts the Firestore documents a player has read; `tests/other.mjs` covers the games without rooms (Hype Cycle Exchange, Boxed, Trivium).
- `run.mjs`: the steps. It says FAULTS and what they were, or FINE, and notes how long things took and how much was sent.
- `test.mjs` and `tests/`: the tests. Test through the page and the room, never through a function on its own: these faults live in between.
  `tests/seat.mjs` fills a room up to one seat and has two players press Join at once, in every game with more than two seats.
  It also has a player reload in a full room (they get their seat back) and does the last seat beside a page from before (`OLD=`).
- `rules.json` and `firestore.rules`: **our own guess at the security rules**, written from the notes and the games. The live rules are only in the Firebase
  console, so a test here can't prove what the live database allows.

**Computers only:** `COMPUTER=1` in front of `run.mjs` or `test.mjs` gives every player a computer's screen and leaves out the locked phone. Such a test
prints `later` and isn't counted as passed, so run without it before saying that phones work.

**Relay switched off:** with `RELAY=off`, a test marked `relay: true` prints `relay` and isn't counted: it tests the relay itself, or a room the database
rules refuse (Bed Battles).

## What it can't see

Safari (it is Chromium at an iPhone's size), real phones going to sleep, real distances, and drawing: 3D is switched off, and frames come 30 a second. Try
anything about feel on two real phones.
