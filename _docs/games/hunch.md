# Hunch

`e63334287a3deaa3/hunch/` · [All notes](../../README.md)

Hunch (Back Room, a daily puzzle on the Daily Puzzles page), a five-letter word guess in six tries, like Wordle. No
libraries, no network: `words.js` holds `window.WORDS5 = { ANSWERS, GUESSES }` as space-separated strings, 2,019
answers (common, school-safe, no plurals) and 6,334 more allowed guesses (8,353 in all), written for the site and
checked by a script (five letters a–z, no repeats, every answer also a guess, a blocklist for rude words). `ANSWERS`
is already in daily order (a fixed seeded shuffle): day n after 1 November 2026 (puzzle #n+1, from the player's
local date) uses `ANSWERS[n % length]`, so new answers must be **appended** to keep past days unchanged. Scoring
marks greens first, then yellows only for as many copies as the answer has left. Hard mode (Settings, before a
game's first guess, or once it is over: then it is about the next one) makes every green stay put and every found letter be reused; High contrast swaps green/yellow
for orange/blue. Unlimited mode picks random answers and never touches daily stats; a half-done one is kept, and one
that is over is not brought back (a new one starts). Storage: the shared daily record
`daily:hunch` (`{ v:1, days:{YYYYMMDD:{done,win,score,tries,time,hard?}}, played, wins, streak, maxStreak, last,
dist, was? }`, 60 days kept; the Daily Puzzles page reads it), the day in progress `hunch:day`
(`{ d, g:[guesses], hard, t0 }`), Unlimited `hunch:free`, settings `hunch:settings`, `hunch:seen` (how-to shown) and
`hunch:mode`. stats.js (`data-game="hunch"`): `add('wins')`, `max('streak')`, `min('fewest')`. The page is generated
from the same engine as Fourcast (`CFG` at the top of the script: boards, rows, offset); keep the two in step when
fixing the engine. Tile size is worked out in `fit()` (bigger of the layouts that fit); on a sideways phone the
keyboard sits right of the board (up to 800 px wide its Enter key has smaller letters, so the whole word fits; Fourcast's
keyboard is underneath and doesn't need it). Test hooks: `window.__wg` under webdriver (`setToday('YYYYMMDD')`, `type(word)`,
`score`, …). Thanksgiving Day 2026 (`TG_DAY`) has its own answer, FEAST, set in `answersFor` for Hunch only; every
other day and Fourcast are unchanged.

**Spanish:** `es.js` has its words (lang.js), with a language switch in Settings; the words are English by design
and tagged "En inglés". Its Leaderboard button (stats.js) sits at the bottom of the Statistics window
(`data-board-in="#stats .card"`, Fourcast too): the game fills the screen, so at the end of the page, where stats.js
puts it otherwise, nobody could reach it.

**Looks:** `locker.js` (see `pagelooks.js`) draws tile looks, keyboards and win effects, which use the letters of
the word just found. Tiles and keys are see-through pictures laid over the game's own green, yellow and grey, so
high contrast works with every one of them.
