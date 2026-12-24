# netsmooth.js

`e63334287a3deaa3/netsmooth.js` · [All notes](../../README.md)

smooth movement for other players in the online games. Updates over school Wi-Fi and Firebase arrive late and in
bursts, so a game that moves someone to their newest update makes them lurch and stall, and one that shows them a
fixed time in the past freezes them whenever an update is later than that. Each remote player gets a
`NetSmooth.lag()`, which measures how late their updates really arrive and shows them just far enough in the past
that the next one is almost always already here (about a tenth of a second on good Wi-Fi, more on bad, never more
than 0.45 s), easing that delay so the timeline never jumps; `NetSmooth.sample()` draws them between the two updates
around that moment and carries them on for up to 0.3 s if an update is late. Used by Shell Crackers, Backrooms
1v1–4v4, Hail Mary, Slither Snake, Quarry, Chromaflage, Props vs Hunters, Spire, Turbo Trail, Escapade, Updraft,
Battle Royale, Blockstorm, Tower Defense (teammates' pointers), Sky Duel, Putt Putt and Smash Dudes. Kartwheel,
Slipstream, Boostball, Rumble Karts and Tumble Trials keep their own approach: cars, karts and racers are projected
forward to the present from their speed, which matters more there than perfectly even motion. Settings were tuned
with a simulation of good, school and bad Wi-Fi: compared with chasing the newest update, other players stall about
a fifth as often and almost never lurch, for roughly a tenth of a second more delay.

**Hiccups (16 December 2026):** `Lag.note()` counts updates that land together (within 4 ms of the one before) as
one late delivery, not one each: only the first says how stale the picture had got. Before, a single hiccup (a
second with nothing, then thirty updates at once) put enough late updates in the list to push the delay to its 450
ms limit for the next few seconds in every game that uses this file. Simulated at 16 and 30 updates a second: with
two hiccups in a minute, others were shown more than 250 ms in the past for about 6 s and now for none (mean delay
143 to 111 ms at 16 a second, 119 to 82 at 30); on a steady connection nothing changes; where updates always arrive
in clumps the delay settles a little higher (246 to 263 ms at 16 a second) and the picture runs out of updates far
less often (0.87 s a minute to 0.18 s).
