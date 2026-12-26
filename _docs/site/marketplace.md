# Marketplace

`marketplace/` · [All notes](../../README.md)

`marketplace/` and `functions/_market.js` (with `functions/api/market/[action].js`): the Marketplace, a public page
where people sell second-hand things. It was in the site's top bar until 25 Dec 2026 (owner decision after a
first-visit review: it comes out of the menu until it has real listings); now the home page's footer and the About
page link to it, and its own page still shows it in the bar. To put it back, add the link after Engineering Projects
in every page's `<nav class="nav">` and in `.claude/scripts/gen_play_pages.py`. Sellers post an item (title, asking price, category,
condition, a rough area, one to three photos and private contact details); each buyer gets their own haggling thread
with the seller (offer, counter, accept, decline, withdraw; offering the asking price is an instant deal), and the
listing's card shows how many offers are open and the best one. When a price is agreed the listing is reserved
("Sale pending") and the buyer pays it on Stripe's page.

**Every new listing needs at least one photo** (owner decision, December 2026): the page asks for it and `create` in
`functions/_market.js` refuses a listing without one. Listings from before that without a photo stay up and can still be
changed and sold; `edit` never lets a listing that has photos lose the last one.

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
Stripe account), `marketReports/{listing}_{uid}` and `marketMeta/board` (see Limits). Queries filter on a single field, so no Firestore indexes need
creating.

**Money:** sellers are paid through Stripe Connect (Express accounts, set up from the page's "Set up payouts"
button; a seller must finish it before they can accept or counter). The accounts are made for the United States only
(`country: 'US'` in `payouts`), and the payout box says so. The payment is a destination charge, so Stripe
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
push notice: people see new offers on the page (it refreshes every 20 s on a listing and in My deals, once a minute
elsewhere, and "My deals" shows a count). Counted in analytics as `marketplace`.

**Refunds and disputes** (December 2026): the webhook hands them to `marketReversed`, which notes them on the deal
(`money`), and both people see it: Payment disputed, Payment taken back, Refunded. The deal itself stays `paid`.
- *Refunds* are made by hand in Stripe and are only noted here. Stripe pays a refund from the site's balance unless you
  also choose to reverse the transfer, so do that whenever the seller should give the money back.
- *Disputes* have to be answered in Stripe by an owner. Stripe takes a lost one (and its dispute fee) from the site,
  although the seller has the money, so the seller's share is taken back from them automatically (`takeBack`: a transfer
  reversal that also gives them back the fees they paid). If they have no money left, Stripe repeats the event for about
  three days and it is tried again each time; until then the owners see it as owed. Each dispute is kept by its Stripe id
  (`disputes`), so a second one, or one on a second payment, is handled by itself.

**Needs a look** (owners only, at the top of My deals, counted in its badge): everything `issues` finds on a deal
(`dispute`, `owed`, `twice` for a second payment, `report` when the person who paid reports the listing; `look` is true
while there is any) and listings hidden after reports, with what people wrote. "Dealt with" clears one, "Let it go" also stops trying to take the money back, and
"Put it back up" shows a hidden listing again, after which it takes three new reports to hide it.

**Test cards:** with a Stripe test key in Cloudflare only captains can pay (`mayPay`, the same check as the shop); to
everyone else an agreed deal says that paying isn't open yet, and a test payment is written to `orders/` as unclaimed.
Pressing Pay again goes back to the same Stripe page while it is open, so a deal can't be paid on two of them.

**Limits:** calls a minute (`PER_MINUTE`, per person, or per address when signed out, which is set high because a school
shares one), 20 new listings a day per person, and the size of what is sent. The list of what is for sale is kept in
memory by each Cloudflare instance until `marketMeta/board` says a listing changed (every write to `marketListings`
goes through `commit`, which updates it), so opening Browse costs one Firestore read instead of one per listing. After
changing a listing by hand in the Firebase console, it can take ten minutes to show.

**No street addresses** (25 Dec 2026, after a first-visit review found a listing showing a full address): "Roughly
where" is meant to be a town, a neighbourhood or a school. `streetAddress` in `functions/_market.js` spots a house
number followed by a street name ("12 Example St"); a new listing or an edit with one is refused, and a listing that
is already up shows "Area hidden" to everyone but its seller (`roughArea`), on the list, on its own page and in My
deals. Cross streets ("10th Ave and 25th St") and "5 min from Main St" pass. It only checks the area box, since a
description can say things like "1 terabyte hard drive".

Tests: `node e63334287a3deaa3/shop/tests/market.test.mjs` (Stripe, Firestore and Google are faked). The page itself, in a
browser, with `python3 -m http.server 8962` running from the repo root: `node e63334287a3deaa3/shop/tests/marketpage.test.mjs`
(buying from the list to the seller's details, cancelled, declined card, tab closed after paying, signed out).

**Spanish:** `marketplace/es.js` has every line of the page and every refusal `functions/_market.js` sends, and `pay` asks for
Stripe's page in Spanish when the site is. What people typed (titles, descriptions, notes, contact details) is marked
`data-noi18n` and never translated. A line joined up in code is listed there as it ends up on the page, with `{n}` or `{p}` for
the parts that change; reword one and its row in `es.js` has to change too (`pageses.test.mjs` and `marketpage.test.mjs` say so).

**Two answers for one listing:** the page asks for a listing once before the sign-in is known and again after it, and the two
can come back in either order. `showItem` draws only the newest one (`asked`); a late signed-out answer used to hide the
seller's details from someone who had paid, until the next refresh. `loadMine` drops an answer meant for someone else.

**Back from Stripe's page:** browsers can bring the page back from memory just as it was left, so `goStripe` turns its
button on again when that happens (`pageshow`). Without it Pay stayed off until the page was loaded again.

**Text people type** (December 2026): titles, places, offer notes, names and contact details all wrap, even with no
spaces in them (`overflow-wrap:anywhere`), because one long unbroken offer note made the whole page wider than the
screen, on computers too. A title gets two lines on a card in Browse and all of its lines in My deals. A new spot that
shows something a person typed needs the same.

While the listings load, `#view` is kept as tall as one row of them (`min-height:354px`), so the fold-outs under it
don't jump down when they arrive. If a card gets taller or shorter, change that number to match.
