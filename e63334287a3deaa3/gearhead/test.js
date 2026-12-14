/* Gearhead core tests:  node e63334287a3deaa3/gearhead/test.js
   They run the business (js/core.js) with no page: costs, pads, services, staff, restoration, the dealership,
   customization, races, contracts, reputation, offline earnings, prestige, saves and the site-wallet hooks. */
'use strict';
const assert = require('assert');
const T = require('../tycoon.js');
const D = require('./js/data.js');
const { makeCore, sanitize, VERSION } = require('./js/core.js');

let pass = 0, fail = 0;
function test(name, fn) {
  try { fn(); pass++; } catch (e) { fail++; console.log('FAIL ' + name + '\n  ' + (e && e.stack ? e.stack.split('\n').slice(0, 3).join('\n  ') : e)); }
}
const near = (a, b, eps, msg) => assert.ok(Math.abs(a - b) <= (eps || 1e-6) * Math.max(1, Math.abs(b)), (msg || '') + ' ' + a + ' != ' + b);
// a core with a controllable clock and dice
function mk(saved, t0) {
  const clock = { t: t0 || 1e12 }, seq = { i: 0 };
  const core = makeCore(saved || null, { now: () => clock.t, random: () => { seq.i = (seq.i * 9301 + 49297) % 233280; return seq.i / 233280; } });
  core.clock = clock;
  return core;
}
function run(core, secs, dt) { dt = dt || 0.1; for (let i = 0; i < Math.round(secs / dt); i++) core.step(dt); }
function buildAll(core, upto) {   // build pads in order up to (and including) id, with free cash
  for (const p of D.PADS) { core.S.cash += core.padCost(p.id); if (p.lvl) core.S.rep = Math.max(core.S.rep, D.REP_LEVELS[p.lvl - 1]); core.buy(p.id); if (p.id === upto) break; }
}

// ---------- data
test('data: at least 12 drivable cars, distinct bodies, all rarities', () => {
  const cars = D.CARS.filter(c => !c.perk);
  assert.ok(cars.length >= 12);
  assert.ok(new Set(cars.map(c => c.body)).size >= 12);
  assert.deepStrictEqual([...new Set(D.CARS.map(c => c.rar))].sort(), [0, 1, 2, 3, 4, 5, 6]);
  assert.ok(D.CARS.filter(c => c.forSale === false && !c.starter && !c.perk).length >= 1, 'a car only earned');
});
test('data: pads have known needs, six stages', () => {
  const ids = new Set(D.PADS.map(p => p.id));
  D.PADS.forEach(p => p.need.forEach(n => assert.ok(ids.has(n), p.id + ' needs ' + n)));
  assert.ok(new Set(D.PADS.map(p => p.stage)).size >= 5);
});

// ---------- start
test('start: $0, the old Kettle, one bay, a customer already waiting in it', () => {
  const c = mk();
  assert.strictEqual(c.S.cash, 0);
  assert.strictEqual(c.S.cars.length, 1); assert.strictEqual(c.S.cars[0].id, 'kettle');
  assert.strictEqual(c.bays(), 1);
  assert.strictEqual(c.bayList()[0].cust.job, 'wash');
});
test('start: the Kettle can never be sold', () => {
  const c = mk(); buildAll(c, 'show');
  assert.strictEqual(c.listForSale(c.S.cars[0].uid).ok, false);
});

// ---------- services
test('service: pay only when the job is finished, to the player\'s hand', () => {
  const c = mk();
  let p = c.work(0, 1);
  assert.ok(p > 0 && p < 1); assert.strictEqual(c.S.cash, 0); assert.strictEqual(c.S.life, 0);
  while ((p = c.work(0, 0.5)) < 1 && p >= 0);
  assert.strictEqual(c.S.cash, 9); assert.strictEqual(c.S.stats.serve, 1);
  assert.strictEqual(c.work(0, 1), -1, 'the paid car leaves the bay; no double pay');
  assert.strictEqual(c.S.cash, 9);
});
test('service: first payment within 30 seconds of play', () => {
  const c = mk(); let t = 0;
  while (c.S.cash === 0 && t < 30) { c.work(0, 0.1); c.step(0.1); t += 0.1; }
  assert.ok(c.S.cash > 0 && t < 30, 't=' + t);
});
test('service: an unstaffed bay never works itself; a mechanic\'s bay does, into the till', () => {
  const c = mk(); run(c, 60);
  assert.strictEqual(c.S.life, 0, 'nobody worked');
  c.S.cash = 1e4; c.buy('tools'); c.buy('bay2'); c.buy('mech1');
  const cash = c.S.cash; run(c, 60);
  assert.ok(c.S.till > 0); assert.strictEqual(c.S.cash >= cash, true);
  const t = c.S.till; assert.strictEqual(c.collect(), t); assert.strictEqual(c.S.till, 0);
});

// ---------- pads
test('pads: cost, requirements, atomic, no double buy', () => {
  const c = mk();
  assert.strictEqual(c.padState('bay2'), 'hidden');
  assert.strictEqual(c.buy('bay2').ok, false);
  c.S.cash = 24; assert.strictEqual(c.buy('tools').ok, false); assert.strictEqual(c.S.cash, 24, 'nothing taken');
  c.S.cash = 200; assert.strictEqual(c.buy('tools').ok, true); assert.strictEqual(c.S.cash, 175);
  assert.strictEqual(c.buy('tools').ok, false); assert.strictEqual(c.S.cash, 175, 'no double buy');
  assert.strictEqual(c.padState('bay2'), 'open'); assert.strictEqual(c.bays(), 1);
  c.buy('bay2'); assert.strictEqual(c.bays(), 2);
});
test('pads: reputation-locked pads stay locked', () => {
  const c = mk(); buildAll(c, 'lounge'); c.S.rep = 0; c.S.cash = 1e9;
  assert.strictEqual(c.padState('glass'), 'locked'); assert.strictEqual(c.buy('glass').ok, false);
  assert.strictEqual(c.S.cash, 1e9);
});
test('pads: every pad can be built in order', () => {
  const c = mk(); buildAll(c);
  D.PADS.forEach(p => assert.strictEqual(c.padState(p.id), 'built', p.id));
});

// ---------- staff
test('staff: mechanics capped by bays (staff room), cost grows', () => {
  const c = mk(); c.S.cash = 1e9;
  assert.strictEqual(c.hire('mechanic').ok, false, 'no staff yet');
  buildAll(c, 'staff');
  const cap = c.staffCap('mechanic'); assert.strictEqual(cap, c.bays());
  const c1 = c.hireCost('mechanic');
  while (c.hire('mechanic').ok);
  assert.strictEqual(c.S.staff.mechanic, cap);
  assert.ok(c.hireCost('mechanic') > c1);
  assert.strictEqual(c.bayList().filter(b => b.staffed).length, c.bays());
});
test('upgrades: bulk price is the sum of single prices, milestones double', () => {
  const c = mk(); buildAll(c, 'lift'); c.S.cash = 1e9;
  const q = c.upgradeQuote('gear', 10);
  assert.strictEqual(c.upgradeQuote('gear', 'next').n, 10);
  let s = 0; for (let L = 1; L <= 10; L++) s += T.cost(60, 1.2, L);
  near(q.cost, Math.ceil(s), 1e-9);
  const before = c.S.cash; c.upgrade('gear', 10); assert.strictEqual(before - c.S.cash, q.cost);
  near(c.upMult('gear'), (1 + 0.05 * 10) * 2);
  c.S.cash = 1e12; c.upgrade('gear', 'max'); assert.strictEqual(c.S.up.gear, 25);
});

// ---------- restoration
test('restoration: buy a wreck, five stages pay parts, keep or sell', () => {
  const c = mk(); buildAll(c, 'resto'); c.S.cash = 1e6;
  assert.strictEqual(c.buyWreck('sprig').ok, true);
  assert.strictEqual(c.buyWreck('sprig').ok, false, 'one at a time');
  const after = c.S.cash; let guard = 0;
  while (!c.restoreReady() && guard++ < 100000) c.restoreWork(0.5);
  assert.ok(c.restoreReady());
  const parts = D.RESTORE.reduce((s, r) => s + Math.round(3000 * r.parts), 0);
  assert.strictEqual(after - c.S.cash, parts);
  const n = c.S.stock.length; c.finishRestore(false);
  assert.strictEqual(c.S.stock.length, n + 1, 'to stock'); assert.strictEqual(c.S.cars.length, 1, 'not in the collection');
  // economics: wreck + parts is less than the list price
  D.CARS.filter(x => x.forSale !== false).forEach(x => {
    const cost = Math.round(x.price * D.WRECK_PRICE) + D.RESTORE.reduce((s, r) => s + Math.round(x.price * r.parts), 0);
    assert.ok(cost < x.price * 0.6, x.id);
  });
});
test('restoration: kept cars join the collection', () => {
  const c = mk(); buildAll(c, 'resto'); c.S.cash = 1e6;
  c.buyWreck('haulwell'); while (!c.restoreReady()) c.restoreWork(1);
  c.finishRestore(true); assert.ok(c.S.cars.some(x => x.id === 'haulwell'));
});
test('restoration: with no cash for parts it waits', () => {
  const c = mk(); buildAll(c, 'resto'); c.S.cash = c.wreckPrice('sprig');
  c.buyWreck('sprig'); assert.strictEqual(c.S.cash, 0);
  c.restoreWork(100); assert.strictEqual(c.S.resto.stage, 0); assert.strictEqual(c.S.resto.work, 0);
  c.S.cash = 30; c.restoreWork(100); assert.strictEqual(c.S.resto.stage, 1); assert.strictEqual(c.S.cash, 0);
});

// ---------- dealership
test('dealership: stock is separate from the collection and is used up when sold', () => {
  const c = mk(); buildAll(c, 'show'); c.S.cash = 1e6;
  assert.strictEqual(c.buyStock('sprig').ok, true);
  assert.strictEqual(c.S.cars.length, 1); assert.strictEqual(c.S.stock.length, 1);
  let guard = 0; while (!c.S.buyers.length && guard++ < 100000) c.step(0.1);
  const b = c.S.buyers[0]; b.t = 2.5;
  const cash = c.S.cash, amt = c.sellTo(b.id);
  assert.ok(amt > 0); assert.strictEqual(c.S.stock.length, 0);
  near(c.S.cash - cash, amt);
  assert.strictEqual(c.sellTo(b.id), 0, 'sold once');
  assert.strictEqual(c.S.cars.length, 1, 'the collection is untouched');
});
test('dealership: collection buy at list price, needs reputation', () => {
  const c = mk(); c.S.cash = 1e7;
  assert.strictEqual(c.buyCar('regent').ok, false);
  assert.strictEqual(c.buyCar('sprig').ok, true); assert.strictEqual(c.S.cash, 1e7 - 3000);
  assert.strictEqual(c.buyCar('aurora').ok, false, 'earned only');
});

test('gallery: only collection cars, up to the spots', () => {
  const c = mk(); buildAll(c, 'gallery'); c.S.cash = 1e9;
  for (let i = 0; i < 7; i++) c.buyCar('sprig');
  const ok = c.S.cars.map(x => c.setGallery(x.uid, true).ok).filter(Boolean).length;
  assert.strictEqual(ok, 6); assert.ok(c.galleryIncome() > 0);
});

// ---------- customization
test('customization: saved per car, cosmetic vs performance', () => {
  const c = mk(); buildAll(c, 'custom'); c.S.cash = 1e6;
  c.buyCar('sprig'); const a = c.S.cars[0], b = c.S.cars[1];
  const s0 = c.driveStats(b.uid);
  assert.strictEqual(c.customize(b.uid, 'paint', 3).ok, true);
  assert.strictEqual(b.c.paint, 3); assert.strictEqual(a.c.paint, -1, 'other car unchanged');
  assert.deepStrictEqual(c.driveStats(b.uid), s0, 'paint does not change driving');
  assert.strictEqual(c.customize(b.uid, 'engine', 1).ok, true);
  assert.ok(c.driveStats(b.uid).top > s0.top && c.driveStats(b.uid).acc > s0.acc);
  assert.strictEqual(c.customize(b.uid, 'engine', 4).ok, false, 'max 3');
  const re = makeCore(JSON.parse(JSON.stringify(c.S)));
  assert.strictEqual(re.findCar(b.uid).c.paint, 3); assert.strictEqual(re.findCar(b.uid).c.engine, 1);
});

// ---------- races
test('races: checkpoints must be passed in order, all of them', () => {
  const c = mk();
  c.raceStart('sprint', 5);
  assert.strictEqual(c.raceCheckpoint(1), false, 'skipping');
  for (let i = 0; i < 4; i++) assert.ok(c.raceCheckpoint(i));
  assert.strictEqual(c.raceFinish(60), null, 'missed the last');
  assert.strictEqual(c.S.cash, 0);
  c.raceStart('sprint', 5); for (let i = 0; i < 5; i++) c.raceCheckpoint(i);
  assert.strictEqual(c.raceFinish(5), null, 'impossibly fast');
  c.raceStart('sprint', 5); for (let i = 0; i < 5; i++) c.raceCheckpoint(i);
  const r = c.raceFinish(34, [1, 2, 3]);
  assert.strictEqual(r.medal, 3); assert.ok(r.prize > 0); assert.strictEqual(r.gift, 'brawler');
  assert.strictEqual(c.S.races.sprint.best, 34); assert.deepStrictEqual(c.S.races.sprint.ghost, [1, 2, 3]);
  c.raceStart('sprint', 5); for (let i = 0; i < 5; i++) c.raceCheckpoint(i);
  const r2 = c.raceFinish(50); assert.strictEqual(r2.gift, null, 'gift once'); assert.strictEqual(c.S.races.sprint.best, 34);
  assert.strictEqual(c.S.cars.filter(x => x.id === 'brawler').length, 1);
  buildAll(c, 'show'); assert.strictEqual(c.listForSale(c.S.cars.find(x => x.id === 'brawler').uid).ok, false, 'prize cars stay');
});
test('races: the Ridge Circuit needs the grandstand', () => {
  const c = mk(); assert.strictEqual(c.raceStart('ridge', 8), false);
});

// ---------- contracts and reputation
test('contracts: three offered, progress counts after accepting, reward paid once', () => {
  const c = mk();
  assert.strictEqual(c.S.contracts.offer.length >= 2, true);
  assert.ok(c.S.contracts.offer.includes('serve5'));
  c.acceptContract('serve5');
  for (let k = 0; k < 5; k++) { const cu = c.S.cust.find(x => x.st === 'wait' || x.st === 'bay') || null; if (!c.bayList()[0].cust) { c.S.cust.push({ id: 900 + k, job: 'wash', vip: false, st: 'bay', t: 0, bay: 0, work: 0, model: 'sprig', col: '#fff', by: 'staff' }); } while (c.work(0, 1) < 1); c.S.cust = c.S.cust.filter(x => x.st !== 'pay'); }
  const before = c.S.cash; c.step(0.5);
  assert.strictEqual(c.S.contracts.done.serve5, 1); assert.ok(c.S.cash > before);
  const after = c.S.cash; run(c, 2); assert.ok(c.S.cash - after < 1000, 'not paid twice');
  assert.ok(!c.S.contracts.active.some(a => a.id === 'serve5'));
});
test('reputation: levels rise and raise pay', () => {
  const c = mk(); const m1 = c.payMult(false);
  c.S.rep = D.REP_LEVELS[4]; assert.strictEqual(c.repLevel(), 5);
  assert.ok(c.payMult(false) > m1);
  c.S.rep = 1e12; assert.strictEqual(c.repLevel(), D.REP_LEVELS.length);
});

// ---------- offline
test('offline: paid once, only from staff-run work, at 50%', () => {
  const t0 = 1e12;
  const c = mk(null, t0); c.S.cash = 1e5; buildAll(c, 'bay2');
  run(c, 5); c.touch();
  c.clock.t = t0 + 3600 * 1000;
  assert.strictEqual(c.welcomeBack().total, 0, 'no one works the bays: nothing earned');
  // (the welcome back above ran an hour at 50% with no staff: no money)
  const saved = JSON.parse(JSON.stringify(c.S));
  const d = mk(saved, t0 + 3600 * 1000); d.S.cash = 1e5; d.buy('mech1'); d.touch();
  d.clock.t += 7200 * 1000;
  const r = d.welcomeBack();
  assert.ok(r && r.total > 0); assert.strictEqual(r.eff, 0.5); assert.strictEqual(r.away, 7200);
  assert.strictEqual(d.welcomeBack(), null, 'second call pays nothing');
  const re = mk(JSON.parse(JSON.stringify(d.S)), d.clock.t);
  assert.strictEqual(re.welcomeBack(), null, 'a reload pays nothing');
});
test('offline: capped at 24 hours', () => {
  const c = mk(); c.S.cash = 1e5; buildAll(c, 'mech1'); c.touch();
  c.clock.t += 5 * 86400 * 1000;
  assert.strictEqual(c.welcomeBack().away, 86400);
});

// ---------- prestige
test('prestige: Founder Points from this company\'s earnings, collection kept', () => {
  const c = mk(); buildAll(c, 'show'); c.S.cash = 1e6; c.buyCar('vela');
  assert.strictEqual(c.prestige().ok, false, 'needs $1M earned');
  c.S.cycle = 4e6; c.S.life = 5e6;
  const g = c.prestigeGain(); assert.strictEqual(g, T.prestige(4e6, 1e6)); assert.strictEqual(g, 20);
  const r = c.prestige();
  assert.ok(r.ok); assert.strictEqual(c.S.fp, 20);
  assert.ok(c.S.cars.some(x => x.id === 'vela'), 'cars kept'); assert.strictEqual(c.S.cash, 0);
  assert.deepStrictEqual(c.S.built, {}); assert.strictEqual(c.S.cycle, 0); assert.strictEqual(c.S.life, 5e6);
  assert.strictEqual(c.S.stats.prestige, 1);
  assert.strictEqual(c.founderBuy('service').ok, true); assert.strictEqual(c.S.fp, 17);
  assert.ok(c.payMult(false) > 1.14);
});

// ---------- saves
test('save: round trip, migration, invalid data', () => {
  const c = mk(); c.S.cash = 1234; c.buy('tools');
  const s = JSON.parse(JSON.stringify(c.S));
  const re = makeCore(s); assert.strictEqual(re.S.cash, c.S.cash); assert.ok(re.has('tools'));
  assert.strictEqual(VERSION, 1);
  const bad = sanitize({ cash: -5, till: NaN, built: { nope: 1, tools: 1 }, cars: [{ id: 'nope' }, { id: 'vela', uid: 3, c: { engine: 99 } }], staff: { mechanic: 'x' }, races: { sprint: { best: 'q', ghost: [1, 'a', 2] } }, redeemed: new Array(300).fill('r').map((r, i) => r + i) });
  assert.strictEqual(bad.cash, 0); assert.strictEqual(bad.till, 0);
  assert.deepStrictEqual(bad.built, { tools: 1 });
  assert.ok(bad.cars.some(x => x.id === 'kettle'), 'the starter car always comes back');
  assert.strictEqual(bad.cars.find(x => x.id === 'vela').c.engine, 3);
  assert.strictEqual(bad.staff.mechanic, 0); assert.deepStrictEqual(bad.races.sprint.ghost, [1, 2]);
  assert.strictEqual(bad.redeemed.length, 200);
  [null, 'x', 5, [], { cars: 'no' }].forEach(x => assert.doesNotThrow(() => makeCore(x)));
});
test('save: the store keeps a backup and loads it when the main save is broken', () => {
  const mem = {}; global.localStorage = { getItem: k => mem[k] || null, setItem: (k, v) => { mem[k] = v; }, removeItem: k => { delete mem[k]; } };
  const T2 = require('../tycoon.js');   // reads localStorage lazily
  const st = T2.store('gearhead:v1', VERSION, require('./js/core.js').migrate);
  const c = mk(); c.S.cash = 50; st.save(c.S); c.S.cash = 60; st.save(c.S);
  mem['gearhead:v1'] = '{broken';
  assert.strictEqual(st.load().cash, 50);
  delete global.localStorage;
});

// ---------- hooks for the site wallet
test('perks: x2 doubles service, sale and restoration-sale pay, once', () => {
  const c = mk(); const m = c.payMult(false), s = c.saleMult();
  c.setPerks({ x2: true }); near(c.payMult(false), 2 * m); near(c.saleMult(), 2 * s);
  c.addBoost('b', 2, 60); near(c.payMult(false), 4 * m, 1e-9, 'boost is its own category');
  c.setPerks({ x2: true }); near(c.payMult(false), 4 * m, 1e-9, 'setting again does not stack');
  c.setPerks({}); near(c.payMult(false), 2 * m);
});
test('perks: auto-collect sends staff takings straight to cash', () => {
  const c = mk(); c.S.cash = 1e4; buildAll(c, 'mech1');
  run(c, 30); assert.ok(c.S.till > 0);
  const t = c.S.till, cash = c.S.cash; c.setPerks({ auto: true });
  assert.strictEqual(c.S.till, 0); near(c.S.cash, cash + t);
  run(c, 60); assert.strictEqual(c.S.till, 0); assert.ok(c.S.cash > cash + t);
  c.step(0.5); assert.ok(c.S.obj > 6 || D.OBJECTIVES[c.S.obj].id !== 'collect');
});
test('perks: speed makes every employee job 50% faster', () => {
  const c = mk(); assert.strictEqual(c.staffMult(), 1);
  c.setPerks({ speed: true }); assert.strictEqual(c.staffMult(), 1.5);
});
test('perks: VIP customers (about 1 in 5) pay more', () => {
  const c = mk(); c.setPerks({ vip: true }); c.S.cash = 1e6; buildAll(c, 'parking');
  run(c, 600);
  assert.ok(c.payMult(true) > c.payMult(false) * 2);
  const c2 = mk(); c2.setPerks({ vip: false }); run(c2, 300); assert.ok(!c2.S.cust.some(x => x.vip));
});
test('perks: offline 100%, 48 hours', () => {
  const c = mk(); assert.strictEqual(c.offlineEff(), 0.5); assert.strictEqual(c.offlineCap(), 86400);
  c.setPerks({ offline: true }); assert.strictEqual(c.offlineEff(), 1); assert.strictEqual(c.offlineCap(), 172800);
});
test('perks: the Founder\'s Car is in the collection only while on, and never sellable', () => {
  const c = mk(); buildAll(c, 'custom');
  assert.ok(!c.allCars().some(x => x.id === 'founder'));
  c.setPerks({ car: true });
  const f = c.allCars().find(x => x.id === 'founder'); assert.ok(f);
  assert.strictEqual(c.listForSale(f.uid).ok, false);
  c.S.cash = 1e9; assert.strictEqual(c.customize(f.uid, 'paint', 2).ok, false);
  assert.ok(c.driveStats(f.uid).top > c.driveStats(1).top);
  const s = JSON.parse(JSON.stringify(c.S)); assert.ok(!s.cars.some(x => x.id === 'founder'), 'never saved');
  c.setPerks({}); assert.ok(!c.allCars().some(x => x.id === 'founder'));
});
test('boosts: same id extends, real-time expiry, offline counts down', () => {
  const c = mk();
  c.addBoost('rush', 2, 60); c.addBoost('rush', 2, 60);
  near(c.activeBoosts()[0].left, 120); assert.strictEqual(c.boostMult(), 2);
  c.clock.t += 121 * 1000; assert.strictEqual(c.boostMult(), 1); assert.strictEqual(c.activeBoosts().length, 0);
  c.step(0.1); assert.ok(!c.S.boosts.rush, 'removed');
  c.addBoost('x', 3, 3600); c.touch(); c.clock.t += 7200 * 1000; c.welcomeBack();
  assert.strictEqual(c.boostMult(), 1, 'ran out while away');
  assert.strictEqual(c.addBoost('bad', -1, 5), false); assert.strictEqual(c.addBoost('bad', 2, 0), false);
});
test('cashFor, grant: grant is cash only, not Founder Points value', () => {
  const c = mk();
  near(c.cashFor(100), 100 * 0.5);
  c.S.life = 3000; near(c.cashFor(100), 100 * 1.5);
  const cy = c.S.cycle, life = c.S.life;
  assert.strictEqual(c.grant(500, 'test'), 500); assert.strictEqual(c.S.cash, 500);
  assert.strictEqual(c.S.cycle, cy); assert.strictEqual(c.S.life, life);
  assert.strictEqual(c.grant(-5), 0); assert.strictEqual(c.grant(NaN), 0); assert.strictEqual(c.grant(Infinity), 0);
});
test('skipTime: runs the business at 100% and reports', () => {
  const c = mk(); c.S.cash = 1e4; buildAll(c, 'mech1'); c.setPerks({ auto: true });
  const r = c.skipTime(600);
  assert.strictEqual(r.eff, 1); assert.ok(r.total > 0); assert.ok(r.by.service > 0);
});
test('redeem: runs once per id, keeps the last 200, saved', () => {
  const c = mk(); let n = 0;
  assert.strictEqual(c.redeem('r1', () => n++), true); assert.strictEqual(c.redeem('r1', () => n++), false);
  assert.strictEqual(n, 1); assert.ok(c.redeemed.includes('r1'));
  for (let i = 0; i < 250; i++) c.redeem('k' + i);
  assert.strictEqual(c.redeemed.length, 200); assert.ok(!c.redeemed.includes('r1'));
  const re = makeCore(JSON.parse(JSON.stringify(c.S))); assert.strictEqual(re.redeem('k249'), false);
});
test('perks are not saved', () => {
  const c = mk(); c.setPerks({ x2: true, car: true });
  const s = JSON.stringify(c.S); assert.ok(!/"x2"|"perks"/.test(s));
  assert.strictEqual(makeCore(JSON.parse(s)).perks.x2, false);
});

// ---------- pacing (the balance bot's targets, short form)
test('pacing: a busy player buys the first pad within 2 minutes and a mechanic within 4', () => {
  const c = mk(); let t = 0, pad = 0, mech = 0;
  while (t < 300 && !mech) {
    const bl = c.bayList(); bl.forEach(b => { if (b.cust && !b.staffed) c.work(b.i, 0.1); });
    c.step(0.1); t += 0.1; c.collect();
    for (const id of ['tools', 'bay2', 'mech1']) if (c.padState(id) === 'open' && c.S.cash >= c.padCost(id)) { c.buy(id); if (id === 'tools') pad = t; if (id === 'mech1') mech = t; }
  }
  assert.ok(pad > 0 && pad < 120, 'tools at ' + pad); assert.ok(mech > 0 && mech < 240, 'mechanic at ' + mech);
});

console.log(pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
