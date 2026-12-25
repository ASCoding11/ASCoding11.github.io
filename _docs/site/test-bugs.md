# Faults the tests found

[All notes](../../README.md) · [How the tests work](tests.md)

Worst first. A fault is fixed only when no open pull request covers that game; until then it waits here, and the game's test file names it under
`known`, so the tests still catch anything new. When it is fixed, its line comes out of both.

| Game | What a player sees | Where |
|---|---|---|
| 42 games with several scripts of their own | For up to 4 hours after an update, a player who was there earlier can get the new page with an old script, and the game may not start (it happened to the eight football puzzles on 25 December 2026). ascoding11.com tells browsers to keep scripts for 4 hours, and pages not at all. | Cloudflare's Browser Cache TTL, a setting outside this repo; or `?v=<date>` on a game's own scripts, raised with every change |
| Overland, Unfurl, Outline, Hotspot | A daily puzzle that is half done at midnight is swapped for the next day's within a second: the guesses are gone, yesterday's can't be finished, and the streak goes with it. It only stays while something is typed in the box. Nearword, Warmer, Quartets, Thereabouts, Yardstick, Poopdle, Hunch and Fourcast do the same. | the one-second timer in `geo-data/six.js`, `overland/index.html` and `hotspot/index.html`; `sem-data/sem.js`; `quartets`, `thereabouts` and `yardstick/index.html` |
| 14 daily puzzles: the four above, Crosslet, Mainstream, Quartets, Sleight, Thereabouts, Yardstick, Nearword, Warmer, Poopdle, Sudoku | A daily puzzle won after midnight counts for its own day, but the streak drops to 1: four in a row becomes 1, not 5. | `Daily.finish` calls `Daily.load`, which ends the streak by the new day: `geo-data/geo.js`, `wordplay/kit.js`, `sem-data/sem.js`, `poopdle/index.html`, `ninefold/index.html` |
| The eight football puzzles | The same puzzle open in a second tab after midnight ends the streak, though yesterday's is then won in the first tab. | `normaliseDaily` and `finish` in `football-data/kit.js` |
| Abyssal (secret) | A daily dive finished after midnight counts for the new day, and the streak shows 0 until today's dive is done. | `endDive` and `streakOf` in `abyssal/index.html` |
| Groundbreaker, Threeline | Leave in the middle of a chapter, come back with Continue and finish it: the end page and the best time count only the part since you came back, and that false best time stays. | `N.time` in `js/menu.js` of both is kept in the page, never in the save (`N.checkpoint`, `N.play`) |
| Back Four | With four names picked, Enter on the Deselect button sends them first and costs a mistake; on Submit it sends them twice. | the `keydown` listener in `back-four/index.html` |
| Hunch, Fourcast | Finish an Unlimited puzzle, go to Daily and back (or open the game again): the finished puzzle comes back as a dead board, with its Statistics closed, and no key does anything. | `startFree` in `hunch/index.html` and `fourcast/index.html` |
| Leaf Sweep | The blower moves no leaf once you look down more than about 19 degrees, though the air is still drawn: the leaves near your feet stay put. | the direction given to `leaves.blow` in `windrow/js/game.js` is shorter than 1, so the check in `js/leaves.js` turns every leaf away |
| Hunch | With the word over, the Hard mode switch says "Hard mode on" and still shows off, and a second press can't turn it off. | `hardSw` and `syncSettings` in `hunch/index.html` |
| Puffer Party | Alone against bots, the fuse burns on while How to play is open, and there is no other pause. | `openHelp` in `puffer-party/index.html` (#1343 is open for this game) |
| Deepword | Practice can't be paused on a phone, so the air runs out while you are away from the game. | the Escape key in `deepword/index.html` (#1157 and #1343 are open for this game) |
| Kartwheel (archived) | On a phone every race begins with a stall: the gas is always on with touch, also in the countdown, where the game punishes it. | `humanInput` in `kartwheel/index.html` |
| Hail Mary (archived) | On a phone there is no way to pause or leave a match. | `hail-mary/index.html`, `pauseGame` |
| Trivium | No pause when you play alone: the seconds for a question run on. It waits after every answer, so a break costs one question at most. | `trivium/index.html` |
| Rumble Karts | No pause, even alone against bots: Escape and Leave end the match at once. | the Escape key and `leaveToMenu` in `rumble-karts/index.html` |
