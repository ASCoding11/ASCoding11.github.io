# Phone speed

`.claude/scripts/phone-speed/` · [All notes](../../README.md)

**On hold (owner decision, December 2026): games are measured and tested on a computer only for now, and phones are all tested
later.** The numbers that count now are in [Computer speed](computer-speed.md). The scripts still do a phone with `ON=phone` in front.

How fast every public game opens and runs on a slow phone, what was wrong with the slowest ones, and the check that
fails if a fixed one gets slow or heavy again. Boostball and the previews on the admin page are left out (December 2026:
other work is going on there).

**These numbers come from a test browser, not a real phone.** They are good for ranking games and for comparing before
with after on the same machine. A real phone will show other numbers: its processor, graphics card, heat and battery
saver all differ, and iPhones run Safari, not Chrome.

## How it is measured

`ON=phone node .claude/scripts/phone-speed/measure.mjs <game>` (and `--memory`, `--all`, `--out folder`, `--shots folder`). Every
game goes through the same steps:

- **The phone:** headless Chrome at 360 × 740 with a 2x screen (turned sideways for the games played that way), touch,
  and its processor slowed 6 times, which gives a Lighthouse speed index of about 360: a cheap Android phone. Work a page
  gives to a worker is held back as if it were just as slow. Runs on one computer wait for each other.
- **The line:** slow 4G as Lighthouse defines it (1.6 Mbit/s down, 750 kbit/s up, 150 ms there and back), nothing
  saved from an earlier visit. `server.mjs` serves this checkout the way GitHub Pages does (gzip, HTTP/2) and kept
  copies of the code libraries and fonts. Firebase, ads and analytics are refused, so a test never touches real
  players or visit counts, and nothing that needs them is in the numbers.
- **Playing after:** from opening the address to being in the game, tapping each button (`games.mjs`) as soon as it works.
- **Download:** everything that has arrived by then, squeezed as it travels.
- **Frame, busiest:** two made-up thumbs play for 23 seconds; this is the average time between pictures in the three
  worst seconds in a row. The drawing itself is skipped here, because the test machine has no graphics card and that would decide the number.
  These numbers are a little too high for 3D games, before and after alike: until 25 December 2026 the first picture counted
  was one the test machine had still drawn. Go by *Work a frame* instead.
- **Work a frame:** everything the page's main thread does for one picture (script, layout, painting the buttons on top).
- **Worst freeze:** the longest the page could not answer a finger during that play.
- **Drawing:** how long the software graphics card takes to draw one whole picture at full resolution. Only for
  comparing: a real phone's graphics card is a different thing.
- **Memory:** what the game holds after the browser has cleaned up: script, pictures, shapes and off-screen canvases on
  the graphics card, decoded sounds. Taken 20 seconds in, after 10 minutes of play and, on a page opened
  again, after 5 restarts. The ten minutes run on a faster clock (every frame still 1/60 s of game time), with drawing
  skipped. No number after 5 restarts means the script couldn't get through that game's menus by itself.

**Points** (`score` in `report.mjs`) put the games in order, worst for a player first: up to 20 for waiting past
3 seconds, 20 for slow frames, 12 for heavy drawing, 8 for freezes, 8 for holding a lot of memory and 10 for memory that grows.

`ON=phone node .claude/scripts/phone-speed/profile.mjs load|play|heap <game>` shows which files and functions the time and memory go to. Look there before changing anything.

## The check

`ON=phone node .claude/scripts/phone-speed/check.mjs` fails when a fixed game gets slow or heavy again. Without a name it looks at
the fixed games the branch touches (a shared script counts for every fixed game that loads it); `--all` does every one. Run it
before opening a pull request that touches one of them. Its limits are in `budgets.json`, a little above how each game was after
its fix.

It counts what doesn't depend on how fast the computer is: KB and files before you can play, draw calls, triangles, canvas
paint calls, gradients and picture uploads a frame, new objects a frame, pictures drawn while paused or hidden, and memory kept
after three minutes and three restarts. Opening work and script work a frame are divided by how long the same computer
takes over a fixed sum. Then it plays the game on a screen of 12, 30, 60 and 144 pictures a second and compares the game's own
clock (`clock` in `games.mjs`): they must agree within 4%. A
clock that stands still (the player fell before the timing began, say) fails too, because then nothing was compared.

If it fails, find what got heavier (`profile.mjs`) and fix that. Only when the new weight is worth it, write new limits with
`ON=phone … check.mjs --set <game>` and say so in the pull request.

## Before and after

Old and new version timed in turns on the same computer, so both met it equally busy. That is why the times before a fix can
differ from the first numbers below, which were taken with nothing else running.

<!-- fixed -->
| Game | Menu after (s) | Playing after (s) | Download (KB) | Frame, busiest (ms) | Work a frame (ms) | Drawing (ms) | Worst freeze (ms) | Memory after 10 min (MB) | after 5 restarts |
|---|---|---|---|---|---|---|---|---|---|
| Slipstream | 11.8 → 4.4 | 15.7 → 14.1 | 871 → 878 | 88.2 → 90.4 | 70 → 70.8 | 133 → 118.5 | 107 → 150 | 44.8 → 41.3 |  |
| Blockstorm | 16.0 → 3.4 | 19.1 → 13.7 | 600 → 656 | 63.8 → 44.9 | 48.8 → 22.4 | 80.2 → 113.3 | 107 → 76 | 75.2 → 64.4 | 63.8 → 65.6 |
| Shell Crackers | 9.4 → 4.6 | 14.4 → 10.9 | 743 → 629 | 22.6 → 30.1 | 17.5 → 20.9 | 220.8 → 200.8 | 98 → 82 | 100.9 → 101 |  → 100.7 |
| Long Hunt | 15.1 → 4.0 | 43.7 → 25.0 | 471 → 475 | 72.4 → 57.6 | 31.8 → 31.4 | 350.8 → 232.3 | 105 → 95 | 163.7 → 164.2 | 163.2 → 163.9 |
| Stringwatch | 3.6 → 3.7 | 21.8 → 15.8 | 441 → 449 | 20.5 → 18.2 | 16 → 14.2 | 455.8 → 168.6 | 151 → 0 | 58.2 → 43 | 60.4 → 43 |
| Golf Tour | 14.1 → 4.7 | 21.1 → 19.3 | 549 → 554 | 25.9 → 45 | 18.9 → 30.8 | 418.5 → 355.9 | 53 → 72 | 59.4 → 72.9 | 50.8 → 63.2 |
| Backrooms Escape | 10.5 → 3.2 | 16.8 → 9.3 | 361 → 370 | 23.4 → 20.5 | 18.9 → 18.1 | 134.3 → 189 | 86 → 0 | 43.8 → 41 | 38.5 → 40.3 |
| Updraft | 33.3 → 7.6 | 35.4 → 11.4 | 552 → 573 | 30.3 → 35.7 | 26.6 → 24.5 | 73.4 → 36.6 | 72 → 80 | 108.5 → 49.4 | 86.9 → 46.9 |
<!-- /fixed -->

Slipstream's frames are no shorter although its script does the same race in half the time: on a phone this slow the old game
skipped part of each frame's time and raced at little more than half speed. Now it plays all of it, which is about twice the
race for each picture, and that is also why its longest hitch is a little longer.

## The first numbers

Measured on 25 December 2026, before any of these fixes.

<!-- first -->
| # | Game | Points | Playing after (s) | Download (KB) | Frame, busiest (ms) | Work a frame (ms) | Drawing (ms) | Worst freeze (ms) | Draw calls / triangles | Memory at start (MB) | after 10 min | after 5 restarts |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Slipstream | 50.8 | 14.9 | 846 | 76.1 | 67.1 | 128.6 | 123 | 322 / 234k | 44 | 44.8 |  |
| 2 | Blockstorm | 43.1 | 16.5 | 532 | 61.9 | 37.7 | 77.6 | 119 | 152 / 210k | 62.1 | 75.2 | 63.8 |
| 3 | Shell Crackers | 39.7 | 18.8 | 724 | 31.3 | 24.1 | 210.2 | 119 | 85 / 257k | 81.4 | 100.9 |  |
| 4 | Long Hunt | 38.6 | 31.6 | 466 | 28 | 24.5 | 890.7 | 74 | 130 / 280k | 162.5 | 163.7 | 163.2 |
| 5 | Stringwatch | 38.1 | 19.4 | 417 | 18.9 | 11.9 | 386.4 | 262 | 22 / 75k | 39.3 | 58.2 | 60.4 |
| 6 | Golf Tour | 34.7 | 24.8 | 534 | 22.6 | 19.3 | 450.9 | 52 | 87 / 231k | 49.7 | 59.4 | 50.8 |
| 7 | Battle Royale | 34.5 | 14.1 | 747 | 38 | 29.5 | 101.9 | 118 | 57 / 230k | 43.2 | 50.1 | 46.6 |
| 8 | Backrooms Escape | 33.3 | 16.7 | 342 | 22.2 | 18 | 128.9 | 0 | 67 / 144k | 42.2 | 43.8 | 38.5 |
| 9 | Updraft | 28.4 | 31.0 | 552 | 20.8 | 18.6 | 60.4 | 70 | 46 / 152k | 82.9 | 108.5 | 86.9 |
| 10 | Props vs Hunters | 27.3 | 11.9 | 580 | 33.3 | 25.3 | 84.7 | 101 | 272 / 180k | 82.7 | 83.5 | 83.2 |
| 11 | Flood Crew | 26.9 | 13.2 | 564 | 32.5 | 23.9 | 72.2 | 76 | 23 / 45k | 36.6 | 37 |  |
| 12 | Putt Putt | 24.3 | 11.6 | 459 | 16.9 | 10.4 | 166.1 | 0 | 27 / 65k | 25.7 | 25.8 |  |
| 13 | Leaf Sweep | 19.6 | 7.0 | 669 | 20.3 | 13.9 | 221.4 | 50 | 99 / 146k | 60.4 | 60.9 | 60.7 |
| 14 | Blitzline | 18.4 | 8.4 | 400 | 19.7 | 16.5 | 94.6 | 64 | 49 / 112k | 105.9 | 111.2 | 110.4 |
| 15 | Chromaflage | 18 | 11.5 | 584 | 20.3 | 15.7 | 51.1 | 66 | 146 / 251k | 127.3 | 129.2 | 127.9 |
| 16 | Dark Splash | 17.8 | 9.2 | 474 | 28.7 | 26.5 | 57.7 | 55 | 41 / 98k | 47 | 47.3 | 47.4 |
| 17 | Pitchside | 16.4 | 8.7 | 410 | 21 | 18.2 | 73 | 55 | 39 / 47k | 94 | 99.7 | 98.9 |
| 18 | Deepword | 16.1 | 14.3 | 1076 | 16.7 | 8.7 | 2.7 | 0 |  | 32.8 | 37.6 | 33.5 |
| 19 | Tower Defense | 15.8 | 10.2 | 469 | 17.5 | 12 | 67.9 | 0 | 19 / 42k | 32.1 | 32.8 | 32.6 |
| 20 | Tumble Trials | 14 | 9.1 | 545 | 24.9 | 19.1 | 37.5 | 63 | 189 / 90k | 46.7 | 43.6 | 52.1 |
| 21 | Sky Duel | 13.6 | 7.3 | 487 | 27.4 | 20 | 46.9 | 73 | 74 / 173k | 23.5 | 24.4 | 24.1 |
| 22 | Puffer Party | 12.1 | 10.9 | 848 | 16.7 | 7 | 0 | 54 |  | 27.1 | 27.8 | 31.7 |
| 23 | Rumble Karts | 11.9 | 9.3 | 598 | 23 | 15.4 | 13.8 | 52 | 172 / 64k | 66.4 | 69.5 | 68.2 |
| 24 | Fastbreak | 9.8 | 6.2 | 366 | 17 | 13.9 | 56.1 | 52 | 22 / 55k | 56.8 | 71.6 | 57.3 |
| 25 | Sloped | 9.4 | 7.5 | 325 | 20 | 17.2 | 30.2 | 79 | 62 / 60k | 44.7 | 45.4 | 45.2 |
| 26 | Rampline | 9.2 | 7.2 | 424 | 18.9 | 16.6 | 39.3 | 51 | 16 / 53k | 13.6 | 14.2 | 13.8 |
| 27 | Sudoku | 8.7 | 1.4 | 167 | 20 | 5 |  | 460 |  | 2.1 | 2.4 |  |
| 28 | Backrooms 1v1–4v4 | 6.1 | 5.5 | 456 | 18.6 | 14.9 | 31 | 72 | 40 / 11k | 10.4 | 11.4 | 11.2 |
| 29 | Asteroid Run | 5.6 | 6.8 | 386 | 17 | 10.3 | 26.4 | 0 | 15 / 53k | 22.6 | 23.1 | 22.9 |
| 30 | Spire | 5.3 | 5.8 | 450 | 20.7 | 16.2 | 15.8 | 0 | 31 / 23k | 11.3 | 13.5 | 13.6 |
| 31 | Escapade | 5.1 | 6.6 | 496 | 16.9 | 13 | 21.7 | 0 | 63 / 7k | 23.8 | 24.2 | 24.2 |
| 32 | Mainstream | 5.1 | 5.7 | 714 | 16.9 | 1.7 |  | 75 |  | 5.3 | 10.8 |  |
| 33 | Bed Battles | 4.6 | 6.2 | 519 | 16.9 | 11.3 | 13.5 | 0 | 51 / 48k | 19.3 | 20.8 | 19.7 |
| 34 | Turbo Trail | 3.8 | 5.6 | 438 | 16.9 | 13.8 | 7.3 | 0 | 21 / 8k | 18.8 | 19.1 |  |
| 35 | Flip Rider | 1.9 | 2.9 | 199 | 17.2 | 7.8 | 8.5 | 111 |  | 12.6 | 13.1 | 12.8 |
| 36 | Rimshot | 1.9 | 3.6 | 250 | 17.5 | 8.1 | 2.4 | 53 |  | 21.5 | 22.5 | 21.7 |
| 37 | Slither Snake | 1.7 | 3.5 | 260 | 17.5 | 12.3 | 10.9 | 50 |  | 5 | 6.7 |  |
| 38 | Thereabouts | 1 | 1.4 | 143 | 16.7 | 1.3 |  | 58 |  | 2 | 2.3 |  |
| 39 | Trivium | 0.6 | 3.4 | 438 | 16.8 | 2.5 |  | 0 |  | 3.6 | 3.6 | 3.6 |
| 40 | Sandspike | 0.1 | 2.7 | 207 | 17.4 | 6 | 2.6 | 0 |  | 13 | 13.4 | 13.4 |
| 41 | Halfsky | 0.1 | 2.5 | 153 | 17.2 | 9.5 | 8.9 | 0 |  | 3.8 | 4 | 3.9 |
| 42 | 2048 | 0 | 1.5 | 157 | 16.8 | 5.5 |  | 0 |  | 4.4 | 4.8 | 4.8 |
| 43 | Showdown | 0 | 1.4 | 150 | 16.7 | 2.3 |  | 0 |  | 2.3 | 2.8 | 3.2 |
| 44 | Scribble Live | 0 | 0.8 | 53 |  |  |  |  |  | 2.6 | 2.7 |  |
| 45 | Stackfall | 0 | 2.1 | 163 | 16.7 | 6.6 | 1.7 | 0 |  | 8.6 | 8.9 | 8.8 |
| 46 | Melon Merge | 0 | 1.8 | 169 | 16.7 | 7.4 | 6.4 | 0 |  | 10.5 | 10.7 | 10.6 |
| 47 | Gridpop | 0 | 1.6 | 159 | 16.7 | 5.8 |  | 0 |  | 7.7 | 7.7 | 7.8 |
| 48 | Glidepuck | 0 | 1.8 | 177 | 16.7 | 7.7 | 1.5 | 0 |  | 7.1 | 7.4 | 7.2 |
| 49 | Smash Dudes | 0 | 2.3 | 201 | 16.9 | 9.2 | 2.1 | 0 |  | 7.1 | 7 | 7.8 |
| 50 | Lokop | 0 | 2.2 | 255 | 16.7 | 3 | 0.3 | 0 |  | 11 | 11.7 | 10.5 |
| 51 | Tank Duel | 0 | 2.2 | 183 | 16.7 | 4.8 | 2.1 | 0 |  | 13 | 13.4 | 13.1 |
| 52 | Sumo Duel | 0 | 1.9 | 205 | 16.9 | 10 | 3.1 | 0 |  | 8.7 | 9 | 8.8 |
| 53 | Geometry Run | 0 | 2.6 | 193 | 17.1 | 8.5 | 7.1 | 0 |  | 9.2 | 9.6 | 9.4 |
| 54 | Hunch | 0 | 1.1 | 84 | 16.7 | 1.5 |  | 0 |  | 2.2 | 2.3 |  |
| 55 | Nearword | 0 | 1.9 | 210 | 16.8 | 1.8 |  | 0 |  | 2.9 | 3.2 |  |
| 56 | Yardstick | 0 | 1.5 | 172 | 16.7 | 2.6 |  | 0 |  | 2.2 | 2.4 |  |
| 57 | Forkful | 0 | 2.2 | 226 | 16.7 | 2 |  | 0 |  | 2.9 | 3 |  |
| 58 | Poopdle | 0 | 1.2 | 70 | 16.7 | 1.6 |  | 0 |  | 3.6 | 5.1 |  |
| 59 | Hotspot | 0 | 2.6 | 244 | 16.7 | 3.6 |  | 0 |  | 3.1 | 3.4 |  |
| 60 | Boxed | 0 | 2.0 | 204 | 16.7 | 1.8 |  | 0 |  | 2.7 | 2.7 |  |
| 61 | Hype Cycle Exchange | 0 | 1.6 | 216 |  |  |  |  |  | 2.7 | 2.8 |  |
<!-- /first -->
