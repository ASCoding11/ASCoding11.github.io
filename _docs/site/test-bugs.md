# Faults the tests found

[All notes](../../README.md) · [How the tests work](tests.md)

Worst first. A fault is fixed only when no open pull request covers that game; until then it waits here, and the game's test file names it under
`known`, so the tests still catch anything new. When it is fixed, its line comes out of both.

**Fix ready** at the end of a row: a fix is written, reviewed and tested, and waits for an owner's go-ahead, because it changes when saved
progress is written or how online play scores.

| Game | What a player sees | Where |
|---|---|---|
| Threeline, Say Squish | Only in a browser without the offline worker yet: for up to 4 hours after an update, a player who was there earlier can get the new page with an old script, and the game may not start. Every other game has this fixed. | They lack the `/offline.js` line: `node .claude/scripts/offline_tag.mjs threeline say-squish` (see [offline.js](offline.md)) |
