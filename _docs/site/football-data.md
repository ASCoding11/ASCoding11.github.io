# football-data

`e63334287a3deaa3/football-data/` · [All notes](../../README.md)

shared data and code for the daily soccer games (Deadline Day, Journeyman, Scout Report, Crossbar, Teamsheet, Back
Four, Stat Duel, Top Bins). `players.js` sets `window.FOOTBALL`: `LEAGUES` (country of each league; Monaco counts as
France, Swansea/Cardiff as England, Canadian MLS clubs as MLS), `NATIONS` (`[name, continent]`), `CLUBS`
(`[name, league, colour 1, colour 2]`: clubs are drawn as two-colour chips we picked, never badges), and one row per
player: `[name, nation, GK/DF/MF/FW, birth year, shirt number at his main club (0 = not sure), career, aliases,
extra]`. The career is first-team spells in order, `CODE start-end;` with `~` for loans, `2023-` for "still there at
the start of 2025-26", and a `+` token meaning the list is incomplete (those players stay out of Journeyman and Back
Four). Extra facts: `main:` (main club when it isn't the longest spell), `wc:` (World Cup-winning squads, up to
2022), `bdo:` (Ballon d'Or, up to 2025), `caps:`/`ig:` (men's caps and goals, only for players who have finished
with their country), `plg:` (Premier League goals, only for players who have left it). Everything is as of 2025 and
only facts we were sure of; anything doubtful was left out. `kit.js` (`window.FBK`; the pages load it as
`kit.js?v=<date>`: raise that in all eight when a page starts to need something new in it, because browsers keep scripts
for 4 hours and pages not at all, so a new page would meet the old script and not start) builds the top bar, How to play
and Stats modals, the player picker (accents, case and punctuation ignored; unique surnames and listed aliases like
"Mbappe" or "CR7" work), shares, and the storage contract: `daily:<slug>` = `{v:1,
days:{YYYYMMDD:{done,win,score,tries,time}} (60 days), played, wins, streak, maxStreak, last, dist, was?}`; the daily
puzzle is `dailyIndex(n, slug)`, a fixed shuffled order walked one per day from 2026-11-01 (#1), so nothing repeats
until every puzzle has been used. A puzzle opened before midnight stays that day's: the game calls `openDay()` as it
opens the daily puzzle, and `day()` is used for what it saves, counts and shares (`today()` is the real date). On a later
day the new puzzle opens when the player comes back to the page or closes the stats (`newDay` in `setup`), unless the
old one is half played. The streak follows the same rules as every daily puzzle's ("At midnight" in `daily-puzzles.md`):
`liveStreak` is what is shown, and what is saved is never cut short just by opening the page. `cats.js` (`window.FBCAT`) defines the grid/group categories (`c:` club, `n:`
nation, `l:` league country, `wc`, `wy:` World Cup year, `bdo`, `d:` birth decade, `y:` birth year, `p:` position).

**After any data edit run `node e63334287a3deaa3/football-data/check.js`**: it checks clubs/nations, careers in
order, that every name and alias finds its player, that each transfer matches the career, that every Crossbar square
has 3+ answers and every grid can be filled with 9 different players, that Back Four groups are exclusive, line-ups
have 11 matching the formation, and that no daily repeats too soon. `crossbar/grids.js` and `back-four/puzzles.js`
were generated from `players.js`; if you change a player, the checker tells you whether any of them broke. A test
hook (`window.__fb`, `window.__game`, and `?day=YYYYMMDD` to fake today) exists only when `navigator.webdriver` is
set.
