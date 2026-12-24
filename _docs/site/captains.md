# captains.js

`e63334287a3deaa3/captains.js` · [All notes](../../README.md)

who may see the cosmetics that are not public yet (Back Room). One answer for every page,
`BackRoomCaptains.may(open, name, remember)`: true when the feature's own switch is on for everyone (`open`), or the
account signed in on the site is a captain, or the test switch `?<name>=1` is used, which works only on localhost or
in an automated browser (on the live site the address does nothing; `remember` is a sessionStorage key that keeps it
for the browser tab). Battle Royale's Locker (`lockerOn`), Boostball's extra bodies and Kit (`garageOn`) and
Slipstream's Garage (`garageOn`) ask it; `cosmetics.js` asks `open()`, the same without the captains' pass, so the
shop, the wallet, earning and buying stay shut for captains too.

**Captains** here are the accounts in `miles.js`'s `OWNERS` only (the ones shown as Captain), not `VICE_CAPTAINS`;
the lists stay in `miles.js` and are asked through `BackRoomMiles.isOwner` / `isVice`, and a page without `miles.js`
fetches it only once a Google account is signed in (a guest or a signed-out visitor never downloads it, unless a
game has to check whether another player wearing an exclusive gift is a captain: see below).

**It is Captains only (`VICE_CAPTAINS_TOO` is `false`): Vice Captains see nothing, like everyone else; to let them
in too, change that one line to `true`.** The account is the Google sign-in the whole site shares
(`account/account.js`), read straight from where Firebase keeps it in the browser (IndexedDB
`firebaseLocalStorageDb`, read only), so no Firebase is loaded and nobody is signed in for it; the games' guest
sign-ins never count. The answer is false until that first look has finished, so nothing shows for anyone else while
a page is still finding out, and it is looked at again when the tab comes back into view, when `account.js` reports
a change and when another tab signs in or out (`localStorage` `acct`); `onChange(fn)` tells the games, which show or
hide their screens. Game pages load it in the `<head>`; hub pages and the shop load it deferred, before
`cosmetics.js`, and look the account up too (since December 2026 the hub pages show a captain the ∞ · Shop chip,
below). With `data-switches` on its tag a page gets the test switches only and the account is never looked up; no
page uses that now.

**What captains get:** the three games' screens with every item free to wear. What they wear is saved in their
browser as before (`driftfall:skin`; `boostball-gbody` and `boostball-kit`; `ss:kit` and `ss:sticker`) and is sent
to the room as before, so every player in a match sees a captain's outfit, car and sticker.

**Owner perks:** eight games give the captains things players have to earn or buy: Golf Tour (every upgrade at any
level they pick, unlimited XP), Flood Crew (every job open, all the gear on the bar), the three tycoons (every game
pass, `tycoon-shop.js`), Updraft (every height reward in Gear), Spire (every hat) and Turbo Trail (every trail).
Each game has its own On / Off switch for them, shown to captains only (Golf Tour: top of Upgrades; Flood Crew,
Updraft, Spire and Turbo Trail: Settings; the tycoons: the top of their shop), and the admin page has an **Owner
perks** strip above its tabs with every game's switch plus All on / All off, so a captain can play everything like a
normal player. `perks(game)` is true for a captain whose switch for that game is on (the default), `perksOn(game)`
reads the switch alone, `setPerks(game, on)` flips it, `setAllPerks(on)` flips every game, and `onPerks(fn)` calls
`fn(game, on)` on this page and in other open tabs; the switch is kept in this browser, per address (ascoding11.com
and ascoding11.github.io each keep their own), as `localStorage` `br-perks:<game>` = `off` (`golf`, `floodcrew`,
`heartwood`, `motherlode`, `gearhead`, `updraft`, `spire`, `turbotrail`; listed in `PERK_GAMES`). A tycoon pass the
account really bought (stored on the server) still counts with the switch off. A new game with perks for the
captains asks `perks('<id>')` instead of `captain()`, adds itself to `PERK_GAMES` (so it shows on the admin page
too) and draws its own switch.

**It is not a lock:** the check runs in the visitor's browser and the account ids are public, so someone who edits
the page in their own browser can still open these screens; nothing on the server enforces it.

**To open a feature to everyone later, flip its own one switch** (`LOCKER_PUBLIC`, `GARAGE_PUBLIC`, `ENABLED`), as
before. **Exclusive gifts:** a few items are made for one player alone. `GIFTS` near the top of the file is a small
table, account uid → item ids (today four entries: Carbon's account → `bb-goal-carbon-star`, Boostball's Carbon
Star; Grey's account → `bb-goal-cloudburst`, Boostball's Cloudburst; Khoren Andrews' account →
`bb-goal-event-horizon`, Boostball's Event Horizon; and Shaw McGrath's account → `bb-goal-herman`, Boostball's
Herman; see Boostball above), and `CAPTAIN_GIFTS` lists the gifts the captains may wear too (all four; Vice Captains
do not get them). `gift(item)` says whether the account signed in here has a gift, `gift(item, uid)` whether another
player's account has it (a captain is only known once `miles.js` is here: `giftsReady()` fetches it), `account()`
gives the signed-in account's uid and `onAccount(fn)` reports when it changes. A game lists a gift only when
`gift(item)` is true and draws it only for a player whose account has it, whatever that player's data claims.

**To add another gift:** put `'<account uid>': ['<item id>']` in `GIFTS` (and the id in `CAPTAIN_GIFTS` if the
captains should have it too); add the item at the end of its game's block in `cosmetics.js` with
`give = 'exclusive'` (in no pack or chest, not sold, not giftable, left out of the shop's Locker); and in the game,
list it only when `gift(item)` is true and draw it only when `gift(item, uid)` is true for the player it belongs to
(Boostball's `GIFTS` table, `giftOk` and `giftScorer` are the pattern; a new Boostball gift is one more row there);
the uid is the player's Google account uid on this site's Firebase project (from the admin page or the Firebase
console's Authentication list). Like everything here this runs in the browser, so it hides a gift rather than
locking it. A test hook (`window.__captains`: `as(uid)` a Google account, `as(uid, false)` a guest, `as(null)`
signed out, `real()` the browser's own, `gift(uid, items)` adds a `GIFTS` entry for the visit) exists only in an
automated browser.
