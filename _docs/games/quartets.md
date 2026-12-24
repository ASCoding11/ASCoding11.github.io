# Quartets

`e63334287a3deaa3/quartets/` · [All notes](../../README.md)

Quartets (Back Room; off the puzzle lists since 18 Nov 2026 and archived, folder kept), a daily "find the groups"
game like Connections: 16 word tiles hide four groups of four, coloured yellow, green, blue and purple from the most
straightforward to the trickiest; four mistakes allowed, "One away…" when three of four belong together, repeated
guesses don't count, shuffle and deselect; found groups slide to the top as coloured bars with their category, and
on a loss the rest are shown one by one. Keyboard: click words, Enter submits, Esc deselects.

**`puzzles.js`** holds 125 puzzles written for the site (`[category, [four words]]` × 4, in colour order); every
word is in exactly one group and the red herrings were planned so each puzzle splits only one way. Tile order for
the day is seeded from the date, so everyone starts with the same board. Hooks: `add('wins')`, `max('streak')`,
`add('perfect')` on a daily win with no mistakes. Thanksgiving Day 2026 has its own puzzle, kept after the end of
the list and never counted in its length (`NP`, `TG_DAY` in `index.html`), so the seeded order of every other day is
unchanged.
