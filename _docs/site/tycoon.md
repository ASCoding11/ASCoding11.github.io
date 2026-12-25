# tycoon.js

`e63334287a3deaa3/tycoon.js` · [All notes](../../README.md)

the shared numbers for the tycoon games (Idle Woodshop Tycoon, Idle Mine Tycoon, Idle Garage Tycoon), as
`window.Tycoon` (or `require` in node): `fmt`/`money` (K, M, B, T, then aa, ab …), `cost(c0, g, level)` =
c0·g^(level−1), `bulk` and `maxBuy` for x1/x10/x25/x100/next milestone/max buying, milestones, `prestige(value)` =
floor(10·√(value/1e6)), `away(lastSeen, now, cap)` for offline time (24 h cap), a fixed-step `stepper` so the
economy runs the same at any frame rate, and `store(key, version, migrate)` for saves with a schema version, a
backup copy (`<key>:bak`, used if the main save is broken) and export/import text; it keeps a game's own higher `v`
in the save. Starting over never loses a game to a wrong tap: each game asks first (`T.startOver`; the second half
of a double tap does not answer) and puts the old game on a shelf (`store.shelve`, in `<key>:old`, the last three
for 30 days), and its Settings bring one back (`T.oldGames`, `store.swap`); loading a save code shelves the current
game too. Call `store.shelve(earned)` before any new `store.wipe()`. `T.oneTab(store, onStale)`, one line right
after `store.load()`, lets only the newest tab save (it writes its id to `<key>:tab`): an older tab stops saving,
calls `onStale` and shows a "Play here" card that loads the newer save. `T.tabOk()` says whether this tab may still
save or spend. `T.menu(box)` keeps an open panel fresh without rebuilding it: `patch(html)` puts new words, prices
and disabled buttons into what is already there (false when the rows themselves changed), `redraw(fn)` rebuilds but
keeps the scroll and the keyboard's place, and `held()` is true while a finger or the mouse is down on it, when a
game should wait.

**Phones, the same in all three games.** `T.sound({ctx, start, quiet})` owns when a game's sound runs: it starts with the
first tap, stops while the page is hidden, an ad plays or another tab took over, and comes back by itself afterwards,
also from an iPhone's `interrupted` (a call, Siri, another app) and from a sound that says it runs while its clock
stands still. A game's `audio.js` never calls `resume` or `suspend` itself. `T.onSize(fn)` replaces a `resize`
listener: after a turn an iPhone first reports the old size and says nothing when the right one is there, so it looks
again. `T.low()` is the one test for "held sideways" (wider than high, at most 500 px high) and `T.notch()` gives what
the notch and the home bar take. `T.skipHidden(scene)` keeps three.js from placing hidden objects every frame (about
half of that work late in the Woodshop and the Garage). `T.watchGL(canvas, save, fresh)` is for the two games drawn in 3D:
when a phone takes the graphics away from a page in the background it saves, and loads the page again if they are not back
after six seconds of somebody looking (with `fresh` as soon as they are back, for what was painted only on the graphics
card), once a minute at most.

`node e63334287a3deaa3/tycoon-test.js` runs the tests for this file and `tycoon-shop.js` (283 checks).

`node e63334287a3deaa3/tycoon-phone-test.js [heartwood|motherlode|gearhead] [room|clear|away|gl]` opens the three games on
small phones in a real browser: `room` checks that the goal box covers nothing and is whole at 320x460, 375x553, 390x844,
568x320 and 750x340 in both languages, `clear` that you and your car are in sight above it (Garage), `away` that a page out of sight is silent, that nobody walks or drives on by
himself after a call and that the next touch brings the sound back, `gl` that the picture and the money are back after the
graphics were lost.
