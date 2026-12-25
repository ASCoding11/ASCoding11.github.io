# Faults the tests found

[All notes](../../README.md) · [How the tests work](tests.md)

Worst first. A fault is fixed only when no open pull request covers that game; until then it waits here, and the game's test file names it under
`known`, so the tests still catch anything new. When it is fixed, its line comes out of both.

| Game | What a player sees | Where |
|---|---|---|
| Slither Snake | On a phone there is no way to pause or to leave a run: only the Esc key opens the pause menu. | `coil/index.html`, `openPause` |
