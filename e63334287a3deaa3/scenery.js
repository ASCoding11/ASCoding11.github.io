/*
 * Trees, rocks, hills and mountains made in code, for any 3D game here. Load after modelkit.js; everything hangs on MK.
 * Each call returns one geometry with its colours in the vertices, standing on y = 0, so a page can merge hundreds of
 * them into one mesh (MK.join, or its own merge) and draw a whole forest in a single call. The same seed always gives the
 * same shape. `lite: true` gives a version with about a third of the triangles, for far away.
 *
 *   MK.tree(seed, { h, w, top, trunk, lite })          a round tree: a trunk with a flare and a crown of clumps
 *   MK.pine(seed, { h, w, top, trunk, snow, lite })    a fir: tiers of drooping, uneven branches; snow: 0..1 lies on them
 *   MK.palm(seed, { h, top, trunk, lite })             a leaning trunk and a fan of fronds
 *   MK.bush(seed, { w, h, top, flowers })              a low clump, with dots of blossom if flowers is a colour
 *   MK.rock(seed, { w, h, d, c, cap, capAt, lite })    a boulder or a sea stack with flat broken faces; cap: colour of what lies on top
 *   MK.peak(seed, { w, h, rock, snow, snowAt, lite })  a mountain with ridges and a snow line
 *   MK.hill(seed, { w, h, d, low, top, lite })         a soft mound
 *   MK.block(w, h, d, r)                               a box with truly rounded-off edges (only 44 triangles), one set of points per face
 *   MK.drum(r, h, seg, b)                              a cylinder with its rims rounded off the same way (seg x 8 triangles)
 */
(function () {
  'use strict';
  const MK = window.MK, T = window.THREE, PI = Math.PI, TAU = PI * 2, { clamp, lerp, smooth } = MK;
  // smooth value noise in 3D, the same for the same seed
  function noise(seed) {
    const h = (x, y, z) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 2147483647) + Math.imul(seed + 7, 1274126177); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; }, s = (t) => t * t * (3 - 2 * t);
    return (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), a = s(x - i), b = s(y - j), c = s(z - k), f = (q, w, e) => h(i + q, j + w, k + e);
      return lerp(lerp(lerp(f(0, 0, 0), f(1, 0, 0), a), lerp(f(0, 1, 0), f(1, 1, 0), a), b), lerp(lerp(f(0, 0, 1), f(1, 0, 1), a), lerp(f(0, 1, 1), f(1, 1, 1), a), b), c) * 2 - 1; };
  }
  MK.noise = noise;
  // every triangle its own flat face
  MK.facet = function (g) { const q = g.index ? g.toNonIndexed() : g; q.computeVertexNormals(); const n = q.attributes.position.count, ix = n > 65535 ? new Uint32Array(n) : new Uint16Array(n); for (let i = 0; i < n; i++) ix[i] = i; q.setIndex(new T.BufferAttribute(ix, 1)); return q; };
  // the colour of each flat face, from its middle and the way it points
  function paintFaces(g, fn) {
    const P = g.attributes.position.array, N = g.attributes.normal.array, c = new Float32Array(P.length), s = new Float32Array(P.length);
    for (let i = 0; i < P.length; i += 9) { const q = MK.rgb(fn((P[i] + P[i + 3] + P[i + 6]) / 3, (P[i + 1] + P[i + 4] + P[i + 7]) / 3, (P[i + 2] + P[i + 5] + P[i + 8]) / 3, N[i + 1], N[i], N[i + 2])); for (let k = 0; k < 9; k += 3) { c[i + k] = q[0]; c[i + k + 1] = q[1]; c[i + k + 2] = q[2]; s[i + k] = 0.9; } }
    g.setAttribute('color', new T.BufferAttribute(c, 3)); g.setAttribute('surf', new T.BufferAttribute(s, 3)); return g;
  }
  const sum = (list) => { const g = MK.join(list); return g; };

  MK.tree = function (seed, o) {
    o = Object.assign({ h: 8, w: 6, top: '#4caf63', trunk: '#80583a' }, o); const r = MK.rand(seed), n = noise(seed), L = [], H = o.h, W = o.w, tr = W * 0.075, crown = H * 0.36;
    const lean = (r() - 0.5) * 0.12 * H, bx = (y) => lean * y / H;
    L.push(MK.paint(MK.loft([{ y: -0.1, w: tr * 1.9 }, { y: H * 0.05, w: tr * 1.2 }, { x: bx(H * 0.25), y: H * 0.25, w: tr }, { x: bx(H * 0.6), y: H * 0.6, w: tr * 0.7 }], { seg: o.lite ? 5 : 8, sub: o.lite ? 1 : 2, cap: 'none' }), (x, y) => MK.mix(MK.mix(o.trunk, '#000000', 0.3), o.trunk, smooth(0, H * 0.3, y))));
    if (!o.lite) for (const s of [-1, 1]) L.push(MK.paint(MK.tube([[bx(H * 0.3), H * 0.3, 0], [s * W * 0.14, H * 0.42, W * 0.04], [s * W * 0.24, H * 0.55, W * 0.06]], [tr * 0.55, tr * 0.4, tr * 0.25], 5), o.trunk));
    const dark = MK.mix(o.top, '#12324a', 0.42), lite = MK.mix(o.top, '#f4ff9a', 0.3), clumps = [[0, 0.66, 0, 0.36]], k = o.lite ? 3 : 6;
    for (let i = 0; i < k; i++) { const a = i / k * TAU + r() * 0.8; clumps.push([Math.cos(a) * 0.27, 0.5 + r() * 0.16, Math.sin(a) * 0.27, 0.22 + r() * 0.07]); }
    clumps.push([(r() - 0.5) * 0.16, 0.86, (r() - 0.5) * 0.16, 0.21]);
    for (const [x, y, z, q] of clumps) {
      const cy = H * y, R = q * W;
      L.push(MK.paint(MK.blob(o.lite ? 7 : 11, o.lite ? 5 : 8, (d) => { const b = 1 + 0.2 * n(d[0] * 2.6 + x * 9, d[1] * 2.6 + y * 9, d[2] * 2.6 + z * 9); return [bx(cy) + x * W + d[0] * R * b, cy + d[1] * R * b * 0.88, z * W + d[2] * R * b]; }), (px, py, pz, nx, ny) => MK.mix(MK.mix(dark, o.top, smooth(crown, H * 0.72, py)), lite, 0.75 * smooth(0.1, 1, ny) * smooth(H * 0.5, H, py))));
    }
    return sum(L);
  };

  MK.pine = function (seed, o) {
    o = Object.assign({ h: 10, w: 5, top: '#2f8f50', trunk: '#6f4d34', snow: 0 }, o); const r = MK.rand(seed), H = o.h, W = o.w, L = [], tiers = o.lite ? 3 : 5, seg = o.lite ? 9 : 14;
    L.push(MK.paint(MK.loft([{ y: -0.1, w: W * 0.085 }, { y: H * 0.08, w: W * 0.055 }, { y: H * 0.35, w: W * 0.045 }], { seg: 6, sub: 1, cap: 'none' }), o.trunk));
    const dark = MK.mix(o.top, '#0d2b3a', 0.5), lite = MK.mix(o.top, '#d9f59a', 0.22);
    for (let t = 0; t < tiers; t++) {
      const u = t / tiers, y0 = H * lerp(0.16, 0.74, u), y1 = Math.min(H, y0 + H * lerp(0.36, 0.26, u)), R = W * 0.5 * lerp(1, 0.36, Math.pow(u, 0.9)), pos = [], idx = [], turn = r() * TAU, mid = 0.52;
      pos.push(0, y1, 0);
      for (const [f, drop] of [[mid, 0.44], [1, 1]]) for (let j = 0; j < seg; j++) { const a = j / seg * TAU + turn, w = f === 1 ? (j % 2 ? 0.8 : 1.05) + (r() - 0.5) * 0.14 : 1; pos.push(Math.cos(a) * R * f * w, lerp(y1, y0, drop) - (f === 1 && j % 2 === 0 ? H * 0.018 : 0), Math.sin(a) * R * f * w); }
      const c = pos.length / 3; pos.push(0, y0 + (y1 - y0) * 0.22, 0);
      for (let j = 0; j < seg; j++) { const q = (j + 1) % seg; idx.push(0, 1 + q, 1 + j, 1 + j, 1 + q, 1 + seg + q, 1 + j, 1 + seg + q, 1 + seg + j, c, 1 + seg + j, 1 + seg + q); }
      let g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx); g = MK.facet(g);
      L.push(paintFaces(g, (x, y, z, ny) => { const e = Math.hypot(x, z) / R, base = MK.mix(MK.mix(dark, o.top, smooth(0.1, 0.9, e) * 0.8 + 0.2 * u), lite, 0.55 * smooth(0.4, 1, e)); return ny < -0.05 ? MK.mix(dark, '#000000', 0.25) : MK.mix(base, '#ffffff', o.snow * smooth(0.15, 0.5, ny) * (e < 0.62 || u > 0.7 ? 1 : 0.7)); }));
    }
    return sum(L);
  };

  MK.palm = function (seed, o) {
    o = Object.assign({ h: 8, top: '#43b05c', trunk: '#a57a4c' }, o); const r = MK.rand(seed), H = o.h, L = [], bend = (0.12 + r() * 0.14) * H, tip = [bend, H * 0.94, 0], n = o.lite ? 6 : 9;
    L.push(MK.paint(MK.tube([[0, -0.1, 0], [bend * 0.12, H * 0.32, 0], [bend * 0.5, H * 0.68, 0], tip], [H * 0.04, H * 0.028, H * 0.024, H * 0.022], o.lite ? 5 : 8, { sub: 5 }), (x, y) => MK.mix(o.trunk, '#4d3421', 0.35 * (0.5 + 0.5 * Math.sin(y / H * 90)))));
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU + r() * 0.35, len = H * (0.42 + r() * 0.1), up = 0.45 + r() * 0.35, pos = [], idx = [], S = o.lite ? 5 : 8, ca = Math.cos(a), sa = Math.sin(a);
      for (let k = 0; k <= S; k++) { const u = k / S, d = u * len * (1 - 0.18 * u), y = Math.sin(u * PI * 0.62 + 0.1) * len * 0.34 * up - u * u * len * 0.5, w = len * 0.14 * Math.sin(PI * (0.08 + 0.9 * u)) * (k % 2 ? 0.72 : 1); for (const s of [-1, 0, 1]) pos.push(tip[0] + ca * d - sa * w * s, tip[1] + y - Math.abs(s) * w * 0.45, sa * d + ca * w * s); }
      for (let k = 0; k < S; k++) for (const s of [0, 1]) { const q = k * 3 + s; idx.push(q, q + 1, q + 4, q, q + 4, q + 3, q, q + 4, q + 1, q, q + 3, q + 4); }
      let g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx); g = MK.facet(g);
      L.push(paintFaces(g, (x, y, z, ny) => MK.mix(MK.mix(o.top, '#0f3d2c', 0.35), MK.mix(o.top, '#e9ff9a', 0.25), smooth(-0.6, 0.9, ny))));
    }
    for (let i = 0; i < 3; i++) L.push(MK.paint(MK.at(MK.ball(H * 0.026, H * 0.026, H * 0.026, 6), tip[0] + Math.cos(i * 2.1) * H * 0.04, tip[1] - H * 0.025, Math.sin(i * 2.1) * H * 0.04), '#6b4527'));
    return sum(L);
  };

  MK.bush = function (seed, o) {
    o = Object.assign({ w: 1.6, h: 1, top: '#4caf63' }, o); const r = MK.rand(seed), n = noise(seed), L = [], dark = MK.mix(o.top, '#12324a', 0.42), lite = MK.mix(o.top, '#f4ff9a', 0.28);
    for (let i = 0; i < 4; i++) { const a = i * 1.7 + r(), R = o.w * (i ? 0.26 : 0.34), x = i ? Math.cos(a) * o.w * 0.24 : 0, z = i ? Math.sin(a) * o.w * 0.24 : 0, cy = o.h * (i ? 0.36 : 0.52);
      L.push(MK.paint(MK.blob(o.lite ? 6 : 9, o.lite ? 4 : 6, (d) => { const b = 1 + 0.18 * n(d[0] * 3 + i * 5, d[1] * 3, d[2] * 3); return [x + d[0] * R * b, Math.max(0, cy + d[1] * o.h * 0.5 * b), z + d[2] * R * b]; }), (px, py, pz, nx, ny) => MK.mix(MK.mix(dark, o.top, smooth(0, o.h * 0.6, py)), lite, 0.7 * smooth(0.2, 1, ny))));
      if (o.flowers) for (let k = 0; k < 4; k++) { const b = r() * TAU, e = 0.3 + r() * 0.9; L.push(MK.paint(MK.at(MK.ball(o.w * 0.035, o.w * 0.03, o.w * 0.035, 5), x + Math.cos(b) * Math.cos(e) * R, cy + Math.sin(e) * o.h * 0.5, z + Math.sin(b) * Math.cos(e) * R), o.flowers)); } }
    return sum(L);
  };

  MK.rock = function (seed, o) {
    o = Object.assign({ w: 2, h: 1.6, c: '#8b8f98', capAt: 0.55 }, o); const r = MK.rand(seed), n = noise(seed), d = o.d || o.w, cuts = [];
    for (let i = 0; i < (o.lite ? 8 : 13); i++) { const y = r() * 1.5 - 0.5, a = r() * TAU, l = Math.hypot(1, y); cuts.push([Math.cos(a) / l, y / l, Math.sin(a) / l, 0.66 + r() * 0.24]); }
    let g = MK.blob(o.lite ? 8 : 12, o.lite ? 6 : 9, (q) => {
      let x = q[0], y = q[1], z = q[2]; const e = 1 / Math.pow(Math.pow(Math.abs(x), 3) + Math.pow(Math.abs(y), 3) + Math.pow(Math.abs(z), 3), 1 / 3); x *= e; y *= e; z *= e;
      for (const c of cuts) { const k = x * c[0] + y * c[1] + z * c[2] - c[3]; if (k > 0) { x -= c[0] * k; y -= c[1] * k; z -= c[2] * k; } }
      const b = 1 + 0.09 * n(x * 3, y * 3, z * 3), t = 1 - 0.16 * smooth(-0.6, 1, y); return [x * b * o.w * 0.56 * t, Math.max(-0.1, y * b * 0.52 + 0.48) * o.h, z * b * d * 0.56 * t];
    });
    g = MK.facet(g); const dark = MK.mix(o.c, '#1a1630', 0.4), lite = MK.mix(o.c, '#ffffff', 0.22);
    return paintFaces(g, (x, y, z, ny) => { const v = 0.12 * n(x * 1.7 + 4, y * 1.7, z * 1.7), base = MK.mix(MK.mix(dark, o.c, smooth(0, o.h * 0.5, y)), lite, clamp(0.5 * smooth(0, 1, ny) + v, 0, 1)); return o.cap && ny > o.capAt && y > o.h * 0.45 ? MK.mix(o.cap, MK.mix(o.cap, '#000000', 0.2), clamp(0.5 - v * 4, 0, 1) * 0.6) : base; });
  };

  MK.peak = function (seed, o) {
    o = Object.assign({ w: 100, h: 100, rock: '#8aa5bf', snow: '#f6f9fd', snowAt: 0.58 }, o); const n = noise(seed), r = MK.rand(seed), nu = o.lite ? 12 : 20, nv = o.lite ? 5 : 8, pos = [0, o.h, 0], idx = [], tw = r() * 6, arms = 4 + Math.floor(r() * 3);
    for (let i = 1; i <= nv; i++) for (let j = 0; j < nu; j++) { const u = i / nv, a = (j + (i % 2) * 0.5) / nu * TAU, rid = Math.cos(a * arms + tw + 1.4 * n(Math.cos(a) * 2, u * 2, Math.sin(a) * 2)), R = o.w * u * (1 + 0.16 * rid * smooth(0, 0.6, u) + 0.12 * n(Math.cos(a) * 3, u * 3 + 5, Math.sin(a) * 3)), y = o.h * (Math.pow(1 - u, 1.25) + 0.13 * rid * Math.sin(u * PI) + 0.07 * n(Math.cos(a) * 5, u * 6, Math.sin(a) * 5) * Math.sin(u * PI)); pos.push(Math.cos(a) * R, i === nv ? 0 : y, Math.sin(a) * R); }
    for (let j = 0; j < nu; j++) idx.push(0, 1 + (j + 1) % nu, 1 + j);
    for (let i = 0; i < nv - 1; i++) for (let j = 0; j < nu; j++) { const q = (j + 1) % nu, A = 1 + i * nu, B = A + nu; if (i % 2 === 0) { idx.push(A + j, A + q, B + j, A + q, B + q, B + j); } else { idx.push(A + j, A + q, B + q, A + j, B + q, B + j); } }
    let g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx); g = MK.facet(g);
    const dark = MK.mix(o.rock, '#2b3350', 0.3), lite = MK.mix(o.rock, '#ffffff', 0.18);
    return paintFaces(g, (x, y, z, ny, nx) => { const t = y / o.h, line = o.snowAt + 0.1 * n(x / o.w * 5, 3, z / o.w * 5) - 0.16 * (ny - 0.45); return o.snow && t > line ? MK.mix(o.snow, '#b9cfe6', 0.35 * smooth(0.2, -0.6, nx)) : MK.mix(MK.mix(dark, o.rock, smooth(0, 0.5, t)), lite, 0.8 * smooth(-0.3, 0.8, nx)); });
  };

  MK.hill = function (seed, o) {
    o = Object.assign({ w: 40, h: 10, low: '#4fae6a', top: '#8fd38f' }, o); const n = noise(seed), d = o.d || o.w, nu = o.lite ? 14 : 24, nv = o.lite ? 5 : 8, pos = [0, o.h, 0], idx = [];
    for (let i = 1; i <= nv; i++) for (let j = 0; j < nu; j++) { const u = i / nv, a = j / nu * TAU, k = 1 + 0.16 * n(Math.cos(a) * 1.6, 1, Math.sin(a) * 1.6) * u; pos.push(Math.cos(a) * o.w * 0.5 * u * k, o.h * (0.5 + 0.5 * Math.cos(u * PI)) * (1 + 0.18 * n(Math.cos(a) * u * 2.2, 4, Math.sin(a) * u * 2.2)), Math.sin(a) * d * 0.5 * u * k); }
    for (let j = 0; j < nu; j++) idx.push(0, 1 + (j + 1) % nu, 1 + j);
    for (let i = 0; i < nv - 1; i++) for (let j = 0; j < nu; j++) { const q = (j + 1) % nu, A = 1 + i * nu, B = A + nu; idx.push(A + j, A + q, B + q, A + j, B + q, B + j); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx); g.computeVertexNormals();
    return MK.paint(g, (x, y, z) => MK.mix(o.low, o.top, clamp(smooth(0, o.h, y) + 0.2 * n(x * 0.2, 9, z * 0.2), 0, 1)));
  };

  // A box whose edges and corners are cut off at r and shaded round. The six faces come first (4 points each, in
  // BoxGeometry's order and with its uv, shrunk to where the cut starts), then the edges: points 0-23 are the faces.
  MK.block = function (w, h, d, r) {
    r = Math.min(r == null ? 0.07 : r, 0.24 * Math.min(w, h, d)); const src = new T.BoxGeometry(w, h, d), P = src.attributes.position, N = src.attributes.normal, U = src.attributes.uv, pos = [], nor = [], uv = [], idx = Array.from(src.index.array), S = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    const at = {}, key = (f, s) => f + ':' + s.join(); // where each face keeps each corner of the box
    for (let i = 0; i < 24; i++) {
      const f = i >> 2, a = f >> 1, p = [P.getX(i), P.getY(i), P.getZ(i)], s = p.map((v) => v > 0 ? 1 : -1); for (let k = 0; k < 3; k++) if (k !== a) p[k] -= s[k] * r;
      pos.push(...p); nor.push(N.getX(i), N.getY(i), N.getZ(i)); uv.push(lerp(r / S[f][0], 1 - r / S[f][0], U.getX(i)), lerp(r / S[f][1], 1 - r / S[f][1], U.getY(i))); at[key(f, s)] = i;
    }
    const copy = (i, from) => { pos.push(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]); nor.push(nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]); uv.push(uv[(from == null ? i : from) * 2], uv[(from == null ? i : from) * 2 + 1]); return pos.length / 3 - 1; };
    const face = (a, s) => a * 2 + (s > 0 ? 0 : 1), tri = (a, b, c) => { const v = (i) => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]], A = v(a), B = v(b), C = v(c), x = (B[1] - A[1]) * (C[2] - A[2]) - (B[2] - A[2]) * (C[1] - A[1]), y = (B[2] - A[2]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[2] - A[2]), z = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]); if (x * A[0] + y * A[1] + z * A[2] >= 0) idx.push(a, b, c); else idx.push(a, c, b); };
    for (let a = 0; a < 3; a++) { const b = (a + 1) % 3, c = (a + 2) % 3; for (const sa of [-1, 1]) for (const sb of [-1, 1]) { const q = [-1, 1].map((sc) => { const s = []; s[a] = sa; s[b] = sb; s[c] = sc; const i = at[key(face(a, sa), s)]; return [copy(i), copy(at[key(face(b, sb), s)], i)]; }); tri(q[0][0], q[1][0], q[1][1]); tri(q[0][0], q[1][1], q[0][1]); } }
    for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) { const s = [x, y, z], i = at[key(face(0, x), s)]; tri(copy(i), copy(at[key(face(1, y), s)], i), copy(at[key(face(2, z), s)], i)); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(nor), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv), 2)); g.setIndex(idx); g.userData.r = r; return g;
  };

  // A cylinder with both rims cut off at b and shaded round. Its own faces (caps, then the side) come first, with
  // CylinderGeometry's kind of uv; the points of the cut rims start at userData.rim.
  MK.drum = function (r, h, seg, b) {
    b = Math.min(b == null ? 0.07 : b, 0.24 * Math.min(r * 2, h)); const pos = [], nor = [], uv = [], idx = [], y = h / 2;
    const put = (a, q, py, n, u, v) => { pos.push(Math.cos(a) * q, py, Math.sin(a) * q); nor.push(...n); uv.push(u, v); return pos.length / 3 - 1; }, ang = (j) => j / seg * TAU;
    for (const s of [1, -1]) {
      const c = put(0, 0, y * s, [0, s, 0], 0.5, 0.5); for (let j = 0; j <= seg; j++) { const a = ang(j), k = 1 - b / r; put(a, r - b, y * s, [0, s, 0], 0.5 + Math.cos(a) * 0.5 * k, 0.5 + Math.sin(a) * 0.5 * k); }
      for (let j = 0; j < seg; j++) s > 0 ? idx.push(c, c + 2 + j, c + 1 + j) : idx.push(c, c + 1 + j, c + 2 + j);
    }
    const band = (y0, q0, n0, y1, q1, n1) => { // from the lower ring to the upper one
      const o = pos.length / 3; for (let j = 0; j <= seg; j++) { const a = ang(j), c = Math.cos(a), s = Math.sin(a); put(a, q0, y0, [c * n0[0], n0[1], s * n0[0]], j / seg, (y0 + y) / h); put(a, q1, y1, [c * n1[0], n1[1], s * n1[0]], j / seg, (y1 + y) / h); }
      for (let j = 0; j < seg; j++) { const i = o + j * 2; idx.push(i, i + 1, i + 3, i, i + 3, i + 2); }
    };
    band(b - y, r, [1, 0], y - b, r, [1, 0]); const rim = pos.length / 3; band(y - b, r, [1, 0], y, r - b, [0, 1]); band(-y, r - b, [0, -1], b - y, r, [1, 0]);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(nor), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv), 2)); g.setIndex(idx); g.userData.r = b; g.userData.rim = rim; return g;
  };
})();
