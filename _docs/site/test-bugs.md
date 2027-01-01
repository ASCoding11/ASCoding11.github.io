# Faults the tests found

[All notes](../../README.md) · [How the tests work](tests.md)

Worst first. A fault is fixed only when no open pull request covers that game; until then it waits here, and the game's test file names it under
`known`, so the tests still catch anything new. When it is fixed, its line comes out of both.

**Fix ready** at the end of a row: a fix is written, reviewed and tested, and waits for an owner's go-ahead, because it changes when saved
progress is written or how online play scores.

| Game | What a player sees | Where |
|---|---|---|
