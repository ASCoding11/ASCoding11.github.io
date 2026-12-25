/*
 * The map's landmarks (part of RP.Kit), built in relief: the cathedral, the second town's church, their bell towers and
 * domes, the fountain. (Until December 2026 their fronts were pictures on flat walls.)
 *
 * They are made with a few mason's tools. A profile is a list of [out, up] in metres, from the bottom up; F is a wall
 * face (K.faceFrame), u along it to the right, y a height.
 *   K.run      a moulding along a line of corners (K.rect, K.ngon, or open), mitred at each: plinths, cornices, capitals
 *   K.rib      an arched band of stone standing out from a wall, its blocks in one colour or in two
 *   K.courses  a wall in courses of two colours, whose joints fall on those of the scanned stone
 *   K.post     a slim column with a turned base and capital
 *   K.cupola   a drum with windows, a tiled dome with ribs, a lantern
 *   K.tower    a bell tower: storeys with their openings, then an open belfry with its bell in it
 * An arch is `rise` high over its springing line; where that is more than half its width it is a pointed one, of two
 * circles, as in RP.Open (which draws the windows and doors).
 */
(function () {
  'use strict';
  var T = THREE, W = RP.W, B = RP.B, K = RP.Kit, O = RP.Open, C = K.C, fp = K.fp, fbox = K.fbox, PI = Math.PI;
  var WHITE = C('#ffffff');
  function smooth(mat) { return mat === 'stone' || mat === 'marble' ? 'dressed' : mat; }   // (the scanned blocks' joints cut across a moulding)
  function V3(x, y, z) { return new T.Vector3(x, y, z); }
  function frame(x, z, lx, lz, nx, nz) { var F = K.faceFrame(x, z, 1, 0, lx, lz, nx, nz); F.fyaw = Math.atan2(nx, nz); return F; }
  function facet(x, z, r, a) { return frame(x, z, Math.sin(a) * r, Math.cos(a) * r, Math.sin(a), Math.cos(a)); }   // one side of an n-sided drum
  function tone(hex, k) { return RP.col(hex).multiplyScalar(k); }
  // a wall's own colour as RP.Open wants it
  function seen(mat, c) { var m = RP.MTDEF[mat].mean; return new T.Color(c.r * m[0] * 0.96, c.g * m[1] * 0.96, c.b * m[2] * 0.96); }

  // ------------------------------------------------------------------ mouldings
  K.rect = function (x, z, w, d) { w /= 2; d /= 2; return [[x - w, z + d], [x + w, z + d], [x + w, z - d], [x - w, z - d]]; };
  K.ngon = function (x, z, r, n, a0) { var P = [], q = r / Math.cos(PI / n), i, a; for (i = 0; i < n; i++) { a = (a0 || 0) + (i - 0.5) * 2 * PI / n; P.push([x + Math.sin(a) * q, z + Math.cos(a) * q]); } return P; };
  // o: open (the line has two ends), cls, uvs, square (its ends are cut along the wall's normal; else as they come)
  K.run = function (mat, P, y, prof, col, o) {
    o = o || {};
    var n = P.length, m = o.open ? n - 1 : n, N = [], V = [], i, j, a, b, L, us = o.uvs || 1.5, cx = 0, cz = 0, at = 0, low = col.clone().multiplyScalar(0.66);
    for (i = 0; i < n; i++) { cx += P[i][0] / n; cz += P[i][1] / n; }
    for (i = 0; i < m; i++) { a = P[i]; b = P[(i + 1) % n]; L = Math.hypot(b[0] - a[0], b[1] - a[1]); N.push([-(b[1] - a[1]) / L, (b[0] - a[0]) / L, L]); }
    for (i = 0; i < n; i++) {   // how a corner moves as the moulding stands out from the wall
      a = N[o.open ? Math.max(0, i - 1) : (i + m - 1) % m]; b = N[o.open ? Math.min(m - 1, i) : i]; L = 1 + a[0] * b[0] + a[1] * b[1];
      V.push([(a[0] + b[0]) / L, (a[1] + b[1]) / L]);
    }
    var bk = B.bucket(smooth(mat), cx, cz, o.cls || 'detail');
    function at3(i, q) { return V3(P[i][0] + V[i][0] * q[0], y + q[1], P[i][1] + V[i][1] * q[0]); }
    for (i = 0; i < m; i++) {
      var v = 0, k = (i + 1) % n;
      for (j = 0; j < prof.length - 1; j++) {
        var p = prof[j], q = prof[j + 1], s = Math.hypot(q[0] - p[0], q[1] - p[1]); if (s < 1e-4) continue;
        B.quad(bk, at3(i, p), at3(k, p), at3(k, q), at3(i, q), [at / us, v / us, (at + N[i][2]) / us, v / us, (at + N[i][2]) / us, (v + s) / us, at / us, (v + s) / us], (p[0] - q[0]) / s < -0.3 ? low : col);
        v += s;
      }
      at += N[i][2];
    }
  };
  // the order's mouldings, and one stretched or shrunk to a height
  var PLINTH = [[0, 0], [0.13, 0], [0.13, 0.72], [0.10, 0.78], [0.11, 0.84], [0.05, 0.92], [0, 0.94]];
  var FOOT = [[0, 0], [0.12, 0], [0.12, 0.22], [0.09, 0.26], [0.10, 0.34], [0.03, 0.40], [0.04, 0.45], [0, 0.48]];
  var HEAD = [[0, 0], [0.05, 0.03], [0.05, 0.08], [0.01, 0.11], [0.03, 0.20], [0.12, 0.30], [0.15, 0.33], [0.15, 0.45], [0, 0.46]];
  var STRING = [[0, 0], [0.04, 0.02], [0.07, 0.10], [0.13, 0.14], [0.13, 0.24], [0, 0.29]];
  var CORNICE = [[0, 0], [0.05, 0.02], [0.05, 0.13], [0.10, 0.15], [0.14, 0.26], [0.30, 0.32], [0.33, 0.35], [0.33, 0.47], [0.38, 0.50], [0.45, 0.60], [0.45, 0.66], [-0.3, 0.72]];
  function fit(prof, k, kh) { return prof.map(function (p) { return [p[0] * k, p[1] * (kh || k)]; }); }
  // a flat pilaster on a face, with its foot and head
  function pilaster(mat, F, u, y, h, w, dep, col, o) {
    o = o || {}; var a = fp(F, u - w / 2, y, 0), b = fp(F, u - w / 2, y, dep), c = fp(F, u + w / 2, y, dep), d = fp(F, u + w / 2, y, 0), P = [[a.x, a.z], [b.x, b.z], [c.x, c.z], [d.x, d.z]], s = o.s || 1;
    fbox(mat, F, u, y, w, h, dep, col, o.cls || 'detail', 0, { uvs: o.uvs || 1.5, ao: 0.1 });
    K.run(mat, P, y, fit(FOOT, s), col, { open: true }); K.run(mat, P, y + h - 0.46 * s, fit(HEAD, s), col, { open: true });
  }

  // ------------------------------------------------------------------ arches
  // the line of an arch from left to right, t metres outside the opening
  function arc(w, rise, n, t) {
    var hw = w / 2, P = [], i, c, R, a, q; t = t || 0;
    if (rise > hw + 1e-3) {
      c = (rise * rise - hw * hw) / (2 * hw); R = hw + c + t; a = Math.acos(c / R); n = 2 * Math.ceil(n / 2);
      for (i = 0; i <= n; i++) { q = a * (i <= n / 2 ? i : n - i) / (n / 2); P.push([(i <= n / 2 ? 1 : -1) * (c - R * Math.cos(q)), R * Math.sin(q)]); }
    } else { R = (hw * hw + rise * rise) / (2 * rise); a = Math.asin(Math.min(1, hw / R)); c = rise - R; for (i = 0; i <= n; i++) { q = -a + 2 * a * i / n; P.push([(R + t) * Math.sin(q), c + (R + t) * Math.cos(q)]); } }
    return P;
  }
  // half the opening's width at a height over its springing line
  function half(w, rise, y) {
    var hw = w / 2, c, R; if (y <= 0) return hw; if (y >= rise) return 0;
    if (rise > hw + 1e-3) { c = (rise * rise - hw * hw) / (2 * hw); R = hw + c; return Math.max(0, Math.sqrt(R * R - y * y) - c); }
    R = (hw * hw + rise * rise) / (2 * rise); return Math.sqrt(Math.max(0, R * R - (y - rise + R) * (y - rise + R)));
  }
  // the curved underside of an arch, from z0 to z1 out from the face (z0 the further in)
  function soffit(mat, F, u, y, P, z0, z1, col, cls, us) {
    var bk = B.bucket(mat, F.x, F.z, cls || 'detail'), s = 0, i, a, b, l; us = us || 1.5;
    for (i = 0; i < P.length - 1; i++) { a = P[i]; b = P[i + 1]; l = Math.hypot(b[0] - a[0], b[1] - a[1]); B.quad(bk, fp(F, u + a[0], y + a[1], z0), fp(F, u + b[0], y + b[1], z0), fp(F, u + b[0], y + b[1], z1), fp(F, u + a[0], y + a[1], z1), [s / us, z0 / us, (s + l) / us, z0 / us, (s + l) / us, z1 / us, s / us, z1 / us], col); s += l; }
  }
  // o: n (blocks), alt (every other one's colour), out (how far off the wall it starts), back (seen from behind too), cls
  K.rib = function (mat, F, u, y, w, rise, t, dep, col, o) {
    o = o || {}; var z = o.out || 0, f = z + dep, n = o.n || 12, a, b, bk = B.bucket(smooth(mat), F.x, F.z, o.cls || 'detail'), i, c, s = 0, l, q; if (B.lite && !o.alt) n = Math.max(6, Math.round(n * 0.6)); a = arc(w, rise, n); b = arc(w, rise, n, t); n = a.length - 1;
    var P = function (p, z) { return fp(F, u + p[0], y + p[1], z); };
    for (i = 0; i < n; i++) {
      c = o.alt && i % 2 ? o.alt : col; l = Math.hypot(b[i + 1][0] - b[i][0], b[i + 1][1] - b[i][1]); q = [s / 1.5, 0, (s + l) / 1.5, 0, (s + l) / 1.5, t / 1.5, s / 1.5, t / 1.5]; s += l;
      B.quad(bk, P(a[i], f), P(a[i + 1], f), P(b[i + 1], f), P(b[i], f), q, c);
      B.quad(bk, P(a[i], z), P(a[i + 1], z), P(a[i + 1], f), P(a[i], f), q, c.clone().multiplyScalar(0.7));
      B.quad(bk, P(b[i], f), P(b[i + 1], f), P(b[i + 1], z), P(b[i], z), q, c);
      if (o.back) B.quad(bk, P(a[i + 1], z), P(a[i], z), P(b[i], z), P(b[i + 1], z), q, c);
    }
  };
  // a filled arch (the field over a door)
  function lunette(mat, F, u, y, w, rise, out, uv, col) {
    var P = arc(w, rise, B.lite ? 8 : 14), bk = B.bucket(mat, F.x, F.z, 'detail'), i, a, b;
    for (i = 0; i < P.length - 1; i++) { a = P[i]; b = P[i + 1]; B.quad(bk, fp(F, u + a[0], y, out), fp(F, u + b[0], y, out), fp(F, u + b[0], y + b[1], out), fp(F, u + a[0], y + a[1], out), [uv(a[0]), uv(0, 0), uv(b[0]), uv(0, 0), uv(b[0]), uv(0, b[1]), uv(a[0]), uv(0, a[1])], col || WHITE); }
  }
  // a turned ring lying on a face: round windows
  function ring(mat, F, u, y, r, t, dep, col) {
    var n = B.lite ? 14 : 28, bk = B.bucket(smooth(mat), F.x, F.z, 'detail'), i, a, b, P = function (a, r, z) { return fp(F, u + Math.sin(a) * r, y + Math.cos(a) * r, z); };
    for (i = 0; i < n; i++) { a = -i / n * 2 * PI; b = -(i + 1) / n * 2 * PI; var q = [i * 0.2, 0, i * 0.2 + 0.2, 0, i * 0.2 + 0.2, 0.2, i * 0.2, 0.2]; B.quad(bk, P(b, r, dep * 0.55), P(a, r, dep * 0.55), P(a, r + t * 0.5, dep), P(b, r + t * 0.5, dep), q, col); B.quad(bk, P(b, r + t * 0.5, dep), P(a, r + t * 0.5, dep), P(a, r + t, dep * 0.4), P(b, r + t, dep * 0.4), q, col); }
  }

  // ------------------------------------------------------------------ walls
  function rect(bk, F, u0, u1, y0, y1, out, us, col, yb) { B.quad(bk, fp(F, u0, y0, out), fp(F, u1, y0, out), fp(F, u1, y1, out), fp(F, u0, y1, out), [u0 / us, (y0 - (yb || 0)) / us, u1 / us, (y0 - (yb || 0)) / us, u1 / us, (y1 - (yb || 0)) / us, u0 / us, (y1 - (yb || 0)) / us], col); }
  // courses h high from y0 up to y1, the first in colour a, the next in b. (Five of the scan's courses to 3 m: 2.5 to a
  // uv unit of this material.) o: out, cls, yb (where the count starts), arch {u, y, w, rise}: an opening cut from it
  K.courses = function (F, u0, u1, y0, y1, h, a, b, o) {
    o = o || {}; var us = h * 2.5, yb = o.yb == null ? y0 : o.yb, bk = B.bucket(o.mat || 'marble', F.x, F.z, o.cls || 'shell'), z = o.out || 0, A = o.arch, y, t, k, e, i;
    for (y = y0; y < y1 - 1e-3; y = t) {
      k = Math.floor((y - yb) / h + 1e-3); e = yb + (k + 1) * h; t = Math.min(y1, A && y >= A.y - 1e-3 && y < A.y + A.rise ? Math.min(e, y + h / 3 + 1e-3) : A && y < A.y ? Math.min(e, A.y) : e);
      var c = k % 2 ? b : a; if (!A || y >= A.y + A.rise - 1e-3) { rect(bk, F, u0, u1, y, t, z, us, c, yb); continue; }
      var h0 = half(A.w, A.rise, y - A.y), h1 = half(A.w, A.rise, t - A.y), v0 = (y - yb) / us, v1 = (t - yb) / us;
      if (A.u - h0 > u0 + 1e-3) B.quad(bk, fp(F, u0, y, z), fp(F, A.u - h0, y, z), fp(F, A.u - h1, t, z), fp(F, u0, t, z), [u0 / us, v0, (A.u - h0) / us, v0, (A.u - h1) / us, v1, u0 / us, v1], c);
      if (A.u + h0 < u1 - 1e-3) B.quad(bk, fp(F, A.u + h0, y, z), fp(F, u1, y, z), fp(F, u1, t, z), fp(F, A.u + h1, t, z), [(A.u + h0) / us, v0, u1 / us, v0, u1 / us, v1, (A.u + h1) / us, v1], c);
    }
  };
  // the side of an opening at u, facing the way sd points along the wall
  function jamb(mat, F, u, y0, y1, sd, z0, z1, col, cls, us) { var a = sd > 0 ? z1 : z0, b = sd > 0 ? z0 : z1; us = us || 1.5; B.quad(B.bucket(mat, F.x, F.z, cls || 'shell'), fp(F, u, y0, a), fp(F, u, y0, b), fp(F, u, y1, b), fp(F, u, y1, a), [0, y0 / us, (z1 - z0) / us, y0 / us, (z1 - z0) / us, y1 / us, 0, y1 / us], col); }

  // ------------------------------------------------------------------ turned pieces
  var LAT = {};
  // (on Low with little more than half the sides, and only the corners of the profile that show. Kept by name AND profile: two
  // pieces that share a name each get their own shape; without a profile it is the last one made under that name)
  function lathe(name, P, n) {
    if (!P) return LAT[name];
    var k = name + '|' + (n || 10), i; for (i = 0; i < P.length; i++) k += '|' + P[i][0] + ',' + P[i][1];
    return LAT[name] = LAT[k] || (LAT[k] = K.quiet(function () { return new T.LatheGeometry((B.lite ? plainer(P) : P).map(function (p) { return new T.Vector2(p[0], p[1]); }), B.lite ? Math.max(6, Math.round((n || 10) * 0.57)) : n || 10); }));
  }
  function plainer(P) {
    var r = 1e-6, lo = 1e9, hi = -1e9, keep = [0, P.length - 1]; P.forEach(function (p) { r = Math.max(r, Math.abs(p[0])); lo = Math.min(lo, p[1]); hi = Math.max(hi, p[1]); }); var h = hi - lo || 1;
    (function cut(a, b) {
      var far = 0.04, at = -1, ax = P[a][0] / r, ay = P[a][1] / h, dx = P[b][0] / r - ax, dy = P[b][1] / h - ay, l = Math.sqrt(dx * dx + dy * dy), i, d;
      for (i = a + 1; i < b; i++) { var px = P[i][0] / r - ax, py = P[i][1] / h - ay; d = l < 1e-3 ? Math.sqrt(px * px + py * py) : Math.abs(px * dy - py * dx) / l; if (d > far) { far = d; at = i; } }
      if (at > 0) { keep.push(at); cut(a, at); cut(at, b); }
    })(0, P.length - 1);
    return keep.sort(function (a, b) { return a - b; }).map(function (i) { return P[i]; });
  }
  K.post = function (F, u, y, h, r, out, col, o) {
    o = o || {}; var p = fp(F, u, y, out), mat = smooth(o.mat || 'marble'), q = { cls: o.cls || 'detail', uvs: 1.5 };
    B.geo(mat, lathe('foot', B.lite ? [[1.5, 0], [1.5, 0.36], [1.17, 0.52], [1.28, 0.82], [1, 1]] : [[1.5, 0], [1.55, 0.18], [1.45, 0.36], [1.18, 0.46], [1.16, 0.62], [1.3, 0.74], [1.24, 0.9], [1, 1]], 8), p.x, y, p.z, 0, r, r, r, col, q);
    B.geo(mat, lathe('shaft', [[1, 0], [1, 1]], 8), p.x, y + r, p.z, 0, r, h - 2.9 * r, r, col, { cls: q.cls, uvs: 1.5, vScale: h, uScale: 0.4 });
    B.geo(mat, lathe('head', B.lite ? [[1.02, 0], [1.02, 0.6], [1.62, 1.45]] : [[0.94, 0], [1.12, 0.1], [1, 0.22], [1.02, 0.6], [1.3, 1.1], [1.62, 1.45]], 8), p.x, y + h - 1.9 * r, p.z, 0, r, r, r, col, q);
    fbox(mat, F, u, y + h - 0.45 * r, 3.5 * r, 0.45 * r, 3.5 * r, col, q.cls, out - 1.75 * r, { bottom: true, uvs: 1.5 });
  };
  function finial(x, y, z, s) {   // a gilt ball and a slender cross
    B.geo('gold', B.geos.sphere, x, y + 0.2 * s, z, 0, 0.42 * s, 0.42 * s, 0.42 * s, WHITE, { cls: 'shell' });
    B.box('gold', x, y + 0.38 * s, z, 0.055 * s, 1.15 * s, 0.055 * s, 0, { ao: 0, cls: 'shell' }); B.box('gold', x, y + 1.08 * s, z, 0.055 * s, 0.055 * s, 0.62 * s, 0, { ao: 0, cls: 'shell' });
  }
  // o: n sides, turn, h (the drum), dh (the dome), mat, wall, trim, win [w, h] (or none), lantern (true)
  K.cupola = function (x, y, z, r, o) {
    var n = o.n || 8, a0 = o.turn || 0, h = o.h, H = o.dh, mat = o.mat || 'stucco', us = mat === 'stone' || mat === 'marble' ? 1.5 : 3, wall = C(o.wall), trim = C(o.trim), hw = r * Math.tan(PI / n), q = r / Math.cos(PI / n), i, j, F, a, big = r > 2, ce = Math.min(1, r * 0.22), R = r + 0.02;
    for (i = 0; i < n; i++) {
      a = a0 + i * 2 * PI / n; F = facet(x, z, r, a);
      rect(B.bucket(mat, x, z, 'shell'), F, -hw, hw, y, y + h, 0, us, wall);
      if (o.win) O.add(F, 0, y + (h - 0.6 * ce - o.win[1]) * 0.55, o.win[0], o.win[1], big ? 'lead' : 'open', { rise: o.win[0] / 2, edge: big ? 1 : 0, sill: big, deep: big ? 0.4 : 0.6, wall: seen(mat, wall) });
      a -= PI / n; if (big) B.box(mat, x + Math.sin(a) * (q - 0.06), y, z + Math.cos(a) * (q - 0.06), 0.62, h, 0.36, a, { col: trim, ao: 0.1, uvs: us, cls: 'detail' });
    }
    K.run(mat, K.ngon(x, z, r, n, a0), y, fit(STRING, big ? 1.4 : 0.6), trim, { uvs: us }); K.run(mat, K.ngon(x, z, r + (big ? 0.1 : 0), n, a0), y + h - 0.66 * ce, fit(CORNICE, ce), trim, { uvs: us, cls: 'shell' });
    var S = lathe('dome', [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(function (k) { return [Math.cos(k * PI / 20), Math.sin(k * PI / 20)]; }), 28);
    B.geo('majolica', S, x, y + h, z, 0, R, H, R, WHITE, { uScale: Math.max(3, Math.round(2 * PI * R / 2.8)), vScale: (R + H) * 0.8 / 3.4, cls: 'shell' });
    if (big) for (i = 0; i < n; i++) {   // ribs from the drum's corners up to the lantern
      a = a0 + (i - 0.5) * 2 * PI / n; var bk = B.bucket(mat, x, z, 'shell'), P = function (f, sd, l) { var w = (0.17 - 0.07 * f / 1.4) * sd, d = (R + l) * Math.cos(f), v = (H + l) * Math.sin(f); return V3(x + Math.sin(a) * d + Math.cos(a) * w, y + h + v, z + Math.cos(a) * d - Math.sin(a) * w); };
      for (j = 0; j < 9; j++) { var f0 = j * 0.155, f1 = f0 + 0.155, uv = [0, f0, 0.1, f0, 0.1, f1, 0, f1]; B.quad(bk, P(f0, -1, 0.13), P(f0, 1, 0.13), P(f1, 1, 0.13), P(f1, -1, 0.13), uv, trim); B.quad(bk, P(f0, 1, 0.13), P(f0, 1, 0), P(f1, 1, 0), P(f1, 1, 0.13), uv, trim); B.quad(bk, P(f0, -1, 0), P(f0, -1, 0.13), P(f1, -1, 0.13), P(f1, -1, 0), uv, trim); }
    }
    if (o.lantern !== false) { j = r * 0.17; K.cupola(x, y + h + H - 0.1 * j, z, j, { n: 8, turn: a0, h: j * 2.1, dh: j * 1.05, mat: mat, wall: o.trim, trim: o.trim, win: [j * 0.42, j * 1.25], lantern: false }); finial(x, y + h + H + j * 2.95, z, Math.max(0.8, r * 0.24)); }
  };

  function urn(p, y, s, col) { B.geo('dressed', lathe('urn', [[0.5, 0], [0.34, 0.1], [0.24, 0.24], [0.62, 0.55], [0.86, 0.95], [0.7, 1.25], [0.3, 1.45], [0.34, 1.6], [0, 2.1]], 12), p.x, y, p.z, 0, s * 0.8, s, s * 0.8, col, { cls: 'detail', uvs: 2 }); }

  // ------------------------------------------------------------------ bell towers
  // From the ground at y: o.S, its storeys from the bottom, each [height, what: '' plain, 'slit', 'one', 'two', 'clock',
  // 'bell'], a string course between them. The last is the belfry: hollow, an arch on each side. Returns the top's height
  K.tower = function (x, z, w, y, o) {
    var mat = o.mat, us = mat === 'stone' || mat === 'marble' ? 1.5 : 3, wall = C(o.wall), trim = C(o.trim), dim = tone(o.wall, 0.8), wl = seen(mat, wall), hw = w / 2, k, bk = B.bucket(mat, x, z, 'shell');
    K.run(mat, K.rect(x, z, w, w), y, fit(PLINTH, 1.1, 1.25), trim, { uvs: us });
    o.S.forEach(function (s, si) {
      var h = s[0], what = s[1], y1 = y + h, bell = what === 'bell', ow = w * 0.52, sp = y + h - 1.15 - ow / 2, t = 0.62;
      for (k = 0; k < 4; k++) {
        var F = facet(x, z, hw, k * PI / 2), G, sd;
        if (!bell) rect(bk, F, -hw, hw, y, y1, 0, us, wall);
        else {
          G = frame(x, z, Math.sin(k * PI / 2) * (hw - t), Math.cos(k * PI / 2) * (hw - t), -Math.sin(k * PI / 2), -Math.cos(k * PI / 2));
          [[F, hw, wall], [G, hw - t, dim]].forEach(function (q) {   // the wall outside and in, cut to the arch
            var P = arc(ow, ow / 2, 14), b2 = B.bucket(mat, x, z, 'shell'), e = q[1], i, a, b;
            rect(b2, q[0], -e, -ow / 2, y, sp, 0, us, q[2]); rect(b2, q[0], ow / 2, e, y, sp, 0, us, q[2]); rect(b2, q[0], -e, -ow / 2, sp, y1, 0, us, q[2]); rect(b2, q[0], ow / 2, e, sp, y1, 0, us, q[2]);
            for (i = 0; i < P.length - 1; i++) { a = P[i]; b = P[i + 1]; B.quad(b2, fp(q[0], a[0], sp + a[1], 0), fp(q[0], b[0], sp + b[1], 0), fp(q[0], b[0], y1, 0), fp(q[0], a[0], y1, 0), [a[0] / us, (sp + a[1]) / us, b[0] / us, (sp + b[1]) / us, b[0] / us, y1 / us, a[0] / us, y1 / us], q[2]); }
          });
          soffit(mat, F, 0, sp, arc(ow, ow / 2, 14), -t, 0, dim, 'shell', us); jamb(mat, F, -ow / 2, y, sp, 1, -t, 0, dim, 'shell', us); jamb(mat, F, ow / 2, y, sp, -1, -t, 0, dim, 'shell', us);
          K.rib(mat, F, 0, sp, ow, ow / 2, 0.26, 0.07, trim, { n: 13 }); fbox(mat, F, 0, y, ow, 0.85, 0.2, wall, 'detail', -0.4, { uvs: us }); fbox(mat, F, 0, y + 0.85, ow, 0.1, 0.3, trim, 'detail', -0.45, { uvs: us, bottom: true });
          for (sd = -1; sd <= 1; sd += 2) fbox(mat, F, sd * (ow / 2 + 0.14), sp - 0.16, 0.36, 0.16, 0.1, trim, 'detail', 0, { uvs: us, bottom: true });
        }
        for (sd = -1; sd <= 1; sd += 2) fbox(mat, F, sd * (hw - w * 0.07 + 0.06), y, w * 0.14 + 0.12, h, 0.12, trim, 'detail', 0, { uvs: us });   // clasping strips up the corners
        if (what === 'slit') O.add(F, 0, y + h * 0.42, 0.42, 1.5, 'open', { rise: 0.21, edge: 3, deep: 0.8, wall: wl });
        if (what === 'one') { O.add(F, 0, y + h * 0.26, w * 0.24, h * 0.5, 'open', { rise: w * 0.12, edge: 0, wall: wl }); K.rib(mat, F, 0, y + h * 0.76 - w * 0.12, w * 0.24, w * 0.12, 0.2, 0.08, trim, { n: 11 }); }
        if (what === 'two') {
          var lw = w * 0.17, ly = y + h * 0.2, lh = h * 0.5, bw = lw * 2 + 0.75;
          for (sd = -1; sd <= 1; sd += 2) { O.add(F, sd * (lw / 2 + 0.13), ly, lw, lh, 'open', { rise: lw / 2, edge: 0, wall: wl }); K.rib(mat, F, sd * (lw / 2 + 0.13), ly + lh - lw / 2, lw, lw / 2, 0.12, 0.1, trim, { n: 9 }); K.post(F, sd * (lw + 0.24), ly, lh - lw / 2, 0.09, 0.1, trim, { mat: mat }); }
          K.post(F, 0, ly, lh - lw / 2, 0.1, 0.1, trim, { mat: mat }); K.rib(mat, F, 0, ly + lh - lw / 2 + 0.1, bw, bw / 2, 0.2, 0.09, trim, { n: 13 }); fbox(mat, F, 0, ly - 0.16, bw + 0.5, 0.16, 0.22, trim, 'detail', 0, { uvs: us, bottom: true });
        }
        if (what === 'clock') clock(F, y + h * 0.52, w * 0.21, trim);
      }
      if (bell) {
        B.quad(bk, V3(x - hw, y + 0.02, z + hw), V3(x + hw, y + 0.02, z + hw), V3(x + hw, y + 0.02, z - hw), V3(x - hw, y + 0.02, z - hw), [0, 0, w / us, 0, w / us, w / us, 0, w / us], dim); B.quad(bk, V3(x - hw, y1 - 0.02, z - hw), V3(x + hw, y1 - 0.02, z - hw), V3(x + hw, y1 - 0.02, z + hw), V3(x - hw, y1 - 0.02, z + hw), [0, 0, w / us, 0, w / us, w / us, 0, w / us], dim);
        var r = w * 0.155, by = sp + ow * 0.16, BL = lathe('bell', [[1, 0], [1.03, 0.08], [0.9, 0.3], [0.72, 0.7], [0.62, 1.15], [0.55, 1.45], [0.34, 1.62], [0, 1.68]], 16);
        B.box('wood', x, by + 0.02, z, 0.2, 0.24, w - 1, 0, { col: C('#6d5138'), ao: 0, uvs: 0.8, cls: 'detail', bottom: true }); B.box('metal', x, by - 0.16, z, 0.1, 0.24, 0.1, 0, { col: C('#3a342c'), ao: 0, cls: 'detail' });
        B.geo('metal', BL, x, by - 0.12 - r * 1.68, z, 0, r, r, r, C('#7c6236'), { cls: 'detail' }); B.geo('metal', BL, x, by - 0.12 - r * 1.68, z, 0, r * 0.94, r * 0.98, r * 0.94, C('#2c2418'), { cls: 'detail', inside: true }); B.geo('metal', B.geos.sphere, x, by - 0.12 - r * 1.75, z, 0, r * 0.3, r * 0.5, r * 0.3, C('#2c2418'), { cls: 'detail' });
      }
      y = y1; K.run(mat, K.rect(x, z, w + 0.2, w + 0.2), y - (si < o.S.length - 1 ? 0.24 : 0.3), si < o.S.length - 1 ? STRING : fit(CORNICE, 0.8), trim, { uvs: us, cls: 'shell' });
    });
    B.quad(bk, V3(x - hw - 0.2, y + 0.12, z + hw + 0.2), V3(x + hw + 0.2, y + 0.12, z + hw + 0.2), V3(x + hw + 0.2, y + 0.12, z - hw - 0.2), V3(x - hw - 0.2, y + 0.12, z - hw - 0.2), [0, 0, 2, 0, 2, 2, 0, 2], wall);
    return y + 0.1;
  };
  function clock(F, y, r, trim) {
    ring('stone', F, 0, y, r, 0.16, 0.12, trim); var d = K.quiet(function () { return LAT.disc || (LAT.disc = new T.CircleGeometry(1, 32)); }), p = fp(F, 0, y, 0.03), i, a, q; B.geo('paint', d, p.x, p.y, p.z, F.fyaw, r, r, 1, C('#efe9da'), { cls: 'detail' });
    function bar(a, r0, r1, w, out) { var s = Math.sin(a), c = Math.cos(a), P = function (l, e) { return fp(F, s * l + c * e, y + c * l - s * e, out); }; B.quad(B.bucket('paint', F.x, F.z, 'detail'), P(r0, w), P(r0, -w), P(r1, -w), P(r1, w), [0, 0, 1, 0, 1, 1, 0, 1], C('#26221e')); B.quad(B.bucket('paint', F.x, F.z, 'detail'), P(r0, -w), P(r0, w), P(r1, w), P(r1, -w), [0, 0, 1, 0, 1, 1, 0, 1], C('#26221e')); }
    for (i = 0; i < 12; i++) bar(i * PI / 6, r * 0.78, r * 0.94, i % 3 ? 0.018 : 0.034, 0.04);
    bar(-2.05, -r * 0.12, r * 0.5, 0.03, 0.05); bar(0.9, -r * 0.14, r * 0.76, 0.02, 0.055);
  }

  // ------------------------------------------------------------------ Amalfi's cathedral
  // yT: the terrace it stands on. Its front faces -x: a porch of five pointed arches at x 28.55, the high front behind it,
  // the nave from x 32 to 62, a dome over its far end, the bell tower to the north
  K.cathedral = function (yT) {
    var zc = -20, pale = C('#f1eadc'), band = C('#857b70'), trim = C('#f6f1e6'), dim = tone('#e6dccb', 0.62), st = 'marble', S = 4.4, H = 0.45, i, sd, F, u, U = [-4.4, 0, 4.4], wl = seen(st, pale);
    // ---- the porch
    var P = frame(28.55, zc, 0, 0, -1, 0), IN = frame(29.45, zc, 0, 0, 1, 0), N = frame(31.97, zc, 0, 0, -1, 0), sp = yT + 4.05, ow = 3.5, rise = 1.95, top = yT + 6.4;
    for (i = 0; i <= 5; i++) {
      u = -11 + S * i; var pz = zc + u, sq = K.rect(29, pz, 0.9, 0.9); W.addBox({ x: 29, z: pz, y0: yT, y1: yT + 6.2, hx: 0.45, hz: 0.45, yaw: 0, mat: 'stone', cover: true, kind: 'pillar' });
      [[0, 1], [0, -1], [1, 0], [-1, 0]].forEach(function (n) { F = frame(29, pz, n[0] * 0.45, n[1] * 0.45, n[0], n[1]); K.courses(F, -0.45, 0.45, yT, sp, H, pale, band, { yb: yT }); });
      K.run(st, sq, yT, FOOT, trim); K.run(st, sq, sp - 0.46, HEAD, trim);
      K.post(P, u, yT + 0.46, 5.7, 0.15, 0.13, trim); fbox(st, P, u, yT, 0.62, 0.46, 0.34, trim, 'detail', 0, { uvs: 1.5 });   // a slim shaft up the front of each pier
      fbox(st, N, u, yT, 0.7, 4.05, 0.14, trim, 'detail', 0, { uvs: 1.5, ao: 0.1 });
      B.box(st, 30.72, sp - 0.02, pz, 2.6, 0.3, 0.9, 0, { col: dim, ao: 0, bottom: true, cls: 'shell', uvs: 1.5 });
      if (i > 4) break;
      u += S / 2; F = i - 2;
      K.courses(P, u - S / 2, u + S / 2, sp, top, H, pale, band, { yb: yT, arch: { u: u, y: sp, w: ow, rise: rise } }); K.courses(IN, -u - S / 2, -u + S / 2, sp, top, H, pale, band, { yb: yT, arch: { u: -u, y: sp, w: ow, rise: rise } });
      K.rib(st, P, u, sp, ow, rise, 0.36, 0.08, trim, { n: 18, alt: band });
      soffit('stucco', P, u, sp, arc(ow, rise, 20), -3.45, 0, tone('#efe6d3', 0.62), 'shell', 3);
      // the open tracery in its head: five small arches crossing, a ring over them
      fbox(st, P, u, sp - 0.08, ow, 0.16, 0.2, trim, 'detail', -0.5, { bottom: true, uvs: 1.5 });
      [-1.16, 0, 1.16].forEach(function (q) { K.rib(st, P, u + q, sp + 0.08, 1.04, 0.72, 0.095, 0.14, trim, { n: 10, out: -0.46, back: true }); });
      [-0.58, 0.58].forEach(function (q) { K.rib(st, P, u + q, sp + 0.08, 1.04, 0.72, 0.095, 0.14, trim, { n: 10, out: -0.43, back: true }); });
      K.rib(st, P, u, sp + 1.16, 0.62, 0.31, 0.1, 0.14, trim, { n: 10, out: -0.46, back: true }); (function () { var G = frame(28.55, zc, 0, 0, -1, 0); var a = arc(0.62, 0.31, 10), b = arc(0.62, 0.31, 10, 0.1), bk = B.bucket(st, G.x, G.z, 'detail'); for (var j = 0; j < 10; j++) { B.quad(bk, fp(G, u + b[j][0], sp + 1.16 - b[j][1], -0.32), fp(G, u + b[j + 1][0], sp + 1.16 - b[j + 1][1], -0.32), fp(G, u + a[j + 1][0], sp + 1.16 - a[j + 1][1], -0.32), fp(G, u + a[j][0], sp + 1.16 - a[j][1], -0.32), [0, 0, 0.1, 0, 0.1, 0.1, 0, 0.1], trim); B.quad(bk, fp(G, u + b[j + 1][0], sp + 1.16 - b[j + 1][1], -0.46), fp(G, u + b[j][0], sp + 1.16 - b[j][1], -0.46), fp(G, u + a[j][0], sp + 1.16 - a[j][1], -0.46), fp(G, u + a[j + 1][0], sp + 1.16 - a[j + 1][1], -0.46), [0, 0, 0.1, 0, 0.1, 0.1, 0, 0.1], trim); } })();
      // the wall behind it: bronze doors in the middle, wooden ones beside them, lancets at the ends
      var dw = F ? 1.9 : 2.5, dh = F ? 3.1 : 3.5, tr = dw * 0.62;
      if (Math.abs(F) < 2) {
        O.add(N, u, yT, dw, dh, 'door', { col: C(F ? '#8a5a38' : '#8a7c4e'), edge: 3, deep: 0.45, wall: wl }); fbox(st, N, u, yT + dh + 0.17, dw + 0.6, 0.2, 0.2, trim, 'detail', 0, { uvs: 1.5, bottom: true });
        lunette('duomo', N, u, yT + dh + 0.37, dw + 0.1, tr, 0.03, function (a, b) { return b == null ? 0.8 + a * 0.06 : 0.78 + b * 0.08; }); K.rib(st, N, u, yT + dh + 0.37, dw + 0.1, tr, 0.24, 0.12, trim, { n: 14, alt: band });
      } else { O.add(N, u, yT + 1.2, 0.95, 3.0, 'lead', { rise: 0.75, edge: 3, wall: wl }); }
    }
    K.courses(N, -11.5, 11.5, yT, top, H, tone('#f1eadc', 0.74), tone('#857b70', 1.1), { yb: yT });
    for (sd = -1; sd <= 1; sd += 2) {   // its two ends: open below, a wall over them, a half pier against the nave
      F = frame(30.275, zc, 0, sd * 11.45, 0, sd); K.courses(F, -1.725, 1.725, sp, top, H, pale, band, { yb: yT }); B.box(st, 31.78, yT, zc + sd * 11.2, 0.44, 4.05, 0.5, 0, { col: pale, uvs: 1.125, cls: 'shell' });
      W.addBox({ x: 31.79, z: zc + sd * 11.2, y0: yT, y1: top, hx: 0.25, hz: 0.31, yaw: 0, mat: 'stone', kind: 'pillar' });
    }
    var U3 = [[32, -8.55], [32, -31.45], [28.55, -31.45], [28.55, -8.55], [32, -8.55]].slice(1); U3 = [[32, -31.45], [28.55, -31.45], [28.55, -8.55], [32, -8.55]];
    K.run(st, U3, top - 0.08, CORNICE, trim, { open: true, cls: 'shell' });
    B.quad(B.bucket('paving', 30, zc, 'shell'), V3(28.6, top + 0.55, -8.6), V3(32, top + 0.55, -8.6), V3(32, top + 0.55, -31.4), V3(28.6, top + 0.55, -31.4), [0, 0, 1.2, 0, 1.2, 7.6, 0, 7.6], C('#cfc6b6'));
    K.balustrade(28.55, -31.3, 28.55, -8.7, top + 0.58, { h: 0.95, noCol: true, col: '#f3ede0' });

    // ---- the high front
    var X = 30.6, y0 = top + 0.5, yS = yT + 13.2, yG = yT + 19.1, L = frame(X, zc, 0, 0, -1, 0), hw = 11.5, back = 32.05;
    K.courses(L, -hw, hw, y0, yS, H, pale, band, { yb: yT });
    for (sd = -1; sd <= 1; sd += 2) { F = frame((X + back) / 2, zc, 0, sd * hw, 0, sd); K.courses(F, -(back - X) / 2, (back - X) / 2, y0, yS, H, pale, band, { yb: yT }); rect(B.bucket(st, X, zc, 'shell'), F, -(back - X) / 2, (back - X) / 2, yS, yG, 0, 1.5, pale); }
    [-10.98, -6.6, -2.2, 2.2, 6.6, 10.98].forEach(function (q, k) { pilaster(st, L, q, y0, yS - y0, k % 5 ? 0.62 : 1.04, 0.2, trim, { s: 0.9, cls: 'shell' }); });
    U.forEach(function (q) {   // three tall windows, each between two shafts under a hood of two colours
      var w = q ? 1.55 : 2.1, h = q ? 4.3 : 4.75, r = q ? 1.25 : 1.6, y = y0 + 0.75, s = y + h - r;
      O.add(L, q, y, w, h, 'lead', { rise: r, edge: 0, deep: 0.55, wall: wl }); K.rib(st, L, q, s, w + 0.02, r, 0.34, 0.16, trim, { n: 16, alt: band });
      [-1, 1].forEach(function (e) { K.post(L, q + e * (w / 2 + 0.17), y - 0.1, s - y + 0.1, 0.1, 0.13, trim); }); fbox(st, L, q, y - 0.3, w + 0.9, 0.2, 0.3, trim, 'detail', 0, { uvs: 1.5, bottom: true });
    });
    [-8.8, 8.8].forEach(function (q) { O.add(L, q, y0 + 2.35, 1.9, 0, 'lead', { round: true, edge: 0, deep: 0.5, wall: wl }); ring(st, L, q, y0 + 3.3, 0.95, 0.34, 0.2, trim); });
    var W3 = [[back, -31.5], [X, -31.5], [X, -8.5], [back, -8.5]]; K.run(st, W3, yS, STRING, trim, { open: true, cls: 'shell' });
    // the gallery: pointed arches crossing on slender shafts, over a wall in the shade
    var yA = yS + 0.42, sw = 21.6 / 18, ah = 2.0; rect(B.bucket(st, X, zc, 'shell'), L, -hw, hw, yS, yG, 0, 1.5, tone('#cfc4b2', 0.86)); fbox(st, L, 0, yS + 0.24, 22.3, 0.18, 0.36, trim, 'detail', 0, { uvs: 1.5 });
    for (i = 0; i <= 18; i++) {
      u = -10.8 + i * sw; K.post(L, u, yA, ah, 0.085, 0.2, trim);
      if (i < 17) K.rib(st, L, u + sw, yA + ah, 2 * sw - 0.1, 1.72, 0.13, 0.13, trim, { n: 12, out: i % 2 ? 0.06 : 0.15 });
      if (i < 18) O.add(L, u + sw / 2, yA + 0.02, 0.42, 1.95, 'open', { rise: 0.34, edge: 0, deep: 0.8, wall: wl });
    }
    [-1, 1].forEach(function (e) { fbox(st, L, e * 11.22, yS + 0.24, 0.56, yG - yS - 0.24, 0.3, trim, 'shell', 0, { uvs: 1.5 }); });
    fbox('tiles', L, 0, yG - 1.42, 22, 0.62, 0.1, WHITE, 'detail', 0, { uvs: 1.24 }); K.run(st, W3, yG - 1.62, fit(STRING, 0.7), trim, { open: true }); K.run(st, W3, yG - 0.72, CORNICE, trim, { open: true, cls: 'shell' });
    // the gable: a mosaic in gold under raking cornices
    var ap = yG + 6.3, gb = B.bucket(st, X, zc, 'shell'), g = function (u, y, o) { return fp(L, u, y, o); }, m = 0.62;
    B.quad(gb, g(-hw, yG, 0), g(hw, yG, 0), g(0, ap, 0), g(0, ap, 0), [0, 0, 15, 0, 7.5, 4, 7.5, 4], pale); B.quad(gb, g(hw, yG, -0.9), g(-hw, yG, -0.9), g(0, ap, -0.9), g(0, ap, -0.9), [0, 0, 15, 0, 7.5, 4, 7.5, 4], pale);
    [-1, 1].forEach(function (e) {
      var mb = function (cls) { return B.bucket('duomo', X, zc, cls); }, a = g(0, yG + 0.12, 0.06), b = g(e * (hw - 1.15), yG + 0.12, 0.06), c = g(0, ap - m, 0.06);
      ['shell', 'far'].forEach(function (cls) { if (e > 0) B.tri(mb(cls), a, b, c, [0, 0, 1, 0, 0, 1], WHITE); else B.tri(mb(cls), b, a, c, [1, 0, 0, 0, 0, 1], WHITE); });
      // the raking cornice: its profile carried up the slope, over the top and down to the back
      var pr = [[0, -0.62], [0.07, -0.6], [0.07, -0.46], [0.12, -0.4], [0.24, -0.34], [0.28, -0.3], [0.28, -0.16], [0.36, -0.06], [0.36, 0.06], [-1.0, 0.1], [-1.0, -0.3]], A, D;
      for (i = 0; i < pr.length - 1; i++) { A = pr[i]; D = pr[i + 1]; var q0 = g(e * (hw + 0.42), yG + 0.05 + A[1], A[0]), q1 = g(0, ap + 0.22 + A[1], A[0]), q2 = g(0, ap + 0.22 + D[1], D[0]), q3 = g(e * (hw + 0.42), yG + 0.05 + D[1], D[0]), uv = [0, i * 0.1, 8.6, i * 0.1, 8.6, i * 0.1 + 0.1, 0, i * 0.1 + 0.1], cc = D[0] > A[0] + 0.03 && i < 8 ? tone('#f6f1e6', 0.7) : trim; if (e < 0) B.quad(gb, q0, q1, q2, q3, uv, cc); else B.quad(gb, q1, q0, q3, q2, uv, cc); }
      K.cupola(X + 0.72, yG, zc + e * (hw - 0.72), 0.72, { n: 8, h: 2.5, dh: 1.25, mat: st, wall: '#f1eadc', trim: '#f6f1e6', win: [0.34, 1.3], lantern: false }); finial(X + 0.72, yG + 3.7, zc + e * (hw - 0.72), 0.55);
    });
    finial(X + 0.3, ap + 0.2, zc, 1.15);

    // ---- the nave: bays between flat buttresses, round-headed windows in two rows, a line of small arches under the eaves
    var yN = yT + 18, nw = tone('#efe5d1', 0.97), nl = seen('aged', nw); W.addBox({ x: 47, z: zc, y0: yT, y1: yN, hx: 15, hz: 11, yaw: 0, mat: 'plaster', kind: 'church' });
    B.box('aged', 47, yT, zc, 30, 18, 22, 0, { col: nw, uvs: 3, cls: 'shell', noTop: true }); B.box('aged', 47, yT, zc, 30, 18, 22, 0, { col: C('#efe6d3'), uvs: 3, cls: 'far', topCol: C('#c98a66') });
    B.box(st, 30.3, yT, zc, 3.4, 6.9, 23, 0, { col: tone('#d2cabc', 0.75), uvs: 1.5, cls: 'far' }); B.box(st, 31.3, yT + 6.9, zc, 1.4, 12.2, 23, 0, { col: tone('#d2cabc', 0.9), uvs: 1.5, cls: 'far' });
    K.run('stucco', K.rect(47, zc, 30, 22), yN - 0.12, fit(CORNICE, 1.25), C('#f4efe4'), { uvs: 3, cls: 'shell' }); K.run('stone', K.rect(47, zc, 30, 22), yT, PLINTH, C('#e9e0d0'), { open: true }); K.run('stucco', K.rect(47, zc, 30, 22), yT + 8.2, fit(STRING, 1.2), C('#f4efe4'), { uvs: 3 });
    B.geo('roof', K.hipGeo(31.4, 23.4, 5), 47, yN + 0.72, zc, 0, 1, 1, 1, WHITE, { cls: 'shell' });
    [frame(47, zc, 0, 11, 0, 1), frame(47, zc, 0, -11, 0, -1), frame(47, zc, 15, 0, 1, 0)].forEach(function (F, k) {
      var w = k < 2 ? 15 : 11, n = k < 2 ? 6 : 4, s = 2 * w / n, j;
      for (j = 0; j <= n; j++) { u = -w + j * s + (j ? j === n ? -0.42 : 0 : 0.42); fbox('stucco', F, u, yT + 0.9, 0.84, 17, 0.22, C('#f4efe4'), 'detail', 0, { uvs: 3 }); fbox('dressed', F, u, yT, 1.06, 0.94, 0.33, C('#e9e0d0'), 'detail', 0, { uvs: 1.5 }); }
      for (j = 0; j < n; j++) { u = -w + (j + 0.5) * s; O.add(F, u, yT + 10, 1.35, 4.2, 'lead', { rise: 0.675, edge: 1, deep: 0.5, wall: nl }); O.add(F, u, yT + 2.9, 1.0, 2.6, j === 1 && k === 0 ? 'blind' : 'lead', { rise: 0.5, edge: 1, deep: 0.45, wall: nl }); for (var q = 0; q < 4; q++) K.rib('stucco', F, u + (q - 1.5) * 1.02, yN - 0.95, 0.82, 0.41, 0.12, 0.2, C('#f4efe4'), { n: 6 }); }
    });
    K.cupola(59, yT + 18.4, zc, 4.4, { n: 12, h: 3.5, dh: 4.0, mat: st, wall: '#ece4d5', trim: '#f6f1e6', win: [0.8, 1.7] });

    // ---- the bell tower: plain below, more open with every storey, a round crown between four turrets
    var tx = 33, tz = -38; W.addBox({ x: tx, z: tz, y0: yT - 3, y1: yT + 19, hx: 3.2, hz: 3.2, yaw: 0, mat: 'stone', kind: 'tower' });
    B.box(st, tx, yT - 3, tz, 6.4, 27, 6.4, 0, { col: C('#d9cfbd'), uvs: 1.6, cls: 'far', topCol: C('#d9b03a') });
    var yt = K.tower(tx, tz, 6.4, yT - 0.2, { mat: 'stone', wall: '#efe6d6', trim: '#fbf5ea', S: [[4.4, 'slit'], [4.3, 'one'], [4.6, 'two'], [6.0, 'bell']] });
    rect(B.bucket('stone', tx, tz, 'shell'), frame(tx, tz, -3.2, 0, -1, 0), -3.2, 3.2, yT - 3, yT - 0.2, 0, 1.5, C('#d9cfbd')); rect(B.bucket('stone', tx, tz, 'shell'), frame(tx, tz, 0, -3.2, 0, -1), -3.2, 3.2, yT - 3, yT - 0.2, 0, 1.5, C('#d9cfbd'));
    for (i = 0; i < 12; i++) {   // the crown's twelve sides: crossing arches on shafts, bands of tiles over them
      F = facet(tx, tz, 2.45, i * PI / 6); rect(B.bucket('stone', tx, tz, 'shell'), F, -0.66, 0.66, yt, yt + 4.3, 0, 1.5, C('#e9e0cf')); K.post(F, -0.65, yt + 0.4, 1.9, 0.075, 0.09, C('#f3ecdf')); O.add(F, 0, yt + 0.45, 0.6, 2.3, 'open', { rise: 0.42, edge: 0, deep: 0.7, wall: wl });
      K.rib(st, F, 0, yt + 2.3, 1.16, 0.86, 0.12, 0.1, C(i % 2 ? '#e4b63e' : '#3f8a5e'), { n: 8, out: 0.03 }); fbox('majolica', F, 0, yt + 3.36, 1.34, 0.42, 0.05, WHITE, 'detail', 0, { uvs: 1.7 });
    }
    K.run(st, K.ngon(tx, tz, 2.45, 12, 0), yt, fit(FOOT, 0.85), C('#f3ecdf')); K.cupola(tx, yt + 3.85, tz, 2.45, { n: 12, h: 0.75, dh: 3.1, mat: st, wall: '#e9e0cf', trim: '#f3ecdf' });
    for (i = 0; i < 4; i++) K.cupola(tx + (i % 2 ? 2.55 : -2.55), yt, tz + (i < 2 ? 2.55 : -2.55), 0.62, { n: 8, h: 2.7, dh: 1.0, mat: st, wall: '#ece4d5', trim: '#f3ecdf', win: [0.3, 1.5], lantern: false });
  };

  // ------------------------------------------------------------------ the second town's church
  // a white front to the west between giant pilasters, a pediment, a rose window; bays along its sides; a tiled dome on
  // an eight-sided drum. x, z its middle, y the square's level (its boxes and size are the map's: 26 x 15 m)
  K.church = function (x, z, y) {
    var w = 26, d = 15, h = 10.5, ev = y + h, rdg = ev + 3.2, wall = C('#f4ecdc'), cream = C('#fbf7ee'), stn = C('#d6cdbd'), wl = seen('stucco', wall), F = frame(x, z, -w / 2, 0, -1, 0), i, sd, bk = B.bucket('stucco', x, z, 'shell');
    W.addBox({ x: x, z: z, y0: y, y1: ev, hx: w / 2, hz: d / 2, yaw: 0, mat: 'plaster', kind: 'church' });
    B.box('stucco', x, y, z, w, h, d, 0, { col: wall, uvs: 3, cls: 'shell', noTop: true }); B.box('stucco', x, y, z, w, h + 1.5, d, 0, { col: wall, uvs: 3, cls: 'far', topCol: C('#c98a66') });
    // the roof, its ends
    var x0 = x - w / 2 - 0.15, x1 = x + w / 2 + 0.4, zA = z - d / 2 - 0.62, zB = z + d / 2 + 0.62, rb = B.bucket('roof', x, z, 'shell'), rl = Math.hypot(3.2, d / 2 + 0.6), yr = ev + 0.42, uv = [0, 0, (x1 - x0) / 1.6, 0, (x1 - x0) / 1.6, rl / 1.6, 0, rl / 1.6];
    B.quad(rb, V3(x0, yr, zB), V3(x1, yr, zB), V3(x1, rdg + 0.42, z), V3(x0, rdg + 0.42, z), uv, WHITE); B.quad(rb, V3(x1, yr, zA), V3(x0, yr, zA), V3(x0, rdg + 0.42, z), V3(x1, rdg + 0.42, z), uv, WHITE);
    B.tri(bk, V3(x + w / 2 + 0.02, ev, zB - 0.6), V3(x + w / 2 + 0.02, ev, zA + 0.6), V3(x + w / 2 + 0.02, rdg + 0.3, z), [0, 0, 5, 0, 2.5, 1], wall);
    K.run('stone', K.rect(x, z, w, d), y, PLINTH, stn, { cls: 'shell' }); K.run('stucco', K.rect(x, z, w, d), ev - 0.3, CORNICE, cream, { uvs: 3, cls: 'shell' });
    // the front: four pilasters carry an entablature with a band of painted tiles, the gable over it
    var en = ev - 1.75; [-6.75, -3.05, 3.05, 6.75].forEach(function (u) { pilaster('stucco', F, u, y + 0.92, en - y - 0.92, 0.95, 0.2, cream, { s: 1.15, uvs: 3, cls: 'shell' }); fbox('dressed', F, u, y, 1.25, 0.94, 0.36, stn, 'detail', 0, { uvs: 1.5 }); });
    fbox('stucco', F, 0, en, 14.6, 0.42, 0.22, cream, 'shell', 0, { uvs: 3, bottom: true }); fbox('tiles', F, 0, en + 0.42, 14.6, 0.62, 0.16, WHITE, 'detail', 0, { uvs: 1.24 }); K.run('stucco', [[x, z - 7.4], [x - w / 2 - 0.16, z - 7.4], [x - w / 2 - 0.16, z + 7.4], [x, z + 7.4]].slice(0, 4), en + 1.04, fit(CORNICE, 1.12), cream, { open: true, uvs: 3, cls: 'shell' });
    var ap = rdg + 1.1, hb = d / 2 + 0.75, gy = ev + 0.02, q = function (u, yy, o) { return fp(F, u, yy, o); };
    B.quad(bk, q(-hb, gy, 0.05), q(hb, gy, 0.05), q(0, ap, 0.05), q(0, ap, 0.05), [0, 0, 5, 0, 2.5, 1.5, 2.5, 1.5], wall);
    [-1, 1].forEach(function (e) {
      var pr = [[0.05, -0.52], [0.16, -0.5], [0.16, -0.34], [0.36, -0.24], [0.42, -0.2], [0.42, -0.06], [0.52, 0.04], [0.52, 0.12], [-0.6, 0.2], [-0.6, -0.3]];
      for (var j = 0; j < pr.length - 1; j++) { var A = pr[j], D = pr[j + 1], p0 = q(e * (hb + 0.3), gy + 0.1 + A[1], A[0]), p1 = q(0, ap + 0.24 + A[1], A[0]), p2 = q(0, ap + 0.24 + D[1], D[0]), p3 = q(e * (hb + 0.3), gy + 0.1 + D[1], D[0]), t = [0, j * 0.1, 2.7, j * 0.1, 2.7, j * 0.1 + 0.1, 0, j * 0.1 + 0.1], c = D[0] > A[0] + 0.03 && j < 7 ? tone('#fbf7ee', 0.7) : cream; if (e < 0) B.quad(bk, p0, p1, p2, p3, t, c); else B.quad(bk, p1, p0, p3, p2, t, c); }
    });
    O.add(frame(x, z, -w / 2 - 0.06, 0, -1, 0), 0, ev + 0.95, 1.5, 0, 'lead', { round: true, edge: 0, deep: 0.35, wall: wl }); ring('stucco', F, 0, ev + 1.7, 0.75, 0.26, 0.16, cream); finial(x - w / 2, ap + 0.3, z, 1.05);
    // the door between half columns under a small pediment, a rose window over it, a niche either side
    O.add(F, 0, y, 2.6, 4.0, 'door', { col: C('#46604c'), edge: 3, rise: 0, deep: 0.5, wall: wl });
    for (sd = -1; sd <= 1; sd += 2) { K.post(F, sd * 1.78, y + 0.5, 3.75, 0.17, 0.2, cream); fbox('dressed', F, sd * 1.78, y, 0.62, 0.52, 0.5, stn, 'detail', 0, { uvs: 1.5 }); fbox('stucco', F, sd * 1.78, y + 4.24, 0.62, 0.34, 0.5, cream, 'detail', 0, { uvs: 3, bottom: true }); }
    fbox('stucco', F, 0, y + 4.24, 3.0, 0.34, 0.3, cream, 'detail', 0, { uvs: 3, bottom: true }); fbox('stucco', F, 0, y + 4.58, 4.5, 0.16, 0.62, cream, 'detail', 0, { uvs: 3, bottom: true }); K.rib('stucco', F, 0, y + 4.74, 3.5, 0.85, 0.24, 0.5, cream, { n: 16 }); lunette('tiles', F, 0, y + 4.74, 3.5, 0.85, 0.06, function (a, b) { return b == null ? a / 1.24 : b / 1.24; });
    O.add(F, 0, y + 6.1, 2.1, 0, 'lead', { round: true, edge: 0, deep: 0.5, wall: wl }); ring('stucco', F, 0, y + 7.15, 1.05, 0.34, 0.2, cream);
    for (sd = -1; sd <= 1; sd += 2) { O.add(F, sd * 4.9, y + 2.0, 1.25, 3.1, 'blind', { rise: 0.625, edge: 1, deep: 0.5, wall: wl }); fbox('dressed', F, sd * 4.9, y + 1.82, 1.9, 0.18, 0.44, cream, 'detail', 0, { uvs: 3, bottom: true }); urn(fp(F, sd * 4.9, 0, 0.14), y + 2.0, 0.52, cream); O.add(F, sd * 4.9, y + 6.45, 1.1, 1.5, 'lead', { rise: 0, edge: 2, deep: 0.35, wall: wl }); }
    // five bays a side: buttress strips, a blind arch at the foot of each, a round-headed window over it; a side door
    [frame(x, z, 0, d / 2, 0, 1), frame(x, z, 0, -d / 2, 0, -1)].forEach(function (G, k) {
      for (i = 0; i <= 5; i++) { fbox('stucco', G, -13 + i * 5.2 + (i ? i === 5 ? -0.45 : 0 : 0.45), y + 0.9, 0.9, h - 1.2, 0.24, cream, 'shell', 0, { uvs: 3 }); fbox('stucco', G, -13 + i * 5.2 + (i ? i === 5 ? -0.45 : 0 : 0.45), y + 5.15, 1.02, 0.2, 0.3, cream, 'detail', 0, { uvs: 3, bottom: true }); }
      fbox('stucco', G, 0, y + 5.15, 25.6, 0.2, 0.1, cream, 'detail', 0, { uvs: 3, bottom: true });
      for (i = 0; i < 5; i++) {
        var u = -10.4 + i * 5.2; O.add(G, u, y + 5.95, 1.4, 2.95, 'lead', { rise: 0.7, edge: 1, deep: 0.45, wall: wl });
        if (i === (k ? 3 : 1)) { O.add(G, u, y, 1.5, 2.9, 'door', { col: C('#5b3b26'), rise: 0.75, edge: 3, wall: wl }); K.wallLamp(G, u + 1.35, y + 2.2); } else { O.add(G, u, y + 0.95, 2.9, 3.6, 'blind', { rise: 1.45, edge: 0, deep: 0.28, wall: seen('stucco', tone('#e9dfcb', 0.97)) }); K.rib('stucco', G, u, y + 3.1, 2.9, 1.45, 0.2, 0.07, cream, { n: 16 }); }
      }
    });
    B.geo('stucco', B.geos.cyl8, x + 6, ev - 0.6, z, PI / 8, 11.1, 2.2, 11.1, wall, { uvs: 1, uScale: 11, vScale: 0.7, cls: 'shell' });
    K.cupola(x + 6, ev + 1.6, z, 4.9, { n: 8, h: 3.6, dh: 4.7, mat: 'stucco', wall: '#f4ecdc', trim: '#fbf7ee', win: [1.15, 2.1] });
    B.box('majolica', x + 6, ev + 0.4, z, 8.6, 8.4, 8.6, 0.39, { cls: 'far', uvs: 2 });
  };
  // its bell tower, standing apart: a clock, an open belfry, a small tiled dome
  K.churchTower = function (x, z, y) {
    W.addBox({ x: x, z: z, y0: y, y1: y + 19, hx: 2.3, hz: 2.3, yaw: 0, mat: 'plaster', kind: 'tower' });
    B.box('aged', x, y, z, 4.6, 22, 4.6, 0, { col: C('#f3ead8'), uvs: 3, cls: 'far' });
    var t = K.tower(x, z, 4.6, y, { mat: 'aged', wall: '#f3ead8', trim: '#fbf7ee', S: [[5.0, 'slit'], [4.4, 'one'], [3.6, 'clock'], [5.2, 'bell']] });
    K.cupola(x, t, z, 1.62, { n: 8, h: 1.9, dh: 1.75, mat: 'stucco', wall: '#f4ecdc', trim: '#fbf7ee', win: [0.5, 1.1], lantern: false }); finial(x, t + 3.6, z, 0.9);
    for (var i = 0; i < 4; i++) { var a = x + (i % 2 ? 1.95 : -1.95), b = z + (i < 2 ? 1.95 : -1.95); B.box('stucco', a, t, b, 0.42, 0.62, 0.42, 0, { col: C('#fbf7ee'), uvs: 3, cls: 'detail' }); urn({ x: a, z: b }, t + 0.62, 0.44, C('#fbf7ee')); }
  };

  // ------------------------------------------------------------------ the fountain in the cathedral square
  K.fountain = function (x, z, y) {
    var st = C('#e6dfd1'), pal = C('#f1ebdf'), a0 = PI / 8, i, a;
    K.run('stone', K.ngon(x, z, 3.0, 8, a0), y, [[0, 0], [0.02, 0], [0.02, 0.12], [-0.03, 0.16], [-0.9, 0.16]], C('#d8d0c1'), { cls: 'shell' });
    // an eight-sided basin with a moulded rim, panels on its sides
    K.run('stone', K.ngon(x, z, 2.18, 8, a0), y + 0.14, [[0, 0], [0.16, 0], [0.16, 0.1], [0.08, 0.17], [0.03, 0.2], [0.03, 0.52], [0.09, 0.58], [0.19, 0.64], [0.21, 0.69], [0.21, 0.76], [0.17, 0.8], [-0.14, 0.8], [-0.17, 0.77], [-0.17, 0.2]], st, { cls: 'shell' });
    for (i = 0; i < 8; i++) { a = facet(x, z, 2.21, a0 + i * PI / 4); fbox('stone', a, 0, y + 0.38, 1.36, 0.27, 0.03, pal, 'detail', 0, { uvs: 1.5 }); a = K.ngon(x, z, 2.24, 8, a0)[i]; B.box('stone', a[0], y + 0.16, a[1], 0.3, 0.74, 0.2, a0 + (i - 0.5) * PI / 4, { col: pal, ao: 0, cls: 'detail', uvs: 1.5 }); }
    var disc = K.quiet(function () { return LAT.pond || (LAT.pond = new T.CylinderGeometry(1, 1, 0.02, 32)); });
    B.geo('water', disc, x, y + 0.78, z, 0, 2.05, 1, 2.05, WHITE, { cls: 'flat' });
    // the stem, two bowls, a stone pine cone on top
    B.geo('stone', lathe('stem', [[0.85, 0], [0.85, 0.5], [0.72, 0.62], [0.74, 0.74], [0.5, 0.86], [0.34, 1.05], [0.27, 1.3], [0.36, 1.5], [0.44, 1.62], [0.3, 1.74], [0.34, 1.82], [0.7, 1.94], [1.12, 2.12], [1.26, 2.26], [1.3, 2.3], [1.3, 2.37], [1.22, 2.38], [1.1, 2.3], [0.2, 2.26]], 24), x, y + 0.2, z, 0, 1, 1, 1, st, { cls: 'shell', uScale: 5, vScale: 3, uvs: 1.5 });
    B.geo('water', disc, x, y + 0.2 + 2.33, z, 0, 1.2, 1, 1.2, WHITE, { cls: 'flat' });
    B.geo('stone', lathe('stem2', [[0.3, 0], [0.22, 0.12], [0.16, 0.34], [0.2, 0.52], [0.14, 0.6], [0.2, 0.68], [0.46, 0.8], [0.6, 0.9], [0.6, 0.96], [0.52, 0.95], [0.12, 0.92]], 18), x, y + 2.5, z, 0, 1, 1, 1, st, { cls: 'detail', uScale: 3, vScale: 2, uvs: 1.5 });
    B.geo('stone', lathe('cone', [[0.12, 0], [0.2, 0.04], [0.13, 0.12], [0.24, 0.16], [0.27, 0.24], [0.24, 0.26], [0.31, 0.34], [0.27, 0.38], [0.31, 0.46], [0.26, 0.5], [0.28, 0.58], [0.21, 0.62], [0.22, 0.7], [0.14, 0.75], [0.13, 0.82], [0.04, 0.9], [0, 0.92]], 14), x, y + 3.38, z, 0, 1, 1, 1, pal, { cls: 'detail', uScale: 2, vScale: 1, uvs: 1.5 });
    // water: threads from the lower bowl's rim, arcs from the upper bowl
    var FALL = K.quiet(function () { if (LAT.fall) return LAT.fall; var g = []; for (var k = 0; k < 8; k++) { var b = k * PI / 4, P = []; for (var j = 0; j <= 7; j++) { var t = j / 7, r = 1.28 + 0.46 * t, v = 2.36 - 1.78 * t * t; P.push(new T.Vector3(Math.sin(b) * r, v, Math.cos(b) * r)); } g.push(new T.TubeGeometry(new T.CatmullRomCurve3(P), 8, 0.016, 4)); } return (LAT.fall = B.mergeGeos(g)); });
    B.geo('paint', FALL, x, y + 0.2, z, 0.2, 1, 1, 1, C('#dfe9ec'), { cls: 'detail' });
    W.addBox({ x: x, z: z, y0: y, y1: y + 0.9, hx: 2.2, hz: 2.2, yaw: 0.39, mat: 'stone', cover: true, kind: 'fountain' }); W.addBox({ x: x, z: z, y0: y, y1: y + 3.4, hx: 0.6, hz: 0.6, mat: 'stone', cover: true, kind: 'pillar' });
  };

  // a small street fountain: one step, an eight-sided basin, a post with four spouts
  K.basin = function (x, z, y) {
    var st = C('#e6dfd1'), a0 = PI / 8;
    K.run('stone', K.ngon(x, z, 1.62, 8, a0), y, [[0, 0], [0.02, 0], [0.02, 0.10], [-0.03, 0.14], [-0.5, 0.14]], C('#d8d0c1'), { cls: 'shell' });
    K.run('stone', K.ngon(x, z, 1.14, 8, a0), y + 0.12, [[0, 0], [0.10, 0], [0.10, 0.07], [0.05, 0.12], [0.02, 0.14], [0.02, 0.40], [0.06, 0.45], [0.12, 0.50], [0.13, 0.54], [0.13, 0.59], [0.10, 0.62], [-0.10, 0.62], [-0.12, 0.60], [-0.12, 0.15]], st, { cls: 'shell' });
    var disc = K.quiet(function () { return LAT.pond || (LAT.pond = new T.CylinderGeometry(1, 1, 0.02, 32)); });
    B.geo('water', disc, x, y + 0.6, z, 0, 1.07, 1, 1.07, WHITE, { cls: 'flat' });
    B.geo('stone', lathe('spout', [[0.30, 0], [0.30, 0.10], [0.24, 0.16], [0.20, 0.22], [0.185, 0.86], [0.22, 0.92], [0.29, 0.98], [0.30, 1.06], [0.24, 1.10], [0.10, 1.14], [0.13, 1.20], [0.17, 1.28], [0.17, 1.36], [0.12, 1.44], [0, 1.47]], 16), x, y + 0.12, z, 0, 1, 1, 1, st, { cls: 'detail', uScale: 2, vScale: 2, uvs: 1.5 });
    var J = K.quiet(function () {
      if (LAT.jets) return LAT.jets; var p = [], w = []; for (var k = 0; k < 4; k++) { var b = k * PI / 2, P = [], q = function (r, v) { return new T.Vector3(Math.sin(b) * r, v, Math.cos(b) * r); }; for (var j = 0; j <= 6; j++) { var t = j / 6; P.push(q(0.32 + 0.36 * t, 0.86 - 0.25 * t * t)); }
        w.push(new T.TubeGeometry(new T.CatmullRomCurve3(P), 6, 0.011, 5)); p.push(new T.TubeGeometry(new T.CatmullRomCurve3([q(0.16, 0.86), q(0.25, 0.87), q(0.33, 0.85)]), 3, 0.022, 7)); }
      return (LAT.jets = [B.mergeGeos(p), B.mergeGeos(w)]);
    });
    B.geo('metal', J[0], x, y, z, 0.4, 1, 1, 1, C('#6d5a3a'), { cls: 'detail' }); B.geo('paint', J[1], x, y, z, 0.4, 1, 1, 1, C('#dfe9ec'), { cls: 'detail' });
    W.addBox({ x: x, z: z, y0: y, y1: y + 0.75, hx: 1.2, hz: 1.2, mat: 'stone', cover: true, kind: 'fountain' });
  };

  // ------------------------------------------------------------------ the cathedral's stair and its terrace
  // The great stair from (x0, y0) up to (x1, y1), along x, between z0 and z1 (to walk on it is one ramp, the map's): worn
  // treads with a rounded edge, laid in long slabs; a sloping parapet down either side between piers with urns. g: how
  // far down the parapets go
  K.greatStair = function (x0, x1, z0, z1, y0, y1, g) {
    // how far back on a tread, and how light it is there (no lighter than the paving below: in the low sun paler stone is one white slope)
    var TREAD = B.lite ? [[0, 0.9], [0.17, 0.52], [1, 0.26]] : [[0, 0.92], [0.1, 0.8], [0.16, 0.5], [0.72, 0.42], [1, 0.2]];
    var n = Math.round((y1 - y0) / 0.174), run = (x1 - x0) / n, rise = (y1 - y0) / n, m = RP.R.qname === 'low' ? 1 : Math.round((z1 - z0) / 1.5), base = C('#efe9de'), i, j, k, us = 2, wall = tone('#cdc3b1', 1);
    // (the riser leans out to meet the nosing, and each tread runs on a little under the next riser: seen from below, or
    // where one row's joints fall between the next row's, no light gets through)
    for (i = 0; i < n; i++) {
      var x = x0 + run * i, y = y0 + rise * i, top = y + rise, off = m > 1 && i % 2 ? 0.5 : 0, f = x - 0.03, n1 = f + 0.012, e = top - 0.045, bk = x + run + 0.02, o = i * 0.37;
      for (j = 0; j < m + (off ? 1 : 0); j++) {
        var a = z0 + (z1 - z0) * Math.max(0, (j - off) / m), b = z0 + (z1 - z0) * Math.min(1, (j + 1 - off) / m), hs = RP.M.hash2(i * 1.7 + 3, j * 2.3), q = 0.76 + 0.24 * hs, wm = RP.M.hash2(j * 3.1 + 7, i * 1.3) - 0.5, h = B.bucket('dressed', (x0 + x1) / 2, (a + b) / 2, 'shell');
        var tint = base.clone(); tint.r *= q * (1 + wm * 0.07); tint.g *= q; tint.b *= q * (1 - wm * 0.1);
        [[a, m > 1 ? b - 0.016 : b, 1], [b - 0.016, b, 0.3]].forEach(function (p, w) {   // the block, and the joint after it
          if (w && m < 2) return; var a = p[0], b = p[1], c = (B.lite ? [0.32, 0.52, 0.94, 0.5] : [0.5, 0.68, 1, 0.76]).map(function (v) { return tint.clone().multiplyScalar(v * p[2]); }), u = hs * 1.3;
          B.quad(h, V3(x, y - 0.02, a), V3(x, y - 0.02, b), V3(f, e, b), V3(f, e, a), [a / us + u, o, b / us + u, o, b / us + u, o + 0.07, a / us + u, o + 0.07], c[0], c[0], c[1], c[1]);
          B.quad(h, V3(f, e, a), V3(f, e, b), V3(n1, top, b), V3(n1, top, a), [a / us + u, o, b / us + u, o, b / us + u, o + 0.02, a / us + u, o + 0.02], c[2]);
          // the tread: its edge worn pale, duller behind, and dirt along the foot of the next riser. From the top of the steps nothing else tells one from the next
          TREAD.forEach(function (t, k) {
            if (!k) return; var s = TREAD[k - 1], p0 = n1 + (bk - n1) * s[0], p1 = n1 + (bk - n1) * t[0], v0 = o + 0.18 * s[0], v1 = o + 0.18 * t[0], c0 = tint.clone().multiplyScalar(s[1] * p[2]), c1 = tint.clone().multiplyScalar(t[1] * p[2]);
            B.quad(h, V3(p0, top, b), V3(p1, top, b), V3(p1, top, a), V3(p0, top, a), [b / us + u, v0, b / us + u, v1, a / us + u, v1, a / us + u, v0], c0, c1, c1, c0);
          });
        });
      }
    }
    [z0 - 0.4, z1 + 0.4].forEach(function (z) {
      var P = [], hi = 1.0; for (k = 0; k <= 6; k++) P.push({ x: x0 + (x1 - x0) * k / 6, z: z, lo: g, top: y0 + (y1 - y0) * k / 6 + hi });
      K.wallLine(P, 0.8, wall, { mat: 'stone', uvs: 1.5, over: 0.09, cap: 0.17, tall: true });
      W.addBox({ x: (x0 + x1) / 2, z: z, y0: g, y1: y1 + hi, hx: 0.4, hz: (x1 - x0) / 2, yaw: PI / 2, mat: 'stone', ramp: [y0 + hi, y1 + hi], kind: 'wall', cover: true });
      [[x0 - 0.3, y0], [x1 + 0.3, y1]].forEach(function (p) {
        var t = p[1] + 1.36; B.box('stone', p[0], g, z, 1.06, t - g, 1.06, 0, { col: wall, uvs: 1.5, ao: 0.2, cls: 'shell', noTop: true });
        K.run('dressed', K.rect(p[0], z, 1.06, 1.06), t - 0.02, fit(CORNICE, 0.34), base, { cls: 'shell' }); B.box('dressed', p[0], t + 0.1, z, 1.2, 0.1, 1.2, 0, { col: base, uvs: 2, ao: 0, cls: 'shell' });
        urn({ x: p[0], z: z }, t + 0.2, 0.46, base); W.addBox({ x: p[0], z: z, y0: t + 0.2, y1: t + 1.05, hx: 0.27, hz: 0.27, mat: 'stone', kind: 'pot' }); W.addBox({ x: p[0], z: z, y0: g, y1: t + 0.2, hx: 0.56, hz: 0.56, mat: 'stone', kind: 'wall', cover: true });
      });
    });
  };
  // an arched opening in a stone wall, with a band of stone round it
  K.stoneArch = function (F, u, y, w, h, kind, o) {
    o = o || {}; var trim = C('#e6dfd1'); O.add(F, u, y, w, h, kind, { rise: w / 2, edge: 0, sill: false, wall: seen('stone', tone('#cdc3b1', 1)), col: o.col || C('#5f4632'), deep: o.deep || (kind === 'blind' ? 0.35 : 0.5) });
    K.rib('dressed', F, u, y + h - w / 2, w, w / 2, 0.36, 0.1, trim, { n: 13 });
    [-1, 1].forEach(function (sd) { fbox('dressed', F, u + sd * (w / 2 + 0.18), y, 0.36, h - w / 2 - 0.16, 0.09, trim, 'detail', 0, { uvs: 2, ao: 0.2 }); fbox('dressed', F, u + sd * (w / 2 + 0.18), y + h - w / 2 - 0.16, 0.46, 0.16, 0.14, trim, 'detail', 0, { uvs: 2, ao: 0, bottom: true }); });
  };
  // A tall wall of dressed stone holding up a terrace, along the corners P (what it holds up is on the left as you go).
  // One entry of legs for each straight piece: n bays with a pilaster between them, g the ground at its foot (or a
  // function of how far along it is), arch: what stands in each bay (a kind of RP.Open, or nothing), w and h their size,
  // ends: pilasters at its two ends. top: the height of its coping
  K.terraceFront = function (P, top, legs) {
    var st = tone('#cdc3b1', 1), lo = tone('#cdc3b1', 0.66), trim = C('#e6dfd1');
    K.run('dressed', P, top - 0.42, fit(STRING, 1.25), trim, { open: true, cls: 'shell' });
    legs.forEach(function (o, i) {
      var a = P[i], b = P[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L, mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, F = frame(mx, mz, 0, 0, nx, nz), bay = L / o.n, k, us = 1.5, low = 1e9, u, y;
      function gr(u) { var y = typeof o.g === 'function' ? o.g(u + L / 2) : o.g; low = Math.min(low, y); return y; }
      for (k = 0; k < o.n; k++) {
        var u0 = -L / 2 + bay * k, u1 = u0 + bay, g0 = gr(u0), g1 = gr(u1), bk = B.bucket('stone', mx + (b[0] - a[0]) / L * (u0 + bay / 2), mz + (b[1] - a[1]) / L * (u0 + bay / 2), 'shell'), w, h, kind, t0 = Math.min(top - 0.1, g0 + 1.3), t1 = Math.min(top - 0.1, g1 + 1.3);
        B.quad(bk, fp(F, u0, g0 - 0.6, 0), fp(F, u1, g1 - 0.6, 0), fp(F, u1, t1, 0), fp(F, u0, t0, 0), [u0 / us, (g0 - 0.6) / us, u1 / us, (g1 - 0.6) / us, u1 / us, t1 / us, u0 / us, t0 / us], lo, lo, st, st);
        B.quad(bk, fp(F, u0, t0, 0), fp(F, u1, t1, 0), fp(F, u1, top, 0), fp(F, u0, top, 0), [u0 / us, t0 / us, u1 / us, t1 / us, u1 / us, top / us, u0 / us, top / us], st);
        kind = o.arch && o.arch[k]; u = (u0 + u1) / 2; w = o.w || 2.3; h = o.h || 3.4; y = Math.max(gr(u - w / 2), gr(u + w / 2));
        if (kind && top - y > h + 1) K.stoneArch(F, u, y, w, h, kind, { col: o.col });
      }
      for (k = o.ends === false ? 1 : 0; k <= (o.ends === false ? o.n - 1 : o.n); k++) { u = Math.max(-L / 2 + 0.32, Math.min(L / 2 - 0.32, -L / 2 + bay * k)); y = gr(u); if (top - y > 2) pilaster('stone', F, u, y - 0.1, top - 0.42 - y + 0.1, 0.6, 0.17, st, { s: 0.8, cls: 'shell' }); }
      if (o.lamps) for (k = 1; k < o.n; k++) { u = -L / 2 + bay * k; y = gr(u); if (top - y > 4) K.wallLamp(Object.assign({}, F, { lx: F.lx + F.nx * 0.17, lz: F.lz + F.nz * 0.17 }), u, y + 2.7); }
      W.addBox({ x: mx - nx * 0.35, z: mz - nz * 0.35, y0: low - 0.8, y1: top, hx: L / 2, hz: 0.35, yaw: F.fyaw, mat: 'stone', kind: 'wall' });
    });
  };
  // a spout and its half-round basin against a wall
  K.wallSpout = function (F, u, y) {
    var st = C('#e6dfd1'), p = fp(F, u, y, 0.02), q = fp(F, u, y + 1.22, 0), r = fp(F, u, y + 0.62, 0.34);
    B.geo('dressed', lathe('font', [[0.3, 0], [0.32, 0.12], [0.24, 0.2], [0.26, 0.34], [0.5, 0.5], [0.66, 0.62], [0.7, 0.68], [0.7, 0.76], [0.6, 0.77], [0.58, 0.68], [0.4, 0.56]], 20), p.x, y, p.z, 0, 1, 1, 1, st, { cls: 'detail', uvs: 2, uScale: 4 });
    B.geo('water', K.quiet(function () { return LAT.pond || (LAT.pond = new T.CylinderGeometry(1, 1, 0.02, 32)); }), p.x, y + 0.69, p.z, 0, 0.6, 1, 0.6, WHITE, { cls: 'flat' });
    fbox('dressed', F, u, y + 0.98, 0.5, 0.5, 0.1, st, 'detail', 0, { uvs: 2, bottom: true }); fbox('metal', F, u, y + 1.2, 0.045, 0.045, 0.34, C('#6d5a3a'), 'detail', 0.08, { bottom: true });
    B.box('paint', r.x + F.nx * 0.06, y + 0.7, r.z + F.nz * 0.06, 0.022, 0.51, 0.022, 0, { col: C('#dfe9ec'), ao: 0, cls: 'detail', noTop: true });
    W.addBox({ x: p.x, z: p.z, y0: y, y1: y + 0.76, hx: 0.68, hz: 0.68, mat: 'stone', kind: 'fountain', cover: true });
  };

  // A public wash trough, w long (x), h high, d deep: half a slab to scrub on, half a basin under a spout. (Solid all over:
  // the jobs leave a case on the slab)
  K.trough = function (x, y, z, w, h, d) {
    var st = C('#ddd6c8'), pale = C('#e8e2d5'), t = y + h, i;
    B.box('dressed', x, y - 0.2, z, w, h + 0.11, d, 0, { col: st, uvs: 1.5, cls: 'detail', noTop: true });
    B.box('stone', x, y - 0.6, z, w + 0.16, 0.72, d + 0.16, 0, { col: C('#cfc7b8'), uvs: 1.5, cls: 'detail' });
    B.box('stone', x - w / 4, t - 0.09, z, w / 2 + 0.06, 0.09, d + 0.1, 0, { col: pale, uvs: 1.5, cls: 'detail', bottom: true, ao: 0 });
    for (i = -1; i <= 1; i += 2) B.box('stone', x + w / 4 + 0.04, t - 0.09, z + i * (d / 2 - 0.045), w / 2 + 0.02, 0.09, 0.19, 0, { col: pale, uvs: 1.5, cls: 'detail', bottom: true, ao: 0 });
    B.box('stone', x + w / 2 - 0.045, t - 0.09, z, 0.19, 0.09, d - 0.28, 0, { col: pale, uvs: 1.5, cls: 'detail', bottom: true, ao: 0 });
    B.box('water', x + w / 4 - 0.03, t - 0.085, z, w / 2 - 0.2, 0.012, d - 0.28, 0, { cls: 'flat', ao: 0 });
    B.box('dressed', x + w / 2 + 0.2, y - 0.2, z, 0.3, 1.75, 0.62, 0, { col: st, uvs: 1.5, cls: 'detail', noTop: true }); B.box('stone', x + w / 2 + 0.2, y + 1.55, z, 0.4, 0.1, 0.72, 0, { col: pale, uvs: 1.5, cls: 'detail', bottom: true });
    B.box('metal', x + w / 2 - 0.08, t + 0.36, z, 0.3, 0.045, 0.045, 0, { col: C('#6d5a3a'), cls: 'detail', bottom: true, ao: 0 }); B.box('paint', x + w / 2 - 0.21, t - 0.08, z, 0.022, 0.45, 0.022, 0, { col: C('#dfe9ec'), cls: 'detail', ao: 0, noTop: true });
    W.addBox({ x: x, z: z, y0: y - 0.2, y1: t, hx: w / 2, hz: d / 2, mat: 'stone', cover: true, kind: 'ledge' });
  };

  // ------------------------------------------------------------------ Villa Calcara
  // The outside of the house: cx, cz its middle, w and d over its walls, y the ground floor, fh a storey, doors: where
  // the three French doors onto the terrace stand (u on the south face), all of them 2 m wide and 2.6 high. The walls,
  // the rooms and what stops you are the map's.
  K.villaFront = function (cx, cz, w, d, y, fh, doors, hex) {
    var wall = C(hex), wl = seen('aged', wall), cream = C('#fbf5ea'), stn = C('#e9e0d0'), green = C('#86a992'), y1 = y + fh, top = y + 2 * fh, x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2, i, sd;
    var S = frame(cx, cz, 0, d / 2, 0, 1), N = frame(cx, cz, 0, -d / 2, 0, -1), E = frame(cx, cz, w / 2, 0, 1, 0), WF = frame(cx, cz, -w / 2, 0, -1, 0), bay = w / 7, BL = 5.35;
    // the foot of the walls between the doors, the course between the storeys, the cornice on its blocks
    var pl = fit(PLINTH, 0.55, 0.68), L = doors.map(function (u) { return cx + u; });
    [[[L[2] + 1.28, z1], [x1, z1], [x1, cz + 1.42]], [[x1, cz - 1.42], [x1, z0], [-164 + 1.42, z0]], [[-164 - 1.42, z0], [x0, z0], [x0, z1], [L[0] - 1.28, z1]], [[L[0] + 1.28, z1], [L[1] - 1.28, z1]], [[L[1] + 1.28, z1], [L[2] - 1.28, z1]]].forEach(function (P) { K.run('dressed', P, y - 0.04, pl, stn, { open: true, cls: 'shell' }); });
    K.run('dressed', K.rect(cx, cz, w, d), y1 - 0.14, fit(STRING, 0.95), cream, { cls: 'shell' }); K.run('dressed', K.rect(cx, cz, w, d), top - 0.66, fit(CORNICE, 0.95), cream, { cls: 'shell' });
    [[S, w], [N, w], [E, d], [WF, d]].forEach(function (q) { var n = Math.round(q[1] / 0.62), j; for (j = 0; j < n; j++) fbox('dressed', q[0], (j + 0.5 - n / 2) * q[1] / n, top - 0.5, 0.15, 0.15, 0.24, cream, 'detail', 0, { bottom: true }); });
    // upstairs: shuttered windows under cornices; the middle three on the terrace side open onto a stone balcony
    function win(F, u, tall) { O.add(F, u, y1 + (tall ? 0.14 : 0.92), tall ? 1.16 : 1.05, tall ? 2.38 : 1.72, tall ? 'french' : 'window', { shut: 1, edge: 2, col: green, wall: wl, leaf: tall ? 0.58 : 0.53, sill: !tall }); }
    for (i = 0; i < 7; i++) { win(S, (i - 3) * bay, Math.abs(i - 3) < 2); win(N, (i - 3) * bay); }
    for (i = 0; i < 5; i++) { win(E, (i - 2) * d / 5); win(WF, (i - 2) * d / 5); }
    fbox('dressed', S, 0, y1 - 0.04, BL * 2, 0.18, 1.32, stn, 'shell', 0, { uvs: 2, bottom: true }); fbox('dressed', S, 0, y1 - 0.12, BL * 2 - 0.16, 0.08, 1.24, cream, 'detail', 0, { uvs: 2, bottom: true });
    [-4.6, -3.1, -1.6, 1.6, 3.1, 4.6].forEach(function (u) { fbox('dressed', S, u, y1 - 0.34, 0.24, 0.22, 1.0, cream, 'detail', 0, { bottom: true }); fbox('dressed', S, u, y1 - 0.56, 0.22, 0.22, 0.62, cream, 'detail', 0, { bottom: true }); fbox('dressed', S, u, y1 - 0.74, 0.2, 0.18, 0.3, cream, 'detail', 0, { bottom: true }); });
    K.balustrade(cx - BL + 0.17, z1 + 1.14, cx + BL - 0.17, z1 + 1.14, y1 + 0.14, { h: 0.92, noCol: true }); [-1, 1].forEach(function (e) { K.balustrade(cx + e * (BL - 0.17), z1 + 0.02, cx + e * (BL - 0.17), z1 + 1.0, y1 + 0.14, { h: 0.92, noCol: true, noEnds: true }); });
    // downstairs: barred windows (those either side of the garden door the same way from it, the lanterns between), and an arch
    // of painted tiles in stone over each door to the terrace
    [0, 2, 4, 6].forEach(function (k) { [S, N].forEach(function (F) { O.add(F, F === N && k < 3 ? cx + 164 + (k - 1) * 3.6 : (k - 3) * bay, y + 0.95, 1.05, 1.6, 'grille', { edge: 3, wall: wl }); }); });
    [-2, 2].forEach(function (k) { [E, WF].forEach(function (F) { O.add(F, k * d / 5, y + 0.95, 1.05, 1.6, 'grille', { edge: 3, wall: wl }); }); });
    doors.forEach(function (u) {
      for (sd = -1; sd <= 1; sd += 2) { fbox('dressed', S, u + sd * 1.14, y - 0.04, 0.28, 2.66, 0.13, cream, 'detail', 0, { uvs: 2 }); fbox('dressed', S, u + sd * 1.14, y - 0.04, 0.34, 0.3, 0.17, stn, 'detail', 0, { uvs: 2 }); fbox('dressed', S, u + sd * 1.14, y + 2.6, 0.36, 0.16, 0.2, cream, 'detail', 0, { uvs: 2, bottom: true }); }
      fbox('dressed', S, u, y + 2.6, 2.02, 0.16, 0.12, cream, 'detail', 0, { uvs: 2, bottom: true }); lunette('tiles', S, u, y + 2.76, 2.02, 0.5, 0.03, function (a, b) { return b == null ? a / 1.24 : b / 1.24; }, C('#d9d6cc')); K.rib('dressed', S, u, y + 2.76, 2.02, 0.5, 0.15, 0.14, cream, { n: 12 });
    });
    [[N, cx + 164], [E, 0]].forEach(function (q) { var F = q[0], u = q[1]; for (sd = -1; sd <= 1; sd += 2) { fbox('dressed', F, u + sd * 1.32, y - 0.04, 0.26, 2.44, 0.12, cream, 'detail', 0, { uvs: 2 }); K.wallLamp(F, u + sd * 2.0, y + 1.75); } fbox('dressed', F, u, y + 2.4, 2.92, 0.26, 0.15, cream, 'detail', 0, { uvs: 2, bottom: true }); fbox('dressed', F, u, y + 2.66, 3.1, 0.1, 0.26, cream, 'detail', 0, { uvs: 2, bottom: true }); });
    [-7.95, -2.1, 2.1, 7.95].forEach(function (u) { K.wallLamp(S, u, y + 1.75); });
    // creepers at the corners
    K.climbers(frame(x1 - 0.95, z1, 0, 0, 0, 1), 1.9, y, y + 5.4, 'boug'); K.climbers(frame(x0, z0 + 3.4, 0, 0, -1, 0), 5, y, y + 6.6, 'ivy'); K.climbers(frame(x1, z0 + 1.1, 0, 0, 1, 0), 2.2, y, y + 6.4, 'boug');
  };

  // ------------------------------------------------------------------ the party on its terrace
  var bottle = [[0, 0], [1, 0], [1, 3.6], [0.92, 4.2], [0.42, 5.1], [0.36, 5.4], [0.36, 7], [0.44, 7.05], [0.44, 7.3], [0, 7.3]], coupe = [[0.9, 0], [0.86, 0.06], [0.12, 0.14], [0.1, 1.9], [0.3, 2.2], [0.82, 2.7], [1, 3.5], [1.02, 4.3]];
  function coupeLow() { return LAT.coupeLow || (LAT.coupeLow = K.quiet(function () { return new T.LatheGeometry([[0.86, 0], [0.11, 0.2], [0.11, 2.1], [1.02, 4.3]].map(function (p) { return new T.Vector2(p[0], p[1]); }), 5); })); }
  function glassware(x, y, z, s, wine) { B.geo('glass', B.lite ? coupeLow() : lathe('coupe', coupe, 8), x, y, z, 0, s, s, s, C('#e9f1f2'), { cls: 'detail' }); if (wine) B.geo('paint', lathe('wine', B.lite ? [[0.9, 3.4], [0, 3.42]] : [[0.16, 2.2], [0.72, 2.7], [0.9, 3.4], [0, 3.42]], 8), x, y, z, 0, s, s, s, wine, { cls: 'detail' }); }
  function cloth() {   // a round table's linen: a flat top, folds that deepen towards the floor
    if (LAT.cloth) return LAT.cloth;
    var n = B.lite ? 26 : 56, Y = [0.78, 0.765, 0.66, 0.38, 0], R = [0.83, 0.86, 0.875, 0.905, 0.95], P = [], U = [], I = [], i, j, a, r;
    for (j = 0; j < 5; j++) for (i = 0; i <= n; i++) { a = i / n * PI * 2; r = R[j] + 0.052 * (1 - Y[j] / 0.78) * Math.cos(13 * a + Math.sin(3 * a) * 1.3) + 0.014 * (1 - Y[j] / 0.78) * Math.sin(5 * a); P.push(Math.sin(a) * r, Y[j], Math.cos(a) * r); U.push(i / n * 3, Y[j]); }
    for (j = 0; j < 4; j++) for (i = 0; i < n; i++) { a = j * (n + 1) + i; I.push(a + n + 1, a + n + 2, a + 1, a + n + 1, a + 1, a); }
    P.push(0, 0.78, 0); U.push(0, 0); for (i = 0; i < n; i++) I.push(P.length / 3 - 1, i, i + 1);
    return (LAT.cloth = K.quiet(function () { var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
      for (var N = g.attributes.normal, r = 0; r < 5; r++) { var a = r * (n + 1), b = a + n, m = [N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)], l = Math.hypot(m[0], m[1], m[2]) || 1; [a, b].forEach(function (v) { N.setXYZ(v, m[0] / l, m[1] / l, m[2] / l); }); }   // (its first strip and its last meet without a seam)
      return g; }));
  }
  // what stops you there (its box) is the map's
  K.partyTable = function (x, z, y, k) {
    var r = RP.M.rng(311 + k * 97), i, a, t = y + 0.782, FOOD = ['#b8452f', '#e2b04a', '#6f8f4a', '#e9d9b8', '#8a3a4a'];
    B.geo('paint', cloth(), x, y, z, r() * 6, 1, 1, 1, C('#e4dccb'), { cls: 'shell', aoY: y, ao: 0.42 }); B.shade(x, y, z, 1.05);
    B.geo('glass', B.geos.cyl8, x, t, z, 0, 0.14, 0.2, 0.14, WHITE, { cls: 'detail' }); B.geo('paint', B.geos.cyl6, x, t, z, 0, 0.055, 0.1, 0.055, C('#efe6d0'), { cls: 'detail' }); B.geo('lamp', B.geos.cone, x, t + 0.1, z, 0, 0.026, 0.055, 0.026, WHITE, { cls: 'flat' }); K.light(x, t + 0.24, z, 'candle');
    B.geo('majolica', lathe('vase', [[0.5, 0], [0.86, 0.5], [0.9, 0.9], [0.55, 1.5], [0.5, 1.7], [0.62, 1.9]], 10), x + 0.2, t, z - 0.16, 0, 0.075, 0.09, 0.075, WHITE, { cls: 'detail', uScale: 3, vScale: 1 }); RP.Flora.plant(k % 2 ? 'gerPink' : 'gerRed', x + 0.2, t + 0.12, z - 0.16, r() * 6, 0.24, 1.1, [1, 1, 1]);
    for (i = 0; i < 5; i++) { a = i * 1.26 + r() * 0.6; glassware(x + Math.sin(a) * (0.5 + r() * 0.16), t, z + Math.cos(a) * (0.5 + r() * 0.16), 0.042, i % 3 ? C('#e8c877') : null); }
    for (i = 0; i < 2; i++) {   // plates of things to eat
      a = i * 2.8 + 0.5 + r(); var px = x + Math.sin(a) * 0.34, pz = z + Math.cos(a) * 0.34; B.geo('paint', lathe('plate', [[0.5, 0], [0.62, 0.03], [1, 0.1], [0.98, 0.12], [0.6, 0.06], [0, 0.05]], 16), px, t, pz, 0, 0.15, 0.15, 0.15, C('#f4f1ea'), { cls: 'detail' });
      for (var j = 0; j < 6; j += B.lite ? 2 : 1) B.geo('paint', B.geos.hemi8, px + Math.sin(j * 1.05) * 0.07, t + 0.008, pz + Math.cos(j * 1.05) * 0.07, j, 0.045, 0.05, 0.045, C(FOOD[(k + i + (j % 2)) % 5]), { cls: 'detail' });
    }
  };
  // a string of bulbs at one step of its curve
  K.bulb = function (x, y, z) { B.geo('lamp', lathe('bulb', [[0, 0], [0.7, 0.25], [1, 0.75], [0.85, 1.25], [0.36, 1.75]], 7), x, y - 0.07, z, 0, 0.042, 0.042, 0.042, WHITE, { cls: 'flat' }); B.geo('metal', B.geos.baluster, x, y, z, 0, 0.036, 0.055, 0.036, C('#2a2622'), { cls: 'detail' }); K.light(x, y, z, 'bulb'); };
  // the bar, long along z, served from the east
  K.bar = function (x, z, y, len) {
    var F = frame(x, z, -0.44, 0, -1, 0), wd = C('#8a5d3c'), dk = C('#5f3f2a'), brass = C('#b08a3e'), n = 6, s = len / n, i, k, r = RP.M.rng(77), top = y + 1.2;
    B.box('wood', x, y, z, 0.88, 1.12, len - 0.12, 0, { col: dk, uvs: 0.9, cls: 'shell', ao: 0.35 });
    for (i = 0; i <= n; i++) fbox('wood', F, -len / 2 + 0.12 + i * (len - 0.24) / n, y, 0.16, 1.12, 0.06, wd, 'detail', 0, { uvs: 0.8, ao: 0.2 });
    fbox('board', F, 0, y, len - 0.12, 0.16, 0.05, wd, 'detail', 0, { uvs: 0.8 }); fbox('board', F, 0, y + 0.96, len - 0.12, 0.16, 0.08, wd, 'detail', 0, { uvs: 0.8, bottom: true });
    for (i = 0; i < n; i++) fbox('wood', F, (i + 0.5 - n / 2) * s, y + 0.27, s - 0.42, 0.58, 0.025, wd, 'detail', 0, { uvs: 0.8, bottom: true });
    K.run('dressed', K.rect(x, z, 0.98, len + 0.04), y + 1.1, [[0, 0], [0.03, 0.02], [0.05, 0.06], [0.08, 0.075], [0.08, 0.115], [0.065, 0.125], [-0.6, 0.125]], C('#f4f0ea'), { cls: 'shell' }); B.quad(B.bucket('dressed', x, z, 'shell'), V3(x - 0.5, top + 0.026, z + len / 2), V3(x + 0.5, top + 0.026, z + len / 2), V3(x + 0.5, top + 0.026, z - len / 2), V3(x - 0.5, top + 0.026, z - len / 2), [0, 0, 1, 0, 1, 4, 0, 4], C('#f4f0ea'));
    B.geo('metal', B.geos.beam, x - 0.66, y + 0.17, z - len / 2 + 0.1, 0, 0.045, 0.045, len - 0.2, brass, { cls: 'detail' }); for (i = 0; i < 4; i++) B.box('metal', x - 0.56, y + 0.15, z - len / 2 + 0.4 + i * (len - 0.8) / 3, 0.2, 0.04, 0.04, 0, { col: brass, ao: 0, cls: 'detail' });
    top += 0.027; var G = ['#2f5a3a', '#6a3a1c', '#d8b25a', '#9fc4c9', '#3a2a5a', '#b9d0b0'];
    for (i = 0; i < 17; i++) { var bz = z - len / 2 + 0.35 + i * 0.125 + (i > 8 ? 2.2 : 0), sc = 0.036 + r() * 0.008; B.geo('glass', lathe('bottle', bottle, 9), x + 0.22 + (i % 2) * 0.13, top, bz, 0, sc, sc * (0.95 + r() * 0.25), sc, C(G[Math.floor(r() * 6)]), { cls: 'detail' }); B.geo('paint', B.geos.cyl8, x + 0.22 + (i % 2) * 0.13, top + sc * 1.1, bz, 0, sc * 2.06, sc * 1.7, sc * 2.06, C(i % 3 ? '#efe6cf' : '#26221e'), { cls: 'detail' }); }
    for (k = 0; k < 4; k++) for (i = 0; i < 4 - k; i++) for (var j = 0; j < 4 - k; j++) glassware(x - 0.1 + (i - (3 - k) / 2) * 0.09, top + k * 0.182, z - 0.1 + (j - (3 - k) / 2) * 0.09, 0.0425, k === 3 || r() < 0.4 ? C('#e8c877') : null);   // glasses stacked in a pyramid
    B.geo('metal', lathe('bucket', [[0.8, 0], [0.84, 0.04], [1, 1.5], [1.06, 1.54], [1, 1.56], [0.94, 1.5], [0.78, 0.2], [0, 0.2]], 18), x - 0.12, top, z + 1.05, 0, 0.13, 0.15, 0.13, C('#d9d4c8'), { cls: 'detail' }); for (i = 0; i < 3; i++) B.geo('glass', lathe('bottle', bottle, 9), x - 0.12 + Math.sin(i * 2.1) * 0.05, top + 0.08, z + 1.05 + Math.cos(i * 2.1) * 0.05, i, 0.036, 0.04, 0.036, C('#2f4f34'), { cls: 'detail', pitch: 0.2 });
    B.geo('majolica', B.geos.hemi, x - 0.15, top + 0.13, z - 1.5, 0, 0.36, -0.26, 0.36, WHITE, { cls: 'detail', uScale: 4, vScale: 1 }); for (i = 0; i < 9; i++) { var a = i * 2.4, q = i < 6 ? 0.1 : 0.04; B.geo('paint', B.geos.sphere, x - 0.15 + Math.cos(a) * q, top + (i < 6 ? 0.13 : 0.18), z - 1.5 + Math.sin(a) * q, a, 0.085, 0.075, 0.075, C('#f0cb3a'), { cls: 'detail' }); }
  };
  K.mason = { frame: frame, arc: arc, soffit: soffit, jamb: jamb, lathe: lathe, fit: fit, tone: tone, seen: seen, rect: rect, lunette: lunette, ring: ring, pilaster: pilaster, urn: urn, PLINTH: PLINTH, STRING: STRING, CORNICE: CORNICE };   // for rooms.js, roads.js, court.js
})();
