# wordplay

`e63334287a3deaa3/wordplay/` · [All notes](../../README.md)

shared files for the three daily word games (Quartets, Crosslet, Sleight); Mainstream uses them too. **`kit.js`**
sets `window.Kit`: localStorage wrapped in try/catch (`Kit.store`), the local date and puzzle number (`Kit.today()`,
`Kit.dayNum()`, 2026-11-01 is #1), `Kit.pick(name, length, day, inOrder)` (the daily puzzle: a seeded shuffle of the
list, a new shuffle each time round and never the same puzzle twice across the seam; with `inOrder` the first time
round follows the list as written), the `daily:<slug>` record the Daily hub reads (`Kit.Daily.load/finish`, which
also calls `BackRoomStats.add('wins')` and `max('streak')`; what happens at midnight: `daily-puzzles.md`), and the page shell (top bar with Back to the Daily hub,
How to play on the first visit, Stats with distribution and countdown, toast, share). A mouse click on How to play, Stats
or the Daily / Unlimited switch doesn't take the focus: the games submit with Enter, which would press that button again.

**`kit.css`** is the shared look (Deepword's and the geography games' colours, fonts, pills, modals, on-screen
keyboard). Each game saves the day's progress in `<slug>:day` and whether How to play was seen in `<slug>:seen`. A
test hook reads `window.__WP_TODAY` (YYYYMMDD) only when `navigator.webdriver` is set. Adding, removing or
reordering puzzles in a game's data file changes which puzzle future days get (a game already started today keeps
its puzzle).
