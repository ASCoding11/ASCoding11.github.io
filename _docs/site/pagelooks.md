# pagelooks.js

`e63334287a3deaa3/pagelooks.js` · [All notes](../../README.md)

a Locker for the puzzle and word games, whose pages are ordinary HTML rather than a canvas
(`PageLooks.create({...})`, on top of `lockerkit.js` and `look2d.js`; first used by Mainstream). It turns a theme (a
few colours and a painted backdrop) into the page's own colours, with a moving layer at 20 pictures a second for the
themes that have one, plays a win effect once over the page (`window.PageWin()`, called by the game when it is won;
one still picture, faded in and out, for a player who asked for less motion), draws the Locker's preview from a
small picture of the board, and puts the Locker button in the top bar, making room there on a phone. The game's
`locker.js` holds only what its looks are. Colours that tell the player something (Hunch's green, yellow and grey,
Nearword's bars, Hotspot's heat, Poopdle's letters) are never a look's to change, and a look must leave text as
readable as the plain page. The file's header is the full contract. Changing it changes every game that uses it, so
run `shop/tests/kitlooks.test.mjs` for each.
