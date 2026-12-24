# Pricing (December 2026)

**The rule:** every price on the site is set in **US dollars** first, then turned into mangos or emeralds by one function, `usdToMangos(usd)`. That function lives in `wallet.js`, with identical copies in `cosmetics.js` and `tycoon-shop.js`, and `shop/tools/server-data.js` fails if the three ever disagree.

- The rate is the smallest emerald pack's: **7 emeralds (119 mangos) for $0.99**, so 1 emerald ≈ $0.14 and 1 mango ≈ $0.0083.
- From $0.99 up, a price rounds to **whole emeralds**, so it reads cleanly ("21 emeralds").
- Below $0.99 it rounds to **whole mangos** (at least 1).
- Bigger emerald packs give bonus emeralds (`EMERALD_PACKS` in `wallet.js`), so a player who buys big pays less than these dollar figures.

**Who can buy:** nobody, yet.
- `PAYMENTS.enabled` in `wallet.js` and `PUBLIC` in `functions/_catalog.js` are both **off**.
- These prices are on the back end (the server catalogue charges exactly them) but nobody can buy anything.
- Captains see the shops as a preview, are never charged and own every tycoon pass.
- Turning payments on is a separate step, only when an owner says so.
- The items in `shop/catalog/` (below) stay off sale even after payments open, until each game's file is made live.

**How the prices were picked:** since 23 December 2026, **about 40% below the real game that inspired each game** (an owner's decision: this is a small site, not a big game). From 17 December they were the real games' own prices; before that everything was about half of a big game's price, set by rarity alone.
- That covers everything bought with emeralds: drops (which are priced from the items in them), Golf Tour's XP packs, and the tycoon passes and products.
- **No item is sold on its own** (owners' rule since 23 December 2026: nobody picks the look they get). The item prices below are list prices: they say what a look is worth, and set what the drops it is in cost. See [Drops](#drops).
- The **emerald packs keep their dollar prices.** Everything is paid for with emeralds, so 40% fewer emeralds is already 40% less money. Cutting the emerald packs too would take the discount off twice (64%).
- Each game has an entry in `PRICEBOOK` in `cosmetics.js`: the real game it is compared with, that game's premium currency, and for each kind of item (slot) what that game charges at our five rarities, in its own currency.
- That amount is turned into dollars at the currency's smallest regular pack (table below), multiplied by 0.6, then snapped to the nearest price on a ladder of store prices ($0.29, $0.39, $0.49, $0.59, $0.99, $1.49, ... $19.99, $24.99, ... $49.99). The snapping means one item can be 20% to 60% cheaper than before; over all of them it comes to 41%. Nothing costs less than $0.29 (35 mangos).
- Three numbers move everything: `PRICE_SCALE` in `cosmetics.js` and `SCALE` in `tycoon-shop.js` (both 0.6; 1 is real-game prices), and `CHEST_USD` in `cosmetics.js` for the chest. Change all three together.

## The currencies (`BENCH` in `cosmetics.js`)

Checked in December 2026 on the stores and the games' own news posts. Each is the smallest regular pack's list price; bigger packs give more per dollar, as our own emerald packs do.

| Currency | Smallest regular pack | One unit |
|---|---|---|
| Robux (Roblox, in the app) (`robux`) | 400 for $4.99 | $0.012 |
| V-Bucks (Fortnite) (`vbucks`) | 800 for $8.99 | $0.011 |
| Credits (Rocket League) (`credits`) | 500 for $4.99 | $0.010 |
| Show-Bucks (Fall Guys) (`showbucks`) | 800 for $8.99 | $0.011 |
| PitCoin (EA Sports F1) (`pitcoin`) | 2,000 for $1.99 | $0.0010 |
| Golden Eagles (War Thunder) (`eagles`) | 150 for $0.99 | $0.0066 |
| KR (Krunker) (`kr`) | 300 for $0.99 | $0.0033 |
| Golden Eggs (Shell Shockers) (`eggs`) | 30,000 for $3.00 | $0.00010 |
| Tokens (Disney Speedstorm) (`tokens`) | 200 for $1.99 | $0.010 |
| COD Points (Call of Duty) (`cod`) | 200 for $1.99 | $0.010 |
| FC Points (EA Sports FC) (`fc`) | 100 for $0.99 | $0.0099 |
| VC (NBA 2K) (`vc`) | 5,000 for $1.99 | $0.00040 |
| Madden Points (Madden NFL) (`madden`) | 500 for $4.99 | $0.010 |
| Auric Cells (Dead by Daylight) (`auric`) | 500 for $4.99 | $0.010 |
| GTA$ (GTA Online, Tiger Shark Card) (`gta`) | 250,000 for $4.99 | $0.000020 |
| Mammoth Coins (Brawlhalla) (`mammoth`) | 140 for $5.99 | $0.043 |
| Gems (Golf Clash) (`golfgems`) | 80 for $0.99 | $0.012 |

Games compared with mobile or PC games that sell items for money (puzzle apps, Hitman, PowerWash Simulator and so on) use plain dollars (`usd`).

Where the item prices come from, by real game:
- **Fortnite:** 800 V-Bucks went from $7.99 to $8.99 on 19 March 2026. Item prices kept their tiers: outfits 800 / 1,200 / 1,500 / 2,000, back blings 200 to 400, pickaxes and gliders 500 / 800 / 1,200 (sometimes 1,500), emotes 200 / 500 / 800, wraps 300 / 500 / 700, contrails 400 to 600, kicks 600 to 1,200.
- **Fall Guys:** 800 Show-Bucks went to $8.99 on 8 April 2026. Costumes 800 to 1,200, emotes 300 to 500.
- **Rocket League:** item shop prices in credits: Rare 50 to 150, Very Rare 100 to 200, Import 300 to 900, Exotic 700 to 800, Black Market 2,000 to 2,200.
- **Roblox:** emotes 55 to 250 Robux, game passes 200 to 400, VIP passes 400 to 800, BedWars kits 399 to 1,299, Tower Defense Simulator towers 395 to 2,999. Robux prices use the app's 400 for $4.99.
- **EA Sports F1:** liveries about 3,000 PitCoin, caps 2,750, the dearest items 7,500.
- **Dead by Daylight:** cosmetic pieces 50 / 100 / 250 / 400 / 550 Auric Cells, full outfits 270 / 675 / 1,080 / 1,485.
- **War Thunder:** camouflages and decals about 200 Golden Eagles, decorations about 500.
- **Krunker:** KR shop items from a few hundred KR to several thousand.
- **Shell Shockers:** weapon skins 7,500 to 25,000 Golden Eggs; the dearest bundles about $5.
- **Brawlhalla:** most skins 140 Mammoth Coins (80 to 500), emotes 40 to 120, KO effects 200 to 240, podiums 240.
- **Call of Duty:** bundles 1,200 to 2,400 COD Points.
- **NBA 2K:** custom shoes about 10,000 VC; designer shoes and jerseys 10,000 to 25,000.
- **GTA Online:** respray colours, wheels and clothing from a few thousand to a few hundred thousand GTA$; the $4.99 Tiger Shark card is 250,000 GTA$, so GTA$ items come out cheap.
- **Disney Speedstorm:** token packs confirmed (200 for $1.99); racer and outfit prices aren't published, so its rows are estimates in line with the other kart and party games here.
- **Golf Clash:** gem packs confirmed (80 for $0.99); ball bundle prices aren't published, so its rows are estimates.
- **Class games (Gimkit, Blooket) and Chess.com:** no paid cosmetics (paid plans only), so their games' rows copy cheap app themes ($0.49 to $2.99).

Sources (December 2026): techradar.com and vice.com (Fortnite's price rise), fallguys.com/news (Show-Bucks), dekudeals.com and psdeals.net (store pack prices: V-Bucks, Show-Bucks, Rocket League credits, Madden Points, Speedstorm tokens, Snake.io), rocketleague.com/news and earlygame.com (Rocket League shop), roblox.fandom.com and tds.fandom.com (Robux and Tower Defense Simulator), deadbydaylight.wiki.gg (Auric Cells), wiki.warthunder.com, krunkerio.fandom.com and krunker.io/guides, shellshockers.fandom.com (Egg Shack), brawlhalla.wiki.gg, coingate.com (COD Points), operationsports.com (VC), fifauteam.com (FC Points), gta.wiki, traxion.gg (F1), pocketgamer.biz and ea.com (Golf Clash), apps.apple.com (Subway Surfers, Trivia Crack and other apps).

## Back Room skins and accessories (the locker)

Priced from the Roblox avatar shop, 40% off. Each cell is the price and what it is in the shop.

| Locker slot | Common | Uncommon | Rare | Epic | Legendary |
|---|---|---|---|---|---|
| skin | $1.99 (14 em) | $3.49 (25 em) | $4.99 (35 em) | $6.99 (49 em) | $11.99 (85 em) |
| hat | $0.59 (71 mangos) | $0.99 (7 em) | $1.99 (14 em) | $2.99 (21 em) | $5.99 (42 em) |
| glasses | $0.49 (59 mangos) | $0.59 (71 mangos) | $1.49 (11 em) | $2.49 (18 em) | $3.99 (28 em) |
| cape | $0.59 (71 mangos) | $1.49 (11 em) | $2.49 (18 em) | $3.99 (28 em) | $6.99 (49 em) |
| trail | $0.59 (71 mangos) | $0.99 (7 em) | $1.99 (14 em) | $2.99 (21 em) | $4.99 (35 em) |
| aura | $0.59 (71 mangos) | $1.49 (11 em) | $2.49 (18 em) | $3.99 (28 em) | $6.99 (49 em) |
| pet | $0.99 (7 em) | $2.49 (18 em) | $3.49 (25 em) | $4.99 (35 em) | $8.99 (64 em) |

## Drops

Every look comes out of a drop, by chance: common 60%, uncommon 20%, rare 12.5%, epic 5%, legendary 2.5%, and every item of a rarity is equally likely (when a drop has no item of some rarity, the others share its odds).

- The **Skin Chest** is **$0.59 (71 mangos: 4 emeralds and 3 mangos)** for one of the 100 skins (`CHEST_USD`; $0.99 until 23 December 2026).
- **Every other drop** costs a fifth (`DROP_SHARE` in `cosmetics.js`) of what its average roll is worth at list price, snapped to a store price. An average roll is weighted by the odds, so rare things count as rarely as they come.
- **An item you already own** pays back 40% of the drop's price (`REFUND_SHARE`), so opening drops can never make mangos.
- Five or ten at a time cost five or ten times as much. No discount.

| Price | Drops |
| --- | --- |
| $0.29 (35 mangos) | Accessory Chest; the whole-game drops of every game but the four below; most kinds (decals, trails, hats, liveries, helmets...) |
| $0.39 (47 mangos) | Boostball goal explosions; Tumble Trials patterns, hats, faces and dances; Props vs Hunters outfits; Battle Royale emotes; Backrooms eliminations and celebrations |
| $0.49 (59 mangos) | Tumble Trials (all); gun skins in Battle Royale and Backrooms |
| $0.59 (71 mangos) | Skin Chest; Rumble Karts, Battle Royale and Backrooms (all); Rumble Karts karts; Battle Royale glider trails |
| $0.99 (7 em) | Rumble Karts drivers; Tumble Trials costumes; Battle Royale outfits, gliders and pickaxes; Backrooms outfits |

**One reroll a month**, free: a drop opened in the last 30 days goes back and is rolled again, once, and it can't give the same item. It is never saved up. (`README.md`, Drops, has the rules.)

Before (until 17 December 2026) every skin, accessory and game item cost the same by rarity: $0.49 / $0.99 / $2.99 / $4.99 / $7.99.

## Game items, by game

Every game with items has its own rows. The table gives each game's range; for every slot's five prices run

```
node e63334287a3deaa3/shop/tools/server-data.js --prices          (every game)
node e63334287a3deaa3/shop/tools/server-data.js --prices boostball
```

which prints, for each slot, how many items are on sale and how many aren't yet, the five prices in dollars and in mangos, and the row in the game's own currency. It writes nothing. "On sale" means sold once payments open; "Not yet" means the item is only in `shop/catalog/` so far.

| Game (folder) | Priced like | Currency | Slots | On sale | Not yet | Cheapest | Dearest |
|---|---|---|---|---|---|---|---|
| 2048 (`2048`) | 2048 (mobile) | usd | 5 | 8 | 42 | $0.29 | $2.49 |
| Agent 00X (`blacktie`) | Hitman: World of Assassination | usd | 4 | 0 | 44 | $0.29 | $4.99 |
| Asteroid Run (`asteroid-run`) | Subway Surfers / Run 3 | usd | 6 | 59 | 72 | $0.29 | $2.99 |
| Backrooms 1v1–4v4 (`backrooms-1v1`) | Fortnite (1v1 build fights) | vbucks | 9 | 77 | 85 | $0.59 | $12.99 |
| Backrooms Escape (`backrooms-escape`) | Dead by Daylight | auric | 5 | 0 | 44 | $0.29 | $3.49 |
| Battle Royale (`drop-zone`) | Fortnite | vbucks | 14 | 246 | 169 | $0.59 | $12.99 |
| Bed Battles (`bunkfall`) | Roblox BedWars | robux | 6 | 0 | 67 | $0.59 | $6.99 |
| Blitzline (`blitzline`) | Madden NFL | madden | 5 | 0 | 50 | $0.59 | $6.99 |
| Blockstorm (`blockstorm`) | Krunker | kr | 7 | 30 | 94 | $0.29 | $11.99 |
| Boostball (`boostball`) | Rocket League | credits | 12 | 216 | 189 | $0.29 | $11.99 |
| Boxed (`boxed`) | math practice apps | usd | 3 | 0 | 22 | $0.29 | $1.99 |
| Chromaflage (`chromaflage`) | Roblox hide and seek | robux | 7 | 33 | 55 | $0.29 | $5.99 |
| Dark Splash (`hush-pools`) | Dead by Daylight | auric | 4 | 0 | 47 | $0.29 | $8.99 |
| Deepword (`deepword`) | word apps and .io brawlers | usd | 5 | 0 | 53 | $0.29 | $2.99 |
| Escapade (`escapade`) | Roblox escape obbies | robux | 7 | 37 | 77 | $0.29 | $5.99 |
| Fastbreak (`fastbreak`) | NBA 2K | vc | 5 | 0 | 50 | $0.59 | $5.99 |
| Flickerwood (`flickerwood`) (archived) | mobile maze games | usd | 4 | 28 | 0 | $0.29 | $2.99 |
| Flip Rider (`flipline`) | Trials and Bike Race | usd | 5 | 0 | 51 | $0.29 | $2.99 |
| Flood Crew (`ebbwork`) | PowerWash Simulator | usd | 5 | 0 | 46 | $0.29 | $4.99 |
| Forkful (`forkful`) | Chess.com | usd | 3 | 0 | 26 | $0.29 | $2.99 |
| Geometry Run (`beatvault`) | rhythm runners | usd | 5 | 0 | 62 | $0.29 | $1.99 |
| Glidepuck (`glidepuck`) | mobile air hockey games | usd | 5 | 0 | 58 | $0.29 | $2.49 |
| Golf Tour (`fairwild`) | Golf Clash | golfgems | 5 | 0 | 60 | $0.39 | $8.99 |
| Grand Burglary (`slickwater`) | GTA Online | gta | 6 | 0 | 83 | $0.29 | $2.99 |
| Gridpop (`gridpop`) | Block Blast / 1010! | usd | 5 | 8 | 42 | $0.29 | $2.49 |
| Halfsky (`halfsky`) | mobile auto-runners | usd | 4 | 0 | 41 | $0.29 | $2.49 |
| Hotspot (`hotspot`) | geography guessing apps | usd | 3 | 0 | 24 | $0.29 | $1.99 |
| Hunch (`hunch`) | Wordle-style apps | usd | 3 | 0 | 24 | $0.29 | $1.99 |
| Hunger Trials (`hemlock`) | Fortnite | vbucks | 5 | 0 | 61 | $1.49 | $12.99 |
| Hype Cycle Exchange (`hype-cycle-exchange`) | class games | usd | 3 | 0 | 26 | $0.29 | $1.99 |
| Idle Garage Tycoon (`gearhead`) | Roblox tycoons | robux | 3 | 0 | 13 | $0.59 | $5.99 |
| Idle Mine Tycoon (`motherlode`) | Roblox tycoons | robux | 4 | 0 | 15 | $0.59 | $6.99 |
| Idle Woodshop Tycoon (`heartwood`) | Roblox tycoons | robux | 3 | 0 | 14 | $0.59 | $5.99 |
| Leaf Sweep (`windrow`) | PowerWash Simulator | usd | 5 | 0 | 46 | $0.29 | $2.99 |
| Lokop (`lunge-line`) | Brawlhalla | mammoth | 5 | 0 | 51 | $0.99 | $7.99 |
| Mainstream (`mainstream`) | daily puzzle apps | usd | 3 | 0 | 22 | $0.29 | $1.99 |
| Melon Merge (`melon-merge`) | Suika Game (mobile merge games) | usd | 6 | 12 | 52 | $0.29 | $2.99 |
| Nearword (`nearword`) | word-guessing apps | usd | 3 | 0 | 22 | $0.29 | $1.99 |
| Patchwork Tower (`patchwork-tower`) (archived) | mobile arcade games | usd | 4 | 29 | 0 | $0.29 | $2.99 |
| Pitchside (`pitchside`) | EA Sports FC | fc | 7 | 0 | 60 | $0.59 | $6.99 |
| Poopdle (`poopdle`) | word ladder apps | usd | 3 | 0 | 22 | $0.29 | $1.99 |
| Props vs Hunters (`odd-one-out`) | Roblox prop hunt | robux | 7 | 62 | 85 | $0.39 | $6.99 |
| Puffer Party (`puffer-party`) | Roblox Word Bomb | robux | 7 | 32 | 74 | $0.39 | $5.99 |
| Putt Putt (`putterby`) | Golf Clash | golfgems | 5 | 0 | 62 | $0.29 | $5.99 |
| Quizstream (`quizstream`) | class quiz games | usd | 3 | 0 | 28 | $0.29 | $1.99 |
| Rampline (`rampline`) | Hot Wheels Unleashed / Trackmania | usd | 8 | 102 | 96 | $0.29 | $4.99 |
| Rimshot (`rimshot`) | NBA 2K | vc | 6 | 0 | 60 | $0.39 | $5.99 |
| Rumble Karts (`rumble-karts`) | Disney Speedstorm (kart racer) | tokens | 9 | 80 | 102 | $0.59 | $11.99 |
| Sandspike (`sandspike`) | mobile sports games | usd | 5 | 0 | 53 | $0.29 | $2.99 |
| Scribble Live (`sketchy`) | drawing party games | usd | 5 | 0 | 57 | $0.29 | $1.99 |
| Shell Crackers (`shell-crackers`) | Shell Shockers | eggs | 7 | 79 | 95 | $0.29 | $2.99 |
| Showdown (`showdown`) | Zynga Poker / WSOP | usd | 7 | 35 | 84 | $0.29 | $4.99 |
| Sky Duel (`sky-duel`) | War Thunder | eagles | 7 | 35 | 76 | $0.39 | $4.99 |
| Slipstream (`slipstream`) | EA Sports F1 | pitcoin | 10 | 108 | 112 | $0.29 | $4.49 |
| Slither Snake (`coil`) | Snake.io / slither.io | usd | 11 | 99 | 139 | $0.29 | $3.49 |
| Sloped (`rollaway`) | endless ball runners | usd | 4 | 0 | 46 | $0.29 | $2.49 |
| Smash Dudes (`kerfuffle`) | Brawlhalla | mammoth | 6 | 0 | 68 | $0.49 | $7.99 |
| Spire (`spire`) | Roblox obbies | robux | 7 | 37 | 77 | $0.29 | $5.99 |
| Stackfall (`stackfall`) | Tetris (mobile) | usd | 6 | 15 | 48 | $0.29 | $2.99 |
| Stringwatch (`stringwatch`) | night-shift horror games | usd | 5 | 0 | 48 | $0.29 | $2.99 |
| Sudoku (`ninefold`) | sudoku apps | usd | 3 | 0 | 24 | $0.29 | $1.99 |
| Sumo Duel (`ringout`) | Fall Guys | showbucks | 5 | 0 | 51 | $1.49 | $7.99 |
| Tank Duel (`tread-duel`) | War Thunder | eagles | 5 | 0 | 53 | $0.39 | $4.99 |
| Thereabouts (`thereabouts`) | daily puzzle apps | usd | 3 | 0 | 20 | $0.29 | $1.99 |
| Tidewick (`tidewick`) (archived) | mobile retro platformers | usd | 4 | 30 | 0 | $0.29 | $2.99 |
| Tower Defense (`lanternhold`) | Roblox Tower Defense Simulator | robux | 7 | 30 | 71 | $0.39 | $8.99 |
| Trivium (`trivium`) | Trivia Crack | usd | 6 | 0 | 68 | $0.29 | $2.99 |
| Tumble Trials (`tumble-trials`) | Fall Guys | showbucks | 13 | 126 | 130 | $0.59 | $7.99 |
| Turbo Trail (`turbo-trail`) | Roblox speedrun obbies | robux | 7 | 37 | 77 | $0.29 | $5.99 |
| Updraft (`updraft`) | Roblox tower climbs | robux | 9 | 76 | 104 | $0.39 | $5.99 |
| Wet Paint (`wet-paint`) | Hitman: World of Assassination | usd | 4 | 0 | 29 | $0.29 | $2.99 |
| WWII Frontline: Warzone (`warzone`) | Call of Duty | cod | 3 | 0 | 27 | $0.59 | $9.99 |
| WWII: Frontline (`ironveil`) | Call of Duty | cod | 4 | 0 | 33 | $0.59 | $6.99 |
| WWII: Ironwing (`ironwing`) | War Thunder | eagles | 4 | 0 | 39 | $0.39 | $4.99 |
| Yardstick (`yardstick`) | daily puzzle apps | usd | 3 | 0 | 20 | $0.29 | $1.99 |

75 games: 1766 game items on sale (when payments open), 4121 not on sale yet. All of them can only be won, in drops.

## Items not on sale yet (`shop/catalog/`)

Every live and preview game (archived games and the Daily Puzzles hub aside) has a file in `shop/catalog/` with new skins and other items for later: about 4,300 in all, each with a name, rarity, colours and its price from the game's rows. Nothing on the site loads these files, except the games that already draw theirs with `lockerkit.js` (Agent 00X so far) and Wet Paint's own locker; only the captains see them. Otherwise only `server-data.js` reads them, so the server catalogue lists and prices them but marks them **not on sale**: the server refuses to sell, gift or pack them (answer `soon`), no chest can roll one, and none is ever given away free. `shop/catalog/README.md` explains the format and the steps to put a game's items on sale (draw them in the game first).

## Tycoon games (`tycoon-shop.js`, `rbx` on every item)

Every pass and product is priced in Robux, like a Roblox tycoon, and turned into dollars at 400 Robux for $4.99, times `SCALE` (0.6). Before is the price from 17 to 23 December 2026, when `SCALE` was 1.

| Item | Roblox price | Our price | In the shop | Before |
|---|---|---|---|---|
| 2x Profits | 449 R$ | **$3.36** | 24 emeralds | $5.60 |
| Auto-Collect / Auto-Run | 299 R$ | **$2.24** | 16 emeralds | $3.73 |
| Faster Crews / Turbo Crew | 199 R$ | **$1.49** | 11 emeralds | $2.48 |
| Bigger Yards / Deep Bins | 149 R$ | **$1.12** | 8 emeralds | $1.86 |
| Idle Pro (better offline earnings) | 399 R$ | **$2.99** | 21 emeralds | $2.48 |
| Golden Axe | 249 R$ | **$1.86** | 13 emeralds | $3.11 |
| Express Lift | 149 R$ | **$1.12** | 8 emeralds | $3.11 |
| VIP (Idle Garage Tycoon) | 199 R$ | **$1.49** | 11 emeralds | $4.68 |
| Mega Profits (another 2x) | 799 R$ | **$5.98** | 42 emeralds | $9.97 |
| Extra Hands I (a free extra of every helper you have) | 99 R$ | **$0.74** | 89 mangos | $1.24 |
| Extra Hands II | 149 R$ | **$1.12** | 8 emeralds | $1.86 |
| Extra Hands III | 199 R$ | **$1.49** | 11 emeralds | $2.48 |
| Cash Bag (5 min of income) | 25 R$ | **$0.19** | 23 mangos | $0.31 |
| Cash Crate (15 min) | 69 R$ | **$0.52** | 63 mangos | $0.86 |
| Cash Truck (1 hour) | 249 R$ | **$1.86** | 13 emeralds | $3.11 |
| Cash Vault (4 hours, best value) | 749 R$ | **$5.61** | 40 emeralds | $9.34 |
| 2x Boost, 10 minutes | 49 R$ | **$0.37** | 44 mangos | $0.61 |
| 2x Boost, 30 minutes | 99 R$ | **$0.74** | 89 mangos | $1.24 |
| 2x Boost, 2 hours | 299 R$ | **$2.24** | 16 emeralds | $3.73 |

Three passes were repriced on 24 December 2026 (owner decision), by what they saved a player when measured on 23 December (Idle Pro 22 to 25 minutes a day in the Garage and the Woodshop, VIP and Express Lift 4; the next table is newer): Idle Pro was 199 R$ ($1.49), VIP 375 R$ ($2.81) and Express Lift 249 R$ ($1.86).

Extra Hands II, III and Mega Profits are steps up: the shop keeps each one shut ("Get 2x Profits first") until the player owns the one below. Bought alone, Mega Profits would be 2x Profits for $2.62 more, and Extra Hands III would be Extra Hands I at twice the price.

A bigger pack is never worse value: a dollar buys 26 minutes of income as a Cash Bag, 29 as a Crate, 32 as a Truck and 43 as a Vault (`tycoon-test.js` checks it). The Crate was 79 R$ until December 2026, dearer than three Bags.

### What the tycoon passes are worth, 24 December 2026

Measured again on the version with the prices above (#1145): the foreman's own pot, dearer late buildings and barn jobs at +2% in the Garage, finished mines that help the others and a dearer Prism Deep in the Mine, the small-upgrades button in the Woodshop. No price was changed for it. A scripted player makes three 12-minute visits a day, sees no ads, does what the game offers by hand (barn, bones, treehouse, boat) but not the day's jobs, and buys one pass after day 1; nine seeds in the Mine, six in the others.

**Saved** is how many minutes of play a day the pass is worth: how many more minutes somebody without it (the middle one of the seeds) has to play to have earned as much, divided by the days since it was bought, on average over days 3 to 13. "All built" is the day everything is built, on average. Without a pass: **9.8** in the Mine (8.0 to 10.3), **10.1** in the Garage (9.6 to 10.2), **7.3** in the Woodshop (6.9 to 7.9).

| Pass | Price | Mine: saved, all built | Garage: saved, all built | Woodshop: saved, all built |
|---|---|---|---|---|
| 2x Profits | $3.36 | 13 min, day 8.3 | 17 min, day 6.5 | 19 min, day 5.0 |
| 2x Profits and Mega Profits | $9.34 | 35 min or more, day 6.4 | 37 min or more, day 5.7 | 43 min or more, day 4.0 |
| Auto-Run / Auto-Collect | $2.24 | 6 min, day 8.6 | 7 min, day 8.8 | 12 min, day 5.8 |
| Idle Pro | $2.99 | 12 min, day 7.3 * | 12 min, day 7.4 | **22 min, day 5.2** |
| Faster Crews / Turbo Crew | $1.49 | 5 min, day 9.2 | 10 min, day 8.5 | 7 min, day 6.2 |
| Deep Bins / Bigger Yards | $1.12 | 4 min, day 8.5 | | 5 min, day 6.3 |
| Express Lift | $1.12 | 3 min, day 9.0 | | |
| Golden Axe | $1.86 | | | 8 min, day 6.1 |
| VIP | $1.49 | | 9 min, day 8.6 * | |
| Extra Hands I | $0.74 | 4 min, day 8.3 | 9 min, day 8.6 | 6 min, day 6.1 |
| Extra Hands I to III | $3.35 | 15 min, day 7.8 | 21 min, day 6.3 | 17 min, day 5.0 |
| Every pass | | day 4.4 | day 3.3 | day 2.1 |

\* Made better later on 24 December 2026, at the same price, and measured again on six seeds: Idle Pro in the Mine now pays for up to 10 hours away instead of 6 and adds 25% to every sale; VIP in the Garage adds 40% to everything instead of 20%. Measured the same day without the change they saved 8 and 5 minutes. With every pass everything is built on day 3.9 in the Mine (3.6 before; the seeds differ by more than that) and day 3.1 in the Garage (3.2).

"Or more": it earned more than somebody without it does in 28 days. One seed differs from the next by 2 to 5 minutes, so smaller differences than that are noise, and so are half days in the Mine. These minutes are not to be compared one by one with the table this one replaced, whose way of counting was not written down; the days can be.

**Minutes saved a day for each dollar**, the same numbers divided by the price:

| Pass | Mine | Garage | Woodshop |
|---|---|---|---|
| Extra Hands I | 5.5 | 11.8 | 8.4 |
| 2x Profits | 3.8 | 5.2 | 5.7 |
| Extra Hands I to III | 4.5 | 6.3 | 5.0 |
| Mega Profits on top of 2x | 3.7 or more | 3.3 or more | 4.0 or more |
| Faster Crews / Turbo Crew | 3.2 | 6.8 | 4.8 |
| Deep Bins / Bigger Yards | 3.4 | | 4.5 |
| Auto-Run / Auto-Collect | 2.9 | 3.1 | 5.2 |
| Express Lift | 2.9 | | |
| Golden Axe | | | 4.1 |
| Idle Pro | 4.0 * | 3.9 | 7.4 |
| VIP | | 6.1 * | |

What is a poor deal for the player, for the owners to decide (no price was changed):

- **Idle Pro in the Mine** and **VIP in the Garage** were the two poorest; both were given more to do (see \* above).
- **Founder's Car**: it cost $3.74 and earned nothing. Since 24 December 2026 it is not sold: the car is a Legendary look in the Garage's drops.
- **Auto-Collect in the Garage** saves less than Turbo Crew and costs $0.75 more. What it is also for, never having to walk to the register, is only partly in these minutes: the scripted player spends about 4 seconds on that every 25.

Idle Pro depends on long breaks: for somebody who is back within 3 hours it only doubles the money earned while away. Not measured: passes bought later than day 1, players who never start over, and real children.

### What the tycoon passes were worth before that

**Old numbers**, from before 24 December 2026: the games have changed since, so the days here (13 days for everything, for example) are no longer true. They are kept because nobody has measured again how much faster money comes in at each point (the first column).

Measured by playing each game with a bot that plays like a kid, three 12-minute visits a day. The first column is how much faster money comes in with the pass, at the same point of the same game (seven points from minute 22 to minute 400, two seeds, ten runs a point): the average, then the lowest and highest point. The second is how many days until everything is built, over three seeds. Measure again after changing a pass, a cost or an ad.

The Woodshop's Auto-Collect and the Mine's Auto-Run cost two thirds of 2x Profits, so on top of the work they save, every sale pays 60% more. It was 20% until December 2026, which saved 0 to 1.7 days for the second-highest price of each game's own passes. The Garage's Auto-Collect went from 20% to 40%, not 60%: from 50% up, every pass together finishes that game in under 1.7 days on most seeds. `tycoon-test.js` checks that all three stay worth their price and never pay more than 2x Profits, and that every pass's text says the number the game uses.

**Idle Woodshop Tycoon**

| Pass or ad | Money, average (low to high) | Everything built |
|---|---|---|
| Free, no ads | | 13.0 to 13.3 days |
| Free, every ad every day | | 9.7 to 11.0 |
| 2x Profits, or Mega Profits | x2.00 | 8.0 to 8.3 |
| Auto-Collect | x1.65 (1.48 to 2.00) | 9.7 to 10.0 |
| Faster Crews | x1.36 (1.17 to 1.51) | 9.3 to 9.7 |
| Bigger Yards | x1.24 (1.12 to 1.33) | 10.6 to 11.0 |
| Golden Axe | x1.28 (1.18 to 1.34) | 10.0 to 11.0 |
| Idle Pro | x2.00 while away | 7.0 to 7.3 |
| Extra Hands I | x1.26 (1.13 to 1.42) | 10.3 to 11.7 |
| Extra Hands I, II and III | x1.9 | 8.3 to 8.7 |
| Every pass | | 2.7 to 3.3 |

**Idle Mine Tycoon** (nine points from minute 5 to minute 390, three seeds)

| Pass or ad | Money, average (low to high) | Everything built |
|---|---|---|
| Free, no ads | | 11.3 to 13.0 days |
| Free, every ad every day | | 9.0 to 9.3 |
| 2x Profits, or Mega Profits | x2.10 (2.00 to 2.32) | 7.3 to 8.0 |
| Auto-Run | x1.65 (1.60 to 1.78) | 9.3 |
| Faster Crews | x1.54 (1.49 to 1.65) | 8.7 to 9.3 |
| Deep Bins | x1.24 (1.17 to 1.66) | 10.3 to 11.3 |
| Express Lift | x1.22 (1.20 to 1.27) | 10.3 to 11.3 |
| Idle Pro | x2.00 while away | 9.7 to 11.0 |
| Extra Hands I | x1.38 (1.15 to 1.52) | 10.0 |
| Extra Hands I, II and III | x2.5 (1.52 to 2.94) | 7.0 to 7.3 |
| Every pass | | 2.3 |

**Idle Garage Tycoon** (nine points from minute 4 to minute 430, two seeds, four runs a point)

| Pass or ad | Money, average (low to high) | Everything built |
|---|---|---|
| Free, no ads | | 12.7 to 14.0 days |
| Free, every ad every day | | 11.7 to 12.0 |
| 2x Profits, or Mega Profits | x2.06 (2.00 to 2.50) | 8.0 to 9.3 |
| Auto-Collect | x1.42 (1.40 to 1.49) | 10.3 to 10.7 |
| Turbo Crew | x1.50 (1.42 to 1.63) | 11.0 to 11.7 |
| VIP | x1.39 (1.16 to 1.72) | 11.3 to 12.0 |
| Idle Pro | x1.7 to x4.4 for 5 hours away, x2.0 to x5.4 for a night | 10.7 to 11.0 |
| Extra Hands I | x1.67 (1.35 to 2.49) | 10.3 to 11.7 |
| Extra Hands I, II and III | x3.74 (2.42 to 7.48) | 8.2 to 8.6 |
| Every pass | x60 (23 to 133) | 1.7 to 1.8 |

Idle Pro adds nothing to a break under 3 hours once the Founder upgrade "Offline earnings" is full; its text in the shop then offers only the longer hours.


"Buy now" (instant buy) in the tycoons uses the smallest Cash product that covers what the player is short of, so it costs one of the Cash prices above.

## Golf Tour XP packs (`products` in `shop/catalog/fairwild.js`)

Golf Tour's upgrade shop has three Get more XP packs (`XP_PACKS` in `fairwild/index.html`). They are priced and on the server's list (`PRODUCTS.fairwild` in `functions/_catalog.js`), but **not on sale**: the game still says Coming soon and nothing sells them. They go on sale together: `XP_PACKS.enabled` in the game and `live: true` on each product (`server-data.js` fails if only one is on), and the game must then hand the XP over (see Golf Tour in `README.md`).

Golf Clash, the game Golf Tour's prices follow, sells coins (what its club upgrades cost) for gems: from 2,000 coins for 60 gems to 2,000,000 coins for 20,000 gems, so a big bundle gives about three times as many coins per gem. Its first tour costs 1,000 coins to enter, with 2,000 to the winner. Golf Tour's nearest thing to one Golf Clash match is a Quick 3 on Pro, which pays about 50 XP. So 1,000 XP is about 20 early wins, or 40,000 Golf Clash coins. Each pack's price is in gems, at the rate of a Golf Clash bundle that size (between the two published rates), then times `PRICE_SCALE` like everything else:

| Pack | Golf Clash coins | Gems | Our price | In the shop |
|---|---|---|---|---|
| 1,000 XP (about 3 Pro 18-hole rounds) | about 40,000 | 750 | **$5.99** | 42 emeralds |
| 3,000 XP (about 10 rounds) | about 120,000 | 1,900 | **$14.99** | 106 emeralds |
| 8,000 XP (about 27 rounds, 40% of every upgrade) | about 320,000 | 4,300 (about $53) | **$29.99** | 212 emeralds |

Golf Clash's in-between bundle sizes aren't published, so the gem counts are estimates. Sources: pocketgamer.biz (Golf Clash's coin bundles and gem packs) and Golf Clash's help pages at playdemic.helpshift.com (tour entry fees).

## Emerald packs (real money, `EMERALD_PACKS` in `wallet.js`)

These are already in dollars, and the December 2026 price changes left them alone (why is at the top of this page):

| Pack | Price | Emeralds |
|---|---|---|
| Handful | $0.99 | 7 |
| Pouch | $4.99 | 39 |
| Sack | $9.99 | 80 |
| Chest | $19.99 | 180 |
| Buttload | $49.99 | 1,000 |
| Vault | $99.99 | 4,000 |

## Changing a price

There are two ways. A change made on the admin page wins over the code until it's removed there.

**Live, on the admin page's Pricing tab** (`d06440218d1813a3/pricing.js`; the admin page in `README.md` has the details). No new version of the site is needed.
- It shows every price: the scale, each currency's smallest pack, every game's rows (five amounts in that game's own currency), every item, Golf Tour's XP packs, every tycoon pass and product, and what each drop comes to.
- It changes any of those. An item or product gets a store price ($0.29 to $49.99); a tycoon pass or product gets any price from $0.01 to $200, in whole cents.
- A drop can't be given a price of its own: it follows its items. It can't change the Skin Chest, the duplicate refund or the emerald packs (Stripe's prices); those stay in the code.
- **Save** signs the list of changes with the admin key. The server (`functions/_prices.js`) checks it and keeps it in Firestore `prices/live`, and every save in `prices_log`, which the tab's History lists (Load brings one back).
- The wallet charges the new prices within 15 seconds, and the shop, lockers and tycoon games show them, because they come with every wallet state.
- A purchase sends the price the page showed, and the server never charges more than that. If the price went up, the server refuses ("The price just changed"), and the page then shows the new price.
- To undo a change, press Reset on its row, or the item's "By its row", or "Back to the code's prices", then Save.

**In the code** (a new version of the site):

1. Change the row: a game's slot in `PRICEBOOK` (or `BENCH` for a currency, `PRICE_SCALE` for everything) in `cosmetics.js`; a game that only has back-end items keeps its rows in its own `shop/catalog/<game>.js` (`prices`), and its products there too (`products`: Golf Tour's XP packs); a tycoon item's `rbx` (or `SCALE`) in `tycoon-shop.js`; `CHEST_USD` for the chest.
2. Run `node e63334287a3deaa3/shop/tools/server-data.js`. It refuses a price that isn't a store price, a drop that costs no more than its duplicates could pay back, and anything else that would let mangos be made.
3. Commit `functions/_catalog.js` too. The server only charges what that file lists.
4. If the admin page has a change in force for that price, it still wins: the Pricing tab's "Not the code's price" filter lists every price the admin page changes.
