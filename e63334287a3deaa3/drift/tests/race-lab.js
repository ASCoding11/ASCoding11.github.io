// node race-lab.js [places=all] [levels=all] [seeds=1] [you=rookie|pro|ace|key|new|good|grip|idle] [car=sprig] : drives whole races and prints how they went.
// LOUD=1 prints what happened, SOLO=1 lets nobody touch you. Measuring only: the limits are in race-check.js. "key" is the game's own on/off-key pilot, "new" is somebody's
// first go (keys only, sees a bend late, reacts late, no handbrake and no boost), "good" is a practised player on the same
// keys who throws the car into the sharp bends and spends the boost, "grip" the same one who never slides, "idle" never moves.
'use strict';
const DR = require('../js/core.js'); require('../js/places.js'); require('../js/race.js'); const { DT } = DR, A = process.argv.slice(2);
const all = (a, L) => (!a || a === 'all' ? L : a.split(',')), places = all(A[0], DR.PLACES.map((p) => p.id)), levels = all(A[1], ['rookie', 'pro', 'ace']), seeds = +A[2] || 1, you = A[3] || 'pro', car = A[4] || 'sprig', loud = process.env.LOUD;
const med = (a) => a.slice().sort((x, y) => x - y)[a.length >> 1], f = (x, d) => (x == null ? '-' : x.toFixed(d == null ? 1 : d));
function beginner(c, E, st) {
  const v = c.v, i = c.idx, q = E.at(i * E.ds + 8 + v * 0.6, 0), e = DR.wrap(Math.atan2(q.x - c.x, q.z - c.z) - (v > 2 ? Math.atan2(c.vx, c.vz) : c.h) - c.r * 0.28), I = { steer: Math.abs(e) > 0.07 ? Math.sign(e) : 0, thr: 1, brk: 0, hb: 0, key: true, help: 0.8, nitro: false };
  let k = 0; for (let d = 0; d < 30 + v * 0.4; d += 4) k = Math.max(k, Math.abs(E.K[(i + Math.round(d / E.ds)) % E.n])); const vc = Math.sqrt(9 * E.mu / Math.max(k, 0.004)); if (v > vc * 1.1) I.thr = 0; if (v > vc * 1.45) I.brk = 1; if (Math.abs(c.slip) > 0.6) I.thr = 0;
  const Q = st.q || (st.q = []); Q.push(I); return Q.length > 24 ? Q.shift() : Q[0]; // a fifth of a second behind
}
function good(r, st, slide) {
  const E = r.env, e = r.me, c = e.c, L = DR.raceLine(E), v = c.v, i = c.idx, N = E.n, at = (m) => (i + Math.round(m / E.ds)) % N, j = at(DR.clamp(4 + v * 0.45, 6, 28)), l = L.n[j], I = { steer: 0, thr: 1, brk: 0, hb: 0, key: true, help: 0.8, nitro: false }, a = Math.abs(c.slip), sg = Math.sign(c.slip);
  const er = DR.wrap(Math.atan2(E.X[j] + E.TZ[j] * l - c.x, E.Z[j] - E.TX[j] * l - c.z) - (v > 2 ? Math.atan2(c.vx, c.vz) : c.h)); let vt = 70, kS = 0;
  for (let d = 0; d < 90; d += 4) { const k = Math.abs(L.K[at(d)]), vc = Math.sqrt(12 * E.mu / Math.max(k, 0.003)); vt = Math.min(vt, Math.sqrt(vc * vc + 2 * 8 * E.mu * d)); } const kA = L.K[at(v * 0.6 + 3)], kF = L.K[at(v * 0.8 + 4)];
  if (st.hb > 0) { st.hb -= DT; I.hb = 1; I.steer = st.d; I.thr = 1; } else if (st.sl) { // in the slide: hold the wheel into the bend, let go to come out
    st.t += DT; const w = er * st.d; I.steer = w > 0.03 || st.t < 0.45 ? st.d : w < -0.15 ? -st.d : 0; if (v > vt * 1.12) I.thr = 0; if (Math.abs(kF) < 0.014 || kF * st.d < 0) I.steer = 0; if (a < 0.14 && st.t > 0.4) st.sl = false;
  } else { const x = er - c.r * 0.22; I.steer = Math.abs(x) > 0.045 ? Math.sign(x) : 0; if (v > vt) I.thr = 0; if (v > vt * 1.05) I.brk = 1; if (slide && Math.abs(kA) > 0.02 && v > 10 && v < vt * 1.12 && Math.abs(e.l - L.n[i]) < 3.5) { if (!st.was) { st.sl = true; st.hb = 0.22; st.d = Math.sign(kA); st.t = 0; } st.was = true; } else if (Math.abs(kA) < 0.012) st.was = false; }
  I.nitro = e.on ? vt > v : e.nitro > 0.25 && vt > v + 4 && a < 0.2; const Q = st.q || (st.q = []); Q.push(I); return Q.length > 12 ? Q.shift() : Q[0]; // a tenth of a second behind
}
for (const p of places) for (const lv of levels) for (let sd = 1; sd <= seeds; sd++) {
  const r = DR.newRace({ place: p, car, up: {}, level: lv, name: 'You', seed: sd * 977, auto: /key|idle|new|good|grip/.test(you) ? null : you }), st = {}, N = {}, W = r.cars.map(() => ({ wall: 0, top: 0, boost: 0, sl: 0, n: 0, sp: 0, hit: 0 })); if (process.env.SOLO) for (const e of r.cars) if (!e.me) e.ghost = 1e9; let guard = 0, t0 = process.hrtime.bigint(), inp = { steer: 0, thr: 0, brk: 0, hb: 0, key: true, help: 0.8 };
  while (r.phase !== 'end' && guard++ < 120 * 420) {
    if (you === 'new' && r.phase === 'go') { inp = beginner(r.me.c, r.env, st); if (r.me.stuck) r.reset(); }
    if ((you === 'good' || you === 'grip') && r.phase === 'go') { inp = good(r, st, you === 'good'); if (r.me.stuck) r.reset(); }
    if (you === 'key' && r.phase === 'go') { inp = DR.autopilot(r.me.c, r.env, st, {}); inp.nitro = r.me.nitro > 0.5 || (r.me.on && r.me.nitro > 0); } r.step(inp);
    for (const e of r.ev) { N[e.k] = (N[e.k] || 0) + 1; if (e.k === 'boost') W[e.who].boost++; if (loud && !/boost|empty|gate/.test(e.k)) console.log('   ', f(r.t), JSON.stringify(e)); } r.ev.length = 0;
    if (r.phase === 'go') r.cars.forEach((e, i) => { const w = W[i], c = e.c; w.top = Math.max(w.top, c.v); if (c.hitV > 1.5) w.wall++; if (Math.abs(c.slip) > 0.2 && c.v > 6) w.sl++; if (Math.abs(c.slip) > 1.6 && c.v > 6) w.sp++; w.n++; if (![c.x, c.z, c.v, c.h, c.r].every(Number.isFinite)) throw new Error('not a number ' + p); });
  }
  const ms = Number(process.hrtime.bigint() - t0) / 1e6 / guard * 2, R = r.result(), w = R.order[0];
  console.log(`${p} ${lv} #${sd} | winner ${f(w.time)} s, last ${f(R.order[5].time)}${R.order[5].est ? '~' : ''} | you P${R.pos} ${f(R.time)} best ${f(R.best)} slide ${f(R.slide)} s passes ${R.passes} cr ${R.cr} | two steps ${f(ms, 3)} ms | ` + ['touch', 'wall', 'up', 'down', 'lap', 'wrong'].map((k) => k + ' ' + (N[k] || 0)).join(' '));
  for (const e of r.order) { const q = W[e.i]; console.log(`    ${e.pos} ${e.n.padEnd(6)} ${e.id.padEnd(9)} grid ${e.slot + 1} laps ${e.laps.map((x) => f(x)).join(' ').padEnd(24)} avg ${f(r.env.len / (med(e.laps) || 1e9) * 3.6, 0)} top ${f(q.top * 3.6, 0)} boosts ${q.boost} slide ${f(q.sl / q.n * 100, 0)}% spun ${f(q.sp / 120)} walls ${q.wall} resets ${e.resets}`); }
}
