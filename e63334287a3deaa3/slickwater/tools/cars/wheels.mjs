/* Wheels: a tyre, a rim carved with its spokes, a brake disc behind. On the x axis, the outside toward +x, its middle at 0. */
import { Bag, place } from './parts.mjs';
import { solid, smin, smax, grad, unit, clamp, sstep, onto, weld, simplify } from './kit.mjs';
const PI = Math.PI;
// o: { R, w (tyre width), rim (rim radius), spokes, kind: 'multi' | 'five' | 'steel' | 'twin' | 'truck' | 'cover', m: material, dark: the pockets' material }
export function wheel(o) {
  const B = new Bag(), R = o.R, h = o.w / 2, r = o.rim, n = 36, bulge = 1.035;
  B.turn([[r - 0.012, h * 0.82], [r + 0.002, h * 0.90], [r + 0.012, h * 0.965], [r + (R - r) * 0.30, h * bulge], [r + (R - r) * 0.58, h * 1.03], [r + (R - r) * 0.80, h * 0.955], [R - 0.012, h * 0.86], [R - 0.003, h * 0.74], [R, h * 0.55], [R, h * 0.24], [R - 0.007, h * 0.235], [R - 0.007, h * 0.16], [R, h * 0.155], [R, -h * 0.155], [R - 0.007, -h * 0.16], [R - 0.007, -h * 0.235], [R, -h * 0.24], [R, -h * 0.55], [R - 0.003, -h * 0.74], [R - 0.02, -h * 0.9], [r + (R - r) * 0.5, -h * 1.02], [r, -h * 0.9]], n,
    ['tyre', 'tyre', 'tyre', 'tyre', 'tyre', 'tyre', 'tyre', 'tread', 'tread', 'tread', 'tread', 'tread', 'tread', 'tread', 'tread', 'tread', 'tread', 'tread', 'tyre', 'tyre', 'tyre']);
  // raised lettering is only a band of slightly different black at this size; a thin rib catches the light instead
  B.turn([[r + (R - r) * 0.44, h * 1.034], [r + (R - r) * 0.455, h * 1.052], [r + (R - r) * 0.47, h * 1.034]], n, 'tyre');
  const N = o.spokes || 10, wave = o.kind === 'twin', off = (o.off == null ? 0.62 : o.off) * h, dish = o.dish == null ? 0.035 : o.dish, sw = o.sw || 0.016, hub = o.hub || 0.072, m = o.m || 'alloy';
  if (o.kind === 'steel' || o.kind === 'truck') {
    const t = o.kind === 'truck'; const p = t ? [[0.0, h * 0.55], [hub * 0.8, h * 0.54], [hub * 0.95, h * 0.45], [hub, h * 0.1], [r * 0.55, h * 0.05], [r * 0.78, -h * 0.05], [r * 0.9, h * 0.2], [r * 0.95, h * 0.75], [r + 0.004, h * 0.93], [r + 0.012, h * 0.9]] : [[0, h * 0.72], [hub * 0.7, h * 0.70], [hub * 0.86, h * 0.58], [hub * 1.1, h * 0.46], [r * 0.52, h * 0.60], [r * 0.66, h * 0.52], [r * 0.80, h * 0.30], [r * 0.90, h * 0.44], [r * 0.95, h * 0.78], [r + 0.004, h * 0.92], [r + 0.012, h * 0.89]]; B.turn(p, n, m);
    const k = t ? 10 : 12; for (let i = 0; i < k; i++) { const a = i / k * 2 * PI, rr = t ? r * 0.66 : r * 0.73, x = t ? h * 0.012 : h * 0.425, rh = t ? 0.032 : 0.017; B.turn([[0, 0.002], [rh, 0.0025]], 12, 'hole', q => { const c = Math.cos(a), s = Math.sin(a), y = rr + q[1]; return [x + q[0] + (t ? (0.66 * r - y) * 0.2 : (0.73 * r - y) * h * 1.57 / r), y * c - q[2] * s, y * s + q[2] * c]; }); }
    for (let i = 0; i < (t ? 10 : 5); i++) { const a = i / (t ? 10 : 5) * 2 * PI + 0.3, rr = t ? r * 0.42 : hub * 0.95 + 0.02; B.turn([[0, 0.016], [0.009, 0.015], [0.011, 0]], 6, t ? 'steel' : 'chrome', place(t ? h * 0.09 : h * 0.5, Math.cos(a) * rr, Math.sin(a) * rr)); }
    return B.finish(38);
  }
  // cast: the barrel, then spokes and hub as one carved piece
  B.turn([[r + 0.012, h * 0.90], [r + 0.003, h * 0.95], [r - 0.006, h * 0.93], [r - 0.014, h * 0.80], [r - 0.022, h * 0.45], [r - 0.03, -h * 0.2], [r - 0.03, -h * 0.8]].map(q => q).reverse(), n, [o.dark || m, o.dark || m, m, m, o.lip || m, o.lip || m]); const fl = B.t; for (const t of fl.slice(-n * 12)) { /* seen from inside the barrel */ }
  B.turn([[0, -0.02], [r * 0.80, -0.02], [r * 0.80, -0.045]], 40, ['disc', 'disc'], place(-h * 0.05, 0, 0)); B.turn([[0, 0.0], [r * 0.40, 0.0], [r * 0.42, -0.03]], 30, 'iron', place(-h * 0.02, 0, 0)); B.turn([[0, 0], [r - 0.03, 0]], 24, 'hole', place(-h * 0.55, 0, 0));
  { const cal = []; for (let i = 0; i <= 8; i++) { const a = -0.55 + i / 8 * 1.1; cal.push([Math.cos(a), Math.sin(a)]); } const R0 = r * 0.60, R1 = r * 0.90, row = (rr, x) => cal.map(c => [x, c[1] * rr, -c[0] * rr]); B.group(); B.sheet([row(R0, h * 0.05), row(R0, h * 0.24), row(R1, h * 0.24), row(R1, -h * 0.05)], o.cal || 'caliper'); }
  const F = (x, y, z) => {   // spokes between hub and rim, thinner to the back, dished
    const rr = Math.hypot(y, z), a = Math.atan2(z, y), step = 2 * PI / N; let g = 9; const front = off + (o.convex ? o.convex * (1 - Math.pow(rr / r, 2)) : 0) - dish * Math.pow(1 - clamp(rr / r, 0, 1), 1.6) * (o.convex ? 0 : 1);
    const spoke = (aa, w0, w1, tw) => { let d = aa - tw * (rr - hub) / r; d = d - step * Math.round(d / step); const w = w0 + (w1 - w0) * clamp((rr - hub) / (r - hub), 0, 1); return Math.abs(Math.sin(clamp(d, -1.5, 1.5)) * rr) - w; };
    if (o.kind === 'five') g = spoke(a, sw * 1.9, sw * 1.35, 0); else if (wave) g = Math.min(spoke(a, sw * 0.8, sw * 0.62, 0.16), spoke(a, sw * 0.8, sw * 0.62, -0.16)); else if (o.kind === 'turbine') g = spoke(a, sw, sw * 1.7, 0.42); else if (o.kind === 'y') { g = Math.min(rr < r * 0.55 ? spoke(a, sw * 1.2, sw * 1.2, 0) : 9, spoke(a - clamp((rr / r - 0.45) * 0.5, 0, 0.4), sw * 0.85, sw * 0.7, 0), spoke(a + clamp((rr / r - 0.45) * 0.5, 0, 0.4), sw * 0.85, sw * 0.7, 0)); } else g = spoke(a, sw, sw * 0.8, 0);
    let s = smax(g + 0.35 * Math.max(0, x - front + 0.012), x - front, 0.008); s = smax(s, front - (o.thick || 0.035) - x, 0.01);   // edges taken off
    let H = smax(rr - hub, x - front - 0.004, 0.012); H = smax(H, front - 0.06 - x, 0.01); s = smin(s, H, 0.022); let rg = smax(Math.abs(rr - (r - 0.012)) - 0.012, x - off - 0.004, 0.006); rg = smax(rg, off - 0.03 - x, 0.006); s = smin(s, rg, 0.014);
    for (let i = 0; i < 5; i++) { const b = i / 5 * 2 * PI + 0.31, q = Math.hypot(y - Math.cos(b) * hub * 0.62, z - Math.sin(b) * hub * 0.62); s = smax(s, -Math.max(q - 0.0105, front - 0.022 - x), 0.004); }
    return smax(s, rr - r + 0.004, 0.004);
  };
  const M = solid(F, [off - 0.12, -r - 0.01, -r - 0.01, off + 0.05 + (o.convex || 0), r + 0.01, r + 0.01], 0.0062), nn = M.p.map(p => unit(grad(F, p, 0.0008)));
  const T = []; for (const t of M.t) { const ax = (nn[t[0]][0] + nn[t[1]][0] + nn[t[2]][0]) / 3; if (ax < -0.35) continue; T.push({ p: t.map(i => M.p[i]), n: t.map(i => nn[i]), m: o.face ? (ax > 0.9 ? o.face : o.dark || m) : m }); }
  let S = simplify(weld(T), o.tris || 1500, 0.0035, { normal: 0.008 }); const back = []; for (let i = 0; i < S.i.length; i += 3) { const v = [S.v[S.i[i]], S.v[S.i[i + 1]], S.v[S.i[i + 2]]]; back.push({ p: v.map(q => q.p), n: v.map(q => q.n), m: v[0].m, w: 0 }); }
  B.turn([[0, 0.006], [0.026, 0.005], [0.030, 0]], 20, o.cap || 'gloss', place(off - dish + (o.convex || 0) + 0.004, 0, 0));
  return B.finish(38).concat(back);
}

// the same wheel from far away: 70 triangles
export function farWheel(o, l) { if (l > 2) { const B = new Bag(); B.turn([[0, o.w * 0.44], [o.rim, o.w * 0.46], [o.R, o.w * 0.44]], 8, ['farrim', 'tyre']); return B.finish(50); } const B = new Bag(), R = o.R, h = o.w / 2, r = o.rim; B.turn([[0, h * 0.4], [r * 0.9, h * 0.55], [r, h * 0.9], [R * 0.97, h * 0.9], [R, 0]], 12, [o.kind === 'steel' ? o.m || 'steel' : 'farrim', 'alloydark', 'tyre', 'tread']); return B.finish(50); }
