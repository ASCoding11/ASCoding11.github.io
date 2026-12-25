# Gridpop

`e63334287a3deaa3/gridpop/` · [All notes](../../README.md)

Gridpop (Back Room), a single-player block-placement puzzle on an 8 × 8 board (one canvas, no libraries, no
Firebase). The rules live between `// ==CORE==` and `// ==/CORE==` with no drawing or input: `DEFS` lists the 41
pieces, every orientation a separate piece because pieces never turn, each with a weight (pieces of 5 or more
squares are about one draw in six); `deal` makes three independent weighted draws and only looks at the board to
make sure an empty board gets something that fits, so sets are never rigged either way; `applyMove` places a piece,
clears every full row and column at once (crossing squares once), scores 1 a square plus `lineScore(n)` (10, 30, 60,
100, 150, 210 for 1–6 lines, `5n(n+1)`) times the combo, and deals a new set only when all three tray slots are
empty. The combo goes up by one for each clear that comes within 2 non-clearing placements of the last one (`combo`,
`miss`); a third miss resets it. Game over is checked after the clears, against every position of every piece left
in the tray. Saved in the browser only: `gridpop:save` (the game in progress as
`{v:1, b: 64 digits 0–8, t: tray as [piece id, colour] or 0, s, cb, ms, mv, best}`, written after every move and
removed when the game ends; `deserialize` rejects anything out of range, unknown piece ids or a board with a full
line, and a bad save just starts a new game), `gridpop:best`, `gridpop:mute`, `gridpop:seen` (How to play shown
once), and keys in `keybinds:gridpop` (keybinds.js). Dragging (`updateSnap`, `liftFor`, `slotAt`): a press anywhere
in a piece's third of the strip beside the board picks it up (a press in an empty slot's third takes the nearest
piece left, if close), and the piece grows to board size at once. With a mouse it is centred on the cursor; on touch
it rides 1.75 squares above the finger, the same everywhere, except that when the board reaches almost to the bottom
of the screen (phones sideways) the lift shrinks over the last 2.5 squares so the bottom row can be reached with the
finger still on the screen. It snaps by its centre to the nearest square; if that spot is blocked, the nearest free
spot within about half a square more is used, a piece hanging a little off the edge counts as at the edge, and a
chosen spot is kept until the piece is clearly nearer another (so it doesn't flicker or move as the finger lifts).
The shadow (the piece's colour plus a white outline drawn over the dragged piece) is always exactly where it will
drop, and there is no shadow when it can't drop; letting go drops it on the shadow or sends it back to the tray.
Leaderboards hooks: `BackRoomStats.max('score', …)` (best score) and `add('lines', n)` (lines cleared). A test hook
(`window.__gp`) exists only when `navigator.webdriver` is set.

**The Leaderboard:** stats.js puts its button and the Ranked | Unranked switch at the end of the pause card
(`data-board-in`, and `data-board-touch` on a phone). On a computer the trophy in the top bar presses it, and the end
card has a Leaderboard button everywhere. They used to float in the bottom left corner on a computer, over the key
hint and, in a narrow window, the tray, so don't put them back there.

**Looks** (all outside the rules, in the `ART` table and `buildSprites` above `layout`): everything is lit from the
top-left. Blocks are pressed tiles (`makeBlock`): their thickness shows along the bottom and right, and the centre
is a plain shallow dish. Nothing is drawn on a block: for a day each colour had a stamped mark, and those were taken
out to keep the blocks simple. So that the colours can still be told apart, the 8 shades in `COLORS` (in the rules)
differ in lightness as well as hue (deep blue against light purple, deeper orange against yellow, lighter green
against sky); keep that spread if you change one. Colour has no part in the rules, and saved games hold colour
numbers 1–8, not the shades, so old saves load as before. Shading is worked out from them by `tint` (lighter tones
turn warm, darker ones cool). Every picture is drawn once per layout into its own small canvas and only copied each
frame: the blocks at board and tray size, the board (frame, shadow and 64 sunken wells, whose four quarters
alternate between two close tones so rows and columns are easier to count; it has a margin `BM` for the shadow), the
tray's three wells (`dockSpr`, sizes in `wells`, which the keyboard's pick ring follows), the round sparks (`pip`)
and the streak of light along a cleared row or column (`beamH`, `beamV`, timed by `beamT0`). The dotted backdrop and
the strip of block colours along the top of every menu are CSS, so they cost nothing per frame. With the device's
reduce-motion setting on (`calm()`), there is no shake, no bounce when blocks land or pieces arrive, one slow spark
a square instead of six, and the score and New High Score badge don't animate. `tone` is the sound helper, so the
colour helper is `tint`.

**Spanish:** `es.js` has its words (lang.js); the words popped up on the board go through `T()`. **Styles**
(captains only for now, like the other games' hidden cosmetics): 8 looks in `gridpop/styles.js`, listed in
`cosmetics.js` under `GAMES.gridpop`: 4 block sets (Sports Balls, Circuit Rivets, Treasure Corners, Pinstripe) and 4
boards (Stadium Night, Pirate Deck, Robot Steel, Gold Pinstripe). The page fetches `styles.js` and `../cosmetics.js`
only when `stylesOn()` is true (`GRIDPOP_PUBLIC`, the one line that opens it to everyone; a site captain through
`captains.js`; or `?styles=1` on localhost or in an automated browser), and then a Styles button appears on the How
to play and pause panels; for everyone else `WR` stays null and `makeBlock` and `buildSprites` draw exactly as
before. Looks only: a block set keeps every block's `COLORS` colour, shape, lip and dish and adds art only in white
or black at low strength (plus the same brass corners on every colour), so the eight colours are as far apart as
before for every kind of colour vision (Sports Balls gives each colour its own ball, an extra clue); the grey, red
and white blocks are the page's own; a board recolours the frame, bed and wells, with the wells as dark as the
game's own (`MAX_WELL_L`) and still in two tones by quarter. What is picked is saved in this browser as
`gridpop:look` (`{b, w}`, item numbers, 0 for the game's own); scores, `gridpop:save` and the best score are
untouched. The words are in `es.js`.

**The notch:** `#app` has the phone's side margins as padding, which `layout()` reads as `edge` and keeps clear on both sides
in the sideways layout. Without a notch `edge` is the usual 12 px.
