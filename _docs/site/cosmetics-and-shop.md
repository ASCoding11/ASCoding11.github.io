# Cosmetics and shop

`e63334287a3deaa3/cosmetics.js` · [All notes](../../README.md)

`e63334287a3deaa3/cosmetics.js`, `wallet.js` and `shop/`: skins, accessories, drops (random chests) and the coins to
buy them with (Back Room). ("In no pack" below is from before December 2026: today an item is either in its game's
drops or has `give`.)

**Switched off**: the one switch is `PAYMENTS.enabled` in `wallet.js` (false; see "Server wallet" below), with
`var ENABLED = false;` at the top of `cosmetics.js` also false; while both are false every part of it is hidden (no
Shop chip, no wallet, no chests, no skin picker, nothing saved), and `shop/` then only says the shop isn't open yet,
except the captains' preview (below). `?cosmetics=1` turns it on for testing, on localhost or in an automated
browser only (the check is `captains.js`'s, above, which every page loads before `cosmetics.js`; without it the
address does nothing). The site's captains are not let in here early: for them only the three games' own screens
open, and the shop, the wallet, earning and buying stay shut like for everyone else (`on()` asks `captains.js`'s
`open()`, which leaves captains out). Hub pages load both scripts (`cosmetics.js` with `data-hub`, which adds an
"emeralds · Shop" chip to the `.topbar` or to an element marked `data-cosmetics-slot` when switched on). Props vs
Hunters's 33 items (14 hunter outfits, 6 hunter tools, 8 prop taunts and 5 catch poofs) are in `GAME_ITEMS` under
`odd-one-out` (prefix `oo`), drawn and played by `odd-one-out/wardrobe.js`, in no pack: captains wear them free in
the game's Wardrobe (see Props vs Hunters above). Chromaflage's 13 Seeker kit items (7 hats, 4 tools, a catch splash
and a caught animation; ids `cf-…`) are in `GAMES` as `chromaflage` and in no pack: captains wear them free in the
game's Seeker kit (`chromaflage/kit.js`; seekers only) and nothing is sold. Rampline's Captain's garage items (cars,
paints, wheels, tyre smoke, horns; game `rampline`, prefix `rl`) are in the catalogue too, drawn by
`rampline/garage.js` and free to wear for captains while the shop is shut. Asteroid Run's 39 game items (19 aliens,
10 run trails and 10 tunnel colours) are in `GAME_ITEMS` too, in no pack: captains wear them free in Asteroid Run's
Wardrobe, which draws them by slot and number (see Asteroid Run above; the shop's small `itemSvg()` picture is the
plain fallback for its aliens and tunnel colours). Shell Crackers' 43 game items (19 egg types, 7 hats, 12 gun skins
and 5 crack effects; slots `egg`, `hat`, `gun`, `crack`, ids `sc-…`) are drawn by `shell-crackers/kit.js`, are in no
pack yet, and for now are only worn by captains, free, through the game's Locker (see Shell Crackers above). Tumble
Trials' 83 Closet items (10 colours, 6 premium colours, 9 patterns, 9 underpants, 14 hats, 6 faces, 12 costumes, 6
victory dances, 6 fall screams and 5 knockout splashes; ids `tt-…`) are in `GAMES` as `'tumble-trials'` and in no
pack: captains wear them free in the game's Closet (`tumble-trials/closet.js`) and nothing is sold. Rumble Karts' 53
(17 drivers, 15 karts, 8 wheels, 5 horns and 8 wreck effects) are in `GAMES` as `rumble-karts` but in no pack: today
only captains wear them, free, through the game's own Garage (see Rumble Karts above), which keeps what they wear in
its own `rk_cos`. Updraft's 40 items (22 skins, 6 backpacks, 3 height rewards marked `give: 'earned'`, 5 fall
screams and 4 trails) are in `GAME_ITEMS` under `updraft` (prefix `up`), drawn by `updraft/gear.js`, in no pack, and
worn only through the game's own Gear screen for now (captains only; see Updraft above). Slither Snake's 74 game
items (colours, animal and design patterns, object snakes, heads, a trail and death bursts) are in `GAME_ITEMS` too,
in no pack: captains wear them free in Slither Snake's Wardrobe, which draws them by slot and number (see Slither
Snake above). Showdown's 35 items (18 seat looks, 7 card backs, 5 felts and 5 win flourishes; game `showdown`,
prefix `sd`) are drawn by `showdown/wardrobe.js`, are in no pack, and are worn free by captains only through the
game's Wardrobe (see Showdown above). Puffer Party's 32 items (18 puffer hats, 6 answer trails, 5 pops and 3 victory
effects; game `puffer-party`, prefix `pp`) are drawn by `puffer-party/wardrobe.js`, are in no pack, and are worn
free by captains only through the game's Wardrobe (see Puffer Party above). Tower Defense's 30 items (12 tower
banners, 9 lanterns, 5 flame colours and 4 build bursts; game `lanternhold`, prefix `lh`) are drawn by
`lanternhold/wardrobe.js`, are in no pack, and are worn free by captains only through the game's Wardrobe (see Tower
Defense above). Sky Duel's 35 items (19 paints, 5 noses, 6 trails and 5 shoot-down effects; slots `paint`, `nose`,
`trail`, `boom`, ids `sd-…`) are in `GAMES` as `'sky-duel'` and in no pack: captains wear them free in the game's
Paint Shop (`sky-duel/hangar.js`) and nothing is sold. Blockstorm's 30 items (16 outfits, 7 hats and 7 gun skins;
slots `outfit`, `hat`, `gun`, ids `bs-…`) are in `GAMES` as `blockstorm` and in no pack: captains wear them free in
the game's Locker (`blockstorm/locker.js`) and nothing is sold.

- **Coins.** Mangos are the small coin and emeralds the big one: 17 mangos make an emerald (13 until 19 Nov 2026;
  saved test balances were kept as the same number of mangos, since the system has never been public). Emeralds are
  only bought with real money, in `wallet.js`'s `EMERALD_PACKS`, the owner's six packs as created in Stripe: Emerald
  Handful 7 for $0.99, Emerald Pouch 39 for $4.99, Emerald Sack 80 for $9.99, Emerald Chest 180 for $19.99, Emerald
  Buttload 1,000 for $49.99 and Emerald Vault 4,000 for $99.99 (the owner's numbers: every bigger pack is better
  value on purpose). The server has its own copy of these counts and prices (`functions/_catalog.js`, generated) and
  never takes a count from Stripe or the page. "Emerald Chest" is a pack of emeralds, not the loot Chest: the shop
  lists it under "Buy emeralds" with its card saying "180 emeralds". With the server wallet each pack has a Buy
  button that goes to Stripe Checkout (see "Server wallet"); otherwise the shop shows it as "Not available yet". The
  packs' old `link: ''` fields are no longer used. Mangos only come from breaking emeralds: the balance is whole
  mangos, and a price that isn't whole emeralds leaves the change in mangos (shown as "3 emeralds 9 mangos").
  `BackRoomWallet.{balance(), inEmeralds(), format(), earn(mangos, why), spend(mangos, why), log()}` fires
  `backroom:wallet` on `document` when the balance changes.
- **Earning: off on purpose (19 Nov 2026).** Coins come from real money only: `PLAY_PAYS = false` and `WELCOME = 0`
  in `wallet.js`, so playing pays nothing and there is no welcome gift (the shop's Wallet tab says so). What follows
  is how earning works if `PLAY_PAYS` is ever set back to true. Play pays mangos through stats.js's existing hooks.
  `wallet.js` wraps `BackRoomStats.add/max/min` in the page and in a hub page's game frames, and pays from `EARN`:
  mangos per unit for counts, per call for bests, and a daily cap per game by the browser's date. Every change is
  logged in `wallet:log` (the last 200). There's a one-time 20-emerald welcome gift when the shop first opens.
- **Prices are set in dollars (December 2026).** Every price on the site is written in US dollars and turned into
  mangos by one function, `usdToMangos(usd)` (in `wallet.js`, copied in `cosmetics.js` and `tycoon-shop.js`;
  `server-data.js` fails if they disagree): at the smallest emerald pack's rate, 7 emeralds (119 mangos) for $0.99,
  rounded to whole emeralds from $0.99 up and to whole mangos below. Since 23 December 2026 every price is about 40%
  below what the real game that inspired its game charges (an owner's decision; from 17 December it was the real
  game's own price). That is everything bought with emeralds: items, packs, chests, XP packs and tycoon passes and
  products. The emerald packs keep their dollar prices, since cutting both would take the discount off twice. The
  price book, `PRICEBOOK` in `cosmetics.js`, gives each game the real game it is compared with (`like`), that game's
  premium currency (`bench`, a key of `BENCH`: its smallest regular pack, such as 800 V-Bucks for $8.99) and, for
  each slot, what that game charges at our five rarities in its own currency; that amount is turned into dollars,
  multiplied by `PRICE_SCALE`, snapped to the nearest price on `LADDER` ($0.29, $0.39, $0.49, $0.59, $0.99, $1.49 …
  $49.99) and never goes below $0.29, so the 28-mango duplicate refund stays below every price. `PRICE_SCALE` (0.6;
  1 is real-game prices) moves every item at once, as `SCALE` (also 0.6) does in `tycoon-shop.js`; the chest has its
  own price, `CHEST_USD`. `e63334287a3deaa3/shop/PRICING.md` has the currencies and their sources, every game's
  range and how to change a price, and `node e63334287a3deaa3/shop/tools/server-data.js --prices [game]` prints
  every slot's five prices (it writes nothing). Every one of these prices can also be changed live, with no new
  version of the site, on the admin page's **Pricing** tab (see the admin page below). They are on the server
  already, but nobody can buy until `PAYMENTS.enabled` is turned on.
- **Rarities and prices.** Five rarities. An item's price is its game's row for its slot at its rarity
  (`priceUsd(it)` in dollars and `itemPrice(it)` in whole mangos, in `cosmetics.js`): skins use the locker's skin
  row (`PRICE_USD`, and `PRICE` in mangos: common $1.99 (14 emeralds), uncommon $3.49 (25), rare $4.99 (35), epic
  $6.99 (49), legendary $11.99 (85)), accessories the locker's row for their slot (a common hat $0.59, a legendary
  pet $8.99), game items their own game's rows (see the price book above); a chest is `CHEST_USD`, $0.59 (71
  mangos). This is an item's list price: nothing is sold on its own, and it only sets what the drops it is in cost
  (Drops, below). Items with `give` (handed over by their game) are in no drop. Uncommon was added on 19 Nov 2026 by
  one rule, so the owners can move items later: common, epic and legendary items stayed as they were; of the items
  that were rare, within each group in file order (skins by theme, accessories by slot, game items by game and slot)
  the first half, rounded up, became uncommon and the rest stayed rare. For skins that left only one rare (Winter
  Frost), so every rare chest roll would give the same skin; four were put back to rare by hand (Circuit Scout, Red
  Fox, Autumn Ember, Magma Walker). Skins were then 12 common, 4 uncommon, 5 rare, 6 epic, 3 legendary (40, 20, 17,
  15, 8 since the 19 Nov additions); accessories 8, 6, 3, 5, 1 (20, 17, 10, 9, 3); game items 265, 141, 115, 168, 33.
  Every rarity must keep at least one skin, or a chest roll of that rarity can't be paid out.
- **Catalogue.** `SKINS` has 100 skins in the five rarities above. Each has an avatar look and a 3D colour set
  `colors {body, accent, trim, emissive, pattern}`, and `texture(id, size)` paints the pattern on a canvas.
  `ACCESSORIES` has 59, one per slot `hat, glasses, cape, trail, aura, pet` worn with any skin; each has a `three`
  description (`attach, shape, color, color2, size`) for 3D games. All of them are drawn in code. Item `no` numbers
  are permanent. Skins 31–100 and accessories 24–59 were added on 19 Nov 2026 in the owner's themes: 25 sports skins
  (soccer, basketball, American football, baseball, hockey, tennis, track, swimming, golf, skateboarding, surfing,
  skiing, a referee, a coach, boxing, karate, fencing, cheer, a racing driver, a goalkeeper, a wrestling champ, a
  hawk mascot, Gold Medalist, All-Star and Hall of Famer), 8 pirates with eye patches (up to the Pirate King), 10
  suits in costume-party style (business suit, banker, tracksuit with gold chain, 1920s pinstripes and fedora,
  detective, bodyguard in shades with an earpiece, tuxedo, secret agent, The Don, The Boss in a long coat and fur
  hat), 5 robots and 22 others (wizards, ninja, DJ, rock star, two superheroes of our own, mummy, vampire, samurai
  costume, knight, astronaut, chef, firefighter, animals, food, seasons): 28 common, 16 uncommon, 12 rare, 9 epic, 5
  legendary, so the chest odds by rarity are unchanged but each skin within a rarity is now rarer. The new
  accessories are sports headgear, a fedora, tricorn, bowler, flat cap and fur hat, eye patch, shades, aviators, eye
  black, a cyborg eye, a bow tie and gold chain (worn in the cape slot, `attach: 'neck'`), a number cape, ball, coin
  and music trails, a spotlight and other auras, and a parrot, penguin chick, robot pup, drone and the legendary
  Pocket Kraken; they come in 18 new packs at the end of `PACKS` (epic and legendary skins only from chests, as
  before). Their drawings are new parts after `accFront` in `cosmetics.js` (`bgMore`, `outfitMore`, `hatPart`,
  `facePiece`, `fxPart`, `accBackMore`, `accFrontMore`), reached only through the old switches' `default`, so every
  older skin and accessory draws exactly the same SVG as before; looks may now carry `face` (eye patch, shades,
  moustache, beard, masks), `fx` (animated SVG shine, gold frame, orbiting stars, twinkles: the legendaries and some
  epics), `num` (a kit number), `h1`/`h2` (head piece colours) and `nohat` (hides avatar.js's own hat). The shop has
  no Spanish strings, so the names are English only.
- **Game items.** `GAME_ITEMS` holds looks worn inside one game instead of on the avatar; today they are Boostball's
  214 (62 decals, 49 boost trails, 42 goal explosions and four exclusive gifts, Carbon Star, Cloudburst, Event
  Horizon and Herman, with `give: 'exclusive'`, which are in no pack, never sold, gifted or drawn from a chest and
  left out of the shop's Locker, 36 antenna toppers, 12 roof hats, 5 sets of wheels, 4 engine sounds; see
  Boostball's Kit above) and Slipstream's 76 (the next point). One entry per game in `GAMES` gives its name, id
  prefix and slots. Each has its game, one of that game's slots (`GAMES`), a number `no` that is permanent within
  its game and slot (the game sends it to other players and draws by it, so add new ones at the end and never
  renumber), a rarity that, with its game's row for its slot, sets its price (the price book, above) and two colours
  for the small picture `itemSvg()` draws. They come out of their game's drops (below), are worn with `equip(id)`
  and taken off with `unequip('boostball:decal')`, shown in the shop's Locker under their own chips, and read by the
  game with `gameEquipped('boostball')`. They are not mirrored into the Google account yet (`w.a` holds at most 128
  item numbers, and a new field in `w` needs the rules checked with a signed-in account), so they stay in the
  browser that bought them. Battle Royale's 246 (87 outfits, 22 backpacks, 42 gliders, 14 glider trails, 37 gun
  skins, 6 build skins, 22 emotes, 4 victory poses, 12 pickaxes; game `drop-zone`, prefix `dz`) are worn from the
  game's own Locker by captains only and are in no pack: see Battle Royale's Locker extras above. Spire's, Turbo
  Trail's and Escapade's 37 each (33 outfits and 4 celebrations; games `spire`, `turbo-trail` and `escapade`,
  prefixes `sp`, `tr` and `ec`) are worn from each game's own Wardrobe by captains only and are in no pack; the
  outfits, the same in all three, are drawn by `outfits.js` (see those games above).
- **Items not on sale yet (`e63334287a3deaa3/shop/catalog/`).** Every live and preview game (archived games and the
  Daily Puzzles hub aside) has a file there of new items for later: about 4,300 in all (skins, outfits, emotes,
  trails, banners, themes and more, each game's own kinds), each with a name, a rarity and two colours, priced by
  its game's rows.

  **Nothing on the site loads these files, except the games that draw theirs with `lockerkit.js`** (Agent 00X's page
  loads `blacktie.js`, Grand Burglary's `slickwater.js` and Starving Trials's `hemlock.js`; Sloped, Geometry Run, Putt
  Putt, Halfsky, Glidepuck, Scribble Live, Leaf Sweep, Tank Duel, Sumo Duel, Flip Rider, Lokop, Smash Dudes,
  Rimshot, Sandspike, Fastbreak, Blitzline, Pitchside, Stringwatch, Backrooms Escape, Flood Crew, Bed Battles, Dark
  Splash, Golf Tour, Long Hunt, Mainstream, Nearword, Thereabouts, Yardstick, Poopdle, Hunch, Hotspot, Forkful,
  Sudoku, Trivium and Deepword fetch theirs through `data-looks`, and only the captains see them there) **and the
  three tycoon games** (captains only: Looks under Tycoon perks); otherwise only `server-data.js` reads them (they
  push to `window.BACKROOM_CATALOG`, which `cosmetics.js` drains into `SOON_ITEMS`, kept apart from `GAME_ITEMS` so
  the games' wardrobes are unchanged). The server catalogue lists and prices them with a sixth field, `1` (not on
  sale), and refuses to sell or gift them (`409 soon`); packs may not hold them and they are never free. A game new
  to the shop brings its own price book entry in its file (`like`, `bench`, `prices`, a new two-letter `prefix`);
  ids are `<prefix>-<slot>-<name>`. A file may also price a game's `products`, things sold as often as wanted (Golf
  Tour's XP packs): the server lists them as `PRODUCTS.<game>.<id>` (`{ name, price, soon }`), not on sale until
  `live: true`, and `server-data.js` checks them against the game's own list (`GAME_PRODUCTS` there says where each
  game keeps it). `shop/catalog/README.md` has the format, the naming rules (our own names only: no brands, real
  people or other games' names) and the steps to put a game's items on sale: draw them in the game, number them
  after its live items, and set `live: true`.
- **Game items: Slipstream.** Slipstream's 76 are 15 sponsors, 23 liveries (8 patterns and the 15 sponsors' own), 23
  helmets, 8 boost effects, 5 tyre smoke colours and 2 podium celebrations. The 38 that are sold come out of the
  Slipstream drops (the Garage in the game says the chance of each one and opens the shop). The other 38 are in no
  drop and carry `give`: `'free'` (the sponsors and the eight plain helmets: anyone may wear them, and the game puts
  one in the locker the first time it is worn) or `'earned'` (a sponsor's livery, handed over when its challenges
  are finished); `grant(id)` adds one of these and refuses anything that is sold. Worn with `equip(id)`, taken off
  with `unequip('slipstream:livery')`, read by the game with `gameEquipped('slipstream')`; the game draws them
  (`slipstream/garage.js`), and its page loads `cosmetics.js` and `wallet.js` itself so its Garage knows what is
  owned. Kept in `cosmetics:v1` (`g`, `ge`) and not mirrored into the account yet (this browser only).
- **Drops** (since 23 December 2026; they replaced buying one item and the 60 packs, where players picked what they
  got). A drop holds a pool of items and gives one, at random. `drops()` in `cosmetics.js` works them out from the
  catalogue: the **Skin Chest** (`draw`, the 100 skins), the **Accessory Chest** (`drop:acc`), and for every game
  with things on sale one drop with all of them (`drop:boostball`) plus one for each kind it has at least 8 of in 3
  rarities (`drop:boostball:decal`). 95 in all. A new item joins its game's drops by itself.
  - **Odds:** common 60%, uncommon 20%, rare 12.5%, epic 5%, legendary 2.5% (weights out of 10,000), shared out
    again when a pool lacks a rarity; every item of a rarity is equally likely. The shop shows the odds on every
    drop and, in its sheet ("See all"), every item with its picture and its own chance; lockers show it for the look being tried on (`odds(id)`).
    The roll is an unbiased whole-number one, on the server.
  - **Price:** the Skin Chest is `CHEST_USD` ($0.59, 71 mangos). Any other drop costs a fifth (`DROP_SHARE`) of what
    its average roll is worth at list price, at a store price: $0.29 (35 mangos) for most, up to $0.99 for Battle
    Royale's outfits, gliders and pickaxes, Rumble Karts' drivers, Tumble Trials' costumes and Backrooms' outfits.
    1, 5 or 10 at a time, no discount. Prices changed on the admin page's Pricing tab move the drops too.
  - **A duplicate** pays back 40% of the drop's price (`REFUND_SHARE`). A drop always costs more than twice that, so
    opening drops can never make mangos.
  - **One reroll a month.** A drop opened in the last 30 days can go back once and be rolled again, free: the first
    item is taken back, another comes out of the same drop, never the same item, and the new one is final. There is
    one each calendar month (UTC) and it is never saved up: unused, it is gone, and the next month brings one again.
    A duplicate hands its refund back first. Gifts can't be rerolled, by either side. `POST /api/wallet/reroll`
    (`walletReroll` in `functions/_wallet.js`), in the wallet document as `rolls` (the last drops opened) and `rr`
    (the month of the last reroll).
  - `buy(id)` takes a drop's pack id (`draw-1/5/10`, `drop:<game>`, `drop:<game>:<kind>`, `*5` or `*10` after it for
    more). `item:<id>` and the old pack ids are refused, in the page and on the server.
- **The shop page's look** (December 2026, `shop/index.html`). The site's own near-black and Inter Tight, always dark
  because it also opens over games. Emerald green is only for spending, white marks what is picked, and a rarity's
  colour is only for that rarity. The two chests come first, each an open chest (`chest()`, drawn in code) with its
  rarest things over it, an odds bar and the Open buttons; then the monthly reroll; then every game as a picture (its
  `preview-640.webp`) with a search. A picture, or "See all", opens the **sheet** (`openSheet(id)`, `#dropdlg`): the
  game's kinds, the odds, every item by rarity with its chance and a tick on what the player has, and the Open and Gift
  buttons. Inside a game (`?in=`) the game's own drops are full cards instead. The first of the two taps only changes
  the buttons (`buttons()`), so nothing moves under the finger. The locker lists what the player has first. Opening a
  chest: it shakes, the lid goes up and the light is the colour of the best thing in it (still, for a player who asked
  for less motion). Anything new in the shop that buys must keep `data-pack` and `setBuyState`.
- **Captains.** Captains (`captains.js`, which asks miles.js's `OWNERS`; Vice Captains are not included) have no
  limit while the cosmetics are on: the shop's wallet and the Shop chip show "∞", `spend()` never charges them (a
  log line says it was free), every skin, accessory and game item counts as owned (`load()` in `cosmetics.js` lists
  everything, and `save()` writes back only what they really own, so nothing extra is mirrored into their account or
  kept after they sign out), they are never paid rewards, and their gifts are free. The shop page now loads
  `captains.js` without `data-switches` so it can tell who is signed in.
- **Weekly titles.** Every week (Monday to Sunday, the boards' own week), whoever is #1 on a game's main board gets
  10 mangos for that game, for each week they hold it, and 10 more for each other game they top; ties for #1 all get
  it. At most 3 games are paid to one player a week (30 mangos): for someone at the top of more, the first 3 in
  `leaderboard.js`'s game order (`capGames()`, the mini badges' cap; archived games never count), and the others pay
  nobody (second place is not paid). The payout's main boards are `wallet.js`'s own list (below), not the mini
  badges' `topBoards()`, so the 3 paid games can differ from the 3 shields; bring the two lists together before this
  is ever switched on. The main board is the first board `leaderboard.js` lists for the game after Hours, all time:
  Rumble Karts, Shell Crackers, Backrooms 1v1–4v4, Battle Royale, Lokop, Slipstream, Boostball, Chromaflage, Turbo
  Trail, Props vs Hunters, Tumble Trials, Deepword, Puffer Party and Sky Duel: Elo; Blockstorm: Most kills in a
  match; Slither Snake: Longest snake; Trivium: Best Daily score; Showdown: Biggest pot (practice); Spire: Fastest
  tower; Escapade: Stars; Updraft: Fastest to the Crown; Asteroid Run: Longest Endless run; Rampline: Medals;
  Tidewick, Gridpop, Melon Merge, Patchwork Tower and Flickerwood: Best score; 2048 and Stackfall: Best score
  (Classic); Tower Defense: Most waves held; Daily Puzzles: Best daily streak; Hunch, Fourcast, Quartets, Nearword,
  Warmer, Hotspot, Outline, Unfurl, Overland and Poopdle: Daily wins; Crosslet: Clean daily solves; Sleight: Daily
  clues solved; Sudoku (Ninefold until December 2026): Daily puzzles solved; Deadline Day, Journeyman, Scout Report
  and Teamsheet: Most guesses to spare; Crossbar: Most squares filled; Back Four: Most mistakes to spare; Stat Duel:
  Best daily run; Top Bins: Most entries found. (The fourteen archived puzzles in that list, `gone: 1` in
  `leaderboard.js`, have no title of either kind: `topBoards()` leaves them out, so no mini badge, and `wallet.js`'s
  `boardTops()` leaves them out, so no weekly title payout; they never count toward the cap of 3 either. See
  Archived Back Room games.) The winner's own page claims it at its first scan after the week ends (`wallet.js`
  `scan()`, at most every 10 minutes per browser on hub pages and every time the shop opens), judged from the boards
  as they stand at that moment, since nothing records how they stood on Sunday night. A captain at the top is not
  paid and nobody else is paid for that board: `leaderboard.js` shows captains like anyone, so they keep the top
  spot. The claimed week is kept as `tw`.
- **Weekly Aisle reward.** The Aisle that wins last week's contest in `aisles.js` (most miles flown; a tie: every
  tied Aisle) gets 100 mangos split evenly: each member gets floor(100 / members) (16 each for 6), and the leftover
  mangos are not paid. Each member's own page claims their share on the Back Room page (it needs `aisles.js` and the
  boards read there), once per week (`aw`), using the Aisle's members at that moment.
- **Gifts.** Every drop in the shop has a Gift button (it is rolled for the person who gets it, who can't reroll
  it): the same price (free for captains), sent to someone picked from the people online (`social.js`'s room), the
  sender's Aisle and party, each of whom must be signed in with Google; an optional note of up to 60 characters goes
  through `/namefilter.js`. Emeralds and mangos can't be gifted, and a single skin or accessory their account is
  known to own is refused (game items aren't mirrored, so those and anything in a pack already owned become the
  duplicate refund for the recipient). Players can only write their own node, so the gift is written into the
  sender's own `w.gs` (at most 3 unopened at a time); the recipient's page finds it in its next scan, puts it in
  their locker (a chest opens there), shows "Morgan sent you a gift: Golden Egg" and records the sender's newest
  claimed gift time in its own `w.gc`, which is how the sender's page knows to forget it. Both sides get a log line.
  The sender must be signed in with Google so the gift can be published.
- **Rewards with the server wallet: off.** Titles, Aisle rewards and the node gifts above are worked out in the
  player's own browser, so with the server wallet in use `wallet.js` claims none of them (`grant()` refuses,
  `scan()` only reads the server wallet) and gifts go through `/api/wallet/gift`. Weekly titles and the Aisle reward
  need a scheduled job on the server before they can come back. What it would need: a Cloudflare Worker Cron Trigger
  (Pages Functions can't run on a schedule; a small separate Worker with the same three secrets, or a scheduled
  GitHub Action calling a secret-protected endpoint) that runs once after each week ends (Monday, by one fixed time
  zone, since today's weeks follow each browser's clock); reads `rooms/lb-all/players` from the Realtime Database
  with the service account (it needs the `firebase.database` scope as well as Firestore's) and works out the #1 of
  each game's main board with the same rules as `leaderboard.js` (its `parse`, `collapse` and `rows` would have to
  be shared with the server, and the boards as they stand then are all there is: nothing records Sunday night), and
  the winning Aisle from `aisles.js`'s data the same way; then pays each winner in one Firestore transaction per
  wallet, keyed by the week (e.g. `rewards/{week}_{uid}` written in the same transaction, so a rerun pays nothing
  twice), skipping captains, with a ledger line like any other.
- **For games.** `BackRoomCosmetics.equipped()` returns `{skin, accessories: {slot: id}, colors}`, and
  `avatarSvg(uid, size)` returns the avatar wearing them.
- **Storage.** Everything is in this browser: `wallet:v1` (`base` balance at last sync, `pend` change since, `su`
  synced uid, `dc` today's earnings per game, `dv` browser id), `wallet:dev`, `wallet:log` and `cosmetics:v1` (`s`,
  `a` owned ids, `e` worn per slot; `g` owned game items and `ge` worn per `game:slot`, written only once a game
  item is owned). Signed in with Google, the wallet is mirrored into the player's own stats node
  `rooms/lb-all/players/<uid>` as `w {v, b (mangos), s, a (owned bitmasks by item number), e ('s12,h3'), lh (log
  hash), t, tw, aw (claimed weeks), gc (claimed gifts: sender uid to time), gs (unopened gifts sent)}`, kept under
  950 characters so the node stays under the boards' 16,000. This is a transaction on `w` that adds this browser's
  `pend` to the node's balance, so devices add up. The mirror waits until the node exists, and it rewrites `w` when
  a stats.js publish drops it.
- **Local mode is not cheat-proof.** In the old browser-only mode (now only the `?cosmetics=1` test switch) the
  balance is self-reported: a player can edit their own storage and node. The server wallet below is what real money
  uses.
- **Server wallet (emeralds for real money).** Emeralds are sold for real money, so the balance and everything
  bought with it are held and changed only by the server: Cloudflare Pages Functions in `functions/` (`_wallet.js`
  and `api/wallet/`), writing Firestore with the service account, like the item shop (see `store.js` and
  `functions/` below). The server wallet is in use whenever `BackRoomCosmetics.server()` is true: `wallet.js`'s
  `PAYMENTS.enabled` (the one switch, false today), `ENABLED`, or the captains' preview. Then `wallet.js` keeps no
  balance of its own: it reads the balance, what's owned, gift notices and the last 40 ledger lines from
  `GET /api/wallet`, and sends every purchase (`POST /api/wallet/buy`, a drop), chest (`POST /api/wallet/chest`, 1,
  5 or 10, rolled on the server with crypto randomness) and gift (`POST /api/wallet/gift`, to a uid, note at most 60
  characters) to the server; `POST /api/wallet/seen` drops gift notices the page has shown. `cosmetics.js` takes
  what's owned from the server (only what is worn, and the free items a game hands over itself, stay in
  `cosmetics:v1`) and its `buy()` then returns a promise (`slipstream/garage.js` handles that). Every endpoint needs
  the same verified Google sign-in as the item shop; signed out, the shop says "Buying needs a Google sign-in". Each
  change is one Firestore transaction (read, check balance, debit, grant, ledger) retried on conflicts, and each
  click carries a request id the server does only once, so double clicks and concurrent requests can't overspend.
  Limits, kept in the wallet document (`lim`) and checked in the same transaction so they cost nothing extra: 20
  changes a minute per player, 30 gifts sent a day (captains 200), 40 gifts received a day per player, and 120 calls
  a minute per player per Cloudflare instance (best effort, reads included); a request body over 4 KB is refused.
  The server enforces the same numbers as the page: 17 mangos an emerald; every item's list price from the price
  book (`ITEMS[id][4]` in `functions/_catalog.js`, whole mangos), which sets what its drops cost (`dropCost` in
  `functions/_prices.js`); a single item is never sold or gifted, and one that is only on the back end
  (`ITEMS[id][5]`, from `shop/catalog/`) is in no drop or free list; a chest 71 mangos at 60 / 20 / 12.5 / 5 / 2.5
  %, equal chance within a rarity; 40% of the drop's price back for an item already owned; captains (miles.js's
  `OWNERS`) are never charged, own everything, are never paid refunds, and can't be sent gifts; a gift costs the
  sender the same price, can only go to someone whose wallet exists (they have opened the shop once, signed in with
  Google), and only drops can be sent; a captain's free gift pays the recipient no duplicate refunds (otherwise a
  captain could make mangos for anyone by sending chests to a player who owns every skin); no sequence of buys,
  chests, gifts and rerolls makes mangos, because a duplicate pays back 40% of its drop's price, so each one takes
  more from the payer than it can pay back to anyone (`server-data.js` refuses to write a catalogue where that stops
  being true, and a server test plays 250 random purchases and gifts to check it); the note (at most 60 characters,
  longer is refused) and the names shown with it go through the server's copy of `/namefilter.js` (`nameClean` in
  `functions/_wallet.js`, its word lists generated into `functions/_namefilter.js`), which masks a rude word and
  refuses a note hiding one of the worst ones. Firestore: `wallets/{uid}` (`balance` in whole mangos, below zero
  after a refund or chargeback took back mangos already spent, `owned {item id: time}` (an item the catalogue no
  longer lists is kept, not dropped), `lim` the rate-limit counters, `recent` last 40 ledger lines, `notices` unseen
  gifts, `reqs` the last 30 request ids), `ledger/{id}` (one row per change, never edited:
  `uid, t, d, b, w, r, kind`; `kind` `reversal` is mangos taken back for a refund or chargeback, or given back when
  a chargeback is won) and the existing `orders/{Checkout session id}` (for emeralds also `kind: 'emeralds'`,
  `mangos`, `pi` the payment intent, and `status` `credited`, `mismatch`, `unclaimed` (with `reason`), `reversed`
  (refunded before it was credited, so it never will be), `refunded`, `partly-refunded` or `disputed`, with
  `refunded` cents, `dispute` Stripe's dispute status and `clawed` mangos taken back). The pages never read or write
  these directly: the Firestore rules must keep them closed to browsers (the exact rules are in the setup checklist
  below; the server's safety depends on them, and this change doesn't touch the rules).

  **What can't be made cheat-proof:** what a player sees on their own screen (their page is theirs to edit, so they
  can draw any skin for themselves); other players' screens are covered only in games that use `BackRoomOwned`
  below; a stolen Google sign-in (or a script injected into any page on ascoding11.github.io, which can read the
  sign-in) can spend that player's balance; a Firebase sign-in that is disabled stays valid for up to an hour. The
  server's numbers come from the browser files: `node e63334287a3deaa3/shop/tools/server-data.js` writes
  `functions/_catalog.js` (from `cosmetics.js` and `wallet.js`, including `PAYMENTS.enabled`, the back-end item
  files in `e63334287a3deaa3/shop/catalog/` and `tycoon-shop.js`) `functions/_captains.js` (from miles.js's
  `OWNERS`), `functions/_namefilter.js` (`/namefilter.js`'s word lists, ROT13 as there), `functions/_adminkey.js`
  (the public half of `adminkey.js`'s admin key, which checks the admin page's price changes) and
  `e63334287a3deaa3/shop/catalog/files.json` (the list of back-end item files, which the admin page's Pricing tab
  loads); run it after changing any price, item, pack, emerald pack, captain, filtered word, catalogue file or the
  admin key and commit them all; `--check` fails while they are out of date. Prices changed live on the admin page's
  Pricing tab (Firestore `prices/live`, see the admin page below) win over these until they're removed. Tests:
  `node e63334287a3deaa3/shop/tests/server.test.mjs` (the functions with Stripe and Firestore faked) and, with
  `python3 -m http.server 8962` running from the repo root, `node e63334287a3deaa3/shop/tests/shop.test.mjs` (the
  shop in Playwright, its API answered by the real functions over the fakes),
  `node e63334287a3deaa3/shop/tests/tycoonshop.test.mjs` (the three tycoon games' own shop bought from in the real games:
  passes, cash, a dropped connection, signed out, too few emeralds, below zero; also checks that every reason the server
  gives for selling nothing has its Spanish),
  `node e63334287a3deaa3/shop/tests/packs.test.mjs` (every emerald pack bought start to finish: signed out, cancelled,
  declined card, the browser's Back button, tab closed after paying, paid twice, refund, another computer) and
  `node e63334287a3deaa3/shop/tests/pricing.test.mjs` (the admin page's Pricing tab, the same way).
- **Buying emeralds.** The shop's emerald packs have a Buy button that calls `BackRoomWallet.buyEmeralds(id)`, which
  uses `store.js`'s `Store.buy('emeralds_7')` (and so on): Google sign-in, then `/api/checkout`, which for the six
  emerald lookup keys skips the "already owned" check (they are consumables), refuses anyone but captains while
  `PAYMENTS.enabled` is false, and refuses a Stripe price whose amount or currency doesn't match the pack. Stripe
  sends the tab back to the shop with `?purchase=success&sku=emeralds_7&session=cs_…`; the webhook, and only the
  webhook, credits `wallets/{uid}` with emeralds × 17 mangos and a ledger line, exactly once per Checkout session
  (it reads and writes `orders/{session id}` in the same transaction), and only when the amount and currency paid
  match the pack (otherwise it records the order as `mismatch` and credits nothing). The player credited is the
  `metadata.uid` our checkout wrote (with `kind: 'emeralds'`), never `client_reference_id`, which a Stripe Payment
  Link fills from its own address (`?client_reference_id=` anyone): a Payment Link payment, a session not made by
  `/api/checkout`, or an event whose `livemode` doesn't match the key in Cloudflare (a test payment while the live
  key is set, or the other way round) credits nobody and is written to `orders/{session id}` as `unclaimed` with a
  `reason`, for the owners to refund or credit by hand; events from a connected account (`event.account`) and
  signatures older than 5 minutes are ignored.

  **Refunds and chargebacks take emeralds back**: `charge.refunded`, `charge.dispute.created` and
  `charge.dispute.closed` find the Checkout session from the payment intent (a Stripe API call) and take back the
  pack's mangos (all of them while a dispute is open or lost, else the share refunded, rounded up), in one
  transaction with the order, worked out as a target so a repeated or out-of-order event changes nothing twice and a
  won dispute gives them back. The balance may go below zero: such a wallet can't buy, open chests or send gifts
  (`reason: 'negative'`) and counts as owning nothing in `/api/owned?uids=` until emeralds top it up; items already
  bought stay in the wallet. The balance bar shows such a wallet as 0, so the shop also says how far below zero it is
  (`below()`, `owed()`), before a pack is bought and in the message after. The shop waits for that ledger line and then shows the new balance. Whether money is
  real is decided only by the Stripe key in Cloudflare: with a test key (`sk_test_…`) the shop shows a "Test mode"
  tag (`GET /api/wallet` says `test: true`; the key itself is never sent).
- **All sales are final; Payment help.** The site never offers a refund: "All sales are final. No refunds." is shown
  under each emerald pack's Buy button in the shop and on Stripe's own page above the Pay button
  (`custom_text.submit.message`, `FINAL_TEXT` and, in Spanish, `FINAL_TEXT_ES` in `functions/api/checkout.js`, with the
  address of the Terms, which say what the law may add; Stripe's `consent_collection` is not
  used, it needs dashboard setup). A refund the owners make by hand in the Stripe dashboard, or a chargeback a bank
  forces, takes the emeralds' mangos back automatically (see "Buying emeralds"; the webhook events are in the setup
  checklist). Under the packs, before anyone pays, a line tells under 18s to ask a parent and links the Terms (in a new
  tab, `[data-terms]`). Someone with a problem uses the **Payment help** link under the emerald packs (also shown with "Your
  emeralds haven’t arrived yet." when a purchase didn't show up within 45 seconds): their email (required), what
  happened (required, at most 500 characters), and automatically their account id, the Checkout session they came
  back from (if any) and the wallet's last 5 ledger lines (time, change, what, and the Stripe session id for emerald
  purchases); never card data, which the site doesn't have. It is sent through `feedback.js`'s
  `BackRoomFeedback.send` (loaded on demand; the shop has no suggestion box) as one sealed note starting
  `Payment help:`, so the owners find it on the admin page's Feedback tab and email back one to one; the form says
  "Sent. We'll email you, usually within a few days." One request a day per account in this browser
  (`localStorage['payhelp:v1']`), on top of feedback.js's own limits (one a minute, five a day). `privacy.html` ("Buying items") says the Payment help form collects an email address, used only
  to answer that request.
- **Spanish.** The whole shop follows the Back Room language (`lang.js`, `_docs/site/lang.md`). Its table is the
  `BackRoomLang.add` call in `shop/index.html`; it also holds the server's answers a buyer can see and the ledger
  lines `functions/_wallet.js` writes ("Bought …", "Gift to …", "Taken back (refund): …"), so a new line in either
  place needs its Spanish there too. The tycoon games' shop (`tycoon-shop.js`) shows the same answers from a list of its
  own, so a new answer a tycoon buyer can get goes in both (`tycoonshop.test.mjs` fails when one is missing). Those lines are stored in English and put into Spanish when shown (`why()`).
  Amounts in words ("1 emerald 11 mangos") come from `BackRoomWallet.format`, which has its own Spanish in
  `wallet.js`. Item, drop and game names stay in English. The page redraws on `backroom:lang`.
- **Captains' preview.** While `PAYMENTS.enabled` is false, a captain who opens `shop/` on the live site gets the
  real shop with the server wallet in that browser tab: once `captains.js` confirms the signed-in account is a
  captain, the page sets `sessionStorage['cosmetics:preview']` and opens, with a bar saying it is the captains'
  preview. Everyone else still sees "not open yet", and the server refuses everyone but captains
  (`functions/_catalog.js` `PUBLIC: false`), so the preview can't be opened by anyone else by editing their browser.
  If the account stops being a captain the tab goes back to "not open yet". On the hub pages (the Back Room page and
  the phone page, `cosmetics.js` with `data-hub`) the same preview shows a captain the Shop chip with their
  unlimited balance ("∞ · Shop", a link to `shop/`) while `captains.js` says the account signed in there is a
  captain, and hides it when that changes (`hubPreview()` in `cosmetics.js`); nothing is stored for it, nothing else
  on those pages changes, and `wallet.js` asks the server nothing there (`hubOnly()`).

  **To turn the preview off**: set `var CAPTAIN_PREVIEW = false;` near the top of `cosmetics.js` (nothing else; the
  server needs no change). `?preview=0` on the shop page ends it for one tab.
- **Tycoon perks (`tycoon-shop.js`, Idle Woodshop Tycoon, Idle Mine Tycoon and Idle Garage Tycoon).** Roblox-style
  purchases paid with the same emeralds and mangos. **Game passes**, bought once and kept (2x Profits, Auto-Collect,
  faster workers, bigger storage, Idle Pro and one item per game, then four sold in every game: Extra Hands I, II
  and III, `crew1`–`crew3`, more helpers (`crewDesc` in `tycoon-shop.js` says which, per game), and Mega Profits,
  `mega`, another 2x on sales; the shop sells Extra Hands II only after I, III only after II and Mega Profits only
  after 2x Profits (`need` in `SHARED`), because on its own each gives the same as the cheaper one below it; every
  pass adds something at every stage it is on sale, about +20% or more, measured, see `shop/PRICING.md`), are stored
  as `owned['ty:<game>:<id>']` in `wallets/{uid}`.

  **Products**, bought as often as wanted (Cash Bag, Crate, Truck and Vault, worth 5, 15, 60 and 240 minutes of the
  player's current income, and 2x Boosts of 10 minutes, 30 minutes or 2 hours), each add a grant `{id, g, k, t}` to
  `wallets/{uid}.grants`; the game applies a grant once (`core.redeem(id)`, which remembers the last 200 ids in the
  game's own save) and then claims it, which removes it on the server, so a purchase made just before a tab closed
  still arrives next time. At most 20 unclaimed grants per game. Both go through `POST /api/wallet/tycoon`
  (`{game, what, req}` to buy, `{game, claim: [ids]}` to claim; `functions/api/wallet/tycoon.js`, `walletTycoon` in
  `_wallet.js`) with the same sign-in, transactions, request ids, rate limits, captain rule (free) and `PUBLIC`
  switch as the rest of the wallet. Captains own every pass without buying it (`allPasses()` in `tycoon-shop.js`,
  since 17 December 2026): the passes count as owned while a captain is signed in. `captains.js` decides once it has
  answered; until then (a moment after the page loads) the last answer this browser saw does, the server's or the
  cache's (`cap: 1` in `localStorage['tycoonshop:v1']`), so a captain's offline earnings count the passes too, and
  once `captains.js` says the account isn't a captain the cache forgets it. Nothing is stored on the server for it,
  and products are still bought (free) one at a time.

  **Prices** are in `PASSES`, `SHARED` and `PRODUCTS` at the top of `tycoon-shop.js`, set in Robux (`rbx`, what a
  Roblox tycoon charges for the same pass or product, see `shop/PRICING.md`), turned into dollars at load (`usd`:
  400 Robux for $4.99, times `SCALE`, 0.6 since 23 December 2026: 40% below Roblox) and then into whole emeralds
  (`em`, from $0.99 up) or whole mangos (`mg`, below); buttons show them as 💎 24 or 🥭 44. Mangos still only come
  from breaking emeralds (`PLAY_PAYS` is off), so a mango price is a cheaper slice of an emerald; after changing
  one, run `node e63334287a3deaa3/shop/tools/server-data.js` and commit `functions/_catalog.js` (its `TYCOON` part).
  The admin page's Pricing tab can also change any pass or product live, in dollars; the wallet sends those changes
  with its state and `reprice` in `tycoon-shop.js` shows them in every game.

  **In a game** the shop button is any element with `data-tycoon-shop` (start it `hidden`): it shows only when
  `PAYMENTS.enabled` is on or the signed-in player is a captain, so until then players never see it. Its value, if
  any (`cash`, `boost` or `passes`), opens the panel at that part, so a game can have a "+" by the cash or a 2x
  boost button besides the main Shop button; `TycoonShop.available()` says whether the shop is open to this player,
  `TycoonShop.open(section)` opens it from code, and `document` gets a `tycoon:shopstate` event
  (`{detail: {available}}`) whenever that changes. `open` also takes a pass id (`'mega'`, or `'crew'` for the next
  Extra Hands not owned yet).

  **Instant buy:** `TycoonShop.quickOffer(short)` gives the smallest cash product worth at least `short` right now
  (`{id, name, cash, price}`, or `null` while the shop is shut), for a "Buy now 🥭 18" button on something the player
  can't afford; `TycoonShop.quickBuy(short, label, done)` shows a small "You are $X short for <label>" card, buys
  that product with one tap, pays the cash in and calls `done()` so the game completes the purchase. `short` can be
  a function that says what is missing right now. The purchase always covers the item: a small gap left by falling
  income is topped up, and a big one offers a bigger pack with nothing charged.

  **What a button shows is what it sells:** if the pack, price or cash changes while a card is open it is redrawn
  and says so, a tap buys only what was on the button, and cash is paid at no less than the amount shown (kept in
  `localStorage['tycoonshop:due']` until it lands). A pack's figure holds still while the shop is open (`worth`): it
  never drops, and only rises once the pack is worth 10% more; `cashFor` is an average over minutes of play for the
  same reason. Buy now and the ad buttons wait for `core.settled()`, so a new player's first minutes have no offers.

  **Signed out**, once payments are on, the panel shows everything at its price (the live prices come from
  `GET /api/prices`), and a price button asks for a sign-in; signing in comes back to what was tapped and never buys
  by itself. The panel is drawn like the games' own: `LOOK` in `tycoon-shop.js` has each game's three colours, and
  the ink and fonts are the game's own `--ink`, `--f-d` and `--f-b`.

  **Looks** (`tycoon-looks.js`): outfits, pets, paint, never anything that earns. Each game's `js/looks.js`
  registers what it draws; they are exactly the items of `shop/catalog/<game>.js`, won only in drops. None is earned
  by playing any more (owner decision, December 2026); one somebody had earned stays in `earned` in their save and
  stays theirs. A player tries one on in the live game for a minute first; the bar that says so finds a place clear
  of the game's own controls (`place` in `tycoon-looks.js`; what to keep off is `clear` in the game's `js/looks.js`,
  so add a new button there). What is worn is kept in `localStorage['tycoonlooks:v1']`. Only captains see them until
  the game's looks go on sale: with payments open, add `live: true` to its `shop/catalog/<game>.js` and run
  `server-data.js`; that is the one step. `shop/tests/looks.test.mjs` checks looks, catalogue and server agree, and
  plays a try-on and a purchase. A wallet answer that a purchase overtook is thrown away and asked for again
  (`writes` in `tycoon-shop.js`), or it would hide what was just bought. `TycoonShop.price(id)` is any item's price
  chip and `TycoonShop.crew(perks)` counts the Extra Hands owned (0–3), so a game's helper caps are its normal max
  plus that. The game loads `../captains.js`, `../wallet.js` (which does nothing else on a page without
  `cosmetics.js`) and `../tycoon-shop.js`, calls `core.setPerks(TycoonShop.perksNow(game))` before working out
  offline earnings (the passes this browser last saw, from `localStorage['tycoonshop:v1']`), and
  `TycoonShop.attach({game, core, toast})` once loaded; the core gives `setPerks`, `cashFor(seconds)`,
  `grant(cash, why)` (not counted toward prestige), `addBoost(id, mult, seconds)` and `redeem(id, fn)`. Perks live
  in the browser, so a player could switch one on for themselves by editing the page; it changes nothing for anyone
  else (these games have no shared boards). "Get emeralds" and the balance (`a[data-em]`) open the shared shop on
  its emerald packs over the game (`GameShop.open('emeralds')`), and closing it comes back to the same place in this
  shop, or to the Buy now card if the cash is still short; without `gameshop.js` the link opens the shop in another
  tab.
- **Tycoon rewarded ads (`tycoon-ads.js`, Idle Woodshop Tycoon, Idle Mine Tycoon and Idle Garage Tycoon).** "Watch a
  short ad, get something": the player taps a button (`data-tycoon-ad="boost"` or `"cash"`, started `hidden`),
  confirms in a small prompt, and gets the reward only if the ad plays to the end.

  **Rewards:** `boost` is 2x income for 3 minutes (`core.addBoost('ad', 2, 180)`, which stacks with bought boosts
  and 2x Profits), `cash` is 2 minutes of this run's income (`core.cashFor(s, true)`), never less than the prompt
  showed (`core.grant(cash, 'ad')`), and a game can offer its own with `TycoonAds.watch(kind, fn)` (`away`: 25% more
  welcome-back earnings, `TycoonAds.AWAY`). They are smaller than the smallest thing on sale of each kind (a
  10-minute boost, a 5-minute Cash Bag) on purpose, and none is offered before `core.settled()`.

  **Limits** (`LIMITS`): 3 of each kind a day per game, counted in this browser (`localStorage['tycoonads:v1']`).
  **Serving:** Google AdSense H5 Games Ads (the Ad Placement API, `adBreak({type: 'reward'})`) on the site's
  existing AdSense account; that program is by application, so Arjun applies for it in AdSense and then sets
  `ADS.enabled` to true at the top of the file (`ADS.test` serves Google's test ads). Until then only captains,
  localhost and automated browsers see the buttons, with a 5-second practice ad drawn by the file, so the flow can
  be tried without Google. Web rewarded ads can't be checked on a server, so the reward is given in the browser. The
  game calls `TycoonAds.attach({game, core, toast})` once loaded (the same core as the shop) and can listen for
  `tycoon:ad` (`{playing}`, to pause and mute while an ad plays) and `tycoon:adstate`.

  **The button on the welcome-back card** is each game's own: Google hands an ad over seconds after the page opened
  (and a captain is known a moment late), so the game asks `TycoonAds.ready('away')` each time `tycoon:adstate`
  fires while the card is open, never shows it again once it was used on that card, and keeps its room while it is
  hidden (`visibility`), so it can never slide under a finger that is on its way to Collect.

  **Test:** `node e63334287a3deaa3/tycoon-ads-test.js [game] [words of a test's name]` (needs Playwright; serves the
  repo itself; no real ad, nothing leaves the machine): a save opened five hours later, an ad that comes two seconds
  late at four sizes in both languages, and one that comes when the day's other ads are used up.
- **Wearing only what you own (`owned.js`, for games).** Buying is checked on the server, but each game decides in
  the browser what a player wears, so a player can edit their own page and wear any skin, and other players' pages
  would draw it. `GET https://ascoding11.com/api/owned?uids=a,b,c` (public, no sign-in, at most 24 uids, cached 60 s
  at Cloudflare's edge by the sorted list, cache misses limited per address) answers
  `{ v: 1, players: { uid: '*' | [item ids] }, give: [item ids] }`: `'*'` is a captain (owns everything), the list
  is the wallet's `owned` (gifts included) plus item-shop skus from `entitlements`, empty for an unknown uid or a
  wallet below zero, and `give` the free and earned items anyone may wear (a game hands those out in the browser, so
  the server can't know). No balance, history, notes, email, passes (`functions/_passes.js`) or tycoon
  perks are ever in it. `e63334287a3deaa3/owned.js` wraps it:
  **to wire it into a game**, add `<script src="../owned.js"></script>` after `cosmetics.js`, call
  `BackRoomOwned.want([uids])` as players join, and wherever the game draws ANOTHER player's skin, accessory or item
  id (never the local player's own, which the page already knows), use it only when
  `!BackRoomOwned.active() || BackRoomOwned.check(uid, id) === true`, otherwise draw the default look; `check()`
  returns `true`, `false`, or `undefined` while the answer isn't in yet or the server can't be reached (draw the
  default look then too: it never throws), and `BackRoomOwned.onChange(fn)` calls `fn(uids)` when answers arrive so
  the game can redraw those players. `active()` is true once `PAYMENTS.enabled` is on; until then nothing is sold
  and games needn't check. Answers are batched (24 uids a request) and kept 60 seconds, so a game adds one small
  request a minute at most. The uid is the player's Firebase uid (the one games already put in their room data); a
  player not signed in with Google owns nothing on the server, so they are drawn with the default look once a game
  checks. No game uses it yet.
- **Wallet safety (December 2026 check).** Who can change what: a balance goes up only through Stripe's signed
  webhook (once per Checkout session, exact price), a duplicate's part refund, or a won chargeback; everything else
  is one server transaction for the signed-in player's own wallet. Items (`creditItem`) are given once per session
  and taken away by a full refund or a chargeback (`reversePayment`), and a purchase event sent again can't bring
  them back. `/api/checkout` sells nothing while the shop is closed. Saving live prices needs a captain's Google
  sign-in as well as the admin key's signature, because the key's private half is in the public repo, encrypted
  under the admin codes, where codes can be tried offline. Known and not closed: emeralds bought with a stolen card
  and sent on as gifts stay with the person who got them (only the buyer's wallet goes below zero); what is worn in
  a game is drawn by each player's own browser, so check `/api/owned?uids=` for anything that matters. Tests:
  `server.test.mjs` ("attack: …").
- **Setup checklist for the owners (nothing here works until this is done).** 1. Cloudflare (Workers & Pages → the
  site → Settings → Variables and secrets), names only, values never in the repo: `STRIPE_SECRET_KEY` (start with
  the test key `sk_test_…`), `STRIPE_WEBHOOK_SECRET` (`whsec_…` from step 3), `FIREBASE_SERVICE_ACCOUNT` (the whole
  JSON key of a service account of project rumblekarts that can write Firestore). The item shop already uses these
  three; nothing new is needed if they are set. 2. Stripe, in test mode first: on each of the six emerald prices set
  the lookup key `emeralds_7`, `emeralds_39`, `emeralds_80`, `emeralds_180`, `emeralds_1000`, `emeralds_4000`
  (one-time prices in USD of exactly $0.99, $4.99, $9.99, $19.99, $49.99, $99.99; any other amount is refused).
  Stripe's Adaptive Pricing (players abroad paying in their own currency) can be on or off: a pack is credited when
  its dollar price was paid, in either of the shapes Stripe reports that in, and a refund takes back its share
  whatever the currency. 3. Stripe → Developers → Webhooks: an endpoint `https://ascoding11.com/api/stripe-webhook`
  with the events `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `charge.refunded`,
  `charge.dispute.created` and `charge.dispute.closed` (the item shop's endpoint, if it exists, already is this:
  tick the three `charge.` events on it; without them refunds and chargebacks don't take emeralds back); its signing
  secret is `STRIPE_WEBHOOK_SECRET`. Only this one endpoint, in the mode of the key in Cloudflare: don't tick
  "Listen to events on Connected accounts" for it. Payment Links (the six test ones) credit nobody: archive them,
  and refund any payment that shows up in Firestore `orders` as `unclaimed`. 3b. Firebase → Firestore → Rules:
  confirm, without changing anything else, that no rule lets a browser read or write `wallets`, `ledger`, `orders`
  or `entitlements`; the server writes with the service account, which skips the rules, so the minimal rules are
  `match /wallets/{id} { allow read, write: if false; }` and the same four lines for `ledger/{id}`, `orders/{id}`
  and `entitlements/{id}`, and there must be NO wide rule such as `match /{document=**} { allow read, write: if … }`
  or a test-mode `request.time < …` rule (Firestore allows a request when ANY rule allows it, so a wide rule opens
  these too: a player could then write their own balance). The same goes for the other collections only the server
  uses: `prices`, `prices_log`, `marketListings`, `marketOffers`, `marketPhotos`, `marketReports`,
  `marketSellers` and `marketMeta`. If there is a wide rule, adding `if false` blocks does nothing (checked in the Firestore
  emulator); replace the wide rule itself with this, putting its old condition where it says OLD CONDITION, and
  every other collection keeps working as before: `function serverOnly(c) { return c in ['wallets', 'ledger',
  'orders', 'entitlements', 'prices', 'prices_log', 'marketListings', 'marketOffers', 'marketPhotos',
  'marketReports', 'marketSellers', 'marketMeta']; } match /{col}/{rest=**} { allow read, write: if !serverOnly(col) && (OLD
  CONDITION); }`. 3c. Cloudflare (optional, recommended): Security → WAF → Rate limiting rules, one rule for paths
  starting `/api/` (for example 60 requests per 10 seconds per IP, block for 10 seconds); the server's own limits
  are per player and per instance, and this one covers floods before they reach Firestore. 4. Check it worked:
  signed in with Google as a captain, open `https://ascoding11.com/e63334287a3deaa3/shop/`; the preview bar and the
  "Test mode" tag show, and the balance shows "∞". Buy the Emerald Handful with Stripe's test card 4242 4242 4242
  4242; you come back to the shop, which says "Added 7 emeralds"; in Firebase's Firestore console
  `wallets/<your uid>` has `balance` 119 and a `ledger` row, and `orders/<cs_test_…>` says `credited`; in Stripe the
  webhook delivery shows 200. Open a chest and send a gift to the other owner (who must have opened the shop once):
  their `wallets` document shows the item and a notice. 4b. With a test key only captains can start a Checkout or be
  credited, for emeralds and items, even if the shop were open (`mayPay` in `_wallet.js`): test cards are free, and
  what they bought would be kept. Before going live, look through Firestore `entitlements` and `wallets` for
  anything a non-captain got from a test payment before this check existed (their `orders` ids start `cs_test_`),
  and delete it. 5. To go live: swap both Stripe values in Cloudflare together for the live key and the live
  webhook's secret (with the same lookup keys on the live prices; while only one is swapped every payment is
  recorded `unclaimed` with reason `mode` and credits nobody). Cloudflare gives new values to the site only on its
  next deployment, so after swapping them retry the latest deployment (Workers & Pages → the site → Deployments) or
  let the commit below deploy. The Marketplace has no switch of its own: from that deployment on it takes real money.
  Then set `PAYMENTS.enabled: true` in `wallet.js`, run `node e63334287a3deaa3/shop/tools/server-data.js`, and commit
  `wallet.js`, `functions/_catalog.js` and `gameshop.js` together (without `gameshop.js` the shop button stays hidden
  inside games). Browsers may keep the old `wallet.js` and `gameshop.js` for up to 4 hours, so some players see the
  shop open later than others.
