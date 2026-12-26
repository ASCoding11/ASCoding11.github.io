# Daily puzzles

`e63334287a3deaa3/daily/` · [All notes](../../README.md)

Daily Puzzles (Back Room), the dashboard for every daily puzzle. No libraries, no network except stats.js. **Look
and tabs (December 2026):** the Back Room's look from `kit.css` (`<html class="br-look">`: the home page's black, or
white when Light is picked or, on Auto, when the device is in light mode; `theme.js` is loaded so the switch's
choice applies; maroon and orange, blue in winter), Inter Tight and IBM Plex instead of the old navy page, and its
puzzles in three tabs (`tabs.js`, the bar the Back Room uses): **To play** (today's unfinished puzzles, one already
started first; the All done note when nothing is left), **Done** (today's results; a note with a "See what's left"
button while nothing is finished) and **All** (every puzzle by kind, then Play together). The tab is remembered in
localStorage `daily-hub:tab` (not `daily:…`: the Back Room page reads every `daily:` key as a puzzle's record), and
`#tab=todo`, `#tab=done` or `#tab=all` opens one. Every puzzle is a cover like the Back Room's: its
`m/thumbs/<slug>.jpg` (`srcset` adds `<slug>/preview.jpg`; `loading="lazy"` is set before the picture's address, so
a closed tab's pictures wait until it opens) with its name across it, its blurb, today's status and its own 🔥
streak, and "✓ Done" (or "✗ Missed") on the picture once it's finished; the `icon` field isn't shown any more.
`DAILY_GAMES` at the top of the script lists every daily game (`slug` = folder = storage key `daily:<slug>`, name,
icon, `cat`: word, geo, logic, est (Estimation) or soccer, a one-line blurb, `ready`), plus `EXTRA` link cards under
Play together (Puffer Party, `chip` in place of a daily status). Covers only show for `ready:true` games, and
"Coming soon" ones are listed under each category; flip `ready` when a game's folder lands. For each game it reads
the shared record `daily:<slug>` (written by the game when a daily ends: `{ v:1,
days:{YYYYMMDD:{done,win,score,tries,time}}, played, wins, streak, maxStreak, last, dist, was? }`) and shows today's
status (Not played, Solved in N / in m:ss, Done, or Missed) and the game's 🔥 streak (only while its last win was
today or yesterday). Deepword is read from its own `deepword:` keys. The summary counts today's finished puzzles,
the overall streak (days in a row, ending today or yesterday, with at least one daily done, worked out from every
game's `days`), and counts down to local midnight; when every ready game is done it shows an "All done today"
banner. stats.js (`data-game="daily"`): `max('streak', overall)` and `add('done', 1)` once per game per day
(remembered in `daily-hub:counted`). It re-reads storage when the tab comes back into view or another tab writes, so
finishing a puzzle in another tab updates it. Test hook: `window.__dh` under webdriver (`setToday`, `render`,
`streakOverall`). A game whose win shouldn't read "Solved in <tries>" gives a `show` template (`{tries}`, `{score}`,
`{time}`; `{score|hint}` adds the word, plural unless the number is 1, and `zero` is the text used when the number
is 0): Crosslet shows its time, Sudoku (Ninefold until December 2026) puzzles solved of 3, Forkful its slips
(Spotless for none), Crossbar squares, Stat Duel calls right, Top Bins entries found, Quartets mistakes (Perfect for
none), Sleight hints, Poopdle moves, Mainstream its points, Yardstick its total out of 500 and Thereabouts its
average miss (`{score|x100}`: a score saved as a hundred times a decimal, so 137 reads "1.37×"). A missed puzzle's
cover has the finished look with "✗ Missed" in place of the ✓. Sudoku and Thereabouts are under Logic. `RETIRED`,
under `DAILY_GAMES`, holds the daily puzzles taken off the list on 18 Nov 2026 (the least played; see the Back Room
page above) and on 10 Dec 2026 (Fourcast and Warmer; Poopdle and Forkful came off then too but came back on 15 Dec
2026): they have no cover and aren't in today's total, but their records still count toward the overall streak, so
taking a puzzle off never shortens anyone's streak, and a category with nothing listed (Soccer, for now) isn't
shown. To bring one back, move its line back into `DAILY_GAMES`. The daily games don't have game cards of their own:
their puzzle covers on the Back Room and phone pages, and this page, are the way in. `preview.jpg` and
`m/thumbs/daily.jpg` show this page as it looks since December 2026.

**At midnight, and with the game open twice.** Every daily puzzle follows the same rules (December 2026). They are in
`Daily` in `geo-data/geo.js`, `wordplay/kit.js`, `sem-data/sem.js`, `poopdle` and `ninefold`, in `hunch` and `fourcast`, and in
`football-data/kit.js`; there is one copy for each family of games, so a change to one belongs in all of them:

- A puzzle that was begun stays until it is finished, and counts for the day it is from (`Daily.due(day, over, begun)` says when
  the next one may come; each game says what "begun" means). One that wasn't begun makes way within a second of midnight, but not
  while something is typed in the box.
- The ending stays for a minute from when it shows (some games show it well after the last answer), and for as long as a window such
  as the statistics is open. Then the new day's puzzle comes.
- A puzzle that came up by itself at midnight must not be timed from midnight. Forkful, the one timed from when it opens, starts at the
  player's first press or key (`asleep`).
- Won after midnight, it still adds to the streak. `Daily.read` gives the record as it is saved and `finish` uses that one;
  `Daily.load` is for showing, with a streak that has ended as 0. Never save what `load` gave.
- Yesterday's puzzle finished in an old tab, after today's was finished in another, is added to its own day and leaves today's streak
  and `last` alone (`late` in `finish`). `Daily.put` won't save an older day's puzzle over a newer one in `<slug>:day`,
  unless that one is from a day that hasn't come here yet (begun further east, before a flight), or today's would never be kept.
  A game with totals of its own (Thereabouts) has to check for the older day as well.
- A win that starts a new streak writes down the one that ended, in the record: `was: { n, last }`, how long it was and its last day.
  Only 60 days are kept, so when the day in between is won late, `row` can't count further back than that and adds `was.n` instead.
- `<slug>:day` holds one day only, so closing or reloading the page after midnight does open the new day.

The pages load these shared scripts as `kit.js?v=<date>` (`geo.js`, `six.js` and `sem.js` too). Raise the date in every page that loads
one when a page starts to need something new in it: browsers keep scripts for 4 hours and pages not at all, so a new page would meet
the old script and stop.

`_tests/games/_daily.mjs` (`night`) tests all of it for each game, at a pretend midnight.
