/* Leaf Sweep: hands. Leather garden gloves (each one smooth surface: soft shapes melted together, then skinned over),
   knitted cuffs and the sleeves behind them, in two poses: open, and closed round a handle. Also here: the housing the
   blower and the vacuum share. models.js builds what you hold from these, and a story's own tool gets them as
   WR.vmKit (its `model(kit, vm, scene)` in the plan). */
(function () {
  'use strict';
  var WR = window.WR, Builder = WR.Builder, lin = WR.lin, S = WR.surf, LAY = WR.kit.LAY, tone = WR.kit.tone, PI = Math.PI;
  var TAN = '#bd8a4a', TAN2 = '#a06f35', CUFF = '#96391f', SLEEVE = '#6a6b46', SEAM = '#7a5227';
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
    function tri(a, b, c) { var A = V[a], us = A[9] === LAY.cloth ? 5 : 4, nx2 = Math.abs(A[3]), ny2 = Math.abs(A[4]), nz2 = Math.abs(A[5]); [A, V[b], V[c]].forEach(function (v) { out.p.push(v[0], v[1], v[2]); out.n.push(v[3], v[4], v[5]); out.c.push(v[6], v[7], v[8]); out.l.push(A[9]); if (ny2 >= nx2 && ny2 >= nz2) out.u.push(v[0] * us, v[2] * us); else if (nx2 >= nz2) out.u.push(v[2] * us, v[1] * us); else out.u.push(v[0] * us, v[1] * us); }); }
    function face(a, b, c, d, flip) { a = id[a]; b = id[b]; c = id[c]; d = id[d]; if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) { tri(a, c, b); tri(a, d, c); } else { tri(a, b, c); tri(a, c, d); } }
    for (k = 1; k < nz - 1; k++) for (j = 1; j < ny - 1; j++) for (i = 1; i < nx - 1; i++) { q = i + nx * (j + ny * k); if (id[q] < 0) continue; s = F[q] < 0; if (s !== F[q + 1] < 0) face(q, q - sy, q - sy - sz, q - sz, !s); if (s !== F[q + sy] < 0) face(q, q - sz, q - 1 - sz, q - 1, !s); if (s !== F[q + sz] < 0) face(q, q - 1, q - 1 - sy, q - sy, !s); }
    return out;
  }

  /* ---------- the two poses, as a right hand in its own space ----------
     The back of the hand is up (+y), the wrist is towards +z and the thumb is on the -x side. */
  var CT = lin(TAN), CP = lin(TAN2), CC = lin(CUFF), CS = lin(SEAM), CK = tone(CC, 0.55);
  // tan on the back, darker on the palm (p from 0 to 1), with stitched seams (s from 0 to 1), the edges of both soft
  function step(a, b, v) { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); }
  function line(d) { return step(0.0034, 0.0008, Math.abs(d)); }
  var LC = new THREE.Color(); function leather(p, s) { return LC.copy(CT).lerp(CP, p).lerp(CS, s * 0.85); }
  function cuffed(z, y, x) { var a = Math.atan2(y - 0.01, x); return [Math.cos(a * 22) > -0.1 ? CC : CK, LAY.cloth]; }   // the knitted wrist
  // closed round a handle about 3.5 cm thick that runs along x through the middle: fingers over the top, down the front and under
  function gripGeo(u) {
    var P = [], k; P.push(lump([0, 0.026, 0.044], [0.045, 0.0165, 0.044], 0.01, [0.12, 0, 0]), lump([0.004, 0.009, 0.058], [0.040, 0.017, 0.034], 0.012), limb([0, 0.013, 0.078], [0, 0.010, 0.120], 0.030, 0.033, 0.014), lump([-0.030, 0.012, 0.054], [0.018, 0.017, 0.032], 0.012, [0, 0.35, 0]));
    for (k = 0; k < 4; k++) {
      var x = -0.0345 + k * 0.0232, l = k === 0 ? 0.95 : k === 3 ? 0.84 : 1, r = k === 3 ? 0.0106 : 0.0118, s = (k - 1.5) * 0.0016, a = [x, 0.0335, 0.006], b = [x + s * 0.6, 0.0165 * l + 0.003, -0.0325 * l], c = [x + s, -0.0195 * l, -0.0315 * l], d = [x + s, -0.0305, -0.006];
      P.push(limb([x * 0.9, 0.030, 0.034], a, r * 0.95, r * 1.12, 0.010), limb(a, b, r * 1.10, r * 1.02, 0.0035), limb(b, c, r * 1.03, r * 0.98, 0.003), limb(c, d, r * 0.98, r * 0.92, 0.003));
    }
    P.push(limb([-0.036, 0.014, 0.050], [-0.0535, 0.0245, 0.020], 0.0155, 0.0138, 0.010), limb([-0.0535, 0.0245, 0.020], [-0.0515, 0.0275, -0.012], 0.0134, 0.0126, 0.003), limb([-0.0515, 0.0275, -0.012], [-0.0450, 0.0175, -0.033], 0.0126, 0.0108, 0.003));
    return skin(P, u, function (x, y, z, nx, ny, nz) {
      if (z > 0.093) return cuffed(z, y, x); var thumb = x < -0.0465 && z < 0.03, f = Math.abs(((x + 0.0345) / 0.0232 + 0.5) % 1 - 0.5) * 0.0232;
      return [leather(Math.max(step(0.05, -0.30, ny), step(0.004, -0.012, z) * step(-0.006, -0.018, y)), z > 0.088 ? 1 : !WR.fine ? 0 : Math.max(thumb || z > 0.008 ? 0 : line(0.0116 - f) * step(-0.1, 0.2, ny), step(0.4, 0.6, ny) * step(0.012, 0.018, z) * step(0.076, 0.070, z) * Math.max(line(x - 0.0125), line(x + 0.0125)))), LAY.render]; });
  }
  // open and a little cupped, palm down, ready to gather
  function openGeo(u) {
    var P = [], k; P.push(lump([0, 0.004, 0.004], [0.044, 0.0165, 0.050], 0.01, [0.08, 0, 0]), lump([0.004, -0.004, 0.026], [0.037, 0.0155, 0.032], 0.012), limb([0, 0.002, 0.048], [0, 0, 0.092], 0.029, 0.033, 0.014), lump([-0.029, -0.004, 0.018], [0.0175, 0.016, 0.032], 0.012, [0, 0.4, 0]));
    for (k = 0; k < 4; k++) {
      var x = -0.0335 + k * 0.0222, sp = (k - 1.4) * 0.0058, l = [0.93, 1.05, 0.99, 0.80][k], r = k === 3 ? 0.0104 : 0.0116, a = [x, 0.006, -0.040], b = [x + sp * 0.5, 0.0075, -0.040 - 0.032 * l], c = [x + sp, 0.0005, -0.040 - 0.057 * l], d = [x + sp * 1.3, -0.0115, -0.040 - 0.074 * l];
      P.push(limb([x * 0.8, 0.005, -0.012], a, r, r * 1.1, 0.010), limb(a, b, r * 1.08, r * 1.02, 0.0035), limb(b, c, r * 1.02, r * 0.97, 0.003), limb(c, d, r * 0.97, r * 0.86, 0.003));
    }
    P.push(limb([-0.034, -0.002, 0.018], [-0.0565, -0.003, -0.010], 0.0155, 0.0136, 0.010), limb([-0.0565, -0.003, -0.010], [-0.0660, -0.006, -0.036], 0.0132, 0.0124, 0.003), limb([-0.0660, -0.006, -0.036], [-0.0650, -0.012, -0.057], 0.0122, 0.0104, 0.003));
    return skin(P, u, function (x, y, z, nx, ny, nz) {
      if (z > 0.066) return cuffed(z, y + 0.01, x); var f = Math.abs(((x + 0.0335) / 0.0222 + 0.5) % 1 - 0.5) * 0.0222;
      return [leather(step(0.0, -0.3, ny), z > 0.061 ? 1 : !WR.fine ? 0 : Math.max(step(0.45, 0.65, ny) * step(-0.028, -0.022, z) * step(0.040, 0.034, z) * Math.max(line(x - 0.0115), line(x + 0.0115)), x > -0.045 ? 0.7 * step(-0.030, -0.036, z) * step(0.35, 0.15, Math.abs(ny)) * line(0.0111 - f) : 0)), LAY.render]; });
  }
  var MADE = {}, SKIN = {};
  function hand(pose, side, mat) {
    var g = MADE[pose + side], k, t; if (!g) {
      var o = SKIN[pose] || (SKIN[pose] = (pose === 'grip' ? gripGeo : openGeo)(WR.fine ? 0.0042 : 0.0072)), b = new Builder(), w = pose === 'grip' ? [0.100, 0.0115] : [0.072, 0]; b.raw(o.p, o.n, o.c, o.u, o.l);
      b.as('cloth'); for (k = 0; k < (WR.fine ? 26 : 10); k++) { var a = k / (WR.fine ? 26 : 10) * 6.2832; b.rod(Math.cos(a) * 0.0285, w[1] + Math.sin(a) * 0.028, w[0], Math.cos(a) * 0.0335, w[1] + Math.sin(a) * 0.033, w[0] + 0.036, 0.0052, 0.0056, k % 2 ? CC : CK, 5); } b.as();   // the ribs of the cuff
      if (side < 0) for (k = 0; k < b.p.length; k += 9) { [b.p, b.n].forEach(function (a) { a[k] = -a[k]; a[k + 3] = -a[k + 3]; a[k + 6] = -a[k + 6]; for (var i = 3; i < 6; i++) { t = a[k + i]; a[k + i] = a[k + i + 3]; a[k + i + 3] = t; } }); for (var i = 3; i < 6; i++) { t = b.c[k + i]; b.c[k + i] = b.c[k + i + 3]; b.c[k + i + 3] = t; } var q = k / 9 * 6; for (i = 2; i < 4; i++) { t = b.u[q + i]; b.u[q + i] = b.u[q + i + 2]; b.u[q + i + 2] = t; } }
      g = MADE[pose + side] = b.geometry();
    }
    return new THREE.Mesh(g, mat || HM);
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
  function arm(len, mat) { var b = new Builder(); return sleeve(b, len).mesh(mat || HM); }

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
  WR.vmKit = { Builder: VB, lin: lin, tube: tube, openGlove: function (side, mat) { return hand('open', side, mat); }, fist: function (side, mat) { return hand('grip', side, mat); }, arm: arm, sleeve: sleeve, shell: shell, smooth: smooth, hold: hold, motor: motor, mat: HM, out: GM, TAN: TAN, TAN2: TAN2, CUFF: CUFF, SLEEVE: SLEEVE };
})();
