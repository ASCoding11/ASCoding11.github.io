# Melon Merge

`e63334287a3deaa3/melon-merge/` · [All notes](../../README.md)

Melon Merge (Back Room), a single-player fruit-merging puzzle with its own 2D circle physics (no libraries, no
Firebase). Fruit are dropped from above a glass jar; two of the same stage that touch merge into the next of 11
stages (cherry → watermelon) at their combined centre with their averaged velocity, growing to full size over 0.12 s
so neighbours get pushed aside; two watermelons that touch both burst for `MELON_BONUS` (200). Drops are uniformly
random from stages 1–5 (`makeQueue`). Merging into stage k scores `SCORES[k]` (1, 3, 6, … 66), and every merge in a
chain counts. Game over when any fruit that isn't still falling in (it counts once it first lands, or after
`ENTER_GRACE` 1 s) stays above the red line (`DANGER_Y`) for `OVER_LIMIT` 1.5 s in a row. The physics (`makeSim`)
has no DOM in it: world units with the jar 520 × 720, a fixed 1/120 s step with 2 sub-steps, warm-started sequential
impulses with friction and rolling, bounce only on a contact's first touch (so piles can't pump themselves up), then
4 position-correction passes (heavier fruit move less) and wall clamps; change `RADII` and the jar size together,
since the danger line and drop height are measured against them. Only the best score is saved, in this browser under
`melon-merge:best` (also `melon-merge:mute` and `melon-merge:faces`); a game in progress isn't saved, but its
score counts for the best at game over, on Start over and on leaving the page (`saveBest`, which never writes a lower one). Keys are
rebindable through `keybinds.js` (`keybinds:melon-merge`). Calls `BackRoomStats.max('score', …)` in `saveBest` and
`BackRoomStats.add('melons', 1)` for each watermelon; `leaderboard.js` needs entries for those if they should show
on the leaderboards.

**Turkey Week** (`../events.js`, November 15 to 26, 2026): the eleven stages are drawn as a Thanksgiving dinner
(cranberry, pecan, sprout, dinner roll, yam, apple, corn, ham, pumpkin, pumpkin pie, turkey): `FR_DINNER` holds the
names and colours and `paintDinner` the art, swapped in by `setDinner`; the help text and the first-turkey banner
follow. Sizes, scores, physics and the saved best are unchanged. The game reads the one Turkey Week switch on the
Back Room page (see `events.js` below) once, when it loads (off means fruit); it has no button of its own.

**Spanish:** `es.js` has its words (lang.js), fruit and dinner names included; the canvas HUD labels go through
`T()`, and the brand stays English. The first tip (`#hint`, how to aim and drop) takes two lines when one is too
narrow, as in Spanish on a phone; never cut it off. **Styles** (captains only for now, like the other games' hidden cosmetics): 12
looks in `melon-merge/styles.js`, listed in `cosmetics.js` under `GAMES['melon-merge']`: 5 fruit sets (Sports Balls,
Robot Bolts, Treasure Gems, Dapper, Planets), 4 walls (Stadium, Pirate Cabin, Robot Workshop, Gold Pinstripe) and 3
merge pops (Confetti Pop, Star Shower, Bubble Rings). The page fetches `styles.js` and `../cosmetics.js` only when
`stylesOn()` is true (`MELON_PUBLIC`, the one line that opens it to everyone; a site captain through `captains.js`;
or `?styles=1` on localhost or in an automated browser), and then a Styles button appears on the start card and the
pause card; for everyone else `WR` stays null and `paintFruit`, `buildBg` and `burst` draw exactly as before. Looks
only: a fruit set paints each stage in that stage's own three colours (the fruit's, or the dinner's during Turkey
Week) at its own size, with the page's light, shadow and faces, and adds art only in white or black at low strength,
so the stages stay as far apart in colour as before; it does drop the stems, leaves and crowns that stick out of
some fruit, so size and colour are the clues left (Sports Balls adds a different ball pattern per stage). Every wall
is as dark as the plum one (`MAX_WALL_L`), because it shows through the glass; merge pops use the page's own
particle kinds. What is picked is saved in this browser as `melon-merge:look` (`{f, w, p}`, item numbers, 0 for the
game's own); physics, sizes, scores and the saved best are untouched. The words are in `es.js`.

**Held sideways** (under 420 px tall) the start card sits at the top and is packed small, so Play stays clear of the
floating Ranked switch from `stats.js`.

**Reduced motion (December 2026):** when the device asks for less movement (`prefers-reduced-motion`), the box doesn't shake and the full-screen flash is off (`CALM` in `index.html`; drawing only, read once when the page opens). Everyone else sees the game exactly as before.

**Keys that never stick.** A Mac doesn't send the `keyup` of a letter or arrow pressed while Cmd is down, so letting go of Cmd lets go of
every held key too (`held` and `keyAim()` in `index.html`), the same as leaving the window does.
