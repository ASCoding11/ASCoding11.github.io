# lookfx.js

`e63334287a3deaa3/lookfx.js` · [All notes](../../README.md)

`e63334287a3deaa3/lookfx.js` and `e63334287a3deaa3/look2d.js`: parts for drawing looks, fetched only with a Locker
(`data-looks`). `lookfx.js` is for three.js games: soft points (petals, bubbles, sparks, butterflies), ribbons along
a path, solid pieces, seamless pictures for a ball and light for a preview. `look2d.js` is the same idea for a flat
canvas. Each file's header lists its parts. `shop/tests/kitlooks.test.mjs` checks every game that uses `data-looks`:
a player who may not see a Locker fetches none of it, every look draws something of its own and has Spanish, none
changes what the game plays by, and the screens fit a computer, a phone and a phone held sideways. A new game needs
only its line in `HOOK` there.
