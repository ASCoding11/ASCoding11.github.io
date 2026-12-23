/*
 * Smooth scenery for five worlds. Tumble Trials puts it on its islands; Turbo Trail itself went back to simple shapes (owner
 * decision, December 2026), so its page no longer loads this. It is made in code with ../modelkit.js
 * and ../scenery.js (load both first). Every shape is made once, the first time a world needs it, and kept: a level only
 * places copies of them, so going from one level to the next stays quick.
 *
 *   const P = TrailProps(THREE, lite)      lite: fewer triangles, for phones
 *   P.lolly(c) P.gumdrop(c) P.cupcake(c) P.donut(c) P.cane() P.scoop(c)      Candy Coast
 *   P.tower(i, c)                                                            Neon City (1 tall, about 1 wide)
 *   P.crag(i) P.basalt(i) P.volcano(i)                                       Lava Forge
 *   P.crystals(i) P.berg(i) P.floe(i) P.igloo() P.peak(i)                    Frost Peaks
 *   P.asteroid(i) P.planet(c, i) P.rings(c) P.station()                      Star Drift
 *   P.warm('neon')                         makes that world's shapes in the background, before you get there
 *
 * Each returns one geometry standing on y = 0 (asteroids and planets sit round 0) with its colours in the vertices. On the
 * dark worlds the page lets bright colours shine by themselves, so windows, lava and lamps are simply painted bright.
 */
window.TrailProps = function (THREE, lite) {
  'use strict';
  const MK = window.MK, PI = Math.PI, TAU = PI * 2, { clamp, lerp, smooth, mix } = MK, made = new Map();
  const once = (k, fn) => { let g = made.get(k); if (!g) made.set(k, g = fn()); return g; };
  const n = (a, b) => lite ? b : a; // points round, for computers and for phones
  const geo = (pos, idx, nor) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx); if (nor) g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nor), 3)); else g.computeVertexNormals(); return g; };
  // a skin of nu x nv points from fn(u round 0..1, v up 0..1) -> [x, y, z]; closed round, open at the ends
  function skin(nu, nv, fn) {
    const pos = [], idx = []; for (let i = 0; i <= nv; i++) for (let j = 0; j < nu; j++) pos.push(...fn(j / nu, i / nv));
    for (let i = 0; i < nv; i++) for (let j = 0; j < nu; j++) { const a = i * nu + j, b = i * nu + (j + 1) % nu; idx.push(a, a + nu, b + nu, a, b + nu, b); } return geo(pos, idx);
  }
  const sprinkle = (L, r, k, at) => { const C = ['#ffffff', '#ffd84d', '#5ecbff', '#ff5fa2', '#7ee8c3']; for (let i = 0; i < k; i++) { const [p, rx, rz] = at(i); L.push(MK.paint(MK.at(new THREE.CylinderGeometry(r, r, r * 5, 5), p[0], p[1], p[2], rx, 0, rz), C[i % 5])); } };
  const P = {};

  // ---------- Candy Coast ----------
  // the head of a lollipop, 1 across the middle: a swirl whose stripes are cut along the spiral, so their edges are sharp
  P.lolly = (c) => once('lolly' + c, () => {
    const N = 14, R = [0, 0.32, 0.62, 0.86, 0.97, 1], Z = [0.19, 0.2, 0.19, 0.15, 0.08, 0], pos = [], nor = [], idx = [], col = [], turn = 2.1, steps = 2;
    for (const f of [1, -1]) for (let k = 0; k < N; k++) {
      const q = MK.rgb(k % 2 ? '#fffaf4' : c), o = pos.length / 3;
      for (let i = 0; i < R.length; i++) for (let s = 0; s <= steps; s++) { const a = (k + s / steps) / N * TAU + R[i] * turn * f, x = Math.cos(a) * R[i], y = Math.sin(a) * R[i], b = smooth(0.7, 1, R[i]) * 1.4 + R[i] * 0.12, l = Math.hypot(b, 1); pos.push(x, y, Z[i] * f); nor.push(Math.cos(a) * b / l, Math.sin(a) * b / l, f / l); col.push(...q); }
      for (let i = 0; i < R.length - 1; i++) for (let s = 0; s < steps; s++) { const a = o + i * (steps + 1) + s, d = a + steps + 1; if (f > 0) idx.push(a, d, d + 1, a, d + 1, a + 1); else idx.push(a, d + 1, d, a, a + 1, d + 1); }
    }
    const g = geo(pos, idx, nor); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3)); g.setAttribute('surf', new THREE.BufferAttribute(new Float32Array(col.length), 3));
    const bow = [-1, 1].map((s) => MK.paint(MK.at(MK.ball(0.2, 0.1, 0.07, n(9, 6)), s * 0.17, -1.06, 0, 0, 0, s * 0.5), mix(c, '#ffffff', 0.55)));
    return MK.join([g, ...bow, MK.paint(MK.at(MK.ball(0.08, 0.08, 0.08, 6), 0, -1.06, 0), c)]);
  });
  P.stick = () => once('stick', () => MK.paint(MK.loft([{ y: 0, w: 1 }, { y: 1, w: 1 }], { seg: n(10, 7), sub: 1, cap: 'none' }), '#fff6e8'));
  P.gumdrop = (c) => once('gum' + c, () => { const q = MK.noise(3); return MK.paint(skin(n(20, 12), n(9, 6), (u, v) => { const a = u * TAU, r = v < 0.12 ? lerp(0.86, 0.96, v / 0.12) : 0.96 * Math.cos(Math.pow((v - 0.12) / 0.88, 1.35) * PI / 2) * 0.86 + 0.13 * (1 - Math.pow((v - 0.12) / 0.88, 3)), y = 1.5 * Math.sin(v * PI / 2); return [Math.cos(a) * r, y, Math.sin(a) * r]; }), (x, y, z) => mix(mix(mix(c, '#5a1f5a', 0.22), mix(c, '#ffffff', 0.35), smooth(0, 1.5, y)), '#ffffff', 0.5 * smooth(0.15, 0.6, q(x * 9, y * 9, z * 9)))); });
  P.cupcake = (c) => once('cup' + c, () => {
    const F = n(18, 12), L = [MK.facet(skin(F * 2, 1, (u, v) => { const a = u * TAU, r = lerp(0.68, 0.98, v) * (Math.round(u * F * 2) % 2 ? 0.93 : 1); return [Math.cos(a) * r, v * 0.8, Math.sin(a) * r]; }))].map((g) => MK.paint(g, (x, y, z, nx, ny, nz) => Math.sin(Math.atan2(z, x) * F) > 0 ? '#ffd9a8' : '#e2a56c'));
    const pts = [], T = n(46, 30); for (let i = 0; i <= T; i++) { const v = i / T, a = v * TAU * 3.15, r = 0.72 * (1 - Math.pow(v, 1.15)) + 0.02; pts.push([Math.cos(a) * r, 0.84 + v * 0.92, Math.sin(a) * r]); }
    L.push(MK.paint(MK.tube(pts, [0.34, 0.31, 0.25, 0.18, 0.05], n(9, 6), { straight: true }), (x, y) => mix(c, '#ffffff', 0.18 + 0.5 * smooth(0.8, 1.8, y))));
    L.push(MK.paint(MK.at(MK.ball(0.98, 0.16, 0.98, n(18, 10)), 0, 0.8, 0), mix(c, '#ffffff', 0.18)), MK.paint(MK.at(MK.ball(0.2, 0.19, 0.2, n(12, 7)), 0, 1.86, 0), (x, y, z) => mix('#e0193f', '#ff8aa0', smooth(1.9, 2.05, y - x * 0.3))), MK.paint(MK.tube([[0, 2.0, 0], [0.06, 2.16, 0], [0.2, 2.3, 0.04]], 0.02, 5), '#4f8a3a'));
    sprinkle(L, 0.026, n(26, 12), (i) => { const v = 0.08 + (i * 0.618 % 1) * 0.62, a = i * 2.4, r = 0.72 * (1 - Math.pow(v, 1.15)) + 0.3 * (1 - v * 0.5); return [[Math.cos(a) * r, 0.95 + v * 0.95, Math.sin(a) * r], i * 1.3, i * 2.1]; });
    return MK.join(L);
  });
  P.donut = (c) => once('donut' + c, () => {
    const ring = (r, k, fn) => skin(n(30, 18), k, fn), at = (u, w, r, sq) => { const a = u * TAU, b = w * TAU; return [Math.cos(a) * (0.72 + Math.cos(b) * r), 0.36 + Math.sin(b) * r * sq, Math.sin(a) * (0.72 + Math.cos(b) * r)]; };
    const q = MK.noise(8), L = [MK.paint(ring(0, n(12, 8), (u, v) => at(u, v, 0.36, 0.86)), (x, y) => mix('#b9743a', '#f0bd7d', smooth(0.05, 0.5, y)))];
    L.push(MK.paint(ring(0, n(9, 6), (u, v) => { const e = 0.07 + 0.035 * Math.sin(u * TAU * 7) + 0.03 * Math.sin(u * TAU * 4 + 1); return at(u, lerp(-e + 0.02, 0.5 + e - 0.02, v), 0.36 + 0.055 * Math.sin(Math.min(1, v * 4, (1 - v) * 4) * PI / 2), 0.86); }), (x, y, z) => mix(c, '#ffffff', 0.12 + 0.2 * smooth(0.5, 0.8, y))));
    sprinkle(L, 0.02, n(34, 16), (i) => { const a = i * 2.399, r = 0.72 + 0.24 * Math.sin(i * 1.7); return [[Math.cos(a) * r, 0.36 + 0.36 * Math.cos((r - 0.72) / 0.42 * 1.1) + 0.0, Math.sin(a) * r], PI / 2, a * 1.7]; });
    return MK.join(L);
  });
  // a candy cane 1 tall: a bent pole whose two colours wind round it (the grid winds too, so the stripes stay sharp)
  P.cane = () => once('cane', () => {
    const path = [], S = n(40, 26); for (let i = 0; i <= S; i++) { const v = i / S; if (v < 0.68) path.push([0, v / 0.68 * 0.86, 0]); else { const a = (v - 0.68) / 0.32 * PI * 1.12; path.push([0.14 - Math.cos(a) * 0.14, 0.86 + Math.sin(a) * 0.14, 0]); } }
    const len = [0]; for (let i = 1; i <= S; i++) len.push(len[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1])); const pos = [], nor = [], col = [], idx = [], K = 6, r = 0.036;
    for (let k = 0; k < K; k++) { const q = MK.rgb(k % 2 ? '#ff3f6c' : '#fffdf8'), o = pos.length / 3; for (let i = 0; i <= S; i++) { const p = path[Math.min(S, i + 1)], m = path[Math.max(0, i - 1)], tx = p[0] - m[0], ty = p[1] - m[1], l = Math.hypot(tx, ty), ux = ty / l, uy = -tx / l; for (let s = 0; s < 3; s++) { const a = (k + s / 2) / K * TAU + len[i] * 15, cx = Math.cos(a), cz = Math.sin(a); nor.push(ux * cx, uy * cx, cz); pos.push(path[i][0] + ux * cx * r, path[i][1] + uy * cx * r, cz * r); col.push(...q); } }
      for (let i = 0; i < S; i++) for (let s = 0; s < 2; s++) { const a = o + i * 3 + s; idx.push(a, a + 3, a + 4, a, a + 4, a + 1); } }
    const g = geo(pos, idx, nor); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3)); g.setAttribute('surf', new THREE.BufferAttribute(new Float32Array(col.length), 3)); return MK.join([g, MK.paint(MK.at(MK.ball(r, r, r, 7), path[S][0], path[S][1], 0), '#ff3f6c')]);
  });
  // a hill of ice cream with sauce running down it
  P.scoop = (c) => once('scoop' + c, () => { const q = MK.noise(c.charCodeAt(2)); return MK.paint(skin(n(30, 18), n(12, 7), (u, v) => { const a = u * TAU, b = v * PI / 2, k = 1 + 0.07 * q(Math.cos(a) * 3, v * 4, Math.sin(a) * 3) + (v < 0.1 ? 0.08 * Math.abs(Math.sin(a * 6)) : 0); return [Math.cos(a) * Math.cos(b) * k, Math.sin(b) * k, Math.sin(a) * Math.cos(b) * k]; }), (x, y, z) => { const a = Math.atan2(z, x), edge = 0.66 + 0.13 * Math.sin(a * 5 + 1) + 0.09 * Math.sin(a * 3); return y > edge ? mix('#fff3f8', '#ffffff', y) : mix(mix(c, '#7a4a9a', 0.2), mix(c, '#ffffff', 0.35), smooth(0, 0.8, y)); }); });

  // ---------- Neon City ----------
  P.tower = (i, c) => once('tower' + i % 6 + c, () => {
    i %= 6; const r = MK.rand(50 + i), L = [], wall = (x, y) => mix('#0b0a26', '#2b2166', y), box = (w, h, d, x, y, z, col) => L.push(MK.paint(MK.at(new THREE.BoxGeometry(w, h, d), x, y, z), col));
    const tiers = [[1, 0, 1]]; if (i % 3 !== 0) { const h = 0.52 + r() * 0.2; tiers[0][2] = h; tiers.push([0.72, h, i % 2 ? 1 : h + (1 - h) * 0.62]); if (i % 2 === 0) tiers.push([0.42, tiers[1][2], 1]); }
    const lamps = ['#ffe9a8', c, mix(c, '#ffffff', 0.4), '#8fe9ff'];
    for (const [w, y0, y1] of tiers) {
      box(w, y1 - y0, w, 0, (y0 + y1) / 2, 0, wall); box(w * 1.03, 0.008, w * 1.03, 0, y1, 0, c);
      for (const a of [-1, 1]) for (const b of [-1, 1]) if (r() < 0.75) box(0.035, y1 - y0, 0.035, a * w / 2, (y0 + y1) / 2, b * w / 2, c);
      const rows = Math.max(3, Math.round((y1 - y0) * n(17, 10))), st = (y1 - y0) / rows; // lit windows, in runs of different lengths
      for (let k = 0; k < rows; k++) for (let f = 0; f < 4; f++) { let x = -0.42; while (x < 0.4) { const len = 0.1 + r() * 0.28, on = r() < 0.52; if (on) { const X = (x + Math.min(len, 0.42 - x) / 2) * w, W = Math.min(len, 0.42 - x) * w - 0.02, y = y0 + (k + 0.5) * st, col = mix('#120d33', lamps[Math.floor(r() * 4)], 0.62 + r() * 0.38), g = new THREE.PlaneGeometry(W, st * 0.42); L.push(MK.paint(MK.at(f < 2 ? MK.at(g, 0, 0, 0, 0, f ? PI : 0, 0) : MK.at(g, 0, 0, 0, 0, f === 2 ? PI / 2 : -PI / 2, 0), f < 2 ? X : (f === 2 ? 1 : -1) * (w / 2 + 0.004), y, f < 2 ? (f ? -1 : 1) * (w / 2 + 0.004) : X), col)); } x += len + 0.03; } }
    }
    const top = tiers[tiers.length - 1], tw = top[0]; // the roof: a mast with a lamp, or a lit sign on legs, or a dome
    if (i % 3 === 1) { box(tw * 0.86, 0.075, 0.05, 0, 1.075, 0, '#14102f'); box(tw * 0.78, 0.05, 0.056, 0, 1.075, 0, c); for (const s of [-1, 1]) box(0.02, 0.05, 0.02, s * tw * 0.3, 1.02, 0, '#3a2f78'); }
    else if (i % 3 === 2) { L.push(MK.paint(MK.at(MK.ball(tw * 0.42, 0.055, tw * 0.42, n(14, 8)), 0, 1.0, 0), mix(c, '#ffffff', 0.25))); box(0.02, 0.12, 0.02, 0, 1.1, 0, '#3a2f78'); }
    else { box(tw * 0.34, 0.03, tw * 0.34, 0.1, 1.015, 0.05, '#1c1546'); box(0.025, 0.17, 0.025, -0.2, 1.085, -0.1, '#4a3d92'); box(0.05, 0.014, 0.05, -0.2, 1.175, -0.1, '#ff5a7a'); }
    return MK.join(L);
  });

  // ---------- Lava Forge ----------
  const hot = (y, base) => mix(y < 0.07 ? '#ffb14a' : '#ff6418', base, smooth(0.02, 0.24, y));
  P.crag = (i) => once('crag' + i % 5, () => { // a leaning, broken fang of rock, its foot red from the lava
    i %= 5; const r = MK.rand(70 + i), q = MK.noise(i + 2), lx = (r() - 0.5) * 0.7, lz = (r() - 0.5) * 0.5, nu = n(9, 7), nv = n(7, 5);
    const g = MK.facet(skin(nu, nv, (u, v) => { const a = u * TAU + v * 0.5, k = Math.pow(1 - v, 0.8) * (0.92 + 0.5 * q(Math.cos(a) * 1.7, v * 4, Math.sin(a) * 1.7)) + 0.015; return [Math.cos(a) * k + lx * v * v, v + (v > 0.2 && v < 0.95 ? 0.05 * q(u * 9, v * 9, 1) : 0), Math.sin(a) * k + lz * v * v]; }));
    return MK.paint(g, (x, y, z, nx, ny) => hot(y, mix(mix('#4a2a24', '#7a5044', smooth(-0.1, 0.7, ny)), '#2c1c1c', 0.3 * smooth(0.5, 1, y))));
  });
  P.basalt = (i) => once('basalt' + i % 4, () => { // a stand of six-sided columns, like organ pipes
    i %= 4; const r = MK.rand(90 + i), L = [], s = 0.23; for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const x = (a + b / 2) * s * 1.76, z = b * s * 1.53, d = Math.hypot(x, z); if (d > 0.85 || r() < 0.12) continue; const h = clamp(1 - d * 0.75 + (r() - 0.5) * 0.4, 0.14, 1);
      const g = new THREE.CylinderGeometry(s * 0.97, s, h, 6, 1); L.push(MK.paint(MK.at(MK.facet(g), x, h / 2, z, 0, PI / 6 * 0 + (r() - 0.5) * 0.1, 0), ((k) => (px, y, pz, nx, ny) => ny > 0.8 ? mix('#8a6256', '#a67a68', k) : hot(y, mix('#3a2422', '#5c3d37', k)))(r()))); } return MK.join(L);
  });
  P.volcano = (i) => once('volcano' + i % 3, () => { // a cone with a broken rim, a glowing crater and streams running down
    i %= 3; const q = MK.noise(20 + i), nu = n(40, 24), nv = n(12, 8), runs = [0.4 + i, 2.5 + i * 1.3, 4.4 + i * 0.7], wob = (a, v) => 0.25 * q(v * 3, a, 2);
    const g = skin(nu, nv + 2, (u, k) => { let v = k * (nv + 2) / nv; const a = u * TAU, rim = 1 + 0.05 * q(Math.cos(a) * 2, 5, Math.sin(a) * 2); if (v > 1) { const d = (v - 1) * nv / 2; return [Math.cos(a) * 0.22 * (1 - d * 0.75), rim - 0.12 * d, Math.sin(a) * 0.22 * (1 - d * 0.75)]; } const R = lerp(1, 0.23, Math.pow(v, 0.62)) * (1 + 0.1 * Math.cos(a * 7 + q(Math.cos(a), v * 2, Math.sin(a)) * 3) * (1 - v) + 0.09 * q(Math.cos(a) * 3, v * 3, Math.sin(a) * 3)); return [Math.cos(a) * R, v * rim, Math.sin(a) * R]; });
    return MK.paint(g, (x, y, z) => { const a = Math.atan2(z, x), R = Math.hypot(x, z); if (R < 0.2) return '#ffc04a'; let s = 0; for (const b of runs) { const d = Math.abs(Math.atan2(Math.sin(a - b - wob(b, y)), Math.cos(a - b - wob(b, y)))); s = Math.max(s, smooth(0.13, 0.05, d) * smooth(0.12, 0.3, y)); } return mix(mix(mix('#3a2320', '#5b403a', smooth(0, 0.9, y) + 0.3 * q(x * 6, y * 6, z * 6)), '#ff8a3d', 0.7 * smooth(0.9, 1, y)), '#ff7a20', s); });
  });

  // ---------- Frost Peaks ----------
  P.crystals = (i) => once('cry' + i % 4, () => {
    i %= 4; const r = MK.rand(110 + i), L = []; for (let k = 0; k < n(8, 6); k++) { const a = k * 2.4 + r() * 0.5, d = k ? 0.22 + r() * 0.4 : 0, h = k ? 0.35 + r() * 0.42 : 1, w = k ? 0.12 + r() * 0.08 : 0.22, tilt = k ? 0.25 + r() * 0.35 : 0.05;
      const g = MK.facet(MK.turn([[w * 0.72, -0.15], [w, h * 0.62], [w * 0.78, h * 0.74], [0.001, h]], 6)); L.push(MK.paint(MK.at(g, Math.cos(a) * d, 0, Math.sin(a) * d, Math.sin(a) * tilt, a, -Math.cos(a) * tilt), (x, y, z, nx, ny) => mix(mix('#4fa8e8', '#c9ecff', smooth(0, h * 0.8, y)), '#ffffff', 0.55 * smooth(-0.2, 0.8, ny + nx * 0.4)))); } return MK.join(L);
  });
  P.berg = (i) => once('berg' + i % 4, () => MK.rock(130 + i % 4, { w: 2, h: 1, d: 1.5, c: '#a9d6f5', cap: '#ffffff', capAt: 0.35, lite }));
  P.floe = (i) => once('floe' + i % 4, () => { // a slab of sea ice with two or three snowy firs on it
    i %= 4; const r = MK.rand(150 + i), L = [MK.at(MK.rock(160 + i, { w: 2, h: 0.32, d: 1.7, c: '#b5dcf6', cap: '#ffffff', capAt: 0.3, lite: true }), 0, -0.12, 0)]; for (let k = 0; k < 2 + i % 2; k++) { const a = k * 2.3 + r(), d = k ? 0.42 : 0.12, h = k ? 0.75 + r() * 0.3 : 1.25; L.push(MK.at(MK.pine(170 + i * 3 + k, { w: h * 0.55, h, top: '#2f7d5b', snow: 0.95, lite: lite || k > 0 }), Math.cos(a) * d, 0.13, Math.sin(a) * d)); } return MK.join(L);
  });
  P.igloo = () => once('igloo', () => {
    const L = [MK.at(MK.rock(181, { w: 3, h: 0.36, d: 2.8, c: '#b5dcf6', cap: '#ffffff', capAt: 0.3, lite: true }), 0, -0.14, 0)], brick = (x, y, z) => { const row = Math.floor(y * 7), a = Math.atan2(z, x) + row * 0.35; return Math.abs(Math.sin(a * 6)) < 0.16 || (y * 7) % 1 < 0.12 ? '#a5cdea' : '#f6fbff'; };
    L.push(MK.at(MK.paint(skin(n(36, 22), n(14, 9), (u, v) => { const a = u * TAU, b = v * PI / 2; return [Math.cos(a) * Math.cos(b) * 0.8, Math.sin(b) * 0.72, Math.sin(a) * Math.cos(b) * 0.8]; }), brick), 0, 0.14, 0));
    L.push(MK.paint(MK.at(MK.turn([[0.24, 0], [0.33, 0], [0.33, 0.5], [0.24, 0.5]], n(16, 10)), 0, 0.2, 0.62, PI / 2), '#e4f2fc'), MK.paint(MK.at(new THREE.CircleGeometry(0.245, 14), 0, 0.2, 1.05), '#1d4468')); return MK.join(L);
  });
  P.peak = (i) => once('peak' + i % 5, () => MK.peak(190 + i % 5, { w: 1, h: 1, rock: '#6c9dc9', snow: '#ffffff', snowAt: 0.36, lite }));

  // ---------- Star Drift ----------
  P.asteroid = (i) => once('ast' + i % 6, () => { // lumpy, with a few craters pressed in
    i %= 6; const q = MK.noise(200 + i), r = MK.rand(210 + i), pits = []; for (let k = 0; k < 7; k++) { const a = r() * TAU, y = r() * 2 - 1, c = Math.sqrt(1 - y * y); pits.push([Math.cos(a) * c, y, Math.sin(a) * c, 0.24 + r() * 0.3]); }
    const dent = (d) => { let k = 0; for (const p of pits) { const e = Math.acos(clamp(d[0] * p[0] + d[1] * p[1] + d[2] * p[2], -1, 1)) / p[3]; k += e < 1 ? -0.17 * (1 - e * e) : e < 1.35 ? 0.05 * (1 - Math.abs(e - 1.1) / 0.25) : 0; } return k; };
    const g = MK.blob(n(18, 11), n(13, 8), (d) => { const k = (0.95 + 0.26 * q(d[0] * 1.6, d[1] * 1.6, d[2] * 1.6) + dent(d)); return [d[0] * k * 1.15, d[1] * k * 0.8, d[2] * k]; }); return MK.paint(MK.facet(g), (x, y, z, nx, ny) => mix(mix('#352c52', '#6f63a0', smooth(-0.7, 0.8, ny)), '#9d8fd0', 0.35 * smooth(0, 0.6, q(x * 4, y * 4, z * 4))));
  });
  P.planet = (c, i) => once('planet' + c + i % 3, () => { // bands of cloud, or seas and land, or craters of light
    i %= 3; const q = MK.noise(230 + i), dark = mix(c, '#120a3a', 0.72), lt = mix(mix(c, '#ffffff', 0.2), '#120a3a', 0.24); return MK.paint(MK.ball(1, 1, 1, n(34, 20)), (x, y, z) => { const b = i === 0 ? 0.5 + 0.5 * Math.sin(y * 13 + 1.6 * q(x * 2, y * 5, z * 2)) : i === 1 ? smooth(-0.05, 0.12, q(x * 2.1, y * 2.1, z * 2.1)) : 0.5 + 0.5 * q(x * 3.4, y * 3.4, z * 3.4); const base = i === 1 ? mix(dark, '#4fae96', b * 0.8) : mix(dark, lt, b * 0.85); return Math.abs(y) > 0.86 && i ? '#a9b4d8' : base; });
  });
  P.rings = (c) => once('rings' + c, () => { const L = []; for (const [a, b, k] of [[1.35, 1.6, 0.62], [1.63, 1.98, 0.42], [2.02, 2.2, 0.7]]) L.push(MK.paint(MK.turn([[a, 0.004], [b, 0.004], [b, -0.004], [a, -0.004], [a, 0.004]], n(56, 32)), mix(c, '#1a1048', k))); return MK.join(L); });
  P.station = () => once('station', () => { // a turning wheel with a hub, spokes, windows and two pairs of solar wings
    const L = [], put = (g, c) => L.push(MK.paint(g, c)), q = []; for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU; q.push([Math.cos(a), 0, Math.sin(a)]); }
    put(MK.tube(q, 0.13, n(9, 6), { sub: 1 }), (x, y) => Math.abs(y) < 0.03 ? '#ffe9a8' : '#aeb4d8'); put(MK.turn([[0, -0.5], [0.12, -0.5], [0.16, -0.42], [0.16, -0.2], [0.27, -0.12], [0.27, 0.12], [0.16, 0.2], [0.12, 0.5], [0, 0.52]], n(16, 10)), (x, y) => Math.abs(y) < 0.05 ? '#ffe9a8' : '#c3c8e6');
    for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.4; put(MK.tube([[Math.cos(a) * 0.25, 0, Math.sin(a) * 0.25], [Math.cos(a) * 0.9, 0, Math.sin(a) * 0.9]], 0.05, 6), '#8d93bd'); }
    for (const s of [-1, 1]) { put(MK.tube([[0, s * 0.5, 0], [0, s * 1.5, 0]], 0.03, 5), '#8d93bd'); for (const k of [-1, 1]) for (let i = 0; i < 3; i++) put(MK.at(new THREE.BoxGeometry(0.5, 0.26, 0.02), k * 0.32, s * (0.82 + i * 0.3), 0), i % 2 ? '#2f56c9' : '#3f6be8'); put(MK.at(MK.ball(0.05, 0.05, 0.05, 6), 0, s * 1.54, 0), s > 0 ? '#ff5a7a' : '#7dffb0'); } return MK.join(L);
  });
  // makes a world's shapes ahead of time, one every few frames, so arriving there for the first time doesn't hitch
  const C1 = ['#ff5fa2', '#7ee8c3', '#ffd166', '#a78bfa', '#ff9f1c', '#5ecbff'], six = [0, 1, 2, 3, 4, 5], queue = []; let timer = 0;
  const NEED = {
    candy: () => [P.stick, P.cane, ...C1.flatMap((c) => [() => P.lolly(c), () => P.gumdrop(c)]), ...P.ICING.cup.map((c) => () => P.cupcake(c)), ...P.ICING.donut.map((c) => () => P.donut(c)), ...P.ICING.scoop.map((c) => () => P.scoop(c))],
    neon: () => six.flatMap((i) => P.NEON.map((c) => () => P.tower(i, c))),
    lava: () => six.flatMap((i) => [() => P.crag(i), () => P.basalt(i), () => P.volcano(i)]),
    ice: () => [P.igloo, ...six.flatMap((i) => [() => P.crystals(i), () => P.berg(i), () => P.floe(i), () => P.peak(i)])],
    space: () => [P.station, ...six.map((i) => () => P.asteroid(i)), ...P.STARS.flatMap((c, i) => [() => P.planet(c, i), () => P.rings(c)])]
  };
  P.CANDY = C1; P.NEON = ['#22d3ee', '#f472b6', '#a78bfa', '#facc15']; P.STARS = ['#f472b6', '#22d3ee', '#a78bfa', '#fbbf24', '#fb7185'];
  P.ICING = { cup: ['#ff9ecb', '#fff0d8', '#a9e8ff', '#c9a6ff', '#8a5236'], donut: ['#ff5fa2', '#7a4326', '#a78bfa', '#5ecbff'], scoop: ['#ff8fc7', '#7ee8c3', '#ffd166', '#c4a6ff', '#8fd6ff'] };
  P.warm = (world) => { if (!NEED[world] || made.has('warm' + world)) return; made.set('warm' + world, 1); queue.push(...NEED[world]()); if (!timer) timer = setInterval(() => { const f = queue.shift(); if (f) f(); else { clearInterval(timer); timer = 0; } }, 60); };
  return P;
};
