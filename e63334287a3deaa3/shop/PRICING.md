# Pricing (December 2026)

**The rule:** every price on the site is set in **US dollars** first, then turned into mangos or emeralds by one function, `usdToMangos(usd)`. That function lives in `wallet.js`, with identical copies in `cosmetics.js` and `tycoon-shop.js`, and `shop/tools/server-data.js` fails if the three ever disagree.

- The rate is the smallest emerald pack's: **7 emeralds (119 mangos) for $0.99**, so 1 emerald ≈ $0.14 and 1 mango ≈ $0.0083.
- From $0.99 up, a price rounds to **whole emeralds**, so it reads cleanly ("21 emeralds").
- Below $0.99 it rounds to **whole mangos** (at least 1).
- Bigger emerald packs give bonus emeralds (`EMERALD_PACKS` in `wallet.js`), so a player who buys big pays less than these dollar figures.

**Who can buy:** nobody, yet.
- `PAYMENTS.enabled` in `wallet.js` and `PUBLIC` in `functions/_catalog.js` are both **off**.
- These prices are on the back end (the server catalogue charges exactly them) but nobody can buy anything.
- Captains see the shops as a preview and are never charged.
- Turning payments on is a separate step, only when an owner says so.

**How the prices were picked:** about **half** what big games charge for the same kind of thing. The benchmarks are rough and change often:
- **Roblox:** Robux cost about $0.0125 each on small packs (400 for $4.99) and about $0.01 on bigger ones.
  - Tycoon game passes are usually 2x Cash 399–499 R$, Auto-Collect 149–399 R$, VIP 299–375 R$.
  - Cash "developer products" range from about 25 R$ to 999 R$.
- **Fortnite:** V-Bucks cost about $0.008 each.
  - Skins sit at 800 / 1,200 / 1,500 / 2,000 V-Bucks (about $6.40 to $16).
  - Emotes and back blings run 200–800 V-Bucks.
- **Rocket League:** credits cost about $0.01 each; decals and wheels mostly cost a few dollars each.

## Skins, accessories and game items (`cosmetics.js`, `PRICE_USD`)

The same table covers every skin, accessory and game item in every game: the Back Room locker, Boostball's decals, trails, goals, toppers, hats, wheels and engines, Slipstream's liveries, helmets and effects, and so on. Packs cost the sum of their items.

| Rarity | Big-game benchmark | Our price | In the shop |
|---|---|---|---|
| Common | Roblox avatar item ≈ 80 R$ ≈ $1.00 | **$0.49** | 59 mangos |
| Uncommon | Roblox ≈ 160 R$ ≈ $2.00 | **$0.99** | 7 emeralds |
| Rare | Fortnite 800 V-Bucks ≈ $6.40 | **$2.99** | 21 emeralds |
| Epic | Fortnite 1,200 V-Bucks ≈ $9.60 | **$4.99** | 35 emeralds |
| Legendary | Fortnite 2,000 V-Bucks ≈ $16 | **$7.99** | 56 emeralds |
| Chest (one random skin) | loot box ≈ $2 | **$0.99** | 7 emeralds |

A skin you already own from a chest still gives back 40% of a chest (48 mangos).

Before: common $0.50, rare $3.49, legendary $9.99. Uncommon, epic and the chest kept their price.

## Tycoon games (`tycoon-shop.js`, `usd` on every item)

Benchmarks use Roblox tycoons at about $0.0125 a Robux.

| Item | Roblox benchmark | Our price | In the shop |
|---|---|---|---|
| 2x Profits | 449 R$ ≈ $5.60 | **$2.79** | 20 emeralds |
| Auto-Collect / Auto-Run | 299 R$ ≈ $3.75 | **$1.89** | 13 emeralds |
| Faster Crews / Turbo Crew | 199 R$ ≈ $2.50 | **$1.29** | 9 emeralds |
| Bigger Yards / Deep Bins | 149 R$ ≈ $1.85 | **$0.99** | 7 emeralds |
| Idle Pro (better offline earnings) | 199 R$ ≈ $2.50 | **$1.29** | 9 emeralds |
| Golden Axe / Express Lift | 249 R$ ≈ $3.10 | **$1.59** | 11 emeralds |
| VIP (Gearhead) | 375 R$ ≈ $4.70 | **$2.39** | 17 emeralds |
| Founder's Car (Gearhead) | 499 R$ ≈ $6.25 | **$3.19** | 23 emeralds |
| Mega Profits (another 2x) | 799 R$ ≈ $10 | **$4.99** | 35 emeralds |
| Extra Hands I (one more of every helper) | 99 R$ ≈ $1.25 | **$0.59** | 71 mangos |
| Extra Hands II | 149 R$ ≈ $1.85 | **$0.89** | 107 mangos |
| Extra Hands III | 199 R$ ≈ $2.50 | **$1.29** | 9 emeralds |
| Cash Bag (5 min of income) | 25 R$ ≈ $0.30 | **$0.15** | 18 mangos |
| Cash Crate (15 min) | 79 R$ ≈ $1.00 | **$0.49** | 59 mangos |
| Cash Truck (1 hour) | 249 R$ ≈ $3.10 | **$1.49** | 11 emeralds |
| Cash Vault (4 hours, best value) | 749 R$ ≈ $9.35 | **$3.99** | 28 emeralds |
| 2x Boost, 10 minutes | 49 R$ ≈ $0.60 | **$0.29** | 35 mangos |
| 2x Boost, 30 minutes | 99 R$ ≈ $1.25 | **$0.59** | 71 mangos |
| 2x Boost, 2 hours | 299 R$ ≈ $3.75 | **$1.49** | 11 emeralds |

"Buy now" (instant buy) in the tycoons uses the smallest Cash product that covers what the player is short of, so it costs one of the Cash prices above.

## Emerald packs (real money, `EMERALD_PACKS` in `wallet.js`)

These are already in dollars and unchanged:

| Pack | Price | Emeralds |
|---|---|---|
| Handful | $0.99 | 7 |
| Pouch | $4.99 | 39 |
| Sack | $9.99 | 80 |
| Chest | $19.99 | 180 |
| Buttload | $49.99 | 1,000 |
| Vault | $99.99 | 4,000 |

## Changing a price

1. Change the dollar figure: `PRICE_USD` or `CHEST_USD` in `cosmetics.js`, or an item's `usd` in `tycoon-shop.js`.
2. Run `node e63334287a3deaa3/shop/tools/server-data.js`.
3. Commit `functions/_catalog.js` too. The server only charges what that file lists.
