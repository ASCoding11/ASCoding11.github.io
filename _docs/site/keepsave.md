# keepsave.js

`e63334287a3deaa3/keepsave.js` · [All notes](../../README.md)

A game left open in an older tab never wipes what a newer one saved. Games read their save once, keep it in memory and write the whole
thing back, so an old tab that was only closed used to put its old copy over everything a newer tab had earned.

- **The tab the player used last is the only one that saves.** Its id, and when it last saved, are in localStorage
  `backroom:tab:<how the game's keys start>`. The guard wraps
  `localStorage.setItem` and `removeItem`: from any other tab, writes to that game's own keys do nothing.
- **Coming back to an older tab** (it is shown, focused, clicked or a key is pressed) opens it again from the newer save, if anything of the
  game's was saved elsewhere since it last read it. If nothing was, it carries straight on, and what it
  tried to save in the meantime goes in after all.
- **Two saves are never mixed.** That was tried first, with a rule for every field, and got medals, checkpoints and prices wrong.
- **In the background** a game also never writes over something another page put there, such as an account's saves coming in on the Back Room.
- **A game inside the Back Room's page** is only opened again because of another tab of that game, never because of what the page around it stores: a party
  puts a player's own name back while the match runs. Names on their own never count, in any tab.
- **What it costs:** opening the same game in a second tab, saving there and going back in the middle of an online match reloads that match's tab, and a
  run left unfinished in the old tab ends unless the game saves runs. Leaf Sweep opens on the story played last.
- **Loaded by** `stats.js`, so not in a page without it (a preview, an archived game). Flood Crew and Quizstream load it themselves. It comes in after the
  game has read its save, so a tab where another one saved in between opens again once.
- **A game that puts something back as the page closes** can't count on it from an old tab. Dark Splash notes what is packed for a run in
  `hushpools:packed`, and gives it back the next time it opens.
- **A new game** gets a line in `OWN`: its folder, and how the names of its storage keys start. Only keys that start that way are guarded.
  Two folders with one save (Warzone and Ironveil) get the same start, and count as one game.
- **When a save doesn't go through** the same file says so, once for each page, at the top of the screen: "Your progress isn't being saved: this
  browser's storage is full" (or "is blocking storage"). It works in every game that loads the file, not only those in `OWN`. It looks again 1.5 s
  after a failed write, so a game that makes room and tries again shows nothing, and it leaves out extras a game does without (ghosts, caches,
  replays, backup copies, `EXTRA`) and what the
  site's own scripts keep (`SITE`): only a game's own save counts. A new shared script that stores something gets its name in `SITE`. The game still gets the error, as before.
- The tycoons have their own version (`oneTab` in `tycoon.js`).
- Where storage is blocked, or too full to note which tab is in use, every tab saves as it did before.

Tests: `_tests/keepsave.test.js`.
