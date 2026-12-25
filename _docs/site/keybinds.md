# keybinds.js

`e63334287a3deaa3/keybinds.js` · [All notes](../../README.md)

rebindable controls shared by the keyboard Back Room games (2048, Backrooms 1v1–4v4, Boostball, Slither Snake,
Escapade, Gridpop, Hail Mary, Kartwheel, Melon Merge, Props vs Hunters, Quarry, Rumble Karts, Shell Crackers,
Slipstream, Spire, Stackfall, Starhop, Tumble Trials, Turbo Trail, Updraft, Battle Royale, Asteroid Run, Rampline,
Tidewick, Flickerwood, Geometry Run, Halfsky, Smash Dudes, and the Stormrig preview). Plain JavaScript, no
dependencies. Each game loads it with `<script src="../keybinds.js"></script>`, lists its actions in
`Keybinds.create({game, actions: [{id, label, keys: ['KeyW', 'ArrowUp']}]})` (keys are `e.code` names, so they're
physical keys on any layout; mouse buttons are `Mouse0`/`Mouse1`/`Mouse2` in games that pass `mouse: true`), checks
input with `KB.is(action, e.code)` and `KB.held(action, keys)` instead of comparing key codes, and opens the panel
from a Controls button with `KB.open()`. Changed keys are saved only in the player's browser, under localStorage
`keybinds:<game>` as `{v: 1, b: {action: [codes]}}` (only the actions that differ from the defaults; Reset to
defaults removes the entry), and never go to Firebase. Esc is never rebindable. Elements with `data-kb="action"`
show the current keys and update themselves. The panel takes each game's look from `--kb-*` CSS variables and the
game's own button classes; the comment at the top of the file lists the options. To add it to a game, do the same,
and keep text inputs (names, room codes, chat) returning before any key lookup. Touch controls don't go through key
codes: each game's touch buttons feed its input directly (in Shell Crackers, Quarry and Backrooms they hold actions
by id in `tAct`, which the game checks alongside `KB.held`), so they keep working whatever keys are bound, and the
Change keys / Controls buttons are hidden in the touch layout (`body.touch`).

**Spanish** (lang.js, when the page loads it): keybinds.js adds the panel's own words and common key and action
names once (guarded by `if (window.BackRoomLang)`), and builds its messages and aria-labels with the action and key
names in the page's language (a game's own dictionary supplies its action names); in English, or without lang.js,
every string is as before. A `data-kb` hint that joins several keys ("LEFT CLICK · E") is written key by key in the page's
language, unless the game's dictionary has the whole hint, which then wins. Hints are redrawn when the language changes. `KB.short(action)`
may be handed straight to `.map()` (Hail Mary does): a second argument that isn't a function is ignored.
