# Stackfall

`e63334287a3deaa3/stackfall/` · [All notes](../../README.md)

Stackfall (Back Room), a single-player falling-block puzzle with two modes on one page (Canvas 2D, Web Audio, no
Firebase). The rules are two pure engines with no DOM in them, `Classic(opts)` and `Sand(opts)`, driven by
`update(ms, softDrop)` and the move, rotate, hardDrop and holdPiece calls; the view only reads their state, and they
report sounds and effects through `onEvent`.

**The notch:** sideways, `notch()` reads how far it reaches in from `#touch`'s padding, and `computeLayout` and `placeTouch`
keep the buttons and the board clear of it. Without one it gives the usual 10 px.

**Classic**: a 10 × 20 well plus 2 hidden rows, 7-bag randomizer (`makeBag`), SRS rotation with the published kick
tables (`KICKS_UP`, one table for J/L/S/T/Z and one for I; `KICKS` is the same data converted to y-down), DAS 170 ms
and ARR 50 ms, 500 ms lock delay that up to 15 moves or turns can reset (`LOCK_MS`, `MAX_RESETS`), gravity from the
standard `(0.8 − (level − 1) × 0.007)^(level − 1)` s per row curve, a level every 10 lines, hold once per piece and
a five-piece preview. Scoring is 100/300/500/800 × level for 1–4 lines (4 is called a "QUAD!"), T-spins by the
3-corner rule (0–3 lines 400/800/1200/1600, minis 100/200/400, all × level; the 5th kick test upgrades a mini),
back-to-back × 1.5 for quads and T-spin clears in a row, combo +50 × combo × level, and 1 per soft-dropped row, 2
per hard-dropped row. It tops out when a new piece overlaps the stack or a piece locks entirely in the hidden rows.

**Sand**: the well is a grain grid of 10·B × 20·B in typed arrays (B = 10, so 100 × 200, on computers; B = 8, so 80
× 160, on touch screens and small windows; every rule is in block units, so both play the same and grain counts and
scores are normalised to 64 grains per block). Each piece is rigid and steerable (moves in half-block steps) until
it touches the floor or the sand, then it crumbles into grains of its one colour (per-grain shade). `step()` is the
cellular automaton: bottom row up, each grain falls straight down if it can, else slides diagonally down to a random
free side, else rests, so each grain moves at most once a step; it runs at 22.5·B steps a second, up to 10 a frame.
`findClear()` flood-fills (4-neighbour, one colour, `Int32Array` queue) from every grain on the left wall, and a
component that also reaches the right wall clears whole: it flashes for 200 ms, a dissolve sweeps across it for 260
ms, and then all its grains vanish together so the sand above drops and can make another link. Points are the grains
removed × the chain count in that cascade × (1 + 0.25 × (level − 1)), plus 300 × (colours − 1) × level when a new
colour joins the chain; the chain resets once the sand comes to rest with nothing left to clear. The level goes up
every 3,000 grains cleared (`GRAINS_PER_LEVEL`) and the fall speed is `sandSpeed(level)` blocks a second. Game over:
the danger line is 2 blocks below the top (`DANGER`); a new piece only appears when no sand is above it, and if sand
is still above it 1 s after the piece is due (`SPAWN_WAIT_MS`), the game ends. Sand mode has 4 colours by default,
or 5 or 6. Saved in this browser only: best scores in localStorage `stackfall:best:classic`, `stackfall:best:sand`
(4 colours), `stackfall:best:sand5` and `stackfall:best:sand6`, plus `stackfall:sandColours`, `stackfall:mute` and
the key bindings (`keybinds:stackfall`, via `keybinds.js`). At game over it reports
`BackRoomStats.max('classic' | 'sand', score)` and `max('lines', lines)`; `stats.js` has no `READ` entry for it yet.
A game left early (Restart, Back to modes, the tab hidden, the page closed) keeps and reports a new best the same way
(`keepBest`). The saved best is read again before a new one is written, so a second open tab can't lower it.
In an automated browser, `window.__sf` exposes both engines, the shape and kick tables, `state()`, `layout()` and
`start(mode)` for the rule tests.

**Spanish:** `es.js` has its words (lang.js); the canvas HUD and callouts go through `T()`, and the help paragraphs
with bold words are swapped whole (`data-i18n-html`). **Styles** (captains only for now, like the other games'
hidden cosmetics): 15 looks in `stackfall/styles.js`, listed in `cosmetics.js` under `GAMES.stackfall`: 7 block sets
(Sports Balls, Circuit Board, Treasure Chest, Pinstripe and Gold, 8-Bit, Gem Cut, Jelly Candy), 5 boards (Stadium
Night, Pirate Deck, Robot Lab, Gold Pinstripe, Outer Space) and 3 clear effects (Confetti, Gold Coins, Star
Sparkles). The page fetches `styles.js` and `../cosmetics.js` only when `stylesOn()` is true (`STACKFALL_PUBLIC`,
the one line that opens it to everyone; a site captain through `captains.js`; or `?styles=1` on localhost or in an
automated browser), and then a Styles button appears on the mode menu and the pause card; for everyone else `WR`
stays null and `tileFn`, `buildWell`, `buildBackdrop` and `drawParticles` draw exactly as before. Looks only, and no
piece gets harder to read: every block set keeps each piece's own `PIECE_RGB` colour, square and lip and only
changes the art on the face (in white or black at low strength, plus small metal corners the same on every piece),
so the seven colours are exactly as far apart as before for every kind of colour vision (Sports Balls even gives
each piece its own ball); Sand's grains are never restyled; every board keeps the inside of the well as dark as the
game's own (`MAX_INNER_L`); clear effects redraw the same particles in other shapes. What is picked is saved in this
browser as `stackfall:look` (`{b, w, c}`, item numbers, 0 for the game's own); scores, saves and stats are
untouched. The words are in `es.js`.

**On a phone** (`pointer:coarse`): How to play opens at its top (the last button is focused without scrolling to it)
and lists the on-screen buttons (`#tkeys`, the icons copied from `#touch`) instead of the keys. Controls, on the menu
and the pause card, opens the same window at that list; the key settings stay behind its Change keys button for
someone with a keyboard attached. A computer keeps the list of keys and the Controls panel.

**Sand colour buttons (December 2026):** on a touch screen they are at least 40 by 38 px (`pointer:coarse`); a mouse keeps the small ones.

**Reduced motion (December 2026):** when the device asks for less movement (`prefers-reduced-motion`), the board doesn't shake on a hard drop; the line-clear flash on the pieces and all timing stay the same (`CALM` in `index.html`; drawing only, read once when the page opens). Everyone else sees the game exactly as before.

**The keys in a first game (January 2027):** on a computer `placeKeys` shows them under the score (`#keysNow`, in the words of the player's own keys) until there is a best score in either mode; never on a touch screen, in the narrow layout or where they don't fit.

**Keys that never stick.** A Mac doesn't send the `keyup` of a letter or arrow pressed while Cmd is down, so letting go of Cmd lets go of
every held key too (`letGo` in `index.html`), the same as leaving the window does.
