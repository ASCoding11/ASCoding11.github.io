# Marketplace

`marketplace/` · [All notes](../../README.md)

`marketplace/` and `functions/_market.js` (with `functions/api/market/[action].js`): the Marketplace, a public page
in the site's top bar where people sell second-hand things. Sellers post an item (title, asking price, category,
condition, a rough area, up to three photos and private contact details); each buyer gets their own haggling thread
with the seller (offer, counter, accept, decline, withdraw; offering the asking price is an instant deal), and the
listing's card shows how many offers are open and the best one. When a price is agreed the listing is reserved
("Sale pending") and the buyer pays it on Stripe's page.

**Nobody sees who they are dealing with until the payment has gone through**: buyers show as "Buyer 1", "Buyer 2" to
the seller, the seller has no name at all, and listings and offer notes with phone numbers, emails, links or
usernames are refused. Stripe's signed webhook (`functions/api/stripe-webhook.js`, the branch for
`metadata.kind == "market"`) is the only thing that marks a deal paid; from then on the buyer gets the seller's name
and contact details and the seller the buyer's name and email. Like the shop, the page never touches the database:
everything goes through `https://ascoding11.com/api/market/<action>` (Cloudflare Pages Functions, same three secrets
as the shop) with the Google sign-in from `account.js`, and the server reads and writes Firestore with the service
account, so **no security rules are needed** and the rules should not open these collections: `marketListings/{id}`,
`marketPhotos/{id}_{n}` (JPEG bytes, shrunk in the browser to under 400 KB, which also drops location data),
`marketOffers/{listing}_{hash of buyer}` (one thread per buyer per listing), `marketSellers/{uid}` (the seller's
Stripe account) and `marketReports/{listing}_{uid}`. Queries filter on a single field, so no Firestore indexes need
creating.

**Money:** sellers are paid through Stripe Connect (Express accounts, set up from the page's "Set up payouts"
button; a seller must finish it before they can accept or counter). The payment is a destination charge, so Stripe
passes it straight to the seller and the site never holds it. Out of the seller's payout come the site's cut and
Stripe's card fee (2.9% + 30¢, which Stripe otherwise bills to the site).

**The site's cut is `FEE_PERCENT` at the top of `functions/_market.js`, 0 for now; change it to 10 for 10%** (or set
`MARKET_FEE_PERCENT` in Cloudflare, which wins). A listing keeps the cut it was posted with, and the page's fee
wording follows the server. To go live: turn on Connect in the Stripe dashboard (the same account as
`STRIPE_SECRET_KEY`); nothing else is new. The site's two owners (`OWNERS` in `miles.js`, through
`functions/_captains.js`) can remove any listing with the "Remove (admin)" button on it, and the optional Cloudflare
variable `MARKET_ADMINS` (comma-separated Google emails) adds more people; three reports from different people hide
a listing.

**Nothing explicit** (December 2026): `functions/_explicit.js` decides what counts (sexual or adult items, services
and wording, and strong swearing; the words are in ROT13 like `namefilter.js`, with ordinary phrases that share a
word in `SAFE`). A new listing, an edit or an offer note that breaks the rule is refused. Listings already up are
checked when someone opens the Marketplace (`sweep`, a few per visit, since Cloudflare limits the work per request):
one that passes gets the list's version in its `chk`, and one that breaks the rule becomes `banned`, which closes
its open offers, stops serving its photos and leaves it visible only to its seller ("Taken down") and the admins. To
add a word, put it in `_explicit.js` and add 1 to `RULES`, so everything already up is checked again. It only reads
words, so an explicit photo under a clean title still needs a report or an owner to remove it. There is no email or
push notice: people see new offers on the page (it refreshes every 20 s, and "My deals" shows a count). Refunds and
disputes are done by hand in Stripe and don't change a deal's status here. Counted in analytics as `marketplace`.

**Text people type** (December 2026): titles, places, offer notes, names and contact details all wrap, even with no
spaces in them (`overflow-wrap:anywhere`), because one long unbroken offer note made the whole page wider than the
screen, on computers too. A title gets two lines on a card in Browse and all of its lines in My deals. A new spot that
shows something a person typed needs the same.
