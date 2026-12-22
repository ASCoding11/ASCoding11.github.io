/*
 * Updraft: the climber. Shapes for the jointed figure in index.html (makeAvatar) and for every look in gear.js.
 *
 * A figure is a list of parts on its joints: b.box(joint, [x, y, z], [w, h, d], colour, turn, tag) and so on; the joints
 * and tags are listed in gear.js. This file turns a list into one coloured mesh per joint.
 *
 * The parts of a look are still written for the plain figure of boxes and tubes the game began with: a chest .4 wide with
 * a flat front at z .12, arms .058 thick, and so on (OLD below). `fit` moves anything lying on that plain body onto the
 * real one, so a strap, a stripe, a belt or a coat follows the chest, back, sleeve or trouser leg it's on. Things that
 * stand well away from the body (a backpack, a wheel) stay where they were put.
 *
 * Looks only. The climber you collide with is UpCore's capsule, which never reads any of this.
 */
window.UpClimber = function (X) {
  'use strict';
  const { THREE, MK, hi } = X, PI = Math.PI, TAU = PI * 2;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
  const Q = (n) => hi ? n : Math.max(6, Math.round(n * 0.66));

  // ---------- the body: [y, half width, front, back, squareness, how far forward] from bottom to top ----------
  const TORSO = [[-0.035, 0.148, 0.098, 0.1, 2.7, 0], [0.03, 0.156, 0.107, 0.102, 2.7, 0], [0.15, 0.165, 0.114, 0.103, 2.8, 0], [0.27, 0.186, 0.124, 0.112, 2.9, 0], [0.36, 0.2, 0.125, 0.118, 2.9, 0], [0.425, 0.207, 0.114, 0.115, 2.7, -0.002], [0.467, 0.19, 0.094, 0.1, 2.4, -0.004], [0.496, 0.135, 0.074, 0.084, 2.2, -0.006], [0.518, 0.086, 0.062, 0.07, 2, -0.006], [0.54, 0.058, 0.05, 0.056, 2, -0.004]];
  const HIPS = [[-0.13, 0.05, 0.05, 0.056, 2.2, 0], [-0.1, 0.11, 0.076, 0.088, 2.3, 0], [-0.05, 0.158, 0.098, 0.11, 2.5, 0], [0, 0.168, 0.106, 0.11, 2.6, 0], [0.06, 0.158, 0.104, 0.102, 2.7, 0]];
  const ARM = [[-0.285, 0.05, 0.052, 0.052, 2, 0], [-0.21, 0.0525, 0.056, 0.055, 2, 0], [-0.12, 0.058, 0.062, 0.06, 2, 0], [-0.045, 0.065, 0.069, 0.067, 2, 0], [0.005, 0.067, 0.07, 0.069, 2, 0, -0.004], [0.032, 0.058, 0.06, 0.06, 2, 0, -0.012], [0.048, 0.042, 0.042, 0.042, 2, 0, -0.024]];
  const FORE = [[-0.25, 0.031, 0.036, 0.034, 2, 0], [-0.2, 0.036, 0.041, 0.038, 2, 0], [-0.12, 0.045, 0.048, 0.046, 2, 0], [-0.05, 0.0495, 0.053, 0.05, 2, 0], [0, 0.047, 0.049, 0.05, 2, 0], [0.03, 0.03, 0.032, 0.032, 2, 0]];
  const THIGH = [[-0.42, 0.064, 0.067, 0.063, 2.1, 0], [-0.33, 0.069, 0.073, 0.068, 2.1, 0], [-0.2, 0.077, 0.081, 0.078, 2.1, 0], [-0.09, 0.087, 0.094, 0.097, 2.1, 0], [-0.01, 0.086, 0.099, 0.105, 2.2, 0], [0.04, 0.07, 0.085, 0.092, 2.1, 0]];
  const SHIN = [[-0.385, 0.058, 0.06, 0.063, 2, 0], [-0.33, 0.057, 0.058, 0.064, 2, 0], [-0.22, 0.058, 0.057, 0.069, 2, 0], [-0.11, 0.061, 0.06, 0.074, 2, 0], [-0.03, 0.063, 0.069, 0.065, 2, 0], [0.02, 0.05, 0.058, 0.052, 2, 0]];
  // the plain body the looks were drawn on: a box's half sizes, or a tube's thickness
  const OLD = { spine: { R: TORSO, w: 0.2, d: 0.12, y0: 0, y1: 0.475 }, hips: { R: HIPS, w: 0.17, d: 0.11, y0: 0, y1: 0.06 }, arm: { R: ARM, r: 0.058, y0: -0.285, y1: 0.005 }, fore: { R: FORE, r: 0.05, y0: -0.25, y1: 0 }, thigh: { R: THIGH, r: 0.078, y0: -0.42, y1: 0 }, shin: { R: SHIN, r: 0.066, y0: -0.385, y1: -0.03 } };
  for (const s of ['L', 'R']) for (const k of ['arm', 'fore', 'thigh', 'shin']) OLD[k + s] = OLD[k];
  const row = [0, 0, 0, 0, 0, 0];
  function rowAt(R, y) { let i = 0; while (i < R.length - 2 && R[i + 1][0] < y) i++; const a = R[i], b = R[i + 1], t = clamp((y - a[0]) / (b[0] - a[0]), 0, 1); for (let k = 0; k < 6; k++) row[k] = lerp(a[k], b[k], t); return row; }
  // from the plain body to the real one
  // (on: which way a flat piece on an arm or leg lies, so it can be wrapped round it: 'x' on the side, 'z' on the front)
  function fit(o, p, wrap) {
    if (wrap) { const a = (wrap === 'x' ? p[2] : p[0]) / o.r, q = wrap === 'x' ? p[0] : p[2], s = q < 0 ? -1 : 1, c = Math.cos(a) * Math.abs(q), t = Math.sin(a) * Math.abs(q); p = wrap === 'x' ? [s * c, p[1], t] : [t, p[1], s * c]; }
    const x = p[0], z = p[2], r = rowAt(o.R, clamp(p[1], o.y0, o.y1)), u = o.w ? x / o.w : x / o.r, v = o.w ? z / o.d : z / o.r, m = o.w ? Math.max(Math.abs(u), Math.abs(v)) : Math.hypot(u, v);
    if (m < 1e-5) return p; const far = o.w ? smooth(1.45, 2.1, m) : smooth(1.7, 2.4, m); if (far >= 1) return p;
    const a = u / m, b = v / m, d = b > 0 ? r[2] : r[3], s = o.w ? Math.pow(Math.pow(Math.abs(a), r[4]) + Math.pow(Math.abs(b), r[4]), -1 / r[4]) : 1;
    const out = o.w ? m : m < 1 ? m : 1 + (m - 1) * o.r / ((r[1] + d) / 2);   // what stood 5 mm off the old body stands 5 mm off this one
    return [lerp(a * s * r[1] * out, x, far), p[1], lerp(b * s * d * out + r[5], z, far)];
  }

  // ---------- shapes, made once ----------
  const memo = {}, once = (k, f) => memo[k] || (memo[k] = f());
  const rings = (R, w, f) => R.map((r) => ({ y: r[0], x: r[6] || 0, z: r[5], w: r[1] * (w || 1), f: r[2] * (f || w || 1), b: r[3] * (f || w || 1), n: r[4] }));
  const tone = (g, fn) => MK.paint(g, (x, y, z, nx, ny, nz) => { const t = fn(x, y, z, nx, ny, nz); return t.length ? t : [t, t, t]; });
  const under = (ny) => ny < 0 ? 1 + 0.22 * ny : 1;
  const S = {
    torso: () => tone(MK.loft(rings(TORSO), { seg: Q(22), sub: 1, cap: ['flat', 'none'] }), (x, y, z, nx, ny) => (0.98 + 0.05 * smooth(0.1, 0.45, y) - 0.2 * smooth(0.6, 1, Math.abs(nx)) * smooth(0.06, 0.2, y) * smooth(0.46, 0.3, y)) * under(ny)),
    // what's under a jacket: the hem and the collar
    hem: () => MK.band(rings(TORSO), 0.02, 0.115, 0.006, { seg: Q(22) }),
    collar: () => MK.loft([{ y: 0.498, z: -0.004, w: 0.1, f: 0.076, b: 0.083 }, { y: 0.522, z: -0.002, w: 0.083, f: 0.072, b: 0.076 }, { y: 0.556, z: 0, w: 0.076, f: 0.071, b: 0.072 }, { y: 0.561, z: 0, w: 0.069, f: 0.064, b: 0.066 }, { y: 0.535, z: -0.002, w: 0.062, f: 0.056, b: 0.058 }], { seg: Q(16), sub: 1, cap: 'none' }),
    hips: () => tone(MK.loft(rings(HIPS), { seg: Q(18), sub: 1, cap: 'round' }), (x, y, z, nx, ny) => 1 - 0.3 * smooth(-0.07, -0.15, y) * smooth(0.09, 0.02, Math.abs(x))),
    arm: () => tone(MK.loft(rings(ARM), { seg: Q(12), sub: 1 }), (x, y, z, nx) => 1 - 0.16 * smooth(0.2, 1, -nx) * smooth(-0.28, -0.05, y)),
    fore: () => MK.loft(rings(FORE), { seg: Q(12), sub: 1 }),
    sleeve: () => MK.loft(rings(FORE, 1.12), { seg: Q(12), sub: 1, cap: ['none', 'round'] }),
    cuff: () => MK.band(rings(FORE, 1.12), 0.02, 0.17, 0.005, { seg: Q(12) }),
    thigh: () => tone(MK.loft(rings(THIGH), { seg: Q(14), sub: 1 }), (x, y, z, nx) => 1 - 0.24 * smooth(0.2, 1, -nx) * smooth(-0.4, -0.12, y) * smooth(0.02, -0.06, y)),
    shin: () => MK.loft(rings(SHIN), { seg: Q(14), sub: 1, cap: ['flat', 'round'] }),
    // the head: a full crown, cheeks, a narrower jaw and chin
    head: () => tone(MK.blob(Q(22), Q(15), headAt), (x, y, z, nx, ny, nz) => { const c = bump(Math.abs(x) - 0.075, 0.034) * bump(y - 0.088, 0.032) * smooth(0.05, 0.1, z); return [1 + 0.02 * c, 1 - 0.13 * c, 1 - 0.16 * c].map((k) => k * under(ny)); }),
    neck: () => tone(MK.loft([{ y: -0.06, z: -0.006, w: 0.058, f: 0.052, b: 0.056 }, { y: 0, z: 0, w: 0.051, f: 0.047, b: 0.052 }, { y: 0.06, z: 0.004, w: 0.053, f: 0.04, b: 0.056 }], { seg: Q(14), sub: 1, cap: 'none' }), (x, y) => lerp(0.94, 0.78, smooth(-0.03, 0.03, y))),
    ears: () => MK.join([-1, 1].map((s) => tone(MK.at(MK.blob(8, 7, (d) => [d[0] * 0.013, d[1] * 0.032 * (1 - 0.16 * smooth(0, -1, d[1])), d[2] * 0.023]), s * 0.137, 0.125, -0.006, 0.1, s * 0.42, 0), (x, y, z, nx, ny, nz) => nz > 0.2 ? [0.96, 0.84, 0.8] : 1))),
    nose: () => tone(MK.blob(10, 8, (d) => [d[0] * (0.0125 + 0.009 * smooth(0.5, -0.7, d[1])), 0.112 + d[1] * 0.027, 0.139 + d[2] * (0.009 + 0.016 * smooth(0.9, -0.5, d[1]))]), (x, y, z, nx, ny) => [1.02, 0.93 + 0.04 * ny, 0.9 + 0.05 * ny]),
    mouth: () => MK.tube([[-0.034, 0.0665, 0.1295], [-0.018, 0.0575, 0.1395], [0.018, 0.0575, 0.1395], [0.034, 0.0665, 0.1295]], [0.0026, 0.0056, 0.0056, 0.0026], 6),
    white: () => eye(0.0265, 0.03, 0.013, 0.05, 0.133, 0.1265, 0.3), iris: () => eye(0.0158, 0.0196, 0.0075, 0.0485, 0.132, 0.137, 0.26, 10), pupil: () => eye(0.0088, 0.0112, 0.0042, 0.048, 0.1325, 0.1425, 0.24, 7), glint: () => MK.join([-1, 1].map((s) => MK.at(MK.ball(0.0042, 0.0046, 0.0024, 6), s * 0.048 + 0.0052, 0.1385, 0.1456))),
    // upper eyelids, so the eyes look calm rather than startled
    lids: () => MK.join([-1, 1].map((s) => MK.at(MK.blob(hi ? 12 : 8, 6, (d) => [d[0] * 0.029, Math.max(d[1], 0.3 - 0.18 * Math.max(0, d[2])) * 0.0325, d[2] * (d[1] > 0.2 ? 0.0158 : 0.005)]), s * 0.05, 0.133, 0.1265, 0, s * 0.3, s * -0.05))),
    brows: () => MK.join([-1, 1].map((s) => MK.tube([[s * 0.026, 0.171, 0.1395], [s * 0.052, 0.1785, 0.1335], [s * 0.077, 0.17, 0.1195]], [0.0052, 0.0066, 0.003], 5, { sub: 2 }))),
    // hair all over, and only what shows under a hat
    hair: () => hairG(false), hairlow: () => hairG(true),
    hand: () => {   // palm to the leg, thumb forward, fingers a little curled (this is the left one; the right is its mirror)
      const L = [MK.loft([{ y: -0.236, w: 0.028, f: 0.034, b: 0.032 }, { y: -0.262, x: 0, w: 0.0235, f: 0.041, b: 0.037, n: 2.4 }, { y: -0.3, x: -0.003, w: 0.0215, f: 0.045, b: 0.041, n: 2.6 }, { y: -0.318, x: -0.006, w: 0.018, f: 0.042, b: 0.039, n: 2.6 }], { seg: Q(10), sub: 1 })];
      if (hi) for (let k = 0; k < 4; k++) { const z = 0.0315 - k * 0.0208, l = [0.042, 0.05, 0.046, 0.036][k]; L.push(MK.tube([[-0.005, -0.306, z], [-0.012, -0.314 - l * 0.5, z * 0.97], [-0.028, -0.314 - l, z * 0.92]], [0.0118, 0.011, 0.0088], 6, { sub: 1 })); }
      else L.push(MK.loft([{ y: -0.31, x: -0.006, w: 0.012, f: 0.04, b: 0.038, n: 3 }, { y: -0.36, x: -0.026, w: 0.009, f: 0.033, b: 0.031, n: 3 }], { seg: 8, sub: 1 }));
      L.push(MK.tube([[-0.002, -0.255, 0.03], [-0.012, -0.285, 0.055], [-0.02, -0.318, 0.058]], [0.0155, 0.0135, 0.0098], 6, { sub: 1 })); return MK.join(L.map((g) => tone(g, (x, y, z, nx) => nx < -0.3 ? 0.93 : 1)));
    },
    // a walking boot: the leather, the sole, the laces. It fills the plain figure's foot, .12 x .075 x .25 about (0, -.42, .05)
    boot: () => tone(MK.join([MK.loft([{ z: -0.071, y: -0.418, w: 0.033, f: 0.036, b: 0.022, n: 2.4 }, { z: -0.055, y: -0.418, w: 0.049, f: 0.056, b: 0.024, n: 2.5 }, { z: 0, y: -0.418, w: 0.051, f: 0.054, b: 0.024, n: 2.4 }, { z: 0.045, y: -0.418, w: 0.05, f: 0.036, b: 0.024, n: 2.4 }, { z: 0.09, y: -0.42, w: 0.056, f: 0.022, b: 0.022, n: 2.4 }, { z: 0.14, y: -0.422, w: 0.054, f: 0.018, b: 0.02, n: 2.4 }, { z: 0.166, y: -0.426, w: 0.034, f: 0.01, b: 0.014, n: 2.3 }], { axis: 'z', seg: Q(14), sub: 1 }), MK.loft([{ y: -0.41, z: -0.012, w: 0.049, f: 0.056, b: 0.058 }, { y: -0.355, z: -0.014, w: 0.053, f: 0.052, b: 0.056 }, { y: -0.342, z: -0.014, w: 0.054, f: 0.054, b: 0.057 }], { seg: Q(12), sub: 1, cap: ['none', 'flat'] })]), (x, y, z, nx, ny) => 0.9 + 0.12 * Math.max(0, ny)),
    sole: () => MK.loft([{ z: -0.078, y: -0.443, w: 0.03, f: 0.0125, b: 0.0145, n: 3 }, { z: -0.06, y: -0.443, w: 0.053, f: 0.0125, b: 0.0145, n: 4 }, { z: 0.03, y: -0.443, w: 0.051, f: 0.0125, b: 0.0145, n: 4 }, { z: 0.09, y: -0.443, w: 0.061, f: 0.0125, b: 0.0145, n: 4 }, { z: 0.145, y: -0.441, w: 0.057, f: 0.015, b: 0.0155, n: 4 }, { z: 0.176, y: -0.438, w: 0.03, f: 0.014, b: 0.0145, n: 3 }], { axis: 'z', seg: Q(12), sub: 1 }),
    laces: () => { const L = [MK.at(cube(0.044, 0.009, 0.05), 0, -0.3945, 0.068, 0.44)]; if (hi) for (let i = 0; i < 3; i++) L.push(MK.at(cube(0.064, 0.0052, 0.0062), 0, -0.3825 - i * 0.0078, 0.05 + i * 0.0168, 0.44, (i % 2 ? 1 : -1) * 0.16)); return tone(MK.join(L), () => 1); },
    foot: () => { const L = [MK.loft([{ z: -0.062, y: -0.428, w: 0.024, f: 0.026, b: 0.018 }, { z: -0.045, y: -0.428, w: 0.036, f: 0.05, b: 0.022 }, { z: 0, y: -0.428, w: 0.036, f: 0.05, b: 0.022 }, { z: 0.05, y: -0.428, w: 0.041, f: 0.026, b: 0.022 }, { z: 0.11, y: -0.436, w: 0.047, f: 0.014, b: 0.014, n: 2.4 }, { z: 0.13, y: -0.438, w: 0.043, f: 0.01, b: 0.012, n: 2.4 }], { axis: 'z', seg: Q(12), sub: 2 }), MK.loft([{ y: -0.42, z: -0.012, w: 0.036, f: 0.036, b: 0.042 }, { y: -0.36, z: -0.012, w: 0.036, f: 0.036, b: 0.04 }], { seg: Q(10), sub: 1, cap: 'none' })]; for (let i = 0; i < 5; i++) L.push(MK.at(MK.ball([0.0135, 0.0105, 0.0098, 0.0092, 0.0084][i], 0.01, 0.017, 7), -0.031 + i * 0.0158 + (i ? 0.003 : 0), -0.44, 0.142 - i * 0.0055)); return tone(MK.join(L), (x, y, z, nx, ny) => under(ny)); },
    // a cap that covers the head, with a curved peak
    cap: () => { const L = [MK.blob(Q(22), Q(12), (d) => { const p = headAt([d[0], Math.max(d[1], 0.02 + 0.26 * d[2]), d[2]]), k = 1.08; return [p[0] * k, 0.14 + (p[1] - 0.14) * 1.07 + 0.006, p[2] * k - 0.002]; })]; return tone(MK.join(L), (x, y, z, nx, ny) => { const a = Math.atan2(x, z), s = Math.abs(((a / TAU * 6 + 6) % 1) - 0.5) * 2; return (0.97 + 0.05 * ny) * (y > 0.2 && s > 0.94 ? 0.86 : 1) * 1; }); },
    peak: () => { const nu = Q(14), nv = 4, P = [], I = []; for (const f of [0, 1]) for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const a = (i / nu * 2 - 1) * 1.02, k = j / nv, out = k * 0.098 * Math.pow(Math.max(0, Math.cos(a * 1.5)), 0.6), r = 0.139 + out, x = Math.sin(a) * r, z = Math.cos(a) * (r + 0.006); P.push(x, 0.2 - f * 0.009 * (1 - k * 0.5) - 0.24 * out - 1.9 * x * x, z); } const n = (nv + 1) * (nu + 1); for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; I.push(a, c, d, a, d, b, a + n, d + n, c + n, a + n, b + n, d + n); } for (let i = 0; i < nu; i++) { const a = nv * (nu + 1) + i; I.push(a, a + n, a + n + 1, a, a + n + 1, a + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setIndex(I); g.computeVertexNormals(); return tone(g, (x, y, z, nx, ny) => ny < 0 ? 0.72 : 1.02); },
    // a three-cornered hat: a wide brim turned up on three sides, one corner to the front
    tricorn: () => { const nu = Q(36), P = [], I = [], row = (f) => { for (let i = 0; i < nu; i++) { const a = i / nu * TAU, k = 0.5 + 0.5 * Math.cos(a * 3), q = f(Math.pow(k, 1.6), a); P.push(Math.sin(a) * q[0], q[1], Math.cos(a) * q[0]); } }; row(() => [0.148, 0.2]); row((k) => [lerp(0.166, 0.205, k), lerp(0.215, 0.196, k)]); row((k) => [lerp(0.18, 0.285, k), lerp(0.325, 0.225, k)]); row((k) => [lerp(0.172, 0.28, k), lerp(0.328, 0.232, k)]); row((k) => [lerp(0.155, 0.2, k), lerp(0.225, 0.206, k)]); row(() => [0.146, 0.235]); row(() => [0.144, 0.3]); row(() => [0.1, 0.338]); row(() => [0.001, 0.345]); for (let r = 0; r < 8; r++) for (let i = 0; i < nu; i++) { const a = r * nu + i, b = r * nu + (i + 1) % nu; I.push(a, b, b + nu, a, b + nu, a + nu); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setIndex(I); g.computeVertexNormals(); return tone(g, (x, y, z, nx, ny) => under(ny)); },
    tricorntrim: () => { const P = []; for (let i = 0; i <= 48; i++) { const a = i / 48 * TAU, k = Math.pow(0.5 + 0.5 * Math.cos(a * 3), 1.6), r = lerp(0.177, 0.284, k); P.push([Math.sin(a) * r, lerp(0.328, 0.23, k), Math.cos(a) * r]); } return MK.tube(P, 0.0065, 5, { straight: true }); },
    // two dark lenses, a bridge and arms
    shades: () => MK.join([-1, 1].map((s) => tone(MK.at(MK.blob(hi ? 14 : 8, 8, (d) => { const n = Math.pow(Math.pow(Math.abs(d[0]), 3) + Math.pow(Math.abs(d[1]), 3) + 1e-6, -1 / 3) * Math.hypot(d[0], d[1]); return [d[0] * n * 0.038, d[1] * n * (d[1] < 0 ? 0.031 : 0.024), d[2] * 0.012]; }), s * 0.05, 0.135, 0.1425, 0, s * 0.26, 0), (x, y, z, nx, ny) => 1 + 1.6 * Math.max(0, ny))).concat([MK.at(MK.box(0.034, 0.009, 0.01, 0.003), 0, 0.146, 0.151)], [-1, 1].map((s) => MK.at(MK.box(0.009, 0.011, 0.135, 0.003), s * 0.117, 0.146, 0.068, 0, s * -0.36, 0)))),
    patch: () => MK.at(MK.ball(0.034, 0.033, 0.013, 12), 0.05, 0.131, 0.137, 0, 0.3, 0), patchband: () => MK.at(MK.band([{ y: -0.02, w: 0.139, f: 0.146, b: 0.15 }, { y: 0.02, w: 0.139, f: 0.146, b: 0.15 }], 0.32, 0.68, 0.004, { seg: Q(24) }), 0, 0.158, 0, -0.06, 0, 0.36),
    // the legs of a pair of shorts, over the top of a bare leg
    short: () => MK.band(rings(THIGH, 1.05), 0.74, 1, 0.003, { seg: Q(14) }),
    // a helmet's window, for a round helmet of radius 1: a tall one and a slot
    visor: () => visorG(1.02, 0.72), slot: () => visorG(1.08, 0.4),
    button: () => MK.ball(0.013, 0.008, 0.013, 8),
    // the climbing pack: a tall sack with a lid, a front pocket, side pockets and straps; its middle is (0, .27, -.19)
    sack: () => tone(MK.join([MK.loft([{ y: 0.09, z: -0.185, w: 0.115, f: 0.06, b: 0.062, n: 3 }, { y: 0.13, z: -0.188, w: 0.14, f: 0.07, b: 0.076, n: 3.2 }, { y: 0.27, z: -0.19, w: 0.15, f: 0.074, b: 0.084, n: 3.2 }, { y: 0.385, z: -0.19, w: 0.142, f: 0.072, b: 0.076, n: 3 }], { seg: Q(18), sub: 1 }), MK.at(MK.box(0.2, 0.15, 0.05, 0.02), 0, 0.2, -0.278), MK.at(MK.box(0.055, 0.14, 0.1, 0.018), 0.152, 0.17, -0.19), MK.at(MK.box(0.055, 0.14, 0.1, 0.018), -0.152, 0.17, -0.19)]), (x, y, z, nx, ny) => (0.93 + 0.08 * smooth(0.1, 0.4, y)) * under(ny)),
    lid: () => MK.loft([{ y: 0.375, z: -0.193, w: 0.149, f: 0.079, b: 0.088, n: 3 }, { y: 0.402, z: -0.194, w: 0.15, f: 0.08, b: 0.09, n: 3 }, { y: 0.428, z: -0.192, w: 0.125, f: 0.066, b: 0.07, n: 2.6 }], { seg: Q(18), sub: 1, cap: ['flat', 'round'] }),
    straps: () => { const L = []; for (const s of [-1, 1]) L.push(ribbon([[s * 0.104, 0.165, 0.112], [s * 0.105, 0.24, 0.1245], [s * 0.1, 0.36, 0.1265], [s * 0.092, 0.44, 0.106], [s * 0.09, 0.488, 0.05], [s * 0.09, 0.497, -0.02], [s * 0.09, 0.47, -0.09], [s * 0.09, 0.4, -0.125]], 0.021, 0.008), ribbon([[s * 0.106, 0.17, 0.113], [s * 0.15, 0.115, 0.08], [s * 0.167, 0.085, 0], [s * 0.14, 0.09, -0.12]], 0.011, 0.006)); L.push(ribbon([[-0.1, 0.33, 0.131], [0, 0.327, 0.136], [0.1, 0.33, 0.131]], 0.0075, 0.005, true)); return MK.join(L); },
    webbing: () => { const L = []; for (const s of [-1, 1]) L.push(ribbon([[s * 0.075, 0.435, -0.2], [s * 0.076, 0.41, -0.287], [s * 0.076, 0.33, -0.279], [s * 0.076, 0.28, -0.303]], 0.011, 0.005)); L.push(MK.tube([[-0.03, 0.43, -0.13], [-0.024, 0.47, -0.125], [0.024, 0.47, -0.125], [0.03, 0.43, -0.13]], 0.006, 5)); return MK.join(L); },
    buckles: () => MK.join([-1, 1].map((s) => MK.at(cube(0.03, 0.018, 0.01), s * 0.076, 0.345, -0.284, -0.1)).concat([MK.at(cube(0.03, 0.02, 0.012), 0, 0.327, 0.14)])),
    roll: () => tone(MK.at(MK.turn([[0, -0.166], [0.05, -0.166], [0.066, -0.157], [0.0705, -0.14], [0.0705, 0.14], [0.066, 0.157], [0.05, 0.166], [0, 0.166]], Q(16)), 0, 0.485, -0.195, 0, 0, PI / 2), (x, y, z) => { const r = Math.hypot(y - 0.485, z + 0.195); return Math.abs(x) > 0.155 ? (Math.sin(r * 330 + Math.atan2(y - 0.485, z + 0.195)) > 0 ? 0.74 : 1) : 1; }),
    rollband: () => MK.join([-1, 1].map((s) => MK.at(MK.turn([[0.071, -0.011], [0.0745, -0.009], [0.0745, 0.009], [0.071, 0.011]], Q(16)), s * 0.076, 0.485, -0.195, 0, 0, PI / 2))),
    rope: () => { const P = []; for (let i = 0; i <= 30; i++) { const a = i / 30 * TAU * 3, k = i / 30; P.push([0.176 + 0.02 * k, 0.245 + Math.sin(a) * 0.075, -0.2 + Math.cos(a) * 0.042]); } return MK.join([MK.tube(P, 0.0085, 4, { straight: true }), MK.tube([[0.178, 0.33, -0.2], [0.2, 0.285, -0.2], [0.2, 0.2, -0.2], [0.178, 0.155, -0.2]], 0.011, 5, { sub: 1 })]); },
    zip: () => ribbon([[0, -0.03, 0.1005], [0, 0.03, 0.109], [0, 0.15, 0.1165], [0, 0.27, 0.1265], [0, 0.36, 0.1275], [0, 0.43, 0.113], [0, 0.475, 0.0885], [0, 0.505, 0.0665]], 0.0075, 0.004),
    pockets: () => MK.join([-1, 1].map((s) => ribbon([[s * 0.142, 0.045, 0.072], [s * 0.125, 0.1, 0.094], [s * 0.112, 0.145, 0.104]], 0.006, 0.004))),
    badge: () => MK.at(MK.slab([[-0.024, -0.014], [-0.008, 0.016], [-0.001, 0.004], [0.007, 0.012], [0.024, -0.014]], 0.006, 0.0015), 0.088, 0.355, 0.1235, -0.05, 0.16, 0),
    buckle: () => MK.at(MK.box(0.044, 0.034, 0.012, 0.004), 0, 0.052, 0.112), belt: () => MK.band(rings(HIPS), 0.86, 1.02, 0.006, { seg: Q(18) })
  };
  function visorG(a, e) {
    const nu = Q(20), nv = Q(10), P = [], I = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu * 2 - 1, v = j / nv * 2 - 1, k = Math.pow(1 - Math.pow(Math.abs(u), 3.2), 1 / 3.2), x = u * a, y = v * e * (0.25 + 0.75 * k) - 0.05, r = 1.004 + 0.034 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 4)) * Math.max(0, 1 - Math.pow(Math.abs(v), 4)), 0.35); P.push(Math.sin(x) * Math.cos(y) * r, Math.sin(y) * r, Math.cos(x) * Math.cos(y) * r); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const q = j * (nu + 1) + i, b = q + 1, c = q + nu + 1, d = c + 1; I.push(q, b, d, q, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setIndex(I); g.computeVertexNormals(); return tone(g, (x, y, z) => { const s = smooth(0.1, 0.55, y + 0.35 * x) * smooth(0.95, 0.6, y + 0.35 * x); return 0.86 + 0.75 * s; });   // the sky, caught in the glass
  }
  function cube(w, h, d) { const g = new THREE.BoxGeometry(w, h, d); g.deleteAttribute('uv'); return g; }
  function bump(x, w) { const t = clamp(1 - (x / w) * (x / w), 0, 1); return t * t; }
  function eye(rx, ry, rz, x, y, z, turn, n) { return MK.join([-1, 1].map((s) => MK.at(MK.ball(rx, ry, rz, hi ? n || 12 : 7), s * x, y, z, 0, s * turn, 0))); }
  function headAt(d) {
    const x0 = d[0], y0 = d[1], z0 = d[2], dn = Math.max(0, -y0), full = y0 > 0 ? Math.pow(Math.max(0.05, Math.hypot(x0, z0)), -0.2) : 1;
    let x = x0 * 0.1345 * full, y = y0 * (y0 > 0 ? 0.152 : 0.14), z = z0 * (z0 > 0 ? 0.14 : 0.143) * full;
    x *= 1 - 0.3 * dn * dn; if (z0 > 0) z *= 1 - 0.1 * dn * dn; else z *= 1 - 0.4 * smooth(0.15, 0.95, dn);
    if (z0 > 0) { z += 0.014 * smooth(0.5, 0.95, dn) * smooth(0.1, 0.7, z0); const a = Math.abs(x0); z -= 0.0075 * bump(a - 0.4, 0.26) * bump(y0 + 0.03, 0.22); x += Math.sign(x0) * 0.005 * bump(a - 0.7, 0.3) * bump(y0 + 0.38, 0.3); }
    return [x, 0.14 + y, z];
  }
  function hairG(low) {
    const inside = new Set(); let at = 0, g = MK.blob(Q(24), Q(16), (d) => {
      const p = headAt(d), a = Math.abs(Math.atan2(d[0], d[2])) / PI, line = lerp(0.56, lerp(0.34, -0.6, smooth(0.42, 0.72, a)), smooth(0.12, 0.42, a)), side = bump(a - 0.4, 0.09) * smooth(-0.42, -0.3, d[1]);
      const on = Math.max(smooth(line - 0.1, line + 0.05, d[1]), smooth(0.1, 0.6, side)); let k = lerp(0.95, 1.055 + 0.055 * smooth(0.2, 0.9, d[1]) + 0.012 * Math.sin(a * 31 + d[1] * 5), on); if (low) k = d[1] > 0.66 ? 0.95 : Math.min(k, 1.055); if (k < 0.97) inside.add(at); at++;
      return [p[0] * k, 0.14 + (p[1] - 0.14) * k, p[2] * k];
    });
    const ix = Array.from(g.index.array), keep = []; for (let i = 0; i < ix.length; i += 3) if (!(inside.has(ix[i]) && inside.has(ix[i + 1]) && inside.has(ix[i + 2]))) keep.push(ix[i], ix[i + 1], ix[i + 2]); g.setIndex(keep);   // what's inside the head isn't drawn
    return tone(g, (x, y, z, nx, ny) => (0.86 + 0.2 * smooth(-0.2, 1, ny)) * (0.95 + 0.07 * Math.sin(Math.atan2(x, z) * 17)));
  }
  // a flat strap along a line; its flat side faces away from the middle of the body
  function ribbon(pts, w, t, across) {
    const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])), false, 'centripetal'), n = (pts.length - 1) * 2, P = [], I = [], T = new THREE.Vector3(), N = new THREE.Vector3(), B = new THREE.Vector3();
    for (let i = 0; i <= n; i++) {
      const p = c.getPoint(i / n); c.getTangent(i / n, T); N.set(p.x * 0.35, p.y > 0.46 ? (p.y - 0.4) * 1.6 : 0, p.z + (across ? 0.2 : 0)); N.addScaledVector(T, -N.dot(T)).normalize(); B.crossVectors(T, N).normalize();
      for (const [a, b] of [[-1, 0], [-0.8, 1], [0.8, 1], [1, 0], [0.8, -0.6], [-0.8, -0.6]]) P.push(p.x + B.x * a * w + N.x * b * t, p.y + B.y * a * w + N.y * b * t, p.z + B.z * a * w + N.z * b * t);
    }
    for (let i = 0; i < n; i++) for (let j = 0; j < 6; j++) { const a = i * 6 + j, b = i * 6 + (j + 1) % 6; I.push(a, b, b + 6, a, b + 6, a + 6); }
    for (const e of [0, n]) for (let j = 1; j < 5; j++) I.push(e * 6, e * 6 + (e ? j + 1 : j), e * 6 + (e ? j : j + 1));
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setIndex(I); const q = MK.join([MK.paint(g, [1, 1, 1])]); q.computeVertexNormals(); return tone(q, () => 1);
  }

  // ---------- simple shapes ----------
  const unit = {
    sph: () => new THREE.SphereGeometry(1, 10, 7), sphBig: () => new THREE.SphereGeometry(1, Q(20), Q(14)), hemi: () => new THREE.SphereGeometry(1, Q(22), Q(10), 0, TAU, 0, PI / 2),
    cone: () => new THREE.ConeGeometry(1, 1, Q(16)), cone3: () => new THREE.ConeGeometry(1, 1, 3), cone4: () => new THREE.ConeGeometry(1, 1, 4), cone5: () => new THREE.ConeGeometry(1, 1, 5),
    tor: () => new THREE.TorusGeometry(1, 0.28, Q(9), Q(26)), ring: () => new THREE.TorusGeometry(1, 0.1, 6, Q(28)), oct: () => new THREE.OctahedronGeometry(1, 0)
  };
  // a box or a tube with its edges taken off, made for the size it's used at; flat things that lie on the body are cut into
  // enough pieces to bend round it
  function boxG(s, bend) {
    const [w, h, d] = s, k = 'b' + [w, h, d].map((v) => Math.round(v * 2000)).join('_') + (bend ? 'f' : '');
    return once(k, () => {
      if (!bend) return Math.min(w, h, d) < 0.022 ? new THREE.BoxGeometry(w, h, d) : MK.box(w, h, d, Math.min(0.022, Math.min(w, h, d) * 0.3), Math.min(w, h, d) > 0.06 && hi ? 2 : 1);
      const n = (v, q) => clamp(Math.ceil(v / q), 1, 8); return new THREE.BoxGeometry(w, h, d, n(w, 0.04), n(h, 0.06), n(d, 0.04));
    });
  }
  function cylG(s, seg) { const h = s[1], b = Math.min(0.016, h * 0.3, Math.min(s[0], s[2]) * 0.3), bx = b / Math.min(s[0], s[2]); return once('c' + [seg, Math.round(h * 2000), Math.round(bx * 100)].join('_'), () => MK.turn(h < 0.014 ? [[0, -h / 2], [1, -h / 2], [1, h / 2], [0, h / 2]] : [[0, -h / 2], [1 - bx, -h / 2], [1, -h / 2 + b], [1, h / 2 - b], [1 - bx, h / 2], [0, h / 2]], Q(seg), { crease: 50 })); }
  const frustG = (t, b) => once('f' + t + '_' + b, () => new THREE.CylinderGeometry(t, b, 1, Q(22), 3));

  // ---------- a list of parts to meshes ----------
  const SIDE = { arm: ['aL', 'aR'], fore: ['eL', 'eR'], thigh: ['lL', 'lR'], shin: ['kL', 'kR'] };
  const ONE = { armL: 'aL', armR: 'aR', foreL: 'eL', foreR: 'eR', thighL: 'lL', thighR: 'lR', shinL: 'kL', shinR: 'kR', hips: 'hips', spine: 'spine', neck: 'neck', body: 'body' };
  function shadeHex(hex, k) { const c = parseInt(hex.slice(1), 16), q = (n) => Math.min(255, Math.round(((c >> n) & 255) * k)); return '#' + ((1 << 24) | (q(16) << 16) | (q(8) << 8) | q(0)).toString(16).slice(1); }
  const light = (hex) => { const c = parseInt(hex.slice(1), 16); return ((c >> 16 & 255) * 0.3 + (c >> 8 & 255) * 0.59 + (c & 255) * 0.11) / 255; };
  const mixHex = (a, b, t) => { const x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16), q = (n) => Math.round(lerp((x >> n) & 255, (y >> n) & 255, t)); return '#' + ((1 << 24) | (q(16) << 16) | (q(8) << 8) | q(0)).toString(16).slice(1); };
  function Builder() {
    const P = [], b = { P }, add = (geo) => (bone, p, s, col, r, tag, extra) => { P.push({ bone, geo, p, s, col, r: r || null, tag: tag || '', extra }); };
    for (const g of ['box', 'cyl', 'cyl8', 'cone', 'cone3', 'cone4', 'cone5', 'hemi', 'tor', 'ring', 'oct', 'frust']) b[g] = add(g);
    b.ball = add('sph'); b.ball2 = add('sph2');
    b.shape = (bone, name, col, tag, s, p) => { P.push({ bone, geo: name, own: true, p: p || [0, 0, 0], s: s || [1, 1, 1], col, r: null, tag: tag || '' }); };   // one of S, already where it belongs
    return b;
  }
  // The person inside every look. k: the colours (shirt, pants, sleeve, fore, thigh, shin, hand, shoe, skin, hair, eye, bag,
  // roll, chest), handK, foot, noPack, eyeTag; mask: true when a
  // mask or helmet covers the face, which is then drawn only while the mask is off (the Space Helmet takes it off).
  function figure(b, k) {
    b.k = k; const skin = k.skin || '#efc6a2', sh = k.shirt, sl = k.sleeve || sh, fo = k.fore || skin, ha = k.hand || skin, th = k.thigh || k.pants, sn = k.shin || k.pants, long = fo !== skin && fo === sl, hk = k.handK || 1, ft = k.foot || [0.12, 0.075, 0.25];
    b.shape('hips', 'hips', k.pants); b.shape('spine', 'torso', sh);
    if (k.chest) b.ball('spine', [0, 0.44, 0], [0.2, 0.12, 0.13], k.chest);
    b.shape('arm', 'arm', sl); b.shape('fore', long ? 'sleeve' : 'fore', fo); if (long) b.shape('fore', 'cuff', shadeHex(fo, 0.86));
    b.shape('fore', 'hand', ha, '', [hk, hk, hk], [0, (hk - 1) * 0.27, 0]);
    b.shape('thigh', 'thigh', th); b.shape('shin', 'shin', sn); if (th === skin && k.pants !== skin) b.shape('thigh', 'short', k.pants);
    const fs = [ft[0] / 0.12, 1, ft[2] / 0.25], fp = [0, 0, 0.05 * (1 - fs[2])];
    if (k.shoe === skin) b.shape('shin', 'foot', skin); else { b.shape('shin', 'boot', k.shoe, '', fs, fp); b.shape('shin', 'sole', k.sole || (light(k.shoe) > 0.75 ? mixHex(k.shoe, '#8b93a0', 0.45) : light(k.shoe) < 0.2 ? '#4a4e57' : shadeHex(k.shoe, 0.5)), '', fs, fp); b.shape('shin', 'laces', k.lace || (light(k.shoe) > 0.6 ? shadeHex(k.shoe, 0.72) : mixHex(k.shoe, '#ffffff', 0.45)), '', fs, fp); }
    const mk = k.mask ? 'face' : ''; b.shape('neck', 'head', skin, mk); b.shape('neck', 'neck', skin);
    const ey = k.eyeTag || mk; b.shape('neck', 'ears', skin, mk); b.shape('neck', 'nose', skin, mk); b.shape('neck', 'mouth', mixHex(skin, '#8a2f2f', 0.5), mk);
    b.shape('neck', 'brows', shadeHex(k.hair || '#5a3c28', light(k.hair || '#5a3c28') > 0.6 ? 0.7 : 0.85), mk);
    if (k.eye) b.shape('neck', 'iris', k.eye, ey); else { b.shape('neck', 'white', '#fbfaf6', ey); b.shape('neck', 'iris', k.iris || '#4a2f1c', ey); b.shape('neck', 'pupil', '#0d0b0e', ey); b.shape('neck', 'glint', '#ffffff', ey); b.shape('neck', 'lids', shadeHex(skin, 0.94), ey); }
    b.shape('neck', 'hair', k.hair || '#5a3c28', 'hair'); if (k.hair) b.shape('neck', 'hairlow', k.hair, 'low');
    if (!k.noPack) {   // the climbing pack, in the look's own colour (a chosen backpack takes its place)
      const bag = k.bag || '#3a3f4a', dark = light(bag) > 0.16 ? shadeHex(bag, 0.62) : mixHex(bag, '#ffffff', 0.16), t = 'back';
      b.shape('spine', 'sack', bag, t); b.shape('spine', 'lid', k.lid || dark, t); b.shape('spine', 'straps', dark, t); b.shape('spine', 'webbing', dark, t); b.shape('spine', 'buckles', '#e9edf2', t);
      b.shape('spine', 'roll', k.roll || '#d8c9a6', t); b.shape('spine', 'rollband', dark, t);
    }
  }
  // the climber everyone has, in the player's own colour: jacket, cap and a darker pack
  function plain(b, c) {
    const deep = shadeHex(c, 0.62);
    figure(b, { shirt: c, sleeve: c, fore: null, pants: '#2f3a52', shoe: '#a5693a', sole: '#e9e4da', lace: '#f6d24a', bag: shadeHex(c, 0.5), lid: shadeHex(c, 0.36), hair: '#5a3420', iris: '#3f6f8f' });
    b.shape('spine', 'hem', deep); b.shape('spine', 'collar', deep); b.shape('spine', 'zip', '#f4f6f8'); b.shape('spine', 'pockets', deep); b.shape('spine', 'badge', '#ffffff');
    b.shape('hips', 'belt', '#1c2434'); b.shape('hips', 'buckle', '#cfd6de'); b.shape('spine', 'rope', '#f2b632', 'back');
    b.cyl('arm', [0, -0.272, 0], [0.063, 0.045, 0.063], deep);
    b.shape('neck', 'cap', c, 'hat'); b.shape('neck', 'peak', deep, 'hat'); b.shape('neck', 'button', deep, 'hat', [1, 1, 1], [0, 0.305, -0.002]);
  }

  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3(), _n = new THREE.Matrix3(), _c = new THREE.Color(), _w = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3();
  function put(B, geo, x, y, z, s, r, mir, col, on, wrap) {
    if (r) _e.set(r[0], mir ? -r[1] : r[1], mir ? -r[2] : r[2], r[3] || 'XYZ'); else _e.set(0, 0, 0, 'XYZ');
    _q.setFromEuler(_e); _m.compose(_v.set(x, y, z), _q, _s.set(mir ? -s[0] : s[0], s[1], s[2])); _n.getNormalMatrix(_m); _c.set(col);
    const P = geo.attributes.position, N = geo.attributes.normal, C = geo.attributes.color, I = geo.index, o = B.p.length / 3, sx = mir ? -1 : 1, at = (p) => { p[0] *= sx; const q = fit(on, p, wrap); return [q[0] * sx, q[1], q[2]]; };
    for (let i = 0; i < P.count; i++) {
      _w.fromBufferAttribute(P, i).applyMatrix4(_m); let px = _w.x, py = _w.y, pz = _w.z; _w.fromBufferAttribute(N, i).applyMatrix3(_n).normalize();
      if (on) {   // move it with the body, and turn its normal the way its surface turned
        _a.set(Math.abs(_w.y) < 0.9 ? 0 : 1, Math.abs(_w.y) < 0.9 ? 1 : 0, 0).cross(_w).normalize(); _b.crossVectors(_w, _a); const e = 2e-3, p0 = at([px, py, pz]), p1 = at([px + _a.x * e, py + _a.y * e, pz + _a.z * e]), p2 = at([px + _b.x * e, py + _b.y * e, pz + _b.z * e]);
        _a.set(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]); _b.set(p2[0] - p0[0], p2[1] - p0[1], p2[2] - p0[2]); _w.copy(_a.cross(_b)).normalize(); px = p0[0]; py = p0[1]; pz = p0[2];
      }
      B.p.push(px, py, pz); B.n.push(_w.x, _w.y, _w.z); const k = C ? [C.getX(i), C.getY(i), C.getZ(i)] : null, t = k ? 1 : _w.y < 0 ? 1 + 0.16 * _w.y : 1; B.c.push(_c.r * (k ? k[0] : t), _c.g * (k ? k[1] : t), _c.b * (k ? k[2] : t));
    }
    const n = I ? I.count : P.count, g = I ? (i) => I.getX(i) : (i) => i, flip = mir; for (let i = 0; i < n; i += 3) B.i.push(o + g(i), o + g(i + (flip ? 2 : 1)), o + g(i + (flip ? 1 : 2)));
  }
  // parts -> { joint: { lam | glow | glass: geometry } }. keep(tag) says which tags are drawn.
  function build(b, keep) {
    const out = {};
    for (const p of b.P) {
      if (!keep(p.tag)) continue;
      const kind = p.col.charAt(0) === '!' ? 'glow' : p.col.charAt(0) === '~' ? 'glass' : 'lam', col = kind === 'lam' ? p.col : p.col.slice(1);
      let geo, s = p.s, on = null, wrap = '';
      if (p.own) geo = once('S' + p.geo, S[p.geo]);
      else {
        const o = OLD[p.bone]; if (o) on = o;
        if (p.geo === 'box') { if (on && on.r && !p.r) wrap = s[0] < 0.026 && Math.abs(p.p[0]) > 0.6 * on.r && s[2] > s[0] ? 'x' : s[2] < 0.026 && Math.abs(p.p[2]) > 0.6 * on.r && s[0] > s[2] ? 'z' : ''; geo = boxG(s, !!on); s = [1, 1, 1]; }
        else if (p.geo === 'cyl' || p.geo === 'cyl8') { geo = cylG(s, 18); s = [s[0], 1, s[2]]; }
        else if (p.geo === 'frust') geo = frustG(p.extra[0], p.extra[1]);
        else if (p.geo === 'sph' || p.geo === 'sph2') geo = once(Math.max(s[0], s[1], s[2]) > 0.05 ? 'sphBig' : 'sph', unit[Math.max(s[0], s[1], s[2]) > 0.05 ? 'sphBig' : 'sph']);
        else geo = once(p.geo, unit[p.geo]);
      }
      for (const [bone, mir] of SIDE[p.bone] ? [[SIDE[p.bone][0], false], [SIDE[p.bone][1], true]] : [[ONE[p.bone], false]]) {
        const O = out[bone] || (out[bone] = {}), B = O[kind] || (O[kind] = { p: [], n: [], c: [], i: [] });
        put(B, geo, mir ? -p.p[0] : p.p[0], p.p[1], p.p[2], s, p.r, mir, col, on, wrap);
      }
    }
    for (const bone in out) for (const kind in out[bone]) {
      const B = out[bone][kind], g = new THREE.BufferGeometry(), f = (a) => new THREE.BufferAttribute(new Float32Array(a), 3);
      g.setAttribute('position', f(B.p)); g.setAttribute('normal', f(B.n)); g.setAttribute('color', f(B.c)); g.setIndex(B.i); g.computeBoundingSphere(); out[bone][kind] = g;
    }
    return out;
  }
  // The materials every climber shares. A little light catches the edges, so a climber stands out from what's behind.
  const RIM = { value: new THREE.Color(0.34, 0.4, 0.5) };
  const LAM = new THREE.MeshLambertMaterial({ vertexColors: true });
  if (hi) LAM.onBeforeCompile = (sh) => {
    sh.uniforms.rimC = RIM; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vRim;').replace('#include <fog_vertex>', '#include <fog_vertex>\n{ vec3 q = normalize(-mvPosition.xyz), m = normalize(transformedNormal); float r = 1. - clamp(dot(q, m), 0., 1.); vRim = r * r * r * (.55 + .45 * m.y); }');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vRim; uniform vec3 rimC;').replace('#include <dithering_fragment>', '#include <dithering_fragment>').replace('vec3 outgoingLight = reflectedLight.directDiffuse', 'vec3 outgoingLight = rimC * vRim * (.25 + diffuseColor.rgb) + reflectedLight.directDiffuse');
  };
  const MAT = { lam: LAM, glow: new THREE.MeshBasicMaterial({ vertexColors: true }), glass: new THREE.MeshPhongMaterial({ color: 0xcfeaff, transparent: true, opacity: 0.26, shininess: 90, specular: 0xffffff, depthWrite: false }) };
  // the everyday climber in one colour (kept, so everyone in a room with the same colour shares it)
  const cache = new Map();
  function everyday(color) { let g = cache.get(color); if (!g) { const b = Builder(); plain(b, color); cache.set(color, g = build(b, (t) => t !== 'hair')); } return g; }
  return { Builder, figure, plain, build, everyday, MAT, SIDE, ONE, S, fit, OLD, shadeHex, tris: (o) => { let n = 0; for (const b in o) for (const k in o[b]) n += o[b][k].index.count / 3; return n; } };
};
