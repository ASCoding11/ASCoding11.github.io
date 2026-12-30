# earlytap.js

`e63334287a3deaa3/earlytap.js` · [All notes](../../README.md)

A tap on a game's menu counts even while the game is still loading (December 2026).

**Why:** a big game shows its menu in under a second, but on a slow phone connection its buttons only worked four to eight
seconds later, when three.js and the game's own script had arrived. A tap in between did nothing, and nothing said why.

**What it does:** until the page's own scripts have run, a tap on a `<button>` is kept, the button pulses and a small note
says the game is loading. On `DOMContentLoaded` the taps happen in the order they were made, skipping a button that is
hidden, disabled or gone by then. If the player taps again once the scripts have run, that tap goes straight to the game and
the kept ones are dropped.

**Adding it to a game:** one tag, first in the `<head>`, not `async` or `defer`:
`<script src="/e63334287a3deaa3/earlytap.js"></script>`. Worth it for a game with its menu in the HTML and more than about
200 KB to download. A game with `loadscreen.js`, whose main
script is a module, or whose buttons only appear once it's ready (Fairwild, Pitchside, Blitzline, Fastbreak) doesn't
need it.

**Checked on a slow connection (December 2026):** on the phone page, 2048, Slither Snake, Rimshot, Smash Dudes, Lokop, Sumo
Duel, Sandspike, Geometry Run, Glidepuck, Tank Duel, Melon Merge, Hunch and Stackfall an early tap was lost without it, so they
have it now. So does Slide Squad, where a press on Drive half a second in was lost until the game was ready at about four
seconds. On Blitzline, Fastbreak, Pitchside, Daily, Gridpop, Showdown, Poopdle and Scribble Live early taps already work,
and Nearword and Halfsky show their buttons only once ready, so they don't. Mainstream and Sudoku showed no clear difference.

**Good to know:** the replayed tap is made by the script (`button.click()`), so a browser won't unlock sound or full screen
for it; the player's next touch does (see [soundback.md](soundback.md)).
