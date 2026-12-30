# aisles.js

`e63334287a3deaa3/aisles.js` · [All notes](../../README.md)

Aisles (Back Room page, home page Back Room and phone page), the site's clans. Any player (signed in the way the
Party panel signs everyone in) can start one from the **Aisle** button in the Online panel: a name (3–24 characters,
checked with `namefilter.js`), a tag of 2–4 letters or digits (also checked, spaced out too) and one of 12 colours
(only an index is stored), and optionally an emblem (one of 16 symbols in `EMB`, shown in the tag before the
letters; only an index is stored, so add new ones at the end). The leader can change all of these later with
**Customize** in the Aisle window (`customizeCard`, `customize()`), and give the Aisle a motto (up to 48 characters,
`mo`, also checked with `namefilter.js`) shown under its name; the same checks as when starting one apply
(`checkLook`). The record keeps them as `em` and `mo`, written only when set, so older records read as no emblem and
no motto. One Aisle per player, up to 6 seats (`MAX`, open invites included). The leader invites from a person's
card in the Online panel (**Invite to Aisle**) or with an invite link `/#xj-<id><code>` or the same 16-character
code typed into the Aisle window; the invitee sees a toast and **Accept** / **Decline** in the window. The leader
can remove (kick) members, make someone else leader (hand over), make a new invite code (the old one stops working)
and disband; members can leave (a leader must hand over first, unless alone). The tag is drawn as text in front of
members' names wherever a name is marked with `data-aisle-u="<uid>"`: the Party panel (`party.js`), the Online list,
a person's card and the cabin and party chat (`social.js`) and the Leaderboards rows (`leaderboard.js`); a
MutationObserver tags names as they are drawn. Playing now's sentences are not tagged. The Aisle window shows the
members with their tier badge, miles and Elo, and the Aisle's two totals and ranks.

**Boards:** the Leaderboards have their own **Aisles** tab (Players | Aisles, a pill above the Board menu, Back Room
and phone pages only, not a game's own panel) with **Aisle Miles** | **Aisle Elo** (the last one picked is kept in
localStorage `lb:aisle`). They are drawn by `aisles.js` from `leaderboard.js`'s own checked and merged rows
(`BackRoomBoards.data()`, which `leaderboard.js` now exposes, and the `backroom:boards` event after each read),
never from raw nodes; each member counts once, through the merged account their row was folded into. Aisle Miles =
the sum of the members' `BackRoomMiles.of(row).miles` (the number behind their tier), with Total ÷ members as the
average.

**Weekly contest:** the Aisle Miles board has This week / All time (This week unless the browser picked All time,
localStorage `ais:span`). This week ranks Aisles by their members' miles from play time since Monday (the viewer's
clock, the same week as the Miles board, `BackRoomMiles.HOUR` an hour; the note under the board says only that miles
come from time spent playing, with no rate or hours), from leaderboard.js's checked per-day history `dy` (every day
from last week's Monday on, merged like the week), and only from the day each member joined the Aisle (the later of
the leader's `m` time and the member's `aj`; the founder from `t0`), so a big week can't be carried into another
Aisle. The top Aisle is marked Leading this week, and the board's note names last week's winner (worked out the same
way from last week's days, with the Aisles as they are now). Nothing is stored for it: every browser works it out
from the boards. Aisle Elo = for each member, the average of their checked Elo over every game whose board has an
Elo stat and in which they have a rating; those member averages are added up for the total, and the average is Total
÷ members with a rating; a toggle (saved in `ais:elosort`) sorts by Total or Average. A note under each board says
this.

**Storage:** Realtime Database, same project and rules as the games, prefix `xj` (the invite links use it; the room
itself is not a game room). The rules only let a browser write its own node and need `n, c, x, z, h, ts`, so
everything is in each player's own node `rooms/xj-all/players/<uid>` (`v` 1, `x/z/h` 0, `c` the Aisle colour): `a`
the Aisle they say they're in and `aj` when; `ap` a proof of an invite code, `SHA-256(id:code:uid)`, only while
waiting; `ad` invites they declined; and `L`, the records of Aisles they founded or led
(`{f, ld, q, nm, tg, cl, em, mo, m, iv, kx, ch, t0, dis}`: `em` emblem and `mo` motto (both optional), `m` members,
`iv` invites with their time, 7 days, `kx` people removed, `ch` a hash of the current invite code, whose plain code
stays in the leader's browser as `aisle:code:<id>`). An Aisle's id is a hash of the founder's uid and a small
number, so only the founder's node can start the trail; its current record is found by following `ld` from the
founder's record to each next leader's own record with a higher `q`.

**Both sides must agree:** a player is in an Aisle only while their own node names it (`a`, written only by their
browser when they accept or use a code) AND the leader's record lists them (`m`, or a live invite in `iv`), so
nobody is added without accepting and nobody gets in without the leader's invite or code. A code join is let in by
the leader's browser (which checks the proof against its code) the next time the leader has the Back Room open.

**Captains** remove an Aisle with a bad name on the admin page's new **Aisles** tab (the button works only for
Captains, `captains.js`); the removal is a list signed with the admin key (ECDSA, like the hours resets) at
`rooms/xj-ban/players/<uid>` (`r` JSON `{<id>: {t, x, nm}}`, `sig`), and only correctly signed nodes count. A
removed Aisle is hidden everywhere (tag, boards, joining) but nobody is let go, so **Put back** restores it; its
members can leave it for good from the Aisle window. Like the rest of the Back Room this is checked in every
browser, not enforced by the server: someone using developer tools could write odd data into their own node (it is
size-capped and cleaned when read), but they can't change anyone else's membership, and the boards only use the
checked leaderboard rows. Hooks in shared files are small: `leaderboard.js` (the two board options,
`BackRoomBoards.data()`, the event, `data-aisle-u`), `party.js` and `social.js` (`data-aisle-u`, and the Invite to
Aisle button through `BackRoomAisles.inviteBtn`), `index.html` (home page: loads it and holds a `#xj-` link in
sessionStorage `aisle:inv` until the Back Room opens), `m/index.html` (same for the phone page),
`e63334287a3deaa3/index.html` (a `<script defer>`) and the admin page (the tab, loading `captains.js` and
`aisles.js` with `data-admin`).

**Spanish.** Every line a player can read on these screens has its Spanish in one list near the top of `aisles.js`
(`es()`, added to `lang.js`). New or changed text needs its own line there; `_tests/aisles-spanish.test.js` fails when one
is missing. Colours and emblems carry their Spanish name as the last item in `COLS` and `EMB`; an Aisle saves only the
position in those lists, so never reorder them. An open Aisles window is drawn again when the language changes. The admin
table stays in English, and "Aisle" stays "Aisle" in Spanish.
