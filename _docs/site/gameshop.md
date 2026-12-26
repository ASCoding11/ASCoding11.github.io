# gameshop.js

`e63334287a3deaa3/gameshop.js` · [All notes](../../README.md)

**the shop inside every game** (Back Room; since 23 December 2026). A Shop button in each game's own menu opens the
site's one shop (`shop/?in=<game>`) over the game, on that game's own drops, with the Back Room chests, the emerald
packs and the player's last drops in the other tabs; the emeralds, mangos and items are the player's one wallet, the
same in every game.

**Nobody but the captains sees any of it until payments open** (`PAYMENTS.enabled` in `wallet.js`; `gameshop.js`'s
`OPEN` line is a copy that `shop/tools/server-data.js` writes, so a game never loads the wallet just to know).

- **Adding it to a game:** one tag,
  `<script src="/e63334287a3deaa3/gameshop.js" data-game="<folder>" defer></script>` (plainly, not deferred, after
  `captains.js`, in a game whose locker asks it what is owned). Without `data-after` the button sits beside the
  game's Leaderboard button; `data-after="#someButton"` puts it after that button instead, wearing its class.
  `data-name` is needed only for a game `cosmetics.js` doesn't know (its tab then says drops are coming soon),
  `data-locker` is the button "Wear it" presses. The comment at the top of the file lists the rest.
- **It also fetches `soundback.js`** (see [soundback.md](soundback.md)), because it is the one file every game loads. That has
  nothing to do with the shop and runs for everyone.
- **And on touch screens it stops a double tap from zooming the page** (iPhone Safari; pinching still zooms) and a long
  press on a button from picking up its words. It is one small `<style>` put first in the head with `:where()`, so any
  `touch-action` or `user-select` a game sets itself wins.
- **The rest of the phone feel is in the same place (December 2026).** The same `<style>` dims a button while it is pressed
  (`:active`, in place of the browser's grey flash), stops a drag down from pulling the page to refresh in the middle of a
  game, and on iPhones and iPads keeps Safari from enlarging text sideways (only there, so Android's own text size setting
  still works). A finger can't hover, so on a device without a mouse the script takes the `:hover` looks out of every
  stylesheet, also of a `<style>` a script adds later: a button no longer looks chosen after a tap. Never make something
  open or show only on `:hover`. A computer keeps every rule. A game's own pressed look, or its own
  `overscroll-behavior`, still wins. A game without a `theme-color` tag gets one from the
  background on `html`, so the bar around a phone's browser matches it.
- **And it keeps sliders still while scrolling**, for the same reason: a thumb that lands on a slider and scrolls the page
  used to change the setting (Chrome moves the slider before it knows it's a scroll). On `pointercancel` the slider gets
  its value back and an `input` event, so the game hears about it.
- **Nobody picks the look they get (owners' rule, December 2026).** Everything worn, in every game, comes out of a
  drop, by chance. Buying is still easy (a drop is two taps, from $0.29), getting everything is not. Bought
  directly, because they are not looks: the tycoons' game passes, cash and boosts, and Golf Tour's XP packs (not on
  sale yet).
- **A locker shows only what the player has.** Until December 2026 most lockers were for captains only and never
  asked what an account owned. Now each one asks `GameShop.has(slot, no)`, `.can(id)`, `.mine(list)` (or
  `lockerkit.js` does), which know the account's items from the public `/api/owned`. While payments are off nothing
  changed: captains wear everything, nobody else sees a locker. So where a game's section here says "captains only",
  read: until payments open; then for anyone who has won something of that game, with only what they won in it.
  Looks a game gives for playing (Updraft's height rewards and the like) are still earned, never in a drop.
- **Tests:** `node e63334287a3deaa3/shop/tests/gameshop.test.mjs [game ...]` (serve the repo on port 8962 first)
  checks that every game with a card has the tag, and opens the 27 lockers as a visitor, a captain, a signed-out
  player and a player who has won some; `TAGS=1` runs only the tag checks. `server.test.mjs` (drops, refunds, the
  reroll, no way to make mangos), `shop.test.mjs` (the shop page) and `pricing.test.mjs` cover the rest.
