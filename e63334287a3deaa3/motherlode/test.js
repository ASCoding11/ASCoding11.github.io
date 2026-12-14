// Motherlode economy tests. Run: node e63334287a3deaa3/motherlode/test.js   (no packages needed)
'use strict';
const MLCore = require('./js/core.js');
const D = require('./js/data.js');
const T = require('../tycoon.js');

let pass = 0, fail = 0;
function ok(cond, name) { if (cond) pass++; else { fail++; console.log('FAIL', name); } }
function near(a, b, tol) { return Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b)); }
function sum(a) { return a.reduce((x, y) => x + y, 0); }
const NOW = 1.7e12;
function fresh() { return MLCore.create(null, NOW); }
function run(core, seconds) { const n = Math.round(seconds / core.STEP); for (let i = 0; i < n; i++) core.step(); }
// a mine with shafts open at given levels, everything managed
function build(core, m, levels, lift, yard) {
  const M = core.S.mines[m]; M.open = true; M.shafts = [];
  levels.forEach(L => M.shafts.push({ L, bin: 0, acc: 0, ph: 'idle', t: 0, run: 0 }));
  M.lift.L = lift; M.yard.L = yard;
  levels.forEach((_, i) => { M.mgrs['s' + i] = 'foreman'; });
  M.mgrs.lift = 'operator'; M.mgrs.yard = 'yardboss';
  return M;
}
function inventory(S) {
  let t = 0;
  S.mines.forEach(M => {
    M.shafts.forEach(s => { t += s.bin + s.acc; });
    t += sum(M.lift.cargo) + sum(M.surf) + sum(M.bars) + sum(M.yard.carry) + sum(M.yard.carryBars);
    M.racks.forEach(b => { t += sum(b.a); });
  });
  return t;
}

// ---- costs and bulk buying ----
{
  const c = fresh(), M = c.S.mines[0];
  const i1 = c.upInfo(0, 'shaft', 0, 1);
  ok(i1.n === 1 && near(i1.cost, 8 * 1 * 1.2, 1e-9), 'shaft 1 level 2 costs c0 = 8 * value * P0');
  M.cash = 1e6;
  const i10 = c.upInfo(0, 'shaft', 0, 10);
  ok(i10.n === 10 && near(i10.cost, T.bulk(9.6, D.SHAFT.g, 1, 10), 1e-9), 'x10 costs the sum of ten levels');
  const before = M.cash;
  ok(c.buy(0, 'shaft', 0, 10) && M.shafts[0].L === 11 && near(before - M.cash, i10.cost, 1e-9), 'buying x10 adds 10 levels and takes the exact price');
  const nx = c.upInfo(0, 'shaft', 0, 'next');
  ok(nx.n === 25 - 11, '"next" goes to the next milestone (25)');
  M.cash = 5000;
  const mx = c.upInfo(0, 'lift', 0, 'max');
  ok(mx.n > 0 && mx.cost <= 5000 && T.bulk(D.LIFT.c0, D.LIFT.g, 1, mx.n + 1) > 5000, 'max buys the most levels you can afford, no more');
  M.cash = 0;
  ok(!c.upInfo(0, 'yard', 0, 1).can && !c.buy(0, 'yard', 0, 1), 'cannot buy with no cash');
  ok(c.upInfo(0, 'shaft', 0, 100).n === 100, 'x100 shows 100 levels even if unaffordable');
  // milestones double output and give RP
  const c2 = fresh(), M2 = c2.S.mines[0]; M2.cash = 1e9;
  const r9 = c2.upInfo(0, 'shaft', 0, 1).cur; M2.shafts[0].L = 9;
  const a = c2.upInfo(0, 'shaft', 0, 1); const rp = c2.S.rp;
  c2.buy(0, 'shaft', 0, 1);
  ok(near(a.next / a.cur, D.SHAFT.h * 2, 1e-9), 'crossing level 10 doubles the rate (times one level of growth)');
  ok(c2.S.rp === rp + 1, 'a milestone gives a Research Point');
  ok(c2.upInfo(0, 'shaft', 0, 1).workers === 2, 'a second miner joins at level 5+');
  ok(r9 > 0, 'rates are positive');
}

// ---- manual play: nothing moves without a tap or manager ----
{
  const c = fresh(), M = c.S.mines[0];
  run(c, 10);
  ok(M.shafts[0].bin === 0 && M.shafts[0].ph === 'idle', 'an unmanaged shaft waits for a tap');
  ok(c.tap(0, 'shaft', 0), 'tap starts a cycle');
  ok(!c.tap(0, 'shaft', 0), 'a second tap while it runs does nothing');
  run(c, c.shaftCycle() + 0.2);
  ok(M.shafts[0].bin > 0 && M.shafts[0].ph === 'idle', 'one cycle fills the bin and stops');
  ok(!c.tap(0, 'yard'), 'warehouse tap does nothing with an empty pile');
  ok(c.tap(0, 'lift'), 'lift tap works when a bin has ore');
  run(c, 20);
  ok(M.shafts[0].bin === 0 && sum(M.surf) > 0, 'the lift brought the ore up');
  ok(c.tap(0, 'yard'), 'warehouse tap works with ore on the pile');
  run(c, c.yardTrip() + 0.2);
  ok(M.cash > 0 && c.S.stats.sold > 0, 'the warehouse sold it for cash');
  run(c, 1);
  ok(c.S.goal >= 3, 'the first goals (dig, lift, sell) complete in order');
}

// ---- ore conservation: everything mined is somewhere or sold ----
{
  const c = fresh();
  build(c, 0, [40, 30, 22, 15, 9, 3], 30, 18);
  build(c, 1, [20, 12, 5], 14, 9);
  build(c, 2, [18, 10, 4], 15, 11);
  c.S.mines[1].smelt.L = 5; c.S.mines[2].rack.L = 3;
  c.S.mines[0].mgrs.exec = 'ceo';
  let maxErr = 0;
  for (let k = 0; k < 40; k++) {
    if (k % 10 === 0) ['s0', 'lift', 'yard', 'exec'].forEach(key => [0, 1, 2].forEach(m => c.useAbility(m, key)));
    run(c, 15);
    const err = Math.abs(c.S.stats.mined - inventory(c.S) - c.S.stats.sold) / c.S.stats.mined;
    maxErr = Math.max(maxErr, err);
  }
  ok(c.S.stats.mined > 0 && maxErr < 1e-9, 'live flow conserves ore (mined = in the system + sold), err ' + maxErr.toExponential(1));
  const before = c.S.stats.mined - inventory(c.S) - c.S.stats.sold;
  c.skipTime(3 * 3600);
  const after = c.S.stats.mined - inventory(c.S) - c.S.stats.sold;
  ok(Math.abs(after - before) < 1e-6 * c.S.stats.mined, 'offline flow conserves ore too');
  ok(c.S.mines[1].bars.every(x => x >= 0) && c.S.mines[1].surf.every(x => x >= 0), 'no negative piles');
}

// ---- storage caps ----
{
  const c = fresh(), M = build(c, 0, [60, 50], 1, 1);
  delete M.mgrs.lift;   // the lift never runs: bins must fill and stop
  let over = false;
  for (let k = 0; k < 200; k++) { run(c, 1); M.shafts.forEach((s, i) => { if (s.bin > c.rates(0).shafts[i].cap * (1 + 1e-9)) over = true; }); }
  ok(!over, 'shaft bins never pass their cap');
  ok(M.shafts.every(s => s.ph === 'full'), 'miners wait when the bin is full');
  const c2 = fresh(), M2 = build(c2, 0, [80, 70, 60], 80, 1); delete M2.mgrs.yard;
  let over2 = false;
  for (let k = 0; k < 300; k++) { run(c2, 1); if (sum(M2.surf) > c2.rates(0).storeCap * (1 + 1e-9)) over2 = true; }
  ok(!over2 && sum(M2.surf) > c2.rates(0).storeCap * 0.99, 'surface storage fills to its cap and no further');
  ok(M2.lift.ph === 'wait', 'the lift waits with its load when the surface is full');
  const c3 = fresh(), M3 = build(c3, 2, [60, 50, 40], 60, 1); delete M3.mgrs.yard; M3.rack.L = 1;
  let over3 = false;
  for (let k = 0; k < 300; k++) { run(c3, 1); let r = 0; M3.racks.forEach(b => { r += sum(b.a); }); if (r > c3.rates(2).rackCap * (1 + 1e-9)) over3 = true; }
  ok(!over3, 'thaw racks never pass their cap');
}

// ---- the bottleneck rule: real throughput = min(mining, lift, warehouse) ----
function measured(c, m, secs) {
  run(c, 60);   // warm up
  const s0 = c.S.mines[m].earned; run(c, secs);
  return (c.S.mines[m].earned - s0) / secs;
}
{
  const cases = [
    { name: 'mining', lv: [5, 3], lift: 200, yard: 200 },
    { name: 'lift', lv: [150, 140], lift: 1, yard: 200 },
    { name: 'yard', lv: [150, 140], lift: 200, yard: 1 }
  ];
  cases.forEach(k => {
    const c = fresh(); build(c, 0, k.lv, k.lift, k.yard);
    const r = c.rates(0);
    ok(r.bottleneck === k.name, 'bottleneck is the ' + k.name + ' when it is slowest');
    const got = measured(c, 0, 240);
    ok(near(got, r.susV, 0.2), k.name + ': real income ' + got.toFixed(2) + ' close to sustainable ' + r.susV.toFixed(2));
    ok(got <= Math.min(r.mineV, r.susV * 1.2), k.name + ': never earns more than the chain allows');
  });
}

// ---- the lift is fair: every stocked shaft is served ----
{
  const c = fresh(), M = build(c, 0, [100, 100, 100, 100, 100, 100], 1, 400);
  const served = new Set();
  for (let k = 0; k < 120; k++) { run(c, 1); c.ev.forEach(e => { if (e.k === 'load' && e.amt > 0) served.add(e.i); }); c.ev.length = 0; }
  ok(served.size === 6, 'a weak lift still takes ore from all 6 shafts (' + [...served].join(',') + ')');
  const c2 = fresh(), M2 = build(c2, 0, [1, 1, 1], 1, 1);
  M2.shafts.forEach(s => { s.bin = 1; }); delete M2.mgrs.s0; delete M2.mgrs.s1; delete M2.mgrs.s2;
  const take = [];
  run(c2, 2); c2.ev.forEach(e => { if (e.k === 'load') take[e.i] = e.amt; });
  run(c2, 30); c2.ev.forEach(e => { if (e.k === 'load') take[e.i] = e.amt; });
  ok(take.length === 3 && take.every(x => x > 0), 'one trip stops at every shaft with ore');
  ok(near(sum(take), Math.min(3, c2.rates(0).liftCap), 1e-6), 'a trip fills the cage (or empties every bin)');
}

// ---- managers, abilities, cooldowns ----
{
  const c = fresh(), M = c.S.mines[0]; M.cash = 1e6;
  ok(c.hire(0, 's0') && M.mgrs.s0 === 'foreman' && c.isAuto(0, 's0'), 'hiring a foreman automates the shaft');
  ok(!c.hire(0, 's0'), 'cannot hire twice into one slot');
  ok(!c.hire(0, 's5'), 'cannot hire for a shaft that is not open');
  const r0 = c.rates(0).mineT;
  ok(c.useAbility(0, 's0'), 'ability runs');
  ok(near(c.rates(0).mineT, r0 * 2, 1e-9), 'Double shift doubles mining');
  ok(!c.useAbility(0, 's0'), 'ability cannot run again during cooldown');
  const a = c.abilInfo(0, 's0');
  run(c, a.dur + 0.5);
  ok(!c.abilInfo(0, 's0').active && near(c.rates(0).mineT, r0, 1e-9), 'ability ends after its time');
  ok(!c.abilInfo(0, 's0').ready, 'still cooling down after it ends');
  run(c, a.cd - a.dur);
  ok(c.abilInfo(0, 's0').ready && c.useAbility(0, 's0'), 'ready again after the cooldown');
  ok(c.activeBoosts(0).length === 1, 'running ability shows in the HUD list');
  ok(c.mgrTypes('s0').length === 1, 'only the basic manager before research');
  c.S.rp = 100; ok(c.buyResearch('rec_rockbreaker') && c.mgrTypes('s0').some(t => t.id === 'rockbreaker'), 'research unlocks Rockbreakers');
  ok(c.setMgr(0, 's0', 'rockbreaker') && M.mgrs.s0 === 'rockbreaker', 'swap a manager type in a hired slot');
  ok(!c.hire(0, 'exec'), 'no Chief Executive before Head office');
  c.buyResearch('rec_ceo'); M.cash = 1e9;
  ok(c.hire(0, 'exec'), 'Head office allows a Chief Executive');
}

// ---- research ----
{
  const c = fresh(), M = c.S.mines[0];
  const r0 = c.rates(0).mineT;
  ok(!c.buyResearch('ext_rate'), 'research needs RP');
  c.S.rp = 10;
  const cost = c.resInfo('ext_rate').cost;
  ok(c.buyResearch('ext_rate') && c.S.rp === 10 - cost, 'research takes its RP cost');
  ok(near(c.rates(0).mineT, r0 * 1.15, 1e-9), 'Sharper bits: +15% mining');
  ok(c.resInfo('ext_rate').cost > cost, 'the next level costs more');
  c.S.rp = 1e6; for (let k = 0; k < 20; k++) c.buyResearch('co_offline');
  ok(c.S.research.co_offline === 5 && near(c.offlineEff(), 1, 1e-9), 'research stops at its max level (offline 50% -> 100%)');
}

// ---- offline: only automated departments, paid once, capped ----
{
  const S0 = (() => { const c = fresh(); build(c, 0, [30, 20, 10], 25, 20); return c.serialize(); })();
  const c = MLCore.create(JSON.parse(JSON.stringify(S0)), NOW);
  const rate = c.rates(0).susV;
  c.S.lastSeen = NOW - 3600 * 1000;
  const cash0 = c.S.mines[0].cash;
  const rep = c.offline(NOW);
  ok(rep && rep.total > 0, 'offline pays something for an automated mine');
  ok(near(rep.total, rate * 3600 * 0.5, 0.1), 'offline pays about 50% of the sustainable rate (' + (rep.total / (rate * 3600)).toFixed(3) + ')');
  ok(near(c.S.mines[0].cash - cash0, rep.total, 1e-9), 'the reward is added to the mine');
  ok(c.offline(NOW) === null && c.offline(NOW + 1000) === null, 'not paid a second time');
  // reload the saved state after the payment: still not paid again
  const saved = JSON.parse(JSON.stringify(c.serialize()));
  const c2 = MLCore.create(saved, NOW + 5000);
  ok(c2.offline(NOW + 5000) === null, 'reloading straight after does not pay again');
  // cap 24 h
  const a = MLCore.create(JSON.parse(JSON.stringify(S0)), NOW); a.S.lastSeen = NOW - 30 * 3600e3;
  const b = MLCore.create(JSON.parse(JSON.stringify(S0)), NOW); b.S.lastSeen = NOW - 24 * 3600e3;
  ok(near(a.offline(NOW).seconds, 86400, 1e-9) && near(a.S.mines[0].cash, b.offline(NOW) && b.S.mines[0].cash, 1e-6), 'offline is capped at 24 hours');
  // only automated
  const d = MLCore.create(JSON.parse(JSON.stringify(S0)), NOW); delete d.S.mines[0].mgrs.yard; d.S.lastSeen = NOW - 3600e3;
  const rd = d.offline(NOW);
  ok(rd.total === 0 && sum(d.S.mines[0].surf) > 0, 'no manager in the warehouse: ore piles up, nothing sold');
  const e = MLCore.create(JSON.parse(JSON.stringify(S0)), NOW); e.S.mines[0].mgrs = {}; e.S.lastSeen = NOW - 3600e3;
  ok(e.offline(NOW).total === 0 && e.S.stats.mined === 0, 'no managers: nothing happens while away');
  // clock going backwards pays nothing
  const f = MLCore.create(JSON.parse(JSON.stringify(S0)), NOW); f.S.lastSeen = NOW + 3600e3;
  ok(f.offline(NOW) === null, 'a clock that went back pays nothing');
}

// ---- prestige ----
{
  const c = fresh(), M = build(c, 0, [50, 30], 40, 40);
  M.cycleEarned = 1e5; M.earned = 1e5;
  ok(!c.prestigeInfo(0).can && !c.prestige(0), 'cannot redevelop for less than 5 points');
  M.cycleEarned = 4e6; M.earned = 4e6; M.spec['Trilobite'] = true;
  const pts = c.prestigeInfo(0).pts;
  ok(pts === Math.floor(10 * Math.sqrt(4)), 'points = floor(10 * sqrt(earned / unit))');
  ok(c.prestige(0), 'redevelop');
  const N = c.S.mines[0];
  ok(c.S.pp === pts && N.shafts.length === 1 && N.shafts[0].L === 1 && N.lift.L === 1 && N.cycleEarned === 0, 'levels and shafts reset, PP added');
  ok(N.mgrs.s0 && N.mgrs.lift && N.spec['Trilobite'] && N.earned === 4e6 && N.redevelops === 1, 'managers, specimens and lifetime earnings kept');
  const cc = c.charterInfo('ch_income').cost; ok(c.buyCharter('ch_income') && c.S.pp === pts - cc, 'Charter spends PP');
}

// ---- rare finds: the stated odds ----
{
  const c = fresh(), M = build(c, 0, [1], 400, 400);
  run(c, 4 * 3600 * 0 + 1);
  c.S.stats.digs = 0; M.found = 0;
  const hits = (() => { let h = 0; for (let k = 0; k < 2000; k++) { run(c, c.shaftCycle() + 0.05); c.ev.forEach(e => { if (e.k === 'rare') h++; }); c.ev.length = 0; } return h; })();
  const trips = c.S.stats.digs, expect = trips * D.RARE_CHANCE;
  ok(Math.abs(hits - expect) < 4 * Math.sqrt(expect) + 2, 'specimens turn up at about 1 in 200 trips (' + hits + ' in ' + trips + ')');
}

// ---- save, load, migration, broken saves ----
{
  const c = fresh(); build(c, 0, [12, 7], 9, 8); c.S.mines[0].cash = 1234.5; c.S.rp = 7; c.S.research.tr_cap = 2; c.addBoost('test', 2, 60);
  run(c, 30);
  const txt = JSON.stringify(c.serialize());
  const c2 = MLCore.create(JSON.parse(txt), NOW);
  ok(JSON.stringify(c2.serialize().mines) === JSON.stringify(JSON.parse(txt).mines), 'save -> load keeps every mine exactly');
  ok(c2.S.rp === c.S.rp && c2.S.research.tr_cap === 2 && c2.S.boosts.length === 1, 'RP, research and boosts survive a reload');
  ok(!('_chk' in JSON.parse(txt)) && !('win' in JSON.parse(txt).mines[0]), 'scratch fields are not saved');
  const junk = [null, undefined, 42, 'text', [], { mines: 'x' }, { mines: [{ shafts: [{ L: -5 }, { L: 'nine' }], lift: { L: NaN, ph: 'flying' }, cash: -1 }] },
    { mines: [{ open: true, shafts: new Array(99).fill({ L: 1e12 }), mgrs: { s0: 'wizard', s40: 'foreman', lift: 'operator' } }], rp: Infinity, goal: 999, cur: 7 },
    { v: 0, mines: [{}, { open: true }, { open: true, racks: [{ a: 'x' }] }], boosts: [{ id: 5 }, { id: 'ok', mult: 2, until: NOW + 1e4 }], redeemed: [1, 'a', null] }];
  let fine = true;
  junk.forEach((j, k) => {
    try {
      const cj = MLCore.create(j, NOW); run(cj, 5); cj.rates(0); cj.offline(NOW + 7200e3);
      const s = cj.S, M = s.mines[0];
      if (!(M.open && M.shafts.length >= 1 && M.shafts.length <= 15 && M.shafts.every(x => x.L >= 1 && isFinite(x.L)) && isFinite(M.cash) && M.cash >= 0)) { fine = false; console.log('bad state from junk', k); }
      if (M.mgrs.s0 === 'wizard' || 's40' in M.mgrs) { fine = false; console.log('bad manager kept', k); }
      if (!isFinite(s.rp) || s.goal > D.GOALS.length || !s.mines[s.cur].open) { fine = false; console.log('bad globals', k); }
    } catch (e) { fine = false; console.log('junk save threw', k, e.message); }
  });
  ok(fine, 'broken or hostile saves load into a valid game');
  const old = MLCore.create({ v: 1, mines: [{ open: true, shafts: [{ L: 3 }], lift: { L: 2 }, yard: { L: 2 }, cash: 50 }] }, NOW);
  ok(old.S.mines[0].shafts[0].L === 3 && old.S.mines[0].cash === 50 && old.S.mines[1].open === false, 'a minimal old save keeps its values and fills in the rest');
  ok(MLCore.migrate({ a: 1 }, 1).a === 1, 'migrate passes version 1 saves through');
  // Tycoon.store round trip with a memory storage
  const mem = {}; global.localStorage = { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } };
  const st = T.store('motherlode:v1', 1, MLCore.migrate);
  st.save(c.serialize());
  const back = MLCore.create(st.load(), NOW);
  ok(back.S.mines[0].cash === c.S.mines[0].cash, 'Tycoon.store save/load round trip');
  ok(st.importText('not a save') === null || st.importText('not a save') === false || !st.importText('not a save'), 'importing garbage is refused');
  ok(MLCore.create(st.load(), NOW).S.mines[0].cash === c.S.mines[0].cash, 'a refused import leaves the save alone');
  delete global.localStorage;
}

// ---- wallet hooks ----
{
  const base = (() => { const c = fresh(); build(c, 0, [40, 30], 30, 30); return c.serialize(); })();
  const mk = () => MLCore.create(JSON.parse(JSON.stringify(base)), NOW);
  // x2
  const a = mk(), p0 = a.price(0, 0, false); a.setPerks({ x2: true });
  ok(near(a.price(0, 0, false), p0 * 2, 1e-12), 'x2 perk doubles the sale price');
  a.addBoost('b', 3, 100);
  ok(near(a.price(0, 0, false), p0 * 6, 1e-12), 'a paid boost multiplies on top, as its own category');
  a.useAbility(0, 's0');
  ok(near(a.price(0, 0, false), p0 * 6, 1e-12), 'abilities do not change the price (a separate category)');
  ok(!('perks' in a.serialize()) && JSON.stringify(a.serialize()).indexOf('x2') < 0, 'perks are not saved');
  // auto
  const b = mk(); b.S.mines[0].mgrs = {}; b.S.mines[1].open = true; b.S.mines[1].shafts = [{ L: 1, bin: 0, acc: 0, ph: 'idle', t: 0, run: 0 }];
  ok(!b.isAuto(0, 's0') && !b.isAuto(0, 'lift'), 'without managers nothing is automatic');
  b.setPerks({ auto: true });
  ok(b.isAuto(0, 's0') && b.isAuto(0, 's1') && b.isAuto(0, 'lift') && b.isAuto(0, 'yard') && b.isAuto(1, 's0'), 'auto perk runs every unlocked department in every mine');
  ok(!b.abilInfo(0, 's0') && b.rates(0).autoAll, 'auto perk gives no manager abilities');
  const ear = b.S.mines[0].earned; run(b, 60); ok(b.S.mines[0].earned > ear, 'auto perk mine earns with no managers');
  // speed
  const c = mk(), cyc = c.shaftCycle(), ls = c.liftSpeed(0), yt = c.yardTrip(); c.setPerks({ speed: true });
  ok(near(c.shaftCycle(), cyc / 1.5, 1e-12) && near(c.liftSpeed(0), ls * 1.5, 1e-12) && near(c.yardTrip(), yt / 1.5, 1e-12), 'speed perk: miners, lift and warehouse 50% faster');
  // storage
  const d = mk(), cap = d.rates(0).shafts[0].cap, sc = d.rates(0).storeCap; d.setPerks({ storage: true });
  ok(near(d.rates(0).shafts[0].cap, cap * 2, 1e-12) && near(d.rates(0).storeCap, sc * 2, 1e-12), 'storage perk doubles bins and surface storage');
  // lift
  const e = mk(), lc = e.rates(0).liftCap; e.setPerks({ lift: true });
  ok(near(e.rates(0).liftCap, lc * 2, 1e-12) && e.perks.lift, 'lift perk doubles cage capacity');
  // offline
  const f = mk(), g = mk(); f.setPerks({ offline: true });
  f.S.lastSeen = g.S.lastSeen = NOW - 40 * 3600e3;
  const rf = f.offline(NOW), rg = g.offline(NOW);
  ok(rf.seconds === 40 * 3600 && rg.seconds === 86400 && rf.eff === 1 && rg.eff === 0.5, 'offline perk: 100% and up to 48 hours');
  // boosts: stack time, expire, count down while away
  const h = mk();
  h.addBoost('x2day', 2, 100); h.addBoost('x2day', 2, 50);
  ok(h.S.boosts.length === 1 && near((h.S.boosts[0].until - h.S.clock) / 1000, 150, 1e-9), 'same boost id adds time');
  ok(h.activeBoosts(0).some(x => x.paid && near(x.left, 150, 1e-6)), 'boost shows in the HUD with its time left');
  run(h, 151); ok(h.S.boosts.length === 0, 'boost expires');
  const k = mk(); k.addBoost('b', 2, 600); k.S.lastSeen = NOW - 3600e3; const saved = JSON.parse(JSON.stringify(k.serialize()));
  const k2 = MLCore.create(saved, NOW + 3600e3); k2.offline(NOW + 3600e3); run(k2, 0.1);
  ok(k2.S.boosts.length === 0, 'a boost counts down while away');
  ok(!k.addBoost('bad', 0, 10) && !k.addBoost('bad', 2, -1), 'bad boosts are refused');
  // cashFor and grant
  const l = mk(); l.S.mines[0].earned = 0;
  ok(near(l.cashFor(60), 60 * Math.max(l.income(), 0.5), 1e-12), 'cashFor = seconds x sustainable income');
  const z = fresh(); ok(near(z.cashFor(100), 100 * 0.5, 1e-12) || near(z.cashFor(100), 100 * z.income(), 1e-12), 'cashFor has a floor for a new game');
  z.S.mines[0].earned = 3e6; ok(z.cashFor(10) >= 10 * (0.5 + 1000) - 1e-9, 'floor grows with lifetime earnings');
  const ce = l.S.mines[0].cycleEarned, er = l.S.mines[0].earned, pts = l.prestigeInfo(0).pts, cash = l.S.mines[0].cash;
  ok(l.grant(5000, 'test') === 5000 && l.S.mines[0].cash === cash + 5000, 'grant adds cash');
  ok(l.S.mines[0].cycleEarned === ce && l.S.mines[0].earned === er && l.prestigeInfo(0).pts === pts, 'grant does not count toward prestige or earnings');
  ok(l.grant(NaN) === 0 && l.grant(-5) === 0 && l.grant(Infinity) === 0, 'grant refuses bad numbers');
  // skipTime at 100% vs offline at 50%
  const s1 = mk(), s2 = mk(); s2.S.lastSeen = NOW - 7200e3;
  const r1 = s1.skipTime(7200), r2 = s2.offline(NOW);
  ok(near(r1.total, r2.total * 2, 1e-9) && r1.eff === 1, 'skipTime pays the same flow at 100%');
  ok(s1.S.mines[0].cycleEarned === mk().S.mines[0].cycleEarned, 'skipTime cash does not count toward prestige');
  // redeem
  const q = mk(); let n = 0;
  ok(q.redeem('r1', () => n++) && !q.redeem('r1', () => n++) && n === 1, 'redeem runs once per id');
  const q2 = MLCore.create(JSON.parse(JSON.stringify(q.serialize())), NOW);
  ok(!q2.redeem('r1', () => n++) && n === 1 && q2.redeemed.indexOf('r1') >= 0, 'receipts survive a reload');
  for (let i = 0; i < 250; i++) q2.redeem('x' + i);
  ok(q2.redeemed.length === 200 && q2.redeemed[199] === 'x249', 'keeps the last 200 receipts');
}

// ---- regions and shafts ----
{
  const c = fresh(), M = c.S.mines[0];
  ok(!c.unlockShaft(0), 'shaft 2 needs cash');
  M.cash = 1e5; ok(c.unlockShaft(0) && M.shafts.length === 2, 'open shaft 2');
  c.unlockShaft(0); c.unlockShaft(0);
  const ns = c.nextShaft(0);
  ok(M.shafts.length === 3 && ns.miss.length === 1 && ns.miss[0].what === 'lift', 'shaft 4 needs lift level 10');
  ok(!c.unlockMine(1), 'Golden Canyon needs Greenfield cash');
  M.cash = D.REGIONS[1].unlock; ok(c.unlockMine(1) && c.S.mines[1].open && M.cash === 0, 'Golden Canyon opens, paid from Greenfield');
  ok(!c.unlockMine(2), 'Frostpeak needs Canyon cash');
  ok(D.REGIONS.length >= 3 && D.REGIONS[0].ores.length >= 10 && Object.keys(D.ORES).length >= 5, 'at least 10 shafts and 5 resources');
  // earlier mines keep producing while you look at another
  const c2 = fresh(); build(c2, 0, [20], 20, 20); build(c2, 1, [5], 5, 5); c2.S.cur = 1;
  const e0 = c2.S.mines[0].earned; run(c2, 60); ok(c2.S.mines[0].earned > e0, 'Greenfield keeps earning while you view the Canyon');
  // smelter makes bars worth more
  const c3 = fresh(); build(c3, 1, [10], 30, 30); c3.S.mines[1].smelt.L = 30; run(c3, 120);
  ok(c3.S.stats.sold > 0 && c3.S.mines[1].earned / c3.S.stats.sold > D.ORES.canyoncopper.value * 1.5, 'smelted bars sell above the raw price');
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
