# controls.js

`e63334287a3deaa3/controls.js` · `_tests/controls.mjs` · [All notes](../../README.md)

Controllers, and keys that never stick, for the Back Room games. A game opts in: it loads `../controls.js` before its own script and
calls `Controls.pad({...})` (the comment at the top of the file lists every option) and `Controls.letGo(fn)`. Keys and mouse buttons the
player can change stay in [keybinds.js](keybinds.md). Nothing is saved and nothing goes to Firebase.

**Games that use it** (one pull request each, since December 2026): Shell Crackers, Blockstorm, Backrooms 1v1, Sky Duel, Bed Battles, Tumble Trials, Updraft, Turbo Trail, Spire, Props vs Hunters, Escapade, Slipstream, Sumo Duel, Tank Duel, Smash Dudes, Lokop, Blitzline, Fastbreak, Glidepuck, Rimshot, Sandspike, Putt Putt, Golf Tour, Pitchside, Asteroid Run, Sloped, Rampline, Flip Rider, Geometry Run, Slither Snake, Halfsky, Dark Splash, Backrooms Escape, Stringwatch, Long Hunt, Chromaflage, Flood Crew, Leaf Sweep, Tower Defense.
Games with their own older controller code: Boostball.

**Controllers.** `playing()` decides what the controller does: play the game, or move through the menu.

- Playing: the left stick, the right stick and the buttons feed the same places as the game's touch controls, so a game needs no second set of
  rules. A stick rests within 0.17 of the middle without counting (worn sticks never rest at 0) and is full from 0.94. The right stick starts soft.
- `PAD.poll()` belongs at the top of the game's frame, before its step: a press then counts in that very frame. Without it the shared loop reads
  the controller after the game has drawn, one frame late.
- Menus: every button that can be seen and is on top can be reached with the D-pad or the left stick. A presses it, B goes back to the game from a pause menu, or else sends Esc (or runs `back`),
  left and right set a slider or a list, the right stick scrolls, and so do up and down in a long text. A menu that draws itself again keeps your place. The first press after picking the controller up only shows where you are. When a window opens on top, the first A only shows where you are in it: a button hidden underneath is never pressed.
  When play ends in a menu, A counts again after a quarter of a second, so mashing it at the end of a run doesn't press a button you never saw.
- `PAD.on` is true while the controller is what the player is using. A key, a click or a finger ends that. A game that waits for the mouse to be
  caught (pointer lock) has to let `PAD.on` through as it does for touch: a browser never catches the mouse for a controller.
- A trigger as a slider: `PAD.value('rt')` is 0 to 1 (Slipstream's throttle).
- Buttons that change with the moment (Blitzline's A snaps, throws, stiff-arms or switches): leave `buttons` out, read `PAD.me` after `PAD.poll()`
  (sticks, `is` held, `hit` pressed, `up` let go; null unless the controller is playing), and give the words for the list in `words`. `table` is a selector for help cells written with Xbox names; they get the player's own.
- Two players at one screen: give `players: () => 2` (or 1 while one plays alone) and read `PAD.seat[0]` and `PAD.seat[1]` after `PAD.poll()`: the
  stick, what is held (`is`), what was just pressed (`hit`) and `name(btn)` for that player's own controller. Pulling out either one pauses.
- Unplugging it, or an empty battery, calls the game's `pause`, but only if the controller was what the player was using.
- Names follow the controller's own print: Xbox, PlayStation (✕ ○ □ △, L1, R2) or Nintendo (where A and B sit the other way round). Put an empty
  `<div data-pad-list hidden></div>` in the pause menu (also one the game writes when it opens) and it is filled with the buttons and what they do, while a controller is in use. An
  element with `data-pad-key="lb"` shows that one button's name, for a hint in the game itself. One with `data-pad-name="a"` (or `"stick"`) shows its own
  text, the key, until a controller is in use, and that button's name while it is.

**Keys that never stick.** `Controls.letGo(fn)` runs `fn` when the page loses the keyboard, and when Cmd is let go: on a Mac the letter of a
shortcut (Cmd+W, Cmd+D) never says it came up, so until then the player kept running by themselves until they pressed that key again.

**Touch.** Each game keeps its own touch buttons. What they all have to do is in the test below. A thumb that lands beside the stick has to
count: give the stick a bigger, invisible `::before` (Shell Crackers has 26 px). A stick that appears where the thumb lands (Smash Dudes) needs
none; its test says `float: true`. Two arrows side by side (Asteroid Run) go through `Controls.pair(left, right, fn)`: one thumb slides from one to
the other without lifting, and `fn` gets -1, 0 or 1. It returns a function that lets go of both.

**WASD** anywhere on the page is shown with the letters of the player's own keyboard (ZQSD on a French one), where the browser tells them
(Chrome and Edge). The keys themselves already go by their place, not their letter.

## The test

```
node _tests/controls.mjs                    every game in _tests/controls/
node _tests/controls.mjs shell-crackers     only this one     --only=keys|pad|touch|own   --size=computer|phone|sideways
node _tests/controls.mjs shell-crackers --prove       breaks the controls on purpose: the test has to notice
```

It runs on the same page clock as [the other tests](tests.md), with a made-up controller (`_tests/lib/pad.js`), real fingers, and a notch and home bar.
For each game it checks:

- **keys**: a key moves you; nobody keeps running after another tab or a Cmd shortcut; the same keys work on another keyboard layout.
- **press to action**: how many frames from the press until the game does it, for keys, mouse, fingers and controller. 1 is the very next frame.
- **controller**: reaching Play with the D-pad, a worn stick, moving, looking, every button, pause and back, unplugging, button names.
- **two controllers** (games with `two` in their file): each moves and presses only its own player, and pulling out either one pauses.
- **thumbs**, upright and sideways: controls clear of the notch and home bar, at least 40 px, not on top of each other; a thumb beside the stick or
  far off it still steers; moving, turning and pressing at once; the page never scrolls or zooms.

To add a game, copy `_tests/controls/shell-crackers.mjs`; what each line means is at the top of `_tests/lib/controls.mjs`. What it can't see: a real
controller, a real thumb, and Safari itself.
