# climb.js

`e63334287a3deaa3/climb.js` · [All notes](../../README.md)

**Fastest climbing Aisles today** (Back Room page, home page Back Room and phone page). A panel right above Playing
now that ranks Aisles by the Elo their members have won today in ranked games, the top five that are up, each with a
green ▲ +N, its tag (`BackRoomAisles.tag`) and its best climber.

**Data:** `elo.js` adds every rated match's change to the player's own node `rooms/elo-day/players/<uid>`
(`n, c, x, z, h, ts` as the shared rules need, plus `d` the New York date, `gm` the change per game folder and `t`
the total), starting afresh on a new New York day (so the day is the same for everyone). climb.js listens to
`rooms/elo-day/players` live, keeps only today's nodes and adds them up per Aisle from `BackRoomAisles.list()` (a
member's loss counts against the Aisle; Aisles at zero or below aren't listed). It writes nothing. With Aisles but
no climb yet, it says so; with no Aisles at all, it's hidden. Self-reported like every Back Room stat. Loaded by the
Back Room page (`<script defer>`), the home page's `reveal()` and the phone page. `aisles.js` gained two read-only
helpers for it, `list()` and `tag(K)`.
