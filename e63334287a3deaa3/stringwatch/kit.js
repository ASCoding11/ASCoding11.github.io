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
// What a shape is until it goes into a Batch: its points, the way each one faces, its picture coordinates, and which three
// points make each triangle (ix). Neighbouring triangles share their points, so there is far less to work out and to draw.
class Shape {
  constructor(P, N, uv, ix) { this.attributes = { position: { array: P }, normal: { array: N } }; if (uv) this.attributes.uv = { array: uv }; this.index = { array: ix }; }
  setAttribute(k, a) { this.attributes[k] = a; return this; }
  dispose() {}
}
// some of a shape's triangles, as a shape of their own
SW.some = (g, ix) => { const q = new Shape(null, null, null, ix); q.attributes = g.attributes; return q; };
// the way each point of a sheet faces, from the triangles round it (the same sums as three.js's computeVertexNormals)
function faceUp(P, N, ix) {
  for (let i = 0; i < ix.length; i += 3) {
    const a = ix[i] * 3, b = ix[i + 1] * 3, c = ix[i + 2] * 3, bx = P[b], by = P[b + 1], bz = P[b + 2], x = P[c] - bx, y = P[c + 1] - by, z = P[c + 2] - bz, u = P[a] - bx, v = P[a + 1] - by, w = P[a + 2] - bz, nx = y * w - z * v, ny = z * u - x * w, nz = x * v - y * u;
    N[a] += nx; N[a + 1] += ny; N[a + 2] += nz; N[b] += nx; N[b + 1] += ny; N[b + 2] += nz; N[c] += nx; N[c + 1] += ny; N[c + 2] += nz;
  }
  for (let i = 0; i < N.length; i += 3) { const x = N[i], y = N[i + 1], z = N[i + 2], k = 1 / (Math.sqrt(x * x + y * y + z * z) || 1); N[i] = x * k; N[i + 1] = y * k; N[i + 2] = z * k; }
}
// the triangles of a sheet of nu x nv squares, kept for the next sheet of that size
const GRID = {};
function grid(nu, nv) {
  const key = nu + ',' + nv; let ix = GRID[key]; if (ix) return ix; ix = GRID[key] = new Uint32Array(nu * nv * 6);
  for (let j = 0, k = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; ix[k++] = a; ix[k++] = c; ix[k++] = b; ix[k++] = b; ix[k++] = c; ix[k++] = d; } return ix;
}
function sheetOf(nu, nv, P, wrap) {
  const n = (nu + 1) * (nv + 1), N = new Float32Array(n * 3), uv = new Float32Array(n * 2), ix = grid(nu, nv);
  for (let j = 0, k = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { uv[k++] = i / nu; uv[k++] = 1 - j / nv; } faceUp(P, N, ix);
  if (wrap) { const M = N; for (let j = 0; j <= nv; j++) { const a = j * (nu + 1) * 3, b = a + nu * 3; for (let c = 0; c < 3; c++) { const s = M[a + c] + M[b + c]; M[a + c] = M[b + c] = s; } const l = Math.hypot(M[a], M[a + 1], M[a + 2]) || 1; for (let c = 0; c < 3; c++) M[a + c] = M[b + c] = M[a + c] / l; } }
  return new Shape(P, N, uv, ix);
}
// A sheet of nu x nv squares: fn(u, v) -> [x, y, z] with u and v from 0 to 1. wrap: its two sides meet.
function sheet(nu, nv, fn, o) {
  const P = new Float32Array((nu + 1) * (nv + 1) * 3); for (let j = 0, k = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const q = fn(i / nu, j / nv); P[k++] = q[0]; P[k++] = q[1]; P[k++] = q[2]; } return sheetOf(nu, nv, P, o && o.wrap);
}
// the same as one of three.js's own geometries, for a mesh that isn't in a Batch
SW.sheet = (nu, nv, fn, o) => { const q = sheet(nu, nv, fn, o), g = new T.BufferGeometry(), a = q.attributes; g.setAttribute('position', new T.BufferAttribute(a.position.array, 3)); g.setAttribute('uv', new T.BufferAttribute(a.uv.array, 2)); g.setAttribute('normal', new T.BufferAttribute(a.normal.array, 3)); g.setIndex(Array.from(q.index.array)); return g; };
// the same surface seen from the other side
function turnOver(g) { const N = g.attributes.normal.array, ix = g.index.array = g.index.array.slice(); for (let i = 0; i < N.length; i++) N[i] = -N[i]; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } return g; }
// a box with its edges and corners taken off (b wide), or a plain one
const BOX = {};
// 26 flat pieces (6 sides, 12 edges, 8 corners). Which way each one faces and how its points sit on the box never change, so they are worked out once.
const CHIP = (() => {
  const S = [], n = [], ix = [], add = (V, w1) => { const v = S.length / 6, l = Math.hypot(...w1), H = [1, 1, 1], p = V.map(([s, a]) => [0, 1, 2].map((i) => s[i] * (H[i] - (i === a ? 0 : 0.5)))), u = p[1].map((x, i) => x - p[0][i]), t = p[2].map((x, i) => x - p[0][i]), q = [u[1] * t[2] - u[2] * t[1], u[2] * t[0] - u[0] * t[2], u[0] * t[1] - u[1] * t[0]], f = q[0] * w1[0] + q[1] * w1[1] + q[2] * w1[2] < 0;
    for (const [s, a] of V) { S.push(s[0], s[1], s[2], a === 0 ? 0 : 1, a === 1 ? 0 : 1, a === 2 ? 0 : 1); n.push(w1[0] / l, w1[1] / l, w1[2] / l); } ix.push(...(f ? [v, v + 2, v + 1] : [v, v + 1, v + 2])); if (V.length > 3) ix.push(...(f ? [v, v + 3, v + 2] : [v, v + 2, v + 3])); };
  for (let a = 0; a < 3; a++) { const e = (a + 1) % 3, c = (a + 2) % 3; for (const s of [-1, 1]) {
    const w1 = [0, 0, 0]; w1[a] = s; add([[-1, -1], [1, -1], [1, 1], [-1, 1]].map((q) => { const g = [0, 0, 0]; g[a] = s; g[e] = q[0]; g[c] = q[1]; return [g, a]; }), w1);
    for (const t of [-1, 1]) { const E = [-1, 1].map((z) => { const g = [0, 0, 0]; g[a] = s; g[e] = t; g[c] = z; return g; }), w2 = [0, 0, 0]; w2[a] = s; w2[e] = t; add([[E[0], a], [E[1], a], [E[1], e], [E[0], e]], w2); } } }
  for (let i = 0; i < 8; i++) { const g = [i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1]; add([[g, 0], [g, 1], [g, 2]], g); }
  return { S, n: new Float32Array(n), ix: new Uint32Array(ix) };
})();
function boxGeo(w, h, d, b) {
  if (!b) return BOX.plain || (BOX.plain = new T.BoxGeometry(1, 1, 1));
  const { S, n, ix } = CHIP, H = [w / 2, h / 2, d / 2], P = new Float32Array(n.length); for (let i = 0, k = 0; i < S.length; i += 6) for (let c = 0; c < 3; c++) P[k++] = S[i + c] * (H[c] - S[i + 3 + c] * b); return new Shape(P, n, null, ix);
}
// smooth an outline's corners: the way each point faces, two values where it turns sharply
function facing(prof, crease) {
  const N = []; for (let i = 0; i < prof.length - 1; i++) { const a = prof[i + 1][0] - prof[i][0], b = prof[i + 1][1] - prof[i][1], l = Math.hypot(a, b) || 1; N.push([b / l, -a / l]); }
  const avg = (a, b) => { const x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y) || 1; return [x / l, y / l]; }, k = Math.cos((crease || 38) * PI / 180), dot = (a, b) => a[0] * b[0] + a[1] * b[1];
  return N.map((n, i) => [i && dot(N[i - 1], n) > k ? avg(N[i - 1], n) : n, i < N.length - 1 && dot(N[i + 1], n) > k ? avg(N[i + 1], n) : n]);
}
SW.arc = (cx, cy, r, a0, a1, n) => { const o = []; for (let i = 0; i <= n; i++) { const a = mix(a0, a1, i / n) * PI / 180; o.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } return o; };

// the two triangles of a four-cornered piece whose first point is number v
const square = (ix, v, ok) => { if (ok) ix.push(v, v + 1, v + 2, v, v + 2, v + 3); else ix.push(v, v + 2, v + 1, v, v + 3, v + 2); }, shape = (P, N, uv, ix) => new Shape(new Float32Array(P), new Float32Array(N), new Float32Array(uv), ix);

// ---------------------------------------------------------------- the batch
const M4 = new T.Matrix4(), M5 = new T.Matrix4(), Q = new T.Quaternion(), Q2 = new T.Quaternion(), E = new T.Euler(), V = new T.Vector3(), S3 = new T.Vector3(), N3 = new T.Matrix3(), UP = new T.Vector3(0, 1, 0);
// Room for points and triangles while a Batch is being filled; it is handed on to the next one afterwards.
const POOL = [], NONE = {}; let SEEN = new Int32Array(4096);
const store = (nv, ni) => ({ p: new Float32Array(nv * 3), n: new Int8Array(nv * 4), c: new Uint8Array(nv * 4), u: new Float32Array(nv * 2), m: new Uint8Array(nv * 4), i: new Uint32Array(ni) });
class Batch {
  constructor() { this.b = null; this.nv = this.ni = 0; this.parts = []; this.T = new T.Matrix4(); this.k = 0; }
  // the picture coordinates so far, to change before it is made into a mesh
  get u() { return this.b.u.subarray(0, this.nv * 2); }
  // makes sure there is room for nv more points and ni more corners
  room(nv, ni) {
    const b = this.b, V = this.nv + nv, I = this.ni + ni; if (b && b.n.length >= V * 4 && b.i.length >= I) return b;
    const h = POOL.findIndex((q) => q.n.length >= V * 4 && q.i.length >= I), q = h >= 0 ? POOL.splice(h, 1)[0] : store(Math.max(1024, V * 2), Math.max(4096, I * 2)); if (b) { q.p.set(b.p.subarray(0, this.nv * 3)); q.n.set(b.n.subarray(0, this.nv * 4)); q.c.set(b.c.subarray(0, this.nv * 4)); q.u.set(b.u.subarray(0, this.nv * 2)); q.m.set(b.m.subarray(0, this.nv * 4)); q.i.set(b.i.subarray(0, this.ni)); } return this.b = q;
  }
  // everything added from now on is placed relative to here (no arguments: back to the room itself)
  at(x, y, z, ry, rx, rz, s) { E.set(rx || 0, ry || 0, rz || 0, 'YXZ'); this.T.compose(V.set(x || 0, y || 0, z || 0), Q.setFromEuler(E), S3.setScalar(s || 1)); return this; }
  // a geometry through a matrix. o.uv: use the geometry's own picture coordinates (times o.uv if it is a pair); o.g: which
  // way the grain runs (0 x, 1 y, 2 z); o.col(x, y, z, nx, ny, nz, i) -> how much darker or what colour at that point
  geo(g, m, mt, o) {
    o = o || NONE; const ix = g.index ? g.index.array : null, P = g.attributes.position.array, Nn = g.attributes.normal.array, UV = o.uv && g.attributes.uv ? g.attributes.uv.array : null, L = mt.L, us = o.us || mt.us || SW.US[L] || 1, col = o.col, all = P.length / 3, cnt = ix ? ix.length : all;
    M5.multiplyMatrices(this.T, m); const e = M5.elements, f = m.elements, sx = Math.hypot(f[0], f[1], f[2]), sy = Math.hypot(f[4], f[5], f[6]), sz = Math.hypot(f[8], f[9], f[10]); N3.getNormalMatrix(M5); const q = N3.elements, flip = M5.determinant() < 0;
    const ou = o.off == null ? (this.k = (this.k * 7 + 3) % 97) / 97 * (UV ? 0 : 1) : o.off, ov = ou * 1.7, uvk = Array.isArray(o.uv) ? o.uv : [1, 1, 0, 0], C = mt.c, r = Math.round(clamp(mt.r, 0, 1) * 255), me = Math.round(clamp(mt.m, 0, 1) * 255), gl = Math.round(clamp(mt.e / 4, 0, 1) * 255);
    const u0 = uvk[0], v0 = uvk[1], u1 = uvk[2] || 0, v1 = uvk[3] || 0, e0 = e[0], e1 = e[1], e2 = e[2], e4 = e[4], e5 = e[5], e6 = e[6], e8 = e[8], e9 = e[9], e10 = e[10], e12 = e[12], e13 = e[13], e14 = e[14], q0 = q[0], q1 = q[1], q2 = q[2], q3 = q[3], q4 = q[4], q5 = q[5], q6 = q[6], q7 = q[7], q8 = q[8];
    let cr = Math.sqrt(clamp(C[0], 0, 1)) * 255, cg = Math.sqrt(clamp(C[1], 0, 1)) * 255, cb = Math.sqrt(clamp(C[2], 0, 1)) * 255;
    if (ix) { if (SEEN.length < all) SEEN = new Int32Array(all * 2); SEEN.fill(-1, 0, all); }   // each point is worked out once, the first time a triangle uses it
    const at = SEEN, B = this.room(Math.min(all, cnt), cnt), bp = B.p, bn = B.n, bc = B.c, bu = B.u, bm = B.m, bi = B.i; let v = this.nv, t = this.ni; this.parts.push(v, t);
    for (let i = 0; i < cnt; i++) {
      const j = flip ? i - i % 3 + (3 - i % 3) % 3 : i, s = ix ? ix[j] : j; if (ix) { const h = at[s]; if (h >= 0) { bi[t++] = h; continue; } at[s] = v; } bi[t++] = v;
      const k = s * 3, x = P[k], y = P[k + 1], z = P[k + 2], nx = Nn[k], ny = Nn[k + 1], nz = Nn[k + 2], v3 = v * 3, v4 = v * 4, v2 = v * 2; v++;
      bp[v3] = e0 * x + e4 * y + e8 * z + e12; bp[v3 + 1] = e1 * x + e5 * y + e9 * z + e13; bp[v3 + 2] = e2 * x + e6 * y + e10 * z + e14;
      const ax = q0 * nx + q3 * ny + q6 * nz, ay = q1 * nx + q4 * ny + q7 * nz, az = q2 * nx + q5 * ny + q8 * nz, l = Math.sqrt(ax * ax + ay * ay + az * az) || 1; bn[v4] = ax / l * 127; bn[v4 + 1] = ay / l * 127; bn[v4 + 2] = az / l * 127; bn[v4 + 3] = 0;
      if (col) { const w = col(x, y, z, nx, ny, nz, s), a = typeof w === 'number'; cr = Math.sqrt(clamp(a ? C[0] * w : w[0], 0, 1)) * 255; cg = Math.sqrt(clamp(a ? C[1] * w : w[1], 0, 1)) * 255; cb = Math.sqrt(clamp(a ? C[2] * w : w[2], 0, 1)) * 255; }
      bc[v4] = cr; bc[v4 + 1] = cg; bc[v4 + 2] = cb; bc[v4 + 3] = 255; bm[v4] = r; bm[v4 + 1] = me; bm[v4 + 2] = gl; bm[v4 + 3] = L;
      if (UV) { bu[v2] = UV[s * 2] * u0 + u1; bu[v2 + 1] = UV[s * 2 + 1] * v0 + v1; }
      else { const X = Math.abs(nx) * (o.flat ? 0 : 1), Y = Math.abs(ny), Z = Math.abs(nz); let g0, g1, a; if (Y >= X && Y >= Z) { g0 = x * sx; g1 = z * sz; a = 0; } else if (X >= Z) { g0 = z * sz; g1 = y * sy; a = 2; } else { g0 = x * sx; g1 = y * sy; a = 0; } if (o.g != null && o.g === a) { const h = g0; g0 = g1; g1 = h; } bu[v2] = g0 * us + ou; bu[v2 + 1] = g1 * us + ov; }
    }
    this.nv = v; this.ni = t; return this;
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
    seg = seg || (SW.hi ? 20 : 10); const F = facing(prof), n = F.length, w = seg + 1, P = new Float32Array(n * w * 6), N = new Float32Array(n * w * 6), uv = new Float32Array(n * w * 4), ix = [], a0 = from || 0, a1 = to == null ? TAU : to, SI = [], CO = [], AN = []; let len = 0;
    for (let j = 0; j < w; j++) { const a = AN[j] = mix(a0, a1, j / seg); SI[j] = Math.sin(a); CO[j] = Math.cos(a); }
    for (let i = 0, v = 0; i < n; i++) { const A = prof[i], B = prof[i + 1], f = F[i][0], h = F[i][1], l = Math.hypot(B[0] - A[0], B[1] - A[1]), rm = Math.max(A[0], B[0]);
      for (let j = 0; j < w; j++, v += 2) { const s = SI[j], c = CO[j], k = v * 3, u = v * 2; P[k] = A[0] * s; P[k + 1] = A[1]; P[k + 2] = A[0] * c; P[k + 3] = B[0] * s; P[k + 4] = B[1]; P[k + 5] = B[0] * c; N[k] = f[0] * s; N[k + 1] = f[1]; N[k + 2] = f[0] * c; N[k + 3] = h[0] * s; N[k + 4] = h[1]; N[k + 5] = h[0] * c; uv[u] = uv[u + 2] = AN[j] * rm; uv[u + 1] = len; uv[u + 3] = len + l;
        if (j < seg) { if (A[0]) ix.push(v, v + 2, v + 3); if (B[0]) ix.push(v, v + 3, v + 1); } } len += l; }   // (at the very middle of a disc one of the two triangles is a line: left out)
    return new Shape(P, N, uv, ix);
  }
  rod(a, b, r, mt, o) { o = o || {}; const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1e-4, r2 = o.r2 == null ? r : o.r2, k = o.seg || (SW.hi ? 10 : 6), key = 'r' + k + (r2 / r).toFixed(2); const g = BOX[key] || (BOX[key] = new T.CylinderGeometry(r2 / r, 1, 1, k)); Q2.setFromUnitVectors(UP, V.set(d[0] / l, d[1] / l, d[2] / l)); M4.compose(V.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), Q2, S3.set(r, l, r)); return this.geo(g, M4, mt, Object.assign({ uv: [Math.max(0.12, r * TAU) * (SW.US[mt.L] || 1), l * (SW.US[mt.L] || 1)] }, o)); }
  tube(pts, r, mt, o) {
    o = o || {}; const seg = o.seg || (SW.hi ? 9 : 6), C = pts.length > 2 && !o.straight ? new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p)), !!o.closed, 'centripetal').getPoints((pts.length - 1) * (o.sub || (SW.hi ? 6 : 3))) : pts.map((p) => new T.Vector3(...p)), n = C.length - 1, w = seg + 1; let len = 0; for (let i = 0; i < n; i++) len += C[i].distanceTo(C[i + 1]);
    const t = new T.Vector3(), u = new T.Vector3(), v = new T.Vector3(), last = new T.Vector3(), rad = typeof r === 'function' ? r : () => r, us = SW.US[mt.L] || 1, P = new Float32Array(w * (n + 1) * 3), SI = [], CO = []; for (let i = 0; i < w; i++) { const A = -(i / seg) * TAU; SI.push(Math.sin(A)); CO.push(Math.cos(A)); }
    for (let i = 0, k = 0; i <= n; i++) {
      t.copy(C[Math.min(i + 1, n)]).sub(C[Math.max(i - 1, 0)]).normalize(); if (!i) { u.set(0, 1, 0); if (Math.abs(t.y) > 0.9) u.set(1, 0, 0); u.cross(t).normalize(); } else u.copy(last).addScaledVector(t, -last.dot(t)).normalize(); last.copy(u); v.crossVectors(t, u);
      const p = C[i]; for (let a = 0; a < w; a++) { const q = rad(i / n, a / seg), c = CO[a] * q, s = SI[a] * q; P[k++] = p.x + u.x * c + v.x * s; P[k++] = p.y + u.y * c + v.y * s; P[k++] = p.z + u.z * c + v.z * s; }
    }
    const g = sheetOf(seg, n, P, true);
    { const p = P, q = g.attributes.normal.array, h = Math.min(1, n) * w * 3, c = C[Math.min(1, n)]; if ((p[h] - c.x) * q[h] + (p[h + 1] - c.y) * q[h + 1] + (p[h + 2] - c.z) * q[h + 2] < 0) turnOver(g); }
    return this.put(g, 0, 0, 0, mt, Object.assign({ uv: [Math.max(0.12, rad(0.5, 0) * TAU) * us, len * us] }, o));
  }
  ball(x, y, z, rx, ry, rz, mt, o) { const k = (o && o.seg) || (SW.hi ? 14 : 8), key = 'b' + k, g = BOX[key] || (BOX[key] = new T.SphereGeometry(1, k, Math.max(5, k * 0.7 | 0))); return this.put(g, x, y, z, mt, Object.assign({ s: [rx, ry == null ? rx : ry, rz == null ? rx : rz] }, o)); }
  // a cloth or other sheet, o.uv: [across, down] how big it is in metres. o.two: seen from both sides
  sheet(nu, nv, fn, mt, o) { o = Object.assign({}, o); if (Array.isArray(o.uv) && o.uv.length === 2) { const us = mt.us || SW.US[mt.L] || 1; o.uv = [o.uv[0] * us, o.uv[1] * us]; } const g = sheet(nu, nv, fn, o); this.put(g, 0, 0, 0, mt, o); if (o.two) { turnOver(g); this.put(g, 0, 0, 0, o.back || mt, o); } return this; }
  // a flat picture, w by h, facing +z. lay: [u0, v0, u1, v1] to show a part of it
  pic(x, y, z, w, h, mt, o) { const q = (o && o.lay) || [0, 0, 1, 1], g = BOX.pl || (BOX.pl = new T.PlaneGeometry(1, 1)); return this.put(g, x, y, z, mt, Object.assign({ s: [w, h, 1], uv: [q[2] - q[0], q[3] - q[1], q[0], q[1]] }, o)); }
  // A moulding on a wall: its outline [[off the wall, up], ...] carried along from a to b; the wall faces `out`.
  run(prof, a, b, out, mt, o) {
    o = o || {}; const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d), D = d.map((v) => v / l), O = out, U = o.up || [0, 1, 0], F = facing(prof, 30), P = [], N = [], uv = [], ix = [], us = SW.US[mt.L] || 1; let w = 0; const m0 = o.m0 || 0, m1 = o.m1 || 0;   // m0, m1: how far each end is cut back per metre off the wall (1: a mitre)
    for (let i = 0; i < F.length; i++) { const A = prof[i], B = prof[i + 1], wl = Math.hypot(B[0] - A[0], B[1] - A[1]), pt = (q, n, s, v) => { const e = s ? l - q[0] * m1 : q[0] * m0; return [[0, 1, 2].map((k) => a[k] + D[k] * e + O[k] * q[0] + U[k] * q[1]), [0, 1, 2].map((k) => O[k] * n[0] + U[k] * n[1]), [v, e]]; };
      const p = [pt(A, F[i][0], 0, w), pt(A, F[i][0], 1, w), pt(B, F[i][1], 1, w + wl), pt(B, F[i][1], 0, w + wl)]; w += wl;
      const u = [0, 1, 2].map((k) => p[1][0][k] - p[0][0][k]), v = [0, 1, 2].map((k) => p[3][0][k] - p[0][0][k]), q = p[0][1], ok = (u[1] * v[2] - u[2] * v[1]) * q[0] + (u[2] * v[0] - u[0] * v[2]) * q[1] + (u[0] * v[1] - u[1] * v[0]) * q[2] > 0;
      square(ix, i * 4, ok); for (const k of p) { P.push(k[0][0], k[0][1], k[0][2]); N.push(k[1][0], k[1][1], k[1][2]); uv.push(k[2][0] * us, k[2][1] * us); } }
    return this.put(shape(P, N, uv, ix), 0, 0, 0, mt, Object.assign({ uv: true }, o));
  }
  // A mitred frame round an opening w by h, centred at (x, y, z) and facing +z: prof is [[out from the opening, off the
  // wall], ...]. o.open: no bottom piece (a door)
  frame(x, y, z, w, h, prof, mt, o) {
    o = o || {}; const F = facing(prof, 30), K = o.open ? [[-1, -1], [-1, 1], [1, 1], [1, -1]] : [[-1, -1], [-1, 1], [1, 1], [1, -1], [-1, -1]], P = [], N = [], uv = [], ix = [], us = SW.US[mt.L] || 1;
    for (let s = 0; s < K.length - 1; s++) { const A = K[s], B = K[s + 1], side = A[0] === B[0], n0 = side ? [A[0], 0] : [0, A[1]];
      const at = (c, q) => [c[0] * (w / 2 + q[0]), c[1] * (o.open && c[1] < 0 ? h / 2 : h / 2 + q[0]), q[1]]; let wl = 0;
      for (let i = 0; i < F.length; i++) { const a = prof[i], b = prof[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), p = [at(A, a), at(B, a), at(B, b), at(A, b)], nn = [F[i][0], F[i][0], F[i][1], F[i][1]].map((n) => [n0[0] * n[0], n0[1] * n[0], n[1]]), al = side ? 1 : 0;
        const tx = [[wl, p[0][al]], [wl, p[1][al]], [wl + l, p[2][al]], [wl + l, p[3][al]]]; wl += l; const u = p[1].map((v, k) => v - p[0][k]), v = p[3].map((q, k) => q - p[0][k]), q = nn[0], ok = (u[1] * v[2] - u[2] * v[1]) * q[0] + (u[2] * v[0] - u[0] * v[2]) * q[1] + (u[0] * v[1] - u[1] * v[0]) * q[2] > 0;
        square(ix, P.length / 3, ok); for (let k = 0; k < 4; k++) { P.push(p[k][0], p[k][1], p[k][2]); N.push(nn[k][0], nn[k][1], nn[k][2]); uv.push(tx[k][0] * us, tx[k][1] * us); } } }
    return this.put(shape(P, N, uv, ix), x, y, z, mt, Object.assign({ uv: true }, o));
  }
  // Turns it all into one mesh. o.eye: where the camera stands, if it never leaves that place: the parts are then drawn nearest
  // first, so what is hidden behind them costs nothing (each part is still whole and in its own order).
  mesh(mat, parent, o) {
    const nv = this.nv, ni = this.ni, b = this.b; if (!ni) return null; o = o || {}; const g = new T.BufferGeometry(), I = new (nv < 65536 ? Uint16Array : Uint32Array)(ni), p = b.p.slice(0, nv * 3);
    if (o.eye) this.sorted(p, I, o.eye); else I.set(b.i.subarray(0, ni));
    g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(b.n.slice(0, nv * 4), 4, true)); g.setAttribute('color', new T.BufferAttribute(b.c.slice(0, nv * 4), 4, true)); g.setAttribute('uv', new T.BufferAttribute(b.u.slice(0, nv * 2), 2)); g.setAttribute('aM', new T.BufferAttribute(b.m.slice(0, nv * 4), 4, true)); g.setIndex(new T.BufferAttribute(I, 1));
    let x0 = 1 / 0, y0 = x0, z0 = x0, x1 = -x0, y1 = x1, z1 = x1, r = 0; for (let i = 0; i < p.length; i += 3) { const x = p[i], y = p[i + 1], z = p[i + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, cz = (z0 + z1) / 2; for (let i = 0; i < p.length; i += 3) { const x = p[i] - cx, y = p[i + 1] - cy, z = p[i + 2] - cz, d = x * x + y * y + z * z; if (d > r) r = d; } g.boundingSphere = new T.Sphere(new T.Vector3(cx, cy, cz), Math.sqrt(r));   // three.js would work this out at the first picture
    const m = new T.Mesh(g, mat); m.castShadow = o.cast !== false; m.receiveShadow = true; if (parent) parent.add(m); if (POOL.length < 6) POOL.push(b); this.b = null; this.nv = this.ni = 0; this.parts.length = 0; return m;
  }
  sorted(p, I, eye) {
    const A = this.parts, n = A.length / 2, bi = this.b.i, far = new Float32Array(n), by = Array.from(far, (_, i) => i); A.push(this.nv, this.ni);
    for (let k = 0; k < n; k++) { let d = 0; for (let i = A[k * 2] * 3; i < A[k * 2 + 2] * 3; i += 3) { const x = p[i] - eye.x, y = p[i + 1] - eye.y, z = p[i + 2] - eye.z, q = x * x + y * y + z * z; if (q > d) d = q; } far[k] = d; }
    by.sort((a, b) => far[a] - far[b] || a - b); let t = 0; for (const k of by) for (let i = A[k * 2 + 1]; i < A[k * 2 + 3]; i++) I[t++] = bi[i];
  }
}
SW.Batch = Batch;

// ---------------------------------------------------------------- building in steps
// SW.later(function* () {...}) puts a job at the back of the queue and hands it back: job.done is true once it is finished. A
// job that has to wait for the graphics card yields true, and the next one goes on meanwhile.
// SW.work(ms, job) does as much as fits in that time, that job first if one is given, and says how many are left. SW.finish(a, b)
// does those jobs at once, or all of them (and SW.hurry tells them not to wait). index.html works through the queue a
// little every frame, so neither opening the page nor starting a night ever hangs.
const JOBS = []; SW.hurry = false; SW.later = (fn) => { const j = { it: null, fn, done: false }; JOBS.push(j); return j; };
SW.work = (ms, first) => {
  const t = performance.now(); if (first && !first.done && JOBS[0] !== first) { JOBS.splice(JOBS.indexOf(first), 1); JOBS.unshift(first); }
  for (let i = 0; i < JOBS.length;) {
    const j = JOBS[i]; j.it = j.it || j.fn(); const r = j.it.next(); if (r.done) { j.done = true; JOBS.splice(i, 1); if (j === first) break; } else if (r.value === true) { i++; continue; }
    i = 0; if (performance.now() - t > ms) break;
  }
  if (!JOBS.length) { POOL.length = 0; SEEN = new Int32Array(4096); } return JOBS.length;
};
SW.finish = (...which) => { SW.hurry = true; if (which.length) which.forEach((j) => { while (!j.done) SW.work(1e9, j); }); else while (JOBS.length) SW.work(1e9); SW.hurry = false; };
// Hands the driver every program `what` needs, lit as it is in `scene` (its own, if none is given) and drawn into `target` (null: the
// screen), without waiting for them. Comes back with a question to ask later: are they ready?
SW.compile = (renderer, what, cam, target, scene) => {
  const old = renderer.getRenderTarget(), tone = renderer.toneMapping, n = renderer.info.programs.length; if (target) renderer.toneMapping = T.NoToneMapping; renderer.setRenderTarget(target || null); renderer.compile(what, cam, scene || null); renderer.setRenderTarget(old); renderer.toneMapping = tone;
  let L = renderer.info.programs.slice(n); return () => { L = L.filter((p) => !p.isReady()); return !L.length; };
};
// Another question: has the graphics card finished everything it was given so far? Work piled up on it freezes the whole page, the
// menu too, so the jobs hand it a little and wait.
SW.sent = (renderer) => { const gl = renderer.getContext(), f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); let done = !f; return () => { if (!done && (gl.isContextLost() || gl.getSyncParameter(f, gl.SYNC_STATUS) === gl.SIGNALED)) { done = true; gl.deleteSync(f); } return done; }; };
// yield* SW.until(question, ...): goes on once they all say yes
SW.until = function* (...q) { while (!SW.hurry && q.some((x) => !x())) yield true; };
// SW.compile for everything in `what`, a material at a time, and waits until they are ready
SW.prepare = function* (renderer, what, cam, target, scene) { const seen = new Set(), L = [], q = []; what.traverse((m) => { if (m.material && !seen.has(m.material)) { seen.add(m.material); L.push(m); } }); for (const m of L) { q.push(SW.compile(renderer, m, cam, target, scene || what)); yield; } yield* SW.until(...q); };
// Draws a scene once, tiny, a kind of material at a time, so that its first real picture has nothing left to send or prepare
SW.warm = function* (renderer, scene, cam, target) {
  const all = [], by = new Map(); scene.traverse((m) => { if (m.material) { all.push([m, m.layers.mask]); if (!by.has(m.material)) by.set(m.material, []); by.get(m.material).push(m); } }); const was = new T.Vector4(), v = target ? target.viewport : null; if (v) was.copy(v); else renderer.getViewport(was);
  for (const L of by.values()) {
    const old = renderer.getRenderTarget(); all.forEach((x) => { x[0].layers.mask = 0; }); L.forEach((m) => { m.layers.mask = 1; }); if (v) v.set(0, 0, 32, 18); else renderer.setViewport(0, 0, 32, 18);
    renderer.setRenderTarget(target || null); renderer.render(scene, cam); renderer.setRenderTarget(old); if (v) v.copy(was); else renderer.setViewport(was); all.forEach((x) => { x[0].layers.mask = x[1]; }); yield* SW.until(SW.sent(renderer)); yield;
  }
};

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
// The same shapes as plain numbers, W for each, so the thousands of distances a carving takes are quick to work out. After
// the kind, how far it melts (k) and whether it cuts come its middle, its reach and how much its distance can fall short of the real one.
const W = 26, MELT = 1, CUT = 2, MID = 3, REACH = 6, SHORT = 7, D0 = 8;
function pack(P) {
  const A = new Float64Array(P.length * W); P.forEach((s, i) => { const o = i * W, d = o + D0; A[o] = s.t ? 1 : 0; A[o + MELT] = s.k; A[o + CUT] = s.cut ? 1 : 0; A.set(s.m, o + MID); A[o + REACH] = s.R; A[o + SHORT] = 1;
    if (!s.t) { A.set(s.a, d); A.set(s.d, d + 3); A[d + 6] = s.L; A[d + 7] = s.ra; A[d + 8] = s.rb - s.ra; } else { const lo = Math.min(...s.r); A.set(s.c, d); A.set(s.E, d + 3); A.set(s.r, d + 12); A[d + 15] = lo; A[o + SHORT] = s.R / lo; } }); return A;
}
// how far (x, y, z) is from the one shape that starts at o
function far(A, o, x, y, z) {
  const q = o + D0, px = x - A[q], py = y - A[q + 1], pz = z - A[q + 2];
  if (A[o] === 0) { let t = (px * A[q + 3] + py * A[q + 4] + pz * A[q + 5]) / A[q + 6]; t = t < 0 ? 0 : t > 1 ? 1 : t; const u = px - A[q + 3] * t, v = py - A[q + 4] * t, w = pz - A[q + 5] * t; return Math.sqrt(u * u + v * v + w * w) - A[q + 7] - A[q + 8] * t; }
  const r0 = A[q + 12], r1 = A[q + 13], r2 = A[q + 14], a = (px * A[q + 3] + py * A[q + 4] + pz * A[q + 5]) / r0, b = (px * A[q + 6] + py * A[q + 7] + pz * A[q + 8]) / r1, c = (px * A[q + 9] + py * A[q + 10] + pz * A[q + 11]) / r2, k0 = Math.sqrt(a * a + b * b + c * c), u = a / r0, v = b / r1, w = c / r2, k1 = Math.sqrt(u * u + v * v + w * w); return k1 < 1e-9 ? -A[q + 15] : k0 * (k0 - 1) / k1;
}
// how far (x, y, z) is from the skin of the shapes in L (the first n: where each one starts in A). A shape that is too far
// away to change the answer is passed over.
function dist(A, L, n, x, y, z) {
  let d = 1;
  for (let i = 0; i < n; i++) {
    const o = L[i], k = A[o + MELT], cut = A[o + CUT] > 0, m = cut ? k - d : d + k, f = A[o + SHORT], lim = A[o + REACH] + m * f + 1e-9, mx = x - A[o + MID], my = y - A[o + MID + 1], mz = z - A[o + MID + 2];
    if ((m > 0 || f === 1) && (lim <= 0 || mx * mx + my * my + mz * mz >= lim * lim)) continue;
    const e = far(A, o, x, y, z);
    if (cut) { let h = k - Math.abs(d + e); h = h > 0 ? h / k : 0; if (-e > d) d = -e; d += h * h * k * 0.25; } else { let h = k - Math.abs(d - e); h = h > 0 ? h / k : 0; if (e < d) d = e; d -= h * h * k * 0.25; }
  }
  return d;
}
// The shapes in L that can still matter within about `r` of (x, y, z): goes into K, and says how many. The same sum as dist, so a
// shape is only left out when it is well clear of what came before it.
function sift(A, L, n, x, y, z, r, K) {
  let d = 1, m = 0;
  for (let i = 0; i < n; i++) { K[m] = L[i]; const o = L[i], k = A[o + MELT], cut = A[o + CUT] > 0, e = far(A, o, x, y, z); if (cut ? d + e < k + r : e - d < k + r) m++;
    if (cut) { let h = k - Math.abs(d + e); h = h > 0 ? h / k : 0; if (-e > d) d = -e; d += h * h * k * 0.25; } else { let h = k - Math.abs(d - e); h = h > 0 ? h / k : 0; if (e < d) d = e; d -= h * h * k * 0.25; } }
  return m;
}
// The skin round a list of shapes, in cells `u` wide, as a geometry with position, normal, index and `ao` (how open each
// point is, 0 to 1). SW.carving is the same a little at a time, for a job (SW.later): const g = yield* SW.carving(list, u).
SW.carve = (list, u) => { const it = SW.carving(list, u); for (;;) { const r = it.next(); if (r.done) return r.value; } };
SW.carving = function* (list, u) {
  const P = ready(list), A = pack(P), lo = [9, 9, 9], hi = [-9, -9, -9]; for (const s of P) if (!s.cut) for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], s.m[i] - s.R - u * 2); hi[i] = Math.max(hi[i], s.m[i] + s.R + u * 2); }
  const B = 4, nb = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / u / B)), nx = nb[0] * B + 1, ny = nb[1] * B + 1, nz = nb[2] * B + 1, sz = nx * ny, F = new Float32Array(sz * nz).fill(1), own = new Uint16Array(sz * nz), hd = u * B * 0.87, act = [];
  // which blocks of cells the skin runs through, and which shapes matter there
  const near = [], wide = [];
  for (let bz = 0; bz < nb[2]; bz++) for (let by = 0; by < nb[1]; by++) for (let bx = 0; bx < nb[0]; bx++) {
    const cx = lo[0] + (bx + 0.5) * B * u, cy = lo[1] + (by + 0.5) * B * u, cz = lo[2] + (bz + 0.5) * B * u; let any = false; near.length = wide.length = 0;
    for (let o = 0; o < A.length; o += W) { const x = cx - A[o + MID], y = cy - A[o + MID + 1], z = cz - A[o + MID + 2], r = Math.sqrt(x * x + y * y + z * z) - A[o + REACH] - hd - A[o + MELT]; if (r < 0.05) wide.push(o); if (r < 0.01) { near.push(o); if (!A[o + CUT]) any = true; } }
    if (!any) continue; const d = dist(A, near, near.length, cx, cy, cz); if (d > hd * 1.4 + 0.012) continue; const deep = d < -hd * 1.4 - 0.012, no = deep ? 0 : act.push([bx, by, bz, Int32Array.from(near), Int32Array.from(wide)]);
    // a corner shared by several blocks belongs to the last one the skin runs through, and is measured there, once
    for (let k = 0; k <= B; k++) for (let j = 0; j <= B; j++) for (let i = 0, q = bx * B + nx * (by * B + j) + sz * (bz * B + k); i <= B; i++, q++) if (!deep) own[q] = no; else if (F[q] === 1) F[q] = -1;
  }
  yield; for (let a = 0; a < act.length; a++) { const [bx, by, bz, L] = act[a]; if (a % 24 === 23) yield; for (let k = 0; k <= B; k++) for (let j = 0; j <= B; j++) for (let i = 0, q = bx * B + nx * (by * B + j) + sz * (bz * B + k); i <= B; i++, q++) if (own[q] === a + 1) F[q] = dist(A, L, L.length, lo[0] + (bx * B + i) * u, lo[1] + (by * B + j) * u, lo[2] + (bz * B + k) * u); }
  yield; let turn = 0;
  const id = new Int32Array(sz * nz).fill(-1), keys = [], K = new Int32Array(P.length + 1), pos = [], nrm = [], ao = [], ix = [], OFF = [0, 1, nx, nx + 1, sz, sz + 1, sz + nx, sz + nx + 1], ED = [0, 1, 2, 3, 4, 5, 6, 7, 0, 2, 1, 3, 4, 6, 5, 7, 0, 4, 1, 5, 2, 6, 3, 7];
  for (const [bx, by, bz, L, M] of act) { if (++turn % 16 === 0) yield; const n2 = M.length; for (let k = 0; k < B; k++) for (let j = 0; j < B; j++) for (let i = 0; i < B; i++) {
    const x = bx * B + i, y = by * B + j, z = bz * B + k, q = x + nx * y + sz * z, m = (F[q] < 0 ? 1 : 0) | (F[q + 1] < 0 ? 2 : 0) | (F[q + nx] < 0 ? 4 : 0) | (F[q + nx + 1] < 0 ? 8 : 0) | (F[q + sz] < 0 ? 16 : 0) | (F[q + sz + 1] < 0 ? 32 : 0) | (F[q + sz + nx] < 0 ? 64 : 0) | (F[q + sz + nx + 1] < 0 ? 128 : 0); if (!m || m === 255) continue;
    let ax = 0, ay = 0, az = 0, c = 0; for (let g = 0; g < 24; g += 2) { const a = ED[g], b = ED[g + 1]; if ((m >> a & 1) === (m >> b & 1)) continue; const va = F[q + OFF[a]], t = va / (va - F[q + OFF[b]]); ax += mix(a & 1, b & 1, t); ay += mix(a >> 1 & 1, b >> 1 & 1, t); az += mix(a >> 2, b >> 2, t); c++; }
    let px = lo[0] + (x + ax / c) * u, py = lo[1] + (y + ay / c) * u, pz = lo[2] + (z + az / c) * u, gx = 0, gy = 0, gz = 0; const e = u * 0.4, n = sift(A, L, L.length, px, py, pz, u * 3, K);
    for (let r = 0; r < 2; r++) { gx = dist(A, K, n, px + e, py, pz) - dist(A, K, n, px - e, py, pz); gy = dist(A, K, n, px, py + e, pz) - dist(A, K, n, px, py - e, pz); gz = dist(A, K, n, px, py, pz + e) - dist(A, K, n, px, py, pz - e); const l = Math.hypot(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l; if (!r) { const d = clamp(dist(A, K, n, px, py, pz), -u * 0.6, u * 0.6); px -= gx * d; py -= gy * d; pz -= gz * d; } }
    let o = 1; for (const h of [0.008, 0.02, 0.045]) o -= Math.max(0, h - dist(A, M, n2, px + gx * h, py + gy * h, pz + gz * h)) / h * 0.33;
    id[q] = keys.length; keys.push(q); pos.push(px, py, pz); nrm.push(gx, gy, gz); ao.push(clamp(o, 0, 1));
  } }
  yield; const quad = (a, b, c, d, flip) => { const v = id[a], w = id[b], e = id[c], f = id[d]; if (v < 0 || w < 0 || e < 0 || f < 0) return; if (flip) ix.push(v, e, w, v, f, e); else ix.push(v, w, e, v, e, f); };
  for (const q of keys) { const x = q % nx, y = (q / nx | 0) % ny, z = q / sz | 0, s = F[q] < 0; if (y && z && s !== F[q + 1] < 0) quad(q, q - nx, q - nx - sz, q - sz, s); if (x && z && s !== F[q + nx] < 0) quad(q, q - sz, q - 1 - sz, q - 1, s); if (x && y && s !== F[q + sz] < 0) quad(q, q - 1, q - 1 - nx, q - nx, s); }
  const g = new Shape(new Float32Array(pos), new Float32Array(nrm), null, ix); g.setAttribute('ao', { array: new Float32Array(ao) });
  // the winding is checked against the normals, so it is right whichever way the grid ran
  let bad = 0; for (let i = 0; i < Math.min(ix.length, 3000); i += 3) { const a = ix[i] * 3, b = ix[i + 1] * 3, c = ix[i + 2] * 3, ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2]; bad += (uy * vz - uz * vy) * nrm[a] + (uz * vx - ux * vz) * nrm[a + 1] + (ux * vy - uy * vx) * nrm[a + 2]; }
  if (bad < 0) { const A = g.index.array; for (let i = 0; i < A.length; i += 3) { const t = A[i]; A[i] = A[i + 1]; A[i + 1] = t; } }
  return g;
};
})();
