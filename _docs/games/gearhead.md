# Idle Garage Tycoon

`e63334287a3deaa3/gearhead/` · [All notes](../../README.md)

Idle Garage Tycoon (formerly Gearhead; **preview, admin page only** until payments are open to everyone:
`../tycoon-gate.js`, the first script in its `<head>`, sends anyone without the `tycoons:preview` flag, which the
admin page's "Idle Garage Tycoon (preview)" button sets, to the Back Room; while it is a preview it has no Back Room
card, phone row, typed address or What's new entry, and their texts wait in `tycoon-launch.md`), a bright,
candy-coloured third-person 3D garage tycoon built for a fast, happy start: start with a rusty one-bay garage and
one old hatchback (the Kettle) on Maple Street and build it up pad by pad into a hypercar dealership, a collector
gallery and a second district on the coast, Harbor Row (three.js: the site's r187 build
`/lib/three/r187/three.min.js` with its r128 layer, then `../autores.js`, then `../tycoon.js`, `../wallet.js`,
`../tycoon-shop.js` and `../tycoon-ads.js`; no Firebase, no rooms, no banner ads, only rewarded ads the player
chooses to watch; `stats.js` counts play time under `gearhead`).

**Cars**: every car is made by `../carkit.js` (`M.car` in `js/models.js`; `SHAPE` there picks the ready body for
each kind of car, while length, width, axles and wheel size still come from the `B` table, which parking and driving
use). Shapes are kept per car, colour and look, customers' cars and phones get the lighter version (`M.lowCars`),
and the game sets `MK.linear = false` because it writes its colours straight to the screen. Which car a customer
drives is looks only (`pickModel` in `js/core.js`): half bring one of the best cars the reputation level draws, half any
ordinary car up to that, never a collector's, barn or founder's car. Before, the top level sent only three wedges. From
level 4 each kind comes in four of the ten colours (`pickColour`), so a long visit keeps about 60 shapes at most.

- **Files.**
  - `index.html`: markup, styles, HUD, panels and touch controls.
  - `es.js`: its Spanish, through `BackRoomLang.add`.
  - `test.js`: `node e63334287a3deaa3/gearhead/test.js`, 218 tests of the economy and saving with no browser (about
    a minute), including the town itself (the real `world.js`: every place can be reached as it opens, the arrow's
    ways, the camera, the low walls), the old barn (its rules, and that every shape, part and word of its cars is
    there), today's jobs, the next step (`core.aim`), the box up top, contracts, the music's note lists, the words
    and their Spanish, two tabs on one save, Load code, the helper caps, what every pass adds at every stage, the
    cash packs, the divisions, Motor Valley, the Grand Cups, the Founder bonus, old saves, and a pacing bot; add
    `--pace` to print its timeline and each helper's purchase time and price.
  - Plain scripts in `js/`, loaded in this order:
    - `data.js`: every number and list. 7 rarities, 30 cars, 10 jobs, 41 pads, 12 divisions (`DIVISIONS`), 8 kinds
      of helper (`STAFF`, with training costs), `TRAIN`, `PAYROLL`, `BARN` and `WRECKS` (the old barn), `STAGE_PAY`,
      `CHANGE`, `CASHIER`, `DETAIL`, `SLACK`, `FOREMAN`, `OFFLINE`, upgrades, restoration stages, customization, 2
      races, contracts, 9 Founder upgrades (with `LEGACY`, `FOUND_POW` and `FOUND_MIN` for the Founder bonus), `CUP`
      (the Grand Cups), `PERK` (what each pass adds to sales), 65 objectives with rewards (after `aurora` the long way
      to the end of the game: late buildings and things you count, `k` and `n`, `core.objCount`; they pay `OBJ_LATE`
      seconds of income, the counted ones with no least amount, because some are won in the first minutes of a new
      company; one done early goes by without a word, and no car goal may ask for more than the 29 cars
      there are without a pass; `opt`: only a suggestion,
      dropped once the one after it is done; `ready`: what the founding goal says while the gold button shows),
      `OBJ_END` (four that never run out, for after the list: every 4 Grand Cups, 50 gifts, 10 contracts and 5
      races, each paid like a late one. `core.objective` shows the nearest and keeps it until it, or another, is done;
      then the nearest of the others, so one you never play for doesn't stand there for good. Nothing about them is
      saved: the next number is worked out from the counts when the game opens. Until 25 December 2026 the list ended
      with six of these as fixed numbers, "Open 600 gifts" stood for 13 visits, and after day 19 there was no goal.
      `OBJ_WAS`, 71, is how long the list was then: `sanitize` keeps numbers up to it, so old saves don't change),
      `CAR_STEPS`, `CAR_BONUS` and `TRADE` (what a car of your own adds, what a sold one brings),
      `WORTH`/`BACK`/`PLANS` (when a new company is worth it, how a big building or Cup you can pay for within `FIRST`
      seconds goes before it, `core.foundFirst`: the gold button and its banner wait ten minutes at most and the card
      says so, how long it takes to catch up, the half-price
      buildings), `CON_GROUP`/`CON_PAY`/`CON_REST`/`CON_SERVE` (contracts), `OBJ_SECS`, `ACH_FP`, 22 achievements,
      and the rush settings `COMBO`, `LUCKY` and `GIFT`. Adding a car or pad needs no other change; a new pad also
      wants a place in `world.js`'s `PADPOS`.
    - `../tycoon-jobs.js` and `jobs.js`: today's jobs, below.
    - `barn.js`: the rules of the old barn, below (no DOM; `core.barn`).
    - `core.js`: the whole business as plain JavaScript, node-loadable, with no three.js
      (`GH.makeCore(saved, {now, random})`).
    - `models.js`: toon materials, low-poly cars built from a side profile per body type, rounded toy people (a
      tapered shirt with shoulders and a collar, hips and a belt in the trouser colour, arms and legs, mitten hands,
      trainers with pale soles, a round head sitting right on the collar with eyes that have whites, eyebrows, a
      nose, a smile and pink cheeks; skin, shirts and hats glow a touch so faces stay warm in the toon shade; the
      pivots stay at hips 0.74, torso 1.07, shoulders 1.36 and neck 1.62, so every pose still fits; the player also
      has a cap badge, a tee pocket and a tool pouch; and hair, a cap or a hard hat; buyers and visitors get random
      hair; each helper has its own look: the cashier's green cap, the valet's red vest, the detailer's pink cap and
      yellow rag, the foreman's hard hat, hi-vis vest and clipboard), slacking poses (`M.posePerson`: sit, nap,
      phone, coffee, lean), props and canvas labels. `M.animatePerson` walks them with an eased stride, a bob, a
      lean into the step, a shoulder twist, idle breathing and looking around, and a two-handed work pose.
      `M.bake(root)` merges a model's plain toon parts into one vertex-coloured mesh (other materials merge per
      material; parts that do and don't receive shadows stay apart), which is what keeps a busy lot near 450 draw
      calls: a person is one mesh (see Look), a car up close about 14, and the town's static scenery is baked once. Mark a mesh `userData.keep` to leave it out.
    - `lot.js`: what stands on the open ground of the lot, which used to be bare paving from the first day to the last.
      `LAWNS` with kerbs lie wherever no car drives, and the paving left between them is the way to walk. On them stand
      trees, hedges, flower beds, benches and picnic tables, and by the old garage tires, drums and pallets. `PLOTS`
      are the buildings still to come: bare earth, four stakes, a rope and a board with the pad's name, so a new player
      sees what the lot will be. `lot.sync` (from `W.sync`) takes a plot away when its building comes, and lays a
      floor (`FLOORS`, the size of its walls) in a building that stands on a lawn. `CREST` is the company's badge, painted
      on the asphalt in front of bay 1: a gear with the company's number between two wings. The first company has
      none, the second starts with three short pairs of feathers and each one after adds a pair. At ten pairs they turn
      gold one at a time, then ice blue; it is read from `S.cycleN`, so old saves get theirs at once. All of it is looks:
      nothing is saved or pays. It costs about 9 draw calls. If you move a pad, a gift spot, a bay or a building, run `test.js`: it checks
      that nothing in `lot.js` stands in the way. The flat sheets lie by depth offset, over the paving and under `M.blob`.
    - `world.js`: the town. It has the lot, roads, the garage rebuilt at each stage, a building per pad with its
      colliders, the Ridge Circuit oval, sea, houses (gable roofs) and trees, and Motor Valley, a second district
      south-west of the main road (x < -110, z > 84) with its arch, toll road and six big buildings. The garage lot
      is painted by one canvas plane (`lotPaint`: an asphalt forecourt, hatched and numbered bay boxes, lane arrows,
      a parking court with bay lines), so the working area reads as a real forecourt instead of bare tiles. Every
      solid thing is a box or a circle with a height (`h`); `glass` and tree crowns only matter to the camera, and
      `low` boxes (the lot's back fence and the hedges) can be jumped over (the `over` of `W.collide`). `W.camPlace`
      puts the camera behind the player clear of all of them, `W.camIn` says whether something solid is between two
      points. Three things to know before moving anything: the lot's back fence has a gateway (`L.BACKGATE`) to the
      works and the headquarters; the Cliffside estate stands on a round rock (`L.CLIFF`) at the end of Harbor Row's
      road, with its pad in front of the lift that goes up to the house; and hills (`W.hills`) stay outside the
      ground you can reach. `test.js` builds the whole town pad by pad and walks to every pad, helper, wreck, job
      and gift at each step, so a place nobody can reach fails there. It also draws the neon pads with bouncing
      price cards, beams and arrows, bunting, balloons, the coin pile and price tag on the register, gift boxes, the
      chevron trail, sparkles, confetti, and the bouncy pop-in of new buildings. `W.leaves()` lists every tree's round
      top (make trees with `potted()`, not `M.tree`), which `W.camPlace` keeps the camera out of and away from.
    - `way.js` (`GH.Way`): the way the arrow and the chevrons follow. A 1 m map of what `W.collide` says (one for
      walking, one for a car, which prefers roads and in a race hardly leaves them) and A* over it, a few
      milliseconds a frame at most, again only when the place moves, the town changes or you leave the way;
      `way.go(x, z, to, car, dt)` gives the corners left, the length and the next corner to point at.
    - `cars.js`: arcade car physics with grip, handbrake drift, body roll and gears. Customer cars drive in, wait,
      get worked on and leave, give way to your parked car and carry a gold LUCKY tag when lucky. It also runs every
      helper on the lot (mechanics, cashier, valet, detailer, restorers, salespeople, foreman, factory workers),
      buyers and visitors, and their slacking: `life.helperAt(key)` gives where a helper stands by its core key
      (`mechanic:0`). People speed up and slow down instead of snapping to a walk, turn smoothly, and pop in and
      shrink out rather than appearing and vanishing.
    - `race.js`: checkpoint time trials with a countdown, gates and a ghost of your best lap.
    - `audio.js`: engine, sound effects (including a coin that rises in pitch with the combo, a fanfare, gift and
      lucky jingles) and the music, all made in code: three short loops written as note lists (`A.LOOPS`), two that
      take turns in the garage and a quicker one while you drive (`A.drive`), changing over only on a bar line. It all goes through the shared mixer
      (`T.mix`, `_docs/site/tycoon.md`).
    - `looks.js`: the 14 looks (5 outfits, 5 pets, 4 garage colours), the items of `../shop/catalog/gearhead.js`,
      not on sale yet. Ridge Finisher Garage means "finished the Ridge Circuit", so it is in no drop (`hid`) and
      shows only to a player who had earned it. Fetched only for a player who may see them (Looks under Tycoon
      perks). `M.person(kind, seed, look)`, `M.pet`, `W.setTheme` and `Gearhead.setLooks` draw them.
    - `wrecks.js` (`GH.Wrecks`, loaded before `models.js`): the six barn cars, their engines and the junk on them,
      all on `../carkit.js` and `../modelkit.js`. `CARS[id]` is a car's size and how it is made, `parts(id, looks)`
      its shapes apart (paint, second color, trim, seat, glass, lamps), `shape` the whole car in one,
      `pieces(id, 'engine' | 'bed' | 'wheels')` what goes on by hand, in order, with what each needs first, and
      `junk(id)` what lies on it.
    - `barnview.js` (`GH.BarnView`): inside the barn, a scene of its own that is drawn instead of the town while it
      is open (`frame` in `game.js`), with one small maker for each kind of work (`Clear`, `Rub`, `Paint`, `Dents`,
      `Fit`, `Seat`). Mud, rust, bare metal, primer and paint are one material that goes from one look to the next
      where a small 3D mask (`car.mask`, 7 cm cells) has been rubbed. `probe()` tells a test where things are on the
      screen.
    - `game.js`: player, driving, camera, actions, HUD, the rush effects, panels, saving and the frame loop. On a
      computer the mouse is captured (pointer lock) once you click the view, so moving the mouse looks around
      without dragging; holding Tab frees the cursor for buttons and clicking slackers, and letting go captures it
      again (`stepMouseLock`, `lockMouse`, `freeMouse`). Menus, the shop and ads free it while they're open and it's
      captured again when they close; Esc (the browser's own rule) leaves it free until the next click on the view,
      and a small `#mHint` says "Click to look around" for eight seconds at first and four after that (never when
      the browser won't capture the mouse; dragging looks around then). Touch screens keep drag-to-look. On foot the
      camera never sits in or behind anything solid (`world.camPlace`: it looks from higher up when a wall is close
      behind you, over the wall if that is enough, and pulls in only as far as it must; fast in, slow out; where a
      building is still in front of you, a flat blue outline of you shows through it, `M.ghost` on the player and
      `M.solid` on every building) and the player eases into a run and squashes on landing; screen shake is
      trauma-based (the amount squared, summed sines) and Settings can turn it off. On a phone held sideways
      (landscape, 500 px and less) the goal box, race clock, messages and speedometer all keep to the edges, clear of
      you and the car in the middle; the next building (`#gNext`) then shows only when you can pay for it.
- **Look.**
  - The renderer has no sRGB output and no tone mapping, so the colours in the code reach the screen as written.
    Both had washed the palette out to pastel.
  - Most surfaces use `MeshToonMaterial` with a 3-step gradient (`M.toon`/`M.std`). Metal, glass and car paint stay
    standard materials, with a little emissive so paint pops.
  - Lighting is a warm sun plus a sky/ground hemisphere. The ground half is a rose (`0xe6c2d2`), the light off sunlit
    paving: with grass green there, shaded yellow walls and white ceilings went a muddy olive. The sky runs deep blue
    to cyan to a warm horizon.
  - Everything touches the ground (25 December 2026). `M.blob` is the soft plum shadow under people and cars (`long`: the
    shape of a car). Lot paint, roads and floors lie over the height it is drawn at, so its depth counts as 25 cm nearer
    (`nearer`); without that it is hidden and cars float. `M.skirt` is the same shade along the foot of walls, one mesh
    per building and one for all the houses. `M.bake(root, true)` (buildings and scenery) uses `footShade`, which
    darkens walls towards the ground in the shader. Your shadow stays on the ground when you jump.
  - The business's own buildings: `walls()` puts up the walls and `dress()` gives each a stone foot, a band along the top, posts
    and framed windows, in a paler shade of its own colour; `roofPlane()` makes a flat roof with a raised edge and vents. Give
    `walls` the sides to leave out (`'s'`, `'ew'`) rather than removing walls afterwards: their trim would stay behind.
  - A person is one draw (`whole` in `models.js`). The torso, head and limbs in `userData.parts` are posed as ever, but they are
    bones: the shapes under them are folded into one skinned mesh at the end of `M.person`, with each part's colour and glow
    painted on its points, so everything a person wears must be added before that. Anything added later (cup, phone) hangs from a
    limb's `children[0]`. People who look alike share the shape. Take one away with `M.drop`, never just `remove`, or its shape
    and bones stay on the graphics card. In the late game this took the busiest view from about 1,000 draw calls to 450.
  - Houses (`house()` in `world.js`) get their depth from parts that stand out from the wall or sit in it: stone foot, corner
    boards, eaves, gable boards, framed windows with sills and shutters, a door with a step and a small roof. Mark parts too
    small to need a shadow of their own `userData.fine`; `M.bake` keeps them in one mesh that throws none, so all the houses
    together are still a handful of draw calls. Their doorsteps are in `W.floors`. A tree's top is one shape with its shades of green painted
    on (`crown`); if you make it bigger, make its ball in `crowns` bigger too, or the camera goes through the leaves.
    Trees you can walk up to have a fuller top, `M.tree` in `models.js`: eleven lumpy clumps (`ROUND`), dark ones in a
    ring underneath, lighter ones above and a bright cap, or four zigzag skirts for a pine (`skirt`), in the colours of
    `LEAF3`. `clumps()` makes the leaf clumps and leaves out the faces buried inside a neighbouring one. The bushes in
    the flower beds (`M.bush`) use it too. Hedges are `M.hedge(w, d, h, step)`: rings of points with an uneven skin, each
    face painted in one of the same three greens; `step` is the gap between rings (wider on low quality). Only the looks:
    what you bump into and jump over is still the plain low box in `boxes`. The instanced trees within `NEAR`
    metres of a lot wear the same top (`M.treeTop`) on medium and high; the far ones, and all of them on low, keep the
    plain shape: 80 triangles for 653 on a round tree, 48 for 112 on a pine. `LEAF3` and the colours given to `round3` should stay the same.
  - Paint and roads are worked out per screen dot, so they are sharp at any distance (`M.paint`, `M.road` in `models.js`).
    The lot's sheet (`lotPaint` in `world.js`) is drawn as masks, not colours: red is white paint, green yellow paint, both
    together the dark of a hazard stripe, blue the asphalt (a little less blue is an oil stain). Draw new paint with
    `put('lighter', WHITE)` or `YELLOW`.
  - Shadows: the sun's shadow map covers 48 m each way, 24 m ahead of the camera, and moves in whole dots (`sunOver`), or
    shadow edges crawl as you walk. `M.toon` does not ask it about faces turned away from the sun: that made stripes.
  - Floors: `slab(g, w, d, y, ...)` takes the height of its TOP and lists it in `W.floors`. `W.floorAt(x, z)` is the
    height you stand at (0 outside), `W.stand(o, x, z, dt)` the same eased over a step. People, customers' cars, your
    car and the cars on show all use it, so a new floor made with `slab` needs nothing else.
  - The lot is peach tiles with a plum asphalt forecourt and parking court painted over the garage's working area.
    Roads are plum with yellow dashes. Both use `polygonOffset`, so they never flicker into the grass beneath on a
    coarse depth buffer. Buildings, houses, trees (some pink blossom), signs and cars use a saturated candy palette.
- **Play.**
  - You walk a blocky character (WASD, Shift run, Space jump, E use, drag to look). A letter with Cmd or Ctrl is
    left to the browser, and Cmd lets go of every held key (`T.combo`, `T.cmdKey`), here and in the barn.
    WASD keep their places on other keyboards (`T.letter`); a new letter key goes in `LETTERS` in `game.js`.
  - Hold E at a bay with a customer car to do the job; the money goes straight to cash. Staff takings go to the cash
    register, which you walk onto to collect.
  - Pads glow on the lot with a price card and a beam: green with a bouncing arrow when you can afford them, orange
    with a savings bar when you can't, purple when locked. Walking onto one buys it, or if you wait on it, it buys
    when the cash comes in (`padArm` in `game.js`: only a pad you walked onto yourself, once per step on, never
    behind the shop). Big buildings ask first, and Settings can switch to press-E-to-buy.
  - Stages: backyard garage, painted garage with a sign, expanded service center (4 then 6 bays), restoration bay,
    showroom, customization studio, outdoor lot, lounge, glass luxury showroom, collector gallery, fountain plaza,
    Harbor Row (the gate arm on the coast road opens), Ridge Circuit grandstand, parts works, headquarters, hypercar
    pavilion, car elevator tower, cliffside estate, private marina, then Motor Valley: the valley and its toll road,
    design studio, engine plant, wind tunnel, motor museum, gigaplant and, last, the Grand Arena (stands with a
    crowd, a gate with two towers and a gold cup over the sign).
  - **Grand Cups** (`D.CUP`), the goal that never runs out: once the Grand Arena stands, its pad sells the next cup:
    four that lead up (`first`), then 500ac x 1.1 a cup, about one a visit (until `D.BAL` 5 it was 11.2ac x 1.4, six
    in one visit; a company begun under those prices keeps whichever is lower, `was` and `S.midRun` 3). Each has a
    name and a colour (`D.CUPS`, twelve, then again as II, III). Each adds 20% to all income for good and is kept when
    you found a new company (`S.cups`); the arena's board and trophies count them. Until 25 December 2026 a cup added
    10% and cost 1.18 times the last: the bot below won 11 in 20 days, with every other visit empty; now 16 to 18 in 20 days
    and 60 in 42, and never more than three visits in a row without one or a new building. With the gallery's spots
    filled (see Collection book) it is the first cup on day 11 instead of 13, 27 in 19 days and 66 in 42.
  - Departments:
    - Service: bays and jobs.
    - Restoration: 5 stages, each buys its parts when it starts. Keep the car or send it to the showroom. Do every
      stage yourself, start to finish, and it sells for more than one the crew restored (`h` on the car): twice its
      plain list price from the very first one (`D.TRADE.handList`), up to ten times as much once the business is
      big (`D.TRADE.hand`); the page shows both prices (`core.handPrice`). The first one of a dear car can be
      restored for half its collector's price and is always yours to keep.
    - Dealership: buy stock at 86% of list. Only models you own yourself are traded (`core.trade`). A sale brings
      the list price or `D.TRADE.secs` seconds of what the shop earns, whichever is more (`core.salePrice`,
      `core.shopRate`), and what stock and wrecks cost grows with it (`core.listNow`), so the dealership stays about
      an eighth of the income from the first day to the last instead of fading to nothing by day 6. Buyers walk up
      to cars on display; walk up and press E, or let salespeople close.
    - Customization: paint (12 colours), 4 finishes, 6 wheels, tint, stripes and spoiler. Engine, brakes and tires
      change how a car drives, each set per car.
    - Collection book: every car with its rarity, stats and how to get it. Your own cars are never shop stock.
      **Every different car you own adds 5% to everything you earn, for good** (`D.CAR_BONUS`, `core.carMult`, part
      of `payMult` and `saleMult`), new companies included, and one parked in the gallery adds more on top (see
      `D.RARITY`'s `show`). The box at the top says what the collection adds now and
      which car is next, with its price, a bar and how long it takes (`core.nextCar`). From the Regent on, the first
      one of a car has a collector's price (`own`, `core.carPrice`), about 3 to 15 minutes of income at the stage it
      appears, and comes with a building (`pad`, `core.carOpen`); a later company, which earns more by then, pays
      four minutes of its income instead when that is more, fixed the moment the building opens (`D.CAR_MIN`,
      `S.carP`; boosts and passes don't raise it); another of the same costs the ordinary price. You can't sell the
      last one of a kind.
    - Contracts: up to 3 at a time, one of each group (`D.CON_GROUP`): the garage (service cars), the dealership
      (restore, sell, customize), and racing or the collection. So there is never more than one race or collection
      contract on offer or taken, and the garage's own always moves. After one is done the next offers take
      `D.CON_REST` (300 s, saved in `contracts.rest`), and a service contract pays half of what it did
      (`D.CON_PAY`): without the two the first hour ran up to 29% faster than before the rule. A service contract
      asks for more cars the busier the shop is (`D.CON_SERVE`, `core.contractGoal`; the number is fixed when you
      take it, `g`), and a collection one for one car more than you have.
    - Divisions (`D.DIVISIONS`): twelve of the big buildings pay by the second into the register, each
      `pad price / pay seconds` (Ridge Circuit tickets 300 s, Licensing at the headquarters 100 s, Tower tours 2,500
      s, Estate events 8,000 s, Yacht charters 18,000 s, then Motor Valley's seven from 50,000 s to 14 million s),
      times the Brand licensing upgrade, the sales multipliers and the Founder bonus (`core.divisionRate`). Each one
      earns more than all the older ones together, so the newest building is most of your income and the ones before
      it become small change; the Business panel shows it (see below).
    - Races. The prize is the course's own (`prize`, scaled by reputation level) or `secs` seconds of what the
      business makes now (`core.liveRate`, the measure gift boxes use), whichever is more, times 0.5/1/1.5/2.5 by
      medal, x3 the first time and x2 on the Town Sprint once the grandstand stands. A gold lap is worth about half
      a minute of income.
    - **Cars you win** (`D.CAR_STEPS`): owning 3, 6 and 9 different cars each wins one (Vela, Sovereign, Vortexa;
      the next dearer one if you own it, its price in cash if you own them all), on the way to the 12 for the Aurora
      Zero. `S.steps` counts them. A save already past a step gets it on load, and one past their places in the list
      has the next as its goal before the 12 (`core.objective`, `core.stepCar`).
  - Cars: Kettle, Sprig, Haulwell, Meridian, Zest, Ridgeback, Vela, Brawler (gold on the Town Sprint), Mudlark,
    Regent, Sovereign, Halcyon (gold on the Ridge Circuit), Vortexa, Apex Nova, Aurora Zero (own 12 cars and found a
    company once), the six of the old barn, eight late ones that come with the last buildings (Duchess with the
    tower, Longfellow the limousine with the estate, Barnacle the boat car, Thunderfoot the monster truck, Firebrand
    the hot rod, Comet the rocket car, Slipstream the racing car and the Golden Kettle; `late: true`: never a
    customer's, never a prize, never a wreck), and the Founder 01 (a look, see the shop). Names and shapes are
    invented; there are
    no real brands.
- **The rush.**
  - **Combo** (`D.COMBO`): each car you finish yourself within 9 s of the last adds x0.1 to its pay, up to x2.0. A
    chip with a draining bar shows it, and a banner appears at x1.5 and x2.0. Staff work never combos. The objective
    is separate (`core.combo.row`): 3 cars in a row by yourself, each within 25 s of the last, and it passes by
    itself once a mechanic holds every bay.
  - **Work by hand** (`D.HAND`, December 2026). Beside a shop that earns a trillion a second your own repairs used to
    be worth nothing from day 4 on, so everything you do yourself has a floor that is a share of the current income.
    Repairs: a fifth of what the shop earns in the seconds you worked, times the combo. Restoring a whole car takes at
    least 15 s with any tools (`car`), pays two fifths of what the shop earns meanwhile (`carShare`; without it fewer
    cars made somebody who restores half a day slower than before) and pays three minutes of income on
    the spot; that prize grows back in about 3 hours, away or not (`S.handW`). Contracts: 16 to 50 s of income more for your own part (`a.m`; races count whole). The
    crew steps back from the bay you stand at, also when a mechanic is hired for it, and comes back after 8 s without
    work. This money is `'hand'` in `earn`: it stays out of the averages it is sized by. Measured in ten minutes from
    saves of days 2 to 14, against somebody who only watches: repairs x1.2 to x1.3, restoring x1.3 to x2.0, contracts
    x1.4 to x2.2 (before: x1.00, x1.00, x1.2). With somebody who works like that all the time the Grand Arena stands on day
    9.4 (9.4 to 9.6, six seeds; 10.3 before); with somebody who only does the bays without a mechanic on day 10.0 (10.2).
  - **Lucky customer** (`D.LUCKY`): every 70–130 s of play the next customer is a golden car with a LUCKY tag and
    sparkles. It pays 4x plus a tip of 20 s of what the business earns now (`core.liveRate`, at least $50; the tip
    is its own income source, `tip`), and triples the reputation.
    The LUCKY and VIP signs come from `M.sign`, which draws each once and shares it. Don't use `M.label` for
    anything that comes and goes: every call makes a new picture on the graphics card that nothing frees.
  - **Gift box** (`D.GIFT`): after your 3rd car, a box drops on the lot every 45–90 s at one of 8 spots (`L.GIFTS`).
    It stays for 40 s and pays 25 s of what the business earns now (`core.liveRate`, at least $25) when you walk
    into it (`core.openGift`). Neither is sized by lifetime earnings any more, so a new company does not open on a
    windfall from the old one, and founding clears a box left on the lot.
  - When the current objective is to grab a gift box, serve a lucky customer or wake a helper and there is none, one
    turns up within `D.GIFT.goal` (3) seconds, and again if it is missed; the gift box drops in front of the bays
    then (`D.GIFT.near`).
  - None of the three runs while you are away.
  - **Every pay** gives a big "+$" pop, sparkles, coins that fly into the cash counter (which rolls up and pulses),
    a coin sound pitched by the combo, and a short vibration on phones (`navigator.vibrate`, touch only).
  - **New buildings** spring up with an elastic overshoot, confetti, sparkles, a fanfare and a little shake. Small
    pads never take the camera, so buying several in a row keeps your view; a big building gets a 2.4 s camera swoop
    and a "New building!" banner that names it and, for a division, what it earns a second.
  - **Level-ups** get a banner, confetti and a fanfare.
- **Helpers and slacking.**
  - Every helper is bought, never free. Pads hire the first of each: Hire a mechanic, Hire a cashier, Hire a second
    mechanic, Hire a valet, Hire a detailer and Hire a foreman; the Break room is a pad too. More come from the
    Staff panel (`H`, or the Staff button) as buildings open slots.
  - **Caps.** Each role has a normal max from the buildings (`core.staffBase(role)`), which is also
    `core.staffCap(role)`. A role at its cap shows "All hired" ("Max" once it is fully trained too), and `core.hire`
    refuses past it. Each Extra Hands pass (`crew1`–`crew3`, `core.crewExtra()`) puts one extra helper to work in
    every role the garage has opened, right away (`core.freeHands`; `core.staffCount` is everyone at work, and what
    the lot draws). While the shop is open to the player, one "Need more people?" row at the top of the Staff panel
    offers the next one (`TycoonShop.open('crew')`). Staff are never taken away: a save with more helpers than the
    cap keeps them, and they count as the pass's extra ones. Mechanics past the number of bays are assistants, each
    adding 25% to the bays' work (`core.mechAssist`), and every foreman counts.
  - Mechanics work bays. The cashier empties the register every 8 s. The valet brings the next car into a free bay
    at once (without one a bay stands empty 3 s between cars) and runs to it. The detailer polishes each finished
    car for 30% more, into the register. Restorers can buy wrecks (up to 20% of cash) and finish them for the
    showroom by themselves (auto-restore, on by default). The foreman wakes slackers, and buys the cheapest upgrade
    or training from **a pot of his own** (`S.auto.pot`, `D.FOREMAN`): 15, 30 or 50% of what the crew and the
    machines put in the register goes into it (`foreCut` in `earn`), here and away, until it holds the price of what
    he is saving for, which the Staff panel names. Your cash, and all you earn with your own hands, he never
    touches. He asks once, when he is hired, how much (`foremanAsk` in `game.js`, `core.foreAsk`, `core.foreAnswer`,
    `S.auto.asked`; shutting the question means nothing) and takes nothing before that. The answer goes with you to
    a new company, the pot does not; switching him off, or nothing left to buy, gives the pot back. Saves from
    before the question are asked once too, unless they had already changed his settings; an answer from before the
    pot keeps its place (little, some, a lot). Measured over ten seeds with the middle share: day 1 earns 81% of
    what it did when he spent a quarter of the cash in hand, and every building comes as soon as without him or
    sooner, because what he buys pays back; training, the headquarters and the Turbo Crew pass make both faster,
    like everyone else's work. While the shop is open (`core.hold`) nobody spends your cash, so a Buy now pack still
    covers what it is for. Each walks where they work.
  - Training (Staff panel, `core.train`): +12% speed a level, doubled at levels 10, 25 and 40 (the max).
  - The Staff panel says for every role, locked or not, what they do (`ROLE_DESC`), what they are doing now and what
    the next training level adds (`core.trainAdds`).
  - Slacking (`D.SLACK`, runtime only, never saved): every 60–120 s of play each helper may nap ("Zzz"), play on
    their phone or lean on a car for up to 20 s, and their work stops. The first one comes 40–55 s after the first
    hire. A bubble shows over them, or a pink arrow at the screen edge when they are out of view. Walking within 2.4
    m or tapping/clicking them wakes them: a pop, "Back to work! x2", a chime, a buzz on phones, and 8 s at double
    speed. The break room makes slacking 2.5x rarer and breaks at most 8 s (helpers near it sit on its bench, the
    rest have a coffee); the foreman wakes anyone after 4 s (less when trained); the Turbo Crew pass halves it.
    Nobody slacks while you are away or in `skipTime`.
  - Objectives walk through it (hire the cashier, wake a slacker, train a helper, build the break room...), and the
    "Full crew" and "Rise and shine" awards count it.
- **Easy start and the HUD.**
  - A glowing chevron trail on the ground and the arrow chip (`#guide`, inside the box, on the line it is about)
    lead to whatever the objective needs. The arrow only goes to a pad you can pay for (`padPlace`): when the rest
    of the money lies in the register it goes there (🪙), in the first minutes to a car you can fix (🔧;
    `fixBay`: the one you stand at, else one you began, else the nearest), and otherwise
    nowhere. For selling it goes to the buyer waiting at a car, not to the
    dealer desk (`sellPlace`).

    **The words and the arrow never name two different things**: when the objective is about a place, both do;
    otherwise `core.aim()` picks the pad for both, and the box's second line says why it is that one: "Costs $45K",
    "First: Waiting area, $650" (something on the way to the goal's pad has to stand first, the
    cheapest open one), "Needs reputation level 5. Meanwhile: ..." or, for goals with no pad, "Next: Glass luxury
    showroom, $900K". Those words stay the same while you save up; at the right end of the line are the few that change
    (`nextWords`: "$33K to go", "ready in 12 min" once a mechanic earns it without you, "empty the register", "step on its
    pad"). It was one sentence that changed its shape every few steps, and wrapped. The next build (`core.nextBuild`: the first you can pay for, else the
    cheapest open one, else the next that waits for a reputation level, else the next Grand Cup) is always named
    with its price, and while you save for it with the time that takes at the present income (`core.timeTo`). The
    arrow goes there once you can pay. A race is only a suggestion: it has the arrow while there is no pad you can
    pay for, and the list goes on without it. A goal that only asks you to try something (drive, train, a gift box, sell or
    restore a car …) goes by too, unpaid, once four pads from further down the list stand (`D.OBJ_GONE`, `outgrown` in
    `core.js`): until December 2026 somebody who never drove still had "Drive your old Kettle, +$100" on day 11. A goal done on a button and not in the town (the first upgrade, the
    Staff panel, the gold button) makes that button pulse (`.here`, `goalButton`). The arrow and the chevrons lead
    round walls, on foot and at the wheel (`js/way.js`), and the metres are the length of that way. A job of today
    has the arrow on foot too (`jobPlace`). With nowhere else to go it leads to a gift box and shows a 🎁, and
    after eight seconds without one to work for your own hands (`workPlace`): the golden car (⭐), a helper asleep while there
    is no foreman (💤), else the nearest bay (🔧); it used to point nowhere, for most of a late visit. A goal about the
    barn's crates has the arrow at the barn while crates wait.
  - Until the first job is paid, the tool rack's price board and beam stay down, so nothing stands in front of the
    first car.
  - The HUD is kept small so the next action is obvious:
    - Top left, one cash card: the cash, `+$/s` under it (`core.income()`: the last minute, with the saved average
      for the part this page has not seen yet, so a reload never shows $0/s; `core.rate`, the last 30 s, is only for
      sizing gifts and tips), and the reputation level and name with its bar (the name and bar hide on phones held
      sideways). The shop's "+" sits inside it.
    - Top centre, **one box with at most two lines** (`#obj`; `goalBox` and `secondLine` in `game.js`). The first is
      the goal. The second is whichever matters now: a job of today you are in the middle of (it moved in the last
      minute, or you are driving its parts), else the pad to save for, with a bar, once you can pay for it within a
      minute, else crates waiting in the old barn, else a job there is time for; with one of the last three there,
      the next build and its price stand in small print under the goal (`#gNext`), with a small arrow of its own
      (straight there, not round the walls) once you can pay for it (`nextAt`), when it turns green and says "Ready to
      buy: <pad>, <price>". The barn is never on two lines: while the goal itself is about it (`barn22`, `barn39`), the
      second line is the pad or the job. During a race only the arrow is
      left. The race clock, toasts and (on an upright phone) the prompt take their place from the box's measured
      height (`--boxb`, `--boxt`), so nothing covers it. A done objective ticks, flashes and flies its reward coins
      into the cash. After all 41 (and beside the last one) the pad line is "Next: <pad> 72%", or the next Grand
      Cup. Where the row on the right is long, the box moves to the free space beside it. Built, Cars and Crew
      counts are in the Business panel instead.
    - Top right, one row: the "2x for 3 min" ad, the 2x boost, the Shop gem, Business, Staff and Menu. Staff gets a
      dot when a hire is affordable or someone is slacking, Menu when a contract is waiting to be picked; the tab
      the dot is about has one too. Cars, Dealer, Contracts, Awards and Settings are panel tabs behind Menu.
    - Under the cash card, a gold "New company: x1.6 income" chip (`#found`; players never read "found", which
      children take for "discovered") appears once founding a new company is worth it (`core.foundInfo().worth`: the
      bonus would at least double, `D.WORTH`, or grow by half once this company has stopped, `D.STALL`); it glows deeper orange when the jump is x3 or
      more, opens the Founder tab, hides at the wheel, and a one-time "New company ready" banner announces it.
    - The Business panel has "Where the money comes from": one bar per department (Garage, Dealership, Collector
      gallery, Parts works, then each division) with its income a second and share (`core.incomeBy`, a slow
      average), the biggest marked "Biggest earner", anything under 1% marked "small change", and past the top five
      the small ones added up into one "11 older departments" line.
    - Panel tabs appear only once they mean something: Dealer once the showroom or stock exists, Restore and
      Customize once their buildings are up, Contracts after 5 serviced cars, Founder once a company is worth
      founding. Awards and Settings are small icon tabs at the end. On a computer the window is as tall on every tab
      (660 px, less on a short screen), and wide enough for every tab and the ✕ on one row in both languages.
    - At most 2 toasts at once, never the same text twice; staff "+$" pops only show near the player and with fewer
      than 5 on screen; sale toasts only for your own sales.
    - The leaderboard and Ranked switch from `stats.js` sit on the title card (`data-board-in="#title .mini"`), not
      in a corner during play.
- **Numbers** (in `data.js`).
  - Job pay = `pay x 1.25^(rep level-1) x pricing upgrade x (1+0.15 x Founder service level) x 2.5 for a VIP x combo
    (your own cars) x 2 with 2x Profits x 2 more with Mega Profits x boosts` (sales get the same two passes). Base
    pay runs from $15 for a 2 s wash to $9,000 for a 12 s hypercar job.
  - Customers arrive at `1/5 per second x 1.4 (sign) x 1.3 (parking) x 1.5 (Harbor Row) x ads upgrade x (1+0.12 x
    (rep level-1))`.
  - Pad costs run $15, $45, $100, $250, $400, $650, $1K ... $45K for the showroom, $220M for the hypercar pavilion,
    then $5B, $80B and $900B for the tower, estate and marina; Motor Valley runs $10T, $140T, then 2aa, 28aa, 720aa,
    72ab for the gigaplant and 5.6ac for the arena (dearer since the car collection adds to all income; the
    divisions pay the same as before). The late ones also ask for reputation 8 to 10, so owning every pass doesn't
    skip the garage itself (`old`, `oldNeed`, `mid` and `last` are what a company started before a change of prices
    keeps, see Saved data).
  - The Brand licensing upgrade (opens with the headquarters, $500M x 1.45 a level, 400 levels) adds 5% a level to
    every division. A performance kit from the parts works sells for $2M (`D.KIT_PRICE`), and visitors pay
    0.3% of a gallery car's price a second (`D.GALLERY_RATE`).
  - **Cars on show.** Visitors' money is small change (0.03% of all income on day 2, next to nothing by day 11), so
    the gallery's real worth is its bonus: each different collection car on show adds to **everything you earn** while
    it stands there, by rarity (`show` in `D.RARITY`): common and uncommon 1%, rare and epic 2%, legendary 3%, exotic
    4%, mythic 5% (`core.showBonus`, part of `core.carMult`, so of `payMult` and `saleMult`). A second one of the same
    car and the founder's car add nothing. 6 spots, 12 with the museum tower (`core.gallerySpots`). `core.showBest()`
    fills the spots with the best cars, one of each first, and never lowers the bonus; it is behind "Show my best cars"
    in the Cars panel and the E prompt inside the room, and the Cars tab gets a dot when it would add something. The
    room holds six stands (`L.GALLERY` in `world.js`, `W.galLight(n)` lights one lamp for each car); cars 7 to 12 are
    only in the panel. A new company takes the cars off show; one click puts them back.
  - Every helper is bought: the first mechanic, the cashier, the second mechanic, the valet, the detailer and the
    foreman with their pads ($100, $500, $900, $4.8K, $14K, $60K), the rest in the Staff panel at
    `base x g^n x 1.18^(helpers you have) x 2.6^(stage - 1)`, so each one costs more of your income than the last as
    the business grows. Training costs `train x 1.55^level`.
  - Upgrade cost is `c0 x g^(L-1)` with x1/x10/x25/x100/Next/Max buying (Tycoon.qty), doubling at levels 10, 25, 50,
    100, 200 and 400.
  - Reputation levels are at 0, 12, 50, 150, 400, 1k, 3k, 9k, 25k and 70k rep.
  - Measured with the scripted busy player in `test.js` (one bay at a time, cars take 2.5 s to drive in, walking
    takes time):

    | Milestone | Time |
    |---|---|
    | First pay | 4 s |
    | 2nd bay | 18 s |
    | First mechanic | 30 s |
    | Five pads | 60 s |
    | Cashier | 2.2 min |
    | Valet | 7 min |
    | Showroom | 12.5 min |
    | Foreman | 12.8 min |
    | Harbor Row | 25 min |
    | Headquarters | 41 min |
    | Hypercar pavilion | 47 min |
    | Car elevator tower | 1 h 52 m |

    That player buys no collection cars, so one company stalls about there (the estate takes 9 hours, the marina
    never comes). A bot that plays like a person, three visits of 12 minutes a day, that buys its next car when it
    can, does the barn's jobs, has the foreman on the middle share and founds when the game says so (at x2), over
    six seeds on 24 December 2026: the tower on day 0.4 to 1.2, the estate on day 1.2 to 1.4, Motor Valley day 3.1,
    engine plant 4.5, museum 6.3 to 6.5, gigaplant 8.4 to 8.6 and the arena on day 9.6 to 10.3, after 7 or 8
    foundings; it earns as much as before after 11 to 14 minutes of play in the second company, 14 to 26 in the
    third to eighth and 36 in the ninth. Never founding (two seeds): estate day 1.4, marina 3.3, Motor Valley 5.5,
    studio 8.2, engine plant 11.5 and the wind tunnel not within 14 days. With every pass bought after the first day
    the arena comes on day 3.3. What each pass is worth is in `shop/PRICING.md`; measure again after changing a
    cost, a division or a pass.

    The figures above are from before 25 December 2026, when the game began to suggest a new company to one that has
    stopped (`D.STALL`, below) and the cups changed. The same bot since then, two seeds: arena on day 11 (a day later,
    since it starts again sooner), 13 companies in 20 days instead of 9, all income x5,400 to x5,800 instead of x2,250, and visits
    with no new building or cup down from 13 to 5 of 60. It earns as much as before after 7 to 24 minutes of play in
    most companies and 36 in the slowest, so `D.BACK` still holds. With every pass: arena day 2.7, cups in a burst of
    up to 23 a visit at first, one or none a visit from day 13 on.

- **Founder Points** (prestige).
  - Points come from everything ever earned: `10 x (lifetime earnings / $1M)^0.2` in all (`D.FOUND_POW`), and
    founding gives what you don't have yet (`core.prestigeGain`): 10 at $1M (the least you can found with), 63 at
    $10B, 398 at $100T. Twice the points takes 32 times the money, so each company has to go further than the last,
    and founding over and over in a short company gains nothing.
  - **Founder bonus.** Every point ever earned (`S.fpAll`) adds 2% to all income for good (`D.LEGACY`,
    `core.legacyMult`, part of `payMult` and `saleMult`, so jobs, sales, the gallery, the parts works and divisions
    all get it). Spending points on Founder upgrades does not lower it.
  - **Awards** give a Founder Point each to spend (`D.ACH_FP`), for those won before there was one too, from the
    second company on (`S.achP` counts the paid ones). They add nothing to the income bonus: with it the Cliffside
    estate opened a third sooner.
  - Founding keeps the car collection and what it adds, the plans (a building you had in an earlier company costs
    half, `D.PLANS`, `S.plans`), Founder upgrades, achievements, Grand Cups, race times, ghosts and lifetime stats.
    It resets cash, buildings, staff, upgrades, stock, reputation and contracts, and clears the old company's gift
    box, combo and income averages.
  - This is what makes the early stages matter again: each company rebuilds the early garage faster and ends one or
    two buildings further on than the last. The "Start a new company" objective comes right after reputation 5, when
    the first one is due.
  - The Founder tab leads with a card: the points you would get, "All income x1.0 → x1.6", a line saying whether it
    is worth it yet (from x2, or from x1.5 once the next building is over two hours of income away: `D.STALL`,
    `core.stalled`, which holds on until that is built or half as far away, so the button does not come and go) and
    about how many minutes of play it takes until you earn as much as now (`D.BACK`, measured with the bot above: 15
    for the second company, 25 to 45 for later ones), and the "Start it" button. The new company starts by itself after the reload, with no title card. Founding plays a short ceremony (the points count
    up, the new bonus, confetti), then reloads the page so the lot is rebuilt from nothing, and the new company
    opens with a "Company 2 · All income x1.6" banner.
  - Founder upgrades (9): starting capital, service revenue, cheaper construction, faster restoration, reputation,
    offline earnings, a better starting garage, Loyal crew (12 FP: every company starts with a mechanic and a
    cashier, their pads built) and Fast hands (+10% work speed a level for you and every helper, 10 levels from 4
    FP).
- **The old barn** (`js/barn.js`, `D.BARN`, `D.WRECKS`, `core.barn`, saved as `barn`). The one thing here that only
  the player builds, and what each day brings from the second one on: a red barn 27 m west of the restoration bay,
  nailed shut until that bay (`D.BARN.need`) opens it for good, with six rusty wrecks in it, one after another. When
  all six run, its stand shows them off as you have them now.
  - The cars: Wren (a bubble car), Magpie (a farm pickup), Sandpiper (a beach buggy), Flamingo (an open cruiser with
    fins), Firecrest (a Grand Prix veteran) and Nightjar (a long record breaker). Names and shapes are invented, and
    each has an engine of its own, from one cylinder to twelve.
  - A car takes 5 to 8 jobs, 41 in all: throw the junk off and hose the mud away, knock out the dents (tap as the
    ring meets the circle), scrub off the rust, put the engine together on its stand (drag a part to the glow, hold
    each bolt and let go in the green) and pull its cord, spray primer and then paint in a color you pick, build the
    pickup's bed, sew the seat and button it down, fit the wheels, windows and lights, and polish the three
    grandest. A job is about half a minute to a minute and under 60 touches; nothing can go wrong, a miss only takes
    a little longer, and every bit is kept the moment it is done.
  - Each job takes one crate of parts. Three are there on the first day, then one comes every 5 hours until 30 have
    come and every 10 hours after that (about ten days of them, four or five a day, `D.BARN.every`), whether you
    play or not, and they wait: there is no streak and no countdown, a day away is a day of crates, and a clock put
    back and forth brings nothing twice.
  - Each job is +2% on all income for good (`D.BARN.per`). It was 5% for a few hours in December 2026: 41 jobs of
    that made day 7 hundreds of times richer. The last one also pays two minutes of what the business earns
    (`D.BARN.prize`) and puts the car in the collection (`won`: it can't be sold) in your colors: drive it, race it,
    show it in the gallery, paint it again in the studio (`skip` in `D.CARS` names the looks that would not fit it).
    It counts for the collection goals at 3, 6, 9 and 12 cars like any other. Barn cars are never for sale and never
    a customer's.
  - **When.** Built in the game's own order, by a player who takes 90 seconds a building and plays 20 minutes a day
    (which gives the 25 buildings a reviewer had after two days), the bay falls on day 2, minute 5; a quick player,
    or a first visit of 40 minutes, gets there on day 1, after 18 to 32 minutes. A save that is already past the
    bay, or has founded a company, finds the barn open at its next visit with its three crates, told once. With all
    its jobs done, though each takes the player 90 seconds, the arena comes on day 10 instead of day 13.5 (four
    seeds); the first four days are about the same.
  - **By hand.** Rubbing (hose, rust, primer, paint, polish) works from where a drag touches the car, also when it
    started on the floor; the view only turns for a drag well beside the car that is not on its way to it (`heading`
    in `barnview.js`), and for the two buttons and A and D. Turned by hand, it comes back to the nearest side that
    is left a second later (`back`), and rubbing where nothing is left turns it to what is (`sight`).
  - A new company keeps the barn, its crates and the work begun. Helpers and time away never do any of it. Events:
    `barnOpen`, `crate` (`n`, `left`), `barn` (a job done; `whole` when that was the car). New cars only go at the
    end of `D.WRECKS`, with their entry in `D.CARS`, `wrecks.js` and `es.js`; the test checks that every job has as
    many bits as its car has parts.
  - On the page: when it has just opened, the second line and the arrow are about the barn for a minute and a half,
    until you go in. Later, while crates wait, the goal box's second line says so and the arrow points at the barn,
    but not when the next pad can be paid for or one of today's jobs is under way, and for a minute and a half of a
    visit if a job waits too.
- **Today's jobs.** `js/jobs.js`, on the shared `../tycoon-jobs.js`, saved in `jobs`. Three small jobs a day out of
  15 in four groups: the shop (fix cars, fix them in a row, restoration steps, wrecks of a named car), the track
  (Town Sprint or Ridge Circuit under a time, races, races without a crash), the road (deliver parts by car, drift,
  metres without a crash, some metres in each of your cars) and the lot (gift boxes, sales, parts changed in the
  studio). They begin after 20 minutes of a new game.
  - The crew steps back. By day 2 a mechanic finishes a car the moment it is in, so while a job asks for it, the
    mechanic of the bay you stand in, the restorers or the salespeople wait for you, until 45 seconds pass with
    nothing done there. The page sets `core.mine` every frame (`bay:0`, `resto`, `show` or nothing) and
    `core.jobs.yours` answers; it never holds while you are away or somewhere else, so a job you skip costs nothing.
    The two restoring jobs count on `HAND.car` seconds a car and ask for 12 to 16 steps or 2 to 3 wrecks: 28 to 62 s.
    While you stand at the restoration bay, Auto-restore brings the wreck a job names in next. A wreck you buy
    yourself while such a job is open is left to you for three minutes (`D.WRECK_HOLD`), wherever you are. A car you began, also one
    the crew brought in, stays yours for 45 s after your last work on it (`D.HAND.hold`), and after a reload. Gift
    boxes land sooner while a job wants them. At the showroom the 45 seconds only count while a buyer is there:
    waiting for one is not idling (`tick` in `js/jobs.js`).
  - `core.jobs.drove(dt, car)` is called from `drive()` and counts metres, slides, bumps and deliveries. The
    delivery places are `DROPS` in `jobs.js`, road corners that are open from the start; the arrow points at the
    next one while you drive, and a pink light stands on it.
  - A time to beat is your own best plus a tenth, or Bronze if that is faster or you have no best yet.
  - Each job gives three minutes of x2, as an ad does (`addBoost('job', …)`) and all three 3% of the next Founder
    Points, at least 1; `fpOff` moves along, so the next founding still gives all of its own.
  - On the page: the box's second line (`#jobLn`) and the Jobs tab (key J).
- **Saved data.**
  - localStorage `gearhead:v2` through `Tycoon.store` (with `gearhead:v2:bak`). It is saved every 5 s, on `pagehide`
    and when the tab is hidden, through `GH.makeSaver(store, core)` in `core.js`, which writes nothing more once a
    save code or a reset has replaced the save (or the closing page would put the old game back). `Tycoon.oneTab`
    lets only the last opened tab save; an older one stops and shows a card. A shop purchase is saved before it is
    claimed on the server.
  - The rebalanced economy starts fresh. The old preview key `gearhead:v1` is left untouched and no longer read.
  - Settings has Copy save code / Load code (Tycoon.exportText/importText) and Reset everything (asks first; the old
    game stays on a shelf for 30 days, see `tycoon.js`).
  - Saves from before the helpers load as they were: the new fields (`staff.cashier/valet/detailer/foreman`, `lv`
    training levels, `auto` foreman and auto-restore settings, `stats.woke`) get defaults, and a hire pad counts as
    built when its helper is already hired.
  - Saves from before the Founder bonus get `fpAll` from their points, unspent plus what their Founder upgrades cost
    (`sanitize`), so nobody loses the bonus they had earned. Every other field is unchanged; the seven Motor Valley
    pads and the Brand licensing upgrade simply start unbuilt.
  - `objV` 2 marks saves whose place in the objectives list counts the third mechanic at its later spot; `sanitize`
    moves older ones back a step. A clock set back pays nothing twice (`lastSeen` only goes back when it is more
    than 2 days ahead).
  - Saves from before the longer game (December 2026) lose nothing. Every Founder Point stays, and the points the
    old curve had waiting can still be founded (`fpOff`). The company that was running keeps the old prices, order,
    division pay and no reputation gates for the late buildings until its owner founds again (`oldRun`). `objV` 3
    moves the founding objective without undoing any, and `objV` 4 the ones after the three car goals (3, 6 and 9).
    `bal` marks a save as converted. `objV` 5 makes room for the first upgrade at place 8. `bal` 3 marks the dearer
    last buildings: a company that was running when they came keeps the earlier prices (`mid`) until its owner
    founds again (`midRun` 1). `bal` 4 doubled them from the estate on, paying the same, when the foreman got his
    pot; a company from before that keeps the bal 3 prices the same way (`last`, `midRun` 2).
  - Away time (`lastSeen`) pays once on the next visit, at 50% efficiency (+10% per Founder level), capped at 3 h
    (`D.OFFLINE`). Only work bought staff and machines do counts; the player's own bays earn nothing while away, and
    nobody slacks while you are away or in `skipTime`.
  - A "Welcome back!" card says how long you were away and how much of it counted ("3h 00m max"), and counts up what
    went into your cash under a shower of coins, with what the staff earned in all, and what the foreman and the
    restorers put of it into upgrades and cars, in small print (`awayNote`). The cash counter rolls up when you
    press Collect, the big gold button; a smaller, quiet "Watch ad: +25%" stands under it while a rewarded ad is
    ready.
- **Graphics:** Low / Medium / High in Settings (phones start on Low, computers on Medium), plus `autores.js`. Low
  also halves the sparkle and confetti pools. Each building is folded into a few shapes when it is built
  (`buildStruct`, `M.bake`; roofs and moving parts stay apart, so mark new ones), and cars more than 34 m away (24 m
  on phones) swap to one shape each (`M.lod`). `T.warm` (tycoon.js) gets every material ready before play;
  only the old barn, which is its own scene, makes its own on first opening.
- **Touch.**
  - `body.touch` is set at load on a phone or tablet, or on the first touch. It shows a left stick and Use/Jump on
    foot, and Gas/Brake/Drift/Reset/Exit when driving.
  - On phones Business folds into Menu; Staff and Menu stay. Upright, the top-right buttons stack in a column (Menu,
    then Staff, then the shop and ad buttons) so nothing covers the box.
  - Upright, the box sits above the controls, higher while driving, and beside the Use button at a race's start.
  - Tapping a slacking helper (or their bubble) wakes them, like walking up to them.
  - Objectives and notes that name a key have a touch wording ("hold USE at the bay"), chosen when `body.touch` is
    set.
  - Upright, the opening camera sits further back (14.5 m) so the first pad's price card is in view, and the race
    clock sits below the Register chip.
  - **Pictures and text on a computer.** The little pictures are drawn (`../tycoon-icons.js`, notes in
    `_docs/site/tycoon-icons.md`): the texts hold emoji and `pic()` in `game.js` swaps them. With a mouse and 1100 × 600 or
    more, the HUD text is 16 px (the menu buttons from 1400 px wide; the marks on the ad button are smaller), the cards are
    a fifth larger (`zoom`), and the goal box leaves the middle for a wider place when the menu buttons leave it under 440 px.
    The four buttons at the top right stay on one line in their 44vw: up to 1180 px wide (1399 in Spanish) without the
    count of ads left, and in Spanish up to 1199 px without the pictures beside the words.
    "+$" at one place adds up while the last one is still low (`pay`); all pops have a dark edge and stay on the screen.
  - Checked upright from 412 x 785 down to 320 x 460 (what Safari leaves of an iPhone SE) and sideways from 932 x 382
    down to 568 x 268 with nothing overlapping, on foot and driving (the Reset button sits a little higher so it
    clears Gas). "Sideways" is wider than high and at most 500 px high, never the height alone. The panel's tabs wrap
    to a second row where they don't fit, beside the Customize car on a computer too (a mouse can't swipe a row).
    On a phone, beside the Customize car, on screens under 300 px high and up to 374 px wide, they scroll on one line
    with a chevron at the edge. The speedometer stands on a dark plate.
    The start card has the EN / ES switch.
  - `letGo()` lets go of the stick, the look finger and every button when the page is left, hidden or shows an ad.
- **Layout notes.**
  - In a window 701 to 1000 px wide (half a Mac screen) the job line and its arrow chip may take two rows (`#jRow`
    wraps), because beside each other the job was squeezed to a word a line. `_tests/games/gearhead.mjs` checks it.
  - **Half a computer's screen (27 December 2026).** With a mouse, in a window 701 to 1099 px wide and over 500 tall, the
    goals sit under the menu buttons on the right (390 px wide, 16 px text), not between the money and the buttons, where
    they had 230 px and broke into five lines of 12 px. The buttons take the whole line beside the money, so they stay on one
    row. Two cases keep the old place: a race (its distance and clock are at the top middle) and a laptop's touch screen in
    use (`body.touch`). `_tests/games/gearhead.mjs` checks six window sizes.
  - The cash register and its pad sit just off the customer cars' lane (pad at z -21; cars drive in to the bays
    along z -19.2 and out along z -16.8).
  - "YOUR CAR" (`L.HOMECAR`) is clear of the exit lane, so customer cars no longer drive through it. A car called
    from the Cars menu stands at the nearest clear spot, on a road if there is one, with room ahead and room behind
    for the camera (`W.carSpot`).
  - A customer car that finds your car parked in its way waits up to 3 s, then squeezes past.
  - Waiting cars keep one space each, drive on the right and stay a car's length apart. The front row drives
    straight across to the bays; the back row and the bays reverse out. A late business serves more cars a second
    than the lanes hold, so past 10 moving cars, or when one is stuck, a car pops out where it is and in where it is
    going (`ROLL`, `pop` in `cars.js`).
  - Customize shows the car on the studio's turntable beside the panel (`studioCam`), or above it on an upright
    phone.
- **Dev tools:** `?dev=1` only on localhost/127.0.0.1 or in an automated browser (`navigator.webdriver`) adds
  `Gearhead.dev` (cash, rep, late (built up to the headquarters), end (everything built), founder (adds points),
  info (draw calls and triangles), skip, run (plays N seconds at once, slacking included), player, cam, drive, car,
  startRace, race (the race object), press...).
- **Shop.**
  - The Shop button (`#mShop`, a green gem with a shine, in the top bar; `#tShop` among the panel tabs) and two
    shortcuts carry `data-tycoon-shop` and stay hidden until payments are on (see "Tycoon perks" under
    `cosmetics.js`). The shortcuts are a "+" inside the cash chip (`cash`) and a glowing orange "2x" button with the
    boost's time left (`boost`).
  - **Instant buy.** Under a pad's prompt you can't afford, while `TycoonShop.available()` is true (tracked through
    `tycoon:shopstate`, `body.shop`), a button says "Buy now 🥭 18" when `TycoonShop.quickOffer(short)` has a cash
    pack that covers it: `TycoonShop.quickBuy(short, label, done)` buys it and `done` builds the pad. With no offer
    (the shortfall is bigger than the biggest pack) it says "Get cash" and opens `TycoonShop.open('cash')`; the "You
    need $X more" toast is skipped when Buy now is showing. In the Staff and Business panels, buy buttons you can't
    afford are dimmed but tappable: tapping one puts a single "Buy now 🥭 N" on that row only (hire, train or
    upgrade), which buys the pack, completes the purchase and reopens the panel.
  - The shop sees the core through a wrapper whose `setPerks` is `Gearhead.setPerks`, so the VIP tag (now with a
    gold sparkle trail) and Founder 01 (which sparkles too) appear at once. Opening the shop closes the game's
    panel.
- **Rewarded ads** (`../tycoon-ads.js`, attached with the same wrapper core right after the shop). The file shows
  and hides the buttons and keeps the daily limits; on localhost and in automated browsers it plays a 5 s practice
  ad.
  - "📺 2x for 3 min AD" (`#mAd`, `data-tycoon-ad="boost"`, with the ads left today) beside the 2x button.
  - "📺 Free cash AD" (`data-tycoon-ad="cash"`) beside Get cash under a pad you can't afford: 2 minutes of what this
    company makes now (`core.cashFor(s, true)`).
  - "Watch ad: +25%" on the welcome-back card (`TycoonAds.watch('away', ...)` grants a quarter of the away pay,
    `TycoonAds.AWAY`, with `core.grant`), then it hides. None of the three shows before `core.settled()` (the
    expansion is built, or a company was founded).
  - Closing an ad early gives nothing. While an ad plays (`tycoon:ad`) the game pauses, the sound and engine go
    quiet and keys are ignored (`TycoonAds.isOpen()`). All ad buttons carry `data-no-ad-refresh`.
- **Perk hooks** (covered in `test.js`). None of these is saved; the store sets them on each load.
  - `core.setPerks({x2, auto, speed, vip, offline, car, mega, crew1, crew2, crew3})` (other keys are ignored):
    - x2 doubles service and sale revenue; mega doubles it again (x4 with both, `core.perkMult`).
    - crew1–crew3 each add one more helper to every opened role, and 35% to every job, sale and building.
    - auto collects the register by itself, +40%.
    - speed makes staff and the parts works 50% faster and halves slacking, +40%.
    - vip makes 1 customer in 5 a VIP who pays 2.5x (gold tag), +40%, and puts a gold VIP tag and plate on the
      player.
    - The percentages (`D.PERK`) are there because late on most income comes from the divisions, which crew, speed
      and customers don't touch: without them those passes did nothing after day 2.
    - offline makes away time 100% with a 6 h cap.
    - car adds the Founder 01 (gold rims, `founderTrim` in `models.js`). It is no longer sold: since 24 December 2026
      the car is a Legendary look, `gh-car-founder-car`, that comes only out of the Garage's drops
      (`shop/catalog/gearhead.js`, `js/looks.js`, `core.lookCar`), and whoever has the old pass keeps it (`GONE` in
      `tycoon-shop.js`). It drives like the best of your own cars (`core.driveStats`), so it is only a look.
  - `core.addBoost(id, mult, seconds)`: saved; the same id extends it. The HUD shows the time left, and it counts
    down while away.
  - `core.cashFor(seconds)` = seconds x max(`core.steadyRate()`, 0.5 + this company's earnings / 3000). The steady
    rate counts divisions, gallery and parts works as they are and jobs and sales as a four-minute average
    (`S.flow`), without boosts, so the figure in the shop barely moves (under 5% in the tests).
    `cashFor(seconds, true)`, the ad's, is the steady rate alone.
  - `core.grant(cash, why)`: cash only, not counted for Founder Points.
  - `core.skipTime(seconds)`: runs the business at 100%.
  - `core.redeemed` / `core.redeem(id, fn)`: once per id; the last 200 are kept and saved.
  - The page sets `window.Gearhead = { core, save, setPerks, ... }` and fires the `document` event `tycoon:ready`
    (`{ detail: { game: 'gearhead', core } }`) once the save is loaded.

**Interruptions (24 December 2026).** Lost graphics: saved, and the page is loaded again (`T.watchGL`,
`_docs/site/tycoon.md`), because the reflections are painted only once. A race and its clock wait while the menu is open.
Out of a car the camera goes back to where it was before you got in on a phone (`cam.walk`), not to 9 m. Moving a volume
slider ends a mute made with M. No blurred glass behind the boxes on a touch screen.

**Upright phones (25 December 2026).** The goal box sits over the thumbs, and on every phone but the tallest it lay over you
and over the car. The camera now moves the picture up (`cam.lift`, `setViewOffset`) until what you steer stands clear of the
box (`boxTop`, measured in `placeBox`), at most 24% of the height. While driving upright, and always under 500 px high, the
box shows the goal alone: the line about the next pad waits. `node e63334287a3deaa3/tycoon-phone-test.js gearhead clear`
checks four sizes.
