# elo.js

`e63334287a3deaa3/elo.js` · [All notes](../../README.md)

ranked ratings (Elo), one per game, for the online games that end with a winner: Boostball, Rumble Karts, Backrooms
1v1–4v4, Battle Royale, Slipstream, Turbo Trail, Tumble Trials, Chromaflage, Props vs Hunters, Puffer Party,
Deepword's Brawl, Lokop, Sky Duel, Dark Splash and Keyed Up (not its handicap races). Shell Crackers keeps its own older rating (`shellcr-rank`,
`rooms/sc-ratings`) and doesn't load this file; the maths here is the same as its. Each game loads it next to
stats.js (`<script src="/e63334287a3deaa3/elo.js" data-game="<folder>" defer></script>`) and calls
`BackRoomElo.report({ id, won, opp: [{ u: uid, s }, { bot: 1, s }] })` once where its online match or round ends
(search each game for `BackRoomElo`): `opp` is everyone you played against, not teammates, and `s` is your result
against that one opponent (1 beat them or your team won, 0 lost, 0.5 drew), so team games give every opponent the
same `s`, races and free-for-alls go by finishing place, Battle Royale counts everyone already out as beaten and
everyone still alive as a loss, Tumble Trials rates once per show (when you go out or the final ends), and in
Chromaflage a seeker beats each hider that was found while a hider beats the seekers by staying hidden. Hush Pools
is co-op, so it has no opponents in that sense: when an online party escapes, each player is compared with each
teammate by what they did for the party (`runScore`: 10 a rescue, 4 a valve opened or the keypad solved, minus 6 for
each time they went down), and the one with the higher score "beats" the other (equal is a draw). The change is the
usual Elo one (K 36 for the first 10 matches, then 24), averaged over the opponents and multiplied by the number of
real opponents (×1 for one, 25% more for each extra, at most ×3); bots count as rated 1000, and a match with no real
opponent isn't rated, so practice and bot-only rooms never move a rating. Everyone starts at 1000 and stays in
100–3000. `id` stops a match being rated twice (results screens can be drawn more than once). An hour in one game never takes a
rating more than 300 points below where the hour began (`hour()`, in this tab), whatever the room says. Storage: this
browser's `elo:<folder>` (`{ r, g, wn, pk, uid }`) and the Realtime Database at `rooms/elo-<folder>/players/<uid>`
(`n, c, x, z, h, ts` as the shared rules need, plus `u`, the player's Ranked | Unranked choice for the game, and
`r, g, wn, pk` once a match has been rated), written by the player's own browser; on load the account's saved rating
wins, unless this browser holds more matches of the same player's (one that never reached the account, or a guest's who has now
signed in with Google, `an`), and nothing is written until the account's rating has been read (`synced`), and opponents' ratings are read from their nodes when a match is reported (up to 8 seconds, `READ_MS`; one that doesn't come by then counts as 1000).
Reading them takes a moment, and a page closed right after the result used to lose the match. So `report()` first writes
the match down in this browser's `elo:due:<folder>` (a list, at most five, none older than a week) and crosses it off
once it has counted. One still there after ten seconds (`DUE_MS`) was left by a page that has gone, and the game's next
page rates it, once, when it has signed in and read the account's rating (`rateDue`; in most games that is when it goes
into a room). A match that ends meanwhile is rated at the same time (`lateBusy`), because a game reports it only once.
A written-down match counts only for the account that played it. So, like every Back Room stat, it
is self-reported and not cheat-proof. It never signs in or makes a Firebase app itself (it uses the game's), and
every call swallows its own errors, so it can't stop a game. After a rated match a small pill at the top shows the
new rating and the change. stats.js reads `elo:<folder>` into the game's `elo` stat (the list of folders is next to
`READ`), and leaderboard.js has an Elo board first for each of these games (for Slipstream, after its lap and record
boards); as with Shell Crackers, the board keeps the best value it has seen, so it shows a player's highest rating.
To rate another game: add the script tag and one `report` call, add its folder to the list in stats.js, and add the
Elo row to its entry in leaderboard.js.

**Signed ratings (January 2027):** in a game on the relay, `report()` also sends the result to the game server
(`NetRelay.result`). Once the players' pages agree on it, the server works out the change itself and answers with a
signed rating, `sg`: `v1.<what it says>.<signature>`, where what it says is the game's folder, the account, the rating,
matches, wins, peak and time. It is a second rating beside today's, starting at 1000, and never changes `r`, `g`, `wn`
or `pk`. It is kept in `elo:<folder>` and on the rating node, always the newest of the two (`newer`, `keepSigned`), and
only if it is for this account and this game. An answer can come after other matches were saved, so only `sg` is written
then, never the whole node (a transaction on `<account>/sg`), and one that comes before the account's rating could be read
waits for it (`early`). So a guest who signs in to a Google account that already exists starts a
new signed rating there. A match needs an `id` that is the same on every player's page; without one it isn't sent. With
no answer (the relay is off, the game isn't on it, or the server has no signing key) everything works as before.
`stats.js` copies each game's `sg` into the board entry, and `leaderboard.js` can show it (`SIGNED`, in its notes).

**Ranked or unranked:** a match in a game the player has set to Unranked (the switch from `stats.js`, below) isn't
rated when everyone else in it chose Unranked too: `report()` gives null, marks the match as handled, and the pill
says "Unranked match · rating unchanged"; `BackRoomElo.ranked()` tells a game which mode it is in.

**Ranked wins (December 2026):** one Ranked player makes the match ranked for everyone in it, in every rated game.
Each player's own choice is kept on their rating node (`u: 0` Ranked, `u: 1` Unranked), written once the game has
signed in (elo.js keeps looking for the sign-in for as long as the page is open, because most games only sign in
when the player goes online) and again whenever the switch is flipped (`tell`). When an Unranked player's match is
reported, the other real players' nodes are read, as they already were for their ratings: if any of them says Ranked
(`u: 0`), the match is rated after all, the pill adds "Ranked match: another player chose Ranked", and the result
and the `backroom:elo` event carry `forced: true`. Only a node that says so forces a match: no node, a node written
by a page from before this (no `u`) or one that couldn't be read leaves it unranked, as before, and bots have no
say. This means every player who goes online in a rated game now has a small node there even before their first
rated match (`n, c, x, z, h, ts, u` and no rating); everything that lists these nodes (flex.js places) already skips
the ones without a rated match. `opp` only lists opponents, so the team games (Backrooms, Props vs Hunters,
Chromaflage, Sky Duel's 2v2) also pass `mates: [uids of the real teammates]`, whose choice counts the same way
without their rating being used. The match's other Leaderboard stats follow the same verdict: what an Unranked
player's game adds through `BackRoomStats` during a match in a rated game is held by stats.js until the match is
reported, and `report()` passes the verdict on with `BackRoomRanked.settle(true)` (ranked after all) or
`settle(false)` (unranked), so a forced-ranked match's wins and kills count on the ranked boards and an unranked
match's on the unranked ones (see Held results under `stats.js`). stats.js lets the `elo` stat through whatever the
switch says, so the forced change reaches the boards. A game whose players share their choice live does the check
itself and passes `ranked: true` or `false` to `report()`, which then looks nothing up (Boostball does, and there
the stats count too; see Ranked wins under `stats.js`). Shell Crackers (its own rating) does the same live check
through `BackRoomRanked`, and Sky Duel shows the result on its own results line ("You flew unranked" only when
`report()` gave nothing back).
