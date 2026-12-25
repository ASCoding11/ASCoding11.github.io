/*
 * Idle Mine Tycoon numbers: every price, speed, mine, ore, goal and trophy. core.js reads this; nothing here runs.
 * Everything that moves through a mine is counted in dollars of ore (as in most idle mining games): a shaft "digs $3",
 * the lift "carries $40", the minecart "sells $25". Income multipliers (stars, trophies, 2x Profits, boosts) are applied at
 * the moment of sale, so ore is conserved in the chain and only multiplied once.
 *
 * PACING. A new player taps the first miner and sees coins straight away (every tap chips a nugget, worth a third of a
 * second of that shaft's digging, which flies to the cash counter), sells the first crate about 3 s in, can afford the
 * first upgrade a few seconds later and the first manager inside a minute. A child who hesitates
 * has the second shaft in about four minutes, with a new goal at least every minute or so (powers, a second wagon, a stronger
 * lift);
 * from then on prices grow faster than output (cost x1.15 a level against output +1 level and x2 at milestones), so
 * each new shaft takes noticeably longer. test.js runs a pacing bot and checks those times.
 */
(function (root) {
  'use strict';
  var D = {};
  D.STEP = 0.05;                                   // seconds per economy step

  // Milestones: crossing one doubles that department's output (shafts) or capacity (lift and minecart).
  D.MS = [10, 25, 50, 100, 150, 200, 250, 300, 400, 500, 600, 700, 800];
  D.MAXL = 800;

  // A shaft: miners walk to the rock (walk), dig (dig), walk back (walk) and drop what they dug in the crate.
  // Output of shaft i at level L ($/s): mine.mult * P0 * PG^i * L * 2^milestones. Upgrade: C0 * PG^i * G^(L-1).
  D.SHAFT = {
    walk: 0.6, dig: 1.2,                          // seconds at normal speed; a trip is walk + dig + walk = 2.4 s
    P0: 0.8, PG: 8,                                // output of a level-1 first shaft ($0.80/s) and the step to the next shaft
    C0: 4, G: 1.15,                                // first upgrade price and growth per level
    crateSec: 45,                                  // the crate holds this many seconds of output (x2 with Deep Bins)
    unlock0: 2500, unlockG: 12,                      // building shaft i (i >= 1) costs mult * unlock0 * unlockG^(i-1)
    first: [1000, 20000],                          // but the first two you build, Shafts 2 and 3 of the first mine, cost this
    mgr0: 60, mgrG: 9,                              // a shaft manager costs mult * mgr0 * mgrG^i (each shaft needs its own)
    nugget: 0.25, nuggetMin: 1, nuggetPerSec: 8,   // a tap chips nugget seconds of output (at least $1), at most 8 a second
    // From the first cash-in on, in seconds of what the whole company earns: a tap pays at least hand (handArm more for each Strong Arm)
    // and at most handMax, for handPerSec taps a second over all shafts. Four taps a second: x1.4 on any shaft, x2 at the very most
    hand: 0.1, handArm: 0.03, handMax: 0.25, handPerSec: 5,
    miners: [1, 10, 25, 50, 100, 200]              // a miner joins at each of these levels (up to 6)
  };
  // The lift: one cage that goes down stopping at each crate with ore until it is full, then comes up and tips it on the
  // pile. Without its manager it makes one trip per tap. It starts slow and small on purpose (the first bottleneck):
  // speed = spd0 * spdG^(L-1), up to spdMax; load grows capG a level and doubles at milestones.
  D.LIFT = {
    cap0: 5, capG: 1.12, msMult: 2,                // load per trip: mult * cap0 * capG^(L-1) * msMult^milestones
    row: 0.22, load: 0.25,                           // seconds (at speed 1) to pass one shaft, and to load or unload at a stop
    spd0: 0.45, spdG: 1.045, spdMax: 5,            // a slow cage at level 1, about 3x by level 25
    C0: 5, G: 1.135,
    boss: 100                                      // the lift manager (the operator) costs mult * boss
  };
  // The minecart: a train on rails from the pile at the top of the lift to the market truck, where its load is sold.
  // Without its manager it makes one run per tap. Starts as one slow little cart; levels make it faster, each wagon
  // carries more, and a wagon is coupled on at each of `wagons` levels (up to 6).
  D.YARD = {
    cap0: 4, capG: 1.12, msMult: 2,                // each wagon carries mult * cap0 * capG^(L-1) * msMult^milestones
    run: 1.1, load: 0.2,                             // seconds (at speed 1) along the rails one way, and to load or tip out
    spd0: 0.5, spdG: 1.045, spdMax: 5,
    wagons: [1, 10, 25, 50, 100, 200],
    C0: 5, G: 1.135,
    pileSec: 60, pileMin: 60,                      // the pile holds this many seconds of selling (x2 with Deep Bins)
    boss: 150                                      // the minecart manager (the driver) costs mult * boss
  };
  // HIRED HANDS: extra miners a shaft hires on top of the ones its levels bring. Each one adds `bonus` to that shaft's
  // output. A shaft can hire `max` of them from play; every Extra Hands pass from the shop puts one more, free, in
  // every shaft. Price of the next one: mine.mult * c0 * SHAFT.PG^i * g^hands. Saves keep any
  // hands they already have, even past the cap.
  D.HANDS = { max: 2, c0: 250, g: 8, bonus: 0.25, top: 8 };
  // gold veins (vein.js): the first after `first` seconds of play, the next `every` after the last was open; `hp` taps, one on the bright spot
  // counts `spot`; worth `sec` seconds of what the mines earn, `bit` of it at each of `bits` steps and the rest at the end
  D.VEIN = { first: 75, every: 200, hp: 30, spot: 3, sec: 120, bits: 4, bit: 0.1 };
  D.TAPBURST = { sec: 2, mult: 2 };                // tapping a moving lift or minecart hurries it (2 s); a tapped shaft digs faster for 1 s
  // Manager abilities: double speed for a while, then a rest.
  D.ABILITY = { sec: 30, cd: 180, mult: 2 };

  // HELPERS, on top of the managers. Every helper is bought, and every helper level costs more than the last
  // (Tycoon.cost: c0 * g^(L-1)), with steep growth (x8 to x12 a level), so each better helper takes longer to afford than
  // the one before (cash and 2x boosts from the shop are the shortcut, but the game never needs them). None of them runs
  // a part of the mine that has no manager. Levels are 1..max; 0 means not bought.
  //   fore  the Foreman (one for the whole company): every `every[L-1]` s buys the cheapest level of the slowest part of
  //         a mine, up to `buys[L-1]` levels at once, within the spending rule the player picks. Price: c0 * g^(L-1).
  //         rest: seconds he waits after the welcome-back card; visit: the next mine is within reach when this many seconds
  //         of income are all that is missing (core.js, THE FOREMAN).
  //   sup   the Supervisor (one for the company): wakes a slacker `delay[L-1]` s after they sit down.
  //   plan  the Power Planner (one level): managers use their powers by themselves when they're ready.
  //   brk   a break room (one per mine): workers slack `mult[L-1]` times less often, for at most `dur[L-1]` s.
  //         Price: mine.mult * c0 * g^(L-1).
  D.HELP = {
    fore: { c0: 8000, g: 10, max: 6, every: [4, 3, 2, 1.4, 1, 0.6], buys: [1, 1, 2, 3, 5, 10], rest: 60, visit: 720 },
    sup: { c0: 25000, g: 12, max: 4, delay: [6, 4, 2.5, 1.2] },
    plan: { c0: 250000, g: 1, max: 1 },
    brk: { c0: 15000, g: 8, max: 3, mult: [2.5, 4, 7], dur: [10, 7, 4] }
  };
  // SLACKING (only while you play: away earnings and skipTime use the normal rate). A part that runs on its own (a
  // managed shaft's crew, the lift operator, the minecart driver) sits down every min..max seconds of play
  // and stops working until tapped, or for at most dur seconds. Its manager makes it half as often after a while
  // (mgr: the interval multiplier once a manager has run it; every slacker has a manager by definition, so this is the
  // base), a break room far less.
  // Waking someone gives that part wakeBurst seconds at double speed. The first slack comes no earlier than `first` s;
  // while the goal is to wake somebody, the next one comes within `goal` s.
  D.SLACK = { min: 60, max: 120, dur: 20, mgr: 2, wakeBurst: 5, first: 45, goal: 8 };

  // Ores, in the order of img/ores.png (8 icons left to right). col: the vein colour; hi: its shine.
  D.ORES = [
    { id: 'coal', name: 'Coal', col: '#3b3f52', hi: '#8a93b8' },
    { id: 'copper', name: 'Copper', col: '#ff7b2e', hi: '#ffd0a0' },
    { id: 'iron', name: 'Iron', col: '#c9785a', hi: '#ffe0cf' },
    { id: 'silver', name: 'Silver', col: '#c7d6ee', hi: '#ffffff' },
    { id: 'gold', name: 'Gold', col: '#ffc416', hi: '#fff4a8' },
    { id: 'ruby', name: 'Ruby', col: '#ff2e6c', hi: '#ffc0d4' },
    { id: 'emerald', name: 'Emerald', col: '#18e07a', hi: '#b8ffd8' },
    { id: 'diamond', name: 'Diamond', col: '#46e6ff', hi: '#e8fdff' },
    // the deeper mines' ores; shape says how it is drawn (lump, nugget or gem)
    { id: 'obsidian', name: 'Obsidian', col: '#6a4aa8', hi: '#d2b8ff', shape: 'lump' },
    { id: 'sunstone', name: 'Sunstone', col: '#ff6a2e', hi: '#ffe08a', shape: 'gem' },
    { id: 'meteorite', name: 'Meteorite', col: '#8794b8', hi: '#e6ecff', shape: 'lump' },
    { id: 'amethyst', name: 'Amethyst', col: '#b04dff', hi: '#ecd0ff', shape: 'gem' },
    { id: 'opal', name: 'Opal', col: '#ff9ad5', hi: '#d8fff4', shape: 'gem' }
  ];

  // Mines. Every open mine keeps working while you look at another one; cash is shared. mult scales every number
  // in the mine (what it earns and what its upgrades cost); cost is the price of opening it; unlockG is how much
  // dearer each new shaft is than the last (D.SHAFT.unlockG where a mine doesn't say).
  // THE RULE: a new mine makes the one before it small change. Each mult is x50,000 the last mine's or more (a shaft
  // is x8, so that is over five shafts' worth), while the price is what the old mine earns in a few minutes. The old
  // mine is still cheap to finish, but it stops mattering, until Stars speed a fresh run through it.
  // tune: what the mine's music sounds like (audio.js): key, how many semitones above or below Sunny Hollow's; beat, seconds; minor.
  // A new mine comes with the manager of its first shaft (core.js openMine): the lift operator and the driver cost more than the mine did.
  // ores: the ore of each shaft (index into ORES). pal: the mine's colours (sky, grass, rock layers, tunnel, accents).
  D.MINES = [
    { id: 'sunny', name: 'Sunny Hollow', mult: 1, cost: 0, tune: { key: 0, beat: 0.3 }, shafts: 10, ores: [0, 1, 1, 2, 3, 4, 4, 5, 6, 7],
      pal: { sky: ['#3fb6ff', '#9be3ff'], hill: '#5fd35a', hill2: '#36b04a', grass: '#7ee04f', dirt: '#c98a4b',
             rock: ['#d9874a', '#c06d36', '#a85a2c', '#8e4a26'], tunnel: '#5a3420', tunnel2: '#7a4a2c', beam: '#ffb43a', accent: '#ff7a1a' } },
    { id: 'ruby', name: 'Ruby Ridge', tune: { key: 2, beat: 0.27 }, mult: 5e4, cost: 1e7, unlockG: 14, rule: { tap: 3 }, ruleTx: 'Soft rock: every tap chips off 3 times as much.', shafts: 10, ores: [2, 3, 3, 4, 4, 5, 5, 6, 6, 7],
      pal: { sky: ['#ff8a5c', '#ffd27a'], hill: '#ff9e6b', hill2: '#e8744b', grass: '#ffcf6a', dirt: '#e0784a',
             rock: ['#e8604f', '#cf4a45', '#b33a43', '#93303f'], tunnel: '#4a1830', tunnel2: '#6c2440', beam: '#ffd23a', accent: '#ff2e6c' } },
    { id: 'frost', name: 'Frostfang Peak', tune: { key: 5, beat: 0.35 }, mult: 2.5e9, cost: 1e11, unlockG: 16, rule: { cart: 1.4 }, ruleTx: 'Icy rails: the minecart runs 40% faster.', shafts: 10, ores: [3, 4, 4, 5, 5, 6, 6, 7, 7, 7],
      pal: { sky: ['#6b7bff', '#b8c8ff'], hill: '#e8f4ff', hill2: '#b8d8ff', grass: '#f4fbff', dirt: '#9fc2ff',
             rock: ['#7fb0ff', '#5f8fef', '#4a72d6', '#3a58b8'], tunnel: '#1c2460', tunnel2: '#2c3a88', beam: '#8ff0ff', accent: '#46e6ff' } },
    // The deep mines step further still (x2M, x100M, x10B). They are priced for a company with Stars (a first run
    // would need days to reach one), and their shafts get dearer faster, so each takes two or three runs to build out.
    // Tuned with a bot that plays like a kid, three 12-minute visits a day: Ruby Ridge opens on day 1, Frostfang and Cinder on day
    // 2, Comet on day 4, Prism on day 7 and the last shaft is built around day 12 (day 3 to 4 with every pass). old, oldG: the
    // prices before December 2026, for the run a save from then is in.
    // rule: the one thing that is different down there (core.js rule); ruleTx says it on the mine's card.
    // tree: the scenery beside the mine; night: a moon and stars instead of the sun; flowers: false leaves the grass bare.
    { id: 'cinder', name: 'Cinder Gorge', tune: { key: -3, beat: 0.25, minor: true }, mult: 5e15, cost: 2e20, unlockG: 23, old: 2e19, oldG: 20, rule: { lift: 1.4 }, ruleTx: 'Hot air: the lift runs 40% faster.', shafts: 10, ores: [2, 4, 8, 8, 5, 9, 9, 6, 7, 9], tree: 'spire', flowers: false,
      pal: { sky: ['#4a1d4f', '#ff8a4a'], hill: '#7a3350', hill2: '#55233f', grass: '#b06a5a', dirt: '#6e3a3c',
             rock: ['#7c4152', '#693648', '#582c40', '#472437'], tunnel: '#22101c', tunnel2: '#42202e', beam: '#ff9a3a', accent: '#ff5a1f' } },
    { id: 'comet', name: 'Comet Crater', tune: { key: -5, beat: 0.4, minor: true }, mult: 5e23, cost: 8e28, unlockG: 53, old: 2e28, oldG: 34, rule: { load: 1.5 }, ruleTx: 'Low gravity: the lift and every wagon carry half as much again.', shafts: 10, ores: [3, 10, 10, 4, 11, 11, 6, 7, 11, 10], tree: 'boulder', flowers: false, night: true,
      pal: { sky: ['#101642', '#4b3fa6'], hill: '#5d6ed0', hill2: '#3d4a9a', grass: '#93a6f5', dirt: '#5a66b8',
             rock: ['#5f6cc8', '#4f5ab2', '#414a9a', '#343c82'], tunnel: '#131739', tunnel2: '#252c61', beam: '#ffd86a', accent: '#ffd21f' } },
    { id: 'prism', name: 'Prism Deep', tune: { key: 7, beat: 0.32 }, mult: 5e33, cost: 4e42, mid: 1.2e41, unlockG: 80, midG: 72, old: 1e39, oldG: 60, rule: { every: 10, pays: 3 }, ruleTx: 'Crystal echo: every 10th sale pays 3 times as much.', shafts: 10, ores: [5, 6, 11, 11, 7, 12, 12, 7, 12, 12], tree: 'crystal', flowers: false,
      pal: { sky: ['#ff9ad5', '#b8f4ff'], hill: '#c9acff', hill2: '#a184f2', grass: '#b8ffe0', dirt: '#a5d6ff',
             rock: ['#b79cf5', '#a488ea', '#9274dc', '#8062cc'], tunnel: '#3a2470', tunnel2: '#5a3aa0', beam: '#fff07a', accent: '#ff6ad5' } }
  ];

  // Toasts on screen: one at a time, each this many seconds; at most `queue` wait, and one waiting longer than `stale`
  // seconds is dropped (so a burst of trophies doesn't fill the sky).
  D.TOAST = { sec: 2.2, queue: 3, stale: 6 };
  D.OFFLINE = { eff: 0.5, cap: 3 * 3600, perkCap: 10 * 3600 };   // away: 50% for up to 3 h; Idle Pro: 100% for up to 10 h (a whole night)
  // STARS (prestige). A company whose mines have earned E dollars in all, over every run, is worth
  // floor(k * ((E / unit)^pow - 1)) Stars; cashing in hands over the ones it doesn't hold yet (at least `min`) and
  // starts the mines again. Each Star is +10% income for good. pow is small on purpose: with twice the income a run
  // gets several thousand times further in the same 20 minutes, so a gentle curve keeps every cash-in a clear step
  // forward (about one new mine every two or three runs) instead of a leap straight to the end.
  //   $5.8M -> 3 Stars (x1.3)   $1.3B -> 8 (x1.8)   $1T -> 18   $1aa -> 35   $1ad -> 169   $1ag -> 694   $1ak -> 4,355
  // old: the curve before December 2026, for saves from then (core.js sanitize).
  D.STAR = { unit: 1e5, k: 10, pow: 0.066, bonus: 0.1, min: 3, old: { unit: 1e5, k: 10, pow: 0.1 } };
  D.BAL = 3;                                       // which price list a save was made with (core.js sanitize, oldRun)
  // What the shop's passes add to every sale past their name: Auto-Run, Express Lift, Deep Bins, each Extra Hands.
  D.PERK = { auto: 1.6, lift: 1.2, bins: 1.2, pro: 1.25, hands: 1.15 };
  // THE GOLDEN HEADFRAME: opens once every mine is open, one floor at a time, each +`per` on every sale for good. Never full.
  // A floor costs a quarter more and used to give a tenth, always: four a visit on day 10, one every second visit on day 13, and slower from
  // there. Every `step`th floor gives `big` instead, which keeps it at one to nine a visit until day 43 at least (four scripted players, December 2026).
  // Mind both ends: with 0.5 it dies out as before, only later, and with 1 (x2) the Stars on top of it make it 50 floors a visit in a week.
  D.TOWER = { per: 0.1, c0: 5e52, g: 1.25, max: 999, step: 5, big: 0.75 };
  D.TROPHY = 0.02;                                 // each trophy: +2% income for good
  // a mine whose every shaft has been built once sells for FULL more, and every other mine for FULL_ALL more, for good. That second part
  // is why an old mine is worth finishing once a newer one earns everything. With it, a Foreman who saves
  // for the next shaft and longer job prizes the long game came out up to two days shorter, so Prism Deep costs more to open and its shafts
  // step by 80 in place of 72 (mid, midG: a run begun before keeps the old prices until it cashes in). Don't go much further: with
  // steps of 92 or more its last shaft costs more than the first Headframe floor, and at 1e44 nobody ever opens it.
  D.FULL = 0.25; D.FULL_ALL = 0.1;

  // THE DIG (dig.js): old bones to bring up with your own hands from under the mine, `first` of them to start with and another
  // every `every` hours. A patch of rock is w x h tiles; a bone lies there in `bits` pieces, at least `apart` tiles from each other.
  // lamp: how near (in tiles) the nearest piece is for the lamp to show 5, 4, 3, 2 (else 1). earth, stone, drive: seconds to cut a
  // tile or to drive through a dug one. 1 for 5 lights is on purpose: "Right beside it!" is one of the four squares next to you.
  // start: the tile the digger stands on at first. Each creature has `parts` bones, named in the
  // order they turn up (bones.js draws them in the same order); stone, boulder, cave, bang: how many lumps of stone, boulders,
  // hollows and crackling rocks its patches have; mine: whose colours the rock has.
  // rounds: the whole herd comes up once for each of them. per: what a bone of it adds to all sales, for good; sec: and so many seconds
  // of income at once (a gold vein is D.VEIN.sec); of: what it is called, with the bone's name
  // (bones.js has its colours). More bones: another round at the end, never another creature, since a save only counts bones (dig.n).
  // jobs: what each of the seven bones asks for, d dig it out, c clean it, f fit its pieces (dig.js, THREE JOBS); no two in a row are
  // alike, from one creature to the next either. For c, the block is clean.w x clean.h cells, two rows to each of `bits` bands; hp:
  // what a cell takes, in cells of brushing (sand, mud) or taps (lump, glowing lump); speed: cells a second the brush can do; reach:
  // how far round the brush it cleans; last: a band falls clean with this many cells left; mud, lump, blast: how many there are.
  // For f, turned: how many of the seven pieces lie the wrong way round; cuts: where each bone broke, a number dig.js makes the cuts of
  // the sheet-sized picture from, by the bone's number in all rounds together. Those numbers were looked for: with them no two pieces
  // of a bone look alike. A new bone to fit, or one drawn differently, needs a number of its own; test.js says so, and which look alike.
  D.DIG = {
    w: 13, h: 19, start: 6, bits: 7, apart: 4, lamp: [1, 3, 5, 8], earth: 0.7, stone: 1.4, drive: 0.12, every: 6, first: 2, parts: 7,
    rounds: [{ per: 0.01 }, { per: 0.02, sec: 600, of: '{b} of gold' }, { per: 0.03, sec: 900, of: '{b} of crystal' }],
    clean: { w: 10, h: 14, speed: 14, reach: 1.2, hp: [0, 5, 11, 3, 1], last: 3 },
    sheet: { w: 320, h: 150 },
    cuts: { 2: 967, 5: 26, 7: 983, 10: 576, 13: 381, 16: 45, 18: 557, 22: 181, 26: 72, 29: 497, 33: 66, 35: 570, 38: 403, 41: 78,
      43: 31, 46: 148, 50: 114, 54: 2495, 57: 236, 61: 167, 63: 96, 66: 198, 69: 158, 72: 245, 74: 543, 79: 82, 81: 166,
      84: 196, 87: 152, 90: 179, 93: 197, 95: 101, 98: 88, 101: 125, 104: 498, 107: 92, 109: 149, 112: 195, 115: 65, 118: 229, 120: 199, 124: 44 },
    list: [
      { id: 'tri', name: 'Triceratops', mine: 0, stone: 3, boulder: 5, cave: 3, bang: 0, jobs: 'dcfdcfd', mud: 5, lump: 4, blast: 0, turned: 2, bones: ['Tail', 'Back legs', 'Ribs', 'Backbone', 'Front legs', 'Frill', 'Skull'] },
      { id: 'steg', name: 'Stegosaurus', mine: 1, stone: 5, boulder: 7, cave: 3, bang: 2, jobs: 'fcdfdcf', mud: 7, lump: 6, blast: 1, turned: 3, bones: ['Tail', 'Back legs', 'Ribs', 'Front legs', 'Back plates', 'Backbone', 'Skull'] },
      { id: 'mam', name: 'Mammoth', mine: 2, stone: 4, boulder: 6, cave: 6, bang: 2, jobs: 'dcfdfcd', mud: 8, lump: 7, blast: 1, turned: 4, bones: ['Back legs', 'Ribs', 'Front legs', 'Backbone', 'Tail', 'Skull', 'Tusks'] },
      { id: 'elas', name: 'Elasmosaurus', mine: 3, stone: 6, boulder: 9, cave: 4, bang: 3, jobs: 'cfdcdfc', mud: 9, lump: 8, blast: 2, turned: 5, bones: ['Tail', 'Back flippers', 'Ribs', 'Front flippers', 'Backbone', 'Neck', 'Skull'] },
      { id: 'rex', name: 'T. rex', mine: 4, stone: 7, boulder: 10, cave: 4, bang: 4, jobs: 'dfcdcfd', mud: 10, lump: 10, blast: 2, turned: 6, bones: ['Tail', 'Legs', 'Ribs', 'Backbone', 'Arms', 'Jaw', 'Skull'] },
      { id: 'drag', name: 'Dragon', mine: 5, stone: 8, boulder: 10, cave: 5, bang: 6, jobs: 'fdcfcdf', mud: 11, lump: 12, blast: 3, turned: 7, bones: ['Tail', 'Back legs', 'Ribs', 'Front legs', 'Backbone', 'Wings', 'Skull'] }
    ]
  };

  // STAR POWERS: permanent upgrades bought with Stars. Spending Stars never lowers the income bonus: every Star ever
  // earned still counts (S.stars), and the Stars left to spend are S.stars minus the price of the levels owned.
  // Level L costs round(c0 * g^(L-1)) Stars, so each level is about three times dearer and the list lasts the whole game.
  //   head   Head Start: a fresh run (after cashing in) begins with cash[L-1] dollars.
  //   crew   Loyal Crew: after cashing in, the lift operator and minecart driver of every mine come back for free,
  //          and so do the managers of the first shafts[L-1] shafts of every mine.
  //   shine  Brighter Stars: every Star is worth `add` more income (10% -> 11% ... 20%).
  //   gear   Greased Gear: the lift and the minecart move `add` faster per level.
  //   arm    Strong Arm: a tap chips (1 + L) nuggets' worth, and is worth D.SHAFT.handArm more of all you earn.
  //   night  Night Shift: away earnings count `hours` more hours per level.
  //   deal   Haggler: new shafts and new mines cost `off` less per level.
  //   vein   Rich Veins: a gold vein pays `add` more per level. The one that lasts: every other power is at its top by about day 23,
  //          and this one's last level is bought about day 40.
  D.POWERS = {
    head: { c0: 5, g: 2.5, max: 10, cash: [500, 1e4, 2e5, 5e6, 1.5e8, 5e9, 2e11, 1e13, 5e14, 3e16] },
    crew: { c0: 8, g: 3, max: 6, shafts: [1, 2, 4, 6, 8, 10] },
    shine: { c0: 15, g: 2.5, max: 10, add: 0.01 },
    gear: { c0: 10, g: 3, max: 6, add: 0.15 },
    arm: { c0: 5, g: 3, max: 5 },
    night: { c0: 12, g: 4, max: 4, hours: 1 },
    deal: { c0: 15, g: 3.5, max: 5, off: 0.1 },
    vein: { c0: 3000, g: 2.2, max: 10, add: 0.25 }
  };
  D.POWER_ORDER = ['crew', 'head', 'shine', 'gear', 'arm', 'vein', 'deal', 'night'];
  // Cashing in is "worth it" (the game points at it) once it would multiply the Star bonus by at least this much.
  // The first time it waits for STAR_FIRST: a new player only has the first shafts of Sunny Hollow to do again, and measured
  // over the first hours, cashing in at x1.5 there reaches the second mine about 9 minutes later than at x2.
  D.STAR_READY = 1.5; D.STAR_FIRST = 2;
  // About how many minutes of play a run needs to earn as much a second as the last one did, by how many shafts that one had in all:
  // [up to so many shafts, from, to]. "from" is the test player of test.js pressing something every 2.5 to 10 seconds, cashing in on
  // day 1 to 14; "to" is about twice that, for somebody who reads, looks round and wakes sleepers (a player took 6 to 13 for the first row).
  D.BACK = [[30, 5, 13], [36, 8, 16], [46, 10, 20], [50, 20, 40], [99, 35, 60]];

  // Goals, one at a time, in this order; each pays `pay` seconds of current income (at least `min`).
  // point: what the bouncing hand points at while the goal is open. Once the list is done, goals become "Earn $X".
  D.GOALS = [
    { id: 'tap', text: 'Tap the miner to dig', kind: 'taps', n: 1, pay: 0, min: 3, point: 'miner0' },
    { id: 'sell', text: 'Sell your first ore', kind: 'sold', n: 1, pay: 0, min: 5, point: 'miner0' },
    { id: 'up1', text: 'Upgrade Shaft 1', kind: 'shaftL', i: 0, n: 2, pay: 5, min: 8, point: 'up0' },
    { id: 'lv5', text: 'Get Shaft 1 to level 5', kind: 'shaftL', i: 0, n: 5, pay: 5, min: 15, point: 'up0' },
    { id: 'mgr', text: 'Hire a manager for Shaft 1', kind: 'mgr', i: 0, n: 1, pay: 8, min: 40, point: 'mgr0' },
    { id: 'lift', text: 'Upgrade the lift', kind: 'liftL', n: 2, pay: 8, min: 40, point: 'upL' },
    { id: 'yard', text: 'Upgrade the minecart', kind: 'yardL', n: 2, pay: 8, min: 40, point: 'upY' },
    { id: 'lboss', text: 'Hire a lift operator', kind: 'lboss', n: 1, pay: 8, min: 60, point: 'mgrL' },
    { id: 'yboss', text: 'Hire a minecart driver', kind: 'yboss', n: 1, pay: 8, min: 80, point: 'mgrY' },
    { id: 'lv10', text: 'Shaft 1 to level 10: output x2', kind: 'shaftL', i: 0, n: 10, pay: 10, min: 60, point: 'up0' },
    // on the way to Shaft 2, each with something to see (December 2026: it was four minutes with the same three buttons)
    { id: 'pow1', text: 'Use a manager’s power', kind: 'abil', n: 1, pay: 10, min: 60, point: 'pow0' },
    { id: 'y10', text: 'Minecart to level 10: a second wagon', kind: 'yardL', n: 10, pay: 10, min: 60, point: 'upY' },
    { id: 'l10', text: 'Lift to level 10: carries x2', kind: 'liftL', n: 10, pay: 10, min: 80, point: 'upL' },
    { id: 's2', text: 'Build Shaft 2', kind: 'shafts', n: 2, pay: 10, min: 150, point: 'build' },
    { id: 'mgr2', text: 'Hire a manager for Shaft 2', kind: 'mgr', i: 1, n: 1, pay: 10, min: 300, point: 'mgr1' },
    { id: 'wake', text: 'Wake up a slacker', kind: 'wakesG', n: 1, pay: 10, min: 300 },
    { id: 'e5k', text: 'Earn $5K in all', kind: 'earn', n: 5e3, pay: 15, min: 500 },
    { id: 'fore', text: 'Hire the Foreman', kind: 'fore', n: 1, pay: 15, min: 800 },
    { id: 'hand1', text: 'Hire a hired hand', kind: 'handsN', n: 1, pay: 15, min: 500 },
    { id: 's2l', text: 'Shaft 2 to level 10: output x2', kind: 'shaftL', i: 1, n: 10, pay: 15, min: 600 },
    { id: 'abil', text: 'Use managers’ powers 5 times', kind: 'abil', n: 5, pay: 15, min: 1000 },
    { id: 's3', text: 'Build Shaft 3', kind: 'shafts', n: 3, pay: 15, min: 1000, point: 'build' },
    { id: 'l25', text: 'Get the lift to level 25', kind: 'liftL', n: 25, pay: 15, min: 1500, point: 'upL' },
    { id: 's4', text: 'Build Shaft 4', kind: 'shafts', n: 4, pay: 20, min: 5000, point: 'build' },
    { id: 'brk', text: 'Build a break room', kind: 'brk', n: 1, pay: 20, min: 5000 },
    { id: 'sup', text: 'Hire a Supervisor', kind: 'sup', n: 1, pay: 20, min: 10000 },
    { id: 'e1m', text: 'Earn $1M in all', kind: 'earn', n: 1e6, pay: 20, min: 50000 },
    { id: 's5', text: 'Build Shaft 5', kind: 'shafts', n: 5, pay: 20, min: 100000, point: 'build' },
    { id: 'mine2', text: 'Open Ruby Ridge', kind: 'mines', n: 2, pay: 20, min: 1e+06 },
    { id: 'star', text: 'Cash in for Stars', kind: 'prest', n: 1, pay: 0, min: 0 },
    // after the first Stars: the long road (saves from before these goals pick up here, see core.js goalIndex)
    { id: 'pow', text: 'Buy a Star Power', kind: 'powers', n: 1, pay: 30, min: 500 },
    { id: 'hand', text: 'Hire 3 hired hands', kind: 'handsN', n: 3, pay: 20, min: 500 },
    { id: 's6', text: 'Build 6 shafts in a mine', kind: 'shafts', n: 6, pay: 30, min: 1e6, point: 'build' },
    { id: 'l100', text: 'Any shaft to level 100', kind: 'anyL', n: 100, pay: 30, min: 1e6 },
    { id: 'mine3', text: 'Open Frostfang Peak', kind: 'mines', n: 3, pay: 30, min: 1e9 },
    { id: 'p2', text: 'Cash in for Stars again', kind: 'prest', n: 2, pay: 0, min: 0 },
    { id: 's10', text: 'Build all 10 shafts in a mine', kind: 'shafts', n: 10, pay: 45, min: 1e9, point: 'build' },
    { id: 'pow5', text: 'Own 5 Star Power levels', kind: 'powers', n: 5, pay: 45, min: 1e6 },
    { id: 'mine4', text: 'Open Cinder Gorge', kind: 'mines', n: 4, pay: 45, min: 1e13 },
    { id: 'l200', text: 'Any shaft to level 200', kind: 'anyL', n: 200, pay: 45, min: 1e9 },
    { id: 'p5', text: 'Cash in for Stars 5 times', kind: 'prest', n: 5, pay: 0, min: 0 },
    { id: 'mine5', text: 'Open Comet Crater', kind: 'mines', n: 5, pay: 60, min: 1e19 },
    { id: 'pow15', text: 'Own 15 Star Power levels', kind: 'powers', n: 15, pay: 60, min: 1e9 },
    { id: 'mine6', text: 'Open Prism Deep', kind: 'mines', n: 6, pay: 60, min: 1e26 }
  ];
  D.GOALS_V2 = 30;                                 // where the long road starts: what came before it was the whole list once
  D.GOALS_WAS = 39;                                // how long the list was before saves said so (glen)

  // Trophies: kept for good (prestige too); each one is +2% income.
  D.TROPHIES = [
    { id: 'tap100', name: 'Tap happy', text: 'Tap 100 times', kind: 'taps', n: 100 },
    { id: 'tap1k', name: 'Pickaxe pro', text: 'Tap 1,000 times', kind: 'taps', n: 1000 },
    { id: 's3', name: 'Going down', text: 'Build 3 shafts in a mine', kind: 'shafts', n: 3 },
    { id: 's6', name: 'Deep diver', text: 'Build 6 shafts in a mine', kind: 'shafts', n: 6 },
    { id: 's10', name: 'Rock bottom', text: 'Build every shaft in a mine', kind: 'shafts', n: 10 },
    { id: 'l50', name: 'Fifty up', text: 'Any shaft to level 50', kind: 'anyL', n: 50 },
    { id: 'l100', name: 'Century', text: 'Any shaft to level 100', kind: 'anyL', n: 100 },
    { id: 'mgr5', name: 'Bosses', text: 'Hire 5 managers', kind: 'mgrs', n: 5 },
    { id: 'e1k', name: 'First grand', text: 'Earn $1K', kind: 'earn', n: 1e3 },
    { id: 'e1m', name: 'Millionaire', text: 'Earn $1M', kind: 'earn', n: 1e6 },
    { id: 'e1b', name: 'Billionaire', text: 'Earn $1B', kind: 'earn', n: 1e9 },
    { id: 'e1t', name: 'Trillionaire', text: 'Earn $1T', kind: 'earn', n: 1e12 },
    { id: 'm2', name: 'Red rocks', text: 'Open Ruby Ridge', kind: 'mines', n: 2 },
    { id: 'm3', name: 'Ice cold', text: 'Open Frostfang Peak', kind: 'mines', n: 3 },
    { id: 'p1', name: 'Fresh start', text: 'Cash in for Stars once', kind: 'prest', n: 1 },
    { id: 'abil10', name: 'Power hour', text: 'Use manager powers 10 times', kind: 'abil', n: 10 },
    { id: 'wake25', name: 'Rise and shine', text: 'Wake up 25 slackers', kind: 'wakes', n: 25 },
    { id: 'crew', name: 'Full crew', text: 'Hire every manager in a mine', kind: 'fullcrew', n: 1 },
    { id: 'fore6', name: 'Clipboard king', text: 'Foreman to level 6', kind: 'fore', n: 6 },
    { id: 'plan', name: 'Autopilot', text: 'Buy the Power Planner', kind: 'plan', n: 1 },
    { id: 'm4', name: 'Hot rocks', text: 'Open Cinder Gorge', kind: 'mines', n: 4 },
    { id: 'm5', name: 'Crater maker', text: 'Open Comet Crater', kind: 'mines', n: 5 },
    { id: 'm6', name: 'All that glitters', text: 'Open Prism Deep', kind: 'mines', n: 6 },
    { id: 'l200', name: 'Double century', text: 'Any shaft to level 200', kind: 'anyL', n: 200 },
    { id: 'l400', name: 'Bedrock', text: 'Any shaft to level 400', kind: 'anyL', n: 400 },
    { id: 'p3', name: 'Old pro', text: 'Cash in for Stars 3 times', kind: 'prest', n: 3 },
    { id: 'p10', name: 'Serial starter', text: 'Cash in for Stars 10 times', kind: 'prest', n: 10 },
    { id: 'pw1', name: 'Star power', text: 'Buy a Star Power', kind: 'powers', n: 1 },
    { id: 'pw15', name: 'Constellation', text: 'Own 15 Star Power levels', kind: 'powers', n: 15 },
    { id: 'hands10', name: 'Many hands', text: 'Hire 10 hired hands', kind: 'handsN', n: 10 },
    { id: 'st1k', name: 'Stargazer', text: 'Earn 1,000 Stars', kind: 'stars', n: 1000 },
    { id: 'e1aa', name: 'Off the charts', text: 'Earn $1aa', kind: 'earn', n: 1e15 },
    // the second half (December 2026), for day 4 and on, when a visit is often only building up again: things you do and collect that a
    // cash-in does not take away. Spread so that most of those visits win one (measured with test.js's long game).
    // sec: they pay so many seconds of income once, not 2% for good, which made the whole game a day and a half shorter
    { id: 'wk100', name: 'Alarm clock', text: 'Wake up 100 slackers', kind: 'wakes', n: 100, sec: 600 },
    { id: 'wk170', name: 'No naps here', text: 'Wake up 170 slackers', kind: 'wakes', n: 170, sec: 600 },
    { id: 'wk220', name: 'Morning bell', text: 'Wake up 220 slackers', kind: 'wakes', n: 220, sec: 600 },
    { id: 'wk300', name: 'Loudest boss', text: 'Wake up 300 slackers', kind: 'wakes', n: 300, sec: 600 },
    { id: 'tap30k', name: 'Woodpecker', text: 'Tap 30,000 times', kind: 'taps', n: 30000, sec: 600 },
    { id: 'tap45k', name: 'Thunder hands', text: 'Tap 45,000 times', kind: 'taps', n: 45000, sec: 600 },
    { id: 'l500', name: 'Hot ground', text: 'Any shaft to level 500', kind: 'anyL', n: 500, sec: 600 },
    { id: 'l600', name: 'Earth’s belly', text: 'Any shaft to level 600', kind: 'anyL', n: 600, sec: 600 },
    { id: 'l700', name: 'Lava line', text: 'Any shaft to level 700', kind: 'anyL', n: 700, sec: 600 },
    { id: 'l800', name: 'The very bottom', text: 'Any shaft to level 800', kind: 'anyL', n: 800, sec: 600 },
    { id: 'lf230', name: 'Rocket cage', text: 'Lift to level 230', kind: 'liftL', n: 230, sec: 600 },
    { id: 'yd225', name: 'Mountain express', text: 'Minecart to level 225', kind: 'yardL', n: 225, sec: 600 },
    { id: 'p12', name: 'Twelve starts', text: 'Cash in for Stars 12 times', kind: 'prest', n: 12, sec: 600 },
    { id: 'p14', name: 'Never the same mine', text: 'Cash in for Stars 14 times', kind: 'prest', n: 14, sec: 600 },
    { id: 'p16', name: 'Old friend of the Stars', text: 'Cash in for Stars 16 times', kind: 'prest', n: 16, sec: 600 },
    { id: 'pw30', name: 'Milky way', text: 'Own 30 Star Power levels', kind: 'powers', n: 30, sec: 600 },
    { id: 'pw36', name: 'Whole sky', text: 'Own 36 Star Power levels', kind: 'powers', n: 36, sec: 600 },
    { id: 'st4k', name: 'Star collector', text: 'Have 4,000 Stars', kind: 'stars', n: 4000, sec: 600 },
    { id: 'st10k', name: 'Galaxy', text: 'Have 10,000 Stars', kind: 'stars', n: 10000, sec: 600 },
    { id: 'wk150', name: 'Cold water', text: 'Wake up 150 slackers', kind: 'wakes', n: 150, sec: 600 },
    { id: 'tap15k', name: 'Golden finger', text: 'Tap 15,000 times', kind: 'taps', n: 15000, sec: 600 },
    { id: 'wk190', name: 'Rooster', text: 'Wake up 190 slackers', kind: 'wakes', n: 190, sec: 600 },
    { id: 'bn12', name: 'A strange tooth', text: 'Dig up 12 bones', kind: 'bones', n: 12, sec: 600 },
    { id: 'bn16', name: 'Long tail', text: 'Dig up 16 bones', kind: 'bones', n: 16, sec: 600 },
    { id: 'bn24', name: 'Big foot', text: 'Dig up 24 bones', kind: 'bones', n: 24, sec: 600 },
    { id: 'bn28', name: 'Rib by rib', text: 'Dig up 28 bones', kind: 'bones', n: 28, sec: 600 },
    { id: 'bn33', name: 'Head of the class', text: 'Dig up 33 bones', kind: 'bones', n: 33, sec: 600 },
    { id: 'bn38', name: 'Museum helper', text: 'Dig up 38 bones', kind: 'bones', n: 38, sec: 600 },
    { id: 'bn20', name: 'Bone finder', text: 'Dig up 20 bones', kind: 'bones', n: 20, sec: 600 },
    { id: 'bn42', name: 'The whole herd', text: 'Dig up 42 bones', kind: 'bones', n: 42, sec: 600 },
    // the bones of gold and of crystal (day 12 to about day 35)
    { id: 'bn49', name: 'Heart of gold', text: 'Dig up 49 bones', kind: 'bones', n: 49, sec: 600 },
    { id: 'bn63', name: 'Gold rush', text: 'Dig up 63 bones', kind: 'bones', n: 63, sec: 600 },
    { id: 'bn84', name: 'The golden herd', text: 'Dig up 84 bones', kind: 'bones', n: 84, sec: 600 },
    { id: 'bn105', name: 'Clear as crystal', text: 'Dig up 105 bones', kind: 'bones', n: 105, sec: 600 },
    { id: 'bn126', name: 'Every last bone', text: 'Dig up all 126 bones', kind: 'bones', n: 126, sec: 600 },
    { id: 'tw1', name: 'Going up', text: 'Build a floor of the Golden Headframe', kind: 'floors', n: 1, sec: 600 },
    { id: 'tw10', name: 'Touch the clouds', text: 'Build 10 floors of the Golden Headframe', kind: 'floors', n: 10, sec: 600 },
    // the second month (day 12 to about day 41): about one a day for whoever plays on
    { id: 'tap60k', name: 'Iron thumb', text: 'Tap 60,000 times', kind: 'taps', n: 60000, sec: 600 },
    { id: 'tap75k', name: 'Drum roll', text: 'Tap 75,000 times', kind: 'taps', n: 75000, sec: 600 },
    { id: 'tap100k', name: 'Nonstop', text: 'Tap 100,000 times', kind: 'taps', n: 100000, sec: 600 },
    { id: 'tap125k', name: 'Human drill', text: 'Tap 125,000 times', kind: 'taps', n: 125000, sec: 600 },
    { id: 'tap150k', name: 'Legend of the pick', text: 'Tap 150,000 times', kind: 'taps', n: 150000, sec: 600 },
    { id: 'wk350', name: 'Up and at it', text: 'Wake up 350 slackers', kind: 'wakes', n: 350, sec: 600 },
    { id: 'wk450', name: 'No snooze', text: 'Wake up 450 slackers', kind: 'wakes', n: 450, sec: 600 },
    { id: 'wk600', name: 'Town crier', text: 'Wake up 600 slackers', kind: 'wakes', n: 600, sec: 600 },
    { id: 'wk750', name: 'Nobody sleeps', text: 'Wake up 750 slackers', kind: 'wakes', n: 750, sec: 600 },
    { id: 'wk900', name: 'Wide awake', text: 'Wake up 900 slackers', kind: 'wakes', n: 900, sec: 600 },
    { id: 'p20', name: 'Twenty times new', text: 'Cash in for Stars 20 times', kind: 'prest', n: 20, sec: 600 },
    { id: 'p22', name: 'Here we go again', text: 'Cash in for Stars 22 times', kind: 'prest', n: 22, sec: 600 },
    { id: 'p25', name: 'Quarter century', text: 'Cash in for Stars 25 times', kind: 'prest', n: 25, sec: 600 },
    { id: 'p30', name: 'Thirty sunrises', text: 'Cash in for Stars 30 times', kind: 'prest', n: 30, sec: 600 },
    { id: 'st30k', name: 'Shooting star', text: 'Have 30,000 Stars', kind: 'stars', n: 30000, sec: 600 },
    { id: 'st100k', name: 'Night sky', text: 'Have 100,000 Stars', kind: 'stars', n: 100000, sec: 600 },
    { id: 'st300k', name: 'Supernova', text: 'Have 300,000 Stars', kind: 'stars', n: 300000, sec: 600 },
    { id: 'st1m', name: 'A million lights', text: 'Have 1 million Stars', kind: 'stars', n: 1000000, sec: 600 },
    { id: 'st3m', name: 'Beyond the sky', text: 'Have 3 million Stars', kind: 'stars', n: 3000000, sec: 600 },
    { id: 'pw40', name: 'Bright future', text: 'Own 40 Star Power levels', kind: 'powers', n: 40, sec: 600 },
    { id: 'pw50', name: 'Fifty lights', text: 'Own 50 Star Power levels', kind: 'powers', n: 50, sec: 600 },
    { id: 'pw56', name: 'Full power', text: 'Own all 56 Star Power levels', kind: 'powers', n: 56, sec: 600 },
    { id: 'tw25', name: 'Above the birds', text: 'Build 25 floors of the Golden Headframe', kind: 'floors', n: 25, sec: 600 },
    { id: 'tw50', name: 'Thin air', text: 'Build 50 floors of the Golden Headframe', kind: 'floors', n: 50, sec: 600 },
    { id: 'tw100', name: 'A hundred floors up', text: 'Build 100 floors of the Golden Headframe', kind: 'floors', n: 100, sec: 600 },
    { id: 'tw150', name: 'Edge of space', text: 'Build 150 floors of the Golden Headframe', kind: 'floors', n: 150, sec: 600 },
    { id: 'tw200', name: 'Moon neighbor', text: 'Build 200 floors of the Golden Headframe', kind: 'floors', n: 200, sec: 600 },
    { id: 'tw250', name: 'In orbit', text: 'Build 250 floors of the Golden Headframe', kind: 'floors', n: 250, sec: 600 },
    { id: 'tw300', name: 'Next stop, Mars', text: 'Build 300 floors of the Golden Headframe', kind: 'floors', n: 300, sec: 600 },
    { id: 'tw350', name: 'Past the planets', text: 'Build 350 floors of the Golden Headframe', kind: 'floors', n: 350, sec: 600 },
    { id: 'tw400', name: 'Among the Stars', text: 'Build 400 floors of the Golden Headframe', kind: 'floors', n: 400, sec: 600 }
  ];

  if (typeof module !== 'undefined' && module.exports) module.exports = D;
  else root.MLData = D;
})(typeof window !== 'undefined' ? window : globalThis);
