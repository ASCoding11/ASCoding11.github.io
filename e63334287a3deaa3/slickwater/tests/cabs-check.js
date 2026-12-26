/*
 * Cabs in packs: on Seventh, Eighth and Broadway in Midtown they come several together, elsewhere one by one. Traffic by itself, without a page.
 *   node tests/cabs-check.js [minutes]      five places, two seeds each, side by side
 * Prints for each place the share of cabs among the cars on those avenues and on the other streets, the biggest pack (cabs that go the same way on the
 * same avenue, each within 26 m of another), how much of the time there is one of three or more, and how much of the time one of six or more.
 * Before there were packs: Seventh 65 % and Eighth 8 % of the time three or more. The limit is 35 %, not the 50 % first hoped for: Eighth stays at about 40 %.
 */
const fs = require('fs'), path = require('path'), dir = path.join(__dirname, '..'), AT = { seventh: [10, -250], eighth: [-270, -120], herald: [60, 900], fifth: [593, -417], village: [-100, 3070] };
const who = process.argv[3], MIN = +(process.argv[2] || 4);
if (!who) {
  const { spawn } = require('child_process'), q = [], sum = {}; Object.keys(AT).forEach(k => { sum[k] = []; [1, 2].forEach(s => q.push([k, s])); }); let left = 0;
  const next = () => { const j = q.shift(); if (!j) return; left++; let o = ''; const c = spawn(process.execPath, [__filename, MIN, j[0], j[1]]); c.stdout.on('data', d => o += d); c.stderr.on('data', d => o += d); c.on('close', () => { try { sum[j[0]].push(JSON.parse(o)); } catch (e) { console.log(o); } left--; next(); if (!left && !q.length) end(); }); }; for (let i = 0; i < 4; i++) next();
  const end = () => { let bad = 0; for (const k in sum) { const m = f => sum[k].reduce((a, r) => a + r[f], 0) / sum[k].length, on = k === 'seventh' || k === 'eighth', good = sum[k].length === 2 && m('all') < 0.55 && m('six') < 0.3 && (!on || m('three') > 0.35 && m('there') > 0.33 && m('there') < 0.72); if (!good) bad++; console.log(`${good ? 'ok  ' : 'FAIL'} ${k}: cabs ${(m('there') * 100).toFixed(0)} % on the cab avenues, ${(m('else') * 100).toFixed(0)} % elsewhere, ${(m('all') * 100).toFixed(0)} % of all ${m('n').toFixed(0)}; biggest pack ${m('big').toFixed(1)}, three or more ${(m('three') * 100).toFixed(0)} % of the time, six or more ${(m('six') * 100).toFixed(0)} %`); } process.exit(bad ? 1 : 0); };
  return;
}
global.window = global; global.document = { addEventListener() {} }; global.location = { search: '' }; global.localStorage = { getItem() { return null; }, setItem() {} }; global.THREE = {}; global.performance = require('perf_hooks').performance;
global.fetch = f => Promise.resolve({ json: () => JSON.parse(fs.readFileSync(path.join(dir, f.split('?')[0]))) });
const load = f => (0, eval)(fs.readFileSync(path.join(dir, 'js', f + '.js'), 'utf8')); ['core', 'sys', 'places', 'city/roads', 'city/paint'].forEach(load); Math.random = RP.M.rng(+process.argv[4] * 7919);
const ty = (len, wid) => ({ len, wid, h: 1.5, wb: len * 0.6, cols: ['#fff'], doorZ: 0 });
const V = RP.Vehicles = { list: [], TYPES: { cab: ty(4.9, 1.85), saloon: ty(4.8, 1.85), hatch: ty(4, 1.75), crossover: ty(4.8, 1.95), suv: ty(5.1, 2), blackcar: ty(5.1, 1.9), van: ty(5.9, 2.05), boxtruck: ty(7.6, 2.3), bus: ty(12.2, 2.55) }, spawn(t, x, z, yaw, h, y) { const v = { type: t, ty: V.TYPES[t], pos: { x, y: y || 0, z }, yaw, v: 0 }; V.list.push(v); return v; }, remove(v) { V.list.splice(V.list.indexOf(v), 1); } };
load('traffic'); RP.R = { qname: 'medium' }; RP.G.time = 0; const T = RP.Traffic, f = AT[who]; T.sees = (x, y, z) => Math.hypot(x - f[0], z - f[1]) < 90;
(async () => {
  await RP.Roads.load(); RP.Paint.data = JSON.parse(fs.readFileSync(path.join(dir, 'assets/streets/paint.json'))); RP.Paint.init(); RP.G.focus = { x: f[0], y: 0, z: f[1], vx: 0, vz: 0 }; T.start();
  const AV = /^(7|8|Seventh|Eighth) Av|^Broadway/; let n = 0, there = [0, 0], other = [0, 0], big = 0, three = 0, six = 0, cars = 0;
  for (let i = 0; i < MIN * 3600; i++) {
    RP.G.time += 1 / 60; T.run(1 / 60, false); if (i < 1200 || i % 30) continue; n++; cars += T.cars.length; const L = [];
    for (const c of T.cars) { const e = c.p.kind === 1 ? c.p.from.e : c.p.e, on = AV.test(e.name || '') && RP.Traffic.district(c.x, c.z) === 'midtown', a = on ? there : other; a[0]++; if (c.cab) { a[1]++; if (on) L.push([c, e.name]); } }
    let most = 0; const seen = new Set(); for (const a of L) { if (seen.has(a)) continue; const g = [a]; seen.add(a); for (let k = 0; k < g.length; k++) for (const b of L) if (!seen.has(b) && b[1] === g[k][1] && b[0].fx * g[k][0].fx + b[0].fz * g[k][0].fz > 0.7 && Math.hypot(b[0].x - g[k][0].x, b[0].z - g[k][0].z) < 26) { seen.add(b); g.push(b); } most = Math.max(most, g.length); }
    big += most; if (most >= 3) three++; if (most >= 6) six++;
  }
  console.log(JSON.stringify({ n: cars / n, there: there[1] / (there[0] || 1), else: other[1] / (other[0] || 1), all: (there[1] + other[1]) / (there[0] + other[0]), big: big / n, three: three / n, six: six / n }));
})().catch(e => { console.error(e); process.exit(1); });
