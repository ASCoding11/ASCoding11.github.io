# Thereabouts

`e63334287a3deaa3/thereabouts/` · [All notes](../../README.md)

Thereabouts (Back Room), a daily estimation game: three questions a day whose answers are numbers nobody knows off
by heart (heartbeats in a lifetime, tennis balls to fill a pool, trees on Earth), to be worked out roughly from
smaller guesses. Each question has a number box with its unit and a built-in calculator; one guess, locked on Lock
in.

**Scoring:** the miss as a multiple, `max(guess ÷ answer, answer ÷ guess)`: 1× is exact, double and half are both
2×, lower is better; the day's score is the plain average of the three. Zero and negative guesses are refused with a
reason; `2,500,000`, `2.5 million`, `40k`, `3e6`, `1.2 x 10^9` and a trailing unit are all read, and a line under
the box shows how the number was read before it is locked. After each guess the page shows the guess, the accepted
answer, the multiple, high or low, a bar where each mark is ten times, and the "back of the envelope": three to five
worked steps that reach about the same answer, a note saying how sure the answer is, and the sources. After three:
the average, a verdict in words, Share, and Past days (any earlier day's three, kept in `thereabouts:arch`, never
counted). Unlimited gives one random question at a time, never one from today's set or the next six days' sets, and
counts for nothing. No Firebase, no stats.js, nothing about other players: everything stays in the browser. Three
files beside `index.html`, all plain JavaScript that also runs in Node: **`questions.js`**
(`window.THEREABOUTS = { checked, list }`, 114 questions: `id`, `c` category of nine, `d` difficulty 1 to 3, `k`
measured / calculated / estimated, `q`, `u` unit, `a` accepted answer, `r` what the worked route reaches when that
differs, `s` steps, `n` note, `src` `[name, address, the figure taken from it]`; every source was opened and read on
the `checked` date and every number in the steps was printed by a calculation), **`core.js`** (`window.TBCore`:
`parseGuess`, `score`, `fmtNum`/`fmtFull`/`fmtMult`, `calcEval` for the calculator: + − × ÷ ^ brackets sqrt cbrt pi
and the same shorthand, `band`, `daySet`) and **`check.js`** (`node e63334287a3deaa3/thereabouts/check.js`: run it
after any edit; it checks every question's fields and sources, that each worked route lands within 1.5× of its
answer and each calculated one within about 1%, the number reader and calculator, and the daily sets).

**The daily sets:** `daySet(list, dayNum − 1)` goes through the whole list once every 38 days (114 ÷ 3), in an order
seeded by `thereabouts-cycle-<n>` with the same hash and mulberry32 as the kit, so every device gets the same three;
each day's three come from different categories and different answer sizes (under 100, hundreds and thousands, ten
thousand to a million, a million and up) and are never all Hard, except on about one day in 250 where the questions
left don't allow it; they are shown easiest first, and the questions from the last three days of one round are kept
out of the first days of the next. So **adding, removing or reordering questions changes which questions come up on
future days and in Past days**; today's game keeps its own question ids in `thereabouts:day`, so an update mid-day
doesn't change a game in progress. To add a question: look the number up, add an entry with its source and worked
steps, run `check.js`, and keep the count a multiple of three if you can (any left over simply sit out each round).
Storage: `daily:thereabouts` (the daily contract; `win` is always true so the streak is days played in a row,
`score` = the day's average × 100, so 137 means 1.37×, `dist` = six bands of average from ≤1.25× to >10×),
`thereabouts:day` (`{ day, ids, g }`, today's guesses), `thereabouts:stats` (this player's own numbers, daily only:
`games`, `sum` of daily averages, `best` and `bestDay`, `nq` questions, `slog` the sum of log10(guess ÷ answer)
which gives the high-or-low lean, `hi`, `lo`, `last`), `thereabouts:arch`, `thereabouts:free` (the last 60 Unlimited
question ids, so practice doesn't repeat), `thereabouts:set` (calculator shown or hidden), `thereabouts:seen`. The
Statistics button opens the game's own window (played, average, best day, streak, high-or-low lean, spread of daily
averages) in place of the kit's win-and-loss one. On a phone the calculator sits under the question with its own
keys (the phone's keyboard stays down for it), and sideways it sits beside it. When a guess is refused on a phone, `seeWhy()` scrolls the reason under the box into
view, and again once the keyboard has opened. Test hook: `window.__tb` under
webdriver (`st`, `start`, `type`, `go`, `next`, `lock`, `idsFor`, `shareText`, `stats`).

**Spanish:** `es.js` has its words (lang.js): the page, the calculator, `core.js`'s messages (translated where they
are shown, `core.js` unchanged), grades, categories and units; big numbers are written with Spanish number words
(`NUM()`: "2.5 millones", "3 mil millones"). The last sentence under How to play (`FOOT`) has a date in it and comes
already translated, so it sits in a span of its own: joined to the text before it, that text finds no Spanish. The questions, worked steps, notes and sources are English prose by
design (`data-noi18n`, tagged "En inglés"), and typing a guess is unchanged in both languages (a dot for decimals,
English number words, the thousand/million chips), so scores never change.

**Looks:** `locker.js` (see `pagelooks.js`) draws themes, calculators and win effects, played for a guess within
1.25× and at the end of the day's three. Every calculator keeps the same keys in the same places.
