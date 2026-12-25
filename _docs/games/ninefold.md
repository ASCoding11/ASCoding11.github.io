# Sudoku

`e63334287a3deaa3/ninefold/` · [All notes](../../README.md)

Sudoku (Back Room; called Ninefold until December 2026, and the folder, every storage key, the stats and leaderboard
id `ninefold` and the daily seed keep that name on purpose, so nobody's streak, records or saved games were lost), a
daily sudoku: three new puzzles every day (Easy, Medium, Hard) plus Unlimited.

**`sudoku.js`** (sets `window.Sudoku`, also runs in Node) makes and grades every puzzle in the browser, no
libraries: a seeded random full grid (mulberry32 seeded by an FNV hash of the text seed, the same as the geography
games, so every device makes the same grid), then clues taken out in mirror-image pairs (cell i and 80 − i) in a
seeded order, each removal kept only if the puzzle still has exactly one solution (a quick brute-force count) and a
person-style solver can still finish it with the level's techniques. Tiers: Easy = naked and hidden singles only, at
least 36 clues; Medium = also pointing, box/line, naked/hidden pairs and triples, at least 26 clues; Hard = also
X-Wing, XY-Wing, Swordfish, XYZ-Wing and naked/hidden quads. A puzzle is used only if its hardest needed technique
is exactly its level's tier (otherwise the next seeded attempt is tried), so nothing ever needs guessing and every
hint has a reason. Daily seed: `ninefold-YYYYMMDD` (level and attempt number are added), so **changing `sudoku.js`
changes future daily puzzles**; today's puzzles are cached in `ninefold:cache` and each saved game keeps its own
puzzle string, so an update mid-day doesn't break games in progress. Generation takes about 1/15/30 ms
(Easy/Medium/Hard) on a computer, under half a second on a slow phone. Hints: if a number on the board is wrong, the
hint takes it out; otherwise the solver works from the current board and fills the next cell it can prove,
explaining each step it used (in my own words). Storage: `daily:ninefold` (see the daily contract; `score` = puzzles
finished that day, `lv` = seconds per level), `ninefold:day:<level>` and `ninefold:free:<level>` (the game in
progress: puzzle, numbers, notes as 9-bit masks, hinted cells, seconds, hints, mistakes, undo list),
`ninefold:levels` (solved count, total seconds, best time without hints per level), `ninefold:set` (settings: show
mistakes, tidy notes, highlight matching numbers, highlight row/column/box, show timer), `ninefold:lv` (last level),
`ninefold:seen` (has seen How to play), `ninefold:renamed` (a returning player has been told, once, that Ninefold is
now Sudoku). The clock runs while the puzzle is on screen, not paused and no window (its own, or the Leaderboard
panel) is open; a day counts as played from the first move. Keys: arrows/WASD move, 1–9 fill, Shift+number or N for
notes, Backspace/0 erase, Z or Ctrl+Z undo, H hint, P pause. Hooks: `add('wins')` per daily puzzle, `max('streak')`,
`min('fast-<level>', seconds)` for hint-free solves.

**Spanish:** `es.js` has its words (lang.js), with a language switch in Settings. The hint explanations in
`sudoku.js` go through lang.js when it is loaded (`TR()` there; Spanish cells are written f<row>c<column>), and are
exactly as before in English and in Node. The level names on the switch and the finish card's facts are put together
in the page's language with `T()` and marked `data-noi18n`, so they never flash English on a redraw.

- **Look (December 2026):** the home page's look, with a six-line style brief at the top of the `<style>`. Unlike
  the other games it follows the site's theme switch: `/theme.js` loads first in the `<head>`, a small script there
  puts `data-scheme="light"` or `"dark"` on `<html>` (theme.js's choice, or the device's own for Auto) and the
  colours are CSS variables per scheme; Settings has Auto / Light / Dark buttons that call `SiteTheme.set()`, so the
  choice is the site-wide one (localStorage `theme`). Dark is the home page's near-black, light is paper white. Your
  numbers are Princeton orange (`--mine`), the picked cell and the active tabs UChicago maroon (`--sel`, `--chip`),
  mistakes red with a tinted cell and a bar under the number. From the day after Thanksgiving to the end of February
  the same script adds `data-season="winter"` (the Back Room's winter dates in `seasons.js`), and the two accents
  become ice blue and deep blue on navy or a pale icy blue, unless the seasonal look is turned off in this browser
  (`season:off`, the Back Room footer's ❄ button); test with `?season=winter` or `?season=none`. Fonts: Inter Tight
  (numbers, headings, buttons) and IBM Plex Sans (reading text), from Google Fonts.
- **Layout:** the board is nine box grids of nine cells whose gaps are the grid lines (1 px between cells, 2 px
  between boxes and round the edge), so every line is the same width; `layout()` sets the cell size `--c` in whole
  pixels and the board `--bs` (9c + 14). Upright, the rows (Daily/Unlimited and the clock, then the level and the
  hint and mistake counts), the board, the tools (Undo, Erase, Notes, Hint) and one row of nine number keys are one
  column, and `layout()` shares the spare height out (`--g1` above the rows, `--g2` either side of the board, the
  rest at the bottom). Wide (aspect ratio 6:5 or more), the board is on the left and a column as tall as the board
  on the right has the rows at the top and the tools and a 3 × 3 number pad at the bottom; on computers with room (a
  mouse and at least 660 px of height) a key legend (`#keys`) fills the middle. Each number key shows how many of
  that number are left, a tick when all nine are placed, an outline on the number that is lit up, and a dashed
  outline while Notes is on. Short phones get smaller keys and tools; on screens 360 px wide or less Back is just an
  arrow and the tools put their label under the icon.
- **Leaderboard:** stats.js's Leaderboard button is put in a hidden `#lbHold` (`data-board-in` on its script tag),
  and the trophy in the top bar presses it, so nothing sits on the board or the number pad (before this, stats.js's
  button went at the end of `<main>` and, in the side-by-side layout, pushed most of the board off the screen). The
  trophy only shows once stats.js has made its button. The same row, with the Ranked | Unranked switch, shows at
  the end of Statistics and goes back when it closes.
- **Pause, finishing a line, finishing the puzzle:** the clock pill (or P) pauses: the numbers are hidden, the clock
  stops and the board shows Paused and Resume. Filling a row, column or box so it holds nine different numbers sends
  a quick wash of colour along it from the cell just filled (`celebrate()`; an inset shadow, so the picked cell
  keeps its look). A solved puzzle gets a wave of colour across the grid from the top left, and the controls are
  replaced by a finish card: the time, a New best time badge, chips for the level, Daily #N or Unlimited, hints,
  mistakes (when shown), the best time and the daily streak, then Share, Play the next unsolved level (daily) and
  Unlimited or New puzzle; when all three daily puzzles are done it counts down to the next ones. Statistics no
  longer opens by itself after a daily puzzle. With reduced motion there is no wash or wave. The hint card opens
  under the board on an upright screen (scrolling, with Got it kept in view) and at the foot of the side column on a
  wide one, so it never covers the board. On a phone held upright (`pointer:coarse`) Got it sits beside
  the card's heading, so a one-step reason fits without scrolling. On a phone on its side the finish card is made
  smaller so the column stays as tall as the board; at 320 px of height or less it drops its third button (Unlimited is
  also in the switch above).
- **Looks:** `locker.js` (see `pagelooks.js`) draws themes, number fonts and win effects (`PageWin()`, half a second
  after the last number, so the page's own wave is seen too). A theme sets the page's own colour names (`--ground`,
  `--cell`, `--mine`…) in a sheet of its own and paints the backdrop; it is shown whatever Light or Dark is set to
  and whatever the season. The number fonts are eight tiny fonts of the site's own, 1 to 9 only, in `digits.js`;
  `make-digits.py` draws them (how to run it is at its top), so change them there and never in `digits.js`. They
  change the big numbers and the number keys, not the notes. Every number keeps the page's colour, so given, yours
  and wrong still look different; the neon and gilded ones only add a second colour of their own (a COLR font).
- **Pictures and tests:** `preview.jpg` (1920 × 1200) is a screenshot of the game (1056 × 660 at 1.82×, so the type
  is large) part-way through an Unlimited Medium puzzle made from the fixed seed `cover-sudoku-2026`, so it never
  shows a daily puzzle or its answer, in the default dark look, with the game's own top bar, and so its name, at the
  top. `m/thumbs/ninefold.jpg` (560 × 350) is the top left of the same picture (the name and the top two thirds of
  the board) rather than the whole picture made smaller, so the grid still reads in the Back Room's small puzzle
  tiles. Test hook under webdriver: `window.__nf` (state, `select`, `input`, `hint`, `undo`, `erase`, `setNotes`,
  `setPaused`, `fillAll`, `setToday`, `dailyPuzzle`, `Daily`, `shareText`); `window.__NF_TODAY = 'YYYYMMDD'` before
  load sets the day.
