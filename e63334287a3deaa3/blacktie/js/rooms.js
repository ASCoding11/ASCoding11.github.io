/*
 * What is inside the villa (part of RP.Kit): plastered and panelled walls, doorways, curtains, rugs, pictures, lamps and
 * furniture. Everything here is only drawn: what stops you is the map's (js/maps/amalfi.js, buildVilla).
 *
 * F is a wall face (K.faceFrame), u along it to the right, y a height; a piece of furniture stands at x, y, z and looks
 * along yaw. The light in a room comes from K.room (sky.js holds back the sky's light inside one) and from its lamps.
 */
(function () {
  'use strict';
  var T = THREE, B = RP.B, M = RP.M, K = RP.Kit, C = K.C, fp = K.fp, fbox = K.fbox, PI = Math.PI, Q = K.mason, frame = Q.frame, lathe = Q.lathe;
  var WHITE = C('#ffffff'), CREAM = C('#fbf3e4'), GOLD = C('#b89447'), BRASS = C('#b08a3e'), WALNUT = C('#7a4a2e'), DARK = C('#4a2d1d'), OAK = C('#8f6a48');
  function V3(x, y, z) { return new T.Vector3(x, y, z); }

  // ------------------------------------------------------------------ joinery
  // a moulding round an opening or a picture, in the plane of the wall: P its inner corners [u, y] anticlockwise, prof
  // [away from the opening, out of the wall]
  K.casing = function (mat, F, P, prof, col, closed, cls) {
    if (B.lite && prof.length > 3) prof = prof.filter(function (q, i) { return i < 2 || i === prof.length - 1 || (i === 4 && prof.length > 5); });   // (on Low the main lines of the moulding)
    var n = P.length, m = closed ? n : n - 1, N = [], Vv = [], i, j, a, b, L, bk = B.bucket(mat, F.x, F.z, cls || 'detail');
    for (i = 0; i < m; i++) { a = P[i]; b = P[(i + 1) % n]; L = Math.hypot(b[0] - a[0], b[1] - a[1]); N.push([(b[1] - a[1]) / L, -(b[0] - a[0]) / L, L]); }
    for (i = 0; i < n; i++) { a = N[closed ? (i + m - 1) % m : Math.max(0, i - 1)]; b = N[closed ? i : Math.min(m - 1, i)]; L = 1 + a[0] * b[0] + a[1] * b[1]; Vv.push([(a[0] + b[0]) / L, (a[1] + b[1]) / L]); }
    function at(i, q) { return fp(F, P[i][0] + Vv[i][0] * q[0], P[i][1] + Vv[i][1] * q[0], q[1]); }
    for (i = 0; i < m; i++) for (j = 0; j < prof.length - 1; j++) { var k = (i + 1) % n, l = N[i][2], v = prof[j][0], w = prof[j + 1][0] + Math.abs(prof[j + 1][1] - prof[j][1]); B.quad(bk, at(k, prof[j]), at(i, prof[j]), at(i, prof[j + 1]), at(k, prof[j + 1]), [l, v, 0, v, 0, w, l, w], col); }
  };
  var DOOR = [[-0.012, -0.02], [-0.012, 0.03], [0.03, 0.04], [0.09, 0.04], [0.1, 0.055], [0.13, 0.05], [0.14, 0]];
  var PANEL = [[0, 0.002], [0.012, 0.016], [0.03, 0.014], [0.042, 0]];

  // the inside of a wall len long: a panelled dado with its rail and skirting, plaster above. holes: [[u0, u1, height]...]
  // s: { up: [material, colour], low: [material, colour], wood: what its trim is made of, trim: colour, th: how thick the wall is }
  function lining(F, len, y, h, holes, s) {
    var z = 0.012, D = 0.96, top = holes && holes[0][2], at = -len / 2, i, j, bU = B.bucket(s.up[0], F.x, F.z, 'shell'), bL = B.bucket(s.low[0], F.x, F.z, 'shell');
    function sheet(bk, u0, u1, y0, y1, us, c) { B.quad(bk, fp(F, u0, y0, z), fp(F, u1, y0, z), fp(F, u1, y1, z), fp(F, u0, y1, z), [u0 / us, y0 / us, u1 / us, y0 / us, u1 / us, y1 / us, u0 / us, y1 / us], c); }
    (holes || []).concat([[len / 2, len / 2, 0]]).forEach(function (H) {
      var a = at, b = H[0], w = b - a; at = H[1];
      if (w > 0.04) {
        sheet(bL, a, b, y, y + D, 1, s.low[1]); if (top) sheet(bU, a, b, y + D, y + top, 3, s.up[1]); sheet(bU, a, b, y + (top || D), y + h, 3, s.up[1]);   // (cut at the height of the doors: where the plaster over a door meets the wall beside it, corner on corner, no thin line shows)
        fbox(s.wood, F, (a + b) / 2, y, w, 0.15, 0.028, s.trim, 'detail', 0, { uvs: 1 }); fbox(s.wood, F, (a + b) / 2, y + D, w, 0.05, 0.05, s.trim, 'detail', 0, { uvs: 1, bottom: true });
        var n = Math.max(1, Math.round((w - 0.1) / 0.85)), p = (w - 0.1) / n;
        if (w > 0.45) for (i = 0; i < n; i++) K.casing(s.low[0], F, [[a + 0.05 + i * p + 0.1, y + 0.27], [a + 0.05 + (i + 1) * p - 0.1, y + 0.27], [a + 0.05 + (i + 1) * p - 0.1, y + D - 0.12], [a + 0.05 + i * p + 0.1, y + D - 0.12]], PANEL.map(function (q) { return [q[0], q[1] + z]; }), s.low[1], true);
      }
      if (!H[2]) return;
      sheet(bU, H[0], H[1], y + H[2], y + h, 3, s.up[1]);
      K.casing(s.wood, F, [[H[1], y], [H[1], y + H[2]], [H[0], y + H[2]], [H[0], y]], DOOR, s.trim);
      var e = 0.006, t = s.th || 0.4; Q.jamb(s.wood, F, H[0] + e, y - 0.05, y + H[2], 1, -t, 0, s.trim, 'detail', 1); Q.jamb(s.wood, F, H[1] - e, y - 0.05, y + H[2], -1, -t, 0, s.trim, 'detail', 1);
      j = y + H[2] - e; B.quad(B.bucket(s.wood, F.x, F.z, 'detail'), fp(F, H[0], j, -t), fp(F, H[1], j, -t), fp(F, H[1], j, 0), fp(F, H[0], j, 0), [0, 0, H[1] - H[0], 0, H[1] - H[0], t, 0, t], s.trim);
    });
  }

  // curtains drawn back to the two sides of a tall window, on a pole
  var CU = {};
  function drape(s) {   // hangs from y 0 down 1, gathered in at the tie
    if (CU[s]) return CU[s];
    var nx = B.lite ? 11 : 22, ny = B.lite ? 5 : 12, P = [], U = [], I = [], i, j;
    for (j = 0; j <= ny; j++) for (i = 0; i <= nx; i++) {
      var t = j / ny, k = i / nx, g = t < 0.6 ? 1 - 0.62 * Math.pow(t / 0.6, 2.2) : 0.38 + 0.2 * (t - 0.6) / 0.4, f = Math.sin(k * 25 + Math.sin(t * 3) * 0.7) * (0.045 - 0.018 * (1 - g)) + 0.075;
      P.push(s * k * g * 0.62, -t, f + 0.05 * (1 - g)); U.push(k, t);
    }
    for (j = 0; j < ny; j++) for (i = 0; i < nx; i++) { var a = j * (nx + 1) + i, b = a + nx + 1; if (s > 0) I.push(a, b, b + 1, a, b + 1, a + 1); else I.push(a, b + 1, b, a, a + 1, b + 1); }
    return (CU[s] = K.quiet(function () { var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); var N = g.attributes.normal, q = V3(0, 0, 0); for (var i = 0; i < N.count; i++) { q.set(N.getX(i), N.getY(i), N.getZ(i) + 0.9).normalize(); N.setXYZ(i, q.x, q.y, q.z); } return g; }));   // (normals leaning out, so the folds shade softly)
  }
  function curtains(F, u, y, w, h, col) {
    var a = fp(F, u - w / 2 - 0.32, y + h, 0.02), b = fp(F, u + w / 2 + 0.32, y + h, 0.02), p = fp(F, u - w / 2 - 0.5, y + h + 0.03, 0.1);
    B.geo('fabric', drape(1), a.x, y + h, a.z, F.fyaw, 1, h - 0.04, 1, col, { cls: 'detail' }); B.geo('fabric', drape(-1), b.x, y + h, b.z, F.fyaw, 1, h - 0.04, 1, col, { cls: 'detail' });
    B.geo('metal', B.geos.beam, p.x, y + h + 0.03, p.z, F.fyaw + PI / 2, 0.035, 0.035, w + 1, BRASS, { cls: 'detail' });
    [-1, 1].forEach(function (s) { var q = fp(F, u + s * (w / 2 + 0.52), y, 0.1); B.geo('metal', B.geos.sphere, q.x, y + h + 0.05, q.z, 0, 0.09, 0.09, 0.09, BRASS, { cls: 'detail' }); });
  }

  // a painting (one of four) in a gilt frame; i < 0: a mirror
  K.picture = function (F, u, y, w, h, i) {
    var P = [[u - w / 2, y], [u + w / 2, y], [u + w / 2, y + h], [u - w / 2, y + h]], k = (i % 2) * 0.5 + 0.004, v = (i >> 1) * 0.5 + 0.004, e = 0.492;
    K.casing('gold', F, P, [[-0.006, 0.03], [0, 0.036], [0.02, 0.03], [0.045, 0.062], [0.07, 0.066], [0.095, 0.045], [0.1, 0]], WHITE, true);
    B.quad(B.bucket(i < 0 ? 'mirror' : 'art', F.x, F.z, 'detail'), fp(F, u - w / 2, y, 0.03), fp(F, u + w / 2, y, 0.03), fp(F, u + w / 2, y + h, 0.03), fp(F, u - w / 2, y + h, 0.03), i < 0 ? [0, 0, 1, 0, 1, 1, 0, 1] : [k, v, k + e, v, k + e, v + e, k, v + e], WHITE);
  };
  function rug(x, y, z, w, d, col) {   // (the picture's long side runs along v)
    var bk = B.bucket('rug', x, z, 'detail'), long = w > d; B.quad(bk, V3(x - w / 2, y, z + d / 2), V3(x + w / 2, y, z + d / 2), V3(x + w / 2, y, z - d / 2), V3(x - w / 2, y, z - d / 2), long ? [0, 0, 0, 1, 1, 1, 1, 0] : [0, 0, 1, 0, 1, 1, 0, 1], col || WHITE);
  }

  // ------------------------------------------------------------------ soft things
  // a box with rounded edges r, its faces swollen by puff: cushions, seats, arms
  var RB = {};
  function pad(w, h, d, r, puff) {
    var key = [w, h, d, r, puff || 0].join(); if (RB[key]) return RB[key];
    return (RB[key] = K.quiet(function () {
      if (B.lite && r < 0.015 && !puff) return new T.BoxGeometry(w, h, d);   // (on Low an edge that fine is a plain one: 12 triangles, not 108)
      var sg = B.lite ? 3 : 5, g = new T.BoxGeometry(w, h, d, sg, sg, sg), p = g.attributes.position, n = g.attributes.normal, H = [w / 2, h / 2, d / 2], v = [0, 0, 0], c = [0, 0, 0], i, j, l;
      for (i = 0; i < p.count; i++) {
        v[0] = p.getX(i); v[1] = p.getY(i); v[2] = p.getZ(i); l = 0;
        for (j = 0; j < 3; j++) { var t = v[j] / H[j], a = Math.abs(t), k = H[j] - r; v[j] = (a > 0.9 ? 1 : a > 0.5 || sg === 3 ? k / H[j] : t * k / H[j] / 0.6) * (t < 0 && (a > 0.5 || sg === 3) ? -1 : 1) * H[j]; c[j] = M.clamp(v[j], -k, k); l += (v[j] - c[j]) * (v[j] - c[j]); }
        l = Math.sqrt(l) || 1; var q = [(v[0] - c[0]) / l, (v[1] - c[1]) / l, (v[2] - c[2]) / l], s = (puff || 0) * (1 - Math.pow(c[0] / H[0], 2)) * (1 - Math.pow(c[1] / H[1], 2)) * (1 - Math.pow(c[2] / H[2], 2));
        p.setXYZ(i, c[0] + q[0] * (r + s), c[1] + q[1] * (r + s), c[2] + q[2] * (r + s));
        var m = [q[0] + (puff ? c[0] / H[0] * 0.35 : 0), q[1] + (puff ? c[1] / H[1] * 0.2 : 0), q[2] + (puff ? c[2] / H[2] * 0.35 : 0)]; l = Math.hypot(m[0], m[1], m[2]) || 1; n.setXYZ(i, m[0] / l, m[1] / l, m[2] / l);
      }
      return g;
    }));
  }
  // things placed on a piece of furniture's own axes: put(material, shape, right, up, forward, colour, more turn, options)
  function on(x, y, z, yaw) {
    var c = Math.cos(yaw), s = Math.sin(yaw);
    return function (mat, g, lx, ly, lz, col, dy, o) { o = o || {}; o.cls = o.cls || 'detail'; var S = o.s || [1, 1, 1]; B.geo(mat, g, x + lx * c + lz * s, y + ly, z - lx * s + lz * c, yaw + (dy || 0), S[0], S[1], S[2], col, o); };
  }
  var LEG = [[0.5, 0], [0.62, 0.06], [0.4, 0.16], [0.52, 0.5], [0.8, 0.86], [1, 1]];
  // a sofa for n, len long (n 1: an armchair); its back is at -z
  K.sofa = function (x, y, z, yaw, len, col, col2) {
    var put = on(x, y, z, yaw), aw = 0.23, w = len - 2 * aw, n = Math.max(1, Math.round(w / 0.8)), s = w / n, i, sd, dk = col.clone().multiplyScalar(0.82);
    put('cloth', pad(len, 0.24, 0.92, 0.05), 0, 0.26, 0, dk, 0, { cls: 'shell' }); put('cloth', pad(len - 0.08, 0.58, 0.2, 0.08, 0.02), 0, 0.6, -0.34, col, 0, { pitch: -0.1, cls: 'shell' });
    for (sd = -1; sd <= 1; sd += 2) { put('cloth', pad(aw, 0.42, 0.94, 0.09, 0.015), sd * (len / 2 - aw / 2), 0.44, 0.01, col, 0, { cls: 'shell' }); for (i = -1; i <= 1; i += 2) put('timber', lathe('fleg', LEG, 8), sd * (len / 2 - 0.12), 0, i * 0.36, DARK, 0, { s: [0.035, 0.14, 0.035] }); }
    for (i = 0; i < n; i++) { var u = (i + 0.5 - n / 2) * s; put('cloth', pad(+(s - 0.015).toFixed(3), 0.17, 0.68, 0.06, 0.03), u, 0.45, 0.1, col); put('cloth', pad(+(s - 0.04).toFixed(3), 0.42, 0.17, 0.07, 0.045), u, 0.7, -0.17, col, 0, { pitch: -0.2 }); }
    if (n > 1) { put('cloth', pad(0.42, 0.42, 0.13, 0.055, 0.05), -len / 2 + aw + 0.24, 0.7, -0.02, col2, 0.3, { pitch: -0.3 }); put('cloth', pad(0.42, 0.42, 0.13, 0.055, 0.05), len / 2 - aw - 0.22, 0.69, -0.03, col2, -0.35, { pitch: -0.32 }); }
    B.shade(x, y, z, len / 2 + 0.1, 0.6, yaw);
  };

  // ------------------------------------------------------------------ lamps
  var FLAME = [[0, 0], [0.5, 0.18], [0.62, 0.42], [0.36, 0.8], [0, 1.15]];
  // one arm of a chandelier or a wall light, 1 long: bent brass, a candle on its pan at the end
  var ARM, SPARK; function arm(x, y, z, a, r) {
    B.geo('metal', ARM || (ARM = K.quiet(function () { return new T.TubeGeometry(new T.CatmullRomCurve3([V3(0.03, 0, 0), V3(0.35, -0.2, 0), V3(0.75, -0.16, 0), V3(1, 0.1, 0)]), B.lite ? 4 : 9, 0.022, B.lite ? 3 : 5); })), x, y, z, a, r, r, r, BRASS, { cls: 'detail' });
    var ex = x + Math.cos(a) * r, ez = z - Math.sin(a) * r, ey = y + 0.1 * r;
    if (B.lite) {   // (there are thirty of them in the house: on Low a cone, a tube and an eight-sided flame)
      B.geo('metal', lathe('panLow', [[0.2, 0], [1, 0.3]], 6), ex, ey, ez, 0, 0.05, 0.06, 0.05, BRASS, { cls: 'detail' }); B.geo('paint', lathe('candleLow', [[1, 0], [1, 1]], 6), ex, ey + 0.015, ez, 0, 0.014, 0.1, 0.014, CREAM, { cls: 'detail' });
      B.geo('lamp', SPARK || (SPARK = K.quiet(function () { return new T.OctahedronGeometry(1, 0); })), ex, ey + 0.138, ez, 0, 0.0135, 0.029, 0.0135, WHITE, { cls: 'flat' }); return;
    }
    B.geo('metal', lathe('pan', [[0.2, 0], [0.8, 0.1], [1, 0.3], [0.3, 0.3]], 9), ex, ey, ez, 0, 0.05, 0.06, 0.05, BRASS, { cls: 'detail' }); B.geo('paint', B.geos.cyl6, ex, ey + 0.015, ez, 0, 0.028, 0.1, 0.028, CREAM, { cls: 'detail' }); B.geo('lamp', lathe('flame', FLAME, 6), ex, ey + 0.112, ez, 0, 0.022, 0.05, 0.022, WHITE, { cls: 'flat' });
  }
  // hangs from a ceiling at y: n candle arms r out from a turned stem; k: how bright
  K.chandelier = function (x, y, z, r, n, drop, k) {
    var i, b = y - drop;
    B.geo('metal', B.geos.cyl6, x, b + 0.4, z, 0, 0.018, drop - 0.4, 0.018, BRASS, { cls: 'detail' }); B.geo('metal', lathe('rose', [[0, -0.05], [0.5, -0.05], [0.9, -0.02], [1, 0]], 12), x, y, z, 0, 0.12, 0.8, 0.12, BRASS, { cls: 'detail' });
    B.geo('metal', lathe('stem', [[0, -0.16], [0.4, -0.12], [0.9, 0], [0.5, 0.12], [0.35, 0.2], [1, 0.36], [0.6, 0.5], [0.25, 0.62], [0.55, 0.8], [0.2, 1]], 10), x, b, z, 0, 0.075, 0.42, 0.075, BRASS, { cls: 'detail' });
    for (i = 0; i < n; i++) arm(x, b + 0.08, z, i / n * 2 * PI, r);
    K.light(x, b + 0.1, z, 'candles', k);
  };
  // on a wall: a brass plate, two candles on bent arms
  K.sconce = function (F, u, y) {
    var p = fp(F, u, y, 0.03), q = fp(F, u, y, 0.17), a = F.fyaw - PI / 2;   // (an arm at a points along x; the wall's way out is fyaw)
    B.geo('metal', lathe('sconce', [[0, 0], [0.5, 0.04], [0.8, 0.16], [0.62, 0.3], [1, 0.52], [0.7, 0.78], [0.3, 0.9], [0, 1]], 9), p.x - F.nx * 0.02, y - 0.17, p.z - F.nz * 0.02, 0, 0.05, 0.34, 0.05, BRASS, { cls: 'detail' });
    [-0.72, 0.72].forEach(function (e) { arm(p.x, y, p.z, a + e, 0.2); });
    K.light(q.x, y + 0.14, q.z, 'candles', 0.3);
  };
  K.tableLamp = function (x, y, z, s, col) {
    B.geo('majolica', lathe('lampfoot', [[0.5, 0], [0.55, 0.06], [0.42, 0.1], [0.85, 0.4], [0.9, 0.62], [0.4, 0.95], [0.22, 1.05]], 12), x, y, z, 0, 0.13 * s, 0.26 * s, 0.13 * s, col || WHITE, { cls: 'detail', uScale: 3 }); B.geo('metal', B.geos.cyl6, x, y + 0.26 * s, z, 0, 0.02, 0.12 * s, 0.02, BRASS, { cls: 'detail' });
    B.geo('shade', lathe('lampshade', [[1, 0], [0.62, 1]], 16), x, y + 0.34 * s, z, 0, 0.19 * s, 0.24 * s, 0.19 * s, WHITE, { cls: 'flat' }); B.geo('shade', lathe('lampshade', null), x, y + 0.34 * s, z, 0, 0.187 * s, 0.24 * s, 0.187 * s, WHITE, { cls: 'flat', inside: true });
    K.light(x, y + 0.5 * s, z, 'shade');
  };

  // stands on the floor: a round foot, a pole, a wide shade at head height
  K.floorLamp = function (x, y, z) {
    B.geo('metal', lathe('lampbase', [[0, 0.1], [0.12, 0.09], [0.3, 0.045], [0.96, 0.03], [1, 0.015], [1, 0]].reverse(), 16), x, y, z, 0, 0.16, 1, 0.16, BRASS, { cls: 'detail' }); B.geo('metal', B.geos.cyl6, x, y + 0.08, z, 0, 0.022, 1.42, 0.022, BRASS, { cls: 'detail' });
    B.geo('shade', lathe('lampshade', [[1, 0], [0.62, 1]], 16), x, y + 1.36, z, 0, 0.25, 0.27, 0.25, WHITE, { cls: 'flat' }); B.geo('shade', lathe('lampshade', null), x, y + 1.36, z, 0, 0.247, 0.27, 0.247, WHITE, { cls: 'flat', inside: true });
    K.light(x, y + 1.52, z, 'shade'); B.shade(x, y, z, 0.24);
  };

  // ------------------------------------------------------------------ hard things
  // a sideboard with a marble top, doors in its front (+z); h without what stands on it
  K.sideboard = function (x, y, z, yaw, w, d, h, col, both) {
    var put = on(x, y, z, yaw), box = B.geos.beam, n = Math.max(2, Math.round(w / 0.55)), i, s; col = col || WALNUT;
    B.box('timber', x, y + 0.12, z, w - 0.04, h - 0.16, d - 0.04, yaw, { col: col, uvs: 1, cls: 'shell', ao: 0.15 });
    for (i = 0; i < 4; i++) put('timber', lathe('fleg', LEG, 8), (i % 2 ? 1 : -1) * (w / 2 - 0.07), 0, (i > 1 ? 1 : -1) * (d / 2 - 0.07), DARK, 0, { s: [0.045, 0.14, 0.045] });
    put('dressed', pad(w + 0.06, 0.045, d + 0.06, 0.02), 0, h - 0.02, 0, CREAM);
    [0, PI].forEach(function (a) { if (a && !both) return; var F = frame(x, z, Math.sin(yaw + a) * (d / 2 - 0.02), Math.cos(yaw + a) * (d / 2 - 0.02), Math.sin(yaw + a), Math.cos(yaw + a));
      for (i = 0; i < n; i++) { s = (w - 0.12) / n; var u = (i + 0.5 - n / 2) * s; K.casing('timber', F, [[u - s / 2 + 0.07, y + 0.24], [u + s / 2 - 0.07, y + 0.24], [u + s / 2 - 0.07, y + h - 0.14], [u - s / 2 + 0.07, y + h - 0.14]], [[0, 0.002], [0.012, 0.018], [0.05, 0.018], [0.055, 0]], col.clone().multiplyScalar(1.15), true); fbox('metal', F, u + (i % 2 ? -1 : 1) * (s / 2 - 0.045), y + h * 0.55, 0.018, 0.06, 0.03, BRASS, 'detail', 0); } });
    B.shade(x, y, z, w / 2 + 0.1, d / 2 + 0.1, yaw);
  };
  // a grand piano: the keys at +z, the lid up on its stick (it opens to +x)
  K.piano = function (x, y, z, yaw) {
    var put = on(x, y, z, yaw), blk = C('#15120f'), i, G = CU.piano || (CU.piano = K.quiet(function () {
      var s = new T.Shape(); s.moveTo(-0.75, -0.62); s.lineTo(0.75, -0.62); s.lineTo(0.75, 0.05); s.bezierCurveTo(0.74, 0.5, 0.36, 0.48, 0.2, 0.85); s.bezierCurveTo(0.05, 1.22, -0.2, 1.36, -0.45, 1.3); s.bezierCurveTo(-0.7, 1.24, -0.75, 1.1, -0.75, 0.9); s.lineTo(-0.75, -0.62);
      function slab(t) { var g = new T.ExtrudeGeometry(s, { depth: t, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 1, curveSegments: 7 }); g.rotateX(-PI / 2); return g; }   // (drawn from above: its tail points to -z)
      return [slab(0.27), slab(0.012)];
    }));
    put('gloss', G[0], 0, 0.62, 0, blk, 0, { cls: 'shell' }); put('gold', G[1], 0, 0.895, 0, C('#a08a5a'), 0, { s: [0.94, 1, 0.94] });
    put('gloss', G[1], 0.75 * (Math.cos(0.62) - 1), 0.93 + 0.75 * Math.sin(0.62), 0, blk, 0, { roll: -0.62, cls: 'shell' }); put('gloss', B.geos.cyl6, 0.48, 0.9, -0.1, blk, 0, { s: [0.018, 0.86, 0.018], roll: 0.18 });
    [[-0.6, 0.46], [0.6, 0.46], [-0.35, -1.0]].forEach(function (l) { put('gloss', lathe('pleg', [[0.5, 0], [0.7, 0.05], [0.5, 0.1], [0.6, 0.5], [1, 0.9], [1, 1]], 10), l[0], 0, l[1], blk, 0, { s: [0.065, 0.62, 0.065] }); });
    put('paint', pad(1.24, 0.03, 0.15, 0.01), 0, 0.715, 0.7, C('#efe8d8')); put('gloss', pad(1.5, 0.1, 0.24, 0.02), 0, 0.65, 0.71, blk);
    for (i = 0; i < 36; i++) if ([0, 1, 3, 4, 5].indexOf(i % 7) >= 0) put('gloss', B.geos.beam, -0.6 + i * 0.0343, 0.73, 0.625, blk, 0, { s: [0.016, 0.014, 0.09] });
    put('gloss', pad(0.62, 0.24, 0.015, 0.006), 0, 1.02, 0.42, blk, 0, { pitch: -0.25 }); put('paint', pad(0.4, 0.22, 0.008, 0.003), 0, 1.03, 0.435, CREAM, 0, { pitch: -0.25 });
    put('cloth', pad(0.62, 0.09, 0.34, 0.03, 0.01), 0, 0.48, 1.22, blk); for (i = 0; i < 4; i++) put('gloss', B.geos.cyl6, (i % 2 ? 1 : -1) * 0.27, 0, 1.22 + (i > 1 ? 1 : -1) * 0.13, blk, 0, { s: [0.04, 0.44, 0.04] });
    B.shade(x, y, z, 0.95, 1.15, yaw);
  };
  // ------------------------------------------------------------------ the fixer's desk
  // A banker's lamp, lit: a loaf of green glass lying along x over a brass stem. Its glass is paler over the bulb
  var LOAF, NECK;
  K.bankersLamp = function (x, y, z, yaw) {
    var put = on(x, y, z, yaw), na = B.lite ? 5 : 12, nt = B.lite ? 6 : 14;
    if (!LOAF) LOAF = K.quiet(function () {   // half a tube closed over at its ends, 1 long and 1 across, open below
      var P = [], U = [], Q2 = [], I = [], i, j;
      for (j = 0; j <= nt; j++) for (i = 0; i <= na; i++) {
        var s = j / nt * 2 - 1, t = Math.sin(s * PI / 2), a = (i / na - 0.5) * PI, r = Math.pow(1 - Math.pow(Math.abs(t), 5), 0.5) * 0.5, g = 0.34 + 0.66 * Math.exp(-t * t * 2.4) * (0.35 + 0.65 * Math.cos(a));
        P.push(t * 0.5, Math.cos(a) * r, Math.sin(a) * r); U.push(0, 0); Q2.push(g, g, g);
        if (i < na && j < nt) { var o = j * (na + 1) + i, b = o + na + 1; I.push(o, o + 1, b + 1, o, b + 1, b); }
      }
      var g2 = new T.BufferGeometry(); g2.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g2.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g2.setAttribute('color', new T.Float32BufferAttribute(Q2, 3)); g2.setIndex(I); g2.computeVertexNormals(); return g2;
    });
    if (!NECK) NECK = K.quiet(function () { return new T.TubeGeometry(new T.CatmullRomCurve3([V3(0, 0.02, 0), V3(0, 0.15, -0.012), V3(0, 0.27, -0.004), V3(0, 0.335, 0.03), V3(0, 0.352, 0.062)]), B.lite ? 5 : 12, 0.0085, B.lite ? 4 : 7); });
    put('metal', lathe('bfoot', [[0.9, 0], [1, 0.1], [0.98, 0.3], [0.72, 0.5], [0.4, 0.62], [0.24, 0.85], [0.2, 1]], 22), 0, 0, 0, BRASS, 0, { s: [0.088, 0.045, 0.088] }); put('metal', NECK, 0, 0, 0, BRASS);
    put('metal', B.geos.sphere, 0, 0.352, 0.066, BRASS, 0, { s: [0.026, 0.022, 0.026] });
    var o = { s: [0.275, 0.17, 0.15], pitch: 0.14, cls: 'flat' }; put('shade', LOAF, 0, 0.262, 0.07, C('#138f62'), 0, o); put('shade', LOAF, 0, 0.262, 0.07, WHITE, 0, { s: [0.269, 0.164, 0.144], pitch: 0.14, cls: 'flat', inside: true });
    put('lamp', B.geos.cyl6, 0.07, 0.287, 0.068, WHITE, 0, { s: [0.026, 0.14, 0.026], roll: PI / 2, cls: 'flat' });
    if (!B.lite) { put('metal', B.geos.cyl6, 0.06, 0.185, 0.085, BRASS, 0, { s: [0.003, 0.09, 0.003] }); put('metal', B.geos.sphere, 0.06, 0.182, 0.085, BRASS, 0, { s: [0.011, 0.014, 0.011] }); }
  };
  // a telephone with a dial, its handset across the cradle; its dial looks along yaw
  var TEL;
  K.telephone = function (x, y, z, yaw) {
    var put = on(x, y, z, yaw), blk = C('#17130f'), i, a, s = 0.61; if (!TEL) TEL = K.quiet(function () {
      // the body: rounded squares one over the other, each [up, half its width, half its depth, how far back]
      var R = [[0, 0.097, 0.107, 0], [0.004, 0.104, 0.114, 0], [0.016, 0.104, 0.114, 0], [0.024, 0.098, 0.106, 0], [0.045, 0.09, 0.088, -0.012], [0.07, 0.075, 0.066, -0.026], [0.09, 0.064, 0.05, -0.036], [0.1, 0.057, 0.041, -0.04], [0.104, 0.046, 0.03, -0.04], [0.105, 0, 0, -0.04]], n = B.lite ? 12 : 28, P = [], U = [], I = [], j;
      if (B.lite) R = [R[0], R[2], R[3], R[5], R[7], R[9]]; R.forEach(function (r) { for (j = 0; j < n; j++) { var q = j / n * 2 * PI, c = Math.cos(q), e = Math.sin(q); P.push(Math.sign(c) * Math.pow(Math.abs(c), 0.55) * r[1], r[0], r[3] + Math.sign(e) * Math.pow(Math.abs(e), 0.55) * r[2]); U.push(0, 0); } });
      for (i = 0; i < R.length - 1; i++) for (j = 0; j < n; j++) { var o = i * n + j, p = i * n + (j + 1) % n; I.push(o, o + n, p + n, o, p + n, p); }
      var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
      return [g, new T.TubeGeometry(new T.CatmullRomCurve3([V3(-0.092, 0.128, 0), V3(-0.06, 0.148, 0), V3(0, 0.153, 0), V3(0.06, 0.148, 0), V3(0.092, 0.128, 0)]), B.lite ? 5 : 14, 0.0125, B.lite ? 5 : 9)];
    });
    put('gloss', TEL[0], 0, 0, 0, blk); put('gloss', TEL[1], 0, 0, -0.04, blk); if (!B.lite) [-1, 1].forEach(function (e) { put('gloss', pad(0.016, 0.05, 0.05, 0.007), e * 0.04, 0.12, -0.04, blk); });
    [-1, 1].forEach(function (e) { put('gloss', lathe('telcup', [[0.6, 0], [0.96, 0.08], [1, 0.3], [0.8, 0.8], [0.45, 1]], 14), e * 0.094, 0.1, -0.04, blk, 0, { s: [0.028, 0.038, 0.028] }); });
    var up = Math.cos(s), out = Math.sin(s), cy = 0.0585, cz = 0.0585, tilt = function (r, h) { return { pitch: s, s: [r, h, r] }; };   // (the dial's middle on the sloping front; up and out: the way that front looks)
    put('gloss', lathe('teldial', [[1, 0], [1, 1], [0.96, 1.4], [0, 1.4]], 24), 0, cy, cz, blk, 0, tilt(0.043, 0.005)); put('paint', lathe('teldisc', [[1, 0], [1, 1], [0, 1]], 14), 0, cy + 0.007 * up, cz + 0.007 * out, CREAM, 0, tilt(0.0165, 0.0012));
    if (!B.lite) for (i = 0; i < 10; i++) { a = (i + 1.4) / 12 * 2 * PI; var u = Math.sin(a) * 0.0308, v = Math.cos(a) * 0.0308; put('paint', B.geos.cyl6, u, cy + 0.0068 * up + v * out, cz + 0.0068 * out - v * up, C('#d9cfb8'), 0, tilt(0.0112, 0.0008)); }
  };
  // Polished wood has no joints: a piece's front lies inside one board of the planks' picture (LAID: where the good ones begin, metres).
  // w along the grain, h across it (a wider piece shows its board a little larger), n: which board
  var LAID = [0.121, 0.336, 0.559, 0.787, 1.682];
  function oneBoard(w, h, n, o) { var k = Math.min(1, 0.196 / h), r = { uScale: w, vScale: h * k, uOff: M.hash2(n, 7) * 2, vOff: LAID[n % 5] + (0.218 - h * k) / 2 }, i; for (i in o) r[i] = o[i]; return r; }
  // A partners' desk for the study: a leather top on two pedestals of drawers, front and back. The fixer sits at -z and looks at his
  // door; his ledger lies beyond the blotter (it can be taken, so it is the mission's own: RP.Items.book)
  K.fixersDesk = function (x, y, z) {
    var put = on(x, y, z, 0), W1 = C('#8a5232'), W2 = C('#6d3f27'), LEA = C('#5d2a1c'), GRN = C('#1f4a37'), i, s, k = B.lite, bail = CU.bail || (CU.bail = K.quiet(function () { return new T.TorusGeometry(0.5, 0.085, k ? 3 : 5, k ? 3 : 11, PI); }));
    function wood(w, h, d, r, lx, ly, lz, col, n, o) { put('timber', pad(w, h, d, r), lx, ly, lz, col, 0, oneBoard(w, h, n, o)); }
    var PANE = [[0, 0.002], [0.012, 0.014], [0.05, 0.014], [0.056, 0]], big = { cls: 'shell' };
    for (s = -1; s <= 1; s += 2) {
      wood(0.63, 0.085, 1.05, 0.012, s * 0.78, 0.042, 0, W2, 0, big); wood(0.6, 0.026, 1.02, 0.01, s * 0.78, 0.096, 0, W1, 1); wood(0.565, 0.55, 0.985, 0.012, s * 0.78, 0.375, 0, W2, 2 + s, big);
      K.casing('timber', frame(x, z, s * 1.0625, 0, s, 0), [[-0.4, y + 0.19], [0.4, y + 0.19], [0.4, y + 0.56], [-0.4, y + 0.56]], PANE, W1, true);
    }
    wood(2.16, 0.125, 1.04, 0.01, 0, 0.7, 0, W2, 2, big); wood(2.2, 0.018, 1.09, 0.008, 0, 0.642, 0, W1, 3);
    wood(1.02, 0.45, 0.025, 0.006, 0, 0.42, 0.26, W2, 1); K.casing('timber', frame(x, z, 0, 0.2725, 0, 1), [[-0.4, y + 0.28], [0.4, y + 0.28], [0.4, y + 0.57], [-0.4, y + 0.57]], PANE, W1, true);   // (what hides his knees)
    // the top: a moulded edge round four boards and the leather
    K.run('timber', K.rect(x, z, 2.24, 1.13), y + 0.757, [[-0.03, 0], [0.006, 0.002], [0.016, 0.01], [0.022, 0.02], [0.022, 0.03], [0.014, 0.038], [0, 0.041]], W1, { cls: 'shell' });
    for (s = -1; s <= 1; s += 2) {   // (one board before the leather and one behind it, one across each end)
      var bk = B.bucket('timber', x, z, 'shell'), yt = y + 0.798, za = z + (s > 0 ? 0.565 : -0.395), zb = za - 0.17, xa = x + (s > 0 ? 0.895 : -1.12), xb = xa + 0.225, v0 = LAID[s + 1] + 0.024; B.quad(bk, V3(x - 1.12, yt, za), V3(x + 1.12, yt, za), V3(x + 1.12, yt, zb), V3(x - 1.12, yt, zb), [0.3, v0, 2.5, v0, 2.5, v0 + 0.17, 0.3, v0 + 0.17], W1);
      v0 = LAID[s + 2] + 0.008; B.quad(bk, V3(xa, yt, z + 0.396), V3(xb, yt, z + 0.396), V3(xb, yt, z - 0.396), V3(xa, yt, z - 0.396), [0.2, v0, 0.2, v0 + 0.205, 1, v0 + 0.205, 1, v0], W1);
    }
    B.box('paint', x, y + 0.7985, z, 1.8, 0.0022, 0.8, 0, { col: GRN, ao: 0, cls: 'detail', noSides: true }); [[0, 0.37, 1.74, 0.006], [0, -0.37, 1.74, 0.006], [0.867, 0, 0.006, 0.734], [-0.867, 0, 0.006, 0.734]].forEach(function (q) { B.box('gold', x + q[0], y + 0.8002, z + q[1], q[2], 0.0012, q[3], 0, { ao: 0, cls: 'detail', noSides: true }); });   // green leather, a gilt line round it
    for (s = -1; s <= 1; s += 2) {   // drawers: three in each pedestal, three in the frieze, a drop handle on each
      var F = frame(x, z, 0, s * 0.4925, 0, s), G2 = frame(x, z, 0, s * 0.52, 0, s), L = [];
      [-0.78, 0.78].forEach(function (u) { L.push([F, u, 0.118, 0.5, 0.182], [F, u, 0.312, 0.5, 0.16], [F, u, 0.484, 0.5, 0.142]); }); L.push([G2, -0.78, 0.66, 0.5, 0.085], [G2, 0, 0.66, 0.92, 0.085], [G2, 0.78, 0.66, 0.5, 0.085]);
      L.forEach(function (q, n) {
        var f = q[0], u = q[1], yy = y + q[2], w = q[3], h = q[4], c = W1.clone().multiplyScalar(0.94 + 0.12 * M.hash2(n, s + 3)), m = fp(f, u, yy + h / 2, 0.006), o = oneBoard(w, h, n + 9 + s); o.cls = 'detail'; B.geo('timber', pad(w, h, 0.024, 0.005), m.x, m.y, m.z, f.fyaw, 1, 1, 1, c, o);
        if (!k) K.casing('timber', f, [[u - w / 2 + 0.014, yy + 0.014], [u + w / 2 - 0.014, yy + 0.014], [u + w / 2 - 0.014, yy + h - 0.014], [u - w / 2 + 0.014, yy + h - 0.014]], [[0, 0.017], [0.002, 0.0205], [0.006, 0.0205], [0.008, 0.017]], W2, true);
        (w > 0.7 ? [-0.22, 0.22] : [0]).forEach(function (e) {
          m = fp(f, u + e, yy + h * 0.6, 0.026); B.geo('metal', bail, m.x, m.y, m.z, f.fyaw, 0.062, 0.05, 0.05, BRASS, { roll: PI, cls: 'detail' });
          if (!k) [-1, 1].forEach(function (d) { var r = fp(f, u + e + d * 0.031, yy + h * 0.6, 0.021); B.geo('metal', B.geos.sphere, r.x, r.y, r.z, 0, 0.016, 0.016, 0.018, BRASS, { cls: 'detail' }); });
        });
      });
    }
    // his chair, pushed back and turned as he left it: buttoned leather, bent arms, a turned post on five feet
    var ch = on(x + 0.06, y, z - 1.02, 0.42), o1 = oneBoard(0.6, 0.68, 3, { pitch: -0.13, cls: 'shell' });
    ch('timber', pad(0.57, 0.05, 0.55, 0.02), 0, 0.395, 0, DARK, 0, oneBoard(0.57, 0.05, 1, big)); ch('paint', pad(0.55, 0.12, 0.53, 0.05, 0.03), 0, 0.465, 0, LEA, 0, { cls: 'shell' }); ch('timber', pad(0.6, 0.68, 0.075, 0.022), 0, 0.86, -0.318, DARK, 0, o1); ch('paint', pad(0.55, 0.62, 0.1, 0.045, 0.028), 0, 0.86, -0.252, LEA, 0, { pitch: -0.13, cls: 'shell' });
    if (!k) for (i = 0; i < 11; i++) { var r0 = i < 4 ? 0 : i < 7 ? 1 : 2, n0 = r0 === 1 ? 3 : 4, c0 = i - [0, 4, 7][r0], hy = 1.0 - r0 * 0.13; ch('paint', B.geos.sphere, (c0 - (n0 - 1) / 2) * 0.125, hy, -0.252 - (hy - 0.86) * 0.131 + 0.071 - Math.pow((c0 - (n0 - 1) / 2) * 0.4, 2) * 0.024, C('#33150e'), 0, { s: [0.022, 0.022, 0.014], pitch: -0.13 }); }
    var arm = CU.armrest || (CU.armrest = K.quiet(function () { return new T.TubeGeometry(new T.CatmullRomCurve3([V3(0, 0.76, -0.3), V3(0, 0.735, -0.18), V3(0, 0.7, 0.06), V3(0, 0.665, 0.17), V3(0, 0.58, 0.19), V3(0, 0.44, 0.12)]), k ? 7 : 18, 0.021, k ? 4 : 7); })); [-1, 1].forEach(function (e) { ch('timber', arm, e * 0.312, 0, 0, DARK, e * 0.03, { uScale: 1, vScale: 0.13, vOff: 0.38 }); ch('paint', pad(0.062, 0.034, 0.24, 0.015), e * 0.315, 0.738, -0.05, LEA, 0, { pitch: 0.14 }); });
    ch('metal', lathe('cpost', [[0.7, 0], [0.72, 0.4], [1, 0.45], [1, 0.62], [0.6, 0.7], [0.55, 0.92], [1.7, 1]], 12), 0, 0.12, 0, C('#6d5326'), 0, { s: [0.045, 0.26, 0.045] });
    var ft = CU.cfoot || (CU.cfoot = K.quiet(function () { return new T.TubeGeometry(new T.CatmullRomCurve3([V3(0, 0.2, 0), V3(0, 0.19, 0.1), V3(0, 0.13, 0.22), V3(0, 0.075, 0.3)]), k ? 3 : 8, 0.024, k ? 4 : 7); })); for (i = 0; i < 5; i++) { s = i * 1.2566 + 0.3; ch('timber', ft, 0, 0, 0, DARK, s, { uScale: 0.35, vScale: 0.15, vOff: 0.37 }); if (!k) ch('metal', B.geos.sphere, Math.sin(s) * 0.3, 0.034, Math.cos(s) * 0.3, C('#6d5326'), 0, { s: [0.04, 0.068, 0.05] }); }
    B.shade(x, y, z, 1.25, 0.66); B.shade(x + 0.06, y, z - 1.02, 0.42);
    // what lies on it: his lamp, his telephone, a blotter with a letter begun, a pen, post, two more account books, his keys
    var T0 = y + 0.8, top = on(x, T0, z, 0), cy8 = B.geos.cyl8;
    function flat(u, v, w, d, a, h, t, c) { top('paint', B.geos.beam, u - Math.sin(a) * d / 2, h, v - Math.cos(a) * d / 2, c, a, { s: [w, t, d] }); }   // (its middle at u, v)
    K.bankersLamp(x - 0.75, T0, z - 0.2, 0.12); K.telephone(x + 0.8, T0, z - 0.14, PI - 0.5);
    flat(0, -0.2, 0.52, 0.37, 0.02, 0, 0.004, C('#a9b79b')); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) { flat(q[0] * 0.225, -0.2 + q[1] * 0.15, 0.075, 0.075, 0.02, 0, 0.0055, LEA); });
    [[-0.045, -0.2, 0.21, 0.297, 0.1, 0.0045], [0.5, 0.17, 0.215, 0.3, -0.35, 0], [0.485, 0.155, 0.21, 0.297, -0.12, 0.0018], [0.51, 0.16, 0.225, 0.115, 0.32, 0.0036, '#e3d3ae'], [0.47, 0.2, 0.225, 0.115, -0.7, 0.0054]].forEach(function (q) { flat(q[0], q[1], q[2], q[3], q[4], q[5], 0.0016, C(q[6] || '#efe7d2')); });
    [['#274055', 0.05, 0.31, 0.235, 0.16], ['#5b4a2a', 0.038, 0.29, 0.215, -0.1]].forEach(function (b, n) { var h = n ? 0.05 : 0, c = C(b[0]); flat(-0.56, 0.24, b[2], b[3], b[4], h, 0.004, c); flat(-0.556, 0.24, b[2] - 0.014, b[3] - 0.012, b[4], h + 0.004, b[1] - 0.008, C('#e4d9bf')); flat(-0.56, 0.24, b[2], b[3], b[4], h + b[1] - 0.004, 0.004, c); });
    top('gloss', lathe('pen', [[0.12, 0], [0.55, 0.08], [0.9, 0.3], [1, 0.55], [1, 0.95], [0.7, 1], [0, 1]], 8), 0.085, 0.0115, -0.12, C('#20120d'), 0.7, { s: [0.0062, 0.142, 0.0062], pitch: -PI / 2 }); top('gold', cy8, 0.085 - Math.sin(0.7) * 0.076, 0.0115, -0.12 - Math.cos(0.7) * 0.076, WHITE, 0.7, { s: [0.0136, 0.007, 0.0136], pitch: -PI / 2 });
    top('metal', cy8, 0.4, 0, -0.3, BRASS, 0, { s: [0.075, 0.008, 0.075] }); top('gloss', cy8, 0.4, 0.008, -0.3, C('#1a2430'), 0, { s: [0.05, 0.036, 0.05] }); top('metal', cy8, 0.4, 0.044, -0.3, BRASS, 0, { s: [0.03, 0.01, 0.03] });
    if (k) return;
    top('metal', CU.key || (CU.key = K.quiet(function () { return new T.TorusGeometry(0.5, 0.05, 4, 14); })), 0.66, 0.002, 0.27, BRASS, 0, { s: [0.034, 0.034, 0.034], pitch: PI / 2 }); [0.5, 0.9, 1.5].forEach(function (a) { flat(0.66 + Math.sin(a) * 0.04, 0.27 + Math.cos(a) * 0.04, 0.007, 0.052, a, 0.0025, 0.002, C('#8b8a86')); });
  };
  var VASE = [[0.42, 0], [0.5, 0.03], [0.4, 0.08], [0.78, 0.4], [0.95, 0.72], [0.82, 1], [0.48, 1.2], [0.44, 1.28], [0.62, 1.38], [0.56, 1.36]];
  function vase(x, y, z, s, kind, mat, col) { B.geo(mat || 'majolica', lathe('vase2', VASE, 16), x, y, z, 0, 0.17 * s, 0.24 * s, 0.17 * s, col || WHITE, { cls: 'detail', uScale: 4, vScale: 1.3 }); if (kind) RP.Flora.plant(kind, x, y + 0.29 * s, z, 1, 0.62 * s, 1.1, [1, 1, 1]); }
  function pedestal(x, y, z, h, kind) { fboxAt('dressed', x, y, z, 0.4, 0.12, CREAM); fboxAt('dressed', x, y + 0.12, z, 0.3, h - 0.2, CREAM); fboxAt('dressed', x, y + h - 0.08, z, 0.38, 0.08, CREAM); vase(x, y + h, z, 1.15, kind, 'dressed', CREAM); B.shade(x, y, z, 0.32); }
  // a palm in a pot: arching fronds of narrow leaflets
  var KEN;
  K.kentia = function (x, y, z, s, k) {
    if (!KEN) KEN = K.quiet(function () {
      var P = [], N = [], U = [], I = [], r = M.rng(9), f, i, n = B.lite ? 9 : 14, m = B.lite ? 6 : 22, thick = B.lite ? 1.7 : 1;
      function tri(a, b, c, nn) { var o = P.length / 3; [a, b, c].forEach(function (p) { P.push(p.x, p.y, p.z); N.push(nn.x, nn.y, nn.z); U.push(0, 0); }); I.push(o, o + 1, o + 2); }
      for (f = 0; f < 9; f++) {
        var a = f * 2.4 + r() * 0.4, up = 0.75 + r() * 0.75, len = 1.15 + r() * 0.45, d = V3(Math.sin(a), 0, Math.cos(a)), sd = V3(d.z, 0, -d.x);
        var at = function (t) { return V3(0, 0, 0).addScaledVector(d, len * (0.12 * t + 0.62 * t * t)).add(V3(0, 0.1 + up * 1.35 * t - (0.55 + up * 0.25) * t * t * t, 0)); };
        for (i = 0; i < m; i++) { var p0 = at(i / m), p1 = at((i + 1) / m), w = V3(0, 0, 0).copy(sd).multiplyScalar(0.009 * (1 - i / m * 0.85)), nn = V3(0, 1, 0); tri(p0.clone().add(w), p0.clone().sub(w), p1, nn); }
        for (i = 0; i < n; i++) for (var e = -1; e <= 1; e += 2) {   // leaflets, longest in the middle, hanging a little
          var t = 0.34 + 0.64 * i / n, q = at(t), g = at(t + 0.02).sub(at(t)).normalize(), l = 0.42 * Math.sin(Math.PI * (0.2 + 0.72 * i / n)) + 0.05, o = V3(0, 0, 0).copy(sd).multiplyScalar(e * 0.86).addScaledVector(g, 0.62).add(V3(0, 0.1, 0)).normalize();
          var md = q.clone().addScaledVector(o, l * 0.5), tip = q.clone().addScaledVector(o, l).add(V3(0, -l * 0.3, 0)), wv = V3(0, 0, 0).copy(g).multiplyScalar(0.021 * thick), nm = V3(0, 1, 0).addScaledVector(sd, -e * 0.45).addScaledVector(d, 0.25).normalize();
          if (B.lite) { tri(q.clone().add(wv), tip, q.clone().sub(wv), nm); continue; }
          tri(q, md.clone().add(wv), md.clone().sub(wv), nm); tri(md.clone().add(wv), tip, md.clone().sub(wv), nm);
        }
      }
      var G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); G.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); G.setIndex(I); return G;
    });
    B.geo('leaf', KEN, x, y + 0.42 * s, z, k * 1.7, s, s, s, C(k % 2 ? '#3d5a28' : '#46642c'), { cls: 'detail' });
    B.geo('majolica', lathe('cachepot', [[0, 0], [0.7, 0], [0.76, 0.05], [0.98, 0.8], [1.06, 0.92], [1.02, 1], [0.92, 0.98], [0.9, 0.9], [0, 0.88]], 18), x, y, z, 0, 0.24 * s, 0.44 * s, 0.24 * s, k % 2 ? C('#dfe4ea') : WHITE, { cls: 'detail', uScale: 5, vScale: 1.6 }); B.shade(x, y, z, 0.42 * s);
  };
  function fboxAt(mat, x, y, z, w, h, col) { B.box(mat, x, y, z, w, h, w, 0, { col: col, ao: 0.1, cls: 'detail', uvs: 1.5, bottom: true }); }

  // a round stone column h tall, r its shaft: a block, a foot, a swelling shaft, a head
  K.column = function (x, y, z, h, r, col) {
    col = col || CREAM; var o = { cls: 'shell', uvs: 1.5 }; B.box('dressed', x, y, z, r * 3, r * 0.7, r * 3, 0, { col: col, ao: 0.1, cls: 'shell', uvs: 1.5, noTop: false });
    B.geo('dressed', lathe('colfoot', [[1.32, 0], [1.38, 0.1], [1.3, 0.24], [1.08, 0.34], [1.06, 0.46], [1.2, 0.58], [1.14, 0.72], [1, 0.8]], 20), x, y + r * 0.7, z, 0, r, r, r, col, o);
    B.geo('dressed', lathe('colshaft', [[1, 0], [1.01, 0.33], [0.95, 0.7], [0.86, 1]], 20), x, y + r * 1.5, z, 0, r, h - r * 3.1, r, col, { cls: 'shell', uvs: 1.5, vScale: h, uScale: 0.8 });
    B.geo('dressed', lathe('colhead', [[0.86, 0], [1, 0.06], [0.88, 0.16], [0.88, 0.5], [1.05, 0.62], [1.35, 0.92], [1.42, 1]], 20), x, y + h - r * 1.6, z, 0, r, r * 1.1, r, col, o);
    B.box('dressed', x, y + h - r * 0.5, z, r * 3, r * 0.5, r * 3, 0, { col: col, ao: 0, cls: 'shell', bottom: true, uvs: 2 }); B.shade(x, y, z, r * 2.1);
  };

  // ------------------------------------------------------------------ Villa Calcara: the terrace and the garden
  // a wind rose let into paving, R metres across its half: two rings, sixteen points in two tones
  K.compass = function (mx, mz, y, R, lift) {
    var DARK = C('#6f675c'), GREY = C('#b9ae9c'), PALE2 = C('#efe6d4'), OCH = C('#c79a63'), bk = B.bucket('dressed', mx, mz, 'detail'), e = y + (lift || 0.014), f = e + 0.006, q = R / 3.5;
    function at(a, r, yy) { return V3(mx + Math.sin(a) * r * q, yy, mz - Math.cos(a) * r * q); }
    function ring(r0, r1, c, yy) { for (var k = 0; k < 40; k++) { var a = k / 40 * 2 * PI, b = (k + 1) / 40 * 2 * PI; B.quad(bk, at(b, r0, yy), at(a, r0, yy), at(a, r1, yy), at(b, r1, yy), [b * r0 / 2, 0, a * r0 / 2, 0, a * r1 / 2, (r1 - r0) / 2, b * r1 / 2, (r1 - r0) / 2], c); } }
    // (a dark ground under it: pale points on pale paving read as broken slabs)
    for (var n = 0; n < 40; n++) { var a0 = n / 40 * 2 * PI, a1 = (n + 1) / 40 * 2 * PI; B.tri(bk, at(0, 0, e), at(a1, 3.1, e), at(a0, 3.1, e), [0, 0, 1.5 * Math.sin(a1), 1.5 * Math.cos(a1), 1.5 * Math.sin(a0), 1.5 * Math.cos(a0)], DARK); }
    ring(3.06, 3.5, PALE2, e + 0.002); ring(2.3, 2.42, OCH, e + 0.002);
    [[8, 0.196, 1.5, 0.42], [4, 0.785, 2.3, 0.5], [4, 0, 2.95, 0.55]].forEach(function (s, l) {
      for (var k = 0; k < s[0]; k++) { var a = s[1] + k / s[0] * 2 * PI + (l ? 0 : 0.196), yy = f + l * 0.004, T0 = at(a, s[2], yy), M0 = at(a, 0, yy);
        [[-1, l === 1 ? OCH : GREY], [1, PALE2]].forEach(function (g) { var S0 = at(a + g[0] * PI / (l ? 4 : 8), s[3], yy); if (g[0] < 0) B.tri(bk, M0, T0, S0, [0, 0, 0, 1, 0.3, 0.3], g[1]); else B.tri(bk, M0, S0, T0, [0, 0, 0.3, 0.3, 0, 1], g[1]); }); }
    });
  };
  // bands of darker stone let into the paving, a wind rose, pots along the balustrade and either side of the doors
  K.terrace = function (cx, cz, w, d, y) {
    var GREY = C('#a39a8c'), i, e = y + 0.006;
    function band(x, z, bw, bd) { B.quad(B.bucket('dressed', x, z, 'detail'), V3(x - bw / 2, e, z + bd / 2), V3(x + bw / 2, e, z + bd / 2), V3(x + bw / 2, e, z - bd / 2), V3(x - bw / 2, e, z - bd / 2), [0, 0, bw / 2, 0, bw / 2, bd / 2, 0, bd / 2], GREY); }
    var x0 = cx - w / 2 + 1.6, x1 = cx + w / 2 - 1.6, z0 = cz - d / 2 + 1.7, z1 = cz + d / 2 - 1.6;
    band(cx, z0, x1 - x0 + 0.44, 0.44); band(cx, z1, x1 - x0 + 0.44, 0.44); band(x0, cz, 0.44, z1 - z0 - 0.44); band(x1, cz, 0.44, z1 - z0 - 0.44);
    [-168.5, -159.5].forEach(function (x) { band(x, cz, 0.44, z1 - z0 - 0.44); }); [[x0, -177.5 - 3.5], [-177.5 + 3.5, -168.5], [-168.5, -159.5], [-159.5, x1]].forEach(function (q) { band((q[0] + q[1]) / 2, 50, q[1] - q[0] - 0.44, 0.44); });
    K.compass(-177.5, 50, y, 3.5, 0.006);
    for (i = 0; i < 8; i++) { var px = cx - w / 2 + 1 + i * 4.7; if (Math.abs(px + 178) > 2.6) K.planter(px, y, cz + d / 2 - 0.75, 0, { pot: true, green: i % 3 !== 1 }); }
    for (i = 0; i < 4; i++) { K.planter(cx - w / 2 + 0.75, y, 41 + i * 6, 0, { pot: true, green: i % 2 === 0 }); if (i) K.planter(cx + w / 2 - 0.75, y, 41 + i * 6, 0, { pot: true, green: i % 2 === 1 }); }
    [-176, -170, -164].forEach(function (x) { [-1.75, 1.75].forEach(function (o) { K.oliveJar(x + o, y, 37.05); }); });
  };
  // a big terracotta jar with a clipped ball of green
  K.oliveJar = function (x, y, z) {
    B.geo('clay', lathe('jar', [[0, 0], [0.62, 0], [0.7, 0.04], [0.92, 0.35], [1, 0.62], [0.9, 0.84], [0.78, 0.92], [0.9, 0.96], [0.92, 1.02], [0.82, 1.03], [0.74, 0.96], [0, 0.94]], 20), x, y, z, M.hash2(x, z) * 6, 0.31, 0.62, 0.31, C('#b56f4c'), { cls: 'detail', uScale: 2, vScale: 1 });
    RP.Flora.plant('topiary', x, y + 0.6, z, M.hash2(z, x) * 6, 1.12, 1, [1, 1, 1]); B.shade(x, y, z, 0.6);
  };
  // the garden north of the house: flagged paths over the lawn, flowering borders at the foot of the walls
  K.villaGarden = function (y) {
    var W = RP.W, F2 = RP.Flora, P = function (l) { return l.map(function (q) { return { x: q[0], z: q[1] }; }); }, o = { col: C('#cfc6b4'), uvs: 3, cls: 'shell', lift: 0.03, step: 0.5, cols: [-0.75, -0.25, 0.25, 0.75], skirt: 0.12, ground: function (x, z) { return Math.max(W.terrainH(x, z), K.drawnY(x, z)); } }, r = M.rng(19), i;
    var walk = [[-171, 7], [-171, 12.4], [-170.2, 14.6], [-168.2, 16.2], [-165.6, 16.9], [-163.2, 17], [-157.2, 16.3], [-153.7, 14.9]];
    K.sinkUnder(walk, 2.1, 5); K.sinkUnder([[-157.75, 27], [-153.95, 27]], 2.1, 5);
    B.ribbon('flags', P(walk), 1.5, o);
    o.cols = [-0.85, -0.3, 0.3, 0.85]; B.ribbon('flags', P([[-157.75, 27], [-153.95, 27]]), 1.7, o);
    function bush(k, x, z, s) { var h = W.terrainH(x, z); F2.plant(k, x, h - 0.06, z, r() * 6, s * (0.85 + r() * 0.3), 0.9 + r() * 0.2, [0.92 + r() * 0.16, 0.94 + r() * 0.12, 0.9 + r() * 0.16]); }
    function row(x0, z0, x1, z1, step, kinds) { var L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / step), i; for (i = 0; i <= n; i++) { var t = i / n, k = kinds[i % kinds.length]; bush(k, x0 + (x1 - x0) * t + (r() - 0.5) * 0.2, z0 + (z1 - z0) * t + (r() - 0.5) * 0.2, k === 'oleander' ? 0.62 : k === 'flowers' ? 1.1 : 0.55); } }
    var A = ['flowers', 'rosemary', 'flowers', 'cistus', 'flowers', 'oleander'], N = ['oleander', 'flowers', 'flowers', 'cistus', 'flowers'];
    row(-181.5, 17.1, -167, 17.1, 0.75, A); row(-161, 17.1, -158.6, 17.1, 0.7, A); row(-157.2, 19, -157.2, 24.4, 0.75, A); row(-157.2, 29.6, -157.2, 35, 0.75, A);   // round the house
    row(-160, 6.9, -147, 6.9, 0.9, N); row(-194.9, 8, -194.9, 35, 1.0, N); row(-139, 17.6, -139, 43, 1.0, N); row(-187.2, 7, -173.5, 7, 0.9, N);   // along the garden wall
    for (i = 0; i < 90; i++) { var x = -195 + r() * 56, z = 7 + r() * 28; if (x > -183 && z > 16 || Math.abs(x + 171) < 1.4 || Math.abs(z - 16) < 1.6 || K.onPaved(x, z, 0.4)) continue; var h = W.terrainH(x, z); F2.plant('grass', x, h - 0.02, z, r() * 6, 0.45 + r() * 0.3, 0.7, [0.8, 1.05, 0.7]); }   // tufts the mower missed
  };

  // The forecourt inside the villa's front gate: setts from where the asphalt ends, round the umbrella pine in its bed; a kerb of
  // pale stone, iron gates standing open, a booth one could sit in. (The road used to run on through the booth and the pine)
  K.forecourt = function (y) {
    var P = [[-130.6, 17.6], [-132.2, 15.2], [-137.6, 10.2], [-138.4, 9], [-141, 8.7], [-145.4, 9.1], [-149.6, 8.5], [-152.4, 9.2], [-154.2, 11.4], [-154.2, 13.8], [-152.6, 16.2], [-150, 17], [-142.6, 16.6], [-138.4, 20.2], [-137.6, 21.8], [-136.2, 21.8]];
    K.pave('setts', [-155, 8, -130, 22], K.sdPoly(P));
    K.inlay([[-130.9, 17.35], [-133.6, 19.4], [-136.3, 21.45]], 0.34); K.inlay([[-138, 10.2], [-138, 15.8]], 0.7);   // where the asphalt ends; the gate's threshold
    K.inlay([[-141.2, 8.95], [-145.4, 9.35], [-149.6, 8.75], [-152.2, 9.4], [-153.95, 11.5], [-153.95, 13.7], [-152.5, 15.95], [-150.2, 16.7]], 0.3);
    var px = -150, pz = 12, e = K.treeBed(px, pz, 1.5), i, r = M.rng(77), kinds = ['gerRed', 'flowers', 'rosemary', 'gerPink'];
    if (e != null) for (i = 0; i < 9; i++) RP.Flora.plant(kinds[i % 4], px + Math.cos(i * 0.698) * 0.95, e - 0.05, pz + Math.sin(i * 0.698) * 0.95, r() * 6, 0.6 + r() * 0.2, 0.9, [1, 1, 1]);
    // the gates, folded back; the booth's plinth, eaves, door, windows and lantern
    K.railing(-138.45, 10.12, y - 0.1, -141.1, 9.62, y - 0.1, { h: 2.3 }); K.railing(-138.45, 15.88, y - 0.1, -140.9, 16.9, y - 0.1, { h: 2.3 });
    var bx = -142.8, bz = 11.6, wall = C('#cfc2ab'), F = [[1.1, 0, 1, 0], [-1.1, 0, -1, 0], [0, 1.1, 0, 1]].map(function (q) { var f = K.faceFrame(bx, bz, 1, 0, q[0], q[1], q[2], q[3]); f.fyaw = Math.atan2(q[2], q[3]); return f; });
    B.box('dressed', bx, y - 0.5, bz, 2.34, 0.92, 2.34, 0, { col: C('#d2c7b2'), cls: 'detail', uvs: 1.6 }); B.box('timber', bx, y + 2.5, bz, 2.56, 0.1, 2.56, 0, { col: C('#5b4636'), cls: 'detail', uvs: 1, ao: 0, bottom: true });
    RP.Open.add(F[0], 0, y + 0.95, 1.05, 1.05, 'window', { shut: 0, edge: 1, col: C('#3e5a48'), wall: wall }); RP.Open.add(F[2], -0.3, y + 0.95, 1.05, 1.05, 'window', { shut: 0, edge: 1, col: C('#3e5a48'), wall: wall }); RP.Open.add(F[1], 0, y - 0.06, 0.9, 2.1, 'door', { col: C('#3e5a48'), edge: 1, wall: wall });
    K.wallLamp(F[2], 0.7, y + 1.75);
  };

  // ------------------------------------------------------------------ Villa Calcara: the hall and the study
  // y: the floor's surface, h: from there to the ceiling. The hall is L-shaped round the study in the north-west corner.
  K.villaRooms = function (y, h) {
    var IVORY = C('#e6dcc6'), hall = { up: ['lime', C('#e2cfa6')], low: ['paint', C('#ddd2ba')], wood: 'paint', trim: IVORY }, study = { up: ['lime', C('#5d7a68')], low: ['timber', WALNUT], wood: 'timber', trim: DARK }, i, F, D = 2.35;
    var S = frame(-170, 35.8, 0, 0, 0, -1), N = frame(-165, 18.2, 0, 0, 0, 1), E = frame(-158.2, 27, 0, 0, -1, 0), P = frame(-171.8, 22, 0, 0, 1, 0), J = frame(-176.9, 26.2, 0, 0, 0, 1), WW = frame(-181.8, 31, 0, 0, 1, 0);
    lining(S, 23.6, y, h, [[-7, -5, 2.55], [-1, 1, 2.55], [5, 7, 2.55]], hall); lining(E, 17.6, y, h, [[-1.2, 1.2, D]], hall); lining(N, 13.6, y, h, [[-0.2, 2.2, D]], hall);
    lining(P, 7.6, y, h, [[-3.8, -1.8, D]], hall); lining(J, 9.8, y, h, [[1.5, 3.5, D]], hall); lining(WW, 9.6, y, h, null, hall); lining(frame(-171.8, 26, 0, 0, 1, 0), 0.4, y, h, null, hall); lining(frame(-171.9, 26.2, 0, 0, 0, 1), 0.2, y, h, null, hall);
    // the study's outside corner: a painted guard up its edge, and a block where the rail goes round it
    B.box('paint', -171.801, y, 26.201, 0.062, h - 0.66, 0.062, 0, { col: IVORY, ao: 0, cls: 'detail', uvs: 1 }); B.box('paint', -171.776, y + 0.958, 26.224, 0.056, 0.054, 0.056, 0, { col: IVORY, ao: 0, cls: 'detail', uvs: 1, bottom: true });
    var n = frame(-177, 18.2, 0, 0, 0, 1), e = frame(-172.2, 22, 0, 0, -1, 0), s = frame(-177, 25.8, 0, 0, 0, -1), w = frame(-181.8, 22, 0, 0, 1, 0);
    study.th = 0; lining(n, 9.6, y, h, null, study); lining(e, 7.6, y, h, [[1.8, 3.8, D]], study); lining(s, 9.6, y, h, [[-3.6, -1.6, D]], study); lining(w, 7.6, y, h, null, study);
    // ceilings: boards under dark beams, a cornice
    K.run('lime', [[-181.8, 35.8], [-181.8, 26.2], [-171.8, 26.2], [-171.8, 18.2], [-158.2, 18.2], [-158.2, 35.8]], y + h - 0.3, Q.fit(Q.STRING, 1.02), CREAM, {}); K.run('timber', [[-181.8, 25.8], [-181.8, 18.2], [-172.2, 18.2], [-172.2, 25.8]], y + h - 0.24, Q.fit(Q.STRING, 0.8), DARK, {});
    for (i = 0; i < 10; i++) { var bz = 19.3 + i * 1.75; B.box('timber', bz < 26 ? -165 : -170, y + h - 0.2, bz, bz < 26 ? 13.5 : 23.5, 0.2, 0.2, 0, { col: OAK, ao: 0, cls: 'detail', bottom: true, noTop: true, uvs: 1 }); }
    for (i = 0; i < 5; i++) B.box('timber', -177, y + h - 0.16, 19.3 + i * 1.6, 9.5, 0.16, 0.18, 0, { col: DARK, ao: 0, cls: 'detail', bottom: true, noTop: true, uvs: 1 });
    // two stone columns under a beam part the hall in two, on the line of the study's south wall
    B.box('dressed', -165.1, y + h - 0.62, 26, 13.8, 0.62, 0.42, 0, { col: CREAM, ao: 0, cls: 'shell', bottom: true, noTop: true, uvs: 2 }); K.run('dressed', K.rect(-165.1, 26, 13.8, 0.42), y + h - 0.68, Q.fit(Q.STRING, 0.5), CREAM, {});
    [-167.3, -162.4].forEach(function (cx) { K.column(cx, y, 26, h - 0.62, 0.2); });
    // light
    K.chandelier(-166, y + h, 28.4, 0.62, 8, 1.0, 1.7); K.chandelier(-177, y + h, 22, 0.46, 6, 0.95, 1.3); K.chandelier(-176.8, y + h, 31, 0.5, 6, 0.95, 1.55); K.chandelier(-166.2, y + h, 22.3, 0.5, 6, 0.78, 1.2); K.floorLamp(-158.85, y, 30.1);
    [-3, 3].forEach(function (u) { K.sconce(S, u, y + 1.85); });
    // the hall: curtains on the terrace side, a rug under the sofa, a table with flowers in the middle of the north end
    [-6, 0, 6].forEach(function (u) { curtains(S, u, y, 2.3, 2.92, C('#e9d9b8')); });
    rug(-167.6, y + 0.008, 30, 6.2, 4.2); rug(-166.2, y + 0.008, 22.3, 2.6, 4.2, C('#b9c7d6')); rug(-176.2, y + 0.008, 31, 4.4, 6.2, C('#d6d9c8'));
    K.sofa(-168, y, 29.98, 0, 3, C('#2d6470'), C('#d9a441'));
    B.box('timber', -168, y + 0.3, 31.75, 1.3, 0.06, 0.66, 0, { col: WALNUT, ao: 0, uvs: 1, cls: 'detail', bottom: true }); [[-0.56, -0.26], [0.56, -0.26], [-0.56, 0.26], [0.56, 0.26]].forEach(function (l) { B.geo('timber', lathe('fleg', LEG, 8), -168 + l[0], y, 31.75 + l[1], 0, 0.04, 0.3, 0.04, DARK, { cls: 'detail' }); });
    B.shade(-168, y, 31.75, 0.75, 0.45); vase(-167.85, y + 0.36, 31.72, 0.62, 'gerPink'); [['#8a3b2e', 0.1], ['#e4d9bf', 0.135], ['#2f4f5f', 0.165]].forEach(function (b, k) { B.box('paint', -168.38 + k * 0.012, y + 0.36 + (k ? k * 0.035 : 0), 31.78, 0.3 - k * 0.03, 0.033, 0.22 - k * 0.02, 0.2 + k * 0.25, { col: C(b[0]), ao: 0, cls: 'detail' }); });
    // a velvet bench across from the sofa, tall plants in the corners, a round table for the hall's flowers
    B.geo('cloth', pad(1.5, 0.16, 0.55, 0.06, 0.03), -167.1, y + 0.4, 33.35, 0, 1, 1, 1, C('#d9a441'), { cls: 'detail' }); B.geo('timber', pad(1.42, 0.07, 0.48, 0.02), -167.1, y + 0.3, 33.35, 0, 1, 1, 1, DARK, { cls: 'detail' });
    [[-0.64, -0.18], [0.64, -0.18], [-0.64, 0.18], [0.64, 0.18]].forEach(function (l) { B.geo('timber', lathe('fleg', LEG, 8), -167.1 + l[0], y, 33.35 + l[1], 0, 0.035, 0.28, 0.035, DARK, { cls: 'detail' }); }); B.shade(-167.1, y, 33.35, 0.85, 0.36);
    [[-159.05, 19.1, 1.05], [-159.1, 34.95, 1], [-181, 27, 1.1], [-181, 35, 1], [-171.1, 27, 0.95]].forEach(function (q, k) { K.kentia(q[0], y, q[1], q[2], k); });
    B.geo('timber', lathe('rtable', [[0.5, 0], [0.52, 0.03], [0.18, 0.12], [0.12, 0.4], [0.2, 0.62], [0.13, 0.86], [0.42, 0.95], [1, 0.95], [1.02, 0.975], [1, 1], [0, 1]], 24), -166.2, y, 22.3, 0, 0.62, 0.76, 0.62, WALNUT, { cls: 'detail', uvs: 1 }); vase(-166.2, y + 0.76, 22.3, 1.7, 'gerPink'); B.shade(-166.2, y, 22.3, 0.6);
    K.sideboard(-162, y, 21, 0, 1.6, 0.8, 0.92, C('#6b4129'), true); vase(-162, y + 0.93, 21, 1.5, 'gerRed'); [-0.55, 0.55].forEach(function (o) { K.tableLamp(-162 + o, y + 0.93, 21, 0.9); });
    K.piano(-160.55, y, 32.7, -PI / 2 - 0.35);
    [29.2, 32.8].forEach(function (z) { K.sofa(-181.25, y, z, PI / 2, 0.98, C('#a8583a'), WHITE); }); K.sideboard(-181.42, y, 31, PI / 2, 0.9, 0.6, 0.66); K.tableLamp(-181.45, y + 0.67, 31, 1.15);
    K.picture(WW, 0, y + 1.6, 1.7, 1.15, 0); K.picture(J, -2.6, y + 1.45, 1.35, 1.2, 2); K.picture(N, -4.2, y + 1.5, 1.2, 1.3, 1); K.picture(N, 4.6, y + 1.5, 1.2, 1.3, 3); K.picture(P, 1.0, y + 1.5, 1.5, 1.1, 3); K.picture(E, 5.6, y + 1.55, 1.5, 1.05, 2);
    K.sideboard(-158.5, y, 22.2, -PI / 2, 1.5, 0.45, 0.86); K.picture(E, -4.8, y + 1.25, 1.0, 1.45, -1); K.tableLamp(-158.5, y + 0.87, 21.7, 1); vase(-158.5, y + 0.87, 22.7, 0.8, 'gerPink');
    pedestal(-167.1, y, 18.75, 1.1, 'topiary'); pedestal(-160.8, y, 18.75, 1.1, 'topiary');
    // the study: a rug, a picture behind the desk, a chest with a globe on it
    rug(-177.4, y + 0.008, 21.6, 4.8, 3.3, C('#8fb0a4')); K.picture(n, -1, y + 1.55, 1.5, 1.05, 0); K.picture(n, 2.7, y + 1.5, 0.8, 1.0, 1);
    K.sideboard(-173.6, y, 18.55, 0, 1.3, 0.5, 0.86, WALNUT); B.geo('art', B.geos.sphere, -173.5, y + 1.17, 18.55, 0.6, 0.36, 0.36, 0.36, C('#b9d0c4'), { cls: 'detail', uScale: 0.45, vScale: 0.45, uOff: 0.02, vOff: 0.52 }); B.geo('metal', lathe('gfoot', [[1, 0], [0.9, 0.1], [0.2, 0.25], [0.15, 1]], 12), -173.5, y + 0.87, 18.55, 0, 0.11, 0.12, 0.11, BRASS, { cls: 'detail' });
    K.sofa(-174, y, 21.9, -PI / 2 - 0.5, 0.95, C('#6a3a26'), WHITE); K.tableLamp(-173.95, y + 0.87, 18.6, 0.95);
  };
})();
