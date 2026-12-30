# Faults the tests found

[All notes](../../README.md) · [How the tests work](tests.md)

Worst first. A fault is fixed only when no open pull request covers that game; until then it waits here, and the game's test file names it under
`known`, so the tests still catch anything new. When it is fixed, its line comes out of both.

**Fix ready** at the end of a row: a fix is written, reviewed and tested, and waits for an owner's go-ahead, because it changes when saved
progress is written or how online play scores.

| Game | What a player sees | Where |
|---|---|---|
| 42 games with several scripts of their own | Only in a browser without the offline worker yet (a player who has never opened the home page, the Back Room or another page with `/offline.js`): for up to 4 hours after an update, a player who was there earlier can get the new page with an old script, and the game may not start (it happened to the eight football puzzles on 25 December 2026). ascoding11.com tells browsers to keep scripts for 4 hours, and pages not at all. With the worker, `sw.js` checks every script first. | Cloudflare's Browser Cache TTL, a setting outside this repo; or `?v=<date>` on a game's own scripts, raised with every change |
| Starhop (secret) | Close the page in a run and a new best is lost, though the game has already announced it. | `finalizeRun` in `starhop/index.html` only runs at the end and with Quit (**fix ready**) |
| Rimshot | Pass your best Shootout and leave before the minute is over (Menu or Restart in the pause card, or close the page): the new best is lost. | `sbest` is only saved in `shootoutOver` in `rimshot/index.html` (**fix ready**) |
| Deepword | Finish yesterday's dive in an old tab while today's is half done in another: today's is taken out of the save. Close that tab, and today's answers are gone. | `finishDive` in `deepword/index.html` deletes `deepword:today` whatever day it is from, and `answer` writes over it (**fix ready**) |
| WWII: Frontline | Fall after a checkpoint, press Quit on the death screen and then Continue: the fall never happened. The end shows 0 retries, the top grade is still there to be had, and the time since the checkpoint is gone. Try again counts it. | `keep` in `ironveil/js/mission.js` only runs at a checkpoint (**fix ready**) |
| Rumble Karts | A shot that lands just after the time is up still counts: the results first say that nobody scored, then that you win, and no win is counted. | `creditKill` in `rumble-karts/index.html` checks that the round is still on for Gun Game only (**fix ready**) |
| Patchwork Tower (archived) | Pass your best in the middle of a floor and go back to the Back Room or close the page: the new best is lost. | `saveBest` in `patchwork-tower/index.html` only runs at the end of a floor and of the game (**fix ready**) |
| Flickerwood | Pass your best, then leave from the pause or close the page before the glade is cleared or the game is over: the old best is back, though the bar already showed the new one. | `saveBest()` in `flickerwood/index.html` only runs on `clear` and `over` (**fix ready**) |
| Nearword and Warmer | Begin an Unlimited word, go and find the word of the day, then press Play unlimited on its end card: a new word opens, and the one you had begun is gone with all its guesses. The Unlimited button at the top keeps it. | The last button of the end card in `sem-data/sem.js` starts a new word (`start('free', null, true)`) whatever you come from (**fix ready**) |
| Tidewick (archived) | Pass your best score and close the page or go back in the middle of a game: the new best is lost. | `saveHi` in `tidewick/js/game.js` only runs at game over and at the ending (**fix ready**) |
| Stat Duel (archived) | Open the page again within about a second of a miss in the daily run, and the miss never happened: the same call is asked again. A best streak in Unlimited is lost if you leave before you miss. | `call` in `stat-duel/index.html` saves only after the wait, and `end` alone keeps the best (**fix ready**) |
| Powder Flip (admin preview) | Pass your best and leave the run in the pause, start again, or close the page: the new best score, distance or daily best is lost. | `finished` in `ski/js/game.js` only runs after a fall (**fix ready**) |
| Sloped | Pass your best, then leave with Quit or Restart in the pause, with R or by closing the page: the new best is lost, and a ball it opened too, though the game called it out. | `endRun` in `rollaway/index.html` is the only place that saves it |
| Sloped | Begin the Daily drop just before midnight and end it after: the distance counts as the best on the new day's course, which is another one. | `dailyBest` in `rollaway/index.html` asks for the day when the run ends |
| Thunderwake (admin preview) | Leave in the middle of a chapter, come back with Continue and finish it: the end page and the best time count only the part since you came back. Open an older chapter, and the save point of the newest one is gone: Continue starts it from the beginning. | `N.play` and `N.checkpoint` in `thunderwake/js/menu.js`: the save has one place for all chapters and no time played (Groundbreaker and Threeline: #1632) |
| Kartwheel (archived) | On a phone every race begins with a stall: the gas is always on with touch, also in the countdown, where the game punishes it. | `humanInput` in `kartwheel/index.html` |
| Hail Mary (archived) | On a phone there is no way to pause or leave a match. | `hail-mary/index.html`, `pauseGame` |
| Rumble Karts | No pause, even alone against bots: Escape and Leave end the match at once. | the Escape key and `leaveToMenu` in `rumble-karts/index.html` |
| Stormrig (admin preview) | Only looks: a man who gets up on a steep hill pops up as much as 9 cm in one picture, his hands up to 27. And in about one fall in twenty a foot or a knee flicks round to the other side as he begins to get up. | `fromRagdoll` and `_ragBlend` in `stormrig/js/chars.js`: the body falls on what stops him, a little under the hill you see, and each joint turns the short way from one pose to the other |
