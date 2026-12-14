/*
 * Heartwood numbers and map. Everything the economy (core.js) and the forest (world.js) read lives here, so balancing is
 * one file. Ground is the x/z plane (x to the right, z towards the camera); 1 unit is about a metre.
 *
 * THE LOOP. Trees drop logs (LOG value = species v). The sawmill turns a log into a plank (x3), the workshop a plank into
 * furniture (x3 again). The market buys planks and furniture; the money lands on its counter for you to pick up.
 * PADS are the dashed squares on the ground: stand on one and your cash runs into it; full, it builds what it names.
 * A pad with max > 1 is an upgrade that comes back with the next level's price (cost = c x g^level).
 * req: pads that must be finished first (any level), or '@sold' (after your first sale).
 */
(function (root) {
  'use strict';
  var D = {};

  D.SPECIES = {
    pine:    { name: 'Pine',    hp: 3,   logs: 3, v: 1,   regrow: 5,  r: 0.45 },
    oak:     { name: 'Oak',     hp: 9,   logs: 3, v: 5,   regrow: 9,  r: 0.55 },
    maple:   { name: 'Maple',   hp: 24,  logs: 4, v: 30,  regrow: 11, r: 0.55 },
    redwood: { name: 'Redwood', hp: 70,  logs: 6, v: 200, regrow: 14, r: 0.8 }
  };
  // what each kind of item is worth, times its log's value
  D.KINDS = { log: { name: 'Logs', mult: 1 }, plank: { name: 'Planks', mult: 3 }, furn: { name: 'Furniture', mult: 9 } };

  // walkable areas; the meadow is open from the start, the rest open with their pad
  D.AREAS = [
    { id: 'meadow',   name: 'Sunny Meadow',   rect: [-12, 12, -10, 12] },
    { id: 'forest',   name: 'Oak Forest',     rect: [12, 34, -12, 12],  pad: 'forest' },
    { id: 'hills',    name: 'Autumn Hills',   rect: [-34, -12, -12, 12], pad: 'hills' },
    { id: 'redwoods', name: 'Giant Redwoods', rect: [-16, 16, -38, -10], pad: 'redwoods' }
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
    { a: 'redwoods', sp: 'redwood', x: 10, z: -25 }, { a: 'redwoods', sp: 'redwood', x: -7, z: -28.5 }, { a: 'redwoods', sp: 'redwood', x: 2.5, z: -31 }
  ];

  // machines. in / out: where you drop and pick up (zone radius ZONE). body: the building [x0, x1, z0, z1], solid.
  // t: seconds per item at level 0. cap: how many items wait at the input; outCap: how many fit on the output pile.
  D.STATIONS = {
    saw:  { name: 'Sawmill',  from: 'log',   to: 'plank', in: [-1.5, -3], out: [5.5, -3], body: [0.2, 3.8, -7.6, -4.6], t: 0.45, cap: 24, outCap: 30, area: 'meadow', spd: 'saw' },
    shop: { name: 'Workshop', from: 'plank', to: 'furn',  in: [15.5, 4], out: [22.5, 4],  body: [17.2, 20.8, 5.2, 8.4],  t: 1.1, cap: 24, outCap: 30, area: 'forest', req: 'workshop', spd: 'shopspd' }
  };
  D.MARKET = { name: 'Market', sell: [7.5, 2.6], cash: [7.5, 7.2], body: [9.2, 12, 1.6, 8.2], take: ['furn', 'plank'] };
  D.ZONE = 1.45;          // radius of a drop / pick-up / cash zone
  D.PADR = 1.15;          // half the side of a pad square

  // pads: id, what it is, where, the area it sits in, what it needs, its price (c, growth g, max levels)
  D.PADS = [
    { id: 'trees1',   kind: 'trees',  name: 'More trees',          x: -6.6, z: -2.4, a: 'meadow',   req: ['@sold'],    c: 12 },
    { id: 'pack',     kind: 'pack',   name: 'Backpack',     x: -4.4, z: 10.2,   a: 'meadow',   req: ['@sold'],    c: 20,    g: 1.55, max: 20 },
    { id: 'axe',      kind: 'axe',    name: 'Axe',         x: -0.9,  z: 10.2,   a: 'meadow',   req: ['jack1'],    c: 30,    g: 1.75, max: 15 },
    { id: 'boots',    kind: 'boots',  name: 'Boots',        x: 2.6,    z: 10.2,   a: 'meadow',   req: ['jack1'],    c: 40,    g: 1.65, max: 12 },
    { id: 'jack1',    kind: 'jack',   name: 'Hire a lumberjack',   x: -2.4, z: 1.2,  a: 'meadow',   req: ['trees1'],   c: 35,    g: 10,   max: 2, grove: 'meadow' },
    { id: 'saw',      kind: 'spd',    name: 'Saw speed',          x: 2,    z: -1.3, a: 'meadow',   req: ['jack1'],    c: 60,    g: 1.7,  max: 25, st: 'saw' },
    { id: 'carry',    kind: 'carry',  name: 'Hire a carrier',      x: 5.6,  z: 0,    a: 'meadow',   req: ['jack1'],    c: 120,   g: 7,    max: 4 },
    { id: 'cashier',  kind: 'cashier', name: 'Hire a cashier',     x: 4.6,  z: 6.4,  a: 'meadow',   req: ['carry'],    c: 200},
    { id: 'price',    kind: 'price',  name: 'Prices',       x: 9.8, z: 10.2,   a: 'meadow',   req: ['jack1'],    c: 50,   g: 2, max: 25 },
    { id: 'crew',     kind: 'crew',   name: 'Crew training',      x: 6.1,  z: 10.2,   a: 'meadow',   req: ['carry'],    c: 400,   g: 1.9,  max: 15 },
    { id: 'forest',   kind: 'area',   name: 'Open the Oak Forest', x: 10.4, z: -5,   a: 'meadow',   req: ['jack1'],    c: 400,   area: 'forest' },
    { id: 'workshop', kind: 'build',  name: 'Build the workshop',  x: 19,   z: 6.8,  a: 'forest',   req: ['forest'],   c: 1500,  st: 'shop' },
    { id: 'jack2',    kind: 'jack',   name: 'Hire a lumberjack',   x: 15,   z: -1.8, a: 'forest',   req: ['forest'],   c: 1200,  g: 10,   max: 2, grove: 'forest' },
    { id: 'shopspd',  kind: 'spd',    name: 'Workshop speed',     x: 19,   z: 1.4,  a: 'forest',   req: ['workshop'], c: 4000,  g: 1.6,  max: 25, st: 'shop' },
    { id: 'hills',    kind: 'area',   name: 'Open the Autumn Hills', x: -10.4, z: 7.6, a: 'meadow', req: ['workshop'], c: 8000, area: 'hills' },
    { id: 'jack3',    kind: 'jack',   name: 'Hire a lumberjack',   x: -15,  z: 8,    a: 'hills',    req: ['hills'],    c: 20000, g: 10,   max: 2, grove: 'hills' },
    { id: 'redwoods', kind: 'area',   name: 'Open the Giant Redwoods', x: -2.4, z: -8.4, a: 'meadow', req: ['hills'], c: 100000, area: 'redwoods' },
    { id: 'jack4',    kind: 'jack',   name: 'Hire a lumberjack',   x: 4.6,  z: -12.5, a: 'redwoods', req: ['redwoods'], c: 250000,  g: 10,   max: 2, grove: 'redwoods' }
  ];

  D.PLAYER = { speed: 6, cap: 6, capPer: 2, dmg: 1, axeMult: 1.45, swing: 0.42, reach: 1.75, xfer: 0.07, bootsPer: 0.08, start: [0, 5.5] };
  D.HELPER = { speed: 3.6, cap: 4, chop: 2.6, crewSpeed: 0.12 };
  D.UPG = { spd: 0.25, price: 0.5 };                     // per level: machine speed +25%, market prices +50%
  D.PAY = { delay: 0.3, time: 0.9, min: 4 };             // pads: wait before paying, seconds to fill an affordable pad, min $/s
  D.OFFLINE = { eff: 0.5, cap: 86400 };
  D.LEGACY = { unit: 1e6, per: 0.1, stone: [-9.8, 9.6], zone: [-7.3, 10.3] };  // points = floor(10 sqrt(run / unit)); each +10% income
  D.SPOTS = { carrierIdle: [3.5, 1.5], cashier: [9, 7.2] };

  if (typeof module !== 'undefined' && module.exports) module.exports = D;
  else { root.HW = root.HW || {}; root.HW.DATA = D; }
})(typeof window !== 'undefined' ? window : globalThis);
