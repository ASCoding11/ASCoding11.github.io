/* Idle Garage Tycoon core tests:  node e63334287a3deaa3/gearhead/test.js
   They run the business (js/core.js) with no page: costs, pads, services, staff, restoration, the dealership,
   customization, races, contracts, reputation, offline earnings, prestige, saves and the site-wallet hooks. */
'use strict';
const assert = require('assert');
const T = require('../tycoon.js');
const D = require('./js/data.js');
const { makeCore, makeSaver, sanitize, migrate, VERSION } = require('./js/core.js');
require('../tycoon-jobs.js').now = () => new Date(2026, 11, 20, 12).getTime();   // today's jobs change with the date; a test must not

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
  assert.strictEqual(c.S.cash, 15); assert.strictEqual(c.S.stats.serve, 1);
  assert.strictEqual(c.work(0, 1), -1, 'the paid car leaves the bay; no double pay');
  assert.strictEqual(c.S.cash, 15);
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
  c.S.cash = 14; assert.strictEqual(c.buy('tools').ok, false); assert.strictEqual(c.S.cash, 14, 'nothing taken');
  c.S.cash = 200; assert.strictEqual(c.buy('tools').ok, true); assert.strictEqual(c.S.cash, 185);
  assert.strictEqual(c.buy('tools').ok, false); assert.strictEqual(c.S.cash, 185, 'no double buy');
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
  const G = D.UPGRADES.find(u => u.id === 'gear');
  let s = 0; for (let L = 1; L <= 10; L++) s += T.cost(G.c0, G.g, L);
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
test('gallery: each different car on show adds to all income, by rarity; a second one of the same car and the founder car add nothing', () => {
  const c = mk(), on = id => { c.S.cash = 1e18; const r = c.buyCar(id); assert.ok(r.ok, id); const x = c.S.cars[c.S.cars.length - 1]; return x; };
  const show = id => D.RARITY[c.D.CARS.filter(x => x.id === id)[0].rar].show / 100;
  const early = on('sprig'); assert.strictEqual(c.showBonus([early]), 0); assert.strictEqual(c.showGain(), 0); assert.strictEqual(c.showBest().ok, false);
  buildAll(c, 'gallery');
  const pay = c.payMult(), sale = c.saleMult(), mult = c.carMult();
  assert.ok(c.setGallery(early.uid, true).ok); const s1 = show('sprig');
  assert.ok(s1 > 0 && Math.abs(c.showBonus() - s1) < 1e-9); assert.ok(Math.abs(c.carMult() - mult - s1) < 1e-9);
  assert.ok(c.payMult() > pay, 'pay'); assert.ok(c.saleMult() > sale, 'sales');
  const twin = on('sprig'), vis = c.galleryIncome(), m2 = c.carMult(); assert.ok(c.setGallery(twin.uid, true).ok);
  assert.ok(Math.abs(c.carMult() - m2) < 1e-9, 'a second one adds nothing'); assert.ok(c.galleryIncome() > vis, 'but visitors still pay for it');
  assert.ok(D.RARITY.every((r, i) => r.show >= 1 && (!i || r.show >= D.RARITY[i - 1].show)), 'a rarer car never adds less');
});
test('gallery: "show my best cars" fills it with the rarest, one of each first, and never lowers the bonus', () => {
  const c = mk(); buildAll(c, 'gallery');
  const buy = id => { c.S.cash = 1e18; return c.buyCar(id).ok; }, ids = c.D.CARS.map(x => x.id).filter(buy).slice(0, 40);
  assert.ok(ids.length >= 7, ids.length + ' cars to choose from'); assert.ok(buy(ids[0]) && buy(ids[ids.length - 1]), 'second ones');
  c.S.cars.slice(0, 3).forEach(x => c.setGallery(x.uid, true));
  const was = c.showBonus(), gain = c.showGain(), r = c.showBest(); assert.ok(r.ok); assert.strictEqual(r.n, c.gallerySpots());
  assert.ok(Math.abs(c.showBonus() - was - gain) < 1e-9); assert.strictEqual(c.showGain(), 0);
  const shown = c.onShow(); assert.strictEqual(shown.length, 6); assert.strictEqual(new Set(shown.map(x => x.id)).size, 6, 'no car twice while others wait');
  const rar = id => c.D.CARS.filter(x => x.id === id)[0].rar, low = Math.min(...shown.map(x => rar(x.id)));
  c.S.cars.filter(x => !x.gal).forEach(x => assert.ok(rar(x.id) <= low || shown.some(y => y.id === x.id), x.id));
  const uids = shown.map(x => x.uid).join(); c.showBest(); assert.strictEqual(c.onShow().map(x => x.uid).join(), uids, 'a second press changes nothing');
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
test('races: the prize is worth so many seconds of what the business makes now, and never less than the old one', () => {
  const lap = (c, id, t) => { c.raceStart(id, 3); for (let i = 0; i < 3; i++) c.raceCheckpoint(i); return c.raceFinish(t).prize; }, R = D.RACES[0], a = mk(); lap(a, 'sprint', 50); const small = lap(a, 'sprint', 50); assert.ok(small >= R.prize);
  const b = mk(); b.S.cash = 1e15; buildAll(b, 'hypershow'); lap(b, 'sprint', 50); const live = b.liveRate(), p = lap(b, 'sprint', 50); near(p, R.secs * live * 2, 0.01, 'bronze, with the grandstand'); near(lap(b, 'sprint', 35), p * 2.5, 0.01, 'gold');
  // gold laps back to back (a lap and the drive back to the arch) add less than the business itself makes, on either track
  D.RACES.forEach(r => assert.ok(r.secs * 2.5 * (r.id === 'ridge' ? 1 : 2) < r.gold + 22, r.id));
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
test('contracts: one for the garage, one for the dealership, and never more than one about racing or the collection', () => {
  const kind = id => D.CONTRACTS.find(c => c.id === id).kind, grp = id => D.CON_GROUP[kind(id)], side = c => c.S.contracts.offer.concat(c.S.contracts.active.map(a => a.id)).filter(id => grp(id) === 'side');
  D.CONTRACTS.forEach(c => assert.ok(D.CON_GROUP[c.kind] && D.CON_PAY[D.CON_GROUP[c.kind]] > 0, c.kind));
  for (let l = 0; l < D.REP_LEVELS.length; l++) {
    const c = mk(); buildAll(c, 'track'); c.S.rep = D.REP_LEVELS[l]; for (let k = 0; k < 25; k++) {
      c.S.contracts.rest = 0; run(c, 1); assert.ok(side(c).length <= 1, 'level ' + (l + 1) + ': ' + side(c)); const n = c.S.contracts.offer.concat(c.S.contracts.active.map(a => a.id)).map(grp); assert.strictEqual(new Set(n).size, n.length, 'one of each: ' + n); assert.ok(n.includes('garage'), 'always one the garage does');
      const id = c.S.contracts.offer[k % c.S.contracts.offer.length]; c.S.contracts.done[id] = (c.S.contracts.done[id] || 0) + 1; if (k % 3) c.S.contracts.offer = c.S.contracts.offer.filter(x => x !== id); else c.acceptContract(id); if (c.S.contracts.active.length) { c.dropContract(c.S.contracts.active[0].id); }
    }
  }
  // a save with three of them on offer shows one, and one it had taken stays
  const c = mk(); c.S.rep = 1e9; const ids = D.CONTRACTS.filter(x => D.CON_GROUP[x.kind] === 'side').map(x => x.id).slice(0, 4); c.S.contracts = { offer: ids.slice(0, 3), active: [], done: {} }; const a = mk(JSON.parse(JSON.stringify(c.S))); run(a, 1); assert.deepStrictEqual(side(a), [ids[0]]);
  c.S.contracts = { offer: ids.slice(0, 2), active: [{ id: ids[3], n: 0 }], done: {} }; const b = mk(JSON.parse(JSON.stringify(c.S))); run(b, 1); assert.deepStrictEqual(side(b), [ids[3]]); assert.strictEqual(b.S.contracts.active.length, 1);
});
test('contracts: after one is done the next offers take D.CON_REST seconds, over a reload too', () => {
  const c = mk(); buildAll(c, 'show'); run(c, 1); const id = c.S.contracts.offer.find(x => D.CON_GROUP[D.CONTRACTS.find(q => q.id === x).kind] === 'garage'); assert.ok(c.acceptContract(id).ok); c.S.contracts.active[0].n = 1e6; run(c, 1);
  assert.ok(c.S.contracts.done[id] === 1); const n = c.S.contracts.offer.length; run(c, D.CON_REST / 2); assert.strictEqual(c.S.contracts.offer.length, n, 'not yet');
  const d = mk(JSON.parse(JSON.stringify(c.S))); run(d, D.CON_REST / 2 - 5); assert.strictEqual(d.S.contracts.offer.length, n, 'nor after a reload'); run(d, 8); assert.ok(d.S.contracts.offer.length > n);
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
test('offline: capped at 3 hours', () => {
  const c = mk(); c.S.cash = 1e5; buildAll(c, 'mech1'); c.touch();
  c.clock.t += 5 * 86400 * 1000;
  assert.strictEqual(c.welcomeBack().away, 3 * 3600);
});

test('offline: the foreman puts aside his share of the away pay and no more, and never touches what you left', () => {
  const away = (cash, h, i) => { const c = crew(mk(), 'foreman'); c.foreAnswer(i); run(c, 300); c.setAuto('resto', false); c.S.obj = D.OBJECTIVES.length; c.S.cash = cash; c.pot0 = c.S.auto.pot; c.touch(); c.clock.t += h * 3600e3; const r = c.welcomeBack(); c.r = r; return c; };
  [[1e7, 1, 0], [1e7, 3, 1], [0, 3, 2], [1e9, 0.2, 1]].forEach(([cash, h, i]) => { const c = away(cash, h, i), r = c.r; assert.ok(r.total > 0 && r.fore <= r.total * D.FOREMAN.budgets[i] + 1e-6, r.fore / r.total); near(c.S.cash + c.S.till, cash + r.till + r.total - r.fore, 1e-6); });
  assert.ok(away(1e7, 3, 1).r.buys > 0, 'he did buy'); const off = away(1e7, 3, -1); assert.ok(off.r.fore === 0 && Math.abs(off.S.cash + off.S.till - 1e7 - off.r.till - off.r.total) < 1, 'switched off he takes nothing');
});

// ---------- prestige
test('prestige: Founder Points from everything earned, collection kept', () => {
  const c = mk(); buildAll(c, 'show'); c.S.cash = 1e6; c.buyCar('vela');
  assert.strictEqual(c.prestige().ok, false, 'needs $1M earned');
  c.S.cycle = 31e6; c.S.life = 32e6;
  const g = c.prestigeGain(); assert.strictEqual(g, 20, '10 x the fifth root of ($32M / $1M)');
  const r = c.prestige();
  assert.ok(r.ok); assert.strictEqual(c.S.fp, 20); assert.strictEqual(c.S.fpAll, 20);
  assert.ok(c.S.cars.some(x => x.id === 'vela'), 'cars kept'); assert.strictEqual(c.S.cash, 0);
  assert.deepStrictEqual(c.S.built, {}); assert.strictEqual(c.S.cycle, 0); assert.strictEqual(c.S.life, 32e6);
  assert.strictEqual(c.S.stats.prestige, 1);
  assert.strictEqual(c.founderBuy('service').ok, true); assert.strictEqual(c.S.fp, 17);
  assert.strictEqual(c.S.fpAll, 20, 'spending points does not lower the bonus');
  near(c.payMult(false), 1.15 * (1 + D.LEGACY * 20) * (1 + D.CAR_BONUS));   // (the Vela counts too)
});
test('prestige: points grow with the fifth root of everything earned, so a company adds points only by going past the ones before it', () => {
  const c = mk(), at = v => { c.S.life = v; return c.prestigeGain(); };
  assert.strictEqual(at(999999), 9); assert.strictEqual(c.prestige().ok, false);
  assert.deepStrictEqual([1e6, 1e11, 1e16, 1e21].map(at), [10, 100, 1000, 10000]);
  c.S.life = 1e11; near(c.foundNeed(), 0); assert.ok(c.prestige().ok); assert.strictEqual(c.S.fpAll, 100); assert.strictEqual(c.prestigeGain(), 0, 'nothing for founding again at once');
  near(c.foundNeed(), 1e6 * Math.pow(11, 5) - 1e11); assert.strictEqual(c.prestige().ok, false);
  c.S.life += c.foundNeed() * 1.0001; assert.strictEqual(c.prestigeGain(), D.FOUND_MIN); assert.ok(c.prestige().ok);
});
test('prestige: every Founder Point ever earned adds D.LEGACY to all income, for good', () => {
  const c = mk(); c.S.life = 1e11; const base = c.payMult(false), sale = c.saleMult();
  const f = c.foundInfo(); assert.strictEqual(f.fp, 100); assert.strictEqual(f.now, 1); near(f.after, 1 + D.LEGACY * 100); assert.ok(f.ok && f.worth && f.great);
  c.prestige();
  near(c.legacyMult(), 3); near(c.payMult(false), base * 3); near(c.saleMult(), sale * 3);
  // a second company: the prompt waits until the jump is worth it
  c.S.life = 1e6 * Math.pow(11, 5) * 1.0001; let g = c.foundInfo(); assert.ok(g.ok && !g.worth, 'can found, but +10 points on 100 is a small jump'); near(g.gain, (1 + D.LEGACY * 110) / 3);
  c.S.life = 32e11 * 1.0001; g = c.foundInfo(); assert.ok(g.ok && !g.worth, 'x1.67 is not worth it yet'); near(g.gain, 5 / 3);
  c.S.life = 1e6 * Math.pow(25, 5) * 1.0001; g = c.foundInfo(); assert.ok(g.worth && !g.great, 'from x2 it is'); near(g.gain, 2);
  c.prestige(); assert.strictEqual(c.S.fpAll, 250); near(c.legacyMult(), 6); assert.strictEqual(c.S.stats.prestige, 2);
  // offline pay and the parts works use the same multiplier
  const d = mk(); buildAll(d, 'hq'); const r0 = d.divisionRate('hq'); d.S.fpAll = 50; near(d.divisionRate('hq'), r0 * 2);
  const n = mk().foundInfo(); assert.strictEqual(n.need, 1e6); assert.strictEqual(n.pct, 0); assert.ok(!n.ok);
});
test('the longer game: a save from before it keeps its points, the ones it had waiting, its prices and its staff', () => {
  const old = { v: VERSION, cash: 5e9, life: 3e10, cycle: 1e10, rep: 3e4, fp: 40, fpAll: 140, stats: { prestige: 2 }, cycleN: 2, staff: { mechanic: 3, cashier: 2 }, built: { tools: 1, bay2: 1, hypershow: 1, coast: 1, marina: 1, museum: 1 } };
  const c = mk(JSON.parse(JSON.stringify(old)));
  assert.strictEqual(c.S.fp, 40); assert.strictEqual(c.S.fpAll, 140); near(c.legacyMult(), 1 + D.LEGACY * 140);
  assert.strictEqual(c.prestigeGain(), 100, 'the 100 points the old rule had ready');
  // this company keeps the prices it saw yesterday, the old order and no new reputation gates
  assert.strictEqual(c.padCost('tower'), 1.2e9); assert.strictEqual(c.padCost('valley'), 80e9); c.S.rep = 0; assert.strictEqual(c.padState('tower'), 'open'); assert.strictEqual(c.padState('arena'), 'open'); assert.strictEqual(c.padState('giga'), 'hidden');
  near(c.divisionBase('museum'), 60e12 / 1000, 1e-6, 'and what its buildings pay');
  // through a save and a reload, and until it founds the next company
  const d = mk(JSON.parse(JSON.stringify(c.S))); assert.strictEqual(d.prestigeGain(), 100); assert.strictEqual(d.padCost('tower'), 1.2e9);
  assert.ok(d.prestige().ok); assert.strictEqual(d.S.fpAll, 240); assert.strictEqual(d.padCost('tower'), D.PADS.find(p => p.id === 'tower').cost); assert.strictEqual(d.prestigeGain(), 0);
  // a save that could not found yet starts level: nothing waiting, nothing owed, and a new game is not an old one
  const e = mk({ v: VERSION, life: 5e5, cycle: 5e5 }); assert.ok(e.prestigeGain() < D.FOUND_MIN); assert.strictEqual(mk().S.oldRun, 0); assert.strictEqual(mk().padCost('tower'), 5e9);
  // helpers hired past the max with the old Extra Hands stay, and count as the pass's own
  assert.strictEqual(c.S.staff.cashier, 2); c.setPerks({ crew1: true }); assert.strictEqual(c.staffCount('cashier'), 2); c.setPerks({ crew1: true, crew2: true }); assert.strictEqual(c.staffCount('cashier'), 3);
});
test('prestige: a new company starts clean (no old gift box, rate or combo)', () => {
  const c = mk(); buildAll(c, 'tower'); run(c, 60); c.gift = { spot: 0, amt: 1e12, t: 0 }; c.combo.n = 9; c.S.cycle = 1e12;
  assert.ok(c.liveRate() > 1e6);
  c.prestige();
  assert.strictEqual(c.gift, null); assert.strictEqual(c.openGift(), 0); assert.strictEqual(c.combo.n, 0);
  assert.strictEqual(c.divisionIncome(), 0); assert.strictEqual(c.liveRate(), 0.5); assert.strictEqual(c.rate, 0);
  assert.ok(c.incomeBy().every(x => x.rate === 0));
});
test('founder upgrades: Loyal crew starts each company staffed, Fast hands speeds all work', () => {
  const c = mk(); c.S.fp = 100; c.S.fpAll = 100; const w = c.workMult(), st = c.staffMult();
  assert.ok(c.founderBuy('crew').ok); assert.strictEqual(c.S.fp, 88);
  assert.strictEqual(c.S.staff.mechanic, 1); assert.strictEqual(c.S.staff.cashier, 1); assert.ok(c.has('mech1') && c.has('cashier'));
  assert.strictEqual(c.founderBuy('crew').ok, false, 'one level');
  assert.ok(c.founderBuy('hands').ok && c.founderBuy('hands').ok); assert.strictEqual(c.S.fp, 88 - 4 - 8);
  near(c.workMult(), w * 1.2); near(c.staffMult(), st * 1.2);
  c.S.cycle = 1e6; c.prestige();
  assert.strictEqual(c.S.staff.mechanic, 1); assert.strictEqual(c.S.staff.cashier, 1); assert.deepStrictEqual(c.S.built, { mech1: 1, cashier: 1 });
  assert.strictEqual(c.padState('tools'), 'open'); const till = c.S.till; run(c, 40); assert.ok(c.S.till + c.S.cash > till, 'the crew earns with no input');
});

// ---------- divisions: the big buildings pay by the second, and each new one out-earns everything before it
test('divisions: a building pays its price back in its pay time, into the register', () => {
  const ids = new Set(D.PADS.map(p => p.id)); D.DIVISIONS.forEach(d => assert.ok(ids.has(d.id) && d.pay > 0, d.id));
  const c = mk(); assert.strictEqual(c.divisionIncome(), 0); assert.strictEqual(c.divisionRate('track'), 0, 'not built');
  buildAll(c, 'track'); const pad = D.PADS.find(p => p.id === 'track');
  near(c.divisionBase('track'), pad.cost / 300); near(c.divisionRate('track'), pad.cost / 300); near(c.divisionIncome(), c.divisionRate('track'));
  const d = mk(); d.S.built.track = 1; d.S.cust = []; const t0 = d.S.till; run(d, 10); near(d.S.till - t0, c.divisionRate('track') * 10, 1e-3);
  assert.ok(d.S.cycle > 0, 'counts as earned');
});
test('divisions: each one earns more than all the older ones together', () => {
  let sum = 0;
  D.DIVISIONS.forEach((d, i) => {
    const r = D.PADS.find(p => p.id === d.id).cost / d.pay;
    if (i) assert.ok(r > sum * 1.4, d.id + ' ' + r.toFixed(0) + ' vs all before ' + sum.toFixed(0));
    sum += r;
  });
  const c = mk(); buildAll(c); run(c, 240);
  const by = c.incomeBy(), top = by.slice().sort((a, b) => b.rate - a.rate)[0];
  assert.strictEqual(top.id, 'arena'); assert.ok(top.share > 0.5, 'the newest division is most of the income: ' + top.share.toFixed(2));
  assert.ok(by.find(x => x.id === 'garage').share < 0.01, 'the garage is small change by then');
  near(by.reduce((a, x) => a + x.share, 0), 1, 1e-6);
});
test('divisions: Brand licensing (needs the HQ) raises them all; the headquarters adds 10% as before', () => {
  const c = mk(); buildAll(c, 'track'); const r = c.divisionRate('track');
  c.S.cash = 1e12; assert.strictEqual(c.upgrade('brand', 1).ok, false, 'locked before the HQ'); c.S.cash = 0;
  buildAll(c, 'hq'); near(c.divisionRate('track'), r * 1.1);
  c.S.cash = 1e12; assert.ok(c.upgrade('brand', 4).ok !== false); near(c.divisionRate('track'), r * 1.1 * 1.2);
  near(c.divisionRate('hq'), D.PADS.find(p => p.id === 'hq').cost / 100 * 1.1 * 1.2);
});
test('income shares: right within ten seconds of a reload, and in step with the income figure', () => {
  const c = mk(); buildAll(c, 'hq'); run(c, 120); const re = mk(JSON.parse(JSON.stringify(c.S))); run(re, 10);
  const sum = re.incomeBy().reduce((a, d) => a + d.rate, 0); assert.ok(sum > re.rate * 0.7 && sum < re.rate * 1.3, sum + ' against ' + re.rate);
});
test('upgrades: no promise of a doubling past the last level', () => {
  const c = mk(); buildAll(c, 'sign'); c.S.up.gear = 24; assert.strictEqual(c.upgradeQuote('gear', 1).next, 25); c.S.up.gear = 25; assert.strictEqual(c.upgradeQuote('gear', 1).next, 0);
});
test('income shares: departments appear as they are built', () => {
  const c = mk(); assert.deepStrictEqual(c.incomeBy().map(x => x.id), ['garage']);
  park(c); finish(c); run(c, 3); assert.ok(c.incomeBy()[0].rate > 0 && c.incomeBy()[0].share === 1);
  buildAll(c, 'track'); assert.deepStrictEqual(c.incomeBy().map(x => x.id), ['garage', 'dealer', 'gallery', 'parts', 'track'].filter(id => id === 'garage' || id === 'track' || c.has(id === 'dealer' ? 'show' : id)));
});
test('Motor Valley: seven more buildings in a chain after the marina, each far dearer', () => {
  const v = D.PADS.filter(p => p.stage === 7); assert.deepStrictEqual(v.map(p => p.id), ['valley', 'studio', 'plant', 'tunnel', 'museum', 'giga', 'arena']);
  assert.deepStrictEqual(v[0].need, ['marina']); v.forEach((p, i) => { if (i) { assert.deepStrictEqual(p.need, [v[i - 1].id]); assert.ok(p.cost >= v[i - 1].cost * 4); } assert.ok(p.big && p.district === 'valley'); });
  const c = mk(); buildAll(c, 'estate'); assert.strictEqual(c.padState('valley'), 'hidden');
  buildAll(c, 'marina'); assert.strictEqual(c.padState('valley'), 'open'); assert.strictEqual(c.padState('studio'), 'hidden');
});
test('gifts and lucky tips are sized by what the business earns now, not by lifetime earnings', () => {
  const c = mk(); c.S.life = 1e15; c.S.cust = []; park(c, 'wash', { lucky: true }); const cash = c.S.cash; finish(c);
  assert.ok(c.S.cash - cash < 1e4, 'a new company with a rich past gets a small tip: ' + (c.S.cash - cash));
  const d = mk(); buildAll(d, 'hq'); d.S.cust = []; near(d.liveRate(), Math.max(d.rate, d.divisionIncome()));
  park(d, 'wash', { lucky: true }); const cd = d.S.cash; finish(d); assert.ok(d.S.cash - cd >= d.divisionIncome() * D.LUCKY.tip);
});
test('saves: a save from before the Founder bonus gets it from its points, spent and unspent', () => {
  const old = mk(); old.S.fp = 7; old.S.fpUp = { service: 2, garage: 1 }; const o = JSON.parse(JSON.stringify(old.S)); delete o.fpAll;
  const spent = ['service', 'garage'].reduce((a, id) => { const f = D.FOUNDER.find(x => x.id === id), L = o.fpUp[id]; return a + f.base * L * (L + 1) / 2; }, 0);
  const re = makeCore(o); assert.strictEqual(re.S.fpAll, 7 + spent); assert.strictEqual(re.S.fp, 7);
  near(re.legacyMult(), 1 + D.LEGACY * (7 + spent));
  const keep = makeCore(Object.assign({}, o, { fpAll: 500 })); assert.strictEqual(keep.S.fpAll, 500);
  assert.strictEqual(makeCore(null).S.fpAll, 0); assert.strictEqual(sanitize({ fpAll: 'x', fp: -3 }).fpAll, 0);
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
  const st = T2.store('gearhead:v2', VERSION, require('./js/core.js').migrate);
  const c = mk(); c.S.cash = 50; st.save(c.S); c.S.cash = 60; st.save(c.S);
  mem['gearhead:v2'] = '{broken';
  assert.strictEqual(st.load().cash, 50);
  delete global.localStorage;
});

// a browser's storage, for the tests that need two pages on one save
function withStorage(fn) {
  const mem = {}; global.localStorage = { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } };
  try { fn(mem); } finally { delete global.localStorage; T.stale = false; T.tabOk = () => true; }
}
const open = () => { const store = T.store('gearhead:v2', VERSION, migrate), core = mk(store.load()), saver = makeSaver(store, core); return { store, core, saver }; };
test('save: a pasted save code replaces the game, and the page closing cannot write the old one back', () => {
  withStorage(() => {
    const rich = mk(); rich.S.cash = 1e9; buildAll(rich, 'expand');
    const page = open(), code = page.store.exportText(rich.S); page.core.S.cash = 5; page.saver.save();
    assert.strictEqual(page.saver.replace('not a code'), false);
    page.core.S.cash = 6; assert.strictEqual(page.saver.save(), true, 'a bad code changes nothing');
    assert.strictEqual(page.saver.replace(code), true);
    page.saver.save();   // the page saves as it closes, and its loop may still tick
    const next = open(); assert.strictEqual(next.core.builtCount(), rich.builtCount()); assert.strictEqual(next.core.S.cash, rich.S.cash);
    next.saver.wipe(); next.saver.save(); assert.strictEqual(open().core.builtCount(), 0, 'and a reset stays reset');
  });
});
test('save: with two tabs open, the older one cannot write over cash paid for in the newer one', () => {
  withStorage(() => {
    const a = open(); T.oneTab(a.store); a.core.S.cash = 10; assert.strictEqual(a.saver.save(), true);
    const b = open(); T.oneTab(b.store); b.core.redeem('paid-1', c => c.grant(5e12, 'Cash Vault')); assert.strictEqual(b.saver.save(), true);
    a.core.S.cash = 11; assert.strictEqual(a.saver.save(), false, 'the older tab stopped saving');
    const c = open(); assert.strictEqual(c.core.S.cash, 5e12 + 10); assert.ok(c.core.S.redeemed.includes('paid-1'));
  });
});
test('save: the clock set back and forward again does not pay for the same hours twice', () => {
  const c = mk(); c.S.cash = 1e5; buildAll(c, 'mech1'); c.touch(); const t0 = c.clock.t;
  c.clock.t = t0 - 5 * 3600e3; assert.strictEqual(c.welcomeBack(), null); c.touch();
  c.clock.t = t0 + 1000; assert.strictEqual(c.welcomeBack(), null, 'only a second has passed');
  c.clock.t = t0 - 30 * 86400e3; c.touch(); c.clock.t += 3600e3; assert.strictEqual(c.welcomeBack().away, 3600, 'a clock that was a month fast is forgiven');
});

// ---------- hooks for the site wallet
test('perks: x2 doubles service, sale and restoration-sale pay, once', () => {
  const c = mk(); const m = c.payMult(false), s = c.saleMult();
  c.setPerks({ x2: true }); near(c.payMult(false), 2 * m); near(c.saleMult(), 2 * s);
  c.addBoost('b', 2, 60); near(c.payMult(false), 4 * m, 1e-9, 'boost is its own category');
  c.setPerks({ x2: true }); near(c.payMult(false), 4 * m, 1e-9, 'setting again does not stack');
  c.setPerks({}); near(c.payMult(false), 2 * m);
});
test('perks: mega is another x2, x4 with x2; unknown keys are harmless', () => {
  const c = mk(); const m = c.payMult(false), s = c.saleMult();
  c.setPerks({ mega: true }); near(c.payMult(false), 2 * m); near(c.saleMult(), 2 * s);
  c.setPerks({ mega: true, x2: true, nonsense: true, crew9: 1 }); near(c.payMult(false), 4 * m); near(c.saleMult(), 4 * s);
  assert.strictEqual(c.perks.nonsense, undefined);
});
test('Extra Hands: a free helper more in every open role, at once, never past what was hired', () => {
  const c = mk(); c.S.cash = 1e15; buildAll(c, 'foreman');
  const base = {}; D.STAFF.forEach(st => { base[st.id] = c.staffCap(st.id); assert.strictEqual(base[st.id], c.staffBase(st.id)); });
  assert.ok(base.cashier === 1 && base.foreman === 1);
  // fill the cashier to the cap: the next hire is refused
  while (c.S.staff.cashier < base.cashier) assert.ok(c.hire('cashier').ok);
  assert.strictEqual(c.hire('cashier').ok, false);
  const cash = c.S.cash; c.setPerks({ crew1: true }); assert.strictEqual(c.crewExtra(), 1); assert.strictEqual(c.staffCap('cashier'), base.cashier, 'the max you can hire stays');
  assert.strictEqual(c.staffCount('cashier'), base.cashier + 1); assert.strictEqual(c.S.cash, cash, 'and costs nothing'); assert.strictEqual(c.hire('cashier').ok, false);
  c.setPerks({ crew1: true, crew2: true, crew3: true }); assert.strictEqual(c.staffCount('foreman'), base.foreman + 3);
  // a role that is not open yet stays shut, whatever the passes
  const shut = D.STAFF.filter(st => !c.staffBase(st.id))[0]; if (shut) assert.strictEqual(c.staffCount(shut.id), 0);
  // the passes' helpers are never saved, so losing the passes takes only them
  assert.strictEqual(c.S.staff.cashier, base.cashier); c.setPerks({}); assert.strictEqual(c.staffCount('cashier'), base.cashier);
});
test('staff caps: mechanics past the bays are assistants (+25% work each)', () => {
  const c = mk(); c.S.cash = 1e15; buildAll(c, 'staff');
  while (c.S.staff.mechanic < c.staffCap('mechanic')) assert.ok(c.hire('mechanic').ok);
  near(c.mechAssist(), 1); assert.strictEqual(c.S.staff.mechanic, c.bays());
  c.setPerks({ crew1: true, crew2: true });
  near(c.mechAssist(), 1.5); assert.strictEqual(c.helpers().filter(h => h.role === 'mechanic').length, c.bays(), 'assistants never slack');
});
test('parts works: every worker, every level of training and Turbo Crew sell more kits', () => {
  const made = (n, lv, perks) => { const c = mk(); buildAll(c, 'hq'); c.S.staff.factory = n; c.S.lv.factory = lv; if (perks) c.setPerks(perks); const k0 = c.kitPrice(); let cash = 0; for (let i = 0; i < 6000; i++) { c.step(0.1); c.ev.forEach(e => { if (e.t === 'ship') cash += e.n; }); c.ev.length = 0; } return cash; };
  const a = made(1, 0), b = made(3, 0), d = made(7, 0), e = made(7, 25), f = made(7, 25, { speed: true });
  assert.ok(b > a * 2.8 && d > b * 2.2, [a, b, d].join()); assert.ok(e > d * 1.5, 'training ' + d + ' -> ' + e); near(f / e, 1.5, 0.03, 'Turbo Crew');
  const c = mk(); buildAll(c, 'hq'); c.S.staff.factory = 2; near(c.kitRate(), 2 * c.staffMult() / 25);
});
test('passes: each one pays at every stage, from the first bays to the last building', () => {
  const at = (upto, perks) => { const c = mk(); buildAll(c, upto); c.foreAnswer(1); c.setPerks(perks); D.STAFF.forEach(st => { c.S.staff[st.id] = c.staffCap(st.id); }); run(c, 600, 0.25); const l = c.S.life; run(c, 1200, 0.25); return c.S.life - l; };
  ['bay4', 'lounge', 'hypershow', 'arena'].forEach(up => {
    const base = at(up, {});
    [['x2', 1.95], ['mega', 1.95], ['auto', 1.33], ['speed', 1.38], ['vip', 1.15], ['crew1', 1.33]].forEach(([k, min]) => { const r = at(up, { [k]: true }) / base; assert.ok(r >= min, up + ' ' + k + ' x' + r.toFixed(2)); });
  });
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
test('perks: speed reaches the foreman too: he buys and wakes people 50% faster', () => {
  const buys = p => { const c = crew(mk(), 'foreman'); c.setPerks(p); c.S.cash = 1e12; c.setAuto('resto', false); let n = 0; for (let i = 0; i < 1200; i++) { c.step(0.1); c.ev.forEach(e => { if (e.t === 'foreman') n++; }); c.ev.length = 0; } return n; };
  const a = buys({}), b = buys({ speed: true }); assert.ok(b > a * 1.35 && b < a * 1.65, a + ' then ' + b);
});
test('perks: VIP customers (about 1 in 5) pay more', () => {
  { const c = mk(), a = c.saleMult(); c.setPerks({ vip: true }); near(c.saleMult() / a, 1.4); near(c.payMult(true) / c.payMult(false), 2.5); }
  const c = mk(); c.setPerks({ vip: true }); c.S.cash = 1e6; buildAll(c, 'parking');
  run(c, 600);
  assert.ok(c.payMult(true) > c.payMult(false) * 2);
  const c2 = mk(); c2.setPerks({ vip: false }); run(c2, 300); assert.ok(!c2.S.cust.some(x => x.vip));
});
test('perks: offline 100%, 6 hours', () => {
  const c = mk(); assert.strictEqual(c.offlineEff(), 0.5); assert.strictEqual(c.offlineCap(), 3 * 3600);
  c.setPerks({ offline: true }); assert.strictEqual(c.offlineEff(), 1); assert.strictEqual(c.offlineCap(), 6 * 3600);
});
test('perks: the Founder\'s Car is in the collection only while on, and never sellable', () => {
  const c = mk(); buildAll(c, 'custom');
  assert.ok(!c.allCars().some(x => x.id === 'founder'));
  c.setPerks({ car: true });
  const f = c.allCars().find(x => x.id === 'founder'); assert.ok(f);
  assert.strictEqual(c.listForSale(f.uid).ok, false);
  c.S.cash = 1e9; assert.strictEqual(c.customize(f.uid, 'paint', 2).ok, false);
  const s = JSON.parse(JSON.stringify(c.S)); assert.ok(!s.cars.some(x => x.id === 'founder'), 'never saved');
  c.setPerks({}); assert.ok(!c.allCars().some(x => x.id === 'founder'));
  // since 24 December 2026 it is a look out of the drops: the same car, and no better than what you have
  const best = c.driveStats(c.S.cars[0].uid), sale = c.saleMult(), n = c.distinctOwned(); c.lookCar(true); assert.ok(c.allCars().some(x => x.id === 'founder')); assert.deepStrictEqual(c.driveStats(9), best, 'it drives like the best of your own');
  assert.strictEqual(c.saleMult(), sale); assert.strictEqual(c.distinctOwned(), n); assert.ok(!c.customize(9, 'paint', 2).ok);
  c.S.cars.push({ uid: 77, id: 'aurora', c: Object.assign({}, c.S.cars[0].c), gal: false }); assert.deepStrictEqual(c.driveStats(9), c.driveStats(77)); c.lookCar(false); assert.ok(!c.hasFounder());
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
  c.S.life = 9e9; near(c.cashFor(100), 100 * 0.5, 1e-6, 'earlier companies do not count: a pack fits this one'); c.S.cycle = 3000; near(c.cashFor(100), 100 * 1.5);
  near(c.cashFor(100, true), 50, 1e-6, 'the free-cash ad pays what is really coming in');
  const cy = c.S.cycle, life = c.S.life;
  assert.strictEqual(c.grant(500, 'test'), 500); assert.strictEqual(c.S.cash, 500);
  assert.strictEqual(c.S.cycle, cy); assert.strictEqual(c.S.life, life);
  assert.strictEqual(c.grant(-5), 0); assert.strictEqual(c.grant(NaN), 0); assert.strictEqual(c.grant(Infinity), 0);
});
test('cashFor: the figure a pack shows barely moves in the seconds before it is bought, and a boost does not change it', () => {
  ['bay4', 'lounge', 'hypershow', 'museum'].forEach(up => {
    const c = mk(); buildAll(c, up); D.STAFF.forEach(st => { c.S.staff[st.id] = c.staffCap(st.id); }); run(c, 600);
    let worst = 0; for (let i = 0; i < 30; i++) { const a = c.cashFor(900); run(c, 8); worst = Math.max(worst, 1 - c.cashFor(900) / a); run(c, 12); }
    assert.ok(worst < 0.05, up + ': down by ' + (worst * 100).toFixed(1) + '%');
    const b = c.cashFor(900); c.addBoost('b', 2, 60); near(c.cashFor(900), b, 0.001);
  });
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

// ---------- the rush: combos, lucky customers, gift boxes, progress meters
function park(c, job, extra) { c.S.cust = c.S.cust.filter(x => !(x.st === 'bay' && x.bay === 0)); const cu = Object.assign({ id: ++c.S.uidN, job: job || 'wash', vip: false, st: 'bay', t: 5, bay: 0, work: 0, model: 'sprig', col: '#fff', by: 'staff' }, extra || {}); c.S.cust.push(cu); return cu; }
function finish(c) { let p; while ((p = c.work(0, 0.1)) < 1 && p >= 0); }
test('combo: back-to-back fixes raise pay, a pause resets it', () => {
  const c = mk(); finish(c); const p0 = c.S.cash;
  assert.strictEqual(c.combo.n, 0);
  park(c); c.step(1); const b1 = c.S.cash; finish(c); const p1 = c.S.cash - b1;
  assert.strictEqual(c.combo.n, 1); near(p1, p0 * (1 + D.COMBO.per));
  for (let i = 0; i < 20; i++) { park(c); c.step(0.5); finish(c); }
  assert.strictEqual(c.combo.n, D.COMBO.max, 'capped'); near(c.comboMult(), 1 + D.COMBO.per * D.COMBO.max);
  run(c, D.COMBO.gap + 1); park(c); finish(c); assert.strictEqual(c.combo.n, 0, 'reset after a pause');
  assert.ok(c.combo.best >= 5);
});
test('objectives: three cars in a row can be done with one bay of your own and a 15 second wait between cars', () => {
  const at = D.OBJECTIVES.findIndex(o => o.id === 'combo');
  const c = mk(); c.S.cash = 1e4; buildAll(c, 'lift'); c.S.obj = at; c.S.stats.serve = 12; c.S.cust = [];
  assert.strictEqual(c.bayList()[1].staffed, false);
  const mine = () => { c.S.cust = c.S.cust.filter(x => x.bay !== 1); c.S.cust.push({ id: ++c.S.uidN, job: 'wash', vip: false, st: 'bay', t: 5, bay: 1, work: 0, model: 'sprig', col: '#fff', by: 'staff' }); let p; while ((p = c.work(1, 0.1)) < 1 && p >= 0); };
  mine(); run(c, 15); mine(); run(c, 15); assert.strictEqual(c.S.obj, at, 'two are not enough');
  mine(); run(c, 1); assert.ok(c.S.obj > at, 'the third one does it');
});
test('objectives: once a mechanic has every bay, the three-in-a-row step does not hold up the rest', () => {
  const at = D.OBJECTIVES.findIndex(o => o.id === 'combo');
  const c = mk(); c.S.cash = 1e5; buildAll(c, 'mech2'); c.S.obj = at; c.S.stats.serve = 12; run(c, 1);
  assert.ok(c.S.obj > at);
});
test('objectives: a save from before the third mechanic moved down the list keeps its place', () => {
  const was = ['valet', 'train', 'breakroom', 'detailer', 'lucky', 'contract', 'resto', 'show', 'restore1', 'sell1', 'foreman', 'custom'];
  was.forEach((id, i) => { const S = sanitize({ obj: 18 + i }); assert.strictEqual(D.OBJECTIVES[S.obj].id, id); assert.strictEqual(sanitize(JSON.parse(JSON.stringify(S))).obj, S.obj, 'moved once only'); });
  assert.strictEqual(D.OBJECTIVES[sanitize({ obj: 16 }).obj].id, 'expand'); assert.strictEqual(D.OBJECTIVES[sanitize({ obj: 17 }).obj].id, 'valet');
  // founding moved up to after level 5: a save past it skips the step instead of going back
  ['coast', 'ridge', 'hypershow', 'aurora'].forEach((id, i) => { const S = sanitize({ obj: 32 + i }); assert.strictEqual(D.OBJECTIVES[S.obj].id, id); assert.strictEqual(sanitize(JSON.parse(JSON.stringify(S))).obj, S.obj, 'once'); });
  assert.strictEqual(D.OBJECTIVES[sanitize({ obj: 31 }).obj].id, 'prestige'); assert.strictEqual(D.OBJECTIVES[sanitize({ obj: 36 }).obj].id, 'aurora');
  assert.strictEqual(D.OBJECTIVES[sanitize({ obj: 30 }).obj].id, 'rep5'); assert.strictEqual(D.OBJECTIVES[sanitize({ obj: 37 }).obj].id, 'tower', 'one that had finished the old list goes on with the long way after it');
});
test('combo: staff work never builds or uses the combo', () => {
  const c = mk(); c.S.cash = 1e4; buildAll(c, 'mech1'); c.combo.n = 5;
  const till = c.S.till; c.S.cust = []; park(c, 'wash'); run(c, 20);
  assert.ok(c.S.till > till); assert.strictEqual(c.combo.n, 5, 'untouched by staff');
});
test('lucky customers: one turns up within D.LUCKY.max s, pays mult x the job plus a tip', () => {
  const c = mk(); let seen = null;
  for (let t = 0; t < D.LUCKY.max + 5 && !seen; t += 0.1) { c.work(0, 0.1); c.step(0.1); seen = c.S.cust.find(x => x.lucky) || null; }
  assert.ok(seen, 'a lucky customer arrived'); assert.strictEqual(seen.col, '#ffc928');
  const d = mk(); d.S.cust = []; park(d, 'wash', { lucky: true }); const before = d.S.cash; finish(d);
  assert.ok(d.S.cash - before >= 15 * D.LUCKY.mult + 50 - 1e-6); assert.strictEqual(d.S.stats.lucky, 1);
  assert.strictEqual(JSON.parse(JSON.stringify(d.S)).stats.lucky, 1);
});
test('gift boxes: drop after a few jobs, pay once, expire; never while away', () => {
  const c = mk(); for (let i = 0; i < 3; i++) { park(c); finish(c); }
  let t = 0; while (!c.gift && t < 200) { c.step(0.1); t += 0.1; }
  assert.ok(c.gift, 'a box appeared'); assert.ok(c.gift.spot >= 0 && c.gift.spot < D.GIFT.spots);
  const amt = c.gift.amt, cash = c.S.cash, cy = c.S.cycle;
  assert.ok(amt >= D.GIFT.least); assert.strictEqual(c.openGift(), amt); near(c.S.cash, cash + amt);
  assert.ok(c.S.cycle > cy, 'counts as earned'); assert.strictEqual(c.openGift(), 0, 'once');
  t = 0; while (!c.gift && t < 200) { c.step(0.1); t += 0.1; }
  run(c, D.GIFT.life + 1); assert.strictEqual(c.gift, null, 'expired');
  const d = mk(); d.S.cash = 1e5; buildAll(d, 'mech1'); d.S.stats.serve = 10; d.touch(); d.clock.t += 3600e3; d.welcomeBack();
  assert.strictEqual(d.gift, null); assert.ok(!d.S.cust.some(x => x.lucky), 'no gifts or lucky customers while away');
});
test('progress: pads built, cars collected, the next pad filling with cash', () => {
  const c = mk(); assert.strictEqual(c.builtCount(), 0); assert.strictEqual(c.carCount(), 1); assert.strictEqual(c.carTotal, 29);   // 15, and the six of the old barn
  let g = c.nextGoal(); assert.strictEqual(g.id, 'tools'); assert.strictEqual(g.pct, 0); assert.strictEqual(g.open, true);
  c.S.cash = D.PADS[0].cost / 2; near(c.nextGoal().pct, 0.5);
  c.S.cash = 1e5; c.buy('tools'); c.buy('bay2'); c.S.cash = 0;
  g = c.nextGoal(); assert.strictEqual(g.id, 'mech1'); assert.strictEqual(c.builtCount(), 2);
  c.S.cash = 1e9; buildAll(c, 'show'); c.S.cash = 0; g = c.nextGoal(); assert.ok(g && !c.has(g.id));
  c.S.cash = 1e15; c.S.rep = 1e9; buildAll(c); assert.strictEqual(c.builtCount(), D.PADS.length);
  // everything built: the next Grand Cup
  c.S.cash = c.cupCost() / 4; g = c.nextGoal(); assert.strictEqual(g.id, 'cup'); assert.strictEqual(g.n, 1); near(g.pct, 0.25);
});
test('Grand Cups: after the last building, each adds a fifth to all income for good, and founding keeps them', () => {
  const c = mk(); buildAll(c, 'giga'); assert.strictEqual(c.padState('cup'), 'hidden'); assert.strictEqual(c.buy('cup').ok, false);
  buildAll(c); assert.strictEqual(c.padState('cup'), 'open'); c.S.cash = 0; assert.strictEqual(c.buy('cup').ok, false);
  const m = c.saleMult(), c1 = c.cupCost(); assert.ok(c1 > D.PADS.find(p => p.id === 'arena').cost); c.S.cash = c1; assert.ok(c.buy('cup').ok); assert.ok(c.S.cash < 1); near(c.saleMult(), m * (1 + D.CUP.per)); near(c.cupCost(), D.CUP.first[1], 1e-6);
  assert.ok(c.ev.some(e => e.t === 'cup' && e.n === 1)); assert.strictEqual(c.padState('cup'), 'open', 'there is always a next one'); assert.ok(!c.S.built.cup);
  c.S.life = 1e24; assert.ok(c.prestige().ok); assert.strictEqual(c.S.cups, 1); near(c.legacyMult(), (1 + D.LEGACY * c.S.fpAll) * 1.2); assert.strictEqual(c.padState('cup'), 'hidden');
  assert.strictEqual(makeCore(JSON.parse(JSON.stringify(c.S))).S.cups, 1);
});

// ---------- helpers, training and slacking
function crew(c, upto) { c.S.cash = 1e12; c.S.rep = 1e9; buildAll(c, upto || 'foreman'); c.S.cash = 0; c.foreAnswer(1); return c; }   // (1: he may spend a quarter)
test('helpers: every helper is bought, on a pad or in the Staff panel, and each costs more', () => {
  const c = mk();
  for (const r of ['cashier', 'valet', 'detailer', 'foreman']) { assert.strictEqual(c.staffCap(r), 0, r + ' needs its pad'); assert.strictEqual(c.hire(r).ok, false); }
  c.S.cash = 1e6; buildAll(c, 'mech2'); assert.strictEqual(c.S.staff.cashier, 1); assert.strictEqual(c.S.staff.mechanic, 2);
  assert.strictEqual(c.hire('mechanic').ok, false, 'a third mechanic needs the staff room');
  c.S.cash = 1e12; c.S.rep = 1e9; buildAll(c);
  for (const st of D.STAFF) { const a = c.hireCost(st.id); if (c.S.staff[st.id] < c.staffCap(st.id)) { assert.ok(c.hire(st.id).ok, st.id); assert.ok(c.hireCost(st.id) > a, st.id + ' costs more'); } }
});
test('helpers: cashier empties the register on its own; no cashier, no collecting', () => {
  const c = mk(); c.S.cash = 1e6; buildAll(c, 'wait'); c.S.cash = 0; c.S.till = 500; run(c, 20); assert.ok(c.S.till >= 500, 'nobody collects');
  const d = mk(); d.S.cash = 1e6; buildAll(d, 'cashier'); d.S.cash = 0; d.S.till = 500; run(d, D.CASHIER.every + 1); assert.ok(d.S.cash >= 500 && d.S.till < 500, 'the cashier banked it');
});
test('helpers: a valet cuts the gap between cars in a bay', () => {
  const c = mk(); assert.strictEqual(c.changeover(), D.CHANGE.slow);
  crew(c, 'valet'); assert.ok(c.changeover() < D.CHANGE.slow / 2);
  c.S.cash = 1e9; const ch = c.changeover(); c.train('valet'); assert.ok(c.changeover() < ch, 'training speeds the valet');
});
test('helpers: mechanics, valet, cashier and detailer run the garage with no player input', () => {
  const c = crew(mk(), 'detailer'); const life0 = c.S.life, serve0 = c.S.stats.serve;
  run(c, 300); assert.ok(c.S.stats.serve > serve0 + 20, 'cars serviced ' + (c.S.stats.serve - serve0));
  assert.ok(c.S.cash > 0 && c.S.till < c.S.cash, 'the cashier keeps the register empty');
  assert.ok(c.S.life > life0);
  const ev = []; const d = crew(mk(), 'detailer'); run(d, 60); assert.ok(d.ev.some(e => e.t === 'detail'), 'the detailer polishes cars');
});
test('helpers: restorers with Auto-restore buy wrecks and send finished cars on', () => {
  const c = crew(mk(), 'show'); c.S.cash = 1e6; c.hire('restorer'); c.hire('restorer'); c.S.cash = 1e6;
  run(c, 1800, 0.5); assert.ok(c.S.stats.restore >= 1, 'restored ' + c.S.stats.restore);
  const d = crew(mk(), 'show'); d.S.cash = 1e6; d.hire('restorer'); d.setAuto('resto', false); run(d, 30); assert.strictEqual(d.S.resto, null, 'off: no wreck bought');
});
test('helpers: the foreman buys the cheapest upgrade or training from his pot, and can be switched off', () => {
  const lv = c => JSON.stringify([c.S.up, c.S.lv]), c = crew(mk(), 'foreman'); c.setAuto('resto', false); const pick = c.foremanPick(); assert.ok(pick);
  const l0 = lv(c); c.S.cash = 1e5; c.S.auto.pot = pick.cost - 1; run(c, 1); const near1 = c.S.cash; assert.ok(near1 >= 1e5); c.S.auto.pot = pick.cost + 1; run(c, D.FOREMAN.every + 0.5); assert.notStrictEqual(lv(c), l0, 'bought something'); assert.ok(c.S.cash >= near1, 'not with your cash');
  const d = crew(mk(), 'foreman'); d.setAuto('resto', false); run(d, 5); d.S.auto.pot = 77; const had = d.S.cash; d.setAuto('foreman', false); assert.ok(d.S.auto.pot === 0 && Math.abs(d.S.cash - had - 77) < 1e-6, 'switched off, his pot is yours'); d.S.cash = 1e5; const l2 = lv(d); run(d, 30); assert.strictEqual(lv(d), l2);
  const e = crew(mk(), 'foreman'); D.UPGRADES.forEach(u => { e.S.up[u.id] = u.max; }); D.STAFF.forEach(x => { e.S.lv[x.id] = D.TRAIN.max; }); e.S.auto.pot = 50; const c0 = e.S.cash; run(e, 60); assert.ok(e.S.auto.pot === 0 && e.S.cash >= c0 + 50, 'nothing left to buy: he gives it back and takes no more');
});
test('foreman: he asks once, when he is hired, and spends nothing until you answer; what you say goes with you to the next company', () => {
  const c = mk(); c.S.rep = 1e9; c.S.cash = 1e12; assert.ok(!c.foreAsk()); buildAll(c, 'foreman'); assert.ok(c.S.staff.foreman > 0 && c.foreAsk());
  const n = (x, s) => { let k = 0; for (let i = 0; i < s * 10; i++) { x.step(0.1); x.ev.forEach(e => { if (e.t === 'foreman') k++; }); x.ev.length = 0; } return k; };
  assert.strictEqual(n(c, 60), 0, 'waits'); c.foreAnswer(0); assert.ok(!c.foreAsk() && c.S.auto.foreman && c.S.auto.budget === 0); assert.ok(n(c, 120) > 0);
  const back = mk(JSON.parse(JSON.stringify(c.S))); assert.ok(!back.foreAsk() && back.S.auto.foreman && back.S.auto.budget === 0);
  c.S.life = 1e14; assert.ok(c.prestige().ok); assert.ok(c.S.auto.asked && c.S.auto.foreman && c.S.auto.budget === 0); c.foreAnswer(-1); assert.ok(!c.S.auto.foreman && !c.foreAsk());
  // saves from before he asked: never touched = asked once and nothing spent meanwhile; an answer given in the Staff panel then still counts
  const old = a => { const s = JSON.parse(JSON.stringify(back.S)); s.auto = a; return mk(s); };
  const p = old({ foreman: true, budget: 1, resto: false }); assert.ok(p.foreAsk() && !p.S.auto.foreman && !p.S.auto.resto); assert.strictEqual(n(p, 30), 0);
  const q = old({ foreman: true, budget: 2, resto: true }); assert.ok(!q.foreAsk() && q.S.auto.foreman && q.S.auto.budget === 2); const r = old({ foreman: false, budget: 1, resto: true }); assert.ok(!r.foreAsk() && !r.S.auto.foreman);
});
test('foreman: he works from the first minute out of his share of the register money, and your cash never goes down for him', () => {
  for (const upto of ['foreman', 'custom', 'coast', 'hypershow']) for (let b = 0; b < 3; b++) {
    const c = crew(mk(), upto); c.setAuto('resto', false); c.foreAnswer(b); c.S.obj = D.OBJECTIVES.length; let bought = 0, paid = 0; const life = c.S.life, all = () => c.S.cash + c.S.till, m0 = all();
    for (let i = 0; i < 1800; i++) { const was = c.S.cash; c.clock.t += 100; c.step(0.1); assert.ok(c.S.cash >= was - 1e-6 * was, 'your cash'); c.ev.forEach(e => { if (e.t === 'foreman') { bought++; paid += e.cost; } }); c.ev.length = 0; }
    const earned = c.S.life - life; assert.ok(paid + c.S.auto.pot <= earned * D.FOREMAN.budgets[b] * 1.0001 + 1, 'his share and no more'); near(all() - m0, earned - paid - c.S.auto.pot, 1e-3); if (b) assert.ok(bought > 0, upto + ': three minutes and nothing bought');
  }
  const c = crew(mk(), 'foreman'); c.foreAnswer(2); c.setAuto('resto', false); run(c, 30); const cash = c.S.cash, pot = c.S.auto.pot, hand = c.S.life; c.S.cust.length = 0; assert.ok(pot > 0); const back = mk(JSON.parse(JSON.stringify(c.S))); assert.strictEqual(back.S.auto.pot, c.S.auto.pot, 'saved');
  c.S.life = 1e14; c.S.cycle = 1e14; assert.ok(c.prestige().ok); assert.strictEqual(c.S.auto.pot, 0, 'a new company starts with nothing');
});
test('restoration: your own work pays from the very first car', () => {
  const c = mk(); buildAll(c, 'show'); D.CARS.filter(x => x.forSale !== false && x.tier <= 3 && !x.starter && !x.perk).forEach(x => { const a = c.handPrice(x.id, false), h = c.handPrice(x.id, true); assert.ok(h >= a * 1.99, x.id + ' ' + a + ' ' + h); assert.strictEqual(c.salePrice({ id: x.id, h: 1 }), h); });
});
test('helpers: while the shop is open nobody spends your cash, so a Buy now pack still covers what it is for', () => {
  const c = mk(); buildAll(c, 'foreman'); c.S.staff.foreman = 1; c.S.staff.restorer = 1; c.foreAnswer(1); c.S.cash = 1e6; c.setPerks({}); c.hold = true;
  let low = c.S.cash; for (let i = 0; i < 600; i++) { const b = c.S.cash; c.step(0.1); low = Math.min(low, c.S.cash - b); }
  assert.ok(low >= 0, 'cash never went down'); assert.strictEqual(c.S.resto, null);
  c.hold = false; const up = JSON.stringify([c.S.up, c.S.lv]); run(c, 60); assert.ok(c.S.resto && JSON.stringify([c.S.up, c.S.lv]) !== up, 'and they carry on after');
});
test('training: dearer each level, faster each level', () => {
  const c = crew(mk(), 'mech2'); c.S.cash = 1e9; const m0 = c.trainMult('mechanic'), c0 = c.trainCost('mechanic');
  assert.ok(c.train('mechanic').ok); assert.ok(c.trainMult('mechanic') > m0 && c.trainCost('mechanic') > c0);
  assert.strictEqual(c.train('foreman').ok, false, 'hire one first');
});
test('slacking: helpers drift off, their work stops, and waking them gets it going again with a burst', () => {
  const c = crew(mk(), 'mech2'); let sl = null;
  for (let i = 0; i < 3000 && !sl; i++) { c.step(0.1); sl = c.slackers()[0]; }
  assert.ok(sl, 'someone slacked within 5 minutes'); assert.ok(c.helperMult(sl.key) === 0);
  if (sl.role === 'mechanic') {   // a slacking mechanic's bay doesn't move
    c.S.cust.push({ id: 999, job: 'wash', st: 'bay', bay: sl.i, t: 5, work: 0, model: 'sprig', col: '#fff', by: 'staff' });
    c.S.cust = c.S.cust.filter(x => !(x.st === 'bay' && x.bay === sl.i && x.id !== 999));
    c.step(0.5); assert.strictEqual(c.S.cust.find(x => x.id === 999).work, 0, 'no work while slacking');
  }
  assert.ok(c.wake(sl.key)); assert.strictEqual(c.slacking(sl.key), false); assert.strictEqual(c.helperMult(sl.key), D.SLACK.burstMult);
  assert.strictEqual(c.S.stats.woke, 1); assert.strictEqual(c.wake(sl.key), false, 'only once');
});
test('slacking: ends by itself; the break room makes it rarer and shorter; the foreman wakes them', () => {
  const count = (c, secs) => { let n = 0; for (let i = 0; i < secs * 10; i++) { c.step(0.1); n += c.ev.filter(e => e.t === 'slack').length; c.ev.length = 0; } return n; };
  const a = crew(mk(), 'bay4'), b = crew(mk(), 'breakroom');
  const na = count(a, 1200), nb = count(b, 1200); assert.ok(nb < na * 0.7, 'break room: ' + nb + ' vs ' + na);
  const f = crew(mk(), 'foreman'); let longest = 0;
  for (let i = 0; i < 6000; i++) { f.step(0.1); f.slackers().forEach(x => { longest = Math.max(longest, x.t); }); }
  assert.ok(longest <= D.SLACK.foreman + 0.2, 'the foreman wakes them: longest ' + longest.toFixed(1));
  const n = crew(mk(), 'mech2'); let maxT = 0; for (let i = 0; i < 6000; i++) { n.step(0.1); n.slackers().forEach(x => { maxT = Math.max(maxT, x.t); }); }
  assert.ok(maxT <= D.SLACK.last + 0.2, 'slacking ends by itself: ' + maxT.toFixed(1));
});
test('slacking: never while away or in skipTime, so offline pay is the normal rate', () => {
  const c = crew(mk(), 'detailer'); c.ev.length = 0;
  c.skipTime(3600); assert.ok(!c.ev.some(e => e.t === 'slack'), 'no slacking in skipTime');
  const d = crew(mk(), 'detailer'); d.touch(); d.clock.t += 7200 * 1000; d.ev.length = 0; const r = d.welcomeBack();
  assert.ok(r.total > 0 && !d.ev.some(e => e.t === 'slack')); assert.strictEqual(r.away, 7200); assert.strictEqual(r.cap, 3 * 3600);
});
test('saves: a save from before the helpers loads, with its staff and hire pads', () => {
  const old = { v: 1, cash: 100, built: { tools: 1, bay2: 1, mech1: 1, lift: 1, sign: 1, wait: 1, parking: 1, expand: 1, staff: 1 }, staff: { mechanic: 3, sales: 0, restorer: 0, factory: 0 } };
  const c = mk(T.migrate ? old : old); assert.strictEqual(c.S.staff.mechanic, 3); assert.strictEqual(c.S.staff.cashier, 0);
  assert.ok(c.has('mech2'), 'already has two mechanics'); assert.strictEqual(c.padState('cashier'), 'open');
  assert.deepStrictEqual(c.S.lv, {}); assert.strictEqual(c.S.auto.foreman, false, 'he waits to be told');
  const back = mk(JSON.parse(JSON.stringify(c.S))); assert.deepStrictEqual(back.S.staff, c.S.staff);
  const j = mk({ lv: { mechanic: 'x', nobody: 4, cashier: 99 }, auto: { budget: 7, foreman: false } }); assert.deepStrictEqual(j.S.lv, { cashier: D.TRAIN.max }); assert.strictEqual(j.S.auto.budget, 2); assert.strictEqual(j.S.auto.foreman, false);
});

// ---------- the second review (December 2026): what a player saw go wrong
test('founding: the old company\'s last second is not the new one\'s income', () => {
  const c = mk(); buildAll(c, 'hq'); c.S.life = c.S.cycle = 1e9; c.S.staff.mechanic = c.bays(); run(c, 60);
  for (let i = 0; i < 9000 && !c.ev.some(e => e.t === 'pay' && e.where !== 'gift' && e.amt > 100); i++) { c.ev.length = 0; c.step(0.1); }
  assert.ok(c.prestige().ok); run(c, 3);
  assert.ok(c.rate < 1, 'the new company opens at $' + c.rate + ' a second');
});

test('income: the figure in the cash box does not start at $0 or jump about after a reload', () => {
  const c = mk(); buildAll(c, 'show'); c.S.staff.mechanic = 4; run(c, 600);
  const was = c.income(); assert.ok(was > 10);
  const d = mk(JSON.parse(JSON.stringify(c.S)), c.clock.t); let lo = d.income(), hi = lo;
  for (let i = 0; i < 1200; i++) { d.step(0.1); d.clock.t += 100; lo = Math.min(lo, d.income()); hi = Math.max(hi, d.income()); }
  assert.ok(lo > was * 0.45 && hi < was * 2.2, 'was ' + was + ', then ' + lo + ' to ' + hi);
  // a new garage: nothing yet, and one paid job is not an income of $15 a second
  const n = mk(); assert.strictEqual(n.income(), 0); while (n.work(0, 0.5) < 1); run(n, 1.1); assert.ok(n.income() > 0 && n.income() < 3, 'after one job ' + n.income());
  for (let i = 0; i < 20; i++) { n.work(0, 0.5); run(n, 1); }
  assert.ok(mk(JSON.parse(JSON.stringify(n.S)), n.clock.t).income() > 0.5, 'a reload in the first half minute');
});

test('objectives: a gift box, a lucky customer and a slacking helper turn up when the next step asks for one', () => {
  const at = id => D.OBJECTIVES.findIndex(o => o.id === id);
  const go = (id, ready) => { const c = mk(); buildAll(c, 'expand'); c.S.stats.serve = 40; run(c, 1); c.S.obj = at(id); let t = 0; while (!ready(c) && t < 200) { c.step(0.1); t += 0.1; } return t; };
  assert.ok(go('gift', c => c.gift) < 6, 'gift box after ' + go('gift', c => c.gift));
  assert.ok(go('wake', c => c.slackers().length) < 6, 'a slacker after ' + go('wake', c => c.slackers().length));
  assert.ok(go('lucky', c => c.S.cust.some(x => x.lucky)) < 25, 'a lucky customer after ' + go('lucky', c => c.S.cust.some(x => x.lucky)));
  // one that nobody caught comes back just as fast
  const c = mk(); buildAll(c, 'expand'); c.S.stats.serve = 40; run(c, 1); c.S.obj = at('gift'); run(c, 4); assert.ok(c.gift && c.gift.spot < D.GIFT.near, 'in front of the garage, not 90 m away'); run(c, D.GIFT.life + 5); assert.ok(c.gift && c.gift.t < 6);
});

// the page's own words, read as text: every line the code shows in English has its Spanish in es.js
const src = f => require('fs').readFileSync(require('path').join(__dirname, f), 'utf8');
const spanish = (() => { let all = {}; new Function('window', 'BackRoomLang', src('es.js'))({ BackRoomLang: 1 }, { add: o => Object.assign(all, o) }); return all; })();
test('awards: a Founder Point to spend for each, old ones too, from the second company on, and no more income from them', () => {
  const c = mk(); c.S.cash = 1e5; buildAll(c, 'mech1'); run(c, 5); assert.ok(Object.keys(c.S.ach).length > 0 && c.S.fp === 0 && c.S.achP === 0, 'nowhere to spend them yet');
  const S = JSON.parse(JSON.stringify(c.S)); delete S.achP; S.cycleN = 2; S.fp = 7; S.fpAll = 300; S.fpOff = 0; S.fpUp = {}; const d = mk(S), n = Object.keys(d.S.ach).length, mult = d.legacyMult(), need = d.foundNeed(); run(d, 1); const m = Object.keys(d.S.ach).length;
  assert.ok(m >= n && d.S.fp === 7 + m * D.ACH_FP, d.S.fp + ' for ' + m); assert.strictEqual(d.S.fpAll, 300); assert.strictEqual(d.legacyMult(), mult); near(d.foundNeed(), need, 0.01);
  run(d, 5); assert.strictEqual(d.S.fp, 7 + Object.keys(d.S.ach).length, 'once each'); const e = mk(JSON.parse(JSON.stringify(d.S))); run(e, 1); assert.ok(e.S.fp === d.S.fp && e.S.fpAll === 300, 'nor again after a reload');
  // a save with nothing but such points: a reload does not count them as earned
  e.S.fpAll = 0; e.S.fp = e.S.achP; assert.strictEqual(mk(JSON.parse(JSON.stringify(e.S))).S.fpAll, 0);
  e.S.cycle = e.S.life = 1e30; assert.ok(e.prestige().ok); const fp = e.S.fp, paid = e.S.achP; run(e, 1); assert.ok(paid === m && e.S.fp - fp === Object.keys(e.S.ach).length - paid, 'not again in the next company');
});
test('objectives: 3, 6 and 9 different cars each win a car, before the 12 for the Aurora Zero', () => {
  const at = id => D.OBJECTIVES.findIndex(o => o.id === id), have = (c, n) => { for (const x of D.CARS) if (c.distinctOwned() < n && x.forSale !== false && !x.perk && !D.CAR_STEPS.some(s => s.car === x.id) && !c.S.cars.some(y => y.id === x.id)) c.S.cars.push({ uid: ++c.S.uidN, id: x.id, c: Object.assign({}, c.S.cars[0].c), gal: false }); };
  assert.deepStrictEqual(D.CAR_STEPS.map(s => s.n), [3, 6, 9]); D.CAR_STEPS.forEach((s, i) => { const o = D.OBJECTIVES[at('cars' + s.n)]; assert.ok(o.cars === s.n && spanish[o.text], o.text); assert.ok(D.CARS.some(c => c.id === s.car && c.forSale !== false)); if (i) assert.ok(at('cars' + s.n) > at('cars' + D.CAR_STEPS[i - 1].n)); });
  D.CAR_STEPS.forEach((s, i) => {
    const c = mk(); c.S.obj = at('cars' + s.n); c.S.steps = i; have(c, s.n - 1); run(c, 1); assert.strictEqual(c.objective().id, 'cars' + s.n); assert.strictEqual(c.stepCar().id, s.car);
    have(c, s.n); run(c, 1); assert.ok(c.S.cars.some(x => x.id === s.car && x.won), s.car); assert.ok(c.ev.some(e => e.t === 'step' && e.id === s.car && e.n === s.n)); assert.strictEqual(c.S.steps, i + 1); assert.ok(c.S.obj > at('cars' + s.n));
    const n = c.S.cars.length; run(c, 5); assert.strictEqual(c.S.cars.length, n, 'once'); assert.strictEqual(mk(JSON.parse(JSON.stringify(c.S))).S.steps, i + 1, 'saved');
  });
  // you own the car it names already: the next dearer one; every car there is: what it costs, in cash
  const c = mk(); c.S.obj = at('cars3') + 1; c.S.cars.push({ uid: 50, id: 'vela', c: Object.assign({}, c.S.cars[0].c), gal: false }, { uid: 51, id: 'zest', c: Object.assign({}, c.S.cars[0].c), gal: false }); const w = c.stepCar(); assert.ok(w.id !== 'vela' && w.price >= D.CARS.find(x => x.id === 'vela').price); run(c, 1); assert.ok(c.S.cars.some(x => x.id === w.id && x.won));
  const f = mk(); f.S.obj = at('cars9') + 1; D.CARS.forEach(x => { if (x.id !== 'kettle' && !x.perk) f.S.cars.push({ uid: ++f.S.uidN, id: x.id, c: Object.assign({}, f.S.cars[0].c), gal: false }); }); f.S.gifts.aurora = 1; const n = f.S.cars.length, b = f.S.cash; run(f, 1); assert.ok(f.S.steps === 3 && f.S.cars.length === n && f.S.cash > b);
});
test('objectives: an old save past the 3, 6 and 9 cars gets each one at once, and one short of it has the goal before the 12', () => {
  const old = n => { const c = mk(); c.S.stats.prestige = 0; for (const x of D.CARS) if (c.distinctOwned() < n && x.forSale !== false && !x.perk && !D.CAR_STEPS.some(s => s.car === x.id)) { if (!c.S.cars.some(y => y.id === x.id)) c.S.cars.push({ uid: ++c.S.uidN, id: x.id, c: Object.assign({}, c.S.cars[0].c), gal: false }); } const S = JSON.parse(JSON.stringify(c.S)); delete S.steps; S.objV = 3; S.obj = 36; return mk(S); };
  const a = old(7); assert.strictEqual(D.OBJECTIVES[a.S.obj].id, 'aurora'); run(a, 1); assert.ok(a.S.steps === 3 && ['vela', 'sovereign', 'vortexa'].every(id => a.S.cars.some(x => x.id === id && x.won)), 'each prize is one car more: 7, 8, 9');
  const b = old(4); run(b, 1); assert.strictEqual(b.S.steps, 1); assert.strictEqual(b.objective().id, 'cars6', 'the next one it has not won'); assert.strictEqual(D.OBJECTIVES[b.S.obj].id, 'aurora');
});
test('next step: the arrow only leads to the goal\'s own pad or one on the way to it, and the words can say which', () => {
  const at = id => D.OBJECTIVES.findIndex(o => o.id === id);
  let c = mk(); buildAll(c, 'sign'); c.S.obj = at('cashier');
  assert.deepStrictEqual(c.aim(), { pad: 'wait', why: 'first' }, 'the waiting area comes before the cashier');
  buildAll(c, 'wait'); assert.deepStrictEqual(c.aim(), { pad: 'cashier', why: 'goal' });
  // a new company, its goal a showroom twenty pads on: every step on the way, cheapest first, nothing that is not on it
  c = mk(); c.S.obj = at('glass'); const way = [];
  while (!c.has('glass')) {
    const a = c.aim(); assert.ok(a && way.length < 40);
    if (a.why === 'rep') { assert.ok(a.lvl > c.repLevel()); c.S.rep = D.REP_LEVELS[a.lvl - 1]; continue; }
    assert.strictEqual(a.why, a.pad === 'glass' ? 'goal' : 'first'); assert.strictEqual(c.padState(a.pad), 'open');
    way.push(a.pad); c.S.cash = c.padCost(a.pad); assert.ok(c.buy(a.pad).ok);
  }
  assert.strictEqual(way[0], 'tools'); assert.ok(!way.includes('valet') && !way.includes('gallery'), way.join(' '));
  // goals you do in a building lead to the building first; with a goal that has no pad the next build is named all the same, with its price,
  // and only one you can pay for has the arrow (ready). It used to be null until you could, and the box had nothing to save up for
  c = mk(); buildAll(c, 'staff'); c.S.obj = at('ridge'); assert.strictEqual(c.aim().why, 'first');
  c.S.obj = at('train'); c.S.cash = 0; let a0 = c.aim(); assert.ok(a0.why === 'next' && a0.ready === false && a0.pad === 'valet', JSON.stringify(a0)); c.S.cash = 1e5; a0 = c.aim(); assert.ok(a0.why === 'next' && a0.ready === true);
  c.S.obj = at('aurora'); c.S.cash = 1e9; assert.strictEqual(c.aim().pad, c.nextGoal().id, 'the pad the bar names');
  ['Costs {m}', 'First: {p}, {m}', 'Next: {p}, {m}', 'Ready to buy: {p}, {m}', 'step on its pad', 'empty the register', 'ready in {t}', '{l} to go', 'Next: {p}, {m}, at reputation level {n}', 'Needs reputation level {n}, then {m}'].forEach(k => { assert.ok(src('js/game.js').includes("'" + k + "'"), k); assert.ok(spanish[k], 'no Spanish: ' + k); });
});

test('goal box: the name and price of the next building stay put while you save up; only the few words at the end change', () => {
  const g = src('js/game.js'), i = g.indexOf('  function nextWords() {'), code = g.slice(i, g.indexOf('  function goalBox(goal) {', i)), PAD = Object.fromEntries(D.PADS.map(p => [p.id, p]));
  const tr = (t, v) => t.replace(/\{(\w+)\}/g, (m, k) => (v && v[k] != null ? v[k] : m)), c = mk(); let aim = c.aim();
  const soon = g.split('\n').find(l => l.startsWith('  function soon(s)')), say = new Function('core', 'S', 'PAD', 'D', 'tr', 'money', 'box', 'var aim = box.aim;' + soon + code + 'return nextWords();'), w = () => say(c, c.S, PAD, D, tr, n => '$' + Math.round(n), { aim });
  const id = aim.pad, cost = c.padCost(id), seen = new Set(), st = [];
  for (const [cash, till] of [[0, 0], [cost / 2, 0], [cost / 2, cost], [cost, 0]]) { c.S.cash = cash; c.S.till = till; const q = w(); seen.add(q.tx); st.push(q.st); assert.ok(q.st.length <= 20, 'too long for the end of the line: ' + q.st); assert.strictEqual(!!q.can, cash >= cost); }
  assert.strictEqual(seen.size, 1, [...seen].join(' / ')); assert.deepStrictEqual(st, ['$' + cost + ' to go', '$' + Math.round(cost / 2) + ' to go', 'empty the register', 'step on its pad']);
  c.S.cash = 0; c.S.till = 0; c.S.staff.mechanic = 1; c.timeTo = () => 50; assert.strictEqual(w().st, 'ready in 50 s', 'with a mechanic it comes in by itself: say when'); c.timeTo = () => Infinity; assert.strictEqual(w().st, '$' + cost + ' to go');
  aim = null; assert.strictEqual(w().pct, 1);
});

test('goal box: the tick goes on the goal you finished, not on the race that was only suggested', () => {
  const g = src('js/game.js'), i = g.indexOf('  function drawObjectives(won) {'), code = g.slice(i, g.indexOf('\n  }\n', i) + 4), el = { objList: {}, obj: {} };
  const draw = new Function('core', 'D', 'S', '$', 'money', 'carsOf', 'esc', 'goalText', 'tr', code + 'return drawObjectives;');
  const c = mk(); buildAll(c, 'expand'); c.S.obj = D.OBJECTIVES.findIndex(o => o.id === 'sprint'); c.ev = []; for (let k = 0; k < 15; k++) c.step(0.1); const e = c.ev.filter(q => q.t === 'obj')[0]; assert.strictEqual(e && e.id, 'expand');
  draw(c, D, c.S, id => el[id], n => '$' + n, () => '', x => x, o => o.text, x => x)(e); assert.ok(el.objList.innerHTML.includes('Build the garage expansion') && el.objList.innerHTML.includes('+$' + e.cash), el.objList.innerHTML);
  assert.ok(/function objDone\(e\) \{\s*drawObjectives\(e\);/.test(g));
});

test('a new company is worth it at x2, or at x1.5 once the next building is hours away; it does not come and go with every sale', () => {
  const c = mk(); buildAll(c, 'museum'); c.S.fpAll = 100; c.S.cash = 0; c.S.till = 0; const life = x => { c.S.life = 1e6 * Math.pow((x * 3 - 1) / D.LEGACY / 10, 5) * 1.0001; near(c.foundInfo().gain, x, 0.02); };
  let left = 0; c.timeTo = () => left; const at = m => { left = m * 60; return c.foundInfo().worth; }, M = D.STALL.mins;
  life(1.7); assert.ok(!at(M - 5)); assert.ok(at(M + 5)); assert.ok(at(M * 0.6), 'said once, it stays'); assert.ok(!at(M * 0.4), 'until it is half as far away'); assert.ok(!at(M * 0.6)); assert.ok(at(M + 5));
  c.S.built.giga = 1; assert.ok(!at(M * 0.6), 'or that one is built'); assert.ok(!at(Infinity), 'a lot that makes nothing yet has not stopped');
  life(1.4); assert.ok(!at(M * 50), 'too little to start again for'); life(2.05); assert.ok(at(1), 'at x2 always');
});
test('Grand Cups: about one a visit, each with a name and a colour of its own; a company begun under the old prices never pays more than they were', () => {
  const at = (n, mid) => { const c = mk(); c.S.cups = n; c.S.midRun = mid || 0; return c.cupCost(); };
  for (let n = 0; n < 60; n++) assert.ok(at(n + 1) > at(n) * 1.09 && at(n + 1) < at(n) * 3, 'cup ' + (n + 2));
  const was = { 1: 400e18, 2: 5600e18, 3: 11200e18 }; for (const m in was) for (let n = 0; n < 60; n++) assert.ok(at(n, +m) <= was[m] * Math.pow(1.4, n) * 1.0001, m + ' ' + n);
  // the saves: version 4 in the middle of a company keeps them, its next company has the new ones
  [0, 1, 2].forEach(m => { const S = sanitize({ bal: 4, midRun: m, cups: 7 }); assert.strictEqual(S.midRun, m || 3); const again = sanitize(JSON.parse(JSON.stringify(S))); assert.strictEqual(again.midRun, m || 3); });
  const old = mk({ v: VERSION, bal: 4, cups: 7, life: 1e24, cycle: 1e24 }); near(old.cupCost(), 11200e18 * Math.pow(1.4, 7), 1e-6); assert.strictEqual(old.padCost('arena'), mk().padCost('arena'), 'only the cups'); assert.ok(old.prestige().ok); assert.strictEqual(old.S.midRun, 0); near(old.cupCost(), D.CUP.cost * Math.pow(D.CUP.g, 3), 1e-6);
  [D.CUP.desc, spanish[D.CUP.desc]].forEach(t => assert.ok(t.includes('+' + Math.round(D.CUP.per * 100) + '%'), t));
  assert.ok(D.CUPS.length === 12 && new Set(D.CUPS.map(c => c.c)).size === 12); D.CUPS.forEach(c => assert.ok(spanish[c.name], c.name));
});
test('objectives go on to the end of the game: each can be done without a pass, those done early go by without a word, and the late ones pay five minutes', () => {
  const at = id => D.OBJECTIVES.findIndex(o => o.id === id), late = D.OBJECTIVES.slice(at('aurora') + 1), free = D.CARS.filter(c => !c.perk).length;
  assert.ok(late.length >= 20); late.forEach(o => { assert.ok(spanish[o.text], o.text); if (o.k === 'cars') assert.ok(o.n <= free, o.id + ' asks for more cars than there are: ' + free); assert.ok(o.k ? o.n > 0 : D.PADS.some(p => p.id === o.id), o.id); });
  assert.strictEqual(new Set(D.OBJECTIVES.map(o => o.id)).size, D.OBJECTIVES.length);
  const c = mk(); buildAll(c, 'estate'); c.S.gifts.aurora = 1; c.S.steps = 3; c.S.obj = at('aurora') + 1; run(c, 1.2);
  assert.strictEqual(c.objective().id, 'own16'); assert.ok(!c.ev.some(e => e.t === 'obj'), 'the tower stood already: no message, no money');
  for (const x of D.CARS) if (c.distinctOwned() < 16 && !x.perk && !c.S.cars.some(y => y.id === x.id)) c.S.cars.push({ uid: ++c.S.uidN, id: x.id, c: Object.assign({}, c.S.cars[0].c), gal: false });
  run(c, 1.2); const e = c.ev.filter(q => q.t === 'obj'); assert.ok(e.length === 1 && e[0].id === 'own16' && e[0].cash >= 1e6 && e[0].cash > c.steadyRate() * D.OBJ_LATE * 0.8, JSON.stringify(e)); assert.strictEqual(c.objective().id, 'found2');
  // it can be finished
  c.S.stats.prestige = 9; c.S.stats.gifts = 600; c.S.stats.contracts = 60; c.S.cups = 24; c.barn.done = () => 39; D.CARS.forEach(x => { if (!x.perk && !c.S.cars.some(y => y.id === x.id)) c.S.cars.push({ uid: ++c.S.uidN, id: x.id, c: Object.assign({}, c.S.cars[0].c), gal: false }); });
  run(c, 40); assert.ok(c.S.obj >= D.OBJECTIVES.length); assert.ok(c.objective() && c.objective().end, 'and then come the ones that never run out');
});

test('goals that never run out: after the list there is always one, it pays once, and a race you never run does not stand there for good', () => {
  const end = () => { const c = mk(); buildAll(c, 'arena'); c.S.steps = 3; c.S.gifts.aurora = 1; Object.assign(c.S.stats, { gifts: 926, contracts: 178, race: 3 }); c.S.cups = 73; c.S.obj = 71; return mk(JSON.parse(JSON.stringify(c.S))); };
  const c = end(); assert.strictEqual(c.S.obj, 71, 'an old save keeps its number');
  assert.deepStrictEqual([c.objective().id, c.objective().n], ['endcon', 180], 'the nearest one: 178 of 180');
  c.ev.length = 0; const evs = [], step = n => { while (n-- > 0) { c.step(0.1); evs.push(...c.ev.splice(0)); } };
  step(20); assert.ok(!evs.some(e => e.t === 'obj'), 'opening the game pays nothing');
  c.S.stats.race = 4; step(12); assert.strictEqual(c.objective().id, 'endcon', 'it holds still while another gets nearer');
  const was = c.S.stats.contracts; c.S.stats.contracts = 180; step(12);
  const e = evs.filter(q => q.t === 'obj'); assert.strictEqual(e.length, 1, JSON.stringify(e)); assert.ok(was === 178 && e[0].id === 'endcon' && e[0].n === 180 && e[0].cash > c.steadyRate() * D.OBJ_LATE * 0.8, JSON.stringify(e));
  assert.deepStrictEqual([c.objective().id, c.objective().n], ['endrace', 5], 'then the nearest of the others'); step(30); assert.strictEqual(evs.filter(q => q.t === 'obj').length, 1, 'once');
  c.S.stats.gifts = 951; step(12); assert.strictEqual(evs.filter(q => q.t === 'obj').length, 2); assert.notStrictEqual(c.objective().id, 'endrace', 'another was done first: the races step aside');
  // a new company has no Grand Arena yet, so no cup is asked for
  const d = end(); delete d.S.built.arena; for (const k of ['gifts', 'contracts', 'race']) { d.S.stats[k] = D.OBJ_END.find(o => o.k === k).step * 100; } d.S.cups = 75; assert.notStrictEqual(mk(JSON.parse(JSON.stringify(d.S))).objective().id, 'endcups');
  D.OBJ_END.forEach(o => { assert.ok(spanish[o.text] && /\{n\}/.test(spanish[o.text]), o.text); assert.ok(!D.PADS.some(p => p.id === o.id) && o.id !== D.CUP.id && !D.OBJECTIVES.some(q => q.id === o.id), o.id); });
  // and with goals left on the list a round number is not paid by both
  const g = mk(); buildAll(g, 'valley'); g.S.obj = 45; g.ev = []; run(g, 1); const was2 = g.ev.filter(q => /^end/.test(q.id)).length; g.S.stats.gifts = 50; run(g, 1.2); assert.strictEqual(was2 + g.ev.filter(q => /^end/.test(q.id)).length, 0);
});

test('founding: the goals it wins, and the other late ones you count, put no money worth a word into a new company', () => {
  const at = id => D.OBJECTIVES.findIndex(o => o.id === id);
  for (const o of D.OBJECTIVES.filter(o => o.k && o.k !== 'cars')) { const c = mk(); buildAll(c, 'valley'); run(c, 5); c.S.life = 1e17; c.S.obj = at(o.id);
    if (o.k === 'found') { c.S.stats.prestige = o.n - 1; run(c, 1); } assert.ok(c.prestige().ok); const start = c.S.cash; if (o.k === 'cups') c.S.cups = o.n; else if (o.k === 'barn') c.barn.done = () => o.n; else if (o.k !== 'found') c.S.stats[o.k] = o.n;
    run(c, 2); assert.ok(c.S.obj > at(o.id), o.id + ' is done'); assert.ok(c.S.cash - start < 5000, o.id + ' put in ' + (c.S.cash - start)); }
  const c = mk(); buildAll(c, 'estate'); run(c, 30); assert.ok(c.objCash(D.OBJECTIVES[at('gifts200')]) > 1e6, 'in a big one they pay as before');
});
test('the Founder\'s Car: put away, the last car of your own you had out is back, after a reload too', () => {
  const g = require('fs').readFileSync(__dirname + '/js/game.js', 'utf8'); assert.ok(/SET\.car = c\.uid; if \(c\.uid !== 9\) SET\.carWas = c\.uid;/.test(g) && /spawnCar\(core\.findCar\(lastUid\) \? lastUid : ownCar\(\),/.test(g));
  const own = new Function('SET', 'core', 'S', g.match(/  function ownCar\(\) \{.*\}\n/)[0] + 'return ownCar();'), cars = [{ uid: 1 }, { uid: 12 }], core = { findCar: u => cars.find(c => c.uid === u) };
  assert.strictEqual(own({ carWas: 12 }, core, { cars }), 12); [undefined, 77, '<b>'].forEach(x => assert.strictEqual(own({ carWas: x }, core, { cars }), 1));
});
test('a new company: a big building or a Cup you can pay for goes first, and the card says so', () => {
  const c = mk(); buildAll(c, 'valley'); c.S.life = 1e17; assert.ok(c.foundInfo().worth);
  const n = c.nextBuild(), p = D.PADS.find(q => q.id === n.id); assert.ok(p.big, p.id); c.S.cash = 0; c.S.till = 0; assert.strictEqual(c.timeTo(1e30) > D.FIRST && c.foundFirst(), c.timeTo(c.padCost(p.id)) <= D.FIRST ? c.foundFirst() : null);
  c.S.cash = c.padCost(p.id) * 1.01; assert.deepStrictEqual(c.foundFirst(), { id: p.id, ready: true }, 'at 101%');
  const d = mk(); buildAll(d); d.S.cash = d.cupCost(); assert.deepStrictEqual(d.foundFirst(), { id: 'cup', ready: true }); d.S.cash = 0; d.S.till = 0; d.S.cups = 300; assert.strictEqual(d.foundFirst(), null, 'far off: nothing to wait for');
  assert.ok(/function confirmDlg[\s\S]{0,240}acts stick/.test(src('js/game.js')), 'the answers stay in sight on a low screen');
  // the page: the banner and the gold button wait for it, ten minutes at most; the card and its question both say it
  const g = src('js/game.js'); assert.ok(/foundHeld < 600 && core\.foundFirst\(\)/.test(g)); assert.strictEqual((g.match(/firstLine\(\)/g) || []).length, 3); assert.ok(!/fi\.worth \? o\.ready/.test(g), 'the goal does not name a button that is not there');
  ['You can pay for this now: {p}. Do that first: in the next company it costs half.', 'Only minutes away: {p}. Do that first: in the next company it costs half.', 'You can pay for the {c} now. Win it first: you keep it in every company.', 'The {c} is only minutes away. Win it first: you keep it in every company.'].forEach(k => assert.ok(g.includes(k) && spanish[k], k));
});

test('phones: the arrow to the next step shows there too', () => {
  const css = src('index.html'); assert.ok(css.includes('id="guide"')); assert.ok(!/#guide\s*\{[^}]*display:\s*none/.test(css), 'the arrow is hidden on some screens');
});

test('staff panel: it says what every helper does, locked or not, and what the next training level adds', () => {
  const js = src('js/game.js'), desc = new Function('return ' + js.slice(js.indexOf('var ROLE_DESC = ') + 16, js.indexOf('};', js.indexOf('var ROLE_DESC = ')) + 1))();
  D.STAFF.forEach(s => { assert.ok(desc[s.id], s.id); assert.ok(spanish[desc[s.id]], 'no Spanish: ' + desc[s.id]); });
  const panel = js.slice(js.indexOf('function renderStaff()'), js.indexOf('function renderCars()'));
  assert.strictEqual(panel.split('tr(ROLE_DESC[id])').length - 1, 2, 'on the locked row and on the open one'); assert.ok(!/all \? [^;]*ROLE_DESC/.test(panel), 'not only while nobody is hired');
  D.UPGRADES.forEach(u => assert.ok(u.what && spanish[u.what], u.id)); assert.ok(/tr\(u\.what\) \+ '\. ' \+ tr\('Opens with: \{p\}'/.test(js));
  ['Training: level {n} makes them {p}% faster', 'All hired', 'Opens with: {p}'].forEach(k => { assert.ok(js.includes("'" + k + "'"), k); assert.ok(spanish[k], 'no Spanish: ' + k); });
  const c = mk(); buildAll(c, 'cashier'); c.S.cash = 1e12;
  for (let i = 0; i < 12; i++) { const was = c.trainMult('cashier'), said = c.trainAdds('cashier'); assert.ok(c.train('cashier').ok); assert.strictEqual(said, Math.round((c.trainMult('cashier') / was - 1) * 100)); }
});

test('words: people are hired and districts opened, not built; a phone is never told to press E; all of it in Spanish', () => {
  const js = src('js/game.js'), says = k => { assert.ok(js.includes("'" + k + "'"), k); assert.ok(spanish[k], 'no Spanish: ' + k); };
  ['Hired: {r}', 'New district!', 'You need {m} more: {p}', '1 helper', '{a} working, {b} waiting for a car'].forEach(says);
  // "Build the Open Harbor Row?", "$40 more for the Hire a mechanic": a pad's name does not go after "the"
  Object.keys(spanish).forEach(k => assert.ok(!/\bthe \{p\}/.test(k), k));
  for (const m of js.matchAll(/'[^'\n]*[Pp]ress E[^'\n]*'/g)) assert.ok(/touchUI\(\) \?[^;]*$/.test(js.slice(m.index - 160, m.index)), 'said on a phone too: ' + m[0]);
  for (const m of js.matchAll(/\btr\(('(?:[^'\\\n]|\\.)*')/g)) { const k = new Function('return ' + m[1])(); assert.ok(spanish[k], 'no Spanish: ' + k); }
  // restorers finish a car and send it on by themselves: no asking to keep it or sell it every few seconds
  assert.ok(/!\(S\.auto\.resto && core\.staffCount\('restorer'\) > 0\)\) toast\(tr\('Restoration finished/.test(js));
});

test('menu: the red dot on the Menu button is also on the tab it is about, and a locked car\'s button fits its card', () => {
  const js = src('js/game.js'), cars = js.slice(js.indexOf('function renderCars()'), js.indexOf('function renderDeal()')), css = src('index.html');
  assert.ok(/#tabs \[data-tab="con"\]'\)\.classList\.toggle\('alert', conNew\)/.test(js)); assert.ok(/#tabs button\.alert::after\{/.test(css));
  assert.ok(!cars.includes('Needs reputation level'), 'about 30 px wider than the card'); assert.ok(cars.includes("tr('Reputation level {n}'"));
});

test('scene: you see your outline when a building is in front of you', () => {
  const g = src('js/game.js'), w = src('js/world.js'), m = src('js/models.js');
  assert.strictEqual((g.match(/M\.person\('player'/g) || []).length, (g.match(/M\.ghost\(M\.person\('player'/g) || []).length, 'the player has an outline, in every outfit too');
  assert.ok(/GreaterDepth/.test(m) && /M\.ghost = /.test(m)); assert.strictEqual((w.match(/M\.solid\(g\)/g) || []).length, 2, 'the garage and every pad\'s building are drawn before it');
});

test('scene: the disc you stand on at the register is as thick as a pad, so the lot\'s paint cannot bury it', () => {
  const w = src('js/world.js'), h = +/var pad = mesh\(cyl\([\d.]+, [\d.]+, ([\d.]+),/.exec(w)[1], base = +/var base = new THREE\.Mesh\(cyl\([\d.]+, [\d.]+, ([\d.]+),/.exec(w)[1];
  assert.ok(h >= base, h + ' under ' + base);
});

test('scene: nothing stands in front of the first car: the tool rack\'s board and beam wait for the first pay', () => {
  const w = src('js/world.js'); assert.ok(/var hush = !core\.S\.stats\.serve; pad\.label\.visible = !hush;\s*pad\.beam\.visible = st === 'open' && !hush;/.test(w));
  const c = mk(); assert.ok(!c.S.stats.serve && c.S.cash < c.padCost('tools')); while (c.work(0, 0.5) < 1); assert.ok(c.S.stats.serve === 1 && c.S.cash >= c.padCost('tools'), 'the first pay buys it, so the board comes up green');
});

test('phones: at the wheel the arrow, the race clock and the goal card keep clear of each other and of the buttons', () => {
  const css = src('index.html'), js = src('js/game.js');
  assert.ok(/body\.touch\.drive\.canact #hObj\{[^}]*width:calc\(100vw - 112px/.test(css), 'the Use button at a race\'s start lay over the goal card');
  assert.ok(js.includes("classList.toggle('racing', !!race.run)") && js.includes("$('objList').hidden = done || (!!race.run && !objBusy); $('goal').hidden = !pad || !!race.run;"), 'a race shows only the arrow to the next gate');
  // the round buttons are 44 to 86 px wide: their Spanish words are short too
  for (const m of css.matchAll(/<button class="tb"[^>]*>([^<]+)</g)) assert.ok((spanish[m[1]] || m[1]).length <= 6, m[1] + ': ' + spanish[m[1]]);
});

test('the box up top: one card, two lines and at most the next build small between them, and everything that floats keeps clear of it', () => {
  const css = src('index.html'), js = src('js/game.js'), box = css.slice(css.indexOf('<div id="hObj">'), css.indexOf('<div id="hTR">')); ['objList', 'guide', 'goalX', 'gNext', 'gnX', 'gnArr', 'jobLn'].forEach(id => assert.ok(box.includes('id="' + id + '"'), id)); assert.ok(js.includes("nw2 = !race.run && !objBusy && aim && (bn || !pad) ? nextWords() : null"), 'the next build is always in the box, once'); assert.strictEqual((box.match(/class="chip"/g) || []).length, 1, 'one card');
  ['#toasts', '#raceHud'].forEach(q => assert.ok(new RegExp('\\n' + q + '\\{[^}]*top:calc\\(var\\(--boxb').test(css), q)); assert.ok(/body\.touch #prompt\{bottom:calc\(var\(--boxt/.test(css)); assert.ok(/setProperty\('--boxb'/.test(js) && /setProperty\('--boxt'/.test(js));
  // which line comes second
  const f = js.slice(js.indexOf('function secondLine() {'), js.indexOf('function goalBox(')), say = o => new Function('o', 'D', `var race = { run: o.race }, objBusy = false, jobSeen = 'x', jobAt = o.at == null ? -1e9 : o.at, performance = { now: function () { return 1e6; } }, P = { mode: o.mode || 'walk' }, aim = o.aim, S = { cash: o.cash || 0, obj: o.obj || 0 }, barnMute = o.mute || 0, core = { objective: function () { return { k: o.k || 'cash' }; }, barn: { crates: function () { return o.crates || 0; }, now: function () { return { nth: 0, job: o.fresh ? 0 : 1, m: 0 }; } }, jobs: { today: function () { return [{ i: 'x', n: '' }]; }, line: function () { return o.job; }, drop: function () { return o.drop; } }, padCost: function () { return 100; }, income: function () { return 1; } }; ${f} return secondLine();`)(o, D);
  const pad = { pad: 'lift', why: 'goal' }; assert.strictEqual(say({ aim: pad, job: 0 }), 'pad'); assert.strictEqual(say({ aim: pad, job: 1, cash: 30 }), 'job', 'too dear for now: a job meanwhile'); assert.strictEqual(say({ aim: pad, job: 1, cash: 60 }), 'pad', 'you can pay for it within a minute');
  assert.strictEqual(say({ aim: pad, job: 1, cash: 500, at: 1e6 - 30000 }), 'job', 'a job you are in the middle of'); assert.strictEqual(say({ aim: pad, job: 1, cash: 500, mode: 'drive', drop: {} }), 'job', 'parts on board'); assert.strictEqual(say({ aim: pad, job: 1, cash: 500, race: {} }), '', 'a race'); assert.strictEqual(say({ aim: null, job: 0 }), '');
  // crates in the old barn: ahead of a job for a minute and a half, never over a pad you can pay for or a job you are in the middle of
  assert.strictEqual(say({ aim: pad, job: 1, cash: 30, crates: 2 }), 'barn'); assert.strictEqual(say({ aim: pad, job: 1, cash: 30, crates: 2, mute: 91 }), 'job'); assert.strictEqual(say({ aim: pad, job: 0, cash: 30, crates: 2, mute: 999 }), 'barn'); assert.strictEqual(say({ aim: pad, job: 1, cash: 60, crates: 2 }), 'pad'); assert.strictEqual(say({ aim: pad, job: 1, crates: 2, at: 1e6 - 30000 }), 'job'); assert.strictEqual(say({ aim: null, job: 0, crates: 1, race: {} }), '');
  assert.strictEqual(say({ aim: pad, job: 0, cash: 30, crates: 2, k: 'barn' }), 'pad', 'the goal is about the barn already'); assert.strictEqual(say({ aim: pad, job: 0, crates: 2, fresh: 1, k: 'barn' }), 'pad', 'also when it has just opened'); assert.strictEqual(say({ aim: pad, job: 1, cash: 30, crates: 2, k: 'barn' }), 'job');
  // the barn has just opened and you have not been in it: that first, even over a pad you can pay for, for a minute and a half
  assert.strictEqual(say({ aim: pad, job: 1, cash: 500, crates: 3, fresh: 1 }), 'barn'); assert.strictEqual(say({ aim: pad, job: 1, cash: 500, crates: 3, fresh: 1, mute: 91 }), 'pad');
});
test('offline: the page shows what went into your cash', () => {
  const js = src('js/game.js'); assert.ok(js.includes('wbTotal = Math.max(0, away.total - away.spent)'));
});
test('menu: on a computer the window keeps one height on every tab', () => {
  assert.ok(/@media \(min-width:701px\) and \(min-height:501px\)\{#panel:not\(\.look\) \.card\{height:min\(\d+px,100%\);/.test(src('index.html')));
});
test('music: three loops, two that take turns and one for driving, changing over only on a bar line', () => {
  const w = { GH: {} }; new Function('window', 'document', src('js/audio.js'))(w, {}); const A = w.GH.Audio, L = A.LOOPS; assert.strictEqual(L.length, 3);
  L.forEach(m => { assert.ok(m.lead.length === m.ch.length * 8 && m.bass.length === m.ch.length * 4, m.name); assert.ok(m.bpm > 80 && m.bpm < 150); m.lead.forEach(n => assert.ok(n === 0 || (n > 60 && n < 90))); m.bass.forEach(n => assert.ok(n === 0 || (n > 30 && n < 60))); });
  assert.ok(new Set(L.map(m => m.bpm)).size === 3 && new Set(L.map(m => m.lead.join())).size === 3);
  const go = n => { const o = []; for (let i = 0; i < n; i++) { const q = A.nextStep(); assert.ok(q.m === L[q.loop] && q.s < q.m.lead.length); o.push([q.loop, q.s]); } return o; }, seq = o => o.map(x => x[0]).filter((x, i, a) => !i || x !== a[i - 1]);
  const home = go(8 * 8 * 14); assert.deepStrictEqual(seq(home).slice(0, 4), [0, 1, 0, 1], 'they take turns'); home.forEach((x, i) => { if (i && x[0] !== home[i - 1][0]) assert.ok(x[1] === 0 && home[i - 1][1] === L[home[i - 1][0]].lead.length - 1, 'at the end of the tune'); });
  go(3); A.drive(true); const road = go(8 * 9); const k = road.findIndex(x => x[0] === 2); assert.ok(k > 0 && k <= 8 && road[k - 1][1] % 8 === 7, 'after this bar'); assert.ok(road.slice(k).every(x => x[0] === 2)); A.drive(false); assert.ok(go(9).pop()[0] !== 2);
  const js = src('js/game.js'); assert.ok(js.includes('Au.drive(true)') && js.includes('Au.drive(false)'));
});

// ---------- pacing: a scripted busy player (one bay at a time, cars take 2.5 s to drive in, walking takes time)
function bot(limit, stop) {
  let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  let clock = 1e12; const c = makeCore(null, { now: () => clock, random: rnd });
  const S = c.S, at = {}, mark = (k, t) => { if (at[k] == null) at[k] = t; }, hires = [];
  let t = 0, busy = 0, bay = -1, collectT = 0;
  const order = D.PADS.map(p => p.id);
  while (t < limit) {
    const dt = t < 900 ? 0.1 : 0.5;
    if (busy > 0) busy -= dt;
    else {
      const bl = c.bayList(), ok = b => b.cust && !b.staffed && (b.cust.t > 2.5 || b.cust.id <= 11);
      const pick = bl.find(b => b.i === bay && ok(b)) || bl.find(ok);
      if (pick) { if (pick.i !== bay) { bay = pick.i; busy = 1.5; } else c.work(pick.i, dt); }
    }
    c.step(dt); clock += dt * 1000; t += dt;
    // every helper bought (pad or panel), in order, with the time: the gaps should grow as the game goes on
    c.ev.forEach(e => { if (e.t === 'hired') hires.push([e.role, t, e.cost / Math.max(c.expectRate(), 0.5)]); }); c.ev.length = 0;
    // a busy player wakes slackers within a few seconds (they are often across the lot)
    c.slackers().forEach(x => { if (x.t > 5) c.wake(x.key); });
    if (S.cash > 0) mark('pay', t);
    if (S.staff.mechanic >= 1) mark('mech', t);
    if ((collectT += dt) > 25 && S.till > 0) { c.collect(); collectT = 0; busy = Math.max(busy, 4); }
    if (c.gift && c.gift.t > 6) { c.openGift(); busy = Math.max(busy, 4); }
    const next = order.find(id => c.padState(id) === 'open');
    if (next && S.cash >= c.padCost(next)) { c.buy(next); busy = Math.max(busy, 3); mark(next, t); mark('pads' + c.builtCount(), t); }
    const ref = next ? c.padCost(next) : 1e15;
    for (const st of D.STAFF) { const r = st.id; if (S.staff[r] < c.staffCap(r) && c.hireCost(r) < S.cash * 0.6 && c.hireCost(r) < ref * 0.6) c.hire(r); }
    for (const st of D.STAFF) if (S.staff[st.id] > 0 && c.trainLevel(st.id) < D.TRAIN.max && c.trainCost(st.id) < S.cash * 0.15 && c.trainCost(st.id) < ref * 0.1) c.train(st.id);
    for (const u of D.UPGRADES) { if (u.need && !c.has(u.need)) continue; const q = c.upgradeQuote(u.id, 1); if (q.n && q.cost < S.cash * 0.3 && q.cost < ref * 0.15) c.upgrade(u.id, 1); }
    if (c.has('show')) {
      const cap = c.tierCap(), lvl = c.repLevel();
      while (S.stock.length < c.displays()) {
        const opts = D.CARS.filter(x => x.forSale !== false && !x.perk && c.trade(x.id) && x.rep <= lvl && x.tier <= cap && c.stockPrice(x.id) < S.cash * 0.25);
        if (!opts.length) break; c.buyStock(opts[opts.length - 1].id);
      }
    }
    if (t > 120) S.contracts.offer.slice().forEach(id => c.acceptContract(id));
    if (at[stop || 'marina']) break;
  }
  at.hires = hires;
  return at;
}
test('pacing: a fast, easy start, then slower and slower', () => {
  const at = bot(5 * 3600), m = s => (s / 60).toFixed(1) + ' min';
  const tm = s => s < 120 ? s.toFixed(0) + ' s' : m(s);
  if (process.argv.includes('--pace')) {
    console.log(Object.keys(at).filter(k => k !== 'hires' && (!/^pads/.test(k) || k === 'pads5')).map(k => k + ' ' + tm(at[k])).join(' · '));
    console.log('helpers bought (when, and price in seconds of income): ' + at.hires.map(h => h[0] + ' ' + tm(h[1]) + ' (' + tm(h[2]) + ')').join(' · '));
  }
  // every helper is bought, each costs more of your income later on (first third vs last, first half vs second), and late ones come far apart
  const ht = at.hires.map(h => h[1]), hp = at.hires.map(h => h[2]);
  assert.ok(ht.length >= 12, 'helpers bought: ' + ht.length);
  const third = Math.floor(ht.length / 3), mean = (a, b) => hp.slice(a, b).reduce((x, y) => x + y, 0) / (b - a);
  const hc = [mean(0, third), mean(third, 2 * third), mean(2 * third, ht.length)];
  const gap = (a, b) => (ht[b] - ht[a]) / (b - a), hg = [gap(0, third), gap(2 * third, ht.length - 1)];
  if (process.argv.includes('--pace')) console.log('helper price in seconds of income, by thirds: ' + hc.map(tm).join(' -> ') + '; average gap first third ' + tm(hg[0]) + ', last third ' + tm(hg[1]));
  const half = Math.floor(hp.length / 2), hh = [mean(0, half), mean(half, hp.length)];
  if (process.argv.includes('--pace')) console.log('helper price by halves: ' + hh.map(tm).join(' -> '));
  assert.ok(hc[2] > hc[0] * 2 && hh[1] > hh[0] * 1.5, 'helper prices ' + hc.map(tm) + ' / ' + hh.map(tm));
  assert.ok(hg[1] > hg[0] * 4, 'late helpers come far apart: ' + hg.map(tm));
  assert.ok(at.pay < 5, 'first pay at ' + at.pay);
  assert.ok(at.tools < 15, 'first pad at ' + at.tools);
  assert.ok(at.pads5 < 90, 'five pads at ' + at.pads5);
  assert.ok(at.mech < 90, 'first mechanic at ' + at.mech);
  // the first six pads come about one every 10 to 20 seconds
  const gaps = ['tools', 'bay2', 'mech1', 'lift', 'sign', 'wait'].map((id, i, a) => i ? at[id] - at[a[i - 1]] : at[id]);
  assert.ok(gaps.every(g => g < 32), 'gaps ' + gaps.map(g => g.toFixed(0)));
  assert.ok(at.show > 8 * 60 && at.show < 15 * 60, 'showroom at ' + m(at.show));
  assert.ok(at.hypershow > 45 * 60 && at.hypershow < 80 * 60, 'hypercar pavilion at ' + m(at.hypershow));
  assert.ok(at.marina > 2.5 * 3600 || !at.marina, 'marina at ' + m(at.marina || 0) + ' (hours)');
  // and it slows down: each stretch of the climb takes longer than the one before
  assert.ok(at.expand < at.show - at.expand && at.show - at.expand < at.coast - at.show && at.coast - at.show < at.hypershow - at.coast);
});

test('pacing: the late prices keep climbing, and Motor Valley is out of reach without founding', () => {
  // the whole game, over days of short visits, is measured in shop/PRICING.md
  const c = D.PADS.filter(p => p.stage >= 6).map(p => p.cost); c.forEach((x, i) => { if (i) assert.ok(x / c[i - 1] >= 6 && x / c[i - 1] <= 100, 'x' + x / c[i - 1]); });
  const at = bot(9 * 3600, 'valley'), m = s => (s / 60).toFixed(1) + ' min';
  if (process.argv.includes('--pace')) console.log('one company, no founding: ' + ['hypershow', 'tower', 'estate', 'marina', 'valley'].map(k => k + ' ' + (at[k] ? m(at[k]) : 'never')).join(' · '));
  assert.ok(at.tower && at.estate > at.tower); assert.ok(!at.valley || at.valley > 5 * 3600, 'without founding, Motor Valley is far off');
});

// ---------- today's jobs (js/jobs.js, ../tycoon-jobs.js)
// a player's hands doing one job: walking and driving are times and straight lines here (the page has the real ones), the rest are the
// calls the page makes. One step of 0.1 s; w is this player's own memory
function hands(c, j, w) {
  const S = c.S, d = c.jobs.def(j.i), step = () => { c.clock.t += 100; c.step(0.1); }, wait = n => { w.wait = n; };
  c.mine = ''; if (w.wait > 0) { w.wait -= 0.1; if (w.keep) c.mine = w.keep; step(); return; }
  if (d.on === 'fix') { w.keep = c.mine = 'bay:0'; const x = c.bayList()[0].cust; if (x && x.t >= 1.6) c.work(0, 0.1); }
  else if (d.on === 'stage') {
    w.keep = c.mine = 'resto';
    if (c.restoreReady()) { c.finishRestore(!c.has('show')); wait(1); } else if (!S.resto) { const id = c.jobs.wreck() || c.wrecks().filter(x => c.wreckPrice(x.id) <= S.cash * 0.2).slice(-1)[0].id; c.buyWreck(id); wait(1); } else c.restoreWork(0.1);
  } else if (d.on === 'race') {
    if (!w.run) { w.run = j.i === 'ridge' ? 'ridge' : 'sprint'; w.t = 0; w.k = 0; assert.ok(c.raceStart(w.run, 6)); }
    const r = D.RACES.find(x => x.id === w.run), n = 6 * r.laps, T1 = j.a ? j.a - 1 : r.bronze + 5; w.t += 0.1; c.jobs.drove(0.1, { uid: 1, x: 0, z: 0, speed: 20, slip: 0, impact: 0 });
    while (w.k < n && w.t >= T1 * (w.k + 1) / n) c.raceCheckpoint(w.k++); if (w.k === n) { c.raceFinish(w.t); w.run = null; wait(14); }
  } else if (d.on === 'drop' || d.on === 'metre' || d.on === 'drift') {
    if (!w.v) { w.v = { uid: 1, x: 40, z: 48, speed: 0, slip: 0, impact: 0 }; w.n = 0; }
    const v = w.v, sp = c.driveStats(v.uid).top * 0.75 * 0.4, at = c.jobs.drop(); w.n++;
    if (d.on === 'drop' && at) { const dx = at.x - v.x, dz = at.z - v.z, m = Math.hypot(dx, dz) * 1.2 || 1; v.x += dx / m * sp * 0.1; v.z += dz / m * sp * 0.1; }
    v.speed = sp + 3; v.slip = d.on === 'drift' && w.n % 60 < 12 ? 6 : 0; if (j.i === 'tour' && j.s && j.s[v.uid] >= d.per) { v.uid = c.S.cars.find(x => !(j.s[x.uid] >= d.per)).uid; wait(10); }
    c.jobs.drove(0.1, v);
  } else if (d.on === 'gift') { if (c.gift && c.gift.t > 7) c.openGift(); }
  else if (d.on === 'sell') { w.keep = c.mine = 'show'; const b = S.buyers.find(x => x.t > 3); if (b && c.sellTo(b.id)) wait(3); else if (S.stock.length < c.displays()) c.buyStock(D.CARS.find(x => x.tier === 1 && !x.starter && x.forSale !== false).id); }
  else if (d.on === 'custom') { const p = Object.keys(D.CUSTOM).find(x => !(j.s && j.s[x])); c.customize(1, p, c.S.cars[0].c[p] === 1 ? 2 : 1); wait(12); }
  step();
}
function doJob(c, j, secs) { const w = {}; let t = 0; while (t < secs && !j.d) { hands(c, j, w); c.ev.length = 0; t += 0.1; } c.mine = ''; return t; }
{
  const Daily = require('../tycoon-jobs.js'), Jobs = require('./js/jobs.js'), ES = {}; new Function('window', 'BackRoomLang', require('fs').readFileSync(__dirname + '/es.js', 'utf8'))({ BackRoomLang: 1 }, { add: o => Object.assign(ES, o) });
  const ok = (c, name) => test(name, () => assert.ok(c, name)), copy = o => JSON.parse(JSON.stringify(o)), NOON = new Date(2026, 11, 20, 12).getTime();
  const make = o => { const c = mk(o && copy(o)); c.save = () => copy(c.S); return c; }, day = c => { c.S.jobs = { t: Daily.WAIT, d: 0, j: [], p: [], b: 0 }; return copy(c.S); }, today = (o, ids) => { const c = make(o); c.jobs.now = () => NOON; c.jobs.only(ids); return c; };
  // twenty minutes into a first company; and one with everything up to the pavilion, a full crew and points to found with
  const a = mk(); buildAll(a, 'expand'); a.S.cash = 3000; run(a, 30); const e0 = day(a);
  const b = mk(); buildAll(b, 'hypershow'); b.foreAnswer(1); b.S.cash = 1e12; D.STAFF.forEach(r => { while (b.S.staff[r.id] < b.staffCap(r.id)) b.S.staff[r.id]++; }); b.S.up.gear = 30; b.S.life = b.S.cycle = 1e13; ['sprig', 'meridian'].forEach(id => b.S.cars.push({ uid: ++b.S.uidN, id, c: Object.assign({}, b.S.cars[0].c), gal: false }));
  ['sprig', 'haulwell', 'meridian', 'sprig'].forEach(id => b.S.stock.push({ uid: ++b.S.uidN, id, c: Object.assign({}, b.S.cars[0].c), gal: false })); b.S.races = { sprint: { best: 40, medal: 2, ghost: null } }; run(b, 60); const l0 = day(b);
  const took = require('../tycoon-jobs-test.js')({
    ok, make, early: () => e0, late: () => l0, es: ES, step: (c, s) => { for (let i = 0; i < s * 10; i++) { c.clock.t += 100; c.step(0.1); } c.ev.length = 0; },
    away: (c, s) => { c.S.lastSeen = c.clock.t; c.clock.t += s * 1000; c.welcomeBack(); c.ev.length = 0; },
    hands: (c, id) => doJob(c, c.jobs.today().find(x => x.i === id), 900),
    coin: c => c.S.fp, gain: c => c.prestigeGain(), on: c => !!c.S.boosts.job && c.S.boosts.job.mult === 2 && c.S.boosts.job.until - c.clock.t > c.jobs.mins * 50000 });
  if (process.argv.includes('--pace')) console.log('jobs done by hand, seconds: ' + Object.keys(took).map(i => i + ' ' + Math.round(took[i])).join(', '));

  test('jobs: the crew fixes, restores and sells while the same jobs are on, and none of it counts', () => {
    const c = today(l0, ['fix', 'steps', 'sell']), n = {}; for (let i = 0; i < 1800; i++) { c.clock.t += 100; c.step(0.1); c.ev.forEach(e => { n[e.t] = (n[e.t] || 0) + 1; }); c.ev.length = 0; }
    assert.ok(n.jobdone > 50 && n.stage > 20 && n.sold > 3, JSON.stringify(n)); assert.ok(c.jobs.today().every(j => j.n === 0));
  });
  test('jobs: the crew steps back only where you stand, only for a job that asks for it, and not while away', () => {
    const free = (ids, mine, secs) => { const c = today(l0, ids); let n = 0; for (let i = 0; i < (secs || 40) * 10; i++) { c.mine = mine; c.clock.t += 100; c.step(0.1); c.ev.forEach(e => { if (e.t === 'jobdone' && e.bay === 0) n++; }); c.ev.length = 0; } return n; };
    const all = free(['races', 'sell', 'parts'], 'bay:0'); assert.ok(all > 10); assert.strictEqual(free(['fix', 'sell', 'parts'], 'bay:0'), 0); assert.ok(free(['fix', 'sell', 'parts'], 'bay:0', 90) > 10, 'and goes on when nothing is done there'); assert.ok(free(['fix', 'sell', 'parts'], 'bay:1') > 10); assert.ok(free(['fix', 'sell', 'parts'], '') > 10);
    const c = today(l0, ['fix', 'steps', 'sell']), k = today(l0, ['races', 'parts', 'gifts']); [c, k].forEach(x => { x.mine = 'bay:0'; x.S.lastSeen = x.clock.t; x.clock.t += 36e5; x.r = x.welcomeBack(); }); near(c.r.total, k.r.total, 0.05, 'away pay is the same');
  });
  test('jobs: waiting for a buyer is not idling: after a quiet minute the salespeople still leave the next one to you', () => {
    const c = today(l0, ['sell', 'races', 'parts']), go = (n, quiet) => { for (let i = 0; i < n * 10; i++) { if (quiet) c.S.buyers.length = 0; c.mine = 'show'; c.clock.t += 100; c.step(0.1); } }; go(60, true); assert.ok(c.jobs.yours('show', 'sell'));
    let k = 0; while (!c.S.buyers.length && k++ < 600) go(0.1); go(10); assert.ok(c.S.buyers.some(b => b.t > 5 && b.st === 'look'), 'still waiting for you'); go(60); assert.ok(!c.jobs.yours('show', 'sell'), 'left alone, they go on');
  });
  test('jobs: the wreck a job names comes in while the player is at the bay; one a restorer touched does not count; and a job skipped costs nothing', () => {
    const c = today(l0, ['wreck', 'races', 'gifts']), id = c.S.jobs.j[0].a; c.S.resto = null; assert.ok(c.wrecks().some(w => w.id === id)); assert.strictEqual(c.jobs.wreck(), '');
    c.mine = 'resto'; let k = 0; while (!(c.S.resto && c.S.resto.id === id) && k++ < 300) { c.clock.t += 100; c.step(0.1); } assert.ok(k < 300 && c.jobs.wreck() === id, 'it comes in'); run(c, 10); assert.strictEqual(c.S.resto.stage, 0, 'and waits');
    c.mine = ''; while (c.S.resto.stage < 2 && k++ < 900) { c.clock.t += 100; c.step(0.1); } c.mine = 'resto'; const uid = c.S.resto.uid; while (c.S.resto && c.S.resto.uid === uid && !c.restoreReady()) { c.restoreWork(0.1); c.step(0.1); } assert.strictEqual(c.S.jobs.j[0].n, 0, 'a restorer had begun it');
    const stages = (ids, mine) => { const x = today(l0, ids); let n = 0; for (let i = 0; i < 1800; i++) { x.mine = mine; x.clock.t += 100; x.step(0.1); x.ev.forEach(e => { if (e.t === 'stage') n++; }); x.ev.length = 0; } return n; };
    const all = stages(['races', 'gifts', 'parts'], ''); assert.ok(all > 20); near(stages(['wreck', 'steps', 'parts'], ''), all, 0.1, 'skipped'); assert.ok(stages(['wreck', 'steps', 'parts'], 'resto') > all * 0.6, 'standing there with idle hands');
  });
  test('jobs: races count only under the time, or without a crash; a bump starts the metres again; parts go from place to place', () => {
    const c = today(e0, ['sprint', 'neat', 'clean']), [s, n, m] = c.S.jobs.j, race = (secs, bump) => { c.raceStart('sprint', 6); for (let i = 0; i < 6; i++) c.raceCheckpoint(i); c.jobs.drove(0.1, { uid: 1, x: 0, z: 0, speed: 10, slip: 0, impact: bump ? 9 : 0 }); c.raceFinish(secs); };
    race(s.a + 0.5, true); assert.ok(!s.n && !n.n); race(s.a + 0.5); assert.ok(!s.n && n.n === 1); race(s.a - 0.5, true); assert.ok(s.n === 1 && n.n === 1); assert.strictEqual(s.a, 55);
    for (let i = 0; i < 100; i++) c.jobs.drove(0.1, { uid: 1, x: 0, z: 0, speed: 20, slip: 0, impact: 0 }); assert.ok(m.n > 190); c.jobs.drove(0.1, { uid: 1, x: 0, z: 0, speed: 20, slip: 0, impact: 9 }); assert.strictEqual(m.n, 0);
    const p = today(e0, ['parts']), at = [p.jobs.drop()]; assert.ok(at[0]); p.jobs.drove(0.1, { uid: 1, x: at[0].x + 20, z: at[0].z, speed: 9, slip: 0, impact: 0 }); assert.strictEqual(p.S.jobs.j[0].n, 0);
    while (p.jobs.drop()) { const d = p.jobs.drop(); at.push(d); p.jobs.drove(0.1, { uid: 1, x: d.x, z: d.z, speed: 9, slip: 0, impact: 0 }); } assert.ok(p.S.jobs.j[0].d); at.slice(2).forEach((q, i) => { const g = Math.hypot(q.x - at[i + 1].x, q.z - at[i + 1].z); assert.ok(g > 90 && g < 240, 'places ' + g); });
    // every place is on a road of the open town (world.js needs a page, so its list is read from the file), clear of the buildings' side of it
    const roads = JSON.parse(require('fs').readFileSync(__dirname + '/js/world.js', 'utf8').match(/var ROADS = (\[\[.*?\]\])/)[1]); Jobs.DROPS.forEach(q => assert.ok(roads.some(r => q[0] > r[0] + 3 && q[0] < r[2] - 3 && q[1] > r[1] + 3 && q[1] < r[3] - 3), 'on a road: ' + q));
  });
  test('jobs: founding a new company keeps today and the boosts, and swaps what it can no longer do', () => {
    const c = today(l0, ['steps', 'races', 'fix']); c.S.jobs.j[1].n = 1e9; c.jobs.look(); assert.ok(c.prestige().ok); run(c, 3); const now = c.jobs.today();
    assert.ok(now.length === 3 && now.some(j => j.i === 'races' && j.d) && !now.some(j => j.i === 'steps') && c.jobs.kept() === 1, JSON.stringify(now));
  });
  test('jobs: the page loads them before core.js, and has the line and the tab', () => {
    const h = require('fs').readFileSync(__dirname + '/index.html', 'utf8'); assert.ok(/<script src="\.\.\/tycoon-jobs\.js"><\/script>\s*<script src="js\/jobs\.js"><\/script>\s*<script src="js\/core\.js">/.test(h)); assert.ok(h.includes('id="jobLn"') && h.includes('data-tab="jobs"'));
  });
}

// ---------- the old barn (js/barn.js, js/wrecks.js, js/barnview.js)
{
  const Barn = require('./js/barn.js'), fs = require('fs'), read = f => fs.readFileSync(__dirname + '/' + f, 'utf8'), H = 36e5, MIN = D.CARS.filter(c => c.barn), ALL = Barn.jobs.length, F = D.BARN.first;
  const open = () => { const c = mk(); buildAll(c, D.BARN.need); run(c, 2); c.ev.length = 0; return c; }, again = c => mk(JSON.parse(JSON.stringify(c.S)), c.clock.t);
  const later = (c, h) => { c.clock.t += h * H; run(c, 2); return c.barn.crates(); }, job = c => { const j = c.barn.now(); for (let i = 0; i < j.bits; i++) c.barn.bit(i); return j; };
  const full = c => { while (c.barn.now()) { if (!c.barn.now().ready) later(c, 7); job(c); } };

  test('barn: opens with the restoration bay and not before, with three crates; the next ones come by the clock, played or not, and wait', () => {
    assert.strictEqual(D.BARN.need, 'resto'); const c = mk(); buildAll(c, D.PADS[D.PADS.findIndex(p => p.id === D.BARN.need) - 1].id); run(c, 3); assert.ok(!c.has(D.BARN.need) && !c.barn.open() && !c.S.barn && c.barn.now() === null && c.barn.crates() === 0);
    buildAll(c, D.BARN.need); run(c, 2); assert.ok(c.barn.open()); assert.strictEqual(c.barn.crates(), F); assert.strictEqual(c.ev.filter(e => e.t === 'barnOpen').length, 1); const g = D.BARN.every[0][1];
    near(c.barn.next(), g * 3600, 0.01); assert.strictEqual(later(c, g - 0.1), F); assert.strictEqual(later(c, 0.2), F + 1); assert.ok(c.ev.some(e => e.t === 'crate' && e.n === 1 && e.left === F + 1));
    c.S.lastSeen = c.clock.t; const d = again(c); d.clock.t += 24 * H; d.welcomeBack(); run(d, 2); assert.strictEqual(d.barn.crates(), F + 1 + Math.floor((24 + 0.1) / g), 'a day away is a day of crates');
    assert.strictEqual(later(d, 24 * 60), ALL, 'two months away: all of them wait, none is lost, and there are no more'); assert.ok(d.barn.next() === -1 && d.S.barn.got === ALL); assert.strictEqual(d.S.barn.n, 0, 'and none of the work was done');
  });
  test('barn: a save that is past the pad finds it open at its next visit, told once; one that has it keeps every bit of it', () => {
    const at = id => { const c = mk(); buildAll(c, id); run(c, 2); const o = JSON.parse(JSON.stringify(c.S)); delete o.barn; return o; }, live = (c, s) => { const l = []; for (let i = 0; i < s * 10; i++) { c.step(0.1); l.push(...c.ev.splice(0)); } c.told = l.filter(e => e.t === 'barnOpen').length; return c; }, visit = o => { const c = mk(o, 3e12); c.welcomeBack(); return live(c, 3); };
    ['resto', 'show', 'gallery', 'tower', 'arena'].forEach(id => { const c = visit(at(id)); assert.ok(c.barn.open() && c.barn.crates() === F && c.barn.done() === 0, id); assert.strictEqual(c.told, 1, id); assert.strictEqual(live(again(c), 3).told, 0, 'once'); });
    assert.ok(!visit(at('detailer')).barn.open(), 'not yet');
    // a second company, back at the start: the barn opened for it long ago
    const f = at('expand'); f.cycleN = 1; assert.ok(visit(f).barn.open()); const r = at('expand'); r.stats.restore = 2; assert.ok(visit(r).barn.open());
    const mine = { t: 3e12 - H, got: 12, n: 9, m: 5, paint: 4, seat: 2 }; ['expand', 'marina'].forEach(id => { const o = at(id); o.barn = Object.assign({}, mine); const c = visit(o); assert.deepStrictEqual(c.S.barn, mine); assert.strictEqual(c.told, 0); });
  });
  test('barn: a finished car also pays two minutes of what the business earns, and nothing else does', () => {
    const c = open(); c.divisionIncome = () => 1000; c.rate = 0; let cash = 0; const id = c.barn.now().car; assert.ok(D.BARN.prize <= 120, 'never enough to skip a stage');
    while (c.barn.now().car === id) { if (!c.barn.now().ready) later(c, 6); c.rate = 0; c.ev.length = 0; cash = c.S.cash; const j = job(c), last = j.job === j.of - 1; near(c.S.cash - cash, last ? 1000 * D.BARN.prize : 0, 1e-6); const e = c.ev.find(x => x.t === 'barn'); assert.ok(e.whole === last && e.cash === (last ? c.barn.paid : 0)); }
    const p = open(); p.divisionIncome = () => 0; while (p.barn.now().nth === 0) { if (!p.barn.now().ready) later(p, 6); p.rate = 0; job(p); } assert.ok(p.barn.paid >= D.BARN.least);
  });
  test('barn: a clock put back brings nothing twice, and one put far ahead and back again does not stop the crates', () => {
    const c = open(); later(c, 30); const n = c.barn.crates(); [9, 29].forEach(h => { c.clock.t -= h * H; run(c, 2); c.clock.t += h * H; run(c, 2); assert.strictEqual(c.barn.crates(), n); });
    const d = open(); d.S.barn.t = d.clock.t + 900 * H; run(d, 2); assert.strictEqual(d.barn.crates(), F); assert.ok(d.barn.next() <= D.BARN.every[0][1] * 3600); assert.strictEqual(later(d, D.BARN.every[0][1] + 0.1), F + 1);
  });
  test('barn: every bit is kept at once; a job takes one crate and all its bits, in any order; no crate, no work', () => {
    const c = open(), j = c.barn.now(); assert.ok(j.ready && j.car === D.WRECKS[0].id && j.job === 0 && j.kind === 'clear'); assert.ok(c.barn.bit(3) && !c.barn.bit(3) && !c.barn.bit(j.bits) && !c.barn.bit(-1)); assert.ok(c.barn.isDone(3) && !c.barn.isDone(2));
    const d = again(c); assert.ok(d.barn.isDone(3) && !d.barn.isDone(0), 'after a reload too'); for (let i = j.bits - 1; i >= 0; i--) d.barn.bit(i); assert.strictEqual(d.barn.done(), 1); assert.strictEqual(d.barn.crates(), F - 1); assert.ok(!d.barn.isDone(3));
    while (d.barn.crates()) job(d); assert.ok(!d.barn.now().ready && !d.barn.bit(0)); assert.strictEqual(d.barn.done(), F);
  });
  test('barn: every job adds 2% to all income for good, sales and services alike', () => {
    const c = open(), p = c.payMult(), s = c.saleMult(), l = c.legacyMult(); job(c); assert.ok(D.BARN.per >= 0.02); near(c.payMult(), p * (1 + D.BARN.per)); near(c.saleMult(), s * (1 + D.BARN.per)); near(c.legacyMult(), l); const d = again(c); near(d.payMult(), c.payMult()); full(d); near(d.barn.mult(), 1 + ALL * D.BARN.per);
  });
  test('barn: the last job of a car puts it in the collection in your colors; it counts there, and can be driven, painted and shown but never sold', () => {
    const c = open(), id = D.WRECKS[0].id, n = c.distinctOwned(), k = c.S.cars.length; assert.ok(c.barn.pick('paint', 6) && c.barn.pick('seat', 3) && !c.barn.pick('paint', D.PAINTS.length) && !c.barn.pick('seat', -1) && !c.barn.pick('roof', 1));
    while (c.barn.now().car === id) { if (!c.barn.now().ready) later(c, 5); assert.strictEqual(c.S.cars.length, k, 'not before'); job(c); }
    const car = c.S.cars[k]; assert.ok(car.id === id && car.c.paint === 6 && car.c.seat === 3 && c.S.seen[id]); assert.strictEqual(c.distinctOwned(), n + 1); assert.deepStrictEqual(c.barn.look(), { paint: -1, seat: 0 }, 'the next one starts in its own color');
    assert.strictEqual(c.listForSale(car.uid).ok, false); assert.ok(c.driveStats(car.uid).top > 0); const d = again(c), x = d.findCar(car.uid); assert.ok(x.c.paint === 6 && x.c.seat === 3); assert.strictEqual(d.listForSale(car.uid).ok, false);
    d.S.cash = 1e15; buildAll(d, 'gallery'); assert.ok(d.customize(car.uid, 'paint', 2).ok && d.customize(car.uid, 'finish', 1).ok); assert.strictEqual(d.customize(car.uid, 'spoiler', 1).ok, false, 'looks that would not fit it'); d.toggleGallery ? d.toggleGallery(car.uid) : 0;
  });
  test('barn: all six come one after another, each once, and then it is done', () => {
    const c = open(); full(c); assert.deepStrictEqual(c.S.cars.filter(x => MIN.some(m => m.id === x.id)).map(x => x.id), D.WRECKS.map(w => w.id)); assert.ok(c.barn.now() === null && !c.barn.bit(0) && c.barn.crates() === 0 && c.barn.next() === -1);
    const d = again(c); run(d, 2); assert.strictEqual(d.barn.done(), ALL); assert.strictEqual(d.carTotal, D.CARS.filter(x => !x.perk).length);
  });
  test('barn: its cars are never for sale, a wreck to buy, a prize for a goal, or what a customer drives up in', () => {
    const barn = new Set(MIN.map(c => c.id)); assert.ok(MIN.length === D.WRECKS.length && MIN.every(c => c.forSale === false && c.get && D.WRECKS.some(w => w.id === c.id)));
    const c = open(); for (const l of [1, 3, 5, 7, 10]) { c.S.rep = D.REP_LEVELS[l - 1]; assert.ok(!c.wrecks().some(w => barn.has(w.id))); for (let i = 0; i < 1500; i++) { c.step(0.1); c.bayList().forEach(b => { if (b.cust) assert.ok(!barn.has(b.cust.model), b.cust.model); }); } }
    c.S.cars = c.S.cars.slice(0, 1); for (let i = 0; i < 12; i++) { const s = c.stepCar(); if (!s) break; assert.ok(!barn.has(s.id)); c.S.cars.push({ uid: ++c.S.uidN, id: s.id, c: Object.assign({}, c.S.cars[0].c), gal: false }); }
  });
  test('barn: a new company keeps the barn, its crates and the work begun', () => {
    const c = open(); job(c); c.barn.bit(0); later(c, 12); const b = JSON.stringify(c.S.barn), m = c.barn.mult(); c.S.life = c.S.cycle = 1e15; assert.ok(c.prestige().ok); assert.strictEqual(JSON.stringify(c.S.barn), b); assert.strictEqual(c.barn.mult(), m); assert.ok(!c.has(D.BARN.need) && c.barn.open());
    assert.ok(later(c, 5) > 0 && c.barn.bit(1));
  });
  test('barn: a save without it, or with nonsense in it, loads', () => {
    const o = JSON.parse(JSON.stringify(open().S)); delete o.barn; const c = mk(o, 2e12); assert.strictEqual(c.S.barn, null); run(c, 2); assert.strictEqual(c.barn.crates(), F, 'a company with the bay finds it open');
    [5, 'x', [], {}, { t: -4 }, { t: NaN, n: 3 }].forEach(b => assert.strictEqual(Barn.clean(b), null));
    [{ t: 1e12, n: 1e9, got: -5, m: 1e30, paint: 99, seat: 'red' }, { t: 1e12, n: 2.5, got: 1, m: -1, paint: '3', seat: 1e9 }, { t: 1e12, got: 3, m: Infinity }].forEach(b => { const s = Barn.clean(b); assert.ok(s.n <= ALL && s.got <= ALL && s.got >= s.n && s.m >= 0 && s.paint >= -1 && s.paint < D.PAINTS.length && s.seat >= 0 && s.seat < D.BARN.seats.length && [s.n, s.got, s.m, s.paint, s.seat].every(Number.isInteger), JSON.stringify(s)); });
    const w = Barn.clean({ t: 1e12, got: 5, n: 0, m: 1e9 }); assert.ok(w.m < Math.pow(2, Barn.jobs[0].bits) - 1, 'never a job with every bit done and no reward');
    const k = mk(Object.assign(o, { cars: o.cars.concat({ uid: 77, id: 'wren', c: { paint: 3, seat: 99 }, gal: true }) })); const x = k.findCar(77); assert.ok(x.won && x.c.seat === D.BARN.seats.length - 1);
  });
  test('barn: jobs in an order that makes sense, crates for ten days, and none of it takes over 160 touches', () => {
    D.WRECKS.forEach(w => { const k = w.jobs.map(j => j[0]), at = x => k.indexOf(x); assert.ok(at('clear') === 0 && at('rust') > at('dents') && at('paint') > at('rust') && at('wheels') > at('paint') && at('engine') > 0, w.id); ['bed', 'seat', 'shine'].forEach(x => assert.ok(at(x) < 0 || at(x) > at('paint'))); });
    let t = 0; for (let i = D.BARN.first; i < ALL; i++) t += D.BARN.every.find(e => i < e[0])[1]; assert.ok(t / 24 > 9 && t / 24 < 11, 'days of crates: ' + t / 24);
    // touches at worst: one a bit; a dent 6; a part and its bolts 5; the starter 3; six sides wiped with ten strokes each
    const worst = { clear: b => b - 6 + 60, rust: () => 60, paint: () => 120, shine: () => 60, dents: b => b * 6, engine: b => (b - 1) * 3 + 3, bed: b => b * 3, wheels: b => b * 5, seat: b => b * 3 }; Barn.jobs.forEach(j => assert.ok(worst[j.kind](j.bits) <= 160, j.car + ' ' + j.kind));
  });
  // the shapes, with three.js and the model makers in a bare window
  const box = { console, Math, Object, Array, Float32Array, Uint8Array, Uint16Array, Uint32Array, Map, Set, WeakMap, performance: { now: () => 0 }, navigator: { userAgent: '' }, document: { createElementNS: () => ({ style: {} }), createElement: () => ({ getContext: () => null, style: {} }) } }; box.window = box.self = box.globalThis = box;
  let W = null; const vm = require('vm'); test('barn: its shapes load', () => { vm.createContext(box); ['../../lib/three/r187/three.min.js', '../modelkit.js', '../carkit.js'].forEach(f => vm.runInContext(read(f), box)); box.GH = { DATA: D }; vm.runInContext(read('js/wrecks.js'), box); W = box.GH.Wrecks; assert.ok(W); });
  test('barn: each job has as many bits as there are things to do, each part has a place, and nothing needs a part that comes after it', () => {
    D.WRECKS.forEach(w => { const n = {}; w.jobs.forEach(j => n[j[0]] = j[1]); assert.strictEqual(n.clear, W.junk(w.id).length + 6, w.id); W.junk(w.id).forEach(j => assert.ok(W.toy(j[0]).attributes.position.count > 20)); assert.strictEqual(n.engine, W.pieces(w.id, 'engine').length + 1, w.id); assert.strictEqual(n.wheels, W.pieces(w.id, 'wheels').length, w.id); assert.strictEqual(n.bed || 0, W.pieces(w.id, 'bed').length); assert.strictEqual(n.rust, 6); assert.strictEqual(n.paint, 12); assert.ok(!n.shine || n.shine === 6);
      ['engine', 'bed', 'wheels'].forEach(k => W.pieces(w.id, k).forEach((p, i, l) => { assert.ok(p.name && (p.geo || p.own || p.wheel), w.id + ' ' + p.name); p.after.forEach(a => assert.ok(a >= 0 && a < l.length && a !== i && !l[a].after.includes(i))); }));
      const done = new Set(), L = W.pieces(w.id, 'engine'); for (let k = 0; k < 20; k++) L.forEach((p, i) => { if (p.after.every(a => done.has(a))) done.add(i); }); assert.strictEqual(done.size, L.length, w.id + ' can be finished');
      const parts = W.parts(w.id, {}), own = W.pieces(w.id, 'wheels').filter(p => p.own); own.forEach(p => assert.ok(p.own === 'tail' ? parts.tail && parts.tail.index : parts.parts[p.own], w.id + ' has no ' + p.own)); });
  });
  test('barn: a car with dents has as many as the job counts, each on the paint and apart from the next', () => {
    vm.runInContext(read('js/barnview.js'), box); D.WRECKS.forEach(w => { const j = w.jobs.find(x => x[0] === 'dents'); if (!j) return; const L = box.GH.BarnView.dents(w.id, j[1]); assert.ok(j[1] <= 10, 'the skin has room for ten'); assert.strictEqual(L.length, j[1], w.id); L.forEach((d, i) => assert.ok(d.who === 'paint' && d.p.y > 0.2 && L.every((e, k) => k === i || e.p.distanceTo(d.p) > 0.3), w.id + ' ' + i)); });
  });
  test('barn: a finished car is one closed shape on its wheels, about the size it parks and drives by, and light enough for a phone', () => {
    MIN.forEach(c => { const s = W.CARS[c.body].size, a = W.shape(c.id, { paint: c.col, detail: 1 }), b = W.shape(c.id, { paint: c.col, detail: 0 }); a.geo.computeBoundingBox(); const q = a.geo.boundingBox; near(q.max.z - q.min.z, s.L, 0.13, c.id + ' length'); assert.ok(q.max.x - q.min.x < s.W + 0.35 && q.min.y > 0.02, c.id); assert.ok(a.geo.index.count / 3 < 16000 && b.geo.index.count < a.geo.index.count, c.id); assert.ok(!isNaN(q.max.x + q.min.y)); });
  });
  test('barn: a drag from the floor to the car works on it; only one that goes past it turns the view, and the view comes back', () => {
    const v = read('js/barnview.js'), src = v.slice(v.indexOf('    function heading('), v.indexOf('\n    }', v.indexOf('    function heading(')) + 6);
    // the car stands on the screen from 100 to 300 across and 100 to 200 down
    const to = new Function('car', 'v1', 'world', 'onScreen', 'innerHeight', src + '\nreturn heading;')({ size: { W: 2, L: 0, roof: 1 } }, { set: (x, y) => ({ x, y }) }, p => p, p => ({ x: 200 + p.x * 100, y: 200 - p.y * 100 }), 450);
    [[200, 300, 200, 280], [60, 420, 90, 370], [20, 150, 45, 150], [380, 40, 360, 55], [150, 215, 190, 215], [90, 90, 120, 90]].forEach(a => assert.ok(to(...a), 'on its way: ' + a));
    [[100, 300, 140, 300], [200, 280, 200, 300], [45, 150, 20, 150], [100, 40, 140, 40], [300, 300, 340, 302]].forEach(a => assert.ok(!to(...a), 'past it: ' + a));
    assert.ok(/if \(G\.down\([^\n]*ptr\.turn = false/.test(v) && /idle > \(rubs\(\) \? 1\.1 : 4\)\) back\(\)/.test(v));
  });
  test('barn: every word of it has its Spanish', () => {
    const ES = {}; new Function('window', 'BackRoomLang', read('es.js'))({ BackRoomLang: 1 }, { add: o => Object.assign(ES, o) }); const T = box.GH.BarnView.TEXT, need = [];
    for (const k in T) need.push(...T[k]); MIN.forEach(c => { need.push(c.cat, c.get); ['engine', 'bed', 'wheels'].forEach(k => W.pieces(c.id, k).forEach(p => need.push(p.name))); }); for (const m of (read('js/barnview.js') + read('js/game.js')).matchAll(/\btr\('((?:[^'\\]|\\.)+)'/g)) need.push(m[1].replace(/\\'/g, "'")); ['Cough!', 'Splutter!', 'Vroom!'].forEach(x => need.push(x));
    const miss = [...new Set(need)].filter(k => !ES[k]); assert.deepStrictEqual(miss, []); assert.ok(need.every(k => !/—|–/.test(k + ES[k])));
    D.WRECKS.forEach(w => w.jobs.forEach(j => assert.ok(T[j[0]] && T[j[0]].length === 3, j[0])));
  });
  test('goal box: a pad you can pay for has an arrow on whichever line names it', () => { const g = read('js/game.js'); assert.ok(/nRow = nx \? \$\('gNext'\) : \$\('gRow'\)/.test(g) && /home !== nRow/.test(g) && /nGo\.parentNode !== nRow\) nRow\.appendChild\(nGo\)/.test(g)); });
  test('barn: the page has it: scripts in order, its own layer that ads and the site\'s words leave alone, the way in, the line in the box', () => {
    const h = read('index.html'), g = read('js/game.js'), at = f => h.indexOf('<script src="js/' + f + '.js">'); assert.ok(at('data') < at('barn') && at('barn') < at('core') && at('wrecks') < at('models') && at('models') < at('barnview') && at('barnview') < at('game') && at('barn') > 0);
    const layer = h.match(/<div id="barn"[\s\S]*?\n  <\/div>/)[0]; assert.ok(/id="barn" hidden data-noi18n data-no-ad-refresh/.test(layer)); (layer.match(/<button[^>]*>/g)).forEach(b => assert.ok(b.includes('data-no-ad-refresh'))); [...new Set([...read('js/barnview.js').matchAll(/q\('(br\w+)'\)/g)].map(m => m[1]))].forEach(id => assert.ok(layer.includes('id="' + id + '"'), id));
    assert.ok(/anyOverlay\(\) \{[^\n]*barnV\.isOpen\(\)/.test(g) && /barnV\.isOpen\(\)\) barnV\.close\(\)/.test(g) && /barnV\.frame\(dt\)[^\n]*return;/.test(g)); assert.ok(/addEventListener\('blur', function \(\) \{ held = \{\}; \}\)/.test(read('js/barnview.js')), 'a key held while the window goes away is let go of'); assert.ok(/crates\(\) > 0[^\n]*return 'barn'/.test(g) && /kind: 'barn'/.test(g));
  });
}

/* ---------- the goal line: always the next build, never stuck on a race, the first upgrade early */
{
  const at = id => D.OBJECTIVES.findIndex(o => o.id === id);
  test('goals: the first upgrade is goal 8, right after the lift, and a saved place in the list moves with it, once', () => {
    assert.strictEqual(at('upgrade'), 7); assert.strictEqual(D.OBJECTIVES[6].id, 'lift'); assert.ok(/Shop tools/.test(D.OBJECTIVES[7].text));
    const was = D.OBJECTIVES.map(o => o.id).filter(id => id !== 'upgrade');   // the list as version 4 had it
    was.forEach((id, i) => { const S = sanitize({ objV: 4, obj: i }); if (i !== 7) assert.strictEqual(D.OBJECTIVES[S.obj].id, id, id); else assert.strictEqual(D.OBJECTIVES[S.obj].id, 'upgrade'); assert.strictEqual(sanitize(JSON.parse(JSON.stringify(S))).obj, S.obj, 'once'); });
    const c = mk(); buildAll(c, 'lift'); c.S.stats.serve = 12; c.S.stats.collect = 1; c.S.cash = 500; run(c, 1.2); assert.strictEqual(c.objective().id, 'upgrade');
    { const u = c.upgrade('gear', 1); assert.ok(u.ok, JSON.stringify([u, c.S.cash])); } run(c, 1.2); assert.ok(c.S.obj > 7);
    const old = mk(sanitize({ objV: 4, obj: 7, built: { tools: 1, bay2: 1, mech1: 1, lift: 1 }, up: { gear: 3 } })); run(old, 1.2); assert.notStrictEqual(old.objective().id, 'upgrade', 'bought before: done already');
  });
  test('goals: a race or a contract is only a suggestion: the list goes on without it, and it still pays if you do race', () => {
    assert.deepStrictEqual(D.OBJECTIVES.filter(o => o.opt).map(o => o.id), ['sprint', 'contract', 'ridge']);
    [['sprint', 'expand'], ['contract', 'resto'], ['ridge', 'cars9']].forEach(([a, b]) => assert.strictEqual(at(b), at(a) + 1));
    const c = mk(); buildAll(c, 'parking'); c.S.obj = at('sprint'); c.S.stats.serve = 40; run(c, 1); assert.strictEqual(c.objective().id, 'sprint', 'first it is offered');
    let paid = c.ev.length; c.S.cash = 1e5; assert.ok(c.buy('expand').ok); run(c, 1.2); assert.ok(c.S.obj > at('expand')); assert.ok(!c.ev.slice(paid).some(e => e.t === 'obj' && e.id === 'sprint'), 'skipped, not paid'); assert.ok(c.ev.slice(paid).some(e => e.t === 'obj' && e.id === 'expand'));
    const d = mk(); buildAll(d, 'parking'); d.S.obj = at('sprint'); d.S.races.sprint = { best: 60 }; run(d, 1.2); assert.ok(d.ev.some(e => e.t === 'obj' && e.id === 'sprint' && e.cash === 300)); assert.strictEqual(d.objective().id, 'expand');
  });
  test('goals: something you never try goes by once four later pads stand, unpaid, and never sooner', () => {
    const trys = ['upgrade', 'combo', 'drive', 'wake', 'gift', 'train', 'lucky', 'restore1', 'sell1', 'custom'];
    D.OBJECTIVES.slice(0, at('aurora') + 1).forEach(o => { if (D.PADS.some(p => p.id === o.id) && o.id !== 'custom') assert.ok(!trys.includes(o.id), o.id); });   // ('custom' is to customize a car, in the studio of the same name)
    trys.forEach(id => {
      const later = D.OBJECTIVES.slice(at(id) + 1).filter(o => D.PADS.some(p => p.id === o.id)).map(o => o.id), c = mk(); c.S.staff.mechanic = 0; c.S.obj = at(id);
      later.slice(0, D.OBJ_GONE - 1).forEach(p => { c.S.built[p] = 1; }); run(c, 1.2); assert.strictEqual(c.objective().id, id, id + ' with ' + (D.OBJ_GONE - 1));
      const from = c.ev.length; c.S.built[later[D.OBJ_GONE - 1]] = 1; run(c, 1.2); assert.ok(c.S.obj > at(id), id + ' goes by'); assert.ok(!c.ev.slice(from).some(e => e.t === 'obj' && e.id === id), id + ' unpaid');
    });
    // a save stuck there for days comes out at a goal that fits it, in one go
    const d = mk(); buildAll(d, 'tower'); d.S.obj = at('drive'); run(d, 2); assert.ok(d.S.obj >= at('cars3'), D.OBJECTIVES[d.S.obj].id);
  });
  test('next step: with nothing to buy the arrow leads to work you can do by hand, after a few seconds, never while you work or drive', () => {
    const g = require('fs').readFileSync(__dirname + '/js/game.js', 'utf8'), src = g.match(/  var bored = -1;\n  function workPlace\(\) \{[\s\S]*?\n  \}\n/)[0];
    const S = { time: 100, staff: { foreman: 1 } }, P = { mode: 'walk', x: 0, z: 0 }, L = { BAYS: [{ x: 30, z: 0 }, { x: 10, z: 0 }, { x: 20, z: 0 }] }, core = { mine: '', set: true, bays: [0, 1, 2].map(i => ({ i, cust: null, staffed: true })), nap: [], settled: () => core.set, bayList: () => core.bays.slice(), slackers: () => core.nap }, him = { x: 5, z: 5 };
    const w = new Function('S', 'P', 'L', 'core', 'life', src + 'return workPlace;')(S, P, L, core, { helperAt: () => him });
    assert.strictEqual(w(), null, 'not at once'); S.time += 1; core.mine = 'bay:1'; w(); core.mine = ''; S.time += 7; assert.strictEqual(w(), null, 'seven seconds'); S.time += 2; assert.strictEqual(w().at, L.BAYS[1], 'the nearest bay');
    core.nap = [{ key: 'x' }]; assert.strictEqual(w().at, L.BAYS[1], 'the foreman wakes them'); S.staff.foreman = 0; assert.strictEqual(w().at, him); core.nap = [];
    core.bays[0].cust = { lucky: 1 }; assert.strictEqual(w().at, L.BAYS[1], 'a mechanic has it'); core.bays[0].staffed = false; assert.strictEqual(w().at, L.BAYS[0], 'the golden car first');
    P.mode = 'drive'; assert.strictEqual(w(), null); P.mode = 'walk'; core.bays[0].cust = null; assert.strictEqual(w(), null, 'and it waits again'); P.x = 200; S.time += 20; assert.strictEqual(w(), null, 'far away');
    assert.ok(/work = !t && !gb && !race\.run \? workPlace\(\)/.test(g), 'only when the arrow has nothing better'); assert.ok(/o\.k === 'barn' && core\.barn\.crates\(\) > 0\) t = world\.barnDoor/.test(g), 'a goal about the barn has the arrow at the barn');
  });
  test('goals: from the contract on, a goal pays at least ten seconds of what the shop earns; the ones before it keep their own figure', () => {
    const o = id => D.OBJECTIVES[at(id)], c = mk(); assert.strictEqual(c.objCash(o('contract')), 800); assert.strictEqual(c.objCash(o('serve1')), o('serve1').cash);
    buildAll(c, 'hypershow'); run(c, 60); const r = c.steadyRate(), p = c.objCash(o('contract')); assert.ok(p > 800 && Math.abs(p / (r * D.OBJ_SECS) - 1) < 0.06, p + ' at ' + r + '/s'); assert.strictEqual(c.objCash(o('serve1')), o('serve1').cash, 'the opening is as it was');
    assert.strictEqual(c.objCash(D.OBJECTIVES.find(x => !x.cash)), 0);
  });
  test('goals: from the first minute to the last building there is always a next build with its price and a time', () => {
    const c = mk(); let n = 0; c.S.stats.serve = 5; run(c, 1);
    for (const p of D.PADS) {
      c.S.cash = 0; const g = c.nextBuild(); assert.ok(g && g.name && c.padCost(g.id) >= 0, p.id); n++;
      if (g.open) { const cost = c.padCost(g.id); assert.ok(D.PADS.every(q => c.padState(q.id) !== 'open' || c.padCost(q.id) >= cost), 'the cheapest one'); const t = c.timeTo(cost); assert.ok(t >= 0 && (t < Infinity || c.income() === 0)); if (c.income() > 0) assert.ok(Math.abs(t - cost / c.income()) < 1e-6 * t + 1e-9); }
      else assert.ok(g.lvl > c.repLevel(), 'only waiting for a level');
      const a = c.objective() && c.aim(); if (a && a.why === 'next') assert.strictEqual(a.id, g.id);
      c.S.cash = c.padCost(p.id) * 2; if (p.lvl) c.S.rep = Math.max(c.S.rep, D.REP_LEVELS[p.lvl - 1]); assert.ok(c.buy(p.id).ok, p.id);
    }
    assert.strictEqual(n, D.PADS.length); const cup = c.nextBuild(); assert.ok(cup && cup.id === D.CUP.id, 'then the Grand Cups');
    const g = mk(); buildAll(g, 'lift'); g.S.cash = 50; assert.strictEqual(g.timeTo(50), 0); assert.ok(g.timeTo(1e9) > 1e6);
  });
  test('jobs: the restorers leave a wreck you bought yourself for today\'s job to you, for three minutes', () => {
    const mkr = me => { const c = mk(); buildAll(c, 'gallery'); c.S.staff.restorer = 2; c.S.rep = D.REP_LEVELS[4]; c.S.auto.resto = false; const w = c.jobs.wants; c.jobs.wants = id => id === 'stage' || w(id); c.S.cash = 1e7; c.S.resto = null; assert.ok(c.buyWreck(c.wrecks()[0].id, me).ok); c.S.resto.paid = true; return c; };
    const mine = mkr(true); run(mine, D.WRECK_HOLD - 10); assert.ok(mine.S.resto && mine.S.resto.stage === 0 && mine.S.resto.work === 0, 'left alone'); run(mine, 40); assert.ok(!mine.S.resto || mine.S.resto.stage > 0 || mine.S.resto.work > 0, 'then they go on');
    const theirs = mkr(false); run(theirs, 30); assert.ok(!theirs.S.resto || theirs.S.resto.stage > 0 || theirs.S.resto.work > 0);
  });
  test('jobs: the line of a job says which job it is, so the arrow knows where it is done', () => { const c = mk(); buildAll(c, 'staff'); run(c, 1); const l = c.jobs.line(); assert.ok(l && l.i && c.jobs.def(l.i), JSON.stringify(l)); });
}

/* ---------- THE TOWN ITSELF: the real js/world.js (three.js and all, only the canvases draw nothing), so what stops you here is what
   stops you in the game. The garage is built pad by pad in the game's own order, and at every step everything you could be sent to
   has to be a place you can walk (or drive) to from where the game starts. The Cliffside estate's pad once stood inside its rock. */
(() => {
  const fs = require('fs'), path = require('path'), vm = require('vm'), read = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
  function town(quality) {
    const ctx = new Proxy({}, { get: (t, k) => k in t ? t[k] : /^create\w+Gradient$/.test(String(k)) ? () => ({ addColorStop() {} }) : k === 'measureText' ? () => ({ width: 10 }) : () => {}, set: (t, k, v) => { t[k] = v; return true; } });
    const el = () => ({ style: {}, width: 1, height: 1, getContext: () => ctx, addEventListener() {} });
    const w = { console, performance: { now: () => 0 }, navigator: { userAgent: '' }, document: { createElementNS: el, createElement: el, addEventListener() {} }, addEventListener() {} };
    w.window = w.self = w; vm.createContext(w);
    ['../../lib/three/r187/three.min.js', '../modelkit.js', '../carkit.js'].forEach(f => vm.runInContext(read(f), w, { filename: f }));
    w.GH = { DATA: D, money: n => '$' + n };
    ['js/wrecks.js', 'js/models.js', 'js/lot.js', 'js/world.js', 'js/way.js'].forEach(f => vm.runInContext(read(f), w, { filename: f }));
    const world = w.GH.World(new w.THREE.Scene(), quality || 'medium');
    return { W: world, L: world.L, GH: w.GH, THREE: w.THREE };
  }
  // a new business with the pads up to (not including) `id` built, the town drawn for it
  const next = (c, id) => { const p = D.PADS.concat(D.CUP).find(q => q.id === id); c.S.cash = c.padCost(id) * 2; if (p.lvl) c.S.rep = Math.max(c.S.rep, D.REP_LEVELS[p.lvl - 1]); return c.buy(id); };
  // everything the arrow, a job, a helper or a gift can bring you to right now: { id, x, z, r how near is near enough, car }
  function places(c, t) {
    const { W, L } = t, out = [], put = (id, x, z, r, car) => out.push({ id, x, z, r, car: !!car }), S = c.S;
    for (const id in W.pads) if (W.pads[id].g.visible) put('pad ' + id, W.pads[id].x, W.pads[id].z, 1.2);
    put('register', L.REGPAD.x, L.REGPAD.z, 1.2); put('your car', L.HOMECAR.x, L.HOMECAR.z, 3); put('barn door', W.barnDoor.x, W.barnDoor.z, 2);
    for (let i = 0; i < c.bays(); i++) put('bay ' + (i + 1), L.BAYS[i].x, L.BAYS[i].z + 4, 2);
    L.GIFTS.forEach((g, i) => put('gift ' + i, g.x, g.z, 1.5));
    if (c.has('resto')) put('wreck on the stand', L.RESTO.x, L.RESTO.z + 2, 3);
    if (c.has('custom')) put('studio', L.STUDIO.x, L.STUDIO.z + 3, 3);
    if (c.has('show')) { put('dealer desk', L.DESK.x, L.DESK.z + 1.5, 2); for (let i = 0; i < c.displays(); i++) put('buyer ' + i, L.DISP[i].x - 2.4, L.DISP[i].z + 2.2, 2); }
    // helpers to wake (2.4 m is enough): where cars.js puts them
    if (S.staff.cashier) put('cashier', L.REG.x - 0.8, L.REG.z - 1.3, 2.2);
    if (S.staff.valet) put('valet', -4, -15.5, 2); if (S.staff.detailer) put('detailer', -22, -15.5, 2);
    if (c.has('breakroom')) put('break bench', L.BREAK.x, L.BREAK.z, 2.2);
    if (c.has('parts')) for (let i = 0; i < 3; i++) put('factory hand ' + i, -162 + i * 4, 2.5, 2);
    for (const id in L.RACES) if (id !== 'ridge' || c.has('track')) put('start ' + id, L.RACES[id].start.x, L.RACES[id].start.z, 4, true);
    JOBS_DROPS.forEach((d, i) => put('parts drop ' + i, d[0], d[1], 5, true));
    return out;
  }
  const JOBS_DROPS = require('./js/jobs.js').DROPS;
  // ---- the lot (js/lot.js): lawns, trees, beds, junk, and the staked plots of what is still to come
  const inBox = (x, z, b, r) => x > b[0] - r && x < b[2] + r && z > b[1] - r && z < b[3] + r;
  test('lot: everything on it is clear of pads, gift boxes, cars and the places helpers stand', () => {
    const t = town(), { L } = t, G = t.GH.LotPlan, c = mk(); D.PADS.forEach(p => next(c, p.id)); t.W.sync(c);
    const solid = G.TREES.map(q => [q[0] - 0.4, q[1] - 0.4, q[0] + 0.4, q[1] + 0.4]).concat(G.HEDGES, G.BENCHES.map(q => [q[0] - 1, q[1] - 1, q[0] + 1, q[1] + 1]), G.TABLES.map(q => [q[0] - 1.1, q[1] - 1, q[0] + 1.1, q[1] + 1]),
      [].concat(G.JUNK.tires, G.JUNK.drums, G.JUNK.pallets, G.JUNK.crates).map(q => [q[0] - 0.65, q[1] - 0.65, q[0] + 0.65, q[1] + 0.65])), beds = G.BEDS.map(b => [b[0] - b[2] / 2, b[1] - b[3] / 2, b[0] + b[2] / 2, b[1] + b[3] / 2]);
    const spots = Object.values(L.PADPOS).map(p => [p[0], p[1], 2.2]).concat(L.GIFTS.map(p => [p.x, p.z, 1.6]), L.QUEUE.concat(L.BAYS, L.DISP.slice(0, 10), L.EXIT, L.ENTRY, [L.HOMECAR, L.SPAWN, L.REGPAD]).map(p => [p.x, p.z, 2.6]), places(c, t).filter(p => Math.abs(p.x) < 72 && p.z > -48 && p.z < 38).map(p => [p.x, p.z, 1.2]));
    for (const s of spots) for (const b of solid) assert.ok(!inBox(s[0], s[1], b, s[2]), 'something stands on ' + s.slice(0, 2) + ': ' + b.map(v => +v.toFixed(1)));
    for (const s of spots.slice(0, Object.keys(L.PADPOS).length)) for (const b of beds) assert.ok(!inBox(s[0], s[1], b, 1.5), 'a flower bed on the pad at ' + s);
    // no tree, hedge, bench or bed inside a building, on the asphalt or off the lot
    const built = G.PLOTS.map(p => p.slice(1, 5));
    for (const b of solid.concat(beds)) { for (const p of built) assert.ok(b[2] <= p[0] || b[0] >= p[2] || b[3] <= p[1] || b[1] >= p[3], 'in the way of a building: ' + b); assert.ok(b[0] > -68 && b[2] < 68 && b[1] > -44 && b[3] < 34, 'off the lot: ' + b); }
    const asphalt = [[-34.75, -24.55, 33.25, -13.15], [15.75, -14.5, 31.75, 38], [-30.65, -12.45, 17, 12.45]];
    for (const b of G.LAWNS.concat(solid, beds)) for (const a of asphalt) assert.ok(b[2] <= a[0] || b[0] >= a[2] || b[3] <= a[1] || b[1] >= a[3], 'on the asphalt: ' + b);
  });
  test('lot: a plot with its name waits for each building, and goes when the building comes', () => {
    const t = town(), G = t.GH.LotPlan, c = mk(); t.W.sync(c); const first = G.PLOTS.filter(p => !p[6]).map(p => p[0]);
    assert.strictEqual(t.W.lot.plots().join(), first.join()); G.PLOTS.forEach(p => assert.ok(D.PADS.some(q => q.id === p[0]), p[0]));
    for (const p of D.PADS) { next(c, p.id); t.W.sync(c); assert.ok(!t.W.lot.plots().includes(p.id), p.id); if (p.id === 'show') assert.ok(t.W.lot.plots().includes('glass')); }
    assert.strictEqual(t.W.lot.plots().length, 0);
    assert.strictEqual(t.W.lot.floors().sort().join(), Object.keys(G.FLOORS).filter(k => k !== 'show').sort().join());   // no building on a lawn has grass for a floor (the glass hall stands over the small showroom)
    for (const k in G.FLOORS) { const f = G.FLOORS[k], w = new RegExp('walls\\(g, A\\.' + k + '\\[0\\], A\\.' + k + '\\[1\\], (\\d+), (\\d+)').exec(src('js/world.js')); assert.strictEqual([f[2] - f[0], f[3] - f[1]].join('x'), w[1] + 'x' + w[2], 'the floor of ' + k + ' is not the size of its walls'); }
    const old = mk(); for (const p of D.PADS) next(old, p.id); const t2 = town(); t2.W.sync(old); assert.strictEqual(t2.W.lot.plots().length, 0);   // a finished save opens with none
  });
  test('lot: the painted badge grows with every company, and never goes back', () => {
    const G = town().GH.LotPlan, worth = (b) => b.pairs.reduce((a, r) => a + 1 + r, 0);
    assert.strictEqual(JSON.stringify(G.crest(0)), '{"n":0,"pairs":[]}', 'the first company has no badge');
    assert.strictEqual(JSON.stringify(G.crest(undefined)), '{"n":0,"pairs":[]}', 'an old save without the count');
    let was = G.crest(0);
    for (let c = 1; c <= 40; c++) {
      const b = G.crest(c);
      assert.strictEqual(b.n, c + 1, 'company number at ' + c);
      b.pairs.forEach((r, i) => assert(r >= (was.pairs[i] || 0), 'company ' + b.n + ': feather ' + i + ' lost its color'));
      assert(b.pairs.length >= was.pairs.length, 'company ' + b.n + ': lost feathers');
      if (c <= 28) assert(worth(b) > worth(was), 'company ' + b.n + ': the badge looks the same as the one before');
      was = b;
    }
  });
  test('lot: the badge is painted when a company is founded, on clear asphalt', () => {
    const t = town(), { L } = t, G = t.GH.LotPlan, c = mk(), [x0, z0, x1, z1] = G.CREST;
    c.S.cycleN = 0; t.W.sync(c);
    assert(!t.W.lot.badge(), 'nothing is painted in the first company');
    c.S.cycleN = 1; t.W.sync(c);
    const one = t.W.lot.badge(); assert(one, 'the second company has a badge');
    t.W.sync(c); assert.strictEqual(t.W.lot.badge(), one, 'not painted again when nothing changed');
    c.S.cycleN = 2; t.W.sync(c);
    const two = t.W.lot.badge(); assert(two && two !== one, 'painted again for the third company');
    assert.strictEqual(one.parent, null, 'the old one is taken away');
    assert(x0 > -34.5 && x1 < 33 && z1 < -13.4, 'on the asphalt in front of the bays');
    assert(z0 > -18.5, 'clear of the lane line and the bay numbers');
    Object.keys(L.PADPOS).forEach((k) => { const p = L.PADPOS[k]; assert(!inBox(p[0], p[1], G.CREST, 1.5), 'pad ' + k + ' is on the badge'); });
    L.GIFTS.forEach((p, i) => assert(!inBox(p.x, p.z, G.CREST, 0.6), 'gift spot ' + i + ' is on the badge'));
  });
  test('balloons: one the camera is right at does not fill the view', () => {
    const { W } = town(), c = mk(), b = W.balloons[6].g; W.sync(c);
    W.update(0.016, c, { x: b.position.x + 1, y: 4, z: b.position.z }); assert.strictEqual(b.visible, false);
    W.update(0.016, c, { x: b.position.x + 9, y: 4, z: b.position.z }); assert.strictEqual(b.visible, true);
  });
  test('lot: no lamp post stands on a road or in the driveway', () => {
    const { W, L } = town(); W.solids().circles.filter(q => q.r === 0.25).forEach(q => assert.ok(!W.isRoad(q.x, q.z), 'lamp at ' + q.x + ',' + q.z));
    for (let z = 30; z <= 44; z += 0.5) for (const x of [18, 20, 22, 24, 26, 28, 30]) assert.ok(!W.collide(x, z, 1.3).hit, 'the driveway is blocked at ' + x + ',' + z); void L;
  });
  // The arrow used to say "go to the first bay" also while you stood at the car in the second one, half done
  test('arrow: with a car to fix it stays with the one you are at, then the one you began, then the nearest', () => {
    const src = read('js/game.js'), f = src.match(/  function fixBay\(ok\) \{[\s\S]*?\n  \}/)[0], L = town().L, P = { x: 0, z: 0 }; let here = '', bays = [];
    const fix = new Function('mine', 'L', 'P', 'core', f + '; return fixBay;')(() => here, L, P, { bayList: () => bays.map((b, i) => Object.assign({ i }, b)) });
    const go = (at, list, ok) => { P.x = L.BAYS[at].x; P.z = L.BAYS[at].z + 3; bays = list; const b = fix(ok || (() => true)); return b ? b.i : -1; };
    here = 'bay:1'; assert.strictEqual(go(1, [{ cust: { me: 5 } }, { cust: {} }]), 1);               // the one you stand at
    here = ''; assert.strictEqual(go(2, [{ cust: {} }, { cust: { me: 1 } }, { cust: {} }]), 1);        // the one you began
    assert.strictEqual(go(2, [{ cust: {} }, { cust: {} }, { cust: {} }]), 2);                          // the nearest
    assert.strictEqual(go(0, [{ cust: {}, staffed: true }, { cust: null }, { cust: {} }], b => !b.staffed), 2);   // not a mechanic's, not an empty one
    assert.strictEqual(go(0, [{ cust: null }]), -1);
    assert.ok(!/bayList\(\)\.filter\(function \(x\) \{ return x\.cust/.test(src));
  });
  test('cars: the desk of the showroom is solid, in the small one and the big one', () => { for (const last of ['show', 'glass']) { const t = town(), c = mk(); for (const p of D.PADS) { next(c, p.id); if (p.id === last) break; } t.W.sync(c); assert.ok(t.W.collide(t.L.DESK.x, t.L.DESK.z, t.L.BODY).hit, last); assert.ok(!t.W.collide(t.L.DESK.x, t.L.DESK.z + 1.5, t.L.BODY).hit); } });
  test('cars: a car you call stands clear from bumper to bumper, with room to drive off and for the camera behind it', () => {
    const t = town(), { W, L } = t, c = mk(); W.sync(c); const bad = []; let n = 0, far = 0;
    const from = () => { for (let x = -84; x <= 84; x += 14) for (let z = -44; z <= 44; z += 11) { const f = W.collide(x, z, L.BODY); for (const [len, wid] of [[3.6, 1.7], [5.4, 2.2]]) {
      const s = W.carSpot(f.x, f.z, len, wid); n++; if (!s) { bad.push('none at ' + x + ',' + z); continue; }
      if (W.indoors(s.x, s.z)) bad.push('indoors at ' + x + ',' + z);
      const fx = Math.sin(s.yaw), fz = Math.cos(s.yaw); far = Math.max(far, Math.hypot(s.x - f.x, s.z - f.z)); for (let m = -len / 2; m <= len / 2 + 4; m += 0.5) if (W.collide(s.x + fx * m, s.z + fz * m, wid / 2).hit) { bad.push('blocked at ' + x + ',' + z); break; }
      const q = W.camPlace(s.x, 1.7, s.z, s.yaw + Math.PI, 0.3, 8 + len * 0.4); if (q.pitch > 0.5 || q.d < 7) bad.push('camera at ' + x + ',' + z + ' ' + q.pitch.toFixed(2)); } } };
    from(); for (const p of D.PADS) next(c, p.id); W.sync(c); from(); assert.ok(!bad.length, bad.slice(0, 8).join(' | ')); assert.ok(n > 400 && far < 45, n + ' calls, at most ' + far.toFixed(0) + ' m off');
  });
  /* Walk there: from `at`, half a metre at a time, over every spot world.collide leaves you alone at (r: how wide you are), the ones
     nearest the place first, until one is near enough or there is nowhere left to step. */
  const GX = 1200, GZ = 960;
  function flood(W, r) {
    const ok = new Uint8Array(GX * GZ), X = i => (i % GX) / 2 - 285, Z = i => Math.floor(i / GX) / 2 - 315, at = (x, z) => Math.round((z + 315) * 2) * GX + Math.round((x + 285) * 2);
    const free = i => (ok[i] || (ok[i] = W.collide(X(i), Z(i), r).hit ? 1 : 2)) === 2;
    let mark = 0; const seen = new Uint32Array(GX * GZ);
    return (from, to) => {
      mark++; const s = at(from.x, from.z), q = [[], []], heap = []; let n = 0; assert.ok(free(s), 'the start itself is blocked');
      const push = i => { const k = Math.hypot(X(i) - to.x, Z(i) - to.z); let c = heap.length; heap.push([k, i]); while (c) { const p = (c - 1) >> 1; if (heap[p][0] <= heap[c][0]) break; [heap[p], heap[c]] = [heap[c], heap[p]]; c = p; } };
      const pull = () => { const o = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let c = 0; for (;;) { let k = c * 2 + 1; if (k >= heap.length) break; if (k + 1 < heap.length && heap[k + 1][0] < heap[k][0]) k++; if (heap[k][0] >= heap[c][0]) break; [heap[k], heap[c]] = [heap[c], heap[k]]; c = k; } } return o; };
      seen[s] = mark; push(s); void q; let best = 1e9;
      while (heap.length) {
        const [d, i] = pull(); n++; if (d < best) best = d; if (d <= to.r) return { ok: true, n };
        for (const j of [i + 1, i - 1, i + GX, i - GX]) if (seen[j] !== mark && j > GX && j < GX * (GZ - 1)) { seen[j] = mark; if (free(j)) push(j); }
      }
      return { ok: false, n, best };
    };
  }
  let T0 = null; test('town: the real world.js builds with no page', () => { T0 = town(); assert.ok(T0.W.pads && T0.L.PADPOS); });
  if (!T0) return;
  test('town: you can walk to every pad, helper, wreck, gift and job from the first minute to the last building, as each one opens (and drive to every start and drop)', () => {
    const t = town(), { W, L } = t, c = mk(), R = L.BODY || 0.45, bad = []; let looked = 0; W.sync(c);
    const order = D.PADS.map(p => p.id).concat(D.CUP.id);
    for (const id of order) {
      W.setBarn(c.barn.open(), c.barn.open() ? 6 : 0); W.rebuildColliders();   // with a full stack of crates by its door
      const foot = flood(W, R), wheels = flood(W, 1.1), all = places(c, t); if (!all.some(p => p.id === 'pad ' + id)) bad.push(id + ' has no pad when its turn comes');
      for (const p of all) { looked++; const r = (p.car ? wheels : foot)(p.car ? { x: L.HOMECAR.x, z: L.HOMECAR.z } : L.SPAWN, p); if (!r.ok) bad.push(p.id + ' (next to build: ' + id + '), stopped ' + r.best.toFixed(1) + ' m short'); }
      assert.ok(next(c, id).ok, id); W.sync(c); if (id === D.BARN.need) c.step(1.1);
    }
    assert.ok(c.barn.open(), 'the barn has opened on the way'); assert.ok(looked > 1500, looked + ' looked at');
    assert.ok(!bad.length, [...new Set(bad)].slice(0, 12).join(' | '));
  });
  test('town: no hill lies over ground you can reach, and no pad is under a building', () => {
    const { W, L } = T0; W.hills.forEach(h => { const x = Math.max(-280, Math.min(h[0], 310)), z = Math.max(-310, Math.min(h[1], 160)); assert.ok(((x - h[0]) / h[2]) ** 2 + ((z - h[1]) / (h[2] * 0.8)) ** 2 > 1, 'hill ' + h); });
    const t = town(), c = mk(); D.PADS.forEach(p => next(c, p.id)); t.W.sync(c); assert.strictEqual(c.builtCount(), D.PADS.length);
    // the estate: its pad stands clear of the rock, on the road that ends there, with the lift's doors in front of it
    const e = L.PADPOS.estate, k = L.CLIFF; assert.ok(Math.hypot(e[0] - k.x, e[1] - k.z) > k.r + 4); assert.ok(t.W.isRoad(e[0], e[1])); assert.ok(!t.W.collide(e[0], e[1], 2).hit);
  });

  test('floors: you, the helpers and the cars stand on every floor, not in it, and on the ground everywhere else', () => {
    const t = town(), { W, L } = t, c = mk(); W.sync(c);
    assert.strictEqual(W.floorAt(L.SPAWN.x, L.SPAWN.z), 0); assert.strictEqual(W.floorAt(L.BAYS[0].x, L.BAYS[0].z), 0.1); assert.strictEqual(W.floorAt(44, -6), 0, 'no floor in a showroom that is not built');
    assert.strictEqual(W.floorAt(L.BAYS[5].x, L.BAYS[5].z), 0, 'nor in a bay that is not');
    D.PADS.forEach(p => next(c, p.id)); W.sync(c);
    [[L.DISP[0], 0.12], [L.DISP[9], 0.12], [L.RESTO, 0.12], [L.STUDIO, 0.12], [L.BREAK, 0.1], [L.BAYS[5], 0.1], [{ x: -52, z: 12 }, 0.12], [{ x: 195, z: 12 }, 0.145], [L.SPAWN, 0], [{ x: 0, z: 48 }, 0]].forEach(([p, y]) => assert.ok(Math.abs(W.floorAt(p.x, p.z) - y) < 1e-9, JSON.stringify(p) + ' ' + W.floorAt(p.x, p.z)));
    // the top of each listed floor is where its shape's top is
    const V = new t.THREE.Vector3(), ray = new t.THREE.Raycaster(), ms = []; W.scene.updateMatrixWorld(true); W.scene.traverse(o => { if (o.isMesh && !o.userData.blob) ms.push(o); });
    [L.DISP[0], L.RESTO, { x: -52, z: 12 }].forEach(p => { ray.set(V.set(p.x + 1.3, 1, p.z + 1.7), new t.THREE.Vector3(0, -1, 0)); const h = ray.intersectObjects(ms, false)[0]; assert.ok(h && Math.abs(h.point.y - 0.12) < 0.005, JSON.stringify(p) + ' ' + (h && h.point.y)); });
    const o = {}; W.stand(o, 0, 48); assert.strictEqual(o.floor, 0); W.stand(o, L.DISP[0].x, L.DISP[0].z, 1 / 60); assert.ok(o.floor > 0 && o.floor < 0.06, 'a step up, not a jump'); for (let i = 0; i < 40; i++) W.stand(o, L.DISP[0].x, L.DISP[0].z, 1 / 60); assert.ok(Math.abs(o.floor - 0.12) < 0.001);
  });

  test('buildings: no tree or planter stands in one, the wash stays open at both ends, and trim throws no shadow', () => {
    const { W, L, THREE: T } = town(), c = mk(); W.sync(c); D.PADS.concat(D.CUP).forEach(p => next(c, p.id)); W.sync(c); for (let i = 0; i < 80; i++) W.update(0.05, c); W.scene.updateMatrixWorld(true);
    const roofs = W.roofs.map(r => [r, new T.Box3().setFromObject(r)]); assert.ok(roofs.length >= 8);
    W.leaves().forEach(([x, , z]) => roofs.forEach(([, b]) => assert.ok(!(x > b.min.x && x < b.max.x && z > b.min.z && z < b.max.z), 'a tree at ' + [x, z].map(Math.round) + ' stands in a building')));
    // a car's width through the middle of the wash, from end to end, brushes aside
    const ray = new T.Raycaster(new T.Vector3(24, 3.9, -35), new T.Vector3(1, 0, 0), 0, 28), wash = []; W.structs.wash.g.traverse(o => { if (o.isMesh && !W.brushes.includes(o) && o !== W.washCar && !W.roofs.includes(o)) wash.push(o); });
    [-36.4, -35, -33.6].forEach(z => { ray.ray.origin.z = z; assert.strictEqual(ray.intersectObjects(wash, false).length, 0, 'something in the way at z ' + z); });
    let trim = 0; W.scene.traverse(o => { if (o.userData.fine) { trim++; assert.ok(!o.castShadow); } }); assert.ok(trim < 60, 'loose trim that was not folded: ' + trim);
  });
  test('people: each is one shape that follows its own parts, whatever they wear, and it is freed after they go', () => {
    const { GH: G, THREE: T } = town(), M = G.models, V = new T.Vector3();
    const solid = g => { const l = []; g.traverse(o => { if (o.isMesh && !o.userData.blob && !o.userData.ghost) l.push(o); }); return l; };
    ['player', 'mechanic', 'sales', 'restorer', 'factory', 'buyer', 'visitor', 'cashier', 'valet', 'detailer', 'foreman'].forEach(k => {
      const g = M.person(k, 7), sk = g.userData.whole, a = sk.geometry.attributes; assert.strictEqual(solid(g).length, 1, k + ' is drawn in more than one piece');
      assert.ok(sk.geometry.index.count / 3 < 6000, k); Object.keys(a).forEach(n => assert.strictEqual(a[n].count, a.position.count, n));
      // raise the left leg: its points move with it, the head's stay
      const at = b => { g.updateMatrixWorld(true); const y = []; for (let i = 0; i < a.position.count; i++) if (a.skinIndex.getX(i) === b) y.push(V.fromBufferAttribute(a.position, i).applyMatrix4(sk.skeleton.bones[b].matrixWorld).z); return Math.max(...y); };
      const leg = at(3), head = at(2); g.userData.parts.ll.rotation.x = -1.45; assert.ok(at(3) > leg + 0.4, k + ': the leg stays down'); assert.ok(Math.abs(at(2) - head) < 1e-6);
      ['sit', 'nap', 'phone', 'coffee', 'lean', null].forEach(p => { M.animatePerson(g, 1, 1, false); M.posePerson(g, p, 1); });   // (a cup and a phone still have a hand to hang from)
    });
    const a = M.person('visitor', 3), b = M.person('visitor', 3), geo = a.userData.whole.geometry; assert.strictEqual(b.userData.whole.geometry, geo, 'two alike share a shape');
    let gone = 0; geo.addEventListener('dispose', () => gone++); M.drop(a); M.drop(a); assert.strictEqual(gone, 0, 'still worn by the other'); M.drop(b);
    for (let i = 0; i < 60; i++) M.drop(M.person('buyer', i)); assert.strictEqual(gone, 1, 'freed once, when newer ones need the room');
    assert.ok(/M\.drop\(q\.g\)/.test(src('js/cars.js')), 'someone who leaves the lot is freed');
  });

  // ---------- the arrow
  // walk as the game does it (js/game.js walk: 5.5 m/s, pushed out of what you touch), always towards the corner the arrow names
  function follow(t, way, from, to, near) {
    const P = { x: from.x, z: from.z }, dt = 1 / 30; let s = 0, first = null, went = 0;
    for (; s < 200; s += dt) {
      const g = way.go(P.x, P.z, to, false, dt); if (g.done && !first) first = g;
      if (Math.hypot(to.x - P.x, to.z - P.z) <= near) return { s, went, len: first ? first.len : 0 };
      const dx = g.next.x - P.x, dz = g.next.z - P.z, d = Math.hypot(dx, dz) || 1, x = P.x, z = P.z, st = Math.min(d, 5.5 * dt);
      const c = t.W.collide(P.x + dx / d * st, P.z + dz / d * st, t.L.BODY); P.x = c.x; P.z = c.z; went += Math.hypot(P.x - x, P.z - z);
    }
    return { s: -1, x: P.x, z: P.z };
  }
  test('arrow: following it on foot brings you to every new pad from the one before it, and to all the rest, round the walls and fences', () => {
    const t = town(), { W, L } = t, c = mk(), way = t.GH.Way(W), bad = []; let at = L.SPAWN, n = 0; W.sync(c);
    const go = (id, from, to, near) => { const r = follow(t, way, from, to, near); n++; if (r.s < 0) bad.push(id + ': stuck at ' + r.x.toFixed(1) + ', ' + r.z.toFixed(1)); else if (r.went > r.len * 1.25 + 8) bad.push(id + ': ' + r.went.toFixed(0) + ' m walked, ' + r.len.toFixed(0) + ' m promised'); };
    for (const id of D.PADS.map(p => p.id).concat(D.CUP.id)) { const p = W.pads[id]; go('pad ' + id, at, p, 1.2); at = { x: p.x, z: p.z }; const f = W.collide(at.x, at.z, L.BODY); at = { x: f.x, z: f.z }; next(c, id); W.sync(c); const g = W.collide(at.x, at.z, L.BODY); at = { x: g.x, z: g.z }; }
    places(c, t).filter(p => !p.car).forEach(p => { go(p.id + ' from the lot', L.SPAWN, p, p.r); go(p.id + ' from Harbor Row', { x: 200, z: 30 }, p, p.r); });
    assert.ok(!bad.length, bad.slice(0, 12).join(' | ')); assert.ok(n > 100, n + ' walks');
  });
  test('arrow: behind the wheel every line of it is clear for a car, and it keeps to the road in both races', () => {
    const t = town(), { W, L } = t, c = mk(); D.PADS.forEach(p => next(c, p.id)); W.sync(c); const way = t.GH.Way(W); way.steps = 1e9;
    const legs = []; for (const id in L.RACES) { const r = L.RACES[id]; let a = r.start; r.cps.forEach(p => { legs.push([id, a, p]); a = p; }); }
    places(c, t).filter(p => p.car).forEach(p => legs.push([p.id, L.HOMECAR, p]));
    legs.forEach(([id, a, b]) => {
      const g = way.go(a.x, a.z, b, true, 9); assert.ok(g.done, id);
      for (let i = 1; i < g.pts.length; i++) { const p = g.pts[i - 1], q = g.pts[i], d = Math.hypot(q.x - p.x, q.z - p.z); let off = 0; for (let s = 1.5; s < d - 1.5; s++) { const x = p.x + (q.x - p.x) * s / d, z = p.z + (q.z - p.z) * s / d; assert.ok(!W.collide(x, z, 1.1).hit, id + ': something in the way at ' + x.toFixed(0) + ', ' + z.toFixed(0)); if (!W.isRoad(x, z) && !W.onLot(x, z)) off++; } if (L.RACES[id]) assert.ok(off <= d * 0.12 + 3, id + ' leaves the road for ' + off + ' of ' + d.toFixed(0) + ' m'); }
    });
    // the first race: along the main road, then left at the junction, not through the lot and the houses
    const f = way.go(40, 48, L.RACES.sprint.cps[0], true, 9); assert.ok(f.next.x > 98 && f.next.z > 38, JSON.stringify(f.next));
  });
  test('arrow: it is worked out a little at a time, and a town with nothing in the way costs nothing', () => {
    const t = town(), { W, L } = t, way = t.GH.Way(W); W.sync(mk());
    let g = way.go(-29, -17.5, { x: -35, z: -5 }, false, 1); assert.ok(g.done && g.pts.length === 2);
    way.steps = 200; way.slow = true; g = way.go(L.SPAWN.x, L.SPAWN.z, { x: -10, z: -54 }, false, 1); assert.ok(!g.done, 'not in one go'); let n = 1; while (!g.done && n++ < 200) g = way.go(L.SPAWN.x, L.SPAWN.z, { x: -10, z: -54 }, false, 1 / 60); assert.ok(g.done && n > 2 && g.pts.length > 2, n + ' frames');
    assert.ok(/STEPS = 2500/.test(read('js/way.js')));
  });

  // ---------- the camera
  test('camera: wherever you can stand and whichever way you look, it is outside everything solid, never closer than it has to be, and sees you', () => {
    const t = town(), { W, L } = t, c = mk(); D.PADS.forEach(p => next(c, p.id)); W.sync(c); W.setBarn(true, 6); W.update(0.1, c, null);
    let seed = 5; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, spots = [[232, -34], [236, -30], [231, -52], [44, 0.9], [44, -11.2], [-60, -37], [-60, -31], [-54, -28], [58, -37], [58, -30], [-10, -46.9], [-10, -48.9], [-87, -29.5], [-78, -22], [48, 9.6], [-54, 20], [225, -7], [-18, -61], [8, -40.2]];
    for (let i = 0; i < 700; i++) spots.push(rnd() < 0.6 ? [-110 + rnd() * 220, -80 + rnd() * 160] : [-250 + rnd() * 540, -150 + rnd() * 290]);
    let n = 0; const close = [];
    spots.forEach(([x, z]) => {
      for (let k = 0; k < 4; k++) { const f = W.collide(x, z, L.BODY); x = f.x; z = f.z; } if (W.collide(x, z, L.BODY - 0.02).hit || (x > 140 && z > 80)) return;
      [0.05, 0.42, 1].forEach(pitch => [6, 10, 14.5].forEach(d => { for (let k = 0; k < 8; k++) {
        const yaw = k * Math.PI / 4, q = W.camPlace(x, 1.7, z, yaw, pitch, d), at = s => [x + Math.sin(yaw) * Math.cos(q.pitch) * q.d * s, 1.7 + Math.sin(q.pitch) * q.d * s, z + Math.cos(yaw) * Math.cos(q.pitch) * q.d * s], say = [x.toFixed(1), z.toFixed(1), k, pitch, d].join(' ') + ' -> ' + JSON.stringify(q); n++;
        assert.ok(q.pitch >= pitch - 1e-9 && q.d <= d + 1e-9, say); for (let s = 0.1; s <= 1.0001; s += 0.05) assert.ok(!W.camIn(x, z, ...at(s)), 'something between, at ' + s.toFixed(2) + ': ' + say); if (q.d < 2.1) close.push(say);
      } }));
    });
    assert.ok(n > 30000, n + ' looks'); assert.ok(close.length < n * 0.002, close.length + ' of ' + n + ' too close: ' + close.slice(0, 5).join(' | '));
  });
  test('town: the leaves the camera keeps out of are those of the real trees once a building has sprung up', () => {
    const t = town(), { W } = t, c = mk(), list = () => W.leaves().map(q => q.map(x => x.toFixed(2)).join()).sort().join(' '); W.sync(c); let grew = 0;
    for (const p of D.PADS) { const n = W.leaves().length; next(c, p.id); W.sync(c, 0.1); if (W.leaves().length > n) grew++; for (let i = 0; i < 20; i++) { W.update(0.1, c, null); W.leaves(); } }
    const all = W.leaves().length, had = list(); W.sync(c); const u = town(); u.W.sync(c); u.W.update(0.1, c, null); assert.ok(grew > 1, grew + ' buildings with trees'); assert.strictEqual(u.W.leaves().length, all); assert.strictEqual(had, u.W.leaves().map(q => q.map(x => x.toFixed(2)).join()).sort().join(' '));
  });
  test('camera: never in the leaves of a tree, nor right behind them, in the street, the planters and beside the buildings', () => {
    const t = town(), { W, L } = t, c = mk(); D.PADS.forEach(p => next(c, p.id)); W.sync(c); W.update(0.1, c, null); const all = W.leaves(); assert.ok(all.length > 60, all.length + ' trees'); let n = 0;
    all.forEach(q => { for (let k = 0; k < 8; k++) { const yaw = k * Math.PI / 4, x = q[0] - Math.sin(yaw) * 8, z = q[2] - Math.cos(yaw) * 8; if (W.collide(x, z, L.BODY).hit) continue;
      const r = W.camPlace(x, 1.7, z, yaw, 0.3, 8), cx = x + Math.sin(yaw) * Math.cos(r.pitch) * r.d, cy = 1.7 + Math.sin(r.pitch) * r.d, cz = z + Math.cos(yaw) * Math.cos(r.pitch) * r.d; n++;
      all.forEach(p => { const far = Math.hypot(x - p[0], 1.7 - p[1], z - p[2]); if (far > p[3] + 2.3) assert.ok(Math.hypot(cx - p[0], cy - p[1], cz - p[2]) >= p[3] - 0.02, [x, z, k, p, r.d].join(' ')); }); } });
    assert.ok(n > 200, n + ' looks');
  });
  test('low walls: a jump takes you over the fence and the hedges, and over nothing else', () => {
    const { W, L } = T0, low = W.solids().boxes.filter(b => b.low); assert.strictEqual(low.length, 4); low.forEach(b => { assert.ok(b.h <= 0.9); const x = (b.x0 + b.x1) / 2, z = (b.z0 + b.z1) / 2; assert.ok(W.collide(x, z, L.BODY).hit && !W.collide(x, z, L.BODY, null, true).hit); });
    W.solids().boxes.filter(b => !b.low).forEach(b => assert.ok(!(b.h < 0.9) || b.h > 0.6)); const g = read('js/game.js'); assert.ok(/world\.collide\(P\.x, P\.z, L\.BODY, [^\n]*P\.y > 0\.5\)/.test(g));
    // up for long enough: 6.2 m/s against 18 m/s2 keeps you over 0.5 m for half a second, a stride of nearly 3 m; the hedge is 1.4 m deep and you are 0.45 m round
    const T = 2 * Math.sqrt(6.2 * 6.2 - 2 * 18 * 0.5) / 18; assert.ok(T * 5.5 > 1.4 + 0.9, T.toFixed(2) + ' s');
  });
})();

// ---------- the car collection (December 2026): what a different car is worth, and what it costs
{
  const add = (c, id, o) => { const x = Object.assign({ uid: ++c.S.uidN, id, c: Object.assign({}, c.S.cars[0].c), gal: false }, o); c.S.cars.push(x); return x; }, FOR = D.CARS.filter(c => c.forSale !== false && !c.perk), OWN = FOR.filter(c => c.own);
  test('cars: every different car after the Kettle adds D.CAR_BONUS to all income, once, and it stays when you found', () => {
    const c = mk(); near(c.carMult(), 1); const pay = c.payMult(false), sale = c.saleMult(); add(c, 'sprig'); near(c.carMult(), 1 + D.CAR_BONUS); near(c.payMult(false), pay * (1 + D.CAR_BONUS)); near(c.saleMult(), sale * (1 + D.CAR_BONUS));
    add(c, 'sprig'); near(c.carMult(), 1 + D.CAR_BONUS, 1e-9, 'a second Sprig adds nothing'); add(c, 'haulwell'); c.S.life = c.S.cycle = 1e9; assert.ok(c.prestige().ok); near(c.carMult(), 1 + 2 * D.CAR_BONUS);
    const all = mk(); D.CARS.forEach(x => { if (!x.starter && !x.perk) add(all, x.id); }); near(all.carMult(), 1 + D.CAR_BONUS * (D.CARS.filter(x => !x.perk).length - 1));
  });
  test('cars: a dear car costs its collector\'s price until you have one, comes with its building, and is trade stock only after that', () => {
    const c = mk(); buildAll(c, 'fountain'); c.S.rep = 1e9; c.S.cash = 1e30;
    assert.ok(!c.trade('sovereign') && !c.carOpen('sovereign')); assert.strictEqual(c.buyCar('sovereign').ok, false, 'its building is not up'); assert.strictEqual(c.buyStock('sovereign').ok, false); assert.ok(!c.wrecks().some(w => w.id === 'sovereign'));
    buildAll(c, 'coast'); c.S.cash = 1e30; assert.ok(c.carOpen('sovereign')); assert.strictEqual(c.buyStock('sovereign').ok, false, 'not by way of the showroom'); const cash = c.S.cash = 1e9; assert.ok(c.buyCar('sovereign').ok); assert.strictEqual(cash - c.S.cash, D.CARS.find(x => x.id === 'sovereign').own);
    assert.ok(c.trade('sovereign')); assert.strictEqual(c.carPrice('sovereign'), 450000); assert.ok(c.buyStock('sovereign').ok);
    assert.strictEqual(c.listForSale(c.S.cars.find(x => x.id === 'sovereign').uid).ok, false, 'the last one of a kind stays'); assert.ok(c.buyCar('sovereign').ok && c.listForSale(c.S.cars.find(x => x.id === 'sovereign').uid).ok);
    OWN.filter(x => x.late).forEach(x => assert.ok(!c.trade(x.id) && !c.catalog().some(o => o.car.id === x.id)));
  });
  test('cars: the first of a dear car restored by hand costs half its price, and is yours to keep', () => {
    const c = mk(); buildAll(c, 'glass'); c.S.rep = 1e9; c.S.stock = []; c.S.cash = 1e9; c.S.staff.restorer = 0; const own = D.CARS.find(x => x.id === 'regent').own; assert.ok(c.buyWreck('regent').ok); while (!c.restoreReady()) c.restoreWork(0.5);
    near(1e9 - c.S.cash, own * 0.5, 0.01); assert.ok(c.finishRestore(false).ok); assert.ok(c.owns('regent') && !c.S.stock.length, 'never sold off by mistake');
  });
  test('cars: each dear car costs 3 to 15 minutes of income when its building opens, so there is a next one at every stage', () => {
    let seed = 7; const rnd = () => { seed = seed * 16807 % 2147483647; return seed / 2147483647; }, got = {}; let next = null;
    // the building's own price is about what the shop had saved: the income then, from the test player's fourteen days
    const INC = { glass: 2.3e4, coast: 1.7e5, track: 2.5e5, hq: 1.6e6, hypershow: 5.5e6, tower: 1.1e7, estate: 3.7e7, marina: 5.2e8, valley: 3.1e9, studio: 3.7e10, plant: 2.4e11, tunnel: 1.1e12, museum: 1.4e13 };
    OWN.forEach(x => { const m = x.own / INC[x.pad] / 60; assert.ok(m >= 3 && m <= 15.2, x.id + ' ' + m.toFixed(1) + ' min'); }); assert.deepStrictEqual(OWN.map(x => x.pad), Object.keys(INC));
    const c = mk(); D.PADS.forEach(p => { if (p.lvl) c.S.rep = Math.max(c.S.rep, D.REP_LEVELS[p.lvl - 1]); c.S.cash = c.padCost(p.id); c.buy(p.id); const n = c.nextCar(); if (!['giga', 'arena', D.CUP.id].includes(p.id)) assert.ok(n, p.id); while (c.nextCar() && c.nextCar().open) { c.S.cash = c.nextCar().price; assert.ok(c.buyCar(c.nextCar().id).ok); } }); assert.strictEqual(c.nextCar(), null, 'all of them');
  });
  test('cars: a later company pays four minutes of what it earns for the next dear car, fixed when the building opens; boosts and passes do not raise it', () => {
    const go = f => { const c = mk(); c.S.fpAll = 5000; buildAll(c, 'estate'); c.S.cash = 1e12; D.STAFF.forEach(r => { c.S.staff[r.id] = c.staffCap(r.id); }); run(c, 300); if (f) f(c); c.S.rep = 1e9; c.S.cash = c.padCost('marina'); assert.ok(c.buy('marina').ok); return c; };
    const c = go(), p = c.carPrice('barnacle'), own = D.CARS.find(x => x.id === 'barnacle').own; assert.ok(p > own * 1.5, 'more than ' + own + ': ' + p); near(p, D.CAR_MIN * 60 * c.steadyRate(), p * 0.06); run(c, 60); assert.strictEqual(c.carPrice('barnacle'), p, 'it stays');
    near(go(x => x.addBoost('t', 2, 600)).carPrice('barnacle'), p, p * 0.06); near(go(x => x.setPerks({ x2: true })).carPrice('barnacle'), p, p * 0.06);
    assert.strictEqual(sanitize(JSON.parse(JSON.stringify(c.S))).carP.barnacle, p); const o = JSON.parse(JSON.stringify(c.S)); delete o.carP; assert.strictEqual(makeCore(sanitize(o)).carPrice('barnacle'), own, 'an open car of an older save keeps its price'); o.carP = { barnacle: 5, kettle: 1e9, x: 3 }; assert.deepStrictEqual(sanitize(o).carP, {});
    c.S.cash = p; assert.ok(c.buyCar('barnacle').ok); assert.strictEqual(c.S.cash, 0);
  });
  test('cars: what a car sells for grows with the shop, more for one restored by hand; and a full lot is never most of the income', () => {
    const c = mk(); buildAll(c, 'hypershow'); c.S.cash = 1e12; D.STAFF.forEach(r => { c.S.staff[r.id] = c.staffCap(r.id); }); run(c, 120); const p0 = c.salePrice({ id: 'sprig' }); assert.ok(p0 >= 3000 * c.saleMult()); c.S.fpAll = 5000; run(c, 60); assert.ok(c.salePrice({ id: 'sprig' }) > p0 * 50);
    near(c.salePrice({ id: 'vela', h: 1 }), c.salePrice({ id: 'vela' }) * D.TRADE.hand);
    D.CARS.forEach(x => { const share = D.TRADE.secs[x.tier] * 14 / c.buyerWait(x.id); assert.ok(share > 0.1 && share < 0.3, x.id + ' ' + share.toFixed(2)); });   // (fourteen spots, all full)
  });
  test('cars: a car restored from first to last by hand is marked, one a restorer touched is not, and the save keeps it', () => {
    const c = mk(); buildAll(c, 'resto'); c.S.cash = 1e6; c.S.staff.restorer = 0; c.buyWreck('sprig'); while (!c.restoreReady()) c.restoreWork(1); c.finishRestore(false); assert.strictEqual(c.S.stock[0].h, 1); assert.strictEqual(sanitize(JSON.parse(JSON.stringify(c.S))).stock[0].h, 1);
    c.S.staff.restorer = 1; c.S.cash = 1e6; c.buyWreck('sprig'); run(c, 20); assert.strictEqual(c.S.resto.help, 1); c.S.staff.restorer = 0; while (!c.restoreReady()) c.restoreWork(1); c.finishRestore(false); assert.ok(!c.S.stock[1].h);
  });
  test('cars: nobody drives a collector\'s car in for a wash, and each has a body, a size and words in Spanish', () => {
    const c = mk(); buildAll(c); c.S.rep = 1e9; for (let i = 0; i < 4000; i++) { c.clock.t += 500; c.step(0.5); c.S.cust.forEach(x => assert.ok(!D.CARS.find(y => y.id === x.model).late, x.model)); }
    const src = require('fs').readFileSync(__dirname + '/js/models.js', 'utf8'), es = require('fs').readFileSync(__dirname + '/es.js', 'utf8'); FOR.filter(x => x.late).forEach(x => { assert.ok(new RegExp('\\b' + x.body + ': \\{ L: ').test(src), x.body); assert.ok(es.includes("'" + x.cat + "':"), x.cat); });
  });
  test('cars: customers bring a mix of cars at every level, half of them the best your name brings in, in no more shapes than before', () => {
    let seed = 11; const rnd = () => { seed = seed * 16807 % 2147483647; return seed / 2147483647; }, tier = id => D.CARS.find(x => x.id === id).tier;
    for (let l = 1; l <= 10; l++) {
      const c = makeCore(null, { random: rnd }), kinds = {}, looks = {}, top = Math.max(1, Math.floor(l / 2)), most = Math.max(1, Math.ceil(l / 1.5)); let best = 0; const N = 1500; c.S.rep = D.REP_LEVELS[l - 1];
      for (let i = 0; i < N; i++) { c.S.cust.length = 0; c.S.arriveT = 0; c.S.rep = D.REP_LEVELS[l - 1]; c.step(0.01); const x = c.S.cust[0]; kinds[x.model] = 1; looks[x.model + x.col] = 1; assert.ok(tier(x.model) <= most, x.model + ' at level ' + l); if (tier(x.model) >= top) best++; }
      assert.ok(Object.keys(kinds).length >= [3, 6, 6, 9, 12, 12, 13, 14, 14, 15][l - 1], l + ': ' + Object.keys(kinds)); assert.ok(best / N > 0.5, l + ': ' + best); assert.ok(Object.keys(looks).length <= 60, l + ': ' + Object.keys(looks).length);
    }
  });
  test('old saves: a company from before the collection keeps the prices of its last buildings until it founds; nothing it owns is lost', () => {
    const old = { v: VERSION, bal: 2, cash: 5e13, life: 3e14, cycle: 1e14, rep: 1e6, fpAll: 300, cycleN: 3, built: { hypershow: 1, tower: 1, estate: 1, marina: 1, valley: 1, studio: 1 }, cars: [{ uid: 11, id: 'kettle' }, { uid: 12, id: 'apex' }, { uid: 13, id: 'vortexa' }], stock: [{ uid: 14, id: 'apex' }] };
    const c = mk(JSON.parse(JSON.stringify(old))); assert.strictEqual(c.padCost('plant'), 200e12); assert.strictEqual(c.S.cars.length, 3); assert.strictEqual(c.S.stock.length, 1); assert.ok(c.trade('apex') && c.trade('vortexa')); near(c.divisionBase('plant'), 1e15 / 200000, 1e-9, 'and it pays what it paid');
    const d = mk(JSON.parse(JSON.stringify(c.S))); assert.strictEqual(d.S.bal, D.BAL); assert.strictEqual(d.padCost('plant'), 200e12, 'after saving too'); d.S.life = 1e18; assert.ok(d.prestige().ok); assert.strictEqual(d.padCost('plant'), 2e15); assert.strictEqual(d.padCost('marina'), Math.round(900e9 * D.PLANS), 'the plans of a building you had'); assert.strictEqual(mk().padCost('plant'), 2e15);
    const e = mk(Object.assign(JSON.parse(JSON.stringify(old)), { bal: 3 })), f = mk(JSON.parse(JSON.stringify(e.S))); [e, f].forEach(x => { assert.strictEqual(x.padCost('plant'), 1e15, 'one from before the pot keeps those'); assert.strictEqual(x.cupCost(), 5600e18); near(x.divisionBase('plant'), 1e15 / 200000, 1e-9); }); assert.strictEqual(mk(Object.assign(JSON.parse(JSON.stringify(old)), { bal: 3, midRun: 1 })).padCost('plant'), 200e12);
  });
  // work by hand (D.HAND): the same business, once watched and once worked in, on day 2 and on day 12
  const rich = id => { const c = mk(); buildAll(c, id); D.STAFF.forEach(s => { c.S.staff[s.id] = c.staffCap(s.id); }); c.S.auto.foreman = false; c.S.rep = 1e6; run(c, 120); return JSON.parse(JSON.stringify(c.S)); };
  const work = (s, secs, f) => { const c = mk(JSON.parse(JSON.stringify(s))); c.mine = ''; run(c, 5); const l = c.S.life; for (let t = 0; t < secs; t += 0.1) { f && f(c); c.step(0.1); c.ev.length = 0; if (c.S.till) c.collect(); } return { c, e: c.S.life - l }; };
  const fixing = c => { c.mine = 'bay:0'; const b = c.bayList()[0]; if (b.cust && b.cust.t > 1.3) c.work(0, 0.1); };
  test('hand: fixing cars yourself earns 1.2 to 1.5 times what watching earns, in a small shop and in the last one, mechanics or not', () => {
    ['staff', 'tower', 'arena'].forEach(id => { const s = rich(id), a = work(s, 300), b = work(s, 300, fixing), x = b.e / a.e; assert.ok(b.c.S.stats.serve > 0 && x > 1.2 && x < (id === 'staff' ? 2.2 : 1.5), id + ' x' + x.toFixed(2)); });
  });
  test('hand: the crew steps back from the bay you stand at, waits while no car is in, and comes back when you do nothing or leave', () => {
    const s = rich('tower'), c = mk(s), mine = () => c.S.cust.find(x => x.st === 'bay' && x.bay === 0); c.mine = 'bay:0'; let quick = 0; for (let t = 0; t < 7; t += 0.1) { c.step(0.1); quick += c.ev.filter(e => e.t === 'jobdone' && e.bay === 0).length; c.ev.length = 0; }
    assert.ok(quick <= 1 && mine(), 'left to you: ' + quick); let n = 0; for (let t = 0; t < 90; t += 0.1) { c.step(0.1); n += c.ev.filter(e => e.t === 'jobdone' && e.bay === 0).length; c.ev.length = 0; } assert.ok(n > 2, 'and back after a while: ' + n);
  });
  test('hand: a whole car takes a quarter of a minute with any tools, pays its prize at once, and the next prize has to grow back, away too', () => {
    const c = mk(rich('arena')); c.S.auto.resto = false; c.S.resto = null; c.S.cash = 1e30; c.S.up.gear = 200; c.mine = 'resto'; const one = () => { const w = c.wrecks().filter(w => c.trade(w.id)).pop(); assert.ok(c.buyWreck(w.id, true).ok); let t = 0; while (!c.restoreReady() && t < 200) { c.restoreWork(0.1); c.step(0.1); t += 0.1; } c.ev.length = 0; assert.ok(!c.S.resto.help); const r = c.handRate(); c.finishRestore(false); const e = c.ev.find(e => e.t === 'restored'); return [t, e.amt / r]; };
    const a = one(), b = one(); assert.ok(a[0] > 13 && a[0] < 25, a[0] + ' s'); assert.ok(near(a[1], D.HAND.wholeMax, 5) || Math.abs(a[1] - D.HAND.wholeMax) < 5, 'three minutes of income: ' + a[1]); assert.ok(b[1] < 12, 'not twice: ' + b[1]); assert.ok(b[1] > 0.3 * b[0], 'but the work itself is paid: ' + b[1]);
    c.S.handW = 0; c.touch(); const d = mk(JSON.parse(JSON.stringify(c.S)), c.clock.t + 4 * 3600e3); d.welcomeBack(); assert.ok(d.S.handW > D.HAND.wholeMax * 0.95, 'grown back: ' + d.S.handW);
  });
  test("today's restoring jobs are half a minute to a minute of work, going for the next wreck included", () => {
    for (const step of ['hypershow', 'tower', 'arena']) for (const id of ['steps', 'wreck']) { const c = mk(rich(step)); c.S.cash = 1e30; c.S.up.gear = 200; const j = require('./js/jobs.js').LIST.find(x => x.id === id), a = j.a ? j.a(c, 3) : 0, n = j.n(c, a); c.S.auto.resto = false; c.S.resto = null; c.mine = 'resto'; let t = 0, left = n;
      while (left > 0 && t < 600) { if (!c.S.resto) { t += 4; assert.ok(c.buyWreck(a || c.wrecks().filter(w => c.trade(w.id)).pop().id, true).ok); } const s = c.S.resto.stage; c.restoreWork(0.1); c.step(0.1); t += 0.1; if (id === 'steps') left -= c.S.resto.stage - s; if (c.restoreReady()) { c.finishRestore(false); if (id === 'wreck') left--; } }
      assert.ok(t >= 25 && t <= 75, step + ', ' + id + ' x' + n + ': ' + t.toFixed(0) + ' s'); }
  });
  test('hand: holding Use at a wreck whose parts you cannot pay is no work, and is not paid', () => {
    const pay = idle => { const c = mk(rich('arena')); c.S.auto.resto = false; c.S.resto = null; c.S.handW = 0; c.S.cash = 1e30; c.mine = 'resto'; assert.ok(c.buyWreck(c.wrecks().filter(w => c.trade(w.id)).pop().id, true).ok);
      if (idle) { c.S.cash = c.S.till = 0; c.hold = true; for (let i = 0; i < 600; i++) { c.S.cash = 0; c.restoreWork(0.1); c.step(0.1); } assert.strictEqual(c.S.resto.stage + c.S.resto.work, 0); c.S.cash = 1e30; }
      while (!c.restoreReady()) { c.restoreWork(0.1); c.step(0.1); } c.S.handW = 0; c.ev.length = 0; const r = c.handRate(); c.finishRestore(false); return c.ev.find(e => e.t === 'restored').amt / r; };
    const a = pay(false), b = pay(true); assert.ok(a > 4 && Math.abs(a - b) < 1.5, a + ' and ' + b + ' s of income');
  });
  test('hand: a car you are restoring stays yours over a reload, also one the crew brought in', () => {
    const sec = (c, n) => { for (let i = 0; i < n * 10; i++) c.step(0.1); };
    for (const byMe of [true, false]) { const c = mk(rich('arena')); c.S.auto.resto = false; c.S.resto = null; c.S.cash = 1e30; const w = c.wrecks().filter(w => c.trade(w.id)).pop(); assert.ok(c.buyWreck(w.id, byMe).ok); c.mine = 'resto'; for (let i = 0; i < 50; i++) { c.restoreWork(0.1); c.step(0.1); } assert.ok(!c.S.resto.help);
      if (!byMe) { c.mine = ''; sec(c, 20); assert.ok(!c.S.resto.help, 'the crew leaves a car alone that you began'); }
      c.touch(); const d = mk(JSON.parse(JSON.stringify(c.S)), c.clock.t + 5000); d.welcomeBack(); d.mine = ''; sec(d, 15); assert.ok(d.S.resto && !d.S.resto.help, 'still yours after a reload'); sec(d, 60); assert.ok(!d.S.resto || d.S.resto.help, 'and theirs if you never come'); }
  });
  test('cup: its name follows a change of language', () => { const g = require('fs').readFileSync(__dirname + '/js/game.js', 'utf8'); assert.ok(/'backroom:lang', function \(\) \{[^}]{0,80}PAD\.cup\.name = cupName\(S\.cups \+ 1\)/.test(g)); });
  test('hand: a contract pays more for your own part of it, nothing more for the crew\'s, and says how much', () => {
    const done = f => { const c = mk(rich('tower')); c.S.contracts = { offer: [], active: [{ id: 'serve5', n: 0, g: 40 }], done: {} }; let e; for (let t = 0; t < 900 && !e; t += 0.1) { f && f(c); c.step(0.1); e = c.ev.find(e => e.t === 'contract'); c.ev.length = 0; } return e.cash / c.handRate(); };
    const crew = done(), me = done(fixing), k = D.HAND.con[0] + D.HAND.con[1] * 2; assert.ok(me - crew > k * 0.8 && me - crew < k * 1.2, crew.toFixed(1) + ' and ' + me.toFixed(1) + ' s of income');
  });
  test('hand: it stays out of the averages it is sized by, so it cannot grow by itself', () => { const s = rich('arena'), a = work(s, 60), b = work(s, 600, fixing); assert.ok(b.c.handRate() < a.c.handRate() * 1.1, b.c.handRate() / a.c.handRate()); });
  test('contracts: a customer contract asks for its minutes of work from a busy shop, and keeps the number it was taken at', () => {
    const c = mk(), K = id => D.CONTRACTS.find(x => x.id === id); assert.strictEqual(c.contractGoal(K('serve5')), 5); buildAll(c, 'hypershow'); D.STAFF.forEach(r => { c.S.staff[r.id] = c.staffCap(r.id); }); c.S.up.gear = 60; run(c, 60);
    const g = c.contractGoal(K('serve5')); assert.ok(g > 50, 'asks for ' + g); c.S.contracts.offer = ['serve5']; c.S.contracts.active = []; c.acceptContract('serve5'); assert.strictEqual(c.S.contracts.active[0].g, g); assert.strictEqual(sanitize(JSON.parse(JSON.stringify(c.S))).contracts.active[0].g, g);
    let t = 0; while (c.S.contracts.active.some(a => a.id === 'serve5') && t < 600) { c.step(0.1); t += 0.1; } assert.ok(t > 45 && t < 400, 'done in ' + t.toFixed(0) + ' s');
    const old = sanitize({ v: VERSION, contracts: { active: [{ id: 'serve20', n: 7 }], offer: [] } }); assert.deepStrictEqual(old.contracts.active, [{ id: 'serve20', n: 7 }]); assert.strictEqual(c.contractGoal(K('serve20'), old.contracts.active[0]), 20, 'one taken before this keeps its own');
    const o = mk(); assert.strictEqual(o.contractGoal(K('own5')), 5); for (let i = 0; i < 9; i++) o.S.cars.push({ uid: 50 + i, id: D.CARS[i + 1].id, c: {} }); assert.strictEqual(o.contractGoal(K('own5')), o.distinctOwned() + 1, 'one more than you have, never done before it starts');
  });
  test('founding: worth it from x2, and it says how many minutes of play it takes to earn as much again', () => {
    const c = mk(); c.S.life = 1e6 * 1.0001; let f = c.foundInfo(); assert.ok(f.ok && !f.worth); c.S.life = 32e11; f = c.foundInfo(); assert.ok(f.worth && f.gain >= D.WORTH); assert.strictEqual(f.mins, D.BACK[0]); c.prestige(); c.S.cycleN = 40; assert.strictEqual(c.foundInfo().mins, D.BACK[D.BACK.length - 1]);
  });
  test('ready in: one big sale does not halve the time, and it does not jump back a minute later', () => {
    const c = mk(); buildAll(c, 'hypershow'); run(c, 900); const cost = c.S.cash + c.S.till + c.income() * 3000, a = []; for (let i = 0; i < 40; i++) { a.push(c.timeTo(cost)); run(c, 5); }
    let up = 0; for (let i = 1; i < a.length; i++) up = Math.max(up, a[i] / a[i - 1]); assert.ok(up < 1.06, 'up by x' + up.toFixed(2) + ' in five seconds');
  });
  test('Spanish: one question mark at each end, the reset is not a second "Volver", and a point is never a thousand', () => {
    const es = src('es.js'), g = src('js/game.js'); assert.ok(!/'\{p\}\?'/.test(es + g)); assert.ok(/'Reset': 'Reiniciar'/.test(es)); assert.ok(!/\d\.000/.test(es));
  });
  test('the time a building is ready in counts what lies in the register', () => {
    const c = mk(); buildAll(c, 'hypershow'); c.S.staff.cashier = 0; run(c, 60); c.S.cash = 0; const t = c.timeTo(1e9); c.S.till += 5e8; assert.ok(c.timeTo(1e9) < t); c.S.till = 1e9; assert.strictEqual(c.timeTo(1e9), 0);
  });
}

test('on a computer the four buttons at the top stay on one line, and so does the first goal', () => {
  const h = require('fs').readFileSync(__dirname + '/index.html', 'utf8'), es = require('fs').readFileSync(__dirname + '/es.js', 'utf8');
  assert.ok(/max-width:1180px\) and \(min-height:501px\)\{\.mb\.adb \.left\{display:none\}\}/.test(h) && /max-width:1399px\) and \(min-height:501px\)\{html\[lang=es\] \.mb\.adb \.left\{display:none\}\}/.test(h) && /max-width:1199px\) and \(min-height:501px\)\{html\[lang=es\] \.mb:not\(\.adb\):not\(\.gem\) svg\{display:none\}\}/.test(h));
  const g = D.OBJECTIVES.find(o => o.id === 'serve1'), said = es.split("'" + g.text + "': '")[1].split("'")[0];
  assert.ok(g.text.length <= 28 && said.length <= 28, 'the goal, its $10 and the arrow share 460 px: ' + g.text + ' / ' + said);
});

test('sideways means wider than high; the smallest phones get one line of tabs and a whole title card', () => {
  const h = require('fs').readFileSync(__dirname + '/index.html', 'utf8');
  // a small phone held upright leaves a page 460 px high: it must not get the sideways goal box
  h.split('@media ').forEach(b => { if (/^\(max-height:500px\)( and \(max-width:\d+px\))?\{/.test(b)) assert.ok(!/#hObj\{|#tStick\{|#found\{|#brTop\{/.test(b), b.slice(0, 200)); });
  assert.ok(/@media \(orientation:landscape\) and \(max-height:300px\)\{\s*#panel:not\(\.look\) #tabs\{flex-wrap:nowrap/.test(h));
  assert.ok(/#title \.hero\{[^}]*overflow:hidden;flex:none/.test(h), 'a card taller than the screen scrolls: it must not squeeze the words out of its banner');
  assert.ok(/pointer:coarse\)\{textarea[^}]*font-size:16px/.test(h), 'an iPhone does not zoom in on the save text');
});

test('every little picture in the texts is one of the drawn set; money at one place adds up while the last of it is still low', () => {
  const fs = require('fs'), T = require('../tycoon-icons.js'), g = fs.readFileSync(__dirname + '/js/game.js', 'utf8'), src = ['index.html', 'js/game.js', 'js/data.js', 'js/barnview.js', 'js/jobs.js', 'js/race.js'].map(f => fs.readFileSync(__dirname + '/' + f, 'utf8')).join('\n');
  const used = [...new Set((src.match(/\p{Extended_Pictographic}/gu) || []).filter(e => !/[\u2190-\u21FF\u2714\u2716\u00A9\u00AE\u2122\u25B6]/.test(e)))];
  assert.ok(used.length > 10, used.length + ' found'); assert.deepStrictEqual(used.filter(e => !T.has(e)), []);
  const m = g.match(/\n  function pay\(amt[\s\S]*?\n  \}\n/)[0], floats = [];
  const pay = new Function('floats', 'money', 'pic', 'esc', 'floatText', m + 'return pay;')(floats, n => '$' + n, x => x, x => x, (tx, x, y, z) => floats.push({ el: { innerHTML: tx }, x, z, t: 0 }));
  pay(5, 1, 2, 3, true); floats[0].t = 0.5; pay(7, 1, 2, 3, true); pay(1, 9, 2, 3, true); assert.strictEqual(floats.length, 2); assert.strictEqual(floats[0].el.innerHTML, '+$12'); assert.ok(floats[0].t < 0.2);
  floats[0].t = 0.9; pay(3, 1, 2, 3, true); assert.strictEqual(floats.length, 3); assert.strictEqual(floats[2].el.innerHTML, '+$3', 'the first has risen: a new one');
});

console.log(pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
