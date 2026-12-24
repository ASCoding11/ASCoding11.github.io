# autores.js

`e63334287a3deaa3/autores.js` · [All notes](../../README.md)

automatic resolution for the 3D games, so they stay smooth on school laptops. Every three.js game except Quarry
(which has its own version) loads it right after `three.min.js`. It watches the frame rate, and when frames drop
below about 45 a second it makes every three.js renderer on the page draw at a lower resolution, a tenth at a time,
down to half; when frames stay smooth it steps back up (more slowly towards a resolution that was too slow before,
so it doesn't keep flipping). It multiplies whatever `setPixelRatio` the game asks for, so a game's own graphics
setting still counts. The scale each game settles on is remembered in the browser (`localStorage` key
`autores:<page path>`), so the next visit starts there. No game code calls it; it wraps `THREE.WebGLRenderer`.
`AutoRes.scale` shows the current scale and `AutoRes.off()` turns it off for a visit.
