# store.js

`store.js` · [All notes](../../README.md)

`store.js` and `functions/` (site root): the shop, for selling skins and other items with Stripe. Buying needs a
Google sign-in, and an item belongs to that Google account on every device and on both addresses. A page loads
`<script src="/store.js" defer></script>` and calls `Store.buy(sku)` from a click (signs the player in with Google
if needed, then sends them to Stripe's own payment page), `Store.owned()` / `Store.has(sku)` to see what they own,
and `Store.returned()` / `Store.waitFor(sku)` when Stripe sends them back (`?purchase=success&sku=…`). The server
side is three Cloudflare Pages Functions, which run only on ascoding11.com (GitHub Pages can't run code), so the
shop on ascoding11.github.io calls them there: `functions/api/checkout.js` (checks the Google sign-in, refuses items
already owned, starts a Stripe Checkout; see "One payment page at a time" below), `functions/api/stripe-webhook.js` (Stripe's signed "payment finished"
message: the only thing that gives an item) and `functions/api/owned.js`; shared code in `functions/_lib.js`. The
same checkout and webhook also sell the Back Room's emerald packs (lookup keys `emeralds_7` … `emeralds_4000`,
credited to the server wallet; see "Server wallet" under `cosmetics.js` above); item purchases work exactly as
before. Items are Stripe prices: an item exists when an active price has its sku as the lookup key (lowercase
letters, digits and `_`, starting with a letter, e.g. `boostball_flame`), and its price comes from Stripe. Purchases
are written only by the webhook, with a Firebase service account, to Firestore `entitlements/{uid}`
(`items: { sku: time bought }`, and `paid: { sku: { session id: time } }`, the payments for it that still stand) and
`orders/{Checkout session id}`; the site's pages never read or write those collections directly. Secrets live only in Cloudflare (the site's Settings → Variables and secrets):
`STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `FIREBASE_SERVICE_ACCOUNT` (the whole JSON key). The Stripe webhook
endpoint is `https://ascoding11.com/api/stripe-webhook` with `checkout.session.completed`,
`checkout.session.async_payment_succeeded`, `charge.refunded`, `charge.dispute.created` and `charge.dispute.closed`.
The item is granted to the uid our checkout put in `metadata.uid` (never `client_reference_id`, which a Payment Link
takes from its address); a Payment Link payment, a session without our metadata, or an event in the other Stripe
mode grants nothing and is recorded in `orders` as `unclaimed`. Refunds take emerald packs back (see "Server wallet"
above). A full refund or a chargeback takes an item back too, unless another payment for it still stands: someone who
paid twice (the second order says `duplicate`) keeps the item whichever of the two is refunded, and loses it only when
both are. Refund the one that says `duplicate`; if the other one is refunded instead, the order that is left changes to
`credited`, so nobody refunds that one as well. `GET /api/owned?uids=…` (no sign-in) is the public list of what players
own, for games (see `owned.js` under `cosmetics.js` above). Passes and tycoon perks (`ty:…`) are never in it, so nobody
can look up who paid for one; `GET /api/owned` with a sign-in is unchanged.
When Google's sign-in keys can't be loaded, `/api/checkout` and `/api/owned` answer 502 with "try again in a minute"
(`reason: 'server'`), as the wallet does. A 401 means only that the player isn't signed in.

**One payment page at a time** (`onePage` in `checkout.js`; December 2026). A pass or an item is bought once, so a player
has one open Stripe page for it. Its id and terms (price, return page and Spanish) are kept in `entitlements/{uid}` as
`open: { sku: { id, terms } }`, written by the checkout. Asking again gives the same page back while it is open, closes it
for a new one when the price, the return page or the language changed, and is refused (409, `reason: 'paid'`) once it has been paid, even
if the webhook hasn't arrived or recorded the payment as `unclaimed`. Buying again works after a full refund, a chargeback
(on an `unclaimed` order these set `returned: true`) or a bank payment that failed. Emerald packs can be bought again and
again, so they aren't held to one page.

**Stripe's page in Spanish** (December 2026): the site sends its language with each checkout (`lang` in the body, from
`BackRoomLang`). For `es`, `checkout.js` asks Stripe for `locale: 'es-419'` and uses its own Spanish lines above the Pay
button (`FINAL_TEXT_ES`, `PASS_TEXT_ES`; a pass's `aboutEs`). Otherwise Stripe follows the browser's language, with our
lines in English. Change an English line and its Spanish one together. Item and pack names come from Stripe as they are.

**Passes** (`functions/_passes.js`): things bought once, straight with money, each with its own switch apart from
the shop's and its price in that file instead of in Stripe; so far only Deepword Unlimited (see
`../games/deepword.md`). They are entitlements like any item, taken back by a full refund or a chargeback in the same way.
