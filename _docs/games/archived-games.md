# Archived Back Room games

[All notes](../../README.md)

Archived Back Room games: `e63334287a3deaa3/starhop/`, `quarry/`, `kartwheel/`, `abyssal/` and `hail-mary/` are kept
in the repo but taken off the Back Room page, the phone page (`GROUPS` in `m/index.html`) and the Parties list
(`GAMES` in `party.js`). Their files, saved data and keybinds still work if someone opens the folder directly, and
their prefixes stay in the invite routing (an old invite link opens nothing rather than the wrong game). The Online
panel still names someone who is in one (`GAMES` in `social.js`, listed without `room`, so it offers no room
invites), and the admin page keeps their names for old feedback notes (`SITE` in its script); they're left out of
the feedback box's game list (`GAMES` in `feedback.js`) and listed instead in `ARCHIVED` there, the menu of the "Ask
for a game back" form at the end of the games (see `feedback.js`), with the other archived games below. Abyssal's
questions and answers were merged into Deepword's bank in November 2026 (Abyssal's own page is unchanged). To bring
one back, restore its card, its `GROUPS` row, its feedback-box entry (moving its row from `ARCHIVED` to `GAMES` in
`feedback.js`), its `room` in `social.js` and (for Kartwheel, Quarry and Hail Mary) its `GAMES` row in `party.js`
from git history.

**Archived daily puzzles (November 2026):** `top-bins/`, `crosslet/`, `outline/`, `sleight/`, `scout-report/`,
`teamsheet/`, `deadline-day/`, `crossbar/`, `journeyman/`, `stat-duel/`, `quartets/`, `unfurl/`, `overland/` and
`back-four/`, because hardly anyone played them. They had already lost their Back Room tile, their `GROUPS` row on
the phone page and their `DAILY_GAMES` entry on 18 Nov 2026 (they sit in `RETIRED` on the Daily Puzzles page, so
their old days still count toward the overall streak and nobody's streak dropped); archiving also took them out of
the Leaderboards' Board menu and the mini badges (`gone: 1` on their rows in `GAMES` in `leaderboard.js`, which also
ends their weekly titles). They were never in `party.js`, `social.js`, the feedback box or the invite routing.
Everything else is kept: the folders and their data files (of the shared folders, `wordplay/` and `geo-data/` are
still used by listed puzzles, Mainstream and Hotspot; `football-data/` is now used only by archived ones, and is
kept for them), the `daily:<slug>` records, the stats players already have (still counted in hours and miles), their
rates in `wallet.js`, their badge art in `miles.js`, their phone thumbnails (old What's new entries show them) and
their boards on the game's own page. To bring one back, take `gone: 1` off its row, move its line from `RETIRED` up
into `DAILY_GAMES`, restore its tile and its `GROUPS` row from git history, and take its row out of `ARCHIVED` in
`feedback.js` (the "Ask for a game back" menu).

**Archived in December 2026:** the arcade games `tidewick/`, `halfsky/`, `patchwork-tower/` and `flickerwood/` and
the daily puzzles `fourcast/`, `warmer/`, `poopdle/` and `forkful/` (10 Dec 2026, the owner's call from the bottom
of the admin page's play-time list; Nearword, Hotspot, Hunch, Sudoku and Daily Puzzles, also near the bottom, were
kept). `halfsky/` was archived with them and **brought back on 15 Dec 2026** (Nico's call), a bit easier and cleaner
(see its entry): its card on the Back Room page (after Geometry Run), its `GROUPS` row on the phone page, its `GO`
entry, its Leaderboards row (no `gone`), its What's new links (out of `GONE` in `news.js`) and its place off
`ARCHIVED` in `feedback.js` were all restored the way described at the end of this paragraph, and its
`.claude/agents/` note is no longer marked archived. They lost their card or puzzle cover on the Back Room page,
their row in `GROUPS` on the phone page, their typed address (`GO` in `404.html`; every archived game got one again on 24 Dec 2026, by folder: `/fourcast`), the
Board menu, mini badges and weekly titles (`gone: 1` on their rows in `leaderboard.js`), and their Play buttons, New
game chips and "All new" covers in What's new (`GONE` in `news.js`; their old entries stay, as text); the four daily
puzzles also moved from `DAILY_GAMES` to `RETIRED` on the Daily Puzzles page, so their old days still count toward
the overall streak. None of them was in `party.js`, `social.js`, `hot.js`, the feedback box or the invite routing.

**Poopdle came back on 15 Dec 2026** (Nico's call), with its word list cleaned up (see its entry): `gone: 1` is off
its row, it's out of `GONE` and `ARCHIVED`, back in `GO`, `DAILY_GAMES` (Logic), its puzzle cover on the Back Room
page (before Mainstream) and its `GROUPS` row, and in the "En inglés" lists of the phone page and the Daily Puzzles
page; its old `daily:poopdle` records and streaks carry on.

**Forkful** (`forkful/`) was archived with them on 10 Dec 2026 and **brought back on 15 Dec 2026** with a cleaner
look (the owner's call): its cover is back on the Back Room page (after Hunch), its row in `GROUPS`, its line in
`DAILY_GAMES` (Logic), `forkful` in `GO`, no `gone: 1` in `leaderboard.js`, out of `GONE` in `news.js`, out of
`ARCHIVED` in `feedback.js` and in the generator; its saves, `daily:forkful` records and boards carried over
untouched. Everything else is kept: the folders and their data (Fourcast still loads Hunch's word lists, Warmer
`sem-data/`), saved progress and settings (their own keys and `daily:<slug>` records), keybinds, the stats players
already have (still counted in hours and miles), their rates in `wallet.js`, their badge art in `miles.js`, the
captain-only wardrobes in `cosmetics.js` (Tidewick, Patchwork Tower, Flickerwood), their phone thumbnails and
`hivefix/`'s redirect to Patchwork Tower, so an old link or bookmark still opens the game. Their `.claude/agents/`
notes say they're archived (`ARCHIVED` in the generator). To bring one back, take `gone: 1` off its row and its
folder out of `GONE` in `news.js`, put its card or cover back on the Back Room page and its row back in `GROUPS`
from git history, add its name and folder back to `GO`, take its row out of `ARCHIVED` in `feedback.js` (the "Ask
for a game back" menu), and for a daily puzzle move its line from `RETIRED` back into `DAILY_GAMES`.

**The Archive tab (December 2026):** every game in `ARCHIVED` in `feedback.js` is listed in the Archive tab on the
Back Room page and the phone page (archive.js), with its type and line from `INFO` there, and opens from it with the
player's saves. `ARCHIVED` is the one list: taking a game's row out of it when bringing the game back (the step
above) takes it out of the Archive and the "Ask for a game back" menu together, with nothing to change in
archive.js. When archiving a game, add its row to `ARCHIVED` (with `'p'` for a daily puzzle) and, if it has none
yet, a row in `INFO` in archive.js for its type and line. Starhop's **hangar shop is open** since January 1,
2027 (`SHOP_OPEN = true` above `renderHangar`): every skin shows and can be bought with shards from play. Set to
`false`, skins can't be bought and the hangar shows only owned ones, owned skins still equip, shards still add up,
and the in-run revive is unchanged. Skins are looks only, so they are slow to earn on purpose (owner decision, January
2027): 1,000 to 8,000 shards; missions pay 2,430 once in all, then flying brings in about 7 a minute.

- **Kartwheel's models (December 2026).** `kartwheel/index.html` holds the race, the cameras, the online play and
  the road itself; the shapes are in two files beside it, both made in code with `modelkit.js`, `carkit.js` and
  `scenery.js`. `racers.js` (`KartRacers(THREE)`) makes the eight karts and drivers (`kart(ch, no, far)`: three
  builds by weight, with a plainer one for karts more than 16 m from the camera) and the thrown items; the little
  driver portraits in the menus are photos of the same models, taken once. `places.js` (`KartPlaces(THREE, H)`)
  makes everything beside the road: the barriers, grandstand and fans, start arch, starter drone and the scenery of
  each track (`meadow`, `cove`, `ember`, `nebula`). Its `Field` joins repeated things into one mesh per 110 m square
  with a plainer one for far away. Only looks live in the two files: the barriers are drawn where `walls()` stops a
  kart (`WALL`, 15 m from the middle), and nothing else may stand nearer. The N64 look (the default) bakes the karts
  to sprites, uses the plainer scenery and keeps painted strips for barriers. The game writes colours straight to
  the screen, so it sets `MK.linear = false`.
- **Kartwheel's start with touch.** There is no gas button: the gas is on unless BRAKE is held. In the countdown it
  waits until 2.4 s before GO (on the gas before 2.5 s the kart stalls), so a touch player who does nothing gets a
  plain start. Holding BRAKE and letting go after the 2 gives the rocket start (`humanInput`, `stepRace`).
- **Hail Mary's pause on touch screens.** `#tPause` (top left, shown by `(pointer:coarse)` only) does what Escape does
  (`escPressed`): it opens the pause screen, which stops a practice game but not an online one, and while a quick match
  is still being searched for it goes back to the menu.
- **Quarry's saved worlds.** The list is `quarry:worlds` and each world `quarry:w:<id>`. A world that can't be read stays closed (`store.broken`),
  because opening it would save an empty one over it. Any other value that can't be read is copied to `<key>:bak` first.
- **Quarry's models (December 2026).** Everything alive in Quarry is made in `quarry/creatures.js`
  (`QuarryModels({ THREE })`, called `Art` in `index.html`): the eleven creatures and the Void Wyrm, the miners,
  your own gloved hand, the helper drone, arrows and other shots, the End crystals and XP orbs. Shapes are boxes
  measured in pixels, 16 to a block like the block pictures, and each face is painted in code by a small function
  `(x, y, z, face, box) => colour`. All the painted faces share one 1024 × 1024 picture; equal faces share a place
  in it, and when it is nearly full a new miner borrows a look that is already there, so it can never overwrite a
  creature. A miner's skin, hair, beard and eyes come from their name, the shirt and helmet from their colour.
  `Art.warm()` makes every creature once behind the loading screen. To change a creature, edit its `MOBS.<type>` and
  keep the joints it returns (`legs`, `arms`, `head`…), because `animMob()` in `index.html` moves those; sizes for
  hits and walking are in `MOBT` there and have nothing to do with the shapes. `HOLD` in `index.html` says where
  each kind of item is gripped, `poseHand()` moves the hand, and `updateShades()` draws the round pixel shadows, cut
  at block edges, in one mesh.

## Deleted, not archived

**Quizstream** (`quizstream/`, the class quiz version of Slipstream) was deleted on 25 Dec 2026, at Arjun's request: its
folder, card, phone row, address (`/quizstream`), Party row, shop items and notes are gone, and it is not in the Archive or
the "Ask for a game back" menu. Its What's new entries stay as text (`GONE` in `news.js`). Its room prefix `qz-` stays in the invite
routing (`index.html`, `PREFIX` in `m/index.html`) and must not be used again: without it an old class link would open
Rumble Karts. Question sets already shared are still in the database (`rooms/qz-<code>`) and in their makers' browsers
(`quizstream:` keys); nothing reads them. To bring it back, revert the pull request that deleted it.
