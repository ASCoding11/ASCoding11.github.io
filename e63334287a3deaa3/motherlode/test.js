// Idle Mine Tycoon economy tests. Run: node e63334287a3deaa3/motherlode/test.js   (no packages needed)
'use strict';
const T = require('../tycoon.js');
const D = require('./js/data.js');
const MLCore = require('./js/core.js');
require('../tycoon-jobs.js').now = () => new Date(2026, 11, 20, 12).getTime();   // today's jobs change with the date; a test must not

let pass = 0, fail = 0;
function ok(cond, name) { if (cond) pass++; else { fail++; console.log('FAIL', name); } }
function near(a, b, tol) { return Math.abs(a - b) <= (tol || 1e-9) * Math.max(1, Math.abs(a), Math.abs(b)); }
const fresh = () => MLCore.create(null, { slack: false });   // slacking has its own tests below
const run = (c, sec) => { const n = Math.round(sec / c.STEP); for (let i = 0; i < n; i++) c.step(c.STEP); };
function managed(c, levels, lift, yard) {      // mine 0 with these shafts, each with a manager, and a managed lift and minecart
  const M = c.S.mines[0]; M.shafts = [];
  levels.forEach(L => { const s = MLCore.fresh().mines[0].shafts[0]; s.L = L; s.mgr = true; M.shafts.push(s); });
  M.lift.L = lift || 1; M.yard.L = yard || 1; M.lift.boss = true; M.yard.boss = true;
  return M;
}
function crew(c, m) { const cash = c.S.cash; c.S.cash = 1e300; c.hire(m || 0, 'shaft', 0); c.hire(m || 0, 'lift'); c.hire(m || 0, 'yard'); c.S.cash = cash; }

// ---- costs, bulk buying and milestones
{
  const c = fresh(); c.S.cash = 0;
  let i = c.upInfo(0, 'shaft', 0, 1);
  ok(i.n === 1 && near(i.cost, 4) && !i.can, 'first shaft upgrade costs $4 and is not affordable with $0');
  ok(c.buyUp(0, 'shaft', 0, 1) === 0 && c.S.mines[0].shafts[0].L === 1, 'buying with no cash does nothing');
  c.S.cash = 1e6;
  i = c.upInfo(0, 'shaft', 0, 10);
  ok(i.n === 10 && near(i.cost, T.bulk(4, D.SHAFT.G, 1, 10)), 'x10 costs the sum of ten levels');
  i = c.upInfo(0, 'shaft', 0, 'max');
  ok(i.n === T.maxBuy(4, D.SHAFT.G, 1, 1e6, D.MAXL - 1) && i.cost <= 1e6, 'Max buys what the cash covers');
  const before = c.S.cash, n = c.buyUp(0, 'shaft', 0, 10);
  ok(n === 10 && c.S.mines[0].shafts[0].L === 11 && near(before - c.S.cash, T.bulk(4, D.SHAFT.G, 1, 10)), 'buyUp adds levels and charges exactly');
  ok(near(c.rateAt(0, 0, 9), 9 * D.SHAFT.P0) && near(c.rateAt(0, 0, 10), 20 * D.SHAFT.P0) && near(c.rateAt(0, 0, 25), 100 * D.SHAFT.P0), 'output is level x 2^milestones (10 and 25 double)');
  ok(near(c.rateAt(0, 1, 1), D.SHAFT.PG * D.SHAFT.P0) && near(c.rateAt(1, 0, 1), D.MINES[1].mult * D.SHAFT.P0), 'deeper shafts and later mines are worth more');
  ok(c.miners(1) === 1 && c.miners(10) === 2 && c.miners(200) === 6 && c.wagons(25) === 3, 'miners and wagons join at their levels');
  const L0 = c.S.mines[0].lift.L; c.buyUp(0, 'lift', 0, 1); c.buyUp(0, 'yard', 0, 1);
  ok(c.S.mines[0].lift.L === L0 + 1 && c.S.mines[0].yard.L === 2, 'lift and minecart level up');
  let msEv = null; c.on(e => { if (e.k === 'up' && e.ms) msEv = e; });
  c.S.mines[0].shafts[0].L = 24; c.buyUp(0, 'shaft', 0, 1);
  ok(msEv && msEv.ms === 1 && msEv.L === 25, 'crossing a milestone is reported');
  c.S.mines[0].shafts[0].L = D.MAXL;
  ok(c.upInfo(0, 'shaft', 0, 1).n === 0 && c.buyUp(0, 'shaft', 0, 1) === 0, 'nothing past the top level');
}

// ---- building shafts, managers and powers
{
  const c = fresh(); const M = c.S.mines[0];
  ok(near(c.buildCost(0), D.SHAFT.first[0]) && !c.build(0), 'shaft 2 has its own low price and needs the cash');
  c.S.cash = c.buildCost(0); ok(c.build(0) && M.shafts.length === 2 && c.S.cash === 0, 'building a shaft charges and adds it');
  ok(near(c.buildCost(0), D.SHAFT.first[1]), 'so has shaft 3'); c.S.cash = 1e9; c.build(0); ok(near(c.buildCost(0), D.SHAFT.unlock0 * Math.pow(D.SHAFT.unlockG, 2)), 'the ones after go up by unlockG'); M.shafts.pop(); c.S.cash = 0;
  c.S.cash = 1e300; while (c.build(0)); ok(M.shafts.length === D.MINES[0].shafts && c.buildCost(0) === 0, 'a mine stops at its last shaft');
  const d = fresh();
  ok(!d.hire(0, 'shaft', 0), 'no manager without cash');
  d.S.cash = 1e6; ok(d.hire(0, 'shaft', 0) && d.hired(0, 'shaft', 0) && near(d.S.cash, 1e6 - D.SHAFT.mgr0), 'hiring a shaft manager');
  ok(!d.hire(0, 'shaft', 0), 'only one manager per shaft');
  ok(near(d.hireCost(0, 'shaft', 1), D.SHAFT.mgr0 * D.SHAFT.mgrG) && d.hireCost(0, 'shaft', 2) > d.hireCost(0, 'shaft', 1), 'each deeper shaft\'s manager costs more');
  const cash0 = d.S.cash; ok(d.hire(0, 'lift') && d.hire(0, 'yard') && d.S.stats.hired === 3 && near(cash0 - d.S.cash, D.LIFT.boss + D.YARD.boss), 'a lift operator and a minecart driver are bought');
  const cap0 = d.liftCap(0); d.S.mines[0].lift.boss = false; ok(near(cap0, d.liftCap(0)), 'a manager doesn\'t change the load (upgrades do)'); d.S.mines[0].lift.boss = true;
  ok(d.ability(0, 'shaft', 0) && d.S.mines[0].shafts[0].ab === D.ABILITY.sec, 'a power runs');
  ok(!d.ability(0, 'shaft', 0), 'a power rests before it can run again');
  run(d, D.ABILITY.sec + D.ABILITY.cd + 0.2);
  ok(d.ability(0, 'shaft', 0), 'the power is ready again after its rest');
  ok(!fresh().ability(0, 'shaft', 0), 'no power without a manager');
}

// ---- taps, nuggets and the first sale; without managers the lift and minecart run one trip per tap
{
  const c = fresh(); let sale = null, t = 0;
  c.on(e => { if (e.k === 'sale' && sale == null) sale = t; });
  run(c, 5); ok(c.S.mines[0].shafts[0].ph === 'idle' && c.S.stats.mined === 0, 'an unmanaged shaft waits for a tap');
  const got = c.tapShaft(0, 0);
  ok(got >= 1 && c.S.cash >= 1, 'a tap chips a nugget of at least $1 straight away');
  run(c, 4); const M = c.S.mines[0];
  ok(M.shafts[0].bin > 0 && M.lift.ph === 'idle' && M.lift.y === 0, 'ore in the crate: the unmanaged lift waits for a tap');
  ok(c.tapLift(0) === 'send', 'a tap sends the lift');
  run(c, 6); ok(M.shafts[0].bin === 0 && M.yard.pile > 0 && M.lift.ph === 'idle', 'it makes one trip and stops');
  ok(M.yard.ph === 'idle' && sale == null, 'ore on the pile: the unmanaged minecart waits for a tap');
  ok(c.tapYard(0) === 'send', 'a tap sends the minecart');
  for (t = 0; t < 12 && sale == null; t += c.STEP) c.step(c.STEP);
  ok(sale != null && c.S.stats.sold > 0 && M.yard.pile === 0, 'the minecart sells its load (' + (sale && sale.toFixed(2)) + ' s run)');
  run(c, 10); ok(M.yard.ph === 'idle', 'and comes back and waits');
  // the fastest first sale: tap the miner, then the lift and the minecart as soon as there is ore for them
  const q = fresh(); let first = null; t = 0; q.on(e => { if (e.k === 'sale' && first == null) first = t; });
  q.tapShaft(0, 0);
  for (; t < 30 && first == null; t += q.STEP) { const N = q.S.mines[0]; if (N.shafts[0].bin > 0 && N.lift.ph === 'idle') q.tapLift(0); if (N.yard.pile > 0 && N.yard.ph === 'idle') q.tapYard(0); q.step(q.STEP); }
  ok(first != null && first < 8, 'tapping along, the first sale comes under 8 s after the first tap (' + (first && first.toFixed(2)) + ' s)');
  const d = fresh(); let n = 0; for (let k = 0; k < 30; k++) if (d.tapShaft(0, 0) > 0) n++;
  ok(n <= D.SHAFT.nuggetPerSec, 'nuggets are limited to 8 a second (' + n + ' from 30 quick taps)');
  const e = fresh(); e.S.mines[0].shafts[0].bin = 5; e.tapLift(0); e.step(e.STEP); ok(e.tapLift(0) === 'hurry' && e.S.mines[0].lift.burst > 0, 'tapping a moving lift hurries it');
  const a = fresh(); a.setPerks({ auto: true }); run(a, 20); ok(a.S.stats.sold > 0 && a.S.stats.taps === 0, 'Auto-Run runs the shaft, lift and minecart without managers');
}

// ---- ore is conserved, and the slowest part is found
{
  const c = fresh(); managed(c, [30, 20, 12], 8, 6);
  run(c, 300);
  const S = c.S, inv = c.inventory();
  ok(S.stats.mined > 0 && near(S.stats.mined, inv + S.stats.sold, 1e-9), 'every dollar mined is in a crate, the cage, the pile, the minecart or sold');
  ok(c.flow(0, true).neck === 'lift' || c.flow(0, true).neck === 'yard', 'big shafts with a level-8 lift: the lift or minecart is the bottleneck');
  const d = fresh(); managed(d, [1], 60, 60); ok(d.flow(0, true).neck === 'shafts', 'a small shaft with a big lift and minecart: the shafts are the bottleneck');
  // the measured rate matches the steady estimate when the shafts are the bottleneck
  run(d, 60); const sold0 = d.S.stats.sold; run(d, 120);
  const measured = (d.S.stats.sold - sold0) / 120, est = d.flow(0, true).rate;
  ok(Math.abs(measured - est) / est < 0.1, 'the steady rate estimate is within 10% of what really sells (' + measured.toFixed(2) + ' vs ' + est.toFixed(2) + ')');
  // crates fill and stop the miners when the lift can't keep up
  const e = fresh(); const M = managed(e, [100], 1, 200); run(e, 400);
  ok(M.shafts[0].bin <= e.crateCap(0, 0) + 1e-6 && M.shafts[0].bin > e.crateCap(0, 0) * 0.5, 'a crate fills up to its cap and no further');
  ok(e.S.mines[0].yard.pile <= e.pileCap(0) + 1e-6, 'the pile never goes past its cap');
}

// ---- managers keep a mine going on its own; every mine runs at once
{
  const c = fresh(); c.S.cash = 1e6; c.hire(0, 'shaft', 0);
  run(c, 30); ok(c.S.stats.mined > 0 && c.S.stats.sold === 0 && c.flow(0, false).rate === 0, 'a managed shaft digs, but nothing sells until the lift and minecart run');
  c.hire(0, 'lift'); run(c, 15); ok(c.S.mines[0].yard.pile > 0 && c.S.stats.sold === 0, 'the lift operator brings ore up; it waits on the pile');
  c.hire(0, 'yard'); run(c, 20); ok(c.S.stats.sold > 0 && c.flow(0, false).rate > 0, 'with the driver too, the mine sells on its own');
  c.S.cash = D.MINES[1].cost; ok(c.openMine(1) && c.S.mines[1].open && c.S.cur === 1, 'opening the second mine');
  ok(!c.openMine(2), 'the third mine needs the cash');
  c.S.cash = 1e6; crew(c, 1);
  const sold = c.S.stats.sold; run(c, 20); ok(c.S.stats.sold > sold, 'both mines sell while one is on screen');
  ok(c.view(0) && c.S.cur === 0 && !c.view(2), 'switching the view to an open mine only');
}

// ---- away earnings
{
  const now = 1.8e12;
  const c = fresh(); crew(c); c.S.lastSeen = now - 3600e3;
  const r = c.idleRate(), a = c.offline(now);
  ok(near(a.sec, 3600) && near(a.cash, r * 3600 * 0.5, 1e-6) && near(c.S.cash, a.cash), 'an hour away pays half the managed rate');
  ok(c.offline(now).cash === 0, 'away earnings are paid once');
  c.S.lastSeen = now - 100 * 3600e3; const cp = c.offline(now); ok(near(cp.sec, 3 * 3600) && cp.cap === 3 * 3600 && cp.capped, 'capped at 3 hours, and it says so');
  c.S.lastSeen = now + 3600e3; ok(c.offline(now).cash === 0, 'a clock set back pays nothing');
  c.S.lastSeen = now - 30e3; ok(c.offline(now).cash === 0, 'under a minute pays nothing');
  const u = fresh(); u.S.lastSeen = now - 3600e3; ok(u.offline(now).cash === 0, 'without a manager nothing is dug while away');
  const v = fresh(); v.S.cash = 1e9; v.hire(0, 'shaft', 0); v.hire(0, 'lift'); v.S.lastSeen = now - 3600e3; ok(v.offline(now).cash === 0, 'without a minecart driver nothing sells while away');
  const w = fresh(); w.S.cash = 1e9; w.hire(0, 'shaft', 0); w.hire(0, 'yard'); w.S.lastSeen = now - 3600e3; ok(w.offline(now).cash === 0, 'without a lift operator nothing sells while away');
  const p = fresh(); p.setPerks({ offline: true }); crew(p); p.S.lastSeen = now - 100 * 3600e3;
  const pa = p.offline(now); ok(near(pa.sec, 10 * 3600) && pa.cap === 10 * 3600 && near(pa.cash, p.idleRate() * 10 * 3600, 1e-6), 'Idle Pro: 100% for up to 10 hours');
  const ar = fresh(); ar.setPerks({ auto: true }); ar.S.lastSeen = now - 3600e3; ok(ar.offline(now).cash > 0, 'Auto-Run earns while away without managers');
}

// ---- prestige (Stars)
{
  const c = fresh();
  ok(!c.canPrestige() && c.prestige() === 0, 'no Stars before enough has been earned');
  c.S.runEarn = c.S.starEarn = 3e7; c.S.cash = 5e5; c.S.mines[0].shafts[0].L = 50; c.S.troph.tap100 = 1; c.addBoost('x', 2, 60);
  const want = MLCore.starsAt(3e7), m0 = c.saleMult();
  ok(c.starsFor() === want && want === 4, '$30M earned is worth 4 Stars');
  ok(c.prestige() === 4 && c.S.stars === 4 && c.S.cash === 0 && c.S.mines[0].shafts[0].L === 1 && c.S.runEarn === 0 && c.S.starEarn === 3e7, 'cashing in resets the mines and keeps the Stars');
  ok(c.S.troph.tap100 && c.S.boosts.length === 1, 'trophies and boosts survive');
  ok(near(c.saleMult(), m0 * (1 + 0.1 * 4)), 'each Star adds 10% to every sale');
  // Stars are counted from everything the mines ever earned, so only growing the company earns more
  ok(MLCore.starsAt(1e5) === 0 && MLCore.starsAt(1.01e6) === 1 && MLCore.starsAt(5.8e6) === 3 && MLCore.starsAt(1.3e9) === 8 && MLCore.starsAt(1e24) === 169 && MLCore.starsAt(1e45) === 4355, 'the Star curve: none before $100K, 3 at $5.8M, 8 at $1.3B, 169 at $1ad, 4355 at $1ak');
  ok([1, 5, 40, 990, 12345].every(n => MLCore.starsAt(MLCore.earnFor(n) * (1 + 1e-6)) === n && MLCore.starsAt(MLCore.earnFor(n) * (1 - 1e-6)) === n - 1), 'earnFor is the earnings at which Star n arrives');
  ok(c.starsFor() === 0 && !c.canPrestige() && c.prestige() === 0, 'straight after cashing in there is nothing more to collect');
  c.S.runEarn = 3e7; c.S.starEarn = 6e7; ok(c.starsFor() === MLCore.starsAt(6e7) - 4 && c.starsFor() < 4, 'a second run the same size is worth far fewer Stars');
  const ns = c.nextStar(); ok(ns.at > c.S.starEarn && ns.p >= 0 && ns.p < 1 && near(ns.left, ns.at - c.S.starEarn), 'nextStar says how far the next Star is');
  c.S.starEarn = 1e12; const gm = c.starGainMult(); ok(near(gm, (1 + 0.1 * MLCore.starsAt(1e12)) / 1.4) && c.starReady(), 'starGainMult is what cashing in multiplies income by; over x' + D.STAR_READY + ' the game says it is time');
  // old saves: the Stars they hold are kept, and new ones come from growing past what those Stars are worth
  const o1 = MLCore.create({ v: 2, stars: 20, runEarn: 0 }); ok(o1.S.stars === 20 && o1.starsFor() === 0 && near(o1.S.starEarn, MLCore.earnFor(20, D.STAR.old)), 'an old save keeps its Stars');
  ok(near(c.starNeed(), MLCore.earnFor(4 + D.STAR.min) - 1e12) || c.starNeed() === 0, 'starNeed: nothing more to earn once cashing in is open');
  const o2 = MLCore.create({ v: 2, stars: 0, runEarn: 2e9 }); ok(o2.S.starEarn === 2e9 && o2.starsFor() === 16 && MLCore.starsAt(2e9) === 9 && o2.canPrestige(), 'an old save\'s run is worth the 16 Stars it was worth yesterday, not the 9 of the new curve');
  o2.prestige(); ok(o2.S.stars === 16 && o2.starsFor() === 0 && !o2.S.oldRun, 'and it gets them');
  o2.S.starEarn = 4e9; const n4 = MLCore.starsAt(4e9) - MLCore.starsAt(2e9); ok(o2.starsFor() === n4 && n4 > 0 && MLCore.create(JSON.parse(JSON.stringify(o2.save()))).starsFor() === n4, 'after that, growing earns new Stars at once, and a reload changes nothing');
  const o3 = MLCore.create(JSON.parse(JSON.stringify(c.save()))); ok(o3.S.starEarn === 1e12 && o3.S.stars === 4, 'starEarn is saved');
}

// ---- goals and trophies
{
  const c = fresh(); let goals = [], trophies = [];
  c.on(e => { if (e.k === 'goal') goals.push(e.g.id); if (e.k === 'trophy') trophies.push(e.t.id); });
  ok(c.goal().id === 'tap', 'the first goal is to tap the miner');
  c.tapShaft(0, 0); c.checkNow(); ok(goals[0] === 'tap' && c.goal().id === 'sell' && c.S.cash >= 3, 'a done goal pays and moves on');
  c.S.goal = D.GOALS.length; ok(c.goal().endless && c.goal().n === 1e7, 'after the list, goals are "Earn $X"');
  c.S.stats.taps = 100; c.checkNow(); ok(trophies.indexOf('tap100') >= 0 && c.trophies() === 1, 'a trophy is won once');
  const m1 = c.saleMult(); c.S.troph.e1k = 1; ok(near(c.saleMult(), m1 * 1.04 / 1.02), 'each trophy is +2% income');
  { // the second half: money once, not income for good; a save that has earned many of them gets one message, and only once
    const e = fresh(), got = []; e.on(x => { if (x.k === 'trophy' && x.cash) got.push(x); }); e.S.mines[0].shafts[0].L = 30; e.S.mines[0].shafts[0].mgr = e.S.mines[0].lift.boss = e.S.mines[0].yard.boss = true;
    const once = D.TROPHIES.filter(t => t.sec); ok(D.TROPHIES.length - once.length === 32 && once.length === 68, 'thirty-two for good and sixty-eight that pay once: a hundred');
    e.S.stats.taps = 16000; e.S.stats.wakes = 180; e.checkNow(); const m = e.saleMult(), n = e.trophies(), all = e.trophiesAll(); e.S.stats.wakes = 200; const c0 = e.S.cash; e.checkNow();
    ok(got.length === 2 && got[0].n === 4 && got[1].n === 1 && got[1].cash > 0 && e.S.cash - c0 >= got[1].cash, 'one message for four, then one for one, each with its money: ' + got.map(x => x.n));
    ok(got[0].cash / got[1].cash < 3.01 && e.saleMult() === m && e.trophies() === n && e.trophiesAll() === all + 1, 'no more income for good, and never a pile of money');
    ok(new Set(D.TROPHIES.map(t => t.id)).size === D.TROPHIES.length && new Set(D.TROPHIES.map(t => t.name)).size === D.TROPHIES.length && new Set(D.TROPHIES.map(t => t.kind + t.n)).size === D.TROPHIES.length && D.TROPHIES.length === 100, 'a hundred trophies, no two alike');
    // the ones for cashing in come when nothing earns yet
    for (const head of [0, 5]) { const p = fresh(), won = []; p.S.stars = 3000; p.S.pow.head = head; p.S.stats.prest = 11; for (let k = 10; p.starsFor() < 50 && k < 300; k++) p.S.runEarn = p.S.starEarn = p.S.totalEarn = Math.pow(10, k); p.checkNow(); p.on(x => { if (x.k === 'trophy' && x.t.sec) won.push(x); }); ok(p.prestige() > 0, 'cashed in'); const start = p.S.cash; p.checkNow();
      ok(won.length === 1 && won[0].cash >= Math.max(500, start) && near(p.S.cash, start + won[0].cash), 'a trophy for cashing in pays, with Head Start ' + head + ': $' + (won[0] || {}).cash); }
    ok(/e\.t\.sec \? '\+' \+ money\(e\.cash\)/.test(require('fs').readFileSync(__dirname + '/js/game.js', 'utf8')), 'and never says +2% for good');
    const f = MLCore.create(JSON.parse(JSON.stringify(e.S))); let more = 0; f.on(x => { if (x.k === 'trophy') more++; }); f.checkNow(); ok(!more, 'not again after loading'); }
  { // past the list, the amounts already earned are one message
    const e = fresh(); let n = 0, last; e.on(x => { if (x.k === 'goal') { n++; last = x; } }); e.S.goal = D.GOALS.length; e.S.totalEarn = 5e40; for (let i = 0; i < 5; i++) e.checkNow();
    ok(n === 1 && near(last.g.n, 1e40) && near(e.goal().n, 1e41), 'one message for all of them: ' + n + ' ' + (last && last.g.n)); }
  // goal saves: by id now; an old save's index is mapped through the old list
  ok(MLCore.create({ goal: 9 }).goal().id === 'mgr2' && MLCore.create({ goal: 10 }).goal().id === 'e5k', 'an old save keeps its goal (index mapped to the new list)');
  ok(MLCore.create({ goal: 21 }).goal().id === D.GOALS[D.GOALS_V2].id && MLCore.create({ v: 2, gid: '', goal: 99 }).S.goal === D.GOALS_V2, 'an old save that had finished the list starts on the goals added since');
  ok(MLCore.create({ v: 3, gid: '', goal: D.GOALS.length + 2 }).goal().endless, 'a new save past the list keeps its "Earn $X" step');
  const g2 = fresh(); g2.S.goal = 5; const sv = JSON.parse(JSON.stringify(g2.save())); ok(sv.gid === D.GOALS[5].id && MLCore.create(sv).S.goal === 5, 'a new save keeps its goal by id');
  ok(D.GOALS.some(g => g.kind === 'lboss') && D.GOALS.some(g => g.kind === 'yboss'), 'goals ask for the lift operator and the minecart driver');
  const ag = fresh(); ag.setPerks({ auto: true }); ok(ag.count('lboss') === 1 && ag.count('yboss') === 1 && ag.count('wakesG') >= 1, 'with Auto-Run the manager and slacker goals can\'t get stuck');
}

// ---- saving: round trip, junk, backup
{
  const c = fresh(); c.S.cash = 1234.5; c.S.cash += 0; c.S.mines[0].shafts[0].L = 17; c.S.mines[0].shafts[0].mgr = true; c.S.stars = 3;
  c.S.cash = 1e9; c.build(0); c.hire(0, 'lift'); c.addBoost('paid2x', 2, 600); c.redeem('g1', () => {}); c.S.cash = 1234.5;
  run(c, 10);
  const json = JSON.parse(JSON.stringify(c.save()));
  const d = MLCore.create(json);
  ok(d.S.mines[0].shafts[0].L === 17 && d.S.mines[0].shafts.length === 2 && d.S.mines[0].lift.boss && d.S.stars === 3, 'levels, shafts, bosses and Stars come back');
  ok(near(d.S.cash, c.S.cash) && d.S.boosts[0].id === 'paid2x' && d.redeemed[0] === 'g1', 'cash, boosts and redeemed purchases come back');
  ok(near(d.inventory(), c.inventory(), 1e-9), 'ore in the mine comes back (the minecart\'s load goes back on the pile)');
  const v1 = MLCore.create({ v: 1, mines: [{ open: true, shafts: [{ L: 5, mgr: true }], lift: { L: 3 }, yard: { L: 2, pile: 4, w: [{ carry: 2 }, { carry: 1 }] } }, { open: true, shafts: [{ L: 2 }] }] });
  ok(v1.S.mines[0].lift.boss && v1.S.mines[0].yard.boss && !v1.S.mines[1].lift.boss && v1.S.mines[0].yard.pile === 7, 'a v1 save keeps its free lift and warehouse running where a shaft had a manager; carried loads go on the pile');
  const junk = MLCore.create({ cash: 'lots', stars: -5, mines: [{ shafts: [{ L: 1e9 }, null, 'x'], lift: { L: NaN }, yard: { pile: -3 } }, 'bad', { open: true, shafts: Array(50).fill({ L: 2 }) }],
    boosts: [{ id: 'a', m: 999, t: 1e12 }, { id: 5 }], redeemed: [1, 'ok'], troph: { nope: 1, tap100: 1 }, goal: -3, cur: 99 });
  const J = junk.S;
  ok(J.cash === 0 && J.stars === 0 && J.mines[0].shafts[0].L === D.MAXL && J.mines[0].shafts.length === 3 && J.mines[0].lift.L === 1 && J.mines[0].yard.pile === 0, 'junk numbers become safe defaults');
  ok(!J.mines[1].open && J.mines[2].open && J.mines[2].shafts.length === D.MINES[2].shafts, 'mines keep their shaft limit');
  ok(J.boosts.length === 1 && J.boosts[0].m === 10 && J.boosts[0].t === 7 * 86400 && J.redeemed.join() === 'ok', 'boosts and redeemed ids are cleaned');
  ok(J.troph.tap100 === 1 && !J.troph.nope && J.goal === 0 && J.cur === D.MINES.length - 1, 'trophies, goal and view are cleaned');
  ok(MLCore.create('garbage').S.mines[0].open && MLCore.create(null).S.cash === 0, 'a broken save starts fresh');
  // Tycoon.store with a pretend localStorage: backup copy and export/import
  const mem = {}; Object.defineProperty(globalThis, 'localStorage', { configurable: true, writable: true, value: { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } } });
  const st = T.store('motherlode:v2', 1, (o) => o);
  const cash1 = c.S.cash; st.save(c.save()); c.S.cash = 99; st.save(c.save());
  ok(JSON.parse(mem['motherlode:v2']).cash === 99 && JSON.parse(mem['motherlode:v2:bak']).cash === cash1, 'saving keeps the last good save as a backup');
  mem['motherlode:v2'] = '{broken'; ok(st.load().cash === cash1, 'a broken save falls back to the backup');
  const code = st.exportText(c.save()); ok(MLCore.create(st.importText(code)).S.cash === 99, 'export and import round trip');
  ok(st.importText('not a code') === null, 'a bad import code is refused');
  delete globalThis.localStorage;
}

// ---- a save's age, through the real store. Tycoon.store wrote v 1 on everything until 22 December 2026, so v must not decide what is old
{
  const mem = {}; Object.defineProperty(globalThis, 'localStorage', { configurable: true, writable: true, value: { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } } });
  const st = T.store('motherlode:v2', 1, (o) => o), open = (o) => MLCore.create(o, { slack: false });
  const reload = (c) => { st.save(c.save()); return open(st.load()); }, viaCode = (c) => open(st.importText(st.exportText(c.save())));
  // finished every goal, on the endless "Earn $X" ones: nothing is paid again, however often it loads
  let c = fresh(); managed(c, [30, 20], 20, 20); c.S.goal = D.GOALS.length + 3; c.S.totalEarn = 5e9; c.S.cash = 1000; c.S.stats.taps = 500;
  for (let k = 0; k < 6; k++) { c = k % 2 ? viaCode(c) : reload(c); for (let j = 0; j < 60; j++) c.checkNow(); }
  ok(JSON.parse(mem['motherlode:v2']).v === c.save().v && c.save().v > 1, 'the store keeps the game\'s own version on the save');
  // saves written before 22 December 2026 are today's saves stamped v 1: they aren't paid again either
  for (let k = 0; k < 3; k++) { st.save(c.save()); const o = JSON.parse(mem['motherlode:v2']); o.v = 1; mem['motherlode:v2'] = JSON.stringify(o); c = open(st.load()); for (let j = 0; j < 60; j++) c.checkNow(); }
  ok(c.S.goal === D.GOALS.length + 3 && c.S.cash === 1000 && c.goal().endless, 'nine loads and save codes, three of them stamped v 1, pay a finished player no goal twice');
  // a shaft manager but no lift operator or driver: a reload hires nobody
  let m = fresh(); m.S.cash = 1e9; m.hire(0, 'shaft', 0); m.openMine(1); m.S.cash = 1e9; m.hire(1, 'shaft', 0); m = viaCode(reload(m));
  ok([0, 1].every(k => m.S.mines[k].shafts[0].mgr && !m.S.mines[k].lift.boss && !m.S.mines[k].yard.boss), 'a reload or a save code never hires a lift operator or driver for free');
  // a save the old bug had already sent back to goal 26, with crews it was given: it keeps all of it and carries on
  let b = fresh(); managed(b, [30], 20, 20); b.S.goal = D.GOALS_V2 + 2; b.S.cash = 5e6; b.S.stars = 40; b = reload(reload(b));
  ok(b.S.goal === D.GOALS_V2 + 2 && b.S.cash === 5e6 && b.S.stars === 40 && b.S.mines[0].lift.boss && b.S.mines[0].yard.boss, 'a save that was sent back before keeps its goal, cash, Stars and crew');
  // really old saves, stamped v 1 by the store like every other
  mem['motherlode:v2'] = JSON.stringify({ v: 1, cash: 5, goal: 21, mines: [{ open: true, shafts: [{ L: 5, mgr: true }], lift: { L: 3 }, yard: { L: 2, pile: 4 } }, { open: true, shafts: [{ L: 2 }] }] });
  const o1 = open(st.load()); ok(o1.S.mines[0].lift.boss && o1.S.mines[0].yard.boss && !o1.S.mines[1].lift.boss && o1.S.goal === D.GOALS_V2, 'a v1 save still gets its lift operator and driver, and the goals added since');
  mem['motherlode:v2'] = JSON.stringify({ v: 1, gid: '', goal: 27, stars: 8, fore: { L: 1 }, mines: [{ open: true, shafts: [{ L: 5, mgr: true }], lift: { L: 3, boss: false }, yard: { L: 2, boss: false } }] });
  const o2 = open(st.load()); ok(o2.S.goal === D.GOALS_V2 && !o2.S.mines[0].lift.boss && o2.S.stars === 8, 'a v2 save past the old list starts on the goals added since, and hires nobody');
  const o3 = reload(o2); ok(o3.S.goal === D.GOALS_V2 && o3.goal().id === o2.goal().id, 'and stays there on the next load');
  delete globalThis.localStorage;
}

// ---- boosts while away: they pay for the time they have left, and are used up by the time that was paid
{
  const now = 1.8e12, HR = 3600, away = (c, sec) => { c.S.lastSeen = now - sec * 1000; return c.offline(now); };
  const mk = () => { const c = fresh(); managed(c, [30, 20], 20, 20); return c; }, base = mk().idleRate();
  let c = mk(); c.addBoost('paid2x', 2, 600); let r = away(c, 3 * HR);
  ok(near(r.cash, base * 0.5 * (3 * HR + 600), 1e-6) && near(r.boost, 600) && c.S.boosts.length === 0, 'a 10-minute boost doubles 10 minutes of a 3-hour absence, and is used up');
  c = mk(); c.addBoost('paid2x', 2, 2 * HR); r = away(c, HR);
  ok(near(r.cash, base * 0.5 * 2 * HR, 1e-6) && near(c.S.boosts[0].t, HR), 'an hour away takes an hour off a 2-hour boost and pays double for all of it');
  c = mk(); c.addBoost('paid2x', 2, 1800); c.addBoost('ad', 2, HR); r = away(c, 2 * HR);
  ok(near(r.cash, base * 0.5 * (4 * 1800 + 2 * 1800 + HR), 1e-6) && c.S.boosts.length === 0, 'two boosts stack only while both have time left');
  c = mk(); c.addBoost('paid2x', 2, 5 * HR); r = away(c, 20 * HR);
  ok(near(r.cash, base * 0.5 * 6 * HR, 1e-6) && r.capped && near(c.S.boosts[0].t, 2 * HR), 'hours past the away cap pay nothing, so they take nothing off a boost');
  c = mk(); c.setPerks({ offline: true }); c.addBoost('paid2x', 2, 2 * HR); r = away(c, 2 * HR); ok(near(r.cash, c.idleRate() * 2 * 2 * HR, 1e-6), 'with Idle Pro a 2-hour boost pays exactly double, away or not');
  c = fresh(); c.addBoost('paid2x', 2, 600); r = away(c, 2 * HR); ok(r.cash === 0 && c.S.boosts[0].t === 600, 'a mine that earns nothing while away keeps its boost');
  c = mk(); c.addBoost('paid2x', 2, 600); away(c, 40); ok(c.S.boosts[0].t === 600, 'nor does under a minute');
  c = mk(); r = away(c, HR); ok(near(r.cash, base * 0.5 * HR, 1e-6) && r.boost === 0, 'with no boost nothing changes');
}

// ---- the computer's clock put forward and back
{
  const HR = 3600e3; let t = 1.8e12; const c = fresh(); managed(c, [30], 20, 20); const one = c.idleRate() * 3 * 3600 * 0.5;
  let got = 0; c.touch(t); for (let k = 0; k < 10; k++) { got += c.offline(t + 3 * HR).cash; c.touch(t); }
  ok(near(got, one, 1e-6), 'putting the clock 3 hours forward and back ten times pays one night, not ten');
  got = 0; for (let k = 1; k <= 5; k++) got += c.offline(t + 3 * HR * k).cash; c.touch(t); ok(got <= one * 4.01, 'the first of the next hours pays off what is owed');
  let again = 0; for (let k = 1; k <= 5; k++) again += c.offline(t + 3 * HR * k).cash; ok(again === 0, 'and stepping forward again pays nothing twice');
  const w = fresh(); managed(w, [30], 20, 20); w.S.lastSeen = t + 365 * 24 * HR; w.touch(t); ok(w.S.awayOwe === 0 && w.offline(t + HR).cash > 0, 'a clock that was simply wrong costs a player nothing they were not paid');
  const q = MLCore.create(JSON.parse(JSON.stringify(c.save()))); ok(q.S.awayOwe === c.S.awayOwe && q.S.awayPaid === c.S.awayPaid && MLCore.create({ awayOwe: 1e99, awayPaid: 'x' }).S.awayOwe === 86400, 'it is saved, and a junk value is cleaned');
  const z = fresh(); managed(z, [30], 20, 20); z.touch(t); z.offline(t + HR); z.touch(t + HR - 20e3); ok(z.S.awayOwe === 0, 'a clock corrected by seconds is not a jump');
}

// ---- goals with Auto-Run, and when Buy now may be offered
{
  const at = id => D.GOALS.findIndex(g => g.id === id);
  ['mgr', 'mgr2', 'sup', 'brk'].forEach(id => {
    const c = fresh(); managed(c, [5, 5], 5, 5).shafts.forEach(s => { s.mgr = false; }); c.S.goal = at(id); c.checkNow(); ok(c.S.goal === at(id), id + ': not done without the hire');
    c.setPerks({ auto: true }); c.checkNow(); ok(c.S.goal === at(id) + 1, id + ': done with Auto-Run and no hire');
  });
  const one = fresh(); one.setPerks({ auto: true }); one.S.goal = at('mgr2'); one.checkNow(); ok(one.S.goal === at('mgr2'), 'the Shaft 2 manager goal still waits for Shaft 2');
  ok(!one.S.troph.crew && one.count('sup') === 0, 'trophies and counts are not given away');
  const s = fresh(); s.S.cash = 1e9; ok(!s.settled(), 'a new player is not offered Buy now');
  s.hire(0, 'shaft', 0); s.hire(0, 'lift'); s.hire(0, 'yard'); s.build(0); ok(!s.settled(), 'nor with one shaft manager, an operator and a driver'); s.hire(0, 'shaft', 1); ok(s.settled(), 'the second shaft manager turns it on');
  const p = fresh(); p.S.stats.prest = 1; const g = fresh(); g.S.goal = at('mgr2') + 1; ok(p.settled() && g.settled(), 'it stays on after a cash-in, and for a save past that goal');
}

// ---- shop hooks
{
  const c = fresh(); c.S.cash = 1e9; c.hire(0, 'shaft', 0); c.S.cash = 1e9;
  ok(['setPerks', 'addBoost', 'cashFor', 'grant', 'skipTime', 'redeem'].every(k => typeof c[k] === 'function') && Array.isArray(c.redeemed), 'the core has every hook the shop uses');
  const m = c.saleMult(); c.setPerks({ x2: true }); ok(near(c.saleMult(), m * 2), '2x Profits doubles every sale');
  c.setPerks({}); ok(near(c.saleMult(), m), 'perks switch off again (they are never saved)');
  const u = fresh(); u.setPerks({ auto: true }); run(u, 10); ok(u.S.stats.mined > 0, 'Auto-Run digs without a manager or taps');
  c.hire(0, 'lift'); c.hire(0, 'yard');
  const cc = fresh().crateCap(0, 0), sc = fresh(); sc.setPerks({ storage: true }); ok(near(sc.crateCap(0, 0), cc * 2) && near(sc.pileCap(0), fresh().pileCap(0) * 2), 'Deep Bins doubles crates and the pile');
  const lc = fresh().liftCap(0), lf = fresh(); lf.setPerks({ lift: true }); ok(near(lf.liftCap(0), lc * 2), 'Express Lift doubles the cage');
  const sp = fresh(); sp.setPerks({ speed: true }); ok(near(sp.liftSpd(0), fresh().liftSpd(0) * 1.5), 'Faster Crews: 50% faster');
  const b = fresh(); const b0 = b.saleMult(); b.addBoost('paid2x', 2, 60); ok(near(b.saleMult(), b0 * 2), 'a 2x boost doubles sales');
  b.addBoost('paid2x', 2, 60); ok(b.S.boosts.length === 1 && near(b.S.boosts[0].t, 120), 'buying the same boost again adds time');
  run(b, 121); ok(b.S.boosts.length === 0 && near(b.saleMult(), b0), 'a boost runs out');
  ok(near(c.cashFor(60), Math.max(1, c.fullRate()) * 60), 'cashFor is the full chain\'s rate times the seconds');
  ok(fresh().cashFor(900) >= 900, 'cashFor never gives less than $1 a second');
  const g = fresh(); g.grant(500, 'Cash Crate'); ok(g.S.cash === 500 && g.S.runEarn === 0 && g.S.starEarn === 0 && g.starsFor() === 0, 'granted cash is not counted toward Stars');
  const sk = fresh(); crew(sk); const want = sk.idleRate() * 3600;
  ok(want > 0 && near(sk.skipTime(3600), want) && near(sk.S.cash, want), 'skipTime pays the managed rate for the time');
  const r = fresh(); let calls = 0;
  ok(r.redeem('a', () => calls++) && !r.redeem('a', () => calls++) && calls === 1, 'a purchase is applied once');
  for (let k = 0; k < 250; k++) r.redeem('id' + k);
  ok(r.redeemed.length === 200 && r.redeemed[199] === 'id249', 'the last 200 redeemed ids are kept');
}

// ---- helpers: every one is bought, and each level costs more
{
  const c = fresh(), H = D.HELP;
  ok(c.helpLevel('fore', 0) === 0 && near(c.helpCost('fore', 0), H.fore.c0) && !c.buyHelp('fore', 0), 'the Foreman costs $' + H.fore.c0 + ' and needs the cash');
  ok(!H.app && c.helpCost('app', 0, 0) === 0, 'there are no free or automatic helpers (no apprentices)');
  const f = fresh(); f.S.cash = 1e15; const costs = []; while (f.helpCost('fore', 0)) { costs.push(f.helpCost('fore', 0)); f.buyHelp('fore', 0); }
  ok(costs.length === H.fore.max && costs.every((x, k) => k === 0 || near(x, costs[k - 1] * H.fore.g)), 'Foreman levels climb x' + H.fore.g + ' each, up to ' + H.fore.max);
  ok(f.helpCost('fore', 0) === 0 && !f.buyHelp('fore', 0), 'nothing past the top Foreman level');
  c.S.cash = 1e12;
  ['fore', 'sup', 'brk'].forEach(t => {
    const a = c.helpCost(t, 0), cash = c.S.cash; ok(a > 0 && c.buyHelp(t, 0) && near(cash - c.S.cash, a) && c.helpCost(t, 0) > a * 3, t + ': bought for its price, and the next level costs far more');
  });
  ok(near(c.helpCost('plan', 0), H.plan.c0) && c.buyHelp('plan', 0) && c.helpCost('plan', 0) === 0, 'the Power Planner is one purchase');
  const r = fresh(); r.S.cash = 1e12; r.openMine(1); ok(near(r.helpCost('brk', 1), D.MINES[1].mult * H.brk.c0), 'a break room in a richer mine costs more');
}

// ---- the lift and minecart start slow and small; upgrades make them visibly faster and bigger
{
  const c = fresh();
  const l1 = c.liftStats(0, 1), l25 = c.liftStats(0, 25), y1 = c.cartStats(0, 1), y25 = c.cartStats(0, 25);
  ok(l1.spd < 0.6 && y1.spd < 0.6 && y1.wagons === 1, 'they start slow (lift ' + l1.spd.toFixed(2) + 'x, minecart ' + y1.spd.toFixed(2) + 'x, one wagon)');
  ok(l25.spd > l1.spd * 2.5 && l25.cap > l1.cap * 10, 'lift level 25: ' + (l25.spd / l1.spd).toFixed(1) + 'x faster, ' + (l25.cap / l1.cap).toFixed(0) + 'x the load');
  ok(y25.spd > y1.spd * 2.5 && y25.wagons === 3 && y25.rate > y1.rate * 50, 'minecart level 25: faster, 3 wagons, ' + (y25.rate / y1.rate).toFixed(0) + 'x the sales a second');
  ok(c.liftStats(0, 2).spd > l1.spd && c.liftStats(0, 2).cap > l1.cap && c.cartStats(0, 2).rate > y1.rate, 'every level is faster and bigger (before → after numbers in the panel)');
  ok(c.liftStats(0, 400).spd === D.LIFT.spdMax && c.cartStats(0, 400).spd === D.YARD.spdMax, 'speed tops out at ' + D.LIFT.spdMax + 'x');
  const d = fresh(); managed(d, [5], 1, 1); ok(d.flow(0, true).neck !== 'shafts', 'a level-5 shaft already outruns a level-1 lift or minecart (the early bottleneck)');
  const e = fresh(); managed(e, [5], 12, 12); ok(e.flow(0, true).neck === 'shafts', 'a few lift and minecart levels fix it');
}

// ---- the foreman buys within its budget and can be switched off
{
  // everybody is hired here (crew): a missing manager comes before any level
  const c = fresh(); c.S.cash = 1e9; crew(c); c.buyHelp('fore', 0); c.S.cash = 900;
  let ev = 0; c.on(e => { if (e.k === 'foreman') ev++; });
  run(c, 5); ok(ev > 0 && c.S.stats.foreBuys > 0, 'the Foreman buys upgrades by himself');
  ok(c.S.cash >= 0, 'never below zero');
  const h = fresh(); h.S.cash = 1e9; crew(h); h.buyHelp('fore', 0); const up = D.YARD.C0;   // the minecart is the slowest part of a new mine
  h.S.cash = up * 1.6; run(h, 5);
  ok(h.S.stats.foreBuys === 0 && h.S.cash === up * 1.6, '"Spend half": a $' + up + ' upgrade with $' + up * 1.6 + ' waits (it would take more than half)');
  h.S.cash = up * 2.2; run(h, 5); ok(h.S.stats.foreBuys >= 1 && h.S.cash >= up * 1.1 - 1e-9, '…and buys once it is half or less');
  const a = fresh(); a.S.cash = 1e9; crew(a); a.buyHelp('fore', 0); a.setForeman({ mode: 'all' }); a.S.cash = up; run(a, 5); ok(a.S.stats.foreBuys === 1 && a.S.cash < 1e-9, '"Spend all" uses everything');
  const sv = fresh(); sv.S.cash = 1e9; crew(sv); sv.buyHelp('fore', 0); sv.setForeman({ mode: 'save' }); const s2 = sv.buildCost(0); sv.S.cash = s2 * 0.5; run(sv, 5);
  ok(sv.S.stats.foreBuys === 0 && sv.S.cash >= s2 * 0.5, '"Save for next shaft" buys no level on the way to it'); sv.S.cash = s2 + 3; run(sv, 5); ok(sv.S.mines[0].shafts.length === 2 && sv.S.stats.foreBuys === 0, '…and builds it once the money is there');
  const off = fresh(); off.S.cash = 1e9; off.buyHelp('fore', 0); off.setForeman({ on: false }); run(off, 10); ok(off.S.stats.foreBuys === 0, 'switched off, the Foreman buys nothing');

  // the four ways he used to work against the player (December 2026, all four seen by a reviewer in a save of their own)
  // lev: for each open mine the levels of its shafts, then of its lift and its minecart; everybody is hired
  const DAY2 = [[61, 46, 32, 23, 2, 80, 75], [44, 29, 37, 41]], DAY4 = [[170, 155, 140, 126, 111, 100, 92], [54, 39, 37, 41], [64, 34, 27, 25]];
  const mines = (lev, cash, mode, L) => { const c = fresh(), n = lev.length - 1; c.S.cash = 1e300; for (let m = 1; m <= n; m++) c.openMine(m);
    lev.forEach((l, m) => { const M = c.S.mines[m]; while (M.shafts.length < l.length - 2) c.build(m); M.shafts.forEach((s, i) => { c.hire(m, 'shaft', i); s.L = l[i]; }); c.hire(m, 'lift'); c.hire(m, 'yard'); M.lift.L = l[l.length - 2]; M.yard.L = l[l.length - 1]; }); while (c.S.fore.L < L) c.buyHelp('fore', 0); c.setForeman({ mode }); c.S.cash = cash; return c; };
  { const c = mines(DAY4, 118e12, 'save', 5), price = c.buildCost(2); run(c, 15);   // day 4: $118T, and shaft 3 of Frostfang Peak costs $100T
    ok(near(price, 1e14, 0.01) && c.S.mines[2].shafts.length === 3 && c.S.stats.foreBuys === 0, 'Foreman, "Save for next shaft": with $118T he builds the $100T shaft and buys no level (' + c.S.mines[2].shafts.length + ' shafts, ' + c.S.stats.foreBuys + ' levels)');
    const d = mines(DAY4, 60e12, 'save', 5); let least = 60e12; for (let i = 0; i < 1200 && d.S.mines[2].shafts.length === 2; i++) { d.step(0.05); if (d.S.mines[2].shafts.length === 2) least = Math.min(least, d.S.cash); } ok(d.S.stats.foreBuys === 0 && least >= 60e12, 'Foreman, "Save for next shaft": and until he can, he buys nothing at all'); }
  for (const mode of ['half', 'all', 'save']) { const c = mines(DAY2, 278e9, mode, 5); let low = Infinity;   // day 3: $278B, and Frostfang Peak costs $100B
    for (let i = 0; i < 1200; i++) { c.step(0.05); low = Math.min(low, c.S.cash); } ok(near(c.mineCost(2), 1e11) && low >= 1e11 && (c.S.stats.foreBuys > 0 || c.S.mines[1].shafts.length > 2), 'Foreman, "' + mode + '": from $278B he spends what is over the price of the next mine ($100B) and never goes below it (lowest $' + (low / 1e9).toFixed(0) + 'B)'); }
  for (const mode of ['half', 'all', 'save']) { const c = mines(DAY4, 1e300, mode, 5); c.openMine(3); const M = c.S.mines[3]; M.shafts[0].mgr = false; M.shafts[0].L = 109; c.S.cash = c.hireCost(3, 'yard') * 40; const at = {}; let buys = 0;   // Cinder Gorge, nobody hired, a shaft on level 109
    c.on(e => { if (e.m === 3 && e.k === 'hire') at[e.kind] = buys; if (e.k === 'up') buys++; }); run(c, 6); ok(M.shafts[0].mgr && M.lift.boss && M.yard.boss && at.shaft === 0 && at.lift === 0 && at.yard === 0, 'Foreman, "' + mode + '": a mine nobody runs gets its three managers before anything gets a level'); }
  { const c = mines(DAY2, 1e12, 'all', 5); c.touch(1.7e12); const far = c.offline(1.7e12 + 7200e3), b0 = c.S.stats.foreBuys, n0 = c.S.mines[1].shafts.length; run(c, 55); const kept = c.S.stats.foreBuys - b0; run(c, 10); ok(far.cash > 0 && kept === 0 && c.S.stats.foreBuys > b0 && c.S.mines[1].shafts.length === n0, 'Foreman: after "Welcome back" the first minute is yours');
    if (c.youFirst) { c.youFirst(); const b1 = c.S.stats.foreBuys; c.setForeman({ mode: 'half' }); run(c, 55); ok(c.S.stats.foreBuys === b1 && c.foreRest() > 0, 'Foreman: the minute starts again when the card closes, and choosing a setting does not end it'); } else ok(false, 'Foreman: no minute to start'); }
  { const c = mines([[30, 30, 30, 30], [30, 30, 30, 30]], 1e13, 'save', 1), ev = []; c.S.mines[1].shafts[1].mgr = false; c.on(e => { if (e.k === 'hire' || e.k === 'build') ev.push(e.k + ':' + e.by); }); run(c, 9); ok(ev.slice(0, 2).join() === 'hire:fore,build:fore', 'Foreman: the page can tell his hiring and building from yours (' + ev.slice(0, 2) + ')'); }
}

// ---- a new mine comes with the manager of its first shaft
{
  const c = fresh(); ok(!c.S.mines[0].shafts[0].mgr, 'the very first shaft is still worked by hand'); c.S.cash = 1e300; c.openMine(1); const M = c.S.mines[1]; ok(M.shafts[0].mgr && !M.lift.boss && !M.yard.boss && c.isAuto(1, 0), 'a new mine: the first shaft has its manager and digs by itself, the lift and the minecart are yours to hire');
  c.build(1); ok(!M.shafts[1].mgr, 'a new mine: only the first one is included');
  // what is on the counter as "$/s" is what the mine makes now
  const w = fresh(); managed(w, [30, 20], 30, 30); w.touch(1.7e12); run(w, 30); const i0 = w.income(), got = w.offline(1.7e12 + 8 * 3600e3).cash; run(w, 2); ok(got > i0 * 1000 && w.income() < i0 * 3, 'income: what came in while you were away is not in the "$/s" (' + T0(i0) + ' before, ' + T0(w.income()) + ' after ' + T0(got) + ')'); function T0(x) { return '$' + x.toExponential(1); }
  // the goal "Wake up a slacker" does not wait for minutes
  const s = MLCore.create(null, { random: () => 0.9 }); s.S.cash = 1e6; s.hire(0, 'shaft', 0); s.S.goal = D.GOALS.findIndex(g => g.id === 'wake'); let t = 0; while (!s.slackers(0).length && t < 300) { s.step(0.05); s.checkNow(); t += 0.05; } ok(t <= D.SLACK.goal + 1, 'goal "Wake up a slacker": somebody sits down within ' + D.SLACK.goal + ' seconds (' + t.toFixed(1) + ')');
}

// ---- the power planner fires powers when they're ready
{
  const c = fresh(); c.S.cash = 1e9; c.hire(0, 'shaft', 0); c.hire(0, 'lift');
  run(c, 2); ok(c.S.stats.abil === 0, 'without the Planner powers wait for you');
  c.buyHelp('plan', 0); run(c, 1); ok(c.S.stats.abil === 2, 'with the Planner every ready power fires by itself');
  run(c, D.ABILITY.sec + D.ABILITY.cd + 1); ok(c.S.stats.abil === 4, 'and again after its rest');
  c.setPlanner(false); run(c, D.ABILITY.sec + D.ABILITY.cd + 1); ok(c.S.stats.abil === 4, 'switched off, it waits');
}

// ---- slacking: work stops, a tap wakes them, help reduces it, away earnings ignore it
{
  let seed = 7; const rng = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const c = MLCore.create(null, { random: rng }); c.S.cash = 1e9; c.hire(0, 'shaft', 0); c.S.cash = 0;
  let sl = null; c.on(e => { if (e.k === 'slack' && !sl) sl = e; });
  run(c, D.SLACK.first - 1); ok(!sl, 'nobody slacks in the first ' + D.SLACK.first + ' s');
  run(c, D.SLACK.max * D.SLACK.mgr + 5); ok(sl && sl.first, 'someone sits down within a couple of minutes');
  const c2 = MLCore.create(null, { random: rng }); crew(c2); run(c2, 10);
  ok(c2.forceSlack(0, 'shaft', 0), 'force a slack (test helper)'); c2.step(c2.STEP);
  const s = c2.S.mines[0].shafts[0], ph = s.ph, t = s.t, mined = c2.S.stats.mined;
  run(c2, 5); ok(s.slk > 0 && s.ph === ph && s.t === t && c2.S.stats.mined === mined, 'a slacking shaft stops dead');
  ok(c2.slackers(0).length === 1 && c2.slackers(0)[0].kind === 'shaft', 'slackers() lists them');
  ok(c2.tapShaft(0, 0) === 0 && s.slk === 0 && c2.S.stats.wakes === 1 && s.burst >= D.SLACK.wakeBurst - 1e-9, 'a tap wakes them, with a speed burst');
  run(c2, 3); ok(c2.S.stats.mined > mined, 'and they get back to work');
  c2.forceSlack(0, 'shaft', 0); c2.step(c2.STEP); run(c2, D.SLACK.dur + 1); ok(s.slk === 0, 'a slack ends by itself after ' + D.SLACK.dur + ' s');
  c2.forceSlack(0, 'lift'); c2.step(c2.STEP); const ly = c2.S.mines[0].lift.y; run(c2, 2); ok(c2.S.mines[0].lift.slk > 0 && c2.S.mines[0].lift.y === ly, 'the lift operator can slack too');
  ok(c2.tapLift(0) === 'wake' && c2.S.mines[0].lift.slk === 0, 'tapping the lift wakes the operator');
  c2.forceSlack(0, 'yard'); c2.step(c2.STEP); ok(c2.S.mines[0].yard.slk > 0 && c2.tapYard(0) === 'wake' && c2.S.mines[0].yard.slk === 0, 'tapping the minecart wakes the driver');
  const un = MLCore.create(null, { random: rng }); un.forceSlack(0, 'lift'); un.forceSlack(0, 'shaft', 0); run(un, 300); ok(un.S.stats.slacks === 0, 'parts without a manager never slack (they only move when you tap)');
  // supervisor
  c2.S.cash = 1e9; c2.buyHelp('sup', 0); c2.forceSlack(0, 'shaft', 0); c2.step(c2.STEP);
  run(c2, D.HELP.sup.delay[0] + 0.2); ok(s.slk === 0 && c2.S.stats.autoWakes === 1, 'the Supervisor wakes a slacker after ' + D.HELP.sup.delay[0] + ' s');
  // break room: fewer, shorter slacks
  const count = (brk, perk) => { let sd = 11; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647; const x = MLCore.create(null, { random: r }); x.S.cash = 1e12; for (let k = 0; k < 4; k++) { if (k) x.build(0); x.hire(0, 'shaft', k); } x.hire(0, 'lift'); x.hire(0, 'yard'); for (let b = 0; b < brk; b++) x.buyHelp('brk', 0); if (perk) x.setPerks({ auto: true }); x.S.cash = 0; run(x, 1800); return x.S.stats.slacks; };
  const n0 = count(0), n1 = count(1), n3 = count(3);
  ok(n0 > 0 && n1 < n0 * 0.6 && n3 < n1, 'a break room cuts slacking, more with each level (' + n0 + ' → ' + n1 + ' → ' + n3 + ' in 30 min)');
  ok(count(0, true) === 0, 'Auto-Run: nobody slacks');
  // away and skipTime use the steady rate, whoever is slacking
  const a = MLCore.create(null, { random: rng }); crew(a); a.forceSlack(0, 'shaft', 0); a.forceSlack(0, 'lift'); a.step(a.STEP);
  const r = a.idleRate(), now = 1.8e12; a.S.lastSeen = now - 3600e3;
  ok(near(a.offline(now).cash, r * 3600 * 0.5, 1e-6), 'away earnings ignore slacking');
  ok(near(a.skipTime(600), r * 600, 1e-9), 'skipTime ignores slacking');
  // conservation with slacking, tapping and the foreman all at work
  const k = MLCore.create(null, { random: rng }); managed(k, [30, 20, 12], 8, 6); k.S.cash = 1e9; k.build(0); k.buyHelp('fore', 0); k.S.cash = 1e4;
  for (let n = 0; n < 50; n++) { k.tapShaft(0, 3); run(k, 1); }
  run(k, 900);
  ok(k.S.stats.slacks > 3 && near(k.S.stats.mined, k.inventory() + k.S.stats.sold, 1e-9),  'ore is still conserved with slacking, taps and the Foreman (' + k.S.stats.slacks + ' slacks)');
}

// ---- saves: helpers come back; an old save without them loads
{
  const c = fresh(); c.S.cash = 1e12; c.buyHelp('fore', 0); c.setForeman({ mode: 'save', on: false }); c.buyHelp('sup', 0); c.buyHelp('plan', 0); c.buyHelp('brk', 0); c.S.stats.wakes = 4;
  const d = MLCore.create(JSON.parse(JSON.stringify(c.save())));
  ok(d.S.fore.L === 1 && d.S.fore.mode === 'save' && !d.S.fore.on && d.S.sup === 1 && d.S.plan.L === 1 && d.S.mines[0].brk === 1 && d.S.stats.wakes === 4, 'every helper and setting comes back');
  const old = JSON.parse(JSON.stringify(fresh().save())); delete old.fore; delete old.sup; delete old.plan; delete old.mines[0].brk; delete old.stats.wakes;
  const o = MLCore.create(old);
  ok(o.S.fore.L === 0 && o.S.fore.on && o.S.fore.mode === 'half' && o.S.sup === 0 && o.S.plan.L === 0 && o.S.mines[0].brk === 0 && o.S.stats.wakes === 0, 'a save from before helpers loads with none');
  const j = MLCore.create({ fore: { L: 99, mode: 'evil' }, sup: -2, plan: 'x', mines: [{ brk: 50, shafts: [{ app: 99, mgr: true }] }] });
  ok(j.S.fore.L === D.HELP.fore.max && j.S.fore.mode === 'half' && j.S.sup === 0 && j.S.plan.L === 0 && j.S.mines[0].brk === D.HELP.brk.max && !('app' in j.S.mines[0].shafts[0]), 'junk helper values are cleaned');
  const p = fresh(); p.S.cash = 1e12; p.buyHelp('fore', 0); p.buyHelp('brk', 0); p.hire(0, 'lift'); p.hire(0, 'yard'); p.build(0); p.hire(0, 'shaft', 1); p.S.runEarn = p.S.starEarn = 3e7; p.prestige(); p.S.cash = 1e12; p.build(0);
  ok(p.S.fore.L === 1 && p.S.mines[0].brk === 0 && !p.S.mines[0].yard.boss && !p.S.mines[0].shafts[1].mgr, 'cashing in keeps the company\'s Foreman, Supervisor and Planner, and resets each mine\'s managers and break room');
}

// ---- pacing: a player who taps 4 times a second (the miner, the lift or the minecart, whichever is waiting), wakes
// slackers quickly and buys sensibly: managers first, then the bottleneck, helpers when they cost under a third of the cash.
{
  let seed = 12345; const rng = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const c = MLCore.create(null, { random: rng }), S = c.S, ev = {}, helpers = [], necks = {}; let t = 0, firstTap = null;
  const mark = k => { if (ev[k] == null) ev[k] = t; };
  c.on(e => {
    if (e.k === 'sale') mark('sale'); if (e.k === 'up') mark('up'); if (e.k === 'up' && e.kind !== 'shaft') mark(e.kind + 'Up');
    if (e.k === 'hire') mark(e.kind === 'shaft' ? 'mgr' + e.i + 'm' + e.m : e.kind + 'Boss' + e.m);
    if (e.k === 'build') mark('s' + (e.i + 1) + 'm' + e.m); if (e.k === 'mine') mark('mine' + e.m);
    if (e.k === 'helper') helpers.push([t, e.type + ' L' + e.L]);
  });
  let tapT = 0, dT = 0, nT = 0;
  while (t < 2 * 3600) {
    if (tapT >= 0.25) {
      tapT = 0; const M = S.mines[S.cur], m = S.cur;
      // one tap: whatever is waiting for a tap, furthest down the chain first (the minecart, the lift, then a miner)
      if (!c.yardAuto(m) && M.yard.ph === 'idle' && M.yard.pile > 0) c.tapYard(m);
      else if (!c.liftAuto(m) && M.lift.ph === 'idle' && M.lift.cargo === 0 && M.shafts.some(s => s.bin > 0)) c.tapLift(m);
      else { const i = M.shafts.findIndex(s => !s.mgr && s.ph === 'idle'); if (i >= 0) c.tapShaft(m, i); else if (M.shafts.some(s => !s.mgr)) c.tapShaft(m, M.shafts.findIndex(s => !s.mgr)); }
      if (firstTap == null) firstTap = t;
    }
    c.step(c.STEP); t += c.STEP; tapT += c.STEP; dT += c.STEP; nT += c.STEP;
    if (nT >= 1 && t < 600) { nT = 0; const n = c.flow(0, true).neck; necks[n] = (necks[n] || 0) + 1; }
    if (dT >= 0.5) {
      dT = 0;
      S.mines.forEach((M, m) => c.slackers(m).forEach(x => { const u = x.kind === 'yard' ? M.yard : x.kind === 'lift' ? M.lift : M.shafts[x.i]; if (u.sw >= 1.5) c.wake(m, x.kind, x.i); }));
      if (S.stats.abil < 3) S.mines.forEach((M, m) => M.shafts.forEach((s, i) => { if (s.mgr && s.cd <= 0) c.ability(m, 'shaft', i); }));   // tries powers a few times
      for (let m = 1; m < S.mines.length; m++) if (!S.mines[m].open && c.openMine(m)) break;
      const buyIf = (type, m) => { const h = c.helpCost(type, m); if (h && h <= S.cash / 3) c.buyHelp(type, m); };
      buyIf('fore', 0); buyIf('sup', 0); buyIf('plan', 0);
      S.mines.forEach((M, m) => {
        if (!M.open) return;
        buyIf('brk', m);
        M.shafts.forEach((s, i) => { if (!s.mgr) c.hire(m, 'shaft', i); });
        if (M.shafts[0].mgr) { c.hire(m, 'lift'); if (M.lift.boss) c.hire(m, 'yard'); }
        c.build(m);
        const want = !M.shafts[0].mgr ? c.hireCost(m, 'shaft', 0) : !M.lift.boss ? c.hireCost(m, 'lift') : !M.yard.boss ? c.hireCost(m, 'yard') : 0;
        if (want && S.cash >= want * 0.5) return;                  // nearly there: saving up for the next manager
        for (let k = 0; k < 20; k++) {
          const f = c.flow(m, true); const opts = f.neck === 'shafts' ? M.shafts.map((s, i) => ['shaft', i]) : [[f.neck, 0]];
          let best = null, bc = Infinity; opts.forEach(o => { const inf = c.upInfo(m, o[0], o[1], 1); if (inf && inf.cost < bc) { bc = inf.cost; best = o; } });
          if (!best || !c.buyUp(m, best[0], best[1], 1)) break;
        }
      });
    }
  }
  const f = x => (x == null ? 'never' : x.toFixed(1) + ' s');
  console.log('pacing: first sale ' + f(ev.sale - firstTap) + ' after the first tap, first upgrade ' + f(ev.up) + ', first lift upgrade ' + f(ev.liftUp) + ', first minecart upgrade ' + f(ev.yardUp) +
    ', shaft 1 manager ' + f(ev.mgr0m0) + ', lift operator ' + f(ev.liftBoss0) + ', minecart driver ' + f(ev.yardBoss0) + ', shaft 2 manager ' + f(ev.mgr1m0));
  console.log('pacing: shaft 2 ' + f(ev.s2m0) + ', 3 ' + f(ev.s3m0) + ', 4 ' + f(ev.s4m0) + ', 5 ' + f(ev.s5m0) + ', 6 ' + f(ev.s6m0) + ', 7 ' + f(ev.s7m0) + ', 8 ' + f(ev.s8m0) + ', Ruby Ridge ' + f(ev.mine1) + ', Frostfang ' + f(ev.mine2));
  console.log('bottleneck in the first 10 minutes (seconds): ' + JSON.stringify(necks));
  console.log('helpers bought (bot): ' + helpers.map(h => h[1] + ' ' + (h[0] / 60).toFixed(1) + 'm').join(', '));
  console.log('slacks ' + S.stats.slacks + ', woken by the bot ' + S.stats.wakes + ', by the Supervisor ' + S.stats.autoWakes);
  ok(ev.sale - firstTap < 8, 'first sale under 8 s after the first tap');
  ok(ev.up < 15, 'first upgrade under 15 s');
  ok(ev.mgr0m0 >= 15 && ev.mgr0m0 <= 60, 'the first manager is bought within 15-60 s');
  ok(ev.liftBoss0 < 180 && ev.yardBoss0 < 240, 'the lift operator and minecart driver come in the first few minutes');
  ok(ev.yardUp < 30 && ev.liftUp < 60, 'the slow minecart and lift are the first things holding the mine back (their first upgrades come early)');
  ok(ev.s2m0 < 240 && ev.s2m0 > 90, 'shaft 2 between 1.5 and 4 minutes');   // (this one never stops to look: a child needs about 4, see below)
  ok(ev.s6m0 > 20 * 60, 'shaft 6 takes more than 20 minutes');
  const gaps = [ev.s3m0 - ev.s2m0, ev.s4m0 - ev.s3m0, ev.s5m0 - ev.s4m0, ev.s6m0 - ev.s5m0];
  // shafts 2 to 5 come before Ruby Ridge; once it opens its money makes Sunny Hollow's last shafts cheap, so shaft 6 is not held to the trend
  ok(gaps.slice(0, 3).every((g, k) => k === 0 || g >= gaps[k - 1] * 0.95) && gaps[2] > gaps[0] * 2 && gaps[3] > gaps[0], 'new shafts come further apart as you go (gaps ' + gaps.map(g => (g / 60).toFixed(1) + 'm').join(', ') + ')');
  const company = ['fore', 'sup'].map(ty => helpers.filter(h => h[1].indexOf(ty + ' ') === 0).map(h => h[0]));
  // goal rewards and opening Ruby Ridge make some levels come close together, so this checks the trend: the later gaps
  // are on average longer than the first one
  const gapsOf = ts => ts.slice(1).map((x, k) => x - ts[k]);
  ok(company.every(ts => { const g = gapsOf(ts); const later = g.slice(1); return ts.length >= 4 && later.reduce((a, b) => a + b, 0) / later.length > g[0] * 0.9; }),
    'Foreman and Supervisor levels come further apart (gaps ' + company.map(ts => gapsOf(ts).map(g => (g / 60).toFixed(1)).join('/') + ' min').join('; ') + ')');
  ok(helpers.length >= 4 && helpers[0][0] > 120, 'helpers are bought, never free, and the first one takes a few minutes to afford (' + f(helpers[0] && helpers[0][0]) + ')');
}

// ---- hired hands: a cap from play, one more free in every shaft per Extra Hands pass, old saves keep theirs; Mega Profits
{
  const c = fresh(); c.S.cash = 1e12;
  const r0 = c.rate(0, 0), cost0 = c.handCost(0, 0);
  ok(near(cost0, D.HANDS.c0) && c.handMax() === D.HANDS.max, 'the first hand costs $' + D.HANDS.c0 + ' and a shaft can hire ' + D.HANDS.max);
  ok(c.hireHand(0, 0) && near(c.rate(0, 0), r0 * (1 + D.HANDS.bonus)), 'a hired hand adds ' + D.HANDS.bonus * 100 + '% to the shaft');
  ok(near(c.handCost(0, 0), D.HANDS.c0 * D.HANDS.g), 'each hand costs more than the last');
  ok(c.hireHand(0, 0) && !c.hireHand(0, 0) && c.S.mines[0].shafts[0].x === D.HANDS.max, 'no more than the cap from play');
  const m0h = c.saleMult(); c.S.cash = 0; c.setPerks({ crew1: true });
  ok(c.handMax() === D.HANDS.max && c.extraHands(0, 0) === 1 && near(c.rate(0, 0), r0 * (1 + D.HANDS.bonus * (D.HANDS.max + 1))) && c.S.cash === 0 && near(c.saleMult(), m0h * D.PERK.hands), 'Extra Hands I: one more in the shaft at once, free, and every sale pays ' + Math.round(D.PERK.hands * 100 - 100) + '% more');
  const c2 = fresh(); c2.setPerks({ crew1: true }); c2.S.cash = 1e12; c2.build(0); ok(c2.extraHands(0, 1) === 1 && near(c2.rate(0, 1), D.SHAFT.PG * D.SHAFT.P0 * (1 + D.HANDS.bonus)), 'a shaft with no hired hands gets one too, new ones included');
  c.setPerks({ crew1: true, crew2: true, crew3: true }); ok(c.extraHands(0, 0) === 3 && near(c.saleMult(), m0h * Math.pow(D.PERK.hands, 3)), 'all three passes: three more');
  c.setPerks({}); ok(c.extraHands(0, 0) === 0 && near(c.rate(0, 0), r0 * (1 + D.HANDS.bonus * D.HANDS.max)) && near(c.saleMult(), m0h), 'without the passes everything is as it was'); c.S.cash = 1e12;
  // the passes used to be room for more paid hands: a save that hired past the cap keeps them, and they count as the pass's
  const past = JSON.parse(JSON.stringify(c.save())); past.mines[0].shafts[0].x = D.HANDS.max + 1;
  const sv = MLCore.create(past); ok(sv.S.mines[0].shafts[0].x === D.HANDS.max + 1 && !sv.hireHand(0, 0) && near(sv.rate(0, 0), r0 * (1 + D.HANDS.bonus * (D.HANDS.max + 1))), 'hands hired past the cap are kept');
  sv.setPerks({ crew1: true }); ok(sv.extraHands(0, 0) === 0, 'and count as the pass\'s'); sv.setPerks({ crew1: true, crew2: true }); ok(sv.extraHands(0, 0) === 1, 'the next pass adds to them');
  const old = MLCore.create({ v: 2, mines: [{ open: true, shafts: [{ L: 7, mgr: true }] }] }); ok(old.S.mines[0].shafts[0].x === 0 && near(old.rate(0, 0), old.rateAt(0, 0, 7)), 'old saves start with no hands');
  ok(near(c.handCost(0, 1) || 0, 0) && (c.build(0), near(c.handCost(0, 1), D.HANDS.c0 * D.SHAFT.PG)), 'deeper shafts\' hands cost more');
  // ore is still conserved with hands
  const k = fresh(); managed(k, [12, 8], 20, 20); k.S.mines[0].shafts[0].x = 2; k.S.mines[0].shafts[1].x = 1;
  run(k, 120); ok(near(k.S.stats.mined, k.inventory() + k.S.stats.sold, 1e-6), 'ore is conserved with hired hands');
  const mg = fresh(); const m0 = mg.saleMult(); mg.setPerks({ mega: true }); ok(near(mg.saleMult(), m0 * 2), 'Mega Profits doubles sales');
  mg.setPerks({ mega: true, x2: true }); ok(near(mg.saleMult(), m0 * 4), 'with 2x Profits it is 4x');
  mg.setPerks({ x2: true, nonsense: true }); ok(near(mg.saleMult(), m0 * 2) && !('nonsense' in mg.perks), 'unknown perks are ignored');
}

// ---- Star Powers: bought with Stars, kept for good, and spending never lowers the income bonus
{
  const c = fresh(); c.S.stars = 100; const m0 = c.saleMult();
  ok(c.starsLeft() === 100 && c.powerCost('arm') === D.POWERS.arm.c0 && c.powerCost('nope') === 0 && !c.buyPower('nope'), 'power prices start at c0');
  let ev = null; c.on(e => { if (e.k === 'power') ev = e; });
  ok(c.buyPower('arm') && c.powerLevel('arm') === 1 && c.starsLeft() === 95 && c.S.stars === 100 && near(c.saleMult(), m0) && ev && ev.id === 'arm' && ev.L === 1 && ev.cost === 5, 'buying a power spends Stars but keeps the income bonus');
  ok(c.powerCost('arm') === Math.round(D.POWERS.arm.c0 * D.POWERS.arm.g) && c.starsSpent() === 5, 'each level costs g times more');
  const poor = fresh(); poor.S.stars = 4; ok(!poor.buyPower('arm') && poor.powerLevel('arm') === 0, 'a power you can\'t afford isn\'t bought');
  const mx = fresh(); mx.S.stars = 1e9; for (let k = 0; k < 20; k++) mx.buyPower('night');
  ok(mx.powerLevel('night') === D.POWERS.night.max && mx.powerCost('night') === 0 && !mx.buyPower('night'), 'a power stops at its top level');
  ok(mx.offlineCap() === D.OFFLINE.cap + D.POWERS.night.max * 3600, 'Night Shift adds an hour of away earnings per level');
  // Strong Arm
  const a0 = fresh(), a1 = fresh(); a1.S.stars = 100; a1.buyPower('arm'); a1.buyPower('arm'); const st = a1.saleMult() / a0.saleMult();
  a0.tapShaft(0, 0); a1.tapShaft(0, 0); ok(near(a1.S.cash, a0.S.cash * 3 * st), 'Strong Arm: a tap chips (1 + level) nuggets');
  // Brighter Stars
  const b = fresh(); b.S.stars = 1000; const bm = b.starMult(); b.buyPower('shine');
  ok(near(bm, 101) && near(b.starVal(), 0.11) && near(b.starMult(), 1 + 0.11 * 1000), 'Brighter Stars: every Star is worth 1% more per level');
  // Greased Gear
  const g = fresh(); managed(g, [10], 5, 5); const ls = g.liftSpd(0), ys = g.yardSpd(0), yr = g.yardRate(0); g.S.stars = 100; g.buyPower('gear');
  ok(near(g.liftSpd(0), ls * 1.15) && near(g.yardSpd(0), ys * 1.15) && g.yardRate(0) > yr && near(g.gearMult(), 1.15), 'Greased Gear: the lift and minecart move 15% faster per level');
  // Haggler
  const h = fresh(); const bc = h.buildCost(0), mc = h.mineCost(1); h.S.stars = 100; h.buyPower('deal');
  ok(near(h.buildCost(0), bc * 0.9) && near(h.mineCost(1), mc * 0.9) && mc === D.MINES[1].cost, 'Haggler: new shafts and mines cost 10% less per level');
  h.S.cash = mc * 0.9; ok(h.openMine(1) && near(h.S.cash, 0, 1e-6), 'and the lower price is what is charged');
  // Loyal Crew
  const w = fresh(); w.S.stars = 100; w.S.cash = 1e15; w.build(0); w.build(0);
  ok(w.buyPower('crew') && w.S.mines[0].lift.boss && w.S.mines[0].yard.boss && w.S.mines[0].shafts[0].mgr && !w.S.mines[0].shafts[1].mgr, 'Loyal Crew 1: the lift operator, the driver and the first manager work for free, straight away');
  w.buyPower('crew'); ok(w.S.mines[0].shafts[1].mgr && !w.S.mines[0].shafts[2].mgr && w.crewShafts() === 2, 'Loyal Crew 2 covers two shafts');
  w.build(0); ok(!w.S.mines[0].shafts[3].mgr, 'a shaft past the crew still needs hiring');
  w.S.cash = 1e15; w.openMine(1); ok(w.S.mines[1].lift.boss && w.S.mines[1].shafts[0].mgr, 'the crew turns up at a new mine too');
  // Head Start, and the crew after cashing in
  w.buyPower('head'); w.S.starEarn = MLCore.earnFor(w.S.stars + 50) * 1.01; let pe = null; w.on(e => { if (e.k === 'prestige') pe = e; });
  const from = w.starMult(), gain = w.prestige();
  ok(gain === 50 && w.S.cash === D.POWERS.head.cash[0] && w.headCash() === 500 && w.S.mines[0].shafts.length === 1 && w.S.mines[0].shafts[0].mgr && w.S.mines[0].lift.boss && !w.S.mines[1].open, 'after cashing in: Head Start cash, and the crew is already at work');
  ok(pe && pe.gain === 50 && near(pe.from, from) && near(pe.to, w.starMult()) && pe.head === 500 && w.powerLevel('crew') === 2, 'the prestige event says what changed; powers are kept');
  // save and load
  const sv = JSON.parse(JSON.stringify(w.save())), r = MLCore.create(sv);
  ok(sv.v === 3 && r.powerLevel('crew') === 2 && r.powerLevel('head') === 1 && r.starsLeft() === w.starsLeft(), 'powers are saved');
  const bad = MLCore.create({ stars: 5, pow: { crew: 99, head: -3, shine: 'x', junk: 4 } });
  ok(bad.powerLevel('crew') === D.POWERS.crew.max && bad.powerLevel('head') === 0 && bad.powerLevel('shine') === 0 && !('junk' in bad.S.pow) && bad.starsLeft() === 0, 'a broken save\'s powers are clamped, and Stars left never go below zero');
  const old = MLCore.create({ v: 2, cash: 77, stars: 3, mines: [{ open: true, shafts: [{ L: 9, mgr: true }] }, { open: true, shafts: [{ L: 2 }] }] });
  ok(old.S.cash === 77 && old.powerLevels() === 0 && old.S.mines.length === D.MINES.length && old.S.mines[1].open && !old.S.mines[3].open && old.S.mines[0].shafts[0].L === 9, 'a save from before powers and the deep mines loads as it was');
  ok(c.count('powers') === 1 && mx.count('powers') === D.POWERS.night.max && D.POWER_ORDER.length === Object.keys(D.POWERS).length && D.POWER_ORDER.every(id => D.POWERS[id]), 'the powers goal counts levels; every power is listed');
  const total = Object.keys(D.POWERS).reduce((t, id) => { let x = 0; for (let L = 1; L <= D.POWERS[id].max; L++) x += Math.round(D.POWERS[id].c0 * Math.pow(D.POWERS[id].g, L - 1)); return t + x; }, 0);
  const upTo = MLCore.starsAt(D.TOWER.c0), top = id => { const P = D.POWERS[id]; let x = 0; for (let L = 1; L <= P.max; L++) x += Math.round(P.c0 * Math.pow(P.g, L - 1)); return x; };
  ok(['crew', 'gear', 'arm', 'night', 'deal'].reduce((t, id) => t + top(id), 0) < upTo && total > upTo * 5, 'the Stars of a finished company pay for five whole powers; the last levels of Head Start and Brighter Stars are for after that (' + total + ' in all, ' + upTo + ' by then)');
}

// ---- the deep mines, and who earns what
{
  ok(D.MINES.length === 6 && D.MINES.every((M, m) => m === 0 || (M.mult > D.MINES[m - 1].mult * 1000 && M.cost > D.MINES[m - 1].cost * 1000)), 'six mines, each at least x1,000 the one before');
  ok(D.MINES.every(M => M.ores.length === M.shafts && M.ores.every(o => D.ORES[o]) && M.pal && M.pal.rock.length === 4), 'every mine has an ore for each shaft and its own colours');
  ok(D.MINES.slice(3).every((M, k) => M.mult / D.MINES[k + 2].mult >= 1e6 && M.unlockG > D.SHAFT.unlockG), 'the deep mines step x1M or more, and their shafts get dearer faster');
  const c = fresh(); c.S.cash = 1e300; [1, 2, 3].forEach(m => c.openMine(m));
  const M3 = D.MINES[3]; c.S.cash = 1e300;
  ok(near(c.buildCost(3), M3.mult * D.SHAFT.unlock0) && (c.build(3), near(c.buildCost(3), M3.mult * D.SHAFT.unlock0 * M3.unlockG)), 'Cinder Gorge shafts step by its own unlockG');
  ok((c.build(0), c.build(0), near(c.buildCost(0), D.SHAFT.unlock0 * Math.pow(D.SHAFT.unlockG, 2))), 'the first mines keep the old shaft prices from shaft 4 on');
  ok(!c.openMine(5) && c.openMine(4) && c.openMine(5) && c.count('mines') === 6, 'mines open in order, all the way down');
  // shares: a shaft's share of its mine, and each mine's share of the company
  const s = fresh(); managed(s, [10, 10], 30, 30);
  ok(near(s.shaftShare(0, 0) + s.shaftShare(0, 1), 1) && near(s.shaftShare(0, 1) / s.shaftShare(0, 0), D.SHAFT.PG) && s.shaftShare(0, 5) === 0 && s.shaftShare(4, 0) === 0, 'shaftShare: a deeper shaft at the same level earns 8 times the share');
  const sh0 = s.mineShares(); ok(sh0.length === 6 && near(sh0[0], 1) && sh0[1] === 0, 'with one mine open it earns everything');
  s.S.cash = 1e300; s.openMine(1); crew(s, 1); s.S.cash = 0; const sh = s.mineShares();
  ok(near(sh[0] + sh[1], 1) && sh[1] > 0 && sh[1] < 1, 'mineShares add up to 1');
  s.S.mines[1].shafts[0].L = 30; s.S.mines[1].lift.L = 20; s.S.mines[1].yard.L = 20; ok(s.mineShares()[1] > 0.9, 'a new mine at a modest level earns over 90% of the money');
}

// ---- one rule per mine, the passes' own part, and the Golden Headframe
{
  const R = D.MINES.map(M => M.rule);
  ok(!R[0] && R.slice(1).every((x, k) => x && D.MINES[k + 1].ruleTx) && new Set(R.slice(1).map(x => Object.keys(x)[0])).size === 5, 'every mine after the first has one rule of its own, and says it');
  const c = fresh(); c.S.cash = 1e300; for (let m = 1; m < 6; m++) c.openMine(m);
  const f = m => c.S.mines[m], base = (m, k) => k / D.MINES[m].mult;
  c.S.cash = 0; c.S.cur = 0; c.tapShaft(0, 0); const t0 = c.S.cash; c.S.cash = 0; c.tapShaft(1, 0); ok(near(c.S.cash / t0, 3 * D.MINES[1].mult, 1e-6), 'Ruby Ridge: a tap chips off 3 times as much');
  ok(near(c.yardSpd(2), 1.4 * c.yardSpd(0)) && near(c.liftSpd(3), 1.4 * c.liftSpd(0)) && near(c.liftSpd(2), c.liftSpd(0)), 'Frostfang: a 40% faster minecart. Cinder Gorge: a 40% faster lift');
  ok(near(base(4, c.liftCap(4)), 1.5 * base(0, c.liftCap(0))) && near(base(4, c.cartCap(4)), 1.5 * base(0, c.cartCap(0))), 'Comet Crater: the lift and the wagons carry half as much again');
  const p = fresh(); p.S.cash = 1e300; for (let m = 1; m < 6; m++) p.openMine(m); crew(p, 5); p.S.cash = 0; let echo = 0, n = 0, right = true; p.on(e => { if (e.k === 'sale' && e.m === 5) { n++; right = right && !!e.echo === (n % 10 === 0) && near(e.cash / e.amt / p.saleMult(), e.echo ? 3 : 1, 1e-6); if (e.echo) echo++; } });
  run(p, 600); ok(n >= 20 && echo === Math.floor(n / 10) && right, 'Prism Deep: every 10th sale pays 3 times as much (' + echo + ' of ' + n + ')');
  const inc = p.flow(5, true).rate, real = p.S.stats; ok(inc > 0 && real.sold > 0, 'and the steady rate counts it');
  // passes: each one's flat part shows on every sale
  const m = fresh(), s0 = m.saleMult(); [['auto', 'auto'], ['lift', 'lift'], ['storage', 'bins'], ['crew2', 'hands']].forEach(x => { m.setPerks({ [x[0]]: true }); ok(near(m.saleMult(), s0 * D.PERK[x[1]]) && D.PERK[x[1]] >= 1.15, x[0] + ' pays ' + Math.round(D.PERK[x[1]] * 100 - 100) + '% more on every sale'); });
  m.setPerks({}); const cc = m.cartCap(0), lc = m.liftCap(0), bc = m.crateCap(0, 0); m.setPerks({ storage: true }); ok(near(m.cartCap(0), cc * 2) && near(m.crateCap(0, 0), bc * 2), 'Deep Bins: the minecart and the crates hold twice as much'); m.setPerks({ lift: true }); ok(near(m.liftCap(0), lc * 2), 'Express Lift carries twice as much');
  // the Golden Headframe
  const w = fresh(); w.S.cash = 1e60; ok(!w.towerOpen() && w.towerCost() === 0 && !w.buyTower() && w.S.tower === 0, 'the Golden Headframe waits for every mine');
  for (let k = 1; k < 6; k++) w.openMine(k); w.S.goal = D.GOALS.length;
  ok(w.towerOpen() && near(w.towerCost(), D.TOWER.c0) && w.goal().kind === 'earn', 'it opens with the last mine');
  w.S.cash = D.TOWER.c0 * 0.99; ok(!w.buyTower(), 'and costs what it says'); w.S.cash = D.TOWER.c0; const s1 = w.saleMult(); let te = null; w.on(e => { if (e.k === 'tower') te = e; });
  ok(w.buyTower() && w.S.tower === 1 && w.S.cash === 0 && te.L === 1 && near(w.saleMult(), s1 * (1 + D.TOWER.per)) && near(w.towerCost(), D.TOWER.c0 * D.TOWER.g), 'a floor is +10% on every sale, and the next one costs more');
  ok(w.goal().kind === 'tower' && w.goal().n === 2 && w.goal().c === w.towerCost(), 'the next floor is the goal from then on');
  { const g = [], a = w.S.tower, b = w.saleMult(); for (let f = 2; f <= 10; f++) { const s = w.saleMult(), said = w.goal(); w.S.cash = w.towerCost(); w.buyTower(); g.push(Math.round((w.saleMult() / s - 1) * 100) === said.p && said.n === f && said.p === (f % 5 ? 10 : 75) && /\+\{p\}%/.test(said.text) === !(f % 5)); }
    ok(g.length === 9 && g.every(Boolean) && near(w.towerMult(), Math.pow(1.1, 8) * 1.75 * 1.75), 'every fifth floor is +75% in place of +10%, and the goal says so before you pay'); w.S.tower = a; ok(near(w.saleMult(), b), 'worked out from the floors alone: nothing new is saved'); }
  w.S.starEarn = 1e53; w.prestige(); ok(w.S.tower === 1 && w.S.mines.slice(1).every(M => !M.open) && w.towerOpen(), 'cashing in keeps the floors');
  const back = MLCore.create(JSON.parse(JSON.stringify(w.save()))); ok(back.S.tower === 1 && near(back.saleMult(), w.saleMult()) && MLCore.create({ tower: 1e9 }).S.tower === D.TOWER.max && MLCore.create({ tower: 'x' }).S.tower === 0, 'and so does the save');
}

// ---- a save from before the longer game: nothing it was about to buy costs more, and it keeps what it has
{
  const mk = extra => MLCore.create(Object.assign({ v: 3, cash: 5e29, stars: 900, starEarn: 1e27, mines: [1, 1, 1, 1].map(() => ({ open: true, shafts: [{ L: 60, mgr: true }], lift: { L: 40, boss: true }, yard: { L: 40, boss: true } })) }, extra), { slack: false });
  const o = mk(), n = mk({ bal: D.BAL });
  ok(o.S.oldRun === 1 && near(o.mineCost(4), D.MINES[4].old) && near(n.mineCost(4), D.MINES[4].cost) && D.MINES.slice(3).every(M => M.old < M.cost && M.oldG < M.unlockG), 'the run it is in keeps the old mine prices');
  o.S.cash = n.S.cash = 1e300; o.build(3); n.build(3); ok(near(o.buildCost(3), D.MINES[3].mult * D.SHAFT.unlock0 * D.MINES[3].oldG) && n.buildCost(3) > o.buildCost(3), 'and the old shaft prices');
  const r = MLCore.create(JSON.parse(JSON.stringify(o.save()))); ok(r.S.oldRun === 1 && near(r.buildCost(3), o.buildCost(3)) && r.S.stars === 900, 'after a reload too');
  const had = o.starsFor(), st = o.S.stars; ok(had === Math.max(0, Math.floor(10 * (Math.pow(1e27 / 1e5, 0.1) - 1) + 1e-9) - 900), 'the Stars it could cash in are still there (' + had + ')');
  o.S.starEarn = 1e34; o.prestige(); ok(o.S.oldRun === 0 && o.S.stars > st, 'the new prices start with its next run');
  ok(MLCore.create(null).S.oldRun === 0 && MLCore.create(JSON.parse(JSON.stringify(fresh().save()))).S.oldRun === 0, 'a new game has the new prices from the start');
}

// ---- the long game: a player who makes three 12-minute visits a day (away 5 h, 4 h and 15 h), presses something every 2.5 seconds
// and cashes in when the game says it is time. Free: every mine built in 10 to 14 days, one mine at a time, always something to
// buy, then floor after floor of the Golden Headframe. With every pass: about four times faster, never done in an afternoon.
function longGame(perks, seed, days, gold) {   // gold: also cracks the gold veins, half the taps on the spot
  const rng = () => (seed = (seed * 16807) % 2147483647) / 2147483647, c = MLCore.create(null, { random: rng }), S = () => c.S, A = !!perks.auto;
  c.setPerks(perks); let now = 1.7e12, play = 0, dry = 0; c.touch(now);
  const R = { open: {}, share: {}, legs: [], built: 0, tower: [], dry: 0 }, at = {}; let day = 0;
  c.on(e => { if (e.k === 'mine' && R.open[e.m] == null) { R.open[e.m] = day; at[e.m] = play; } if (e.k === 'prestige') R.legs.push(e.to / e.from); if (e.k === 'tower') R.tower.push(day); });
  function act() {
    const M = S().mines, cash = S().cash; for (let m = 1; m < 6; m++) if (!M[m].open) { if (c.openMine(m)) return true; break; }
    if (c.buyTower()) return true; const ms = [5, 4, 3, 2, 1, 0].filter(m => M[m].open);
    if (ms.some(m => c.build(m))) return true;
    for (const m of ms) { const k = A ? 5 : 1, go = (kind, i) => cash >= k * c.hireCost(m, kind, i) && c.hire(m, kind, i); for (let i = 0; i < M[m].shafts.length; i++) if (!M[m].shafts[i].mgr && go('shaft', i)) return true;
      if (M[m].shafts[0].mgr || A) { if (!M[m].lift.boss && go('lift')) return true; if (!M[m].yard.boss && (M[m].lift.boss || A) && go('yard')) return true; } }
    for (const t of ['fore', 'sup', 'plan']) { const h = t === 'sup' && A ? 0 : c.helpCost(t, 0); if (h && h <= cash / 3 && c.buyHelp(t, 0)) return true; }
    for (const m of ms) { const h = A ? 0 : c.helpCost('brk', m); if (h && h <= cash / 3 && c.buyHelp('brk', m)) return true; }
    for (const m of ms) for (let i = M[m].shafts.length - 1; i >= 0; i--) if (M[m].shafts[i].x < c.handMax() && c.handCost(m, i) <= cash / 4 && c.hireHand(m, i)) return true;
    const T0 = M[ms[0]], wait = A ? 0 : !T0.shafts[0].mgr ? c.hireCost(ms[0], 'shaft', 0) : !T0.lift.boss ? c.hireCost(ms[0], 'lift') : !T0.yard.boss ? c.hireCost(ms[0], 'yard') : 0; if (wait && cash >= wait / 2) return false;
    const keep = R.built ? c.towerCost() * 0.05 : Infinity;
    for (const m of ms) { const f = c.flow(m, true), o = f.neck === 'shafts' ? M[m].shafts.map((s, i) => ['shaft', i]).reverse() : [[f.neck, 0]];
      for (const x of o) for (const n of [50, 10, 1]) { const u = c.upInfo(m, x[0], x[1], n); if (u.can && u.cost < keep && (n !== 10 || u.cost < cash * 0.8) && c.buyUp(m, x[0], x[1], n)) return true; } }
    return false;
  }
  const DT = 0.25;
  for (let d = 0; d < days; d++) for (let v = 0; v < 3; v++) {
    if (d || v) { now += [15, 5, 4][v] * 3600e3; c.offline(now); }
    let tap = 0, press = 0, busy = 0, seen = 0;
    for (let t = 0; t < 720; t += DT) {
      day = d + v / 3 + t / 2160; c.step(DT); play += DT; tap += DT; press += DT; busy -= DT;
      if (t % 5 === 0) for (const m in at) if (play - at[m] < 300) R.share[m] = Math.max(R.share[m] || 0, c.mineShares()[m]);
      if (gold && c.vein.due()) { c.vein.show(S().cur, S().mines[S().cur].shafts.length - 1); seen = t; }
      if (tap >= 0.5 && c.vein.now && t - seen > 3) { tap = 0; c.vein.hit(t % 1 < 0.5); }
      if (tap >= 0.5) { tap = 0; const m = S().cur, M = S().mines[m]; c.slackers(m).forEach(x => c.wake(m, x.kind, x.i));
        if (!c.yardAuto(m) && M.yard.ph === 'idle' && M.yard.pile > 0) c.tapYard(m); else if (!c.liftAuto(m) && M.lift.ph === 'idle' && !M.lift.cargo && M.shafts.some(s => s.bin > 0)) c.tapLift(m); else c.tapShaft(m, Math.max(0, M.shafts.findIndex(s => !s.mgr))); }
      if (press < 2.5 || busy > 0) continue; press = perks.mega ? -3 * rng() : 0;   // (with every pass nothing else is left to chance)
      // nobody starts again with one or two shafts to go; the script did, which made a run a day longer by luck
      if (c.starReady() && !(perks.mega && S().mines.reduce((n, M) => n + (M.open ? M.shafts.length : 0), 0) >= 57)) { c.prestige(); busy = 25; for (;;) { const id = D.POWER_ORDER.filter(k => c.powerCost(k)).sort((a, b) => c.powerCost(a) - c.powerCost(b))[0]; if (!id || !c.buyPower(id)) break; } dry = 0; continue; }
      if (act()) dry = 0; else { dry += 2.5; if (play < 3 * 3600) R.dry = Math.max(R.dry, dry); }
      if (!R.built && S().mines.every((M, m) => M.shafts.length >= D.MINES[m].shafts)) R.built = day;
    }
    now += 720e3; c.touch(now); if (R.built && (perks.mega || gold)) return R;
  }
  return R;
}
{
  const f = longGame({}, 4242, 16), alls = [4242, 7, 31].map(s => longGame({ x2: 1, auto: 1, speed: 1, storage: 1, offline: 1, lift: 1, mega: 1, crew1: 1, crew2: 1, crew3: 1 }, s, 6)), all = alls[0], allB = alls.reduce((t, x) => t + (x.built || 6), 0) / 3, dd = o => Object.values(o).map(x => x.toFixed(1)).join(', ');
  console.log('long game, free: mines open on days ' + dd(f.open) + '; everything built on day ' + f.built.toFixed(1) + '; ' + f.legs.length + ' cash-ins (x' + Math.min(...f.legs).toFixed(1) + ' to x' + Math.max(...f.legs).toFixed(1) + '); Golden Headframe floors ' + f.tower.map(x => x.toFixed(1)).join(', ') + '; the most a new mine earns of the income in its first 5 minutes: ' + Object.values(f.share).map(x => Math.round(x * 100) + '%').join(', '));
  console.log('long game, every pass: mines open on days ' + dd(all.open) + '; everything built on day ' + alls.map(x => x.built.toFixed(1)).join(', '));
  ok(f.built >= 8.5 && f.built <= 14.5, 'free: everything is built in 9 to 14 days');   // (six seeds: 9.6 on average, it was 9.7 before a tap paid a share)
  const g = [4242, 99].map(s => longGame({}, s, 12, true)); console.log('long game, free, every gold vein: everything built on day ' + g.map(x => x.built.toFixed(1)).join(', '));
  ok(g.every(x => x.built >= 7.5 && x.built <= 10.5), 'gold veins: whoever cracks them all is at most two days ahead');
  ok(f.dry <= 60, 'something to press at least once a minute in the first three hours (longest wait ' + f.dry + ' s)');
  ok(Object.keys(f.open).length === 5 && Object.values(f.open).every((x, k, a) => k === 0 || x > a[k - 1]) && f.open[5] - f.open[4] > 1, 'mines open one at a time');
  ok(Object.values(f.share).filter(x => x > 0.9).length >= 4, 'within five minutes of play a new mine earns over 90% of the money, four times in five at the least: the ones before are small change');   // (one that opens just before a visit ends has had hardly any of them)
  ok(f.legs.length >= 10 && f.legs.every(x => x >= 1.45 && x < 8), 'each cash-in multiplies income by about 1.5 or more: a clear step, never a leap to the end');
  ok(f.tower.length >= 1 && f.tower[0] > f.built, 'and then the Golden Headframe');
  { const per = [], from = Math.ceil(f.tower[0]); for (let d = from; d < 16; d++) per.push(f.tower.filter(x => x >= d && x < d + 1).length); console.log('floors a day from day ' + from + ': ' + per.join(', ')); ok(per.length >= 3 && per.slice(-2).reduce((a, b) => a + b) >= 10 && per.every(x => x <= 25), 'its floors keep coming, day after day, and never in a flood'); }
  // (three players who hesitate, each differently: one alone is up to a day off, by where the last visit falls)
  // 2.7 days until December 2026; a finished mine's +25% brings the last shaft one visit closer (2.3), since passes finish mines sooner
  ok(allB >= 2.3 && allB <= f.built / 2.8, 'every pass: at least twice as fast, and still days, not an afternoon');
}

// ---- every goal and every number, from $1 to the end of what a number can be, reads as a real amount
{
  const T = globalThis.Tycoon || require('../tycoon.js'), bad = t => /\$0(?![.\d])|NaN|Infinity|undefined|\{[a-z]\}/.test(t);
  const say = g => g.text.replace('{c}', T.money(g.c || g.n)).replace('{n}', g.n).replace('{p}', g.p);
  let last = '', wrong = [], n = 0;
  const c = fresh();
  for (let i = 0; i <= D.GOALS.length + 1000; i++) {                      // the list, then far past the last "Earn $X"
    c.S.goal = i; const g = c.goal(), t = say(g); n++;
    if (bad(t) || !isFinite(g.n) || !(g.n > 0) || !isFinite(c.goalReward(g)) || c.goalReward(g) < 0 || (i >= D.GOALS.length && i < D.GOALS.length + 300 && t === last)) wrong.push(i + ' ' + t); last = t;
  }
  ok(!wrong.length, n + ' goals, no $0, NaN or Infinity' + (wrong.length ? ': ' + wrong.slice(0, 3).join(' | ') : ''));
  wrong = []; const w = fresh(); w.S.goal = D.GOALS.length; w.S.cash = 1e60; for (let m = 1; m < D.MINES.length; m++) w.openMine(m);
  for (let f = 1; f < D.TOWER.max; f++) { w.S.tower = f; const g = w.goal(), t = say(g); if (g.kind !== 'tower' || bad(t) || !isFinite(g.at)) wrong.push(t); }
  ok(!wrong.length, 'and every floor of the Golden Headframe' + (wrong.length ? ': ' + wrong[0] : ''));
  wrong = []; const sci = T.sci;
  for (const s of [false, true]) { T.sci = s; for (let e = 0; e <= 308; e += 0.05) for (const x of [Math.pow(10, e), Math.pow(10, e) * 0.99999, Math.floor(Math.pow(10, e))]) if (x >= 1 && (bad(T.money(x)) || !/^\$\d/.test(T.money(x)))) wrong.push(x + ' ' + T.money(x)); if (bad(T.money(Number.MAX_VALUE))) wrong.push('max'); }
  T.sci = sci; ok(!wrong.length, 'every amount from $1 to 1.8e308, in letters and in scientific' + (wrong.length ? ': ' + wrong[0] : ''));
  const far = MLCore.create({ v: 3, gid: '', goal: 999, totalEarn: 5e12 }); ok(far.S.goal === D.GOALS.length + 6 && far.goal().n === 1e13, 'a save that says it is past the end picks up at the next amount it has not earned');
}

// ---- the shop and the ads get a core of their own (game.js shopCore): everything they ask of it must be there
{
  const read = f => require('fs').readFileSync(require('path').join(__dirname, f), 'utf8'), asked = {};
  for (const f of ['../tycoon-shop.js', '../tycoon-ads.js', '../tycoon-looks.js']) for (const m of read(f).matchAll(/\bG\.core\.(\w+)/g)) asked[m[1]] = 1;
  const at = read('js/game.js').split('var shopCore = {')[1] || '', body = at.slice(0, at.indexOf('\n  window.Motherlode')), names = Object.keys(asked);
  const gone = names.filter(n => !new RegExp('(^|[\\s,{])(' + n + ':|get ' + n + '\\()').test(body));
  ok(names.length >= 8 && !gone.length, 'the shop and the ads find all they ask for' + (gone.length ? ', not: ' + gone.join(', ') : ''));
  const c = fresh(), h = () => c.offlineCap() / 3600, was = h(); c.setPerks({ offline: true }); ok(near(h() - was, 7), 'Idle Pro adds the 7 hours its text says (' + (h() - was) + ')');
  { const a = fresh(), b = fresh(); [a, b].forEach(x => { x.S.cash = 1e9; x.hire(0, 'shaft', 0); x.hire(0, 'lift'); x.hire(0, 'yard'); }); b.setPerks({ offline: true }); const q = b.idleRate() / a.idleRate(); ok(near(q, 1.25, 1e-6) && D.PERK.pro === 1.25, 'and every sale pays 25% more (' + q + ')'); }
}

// ---- the "Too slow!" sign points at the part that is really too slow
{
  // a mine that runs by itself for ten minutes; which part it says is the jam, second by second, once it has settled
  const run = (lift, yard, drv) => {
    const c = fresh(), M = c.S.mines[0]; M.shafts[0].L = 40; M.shafts[0].mgr = true; M.lift.L = lift; M.yard.L = yard; M.lift.boss = true; M.yard.boss = drv !== false;
    const seen = {}; let full = 0;
    for (let i = 0; i < 6000; i++) { c.tick(0.1); if (i > 3000 && i % 10 === 0) { const j = c.jam(0); seen[j] = (seen[j] || 0) + 1; if (M.shafts[0].bin >= c.crateCap(0, 0) * 0.98) full++; } }
    return { seen, full, neck: c.flow(0, true).neck };
  };
  const a = run(40, 1); ok(a.neck === 'yard' && a.full > 0 && a.seen.yard > 200 && !a.seen.lift, 'a slow minecart fills the pile and then the crates, and the minecart gets the blame, never the lift: ' + JSON.stringify(a.seen));
  const b = run(1, 40); ok(b.neck === 'lift' && b.seen.lift > 200 && !b.seen.yard, 'a slow lift gets it when it is the lift: ' + JSON.stringify(b.seen));
  const w = run(40, 1, false); ok(!w.seen.lift && !w.seen.yard, 'and nobody does while the minecart only waits for a tap: ' + JSON.stringify(w.seen));
  const g = require('fs').readFileSync(require('path').join(__dirname, 'js/game.js'), 'utf8'); ok((g.match(/core\.jam\(m\)/g) || []).length === 2, 'the map and the Crew list both go by it');
}

// ---- the first "Time to cash in!" waits until it is worth doing the first mine again; the player may still do it sooner
{
  const c = fresh(); c.S.starEarn = MLCore.earnFor(6) * 1.001; const g6 = c.starGainMult();
  ok(near(g6, 1.6) && c.canPrestige() && !c.starReady(), 'x1.6 on a first run: cashing in is allowed, but the game does not point at it yet');
  c.S.starEarn = MLCore.earnFor(10) * 1.001; ok(near(c.starGainMult(), 2) && c.starReady(), 'at x' + D.STAR_FIRST + ' it does');
  const o = MLCore.create({ v: 2, stars: 5, starEarn: 0 }, { slack: false }); let n = 1; while (o.starGainMult() < D.STAR_READY && n < 99) o.S.starEarn = MLCore.earnFor(5 + n++) * 1.001;
  ok(o.starReady() && o.starGainMult() < D.STAR_FIRST, 'with Stars in hand x' + D.STAR_READY + ' is enough, as before (x' + o.starGainMult().toFixed(2) + ')');
}

// ---- cashing in: the advice, what comes along, what the card says (December 2026)
{
  const J = x => JSON.parse(JSON.stringify(x)), g = require('fs').readFileSync(__dirname + '/js/game.js', 'utf8'), h = require('fs').readFileSync(__dirname + '/index.html', 'utf8');
  const c = fresh(); ok(!c.S.mines[0].shafts[0].mgr && !c.S.mines[0].lift.boss, 'a new game starts with everything to do by hand, as before');
  c.S.cash = 1e12; for (let i = 0; i < 4; i++) c.build(0); c.hire(0, 'shaft', 0); c.hire(0, 'lift'); c.hire(0, 'yard'); c.openMine(1); run(c, 30); ok(c.income() > 0, 'it earns');
  const hired = c.S.stats.hired; c.S.starEarn = MLCore.earnFor(6) * 1.001; c.prestige(); const M = c.S.mines[0];
  ok(M.shafts.length === 1 && M.shafts[0].mgr && M.lift.boss && !M.yard.boss && !c.S.mines[1].open && c.S.stats.hired === hired, 'from the first cash-in on, Shaft 1\'s manager and the lift operator come along; the driver is hired again, and the other mines close');
  ok(c.income() === 0 && c.S.cash === 0, 'and the counter says $0/s with $0 in the bank, not what the last run earned');
  { let t = 0; while (!M.yard.boss && t < 120) { if (M.yard.ph === 'idle' && M.yard.pile > 0) c.tapYard(0); else c.tapShaft(0, 0); c.step(0.5); t += 0.5; if (c.S.cash >= c.hireCost(0, 'yard')) c.hire(0, 'yard'); } ok(M.yard.boss && t < 45, 'with no Star Power bought, at two taps a second, the driver is paid for in ' + t + ' s and everything runs'); }
  // a save from before, in the middle of a run
  const o = J(c.save()); o.mines[0].shafts[0].mgr = false; o.mines[0].lift.boss = false; const o2 = MLCore.create(o); ok(o2.S.mines[0].shafts[0].mgr && o2.S.mines[0].lift.boss && near(o2.S.cash, c.S.cash) && o2.S.stars === c.S.stars, 'a save in the middle of a later run gets the two as well');
  const n = J(fresh().save()); ok(!MLCore.create(n).S.mines[0].shafts[0].mgr, 'one that never cashed in does not');
  // Head Start pays the run that is going on: only what the new level adds, and no Stars for it
  const p = fresh(); p.S.stars = 1e5; p.S.cash = 7; const se = p.S.starEarn, te = p.S.totalEarn, H = D.POWERS.head.cash; p.buyPower('head'); const a = p.S.cash; p.buyPower('head'); ok(a === 7 + H[0] && p.S.cash === 7 + H[1] && p.S.starEarn === se && p.S.totalEarn === te, 'Head Start counts at once: $' + H[0] + ', then up to $' + H[1] + ', and it is not income');
  p.S.cash = 3; p.buyPower('gear'); ok(p.S.cash === 3, 'other powers pay nothing');
  // how long the way back takes: a figure for every size of mine, longer for bigger ones
  const b = fresh(), mins = []; b.S.cash = 1e300; for (let m = 0; m < D.MINES.length; m++) { if (m) b.openMine(m); b.S.cash = 1e300; while (b.build(m)) b.S.cash = 1e300; mins.push(b.backMins()); } ok(fresh().backMins().join() === '5,13' && mins.every((x, i) => x[0] >= 5 && x[1] <= 60 && x[1] > x[0] && (!i || x[0] >= mins[i - 1][0] && x[1] >= mins[i - 1][1])) && mins[5].join() === '35,60', 'the way back, in minutes, with one to six mines finished: ' + mins);
  ok(/x >= w \* 1\.5 \? L\('A big jump, and worth it now\.'\) : L\('Worth it now\.'\) : near \? L\('Nearly: a few more Stars and it is worth it\.'\) : L\('You can, but the jump is still small\./.test(g) && /\(can \? starAdvice\(\) : ''\)/.test(g), 'the Stars card says whether it is worth it yet, and from when');
  ok(/if \(b\.id === 'starYes' && Date\.now\(\) - askAt > 500\) \{ closeModal\(\); core\.prestige\(\)/.test(g) && (g.match(/core\.prestige\(\)/g) || []).length === 1, 'cashing in happens only from the question, and a double tap does not answer it');
  // the question, for a player with nothing, and for one with everything
  const ES = {}; new Function('window', 'BackRoomLang', require('fs').readFileSync(__dirname + '/es.js', 'utf8'))({ BackRoomLang: 1 }, { add: x => Object.assign(ES, x) });
  const src = g.match(/  function starAdvice\(\) \{[\s\S]*?\n  function starTx\(t\) \{.*\n/)[0], T = require('../tycoon.js');
  const ask = (k, es, shop) => { const miss = []; const L = (s, v) => { if (es && !ES[s]) miss.push(s); return (es && ES[s] || s).replace(/\{(\w+)\}/g, (_, x) => v && v[x] != null ? v[x] : '{' + x + '}'); };
    return [new Function('core', 'S', 'D', 'T', 'L', 'esc', 'money', 'multTx', 'helperName', 'shopOn', src + 'return askHtml();')(k, () => k.S, D, T, L, x => x, T.money, v => String(Math.round(v * 10) / 10), t => ({ fore: 'The Foreman', sup: 'The Supervisor', plan: 'The Power Planner' })[t], () => shop), miss]; };
  const q1 = fresh(); q1.S.starEarn = MLCore.earnFor(6) * 1.001; q1.S.cash = 5e6; const [one] = ask(q1);
  ok(/You keep/.test(one) && /You start over/.test(one) && /Your cash: \$5M/.test(one) && /they come along for free/.test(one) && /still small.*from x2\./.test(one) && !/closes? until|Foreman|Headframe|The dig|shop/.test(one), 'the question lists what this player has, and no more');
  b.S.starEarn = 1e60; b.S.tower = 2; b.S.jobs = { d: 1, p: [1], j: [], all: 0, b: 0, t: 1e5, r: 0 }; b.S.dig = b.S.dig || { o: 42, n: 3 }; b.buyHelp('fore', 0); b.S.pow.crew = 1; const [all] = ask(b, false, true), [allEs, miss] = ask(b, true, true);
  ok(D.MINES.slice(1).every(x => all.includes(x.name)) && /These mines close until you open them again/.test(all) && /The Foreman/.test(all) && /\+25% there, \+10% in the others/.test(all) && /Golden Headframe/.test(all) && /What you bought in the shop/.test(all) && !/come along for free/.test(all) && /A big jump/.test(all), 'with every mine open it names each one that closes');
  ok(!miss.length && !/\{\w+\}/.test(all + allEs + one) && /Conservas/.test(allEs), 'and all of it is there in Spanish' + (miss.length ? ', not: ' + miss.join(' | ') : ''));
  // the letters after T
  const let1 = (g.match(/var LETTERS = '([^']+)'/) || [])[1]; ok(T.fmt(1e15) === '1aa' && T.fmt(1e18) === '1ab' && T.fmt(1e21) === '1ac' && /^1aa is 1,000T, 1ab is 1,000aa, 1ac is 1,000ab/.test(let1) && ES[let1] && (g.match(/L\(LETTERS\)/g) || []).length === 2 && /!set\.abc && !set\.sci[^\n]*set\.abc = 1; toast\(L\('1aa = 1,000T'\)/.test(g), 'aa, ab and ac are explained when they first come up, and stay explained in Mines and Settings');
  ok(/#dock\{pointer-events:none\}\s*#dock>\*\{pointer-events:auto\}/.test(h) && /@media \(orientation:landscape\) and \(max-height:500px\)\{[\s\S]*body\.adon #dock\{left:auto\}/.test(h), 'on a phone sideways the empty part of the button bar lets taps through to the mine');
  ok(/<nav id="dock">\s*<button[^>]*id="crewBtn"[^\n]*\s*<button[^>]*id="minesBtn"/.test(h) && /#minesBtn\.wait\{visibility:hidden\}/.test(h) && /q\('#minesBtn'\)\.hidden = !crewOk && !minesOk;\s*q\('#minesBtn'\)\.classList\.toggle\('wait', !minesOk\)/.test(g), 'the Mines button\'s place is kept from the moment Crew is there, so Crew never moves');
  ok(/var cc = modalEl\.hidden && panel\.hidden \? gf : gb;/.test(g) && /A\.coin\(cc, /.test(g) && !/A\.coin\(gf, /.test(g), 'coins fly under a card or a panel that is open, never over its words');
  ok(g.indexOf('id="wGo"') > 0 && g.indexOf('id="wGo"') < g.indexOf('id="wAd"'), 'Welcome back: Collect comes first, the ad after it');
  ok(!/crewHeld/.test(g) && /var cardM = T\.menu\(mbody\)/.test(g) && /var mgM = T\.menu\(q\('#pmg'\)\), handM = T\.menu\(q\('#phand'\)\)/.test(g) && !/mbody\.innerHTML = (crew|stars|mines)Html/.test(g), 'the cards and the panel are kept fresh by Tycoon.menu');
}

// ---- the FULL tags can be read
{
  const read = f => require('fs').readFileSync(require('path').join(__dirname, f), 'utf8'), art = {}, said = [];
  // art.js with a pretend canvas that only notes what is written where
  const pen = new Proxy({}, { get: (o, k) => k === 'fillText' ? (t, x, y) => said.push([t, x, y]) : k === 'measureText' ? t => ({ width: t.length * 6.6 }) : k in o ? o[k] : () => { if (k === 'fill') said.push('fill'); return pen; }, set: (o, k, v) => { o[k] = v; return true; } });
  new Function('window', 'document', 'Image', read('js/art.js'))(art, { createElement: () => ({ getContext: () => pen }) }, function () {});
  art.MLArt.L = s => s; art.MLArt.crate(pen, 100, 116, 56, 34, 1, { col: '#888888', hi: '#cccccc' }, true);
  const t = said.filter(s => s[0] === 'FULL')[0]; ok(t && t[2] > 116 + 8 && t[2] < 150 - 8, "a full crate says so on its own front, not behind the manager's picture above it" + (t ? ' (y ' + t[2] + ')' : ''));
  // the same for "HIRE" on an empty manager's slot: a word wider than the circle needs a label behind it (dark letters on a dark tunnel)
  const lab = w => { said.length = 0; if (art.MLArt.hireWord) art.MLArt.hireWord(pen, w, 40, 40); return said.filter(s => s === 'fill').length; }; ok(lab('HIRE') === 0 && lab('CONTRATAR') === 1 && said.some(s => s[0] === 'CONTRATAR') && /A\.hireWord\(g, L\('HIRE'\)/.test(read('js/game.js')), 'the Spanish word for "hire" can be read past the edge of its circle');
  const g = read('js/game.js'), rail = +g.match(/RAILY = (-?\d+)/)[1], tag = +(g.match(/if \(pfull\) \{ A\.button\(g, PILE\.x \+ 18, (-?\d+)/) || [])[1], tap = g.match(/pfull \? (\d+) : 0\)[^\n]*\n\s*A\.button\(g, tx \+ ti\.len \/ 2 - 37, RAILY - (\d+) - bb0, 74, (\d+)/);
  ok(tap && rail - tap[2] - tap[1] + +tap[3] <= tag, 'the "TAP!" hint sits above the pile’s FULL tag');
}

// ---- what the words promise is true, and both languages have them
{
  const read = f => require('fs').readFileSync(require('path').join(__dirname, f), 'utf8'), g = read('js/game.js');
  // the Spanish map, as the page loads it; es(s) is '' for a line without Spanish
  const ES = {}; new Function('window', 'BackRoomLang', read('es.js'))({ BackRoomLang: 1 }, { add: o => Object.assign(ES, o) }); const es = s => ES[s] || '', uses = s => g.includes("L('" + s + "'");
  const c = fresh(), M = c.S.mines[0]; c.S.cash = 1e9; M.shafts[0].L = 40; c.build(0); const at1 = c.rate(0, 1), top = c.rate(0, 0); M.shafts[0].L = 1; const top1 = c.rate(0, 0);
  const lv = '{o}: each level digs {x} times as much as in the shaft above';
  ok(near(at1 / top1, D.SHAFT.PG) && at1 < top && uses(lv) && es(lv), 'a new shaft digs ' + D.SHAFT.PG + ' times as much level for level, not at once, and its banner says so');
  ok(!uses('Ore worth {x} times more') && (g.match(/L\('Ore here is worth \{x\} times more than in \{n\}'/g) || []).length === 2 && es('Ore here is worth {x} times more than in {n}'), 'a closed mine\'s card says which mine its ore is compared with, like the banner');
  const one = 'Buys an upgrade for the slowest part every {s} s.'; ok(D.HELP.fore.buys[0] === 1 && uses(one) && es(one) && /H\.buys\[Lv - 1\] === 1\) return L\('Buys an upgrade for the slowest part every \{s\} s\.'/.test(g), 'a Foreman who buys one level at a time isn\'t said to buy "up to 1 levels"');
  ok(uses('Not built') && es('Not built') && /type === 'brk' \? L\('Not built'\) : L\('Not hired'\)/.test(g), 'a break room is built, not hired, and the Power Planner says when it isn\'t hired');
  // Spanish: one word for one thing. "mejoras" are upgrades, which cashing in takes away, so they can't be the word for boosts
  const keep = Object.keys(ES).filter(k => /^Trophies, goals and boosts/.test(k)); ok(keep.length && keep.every(k => uses(k) && /potenciadores/.test(ES[k]) && !/mejoras/.test(ES[k])), 'the Spanish cash-in card says you keep your boosts, not your upgrades');
  const hand = Object.keys(ES).filter(k => /hired hand/i.test(k)); ok(hand.length >= 4 && hand.every(k => /pe[oó]n/i.test(ES[k]) && !/ayudante/i.test(ES[k])) && es('Helpers') === 'Ayudantes', 'and hired hands are not called the same as the helpers');
  const shop = read('../tycoon-shop.js'), named = p => (shop.match(new RegExp("'" + p + "': '([^']+)'")) || [])[1] || '?';
  ok([['Auto-Run', 'Auto-Run is on: every part runs by itself and nobody slacks.'], ['Idle Pro', 'Idle Pro: away earnings at 100%, up to {h} hours.']].every(([p, k]) => es(k).includes(named(p))), 'and passes have the name the shop sells them under');
}

// ---- today's jobs (js/jobs.js, ../tycoon-jobs.js)
{
  const Daily = require('../tycoon-jobs.js'), ES = {}; new Function('window', 'BackRoomLang', require('fs').readFileSync(__dirname + '/es.js', 'utf8'))({ BackRoomLang: 1 }, { add: o => Object.assign(ES, o) });
  const make = o => MLCore.create(o, { random: Math.random }), save = c => JSON.parse(JSON.stringify(c.save()));
  const parts = (c, m) => c.S.mines[m].shafts.map((s, i) => ['shaft', i]).concat([['lift', 0], ['yard', 0]]), hire = (c, m) => parts(c, m).forEach(x => c.hire(m, x[0], x[1]));
  const early = () => { const c = fresh(); c.S.cash = 1e300; for (let i = 0; i < 4; i++) c.build(0); hire(c, 0); c.S.cash = 1e5; const o = save(c); o.jobs = { t: Daily.WAIT, d: 0, j: [], p: [], b: 0 }; return o; };
  // every helper at work: the Foreman spending, the Supervisor waking, the planner setting off powers
  const helped = c => { c.S.fore = { L: 6, on: true, mode: 'all' }; c.S.plan = { L: 1, on: false }; c.S.sup = 1; };
  const late = () => { const c = fresh(); c.S.cash = 1e300; for (let m = 1; m < 4; m++) c.openMine(m); for (let m = 0; m < 4; m++) { while (c.build(m)); hire(c, m); parts(c, m).forEach(x => c.buyUp(m, x[0], x[1], 100)); } c.S.cash = 1e30; c.S.starEarn = 1e18; c.S.stars = 40; helped(c); const o = save(c); o.jobs = { t: 9e4, d: 0, j: [], p: [], b: 0 }; return o; };
  // hands: five presses a second, at whatever the job asks for
  function hands(c, id) {
    let t = 0; const d = c.jobs.def(id), S = c.S, open = S.mines.map((M, m) => m).filter(m => S.mines[m].open), J = () => c.jobs.today().find(j => j.i === id), need = (j, k) => !(j.s && j.s[k] >= (d.per || 1));
    for (; t < 900 && J() && !J().d; t += 0.2) {
      const j = J(), mine = D.MINES.findIndex(M => M.id === j.a); if (mine >= 0) S.cur = mine; else if (/tour$/.test(id)) S.cur = open.find(m => need(j, m)); else S.cur = open[open.length - 1];
      const m = S.cur;
      if (d.on === 'crystal') c.tapCrystal(); else if (d.on === 'nugget') c.tapShaft(m, id === 'digall' ? S.mines[m].shafts.findIndex((s, i) => need(j, m + '.shaft.' + i)) : 0);
      else if (d.on === 'lift') c.tapLift(m); else if (d.on === 'cart') c.tapYard(m); else if (d.on === 'wake') open.some(k => { const s = c.slackers(k)[0]; return s && c.wake(k, s.kind, s.i); });
      else if (d.on === 'power') open.some(k => parts(c, k).some(x => c.ability(k, x[0], x[1]))); else open.some(k => parts(c, k).some(x => need(j, k + '.' + x[0] + '.' + x[1]) && c.buyUp(k, x[0], x[1], 1)));
      run(c, 0.2);
    }
    return t;
  }
  const took = require('../tycoon-jobs-test.js')({ ok, make, early, late, step: run, hands, es: ES, away: (c, sec) => { c.touch(1.7e12); c.offline(1.7e12 + sec * 1000); }, coin: c => c.S.stars, gain: c => c.starsFor(), on: c => c.S.boosts.some(b => b.id === 'job' && b.m === 2 && b.t > c.jobs.mins * 50) });
  // what helpers do while a job of the same kind is on: the Foreman buys, the planner sets powers off, the Supervisor wakes
  const c = make(late()); c.jobs.now = () => 1.7e12; c.jobs.only(['levels', 'power', 'wake']); c.S.plan.on = true; let ev = {}; c.on(e => { const k = e.k + (e.by || (e.auto ? 'auto' : '')); ev[k] = (ev[k] || 0) + 1; }); const js = c.S.jobs.j.slice(); run(c, 240);
  ok(ev.upfore > 0 && ev.abilityplan > 0 && ev.wakeauto > 0 && js.every(j => j.n === 0), 'jobs: levels, powers and wake-ups by helpers happen and are not counted ' + JSON.stringify(ev));
  // the crystal: only on a day that asks for one, in the mine on view, and it pays what the same taps on the shaft pay
  const k = make(late()); k.jobs.now = () => 1.7e12; k.jobs.only(['dig', 'lift', 'cart']); run(k, 5); ok(!k.crystal && k.tapCrystal() === 0, 'jobs: no crystal without a crystal job');
  k.jobs.only(['crystal']); run(k, 3); const x = k.crystal, a = make(save(k)), b = make(save(k)); ok(x && x.m === k.S.cur && x.i < k.S.mines[x.m].shafts.length, 'jobs: the crystal is in a shaft of the mine on view');
  a.crystal = Object.assign({}, x); let ca = 0, cb = 0; const HP = require('./js/jobs.js').HP; for (let i = 0; i < HP; i++) { ca += a.tapCrystal(); cb += b.tapShaft(x.m, x.i); } ok(ca > 0 && near(ca, cb) && !a.crystal && a.S.jobs.j[0].n === 1, 'jobs: ' + HP + ' taps break it, and pay the nuggets those taps are worth');
  // no job is a sore finger: the most taps any crystal or digging job can ask for
  const MJ = require('./js/jobs.js'), many = MJ.LIST.filter(d => d.g === 'rock' || d.g === 'dig').map(d => [d.id, (typeof d.n === 'function' ? d.n(k) : d.n) * (d.per || 1) * (d.g === 'rock' ? MJ.HP : 1)]), most = many.filter(x => !(x[1] <= MJ.MAX_TAPS));
  ok(many.length === 10 && !most.length, 'jobs: none asks for more than ' + MJ.MAX_TAPS + ' taps ' + JSON.stringify(most));
  { const cap = { lift: 30, cart: 30, lifttour: 28, wake: 5, power: 4, powers: 5, levels: 7 }, e = make(early()), big = Object.keys(cap).filter(id => [k, e].some(c => { const d = c.jobs.def(id); return !(d.n(c) * (d.per || 1) <= cap[id] && d.n(c) >= 1); })); ok(!big.length, 'jobs: nor for more than 30 trips or 7 levels, early or late' + (big.length ? ', but: ' + big : ''));
    // a job begun when they were three times the size: the same part of it is done, and it can still be finished
    const old = late(); old.jobs = { t: 9e4, d: Daily.day(1.7e12), p: [Daily.day(1.7e12)], b: 1, all: 0, r: 0, j: [{ i: 'dig', n: 90, g: 150, a: 0 }, { i: 'crysdeep', n: 2, g: 8, a: 0, s: { '0.shaft.0': 3, '0.shaft.1': 3, '0.shaft.2': 1 } }, { i: 'lift', n: 90, g: 90, a: 0, d: 1 }] };
    const o = make(old), [a, b, d] = o.S.jobs.j; ok(a.n === 30 && a.g === 50 && !a.d && b.n === 2 && b.g === 8 && d.d && d.g === 90 && o.S.jobs.b === 1, 'jobs: one begun in an older save shrinks and keeps its share, a finished one stays finished'); o.jobs.now = () => 1.7e12; ok(hands(o, 'dig') < 60 && o.S.jobs.j[0].d, 'jobs: and it gets done'); }
  k.S.cur = 0; run(k, 0.1); ok(!k.crystal || k.crystal.m === 0, 'jobs: it follows the player to another mine');
  // a cash-in in the middle of the day: what is done stays done, what can't be done now is swapped
  const p = make(late()); p.jobs.now = () => 1.7e12; p.jobs.only(['crysmine', 'digtour', 'cart']); p.S.jobs.j[2].n = 1e9; p.jobs.look(); p.S.starEarn = 1e30; p.prestige(); run(p, 2); const now = p.jobs.today();
  ok(now.length === 3 && now.some(j => j.i === 'cart' && j.d) && !now.some(j => /crysmine|digtour/.test(j.i)) && p.jobs.kept() === 1, 'jobs: a cash-in keeps the done job and the boost, and swaps the jobs that need other mines (' + now.map(j => j.i) + ')');
  console.log('jobs done by hand at five presses a second, seconds: ' + Object.keys(took).map(i => i + ' ' + Math.round(took[i])).join(', '));
  ok(/<script src="\.\.\/tycoon-jobs\.js"><\/script>\s*<script src="js\/jobs\.js"><\/script>\s*<script src="js\/core\.js">/.test(require('fs').readFileSync(__dirname + '/index.html', 'utf8')), 'jobs: the page loads them before core.js');
}

// ---- the dig, a mine with every shaft built, and the screen around them (December 2026)
{
  const rd = f => require('fs').readFileSync(require('path').join(__dirname, f), 'utf8'), Dig = require('./js/dig.js'), G = D.DIG, H36 = 36e5, T0 = 1.7e12, g = rd('js/game.js'), v = rd('js/digview.js'), h = rd('index.html');
  const ES = {}; new Function('window', 'BackRoomLang', rd('es.js'))({ BackRoomLang: 1 }, { add: o => Object.assign(ES, o) });
  const at = (c, hours) => { c.jobs.now = () => T0 + hours * H36; run(c, 1.5); }, save = c => JSON.parse(JSON.stringify(c.save()));
  const deep = () => { const c = fresh(); c.S.cash = 1e300; for (let m = 1; m < 4; m++) c.openMine(m); c.S.cash = 0; at(c, 0); return c; };
  // straight to every piece: the least a bone can take
  const drive = c => { let t = 0; while (c.dig.going() && t < 400) { c.dig.step(0.05); t += 0.05; } return t; }, unearth = c => { const n = c.dig.dug(), job = c.dig.now().job;
    if (job === 'clean') { for (let k = 0; k < 4000 && c.dig.dug() === n; k++) { const b = c.dig.block(), i = b.t.findIndex(v => v >= Dig.LUMP), w = G.clean.w; if (i >= 0) c.dig.hit(i % w + 0.5, Math.floor(i / w) + 0.5); else { const j = b.t.findIndex(v => v); c.dig.brush(j % w + (k % 2 ? 1.5 : -0.5), Math.floor(j / w) + 0.5); c.dig.step(0.1); } } return c.dig.dug() - n; }
    if (job === 'fit') { for (let k = 0; k < G.bits; k++) { while (c.dig.pieces()[k]) c.dig.turn(k); c.dig.put(k); } return c.dig.dug() - n; }
    for (let k = 0; k < G.bits && c.dig.dug() === n; k++) { const s = c.dig.site(); s.bits.forEach((b, j) => { if (c.dig.dug() === n && !c.dig.found(j)) { c.dig.go(b[0], b[1]); drive(c); } }); } return c.dig.dug() - n; };

  // when: with the third mine, two bones at once, another every six hours whether you play or not, and they wait
  { const a = fresh(); a.S.cash = 1e300; a.openMine(1); at(a, 0); ok(!a.S.dig && !a.dig.now() && a.dig.mult() === 1 && !a.dig.open(), 'dig: nothing before Frostfang Peak'); a.S.cash = 1e300; a.openMine(2); at(a, 0); ok(a.dig.left() === G.first, 'dig: it opens with Frostfang Peak');
    const c = deep(); ok(c.dig.left() === G.first && c.dig.now().n === 0, 'dig: a player who has it, with ' + G.first + ' bones');
    at(c, G.every - 0.1); const l0 = c.dig.left(); at(c, G.every + 0.1); ok(l0 === G.first && c.dig.left() === G.first + 1, 'dig: another after ' + G.every + ' hours');
    at(c, 72); const l3 = c.dig.left(); ok(l3 === G.first + 72 / G.every, 'dig: three days away are ' + l3 + ' bones to come back to, not none');
    at(c, -500); at(c, 72); ok(c.dig.left() === l3, 'dig: a clock turned back and forth gives nothing'); at(c, 24 * 300); ok(c.dig.left() === c.dig.all && c.dig.herd === 42 && c.dig.all === 126 && Math.round((c.dig.all - G.first) * G.every / 24) === 31, 'dig: 42 bones three times over, a month of them');
    const n = c.dig.dug(); c.S.cash = 1e9; c.S.fore.L = 6; c.S.sup = 3; c.S.plan.L = 1; run(c, 600); c.touch(T0); c.offline(T0 + 9 * H36 * 24); ok(c.dig.dug() === n && c.S.dig.b === 0 && c.S.dig.c.every(x => x === 0), 'dig: no helper and no time away digs a bone up');
    let told = 0; c.on(e => { if (/^dig(New|More)$/.test(e.k)) told++; }); run(c, 30); ok(!told, 'dig: and it says so only when there is something new'); }

  // every patch can be done, is the same for everybody, and no piece shows before it is dug free
  { const c = deep(), ALL = c.dig.all; c.S.dig.o = ALL; let t = 0; const bad = [], pay = [], seen = new Set(); const m0 = c.saleMult();
    for (let n = 0; n < ALL; n++) {
      const s = Dig.site(n), key = JSON.stringify(s); if (seen.has(key)) bad.push('again ' + n); seen.add(key); const s2 = Dig.site(n); if (JSON.stringify(s) !== JSON.stringify(s2) || s.bits.length !== G.bits || s.bits.some(b => s.t[b[1] * G.w + b[0]] === Dig.OPEN || s.t[b[1] * G.w + b[0]] === Dig.BANG || b[1] < 3)) bad.push('patch ' + n);
      if (s.bits.some((a, i) => s.bits.some((b, j) => j > i && Math.hypot(a[0] - b[0], a[1] - b[1]) < 2.5))) bad.push('close ' + n);
      if (unearth(c) !== 1) { bad.push('stuck ' + n); break; } pay.push(c.saleMult() / m0);
    }
    ok(!bad.length, 'dig: all 126 patches can be done, no two alike, with the pieces apart and buried' + (bad.length ? ': ' + bad.slice(0, 4).join(', ') : ''));
    ok(near(pay[0], 1.01) && near(pay[41], 1.42) && near(pay[42], 1.44) && near(pay[83], 2.26) && near(pay[84], 2.29) && near(pay[125], 3.52) && !c.dig.now() && c.dig.left() === 0, 'dig: each bone is +1% on every sale, one of gold +2%, one of crystal +3% (' + pay[125].toFixed(2) + ' at the end), and then it is done');
    c.S.starEarn = 1e30; const dug = c.S.dig; c.prestige(); ok(c.dig.dug() === ALL && c.S.dig === dug, 'dig: cashing in keeps the bones'); const o = MLCore.create(save(c)); ok(near(o.dig.mult(), 3.52) && o.dig.dug() === ALL, 'dig: and so does a save'); }

  // the second and third round: a save that had every bone goes on with the gold ones, loses nothing, and is told once
  { const c = deep(); c.S.dig.o = c.S.dig.n = 42; c.S.dig.b = 0; const old = save(c), o = MLCore.create(old), ev = []; o.on(e => { if (/^dig|^bone$/.test(e.k)) ev.push(e); }); let r = o.dig.round();
    ok(o.dig.dug() === 42 && near(o.dig.mult(), 1.42) && !o.dig.now() && r.k === 0 && r.n === 42 && r.of === 42, 'gold: a save with all 42 bones keeps them, and reads 42/42 while nothing new is there');
    at(o, G.every + 0.1); at(o, 2 * G.every + 0.1); r = o.dig.round(); ok(o.dig.left() === 2 && o.dig.now().round === 1 && o.dig.now().c === 0 && r.k === 1 && r.n === 0 && ev.filter(e => e.first).length === 1 && ev[0].first === 1, 'gold: the first bone of gold turns up within six hours, and that is said once');
    hireAll(o); run(o, 30); const cash = o.S.cash, want = o.cashFor(600, true), got = unearth(o), e = ev.filter(e => e.k === 'bone')[0]; ok(got === 1 && e.round === 1 && near(e.cash, want) && near(o.S.cash - cash, want) && near(o.dig.mult(), 1.44), 'gold: a bone of gold is +2% for good and ten minutes of income at once');
    const z = MLCore.create({ v: 3, dig: { t: T0, o: 126, n: 43 } }); z.S.pow.head = 3; const c0 = z.S.cash; z.jobs.now = () => T0; ok(unearth(z) === 1 && z.S.cash - c0 >= z.headCash(), 'gold: right after a cash-in, when nothing earns yet, it pays what Head Start gives');
    const first = deep(); let n = 0; first.on(e => { if (e.k === 'bone') n = e.cash; }); unearth(first); ok(n === 0, 'gold: the bones of the first round pay no cash, as before');
    // each bone asks for each of the three jobs once, one round after the other
    ok([...Array(42).keys()].every(n => new Set([0, 42, 84].map(k => Dig.job(n + k))).size === 3) && [...Array(126).keys()].every(n => Dig.creature(n) === Math.floor(n % 42 / 7) && Dig.round(n) === Math.floor(n / 42)), 'gold: the same bone again is never the same job again'); }

  // somebody who only believes the lamp: a tile that can still hide a piece, watch the lamp on the way, think, the next one
  { const c = deep(); c.S.dig.o = 126; let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, lampAt = d => { const l = G.lamp.findIndex(x => d <= x); return l < 0 ? 1 : 5 - l; }, secs = [], taps = [];
    for (const n of [0, 5, 9, 15, 20, 24, 31, 36, 41, 44, 65, 82, 88, 103, 122]) {
      c.S.dig.n = n; c.S.dig.b = 0; c.S.dig.c = c.S.dig.c.map((_, y) => y ? 0 : 1); c.S.dig.x = 6; c.S.dig.y = 0; c.dig.go(null); let t = 0, tap = 0, cand = null, got = -1, goal = null, last = '';
      while (c.dig.dug() === n && t < 600) {
        const now = c.dig.now(), d = c.dig.digger(); if (now.got !== got) { got = now.got; cand = null; goal = null; }
        if (!cand) { cand = []; for (let y = 1; y < G.h; y++) for (let x = 0; x < G.w; x++) if (![Dig.OPEN, Dig.BOULDER].includes(c.dig.tile(x, y))) cand.push([x, y]); last = ''; }
        if (last !== d.x + ',' + d.y) { last = d.x + ',' + d.y; const l = c.dig.lamp(); cand = cand.filter(p => c.dig.tile(p[0], p[1]) !== Dig.OPEN && lampAt(Math.hypot(p[0] - d.x, p[1] - d.y)) <= l); const near5 = cand.filter(p => lampAt(Math.hypot(p[0] - d.x, p[1] - d.y)) === l); if (l > 1 && near5.length) cand = near5; if (goal && !cand.some(p => p[0] === goal[0] && p[1] === goal[1])) goal = null; if (!cand.length) { cand = null; continue; } }
        if (!goal) { const s = c.dig.site(), k = s.bits.findIndex((b, j) => !c.dig.found(j) && c.dig.tile(b[0], b[1]) === Dig.OPEN); goal = k >= 0 ? s.bits[k] : cand.slice().sort((a, b) => Math.hypot(a[0] - d.x, a[1] - d.y) + rnd() * 3 - Math.hypot(b[0] - d.x, b[1] - d.y) - rnd() * 3)[0]; t += 1; tap++; c.dig.go(goal[0], goal[1]); }
        c.dig.step(0.1); t += 0.1; if (!c.dig.going()) { if (cand) cand = cand.filter(p => p[0] !== goal[0] || p[1] !== goal[1]); if (cand && !cand.length) cand = null; goal = null; }
      }
      secs.push(Math.round(t)); taps.push(tap);
    }
    ok(secs.every(x => x > 25 && x < 170) && taps.every(x => x <= 80), 'dig: by the lamp alone a bone is about a minute of your own work, never a sore finger (seconds ' + secs + '; taps ' + taps + ')'); }

  // the lamp, boulders, stone, a crackling rock, changing your mind
  { const c = deep(), s = c.dig.site(), b = s.bits[0]; c.S.dig.x = b[0]; c.S.dig.y = b[1]; const all = []; for (let y = 0; y < G.h; y++) for (let x = 0; x < G.w; x++) { c.S.dig.x = x; c.S.dig.y = y; all.push([Math.min(...s.bits.map(q => Math.hypot(q[0] - x, q[1] - y))), c.dig.lamp()]); }
    all.sort((x, y) => x[0] - y[0]); ok(all[0][1] === 5 && all.every((x, i) => !i || x[1] <= all[i - 1][1]) && new Set(all.map(x => x[1])).size >= 4, 'dig: the nearer the piece, the hotter the lamp');
    const cut = (kind, sec) => { const k = deep(); let n = 0, w; for (; n < 42; n++) { w = Dig.site(n); const i = w.t.findIndex((q, j) => q === kind && j > G.w && j % G.w > 0 && w.t[j - 1] === Dig.EARTH && !w.bits.some(z => z[1] * G.w + z[0] === j)); if (i > 0) { k.S.dig.n = n; k.S.dig.o = 42; k.S.dig.c[0] = 1; k.S.dig.x = i % G.w - 1; k.S.dig.y = Math.floor(i / G.w); return [k, i % G.w, Math.floor(i / G.w)]; } } };
    const time = kind => { const [k, x, y] = cut(kind); k.dig.site(); k.dig.go(x, y); return drive(k); }; const te = time(Dig.EARTH), ts = time(Dig.STONE); ok(te > 0.5 && ts > te * 1.8, 'dig: stone takes twice as long as earth (' + te.toFixed(1) + ' and ' + ts.toFixed(1) + ' s)');
    { const [k, x, y] = cut(Dig.BOULDER); k.dig.go(x, y); drive(k); ok(k.dig.tile(x, y) === Dig.BOULDER && Math.abs(k.S.dig.x - x) + Math.abs(k.S.dig.y - y) <= 1, 'dig: a boulder stays, and the digger stops beside it'); }
    { const [k, x, y] = cut(Dig.BANG); let bang = 0, blown = 0; k.on(e => { if (e.k === 'bang') bang++; if (e.k === 'dug' && e.blast) blown++; }); k.dig.go(x, y); drive(k); ok(bang >= 1 && blown >= 3 && k.dig.tile(x, Math.max(1, y - 1)) === Dig.OPEN, 'dig: a crackling rock blows a hole, boulders and all (' + blown + ' tiles)'); }
    const k = deep(); k.dig.go(6, 9); k.dig.step(0.3); k.dig.go(6, 0); drive(k); ok(k.S.dig.y === 0 && k.S.dig.c.every(x => x === 0), 'dig: turned round halfway through a tile, it is back where it was and nothing is dug'); k.dig.go(6, 9); k.dig.go(null); ok(!k.dig.going() || drive(k) < 1, 'dig: and it stops when told'); }

  // "Right beside it!": a piece is in one of the four squares next to the digger, those squares are the marked ones, and never otherwise
  { const bad = []; for (const n of [0, 6, 20, 41]) { const c = deep(); c.S.dig.o = 42; c.S.dig.n = n; c.S.dig.c[0] = 1; const s = c.dig.site(); for (let y = 0; y < G.h; y++) for (let x = 0; x < G.w; x++) { c.S.dig.x = x; c.S.dig.y = y; const d = Math.min(...s.bits.map(b => Math.abs(b[0] - x) + Math.abs(b[1] - y))), l = c.dig.lamp(); if ((l === 5) !== (d <= 1)) bad.push(n + ':' + x + ',' + y); if (d === 1 && !c.dig.beside().some(q => s.bits.some(b => b[0] === q[0] && b[1] === q[1]))) bad.push('mark ' + n + ':' + x + ',' + y); if (c.dig.beside().length > 4) bad.push('many'); } }
    ok(!bad.length, 'dig: "Right beside it!" means one of the four squares next to you, and those are marked' + (bad.length ? ', not: ' + bad.slice(0, 4).join(' ') : '')); }

  // three jobs, never the same one twice running
  { const J = [...Array(126)].map((_, n) => Dig.job ? Dig.job(n) : 'dig'), many = j => J.filter(x => x === j).length; ok(J.every((j, n) => !n || j !== J[n - 1]) && J[0] === 'dig' && new Set(J.slice(0, 3)).size === 3 && ['dig', 'clean', 'fit'].every(j => many(j) === 42), 'dig: no two bones in a row are the same job, and the first three are all different (' + J.slice(0, 7).join(' ') + '; ' + ['dig', 'clean', 'fit'].map(j => j + ' ' + many(j)).join(', ') + ')'); }
  const job = n => { const c = deep(); c.S.dig.o = 126; c.S.dig.n = n; return c; }, of = j => [...Array(126).keys()].filter(n => Dig.job(n) === j);
  // cleaning, by somebody who rubs back and forth at nine cells a second and needs a third of a second for a lump
  { const secs = [], taps = [], bad = [], w = G.clean.w; for (const n of of('clean')) { const c = job(n); let t = 0, tap = 0, x = 0, dir = 1; while (c.dig.dug() === n && t < 400) { const b = c.dig.block(); let k = 0; while (c.dig.found(k)) k++; const i = b.t.findIndex((v, i) => v >= Dig.LUMP && i >= k * 2 * w && i < (k + 1) * 2 * w); if (i >= 0) { c.dig.hit(i % w + 0.5, Math.floor(i / w) + 0.5); t += 0.35; tap++; continue; } x += dir * 0.45; if (x > w || x < 0) { dir = -dir; x = Math.max(0, Math.min(w, x)); } c.dig.brush(x, k * 2 + 1 + Math.sin(t * 3) * 0.5); c.dig.step(0.05); t += 0.05; } secs.push(Math.round(t)); taps.push(tap); }
    ok(secs.every(s => s > 25 && s < 80) && secs[secs.length - 1] > secs[0] && taps.every(x => x <= 45), 'dig: cleaning a bone is well under a minute and a half of rubbing, and the later ones are harder (seconds ' + secs + '; taps ' + taps + ')');
    const c = job(1), b = c.dig.block(), sum = () => b.hp.reduce((a, x) => a + x, 0), s0 = sum(); c.dig.brush(5, 7, true); c.dig.step(2); ok(sum() === s0, 'dig: a brush held still cleans nothing'); let far = 0, px = b.x, py = b.y; for (let i = 0; i < 40; i++) { c.dig.brush(i % 2 ? 0 : 10, 7); c.dig.step(0.05); far += Math.hypot(b.x - px, b.y - py); px = b.x; py = b.y; } ok(far <= G.clean.speed * 2 + 1e-6 && sum() < s0, 'dig: scribbling faster than the brush can go gains nothing');
    const l = b.t.findIndex(v => v === Dig.LUMP), lx = l % w, ly = Math.floor(l / w); for (let i = 0; i < 300; i++) { c.dig.brush(lx + (i % 2 ? 2 : -1), ly + 0.5); c.dig.step(0.05); } ok(b.t[l] === Dig.LUMP, 'dig: rubbing never breaks a lump'); for (let i = 0; i < G.clean.hp[Dig.LUMP]; i++) c.dig.hit(lx + 0.5, ly + 0.5); ok(b.t[l] === 0, 'dig: ' + G.clean.hp[Dig.LUMP] + ' taps do');
    const n = of('clean').find(n => Dig.block(n).includes(Dig.BLAST)), g2 = job(n), b2 = g2.dig.block(), k = b2.t.indexOf(Dig.BLAST), was = b2.t.filter(Boolean).length; let bang = 0; g2.on(e => { if (e.k === 'bang') bang++; }); g2.dig.hit(k % w + 0.5, Math.floor(k / w) + 0.5); ok(bang >= 1 && was - b2.t.filter(Boolean).length >= 6, 'dig: a glowing lump blows everything round it clean'); }
  // fitting: every bone has pieces to turn, more of them later on; the wrong way round goes nowhere and costs nothing
  { const t = of('fit').map(n => Dig.turns(n).filter(Boolean).length), c = job(2), T = c.dig.pieces(), k = T.findIndex(Boolean); ok(t.every((x, i) => x >= 2 && x <= 7 && (!i || x >= t[i - 1] || i === 14)) && t[14] > t[0] && t[13] === 7 && t[41] === 7, 'dig: pieces to turn, ' + t.join()); ok(c.dig.put(k) === false && c.dig.now().got === 0 && !c.dig.found(k), 'dig: a piece the wrong way round does not go in'); while (T[k]) c.dig.turn(k); ok(c.dig.put(k) === true && c.dig.now().got === 1 && c.dig.put(k) === false && !c.dig.turn(k), 'dig: the right way round it does, once'); }
  // each job is saved piece by piece, and a bone begun with the digger, before there were other jobs, ends with it
  { const c = job(1), w = G.clean.w; for (let k = 0; k < 900 && c.dig.now().got < 3; k++) { const b = c.dig.block(), i = b.t.findIndex(v => v >= Dig.LUMP); if (i >= 0) c.dig.hit(i % w + 0.5, Math.floor(i / w) + 0.5); else { const j = b.t.findIndex(v => v); c.dig.brush(j % w + (k % 2 ? 1.5 : -0.5), Math.floor(j / w) + 0.5); c.dig.step(0.1); } } const o = MLCore.create(save(c)); ok(c.dig.now().got >= 3 && o.dig.now().job === 'clean' && o.dig.now().got === c.dig.now().got && o.dig.block().t.slice(0, 2 * w).every(v => !v) && unearth(o) === 1, 'dig: a bone half cleaned is still half clean after a reload');
    const f = job(2); [0, 1, 2].forEach(k => { while (f.dig.pieces()[k]) f.dig.turn(k); f.dig.put(k); }); const f2 = MLCore.create(save(f)); ok(f2.dig.now().job === 'fit' && f2.dig.now().got === 3 && f2.dig.found(2) && !f2.dig.found(3) && unearth(f2) === 1, 'dig: and one half together stays half together');
    const x = job(2); x.S.dig.c[0] = 64; const s = x.dig.site(); x.dig.go(s.bits[1][0], s.bits[1][1]); drive(x); const old = save(x); const y = MLCore.create(old); ok(y.dig.now().job === 'dig' && y.dig.now().got === x.dig.now().got && y.dig.now().got >= 1 && unearth(y) === 1 && y.dig.dug() === 3, 'dig: a save from before with the third bone half dug up finishes it by digging'); }

  // the save: half a bone is still half a bone, and nonsense reads as not begun
  { const c = deep(), s = c.dig.site(); c.dig.go(s.bits[2][0], s.bits[2][1]); drive(c); const o = MLCore.create(save(c)); ok(c.dig.now().got >= 1 && o.dig.now().got === c.dig.now().got && JSON.stringify(o.S.dig) === JSON.stringify(c.S.dig) && o.dig.tile(o.S.dig.x, o.S.dig.y) === Dig.OPEN, 'dig: tunnels, pieces and the digger are where you left them');
    const bad = [null, 5, 'x', [], {}, { t: 'a' }, { t: NaN, n: 9 }].map(d => MLCore.create({ v: 2, dig: d }).S.dig), odd = MLCore.create({ v: 2, dig: { t: 1e12, o: 1e9, n: -4, c: [1e9, 'x'], b: 1e9, x: 99, y: 99 } }); ok(bad.every(d => d === null) && odd.S.dig.o === 126 && odd.S.dig.n === 0 && odd.S.dig.b === 0 && odd.dig.site() && odd.dig.tile(odd.S.dig.x, odd.S.dig.y) === Dig.OPEN, 'dig: a broken one is mended or not begun'); }

  // a mine with every shaft built sells for a quarter more, for good
  { const c = fresh(); c.S.cash = 1e300; c.openMine(1); c.S.cash = 1e200; const M = c.S.mines[0], ev = []; c.on(e => { if (e.k === 'full') ev.push(e.m); });
    while (M.shafts.length < D.MINES[0].shafts - 1) c.build(0); hireAll(c); const f0 = c.flow(0, true).rate; ok(c.fullMult(0) === 1 && !ev.length, 'full: not while a shaft is missing'); c.build(0); const s = M.shafts.pop(), f1 = c.flow(0, true).rate; M.shafts.push(s);
    ok(ev.join() === '0' && c.fullMult(0) === 1.25 && near(c.fullMult(1), 1.1) && near(f1 / f0, 1.25), 'full: the last shaft makes everything that mine sells worth 25% more, once, and every other mine 10%');
    const got = m => { const a = c.S.mines[m]; a.shafts[0].tok = 5; return c.tapShaft(m, 0); }, was = S => { const k = S.full; S.full = {}; const x = got(0); S.full = k; return x; }; const n0 = was(c.S), n1 = got(0); ok(near(n1 / n0, 1.25), 'full: nuggets too');
    const sale = () => { const y = c.S.mines[0].yard; let cash = 0; const f = e => { if (e.k === 'sale' && e.m === 0) cash = cash || e.cash / e.amt; }; c.on(f); for (let i = 0; i < 4000 && !cash; i++) c.step(0.05); return cash; }; const p1 = sale() / c.saleMult(); c.S.full = {}; const p0 = sale() / c.saleMult(); ok(near(p1 / p0, 1.25, 1e-6), 'full: and every sale'); c.S.full = { sunny: 1 };
    c.S.starEarn = 1e30; c.prestige(); ok(c.S.mines[0].shafts.length < 10 && c.fullMult(0) === 1.25, 'full: cashing in takes the shafts and leaves the 25%'); ok(MLCore.create(save(c)).fullMult(0) === 1.25, 'full: and so does a save');
    const o = fresh(); o.S.cash = 1e300; while (o.build(0)); const old = save(o); delete old.full; delete old.dig; ok(MLCore.create(old).fullMult(0) === 1.25 && MLCore.create({ v: 2 }).fullMult(0) === 1, 'full: a save from before with a finished mine gets it');
    ok(/case 'full':[\s\S]{0,200}cine\(L\('Every shaft built'\)/.test(g) && /core\.isFull\(m\) \? L\('✓ Every shaft built/.test(g) && /i \+ 1 === D\.MINES\[m\]\.shafts && !core\.isFull\(m\)\) A\.text\(g, L\('The last one:/.test(g), 'full: a banner says so, the sign of the last shaft and the mine\'s card promise it'); }
  function hireAll(c) { const M = c.S.mines[0]; M.shafts.forEach((s, i) => c.hire(0, 'shaft', i)); c.hire(0, 'lift'); c.hire(0, 'yard'); }

  // the panels: dollars a second first
  { const part = (a, b) => g.slice(g.indexOf(a), g.indexOf(b, g.indexOf(a))), first = t => (t.match(/rows\.push\(\[(?:'[^']*' \+ )?L\('([^']+)'\)/) || [])[1], P = part("if (p.kind === 'shaft') {\n", "q('#pst').innerHTML"), l = P.slice(P.indexOf("'lift'")), y = P.slice(P.indexOf('core.cartStats'));
    ok(first(P) === 'Output' && first(l) === 'Moves about' && first(y) === 'Sells about' && /'Moves about'[^\n]*'spd'\]/.test(l) && /'Sells about'[^\n]*'spd'\]/.test(y) && !/L\('Speed'\)[^\n]*'spd'\]/.test(P), 'panels: dollars a second first, and biggest, for the lift and the minecart as for a shaft');
    ok(/var sm = core\.saleMult\(\) \* core\.fullMult\(p\.m\)/.test(g) && /core\.saleMult\(\) \* core\.fullMult\(m\);/.test(g), 'panels: a finished mine shows what it really earns'); }

  // old mines keep a reason to be finished: five of them make the sixth earn half as much again
  { const c = fresh(); for (const id of ['sunny', 'ruby', 'frost', 'cinder', 'comet']) c.S.full[id] = 1; ok(near(c.fullMult(5), 1.5) && near(c.fullMult(0), 1.25 * 1.4), 'full: five finished mines make the last one earn x1.5'); }

  // the goal is never stuck on "Cash in for Stars": it names the next thing to build, and cashing in is the second line
  { const src = g.match(/  function goalNow\(\) \{[\s\S]*?\n  \}\n/)[0]; const c = fresh(); c.S.goal = D.GOALS.findIndex(x => x.id === 'p2'); c.S.stats.prest = 1; c.S.stars = 10; c.S.cash = 1e300; c.openMine(1); c.S.cash = 1e6; c.S.starEarn = 1e30;
    const now = () => new Function('core', 'S', 'D', src + 'return goalNow();')(c, () => c.S, D), a = now(); ok(c.goal().kind === 'prest' && c.starReady() && a.kind === 'shafts' && a.next && a.mine === 'Sunny Hollow' && a.n === 2 && /in \{m\}/.test(a.text), 'goal: worth cashing in or not, the box names the next thing to build and in which mine');
    c.S.cash = 1e300; while (c.build(0)) c.S.cash = 1e300; c.S.mines[0].shafts.length = 3; ok(now().mine === 'Ruby Ridge', 'goal: an old mine that was finished once is left alone');
    const sl = g.match(/  var starAt = 0;\n  function starLine\(\) \{[\s\S]*?\n  \}\n/)[0]; let clock = 1e6, ready = true, other = 'job', gl = { kind: 'prest' }; const mv = { job: -1e9, dig: -1e9 };
    const f = new Function('core', 'performance', 'movedAt', 'secondLine', sl + 'return starLine;')({ goal: () => gl, starReady: () => ready }, { now: () => clock }, mv, () => other), says = [f()];
    mv.job = clock; says.push(f()); mv.job = -1e9; clock += 125e3; says.push(f()); other = ''; says.push(f()); ready = false; says.push(f()); ok(says.join() === 'star,,,star,', 'goal: cashing in has the second line for two minutes, not while you do a job, then when nothing else needs it (' + says + ')');
    ready = true; const ends = [{ kind: 'shafts' }, { kind: 'earn', endless: true }, { kind: 'tower', endless: true }].map(x => { gl = x; return f(); }); ok(ends.join() === ',star,star', 'goal: past the end of the list it is said too, and never beside another goal of the list (' + ends + ')');
    ok(!D.GOALS.some(x => /^Build Shaft 6/.test(x.text)), 'goal: six shafts says "in a mine"'); }

  // nor does it stand still on the endless "Earn $X in all" goal after a cash-in: until this run has earned a tenth of it, the box names a building
  { const src = g.match(/  function goalNow\(\) \{[\s\S]*?\n  \}\n/)[0], c = fresh(); c.S.cash = 1e300; c.openMine(1); c.S.cash = 1e6; c.S.goal = D.GOALS.length + 14; c.S.stats.prest = 5; c.S.totalEarn = 3e20; c.S.runEarn = 1e6;
    const now = () => new Function('core', 'S', 'D', src + 'return goalNow();')(c, () => c.S, D), gl = c.goal(), a = now(); ok(gl.kind === 'earn' && gl.endless && Math.abs(gl.n / 1e21 - 1) < 1e-9 && a.kind === 'shafts' && a.next && a.at > 0, 'goal: after a cash-in the endless goal waits, and the box names the next thing to build (' + a.kind + ')');
    c.S.runEarn = 2e20; ok(now().kind === 'earn' && now().n === gl.n, 'goal: a run that has caught up gets the endless goal in the box'); c.S.runEarn = c.S.totalEarn; ok(now().kind === 'earn', 'goal: nobody who never cashed in sees anything else'); ok(c.goal().n === gl.n && c.S.goal === D.GOALS.length + 14, 'goal: the goal itself is still counted'); }

  // the Foreman on "Spend half" lets the cash reach the next shaft
  { const go = part => { const c = fresh(); c.S.cash = 1e300; c.openMine(1); c.view(1); c.S.cash = 1e300; c.build(1); const M = c.S.mines[1]; M.shafts.forEach(x => { x.mgr = true; x.L = 20; }); M.lift.L = M.yard.L = 35; M.lift.boss = M.yard.boss = true; c.S.fore.L = 6; c.S.fore.on = true; c.S.fore.mode = 'half';
      const p = c.buildCost(1); c.S.cash = p * part; let low = 9, at = 0; for (let t = 0; t < 600; t += 0.25) { c.step(0.25); low = Math.min(low, c.S.cash / p); if (!at && c.S.cash >= p) at = t; } return [low, at]; };
    const a = go(1.05), b = go(0); ok(a[0] > 0.99 && b[1] && b[1] < 150, 'Foreman, "half": the price of the next shaft stays in your hand (lowest ' + a[0].toFixed(2) + ' of it), and from nothing it is there after ' + Math.round(b[1]) + ' s'); }

  // a run begun with the price list before this one keeps it until it cashes in
  { const o = MLCore.create({ v: 3, bal: 2, cash: 1e60, stars: 5000, starEarn: 1e45, mines: [1, 1, 1, 1, 1, 0].map(x => ({ open: !!x, shafts: [{ L: 9, mgr: true }] })) }); ok(o.S.oldRun === 2 && near(o.mineCost(5), 1.2e41) && near(o.mineCost(4), D.MINES[4].cost), 'prices: a save from before opens Prism Deep for what it said'); o.S.cash = 1e300; o.openMine(5); o.S.cash = 1e300; o.build(5); ok(near(o.buildCost(5), D.MINES[5].mult * D.SHAFT.unlock0 * 72), 'prices: and builds its shafts for what they said');
    const b = MLCore.create(JSON.parse(JSON.stringify(o.save()))); ok(b.S.oldRun === 2, 'prices: after a reload too'); b.S.starEarn = 1e60; b.prestige(); ok(!b.S.oldRun && near(b.mineCost(5), D.MINES[5].cost), 'prices: the new ones come with the next run'); }

  // one box, and its second line
  ok(/body\.panel #goal :is\(#gTwo,#jobLn\)\{display:none\}/.test(h) && /body\.panel #goal \.gt span\{white-space:normal/.test(h), 'box: on a sideways phone with a panel open it is only the goal, in full');
  { ok(!/id="gcol"/.test(h) && /<div id="goal"[^>]*>\s*<button id="goalB"[\s\S]*?<\/button>\s*<button id="gTwo"[^\n]*\s*<button id="jobLn"[^\n]*\s*<\/div>/.test(h) && /TycoonJobs\.line\(jobLn, core\.jobs, what !== 'job'\)/.test(g), 'box: the goal, the jobs and the dig are one box, and only one of the last two shows');
    const src = g.match(/var boxB = 0, second = ''[\s\S]*?\n  function secondLine\(\) \{[\s\S]*?\n  \}\n/)[0]; let clock = 1e6; const w = { b: { n: 0, got: 0 }, j: { i: 'dig', n: 0 }, seen: false };
    const f = new Function('core', 'performance', 'w', src + 'return function () { digSeen = w.seen; return secondLine(); };')({ dig: { now: () => w.b }, jobs: { line: () => w.j ? 'x' : '', today: () => w.j ? [w.j] : [] } }, { now: () => clock }, w), says = [];
    says.push(f()); w.seen = true; says.push(f()); w.b = { n: 0, got: 1 }; says.push(f()); clock += 3e4; w.j.n = 3; says.push(f()); clock += 1e4; w.b = { n: 0, got: 2 }; says.push(f()); clock += 7e4; says.push(f()); clock += 5e4; says.push(f()); w.j = null; says.push(f()); w.b = null; says.push(f());
    ok(says.join() === 'dig,job,dig,job,dig,job,job,dig,', 'box: a new dig until you have looked at it, then what you are in the middle of, then a job, then a bone that waits (' + says + ')');
    let day = { i: 'old', n: 2 }; const jobAt = new Function('core', 'performance', src + 'return function () { secondLine(); return movedAt.job; };')({ dig: { now: () => null }, jobs: { line: () => 'x', today: () => [day] } }, { now: () => clock }), at = [jobAt()];
    day = { i: 'new', n: 0 }; at.push(jobAt()); day = { i: 'new', n: 1 }; at.push(jobAt());
    ok(at[0] < 0 && at[1] < 0 && at[2] === clock, 'box: a new day\'s jobs coming in is not a job you are in the middle of, a count that moves is (' + at + ')'); }

  // toasts keep off the box and the crystal, at every size
  { const src = g.match(/  function placeToasts\(\) \{[\s\S]*?\n  \}\n/)[0], num = k => +g.match(new RegExp('\\b' + k + ' = (-?\\d+)'))[1], ROW = num('ROW'), bad = [];
    const CR = num('FACE') + 30;
    for (const [VW, VH, box, SC, OX] of [[390, 844, [8, 64, 232, 142], 0.696, 0], [844, 390, [200, 6, 560, 48], 0.65, 230], [568, 268, [156, 6, 360, 80], 0.5, 125], [1366, 768, [8, 70, 240, 148], 0.82, 453], [1024, 768, [8, 70, 240, 148], 0.82, 282], [360, 640, [8, 64, 232, 142], 0.643, 0]]) for (const pan of [false, true]) for (let camY = -520; camY < 900; camY += 40) for (const cry of [null, 0, 2, 4]) {
      const LB = { x: VH < 500 ? -140 : 8, w: 124 }, st = {}, pw = Math.min(380, VW * 0.46), panel = { hidden: !pan, getBoundingClientRect: () => ({ left: VW - pw - 10 }) }, ox = pan && (VW >= 700 || VH < 500) ? Math.max(VH < 500 ? 6 + 146 * SC : 8, Math.min(OX, (VW - pw - 20 - 560 * SC) / 2)) : OX, R = { '#goal': { bottom: box[3], right: box[2] }, '#money': { right: 160 }, '#topR': { left: VW - 170 } };
      new Function('VW', 'LAND', 'q', 'panel', 'toScreen', 'LIFTB', 'core', 'S', 'CRYS', 'ROW', 'toasts', src + 'placeToasts();')(VW, VH < 500, k => ({ getBoundingClientRect: () => R[k] }), panel, (x, y) => ({ x: ox + x * SC, y: (y - camY) * SC }), LB, (o => camY % 80 ? { crystal: o, vein: { now: null } } : { crystal: null, vein: { now: o } })(cry === null ? null : { m: 0, i: cry }), () => ({ cur: 0 }), CR, ROW, { style: st });
      const x0 = parseFloat(st.left), x1 = x0 + parseFloat(st.width), y0 = parseFloat(st.top), y1 = y0 + 50, cx = ox + (CR - 44) * SC, c0 = ((cry || 0) * ROW + 50 - camY) * SC, c1 = ((cry || 0) * ROW + 136 - camY) * SC;
      const who = VW + (pan ? ' panel ' : ' ') + camY + ' ' + cry; if (x0 < 0 || x1 > VW || x1 - x0 < 150) bad.push(who + ' off: ' + [x0, x1]); if (cry !== null && x1 > cx && x0 < cx + 88 * SC && y1 > c0 && y0 < c1) bad.push(who + ' crystal'); if (y0 < box[3] && x0 < box[2] && x1 > box[0]) bad.push(who + ' box'); if (pan && (VW >= 700 || VH < 500) && VW <= 1040 && x1 > VW - pw - 10) bad.push(who + ' panel');
    }
    ok(!bad.length, 'toasts: never over the box or a crystal, on a phone either way, a tablet or a computer' + (bad.length ? ': ' + bad.slice(0, 3).join(' | ') : ''));
    // sideways: the mine starts under the goal box with the hut, the two buttons beside the rails and at least one whole shaft in sight, and nothing of it is under the notch
    const home = new Function('VH', 'SC', 'boxB', 'minCam', 'maxCam', 'BOTPAD', 'LIFTB', 'LAND', 'HUT', g.match(/  function homeCam\(\) \{.*\}\n/)[0] + 'return homeCam();'), P = JSON.parse(g.match(/SIDEWAYS = (\[[^\]]*\])/)[1]), HUT = num('HUT');
    const size = (VW, VH, L, R) => { const src2 = g.match(/  function resize\(\) \{[\s\S]*?\n  \}\n/)[0], z = {};
      new Function('z', 'innerWidth', 'innerHeight', 'window', 'T', 'WW', 'SURF', 'ROW', 'SIDE', 'var VW, VH, LAND, EL = 0, ER = 0, DPR, SC, OX, OX0, TOPPAD, BOTPAD, camY = 0, second = "", view = {}, fx = {}, fxb = {}; function gfx() { return "low"; } function homeCam() { return 1e9; } function place() {} function oxTarget() { return OX0; } function clampCam() {}' + src2 + 'resize(); z.SC = SC; z.OX = OX; z.TOPPAD = TOPPAD;')(z, VW, VH, {}, { low: () => VH <= 500 && VW > VH, notch: () => ({ l: L, r: R }) }, 560, 390, ROW, num('SIDE')); return z; };
    const poor = []; for (const [VW, VH, L, R, b] of [[568, 268, 0, 0, 80], [667, 331, 0, 0, 66], [844, 342, 47, 47, 48], [844, 390, 0, 0, 66], [932, 382, 59, 59, 48], [740, 300, 0, 0, 66], [533, 320, 0, 0, 66], [510, 490, 0, 0, 66]]) {
      const z = size(VW, VH, L, R), cam = home(VH, z.SC, b, () => -390 - z.TOPPAD / z.SC + 6, () => 1e4, 10, {}, true, HUT), X = x => z.OX + x * z.SC, Y = y => (y - cam) * z.SC, who = VW + 'x' + VH + ' ';
      if (Y(P[1] - 63) < b - 1) poor.push(who + 'the lift\'s driver under the goal'); if (Y(ROW - 18) > VH) poor.push(who + 'no whole shaft: ' + Y(ROW - 18)); if (X(P[0]) < L + 4) poor.push(who + 'the lift\'s button under the edge ' + X(P[0])); if (X(P[4] + 134) > VW - R - 74) poor.push(who + 'the minecart\'s button under the bar ' + X(P[4] + 134)); }
    ok(!poor.length, 'sideways: the buttons of the lift and the minecart are beside the mine, and a whole shaft is in sight' + (poor.length ? ': ' + poor.join(' | ') : ''));
    ok(!/VH [<>]=? ?500/.test(g) && /LAND = T\.low\(\)/.test(g) && !/@media \(max-height:500px\)\{(?!#dig)/.test(h) && !/@media \(max-width:700px\) and \(max-height/.test(h), 'sideways: only a phone that is held sideways gets that layout, never a short one held upright');
    ok(!/^[^\n]*#toasts\{[^}]*top:calc\(1/m.test(h) && (g.match(/placeToasts\(\)/g) || []).length >= 4 && /if \(dv\.isOpen\(\) \|\| welcoming\) \{ tBusy = false; return; \}/.test(g), 'toasts: placed when they come and while they stay; none while you dig'); }

  // toasts: one that was up when the dig opened is said again after it and never stops the ones that follow; on a low screen they wait for a banner
  { const src = g.match(/  var toasts = q\('#toasts'\)[\s\S]*?\n(?=  \/\/ Where a toast goes)/)[0];
    const play = (VH, script) => { let now = 1e6; const due = [], said = [], box = { list: [], appendChild(d) { d.parentNode = box; box.list.push(d); said.push([now - 1e6, d.innerHTML.replace(/<[^>]*>/g, '')]); }, removeChild(d) { d.parentNode = null; box.list = box.list.filter(x => x !== d); }, set innerHTML(v) { box.list.forEach(d => { d.parentNode = null; }); box.list = []; }, get firstChild() { return box.list[0]; } };
      const w = { dig: false }, api = new Function('pic', 'q', 'dv', 'D', 'Date', 'setTimeout', 'document', 'esc', 'placeToasts', 'LAND', 'welcoming', 'cineTill', src + 'return { toast: toast, back: backToast, next: nextToast, till: function (t) { cineTill = t; }, free: function () { return !tBusy; } };')(x => x, () => box, { isOpen: () => w.dig }, D, { now: () => now }, (f, ms) => due.push([now + ms, f]), { createElement: () => ({ classList: { add() {} } }) }, x => x, () => {}, VH < 500, false, 0);
      const go = ms => { const end = now + ms; for (;;) { due.sort((a, b) => a[0] - b[0]); if (!due.length || due[0][0] > end) break; const [t, f] = due.shift(); now = t; f(); } now = end; }; script(api, w, go, () => now); return said; };
    const dug = play(800, (a, w, go) => { a.toast('A', ''); go(300); w.dig = true; a.back(); go(9000); w.dig = false; a.next(); go(200); a.toast('B', ''); go(9000); a.toast('C', ''); go(9000); ok(a.free(), 'toasts: nothing hangs'); });
    ok(dug.map(x => x[1]).slice(-2).join() === 'B,C', 'toasts: they go on after a dig that was opened with one up (' + JSON.stringify(dug) + ')');
    for (const [VH, wait] of [[320, true], [844, false]]) { const s = play(VH, (a, w, go, now) => { a.toast('A', ''); go(100); a.till(now() + 3260); if (VH < 500 && a.back()) a.next(); a.toast('B', ''); go(12000); ok(a.free(), 'toasts: nothing hangs, ' + VH); }), late = s.filter(x => x[0] > 0); ok(wait ? late.map(x => x[1]).join() === 'A,B' && late[0][0] >= 3360 : s.map(x => x[1]).join() === 'A,B' && late[0][0] < 3000, 'toasts: ' + (wait ? 'on a low screen they come after a banner, all of them' : 'on a tall one a banner leaves them where they are') + ' (' + JSON.stringify(s) + ')'); }
    ok(/if \(dv\.open\(\)\) \{ digSeen = true; backToast\(\);/.test(g) && /cineTill = Date\.now\(\) \+ sec \* 1000 \+ 60; if \(LAND && backToast\(\)\) nextToast\(\);/.test(g), 'toasts: the dig and the banner both hand back the one that is up'); }

  // music: six mines, six keys, six speeds
  { const t = D.MINES.map(M => M.tune), a = rd('js/audio.js'); ok(t.every(x => x && x.key >= -7 && x.key <= 7 && x.beat >= 0.22 && x.beat <= 0.45) && new Set(t.map(x => x.key)).size === 6 && new Set(t.map(x => x.beat)).size === 6 && t[0].key === 0 && t[0].beat === 0.3, 'music: every mine has its own key and speed, and Sunny Hollow keeps the old one');
    ok(/AU\.tune\(D\.MINES\[S\(\)\.cur\]\.tune\)/.test(g) && /A\.tune = function \(t\) \{ if \(t\) TN = t; \}/.test(a) && /var beat = TN\.beat, k = TN\.key/.test(a) && (a.match(/hz\(k \+ ch/g) || []).length === 2, 'music: the player hears the one of the mine on view');
    ['drill', 'bang', 'bit', 'lamp', 'roar'].forEach(n => ok(a.includes("case '" + n + "':") && v.includes("AU.play('" + n + "'"), 'dig: a sound for ' + n)); }

  // the bones as drawn: seven to a creature, each with a drawing of its own; a name and Spanish for all of it
  { let n = 0; const pen = new Proxy({}, { get: (o, k) => k === 'fill' || k === 'stroke' ? () => { n++; } : k in o ? o[k] : () => pen, set: (o, k, x) => { o[k] = x; return true; } }), w = {}; new Function('window', 'document', 'Image', rd('js/art.js'))(w, { createElement: () => ({ getContext: () => pen }) }, function () {}); new Function('window', 'document', rd('js/bones.js'))(w, {});
    const cnt = (k, have, o) => { n = 0; w.MLBones.draw(pen, k, have, o || {}); return n; }, bad = []; G.list.forEach((C, k) => { if (C.bones.length !== G.parts || new Set(C.bones).size !== G.parts) bad.push(C.id + ' names'); for (let i = 0; i < G.parts; i++) if (!(cnt(k, 7) - cnt(k, 7, { hide: i }) >= 2)) bad.push(C.id + ' ' + C.bones[i]); if (!(cnt(k, 7, { move: 1, t: 1 }) >= cnt(k, 7))) bad.push(C.id + ' moving'); });
    ok(!bad.length, 'bones: 42 of them, each drawn' + (bad.length ? ', not: ' + bad.join(', ') : '')); const say = [...(v + g).matchAll(/\bL\('((?:[^'\\]|\\.)*)'/g)].map(m => m[1].replace(/\\'/g, "'")).concat(['Cold', 'Cool', 'Warm', 'Hot', 'Right beside it!'], ...G.list.map(C => [C.name].concat(C.bones)));
    // fitting: which pieces look the same as another, turned any way round, or the same as themselves the wrong way round? Shape by shape,
    // on the real drawings. A piece that did would be refused in a place it seems to fit, so there must be none.
    { const Pen = require('./testpen.js'), v = {}, doc = { createElement: () => Pen.canvas() }, W = G.sheet.w, H = G.sheet.h, SAME = 0.75; new Function('window', 'document', 'Image', rd('js/art.js'))(v, doc, function () {}); new Function('window', 'document', rd('js/bones.js'))(v, doc);
      const flat = n => { const k = Dig.creature(n), i = n % G.parts, b = v.MLBones.box(k, i), up = b.h > b.w, s = Math.min(W / Math.max(b.w, b.h), H / Math.min(b.w, b.h)), c = Pen.canvas(); c.width = W; c.height = H; const x = c.getContext('2d'); x.translate(W / 2, H / 2); if (up) x.rotate(-Math.PI / 2); v.MLBones.part(x, k, i, s * Math.max(b.w, b.h, 40) * 0.96); const d = x.getImageData(0, 0, W, H).data; return i => d[i * 4 + 3] > 60; };
      // the main part of each piece, cut out: { w, h, m: how many pixels, a: which }
      const cut = (solid, list) => { const lab = new Int8Array(W * H).fill(-1), best = []; for (let i = 0; i < W * H; i++) if (solid(i)) lab[i] = Dig.pieceAt(list, i % W + 0.5 - W / 2, Math.floor(i / W) + 0.5 - H / 2);
        for (let i = 0; i < W * H; i++) { const k = lab[i]; if (k < 0) continue; const own = [i]; lab[i] = -1; for (let q = 0; q < own.length; q++) for (const e of [1, -1, W, -W]) if (lab[own[q] + e] === k) { lab[own[q] + e] = -1; own.push(own[q] + e); } if (!best[k] || own.length > best[k].length) best[k] = own; }
        return best.map(o => { const X = o.map(i => i % W), Y = o.map(i => Math.floor(i / W)), x0 = Math.min(...X), y0 = Math.min(...Y), w = Math.max(...X) - x0 + 1, h = Math.max(...Y) - y0 + 1, a = new Uint8Array(w * h); o.forEach((_, i) => { a[(Y[i] - y0) * w + X[i] - x0] = 1; }); return { w, h, m: o.length, a }; }); };
      const turned = s => { const a = new Uint8Array(s.a.length); for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) a[(s.w - 1 - x) * s.h + y] = s.a[y * s.w + x]; return { w: s.h, h: s.w, m: s.m, a }; };
      // laid on each other as well as they go: how much of the two together is in both
      const like = (a, b) => { let most = 0; const ox = Math.round((a.w - b.w) / 2), oy = Math.round((a.h - b.h) / 2); for (let dy = oy - 6; dy <= oy + 6; dy += 2) for (let dx = ox - 6; dx <= ox + 6; dx += 2) { let both = 0; for (let y = Math.max(0, -dy); y < b.h && y + dy < a.h; y++) for (let x = Math.max(0, -dx); x < b.w && x + dx < a.w; x++) both += b.a[y * b.w + x] & a.a[(y + dy) * a.w + x + dx]; most = Math.max(most, both / (a.m + b.m - both)); } return most; };
      const alike = P => { const out = []; let top = 0; P.forEach((s, k) => { for (let q = 0; q < 4; q++, s = turned(s)) for (let j = k; j < P.length; j++) if (j > k || q) { const u = like(s, P[j]); top = Math.max(top, u); if (u >= SAME) out.push(k + ' and ' + j + (q ? ' turned ' + q : '')); } }); return { out, top }; };
      const sets = of('fit').map(n => { const solid = flat(n); return [n, cut(solid, Dig.cuts(n, solid))]; }), found = sets.map(([n, P]) => [n, alike(P)]), same = found.filter(f => f[1].out.length).map(f => G.list[Dig.creature(f[0])].id + ' ' + G.list[Dig.creature(f[0])].bones[f[0] % G.parts] + ': ' + f[1].out.join(', '));
      ok(sets.length === 42 && sets.every(([, P]) => P.length === G.bits && P.every(s => s.m > 60)), 'fitting: 42 bones, each in seven pieces');
      ok(!same.length, 'fitting: no piece can stand in for another, the likest two are ' + Math.round(Math.max(...found.map(f => f[1].top)) * 100) + '% the same' + (same.length ? ', but these look alike: ' + same.join('; ') : ''));
      // and the comparison does find them: a plain bar cut straight into seven is seven times the same piece
      const bar = i => Math.floor(i / W) > 60 && Math.floor(i / W) < 90 && i % W >= 20 && i % W < 300, straight = [1, 2, 3, 4, 5, 6].map((_, i) => ({ k: i, x: 0, y: 0, u: 1, v: 0, tooth: 1e-6, phase: 0, at: -140 + 40 * (i + 1) })); ok(alike(cut(bar, straight)).out.length >= 21, 'fitting: look-alikes are found where there are some');
    }
    const none = [...new Set(say)].filter(s => s && s !== 'Finished' && !ES[s]); ok(!none.length, 'Spanish for every line of the screen and the dig' + (none.length ? ', not: ' + none.slice(0, 4).join(' | ') : '')); }

  // on touch the piece floats above the finger: let go with either of them on the place, it goes in
  ok(/far = Math\.min\(Math\.hypot\(dx, dy\), Math\.hypot\(dx, dy \+ lift\)\)/.test(rd('js/digjobs.js')) && /drop\(a\.k, a\.x, a\.y, a\.lift\)/.test(rd('js/digjobs.js')), 'fitting: a piece goes in when it, or the finger under it, is on its place');
  // the page: in the right order, the dig above the ad breaks, and ways in
  ok(/function other\(e\) \{ return down && e\.pointerId !== finger; \}/.test(v) && (v.match(/other\(e\)/g) || []).length === 4, 'the dig follows one finger at a time: down, move and up all ask whose it is');
  { const pos = f => h.indexOf('<script src="js/' + f + '.js">'); ok(pos('data') > 0 && pos('dig') > pos('data') && pos('dig') < pos('core') && pos('bones') > pos('art') && pos('digjobs') > pos('bones') && pos('digjobs') > pos('audio') && pos('digview') > pos('digjobs') && pos('digview') > pos('bones') && pos('digview') > pos('audio') && pos('digview') < pos('game'), 'dig: the page loads it');
    ok(/<section id="dig" hidden[^>]*data-no-ad-refresh/.test(h) && /if \(dv\.isOpen\(\)\) dv\.frame\(dt\); else draw\(dt\);/.test(g) && /if \(w === 'jobs'\) openJobs\(\); else if \(w === 'dig'\) openDig\(\)/.test(g) && /q\('#gTwo'\)\.addEventListener\('click', function \(\) \{ AU\.play\('click'\); if \(second === 'star'\) openStars\(\); else openDig\(\)/.test(g) && /drawCave\(cr\)/.test(g), 'dig: from the box, the menu and the cave at the bottom of the mine'); }
}

// ---- work by hand keeps paying (D.SHAFT.hand): four taps a second on any shaft of a big company are x1.3 to x1.5
{
  const c = fresh(), S = c.S, m0 = S.mines[0]; S.cash = 1e40; S.stars = 50; while (m0.shafts.length < D.MINES[0].shafts) m0.shafts.push(Object.assign({}, m0.shafts[0]));
  m0.shafts.forEach((s, i) => { s.L = 200; s.mgr = true; }); m0.lift.mgr = m0.yard.mgr = true; m0.lift.L = m0.yard.L = 400; c.setPerks({ auto: 1 }); for (let i = 0; i < 1200; i++) c.step(0.1);
  const r = c.idleRate(); let n = 0, got = 0; for (let i = 0; i < 600; i++) { c.step(0.1); if (i % 5 < 2) { got += c.tapShaft(0, 0); n++; } }
  ok(r > 0 && got / 60 / r > 0.3 && got / 60 / r < 0.5, 'four taps a second on the top shaft add 30 to 50% (' + (got / 60 / r).toFixed(2) + ')');
  got = 0; for (let i = 0; i < 600; i++) { c.step(0.1); for (let k = 0; k < 5; k++) got += c.tapShaft(0, 0); } ok(got / 60 / r < 0.6, 'and fifty a second not much more (' + (got / 60 / r).toFixed(2) + ')');
  // and against a copy that nobody taps, in a mine where one shaft earns nearly all: everything a tap does counts, not only its nugget
  const whole = tap => { const d = fresh(), M = d.S.mines[0]; d.S.stars = 50; d.S.pow.arm = 5; while (M.shafts.length < 6) M.shafts.push(Object.assign({}, M.shafts[0])); M.shafts.forEach((s, i) => { s.L = i === 5 ? 200 : 5; s.mgr = true; }); M.lift.L = M.yard.L = 600; M.lift.mgr = M.yard.mgr = true; d.setPerks({ auto: 1 });
    for (let i = 0; i < 1200; i++) d.step(0.1); const was = d.S.totalEarn; for (let i = 0; i < 1800; i++) { d.step(0.1); if (tap && i % 5 < 2) d.tapShaft(0, 5); } return d.S.totalEarn - was; };
  const all2 = whole(1) / whole(0); ok(all2 > 1.6 && all2 <= 2.1, 'tapping the shaft that earns the most is x2 at most with all it does: x' + all2.toFixed(2));
  // the deepest shaft of the newest mine, right after a cash-in: its nugget was worth 3 to 6 times the whole company; x2 at most now, with Strong Arm too
  const go = (stars, arm, shaft, per) => { const d = fresh(), M = d.S.mines[0]; d.S.stars = stars; d.S.pow.arm = arm; while (M.shafts.length < 6) M.shafts.push(Object.assign({}, M.shafts[0])); M.shafts.forEach(s => { s.L = 60; s.mgr = true; }); M.lift.L = M.yard.L = 300; d.setPerks({ auto: 1 });
    for (let i = 0; i < 1200; i++) d.step(0.1); const r = d.idleRate(); let sum = 0; for (let i = 0; i < 600; i++) { d.step(0.1); if (i % 5 < 2) for (let k = 0; k < per; k++) sum += d.tapShaft(0, shaft); } return 1 + sum / 60 / r; };
  const deep = [0, 5].map(a => go(50, a, 5, 1)), top = [0, 2, 5].map(a => go(50, a, 0, 1)), first = go(0, 5, 5, 1), fast = go(50, 5, 5, 9), show = a => a.map(x => 'x' + x.toFixed(2)).join(', ');
  ok(deep.every(x => x > 1.3 && x <= 2.05), 'four taps a second on the deepest shaft, without and with Strong Arm: ' + show(deep)); ok(top[0] > 1.35 && top[1] > top[0] + 0.15 && top[2] > top[1] + 0.2 && top[2] <= 2.05, 'on the top shaft with Strong Arm 0, 2 and 5: ' + show(top));
  ok(first > 4, 'before the first cash-in a tap is a nugget as before: x' + first.toFixed(2)); ok(fast < 3, 'an autoclicker gets no more than x' + fast.toFixed(2));
}

// ---- the first minutes of a player who hesitates (one press every 4 seconds or so, and buys what the goal says): always something new
{
  let seed = 7919; const rng = () => (seed = seed * 16807 % 2147483647) / 2147483647, c = MLCore.create(null, { random: rng }), M = c.S.mines[0], at = {}; let t = 0, press = 4, tap = 0, was = 0, long = 0, on = '';
  while (t < 900 && M.shafts.length < 2) { c.step(0.05); t += 0.05; press -= 0.05; tap -= 0.05; if (c.S.goal !== was) { if (t - (at.g || 0) > long) { long = t - (at.g || 0); on = D.GOALS[was].id; } at.g = t; was = c.S.goal; }
    if (tap <= 0) { tap = 0.8; if (!c.yardAuto(0) && M.yard.ph === 'idle' && M.yard.pile > 0) c.tapYard(0); else if (!c.liftAuto(0) && M.lift.ph === 'idle' && !M.lift.cargo && M.shafts[0].bin > 0) c.tapLift(0); else if (!M.shafts[0].mgr || rng() < 0.35) c.tapShaft(0, 0); }
    if (press > 0) continue; press = 2.4 + 3.2 * rng(); const g = c.goal();
    if (g.kind === 'shaftL') c.buyUp(0, 'shaft', 0, 1); else if (g.kind === 'mgr') c.hire(0, 'shaft', 0); else if (g.kind === 'liftL') c.buyUp(0, 'lift', 0, 1); else if (g.kind === 'yardL') c.buyUp(0, 'yard', 0, 1); else if (g.kind === 'lboss') c.hire(0, 'lift'); else if (g.kind === 'yboss') c.hire(0, 'yard'); else if (g.kind === 'abil') c.ability(0, 'shaft', 0);
    else if (!c.build(0)) { const n = c.flow(0, true).neck; c.buyUp(0, n === 'shafts' ? 'shaft' : n, 0, 1); } }
  ok(M.shafts.length === 2 && t < 260 && long < 75, 'a child has Shaft 2 in about four minutes (' + (t / 60).toFixed(1) + '), and no goal before it takes longer than ' + Math.round(long) + ' s (' + on + ')');
  const mk = (gid, n) => MLCore.create({ v: 3, gid, goal: n, totalEarn: 1e30 }).S.goal, L = D.GOALS.length; ok(D.GOALS[mk('s3', 15)].id === 's3' && mk('', D.GOALS_WAS + 4) === L + 4, 'a save from before the list grew keeps its place, on the list and past it');
  const z = MLCore.create({ v: 3, gid: '', goal: L + 4, glen: L, totalEarn: 1e30 }); ok(z.S.goal === L + 4, 'and a save made now, too');
}

// ---- a small phone held sideways, and the words
{
  const rd = f => require('fs').readFileSync(require('path').join(__dirname, f), 'utf8'), h = rd('index.html'), g = rd('js/game.js'), es = rd('es.js');
  ok(/orientation:portrait\) and \(max-height:520px\)\{[\s\S]*?#buy\{[^}]*position:sticky;bottom:0/.test(h) && /max-width:374px\)\{\s*\.st\{[^}]*minmax\(0,1fr\)/.test(h), 'a small phone upright: Upgrade is in sight and the numbers stay in their box');
  ok(/function fitTop\(\)[\s\S]*?sub\.style\.maxWidth/.test(g), 'sideways the goal takes the room between the cash and the Stars'); ok(/max-width:700px\) and \(max-height:500px\)\{[^@]*body\.panel #goal\{visibility:hidden\}/.test(h), 'and steps aside while a panel is open');
  ok(!/\d\.000/.test(es), 'Spanish: a point is never a thousand here, as the money is drawn with points for tenths');
  ok(/tq\.unshift\(tCur\)/.test(g) && /T\.labels\(\)/.test(g) && ["'Close'", "'Back'", "'Next'", "'Stars'"].every(k => es.includes(k + ':')), 'messages wait for the welcome-back card; buttons with no words have Spanish names');
}

// ---- gold veins (js/vein.js)
{
  const G = D.VEIN, make = () => { const c = fresh(); c.S.cash = 1e300; c.openMine(1); c.S.cur = 0; managed(c, [30, 30, 30], 30, 30); c.S.cash = 0; run(c, 60); return c; };
  const n = fresh(); run(n, 400); ok(!n.vein.due() && n.vein.show(0, 0) === null, 'gold: none before the second mine or the first cash-in');
  n.S.stars = 1; run(n, G.first - 5); ok(!n.vein.due(), 'gold: the first takes a while'); run(n, 6); ok(n.vein.due(), 'gold: then it is due');
  const c = make(); run(c, G.first); const v = c.vein.show(0, 2); ok(v && v.hp === G.hp && v.m === 0 && v.i === 2 && c.vein.show(9, 0) === null && c.vein.show(0, 7) === null, 'gold: it shows in a shaft that is there');
  run(c, 3600); ok(c.vein.now === v && v.hp === G.hp && !c.vein.due(), 'gold: it waits an hour untouched, and nobody else cracks it');
  c.vein.show(1, 0); ok(c.vein.now === v && v.m === 1, 'gold: it comes along to another mine'); c.vein.show(0, 2);
  ok(!/vein/.test(JSON.stringify(c.S)), 'gold: nothing of it is in the save');
  // what it pays: D.VEIN.sec seconds of what runs by itself, however it is tapped, on top of the taps themselves
  const paid = on => { const c = make(); run(c, G.first); c.vein.show(0, 2); let hits = 0, sum = 0, last = -1, same = 0, bits = 0; const spots = new Set(); c.addBoost('job', 2, 600); const unit = c.cashFor(1, true); c.on(e => { if (e.k === 'veinHit' && e.cash) bits++; });
    while (c.vein.now && hits < 200) { const s = c.vein.now.spot; spots.add(s); if (s === last && on) same++; last = s; sum += c.vein.hit(on); hits++; } return { hits, sec: sum / unit, spots: spots.size, same, bits, c }; };
  const a = paid(true), b = paid(false);
  ok(a.hits === G.hp / G.spot && b.hits === G.hp, 'gold: ' + a.hits + ' taps on the bright spot, ' + b.hits + ' beside it');
  ok(near(a.sec, G.sec, 1e-6) && near(b.sec, G.sec, 1e-6) && a.bits === G.bits && b.bits === G.bits, 'gold: pays ' + G.sec + ' s of income either way, boosts not counted (' + a.sec + ', ' + b.sec + ')');
  ok(a.same === 0 && a.spots > 2, 'gold: the spot jumps after every good tap');
  const rdg = () => require('fs').readFileSync(__dirname + '/js/game.js', 'utf8');
  { // Rich Veins (a Star Power): the same taps, more in it; bought with a vein open, the rest of that one pays more too
    const P = D.POWERS.vein, r = make(); r.S.stars = 1e9; const s0 = r.saleMult(); let L = 0; while (r.buyPower('vein')) L++; const s1 = r.saleMult(); run(r, G.first); r.vein.show(0, 2); const unit = r.cashFor(1, true); let sum = 0, hits = 0; while (r.vein.now && hits < 99) { sum += r.vein.hit(true); hits++; }
    ok(L === P.max && near(s1, s0) && hits === G.hp / G.spot && near(sum / unit, G.sec * (1 + P.add * P.max), 1e-6) && near(r.veinSec(), sum / unit, 1e-6), 'Rich Veins: at the top a vein pays ' + r.veinSec() / 60 + ' minutes, for the same taps');
    ok(r.veinSec(0) === G.sec && r.veinSec(1) === G.sec * (1 + P.add) && fresh().veinSec() === G.sec, 'Rich Veins: each level adds ' + P.add * G.sec + ' s');
    // it lasts: dearer than what a player has when the others are done, and every level more than the one before
    const cost = l => Math.round(P.c0 * Math.pow(P.g, l - 1)), sum2 = l => { let x = 0; for (let k = 1; k <= l; k++) x += cost(k); return x; }; ok(sum2(3) < 25000 && sum2(P.max) > 5e6, 'Rich Veins: three levels in the first week of the Headframe, the last one a month later (' + sum2(P.max) + ' Stars)');
    ok(/powIds\.map\(/.test(rdg()) && /!!core\.powerCost\(id\) === more/.test(rdg()), 'the Star Powers still to buy come first, the finished ones last');
    const t = D.TROPHIES.filter(x => x.kind === 'powers').reduce((m, x) => Math.max(m, x.n), 0); ok(t === D.POWER_ORDER.reduce((m, id) => m + D.POWERS[id].max, 0), 'the last trophy for Star Powers is all of them: ' + t); }
  ok(!a.c.vein.due(), 'gold: the next one takes a while'); run(a.c, G.every + 1); ok(a.c.vein.due(), 'gold: and comes');
  const z = make(); run(z, G.first); z.vein.show(0, 1); z.S.mines[0].shafts[1].slk = 5; ok(z.vein.hit(true) === 0 && z.vein.now.hp === G.hp && !(z.S.mines[0].shafts[1].slk > 0), 'gold: a tap on sleepers wakes them first');
  const p = make(); run(p, G.first); p.vein.show(0, 2); p.S.mines[0].shafts.length = 1; run(p, 1); ok(!p.vein.now && !p.vein.due() && p.vein.hit(true) === 0, 'gold: gone with its shaft after a cash-in');
  const g = require('fs').readFileSync(__dirname + '/js/game.js', 'utf8'), at = JSON.parse('[' + g.match(/var VEIN = \[(.*?)\];/)[1].replace(/FACE ([+-]) (\d+)/g, (x, s, y) => 488 + +(s + y)) + ']');
  ok(at.length === require('./js/vein.js').SPOTS && at.every(q => q[0] < 550 && q[0] > 480 && q[1] > 40 && q[1] < 140), 'gold: a place for every spot, inside the rock');
  ok(/Tap the gold/.test(require('fs').readFileSync(__dirname + '/es.js', 'utf8')), 'gold: in Spanish too');
}

// the drawn pictures (../tycoon-icons.js), and the "+$" of one place that come close together
{
  const fs = require('fs'), T = require('../tycoon-icons.js'), g = fs.readFileSync(__dirname + '/js/game.js', 'utf8'), src = ['index.html', 'js/game.js', 'js/data.js', 'js/digview.js', 'js/jobs.js'].map(f => fs.readFileSync(__dirname + '/' + f, 'utf8')).join('\n');
  const used = [...new Set((src.match(/\p{Extended_Pictographic}/gu) || []).filter(e => !/[\u2190-\u21FF\u2714\u2716\u00A9\u00AE\u2122\u25B6]/.test(e)))];
  ok(used.length > 25 && used.every(e => T.has(e)), 'pictures: every one in the texts has a drawing, ' + used.filter(e => !T.has(e)).join(' '));
  ok(JSON.stringify(T.split('\u26A1 Go')) === JSON.stringify([['\u26A1', true], [' Go', false]]) && T.split('+$5 \u2192 6') === null, 'pictures: a text for the canvas is cut where they are, and one without is left alone');
  const m = g.match(/  var paid = \{\};\n  function payFloat[\s\S]*?\n  \}\n/)[0], floats = [];
  const pay = new Function('floats', 'money', 'floatText', m + 'return payFloat;')(floats, n => '$' + n, (x, y, txt, col, size) => floats.push({ txt, size, t: 0 }));
  pay('truck', 0, 0, 5, 24); floats[0].t = 0.4; pay('truck', 0, 0, 7, 32); pay('s1', 0, 0, 1, 22); ok(floats.length === 2 && floats[0].txt === '+$12' && floats[0].size === 32 && floats[0].t <= 0.1, 'pay: a second sale while the first is still there is added to it');
  floats[0].t = 0.8; pay('truck', 0, 0, 3, 24); ok(floats.length === 3 && floats[2].txt === '+$3', 'pay: once that one has risen, a new one'); floats.length = 0; pay('truck', 0, 0, 4, 24); ok(floats.length === 1 && floats[0].txt === '+$4', 'pay: nor to one that is gone');
  floats.length = 0; for (let i = 0; i < 7; i++) { pay('lvshaft2', 0, 0, 1, 24, n => '+' + n + ' LV', '#9dff6a'); floats[0].t = 0.2; } ok(floats.length === 1 && floats[0].txt === '+7 LV' && /payFloat\('lv' \+ e\.kind \+ \(e\.i \|\| 0\),[^;]*saysLv/.test(g), 'levels bought in a row at one button are added up in one line');
  // the banner of a new shaft lies in the rock beside the mine where there is room for it: it covered the very shaft it is about
  ok(/cine\(L\('New shaft'\)[^\n]*side: true/.test(g) && /var room = o\.side && !LAND \? oxTarget\(\) - EL - 24 : 0, side = room >= 300;/.test(g) && /#cine\.side #cineBox\{width:var\(--cw\)/.test(src), 'a new shaft\'s banner stands beside the mine');
}

// ---- with a mouse the texts say Click (js/click.js)
{
  const W = require('./js/click.js').words;
  ok(W('Tap the miner to dig. Every tap pays!') === 'Click the miner to dig. Every click pays!' && W('TAP!') === 'CLICK!' && W('Keep tapping. {n} taps') === 'Keep clicking. {n} clicks', 'click: English');
  ok(W('Tape measure, tapestry, captain') === 'Tape measure, tapestry, captain', 'click: only the word itself');
  ok(W('Toca al minero para cavar. ¡Cada toque paga!', 'es') === 'Haz clic en el minero para cavar. ¡Cada clic paga!' && W('Toca 30 mil veces', 'es') === 'Haz clic 30 mil veces' && W('Toca para activarlo', 'es') === 'Haz clic para activarlo' && W('¡Tócalo!', 'es') === '¡Haz clic!' && W('Tocar las nubes', 'es') === 'Tocar las nubes', 'click: Spanish');
  const src = require('fs').readFileSync(__dirname + '/es.js', 'utf8'), left = (src.match(/': '(?:[^'\\]|\\.)*'/g) || []).map(x => W(x.slice(4, -1), 'es')).filter(x => /(^|[^\wáéíóúñ])t([oó]ca|oque)/i.test(x) && x !== 'Tocar las nubes');
  ok(!left.length, 'click: no Spanish text still says toca: ' + left.join(' / '));
}

// ---- what is buried beside the mine (js/deep.js): the same finds every time, never two alike side by side
{
  global.window = { MLArt: { INK: '#000' } }; require('./js/deep.js'); const X = global.window.MLDeep; delete global.window;
  let same = 0, n = 0, all = 0; D.MINES.forEach(M => { ok(!!X.KINDS[M.id], 'deep: ' + M.id + ' has its own finds'); for (let y = 0; y < 14; y++) for (let x = -12; x < 12; x++) { const k = X.at(M.id, x, y); all++; if (k) { n++; if (k === X.at(M.id, x + 1, y) || k === X.at(M.id, x, y + 1)) same++; } } });
  ok(n / all > 0.5 && n / all < 0.8, 'deep: about two places in three hold something (' + (n / all).toFixed(2) + ')'); ok(same / n < 0.12, 'deep: hardly ever two alike side by side (' + (same / n).toFixed(2) + ')');
}

console.log(pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
