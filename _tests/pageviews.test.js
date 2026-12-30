// The visitor stats page reads each page view once, notices what changed, and never uses up the day's free reads.
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict');
const { createPageviews } = require('../analytics/pageviews.js');
const MIN = 60000, DAY = 24 * 60 * MIN, T0 = Date.UTC(2026, 11, 25, 20);

// A pretend Firestore that counts what it hands out, a pretend browser store that outlives the page, and a clock.
function world() {
  const w = { t: T0, db: new Map(), reads: 0, asks: 0, down: false, kept: null };
  const give = (list, n) => { w.asks++; if (w.down) throw Object.assign(new Error('no'), { code: 'resource-exhausted' }); list = list.slice(0, n); w.reads += Math.max(1, list.length); return list.map(r => ({ ...r })); };
  w.visit = (id, t, x) => w.db.set(id, { id, ts: new Date(t), last: new Date(t), dur: 0, ...x });
  w.page = () => createPageviews({
    now: () => w.t,
    changed: async (since, n) => give([...w.db.values()].filter(r => r.last >= since).sort((a, b) => a.last - b.last), n),
    before: async (until, start, n) => give([...w.db.values()].filter(r => r.ts >= start && (!until || r.ts <= until)).sort((a, b) => b.ts - a.ts), n),
    disk: {
      read: async () => w.kept && structuredClone({ meta: w.kept.meta, rows: [...w.kept.rows.values()] }),
      write: async (put, drop, meta) => { w.kept = w.kept || { rows: new Map() }; drop.forEach(i => w.kept.rows.delete(i)); put.forEach(r => w.kept.rows.set(r.id, structuredClone(r))); w.kept.meta = structuredClone(meta); }
    }
  });
  w.fill = (days, perDay) => { for (let i = 0; i < days * perDay; i++) w.visit('v' + i, w.t - (i + 1) * DAY / perDay); };
  w.cost = async f => { const a = w.reads; const r = await f(); return [w.reads - a, r]; };
  w.right = (got, start) => assert.deepEqual(got.rows.map(r => r.id + ':' + r.dur).sort(), [...w.db.values()].filter(r => +r.ts >= start).map(r => r.id + ':' + r.dur).sort());
  return w;
}

test('Visitor stats: opening the page again reads only what is new or changed', async () => {
  const w = world(), week = T0 - 7 * DAY; w.fill(30, 500);
  const [first, a] = await w.cost(() => w.page().load(week));
  assert.ok(first >= 3500 && first < 3510, first + ' reads the first time'); w.right(a, week);
  w.t += 5 * MIN;
  w.visit('new', w.t - MIN);
  Object.assign(w.db.get('v700'), { last: new Date(w.t - MIN), dur: 90 });   // a visit from yesterday that is still going
  const [again, b] = await w.cost(() => w.page().load(week));
  assert.ok(again < 30, again + ' reads the second time'); w.right(b, week);
});

test('Visitor stats: a longer range reads only the days it did not have, a shorter one nothing extra', async () => {
  const w = world(), p = w.page(); w.fill(30, 500);
  await p.load(T0 - 7 * DAY);
  const [more, a] = await w.cost(() => p.load(T0 - 20 * DAY));
  assert.ok(more >= 6500 && more < 6540, more + ' reads for 13 more days'); w.right(a, T0 - 20 * DAY);
  const [less, b] = await w.cost(() => p.load(T0 - 7 * DAY));
  assert.ok(less < 30, less + ' reads'); w.right(b, T0 - 7 * DAY);
});

test('Visitor stats: it stops at its share of the day, says how far back it got, and goes on the next day', async () => {
  const w = world(), start = T0 - 20 * DAY; w.fill(20, 1700);
  const a = await w.page().load(start);
  assert.equal(w.reads, 20000); assert.equal(a.stopped, true); assert.ok(a.from > start); w.right(a, a.from);
  const [none] = await w.cost(() => w.page().load(start)); assert.equal(none, 0);
  w.t += DAY;
  const b = await w.page().load(start);
  assert.equal(b.stopped, false); assert.equal(b.from, start); w.right(b, start); assert.ok(w.reads < 34200, w.reads + ' reads in all');
});

test('Visitor stats: when Firebase refuses, the saved visits still show and nothing is skipped later', async () => {
  const w = world(), week = T0 - 7 * DAY; w.fill(10, 100);
  await w.page().load(week);
  w.t += 3 * 60 * MIN; w.visit('missed', w.t - 2 * 60 * MIN); w.down = true;
  const a = await w.page().load(week);
  assert.equal(a.error.code, 'resource-exhausted'); assert.equal(a.rows.length, 700);
  w.down = false; w.t += 60 * MIN;
  w.right(await w.page().load(week), week);
});

test('Visitor stats: a refusal the very first time leaves nothing marked as read', async () => {
  const w = world(), week = T0 - 7 * DAY; w.fill(10, 100); w.down = true;
  const a = await w.page().load(week); assert.ok(a.error); assert.equal(a.from, null);
  w.down = false; w.right(await w.page().load(week), week);
});

test('Visitor stats: after a month away it starts again from the newest instead of reading the whole month', async () => {
  const w = world(); w.fill(10, 300);
  await w.page().load(T0 - 7 * DAY);
  for (let i = 0; i < 40 * 300; i++) w.visit('w' + i, T0 + (i + 1) * DAY / 300);
  w.t += 40 * DAY;
  const start = w.t - 7 * DAY, [n, a] = await w.cost(() => w.page().load(start));
  assert.ok(n < 2110, n + ' reads'); w.right(a, start);
});

test('Visitor stats: a wrong clock on a visitor\'s computer hides nobody else', async () => {
  const w = world(), week = T0 - 7 * DAY; w.fill(7, 100);
  w.visit('ahead', T0 + 300 * DAY);
  await w.page().load(week);
  w.t += 10 * MIN; w.visit('after', w.t - MIN); w.visit('slow', w.t - 40 * MIN);
  w.right(await w.page().load(week), week);
});

test('Visitor stats: two clicks at once read once', async () => {
  const w = world(), p = w.page(), week = T0 - 7 * DAY; w.fill(7, 100);
  const [n] = await w.cost(() => Promise.all([p.load(week), p.load(week)]));
  assert.ok(n < 710, n + ' reads');
});

test('Visitor stats: visits older than three months are dropped from the browser', async () => {
  const w = world(); w.fill(90, 10);
  await w.page().load(T0 - 88 * DAY); w.t += 5 * DAY;
  await w.page().load(w.t - 88 * DAY);
  assert.ok([...w.kept.rows.values()].every(r => +r.ts > w.t - 92 * DAY));
});
