# autores.js

`e63334287a3deaa3/autores.js` · [All notes](../../README.md)

automatic resolution for the 3D games, so they stay smooth on school laptops. Every three.js game except Quarry
and Grand Burglary (which have their own versions; Grand Burglary's is `slickwater/js/sharp.js`) loads it right after `three.min.js`. It watches the frame rate, and when frames drop
below about 45 a second it makes every three.js renderer on the page draw at a lower resolution, a tenth at a time (two
tenths under about 15 a second), down to half. When frames stay smooth for 5 seconds it tries a tenth sharper, and
drops it again after about a second if that costs frames; each failed try makes it wait longer before the next one at that
sharpness (10 seconds, doubling to about 5 minutes), so it doesn't keep flipping. It multiplies whatever `setPixelRatio`
the game asks for, so a game's own graphics setting still counts. The scale each game settles on is remembered in the
browser (`localStorage` key `autores:<page path>`), so the next visit starts there; a try is only remembered once it has
held. It wraps `THREE.WebGLRenderer`, so a game doesn't have to call it. A game that is busy building, or draws nothing,
can say `AutoRes.hold(true)` (and `hold(false)` after), on every frame if it likes: only a change counts.
`AutoRes.scale` shows the current scale and `AutoRes.off()` turns it off for a visit. A single gap over a quarter of a
second (a hidden tab, a loading pause) isn't counted, but since December 2026 five in a row with a picture drawn each
time are: before that, a computer drawing under four frames a second, the one that needed it most, never got any help.

**It sharpens again on a normal screen** (25 Dec 2026): stepping up used to need frames under 15 ms, and a 60 Hz screen
never shows one faster than 16.7 ms. So on most computers one slow moment (a loading pause, another program) made a game
blurry for good, a bit more with every visit, however fast the computer was. Now a steady 60 a second is enough. It only
counts time in which the game really draws, not a paused or hidden page. The same day `hold` stopped starting the count
again when told what it already knew: Golf Tour tells it on every frame, so there the sharpness never moved, down or up. Test: `node --test _tests/auto-sharpness.test.js`
(made-up frame times for fast, slow and in-between computers on 60, 75, 120 and 144 Hz screens).

**No 3D at all** (25 Dec 2026): when the browser can't make a WebGL context (an old or locked-down browser, or one
with its graphics switched off), three.js throws as the game makes its renderer. That used to leave the game's menu on
screen with empty lists and buttons that did nothing, with no word why (found in a first-visit review, in a browser
without 3D). Since it already wraps `THREE.WebGLRenderer`, autores.js now catches that, puts one full-screen box over
the page (`#autores-no3d`, `role="alert"`: "This browser can't draw 3D", what to try, and a link to the puzzle
games on the Games page, opened in the top window because games run in a frame), adds its own Spanish through
`BackRoomLang.add`, and throws the error on to the game as before. `AutoRes.no3d` is true afterwards. Quarry, which
doesn't load this file, has its own check. Test: `node --test _tests/no-3d-message.test.js`.
