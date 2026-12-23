// node tests/licence-check.js: a careful computer driver takes every licence test, at three strengths. Prints the medal
// times to paste into TT in js/career.js, and fails if a test can't be passed or its gold is out of reach.
const B = __dirname + '/../js/'; require(B + 'cars.js'); require(B + 'tracks.js'); require(B + 'core.js'); const FP = require(B + 'career.js'), { DT, clamp } = FP;
let bad = 0; const out = {};
function run(d, skill) {
  let t = FP.track(d.track); const wet = d.wet || 0, grip = 1 - 0.30 * wet;
  if (d.cones) { const ln = new Float32Array(t.n), lk = new Float32Array(t.n), pts = [[d.s0, 0], ...d.cones.map(([s, k]) => [s, k * 2.0]), [d.s1, 0]], at = (s) => { for (let i = 0; i < pts.length - 1; i++) if (s <= pts[i + 1][0]) { const u = clamp((s - pts[i][0]) / (pts[i + 1][0] - pts[i][0]), 0, 1); return pts[i][1] + (pts[i + 1][1] - pts[i][1]) * (0.5 - Math.cos(u * Math.PI) / 2); } return 0; }; for (let i = 0; i < t.n; i++) { const s = i * t.ds > t.L / 2 ? i * t.ds - t.L : i * t.ds, h = 4; ln[i] = at(s); lk[i] = t.k[i] + (at(s + h) - 2 * at(s) + at(s - h)) / (h * h); } t = Object.assign(Object.create(t), t, { ln, lk }); }
  const r = new FP.Race({ trackObj: t, laps: 99, grid: [{ id: d.car, tune: {}, me: true, skill: d.kind === 'stop' ? null : skill, name: 'x' }], grip, seed: 'lic' + skill, count: 0, free: true }), c = r.me, T = new FP.Test(d, t); T.place(c); r.go = true; T.go(c); if (r.ai[0]) { r.ai[0].react = 0; r.ai[0].errT = 1e9; r.ai[0].bias = 0; } if (d.help) for (const k in d.help) c.help[k] = d.help[k];
  let res = null, on = 0; for (let i = 0; i < 120 * 200 && !res; i++) {
    if (d.kind === 'stop') { const need = c.u * c.u / (2 * Math.min(c.s.br, c.s.mu * 9.81) * (0.72 + 0.16 * skill)), left = d.s1 + d.len * 0.45 - c.dist; if (need >= left) on = 1; c.ctl.steer = clamp(-(c.lat) * 0.05 - c.v * 0.05 - FP.wrap(c.h - Math.atan2(t.tx[Math.max(0, c.idx)], t.tz[Math.max(0, c.idx)])) * 2, -1, 1); c.ctl.gas = on ? 0 : 1; c.ctl.brake = !on ? 0 : d.help && d.help.abs === 0 ? 0.55 : left > 1 ? clamp(need / left, 0.2, 1) : 1; if (on && c.u < 1.5 && left > d.len * 0.5) { on = 0; } }
    r.step(); res = T.step(c, r.time); c.hit = 0; } return res || { ok: false, why: 'never' };
}
for (const d of FP.TESTS) { const a = [0.5, 0.8, 1].map((k) => run(d, k)), good = a.filter((q) => q.ok).map((q) => q.t), b = Math.min(...good); if (!good.length) { bad++; console.log(d.id, d.n, 'CANNOT PASS', a.map((q) => q.why).join()); continue; }
  const m = [1.28, 1.12, 1.045].map((k) => Math.ceil(b * k * 10) / 10); out[d.id] = m; const gold = d.t[2] >= b; if (!gold) bad++; console.log(d.id, d.n.padEnd(28), a.map((q) => q.ok ? q.t.toFixed(2) : q.why).join('  ').padEnd(26), 'medals now', d.t.join(' '), ' suggested', m.join(' '), gold ? '' : ' GOLD OUT OF REACH'); }
if (process.argv.includes('print')) console.log(JSON.stringify(out)); console.log(bad ? bad + ' PROBLEMS' : 'All clean.'); process.exit(bad ? 1 : 0);
