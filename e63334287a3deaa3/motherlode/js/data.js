/*
 * Motherlode: everything that is a number or a name, as data. core.js reads it; nothing here runs.
 * Loads in node (module.exports) and in the page (window.MLData).
 *
 * Units: ore is counted in tonnes (t), time in seconds, depth in virtual metres (one shaft every SHAFT_M metres).
 * Prices are in each mine's own cash.
 */
(function (root) {
  'use strict';
  var D = {};

  D.SHAFT_M = 25;            // metres between shafts (shaft k sits at k * SHAFT_M below the surface, k from 1)
  D.MAX_LEVEL = 400;         // levels per shaft / lift / yard / smelter / racks before the Charter extends it
  D.OFFLINE_EFF = 0.5;       // offline efficiency before research and the Charter
  D.OFFLINE_CAP = 24 * 3600; // most seconds paid for while away

  // Milestones: crossing one doubles that department's output (2^passed), adds a worker where the list says so,
  // and changes the gear. Data-driven: the UI shows the next one and what it brings.
  D.MS = [10, 25, 50, 100, 200, 300, 400, 500, 600, 800, 1000];
  D.SHAFT_GEAR = [           // shaft level at which the miners' equipment changes (visual and named)
    { at: 1, id: 'pick', name: 'Pickaxes' },
    { at: 10, id: 'steel', name: 'Steel picks and lamps' },
    { at: 50, id: 'drill', name: 'Powered drills' },
    { at: 100, id: 'heavy', name: 'Heavy-duty drills' },
    { at: 200, id: 'machine', name: 'Mining machines' },
    { at: 400, id: 'robot', name: 'Robotic drills' }
  ];
  D.MINER_AT = [5, 25, 50, 100, 200, 400];   // a new miner joins the shaft at these levels (1 + passed, up to 7)
  D.WORKER_AT = [8, 25, 50, 100, 200, 400];  // the same for warehouse workers

  // Department economics: rate(L) = base * h^(L-1) * 2^(milestones passed) * bonuses; cost(L) = c0 * g^(L-1)
  D.SHAFT = { h: 1.07, g: 1.15, cycle: 4.0, binSec: 30 };   // binSec: the bin holds this many seconds of output
  D.LIFT = { base: 6, h: 1.07, g: 1.14, c0: 14, speed: 20, speedMax: 3, load: 0.9, unload: 0.9 };
  D.YARD = { base: 1.5, h: 1.07, g: 1.15, c0: 16, trip: 4.0, storeSec: 12 };
  D.SMELT = { base: 2, h: 1.07, g: 1.15, c0: 1500, barMult: 2.2 };   // Golden Canyon
  D.RACK = { base: 30, h: 1.07, g: 1.14, c0: 4000, thaw: 18 };      // Frostpeak: tonnes on the racks, seconds to thaw

  // Shaft opening prices: shaft 2 costs `first`, and each one after costs (a + b * i) times the one before, so the
  // step grows as you go deeper (x9.6, x10.2, ... in Greenfield). Rounded to two significant figures.
  function ladder(n, first, a, b) {
    var out = [0], c = first;
    for (var i = 1; i < n; i++) { var p = Math.pow(10, Math.floor(Math.log10(c)) - 1); out.push(Math.round(c / p) * p); c *= a + b * i; }
    return out;
  }

  // Regions (mines). valueMult scales every ore's price there; unlockFrom: which mine's cash pays to open it.
  // twist: the one new thing each region adds (see core.js).
  D.REGIONS = [
    {
      id: 'greenfield', name: 'Greenfield Mine', short: 'Greenfield', unlock: 0, unlockFrom: -1, unit: 1e6, valueMult: 1, twist: null,
      blurb: 'Rolling hills over coal seams. Every deeper shaft finds something rarer.',
      look: { sky: [0x8fc4ec, 0xe6f0f2], grass: 0x6e9a4a, hill: 0x5f8a45, peak: 0x8c8f94, snow: 0xf2f4f6, rock: [0x6b5442, 0x5c4a3c, 0x4f4744], fog: 0xcfe0ea },
      ores: ['coal', 'copper', 'iron', 'silver', 'gold', 'platinum', 'emerald', 'ruby', 'diamond', 'titanium', 'rareearth', 'amethyst', 'obsidian', 'deepstone', 'starcore'],
      unlocks: ladder(15, 120, 9, 0.6)
    },
    {
      id: 'canyon', name: 'Golden Canyon', short: 'Canyon', unlock: 2.5e5, unlockFrom: 0, unit: 1e8, valueMult: 1, twist: 'smelter',
      blurb: 'Red cliffs and a desert sun. A smelter on the surface turns ore into bars worth more than twice as much.',
      look: { sky: [0x7fb3e0, 0xf6dcae], grass: 0xc9925a, hill: 0xb5683d, peak: 0xa04f2e, snow: 0xe8c48a, rock: [0xa8613a, 0x8f4f30, 0x6f3e2c], fog: 0xf0d3a8 },
      ores: ['canyoncopper', 'turquoise', 'canyonsilver', 'canyongold', 'jasper', 'canyonplat', 'topaz', 'opal', 'sunstone', 'sungold'],
      unlocks: ladder(10, 4000, 13, 1.4)
    },
    {
      id: 'frost', name: 'Frostpeak', short: 'Frostpeak', unlock: 4e7, unlockFrom: 1, unit: 1e10, valueMult: 1, twist: 'thaw',
      blurb: 'High in the ice. Ore comes up frozen solid and must thaw on heated racks before it can be sold.',
      look: { sky: [0x6f8fb8, 0xdfe9f3], grass: 0xe9eff5, hill: 0xcfdbe6, peak: 0x8ea3b8, snow: 0xffffff, rock: [0x56637a, 0x48536a, 0x3b4459], fog: 0xdbe6f0 },
      ores: ['tin', 'cobalt', 'moonsilver', 'sapphire', 'aquamarine', 'frostquartz', 'glacierdia', 'rime', 'aurora', 'polarheart'],
      unlocks: ladder(10, 2e5, 14, 1.6)
    }
  ];

  // Ores. value: $ per tonne. color: the ore's own colour; glow: how much it shines (crystals, late ores).
  // hard: extraction difficulty (shown, and slows the swing a little); rarity: a word for the collection book.
  // kind: how the deposit is drawn (lump: rounded nuggets in rock, vein: metallic streaks, crystal: pointed crystals).
  // All are fictional game values; the made-up ores say so in their notes.
  D.ORES = {
    coal: { name: 'Coal', value: 1, color: 0x2a2a2e, glow: 0, kind: 'lump', hard: 1, rarity: 'Common', note: 'Black, soft and everywhere near the top.' },
    copper: { name: 'Copper', value: 4, color: 0xc46a3a, glow: 0, kind: 'vein', hard: 1, rarity: 'Common', note: 'Orange-brown streaks that turn green in the damp.' },
    iron: { name: 'Iron', value: 12, color: 0x8a4b38, glow: 0, kind: 'lump', hard: 2, rarity: 'Common', note: 'Rust-red ore, heavy in the hand.' },
    silver: { name: 'Silver', value: 45, color: 0xc9ced6, glow: 0.05, kind: 'vein', hard: 2, rarity: 'Uncommon', note: 'Bright threads in grey rock.' },
    gold: { name: 'Gold', value: 150, color: 0xf2c14e, glow: 0.12, kind: 'vein', hard: 2, rarity: 'Uncommon', note: 'Yellow flecks that catch every lamp.' },
    platinum: { name: 'Platinum', value: 600, color: 0xe3e6ea, glow: 0.1, kind: 'lump', hard: 3, rarity: 'Rare', note: 'Pale, dense and stubborn.' },
    emerald: { name: 'Emerald', value: 1200, color: 0x2fbf71, glow: 0.35, kind: 'crystal', hard: 3, rarity: 'Rare', note: 'Green crystals grown in cracks.' },
    ruby: { name: 'Ruby', value: 2500, color: 0xd8304a, glow: 0.35, kind: 'crystal', hard: 3, rarity: 'Rare', note: 'Deep red crystals.' },
    diamond: { name: 'Diamond', value: 6000, color: 0xd9f4ff, glow: 0.5, kind: 'crystal', hard: 4, rarity: 'Epic', note: 'Clear stones in blue ground.' },
    titanium: { name: 'Titanium', value: 15000, color: 0x9aa7b8, glow: 0.12, kind: 'vein', hard: 4, rarity: 'Epic', note: 'Steel-blue seams that blunt any drill.' },
    rareearth: { name: 'Rare earths', value: 40000, color: 0xb08bd8, glow: 0.25, kind: 'lump', hard: 4, rarity: 'Epic', note: 'A dull mix that is worth more than it looks.' },
    amethyst: { name: 'Amethyst', value: 1e5, color: 0x9b59d9, glow: 0.55, kind: 'crystal', hard: 5, rarity: 'Legendary', note: 'Violet geodes the size of a cart.' },
    obsidian: { name: 'Obsidian glass', value: 3e5, color: 0x3a2b4f, glow: 0.4, kind: 'crystal', hard: 5, rarity: 'Legendary', note: 'Black glass, sharp as a razor.' },
    deepstone: { name: 'Deepstone crystal', value: 1e6, color: 0x46d6e0, glow: 0.8, kind: 'crystal', hard: 6, rarity: 'Mythic', note: 'Made up for this game: a crystal that glows on its own.' },
    starcore: { name: 'Starcore ore', value: 5e6, color: 0xffe28a, glow: 1, kind: 'crystal', hard: 6, rarity: 'Mythic', note: 'Made up for this game: warm to the touch and faintly humming.' },

    canyoncopper: { name: 'Red copper', value: 40, color: 0xd0703c, glow: 0, kind: 'vein', hard: 1, rarity: 'Common', note: 'Copper stained red by the canyon.' },
    turquoise: { name: 'Turquoise', value: 160, color: 0x3fc5c0, glow: 0.15, kind: 'lump', hard: 1, rarity: 'Common', note: 'Sky-blue nuggets in sandstone.' },
    canyonsilver: { name: 'Desert silver', value: 600, color: 0xd6d9de, glow: 0.05, kind: 'vein', hard: 2, rarity: 'Uncommon', note: 'Silver baked into the cliffs.' },
    canyongold: { name: 'Canyon gold', value: 2400, color: 0xffc845, glow: 0.2, kind: 'vein', hard: 2, rarity: 'Uncommon', note: 'Thick gold seams, the reason the canyon was settled.' },
    jasper: { name: 'Jasper', value: 9000, color: 0xb5452e, glow: 0.1, kind: 'lump', hard: 3, rarity: 'Rare', note: 'Banded red stone, polished for jewellery.' },
    canyonplat: { name: 'Sun platinum', value: 36000, color: 0xf0ece0, glow: 0.15, kind: 'lump', hard: 3, rarity: 'Rare', note: 'Pale platinum with a warm sheen.' },
    topaz: { name: 'Topaz', value: 1.5e5, color: 0xf59a3a, glow: 0.45, kind: 'crystal', hard: 4, rarity: 'Epic', note: 'Amber crystals.' },
    opal: { name: 'Fire opal', value: 6e5, color: 0xff6d4a, glow: 0.55, kind: 'crystal', hard: 4, rarity: 'Epic', note: 'Orange stones with a flicker inside.' },
    sunstone: { name: 'Sunstone', value: 2.5e6, color: 0xffb347, glow: 0.7, kind: 'crystal', hard: 5, rarity: 'Legendary', note: 'Glittering orange feldspar.' },
    sungold: { name: 'Sun-gold', value: 1e7, color: 0xfff07a, glow: 1, kind: 'crystal', hard: 6, rarity: 'Mythic', note: 'Made up for this game: gold that keeps the day\'s heat.' },

    tin: { name: 'Glacier tin', value: 2000, color: 0xa9b3bd, glow: 0, kind: 'lump', hard: 1, rarity: 'Common', note: 'Soft grey ore under the ice.' },
    cobalt: { name: 'Cobalt', value: 8000, color: 0x3256c8, glow: 0.15, kind: 'vein', hard: 2, rarity: 'Common', note: 'Deep blue streaks.' },
    moonsilver: { name: 'Moonsilver', value: 32000, color: 0xe8f0ff, glow: 0.35, kind: 'vein', hard: 2, rarity: 'Uncommon', note: 'Made up for this game: silver that looks wet.' },
    sapphire: { name: 'Sapphire', value: 1.3e5, color: 0x2f6be0, glow: 0.45, kind: 'crystal', hard: 3, rarity: 'Rare', note: 'Blue crystals in white marble.' },
    aquamarine: { name: 'Aquamarine', value: 5e5, color: 0x6fe0e0, glow: 0.5, kind: 'crystal', hard: 3, rarity: 'Rare', note: 'Sea-green columns.' },
    frostquartz: { name: 'Frost quartz', value: 2e6, color: 0xcfeeff, glow: 0.6, kind: 'crystal', hard: 4, rarity: 'Epic', note: 'Made up for this game: quartz with frost grown inside.' },
    glacierdia: { name: 'Glacier diamond', value: 8e6, color: 0xeefcff, glow: 0.75, kind: 'crystal', hard: 4, rarity: 'Epic', note: 'Made up for this game: diamonds from under a glacier.' },
    rime: { name: 'Rime crystal', value: 3.2e7, color: 0x9ff3ff, glow: 0.85, kind: 'crystal', hard: 5, rarity: 'Legendary', note: 'Made up for this game: crystal that never melts.' },
    aurora: { name: 'Aurora shard', value: 1.3e8, color: 0x7affc0, glow: 1, kind: 'crystal', hard: 5, rarity: 'Legendary', note: 'Made up for this game: shards that shift green to violet.' },
    polarheart: { name: 'Polar heart', value: 5e8, color: 0xc7a6ff, glow: 1, kind: 'crystal', hard: 6, rarity: 'Mythic', note: 'Made up for this game: the coldest thing in the world.' }
  };

  // Managers. Every department can have one; hiring one makes it run on its own. Each type has a passive bonus and
  // an active ability (mult x for dur seconds, then a cooldown). Basic types are always on offer; the others are
  // recruited through research. Our own names and abilities.
  D.MGR = {
    shaft: [
      { id: 'foreman', name: 'Foreman', basic: true, desc: 'Keeps the shaft digging.', passive: 0, ab: { kind: 'mine', mult: 2, dur: 30, cd: 300, name: 'Double shift', desc: 'Mining x2 for 30 s.' } },
      { id: 'rockbreaker', name: 'Rockbreaker', desc: 'A blasting expert.', passive: 0.1, ab: { kind: 'mine', mult: 4, dur: 30, cd: 360, name: 'Blast the face', desc: 'Mining x4 for 30 s.' } },
      { id: 'geologist', name: 'Geologist', desc: 'Knows where the good stuff hides.', passive: 0.05, ab: { kind: 'rare', mult: 6, dur: 60, cd: 300, name: 'Survey', desc: 'Specimens 6x as likely in this shaft for 60 s.' } },
      { id: 'engineer', name: 'Deep Engineer', desc: 'Keeps the machines tuned.', passive: 0.3, ab: { kind: 'mine', mult: 2, dur: 60, cd: 420, name: 'Overdrive', desc: 'Mining x2 for 60 s.' } }
    ],
    lift: [
      { id: 'operator', name: 'Lift Operator', basic: true, desc: 'Runs the cage up and down.', passive: 0, ab: { kind: 'lift', mult: 2, dur: 30, cd: 300, name: 'Heavy loads', desc: 'Lift capacity x2 for 30 s.' } },
      { id: 'rapidlift', name: 'Rapidlift', desc: 'Never wastes a trip.', passive: 0.1, ab: { kind: 'lift', mult: 3, dur: 30, cd: 300, name: 'Full throttle', desc: 'Lift capacity x3 for 30 s.' } },
      { id: 'liftengineer', name: 'Deep Engineer', desc: 'Keeps the winch tuned.', passive: 0.3, ab: { kind: 'lift', mult: 2, dur: 60, cd: 420, name: 'Overdrive', desc: 'Lift capacity x2 for 60 s.' } }
    ],
    yard: [
      { id: 'yardboss', name: 'Yard Boss', basic: true, desc: 'Keeps the carts moving.', passive: 0, ab: { kind: 'yard', mult: 2, dur: 30, cd: 300, name: 'Rush order', desc: 'Warehouse x2 for 30 s.' } },
      { id: 'freightmaster', name: 'Freightmaster', desc: 'Moves more for less.', passive: 0.1, ab: { kind: 'yard', mult: 3, dur: 30, cd: 300, name: 'Express freight', desc: 'Warehouse x3 for 30 s.' } },
      { id: 'accountant', name: 'Accountant', desc: 'Finds a deal on everything.', passive: 0, ab: { kind: 'discount', mult: 0.6, dur: 60, cd: 600, name: 'Bulk deals', desc: 'Upgrades in this mine cost 40% less for 60 s.' } }
    ],
    exec: [
      { id: 'ceo', name: 'Chief Executive', basic: true, desc: 'Runs the whole mine.', passive: 0.1, ab: { kind: 'all', mult: 2, dur: 60, cd: 900, name: 'All hands', desc: 'Everything in this mine x2 for 60 s.' } }
    ]
  };

  // Research: permanent, bought with Research Points (RP), kept through redevelopment.
  // RP come from milestones, opening shafts, specimens, goals and achievements (never from cash).
  // eff: what each level does (core.js reads these ids). cost(lvl) = c * k^lvl.
  D.RESEARCH = [
    { id: 'ext_rate', br: 'Extraction', name: 'Sharper bits', desc: '+15% mining in every shaft per level.', max: 10, c: 2, k: 1.6 },
    { id: 'ext_bin', br: 'Extraction', name: 'Bigger bins', desc: '+30% shaft bin size per level.', max: 5, c: 2, k: 1.7 },
    { id: 'ext_yield', br: 'Extraction', name: 'Cleaner cuts', desc: '+10% ore value per level.', max: 10, c: 3, k: 1.7 },
    { id: 'ext_walk', br: 'Extraction', name: 'Rail carts', desc: 'Miners walk 15% faster per level (a quicker, smoother cycle).', max: 4, c: 2, k: 1.8 },
    { id: 'tr_cap', br: 'Transport', name: 'Bigger cage', desc: '+15% lift capacity per level.', max: 10, c: 2, k: 1.6 },
    { id: 'tr_speed', br: 'Transport', name: 'Faster winch', desc: '+10% lift speed per level.', max: 6, c: 3, k: 1.7 },
    { id: 'tr_load', br: 'Transport', name: 'Quick loading', desc: '-12% loading time at each stop per level.', max: 5, c: 2, k: 1.7 },
    { id: 'wh_cap', br: 'Warehouse', name: 'Bigger barrows', desc: '+15% warehouse capacity per level.', max: 10, c: 2, k: 1.6 },
    { id: 'wh_store', br: 'Warehouse', name: 'Stockyard', desc: '+40% surface storage per level.', max: 5, c: 2, k: 1.7 },
    { id: 'wh_sell', br: 'Warehouse', name: 'Assay office', desc: '+5% sale price per level.', max: 10, c: 3, k: 1.7 },
    { id: 'mg_dur', br: 'Management', name: 'Longer shifts', desc: 'Abilities last 20% longer per level.', max: 5, c: 3, k: 1.8 },
    { id: 'mg_cd', br: 'Management', name: 'Rest rota', desc: 'Ability cooldowns 10% shorter per level.', max: 5, c: 3, k: 1.8 },
    { id: 'mg_pass', br: 'Management', name: 'Mentoring', desc: 'Managers\' passive bonuses +25% per level.', max: 4, c: 4, k: 1.8 },
    { id: 'rec_rockbreaker', br: 'Management', name: 'Recruit Rockbreakers', desc: 'Rockbreakers can run shafts.', max: 1, c: 4, k: 1, unlockMgr: 'rockbreaker' },
    { id: 'rec_rapidlift', br: 'Management', name: 'Recruit Rapidlifts', desc: 'Rapidlifts can run lifts.', max: 1, c: 4, k: 1, unlockMgr: 'rapidlift' },
    { id: 'rec_freight', br: 'Management', name: 'Recruit Freightmasters', desc: 'Freightmasters can run warehouses.', max: 1, c: 4, k: 1, unlockMgr: 'freightmaster' },
    { id: 'rec_geologist', br: 'Management', name: 'Recruit Geologists', desc: 'Geologists can run shafts.', max: 1, c: 6, k: 1, unlockMgr: 'geologist' },
    { id: 'rec_accountant', br: 'Management', name: 'Recruit Accountants', desc: 'Accountants can run warehouses.', max: 1, c: 8, k: 1, unlockMgr: 'accountant' },
    { id: 'rec_engineer', br: 'Management', name: 'Recruit Deep Engineers', desc: 'Deep Engineers can run shafts and lifts.', max: 1, c: 14, k: 1, unlockMgr: 'engineer' },
    { id: 'rec_ceo', br: 'Management', name: 'Head office', desc: 'Each mine can hire a Chief Executive.', max: 1, c: 20, k: 1, unlockMgr: 'ceo' },
    { id: 'co_offline', br: 'Corporate', name: 'Night crews', desc: '+10% offline efficiency per level.', max: 5, c: 3, k: 1.8 },
    { id: 'co_value', br: 'Corporate', name: 'Market contacts', desc: '+10% income in every mine per level.', max: 10, c: 4, k: 1.7 },
    { id: 'co_permit', br: 'Corporate', name: 'Fast permits', desc: 'Opening a shaft costs 8% less per level.', max: 5, c: 3, k: 1.8 },
    { id: 'co_prestige', br: 'Corporate', name: 'Investor relations', desc: '+10% Prestige Points from redevelopment per level.', max: 5, c: 5, k: 1.9 }
  ];

  // The Charter: permanent upgrades bought with Prestige Points (PP), earned by redeveloping a mine.
  D.CHARTER = [
    { id: 'ch_income', name: 'Investor backing', desc: '+25% income in every mine per level.', max: 40, c: 5, k: 1.35 },
    { id: 'ch_seed', name: 'Seed capital', desc: 'A redeveloped mine starts with 15 minutes of its old income per level.', max: 4, c: 8, k: 2 },
    { id: 'ch_offline', name: 'Overnight contracts', desc: '+10% offline efficiency per level.', max: 5, c: 6, k: 1.8 },
    { id: 'ch_permit', name: 'Land rights', desc: 'Opening a shaft costs 10% less per level.', max: 5, c: 6, k: 1.8 },
    { id: 'ch_ability', name: 'Veteran managers', desc: 'Abilities last 15% longer per level.', max: 5, c: 6, k: 1.8 },
    { id: 'ch_licence', name: 'Extended licence', desc: 'Every department can go 100 levels higher per level.', max: 4, c: 15, k: 2 }
  ];

  // Specimens: rare finds while mining. Each miner's trip has a CHANCE of turning one up (shown in the game);
  // which one is picked evenly from the region's list. A full set gives that mine +10% income for good.
  D.RARE_CHANCE = 1 / 200;
  D.SPECIMENS = {
    greenfield: ['Fern fossil', 'Trilobite', 'Pyrite cube', 'Quartz geode', 'Amber with a gnat', 'Ammonite', 'Malachite rose', 'Meteorite chip'],
    canyon: ['Desert rose', 'Petrified wood', 'Thunder egg', 'Fossil tooth', 'Agate slice', 'Wire gold', 'Sand dollar', 'Copper nugget'],
    frost: ['Ice-age tusk', 'Snowflake obsidian', 'Moonstone', 'Frozen beetle', 'Celestite cluster', 'Labradorite', 'Hailstone pearl', 'Aurora geode']
  };

  // Shaft requirements beyond money: a deeper shaft needs a strong enough lift (and yard).
  D.SHAFT_REQ = { 3: { lift: 10 }, 6: { lift: 25, yard: 25 }, 9: { lift: 50, yard: 50 }, 12: { lift: 100, yard: 100 } };

  // Goals, one at a time. Each is checked against real game state (core.js: GOAL_CHECK).
  D.GOALS = [
    { id: 'dig', text: 'Tap the miner to dig some coal', rp: 0, cash: 0 },
    { id: 'lift', text: 'Tap the lift to bring the coal up', rp: 0, cash: 0 },
    { id: 'sell', text: 'Tap the warehouse worker to sell it', rp: 0, cash: 5 },
    { id: 'up1', text: 'Upgrade Shaft 1', rp: 0, cash: 10 },
    { id: 'mgr1', text: 'Hire a Foreman for Shaft 1', rp: 1, cash: 0 },
    { id: 'mgrl', text: 'Hire a Lift Operator', rp: 1, cash: 0 },
    { id: 'mgry', text: 'Hire a Yard Boss', rp: 1, cash: 0 },
    { id: 'shaft2', text: 'Open Shaft 2', rp: 1, cash: 0 },
    { id: 'lift10', text: 'Upgrade the lift to level 10', rp: 2, cash: 0 },
    { id: 'ability', text: 'Use a manager\'s ability', rp: 1, cash: 0 },
    { id: 'shaft3', text: 'Open Shaft 3', rp: 2, cash: 0 },
    { id: 'research', text: 'Buy your first research', rp: 0, cash: 0 },
    { id: 's1l25', text: 'Get Shaft 1 to level 25', rp: 2, cash: 0 },
    { id: 'yard25', text: 'Get the warehouse to level 25', rp: 2, cash: 0 },
    { id: 'shaft5', text: 'Open Shaft 5', rp: 3, cash: 0 },
    { id: 'canyon', text: 'Open Golden Canyon (World map)', rp: 4, cash: 0 },
    { id: 'smelter', text: 'Upgrade the Canyon smelter to level 10', rp: 3, cash: 0 },
    { id: 'shaft8', text: 'Open Shaft 8 in Greenfield', rp: 4, cash: 0 },
    { id: 'prestige', text: 'Redevelop a mine for Prestige Points', rp: 5, cash: 0 },
    { id: 'frost', text: 'Open Frostpeak', rp: 6, cash: 0 },
    { id: 'shaft12', text: 'Open Shaft 12 in Greenfield', rp: 8, cash: 0 },
    { id: 'all', text: 'Open every shaft in every mine', rp: 20, cash: 0 }
  ];

  D.ACH = [
    { id: 'first_cash', name: 'First wages', desc: 'Sell your first ore.', rp: 1 },
    { id: 'first_mgr', name: 'Delegator', desc: 'Hire your first manager.', rp: 1 },
    { id: 'auto', name: 'Hands off', desc: 'Fully automate a mine: every shaft, the lift and the warehouse.', rp: 2 },
    { id: 'k1', name: 'Four figures', desc: 'Earn $1,000 in one mine.', rp: 1 },
    { id: 'm1', name: 'Millionaire', desc: 'Earn $1M in one mine.', rp: 3 },
    { id: 'b1', name: 'Billionaire', desc: 'Earn $1B in one mine.', rp: 5 },
    { id: 'shaft5', name: 'Going deeper', desc: 'Open 5 shafts in one mine.', rp: 2 },
    { id: 'shaft10', name: 'Deep earth', desc: 'Open 10 shafts in one mine.', rp: 4 },
    { id: 'shaft15', name: 'Bottom of the world', desc: 'Open all 15 shafts in Greenfield.', rp: 8 },
    { id: 'lv100', name: 'Centurion', desc: 'Get any shaft to level 100.', rp: 3 },
    { id: 'lv200', name: 'Machine age', desc: 'Get any shaft to level 200.', rp: 5 },
    { id: 'region2', name: 'New horizons', desc: 'Open a second mine.', rp: 3 },
    { id: 'region3', name: 'Mining magnate', desc: 'Open all three mines.', rp: 6 },
    { id: 'rare', name: 'Lucky strike', desc: 'Find your first specimen.', rp: 1 },
    { id: 'set', name: 'Collector', desc: 'Complete a mine\'s specimen set.', rp: 5 },
    { id: 'prestige', name: 'Fresh start', desc: 'Redevelop a mine.', rp: 3 },
    { id: 'ability10', name: 'Leadership', desc: 'Use manager abilities 10 times.', rp: 2 },
    { id: 'research10', name: 'Laboratory', desc: 'Buy 10 research levels.', rp: 3 },
    { id: 'bottleneck', name: 'Balanced books', desc: 'Have mining, the lift and the warehouse within 10% of each other (at least 5 t/s).', rp: 2 }
  ];

  if (typeof module !== 'undefined' && module.exports) module.exports = D;
  else root.MLData = D;
})(typeof window !== 'undefined' ? window : globalThis);
