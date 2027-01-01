# Swaphop

`e63334287a3deaa3/swaphop/` · [All notes](../../README.md)

Swaphop (Back Room, open to everyone since January 2027): a short, single-player Roblox-style obby (December 2026, the
first game made with the `new-game` skill): six stages in one course, about 45 seconds for a clean run. Its card is in
the Parkour section, its own address is ascoding11.com/swaphop and its public page is `play/swaphop/`. The preview gate
is still at the top of `index.html`, switched off: setting `window.SH_PREVIEW` to true closes the game again to anyone
without the `swaphop:preview` flag.

**Every jump swaps the orange and blue blocks**, so only one colour is solid at a time; green pads are checkpoints
and always start you with orange solid. Orange blocks carry a triangle and blue ones a dot, so the colours never
have to be told apart. The look is blocky on purpose: plain boxes with studs, and MotionKit's `blocks` body for the
runner.

- `core.js` is the course and the movement (fixed 120 steps a second, nothing drawn): `BLOCKS`, and `ROUTE`, the way
  through that the test bot follows. `game.js` draws, plays sounds and reads the controls. three.js r187 from
  `/lib/three/`; it uses the r128 layer, so block colours go through `tone()` but the sky and fog don't.
- **Menus and the clock:** Esc, hiding the page, or losing the mouse opens the pause menu and stops the clock. Once the
  finish is touched (`S.won`) keys and `pause()` do nothing until the win card shows, or Esc then Start over could save
  a false best time. `held` makes a Space still held from the last jump not press the win card's button.
- **Spanish:** `es.js` beside the page for its fixed words, and `tr()` in `game.js` for words put together as you play.
  The title has `data-noi18n`, or it gets translated.
- **Site scripts:** `stats.js` counts plays and has `data-board="off"`: there is no leaderboard, so a best time is never
  sent anywhere. `gameshop.js` is the same tag every game with a card has; Swaphop has no looks of its own to sell.
- **Pictures:** `preview.jpg` and its WebP copies, and the phone thumbnail, are screenshots of real play.
- **Storage:** this browser only: `swaphop:best` (seconds) and `swaphop:mute`. The game itself uses no Firebase.
- **Tests:** `node e63334287a3deaa3/swaphop/tests/course.mjs` (a bot finishes the course from 24 starting moments;
  run it after any change to the course or the jump) and, with the repo served on port 8962,
  `node e63334287a3deaa3/swaphop/tests/page.cjs` (keys, touch, menus, saved time, phone layouts,
  playing signed out). `node _tests/run.mjs swaphop` runs the site's own set for it (rules, finish, pause, sound, Spanish).
