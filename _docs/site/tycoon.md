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
game should wait. `T.trackpad()`, called once beside `T.labels()`, keeps a laptop trackpad's pinch (page zoom) and sideways
swipe (browser back) from leaving the game; a row that can still scroll sideways does, and phones are left alone.
`T.zoomBy(e)` turns a wheel event into a zoom factor: about 10% for a mouse's notch, much less for a trackpad's
small steps. `T.combo(e)` is true for a letter pressed with Cmd or Ctrl: that is the browser's (Cmd+C copies), so a game's
keydown returns there. `T.cmdKey(fn)` runs the game's own "let go of every key" when Cmd goes down and when it comes
up, because a Mac never says that a letter was let go while Cmd is down and the player would walk on alone.
`T.letter(e, 'wasde')` says which letter was pressed, given the letters the game reads. A letter the game does not read
counts by its place, so WASD stay side by side on a French or Russian keyboard and work with Caps Lock; use it in keydown
and keyup alike, or a key can stick. (The Woodshop reads every key by its place, `e.code`.)

**One mixer for all three games.** `T.mix(ctx, { sfx, music, amb })` is what every sound goes through: buses for effects,
music and ambience, squared sliders, a mute over everything, a dip in the music under big moments (`duck`), and a limiter
at the end. `again(name, gap, thin)` is asked before a sound that comes often: each is quieter the faster they come (down
to 0.3) and a little different in pitch, so forty workers don't add up to a wall. The three numbers are how much louder a
game's own sounds have to be made. They were measured (December 2026): a recording of what reaches the speakers through
ffmpeg's `ebur128`, sliders where they start. Music alone about -33 LUFS, effects alone about -27, the game about -25 to
-31, and every big sound at once with both sliders full peaks at -1.3 dB. Before, the Mine and the Garage were at -35 and
-38 with music nobody could hear (-55 and -46). After adding or changing a sound, measure again.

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
card), once a minute at most. `T.warm(THREE, renderer, scene, camera)` gets every material in the scene, hidden
ones too, ready before play, so looking or walking round for the first time never stops the picture. Both 3D games call
it once at the end of `game.js` and again when the quality setting changes, always after `applyQuality()`. Something
whose material is first made later, during play, still costs one short stop the first time it is seen.

`node e63334287a3deaa3/tycoon-test.js` runs the tests for this file and `tycoon-shop.js` (283 checks).

`node e63334287a3deaa3/tycoon-phone-test.js [heartwood|motherlode|gearhead] [room|clear|away|gl]` opens the three games on
small phones in a real browser: `room` checks that the goal box covers nothing and is whole at 320x460, 375x553, 390x844,
568x320 and 750x340 in both languages, `clear` that you and your car are in sight above it (Garage), `away` that a page out of sight is silent, that nobody walks or drives on by
himself after a call and that the next touch brings the sound back, `gl` that the picture and the money are back after the
graphics were lost.
