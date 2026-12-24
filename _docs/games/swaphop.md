# Swaphop

`e63334287a3deaa3/swaphop/` · [All notes](../../README.md)

Swaphop (working title; **preview, admin page only**: `window.SH_PREVIEW` at the top of its `index.html` sends
anyone without the `swaphop:preview` flag, which the admin page's "Swaphop (preview)" card sets, back to the Back
Room before anything loads; localhost always opens it. While it is a preview it has no Back Room card, phone row,
typed address, shop, Spanish or What's new entry). A short, single-player Roblox-style obby (December 2026, the
first game made with the `new-game` skill): six stages in one course, about 45 seconds for a clean run.

**Every jump swaps the orange and blue blocks**, so only one colour is solid at a time; green pads are checkpoints
and always start you with orange solid. Orange blocks carry a triangle and blue ones a dot, so the colours never
have to be told apart. The look is blocky on purpose: plain boxes with studs, and MotionKit's `blocks` body for the
runner.

- `core.js` is the course and the movement (fixed 120 steps a second, nothing drawn): `BLOCKS`, and `ROUTE`, the way
  through that the test bot follows. `game.js` draws, plays sounds and reads the controls. three.js r187 from
  `/lib/three/`; it uses the r128 layer, so block colours go through `tone()` but the sky and fog don't.
- **Storage:** this browser only: `swaphop:best` (seconds) and `swaphop:mute`. No Firebase.
- **Tests:** `node e63334287a3deaa3/swaphop/tests/course.mjs` (a bot finishes the course from 24 starting moments;
  run it after any change to the course or the jump) and, with the repo served on port 8962,
  `node e63334287a3deaa3/swaphop/tests/page.cjs` (keys, touch, menus, saved time, phone layouts, the preview gate).
