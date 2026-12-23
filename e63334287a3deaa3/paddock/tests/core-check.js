/* node tests/core-check.js [quick] [track id] [car id]: drives every car on every circuit with an expert computer driver and prints lap
 * times beside the time the sums say is possible, plus straight-line numbers. Fails if a car can't finish a clean lap. */
const FP = require('../js/cars.js'); require('../js/tracks.js'); require('../js/core.js'); const { DT } = FP, arg = process.argv.slice(2);
const quick = arg.includes('quick'), only = arg.filter((a) => a !== 'quick'), cars = FP.CARS.filter((c) => !only.some((a) => FP.hasCar(a)) || only.includes(c.id)), tracks = FP.TRACKS.filter((t) => !only.some((a) => FP.TRACKS.some((q) => q.id === a)) || only.includes(t.id));
// with no circuit named, every circuit gets its own process, four at a time
if (tracks.length > 1) {
  const { spawn } = require('child_process'), todo = tracks.slice(), out = {}; let fail = 0, live = 0; const extra = arg.filter((a) => !FP.TRACKS.some((q) => q.id === a));
  const next = () => { const t = todo.shift(); if (!t) { if (!live) { tracks.forEach((q, i) => console.log(i ? out[q.id].slice(out[q.id].indexOf('\n\n') + 1) : out[q.id])); process.exitCode = fail; } return; } live++; let b = ''; const p = spawn(process.execPath, [__filename, t.id, ...extra]); p.stdout.on('data', (d) => { b += d; }); p.stderr.on('data', (d) => { b += d; }); p.on('close', (c) => { out[t.id] = b; if (c) fail = 1; live--; next(); }); };
  for (let i = 0; i < Math.min(4, tracks.length); i++) next(); return;
}
const flat = FP.trackFrom({ id: 'flat', hw: 40, wall: 60, oval: false, start: 0.1, ease: 10, pts: [[-3000, 0, 0, 0], [3000, 0, 60, 0], [3000, 200, 60, 0], [-3000, 200, 60, 0]] });
const fmt = (t) => (Math.floor(t / 60) + ':' + (t % 60).toFixed(2).padStart(5, '0')); let bad = 0;
console.log('car         rating  0-100   0-200   top   100-0   corner g');
for (const c of cars) {
  const k = new FP.Car(c.id); k.place(flat, 200, 0); let t = 0, a = 0, b = 0, top = 0; k.ctl.gas = 1; while (t < 70) { k.step(flat); t += DT; if (!a && k.u > 27.78) a = t; if (!b && k.u > 55.56) b = t; top = Math.max(top, k.u); if (k.dist > 5600) break; }
  const q = new FP.Car(c.id); q.place(flat, 200, 0, 28.5); q.ctl.brake = 1; let d0 = 0; while (q.u > 0.5 && q.dist < 900) { q.step(flat); if (!d0 && q.u <= 27.78) d0 = q.dist; }
  const m = new FP.Car(c.id); m.place(flat, 1000, 0, 22); m.ctl.steer = 1; let g = 0; for (let i = 0; i < 300; i++) { m.ctl.gas = m.u < 22 ? 0.6 : 0; m.step(flat); if (i > 100) g = Math.max(g, m.u * m.r / 9.81); }
  console.log(c.id.padEnd(11), String(FP.rating(c.id)).padStart(5), a.toFixed(2).padStart(7), (b ? b.toFixed(1) : '-').padStart(7), (top * 3.6).toFixed(0).padStart(5), (q.dist - d0).toFixed(1).padStart(6) + 'm', g.toFixed(2).padStart(7));
}
for (const td of tracks) {
  const t = FP.track(td.id); console.log('\n' + td.n + ' (' + (t.L / 1000).toFixed(2) + ' km)'); const rows = [];
  for (const c of cars) for (const wet of quick ? [1] : [1, 0.76]) {
    const r = new FP.Race({ track: td.id, laps: 2, grid: [{ id: c.id, skill: 1 }], count: 0, seed: 'solo', grip: wet }), k = r.cars[0]; r.ai[0].errT = 1e9; let off = 0, hits = 0, spin = 0, steps = 0; while (!k.done && r.time < 600) { r.step(); if (k.hit > 2) { hits++; } k.hit = 0; if (k.off >= 3) off++; if (k.u > 5 && Math.abs(k.v) > k.u * 0.7) spin++; steps++; }
    const ideal = r.ai[0].prof.time; rows.push({ id: c.id, t: k.best || k.last, ideal, off: off * DT, hits, spin: spin * DT, wet: wet < 1, done: !!k.done }); if (!k.done || hits > 3 || spin * DT > 0.5) bad++;
  }
  rows.filter((r) => !r.wet).sort((a, b) => a.t - b.t).forEach((r) => { const w = rows.find((q) => q.wet && q.id === r.id); console.log(' ', r.id.padEnd(9), fmt(r.t), ' possible ' + fmt(r.ideal), r.off > 0.3 ? 'off ' + r.off.toFixed(1) + 's' : '', r.hits ? 'WALL ' + r.hits : '', r.spin > 0.1 ? 'SPIN ' + r.spin.toFixed(1) : '', r.done ? '' : 'NOT FINISHED', w ? '  rain ' + fmt(w.t) + (w.hits ? ' WALL ' + w.hits : '') + (w.spin > 0.1 ? ' SPIN' : '') + (w.off > 0.3 ? ' off ' + w.off.toFixed(1) : '') + (w.done ? '' : ' NOT FINISHED') : ''); });
}
console.log(bad ? '\n' + bad + ' PROBLEMS' : '\nAll clean.'); process.exitCode = bad ? 1 : 0;
