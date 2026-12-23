/* Leaf Sweep: everything that grows. Trees branch from a real trunk and carry sprays of leaves; hedges, bushes, roses
   and creepers are leaves over a darker middle; vegetables, pumpkins and lilies are small shapes. Wood goes into the
   garden's own batch (B) and leaves into B.leaf, the batch drawn with surfaces.js's leaf material, so all the greenery of
   a story is one draw call. On phones and Low (WR.fine false) there are fewer, bigger cards. Everything here is only
   looks: what stops a leaf or the player is marked by world.js and the stories. */
(function () {
  'use strict';
  var WR = window.WR, K = WR.kit, col = K.col, tone = K.tone, rng = K.rng, near = K.near, LAY = K.LAY;
  var CORE = new THREE.Color();

  // a limb through the given points, r0 thick at the first and r1 at the last, one smooth skin all the way
  function limb(B, pts, r0, r1, color, seg) {
    var n = pts.length, c = col(color), T = new THREE.Vector3(), N = new THREE.Vector3(1, 0, 0), Bn = new THREE.Vector3(), rings = [], k, i, len = 0, turns = Math.max(1, Math.round(r0 * 6.283 * 0.9));
    for (k = 0; k < n; k++) {
      var a = pts[Math.max(0, k - 1)], b = pts[Math.min(n - 1, k + 1)]; T.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
      N.addScaledVector(T, -N.dot(T)); if (N.lengthSq() < 1e-4) N.set(0, 0, 1).addScaledVector(T, -T.z); N.normalize(); Bn.crossVectors(T, N);
      if (k) len += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1], pts[k][2] - pts[k - 1][2]);
      var r = pts[k][3] != null ? pts[k][3] : r0 + (r1 - r0) * k / (n - 1), R = []; for (i = 0; i <= seg; i++) { var t = i / seg * 6.2832, ca = Math.cos(t), sa = Math.sin(t), nx = N.x * ca + Bn.x * sa, ny = N.y * ca + Bn.y * sa, nz = N.z * ca + Bn.z * sa; R.push([pts[k][0] + nx * r, pts[k][1] + ny * r, pts[k][2] + nz * r, nx, ny, nz, i / seg * turns, len * 0.9]); } rings.push(R);
    }
    for (k = 0; k < n - 1; k++) for (i = 0; i < seg; i++) [[k, i], [k, i + 1], [k + 1, i + 1], [k, i], [k + 1, i + 1], [k + 1, i]].forEach(function (q) { var v = rings[q[0]][q[1]]; B.put(v[0], v[1], v[2], v[3], v[4], v[5], c, 1, v[6], v[7], LAY.bark); });
  }
  // a crown's colours: mostly its own, some turned further, a few still green
  function crownCols(c1, c2) { var g = col('#7d8a34'); return [tone(c1, 1), tone(c1, 1.18), tone(c1, 0.86), tone(c1, 1, c2, 0.35), tone(c1, 1.05, c2, 0.62), tone(c1, 0.95, g, 0.3)]; }

  /* A garden tree: s is its size (1: about 6 m), n picks its shape and colours. The trunk flares into roots and forks into
     boughs, each with its own clumps of leaves; the open sky shows between them, as it does late in the year. */
  function tree(B, x, z, s, n) {
    var r = rng(7100 + n * 131), C = WR.PLAN.canopy, c1 = C[n % C.length], c2 = C[(n + 3) % C.length], cols = crownCols(c1, c2), L = B.leaf, H = 3.1 * s, fine = WR.fine, k, j, seg = fine ? 11 : 6;
    var bark = ['#6b5644', '#5d4c3e', '#7a6a58', '#59483b'][n % 4], lx = (r() - 0.5) * 0.35 * s, lz = (r() - 0.5) * 0.35 * s, fork = [x + lx, H * 0.60, z + lz];
    limb(B, [[x, -0.12, z, 0.42 * s], [x, 0.05, z, 0.37 * s], [x + lx * 0.05, 0.22 * s + 0.05, z + lz * 0.05, 0.27 * s], [x + lx * 0.2, H * 0.2, z + lz * 0.2, 0.225 * s], [x + lx * 0.6, H * 0.4, z + lz * 0.6, 0.20 * s], [fork[0], fork[1], fork[2], 0.19 * s]], 0, 0, bark, seg);
    if (fine) for (k = 0; k < 5; k++) { var ra = k / 5 * 6.283 + r() * 0.7, rl = (0.36 + r() * 0.16) * s; limb(B, [[x + Math.cos(ra) * 0.12 * s, 0.30 * s, z + Math.sin(ra) * 0.12 * s, 0.11 * s], [x + Math.cos(ra) * 0.29 * s, 0.10 * s, z + Math.sin(ra) * 0.29 * s, 0.085 * s], [x + Math.cos(ra) * rl * 1.35, -0.04, z + Math.sin(ra) * rl * 1.35, 0.03 * s]], 0, 0, bark, 6); }
    // where the clumps are: a big middle one, then lower ones all round it
    var W = [[0, 1.25, 0, 1.75], [1.3, 0.5, 0.5, 1.35], [-1.2, 0.62, -0.7, 1.42], [0.3, 0.45, -1.35, 1.25], [-0.35, 2.05, 0.3, 1.25], [0.25, 0.55, 1.3, 1.2], [-1.15, 0.35, 0.85, 1.05]], tw = r() * 6.283, ct = Math.cos(tw), st = Math.sin(tw);
    W.forEach(function (w, i) {
      var wx = (w[0] * ct - w[2] * st) * (0.92 + r() * 0.16), wz = (w[0] * st + w[2] * ct) * (0.92 + r() * 0.16), ex = x + wx * s, ey = H + (w[1] + (r() - 0.5) * 0.2) * s, ez = z + wz * s, R = w[3] * s;
      if (i !== 4 || fine) limb(B, [[fork[0], fork[1] - 0.1 * s, fork[2], (i ? 0.12 : 0.16) * s], [fork[0] + (ex - fork[0]) * 0.42, fork[1] + (ey - fork[1]) * (0.38 + 0.1 * r()), fork[2] + (ez - fork[2]) * 0.42, 0.085 * s], [ex - (ex - fork[0]) * 0.12, ey - R * 0.25, ez - (ez - fork[2]) * 0.12, 0.045 * s]], 0, 0, bark, fine ? 7 : 4);
      if (fine) for (j = 0; j < 4; j++) { var a = r() * 6.283, u = 0.45 + r() * 0.4, bx = fork[0] + (ex - fork[0]) * u, by = fork[1] + (ey - fork[1]) * u, bz = fork[2] + (ez - fork[2]) * u, q = R * (0.7 + r() * 0.35); limb(B, [[bx, by, bz, 0.036 * s], [bx + Math.cos(a) * q * 0.55, by + q * 0.35, bz + Math.sin(a) * q * 0.55, 0.022 * s], [bx + Math.cos(a) * q, by + q * (0.5 + 0.3 * r()), bz + Math.sin(a) * q, 0.008 * s]], 0, 0, bark, 4); }
      if (!L) { B.as('grass'); B.ball(ex, ey, ez, R, R * 0.8, R, c1); B.as(); return; }
      var m = Math.round((fine ? 54 : 15) * w[3] * w[3] / 1.7); L.clump(ex, ey, ez, R, R * 0.80, R, m, (fine ? 0.80 : 1.45) * Math.pow(s, 0.7), cols, fine && i % 2 ? 'twig' : 'broad', r);
    });
  }
  // a tree across the fields: a trunk and big loose clumps. h sets its size (1: about 7 m)
  function farTree(B, x, z, h, c1, c2, r, y) {
    var L = B.leaf, cols = crownCols(c1, c2), n = WR.fine ? 26 : 11; y = y || 0; B.as('bark').cyl(x, y + 1.8 * h, z, 0.16 * h, 0.34 * h, 3.6 * h, '#54463a', 5).as();
    if (!L) { B.as('grass').ball(x, y + 5 * h, z, 2.5 * h, 2.1 * h, 2.5 * h, c1, 8).as(); return; }
    L.clump(x, y + 5.1 * h, z, 2.5 * h, 2.2 * h, 2.5 * h, n, 2.3 * h, cols, 'hedge', r); L.clump(x + 1.5 * h, y + 4.1 * h, z + 0.6 * h, 1.7 * h, 1.4 * h, 1.7 * h, n >> 1, 1.9 * h, cols, 'hedge', r); L.clump(x - 1.4 * h, y + 3.8 * h, z - 0.5 * h, 1.6 * h, 1.3 * h, 1.6 * h, n >> 1, 1.9 * h, cols, 'hedge', r);
  }
  /* The country round a story: trees in a ring, hedgerow trees farther off and low hills of fields with woods on them.
     o: { x, z: the middle; rx, rz: how far; n: trees in the ring; spread; seed; skip(x, z); hills: how many (9), or at:
     [[x, z, width, height, depth, y0], ...] to say where } */
  function country(ctx, o) {
    var B = ctx.B, r = rng(o.seed || 91), C = WR.PLAN.canopy, n = o.n || 36, spread = o.spread || 0.45, fine = WR.fine, k, a, f, x, z, q, hl = o.hills == null ? 9 : o.hills, H = [], P = [], N = [], NA = fine ? 40 : 20, NR = fine ? 12 : 7;
    for (k = 0; k < n; k++) { a = k / n * 6.283 + r() * 0.1; f = 1 + r() * spread; x = o.x + Math.cos(a) * o.rx * f; z = o.z + Math.sin(a) * o.rz * f; var s = 1.35 + r() * 0.9; if (o.skip && o.skip(x, z)) continue; farTree(B, x, z, s, C[k % C.length], C[(k + 2) % C.length], r); }
    for (k = 0; k < (fine ? 54 : 22); k++) { a = r() * 6.283; f = 1.75 + r() * 1.2; x = o.x + Math.cos(a) * o.rx * f; z = o.z + Math.sin(a) * o.rz * f; if (o.skip && o.skip(x, z)) continue; farTree(B, x, z, 1.1 + r() * 1.1, tone(C[k % C.length], 0.75, '#6b7a40', 0.45), C[(k + 1) % C.length], r); }
    // the hills wear the same ground as the fields below them
    if (o.at) o.at.forEach(function (q2) { H.push([q2[0], q2[1], q2[2], q2[3], q2[4], r() * 6, q2[5] || 0]); }); else for (k = 0; k < hl; k++) { var h = k / hl * 6.283 + 0.3; H.push([o.x + Math.cos(h) * 205, o.z + Math.sin(h) * 185, 92 + r() * 42, 17 + r() * 13, 70 + r() * 32, r() * 6, 0]); }
    function up(h2, u, v) { var d = u * u + v * v; if (d >= 1) return -2; d = 1 - d; return d * d * (3 - 2 * d) * h2[3] * (1 + 0.16 * Math.sin(u * 4 + h2[5]) * Math.cos(v * 3.4 + h2[5])) - 2 * (1 - d); }
    H.forEach(function (h2) {
      var ring = [], i, j; for (j = 0; j <= NR; j++) { var row = []; for (i = 0; i <= NA; i++) { var t = i / NA * 6.2832, d = j / NR, u = Math.cos(t) * d, v = Math.sin(t) * d, e = 0.02, y = up(h2, u, v), gx = (up(h2, u + e, v) - y) / (e * h2[2]), gz = (up(h2, u, v + e) - y) / (e * h2[4]), l = Math.sqrt(gx * gx + gz * gz + 1); row.push([h2[0] + u * h2[2], y + h2[6], h2[1] + v * h2[4], -gx / l, 1 / l, -gz / l]); } ring.push(row); }
      for (j = 0; j < NR; j++) for (i = 0; i < NA; i++) [ring[j][i], ring[j][i + 1], ring[j + 1][i + 1], ring[j][i], ring[j + 1][i + 1], ring[j + 1][i]].forEach(function (w) { P.push(w[0], w[1], w[2]); N.push(w[3], w[4], w[5]); });
      // woods and hedgerow trees on the side that faces the gardens
      if (B.leaf) for (q = 0; q < (fine ? 20 : 7); q++) { var dx = o.x - h2[0], dz = o.z - h2[1], dl = Math.hypot(dx, dz), sd = (r() - 0.5) * 1.5, fw = 0.05 + r() * 0.75; u = (dx / dl) * fw - (dz / dl) * sd; v = (dz / dl) * fw + (dx / dl) * sd; y = up(h2, u, v); if (y < 0.4) continue; var wd = q % 4 === 0;
        B.leaf.clump(h2[0] + u * h2[2], y + h2[6] + (wd ? 2.4 : 1.8), h2[1] + v * h2[4], wd ? 9 + r() * 6 : 2.6, wd ? 3.4 : 2.4, wd ? 6 + r() * 4 : 2.6, wd ? (fine ? 26 : 10) : (fine ? 9 : 5), wd ? 6 : 3.6, [tone(C[(k + q) % C.length], 0.45, '#5c6a38', 0.55), tone('#4f6034', 0.8), tone('#6a6a34', 0.7), tone(C[q % C.length], 0.6)], 'hedge', r); }
    });
    if (H.length && ctx.out && ctx.out.far) { var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); ctx.scene.add(new THREE.Mesh(g, ctx.out.far.material)); }
  }

  // a clipped hedge over a rectangle, h high. o: { color, y }
  function hedge(B, x0, x1, z0, z1, h, o) {
    o = o || {}; var L = B.leaf, c = col(o.color || '#4a7a38'), r = rng(Math.round(x0 * 71 + z0 * 137) + 9000), fine = WR.fine, y0 = o.y || 0, i = 0.07;
    B.as('grass').bar(x0 + i, y0, z0 + i, x1 - i, y0 + h - 0.09, z1 - i, tone(c, 0.42), 0).as(); if (!L) return;
    var w = x1 - x0, d = z1 - z0, cols = [tone(c, 1), tone(c, 1.25), tone(c, 0.8), tone(c, 1.1, '#93a043', 0.4), tone(c, 0.9, '#a0702c', 0.14)], den = fine ? 44 : 10, sz = (fine ? 0.33 : 0.62) * (h < 1.3 ? 0.8 : 1), F = [[w * h, 0], [w * h, 1], [d * h, 2], [d * h, 3], [w * d, 4]], cc = CORE;
    if (h < 1.3) den *= 1.35;
    F.forEach(function (f) {
      var n = Math.round(f[0] * den); for (var k = 0; k < n; k++) {
        var u = r(), v = r(), t = f[1], px, py, pz, nx = 0, ny = 0.12, nz = 0;
        if (t < 2) { px = x0 + u * w; py = v * h; pz = t ? z1 : z0; nz = t ? 1 : -1; } else if (t < 4) { px = t === 3 ? x1 : x0; py = v * h; pz = z0 + u * d; nx = t === 3 ? 1 : -1; } else { px = x0 + u * w; pz = z0 + v * d; py = h; ny = 1; nx = (u - 0.5) * 0.5; nz = (v - 0.5) * 0.5; }
        var e = 0.035 * Math.sin(px * 2.3 + pz * 1.9) + 0.02 * Math.sin(px * 5.1 - pz * 4.3); px += nx * (e - 0.05); pz += nz * (e - 0.05); py += t === 4 ? e - 0.05 : 0; if (t < 4 && py > h - 0.07) { py = h - 0.07; ny = 0.7; }
        cc.copy(cols[(r() * 5) | 0]).multiplyScalar((0.62 + 0.55 * (py / h)) * (0.8 + 0.4 * r())); L.card(px, y0 + py, pz, nx, ny, nz, sz * (0.8 + 0.5 * r()), cc, 'hedge', r, false, 0.95);
      }
    });
  }
  // a round bush in the colour given (linear): used wherever a story draws a green ball or lump
  function bush(B, x, y, z, rx, ry, rz, c, o) {
    o = o || {}; var L = B.leaf, r = rng(Math.round(x * 91 + z * 173 + y * 57) + 40000), R = Math.max(rx, rz), cl = o.size || near(x, z), big = R > 3, a = 4 * Math.PI * Math.pow((Math.pow(rx * ry, 1.6) + Math.pow(rx * rz, 1.6) + Math.pow(ry * rz, 1.6)) / 3, 1 / 1.6);
    B.as('grass').ball(x, y, z, rx * 0.72, ry * 0.72, rz * 0.72, tone(c, 0.40), 8).as(); if (!L) return;
    var s = o.size ? o.size * (WR.fine ? 1 : 1.7) : !cl || big ? R * (WR.fine ? 0.62 : 0.95) : Math.min(0.62, 0.17 + R * 0.42) * (WR.fine ? 1 : 1.6), n = Math.max(7, Math.min(cl ? 260 : 40, Math.round(a / (s * s) * (WR.fine ? 2.5 : 1.9))));
    L.clump(x, y, z, rx, ry, rz, n, s, o.cols || [tone(c, 1), tone(c, 1.25), tone(c, 0.78), tone(c, 1.1, '#94a044', 0.32)], o.tile || 'hedge', r);
  }
  /* Leaves climbing a wall. (x, z) is the patch's lower left corner on the wall's face, (tx, tz) the way along it as seen
     from outside (so it faces (-tz, tx)); w wide and h high from height y. kind: 'ivy', 'creeper' (red) or 'rose'. */
  function climber(B, x, y, z, tx, tz, w, h, kind, seed) {
    var L = B.leaf; if (!L) return; var r = rng(seed || Math.round(x * 31 + z * 57) + 77), nx = -tz, nz = tx, fine = WR.fine, n = Math.round(w * h * (fine ? 52 : 13)), sz = fine ? 0.30 : 0.55, cc = CORE, k;
    var P = kind === 'creeper' ? ['#a8281e', '#c4452a', '#8e2030', '#d0702c', '#7d5a26'] : kind === 'rose' ? ['#4c7a38', '#5e8a40', '#3f6b34', '#86903c'] : ['#3c6a34', '#4a7a3a', '#335c30', '#6c8440'], hc = [], q; P = P.map(col); for (q = 0; q < 7; q++) hc.push(0.35 + 0.65 * r());
    if (fine) for (k = 0; k < 4; k++) { var u0 = w * (0.35 + 0.3 * r()), u1 = w * (0.12 + k * 0.25); limb(B, [[x + tx * u0 + nx * 0.03, y, z + tz * u0 + nz * 0.03, 0.022], [x + tx * (u0 * 0.6 + u1 * 0.4) + nx * 0.03, y + h * 0.35, z + tz * (u0 * 0.6 + u1 * 0.4) + nz * 0.03, 0.015], [x + tx * u1 + nx * 0.02, y + h * 0.75, z + tz * u1 + nz * 0.02, 0.006]], 0, 0, '#5a4837', 4); }
    for (k = 0; k < n; k++) {
      var u = r(), v = Math.pow(r(), 1.15), f = u * 6, i = Math.min(5, f | 0), top = hc[i] + (hc[i + 1] - hc[i]) * (f - i), edge = Math.min(u, 1 - u) * 5; if (v > top * Math.min(1, edge + 0.35)) continue;
      cc.copy(P[(r() * P.length) | 0]).multiplyScalar((0.62 + 0.5 * v) * (0.75 + 0.5 * r())); L.card(x + tx * u * w + nx * 0.06, y + v * h, z + tz * u * w + nz * 0.06, nx, 0.25, nz, sz * (0.75 + 0.55 * r()), cc, 'ivy', r, false, 0.55);
    }
    if (kind === 'rose') for (k = 0; k < w * h * 5; k++) { u = 0.1 + r() * 0.8; v = 0.25 + r() * 0.6; bloom(B, x + tx * u * w + nx * 0.13, y + v * h * 0.8, z + tz * u * w + nz * 0.13, 0.05 + r() * 0.02, r() < 0.6 ? '#c43a4a' : '#efb9c0', r); }
  }
  // grass left long at the foot of a wall or hedge
  function tuft(B, x, z, s, r, c) { var L = B.leaf; if (!L) return; var cc = CORE, n = WR.fine ? 3 : 1; for (var k = 0; k < n; k++) { cc.copy(c).multiplyScalar(0.75 + 0.55 * r()); L.card(x + (r() - 0.5) * 0.12, -0.02, z + (r() - 0.5) * 0.12, 0, 1, 0, s * (0.75 + 0.5 * r()), cc, r() < 0.12 ? 'fern' : 'grass', r, true); } }

  /* ---------- flowers and vegetables ---------- */
  function bloom(B, x, y, z, s, color, r) { var L = B.leaf, c = col(color); if (!L) { B.ball(x, y, z, s, s * 0.7, s, color, 6); return; } for (var k = 0; k < 2; k++) L.card(x, y + k * s * 0.3, z, (r() - 0.5) * 0.7, 1 - k * 0.7, (r() - 0.5) * 0.7, s * 2.3, CORE.copy(c).multiplyScalar(0.9 + 0.4 * r()), 'petal', r, false, 0.5); }
  // a bush covered in flowers. cols: colours for the flowers
  function flowers(B, x, y, z, rx, ry, rz, cols, n, seed) { var r = rng(seed || Math.round(x * 53 + z * 97) + 311), k; bush(B, x, y, z, rx, ry, rz, col('#4d7d3a')); n = WR.fine ? n : Math.ceil(n / 2); for (k = 0; k < n; k++) { var a = r() * 6.283, h = 0.25 + r() * 0.75, q = Math.sqrt(1 - h * h * 0.96); bloom(B, x + Math.cos(a) * rx * q * 1.02, y + ry * h * 1.04, z + Math.sin(a) * rz * q * 1.02, 0.045 + r() * 0.022, cols[(r() * cols.length) | 0], r); } }
  // a ribbed pumpkin on the ground: rad across, with its stalk
  function pumpkin(B, x, y, z, rad, color, seed) {
    var r = rng((seed || 1) * 733 + 3), g = new THREE.SphereGeometry(1, WR.fine ? 30 : 14, WR.fine ? 14 : 7), P = g.attributes.position.array, i, ribs = 9 + ((r() * 3) | 0), m = new THREE.Matrix4(), flat = 0.70 + r() * 0.1;
    for (i = 0; i < P.length; i += 3) { var a = Math.atan2(P[i + 2], P[i]), q = Math.hypot(P[i], P[i + 2]), f = 1 - 0.085 * Math.pow(Math.abs(Math.cos(a * ribs / 2)), 0.6) * q, dip = Math.max(0, 1 - q * 2.6); P[i] *= f; P[i + 2] *= f; P[i + 1] = P[i + 1] * (1 - 0.26 * dip) * flat; }
    g.computeVertexNormals(); m.makeRotationY(r() * 6).setPosition(x, y + rad * flat * 0.96, z); m.scale(new THREE.Vector3(rad, rad, rad)); B.as('paint').geo(g, m, color, 0, true).as(); g.dispose();
    limb(B, [[x, y + rad * flat * 1.62, z, rad * 0.11], [x + rad * 0.04, y + rad * flat * 1.95, z, rad * 0.075], [x + rad * 0.22, y + rad * flat * 2.2, z + rad * 0.05, rad * 0.085]], 0, 0, '#6f7a3c', 6);
  }
  // a cabbage: a tight heart in loose leaves
  function cabbage(B, x, y, z, s, color, r) {
    B.as('paint').ball(x, y + s * 0.62, z, s * 0.62, s * 0.58, s * 0.62, tone(color, 1.35), 9).as(); var L = B.leaf; if (!L) { B.as('paint').ball(x, y + s * 0.4, z, s, s * 0.4, s, color, 8).as(); return; }
    var n = WR.fine ? 14 : 6, k; for (k = 0; k < n; k++) { var a = k * 2.4, h = k / n; L.card(x + Math.cos(a) * s * (0.85 - h * 0.35), y + s * (0.32 + h * 0.6), z + Math.sin(a) * s * (0.85 - h * 0.35), Math.cos(a) * (0.7 + h), 1.1 - h * 0.5, Math.sin(a) * (0.7 + h), s * 1.15, tone(color, 0.75 + h * 0.6 + r() * 0.15), 'petal', r, false, 0.35); }
  }
  function leek(B, x, y, z, s, r) { B.as('paint').rod(x, y, z, x, y + s * 0.5, z, 0.028, 0.022, '#e6ead2').as(); var L = B.leaf; if (!L) { B.as('paint').cyl(x, y + s * 0.8, z, 0.02, 0.05, s * 0.6, '#7fa05a', 5).as(); return; } for (var k = 0; k < (WR.fine ? 4 : 2); k++) L.card(x, y + s * 0.35, z, 0, 1, 0, s * (0.8 + 0.3 * r()), tone('#6f9a62', 0.8 + 0.4 * r()), 'fern', r, true); }
  // water lilies in a circle of still water: pads lying flat and a few flowers
  function lilies(B, x, y, z, R, n, seed, pads) {
    var r = rng(seed || 5), k; for (k = 0; k < n; k++) { var a = r() * 6.283, d = R * (0.35 + 0.65 * Math.sqrt(r())), px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d, s = 0.16 + r() * 0.16, g = new THREE.CircleGeometry(s, WR.fine ? 20 : 9, 0.2, 5.9); g.rotateX(-Math.PI / 2); B.as('paint').add(g, tone(pads || '#4f8a3a', 0.8 + 0.5 * r(), '#8a7a3a', r() * 0.35), px, y + 0.012 + k * 0.0007, pz, r() * 6.283).as();
      if (k % 4 === 0) { for (var q = 0; q < 3; q++) bloom(B, px + 0.03, y + 0.05 + q * 0.02, pz, 0.085 - q * 0.02, q < 2 ? '#f3c4d2' : '#f6e08a', r); } }
  }
  // flags and rushes standing at the water's edge
  function rushes(B, x, z, s, r, y) { var L = B.leaf; if (!L) return; for (var k = 0; k < (WR.fine ? 7 : 3); k++) L.card(x + (r() - 0.5) * 0.4, y || 0, z + (r() - 0.5) * 0.4, 0, 1, 0, s * (0.7 + 0.5 * r()), tone('#7c9446', 0.7 + 0.5 * r(), '#b59a4a', r() * 0.5), 'grass', r, true); }

  /* ---------- what world.js dresses every story with ---------- */
  // long grass along the feet of walls and hedges, and creepers on some of the walls (plan.dress: false for a story that does its own)
  function dress(B) {
    var P = WR.PLAN, D = P.dress || {}, r = rng(5151), G = P.grounds, green = G.map(function (g) { var Kd = K.surf.KINDS[g.surf || (typeof g.tex === 'string' ? g.tex : g.id)]; return Kd && Kd.lay === 'grass' ? tone(g.tint || Kd.color, 1.05) : null; }), k;
    function edge(x0, x1, z0, z1) {
      var w = x1 - x0, d = z1 - z0, per = 2 * (w + d), n = Math.round(per / (WR.fine ? 0.30 : 0.8)); for (var i = 0; i < n; i++) { var t = r() * per, o = 0.05 + r() * 0.12, px, pz; if (t < w) { px = x0 + t; pz = z0 - o; } else if (t < 2 * w) { px = x0 + t - w; pz = z1 + o; } else if (t < 2 * w + d) { px = x0 - o; pz = z0 + t - 2 * w; } else { px = x1 + o; pz = z0 + t - 2 * w - d; }
        var c = WR.cellOf(px, pz); if (c < 0 || WR.areaOf[c] < 0) continue; var g = green[WR.gtype[c]]; if (g) tuft(B, px, pz, 0.20 + r() * 0.24, r, g); else if (r() < 0.10) tuft(B, px, pz, 0.12 + r() * 0.12, r, tone('#6f8f42', 1)); }
    }
    if (D.grass !== false) { WR.WALLS.forEach(function (w) { edge(w[0], w[1], w[2], w[3]); }); WR.HEDGES.forEach(function (h) { edge(h[0], h[1], h[2], h[3]); }); }
    if (D.creepers !== false) WR.WALLS.forEach(function (w, i) {
      var ax = w[1] - w[0] > w[3] - w[2], len = ax ? w[1] - w[0] : w[3] - w[2], h = w[4], q; if (len < 3 || h < 1.8) return;
      for (q = 0; q < Math.floor(len / 7) + 1; q++) { if (r() < 0.42) { r(); continue; } var pw = 1.4 + r() * 2.2, at = 0.6 + r() * Math.max(0.1, len - pw - 1.2), sd = r() < 0.5 ? 1 : -1, kind = ['ivy', 'creeper', 'ivy', 'rose'][(r() * 4) | 0]; if (pw > len - 1) continue;
        // only where the wall faces a garden
        var mx = ax ? w[0] + at + pw / 2 : (sd > 0 ? w[1] : w[0]) + sd * 0.4, mz = ax ? (sd > 0 ? w[3] : w[2]) + sd * 0.4 : w[2] + at + pw / 2, c = WR.cellOf(mx, mz); if (c < 0 || WR.areaOf[c] < 0) continue;
        if (ax) climber(B, sd > 0 ? w[0] + at : w[0] + at + pw, 0, sd > 0 ? w[3] : w[2], sd > 0 ? 1 : -1, 0, pw, h * (0.75 + r() * 0.3), kind, 600 + i * 17 + q); else climber(B, sd > 0 ? w[1] : w[0], 0, sd > 0 ? w[2] + at + pw : w[2] + at, 0, sd > 0 ? -1 : 1, pw, h * (0.75 + r() * 0.3), kind, 600 + i * 17 + q); }
    });
  }

  var add = { limb: limb, tree: tree, farTree: farTree, country: country, hedge: hedge, bush: bush, climber: climber, tuft: tuft, bloom: bloom, flowers: flowers, pumpkin: pumpkin, cabbage: cabbage, leek: leek, lilies: lilies, rushes: rushes, dress: dress };
  for (var nm in add) K[nm] = add[nm];
})();
