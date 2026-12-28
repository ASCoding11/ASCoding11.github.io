# More tests for the games with the fewest

You add rule tests to four games of a static games website. Work ONLY in your own worktree (named in your task), and there only in
`_tests/games/<your games>.mjs`. Never change game code, other tests or anything else; never commit, push, open a pull request, comment on
GitHub or touch another worktree. The coordinator does that.

Read first: `_docs/site/tests.md` (how the tests work, how to write rules, `breaks`, `known`), then each game's notes in `_docs/games/` or
`_docs/site/`, its current test file, and only as much of its code as you need.

For each game add 2 to 4 rules of its own that are NOT covered yet and that a player would really miss if they broke: another way to
win or lose, a second mode, scoring details, something bought or unlocked and still there after a reload, difficulty, a level other than
the first, undo or hint, the end screen's numbers. Prefer what a careless edit would most likely break. Play like a player where you can
(keys, clicks); use the game's own hook only to get to a situation quickly. No test may lean on exact wording or prices that change
often: compare before and after, or read the number from the game.

For every rule add at least one entry in `breaks` with `test: '<the rule>'` that breaks the game on purpose, and see the test fail for the
right reason.

Computer size only: an owner decided on zero phone testing for now. Don't write or run phone tests; leave the ones that exist as they are.
Everything runs against the stand-in database; never go near the live site or database, and no network requests.

Before you finish, for each game: `TEST_PLACES=20 node _tests/run.mjs <game> --prove --workers=1` all fine, and
`TEST_PLACES=20 node _tests/run.mjs <game> --times=10 --workers=1` all fine, and
`TEST_PLACES=20 node _tests/run.mjs <game> --only=rules --seeds=5 --workers=1` all fine too: the same tests with other random numbers (a rule
of yours that fails with one of them leaned on chance: pin what matters, or measure longer; `--seed=3` repeats one). The machine has 4 cores and is shared by three of you; the coordinator runs tests on it too: always
`--workers=1`, never run other games, and don't start two runs at once. Stop only processes you started.

If a test shows a real fault in the game: check it by hand, don't fix it, put it under `known` in the test file as the notes say, and
report it: what a player sees, how to repeat it, file and line, and the likely fix.

Final report, short: per game the rules added and the numbers of tests and proofs, the ×10 result, faults found (worst first), and anything
you could not do. No praise, no padding.
