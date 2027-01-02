/* node tests/speed-check.js: are the cars as quick as they were meant to be after the December 2026 speed-up, and did nothing else
 * move with them? Every number of the cars as they were before it is kept in WAS, so this fails if the speed-up is lost, if it
 * goes too far, if a rating moves (events, prices and saved garages hang on those), if the order of the cars changes, if a car
 * can pass 125 m/s (js/net.js cuts speeds off at 130), or if rivals get anything the player doesn't. Takes about 6 seconds. `all` prints what passed too. */
const FP = require('../js/cars.js'); require('../js/tracks.js'); require('../js/core.js'); const { DT } = FP; let bad = 0; const L0 = process.hrtime.bigint();
const ok = (v, text) => { if (!v) bad++; if (!v || process.argv.includes('all')) console.log((v ? 'ok     ' : 'FAULT  ') + text); return v; }, pc = (v) => (v * 100).toFixed(1) + '%', sum = (a) => a.reduce((x, y) => x + y, 0);
// before: [rating, seconds to 100 km/h, seconds for a possible lap of all eight circuits added up, an expert computer driver's best lap of Larkfield]
// aim: how much less time a possible lap should take, in per cent. A car sits with those of its own pace, so the sixties grand tourer is not held to the other exotics'
const WAS = {
  pim: [372, 11.43, 774.2, 73.45, 10, 12], marlo: [415, 8.86, 722.7, 69.05, 8, 11], sola: [460, 4.67, 672.0, 64.38, 6, 10], pimr: [465, 6.64, 673.5, 64.37, 8, 10], ciel: [420, 7.78, 717.2, 68.08, 8, 10], wren: [416, 8.52, 723.1, 68.79, 8, 10],
  k4: [493, 3.94, 645.0, 62.05, 6, 8], raijin: [481, 5.19, 656.0, 63.33, 6, 8], volt: [507, 3.21, 632.1, 60.68, 6, 8], kitsune: [478, 5.33, 657.8, 63.45, 6, 8], godai: [479, 5.63, 658.0, 63.46, 6, 8], senko: [475, 5.65, 661.6, 63.54, 6, 8],
  marsh: [452, 5.61, 682.9, 65.69, 6, 9], marsh2: [500, 3.81, 637.7, 61.37, 6, 8], ranch: [476, 5.23, 660.6, 63.91, 6, 8], v8: [551, 3.07, 598.1, 58.16, 5, 6], heck: [542, 3.57, 604.9, 59.23, 5, 6], toro: [558, 2.97, 591.8, 57.76, 5, 6], heir: [445, 7.31, 688.7, 66.11, 5, 9], nuage: [583, 2.53, 575.0, 56.23, 5, 6],
  tour: [585, 3.96, 584.2, 55.75, 3, 5], gt: [644, 3.23, 548.6, 53.08, 3, 5], stock: [609, 3.46, 565.5, 54.57, 3, 5], proto: [723, 2.60, 507.6, 50.00, 3, 5], junior: [637, 3.74, 561.5, 53.16, 3, 5], cigar: [547, 4.21, 605.5, 58.45, 3, 6], gp: [907, 2.59, 443.8, 43.58, 3, 5]
}, SLACK = 0.6, IDS = FP.CARS.map((c) => c.id);
ok(IDS.length === 27 && IDS.every((id) => WAS[id]), 'the same 27 cars, by their ids');

/* ---------- ratings: exactly as before ---------- */
const TUNED = [['pim', { tyre: 1 }, 397], ['pim', { tyre: 3, power: 3, weight: 3, susp: 2, brake: 2, aero: 2 }, 486], ['wren', { tyre: 1, power: 1, bal: 0.5 }, 448], ['raijin', { power: 2, brake: 1 }, 490], ['marsh', { tyre: 1, susp: 2 }, 485], ['v8', { power: 1, gear: 0.5 }, 554], ['nuage', { power: 3, tyre: 2, weight: 2, gear: -1 }, 697], ['gt', { aero: 1, wing: 0.5 }, 655], ['gp', { power: 3, weight: 3, wing: -1 }, 847], ['sola', { weight: 1, bias: 0.5 }, 462]];
for (const id of IDS) ok(FP.rating(id) === WAS[id][0], `rating of ${id}: ${FP.rating(id)}, was ${WAS[id][0]}`);
for (const [id, t, r] of TUNED) ok(FP.rating(id, t) === r, `rating of ${id} with ${JSON.stringify(t)}: ${FP.rating(id, t)}, was ${r}`);

/* ---------- a straight line: how it leaves, how it changes gear, how fast it ends ---------- */
const straight = (m) => FP.trackFrom({ id: 'flat' + m, hw: 40, wall: 60, oval: false, start: 0.1, ease: 10, pts: [[-m, 0, 0, 0], [m, 0, 60, 0], [m, 200, 60, 0], [-m, 200, 60, 0]] }), S = straight(3000), LONG = straight(9000), NOW = {};
for (const id of IDS) {
  const c = new FP.Car(id), n = c.s.n; c.place(S, 200, 0); c.ctl.gas = 1; let t = 0, t100 = 0, ups = 0, downs = 0, g = 1, lim = 0, spin = 0, short = 9, at = 0; while (c.dist < 4400 && t < 90) { c.step(S); t += DT; if (c.gear !== g) { if (c.gear > g) { ups++; if (ups > 1) short = Math.min(short, t - at); at = t; } else downs++; g = c.gear; } if (!t100 && c.u > 100 / 3.6) t100 = t; if (c.lim && c.gear < n) lim += DT; if (t < 6 && Math.max(...c.sl) > 1.3) spin += DT; }
  NOW[id] = { t100 }; const w = WAS[id]; ok(t100 > 0 && t100 < w[1] * 0.97, `${id}: 0-100 km/h in ${t100.toFixed(2)} s, was ${w[1]}: at least 3% quicker`); ok(t100 >= 2, `${id}: 0-100 km/h in ${t100.toFixed(2)} s is still something a car could do (2.0 or more)`);
  ok(ups === n - 1 && !downs, `${id}: goes up through its ${n} gears once each and never back (${ups} up, ${downs} down)`); ok(short > 0.4, `${id}: stays ${short.toFixed(2)} s or more in every gear`); ok(lim < 1.5, `${id}: ${lim.toFixed(1)} s against the limiter before top gear`); ok(spin < 1, `${id}: leaves with ${spin.toFixed(1)} s of wheelspin, traction control on`);
  for (let i = 0; i < c.s.g.length - 1; i++) ok(c.s.g[i + 1] / c.s.g[i] > 0.55 && c.s.g[i + 1] / c.s.g[i] < 0.96, `${id}: gear ${i + 2} against gear ${i + 1}: ${(c.s.g[i + 1] / c.s.g[i]).toFixed(2)}`);
}
ok(NOW.pim.t100 > 7 && NOW.pim.t100 < 8, `the town hatchback takes about 7.5 s to 100 km/h: ${NOW.pim.t100.toFixed(2)}`);
for (const id of IDS) for (const t of [{}, { power: 3, weight: 3, tyre: 3 }, { power: 3, weight: 3, tyre: 3, gear: -1, wing: -1 }]) { if (id !== 'nuage' && FP.carOf(id).vmax < 300 && (t.power || FP.carOf(id).vmax < 250)) continue; const c = new FP.Car(id, t); c.place(LONG, 200, 0, 60); c.ctl.gas = 1; let top = 0; for (let i = 0; i < 120 * 75 && c.dist < 14000; i++) { c.tow = 1; c.step(LONG); top = Math.max(top, c.u); } ok(top <= 125, `${id} ${JSON.stringify(t)}: ${top.toFixed(1)} m/s towed down an endless straight, 125 at most`); }

/* ---------- laps: the sums, and a computer driver's ---------- */
for (const id of IDS) {
  const w = WAS[id], p = sum(FP.TRACKS.map((q) => FP.profile(FP.spec(id), FP.track(q.id), 1).time)), d = (1 - p / w[2]) * 100; NOW[id].p = p; NOW[id].d = d; ok(d >= w[4] - SLACK && d <= w[5] + SLACK, `${id}: possible laps ${d.toFixed(1)}% quicker, meant to be ${w[4]} to ${w[5]}`);
  const r = new FP.Race({ track: 'larkfield', laps: 2, grid: [{ id, skill: 1 }], count: 0, seed: 'solo' }), k = r.cars[0]; r.ai[0].errT = 1e9; let off = 0; while (!k.done && r.time < 300) { r.step(); k.hit = 0; if (k.off >= 3) off++; } NOW[id].l = k.best || k.last; NOW[id].q = NOW[id].l / FP.profile(FP.spec(id), FP.track('larkfield'), 1).time; const e = (1 - NOW[id].l / w[3]) * 100; ok(k.done && off * DT < 0.5, `${id}: a clean lap of Larkfield by a computer driver`); ok(e >= w[4] - 2 && e <= w[5] + 2.5, `${id}: Larkfield in ${NOW[id].l.toFixed(2)} s, ${e.toFixed(1)}% quicker`);
}
const mean = (l) => sum(l.map((id) => NOW[id].d)) / l.length, G = [['town cars', ['pim', 'marlo']], ['hot hatches and roadsters', ['pimr', 'ciel', 'wren']], ['saloons, nineties and muscle', ['k4', 'raijin', 'volt', 'kitsune', 'godai', 'senko', 'marsh2', 'ranch']], ['modern exotics', ['v8', 'heck', 'toro', 'nuage']], ['race cars and single-seaters', ['tour', 'gt', 'stock', 'proto', 'junior', 'gp']]];
for (let i = 1; i < G.length; i++) ok(mean(G[i][1]) < mean(G[i - 1][1]) + 0.2, `the slowest gain most: ${G[i][0]} ${mean(G[i][1]).toFixed(1)}%, ${G[i - 1][0]} ${mean(G[i - 1][1]).toFixed(1)}%`);
// the order: any two cars that were more than 1.5% apart round a lap are still that way round. To 100 km/h, where the slow
// ones are meant to gain most and close pairs can meet, cars more than 8% apart have to be
for (const a of IDS) for (const b of IDS) { if (WAS[a][2] * 1.015 < WAS[b][2]) ok(NOW[a].p < NOW[b].p, `${a} is still quicker round a lap than ${b}`); if (WAS[a][1] * 1.08 < WAS[b][1]) ok(NOW[a].t100 < NOW[b].t100, `${a} is still quicker to 100 km/h than ${b} (${NOW[a].t100.toFixed(2)} and ${NOW[b].t100.toFixed(2)})`); }

/* ---------- rivals: the same cars, and nothing for being behind ---------- */
const near = sum(IDS.map((id) => NOW[id].q)) / IDS.length; ok(near > 1.005 && near < 1.03, `an expert computer driver is ${((near - 1) * 100).toFixed(1)}% off the possible lap (was 1.7%)`);
{ const r = new FP.Race({ track: 'larkfield', laps: 1, grid: [{ id: 'pim', skill: 0.4 }, { id: 'pim', me: true }] }), a = JSON.stringify(r.cars[0].s), b = JSON.stringify(r.cars[1].s); ok(a === b && a === JSON.stringify(FP.spec('pim')), 'a rival’s car and yours are the same car'); }
{ const run = (far) => { const r = new FP.Race({ track: 'larkfield', laps: 2, seed: 'fair', count: 0, grid: [{ id: 'pim', skill: 0.2 }, { id: 'ciel', skill: 0.6 }, { id: 'pim', me: true }] }), me = r.me; me.remote = me.gone = true; for (let i = 0; i < 120 * 260 && !(r.cars[0].done && r.cars[1].done); i++) { me.dist = r.cars[0].dist + far; r.step(); } return r.cars.slice(0, 2).map((c) => c.done.toFixed(4)).join(); }, x = [-1500, 0, 1500].map(run); ok(x[0] === x[1] && x[1] === x[2], 'rivals drive the same whether you are far behind, level or far ahead: ' + x.join('  ')); }

/* ---------- the first drive: a slow-reacting beginner on the keys, every help on, from a stand (tests/keys-check.js has more cars) ---------- */
{ const r = new FP.Race({ track: 'larkfield', laps: 9, free: true, grid: [{ id: 'pim', tune: {}, me: true }] }), c = r.me, t = r.t, lim = FP.profile(c.s, t, 1), q = []; Object.assign(c.help, { hum: 1 }); c.place(t, -30, 0, 0); r.go = true; r.count = 0; let kb = 0, now = 0, n = 0, one = 0, v = 0, fast = 0, off = 0, hits = 0;
  while (c.dist < t.L * 2 && n < 60 * 300) { if (n % 8 === 0) { const i = (c.idx + Math.round((8 + 0.55 * c.u) / t.ds)) % t.n, a = FP.wrap(Math.atan2(t.px[i] + t.tz[i] * t.ln[i] - c.x, t.pz[i] - t.tx[i] * t.ln[i] - c.z) - c.h); q.push([n + 9, a > 0.02 ? 1 : a < -0.02 ? -1 : 0]); } while (q.length && q[0][0] <= n) now = q.shift()[1];
    const K = FP.keyTurn(c, t, kb, now, 1 / 60, true); kb = K.kb; const a = FP.helper(c, t, lim, K.st, K.wide, 1, 0); c.ctl.steer = FP.clamp(a.st, -1, 1); c.ctl.gas = a.gas; c.ctl.brake = a.brk; r.step(); r.step(); r.events.length = 0; n++; if (c.off >= 2) off++; if (c.hit > 2) hits++; c.hit = 0; if (!one) { v += c.u; if (c.u > 100 / 3.6) fast++; if (c.dist >= t.L) one = n; } }
  const T1 = one / 60, T2 = (n - one) / 60, V = v / one * 3.6, F = fast / one; ok(T1 <= 81.4, `the first drive takes a beginner ${T1.toFixed(1)} s, was 88.5: 81.4 at most`); ok(T2 <= 72.3, `their next lap ${T2.toFixed(1)} s, was 78.6: 72.3 at most`); ok(V >= 86, `average ${V.toFixed(1)} km/h, was 79.0: 86 or more`); ok(F >= 0.23, `over 100 km/h for ${pc(F)} of the lap, was 12.8%: 23% or more`); ok(off < 30 && !hits, `and stays on the road: ${(off / 60).toFixed(1)} s off it, ${hits} walls`); }
console.log(bad ? bad + ' FAULTS' : 'All clean.', ' Town hatchback 0-100 ' + NOW.pim.t100.toFixed(2) + ' s;', G.map(([n, l]) => n + ' ' + mean(l).toFixed(1) + '%').join(', '), ' (' + (Number(process.hrtime.bigint() - L0) / 1e9).toFixed(0) + ' s)'); process.exitCode = bad ? 1 : 0;
