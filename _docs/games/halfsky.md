# Halfsky

`e63334287a3deaa3/halfsky/` · [All notes](../../README.md)

Halfsky (Back Room; archived on 10 Dec 2026 and brought back on 15 Dec 2026, a bit easier and with a cleaner look),
a two-lane auto-runner for one player where you steer two runners at once (Canvas 2D and Web Audio, no libraries, no
Firebase except stats.js). It is in the same genre as Geometry Run but plays differently: the screen is split at a
glowing horizon (the seam), with a **sun** rolling along the floor of a daytime lane below and a **moon** rolling
upside down along the roof of a night lane above (its gravity points up). They share one x position and speed, and
each has its own jump button: keys `moon` (W, ↑, I) and `sun` (S, ↓, K) through keybinds.js (`keybinds:halfsky`,
plus P pause, R restart, M sound), a click on the top or bottom half of the canvas, or on a touch screen a tap on
the top or bottom half (each finger is tracked, so two thumbs work at once; faint round markers behind the runners
show which half is which). Press to jump, hold to keep jumping on each landing. Crashing either runner restarts both
after 0.62 s with the music back at the top. Original art: round sun and moon balls (no squares, no faces), pink
**crystal** clusters as hazards, stone blocks with a lit top edge, teal **pads**, and **hanging crystals** that drop
from the seam (jumping into them is the danger, so the rule there is "don't jump"); each level has its own day and
night colours (`THEMES`).

**Controls (December 2026):** controllers go through [controls.js](../site/controls.md) (`PAD`): Y, LT, LB or up on the D-pad is the
moon; A, RT, RB or down is the sun; View restarts. A lane is held while any key, finger or button holds it (`laneHeld`).
The browser gives a controller's press no time stamp, so it counts from halfway through the last frame (`padT`). Leaving
the game right after a crash pauses too: the next attempt waits. The test is `_tests/controls/halfsky.mjs`.

**Code:** the first inline script is the rules module `HS` between `// ==CORE==` and `// ==/CORE==` (no DOM, no
clocks, no `Math.random`, so Node can load that slice): a fixed 240 steps a second; presses are time-stamped and
applied at the step they fall in. Units are lane units: each lane is `LH` = 6 high, the runner box `R` = 0.8,
gravity 56, a jump 2.29 high and 0.571 s long, a pad 4.3 high; 0.14 s of press buffering, 0.1 s of coyote time, a
block corner clipped by under 0.3 is stepped onto, and a runner over the lip of a gap still stands for 0.2 units
(`LIP`). Lanes hold blocks `b` (a negative `y` is a pillar standing in a gap), shards `s` (hurt box 0.4 × 0.5 inside
the 1-unit cell), gaps `g`, pads `p` and hanging crystals `r`.

**Levels** are generated from a seed (`HS.LEVELS`: First Light, Low Tide, Crosswind, Glasshouse, Meridian, Eclipse;
8 to 10.5 units a second, about 40 to 80 seconds) out of the patterns in `HS.P` (tiers 1 to 4): each level opens
with 16 units (about 2 s) of flat ground (`LEAD`), and each section starts with flat ground in both lanes (that spot
is a practice checkpoint), then a pattern in the sun lane, the moon lane, or both (`both`, how often both lanes are
busy at once, rises from 0 to 0.65), then 3 to 5 units of flat ground. A level's first `EASE` (4) sections use one
lane at a time, and its hardest tier comes in one step every 4 sections, so every level starts gently. Every
pattern, all six levels from the start and from every checkpoint, and Endless to 1,500 units were checked as
clearable with a headless solver (forward search over jump moments, one lane at a time, since the lanes never affect
each other); re-check after changing a pattern, the physics or a level's seed.

**Easier since December 2026:** the bigger forgiveness numbers above, the longer run-in, the one-lane opening
sections, the wider gaps between sections, a gentler Endless, and roomier versions of the tightest patterns
(`stair`, `ledge`, `pillars`, `tower`, `padGap`, `roofStep`). The levels' seeds and speeds are unchanged but their
layouts changed, so a saved best percent was set on the old layout. Measured with a bot that aims for the middle of
every jump's safe window with a 45 ms timing error (one lane at a time, so two-hand timing isn't counted): the
average share of a level reached went from 93/30/37/13/13/10 % to 97/71/60/47/55/35 % (First Light to Eclipse), the
narrowest tenth of jump windows from 204/92/113/108/75/100 ms to 229/129/142/154/183/158 ms, and the median Endless
run from 215 m to 494 m.

**Look (redrawn December 2026, drawing only; `drawSky`, `drawGround`, `drawBlock` and `drawRunner`):** two hill
layers a lane with mist between them, a sun with a halo sitting on the seam and a crescent moon, three clouds, few
stars, shaded ground and blocks with one lit edge (still no tile seams), a pool of light under each runner, a
shorter runner trail, a softer crash flash and shake, a thinner progress bar, flatter menu panels, and on short
screens (a phone held sideways) a compact menu that fits without scrolling. How to play opens at its first line there
(`openHelp` focuses "Got it" without scrolling to it).

**Endless** builds sections as you go (`endlessAt`: it starts at 7.5 units a second with one lane at a time for the
first 120 m; tier and speed rise with distance, tier 2 from 220 m, 3 from 520 m, 4 from 950 m, up to 11.5 units a
second) with a new seed each run; distance is shown in metres (1 unit = 1 m).

**Practice** (the switch on the menu) respawns at the last checkpoint passed and keeps the music playing; it records
nothing. **Saved** in localStorage `halfsky:save` as `{v: 1, best: [6 percents], clr: [6 flags], att: [6 attempt
counts], end: best Endless metres}` and `halfsky:mute`.

**Leaderboards** (stats.js, `data-game="halfsky"`): `levels` (levels cleared, `max`), `endless` (longest Endless
run, `max`) and `clears` (`add`); the Top-player badge uses `endless` with a floor of 300 m. Music is a four-chord
loop per level made in the page (kick, hat, bass, an arpeggio and a pad). Spanish is in `halfsky/es.js`; canvas
hints use `BackRoomLang.t`.

**Looks (December 2026):** 41 to win from its drops (15 runners, 10 trails, 8 skies, 8 bursts), drawn by
`halfsky/locker.js` on `../lockerkit.js` and `../look2d.js`; names and rarities in `../shop/catalog/halfsky.js`. It
hooks in through `HalfskyLooks.LOOK` in `index.html`. One runner look dresses both runners, warm by day and cool by
night, inside the box of the ball it replaces; a sky brings its own ground and block colours and leaves crystals,
pads and gaps as they are; nothing uses the crystals' pink or the pads' teal; a burst is over before the next
attempt starts. A test hook (`window.__hs`: `start`, `jumpTo`, `freeze`, `menu`, `run`) exists only when
`navigator.webdriver` is set.
