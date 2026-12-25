# Phone speed

`.claude/scripts/phone-speed/` · [All notes](../../README.md)

How fast every public game opens and runs on a slow phone, what was wrong with the slowest ones, and the check that
fails if a fixed one gets slow or heavy again. Boostball and the previews on the admin page are left out (December 2026:
other work is going on there).

**These numbers come from a test browser, not a real phone.** They are good for ranking games and for comparing before
with after on the same machine. A real phone will show other numbers: its processor, graphics card, heat and battery
saver all differ, and iPhones run Safari, not Chrome.

## How it is measured

`node .claude/scripts/phone-speed/measure.mjs <game>` (and `--memory`, `--all`, `--out folder`, `--shots folder`). Every
game goes through the same steps:

- **The phone:** headless Chrome at 360 × 740 with a 2x screen (turned sideways for the games played that way), touch,
  and its processor slowed 6 times, which gives a Lighthouse speed index of about 360: a cheap Android phone.
- **The line:** slow 4G as Lighthouse defines it (1.6 Mbit/s down, 750 kbit/s up, 150 ms there and back), nothing
  saved from an earlier visit. `server.mjs` serves this checkout the way GitHub Pages does (gzip, HTTP/2) and kept
  copies of the code libraries and fonts. Firebase, ads and analytics are refused, so a test never touches real
  players or visit counts, and nothing that needs them is in the numbers.
- **Playing after:** from opening the address to being in the game, tapping each button (`games.mjs`) as soon as it works.
- **Download:** everything that has arrived by then, squeezed as it travels.
- **Frame, busiest:** two made-up thumbs play for 23 seconds; this is the average time between pictures in the three
  worst seconds in a row. The drawing itself is skipped here, because the test machine has no graphics card and that would decide the number.
- **Work a frame:** everything the page's main thread does for one picture (script, layout, painting the buttons on top).
- **Worst freeze:** the longest the page could not answer a finger during that play.
- **Drawing:** how long the software graphics card takes to draw one whole picture at full resolution. Only for
  comparing: a real phone's graphics card is a different thing.
- **Memory:** what the game holds after the browser has cleaned up: script, pictures, shapes and off-screen canvases on
  the graphics card, decoded sounds. Taken 20 seconds in, after 10 minutes of play and after 5 restarts. The ten
  minutes run on a faster clock (every frame still 1/60 s of game time), with drawing skipped.

**Points** (`score` in `report.mjs`) put the games in order, worst for a player first: up to 20 for waiting past
3 seconds, 20 for slow frames, 12 for heavy drawing, 8 for freezes, 8 for holding a lot of memory and 10 for memory that grows.

`profile.mjs load|play|heap <game>` shows which files and functions the time and memory go to. Look there before changing anything.

## The check

`node .claude/scripts/phone-speed/check.mjs` fails when a fixed game gets slow or heavy again. Without a name it looks at
the fixed games the branch touches (a shared script counts for every fixed game that loads it); `--all` does every one. Run it
before opening a pull request that touches one of them. Its limits are in `budgets.json`, a little above how each game was after
its fix.

It counts what doesn't depend on how fast the computer is: KB and files before you can play, draw calls, triangles, canvas
paint calls, gradients and picture uploads a frame, new objects a frame, pictures drawn while paused or hidden, and memory kept
after three minutes and three restarts. Opening work and script work a frame are divided by how long the same computer
takes over a fixed sum. Then it plays the game on a screen of 12, 30, 60 and 144 pictures a second and compares the game's own
clock (`clock` in `games.mjs`): they must agree within 4%.

If it fails, find what got heavier (`profile.mjs`) and fix that. Only when the new weight is worth it, write new limits with
`check.mjs --set <game>` and say so in the pull request.

## Before and after

<!-- fixed -->

<!-- /fixed -->

## The first numbers

Measured on 25 December 2026, before any of these fixes.

<!-- first -->

<!-- /first -->
