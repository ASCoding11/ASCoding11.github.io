// Tests for tycoon.js (the tycoon games' shared economy helpers). Run: node e63334287a3deaa3/tycoon-test.js
'use strict';
const T = require('./tycoon.js');
let fails = 0, n = 0;
function ok(cond, msg) { n++; if (!cond) { fails++; console.log('FAIL', msg); } }
function near(a, b, msg) { ok(Math.abs(a - b) <= Math.abs(b) * 1e-9 + 1e-9, msg + ' (' + a + ' vs ' + b + ')'); }

// formatting
ok(T.fmt(0) === '0', 'fmt 0');
ok(T.fmt(999) === '999', 'fmt 999');
ok(T.fmt(1000) === '1K', 'fmt 1K');
ok(T.fmt(1250) === '1.25K', 'fmt 1.25K');
ok(T.fmt(1e6) === '1M', 'fmt 1M');
ok(T.fmt(1e9) === '1B', 'fmt 1B');
ok(T.fmt(1e12) === '1T', 'fmt 1T');
ok(T.fmt(1e15) === '1aa', 'fmt 1aa');
ok(T.fmt(140e6) === '140M', 'fmt 140M keeps its zero');
ok(T.fmt(100e3) === '100K' && T.fmt(200e9) === '200B' && T.fmt(10e3) === '10K' && T.fmt(20.04e3) === '20K', 'fmt whole numbers keep their zeros');
ok(T.fmt(-150e6) === '-150M', 'fmt negative');
ok(T.fmt(1e18) === '1ab', 'fmt 1ab');
ok(T.fmt(1e21) === '1ac', 'fmt 1ac');
ok(T.fmt(999999) === '1M', 'fmt rounds up into the next suffix');
ok(T.fmt(NaN) === '0' && T.fmt(Infinity) === '0', 'fmt bad numbers');
ok(T.fmt(2.5) === '2.5' && T.fmt(12.34) === '12.3', 'fmt small decimals');
T.sci = true; ok(T.fmt(1.234e15) === '1.23e15', 'fmt scientific'); T.sci = false;
ok(T.money(1500) === '$1.5K', 'money');
ok(T.safe(-3) === 0 && T.safe(NaN) === 0 && T.safe(5) === 5, 'safe');
ok(T.time(3725) === '1h 02m' && T.time(65) === '1m 05s' && T.time(9) === '9s', 'time');

// costs
near(T.cost(10, 1.1, 1), 10, 'cost L1');
near(T.cost(10, 1.1, 3), 10 * 1.21, 'cost L3');
let sum = 0; for (let i = 0; i < 25; i++) sum += T.cost(4, 1.15, 7 + i);
near(T.bulk(4, 1.15, 7, 25), sum, 'bulk = sum of single prices');
near(T.bulk(5, 1, 3, 4), 20, 'bulk with growth 1');
ok(T.bulk(5, 1.1, 1, 0) === 0, 'bulk 0');
for (const cash of [0, 9, 10, 55, 1234.5, 1e9]) {
  const m = T.maxBuy(10, 1.12, 4, cash);
  ok(T.bulk(10, 1.12, 4, m) <= cash + 1e-9, 'maxBuy affordable at ' + cash);
  ok(T.bulk(10, 1.12, 4, m + 1) > cash, 'maxBuy is the most at ' + cash);
}
ok(T.maxBuy(10, 1.12, 1, 1e12, 5) === 5, 'maxBuy capped');
ok(T.maxBuy(10, 1, 1, 35) === 3, 'maxBuy growth 1');
ok(T.next(9, [10, 25]) === 10 && T.next(10, [10, 25]) === 25 && T.next(30, [10, 25]) === 0, 'next milestone');
ok(T.passed(25, [10, 25, 50]) === 2, 'passed milestones');
ok(T.qty('next', 1, 1.1, 7, 0, 100, [10, 25]) === 3, 'qty next');
ok(T.qty(100, 1, 1.1, 7, 0, 50, [10]) === 43, 'qty capped by max level');
ok(T.qty('max', 1, 1.1, 7, 0, 50) === 1, 'qty max shows at least one');
ok(T.qty(10, 1, 1.1, 50, 1e9, 50) === 0, 'qty at max level');

// prestige
ok(T.prestige(1e6) === 10 && T.prestige(4e6) === 20 && T.prestige(25e6) === 50 && T.prestige(1e9) === 316, 'prestige');
ok(T.prestige(-5) === 0 && T.prestige(NaN) === 0, 'prestige bad');

// offline
ok(T.away(1000, 1000 + 3600e3) === 3600, 'away 1h');
ok(T.away(1000, 1000 + 90000e3) === 86400, 'away capped');
ok(T.away(5000, 1000) === 0, 'away clock back');
ok(T.away(0, 1000) === 0, 'away never seen');

// stepping: same number of steps whatever the frame rate
for (const fps of [20, 60, 144]) {
  let steps = 0; const tick = T.stepper(0.1, () => steps++);
  for (let i = 0; i < fps * 10; i++) tick(1 / fps);
  ok(Math.abs(steps - 100) <= 1, 'stepper ' + fps + ' fps -> ' + steps);
}

// saving (with a fake localStorage)
const mem = {};
globalThis.localStorage = { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } };
const s = T.store('t:test', 2, (o, v) => { if (v < 2) o.cash = (o.money || 0); return o; });
ok(s.load() === null, 'empty load');
s.save({ cash: 5 }); s.save({ cash: 7 });
ok(s.load().cash === 7, 'save/load');
ok(JSON.parse(mem['t:test:bak']).cash === 5, 'backup kept');
mem['t:test'] = '{broken';
ok(s.load().cash === 5, 'falls back to backup');
mem['t:test'] = JSON.stringify({ v: 1, money: 42 });
ok(s.load().cash === 42 && s.load().v === 2, 'migrates old save');
const code = s.exportText({ cash: 9, name: 'ñ' });
ok(s.importText(code).cash === 9 && s.importText(code).name === 'ñ', 'export/import');
ok(s.importText('not a save') === null, 'import rejects junk');
s.wipe(); ok(s.load() === null, 'wipe');

// one tab at a time: the tab opened last owns the save, an older one can never write over it again
{
  const A = T.store('t:tabs', 1); let quiet = 0;
  ok(T.oneTab(A, () => quiet++) === true, 'oneTab starts');
  ok(A.save({ cash: 5 }) === true && A.load().cash === 5, 'the only tab saves as before');
  const before = JSON.parse(mem['t:tabs']);
  ok(Object.keys(before).sort().join() === 'cash,savedAt,v', 'the save keeps its format');
  const B = T.store('t:tabs', 1); T.oneTab(B);
  ok(B.save({ cash: 70e6 }) === true, 'the newer tab saves');
  ok(A.save({ cash: 6 }) === false && A.save({ cash: 7 }) === false, 'the older tab does not');
  ok(B.load().cash === 70e6 && quiet === 1 && T.stale === true, 'newest progress kept, the older tab told once');
  ok(B.save({ cash: 71e6 }) === true && B.load().cash === 71e6, 'the newer tab carries on');
  T.stale = false;
  const C = T.store('t:tabs', 1); T.oneTab(C);                 // "Play here": the older tab reloads and takes over
  ok(C.load().cash === 71e6 && C.save({ cash: 72e6 }) === true && B.save({ cash: 1 }) === false && C.load().cash === 72e6, 'Play here takes over with the newest save');
  T.stale = false;
  const real = globalThis.localStorage;
  globalThis.localStorage = { getItem: () => null, setItem: () => { throw new Error('full'); }, removeItem: () => {} };
  const F = T.store('t:full', 1); ok(T.oneTab(F) === false && F.save({ cash: 1 }) === false && T.stale === false, 'blocked or full storage: no guard, no crash');
  globalThis.localStorage = real;
}

console.log(fails ? fails + ' of ' + n + ' tycoon.js tests failed' : 'all ' + n + ' tycoon.js tests passed');
process.exit(fails ? 1 : 0);
