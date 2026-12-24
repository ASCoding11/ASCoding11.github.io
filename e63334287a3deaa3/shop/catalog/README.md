# Back-end items (`shop/catalog/`)

One file per game, named after the game's folder (`boostball.js`, `trivium.js`, ...): the items the game will sell
later, already named and priced, but **not on sale yet**. Nobody can buy, gift, open or wear them, and no page shows
them.

- **No game or shop page loads these files**, except the games that already draw theirs (Agent 00X with `../lockerkit.js`,
  Sloped, Geometry Run, Putt Putt, Halfsky, Glidepuck, Scribble Live, Leaf Sweep, Tank Duel, Sumo Duel, Flip Rider, Lokop, Smash Dudes, Rimshot, Sandspike, Fastbreak, Blitzline, Pitchside, Stringwatch, Backrooms Escape, Flood Crew, Bed Battles, Dark Splash, Golf Tour, Long Hunt, Mainstream, Nearword, Thereabouts, Yardstick, Poopdle, Hunch, Hotspot, Forkful, Sudoku, Trivium and Deepword the same way through `gameshop.js`'s `data-looks`,
  Wet Paint with its own `js/locker.js`, WWII: Frontline and Ironwing with their own `js/locker.js`, Warzone with Frontline's, the three tycoon games
  with `tycoon-looks.js`), where only the captains see them. `shop/tools/server-data.js` reads them (in name order, after
  `cosmetics.js` and `wallet.js`), and writes every item into `functions/_catalog.js` with its price and a 1 at the end
  that means "not on sale yet". No drop holds one, and `owned.js` never counts them. The only page that reads them is the admin page's Pricing tab, in a sandbox, to show
  and change their prices; it finds them through `files.json`, the list of files that `server-data.js` writes here.
- A file whose name starts with `_` is skipped: `_example.js` is the template.
- After adding, changing or removing a file, run `node e63334287a3deaa3/shop/tools/server-data.js` from the repo root
  and commit `functions/_catalog.js` and `files.json` with it (`--check` fails until you do). `--prices <game>` prints a game's price list
  (dollars and mangos by rarity, per slot) and checks everything, writing nothing.

## The format

Each file starts with two comment lines (the game, "new items for later, not on sale yet", and what it is priced
like, in which currency), then is one call:

```js
(window.BACKROOM_CATALOG = window.BACKROOM_CATALOG || []).push({
  game: 'trivium', name: 'Trivium', prefix: 'tv', like: 'Trivia Crack', bench: 'usd',
  prices: { frame: [0.99, 1.99, 2.99, 4.99, 7.99] },
  slots: [
    ['frame', 'Answer frames', 'c: Chalk Line, Graph Paper | u: Gold Leaf #FFC93C #7A5410 | r: ... | e: ... | l: ...']
  ]
});
```

- `game`: the game's folder name. A game that already sells items keeps its entry in `GAMES` in `cosmetics.js` (its
  name and prefix come from there). A game with no items yet gives its `name` and a two-character `prefix`
  (a-z, 0-9) that no other game uses.
- `like`, `bench`: the real game its prices copy, and that game's premium currency (a `BENCH` key in `cosmetics.js`:
  `vbucks`, `robux`, `credits`, ... or `usd` for games that charge dollars). A game that already has a `PRICEBOOK` entry
  keeps that one.
- `prices`: a row for each slot that has none in `PRICEBOOK` yet: five amounts, for common, uncommon, rare, epic and
  legendary, in that currency, set to what the real game charges for that kind of thing. They become dollars at the
  currency's smallest regular pack price, times `PRICE_SCALE` (0.6: 40% off), snap to the nearest `LADDER` price ($0.29
  to $49.99), and then become mangos the way every price does (`usdToMangos`).
- `slots`: `[slot, label, list, from]`.
  - `slot`: lower-case letters and digits, starting with a letter, up to 12.
  - `list`: the items in rarity runs, `c:` common, `u:` uncommon, `r:` rare, `e:` epic, `l:` legendary, separated by `|`,
    names separated by commas. A name may end with its two colours for the shop picture (`Name #RRGGBB #RRGGBB`);
    otherwise they come from colour words in the name (`Crimson`, `Frost`, `Gold`...) or from the name itself.
  - `from`: the first item number. 1 for a new slot; for a slot that already has items on sale, a round number past
    its highest (**101**, or 201 for Battle Royale's outfits), so the numbers games draw by never move.
- Ids are `<prefix>-<slot>-<name in lower case with dashes>`, the same as the items on sale, so two items in one slot
  can't share a name. Names are our own: no brands, real people, or other games' item and character names.
- `products` (optional): things the game sells as often as wanted, never owned and never in a chest, like Golf Tour's
  XP packs: `[{ id, name, price, live }]`, `price` in the file's currency like a row amount (snapped to the `LADDER`
  the same way). They go into `functions/_catalog.js` as `PRODUCTS.<game>.<id>`, marked not on sale until `live: true`.
  The game keeps its own list of them (Golf Tour: `XP_PACKS` in `fairwild/index.html`), and `server-data.js` checks the
  two agree: the same ids, the name the game gives each one, and `live` only together with the game's switch.

## Putting a game's items on sale (later)

1. Make the game draw the new items (by slot and number, the way it draws its items now).
   The easy way is a `locker.js` on `../../lockerkit.js`, named in `data-looks` on the game's `gameshop.js` tag, which
   also loads the file for you (see `putterby/locker.js`, and `tests/kitlooks.test.mjs`, which checks it).
2. Add `live: true` to its file, load the file on the game's page and the shop page straight after `cosmetics.js`,
   and run `server-data.js`: the items lose their "not on sale yet" mark and join the game's drops (`drops()` in
   `cosmetics.js`; nothing is sold on its own), which are priced from the price book.
3. From then on, never rename, reorder or remove one of its items: players own them by id.

The tycoon games are past step 1: their files list exactly what the game draws (`js/looks.js`), and the game fetches its
file itself. For them step 2 is only `live: true` and `server-data.js`; `shop/tests/looks.test.mjs` checks it.

Prices for everything (on sale or not) are explained in `shop/PRICING.md`.
