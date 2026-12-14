/*
 * Heartwood: everything that is a number or a name lives here, as plain data (HW.DATA). core.js runs the economy from
 * it; world.js and models.js draw it. Change a price, a species or a region here, not in the engine.
 * Prices and values are our own game numbers, tuned with the bot in the README; they are not real timber prices.
 */
(function (root) {
  'use strict';
  var D = {};

  // ---- tree species. hp: hits of damage to fell; yield: logs per tree; grow: seconds from stump to mature at
  // forestry level 0; value: $ per raw log; tier: the lowest tool tier that can cut it; w: how often it regrows.
  D.SPECIES = {
    pine:      { name: 'Pine',      hp: 6,    yield: 3,  grow: 40,  value: 3,    tier: 1, w: 0.5,  product: 'Crates',           look: 'pine' },
    birch:     { name: 'Birch',     hp: 9,    yield: 3,  grow: 50,  value: 5,    tier: 1, w: 0.33, product: 'Flooring',         look: 'birch' },
    oak:       { name: 'Oak',       hp: 18,   yield: 4,  grow: 80,  value: 12,   tier: 2, w: 0.17, product: 'Furniture',        look: 'oak' },
    maple:     { name: 'Maple',     hp: 50,   yield: 4,  grow: 90,  value: 25,   tier: 3, w: 0.5,  product: 'Fine furniture',   look: 'maple' },
    cedar:     { name: 'Cedar',     hp: 80,   yield: 5,  grow: 110, value: 45,   tier: 3, w: 0.33, product: 'Shingles',         look: 'cedar' },
    walnut:    { name: 'Walnut',    hp: 150,  yield: 5,  grow: 140, value: 80,   tier: 4, w: 0.17, product: 'Cabinets',         look: 'walnut' },
    redwood:   { name: 'Redwood',   hp: 1400, yield: 12, grow: 220, value: 300,  tier: 5, w: 0.5,  product: 'Beams',            look: 'redwood' },
    ironbark:  { name: 'Ironbark',  hp: 3200, yield: 10, grow: 260, value: 700,  tier: 6, w: 0.33, product: 'Engineered timber', look: 'ironbark' },
    elderwood: { name: 'Elderwood', hp: 6500, yield: 12, grow: 320, value: 1500, tier: 7, w: 0.17, product: 'Heirloom pieces',  look: 'elderwood' }
  };

  // rare finds: when a tree regrows it may come back as one of these (odds shown in the Journal). A rare tree pays a
  // bonus sale of mult x its normal logs the moment it falls, on top of its ordinary logs.
  D.RARE = [
    { id: 'golden',  name: 'Golden-bark', odds: 40,  mult: 5 },
    { id: 'ancient', name: 'Ancient',     odds: 160, mult: 15 }
  ];

  // ---- tools. The player's own tool, and the kit the crews are issued (crews hit at CREW_DPS x the tool's rate).
  // dmg per strike every `every` seconds. kind: axe (swing), saw (chainsaw, continuous), rig (a harvester you drive).
  D.TOOLS = [
    { name: 'Basic axe',              kind: 'axe', dmg: 1,    every: 0.6,  cost: 0 },
    { name: 'Reinforced axe',         kind: 'axe', dmg: 2,    every: 0.55, cost: 20 },
    { name: 'Steel axe',              kind: 'axe', dmg: 4,    every: 0.5,  cost: 250 },
    { name: 'Logging axe',            kind: 'axe', dmg: 8,    every: 0.45, cost: 2500 },
    { name: 'Chainsaw',               kind: 'saw', dmg: 6,    every: 0.15, cost: 20000 },
    { name: 'Industrial chainsaw',    kind: 'saw', dmg: 16,   every: 0.15, cost: 150000 },
    { name: 'Racing chainsaw',        kind: 'saw', dmg: 45,   every: 0.15, cost: 1.2e6 },
    { name: 'Compact harvester',      kind: 'rig', dmg: 300,  every: 0.25, cost: 1e7 },
    { name: 'Forestry harvester',     kind: 'rig', dmg: 900,  every: 0.25, cost: 8e7 },
    { name: 'Autonomous harvester',   kind: 'rig', dmg: 3000, every: 0.25, cost: 6e8 }
  ];
  D.CREW_DPS = 0.6;

  // ---- departments. Each has a level L (0 = not started). Cost of the next level = c0 x g^(L-1) x the region's
  // cost multiplier (Tycoon.cost). rate(L) = p0 x h^(L-1) x 2^(milestones passed) x bonuses.
  D.MILESTONES = [10, 25, 50, 100, 200, 400, 800];
  D.DEPTS = [
    { id: 'forestry',  name: 'Forestry',  icon: 'sprout', c0: 60,    g: 1.12, h: 1.05, unit: 'growth',
      what: 'Planters and a nursery: trees grow back faster, more of them, and each gives more logs.' },
    { id: 'harvest',   name: 'Lumberjacks', icon: 'axe', c0: 30,    g: 1.13, h: 1.07, unit: 'trees',
      what: 'Lumberjacks walk to ripe trees and fell them. More levels: harder hits, faster walking, more crew.' },
    { id: 'transport', name: 'Haulage',   icon: 'truck', c0: 45,    g: 1.12, h: 1.10, unit: 'logs',
      what: 'Moves logs from the forest pile to the mill and the yard. Wheelbarrow, cart, pickup, logging truck.' },
    { id: 'sawmill',   name: 'Sawmill',   icon: 'saw',   c0: 500,   g: 1.13, h: 1.10, unit: 'logs',
      what: 'Saws logs into planks: two planks per log, each worth as much as the log, so sawn wood sells for twice as much.' },
    { id: 'factory',   name: 'Workshop',  icon: 'chair', c0: 18000, g: 1.14, h: 1.10, unit: 'planks',
      what: 'Turns four planks into one finished piece: crates, flooring, furniture. Twice the planks’ value.' },
    { id: 'sales',     name: 'Lumber yard', icon: 'coin', c0: 25,   g: 1.12, h: 1.10, unit: 'loads',
      what: 'Sells what reaches the yard: raw logs, planks and goods. Capacity is in log loads a second.' }
  ];
  // the tier names drawn for each department as its level rises (also the vehicle/machine shown)
  D.STAGES = {
    transport: [[1, 'Wheelbarrow'], [10, 'Handcart'], [25, 'Pickup truck'], [50, 'Logging truck'], [100, 'Log trailer rig'], [200, 'Freight train']],
    sales:     [[1, 'Roadside stand'], [10, 'Lumber store'], [25, 'Warehouse'], [50, 'Distribution depot'], [100, 'Export terminal']],
    sawmill:   [[1, 'Bench saw'], [25, 'Twin saw line'], [100, 'Automated mill']],
    factory:   [[1, 'Workshop'], [25, 'Furniture factory'], [100, 'Design studio']],
    harvest:   [[1, 'Lumberjack'], [25, 'Logging crew'], [100, 'Harvester crew']],
    forestry:  [[1, 'Planter'], [25, 'Nursery'], [100, 'Tree farm']]
  };

  // ---- one-off builds in each region (cost x region multiplier). Each does something real (fx), and draws a building.
  D.BUILDS = [
    { id: 'shed',     name: 'Tool shed',      cost: 120,    fx: 'Tools cost 10% less',               need: null },
    { id: 'yard',     name: 'Storage yard',   cost: 350,    fx: 'Every log pile and stack holds twice as much', need: null },
    { id: 'road',     name: 'Dirt road',      cost: 500,    fx: 'Haulage trips 25% faster',           need: { dept: 'transport', level: 1 } },
    { id: 'bunk',     name: 'Bunkhouse',      cost: 1800,   fx: 'One more lumberjack on the crew',    need: { dept: 'harvest', level: 5 } },
    { id: 'green',    name: 'Greenhouse',     cost: 6000,   fx: 'Trees grow back 50% faster',         need: { dept: 'forestry', level: 5 } },
    { id: 'gravel',   name: 'Gravel road',    cost: 40000,  fx: 'Haulage trips 50% faster again',     need: { build: 'road' } },
    { id: 'office',   name: 'Company office', cost: 150000, fx: 'Everything sells for 10% more',      need: { dept: 'sales', level: 25 } },
    { id: 'rail',     name: 'Rail siding',    cost: 2.5e6,  fx: 'The yard can sell twice as much',    need: { dept: 'sales', level: 50 } }
  ];

  // ---- managers: one per department per region. Hiring one means the department keeps working while you are away
  // (offline earnings), adds a passive +10%, and gives an ability with a cooldown. The Accountant is company-wide.
  D.MANAGERS = {
    harvest:   { name: 'The Forester',        cost: 400,   ability: 'Double felling speed',     mult: 2, dur: 30, cd: 180 },
    forestry:  { name: 'The Botanist',        cost: 900,   ability: 'Trees grow 4× as fast', mult: 4, dur: 60, cd: 240 },
    transport: { name: 'The Logistics Chief', cost: 700,   ability: 'Triple haulage',           mult: 3, dur: 30, cd: 180 },
    sawmill:   { name: 'The Mill Master',     cost: 6000,  ability: 'Double sawing speed',      mult: 2, dur: 45, cd: 200 },
    factory:   { name: 'The Industrial Engineer', cost: 90000, ability: 'Double workshop output', mult: 2, dur: 45, cd: 240, passive: 0.25 },
    sales:     { name: 'The Sales Director',  cost: 1500,  ability: 'Prices +50%',              mult: 1.5, dur: 40, cd: 240 }
  };
  D.ACCOUNTANT = { name: 'The Accountant', cost: 5000, ability: 'Upgrades 40% off', mult: 0.6, dur: 60, cd: 300 };

  // ---- regions. cost: to open it (paid once, kept until Legacy). mult: price multiplier for everything bought there.
  // twist: what is different about working there (read by core.js).
  D.REGIONS = [
    { id: 'valley', name: 'Pinewood Valley', cost: 0, mult: 1, species: ['pine', 'birch', 'oak'], spots: 24,
      blurb: 'A sunny valley of pine, birch and oak. Where it all starts.', twist: '' },
    { id: 'amber', name: 'Amberfall Hills', cost: 40000, mult: 9, species: ['maple', 'cedar', 'walnut'], spots: 24,
      blurb: 'Autumn hills of maple, cedar and walnut. Steep tracks slow every haul: build the flume.', twist: 'hills' },
    { id: 'giant', name: 'Giantwood Reach', cost: 6e6, mult: 140, species: ['redwood', 'ironbark', 'elderwood'], spots: 16,
      blurb: 'Misty giants hundreds of years old. Chainsaws only, and they grow back slowly: forestry is everything.', twist: 'giants' }
  ];
  // Amberfall's extra build: the flume floats logs down the stream
  D.FLUME = { id: 'flume', name: 'Log flume', cost: 3000, fx: 'Logs float down to the mill: haulage twice as fast', need: null };

  // ---- Legacy (prestige): points = floor(10 x sqrt(this run's earnings / $1M)).
  D.LEGACY_UNIT = 1e6;
  D.LEGACY = [
    { id: 'growth',  name: 'Deep roots',      fx: 'Trees grow 20% faster',             cost: 2,  g: 1.6, max: 20 },
    { id: 'yield',   name: 'Heartwood seed',  fx: 'Every tree gives 10% more logs',    cost: 3,  g: 1.6, max: 20 },
    { id: 'price',   name: 'Good name',       fx: 'Everything sells for 10% more',     cost: 3,  g: 1.6, max: 25 },
    { id: 'haul',    name: 'Old roads',       fx: 'Haulage 15% faster',                cost: 2,  g: 1.6, max: 20 },
    { id: 'tool',    name: 'Family tools',    fx: 'Start with the next tool already bought', cost: 5, g: 2.2, max: 6 },
    { id: 'crew',    name: 'Loyal crews',     fx: 'Each region opens with Lumberjacks, Haulage and Yard at +5 levels', cost: 4, g: 1.9, max: 8 },
    { id: 'offline', name: 'Night shift',     fx: 'Offline earnings +10% efficiency',  cost: 4,  g: 1.9, max: 5 },
    { id: 'thrift',  name: 'Thrift',          fx: 'Department upgrades 4% cheaper',    cost: 5,  g: 2.0, max: 5 },
    { id: 'chiefs',  name: 'Seasoned chiefs', fx: 'Manager abilities last 25% longer', cost: 4,  g: 1.9, max: 4 },
    { id: 'banner',  name: 'Company colours', fx: 'Green and gold banners and roofs at every camp', cost: 6, g: 1, max: 1 }
  ];

  // ---- contracts: sell N of something (raw logs, planks or goods of a species). Reward = N x value x REWARD.
  D.CONTRACT_REWARD = 1.2;
  D.CLIENTS = ['Harbour Builders', 'Millbrook Joinery', 'North Rail Co.', 'Linden Homes', 'Brightwater School', 'Copperleaf Hotel', 'Fernside Farm Co-op', 'Old Quarry Theatre'];

  // ---- offline
  D.OFFLINE = { eff: 0.5, cap: 86400 };

  root.HW = root.HW || {};
  root.HW.DATA = D;
  if (typeof module !== 'undefined' && module.exports) module.exports = D;
})(typeof window !== 'undefined' ? window : globalThis);
