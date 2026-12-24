# Groundbreaker

`e63334287a3deaa3/groundbreaker/` · [All notes](../../README.md)

Groundbreaker (working title; **preview, admin page only**: `window.GB_PREVIEW` at the top of its `index.html` shows
"Not available yet" to anyone without the `groundbreaker:preview` flag, which the admin page's "Groundbreaker" card
sets; localhost always opens; `noindex`, no Back Room card, phone row, typed address, sitemap or What's new entry
until it opens), a single-player third-person story action game in five chapters (three.js r187 with
`../autores.js`; no Firebase, no ads). Ines Castellan, 17, gets her grandmother's strength on a bus, learns to fly
by crashing, and finds out what the city's best-loved hero has been paying to keep it safe.

**It is an original story:** it was asked for as "like" a well-known superhero show, and only the feel is meant
(weight, late powers, a hard betrayal). Never add that show's names, costumes, colours, scenes, lines or drawing
style. No gore, swearing or sexual content. Read its `DESIGN.md` (story, powers, city, look, what was decided and
why) before changing it.

- **Files:** `js/` has one file per system, all on `window.GB`, each with its use written at the top: `core.js` (all
  the numbers in `GB.TUNING`), `hero.js` (moving, flying, hitting, going down and getting up), `foe.js`, `city.js`
  (buildings that break cell by cell), `map.js`, `cam.js`, `ink.js` (the drawing style), `stage.js` and `chapter.js`
  (scenes, tasks and save points), `lines.js` (every spoken line), `es.js` (Spanish), `touch.js`, and
  `js/levels/c1.js` to `c5.js`, one a chapter. The engine began as Agent 00X's and Stormrig's; the copies are its
  own, so a fix in one doesn't reach the others.
- **Saved** in localStorage only: `groundbreaker:save` (chapter reached, save point, best times) and
  `groundbreaker:settings`. Both are this browser's; neither is in the account's list yet.
- **Rules worth keeping:** down is not out (hold to get up, four times a save point on Normal, each a little
  stronger); Marisol never throws a punch; anything a player must land on or stand under is `tough: 9`, so it can't
  be broken (chapter 1's roofs once could, and there was no way on); Ctrl is never a control.
- **Words:** voices are computer-made and in English only; Spanish has subtitles, menus and tips. After changing a
  line in `lines.js`, change `es.js`, run `node tests/es.js`, and make its voice again with `tools/audio/voices.py`.
- **Tests** (`tests/README.md`): a bot plays each chapter from start to end card. Measured at Medium: up to 142 draw
  calls and about 400,000 triangles a frame. Not yet checked on a real graphics card, on loudspeakers or on a real
  phone. Outside assets and licences: `CREDITS.md`.
