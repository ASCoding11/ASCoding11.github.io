/*
 * Slide Squad: checks the core in node, no browser needed.  node e63334287a3deaa3/drift/tests/core-check.js [quick]
 * A pilot that only has the on/off keys a player has drives every car on every place for a two-minute run, and a few
 * exact moves are timed on an empty pad. It fails if a car can't slide, link or be caught, if the pilot can't get round,
 * or if holding the handbrake far too long does not spin you (a spin has to be possible, and has to be your own fault).
 */
'use strict';
const path = require('path'), DR = require(path.join(__dirname, '../js/core.js')); require(path.join(__dirname, '../js/places.js'));
const { DT, RAD } = DR, fails = [], ok = (c, m) => { if (!c) fails.push(m); }, FULL = { eng: 4, tur: 4, tyr: 4, ang: 4, wgt: 4 };
const pad = { mu: 1, open: true, clips: [], pts: 1, hit: () => false, ground: (c) => { c.y = 0; c.mu = 1; c.off = false; c.grade = 0; }, nearest: () => 0 };
function move(id, f, secs, help, v0) { const c = DR.newCar(DR.spec(id, {}, {})); DR.place(c, 0, 0, 0, pad); c.vz = v0 || 19; c.w = c.vz / c.sp.rw; c.gear = 2; const L = []; for (let t = 0; t < secs; t += DT) { DR.step(c, Object.assign({ steer: 0, thr: 1, brk: 0, hb: 0, key: true, help: help == null ? 0.8 : help }, f(t, c)), pad, DT); L.push([t, c.slip / RAD, c.v]); } return { c, L, peak: Math.max(...L.map((q) => Math.abs(q[1]))) }; }
function run(pid, cid, up, secs) { const env = DR.envOf(pid), c = DR.newCar(DR.spec(cid, up, {})), S = DR.newScore(), st = {}, q = env.start(0); DR.place(c, q.x, q.z, q.h, env); let slide = 0; for (let t = 0; t < secs; t += DT) { DR.step(c, DR.autopilot(c, env, st, {}), env, DT); DR.score(S, c, DT, { env }); if (Math.abs(c.slip) > 10 * RAD && c.v > 6) slide += DT; if (!isFinite(c.x + c.vx + c.r)) throw new Error('NaN ' + pid + ' ' + cid); } DR.bank(S); return { pid, cid, pts: S.total, best: S.best, clips: S.clipN, lost: S.lost, slide: slide / secs, resets: st.resets || 0 }; }
module.exports = { DR, run, move, FULL };
if (require.main !== module) return;

console.log('car        hold deg  km/h  | tap 0.3 s peak | 1.6 s of handbrake | swap s');
for (const c of DR.CARS) {
  const h = move(c.id, (t) => ({ steer: t < 0.5 ? 1 : 0, hb: t > 0.1 && t < 0.4 ? 1 : 0 }), 6), e = h.L[h.L.length - 1], tap = move(c.id, (t) => ({ steer: t < 0.45 ? 1 : 0, hb: t > 0.1 && t < 0.4 ? 1 : 0 }), 2), spin = move(c.id, (t) => ({ steer: 1, hb: t < 1.6 ? 1 : 0 }), 3);
  const sw = move(c.id, (t) => ({ steer: t < 0.5 ? 1 : t > 2.5 ? -1 : 0, hb: t > 0.1 && t < 0.4 ? 1 : 0 }), 6), z = sw.L.find((q) => q[0] > 2.5 && q[1] < -14);
  console.log(c.id.padEnd(10), e[1].toFixed(0).padStart(5), (e[2] * 3.6).toFixed(0).padStart(8), tap.peak.toFixed(0).padStart(12), spin.peak.toFixed(0).padStart(18), (z ? z[0] - 2.5 : NaN).toFixed(2).padStart(14));
  ok(e[1] > 18 && e[1] < 60, c.id + ' does not settle in a slide: ' + e[1].toFixed(0)); ok(tap.peak < 75, c.id + ' spins from a tap'); ok(spin.peak > 80, c.id + ' cannot be spun'); ok(z && z[0] - 2.5 < 2, c.id + ' is slow to swap sides');
}
const quick = process.argv[2] === 'quick', only = process.argv[2] && !quick ? process.argv[2].split(',') : DR.PLACES.map((p) => p.id);
console.log('\nplace car: points in 2 minutes, best chain, markers, share of the time sliding, resets  (then with every part)');
for (const p of only) for (const c of quick ? DR.CARS.filter((q) => /sprig|anvil/.test(q.id)) : DR.CARS) { const a = run(p, c.id, {}, 120), b = run(p, c.id, FULL, 120), f = (r) => [r.pts, r.best, r.clips, Math.round(r.slide * 100) + '%', r.resets].join(' '); console.log(p.padEnd(5), c.id.padEnd(9), f(a).padEnd(34), f(b)); ok(a.slide > 0.4, p + ' ' + c.id + ' hardly slides'); ok(a.resets < 4, p + ' ' + c.id + ' gets stuck ' + a.resets); }
{ const e = DR.envOf('dock'), a = DR.makeBot(e, 'x', 1, 60), b = DR.makeBot(e, 'x', 1, 60); ok(a.D.p[599] === b.D.p[599] && a.n === b.n, 'the same battle gives different bots'); }
for (const p of only) { const e = DR.envOf(p), B = DR.makeBots(e, 'gap', 5, 180), o = B.map(() => ({})); let n = 0; for (let t = 5; t < 179; t += 0.2) { B.forEach((b, i) => b.at(t, o[i])); for (let i = 0; i < 5; i++) for (let j = 0; j < i; j++) if (Math.hypot(o[i].x - o[j].x, o[i].z - o[j].z) < 1.9) n++; } ok(n < 5, p + ': bots drive through each other (' + n + ')'); }
console.log(fails.length ? '\nFAILED\n' + fails.join('\n') : '\nall good'); process.exit(fails.length ? 1 : 0);
