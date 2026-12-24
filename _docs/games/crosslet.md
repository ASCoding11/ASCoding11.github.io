# Crosslet

`e63334287a3deaa3/crosslet/` · [All notes](../../README.md)

Crosslet (Back Room; off the puzzle lists since 18 Nov 2026 and archived, folder kept), a daily mini crossword like
the NYT Mini: 5 × 5 grids with black corners (and some open 4 × 4s), the clue bar above the grid (tap it to switch
direction), the clue lists beside the grid on wide screens, an on-screen keyboard on touch screens; letters
auto-advance, Backspace steps back, arrows move (a sideways arrow first switches direction), Space switches,
Tab/Enter go to the next clue; Check and Reveal by square, word or puzzle; a timer that starts at the first letter
and pauses when paused, hidden or behind a dialog. A daily "win" is a clean solve (no reveals); the best clean daily
time is kept in `crosslet:best`.

**`puzzles.js`** holds 64 grids (`g` rows with `#` for black squares, `a`/`d` clue lists in number order). The grids
were filled by a one-off script from a list of about 3,000 common 3- to 5-letter words (with awkward, rude and
touchy words removed); every entry is at least 3 letters, every square is in an across and a down word, and all 530
different entries have clues written for the site. The first time round, days follow the file's order. Hooks:
`add('wins')`, `max('streak')`, `min('fastest', seconds)` on a clean daily solve (`fastest` is in stats.js `LOWER`).
Thanksgiving Day 2026 has its own 4 × 4 puzzle, kept after the end of the list and never counted in its length
(`NP`, `TG_DAY` in `index.html`), so every other day is unchanged.
