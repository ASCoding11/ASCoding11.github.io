/*
 * modelkit.js: better 3D models for the site's three.js games, made in code (no downloads, no build step).
 *
 *   <script src="/lib/three/r187/three.min.js"></script>   (or r128 from cdnjs: it works on both)
 *   <script src="../autores.js"></script>
 *   <script src="../modelkit.js"></script>                  sets window.MK
 *
 * Why it's here: most games drew people and cars from loose boxes, balls and cylinders, one draw call each. This makes
 * real shapes (bodies lofted from cross-sections, bevelled edges, turned wheels), bakes their colours, shine and soft
 * shading into the vertices, and joins them, so a whole person is ONE draw call and bends smoothly at every joint.
 *
 * Shapes (each returns an indexed BufferGeometry with normals, ready for paint):
 *   MK.loft(rings, opts)      a smooth skin over cross-sections: bodies, limbs, car shells, shoes, bottles
 *   MK.box(w, h, d, r, s)     a box with rounded edges of radius r (s = steps in the bevel, 1 or 2)
 *   MK.cube(w, h, d, b)       the same in 44 triangles, for small, distant or very many boxes (b: how wide the edges are).
 *                             scenery.js has MK.block, which also carries picture coordinates
 *   MK.turn(profile, seg)     a shape spun round the y axis from [[radius, y], ...], with crisp edges where it turns sharply
 *   MK.tube(points, r, seg)   a pipe along a path: bars, cables, braids, handles
 *   MK.ball(rx, ry, rz, seg)  an ellipsoid            MK.blob(nu, nv, fn)  a ball pushed into any shape by fn(direction)
 *   MK.slab(outline, d, b)    a flat outline [[x, y], ...] given thickness d and a bevel b
 * Finishing:
 *   MK.at(g, x, y, z, rx, ry, rz, sx, sy, sz)   move, turn and scale in place
 *   MK.paint(g, colour, { r, m, e })            colour ('#hex' or fn(x, y, z, nx, ny, nz)), roughness, metalness, glow
 *   MK.shade(g, balls, k)                       soft baked shading from a few [x, y, z, radius] balls near the surface
 *   MK.join([g, ...])                           one geometry from many (this is what keeps draw calls low)
 *   MK.mat({ low, rim, skin, map })             the material that reads the painted colour, shine and glow
 *   MK.env(renderer, { sky, horizon, ground, lights })   a small made-up sky for reflections (scene.environment)
 * People:
 *   MK.human(opts)     a jointed person with clothes, hair and a face; see the notes above it
 *   MK.stride(P, phase, speed)  a walk-to-sprint cycle written into a pose     MK.pose(rig, P, k)  ease a rig to a pose
 *   MK.reach(rig, left, point, w)  put a hand on a ball, wheel or handle      MK.crowd(seats, opts)  a stand full of fans
 *
 * Colours are written the usual way ('#e2672a') and turned into linear light for games whose renderer outputs sRGB.
 * A game that doesn't (no outputEncoding line) sets MK.linear = false before it builds anything.
 */
(function () {
  'use strict';
  const T = window.THREE;
  if (!T || window.MK) return;
  const OLD = parseInt(T.REVISION, 10) < 152;
  const MK = { linear: true };
  const PI = Math.PI, TAU = PI * 2;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const bump = (v, w) => Math.exp(-(v * v) / (w * w));
  Object.assign(MK, { clamp, lerp, smooth, bump });

  // ---------- small helpers ----------
  const colCache = {};
  const _c = new T.Color();
  MK.rgb = function (c) {
    if (Array.isArray(c)) return c;
    const k = c + (MK.linear ? 'l' : 's');
    if (colCache[k]) return colCache[k];
    _c.set(c); if (MK.linear) _c.convertSRGBToLinear();
    return (colCache[k] = [_c.r, _c.g, _c.b]);
  };
  MK.mix = function (a, b, t) { a = MK.rgb(a); b = MK.rgb(b); return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; };
  MK.rand = function (seed) { let s = seed >>> 0 || 1; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  function geo(pos, idx, uv) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3));
    if (uv) g.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv), 2));
    g.setIndex(idx);
    return g;
  }
  // which way round the triangles go is worked out from the volume they enclose, so no builder has to care
  function faceOut(g) {
    const p = g.attributes.position.array, ix = g.index.array; let v = 0;
    let cx = 0, cy = 0, cz = 0; const n = p.length / 3;
    for (let i = 0; i < p.length; i += 3) { cx += p[i]; cy += p[i + 1]; cz += p[i + 2]; }
    cx /= n; cy /= n; cz /= n;
    for (let i = 0; i < ix.length; i += 3) {
      const a = ix[i] * 3, b = ix[i + 1] * 3, c = ix[i + 2] * 3;
      const ax = p[a] - cx, ay = p[a + 1] - cy, az = p[a + 2] - cz, bx = p[b] - cx, by = p[b + 1] - cy, bz = p[b + 2] - cz, dx = p[c] - cx, dy = p[c + 1] - cy, dz = p[c + 2] - cz;
      v += ax * (by * dz - bz * dy) + ay * (bz * dx - bx * dz) + az * (bx * dy - by * dx);
    }
    if (v < 0) for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; }
    return g;
  }
  const spow = (v, e) => v < 0 ? -Math.pow(-v, e) : Math.pow(v, e);

  // ---------- lofts ----------
  // A ring is { x, y, z: its middle, w: half width, f: half depth on the + side, b: on the - side (f if left out),
  // n: how square it is (2 = ellipse, 4 = nearly a box), nb: the same for the - side, tilt: lean of the ring }.
  // axis 'y' (the default): width runs along x and depth along z (bodies, limbs). axis 'z': width x, depth y, so f is
  // the top half and b the bottom half (cars, shoes, boats). axis 'x': width z, depth y.
  const RK = ['x', 'y', 'z', 'w', 'f', 'b', 'n', 'nb', 'tilt'];
  function ring(r) {
    const f = r.f == null ? r.w : r.f, n = r.n || 2;
    return [r.x || 0, r.y || 0, r.z || 0, r.w, f, r.b == null ? f : r.b, n, r.nb || n, r.tilt || 0];
  }
  function tangent(a, b, c) { const d0 = b - a, d1 = c - b; return d0 * d1 <= 0 ? 0 : (d0 + d1) / 2 > 0 ? Math.min((d0 + d1) / 2, 3 * Math.min(d0, d1)) : Math.max((d0 + d1) / 2, 3 * Math.max(d0, d1)); }
  function ringAt(R, t) { // smooth between rings without overshooting them
    const n = R.length - 1, i = clamp(Math.floor(t), 0, n - 1), u = clamp(t - i, 0, 1);
    const p1 = R[i], p2 = R[i + 1], p0 = R[i - 1] || p1, p3 = R[i + 2] || p2, out = [];
    const u2 = u * u, u3 = u2 * u, h1 = 2 * u3 - 3 * u2 + 1, h2 = -2 * u3 + 3 * u2, h3 = u3 - 2 * u2 + u, h4 = u3 - u2;
    for (let k = 0; k < RK.length; k++) {
      const m1 = i ? tangent(p0[k], p1[k], p2[k]) : p2[k] - p1[k], m2 = i + 2 <= n ? tangent(p1[k], p2[k], p3[k]) : p2[k] - p1[k];
      out.push(h1 * p1[k] + h2 * p2[k] + h3 * m1 + h4 * m2);
    }
    return out;
  }
  function ringPoint(r, a, axis, out) {
    const c = Math.cos(a), s = Math.sin(a), up = s >= 0, e = 2 / (up ? r[6] : r[7]);
    const u = r[3] * spow(c, e), v = (up ? r[4] : r[5]) * spow(s, e), ct = Math.cos(r[8]), st = Math.sin(r[8]);
    if (axis === 'z') { out[0] = r[0] + u; out[1] = r[1] + v * ct; out[2] = r[2] + v * st; }
    else if (axis === 'x') { out[0] = r[0] + v * st; out[1] = r[1] + v * ct; out[2] = r[2] + u; }
    else { out[0] = r[0] + u; out[1] = r[1] + v * st; out[2] = r[2] + v * ct; }
    return out;
  }
  // opts: seg (points round), sub (steps between rings), axis, cap ('round' | 'flat' | 'none', or [start, end]),
  // round (how far a round cap bulges, as a share of the ring's size), uv: [u0, v0, u1, v1] to map a texture round it
  MK.loft = function (rings, o) {
    o = o || {};
    const R = rings.map(ring), seg = o.seg || 12, sub = o.sub || 2, axis = o.axis || 'y', ai = axis === 'x' ? 0 : axis === 'y' ? 1 : 2;
    const caps = Array.isArray(o.cap) ? o.cap : [o.cap || 'round', o.cap || 'round'];
    const rows = [], vs = [], n = (R.length - 1) * sub, bulge = o.round == null ? 0.55 : o.round;
    for (let i = 0; i <= n; i++) { rows.push(ringAt(R, i / sub)); vs.push(i / n); }
    const dir = Math.sign(R[R.length - 1][ai] - R[0][ai]) || 1;
    const capRows = (r, sg) => [0.5, 0.86].map((s, k) => { const q = r.slice(), c = k ? 0.5 : 0.866; q[3] *= c; q[4] *= c; q[5] *= c; q[ai] += sg * dir * s * Math.min(r[3], (r[4] + r[5]) / 2) * bulge; return q; });
    if (caps[0] === 'round') { const c = capRows(rows[0], -1); rows.unshift(c[1], c[0]); vs.unshift(0, 0); }
    if (caps[1] === 'round') { const c = capRows(rows[rows.length - 1], 1); rows.push(c[0], c[1]); vs.push(1, 1); }
    const pos = [], idx = [], uv = o.uv ? [] : null, p = [0, 0, 0], cols = o.uv ? seg + 1 : seg, off = o.turn || 0;
    const U = o.uv || [0, 0, 1, 1];
    for (let i = 0; i < rows.length; i++) for (let j = 0; j < cols; j++) {
      ringPoint(rows[i], (j % seg) / seg * TAU + off, axis, p); pos.push(p[0], p[1], p[2]);
      if (uv) uv.push(lerp(U[2], U[0], j / seg), lerp(U[1], U[3], vs[i]));
    }
    for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < seg; j++) {
      const a = i * cols + j, b = i * cols + (j + 1) % cols, c = a + cols, d = b + cols;
      idx.push(a, b, d, a, d, c);
    }
    const end = (row, kind, sg) => {
      if (kind === 'none') return;
      const r = rows[row], m = pos.length / 3, q = [r[0], r[1], r[2]];
      if (kind === 'round') q[ai] += sg * dir * Math.min(r[3], (r[4] + r[5]) / 2) * bulge * 0.27;
      let base = row * cols;
      if (kind === 'flat') { base = m + 1; }
      pos.push(q[0], q[1], q[2]); if (uv) uv.push((U[0] + U[2]) / 2, sg < 0 ? U[1] : U[3]);
      if (kind === 'flat') for (let j = 0; j < cols; j++) { const s = (row * cols + j) * 3; pos.push(pos[s], pos[s + 1], pos[s + 2]); if (uv) uv.push(uv[(row * cols + j) * 2], uv[(row * cols + j) * 2 + 1]); }
      for (let j = 0; j < seg; j++) { const a = base + j, b = base + (j + 1) % cols; if (sg < 0) idx.push(m, b, a); else idx.push(m, a, b); }
    };
    end(0, caps[0], -1); end(rows.length - 1, caps[1], 1);
    const g = faceOut(geo(pos, idx, uv)); g.computeVertexNormals();
    if (uv) { // the first and last columns are the same edge: give them the same normals so no line shows
      const N = g.attributes.normal.array;
      for (let i = 0; i < rows.length; i++) { const a = i * cols * 3, b = (i * cols + seg) * 3; let x = N[a] + N[b], y = N[a + 1] + N[b + 1], z = N[a + 2] + N[b + 2]; const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l; N[a] = N[b] = x; N[a + 1] = N[b + 1] = y; N[a + 2] = N[b + 2] = z; }
    }
    return g;
  };
  // A skin lying on part of a loft: a stripe, a panel, a sticker. `rings` and `axis` are the loft's own; a: [from, to] is the
  // angle round it (PI / 2 is the top on axis z), t: [from, to] how far along (0..1), grid: [round, along], off: how far
  // it stands off the surface. wide: half a width in metres instead of `a`, for a strip along the top that stays as wide all
  // the way (axis z). uv: [u0, v0, u1, v1] maps a picture on it, u along the loft, v round it. a can be a function of how far
  // along the patch it is (0..1), for one that narrows (a pocket).
  MK.patch = function (rings, o) {
    const R = rings.map(ring), axis = o.axis || 'z', nu = (o.grid || [4, 8])[0], nv = (o.grid || [4, 8])[1], n = R.length - 1, off = o.off == null ? 0.005 : o.off, e = 1e-3;
    const P = (a, t) => ringPoint(ringAt(R, clamp(t, 0, 1) * n), a, axis, [0, 0, 0]), pos = [], nor = [], idx = [], uv = o.uv ? [] : null, U = o.uv;
    for (let i = 0; i <= nv; i++) for (let j = 0; j <= nu; j++) {
      const t = lerp(o.t[0], o.t[1], i / nv), c = ringAt(R, clamp(t, 0, 1) * n), A = o.wide ? Math.acos(Math.pow(Math.min(0.97, o.wide / c[3]), c[6] / 2)) : 0, ar = typeof o.a === 'function' ? o.a(i / nv) : o.a, a = o.wide ? lerp(PI - A, A, j / nu) : lerp(ar[0], ar[1], j / nu), p = P(a, t), a1 = P(a + e, t), a0 = P(a - e, t), t1 = P(a, t + e), t0 = P(a, t - e);
      const ux = a1[0] - a0[0], uy = a1[1] - a0[1], uz = a1[2] - a0[2], vx = t1[0] - t0[0], vy = t1[1] - t0[1], vz = t1[2] - t0[2];
      let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; const l = (Math.hypot(x, y, z) || 1) * (x * (p[0] - c[0]) + y * (p[1] - c[1]) + z * (p[2] - c[2]) < 0 ? -1 : 1); x /= l; y /= l; z /= l;
      pos.push(p[0] + x * off, p[1] + y * off, p[2] + z * off); nor.push(x, y, z); if (uv) uv.push(lerp(U[0], U[2], i / nv), lerp(U[1], U[3], j / nu));
    }
    const q = (k) => pos.slice(k * 3, k * 3 + 3), A = q(0), B = q(1), C = q(nu + 1), M = nor; // which way round: by the first corner
    const s = (B[1] - A[1]) * (C[2] - A[2]) - (B[2] - A[2]) * (C[1] - A[1]), h = (B[2] - A[2]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[2] - A[2]), w = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]), back = s * M[0] + h * M[1] + w * M[2] < 0;
    for (let i = 0; i < nv; i++) for (let j = 0; j < nu; j++) { const a = i * (nu + 1) + j, b = a + 1, c = a + nu + 1, d = c + 1; if (back) idx.push(a, c, d, a, d, b); else idx.push(a, d, c, a, b, d); }
    const g = geo(pos, idx, uv); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(nor), 3)); return g;
  };
  // a thin raised strip round a loft between two places along it (0..1): hems, collars, belts, headbands
  MK.band = function (rings, t0, t1, out, o) {
    o = o || {}; const R = rings.map(ring), n = R.length - 1, a = ringAt(R, t0 * n), b = ringAt(R, t1 * n), axis = o.axis || 'y';
    const grow = (r, k) => { const q = r.slice(); q[3] += k; q[4] += k; q[5] += k; return q; };
    const rows = [grow(a, -out * 0.5), grow(a, out), grow(b, out), grow(b, -out * 0.5)], seg = o.seg || 12, pos = [], idx = [], p = [0, 0, 0];
    for (const r of rows) for (let j = 0; j < seg; j++) { ringPoint(r, j / seg * TAU, axis, p); pos.push(p[0], p[1], p[2]); }
    for (let i = 0; i < 3; i++) for (let j = 0; j < seg; j++) { const A = i * seg + j, B = i * seg + (j + 1) % seg; idx.push(A, B, B + seg, A, B + seg, A + seg); }
    const g = faceOut(geo(pos, idx)); g.computeVertexNormals(); return g;
  };

  // ---------- other shapes ----------
  MK.box = function (w, h, d, r, s) {
    s = s || 1; r = Math.min(r == null ? 0.1 * Math.min(w, h, d) : r, w / 2, h / 2, d / 2);
    const n = 2 * s + 1, pos = [], nor = [], idx = [], half = [w / 2 - r, h / 2 - r, d / 2 - r];
    const lean = (i) => i <= s ? -Math.tan((s - i) / s * PI / 4) : Math.tan((i - s - 1) / s * PI / 4);
    for (let ax = 0; ax < 3; ax++) for (const sg of [-1, 1]) {
      const u = (ax + 1) % 3, v = (ax + 2) % 3, base = pos.length / 3;
      for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) {
        const q = [0, 0, 0]; q[ax] = sg; q[u] = lean(i); q[v] = lean(j);
        const l = Math.hypot(q[0], q[1], q[2]), e = [0, 0, 0];
        e[ax] = sg * half[ax]; e[u] = (i <= s ? -1 : 1) * half[u]; e[v] = (j <= s ? -1 : 1) * half[v];
        nor.push(q[0] / l, q[1] / l, q[2] / l); pos.push(e[0] + q[0] / l * r, e[1] + q[1] / l * r, e[2] + q[2] / l * r);
      }
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const a = base + i * (n + 1) + j, b = a + n + 1; if (sg > 0) idx.push(a, b, b + 1, a, b + 1, a + 1); else idx.push(a, b + 1, b, a, a + 1, b + 1); }
    }
    const g = geo(pos, idx); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(nor), 3)); return g;
  };
  // A box with soft edges in 44 triangles: each corner has a point for each of its three faces, and the faces' own directions
  // run into each other across the narrow edges, so light rolls round them. b is how wide the edges are; 0 makes a plain box. For small pieces, things seen from a distance and
  // whatever a scene has thousands of (MK.box is rounder, and has 108 at least).
  MK.cube = function (w, h, d, b) {
    if (!(b > 0)) { const g = new T.BoxGeometry(w, h, d); g.deleteAttribute('uv'); return g; }
    b = Math.min(b, w / 2, h / 2, d / 2); const H = [w / 2, h / 2, d / 2], pos = [], nor = [], idx = [], at = (sx, sy, sz, ax) => ((sx > 0 ? 4 : 0) + (sy > 0 ? 2 : 0) + (sz > 0 ? 1 : 0)) * 3 + ax;
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) for (let ax = 0; ax < 3; ax++) { const s = [sx, sy, sz]; for (let i = 0; i < 3; i++) { pos.push(s[i] * (H[i] - (i === ax ? 0 : b))); nor.push(i === ax ? s[i] : 0); } }
    const tri = (a, c, e) => { const p = (i, k) => pos[i * 3 + k], u = [0, 1, 2].map((k) => p(c, k) - p(a, k)), v = [0, 1, 2].map((k) => p(e, k) - p(a, k)), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; if (n[0] * p(a, 0) + n[1] * p(a, 1) + n[2] * p(a, 2) + n[0] * p(c, 0) + n[1] * p(c, 1) + n[2] * p(c, 2) > 0) idx.push(a, c, e); else idx.push(a, e, c); };
    const sg = (ax, s, u, v) => { const q = [0, 0, 0]; q[ax] = s; q[(ax + 1) % 3] = u; q[(ax + 2) % 3] = v; return q; };
    for (let ax = 0; ax < 3; ax++) for (const s of [-1, 1]) {
      const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => at(...sg(ax, s, u, v), ax)); tri(c[0], c[1], c[2]); tri(c[0], c[2], c[3]);
      const o = (ax + 1) % 3; for (const s2 of [-1, 1]) { const e = [-1, 1].map((v) => { const q = [0, 0, 0]; q[ax] = s; q[o] = s2; q[(ax + 2) % 3] = v; return q; }), A = at(...e[0], ax), B1 = at(...e[1], ax), D = at(...e[0], o), E = at(...e[1], o); tri(A, B1, E); tri(A, E, D); }
    }
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) tri(at(sx, sy, sz, 0), at(sx, sy, sz, 1), at(sx, sy, sz, 2));
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(nor), 3)); g.setIndex(idx); return g;
  };
  MK.turn = function (prof, seg, o) {
    o = o || {}; seg = seg || 20;
    const crease = Math.cos((o.crease || 35) * PI / 180), a0 = o.from || 0, a1 = o.to == null ? TAU : o.to, full = Math.abs(a1 - a0 - TAU) < 1e-6;
    const N = []; for (let i = 0; i < prof.length - 1; i++) { const dr = prof[i + 1][0] - prof[i][0], dy = prof[i + 1][1] - prof[i][1], l = Math.hypot(dr, dy) || 1; N.push([dy / l, -dr / l]); }
    const pos = [], nor = [], idx = [];
    const row = (p, n) => { const b = pos.length / 3; for (let j = 0; j <= seg; j++) { const a = a0 + (a1 - a0) * j / seg, c = Math.cos(a), s = Math.sin(a); pos.push(p[0] * c, p[1], p[0] * s); nor.push(n[0] * c, n[1], n[0] * s); } return b; };
    const avg = (a, b) => { const x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
    for (let i = 0; i < N.length; i++) {
      const p = N[i - 1], q = N[i + 1], n = N[i];
      const A = row(prof[i], p && p[0] * n[0] + p[1] * n[1] > crease ? avg(p, n) : n), B = row(prof[i + 1], q && q[0] * n[0] + q[1] * n[1] > crease ? avg(q, n) : n);
      for (let j = 0; j < seg; j++) idx.push(A + j, B + j, B + j + 1, A + j, B + j + 1, A + j + 1);
    }
    const g = geo(pos, idx); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(nor), 3));
    // a closed outline drawn the other way round would be inside out: check one face against its normal
    const P = pos, ix = g.index.array; let bad = 0;
    for (let i = 0; i < Math.min(ix.length, seg * 6 * N.length); i += 3) {
      const a = ix[i] * 3, b = ix[i + 1] * 3, c = ix[i + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
      bad += (uy * vz - uz * vy) * nor[a] + (uz * vx - ux * vz) * nor[a + 1] + (ux * vy - uy * vx) * nor[a + 2];
    }
    if (bad < 0) for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; }
    return g;
  };
  // the same shape lying on its side, turning round the x axis: wheels, axles, barrels
  MK.wheelTurn = function (prof, seg, o) { return MK.at(MK.turn(prof, seg, o), 0, 0, 0, 0, 0, -PI / 2); };
  MK.tube = function (pts, r, seg, o) {
    o = o || {}; seg = seg || 6;
    const P = pts.map((p) => new T.Vector3(p[0], p[1], p[2])), path = P.length > 2 && !o.straight ? new T.CatmullRomCurve3(P, false, 'centripetal').getPoints((P.length - 1) * (o.sub || 3)) : P;
    const n = path.length, pos = [], idx = [], t = new T.Vector3(), u = new T.Vector3(), v = new T.Vector3(), last = new T.Vector3();
    const rad = (k) => Array.isArray(r) ? (() => { const x = k * (r.length - 1), i = Math.min(Math.floor(x), r.length - 2); return lerp(r[i], r[i + 1], x - i); })() : r;
    for (let i = 0; i < n; i++) {
      t.copy(path[Math.min(i + 1, n - 1)]).sub(path[Math.max(i - 1, 0)]).normalize();
      if (!i) { u.set(0, 1, 0); if (Math.abs(t.y) > 0.9) u.set(1, 0, 0); u.cross(t).normalize(); } else { u.copy(last).addScaledVector(t, -last.dot(t)).normalize(); }
      last.copy(u); v.crossVectors(t, u);
      const q = rad(i / (n - 1));
      for (let j = 0; j < seg; j++) { const a = j / seg * TAU, c = Math.cos(a) * q, s = Math.sin(a) * q; pos.push(path[i].x + u.x * c + v.x * s, path[i].y + u.y * c + v.y * s, path[i].z + u.z * c + v.z * s); }
    }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + (j + 1) % seg; idx.push(a, b, b + seg, a, b + seg, a + seg); }
    for (const [i, e] of [[0, 0], [n - 1, 1]]) { const m = pos.length / 3; pos.push(path[i].x, path[i].y, path[i].z); for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + (j + 1) % seg; if (e) idx.push(m, a, b); else idx.push(m, b, a); } }
    const g = faceOut(geo(pos, idx)); g.computeVertexNormals(); return g;
  };
  // a ball of nu x nv points moved by fn([dx, dy, dz]) -> [x, y, z]
  MK.blob = function (nu, nv, fn) {
    const pos = [], idx = [];
    pos.push(...fn([0, 1, 0]));
    for (let i = 1; i < nv; i++) for (let j = 0; j < nu; j++) { const a = i / nv * PI, b = j / nu * TAU; pos.push(...fn([Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)])); }
    pos.push(...fn([0, -1, 0]));
    const at = (i, j) => 1 + (i - 1) * nu + j % nu, end = pos.length / 3 - 1;
    for (let j = 0; j < nu; j++) { idx.push(0, at(1, j + 1), at(1, j)); idx.push(end, at(nv - 1, j), at(nv - 1, j + 1)); }
    for (let i = 1; i < nv - 1; i++) for (let j = 0; j < nu; j++) idx.push(at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i, j), at(i + 1, j + 1), at(i + 1, j));
    const g = faceOut(geo(pos, idx)); g.computeVertexNormals(); return g;
  };
  MK.ball = function (rx, ry, rz, seg) { ry = ry == null ? rx : ry; rz = rz == null ? rx : rz; seg = seg || 10; return MK.blob(seg, Math.max(4, Math.round(seg * 0.7)), (d) => [d[0] * rx, d[1] * ry, d[2] * rz]); };
  MK.slab = function (outline, depth, bevel, o) {
    const s = new T.Shape(); outline.forEach((p, i) => i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1])); s.closePath();
    for (const h of (o && o.holes) || []) { const q = new T.Path(); h.forEach((p, i) => i ? q.lineTo(p[0], p[1]) : q.moveTo(p[0], p[1])); q.closePath(); s.holes.push(q); }
    const b = bevel || 0, g = new T.ExtrudeGeometry(s, { depth: Math.max(1e-4, depth - 2 * b), bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: (o && o.steps) || 1, curveSegments: 1 });
    g.translate(0, 0, -(depth - 2 * b) / 2); g.deleteAttribute('uv'); return g;
  };

  // ---------- finishing ----------
  const _m = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler(), _p = new T.Vector3(), _s = new T.Vector3();
  MK.at = function (g, x, y, z, rx, ry, rz, sx, sy, sz) {
    _e.set(rx || 0, ry || 0, rz || 0); _q.setFromEuler(_e); if (sx == null) sx = 1; if (sy == null) sy = sx; if (sz == null) sz = sx;
    _m.compose(_p.set(x || 0, y || 0, z || 0), _q, _s.set(sx, sy, sz)); g.applyMatrix4(_m);
    if (sx * sy * sz < 0 && g.index) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } }
    return g;
  };
  MK.mirror = function (g) { return MK.at(g.clone(), 0, 0, 0, 0, 0, 0, -1, 1, 1); };
  MK.paint = function (g, col, o) {
    o = o || {}; const P = g.attributes.position.array, n = P.length / 3, N = g.attributes.normal && g.attributes.normal.array;
    const c = new Float32Array(n * 3), s = new Float32Array(n * 3), f = typeof col === 'function', one = f ? null : MK.rgb(col);
    const r = o.r == null ? 0.75 : o.r, m = o.m || 0, e = o.e || 0;
    for (let i = 0; i < n; i++) {
      const k = i * 3, q = f ? MK.rgb(col(P[k], P[k + 1], P[k + 2], N ? N[k] : 0, N ? N[k + 1] : 1, N ? N[k + 2] : 0)) : one;
      c[k] = q[0]; c[k + 1] = q[1]; c[k + 2] = q[2]; s[k] = r; s[k + 1] = m; s[k + 2] = e;
    }
    g.setAttribute('color', new T.BufferAttribute(c, 3)); g.setAttribute('surf', new T.BufferAttribute(s, 3));
    return g;
  };
  // Each ball darkens the surfaces that face it and are close to it, the way real corners and creases go dark.
  MK.shade = function (g, balls, k, floor) {
    const P = g.attributes.position.array, N = g.attributes.normal.array, C = g.attributes.color.array; k = k == null ? 1 : k;
    for (let i = 0; i < P.length; i += 3) {
      let ao = 1;
      for (let b = 0; b < balls.length; b++) {
        const q = balls[b], dx = q[0] - P[i], dy = q[1] - P[i + 1], dz = q[2] - P[i + 2], d2 = dx * dx + dy * dy + dz * dz, d = Math.sqrt(d2) || 1e-6;
        const nd = (dx * N[i] + dy * N[i + 1] + dz * N[i + 2]) / d; if (nd <= 0) continue;
        ao *= 1 - clamp(nd * Math.min(1, q[3] * q[3] / d2) * k, 0, 0.75);
      }
      if (floor != null) ao *= 1 - 0.35 * k * clamp(-N[i + 1], 0, 1);
      C[i] *= ao; C[i + 1] *= ao; C[i + 2] *= ao;
    }
    return g;
  };
  MK.join = function (list) {
    list = list.filter(Boolean);
    let nv = 0, ni = 0, skin = false, uv = false;
    for (const g of list) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; if (g.attributes.skinIndex) skin = true; if (g.attributes.uv) uv = true; }
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3).fill(1), srf = new Float32Array(nv * 3);
    const uvs = uv ? new Float32Array(nv * 2) : null, si = skin ? new Uint16Array(nv * 4) : null, sw = skin ? new Float32Array(nv * 4) : null, idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
    let v = 0, q = 0;
    for (const g of list) {
      const A = g.attributes, n = A.position.count;
      if (!A.normal) g.computeVertexNormals();
      pos.set(A.position.array, v * 3); nor.set(g.attributes.normal.array, v * 3);
      if (A.color) col.set(A.color.array, v * 3);
      if (A.surf) srf.set(A.surf.array, v * 3); else for (let i = 0; i < n; i++) srf[(v + i) * 3] = 0.8;
      if (uv) { if (A.uv) uvs.set(A.uv.array, v * 2); else for (let i = 0; i < n; i++) { uvs[(v + i) * 2] = 0.5; uvs[(v + i) * 2 + 1] = 0.02; } } // no texture: the white strip along the bottom
      if (skin) { if (A.skinIndex) { si.set(A.skinIndex.array, v * 4); sw.set(A.skinWeight.array, v * 4); } else for (let i = 0; i < n; i++) sw[(v + i) * 4] = 1; }
      if (g.index) { const ix = g.index.array; for (let i = 0; i < ix.length; i++) idx[q++] = ix[i] + v; } else for (let i = 0; i < n; i++) idx[q++] = v + i;
      v += n; g.dispose();
    }
    const out = new T.BufferGeometry(), B = (a, k) => new T.BufferAttribute(a, k);
    out.setAttribute('position', B(pos, 3)); out.setAttribute('normal', B(nor, 3)); out.setAttribute('color', B(col, 3)); out.setAttribute('surf', B(srf, 3));
    if (uv) out.setAttribute('uv', B(uvs, 2));
    if (skin) { out.setAttribute('skinIndex', B(si, 4)); out.setAttribute('skinWeight', B(sw, 4)); }
    out.setIndex(B(idx, 1)); out.computeBoundingSphere();
    return out;
  };

  // ---------- material and reflections ----------
  // o: low (cheap version for phones), skin (for people), map, rim (strength) and rimColor (a soft edge light that lifts
  // a figure off the background), env (reflection strength), side, flat (faceted), and anything else three.js takes in `more`
  MK.mat = function (o) {
    o = o || {};
    const p = Object.assign({ vertexColors: true }, o.more); if (o.map) p.map = o.map; if (o.side) p.side = o.side; if (o.flat) p.flatShading = true;
    if (OLD && o.skin) p.skinning = true;
    if (o.low) return new T.MeshLambertMaterial(p);
    p.roughness = 1; p.metalness = 1; if (o.env != null) p.envMapIntensity = o.env;
    const m = new T.MeshStandardMaterial(p), rim = o.rim || 0, rc = MK.rgb(o.rimColor || '#cfe2ff');
    m.onBeforeCompile = (s) => {
      s.vertexShader = 'attribute vec3 surf;\nvarying vec3 vSurf;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vSurf = surf;');
      s.fragmentShader = 'varying vec3 vSurf;\n' + s.fragmentShader
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = vSurf.x;')
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor = vSurf.y;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * vSurf.z;' +
          (rim ? '\n { float rf = 1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0); totalEmissiveRadiance += (diffuseColor.rgb * 0.7 + 0.12) * vec3(' + rc.map((v) => v.toFixed(4)).join(',') + ') * (rf * rf * rf * ' + rim.toFixed(3) + ' * (0.35 + 0.65 * clamp(normal.y * 0.5 + 0.5, 0.0, 1.0))); }' : ''));
    };
    m.customProgramCacheKey = () => 'mk1:' + rim + ':' + rc.join();
    return m;
  };
  // lights: [[x, y, z, size, colour, brightness], ...] glowing panels on the inside of the sky ball (they become highlights)
  MK.env = function (renderer, o) {
    o = o || {};
    const sc = new T.Scene(), sky = MK.rgb(o.sky || '#8fb7e8'), hor = MK.rgb(o.horizon || '#e8eef4'), gr = MK.rgb(o.ground || '#5a5348'), k = o.k == null ? 1 : o.k;
    const d = MK.blob(24, 16, (v) => [v[0] * 50, v[1] * 50, v[2] * 50]), P = d.attributes.position, C = new Float32Array(P.count * 3);
    for (let i = 0; i < P.count; i++) { const y = P.getY(i) / 50, a = y >= 0 ? hor : gr, b = y >= 0 ? sky : gr, t = y >= 0 ? Math.pow(y, 0.6) : 1, h = y < 0 ? smooth(0, -0.12, y) : 1; for (let j = 0; j < 3; j++) C[i * 3 + j] = (y >= 0 ? lerp(a[j], b[j], t) : lerp(hor[j], gr[j], h)) * k; }
    d.setAttribute('color', new T.BufferAttribute(C, 3)); sc.add(new T.Mesh(d, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide })));
    for (const l of o.lights || [[20, 32, 14, 9, '#fff4e0', 6]]) { const c = MK.rgb(l[4]), m = new T.Mesh(new T.PlaneGeometry(l[3], l[3]), new T.MeshBasicMaterial({ side: T.DoubleSide })); m.material.color.setRGB(c[0] * l[5], c[1] * l[5], c[2] * l[5]); m.position.set(l[0], l[1], l[2]); m.lookAt(0, 0, 0); sc.add(m); }
    const pm = new T.PMREMGenerator(renderer), rt = pm.fromScene(sc, o.blur == null ? 0.02 : o.blur);
    pm.dispose(); sc.traverse((x) => { if (x.geometry) { x.geometry.dispose(); x.material.dispose(); } });
    return rt.texture;
  };

  // ---------- people ----------
  /*
   * MK.human(opts) -> rig { g (add this to the scene), mesh, B (bones), H, J, hand(side), dispose() }
   * Built facing +z in metres, feet on y = 0, arms hanging. The character's own left is +x.
   * opts:
   *   h       height in metres (1.8)
   *   detail  0 phones, 1 normal, 2 close up
   *   build   { shoulder, chest, waist, hip, arm, leg, neck, head, hand, foot }: multipliers, 1 = athletic adult
   *   skin    colour;  hair { style, color }: buzz, fade, short, side, afro, flat, long, bun, pony, locs, bald, cap (swimming)
   *   face    { eyes, brow (tilt), brows (colour), beard: 0..1, lips, band: colour of a headband }
   *   top     { kind: 'tank' | 'tee' | 'long', c, trim, cuff, sleeve, tuck }
   *   bottom { kind: 'shorts' | 'pants' | 'tights', c, trim, len, flare, belt }
   *   socks   { c, h: 0..1 up the shin }     shoes { c, sole, trim, high }     gloves  colour     bands  [left, right] wrist colours
   *   sleeve  [left, right] colours of a tight arm sleeve            legs [left, right] colours of tight leg sleeves
   *   map     a kit texture: see MK.kit         mat  a material to share (else one is made)
   *   torso   (rings) => { ... } changes the ten rings of the body, hips to neck, before the shirt goes on it (shoulder pads)
   *   extra   (add, J) => { add(geometry, bone name) } for anything else: pads, bags, hats (in metres, standing pose)
   */
  const BN = ['hips', 'spine', 'chest', 'neck', 'head', 'shL', 'elL', 'haL', 'shR', 'elR', 'haR', 'thL', 'knL', 'ftL', 'thR', 'knR', 'ftR'];
  const BI = {}; BN.forEach((n, i) => { BI[n] = i; });
  MK.bones = BN;
  function bind(g, fn) {
    const P = g.attributes.position.array, n = P.length / 3, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      const w = typeof fn === 'function' ? fn(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]) : [fn, 1]; let sum = 0;
      for (let k = 0; k < w.length && k < 8; k += 2) sum += w[k + 1];
      for (let k = 0; k < w.length && k < 8; k += 2) { si[i * 4 + k / 2] = w[k]; sw[i * 4 + k / 2] = w[k + 1] / (sum || 1); }
    }
    g.setAttribute('skinIndex', new T.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(sw, 4));
    return g;
  }
  MK.bind = bind;
  // a head, in units where the person is 1 tall and the middle of the head is 0,0,0
  function headPoint(d, k) {
    const x0 = d[0], y0 = d[1], z0 = d[2], a = Math.abs(x0);
    const full = y0 > 0 ? Math.pow(Math.max(0.05, Math.hypot(x0, z0)), -0.24) : 1; // a rounder, fuller crown than an egg
    let x = x0 * 0.0395 * full, y = y0 * (y0 > 0 ? 0.0605 : 0.066), z = z0 * 0.049 * full; const dn = Math.max(0, -y0);
    x *= 1 - 0.36 * dn * dn; if (z0 > 0) z *= 1 - 0.10 * dn * dn; else z *= (1 + 0.08 * smooth(-0.35, 0.3, y0)) * (1 - 0.45 * smooth(0.1, 0.95, dn));
    if (z0 > 0) {
      z += 0.0065 * smooth(0.45, 0.95, dn) * smooth(0.1, 0.7, z0);
      x *= 1 - 0.05 * smooth(0.1, 0.8, z0) * smooth(0, 0.5, y0);
      z -= 0.0042 * bump(a - 0.42, 0.2) * bump(y0 - 0.06, 0.15);
      z += 0.0022 * bump(y0 - 0.27, 0.1) * smooth(0.4, 0.9, z0);
      z += 0.0022 * bump(a, 0.32) * bump(y0 + 0.52, 0.16);
      x += Math.sign(x0) * 0.0016 * bump(a - 0.75, 0.2) * bump(y0 + 0.12, 0.16);
    }
    return [x * k, y * k, z * k];
  }
  const HAIR = { // how far the hair stands off the skull in a direction (below zero: no hair there)
    buzz: (d) => (d[1] > hairline(d) ? 0.035 : -0.05),
    fade: (d) => (d[1] > hairline(d) ? 0.03 + 0.15 * smooth(0.35, 0.75, d[1]) : -0.05),
    short: (d) => (d[1] > hairline(d) ? 0.09 + 0.08 * smooth(0.2, 0.9, d[1]) : -0.05),
    side: (d) => (d[1] > hairline(d) ? 0.08 + 0.12 * smooth(0.2, 0.9, d[1]) + 0.07 * smooth(-0.2, 0.7, d[0]) * smooth(0.2, 0.7, d[1]) : -0.05),
    afro: (d) => (d[1] > hairline(d) ? 0.4 : -0.05),
    flat: (d) => (d[1] > hairline(d) ? 0.05 + 0.32 * smooth(0.45, 0.62, d[1]) * (1.3 - 0.45 * d[1]) : -0.05),
    long: (d) => (d[1] > (d[2] > 0.15 ? hairline(d) : -1.1) ? 0.13 + 0.05 * smooth(0, 1, d[1]) : -0.05),
    cap: (d) => (d[1] > lerp(-0.34, 0.40, smooth(-0.7, 0.55, d[2])) ? 0.045 : -0.05), // a swimming cap
    locs: (d) => (d[1] > hairline(d) ? 0.10 + 0.05 * Math.sin(Math.atan2(d[2], d[0]) * 14) : -0.05)
  };
  HAIR.bun = HAIR.pony = (d) => (d[1] > hairline(d) ? 0.07 : -0.05);
  function hairline(d) { return d[2] > 0.1 ? lerp(0.12, 0.52, smooth(0.1, 0.72, d[2])) : lerp(0.12, -0.42, smooth(0.05, -0.5, d[2])); }
  function headParts(o, J, S, det) {
    const L = [], k = J.headK, nu = [10, 16, 24][det], nv = [8, 12, 17][det], skin = o.skin, face = o.face || {}, hr = o.hair || { style: 'short', color: '#2a1c14' };
    const hc = hr.color || '#2a1c14', put = (g) => { L.push(MK.at(g, 0, J.head, 0)); return g; };
    const beard = face.beard || 0;
    put(MK.paint(MK.blob(nu, nv, (d) => headPoint(d, k)), (x, y, z) => {
      const yy = y / k / 0.066, zz = z / k / 0.049, a = Math.abs(x / k / 0.0395);
      if (beard && yy < -0.18 && zz > -0.1 && (yy < -0.62 || a > 0.3 || yy < -0.72)) return MK.mix(skin, hc, beard * 0.8);
      return zz > 0.55 && yy > -0.4 && yy < -0.02 && a > 0.3 ? MK.mix(skin, '#c4553f', 0.10) : skin;
    }, { r: 0.58 }));
    const lash = '#17110e', lip = face.lips || MK.mix(skin, '#8a3030', 0.42);
    if (det) {
      put(MK.paint(MK.loft([{ y: 0.013 * k, z: 0.0445 * k, w: 0.0034 * k, f: 0.004 * k, b: 0.004 * k }, { y: 0.002 * k, z: 0.046 * k, w: 0.004 * k, f: 0.0062 * k, b: 0.004 * k }, { y: -0.0085 * k, z: 0.047 * k, w: 0.0072 * k, f: 0.0098 * k, b: 0.005 * k }, { y: -0.0135 * k, z: 0.047 * k, w: 0.0064 * k, f: 0.006 * k, b: 0.004 * k }], { seg: 8, sub: det }), skin, { r: 0.55 }));
      put(MK.paint(MK.tube([[-0.0122 * k, -0.0288 * k, 0.0440 * k], [-0.005 * k, -0.0306 * k, 0.0478 * k], [0.005 * k, -0.0306 * k, 0.0478 * k], [0.0122 * k, -0.0288 * k, 0.0440 * k]], [0.0013 * k, 0.0026 * k, 0.0026 * k, 0.0013 * k], 6, { sub: 1 }), lip, { r: 0.45 }));
    }
    for (const s of [-1, 1]) {
      put(MK.paint(MK.at(MK.ball(0.0088 * k, 0.0056 * k, 0.005 * k, det ? 10 : 6), s * 0.0162 * k, 0.0045 * k, 0.0412 * k, 0, s * 0.22, 0), '#f3efe8', { r: 0.25 }));
      put(MK.paint(MK.at(MK.ball(0.0042 * k, 0.0046 * k, 0.0026 * k, det ? 8 : 5), s * 0.0158 * k, 0.0045 * k, 0.0452 * k, 0, s * 0.2, 0), face.eyes || '#2b1c12', { r: 0.15 }));
      if (det) {
        put(MK.paint(MK.at(MK.ball(0.0094 * k, 0.0017 * k, 0.0046 * k, 8), s * 0.0162 * k, 0.0098 * k, 0.0422 * k, 0, s * 0.24, s * 0.05), lash, { r: 0.6 }));
        put(MK.paint(MK.at(MK.box(0.0160 * k, 0.0036 * k, 0.005 * k, 0.0015 * k), s * 0.0165 * k, 0.0192 * k, 0.0442 * k, -0.12, s * 0.3, s * (face.brow == null ? 0.11 : face.brow)), face.brows || (hc === '#bald' ? lash : MK.mix(hc, lash, 0.35)), { r: 0.8 }));
      }
      put(MK.paint(MK.at(MK.ball(0.0048 * k, 0.0128 * k, 0.0082 * k, det ? 8 : 6), s * 0.0392 * k, -0.002 * k, -0.004 * k, 0.12, s * 0.35, 0), skin, { r: 0.6 }));
    }
    const st = hr.style || 'short', fn = HAIR[st];
    if (fn && st !== 'bald') {
      put(MK.paint(MK.blob(nu, nv + 2, (d) => { const p = headPoint(d, k), h = 1 + fn(d); if (st === 'afro' && h > 1) { const q = (0.060 + 0.0016 * Math.sin(d[0] * 19) * Math.sin(d[1] * 17 + d[2] * 21)) * k; return [d[0] * q, 0.017 * k + d[1] * q * 0.95, d[2] * q - 0.006 * k]; } let y = p[1] * h; if (st === 'long' && d[2] < 0.25 && d[1] < 0) y *= 1 + 0.75 * smooth(0, -0.7, d[1]); if (st === 'flat') y = Math.min(y, 0.083 * k); const keep = st === 'long' && d[1] < 0; return [(keep ? d[0] * 0.0395 * k : p[0]) * h, y, (keep ? Math.min(p[2], d[2] * 0.049 * k * 0.95) : p[2]) * h]; }),
        (x, y, z, nx, ny) => MK.mix(hc, '#000000', 0.25 - 0.25 * clamp(ny, 0, 1)), { r: st === 'cap' ? 0.34 : st === 'long' || st === 'side' ? 0.5 : 0.92 }));
      if (st === 'bun') put(MK.paint(MK.at(MK.ball(0.02 * k, 0.018 * k, 0.02 * k, 10), 0, 0.045 * k, -0.045 * k), hc, { r: 0.7 }));
      if (st === 'pony') put(MK.paint(MK.tube([[0, 0.034 * k, -0.045 * k], [0, 0.03 * k, -0.075 * k], [0, -0.01 * k, -0.082 * k], [0, -0.06 * k, -0.072 * k]], [0.008 * k, 0.015 * k, 0.013 * k, 0.004 * k], 8), hc, { r: 0.6 }));
      if (st === 'locs') for (let i = 0; i < [6, 10, 16][det]; i++) { const a = PI * 0.92 + (i / ([6, 10, 16][det] - 1)) * PI * 1.16, c = Math.cos(a), q = Math.sin(a); put(MK.paint(MK.tube([[c * 0.036 * k, 0.03 * k, q * 0.046 * k], [c * 0.047 * k, 0, q * 0.056 * k], [c * 0.046 * k, -0.045 * k, q * 0.058 * k], [c * 0.043 * k, -0.075 * k - (i % 3) * 0.006 * k, q * 0.054 * k]], [0.006 * k, 0.0064 * k, 0.006 * k, 0.0035 * k], 5, { sub: 2 }), hc, { r: 0.85 })); }
    }
    if (face.band) { const hs = 1 + Math.max(0.02, fn ? Math.min(0.16, fn([0, 0.6, -0.6])) : 0.02), W = 0.0385 * k * hs, F = 0.0465 * k * hs, B = 0.0505 * k * hs; put(MK.paint(MK.band([{ y: 0.0, w: W, f: F, b: B }, { y: 0.06 * k, w: W * 0.93, f: F * 0.93, b: B * 0.93 }], 0.42, 0.78, 0.0022 * k, { seg: nu }), face.band, { r: 0.85 })); }
    for (const g of L) bind(g, BI.head);
    return L;
  }
  MK.human = function (o) {
    o = Object.assign({ h: 1.8, detail: 1, skin: '#c68a62' }, o);
    const b = Object.assign({ shoulder: 1, chest: 1, waist: 1, hip: 1, arm: 1, leg: 1, neck: 1, head: 1, hand: 1, foot: 1 }, o.build), H = o.h, det = o.detail;
    const seg = [8, 12, 18][det], aseg = [6, 9, 12][det], sub = [1, 2, 2][det], skin = o.skin;
    const top = Object.assign({ kind: 'tee', c: '#d0d4da' }, o.top), bot = Object.assign({ kind: 'pants', c: '#2c3340' }, o.bottom), shoes = Object.assign({ c: '#f2f2f0', sole: '#ffffff' }, o.shoes);
    const J = Object.assign({ hip: 0.525, hipX: 0.05 * b.hip, knee: 0.283, ankle: 0.045, waist: 0.60, chest: 0.69, neck: 0.85, headJ: 0.885, sh: 0.796, shX: 0.1005 * b.shoulder, elbow: 0.637, wrist: 0.488, head: 0.934 + 0.045 * (b.head - 1), headK: b.head }, o.joints);
    const L = [], add = (g, bone) => { L.push(bind(g, typeof bone === 'string' ? BI[bone] : bone)); return g; };
    const uvOn = !!o.map;
    // --- torso ---
    const s = b.shoulder, c = b.chest, wa = b.waist, hp = b.hip, cl = top.kind === 'long' ? 1.09 : top.kind === 'tank' ? 1.05 : 1.07;
    const torso = [
      { y: 0.505, w: 0.088 * hp, f: 0.056 * hp, b: 0.066 * hp, n: 2.3 }, { y: 0.545, w: 0.091 * hp, f: 0.057 * hp, b: 0.064 * hp, n: 2.3 }, { y: 0.60, w: 0.077 * wa, f: 0.054 * wa, b: 0.048 * wa, n: 2.3 },
      { y: 0.655, w: 0.083 * (wa + c) / 2, f: 0.060 * (wa + c) / 2, b: 0.052 * c, n: 2.4 }, { y: 0.715, w: 0.095 * c, f: 0.068 * c, b: 0.057 * c, n: 2.6 }, { y: 0.765, w: 0.099 * c * (0.5 + 0.5 * s), f: 0.065 * c, b: 0.060 * c, n: 2.6 },
      { y: 0.802, w: 0.0925 * s, f: 0.051 * c, b: 0.056 * c, n: 2.3 }, { y: 0.826, w: 0.070 * s, f: 0.040, b: 0.047, n: 2.1 }, { y: 0.846, w: 0.046 * s, f: 0.033, b: 0.040 }, { y: 0.862, w: 0.036 * b.neck, f: 0.030 * b.neck, b: 0.036 * b.neck }];
    if (o.torso) o.torso(torso); // reshape the body under the shirt: shoulder pads, a big belly, armour
    const tuck = top.tuck == null ? top.kind === 'tank' || bot.kind === 'shorts' : top.tuck, hem = (i) => cl * (tuck ? 1 : i === 0 ? 1.24 : i === 1 ? 1.17 : i === 2 ? 1.09 : 1);
    const wide = torso.map((r, i) => Object.assign({}, r, { w: r.w * hem(i), f: r.f * hem(i), b: r.b * hem(i) })); if (!tuck) wide[0].y = 0.487;
    const wTorso = (x, y) => {
      if (y < J.hip + 0.035) return [BI.hips, 1];
      if (y < J.waist + 0.025) { const t = smooth(J.hip + 0.035, J.waist + 0.025, y); return [BI.hips, 1 - t, BI.spine, t]; }
      if (y < J.chest + 0.03) { const t = smooth(J.waist + 0.025, J.chest + 0.03, y); return [BI.spine, 1 - t, BI.chest, t]; }
      if (y > 0.838) { const t = smooth(0.838, 0.872, y); return [BI.chest, 1 - t, BI.neck, t]; }
      const a = Math.abs(x), t = 0.28 * smooth(0.075 * s, 0.1 * s, a) * smooth(0.75, 0.8, y);
      return t > 0 ? [BI.chest, 1 - t, x > 0 ? BI.shL : BI.shR, t] : [BI.chest, 1];
    };
    const shirt = MK.loft(wide, { seg, sub, cap: ['flat', 'none'], uv: uvOn ? [0, 0.5, 1, 1] : null });
    add(MK.paint(shirt, uvOn ? '#ffffff' : top.paint || top.c, { r: 0.82 }), wTorso);
    // neck
    const nk = b.neck;
    add(MK.paint(MK.loft([{ y: 0.835, w: 0.034 * nk, f: 0.028 * nk, b: 0.034 * nk }, { y: 0.862, z: 0.001, w: 0.0305 * nk, f: 0.029 * nk, b: 0.031 * nk }, { y: J.head - 0.036, z: 0.004, w: 0.0285 * nk, f: 0.028 * nk, b: 0.031 * nk }, { y: J.head - 0.012, z: 0.002, w: 0.028 * nk, f: 0.02 * nk, b: 0.03 * nk }], { seg: aseg, sub, cap: 'none' }), skin, { r: 0.6 }),
      (x, y) => { const t = smooth(0.846, J.headJ + 0.008, y); return t < 0.5 ? [BI.chest, 1 - 2 * t, BI.neck, 2 * t] : [BI.neck, 2 - 2 * t, BI.head, 2 * t - 1]; });
    if (top.trim) {
      add(MK.paint(MK.band([wide[8], wide[9]], 0.35, 1, 0.0032, { seg: Math.max(seg, 12) }), top.trim, { r: 0.8 }), wTorso);
    }
    // --- arms ---
    const am = b.arm;
    for (const [sg, sh, el, ha, i] of [[1, 'shL', 'elL', 'haL', 0], [-1, 'shR', 'elR', 'haR', 1]]) {
      const X = sg * J.shX, Y = J.sh, ll = (J.sh - J.elbow) / 0.175, fl = (J.elbow - J.wrist) / 0.149, long = top.kind === 'long', sv = o.sleeve && o.sleeve[i];
      const ar = [
        { y: Y + 0.024, x: X - sg * 0.017, w: 0.015 * am, f: 0.020 * am }, { y: Y + 0.012, x: X - sg * 0.007, w: 0.0265 * am, f: 0.0305 * am }, { y: Y - 0.008, x: X - sg * 0.001, w: 0.0335 * am, f: 0.0365 * am }, { y: Y - 0.035 * ll, x: X + sg * 0.001, w: 0.0335 * am, f: 0.0355 * am }, { y: Y - 0.085 * ll, x: X, w: 0.0285 * am, f: 0.0315 * am, b: 0.031 * am },
        { y: Y - 0.125 * ll, x: X, w: 0.0268 * am, f: 0.0295 * am, b: 0.029 * am }, { y: J.elbow + 0.012, x: X, w: 0.0232 * am, f: 0.024 * am, b: 0.0255 * am }, { y: J.elbow - 0.010, x: X, w: 0.0235 * am, f: 0.0238 * am, b: 0.0245 * am }, { y: J.elbow - 0.040 * fl, x: X, w: 0.0248 * am, f: 0.0262 * am, b: 0.0232 * am },
        { y: J.elbow - 0.092 * fl, x: X, w: 0.0195 * am, f: 0.0212 * am, b: 0.0195 * am }, { y: J.wrist + 0.006, x: X, w: 0.0142 * am, f: 0.0178 * am }, { y: J.wrist - 0.008, x: X, w: 0.0128 * am, f: 0.0172 * am }];
      const wArm = (x, y) => { // (the rows above the elbow turn with the shoulder)
        if (y > J.elbow + 0.02) return [BI[sh], 1];
        if (y > J.elbow - 0.02) { const t = smooth(J.elbow + 0.02, J.elbow - 0.02, y); return [BI[sh], 1 - t, BI[el], t]; }
        const t = smooth(J.wrist + 0.012, J.wrist - 0.01, y); return [BI[el], 1 - t, BI[ha], t];
      };
      const armCol = long ? top.sleeve || top.c : skin, fat = long ? 1.13 : 1, arL = ar.map((r) => Object.assign({}, r, { w: r.w * fat, f: r.f * fat, b: (r.b || r.f) * fat }));
      add(MK.paint(MK.loft(arL, { seg: aseg, sub }), sv ? (x, y) => (y < Y - 0.075 ? sv : armCol) : armCol, { r: long ? 0.82 : 0.56 }), wArm);
      if (top.kind === 'tee') {
        const sl = [{ y: Y + 0.030, x: X - sg * 0.019, w: 0.017 * am, f: 0.022 * am }, { y: Y + 0.014, x: X - sg * 0.007, w: 0.031 * am, f: 0.035 * am }, { y: Y - 0.010, x: X + sg * 0.001, w: 0.0385 * am, f: 0.0415 * am }, { y: Y - 0.05, x: X + sg * 0.004, w: 0.041 * am, f: 0.044 * am }, { y: Y - (top.slen || 0.088), x: X + sg * 0.005, w: 0.0405 * am, f: 0.0445 * am }];
        add(MK.paint(MK.loft(sl, { seg: aseg, sub, cap: ['round', 'flat'] }), top.sleeve || top.c, { r: 0.82 }), sh);
        if (top.cuff) add(MK.paint(MK.band([sl[3], sl[4]], 0.55, 1.0, 0.0016, { seg: aseg }), top.cuff, { r: 0.8 }), sh);
      } else if (long && top.cuff) add(MK.paint(MK.band([arL[9], arL[10]], 0.72, 1, 0.002, { seg: aseg }), top.cuff, { r: 0.8 }), el);
      if (o.bands && o.bands[i]) add(MK.paint(MK.band([ar[9], ar[10]], 0.5, 0.92, 0.0028, { seg: aseg }), o.bands[i], { r: 0.9 }), el);
      // hand: palm towards the body, thumb forward, fingers a little curled
      const hk = b.hand, hc = o.gloves || skin, hr = o.gloves ? 0.7 : 0.58, W = J.wrist, hy = (v) => W - v * hk, hands = [];
      hands.push(MK.loft([{ y: hy(-0.004), x: X, w: 0.0122 * am, f: 0.0162 * am }, { y: hy(0.014), x: X, z: 0.001, w: 0.0108 * hk, f: 0.0205 * hk, b: 0.0195 * hk, n: 2.5 }, { y: hy(0.038), x: X - sg * 0.002, z: 0.001, w: 0.0098 * hk, f: 0.0225 * hk, b: 0.0205 * hk, n: 2.7 }, { y: hy(0.050), x: X - sg * 0.004, w: 0.0088 * hk, f: 0.0205 * hk, b: 0.019 * hk, n: 2.6 }], { seg: aseg, sub: Math.min(sub, 2) }));
      if (det === 0) hands.push(MK.loft([{ y: hy(0.044), x: X - sg * 0.004, w: 0.0082 * hk, f: 0.0195 * hk, n: 2.6 }, { y: hy(0.090), x: X - sg * 0.013, w: 0.0064 * hk, f: 0.0155 * hk, n: 2.5 }], { seg: aseg, sub: 1 }));
      else for (let k = 0; k < 4; k++) { const z = (0.0155 - k * 0.0103) * hk, len = [0.040, 0.046, 0.043, 0.034][k]; hands.push(MK.tube([[X - sg * 0.003, hy(0.044), z], [X - sg * 0.006, hy(0.050 + len * 0.45), z * 0.96], [X - sg * 0.014, hy(0.050 + len), z * 0.9]], [0.0056 * hk, 0.0052 * hk, 0.0042 * hk], det > 1 ? 7 : 5, { sub: 2 })); }
      hands.push(MK.tube([[X - sg * 0.001, hy(0.012), 0.015 * hk], [X - sg * 0.006, hy(0.030), 0.0285 * hk], [X - sg * 0.010, hy(0.050), 0.0315 * hk]], [0.0072 * hk, 0.0064 * hk, 0.0046 * hk], det > 1 ? 7 : 5, { sub: 2 }));
      for (const g of hands) add(MK.paint(g, hc, { r: hr }), ha);
      // --- legs ---
      const lg = b.leg, lx = sg * J.hipX, th = i ? 'thR' : 'thL', kn = i ? 'knR' : 'knL', ft = i ? 'ftR' : 'ftL', tl = (J.hip - J.knee) / 0.242, sl = (J.knee - J.ankle) / 0.238, ls = o.legs && o.legs[i];
      const leg = [
        { y: J.hip + 0.018, x: lx, w: 0.044 * lg, f: 0.048 * lg, b: 0.054 * lg }, { y: J.hip - 0.030 * tl, x: lx + sg * 0.003, w: 0.0505 * lg, f: 0.053 * lg, b: 0.057 * lg }, { y: J.hip - 0.10 * tl, x: lx + sg * 0.003, w: 0.0465 * lg, f: 0.051 * lg, b: 0.048 * lg }, { y: J.hip - 0.18 * tl, x: lx, w: 0.0385 * lg, f: 0.043 * lg, b: 0.038 * lg },
        { y: J.knee + 0.012, x: lx, w: 0.0335 * lg, f: 0.0375 * lg, b: 0.032 * lg }, { y: J.knee - 0.022, x: lx, w: 0.0305 * lg, f: 0.0335 * lg, b: 0.0315 * lg }, { y: J.knee - 0.072 * sl, x: lx + sg * 0.001, w: 0.0335 * lg, f: 0.0285 * lg, b: 0.0425 * lg }, { y: J.knee - 0.125 * sl, x: lx, w: 0.0285 * lg, f: 0.0250 * lg, b: 0.0345 * lg },
        { y: J.ankle + 0.045, x: lx, w: 0.0200 * lg, f: 0.0205 * lg, b: 0.0225 * lg }, { y: J.ankle + 0.005, x: lx, w: 0.0195 * lg, f: 0.0215 * lg, b: 0.0235 * lg }];
      const wLeg = (x, y) => {
        if (y > J.hip - 0.055) { const t = smooth(J.hip + 0.03, J.hip - 0.055, y); return [BI.hips, 1 - t, BI[th], t]; }
        if (y > J.knee + 0.024) return [BI[th], 1];
        if (y > J.knee - 0.024) { const t = smooth(J.knee + 0.024, J.knee - 0.024, y); return [BI[th], 1 - t, BI[kn], t]; }
        const t = 0.6 * smooth(J.ankle + 0.03, J.ankle, y); return [BI[kn], 1 - t, BI[ft], t];
      };
      const pants = bot.kind === 'pants', tight = bot.kind === 'tights', k = pants ? 1.17 : tight ? 1.03 : 1, sock = o.socks, sockY = sock ? J.ankle + (J.knee - J.ankle) * (sock.h == null ? 0.35 : sock.h) : -1;
      const lr = leg.map((r, q) => { const e = pants && q >= 4 ? 1 + 0.10 * (q - 3) : 1; const kk = pants && q < 2 ? 1.05 : k; return Object.assign({}, r, { w: r.w * kk * e, f: r.f * kk * e, b: r.b * kk * (pants && q >= 6 ? 1.02 : e) }); });
      const legCol = pants || tight ? bot.c : skin;
      add(MK.paint(MK.loft(lr, { seg: aseg, sub, cap: ['round', pants ? 'flat' : 'round'] }), ls ? (x, y) => (y < sockY ? sock.c : y < J.hip - 0.11 ? ls : legCol) : legCol, { r: pants || tight ? 0.85 : 0.56 }), wLeg);
      if (sock && !pants) { const f0 = leg.filter((r) => r.y < sockY - 0.01), at = f0[0] || leg[8], sr = [{ y: sockY, x: lx, w: at.w * 1.0, f: at.f, b: at.b }].concat(f0).map((r) => Object.assign({}, r, { w: r.w + 0.0022, f: r.f + 0.0022, b: r.b + 0.0022 })); if (sr.length > 1) { add(MK.paint(MK.loft(sr, { seg: aseg, sub, cap: 'none' }), sock.c, { r: 0.92 }), wLeg); if (sock.trim) add(MK.paint(MK.band([sr[0], sr[1]], 0.08, 0.3, 0.0012, { seg: aseg }), sock.trim, { r: 0.9 }), wLeg); } }
      if (bot.kind === 'shorts') {
        const len = bot.len || 0.175, fl = bot.flare || 1, un = tuck ? 1 : 0.86, sr = [{ y: J.hip + 0.03 * un, x: lx * 0.92, w: 0.049 * hp * un, f: 0.055 * hp * un, b: 0.062 * hp * un, n: 2.2 }, { y: J.hip - (tuck ? 0.035 : 0.05), x: lx * 1.03, w: 0.0565 * lg, f: 0.062 * lg * (tuck ? 1 : 0.95), b: 0.066 * lg * (tuck ? 1 : 0.95), n: 2.2 }, { y: J.hip - len * 0.6, x: lx * 1.08, w: 0.0585 * lg * fl, f: 0.064 * lg * fl, b: 0.0625 * lg * fl, n: 2.2 }, { y: J.hip - len, x: lx * 1.1, w: 0.0605 * lg * fl, f: 0.067 * lg * fl, b: 0.063 * lg * fl, n: 2.2 }];
        add(MK.paint(MK.loft(sr, { seg: Math.max(aseg, 8), sub, cap: ['round', 'flat'], uv: uvOn ? [i ? 0.5 : 0, 0.36, i ? 1 : 0.5, 0.08] : null }), uvOn ? '#ffffff' : bot.c, { r: 0.85 }), (x, y) => { const t = smooth(J.hip + 0.03, J.hip - 0.06, y); return [BI.hips, 1 - t, BI[th], t]; });
        if (bot.trim) add(MK.paint(MK.band([sr[2], sr[3]], 0.72, 0.97, 0.0014, { seg: Math.max(aseg, 8) }), bot.trim, { r: 0.85 }), th);
      }
      // --- shoes --- sole, upper, tongue, a side flash
      const fk = b.foot, zb = -0.036 * fk, zf = 0.112 * fk, so = shoes.soleH || 0.012, sx = sg * 0.004;
      const sole = [{ z: zb, x: lx, y: so * 0.5 + 0.001, w: 0.017 * fk, f: so * 0.5, n: 3 }, { z: zb + 0.016, x: lx, y: so * 0.5, w: 0.0215 * fk, f: so * 0.5, n: 4 }, { z: 0.03, x: lx, y: so * 0.5, w: 0.0205 * fk, f: so * 0.5, n: 4 }, { z: 0.07 * fk, x: lx + sx, y: so * 0.5, w: 0.0265 * fk, f: so * 0.5, n: 4 }, { z: zf - 0.012, x: lx + sx, y: so * 0.55, w: 0.0215 * fk, f: so * 0.5, n: 3.4 }, { z: zf, x: lx, y: so * 0.8, w: 0.010 * fk, f: so * 0.42, n: 3 }];
      add(MK.paint(MK.loft(sole, { axis: 'z', seg: Math.max(aseg, 8), sub: det > 1 ? 2 : 1 }), shoes.sole || '#ffffff', { r: 0.7 }), ft);
      const hi = shoes.high || 0.5, u = [{ z: zb + 0.003, x: lx, y: 0.022, w: 0.0145 * fk, f: 0.020 + 0.018 * hi, b: 0.013, n: 2.6 }, { z: zb + 0.016, x: lx, y: 0.022, w: 0.0205 * fk, f: 0.030 + 0.022 * hi, b: 0.014, n: 2.6 }, { z: 0.012, x: lx, y: 0.022, w: 0.0205 * fk, f: 0.030 + 0.020 * hi, b: 0.014, n: 2.5 }, { z: 0.034, x: lx, y: 0.020, w: 0.0205 * fk, f: 0.026, b: 0.012, n: 2.3 }, { z: 0.062 * fk, x: lx + sx, y: 0.018, w: 0.0240 * fk, f: 0.0165, b: 0.010, n: 2.4 }, { z: zf - 0.016, x: lx + sx, y: 0.017, w: 0.0195 * fk, f: 0.011, b: 0.008, n: 2.4 }, { z: zf - 0.003, x: lx, y: 0.0155, w: 0.0085 * fk, f: 0.0055, b: 0.004, n: 2.4 }];
      add(MK.paint(MK.loft(u, { axis: 'z', seg: Math.max(aseg, 8), sub }), shoes.c, { r: 0.55 }), ft);
      if (det > 1) {
        for (let q = 0; q < 3; q++) add(MK.paint(MK.at(MK.box(0.026 * fk, 0.0028, 0.0044, 0.0012), lx + sx * 0.5, 0.0415 - q * 0.0052, 0.040 + q * 0.0095, 0.55), shoes.lace || '#ffffff', { r: 0.8 }), ft);
        if (shoes.trim) for (const e of [-1, 1]) add(MK.paint(MK.at(MK.box(0.0028, 0.0085, 0.042 * fk, 0.0013), lx + e * 0.0202 * fk, 0.0275, 0.012, 0.22, e * -0.03, 0), shoes.trim, { r: 0.5 }), ft);
      }
    }
    // pelvis: what the shirt hem sits on
    const pc = bot.c, pk = tuck ? (bot.kind === 'shorts' ? 1.10 : 1.09) : 1.02;
    add(MK.paint(MK.loft([{ y: 0.478, w: 0.040, f: 0.030, b: 0.036 }, { y: 0.497, w: 0.079 * hp, f: 0.049 * hp, b: 0.060 * hp, n: 2.2 }, { y: 0.525, w: 0.0905 * hp, f: 0.056 * hp, b: 0.0665 * hp, n: 2.3 }, { y: 0.560, w: 0.088 * hp, f: 0.056 * hp, b: 0.060 * hp, n: 2.3 }, { y: 0.592, w: 0.0815 * wa, f: 0.0555 * wa, b: 0.0515 * wa, n: 2.3 }].map((r) => Object.assign(r, { w: r.w * pk, f: r.f * pk, b: r.b * pk })), { seg, sub: Math.min(sub, 2) }), uvOn && bot.kind === 'shorts' ? bot.c : pc, { r: 0.85 }), (x, y) => { const t = 0.7 * smooth(0.55, 0.6, y); return [BI.hips, 1 - t, BI.spine, t]; });
    if (bot.belt && tuck) add(MK.paint(MK.band([{ y: 0.560, w: 0.088 * hp * pk, f: 0.056 * hp * pk, b: 0.060 * hp * pk, n: 2.3 }, { y: 0.592, w: 0.0815 * wa * pk, f: 0.0555 * wa * pk, b: 0.0515 * wa * pk, n: 2.3 }], 0.45, 1, 0.0022, { seg }), bot.belt, { r: 0.6 }), (x, y) => { const t = 0.7 * smooth(0.55, 0.6, y); return [BI.hips, 1 - t, BI.spine, t]; });
    L.push(...headParts(o, J, 1, det));
    // soft shading where parts meet, worked out standing still: under the arms, chin and shorts, between the legs
    const balls = [[0, 0.70, 0, 0.055], [0, 0.545, 0, 0.055], [0, J.head - 0.01, 0.01, 0.036], [J.shX, J.sh - 0.05, 0, 0.026], [-J.shX, J.sh - 0.05, 0, 0.026], [J.hipX, 0.42, 0, 0.036], [-J.hipX, 0.42, 0, 0.036]];
    for (const g of L) MK.shade(g, balls, 0.85);
    for (const g of L) g.scale(H, H, H);
    if (o.extra) o.extra((g, bone) => { add(g, bone); }, Object.keys(J).reduce((q, n) => { q[n] = n === 'headK' ? J[n] : J[n] * H; return q; }, {}));
    const G = MK.join(L);
    // --- skeleton ---
    const g = new T.Group(), root = new T.Group(), B = {}; g.add(root);
    const at = { hips: [0, J.hip, 0], spine: [0, J.waist, -0.004], chest: [0, J.chest, -0.006], neck: [0, J.neck, 0], head: [0, J.headJ, 0], shL: [J.shX, J.sh, 0], elL: [J.shX, J.elbow, 0], haL: [J.shX, J.wrist, 0], shR: [-J.shX, J.sh, 0], elR: [-J.shX, J.elbow, 0], haR: [-J.shX, J.wrist, 0], thL: [J.hipX, J.hip, 0], knL: [J.hipX, J.knee, 0], ftL: [J.hipX, J.ankle, 0], thR: [-J.hipX, J.hip, 0], knR: [-J.hipX, J.knee, 0], ftR: [-J.hipX, J.ankle, 0] };
    const up = { spine: 'hips', chest: 'spine', neck: 'chest', head: 'neck', shL: 'chest', elL: 'shL', haL: 'elL', shR: 'chest', elR: 'shR', haR: 'elR', thL: 'hips', knL: 'thL', ftL: 'knL', thR: 'hips', knR: 'thR', ftR: 'knR' };
    const bones = BN.map((n) => { const q = new T.Bone(); q.name = n; B[n] = q; const a = at[n], p = up[n] ? at[up[n]] : [0, 0, 0]; q.position.set((a[0] - p[0]) * H, (a[1] - p[1]) * H, (a[2] - p[2]) * H); (up[n] ? B[up[n]] : root).add(q); return q; });
    const mat = o.mat || MK.mat({ skin: true, map: o.map, low: o.low, rim: o.rim, rimColor: o.rimColor }), mesh = new T.SkinnedMesh(G, mat);
    g.add(mesh); g.updateMatrixWorld(true); mesh.bind(new T.Skeleton(bones), new T.Matrix4());
    const sphere = new T.Sphere(new T.Vector3(0, H * 0.5, 0), H * 0.95); G.boundingSphere = sphere; mesh.boundingSphere = sphere; // big enough for any pose, so a dive never blinks out
    const rig = { g, root, B, mesh, H, J, hipY: J.hip * H, thigh: (J.hip - J.knee) * H, shin: (J.knee - J.ankle) * H, cur: {}, tris: G.index.count / 3 };
    rig.hand = (left) => { const h = left ? B.haL : B.haR; if (!h.grip) { h.grip = new T.Object3D(); h.grip.position.set(0, -0.045 * H, 0.012 * H); h.add(h.grip); } return h.grip; };
    rig.dispose = () => { G.dispose(); if (!o.mat) mat.dispose(); if (mesh.skeleton.dispose) mesh.skeleton.dispose(); };
    return rig;
  };
  /*
   * MK.kit(size, draw): the picture for a person's `map`. draw(g, W, H, area) paints a canvas where
   *   area.shirt  = the shirt all the way round: its left half is the back (middle at a quarter), its right half the front
   *   area.legs   = the two short legs, left leg in the left half; the outside of the leg is at the outer edges
   * each { x, y, w, h } in pixels, top of the clothes at the top. The strip along the bottom stays white (everything
   * else on the person samples it), so don't paint over it.
   */
  MK.kit = function (size, draw, aniso) {
    const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d');
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, size, size);
    draw(g, size, size, { shirt: { x: 0, y: 0, w: size, h: size * 0.5 }, legs: { x: 0, y: size * 0.6, w: size, h: size * 0.34 } });
    g.fillStyle = '#ffffff'; g.fillRect(0, size * 0.955, size, size);
    const t = new T.CanvasTexture(c); if (MK.linear) t.encoding = T.sRGBEncoding; t.anisotropy = aniso || 4; return t;
  };

  // ---------- movement ----------
  // A pose is a plain object of angles in radians (anything left out is 0). Bend forward = +, except limbs: a thigh, arm or
  // elbow angle of + swings it FORWARD, a knee angle of + bends it. l / r = the character's own left / right.
  //   up (metres), hx hy hz (hips: lean, turn, tilt), sx sy sz (spine), cx cy cz (chest), nx ny nz (head)
  //   la lo lt / ra ro rt (arm: forward, out to the side, twist), le / re (elbow), lw / rw (wrist)
  //   ll lz ly / rl rz ry (leg: forward, out to the side, turn), lk / rk (knee), lf / rf (foot: toes up)
  const CH = {
    hx: ['hips', 'x', 1], hy: ['hips', 'y', 1], hz: ['hips', 'z', 1], sx: ['spine', 'x', 1], sy: ['spine', 'y', 1], sz: ['spine', 'z', 1], cx: ['chest', 'x', 1], cy: ['chest', 'y', 1], cz: ['chest', 'z', 1], nx: ['head', 'x', 1], ny: ['head', 'y', 1], nz: ['head', 'z', 1],
    la: ['shL', 'x', -1], lo: ['shL', 'z', 1], lt: ['shL', 'y', 1], le: ['elL', 'x', -1], lw: ['haL', 'x', -1], ra: ['shR', 'x', -1], ro: ['shR', 'z', -1], rt: ['shR', 'y', -1], re: ['elR', 'x', -1], rw: ['haR', 'x', -1],
    ll: ['thL', 'x', -1], lz: ['thL', 'z', 1], ly: ['thL', 'y', 1], lk: ['knL', 'x', 1], lf: ['ftL', 'x', -1], rl: ['thR', 'x', -1], rz: ['thR', 'z', -1], ry: ['thR', 'y', -1], rk: ['knR', 'x', 1], rf: ['ftR', 'x', -1]
  };
  const CK = Object.keys(CH);
  // Ease the rig toward pose P (k: 0..1 this frame; leave it out to snap). Then the hips are set so the lower foot is on
  // the ground (P.float skips that), which is what keeps a runner from skating or sinking.
  MK.pose = function (rig, P, k) {
    const C = rig.cur, B = rig.B; if (k == null) k = 1;
    for (let i = 0; i < CK.length; i++) { const n = CK[i], c = CH[n], v = lerp(C[n] || 0, P[n] || 0, k); C[n] = v; B[c[0]].rotation[c[1]] = v * c[2]; }
    C.up = lerp(C.up || 0, P.up || 0, k); C.float = lerp(C.float || 0, P.float ? 1 : 0, k);
    const foot = (a, kn, z, f) => { const t = a - 0, s = t - kn; return (Math.cos(t) * rig.thigh + Math.cos(s) * rig.shin) * Math.cos(z) + Math.max(0, Math.sin(-(s + f + C.hx * -1)) * rig.H * 0.075); };
    const hx = -C.hx, low = Math.max(foot(C.ll + hx, C.lk, C.lz, C.lf), foot(C.rl + hx, C.rk, C.rz, C.rf)), rest = rig.thigh + rig.shin;
    B.hips.position.y = rig.hipY + (low - rest) * (1 - C.float) + C.up;
  };
  const RUN = { t: [34, 16, -8, -25, -10, 26, 52, 48], k: [18, 38, 32, 18, 66, 108, 86, 36], f: [6, 14, 16, -24, -22, 0, 6, 8] };
  const WALK = { t: [25, 15, 1, -13, -18, 2, 22, 28], k: [4, 15, 9, 7, 36, 60, 38, 8], f: [2, -3, 5, 9, -18, -6, 2, 6] };
  function cyc(a, p) { p = ((p / TAU) % 1 + 1) % 1 * 8; const i = Math.floor(p), u = p - i, p0 = a[(i + 7) % 8], p1 = a[i % 8], p2 = a[(i + 1) % 8], p3 = a[(i + 2) % 8]; return 0.5 * (2 * p1 + (p2 - p0) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (3 * p1 - p0 - 3 * p2 + p3) * u * u * u) * PI / 180; }
  MK.STRIDE = { walk: 1.5, run: 2.6 }; // metres in a full cycle (two steps) for a 1.8 m person, walking and sprinting
  // phase to add per second at a speed (m/s), so feet match the ground
  MK.cadence = function (speed, H) { const len = lerp(MK.STRIDE.walk, MK.STRIDE.run * 1.35, smooth(1.2, 8, speed)) * (H || 1.8) / 1.8; return speed < 0.15 ? 0 : TAU * speed / len; };
  // write a walk or run into pose P: speed in m/s; back = true runs backwards
  MK.stride = function (P, phase, speed, o) {
    o = o || {}; const run = smooth(1.6, 4.6, speed), amt = smooth(0.1, 1.4, speed) * (o.amt == null ? 1 : o.amt), ph = o.back ? -phase : phase, big = lerp(0.85, 1.08, smooth(4, 8.5, speed));
    const leg = (q) => [lerp(cyc(WALK.t, q), cyc(RUN.t, q) * big, run) * amt, lerp(cyc(WALK.k, q), cyc(RUN.k, q) * big, run) * amt, lerp(cyc(WALK.f, q), cyc(RUN.f, q), run) * amt];
    const l = leg(ph), r = leg(ph + PI), sw = Math.cos(ph), aa = lerp(0.42, 0.95, run) * amt;
    P.ll = l[0]; P.lk = l[1]; P.lf = l[2]; P.rl = r[0]; P.rk = r[1]; P.rf = r[2];
    P.la = -sw * aa + 0.08 * run; P.ra = sw * aa + 0.08 * run; P.le = lerp(0.22, 1.55, run) * (0.4 + 0.6 * amt) - sw * 0.25 * amt; P.re = lerp(0.22, 1.55, run) * (0.4 + 0.6 * amt) + sw * 0.25 * amt;
    P.lo = P.ro = lerp(0.09, 0.16, run); P.hy = -sw * 0.16 * amt * (o.back ? -1 : 1); P.cy = sw * 0.24 * amt; P.sx = lerp(0.02, 0.10, run) * amt * (o.back ? -0.6 : 1); P.cx = lerp(0.0, 0.10, run) * amt * (o.back ? -0.4 : 1); P.nx = -P.sx - P.cx; P.ny = -P.cy - P.hy;
    P.hz = Math.sin(ph) * 0.05 * amt; P.up = run * amt * 0.03 * Math.max(0, Math.sin(ph * 2 + 2.2));
    return P;
  };
  // standing still: breathing and a small weight shift; t in seconds
  MK.idle = function (P, t) { const b = Math.sin(t * 1.7); P.cx = 0.02 + b * 0.012; P.sx = 0.01; P.lo = P.ro = 0.1 + b * 0.012; P.le = P.re = 0.22; P.la = P.ra = 0.03; P.hz = Math.sin(t * 0.6) * 0.02; P.lz = P.rz = 0.045; P.nx = -0.02; P.ny = Math.sin(t * 0.43) * 0.12; return P; };

  // Put a hand on something: bends the shoulder and elbow so the palm is at `to` (a THREE.Vector3 in the world). Call it
  // after MK.pose. w: how much (0..1). out: how far the elbow points away from the body (0.5). Returns the distance missed.
  const _t = new T.Vector3(), _v0 = new T.Vector3(), _a = new T.Vector3(), _b = new T.Vector3(), _d = new T.Vector3(), _m1 = new T.Matrix4(), _m2 = new T.Matrix4(), _iq = new T.Quaternion(), _im = new T.Matrix4();
  function frame(m, a, b) { a.normalize(); b.addScaledVector(a, -a.dot(b)); if (b.lengthSq() < 1e-8) b.set(0.3, 0.1, 1).addScaledVector(a, -a.dot(b)); b.normalize(); _d.crossVectors(a, b); return m.makeBasis(a, b, _d); }
  MK.reach = function (rig, left, to, w, out) {
    const B = rig.B, sh = left ? B.shL : B.shR, el = left ? B.elL : B.elR, sg = left ? 1 : -1, H = rig.H, J = rig.J, l1 = (J.sh - J.elbow) * H, l2 = (J.elbow - J.wrist + 0.045) * H;
    w = w == null ? 1 : w; if (w <= 0.001) return 0;
    B.chest.updateWorldMatrix(true, false); _im.copy(B.chest.matrixWorld); if (_im.invert) _im.invert(); else _im.getInverse(B.chest.matrixWorld);
    _t.copy(to).applyMatrix4(_im).sub(sh.position);
    const far = _t.length(), d = clamp(far, Math.abs(l1 - l2) + 0.02, l1 + l2 - 0.004), e = PI - Math.acos(clamp((l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2), -1, 1));
    _v0.set(0, -l1 - l2 * Math.cos(e), l2 * Math.sin(e));
    frame(_m1, _a.copy(_v0), _b.set(0, -1, 0));
    frame(_m2, _a.copy(_t), _b.set(sg * (out == null ? 0.5 : out), -0.75, -0.45));
    _iq.setFromRotationMatrix(_m2.multiply(_m1.transpose()));
    if (w >= 1) sh.quaternion.copy(_iq); else sh.quaternion.slerp(_iq, w);
    el.rotation.x = lerp(el.rotation.x, -e, Math.min(1, w));
    return Math.max(0, far - l1 - l2);
  };

  // ---------- crowds ----------
  /*
   * MK.crowd(seats, opts) -> { mesh, cheer(0..1), tick(dt) }: hundreds of seated fans in one draw call (about 110 triangles
   * each, 180 with near: true), coloured one by one, who bob in their seats and jump with their arms up as cheer rises. If autores.js has had to
   * drop the resolution a long way, half of them are left out.
   * seats: [{ x, y, z, ry, s }], y = the seat. opts: shirts (colours, repeated ones are more common), stand (they stand),
   * near (rounder, for the front rows), more (material settings, such as color to dim them), rand (a 0..1 function)
   * far: true draws each fan as a little picture on two triangles that turns to the camera: use it for stands more than about
   * 25 m away, where thousands of fans cost less than a hundred modelled ones. Their y is the seat too.
   * people: true (realistic games) makes the pictures photographs of the photo-real people (peoplekit/assets/crowd.webp, 10 people in 5 poses,
   * made by peoplekit/tools/crowd.mjs), near or far, seated or standing; cast: which of the ten (their columns). Until that file is here, or without it, they are the drawn ones.
   */
  const HERE = (document.currentScript && document.currentScript.src || '').replace(/[^/]*$/, '');
  let farTex = null, realTex = null; const waits = [];
  function realFans(then) {
    if (realTex) return then(realTex); if (waits.push(then) > 1) return;
    new T.TextureLoader().load(HERE + 'peoplekit/assets/crowd.webp', (t) => { t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = 4; realTex = t; for (const f of waits.splice(0)) f(t); }, undefined, () => { waits.length = 0; });
  }
  function farCrowd(seats, o) {
    // four pictures of one fan, seen from the front: sitting, leaning, clapping, both arms up. Red marks the shirt, green
    // the skin, blue the hair and legs, each as light as that part should be, so every fan can be coloured one by one.
    if (!farTex) {
      const c = document.createElement('canvas'), W = 64, Hh = 96; c.width = W * 4; c.height = Hh; const g = c.getContext('2d');
      const el = (x, y, rx, ry, col, r) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, rx, ry, r || 0, 0, TAU); g.fill(); };
      const limb = (p, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); p.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.stroke(); };
      for (let k = 0; k < 4; k++) {
        g.save(); g.translate(W * k, 0); const x = 32 + (k === 1 ? 3 : 0), y = 34;
        limb([[24, 80], [23, 92]], 12, '#0000a0'); limb([[40, 80], [41, 92]], 12, '#0000a0');
        g.fillStyle = '#d00000'; g.beginPath(); g.moveTo(x - 15, y + 20); g.quadraticCurveTo(x, y + 9, x + 15, y + 20); g.lineTo(46, 80); g.lineTo(18, 80); g.closePath(); g.fill();
        g.fillStyle = 'rgba(255,0,0,.8)'; g.beginPath(); g.moveTo(x - 13, y + 19); g.quadraticCurveTo(x, y + 9, x + 13, y + 19); g.lineTo(x + 7, y + 34); g.lineTo(x - 9, y + 36); g.closePath(); g.fill();
        const arm = (s) => { const X = (v) => x + s * v; if (k < 2) { limb([[X(15), y + 23], [X(19), y + 38], [X(8), y + 46]], 7, '#b00000'); el(X(6), y + 46, 4, 3.6, '#00d000'); } else if (k === 2) { limb([[X(15), y + 23], [X(18), y + 34], [X(5), y + 26]], 7, '#b80000'); el(X(3), y + 24, 4, 5, '#00e000'); } else { limb([[X(15), y + 22], [X(22), y + 6], [X(19), y - 14]], 7, '#c80000'); el(X(19), y - 20, 4.4, 5, '#00e800'); } };
        arm(1); arm(-1); limb([[x, y + 14], [x, y + 8]], 8, '#00b000'); el(x, y, 8.6, 10.6, '#00e000'); el(x - 2, y + 1, 5, 7, '#00ff00');
        g.fillStyle = '#0000ff'; g.beginPath(); g.ellipse(x, y - 3, 9.4, 9.6, 0, PI * 0.96, PI * 2.04); g.closePath(); g.fill(); g.restore();
      }
      farTex = new T.CanvasTexture(c); farTex.generateMipmaps = true; farTex.minFilter = T.LinearMipmapLinearFilter; farTex.anisotropy = 4;
    }
    const R = o.rand || Math.random, n = seats.length, G = new T.PlaneGeometry(1, 1), uni = { uT: { value: 0 }, uC: { value: 0 }, uReal: { value: 0 }, uUp: { value: o.stand ? 1 : 0 } }, real = !!o.people;
    seats = seats.slice(); for (let i = n - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)), t = seats[i]; seats[i] = seats[j]; seats[j] = t; }
    const shirts = o.shirts || ['#c64b3b', '#3c66c4', '#e2b04c', '#e7dfe9', '#2a9b96', '#4d4456'], skins = ['#8d5a3b', '#c68a62', '#5e3a26', '#e0b08c', '#a86f4a', '#f0c8a4'];
    const sh = new Float32Array(n * 3), sk = new Float32Array(n * 3), who = new Float32Array(n * 2), mat = new T.MeshBasicMaterial(Object.assign({ map: farTex, alphaTest: 0.45 }, o.more));
    mat.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, uni);
      s.vertexShader = 'attribute vec3 aShirt;\nattribute vec3 aSkin;\nattribute vec2 aWho;\nuniform float uT;\nuniform float uC;\nvarying vec3 vShirt;\nvarying vec3 vSkin;\nvarying vec2 vFar;\n' + (real ? 'attribute float aMan;\nuniform float uReal;\nuniform float uUp;\n' : '') + s.vertexShader.replace('#include <begin_vertex>', `
 float ex = clamp(uC * 1.6 - aWho.y * 0.6, 0.0, 1.0), beat = uT * (4.0 + 3.0 * aWho.y) + aWho.x * 6.2832;
 float fr = ex > 0.45 ? 3.0 : ex > 0.12 ? 2.0 + floor(fract(beat * 0.35) + 0.5) : fract(uT * 0.05 + aWho.x) > 0.8 ? 2.0 : floor(aWho.y * 2.0);
 vFar = vec2((uv.x + fr) * 0.25, uv.y); vShirt = aShirt; vSkin = aSkin;
 vec3 mid = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz, toC = cameraPosition - mid; vec2 rt = normalize(vec2(toC.z, -toC.x) + vec2(1e-5, 0.0));
 float px = position.x * (aWho.x > 0.5 ? 0.74 : -0.74);
 vec3 transformed = vec3(rt.x * px, position.y * 1.1 + 0.42 + ex * abs(sin(beat)) * 0.24, rt.y * px);` + (real ? `
 if (uReal > 0.5) { // a photograph: 1.125 m by 2.25 m, from 0.45 m under the seat
  if (uUp > 0.5 && fr < 2.5) fr = 4.0; float side = aWho.x > 0.5 ? 1.0 : -1.0;
  vFar = vec2((aMan + uv.x) * 0.1, (4.0 - fr + uv.y) * 0.1); float sway = 0.018 * sin(uT * 0.9 + aWho.x * 20.0) * step(0.5, uv.y);
  transformed = vec3(rt.x * (position.x * 1.125 * side + sway), position.y * 2.25 + 0.675 - uUp * 0.4 + ex * abs(sin(beat)) * 0.16, rt.y * (position.x * 1.125 * side + sway));
 }` : '')); if (real) s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
 if (uReal > 0.5 && uUp < 0.5) { vec4 fore = projectionMatrix * vec4(mvPosition.xy, mvPosition.z + 0.5, 1.0); gl_Position.z = fore.z / fore.w * gl_Position.w; } // his legs hang in front of the step he sits on`);
      s.fragmentShader = 'varying vec3 vShirt;\nvarying vec3 vSkin;\nvarying vec2 vFar;\n' + (real ? 'uniform float uReal;\n' : '') + s.fragmentShader.replace('#include <map_fragment>', (real ? ' if (uReal > 0.5) { vec4 who = texture2D(map, vFar + vec2(0.0, 0.5)), how = texture2D(map, vFar); diffuseColor.a *= how.g; diffuseColor.rgb *= 0.8 * (who.rgb * who.rgb + mix(vec3(dot(vShirt, vec3(0.3, 0.6, 0.1))), vShirt, 0.9) * how.r * how.r); } else {' : '') + ' vec4 ft = texture2D(map, vFar); diffuseColor.a *= ft.a; diffuseColor.rgb *= (vShirt * ft.r * ft.r + vSkin * ft.g * ft.g + vec3(0.035, 0.03, 0.045) * ft.b) * (0.55 + 0.45 * smoothstep(0.1, 0.75, vFar.y));' + (real ? ' }' : ''));
    };
    mat.customProgramCacheKey = () => (real ? 'mkfar2' : 'mkfar1'); if (real) realFans((t) => { mat.map = t; uni.uReal.value = 1; }); mat.side = T.DoubleSide;
    const mesh = new T.InstancedMesh(G, mat, n), D = new T.Matrix4();
    seats.forEach((p, i) => { const k = (p.s || 1) * (0.92 + R() * 0.16), b = 0.7 + R() * 0.45; D.makeScale(k, k, k); D.setPosition(p.x, p.y, p.z); mesh.setMatrixAt(i, D); const a = MK.rgb(shirts[Math.floor(R() * shirts.length)]), c = MK.rgb(skins[Math.floor(R() * skins.length)]); for (let j = 0; j < 3; j++) { sh[i * 3 + j] = a[j] * b; sk[i * 3 + j] = c[j]; } who[i * 2] = R(); who[i * 2 + 1] = R(); });
    G.setAttribute('aShirt', new T.InstancedBufferAttribute(sh, 3)); G.setAttribute('aSkin', new T.InstancedBufferAttribute(sk, 3)); G.setAttribute('aWho', new T.InstancedBufferAttribute(who, 2));
    if (real) { const cast = o.cast || [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], m = new Float32Array(n); for (let i = 0; i < n; i++) m[i] = cast[Math.floor(((who[i * 2] * 7.31 + who[i * 2 + 1] * 3.17) % 1) * cast.length)]; G.setAttribute('aMan', new T.InstancedBufferAttribute(m, 1)); }
    mesh.instanceMatrix.needsUpdate = true; mesh.frustumCulled = false;
    return crowdKit(mesh, uni, n, n * 2);
  }
  function crowdKit(mesh, uni, n, tris) {
    let want = 0;
    return { mesh, tris, cheer(k) { want = Math.max(want, k); }, tick(dt) { uni.uT.value += dt; uni.uC.value += (Math.min(1, want) - uni.uC.value) * Math.min(1, dt * 5); want = Math.max(0, want - dt * 0.45); if (window.AutoRes && AutoRes.scale <= 0.7) mesh.count = Math.ceil(n / 2); } };
  }
  MK.crowd = function (seats, o) {
    o = o || {}; if (o.far || o.people) return farCrowd(seats, o);
    const R = o.rand || Math.random, L = [], part = (g, p, arm) => { const n = g.attributes.position.count, a = new Float32Array(n * 2); for (let i = 0; i < n; i++) { a[i * 2] = p; a[i * 2 + 1] = arm; } g.setAttribute('part', new T.BufferAttribute(a, 2)); L.push(g); };
    const near = o.near ? 1 : 0, sg6 = near ? 7 : 5;
    part(MK.loft([{ y: 0.0, w: 0.17, f: 0.12 }].concat(near ? [{ y: 0.30, w: 0.19, f: 0.125 }] : []).concat([{ y: 0.47, w: 0.20, f: 0.105 }, { y: 0.56, w: 0.07, f: 0.06 }]), { seg: sg6, sub: 1, cap: 'none' }), 0, 0);
    part(MK.at(MK.blob(sg6, near ? 5 : 3, (d) => [d[0] * 0.095, d[1] * 0.125, d[2] * 0.105]), 0, 0.69, 0.01), 1, 0); part(MK.at(MK.blob(sg6, near ? 4 : 3, (d) => [d[0] * 0.106, Math.max(d[1], -0.12) * 0.112, d[2] * 0.110]), 0, 0.738, -0.018), 2, 0);
    if (o.stand) part(MK.loft([{ y: 0.05, w: 0.16, f: 0.11 }, { y: -0.85, w: 0.13, f: 0.09 }], { seg: sg6, sub: 1, cap: 'none' }), 3, 0);
    else part(MK.loft([{ z: -0.12, y: 0.05, w: 0.175, f: 0.08, n: 3 }, { z: 0.40, y: 0.05, w: 0.155, f: 0.07, n: 3 }], { axis: 'z', seg: 6, sub: 1, cap: ['none', 'flat'] }), 3, 0);
    for (const sg of [-1, 1]) part(MK.tube([[sg * 0.21, 0.47, 0], [sg * 0.25, 0.24, 0.04], [sg * 0.17, 0.13, 0.24]], [0.058, 0.05, 0.04], near ? 5 : 3, { straight: true }), 0, sg);
    let nv = 0, ni = 0; for (const g of L) { nv += g.attributes.position.count; ni += g.index.count; }
    const G = new T.BufferGeometry(), P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), A = new Float32Array(nv * 2), I = new Uint16Array(ni); let v = 0, q = 0;
    for (const g of L) { P.set(g.attributes.position.array, v * 3); N.set(g.attributes.normal.array, v * 3); A.set(g.attributes.part.array, v * 2); for (let i = 0; i < g.index.count; i++) I[q++] = g.index.array[i] + v; v += g.attributes.position.count; g.dispose(); }
    G.setAttribute('position', new T.BufferAttribute(P, 3)); G.setAttribute('normal', new T.BufferAttribute(N, 3)); G.setAttribute('part', new T.BufferAttribute(A, 2)); G.setIndex(new T.BufferAttribute(I, 1));
    seats = seats.slice(); for (let i = seats.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)), t = seats[i]; seats[i] = seats[j]; seats[j] = t; } // shuffled, so a slow machine can draw half of them and still fill every row
    const n = seats.length, sh = new Float32Array(n * 3), sk = new Float32Array(n * 3), who = new Float32Array(n * 2), shirts = o.shirts || ['#c64b3b', '#3c66c4', '#e2b04c', '#e7dfe9', '#2a9b96', '#4d4456'], skins = ['#8d5a3b', '#c68a62', '#5e3a26', '#e0b08c', '#a86f4a', '#f0c8a4'];
    const uni = { uT: { value: 0 }, uC: { value: 0 } }, mat = new T.MeshLambertMaterial(o.more || {});
    mat.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, uni);
      s.vertexShader = 'attribute vec2 part;\nattribute vec3 aShirt;\nattribute vec3 aSkin;\nattribute vec2 aWho;\nuniform float uT;\nuniform float uC;\nvarying vec3 vFan;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
 vFan = part.x < 0.5 ? aShirt : part.x < 1.5 ? aSkin : part.x < 2.5 ? vec3(0.03, 0.02, 0.015) * (1.0 + 7.0 * aWho.y * aWho.y) : vec3(0.05, 0.055, 0.08);
 float ex = clamp(uC * 1.5 - aWho.y * 0.5, 0.0, 1.0), beat = uT * (5.0 + 3.0 * aWho.y) + aWho.x * 6.2832;
 if (part.y != 0.0) { vec2 c = vec2(part.y * 0.21, 0.47); float up = smoothstep(0.5, 0.05, transformed.y) * ex; vec3 hi = vec3(c.x + part.y * (0.10 + 0.10 * sin(beat)), c.y + (0.47 - transformed.y) * 1.35, 0.05); transformed = mix(transformed, hi + (transformed - vec3(c.x * 1.1, transformed.y, transformed.y > 0.24 ? mix(0.04, 0.0, (transformed.y - 0.24) / 0.23) : mix(0.24, 0.04, clamp((transformed.y - 0.13) / 0.11, 0.0, 1.0)))) * 0.8, up); }
 transformed.y += ex * abs(sin(beat)) * 0.22 + 0.012 * sin(uT * 1.3 + aWho.x * 6.2832);
 transformed.x += 0.02 * sin(uT * 0.8 + aWho.x * 20.0) * step(0.2, transformed.y);`);
      s.fragmentShader = 'varying vec3 vFan;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= vFan;');
    };
    mat.customProgramCacheKey = () => 'mkcrowd1';
    const mesh = new T.InstancedMesh(G, mat, n), D = new T.Object3D();
    seats.forEach((p, i) => {
      D.position.set(p.x, p.y, p.z); D.rotation.set(0, p.ry || 0, 0); D.scale.setScalar((p.s || 1) * (0.92 + R() * 0.16)); D.updateMatrix(); mesh.setMatrixAt(i, D.matrix);
      sh.set(MK.rgb(shirts[Math.floor(R() * shirts.length)]), i * 3); const k = 0.75 + R() * 0.4; for (let j = 0; j < 3; j++) sh[i * 3 + j] *= k; sk.set(MK.rgb(skins[Math.floor(R() * skins.length)]), i * 3); who[i * 2] = R(); who[i * 2 + 1] = R();
    });
    G.setAttribute('aShirt', new T.InstancedBufferAttribute(sh, 3)); G.setAttribute('aSkin', new T.InstancedBufferAttribute(sk, 3)); G.setAttribute('aWho', new T.InstancedBufferAttribute(who, 2));
    mesh.instanceMatrix.needsUpdate = true; mesh.frustumCulled = false;
    return crowdKit(mesh, uni, n, ni / 3 * n);
  };

  window.MK = MK;
})();
