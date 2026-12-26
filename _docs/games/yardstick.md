# Yardstick

`e63334287a3deaa3/yardstick/` · [All notes](../../README.md)

Yardstick (Back Room, a daily puzzle under Estimation on the Daily Puzzles page): judge real-life sizes by eye. Two
silhouettes stand on one ground line at the same scale: the blue **reference** with its real size given, and the
yellow **target**, which starts at an arbitrary size. The player stretches the target until it looks right next to
the reference and locks it in; no number is ever typed. Then the real size is drawn over the guess as a green
outline, with both measurements, the score, a fact and the source. Five rounds a day (the same for everyone), up to
100 points each; after the fifth: the total out of 500, the five rounds, a share text and a gallery of the day's
five targets at one true scale (tap a name to zoom to it).

**Unlimited** is practice: random pairs for ever, optionally from one category, never saved to the daily record. No
libraries, no Firebase, no network (stats.js is not loaded). **Spanish:** fully Spanish: `es.js` has the page's
words (lang.js) and, keyed by object id, each object's name, description, note and fact in Spanish
(`window.YardstickObj`); an object added to `objects.js` without a Spanish entry just shows in English, so add one
to `es.js` when you add an object. Sources keep their published titles; sizes keep a dot for decimals.

**Looks:** `locker.js` (see `pagelooks.js`) draws themes, ruler styles along the ground line and win effects, played
for a spot-on round and at the end of the five. A ruler has no numbers and its marks don't line up with a real size,
on purpose, so it can't help anyone measure.

- **Resizing and zooming are separate.** Resizing changes the answer: drag the target or its round handle (the
  measured side follows the pointer; pushing against the edge makes the view back away so the shape can keep
  growing), the slider (a log scale from 1/60 to 60 times the reference, about 0.8% a step), the − and + buttons
  (1%, hold to repeat), arrow keys (1%, Shift 0.2%), Page Up/Down (10%), Enter locks in. Zooming (the −/Fit/+
  buttons, the wheel, a two-finger pinch, + − 0 keys; dragging empty space pans) only changes how big both shapes
  are drawn. The view frames both shapes by itself after every change. The size in metres is hidden until the
  reveal; the grid has no numbers, only "one square = …".
- **Calibration (the thing to keep true).** Every object has one measured side: `axis:'v'` (height, or a ball's
  diameter, up from the ground) or `axis:'h'` (length along the ground). Its drawing is scaled so that the full
  extent of that side is exactly 1000 units, with its lowest point on the ground line (y = 0) and its left edge at x =
  0; the game draws 1000 units as the stated metres, so the drawn extent is the measurement and nothing else (no
  stroke, no padding, no stand). Heights are only paired with heights and lengths with lengths. Nothing is measured
  by wingspan or at the withers, because a side view cannot show that honestly; the elephant is measured at the
  shoulder because that is its highest point as drawn. `node check.js` (run it after any change; `-v` prints the
  table) works out each silhouette's bounding box from its path data (curve and arc extremes solved exactly in
  `pathgeom.js`) and fails unless the measured side spans 1000 ± 0.02 units (the rounding of the saved numbers,
  0.002%) and stands on the ground; it also checks 13 drawings against the source's other dimension (within 5%),
  that every object has a source address, a date and a fact, that the `what` text shown before the reveal contains
  no measurement, and the pair and schedule rules below.
- **Files.** `source.js` is the hand-written data: for each of the 67 objects its name, category (animals, vehicles,
  buildings, everyday, sports), `m` (metres; `lo`/`hi` where the real thing has a range, such as a rule book's
  limits or an animal's adult range: any guess inside the range counts as exact), `what` (exactly which one and what
  is measured, never a number), `note` (other units or what the figure leaves out, shown after the reveal; one that is
  only feet and inches is left out, `extra()`, because the line above it already has them), `src`
  (name and address), `checked` (date looked up), `fact`, and `art`: silhouettes drawn for this game as SVG paths in
  any units (helpers in the file: circles, polygons, smooth outlines, mirror), filled in one flat colour with the
  even-odd rule so an inner shape in the same string is a hole. `node make.js` writes **`objects.js`** (what the
  page loads: drawings scaled to 1000 units). `node make.js --pairs` also rewrites **`pairs.js`**: 332
  reference/target pairs (same axis, real sizes 1.12 to 25 times apart, up to five references per target, familiar
  ones first, a hand-kept skip list for giveaway pairs) and `YARDSTICK_DAYS`, 60 days of five pair numbers.

  **Do not rerun `--pairs` casually**: day n uses `YARDSTICK_DAYS[(n − 1) % 60]`, so a new schedule changes every
  future day; adding objects with plain `node make.js` changes nothing for the daily until a new schedule is made.
  The schedule uses 300 different pairs, no target twice in a day or on two days running (including day 60 to day
  1), nothing as both reference and target in one day, at least three categories and both axes every day; after 60
  days the same 60 come round again. Each target appears 2 to 5 times in the 60 days, each time beside a different
  reference.
- **Scoring (version 1, `SCORE_V`).** With G the guess and A the real size (the nearest end of the real range if
  there is one), error = max(G/A, A/G), so twice too big and half the size are the same error. Error up to 1.03
  (within 3%) scores 100. Beyond that, with u = log2(error / 1.03) and d = log2(2 / 1.03), score = round(100 ×
  0.2^((u/d)^1.3)): smooth at the edge of the tolerance, exactly 20 at a factor of two. Roughly: 10% out 92, 25% out
  72, half as much again 46, double or half 20, three times 5, four times 2, six times 0. The starting size is
  seeded from the date and round and chosen from the reference's size (a fifth of it to five times it), never from
  the answer. Change `SCORE_V` if the curve changes: a day saved under another version starts again.
- **Storage.** `daily:yardstick` (the daily contract; `win` is always true for a finished day, `score` = total out
  of 500, `dist` = band of the total; each day also keeps `sv`, the scoring version, and `r`, the five round
  scores), `yardstick:day` (`{ day, sv, pairs, rounds:[{g: guess in metres, s: score}], t0, t1, done }`, so a day
  can be picked up mid-way), `yardstick:cat` (practice category), `yardstick:seen`. The shared Stats window's "Win
  %" box is replaced by the average daily score. Uses `wordplay/kit.js` and `kit.css` for the shell, mode switch,
  storage and share. Test hook: `window.__ys` under webdriver (`play(refId, targetId)`, `setG(metres)`, `lock()`,
  `next()`, `st`, `scoreOf`).

**Phones held sideways:** both cards (`#labels`) have to fit above the slider. Under 330 px tall they keep only the name
and the size; a little taller, the note is one line.
