# leaderboard.js

`e63334287a3deaa3/leaderboard.js` · [All notes](../../README.md)

the Leaderboards (Back Room). A "Leaderboards" section under the games on the Back Room page and the phone page (one
`<script defer>` in each page's `<head>`; the home page's `reveal()` also loads it, because the home page doesn't
run the Back Room page's `<head>`). A **Players | Aisles | Schools** tab sits above the controls (not in a game's
own panel): Players shows the Board menu, which picks "Miles (all games)" or a game; Aisles swaps it for Aisle Miles |
Aisle Elo, which aisles.js draws (see `aisles.js`). Schools shows School Miles, which school.js draws (see
`school.js`). Going back to Players reopens the player board you had before (`lb:view` keeps it as `p`).

**The Miles board** (the first one, `view.g` `'all'`) ranks players by miles, the same "miles with us" as the status
tiers (miles.js): rank, avatar, name · seat, tier badge and the game played most, then the miles ("12,450 mi"). On
every board a row takes the colour of the player's name tile when their node carries a valid `nt` (`avatar.js`:
`learnTile` checks it, `paint` colours the row; colours only, so rows keep their height), and your own row then
keeps a ring in the page's accent in place of its tint. Hours aren't shown on this board, nor anywhere else players
can see: only the admin page shows hours. A **This week / All time** toggle sits beside the Board menu; it opens on
This week, and once someone picks the other it's remembered in the browser (`lb:span`, `'week'` or `'all'`). All
time is `BackRoomMiles.of(node).miles`, the number behind the badge (until miles.js has loaded, play-time miles
only; the board redraws when it arrives). This week is **miles from play time only**, `BackRoomMiles.HOUR` (100) an
hour, though the note under the board just says the miles come from play time, since Monday: the week starts on
Monday, so it is the dates from this week's Monday to today by the viewer's clock (the board empties at midnight on
Sunday night), plus tomorrow (a player in a time zone ahead), from the per-day history `d` that stats.js keeps on
each node (seconds per game per day, keyed by the player's own local date). Wins and bests carry no date, so they
can't be put in a week honestly and only count in All time; a line under the board says so. Each day is checked like
the hours: at most 24 hours a day, only games the boards know (at most 12 a day; stats.js keeps 8) plus `_` (the
day's time in any further games, below); a game's week can't be more than its all-time hours, nor the week more than
all the hours; players with nothing this week aren't on it. After an hours reset only days from the reset's date
count, still capped at the hours since the reset, so a reset zeroes the week straight away. Merged entries take per
game the larger week, like the hours. Parse adds `wk` (`{ <game>: seconds, _ }`), `week` (seconds) and `wtop` (the
game played most this week) to each player. The same toggle switches each game's play-time board between this week
and all time (not its other boards: a best has no date). That board (key `s`, seconds played) is labelled "Miles
from play time" (chip "Miles") and shows the seconds as miles (`HOUR` an hour, rounded down), ranked by the seconds
as before; it never shows hours or minutes. Days kept before stats.js had `_` lost the time of a ninth game and on
in a day, so a few heavy days from late October 2026 count a little short in This week (all time is unaffected).
Each game shows its boards as buttons (the play-time Miles board first, then the game's bests, best single rounds
before all-time counts) and opens on the first one anyone is on: Rumble Karts most wrecks in a round, wrecks and
round wins; Shell Crackers Elo, most kills in a match, kills and K/D; Backrooms most kills in a match, kills, K/D
and match wins (Rumble Karts also has a K/D, wrecks over times wrecked); Slipstream, which opens on **every track's
fastest lap** (one row per track, all 26: the fastest lap there, who set it and how many drivers have a time; a
track with none says "no times yet"; tapping a track opens its own board), then, with a Track menu (tracks with
times first, most drivers first, picked once the data is in, so it isn't stuck on the first track in the list), that
track's course record for each race length (3, 5 and 10 laps, the lengths the game offers, plus any other length
someone has a record for: "3-lap record"; these boards add a small line, "Race times include any track-cut penalties
(+2.5 s each).") and its fastest lap; Boostball most goals in a match, goals and match wins; Slither Snake longest
snake and cut-offs; Trivium best Daily score and streak; Showdown biggest pot and hands played (practice);
Chromaflage most hiders found in a round, hiders found and rounds stayed hidden; Spire fastest tower, fastest full
obby and towers climbed; Updraft fastest summit and best height; Props vs Hunters most props found in a round,
longest survival as a prop, props found and rounds won; Tumble Trials crowns, most crowns in a row and shows. Times
show as m:ss.mmm (survival as m:ss), counts with their unit ("12 kills").

**K/D (all time)** is worked out by the board, never read from the node: `kdkills` / max(1, `deaths`) to 2 decimals,
both checked counts (each at most half a kill a second played, and `kdkills` no more than the all-time kills),
ranked only with at least 20 kills and capped at 100.00; `deaths` and `kdkills` aren't boards of their own (`hide`
in `GAMES`; the admin page still lists them). A remembered board that has nobody on it gives way to the game's first
board with someone, but a board picked by hand on the page stays even when empty. Each board shows the top 25 and,
if you're further down, your own row after a gap; your row is highlighted with a "You" tag (you are the account
party.js signs in with, or the one stats.js last published under). The choice of board (and Slipstream track) is
remembered in the browser (`lb:view`, `{g, b, t}`). It reads nothing until the section is near the screen (or a
board is picked), then reads `rooms/lb-all/players` once; Refresh reads it again (at most every 8 seconds). That read downloads
everyone's nodes and grows with every player, so `nodes()` keeps the last one on the device (Cache Storage `lb-nodes`, without
`ge` and `ac`) and every page and game panel uses it for 5 minutes (`FRESH`) instead of downloading again, with only the
player's own node read fresh so a new best shows at once. Refresh always downloads (`_tests/boards-copy.test.js`). A smaller
summary for everyone would need new database rules or a server that writes it. One
exception, for the **"#1 all time" / "#1 this week" tags** that miles.js puts by the tier badge of whoever is first
on the Miles board (see miles.js): when a tier badge is drawn anywhere on the page and miles.js has no answer newer
than 15 minutes, it calls `BackRoomBoards.readTops()`, which makes this same read early; the section then uses it as
its own for 5 minutes (`FRESH`) rather than reading again when it's scrolled to. After every read (`take`),
`tops(people, everyone)` gives `{all, week, allTie, weekTie}`: the uids that `rows()` ranks 1 on the Miles board for
All time and for This week (all of them on a tie, plus any entry shown as one row with a leader), and that goes to
`BackRoomMiles.setTops`, so the tags can't disagree with the board. The same answer carries the **Slipstream ace**
(`ace` and `aceN`), the earned award miles.js draws: `ace(people, everyone)` counts, for each driver, the tracks
where `trackRows` names them (the fastest lap this record season, so the same checked nodes, merged accounts as one
driver, removed ones never), and gives the award to whoever leads the most, 3 or more (`ACE_MIN`), everyone tied for
most, or nobody. Slipstream's lap and record boards (not the play-time board or Elo), on the Leaderboards and in the
game's own panel, carry one line under the heading: "Slipstream ace: <name>, leading 4 tracks. It goes to whoever
holds the fastest lap on the most tracks, 3 or more.", or that it is unclaimed (the game's panel works this out
itself, since game pages don't load miles.js). The same answer also carries **Top Cracker** (`crack` and `crackN`),
the second earned award: `cracker(people, everyone)` takes the rows `rows()` gives Shell Crackers' Kills (all time)
board (the `kills` stat in `GAMES`) and gives it to whoever is ranked first, everyone tied for first, but only with
25 kills or more (`CRACK_MIN`), else nobody. That board, on the Leaderboards and in Shell Crackers' own Leaderboard
panel, carries the same kind of line under its heading: "Top Cracker: <name>, with 1,520 kills. It goes to whoever
has the most Shell Crackers kills of all time, 25 or more.", or that it is unclaimed. `BackRoomBoards` exports
`cracker` and `CRACK_MIN` beside `ace` and `ACE_MIN`. The same answer also carries the **mini badges** (`mini`, see
miles.js): `topBoards()` lists each game's main board and `gameTops(people, everyone)` its holders, from `rows()`
like Top Cracker (the same checked nodes, merged accounts as one player, removed and skipped nodes never, everyone
tied for first). The main board is the game's **Elo** board where it has one, else its first board that isn't
hidden, except where `TOP_PICK` names another: Blockstorm most kills in a match, Beatvault vault keys (of 18; levels
of 6 would tie everyone who finishes), and **every daily puzzle and Stat Duel their best daily streak** (daily wins
only count days played, and fewest-guess and to-spare boards tie at their limit). This deliberately differs from
`wallet.js`'s weekly titles, which pay for the first board that isn't hidden; keep that in mind if you change
either. `TOP_MODES` gives a game more than one badge (Stackfall: `classic` and `sand`, board ids `stackfall` and
`stackfall:sand`); `TOP_SKIP` gives none (Shell Crackers and Slipstream, whose badges are Top Cracker and the
Slipstream ace).

**Floors**, so a badge isn't handed out for nothing: an Elo leader must be above the starting rating, 1,000 (a
rating is only published after a rated match); a daily streak needs 3 days (`TOP_STREAK`); a fastest time or fewest
strokes can have a limit (`TOP_MAX`: Spire's tower under 10 minutes, a Putt Putt card at most 36 strokes, par 27
plus one a hole); scores and counts take `TOP_MIN` (Trivium 3,000 points, about five right answers by its scoring;
Slither Snake 300, a snake starts at 64; the rest are low guesses marked unchecked in the pull request), else 1.

**Fallback boards** (`TOP_FALLBACK`): a game may list boards used, in order, only while the board before has no
qualifying holder; only Updraft does (the Lodestar time, then the Crown, then the old summit).

**Capped ties** (`TOP_TIE`): when more than 5 (`TIE_MANY`) are tied at a board's cap, the game's uncapped best board
decides among them; only Escapade has one (stars of 144, then the fastest World 1 total), other capped boards
(Rampline medals, Beatvault keys) share. All these boards are bests or ratings, so all time. A game's main board
(and its fallbacks), on the Leaderboards and in the game's own panel, carries the same kind of line as the Kills
board: "Top player in Stackfall (Sand): <name>, with 90,000 pts. Whoever is first on this board holds its badge (at
least 1,000 pts).", or that it is unclaimed (each sentence its own text node, so lang.js can translate it). A new
game in `GAMES` gets a badge by these defaults with no other change. `BackRoomBoards` exports `topBoards`, `topName`
and `gameTops`. `topsOf(nodes, now)` does the same from raw nodes for the admin page. It signs in through party.js
(`window.Party`). Every node is untrusted and checked before it's shown: at most 20,000 players counted (`MAX_NODES`; past it, whoever
sorts last by account ID drops off, even in first place) and 16,000
characters a node; a node that can't be read is skipped by itself, so the rest still show (`take`; `aisles.js`,
`school.js`, `climb.js` and `hot.js` do the same); nodes from the future, from before the boards started (`EPOCH`, 21 October 2026) or not updated
for 180 days are skipped (the timestamp is checked first, so a stale node costs one comparison and doesn't count
toward the 20,000; entries are never removed from the database, so every view still downloads them all); play time
can't exceed 24 hours for every day since `EPOCH` (a node claiming more is skipped); running counts can't exceed a
rate per second played in that game (`rate` in `GAMES`, e.g. half a kill a second), and each stat has a range (Elo
100–3000, Updraft height up to 1005 m and a summit no quicker than 2 minutes, a Spire tower no quicker than 20 s and
the full obby no quicker than 2 minutes, a Slipstream lap no quicker than the track's length, as the game builds it,
at 120 m/s, the game's hard speed cap (`VMAX` 92 m/s × 1.3, which boost and DRS can't pass; real best laps average
60–80 m/s), from `TRACKS`; Slipstream's fastest laps and course records count laps with a corner cut too, so for
those the floor is half of it, `CUT_FLOOR`, which still throws out impossible times); a best single round has a cap
(most kills in a Shell Crackers match 30, the first to 25 wins; Backrooms 80; Rumble Karts wrecks in a 3-minute
round 60; Boostball goals in a match 40; Chromaflage hiders in a round 7 and Props vs Hunters props 15, a full room
less one; Props vs Hunters survival 900 s, the longest hunt) and can't be more than the player's all-time count it's
part of (`le`; it's dropped if there's no such count); a Slipstream course record needs 1–20 laps, must be no
quicker than the track's quickest lap times the laps and no quicker than the player's own fastest lap there times
the laps (every lap of a race is also a lap time, so a record with no lap time is dropped); Slipstream's lap and
race records are read for the current **record season** only (`SLIP_SEASON`, 2 since the reset of 17 November 2026,
`SLIP_RESET`): `parse` takes only this season's names (`lap:s2:<track>`, `clap:s2:…`, `rec:s2:<track>:<laps>`,
`crec:s2:…`) and hands them on without the season (`lap:<track>`…), so the boards, the drivers-per-track counts,
miles.js and the admin page all see this season and nothing older, an empty board says "yet this season", and the
lap and record boards carry a small line saying when the records were reset and that Elo and play time were kept (to
reset again, see stats.js, "Record seasons"); unknown games, stats and tracks are ignored; at most 240 stats per
game; names are cleaned, run through social.js's word filter and only ever set as text. To add a game, add a row to
`GAMES` (folder, name and its stats: key, label, format, unit, range and, for running counts, a rate, or for a best
single round the all-time count it can't exceed); for a new Slipstream track, add it to `TRACKS`. `low: 1` ranks a
count lowest first (the daily puzzles' fewest-guess boards; the key must also be in stats.js's `LOWER`),
`grp: 'Daily Puzzles'` puts a game in that group of the Board menu (the menu has a Games group, then Daily Puzzles),
`gone: 1` marks an archived game (the fourteen puzzles under Archived Back Room games below): its numbers are still
checked and still count toward hours and miles, and its own page still shows its boards, but it is left out of the
Board menu, of `topBoards()` (no mini badge) and of `wallet.js`'s `boardTops()` (no weekly title payout), and never
counts toward the cap of 3 (a board remembered in `lb:view` from before falls back to Miles), and `rateOf: 'daily'`
checks a count against the seconds of every Daily Puzzles game together (the hub's `done`, as the hub page is only
open for seconds). A node with more than 160 games is skipped (stats.js keeps at most 160, `MAX_GAMES`; it was 40
before the daily puzzles). A test hook (`window.__lb`) exists only when `navigator.webdriver` is set. Loaded with
`data-lib` (the admin page does this), it exposes its checks, `GAMES`, `TRACKS` and formatters as
`window.BackRoomBoards` and stops before adding anything to the page.

**One person, two accounts:** an anonymous entry whose owner merged it into a Google account (its own `to`, and the
Google node's `al`, both written by stats.js) is left out, since the Google entry already has its hours; an entry
the admin merged into another (a signed `a`, below) is shown as one row with it, each account's own play added up
(hours from batches add; legacy time from before batches, which accounts in one browser may share, counts once;
running counts like kills, wins and goals add when the two accounts never shared a device, else the larger; Elo,
best scores, fastest times and other bests the better; K/D worked out again), so merged miles add back what each
account earned; this week adds up for two version-2 nodes, else the larger. Running counts are the stats with a
`rate`, or `sum: 1` for ones that only go up but have none (hands, towers, crystals, crowns, shows) (`collapse`,
also used by the admin page, which lists merged entries marked).

**Hours resets:** play time can be set back to zero from the admin page. Totals only ever grow (stats.js adds each
device's new seconds and never lowers a total), so a reset is a zero point: the seconds each game had at that
moment, subtracted from then on (personal bests are untouched). Resets are stored at
`rooms/lb-rs/players/<admin's uid>` as `r`, the JSON of `{ <uid>: { t, b: { <game>: seconds } } }` (no `b` means the
reset was undone), with `sig`, an ECDSA P-256 / SHA-256 signature of `r` made with the admin key (the same key pair
as `adminkey.js`'s ECDH one). Anyone can write a node there, so only nodes whose signature checks out against the
public key in `adminkey.js` count, and for each uid the latest `t` wins. The same entries can also remove an account
from the boards altogether (`h: 1`, for fake or junk accounts): every board skips it, while the admin page still
lists it, marked Removed and left out of its totals, with a button to put it back; or say an account is the same
person as another (`a: <uid>`, one row; one step only, so a merged account can't itself be a target). Older copies
of leaderboard.js ignore `a`, `to` and `al` and show every entry.

**Picked badges:** `tops()` also gives `miniAll`, each game's leaders before the cap (archived games left out), so
miles.js's badge picker can offer every game a player leads; `mini`, the cap, its lines on the boards and
wallet.js's weekly titles are unchanged, except that a game's board now tells a leader over the cap that they can
still pick its badge to show. After each read, every node's `bp` is handed to `BackRoomMiles.learnPick`.

**Ranked | Unranked | Total:** every score board of a game (not Miles, and not a game's play-time board, which no
mode changes) has a three-button filter (`.lbd-mode`, on the section and in the in-game panel) that starts on Ranked
on every visit. Ranked is the board as it always was (`g`). Unranked shows the same stats from the node's `gu` (see
Ranked or unranked under `stats.js`), checked by the same rules as ranked ones (`checkStats`, with the same play
time as the limit for a count); Total adds the counts of the two (stats with `rate` or `sum`), takes the better of
the two bests and works K/D out again from the summed kills and deaths (`modeRows`, which makes copies of the ranked
rows with `g` replaced and `base` pointing at the original, so tier badges and tags on a row are still the player's
ranked ones). Elo is ranked only: it has no unranked board, and Total shows the rating. The Top Cracker, Slipstream
ace and game-badge lines only show on Ranked, since the ranked boards decide them; `tops`, `ace`, miles and
everything in `BackRoomBoards` never read `gu`. Admin merges fold `gu` like `g`. Unranked scores only exist from
December 2026 on: before that, unranked play wasn't recorded.

**Signed ratings (January 2027):** a game listed in `SIGNED` (`{ '<folder>': 1 }`) shows the rating the game server
signed (`sg` in the entry, see `elo.md`) on its Elo board instead of the page's own number, and nobody without one is
on that board. `SIGN_KEY` is the server's public key, as its `/key` address gives it. Each signature is checked once,
in the browser, before the list is read (`vouch`), so anything else that calls `parse` on raw entries and uses `elo` has to
wait for `vouch` first, as the wallet and the admin page do. `SIGNED` is empty for now, so every board is as it was.
Listing a game that already has a board empties it until its players have played again: that is an owner's choice.

**Spanish.** `leaderboard.js` adds its own words to `lang.js` (the `es` map near the top). A new board needs Spanish for
its `l`, `chip` and unit: the first two go in that map (or are covered by a `{n}` pattern in it), a unit goes in
`UNIT_ES`, because `fmt()` writes the unit in the player's language itself. The boards are drawn again when the language
changes. The board's title is built from separate text nodes (game name, dot, board name), so each part translates by
itself. Game, track and character names stay in English. `Classic` and `Finished` are left out when a page only borrows
the script (`data-lib`), because Slipstream uses those words for other things. `_tests/boards-spanish.test.js` fails
when a board has no Spanish.
