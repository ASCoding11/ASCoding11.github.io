# Faults the tests found

[All notes](../../README.md) · [How the tests work](tests.md)

Worst first. A fault is fixed only when no open pull request covers that game; until then it waits here, and the game's test file names it under
`known`, so the tests still catch anything new. When it is fixed, its line comes out of both.

| Game | What a player sees | Where |
|---|---|---|
| 42 games with several scripts of their own | For up to 4 hours after an update, a player who was there earlier can get the new page with an old script, and the game may not start (it happened to the eight football puzzles on 25 December 2026). ascoding11.com tells browsers to keep scripts for 4 hours, and pages not at all. | Cloudflare's Browser Cache TTL, a setting outside this repo; or `?v=<date>` on a game's own scripts, raised with every change |
| Groundbreaker, Threeline | Leave in the middle of a chapter, come back with Continue and finish it: the end page and the best time count only the part since you came back, and that false best time stays. | `N.time` in `js/menu.js` of both is kept in the page, never in the save (`N.checkpoint`, `N.play`) |
| Puffer Party | Alone against bots, the fuse burns on while How to play is open, and there is no other pause. | `openHelp` in `puffer-party/index.html` (#1343 is open for this game) |
| Lokop | Against the bot, open How to play with "?" and close it with Escape or P: the duel stays frozen and nothing says it is paused. P and then Resume gets it going; "Got it" works. | `closeHelp` in `lunge-line/index.html` doesn't clear `G.paused`, as the `helpClose` button does (#1343 is open) |
| Thunderwake (admin preview) | Leave in the middle of a chapter, come back with Continue and finish it: the end page and the best time count only the part since you came back. Open an older chapter, and the save point of the newest one is gone: Continue starts it from the beginning. | `N.play` and `N.checkpoint` in `thunderwake/js/menu.js`: the save has one place for all chapters and no time played (Groundbreaker and Threeline: #1632) |
| Deepword | Practice can't be paused on a phone, so the air runs out while you are away from the game. | the Escape key in `deepword/index.html` (#1157 and #1343 are open for this game) |
| Kartwheel (archived) | On a phone every race begins with a stall: the gas is always on with touch, also in the countdown, where the game punishes it. | `humanInput` in `kartwheel/index.html` |
| Hail Mary (archived) | On a phone there is no way to pause or leave a match. | `hail-mary/index.html`, `pauseGame` |
| Trivium | No pause when you play alone: the seconds for a question run on. It waits after every answer, so a break costs one question at most. | `trivium/index.html` |
| Rumble Karts | No pause, even alone against bots: Escape and Leave end the match at once. | the Escape key and `leaveToMenu` in `rumble-karts/index.html` |
| Rampline | In the track builder, the first Undo after a change of look (Summer, Snow, Desert) does nothing, and the next one takes the last piece away. | `edPush`, `edUndo` and `edRedo` in `rampline/index.html` keep only the pieces, not the look (#1343 is open) |
