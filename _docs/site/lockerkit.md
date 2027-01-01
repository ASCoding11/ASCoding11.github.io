# lockerkit.js

`e63334287a3deaa3/lockerkit.js` · [All notes](../../README.md)

the shared Locker for a game's looks (`BackRoomLockerKit.create({...})`; first used by Agent 00X). It does who may
see it, what is owned and worn, looks earned by playing, the short checked string for online play, two-step buying
and the Locker screen with its turning preview; the game's own `locker.js` says what the looks are and draws them.
The header of the file is the full contract. Load `captains.js` in the `<head>`, then the game's
`shop/catalog/<game>.js`, `lockerkit.js` and `locker.js`. Looks are numbered from 1 in the catalogue's order (so add
new ones at the end of the last run or saved looks change). Looks earned by playing (`earned:`) are numbered from 61
and are not in the catalogue. Agent 00X, Starving Trials and Grand Burglary no longer have any (December 2026): theirs
moved into the catalogue as a second row for the slot, starting at 61, so nobody's saved look changed; Frontline,
Warzone, Ironwing, Wet Paint and the idle games did the same with their own code. One line opens a game's shop:
`live: true` in its catalogue file (then `server-data.js`).

**The lighter way to load it (use this for a new one):** put `data-looks="../lookfx.js locker.js"` and
`data-locker="#theButton"` on the game's `gameshop.js` tag. `gameshop.js` then fetches the catalogue file,
`lockerkit.js` and those files itself, only for someone who may see a Locker, so the game opens no slower for anyone
else; the game keeps a small `LOOK` object of empty hooks that `locker.js` fills in. Sloped, Geometry Run, Putt
Putt, Halfsky, Glidepuck, Scribble Live, Leaf Sweep, Tank Duel, Sumo Duel, Flip Rider, Lokop, Smash Dudes, Rimshot,
Sandspike, Fastbreak, Blitzline, Pitchside, Stringwatch, Backrooms Escape, Flood Crew, Bed Battles, Dark Splash,
Golf Tour, Long Hunt, Mainstream, Nearword, Thereabouts, Yardstick, Poopdle, Hunch, Hotspot, Forkful, Sudoku,
Trivium and Deepword work this way.
