// node e63334287a3deaa3/roadhop/tests/core.test.mjs [courses] [first course] [rules]   (run several at once with different first courses)
// Proves the course is always passable and the rules behave. Solves every course from start to finish with the real
// rules, playing like an unhurried person (a pause after every hop, extra room round every vehicle).
import '../core.js';
import assert from 'node:assert/strict';
const R = globalThis.RHCore, N = +process.argv[2] || 600, FROM = +process.argv[3] || 1, ROWS = 230, V = +process.argv[4] || R.RULES;
const t0 = Date.now(); let worst = 0, rows = 0, fails = [], waits = 0, secs = 0, tight = 99, caught = 0, back = 0;
for (let s = FROM; s < FROM + N; s++) {
  const C = new R.Course(s * 7919, { rules: V, world: s % 5 }); let p = R.newP(), t = (s * 0.37) % 11, start = t, sweep = -7, best = 0;
  const tick = () => { t += R.STEP; R.stepP(C, p, t); best = Math.max(best, p.best); if (!p.hop && best - p.r > back) back = best - p.r; sweep = Math.max(sweep + R.PACE(best, V) * R.STEP, best - R.LAG); if (p.r - sweep < tight) tight = p.r - sweep; if (p.r < sweep) { caught++; sweep = p.r - 4; } };
  while (p.r < ROWS) {
    let ahead = 4; while (C.lane(p.r + ahead).k !== 'grass' || C.lane(p.r + ahead).up) ahead++;   // from one safe row to another
    let res = R.plan(C, p, t, { ahead, cd: 0.12, mar: 0.12, max: 5000, back: 1 });
    if (!res.ok) res = R.plan(C, p, t, { ahead, cd: 0.12, mar: 0.12, max: 200000, back: 1 });
    if (!res.ok) { fails.push([s, p.r, C.lane(p.r).k, C.lane(p.r + 1).k, res.reached, res.looked]); break; }
    worst = Math.max(worst, res.looked); const t1 = t; p.mar = 0.12;
    for (const m of res.moves) {
      if (m < 0) for (let k = 0; k < 12; k++) tick();
      else { R.press(p, m); for (let k = 0; k < 300; k++) { tick(); if (!p.hop) break; } for (let k = 0; k < 14; k++) tick(); }
      if (!p.alive) break;
    }
    if (!p.alive) { fails.push([s, p.r, 'died following plan', p.dk, C.lane(p.r).k]); break; }
    waits = Math.max(waits, t - t1);
  }
  rows += p.r; secs += t - start;
}
console.log(`${N} courses of ${ROWS} rows, ${rows} rows solved in ${((Date.now() - t0) / 1000).toFixed(1)} s; ${fails.length} unsolved; hardest search ${worst} positions; longest stretch between safe rows ${waits.toFixed(1)} s; average pace ${(rows / secs).toFixed(2)} rows/s`);
if (fails.length) console.log(fails.slice(0, 20)); assert.equal(fails.length, 0);
console.log(`the sweeper's closest call was ${tight.toFixed(1)} rows; it caught this slow, careful player ${caught} times`); assert.equal(caught, 0);

// How far it chose to go back is up to the search (a longer way round can be the quicker one); what must hold is the next check.
console.log(`the furthest it ever chose to go back was ${back} row${back === 1 ? '' : 's'}`); assert.ok(back <= 7);

// Nobody is held up for long: from anywhere you can stand on a safe row, at any moment, the next safe row is under 7 seconds
// away (the sweeper needs longer than that to close its gap) going only forwards: the rows behind are walled off here.
{ let long = 0, n = 0; for (let s = FROM; s < FROM + Math.min(N, 200); s++) { const C = new R.Course(s * 7919, { rules: V, world: s % 5 }), rnd = R.rng(s); let at = Array(13).fill(1);
  for (let r = 1; r < 200; r++) { const l = C.lane(r); if (!l.p && !l.b) { at = Array(13).fill(1); continue; }
    const open = Array.from({ length: 13 }, (_, i) => l.p ? l.p[i] : l.b[i] ? 0 : 1), next = Array(13).fill(0); for (let i = 0; i < 13; i++) if (at[i] && open[i]) { for (let j = i; j < 13 && open[j]; j++) next[j] = 1; for (let j = i; j >= 0 && open[j]; j--) next[j] = 1; } at = next;
    if (l.k !== 'grass' || l.up || rnd() > 0.12) continue; const cols = []; for (let i = 0; i < 13; i++) if (at[i]) cols.push(i); const c = cols[Math.floor(rnd() * cols.length)];
    let ahead = 1; while (C.lane(r + ahead).k !== 'grass' || C.lane(r + ahead).up) ahead++; const F = Object.create(C); F.lane = q => q < r ? { k: 'grass', b: Array(13).fill(1), coins: [] } : C.lane(q); const res = R.plan(F, R.newP({ x: c - 6, r }), rnd() * 200 + 5, { cd: 0.12, mar: 0.12, ahead, max: 30000 });
    let t = 0; for (const m of res.moves) t += m < 0 ? 0.1 : 0.245; n++; long = Math.max(long, t); assert.ok(res.ok && t < 7, `held up: course ${s}, row ${r}, column ${c}, ${t.toFixed(1)} s`); } }
  console.log(`from ${n} safe spots the next one was never more than ${long.toFixed(1)} s away, never going back`); }

// No dead ends: from every place you can stand, the next row can be hopped on to without going back first.
for (let s = 1; s <= 1500; s++) { const C = new R.Course(s * 104729, { rules: V, world: s % 5 }); let at = Array(13).fill(1);
  for (let r = 1; r < 230; r++) { const l = C.lane(r), still = l.p || l.b, open = still ? Array.from({ length: 13 }, (_, i) => l.p ? l.p[i] : l.b[i] ? 0 : 1) : Array(13).fill(1), next = Array(13).fill(0);
    if (!still) { at = open; continue; }
    for (let i = 0; i < 13; i++) if (at[i]) { let j = i, ok = 0; while (j < 13 && at[j]) { if (open[j]) ok = 1; j++; } assert.ok(ok, `dead end: course ${s}, row ${r - 1}, columns ${i} to ${j - 1}`); i = j; }
    for (let i = 0; i < 13; i++) if (at[i] && open[i]) { for (let j = i; j < 13 && open[j]; j++) next[j] = 1; for (let j = i; j >= 0 && open[j]; j--) next[j] = 1; }
    at = next; } }
console.log('no dead ends in 1500 courses');
for (let s = 1; s <= 500; s++) { const C = new R.Course(s * 919, { rules: V, world: s % 5, finish: 60, one: true }); for (let r = 60; r < 70; r++) assert.equal(C.lane(r).k, 'grass'); assert.ok(C.lane(60).fin); for (let r = 0; r < 60; r++) assert.ok(!C.lane(r).gate); }

// The same seed always gives the same course, whatever order rows are asked for in.
{ const a = new R.Course(42, { rules: V }), b = new R.Course(42, { rules: V }); b.lane(300); for (let r = 0; r <= 300; r++) assert.deepEqual(a.lane(r), b.lane(r)); }
// Vehicles never overlap and gaps are always wide enough to get through.
for (let s = 1; s < 60; s++) { const C = new R.Course(s, { rules: V, world: s % 5 }); for (let r = 0; r < 400; r++) { const l = C.lane(r); if (l.k !== 'road' && l.k !== 'light') continue; l.cars.forEach((c, i) => { const n = l.cars[(i + 1) % l.cars.length], g = (n.x + (i + 1 === l.cars.length ? l.S : 0) - n.n / 2) - (c.x + c.n / 2); assert.ok(g / l.v > 0.6, `gap ${g} at ${l.v}`); }); } }
// A press while in the air is never lost, and a hop starts on the very next step.
{ const Rn = R.newRun({ seed: 5 }), p = Rn.ps[0]; R.pressRun(Rn, p, 0); R.stepRun(Rn); assert.ok(p.hop); R.pressRun(Rn, p, 1); R.pressRun(Rn, p, 3); for (let i = 0; i < 60; i++) R.stepRun(Rn); assert.equal(p.r, 1); assert.equal(p.x, 0); assert.equal(p.hops, 3); }
// A recorded run plays back to the same row.
let recs = 0; for (let s = 1; s <= 60; s++) { const o = { seed: s * 31, rules: V, world: s % 5 }, Rn = R.newRun(o), p = Rn.ps[0], b = R.newBot(s, 0.6);
  const orig = p.q.push; while (p.alive && Rn.i < 120 * 200) { Rn.busy = 0; const n = p.q.length; R.stepBot(Rn, p, b); if (p.q.length > n) { const d = p.q.pop(); R.pressRun(Rn, p, d); } R.stepRun(Rn); }
  const str = R.pack(Rn.log); assert.equal(R.verify(o, str), p.best); recs += str.length / p.best; }
console.log(`replays match (${(recs / 60).toFixed(1)} characters a row)`);
assert.equal(R.verify({ seed: 1 }, 'zz!!'), -1);
// The first 10 rows are as gentle as ever, and nobody who doesn't ask for the newer rules gets them.
for (let r = 0; r <= 10; r++) assert.equal(R.diff(r, 2), R.diff(r, 1)); for (let r = 11; r < 900; r++) assert.ok(R.diff(r, 2) > R.diff(r, 1) && R.diff(r, 2) > R.diff(r - 1, 2) && R.diff(r, 2) < 1);
assert.equal(new R.Course(1, {}).rules, 1);
// A bot pushed sideways part-way through a crossing thinks again: it doesn't carry on with the hops it planned from its old spot.
{ let n = 0, out = 0; for (let g = 0; n < 400; g++) { const seed = g * 7919 + 13, q = R.rng(seed), Rn = R.newRun({ seed, world: seed % 5, mode: 'stand', n: 1, rules: V, shoves: true }), p = Rn.ps[0], b = R.newBot(seed, 0.45); b.next = 3;
    const at = 8 + q() * 12; let pushed = 0, own = 0; while (Rn.i < 120 * 30 && p.alive && !(pushed && Rn.t > pushed + 1.6)) { Rn.busy = 0; const m = p.q.length; if (Rn.t >= 3) R.stepBot(Rn, p, b); if (pushed && p.q.length > m) own++;
      if (!pushed && Rn.t > at && !p.hop && !p.q.length && b.mv.length && p.r >= 2 && R.shove(Rn.C, p, q() < 0.5 ? 1 : 3, Rn.t)) pushed = Rn.t; R.stepRun(Rn); }
    if (pushed) { n++; if (!p.alive && own) out++; } }
  console.log(`${out} of ${n} pushed bots hopped into trouble straight after`); assert.ok(out < n * 0.1); }
console.log('all good');
