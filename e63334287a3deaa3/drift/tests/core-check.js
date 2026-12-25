/*
 * Slide Squad: checks the core in node, no browser needed.  node e63334287a3deaa3/drift/tests/core-check.js [quick]
 * A pilot that only has the on/off keys a player has drives every car on every place for a two-minute run, and a few
 * exact moves are timed on an empty pad. It fails if a car can't slide, link or be caught, if the pilot can't get round,
 * or if holding the handbrake far too long does not spin you (a spin has to be possible, and has to be your own fault).
 * At the end, a few things in a race: who is said to be home, what a race you didn't finish pays, that nothing counts for
 * you after the flag, and that the reset key in the opening seconds is never a head start.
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
// the race: who is said to be home, what a race pays, and what the reset key costs (race-check.js has the rest)
{ require(path.join(__dirname, '../js/race.js')); const NO = { steer: 0, thr: 0, brk: 0, hb: 0, key: true, help: 0.8, nitro: false }, LV = ['rookie', 'pro', 'ace'], all = DR.PLACES.map((p) => p.id);
  const race = (place, level, car, seed, auto) => DR.newRace({ place, level, car, up: {}, tune: {}, seed, name: 'Me', auto }), taken = (R) => R.bits.map((b) => b.join(' ')).join(', ');
  // you never leave the grid, so all five are said to come home before you
  all.forEach((p, k) => { const r = race(p, LV[k % 3], 'sprig', 7 + k), said = []; for (let n = 0; r.phase !== 'end' && n < 600 / DT; n++) { r.me.ghost = 9; r.step(NO); for (const e of r.ev) if (e.k === 'done') said.push(e); r.ev.length = 0; }
    const home = r.order.filter((e) => !e.me).map((e) => e.n), R = r.result({}); ok(r.phase === 'end' && said.length === 5, p + ': ' + said.length + ' of five rivals were said to be home');
    said.forEach((e, i) => ok(typeof e.who === 'string' && e.who === home[i] && e.pos === i + 1, p + ': said ' + e.who + ' came home ' + e.pos + ', it was ' + home[i]));
    ok(!r.me.done && taken(R) === 'Taking part 60' && R.cr === 60, p + ': a race not finished pays ' + taken(R)); });
  { const r = race('dock', 'rookie', 'sprig', 5, 'pro'); for (let n = 0; r.phase !== 'end' && n < 600 / DT; n++) { r.step(NO); r.ev.length = 0; } const R = r.result({}), n = R.bits.map((b) => b[0]); ok(r.me.done && n.includes('Finish') && !n.includes('Taking part'), 'a finished race pays ' + taken(R)); }
  // out of time a few metres from the line: the car rolls over it before the results open, and that is still not a finish
  for (const p of all) { const r = race(p, 'ace', 'sprig', 11), me = r.me, E = r.env, q = E.at(E.len - 3, 0, {}), full = r.laps * E.len; for (let n = 0; r.phase !== 'end' && n < 900 / DT; n++) { if (r.cars.every((e) => e.me || e.done)) { DR.place(me.c, q.x, q.z, q.h, E); me.s = E.len - 3; me.run = full - 3; me.n0 = r.laps - 1; me.g = 3; } me.ghost = 9; r.step(NO); r.ev.length = 0; }
    const slid = me.slid; for (let t = 0; t < 4; t += DT) { me.ghost = 9; r.step(NO); r.ev.length = 0; } const R = r.result({}); ok(me.run > full, p + ': the car never rolled over the line, so nothing was checked'); ok(R.time == null && R.pos === 6 && taken(R) === 'Taking part 60' && me.slid === slid, p + ': out of time, then over the line: ' + R.time + ' s, place ' + R.pos + ', pays ' + taken(R)); }
  // a knock after the flag is not yours: the car is no longer in your hands
  for (const p of all) { const r = race(p, 'rookie', 'sprig', 5, 'pro'), c = r.me.c; for (let n = 0; r.phase !== 'end' && n < 600 / DT; n++) { r.step(NO); r.ev.length = 0; } const was = r.me.knocks, h = c.h + 1.4; let hit = 0; r.me.ghost = 0;
    for (let t = 0; t < 2.5; t += DT) { if (!hit) { c.h = h; c.vx = Math.sin(h) * 16; c.vz = Math.cos(h) * 16; } r.step(NO); for (const e of r.ev) if (e.k === 'wall' && e.v > 5 || e.k === 'touch' && e.hard) hit++; r.ev.length = 0; } ok(hit > 0, p + ': nothing was hit after the flag, so nothing was checked'); ok(r.me.knocks === was, p + ': ' + (r.me.knocks - was) + ' knocks counted after the flag'); }
  // the reset key in the opening seconds against just driving off: same race, same driver, metres round the loop 4 s later. free: nobody touches anybody
  const go = (p, car, seed, T, free, revs) => { const r = race(p, 'ace', car, seed), st = {}, at = {}; let did = false; while (r.t < 10) { const on = r.phase === 'go', i = on ? DR.autopilot(r.me.c, r.env, st, { pace: 1.1 }) : Object.assign({}, NO); if (on || revs) i.thr = 1; i.nitro = false; if (free) for (const e of r.cars) e.ghost = 9; if (on && T != null && !did && r.t >= T - 1e-9) { did = true; r.reset(); } r.step(i); r.ev.length = 0; at[Math.round(r.t / DT)] = r.me.run; } return (t) => at[Math.round(t / DT)]; };
  let worst = [-1e9, '']; const gain = (p, car, seed, free, TT) => { for (const revs of [false, true]) { const base = go(p, car, seed, null, free, revs); for (const T of TT) { const d = go(p, car, seed, T, free, revs)(T + 4) - base(T + 4), w = [p, car, T + ' s', free ? 'alone' : 'in the pack', revs ? 'revved' : 'foot off'].join(' '); if (d > worst[0]) worst = [d, w]; ok(d < 0, 'reset is a head start of ' + d.toFixed(1) + ' m: ' + w); } } };
  for (const p of all) { for (const c of DR.CARS) gain(p, c.id, 31, true, [0, 0.5]); gain(p, 'sprig', 31, true, [0.1, 1, 2, 3, 4, 5, 5.9]); for (let s = 1; s < 5; s++) gain(p, 'sprig', s * 17, false, [0, 0.5, 3]); }
  console.log('\nreset in the opening seconds, at its best: ' + worst[0].toFixed(1) + ' m 4 s later (' + worst[1] + ')');
  // stuck later on, nose to the wall: the reset has you rolling again
  for (const p of all) { const r = race(p, 'pro', 'sprig', 9), st = {}; while (!(r.phase === 'go' && r.t > 25)) { const i = r.phase === 'go' ? DR.autopilot(r.me.c, r.env, st, {}) : NO; r.step(i); r.ev.length = 0; } const c = r.me.c, q = r.env.at(c.idx * r.env.ds, 0, {}); DR.place(c, q.x, q.z, q.h + 1.6, r.env); for (let t = 0; t < 4; t += DT) { r.step(Object.assign({}, NO, { thr: 1 })); r.ev.length = 0; }
    const was = r.me.run, v0 = c.v; r.reset(); for (let t = 0; t < 3; t += DT) { r.step(Object.assign(DR.autopilot(c, r.env, st, {}), { thr: 1, nitro: false })); r.ev.length = 0; } ok(c.v > 5 && r.me.run > was + 15, p + ': still stuck after a reset, ' + c.v.toFixed(1) + ' m/s and ' + (r.me.run - was).toFixed(0) + ' m on (was ' + v0.toFixed(1) + ')'); }
}
console.log(fails.length ? '\nFAILED\n' + fails.join('\n') : '\nall good'); process.exit(fails.length ? 1 : 0);
