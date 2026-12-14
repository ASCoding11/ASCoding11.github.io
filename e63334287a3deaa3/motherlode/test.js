// Motherlode economy tests. Run: node e63334287a3deaa3/motherlode/test.js   (no packages needed)
'use strict';
const T = require('../tycoon.js');
const D = require('./js/data.js');
const MLCore = require('./js/core.js');

let pass = 0, fail = 0;
function ok(cond, name) { if (cond) pass++; else { fail++; console.log('FAIL', name); } }
function near(a, b, tol) { return Math.abs(a - b) <= (tol || 1e-9) * Math.max(1, Math.abs(a), Math.abs(b)); }
const fresh = () => MLCore.create(null);
const run = (c, sec) => { const n = Math.round(sec / c.STEP); for (let i = 0; i < n; i++) c.step(c.STEP); };
function managed(c, levels, lift, yard) {      // mine 0 with these shafts, each with a manager
  const M = c.S.mines[0]; M.shafts = [];
  levels.forEach(L => { const s = MLCore.fresh().mines[0].shafts[0]; s.L = L; s.mgr = true; M.shafts.push(s); });
  M.lift.L = lift || 1; M.yard.L = yard || 1;
  return M;
}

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
  ok(near(c.rateAt(0, 0, 9), 9) && near(c.rateAt(0, 0, 10), 20) && near(c.rateAt(0, 0, 25), 100), 'output is level x 2^milestones (10 and 25 double)');
  ok(near(c.rateAt(0, 1, 1), D.SHAFT.PG) && near(c.rateAt(1, 0, 1), D.MINES[1].mult), 'deeper shafts and later mines are worth more');
  ok(c.miners(1) === 1 && c.miners(10) === 2 && c.miners(200) === 6 && c.workers(25) === 3, 'miners and workers join at their levels');
  const L0 = c.S.mines[0].lift.L; c.buyUp(0, 'lift', 0, 1); c.buyUp(0, 'yard', 0, 1);
  ok(c.S.mines[0].lift.L === L0 + 1 && c.S.mines[0].yard.L === 2, 'lift and warehouse level up');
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
  ok(d.hire(0, 'lift') && d.hire(0, 'yard') && d.S.stats.hired === 3, 'lift and warehouse bosses');
  const cap0 = d.liftCap(0); d.S.mines[0].lift.boss = false; ok(near(cap0, d.liftCap(0) * D.BOSS.mult), 'a lift boss adds 50% load'); d.S.mines[0].lift.boss = true;
  ok(d.ability(0, 'shaft', 0) && d.S.mines[0].shafts[0].ab === D.ABILITY.sec, 'a power runs');
  ok(!d.ability(0, 'shaft', 0), 'a power rests before it can run again');
  run(d, D.ABILITY.sec + D.ABILITY.cd + 0.2);
  ok(d.ability(0, 'shaft', 0), 'the power is ready again after its rest');
  ok(!fresh().ability(0, 'shaft', 0), 'no power without a manager');
}

// ---- taps, nuggets and the first sale
{
  const c = fresh(); let sale = null, nug = 0;
  c.on(e => { if (e.k === 'sale' && sale == null) sale = t; if (e.k === 'nugget') nug++; });
  let t = 0;
  run(c, 5); ok(c.S.mines[0].shafts[0].ph === 'idle' && c.S.stats.mined === 0, 'an unmanaged shaft waits for a tap');
  const got = c.tapShaft(0, 0);
  ok(got >= 1 && c.S.cash >= 1, 'a tap chips a nugget of at least $1 straight away');
  for (t = 0; t < 4 && sale == null; t += c.STEP) c.step(c.STEP);
  ok(sale != null && sale < 3, 'the first crate is sold less than 3 s after the first tap (' + (sale && sale.toFixed(2)) + ' s)');
  const d = fresh(); let n = 0; for (let k = 0; k < 30; k++) if (d.tapShaft(0, 0) > 0) n++;
  ok(n <= D.SHAFT.nuggetPerSec, 'nuggets are limited to 8 a second (' + n + ' from 30 quick taps)');
  const e = fresh(); e.tapLift(0); e.tapYard(0);
  ok(e.S.mines[0].lift.burst > 0 && e.S.mines[0].yard.burst > 0, 'tapping the lift or the warehouse hurries it');
}

// ---- ore is conserved, and the slowest part is found
{
  const c = fresh(); managed(c, [30, 20, 12], 8, 6);
  run(c, 300);
  const S = c.S, inv = c.inventory();
  ok(S.stats.mined > 0 && near(S.stats.mined, inv + S.stats.sold, 1e-9), 'every dollar mined is in a crate, the cage, the pile, a worker\'s arms or sold');
  ok(c.flow(0, true).neck === 'lift' || c.flow(0, true).neck === 'yard', 'big shafts with a level-8 lift: the lift or warehouse is the bottleneck');
  const d = fresh(); managed(d, [1], 60, 60); ok(d.flow(0, true).neck === 'shafts', 'a small shaft with a big lift and warehouse: the shafts are the bottleneck');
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
  run(c, 30); ok(c.S.stats.sold > 0, 'a managed shaft sells without taps');
  c.S.cash = D.MINES[1].cost; ok(c.openMine(1) && c.S.mines[1].open && c.S.cur === 1, 'opening the second mine');
  ok(!c.openMine(2), 'the third mine needs the cash');
  c.S.cash = 1e6; c.hire(1, 'shaft', 0);
  const sold = c.S.stats.sold; run(c, 20); ok(c.S.stats.sold > sold, 'both mines sell while one is on screen');
  ok(c.view(0) && c.S.cur === 0 && !c.view(2), 'switching the view to an open mine only');
}

// ---- away earnings
{
  const now = 1.8e12;
  const c = fresh(); c.S.cash = 1e9; c.hire(0, 'shaft', 0); c.S.cash = 0; c.S.lastSeen = now - 3600e3;
  const r = c.idleRate(), a = c.offline(now);
  ok(near(a.sec, 3600) && near(a.cash, r * 3600 * 0.5, 1e-6) && near(c.S.cash, a.cash), 'an hour away pays half the managed rate');
  ok(c.offline(now).cash === 0, 'away earnings are paid once');
  c.S.lastSeen = now - 100 * 3600e3; ok(near(c.offline(now).sec, 24 * 3600), 'capped at 24 hours');
  c.S.lastSeen = now + 3600e3; ok(c.offline(now).cash === 0, 'a clock set back pays nothing');
  c.S.lastSeen = now - 30e3; ok(c.offline(now).cash === 0, 'under a minute pays nothing');
  const u = fresh(); u.S.lastSeen = now - 3600e3; ok(u.offline(now).cash === 0, 'without a manager nothing is dug while away');
  const p = fresh(); p.setPerks({ offline: true }); p.S.cash = 1e9; p.hire(0, 'shaft', 0); p.S.lastSeen = now - 100 * 3600e3;
  const pa = p.offline(now); ok(near(pa.sec, 48 * 3600) && near(pa.cash, p.idleRate() * 48 * 3600, 1e-6), 'Idle Pro: 100% for up to 48 hours');
}

// ---- prestige (Stars)
{
  const c = fresh();
  ok(!c.canPrestige() && c.prestige() === 0, 'no Stars before enough has been earned');
  c.S.runEarn = 4e6; c.S.cash = 5e5; c.S.mines[0].shafts[0].L = 50; c.S.troph.tap100 = 1; c.addBoost('x', 2, 60);
  const want = T.prestige(4e6, D.STAR.unit), m0 = c.saleMult();
  ok(c.starsFor() === want && want === 20, '$4M earned is worth 20 Stars');
  ok(c.prestige() === 20 && c.S.stars === 20 && c.S.cash === 0 && c.S.mines[0].shafts[0].L === 1 && c.S.runEarn === 0, 'cashing in resets the mines and keeps the Stars');
  ok(c.S.troph.tap100 && c.S.boosts.length === 1, 'trophies and boosts survive');
  ok(near(c.saleMult(), m0 * (1 + 0.1 * 20)), 'each Star adds 10% to every sale');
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
  ok(near(d.inventory(), c.inventory(), 1e-9), 'ore in the mine comes back (loads in workers\' arms go back on the pile)');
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

// ---- shop hooks
{
  const c = fresh(); c.S.cash = 1e9; c.hire(0, 'shaft', 0); c.S.cash = 0;
  ok(['setPerks', 'addBoost', 'cashFor', 'grant', 'skipTime', 'redeem'].every(k => typeof c[k] === 'function') && Array.isArray(c.redeemed), 'the core has every hook the shop uses');
  const m = c.saleMult(); c.setPerks({ x2: true }); ok(near(c.saleMult(), m * 2), '2x Profits doubles every sale');
  c.setPerks({}); ok(near(c.saleMult(), m), 'perks switch off again (they are never saved)');
  const u = fresh(); u.setPerks({ auto: true }); run(u, 10); ok(u.S.stats.mined > 0, 'Auto-Run digs without a manager or taps');
  const cc = fresh().crateCap(0, 0), sc = fresh(); sc.setPerks({ storage: true }); ok(near(sc.crateCap(0, 0), cc * 2) && near(sc.pileCap(0), fresh().pileCap(0) * 2), 'Deep Bins doubles crates and the pile');
  const lc = fresh().liftCap(0), lf = fresh(); lf.setPerks({ lift: true }); ok(near(lf.liftCap(0), lc * 2), 'Express Lift doubles the cage');
  const sp = fresh(); sp.setPerks({ speed: true }); ok(near(sp.liftSpd(0), fresh().liftSpd(0) * 1.5), 'Faster Crews: 50% faster');
  const b = fresh(); const b0 = b.saleMult(); b.addBoost('paid2x', 2, 60); ok(near(b.saleMult(), b0 * 2), 'a 2x boost doubles sales');
  b.addBoost('paid2x', 2, 60); ok(b.S.boosts.length === 1 && near(b.S.boosts[0].t, 120), 'buying the same boost again adds time');
  run(b, 121); ok(b.S.boosts.length === 0 && near(b.saleMult(), b0), 'a boost runs out');
  ok(near(c.cashFor(60), c.fullRate() * 60), 'cashFor is the full chain\'s rate times the seconds');
  ok(fresh().cashFor(900) >= 900, 'cashFor never gives less than $1 a second');
  const g = fresh(); g.grant(500, 'Cash Crate'); ok(g.S.cash === 500 && g.S.runEarn === 0 && g.starsFor() === 0, 'granted cash is not counted toward Stars');
  const sk = fresh(); sk.S.cash = 1e9; sk.hire(0, 'shaft', 0); sk.S.cash = 0; const want = sk.idleRate() * 3600;
  ok(near(sk.skipTime(3600), want) && near(sk.S.cash, want), 'skipTime pays the managed rate for the time');
  const r = fresh(); let calls = 0;
  ok(r.redeem('a', () => calls++) && !r.redeem('a', () => calls++) && calls === 1, 'a purchase is applied once');
  for (let k = 0; k < 250; k++) r.redeem('id' + k);
  ok(r.redeemed.length === 200 && r.redeemed[199] === 'id249', 'the last 200 redeemed ids are kept');
}

// ---- pacing: a player who taps the shaft 3 times a second and buys sensibly
{
  const c = fresh(), S = c.S, ev = {}; let t = 0, firstTap = null;
  const mark = k => { if (ev[k] == null) ev[k] = t; };
  c.on(e => { if (e.k === 'sale') mark('sale'); if (e.k === 'up') mark('up'); if (e.k === 'hire' && e.kind === 'shaft') mark('mgr'); if (e.k === 'build') mark('s' + (e.i + 1) + 'm' + e.m); if (e.k === 'mine') mark('mine' + e.m); });
  let tapT = 1 / 3, dT = 0;
  while (t < 2 * 3600) {
    if (tapT >= 1 / 3) { tapT = 0; const M = S.mines[0], i = M.shafts.findIndex(s => !s.mgr); if (i >= 0) { c.tapShaft(0, i); if (firstTap == null) firstTap = t; } }
    c.step(c.STEP); t += c.STEP; tapT += c.STEP; dT += c.STEP;
    if (dT >= 0.5) {
      dT = 0;
      for (let m = 1; m < S.mines.length; m++) if (!S.mines[m].open && c.openMine(m)) break;
      S.mines.forEach((M, m) => {
        if (!M.open) return;
        M.shafts.forEach((s, i) => { if (!s.mgr) c.hire(m, 'shaft', i); else c.ability(m, 'shaft', i); });
        c.build(m);
        for (let k = 0; k < 20; k++) {
          const f = c.flow(m, true); const opts = f.neck === 'shafts' ? M.shafts.map((s, i) => ['shaft', i]) : [[f.neck, 0]];
          let best = null, bc = Infinity; opts.forEach(o => { const inf = c.upInfo(m, o[0], o[1], 1); if (inf && inf.cost < bc) { bc = inf.cost; best = o; } });
          if (!best || !c.buyUp(m, best[0], best[1], 1)) break;
        }
        if (M.shafts.length >= 3) { c.hire(m, 'lift'); c.hire(m, 'yard'); }
      });
    }
  }
  const f = x => (x == null ? 'never' : x.toFixed(1) + ' s');
  console.log('pacing: first sale ' + f(ev.sale - firstTap) + ' after the first tap, first upgrade ' + f(ev.up) + ', first manager ' + f(ev.mgr) +
    ', shaft 2 ' + f(ev.s2m0) + ', 3 ' + f(ev.s3m0) + ', 4 ' + f(ev.s4m0) + ', 5 ' + f(ev.s5m0) + ', 6 ' + f(ev.s6m0) + ', 8 ' + f(ev.s8m0) + ', Ruby Ridge ' + f(ev.mine1) + ', Frostfang ' + f(ev.mine2));
  ok(ev.sale - firstTap < 3, 'first crate sold under 3 s after the first tap');
  ok(ev.up < 10, 'first upgrade under 10 s');
  ok(ev.mgr < 90, 'first manager under 90 s');
  ok(ev.s2m0 < 180 && ev.s2m0 > 60, 'shaft 2 between 1 and 3 minutes');
  ok(ev.s6m0 > 20 * 60, 'shaft 6 takes more than 20 minutes');
  const gaps = [ev.s3m0 - ev.s2m0, ev.s4m0 - ev.s3m0, ev.s5m0 - ev.s4m0];
  ok(gaps[0] > ev.s2m0 && gaps[2] > gaps[0], 'each new shaft takes longer than the one before (it slows down)');
}

console.log(pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
