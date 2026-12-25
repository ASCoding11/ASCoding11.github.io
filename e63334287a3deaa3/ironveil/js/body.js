/* WWII: Frontline: the soldier under the kit. The shapes a figure is made of: the shirt from the belt to the collar, sleeves that
   run in one piece from the shoulder seam to the cuff, trousers from the waistband to the hem over the boot, laced boots, gloved
   and bare hands with fingers, and a modelled head. enemy.js (rig()) puts them on the bones, gear.js dresses them; every soldier
   of both games, the civilian of mission 5 and the Locker's figure are made of these.

   HOW. Everything is a loft: rings of points along a limb, joined up and shaded smooth. A ring says which two bones it hangs
   between and how much on each, so the cloth stretches over a joint instead of two tubes meeting there. Cloth is creased in the
   shape itself (creases(): waves round and along the limb with sharp valleys and round crests, warped by noise, strong where cloth
   bunches: inside the elbow, behind the knee, at the crotch, over the boot) and darker in the valleys. All sizes are finished
   sizes in metres, the figure standing with his arms straight down (enemy.js: J), and every noise read comes from the place
   alone, never from Math.random, so building a figure does not move the game's own random numbers.

   COST. A soldier near you on High and Medium is 28,000 to 36,000 triangles, but weld() shares their corners, so there are fewer
   to move than the older, plainer figure had. Beyond figFine metres (render.js), and always on Low, he is the plain figure
   (`lo`: fewer points round and along, no laces, eyes or stitching), 9,500 to 11,600. His shadow is drawn from a plain version
   of each loft (the part's SH), never from the creased one. */
(function () {
  'use strict';
  const MO = window.MO, PI = Math.PI, B = MO.body = {}, sat = MO.sat, sm = MO.smooth, lerp = MO.lerp;
  /* a value from a list of [at, value] pairs in rising order, eased between them */
  const at = (L, y) => { let i = 0; while (i < L.length - 2 && y > L[i + 1][0]) i++; const a = L[i], b = L[i + 1], t = sat((y - a[0]) / (b[0] - a[0])); return lerp(a[1], b[1], t); };
  const spline = (L, y) => { let i = 0; const n = L.length; while (i < n - 2 && y > L[i + 1][0]) i++;      // (the same, through a smooth curve)
    const p1 = L[i], p2 = L[i + 1], p0 = L[Math.max(0, i - 1)], p3 = L[Math.min(n - 1, i + 2)], h = p2[0] - p1[0], t = sat((y - p1[0]) / h), t2 = t * t, t3 = t2 * t;
    const m1 = i ? (p2[1] - p0[1]) / (p2[0] - p0[0]) * h : p2[1] - p1[1], m2 = i < n - 2 ? (p3[1] - p1[1]) / (p3[0] - p1[0]) * h : p2[1] - p1[1];
    return (2 * t3 - 3 * t2 + 1) * p1[1] + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * p2[1] + (t3 - t2) * m2; };
  B.at = at; B.spline = spline; B.wrap = (a) => wrap(a);
  /* a number wrapped into -PI to PI */
  const wrap = (a) => { while (a > PI) a -= 2 * PI; while (a < -PI) a += 2 * PI; return a; };

  /* creases in cloth. L is a list of waves: { m: how many lie side by side round the limb, k: radians a metre along it (2 PI over the
     distance between two), p: phase, d: how deep (m), e: (a, y) => how much of it there is there, w: how much noise bends it }.
     Returns f(a, y) => [how far out the cloth stands, how light it is]: a the angle round the limb, y the height. */
  B.creases = (L, seed) => (a, y) => {
    let d = 0, sh = 1; const nx = Math.cos(a) * 1.3 + seed, nz = Math.sin(a) * 1.3;
    for (const w of L) { const e = w.e ? w.e(a, y) : 1; if (e < 0.02) continue;
      const n = MO.vnoise(nx + (w.p || 0) * 3.1, y * (w.f || 13) + nz + seed * 1.7) - 0.5, n2 = MO.vnoise(nx * 1.9 + 5.2, y * 9 + nz * 1.9 + (w.p || 0));
      const v = Math.abs(Math.sin((w.m * a + w.k * y + (w.p || 0) + n * (w.w === undefined ? 4 : w.w)) / 2)), g = e * (0.45 + 0.85 * n2);
      d += 1.45 * w.d * g * (Math.pow(v, 0.75) - 0.68); const u = 1 - v; sh *= (1 - Math.min(0.62, 170 * w.d * g) * Math.pow(u, 1.6)) * (1 + Math.min(0.12, 16 * w.d * g) * v * v); }
    return [d, sh]; };

  /* ---- the loft. rings: [{ p: [[x, y, z], ...] (the same number in each, the first point where the seam lies), b: [bone, bone2]
     (indices), w: how much of it follows the first (one number, or one a point), sh: how light (one number, or one a point), tint: [r, g, b] (or one a point) }].
     o: col (a number or [r, g, b]), caps ([start, end]: close that end), open (not closed round), uv ([metres round, metres along]
     of the texture for one turn and the whole length; worked out if not given), fix(i, k, n): change a normal, SH: a plainer
     loft of the same part (from loft() itself, kept as plain arrays) for the shadow, raw: at its finished size (the build pass in rig() leaves it; default true). */
  function weave(rings, o) {
    const n = rings[0].p.length, R = rings.length, pos = [], idx = [], wr = o.open ? n - 1 : n;
    for (const r of rings) for (const p of r.p) pos.push(p[0], p[1], p[2]);
    for (let i = 0; i < R - 1; i++) for (let k = 0; k < wr; k++) { const a = i * n + k, c = i * n + (k + 1) % n; idx.push([a, k, i], [a + n, k, i + 1], [c, k + 1, i], [c, k + 1, i], [a + n, k, i + 1], [c + n, k + 1, i + 1]); }
    const caps = o.caps || [];
    [0, R - 1].forEach((e, q) => { if (!caps[q]) return; const c = pos.length / 3; let x = 0, y = 0, z = 0; for (const p of rings[e].p) { x += p[0] / n; y += p[1] / n; z += p[2] / n; } pos.push(x, y, z);
      for (let k = 0; k < wr; k++) { const a = e * n + k, d = e * n + (k + 1) % n; if (q) idx.push([c, k + 0.5, e], [d, k + 1, e], [a, k, e]); else idx.push([c, k + 0.5, e], [a, k, e], [d, k + 1, e]); } });
    return { n: n, R: R, pos: pos, idx: idx };
  }
  B.loft = (b, mat, rings, o) => {
    o = o || {}; const M = weave(rings, o), n = M.n, R = M.R, pos = M.pos, idx = M.idx, cnt = idx.length;
    // smooth normals, by the area of the faces round each point
    const N0 = new Float32Array(pos.length);
    for (let j = 0; j < cnt; j += 3) { const a = idx[j][0] * 3, c = idx[j + 1][0] * 3, d = idx[j + 2][0] * 3, ux = pos[c] - pos[a], uy = pos[c + 1] - pos[a + 1], uz = pos[c + 2] - pos[a + 2], vx = pos[d] - pos[a], vy = pos[d + 1] - pos[a + 1], vz = pos[d + 2] - pos[a + 2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; for (const v of [a, c, d]) { N0[v] += nx; N0[v + 1] += ny; N0[v + 2] += nz; } }
    if (o.fix) for (let i = 0; i < R; i++) for (let k = 0; k < n; k++) o.fix(pos, N0, (i * n + k) * 3, i, k);
    const s = o.flip ? -1 : 1;
    for (let v = 0; v < N0.length; v += 3) { const l = (Math.hypot(N0[v], N0[v + 1], N0[v + 2]) || 1) * s; N0[v] /= l; N0[v + 1] /= l; N0[v + 2] /= l; }
    // the texture runs round and along it in metres: how far round at the middle ring, how far along between the rings' first points
    let turn = 0; if (o.uv) turn = o.uv[0]; else { const r = rings[R >> 1].p; for (let k = 0; k < (o.open ? n - 1 : n); k++) { const a = r[k], c = r[(k + 1) % n]; turn += Math.hypot(a[0] - c[0], a[1] - c[1], a[2] - c[2]); } }
    const len = [0]; for (let i = 1; i < R; i++) { let l = 0; for (let k = 0; k < n; k += Math.max(1, n >> 2)) { const a = rings[i].p[k], c = rings[i - 1].p[k]; l = Math.max(l, Math.hypot(a[0] - c[0], a[1] - c[1], a[2] - c[2])); } len.push(len[i - 1] + l); }
    const P = new Float32Array(cnt * 3), N = new Float32Array(cnt * 3), U = new Float32Array(cnt * 2), C = new Float32Array(cnt * 3), W = new Float32Array(cnt), VB = new Uint8Array(cnt), V2 = new Uint8Array(cnt);
    const c0 = o.col === undefined ? 1 : o.col, cc = c0.length ? c0 : [c0, c0, c0], uo = o.u0 || 0, vo = o.v0 || 0;
    for (let j = 0; j < cnt; j++) { const q = idx[o.flip ? j - j % 3 + (2 - j % 3) : j], v = q[0], r = rings[q[2]], k = q[1] % n | 0;
      const sh = r.sh === undefined ? 1 : r.sh.length ? r.sh[k] : r.sh, tn = r.tint === undefined ? null : r.tint[0].length ? r.tint[k] : r.tint;
      for (let h = 0; h < 3; h++) { P[j * 3 + h] = pos[v * 3 + h]; N[j * 3 + h] = N0[v * 3 + h]; C[j * 3 + h] = cc[h] * sh * (tn ? tn[h] : 1); }
      U[j * 2] = uo + q[1] / wrapN(o, n) * turn; U[j * 2 + 1] = vo + len[q[2]]; W[j] = r.w === undefined ? 1 : r.w.length ? r.w[k] : r.w; VB[j] = r.b[0]; V2[j] = r.b.length > 1 ? r.b[1] : r.b[0]; }
    const part = { P: P, N: N, U: U, C: C, W: W, VB: VB, V2: V2, bone: rings[R >> 1].b[0], bone2: rings[R >> 1].b[0], raw: o.raw !== false, SH: o.SH || null, ns: !!o.ns };
    (b.b[mat] = b.b[mat] || []).push(part); return part;
  };
  const wrapN = (o, n) => (o.open ? n - 1 : n);
  /* the plain copy of a loft for the shadow: only where it is and what it hangs on */
  B.plain = (rings, o) => { o = o || {}; const M = weave(rings, o), c = M.idx.length, P = new Float32Array(c * 3), W = new Float32Array(c), VB = new Uint8Array(c), V2 = new Uint8Array(c);
    for (let j = 0; j < c; j++) { const q = M.idx[o.flip ? j - j % 3 + (2 - j % 3) : j], r = rings[q[2]]; for (let h = 0; h < 3; h++) P[j * 3 + h] = M.pos[q[0] * 3 + h]; W[j] = r.w === undefined ? 1 : r.w.length ? r.w[q[1] % M.n | 0] : r.w; VB[j] = r.b[0]; V2[j] = r.b.length > 1 ? r.b[1] : r.b[0]; }
    return { P: P, W: W, VB: VB, V2: V2 }; };

  /* ---- the shirt: half-width, half-depth to the front and to the back at each height, from inside the belt to the neck. The kit
     (gear.js) is cut to these: B.trunk(y) and B.onTrunk(a, y) say where the cloth is. */
  const TW = [[0.96, 0.166], [1.03, 0.165], [1.08, 0.168], [1.14, 0.173], [1.2, 0.18], [1.26, 0.186], [1.32, 0.19], [1.38, 0.19], [1.42, 0.187], [1.45, 0.181], [1.475, 0.17], [1.495, 0.15], [1.512, 0.122], [1.53, 0.093], [1.55, 0.072], [1.575, 0.064]];
  const TF = [[0.96, 0.128], [1.03, 0.127], [1.08, 0.129], [1.14, 0.134], [1.2, 0.14], [1.26, 0.146], [1.32, 0.149], [1.38, 0.146], [1.42, 0.137], [1.45, 0.122], [1.475, 0.106], [1.495, 0.092], [1.512, 0.08], [1.53, 0.071], [1.55, 0.066], [1.575, 0.064]];
  const TB = [[0.96, 0.13], [1.03, 0.124], [1.08, 0.125], [1.14, 0.131], [1.2, 0.139], [1.26, 0.146], [1.32, 0.15], [1.38, 0.15], [1.42, 0.145], [1.45, 0.134], [1.475, 0.12], [1.495, 0.105], [1.512, 0.091], [1.53, 0.078], [1.55, 0.069], [1.575, 0.065]];
  B.trunk = (y) => [spline(TW, y), spline(TF, y), spline(TB, y)];
  B.onTrunk = (a, y, off) => { const t = B.trunk(y), s = Math.sin(a), c = Math.cos(a), bx = sm(1.0, 1.2, y) * sm(1.5, 1.42, y);      // (a chest is squarer than an ellipse)
    const px = Math.sign(s) * Math.pow(Math.abs(s), 1 - 0.14 * bx), pz = Math.sign(c) * Math.pow(Math.abs(c), 1 - 0.2 * bx); let x = t[0] * px, z = (c > 0 ? t[1] : t[2]) * pz;
    if (c > 0) z += 0.007 * bx * Math.exp(-Math.pow((Math.abs(x) - 0.085) / 0.045, 2) - Math.pow((y - 1.36) / 0.055, 2));      // the chest muscles, a little
    else z += 0.008 * bx * Math.exp(-Math.pow(x / 0.022, 2)) - 0.006 * bx * Math.exp(-Math.pow((Math.abs(x) - 0.08) / 0.04, 2) - Math.pow((y - 1.4) / 0.06, 2));      // the furrow of the spine, the shoulder blades
    const l = Math.hypot(x / t[0], z / t[1]) || 1; return [x + (off || 0) * (x / t[0] / l), y, z + (off || 0) * (z / t[1] / l)]; };
  /* c: { b, BI, lo, U (the cloth), col, loose (how full it is: 1), y0 (the lowest ring) } */
  B.shirt = (c) => {
    const lo = c.lo, n = lo ? 14 : 24, y0 = c.y0 || 0.985, K = c.loose || 1, sp = c.BI.spine, ch = c.BI.chest;
    const cr = B.creases([{ m: 1, k: 58, p: 0.4, d: 0.006 * K, e: (a, y) => sm(1.2, 1.08, y) * sm(1.0, 1.04, y) }, { m: -2, k: 40, p: 2.1, d: 0.005 * K, e: (a, y) => sm(1.26, 1.14, y) * sm(1.0, 1.06, y) },
      { m: 2, k: 26, p: 1, d: 0.004 * K, e: (a, y) => sm(1.16, 1.24, y) * sm(1.46, 1.38, y) }, { m: 5, k: 9, p: 0.3, d: 0.0035 * K, e: (a, y) => sm(1.2, 1.3, y) * sm(1.47, 1.41, y) },
      { m: -3, k: 34, p: 4, d: 0.005 * K, e: (a, y) => sm(0.5, 0.95, Math.abs(Math.sin(a))) * sm(1.24, 1.32, y) * sm(1.45, 1.4, y) }], 3.3);
    const ring = (y, k, m, flat) => { const p = [], sh = []; for (let i = 0; i < m; i++) { const a = PI + i / m * 2 * PI, f = flat ? [0, 1] : cr(wrap(a), y), blouse = 0.007 * K * sm(1.0, 1.04, y) * sm(1.2, 1.08, y);
      p.push(B.onTrunk(a, y, f[0] + blouse)); sh.push(k * f[1] * (1 - 0.3 * sat((Math.abs(Math.sin(a)) - 0.72) / 0.28) * sm(1.46, 1.4, y) * sm(1.0, 1.1, y)) * (1 - 0.25 * sm(1.05, 0.99, y))); }
      const w = sm(1.26, 1.08, y); return { p: p, sh: sh, b: [ch, sp], w: 1 - w }; };
    const hi = [], step = lo ? 0.05 : 0.0205; for (let y = y0; y < 1.44; y += step) hi.push(y); hi.push(1.445, 1.46, 1.475, 1.487, 1.498, 1.509, 1.52, 1.533, 1.548, 1.565);
    const ys = lo ? hi.filter((y, i) => y < 1.44 || i % 2) : hi;
    B.loft(c.b, c.U, ys.map((y) => ring(y, 1, n)), { col: c.col, flip: true, SH: B.plain([0.99, 1.15, 1.3, 1.42, 1.49, 1.52, 1.56].map((y) => ring(y, 1, 10, true)), { flip: true }) });
  };

  /* ---- a sleeve: from the shoulder seam, round the shoulder, down the arm and past the elbow to the cuff. The shoulder is a quarter
     turn about the armpit: its first ring stands on the side of the chest, its last lies across the arm. */
  const AY = [[0.885, 0.0435], [0.905, 0.0465], [0.93, 0.0475], [0.955, 0.049], [1.0, 0.053], [1.06, 0.058], [1.1, 0.0595], [1.15, 0.061], [1.2, 0.0625], [1.26, 0.065], [1.31, 0.0685], [1.345, 0.071]];      // the sleeve's half-width; its half-depth is a little more
  B.sleeve = (c, s) => {
    const lo = c.lo, BI = c.BI, n = lo ? 10 : 15, U = s > 0 ? 'l' : 'r', K = c.loose || 1, X = 0.2, up = BI[U + 'Up'], fo = BI[U + 'Fo'], ch = BI.chest;
    const inn = (a) => sat(-Math.sin(a)), front = (a) => sat(Math.cos(a) * 1.3 + 0.1), sd = s > 0 ? 1.7 : 8.9;
    const cr = B.creases([{ m: 1, k: 62, p: 1.1, d: 0.0045 * K, e: (a, y) => sm(1.36, 1.3, y) * sm(1.2, 1.26, y) }, { m: -1, k: 74, p: 3.3, d: 0.004 * K, e: (a, y) => 0.8 * sm(1.38, 1.3, y) * sm(1.22, 1.29, y) },
      { m: 0, k: 158, p: 0.6, d: 0.0095 * K, w: 3, e: (a, y) => front(a) * sm(1.065, 1.1, y) * sm(1.235, 1.195, y) }, { m: 1, k: 110, p: 2.2, d: 0.005 * K, e: (a, y) => (1 - 0.7 * front(a)) * sm(1.06, 1.1, y) * sm(1.25, 1.2, y) },
      { m: 1, k: 145, p: 0.2, d: 0.0055 * K, w: 5, e: (a, y) => sm(1.07, 1.0, y) * sm(0.915, 0.945, y) }, { m: -2, k: 90, p: 5, d: 0.0035 * K, e: (a, y) => sm(1.1, 1.05, y) * sm(0.915, 0.95, y) }], sd);
    const crS = B.creases([{ m: 2, k: 0, p: 0.7, d: 0.0045 * K, w: 5, e: () => 1 }, { m: 3, k: 30, p: 2.7, d: 0.0035 * K, w: 4, e: () => 1 }], sd + 4);
    // the shoulder: t from 0 (on the chest) to 1 (across the arm)
    const shoulder = (t, m, flat) => { const f = t * PI / 2, O = [Math.sin(f), Math.cos(f)], cx = 0.128 + 0.075 * Math.sin(f), cy = 1.345 + 0.077 * Math.cos(f), ro = at([[0, 0.088], [0.3, 0.09], [0.6, 0.086], [0.8, 0.077], [1, 0.072]], t), ri = at([[0, 0.082], [0.5, 0.078], [1, 0.071]], t), rz = at([[0, 0.072], [0.3, 0.081], [0.6, 0.086], [1, 0.0785]], t), p = [], sh = [];
      for (let k = 0; k < m; k++) { const a = -PI / 2 + k / m * 2 * PI, sn = Math.sin(a), q = flat ? [0, 1] : crS(wrap(a), 1.35 + t * 0.12), e = (1 - 0.9 * inn(a)) * sm(0, 0.35, t) * sm(1.02, 0.8, t), r = (sn > 0 ? ro : ri) + q[0] * e, rr = rz + q[0] * e;
        p.push([s * (cx + O[0] * r * sn), cy + O[1] * r * sn, Math.cos(a) * rr]); sh.push(lerp(1, q[1], e) * (1 - 0.3 * inn(a)) * (0.94 + 0.08 * sat(sn))); }
      return { p: p, sh: sh, b: [up, ch], w: sm(0.02, 0.72, t) }; };
    const arm = (y, m, flat) => { const r = spline(AY, y), p = [], sh = [];
      for (let k = 0; k < m; k++) { const a = -PI / 2 + k / m * 2 * PI, q = flat ? [0, 1] : cr(wrap(a), y), elb = 0.006 * Math.exp(-Math.pow((y - 1.145) / 0.035, 2)) * sat(-Math.cos(a));
        p.push([s * (X + 0.002 * sm(1.2, 1.34, y) + Math.sin(a) * (r + q[0])), y, Math.cos(a) * (r * 1.1 + q[0] + elb) - 0.003 * sm(1.3, 1.2, y) * sm(1.02, 1.1, y)]); sh.push(q[1] * (1 - 0.3 * inn(a) * sm(1.0, 1.15, y))); }
      return { p: p, sh: sh, b: y > 1.255 ? [up, up] : [up, fo], w: y > 1.255 ? 1 : sm(1.085, 1.215, y) }; };
    const cuff = (y, r, k, m) => { const p = [], sh = []; for (let i = 0; i < m; i++) { const a = -PI / 2 + i / m * 2 * PI; p.push([s * (X + Math.sin(a) * r), y, Math.cos(a) * r * 1.09]); sh.push(k); } return { p: p, sh: sh, b: [fo, fo], w: 1 }; };
    const R = [], T = lo ? [0, 0.25, 0.5, 0.75, 1] : [0, 0.16, 0.32, 0.48, 0.64, 0.8, 0.94]; for (const t of T) R.push(shoulder(t, n));
    const A = lo ? [1.28, 1.2, 1.15, 1.1, 1.04, 0.97] : (() => { const L = []; for (let y = 1.33; y > 1.235; y -= 0.0215) L.push(y); for (let y = 1.222; y > 1.075; y -= 0.0128) L.push(y); for (let y = 1.062; y > 0.94; y -= 0.0145) L.push(y); return L; })();
    for (const y of A) R.push(arm(y, n));
    for (const q of [[0.935, 0.0478, 0.75], [0.931, 0.0505, 0.95], [0.905, 0.05, 0.92], [0.9, 0.0485, 0.6], [0.899, 0.041, 0.35]]) R.push(cuff(q[0], q[1], q[2], n));
    B.loft(c.b, c.U, R, { col: c.col, flip: s < 0, SH: B.plain([shoulder(0, 7, 1), shoulder(0.5, 7, 1), shoulder(1, 7, 1), arm(1.15, 7, 1), arm(0.91, 7, 1)], { flip: s < 0 }) });
    // the arm inside the sleeve at the elbow, so its point keeps its shape when the arm folds
    const b = c.b; b.bone = fo; b.add(new THREE.SphereGeometry(0.053, 8, 5), c.U, MO.xf(s * X, 1.15, -0.007, 0, 0, 0, 1, 1, 1.08), 0.9); const L = b.b[c.U]; Object.assign(L[L.length - 1], { raw: true, ns: true });
  };

  /* ---- a trouser leg: its top half is half of the seat, from the waistband down, split from the other leg by a seam down the front
     and back; at the crotch it closes round the thigh; then the knee, the shin and the hem, bloused over the boot. tuck: it goes
     into a legging or a tall boot instead (no blouse); plain: a civilian's, hanging straight to the shoe. */
  const HW = [[0.8, 0.205], [0.86, 0.203], [0.9, 0.196], [0.94, 0.184], [0.98, 0.172], [1.03, 0.163]], HF = [[0.8, 0.118], [0.88, 0.122], [0.94, 0.122], [1.03, 0.121]], HB = [[0.8, 0.128], [0.86, 0.142], [0.91, 0.144], [0.96, 0.135], [1.03, 0.121]];
  const LX = [[0.24, 0.074], [0.3, 0.076], [0.38, 0.075], [0.44, 0.077], [0.5, 0.081], [0.56, 0.084], [0.64, 0.091], [0.72, 0.098], [0.78, 0.101], [0.86, 0.103]], LZ = [[0.24, 0.083], [0.3, 0.086], [0.38, 0.084], [0.44, 0.085], [0.5, 0.09], [0.56, 0.093], [0.64, 0.101], [0.72, 0.11], [0.78, 0.116], [0.86, 0.125]];
  const LC = [[0.24, -0.006], [0.36, -0.009], [0.44, -0.002], [0.5, 0.01], [0.56, 0.009], [0.7, 0.009], [0.86, -0.004]];      // where its middle is, front to back
  B.legAt = (y) => [spline(LX, y), spline(LZ, y), spline(LC, y)];
  B.trousers = (c, s) => {
    const lo = c.lo, BI = c.BI, n = lo ? 12 : 19, U = s > 0 ? 'l' : 'r', X = 0.105, th = BI[U + 'Th'], sh = BI[U + 'Sh'], hp = BI.hips, K = c.loose || 1, sd = s > 0 ? 5.1 : 11.7, G = 0.86, AL = 0.92, tuck = c.tuck, plain = c.plain;
    const inn = (a) => sat(-Math.sin(a)), front = (a) => sat(Math.cos(a) * 1.4), back = (a) => sat(-Math.cos(a) * 1.4 + 0.1);
    const cr = B.creases([{ m: 1, k: -46, p: 0.5, d: 0.0075 * K, e: (a, y) => (0.35 + 0.65 * inn(a)) * sm(0.7, 0.78, y) * sm(0.94, 0.86, y) }, { m: -2, k: 40, p: 2.4, d: 0.0055 * K, e: (a, y) => sm(0.68, 0.8, y) * sm(0.93, 0.84, y) },
      { m: 3, k: 8, p: 1, d: 0.0045 * K, e: (a, y) => sm(0.52, 0.6, y) * sm(0.82, 0.72, y) }, { m: 1, k: 34, p: 5.3, d: 0.005 * K, e: (a, y) => sm(0.5, 0.58, y) * sm(0.8, 0.7, y) },
      { m: 0, k: 150, p: 0.9, d: 0.011 * K, w: 3, e: (a, y) => back(a) * sm(0.415, 0.45, y) * sm(0.585, 0.545, y) }, { m: 1, k: 84, p: 3, d: 0.0055 * K, e: (a, y) => (c.pad ? 0.35 : 1) * (1 - 0.7 * back(a)) * sm(0.41, 0.45, y) * sm(0.6, 0.55, y) },
      { m: 1, k: 118, p: 1.3, d: (tuck ? 0.003 : plain ? 0.004 : 0.0095) * K, w: 5, e: (a, y) => sm(0.42, 0.34, y) }, { m: -1, k: 96, p: 4.4, d: (tuck ? 0.002 : plain ? 0.003 : 0.007) * K, w: 5, e: (a, y) => sm(0.44, 0.36, y) }], sd);
    const mud = (y) => { const k = c.mud ? sat((0.55 - y) / 0.32) * 0.6 : 0; return k > 0 ? (c.wet ? [1 - 0.32 * k, 1 - 0.31 * k, 1 - 0.27 * k] : [1 - 0.12 * k, 1 - 0.2 * k, 1 - 0.34 * k]) : [1, 1, 1]; };
    const ring = (y, m, flat) => { const p = [], q = [], L = B.legAt(Math.min(y, 0.86)), t = sm(0.79, 0.9, y), W = spline(HW, y), F = spline(HF, y), Bk = spline(HB, y), bl = tuck ? -0.006 * sm(0.46, 0.4, y) : plain ? 0.004 * sm(0.3, 0.12, y) : 0.012 * sm(0.36, 0.28, y);
      for (let k = 0; k < m; k++) { const a = -PI / 2 + k / m * 2 * PI, g = flat ? [0, 1] : cr(wrap(a), y), sn = Math.sin(a), cs = Math.cos(a); let x = X + sn * (L[0] + g[0] + bl), z = L[2] + cs * (L[1] + g[0] + bl);
        if (t > 0) { const a2 = k / m * 2 * PI - PI / 2; let px, pz;      // (its place on the seat: the outer turn from seam to seam, the inner points lie along the middle)
          if (a2 > -AL && a2 < PI + AL) { const u = (a2 + AL) / (PI + 2 * AL) * PI, su = Math.sin(u), cu = Math.cos(u); px = (W + g[0]) * Math.pow(Math.abs(su), 0.94); pz = Math.sign(cu) * Math.pow(Math.abs(cu), 0.9) * ((cu > 0 ? F : Bk) + g[0] * 0.7); if (cu < -0.3) pz += 0.012 * Math.exp(-px * px / 0.0009) * sm(0.97, 0.88, y); }
          else { let u = a2 > PI ? a2 - 2 * PI : a2; u = (u + AL) / (-(PI - 2 * AL)); px = 0; pz = lerp(F - 0.004, -Bk + 0.014, sat(u)); }
          x = lerp(x, px, t); z = lerp(z, pz, t); }
        if (y < G) x = Math.max(x, 0.004 * (1 - sm(0.8, 0.86, y)) + 0.0005); p.push([s * x, y, z]);
        q.push(g[1] * (1 - 0.42 * inn(a) * sm(0.42, 0.74, y) * (1 - 0.5 * t)) * (1 - 0.2 * sm(0.99, 1.02, y))); }
      const w = sm(0.76, 0.97, y); return { p: p, sh: q, tint: mud(y), b: y > 0.7 ? [th, hp] : [th, sh], w: y > 0.7 ? 1 - w : sm(0.425, 0.565, y) }; };
    const ys = lo ? [1.02, 0.97, 0.92, 0.88, 0.84, 0.79, 0.72, 0.63, 0.555, 0.5, 0.445, 0.38, 0.32] : (() => { const L = [1.02, 1.0]; for (let y = 0.98; y > 0.76; y -= 0.022) L.push(y); for (let y = 0.748; y > 0.6; y -= 0.027) L.push(y); for (let y = 0.59; y > 0.42; y -= 0.0145) L.push(y); for (let y = 0.41; y > 0.3; y -= 0.0145) L.push(y); return L; })();
    const R = ys.map((y) => ring(y, n)), hem = (y, k, o, d) => { const r = ring(Math.max(y, 0.26), n), m = B.legAt(0.27); for (const p of r.p) { p[1] = y; if (d) { p[0] = s * X + (p[0] - s * X) * d; p[2] = m[2] + (p[2] - m[2]) * d; } } r.sh = r.sh.map((v) => v * k); r.tint = mud(y); return r; };
    if (plain) { for (const y of [0.26, 0.21, 0.16, 0.12, 0.098]) R.push(hem(y, 1)); R.push(hem(0.094, 0.6, 0, 0.95), hem(0.11, 0.4, 0, 0.9)); }
    else if (tuck) R.push(hem(0.28, 0.8), hem(0.24, 0.6));
    else R.push(hem(0.287, 1), hem(0.272, 0.97), hem(0.258, 0.88, 0, 0.97), hem(0.247, 0.72, 0, 0.9), hem(0.243, 0.45, 0, 0.8));
    B.loft(c.b, c.U, R, { col: c.col, flip: s < 0, fix: (P, N, v) => { if (Math.abs(P[v]) < 0.0012 && P[v + 1] > 0.86) N[v] *= 0.15; },
      SH: B.plain([ring(1.0, 8, 1), ring(0.86, 8, 1), ring(0.7, 8, 1), ring(0.5, 8, 1), ring(0.28, 8, 1)], { flip: s < 0 }) });
    const b = c.b; b.bone = sh; b.add(new THREE.SphereGeometry(0.072, 8, 5), c.U, MO.xf(s * X, 0.495, 0.01, 0, 0, 0, 1, 1, 1.12), c.col); const Q = b.b[c.U]; Object.assign(Q[Q.length - 1], { raw: true, ns: true });
  };

  /* ---- the skirt of a jacket, a smock or a coat: it hangs from under the belt in two halves on the hips, the left lapping over the
     right, each shared toward its hem with its own thigh (more at the front than at the back), so the cloth swings with the legs
     and parts at the front and back. o: { hem, top (heights), rx, rz ([at the hem, at the top]), keep (how much the hem follows
     the thigh), folds (how deep: m), col, vent } */
  B.skirt = (c, o) => { const lo = c.lo, hp = c.BI.hips, m = lo ? 5 : Math.max(7, Math.round((o.top - o.hem) / 0.032)), n = lo ? 9 : 19, long = o.top - o.hem > 0.35;
    for (const s of [1, -1]) { const th = c.BI[(s > 0 ? 'l' : 'r') + 'Th'], lap = s > 0 ? 0.006 : 0, cr = B.creases([{ m: 7, k: 5, p: 0.8, d: o.folds, w: 3, f: 5, e: (a, y) => sm(o.top, o.top - 0.14, y) }, { m: 4, k: -9, p: 2.6, d: o.folds * 0.8, w: 4, f: 6, e: (a, y) => sm(o.top, o.top - 0.22, y) }, { m: 1, k: 70, p: 1, d: 0.004, e: (a, y) => sm(o.top - 0.09, o.top - 0.02, y) }], s > 0 ? 2.2 : 6.4);
      const ring = (v, q, inn, dark, flat) => { const y = lerp(o.top, o.hem, v), p = [], sh = [], w = [], u = Math.pow(v, 0.85); for (let i = 0; i < q; i++) { const a = -0.13 + i / (q - 1) * (PI + 0.26), g = flat ? [0, 1] : cr(s > 0 ? a : a + 9, y), k = lap + g[0] * (0.3 + 0.7 * u) - inn, sag = 0.006 * v * Math.sin(a * 3 + s) + (o.back || 0) * v * sat(-Math.cos(a)); const z = Math.cos(a) * (lerp(o.rz[1], o.rz[0], u) + k);
          p.push([s * Math.sin(a) * (lerp(o.rx[1], o.rx[0], u) + k), y - sag, z]); sh.push(dark * g[1] * (1 - 0.22 * v)); w.push(1 - o.keep * sm(o.top, o.hem, y) * (0.45 + 0.55 * sm(-0.12, 0.12, z))); } return { p: p, sh: sh, w: w, b: [hp, th] }; };
      const R = []; for (let i = 0; i <= m; i++) R.push(ring(i / m, n, 0, 1)); R.push(ring(1, n, 0.007, 0.55), ring(1 - 0.12, n, 0.012, 0.35));
      const q = B.loft(c.b, c.U, R, { col: o.col, open: true, flip: s < 0, SH: B.plain([ring(0, 7, 0, 1, 1), ring(1, 7, 0, 1, 1)], { open: true, flip: s < 0 }) }); q.skirt = 1; } };

  /* ---- a boot: one skin from inside the trouser leg down the shaft, round the heel and along the foot to the toe, on a sole of its
     own with a heel and an arch. c: { mat, col, sole (its colour), lace (the laces' colour, or none), mud, wet } */
  const TOP = [[0.066, 0.3], [0.067, 0.235], [0.066, 0.19], [0.068, 0.155], [0.075, 0.13], [0.09, 0.11], [0.11, 0.094], [0.133, 0.081], [0.157, 0.07], [0.177, 0.059], [0.19, 0.047], [0.198, 0.035], [0.2025, 0.027]];      // [z, y]: down the shin, over the instep to the toe
  const BOT = [[-0.074, 0.3], [-0.073, 0.235], [-0.07, 0.19], [-0.07, 0.15], [-0.08, 0.105], [-0.087, 0.06], [-0.078, 0.026], [-0.03, 0.024], [0.04, 0.02], [0.1, 0.017], [0.155, 0.018], [0.19, 0.019], [0.2, 0.021]];      // down the calf, round the heel, along the sole
  const WID = [0.062, 0.06, 0.056, 0.0525, 0.0515, 0.05, 0.0495, 0.0515, 0.0545, 0.054, 0.0455, 0.032, 0.016], BW = [1, 1, 1, 1, 0.9, 0.62, 0.3, 0.1, 0, 0, 0, 0, 0];
  B.boot = (c, s) => {
    const lo = c.lo, BI = c.BI, n = lo ? 10 : 14, U = s > 0 ? 'l' : 'r', X = 0.105, sh = BI[U + 'Sh'], ft = BI[U + 'Ft'], b = c.b, out = 0.012;
    const mud = (y) => { const k = c.mud ? sat((0.36 - y) / 0.32) * 0.7 : 0; return k > 0 ? (c.wet ? [1 - 0.32 * k, 1 - 0.31 * k, 1 - 0.27 * k] : [1 + 0.1 * k, 1 - 0.04 * k, 1 - 0.2 * k]) : [1, 1, 1]; };
    const ring = (i, m) => { const T = TOP[i], Bt = BOT[i], w = WID[i], p = [], q = [], tn = [], my = (T[1] + Bt[1]) / 2, mz = (T[0] + Bt[0]) / 2, f = sm(4, 8, i);      // (f: 0 on the shaft, 1 along the foot, where the ring is flat underneath)
      for (let k = 0; k < m; k++) { const a = PI + k / m * 2 * PI, sn = Math.sin(a), cs = Math.cos(a), v = cs * (1 - 0.0 * f), wd = w * (1 + 0.1 * f * sat(-cs + 0.2) - 0.16 * f * sat(cs)), sx = Math.sign(sn) * Math.pow(Math.abs(sn), 1 - 0.35 * f);
        const crease = (i > 2 && i < 7 ? 0.0016 : 0.0009) * Math.sin(i * 2.4 + cs * 2 + s) * (cs > -0.3 ? 1 : 0.3), x = s * X + sx * wd + s * out * sm(6, 11, i) * 0.4;
        p.push([x, my + (T[1] - my) * v + (f > 0.5 && cs < -0.6 ? 0 : 0), mz + (T[0] - mz) * v + crease]); q.push((cs < -0.75 && f > 0.4 ? 0.55 : 1) * (i === 2 || i === 4 ? 0.86 : 1) * (cs > 0.86 && i > 1 && i < 7 ? 0.7 : 1) * (i === 0 ? 0.35 : 1)); tn.push(mud(p[k][1])); }
      return { p: p, sh: q, tint: tn, b: [sh, ft], w: BW[i] }; };
    const ii = lo ? [0, 2, 4, 5, 6, 8, 10, 12] : TOP.map((v, i) => i);
    B.loft(b, c.mat, ii.map((i) => ring(i, n)), { col: c.col, caps: [0, 1], flip: false, SH: B.plain([0, 4, 6, 8, 12].map((i) => ring(i, 7)), { caps: [0, 1] }) });
    // the sole: a heel and a tread, each an outline pushed up from the ground, a shade wider than the boot
    const edge = (z) => at([[-0.093, 0.012], [-0.086, 0.034], [-0.065, 0.047], [-0.02, 0.046], [0.03, 0.05], [0.08, 0.057], [0.12, 0.057], [0.16, 0.047], [0.19, 0.0335], [0.2, 0.023], [0.2065, 0.009]], z), slab = (z0, z1, y0, y1, m) => { const o = []; for (let i = 0; i <= m; i++) o.push(lerp(z0, z1, z1 > 0.1 ? 1 - Math.pow(1 - i / m, 1.6) : i / m));      // (closer together at the toe)
      const loop = o.map((z) => [s * X + edge(z) + s * out * sm(0.04, 0.2, z) * 0.4, z]).concat(o.slice().reverse().map((z) => [s * X - edge(z) + s * out * sm(0.04, 0.2, z) * 0.4, z])), rg = (y, g, k) => ({ p: loop.map((q) => [s * X + (q[0] - s * X) * g, y, q[1]]), sh: k, tint: mud(0.02), b: [ft, ft], w: 1 });
      B.loft(b, c.mat, [rg(y0, 0.93, 0.5), rg(y0 + 0.004, 1, 0.8), rg(y1 - 0.003, 1, 1), rg(y1, 0.95, 0.9)], { col: c.sole, caps: [1, 1], ns: true }); };
    slab(-0.093, -0.022, 0, 0.032, lo ? 3 : 6); slab(-0.03, 0.2065, lo ? 0.004 : 0.006, 0.024, lo ? 5 : 11);
    if (c.lace && !lo) { b.bone = sh; const J = [];      // the laces: crossed cords up the front between two rows of eyelets, and the toe cap's seam
      for (let i = 0; i < 7; i++) { const t = i / 6, k = lerp(5.6, 0.9, t), j = Math.min(10, k | 0), u = k - j; J.push([lerp(TOP[j][0], TOP[j + 1][0], u) + 0.003, lerp(TOP[j][1], TOP[j + 1][1], u) + 0.001]); }
      for (let i = 0; i < 6; i++) for (const e of [-1, 1]) { const p0 = [s * X + e * 0.0165, J[i][1], J[i][0] - 0.003], p1 = [s * X - e * 0.0165, J[i + 1][1], J[i + 1][0] - 0.003], q = B.cord(b, c.mat, [p0, [s * X, (p0[1] + p1[1]) / 2, (p0[2] + p1[2]) / 2 + 0.005], p1], 0.0021, c.lace, 4); q.ns = true; if (i < 2) { q.bone = q.bone2 = ft; } } }
  };

  /* a cord or a cable: a thin tube through some points, on the bone b.bone. Marked as at its finished size */
  B.cord = (b, mat, pts, r, col, seg) => { const v = pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])), g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(v), Math.max(2, (pts.length - 1) * 2), r, seg || 5, false);
    b.add(g, mat, null, col); const L = b.b[mat], q = L[L.length - 1]; q.raw = true; q.ns = true; return q; };
  /* a flat strap through some points, w wide and t thick, its face turned away from the line through (ox, oz), curved smoothly:
     vest straps, slings, webbing. fore: it runs up the front, over and down the back instead (over a
     shoulder), its width across him; face: the way it faces, given. m: how many pieces */
  B.ribbon = (b, mat, pts, w, t, col, o) => { o = o || {}; const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2]))), m = o.m || (pts.length - 1) * 3, P = [], N = [], F = [], Y = new THREE.Vector3(), Z = new THREE.Vector3(), X = new THREE.Vector3(), q = new THREE.Vector3();
    for (let i = 0; i <= m; i++) { c.getPoint(i / m, q); c.getTangent(i / m, Y); if (o.face) Z.set(o.face[0], o.face[1], o.face[2]); else if (o.fore) Z.set(1, 0, 0).cross(Y); else Z.set(q.x - (o.ox || 0), 0, q.z - (o.oz || 0)); Z.addScaledVector(Y, -Z.dot(Y)).normalize(); X.crossVectors(Y, Z);
      const e = (i === 0 || i === m) && o.taper ? 0.7 : 1, A = (sx, sz) => [q.x + X.x * w / 2 * sx * e + Z.x * t * sz, q.y + X.y * w / 2 * sx * e + Z.y * t * sz, q.z + X.z * w / 2 * sx * e + Z.z * t * sz]; F.push({ p: [A(-1, 0), A(-1, 0.6), A(-0.82, 1), A(0.82, 1), A(1, 0.6), A(1, 0)], X: X.clone(), Z: Z.clone() }); }
    const nn = (f, k) => { const s = [[-1, 0.1], [-0.8, 0.6], [-0.2, 1], [0.2, 1], [0.8, 0.6], [1, 0.1]][k], l = Math.hypot(s[0], s[1]); return [(f.X.x * s[0] + f.Z.x * s[1]) / l, (f.X.y * s[0] + f.Z.y * s[1]) / l, (f.X.z * s[0] + f.Z.z * s[1]) / l]; };
    for (let i = 0; i < m; i++) for (let k = 0; k < 5; k++) { const A = F[i], E = F[i + 1]; for (const [f, j] of [[A, k], [A, k + 1], [E, k + 1], [A, k], [E, k + 1], [E, k]]) { P.push(...f.p[j]); N.push(...nn(f, j)); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); b.add(g, mat, null, col); const L = b.b[mat], r = L[L.length - 1]; r.raw = true; return r; };
  /* something soft and full: a box with round edges whose front (+z) and sides swell and whose lower half sags. Pouches, packs.
     o: r (the edge's roundness), puff (how far the front swells), sag; flat: 3 x 4 pieces on Low */
  B.soft = (w, h, d, o) => { o = o || {}; const lo = o.lo, r = Math.min(o.r || 0.012, w / 2.2, h / 2.2, d / 2.2), pf = o.puff === undefined ? 0.12 * Math.min(w, h) : o.puff, sg = o.sag || 0;
    const nx = lo ? 3 : 5, ny = lo ? 3 : 6, nz = 3, g = new THREE.BoxGeometry(w, h, d, nx, ny, nz), p = g.attributes.position, hx = w / 2 - r, hy = h / 2 - r, hz = d / 2 - r, snap = (v, half, core, m) => { const u = v / half, k = Math.round((u + 1) / 2 * m); return k === 0 || k === m ? v : k === 1 ? -core : k === m - 1 ? core : v; }, V = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { let x = snap(p.getX(i), w / 2, hx, nx), y = snap(p.getY(i), h / 2, hy, ny), z = snap(p.getZ(i), d / 2, hz, nz); const cx = MO.clamp(x, -hx, hx), cy = MO.clamp(y, -hy, hy), cz = MO.clamp(z, -hz, hz); V.set(x - cx, y - cy, z - cz); const l = V.length(); if (l > 1e-6) { V.multiplyScalar(r / l); x = cx + V.x; y = cy + V.y; z = cz + V.z; }
      const u = 2 * x / w, v = 2 * y / h, low = 0.5 - v * 0.5; if (z > 0) z += pf * (1 - u * u) * (1 - v * v * v * v) * (1 + sg * (low - 0.5) * 2) * (2 * z / d); x += Math.sign(x) * pf * 0.35 * Math.abs(u) * (1 - v * v) * (z > -d * 0.3 ? 1 : 0.3); p.setXYZ(i, x, y, z); }
    // the normals run on round the corners: points of the box's six sides that lie together share theirs
    g.computeVertexNormals(); const N = g.attributes.normal, H = new Map(); for (let i = 0; i < p.count; i++) { const k = Math.round(p.getX(i) * 5e3) + ',' + Math.round(p.getY(i) * 5e3) + ',' + Math.round(p.getZ(i) * 5e3), e = H.get(k) || H.set(k, [0, 0, 0, []]).get(k); e[0] += N.getX(i); e[1] += N.getY(i); e[2] += N.getZ(i); e[3].push(i); }
    H.forEach((e) => { const l = Math.hypot(e[0], e[1], e[2]) || 1; for (const i of e[3]) N.setXYZ(i, e[0] / l, e[1] / l, e[2] / l); });
    g.userData.sh = [w, h, d + pf, r]; return g; };
  /* a panel that lies round the body: like gear.js's band (angles a0 to a1 round (cx, cz), from y0 to y1, numbers or functions of the
     angle, on the ellipse rx by rz, each may be [bottom, top]) but filled like a cushion: t thick in the middle, falling away
     to nothing over the last e metres before its edge. on(a, y, off): lay it on some other surface instead (r: about how far that
     is from the middle). shade(a, y): how light. Vests' plate bags, collars, belts, pads. */
  B.pad = (o) => { const n = o.n || 12, m = o.m || 6, RX = o.rx.length ? o.rx : [o.rx, o.rx], RZ = o.rz.length ? o.rz : [o.rz, o.rz], Y0 = typeof o.y0 === 'function' ? o.y0 : () => o.y0, Y1 = typeof o.y1 === 'function' ? o.y1 : () => o.y1, full = o.a1 - o.a0 > 6.28, cx = o.cx || 0, cz = o.cz || 0, e = o.e || 0.014, P = [], I = [], C = [];
    const mean = o.on ? o.r || 0.17 : (RX[0] + RX[1] + RZ[0] + RZ[1]) / 4, wid = (o.a1 - o.a0) * mean, U = [], Vv = []; const cut = (L, k, len) => { const q = Math.min(0.3, e / len); for (let i = 0; i <= k; i++) { const u = i / k; L.push(i === 0 ? 0 : i === k ? 1 : k > 3 ? (i === 1 ? q * 0.4 : i === k - 1 ? 1 - q * 0.4 : lerp(q, 1 - q, (i - 2) / (k - 4 || 1))) : u); } };
    if (full) for (let i = 0; i <= n; i++) U.push(i / n); else cut(U, n, wid); cut(Vv, m, Math.abs(Y1((o.a0 + o.a1) / 2) - Y0((o.a0 + o.a1) / 2)));
    for (const v of Vv) for (const u of U) { const a = lerp(o.a0, o.a1, u), y0 = Y0(a), y1 = Y1(a), h = y1 - y0, y = lerp(y0, y1, v), du = full ? 1 : Math.min(u, 1 - u) * wid / e, dv = Math.min(v, 1 - v) * h / e, dd = Math.min(1, Math.min(du, dv)), th = o.t * Math.sqrt(1 - (1 - dd) * (1 - dd)) * (1 + (o.puff || 0) * (1 - Math.pow(2 * v - 1, 2)));
      if (o.on) P.push(...o.on(a, y, th)); else P.push(cx + Math.sin(a) * (lerp(RX[0], RX[1], v) + th), y, cz + Math.cos(a) * (lerp(RZ[0], RZ[1], v) + th)); const k = o.shade ? o.shade(a, y) : 1, g = k * (0.72 + 0.28 * dd); C.push(g, g, g); }
    const row = U.length; for (let j = 0; j < Vv.length - 1; j++) for (let i = 0; i < row - 1; i++) { const a = j * row + i; I.push(a, a + 1, a + row, a + 1, a + row + 1, a + row); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
    if (full) { const N = g.attributes.normal; for (let j = 0; j < Vv.length; j++) { const a = j * row, c = a + row - 1, x = N.getX(a) + N.getX(c), y = N.getY(a) + N.getY(c), z = N.getZ(a) + N.getZ(c), l = Math.hypot(x, y, z) || 1; N.setXYZ(a, x / l, y / l, z / l); N.setXYZ(c, x / l, y / l, z / l); } }
    return g; };

  /* ---- a hand closed round a grip (enemy.js: HOLE is the middle of the fist, the grip runs front to back): the palm, four fingers bent
     round under it and up again, the thumb across them. c: { mat, col, k (how thick: gloves), nail } */
  B.hand = (c, s) => {
    const b = c.b, lo = c.lo, W = [0.2 * s, 0.89, 0], k = c.k || 1, put = (g, m, cl) => { b.add(g, c.mat, m, cl); const L = b.b[c.mat], q = L[L.length - 1]; q.raw = true; q.ns = true; return q; };
    const cl = (v) => (c.col.length ? [c.col[0] * v, c.col[1] * v, c.col[2] * v] : c.col * v), bone = b.bone;
    // the back of the hand: from the wrist, widening to the knuckles
    const Y = [[0.012, 0.021, 0.027, 0.009], [-0.012, 0.0195, 0.031, 0.006], [-0.036, 0.0185, 0.0385, 0.003], [-0.062, 0.0175, 0.043, 0.002], [-0.082, 0.0155, 0.043, -0.001], [-0.094, 0.0105, 0.04, -0.008]], n = lo ? 8 : 12;
    B.loft(b, c.mat, Y.map((r, i) => { const p = [], sh = []; for (let j = 0; j < n; j++) { const a = -PI / 2 + j / n * 2 * PI, sn = Math.sin(a), cs = Math.cos(a), kn = i > 2 && i < 5 && sn > 0.2 ? 0.0022 * Math.abs(Math.sin(cs * 2 * PI)) : 0; p.push([W[0] + s * (r[3] + (Math.sign(sn) * Math.pow(Math.abs(sn), 0.8) * r[1] + kn) * k), W[1] + r[0], Math.sign(cs) * Math.pow(Math.abs(cs), 0.8) * r[2] * k]); sh.push(sn < -0.3 ? 0.72 : 1); } return { p: p, sh: sh, b: [bone, bone], w: 1 }; }), { col: c.col, caps: [1, 1], flip: s < 0, ns: true });
    // a finger: bones of it as tapered tubes with round joints
    const digit = (pts, r, dark) => { const seg = lo ? 4 : 6; for (let i = 0; i < pts.length - 1; i++) { const a = new THREE.Vector3(...pts[i]), e = new THREE.Vector3(...pts[i + 1]), d = e.clone().sub(a), h = d.length(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), r0 = r * (1 - i * 0.07) * k, r1 = r * (1 - (i + 1) * 0.07) * k;
      put(new THREE.CylinderGeometry(r1, r0, h, seg, 1, true), new THREE.Matrix4().compose(a.clone().add(e).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1)), cl(dark * (1 - i * 0.07))); put(new THREE.SphereGeometry(r1 * 1.03, seg, 3), MO.xf(e.x, e.y, e.z), cl(dark * (1 - i * 0.07))); } };
    const F = (z, l, r) => digit([[W[0] + s * 0.004, W[1] - 0.084, z], [W[0] - s * 0.013, W[1] - 0.084 - 0.023 * l, z], [W[0] - s * 0.04, W[1] - 0.084 - 0.017 * l, z * 0.97], [W[0] - s * 0.05, W[1] - 0.084 + 0.012, z * 0.94]], r, 0.92);
    F(0.0315, 1, 0.0112); F(0.0105, 1.12, 0.0115); F(-0.0105, 1.05, 0.0113); F(-0.031, 0.85, 0.0102);
    digit([[W[0] - s * 0.004, W[1] - 0.026, 0.03], [W[0] - s * 0.018, W[1] - 0.05, 0.048], [W[0] - s * 0.036, W[1] - 0.07, 0.05]], 0.0118, 0.95);      // the thumb
  };

  /* ---- the head. Half-width, face and back of the skull at each height; the features are pushed out of and into that. `cover`
     (0 to 1): knitwear over it: the features sink, everything stands a little further out. EYE is where goggles and glasses go. */
  const FW = [[1.545, 0.05], [1.565, 0.052], [1.578, 0.057], [1.592, 0.066], [1.61, 0.0735], [1.63, 0.079], [1.65, 0.0835], [1.672, 0.0865], [1.695, 0.0885], [1.72, 0.0885], [1.742, 0.083], [1.76, 0.071], [1.772, 0.053], [1.78, 0.028]];
  const FF = [[1.545, 0.043], [1.565, 0.052], [1.576, 0.074], [1.588, 0.087], [1.604, 0.0875], [1.615, 0.09], [1.63, 0.0905], [1.65, 0.0895], [1.672, 0.0865], [1.69, 0.0945], [1.715, 0.0945], [1.738, 0.084], [1.756, 0.067], [1.77, 0.045], [1.78, 0.02]];
  const FB = [[1.545, 0.056], [1.565, 0.058], [1.59, 0.066], [1.62, 0.08], [1.65, 0.093], [1.68, 0.1], [1.71, 0.101], [1.735, 0.094], [1.756, 0.077], [1.77, 0.055], [1.78, 0.03]];
  const g2 = (x, y, cx, cy, sx, sy) => Math.exp(-Math.pow((x - cx) / sx, 2) - Math.pow((y - cy) / sy, 2));
  B.skull = (a, y, cover) => { const w = spline(FW, y), f = spline(FF, y), k = spline(FB, y), s = Math.sin(a), c = Math.cos(a); let x = w * Math.sign(s) * Math.pow(Math.abs(s), 0.86), z = c > 0 ? f * Math.pow(c, 0.82) : k * -Math.pow(-c, 0.95); const ax = Math.abs(x), cv = 1 - 0.72 * (cover || 0);
    if (c > 0) { let d = 0; d += 0.0245 * Math.exp(-Math.pow(ax / (0.0072 + 0.0062 * sm(1.665, 1.638, y)), 2)) * sm(1.688, 1.642, y) * sm(1.6265, 1.6335, y);      // the nose
      d += 0.006 * g2(ax, y, 0.0125, 1.636, 0.0062, 0.006) - 0.012 * g2(ax, y, 0.0325, 1.671, 0.0165, 0.0095) + 0.005 * g2(ax, y, 0.03, 1.689, 0.026, 0.0065);      // its wings, the eye sockets, the brow
      d += 0.0055 * g2(ax, y, 0.056, 1.652, 0.019, 0.013) - 0.004 * g2(ax, y, 0.055, 1.62, 0.016, 0.016);      // the cheekbones, the hollow under them
      d += 0.0045 * g2(ax, y, 0, 1.6165, 0.021, 0.0042) + 0.0042 * g2(ax, y, 0, 1.6065, 0.018, 0.0042) - 0.005 * g2(ax, y, 0, 1.6115, 0.022, 0.0016) - 0.004 * g2(ax, y, 0, 1.598, 0.016, 0.004) + 0.005 * g2(ax, y, 0, 1.585, 0.018, 0.008);      // the lips, the chin
      z += d * cv; }
    const o = 0.0085 * (cover || 0), l = Math.hypot(x, z) || 1; return [x + x / l * o, y, z + z / l * o]; };
  /* c: { mat, col (skin or knit), cover, hair ([r, g, b], as a share of col, or none), paint (camouflage paint: a function of the place giving a
     tint), eyes: true draws them } */
  B.head = (c) => {
    const lo = c.lo, b = c.b, hd = c.BI.head, ch = c.BI.chest, aa = [], n = lo ? 14 : 26, cv = c.cover || 0;
    for (let i = 0; i < n; i++) { const u = i / n * 2 - 1; aa.push((u - (lo ? 0.3 : 0.45) * Math.sin(u * PI) / PI) * PI); }      // (points round it, closer together across the face)
    const ys = lo ? [1.548, 1.576, 1.6, 1.625, 1.64, 1.66, 1.675, 1.69, 1.715, 1.742, 1.764, 1.778] : cv ? [1.547, 1.563, 1.577, 1.59, 1.604, 1.618, 1.633, 1.648, 1.663, 1.678, 1.693, 1.71, 1.728, 1.745, 1.76, 1.772, 1.78] : [1.547, 1.562, 1.573, 1.582, 1.59, 1.598, 1.6045, 1.609, 1.6117, 1.6145, 1.619, 1.6245, 1.6295, 1.634, 1.639, 1.645, 1.652, 1.659, 1.666, 1.672, 1.678, 1.684, 1.69, 1.697, 1.707, 1.72, 1.735, 1.75, 1.763, 1.773, 1.78];
    const R = ys.map((y) => { const p = [], sh = [], tn = []; for (const a of aa) { const q = B.skull(a, y, cv), ax = Math.abs(q[0]), f = Math.cos(a) > 0; p.push(q); let k = 1;
        if (!cv && f) { k *= 1 - 0.55 * g2(ax, y, 0.033, 1.674, 0.0185, 0.0105) - 0.35 * g2(ax, y, 0, 1.6115, 0.023, 0.0022) - 0.25 * g2(ax, y, 0, 1.6275, 0.015, 0.004) - 0.16 * g2(ax, y, 0.055, 1.618, 0.02, 0.018); k *= 1 + 0.08 * g2(ax, y, 0, 1.65, 0.008, 0.016); }
        k *= 1 - 0.35 * sm(1.585, 1.555, y); if (cv) k *= 0.96 + 0.04 * Math.cos(y * 700);
        const hair = c.hair && ((!f && y > 1.615) || (f && ax > 0.074 && y > 1.66) || y > (f ? 1.75 : 1.628)); sh.push(k); let t = [1, 1, 1]; if (hair) { const h = 0.8 + 0.4 * MO.vnoise(q[0] * 260, y * 150 + q[2] * 120); t = [c.hair[0] * h, c.hair[1] * h, c.hair[2] * h]; } else if (c.paint) t = c.paint(q[0], y, q[2]);
        else if (!cv && f && y < 1.63 && c.beard) { const v = c.beard * sm(1.632, 1.61, y) * (1 - 0.8 * g2(ax, y, 0, 1.6115, 0.02, 0.008)); t = [1 - 0.42 * v, 1 - 0.38 * v, 1 - 0.32 * v]; } tn.push(t); }
      return { p: p, sh: sh, tint: tn, b: [hd, ch], w: sm(1.535, 1.565, y) }; });
    B.loft(b, c.mat, R, { col: c.col, caps: [0, 1], flip: true, uv: [0.5, 0.25], SH: B.plain([1.55, 1.6, 1.67, 1.74, 1.778].map((y) => ({ p: [0, 1, 2, 3, 4, 5, 6, 7].map((i) => B.skull(-PI + i / 8 * 2 * PI, y, 1)), b: [hd, hd], w: 1 })), { caps: [0, 1], flip: true }) });
    if (c.neck !== false) { const nk = [[1.49, 0.066, 0.066], [1.52, 0.058, 0.06], [1.55, 0.053, 0.057], [1.585, 0.052, 0.056]]; B.loft(b, c.mat, nk.map((q) => { const p = []; for (let k = 0; k < 10; k++) { const a = PI + k / 10 * 2 * PI; p.push([Math.sin(a) * q[1], q[0], Math.cos(a) * q[2] - 0.004]); } return { p: p, sh: 0.78, tint: c.paint ? c.paint(0, 1.56, 0) : [1, 1, 1], b: [hd, ch], w: sm(1.5, 1.57, q[0]) }; }), { col: c.col, flip: true, ns: true }); }
    if (cv) return;
    const put = (g, m, cl) => { b.bone = hd; b.add(g, c.mat, m, cl); const L = b.b[c.mat], q = L[L.length - 1]; q.raw = true; q.ns = true; return q; }, cl = (r, g, bb) => { const t = c.col.length ? c.col : [c.col, c.col, c.col]; return [t[0] * r, t[1] * g, t[2] * bb]; }, pt = c.paint ? c.paint(0.09, 1.66, 0) : [1, 1, 1];
    for (const s of [-1, 1]) { put(new THREE.SphereGeometry(0.0185, lo ? 6 : 10, lo ? 4 : 7), MO.xf(s * 0.0905, 1.659, -0.008, 0, s * 0.35, s * -0.12, 0.36, 1.45, 0.95), cl(0.86 * pt[0], 0.8 * pt[1], 0.78 * pt[2])); if (!lo) put(new THREE.SphereGeometry(0.0105, 7, 5), MO.xf(s * 0.0955, 1.661, -0.006, 0, s * 0.35, 0, 0.32, 1.35, 0.8), cl(0.42, 0.34, 0.32));      // ears
      if (lo) { put(new THREE.SphereGeometry(0.0105, 6, 4), MO.xf(s * 0.0325, 1.671, 0.0725, 0, 0, 0, 1.2, 0.6, 0.6), cl(0.3, 0.3, 0.32)); continue; }
      put(new THREE.SphereGeometry(0.0118, 10, 7), MO.xf(s * 0.0325, 1.6705, 0.0672), cl(0.92, 1.02, 1.12)); put(new THREE.SphereGeometry(0.0055, 8, 5), MO.xf(s * 0.032, 1.6705, 0.0768, 0, 0, 0, 1.08, 1.08, 0.55), cl(0.13, 0.115, 0.11));      // the eye, its iris
      put(new THREE.SphereGeometry(0.0135, 10, 5, 0, 2 * PI, 0, 1.05), MO.xf(s * 0.0325, 1.6702, 0.0664, 0.24), cl(0.82 * pt[0], 0.76 * pt[1], 0.74 * pt[2])); put(new THREE.SphereGeometry(0.0132, 10, 4, 0, 2 * PI, PI - 0.98, 0.98), MO.xf(s * 0.0325, 1.6702, 0.0664, -0.16), cl(0.8 * pt[0], 0.72 * pt[1], 0.7 * pt[2]));      // its lids
      B.ribbon(b, c.mat, [[s * 0.012, 1.6855, 0.0945], [s * 0.028, 1.6905, 0.0945], [s * 0.05, 1.686, 0.0835]], 0.0075, 0.002, cl(0.3, 0.26, 0.24), { m: 4, face: [s * 0.2, 0, 1] }).ns = true; b.bone = hd; } };      // the brow
  /* a finished geometry with each corner kept once and an index over them: the graphics card then works out (and keeps in
     memory) one corner where the plain list of triangles has four to six. Corners are the same only if everything about them is */
  /* the same figure for a man so far off that a pixel covers more of him than `cell` metres: corners that share a cell
     and a bone become one of them (the one nearest their middle), and the triangles that closes up are
     dropped. What hangs on the bone `fine` or the one after it (his rifle and what moves on it, thinner than a cell) has smaller cells, and keeps its sides apart. It borrows the full figure's corners and adds only an index, so it costs almost no memory. */
  B.thin = (g, cell, fine) => {
    const P = g.attributes.position.array, N = g.attributes.normal.array, SI = g.attributes.skinIndex.array, ix = g.index && g.index.array; if (!ix) return g;
    const c = P.length / 3, cells = new Map(), of = new Array(c), rep = new Uint32Array(c), s3 = (v) => (v > 0.45 ? 2 : v < -0.45 ? 0 : 1);
    for (let i = 0, j = 0; i < c; i++, j += 3) {
      const gun = SI[i * 4] >= fine, e = gun ? cell * 0.4 : cell, w = gun ? s3(N[j]) * 9 + s3(N[j + 1]) * 3 + s3(N[j + 2]) : 0;
      const k = ((((Math.floor(P[j] / e) + 256) * 512 + Math.floor(P[j + 1] / e) + 64) * 512 + Math.floor(P[j + 2] / e) + 256) * 27 + w) * 64 + SI[i * 4];
      let q = cells.get(k); if (!q) cells.set(k, q = { x: 0, y: 0, z: 0, n: 0, d: 1e9, i: 0 }); q.x += P[j]; q.y += P[j + 1]; q.z += P[j + 2]; q.n++; of[i] = q; }
    for (let i = 0, j = 0; i < c; i++, j += 3) { const q = of[i], d = Math.hypot(P[j] - q.x / q.n, P[j + 1] - q.y / q.n, P[j + 2] - q.z / q.n); if (d < q.d) { q.d = d; q.i = i; } }
    for (let i = 0; i < c; i++) rep[i] = of[i].i;
    const out = [], seen = new Set(); for (let i = 0; i < ix.length; i += 3) { const a = rep[ix[i]], b = rep[ix[i + 1]], d = rep[ix[i + 2]]; if (a === b || b === d || a === d) continue;
      const m = Math.min(a, b, d), k = m === a ? a + '_' + b + '_' + d : m === b ? b + '_' + d + '_' + a : d + '_' + a + '_' + b; if (seen.has(k)) continue; seen.add(k); out.push(a, b, d); }
    const t = new THREE.BufferGeometry(); for (const n in g.attributes) t.setAttribute(n, g.attributes[n]); t.setIndex(new THREE.BufferAttribute(c > 65535 ? new Uint32Array(out) : new Uint16Array(out), 1)); t.boundingSphere = g.boundingSphere; return t;
  };
  B.weld = (g) => {
    const names = Object.keys(g.attributes), n = g.attributes.position.count, W = [];
    for (const k of names) { const a = g.attributes[k].array; if (a instanceof Float32Array) for (let i = 0; i < a.length; i++) if (a[i] === 0) a[i] = 0;      // (-0 and 0 are the same place)
      const u = new Uint32Array(a.buffer, a.byteOffset, a.byteLength >> 2); W.push([u, u.length / n]); }
    let size = 1; while (size < n * 2) size <<= 1; const T = new Int32Array(size).fill(-1), ix = new (n > 65535 ? Uint32Array : Uint16Array)(n), keep = new Int32Array(n); let m = 0;
    for (let v = 0; v < n; v++) { let h = 2166136261; for (const [u, st] of W) for (let j = v * st, e = j + st; j < e; j++) { h ^= u[j]; h = Math.imul(h, 16777619); h ^= h >>> 15; }
      let q = (h >>> 0) & (size - 1);
      for (;;) { const o = T[q]; if (o < 0) { T[q] = m; keep[m] = v; ix[v] = m++; break; }
        const w = keep[o]; let same = true; for (let k = 0; k < W.length && same; k++) { const u = W[k][0], st = W[k][1]; for (let j = 0; j < st; j++) if (u[v * st + j] !== u[w * st + j]) { same = false; break; } }
        if (same) { ix[v] = o; break; } q = (q + 1) & (size - 1); } }
    for (const k of names) { const a = g.attributes[k], st = a.itemSize, A = new a.array.constructor(m * st); for (let i = 0; i < m; i++) for (let j = 0; j < st; j++) A[i * st + j] = a.array[keep[i] * st + j]; g.setAttribute(k, new THREE.BufferAttribute(A, st)); }
    g.setIndex(new THREE.BufferAttribute(ix, 1)); return g; };
})();
