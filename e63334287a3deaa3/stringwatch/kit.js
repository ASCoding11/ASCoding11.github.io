/* Stringwatch: the bench everything is built on. A Batch collects shapes and turns them into one mesh, so a whole room
   costs a few draw calls: boxes with softened edges, turned legs, pipes, mouldings that run along walls and mitre round
   doors, cloth sheets with real folds, and `carve`, which finds the skin round a list of soft shapes (the puppets' heads
   and hands). Used by puppets.js, booth.js and rooms.js.
   A material here is a small object: { L: picture (SW.LAY), c: colour, r: roughness, m: metal, e: glow (0 to 4), us }.
   SW.hi is false on touch screens, where the same calls make plainer shapes. */
(function () {
'use strict';
const T = window.THREE, SW = window.SW, LAY = SW.LAY, PI = Math.PI, TAU = PI * 2;
SW.hi = true;
const clamp = SW.clamp = (x, a, b) => Math.max(a, Math.min(b, x)), mix = SW.mix = (a, b, t) => a + (b - a) * t;
const smooth = SW.smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
SW.rand = (a) => () => { a = (a * 16807) % 2147483647; return (a - 1) / 2147483646; };
// a hex colour -> linear light, 0 to 1
const lin = SW.lin = (h) => { if (Array.isArray(h)) return h; const n = typeof h === 'string' ? parseInt(h.slice(1), 16) : h; return [n >> 16 & 255, n >> 8 & 255, n & 255].map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); };
SW.mt = (L, c, r, o) => Object.assign({ L: typeof L === 'string' ? LAY[L] : L, c: lin(c), r: r == null ? 0.7 : r, m: 0, e: 0 }, o);
const tint = SW.tint = (m, k) => Object.assign({}, m, { c: Array.isArray(k) ? m.c.map((v, i) => v * k[i]) : m.c.map((v) => v * k) });

// ---------------------------------------------------------------- shapes
// A sheet of nu x nv squares: fn(u, v) -> [x, y, z] with u and v from 0 to 1. wrap: its two sides meet.
const sheet = SW.sheet = function (nu, nv, fn, o) {
  o = o || {}; const n = (nu + 1) * (nv + 1), P = new Float32Array(n * 3), N = new Float32Array(n * 3), uv = new Float32Array(n * 2), ix = [];
  for (let j = 0, k = 0; j <= nv; j++) for (let i = 0; i <= nu; i++, k++) { const q = fn(i / nu, j / nv); P[k * 3] = q[0]; P[k * 3 + 1] = q[1]; P[k * 3 + 2] = q[2]; uv[k * 2] = i / nu; uv[k * 2 + 1] = 1 - j / nv; }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; ix.push(a, c, b, b, c, d); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
  if (o.wrap) { const M = g.attributes.normal.array; for (let j = 0; j <= nv; j++) { const a = j * (nu + 1) * 3, b = a + nu * 3; for (let c = 0; c < 3; c++) { const s = M[a + c] + M[b + c]; M[a + c] = M[b + c] = s; } const l = Math.hypot(M[a], M[a + 1], M[a + 2]) || 1; for (let c = 0; c < 3; c++) M[a + c] = M[b + c] = M[a + c] / l; } }
  return g;
};
// the same surface seen from the other side
function turnOver(g) { const N = g.attributes.normal.array, ix = g.index.array; for (let i = 0; i < N.length; i++) N[i] = -N[i]; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } return g; }
// a box with its edges and corners taken off (b wide), or a plain one
const BOX = {};
function boxGeo(w, h, d, b) {
  if (!b) { const g = BOX.plain || (BOX.plain = new T.BoxGeometry(1, 1, 1).toNonIndexed()); return g; }
  const H = [w / 2, h / 2, d / 2], p = [], n = [];
  const pt = (s, a) => [0, 1, 2].map((i) => s[i] * (H[i] - (i === a ? 0 : b)));
  const tri = (A, B, C, w1) => { const u = B.map((v, i) => v - A[i]), v = C.map((x, i) => x - A[i]), q = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const f = q[0] * w1[0] + q[1] * w1[1] + q[2] * w1[2] < 0; const l = Math.hypot(...w1); for (const V of f ? [A, C, B] : [A, B, C]) { p.push(V[0], V[1], V[2]); n.push(w1[0] / l, w1[1] / l, w1[2] / l); } };
  for (let a = 0; a < 3; a++) { const e = (a + 1) % 3, c = (a + 2) % 3; for (const s of [-1, 1]) {
    const Q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map((q) => { const g = [0, 0, 0]; g[a] = s; g[e] = q[0]; g[c] = q[1]; return pt(g, a); }), w1 = [0, 0, 0]; w1[a] = s; tri(Q[0], Q[1], Q[2], w1); tri(Q[0], Q[2], Q[3], w1);
    for (const t of [-1, 1]) { const E = [-1, 1].map((z) => { const g = [0, 0, 0]; g[a] = s; g[e] = t; g[c] = z; return g; }), w2 = [0, 0, 0]; w2[a] = s; w2[e] = t; tri(pt(E[0], a), pt(E[1], a), pt(E[1], e), w2); tri(pt(E[0], a), pt(E[1], e), pt(E[0], e), w2); } } }
  for (let i = 0; i < 8; i++) { const g = [i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1]; tri(pt(g, 0), pt(g, 1), pt(g, 2), g); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); return g;
}
// smooth an outline's corners: the way each point faces, two values where it turns sharply
function facing(prof, crease) {
  const N = []; for (let i = 0; i < prof.length - 1; i++) { const a = prof[i + 1][0] - prof[i][0], b = prof[i + 1][1] - prof[i][1], l = Math.hypot(a, b) || 1; N.push([b / l, -a / l]); }
  const avg = (a, b) => { const x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y) || 1; return [x / l, y / l]; }, k = Math.cos((crease || 38) * PI / 180), dot = (a, b) => a[0] * b[0] + a[1] * b[1];
  return N.map((n, i) => [i && dot(N[i - 1], n) > k ? avg(N[i - 1], n) : n, i < N.length - 1 && dot(N[i + 1], n) > k ? avg(N[i + 1], n) : n]);
}
SW.arc = (cx, cy, r, a0, a1, n) => { const o = []; for (let i = 0; i <= n; i++) { const a = mix(a0, a1, i / n) * PI / 180; o.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } return o; };

// ---------------------------------------------------------------- the batch
const M4 = new T.Matrix4(), M5 = new T.Matrix4(), Q = new T.Quaternion(), Q2 = new T.Quaternion(), E = new T.Euler(), V = new T.Vector3(), S3 = new T.Vector3(), N3 = new T.Matrix3(), UP = new T.Vector3(0, 1, 0);
class Batch {
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; this.m = []; this.T = new T.Matrix4(); this.k = 0; }
  // everything added from now on is placed relative to here (no arguments: back to the room itself)
  at(x, y, z, ry, rx, rz, s) { E.set(rx || 0, ry || 0, rz || 0, 'YXZ'); this.T.compose(V.set(x || 0, y || 0, z || 0), Q.setFromEuler(E), S3.setScalar(s || 1)); return this; }
  // a geometry through a matrix. o.uv: use the geometry's own picture coordinates (times o.uv if it is a pair); o.g: which
  // way the grain runs (0 x, 1 y, 2 z); o.col(x, y, z, nx, ny, nz, i) -> how much darker or what colour at that point
  geo(g, m, mt, o) {
    o = o || {}; const ix = g.index ? g.index.array : null, P = g.attributes.position.array, Nn = g.attributes.normal.array, UV = o.uv && g.attributes.uv ? g.attributes.uv.array : null, L = mt.L, us = o.us || mt.us || SW.US[L] || 1;
    M5.multiplyMatrices(this.T, m); const e = M5.elements, f = m.elements, sx = Math.hypot(f[0], f[1], f[2]), sy = Math.hypot(f[4], f[5], f[6]), sz = Math.hypot(f[8], f[9], f[10]); N3.getNormalMatrix(M5); const q = N3.elements, flip = M5.determinant() < 0, cnt = ix ? ix.length : P.length / 3;
    const ou = o.off == null ? (this.k = (this.k * 7 + 3) % 97) / 97 * (UV ? 0 : 1) : o.off, ov = ou * 1.7, uvk = Array.isArray(o.uv) ? o.uv : [1, 1, 0, 0], C = mt.c, r = Math.round(clamp(mt.r, 0, 1) * 255), me = Math.round(clamp(mt.m, 0, 1) * 255), gl = Math.round(clamp(mt.e / 4, 0, 1) * 255);
    for (let i = 0; i < cnt; i++) {
      const j = flip ? i - i % 3 + (3 - i % 3) % 3 : i, k = (ix ? ix[j] : j) * 3, x = P[k], y = P[k + 1], z = P[k + 2], nx = Nn[k], ny = Nn[k + 1], nz = Nn[k + 2];
      const wx = e[0] * x + e[4] * y + e[8] * z + e[12], wy = e[1] * x + e[5] * y + e[9] * z + e[13], wz = e[2] * x + e[6] * y + e[10] * z + e[14]; this.p.push(wx, wy, wz);
      let ax = q[0] * nx + q[3] * ny + q[6] * nz, ay = q[1] * nx + q[4] * ny + q[7] * nz, az = q[2] * nx + q[5] * ny + q[8] * nz; const l = Math.hypot(ax, ay, az) || 1; this.n.push(ax / l * 127, ay / l * 127, az / l * 127, 0);
      let c = C; if (o.col) { const t = o.col(x, y, z, nx, ny, nz, k / 3); c = Array.isArray(t) ? t : [C[0] * t, C[1] * t, C[2] * t]; }
      this.c.push(Math.sqrt(clamp(c[0], 0, 1)) * 255, Math.sqrt(clamp(c[1], 0, 1)) * 255, Math.sqrt(clamp(c[2], 0, 1)) * 255, 255); this.m.push(r, me, gl, L);
      if (UV) { const h = k / 3 * 2; this.u.push(UV[h] * uvk[0] + (uvk[2] || 0), UV[h + 1] * uvk[1] + (uvk[3] || 0)); }
      else { const X = Math.abs(nx) * (o.flat ? 0 : 1), Y = Math.abs(ny), Z = Math.abs(nz); let s, t, a; if (Y >= X && Y >= Z) { s = x * sx; t = z * sz; a = 0; } else if (X >= Z) { s = z * sz; t = y * sy; a = 2; } else { s = x * sx; t = y * sy; a = 0; } if (o.g != null && o.g === a) { const h = s; s = t; t = h; } this.u.push(s * us + ou, t * us + ov); }
    }
    return this;
  }
  put(g, x, y, z, mt, o) { o = o || {}; E.set(o.rx || 0, o.ry || 0, o.rz || 0, o.order || 'XYZ'); const s = o.s; M4.compose(V.set(x || 0, y || 0, z || 0), Q.setFromEuler(E), Array.isArray(s) ? S3.set(s[0], s[1], s[2]) : S3.setScalar(s || 1)); return this.geo(g, M4, mt, o); }
  // centre, size. Wood and metal run their grain along the longest side. o.b: how much is taken off the edges (0: none)
  box(x, y, z, w, h, d, mt, o) {
    o = o || {}; const mn = Math.min(w, h, d), mx = Math.max(w, h, d); let b = o.b; if (b == null) b = SW.hi && mn > 0.012 && mx < 9 ? Math.min(0.012, mn * 0.16) : 0;
    const q = Object.assign({}, o); if (q.g == null && (mt.L === LAY.timber || mt.L === LAY.metal)) q.g = mx === w ? 0 : mx === d ? 2 : 1;
    if (!b) q.s = [w, h, d]; return this.put(boxGeo(w, h, d, b), x, y, z, mt, q);
  }
  // something turned on a lathe, standing at (x, y, z): prof is [[radius, height], ...] from the bottom up
  turn(prof, x, y, z, mt, o) { o = o || {}; const us = o.us || mt.us || SW.US[mt.L] || 1; return this.put(this.lathe(prof, o.seg, o.from, o.to), x, y, z, mt, Object.assign({ uv: [us, us] }, o)); }
  lathe(prof, seg, from, to) {
    seg = seg || (SW.hi ? 20 : 10); const F = facing(prof), P = [], N = [], uv = [], a0 = from || 0, a1 = to == null ? TAU : to; let len = 0;
    for (let i = 0; i < F.length; i++) { const A = prof[i], B = prof[i + 1], l = Math.hypot(B[0] - A[0], B[1] - A[1]), rm = Math.max(A[0], B[0]);
      for (let j = 0; j < seg; j++) { const p = [], a = mix(a0, a1, j / seg), b = mix(a0, a1, (j + 1) / seg); for (const [R, n, t, v] of [[A, F[i][0], a, 0], [A, F[i][0], b, 0], [B, F[i][1], b, 1], [B, F[i][1], a, 1]]) p.push([R[0] * Math.sin(t), R[1], R[0] * Math.cos(t), n[0] * Math.sin(t), n[1], n[0] * Math.cos(t), t * rm, len + v * l]);
        for (const k of [0, 1, 2, 0, 2, 3]) { const v = p[k]; P.push(v[0], v[1], v[2]); N.push(v[3], v[4], v[5]); uv.push(v[6], v[7]); } } len += l; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); return g;
  }
  rod(a, b, r, mt, o) { o = o || {}; const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1e-4, r2 = o.r2 == null ? r : o.r2, k = o.seg || (SW.hi ? 10 : 6), key = 'r' + k + (r2 / r).toFixed(2); const g = BOX[key] || (BOX[key] = new T.CylinderGeometry(r2 / r, 1, 1, k)); Q2.setFromUnitVectors(UP, V.set(d[0] / l, d[1] / l, d[2] / l)); M4.compose(V.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), Q2, S3.set(r, l, r)); return this.geo(g, M4, mt, Object.assign({ uv: [Math.max(0.12, r * TAU) * (SW.US[mt.L] || 1), l * (SW.US[mt.L] || 1)] }, o)); }
  tube(pts, r, mt, o) {
    o = o || {}; const seg = o.seg || (SW.hi ? 9 : 6), C = pts.length > 2 && !o.straight ? new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p)), !!o.closed, 'centripetal').getPoints((pts.length - 1) * (o.sub || (SW.hi ? 6 : 3))) : pts.map((p) => new T.Vector3(...p)), n = C.length - 1; let len = 0; const L = [0]; for (let i = 0; i < n; i++) L.push(len += C[i].distanceTo(C[i + 1]));
    const t = new T.Vector3(), u = new T.Vector3(), v = new T.Vector3(), last = new T.Vector3(), Fr = [];
    for (let i = 0; i <= n; i++) { t.copy(C[Math.min(i + 1, n)]).sub(C[Math.max(i - 1, 0)]).normalize(); if (!i) { u.set(0, 1, 0); if (Math.abs(t.y) > 0.9) u.set(1, 0, 0); u.cross(t).normalize(); } else u.copy(last).addScaledVector(t, -last.dot(t)).normalize(); last.copy(u); v.crossVectors(t, u); Fr.push([u.clone(), v.clone()]); }
    const rad = typeof r === 'function' ? r : () => r, us = SW.US[mt.L] || 1;
    const g = sheet(seg, n, (a, b) => { const i = Math.round(b * n), A = -a * TAU, q = rad(b, a), f = Fr[i], c = Math.cos(A) * q, s = Math.sin(A) * q; return [C[i].x + f[0].x * c + f[1].x * s, C[i].y + f[0].y * c + f[1].y * s, C[i].z + f[0].z * c + f[1].z * s]; }, { wrap: true });
    { const p = g.attributes.position.array, q = g.attributes.normal.array, h = Math.min(1, n) * (seg + 1) * 3, c = C[Math.min(1, n)]; if ((p[h] - c.x) * q[h] + (p[h + 1] - c.y) * q[h + 1] + (p[h + 2] - c.z) * q[h + 2] < 0) turnOver(g); }
    return this.put(g, 0, 0, 0, mt, Object.assign({ uv: [Math.max(0.12, rad(0.5, 0) * TAU) * us, len * us] }, o));
  }
  ball(x, y, z, rx, ry, rz, mt, o) { const k = (o && o.seg) || (SW.hi ? 14 : 8), key = 'b' + k, g = BOX[key] || (BOX[key] = new T.SphereGeometry(1, k, Math.max(5, k * 0.7 | 0))); return this.put(g, x, y, z, mt, Object.assign({ s: [rx, ry == null ? rx : ry, rz == null ? rx : rz] }, o)); }
  // a cloth or other sheet, o.uv: [across, down] how big it is in metres. o.two: seen from both sides
  sheet(nu, nv, fn, mt, o) { o = Object.assign({}, o); if (Array.isArray(o.uv) && o.uv.length === 2) { const us = mt.us || SW.US[mt.L] || 1; o.uv = [o.uv[0] * us, o.uv[1] * us]; } const g = sheet(nu, nv, fn, o); this.put(g, 0, 0, 0, mt, o); if (o.two) { turnOver(g); this.put(g, 0, 0, 0, o.back || mt, o); } return this; }
  // a flat picture, w by h, facing +z. lay: [u0, v0, u1, v1] to show a part of it
  pic(x, y, z, w, h, mt, o) { const q = (o && o.lay) || [0, 0, 1, 1], g = BOX.pl || (BOX.pl = new T.PlaneGeometry(1, 1)); return this.put(g, x, y, z, mt, Object.assign({ s: [w, h, 1], uv: [q[2] - q[0], q[3] - q[1], q[0], q[1]] }, o)); }
  // A moulding on a wall: its outline [[off the wall, up], ...] carried along from a to b; the wall faces `out`.
  run(prof, a, b, out, mt, o) {
    o = o || {}; const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d), D = d.map((v) => v / l), O = out, U = o.up || [0, 1, 0], F = facing(prof, 30), P = [], N = [], uv = [], us = SW.US[mt.L] || 1; let w = 0; const m0 = o.m0 || 0, m1 = o.m1 || 0;   // m0, m1: how far each end is cut back per metre off the wall (1: a mitre)
    for (let i = 0; i < F.length; i++) { const A = prof[i], B = prof[i + 1], wl = Math.hypot(B[0] - A[0], B[1] - A[1]), pt = (q, n, s, v) => { const e = s ? l - q[0] * m1 : q[0] * m0; return [[0, 1, 2].map((k) => a[k] + D[k] * e + O[k] * q[0] + U[k] * q[1]), [0, 1, 2].map((k) => O[k] * n[0] + U[k] * n[1]), [v, e]]; };
      const p = [pt(A, F[i][0], 0, w), pt(A, F[i][0], 1, w), pt(B, F[i][1], 1, w + wl), pt(B, F[i][1], 0, w + wl)]; w += wl;
      const u = [0, 1, 2].map((k) => p[1][0][k] - p[0][0][k]), v = [0, 1, 2].map((k) => p[3][0][k] - p[0][0][k]), q = p[0][1], ok = (u[1] * v[2] - u[2] * v[1]) * q[0] + (u[2] * v[0] - u[0] * v[2]) * q[1] + (u[0] * v[1] - u[1] * v[0]) * q[2] > 0;
      for (const k of ok ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) { P.push(...p[k][0]); N.push(...p[k][1]); uv.push(p[k][2][0] * us, p[k][2][1] * us); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); return this.put(g, 0, 0, 0, mt, Object.assign({ uv: true }, o));
  }
  // A mitred frame round an opening w by h, centred at (x, y, z) and facing +z: prof is [[out from the opening, off the
  // wall], ...]. o.open: no bottom piece (a door)
  frame(x, y, z, w, h, prof, mt, o) {
    o = o || {}; const F = facing(prof, 30), K = o.open ? [[-1, -1], [-1, 1], [1, 1], [1, -1]] : [[-1, -1], [-1, 1], [1, 1], [1, -1], [-1, -1]], P = [], N = [], uv = [], us = SW.US[mt.L] || 1;
    for (let s = 0; s < K.length - 1; s++) { const A = K[s], B = K[s + 1], side = A[0] === B[0], n0 = side ? [A[0], 0] : [0, A[1]];
      const at = (c, q) => [c[0] * (w / 2 + q[0]), c[1] * (o.open && c[1] < 0 ? h / 2 : h / 2 + q[0]), q[1]]; let wl = 0;
      for (let i = 0; i < F.length; i++) { const a = prof[i], b = prof[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), p = [at(A, a), at(B, a), at(B, b), at(A, b)], nn = [F[i][0], F[i][0], F[i][1], F[i][1]].map((n) => [n0[0] * n[0], n0[1] * n[0], n[1]]), al = side ? 1 : 0;
        const tx = [[wl, p[0][al]], [wl, p[1][al]], [wl + l, p[2][al]], [wl + l, p[3][al]]]; wl += l; const u = p[1].map((v, k) => v - p[0][k]), v = p[3].map((q, k) => q - p[0][k]), q = nn[0], ok = (u[1] * v[2] - u[2] * v[1]) * q[0] + (u[2] * v[0] - u[0] * v[2]) * q[1] + (u[0] * v[1] - u[1] * v[0]) * q[2] > 0;
        for (const k of ok ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) { P.push(...p[k]); N.push(...nn[k]); uv.push(tx[k][0] * us, tx[k][1] * us); } } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); return this.put(g, x, y, z, mt, Object.assign({ uv: true }, o));
  }
  mesh(mat, parent, o) {
    if (!this.p.length) return null; o = o || {}; const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(this.p), 3)); g.setAttribute('normal', new T.BufferAttribute(new Int8Array(this.n), 4, true)); g.setAttribute('color', new T.BufferAttribute(new Uint8Array(this.c), 4, true)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(this.u), 2)); g.setAttribute('aM', new T.BufferAttribute(new Uint8Array(this.m), 4, true));
    const m = new T.Mesh(g, mat); m.castShadow = o.cast !== false; m.receiveShadow = true; if (parent) parent.add(m); this.p = []; this.n = []; this.c = []; this.u = []; this.m = []; return m;
  }
}
SW.Batch = Batch;

// ---------------------------------------------------------------- building in steps
// SW.later(function* () {...}) puts a job at the back of the queue. SW.work(ms) does as much as fits in that time, and
// SW.finish() does all of it. index.html works through the queue while the menu is up, so opening the page never hangs.
const JOBS = []; SW.later = (fn, first) => { const j = { it: null, fn }; if (first) JOBS.unshift(j); else JOBS.push(j); return j; };
SW.work = (ms) => { const t = performance.now(); while (JOBS.length) { const j = JOBS[0]; j.it = j.it || j.fn(); if (j.it.next().done) JOBS.shift(); if (performance.now() - t > ms) break; } return JOBS.length; };
SW.finish = () => { while (JOBS.length) SW.work(1e9); };

// ---------------------------------------------------------------- what shiny things reflect
// a warm, dim room with a few glowing lamps in it: lights are [x, y, z, size, colour, brightness]
SW.around = function (renderer) {
  const s = new T.Scene(), g = new T.SphereGeometry(50, 24, 16), P = g.attributes.position, C = new Float32Array(P.count * 3), sky = lin('#5a4030'), hor = lin('#6a4a34'), gr = lin('#1a120c');
  for (let i = 0; i < P.count; i++) { const y = P.getY(i) / 50, b = y >= 0 ? sky : gr, t = y >= 0 ? Math.pow(y, 0.6) : smooth(0, -0.12, y); for (let k = 0; k < 3; k++) C[i * 3 + k] = mix(hor[k], b[k], t) * 0.6; }
  g.setAttribute('color', new T.BufferAttribute(C, 3)); s.add(new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide })));
  for (const l of [[4, 26, -10, 10, '#ffd09a', 7], [-24, 8, -6, 7, '#ffcaa0', 2]]) { const m = new T.Mesh(new T.PlaneGeometry(l[3], l[3]), new T.MeshBasicMaterial({ side: T.DoubleSide })), c = lin(l[4]); m.material.color.setRGB(c[0] * l[5], c[1] * l[5], c[2] * l[5]); m.position.set(l[0], l[1], l[2]); m.lookAt(0, 0, 0); s.add(m); }
  const pm = new T.PMREMGenerator(renderer), rt = pm.fromScene(s, 0.02); pm.dispose(); s.traverse((x) => { if (x.geometry) { x.geometry.dispose(); x.material.dispose(); } }); return SW.env = rt.texture;
};

// ---------------------------------------------------------------- carving
// limb(a, b, ra, rb, k): from a to b, ra thick at a and rb at b. lump(c, r, k, { turn }): an ellipsoid. k: how far it
// melts into what came before; cut: take it away instead.
SW.limb = (a, b, ra, rb, k, o) => Object.assign({ t: 0, a, b, ra, rb: rb == null ? ra : rb, k: k == null ? 0.02 : k }, o);
SW.lump = (c, r, k, o) => Object.assign({ t: 1, c, r: Array.isArray(r) ? r : [r, r, r], k: k == null ? 0.02 : k }, o);
function ready(list) {
  return list.map((s) => { const q = Object.assign({}, s); if (!s.t) { q.d = s.b.map((v, i) => v - s.a[i]); q.L = q.d[0] ** 2 + q.d[1] ** 2 + q.d[2] ** 2 || 1e-9; q.m = s.a.map((v, i) => (v + s.b[i]) / 2); q.R = Math.sqrt(q.L) / 2 + Math.max(s.ra, s.rb); } else { q.m = s.c; q.R = Math.max(...s.r); const E = new T.Matrix4().makeRotationFromEuler(new T.Euler(...(s.turn || [0, 0, 0]))).elements; q.E = [E[0], E[1], E[2], E[4], E[5], E[6], E[8], E[9], E[10]]; } return q; });
}
function one(s, x, y, z) {
  if (!s.t) { const px = x - s.a[0], py = y - s.a[1], pz = z - s.a[2], t = clamp((px * s.d[0] + py * s.d[1] + pz * s.d[2]) / s.L, 0, 1), qx = px - s.d[0] * t, qy = py - s.d[1] * t, qz = pz - s.d[2] * t; return Math.sqrt(qx * qx + qy * qy + qz * qz) - s.ra - (s.rb - s.ra) * t; }
  const px = x - s.c[0], py = y - s.c[1], pz = z - s.c[2], E = s.E, r = s.r, a = (px * E[0] + py * E[1] + pz * E[2]) / r[0], b = (px * E[3] + py * E[4] + pz * E[5]) / r[1], c = (px * E[6] + py * E[7] + pz * E[8]) / r[2], k0 = Math.sqrt(a * a + b * b + c * c), A = a / r[0], B = b / r[1], D = c / r[2], k1 = Math.sqrt(A * A + B * B + D * D); return k1 < 1e-9 ? -Math.min(...r) : k0 * (k0 - 1) / k1;
}
SW.near = (s, x, y, z) => one(s.E || !s.t ? s : Object.assign(s, ready([s])[0]), x, y, z);
function dist(P, x, y, z) { let d = 1; for (let i = 0; i < P.length; i++) { const s = P[i], e = one(s, x, y, z), k = s.k; if (s.cut) { const h = Math.max(k - Math.abs(d + e), 0) / k; d = Math.max(d, -e) + h * h * k * 0.25; } else { const h = Math.max(k - Math.abs(d - e), 0) / k; d = Math.min(d, e) - h * h * k * 0.25; } } return d; }
// The skin round a list of shapes, in cells `u` wide, as a geometry with position, normal, index and `ao` (how open each
// point is, 0 to 1).
SW.carve = function (list, u) {
  const P = ready(list), lo = [9, 9, 9], hi = [-9, -9, -9]; for (const s of P) if (!s.cut) for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], s.m[i] - s.R - u * 2); hi[i] = Math.max(hi[i], s.m[i] + s.R + u * 2); }
  const B = 4, nb = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / u / B)), nx = nb[0] * B + 1, ny = nb[1] * B + 1, nz = nb[2] * B + 1, sz = nx * ny, F = new Float32Array(sz * nz).fill(1), hd = u * B * 0.87, act = [];
  for (let bz = 0; bz < nb[2]; bz++) for (let by = 0; by < nb[1]; by++) for (let bx = 0; bx < nb[0]; bx++) {
    const cx = lo[0] + (bx + 0.5) * B * u, cy = lo[1] + (by + 0.5) * B * u, cz = lo[2] + (bz + 0.5) * B * u, near = [], wide = []; let any = false;
    for (const s of P) { const r = Math.hypot(cx - s.m[0], cy - s.m[1], cz - s.m[2]) - s.R - hd - s.k; if (r < 0.05) wide.push(s); if (r < 0.01) { near.push(s); if (!s.cut) any = true; } }
    if (!any) continue; const d = dist(near, cx, cy, cz); if (d > hd * 1.4 + 0.012) continue; const deep = d < -hd * 1.4 - 0.012; if (!deep) act.push([bx, by, bz, near, wide]);
    for (let k = 0; k <= B; k++) for (let j = 0; j <= B; j++) for (let i = 0; i <= B; i++) { const q = bx * B + i + nx * (by * B + j) + sz * (bz * B + k); if (deep) { if (F[q] === 1) F[q] = -1; } else F[q] = dist(near, lo[0] + (bx * B + i) * u, lo[1] + (by * B + j) * u, lo[2] + (bz * B + k) * u); }
  }
  const id = new Map(), pos = [], nrm = [], ao = [], ix = [], OFF = [0, 1, nx, nx + 1, sz, sz + 1, sz + nx, sz + nx + 1], ED = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (const [bx, by, bz, near, wide] of act) for (let k = 0; k < B; k++) for (let j = 0; j < B; j++) for (let i = 0; i < B; i++) {
    const x = bx * B + i, y = by * B + j, z = bz * B + k, q = x + nx * y + sz * z; let m = 0; for (let c = 0; c < 8; c++) if (F[q + OFF[c]] < 0) m |= 1 << c; if (!m || m === 255) continue;
    let ax = 0, ay = 0, az = 0, c = 0; for (const [a, b] of ED) { if ((m >> a & 1) === (m >> b & 1)) continue; const va = F[q + OFF[a]], t = va / (va - F[q + OFF[b]]); ax += mix(a & 1, b & 1, t); ay += mix(a >> 1 & 1, b >> 1 & 1, t); az += mix(a >> 2, b >> 2, t); c++; }
    let px = lo[0] + (x + ax / c) * u, py = lo[1] + (y + ay / c) * u, pz = lo[2] + (z + az / c) * u, gx = 0, gy = 0, gz = 0; const e = u * 0.4;
    for (let r = 0; r < 2; r++) { gx = dist(near, px + e, py, pz) - dist(near, px - e, py, pz); gy = dist(near, px, py + e, pz) - dist(near, px, py - e, pz); gz = dist(near, px, py, pz + e) - dist(near, px, py, pz - e); const l = Math.hypot(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l; if (!r) { const d = clamp(dist(near, px, py, pz), -u * 0.6, u * 0.6); px -= gx * d; py -= gy * d; pz -= gz * d; } }
    let o = 1; for (const h of [0.008, 0.02, 0.045]) o -= Math.max(0, h - dist(wide, px + gx * h, py + gy * h, pz + gz * h)) / h * 0.33;
    id.set(q, pos.length / 3); pos.push(px, py, pz); nrm.push(gx, gy, gz); ao.push(clamp(o, 0, 1));
  }
  const quad = (a, b, c, d, flip) => { const v = [id.get(a), id.get(b), id.get(c), id.get(d)]; if (v.includes(undefined)) return; if (flip) ix.push(v[0], v[2], v[1], v[0], v[3], v[2]); else ix.push(v[0], v[1], v[2], v[0], v[2], v[3]); };
  for (const q of id.keys()) { const x = q % nx, y = (q / nx | 0) % ny, z = q / sz | 0, s = F[q] < 0; if (y && z && s !== F[q + 1] < 0) quad(q, q - nx, q - nx - sz, q - sz, s); if (x && z && s !== F[q + nx] < 0) quad(q, q - sz, q - 1 - sz, q - 1, s); if (x && y && s !== F[q + sz] < 0) quad(q, q - 1, q - 1 - nx, q - nx, s); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nrm, 3)); g.setAttribute('ao', new T.Float32BufferAttribute(ao, 1)); g.setIndex(ix);
  // the winding is checked against the normals, so it is right whichever way the grid ran
  let bad = 0; for (let i = 0; i < Math.min(ix.length, 3000); i += 3) { const a = ix[i] * 3, b = ix[i + 1] * 3, c = ix[i + 2] * 3, ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2]; bad += (uy * vz - uz * vy) * nrm[a] + (uz * vx - ux * vz) * nrm[a + 1] + (ux * vy - uy * vx) * nrm[a + 2]; }
  if (bad < 0) { const A = g.index.array; for (let i = 0; i < A.length; i += 3) { const t = A[i]; A[i] = A[i + 1]; A[i + 1] = t; } }
  return g;
};
})();
