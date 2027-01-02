# stats.js

`e63334287a3deaa3/stats.js` · [All notes](../../README.md)

play time and personal bests for the Leaderboards (Back Room). Every active Back Room game loads it with one line in
its `<head>`, `<script src="/e63334287a3deaa3/stats.js" data-game="<folder>" defer></script>`; it runs inside the
game page, so it works the same when the game is opened directly or inside the home page, phone page or party layer.
Play time: a second counts while the tab is visible and there was a real key, click, touch, mouse movement or
gamepad input in the last 30 seconds (made-up events and the still "mouse moves" browsers send when the page changes
don't count); a quiet stretch after that (thinking, a cutscene, waiting for the next round) is held back and counts
once the player touches something again within 2 minutes, and is dropped if they don't (they walked away) or the tab
is hidden. Only one tab or window of the browser counts at a time, the one with the latest input (localStorage
`lbs:tab`, a claim renewed every second), so two Back Room windows side by side don't count the same minute twice.
At most 24 hours a day are counted for all games together. Bests come two ways. Some it reads from what the game
already saves (`READ` in the file): Slither Snake `coil:best` (longest snake), Shell Crackers `shellcr-rank` (Elo,
once you've played a rated match), Updraft `updraft:best` (best height, fastest summit), Spire `spire:profile`
(fastest full tower, towers climbed), Tumble Trials `tumble-stats` (crowns, shows), Showdown `sd:pstats` (biggest
pot and hands played in practice) and Trivium `trivium.daily.*` and `trivium.streak` (best finished Daily score,
best Daily streak). The rest come from one-line hooks at the moment it happens in the game,
`window.BackRoomStats && BackRoomStats.add('kills', 1)`: Shell Crackers kills (practice and online, not the training
range), Rumble Karts wrecks and rounds you top, Backrooms 1v1–4v4 kills and match wins (against the Entity and
online), deaths in those three games (`deaths`: Shell Crackers when you're cracked, again practice and online only;
Backrooms when the Entity or another player gets you; Rumble Karts whenever you're wrecked, lava included) and, next
to each kill hook, `kdkills` (the same kills or wrecks again, counted from the day deaths started being counted, so
the K/D board isn't thrown off by kills from before; each game's own scoreboard also shows this match's or round's
K/D next to the kills: Shell Crackers' standings table, the Backrooms results screen and the player's own row in
Rumble Karts' results), Boostball goals and match wins, Slither Snake cut-offs, Props vs Hunters props found and
rounds your team wins, Chromaflage hiders found and rounds you stay hidden, and Slipstream's fastest lap per track
(`BackRoomStats.min('lap:<track id>', seconds)`, every completed lap, including laps with a track cut: the game's
penalties only add to the race time). Bests from a single round or race come from the same kind of hook with `max`
(or `min` for times), next to the running counts: Slipstream's course record per track and race length
(`rec:<track id>:<laps>`, the full race time with any track-cut penalties added, as in the results, for a race you
finished over every lap; `onFinish`), Rumble Karts' most wrecks in one round (`rwrecks`, counted per round id),
Shell Crackers' and Backrooms' most kills in one match (`mkills`; Backrooms counts the Entity in practice and
players online), Boostball's most goals in one match (`mgoals`, from the match's own goal count), Chromaflage's most
hiders you found in one round and Props vs Hunters's most props you found in one round as a hunter (`rfound`), Props
vs Hunters's survival as a prop in seconds (`survive`, the game's own `res.surv`: when you were found, or the whole
hunt if you weren't), Spire's fastest full obby (`obby`, all 49 stages in one go from stage 1; a run continued from
a checkpoint doesn't count) and Tumble Trials' most crowns in a row (`crownrun`, solo and online shows, counted
within one visit to the page). The hooks only record; they don't change the games. The API is `add(stat, n)` (a
running count, at most 100 at a time), `min(stat, value)` (a time: lower wins) and `max(stat, value)`; stat names
are short lowercase words (`a-z`, `0-9`, `:`, `-`), and a name starting with `lap:` or `rec:` or listed in `LOWER`
(`tower`, `summit`, `obby`, `total`, Putt Putt's `card9`, and the daily puzzles' `fewest`, `guesses`, `tries`,
`fastest`, `fast-easy`, `fast-medium`, `fast-hard`) is lower-wins; `LOWER` is one list for every game, so a name in
it must mean lower-wins in every game that uses it. At most 240 stats are kept per game (`MAX_STATS`; Slipstream can
have a lap, a clean lap and six course records on each of 26 tracks).

**Record seasons (how a game's records are reset for everyone):** nobody can delete other players' nodes, so a reset
is done with names. `SEASON` (`{ slipstream: 2 }`) lists the games whose record stats (names starting `lap:`,
`clap:`, `rec:` or `crec:`) carry a season. The game still calls `BackRoomStats.min('lap:<track>', t)`; `bump`
stores it under this season's name, `lap:s2:<track>` (`seasonKey`). A stored record with no season in its name
(season 1) or a lower season is `retired`, and `cleanG` leaves retired names out. The browser's store (`load`), the
node as read in `apply` and an anonymous account being merged in all go through `cleanG`, so the old records are
gone from the browser's store as soon as a page with this file loads and from the player's own node at that page's
first publish (about a minute into play, in any Back Room game), without touching `s`, `elo`, the game's other stats
or any other game; that also frees their places under the 240-name cap, which old and new names together could pass.
Nothing brings them back: the "never below what this browser last saw" rule (`hw`) is for seconds only. A page from
before the reset that is still open keeps writing season-1 names; a page with the current file strips them from the
shared store the next time it saves and from the node the next time it publishes, and leaderboard.js never reads
them, so they can sit in a node for a while but never show. A name from a season above this file's (a newer copy of
the file in another tab) is kept. Slipstream is on season 2 since 17 November 2026.

**To reset Slipstream's records again:** raise `SEASON.slipstream` by one here, set `SLIP_SEASON` in leaderboard.js
to the same number and `SLIP_RESET` there to the date; the game doesn't change (leaderboard.js warns in the console
if the two numbers differ on a page that has both). Only ever raise the number. A reset can't be undone by reverting
the change: each player's old records are deleted from their node the first time their browser publishes with the
new file. It also takes away the miles those records were worth (miles.js works from what leaderboard.js reads)
until the player sets new times.

**Counting once, and only up:** the browser keeps the seconds it hasn't sent yet, and each publish sends them as a
batch that is *added* to the node's totals in a Firebase transaction (an atomic read-modify-write), never its own
idea of the total. So two devices or browsers on one account add up, instead of each writing its own total over the
other's (which made totals go up and down and kept only the larger device's time), and a browser never hands its
time to the next account it signs in with. Each batch has an id (its time in ms) and the node keeps the last batch
id from each device (`q`), so a batch that reached the database but wasn't marked sent (the page closed mid-way) is
never added twice; a batch made under another account (a sign-in or sign-out since) goes to the current account
unless that account's node already has it. Totals never drop below what the browser last saw committed (`hw`), so an
older copy of stats.js still open somewhere can't lower them for good. Saved in the browser under localStorage
`lbs:v2` (`{un: {<folder>: seconds not sent}, ud: {YYYYMMDD: {<folder>: seconds}}, d: day, ds: seconds counted that
day, b: {<folder>: {<stat>: best}}, tc: {<folder>: seconds this browser ever counted}, out: the batch being sent {u,
id, g, d}, hw: [[uid, {<folder>: seconds}]…] (last committed totals, 4 accounts), v1, lk, lkd}`), `lbs:dev` (this
browser's device id) and `lbs:uid` (the account it last published under).

**The connection (December 2026).** Firebase allows a limited number of connections at once for the whole site (100 on its free
plan), so a page keeps one only while it uses it. The hidden side frame that saves play time goes offline 5 seconds after each
save (`rest()`) and back online for the next one (`wake()`); while `BackRoomStats.conn()` has lent it to the leaderboards or a
game's records it stays open for 45 seconds (`LEND_MS`), so call `conn()` again before each new read instead of keeping what it
gave you. When stats.js borrows a relay game's own database object, `netrelay.js` does the same for it (its notes). A save made
while the page closes may now need to connect first and not finish; the batch then waits in the browser for the next publish, as
it always did when the page was not connected.

**Before this version** the browser kept running totals in `lbs:v1` (`{g: {<folder>: {s, <stat>}}, d, ds, dy}`),
shared by every account used in that browser; on the first load of this version its bests become `b` and its seconds
are folded in once, into the account in `lbs:uid` keeping the larger (the old rule), or added to the first account
it publishes under if it never published. `lbs:v1` is left alone. Published at most once a minute while something
changed, and when the tab is hidden or the page closes (if already connected; otherwise the batch waits in the
browser for the next publish of any game), to the Firebase Realtime Database (same project and rules as the games)
at `rooms/lb-all/players/<uid>` (prefix `lb`, not an invite prefix): the shared rules only let a browser write its
own node, need `n, c, x, z, h, ts` (`x`/`z`/`h` always 0) and refuse names longer than 14 characters, so the node is
`n` (the Online name `ol:name`, else the Google account's first name, else the party name, else a game's saved name:
the same order as the Online panel; a rename on the Back Room page reaches an open game as a `storage` event and the
game republishes about 1.5 s later, at most every 10 s and only once it is already connected), `c` (colour), `ts`
(server time), `v` (2; nodes still written by the older version say 1 and read the same), `st` (the seat tag from
social.js, for convenience; readers work it out from the uid), `g` (`{<folder>: {s: seconds, <stat>: number}}`, `s`
being the account's total over every device), `d` (play seconds per day per game for the last 30 days,
`{YYYYMMDD: {<folder>: seconds, _: seconds}}` by the browser's local date; at most 30 days and 8 games a day, and
the time in any further games that day goes into one `_` entry for all of them (`DAY_REST`; before it, a ninth
game's time was simply left out of `d`), so a day's total is complete for the Leaderboards' This week board even
when it isn't split by game past the first eight; at most 24 hours a day, `_` included; the oldest days are dropped
until the whole node fits in 14,000 characters, not counting signed ratings, under leaderboard.js's 20,000 limit), `q`
(`{<device id>: last batch id}`, the 12 most recent devices), `lg` (`{<folder>: seconds}`, the totals as they stood
when this version first wrote the node: "legacy" time, which may overlap between accounts used in one browser, so a
merge keeps the larger of it instead of adding), `al` (`{<uid>: ms}`, anonymous accounts merged into this one, at
most 8), `to` (on an anonymous account's node: the account it was merged into) and, only when the account it
publishes under is a Google sign-in (not anonymous: the hub page's `account.js` sign-in that party.js reuses, or the
game's own Firebase user), `ga: 1` (who it is only goes in `ge`, below, because anyone signed in can read the node);
`av`, the player's edited avatar as a code (see `avatar.js`; taken from this browser's `avatar:v1` when it is for
this account, else kept as the node has it); and `nt`, the colour of their name tile (`'t1:<index>'` or `'t0'`, see
`avatar.js`; taken from this browser's `nametile:v1` only when it is for this account and the account is a Google
sign-in, else kept as the node has it). The admin page reads `d`, `ga` and `ge` (it skips `_`, which isn't a game);
the Leaderboards read `d` for This week and ignore `ga` and `ge`. Older copies of stats.js still open somewhere drop
`_` when they next write the node (their `cleanDays` doesn't know it), which only loses that overflow time from `d`,
never from the totals. The node is never removed on disconnect, because it is the player's entry; clearing the
browser doesn't wipe it either (only unsent seconds live in the browser). The older version overwrote the whole
node, so while a tab with it is still open it can briefly lower a total or drop `q`, `lg` and `al`; the next publish
of this version puts the total back.

**Linking accounts:** the games sign in anonymously, and signing in with Google on a hub page makes a new account,
so before this version the anonymous account's entry stayed on the boards as a second row with the same name (its
hours were usually also in the Google entry, because the browser's record was shared). Now account-nudge.js keeps
the anonymous user the hub page had and, the moment a Google sign-in arrives on that page, loads stats.js with
`data-lib` and calls `BackRoomStatsLib.link()`: it writes `to: <Google uid>` on the anonymous node while it can
still act as that account (a second Firebase app in memory, given that user with `updateCurrentUser`), then the
Google node merges it in its next transaction (time counted since batches is added, legacy time keeps the larger,
bests the better, `al[<anon uid>]` set; done once, and remembered in `lbs:v2` as `lk`/`lkd`). The top bar's
`account.js` does the first half for a Google sign-in on any page: it remembers the anonymous user it had, asks for
that user's token before the switch is over, and with two plain web requests to the database reads the entry,
notes it in `lk` and only then writes `to` on it; `signIn()` waits for that, 1.5 s at most. It writes nothing when the entry has no play time, already belongs to
another account, or `lbs:v2` can't be read (so the note couldn't be kept), and a failure never gets in the way of
signing in. The second half is the next publish of any game, or `mergeLinks(P, G)` when a hub page opens.
Tests: `_tests/signin-hours.test.js`. leaderboard.js leaves
an entry out only when both sides agree, so nobody can hide someone else's. Entries split before this version can't
be linked this way (the anonymous sign-in is gone from the browser); the admin page suggests them and can merge
them. Firebase: inside the home, phone or party layer it borrows that page's sign-in (`window.parent.Party`), so
it's the same account the panels show (looked up again at every publish, so a Google sign-in on the hub page while a
game is open is followed); if the game is online it uses the game's own Firebase; otherwise, after a minute, it
loads the SDK in a hidden same-origin frame and signs in there (the same saved sign-in, so the same uid), so it
never touches the game's own Firebase globals (Trivium's are another project).

**Everything is self-reported by the player's own browser**, so someone with developer tools can write any numbers
into their own node; leaderboard.js checks and caps what it shows, but it isn't cheat-proof. To add a stat for a new
game: load stats.js in the game with its folder name, then either add a reader to `READ` for something the game
already saves or add a one-line hook where it happens, and give the game a row in `GAMES` in leaderboard.js. A test
hook (`window.__lbs`) exists only when `navigator.webdriver` is set.

**Email and Google name (`ge`):** on a Google account, each publish carries the account's email and display name sealed
to the admin key (`adminkey.js`'s `BackRoomSeal` of `{ k: 'ge', e, g, u: uid }`, about 250 characters, loaded only when
there's something to seal), sealed once per account and name in each browser (localStorage `lbs:ge2`: the uid and a hash of the name) and otherwise kept
as the node has it; only the admin page opens it. Never on anonymous accounts, and never in the clear. Until December 25,
2026 the display name was in the node in the clear, as `gn`: it goes with that player's next publish, so nodes of people
who haven't played since still have it (only they, or an owner in the Firebase console, can change them).
An account with no display name is called by a name it typed or a game saved, else Player, never by its email (the same in
social.js, party.js, aisles.js and account-nudge.js).
`_tests/private-names.test.js` checks that no name or email is readable.

**Miles kept across a records reset (`sx`):** before a game's retired record names are dropped (Slipstream's season
1), each write folds them into `sx` on the node, `{ slipstream: { l: { <track>: best lap }, r: race records } }`,
only ever added to (the quicker lap, the larger count; accounts merged in bring theirs) and carried on in every
write. leaderboard.js reads `sx` and any retired names still on a node not written since the reset (`p.sx`, for
miles only, never shown on a board), and miles.js counts per track the better of that lap and this season's, and the
larger of the two record counts, so a reset never takes miles away. The node also carries **`bp`**, which of their
badges the player picked to show (miles.js, localStorage `badges:v1`): `'p1:…/…'` or `'p0'`, kept like `nt` (this
browser's pick for the account, else what the node has; any account, not only Google). `localBp` is on the test
hook.

**Ranked or unranked:** every game with this file gets a Ranked | Unranked switch (a two-button radio group,
`#brlb-ranked`) right beside its Leaderboard button, wherever that button goes (in the menu, in the pinned copy at
the bottom right, or in the corner for canvas games; none where `data-board="off"`). The choice is per game and per
browser, in localStorage `ranked:v1` (`{ <folder>: 0 }` for the games set to unranked; ranked is the default), and
flipping it shows a short note at the top of the screen. Unranked play counts play time the same as ranked play
(time played, not how well; seconds and miles are never split by mode), and its scores are kept apart from the
ranked ones: `BackRoomStats.add/min/max` write to this browser's unranked stats (`bu` in `lbs:v2`, the same shape as
`b`), which are published as `gu` beside `g` in the player's node (`{ <folder>: { <stat>: value } }`, never seconds
and never `elo`; merged like `g`, the better or larger value winning; kept under 1,600 characters by dropping the
game with the most stats first, so it can never crowd out play time). Nothing but the Leaderboards' Ranked |
Unranked | Total filter reads `gu` (see `leaderboard.js`): miles, tiers, #1 tags, badges, the Aisles and the admin
page all still go by `g` alone. `elo.js` leaves the rating alone (unless another player in the match chose Ranked,
see Ranked wins under `elo.js`; the note shown when Unranked is chosen in a rated game says so), and a new best that
a READ game saves while unranked goes to `bu` and is noted in `ranked:skip` (`{ <folder>: { <stat>: value } }`), so
it is passed over for the ranked boards from then on and only a later, better result in ranked play reaches them (a
running count a game saves itself, `READ_SUM`: Spire's towers, Updraft's summits, Tumble Trials' crowns and shows,
Showdown's hands, goes to `bu` by how much it grew; the `elo` stat is never passed over: elo.js only moves it in a
rated match).

**Held results:** in the games `elo.js` rates (`RATED`), an Unranked player's match may still turn out ranked, and
nothing knows until the match is reported. So there, results added while Unranked wait in `hl`
(`[folder, stat, value, how, time]`, at most 300) and are filed when `elo.js` calls `BackRoomRanked.settle(ranked)`
for the match: to `b` when another player's choice made it ranked, to `bu` otherwise. Results a game adds in the 4
seconds after a verdict follow that verdict (some games count the win after reporting), and results with no verdict
after 15 minutes (solo practice, a match left early) go to `bu`. Known limits: practice results from the 15 minutes
before a forced-ranked match are filed with it as ranked, and a count a game saves itself (READ) stays unranked in
such a match. An older cached copy of this file doesn't know `bu`, `hl` or `gu` and drops them when it rewrites the
store or the node; this browser's unranked stats come back at its next publish with the current file. Switching runs
`readGame` first, so what was earned before the switch counts under the mode it was earned in. Other scripts use
`window.BackRoomRanked` (`{ game, on(), set(bool), pref(), match(bool), settle(bool) }`) and the `backroom:ranked`
event (`{ game, ranked }`).

**Ranked wins:** an online game whose players share their choice can call `BackRoomRanked.match(true)` while someone
else in the match chose Ranked (and `match(false)` when that stops or the match is left; Boostball and Shell
Crackers do, see their entries; the other rated games get the rule for the rating alone from `elo.js`). While it is
set the match counts as ranked in this browser too: `on()` is true, the switch shows Ranked, and stats and the
rating count; nothing is saved, `pref()` still gives the player's own choice (which is what a game should send to
the others), and choosing Unranked during such a match changes the saved choice but the match stays ranked, with a
note saying so.
