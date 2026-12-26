# account-nudge.js

`e63334287a3deaa3/account-nudge.js` · [All notes](../../README.md)

the sign-in nudge and account save (Back Room). Loaded on the Back Room page and the phone page (one
`<script defer>` in each page's `<head>`; the home page's `reveal()` also loads it), never inside a game.

**The nudge:** when the page opens and the site's Google sign-in (`account/account.js`, `window.SiteAccount`)
reports nobody signed in, a small card under the What's new strip and above the Party panel says "Sign in with
Google to save your skins, records and settings across devices", with Sign in (the normal Google popup,
`SiteAccount.signIn()`) and Not now, which hides it for 7 days (localStorage `sv:nudge`, the time it was dismissed).
It never signs anyone in by itself, isn't shown while signed in, and shows nothing on a page without the sign-in:
the phone page opened on its own has none (no top bar, so `account.js` isn't there), but inside the home page's
phone frame it uses the home page's sign-in.

**The prompt:** once per visit (sessionStorage `sv:prompt`, shared by the page and its phone frame), when
a hub page (the Back Room page, the home page after its reveal, or the phone page inside the home page's frame)
finds nobody signed in with Google, a centred card over the page asks them to "Sign in with Google to save your
account, skins and records", with **Sign in with Google** (the same `SiteAccount.signIn()` popup) and **Not now**.
It never blocks the page: Not now, Esc, the × button or a click/tap outside close it at once, nothing is signed in
automatically, and afterwards the small card is there as before (with its own 7-day quiet period). It waits while a
game layer is open over the page (an invite link) and closes itself if a game opens. Nothing is shown while signed
in, or on a page without `SiteAccount` (the phone page opened on its own). The test hook `__acctNudgeT.modal` says
whether it's open.

**Never on arrival (December 2026):** a new visitor gets to play first, so the prompt no longer opens when the hub
page does. It waits until they have opened a game and are back on a hub page (`played` in `maybePrompt`): a game
layer that opened and closed on this page (it looks every second until then), a hub page opened again later in
the same visit (sessionStorage `sv:hub`, set the first time; so also after a reload), or coming back with the
browser's Back button to a page it kept as it was (`pageshow`). The small card under What's new is unchanged and
still shows on arrival. Nothing about signing in itself, the save or the merge changed. `__acctNudgeT.played` says
whether it has seen a game. It never opens on the Back Room page loaded inside a game's own frame (`framed`); the phone page in
the home page's frame still prompts.

**The save:** while someone is signed in with Google, a whitelist of the games' localStorage keys is mirrored to the
Firebase Realtime Database (same project and rules as the games) at `rooms/sv-saves/players/<uid>` (prefix `sv`, not
an invite prefix), so they come back on another device after signing in there. The whitelist (`KEYS` and `PREFIXES`
in the file): names (`party:name`, `ol:name` and each game's name key), the Online panel's block and mute lists
(`ol:block`, `ol:mute`), its Let people join my games setting (`ol:join`) the party Public / Private choice
(`party:pub`) and the colour of the player's name tile (`nametile:v1`, see `avatar.js`), skins, colours and looks
(Slither Snake skin; Shell Crackers colour and loadout; Boostball body and accent; Chromaflage colour, shape, size,
roughness, recent colours and paint; Spire, Updraft and Props vs Hunters colour; Tumble Trials look; Showdown
avatar; Rumble Karts colour), bests and records (`coil:best`, `shellcr-rank`, `spire:profile`, `updraft:best`,
`tumble-stats`, `tumble-best-*`, `sd:pstats`, `trivium.streak`, `trivium.best.*`, `trivium.daily.*`, `g48:best`,
`gridpop:best`, `stackfall:best:*`, `melon-merge:best`), settings (difficulty, graphics, sensitivity, invert,
volume, music, mute, view, zoom, camera, laps, track, practice map, host settings, Showdown prefs, Trivium
quick-play options, 2048 options, Stackfall sand colours, Melon Merge faces, Gridpop help seen) and keybinds
(`keybinds:*`). Left out on purpose: room codes, in-progress game saves (`g48:game`, `gridpop:save`, `updraft:run`),
stats.js's `lbs:*` keys (it syncs its own record to `rooms/lb-all`), the Online panel's key pair (IndexedDB) and
seen lists, admin codes, feedback drafts, analytics ids, and this script's own `sv:*` keys.

**Everything in the node can be read by anyone signed in** (the shared rules let any signed-in browser read any
room), so nothing private goes in: every key in the whitelist is already visible to other players in-game or on the
leaderboards. Only the owner can write their node. Node format: `n` (name, 14 chars), `c` (colour from the uid),
`x`/`z`/`h` (0, required by the rules), `ts`, `v` (1), `d` (`{key: value}`, the raw localStorage strings; `.`, `#`,
`$`, `/`, `[`, `]` and `%` in a key are written as `%XX`, because Firebase keys can't hold them) and `t`
(`{key: ms}`, when each key last changed; a key in `t` but not in `d` was deleted then). Values over 64 KB are
skipped and the node is kept under about 200 KB (old Trivium daily results go first, then the largest keys). Merging: on
sign-in, and on load when already signed in, the node is read once and for each key the copy that is **further on** wins
where that can be told (`far`: bests, ratings, coins, stars; add a new record there), else the newer one (ties keep the
local one). A damaged copy never wins, and a different local copy about to be replaced is put in `sv:old` first
(`shelve`; the last one per key).

**Never lose progress:** a value that doesn't fit on this device is left alone (`SY.nofit`), never reported as deleted;
more than three keys gone at once is read as cleared storage, not as deletions; the node is written by a transaction, so a
page left open can't undo what another device saved; a failed first read is tried again after 30 s. The node is followed live while the page is open, so the save on the way out is one
message. **One browser, several people:** at sign-out the person's saves are copied to `sv:left:<uid>` and `sv:meta` gets
`out`; what changes after that is a guest's and goes to whoever signs in next, the rest is put aside and comes back with its
owner (`leave`, `handOver`). With no room to put it aside the save is paused, so nothing crosses over.
`_tests/saves.test.js` plays all of this with several pretend devices. In the merge, a key this
browser changed while the script wasn't running (a game opened on its own) is noticed by a hash of each value kept
at the last sync (localStorage `sv:meta`, `{u, t, h}`) and stamped with the current time; a key this browser has
never synced for this account has no time, so the account's copy wins over it (a new device's random defaults can't
wipe the account's skins and records), and a key the account lacks is uploaded. Afterwards changes are watched
(`storage` events from other tabs and from games running in this page's frames, a poll every 15 s, and pagehide) and
written a few seconds later, only when something changed. Nodes are read defensively (unknown keys, non-strings,
oversized values and bad times are ignored). Firebase comes from party.js (`window.Party.boot()`), and it only
writes when that account is the Google account `SiteAccount` shows; it never signs anyone in and doesn't change how
the games pick their account. When the two differ (normally just for a moment after signing in, while the panels
switch from the anonymous account) it shows "Connecting your account save…", waits for party.js's sign-in to become
that Google account and syncs then; only if that takes over 15 s does it say the save is paused, and it still syncs
as soon as they match. In the home page's phone frame, party.js uses the home page's `SiteAccount` too (waits for
its `boot()`, guesses names from it) and names its Firebase app like the home page's account.js app, so both share
one saved sign-in and the frame follows a Google sign-in or sign-out made on the home page within about a second.

**The leaderboard link:** while the page is signed in anonymously it keeps that anonymous user (party.js's), and
when a Google sign-in arrives on the page it loads `stats.js` with `data-lib` and calls `BackRoomStatsLib.link()`,
which marks the anonymous Leaderboards entry as merged into the Google one and has the Google entry take its hours
and bests (README: stats.js). Nothing happens when the anonymous account has no entry. A sign-in made on a page
without this script (Projects, Productivity, the Marketplace, the shop, `play/`) is covered by `account.js`: it marks the anonymous entry itself and
leaves a note in this browser (`lk` in `lbs:v2`, see stats.md). When this page opens signed in to that account and
finds such a note, it loads `stats.js` the same way and calls `BackRoomStatsLib.mergeLinks()`, so the hours are there
without a game having to be played first. A small "Saved to your account · just now" line sits in the card's place while
signed in, and a "Restored your skins and records from your account" toast shows once after a restore that changed
something; a restore that changed something also fires `backroom:avatar`, so a restored name tile colour shows and
is published straight away rather than after a reload.

**Limitation:** a game reads its saves when it opens, so a value restored from the account appears the next time
that game is opened (the hub pages restore on load, normally long before a game is tapped), and two devices open at
the same time only see each other's changes on their next load or sign-in. A test hook (`window.__acctNudgeT`)
exists only when `navigator.webdriver` is set. The whitelist also has `badges:v1`, which of their badges show by
their name (miles.js's picker).
