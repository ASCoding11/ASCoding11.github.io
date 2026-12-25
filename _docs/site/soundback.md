# soundback.js

`e63334287a3deaa3/soundback.js` · [All notes](../../README.md)

Sound that comes back after a player leaves a game (answers a message, locks the phone, takes a call) and returns.
`gameshop.js`, the one file every game loads, fetches it, so a game needs no tag and no code of its own.

**Why:** on an iPhone, leaving puts a page's Web Audio in the state `interrupted`. Almost every game only woke a
`suspended` one (`if (ac.state === 'suspended') ac.resume()`), so it stayed silent until the page was opened again
(December 2026).

**What it does:**
- `interrupted` reads as `suspended`, so a game's own check works.
- Every AudioContext that makes a gain, an oscillator or a buffer source is known to it, also one made before this file
  arrived. On the way back (`visibilitychange`, `pageshow`), and again at every touch, click or key, one that isn't
  running is resumed: a phone may refuse until the player touches the page.
- One that says `running` while its clock stands still is suspended and resumed.
- A game that calls `suspend()` itself (a pause, a hidden tab) keeps its sound off until it calls `resume()`: the last
  thing the game asked for wins.

**New games:** still call `resume()` from the first tap, and stop music or loops in your own pause. Nothing else is needed.
Turning the sound off with the master gain (not `suspend()`) works too.
