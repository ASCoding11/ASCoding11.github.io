# Slither Snake

`e63334287a3deaa3/coil/` · [All notes](../../README.md)

**Leaving the app on a phone (December 2026):** in solo play, going out of the app opens the pause menu, so a call never costs
a game. Online play never pauses.

**The best length** is kept at a crash, and also when a snake is left before it crashes: Leave, the tab hidden or the page
closed (`keepEarly`). The saved best is read again before a new one is written, so a second open tab can't lower it. "New best!" on the end card compares with the best from before the run (`run.was`).

Slither Snake (formerly Coil; Back Room), a snake arena (one canvas, rooms under `rooms/cl-…`, which since 20 Nov
2026 go through the game relay (`../netrelay.js`, see below) and fall back to the Firebase Realtime Database if its
address is blanked, public arenas `cl-pub-1…6`, same project and rules as Rumble Karts; invite links `#cl-<code>`).
Rooms hold 10 people and the host (whoever has been in the room longest) runs bots to fill the arena to 12, sending
them in its own node (`bh` positions, `bs` skins, names and bodies). A party launch (party.js's room `p` + 6
characters, `isPartyRoom`) is people only: there the host runs no bots (`wantBots` gives 0), so a party of one has
the arena to itself. Each browser judges only its own snakes' deaths, and a `die` event counts only from the page that
plays that snake. The body strings (`s`, `bs`) are most of a node and only matter to somebody who hasn't watched the
snake come past, so they go out twice a second and whenever a snake is new, dies or changes; heads go out 10 times a
second. A page that is itself cut off (no signal, or the phone locked) can tell: `Net.ok` is
the send time of its last write the server answered, and everyone else is judged as of then (`Net.asOf`), so it
doesn't take the others for gone, and after more than 8 s away it comes back as the
newest one (a new `j`), so the bots stay with whoever runs them now. The host also clears events that are over 20 s
old, left by somebody who closed the page. The game loop runs from animation frames; when
they stall (the tab is hidden) a 250 ms timer steps the world in 50 ms slices so a hidden host's bots keep moving
for everyone (its own snake stays put, as before; browsers run the timer about once a second in a hidden tab, so the
bots then reach others once a second, smoothed by netsmooth.js).

**Turkey Week** (`../events.js`, November 15 to 26, 2026): food is drawn as corn kernels and cranberries (`tkFood`,
two small sprites) and every snake wears a pilgrim hat seen from above (`tkHat`). Where the food is, its value and
everything sent to the room are unchanged. The game reads the one Turkey Week switch on the Back Room page (see
`events.js` below) once, when it loads; it has no button of its own.

**Wardrobe (November 2026, captains only for now):** 99 looks, drawn in code by `wardrobe.js` beside the page: 29
colours (16 solid, 5 neon, 7 two-colour gradients, a rainbow and a flowing rainbow), 11 animal patterns, 21 design
patterns and 22 object snakes (one pattern is worn at a time, and the ones marked "your colour" use the chosen
colour), 13 heads (the second wave in late November 2026 added the sports, pirate, suit and robot ones: tennis ball,
jersey stripes, racing checker, medal ribbon, pinstripe, necktie, LED strip, basketball and football patterns;
tennis balls, rope and anchors, robot segments, cable and gold chain snakes; eye patch, tricorn, fedora, bandana,
sweatband, bow tie and robot visor heads; a dark pattern such as pinstripe keeps a pale halo and ring so the snake
stays easy to see), a sparkle trail and candy or coin death bursts; their names and numbers are Slither Snake's
items in `../cosmetics.js`. Nothing about it is on the page or read from storage unless `wardrobeOn()` says this
player may: `COIL_PUBLIC` (the one line that opens it to everyone), a captain (`../captains.js`), or `?wardrobe=1`
on localhost or in an automated browser. A captain gets a Wardrobe button under the skin picker and wears everything
free; the look is saved in this browser as `coil:look` and sent to the room as `lk` in the player's own node, a
short string of slot letters and item numbers (`c` colour, `a`/`d`/`o` animal, design or object pattern, `h` head,
`t` trail, `b` burst; for example `c19.d7.h4`), sent only while something is worn. `lookOf` accepts only that shape
(at most 27 characters); an unknown item number draws as nothing, older pages ignore `lk` and draw the player's
skin, and the skin index `sk` is still sent as before. `wardrobe.js` is fetched only when the Wardrobe is open to
this player or a snake in the room wears something, so for everyone else the page draws exactly as before. A look is
drawing only: the same segments, radius, speed and hit area as every snake. The body keeps the same number of
drawImage calls as the plain one (the shadow and outline disc every other segment, one ball per segment, the head,
and one overlay tile every other segment in place of the sheen dot; patterns that follow the body turn their tile
with one setTransform each), hats are one cached sprite, and every pattern keeps a bright halo and outline round the
body so it never melts into the floor. Bots still wear the plain skins. It has Spanish: its words and the Wardrobe's
are in `coil/es.js` (lang.js), with a Language switch on the menu and the pause screen; bot names, and Wardrobe item
names from cosmetics.js, stay as they are. A practice player with no name is "You" in the player's language; an
online one is sent as "Guest" in English, since other players see it.

**Phones:** `setTouch()` puts `touch` on `#app` (at once with a coarse pointer, else on the first touch); every phone
rule in the styles hangs on it, so the computer page never changes. The pause button (`#pauseBtn`, 44 px, above the
sound button) calls the same `openPause()` as Esc: Practice freezes, an online arena keeps going. It answers on
pointerdown, like Boost, because a phone sends no click while the other thumb is steering. In play the hint says
"Drag to steer" instead of the mouse one, How to play lists only what a phone can do, and `setMsg` scrolls its message
into view when it is below the screen. Sideways, the result card is packed so its title and buttons both fit.

**Controls (December 2026):** controllers go through [controls.js](../site/controls.md) (`PAD`): the left stick points the
snake, A or a trigger boosts, the D-pad turns. When the turn keys are let go the snake goes straight on; it used to swing back
to where the mouse pointer happened to be (`input.kb`). Losing the keyboard lets go of every key and pauses practice; online
never pauses. On a phone the newest finger on the arena steers, and when it lifts the one before it goes on (`fingers`). The
test is `_tests/controls/coil.mjs`.

**The notch:** `--nl` and `--nr` on `#app` are how much further in things sit beside it (0 without one). Anything placed from
the left or right edge adds them.

**Loudness on a phone (December 2026):** `LOUD`, the master gain, is 1.5 on a touch screen and .8 on a computer. The game has a sound
button but no volume slider. Add new sounds at the levels in `sfx()`, or they will be too loud on phones.
