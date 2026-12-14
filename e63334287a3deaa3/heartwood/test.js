// Heartwood economy tests: node e63334287a3deaa3/heartwood/test.js  (no browser, no packages)
'use strict';
const assert = require('assert');
const T = require('../tycoon.js');
const make = require('./js/core.js');
const D = require('./js/data.js');

let passed = 0, failed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log('ok   ' + name); }
  catch (e) { failed++; console.log('FAIL ' + name + '\n     ' + (e && e.stack || e).split('\n').slice(0, 3).join('\n     ')); }
}
function seeded(c, s) { let a = s || 1; c.setRandom(() => { a = (a * 16807) % 2147483647; return a / 2147483647; }); return c; }
function fresh(s) { const c = seeded(make(), s); c.reset(false); return c; }
function run(c, secs) { for (let i = 0, n = Math.round(secs / 0.1); i < n; i++) c.step(0.1); }
const near = (a, b, eps, msg) => assert.ok(Math.abs(a - b) <= (eps || 1e-6) * Math.max(1, Math.abs(b)), (msg || '') + ' ' + a + ' vs ' + b);
// a small working camp in the valley
function camp(c, lv) {
  const R = c.S.regions.valley;
  Object.assign(R.lv, lv || { harvest: 12, transport: 12, sales: 12, forestry: 5 });
  c.S.tool = 2;
  return R;
}
// every log that exists anywhere in a region, in log-equivalent loads (planks count 1/2, goods 2)
function woodIn(c, R) {
  let s = 0;
  const add = o => { for (const k in o) s += o[k]; };
  add(R.pile); add(R.yard); s += c.sum(R.bin) / 2; s += c.units(R.depot);
  R.crew.forEach(w => w.carry && add(w.carry));
  R.veh.forEach(v => v.load && add(v.load));
  R.ground.forEach(g => add(g.logs));
  add(c.S.carry);
  return s;
}

test('costs: next level = c0 x g^L x region mult, bulk buys add up', () => {
  const c = fresh();
  c.S.cash = 1e9;
  const def = D.DEPTS.find(d => d.id === 'harvest');
  const q1 = c.quote('valley', 'harvest', 1);
  near(q1.cost, def.c0, 1e-9, 'first level costs c0');
  c.buy('valley', 'harvest', 1);
  near(c.quote('valley', 'harvest', 1).cost, def.c0 * def.g, 1e-9, 'second level costs c0 g');
  const q10 = c.quote('valley', 'harvest', 10);
  let sum = 0; for (let L = 2; L < 12; L++) sum += T.cost(def.c0, def.g, L);
  assert.strictEqual(q10.n, 10); near(q10.cost, sum, 1e-9, 'x10 is the sum of ten levels');
  const before = c.S.cash; c.buy('valley', 'harvest', 10);
  near(before - c.S.cash, sum, 1e-9, 'x10 takes exactly that');
  assert.strictEqual(c.S.regions.valley.lv.harvest, 11);
});

test('bulk: next goes to the next milestone, max never overspends, buying with too little cash fails', () => {
  const c = fresh();
  c.S.cash = 1e6;
  c.buy('valley', 'harvest', 1);
  const qn = c.quote('valley', 'harvest', 'next');
  assert.strictEqual(1 + qn.n, 10, 'next milestone is 10');
  c.S.cash = 5000;
  const qm = c.quote('valley', 'harvest', 'max');
  assert.ok(qm.cost <= 5000 && qm.n > 1);
  const more = T.bulk(D.DEPTS.find(d => d.id === 'harvest').c0, 1.13, 2, qm.n + 1);
  assert.ok(more > 5000, 'one more level would be too much');
  c.S.cash = 1;
  assert.strictEqual(c.buy('valley', 'sales', 1), false);
  assert.strictEqual(c.S.cash, 1);
});

test('locks: sawmill needs Haulage 5, workshop needs Sawmill 10', () => {
  const c = fresh(); c.S.cash = 1e9;
  assert.ok(c.locked('valley', 'sawmill'));
  assert.strictEqual(c.buy('valley', 'sawmill', 1), false);
  c.S.regions.valley.lv.transport = 5;
  assert.strictEqual(c.buy('valley', 'sawmill', 1), true);
  assert.ok(c.locked('valley', 'factory'));
  c.buy('valley', 'sawmill', 10);
  assert.strictEqual(c.buy('valley', 'factory', 1), true);
});

test('first minute: chop the pointed-out tree, carry, sell, get paid', () => {
  const c = fresh();
  const R = c.S.regions.valley;
  assert.strictEqual(c.S.cash, 0);
  assert.strictEqual(R.trees[0].s, 'pine');
  assert.ok(c.cuttable(R.trees[0]));
  let r, hits = 0;
  for (let k = 0; k < 100 && !(r && r.felled); k++) { r = c.strike(0); if (r && r.hit) hits++; run(c, 0.7); }
  assert.ok(r.felled);
  assert.strictEqual(hits, D.SPECIES.pine.hp, 'a pine takes hp hits with the basic axe');
  assert.ok(R.ground.length === 1);
  assert.ok(c.pickup(0) > 0);
  assert.ok(c.deliver() > 0);
  run(c, 5);
  assert.ok(c.S.cash > 0 && c.S.run > 0);
  assert.strictEqual(c.S.obj >= 2, true, 'first two objectives done');
});

test('swing cooldown: striking faster than the tool does nothing', () => {
  const c = fresh();
  assert.ok(c.strike(0).hit);
  assert.strictEqual(c.strike(0), null);
  run(c, 0.65);
  assert.ok(c.strike(0).hit);
});

test('log conservation: wood in = wood in piles + sold + sawn, with sawmill and workshop', () => {
  const c = fresh(3), R = camp(c, { harvest: 30, transport: 30, sales: 3, forestry: 10, sawmill: 12, factory: 3 });
  let felled = 0;
  c.ev.length = 0;
  // count logs from every felled tree via the event stream: yield x forestry multiplier
  const yieldM = c.forestry(R).yieldM;
  for (let i = 0; i < 3000; i++) {
    c.step(0.1);
    for (const e of c.ev) if (e.e === 'fell') felled += D.SPECIES[e.s].yield * yieldM;
    c.ev.length = 0;
  }
  const sold = c.S.stats.soldUnits;
  near(woodIn(c, R) + sold, felled, 1e-6, 'nothing created or lost');
  assert.ok(c.S.stats.sawn > 0, 'the mill sawed some');
});

test('storage caps: piles never pass their cap, and the yard full stops the trucks', () => {
  const c = fresh(5), R = camp(c, { harvest: 40, transport: 40, sales: 1, forestry: 20 });
  for (let i = 0; i < 4000; i++) {
    c.step(0.1);
    const cp = c.caps(R);
    assert.ok(c.sum(R.pile) <= cp.pile + 1e-6, 'pile ' + c.sum(R.pile) + ' > ' + cp.pile);
    assert.ok(c.units(R.depot) <= cp.depot + 1e-6, 'depot over cap');
  }
  // sales at level 1 can't keep up: the depot is full and the pile backs up
  assert.ok(c.units(R.depot) > c.caps(R).depot * 0.9);
  assert.strictEqual(c.bottleneck('valley'), 'sales');
  c.S.regions.valley.builds.yard = 1;
  near(c.caps(R).pile, 2 * Math.max(30, c.potential(R).harvest * 120), 1e-9, 'storage yard doubles caps');
});

test('bottleneck: the smallest department is named, and fixing it moves the bottleneck', () => {
  const c = fresh(), R = camp(c, { harvest: 30, transport: 1, sales: 30, forestry: 30 });
  assert.strictEqual(c.bottleneck('valley'), 'transport');
  R.lv.transport = 60;
  assert.notStrictEqual(c.bottleneck('valley'), 'transport');
});

test('auto routing keeps the sawmill stocked and sends the rest on to be sold', () => {
  const c = fresh(9), R = camp(c, { harvest: 40, transport: 40, sales: 40, forestry: 30, sawmill: 1 });
  assert.strictEqual(R.auto, true);
  run(c, 240);
  assert.ok(c.sum(R.yard) <= c.millRate(R) * 20 + 4 + 1e-6, 'mill yard holds about 20 s of sawing');
  assert.ok(c.actual('valley', 'sales') > c.actual('valley', 'sawmill'), 'more is sold than sawn');
  c.setSplit('valley', 'split', 1);
  assert.strictEqual(R.auto, false);
});

test('managers: hire needs the department and the cash; ability runs, then cools down', () => {
  const c = fresh(), R = camp(c);
  c.S.cash = 1e6;
  assert.strictEqual(c.hire('valley', 'sawmill'), false, 'no sawmill yet');
  assert.ok(c.hire('valley', 'harvest'));
  const before = c.crewDps(R);
  assert.ok(c.useAbility('valley', 'harvest'));
  near(c.crewDps(R), before * D.MANAGERS.harvest.mult, 1e-9);
  assert.strictEqual(c.useAbility('valley', 'harvest'), false, 'on cooldown');
  run(c, D.MANAGERS.harvest.dur + 0.2);
  near(c.crewDps(R), before, 1e-9, 'ability wore off');
  run(c, D.MANAGERS.harvest.cd);
  assert.ok(c.useAbility('valley', 'harvest'), 'ready again');
});

test('offline: only managed departments work, 50% efficiency, 24 h cap, paid exactly once', () => {
  const c = fresh(11), R = camp(c, { harvest: 20, transport: 20, sales: 20, forestry: 10 });
  run(c, 120);
  c.touch(1000);
  let r = c.offline(1000 + 3600e3);
  assert.ok(r && r.paid === 0, 'no managers: nothing earned');
  ['harvest', 'transport', 'sales', 'forestry'].forEach(d => { R.mgr[d] = 1; R.ab[d] = { on: 0, cd: 0 }; });
  run(c, 60);
  const t0 = 5e9; c.touch(t0);
  const cash0 = c.S.cash;
  r = c.offline(t0 + 3 * 86400e3);
  assert.strictEqual(r.away, 86400, 'capped at 24 h');
  near(r.paid, r.gross * 0.5, 1e-9, 'half');
  assert.ok(r.paid > 0);
  near(c.S.cash, cash0 + r.paid, 1e-9);
  const again = c.offline(t0 + 3 * 86400e3);
  assert.strictEqual(again, null, 'the same time is not paid twice');
  near(c.S.cash, cash0 + r.paid, 1e-9);
  assert.strictEqual(c.offline(t0 + 3 * 86400e3 + 30e3), null, 'under a minute is ignored');
});

test('offline: a clock moved backwards pays nothing', () => {
  const c = fresh(); c.touch(1e9);
  assert.strictEqual(c.offline(1e9 - 86400e3), null);
});

test('prestige: Legacy needs 10 points, resets the run, keeps the right things', () => {
  const c = fresh(), R = camp(c);
  c.S.run = 0.5e6;
  assert.strictEqual(c.canLegacy(), false);
  c.S.run = 4e6; c.S.life = 5e6; c.S.cash = 123; c.S.seen.pine = 1; c.S.ach.first = 1;
  const g = c.legacyGain();
  assert.strictEqual(g, Math.floor(10 * Math.sqrt(4)));
  c.addBoost('gift', 2, 600);
  assert.strictEqual(c.legacy(), g);
  assert.strictEqual(c.S.cash, 0); assert.strictEqual(c.S.run, 0);
  assert.strictEqual(c.S.life, 5e6);
  assert.strictEqual(c.S.legacy, g); assert.strictEqual(c.S.prestiges, 1);
  assert.ok(c.S.seen.pine && c.S.ach.first, 'journal and achievements kept');
  assert.strictEqual(c.S.regions.valley.lv.harvest, 0);
  assert.ok(c.S.boosts.gift, 'a bought boost survives Legacy');
  assert.ok(c.buyLegacy('price'));
  assert.ok(c.S.legacy === g - D.LEGACY.find(x => x.id === 'price').cost);
});

test('save round trip, and broken or edited saves load safely', () => {
  const c = fresh(), R = camp(c);
  run(c, 60);
  c.S.cash = 4242;
  const json = JSON.parse(JSON.stringify(c.save()));
  const d = make(); assert.ok(d.load(json));
  assert.strictEqual(d.S.cash, 4242);
  assert.deepStrictEqual(d.S.regions.valley.lv, R.lv);
  // logs that were on a truck or in a lumberjack's arms come back on the pile
  const c2 = fresh(), R2 = camp(c2); run(c2, 30);
  const total = woodIn(c2, R2);
  const d2 = make(); d2.load(JSON.parse(JSON.stringify(c2.save())));
  near(woodIn(d2, d2.S.regions.valley), total, 1e-9, 'no logs lost on load');
  // junk
  [null, 5, 'x', [], { cash: -5, regions: 'no' }, { cash: NaN, tool: 99, region: 'mars', regions: { valley: { open: true, lv: { harvest: 'x', sales: -1 }, trees: [{ s: 'banana' }], pile: { pine: -4, gold: 9 } } } }].forEach(o => {
    const e = make();
    e.load(o);
    assert.ok(e.S.cash >= 0 && isFinite(e.S.cash));
    assert.ok(e.S.tool < D.TOOLS.length);
    assert.strictEqual(e.S.region, 'valley');
    assert.ok(e.S.regions.valley.lv.sales >= 1);
    run(e, 2);
  });
});

test('save migration: Tycoon.store with version 1 reads an older unversioned save', () => {
  const mem = {};
  global.localStorage = { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } };
  const migrate = require('./js/core.js').migrate || ((o, v) => o);
  const st = T.store('heartwood:test', 1, migrate);
  const c = fresh(); c.S.cash = 77;
  st.save(c.save()); st.save(c.save());
  const back = st.load();
  const d = make(); d.load(back);
  assert.strictEqual(d.S.cash, 77);
  mem['heartwood:test'] = JSON.stringify({ money: 55 });
  const old = st.load(); assert.strictEqual(old.v, 1);
  const e = make(); e.load(old); assert.strictEqual(e.S.cash, 55, 'version 0 money carried over');
  mem['heartwood:test'] = '{broken'; assert.strictEqual(st.load().cash, 77, 'falls back to the backup');
  delete global.localStorage;
});

test('regions: Amberfall needs a sawmill and its price; all regions keep running', () => {
  const c = fresh(), R = camp(c);
  c.S.cash = 1e6;
  assert.strictEqual(c.openRegion('amber'), false);
  R.lv.sawmill = 1;
  assert.ok(c.openRegion('amber'));
  assert.strictEqual(c.S.region, 'amber');
  near(c.quote('amber', 'harvest', 1).cost, D.DEPTS.find(d => d.id === 'harvest').c0 * 9, 1e-9, 'prices x9 there');
  c.S.cash = 0; R.lv.sales = 20;
  run(c, 120);
  assert.ok(c.S.regions.valley.rev > 0, 'the valley kept earning while you were in the hills');
});

test('achievements and journal odds', () => {
  const c = fresh();
  assert.ok(c.journalTotal() === 9 * 3);
  c.S.life = 2000; run(c, 0.1);
  assert.ok(c.S.ach.first && c.S.ach.k1);
});

// ---------------------------------------------------------------- shop hooks
test('hooks: x2 perk doubles sale revenue, once', () => {
  const a = fresh(21), b = fresh(21);
  [a, b].forEach(c => camp(c));
  b.setPerks({ x2: true });
  near(b.priceMult(b.S.regions.valley), a.priceMult(a.S.regions.valley) * 2, 1e-9);
  run(a, 300); run(b, 300);
  near(b.S.stats.soldUnits, a.S.stats.soldUnits, 1e-9, 'same wood sold');
  assert.ok(b.S.run > a.S.run * 1.8, 'about twice the money');
  b.setPerks({});
  assert.strictEqual(b.perks.x2, false);
});

test('hooks: speed perk is +50% on crews, vehicles and machines', () => {
  const c = fresh(), R = camp(c, { harvest: 10, transport: 10, sales: 10, sawmill: 3, factory: 2, forestry: 1 });
  const p = { dps: c.crewDps(R), trip: c.tripTime('valley'), mill: c.millRate(R), fact: c.factRate(R), sales: c.salesCap(R) };
  c.setPerks({ speed: true });
  near(c.crewDps(R), p.dps * 1.5); near(c.tripTime('valley'), p.trip / 1.5); near(c.millRate(R), p.mill * 1.5);
  near(c.factRate(R), p.fact * 1.5); near(c.salesCap(R), p.sales * 1.5);
});

test('hooks: storage perk doubles every cap; tool perk doubles your own hits', () => {
  const c = fresh(), R = camp(c);
  const caps = c.caps(R), dmg = c.playerDmg();
  c.setPerks({ storage: true, tool: true });
  const c2 = c.caps(R);
  for (const k in caps) near(c2[k], caps[k] * 2);
  near(c.playerDmg(), dmg * 2);
});

test('hooks: auto perk sends chopped logs straight to the yard', () => {
  const c = fresh(); c.setPerks({ auto: true });
  let r; for (let k = 0; k < 50 && !(r && r.felled); k++) { r = c.strike(0); run(c, 0.7); }
  assert.ok(r.felled && r.auto);
  assert.strictEqual(c.S.regions.valley.ground.length, 0);
  run(c, 10);
  assert.ok(c.S.run > 0, 'sold without carrying');
});

test('hooks: offline perk means 100% and 48 h', () => {
  const c = fresh(); c.setPerks({ offline: true });
  assert.strictEqual(c.offlineEff(), 1); assert.strictEqual(c.offlineCap(), 172800);
  c.touch(1); const r = c.offline(1 + 5 * 86400e3);
  assert.strictEqual(r.away, 172800); assert.strictEqual(r.eff, 1);
});

test('hooks: addBoost multiplies sales, the same id extends, it runs out in play and while away', () => {
  const c = fresh(), R = camp(c);
  const pm = c.priceMult(R);
  assert.ok(c.addBoost('rush', 2, 10));
  near(c.priceMult(R), pm * 2);
  const base = () => c.priceMult(R) / c.paidMult();   // achievements earned meanwhile add 1% each
  c.addBoost('rush', 2, 10);
  near(c.S.boosts.rush.t, 20);
  c.addBoost('other', 3, 5);
  near(c.paidMult(), 6, 1e-9, 'different ids stack');
  assert.strictEqual(c.addBoost('bad', -1, 5), false);
  assert.strictEqual(c.addBoost('bad', 2, NaN), false);
  run(c, 6);
  assert.ok(!c.S.boosts.other && c.S.boosts.rush);
  near(c.paidMult(), 2);
  c.touch(1e6); c.offline(1e6 + 3600e3);
  assert.ok(!c.S.boosts.rush, 'ran out while away');
  near(c.paidMult(), 1);
  const p0 = base();
  // boosts are not the manager ability: a Sales Director ability still multiplies on top
  c.S.cash = 1e6; c.hire('valley', 'sales'); c.useAbility('valley', 'sales'); c.addBoost('rush', 2, 60);
  near(c.priceMult(R), p0 * 2 * D.MANAGERS.sales.mult, 1e-9);
});

test('hooks: offline pays a boost only for the seconds it had left', () => {
  const a = fresh(31), b = fresh(31);
  [a, b].forEach(c => { const R = camp(c, { harvest: 20, transport: 20, sales: 20, forestry: 10 }); ['harvest', 'transport', 'sales', 'forestry'].forEach(d => { R.mgr[d] = 1; R.ab[d] = { on: 0, cd: 0 }; }); run(c, 60); });
  b.addBoost('x', 2, 1800);
  a.touch(1); b.touch(1);
  const ra = a.offline(1 + 4 * 3600e3), rb = b.offline(1 + 4 * 3600e3);
  // same simulated first 15 min (doubled for b), then 15 more boosted minutes, then unboosted
  assert.ok(rb.paid > ra.paid * 1.08 && rb.paid < ra.paid * 1.17, ra.paid + " " + rb.paid);   // 4 h: 30 of 240 min doubled = x1.125
});

test('hooks: cashFor uses real income or the lifetime floor', () => {
  const c = fresh();
  near(c.cashFor(60), 60 * 0.5);
  c.S.life = 30000;
  near(c.cashFor(60), 60 * (0.5 + 10));
  camp(c, { harvest: 40, transport: 40, sales: 40, forestry: 30 }); run(c, 200);
  assert.ok(c.income() > 0);
  near(c.cashFor(100), 100 * Math.max(c.income(), 0.5 + c.S.life / 3000));
});

test('hooks: grant adds cash only, not run, lifetime or Legacy', () => {
  const c = fresh();
  const g = c.legacyGain(), run0 = c.S.run, life0 = c.S.life;
  c.grant(5e6, 'gift');
  assert.strictEqual(c.S.cash, 5e6);
  assert.strictEqual(c.S.run, run0); assert.strictEqual(c.S.life, life0);
  assert.strictEqual(c.legacyGain(), g);
  c.grant(NaN); c.grant(-5);
  assert.strictEqual(c.S.cash, 5e6);
});

test('hooks: skipTime is the offline calculation at 100%, credited', () => {
  const c = fresh(41), R = camp(c, { harvest: 20, transport: 20, sales: 20, forestry: 10 });
  ['harvest', 'transport', 'sales', 'forestry'].forEach(d => { R.mgr[d] = 1; R.ab[d] = { on: 0, cd: 0 }; });
  run(c, 60);
  const cash0 = c.S.cash, r = c.skipTime(3600);
  assert.strictEqual(r.eff, 1); assert.strictEqual(r.away, 3600);
  near(r.paid, r.gross); assert.ok(r.paid > 0);
  near(c.S.cash, cash0 + r.paid);
});

test('hooks: redeem runs once per id and keeps the last 200', () => {
  const c = fresh();
  let n = 0;
  assert.strictEqual(c.redeem('r1', () => n++), true);
  assert.strictEqual(c.redeem('r1', () => n++), false);
  assert.strictEqual(n, 1);
  for (let i = 0; i < 250; i++) c.redeem('k' + i);
  assert.strictEqual(c.S.redeemed.length, 200);
  assert.ok(c.S.redeemed.indexOf('k249') >= 0 && c.S.redeemed.indexOf('r1') < 0);
  const d = make(); d.load(JSON.parse(JSON.stringify(c.save())));
  assert.strictEqual(d.redeem('k249'), false, 'kept in the save');
});

test('hooks: perks are not saved', () => {
  const c = fresh(); c.setPerks({ x2: true, speed: true });
  const j = JSON.stringify(c.save());
  assert.ok(!/x2|speed/.test(j));
});

console.log('\n' + passed + ' passed, ' + failed + ' failed');
process.exit(failed ? 1 : 0);
