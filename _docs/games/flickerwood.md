# Flickerwood

`e63334287a3deaa3/flickerwood/` · [All notes](../../README.md)

Flickerwood (Back Room; archived on 10 Dec 2026, folder kept), an 8-bit maze chase for one player (one file, one
canvas, Web Audio, no libraries, no Firebase except stats.js). Glim, a firefly, gathers every speck of pollen in a
moonlit hedge maze (a glade) while four night critters come out of the hollow stump in the middle and chase its
light. It is our own take on the maze-chase genre: the name, theme, characters, mazes, art, sounds, words and
numbers are all ours, and only the genre's ideas are used.

**The four critters** never find a path: at the middle of every tile each one picks the open way (never straight
back) whose next tile is nearest, in a straight line, to the tile it wants (`target()`), and all of its character is
in that tile. Swoop the bat wants Glim's tile; Gulp the frog wants the tile 3 ahead of the way Glim faces (`AHEAD`);
Tangle the spider wants the point on the far side of Glim from Swoop (twice Glim's tile minus Swoop's); Dither the
moth wants Glim while more than 5 tiles away (`NEAR`) and its own corner once closer. They take turns at two moods
on a clock: **roost** (each heads for its own corner: Swoop top right, Gulp top left, Tangle bottom right, Dither
bottom left) and **hunt**; every time the mood changes they all turn straight round, which is the tell. Glim is
faster than they are in an empty corridor and a little slower while eating, turns can be pressed early and are
remembered until the next gap, a turn started up to 4 pixels before the middle of a tile cuts the corner and gains
those pixels (`CUT`; up to 3 pixels late it is still taken, `LATE`), and a reverse is taken anywhere. A
**moonbloom** (four a glade) dazzles the critters: they turn round, go pale, slow to 60% and mostly run away, and
touching one sends it home as a puff of dust for 100, 250, 500 then 1000 (`CATCH`); they flicker for the last 2
seconds, and a caught one rests 1.2 s in the stump and comes back out as itself.

**Tunnels** at the edges (`~` tiles) wrap round and slow critters to 55%. A **find** (dewdrop, acorn, clover,
toadstool, bluebell, feather, snail shell, moonstone, one kind a glade) shows under the stump for 9 s when 35% and
again when 70% of the glade is eaten, worth 200 plus 100 a glade up to 1000. Our own twists: **Dash** (0.32 s at 2.1
times speed, then 6 s to recharge, shown as a meter) and the **chain** (each speck eaten within 1 s of the last
carries it on; every 12 raises the multiplier on specks, up to 5 times). Specks are 5, moonblooms 30, clearing a
glade 100 times its number up to 1000 plus 300 if no life was lost in it; 3 lives, one more at 6,000 and every
15,000 after, 5 at most.

**Rules** live between `// ==RULES==` and `// ==END RULES==`: no page, clock, sound or `Math.random` in there, so
the same seed and presses always give the same game (`create(seed)`, `startGame(g)`, `step(g, 1/120)`, `turn(g, d)`
with d 0 right, 1 down, 2 left, 3 up, and `dash(g)`; what should be heard or shown goes into `g.ev` as words, and
eaten tiles into `g.gone`). Positions in the rules are maze pixels; the page adds the score bar above. Glim and the
critters are a tile, a direction and how far along it they are (`c, r, dir, off`), so they can never leave a path;
they touch when both gaps are under 7 pixels (`HIT`, smaller than the sprites).

**Glades** are the five `MAZES` at the top of the rules, drawn by hand as 23 rows of 21 letters (12-pixel tiles):
`#` hedge, `.` pollen, `o` moonbloom, `-` path, `~` tunnel, `HHH` the stump with `G` its gate above the middle, `P`
Glim's start, `B` the find, space outside the glade. Hedge Court is a full rectangle with a tunnel across the
middle, Lily Pond has its corners cut off and tunnels top to bottom, Bramble Wheel is not mirrored (its bottom half
is its top half turned half round) and has two tunnels, Mossy Ruin has tunnels both ways through the middle of each
edge, and Moth Hollow is an hourglass with none; glade 6 is Hedge Court again, quicker. A new or changed glade must
stay: every path one tile wide (no open 2 × 2), no dead ends, all joined up, a border tile that is a path matched on
the opposite border, the start at least 8 steps from the gate with a way left and right (Glim sets off left), one
moonbloom in each quarter, nothing but hedge next to the outside. A script checked all of that for the five glades
when they were made (it is not in the repo), so check again by hand if you change one.

**Tuning** is `tune(level)` and the constants at the top of the rules: Glim 66 pixels a second plus 1.3 a glade;
critters 70% of that plus 3 points a glade (97% at glade 10); the dazzle 8 s less 0.67 s a glade, never under 2;
roosts of 7, 7, 5 and 4 s (less 0.55 s a glade, never under 1.5) between hunts of 13, 15 and 18 s (plus 1.2 s a
glade), then hunting for good; Gulp leaves the stump after 3 s, Tangle after 12 s or 30 specks, Dither after 28 s or
90 specks, all sooner glade by glade; from glade 3 Swoop speeds up 6% when 20% of the pollen is left and 12% under
8%, and keeps hunting through roosts; nothing tightens after glade 10 (`TOP_LEVEL`). Glade 1 is meant to be cleared
by a first-time player: a test bot that only heads for the nearest pollen and runs when something is three tiles
away clears it nearly every time.

**Drawing**: the game is a 252 × 300 picture (a 14-pixel score bar, the 252 × 276 maze, a 10-pixel strip for spare
lives, the dash meter and finds). `layout()` shows it at a whole number of device pixels per game pixel, so pixels
stay square and sharp, and tries three places for it, biggest picture first: under the top bar with the key hint,
under the bar without the hint, and between the bar's title and buttons (so a 1366 × 768 laptop with a short browser
window still gets 2 ×); only when a whole number would be 1 is it drawn at 2 and shrunk smoothly to fit. Never size
the canvas with CSS percentages or `vh`. Sprites are rows of letters turned into small canvases once (`bake`; Glim
is drawn facing right and turned for the other three ways; two frames each; the dazzled look is the same shapes in
two pale tones); the hedges, stump and tunnel marks are drawn once per glade (`mazeL`, and a lit copy `flashL` for
the blink when a glade is cleared), the pollen sits on its own layer and each speck is wiped from it as it is eaten,
the score bar is redrawn only when something on it changes, and words use a 5 × 5 pixel alphabet drawn in code
(capitals, digits and `+ - : ! .` only). The loop runs the rules in fixed steps of 1/120 s and draws between steps.
It pauses when the tab is hidden or the window loses focus.

**Sound** is made in the page: square, triangle and noise blips in `SFX`, and a 16-bar tune of our own in A minor in
`TUNE` (notes as numbers), booked a tenth of a second ahead on the audio clock; while a moonbloom is on, a quicker
bright figure plays instead. Nobody has listened to it yet, so the loudness and the tune want a check by ear.

**Saved in the browser only**: `flickerwood-best` (score), `flickerwood-glade` (furthest glade), `flickerwood-mute`
(in try/catch), keys under `keybinds:flickerwood`. Stats hook: `max('score', score)` and
`max('glade', glade reached)` when a glade is cleared and at game over (the Leaderboards show best score). Controls:
arrows or WASD turn, Space or Shift dashes, P, Enter or Esc pause, M sound, all rebindable under KEYS. On touch
screens (`body.touch`): swipe anywhere to turn (keep sliding to turn again without lifting), tap the screen to dash,
or use the d-pad with a DASH button either side of it under the screen (pad on the left and DASH on the right when
the phone is sideways). How to play, with a picture of each character, sits beside the screen when there is room,
otherwise behind the ? button. A test hook (`window.__fw`) exists only when `navigator.webdriver` is set. It has
Spanish: its words are in `flickerwood/es.js` (lang.js), with a Language switch in How to play; the canvas words are
chosen to need no accents (the 5×5 pixel font has none), and glade and critter names stay English.

**The Wardrobe** (captains only for now, like the other games' hidden cosmetics): 28 looks for Glim in
`flickerwood/wardrobe.js`, listed in `cosmetics.js` under `GAMES.flickerwood` (14 kits, 7 hats, 2 face pieces and 5
trails: sports kits, a tin firefly, pirates, suits and more, all seen from above). The page fetches `wardrobe.js`
and `../cosmetics.js` only when `wardrobeOn()` is true (`FLICKERWOOD_PUBLIC`, the one line that opens it to
everyone; a site captain through `captains.js`; or `?wardrobe=1` on localhost or in an automated browser), and then
a hanger button appears in the top bar; for everyone else `WR` stays null and Glim is drawn exactly as before. Looks
only: a look swaps `SP.glim` for pictures of the same 16 × 16 size (so the spare Glims on the score bar wear it
too), no kit recolours the glowing yellow tail or the halo (what tells Glim from the critters), and trails are drawn
under the critters and Glim, fade in 0.4 s and are never small yellow dots that could pass for pollen. Opening it
pauses a game in progress. What is worn is saved in this browser as `flickerwood-look` (`{k, h, f, t}`, item
numbers, 0 for none); nothing is sent anywhere. The words are in `es.js`.
