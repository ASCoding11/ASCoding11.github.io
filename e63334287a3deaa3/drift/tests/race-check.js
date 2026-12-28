/* Slide Squad: the race check.  node e63334287a3deaa3/drift/tests/race-check.js [--part=A,R,S] [--full] [--place=ring] [--quiet]
 *
 * Written by the quality lead from the brief, plan-quality.md and the contract for js/race.js, not from the race code.
 * Every number it compares against was measured on the version before this change, and every limit was fixed before the
 * new version was looked at. Don't loosen a limit here to get a change through: ask the owner.
 *
 *   A  the cars are quicker and slides are as before: the game's own pilot against the old figures (about 25 s)
 *   R  the race: every place and strength finishes, times, same seed same race, nobody stuck or lost, nobody helped
 *      for being behind, strengths in order, boost, result and credits, a stopped player, a wrong-way player, a beginner,
 *      a rival stopped nose to tail behind a parked car, rivals racing as a pack
 *   S  saving: raceClean repairs junk, raceSave keeps records, old saves come through clean() exactly as they did
 *
 * --full runs three seeds a place and ten-race series (several minutes). Node only; nothing here touches a browser or a database.
 * Ends with "all good" and exit code 0, or the list of what failed and exit code 1. */
'use strict';
const fs = require('fs'), path = require('path'), JS = path.join(__dirname, '..', 'js');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : d; }, has = (k) => process.argv.includes('--' + k);
const PARTS = arg('part', 'A,R,S,C').toUpperCase().split(','), FULL = has('full'), QUIET = has('quiet'), ONLY = arg('place', '');
const DR = require(path.join(JS, 'core.js')); require(path.join(JS, 'places.js'));
const haveRace = fs.existsSync(path.join(JS, 'race.js')); if (haveRace) require(path.join(JS, 'race.js'));
const { DT, RAD } = DR, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), wrap = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
const PL = ['lot', 'dock', 'ring', 'pass', 'city', 'lake'].filter((p) => !ONLY || p === ONLY), LV = ['rookie', 'pro', 'ace'];
const fails = []; let oks = 0;
const say = (...a) => { if (!QUIET) console.log(...a); };
function check(id, ok, text) { if (ok) { oks++; say('  ok   ' + id + '  ' + text); } else { fails.push(id + '  ' + text); console.log('  FAIL ' + id + '  ' + text); } return ok; }
const mean = (a) => a.reduce((x, y) => x + y, 0) / (a.length || 1), med = (a) => { const s = a.slice().sort((x, y) => x - y); return s.length ? (s[Math.floor((s.length - 1) / 2)] + s[Math.ceil((s.length - 1) / 2)]) / 2 : NaN; };
const f1 = (x) => (x == null || !isFinite(x) ? String(x) : x.toFixed(1)), pc = (x) => (x * 100).toFixed(1) + '%';
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
function yard() { const t = process.hrtime.bigint(); let s = 0; for (let i = 0; i < 3e6; i++) s += Math.sqrt(i) * Math.sin(i); return Number(process.hrtime.bigint() - t) / 1e6; } // how busy the machine is: about 115 ms when idle

/* ---------- what the version before did (plan-quality.md, section 1) ---------- */
const OLD = {
  kmh: { lot: { sprig: 56.64, quillon: 62.86, anvil: 60.07 }, dock: { sprig: 55.67, quillon: 60.51, anvil: 56.77 }, ring: { sprig: 62.68, quillon: 68.01, anvil: 67.11 }, pass: { sprig: 51.35, quillon: 61.06, anvil: 57.26 }, city: { sprig: 46.57, quillon: 51.02, anvil: 47.3 }, lake: { sprig: 40.25, quillon: 47.25, anvil: 42.31 } },
  pts: { lot: [75038, 6003], dock: [81387, 6511], ring: [71234, 5699], pass: [38742, 8671], city: [57162, 7896], lake: [56731, 10126] }, all: [60213, 66551],
  lost: { lot: 0.15, dock: 0.28, ring: 0.46, pass: 3.72, city: 0.80, lake: 1.20 }, resets: { lot: 2, dock: 2, ring: 2, pass: 10, city: 2, lake: 7 },
  cars: [['sprig', 0], ['biscuit', 5000], ['deckhand', 9000], ['juniper', 14000], ['ledger', 20000], ['parcel', 26000], ['bramble', 34000], ['anvil', 48000], ['nightjar', 68000], ['quillon', 95000]],
  parts: ['eng', 'tur', 'tyr', 'ang', 'wgt'],
  places: [['lot', 415.6, [6000, 22000, 55000]], ['dock', 905.6, [8000, 28000, 65000]], ['ring', 1027.2, [8000, 28000, 65000]], ['pass', 1114.7, [7000, 25000, 60000]], ['city', 1023.9, [8000, 28000, 65000]], ['lake', 951.3, [6000, 20000, 50000]]]
};
// The old version's pilot, frozen, so the same driver can be put in the new cars.
function pilot0(c, env, st, o) {
    o = Object.assign({ pace: 1, ang: 1 }, o); const v = c.v, ds = env.ds, N = env.n, i = c.idx, inp = { steer: 0, thr: 1, brk: 0, hb: 0, key: true, help: o.help == null ? 0.8 : o.help };
    const look = clamp(6 + v * 0.62, 8, 26), q = env.at((i * ds + look), 0), course = v > 2 ? Math.atan2(c.vx, c.vz) : c.h, to = Math.atan2(q.x - c.x, q.z - c.z), e = wrap(to - course);
    let vt = 60; for (let d = 0; d < 60; d += 4) { const k = Math.abs(env.K[(i + Math.round(d / ds)) % N]), vc = Math.sqrt(8.6 * env.mu * o.pace / Math.max(k, 0.004)); vt = Math.min(vt, Math.sqrt(vc * vc + 2 * 5.0 * env.mu * d)); }
    const kA = env.K[(i + Math.round((v * 0.75 + 3) / ds)) % N], sl = c.slip, sliding = Math.abs(sl) > 11 * RAD;
    st.t = (st.t || 0) + DT; if (st.hb > 0) st.hb -= DT;
    if (sliding) { const d = sl > 0 ? 1 : -1, w = e * d; inp.steer = w > 0.10 ? d : w < -0.06 ? -d : 0; if (Math.abs(sl) > 48 * RAD && w < 0.3) inp.steer = 0; if (v > vt * 1.12) inp.thr = 0; }
    else { inp.steer = e > 0.05 ? 1 : e < -0.05 ? -1 : 0; if (v > vt * 1.06) { inp.thr = 0; inp.brk = v > vt * 1.2 ? 1 : 0; } if (Math.abs(kA) > 0.011 && v > 8 && !(st.hb > -0.6)) { st.hb = 0.32; st.d = Math.sign(kA); } }
    if (st.hb > 0) { inp.hb = 1; inp.steer = st.d; } else if (st.hb == null) st.hb = -1; if (st.hb <= 0) st.hb = Math.max(st.hb - DT, -2);
    if (v < 1.5) { st.stuck = (st.stuck || 0) + DT; } else st.stuck = 0; if (st.stuck > 1.6) { st.stuck = 0; const s = env.at(i * ds, 0); DR.place(c, s.x, s.z, s.h, env); st.resets = (st.resets || 0) + 1; }
    return inp;
}

/* ---------- A. quicker cars, the same slides ---------- */
function partA() {
  say('\nA. Quicker cars, the same slides (the pilot, 120 s, 24 starts round each loop, three cars)');
  const N = 24, CARS = ['sprig', 'quillon', 'anvil'];
  function run(pid, cid, seed, drive) {
    const env = DR.envOf(pid), c = DR.newCar(DR.spec(cid, {}, {})), S = DR.newScore(), st = {}, q = seed ? env.at((env.def.start || 0) + seed * env.len / N, ((seed * 7) % 5 - 2) * 0.6) : env.start(0); DR.place(c, q.x, q.z, q.h, env);
    let sum = 0, n = 0, lose = 0, keys = true;
    for (let t = 0; t < 120; t += DT) {
      const inp = drive(c, env, st, {}); if (inp.nitro) inp.nitro = false; // boost is never used here
      if (![-1, 0, 1].includes(inp.steer) || ![0, 1].includes(inp.thr) || ![0, 1].includes(inp.brk) || ![0, 1].includes(inp.hb) || inp.key !== true) keys = false;
      DR.step(c, inp, env, DT); DR.score(S, c, DT, { env }); for (const e of S.ev) if (e.k === 'lose') lose++; S.ev.length = 0; sum += c.v; n++; if (!isFinite(c.x + c.vx + c.r)) throw new Error('not a number on ' + pid);
    }
    DR.bank(S); return { pts: S.total, lose, avg: sum / n * 3.6, resets: st.resets || 0, keys };
  }
  const all = []; let keysOk = true;
  for (const p of PL) {
    const gains = [], pts = [], lose = []; let resets = 0;
    for (const cid of CARS) { const R = []; for (let s = 0; s < N; s++) R.push(run(p, cid, s, DR.autopilot)); gains.push(mean(R.map((r) => r.avg)) / OLD.kmh[p][cid] - 1); for (const r of R) { pts.push(r.pts); all.push(r.pts); lose.push(r.lose); resets += r.resets; if (!r.keys) keysOk = false; } }
    const g = mean(gains), P = mean(pts), L = mean(lose), [m, d] = OLD.pts[p];
    check('A1 ' + p, g >= 0.11 && g <= 0.19, 'average speed up ' + pc(g) + ' (limit 11% to 19%)');
    check('A2 ' + p, gains.every((x) => x >= 0.08 && x <= 0.22), 'each car: ' + CARS.map((c, i) => c + ' ' + pc(gains[i])).join(', ') + ' (limit 8% to 22%)');
    const R0 = []; for (let s = 0; s < N; s++) R0.push(run(p, 'sprig', s, pilot0)); const g0 = mean(R0.map((r) => r.avg)) / OLD.kmh[p].sprig - 1;
    check('A4 ' + p, g0 >= 0.06, 'the old pilot in the new first car is ' + pc(g0) + ' quicker (at least 6%)');
    check('A6 ' + p, Math.abs(P - m) <= d, 'points a run ' + Math.round(P) + ' (old ' + m + ', allowed ' + (m - d) + ' to ' + (m + d) + ')');
    check('A8 ' + p, L <= OLD.lost[p], 'slides lost a run ' + L.toFixed(2) + ' (at most ' + OLD.lost[p].toFixed(2) + ')');
    check('A9 ' + p, resets <= OLD.resets[p], 'stuck resets in 72 runs: ' + resets + ' (at most ' + OLD.resets[p] + ')');
  }
  check('A3', keysOk, 'the pilot drives with keys only');
  if (!ONLY) check('A7', mean(all) >= OLD.all[0] && mean(all) <= OLD.all[1], 'points a run over all places ' + Math.round(mean(all)) + ' (allowed ' + OLD.all[0] + ' to ' + OLD.all[1] + ')');
  // A5: the slide limits and moves of core-check as they were before the change, kept here in case that file is edited
  const pad = { mu: 1, open: true, clips: [], pts: 1, hit: () => false, ground: (c) => { c.y = 0; c.mu = 1; c.off = false; c.grade = 0; }, nearest: () => 0 };
  function move(id, f, secs) { const c = DR.newCar(DR.spec(id, {}, {})); DR.place(c, 0, 0, 0, pad); c.vz = 19; c.w = c.vz / c.sp.rw; c.gear = 2; const L = []; for (let t = 0; t < secs; t += DT) { DR.step(c, Object.assign({ steer: 0, thr: 1, brk: 0, hb: 0, key: true, help: 0.8 }, f(t, c)), pad, DT); L.push([t, c.slip / RAD, c.v]); } return { L, peak: Math.max(...L.map((q) => Math.abs(q[1]))) }; }
  const bad = [], seen = { hold: [], tap: [], spin: [], swap: [] };
  for (const c of DR.CARS) {
    const h = move(c.id, (t) => ({ steer: t < 0.5 ? 1 : 0, hb: t > 0.1 && t < 0.4 ? 1 : 0 }), 6), e = h.L[h.L.length - 1], tap = move(c.id, (t) => ({ steer: t < 0.45 ? 1 : 0, hb: t > 0.1 && t < 0.4 ? 1 : 0 }), 2), spin = move(c.id, (t) => ({ steer: 1, hb: t < 1.6 ? 1 : 0 }), 3);
    const sw = move(c.id, (t) => ({ steer: t < 0.5 ? 1 : t > 2.5 ? -1 : 0, hb: t > 0.1 && t < 0.4 ? 1 : 0 }), 6), z = sw.L.find((q) => q[0] > 2.5 && q[1] < -14), swap = z ? z[0] - 2.5 : 99;
    seen.hold.push(e[1]); seen.tap.push(tap.peak); seen.spin.push(spin.peak); seen.swap.push(swap);
    if (!(e[1] > 18 && e[1] < 60)) bad.push(c.id + ' holds ' + f1(e[1])); if (!(tap.peak < 75)) bad.push(c.id + ' spins from a tap'); if (!(spin.peak > 80)) bad.push(c.id + ' cannot be spun'); if (!(swap < 2)) bad.push(c.id + ' swaps in ' + f1(swap) + ' s');
  }
  const rg = (a) => f1(Math.min(...a)) + ' to ' + f1(Math.max(...a));
  check('A5', !bad.length, 'slides as before: held ' + rg(seen.hold) + ' degrees (18 to 60), tap ' + rg(seen.tap) + ' (under 75), long handbrake ' + rg(seen.spin) + ' (over 80), swap ' + rg(seen.swap) + ' s (under 2)' + (bad.length ? ': ' + bad.join('; ') : ''));
}

/* ---------- R. the race ---------- */
const NONE = () => ({ steer: 0, thr: 0, brk: 0, hb: 0, key: true, help: 0.8, nitro: false });
// A beginner: follows the middle of the road, slow in the bends but brakes too late for them, lifts right off when the car
// slides, thinks five times a second, never uses the boost or the handbrake, presses R when stuck. dir -1 drives the wrong way.
function novice(r, st, dir) {
  const e = r.me, c = e.c, E = r.env, ds = E.ds, N = E.n, i = c.idx; st.t = (st.t || 0) + DT; st.inp = st.inp || NONE();
  if (e.stuck && !st.noReset && !(st.rs > 0)) { r.reset(); st.rs = 1.5; st.resets = (st.resets || 0) + 1; } if (st.rs > 0) st.rs -= DT;
  if (st.t < (st.next || 0)) return st.inp; st.next = st.t + 0.2;
  const v = c.v, look = clamp(7 + v * 0.8, 9, 30), q = E.at(i * ds + (dir || 1) * look, 0), err = wrap(Math.atan2(q.x - c.x, q.z - c.z) - c.h), inp = NONE();
  inp.steer = err > 0.05 ? 1 : err < -0.05 ? -1 : 0;
  let vt = 70; for (let d = 0; d < 80; d += 5) { const k = Math.abs(E.K[(((i + (dir || 1) * Math.round(d / ds)) % N) + N) % N]), vc = Math.sqrt(7.0 * E.mu / Math.max(k, 0.004)); vt = Math.min(vt, Math.sqrt(vc * vc + 2 * 9 * E.mu * d)); }
  if (Math.abs(err) > 1.2) vt = Math.min(vt, 7);                    // turning round
  inp.thr = v < vt ? 1 : 0; inp.brk = v > vt * 1.15 ? 1 : 0; if (Math.abs(c.slip) > 15 * RAD && v > 8) { inp.thr = 0; }
  return (st.inp = inp);
}
// Turn the car round in the road, three-point if it has to: forwards on full lock, and when it stops against something, back on the other lock.
function turnTo(r, st, dir) {
  const c = r.me.c, E = r.env, i = c.idx % E.n, err = wrap(Math.atan2(E.TX[i] * dir, E.TZ[i] * dir) - c.h), inp = NONE(); st.k = st.k || { rev: 0, slow: 0 };
  if (Math.abs(err) < 0.6) { st.k.rev = 0; st.k.slow = 0; return null; }
  const sg = err > 0 ? 1 : -1;
  if (st.k.rev > 0) { st.k.rev -= DT; inp.brk = 1; inp.steer = -sg; return inp; }
  inp.steer = sg; inp.thr = c.v < 5 ? 0.7 : 0; st.k.slow += c.v < 0.6 ? 4 * DT : DT; if (st.k.slow > 3.2) { st.k.rev = 1.6; st.k.slow = 0; }   // stopped against something for 0.8 s, or 3.2 s sliding along a wall: back up
  return inp;
}
// where a car is against the road: metres along from the line (signed, half a lap either way), and metres off the middle
function along(E, c) { const s = c.idx * E.ds - E.s0; return ((s + E.len * 1.5) % E.len) - E.len / 2; }
function offRoad(E, c) { const i = c.idx % E.n, l = (c.x - E.X[i]) * -E.TZ[i] + (c.z - E.Z[i]) * E.TX[i], lim = Math.max(E.VL ? E.VL[i] : E.W[i], E.VR ? E.VR[i] : E.W[i], E.W[i]); return Math.abs(l) - lim; }

/* One race, watched every step. o: options for DR.newRace; drive(r, st): the player's keys, or nothing for hands off.
 * until: 'end' (you over the line, then on until every rival is too), 'rivals' (all five rivals over the line; for a player who never finishes) */
function race(o, drive, until, maxT) {
  const t0 = process.hrtime.bigint(); let stepNs = 0n, steps = 0;
  const r = DR.newRace(Object.assign({ car: 'sprig', up: {}, tune: {}, name: 'You' }, o)), E = r.env, st = {}, W = { r, o, bad: [], ev: [], laps: r.cars.map(() => []), far: r.cars.map(() => []), phases: [r.phase], lit: [], topV: 0, mistakes: 0, swaps: 0, fills: 0, burns: 0, longBurn: 0, wrongT: 0, minGap: 99, hits: 0, pile: 0 };
  const bad = (m) => { if (W.bad.length < 12 && !W.bad.includes(m)) W.bad.push(m); };
  if (!(Array.isArray(r.cars) && r.cars.length === 6)) { bad('r.cars is not six cars'); return W; }
  if (r.me !== r.cars[0] || !r.me.me) bad('r.me is not r.cars[0]');
  const cars = r.cars.slice(), n = cars.length, prev = cars.map((e) => ({ nitro: 0, on: false, lap: e.lap, v: 0, still: 0, burn: 0, close: 0, done: false, h: e.c.h, pos: e.pos, q: 0, qt: 0 })), near = new Float32Array(36);
  let t = 0, endT = null, lastOrder = '';
  const lim = maxT || 420;
  while (t < lim) {
    const rs0 = st.resets || 0, inp = drive ? drive(r, st) : NONE(), justReset = (st.resets || 0) !== rs0, a = process.hrtime.bigint(); r.step(inp); stepNs += process.hrtime.bigint() - a; steps++; t += DT;
    if (r.phase !== W.phases[W.phases.length - 1]) W.phases.push(r.phase);
    if (r.lit !== W.lit[W.lit.length - 1]) W.lit.push(r.lit);
    for (const e of r.ev) W.ev.push(Object.assign({ at: +r.t.toFixed(3), ph: r.phase }, e)); r.ev.length = 0;
    if (r.cars.length !== 6 || r.cars.some((e, i) => e !== cars[i])) bad('r.cars changed during the race');
    const go = r.phase === 'go' || r.phase === 'end';
    if (!go && r.t !== 0) bad('r.t is ' + r.t + ' before the lights go out');
    for (let i = 0; i < n; i++) {
      const e = cars[i], c = e.c, p = prev[i];
      if (!isFinite(c.x + c.z + c.y + c.h + c.vx + c.vz + c.v)) { bad(e.n + ' has a number that is not a number at ' + f1(r.t) + ' s'); return W; }
      if (!go) { if (Math.hypot(c.vx, c.vz) > 0.3) bad(e.n + ' moves before the lights go out'); if (e.nitro !== 0 || e.on) bad(e.n + ' has boost before the start'); }
      // boost
      if (!(e.nitro >= 0 && e.nitro <= 1.000001)) bad(e.n + ' boost bar reads ' + e.nitro);
      if (e.on) { if (!p.on && p.nitro < DR.RACE.min - 1e-6) bad(e.n + ' boost started with ' + p.nitro.toFixed(3) + ' in the bar (least is ' + DR.RACE.min + ')'); if (e.nitro > p.nitro + 1e-9 && !(e.me && e.nitro - p.nitro <= (DR.RACE.pass || 0) + 1e-6)) bad(e.n + ' boost bar rises while burning'); /* the prize for a clean pass may land during a burn */ p.burn += DT; if (!p.on) W.burns++; W.longBurn = Math.max(W.longBurn, p.burn); } else p.burn = 0;
      if (e.nitro > p.nitro + 1e-9) { if (p.v < 0.5 && c.v < 0.5) { e._sf = (e._sf || 0) + e.nitro - p.nitro; if (e._sf > 0.01 && !e._sfb) { e._sfb = 1; bad(e.n + ' boost bar fills while standing still (over 1% of the bar, at ' + f1(r.t) + ' s)'); } } if (p.nitro === 0) W.fills++; }
      if (!e.on && e.nitro < p.nitro - 1e-9 && !p.on) bad(e.n + ' boost bar drops without burning');
      p.nitro = e.nitro; p.on = !!e.on;
      // laps
      if (e.lap < p.lap) bad(e.n + ' lap count went down'); if (e.lap > r.laps || e.lap < 1) bad(e.n + ' lap reads ' + e.lap + ' of ' + r.laps);
      if (e.lap > p.lap || (e.done && !p.done)) { if (e.last > 0) W.laps[i].push(e.last); else bad(e.n + ' finished a lap with no lap time'); }
      if (p.done && !e.done) bad(e.n + ' was over the line and then was not');
      p.lap = e.lap; p.done = !!e.done;
      // stuck, lost, thrown
      if (go && !e.done) {
        if (c.v > W.topV && i === 0) W.topV = c.v;
        if (c.v - p.v > 6 && i > 0 && p.v < 1.5) { W.backs = (W.backs || 0) + 1; e._b = (e._b || 0) + 1; if (e._b === 4) bad(e.n + ' was put back on the road 4 times in one race'); }   /* a stuck rival is put back rolling: counted, more than 3 for one car is a fault */
        else if (c.v - p.v > 6 && !(i === 0 && justReset)) bad(e.n + ' gained ' + f1((c.v - p.v) * 3.6) + ' km/h in one step at ' + f1(r.t) + ' s');
        if (i > 0) { const m = c.off || Math.abs(c.slip) > 1.2 && c.v > 5 || c.hitV > 2; if (m && r.t - (p.mt || -9) > 3) W.mistakes++; if (m) p.mt = r.t; }
        if (i > 0 || o.auto) { p.still = c.v < 1 && r.t > 4 ? p.still + DT : 0; if (p.still > 5) { bad(e.n + ' sat still for 5 s at ' + f1(r.t) + ' s'); p.still = -999; } if (e.wrong) W.wrongT += DT; }
        if ((steps + i * 7) % 30 === 0 && !(i === 0 && !o.auto)) { const off = offRoad(E, c); if (off > 3.5) bad(e.n + ' is ' + f1(off) + ' m outside the road at ' + f1(r.t) + ' s'); if (Math.abs(c.roll) > 1.2 || Math.abs(c.pitch) > 1.2) bad(e.n + ' is on its side or roof at ' + f1(r.t) + ' s'); }
      }
      if (go && !e.done) { const d = along(E, c), q = d > E.len * 0.25 ? 1 : d < -E.len * 0.25 ? 2 : 0;       // the half of the lap furthest from the line: in at a quarter, out at three quarters
        if (q === 1 && p.q === 0) p.qt = r.t; if (q === 2 && p.q === 1 && p.qt > 0) { if (e.lap > 1) W.far[i].push(r.t - p.qt); p.qt = 0; } if (q === 0 && p.q === 1) p.qt = 0; p.q = q; }
      p.v = c.v;
    }
    // car against car: nobody inside another, nobody stuck together
    if (go && steps % 4 === 0) for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const a = cars[i].c, b = cars[j].c, d = Math.hypot(a.x - b.x, a.z - b.z), k = i * 6 + j; if (d < W.minGap) W.minGap = d;
      if (d < 1.0) bad(cars[i].n + ' and ' + cars[j].n + ' are in the same spot (' + d.toFixed(2) + ' m apart) at ' + f1(r.t) + ' s');
      if (d < 2.6 && (a.v > 2 || b.v > 2)) { if (near[k] === 0) W.hits++; near[k] += DT * 4; if (near[k] > 6 && near[k] < 6 + DT * 5 && Math.abs(a.v - b.v) < 0.5 && (!cars[i].done && !cars[j].done)) W.pile++; } else near[k] = 0;
    }
    // the order
    if (steps % 60 === 0) {
      if (r.order.length !== 6 || new Set(r.order).size !== 6) bad('r.order is not the six cars');
      r.order.forEach((e, k) => { if (e.pos !== k + 1) bad(e.n + ' says place ' + e.pos + ' but is ' + (k + 1) + ' in r.order'); });
      const s = r.order.slice().filter((e) => e !== r.me).map((e) => e.i).join(''); if (go && lastOrder && s !== lastOrder) W.swaps++; lastOrder = s;
    }
    const rivalsDone = cars.every((e, i) => i === 0 || e.done);
    if (r.phase === 'end' && endT == null) { endT = t; W.result = r.result(); W.meAtEnd = { pos: r.me.pos, time: r.me.time, x: r.me.c.x, z: r.me.c.z }; }
    if (st.stop) break;
    if (until === 'rivals' ? rivalsDone : endT != null && (rivalsDone || t - endT > 90)) break;
  }
  W.t = r.t; W.ended = endT != null; W.allDone = cars.every((e) => e.done); W.msFrame = Number(stepNs) / 1e6 / steps * 2; W.wall = Number(process.hrtime.bigint() - t0) / 1e9;
  W.times = cars.map((e) => e.time); W.final = cars.map((e) => [e.n, e.id, e.pos, e.time, e.best, +e.c.x.toFixed(4), +e.c.z.toFixed(4), e.lap]); W.resets = st.resets || 0;
  return W;
}
const rivalFar = (W) => { const a = []; W.far.forEach((L, i) => { if (i > 0) a.push(...L); }); return a; };
const rivalLaps = (W) => { const a = []; W.laps.forEach((L, i) => { if (i > 0) a.push(...L.slice(1)); }); return a; };

function partR() {
  say('\nR. The race');
  if (!check('R0', haveRace && typeof DR.newRace === 'function', 'js/race.js is there and gives DR.newRace')) return;
  check('R0 constants', DR.RACE && Array.isArray(DR.RACE.levels) && same(DR.RACE.levels.map((l) => l.id), LV) && DR.RACE.min > 0 && DR.RACE.min < 1 && DR.RACE.secs > 0 && Array.isArray(DR.RACE.pay) && DR.RACE.pay.length === 6 && DR.RACE.pay.every((p, i, a) => p > 0 && (!i || p <= a[i - 1])), 'DR.RACE has three strengths, the boost numbers and six prizes that fall with place');
  const y0 = yard(), ms = [], lapMed = { rookie: [], pro: [], ace: [] }, slips = { rookie: 0, pro: 0, ace: 0 }, swaps = { rookie: 0, pro: 0, ace: 0 }, fills = { rookie: 0, pro: 0, ace: 0 }, burns = { rookie: 0, pro: 0, ace: 0 };
  const notes = []; let aceVsRookie = 0, aceVsRookieN = 0, aceVsAce = 0, aceVsAceN = 0, novTop = {}, wallT = 0, races = 0;
  const seeds = FULL ? [11, 12, 13, 14, 15, 16] : [11, 12, 13], seeds7 = FULL ? [11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30] : [11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22], far3 = [], far19 = [];
  for (const p of PL) {
    const E = DR.raceOf(p), D = DR.envOf(p), tag = (s) => s + ' ' + p; let bads = [], keep = {}; const farLead = [], farStop = [], farAmong = [];
    // R3, R4: the circuit
    {
      const g = [], a0 = E.at(0, 0), a1 = E.at(E.len, 0); if (Math.hypot(a0.x - a1.x, a0.z - a1.z) > 0.5) g.push('does not close');
      if (E.fence) { let worst = 99, at = ''; for (let i = 0; i < E.n; i++) for (let j = i + 1; j < E.n; j++) { const sep = Math.min(j - i, E.n - (j - i)) * E.ds, need = E.W[i] + E.W[j]; if (sep < need * 4) continue; const d = Math.hypot(E.X[i] - E.X[j], E.Z[i] - E.Z[j]) - need; if (d < worst) { worst = d; at = Math.round(i * E.ds) + ' m and ' + Math.round(j * E.ds) + ' m'; } } if (worst < 0) g.push('the road overlaps itself by ' + f1(-worst) + ' m at ' + at); }
      else if (Math.abs(E.len - D.len) > 0.5 || E.n !== D.n) g.push('the road is not the place\'s own road');
      if (!(E.gates && E.gates.length === 4 && E.gates.every((q, k) => q.n === k && Math.abs((((q.s - E.s0 - E.len * k / 4) % E.len) + E.len * 1.5) % E.len - E.len / 2) < 1))) g.push('four gates a quarter of a lap apart are missing');
      if (!(E.grid && E.grid.length === 6 && E.grid.every((q) => isFinite(q.x + q.z + q.h)))) g.push('six grid boxes are missing');
      if (!(E.laps >= 2 && E.laps <= 8)) g.push('laps reads ' + E.laps);
      check(tag('R3'), !g.length, 'circuit ' + Math.round(E.len) + ' m, ' + E.laps + ' laps, ' + (E.fence ? 'fenced, never overlaps itself' : 'on the place\'s road') + (g.length ? ': ' + g.join('; ') : ''));
      check(tag('R18'), Math.abs(D.len - OLD.places.find((q) => q[0] === p)[1]) < 0.2, 'the drift loop is the length it was (' + f1(D.len) + ' m)');
    }
    const one = (name, o, drive, until, maxT) => { const W = race(Object.assign({ place: p }, o), drive, until, maxT); races++; wallT += W.wall; ms.push(W.msFrame); for (const b of W.bad) bads.push(name + ': ' + b); return W; };
    // the three strengths, a rival's brain in the player's car too
    for (const seed of seeds7) for (const lv of LV) {
      if (!seeds.includes(seed)) { if (lv === 'rookie') farLead.push(...rivalFar(one('lead ' + seed, { level: lv, auto: 'ace', seed }))); continue; }
      const auto = lv === 'rookie' ? 'ace' : lv, W = one(lv + ' ' + seed, { level: lv, auto, seed }); if (seed === seeds[0]) keep[lv] = W; if (lv === 'rookie') farLead.push(...rivalFar(W));
      const res = W.result, id = tag('R1 ' + lv + ' ' + seed);
      if (!check(id, W.ended && W.allDone && res, 'finishes with all six over the line' + (W.ended ? '' : ' (the player never finished in ' + f1(W.t) + ' s)') + (W.allDone ? '' : ' (not every rival finished)'))) continue;
      const win = Math.min(...W.times.filter((x) => x > 0));
      check(tag('R2 ' + lv + ' ' + seed), win >= 120 && win <= 180, 'the winner takes ' + f1(win) + ' s (120 to 180)');
      // lights and events
      const ev = W.ev, lights = ev.filter((x) => x.k === 'light').map((x) => x.n), laps = ev.filter((x) => x.k === 'lap').map((x) => x.n), fin = ev.filter((x) => x.k === 'finish'), g = [];
      if (!same(W.phases, ['grid', 'lights', 'go', 'end'])) g.push('phases ran ' + W.phases.join(' > '));
      if (!same(lights, [1, 2, 3, 4, 5])) g.push('lamps came on as ' + lights.join(','));
      if (!same(W.lit.filter((x, i, a) => x !== a[i - 1]), [0, 1, 2, 3, 4, 5, 0])) g.push('r.lit ran ' + W.lit.join(','));
      if (ev.filter((x) => x.k === 'go').length !== 1) g.push('"go" was not sent once');
      if (!(laps.length >= r_laps(W) - 1 && laps.every((x, i) => x === i + 1))) g.push('lap events were ' + laps.join(','));
      if (ev.filter((x) => x.k === 'last').length !== 1) g.push('"last lap" was not sent once');
      if (!(fin.length === 1 && fin[0].pos === res.pos && Math.abs(fin[0].t - res.time) < 0.02)) g.push('the finish event does not match the result');
      if (ev.some((x) => (x.k === 'up' || x.k === 'down') && x.ph !== 'go')) g.push('place changes sent outside the race');
      // the result
      const O = res.order || [], L = res.laps || [];
      if (res.place !== p || res.level !== lv) g.push('result names ' + res.place + ' ' + res.level);
      if (!(O.length === 6 && O.every((x, k) => x.pos === k + 1) && O.filter((x) => x.me).length === 1 && O[res.pos - 1] && O[res.pos - 1].me)) g.push('the order in the result is not six cars with you at your place');
      if (O.some((x, k) => !(x.time > 0) || (k && x.time < O[k - 1].time - 1e-6))) g.push('times in the result do not rise with place');
      if (O.some((x) => !x.est && x.time > res.time + 0.02 && !x.me)) g.push('a car behind you has a finish time but you ended the race first, and it is not marked as worked out');
      if (res.pos !== W.meAtEnd.pos || Math.abs(res.time - W.meAtEnd.time) > 0.02) g.push('result place or time differs from the car\'s');
      if (!(L.length === r_laps(W) && Math.abs(L.reduce((x, y) => x + y, 0) - res.time) < 0.1 && Math.abs(Math.min(...L) - res.best) < 0.011)) g.push('lap times ' + L.map(f1).join(' ') + ' do not add up to ' + f1(res.time) + ' or best is not the least');
      if (!(Array.isArray(res.bits) && res.bits.every((b) => typeof b[0] === 'string' && b[0] && Number.isInteger(b[1])) && res.cr === res.bits.reduce((x, b) => x + b[1], 0) && res.cr >= 0)) g.push('credits ' + res.cr + ' are not the sum of the lines ' + JSON.stringify(res.bits));
      if (res.pos === 1 && res.cr < DR.RACE.pay[0] * 0.5) g.push('a win pays ' + res.cr);
      check(tag('R1b ' + lv + ' ' + seed), !g.length, 'lights, laps, result and credits add up: place ' + res.pos + ', ' + f1(res.time) + ' s, ' + res.cr + ' credits' + (g.length ? ': ' + g.join('; ') : ''));
      const RL = rivalLaps(W); lapMed[lv].push(med(RL) / (E.len / 100));
      slips[lv] += W.mistakes; swaps[lv] += W.swaps; fills[lv] += W.fills; burns[lv] += W.burns;
      check(tag('R16 ' + lv + ' ' + seed), W.fills > 0 && W.burns > 0 && W.longBurn <= DR.RACE.secs + 0.06, 'boost fills (' + W.fills + ' times) and burns (' + W.burns + ' times, longest ' + W.longBurn.toFixed(2) + ' s, a full bar is ' + DR.RACE.secs + ')');
      check(tag('R15 ' + lv + ' ' + seed), W.laps.every((Lp) => Lp.every((x) => x > 0.6 * Math.min(...RL))), 'no lap shorter than 60% of the best rival lap');
      if (lv === 'rookie') { aceVsRookieN++; if (res.pos === 1) aceVsRookie++; }
      if (lv === 'ace') { aceVsAceN++; if (res.pos === 1) aceVsAce++; const kmh = E.len / res.best * 3.6, dry = D.mu >= 0.98; if (!dry) check(tag('R5 ' + seed), true, 'Ace in the first car: best lap ' + f1(kmh) + ' km/h, top ' + f1(W.topV * 3.6) + ' (not dry: no limit)'); else if (seed === seeds[0]) { /* director, 25 Dec: the 75 is an average, so it is judged on the mean of the best lap over 24 seeds of its own, with a floor of 72 for the worst race; both fixed before they were run */
        const L = [kmh], top = [W.topV * 3.6]; for (let sd = 301; sd <= 324; sd++) { const V = one('R5 ' + sd, { level: 'ace', auto: 'ace', seed: sd }, null, 'end', 330); L.push(E.len / V.result.best * 3.6); top.push(V.topV * 3.6); }
        check(tag('R5'), mean(L) >= 75 && Math.min(...L) >= 72 && mean(top) >= 120, 'Ace in the first car over ' + L.length + ' races: best lap ' + f1(mean(L)) + ' km/h on average, worst race ' + f1(Math.min(...L)) + ', ' + L.filter((x) => x < 75).length + ' under 75; top speed ' + f1(mean(top)) + ' (dry: average at least 75, no race under 72, top 120)'); } }
    }
    // R6: the same seed again, after other races
    if (keep.rookie && keep.rookie.result) { const W = one('again', { level: 'rookie', auto: 'ace', seed: seeds[0] }); check(tag('R6'), same(W.final, keep.rookie.final) && same(W.result, keep.rookie.result), 'the same seed gives the same race, number for number'); }
    // R13: the player never moves. The rivals must get round the car on the grid every lap and finish.
    // R7: nobody is helped for being behind or held back for being ahead. Rivals are timed over the half of the lap furthest
    // from the line (so a car parked on the grid is not in the way), laps 2 on, three ways: the player far ahead (Ace's brain
    // against Rookies), the player among them (a Rookie's brain), the player never leaving the grid. All within 1%.
    {
      let ok13 = true, why = '', ph = '';
      for (const seed of seeds7) {
        const W = one('parked ' + seed, { level: 'rookie', seed }, null, 'rivals', 420), done = W.final.slice(1).every((x) => x[3] > 0); farStop.push(...rivalFar(W)); ph = W.r.phase;
        if (!(done && W.r.me.pos === 6 && W.r.me.nitro === 0)) { ok13 = false; why = ' (seed ' + seed + ': ' + (done ? '' : 'rivals did not all finish in ' + f1(W.t) + ' s; ') + 'player is ' + W.r.me.pos + 'th, boost ' + W.r.me.nitro + ')'; }
        farAmong.push(...rivalFar(one('among ' + seed, { level: 'rookie', auto: 'rookie', seed })));
      }
      check(tag('R13'), ok13, 'a player who never moves: the five rivals get by and finish, the player is 6th with an empty boost bar' + why);
      const a = mean(farLead), b = mean(farAmong), c = mean(farStop); far3.push([a / b, c / b]);
      check(tag('R7'), farLead.length > 9 && farStop.length > 9 && Math.abs(c / b - 1) <= 0.025 && Math.abs(a / b - 1) <= 0.025, 'rivals take ' + c.toFixed(2) + ' s over the far half of a lap with the player stopped, ' + b.toFixed(2) + ' with the player among them, ' + a.toFixed(2) + ' with the player far ahead (one place alone wanders about 0.7% by chance: within 2.5% here, 1% over all places below)');
      if (!ONLY || ONLY === p) notes.push(p + ': with a stopped player the phase is still "' + ph + '" after every rival has finished');
    }
    // R14, R15: over the line, turn round, back over it the wrong way, turn round, over it again. That is not a lap.
    {
      let stage = 0, wrongAt = null, backT = 0, shown = null;
      const W = one('wrong way', { level: 'rookie', seed: seeds[0] + 50 }, (r, st) => {
        st.noReset = true; if (r.phase !== 'go') return NONE(); const c = r.me.c, d = along(r.env, c), back = c.v > 3 && (c.vx * r.env.TX[c.idx % r.env.n] + c.vz * r.env.TZ[c.idx % r.env.n]) < -2;
        if (stage === 0 && d > 30 && d < 60) stage = 1; else if (stage === 1 && d < -30) stage = 2; else if (stage === 2 && d > 30 && d < 60) stage = 3;
        if (stage === 1) { backT = back ? backT + DT : 0; if (backT > 0 && r.me.wrong && shown == null) shown = backT; if (backT > 2.5 && shown == null) shown = Infinity; }
        if (stage === 3) st.stop = true; const dir = stage === 1 ? -1 : 1; return turnTo(r, st, dir) || novice(r, st, dir);
      }, 'rivals', 200);
      const lapEv = W.ev.filter((x) => x.k === 'lap').length, wrEv = W.ev.some((x) => x.k === 'wrong' && x.on === true);
      
      check(tag('R14'), stage >= 2 && shown != null && shown <= 2 && wrEv, '"wrong way" shows ' + (shown == null ? 'never' : shown === Infinity ? 'not within 2.5 s' : 'after ' + shown.toFixed(2) + ' s') + ' of driving backwards' + (wrEv ? '' : ' (no "wrong" event)'));
      check(tag('R15 cheat'), stage === 3 && W.r.me.lap === 1 && lapEv === 0, (stage < 3 ? 'the wrong-way driver only got to stage ' + stage + ' of 3: ' : '') + 'over the line, back over it and over it again counts no lap (lap reads ' + W.r.me.lap + ', ' + lapEv + ' lap events)');
    }
    // R10: a beginner against Rookie
    {
      const n = FULL ? 20 : 10, need = FULL ? 6 : 3; let top3 = 0, fin = 0; const places = [], far = [], swap = [];
      for (let k = 0; k < n; k++) { const W = one('beginner ' + k, { level: 'rookie', seed: 200 + k }, (r, st) => novice(r, st, 1), 'end', 330); if (W.ended) { const T = W.result.order.filter((x) => !x.me).map((x) => x.time); far.push(Math.max(...T) - Math.min(...T)); swap.push(W.swaps); fin++; places.push(W.result.pos); if (W.result.pos <= 3) top3++; } else places.push('-'); }
      { const wins = places.filter((x) => x === 1).length, okAim = top3 * 2 >= n && wins * 10 >= 3 * n && wins * 10 <= 6 * n; notes.push(p + ': beginner against Rookie wins ' + wins + ' of ' + n + ', top three ' + top3 + ' of ' + n + (okAim ? ' (on the aim)' : ' (OFF the aim: top three at least half, wins about 3 to 6 of 10; an aim, not a pass or fail)')); }
      check(tag('R10'), fin === n && top3 >= need, 'a beginner against Rookie finishes ' + places.join(', ') + ' (top three in at least ' + need + ' of ' + n + ')');
      // R19: it is a race, not five cars strung out along the lap. It was 23 to 48 s from first to last, by circuit, when the grid was in order of speed and they never used boost to pass.
      const apart = mean(far); far19.push(apart);
      check(tag('R19'), far.length === n && apart <= 28, 'the last Rookie comes home ' + f1(apart) + ' s after the first on average (no more than 28), and they change places ' + f1(mean(swap)) + ' times a race');
    }
    // R20: a rival set down with its nose against a car that has stopped (the player, 20 s into a race, going nowhere). It has
    // to back off, swing out round it and go, by itself. It was judged stuck and put back on the road (15 times of 15 on the ice).
    {
      let worst = 0, who = '', backs = 0, never = 0, n = 0;
      for (const lv of LV) for (let i = 1; i < 6; i++) for (const gap of [5.05, 5.3, 6]) {
        const r = DR.newRace({ place: p, level: lv, seed: 300 + i, car: 'sprig', up: {}, tune: {}, name: 'You' }), E = r.env; while (r.phase !== 'go' || r.t < 20) r.step(NONE());
        const e = r.cars[i], c = e.c, q = E.at(r.me.s - gap, r.me.l, {}); DR.place(c, q.x, q.z, q.h, E); c.v = c.vf = c.vx = c.vz = 0; c.px = c.x; c.pz = c.z; c.ph = c.h; c.py = c.y;
        e.ghost = 0; e.s = r.me.s - gap; e.l = r.me.l; Object.assign(e.ai, { mode: 0, shift: 0, side: 0, stuck: 0, tries: 0, out: 0 });
        let t = 0, v = 0, past = false; n++;
        while (t < 30 && !past) { r.step(NONE()); t += DT; if (v < 1.5 && c.v - v > 5) backs++; v = c.v; let g = e.s - r.me.s; g -= Math.round(g / E.len) * E.len; past = g > 3 && g < 60; }
        if (!past) never++; if (t > worst) { worst = t; who = lv + ', car ' + i; }
      }
      check(tag('R20'), !never && !backs && worst <= 15, 'a rival stopped nose to tail behind a parked car gets round it by itself ' + n + ' times of ' + n + (never ? ' (' + never + ' never did)' : '') + ', put back on the road ' + backs + ' times, slowest ' + f1(worst) + ' s (' + who + '; no more than 15)');
    }
    check(tag('R12'), !bads.length, 'in every race here nobody is lost, stuck, thrown, inside another car, or breaks a boost rule' + (bads.length ? ': ' + bads.slice(0, 8).join('; ') + (bads.length > 8 ? '; and ' + (bads.length - 8) + ' more' : '') : ''));
  }
  if (!ONLY) {
    const m = (lv) => mean(lapMed[lv]);
    const fa = mean(far3.map((x) => x[0])), fc = mean(far3.map((x) => x[1]));
    check('R7', Math.abs(fa - 1) <= 0.01 && Math.abs(fc - 1) <= 0.01, 'no help for being behind, none held back for being ahead: over all places rivals are ' + pc(fc - 1) + ' slower with the player stopped and ' + pc(fa - 1) + ' slower with the player far ahead than with the player among them (within 1%)');
    check('R8', m('rookie') > m('pro') * 1.03 && m('pro') > m('ace') * 1.03, 'strengths: seconds per 100 m, middle rival lap, rookie ' + m('rookie').toFixed(2) + ', pro ' + m('pro').toFixed(2) + ', ace ' + m('ace').toFixed(2) + ' (each at least 3% quicker than the one before)');
    check('R9', LV.every((lv) => slips[lv] + swaps[lv] > 0) && slips.rookie >= slips.ace, 'rivals make mistakes: times one ran off the road, spun or hit something, rookie ' + slips.rookie + ', pro ' + slips.pro + ', ace ' + slips.ace + '; changes of order among rivals ' + LV.map((lv) => swaps[lv]).join(', '));
    check('R19', mean(far19) <= 22, 'over all places the last Rookie comes home ' + f1(mean(far19)) + ' s after the first (no more than 22; it was 31 when they set off in order of speed)');
    check('R11 rookie', aceVsRookie >= Math.ceil(aceVsRookieN * 0.9 - 0.5), 'the best driver against Rookie wins ' + aceVsRookie + ' of ' + aceVsRookieN);
    check('R11 ace', aceVsAce <= Math.ceil(aceVsAceN * 0.5), 'the best driver against Ace wins ' + aceVsAce + ' of ' + aceVsAceN + ' (no more than half)');
  }
  const y1 = yard(); check('R17', med(ms) <= 2, 'the whole race step for six cars takes ' + med(ms).toFixed(3) + ' ms a frame (middle of ' + races + ' races, worst ' + Math.max(...ms).toFixed(3) + '; limit 2; yardstick ' + Math.round(y0) + ' and ' + Math.round(y1) + ' ms, about 115 when the machine is idle)');
  for (const x of notes) say('       note ' + x);
  say('       ' + races + ' races in ' + wallT.toFixed(0) + ' s');
}
function r_laps(W) { return W.r.laps; }

/* ---------- S. saving ---------- */
// What the version before made of five saved games (its clean(), run on 25 December 2026). "full" was built from that version's lists.
const FIX = {"IN":{"small":{"v":1,"cr":500},"full":{"v":1,"cr":48250,"car":"juniper","own":{"sprig":{"up":{"eng":0,"tur":1,"tyr":2,"ang":3,"wgt":4},"tune":{"lock":0.6,"power":0.5,"bias":-1},"look":{"style":0,"kit":0,"rim":0,"smoke":0,"paint":"#120abc"}},"biscuit":{"up":{"eng":1,"tur":2,"tyr":3,"ang":4,"wgt":0},"tune":{"lock":0.7,"power":0.6,"bias":-0.5},"look":{"style":1,"kit":1,"rim":1,"smoke":1,"paint":"#121abc"}},"deckhand":{"up":{"eng":2,"tur":3,"tyr":4,"ang":0,"wgt":1},"tune":{"lock":0.8,"power":0.7,"bias":0},"look":{"style":2,"kit":2,"rim":2,"smoke":2,"paint":"#122abc"}},"juniper":{"up":{"eng":3,"tur":4,"tyr":0,"ang":1,"wgt":2},"tune":{"lock":0.9,"power":0.8,"bias":0.5},"look":{"style":3,"kit":0,"rim":3,"smoke":3,"paint":"#123abc"}},"ledger":{"up":{"eng":4,"tur":0,"tyr":1,"ang":2,"wgt":3},"tune":{"lock":1,"power":0.9,"bias":1},"look":{"style":0,"kit":1,"rim":4,"smoke":4,"paint":"#124abc"}},"parcel":{"up":{"eng":0,"tur":1,"tyr":2,"ang":3,"wgt":4},"tune":{"lock":0.6,"power":1,"bias":-1},"look":{"style":1,"kit":2,"rim":0,"smoke":5,"paint":"#125abc"}},"bramble":{"up":{"eng":1,"tur":2,"tyr":3,"ang":4,"wgt":0},"tune":{"lock":0.7,"power":0.5,"bias":-0.5},"look":{"style":2,"kit":0,"rim":1,"smoke":0,"paint":"#126abc"}},"anvil":{"up":{"eng":2,"tur":3,"tyr":4,"ang":0,"wgt":1},"tune":{"lock":0.8,"power":0.6,"bias":0},"look":{"style":3,"kit":1,"rim":2,"smoke":1,"paint":"#127abc"}},"nightjar":{"up":{"eng":3,"tur":4,"tyr":0,"ang":1,"wgt":2},"tune":{"lock":0.9,"power":0.7,"bias":0.5},"look":{"style":0,"kit":2,"rim":3,"smoke":2,"paint":"#128abc"}},"quillon":{"up":{"eng":4,"tur":0,"tyr":1,"ang":2,"wgt":3},"tune":{"lock":1,"power":0.8,"bias":1},"look":{"style":1,"kit":0,"rim":4,"smoke":3,"paint":"#129abc"}}},"bits":{"style:2":1,"kit:1":1,"rim:3":1,"smoke:4":1},"best":{"lot":{"p":12345,"c":4321,"k":3,"g":[1,0,1,0,0]},"dock":{"p":24690,"c":8642,"k":4,"g":[1,1,1,0,1]},"ring":{"p":37035,"c":12963,"k":5,"g":[1,0,1,0,1]},"pass":{"p":49380,"c":17284,"k":6,"g":[1,1,1,0,0]},"city":{"p":61725,"c":21605,"k":7,"g":[1,0,1,0,1]},"lake":{"p":74070,"c":25926,"k":8,"g":[1,1,1,0,1]}},"daily":{"d":"2026-12-20","best":31200,"done":true,"streak":4,"last":"2026-12-20"},"learned":true,"st":{"runs":212,"wins":17,"earned":391000},"set":{"help":0.35,"kmh":0,"q":1,"vol":0.4,"mute":true,"cam":2,"gas":false},"name":"Tester"},"veryOld":{"cr":1200.9,"car":"biscuit","name":"A name far too long to keep","learned":1},"nothing":null,"wrong":{"v":"x","cr":"lots","car":"tractor","own":{"sprig":7,"tractor":{"up":{"engine":9}},"biscuit":{"up":"no","tune":{"lock":"a","power":-5,"bias":44}}},"bits":[1,0,1],"best":[1,2,3],"daily":"today","st":null,"set":{"help":"much","vol":9,"q":2},"name":42}},"OUT":{"small":{"v":1,"cr":500,"car":"sprig","own":{"sprig":{"up":{"eng":0,"tur":0,"tyr":0,"ang":0,"wgt":0},"tune":{"lock":1,"power":1,"bias":0},"look":{}}},"bits":{},"best":{"lot":{"p":0,"c":0,"k":0,"g":[0,0,0,0,0]},"dock":{"p":0,"c":0,"k":0,"g":[0,0,0,0,0]},"ring":{"p":0,"c":0,"k":0,"g":[0,0,0,0,0]},"pass":{"p":0,"c":0,"k":0,"g":[0,0,0,0,0]},"city":{"p":0,"c":0,"k":0,"g":[0,0,0,0,0]},"lake":{"p":0,"c":0,"k":0,"g":[0,0,0,0,0]}},"daily":{"d":"","best":0,"done":false,"streak":0,"last":""},"learned":false,"st":{"runs":0,"wins":0,"earned":0},"set":{"help":0.8,"kmh":1,"q":null,"vol":0.8,"mute":false,"cam":0,"gas":true},"name":""},"full":{"v":1,"cr":48250,"car":"juniper","own":{"sprig":{"up":{"eng":0,"tur":1,"tyr":2,"ang":3,"wgt":4},"tune":{"lock":0.6,"power":0.5,"bias":-1},"look":{"style":0,"kit":0,"rim":0,"smoke":0,"paint":"#120abc"}},"biscuit":{"up":{"eng":1,"tur":2,"tyr":3,"ang":4,"wgt":0},"tune":{"lock":0.7,"power":0.6,"bias":-0.5},"look":{"style":1,"kit":1,"rim":1,"smoke":1,"paint":"#121abc"}},"deckhand":{"up":{"eng":2,"tur":3,"tyr":4,"ang":0,"wgt":1},"tune":{"lock":0.8,"power":0.7,"bias":0},"look":{"style":2,"kit":2,"rim":2,"smoke":2,"paint":"#122abc"}},"juniper":{"up":{"eng":3,"tur":4,"tyr":0,"ang":1,"wgt":2},"tune":{"lock":0.9,"power":0.8,"bias":0.5},"look":{"style":3,"kit":0,"rim":3,"smoke":3,"paint":"#123abc"}},"ledger":{"up":{"eng":4,"tur":0,"tyr":1,"ang":2,"wgt":3},"tune":{"lock":1,"power":0.9,"bias":1},"look":{"style":0,"kit":1,"rim":4,"smoke":4,"paint":"#124abc"}},"parcel":{"up":{"eng":0,"tur":1,"tyr":2,"ang":3,"wgt":4},"tune":{"lock":0.6,"power":1,"bias":-1},"look":{"style":1,"kit":2,"rim":0,"smoke":5,"paint":"#125abc"}},"bramble":{"up":{"eng":1,"tur":2,"tyr":3,"ang":4,"wgt":0},"tune":{"lock":0.7,"power":0.5,"bias":-0.5},"look":{"style":2,"kit":0,"rim":1,"smoke":0,"paint":"#126abc"}},"anvil":{"up":{"eng":2,"tur":3,"tyr":4,"ang":0,"wgt":1},"tune":{"lock":0.8,"power":0.6,"bias":0},"look":{"style":3,"kit":1,"rim":2,"smoke":1,"paint":"#127abc"}},"nightjar":{"up":{"eng":3,"tur":4,"tyr":0,"ang":1,"wgt":2},"tune":{"lock":0.9,"power":0.7,"bias":0.5},"look":{"style":0,"kit":2,"rim":3,"smoke":2,"paint":"#128abc"}},"quillon":{"up":{"eng":4,"tur":0,"tyr":1,"ang":2,"wgt":3},"tune":{"lock":1,"power":0.8,"bias":1},"look":{"style":1,"kit":0,"rim":4,"smoke":3,"paint":"#129abc"}}},"bits":{"style:2":1,"kit:1":1,"rim:3":1,"smoke:4":1},"best":{"lot":{"p":12345,"c":4321,"k":3,"g":[1,0,1,0,0]},"dock":{"p":24690,"c":8642,"k":4,"g":[1,1,1,0,1]},"ring":{"p":37035,"c":12963,"k":5,"g":[1,0,1,0,1]},"pass":{"p":49380,"c":17284,"k":6,"g":[1,1,1,0,0]},"city":{"p":61725,"c":21605,"k":7,"g":[1,0,1,0,1]},"lake":{"p":74070,"c":25926,"k":8,"g":[1,1,1,0,1]}},"daily":{"d":"2026-12-20","best":31200,"done":true,"streak":4,"last":"2026-12-20"},"learned":true,"st":{"runs":212,"wins":17,"earned":391000},"set":{"help":0.35,"kmh":0,"q":1,"vol":0.4,"mute":true,"cam":2,"gas":false},"name":"Tester"},"veryOld":{"v":1,"cr":1200,"car":"sprig","own":{"sprig":{"up":{"eng":0,"tur":0,"tyr":0,"ang":0,"wgt":0},"tune":{"lock":1,"power":1,"bias":0},"look":{}}},"bits":{},"best":{"lot":{"p":0,"c":0,"k":0,"g":[0,0,0,0,0]},"dock":{"p":0,"c":0,"k":0,"g":[0,0,0,0,0]},"ring":{"p":0,"c":0,"k":0,"g":[0,0,0,0,0]},"pass":{"p":0,"c":0,"k":0,"g":[0,0,0,0,0]},"city":{"p":0,"c":0,"k":0,"g":[0,0,0,0,0]},"lake":{"p":0,"c":0,"k":0,"g":[0,0,0,0,0]}},"daily":{"d":"","best":0,"done":false,"streak":0,"last":""},"learned":true,"st":{"runs":0,"wins":0,"earned":0},"set":{"help":0.8,"kmh":1,"q":null,"vol":0.8,"mute":false,"cam":0,"gas":true},"name":"A name far too"},"nothing":{"v":1,"cr":0,"car":"sprig","own":{"sprig":{"up":{"eng":0,"tur":0,"tyr":0,"ang":0,"wgt":0},"tune":{"lock":1,"power":1,"bias":0},"look":{}}},"bits":{},"best":{"lot":{"p":0,"c":0,"k":0,"g":[0,0,0,0,0]},"dock":{"p":0,"c":0,"k":0,"g":[0,0,0,0,0]},"ring":{"p":0,"c":0,"k":0,"g":[0,0,0,0,0]},"pass":{"p":0,"c":0,"k":0,"g":[0,0,0,0,0]},"city":{"p":0,"c":0,"k":0,"g":[0,0,0,0,0]},"lake":{"p":0,"c":0,"k":0,"g":[0,0,0,0,0]}},"daily":{"d":"","best":0,"done":false,"streak":0,"last":""},"learned":false,"st":{"runs":0,"wins":0,"earned":0},"set":{"help":0.8,"kmh":1,"q":null,"vol":0.8,"mute":false,"cam":0,"gas":true},"name":""},"wrong":{"v":1,"cr":0,"car":"sprig","own":{"sprig":{"up":{"eng":0,"tur":0,"tyr":0,"ang":0,"wgt":0},"tune":{"lock":1,"power":1,"bias":0},"look":{}},"biscuit":{"up":{"eng":0,"tur":0,"tyr":0,"ang":0,"wgt":0},"tune":{"lock":1,"power":0.5,"bias":1},"look":{}}},"bits":{"0":1,"2":1},"best":{"lot":{"p":0,"c":0,"k":0,"g":[0,0,0,0,0]},"dock":{"p":0,"c":0,"k":0,"g":[0,0,0,0,0]},"ring":{"p":0,"c":0,"k":0,"g":[0,0,0,0,0]},"pass":{"p":0,"c":0,"k":0,"g":[0,0,0,0,0]},"city":{"p":0,"c":0,"k":0,"g":[0,0,0,0,0]},"lake":{"p":0,"c":0,"k":0,"g":[0,0,0,0,0]}},"daily":{"0":"t","1":"o","2":"d","3":"a","4":"y","d":"","best":0,"done":false,"streak":0,"last":""},"learned":false,"st":{"runs":0,"wins":0,"earned":0},"set":{"help":0,"kmh":1,"q":2,"vol":1,"mute":false,"cam":0,"gas":true},"name":""}},"cars":[["sprig",0],["biscuit",5000],["deckhand",9000],["juniper",14000],["ledger",20000],["parcel",26000],["bramble",34000],["anvil",48000],["nightjar",68000],["quillon",95000]],"parts":["eng","tur","tyr","ang","wgt"],"places":[["lot",415.6,[6000,22000,55000]],["dock",905.6,[8000,28000,65000]],["ring",1027.2,[8000,28000,65000]],["pass",1114.7,[7000,25000,60000]],["city",1023.9,[8000,28000,65000]],["lake",951.3,[6000,20000,50000]]]};
function partS() {
  say('\nS. Saving');
  if (!check('S0', typeof DR.raceClean === 'function' && typeof DR.raceSave === 'function', 'DR.raceClean and DR.raceSave are there')) return;
  const ids = DR.PLACES.map((p) => p.id), lvs = DR.RACE.levels.map((l) => l.id);
  const okShape = (o) => {
    if (!o || typeof o !== 'object' || Array.isArray(o)) return 'not an object'; if (!lvs.includes(o.lv)) return 'lv is ' + o.lv;
    if (!Number.isInteger(o.runs) || o.runs < 0 || !Number.isInteger(o.wins) || o.wins < 0) return 'runs or wins is not a whole number';
    if (!o.by || typeof o.by !== 'object' || Array.isArray(o.by)) return 'by is not an object';
    for (const k of Object.keys(o.by)) { if (!ids.includes(k)) return 'by has a place called ' + k; const b = o.by[k]; if (!b || typeof b !== 'object') return 'by.' + k + ' is not an object';
      for (const f of ['pos', 'time', 'best', 'n']) if (!(typeof b[f] === 'number' && isFinite(b[f]) && b[f] >= 0)) return 'by.' + k + '.' + f + ' is ' + b[f];
      if (b.pos > 6 || !Number.isInteger(b.pos) || !Number.isInteger(b.n)) return 'by.' + k + ' has place ' + b.pos + ' or count ' + b.n; 
      if (!b.w || typeof b.w !== 'object') return 'by.' + k + '.w is missing'; for (const l of Object.keys(b.w)) { if (!lvs.includes(l)) return 'by.' + k + '.w has ' + l; if (!(b.w[l] === 0 || b.w[l] === 1 || b.w[l] === true || b.w[l] === false || (Number.isInteger(b.w[l]) && b.w[l] >= 0))) return 'by.' + k + '.w.' + l + ' is ' + b.w[l]; } }
    if (JSON.stringify(Object.keys(o).sort()) !== '["by","lv","runs","wins"]') return 'has other keys: ' + Object.keys(o).join(' ');
    return '';
  };
  const junk = [undefined, null, 'x', 5, true, [], [1, 2], {}, { lv: 'god' }, { lv: 7, by: 'no', runs: 'many', wins: null }, { by: { moon: { pos: 1, time: 100, best: 30, n: 1, w: {} } } }, { by: { ring: null, lot: 5, dock: 'x', pass: [] } },
    { by: { ring: { pos: -3, time: -1, best: NaN, n: -2, w: { rookie: 'yes', god: 1 } } }, runs: -4, wins: -1 }, { by: { ring: { pos: 99, time: Infinity, best: 1e99, n: 1.5, w: 7 } }, runs: 1e99, wins: 2.5 }, { by: { ring: { pos: '2', time: '150.5', best: '48', n: '3' } }, runs: '3', wins: '1' },
    JSON.parse('{"__proto__":{"lv":"ace"},"by":{"__proto__":{"pos":1},"constructor":{"pos":1,"time":1,"best":1,"n":1,"w":{}}}}'), { lv: 'pro', by: { lot: { pos: 1, time: 150, best: 28, n: 4, w: { rookie: 1, pro: 1 }, extra: { deep: 'x'.repeat(5000) } } }, runs: 4, wins: 2, more: [1, 2, 3] }];
  const g = []; junk.forEach((j, i) => { let o; try { o = DR.raceClean(j); } catch (e) { g.push('junk ' + i + ' throws ' + e.message); return; } const w = okShape(o); if (w) g.push('junk ' + i + ': ' + w); else { if (!same(DR.raceClean(o), o)) g.push('junk ' + i + ': cleaning twice changes it'); if (!same(JSON.parse(JSON.stringify(o)), o)) g.push('junk ' + i + ': does not survive being saved as text'); if (JSON.stringify(o).length > 4000) g.push('junk ' + i + ': keeps ' + JSON.stringify(o).length + ' characters of it'); } });
  if (({}).pos !== undefined || ({}).lv !== undefined) g.push('junk changed every object in the program');
  check('S9 junk', !g.length, 'raceClean turns ' + junk.length + ' kinds of rubbish into a proper empty or mended record, never throws' + (g.length ? ': ' + g.slice(0, 6).join('; ') : ''));
  const e0 = JSON.stringify(DR.raceClean(undefined)), a = DR.raceClean(undefined), b = DR.raceClean(undefined); a.by.ring = { pos: 1 }; a.by.lot && (a.by.lot.pos = 1, a.by.lot.w.ace = 1); a.runs = 9;
  check('S9 fresh', JSON.stringify(b) === e0 && JSON.stringify(DR.raceClean(null)) === e0 && b.runs === 0 && b.wins === 0, 'each empty record is its own (changing one does not change the next)');
  const good = { lv: 'ace', by: { ring: { pos: 2, time: 151.25, best: 48.5, n: 3, w: { rookie: 1 } }, lake: { pos: 6, time: 170, best: 55, n: 1, w: {} } }, runs: 4, wins: 1 }, gc = DR.raceClean(JSON.parse(JSON.stringify(good)));
  check('S9 keeps', gc.lv === 'ace' && gc.runs === 4 && gc.wins === 1 && gc.by.ring && gc.by.ring.pos === 2 && gc.by.ring.time === 151.25 && gc.by.ring.best === 48.5 && gc.by.ring.n === 3 && !!gc.by.ring.w.rookie && !gc.by.ring.w.ace && gc.by.lake && gc.by.lake.pos === 6, 'a good record comes through with nothing lost');

  // raceSave: records only get better, counts go up, the flags say what was beaten
  {
    const res = (pos, time, best, level) => ({ place: 'ring', level: level || 'pro', pos, time, best, laps: [best, time - best], order: [], cr: 100, bits: [['x', 100]] }), part = DR.raceClean(null), g = [];
    let f; try {
      f = DR.raceSave(part, res(3, 160, 52)); const r1 = part.by.ring;
      if (!(part.runs === 1 && part.wins === 0 && r1 && r1.pos === 3 && r1.time === 160 && r1.best === 52 && r1.n === 1)) g.push('first race not recorded: ' + JSON.stringify(part));
      if (!(f && f.time && f.best && !f.first)) g.push('first race flags are ' + JSON.stringify(f));
      f = DR.raceSave(part, res(3, 160, 52)); if (!(part.runs === 2 && f && !f.time && !f.best && !f.first && part.by.ring.n === 2)) g.push('the same race again: flags ' + JSON.stringify(f) + ', runs ' + part.runs);
      f = DR.raceSave(part, res(5, 175, 58)); if (!(part.by.ring.pos === 3 && part.by.ring.time === 160 && part.by.ring.best === 52 && !f.time && !f.best)) g.push('a worse race spoiled the record: ' + JSON.stringify(part.by.ring));
      f = DR.raceSave(part, res(1, 150, 49)); if (!(part.wins === 1 && part.by.ring.pos === 1 && part.by.ring.time === 150 && part.by.ring.best === 49 && f.time && f.best && f.first && !!part.by.ring.w.pro && !part.by.ring.w.ace)) g.push('a win is not recorded: ' + JSON.stringify(part) + ' ' + JSON.stringify(f));
      f = DR.raceSave(part, res(1, 155, 50)); if (!(part.wins === 2 && !f.first && part.by.ring.time === 150)) g.push('a second win at the same strength counts as a first: ' + JSON.stringify(f));
      f = DR.raceSave(part, res(1, 156, 51, 'ace')); if (!(f.first && !!part.by.ring.w.ace)) g.push('a first win against Ace is not marked');
      f = DR.raceSave(part, res(2, 149, 49.5)); if (!(part.by.ring.time === 149 && part.by.ring.pos === 1 && f.time && !f.best)) g.push('a quicker race in second place: ' + JSON.stringify(part.by.ring) + ' ' + JSON.stringify(f));
      if (okShape(part)) g.push('after seven races the record is not clean: ' + okShape(part)); if (!same(DR.raceClean(JSON.parse(JSON.stringify(part))), part)) g.push('the record changes when saved and loaded');
      if (Object.keys(part.by).some((k) => k !== 'ring' && (part.by[k].n || part.by[k].pos || part.by[k].time))) g.push('other places got records');
    } catch (e) { g.push('raceSave throws: ' + e.message); }
    check('S10', !g.length, 'raceSave: counts go up, records only get better, "new best" and "first win" are true only when earned' + (g.length ? ': ' + g.join('; ') : ''));
  }
  // old saves through the game's own clean(): everything that was there before comes out exactly as the old version made it
  {
    let clean = null, why = '';
    try {
      const src = fs.readFileSync(path.join(JS, 'game.js'), 'utf8'), a = src.indexOf('function clean(s) {'), b = src.indexOf('\n  }\n', a); if (a < 0 || b < 0) throw new Error('clean(s) not found in game.js');
      const CarLook = { cleanLook: (id, l) => (l && typeof l === 'object' ? JSON.parse(JSON.stringify(l)) : {}) };
      clean = new Function('DR', 'CarLook', 'clamp', 'navigator', 'window', 'document', 'localStorage', src.slice(a, b + 4) + '\n return clean;')(DR, CarLook, DR.clamp, { language: 'en', maxTouchPoints: 0, userAgent: '' }, {}, {}, { getItem: () => null });
    } catch (e) { why = e.message; }
    if (check('S1 reach', !!clean, 'the game\'s clean() can be lifted out of game.js and run here' + (why ? ' (' + why + ')' : ''))) {
      const g = [], strip = (o) => { const c = JSON.parse(JSON.stringify(o)); delete c.race; return c; };
      if (!same(DR.CARS.map((c) => [c.id, c.price]), FIX.cars)) g.push('the cars or their prices changed'); if (!same(DR.PARTS.map((p) => p.id), FIX.parts)) g.push('the parts changed'); if (!same(DR.PLACES.map((p) => p.id), FIX.places.map((q) => q[0]))) g.push('the places changed');
      for (const k of Object.keys(FIX.IN)) for (const extra of [0, 1, 2]) {
        let s = FIX.IN[k] == null ? FIX.IN[k] : JSON.parse(JSON.stringify(FIX.IN[k])); if (extra && (s == null || typeof s !== 'object')) continue; if (extra === 1) s.race = { lv: 'god', by: { moon: 1, ring: { pos: -1 } }, runs: 'x' }; if (extra === 2) s.race = { lv: 'ace', by: { ring: { pos: 2, time: 151.25, best: 48.5, n: 3, w: { rookie: 1 } } }, runs: 4, wins: 1 };
        let o; try { o = clean(s); } catch (e) { g.push(k + ': clean throws ' + e.message); continue; }
        const diff = []; (function walk(x, y, p) { if (diff.length > 3) return; if (x && y && typeof x === 'object' && typeof y === 'object') { for (const q of new Set([...Object.keys(x), ...Object.keys(y)])) walk(x[q], y[q], p + '.' + q); } else if (JSON.stringify(x) !== JSON.stringify(y)) diff.push(p.slice(1) + ' was ' + JSON.stringify(y) + ', is ' + JSON.stringify(x)); })(strip(o), FIX.OUT[k], '');
        if (diff.length) g.push('save "' + k + '"' + (extra ? ' with a race part' : '') + ': ' + diff.join(', '));
        if (!same(o.race, DR.raceClean(extra ? JSON.parse(JSON.stringify(s.race)) : undefined))) g.push('save "' + k + '": the race part is not what raceClean gives'); if (okShape(o.race)) g.push('save "' + k + '": race part ' + okShape(o.race));
        if (extra === 2 && !(o.race.by.ring && o.race.by.ring.time === 151.25 && o.race.wins === 1)) g.push('save "' + k + '": race records were lost on loading');
        if (!same(strip(clean(JSON.parse(JSON.stringify(o)))), strip(o))) g.push('save "' + k + '": loading it a second time changes it');
      }
      check('S1', !g.length, 'five old saved games (small, full, very old, none, wrong) load exactly as before, with an empty race part added' + (g.length ? ': ' + g.slice(0, 6).join('; ') : ''));
    }
  }
}

/* ---------- C. the cup ---------- a few races against the same five, for points */
function partC() {
  const P = DR.CUP.pts, row = (who, pos, out) => ({ who, me: who === 0, n: who ? 'R' + who : 'You', id: 'sprig', paint: who, look: null, pos, time: out ? null : 60 + pos });
  // a finishing order, first to last. out: who did not finish
  const res = (list, out = []) => ({ order: list.map((w, i) => row(w, i + 1, out.includes(w))) });
  const tab = (c) => c.table.map((q) => q.who + ':' + q.pts).join(' '), play = (id, lv, ...all) => all.reduce((c, x) => DR.cupAdd(c, x), DR.cupNew(id, lv));
  check('C1 three cups, at places the game has, none twice in a cup', DR.CUPS.length === 3 && DR.CUPS.every((c) => c.at.length >= 3 && new Set(c.at).size === c.at.length && c.at.every((p) => DR.PLACES.some((q) => q.id === p))), JSON.stringify(DR.CUPS.map((c) => c.at)));
  check('C1 every place is in the longest cup', DR.PLACES.every((p) => DR.cupOf('squad').at.includes(p.id)), '');
  check('C2 points for all six places, fewer each place down', P.length === 6 && P.every((n, i) => n > 0 && (!i || n < P[i - 1])), P.join());
  for (const c of DR.CUPS) for (const l of DR.RACE.levels) { const pay = [1, 2, 3, 4, 5, 6].map((p) => DR.cupPay(c.id, l.id, p)); check(`C2 ${c.id} ${l.id}: the top three are paid, first most`, pay[0] > pay[1] && pay[1] > pay[2] && pay[2] > 0 && !pay[3] && !pay[4] && !pay[5] && pay.every((n) => Number.isInteger(n)), pay.join()); }
  for (const c of DR.CUPS) { const [a, b, d] = DR.RACE.levels.map((l) => DR.cupPay(c.id, l.id, 1)); check(`C2 ${c.id}: a harder level pays more`, a < b && b < d, [a, b, d].join()); }
  const one = DR.cupNew('street', 'pro'), was = JSON.stringify(one), two = DR.cupAdd(one, res([1, 0, 2, 3, 4, 5]));
  check('C3 one race: 10, 7, 5, 3, 2, 1', tab(two) === '1:10 0:7 2:5 3:3 4:2 5:1' && two.pos === 2 && two.i === 1 && !two.over && !two.prize, tab(two));
  check('C3 the cup handed in is left as it was, so a race can not count twice', JSON.stringify(one) === was && tab(DR.cupAdd(one, res([1, 0, 2, 3, 4, 5]))) === tab(two), '');
  const won = play('street', 'pro', res([0, 1, 2, 3, 4, 5]), res([1, 0, 2, 3, 4, 5]), res([0, 2, 1, 3, 4, 5]));
  check('C4 the last race ends it and pays the winner', won.over && won.pos === 1 && won.table[0].pts === 27 && won.prize === DR.cupPay('street', 'pro', 1), JSON.stringify([won.over, won.pos, won.prize]));
  check('C4 a finished cup takes no more races', DR.cupAdd(won, res([0, 1, 2, 3, 4, 5])) === won, '');
  const none = play('street', 'ace', res([1, 2, 3, 0, 4, 5], [0]), res([1, 2, 3, 4, 5, 0], [0]), res([1, 2, 3, 4, 5, 0]));
  check('C5 not finishing scores nothing, coming last scores one', none.table.find((q) => q.me).pts === 1 && none.pos === 6 && !none.prize, tab(none));
  // you: 10 + 5 + 5 = 20 with one win; rival 1: 7 + 7 + 7 = 21. Then level on points: 10 + 1 + 5 against 5 + 10 + 1
  const lost = play('street', 'pro', res([0, 1, 2, 3, 4, 5]), res([2, 1, 0, 3, 4, 5]), res([3, 1, 0, 2, 4, 5])); check('C6 most points win it, not most races', lost.pos === 2 && lost.table[0].who === 1, tab(lost));
  const lvl = play('street', 'pro', res([1, 0, 2, 3, 4, 5]), res([0, 2, 1, 3, 4, 5]), res([2, 1, 3, 0, 4, 5])), eq = lvl.table.filter((q) => q.pts === lvl.table[0].pts);
  check('C6 level on points: more wins, then the better last race', lvl.table.every((q, i, a) => !i || a[i - 1].pts > q.pts || (a[i - 1].pts === q.pts && (a[i - 1].wins > q.wins || (a[i - 1].wins === q.wins && a[i - 1].last < q.last)))) && eq.length > 1, tab(lvl));
  // real races: the same five people in the same cars, whoever is quick that day
  const people = (r) => r.cars.filter((e) => !e.me).map((e) => [e.n, e.c.car && e.c.car.id || e.c.sp.id || e.id, e.paint, JSON.stringify(e.look)].join('/')).sort().join(' '), who = (r) => r.result().order.filter((q) => !q.me).map((q) => q.who).sort().join('');
  const first = DR.newRace({ place: 'lot', car: 'sprig', up: {}, tune: {}, name: 'You', level: 'pro', seed: 11 }), c1 = DR.cupAdd(DR.cupNew('street', 'pro'), first.result()), quick = new Set();
  let same = true; for (let k = 0; k < 12; k++) { const r = DR.newRace({ place: DR.cupOf('street').at[1 + k % 2], car: 'sprig', up: {}, tune: {}, name: 'You', level: 'pro', seed: 100 + k * 17, crew: c1.crew }); if (people(r) !== people(first) || who(r) !== '12345') same = false; quick.add(r.cars.filter((e) => !e.me).sort((a, b) => b.ai.skill - a.ai.skill)[0].q); }
  check('C7 the same five, in the same cars and paint, in every race of the cup', same, people(first));
  check('C7 and not the same one quickest every day', quick.size >= 2, [...quick].join());
}

/* ---------- run ---------- */
if (require.main !== module) { module.exports = { DR, race, novice, turnTo, rivalLaps, rivalFar, along, NONE }; return; }
const T0 = Date.now();
if (PARTS.includes('A')) partA();
if (PARTS.includes('R')) partR();
if (PARTS.includes('S')) partS();
if (PARTS.includes('C')) partC();
console.log('\n' + (fails.length ? fails.length + ' FAILED of ' + (oks + fails.length) + ':\n  ' + fails.join('\n  ') : 'all good (' + oks + ' checks)') + '   ' + ((Date.now() - T0) / 1000).toFixed(0) + ' s');
process.exit(fails.length ? 1 : 0);
