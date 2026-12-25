# Tests (`_tests/`)

Small checks that run with plain Node (22 or later) and nothing to install. From the repo folder:

    node --test "_tests/*.test.js"

- `_tests/lib.js` cuts a function (`fn`) or one line (`line`) out of a page or script and hands back its source, so a test
  runs the site's real code, not a copy. If the code it looks for is renamed, the test says so: point it at the new name.
- `_tests/boards.test.js`: the shared lists (leaderboards, Aisles, schools, Hot right now, Fastest climbing, and the boards in Shell
  Crackers, Quizstream and Rampline) skip a record they can't read and still show everyone else.
- `_tests/study-tools.test.js`: Docket and Prompted draw everything in a restored backup as plain text.
- `_tests/level-codes.test.js`: Geometry Run's level codes (built-in and editor pieces come through whole, oversized ones are left out).

They never touch the live database. Some games keep their own tests in a `tests/` folder next to the game.
