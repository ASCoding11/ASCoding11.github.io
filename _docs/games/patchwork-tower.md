# Patchwork Tower

`e63334287a3deaa3/patchwork-tower/` · [All notes](../../README.md)

Patchwork Tower (Back Room; archived on 10 Dec 2026, folder kept), a one-screen fix-it arcade game in pixel art for
one player (one file, one canvas, Web Audio, no libraries, no Firebase except stats.js). It took the place of
Hivefix; `e63334287a3deaa3/hivefix/index.html` is now only a redirect to it, so old links and bookmarks still work
(`m/thumbs/hivefix.jpg` stays for the old What's new entry). Rivet, a repair bot with a wrench, hops between the
windows of a brick tower at night (5 across, 4 down) and fixes each broken one until it glows; cracked windows take
one fix, dark ones two, and fixing roots the bot to the spot. A gargoyle walks along the roof, stops over a column
(more often than not the bot's), winds up (eyes red, a red arrow under the roof ledge on every column about to be
hit) and kicks a brick straight down it. Clearing every window ends the floor (500 plus 10 for each second left of 60)
and the next one starts with a new layout.

**Rules** live between `// ==RULES==` and `// ==END RULES==`: no page, clock, sound or `Math.random` in there, so
the same seed and presses always give the same game (`create(seed)`, `step(g, 1/120)`, `press(g, k)` for a tap and
`hold(g, k, on)` while a key or button is down, with k one of up, down, left, right, fix; what should be heard goes
into `g.ev` as words the page plays). `g.win[r][c]` is 0 fixed / 1 cracked / 2 dark; `g.blockV[r][c]` is a planter
under the sill of (r, c), which blocks climbing between rows r and r+1; `g.blockH[r][c]` is an open shutter between
(r, c) and (r, c+1), which blocks stepping sideways.

**Tuning** is the constants at the top of the rules: a hop takes 0.12 s (`HOP`), a fix 0.26 s (`FIX`; 0.08 s with
cocoa), a press made during a hop or fix is remembered for 0.3 s (`BUF`), a held direction or FIX repeats after 0.22
s (`REPEAT`), the wind-up is 0.4 s (`TELE`) plus 0.3 s on floor 1 shrinking to nothing by floor 4 (`TELE_EARLY`), 3
lives, a hit freezes the world for 1 s and restarts the bot at the door with 2 s of blinking. Per floor: 7 + 2 ×
floor windows broken (all 20 from floor 7), the chance one is dark is 0.15 + 0.1 × floor up to 0.75, one more
planter or shutter each floor up to four (each on its own edge, redrawn until every window can be reached), the
gargoyle walks at 55 + 9 × floor pixels a second, bricks fall at 65 + 11 × floor, and its rest between kicks is 1.5
− 0.13 × floor seconds, never under 0.35; the speeds stop rising at floor 12 (`TOP_LEVEL`). From floor 2, bats cross
a row (an arrow blinks at that edge of the row for 0.8 s first, `BAT_WARN`); from floor 3 a kick sometimes (35%)
sends a second brick down a neighbouring column 0.18 s later, chosen at the start of the wind-up so its arrow shows
too. Cocoa appears on a sill now and then for 7 s: 6 s safe from everything, the first 4 with one-tap repairs, +300.
The hit boxes are narrower than the sprites (9 pixels either side for bricks and bats).

**Drawing**: the game is a 240 × 320 picture. `layout()` shows it at a whole number of device pixels per game pixel
(the canvas is sized in device pixels and scaled back by 1/devicePixelRatio, its corner snapped to a device pixel),
so pixels stay square and sharp on any screen; never size the canvas with CSS percentages or `vh`. The sky, skyline
and brickwork are drawn once (`back`), the windows, planters and shutters are redrawn only when one changes
(`g.winDirty`), and words use a 5 × 5 pixel alphabet drawn in code (`FONT`, capitals, digits and `+ - : ! .` only),
not a web font. The loop runs the rules in fixed steps of 1/120 s and draws between steps, so it plays at the same
speed on 60, 120 and 144 Hz screens. The game pauses when the tab is hidden or the window loses focus.

**Saved in the browser only**: `patchwork-best`, `patchwork-mute` (in try/catch), keys under
`keybinds:patchwork-tower`. The best is written when a floor is cleared, at game over, and when the page is closed or
put away in the middle of a game (`keepBest`), never over a better one from another tab. Stats hook, at the same
moments: `max('score', score)` and `max('floor', floor reached)` (the Leaderboards show best score). Controls: arrows or WASD hop (hold to keep hopping),
Space, Z or X fix (hold to keep fixing), P, Enter or Esc pause, M sound, all rebindable under KEYS. On touch screens
(`body.touch`): a d-pad (slide a thumb between arrows) and a round FIX button under the screen, or either side of it
when the phone is sideways. How to play sits beside the screen when there is room, otherwise behind the ? button. A
test hook (`window.__pt`) exists only when `navigator.webdriver` is set. It has Spanish: its words are in
`patchwork-tower/es.js` (lang.js), with a Language switch in How to play; the canvas words are chosen to need no
accents, since the 5×5 pixel font has none.

**The Wardrobe** (captains only for now, like the other games' hidden cosmetics): 29 looks for Rivet in
`patchwork-tower/wardrobe.js`, listed in `cosmetics.js` under `GAMES['patchwork-tower']` (15 paint jobs, 7 hats, 3
face pieces and 4 hop trails: sports kits, tin and chrome robots, pirates, suits and more). The page fetches
`wardrobe.js` and `../cosmetics.js` only when `wardrobeOn()` is true (`PATCHWORK_PUBLIC`, the one line that opens it
to everyone; a site captain through `captains.js`; or `?wardrobe=1` on localhost or in an automated browser), and
then a hanger button appears in the top bar; for everyone else `WR` stays null and the bot is drawn exactly as
before. Looks only: a paint job recolours the bot's own rectangles (cocoa still turns it gold, the blinking after a
hit is unchanged), every paint stands out from the bricks at least 3.5 times (`MIN_CR`; factory teal is 4.1) and
none is brick-orange or bat-lilac, hats sit on the head (some in place of the antenna), face pieces go on the visor,
and hop trails are drawn under the bricks, bats and bot and fade within half a second. Opening it pauses a game in
progress. What is worn is saved in this browser as `patchwork-look` (`{p, h, f, t}`, item numbers, 0 for none);
nothing is sent anywhere. The words are in `es.js`.
