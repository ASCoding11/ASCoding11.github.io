# Tests

`_tests/` · [All notes](../../README.md)

Two kinds, and neither ever touches the live database:

- **The games, played** (`run.mjs`, `games/`, `lib/`): opens a game in a browser and plays it, so a change can't quietly break an old one. Needs
  Node and Playwright. The rest of this page is about these.
- **Small checks of one function** (`*.test.js`, `lib.js`): plain Node, nothing to install. See [the end of this page](#small-checks-of-one-function).

Some games also keep their own tests in a `tests/` folder next to the game. No page loads anything from `_tests/`; ascoding11.com does serve its
files as plain text, like `_docs/`, so nothing private goes in it.

## The games, played

```
node _tests/run.mjs                 every game that has a test
node _tests/run.mjs spire coil      only these
node _tests/run.mjs --changed       only the games this branch touches; all of them if it changes a script games share
node _tests/run.mjs spire --times=10    each test ten times: they must all end the same way
node _tests/run.mjs spire --seeds=5     each test five times, each time with other random numbers (--seed=3: only the third)
node _tests/run.mjs spire --prove       breaks the game on purpose (in memory, nothing on disk): its tests have to notice (--prove="part of a name": one)
node _tests/run.mjs --list          every game and what tests it has
```

**Only the computer size runs for now** (owner decision, December 2026: phones get tested later, all together). The phone tests stay in the
files and are kept in step; `--size=phone` or `--size=all` runs them, and a run says how many it left out.

More options are at the top of `run.mjs` (`--only=shared`, `--rule="…"`, `--size=phone`, `--workers`, `--part`, `SHOTS=folder`).

**What every game is tested for** (`lib/shared.mjs`), on a computer screen (1366 × 768) and an iPhone 13: it opens, starts, is played
for a few seconds with simple input, pauses, stands still while paused, comes back, survives the player leaving the app three times
(without one more game loop each time), starts over, and still has its saves after the page is opened again. It fails on an error in the script or the console, a missing file, a
blank or frozen screen, a button or box off the screen, a page or panel that scrolls sideways, and a save that is gone or lower than it was.

**What a game's own tests check** (`rules` in `games/<folder>.mjs`): winning, losing, scoring and saving by its own rules. `online`: two
windows join one room, see each other, and notice when one leaves.

**Why they can't pass or fail by luck.** `lib/clock.js` runs in the page before the game does. The game's clock only moves when the test moves
it, exactly a 60th of a second at a time, however fast or busy the computer is; random numbers come from a fixed seed; the date is always 20
December 2026, 3 pm in New York (a fixed seed also hides a rule that only holds with those numbers, and any change to the game shifts them: so try a new rule with `--seeds=5` too); the clock waits for files and pictures that are on their way, and for a game's background threads. 3D drawing is skipped except when a
picture is looked at, which is why half a minute of play takes a second or two without a graphics card.

**Nothing real is ever touched.** The browser can't even look up an address outside this machine. Firebase is a stand-in (`lib/fakefire.js` in the
page, `lib/db.mjs` in the test) that keeps the data in memory for one test, and the game relay is switched off by its own off switch
(a blank address in `netrelay-config.js`, only in what the tests are served), so relay games use the stand-in too. Only the code
libraries (three.js and so on) are fetched, once, and kept in `~/.cache/ascoding-tests`.

What this can't see: Safari itself (it is Chromium at an iPhone's size), real frame rates, sound, the real database's security rules and the
real relay. `.claude/scripts/health_check.mjs` stays the quick nightly look, and the games that have their own older checks (`<game>/tests/`,
`test.js`, `check.js`) keep them: those go deeper into one game, and are run by hand as their notes say.

## Adding or changing a game's test

One file, `_tests/games/<folder>.mjs`, whose default export says how to use the game. `coil.mjs` (arcade, online), `hunch.mjs` (puzzle) and
`spire.mjs` (3D, online) are good ones to copy. Functions that take `t` run in the test; the others run in the page and must not use anything from outside
themselves. Test through the game's own test hook (`window.__xx`, there under `navigator.webdriver`), and the buttons a player presses.

- `ready()` the page has loaded. `start(t)` from the menu into play. `playing()` true while in play. `now()` anything that changes as
  you play (position, score, board): it must move while playing and stand still while paused. `play(t)` a few seconds of simple input, touch
  when `t.touch`. `still: true` for a puzzle that only redraws when something happens.
- `pause(t)`, `paused()`, `resume(t)`; `noPause: ['phone']` where there is no pause at that size. `back(t)` after the player left the app, if the pause doesn't cover it.
  `more(t)` a bit more play. `restart(t)`, best by losing or winning and pressing Play again, and `fresh()` it really began again.
- `saves` keys that must have been written, `saved()` what must be the same after the page is opened again, `passing` patterns of keys that may go.
- `flags` saved before the page opens (a tutorial already seen, the preview flag). `parked` selectors kept off the screen on purpose. `plain`
  how much of the screen may be one colour (0.985) for a very dark or empty game. `allow` patterns of harmless console lines: say why.
- `rules: { 'what must be true, in words': async t => {} }`, on a computer screen unless `{ size: 'phone', test }` or `{ sizes: [...], test }`.
- `online: { join(t, room, seat, both), players(), then(a, b, both), stays }`: `stays` is how many ms a player who left may still be shown, or `Infinity`
  where they keep their place on the board.
- `breaks: [{ name, file, find, put, test }]`: proofs. `find` is a piece of the game's own code (`file` is `index.html` unless said), `put` what it is
  replaced with, `test` the test that must fail then (`shared` unless said). Every rule needs at least one.

On `t`: `press(selector)` waits for the button and really clicks or taps it, `key(name, ms)`, `keys([...])`, `tapAt(x, y)`, `drag(x0, y0, x1, y1, ms)`,
`finger(type, points)` for several fingers, `run(ms)` lets the game's time pass, `until(fn, ms, arg)`, `needs(fn, ms, words, arg)` stops the test when it doesn't come true,
`check(value, words)`, `same(got, wanted, words)`, `eval(fn, arg)`, `text(selector)`, `mid(selector)`, `fits(when)`, `load(true)` opens the page again. Time only moves inside `run`, `until`, `needs`,
`key`, `press` and `drag`.

A test that finds a real fault stays as it is and the fault goes on the list, [test-bugs.md](test-bugs.md), with `known: [{ size, test, has, bug }]` in the
game's file, so that one fault doesn't hide the next: the run says "known" for it and fails only on something new. When the fault is
fixed the run says so, and the line comes out.

## Small checks of one function

    node --test "_tests/*.test.js"

- `_tests/lib.js` cuts a function (`fn`) or one line (`line`) out of a page or script and hands back its source, so a test
  runs the site's real code, not a copy. If the code it looks for is renamed, the test says so: point it at the new name.
- `_tests/changed-games.test.js`: `--changed` picks every game a shared script is in, also when only another shared script loads it (stats.js brings
  in keepsave.js).
- `_tests/handwriting-claude.test.js`: "Read with Claude" in the Handwriting Typewriter keeps to its limits and sends nothing it shouldn't.
- `_tests/boards-copy.test.js`: the Leaderboards reuse a download for five minutes on every page, with the player's own scores always fresh.
- `_tests/boards.test.js`: the shared lists (leaderboards, Aisles, schools, Hot right now, Fastest climbing, and the boards in Shell
  Crackers and Rampline) skip a record they can't read and still show everyone else, and the leaderboards
  keep everyone when thousands play.
- `_tests/saved-numbers.test.js`: Putterby, Starhop and the football puzzles show a saved number as a number, or 0 if it isn't one.
- `_tests/online-list.test.js`: the Online list's check-ins stay seldom, and every page that counts who is online waits longer than one takes.
- `_tests/old-scripts.test.js`: every game has `offline.js`, and an old script in the browser's store makes the page open again, once, without disturbing somebody who is playing.
- `_tests/offline-storage.test.js`: offline mode keeps one copy of each file, and drops the longest unopened games when it holds too much.
- `_tests/code-map.test.js`: the admin page's Code map: the script makes it from the repo, the admin page opens what the script seals, and the viewer draws every file.
- `_tests/private-names.test.js`: a Google player's own name and email are never readable in the leaderboard data (only sealed, for the admin page).
- `_tests/visit-counter.test.js`: the visit counter (`analytics/tracker.js`) saves every 30 seconds for the first 2 minutes and every 2
  minutes after, and leaving the page still saves the time up to that moment.
- `_tests/pageviews.test.js`: the visitor stats page reads each page view once, notices what changed, stops at its share of the day's
  free reads, and skips nothing after Firebase refused (see [Visitor stats](analytics.md)).
- `_tests/study-tools.test.js`: Docket and Prompted draw everything in a restored backup as plain text.
- `_tests/level-codes.test.js`: Geometry Run's level codes (built-in and editor pieces come through whole, oversized ones are left out).
- `_tests/main-address.test.js`: every page Google may list gives ascoding11.com as its main address (see
  [Search engines](search-engines.md)).
- `_tests/open-anyway.test.js`: Geometry Run, Lokop and Abyssal open when storage is blocked or holds something they can't use.
- `_tests/no-3d-message.test.js`: autores.js says so, once, when the browser can't draw 3D, and still passes the error on to the game.
- `_tests/auto-sharpness.test.js`: autores.js makes a slow game less sharp, sharpens it again when the computer keeps up (on a 60 Hz screen too), and doesn't keep flipping.
- `_tests/outside-scripts.test.js`: every library loaded from another site (three.js, KaTeX, the QR code maker, Chart.js) carries its fingerprint, so a
  browser refuses it if the file is ever changed there. A new version needs its new fingerprint in the page and in this test.
- `_tests/saves.test.js` and `_tests/saves-pages.test.js`: nobody loses progress: several devices, two tabs, full, blocked or
  damaged storage, shared computers, guests signing in. `_tests/devices.js` is the pretend devices, clock and account.
- `_tests/online-input.test.js`: what another player's page can send into a room is turned into plain numbers and short text first.
- `_tests/elo.test.js`: what a rating counts and what it refuses to count.
- `_tests/owner-tools.test.js`: every owner tool has the lock ([tools-gate.js](tools-gate.md)) and no other hidden page opens without one.
  `node _tests/owner-tools.mjs` opens them all in a browser as a visitor, a captain and the admin page would (about 15 seconds; `--prove` takes the lock out first).
- `_tests/keepsave.test.js`: an old tab of a game never saves over a newer one, and Dark Splash gives packed items back (see [keepsave.js](keepsave.md)).
