/*
 * MotionFigure: bodies for MotionKit to move, in three.js. Load after three.min.js and motionkit.js.
 *
 *   var fig = await MotionFigure.body('dummy')                       // the standard grey test dummy, or any other body by name
 *   var fig = MotionFigure.make('hero', { legs: 70, head: 40 })      // one of MotionFigure.STYLES, with its proportions (0 to 100, 50 = as designed)
 *   scene.add(fig.group); var p = new MotionKit.Player(fig.body); p.play('walk')
 *   each frame:  p.update(dt); fig.apply(p.pose, dt)
 *   var fig = MotionFigure.fromModel(gltf.scene)                      // a rigged person of your own (Unreal, Mixamo or Rocketbox bone names)
 *
 *   var c = await MotionFigure.character(text)                         // or everything at once, from a character's text: see the end of this file
 *
 * The drawn bodies are made here from rounded shapes blended into one skin (a distance field, meshed once), so any proportion
 * can be asked for. They are built with the arms half lowered, where shoulders bend best. Every joint's matrix is written
 * straight to the skeleton, which is what lets bones stretch and the whole body squash.
 */
(function () {
  'use strict';
  var T = window.THREE, MK = window.MotionKit, m = MK.math, B = MK.B, BONES = MK.BONES, PAR = MK.PARENTS, REST = MK.REST, NB = BONES.length, F = window.MotionFigure = {}, PI = Math.PI;
  function col(h) { var c = new T.Color(h); return T.ColorManagement && T.ColorManagement.enabled ? c : c.convertSRGBToLinear(); }
  F.color = col; F.DETAIL = 1.32;         // the size of the skin's triangles: 1 is finer, 2 is for crowds

  // ---------------------------------------------------------------- distance fields
  function cone(a, b, r1, r2) {         // a rounded cone between two points
    var bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], l2 = bx * bx + by * by + bz * bz || 1e-9, rr = r1 - r2, a2 = l2 - rr * rr, il = 1 / l2, sg = rr < 0 ? -1 : 1; if (a2 < 1e-9) { var c = r1 > r2 ? a : b, r = Math.max(r1, r2); return function (x, y, z) { x -= c[0]; y -= c[1]; z -= c[2]; return Math.sqrt(x * x + y * y + z * z) - r; }; }
    return function (x, y, z) { var px = x - a[0], py = y - a[1], pz = z - a[2], t = px * bx + py * by + pz * bz, z0 = t - l2, ex = px * l2 - bx * t, ey = py * l2 - by * t, ez = pz * l2 - bz * t, x2 = ex * ex + ey * ey + ez * ez, y2 = t * t * l2, z2 = z0 * z0 * l2, k = sg * rr * rr * x2; if ((z0 < 0 ? -1 : 1) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il - r2; if ((t < 0 ? -1 : 1) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il - r1; return (Math.sqrt(x2 * a2 * il) + t * rr) * il - r1; };
  }
  function inFrame(c, q, f) { var i = m.qc([], q), v = [0, 0, 0]; return function (x, y, z) { v[0] = x - c[0]; v[1] = y - c[1]; v[2] = z - c[2]; var o = m.qrot(V, i, v); return f(o[0], o[1], o[2]); }; }
  var V = [0, 0, 0];
  function egg(r) { return function (x, y, z) { var a = x / r[0], b = y / r[1], c = z / r[2], k0 = Math.sqrt(a * a + b * b + c * c), k1; a /= r[0]; b /= r[1]; c /= r[2]; k1 = Math.sqrt(a * a + b * b + c * c); return k1 < 1e-9 ? -Math.min(r[0], r[1], r[2]) : k0 * (k0 - 1) / k1; }; }
  function box(h, r) { return function (x, y, z) { var a = Math.abs(x) - h[0] + r, b = Math.abs(y) - h[1] + r, c = Math.abs(z) - h[2] + r, A = Math.max(a, 0), D = Math.max(b, 0), C = Math.max(c, 0); return Math.sqrt(A * A + D * D + C * C) + Math.min(Math.max(a, b, c), 0) - r; }; }
  // a limb or a trunk from its measured cross-sections. Each row: [how far along, radius outward, inward, forward, backward]; o.lo and o.hi say where the shell is cut (side, front) => how far along,
  // o.k how round the lip of the cut is, o.n how square the section is (2 is an ellipse), o.grow a skin over it (or, below 0, something inside it). Asked for (side, along, front)
  function loft(rows, o) {
    var N = 120, a = rows[0][0], len = rows[rows.length - 1][0] - a, tab = new Float32Array((N + 1) * 4), n = o.n || 2, grow = o.grow || 0, i, k, r, q = 0, slope = function (r, k) { var A = rows[Math.max(0, r - 1)], C = rows[Math.min(rows.length - 1, r + 1)]; return (C[k] - A[k]) / (C[0] - A[0]); };
    for (i = 0; i <= N; i++) { var t = a + len * i / N; while (q < rows.length - 2 && t > rows[q + 1][0]) q++; var A = rows[q], C = rows[q + 1], w = C[0] - A[0], u = m.clamp((t - A[0]) / w, 0, 1), u2 = u * u, u3 = u2 * u; for (k = 0; k < 4; k++) tab[i * 4 + k] = (2 * u3 - 3 * u2 + 1) * A[k + 1] + (u3 - 2 * u2 + u) * w * slope(q, k + 1) + (3 * u2 - 2 * u3) * C[k + 1] + (u3 - u2) * w * slope(q + 1, k + 1); }
    // distance to the section at t, put right for how steeply the sides slope there
    function ring(s, t, z) {
      var f = m.clamp((t - a) / len, 0, 1) * N, i = Math.min(N - 1, f | 0) * 4, u = f - i / 4, c = s > 0 ? 0 : 1, e = z > 0 ? 2 : 3, ds = tab[i + 4 + c] - tab[i + c], dz = tab[i + 4 + e] - tab[i + e], rs = tab[i + c] + ds * u, rz = tab[i + e] + dz * u, x = Math.abs(s) / rs, y = Math.abs(z) / rz, k0, g, X, Y;
      if (n === 2) k0 = Math.sqrt(x * x + y * y); else k0 = Math.pow(Math.pow(x, n) + Math.pow(y, n), 1 / n); if (k0 < 1e-3) return -Math.min(rs, rz); X = n === 2 ? x / k0 : Math.pow(x / k0, n - 1); Y = n === 2 ? y / k0 : Math.pow(y / k0, n - 1); g = Math.sqrt(X * X / (rs * rs) + Y * Y / (rz * rz)); X = (X * x * ds / rs + Y * y * dz / rz) * N / len / g; return (k0 - 1) / g / Math.sqrt(1 + Math.min(X * X, 9));
    }
    function cut(d, e, k) { var h = Math.max(k - Math.abs(d - e), 0) / k; return Math.max(d, e) + h * h * k * 0.25; }
    var kl = o.kl || o.k || 0.01, kh = o.kh || o.k || 0.01; return function (s, t, z) { var d = ring(s, t, z) - grow; if (o.lo) d = cut(d, o.lo(s, z) - t, kl); if (o.hi) d = cut(d, t - o.hi(s, z), kh); return d; };
  }
  function field(prims, floor, ceil) {        // the lot blended together; each shape says how softly it joins the ones before it
    var n = prims.length, cut = floor !== undefined; return function (x, y, z) { var d = 1e3, i, p, e, k, h; for (i = 0; i < n; i++) { p = prims[i]; e = p.f(x, y, z); if (p.sub) { h = Math.max(p.k - Math.abs(-e - d), 0) / p.k; d = Math.max(d, -e) + h * h * p.k * 0.25; } else { k = p.k; h = k > 0 ? Math.max(k - Math.abs(d - e), 0) / k : 0; d = Math.min(d, e) - h * h * k * 0.25; } } if (cut) { e = floor - y; k = 0.012; h = Math.max(k - Math.abs(d - e), 0) / k; d = Math.max(d, e) + h * h * k * 0.25; } if (ceil !== undefined) { e = y - ceil; k = 0.006; h = Math.max(k - Math.abs(d - e), 0) / k; d = Math.max(d, e) + h * h * k * 0.25; } return d; };
  }
  // naive surface nets: one vertex per cell the surface crosses, normals from the field itself
  function mesh(f, lo, hi, cell) {
    var nx = Math.ceil((hi[0] - lo[0]) / cell) + 1, ny = Math.ceil((hi[1] - lo[1]) / cell) + 1, nz = Math.ceil((hi[2] - lo[2]) / cell) + 1, G = new Float32Array(nx * ny * nz), BL = 6, i, j, k, a, b, c, r = BL * cell * 0.87 * 1.35, sx = nx, sy = nx * ny;
    for (k = 0; k < nz; k += BL) for (j = 0; j < ny; j += BL) for (i = 0; i < nx; i += BL) {
      var d = f(lo[0] + (i + BL / 2) * cell, lo[1] + (j + BL / 2) * cell, lo[2] + (k + BL / 2) * cell), far = Math.abs(d) > r, K = Math.min(nz, k + BL), J = Math.min(ny, j + BL), I = Math.min(nx, i + BL);
      for (c = k; c < K; c++) for (b = j; b < J; b++) for (a = i; a < I; a++) G[a + b * sx + c * sy] = far ? d : f(lo[0] + a * cell, lo[1] + b * cell, lo[2] + c * cell);
    }
    var id = new Int32Array(nx * ny * nz).fill(-1), P = [], X = [], e = cell * 0.4;
    for (k = 0; k < nz - 1; k++) for (j = 0; j < ny - 1; j++) for (i = 0; i < nx - 1; i++) {
      var o = i + j * sx + k * sy, mask = 0, q, s = 0, x = 0, y = 0, z = 0; for (q = 0; q < 8; q++) if (G[o + (q & 1) + (q >> 1 & 1) * sx + (q >> 2) * sy] < 0) mask |= 1 << q; if (mask === 0 || mask === 255) continue;
      for (q = 0; q < 12; q++) { var u = EA[q], w = EB[q], gu = G[o + (u & 1) + (u >> 1 & 1) * sx + (u >> 2) * sy], gw = G[o + (w & 1) + (w >> 1 & 1) * sx + (w >> 2) * sy]; if ((gu < 0) === (gw < 0)) continue; var t = gu / (gu - gw); x += (u & 1) + t * ((w & 1) - (u & 1)); y += (u >> 1 & 1) + t * ((w >> 1 & 1) - (u >> 1 & 1)); z += (u >> 2) + t * ((w >> 2) - (u >> 2)); s++; }
      id[o] = P.length / 3; P.push(lo[0] + (i + x / s) * cell, lo[1] + (j + y / s) * cell, lo[2] + (k + z / s) * cell);
    }
    for (k = 1; k < nz - 1; k++) for (j = 1; j < ny - 1; j++) for (i = 1; i < nx - 1; i++) {
      o = i + j * sx + k * sy; var v0 = G[o] < 0;
      if (v0 !== G[o + 1] < 0) quad(X, v0, id[o - sx - sy], id[o - sy], id[o], id[o - sx]); if (v0 !== G[o + sx] < 0) quad(X, v0, id[o - 1 - sy], id[o - 1], id[o], id[o - sy]); if (v0 !== G[o + sy] < 0) quad(X, v0, id[o - 1 - sx], id[o - sx], id[o], id[o - 1]);
    }
    var N = new Float32Array(P.length); for (i = 0; i < P.length; i += 3) { x = P[i]; y = P[i + 1]; z = P[i + 2]; a = f(x + e, y, z) - f(x - e, y, z); b = f(x, y + e, z) - f(x, y - e, z); c = f(x, y, z + e) - f(x, y, z - e); d = Math.sqrt(a * a + b * b + c * c) || 1; a /= d; b /= d; c /= d; N[i] = a; N[i + 1] = b; N[i + 2] = c; var g = f(x, y, z); if (Math.abs(g) < cell) { P[i] -= a * g; P[i + 1] -= b * g; P[i + 2] -= c * g; } }
    return { P: P, N: N, X: X };
  }
  var EA = [0, 2, 4, 6, 0, 1, 4, 5, 0, 1, 2, 3], EB = [1, 3, 5, 7, 2, 3, 6, 7, 4, 5, 6, 7];
  function quad(X, s, a, b, c, d) { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (s) X.push(a, b, c, a, c, d); else X.push(a, c, b, a, d, c); }

  // ---------------------------------------------------------------- proportions
  F.PROPS = [
    { id: 'height', name: 'Height', lo: 0.6, hi: 1.45 }, { id: 'head', name: 'Head', lo: 0.6, hi: 1.7 }, { id: 'neck', name: 'Neck', lo: 0.5, hi: 1.9 }, { id: 'torso', name: 'Body length', lo: 0.7, hi: 1.4 }, { id: 'shoulders', name: 'Shoulders', lo: 0.7, hi: 1.5 }, { id: 'arms', name: 'Arm length', lo: 0.6, hi: 1.6 }, { id: 'hands', name: 'Hands', lo: 0.6, hi: 2 }, { id: 'legs', name: 'Leg length', lo: 0.5, hi: 1.55 }, { id: 'feet', name: 'Feet', lo: 0.7, hi: 1.8 }, { id: 'hips', name: 'Hips', lo: 0.75, hi: 1.5 }, { id: 'belly', name: 'Belly', lo: 0.75, hi: 1.9 }, { id: 'muscle', name: 'Limb thickness', lo: 0.6, hi: 1.7 }
  ];
  function props(p) { var o = {}; F.PROPS.forEach(function (d) { var v = p && p[d.id] !== undefined ? p[d.id] : 50; o[d.id] = v < 50 ? Math.pow(d.lo, (50 - v) / 50) : Math.pow(d.hi, (v - 50) / 50); }); return o; }
  // joint places for a design: s holds multipliers of the reference body
  function rest(s) {
    var R = REST.map(function (r) { return r.slice(); }), k = s.scale || 1, ank = 0.0992 * k * (s.ankle || 1) * (s.feet || 1), j;
    function mul(n, x, y, z) { var r = R[B[n]]; r[0] *= x * k; r[1] *= y * k; r[2] *= z * k; }
    ['spine', 'chest', 'upperChest'].forEach(function (n) { mul(n, 1, s.torso, 1); }); mul('neck', 1, s.torso, 1); mul('head', 1, s.neck, s.neck);
    ['L', 'R'].forEach(function (S) {
      mul('shoulder' + S, s.shoulders, s.torso * (s.shoulderUp || 1), 1); mul('upperArm' + S, s.shoulders, 1, 1); mul('foreArm' + S, s.arms, 1, 1); mul('hand' + S, s.arms * (s.foreLength || 1), 1, 1); mul('thigh' + S, s.hips, 1, 1); mul('shin' + S, 1, s.legs, 1); mul('foot' + S, 1, s.legs, 1); mul('toe' + S, s.feet, 1, s.feet); R[B['toe' + S]][1] = -ank;
      ['thumb', 'index', 'middle', 'ring', 'pinky'].forEach(function (f) { for (j = 1; j < 4; j++) mul(f + j + S, s.hands, s.hands, s.hands); });
    });
    R[0] = [0, -(R[B.shinL][1] + R[B.footL][1]) + ank + 0.0012, 0]; return R;
  }
  // the pose the skin is built in: arms half lowered, fingers a little bent
  function bindPose(R, arm) {
    var q = [], G = [], X = [], j; for (j = 0; j < NB; j++) q.push([0, 0, 0, 1]); q[B.upperArmL] = m.qaxis(0, 0, 1, -arm); q[B.upperArmR] = m.qaxis(0, 0, 1, arm);
    for (j = 0; j < NB; j++) { var p = PAR[j]; if (p < 0) { G[j] = q[j]; X[j] = R[j].slice(); } else { G[j] = m.qm([], G[p], q[j]); var v = m.qrot([], G[p], R[j]); X[j] = [X[p][0] + v[0], X[p][1] + v[1], X[p][2] + v[2]]; } } return { G: G, X: X };
  }

  // ---------------------------------------------------------------- a body being drawn: parts, each a set of shapes on bones
  function Draft(R, arm) { this.R = R; this.bind = bindPose(R, arm); this.parts = []; this.all = []; }
  Draft.prototype.at = function (bone, p) { var j = B[bone], v = m.qrot([], this.bind.G[j], p), x = this.bind.X[j]; return [x[0] + v[0], x[1] + v[1], x[2] + v[2]]; };
  Draft.prototype.part = function (slot, o) { var p = { slot: slot, prims: [], cell: o.cell * F.DETAIL, soft: o.soft || 0.014, k: o.k === undefined ? 0.03 : o.k, floor: o.floor, ceil: o.ceil, rigid: o.rigid, bump: o.bump, light: o.light, lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9] }; this.parts.push(p); this.cur = p; return this; };
  Draft.prototype._add = function (bone, f, pts, r, o) { var p = this.cur, i, k; o = o || {}; p.prims.push({ f: f, b: B[bone], k: o.k === undefined ? p.k : o.k, sub: o.sub, only: o.only, w: o.w === undefined ? 1 : o.w }); if (!o.sub && !o.only) { for (i = 0; i < pts.length; i++) for (k = 0; k < 3; k++) { p.lo[k] = Math.min(p.lo[k], pts[i][k] - r); p.hi[k] = Math.max(p.hi[k], pts[i][k] + r); } if (!o.ghost && !this.dim) { var l = [1e9, 1e9, 1e9], u = [-1e9, -1e9, -1e9]; for (i = 0; i < pts.length; i++) for (k = 0; k < 3; k++) { l[k] = Math.min(l[k], pts[i][k] - r); u[k] = Math.max(u[k], pts[i][k] + r); } this.all.push({ f: f, l: l, u: u }); } } return this; };
  Draft.prototype.cone = function (bone, a, b, r1, r2, o) { a = this.at(bone, a); b = this.at(bone, b); return this._add(bone, cone(a, b, r1, r2), [a, b], Math.max(r1, r2), o); };
  Draft.prototype.ball = function (bone, c, r, o) { c = this.at(bone, c); return this._add(bone, cone(c, [c[0] + 1e-4, c[1], c[2]], r, r), [c], r, o); };
  Draft.prototype.egg = function (bone, c, r, o) { c = this.at(bone, c); var q = this.bind.G[B[bone]]; if (o && o.rot) q = m.qm([], q, o.rot); return this._add(bone, inFrame(c, q, egg(r)), [c], Math.max(r[0], r[1], r[2]), o); };
  Draft.prototype.brick = function (bone, c, h, r) { var j = B[bone]; (this.cur.boxes = this.cur.boxes || []).push({ j: j, c: c, h: h, r: r, q: this.bind.G[j], o: this.bind.X[j] }); return this.box(bone, c, h, r); };
  Draft.prototype.box = function (bone, c, h, r, o) { c = this.at(bone, c); var q = this.bind.G[B[bone]]; if (o && o.rot) q = m.qm([], q, o.rot); return this._add(bone, inFrame(c, q, box(h, r)), [c], Math.hypot(h[0], h[1], h[2]), o); };
  // a loft on a bone: way 'up' the trunk, down a 'leg', out along an 'arm' or forward along a 'foot' (whose front is up); g is 1 on the left, -1 on the right
  Draft.prototype.loft = function (bone, way, g, rows, o, from) {
    var j = B[bone], q = m.qc([], this.bind.G[j]), O = this.bind.X[j], f = loft(rows, o), v = [0, 0, 0], w = [0, 0, 0], self = this, c = from || [0, 0, 0], ca = Math.cos(o.turn || 0), sa = Math.sin(o.turn || 0), r = 0, pts;
    pts = rows.map(function (R) { r = Math.max(r, R[1], R[2], R[3], R[4]); var t = R[0]; return self.at(bone, way === 'up' ? [c[0], c[1] + t, c[2]] : way === 'leg' ? [c[0], c[1] - t, c[2]] : way === 'arm' ? [c[0] + g * t, c[1], c[2]] : [c[0] + g * sa * t, c[1], c[2] + ca * t]); });
    return this._add(bone, function (x, y, z) { w[0] = x - O[0]; w[1] = y - O[1]; w[2] = z - O[2]; m.qrot(v, q, w); x = v[0] - c[0]; y = v[1] - c[1]; z = v[2] - c[2]; return way === 'up' ? f(x * g, y, z) : way === 'leg' ? f(x * g, -y, z) : way === 'arm' ? f(y, x * g, z) : f((x * g) * ca - z * sa, (x * g) * sa + z * ca, y); }, pts, r + 0.004, o);
  };
  // cuts the part off flat at a point, on the side n faces
  Draft.prototype.slice = function (bone, c, n, k) { var a = this.at(bone, c), q = m.norm(m.qrot([], this.bind.G[B[bone]], n)); return this._add(bone, function (x, y, z) { return -((x - a[0]) * q[0] + (y - a[1]) * q[1] + (z - a[2]) * q[2]); }, [], 0, { sub: 1, k: k }); };
  // a round crash-test marker lying on the part drawn last: middle, the way it faces, which way is up on it, radius
  Draft.prototype.mark = function (bone, c, n, up, r) { var G = this.bind.G[B[bone]]; (this.marks = this.marks || []).push({ p: this.cur, j: B[bone], c: this.at(bone, c), n: m.norm(m.qrot([], G, n)), u: m.norm(m.qrot([], G, up)), r: r }); return this; };
  // from bone a's joint to bone b's joint
  Draft.prototype.limb = function (a, b, r1, r2, o) { var A = this.bind.X[B[a]], C = this.bind.X[B[b]], u = (o && o.from) || 0, v = o && o.to !== undefined ? o.to : 1, p = [0, 1, 2].map(function (k) { return m.lerp(A[k], C[k], u); }), q = [0, 1, 2].map(function (k) { return m.lerp(A[k], C[k], v); }); return this._add(a, cone(p, q, r1, r2), [p, q], Math.max(r1, r2), o); };
  Draft.prototype.build = function (mats) {
    var self = this, all = this.all, slots = {}, out = [];
    this.parts.forEach(function (p) {
      if (p.boxes) return boxes(p, slots);
      var f = field(p.prims.filter(function (q) { return !q.only; }), p.floor, p.ceil), pad = p.cell * 2.2, g = mesh(f, p.lo.map(function (v) { return v - pad; }), p.hi.map(function (v) { return v + pad; }), p.cell), n = g.P.length / 3, S = slots[p.slot] || (slots[p.slot] = { P: [], N: [], X: [], I: [], W: [], C: [] }), base = S.P.length / 3, i, j, k, x, y, z, pr = p.prims.filter(function (q) { return !q.sub && q.w > 0; });
      for (i = 0; i < n; i++) {
        x = g.P[i * 3]; y = g.P[i * 3 + 1]; z = g.P[i * 3 + 2]; var w = {}, tot = 0, top;
        for (j = 0; j < pr.length; j++) { var d = Math.max(0, pr[j].f(x, y, z)), v = p.soft / (d + p.soft); v = v * v * v * pr[j].w; if (!(w[pr[j].b] >= v)) w[pr[j].b] = v; }
        top = Object.keys(w).map(function (b) { return [+b, w[b]]; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 4); if (p.rigid) top = top.slice(0, 1); top.forEach(function (t) { tot += t[1]; }); while (top.length < 4) top.push([0, 0]); top.forEach(function (t) { S.I.push(t[0]); S.W.push(t[1] / tot); });
        // soft shade where parts of the body are close together
        var nx = g.N[i * 3], ny = g.N[i * 3 + 1], nz = g.N[i * 3 + 2], s1 = 1e3, s2 = 1e3, h1 = 0.03, h2 = 0.09; for (j = 0; j < all.length; j++) { var al = all[j], x2 = x + nx * h2, y2 = y + ny * h2, z2 = z + nz * h2; if (x2 > al.l[0] - h2 && x2 < al.u[0] + h2 && y2 > al.l[1] - h2 && y2 < al.u[1] + h2 && z2 > al.l[2] - h2 && z2 < al.u[2] + h2) { s1 = Math.min(s1, al.f(x + nx * h1, y + ny * h1, z + nz * h1)); s2 = Math.min(s2, al.f(x2, y2, z2)); } } var ao = m.clamp(0.42 + 0.29 * m.clamp(s1 / h1, 0, 1) + 0.32 * m.clamp(s2 / h2, 0, 1), 0, 1); S.C.push(ao, ao, ao); S.P.push(x, y, z); S.N.push(nx, ny, nz);
      }
      for (k = 0; k < g.X.length; k++) S.X.push(g.X[k] + base);
    });
    (this.marks || []).forEach(function (k) { marker(k, slots); });
    Object.keys(slots).forEach(function (s) { var S = slots[s], g = new T.BufferGeometry(), a = function (n, A, k) { g.setAttribute(n, A); }; a('position', new T.Float32BufferAttribute(S.P, 3)); a('normal', new T.Float32BufferAttribute(S.N, 3)); a('color', new T.Float32BufferAttribute(S.C, 3)); a('skinIndex', new T.Uint16BufferAttribute(S.I, 4)); a('skinWeight', new T.Float32BufferAttribute(S.W, 4)); g.setIndex(S.X); out.push({ slot: s, geo: g }); }); return out;
  };

  // quarters of the joints' colour and black inside a black ring, dropped onto the surface along the way the marker faces
  function marker(k, slots) {
    var f = field(k.p.prims.filter(function (q) { return !q.only; }), k.p.floor, k.p.ceil), RI = [0, 0.3, 0.58, 0.8, 1], SG = 32, n = k.n, u = k.u, v = [u[1] * n[2] - u[2] * n[1], u[2] * n[0] - u[0] * n[2], u[0] * n[1] - u[1] * n[0]], P = [], i, j, e = 0.002;
    for (i = 0; i < RI.length; i++) for (j = 0; j < SG; j++) { var a = j / SG * 2 * PI, x = Math.cos(a) * RI[i] * k.r, y = Math.sin(a) * RI[i] * k.r, p = [0, 1, 2].map(function (q) { return k.c[q] + v[q] * x + u[q] * y + n[q] * 0.2; }), d = 1, t = 0; while (t++ < 90 && (d = f(p[0], p[1], p[2])) > 0.0017) { p[0] -= n[0] * d * 0.7; p[1] -= n[1] * d * 0.7; p[2] -= n[2] * d * 0.7; } P.push({ p: p, n: m.norm([f(p[0] + e, p[1], p[2]) - f(p[0] - e, p[1], p[2]), f(p[0], p[1] + e, p[2]) - f(p[0], p[1] - e, p[2]), f(p[0], p[1], p[2] + e) - f(p[0], p[1], p[2] - e)]) }); }
    for (i = 0; i < RI.length - 1; i++) for (j = 0; j < SG; j++) { var s = i === RI.length - 2 || (j / SG * 4 | 0) % 2 ? 'accent' : 'pants', S = slots[s] || (slots[s] = { P: [], N: [], X: [], I: [], W: [], C: [] }), b = S.P.length / 3; [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].forEach(function (c) { var o = P[c[0] * SG + c[1] % SG]; S.P.push(o.p[0], o.p[1], o.p[2]); S.N.push(o.n[0], o.n[1], o.n[2]); S.C.push(1, 1, 1); S.I.push(k.j, 0, 0, 0); S.W.push(1, 0, 0, 0); }); S.X.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  }

  function boxes(p, slots) {
    var S = slots[p.slot] || (slots[p.slot] = { P: [], N: [], X: [], I: [], W: [], C: [] }); p.boxes.forEach(function (b) {
      var h = b.h, r = Math.min(b.r, h[0], h[1], h[2]), ax, sg, i, k; for (ax = 0; ax < 3; ax++) for (sg = -1; sg < 2; sg += 2) {
        var u = (ax + 1) % 3, v = (ax + 2) % 3, base = S.P.length / 3, g = function (H) { return [-H, -H + r * 0.35, -H + r, H - r, H - r * 0.35, H]; }, U = g(h[u]), Vv = g(h[v]); for (k = 0; k < 6; k++) for (i = 0; i < 6; i++) { var q = [0, 0, 0], n = [0, 0, 0], c, l; q[ax] = sg * h[ax]; q[u] = U[i]; q[v] = Vv[k]; for (c = 0; c < 3; c++) { l = m.clamp(q[c], -h[c] + r, h[c] - r); n[c] = q[c] - l; q[c] = l; } m.norm(n); for (c = 0; c < 3; c++) q[c] += n[c] * r + b.c[c]; q = m.qrot([], b.q, q); n = m.qrot([], b.q, n); S.P.push(q[0] + b.o[0], q[1] + b.o[1], q[2] + b.o[2]); S.N.push(n[0], n[1], n[2]); S.C.push(1, 1, 1); S.I.push(b.j, 0, 0, 0); S.W.push(1, 0, 0, 0); }
        for (k = 0; k < 5; k++) for (i = 0; i < 5; i++) { var a = base + i + k * 6; if (sg > 0) S.X.push(a, a + 1, a + 7, a, a + 7, a + 6); else S.X.push(a, a + 7, a + 1, a, a + 6, a + 7); }
      } });
  }

  // ---------------------------------------------------------------- a figure in the scene
  function Figure() { this.group = new T.Group(); this.meshes = []; this.items = []; this.trails = []; this.M = []; for (var j = 0; j < NB; j++) this.M.push(new T.Matrix4()); this.scale = null; this.big = 1; }
  F.Figure = Figure;
  var _p = new T.Vector3(), _q = new T.Quaternion(), _s = new T.Vector3(), _m = new T.Matrix4(), CH = {}; CH[B.upperArmL] = B.foreArmL; CH[B.foreArmL] = B.handL; CH[B.upperArmR] = B.foreArmR; CH[B.foreArmR] = B.handR; CH[B.thighL] = B.shinL; CH[B.shinL] = B.footL; CH[B.thighR] = B.shinR; CH[B.shinR] = B.footR;
  Figure.prototype.apply = function (P, dt) {
    var G = P.G, X, M = this.M, sq = P.squash || 1, wide = 1 / Math.sqrt(sq), piv = P.pivot || 0, j, e, sc = this.scale, i; MK.fk(P, this.body); X = P.X;
    for (j = 0; j < NB; j++) {
      var a = 1, b = 1, c = 1, ch = CH[j]; if (sc && sc[j]) { a = sc[j][0]; b = sc[j][1]; c = sc[j][2]; }
      if (ch !== undefined && P.stretch[ch] !== 1) { var l = P.stretch[ch], t = 1 / Math.sqrt(Math.max(1, l)); if (ch < 14) { a *= l; b *= t; c *= t; } else { b *= l; a *= t; c *= t; } }
      if ((j === B.handL || j === B.handR || (j >= 22 && j < NB)) && P.stretch[j < 37 && j !== B.handR ? B.handL : B.handR] > 1.05) { l = 1 + (P.stretch[j < 37 && j !== B.handR ? B.handL : B.handR] - 1) * 0.55; a *= l; b *= l; c *= l; }
      M[j].compose(_p.set(X[j][0], X[j][1], X[j][2]), _q.set(G[j][0], G[j][1], G[j][2], G[j][3]), _s.set(a, b, c));
      if (sq !== 1) { e = M[j].elements; for (i = 0; i < 16; i += 4) { e[i] *= wide; e[i + 2] *= wide; e[i + 1] *= sq; } e[13] = piv + (X[j][1] - piv) * sq; }
    }
    if (this.links) for (i = 0; i < this.links.length; i++) this.links[i].bone.matrixWorld.multiplyMatrices(M[this.links[i].j], this.links[i].C); else for (j = 0; j < NB; j++) this.bones[j].matrixWorld.copy(M[j]);
    for (i = 0; i < this.items.length; i++) { e = this.items[i]; e.obj.matrix.multiplyMatrices(M[e.j], e.C); e.obj.matrixWorldNeedsUpdate = true; }
    if (this.face) this.face.set(P.face); if (dt !== undefined) for (i = 0; i < this.trails.length; i++) this.trails[i].step(this, dt);
  };
  Figure.prototype.attach = function (obj, bone, C) { obj.matrixAutoUpdate = false; this.group.add(obj); this.items.push({ obj: obj, j: B[bone], C: C || new T.Matrix4() }); return obj; };
  Figure.prototype.place = function (bone, out) { return (out || new T.Vector3()).setFromMatrixPosition(this.M[B[bone]]); };
  Figure.prototype.dispose = function () { if (this.group.parent) this.group.parent.remove(this.group); this.group.traverse(function (o) { if (o.geometry && !o.geometry.userData.keep) o.geometry.dispose(); }); if (this.face) this.face.dispose(); };
  Figure.prototype.addSkin = function (geo, mat) { var s = new T.SkinnedMesh(geo, mat); s.bindMode = 'detached'; s.bind(this.skel, new T.Matrix4()); s.frustumCulled = false; s.castShadow = true; s.receiveShadow = true; this.group.add(s); this.meshes.push(s); return s; };

  // ---------------------------------------------------------------- the drawn styles
  // sizes in metres on the reference body (1.78 m); mult: joint lengths against it
  var HUMAN = { scale: 1, torso: 1, neck: 1, shoulders: 1, arms: 1, legs: 1, hips: 1, hands: 1, feet: 1, belly: 1, muscle: 1, head: 0.118, arm: 0.049, elbow: 0.039, fore: 0.041, wrist: 0.027, thigh: 0.082, knee: 0.055, calf: 0.056, shank: 0.041, delt: 0.054, chest: [0.158, 0.17, 0.112], waist: [0.138, 0.14, 0.098], pelvis: [0.142, 0.115, 0.108], neckR: 0.051, finger: 0.0092, sole: 0.047, headShape: [0.8, 1, 0.9], fingers: 4, sleeve: 0.62, trouser: 1, face: 'toon', hair: 'short', looks: { skin: 0xd99a72, shirt: 0x2f6fd0, pants: 0x2b3142, shoes: 0xf2f2ee, hair: 0x3a2418, accent: 0xffc93c, eye: 0x3b6fa8 }, mat: 'soft', bindArm: 0.84 };
  function over(b, o) { var r = {}, k; for (k in b) r[k] = b[k]; for (k in o) r[k] = k === 'looks' ? over(b.looks, o.looks) : o[k]; return r; }
  var STY = F.STYLES = {
    hero: over(HUMAN, { name: 'Hero', note: 'Clean, athletic, a little stylised', shoulders: 1.04, legs: 1.03, delt: 0.056, chest: [0.168, 0.17, 0.112], waist: [0.153, 0.15, 0.099], pelvis: [0.136, 0.112, 0.102], arm: 0.049, fore: 0.043, elbow: 0.039, thigh: 0.083, knee: 0.054, calf: 0.055, head: 0.124, hands: 1.05, neckR: 0.05, hair: 'quiff', looks: { sole: 0xe8483f } }),
    runner: over(HUMAN, { name: 'Runner', note: 'Slim and quick, with a ponytail', scale: 0.95, legs: 1.05, shoulders: 0.88, hips: 0.96, chest: [0.138, 0.165, 0.1], waist: [0.133, 0.148, 0.09], pelvis: [0.138, 0.112, 0.102], delt: 0.044, arm: 0.041, elbow: 0.034, fore: 0.035, wrist: 0.023, neckR: 0.042, thigh: 0.078, head: 0.12, hair: 'pony', sleeve: 0.35, trouser: 1, looks: { skin: 0x8d5a3b, shirt: 0xe8483f, pants: 0x23262f, shoes: 0x37d3b2, hair: 0x1c1310, accent: 0xffffff, eye: 0x5a3a20 } }),
    cartoon: over(HUMAN, { name: 'Cartoon', note: 'Big head, big hands, skinny limbs', scale: 0.86, torso: 0.86, neck: 1.0, legs: 0.86, arms: 1.0, shoulders: 0.8, hips: 0.82, hands: 1.62, feet: 1.42, head: 0.205, headShape: [0.86, 1, 0.9], arm: 0.03, elbow: 0.028, fore: 0.029, wrist: 0.025, thigh: 0.05, knee: 0.043, calf: 0.043, shank: 0.04, delt: 0.044, chest: [0.112, 0.15, 0.094], waist: [0.118, 0.13, 0.106], pelvis: [0.112, 0.095, 0.1], neckR: 0.033, finger: 0.0165, fingers: 3, sleeve: 0.5, trouser: 0.62, sole: 0.055, hair: 'tuft', looks: { skin: 0xf2b186, shirt: 0xffb524, pants: 0x3a7bd5, shoes: 0xe2413b, hair: 0x7a3b16, accent: 0xffffff, eye: 0x2c8a4b } }),
    chibi: over(HUMAN, { name: 'Chibi', note: 'Two heads tall, tiny limbs', scale: 0.62, torso: 0.8, neck: 0.6, legs: 0.62, arms: 0.8, shoulders: 0.72, hips: 0.8, hands: 1.35, feet: 1.25, head: 0.31, headShape: [0.96, 0.93, 0.92], arm: 0.05, elbow: 0.045, fore: 0.047, wrist: 0.04, thigh: 0.078, knee: 0.066, calf: 0.066, shank: 0.062, delt: 0.06, chest: [0.128, 0.16, 0.11], waist: [0.142, 0.135, 0.126], pelvis: [0.146, 0.115, 0.13], neckR: 0.05, finger: 0.02, fingers: 3, sleeve: 0.7, sole: 0.066, face: 'dot', hair: 'bob', armsOut: 0.12, stance: 0.01, looks: { skin: 0xffcfae, shirt: 0x7c5cff, pants: 0x2c2a4a, shoes: 0xff7eb6, hair: 0xff8a3d, accent: 0xffffff, eye: 0x2b2233 } }),
    brute: over(HUMAN, { name: 'Brute', note: 'Huge arms and chest, short legs', scale: 1.22, torso: 1.08, neck: 0.7, legs: 0.74, arms: 1.24, foreLength: 1.04, shoulders: 1.72, shoulderUp: 1.02, hips: 1.15, hands: 1.75, feet: 1.3, head: 0.106, headShape: [0.92, 1, 0.95], arm: 0.092, elbow: 0.076, fore: 0.094, wrist: 0.06, thigh: 0.108, knee: 0.08, calf: 0.082, shank: 0.062, delt: 0.128, chest: [0.27, 0.215, 0.178], waist: [0.195, 0.155, 0.15], pelvis: [0.172, 0.125, 0.135], neckR: 0.085, finger: 0.0165, sleeve: 0.0, armsOut: 0.36, stance: 0.05, hair: 'bald', face: 'toon', mass: 2, looks: { skin: 0x7fae6b, shirt: 0x4a3526, pants: 0x5b4632, shoes: 0x2d2420, hair: 0x20301a, accent: 0xb0302a, eye: 0xc9a227 } }),
    kid: over(HUMAN, { name: 'Kid', note: 'Six years old, in a hoodie', scale: 0.68, torso: 0.98, neck: 0.8, legs: 0.84, arms: 0.9, shoulders: 0.84, hips: 0.86, hands: 1.05, feet: 1.1, head: 0.182, headShape: [0.88, 1, 0.92], arm: 0.05, elbow: 0.045, fore: 0.047, wrist: 0.036, thigh: 0.074, knee: 0.056, calf: 0.057, shank: 0.048, delt: 0.06, chest: [0.142, 0.165, 0.112], waist: [0.142, 0.14, 0.114], pelvis: [0.138, 0.11, 0.112], neckR: 0.044, finger: 0.0125, fingers: 4, sleeve: 2, hair: 'spiky', looks: { skin: 0x6e4327, shirt: 0x2fb673, pants: 0x5a6478, shoes: 0xffd84d, hair: 0x15100e, accent: 0xffffff, eye: 0x3a2412 } }),
    bean: over(HUMAN, { name: 'Bean', note: 'One round body, stubby arms and legs', bean: true, scale: 0.8, torso: 0.92, neck: 0.8, legs: 0.5, arms: 0.68, shoulders: 1.15, hips: 0.95, hands: 1.25, feet: 1.2, head: 0.2, arm: 0.062, elbow: 0.058, fore: 0.058, wrist: 0.052, thigh: 0.09, knee: 0.08, calf: 0.08, shank: 0.074, finger: 0.019, fingers: 3, sole: 0.062, face: 'dot', hair: 'none', armsOut: 0.3, stance: 0.035, looks: { skin: 0xff6fa3, shirt: 0xff6fa3, pants: 0xff6fa3, shoes: 0xffffff, hair: 0xff6fa3, accent: 0xfff1e6, eye: 0x1d1626 } }),
    clay: over(HUMAN, { name: 'Clay puppet', note: 'Thumb-printed modelling clay, best at 12 frames a second', scale: 0.8, torso: 0.95, neck: 0.8, legs: 0.76, arms: 0.98, shoulders: 0.88, hips: 0.9, hands: 1.5, feet: 1.35, head: 0.178, headShape: [0.95, 1, 0.92], arm: 0.043, elbow: 0.039, fore: 0.041, wrist: 0.034, thigh: 0.066, knee: 0.054, calf: 0.054, shank: 0.047, delt: 0.055, chest: [0.128, 0.155, 0.108], waist: [0.15, 0.14, 0.13], pelvis: [0.145, 0.11, 0.122], neckR: 0.045, finger: 0.0165, fingers: 3, sleeve: 1.72, sole: 0.055, hair: 'cap', mat: 'clay', style: { fps: 20, boil: 40, pop: 22 }, looks: { skin: 0xe9a77c, shirt: 0xc84b31, pants: 0x4d6a8a, shoes: 0x5b3a26, hair: 0x2f7d5b, accent: 0xf0d9a8, eye: 0x1f1f1f } }),
    ink: over(HUMAN, { name: 'Ink hero', note: 'Flat colour and an ink line, like a comic', shoulders: 1.12, legs: 1.1, hips: 0.95, head: 0.112, delt: 0.059, chest: [0.178, 0.175, 0.114], waist: [0.155, 0.15, 0.099], arm: 0.05, fore: 0.047, hands: 1.12, feet: 1.1, hair: 'spiky', mat: 'ink', sleeve: 0.45, looks: { skin: 0xf0b48c, shirt: 0xf2f2f2, pants: 0x233a7a, shoes: 0xd8342c, hair: 0x20242f, accent: 0xd8342c, eye: 0x203a70 } }),
    dummy: { name: 'Test dummy', note: 'Grey shell, yellow joints. The standard body', kind: 'dummy', scale: 1, torso: 1, neck: 1, shoulders: 1, arms: 1, legs: 1, hips: 1, hands: 1.05, feet: 1, belly: 1, muscle: 1, head: 0.112, bindArm: 0.6, face: 'none', wrist: 0.023, looks: { skin: 0x9c9fa5, shirt: 0x9c9fa5, pants: 0xf3c019, shoes: 0x9c9fa5, hair: 0x9c9fa5, accent: 0x1c1c1e, eye: 0 } },
    robot: { name: 'Robot', note: 'Hard panels, a screen for a face, an aerial', kind: 'robot', scale: 0.98, torso: 0.98, neck: 0.9, shoulders: 1.22, arms: 1.05, legs: 0.96, hips: 1.05, hands: 1.35, feet: 1.3, belly: 1, muscle: 1, head: 0.15, bindArm: 0.6, face: 'led', armsOut: 0.08, looks: { skin: 0xe9edf2, shirt: 0xe9edf2, pants: 0x39424f, shoes: 0x39424f, hair: 0xff7a1a, accent: 0xff7a1a, eye: 0x39e6ff } },
    blocks: { name: 'Blocks', note: 'Square bricks, for blocky games', kind: 'blocks', scale: 0.9, torso: 0.95, neck: 0.55, shoulders: 1.3, arms: 0.92, legs: 0.86, hips: 1.18, hands: 1.0, feet: 1.0, belly: 1, muscle: 1, head: 0.2, bindArm: 0.2, face: 'dot', armsOut: 0.03, looks: { skin: 0xf0c08a, shirt: 0xf26b38, pants: 0x2f3440, shoes: 0xf5f3ee, hair: 0x8a2f4a, accent: 0xffffff, eye: 0x1b1b22 } },
    stick: { name: 'Stick figure', note: 'Nothing but the motion', kind: 'stick', scale: 1, torso: 1, neck: 1, shoulders: 0.72, arms: 1, legs: 1.02, hips: 0.62, hands: 1, feet: 1.05, belly: 1, muscle: 1, head: 0.13, bindArm: 0.6, face: 'none', looks: { skin: 0x1b1d24, shirt: 0x1b1d24, pants: 0x1b1d24, shoes: 0x1b1d24, hair: 0x1b1d24, accent: 0x1b1d24, eye: 0 } }
  };
  F.ORDER = ['dummy', 'hero', 'runner', 'cartoon', 'chibi', 'brute', 'kid', 'bean', 'clay', 'ink', 'robot', 'blocks', 'stick'];

  F.make = function (style, prop, looks) {
    var d = STY[style], p = props(prop), s = {}, k; for (k in d) s[k] = d[k]; ['torso', 'neck', 'shoulders', 'arms', 'legs', 'hips', 'hands', 'feet', 'head'].forEach(function (n) { s[n] = d[n] * p[n]; }); s.scale = d.scale * p.height; s.legs *= 1; s.shoulders *= Math.pow(p.muscle, 0.2) * Math.pow(p.belly, 0.12); s.hips *= Math.pow(p.belly, 0.15);
    var L = {}; for (k in d.looks) L[k] = d.looks[k]; for (k in looks || {}) L[k] = looks[k];
    var R = rest(s), fig = new Figure(), D = new Draft(R, d.bindArm); fig.style = style; fig.spec = d;
    ({ dummy: dummy, robot: robot, blocks: blocks, stick: stick }[d.kind] || person)(D, s, p, d);
    fig.body = MK.body(R, { armsOut: (d.armsOut || 0) / m.RAD * 0 + (d.armsOut || 0) * 40 + Math.max(0, p.belly - 1) * 14 + Math.max(0, p.muscle - 1) * 9, stance: (d.stance || 0) + Math.max(0, p.muscle - 1) * 0.03 + Math.max(0, p.belly - 1) * 0.015, mass: (d.mass || 1) * p.height * p.height * p.belly });
    fig.bones = []; var inv = []; for (var j = 0; j < NB; j++) { var b = new T.Bone(); b.name = BONES[j]; b.matrixAutoUpdate = false; fig.bones.push(b); inv.push(new T.Matrix4().compose(new T.Vector3().fromArray(D.bind.X[j]), new T.Quaternion().fromArray(D.bind.G[j]), new T.Vector3(1, 1, 1)).invert()); } fig.skel = new T.Skeleton(fig.bones, inv);
    fig.looks = L; D.build().forEach(function (g) { var mt = material(g.slot, L, d); fig.addSkin(g.geo, mt); if (d.mat === 'ink') outline(fig, g.geo, 0.0065 * s.scale); });
    fig.headR = s.head * s.scale; if (d.face && d.face !== 'none') faceOn(fig, D, s, d, L);
    (D.trails || []).forEach(function (t) { fig.trails.push(new Trail(fig, t, material(t.slot || 'hair', L, d))); }); fig.height = D.bind.X[B.head][1] + s.head * s.scale * 1.95; return fig;
  };

  function material(slot, L, d) {
    var c = L[slot] === undefined ? (slot === 'sole' ? 0xf4f1ea : L.accent) : L[slot], q = { color: col(c), vertexColors: true, roughness: 0.62, metalness: 0 };
    if (d.mat === 'ink') { var g = ink(); return new T.MeshToonMaterial({ color: col(c), gradientMap: g }); }
    if (d.kind === 'stick') return new T.MeshStandardMaterial({ color: col(c), roughness: 0.5 });
    if (d.mat === 'clay') { q.roughness = 0.82; q.bumpMap = prints(); q.bumpScale = 1.6; }
    if (slot === 'skin') q.roughness = 0.55; if (slot === 'shirt' || slot === 'pants') q.roughness = d.kind ? 0.5 : 0.86; if (slot === 'shoes') q.roughness = 0.42; if (slot === 'hair') q.roughness = 0.5; if (d.kind === 'robot') { q.roughness = slot === 'pants' || slot === 'shoes' ? 0.45 : 0.3; q.metalness = slot === 'pants' ? 0.5 : 0.1; }
    var mt = new T.MeshStandardMaterial(q); rim(mt, slot === 'skin' ? 0.22 : 0.14, d.mat === 'clay'); return mt;
  }
  // a little light round the edges, warmer on skin; clay gets its thumbprints projected from the sides, as it has no texture map
  function rim(mt, k, clay) {
    mt.onBeforeCompile = function (s) {
      if (clay) { s.uniforms.uPrint = { value: prints() }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vObj;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvObj = position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vObj; uniform sampler2D uPrint;'); }
      s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', (clay ? 'float pr = (texture2D(uPrint, vObj.xy * 3.1).r + texture2D(uPrint, vObj.zy * 3.1 + 0.37).r) * 0.5; outgoingLight *= 0.8 + 0.4 * pr;\n' : '') + 'float rm = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 3.0); outgoingLight += diffuseColor.rgb * rm * ' + (k * 2).toFixed(3) + ';\n#include <opaque_fragment>');
    };
    if (clay) { mt.bumpMap = null; } mt.customProgramCacheKey = function () { return 'mkrim' + k + clay; };
  }
  var _ink, _prints;
  function ink() { if (_ink) return _ink; _ink = new T.DataTexture(new Uint8Array([120, 120, 120, 255, 190, 190, 190, 255, 255, 255, 255, 255]), 3, 1, T.RGBAFormat); _ink.magFilter = _ink.minFilter = T.NearestFilter; _ink.needsUpdate = true; return _ink; }
  function prints() {
    if (_prints) return _prints; var c = document.createElement('canvas'), n = 512, x, i, k, r; c.width = c.height = n; x = c.getContext('2d'); x.fillStyle = '#8a8a8a'; x.fillRect(0, 0, n, n); r = function (a) { return MK.math.clamp(Math.abs(Math.sin(a * 91.7 + 3.1) * 43758.5) % 1, 0, 1); };
    for (i = 0; i < 90; i++) { var X = r(i) * n, Y = r(i + 100) * n, a = r(i + 200) * 6.3, w = 26 + r(i + 300) * 30; [[0, 0], [n, 0], [0, n], [-n, 0], [0, -n]].forEach(function (o) { x.save(); x.translate(X + o[0], Y + o[1]); x.rotate(a); x.globalAlpha = 0.18; x.fillStyle = r(i + 400) > 0.5 ? '#ffffff' : '#303030'; x.beginPath(); x.ellipse(0, 0, w, w * 0.7, 0, 0, 7); x.fill(); if (i % 3 === 0) { x.globalAlpha = 0.16; x.strokeStyle = '#1a1a1a'; x.lineWidth = 1.5; for (k = 4; k < w * 0.8; k += 5) { x.beginPath(); x.ellipse(0, 0, k, k * 0.72, 0, 0, 7); x.stroke(); } } x.restore(); }); }
    _prints = new T.CanvasTexture(c); _prints.wrapS = _prints.wrapT = T.RepeatWrapping; return _prints;
  }
  function outline(fig, geo, w) { var o = new T.MeshBasicMaterial({ color: col(0x14161f), side: T.BackSide }); o.onBeforeCompile = function (s) { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normal * ' + w.toFixed(5) + ';'); }; o.customProgramCacheKey = function () { return 'mkline' + w.toFixed(5); }; var k = fig.addSkin(geo, o); k.castShadow = false; k.receiveShadow = false; }

  // ---------------------------------------------------------------- a person, drawn
  function person(D, s, p, d) {
    var S = s.scale, mu = p.muscle, be = p.belly, hp = p.hips, sh = p.shoulders, tr = p.torso, fine = Math.min(1, 0.55 + 0.45 * S), h = s.head * S, r = function (v) { return v * S * mu; }, X = D.bind.X, R = D.R, HS = d.headShape, sd = ['L', 'R'];
    // head: skull, jaw and cheeks, ears, nose
    var hy = h * 0.86, hz = h * 0.1, hx = HS[0] * h, hh = HS[1] * h, hd = HS[2] * h, big = d.head > 0.15;
    D.hc = [0, hy, hz]; D.hr = [hx, hh, hd];
    if (d.bean) {
      // one bean from the hips to the top of the head
      var top = X[B.head][1] + h * 0.75 - X[0][1], w = 0.215 * S * Math.pow(be, 0.7); D.part('skin', { cell: 0.016 * fine, k: 0.06 * S, soft: 0.05 * S });
      D.egg('hips', [0, 0.03 * S, 0], [w * 1.02, 0.17 * S, w * 0.92]).egg('spine', [0, 0.03 * S, 0], [w * 1.06, 0.19 * S, w * 0.96], { k: 0.1 * S }).egg('chest', [0, 0.05 * S, 0], [w * 1.03, 0.2 * S, w * 0.94], { k: 0.1 * S }).egg('upperChest', [0, 0.08 * S, 0.0], [w * 0.99, 0.2 * S, w * 0.92], { k: 0.1 * S }).egg('head', [0, h * 0.18, 0.012 * S], [w * 0.95, h * 1.02, w * 0.9], { k: 0.12 * S });
      sd.forEach(function (q) { D.limb('upperArm' + q, 'foreArm' + q, r(s.arm), r(s.elbow), { from: -0.25 }).limb('foreArm' + q, 'hand' + q, r(s.fore), r(s.wrist), { k: 0.01 * S }); }); sd.forEach(function (q) { D.part('skin', { cell: 0.013 * fine, k: 0.03 * S, soft: 0.03 * S }); D.limb('thigh' + q, 'shin' + q, r(s.thigh), r(s.knee), { from: -0.2 }).limb('shin' + q, 'foot' + q, r(s.calf), r(s.shank), { k: 0.01 * S }); });
      D.hc = [0, h * 0.28, 0.012 * S]; D.hr = [w * 0.95, h * 0.9, w * 0.9]; shoes(D, s, d, S, mu); handsOf(D, s, d, S, 'skin');
      D.part('accent', { cell: 0.012 * fine, k: 0.02 * S, soft: 0.05 * S }); D.egg('spine', [0, 0.07 * S, w * 0.5], [w * 0.8, 0.23 * S, w * 0.62], { ghost: 1 }); D.egg('hips', [0, 0.03 * S, 0], [w, 0.17 * S, w * 0.9], { only: 1 }).egg('chest', [0, 0.05 * S, 0], [w, 0.2 * S, w * 0.94], { only: 1 }); return;
    }
    D.part('skin', { cell: m.clamp(h / 17, 0.0058, 0.012), k: h * 0.3, soft: h * 0.14 });
    D.egg('head', [0, hy + h * 0.1, hz - h * 0.06], [hx, hh * 0.92, hd]);
    if (big) D.egg('head', [0, hy - h * 0.34, hz + h * 0.06], [hx * 0.84, hh * 0.56, hd * 0.82], { k: h * 0.5 }); else D.egg('head', [0, hy - h * 0.42, hz + h * 0.2], [hx * 0.72, hh * 0.52, hd * 0.68], { k: h * 0.42 }).ball('head', [0, hy - h * 0.78, hz + h * 0.52], h * 0.2, { k: h * 0.3 }).egg('head', [0, hy + h * 0.24, hz + h * 0.62], [hx * 0.66, h * 0.16, h * 0.2], { k: h * 0.25 });
    sd.forEach(function (q, i) { var g = i ? -1 : 1; D.egg('head', [g * hx * 0.98, hy - h * 0.06, hz - h * 0.12], [h * 0.09, h * 0.2, h * 0.13], { k: h * 0.08, rot: m.qaxis(0, 1, 0, g * 0.35) }); });
    if (big) D.ball('head', [0, hy - h * 0.12, hz + hd * 0.99], h * 0.11, { k: h * 0.08 }); else D.cone('head', [0, hy + h * 0.1, hz + hd * 0.86], [0, hy - h * 0.2, hz + hd * 1.1], h * 0.07, h * 0.115, { k: h * 0.14 });
    D.cone('neck', [0, -0.05 * S, -0.012 * S], [0, R[B.head][1] + h * 0.2, R[B.head][2] * 0.4], s.neckR * S * Math.pow(mu, 0.7) * 1.08, s.neckR * S * Math.pow(mu, 0.7), { k: h * 0.2 });
    hair(D, d.hair, h, hx, hh, hd, hy, hz, S);
    // the top
    var ch = d.chest, wa = d.waist, pe = d.pelvis, cy = R[B.neck][1], cell = 0.0125 * m.clamp(S, 0.7, 1.25), bk = Math.pow(be, 0.45), cm = Math.pow(mu, 0.55) * Math.pow(sh, 0.8), top2 = d.sleeve;
    D.part('shirt', { cell: cell, k: 0.05 * S, soft: 0.035 * S, floor: X[0][1] + (d.hem === undefined ? -0.02 : d.hem) * S });
    D.egg('hips', [0, 0.02 * S * tr, 0.002 * S], [Math.max(pe[0] * S * hp * 1.09 * Math.pow(be, 0.3), R[B.thighL][0] + s.thigh * r(1) * 1.13), 0.15 * S * tr, pe[2] * S * Math.pow(hp, 0.5) * 1.16 * Math.pow(be, 0.4)]);
    D.egg('spine', [0, 0.05 * S * tr, 0.006 * S + (be > 1 ? (be - 1) * 0.05 * S : 0)], [wa[0] * S * be, wa[1] * S * tr, wa[2] * S * be], { k: 0.08 * S }); D.egg('chest', [0, 0.05 * S * tr, 0.004 * S], [(ch[0] * 0.4 + wa[0] * 0.5) * S * (cm + be) / 2, 0.14 * S * tr, (ch[2] * 0.5 + wa[2] * 0.48) * S * (cm + bk) / 2], { k: 0.09 * S });
    D.egg('upperChest', [0, 0.035 * S * tr, 0.008 * S], [ch[0] * S * cm, ch[1] * S * tr, ch[2] * S * Math.pow(mu, 0.6)], { k: 0.09 * S });
    D.cone('upperChest', [0, cy * 0.66, -0.006 * S], [0, cy * 0.86, -0.002 * S], s.neckR * S * 1.5, s.neckR * S * 1.2, { k: 0.05 * S });
    sd.forEach(function (q, i) {
      var g = i ? -1 : 1, sx = Math.abs(R[B.shoulderL][0] + R[B.upperArmL][0]), sy = R[B.shoulderL][1] + R[B.upperArmL][1]; D.cone('shoulder' + q, [-g * sx * 0.3, 0.02 * S, -0.004 * S], [g * Math.abs(R[B.upperArmL][0]) * 0.94, R[B.upperArmL][1] - 0.012 * S, 0], s.neckR * S * 0.86 * Math.pow(mu, 0.6), d.delt * S * mu * 0.84, { k: 0.07 * S });
      D.cone('upperChest', [g * s.neckR * S * 0.5, cy * 0.8, -0.012 * S], [g * sx * 0.92, sy - 0.006 * S, -0.004 * S], s.neckR * S * 0.8, d.delt * S * mu * 0.72, { k: 0.05 * S });
      D.cone('upperChest', [g * ch[0] * S * cm * 0.56, -0.03 * S * tr, -0.012 * S], [g * sx * 0.8, sy - 0.035 * S, -0.008 * S], ch[2] * S * 0.62, d.delt * S * mu * 0.86, { k: 0.06 * S });
      if (top2 > 0) { D.egg('upperArm' + q, [g * 0.032 * S, -0.012 * S, 0], [0.078 * S, d.delt * S * mu, d.delt * S * mu * 1.04], { k: 0.05 * S }); D.limb('upperArm' + q, 'foreArm' + q, r(s.arm) * 1.1, m.lerp(s.arm, s.elbow, Math.min(1, top2)) * S * mu * 1.17, { to: Math.min(1, top2), k: 0.04 * S }); if (top2 > 1) D.limb('foreArm' + q, 'hand' + q, r(s.elbow) * 1.24, m.lerp(s.fore, s.wrist, Math.min(1, top2 - 1)) * S * mu * 1.32, { to: Math.min(0.93, top2 - 1), k: 0.03 * S }); }
    });
    sd.forEach(function (q, i) { D.egg('hips', [(i ? -1 : 1) * R[B.thighL][0] * 0.78, -0.018 * S, -0.032 * S], [s.thigh * r(1) * hp * 1.08, s.thigh * r(1) * 1.2, s.thigh * r(1) * 1.03], { k: 0.06 * S }); D.limb('thigh' + q, 'shin' + q, s.thigh * r(1), s.knee * r(1), { only: 1, w: 0.8 }); });
    if (d.sleeve === 2) D.part('shirt', { cell: 0.012 * m.clamp(S, 0.7, 1.2), k: 0.03 * S, soft: 0.03 * S }).cone('upperChest', [-0.055 * S, cy * 0.86, -0.07 * S], [0.055 * S, cy * 0.86, -0.07 * S], 0.052 * S, 0.052 * S).cone('upperChest', [0, cy * 0.62, -0.1 * S], [0, cy * 0.8, -0.085 * S], 0.05 * S, 0.055 * S);     // a hood
    // arms
    sd.forEach(function (q) { D.part('skin', { cell: 0.0095 * m.clamp(S, 0.65, 1.25), k: 0.02 * S, soft: 0.02 * S }); if (top2 < 1) D.limb('upperArm' + q, 'foreArm' + q, top2 > 0 ? r(s.arm) * 0.84 : d.delt * S * mu * 0.98, r(s.elbow), { from: top2 > 0 ? Math.max(0, top2 - 0.12) : 0 }); if (top2 <= 0) D.egg('upperArm' + q, [(q === 'L' ? 1 : -1) * 0.13 * S, 0.0, 0.012 * S], [0.1 * S, r(s.arm) * 1.12, r(s.arm) * 1.12], { k: 0.05 * S }); D.limb('foreArm' + q, 'hand' + q, r(s.elbow) * 0.97, r(s.fore), { to: 0.3, k: 0.006 * S }).limb('foreArm' + q, 'hand' + q, r(s.fore), r(s.wrist), { from: 0.3, to: 1.04, k: 0.006 * S }); });
    handsOf(D, s, d, S, 'skin');
    // the bottom half
    D.part('pants', { cell: cell, k: 0.045 * S, soft: 0.03 * S }); var tl = d.trouser;
    D.egg('hips', [0, 0.012 * S, 0], [pe[0] * S * hp * Math.pow(be, 0.25), pe[1] * S, pe[2] * S * Math.pow(hp, 0.5) * Math.pow(be, 0.25)]);
    sd.forEach(function (q, i) { var g = i ? -1 : 1, e = r(1); var th = -R[B.shinL][1], sn = -R[B.footL][1], hq = Math.pow(hp, 0.4); D.egg('hips', [g * R[B.thighL][0] * 0.78, -0.022 * S, -0.03 * S], [s.thigh * e * hp * 1.03, s.thigh * e * 1.1, s.thigh * e * 0.94], { k: 0.06 * S }); D.limb('thigh' + q, 'shin' + q, s.thigh * e * hq * 0.96, s.knee * e * (tl >= 1 ? 1.03 : 1.2), { k: 0.05 * S, to: tl >= 1 ? 1 : 0.92 });
      D.egg('thigh' + q, [g * 0.006 * S, -th * 0.34, 0.012 * S], [s.thigh * e * hq * 0.88, th * 0.42, s.thigh * e * hq * 0.94], { k: 0.03 * S }); if (tl >= 1) D.limb('shin' + q, 'foot' + q, s.knee * e * 1.03, s.calf * e * 0.98, { to: 0.3, k: 0.02 * S }).limb('shin' + q, 'foot' + q, s.calf * e * 0.98, s.shank * e * 1.14, { from: 0.3, to: 0.93, k: 0.02 * S }).egg('shin' + q, [g * 0.002 * S, -sn * 0.3, -s.calf * e * 0.34], [s.calf * e * 0.92, sn * 0.27, s.calf * e * 0.86], { k: 0.025 * S }); });
    if (tl < 1) { sd.forEach(function (q) { D.part('skin', { cell: 0.0105 * m.clamp(S, 0.7, 1.2), k: 0.02 * S, soft: 0.02 * S }); D.limb('thigh' + q, 'shin' + q, r(s.knee), r(s.knee) * 0.92, { from: 0.8 }).limb('shin' + q, 'foot' + q, r(s.knee) * 0.92, r(s.calf), { to: 0.35, k: 0.006 * S }).limb('shin' + q, 'foot' + q, r(s.calf), r(s.shank) * 0.95, { from: 0.35, k: 0.006 * S }).egg('shin' + q, [0, R[B.footL][1] * 0.3, -r(s.calf) * 0.32], [r(s.calf) * 0.9, -R[B.footL][1] * 0.25, r(s.calf) * 0.85], { k: 0.02 * S }); }); }
    shoes(D, s, d, S, mu);
  }
  function shoes(D, s, d, S, mu) {
    var R = D.R, a = -R[B.toeL][1], tz = R[B.toeL][2], tx = R[B.toeL][0], w = d.sole * S * Math.pow(s.feet, 0.75); 
    var f = s.feet * S, hz = -0.024 * f, step = function (q, g, slot, o, v, up) {      // the outline of a shoe; v makes it a little bigger all round
      D.part(slot, o); var gh = slot === 'sole' ? { ghost: 1 } : undefined, X = g * Math.abs(tx) * 0.9;
      D.egg('foot' + q, [0, -a + w * 0.66, hz], [w * 0.8 * v, w * 0.8 * up, w * 0.98 * v], gh).egg('foot' + q, [X * 0.55, -a + w * 0.6, (hz + tz) * 0.5], [w * 0.8 * v, w * 0.7 * up, Math.max(w, tz * 0.62) * v], gh).egg('foot' + q, [X, -a + w * 0.56, tz * 0.93], [w * 1.04 * v, w * 0.64 * up, w * 1.05 * v], gh);
      D.egg('toe' + q, [X * 0.12, w * 0.54, 0.012 * f], [w * 1.03 * v, w * 0.6 * up, w * 1.0 * v], gh).egg('toe' + q, [-X * 0.1, w * 0.5, 0.04 * f], [w * 0.88 * v, w * 0.54 * up, w * 0.86 * v], gh); };
    ['L', 'R'].forEach(function (q, i) { var g = i ? -1 : 1; step(q, g, 'shoes', { cell: 0.0088 * m.clamp(S * s.feet, 0.65, 1.3), k: 0.035 * S, soft: 0.02 * S, floor: 0.001 }, 1, 1); D.cone('foot' + q, [0, 0.016 * S, -0.008 * S], [0, -a * 0.45, -0.006 * S], s.shank * S * mu * 1.16, s.shank * S * mu * 1.12).cone('foot' + q, [0, -a * 0.42, 0.012 * S], [g * Math.abs(tx) * 0.7, -a + w * 0.62, tz * 0.8], s.shank * S * mu * 0.98, w * 0.6); });
    ['L', 'R'].forEach(function (q, i) { step(q, i ? -1 : 1, 'sole', { cell: 0.0085 * m.clamp(S * s.feet, 0.65, 1.3), k: 0.035 * S, soft: 0.02 * S, floor: 0, ceil: w * 0.4 }, 1.11, 1.45); });
  }
  function handsOf(D, s, d, S, slot) {
    var k = s.hands * S, fr = d.finger * S * Math.pow(s.hands / d.hands, 0.9), names = d.fingers === 3 ? ['index', 'middle', 'pinky'] : ['index', 'middle', 'ring', 'pinky'], fat = fr / (0.0092 * k); 
    ['L', 'R'].forEach(function (q, i) { D.part(slot, { cell: Math.max(0.0036, fr * 0.42), k: fr * 0.9, soft: fr * 0.9 });
      var g = i ? -1 : 1, th = Math.max(0.0135 * k, fr * 1.15); D.box('hand' + q, [g * 0.048 * k, -0.002 * k, -0.006 * k], [0.05 * k, th, 0.041 * k], th * 0.95); D.cone('hand' + q, [-g * 0.016 * k, 0, 0], [g * 0.03 * k, 0, 0], s.wrist * S, s.wrist * S, { k: 0.014 * k }); D.cone('hand' + q, [g * 0.012 * k, -0.006 * k, 0.02 * k], [g * 0.03 * k, -0.01 * k, 0.034 * k], 0.017 * k, 0.014 * k);
      names.forEach(function (f, n) { var fk = f === 'pinky' ? 0.86 : 1, a = f + '1' + q, b = f + '2' + q, c = f + '3' + q, tip = D.R[B[c]]; D.limb(a, b, fr * 1.12 * fk, fr * 1.05 * fk, { from: -0.15 }).limb(b, c, fr * 1.05 * fk, fr * fk).cone(c, [0, 0, 0], [tip[0] * (fat > 1.3 ? 0.55 : 0.85), tip[1] * 0.7, 0], fr * fk, fr * 0.9 * fk); });
      var t = D.R[B['thumb3' + q]]; D.limb('thumb1' + q, 'thumb2' + q, fr * 1.4, fr * 1.25).limb('thumb2' + q, 'thumb3' + q, fr * 1.25, fr * 1.15).cone('thumb3' + q, [0, 0, 0], [t[0] * 0.8, t[1] * 0.8, t[2] * 0.8], fr * 1.15, fr * 0.98);
    });
  }
  function hair(D, kind, h, hx, hh, hd, hy, hz, S) {
    if (kind === 'none') return; D.trails = D.trails || []; var H = 'head', cap = function (g, k) { D.egg(H, [0, hy + h * 0.17, hz - h * 0.12], [hx * g, hh * 0.92 * g, hd * g]); D.egg(H, [0, hy - h * 0.2, hz + h * 0.62], [hx * 0.95, hh * k, hd * 0.86], { sub: 1, k: h * 0.12 }); };
    if (kind === 'bald') { D.part('hair', { cell: h / 13, k: h * 0.05, soft: h * 0.2 }); return D.egg(H, [0, hy - h * 0.88, hz + h * 0.56], [h * 0.3, h * 0.2, h * 0.24], { ghost: 1 }); }
    D.part(kind === 'cap' ? 'hair' : 'hair', { cell: m.clamp(h / 19, 0.0056, 0.012), k: h * 0.16, soft: h * 0.2 });
    if (kind === 'cap') { cap(1.075, 0.74); D.egg(H, [0, hy + h * 0.44, hz + h * 0.98], [hx * 0.72, h * 0.07, h * 0.46], { k: h * 0.06, rot: m.qaxis(1, 0, 0, 0.16) }).ball(H, [0, hy + h * 1.12, hz - h * 0.12], h * 0.1); return; }
    if (kind === 'short') { cap(1.06, 0.78); return; }
    if (kind === 'quiff') { cap(1.055, 0.76); D.cone(H, [-hx * 0.35, hy + h * 0.84, hz + h * 0.48], [hx * 0.4, hy + h * 0.94, hz + h * 0.6], h * 0.2, h * 0.27, { k: h * 0.2 }).egg(H, [hx * 0.1, hy + h * 0.95, hz + h * 0.1], [hx * 0.7, h * 0.24, hd * 0.7], { k: h * 0.2 }); return; }
    if (kind === 'spiky') { cap(1.05, 0.76); for (var i = 0; i < 11; i++) { var a = i / 11 * 6.28 + 0.4, u = i % 2 ? 0.35 : 0.72, x = Math.sin(a) * hx * u, z = Math.cos(a) * hd * u - h * 0.1; D.cone(H, [x, hy + h * (0.95 - u * 0.4), hz + z], [x * 1.5, hy + h * (1.34 - u * 0.42), hz + z * 1.45 + h * 0.1], h * 0.2, h * 0.035, { k: h * 0.1 }); } D.cone(H, [0, hy + h * 0.9, hz], [0.05 * h, hy + h * 1.4, hz + h * 0.16], h * 0.24, h * 0.04, { k: h * 0.1 }); return; }
    if (kind === 'tuft') { cap(1.045, 0.8); [[-0.2, 1.22, 0.24, 0.12], [0.08, 1.36, 0.1, 0.13], [0.32, 1.2, -0.02, 0.11]].forEach(function (t) { D.cone(H, [t[0] * h * 0.4, hy + h * 0.9, hz], [t[0] * h, hy + h * t[1], hz + h * t[2]], h * 0.17, h * t[3] * 0.4, { k: h * 0.12 }); }); return; }
    if (kind === 'bob') { cap(1.09, 0.8); ['L', 'R'].forEach(function (q, i) { var g = i ? -1 : 1; D.cone(H, [g * hx * 0.93, hy + h * 0.1, hz - h * 0.1], [g * hx * 0.97, hy - h * 0.62, hz + h * 0.02], h * 0.26, h * 0.17, { k: h * 0.2 }); }); D.egg(H, [0, hy - h * 0.3, hz - hd * 0.62], [hx * 0.98, hh * 0.62, hd * 0.52], { k: h * 0.2 }); D.cone(H, [-hx * 0.5, hy + h * 0.6, hz + hd * 0.8], [hx * 0.5, hy + h * 0.66, hz + hd * 0.78], h * 0.17, h * 0.2, { k: h * 0.15 }); return; }
    if (kind === 'pony') { cap(1.05, 0.8); D.ball(H, [0, hy + h * 0.5, hz - hd * 1.02], h * 0.2, { k: h * 0.1 }); D.trails.push({ bone: H, at: [0, hy + h * 0.5, hz - hd * 1.18], dir: [0, -0.35, -1], n: 8, len: h * 3.1, r0: h * 0.17, r1: h * 0.03, bulge: 0.5, stiff: 0.22, drag: 0.05 }); }
  }

  // ---------------------------------------------------------------- hard bodies
  // The test dummy: a grown man's average widths and depths (metres, measured from the hip joints), as hard shells over yellow joints. `inside` is the same shape a little smaller, so every gap shows it
  function dummy(D, s, p) {
    var S = s.scale, mu = p.muscle, R = D.R, X = D.bind.X, h = s.head * S, sd = ['L', 'R'], be = p.belly, hp = p.hips, tr = s.torso, sh = s.shoulders, wide = hp * Math.pow(be, 0.2) * Math.pow(mu, 0.3), gap = 0.013 * S, lip = 0.018 * S, inn = -0.0075 * S, up = [0, 0, 0], clamp = m.clamp;
    var shell = function (o) { o = o || {}; D.dim = 0; return D.part('skin', { cell: o.cell || 0.0074 * clamp(S, 0.6, 1.3), k: o.k || 0.02 * S, soft: o.soft || 0.01, rigid: o.soft ? 0 : 1, floor: o.floor }); }, inside = function (o) { o = o || {}; D.dim = 1; return D.part('pants', { cell: o.cell || 0.0125 * clamp(S, 0.6, 1.3), k: o.k || 0.02 * S, soft: o.soft || 0.01, rigid: o.soft ? 0 : 1 }); };
    // the trunk, from the crotch to the neck
    var T0 = [[-0.125, 0.1, 0.07, 0.085], [-0.085, 0.146, 0.084, 0.114], [-0.035, 0.168, 0.092, 0.127], [0.03, 0.163, 0.093, 0.119], [0.08, 0.151, 0.091, 0.104], [0.13, 0.142, 0.088, 0.094], [0.18, 0.139, 0.088, 0.091], [0.24, 0.143, 0.094, 0.096], [0.3, 0.152, 0.103, 0.106], [0.36, 0.163, 0.11, 0.115], [0.42, 0.174, 0.112, 0.121], [0.47, 0.182, 0.106, 0.121], [0.51, 0.184, 0.092, 0.114], [0.545, 0.17, 0.076, 0.102], [0.578, 0.126, 0.062, 0.092], [0.605, 0.09, 0.054, 0.084], [0.64, 0.07, 0.05, 0.074]].map(function (r) {
      var y = r[0], a = clamp((y - 0.28) / 0.16, 0, 1), b = clamp((0.11 - y) / 0.1, 0, 1), c = Math.max(0, 1 - a - b), w = a * sh * Math.pow(mu, 0.25) + b * wide + c * be, d = a * Math.pow(mu, 0.5) * Math.pow(be, 0.3) + b * Math.pow(hp, 0.6) * Math.pow(be, 0.4) + c * be; return [y * S * (y > 0 ? tr : 1), r[1] * S * w, r[1] * S * w, r[2] * S * (d + (be > 1 ? (be - 1) * 0.35 * c : 0)), r[3] * S * d]; });
    var at = function (y) { return y * S * (y > 0 ? tr : 1); }, H = X[0], trunk = function (bone, o) { var b = X[B[bone]]; return D.loft(bone, 'up', 1, T0, o, [H[0] - b[0], H[1] - b[1], H[2] - b[2]]); }, mix = function (a, b, x) { x = clamp(x, 0, 1); return a + (b - a) * x * x * (3 - 2 * x); };
    var leg = function (x, z) { x = Math.abs(x) / S / wide; var f = -0.088 + Math.max(0, x - 0.026) * 1.02, k = -0.108 + Math.max(0, x - 0.02) * 0.62; return Math.min(0.05, mix(k, f, (z / S + 0.05) / 0.1)) * S; };      // where the pelvis ends and the thigh begins: high on the outside, low at the crotch
    var moves = function (list) { list.forEach(function (b) { var c = X[B[b[0]]], lo = at(b[1]), hi = at(b[2]); D.box(b[0], [H[0] - c[0], H[1] - c[1] + (lo + hi) / 2, H[2] - c[2]], [0.4 * S, (hi - lo) / 2, 0.4 * S], 0.001, { only: 1 }); }); }, ribs = [['chest', 0.262, 0.32], ['upperChest', 0.262, 0.66]];      // which bones carry which heights: core and shells must agree, so the core only flexes in the gaps
    inside({ soft: 0.022 * S }); trunk('spine', { n: 2.3, w: 0, grow: -0.012 * S, lo: function (x, z) { return leg(x, z) - gap * 0.6; }, hi: function () { return at(0.42); } }); moves([['hips', -0.13, 0.092], ['spine', 0.105, 0.25]].concat(ribs));
    shell().loft('hips', 'up', 1, T0, { n: 2.2, k: lip, lo: leg, hi: function (x, z) { return at(0.092) - 0.012 * S * (z > 0 ? 1 - Math.pow(x / (0.15 * S), 2) : 0); } });
    shell(); trunk('spine', { n: 2.25, k: lip, lo: function (x, z) { return at(0.092) + gap - 0.012 * S * (z > 0 ? 1 - Math.pow(x / (0.15 * S), 2) : 0); }, hi: function (x, z) { return at(0.262) - gap + arch(x, z); } });
    function arch(x, z) { return S * (z > 0 ? 0.034 * Math.exp(-Math.pow(x / (0.075 * S), 2)) : 0) * clamp(z / (0.05 * S), 0, 1); }       // the ribs part in the middle
    shell({ soft: 0.022 * S, k: 0.012 * S }); trunk('upperChest', { n: 2.35, w: 0, k: lip, lo: function (x, z) { return at(0.262) + arch(x, z); }, hi: function (x, z) { return at(0.6) - 0.3 * z; } }); moves(ribs);
    sd.forEach(function (q) { D.ball('upperArm' + q, up, 0.066 * S * mu, { sub: 1, k: lip }); });
    D.mark('upperChest', [0, at(0.405) - at(0.426), 0.02 * S], [0, 0, 1], [0, 1, 0], 0.026 * S).mark('upperChest', [0, at(0.455) - at(0.426), -0.02 * S], [0, 0, -1], [0, 1, 0], 0.026 * S);
    // neck and head
    inside({ soft: 0.03 * S, cell: 0.009 }).cone('neck', [0, -0.09 * S, -0.018 * S], [0, 0.0, 0.0], 0.06 * S * Math.pow(mu, 0.5), 0.057 * S * Math.pow(mu, 0.5)).cone('head', [0, -0.03 * S, -0.006 * S], [0, h * 0.35, h * 0.02], 0.057 * S * Math.pow(mu, 0.5), 0.052 * S * Math.pow(mu, 0.4)).ball('upperChest', [0, at(0.57) - at(0.426), -0.01 * S], 0.05 * S, { only: 1 });
    shell({ cell: clamp(h / 15, 0.006, 0.011), k: h * 0.14 }).loft('head', 'up', 1, [[-0.36, 0.26, 0.56, 0.1], [-0.2, 0.41, 0.78, 0.28], [0, 0.52, 0.85, 0.5], [0.25, 0.59, 0.865, 0.68], [0.5, 0.635, 0.865, 0.8], [0.75, 0.665, 0.85, 0.86], [1, 0.67, 0.8, 0.86], [1.3, 0.66, 0.72, 0.8]].map(function (r) { return [r[0] * h, r[1] * h, r[1] * h, r[2] * h, r[3] * h]; }), { n: 2.15, kl: h * 0.3, kh: h * 0.5, lo: function (x, z) { return h * (-0.3 + 0.34 * clamp((0.35 - z / h) / 1.1, 0, 1)); }, hi: function () { return h * 1.1; } }, [0, 0, h * 0.1]).egg('head', [0, h * 0.97, h * 0.08], [h * 0.69, h * 0.79, h * 0.87], { k: h * 0.2 });
    D.cone('head', [0, h * 1.05, h * 0.78], [0, h * 0.2, h * 0.84], h * 0.05, h * 0.1, { k: h * 0.4, ghost: 1 }); D.hc = [0, h * 0.8, h * 0.1]; D.hr = [h * 0.69, h, h * 0.86];
    sd.forEach(function (q, i) { var g = i ? -1 : 1; D.mark('head', [g * h * 0.3, h * 0.92, h * 0.12], [g, 0, 0], [0, 1, 0], 0.021 * S * s.head / 0.112); });
    // arms and legs, each row a fraction of the bone
    var rows = function (T, len, w, d) { return T.map(function (r) { return [r[0] * len, r[1] * S * w, r[2] * S * w, r[3] * S * (d || w), r[4] * S * (d || w)]; }); }, fix = function (v) { return function () { return v; }; };
    sd.forEach(function (q, i) {
      var g = i ? -1 : 1, ua = Math.abs(R[B.foreArmL][0]), fa = Math.abs(R[B.handL][0]), th = -R[B.shinL][1], sn = -R[B.footL][1], hx = Math.abs(R[B.thighL][0]), tq = mu * Math.pow(hp, 0.35);
      var UA = rows([[-0.25, 0.05, 0.042, 0.05, 0.05], [0, 0.056, 0.045, 0.054, 0.054], [0.2, 0.0565, 0.046, 0.054, 0.054], [0.4, 0.05, 0.045, 0.051, 0.05], [0.6, 0.0455, 0.0425, 0.05, 0.047], [0.8, 0.041, 0.039, 0.044, 0.042], [1, 0.037, 0.037, 0.038, 0.039], [1.1, 0.036, 0.036, 0.036, 0.038]], ua, mu), FA = rows([[-0.1, 0.036, 0.036, 0.037, 0.038], [0.05, 0.0395, 0.039, 0.042, 0.042], [0.22, 0.0435, 0.042, 0.047, 0.045], [0.38, 0.0415, 0.04, 0.045, 0.043], [0.62, 0.0345, 0.033, 0.038, 0.037], [0.85, 0.0265, 0.0255, 0.0315, 0.031], [1, 0.024, 0.023, 0.03, 0.029], [1.1, 0.023, 0.022, 0.029, 0.028]], fa, mu);
      inside().ball('shoulder' + q, [g * (Math.abs(R[B.upperArmL][0]) - 0.02 * S), R[B.upperArmL][1], R[B.upperArmL][2]], 0.0535 * S * mu); inside().ball('upperArm' + q, up, 0.05 * S * mu);
      shell().loft('upperArm' + q, 'arm', g, UA, { k: lip, lo: fix(0), hi: function (x, z) { return ua - (0.034 + 0.012 * clamp(-z / (0.04 * S * mu), 0, 1)) * S * mu; } }).ball('upperArm' + q, [0, 0.001 * S, 0], 0.0565 * S * mu).slice('upperArm' + q, [0, -0.02 * S * mu, 0], [-g * 0.62, -0.78, 0], lip); D.mark('upperArm' + q, [g * 0.035 * S, 0, 0], [0, 1, 0], [-g, 0, 0], 0.021 * S);
      inside({ cell: 0.0095 }).loft('upperArm' + q, 'arm', g, UA, { k: lip, grow: inn, lo: fix(ua * 0.6), hi: fix(ua * 1.02) }); inside({ cell: 0.0095 }).egg('foreArm' + q, up, [0.037 * S * mu, 0.036 * S * mu, 0.038 * S * mu]).loft('foreArm' + q, 'arm', g, FA, { k: lip, grow: inn, lo: fix(0), hi: fix(fa * 0.35) });
      shell().loft('foreArm' + q, 'arm', g, FA, { k: lip, lo: function (x, z) { return (0.032 + 0.012 * clamp(-z / (0.04 * S * mu), 0, 1)) * S * mu; }, hi: fix(fa - 0.02 * S) }); inside({ cell: 0.008 }).loft('foreArm' + q, 'arm', g, FA, { k: lip, grow: -0.0035 * S, lo: fix(fa * 0.75), hi: fix(fa * 1.03) }).egg('hand' + q, [g * 0.004 * S, 0, 0], [0.026 * S * mu, 0.02 * S * mu, 0.0255 * S * mu], { k: 0.01 * S });
      var tw = Math.pow(tq, 0.55) / tq, TH = rows([[-0.2, 0.078, 0.07, 0.076, 0.094], [0, 0.085, 0.08, 0.087, 0.106], [0.14, 0.087, 0.0825, 0.089, 0.098], [0.3, 0.084, 0.0785, 0.088, 0.087], [0.5, 0.0765, 0.069, 0.081, 0.0755], [0.7, 0.066, 0.0605, 0.069, 0.0645], [0.86, 0.0585, 0.056, 0.0605, 0.0575], [1, 0.0545, 0.0535, 0.057, 0.0535], [1.1, 0.053, 0.053, 0.055, 0.053]].map(function (r) { var v = mix(tw, 1, (r[0] + 0.05) / 0.45); return [r[0], r[1] * v, r[2] * v, r[3] * v, r[4] * v]; }), th, tq), SH = rows([[-0.1, 0.053, 0.053, 0.052, 0.05], [0.04, 0.0535, 0.053, 0.053, 0.0525], [0.15, 0.054, 0.054, 0.0505, 0.063], [0.28, 0.0545, 0.0555, 0.047, 0.0735], [0.42, 0.0505, 0.052, 0.0445, 0.069], [0.62, 0.0415, 0.0415, 0.041, 0.051], [0.8, 0.0345, 0.034, 0.0375, 0.04], [0.93, 0.0325, 0.032, 0.0365, 0.038], [1.05, 0.033, 0.0325, 0.038, 0.041]], sn, mu), knee = function (x, z) { return S * mu * (0.022 + 0.034 * mix(0, 1, z / (0.05 * S * mu)) * clamp(1 - Math.pow(x / (0.075 * S * mu), 2), 0, 1)); };
      shell().loft('thigh' + q, 'leg', g, TH, { k: lip, lo: function (x, z) { return gap - leg(hx + x, z); }, hi: function (x, z) { return th - knee(x, z); } }); inside().loft('thigh' + q, 'leg', g, TH, { k: lip, grow: inn * 1.4, lo: fix(0.02 * S), hi: fix(0.24 * th) }).ball('thigh' + q, [0, 0, 0.002 * S], 0.077 * S * tq * tw);
      inside().loft('thigh' + q, 'leg', g, TH, { k: lip, grow: inn, lo: fix(th * 0.72), hi: fix(th * 0.98) }).egg('thigh' + q, [0, -th, 0.002 * S], [0.049 * S * mu, 0.052 * S * mu, 0.0525 * S * mu]); inside().loft('shin' + q, 'leg', g, SH, { k: lip, grow: inn, lo: fix(0.0), hi: fix(sn * 0.3) });
      shell().loft('shin' + q, 'leg', g, SH, { k: lip, lo: knee, hi: function (x, z) { return sn - 0.012 * S; } });
      // feet: heel, instep, ball, and the toes on a joint of their own. Rows run from the back of the heel; the sole is flat
      var f = s.feet * S, an = -R[B.toeL][1], turn = Math.atan2(Math.abs(R[B.toeL][0]), R[B.toeL][2]), ball = Math.hypot(R[B.toeL][0], R[B.toeL][2]) + 0.054 * f, F0 = [[0, 0.027, 0.027, 0.04, 0.045], [0.02, 0.0315, 0.0305, 0.056, 0.045], [0.055, 0.0345, 0.0335, 0.064, 0.045], [0.09, 0.0365, 0.034, 0.053, 0.045], [0.13, 0.0415, 0.038, 0.037, 0.045], [0.17, 0.0475, 0.0435, 0.0235, 0.045], [0.2, 0.0485, 0.046, 0.016, 0.045], [0.23, 0.0455, 0.045, 0.0095, 0.045], [0.26, 0.037, 0.039, 0.005, 0.045], [0.275, 0.03, 0.032, 0.003, 0.045]].map(function (r) { return r.map(function (v) { return v * f; }); });
      inside({ cell: 0.0095 }).egg('foot' + q, [0, 0.006 * S, -0.002 * S], [0.031 * S * mu, 0.036 * S, 0.0365 * S * mu]); shell({ floor: 0.001, cell: 0.0072 }).loft('foot' + q, 'foot', g, F0, { turn: turn, k: lip, kl: 0.045 * f, lo: fix(0), hi: fix(ball - 0.004 * f) }, [-g * Math.sin(turn) * 0.054 * f, 0.032 * f - an, -Math.cos(turn) * 0.054 * f]).loft('foot' + q, 'leg', g, [[-0.03, 0.034, 0.0335, 0.039, 0.041], [0.02, 0.034, 0.0335, 0.044, 0.042], [0.06, 0.0345, 0.034, 0.056, 0.043]].map(function (r) { return [r[0] * S, r[1] * S * mu, r[2] * S * mu, r[3] * S * mu, r[4] * S * mu]; }), { k: lip, lo: fix(0.001 * S), hi: fix(0.055 * S) });
      shell({ floor: 0.001, cell: 0.0072 }).loft('toe' + q, 'foot', g, F0, { turn: turn, k: lip, kh: 0.04 * f, lo: fix(ball + 0.007 * f), hi: fix(0.272 * f) }, [-g * Math.sin(turn) * ball, 0.032 * f, -Math.cos(turn) * ball]); inside({ cell: 0.009 }).loft('foot' + q, 'foot', g, F0, { turn: turn, k: lip, grow: -0.005 * f, lo: fix(ball - 0.03 * f), hi: fix(ball + 0.02 * f) }, [-g * Math.sin(turn) * 0.054 * f, 0.034 * f - an, -Math.cos(turn) * 0.054 * f]);
    });
    D.dim = 0; handsOf(D, s, { hands: 1.05, finger: 0.0094, fingers: 4 }, S, 'skin');
  }
  function shoes2(D, s, S, slot, w) { var R = D.R, a = -R[B.toeL][1], tz = R[B.toeL][2], tx = R[B.toeL][0]; w *= S * Math.pow(s.feet, 0.75); ['L', 'R'].forEach(function (q, i) { var g = i ? -1 : 1; D.part(slot, { cell: 0.0095, k: 0.02, soft: 0.01, rigid: 1, floor: 0.001 }).cone('foot' + q, [0, -a + w, -0.03 * S * s.feet], [g * Math.abs(tx) * 0.8, -a + w * 0.9, tz * 0.8], w, w * 1.08).cone('foot' + q, [0, -0.01, 0], [0, -a * 0.6, 0], w * 0.7, w); D.part(slot, { cell: 0.0095, k: 0.02, soft: 0.01, rigid: 1, floor: 0.001 }).cone('toe' + q, [0, w * 0.86, 0.012 * S], [g * Math.abs(tx) * 0.2, w * 0.7, 0.06 * S * s.feet], w * 1.02, w * 0.78); }); }
  function handsRigid(D, s, S, slot, fr) { var k = s.hands * S; fr *= k; ['L', 'R'].forEach(function (q, i) { var g = i ? -1 : 1; D.part(slot, { cell: Math.max(0.0042, fr * 0.45), k: fr * 0.6, soft: fr, rigid: 1 }); D.box('hand' + q, [g * 0.05 * k, 0, -0.006 * k], [0.044 * k, 0.014 * k, 0.04 * k], 0.013 * k); ['index', 'middle', 'ring', 'pinky', 'thumb'].forEach(function (f) { var a = f + '1' + q, b = f + '2' + q, c = f + '3' + q, t = D.R[B[c]]; D.limb(a, b, fr * 1.1, fr).limb(b, c, fr, fr * 0.95).cone(c, [0, 0, 0], [t[0] * 0.8, t[1] * 0.8, t[2] * 0.8], fr * 0.95, fr * 0.85); }); }); }
  function robot(D, s, p) {
    var S = s.scale, mu = p.muscle, h = s.head * S, sd = ['L', 'R'], one = function (slot, k, c) { return D.part(slot, { cell: c || 0.0115, k: k === undefined ? 0.012 : k, soft: 0.01, rigid: 1 }); }, be = p.belly;
    one('skin').box('head', [0, h * 0.82, h * 0.1], [h * 0.98, h * 0.72, h * 0.74], h * 0.3); D.hc = [0, h * 0.82, h * 0.1]; D.hr = [h * 0.98, h * 0.72, h * 0.74]; one('pants', 0.01, 0.009).box('head', [0, h * 0.82, h * 0.72], [h * 0.8, h * 0.54, h * 0.16], h * 0.14, {}); sd.forEach(function (q, i) { var g = i ? -1 : 1; one('accent').cone('head', [g * h * 0.94, h * 0.82, h * 0.05], [g * h * 1.1, h * 0.82, h * 0.05], h * 0.24, h * 0.2); });
    one('accent', 0.004, 0.007).cone('head', [h * 0.5, h * 1.5, 0], [h * 0.5, h * 1.62, 0], h * 0.09, h * 0.07); D.trails = [{ bone: 'head', at: [h * 0.5, h * 1.6, 0], dir: [0.1, 1, -0.1], n: 6, len: h * 1.0, r0: h * 0.03, r1: h * 0.02, stiff: 0.75, drag: 0.06, bob: h * 0.12, slot: 'accent', up: 1 }];
    one('pants').limb('neck', 'head', 0.04 * S, 0.04 * S, { from: -0.8, to: 1.2 }); one('skin').box('upperChest', [0, 0.04 * S, 0.0], [0.175 * S * p.shoulders, 0.115 * S, 0.115 * S], 0.05 * S); one('accent', 0.004, 0.008).cone('upperChest', [0, 0.05 * S, 0.105 * S], [0, 0.05 * S, 0.122 * S], 0.038 * S, 0.034 * S); one('pants').box('chest', [0, 0.02 * S, 0], [0.095 * S * be, 0.09 * S, 0.075 * S * be], 0.03 * S); one('pants').box('spine', [0, 0.02 * S, 0], [0.088 * S * be, 0.07 * S, 0.07 * S * be], 0.03 * S); one('skin').box('hips', [0, 0.0, 0], [0.125 * S * p.hips, 0.07 * S, 0.09 * S], 0.04 * S);
    sd.forEach(function (q, i) {
      var g = i ? -1 : 1; one('accent').ball('upperArm' + q, [0, 0, 0], 0.068 * S * mu); one('pants').limb('upperArm' + q, 'foreArm' + q, 0.03 * S * mu, 0.03 * S * mu); one('skin').limb('upperArm' + q, 'foreArm' + q, 0.044 * S * mu, 0.042 * S * mu, { from: 0.35, to: 0.72 }); one('pants').ball('foreArm' + q, [0, 0, 0], 0.044 * S * mu); one('skin').limb('foreArm' + q, 'hand' + q, 0.05 * S * mu, 0.058 * S * mu, { from: 0.25, to: 0.8 });
      one('accent').ball('thigh' + q, [0, 0, 0], 0.066 * S * mu); one('pants').limb('thigh' + q, 'shin' + q, 0.036 * S * mu, 0.036 * S * mu); one('skin').limb('thigh' + q, 'shin' + q, 0.064 * S * mu, 0.056 * S * mu, { from: 0.28, to: 0.72 }); one('pants').ball('shin' + q, [0, 0, 0], 0.052 * S * mu); one('skin').limb('shin' + q, 'foot' + q, 0.056 * S * mu, 0.066 * S * mu, { from: 0.24, to: 0.78 }); one('pants').ball('foot' + q, [0, 0, 0], 0.042 * S * mu);
    }); shoes2(D, s, S, 'skin', 0.046); handsRigid(D, s, S, 'pants', 0.0125);
  }
  function blocks(D, s, p) {
    var S = s.scale, R = D.R, X = D.bind.X, h = s.head * S, mu = p.muscle, sd = ['L', 'R'], c = 0.012, r = 0.012, w = 0.082 * S * mu, one = function (slot) { return D.part(slot, { cell: c, k: 0.001, soft: 0.01, rigid: 1 }); }, tall = R[B.spine][1] + R[B.chest][1] + R[B.upperChest][1] + R[B.neck][1], tw = Math.abs(R[B.shoulderL][0] + R[B.upperArmL][0]) - w * 0.98, td = 0.1 * S * p.belly, hw = Math.abs(R[B.thighL][0]);
    one('skin').brick('head', [0, h * 0.86, h * 0.08], [h * 0.84, h * 0.84, h * 0.8], r * 1.6); D.hc = [0, h * 0.86, h * 0.08]; D.hr = [h * 0.84, h * 0.84, h * 0.8]; one('hair').brick('head', [0, h * 1.44, h * 0.0], [h * 0.9, h * 0.34, h * 0.9], r * 1.6, {}).brick('head', [0, h * 0.95, -h * 0.55], [h * 0.9, h * 0.6, h * 0.32], r * 1.6);
    one('shirt').brick('upperChest', [0, tall * 0.1, 0], [tw, tall * 0.3, td], r); one('shirt').brick('chest', [0, 0.02 * S, 0], [tw * 0.985, tall * 0.17, td * 0.985], r); one('shirt').brick('spine', [0, 0, 0], [tw * 0.97, tall * 0.17, td * 0.97], r); one('pants').brick('hips', [0, 0.015 * S, 0], [tw * 0.985, 0.075 * S, td * 0.985], r);
    sd.forEach(function (q, i) { var g = i ? -1 : 1, ua = Math.abs(R[B.foreArmL][0]), fa = Math.abs(R[B.handL][0]), th = -R[B.shinL][1], sn = -R[B.footL][1], a = -R[B.toeL][1]; one('shirt').brick('upperArm' + q, [g * (ua * 0.5 - 0.02 * S), 0, 0], [ua * 0.5 + 0.045 * S, w * 0.98, w * 0.98], r); one('skin').brick('foreArm' + q, [g * (fa * 0.5 + 0.0 * S), 0, 0], [fa * 0.5 + 0.035 * S, w * 0.93, w * 0.93], r); one('skin').brick('hand' + q, [g * 0.05 * S * s.hands, 0, 0], [0.05 * S * s.hands, w * 0.97, w * 0.97], r); one('pants').brick('thigh' + q, [0, -th * 0.5 + 0.01, 0], [hw * 0.96, th * 0.5 + 0.03 * S, td * 0.92], r); one('pants').brick('shin' + q, [0, -sn * 0.48, 0], [hw * 0.92, sn * 0.5 + 0.02 * S, td * 0.88], r); one('shoes').brick('foot' + q, [0, -a * 0.52, 0.018 * S], [hw * 0.965, a * 0.48, td * 1.08], r); });
  }
  function stick(D, s, p) {
    var S = s.scale, r = 0.019 * S * p.muscle, h = s.head * S, a = -D.R[B.toeL][1]; D.part('skin', { cell: 0.0085, k: 0.012, soft: 0.02 * S }); D.limb('hips', 'spine', r, r).limb('spine', 'chest', r, r).limb('chest', 'upperChest', r, r).limb('upperChest', 'neck', r, r).limb('neck', 'head', r, r, { to: 1.6 });
    ['L', 'R'].forEach(function (q) { D.limb('hips', 'thigh' + q, r, r).limb('upperChest', 'shoulder' + q, r, r, { from: 0.6 }).limb('shoulder' + q, 'upperArm' + q, r, r).limb('upperArm' + q, 'foreArm' + q, r, r).limb('foreArm' + q, 'hand' + q, r, r).cone('hand' + q, [0, 0, 0], [(q === 'L' ? 1 : -1) * 0.075 * S * s.hands, 0, 0], r * 1.05, r).limb('thigh' + q, 'shin' + q, r, r).limb('shin' + q, 'foot' + q, r, r, { to: 1 + (a - r) / 0.4 * 0.0 }).limb('foot' + q, 'toe' + q, r, r, { to: 0.84 }).cone('toe' + q, [0, r, -0.01], [0, r, 0.06 * S * s.feet], r, r); });
    D.part('skin', { cell: 0.012, k: 0.01, soft: 0.02 }).ball('head', [0, h * 0.86, h * 0.05], h); D.hc = [0, h * 0.86, h * 0.05]; D.hr = [h, h, h];
  }

  // ---------------------------------------------------------------- faces: drawn on a canvas that is wrapped onto the front of the head
  function faceOn(fig, D, s, d, L) {
    var c = D.hc, r = D.hr, j = B.head, S = s.scale, prims = D.parts.filter(function (p) { return p.slot === 'skin' || (d.kind === 'robot' && p.slot === 'pants'); })[d.kind === 'robot' ? 0 : 0].prims.filter(function (p) { return p.b === j; }), n = 22, wide = d.face === 'led' ? 0.72 : 0.8, tall = d.face === 'led' ? 0.62 : 0.78, inv, P = [], U = [], N = [], X = [], ok = [], i, k;
    if (d.kind === 'robot') prims = D.parts.reduce(function (a, p) { return a.concat(p.prims.filter(function (q) { return q.b === j && (p.slot === 'pants' || p.slot === 'skin'); })); }, []);
    var f = field(prims), G = D.bind.G[j], O = D.bind.X[j], lift = 0.0016 * Math.max(0.6, S), dn = d.bean ? 0.0 : d.head > 0.15 ? -0.1 : -0.12;
    for (k = 0; k <= n; k++) for (i = 0; i <= n; i++) {
      var u = i / n * 2 - 1, v = k / n * 2 - 1, x = O[0] + c[0] + u * r[0] * wide, y = O[1] + c[1] + (v * tall + dn) * r[1], z = O[2] + c[2] + r[2] * 1.7, hit = false, q; for (q = 0; q < 40; q++) { var e = f(x, y, z); if (e < 0.0004) { hit = true; break; } z -= e * 0.9; if (z < O[2] + c[2] - r[2] * 0.2) break; }
      e = 0.002; var nx = f(x + e, y, z) - f(x - e, y, z), ny = f(x, y + e, z) - f(x, y - e, z), nz = f(x, y, z + e) - f(x, y, z - e), l = Math.hypot(nx, ny, nz) || 1; ok.push(hit); P.push(x + nx / l * lift - O[0], y + ny / l * lift - O[1], z + nz / l * lift - O[2]); N.push(nx / l, ny / l, nz / l); U.push(i / n, k / n);
    }
    for (k = 0; k < n; k++) for (i = 0; i < n; i++) { var a = i + k * (n + 1), b = a + 1, g = a + n + 1, h = g + 1; if (ok[a] && ok[b] && ok[g] && ok[h]) X.push(a, b, h, a, h, g); }
    var geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); geo.setIndex(X);
    var face = fig.face = new Face(d, L, r[0] * wide / (r[1] * tall)), mt = d.face === 'led' ? new T.MeshBasicMaterial({ map: face.tex, transparent: true, depthWrite: false }) : new T.MeshStandardMaterial({ map: face.tex, transparent: true, roughness: 0.35, depthWrite: false }); mt.polygonOffset = true; mt.polygonOffsetFactor = -2; mt.polygonOffsetUnits = -2; var o = new T.Mesh(geo, mt); o.renderOrder = 2; o.frustumCulled = false; fig.attach(o, 'head');
  }
  function Face(d, L, asp) { this.d = d; this.L = L; this.asp = asp; this.c = document.createElement('canvas'); this.c.width = this.c.height = 384; this.x = this.c.getContext('2d'); this.tex = new T.CanvasTexture(this.c); if (T.sRGBEncoding !== undefined) this.tex.encoding = T.sRGBEncoding; this.tex.anisotropy = 4; this.key = ''; this.set({ blink: 0, brow: 0, mouth: 0, squint: 0, smile: 0.2, lookX: 0, lookY: 0 }); }
  Face.prototype.dispose = function () { this.tex.dispose(); };
  function css(h) { return '#' + ('000000' + h.toString(16)).slice(-6); }
  function shade(h, k) { var c = new T.Color(h); return 'rgb(' + [c.r, c.g, c.b].map(function (v) { return Math.round(m.clamp(v * k, 0, 1) * 255); }).join(',') + ')'; }
  Face.prototype.set = function (f) {
    var q = function (v) { return Math.round(v * 14); }, key = [q(f.blink), q(f.brow), q(f.mouth), q(f.squint), q(f.smile), q(f.lookX), q(f.lookY)].join(); if (key === this.key) return; this.key = key;
    var x = this.x, W = 384, d = this.d, L = this.L, a = this.asp, dot = d.face === 'dot', led = d.face === 'led', big = d.head > 0.15; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W, W);
    // drawn in units where 1 is half the patch's height, y down; x is widened or narrowed so circles stay round on the head
    x.translate(W / 2, W / 2); x.scale(W / 2 / a, W / 2); x.lineCap = x.lineJoin = 'round'; var pad = 0, ink = led ? css(L.eye) : '#241a1c', s, i, ex = (dot ? 0.4 : led ? 0.42 : big ? 0.36 : 0.35) * Math.min(1.15, a), ey = led ? -0.1 : dot ? 0.02 : big ? -0.12 : -0.13, open = m.clamp(1 - f.blink * 1.1 - f.squint * 0.55, 0, 1), rx = dot ? 0.1 : led ? 0.12 : big ? 0.215 : 0.15, ry = dot ? 0.165 : led ? 0.2 : big ? 0.29 : 0.12;
    if (led) { x.shadowColor = ink; x.shadowBlur = 16; }
    for (i = -1; i < 2; i += 2) {
      x.save(); x.translate(i * ex, ey); 
      if (dot || led) { if (open < 0.18) { x.strokeStyle = ink; x.lineWidth = 0.055; x.beginPath(); x.moveTo(-rx * 1.2, 0); x.quadraticCurveTo(0, f.squint > 0.5 ? -0.09 : 0.07, rx * 1.2, 0); x.stroke(); } else { x.translate(f.lookX * 0.06, -f.lookY * 0.05); x.fillStyle = ink; x.beginPath(); if (led) round(x, -rx, -ry * open, rx * 2, ry * 2 * open, 0.07); else x.ellipse(0, 0, rx, ry * open, 0, 0, 7); x.fill(); if (dot) { x.fillStyle = '#fff'; x.beginPath(); x.ellipse(-0.03, -ry * 0.42 * open, 0.036, 0.046 * open, 0, 0, 7); x.fill(); } } }
      else {
        var o = Math.max(open, 0.02); if (o > 0.13) {
          x.save(); x.beginPath(); x.ellipse(0, 0, rx, ry * o, 0, 0, 7); x.fillStyle = '#fdfdfb'; x.fill(); x.clip(); x.translate(f.lookX * rx * 0.45 - i * rx * 0.12, -f.lookY * ry * 0.4 + ry * 0.04); s = big ? 0.115 : 0.098; x.fillStyle = css(L.eye); x.beginPath(); x.arc(0, 0, s, 0, 7); x.fill(); x.fillStyle = '#120e12'; x.beginPath(); x.arc(0, 0, s * 0.56, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(-s * 0.35, -s * 0.42, s * 0.27, 0, 7); x.fill(); x.restore();
          x.strokeStyle = '#2a1b18'; x.lineWidth = big ? 0.034 : 0.04; x.beginPath(); x.ellipse(0, 0, rx, ry * o, 0, PI * 1.04, PI * 1.96); x.stroke(); if (!big) { x.lineWidth = 0.014; x.globalAlpha = 0.5; x.beginPath(); x.ellipse(0, 0, rx, ry * o, 0, 0.25, PI - 0.25); x.stroke(); x.globalAlpha = 1; }
        } else { x.strokeStyle = '#2a1b18'; x.lineWidth = 0.036; x.beginPath(); x.moveTo(-rx, 0); x.quadraticCurveTo(0, big ? 0.1 : 0.06, rx, 0); x.stroke(); }
      }
      x.restore();
      if (!led) { x.save(); x.translate(i * ex * 1.02, ey - ry - (dot ? 0.1 : big ? 0.1 : 0.115) + f.brow * 0.07); x.rotate(i * f.brow * 0.42); x.strokeStyle = dot ? ink : d.hair === 'bald' ? '#2a3420' : shade(L.hair, 0.75); x.lineWidth = dot ? 0.045 : big ? 0.07 : 0.055; x.beginPath(); x.moveTo(-rx * 0.85, 0.02); x.quadraticCurveTo(0, -0.05 + 0.03 * f.brow, rx * 0.85, 0.02); x.stroke(); x.restore(); }
      else if (Math.abs(f.brow) > 0.25) { x.save(); x.translate(i * ex, ey - ry - 0.13); x.rotate(i * f.brow * 0.4); x.fillStyle = ink; round(x, -0.14, -0.025, 0.28, 0.05, 0.02); x.fill(); x.restore(); }
    }
    // the mouth
    var my = led ? 0.42 : dot ? 0.4 : big ? 0.5 : 0.52, mw = (dot ? 0.11 : led ? 0.2 : big ? 0.24 : 0.17) * (1 + 0.25 * Math.max(0, f.smile)), op = m.clamp(f.mouth, 0, 1.2) * (dot ? 0.17 : big ? 0.24 : 0.17), sm = f.smile * (dot ? 0.07 : 0.1); x.save(); x.translate(0, my);
    if (op < 0.03) { x.strokeStyle = led ? ink : dot ? ink : (new T.Color(L.skin).g < 0.4 ? '#2a0f0c' : shade(L.skin, 0.42)); x.lineWidth = led ? 0.05 : dot ? 0.04 : 0.042; x.beginPath(); x.moveTo(-mw, -sm * 0.5); x.quadraticCurveTo(0, sm * 1.5, mw, -sm * 0.5); x.stroke(); if (!dot && !led) { x.strokeStyle = new T.Color(L.skin).g < 0.4 ? 'rgba(190,110,90,.55)' : 'rgba(150,60,50,.18)'; x.lineWidth = 0.05; x.beginPath(); x.moveTo(-mw * 0.45, sm * 0.75 + 0.055); x.quadraticCurveTo(0, sm * 1.2 + 0.07, mw * 0.45, sm * 0.75 + 0.055); x.stroke(); } }
    else { x.beginPath(); x.moveTo(-mw, -sm * 0.6 - op * 0.2); x.quadraticCurveTo(0, sm * 0.6 - op * 0.55, mw, -sm * 0.6 - op * 0.2); x.quadraticCurveTo(mw * 0.9, op * 1.15 + sm, 0, op * 1.2 + sm * 1.2); x.quadraticCurveTo(-mw * 0.9, op * 1.15 + sm, -mw, -sm * 0.6 - op * 0.2); x.closePath(); x.fillStyle = led ? ink : '#4a1518'; x.fill(); if (!led) { x.save(); x.clip(); x.fillStyle = '#d9636a'; x.beginPath(); x.ellipse(0, op * 1.25 + sm, mw * 0.62, op * 0.55, 0, 0, 7); x.fill(); if (!dot) { x.fillStyle = '#fbfaf6'; x.fillRect(-mw, -op * 0.9 - 0.05, mw * 2, op * 0.42 + 0.05 + sm * 0.2); } x.restore(); } }
    x.restore(); if (dot && d.kind !== 'blocks') { x.fillStyle = 'rgba(255,90,110,.28)'; for (i = -1; i < 2; i += 2) { x.beginPath(); x.ellipse(i * ex * 1.42, ey + 0.27, 0.11, 0.065, 0, 0, 7); x.fill(); } } this.tex.needsUpdate = true;
  };
  function round(x, a, b, w, h, r) { r = Math.min(r, w / 2, h / 2); x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }

  // ---------------------------------------------------------------- trailing parts: ponytails, aerials, tails, scarves. A chain that follows its root late
  function Trail(fig, o, mt) {
    this.o = o; this.j = B[o.bone]; var n = o.n, S = 9, i, k, X = []; this.P = []; this.O = []; this.seg = o.len / (n - 1); this.root = new T.Vector3().fromArray(o.at); this.dir = new T.Vector3().fromArray(o.dir).normalize();
    this.geo = new T.BufferGeometry(); this.S = S; this.pos = new Float32Array((n * S + 2) * 3); this.geo.setAttribute('position', new T.BufferAttribute(this.pos, 3)); this.geo.setAttribute('color', new T.BufferAttribute(new Float32Array((n * S + 2) * 3).fill(1), 3)); for (i = 0; i < n - 1; i++) for (k = 0; k < S; k++) { var a = i * S + k, b = i * S + (k + 1) % S; X.push(a, b, a + S, b, b + S, a + S); } for (k = 0; k < S; k++) { X.push(n * S, (k + 1) % S, k); X.push(n * S + 1, (n - 1) * S + k, (n - 1) * S + (k + 1) % S); } this.geo.setIndex(X); this.mesh = new T.Mesh(this.geo, mt); this.mesh.castShadow = true; this.mesh.frustumCulled = false; fig.group.add(this.mesh); if (o.bob) { this.bob = new T.Mesh(new T.SphereGeometry(o.bob, 16, 12), mt.clone()); this.bob.material.vertexColors = false; this.bob.castShadow = true; fig.group.add(this.bob); } this.fresh = true; this.gw = new T.Matrix4();
  }
  var A1 = new T.Vector3(), A2 = new T.Vector3(), A3 = new T.Vector3(), A4 = new T.Vector3(), A5 = new T.Vector3(), M1 = new T.Matrix4();
  Trail.prototype.step = function (fig, dt) {
    var o = this.o, n = o.n, i, k, M = fig.M[this.j], P = this.P, O = this.O, seg = this.seg, root = A1.copy(this.root).applyMatrix4(M).clone(), dir = A2.copy(this.dir).transformDirection(M).clone();
    // worked out in the world, so running and turning drag it
    fig.group.updateWorldMatrix(true, false); var W = fig.group.matrixWorld; root.applyMatrix4(W); dir.transformDirection(W); if (this.fresh || (P[0] && P[0].distanceTo(root) > 1.2)) { for (i = 0; i < n; i++) { P[i] = root.clone().addScaledVector(dir, seg * i); O[i] = P[i].clone(); } this.fresh = false; }
    var st = Math.max(1, Math.min(4, Math.round(dt * 120))), h = dt / st, s, G = (o.up ? 2 : 9.8) * (fig.gravity || 1); for (s = 0; s < st && h > 0; s++) {
      for (i = 1; i < n; i++) { A3.copy(P[i]); var dr = Math.pow(1 - o.drag, h * 60); P[i].x += (P[i].x - O[i].x) * dr; P[i].y += (P[i].y - O[i].y) * dr - G * h * h; P[i].z += (P[i].z - O[i].z) * dr; O[i].copy(A3); }
      P[0].copy(root); for (k = 0; k < 4; k++) for (i = 1; i < n; i++) { A3.subVectors(P[i], P[i - 1]); var l = A3.length() || 1; if (i === 1) { P[1].copy(P[0]).addScaledVector(A3.lerp(dir.clone().multiplyScalar(l), 0.5).normalize(), seg); continue; } var e = (l - seg) / l * 0.5; P[i].addScaledVector(A3, -e * (i === 1 ? 2 : 1)); if (i > 1) P[i - 1].addScaledVector(A3, e); if (i > 1 && k === 0) { A4.subVectors(P[i - 1], P[i - 2]).normalize().multiplyScalar(seg).add(P[i - 1]); P[i].lerp(A4, o.stiff * 0.25 * Math.min(1, h * 120)); } }
      for (i = 1; i < n; i++) if (P[i].y < 0.02 + W.elements[13]) P[i].y = 0.02 + W.elements[13];
    }
    M1.copy(W).invert(); var S = this.S, pos = this.pos, up = A5.set(1, 0, 0); for (i = 0; i < n; i++) { A3.subVectors(P[Math.min(n - 1, i + 1)], P[Math.max(0, i - 1)]).normalize(); var u = i / (n - 1), rad = m.lerp(o.r0, o.r1, u) * (1 + (o.bulge || 0) * Math.sin(PI * Math.min(1, u * 1.35))), sx = A4.crossVectors(up, A3).normalize().clone(), sy = A4.crossVectors(A3, sx).normalize().clone(); for (k = 0; k < S; k++) { var a = k / S * PI * 2; A4.copy(P[i]).addScaledVector(sx, Math.cos(a) * rad).addScaledVector(sy, Math.sin(a) * rad).applyMatrix4(M1); A4.toArray(pos, (i * S + k) * 3); } } A4.copy(P[0]).applyMatrix4(M1).toArray(pos, n * S * 3); A4.copy(P[n - 1]).applyMatrix4(M1).toArray(pos, (n * S + 1) * 3); this.geo.attributes.position.needsUpdate = true; this.geo.computeVertexNormals(); if (this.bob) this.bob.position.copy(A4.copy(P[n - 1]).applyMatrix4(M1));
  };
  F.Trail = Trail;

  // ---------------------------------------------------------------- a rigged model of your own
  var NAMES = {}; (function () {
    var add = function (j, list) { list.forEach(function (n) { NAMES[n.toLowerCase().replace(/[^a-z0-9]/g, '')] = j; }); };
    add('hips', ['pelvis', 'Hips', 'mixamorigHips', 'Bip01 Pelvis']); add('spine', ['spine_01', 'mixamorigSpine', 'Bip01 Spine']); add('chest', ['spine_02', 'mixamorigSpine1', 'Bip01 Spine1']); add('upperChest', ['spine_03', 'mixamorigSpine2', 'Bip01 Spine2']); add('hips', ['DEF-hips']); add('spine', ['DEF-spine.001']); add('chest', ['DEF-spine.002']); add('upperChest', ['DEF-spine.003']); add('neck', ['DEF-neck']); add('head', ['DEF-head']); add('neck', ['neck_01', 'mixamorigNeck', 'Bip01 Neck', 'neck']); add('head', ['Head', 'mixamorigHead', 'Bip01 Head']);
    [['L', 'l', 'Left', 'L'], ['R', 'r', 'Right', 'R']].forEach(function (s) {
      // Blender's Rigify names, as in Quaternius' models
      [['shoulder', 'shoulder'], ['upperArm', 'upper_arm'], ['foreArm', 'forearm'], ['hand', 'hand'], ['thigh', 'thigh'], ['shin', 'shin'], ['foot', 'foot'], ['toe', 'toe']].forEach(function (z) { add(z[0] + s[0], ['DEF-' + z[1] + '.' + s[0]]); }); ['thumb', 'index', 'middle', 'ring', 'pinky'].forEach(function (f) { for (var k = 1; k < 4; k++) add(f + k + s[0], ['DEF-' + (f === 'thumb' ? '' : 'f_') + f + '.0' + k + '.' + s[0]]); });
      var a = function (j, u, x, b) { add(j + s[0], [u + '_' + s[1], 'mixamorig' + s[2] + x, 'Bip01 ' + s[3] + ' ' + b]); }; a('shoulder', 'clavicle', 'Shoulder', 'Clavicle'); a('upperArm', 'upperarm', 'Arm', 'UpperArm'); a('foreArm', 'lowerarm', 'ForeArm', 'Forearm'); a('hand', 'hand', 'Hand', 'Hand'); a('thigh', 'thigh', 'UpLeg', 'Thigh'); a('shin', 'calf', 'Leg', 'Calf'); a('foot', 'foot', 'Foot', 'Foot'); a('toe', 'ball', 'ToeBase', 'Toe0');
      ['thumb', 'index', 'middle', 'ring', 'pinky'].forEach(function (f, i) { for (var k = 1; k < 4; k++) a(f + k, f + '_0' + k, 'Hand' + f[0].toUpperCase() + f.slice(1) + k, 'Finger' + i + (k > 1 ? k - 1 : '')); });
    });
  })();
  function minrot(a, b) { a = m.norm(a.slice()); b = m.norm(b.slice()); var c = m.cross(a, b), d = m.dot(a, b); if (d < -0.9999) return [0, 0, 1, 0]; return m.qn([c[0], c[1], c[2], 1 + d]); }
  F.fromModel = function (scene, prop, opts) {
    var fig = new Figure(), bones = {}, all = [], meshes = [], j, S, p = props(prop); opts = opts || {}; scene.updateMatrixWorld(true); scene.traverse(function (o) { if (o.isSkinnedMesh) { meshes.push(o); o.skeleton.bones.forEach(function (b) { if (all.indexOf(b) < 0) all.push(b); }); } });
    all.forEach(function (b) { var n = NAMES[b.name.toLowerCase().replace(/[^a-z0-9]/g, '')]; if (n && !bones[n]) bones[n] = b; }); var miss = BONES.slice(0, 22).filter(function (n) { return !bones[n]; }); if (miss.length) throw new Error('No bone for ' + miss.join(', '));
    var root = new T.Matrix4().copy(scene.matrixWorld).invert(), W = {}, X = {}, D = []; all.forEach(function (b) { W[b.uuid] = new T.Matrix4().multiplyMatrices(root, b.matrixWorld); }); BONES.forEach(function (n) { if (bones[n]) { var v = new T.Vector3().setFromMatrixPosition(W[bones[n].uuid]); X[n] = [v.x, v.y, v.z]; } }); var sub = function (a, b) { return [X[b][0] - X[a][0], X[b][1] - X[a][1], X[b][2] - X[a][2]]; };
    for (j = 0; j < NB; j++) D.push([0, 0, 0, 1]);
    ['L', 'R'].forEach(function (S) { var x = [S === 'L' ? 1 : -1, 0, 0], y = [0, -1, 0], u = D[B['upperArm' + S]] = minrot(x, sub('upperArm' + S, 'foreArm' + S)), f = D[B['foreArm' + S]] = m.qm([], minrot(m.qrot([], u, x), sub('foreArm' + S, 'hand' + S)), u), h = D[B['hand' + S]] = X['middle1' + S] ? m.qm([], minrot(m.qrot([], f, x), sub('hand' + S, 'middle1' + S)), f) : f; for (j = 22; j < NB; j++) if (BONES[j].slice(-1) === S) D[j] = h; var t = D[B['thigh' + S]] = minrot(y, sub('thigh' + S, 'shin' + S)); D[B['shin' + S]] = m.qm([], minrot(m.qrot([], t, y), sub('shin' + S, 'foot' + S)), t); });
    var base = [], R = [], low = 1e9; for (j = 0; j < NB; j++) { var n = BONES[j], pa = PAR[j]; if (!X[n]) { base.push(REST[j].slice()); X[n] = pa < 0 ? [0, 0, 0] : [X[BONES[pa]][0], X[BONES[pa]][1], X[BONES[pa]][2]]; continue; } base.push(pa < 0 ? X[n].slice() : m.qrot([], m.qc([], D[pa]), sub(BONES[pa], n))); }
    // proportions: bone lengths and thicknesses scaled in place
    var H = p.height, sc = fig.scale = {}, set = function (n, a, b, c) { sc[B[n]] = [a * H, b * H, c * H]; }; for (j = 0; j < NB; j++) sc[j] = [H, H, H]; R = base.map(function (r) { return [r[0] * H, r[1] * H, r[2] * H]; }); var mul = function (n, x, y, z) { var r = R[B[n]]; r[0] *= x; r[1] *= y; r[2] *= z; }, mu = p.muscle, be = p.belly;
    mul('spine', 1, p.torso, 1); mul('chest', 1, p.torso, 1); mul('upperChest', 1, p.torso, 1); mul('neck', 1, p.torso, 1); mul('head', 1, p.neck, p.neck); set('head', p.head, p.head, p.head); set('neck', Math.sqrt(mu), p.neck, Math.sqrt(mu)); set('hips', p.hips, 1, Math.sqrt(p.hips)); set('spine', be, p.torso, be); set('chest', (be + p.shoulders) / 2, p.torso, Math.sqrt(be)); set('upperChest', p.shoulders, p.torso, Math.sqrt(p.shoulders * mu));
    ['L', 'R'].forEach(function (S) { mul('shoulder' + S, p.shoulders, p.torso, 1); mul('upperArm' + S, p.shoulders, 1, 1); set('shoulder' + S, p.shoulders, Math.sqrt(mu), Math.sqrt(mu)); mul('foreArm' + S, p.arms, 1, 1); mul('hand' + S, p.arms, 1, 1); set('upperArm' + S, p.arms, mu, mu); set('foreArm' + S, p.arms, mu, mu); mul('thigh' + S, p.hips, 1, 1); mul('shin' + S, 1, p.legs, 1); mul('foot' + S, 1, p.legs, 1); set('thigh' + S, mu * Math.sqrt(p.hips), p.legs, mu * Math.sqrt(p.hips)); set('shin' + S, mu, p.legs, mu); mul('toe' + S, p.feet, p.feet, p.feet); set('foot' + S, p.feet, p.feet, p.feet); set('toe' + S, p.feet, p.feet, p.feet); set('hand' + S, p.hands, p.hands, p.hands); for (j = 22; j < NB; j++) if (BONES[j].slice(-1) === S) { mul(BONES[j], p.hands, p.hands, p.hands); set(BONES[j], p.hands, p.hands, p.hands); } });
    var dflt = F.PROPS.every(function (d) { return p[d.id] === 1; }); if (dflt) fig.scale = null; var ank = -R[B.toeL][1] + X.toeL[1] * H * p.feet;
    fig.body = MK.body(R, { ankle: ank, mass: H * H * be, armsOut: Math.max(0, be - 1) * 14 + Math.max(0, mu - 1) * 9 }); 
    var frame = function (n) { var j = B[n]; return new T.Matrix4().compose(new T.Vector3().fromArray(X[n]), new T.Quaternion().fromArray(D[j]), new T.Vector3(1, 1, 1)).invert(); }, fr = {}, rev = {}; Object.keys(bones).forEach(function (n) { rev[bones[n].uuid] = n; });
    fig.links = all.map(function (b) { var q = b, n; while (q && !(n = rev[q.uuid])) q = q.parent; n = n || 'hips'; fr[n] = fr[n] || frame(n); return { bone: b, j: B[n], C: new T.Matrix4().multiplyMatrices(fr[n], W[b.uuid]) }; });
    meshes.forEach(function (o) { o.removeFromParent(); o.position.set(0, 0, 0); o.quaternion.set(0, 0, 0, 1); o.scale.set(1, 1, 1); o.bindMode = 'detached'; o.bindMatrixInverse.identity(); o.frustumCulled = false; o.castShadow = true; o.receiveShadow = true; fig.group.add(o); fig.meshes.push(o); }); all.forEach(function (b) { b.matrixAutoUpdate = false; b.matrixWorldAutoUpdate = false; b.removeFromParent(); });
    fig.bones = all; fig.style = opts.id || 'model'; fig.headR = 0.12 * H * p.head; var v = new T.Vector3(); fig.height = (X.head[1] + 0.2) * H; return fig;
  };

  // ---------------------------------------------------------------- the realistic people, and a whole character from its text
  F.PEOPLE = { olu: ['Olu', 'Realistic, blue coveralls'], dot: ['Dot', 'Realistic, orange hoodie'], civf2: ['Kit', 'Realistic, vest and jeans'], civm2: ['Marcus', 'Realistic, blue shirt'], civm1: ['Sam', 'Realistic, polo and shorts'], civm3: ['Walter', 'Realistic, older'] };
  var HERE = document.currentScript ? document.currentScript.src.replace(/[^/]*$/, '') : 'motionkit/', raw = {};
  // any body by name, drawn or realistic: await MotionFigure.body('olu'). The realistic ones also need three's GLTFLoader and meshopt_decoder.js on the page
  F.body = function (id, prop, looks, detail) {
    if (!F.PEOPLE[id] && !STY[id]) id = 'dummy'; if (!F.PEOPLE[id]) { var d = F.DETAIL; if (detail) F.DETAIL = detail; try { var f = F.make(id, prop, looks); f.group.updateMatrixWorld(true); return Promise.resolve(f); } catch (e) { return Promise.reject(e); } finally { F.DETAIL = d; } }
    raw[id] = raw[id] || fetch(HERE + 'people/' + id + '.glb').then(function (r) { if (!r.ok) throw new Error('Could not fetch ' + id); return r.arrayBuffer(); }); raw[id].catch(function () { delete raw[id]; });
    var MD = window.MeshoptDecoder; return Promise.all([raw[id], MD && MD.ready]).then(function (a) { var l = new T.GLTFLoader(); if (MD) l.setMeshoptDecoder(MD); return new Promise(function (ok, no) { l.parse(a[0].slice(0), '', ok, no); }); }).then(function (g) { return F.fromModel(g.scene, prop, { id: id, looks: looks }); });
  };
  // var c = await MotionFigure.character(text);  scene.add(c.group);  each frame: c.actor.go(vx, vz); c.update(dt)      text: what the playground's Share button copies
  F.character = function (text, detail) {
    var c = typeof text === 'string' ? MK.character.read(text) : text, out = { name: c.name, spec: c };
    return MK.load(HERE + 'clips/').then(function () { var ids = [], add = function (x) { ids.push(typeof x === 'string' ? MK.recipe.read(x).move : x.move); }; [MK.KIT, c.kit].forEach(function (k) { for (var r in k) if (r !== 'all') [].concat(k[r]).forEach(add); }); return Promise.all([F.body(c.body, c.props, c.looks, detail)].concat(ids.filter(function (x, i) { return MK.moves[x] && ids.indexOf(x) === i; }).map(MK.need))); }).then(function (a) {
      var fig = out.fig = a[0], act = out.actor = new MK.Actor(fig.body, c.kit); out.group = fig.group;
      out.update = function (dt) { act.update(dt); fig.apply(act.pose, dt); fig.group.position.fromArray(act.pos); fig.group.rotation.y = act.yaw; }; out.dispose = function () { fig.dispose(); }; out.update(0); return out;
    });
  };
})();
