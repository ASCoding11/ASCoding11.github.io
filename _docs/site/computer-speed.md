# Computer speed

`.claude/scripts/phone-speed/` · [All notes](../../README.md)

How fast every public game opens and runs on a computer, what was wrong with the slowest ones, and the check that fails if a
fixed one gets slow or heavy again. Since December 2026 this is the only size measured (owner decision: phones are all tested
later); the first eight games were fixed before that, against a slow phone, and those numbers are in [Phone speed](phone-speed.md).
Boostball and the previews on the admin page are left out (December 2026: other work is going on there).

**These numbers come from a test browser on a Linux machine without a graphics card, not from a real Mac.** They are good for
ranking games and for comparing before with after on the same machine. Safari is not measured.

## How it is measured

`node .claude/scripts/phone-speed/measure.mjs <game>` (and `--memory`, `--all`, `--out folder`, `--shots folder`). Every game goes
through the same steps:

- **The computer:** headless Chrome at 1440 × 900, which says it is Chrome on a Mac, with the processor at full speed. Runs on one
  machine wait for each other.
- **The line:** 10 Mbit/s, 40 ms there and back, nothing saved from an earlier visit. `server.mjs` serves this checkout the way
  GitHub Pages does (gzip, HTTP/2) and kept copies of the code libraries and fonts. Firebase, ads and analytics are refused, so a
  test never touches real players or visit counts, and nothing that needs them is in the numbers.
- **Playing after:** from opening the address to being in the game, clicking each button (`games.mjs`) as soon as it works. Until the
  game is being played, its 3D pictures are not drawn: a Mac draws them in a few thousandths of a second, this machine
  would need up to a second for each, and that would be most of the number.
- **Longest freeze while loading:** the longest the page could not answer in that time. On a Mac this is the moment the pointer
  turns into a ball or the loading bar stops.
- **Download:** everything that has arrived by then, squeezed as it travels.
- **Frame, 19 of 20 within:** made-up hands hold W A S D and move the mouse for ten seconds; 19 of 20 pictures came within this time
  of the one before. 16.7 is every picture on time. The drawing itself is skipped here.
- **Work a frame:** everything the page's main thread does for one picture.
- **Worst freeze:** the longest the page could not answer during that play.
- **Drawing:** how long the software graphics card takes to draw one whole picture. Only for comparing: it says how much a game asks
  of a graphics card, and it goes up by half when the machine is busy.
- **Memory:** as in [Phone speed](phone-speed.md), taken for the games that were fixed.

**Points** (`score` in `report.mjs`) put the games in order, worst for a player first: up to 20 for waiting past 1.2 seconds, 8 for a
freeze while loading, 20 for work past 5 ms a frame, 12 for heavy drawing, 8 for freezes in play and 6 for more than 150 draw calls.

`profile.mjs load|play|heap <game>` shows which files and functions the time and memory go to. Look there before changing anything.

## The check

`node .claude/scripts/phone-speed/check.mjs` fails when a fixed game gets slow or heavy again. Without a name it looks at the fixed
games the branch touches (a shared script counts for every fixed game that loads it); `--all` does every one. Run it before opening
a pull request that touches one of them. Its limits are in `budgets-computer.json`, a little above how each game was after its fix.

It counts what doesn't depend on how fast the machine is: KB and files before you can play, draw calls, triangles, canvas paint
calls, gradients and picture uploads a frame, new objects a frame, pictures drawn while paused or hidden, and memory kept after
three minutes and three restarts. Opening work and script work a frame are divided by how long the same machine takes over a
fixed sum. Then it plays the game on a screen of 12, 30, 60 and 144 pictures a second and compares the game's own clock
(`clock` in `games.mjs`): they must agree within 4%. A
clock that stands still (the player fell before the timing began, say) fails too, because then nothing was compared.

If it fails, find what got heavier (`profile.mjs`) and fix that. Only when the new weight is worth it, write new limits with
`check.mjs --set <game>` and say so in the pull request.

### The photo-real people (December 2026)

The new players (`peoplekit.md`) arrived after these games were fixed, and the check failed on download and memory. Two causes were
waste and are fixed: computers fetched every player's full-size face though nobody is seen that close in a match (now half-size, and
only the person in the Locker or Wardrobe gets the full-size one), and Dark Splash put all eight faces on the graphics card (now only
the swimmers in the water). The rest is the new people themselves (half-size heads, one body, the fans' picture), so these limits went up,
and nothing else did:

| Game | KB before you can play | Limit | MB held after three minutes | Limit |
|---|---|---|---|---|
| Pitchside | 6423 → 3309 | 1995 → 3589 | 401 → 274 | 250 → 323 |
| Fastbreak | 5364 → 2802 | 1604 → 3042 | 277 → 190 | 166 → 227 |
| Blitzline | 2494 → 2495 (it had half-size heads already) | 1180 → 2710 | 312 → 312 | 292 → 368 |
| Golf Tour | 1207 → 981 | 938 → 1075 | 267 → 256 | 293, unchanged |
| Dark Splash | 641 | 999, unchanged | 81 → 62 | 68, unchanged |

## Before and after

Old and new version timed in turns on the same machine, so both met it equally busy.

<!-- fixed -->
| Game | Menu after (s) | Playing after (s) | Longest freeze while loading (ms) | Download (KB) | Frame, 19 of 20 within (ms) | Work a frame (ms) | Drawing (ms) | Worst freeze (ms) | Memory after 1 min (MB) | after 5 restarts |
|---|---|---|---|---|---|---|---|---|---|---|
| Props vs Hunters | 2.6 → 1.0 | 3.0 → 2.9 | 1396 → 159.5 | 601 → 610 | 16.8 → 16.8 | 11 → 9.6 | 460.8 → 433.8 | 0 → 0 | 153.5 → 156.1 | 155 →  |
| Crosswind | 5.0 → 4.0 | 6.5 → 4.9 | 1337 → 641 | 625 → 626 | 16.7 → 16.7 | 2.4 → 2.7 | 1126.4 → 1127.6 | 0 → 0 |  |  |
| Chromaflage | 1.9 → 0.9 | 2.2 → 2.0 | 936 → 184 | 608 → 613 | 16.8 → 16.8 | 6.9 → 6.2 | 568.1 → 490.3 | 0 → 0 | 191.9 → 207.6 | 191.4 → 207.4 |
| Battle Royale | 2.4 → 1.9 | 2.9 → 2.4 | 1288 → 855 | 791 → 794 | 16.8 → 16.7 | 13.2 → 11.9 | 208 → 156.6 | 54 → 53 |  |  |
| Flood Crew | 1.4 → 0.9 | 2.1 → 1.3 | 720.5 → 213 | 584 → 605 | 16.8 → 16.8 | 9.6 → 8.8 | 575.9 → 395.4 | 0 → 0 | 145.5 → 94.7 | 145.9 → 95.8 |
| Pitchside | 2.0 → 0.6 | 2.9 → 2.5 | 530.5 → 126 | 427 → 431 | 16.8 → 16.8 | 9.4 → 7.6 | 359 → 258 | 0 → 0 | 280.9 → 209.5 | 281.5 → 209.7 |
| Leaf Sweep | 1.5 → 1.3 | 2.1 → 2.0 | 749.5 → 545.5 | 690 → 691 | 16.8 → 16.8 | 5.6 → 5 | 300.2 → 280.6 | 0 → 0 | 198.5 → 198.5 | 198.4 → 198.4 |
| Putt Putt | 1.3 → 0.7 | 1.7 → 1.9 | 522 → 112 | 478 → 485 | 16.8 → 16.8 | 3.7 → 2.8 | 375.5 → 276 | 0 → 0 | 47.5 → 39.4 | 47.3 → 39.8 |
| Blitzline | 1.4 → 0.6 | 1.8 → 1.6 | 295 → 123 | 418 → 425 | 16.7 → 16.8 | 7 → 8.4 | 307.8 → 255.4 | 53 → 31.5 | 367.7 → 245.9 | 373.6 → 245.8 |
| Fastbreak | 1.3 → 0.6 | 1.7 → 1.5 | 289 → 156 | 397 → 402 | 16.8 → 16.8 | 5.6 → 5.4 | 332.5 → 276.6 | 0 → 0 | 150.1 → 136.5 | 150.2 → 136.5 |
| Tower Defense | 1.3 → 0.8 | 2.0 → 1.4 | 477 → 199.5 | 493 → 495 | 16.8 → 16.7 | 5.4 → 4.9 | 258.1 → 247.1 | 0 → 0 | 76.1 → 75.2 | 76.3 → 75.2 |
| Sloped | 1.1 → 0.5 | 1.5 → 1.1 | 365 → 189 | 345 → 348 | 16.8 → 16.8 | 9.8 → 7.3 | 268.7 → 267.5 | 0 → 0 | 59 → 59.2 | 55.2 → 54.9 |
| Dark Splash | 1.3 → 0.7 | 1.8 → 1.5 | 505.5 → 125 | 498 → 501 | 33.3 → 33.3 | 7.8 → 8.9 | 190.4 → 182.9 | 0 → 0 | 51.4 → 51.6 | 51.5 → 51.8 |
| Escapade | 1.2 → 0.8 | 1.5 → 1.2 | 497.5 → 213.5 | 517 → 520 | 16.8 → 16.7 | 5.9 → 5.9 | 296.8 → 102 | 0 → 0 | 48.3 → 39.9 | 48.6 → 36.9 |
<!-- /fixed -->

## The first numbers

Measured on 25 December 2026 (Crosswind, which came later, on 1 January 2027). Updraft, Long Hunt, Stringwatch, Golf Tour, Shell Crackers, Backrooms Escape, Slipstream and Blockstorm
had been fixed by then, so these are their numbers after it.

<!-- first -->
| # | Game | Points | Playing after (s) | Longest freeze while loading (ms) | Download (KB) | Frame, 19 of 20 within (ms) | Work a frame (ms) | Drawing (ms) | Worst freeze (ms) | Draw calls / triangles | Memory at start (MB) | after 10 min | after 5 restarts |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Props vs Hunters | 44.5 | 3.1 | 1451 | 601 | 16.8 | 13 | 835.4 | 56 | 507 / 357k |  |  |  |
| 2 | Crosswind | 39.6 | 6.5 | 1337 | 625 | 16.7 | 2.4 | 1126.4 | 0 | 87 / 281k |  |  |  |
| 3 | Chromaflage | 36.8 | 2.8 | 1409 | 608 | 33.3 | 11.4 | 1113.8 | 0 | 281 / 988k |  |  |  |
| 4 | Battle Royale | 32.4 | 3.6 | 1576 | 767 | 16.7 | 12.5 | 247.9 | 0 | 51 / 357k |  |  |  |
| 5 | Stringwatch | 28.7 | 3.6 | 130 | 450 | 16.8 | 9.8 | 575.9 | 0 | 40 / 252k |  |  |  |
| 6 | Golf Tour | 27.3 | 2.7 | 427 | 555 | 16.8 | 11.1 | 1116 | 0 | 104 / 427k |  |  |  |
| 7 | Flood Crew | 26.5 | 2.5 | 890 | 584 | 16.7 | 7.5 | 669.2 | 50 | 30 / 328k |  |  |  |
| 8 | Blockstorm | 22.5 | 2.4 | 158 | 609 | 16.8 | 9.4 | 559.7 | 0 | 158 / 307k |  |  |  |
| 9 | Pitchside | 22.1 | 2.5 | 449 | 427 | 16.8 | 11.3 | 356.5 | 0 | 45 / 129k |  |  |  |
| 10 | Leaf Sweep | 20.7 | 2.0 | 680 | 690 | 16.8 | 11.8 | 300.2 | 54 | 74 / 384k |  |  |  |
| 11 | Slipstream | 20.4 | 2.7 | 180 | 879 | 16.8 | 12.9 | 241.9 | 0 | 173 / 258k |  |  |  |
| 12 | Putt Putt | 18.3 | 2.1 | 625 | 478 | 16.8 | 6.6 | 428.6 | 0 | 27 / 189k |  |  |  |
| 13 | Blitzline | 16.9 | 2.1 | 362 | 417 | 16.8 | 8 | 334.2 | 79 | 73 / 345k |  |  |  |
| 14 | Fastbreak | 16 | 2.1 | 389 | 383 | 16.8 | 8.4 | 329.3 | 0 | 23 / 167k |  |  |  |
| 15 | Tower Defense | 16 | 2.3 | 561 | 492 | 16.8 | 6.5 | 324.1 | 0 | 37 / 202k |  |  |  |
| 16 | Sloped | 15.5 | 1.6 | 398 | 344 | 16.8 | 10 | 340.4 | 0 | 75 / 119k |  |  |  |
| 17 | Long Hunt | 14.6 | 2.3 | 305 | 490 | 33.4 | 12.1 | 73.8 | 51 | 90 / 195k |  |  |  |
| 18 | Updraft | 14.2 | 2.1 | 504 | 591 | 16.8 | 5.7 | 347 | 0 | 46 / 198k |  |  |  |
| 19 | Dark Splash | 13.9 | 1.9 | 666 | 497 | 33.3 | 7.8 | 236.9 | 0 | 77 / 104k |  |  |  |
| 20 | Escapade | 13.2 | 1.4 | 469 | 516 | 16.8 | 6.7 | 406.3 | 0 | 85 / 8k |  |  |  |
| 21 | Backrooms Escape | 12.4 | 2.3 | 133 | 380 | 33.3 | 5.8 | 307.5 | 0 | 38 / 77k |  |  |  |
| 22 | Sky Duel | 11.8 | 1.5 | 645 | 508 | 16.8 | 8.2 | 221.4 | 0 | 57 / 328k |  |  |  |
| 23 | Deepword | 9.1 | 2.2 | 792 | 1118 | 16.7 | 2.1 | 8.6 | 0 |  |  |  |  |
| 24 | Shell Crackers | 8.7 | 1.6 | 207 | 631 | 16.7 | 7 | 236 | 0 | 58 / 166k |  |  |  |
| 25 | Tumble Trials | 8.5 | 1.7 | 351 | 566 | 16.7 | 6.8 | 174.9 | 0 | 170 / 328k |  |  |  |
| 26 | Rampline | 8.1 | 1.3 | 304 | 444 | 16.8 | 4.8 | 331.9 | 0 | 22 / 157k |  |  |  |
| 27 | Puffer Party | 7.7 | 1.9 | 664 | 884 | 16.7 | 1.8 | 2.3 | 83 |  |  |  |  |
| 28 | Spire | 6.7 | 1.3 | 252 | 470 | 16.7 | 4.8 | 300.7 | 0 | 52 / 25k |  |  |  |
| 29 | Bed Battles | 4 | 1.3 | 178 | 539 | 16.7 | 6.8 | 126.1 | 0 | 74 / 66k |  |  |  |
| 30 | Rumble Karts | 3 | 1.5 | 232 | 609 | 16.8 | 4.9 | 102.1 | 0 | 150 / 93k |  |  |  |
| 31 | Asteroid Run | 2.9 | 1.3 | 246 | 406 | 16.8 | 4.2 | 145.4 | 0 | 15 / 66k |  |  |  |
| 32 | Backrooms 1v1–4v4 | 1.4 | 1.1 | 143 | 478 | 16.8 | 5.3 | 105.6 | 0 | 44 / 13k |  |  |  |
| 33 | Turbo Trail | 1.3 | 1.2 | 222 | 459 | 16.7 | 6.2 | 51.8 | 0 | 29 / 8k |  |  |  |
| 34 | Mainstream | 0.4 | 1.3 | 192 | 762 | 16.8 | 0.4 |  | 0 |  |  |  |  |
| 35 | 2048 | 0 | 0.5 | 0 | 165 | 16.8 | 0.9 |  | 0 |  |  |  |  |
| 36 | Flip Rider | 0 | 0.8 | 133 | 217 | 16.7 | 2 | 18.2 | 0 |  |  |  |  |
| 37 | Showdown | 0 | 0.7 | 137 | 159 | 16.8 | 0.6 |  | 0 |  |  |  |  |
| 38 | Scribble Live | 0 | 0.3 | 57 | 102 |  |  |  |  |  |  |  |  |
| 39 | Stackfall | 0 | 0.7 | 106 | 171 | 16.8 | 1.6 | 2.4 | 0 |  |  |  |  |
| 40 | Melon Merge | 0 | 0.6 | 67 | 177 | 16.7 | 1.6 | 6.8 | 0 |  |  |  |  |
| 41 | Gridpop | 0 | 0.6 | 0 | 167 | 16.7 | 1.3 |  | 0 |  |  |  |  |
| 42 | Rimshot | 0 | 1.1 | 135 | 268 | 16.7 | 3 | 14.4 | 0 |  |  |  |  |
| 43 | Glidepuck | 0 | 0.7 | 93 | 195 | 16.7 | 1.6 | 2.3 | 0 |  |  |  |  |
| 44 | Sandspike | 0 | 0.7 | 65 | 225 | 16.7 | 2 | 10 | 0 |  |  |  |  |
| 45 | Smash Dudes | 0 | 1.0 | 96 | 219 | 16.8 | 2.5 | 14 | 0 |  |  |  |  |
| 46 | Lokop | 0 | 0.7 | 63 | 275 | 16.7 | 1 | 0.4 | 0 |  |  |  |  |
| 47 | Tank Duel | 0 | 0.7 | 57 | 201 | 16.8 | 1.7 | 16.1 | 0 |  |  |  |  |
| 48 | Sumo Duel | 0 | 0.7 | 0 | 222 | 16.7 | 1.9 | 4.9 | 0 |  |  |  |  |
| 49 | Slither Snake | 0 | 0.9 | 100 | 279 | 16.7 | 2.5 | 16 | 0 |  |  |  |  |
| 50 | Geometry Run | 0 | 0.6 | 60 | 211 | 16.7 | 1.9 | 8.9 | 0 |  |  |  |  |
| 51 | Halfsky | 0 | 0.6 | 50 | 171 | 16.7 | 1.7 | 13.6 | 0 |  |  |  |  |
| 52 | Trivium | 0 | 0.8 | 51 | 520 | 16.7 | 0.9 |  | 0 |  |  |  |  |
| 53 | Hunch | 0 | 0.5 | 0 | 166 | 16.8 | 0.4 |  | 0 |  |  |  |  |
| 54 | Nearword | 0 | 0.7 | 0 | 218 | 16.7 | 0.4 |  | 0 |  |  |  |  |
| 55 | Yardstick | 0 | 0.8 | 0 | 176 | 16.7 | 0.7 |  | 0 |  |  |  |  |
| 56 | Forkful | 0 | 0.9 | 51 | 308 | 16.7 | 0.4 |  | 0 |  |  |  |  |
| 57 | Sudoku | 0 | 0.7 | 0 | 182 | 16.7 | 0.8 |  | 0 |  |  |  |  |
| 58 | Thereabouts | 0 | 0.7 | 0 | 153 | 16.7 | 0.4 |  | 0 |  |  |  |  |
| 59 | Poopdle | 0 | 0.7 | 58 | 152 | 16.7 | 0.3 |  | 0 |  |  |  |  |
| 60 | Hotspot | 0 | 0.8 | 0 | 253 | 16.8 | 1 |  | 0 |  |  |  |  |
| 61 | Boxed | 0 | 0.7 | 51 | 326 | 16.7 | 0.4 |  | 0 |  |  |  |  |
| 62 | Hype Cycle Exchange | 0 | 0.4 | 0 | 219 |  |  |  |  |  |  |  |  |
<!-- /first -->
