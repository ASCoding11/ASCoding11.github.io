# autores.js

`e63334287a3deaa3/autores.js` · [All notes](../../README.md)

automatic resolution for the 3D games, so they stay smooth on school laptops. Every three.js game except Quarry
and Grand Burglary (which have their own versions) loads it right after `three.min.js`. It watches the frame rate, and when frames drop
below about 45 a second it makes every three.js renderer on the page draw at a lower resolution, a tenth at a time (two
tenths under about 15 a second), down to half; when frames stay smooth it steps back up (more slowly towards a resolution that was too slow before,
so it doesn't keep flipping). It multiplies whatever `setPixelRatio` the game asks for, so a game's own graphics
setting still counts. The scale each game settles on is remembered in the browser (`localStorage` key
`autores:<page path>`), so the next visit starts there. No game code calls it; it wraps `THREE.WebGLRenderer`.
`AutoRes.scale` shows the current scale and `AutoRes.off()` turns it off for a visit. A single gap over a quarter of a
second (a hidden tab, a loading pause) isn't counted, but since December 2026 five in a row with a picture drawn each
time are: before that, a computer drawing under four frames a second, the one that needed it most, never got any help.

Known fault, not mended yet: it goes back up only when pictures come faster than every 15 ms (`FAST`). A 60 Hz screen,
which is most phones and laptops, never does better than 16.7 ms, so there a game that stepped down once stays coarse,
in later visits too. Grand Burglary's `slickwater/js/sharp.js` shows another way (it tries a step up and takes it back if
pictures come late); `slickwater/tests/sharp-check.js` tries it on made-up phones.
