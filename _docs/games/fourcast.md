# Fourcast

`e63334287a3deaa3/fourcast/` · [All notes](../../README.md)

Fourcast (Back Room, a daily puzzle; off the puzzle lists since 10 Dec 2026 and archived, folder kept), four
five-letter words at once in nine guesses, like Quordle. The same engine as Hunch with
`boards: 4, rows: 9, offset: 777`, and the same word lists (it loads `/e63334287a3deaa3/hunch/words.js`, so don't
move that file). Each guess goes on every unsolved board; a solved board stops. Day n uses
`ANSWERS[(777 + 4n + k) % length]` for boards k = 0–3, so appending answers keeps past days. Each keyboard key shows
four corner colours, one per board in reading order (top left = board 1). Tiles may be up to 1.45× wider than tall,
and `fit()` picks a 1 × 4 or 2 × 2 layout, whichever gives bigger tiles; on a sideways phone the keyboard stays
underneath in short rows. Win = all four within nine; the share card shows the guess each board fell on (🟥 for
missed). Storage: `daily:fourcast` (same contract; each day also has `boards`, how many were solved),
`fourcast:day`, `fourcast:free`, `fourcast:settings`, `fourcast:seen`, `fourcast:mode`. stats.js: `add('wins')`,
`max('streak')`, `min('fewest')`.

**Spanish:** `es.js` has its words (lang.js), with a language switch in Settings; the words are English by design
and tagged "En inglés".
