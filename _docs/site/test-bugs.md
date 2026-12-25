# Faults the tests found

[All notes](../../README.md) · [How the tests work](tests.md)

Worst first. A fault is fixed only when no open pull request covers that game; until then it waits here, and the game's test file names it under
`known`, so the tests still catch anything new. When it is fixed, its line comes out of both.

| Game | What a player sees | Where |
|---|---|---|
| Melon Merge | The best score can go down: leave the app at 500, come back, start over, lose with 20, and the best is 20. | `melon-merge/index.html`, `newGame` and the two listeners that save `G.sim.score` without setting `G.best` |
| Stat Duel | A miss in Unlimited, then Daily run within 1.3 seconds: the daily run is over with 0 right and the streak is gone. | `stat-duel/index.html`, the timeout in `call` |
| The eight football puzzles | A daily puzzle begun before midnight and finished after it counts for the new day, whose own puzzle then doesn't count. | `football-data/kit.js`, `finish`, and `dayKeyS` in each game |
| Shell Crackers, Sky Duel, Bed Battles | The match clock runs on while a match against bots is paused, so it can be over, or every bed broken, when you come back. | `matchEnds` in `shell-crackers/index.html`, `netNow` in `sky-duel/index.html`, `nowMs` in `bunkfall/index.html` |
| Crosslet | On a phone the grid opens on top of the clue and the first row of letter keys, when the page's fonts are already there. | `crosslet/index.html`, `layout` |
| Quartets, Crosslet, Sleight | On a computer, Enter after a click on Unlimited throws the puzzle away; after How to play or Statistics it opens them again. | `wordplay/kit.js`, `modeBar` and `close`: the clicked button keeps the focus |
| Sudoku | Tapping a cell right on a note of the lit-up number doesn't pick it. | `ninefold/index.html`, the listener for taps outside the board |
| Hail Mary (archived) | On a phone there is no way to pause or leave a match. | `hail-mary/index.html`, `pauseGame` |
| Quartets | On a phone the Leaderboard button is below the edge when a puzzle is over, and the page doesn't scroll. | `quartets/index.html`, `#game` |
