# Faults the tests found

[All notes](../../README.md) · [How the tests work](tests.md)

Worst first. A fault is fixed only when no open pull request covers that game; until then it waits here, and the game's test file names it under
`known`, so the tests still catch anything new. When it is fixed, its line comes out of both.

| Game | What a player sees | Where |
|---|---|---|
| Melon Merge | The best score can go down: leave the app at 500, come back, start over, lose with 20, and the best is 20. | `melon-merge/index.html`, `newGame` and the two listeners that save `G.sim.score` without setting `G.best` |
| Stat Duel | A miss in Unlimited, then Daily run within 1.3 seconds: the daily run is over with 0 right and the streak is gone. | `stat-duel/index.html`, the timeout in `call` |
| The eight football puzzles | A daily puzzle begun before midnight and finished after it counts for the new day, whose own puzzle then doesn't count. | `football-data/kit.js`, `finish`, and `dayKeyS` in each game |
| Puffer Party | Alone against bots, the fuse burns on while How to play is open, and there is no other pause. | `openHelp` in `puffer-party/index.html` (#1343 is open for this game) |
| Deepword | Practice can't be paused on a phone, so the air runs out while you are away from the game. | the Escape key in `deepword/index.html` (#1157 and #1343 are open for this game) |
| Kartwheel (archived) | On a phone every race begins with a stall: the gas is always on with touch, also in the countdown, where the game punishes it. | `humanInput` in `kartwheel/index.html` |
| Hail Mary (archived) | On a phone there is no way to pause or leave a match. | `hail-mary/index.html`, `pauseGame` |
| Trivium | No pause when you play alone: the seconds for a question run on. It waits after every answer, so a break costs one question at most. | `trivium/index.html` |
| Rumble Karts | No pause, even alone against bots: Escape and Leave end the match at once. | the Escape key and `leaveToMenu` in `rumble-karts/index.html` |
