/*
 * Idle Mine Tycoon numbers: every price, speed, mine, ore, goal and trophy. core.js reads this; nothing here runs.
 * Everything that moves through a mine is counted in dollars of ore (as in most idle mining games): a shaft "digs $3",
 * the lift "carries $40", the minecart "sells $25". Income multipliers (stars, trophies, 2x Profits, boosts) are applied at
 * the moment of sale, so ore is conserved in the chain and only multiplied once.
 *
 * PACING. A new player taps the first miner and sees coins straight away (every tap chips a nugget, worth a third of a
 * second of that shaft's digging, which flies to the cash counter), sells the first crate about 3 s in, can afford the
 * first upgrade a few seconds later and the first manager inside a minute. The second shaft opens in about 2 minutes;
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
    walk: 0.45, dig: 0.8,                         // seconds at normal speed; a trip is walk + dig + walk = 1.7 s
    P0: 1, PG: 8,                                  // output of a level-1 first shaft and the step to the next shaft
    C0: 4, G: 1.15,                                // first upgrade price and growth per level
    crateSec: 45,                                  // the crate holds this many seconds of output (x2 with Deep Bins)
    unlock0: 2500, unlockG: 12,                      // building shaft i (i >= 1) costs mult * unlock0 * unlockG^(i-1)
    mgr0: 60, mgrG: 9,                              // a shaft manager costs mult * mgr0 * mgrG^i (each shaft needs its own)
    nugget: 0.25, nuggetMin: 1, nuggetPerSec: 8,   // a tap chips nugget seconds of output (at least $1), at most 8 a second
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
  // output. A shaft can hire `max` of them from play; every Extra Hands pass from the shop (TycoonShop.crew(perks), 0-3)
  // adds one more slot to every shaft. Price of the next one: mine.mult * c0 * SHAFT.PG^i * g^hands. Saves keep any
  // hands they already have, even past the cap.
  D.HANDS = { max: 2, c0: 250, g: 8, bonus: 0.25, top: 8 };
  D.TAPBURST = { sec: 2, mult: 2 };                // tapping a moving lift or minecart hurries it (2 s); a tapped shaft digs faster for 1 s
  // Manager abilities: double speed for a while, then a rest.
  D.ABILITY = { sec: 30, cd: 180, mult: 2 };

  // HELPERS, on top of the managers. Every helper is bought, and every helper level costs more than the last
  // (Tycoon.cost: c0 * g^(L-1)), with steep growth (x8 to x12 a level), so each better helper takes longer to afford than
  // the one before (cash and 2x boosts from the shop are the shortcut, but the game never needs them). None of them runs
  // a part of the mine that has no manager. Levels are 1..max; 0 means not bought.
  //   fore  the Foreman (one for the whole company): every `every[L-1]` s buys the cheapest level of the slowest part of
  //         a mine, up to `buys[L-1]` levels at once, within the spending rule the player picks. Price: c0 * g^(L-1).
  //   sup   the Supervisor (one for the company): wakes a slacker `delay[L-1]` s after they sit down.
  //   plan  the Power Planner (one level): managers use their powers by themselves when they're ready.
  //   brk   a break room (one per mine): workers slack `mult[L-1]` times less often, for at most `dur[L-1]` s.
  //         Price: mine.mult * c0 * g^(L-1).
  D.HELP = {
    fore: { c0: 8000, g: 10, max: 6, every: [4, 3, 2, 1.4, 1, 0.6], buys: [1, 1, 2, 3, 5, 10] },
    sup: { c0: 25000, g: 12, max: 4, delay: [6, 4, 2.5, 1.2] },
    plan: { c0: 250000, g: 1, max: 1 },
    brk: { c0: 15000, g: 8, max: 3, mult: [2.5, 4, 7], dur: [10, 7, 4] }
  };
  // SLACKING (only while you play: away earnings and skipTime use the normal rate). A part that runs on its own (a
  // managed shaft's crew, the lift operator, the minecart driver) sits down every min..max seconds of play
  // and stops working until tapped, or for at most dur seconds. Its manager makes it half as often after a while
  // (mgr: the interval multiplier once a manager has run it; every slacker has a manager by definition, so this is the
  // base), a break room far less.
  // Waking someone gives that part wakeBurst seconds at double speed. The first slack comes no earlier than `first` s.
  D.SLACK = { min: 60, max: 120, dur: 20, mgr: 2, wakeBurst: 5, first: 45 };

  // Ores, in the order of img/ores.png (8 icons left to right). col: the vein colour; hi: its shine.
  D.ORES = [
    { id: 'coal', name: 'Coal', col: '#3b3f52', hi: '#8a93b8' },
    { id: 'copper', name: 'Copper', col: '#ff7b2e', hi: '#ffd0a0' },
    { id: 'iron', name: 'Iron', col: '#c9785a', hi: '#ffe0cf' },
    { id: 'silver', name: 'Silver', col: '#c7d6ee', hi: '#ffffff' },
    { id: 'gold', name: 'Gold', col: '#ffc416', hi: '#fff4a8' },
    { id: 'ruby', name: 'Ruby', col: '#ff2e6c', hi: '#ffc0d4' },
    { id: 'emerald', name: 'Emerald', col: '#18e07a', hi: '#b8ffd8' },
    { id: 'diamond', name: 'Diamond', col: '#46e6ff', hi: '#e8fdff' }
  ];

  // Mines. Every open mine keeps working while you look at another one; cash is shared. mult scales every number.
  // ores: the ore of each shaft (index into ORES). pal: the mine's colours (sky, grass, rock layers, tunnel, accents).
  D.MINES = [
    { id: 'sunny', name: 'Sunny Hollow', mult: 1, cost: 0, shafts: 10, ores: [0, 1, 1, 2, 3, 4, 4, 5, 6, 7],
      pal: { sky: ['#3fb6ff', '#9be3ff'], hill: '#5fd35a', hill2: '#36b04a', grass: '#7ee04f', dirt: '#c98a4b',
             rock: ['#d9874a', '#c06d36', '#a85a2c', '#8e4a26'], tunnel: '#5a3420', tunnel2: '#7a4a2c', beam: '#ffb43a', accent: '#ff7a1a' } },
    { id: 'ruby', name: 'Ruby Ridge', mult: 2000, cost: 1e7, shafts: 10, ores: [2, 3, 3, 4, 4, 5, 5, 6, 6, 7],
      pal: { sky: ['#ff8a5c', '#ffd27a'], hill: '#ff9e6b', hill2: '#e8744b', grass: '#ffcf6a', dirt: '#e0784a',
             rock: ['#e8604f', '#cf4a45', '#b33a43', '#93303f'], tunnel: '#4a1830', tunnel2: '#6c2440', beam: '#ffd23a', accent: '#ff2e6c' } },
    { id: 'frost', name: 'Frostfang Peak', mult: 4e6, cost: 2e10, shafts: 10, ores: [3, 4, 4, 5, 5, 6, 6, 7, 7, 7],
      pal: { sky: ['#6b7bff', '#b8c8ff'], hill: '#e8f4ff', hill2: '#b8d8ff', grass: '#f4fbff', dirt: '#9fc2ff',
             rock: ['#7fb0ff', '#5f8fef', '#4a72d6', '#3a58b8'], tunnel: '#1c2460', tunnel2: '#2c3a88', beam: '#8ff0ff', accent: '#46e6ff' } }
  ];

  // Toasts on screen: one at a time, each this many seconds; at most `queue` wait, and one waiting longer than `stale`
  // seconds is dropped (so a burst of trophies doesn't fill the sky).
  D.TOAST = { sec: 2.2, queue: 3, stale: 6 };
  D.OFFLINE = { eff: 0.5, cap: 3 * 3600, perkCap: 6 * 3600 };   // away: 50% for up to 3 h; Idle Pro: 100% for up to 6 h
  D.STAR = { unit: 1e6, bonus: 0.1, min: 3 };      // stars = floor(10 * sqrt(run earnings / unit)); each +10% income
  D.TROPHY = 0.02;                                 // each trophy: +2% income for good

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
    { id: 's2', text: 'Build Shaft 2', kind: 'shafts', n: 2, pay: 10, min: 150, point: 'build' },
    { id: 'mgr2', text: 'Hire a manager for Shaft 2', kind: 'mgr', i: 1, n: 1, pay: 10, min: 300, point: 'mgr1' },
    { id: 'wake', text: 'Wake up a slacker', kind: 'wakesG', n: 1, pay: 10, min: 300 },
    { id: 'e5k', text: 'Earn $5K in all', kind: 'earn', n: 5e3, pay: 15, min: 500 },
    { id: 'fore', text: 'Hire the Foreman', kind: 'fore', n: 1, pay: 15, min: 800 },
    { id: 's3', text: 'Build Shaft 3', kind: 'shafts', n: 3, pay: 15, min: 1000, point: 'build' },
    { id: 'abil', text: 'Use a manager’s power', kind: 'abil', n: 1, pay: 15, min: 1000 },
    { id: 'l25', text: 'Get the lift to level 25', kind: 'liftL', n: 25, pay: 15, min: 1500, point: 'upL' },
    { id: 's4', text: 'Build Shaft 4', kind: 'shafts', n: 4, pay: 20, min: 5000, point: 'build' },
    { id: 'brk', text: 'Build a break room', kind: 'brk', n: 1, pay: 20, min: 5000 },
    { id: 'sup', text: 'Hire a Supervisor', kind: 'sup', n: 1, pay: 20, min: 10000 },
    { id: 'e1m', text: 'Earn $1M in all', kind: 'earn', n: 1e6, pay: 20, min: 50000 },
    { id: 's5', text: 'Build Shaft 5', kind: 'shafts', n: 5, pay: 20, min: 100000, point: 'build' },
    { id: 'mine2', text: 'Open Ruby Ridge', kind: 'mines', n: 2, pay: 20, min: 1e+06 },
    { id: 'star', text: 'Cash in for Stars', kind: 'prest', n: 1, pay: 0, min: 0 }
  ];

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
    { id: 'plan', name: 'Autopilot', text: 'Buy the Power Planner', kind: 'plan', n: 1 }
  ];

  if (typeof module !== 'undefined' && module.exports) module.exports = D;
  else root.MLData = D;
})(typeof window !== 'undefined' ? window : globalThis);
