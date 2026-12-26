# Mainstream

`e63334287a3deaa3/mainstream/` · [All notes](../../README.md)

Mainstream (Back Room, a daily puzzle on the Daily Puzzles page), Deepword turned upside down: ten prompts a day
("Name a capital city in Europe"), 30 seconds each, and the aim is the answer **most** people would give. The player
types (no choices); an answer that isn't accepted can be tried again while the clock runs, the first accepted answer
is final, and they can pass. No libraries, no network, no Firebase, no multiplayer; it uses the daily word games'
shell (`../wordplay/kit.js` and `kit.css`).

**Answers** come from Deepword's bank: the page loads `../deepword/prompts.js` (never edits or copies it) and has
the same `norm`, `parseList`, `safeRe`, `oneOff` and `nearMiss`, so the same spellings, stray plurals and small
typos count.

**Boards:** `boards.js` sets `window.MAINSTREAM_BOARDS`, 342 rows of
`[question, [ten answers], optional {extra spelling: board answer}]`: the question must be, word for word, one of
the bank's questions, and the ten answers are that prompt's most common answers in order, written the way they
should be shown (any accepted spelling).

**The boards are prepared estimates, not survey results and not what players answered**, and the page says so (How
to play, the start card, under every board): they started from the bank's commonness weights (5 = what most people
say first) and the order inside a weight is a judgement call, tilted towards what a US school pupil would say.
Chosen prompts are plain categories only (no letter filters, no word puzzles), each with 25 or more accepted
answers; prompts where an obvious answer is missing from the bank were left out (for example "something you could
find in space", which has no "planet"). The extra-spelling map is for the few lists where the bank holds one thing
twice ("bike" and "bicycle" under "something with wheels"); a stray plural of a board answer also scores as that
answer even where the bank lists the plural separately ("brownie" and "brownies").

**`node check.js`** (in the folder, no libraries) reads both files the way the page does and fails if a question
isn't in the bank, a prompt has under 25 accepted answers, a board doesn't have ten answers, a board answer isn't
accepted, two board answers are the same answer, or there aren't 250 to 350 boards; run it after editing `boards.js`
**or Deepword's bank**. If a board stops matching the bank anyway, the page leaves that prompt out rather than score
it wrongly.

**Scoring (version 1, `SV`):** board places 1 to 10 score 100, 84, 70, 58, 48, 40, 32, 26, 20, 16; an accepted
answer off the board scores 10; a pass or a time-out 0. Prompts 1 to 3 count ×1 ("Spring"), 4 to 7 ×2 ("Stream") and
8 to 10 ×3 ("River"), so a perfect run is 2,000 and the last three prompts are 45% of it. Bands: Up the creek (under
500), Backwater (500+), In the flow (1,000+), Main current (1,400+), Full flow (1,700+), Pure mainstream (1,900+). A
daily run of 1,000 or more is the "win" that keeps the streak (below that the Daily Puzzles tile reads Missed, like
the other scored dailies). The table, the bands and the weights are this game's own.

**Which ten:** `dailyPicks(day)` deals the whole list out ten a day: each cycle of 34 days shuffles every category
with a seed (`mainstream-cycle-<n>-<category>`), lays the categories end to end and gives day d every 34th prompt
from position d, so no prompt comes back inside a cycle, every day mixes all seven categories (three from one at
most), and everyone gets the same ten in the same order; 340 of the 342 are used each cycle.

**Adding, removing or reordering rows changes which prompts future days get** (a day already started keeps its ten,
saved by their questions). Unlimited deals ten random prompts, two a category at most, and never writes anything.

**The clock** counts only while the page is on screen and no window (How to play, Statistics) is open, and the
prompt is blurred while one is; an answer sent up to 0.7 s after zero still counts, and an accepted answer still in
the box when time runs out counts too. A reload in the middle of a prompt comes back to a "Carry on" card with the
time that was left.

**The strip under the mode switch** is the run drawn as a river in ten stretches that widen with the multiplier; a
finished stretch is filled as far as that answer placed (the top answer fills the channel, an off-board answer is a
thread, a pass or time-out a dry dashed bed). After each answer the board shows all ten with bars as long as their
points, the player's row marked; the results list opens each prompt's board again. On a computer (900 px wide and 640 px tall
or more) everything is bigger, and under 860 px of height the board is two columns so that it and Next fit without a
scroll. On a phone the Enter and Pass
buttons don't take the cursor out of the box (the keyboard stays up between tries), the keyboard drops for the
board, a phone on its side gets the board in two columns, and under 300 px of height (sideways with the keyboard up)
only the prompt, the clock and the box show; under 220 px on a phone the title bar goes too, so the prompt, the box and
the "isn't an answer we accept" line all fit in 140 px. `fit()` sets the body classes for this (`tiny`, `sliver`) from the
height you can see, because an iPhone's keyboard covers the page without making it shorter; `render()` sets `asking` and
`told` (the board is up). Reduced motion turns off the row, fill and shake animations. Storage:
the shared daily record `daily:mainstream` (`score` = points, `tries` = top answers, `dist` = band 0 to 5, 0 the
best), `mainstream:day` (`{ v, sv, day, picks: [questions], res: [{ a: answer shown, r: place 1-10, 0 off the board,
-1 passed, -2 out of time }], left: ms left on the prompt being asked, done }`; points are worked out again from
`r`), `mainstream:stats` (`{ v, runs, sum, best, tops, hits, asked, days: { YYYYMMDD: { sv, s, r } } }`, 60 days
kept, each with the scoring version it was scored under) and `mainstream:seen`. It doesn't load `stats.js` (which
talks to Firebase) and has no Leaderboards entry yet; adding both later is one line each. A test hook
(`window.__ms`) exists only when `navigator.webdriver` is set, and `window.__WP_TODAY` sets the day as in the other
kit games.

**Spanish:** `es.js` has its words (lang.js), the shared shell's included; text built in code goes through `TR()`
and the page redraws on a switch. The prompts and board answers come from Deepword's English bank and stay English
(`data-noi18n`, tagged "En inglés").

**Looks:** `locker.js` (see `pagelooks.js`) draws themes, badges beside the score and win effects, played when a run
ends. All are won in drops; the “Daily Streak” badge is too, it doesn't follow the streak.

**Loading:** Deepword's `prompts.js` is 1.6 MB (about 620 KB sent), so it and `boards.js` load with `defer`: the page
draws the title bar, the mode switch, the river and a "Loading the prompts…" card at once, then `takeBank()` reads both
files and the run starts when `boards.js` has had its turn (its `load` or `error` event; it runs after `prompts.js`). A
tap on Daily or Unlimited before that is remembered (`want`). If the file never comes, the card says the prompts didn't
load. Which prompts a day gets is worked out exactly as before.
