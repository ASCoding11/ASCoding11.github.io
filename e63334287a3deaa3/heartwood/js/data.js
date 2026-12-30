/*
 * Idle Woodshop Tycoon numbers and map. Everything the economy (core.js) and the forest (world.js) read lives here, so balancing is
 * one file. Ground is the x/z plane (x to the right, z towards the camera); 1 unit is about a metre.
 *
 * THE LOOP. Trees drop logs (LOG value = species v). The sawmill turns a log into a plank (x3), the workshop a plank into
 * furniture (x3 again). The market buys planks and furniture; the money lands on its counter for you to pick up.
 * PADS are the dashed squares on the ground: stand on one and press its button, and your cash runs into it; full, it builds what it names.
 * A pad with max > 1 is an upgrade that comes back with the next level's price (cost = c x g^level).
 * req: pads that must be finished first (any level), or '@sold' (after your first sale).
 */
(function (root) {
  'use strict';
  var D = {};

  // WOODS, cheapest first. Each sells for about 5x the one before (v: a log's value; planks x3, furniture x9). Harder
  // woods take more hits (hp: so the Axe matters) and longer in the machines (saw: time per item x this).
  // bark / plank: the colours of its logs and planks. An item's wood is read from its value (core.spOf), so saves keep
  // the plain [kind, value] format: values only ever grow x1.5 at a machine with an operator, never up to the next wood.
  D.SPECIES = {
    pine:    { name: 'Pine',    hp: 3,   logs: 3, v: 1,    regrow: 5,  r: 0.45, saw: 1,   bark: '#a8652f', plank: '#f2c77e' },
    oak:     { name: 'Oak',     hp: 9,   logs: 3, v: 5,    regrow: 9,  r: 0.55, saw: 1.2, bark: '#6e4423', plank: '#c98b4b' },
    maple:   { name: 'Maple',   hp: 24,  logs: 4, v: 30,   regrow: 11, r: 0.55, saw: 1.5, bark: '#8b3a1e', plank: '#f3a96b' },
    cherry:  { name: 'Cherry',  hp: 50,  logs: 4, v: 150,  regrow: 12, r: 0.55, saw: 1.8, bark: '#5e2b2b', plank: '#f08aa6' },
    redwood: { name: 'Redwood', hp: 110, logs: 6, v: 800,  regrow: 14, r: 0.8,  saw: 2.2, bark: '#b8562e', plank: '#c8553d' },
    golden:  { name: 'Golden',  hp: 260, logs: 3, v: 4500, regrow: 25, r: 0.6,  saw: 3,   bark: '#8a6a12', plank: '#ffd23f' },
    // past the redwoods (the long game): two more areas with their own wood, and one rare wood planted with its pad
    frost:   { name: 'Frostwood', hp: 700,  logs: 4, v: 25000,  regrow: 16, r: 0.6,  saw: 3.3, bark: '#6f8fb5', plank: '#cfefff' },
    ember:   { name: 'Emberwood', hp: 1800, logs: 4, v: 140000, regrow: 18, r: 0.65, saw: 3.6, bark: '#3a2622', plank: '#ff7a3d' },
    star:    { name: 'Starwood',  hp: 4500, logs: 3, v: 800000, regrow: 30, r: 0.6,  saw: 4,   bark: '#3b2a6b', plank: '#b79bff' }
  };
  D.WOODS = ['pine', 'oak', 'maple', 'cherry', 'redwood', 'golden', 'frost', 'ember', 'star'];
  // what each kind of item is worth, times its log's value
  D.KINDS = { log: { name: 'Logs', mult: 1 }, plank: { name: 'Planks', mult: 3 }, furn: { name: 'Furniture', mult: 9 } };

  // walkable areas; the meadow is open from the start, the rest open with their pad. They tile one rectangle with no
  // overlaps (x -40..40, z -38..12): a south row (hills, meadow, forest) and a north row (ember, redwoods, frost) that
  // meet along z = -12. world.js draws one fence on every border until both sides of it are open.
  D.AREAS = [
    { id: 'meadow',   name: 'Sunny Meadow',   rect: [-12, 12, -12, 12] },
    { id: 'forest',   name: 'Oak Forest',     rect: [12, 40, -12, 12],  pad: 'forest' },
    { id: 'hills',    name: 'Autumn Hills',   rect: [-40, -12, -12, 12], pad: 'hills' },
    { id: 'redwoods', name: 'Giant Redwoods', rect: [-16, 16, -38, -12], pad: 'redwoods' },
    { id: 'frost',    name: 'Frost Ridge',    rect: [16, 40, -38, -12],  pad: 'frost' },
    { id: 'ember',    name: 'Ember Canyon',   rect: [-40, -16, -38, -12], pad: 'ember' }
  ];

  // every tree spot. req: the pad that plants it (the area's own pad is implied by `a`)
  D.TREES = [
    // the meadow: four pines to start, four more with "More trees"
    { a: 'meadow', sp: 'pine', x: -4.5, z: 2.5 }, { a: 'meadow', sp: 'pine', x: -6.8, z: 0.8 },
    { a: 'meadow', sp: 'pine', x: -4.2, z: -0.8 }, { a: 'meadow', sp: 'pine', x: -7.2, z: 3.8 },
    { a: 'meadow', sp: 'pine', x: -9, z: -1.6, req: 'trees1' }, { a: 'meadow', sp: 'pine', x: -6.2, z: -3.4, req: 'trees1' },
    { a: 'meadow', sp: 'pine', x: -9.2, z: -5, req: 'trees1' }, { a: 'meadow', sp: 'pine', x: -4.6, z: -4.8, req: 'trees1' },
    // the oak forest
    { a: 'forest', sp: 'oak', x: 17, z: -5 }, { a: 'forest', sp: 'oak', x: 20, z: -8.5 }, { a: 'forest', sp: 'oak', x: 23, z: -4 },
    { a: 'forest', sp: 'oak', x: 26.5, z: -8.5 }, { a: 'forest', sp: 'oak', x: 29.5, z: -4.5 }, { a: 'forest', sp: 'oak', x: 21, z: -1 },
    { a: 'forest', sp: 'oak', x: 31, z: -9.5 }, { a: 'forest', sp: 'oak', x: 27, z: -0.5 },
    // the autumn hills
    { a: 'hills', sp: 'maple', x: -16.5, z: -6 }, { a: 'hills', sp: 'maple', x: -19.5, z: -2.5 }, { a: 'hills', sp: 'maple', x: -22.5, z: -7 },
    { a: 'hills', sp: 'maple', x: -25.5, z: -2 }, { a: 'hills', sp: 'maple', x: -28.5, z: -6.5 }, { a: 'hills', sp: 'maple', x: -18.5, z: 2.5 },
    { a: 'hills', sp: 'maple', x: -24.5, z: 4 }, { a: 'hills', sp: 'maple', x: -30.5, z: 1 },
    // the giant redwoods
    { a: 'redwoods', sp: 'redwood', x: -8, z: -18 }, { a: 'redwoods', sp: 'redwood', x: -1.5, z: -22.5 }, { a: 'redwoods', sp: 'redwood', x: 6, z: -18.5 },
    { a: 'redwoods', sp: 'redwood', x: 10, z: -25 }, { a: 'redwoods', sp: 'redwood', x: -7, z: -28.5 }, { a: 'redwoods', sp: 'redwood', x: 2.5, z: -31 },
    // cherry trees in the oak forest, planted with their pad
    { a: 'forest', sp: 'cherry', x: 29.5, z: 2.8, req: 'cherry' }, { a: 'forest', sp: 'cherry', x: 31.5, z: 6.5, req: 'cherry' },
    { a: 'forest', sp: 'cherry', x: 30.5, z: 10.2, req: 'cherry' }, { a: 'forest', sp: 'cherry', x: 25.5, z: 2.2, req: 'cherry' },
    // two rare golden trees among the redwoods
    { a: 'redwoods', sp: 'golden', x: -12.5, z: -24, req: 'golden' }, { a: 'redwoods', sp: 'golden', x: 12.5, z: -33, req: 'golden' },
    // Frost Ridge (north-east) and Ember Canyon (north-west), each opened from the redwoods
    { a: 'frost', sp: 'frost', x: 21, z: -17 }, { a: 'frost', sp: 'frost', x: 25.5, z: -21.5 }, { a: 'frost', sp: 'frost', x: 30.5, z: -16.5 },
    { a: 'frost', sp: 'frost', x: 35.5, z: -21.5 }, { a: 'frost', sp: 'frost', x: 22.5, z: -28 }, { a: 'frost', sp: 'frost', x: 28.5, z: -29 }, { a: 'frost', sp: 'frost', x: 35, z: -30.5 },
    { a: 'ember', sp: 'ember', x: -21, z: -17 }, { a: 'ember', sp: 'ember', x: -25.5, z: -21.5 }, { a: 'ember', sp: 'ember', x: -30.5, z: -16.5 },
    { a: 'ember', sp: 'ember', x: -35.5, z: -21.5 }, { a: 'ember', sp: 'ember', x: -22.5, z: -28 }, { a: 'ember', sp: 'ember', x: -28.5, z: -29 }, { a: 'ember', sp: 'ember', x: -35, z: -30.5 },
    // three rare starwood trees at the far end of the canyon
    { a: 'ember', sp: 'star', x: -26, z: -35, req: 'star' }, { a: 'ember', sp: 'star', x: -32, z: -35.5, req: 'star' }, { a: 'ember', sp: 'star', x: -37.5, z: -26, req: 'star' }
  ];

  // machines. in / out: where you drop and pick up (zone radius ZONE). body: the building [x0, x1, z0, z1], solid.
  // t: seconds per item at level 0. cap: how many items wait at the input; outCap: how many fit on the output pile.
  D.STATIONS = {
    saw:  { name: 'Sawmill',  from: 'log',   to: 'plank', in: [-1.5, -3], out: [5.5, -3], body: [0.2, 3.8, -7.6, -4.6], t: 0.36, cap: 24, outCap: 30, area: 'meadow', spd: 'saw' },
    shop: { name: 'Workshop', from: 'plank', to: 'furn',  in: [15.5, 4], out: [22.5, 4],  body: [17.2, 20.8, 5.2, 8.4],  t: 1.1, cap: 24, outCap: 30, area: 'forest', req: 'workshop', spd: 'shopspd' }
  };
  D.MARKET = { name: 'Market', sell: [7.5, 2.6], cash: [7.5, 7.2], body: [9.2, 12, 1.6, 8.2], take: ['furn', 'plank'] };
  D.ZONE = 1.45;          // radius of a drop / pick-up / cash zone
  D.PADR = 1.15;          // half the side of a pad square

  // pads: id, what it is, where, the area it sits in, what it needs, its price (c, growth g, max levels).
  // The meadow is laid out in groups, so it reads at a glance: the sawmill's pads behind the sawmill (north), the CREW's
  // in the north-west corner, the gates to new areas on the fences, YOUR GEAR in a row along the south-west and the SHOP's
  // upgrades in a row along the south-east; customers come up the road from the bridge between the two.
  // OFF THE WALKING LINES: the middle is left open. No pad that stays for a while lies on the way between the trees, the
  // machines, the counter and the cash, and there is open ground on every side of your gear, so stepping off Backpack never
  // puts you on something else (test.js walks the lines).
  // Hires (kind jack, carry, fork, boss) can go past max with the shop's Extra Hands passes: +1 each (core.padMax).
  D.PADS = [
    { id: 'trees1',   kind: 'trees',  name: 'More trees',          x: -6.6, z: -2.4, a: 'meadow',   req: ['@sold'],    c: 12 },
    { id: 'pack',     kind: 'pack',   name: 'Backpack',     x: -4.8, z: 10.2,   a: 'meadow',   req: ['@sold'],    c: 20,    g: 1.55, max: 20, grp: 'gear' },
    { id: 'axe',      kind: 'axe',    name: 'Axe',         x: -2.2,  z: 10.2,   a: 'meadow',   req: ['jack1'],    c: 30,    g: 1.75, max: 15, grp: 'gear' },
    { id: 'boots',    kind: 'boots',  name: 'Boots',        x: 0.4,    z: 10.2,   a: 'meadow',   req: ['jack1'],    c: 40,    g: 1.65, max: 12, grp: 'gear' },
    { id: 'jack1',    kind: 'jack',   name: 'Hire a lumberjack',   x: -4.2, z: -7.8,  a: 'meadow',   req: ['trees1'],   c: 35,    g: 6,    max: 3, grove: 'meadow' },
    { id: 'saw',      kind: 'spd',    name: 'Saw speed',          x: 5,    z: -9.6, a: 'meadow',   req: ['jack1'],    c: 60,    g: 1.7,  max: 25, st: 'saw' },
    { id: 'carry',    kind: 'carry',  name: 'Hire a carrier',      x: 10.6, z: -9.6,  a: 'meadow',   req: ['jack1'],    c: 80,    g: 6,    max: 4 },
    { id: 'cashier',  kind: 'cashier', name: 'Hire a cashier',     x: 10.6, z: -3.2, a: 'meadow',   req: ['forest'],   c: 2500 },
    { id: 'till',     kind: 'till',   name: 'Serving speed',      x: 5.4,  z: 10.2,   a: 'meadow',   req: ['@sold'],    c: 60,    g: 1.8,  max: 15, grp: 'shop' },
    { id: 'sign',     kind: 'sign',   name: 'Bigger sign',        x: 10.6, z: 10.2,   a: 'meadow',   req: ['carry'],    c: 300,   g: 3,    max: 4, grp: 'shop' },
    { id: 'price',    kind: 'price',  name: 'Prices',       x: 8.0, z: 10.2,   a: 'meadow',   req: ['jack1'],    c: 40,   g: 2.2, max: 50, grp: 'shop' },
    { id: 'crew',     kind: 'crew',   name: 'Crew training',      x: -10.6, z: -9.7,  a: 'meadow',   req: ['carry'],    c: 400,   g: 1.9,  max: 15, grp: 'crew' },
    { id: 'bags',     kind: 'bags',   name: 'Crew backpacks',     x: -7.9, z: -9.7,  a: 'meadow',   req: ['carry'],    c: 250,   g: 2.1,  max: 15, grp: 'crew' },
    { id: 'sawyer',   kind: 'op',     name: 'Hire a sawyer',      x: 7.8,  z: -9.6,   a: 'meadow',   req: ['carry'],    c: 280,   st: 'saw' },
    { id: 'coffee',   kind: 'coffee', name: 'Coffee stand',       x: -9.8, z: 3.4,    a: 'meadow',   req: ['cashier'],  c: 900,   g: 12,    max: 3 },
    { id: 'fork',     kind: 'fork',   name: 'Hire a forklift driver', x: -17.75, z: 8.6, a: 'hills', req: ['hills'],    c: 200000, g: 14,    max: 2 },
    { id: 'forest',   kind: 'area',   name: 'Open the Oak Forest', x: 10.4, z: -6.6,   a: 'meadow',   req: ['jack1'],    c: 140,   area: 'forest' },
    { id: 'workshop', kind: 'build',  name: 'Build the workshop',  x: 19,   z: 6.8,  a: 'forest',   req: ['forest'],   c: 1500,  st: 'shop' },
    { id: 'jack2',    kind: 'jack',   name: 'Hire a lumberjack',   x: 15,   z: -1.8, a: 'forest',   req: ['forest'],   c: 800,   g: 9.79, max: 3, grove: 'forest' },
    { id: 'crafter',  kind: 'op',     name: 'Hire a carpenter',   x: 14.6, z: 8.8,  a: 'forest',   req: ['workshop'], c: 8000,  st: 'shop' },
    { id: 'foreman',  kind: 'boss',   name: 'Hire a foreman',     x: 26.5, z: 6.5,  a: 'forest',   req: ['workshop'], c: 20000,  g: 25,   max: 1 },
    { id: 'ads',      kind: 'ads',    name: 'Advertising',        x: 17.6, z: 10.8, a: 'forest',   req: ['forest'],   c: 3000,  g: 2.4,  max: 10 },
    { id: 'shopspd',  kind: 'spd',    name: 'Workshop speed',     x: 20.4, z: 10.8, a: 'forest',   req: ['workshop'], c: 4000,  g: 1.6,  max: 25, st: 'shop' },
    { id: 'hills',    kind: 'area',   name: 'Open the Autumn Hills', x: -10.4, z: 7.6, a: 'meadow', req: ['workshop'], c: 40000, area: 'hills' },
    { id: 'jack3',    kind: 'jack',   name: 'Hire a lumberjack',   x: -15,  z: 8,    a: 'hills',    req: ['hills'],    c: 300000, g: 8,    max: 3, grove: 'hills' },
    { id: 'nursery',  kind: 'nursery', name: 'Tree nursery',       x: -20.5, z: 8.6,   a: 'hills',    req: ['hills'],    c: 60000,  g: 1.5,  max: 60 },
    { id: 'makers',   kind: 'hall',   name: "Makers' House",      x: 35,   z: 5.6,  a: 'forest',   req: ['hills'],    c: 2e7,   g: Math.sqrt(5), max: 3 },
    // over the river (D.FAR): both stay for good, like the Great Lodge. a: 'far' is the bank, there once the bridge is
    { id: 'bridge',   kind: 'bridge', name: 'Bridge over the river', x: 33.4, z: 10.4, a: 'forest', req: ['cherry'],   c: 6e7 },
    { id: 'logrun',   kind: 'logrun', name: 'Log run',            x: 37.6, z: 19.6, a: 'far',      req: ['bridge'],   c: 3e8 },
    { id: 'redwoods', kind: 'area',   name: 'Open the Giant Redwoods', x: -1.2, z: -8.7, a: 'meadow', req: ['hills'], c: 1e9, area: 'redwoods' },
    { id: 'cherry',   kind: 'wood',   name: 'Plant cherry trees', x: 23.6, z: 10.4, a: 'forest',   req: ['hills'],    c: 4e6 },
    { id: 'golden',   kind: 'wood',   name: 'Plant golden trees', x: -5.0, z: -14.6, a: 'redwoods', req: ['redwoods'], c: 1.5e11 },
    { id: 'jack4',    kind: 'jack',   name: 'Hire a lumberjack',   x: 4.6,  z: -14.6, a: 'redwoods', req: ['redwoods'], c: 1e10,  g: 8,    max: 3, grove: 'redwoods' },
    { id: 'kiln',     kind: 'kiln',   name: 'Drying kiln',        x: -9.4, z: -14.6, a: 'redwoods', req: ['redwoods'], c: 2e8,  g: 1.4,  max: 120 },
    { id: 'frost',    kind: 'area',   name: 'Open Frost Ridge',    x: 13.4, z: -16.5, a: 'redwoods', req: ['redwoods'],   c: 7e12, area: 'frost' },
    { id: 'jack5',    kind: 'jack',   name: 'Hire a lumberjack',   x: 18.6, z: -22.6, a: 'frost',    req: ['frost'],    c: 3e12,  g: 8,     max: 3, grove: 'frost' },
    { id: 'ember',    kind: 'area',   name: 'Open Ember Canyon',   x: -13.4, z: -31,  a: 'redwoods', req: ['frost'],    c: 2e15, area: 'ember' },
    { id: 'jack6',    kind: 'jack',   name: 'Hire a lumberjack',   x: -18.6, z: -22.6, a: 'ember',   req: ['ember'],    c: 7e14,  g: 8,     max: 3, grove: 'ember' },
    { id: 'carve',    kind: 'carve',  name: 'Carving bench',      x: -18.6, z: -28,  a: 'ember',    req: ['ember'],    c: 7e14, g: 1.5,  max: 80 },
    { id: 'star',     kind: 'wood',   name: 'Plant starwood trees', x: -18.6, z: -33.4, a: 'ember',  req: ['ember'],    c: 1.4e17 },
    // the one that never ends: a third of a floor at a time, for good (see D.LODGE)
    { id: 'lodge',    kind: 'lodge',  name: 'Great Lodge',        x: -35.5, z: -1.4,  a: 'hills',    req: ['star'],     c: 7.5e16,  g: 1.3006, max: 2997 }
  ];
  // What these pads cost until December 2026, when the whole camp could be built by the second day (core.js oldPrices).
  D.OLDC = { hills: 20000, jack3: 150000, cherry: 600000, fork: 200000, redwoods: 4e6, jack4: 3e7, golden: 4e7, frost: 2e8, jack5: 1.5e8, ember: 2.5e9, jack6: 2e9, star: 2e10 };
  // THE GREAT LODGE, in the west of the Autumn Hills, once starwood is planted: each floor is +10% on every sale. It
  // keeps its floors in a new camp, and there is always a next one. `body`: where it stands. world.js draws it. Since December 2026
  // (D.BAL 3) a floor comes in `parts`: its walls, its windows, and then its room, one of `rooms` in turn, with something of it out on
  // the balcony (yard.js). A level of the pad is one part and pays `per`; the three cost what the floor did (3e17, x2.2 a floor).
  D.LODGE = { per: 0.1 / 3, parts: 3, rooms: ['the kitchen', 'the library', 'the music room', 'the toy room', 'the flower room', 'the star room', 'the boat room', 'the bell room'], body: [-38.6, -32.4, -9.6, -4] };
  // the small buildings of the ladders that have one: where each stands once its pad is level 1 (solid, core.js solids)
  D.SHEDS = { nursery: [-26, -23, 8.2, 10.6], kiln: [-14.6, -11.9, -15.7, -13.2], carve: [-23.6, -21.2, -32.4, -30.6], lodge: D.LODGE.body, makers: [33.8, 38.2, -1.2, 2.6] };

  // THE MAKERS' HOUSE, in the east of the Oak Forest, between the Autumn Hills and the Giant Redwoods ($20M, $45M, $100M).
  // The pad builds a floor; who moves in is up to the player: three of these, for as long as the camp stands (core.js hall).
  // Which three are best depends on the camp and on how you play (somebody who likes the stall, somebody who comes by once a
  // day), and a new camp chooses again. per: how much more, of furniture sales, of what the customers you serve yourself
  // pay, of what the camp earns while you are away, of how fast trees grow back, of what a big order pays.
  // D.HALL: the spot by the door where you choose, while a floor is waiting for somebody (stop: seconds of standing on it).
  D.HALL = { door: [37.9, 4.7], stop: 0.6 };
  D.MAKERS = [
    { id: 'carver',  name: 'Carver',      per: 0.25, desc: 'Furniture sells for {v}% more' },
    { id: 'fiddler', name: 'Fiddler',     per: 0.5, desc: 'Customers you serve yourself pay {v}% more' },
    { id: 'guard',   name: 'Night guard', per: 0.4, desc: 'You earn {v}% more while you are away' },
    { id: 'garden',  name: 'Gardener',    per: 1,   desc: 'Trees grow back twice as fast' },
    { id: 'clerk',   name: 'Clerk',       per: 1,   desc: 'Big orders pay double' }
  ];

  // THE TREEHOUSE, in the old maple in the south-west of the Autumn Hills, built by hand (house.js). Each piece is one short job,
  // the third thing in its line of `parts`, and no two in a row are alike: things to bring to `drop` (logs of any wood, logs
  // of one wood, planks, chairs), `nails` nails to knock in at `spots`, or a paint to choose at `pots` and `dabs` places to
  // brush. sec: about how long the logs take to fell and carry at your own axe, stack and boots; min to max, planks and
  // chairs: how many there can be. `day` new pieces a day (until how many there have been: how many a day), waiting for you
  // however long you stay away (`first` on the day the hills open for the first time); each is +`per` on every sale for
  // good, in every new camp too. body: the trunk. With the zip line up, `ride` is where you step on: up to the lookout and
  // down the wire to `land`, near the sawmill. A piece is only ever added at the end of `parts`.
  // Then the whole house once more, a piece a day (`over`): each is made anew by the job of the piece `shift` further on, is worth another
  // `per` and `sec` seconds of income at once, and hangs a lantern in the tree (treehouse.js); after the last one the maple blooms.
  D.HOUSE = { at: [-34.6, 5.0], body: [-35.2, -34.0, 4.4, 5.6], drop: [-29.4, 8.4], day: [[13, 3], [19, 2], [44, 1]], first: 1, over: { shift: 2, per: 0.02, sec: 600 }, sec: 65, min: 10, max: 240, per: 0.01,
    planks: 60, chairs: [4, 10], nails: 12, dabs: 8, blows: 3, dip: 0.5, spots: [[-32.1, 9.3], [-37.7, 8.4], [-31.4, 4.6], [-35.4, 9.6], [-38.2, 5.4]],
    ride: [-31.6, 6.3], top: [-33.0, 5.0, 5.0], land: [-2.6, 3.3, 4.5],
    pots: [[-29.9, 6.2], [-28.2, 7.4], [-28.2, 9.4], [-30.1, 10.5]], paints: [['cherry', 'Pink'], ['golden', 'Yellow'], ['frost', 'Sky blue'], ['star', 'Purple'], ['redwood', 'Red'], ['ember', 'Orange']],
    parts: [['floor', 'Floor', 'log'], ['ladder', 'Ladder', 'nail'], ['rail', 'Railing', 'plank'], ['walls', 'Walls', 'wood'], ['door', 'Front door', 'paint'], ['roof', 'Roof', 'plank'], ['swing', 'Swing', 'furn'], ['lamps', 'Lanterns', 'nail'],
      ['lookout', 'Lookout', 'log'], ['zip', 'Zip line', 'wood'], ['slide', 'Slide', 'plank'], ['boxes', 'Flower boxes', 'nail'], ['flag', 'Flag', 'paint'], ['bridge', 'Rope bridge', 'log'], ['hut', 'Little hut', 'furn'], ['hammock', 'Hammock', 'wood'],
      ['bell', 'Bell', 'nail'], ['scope', 'Telescope', 'plank'], ['bird', 'Bird house', 'paint'], ['net', 'Climbing net', 'log'], ['vane', 'Weather vane', 'nail'], ['star', 'Star on top', 'wood']] };

  // THE RIVER BOAT, at a landing in the south-east corner of the Autumn Hills, from the day after they first opened (boat.js):
  // it asks for goods, goes off down the river for `trip` seconds and comes back with a present and the next wish. wish: what
  // each shop of D.ORDER.who asks for, in turn. sec: seconds of felling for a wood; planks: armfuls (one: that many times
  // more when they are all it asks for); chairs: how much of an armful, and the most; max: the most of anything. per: what
  // each present is on every sale. gifts: [id, name, where it stands, how near you make it move (1.7)], one for each shop in
  // turn, three times round; how they look: gifts.js. A present is only ever added at the end.
  // When all presents are there it goes on for cash (more): `sec` seconds of income a load, and a shop's flag on the mast at `mast`;
  // when all eight are up, `per` more on every sale for good, and the next eight begin.
  D.BOAT = { drop: [-13, 10.6], at: [-13.2, 14.2], trip: 660, per: 0.01, more: { sec: 240, per: 0.02, mast: [-15.9, 12.5], flags: ['#ff5a5f', '#ffd23f', '#3f8cff', '#39c06b', '#ff8fb4', '#ff9f1c', '#9b7bff', '#5fd3e8'] }, sec: 80, planks: 4, one: 1.5, chairs: [0.8, 24], max: 240,
    wish: [['plank', 'furn'], ['wood', 'wood'], ['wood', 'plank'], ['plank'], ['furn', 'wood'], ['plank', 'wood'], ['furn'], ['wood', 'wood']],
    gifts: [['hop', 'Hopscotch', [-3.6, 6.9]], ['oven', 'Bread oven', [-13.9, -2.9]], ['row', 'Rowing boat', [-5.6, 14.3], 3.4], ['hens', 'Three hens', [-15.4, -10]], ['fount', 'Fountain', [-21.2, 5.1]], ['bell', 'Fire bell', [14.4, -7.6]], ['books', 'Book box', [-4.6, -11]], ['drum', 'Big drum', [-16.2, -1.2]],
      ['pole', 'School flag', [-10.8, 0.5]], ['cookies', 'Cookie stall', [18, 0.7]], ['sail', 'Sailing boat', [10.4, 14.6], 3.6], ['sheep', 'Two sheep', [-19.6, -10.6]], ['lights', 'Party lights', [-5.6, 16.6], 5.6], ['sheet', 'Jumping sheet', [-16.2, 4.7]], ['nook', 'Reading corner', [-28, 3.5]], ['chimes', 'Wind chimes', [27, 11.2]],
      ['seesaw', 'Seesaw', [36, 9.4]], ['cake', 'Giant cake', [36.5, -5.8]], ['light', 'Lighthouse', [-19.4, 17.7], 7.4], ['pumpkin', 'Giant pumpkin', [-22.4, -0.7]], ['balloon', 'Hot-air balloon', [15.4, 18.2], 7.4], ['engine', 'Little fire engine', [16.2, -10.7]], ['owl', 'Stone owl', [-13.9, -6.4]], ['band', 'Bandstand', [-25, -10]]] };

  // THE FAR BANK, south of the Oak Forest (river.js the rules, bank.js the looks), between the Makers' House and the Giant
  // Redwoods: two things to do by hand. rect: the ground there; walk: the bridge. plots, near, r: where the giant trees grow,
  // how close you stand to plant, how thick they are. hits: swings to fell one. seeds: min minutes to grow, sec seconds of
  // sales it pays. at: at which seed of its sort each new kind comes up. trees: eight kinds for each seed, in that order.
  // run: one every `every` seconds, `secs` long, worth up to `sec` seconds of sales; at: where you start it, x and lanes:
  // where the bridge crosses the logs' way, reach: how close to a lane you must stand, good: the share of a good run.
  D.FAR = { rect: [18, 41, 16.8, 24], walk: [32.2, 34.6, 11.4, 17.4], plots: [[21.8, 20.6], [27.4, 20.6], [33.4, 21.8]], near: 2.5, r: 0.8, hits: 12, kinds: 8,
    seeds: [{ id: 'quick', name: 'Quick seed', min: 4, sec: 20, at: [1, 3, 8, 18, 34, 56, 84, 118] }, { id: 'big', name: 'Big seed', min: 12, sec: 45, at: [1, 3, 7, 15, 27, 43, 63, 86] },
      { id: 'slow', name: 'Sleepy seed', min: 60, sec: 120, at: [1, 3, 6, 11, 18, 28, 41, 56] }],
    trees: ['Apple tree', 'Lemon tree', 'Pom-pom tree', 'Umbrella tree', 'Beach palm', 'Lollipop tree', 'Cloud tree', 'Rainbow tree',
      'Lantern fir', 'Weeping willow', 'Mushroom tree', 'Balloon tree', 'Zigzag tree', 'Flower cactus', 'Donut tree', 'Snowflake tree',
      'Moon tree', 'Lava tree', 'Candy cane tree', 'Coin tree', 'Crystal tree', 'Firework tree', 'Peacock tree', 'Royal tree'],
    run: { every: 300, secs: 34, sec: 40, at: [30.4, 18.6], x: 33.4, from: 49, lanes: [13.5, 14.6, 15.7], reach: 0.62, good: 0.7, more: 0.05, top: 9.5,
      // from: after how many good runs this is what comes; the last one is the one you keep playing, a little faster each time
      levels: [{ from: 0, name: 'Catch the logs', gap: 2.2, speed: 5 }, { from: 2, name: 'New: faster logs', gap: 1.8, speed: 6.2 }, { from: 6, name: 'New: golden logs count as three', gap: 1.8, speed: 6.2, gold: 1 },
        { from: 12, name: 'New: two at once. Stand between them', gap: 2, speed: 6.2, gold: 1, pair: 1 }, { from: 20, name: 'New: ducks. Let them swim by', gap: 1.7, speed: 6.6, gold: 1, duck: 1 },
        { from: 32, name: 'New: logs that change lanes', gap: 1.7, speed: 6.6, gold: 1, turn: 1 }, { from: 48, name: 'New: white water, very fast', gap: 1.5, speed: 8.6, gold: 1, pair: 1 },
        { from: 68, name: 'New: everything at once', gap: 1.4, speed: 7.6, gold: 1, pair: 1, duck: 1, turn: 1 }] } };

  D.PLAYER = { speed: 6, cap: 8, capPer: 2, dmg: 1, axeMult: 1.45, swing: 0.42, reach: 1.75, xfer: 0.07, bootsPer: 0.08, start: [0, 5.5] };
  D.HELPER = { speed: 3.8, cap: 5, chop: 2.2, crewSpeed: 0.12, bagsPer: 2, forkCap: 4, forkSpeed: 0.85, bossSpeed: 4.6 };
  // operators (sawyer, carpenter) stand at their machine: while they work it runs faster and what it makes is worth more
  D.OP = { speed: 1.5, value: 1.5 };
  // SLACKING. Every helper (not the foreman) now and then stops to nap, play on their phone or lean on their axe: their
  // work stops until you walk up to them (wakeR) or `dur` seconds pass. Woken, they hurry at x2 for `burst` seconds.
  // A helper slacks once every `every` seconds of play (a random time between the two), times (1 + Coffee stand level),
  // times 2 with Faster Crews, times (crew size / 2) once there are more than two (so a big camp sees about one
  // slacker every half minute to a minute, not a constant stream). With a Coffee stand, `brk` of the slacks are a proper coffee break instead: they walk
  // to the stand, sit for `brkT` seconds and go back by themselves. A foreman walks over and wakes slackers.
  // Never while you are away or in skipTime: away pay counts every helper as working.
  D.SLACK = { every: [60, 120], first: [40, 80], dur: 20, wakeR: 1.8, burst: 6, burstMult: 2, brk: 0.5, brkT: 7 };
  // per level: machine speed +25%, market prices +50%, trees grow back 5% faster, everything sells for 5% more, furniture
  // for another 8% more. The last three are the long ladders of the later areas, so there is always something near to buy.
  D.UPG = { spd: 0.25, price: 0.5, nursery: 0.05, kiln: 0.05, carve: 0.08 };
  // PADS never take money by themselves: the button (E) puts it in, over `time` seconds (core.putIn). Only small change, a
  // level that costs less than `share` of your cash, is bought just by standing still: after `still` seconds, then one every `next`.
  D.PAY = { still: 1, time: 0.5, next: 0.33, share: 0.05 };
  D.OFFLINE = { eff: 0.5, cap: 10800, pro: 21600 };   // away pay: 50% for up to 3 h; Idle Pro 100% for up to 6 h
  // back: minutes of play until a new camp sells as much a second as this one, by what this one earned: [up to, from, to]. Measured with
  // test.js's bot, which never stops to look (10 to 14 minutes after camps of 17 to 100 minutes, 26 to 31 after two late ones); 'to' is for people
  // far, worth, stall: when the game says it is time for one (core.campTime). It would double sales and the next big thing is `far` minutes of
  // income away; or it is worth half as much again and that is over an hour away (`stall`). Until 25 December 2026 there was only the first: a
  // scripted player who does what the game says sat at x1.8 for days, with two things or fewer to buy in 25 to 30 of 72 visits (now 10 to 13)
  D.LEGACY = { far: 8, worth: 0.5, stall: 60, back: [[1e10, 10, 25], [Infinity, 25, 50]], unit: 1e6, per: 0.1, pow: 0.3, stone: [-10.4, 10.45], zone: [-7.9, 10.4], stop: 0.6 };  // points = floor(10 (run / unit)^pow); each +10% income. stop: seconds you stand on the star spot before its card opens
  // LEGACY UPGRADES, kept for good. Every Legacy point earned is also a seed to spend here (spending seeds never lowers
  // the income bonus). Cost of the next level = c x 2^level seeds. What each does (per level) is in core.js `lup()`:
  // start: cash, now and at the start of every new camp (cash[level - 1]). friends: a lumberjack, then a carrier too, then
  // a cashier, now and in every new camp. arms: your axe +50% and your stack +4. crew: helpers 20% faster. roots: trees grow back 20%
  // faster. word: customers arrive 20% sooner. fortune: +25% on every sale (the one that never runs out of levels soon).
  D.LUP = [
    { id: 'start',   name: 'Head start',    desc: 'You get {v} now, and in every new camp',            c: 3, max: 7, cash: [300, 3e3, 3e4, 3e5, 3e6, 3e7, 3e8] },
    { id: 'friends', name: 'Old friends',   desc: 'A lumberjack, a carrier, a cashier: one more each level, now and in every new camp',   c: 5, max: 3 },
    { id: 'arms',    name: 'Strong arms',   desc: 'Your axe hits 50% harder and you carry 4 more', c: 4, max: 6, dmg: 0.5, cap: 4 },
    { id: 'crew',    name: 'Seasoned crew', desc: 'Helpers work 20% faster',                        c: 4, max: 6, per: 0.2 },
    { id: 'roots',   name: 'Deep roots',    desc: 'Trees grow back 20% faster',                     c: 3, max: 6, per: 0.2 },
    { id: 'word',    name: 'Word of mouth', desc: 'Customers arrive 20% sooner',                    c: 3, max: 6, per: 0.2 },
    { id: 'fortune', name: 'Good name',     desc: 'Everything sells for 25% more',                  c: 8, max: 25, per: 0.25 }
  ];
  // THE COUNTER. Customers walk in from the road and queue at the counter (west of the Sell spot). Stand on the Sell spot
  // to serve them one at a time (`serve` s each, the ring over the counter): each buys an order of planks (`plank`
  // range) or furniture (`furn`), taken from your stack first, then the stock shelf (where carriers drop what they
  // bring). The money lands on the counter's cash pile. A hired cashier serves when you're not there, slower
  // (`cashServe` s). Arrivals: one every `every` s, faster with Bigger sign (+`signPer` each), Advertising (+`adsPer`)
  // and each extra open area (+`areaPer`); the line holds `line` + Bigger sign level + extra areas, up to `lineMax`.
  // Orders grow with Advertising (+`adsOrder` each) and areas (+`areaOrder`). Serving speed: x`tillPer` each level.
  // Each customer asks for one wood they can see growing (fancier woods are asked for less often); with none of it on
  // hand they settle for any wood after `woodWait` s, and for the other kind of thing after `patience` s (after `woodWait`
  // when you serve them yourself: the first armful of furniture met a line that had all come for planks, a minute without a sale).
  // Away, the line keeps coming and the cashier serves it; before there is one, the lumberjacks and carriers do, at
  // `crewServe` of a cashier's pace (no lumberjack or no carrier: nothing is sold while away).
  D.SHOP = { woodFade: 0.4, serve: 1.0, cashServe: 1.4, crewServe: 0.5, tillPer: 0.9, every: 2.4, line: 4, lineMax: 8, signPer: 0.15, adsPer: 0.25, adsOrder: 0.3,
    areaPer: 0.25, areaOrder: 1.5, plank: [3, 7], furn: [2, 3], furnShare: 0.4, opening: 6, stock: 60, walk: 2.6, patience: 12, woodWait: 4, start: 2,
    spawn: [2.9, 15.5], road: [2.9, 4.0], counter: [6.3, 2.2], stockAt: [8.5, 4.3],
    // one straight line, west from the counter, a step apart; new customers come up the road from the bridge (spawn), then
    // into line. lanes: how far from the middle of the road they walk, coming and going, so the two never meet
    lanes: [-0.4, 0.5],
    slots: [[5.25, 2.6], [4.3, 2.6], [3.35, 2.6], [2.4, 2.6], [1.45, 2.6], [0.5, 2.6], [-0.45, 2.6], [-1.4, 2.6]] };
  // Where helpers stand. shelf, dock: each carrier's and each forklift's own place behind the truck, where they hand over
  // what they bring and wait for more, so the front of the stall is left to you and the customers (seven and five: as many
  // as every Extra Hands pass can bring).
  D.SPOTS = { cashier: [7.0, 1.1], bossIdle: [-1.6, 0.9], bench: [-8.75, 5.95], stand: [-11, 5.4],
    shelf: [[9.9, 0.5], [10.65, 0.5], [11.4, 0.5], [12.15, 0.5], [10.25, -0.25], [11.0, -0.25], [11.75, -0.25]],
    dock: [[13.3, 2.0], [13.3, 0.0], [11.2, -1.5], [13.3, -2.0], [11.2, -3.3]] };
  // the most a camp could hire past a pad's max with the old Extra Hands passes (it keeps them)
  D.EXTRA = 3;
  // what the shop's passes do past their name (core.js setPerks). grow: Faster Crews, trees back x1.5. gold, goldEvery:
  // Golden Axe, every 4th tree's logs worth double (still under the next wood: each is 5x the last, and machines add at
  // most x2.25). What every sale pays more with tip: Auto-Collect, yards: Bigger Yards, hands: each Extra Hands.
  D.PERK = { grow: 1.5, gold: 2, goldEvery: 4, tip: 1.6, yards: 1.2, hands: 1.2 };
  // BIG ORDERS, once the workshop stands: somebody wants so many pieces, everything sold while you play counts, and the
  // finished order pays a bonus. Each is as many as the last one's pace sells in `secs` seconds of play, so one is always
  // finished within a visit, also late in a camp when the next pad is a day of saving away. pay: seconds of income.
  // WHO IS NEXT. Once the Autumn Hills are open, two shops ask at the end of each order: the first gets what it always got, the
  // other wants something special (kinds, in turn: k only this kind of thing, x how many times as many pieces, pay seconds of
  // income, secs: the time it must be done in, or it pays `late`). For `pick` seconds you can change to the other one; if you do nothing,
  // the first one it is, and what you sold meanwhile counts for either. Every order for a shop makes the next one for it pay
  // `loyal` more, up to `most` of them, and after signs[0], signs[1], signs[2] orders its sign over the river gets better.
  D.ORDER = { secs: 240, first: 40, min: 20, max: 5000, pay: 60, who: ['the school', 'the bakery', 'the boat yard', 'the farm', 'the hotel', 'the fire station', 'the library', 'the music shop'],
    pick: 30, loyal: 0.05, most: 10, signs: [3, 8, 16], ico: ['🏫', '🥐', '⛵', '🐄', '🏨', '🚒', '📚', '🎺'],
    kinds: [{ k: 'furn', x: 1, pay: 75 }, { k: '', x: 1, pay: 95, secs: 200, late: 40 }, { k: '', x: 2.5, pay: 165 }, { k: 'plank', x: 1, pay: 75 }] };
  // your own work (core.js, WORK BY HAND): each second of it brings at least `share` of the camp's average income on top of the wood itself,
  // paid when the work leads to something and for `max` seconds at most, so whoever works earns about 1.3 to 1.5 times what somebody does
  // who only stands there, in a grown camp too (measured: 1.07 to 1.23 without it)
  D.HAND = { share: 0.33, max: 20, rest: 40 };   // rest: standing at the counter counts for so long after your last step
  // CAMP BADGES (js/badges.js): twelve things to count, each with levels without end: the first at the counts in `at`, then one every
  // `step`. per: what a level adds to every sale for good; sec: seconds of income it pays at once, and `most` of them if many come at
  // once; near: how far along the goal box starts to speak of it (never of the `late` ones, which go by the day or the camp).
  D.BADGE = { per: 0.01, sec: 180, most: 5, near: 0.85 };
  D.BADGES = [
    { id: 'chop',  ico: '🪓', name: 'Timber!',         text: 'Trees you felled',             at: [50, 150, 300, 600, 1000, 1500], step: 600 },
    { id: 'log',   ico: '🪵', name: 'Log hauler',      text: 'Logs you brought in', at: [100, 300, 600, 1200, 2000, 3000], step: 1200 },
    { id: 'serve', ico: '🛎️', name: 'Good service',    text: 'Customers you served',         at: [50, 150, 300, 600, 1000, 1500, 2200], step: 1200 },
    { id: 'order', ico: '📦', name: 'Big orders',      text: 'Big orders finished',          at: [5, 15, 30, 50, 75], step: 30 },
    { id: 'wake',  ico: '⏰', name: 'Rise and shine',  text: 'Helpers you woke up',          at: [5, 15, 30, 50, 80], step: 40 },
    { id: 'job',   ico: '📋', name: 'Job well done',   text: "Today's jobs done",            at: [3, 9, 18, 30], step: 12, late: 1 },
    { id: 'house', ico: '🏠', name: 'House builder',   text: 'Treehouse pieces built',       at: [3, 8, 13, 22, 28, 33, 38, 44], step: 1e9, late: 1 },
    { id: 'boat',  ico: '⛵', name: 'All aboard',      text: 'Boats you loaded',             at: [2, 6, 12, 24], step: 12 },
    { id: 'giant', ico: '🌳', name: 'Giant feller',    text: 'Giant trees cut',              at: [3, 10, 25, 50], step: 30 },
    { id: 'catch', ico: '🌊', name: 'River catcher',   text: 'Logs caught in the river',     at: [30, 100, 250, 500, 900, 1400], step: 600 },
    { id: 'camp',  ico: '⭐', name: 'Fresh start',     text: 'New camps started',            at: [1, 3, 6, 10, 15], step: 5, late: 1 },
    { id: 'lodge', ico: '🏨', name: 'Lodge keeper',    text: 'Great Lodge parts built',      at: [1, 6, 12, 18, 24], step: 6, late: 1 }
  ];
  D.INC = 300;            // S.inc, the average income: over how many seconds of play
  D.BAL = 3;              // the price list saves are stamped with (core.js oldPrices)

  if (typeof module !== 'undefined' && module.exports) module.exports = D;
  else { root.HW = root.HW || {}; root.HW.DATA = D; }
})(typeof window !== 'undefined' ? window : globalThis);
