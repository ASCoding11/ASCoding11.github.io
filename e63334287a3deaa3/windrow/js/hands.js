/* Leaf Sweep: hands. Padded cloth garden gloves (each one smooth surface: soft shapes melted together, then skinned over),
   knitted cuffs and the sleeves behind them, in two poses: open, and closed round a handle. Also here: the housing the
   blower and the vacuum share. models.js builds what you hold from these, and a story's own tool gets them as
   WR.vmKit (its `model(kit, vm, scene)` in the plan). */
(function () {
  'use strict';
  var WR = window.WR, Builder = WR.Builder, lin = WR.lin, S = WR.surf, LAY = WR.kit.LAY, tone = WR.kit.tone, PI = Math.PI;
  var GLOVE = '#ece0c4', DIP = '#3f7549', CUFF = '#b8452a', TRIM = '#d9702b', SLEEVE = '#6a6b46';
  // two materials of their own: in front of the camera, and out in the garden (a story may light the garden's its own way)
  var HM = S.skin({ hand: 1 }), GM = S.skin({ hand: 1 });
  function VB() { var b = new Builder(), mesh = b.mesh; b.mesh = function (mat, two) { return mesh.call(this, mat || HM, two); }; return b; }

  /* ---------- a skin over soft shapes ----------
     limb: from a to b, ra thick at one end and rb at the other. lump: an egg with radii r, turned. k: how far each melts
     into the ones before it. skin() walks a grid of cells u metres wide and puts a point in every cell the surface passes
     through. look(x, y, z, nx, ny, nz) says what a spot is made of: [colour, picture]. */
  function limb(a, b, ra, rb, k) { var d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; return { a: a, d: d, l: d[0] * d[0] + d[1] * d[1] + d[2] * d[2] || 1e-9, ra: ra, rb: rb, k: k, m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], R: Math.sqrt(d[0] * d[0] + d[1] * d[1] + d[2] * d[2]) / 2 + Math.max(ra, rb) }; }
  function lump(c, r, k, turn) { return { c: c, r: r, k: k, m: c, R: Math.max(r[0], r[1], r[2]), E: new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(turn ? turn[0] : 0, turn ? turn[1] : 0, turn ? turn[2] : 0)).elements }; }
  function one(s, x, y, z) {
    if (s.d) { var px = x - s.a[0], py = y - s.a[1], pz = z - s.a[2], t = Math.max(0, Math.min(1, (px * s.d[0] + py * s.d[1] + pz * s.d[2]) / s.l)), qx = px - s.d[0] * t, qy = py - s.d[1] * t, qz = pz - s.d[2] * t; return Math.sqrt(qx * qx + qy * qy + qz * qz) - (s.ra + (s.rb - s.ra) * t); }
    px = x - s.c[0]; py = y - s.c[1]; pz = z - s.c[2]; var E = s.E, r = s.r, a = (px * E[0] + py * E[1] + pz * E[2]) / r[0], b = (px * E[4] + py * E[5] + pz * E[6]) / r[1], c = (px * E[8] + py * E[9] + pz * E[10]) / r[2], k0 = Math.sqrt(a * a + b * b + c * c), A = a / r[0], B = b / r[1], C = c / r[2], k1 = Math.sqrt(A * A + B * B + C * C);
    return k1 < 1e-9 ? -Math.min(r[0], r[1], r[2]) : k0 * (k0 - 1) / k1;
  }
  // the shapes that can matter within r of a spot
  function near(P, x, y, z, r) { return P.filter(function (s) { var a = x - s.m[0], b = y - s.m[1], c = z - s.m[2], q = s.R + s.k + r; return a * a + b * b + c * c < q * q; }); }
  function dist(P, x, y, z) { var d = 1; for (var i = 0; i < P.length; i++) { var e = one(P[i], x, y, z), k = P[i].k, h = Math.max(k - Math.abs(d - e), 0) / k; d = Math.min(d, e) - h * h * k * 0.25; } return d; }
  var EDGES = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  function skin(P, u, look) {
    var lo = [9, 9, 9], hi = [-9, -9, -9], i, j, k, s, q = 0; P.forEach(function (o) { for (i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], o.m[i] - o.R - 0.008); hi[i] = Math.max(hi[i], o.m[i] + o.R + 0.008); } });
    var nx = Math.ceil((hi[0] - lo[0]) / u) + 2, ny = Math.ceil((hi[1] - lo[1]) / u) + 2, nz = Math.ceil((hi[2] - lo[2]) / u) + 2, F = new Float32Array(nx * ny * nz), sy = nx, sz = nx * ny, OFF = [0, 1, sy, sy + 1, sz, sz + 1, sz + sy, sz + sy + 1], id = new Int32Array(nx * ny * nz).fill(-1), V = [], out = { p: [], n: [], c: [], u: [], l: [] };
    for (k = 0; k < nz; k++) for (j = 0; j < ny; j++) for (i = 0; i < nx;) { var v = dist(P, lo[0] + i * u, lo[1] + j * u, lo[2] + k * u), st = Math.max(1, Math.floor(Math.abs(v) / u * 0.7)); while (st-- && i < nx) { F[q++] = v; i++; } }   // (far from the surface, some way along nothing changes)
    for (k = 0; k < nz - 1; k++) for (j = 0; j < ny - 1; j++) for (i = 0; i < nx - 1; i++) {
      q = i + nx * (j + ny * k); var m = 0; for (s = 0; s < 8; s++) if (F[q + OFF[s]] < 0) m |= 1 << s; if (m === 0 || m === 255) continue; var ax = 0, ay = 0, az = 0, ct = 0;
      EDGES.forEach(function (e) { if ((m >> e[0] & 1) === (m >> e[1] & 1)) return; var va = F[q + OFF[e[0]]], t = va / (va - F[q + OFF[e[1]]]); ax += (e[0] & 1) + ((e[1] & 1) - (e[0] & 1)) * t; ay += (e[0] >> 1 & 1) + ((e[1] >> 1 & 1) - (e[0] >> 1 & 1)) * t; az += (e[0] >> 2) + ((e[1] >> 2) - (e[0] >> 2)) * t; ct++; });
      var x = lo[0] + (i + ax / ct) * u, y = lo[1] + (j + ay / ct) * u, z = lo[2] + (k + az / ct) * u, h = u * 0.35, gx, gy, gz, g, N = near(P, x, y, z, 0.03);
      for (s = 0; s < 2; s++) { var a1 = dist(N, x + h, y - h, z - h), a2 = dist(N, x - h, y - h, z + h), a3 = dist(N, x - h, y + h, z - h), a4 = dist(N, x + h, y + h, z + h); gx = a1 - a2 - a3 + a4; gy = a3 + a4 - a1 - a2; gz = a2 + a4 - a1 - a3; g = Math.sqrt(gx * gx + gy * gy + gz * gz) || 1; gx /= g; gy /= g; gz /= g; if (!s) { var d = Math.max(-u * 0.4, Math.min(u * 0.4, dist(N, x, y, z))); x -= gx * d; y -= gy * d; z -= gz * d; } }
      var o = 1; [0.004, 0.010, 0.020].forEach(function (e) { o -= Math.max(0, e - dist(N, x + gx * e, y + gy * e, z + gz * e)) / e * 0.34; });   // darker in the creases
      var L = look(x, y, z, gx, gy, gz), sh = 0.42 + 0.58 * Math.max(0, o); id[q] = V.length; V.push([x, y, z, gx, gy, gz, L[0].r * sh, L[0].g * sh, L[0].b * sh, L[1]]);
    }
    function tri(a, b, c) { var A = V[a], us = A[9] === LAY.cloth ? 9 : 4, nx2 = Math.abs(A[3]), ny2 = Math.abs(A[4]), nz2 = Math.abs(A[5]); [A, V[b], V[c]].forEach(function (v) { out.p.push(v[0], v[1], v[2]); out.n.push(v[3], v[4], v[5]); out.c.push(v[6], v[7], v[8]); out.l.push(A[9]); if (ny2 >= nx2 && ny2 >= nz2) out.u.push(v[0] * us, v[2] * us); else if (nx2 >= nz2) out.u.push(v[2] * us, v[1] * us); else out.u.push(v[0] * us, v[1] * us); }); }
    function face(a, b, c, d, flip) { a = id[a]; b = id[b]; c = id[c]; d = id[d]; if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) { tri(a, c, b); tri(a, d, c); } else { tri(a, b, c); tri(a, c, d); } }
    for (k = 1; k < nz - 1; k++) for (j = 1; j < ny - 1; j++) for (i = 1; i < nx - 1; i++) { q = i + nx * (j + ny * k); if (id[q] < 0) continue; s = F[q] < 0; if (s !== F[q + 1] < 0) face(q, q - sy, q - sy - sz, q - sz, !s); if (s !== F[q + sy] < 0) face(q, q - sz, q - 1 - sz, q - 1, !s); if (s !== F[q + sz] < 0) face(q, q - 1, q - 1 - sy, q - sy, !s); }
    return out;
  }

  /* ---------- the two poses, as a right hand in its own space ----------
     The back of the hand is up (+y), the wrist is towards +z and the thumb is on the -x side. They are meant to read as
     padded cloth gloves at a glance, never as bare hands: a colour no skin has, plump fingers with no knuckles or
     tendons, fingertips and a palm in darker cloth, and a leaf sewn on the back. */
  var CT = lin(GLOVE), CP = lin(DIP), CC = lin(CUFF), CK = tone(CC, 0.72), CR = lin(TRIM), CV = tone(CR, 0.62), LC = new THREE.Color();
  function step(a, b, v) { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); }
  function dipped(v) { return [LC.copy(CT).lerp(CP, v), LAY.cloth]; }
  // the leaf on the back of the hand, laid on the skin of shapes P: from its stem at (x, z), pointing at the fingers
  function badge(P, x, z, o) {
    var n = 9, k, a = [], b = [], m = [];
    function on(px, pz, up) { var y = 0.08, i, d; for (i = 0; i < 60 && (d = dist(P, px, y, pz)) > 1e-4; i++) y -= d * 0.8; return [px, y + up, pz]; }
    for (k = 0; k <= n; k++) { var t = k / n, w = 0.0125 * Math.pow(Math.sin(PI * Math.pow(t, 0.75)), 0.85), cz = z - t * 0.034; m.push(on(x, cz, 0.0016)); a.push(on(x - w, cz + w * 0.3, 0.0012)); b.push(on(x + w, cz + w * 0.3, 0.0012)); }
    function tri(p, q, r, c) { [p, q, r].forEach(function (v) { o.p.push(v[0], v[1], v[2]); o.n.push(0, 0.98, 0.2); o.c.push(c.r, c.g, c.b); o.u.push(v[0] * 9, v[2] * 9); o.l.push(LAY.cloth); }); }
    function quad(p, q, r, s, c) { tri(p, q, r, c); tri(p, r, s, c); }
    for (k = 0; k < n; k++) { quad(m[k], m[k + 1], a[k + 1], a[k], CR); quad(b[k], b[k + 1], m[k + 1], m[k], CR); }
    function rib(p, q, w) { var dx = q[0] - p[0], dz = q[2] - p[2], l = Math.sqrt(dx * dx + dz * dz), ux = -dz / l * w, uz = dx / l * w, e = 0.0006; quad([p[0] - ux, p[1] + e, p[2] - uz], [p[0] + ux, p[1] + e, p[2] + uz], [q[0] + ux, q[1] + e, q[2] + uz], [q[0] - ux, q[1] + e, q[2] - uz], CV); }
    var s0 = on(x + 0.001, z + 0.009, 0.0014); rib(s0, m[0], 0.0011); for (k = 0; k < n - 1; k++) rib(m[k], m[k + 1], 0.0008); if (WR.fine) [2, 4, 6].forEach(function (i) { rib(m[i], a[i + 1], 0.0006); rib(m[i], b[i + 1], 0.0006); }); return o;
  }
  // closed round a handle about 3.5 cm thick that runs along x through the middle: fingers over the top, down the front and under
  function gripGeo(u) {
    var P = [], k; P.push(lump([0, 0.024, 0.046], [0.048, 0.0215, 0.046], 0.012, [0.10, 0, 0]), lump([0.002, 0.010, 0.058], [0.043, 0.020, 0.036], 0.014), limb([0, 0.013, 0.076], [0, 0.010, 0.106], 0.034, 0.033, 0.018), lump([-0.030, 0.014, 0.052], [0.020, 0.019, 0.032], 0.014, [0, 0.35, 0]));
    for (k = 0; k < 4; k++) {
      var x = -0.0350 + k * 0.0236, l = k === 3 ? 0.93 : 1, r = k === 3 ? 0.0128 : 0.0136, s = (k - 1.5) * 0.0010, a = [x, 0.0335, 0.006], b = [x + s * 0.6, 0.0165 * l + 0.003, -0.0325 * l], c = [x + s, -0.0175 * l, -0.0320 * l], d = [x + s, -0.0285, -0.008];
      P.push(limb([x * 0.9, 0.028, 0.034], a, r, r, 0.014), limb(a, b, r, r, 0.006), limb(b, c, r, r, 0.006), limb(c, d, r, r * 0.97, 0.006));
    }
    P.push(limb([-0.036, 0.016, 0.050], [-0.0555, 0.0250, 0.018], 0.0170, 0.0155, 0.014), limb([-0.0555, 0.0250, 0.018], [-0.0520, 0.0245, -0.018], 0.0155, 0.0146, 0.008));
    return badge(P, 0.002, 0.066, skin(P, u, function (x, y, z, nx, ny, nz) { return z > 0.086 ? [CC, LAY.cloth] : dipped(Math.max(x < -0.041 && z < 0.026 ? step(0.004, -0.004, z) : step(-0.006, -0.014, z), step(-0.10, -0.45, ny))); }));
  }
  // open, palm down, the fingers apart, ready to gather. FX: where each finger starts across the hand, FAN: how far it leans out
  var FAN = [-0.17, -0.04, 0.09, 0.24]; function FX(k) { return -0.0355 + k * 0.0238; }
  function openGeo(u) {
    var P = [], k; P.push(lump([0, 0.003, 0.004], [0.047, 0.0215, 0.050], 0.012, [0.06, 0, 0]), lump([0.002, -0.002, 0.026], [0.041, 0.0195, 0.034], 0.014), limb([0, 0.001, 0.046], [0, 0, 0.078], 0.033, 0.033, 0.018), lump([-0.029, -0.002, 0.018], [0.0195, 0.018, 0.032], 0.014, [0, 0.4, 0]));
    for (k = 0; k < 4; k++) {   // (each finger is its own: they only melt together at the knuckles)
      var x = FX(k), f = FAN[k], l = [0.95, 1.05, 0.99, 0.82][k], r = k === 3 ? 0.0108 : 0.0118, a = [x, 0.005, -0.034], b = [x + f * 0.040 * l, 0.0085, -0.034 - 0.040 * l], c = [x + f * 0.076 * l, 0.0005, -0.034 - 0.074 * l];
      P.push(limb([x * 0.85, 0.004, -0.008], a, r * 1.12, r * 1.05, 0.012), limb(a, b, r * 1.05, r, 0.0035), limb(b, c, r, r * 0.94, 0.0035));
    }
    P.push(limb([-0.032, 0, 0.018], [-0.0600, -0.004, -0.010], 0.0165, 0.0142, 0.014), limb([-0.0600, -0.004, -0.010], [-0.0775, -0.012, -0.039], 0.0142, 0.0130, 0.006));
    return badge(P, 0.002, 0.026, skin(P, u, function (x, y, z, nx, ny, nz) { return z > 0.060 ? [CC, LAY.cloth] : dipped(Math.max(x < -0.050 ? step(-0.022, -0.030, z) : step(-0.076, -0.084, z), step(-0.10, -0.45, ny))); }));
  }
  var MADE = {}, SKIN = {}, HANDS = WR.HANDS = [];   // (HANDS: every glove and sleeve made, for locker.js, which dresses them)
  /* The gloves take a while to shape and are only seen in play, so hand() gives out a mesh with an empty geometry and
     leaves a job here that fills it (empty, but with every attribute a glove has, so the shaders built under the title are
     the ones used in play). game.js does them one at a time once the title is up, and whatever is left when
     play starts; anything that reads a glove's shape (locker.js) calls WR.fillHands() first. one: just the next job.
     Says whether any are left. Once all are done, a new kind of glove is shaped at once (`late`). */
  var JOBS = [], late = false;
  WR.fillHands = function (one) { while (JOBS.length) { JOBS.shift()(); if (one) break; } late = !JOBS.length; return !late; };
  function worn(mesh, pose, side) { HANDS.push({ mesh: mesh, pose: pose, side: side }); return mesh; }
  function shape(g, pose, side) {
      var k, t, o = SKIN[pose] || (SKIN[pose] = (pose === 'grip' ? gripGeo : openGeo)(WR.fine ? 0.0042 : 0.0072)), b = new Builder(), w = pose === 'grip' ? [0.086, 0.0112] : [0.060, 0.0004]; b.raw(o.p, o.n, o.c, o.u, o.l);
      b.as('cloth'); for (var RN = WR.fine ? 26 : 14, RB = WR.fine ? 0.0056 : 0.0078, k = 0; k < RN; k++) { var a = k / RN * 6.2832; b.rod(Math.cos(a) * 0.0355, w[1] + Math.sin(a) * 0.0345, w[0], Math.cos(a) * 0.0345, w[1] + Math.sin(a) * 0.0335, w[0] + 0.046, RB, RB, k % 2 ? CC : CK, 5); }   // the ribs of the cuff, and the rolled edge it starts with
      for (var ring = [], n = WR.fine ? 28 : 12, k = 0; k <= n; k++) { a = k / n * 6.2832; ring.push([Math.cos(a) * 0.0362, w[1] + Math.sin(a) * 0.0352, w[0]]); } b.pipe(ring, 0.0066, CC, WR.fine ? 8 : 5).as();
      if (side < 0) for (k = 0; k < b.p.length; k += 9) { [b.p, b.n].forEach(function (a) { a[k] = -a[k]; a[k + 3] = -a[k + 3]; a[k + 6] = -a[k + 6]; for (var i = 3; i < 6; i++) { t = a[k + i]; a[k + i] = a[k + i + 3]; a[k + i + 3] = t; } }); for (var i = 3; i < 6; i++) { t = b.c[k + i]; b.c[k + i] = b.c[k + i + 3]; b.c[k + i + 3] = t; } var q = k / 9 * 6; for (i = 2; i < 4; i++) { t = b.u[q + i]; b.u[q + i] = b.u[q + i + 2]; b.u[q + i + 2] = t; } }
      var made = b.geometry(), name; for (name in made.attributes) g.setAttribute(name, made.attributes[name]);
      g.boundingBox = g.boundingSphere = null;
  }
  function hand(pose, side, mat) {
    var g = MADE[pose + side]; if (!g) { g = MADE[pose + side] = new Builder().geometry(); JOBS.push(function () { shape(g, pose, side); }); if (late) WR.fillHands(); }
    return worn(new THREE.Mesh(g, mat || HM), pose, side);
  }
  /* An open right glove that can close: glove.close(0..1) curls the fingers down and together and the thumb in. The bend
     is worked out once, half way and all the way, as two morph targets, so closing costs the processor nothing. */
  function bend(g, much) {
    var p = g.attributes.position.array, n = g.attributes.normal.array, P = new Float32Array(p.length), N = new Float32Array(p.length), Y0 = 0.002, Z0 = -0.024, E = new THREE.Euler(), M = new THREE.Matrix4(), v = new THREE.Vector3();
    for (var i = 0; i < p.length; i += 3) {
      var x = p[i], y = p[i + 1], z = p[i + 2], a = n[i], b = n[i + 1], c = n[i + 2], fk, eg = -0.051 - Math.max(0, -0.038 - z) * 0.25, hf = 0.0003 + 0.0052 * step(-0.036, -0.020, z), th = step(eg + hf, eg - hf, x) * step(0.022, -0.016, z), mf = much * (1 - th);   // th: how far this spot is thumb (a clean cut between it and the first finger, a soft one in the web)
      if (th > 0) { E.set(-0.25 * much * th, -0.42 * much * th, 0.40 * much * th); M.makeRotationFromEuler(E); v.set(x + 0.040, y + 0.004, z - 0.008).applyMatrix4(M); x = v.x - 0.040; y = v.y - 0.004; z = v.z + 0.008; v.set(a, b, c).applyMatrix4(M); a = v.x; b = v.y; c = v.z; }
      if (th < 1 && z < -0.034) { fk = Math.max(0, Math.min(3, Math.round((x - 0.05 * (z + 0.034) + 0.0355) / (0.0238 - 0.13 * (z + 0.034))))); x -= (1 - th) * FAN[fk] * (-0.034 - z) * 0.38 * much; }   // (they come together as they close)
      if (z < Z0 && mf > 1e-3) { var K = mf / 0.085, f = Math.min(mf * 1.05, (Z0 - z) * K), past = (Z0 - z) - f / K, s = Math.sin(f), q = Math.cos(f), h = y - Y0; z = Z0 - s / K - q * past - s * h; y = Y0 - (1 - q) / K - s * past + q * h; var b2 = b * q + c * s; c = -b * s + c * q; b = b2; }
      P[i] = x; P[i + 1] = y; P[i + 2] = z; N[i] = a; N[i + 1] = b; N[i + 2] = c;
    }
    return [new THREE.BufferAttribute(P, 3), new THREE.BufferAttribute(N, 3)];
  }
  var CLOSING = null;
  // (it copies the open glove, so its shape is a job of its own, done after that one; until then it is empty, morph targets and all)
  function grabber() {
    var m = hand('open', 1), open = m.geometry, g = CLOSING;
    if (!g) {
      g = CLOSING = new THREE.BufferGeometry(); closing(g, open);
      JOBS.push(function () { closing(g, open); g.boundingBox = g.boundingSphere = null; }); if (late) WR.fillHands();
    }
    m.geometry = g; m.updateMorphTargets(); m.close = function (t) { var I = m.morphTargetInfluences; if (I) { I[0] = t < 0.5 ? t * 2 : 2 - t * 2; I[1] = t < 0.5 ? 0 : t * 2 - 1; } }; return m;
  }
  function closing(g, open) {
    for (var k in open.attributes) g.setAttribute(k, open.attributes[k]);
    var A = bend(g, 0.95), B = bend(g, 1.9); g.morphAttributes = { position: [A[0], B[0]], normal: [A[1], B[1]] };
  }
  // a tube along +z, from z to z + len
  function tube(b, x, y, z, r0, r1, len, color, seg) { b.rod(x, y, z, x, y, z + len, r0, r1, color, seg || 12); }
  /* A closed sheet of cloth: f(t, a) gives the spot at t (0 to 1, along it) and a (0 to 2 pi, round it) as [x, y, z, how
     light]. n steps along, sg round. color: one colour, or a function (t, a) that gives one. inside: seen from inside. */
  function shell(b, f, n, sg, color, us, inside) {
    var G = [], k, j, c = typeof color === 'function' ? null : lin(color); for (k = 0; k <= n; k++) { var row = []; for (j = 0; j <= sg; j++) row.push(f(k / n, (j % sg) / sg * 6.2832)); G.push(row); }
    function nor(k2, j2) { var a = G[k2][(j2 + 1) % sg], d = G[k2][(j2 - 1 + sg) % sg], e = G[Math.min(n, k2 + 1)][j2 % sg], h = G[Math.max(0, k2 - 1)][j2 % sg], ux = a[0] - d[0], uy = a[1] - d[1], uz = a[2] - d[2], vx = e[0] - h[0], vy = e[1] - h[1], vz = e[2] - h[2], X = uy * vz - uz * vy, Y = uz * vx - ux * vz, Z = ux * vy - uy * vx, l = (Math.sqrt(X * X + Y * Y + Z * Z) || 1) * (inside ? -1 : 1); return [X / l, Y / l, Z / l]; }
    var O = [[0, 0], [0, 1], [1, 1], [0, 0], [1, 1], [1, 0]]; if (inside) O = [[0, 0], [1, 1], [0, 1], [0, 0], [1, 0], [1, 1]];
    for (k = 0; k < n; k++) for (j = 0; j < sg; j++) { var cc = c || color((k + 0.5) / n, (j + 0.5) / sg * 6.2832); for (var q = 0; q < 6; q++) { var K = k + O[q][0], J = j + O[q][1], p = G[K][J], m = nor(K, J); b.put(p[0], p[1], p[2], m[0], m[1], m[2], cc, p[3], J / sg * us[0], K / n * us[1], LAY.cloth); } } return b;
  }
  // a forearm along +z from the wrist: a rolled hem, then cloth that hangs in folds
  function sleeve(b, len, color) {
    return shell(b, function (t, a) { if (!WR.fine) t = Math.pow(t, 1.8); var w = 0.0034 * Math.sin(t * 26 + Math.sin(a * 2) * 1.6 + a) + 0.0024 * Math.sin(t * 47 - a * 2 + 1), r = 0.0395 + 0.010 * Math.min(1, t * 5) + 0.006 * t + w * Math.min(1, t * 6) + (t < 0.05 ? 0.004 : 0); if (t === 0) r = 0.031; return [Math.cos(a) * r, Math.sin(a) * r * 0.95, t * len, t < 0.08 && t > 0.05 ? 0.6 : 0.80 + w * 42]; }, WR.fine ? 22 : 7, WR.fine ? 18 : 9, color || SLEEVE, [3, 6]);
  }
  /* A whole arm in its sleeve that bends: a chain of BONES along one smooth line from the wrist (at, leaving the cuff the
     way `out` points) round the elbow to the shoulder. The forearm is always `fore` long; the upper arm takes up the rest
     and is mostly out of the picture. arm.pose(at, out, side, elbow, shoulder), all in the space of its parent; side: which
     way is across the wrist. Its own place is the wrist, turned along the forearm, for what locker.js hangs there. */
  var BONES = 19, BR = 0.76;
  function reachArm() {
    var b = new Builder(), F = WR.fine; shell(b, function (t, a) {
      // narrow at the wrist, full below the elbow; the cloth creases across at the inside of the elbow and hangs in loose folds
      var el = Math.exp(-Math.pow((t - 0.47) / 0.10, 2)), w = 0.0022 * Math.sin(t * 31 + Math.sin(a * 2) * 1.5 + a) * (1 - el) + 0.0050 * el * Math.sin(t * 92 + Math.sin(a) * 1.4), r = 0.0400 + 0.0095 * step(0, 0.36, t) - 0.0025 * el + w * Math.min(1, t * 9) + (t < 0.03 ? 0.0034 : 0); if (t === 0) r = 0.031;
      return [Math.cos(a) * r, Math.sin(a) * r * 0.94, t, t < 0.055 && t > 0.03 ? 0.62 : 0.80 + w * 40];
    }, F ? 48 : 34, F ? 18 : 11, SLEEVE, [3, 6]);
    var g = b.geometry(), p = g.attributes.position, n = p.count, I = new Uint16Array(n * 4), W = new Float32Array(n * 4), bones = [], inv = [], k; for (k = 0; k < n; k++) { var z = Math.max(0, Math.min(0.99999, p.getZ(k))) * (BONES - 1), i = Math.floor(z); I[k * 4] = i; I[k * 4 + 1] = i + 1; W[k * 4] = 1 - z + i; W[k * 4 + 1] = z - i; }
    g.setAttribute('skinIndex', new THREE.BufferAttribute(I, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4));
    for (k = 0; k < BONES; k++) { var o = new THREE.Bone(); o.matrixAutoUpdate = false; bones.push(o); inv.push(new THREE.Matrix4().makeTranslation(0, 0, -k / (BONES - 1))); }
    var m = new THREE.SkinnedMesh(g, HM), all = new THREE.Group(); m.frustumCulled = false; all.add(m); bones.forEach(function (o) { all.add(o); }); m.bind(new THREE.Skeleton(bones, inv), new THREE.Matrix4());
    var P = [], q = new THREE.Vector3(), t0 = new THREE.Vector3(), t1 = new THREE.Vector3(), x = new THREE.Vector3(), y = new THREE.Vector3(), d = new THREE.Vector3(), B = new THREE.Matrix4(), turn = new THREE.Quaternion(), C = []; for (k = 0; k < 7; k++) P.push(new THREE.Vector3()); for (k = 0; k < BONES; k++) C.push(new THREE.Vector3());
    function on(a, u, out) { var v = 1 - u; return out.set(0, 0, 0).addScaledVector(P[a], v * v * v).addScaledVector(P[a + 1], 3 * v * v * u).addScaledVector(P[a + 2], 3 * v * u * u).addScaledVector(P[a + 3], u * u * u); }
    all.pose = function (at, out, side, elbow, shoulder) {
      var fore = at.distanceTo(elbow), up = elbow.distanceTo(shoulder), h = (BONES - 1) / 2, k; d.copy(elbow).sub(at).multiplyScalar(1 / fore).add(q.copy(shoulder).sub(elbow).multiplyScalar(1 / up)).normalize();
      P[0].copy(at); P[1].copy(at).addScaledVector(out, fore * 0.14); P[3].copy(elbow); P[2].copy(elbow).addScaledVector(d, -fore * 0.09); P[4].copy(elbow).addScaledVector(d, fore * 0.09); P[6].copy(shoulder); P[5].copy(shoulder).lerp(elbow, 0.35);
      for (k = 0; k < BONES; k++) { if (k <= h) on(0, k / h, C[k]); else on(3, (k - h) / h, C[k]); }
      t0.copy(out); x.copy(side).addScaledVector(t0, -side.dot(t0)).normalize();
      for (k = 0; k < BONES; k++) {
        if (k) { t1.copy(C[Math.min(BONES - 1, k + 1)]).sub(C[k - 1]).normalize(); turn.setFromUnitVectors(t0, t1); x.applyQuaternion(turn); t0.copy(t1); }
        y.crossVectors(t0, x); var len = (k < BONES - 1 ? C[k + 1].distanceTo(C[k]) : C[k].distanceTo(C[k - 1])) * (BONES - 1); d.copy(x).multiplyScalar(BR); y.multiplyScalar(BR); q.copy(t0).multiplyScalar(len); bones[k].matrix.makeBasis(d, y, q).setPosition(C[k]); bones[k].matrixWorldNeedsUpdate = true;
      }
      // what hangs at the wrist (a wide cuff) lies along the forearm, not along the hand
      t1.copy(C[5]).sub(at).normalize(); x.copy(side).addScaledVector(t1, -side.dot(t1)).normalize(); m.position.copy(at); m.quaternion.setFromRotationMatrix(B.makeBasis(x, q.crossVectors(t1, x), t1)); m.scale.set(BR, BR, (fore + up) * 0.95);
    };
    worn(m, 'arm', 0); return all;
  }
  function arm(len, mat) { var b = new Builder(); return worn(sleeve(b, len).mesh(mat || HM), 'arm', 0); }

  /* Close hand f (from grip) round a handle and lead its forearm to the elbow. at: the middle of the hand; dir: the way
     the thumb points along the handle; elbow: where the forearm ends (all THREE.Vector3 in the space f and arm share).
     A forearm made 1 m long is stretched to fit (unit: true). */
  var X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), M = new THREE.Matrix4(), FWD = new THREE.Vector3(0, 0, 1);
  function hold(f, side, at, dir, elbow, armMesh, unit) {
    X.copy(dir).normalize().multiplyScalar(-side); Z.copy(elbow).sub(at); Z.addScaledVector(X, -Z.dot(X)).normalize(); Y.crossVectors(Z, X); M.makeBasis(X, Y, Z); f.quaternion.setFromRotationMatrix(M); f.position.copy(at); if (!armMesh) return;
    armMesh.position.copy(at).addScaledVector(Y, 0.010 * f.scale.y).addScaledVector(Z, 0.112 * f.scale.z); X.copy(elbow).sub(armMesh.position); var l = X.length(); armMesh.quaternion.setFromUnitVectors(FWD, X.multiplyScalar(1 / l)); if (unit) armMesh.scale.set(1, 1, l);
  }

  // more points along a bend, so that a thick pipe through them looks round
  function smooth(pts, n) { return new THREE.CatmullRomCurve3(pts.map(function (p) { return new THREE.Vector3(p[0], p[1], p[2]); })).getSpacedPoints(WR.fine ? n : Math.round(n / 3)).map(function (p) { return [p.x, p.y, p.z]; }); }

  /* ---------- the housing of the blower and the vacuum ----------
     Its barrel lies along z (the air goes out toward -z); a loop handle stands on it, its grip at the back so a hand
     closes round it from behind. o: { shell, dark, trim } colours. Returns where the grip is and which way it points. */
  function motor(b, o) {
    var fine = WR.fine, k, m = new THREE.Matrix4().makeRotationX(-PI / 2), dark = o.dark || '#2b2c30', sh = o.shell, tr = o.trim, seg = fine ? 26 : 12; function T(prof, c) { b.turn(prof.map(function (q) { return [q[0], -q[1]]; }), 0, 0, 0, c, seg, m); }   // [radius, z], from the back to the front
    b.as('paint'); T([[0.082, 0.128], [0.090, 0.105], [0.093, 0.06], [0.092, 0.0], [0.086, -0.025], [0.066, -0.055], [0.060, -0.075], [0.052, -0.085]], sh); T([[0.0915, 0.036], [0.096, 0.032], [0.096, 0.016], [0.0915, 0.012]], tr); T([[0.050, -0.078], [0.056, -0.080], [0.056, -0.106], [0.044, -0.110]], dark);
    T([[0, 0.226], [0.060, 0.222], [0.070, 0.205], [0.074, 0.142], [0.078, 0.138], [0.082, 0.126]], dark);   // the motor's cap, with cooling fins
    if (fine) for (k = 0; k < 18; k++) { var a = k / 18 * 6.2832; b.box(Math.cos(a) * 0.0745, Math.sin(a) * 0.0745, 0.173, 0.006, 0.006, 0.052, tone(dark, 1.5), 0, 0); }
    // where the air comes in: a round grille on each side
    [-1, 1].forEach(function (s) { b.as('paint').disc(s * 0.088, 0.004, 0.045, 1, 0, 0, 0.050, 0.016, dark, fine ? 24 : 12); if (fine) { for (k = 0; k < 7; k++) { var y = -0.036 + k * 0.012, h = Math.sqrt(0.045 * 0.045 - y * y); b.rod(s * 0.0975, 0.004 + y, 0.045 - h, s * 0.0975, 0.004 + y, 0.045 + h, 0.0026, 0.0026, tone(dark, 2.2), 5); } b.disc(s * 0.0985, 0.004, 0.045, 1, 0, 0, 0.012, 0.004, tr, 12); } });
    // the loop handle, a softer sleeve on its grip, the trigger, a badge and two screws
    b.as('paint').pipe(smooth([[0, 0.074, 0.168], [0, 0.120, 0.156], [0, 0.178, 0.138], [0, 0.208, 0.112], [0, 0.212, 0.06], [0, 0.196, 0.005], [0, 0.150, -0.030], [0, 0.085, -0.040]], 34), 0.0135, dark, fine ? 10 : 6); b.as('cloth').rod(0, 0.102, 0.161, 0, 0.176, 0.139, 0.0165, 0.0165, tone(dark, 1.35), fine ? 12 : 7); b.as('paint').box(0, 0.160, 0.122, 0.012, 0.034, 0.014, tr, 0, 0.003);
    b.box(0, 0.0925, 0.055, 0.052, 0.006, 0.075, tr, 0, 0.002).box(0, 0.0955, 0.055, 0.040, 0.004, 0.060, dark, 0, 0); if (fine) [[0.03, 0.09], [-0.03, 0.09]].forEach(function (p) { b.as('metal').disc(p[0], 0.0885, p[1] + 0.005, 0, 1, 0, 0.0045, 0.003, '#b9bcc0', 8); }); b.as();
    return { at: new THREE.Vector3(0, 0.138, 0.150), dir: new THREE.Vector3(0, 0.074, -0.022) };
  }

  /* what a story's own tool can be built from: gloves, sleeves, tubes and a Builder whose meshes are lit like the hands.
     Things in vm.scene are drawn on top of the garden like the hands; things in `scene` are out in the garden like the
     rake, and take `out` as their material. */
  WR.vmKit = { Builder: VB, lin: lin, tube: tube, openGlove: function (side, mat) { return hand('open', side, mat); }, grabber: grabber, reachArm: reachArm, fist: function (side, mat) { return hand('grip', side, mat); }, arm: arm, sleeve: sleeve, shell: shell, smooth: smooth, hold: hold, motor: motor, mat: HM, out: GM, GLOVE: GLOVE, DIP: DIP, CUFF: CUFF, SLEEVE: SLEEVE };
})();
