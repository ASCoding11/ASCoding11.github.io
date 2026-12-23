// The swing without a browser: node tests/sim.js [hero] [minutes]. A grey city, a bot that wanders its streets, and numbers that say whether moving about works:
// how fast, how high, how long each arc is, how often it touches the road, a wall, or finds nothing to hold.
const fs = require('fs'), vm = require('vm'), path = require('path'), root = path.join(__dirname, '..'), repo = path.join(root, '../..');
const el = () => ({ style: {}, classList: { add() {}, remove() {}, toggle() {} }, addEventListener() {}, getContext: () => null });
const ctx = { console, Math, performance, Float32Array, setTimeout, location: { search: '' }, navigator: {}, document: { addEventListener() {}, createElement: el, getElementById: () => null, createElementNS: el }, localStorage: { getItem: () => null, setItem() {} }, addEventListener() {}, matchMedia: () => ({ matches: false }) };
ctx.window = ctx.self = ctx.globalThis = ctx; vm.createContext(ctx);
const load = f => vm.runInContext(fs.readFileSync(f, 'utf8'), ctx, { filename: f });
load(repo + '/lib/three/r187/three.min.js'); ['core', 'world', 'body', 'lines'].forEach(f => load(root + '/js/' + f + '.js'));
const TL = ctx.TL, M = TL.M, W = TL.W;
function city(seed) { const r = M.rng(seed); W.reset({ x0: -500, x1: 500, z0: -500, z1: 500 });
  for (let i = -5; i < 5; i++) for (let j = -5; j < 5; j++) { const X = i * 90 + 45, Z = j * 74 + 37; for (let a = -1; a <= 1; a += 2) for (let b = -1; b <= 1; b += 2) { const h = 24 + r() * 34 + (r() < .15 ? 25 : 0); W.addBox({ x: X + a * 16.5, z: Z + b * 12.5, y0: 0, y1: h, hx: 16, hz: 12, yaw: 0 }); } } }
module.exports = { TL, city };
if (require.main === module) {
  const heroes = process.argv[2] && process.argv[2] !== 'all' ? [process.argv[2]] : ['marlow', 'dez', 'pip'], mins = +(process.argv[3] || 10);
  for (const who of heroes) {
    city(7); const b = TL.Body(who), r = M.rng(3), n = {}, spd = [], hgt = [], arcs = [], T0 = {}; let good = 0, rel = 0, worst = 0, stuck = 0, wp = null, dir = 0, tArc = 0, nan = false;
    b.ev = (k, x, y) => { n[k] = (n[k] || 0) + 1; if (k === 'throw') tArc = t; if (k === 'release') { arcs.push(t - tArc); good += x; rel++; } }; b.place(0, 50, 0, 0); b.c.set(0, 40, 0); b.mode = 'air';
    let ix = 0, iz = 0, hd = [0, 1], t = 0, still = 0; const next = () => { const o = [[0, 1], [1, 0], [0, -1], [-1, 0]].filter(d => !(d[0] === -hd[0] && d[1] === -hd[1]) && Math.abs(ix + d[0]) < 5 && Math.abs(iz + d[1]) < 5); hd = r() < .6 && o.some(d => d[0] === hd[0] && d[1] === hd[1]) ? hd : o[Math.floor(r() * o.length)]; ix += hd[0]; iz += hd[1]; wp = [ix * 90, iz * 74]; }; next();
    const N = mins * 3600; for (let i = 0; i < N; i++) { t = i / 60; let dx = wp[0] - b.c.x, dz = wp[1] - b.c.z, d = Math.hypot(dx, dz); if (d < 20) { next(); continue; } const m = b.mode; T0[m] = (T0[m] || 0) + 1; b.ctl.x = dx / d; b.ctl.z = dz / d; b.ctl.look.set(dx / d, .1, dz / d); b.ctl.line = true;
      if (m === 'ground' && b.t > .15) b.ctl.jump = true; if (m === 'wall' && b.t > .9) b.ctl.jump = true; const e0 = .5 * b.v.lengthSq() + b.K.grav * b.c.y; b.step(1 / 60); const jump = b.c.distanceTo(b.pc); worst = Math.max(worst, jump); if (!isFinite(b.c.x)) { nan = true; break; } spd.push(b.v.length()); hgt.push(b.c.y); if (b.v.length() < 2) { still++; if (still > 120) { stuck++; still = 0; b.c.set(0, 40, 0); } } else still = 0; }
    const q = (a, p) => { const s = a.slice().sort((x, y) => x - y); return +s[Math.floor(p * (s.length - 1))].toFixed(1); }, tot = Object.values(T0).reduce((a, b) => a + b);
    console.log(who, nan ? 'NAN!' : '', 'speed 5/50/95%', q(spd, .05), q(spd, .5), q(spd, .95), '| height', q(hgt, .05), q(hgt, .5), q(hgt, .95), '| arc s', q(arcs, .1), q(arcs, .5), q(arcs, .9), '| time', Object.entries(T0).map(([k, v]) => k + ' ' + (v / tot * 100).toFixed(0) + '%').join(' '), '| biggest step', worst.toFixed(2), 'stuck', stuck, JSON.stringify(n));
  }
}
