# Smooshery

`e63334287a3deaa3/smooshery/` · [All notes](../../README.md)

Smooshery (Back Room, Puzzles section), a single-player combining puzzle made of modelling clay. You start with water, fire,
dirt and wind, smoosh two things together, and if they go together they become something new. 203 things, 711 pairs that work.
Made for an owner's ask for a game like Little Alchemy "with the merge aspect mainly" (January 2027). The name, things, pairs,
pictures and words are its own: nothing is copied from that game. Plain page and canvas, no three.js, no Firebase except stats.js,
no ads. Melon Merge is the other merging game here, but that one is about dropping fruit, so they share nothing.

- **Files:** `things.js` (the things and their pairs, `window.SMOOSH`), `art.js` (draws every clay picture in code, `window.CLAY`),
  `fx.js` (the smoosh, the crumbs and the sounds), `game.js` (table, shelf, hints, book, saving) and `es.js` (its Spanish; it has to
  load after `../keybinds.js`, or the thing called Fire shows that file's word for shooting).
- **How it plays:** drag one thing onto another, or tap one and then the other, on the shelf or the table. Two of the same can work.
  Double tap a thing on the table to copy it; drag it back to the shelf to put it away. A tick on a thing means it can't make
  anything new, and pairs already tried fade while one is held. No clock and no losing. Milestones at 25, 50, 100 and 150, and an
  end when everything is made.
- **Wanted card and hints:** the card names one thing that can be made right now, with a riddle. Hints start at 3, and one more
  comes every minute of play up to 5 (time away from the page never counts). Making the wanted thing gives one back.
- **Saved data** is one key in this browser, `smooshery:v1`, plus `smooshery:mute`. JSON: `f` things found, `m` pairs made, `b` the
  last 4,000 pairs that made nothing, `h` hints, `t` time towards the next hint, `w` the wanted thing, `c` how far the opening tips
  got, `s` the shelf's order, `o` the table (up to 40 things). Things are saved as their **position in the list in `things.js`**, so
  never reorder or remove one: new things go at the end. A pair that made nothing before and has a recipe now opens again on load. A
  save that can't be read starts fresh. Progress isn't saved to the account yet.
- **Adding things:** put it at the end of `things.js` with its group, its line and its pairs, draw it in `art.js`, add its name and
  line to `es.js`, and run the list test, which fails for anything that can't be reached, drawn or read in Spanish. Change "203" in
  the card, its Spanish, `play/games.json` and here.
- **Stats:** it sends `max('found', <things found>)` and nothing else. The stats tag has `data-board="off"`, so there is no
  Leaderboard button: the game isn't in `leaderboard.js`, and a board where everyone can end on 203 would say little.
- **Tests:** from the game's folder, `node tests/things.test.js` (`-v` lists the things with one pair and those that make nothing),
  and with the repo served on 8962, `node tests/play.test.js <folder for screenshots>`, which plays it in a real browser at desktop
  and phone sizes. In a test browser `window.__smoosh` reaches the game's insides.
