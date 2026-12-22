/*
 * Backrooms 1v1–4v4: what the people and the guns look like. Load after three.js; index.html and locker.js both use it.
 *
 *   const S = BRSuit({ THREE, hi })              hi: finer shapes (off on phones)
 *   S.bake(spec, palette)                        the geometry of a figure: { legL, legR, torso, head, arms }, each
 *                                                { lit, glow } (one mesh per moving part, plus one for what glows)
 *   S.PLAIN, S.ENTITY                            the hazmat suit everyone starts in, and the thing you practise against
 *   S.gun(i, skin)                               a gun as one geometry; skin: how locker.js recolours it
 *
 * A figure is still written as a list of boxes, the way locker.js has always done it: [w,h,d, x,y,z, colour, rx,ry,rz,
 * shape] on a leg (hip at 0, floor at -.86), the body, the head or the arms, measured against the plain box figure the game
 * began with (OLD, below). Nothing is drawn as those boxes: every part is cut into small faces and `fit` moves them from the
 * box figure onto the real one, so a stripe wraps round a trouser leg and a number follows the back of a chest. What
 * stands well away from the body (a pack, a hat brim) keeps its place and only gets rounded edges.
 *
 * Looks only: hits, movement and the camera never read any of this, and the figure is as big as the box one (0.92 m
 * across the arms against 0.84 m, 2.07 m tall against 2.05 m; what a shot can hit is 0.84 m across).
 * The front of a figure is -z.
 */
window.BRSuit = function (X) {
  'use strict';
  const { THREE, hi } = X, V3 = THREE.Vector3, PI = Math.PI;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
  const bump = (v, c, w) => Math.exp(-((v - c) * (v - c)) / (w * w));

  // =====================================================================
  //  The real body. Rows from bottom to top: [y, half width, back, front, squareness, how far forward it sits]
  // =====================================================================
  const TORSO = [[0.6, 0.385, 0.27, 0.27, 2.6, 0], [0.76, 0.34, 0.225, 0.22, 2.6, 0], [0.86, 0.325, 0.205, 0.205, 2.7, 0], [0.95, 0.318, 0.2, 0.2, 2.6, 0], [1.1, 0.335, 0.212, 0.212, 2.5, 0], [1.28, 0.362, 0.222, 0.232, 2.5, 0],
    [1.4, 0.366, 0.22, 0.222, 2.5, 0], [1.47, 0.342, 0.204, 0.2, 2.4, 0], [1.53, 0.285, 0.185, 0.178, 2.2, 0], [1.58, 0.215, 0.165, 0.158, 2, 0], [1.64, 0.18, 0.15, 0.15, 2, 0]];
  const LEG = [[-0.87, 0.146, 0.163, 0.244, 2.7, 0], [-0.8, 0.147, 0.162, 0.234, 2.6, 0], [-0.755, 0.134, 0.15, 0.178, 2.4, 0], [-0.71, 0.122, 0.138, 0.135, 2.2, 0], [-0.655, 0.133, 0.15, 0.14, 2.2, 0], [-0.6, 0.138, 0.154, 0.138, 2.3, 0],
    [-0.5, 0.13, 0.142, 0.136, 2.3, 0], [-0.42, 0.13, 0.132, 0.142, 2.3, 0], [-0.3, 0.138, 0.142, 0.14, 2.4, 0], [-0.12, 0.148, 0.156, 0.15, 2.5, 0], [0, 0.146, 0.158, 0.152, 2.6, 0]];
  // the old box: half widths the parts were written against (the boot was a bigger box than the leg)
  const row = [0, 0, 0, 0, 0, 0];
  function rowAt(R, y) { let i = 0; while (i < R.length - 2 && R[i + 1][0] < y) i++; const a = R[i], b = R[i + 1], t = clamp((y - a[0]) / (b[0] - a[0]), 0, 1); for (let k = 0; k < 6; k++) row[k] = lerp(a[k], b[k], t); return row; }
  // x, z from a box cross-section (half sizes ow, back ob, front of) to a row's rounded one
  function round2(p, r, ow, ob, of, f0, f1) {
    const od = p[2] > 0 ? ob : of, u = p[0] / ow, v = p[2] / od, m = Math.max(Math.abs(u), Math.abs(v)); if (m < 1e-5) return;
    const far = smooth(f0, f1, m); if (far >= 1) return; const n = r[4], a = u / m, b = v / m, s = Math.pow(Math.pow(Math.abs(a), n) + Math.pow(Math.abs(b), n), -1 / n), rd = p[2] > 0 ? r[2] : r[3];
    const ox = m > 1 ? r[1] + (m - 1) * ow : r[1] * m, oz = m > 1 ? rd + (m - 1) * od : rd * m;   // what stood 5 mm off the box stands 5 mm off the body
    p[0] = lerp(a * s * ox, p[0], far); p[2] = lerp(b * s * oz + r[5], p[2], far);
  }
  // the arms: a path from the shoulder, down round the elbow and forward to the gun, in the arms' own frame (the shoulders'
  // height is 0). The old arm was a straight stick; along it, t runs 0 at the shoulder to 1 at the wrist.
  const ARM = [
    { c: [-0.26, -0.05, -0.26], ry: -0.35, p: [[-0.335, -0.035, 0.015], [-0.375, -0.3, -0.14], [-0.29, -0.34, -0.43], [0.075, -0.165, -0.735]], a: [-0.95, 0.35, -0.1], b: [-0.35, 0.9, -0.5] },
    { c: [0.3, -0.05, -0.22], ry: 0, p: [[0.335, -0.035, 0.015], [0.37, -0.33, -0.03], [0.34, -0.37, -0.26], [0.2, -0.195, -0.44]], a: [0.95, 0.35, -0.1], b: [0.55, 0.8, -0.2] }];
  const ARM_R = [[-0.2, 0.112], [0, 0.112], [0.16, 0.106], [0.42, 0.09], [0.56, 0.092], [0.8, 0.074], [0.93, 0.064], [1.3, 0.064]];
  function bez(P, t, k) { const u = 1 - t; return u * u * u * P[0][k] + 3 * u * u * t * P[1][k] + 3 * u * t * t * P[2][k] + t * t * t * P[3][k]; }
  function dbez(P, t, k) { const u = 1 - t; return 3 * u * u * (P[1][k] - P[0][k]) + 6 * u * t * (P[2][k] - P[1][k]) + 3 * t * t * (P[3][k] - P[2][k]); }
  const _T = new V3(), _U = new V3(), _N = new V3();
  function armAt(i, t, out) {
    const A = ARM[i], P = A.p, q = clamp(t, 0, 1), e = t - q; _T.set(dbez(P, q, 0), dbez(P, q, 1), dbez(P, q, 2)); const len = _T.length(); _T.divideScalar(len);
    out.set(bez(P, q, 0), bez(P, q, 1), bez(P, q, 2)).addScaledVector(_T, e * 0.62);
    _U.set(lerp(A.a[0], A.b[0], q), lerp(A.a[1], A.b[1], q), lerp(A.a[2], A.b[2], q)); _U.addScaledVector(_T, -_U.dot(_T)).normalize(); _N.crossVectors(_T, _U);
    let k = 0; while (k < ARM_R.length - 2 && ARM_R[k + 1][0] < t) k++; const a = ARM_R[k], b = ARM_R[k + 1]; return lerp(a[1], b[1], clamp((t - a[0]) / (b[0] - a[0]), 0, 1));
  }
  const _o = new V3();
  // p (an [x, y, z] to be changed) from the box figure to the real one
  const FIT = {
    free() {},
    torso(p) { const r = rowAt(TORSO, p[1]); round2(p, r, 0.37, 0.22, 0.22, 1.42, 1.95); },
    leg(p) {
      const y = p[1], r = rowAt(LEG, y), k = smooth(-0.65, -0.71, y); round2(p, r, lerp(0.14, 0.155, k), lerp(0.15, 0.16, k), lerp(0.15, 0.22, k), 1.7, 2.6);
      // the cloth creases behind the knee and where it's tucked into the boot
      const c = 0.05 * bump(y, -0.6, 0.075) * Math.sin(y * 74 + p[0] * 9) + 0.034 * bump(y, -0.43, 0.09) * Math.sin(y * 62 - p[0] * 8) * (p[2] > 0 ? 1.3 : 0.6) + 0.02 * bump(y, -0.12, 0.1) * Math.sin(y * 46 + p[0] * 14); p[0] *= 1 + c; p[2] *= 1 + c;
    },
    head(p) {
      const q = [Math.abs(p[0]) / 0.27, Math.abs(p[1]) / 0.27, Math.abs(p[2]) / 0.27], m = Math.max(q[0], q[1], q[2]); if (m < 1e-5) return; const far = smooth(1.45, 2, m), n = 2.9;
      const s = lerp(Math.pow(Math.pow(q[0] / m, n) + Math.pow(q[1] / m, n) + Math.pow(q[2] / m, n), -1 / n), 1, far), k = 1 - 0.12 * smooth(0.02, -0.27, p[1]) * (1 - far); p[0] *= s * k; p[1] *= s; p[2] *= s * lerp(1, k, 0.5);
    },
    arms(p, i) {
      const A = ARM[i], c = Math.cos(A.ry), s = Math.sin(A.ry), X0 = p[0] - A.c[0], Z0 = p[2] - A.c[2], dx = X0 * c - Z0 * s, u = X0 * s + Z0 * c, dy = p[1] - A.c[1], t = (0.31 - u) / 0.62, r = armAt(i, t, _o);
      const m = Math.max(Math.abs(dx), Math.abs(dy)) / 0.085; let a = dx, b = dy;
      if (m > 1e-5) { const far = smooth(2, 3, m), n = 2.2, S = Math.pow(Math.pow(Math.abs(dx) / 0.085 / m, n) + Math.pow(Math.abs(dy) / 0.085 / m, n), -1 / n), o = m > 1 ? r + (m - 1) * 0.085 : r * m, w = 1 + 0.045 * bump(t, 0.5, 0.13) * Math.sin(t * 60 + dx * 20); a = lerp(dx / 0.085 / m * S * o * w, dx, far); b = lerp(dy / 0.085 / m * S * o * w, dy, far); }
      p[0] = _o.x + _N.x * a + _U.x * b; p[1] = _o.y + _N.y * a + _U.y * b; p[2] = _o.z + _N.z * a + _U.z * b;
    }
  };
  // soft baked shade: darker where the sun of the ceiling panels doesn't reach (inside the legs, under the arms and chin)
  const SHADE = {
    free: () => 1,
    torso: (p, n) => (1 - 0.2 * smooth(0.5, 1, Math.abs(n.x)) * smooth(1, 1.2, p[1]) * smooth(1.46, 1.38, p[1])) * (1 - 0.12 * smooth(1.05, 0.88, p[1])),
    leg: (p, n, s) => (1 - 0.3 * smooth(0.1, 0.9, -s * n.x) * smooth(-0.75, -0.3, p[1])) * lerp(0.84, 1, smooth(-0.86, -0.4, p[1])) * (1 - 0.22 * smooth(-0.1, 0.02, p[1])),
    head: (p) => 1 - 0.22 * smooth(-0.1, -0.3, p[1]),
    arms: () => 1
  };

  // =====================================================================
  //  Cutting parts into faces
  // =====================================================================
  function Buf() { return { p: [], n: [], c: [], i: [], m: [], mn: [], k: [] }; }
  const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new V3(), _n = new V3(), _a = new V3(), _b = new V3(), _c = new THREE.Color(), t3 = [0, 0, 0];
  // one patch of surface: at(a, b, out) for a, b in the given lines; every corner's direction is measured on the finished
  // surface, a hair in from its edge, so round things shade round and edges stay edges. way: 1 if a, b and out go round like
  // x, y and z, -1 if the other way
  function sheet(B, as, bs, at, nor, col, way) {
    const base = B.p.length / 3, na = as.length, nb = bs.length, E = 0.0025, a0 = as[0], a1 = as[na - 1], b0 = bs[0], b1 = bs[nb - 1];
    for (let j = 0; j < nb; j++) for (let i = 0; i < na; i++) {
      const a = as[i], b = bs[j], da = a > (a0 + a1) / 2 ? -E : E, db = b > (b0 + b1) / 2 ? -E : E; at(a, b, t3); const x = t3[0], y = t3[1], z = t3[2];
      at(a + da, b, t3); _a.set(t3[0] - x, t3[1] - y, t3[2] - z); at(a, b + db, t3); _b.set(t3[0] - x, t3[1] - y, t3[2] - z); _n.crossVectors(_a, _b); if (da * db * way < 0) _n.negate();
      if (_n.lengthSq() < 1e-16) nor(a, b, _n); else _n.normalize();
      B.p.push(x, y, z); B.n.push(_n.x, _n.y, _n.z); col(a, b, x, y, z, _n, B.c);
    }
    // which way round the triangles go: the same way the corner in the middle faces
    for (let j = 0; j < nb - 1; j++) for (let i = 0; i < na - 1; i++) {
      const A = base + j * na + i, C = A + 1, D = A + na, F = D + 1, P = B.p, N = B.n; _a.set(P[F * 3] - P[A * 3], P[F * 3 + 1] - P[A * 3 + 1], P[F * 3 + 2] - P[A * 3 + 2]); _b.set(P[D * 3] - P[C * 3], P[D * 3 + 1] - P[C * 3 + 1], P[D * 3 + 2] - P[C * 3 + 2]); _v.crossVectors(_a, _b);
      if (_v.x * (N[A * 3] + N[F * 3]) + _v.y * (N[A * 3 + 1] + N[F * 3 + 1]) + _v.z * (N[A * 3 + 2] + N[F * 3 + 2]) >= 0) B.i.push(A, C, F, A, F, D); else B.i.push(A, F, C, A, D, F);
    }
  }
  const lines = (h, r, step, max) => { const L = [-h]; if (r) L.push(-h + r); const n = clamp(Math.ceil((h - r) * 2 / step), 1, max || 9); for (let i = 1; i < n; i++) L.push(lerp(-h + r, h - r, i / n)); if (r) L.push(h - r); L.push(h); return L; };
  const AX = [[0, 1, 2], [1, 2, 0], [2, 0, 1]];
  // a box with rounded edges. put(p): where a point of it ends up; hide(face normal): leave that face out; own: round it in
  // plan too (a hat's crown or brim); axis: it goes right round a limb that runs along this axis, so only its two ends are
  // rounded over
  function boxPart(B, w, h, d, r, step, put, turn, col, hide, own, axis) {
    const H = [w / 2, h / 2, d / 2], q = [0, 0, 0];
    for (let c = 0; c < 3; c++) for (const s of [-1, 1]) {
      const [, ia, ib] = [c, AX[c][1], AX[c][2]]; _n.set(0, 0, 0).setComponent(c, s); if (hide && hide(_n)) continue;
      const nor = (a, b, o) => { o.set(0, 0, 0).setComponent(c, s); turn(o); };
      const at = (a, b, o) => {
        q[c] = s * H[c]; q[ia] = a; q[ib] = b;
        if (axis != null) { const e = Math.abs(q[axis]) > H[axis] - r * 0.6 ? 1 : 0, i = (axis + 1) % 3, j = (axis + 2) % 3; if (e) { q[i] *= 1 - r / H[i]; q[j] *= 1 - r / H[j]; } }
        else if (r) { let l = 0; const k0 = clamp(q[0], -H[0] + r, H[0] - r), k1 = clamp(q[1], -H[1] + r, H[1] - r), k2 = clamp(q[2], -H[2] + r, H[2] - r); q[0] -= k0; q[1] -= k1; q[2] -= k2; l = r / (Math.hypot(q[0], q[1], q[2]) || 1); q[0] = k0 + q[0] * l; q[1] = k1 + q[1] * l; q[2] = k2 + q[2] * l; }
        if (own) { const u = q[0] / H[0], v = q[2] / H[2], m = Math.max(Math.abs(u), Math.abs(v)); if (m > 1e-5) { const k = m / Math.pow(Math.pow(Math.abs(u), own) + Math.pow(Math.abs(v), own), 1 / own); q[0] *= k; q[2] *= k; } }
        o[0] = q[0]; o[1] = q[1]; o[2] = q[2]; put(o);
      };
      sheet(B, lines(H[ia], axis == null || ia === axis ? r : 0, step), lines(H[ib], axis == null || ib === axis ? r : 0, step), at, nor, (a, b, x, y, z, n, C) => col(c, s, a / H[ia], b / H[ib], x, y, z, n, C), s);
    }
  }
  // a round part: a profile [radius, y] turned round y
  function turnPart(B, prof, rx, rz, seg, put, turn, col, bent) {
    const as = []; for (let i = 0; i <= seg; i++) as.push(i / seg * PI * 2);
    for (let k = 0; k < prof.length - 1; k++) { const [r0, y0] = prof[k], [r1, y1] = prof[k + 1]; const at = (a, b, o) => { const r = lerp(r0, r1, b); o[0] = Math.sin(a) * r * rx; o[1] = lerp(y0, y1, b); o[2] = Math.cos(a) * r * rz; put(o); }, dn = Math.hypot(r1 - r0, y1 - y0) || 1;
      const nor = (a, b, o) => { const s = (y0 - y1) / dn || 0, t = (r1 - r0) / dn; o.set(Math.sin(a) * s, t, Math.cos(a) * s); turn(o); }; const n0 = B.n.length; sheet(B, as, [0, 1], at, nor, (a, b, x, y, z, n, C) => col(3, 0, a / PI - 1, k + b, x, y, z, n, C), -1);
      if (!bent) for (let i = 0; i < as.length * 2; i++) { nor(as[i % as.length], 0, _n); const o = n0 + i * 3; B.n[o] = _n.x; B.n[o + 1] = _n.y; B.n[o + 2] = _n.z; } }
  }
  function ballPart(B, rx, ry, rz, seg, put, turn, col, bent) {
    const as = [], bs = []; for (let i = 0; i <= seg; i++) as.push(i / seg * PI * 2); const m = Math.max(4, seg >> 1); for (let i = 0; i <= m; i++) bs.push(i / m * PI);
    const n0 = B.n.length; sheet(B, as, bs, (a, b, o) => { o[0] = Math.sin(a) * Math.sin(b) * rx; o[1] = Math.cos(b) * ry; o[2] = Math.cos(a) * Math.sin(b) * rz; put(o); }, (a, b, o) => { o.set(Math.sin(a) * Math.sin(b) / rx, Math.cos(b) / ry, Math.cos(a) * Math.sin(b) / rz).normalize(); turn(o); }, (a, b, x, y, z, n, C) => col(4, 0, 0, Math.cos(b), x, y, z, n, C), -1);
    let o = n0; if (!bent) for (const b of bs) for (const a of as) { _n.set(Math.sin(a) * Math.sin(b) / rx, Math.cos(b) / ry, Math.cos(a) * Math.sin(b) / rz).normalize(); turn(_n); B.n[o++] = _n.x; B.n[o++] = _n.y; B.n[o++] = _n.z; }
  }
  // a hose or cable through some points
  function tubePart(B, pts, r, seg, sub, col, taper) {
    const c = new THREE.CatmullRomCurve3(pts.map((p) => new V3(...p))), n = (pts.length - 1) * sub, fr = c.computeFrenetFrames(n, false), base = B.p.length / 3;
    for (let i = 0; i <= n; i++) { c.getPoint(i / n, _o); const R = taper ? r * lerp(1, taper, i / n) : r; for (let k = 0; k <= seg; k++) { const a = k / seg * PI * 2; _n.copy(fr.normals[i]).multiplyScalar(Math.cos(a)).addScaledVector(fr.binormals[i], Math.sin(a)); B.p.push(_o.x + _n.x * R, _o.y + _n.y * R, _o.z + _n.z * R); B.n.push(_n.x, _n.y, _n.z); col(5, 0, 0, i / n, _o.x, _o.y, _o.z, _n, B.c); } }
    for (let i = 0; i < n; i++) for (let k = 0; k < seg; k++) { const a = base + i * (seg + 1) + k, b = a + 1, d = a + seg + 1; B.i.push(a, b, d, b, d + 1, d); }
  }
  function finish(B, bend) {
    if (!B.p.length) return null; const g = new THREE.BufferGeometry(), F = (a, n) => new THREE.BufferAttribute(new Float32Array(a), n);
    g.setAttribute('position', F(B.p, 3)); g.setAttribute('normal', F(B.n, 3)); g.setAttribute('color', F(B.c, 3)); g.setAttribute('ga', F(B.k.length ? B.k : new Array(B.p.length / 3 * 2).fill(0), 2)); g.setIndex(B.p.length / 3 > 65535 ? new THREE.BufferAttribute(new Uint32Array(B.i), 1) : new THREE.BufferAttribute(new Uint16Array(B.i), 1));
    if (bend) { // the same leg with its knee bent, to blend towards while running
      const p = [], n = []; for (let i = 0; i < B.p.length; i += 3) { const y = B.p[i + 1], z = B.p[i + 2], a = 1.25 * smooth(-0.33, -0.52, y), c = Math.cos(a), s = Math.sin(a), dy = y + 0.42, dz = z - 0.02; p.push(B.p[i], -0.42 + dy * c + dz * s, 0.02 - dy * s + dz * c); n.push(B.n[i], B.n[i + 1] * c + B.n[i + 2] * s, -B.n[i + 1] * s + B.n[i + 2] * c); }
      g.morphAttributes.position = [F(p, 3)]; g.morphAttributes.normal = [F(n, 3)];
    }
    g.computeBoundingSphere(); if (bend) g.boundingSphere.radius += 0.4; return g;
  }

  // =====================================================================
  //  A figure
  // =====================================================================
  const resolve = (c, P) => typeof c === 'string' ? (c === 'V' ? { glow: P.V } : { lit: P[c] }) : c > 0xffffff ? { glow: c - 0x1000000 } : { lit: c };
  const STEP = hi ? 0.075 : 0.125, STEPS = { torso: STEP, leg: STEP * 0.92, head: STEP * 0.95, arms: hi ? 0.046 : 0.08, free: STEP };
  // the old box of each limb, and which way it runs
  const BOX = { torso: [0.72, 9, 0.43, 1], leg: [0.275, 9, 0.295, 1], head: [0.52, 9, 0.52, 1], arms: [0.165, 0.165, 9, 2], free: [9, 9, 9, 1] };
  // Layers of cloth a few millimetres apart were fine on flat boxes; on a round body they need a little more room between them
  const ROOM = { torso: [0.37, 0.22], leg: [0.14, 0.15], head: [0.27, 0.27, 0.27] };
  function spread(p, R) {
    const e = Math.max(Math.abs(p[0]) - R[0], Math.abs(p[2]) - R[1], R[2] ? Math.abs(p[1]) - R[2] : -1); if (e <= 0.0005 || e > 0.09) return; const g = 0.011 * smooth(0, 0.016, e) * (1 - smooth(0.04, 0.09, e));
    if (Math.abs(p[0]) > R[0]) p[0] += Math.sign(p[0]) * g; if (Math.abs(p[2]) > R[1]) p[2] += Math.sign(p[2]) * g; if (R[2] && Math.abs(p[1]) > R[2]) p[1] += Math.sign(p[1]) * g;
  }
  // the parts of one limb (kind: leg, torso, head, arms; s: which leg, -1 or 1)
  function limb(kind, list, P, s) {
    const lit = Buf(), glow = Buf(), fit = FIT[kind], shade = SHADE[kind];
    let cap = 0; const peak = kind === 'head' && list.some((q) => q && !q.tube && q[0] > 0.4 && q[1] < 0.06 && q[2] > 0.15 && q[5] < -0.3); if (kind === 'head') for (const q of list) if (q && !q.tube && q[0] > 0.575 && q[2] > 0.54 && q[1] > 0.1) cap = Math.max(cap, q[2] / 2 - q[5]);
    for (const q of list) {
      if (!q) continue; if (q.hand != null) { hand(lit, q.hand, P[q.c] != null ? P[q.c] : q.c, q.dark); continue; }
      const R = resolve(q.tube ? q.c : q[6], P), B = R.glow != null ? glow : lit; _c.setHex(R.glow != null ? R.glow : R.lit); const cr = _c.r, cg = _c.g, cb = _c.b, gl = B === glow;
      if (q.tube) { const arm = q.arm; tubePart(B, q.tube.map((p) => { p = p.slice(); if (q.fit !== false) fit(p, arm); return p; }), q.r, hi ? 6 : 5, hi ? 4 : 2, (c, _, a, b, x, y, z, n, C) => { const k = gl ? 1 : (n.y < 0 ? 1 + 0.3 * n.y : 1); C.push(cr * k, cg * k, cb * k); }, q.taper); continue; }
      let [w, h, d, x, y, z, , rx, ry, rz, shape] = q; _e.set(rx || 0, ry || 0, rz || 0); _q.setFromEuler(_e); const Q0 = _q.clone(), turned = !!(rx || ry || rz), arm = kind === 'arms' ? (x < 0 && !(z < -0.6) ? 0 : 1) : 0;
      const min = Math.min(w, h, d), flat = min < 0.045, plate = kind === 'head' && !turned && w > 0.28 && d > 0.15 && y - h / 2 > 0.1 && !(y < 0.22 && w > 0.53 && w < 0.575), brim = plate && h < 0.07;
      // a hat sits on the hood as it is: only its own outline is rounded
      if (cap && w > 0.38 && h > 0.18 && d < 0.07 && z < -0.2 && d / 2 - z < cap) z += peak ? 0.024 : -0.018; // (the window goes under a cap with a peak, and in front of a helmet)
      const own = plate ? (brim && Math.abs(z) > 0.2 ? 2.6 : 2.15) : 0, r = flat || (!hi && !plate && Math.max(w, h, d) < 0.17) ? (brim ? min * 0.3 : 0) : Math.min(plate ? h * 0.36 : min * 0.3, 0.045), base = q.base;
      const room = plate || q.fit === false || kind === 'arms' || kind === 'free' ? null : ROOM[kind];
      const put = (p) => { if (turned) { _v.set(p[0], p[1], p[2]).applyQuaternion(Q0); p[0] = _v.x; p[1] = _v.y; p[2] = _v.z; } p[0] += x; p[1] += y; p[2] += z; if (room) spread(p, room); if (!plate && q.fit !== false) fit(p, arm); };
      const turn = (n) => { if (turned) n.applyQuaternion(Q0); };
      const visor = gl && w > 0.3 && h > 0.08;
      const col = (c, sd, a, b, px, py, pz, n, C) => {
        let k = 1; if (gl) { if (visor && c === 2) { const g = a * 0.9 + b * 0.34; k = 0.7 + 0.26 * b + 0.55 * bump(g, -0.42, 0.17) + 0.25 * bump(g, 0.12, 0.07); } }
        else { t3[0] = px; t3[1] = py; t3[2] = pz; k = shade(t3, n, s) * (n.y < 0 ? 1 + 0.26 * n.y : 1); if (kind === 'arms' && py < -0.2) k *= 0.93; }
        C.push(cr * k, cg * k, cb * k);
      };
      if (shape === 'c') { const b = Math.min(h, w, d) * 0.16, sg = hi ? (w > 0.12 ? 16 : 10) : 8; turnPart(B, hi ? [[0, h / 2], [0.5 - b / w, h / 2], [0.5, h / 2 - b], [0.5, 0], [0.5, -h / 2 + b], [0.5 - b / w, -h / 2], [0, -h / 2]] : [[0, h / 2], [0.5, h / 2 - b * 0.5], [0.5, -h / 2 + b * 0.5], [0, -h / 2]], w, d, sg, put, turn, col, kind === 'arms'); }
      else if (shape === 'o') ballPart(B, w / 2, h / 2, d / 2, hi ? 12 : 8, put, turn, col, kind === 'arms');
      else {
        // round the whole limb, or a piece on it? (what lies against the body is never seen, so it's left out)
        const L = BOX[kind], wrap = !plate && !own && (kind === 'arms' ? w >= L[0] && h >= L[1] : !turned && w >= L[0] && d >= L[2]), hw = kind === 'torso' ? 0.37 : kind === 'leg' ? 0.14 : 0.27, hd = kind === 'torso' ? 0.22 : kind === 'leg' ? 0.15 : 0.27; let hide = null;
        if (base) hide = (n) => kind === 'torso' ? n.y < -0.5 : kind === 'leg' ? n.y > 0.5 : kind === 'arms';
        if (base && kind === 'arms') hide = (n) => Math.abs(n.z) > 0.9 && !turned;
        else if (!wrap && !turned && !plate && kind !== 'arms' && kind !== 'free') hide = (n) => (n.x && n.x * x < 0 && Math.abs(x) - w / 2 < hw + 0.012 && Math.abs(x) + w / 2 > hw) || (n.z && n.z * z < 0 && Math.abs(z) - d / 2 < hd + 0.012 && Math.abs(z) + d / 2 > hd);
        boxPart(B, w, h, d, base ? 0 : wrap ? Math.min(0.016, min * 0.3, Math.max(0.003, (w - L[0]) * 0.5 - 0.004)) : r, own ? 0.09 : visor ? (hi ? 0.034 : 0.06) : flat && Math.max(w, h, d) < 0.09 ? 1 : STEPS[kind] * (wrap || base ? 1 : 1.2), put, turn, col, hide, own, wrap && !base ? L[3] : null);
      }
    }
    return { lit: finish(lit, kind === 'leg'), glow: finish(glow, kind === 'leg') };
  }
  // Gloved hands, in the arms' frame: the right one round the pistol grip with a finger on the trigger, the left one under
  // the handguard. (The three guns all have their grip and handguard in these places.)
  function hand(B, i, hex, dark) {
    _c.setHex(hex); const r = _c.r, g = _c.g, b = _c.b, id = (p) => p, col = (c, s, a, d, x, y, z, n, C) => { const k = 1 + 0.24 * Math.min(0, n.y); C.push(r * k, g * k, b * k); };
    const box = (w, h, d, x, y, z, rx, ry, rz) => { _e.set(rx || 0, ry || 0, rz || 0); const Q0 = new THREE.Quaternion().setFromEuler(_e); boxPart(B, w, h, d, Math.min(w, h, d) * 0.42, 0.2, (p) => { _v.set(p[0], p[1], p[2]).applyQuaternion(Q0); p[0] = _v.x + x; p[1] = _v.y + y; p[2] = _v.z + z; }, (n) => n.applyQuaternion(Q0), col, null, 0); };
    const finger = (pts, w) => tubePart(B, pts, w, hi ? 6 : 5, 2, col, 0.86);
    if (i) { // right
      box(0.05, 0.115, 0.1, 0.2, -0.155, -0.468, 0.32, 0.1, 0.12); box(0.085, 0.07, 0.085, 0.2, -0.178, -0.43, 0.5, 0.2, 0);
      finger([[0.205, -0.112, -0.5], [0.202, -0.11, -0.555], [0.176, -0.108, -0.585]], 0.017);
      for (let k = 0; k < 3; k++) { const y = -0.142 - k * 0.029, z = -0.51 + k * 0.011; finger([[0.21, y, z + 0.02], [0.2, y, z - 0.03], [0.16, y, z - 0.043], [0.122, y, z - 0.022], [0.118, y, z + 0.006]], 0.0172); }
      finger([[0.185, -0.112, -0.445], [0.135, -0.108, -0.452], [0.118, -0.112, -0.5]], 0.0185);
    } else { // left
      box(0.09, 0.045, 0.11, 0.142, -0.122, -0.785, 0, -0.35, 0.12); box(0.085, 0.07, 0.08, 0.098, -0.146, -0.752, 0.1, -0.7, 0.1);
      for (let k = 0; k < 4; k++) { const z = -0.742 - k * 0.031; finger([[0.15, -0.126, z], [0.2, -0.112, z - 0.002], [0.222, -0.075, z - 0.004], [0.207, -0.045, z - 0.004]], 0.0168); }
      finger([[0.115, -0.12, -0.755], [0.094, -0.082, -0.79], [0.104, -0.05, -0.815]], 0.0185);
    }
  }

  // ---------- the plain boxes every figure is built on: b colours (leg, boot, torso, hood, sleeve, glove) ----------
  const mark = (q) => { q.base = 1; return q; };
  function basePart(kind, b, o) {
    o = o || {};
    if (kind === 'leg') return [mark([0.28, 0.86, 0.3, 0, -0.43, 0, b.leg]), b.boot == null ? null : [0.312, 0.16, 0.395, 0, -0.78, -0.0225, b.boot], b.boot == null ? null : [0.332, 0.03, 0.424, 0, -0.847, -0.0215, 0x17161a], b.boot == null ? null : [0.315, 0.045, 0.34, 0, -0.69, 0, b.boot]];
    if (kind === 'torso') return [mark([0.74, 0.72, 0.44, 0, 1.22, 0, b.torso]), [0.735, 0.14, 0.436, 0, 0.83, 0, b.hips == null ? b.leg : b.hips]];
    if (kind === 'head') return [mark([0.54, 0.54, 0.54, 0, 0, 0, b.hood])];
    const arm = (i, u, w, len, c) => { const A = ARM[i], q = [w, w, len, A.c[0] + u * Math.sin(A.ry), A.c[1], A.c[2] + u * Math.cos(A.ry), c, 0, A.ry, 0]; return q; }, ng = o.noGlove || [0, 0];
    return [0, 1].flatMap((i) => [mark(arm(i, 0.005, 0.17, 0.61, b.sleeve)), arm(i, 0.31, 0.165, 0.17, b.sleeve).concat('o'), ng[i] ? null : arm(i, -0.245, 0.19, 0.1, b.glove), ng[i] ? null : { hand: i, c: b.glove }]);
  }

  // =====================================================================
  //  The suit everyone starts in: a hazmat suit with a big window, a pair of air tanks, and boots and gloves in the trim
  // =====================================================================
  const RUB = 0x1c1d22, MET = 0x9aa3ad, both = (f) => [f(-1), f(1)];
  const TANKS = (c, band, lamp) => [[0.36, 0.46, 0.07, 0, 1.25, 0.245, RUB], ...both((s) => [0.19, 0.47, 0.19, s * 0.102, 1.265, 0.312, c, 0, 0, 0, 'c']), ...both((s) => [0.165, 0.14, 0.165, s * 0.102, 1.49, 0.312, c, 0, 0, 0, 'o']), [0.42, 0.045, 0.215, 0, 1.39, 0.312, RUB], [0.42, 0.045, 0.215, 0, 1.12, 0.312, RUB],
    ...both((s) => [0.05, 0.06, 0.05, s * 0.102, 1.57, 0.312, MET, 0, 0, 0, 'c']), [0.25, 0.035, 0.045, 0, 1.592, 0.312, MET], [0.13, 0.13, 0.05, 0, 1.255, 0.392, RUB], lamp && [0.09, 0.05, 0.03, 0, 1.28, 0.41, 'V'], lamp && [0.09, 0.022, 0.03, 0, 1.23, 0.41, 'V']];
  const HOSES = (c) => both((s) => ({ tube: [[s * 0.1, 1.59, 0.31], [s * 0.2, 1.66, 0.2], [s * 0.29, 1.6, 0.0], [s * 0.24, 1.5, -0.2], [s * 0.13, 1.44, -0.29], [s * 0.05, 1.42, -0.27]], r: 0.022, c, fit: false }));
  const PLAIN = {
    leg: (s) => [[0.23, 0.2, 0.05, 0, -0.415, -0.16, 'D'], [0.15, 0.1, 0.035, 0, -0.415, -0.192, 'K2'], [0.292, 0.05, 0.312, 0, -0.27, 0, 'K'], [0.02, 0.15, 0.17, s * 0.152, -0.16, 0, 'D'], [0.022, 0.05, 0.18, s * 0.158, -0.105, 0, 'K2'], [0.24, 0.05, 0.03, 0, -0.765, -0.185, 'K2']],
    torso: [[0.1, 0.62, 0.02, 0, 1.2, -0.232, 'K'], [0.76, 0.085, 0.462, 0, 0.92, 0, 'D'], [0.12, 0.075, 0.03, 0, 0.92, -0.247, MET], ...both((s) => [0.13, 0.15, 0.085, s * 0.245, 0.875, -0.245, 'D']), ...both((s) => [0.138, 0.05, 0.092, s * 0.245, 0.935, -0.245, 'K2']), ...both((s) => [0.09, 0.66, 0.03, s * 0.2, 1.27, -0.238, 'D']), ...both((s) => [0.09, 0.5, 0.03, s * 0.2, 1.3, 0.232, 'D']),
      [0.33, 0.055, 0.032, 0, 1.36, -0.244, 'D'], [0.09, 0.08, 0.045, 0, 1.36, -0.262, RUB], [0.05, 0.035, 0.05, 0, 1.365, -0.264, 'V'], [0.11, 0.14, 0.05, -0.2, 1.3, -0.262, RUB], [0.02, 0.16, 0.02, -0.235, 1.43, -0.262, RUB], [0.7, 0.07, 0.43, 0, 1.555, 0, 'K'], ...TANKS('D', RUB, 1), ...HOSES(RUB)],
    head: [[0.475, 0.29, 0.06, 0, 0.035, -0.258, RUB], [0.41, 0.225, 0.06, 0, 0.035, -0.268, 'V'], [0.555, 0.03, 0.555, 0, -0.2, 0, 'K'], [0.035, 0.56, 0.56, 0, 0.004, 0.004, 'K'], [0.18, 0.09, 0.18, 0, -0.165, -0.285, 'D', PI / 2, 0, 0, 'c'], [0.11, 0.03, 0.11, 0, -0.165, -0.335, RUB, PI / 2, 0, 0, 'c'],
      ...both((s) => [0.13, 0.09, 0.13, s * 0.175, -0.165, -0.232, 'D', PI / 2, 0, s * 0.62, 'c']), ...both((s) => [0.09, 0.03, 0.09, s * 0.205, -0.165, -0.272, RUB, PI / 2, 0, s * 0.62, 'c'])],
    arms: [0, 1].flatMap((i) => { const A = ARM[i], at = (u, w, l, c) => [w, w, l, A.c[0] + u * Math.sin(A.ry), A.c[1], A.c[2] + u * Math.cos(A.ry), c, 0, A.ry, 0]; return [at(0.16, 0.19, 0.055, 'D'), at(-0.02, 0.196, 0.13, 'D'), at(-0.19, 0.212, 0.03, 'K2')]; }),
    base: { leg: 'T', boot: 'D', torso: 'T', hood: 'T', sleeve: 'T', glove: 'D' }
  };
  // The Entity: what's left of someone's suit, with the wiring of the place grown through it. Black cable winds round every
  // limb, and what looks out of the hood is a row of red slits.
  const coil = (n, y0, y1, rx, rz, turns, a0, dx) => { const P = []; for (let i = 0; i <= n; i++) { const t = i / n, a = a0 + t * turns * PI * 2; P.push([(dx || 0) + Math.sin(a) * rx, lerp(y0, y1, t), Math.cos(a) * rz]); } return P; };
  const WIRE = 0x0c0b0d, RUST = 0x3a2418;
  const ENTITY = {
    leg: (s) => [{ tube: coil(14, -0.02, -0.72, 0.155, 0.165, 2.4 * s, s), r: 0.017, c: WIRE }, { tube: coil(12, -0.1, -0.66, 0.158, 0.168, -1.9 * s, s + 2), r: 0.011, c: RUST }, { tube: coil(5, -0.36, -0.5, 0.16, 0.17, 0.8, s * 2), r: 0.01, c: 0x1ff2a1c }],
    torso: [{ tube: coil(20, 0.9, 1.5, 0.385, 0.235, 2.7, 0.4), r: 0.021, c: WIRE }, { tube: coil(18, 1.5, 0.95, 0.39, 0.24, 2.2, 2.4), r: 0.014, c: RUST }, { tube: coil(12, 1.02, 1.34, 0.38, 0.23, 1.2, 3.4), r: 0.011, c: 0x1ff2a1c },
      ...[[-0.18, 0.9], [-0.06, 1.1], [0.07, 1.16], [0.2, 0.95]].map(([x, k], i) => ({ tube: [[x * 0.6, 1.1, 0.2], [x, 1.3, 0.34], [x * 1.3, 1.5 * k + 0.12, 0.37], [x * 1.7, 1.62 * k + 0.1, 0.24], [x * 1.9, 1.72 * k, 0.06]], r: 0.026 - i * 0.003, taper: 0.25, c: WIRE, fit: false })), [0.24, 0.32, 0.12, 0, 1.24, 0.26, 0x141216], [0.05, 0.22, 0.03, 0, 1.24, 0.325, 0x1ff2a1c], [0.7, 0.07, 0.43, 0, 1.555, 0, 'K'], [0.76, 0.06, 0.462, 0, 0.92, 0, WIRE],
      ...[[-0.24, 0.74, 0.12], [-0.08, 0.7, -0.1], [0.1, 0.73, 0.08], [0.26, 0.71, -0.06]].flatMap(([x, y, a]) => [[0.13, 0.26, 0.02, x, y, -0.225, 'K', 0, 0, a], [0.13, 0.28, 0.02, -x, y - 0.02, 0.23, 'K', 0, 0, -a]])],
    head: [[0.46, 0.3, 0.06, 0, 0.03, -0.258, 0x050406], ...[[0.1, 0.3, 0.03], [0.045, 0.36, -0.02], [-0.01, 0.3, 0.02]].map(([y, w, z]) => [w, 0.026, 0.05, 0, y, -0.272, 0x1ff2a1c, 0, 0, z]), [0.555, 0.03, 0.555, 0, -0.2, 0, 'K'], [0.035, 0.56, 0.56, 0, 0.004, 0.004, 'K'], [0.2, 0.1, 0.2, 0, -0.165, -0.275, 0x141216, PI / 2, 0, 0, 'c'],
      ...[-1.1, -0.5, 0.15, 0.7, 1.2].map((a, i) => ({ tube: [[Math.sin(a) * 0.06, -0.17, -0.33], [Math.sin(a) * 0.17, -0.27 - (i % 2) * 0.05, -0.36], [Math.sin(a) * 0.25, -0.36, -0.24], [Math.sin(a) * 0.27, -0.34, -0.05]], r: 0.015, c: i % 2 ? RUST : WIRE, fit: false })), { tube: [[-0.2, 0.2, 0.1], [-0.05, 0.29, 0.02], [0.14, 0.26, -0.08], [0.27, 0.08, -0.12], [0.25, -0.1, -0.05]], r: 0.016, c: WIRE }, { tube: [[0.2, 0.22, 0.12], [0, 0.29, 0.1], [-0.2, 0.22, -0.02], [-0.28, 0, -0.1], [-0.22, -0.2, 0]], r: 0.012, c: RUST }],
    arms: [0, 1].flatMap((i) => { const A = ARM[i], c = Math.cos(A.ry), s = Math.sin(A.ry), wind = (n, t, a0, r0) => { const P = []; for (let k = 0; k <= n; k++) { const u = lerp(0.29, -0.28, k / n), a = a0 + k / n * t * PI * 2, x = Math.sin(a) * r0, y = Math.cos(a) * r0; P.push([A.c[0] + x * c + u * s, A.c[1] + y, A.c[2] - x * s + u * c]); } return P; }; return [{ tube: wind(16, 2.6, i, 0.1), r: 0.014, c: WIRE, arm: i }, { tube: wind(12, -1.8, i + 2, 0.1), r: 0.01, c: RUST, arm: i }]; }),
    base: { leg: 'T', boot: 'K', torso: 'T', hood: 'T', sleeve: 'T', glove: 'K' }
  };
  const mixHex = (a, b, t) => { const f = (s) => Math.round(lerp((a >> s) & 255, (b >> s) & 255, t)); return f(16) << 16 | f(8) << 8 | f(0); };
  // the colours of a suit: T the suit, D its trim, V the window's glow, K and L a darker and a lighter T, K2 a darker D
  const colours = (S) => ({ T: S[0], D: S[1], V: S[2], K: mixHex(S[0], 0, 0.2), L: mixHex(S[0], 0xffffff, 0.68), K2: mixHex(S[1], 0, 0.35), W: 0xf2f0ea });
  function bake(o, P) {
    const b = Object.assign({}, o.base), out = {}, shorts = o.leg && o.leg(1).find((q) => q && !q.tube && q[0] >= 0.28 && q[2] >= 0.3 && q[1] > 0.2 && q[4] > -0.4); if (shorts) b.hips = shorts[6]; // shorts and trousers go on over the hips
     for (const s of [-1, 1]) out[s < 0 ? 'legL' : 'legR'] = limb('leg', basePart('leg', b).concat(o.leg ? o.leg(s) : []), P, s);
    out.torso = limb('torso', basePart('torso', b).concat(o.torso || []), P); out.head = limb('head', basePart('head', b).concat(o.head || []), P); out.arms = limb('arms', basePart('arms', b, o).concat(o.arms || []), P); return out;
  }

  // =====================================================================
  //  The guns. z runs along the barrel (the muzzle at -z); each is as long as it always was. A part: [shape, role, sizes, place,
  //  turn]. shape: b a box, z / x / y a cylinder along that axis (sizes: radius, length, radius at the far end). role: which
  //  of the gun's colours it takes, which is what a gun skin changes.
  // =====================================================================
  const GC = { steel: 0x3c3f47, dark: 0x1b1c20, grey: 0x737985, wood: 0x8a5227, tan: 0xa08b58, amber: 0xffa320, red: 0xd23428, lens: 0x4fd6f4, brass: 0xc9a24a };
  const rail = (y, z0, z1, w) => { const L = [['b', 'dark', [w, 0.012, z1 - z0], [0, y, (z0 + z1) / 2]]]; if (hi) for (let z = z0 + 0.012; z < z1 - 0.008; z += 0.024) L.push(['b', 'dark', [w * 1.12, 0.009, 0.011], [0, y + 0.009, z], null, 0]); return L; };
  const guard = (z, y) => [['b', 'dark', [0.012, 0.007, 0.085], [0, y - 0.045, z]], ['b', 'dark', [0.012, 0.045, 0.007], [0, y - 0.022, z - 0.042]], ['b', 'grey', [0.008, 0.032, 0.008], [0, y - 0.016, z + 0.004], [0.25, 0, 0]]];
  const GUNS = [
    { z0: -0.39, z1: 0.39, parts: [
      ['b', 'steel', [0.058, 0.066, 0.29], [0, 0.03, 0.02]], ['b', 'steel', [0.05, 0.062, 0.2], [0, -0.028, 0.055]], ['b', 'grey', [0.064, 0.074, 0.215], [0, 0.022, -0.225], null, 0.018], ...[-0.29, -0.245, -0.2, -0.155].map((z) => ['b', 'dark', [0.067, 0.016, 0.028], [0, 0.026, z], null, 0.004]), ...rail(0.066, -0.33, 0.15, 0.03),
      ['z', 'dark', [0.0115, 0.06], [0, 0.026, -0.345]], ['z', 'dark', [0.0185, 0.044], [0, 0.026, -0.368]], ['z', 'grey', [0.02, 0.008], [0, 0.026, -0.348]], ['b', 'dark', [0.012, 0.04, 0.014], [0, 0.09, -0.3]], ['b', 'amber', [0.014, 0.007, 0.007], [0, 0.112, -0.3], null, 0],
      ['b', 'dark', [0.046, 0.016, 0.078], [0, 0.082, 0.06]], ['b', 'dark', [0.05, 0.05, 0.06], [0, 0.112, 0.05], null, 0.012], ['z', 'lens', [0.019, 0.066], [0, 0.114, 0.05]], ['b', 'dark', [0.036, 0.07, 0.066], [0, -0.09, -0.025], [0.1, 0, 0]], ['b', 'dark', [0.034, 0.075, 0.064], [0, -0.152, -0.04], [0.3, 0, 0]], ['b', 'amber', [0.038, 0.05, 0.012], [0, -0.115, -0.04], [0.15, 0, 0]], ['b', 'grey', [0.038, 0.014, 0.07], [0, -0.187, -0.052], [0.3, 0, 0]],
      ['b', 'dark', [0.036, 0.115, 0.05], [0, -0.108, 0.137], [-0.36, 0, 0], 0.014], ...guard(0.085, -0.055), ['b', 'grey', [0.004, 0.026, 0.07], [0.0295, 0.032, 0.01], null, 0], ['b', 'dark', [0.03, 0.01, 0.022], [0, 0.056, 0.168]], ['y', 'grey', [0.007, 0.012], [-0.028, -0.012, 0.115], [0, 0, PI / 2]],
      ['z', 'dark', [0.0165, 0.16], [0, 0.022, 0.24]], ['b', 'dark', [0.04, 0.05, 0.15], [0, 0.012, 0.29], null, 0.016], ['b', 'dark', [0.034, 0.105, 0.05], [0, -0.03, 0.345], [0.12, 0, 0]], ['b', 'steel', [0.03, 0.02, 0.11], [0, -0.045, 0.29], [0.42, 0, 0]], ['b', 'grey', [0.044, 0.135, 0.02], [0, -0.018, 0.38], null, 0.008]] },
    { z0: -0.43, z1: 0.43, parts: [
      ['b', 'steel', [0.058, 0.084, 0.21], [0, 0.002, 0.085], null, 0.016], ['b', 'grey', [0.004, 0.028, 0.075], [0.0295, 0.016, 0.075], null, 0], ['z', 'dark', [0.0175, 0.42], [0, 0.032, -0.22]], ['z', 'dark', [0.0215, 0.02], [0, 0.032, -0.41]], ['z', 'steel', [0.0155, 0.33], [0, -0.012, -0.18]], ['z', 'grey', [0.0185, 0.026], [0, -0.012, -0.345]], ['b', 'dark', [0.02, 0.062, 0.018], [0, 0.01, -0.33]], ['b', 'dark', [0.012, 0.008, 0.38], [0, 0.053, -0.2], null, 0],
      ['z', 'amber', [0.006, 0.008], [0, 0.063, -0.395]], ['b', 'wood', [0.062, 0.058, 0.165], [0, -0.016, -0.19], null, 0.02], ...(hi ? [-0.245, -0.22, -0.195, -0.17, -0.145] : [-0.23, -0.18]).map((z) => ['b', 'wood', [0.067, 0.05, 0.011], [0, -0.016, z], null, 0.004]),
      ...[0.02, 0.055, 0.09, 0.125].flatMap((z) => [['y', 'red', [0.0098, 0.045], [-0.04, 0.012, z]], ['y', 'brass', [0.0102, 0.013], [-0.04, -0.016, z]]]), ['b', 'dark', [0.012, 0.03, 0.15], [-0.032, 0.002, 0.072]], ...guard(0.09, -0.032), ['b', 'wood', [0.042, 0.075, 0.1], [0, -0.05, 0.19], [-0.5, 0, 0], 0.018], ['b', 'wood', [0.044, 0.075, 0.17], [0, -0.034, 0.29], [-0.1, 0, 0], 0.018], ['b', 'wood', [0.046, 0.115, 0.09], [0, -0.048, 0.365], null, 0.018], ['b', 'dark', [0.048, 0.13, 0.024], [0, -0.05, 0.418], null, 0.01],
      ['b', 'dark', [0.036, 0.1, 0.048], [0, -0.1, 0.135], [-0.42, 0, 0], 0.014]] },
    { z0: -0.75, z1: 0.43, parts: [
      ['b', 'steel', [0.054, 0.066, 0.27], [0, 0.016, 0.07], null, 0.018], ['z', 'dark', [0.0165, 0.3, 0.0125], [0, 0.022, -0.2]], ['z', 'dark', [0.0125, 0.36], [0, 0.022, -0.5]], ['z', 'grey', [0.0155, 0.012], [0, 0.022, -0.665]], ['b', 'dark', [0.042, 0.03, 0.08], [0, 0.022, -0.71], null, 0.008], ...[-0.735, -0.71, -0.685].map((z) => ['b', 'grey', [0.044, 0.014, 0.009], [0, 0.022, z], null, 0]),
      ['b', 'tan', [0.056, 0.05, 0.34], [0, -0.022, -0.2], null, 0.016], ...[-0.32, -0.27, -0.22, -0.17].map((z) => ['b', 'dark', [0.0585, 0.015, 0.03], [0, -0.016, z], null, 0.004]), ['b', 'tan', [0.054, 0.05, 0.22], [0, -0.03, 0.06], null, 0.014],
      ['z', 'grey', [0.0068, 0.22], [-0.026, -0.052, -0.42], [0.05, -0.05, 0]], ['z', 'grey', [0.0068, 0.22], [0.026, -0.052, -0.42], [0.05, 0.05, 0]], ['b', 'dark', [0.06, 0.02, 0.03], [0, -0.05, -0.34]], ['z', 'dark', [0.0095, 0.02], [-0.032, -0.058, -0.53]], ['z', 'dark', [0.0095, 0.02], [0.032, -0.058, -0.53]],
      ...rail(0.055, -0.09, 0.19, 0.026), ['z', 'dark', [0.0175, 0.2], [0, 0.122, 0.045]], ['z', 'dark', [0.034, 0.09, 0.034], [0, 0.122, -0.11]], ['z', 'dark', [0.034, 0.04, 0.0175], [0, 0.122, -0.05]], ['z', 'grey', [0.0355, 0.008], [0, 0.122, -0.15]], ['z', 'lens', [0.031, 0.004], [0, 0.122, -0.156]], ['z', 'dark', [0.027, 0.075], [0, 0.122, 0.18]], ['z', 'lens', [0.022, 0.004], [0, 0.122, 0.219]], ['z', 'grey', [0.029, 0.014], [0, 0.122, 0.165]], ['y', 'dark', [0.014, 0.03], [0, 0.148, 0.04]], ['y', 'grey', [0.016, 0.008], [0, 0.166, 0.04]], ['x', 'dark', [0.013, 0.03], [0.026, 0.122, 0.04]],
      ...[-0.01, 0.1].map((z) => ['b', 'steel', [0.042, 0.066, 0.018], [0, 0.092, z], null, 0.005]), ['z', 'grey', [0.0065, 0.05], [0.04, 0.02, 0.14], [0, 1.2, 0.3]], ['z', 'dark', [0.0125, 0.022], [0.066, 0.008, 0.15], [0, 1.2, 0.3]], ['b', 'dark', [0.032, 0.075, 0.075], [0, -0.085, 0.01], [0.06, 0, 0]], ...guard(0.095, -0.05),
      ['b', 'tan', [0.038, 0.115, 0.052], [0, -0.105, 0.138], [-0.3, 0, 0], 0.016], ['b', 'tan', [0.044, 0.05, 0.2], [0, -0.005, 0.28], null, 0.016], ['b', 'tan', [0.042, 0.04, 0.17], [0, -0.09, 0.3], [0.16, 0, 0], 0.014], ['b', 'tan', [0.044, 0.13, 0.06], [0, -0.05, 0.375], null, 0.016], ['b', 'dark', [0.04, 0.026, 0.12], [0, 0.034, 0.3], null, 0.01], ['b', 'dark', [0.047, 0.15, 0.024], [0, -0.05, 0.418], null, 0.01]] }];
  // skin (from locker.js): { pal: { role: colour }, seg, rows, col(role, x, y, z, i, j, part), an(role, i, j, part) }: long
  // parts are cut every `seg` metres (and in two halves, top and bottom, with rows), each piece its own colour and glow
  function gun(wi, S) {
    const G = GUNS[wi] || GUNS[0], B = Buf();
    G.parts.forEach(([shape, role, sz, at, rot, bev], pi) => {
      const skin = S && role !== 'lens', base = skin && S.pal[role === 'brass' ? 'amber' : role] != null ? S.pal[role === 'brass' ? 'amber' : role] : GC[role], round = shape !== 'b', len = round ? sz[1] : sz[2], cut = skin && S.seg && len > S.seg * 1.5 && (shape === 'b' || shape === 'z') ? Math.round(len / S.seg) : 1, rows = skin && S.rows && !round && sz[1] > 0.045 ? 2 : 1;
      _e.set(...(rot || [0, 0, 0])); const Q0 = new THREE.Quaternion().setFromEuler(_e), put = (p) => { _v.set(p[0], p[1], p[2]).applyQuaternion(Q0); p[0] = _v.x + at[0]; p[1] = _v.y + at[1]; p[2] = _v.z + at[2]; }, turn = (n) => n.applyQuaternion(Q0);
      for (let i = 0; i < cut; i++) for (let j = 0; j < rows; j++) {
        let hex = null, k = role === 'lens' ? 1 : 0; const dz = len / cut, cz = -len / 2 + dz * (i + 0.5), dy = round ? 0 : sz[1] / rows, cy = round ? 0 : -sz[1] / 2 + dy * (j + 0.5);
        if (skin) { if (S.col) hex = S.col(role === 'brass' ? 'amber' : role, at[0], at[1] + cy, at[2] + cz, i, j, pi); k = S.an ? S.an(role === 'brass' ? 'amber' : role, i, j, pi) | 0 : 0; } _c.setHex(hex == null ? base : hex); const r = _c.r, g = _c.g, b = _c.b, v0 = B.p.length / 3;
        const col = (c, s, a, d, x, y, z, n, C) => { const q = n.y < 0 ? 1 + 0.3 * n.y : 1 + 0.12 * n.y; C.push(r * q, g * q, b * q); };
        if (!round) { const m = Math.min(sz[0], sz[1], sz[2]), R = cut > 1 || rows > 1 ? 0 : bev == null ? Math.min(m * 0.24, 0.009) : bev; boxPart(B, sz[0], dy, dz, Math.min(R, m * 0.45), 1, (p) => { p[1] += cy; p[2] += cz; put(p); }, turn, col, null, 0); }
        else { const r0 = sz[0], r1 = sz[2] || r0, e = Math.min(0.003, r0 * 0.25), L = dz / 2, ends = cut === 1, prof = ends ? [[0, L], [r0 - e, L], [r0, L - e], [r1, -L + e], [r1 - e, -L], [0, -L]] : [[0, L], [r0, L], [r1, -L], [0, -L]], sg = hi ? (r0 > 0.012 ? 14 : 8) : (r0 > 0.02 ? 10 : 6), ax = shape;
          turnPart(B, prof, 1, 1, sg, (p) => { const x = p[0], y = p[1], z = p[2]; if (ax === 'z') { p[0] = x; p[1] = -z; p[2] = y + cz; } else if (ax === 'x') { p[0] = y; p[1] = -x; p[2] = z; } put(p); }, (n) => { const x = n.x, y = n.y, z = n.z; if (ax === 'z') n.set(x, -z, y); else if (ax === 'x') n.set(y, -x, z); turn(n); }, col); }
        for (let v = v0; v < B.p.length / 3; v++) B.k.push(k, 0);
      }
    });
    // exactly as long as the gun has always been
    let a = 1e9, z = -1e9; for (let i = 2; i < B.p.length; i += 3) { a = Math.min(a, B.p[i]); z = Math.max(z, B.p[i]); } const s = (G.z1 - G.z0) / (z - a); for (let i = 2; i < B.p.length; i += 3) B.p[i] = G.z0 + (B.p[i] - a) * s;
    return finish(B);
  }
  return { bake, limb, basePart, colours, PLAIN, ENTITY, gun, GUNS, GC, mixHex, ARM };
};
