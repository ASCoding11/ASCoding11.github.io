# gamechat.js

`e63334287a3deaa3/gamechat.js` · [All notes](../../README.md)

in-game party chat (Back Room). Every multiplayer game loads it with one line in its `<head>`
(`<script src="/e63334287a3deaa3/gamechat.js" defer></script>`): Shell Crackers, Rumble Karts, Slipstream,
Boostball, Slither Snake, Showdown, Backrooms 1v1–4v4, Chromaflage, Spire, Turbo Trail, Escapade, Updraft, Props vs
Hunters, Tumble Trials, Deepword, Puffer Party, Putt Putt and Smash Dudes. Patch Attack loads it only once the player
turns party chat on in that game (see its notes). It does nothing unless the game is open
inside a Back Room page whose Online panel offers `window.BackRoomChat` (the home page's game layer, the phone page,
or party.js's own layer) and the player is in a party with someone else; a game opened on its own shows nothing new.
Then the party chat shows as a small feed on the left (about a third of the way down; fewer lines on a short screen)
that fades after 9 seconds and never takes clicks, with a one-time hint when the game opens.

**T** opens a box to type in (Shell Crackers and Turbo Trail use **Enter** and Chromaflage **Y**, because T is one
of their keys: `data-key` on the script tag, by `e.code`), Enter sends, Esc, the × or a click outside closes it; on
a phone, the Chat button that `social.js` adds to the game's top bar opens the same box, so there's nothing new over
the game's own touch controls. Spire's script tag has `data-left="72"` so the feed sits right of its progress bar.
While the box is open the game is kept out of it: the keys and mouse buttons the game thinks are held get a keyup /
mouseup first; every key event stops in a capture listener on `window` (added after the game's own, so only
keybinds.js's capture listener, which only acts while its Controls panel is open, runs first), which leaves typing
working; pointer lock is let go and asked for again when the box closes (Enter and clicks are user gestures, so it
comes straight back), and the game's own `pointerlockchange` for that unlock is held back so it doesn't open its
pause menu; if the browser won't give the lock back, the game is then told the mouse is free and shows its own pause
or "click to play"; a see-through layer over the game catches clicks and taps. The key isn't taken while the player
types in one of the game's own fields, or when they've moved one of the game's actions onto it in the Controls panel
(read from `keybinds:<game>` in localStorage); the top-bar Chat button still works then. Everything goes through
`social.js` (encryption, block, mute, word filter, rate limit), so this file never touches Firebase and stores
nothing. The box and feed live in a shadow root, so the game's CSS and this file's CSS don't mix.
