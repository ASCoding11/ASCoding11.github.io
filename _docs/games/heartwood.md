# Idle Woodshop Tycoon

`e63334287a3deaa3/heartwood/` · [All notes](../../README.md)

Idle Woodshop Tycoon (formerly Heartwood; **preview, admin page only** until payments are open to everyone:
`../tycoon-gate.js`, the first script in its `<head>`, sends anyone without the `tycoons:preview` flag, which the
admin page's "Idle Woodshop Tycoon (preview)" button sets, to the Back Room; while it is a preview it has no Back
Room card, phone row, typed address or What's new entry, and their texts wait in `tycoon-launch.md`), a
single-player 3D idle-arcade lumber game, bright and simple. You walk your lumberjack around a camp (WASD or the
arrows, or hold the mouse button and point; on a touch screen a floating joystick wherever the finger goes down).
Standing next to a tree chops it by itself; its logs hop onto the stack on your back (n/cap over your head, MAX when
full; no prices: the game never shows what a piece of wood sells for). Drop logs at the sawmill's "Logs in" zone,
pick the planks up, and serve the line of customers at the counter; their money is left on the counter as a pile,
and a bouncing "Collect!" over the cash zone tells you to walk over and bank it (Auto-Collect and a cashier bank it
for you). The meadow reads in one direction: trees (west) → sawmill (north) → the counter with its line → the cash
pile (east), with sand paths joining them. The six areas tile one rectangle with no overlaps (x −40..40, z −38..12):
Autumn Hills, the meadow and the Oak Forest in a south row, Ember Canyon, the Giant Redwoods and Frost Ridge in a
north row, meeting along z −12. `world.js` builds the fences from `D.AREAS`, one on every border, shown until both
sides of it are open (`test.js` checks the areas tile). Dashed yellow pads on the ground build things: more trees,
upgrades, helpers, new woods and new areas. Standing on one never takes money by itself. A button appears
(`#padBtn`, E on a keyboard): "Buy · $60M", or, when you can't pay for it yet, "Put in $16.6M (83%)" with what is
then still to go; what is in a pad stays in it. After buying, when the next level is more than you have, the button
rests until you step off (`rests` in `game.js`), so a second press can't put all your cash in it. Only small change,
a level under 5% of your cash, is bought by standing still, one after the other for as long as that holds. Pads with more than one level lie off the lines a
player walks between the machines, Serve and Cash (`test.js` walks them). Upgrade pads stand in labelled groups
(`grp` in `data.js`), each on a light plaza with its name painted on the ground below it (YOUR GEAR: Backpack, Axe,
Boots along the south fence; SHOP: Serving speed, Prices, Bigger sign beside them; CREW: Crew training and Crew
backpacks behind the pines, by the north fence), shown once one of its pads is there; helper pads stand next to the
place they work (Sunny Meadow → Oak Forest → the workshop that turns planks into furniture worth 3× → Autumn Hills →
Giant Redwoods → Frost Ridge → Ember Canyon). Each new wood sells for about 5× the last and the whole camp moves on
to it (see Best wood first), so the old groves stop mattering until a Legacy starts a new camp, where they fly by. A
chevron on the ground and the goal pill always show the next thing to do, starting with a 6-step tutorial (its "Collect
your money" step is done whoever takes the money, Auto-Collect too: `bank()` in `js/core.js`). It uses
three.js (the site's r187 build, `/lib/three/r187/three.min.js` with its r128 layer, toon materials, no tone mapping
for bright colours), then `../autores.js`, `../tycoon.js`, `../wallet.js`, `../tycoon-shop.js` and
`../tycoon-ads.js`. There is no Firebase and no rooms; `stats.js` (`data-game="heartwood"`) tracks play time, with
its board in the Settings card (`data-board-in="#boardHost"`). The title card is for the first visit; a player who
is back goes straight to the camp (`startGame(true)`), and the sound starts with their first tap or key. On a low
screen (landscape, 520 px and less) the order choice hides the goal box (`body.pks`) and messages show one at a time
at the top, so you always see your character.

- **Files.** `index.html` holds the markup, styles, HUD and the title, welcome-back, Crew, Legacy, Makers' House and
  settings cards. Scripts, all from `js/`: `data.js` (everything tunable in `HW.DATA`: woods, areas, trees,
  stations, the market and counter, every pad with its cost, growth and max level, player, helper, slacking, shop,
  offline and Legacy numbers, and the Legacy upgrades in `D.LUP`), `core.js` (the whole simulation on the x/z ground
  plane, with no DOM or three.js, so it loads in node), `craft.js` (the shape maker, `HW.Craft`: boxes with soft
  edges, turned and bent shapes, leafy crowns, pine boughs, boards, shingled roofs; every shape is one mesh with its
  colours on its corners times a painted shade, `$name` colours come from a palette, and anything that moves is a
  shape of its own named in `g.userData`), `models.js` (the shared part, `HW.Models`: toon colours, how people and
  pets move, zones and pads), `trees.js` (a tree per wood with its stump and sapling, and `M.wild`: flowers, bushes,
  rocks, ice, crystals, reeds and the far forest, each drawn many times over), `folk.js` (`M.person`: faces, hair,
  beards, hats, plaid shirts, aprons, capes; a person is one draw: the limbs are
  bones and the shapes on them are joined into one skinned mesh, `whole`; people made of the same pieces share it and only
  the colours are their own, so call `M.refold(p)` when one goes; your own axe head stays apart for the gold axe), `yard.js` (the buildings, forklift, benches, bridge, the Legacy tree, pets, and `M.item`: logs,
  planks and furniture in the wood they are made of; call `M.drop(g)` when a building or pet is replaced;
  all forklifts share one set of shapes, `FORK`, so never drop one),
  `house.js` (the treehouse's rules, no DOM, loads in node), `treehouse.js` (the old maple and the drawing of every
  piece, `M.house`), `boat.js` (the river boat's rules, no DOM, loads in node), `river.js` (the giant trees' and the
  log run's rules, the same), `badges.js` (the camp badges' rules, the same) and `bank.js` (how the far bank looks: `M.giant(look)` is one giant tree, `HW.makeBank`
  the rest, borrowing particles and sounds from `world.js`) and `gifts.js` (the boat, its landing and the 24
  presents, `M.gift(id)` → `{g, move(t, hit)}`), `HW.lite` (set as the page opens with Low graphics) gives all of
  them plainer shapes, `world.js` (the scene, the ground of each area: an 8 m tile painted once by `groundMat`, soft patches with blades of grass, snow or
  small stones; each area also has a `rim-<id>` mesh, its own picture fading out 1.2 to 3.4 m over the neighbours (`rimShape`), and lies 3 mm lower than the area before it so corners stack cleanly; none on the south side, where the stream is, and none on low quality;
  rimmed paths with round ends, all in two draws; flowers in drifts, `BLOOMS`, never on a path or a pad;
  the group plazas
  and their painted words (re-drawn on `backroom:lang`), item and coin flights (`take(kind, wood)` gives a place
  for one this frame, and `drawItems` draws all of a kind and wood together), customers, the chop and fall
  animation, particles, rings and the three sizes of celebration (`W.celebrate(tier, x, z)`), the camera with its
  shake (`W.shake`), `W.setZoom(k)`, quality levels, and `tall(g)` / `ghost(p)`: wrap every new building or tree in
  `tall`, so you show as a blue outline while you are behind it), `audio.js` (sounds and music made in code,
  played through the shared mixer, `T.mix` in `_docs/site/tycoon.md`: the crew's chops are quieter the faster they come) and
  `game.js` (input, HUD, labels, bubbles, toasts, cards, saving, shop and ad buttons) and `looks.js` (the 14 looks,
  all in the drops once they are on sale; fetched only for a player who may see them, see Looks under Tycoon perks).
  `es.js` is the Spanish. Nothing is downloaded. `T.warm` (tycoon.js) gets every material ready before play, so
  walking round, the first pile and a new shed never stop the picture.
- **Simulation.** `core.step(dt, {mx, mz})` runs on a fixed 1/30 s clock (`Tycoon.stepper`); tests step at 0.1 s.
  Events go to `core.ev` (hit, fell, take, drop, stock, sell, served, bank, pay, unlock, hire, slack, wake, full,
  boost, lup, legacy, star, door, hall …; take/drop/stock/sell carry the wood as `sp`), and `game.js`/`world.js`
  turn them into animation and sound. Nothing in the economy uses `Math.random`: helpers use `hrand(h, salt)` and
  customers `crand(id, salt)` (hashes), so the same inputs give the same camp. `core.goal()` gives the next target
  and drives the ground arrow; `test.js`'s bot walks where it points. Pads (`D.PAY`): `core.putIn()` puts in what a
  level still costs, or all your cash when that is less, over half a second (`core.pouring()`), and it gets there
  even if you walk off. `core.small(id)` is a level under `share` (5%) of your cash: bought by itself after `still`
  seconds of standing there (`core.padWait()` for the price tag), then one every `next`. The star by the Legacy tree
  and the door of the Makers' House work the same way: an event (`star`, `door`) once you have stopped there, once a
  visit, never as you walk over or as a save loads. While you run (faster than 1.5) with something in your arms, a
  pile of another kind gives you nothing, so brushing past Planks never mixes your load; with empty arms, or
  standing there, it does. Two hints: `core.closer()` (a tree you stand just out of reach of: "Step closer") and
  `core.tellServe()` (once, a full line and nobody serving).
- **Woods.** Pine → Oak → Maple → Cherry (pink) → Redwood → Golden → Frostwood → Emberwood → Starwood (`D.WOODS`;
  `D.SPECIES` gives hits, logs, value, regrow time, saw time and bark/plank colours). Each is worth 4–6.7× the last
  (1, 5, 30, 150, 800, 4,500, 25,000, 140,000, 800,000), takes more hits (3, 9, 24, 50, 110, 260, 700, 1,800, 4,500)
  and saws slower (×1 to ×4). Oak, maple, redwood, frostwood and emberwood come with their areas (Frost Ridge, $7T,
  east of the redwoods; Ember Canyon, $2aa, west of them); cherry, golden and starwood come from the pads "Plant
  cherry trees" (Oak Forest, after the hills, $4M), "Plant golden trees" (Redwoods, $150B) and "Plant starwood
  trees" (Ember Canyon, $140aa). New trees are only ever added at the end of `D.TREES`, because saves keep trees by
  index. Items are saved as `[kind, value]`, and the wood is read back from the value with `core.spOf(v)` (the
  dearest wood worth at most v), so old saves load unchanged. A sawyer's or carpenter's ×1.5 never pushes an item
  into the next wood. Item value = wood value × log 1 / plank 3 / furniture 9 × Prices × Legacy × Good name × boosts
  (`core.saleValue`).
- **Best wood first.** This is what makes each expansion replace the one before. Every pile (a machine's in and out
  piles and the shelf) is kept sorted with the dearest on top (`putSorted`); a full pile still takes a dearer item
  and drops its cheapest, the saw and the workshop work on the dearest piece first, and helpers pick up and
  customers are handed the dearest first. Lumberjacks go to the dearest wood with a free tree, whichever grove it is
  in, and spill back to older groves only when it is busy. Customers ask for the newest wood most (each older wood
  0.4× as often, `D.SHOP.woodFade`). So a few minutes after a wood opens it makes 60–90% of the sales; the Crew
  card's "What is selling" bar shows the split (`core.woodShare()`), and a new wood's banner says "Frostwood sells
  for 6x golden". Player-held items are not sorted (your stack is last in, first out).
- **Later ladders and the Great Lodge.** Three small buildings give the later areas something to buy between the big
  unlocks (`D.UPG`, `D.SHEDS`; `world.js drawSheds`): the Tree nursery (Autumn Hills, trees grow back 5% faster a
  level), the Drying kiln (Redwoods, +5% on every sale) and the Carving bench (Ember Canyon, +8% on furniture). Once
  starwood is planted the **Great Lodge** pad opens in the Autumn Hills: each floor is +10% on every sale for good,
  costs 2.2 times the last, never runs out, comes in three parts since December 2026 (`D.LODGE.parts`: walls, windows,
  then its room, one of eight in turn, with something of it on the balcony, `balcony` in `yard.js`; a level of the pad
  is one part, and `lodgeParts` in `core.js` turns an older save's floors into three each), is drawn on top of the
  others and stays up in every new camp.
- **The Makers' House** (`D.MAKERS`, `D.HALL`, `core.hall`, saved as `hall`), between the Autumn Hills and the Giant
  Redwoods, in the east of the Oak Forest: three floors, $20M, $44.7M and $100M, and on each one maker moves in, out
  of five. Who is the player's choice, and it lasts until the next camp, which chooses again: the Carver (furniture
  +25%), the Fiddler (customers you serve yourself pay +50%), the Night guard (+40% while you are away), the
  Gardener (trees grow back twice as fast) or the Clerk (big orders pay double).
  - The card (`#hall`, `openHall` in `game.js`) says under each what your camp is like now on just that
    (`core.hall.facts()`: how much of your sales is furniture, how many customers you serve yourself, …; nothing in
    the first 40 s after a load). It opens a moment after a floor is paid if you are still standing there, and from
    the door circle; until somebody is chosen the goal box and an arrow remind you.
  - Measured alone at minute 110 without a new camp, each is worth 19 to 45% to the player it suits and nothing or
    little to the one it does not. Keep it so when changing `per`: no maker may be best for everybody.
  - `world.js drawMakers` builds the house again (`M.makers`, a floor in each maker's colour with their sign, bare
    boards and a question mark while it is empty) and stands them in front of it.
- **The treehouse** (`js/house.js`, `D.HOUSE`, `core.house`, saved as `th`). The one thing here that only the player
  builds, and what each day brings once the camp runs itself: a house in the old maple in the south-west of the
  Autumn Hills, 22 pieces from the floor to the star on top.
  - A piece is one short job, and no two in a row are alike (the third thing in each line of `D.HOUSE.parts`): `log`
    (logs of any wood), `wood` (logs of one wood you can cut, never the wood of the piece before), `plank`, `furn`
    (4 to 10 chairs), `nail` (no carrying: twelve nails, one spot after another, about a second of standing there
    each) and `paint` (stop at one of four pots, then eight dabs). A piece you carried for is made of the wood you
    brought most of, a nailed one matches the piece before it and a painted one has the color you chose, so every
    house looks different.
  - Logs are sized to about 65 seconds at the player's own axe, stack and boots, planks to an armful and a half
    (`size`); it is fixed when the piece is begun, and after a new camp a piece already begun only gets smaller. All
    22 pieces take about 11 to 16 minutes of work (35 to 47 when every piece was 200 logs and five nails, until
    December 2026; a piece begun that way ends in logs, as many as one takes now).
  - It takes only what the piece asks for. Bring something else and it says once a visit what it wants and where
    your load goes (`houseNo`); while you stand at a pile the piece needs, the carriers leave it to you (`kept` in
    `core.js`).
  - One piece on the day the hills first open (three for a player who has already had a new camp), then three more
    every calendar day until 13 have come, two a day until 19 and one a day from then on (`D.HOUSE.day`), so the
    house itself takes about ten days. They wait and add up; there is no streak and no countdown, and a
    clock turned back gives nothing.
  - Each piece is +1% on every sale for good and stays up in every new camp. With the zip line up, stand at the foot
    of the ladder to ride from the lookout to the sawmill.
  - **Made over** (`D.HOUSE.over`, since December 2026). When the 22nd piece is up the whole house is made anew, one
    piece a day in the same order, which is something to do until about day 33. Each is done by the job of the piece
    `shift` further on, so it is never the job it was the first time, and in the wood or the paint it is given now. It
    adds 2% on every sale for good, pays ten minutes of income at once (`core.grant`, why `house`) and hangs a lantern
    of its color on strings in the tree (`M.lanterns`); after the last one the old maple is in bloom
    (`M.oldMaple(true)`). `th.n` and `th.w` simply count on past 22 to 44, so a save with a finished house goes on
    from there, one piece on its next day; `core.house.look()` is what each piece is made of now, `over()` how many are
    made over, `first` is 22 and `all` 44.
  - Helpers and time away never add to it. Events: `plank` (one thing brought, `k` its kind), `dip` (a paint
    chosen), `tap`, `nail` (a nail in or a dab done), `house` (a piece done), `houseNo`, `houseNew`, `houseDay`,
    `climb`, `zip`, `zipEnd`. New pieces only go at the end of `D.HOUSE.parts`, each with a job unlike the one
    before it, a drawing of the same name in `treehouse.js` and its Spanish in `es.js`.
  - In a scripted fortnight (three visits a day) it and the day's jobs give something to do with your own hands in 5
    to 12 minutes of a day's play, and it is finished on about the eleventh day.
- **Camp badges** (`js/badges.js`, `D.BADGE`, `D.BADGES`, `core.badges`, saved as `bdg`: `c` what was counted here,
  `l` the level of each; since December 2026). Twelve badges with levels that never end, for the weeks after
  everything is built (measured: from about day 20 most visits had nothing new to buy). Most count what you do with
  your own hands, through `hear` on the core's events: trees felled, logs brought to the sawmill, customers served,
  helpers woken, today's jobs, logs caught in the river. The others read what the save already has (`FROM`): big
  orders, treehouse pieces, boats, giant trees, new camps, Great Lodge parts. Never count a helper's work or time
  away. A level pays three minutes of income (`core.grant`, why `badge`) and is +1% on every sale for good, in every
  new camp too.
  - Levels are given out from the day the hills first open, so the first quarter of an hour stays as it was; counting
    begins with the first tree. An old save gets all it has earned in one go, with the pay of five at the most
    (`most`) and one banner. When the hills open while you play, three or four are due at once: they pay for one, or the
    first things to buy there would all be paid for before the first maple log.
  - `at` are the first levels, then one every `step`. With the test player that is about 60 levels by day 11, 100 by
    day 27 and 140 by day 45, one or two a visit. Measure again before changing the steps.
  - The card (`#badges`) opens from the crew panel, the settings, B, or a tap on the badge line in the goal box; the
    nearest badge is first, and the order stays while the card is open. `core.badges.near()` is the badge at least
    85% of the way there, the one you are working on first (`hot`, its count moved in the last minute), never a
    `late` one, which can't be done right now. Event: `badge` (`id`, `lv`, `n` levels at once, `cash`).
- **The river boat** (`js/boat.js`, `D.BOAT`, `core.boat`, saved as `boat`). Something to do with your own hands for
  a player who never starts a new camp, and for everybody else too. It lies at a landing in the south-east corner of
  the Autumn Hills from the day after they first opened, and one shop down the river after another sends it with a
  wish: one or two kinds of goods (`D.BOAT.wish`; logs of a named wood, planks, chairs), so no two in a row are
  alike. You load it by standing at the landing with them. Full, it goes off for eleven minutes (`trip`; time away
  counts) and comes back with a present and the next wish.
  - **Not a chore, on purpose.** No day limit, no streak, no countdown on the wish, nothing lost by leaving it: it
    waits for days. It has no pop-up, only the second line of the goal box, a sign at the landing and an arrow (⛵,
    🎁) while the line is about it.
  - **After the last present it trades** (`D.BOAT.more`, since December 2026), from the next day on: the same wishes,
    now for a chest worth four minutes of income (`core.grant`, why `chest`), and the shop's flag goes up the mast at
    the landing (`M.mast`). All eight flags are +2% on every sale for good and a golden ring on the mast, then the
    next eight begin; there is no last one. `boat.n` counts on past 24 and `boat.m` is 1 once it trades, so a save
    with all its presents gets a new wish the next time it loads. Events: `boatMore`, `chest`.
  - A wish is sized to one to three minutes of the player's own axe, stack and boots (`size`), never more logs than
    three fellings of the standing trees of that wood. In a new camp the boat waits until the hills are open again,
    and a wish that is too big by then shrinks together with what is on board, so it is never full by itself.
    Helpers and time away never load it, and the carriers leave the pile it asks for to you (`core` `kept`).
  - The 24 presents stand in the camp for good, in every new camp too, and each is +1% on every sale (`per`). Each
    does something when you come near (`near`, 1.7 m unless it says otherwise): the drum drums, the jumping sheet
    throws you up, the hens run. Add new ones only at the end of `gifts`, away from pads and paths (`test.js`
    checks). `Tycoon.labels()` puts the screen-reader names and hints of buttons inside `data-noi18n` into the
    player's language; call it once at the end of a game's start. In Spanish text for these games write thousands
    without a point (1000T), because the money is drawn with a point for tenths. Events: `boatNew`, `boatWish`,
    `load`, `boatNo` (the wrong goods, said once a visit), `boatOff`,
    `boatIn`, `gift`.
  - In a scripted fortnight all 24 are there after about eight days (30 minutes of loading in all).
- **Over the river** (`js/river.js`, `js/bank.js`, `D.FAR`, `core.river`, saved as `far`). Two things for your own
  hands in the long stretches where the next pad is a day of saving away: before the Giant Redwoods ($1B) and again
  before golden trees ($150B). Two pads open them, `bridge` ($60M, after cherry trees) and `logrun` ($300M, on the
  far bank); both stay in every new camp, once its Oak Forest is open. Helpers never go there.
  - **Giant trees.** Three plots. At an empty one you choose a seed (buttons, or the keys 1 to 3): Quick (4 minutes,
    pays 20 s of income), Big (12, 45 s) or Sleepy (60, 120 s). It grows by itself, away too, and waits when it is
    grown. Twelve swings bring it down whatever axe you have, only faster with a better one, and it does not matter
    what is in your arms. Each seed has eight kinds of its own, 24 in all (`D.FAR.trees`, drawn in the same order in
    `DRAW` in `bank.js`; saves keep the seen ones as bits, so never reorder them); a new one comes with its 1st,
    3rd, 6th to 8th … planting (`at`), and the button says when the next one is new.
  - **The log run.** Ring the bell (E), then stand in the way of what comes down the river, in three lanes across
    the bridge. 34 seconds, every five minutes, for up to 40 s of income by how much you caught. After so many good
    runs (70% caught) the next one brings something new (`levels`: faster, golden logs, two at once, ducks to let
    by, logs that change lanes …). Missing, leaving or never starting one costs nothing.
  - In a scripted fortnight somebody who never starts a new camp has something new to see or choose at least every 3
    to 6 minutes from day 4 on (16 to 23 minutes before, from day 8 on), and spends about 100 of 640 minutes over
    there. `test.js` plays every level of the log run.
- **Pacing.** Costs from the hills on are set with a walker that plays like a kid (one second to react, 15% standing
  about) for three 12-minute visits a day: the first 15 minutes, then something to buy at least about every 10 minutes
  for the first 3 hours, and everything built in about two weeks of visits (day 13). Measured again on 25 December
  2026 with a scripted player who does the things to do by hand as well (treehouse, boat, big orders, log runs, seeds)
  for three 12-minute visits a day, and starts a new camp when the game suggests it: Frost Ridge on day 5, Ember
  Canyon on day 10, starwood (the pad `star`) on day 16 to 17 and the lodge, the last thing to build, a few hours
  later. A player who only starts a camp once it doubles the prices gets to starwood on day 21. The longest wait for
  something new inside a visit (a pad, a house, a present, an order, a badge, a camp) is about 4 and a half minutes,
  days 10 to 24. A starwood pad at half the price brings it to day 15 and leaves that wait as it is, so the price
  stayed. (These notes said day 6.9 to 7.9 before; neither this code nor the code of 24 December gives that with this
  player.) Real children will take longer; nobody has measured how much. A save made before these prices (`bal`
  missing) pays the old price for every pad it could already see, less what it had paid in (`oldPrices`, `D.OLDC`),
  and keeps the Legacy it had already earned in its camp (`lg0`).
- **Big orders** (`D.ORDER`, `core.S.ord`, saved as `ord`). Late in a camp the away pay buys everything it can at
  the start of a visit and the next pad is a day of saving away, so once the workshop stands somebody always wants
  so many pieces ("Order for the school: +$2.1M 84/120", the pieces sold so far, in the second line of the goal
  box). Every sale counts while you play (not while away), and a finished order pays about a minute of income and is
  followed by the next, sized by the pace of the last one to take about four minutes. Once the hills are open two
  shops ask (`core.orderPick()`, `core.orderChoose(other)`, `#picks` on the page, keys 1 and 2, 30 s): the one whose
  turn it is, which is also what doing nothing gets you, and one with something special, in turns: only chairs,
  anything but fast (it pays less when late), a big one, only planks (`D.ORDER.kinds`). Each order done for a shop
  makes its next ones pay 5% more, up to 50%, and after 3, 8 and 16 it puts up a sign for you by the south bridge
  (`core.shopSign`); both stay in new camps (`shops` in the save). The longest stretch with nothing bought or
  finished is about 5 minutes of play on any day (it was 12).
- **The goal pill and the arrow** name the same pad, `core.aim()`: a build, helper or area you can pay for, else an
  upgrade that costs under 7% of the next of those (`SMALL`; or, until a new camp would double sales, is all there is
  within about four minutes of income), else that next big one. (It was 30% until 25 December 2026. In a new camp the
  small ones then queued up in front of every build, $5.6K of them between the Oak Forest and the $1.5K workshop. With 7%
  the test player has the workshop after 9 minutes instead of 12½, the Autumn Hills after 20 instead of over 25, and
  has sold almost twice as much after 40.) It keeps its word: it stays with one pad until that is
  bought, until you can pay for the other and not for this one, or for half a minute.
- **The goal box keeps clear of the buttons.** It stays in the middle, so its width is the window less twice the row at the
  top right (`456px` in `#goal`'s `max-width`). A wider row needs a bigger number; `_tests/games/heartwood.mjs` checks
  it with the Crew button out, which a new camp doesn't have yet.
- **One box, two lines.** The goal box (`#goal`) is the goal with a bar that carries its own words ("$4.7T to go"),
  and under it one more line, whichever matters now (`secondLine` in `game.js`): a floor of the Makers' House
  waiting for somebody, before all else; the treehouse, the river boat or a job while you are in the middle of it
  (its count moved in the last minute, or you stand by the tree or the landing), what there is to do over the river
  while you are there and for 20 seconds when something new comes up, an order against the clock or just chosen, an
  order that is at least 80% filled, a badge you are working on that is nearly there; then a job, a treehouse piece,
  the boat, a badge that is nearly there, what comes after the goal ("Then: Open
  the Oak Forest · $300"), the order. Never add a third line: put it in `secondLine`. While the line is about the
  treehouse or the boat an arrow with a house, a boat or a present at the edge of the screen points there; two
  arrows on the same side stand next to each other. On a computer the toasts hang under the box (`--boxb`, from
  `placeBox`), and anywhere they step under a banner while one is up (`body.bn`, `--bnb`).
  In a computer window no taller than 820px a banner takes the goal box's place at the top (`body.bn #goal` is
  hidden for those seconds): lower down it lay over your head and hid how full your stack was. `--bnh` on `#banner`
  says how much of it is below its top edge, for `--bnb`. Taller windows and phones keep theirs. With the phone sideways
  the box stays low enough to leave the words of the pad you stand at clear.
- **The arrow** (`core.goal`) stays with what it said until you get there, it is no use any more, or something that
  matters more comes up (a pad you can finish, money to collect, a slacker); a full machine calls you back only once
  it has room for 8, and with a line at the counter and 5 pieces on the shelf it keeps you serving, until there is a cashier.
  From then on it takes turns: when you have sold what you carried it leads to the trees for an armful (`woods` in
  `plan`), then to the machines, then back to the counter. Until December 2026 it kept a player with a full shelf at the
  counter for good, 99% of a late visit. In ten minutes on saves of days 5, 7 and 11 somebody who follows it makes x1.9,
  x2.1 and x1.4 of what doing nothing brings (x1.6, x1.4 and x1.1 before); the days the areas open are the same.
- **Labels.** Kept few on purpose. The pad you stand at also says what its next level does ("Your axe hits 45%
  harder"), as do the rows of the Crew panel: `DOES` in `game.js` has a line for every kind of pad (a new kind needs
  one, in both languages) and `core.adds(id)` works out the numbers. Every pad has a picture painted on it (`PICT`
  in `world.js`, an emoji that `../tycoon-icons.js` draws; a new pad needs one), so they can be told apart from further off. Pads within 6.5 m of
  you show their name and price; further ones show nothing, except the next goal pad (the one in the goal pill),
  which always shows its name, with the bouncing goal arrow on top. Zone names (Logs in, Planks, Serve, Cash,
  Legacy) show during the tutorial or within 5.5 m. Sales float no prices; a non-key level-up floats "Level N!" at
  its pad, and banking floats the amount collected. Each frame, `declutter()` in `game.js` sorts the labels:
  - Always shown: your stack counter, the front customer's order bubble, slacker bubbles, and the label of the pad
    the arrow points at. These slide back inside the screen edge, or move up if they would cover each other.
  - Everything else, in this order: the HP and serve rings, the goal pad, then whatever is nearest you.
  - A label fades out when it would cover a higher one, a rising "+$" popup, a HUD box (goal pill, corner buttons,
    ad buttons, key hint, Buy now / Get cash) or the screen edge.
  - Sizes are measured only when a label's class or text length changes, so it costs about 0.3 ms a frame.
  - Pass a label's priority as `label(id, cls, html, x, y, z, pri)`: under 2 is always shown, -1 takes no part, and
    the default is 10 + its distance from you.
- **Chopping.** A sideways swing at the trunk, like a real lumberjack, not an overhead chop: both hands out front
  and angled down, the axe turned flat (`u.axe.rotation` z = π while chopping, back to its carry angle otherwise),
  the shoulders wind the axe round behind the axe-hand side, then sweep it flat into the trunk with the blade
  leading, a short follow-through, feet planted and the head kept on the tree; contact is at the end of the swing
  (`M.animPerson`, `chop` = 1). Each hit gives the tree a squash-and-wobble spring, a notch that turns to face the
  chopper and deepens, chips and leaves from the contact point, a flash, a thock and (for you) a small camera shake,
  with an HP ring over the tree. The last hit floats "TIMBER!". The tree falls away from the chopper, faster and
  faster, bounces once with dust and leaves, then pops into logs that hop onto the stack one by one. The stump stays
  and a sapling springs back up. Helpers use the same swing; Low graphics use fewer particles.
- **Your own work** (`D.HAND`, December 2026). The seconds you walk and chop, and up to 40 s of serving after your
  last step, are paid with a third of the camp's average income (`S.inc`) the moment they lead to something: a tree
  felled, wood handed in, a customer served (`handPay`, event `hand`). It is on top of what the wood brings and out of
  the average it is taken from.
- **Customers.** Selling is a line at the counter (`D.SHOP`, `core.C`). Customers walk in from the south road
  (`D.SHOP.spawn` → `road`) and wait in a straight line along the front of the counter (`D.SHOP.slots`); they come
  up one side of the road and leave down the other (`D.SHOP.lanes`), and they arrive every 2.4 s (faster with Bigger
  sign, Advertising and each area) up to 4 in line (up to 8 with Bigger sign). Each wants 3–7 planks or 2–3 pieces
  of furniture (more with Advertising and areas), of a wood you can grow (most often the newest), shown in a small
  bubble over the front customer only (the item and a plank-shaped swatch in the wood's colour, with no number: the
  order size stays hidden and a customer happily buys whatever you have of it, up to their order, so handing over 3
  when they'd take 6 never looks like a failed sale). They take any wood after 4 s without it and switch to the
  other item after 12 s (`patience`), or after 4 s when you serve them yourself. They start to make up their mind
  while they stand in line, so they know what they'll take at the front. Until 25 December 2026 each one only began at
  the front: with a cashier the line stood still for 80% of the time beside a full shelf, so a better till or more
  customers changed nothing (23 customers in three minutes, now 72 to 81), and the first armful of furniture met a
  line that had all come for planks. A shorter `patience` sells a little more still, but then following the arrow late
  in a camp pays hardly more than standing about, so leave it. The workshop opens with 6 pieces made
  (`D.SHOP.opening`). None of this moves the days the new woods come on.
  Standing on the "Serve" spot serves the front customer one at a time: a ring fills (1 s ×
  0.9 per Serving speed level), the items fly into their arms from your stack (first) or the stock shelf, coins fly
  from the customer to the register with a till sound and the cash goes on the counter (your own sales float a small
  amount; the cashier's don't), and they walk back down the road carrying their wood. Stepping off pauses it. With
  nothing they want, the bubble turns into a dashed thought bubble. First pay comes at about 12 s.
- **Helpers.** Each helper is bought on its own pad, with costs that climb per hire. Every hire has a max, and each
  Extra Hands pass (`crew1`–`crew3`) brings one more, right away, of every kind already hired that can have several
  (lumberjacks per area, carriers, forklift drivers, foremen; `core.extraOf(id)`); single posts (cashier, sawyer,
  carpenter, operators) stay one. Helpers hired above the max in an old save are kept (`load` only clamps to max +
  `D.EXTRA` = 3). Lumberjacks (3 per area: meadow from $35, forest from $800, hills from $300K, redwoods from $10B,
  Frost Ridge from $3T, Ember Canyon from $700T) chop the best wood there is and feed the sawmill. Carriers (up to
  4, from $80) take planks to the workshop or the stock shelf by the counter (60 pieces; they wait when it is full).
  A sawyer ($450) and a carpenter ($8K) make their machine 1.5× faster and its output worth 1.5×. The cashier (Oak
  Forest, $2.5K) serves from the shelf at 1.4 s a customer (Crew training makes it quicker) and banks the counter.
  Forklift drivers (up to 2, after the hills, from $200K) move big loads. A foreman (1, from $20K) walks round
  waking slackers. Idle carriers and drivers wait at the same places. Helpers walk round the buildings (`walkTo`
  goes by a clear corner) and each has its own place to hand over: lumberjacks on an arc west of "Logs in", carriers
  on an arc east of the out pile and each in a place of their own behind the truck (`core.shelfSpot`,
  `D.SPOTS.shelf`; what they bring flies over it), forklifts at the dock beside it (`D.SPOTS.dock`), so nobody
  stands in the customers' line, on Serve or on Cash. A stack on a back is drawn only up to a set height (two
  columns for you and the forklift) and leans a little, however many pieces it holds. Crew backpacks let helpers
  carry more, and Crew training makes them faster. `core.H` is rebuilt from pad levels on load (`syncHelpers`), not
  saved. The Crew panel (`#bCrew`, 👷 with a badge counting slackers, C key) lists every helper with what they are
  doing and has Hire/Upgrade buttons; free extras show as "+N", a hire at its max shows "Max", and while the shop is
  open to the player also a "+1 helper" with the next Extra Hands pass's price chip (`TycoonShop.price`), which
  opens `TycoonShop.open('crew')`. An unaffordable Hire/Upgrade there stays tappable when the shop is open and
  offers the same instant buy as Buy now.
- **Slacking.** Now and then (every 60–120 s per helper, longer with more helpers, a Coffee stand level and Faster
  Crews, which halves slacking) a helper naps, plays on their phone or leans on their axe for 20 s, with a bubble
  over their head and an arrow at the screen edge when they are off screen. Walking within 1.8 of them wakes them
  ("Back to work!", a chime, a pop and 6 s at ×2 speed). With a Coffee stand, half of these become proper coffee
  breaks on a bench (7 s, no bubble). A foreman wakes them automatically. Slacking never happens while you are away
  or during `skipTime`.
- **Saving and offline.** Save key `heartwood:v2` through `Tycoon.store` (version 1, `:bak` backup,
  `makeCore.migrate`); the old game's `heartwood:v1` is not read or touched. `core.load` checks every field, so a
  broken or edited save can't break the game. Newer fields: `seeds` and `lup` (Legacy seeds and upgrade levels; a
  save without `seeds` gets one per Legacy point, and levels are clamped to each upgrade's max), `runT` and `lastT`
  (seconds in this camp and the one before), `tips` (one-time tips shown: 1 slacking, 2 the first new camp, 4 a line
  nobody serves, 8 said "Not yet" to a new camp in this camp, 16 knows that pads wait for the button: a save from
  before is told once, in a banner), `far` (over the river: the plots, seeds planted and kinds seen, good log runs;
  a save without it starts one), `shops` (orders done for each shop), more optional fields in `ord` (see `newOrder`
  in `core.js`), `boat` (the river boat: presents so far, the wish and what is on board, the trip; a save without it
  gets the boat the day after, or at once when its hills were already open for longer), `bdg` (the camp badges;
  a save without it gets the levels its other fields have already earned), `hall` (who lives in the
  Makers' House, never more than it has floors; a save without it has nobody), `th` (the treehouse, see there; a
  save without it starts one), `stats.woken`, `stats.served`, and `mk = {stock, n, line, sv}` (the shelf items, the
  customer serial, how many are in line and the serve progress; the line is rebuilt the same way on load), `hl`
  (what each helper was carrying: `[role, grove, number, load]`), `set.mute`, `bal` and `lg0` (see Pacing) and
  `inc`/`incT` (average income over the last five minutes of play and the seconds behind it, for `cashFor`). Loading
  keeps what double piles held even if the Bigger Yards pass isn't known yet. The passes are set before the save is
  loaded, `T.oneTab` stops a second tab from overwriting a newer save (see `tycoon.js`), and it saves every 5 s and
  on pagehide/visibilitychange. Away earnings: only bought helpers work, at 50%, for up to 3 h (100% for up to 6 h
  with Idle Pro); under 60 s pays nothing. A cashier sells while you're away; before one is hired the crew serves at
  half a cashier's pace (`D.SHOP.crewServe`), once there is a lumberjack and a carrier. The core runs the camp for
  up to 10 minutes of away time and extends that rate for the rest, and pays once (`lastSeen` moves first). The
  welcome-back card shows how long you were gone, what was counted ("Counted: 3h 00m (3 h max)") and, when an ad is
  ready, under it and smaller than "Collect", "Watch ad: +25%".
- **Legacy.** The prestige. A camp that earned at least $1M gives 10 × (run ÷ $1M)^0.3 points (`D.LEGACY`; 10 at
  $1M, 20 at $10M, 80 at $1B), each worth +10% sales for good, and the same number of seeds. "Start a new camp" asks
  first (`askCamp` in `game.js`: sales now and in the new camp, what you keep, what starts over, "Not yet" under the
  key), then keeps Legacy, seeds, Legacy upgrades, the treehouse, the river boat and its presents, the camp badges, the Great Lodge,
  the bridge with the giant trees and the log run, the shops' signs, today's jobs, passes and boosts and starts
  everything else again (`core.doLegacy`); the first pads are there straight away. The Legacy tree (an old stump
  with a golden sprout and a turning gem, south-west of the meadow) and its star zone appear once a camp is a
  quarter of the way to $1M, or for good after the first Legacy. A chip under the cash box shows the way there
  ("Legacy 72%"), then "New camp: +N%" (pulsing once a new camp would at least double sales,
  `core.legacyBoost() ≥ 1`, or it is time for one), and opens the card. It is time (`core.campTime`) when a new camp
  would at least double sales and the next key pad is more than eight minutes of income away, or when it is worth x1.5
  and that pad is over an hour away (`worth`, `stall` in `D.LEGACY`). The second half is from 25 December 2026: a
  scripted player who does the hand work and starts a camp when the game says so used to sit at x1.8 for days (two
  things or fewer to buy in 25 to 30 of 72 visits, 12 to 16 of them in a row; now 10 to 13, at most 7 in a row), and
  opened Ember Canyon on day 17 to 19 (now 14 to 15). If it is time and there is no pad you can pay for within 20
  seconds (`core.affords`), the goal box says "A new camp earns ×3.6 / You keep your treehouse and presents. Stand on the
  star" instead (`campLine` in `game.js`), with a purple ⭐ arrow to the star. It is never a pop-up. After a "Not
  yet" in this camp (`core.stays`, `tips` 8) it is quiet for the rest of the visit, and shows for one minute once a
  visit from then on. The very first time in a game a banner says so too, once, at four minutes already
  (`core.tellCamp`, about minute 30). The card shows "+N Legacy", sales now ➜ in a new camp, how long this camp and
  the last one took, and the **Legacy upgrades** bought with seeds (`D.LUP`, price × 2 a level; spending seeds never
  lowers Legacy): Head start (cash, $300 to $300M over 7 levels) and Old friends (a lumberjack, then a carrier, then
  a cashier), both at once when bought and again at the start of every new camp, Strong arms (+50% axe and +4
  carried, 6 levels), Seasoned crew (helpers +20%, 6), Deep roots (trees regrow 20% faster, 6), Word of mouth
  (customers 20% sooner, 6) and Good name (+25% on every sale, 25 levels, the long one). Starting a new camp blooms
  the screen violet with the points, swaps the camp behind it, then a banner says what everything sells for now and
  the card comes back if an upgrade is affordable. The scripted player starts its first new camp after 21 to 25
  minutes of play and has started about 16 when it plants starwood, after some ten hours of play (Pacing, above).
- **Celebrations.** Three sizes, so the big moments stand out (`W.celebrate`): small (a level of an upgrade: a ring
  and a few sparks), medium (a new building or a helper: confetti, two rings and a little knock on the camera) and
  large (a new area, a new wood or a Legacy: three rings, three rounds of confetti, a rumble, a fanfare and the
  banner; a new area also throws confetti along the new land). A pad punches on each level, fills with a rising tick
  and a stream of coins from you, and swells and shrinks away when it is finished; picking things up squashes the
  player a little; the cash number rolls up to its new value (coins fly to it from the register, or from the edge of
  the screen on that side when the register is out of view); the camera shake is trauma based (squared, decaying)
  and never moves what the camera looks at. Low graphics halve the particles, and `prefers-reduced-motion` stills
  the HUD animations.
- **Dev switch.** `?dev=1` shows a dev bar (+$1K/+$1M/+$1B, Skip 1h, Late game, Slack, a 2× boost, Zoom (a close
  camera on the player), perk toggles including mega and crew1–3), but only on localhost/127.0.0.1 or when
  `navigator.webdriver` is true. `Heartwood.dev.lateGame()` builds a big running camp for screenshots,
  `Heartwood.dev.farGame()` one with every area and wood open, `Heartwood.dev.openLegacy()`,
  `Heartwood.dev.openHall()` and `Heartwood.dev.banner(title, sub)` show the Legacy card, the Makers' House card
  (while a floor is waiting) and a banner, `Heartwood.dev.info()` gives the frame's draw calls and triangles,
  `Heartwood.dev.slackNow(i)` makes a helper slack, and `window.__hwBot = {mx, mz}` steers the player from a test
  browser.
- **Small upgrades at once** (`core.smallUps`, `#smallBtn`, key U). After a day away one button buys every upgrade
  that is small change (the `D.PAY.share` rule), cheapest first, once five or more wait; never a build, a helper or
  an area, which the player walks to. It halves the walk from pad to pad, and it does not shorten the game: the last
  thing is built on day 7.3 with it and without it (six seeds).
- **What a new camp adds** is written one way everywhere, as sales ×2.3 (never +130%), and the question before it
  says how long the way back takes (`core.backMins`, `D.LEGACY.back`, measured). Who never answers the goal box's
  offer has it for three minutes a visit; then the next pad is back and the camp has the second line for two
  minutes, and after that whenever no job or order needs it (`campLine`, `secondLine`).
- **Pictures and text size.** The little pictures in the HUD, bubbles, cards and pads are drawn (`../tycoon-icons.js`,
  notes in `_docs/site/tycoon-icons.md`); the texts hold emoji, and `pic()` in `game.js` swaps them on the way to the
  screen. On a computer (a mouse, 1000 × 600 or more) nothing in the HUD is smaller than 16 px but the marks on the ad button,
  and the cards are a fifth larger (`zoom`).
- **HUD.** Top left: one cash box (cash, which rolls up to its new value, with income per second small under it, and
  a "+" for the shop), one boost chip with the total multiplier and the shortest time left, and the Legacy chip
  (`#lgChip`). A banner (`#banner`) drops in for a new area, a new wood, a new camp, a treehouse piece and the first
  time a new camp is worth it; a second one waits its turn; toasts sit under the ad buttons on a phone held upright.
  Top centre: the goal box (the next step and one more line; at the bottom on a phone held upright, on the right
  with the phone sideways). Top right: Shop, Crew, a mute button (`#bMute`, under the others on a phone held
  upright; the M key and a Settings row do the same), Settings (graphics, sound, music and the ranking) and Back,
  with the ad button under them. Bottom: the walking hint, and `#act`, one column for whatever you can do where you
  stand (the pad's button, which also rings the log run's bell; the seeds and the two orders to choose from,
  `#picks`; the count of a log run; Buy now / Get cash), which pushes the hint aside and sits above the goal pill on
  a phone. A drag that starts on one of its buttons still walks (`tappable`), and a second finger on the picture never
  takes the walk over. Sideways (wider than high and at most 520 px high, never the height alone) a banner hangs in
  the gap between the cash and the buttons; under 300 px high (an iPhone SE) there is a smaller goal box and every
  card's main button is in sight without scrolling. Edge arrows and bubbles keep clear of the notch (`NOTCH`) and of
  the HUD boxes. Checked from 412×785 down to 320×460 upright and from 932×382 down to 568×268 sideways.
- **Shop.** The gem Shop button (`#bShop`, `data-tycoon-shop`), the "+" by the cash, and Buy now / Get cash show
  only when `TycoonShop.available()` says so (see "Tycoon perks" under `cosmetics.js`). **Buy now:** standing on a
  pad you can't afford, `TycoonShop.quickOffer(short)` picks the smallest cash product that covers it and one small
  "Buy now 🥭 18" button appears (`#buyNow`); it calls `TycoonShop.quickBuy(shortNow, "<pad> Lv N", done)` (a
  function, because cash keeps going into the pad while the card is open), and `done` buys the pad once the cash
  lands (only if it is still the same level and still there). With no offer that covers it, "Get cash" opens the
  shop's cash part. Passes:
  - x2: double sales.
  - auto: Auto-Collect (money banks itself, finished piles fly to you, and customers tip 60%).
  - speed: ×1.5 helpers and machines, half as much slacking, and trees grow back ×1.5 as fast.
  - storage: twice the stack and pile caps, and +20% on sales.
  - offline: 100% for 6 h.
  - tool: Golden Axe (the whole crew chops ×2, and every 4th tree is golden: logs worth double).
  - mega: Mega Profits, another ×2 on sales (×4 with x2).
  - crew1, crew2, crew3: Extra Hands, one more of every helper kind that has several, and +20% on sales, each. The
    extra lumberjacks only cut the best wood: more old, cheap wood on the shelf makes customers spend less.

  Unknown perk keys are ignored.

  `core.setPerks(TycoonShop.perksNow('heartwood'))` runs before offline earnings. **Hooks** (at the top of
  `core.js`): `window.Heartwood = { core, world, save, setPerks, addBoost, cashFor, grant, redeem, skipTime, … }`,
  and `tycoon:ready` fires on document with `{game:'heartwood', core}` once the save is loaded. `grant` never counts
  toward Legacy.

- **Today's jobs.** `js/jobs.js`, on the shared `../tycoon-jobs.js`, saved in `jobs`. Three small jobs a day out of
  14 in three groups: the axe (fell trees, a named wood, some of each wood, many inside a minute), hauling (logs, a
  named wood's logs, full stacks, planks for the workshop) and the camp (serve customers and sell pieces from your
  own arms, a tree in every area against the clock). They begin after 20 minutes of a new game.
  - `ev.push` in `core.js` also hands every event to `core.jobs.hear`, and only events of the player count (helpers
    have a number in `by` or `who`, the player is -1). Nothing counts while away.
  - A job is sized to about two and a half minutes of the player's own axe, stack and boots, so it stays that long
    later on; a wood the axe is far too weak for is never asked for.
  - Each job gives three minutes of x2 (`addBoost('job', …)`) and all three 3% of the next Legacy, at least 1, as
    seeds to spend (Legacy itself is not touched).
  - On the page: the second line of the goal box when it is about a job (`#jobLn`; a drag that starts on it still
    walks), a card (`#jobs`, key J) and a row in Settings.
- **Rewarded ads.** `TycoonAds.attach({game:'heartwood', core, toast})` runs after the shop attaches. There is one
  bright button marked AD, with `data-no-ad-refresh` and `data-ad-left`, under the top-right buttons (`#hAds`): "2x
  for 3 min" (`data-tycoon-ad="boost"`). ("Free cash" went in December 2026: two minutes of income, for watching an
  ad, was neither free nor worth it.) The welcome card's "Watch ad: +25%" (`#wAd`, always after "Collect" and
  smaller) shows only when `TycoonAds.ready('away')`, grants a quarter of the away amount (`TycoonAds.AWAY`) through
  `core.grant(amount, 'ad')` and hides. On `tycoon:ad` with `playing`, the game pauses (no steps), mutes and drops
  input. The keyboard is ignored while `TycoonAds.isOpen()`. A letter with Cmd or Ctrl is left to the
  browser, and Cmd lets go of every held key (`T.combo`, `T.cmdKey` in `tycoon.js`).
- **Tests.** `node e63334287a3deaa3/heartwood/test.js` runs 150 tests. They cover:
  - over the river (the way there, seeds, which planting brings a new kind, chopping, every level of the log run,
    time away, a new camp, broken saves) and choosing the next big order (the four sorts, late ones, friends and
    signs);
  - pads that never take money by themselves, small change bought by standing still, pads off the walking lines,
    brushing past a pile, the two hints, the star and the door, the Makers' House (prices, one maker a floor, what
    each does and does not do, saves, a new camp), and on the page the question before a new camp and the order of
    Collect and the ad;
  - the treehouse (when pieces come, the six jobs and how long each takes, what goes in, paint, pieces begun the old
    way, own wood, the raise, new camps, saves, every spot reachable, the zip line), the river boat (when it comes,
    what a wish asks for, the trip, time away, presents clear of pads and paths, a new camp, saves), the camp badges
    (your own hands only, paid once, new camps, old and broken saves, which one the goal box names), when the goal
    box speaks of a new camp, where the coins start, the helpers' own places at the stall, the one-time new-camp
    banner, the two-line box and the shop's words;
  - the map, walking, chopping, stations, caps and pads;
  - every helper bought on its pad;
  - slacking, waking and the burst, coffee and Faster Crews, the foreman, and no slacking offline or in skipTime;
  - customers arriving, the line, Bigger sign and Advertising, serving one at a time, pausing, the shelf, Serving
    speed, and the cashier;
  - the woods: value steps, hits, saw time, `spOf`, the cherry and golden pads, and customers asking for and paying
    for a wood;
  - the far lands (Frost Ridge, Ember Canyon and starwood open in order, new trees only at the end of the list),
    best wood first (a dearer piece pushes into a full pile and is cut and shelved first, lumberjacks move to the
    newest grove, most customers ask for the newest wood, the newest wood takes most of the sales), and helpers
    never standing inside a building;
  - away earnings (with a cashier and before one, the 3 h cap), saves including the line and the helpers' loads, old
    and junk saves, determinism, passes (Mega Profits ×2 and ×4 with x2, unknown perks harmless), helper caps
    (normal max, +1 per Extra Hands, single posts stay one, never taken away), hooks, and Legacy (points, seeds,
    every upgrade's price and effect, Head start and Old friends, a second camp reaching the forest in well under
    half the time, and saves from before seeds);
  - today's jobs (`../tycoon-jobs-test.js`, with a bot that does every job by hand);
  - a 100-minute pacing bot. It prints first money, first pad, first helper, each area, each wood, every hire with
    the gaps between them, and each hire's cost in seconds of income, and checks that hires come more slowly later
    on, that the forest, workshop and hills come inside 9, 16 and 30 minutes, redwood inside about an hour and Frost
    Ridge inside 100 minutes with no Legacy at all.

**Less work a frame, and interruptions (24 December 2026).** `placeBuy`, `placeHint` and `placeBox` measure four times a
second and at once when a button or the goal changes, not on every frame. A page that goes out of sight lets go of the
thumb. Lost graphics: `T.watchGL` (`_docs/site/tycoon.md`). Loading another save or starting over forgets that the last
game had been asked about a new camp (`campT`, `campHush`). Full screen is hidden where the browser has none (an iPhone).
The small buttons take a tap a little outside their edge.
