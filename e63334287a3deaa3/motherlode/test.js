// Idle Mine Tycoon economy tests. Run: node e63334287a3deaa3/motherlode/test.js   (no packages needed)
'use strict';
const T = require('../tycoon.js');
const D = require('./js/data.js');
const MLCore = require('./js/core.js');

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
  ok(near(c.buildCost(0), D.SHAFT.unlock0) && !c.build(0), 'shaft 2 costs unlock0 and needs the cash');
  c.S.cash = c.buildCost(0); ok(c.build(0) && M.shafts.length === 2 && c.S.cash === 0, 'building a shaft charges and adds it');
  ok(near(c.buildCost(0), D.SHAFT.unlock0 * D.SHAFT.unlockG), 'the next shaft costs unlockG times more');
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
  const pa = p.offline(now); ok(near(pa.sec, 6 * 3600) && pa.cap === 6 * 3600 && near(pa.cash, p.idleRate() * 6 * 3600, 1e-6), 'Idle Pro: 100% for up to 6 hours');
  const ar = fresh(); ar.setPerks({ auto: true }); ar.S.lastSeen = now - 3600e3; ok(ar.offline(now).cash > 0, 'Auto-Run earns while away without managers');
}

// ---- prestige (Stars)
{
  const c = fresh();
  ok(!c.canPrestige() && c.prestige() === 0, 'no Stars before enough has been earned');
  c.S.runEarn = c.S.starEarn = 4e6; c.S.cash = 5e5; c.S.mines[0].shafts[0].L = 50; c.S.troph.tap100 = 1; c.addBoost('x', 2, 60);
  const want = MLCore.starsAt(4e6), m0 = c.saleMult();
  ok(c.starsFor() === want && want === 4, '$4M earned is worth 4 Stars');
  ok(c.prestige() === 4 && c.S.stars === 4 && c.S.cash === 0 && c.S.mines[0].shafts[0].L === 1 && c.S.runEarn === 0 && c.S.starEarn === 4e6, 'cashing in resets the mines and keeps the Stars');
  ok(c.S.troph.tap100 && c.S.boosts.length === 1, 'trophies and boosts survive');
  ok(near(c.saleMult(), m0 * (1 + 0.1 * 4)), 'each Star adds 10% to every sale');
  // Stars are counted from everything the mines ever earned, so only growing the company earns more
  ok(MLCore.starsAt(1e5) === 0 && MLCore.starsAt(5.8e6) === 5 && MLCore.starsAt(1.3e9) === 15 && MLCore.starsAt(1e25) === 990, 'the Star curve: none before $100K, 5 at $5.8M, 15 at $1.3B, 990 at $10ad');
  ok([1, 5, 40, 990, 12345].every(n => MLCore.starsAt(MLCore.earnFor(n) * (1 + 1e-6)) === n && MLCore.starsAt(MLCore.earnFor(n) * (1 - 1e-6)) === n - 1), 'earnFor is the earnings at which Star n arrives');
  ok(c.starsFor() === 0 && !c.canPrestige() && c.prestige() === 0, 'straight after cashing in there is nothing more to collect');
  c.S.runEarn = 4e6; c.S.starEarn = 8e6; ok(c.starsFor() === MLCore.starsAt(8e6) - 4 && c.starsFor() < 4, 'a second run the same size is worth far fewer Stars');
  const ns = c.nextStar(); ok(ns.at > c.S.starEarn && ns.p >= 0 && ns.p < 1 && near(ns.left, ns.at - c.S.starEarn), 'nextStar says how far the next Star is');
  c.S.starEarn = 1e12; const gm = c.starGainMult(); ok(near(gm, (1 + 0.1 * MLCore.starsAt(1e12)) / 1.4) && c.starReady(), 'starGainMult is what cashing in multiplies income by; over x' + D.STAR_READY + ' the game says it is time');
  // old saves: the Stars they hold are kept, and new ones come from growing past what those Stars are worth
  const o1 = MLCore.create({ v: 2, stars: 20, runEarn: 0 }); ok(o1.S.stars === 20 && o1.starsFor() === 0 && near(o1.S.starEarn, MLCore.earnFor(20)), 'an old save keeps its Stars');
  const o2 = MLCore.create({ v: 2, stars: 0, runEarn: 2e9 }); ok(o2.S.starEarn === 2e9 && o2.starsFor() === MLCore.starsAt(2e9) && o2.canPrestige(), 'an old save\'s run still counts toward its first Stars');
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
  const c = fresh(); c.S.cash = 1e9; c.hire(0, 'shaft', 0); c.buyHelp('fore', 0); c.S.cash = 1000;
  let ev = 0; c.on(e => { if (e.k === 'foreman') ev++; });
  run(c, 5); ok(ev > 0 && c.S.stats.foreBuys > 0, 'the Foreman buys upgrades by himself');
  ok(c.S.cash >= 0, 'never below zero');
  const h = fresh(); h.S.cash = 1e9; h.buyHelp('fore', 0); const up = D.YARD.C0;   // the minecart is the slowest part of a new mine
  h.S.cash = up * 1.6; run(h, 5);
  ok(h.S.stats.foreBuys === 0 && h.S.cash === up * 1.6, '"Spend half": a $' + up + ' upgrade with $' + up * 1.6 + ' waits (it would take more than half)');
  h.S.cash = up * 2.2; run(h, 5); ok(h.S.stats.foreBuys >= 1 && h.S.cash >= up * 1.1 - 1e-9, '…and buys once it is half or less');
  const a = fresh(); a.S.cash = 1e9; a.buyHelp('fore', 0); a.setForeman({ mode: 'all' }); a.S.cash = up; run(a, 5); ok(a.S.stats.foreBuys === 1 && a.S.cash < 1e-9, '"Spend all" uses everything');
  const sv = fresh(); sv.S.cash = 1e9; sv.buyHelp('fore', 0); sv.setForeman({ mode: 'save' }); sv.S.cash = sv.buildCost(0) + 3; run(sv, 5);
  ok(sv.S.stats.foreBuys === 0 && sv.S.cash >= sv.buildCost(0), '"Save for a shaft" keeps the next shaft\'s price');
  const off = fresh(); off.S.cash = 1e9; off.buyHelp('fore', 0); off.setForeman({ on: false }); run(off, 10); ok(off.S.stats.foreBuys === 0, 'switched off, the Foreman buys nothing');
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
  const p = fresh(); p.S.cash = 1e12; p.buyHelp('fore', 0); p.buyHelp('brk', 0); p.hire(0, 'lift'); p.S.runEarn = p.S.starEarn = 4e6; p.prestige();
  ok(p.S.fore.L === 1 && p.S.mines[0].brk === 0 && !p.S.mines[0].lift.boss, 'cashing in keeps the company\'s Foreman, Supervisor and Planner, and resets each mine\'s managers and break room');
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
  ok(ev.s2m0 < 240 && ev.s2m0 > 90, 'shaft 2 between 1.5 and 4 minutes');
  ok(ev.s6m0 > 20 * 60, 'shaft 6 takes more than 20 minutes');
  const gaps = [ev.s3m0 - ev.s2m0, ev.s4m0 - ev.s3m0, ev.s5m0 - ev.s4m0, ev.s6m0 - ev.s5m0];
  // shafts 2 to 5 come before Ruby Ridge; once it opens its money makes Sunny Hollow's last shafts cheap, so shaft 6 is not held to the trend
  ok(gaps.slice(0, 3).every((g, k) => k === 0 || g >= gaps[k - 1] * 0.95) && gaps[2] > gaps[0] * 2 && gaps[3] > gaps[0], 'new shafts come further apart as you go (gaps ' + gaps.map(g => (g / 60).toFixed(1) + 'm').join(', ') + ')');
  const company = ['fore', 'sup'].map(ty => helpers.filter(h => h[1].indexOf(ty + ' ') === 0).map(h => h[0]));
  // goal rewards and opening Ruby Ridge make some levels come close together, so this checks the trend: the later gaps
  // are on average longer than the first one
  const gapsOf = ts => ts.slice(1).map((x, k) => x - ts[k]);
  ok(company.every(ts => { const g = gapsOf(ts); const later = g.slice(1); return ts.length >= 4 && later.reduce((a, b) => a + b, 0) / later.length > g[0]; }),
    'Foreman and Supervisor levels come further apart (gaps ' + company.map(ts => gapsOf(ts).map(g => (g / 60).toFixed(1)).join('/') + ' min').join('; ') + ')');
  ok(helpers.length >= 4 && helpers[0][0] > 120, 'helpers are bought, never free, and the first one takes a few minutes to afford (' + f(helpers[0] && helpers[0][0]) + ')');
}

// ---- hired hands: a cap from play, one more slot per Extra Hands pass, old saves keep theirs; Mega Profits
{
  const c = fresh(); c.S.cash = 1e12;
  const r0 = c.rate(0, 0), cost0 = c.handCost(0, 0);
  ok(near(cost0, D.HANDS.c0) && c.handMax() === D.HANDS.max, 'the first hand costs $' + D.HANDS.c0 + ' and a shaft can hire ' + D.HANDS.max);
  ok(c.hireHand(0, 0) && near(c.rate(0, 0), r0 * (1 + D.HANDS.bonus)), 'a hired hand adds ' + D.HANDS.bonus * 100 + '% to the shaft');
  ok(near(c.handCost(0, 0), D.HANDS.c0 * D.HANDS.g), 'each hand costs more than the last');
  ok(c.hireHand(0, 0) && !c.hireHand(0, 0) && c.S.mines[0].shafts[0].x === D.HANDS.max, 'no more than the cap from play');
  c.setPerks({ crew1: true }); ok(c.handMax() === D.HANDS.max + 1 && c.hireHand(0, 0) && !c.hireHand(0, 0), 'Extra Hands I adds one more slot');
  c.setPerks({ crew1: true, crew2: true, crew3: true }); ok(c.handMax() === D.HANDS.max + 3, 'all three passes: three more');
  c.setPerks({}); ok(c.S.mines[0].shafts[0].x === D.HANDS.max + 1 && !c.hireHand(0, 0), 'losing a pass keeps the hands already hired, but no more can be hired');
  const sv = MLCore.create(JSON.parse(JSON.stringify(c.save()))); ok(sv.S.mines[0].shafts[0].x === D.HANDS.max + 1, 'hands are saved, even past the cap');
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
  ok(total > MLCore.starsAt(1e35) && total < MLCore.starsAt(1e52), 'the whole list costs more Stars than reaching the last mine gives, and less than finishing it (' + total + ')');
}

// ---- the deep mines, and who earns what
{
  ok(D.MINES.length === 6 && D.MINES.every((M, m) => m === 0 || (M.mult > D.MINES[m - 1].mult * 1000 && M.cost > D.MINES[m - 1].cost * 1000)), 'six mines, each at least x1,000 the one before');
  ok(D.MINES.every(M => M.ores.length === M.shafts && M.ores.every(o => D.ORES[o]) && M.pal && M.pal.rock.length === 4), 'every mine has an ore for each shaft and its own colours');
  ok(D.MINES.slice(3).every((M, k) => M.mult / D.MINES[k + 2].mult >= 1e6 && M.unlockG > D.SHAFT.unlockG), 'the deep mines step x1M or more, and their shafts get dearer faster');
  const c = fresh(); c.S.cash = 1e300; [1, 2, 3].forEach(m => c.openMine(m));
  const M3 = D.MINES[3]; c.S.cash = 1e300;
  ok(near(c.buildCost(3), M3.mult * D.SHAFT.unlock0) && (c.build(3), near(c.buildCost(3), M3.mult * D.SHAFT.unlock0 * M3.unlockG)), 'Cinder Gorge shafts step by its own unlockG');
  ok(near(c.buildCost(0), D.SHAFT.unlock0) && (c.build(0), near(c.buildCost(0), D.SHAFT.unlock0 * D.SHAFT.unlockG)), 'the first mines keep the old shaft prices');
  ok(!c.openMine(5) && c.openMine(4) && c.openMine(5) && c.count('mines') === 6, 'mines open in order, all the way down');
  // shares: a shaft's share of its mine, and each mine's share of the company
  const s = fresh(); managed(s, [10, 10], 30, 30);
  ok(near(s.shaftShare(0, 0) + s.shaftShare(0, 1), 1) && near(s.shaftShare(0, 1) / s.shaftShare(0, 0), D.SHAFT.PG) && s.shaftShare(0, 5) === 0 && s.shaftShare(4, 0) === 0, 'shaftShare: a deeper shaft at the same level earns 8 times the share');
  const sh0 = s.mineShares(); ok(sh0.length === 6 && near(sh0[0], 1) && sh0[1] === 0, 'with one mine open it earns everything');
  s.S.cash = 1e300; s.openMine(1); crew(s, 1); s.S.cash = 0; const sh = s.mineShares();
  ok(near(sh[0] + sh[1], 1) && sh[1] > 0 && sh[1] < 1, 'mineShares add up to 1');
  s.S.mines[1].shafts[0].L = 30; s.S.mines[1].lift.L = 20; s.S.mines[1].yard.L = 20; ok(s.mineShares()[1] > 0.9, 'a new mine at a modest level earns over 90% of the money');
}

// ---- the long game: a bot plays six 20-minute runs (stretched by 1 / SHAFT.P0, the pace: at 0.85 a run is 23.5 min), cashing in after each and spending its Stars on powers.
// Every run must go clearly further than the one before, each new mine must take over the income, and the deep
// mines must arrive one at a time instead of all at once.
{
  let seed = 4242; const rng = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const c = MLCore.create(null, { random: rng }), S = c.S; let t = 0, runStart = 0, run = 1;
  const RUN = 1200 / D.SHAFT.P0, MIN = 60 / D.SHAFT.P0;    // a run, and "a minute", at the game's pace
  const opened = {}, took = {}, runs = [];
  c.on(e => { if (e.k === 'mine') { opened[run + ':' + e.m] = t - runStart; if (took[e.m] == null) took[e.m] = { run, at: t }; } });
  let tapT = 0, dT = 0;
  while (run <= 6) {
    if (tapT >= 0.25) {
      tapT = 0; const M = S.mines[S.cur], m = S.cur;
      if (!c.yardAuto(m) && M.yard.ph === 'idle' && M.yard.pile > 0) c.tapYard(m);
      else if (!c.liftAuto(m) && M.lift.ph === 'idle' && M.lift.cargo === 0 && M.shafts.some(s => s.bin > 0)) c.tapLift(m);
      else { const i = M.shafts.findIndex(s => !s.mgr); if (i >= 0) c.tapShaft(m, i); }
    }
    c.step(c.STEP); t += c.STEP; tapT += c.STEP; dT += c.STEP;
    if (dT >= 0.5) {
      dT = 0;
      S.mines.forEach((M, m) => c.slackers(m).forEach(x => c.wake(m, x.kind, x.i)));
      for (let m = 1; m < S.mines.length; m++) if (!S.mines[m].open && c.openMine(m)) break;
      ['fore', 'sup', 'plan'].forEach(type => { const h = c.helpCost(type, 0); if (h && h <= S.cash / 3) c.buyHelp(type, 0); });
      S.mines.forEach((M, m) => {
        if (!M.open) return;
        M.shafts.forEach((s, i) => { if (!s.mgr) c.hire(m, 'shaft', i); });
        if (M.shafts[0].mgr) { c.hire(m, 'lift'); if (M.lift.boss) c.hire(m, 'yard'); }
        c.build(m);
        for (let k = 0; k < 20; k++) {
          const f = c.flow(m, true); const opts = f.neck === 'shafts' ? M.shafts.map((s, i) => ['shaft', i]) : [[f.neck, 0]];
          let best = null, bc = Infinity; opts.forEach(o => { const inf = c.upInfo(m, o[0], o[1], 1); if (inf && inf.cost < bc) { bc = inf.cost; best = o; } });
          if (!best || !c.buyUp(m, best[0], best[1], 1)) break;
        }
      });
      for (const m in took) if (took[m].share == null && t - took[m].at >= 5 * MIN) took[m].share = c.mineShares()[m];
    }
    if (t - runStart >= RUN) {
      const sh = c.mineShares(), top = S.mines.reduce((a, M, m) => (M.open ? m : a), 0);
      runs.push({ earn: S.runEarn, gain: c.starGainMult(), ready: c.starReady(), mines: top + 1, topShare: sh[top], shafts: S.mines.map(M => M.shafts.length) });
      c.prestige(); run++; runStart = t;
      let more = true; while (more) { more = false; let best = null, bc = Infinity; for (const id in D.POWERS) { const pc = c.powerCost(id); if (pc && pc < bc) { bc = pc; best = id; } } if (best && c.starsLeft() >= bc) { c.buyPower(best); more = true; } }
    }
  }
  console.log('long game: ' + runs.map((r, k) => 'run ' + (k + 1) + ' ' + T.money(r.earn) + ' (x' + r.gain.toFixed(1) + ', ' + r.mines + ' mines, newest earns ' + Math.round(r.topShare * 100) + '%)').join('; '));
  console.log('long game: mines first opened ' + Object.keys(took).map(m => D.MINES[m].name + ' run ' + took[m].run + (took[m].share != null ? ' (' + Math.round(took[m].share * 100) + '% of income 5 min later)' : '')).join(', ') + '; Ruby Ridge after ' + [2, 3, 4].map(r => Math.round(opened[r + ':1']) + ' s').join(', '));
  ok(runs[0].earn > 5e7 && runs[0].gain >= 1.8 && runs[0].ready, 'a first 20-minute run is worth about x2 income, and the game says so');
  ok(runs.every((r, k) => k === 0 || r.earn > runs[k - 1].earn * 100), 'every run earns over 100 times the one before');
  ok(runs.every(r => r.gain >= 1.5 && r.gain < 8), 'each cash-in multiplies income by 1.5 to 8: a clear step, never a leap to the end');
  ok(opened['2:1'] < RUN && opened['3:1'] < opened['2:1'] / 2 && opened['4:1'] < opened['3:1'] / 2 && opened['4:1'] < MIN, 'Ruby Ridge comes at least twice as fast each run, and inside a minute by run 4');
  ok(runs.every((r, k) => k === 0 || r.mines >= runs[k - 1].mines) && runs.every((r, k) => k === 0 || r.mines <= runs[k - 1].mines + 1), 'at most one new mine per run');
  ok(took[3] && took[3].run >= 4 && took[3].run <= 6 && !took[5], 'Cinder Gorge opens around run 5; Prism Deep is still far off after six');
  ok([1, 2, 3].every(m => took[m] && took[m].share > (m === 1 ? 0.5 : 0.75)), 'five minutes after it opens, a new mine already earns most of the money (over three quarters from Frostfang on)');
  ok(runs.slice(1).every(r => r.topShare > 0.55) && runs.slice(2).every(r => r.topShare > 0.8) && runs[5].topShare > 0.95, 'by the end of a run the newest mine earns nearly all of it: the mines before are small change');
}

console.log(pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
