# events.js

`e63334287a3deaa3/events.js` · [All notes](../../README.md)

short in-game events, loaded by the games that take part (before their own script, like `autores.js`). It answers
two questions so the games agree: is the event running (by the viewer's own clock), and has this browser switched it
off.

**Turkey Week** runs November 15 to 26 (Thanksgiving Day), 2026 (`TURKEY_FROM`, `TURKEY_TO` at the top of the file;
change those to move or repeat it). Taking part: Shell Crackers, Rumble Karts, Melon Merge, Slither Snake,
Boostball, Props vs Hunters, Battle Royale, Backrooms, Tumble Trials, Chromaflage, Slipstream and Trivium; each
game's own entry says what it draws. Hunch, Quartets, Crosslet and Poopdle don't load the file: they only have their
own puzzle for November 26. `BackRoomEvents.turkey.live()` / `.on()` / `.set(true|false)`; `.hat(THREE)` is a
pilgrim hat geometry with vertex colours shared by the 3D games.

**There is one on/off switch for all the games, and it is outside them**: an empty
`<button type="button" data-turkey-switch hidden>` at the end of the Back Room page's `<header>` (which the home
page's `reveal()` copies, loading `events.js` after it) and in the phone page's header (in a `.tkrow` line of its
own, so the panels other scripts put under the header come after it). `events.js` fills in every such button it
finds when it loads (`.wire(el)` does the same for one added later): a small pill with a slider, "Turkey Week is on"
or "off", and the last day; it is hidden outside the event, a click flips the setting, and it follows a change made
in another tab. Its styles are added by `events.js` (`TK_CSS`) from the page's own colour variables, so it suits the
light Back Room page and the dark phone page. The setting is localStorage `event:turkey:off`, shared by every game.
The games have no Turkey Week button of their own (they did at first): each reads `.on()` once, when it loads, so a
game that is already open keeps the look it started with until it is opened again, never half of each (a game
brought back by the browser's Back or Forward button reloads if the setting changed meanwhile). A new game taking
part should do the same: read it once into a constant and add no button. Outside those dates the games look exactly
as before and the switch is hidden. Nothing is stored online or sent to other players. Testing: `?event=turkey` in
the address of a game or of a page with the switch runs it on any day, `?event=none` hides it.
