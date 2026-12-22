/*
 * The rest of what floats and rolls (more shapes for RP.Cars, see cars.js for the tools): the launch you can take, the
 * fishing boats, the scooter, the three-wheel lemon van, the coach, a heap of nets. All invented.
 *
 * Each is C.MAKE[name](D): D 2 close up, 1 close up on a phone, 0 far away (and for the shadow). It gives back { bag, uv }.
 * Kinds of surface: paint (car paint, takes the colour asked for), coat (satin paint, takes it too), varnish, glass, seat,
 * trim (coloured by RP.Cars.STYLES), tail. C.REACH: how near a parked one is drawn in full (metres), and how far off at all.
 */
(function () {
  'use strict';
  var C = RP.Cars, U = C.U, Bag = C.Bag, PI = Math.PI, lerp = U.lerp, clamp = U.clamp, add = U.add, sub = U.sub, unit = U.unit, cross = U.cross, by = U.by, place = C.place;
  function up() { return [0, 1, 0]; }
  function styleUv(q) { var s = q.s && C.STYLES[q.s]; return s ? [s[1] + (s[2] > 0.5 ? 2 : 0), s[3]] : [0, 1]; }

  // a smooth body along z: st = [[z, half width, bottom, top, how square (2 round, 6 boxy)], ...], first and last nearly nothing
  function loft(B, st, nz, na, kind, style, at) {
    var f = C.spline(st), m = st.length - 1, R = [], i, k, n0 = B.t.length;
    for (i = 0; i <= nz; i++) { var q = f(m * i / nz), row = []; for (k = 0; k <= na; k++) { var a = 2 * PI * (k === na ? 0 : k / na), c = Math.cos(a), s = Math.sin(a), r = Math.pow(Math.pow(Math.abs(c), q[4]) + Math.pow(Math.abs(s), q[4]), -1 / q[4]); row.push([q[1] * r * c, (q[2] + q[3]) / 2 + (q[3] - q[2]) / 2 * r * s, q[0]]); } R.push(row); }
    B.group(); B.sheet(R, [kind, style]); [[R[0], 1], [R[nz], 0]].forEach(function (e) { for (k = 1; k < na - 1; k++) { if (e[1]) B.tri(e[0][0], e[0][k + 1], e[0][k], kind, style); else B.tri(e[0][0], e[0][k], e[0][k + 1], kind, style); } });
    return at ? B.move(n0, at) : B;
  }
  function ball(B, x, y, z, r, k, s, n) { return B.turn([[0, r], [r * 0.72, r * 0.70], [r, 0], [r * 0.72, -r * 0.70], [0, -r]], n || 7, k, s, place(x, y, z, x * 9 + z * 5, y * 31, 0)); }
  function ring(x, y, z, r, n) { var P = []; for (var i = 0; i < n; i++) P.push([x + Math.cos(i / n * 2 * PI) * r, y, z + Math.sin(i / n * 2 * PI) * r]); return P; }

  // ------------------------------------------------------------------ hulls
  // half: t (-1 the stern, 1 the bow), v (0 the keel, 1 the rim) -> a point on the +x side
  function hullSheet(H, f, T, V, kind, style, off, inside) {   // off: how far outward
    var R = T.map(function (t) { return V.map(function (v) { var p = f(t, v); return off ? add(p, hullN(f, t, v), off) : p; }); }); H.sheet(R, [kind, style], inside);
  }
  function hullN(f, t, v) { var e = 0.012, a = f(Math.max(-1, t - e), v), b = f(Math.min(1, t + e), v), c = f(t, Math.max(0, v - e)), d = f(t, Math.min(1, v + e)), n = cross(sub(d, c), sub(b, a)); return Math.hypot(n[0], n[1], n[2]) < 1e-9 ? [1, 0, 0] : unit(n); }
  function steps(a, b, n) { var o = []; for (var i = 0; i <= n; i++) o.push(lerp(a, b, i / n)); return o; }
  function ends(n) { var o = []; for (var i = 0; i <= n; i++) o.push(-Math.cos(PI * i / n) * 0.5 + (i / n * 2 - 1) * 0.5); return o; }   // closer together toward the two ends

  // the fishing boat of this coast, pointed at both ends: lapped planks, a coloured rim, tall posts, seats, oars
  function gozzo(len, band) {
    return function (D) {
      var H = new Bag(), B = new Bag(), hl = len / 2, hb = 0.62 + 0.075 * len, big = len >= 6, i, k;
      var beam = function (t) { return hb * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), 2.4)), 0.92) + 0.012; }, rim = function (t) { return 0.60 + 0.26 * t * t + 0.10 * Math.pow(Math.max(0, t), 4); }, keel = function (t) { return 0.02 + 0.10 * Math.pow(Math.abs(t), 6); };
      var f = function (t, v) { var a = v * PI / 2, c = Math.cos(a), s = Math.sin(a), e = 2.5 - 1.0 * t * t, r = Math.pow(Math.pow(c, e) + Math.pow(s, e), -1 / e), z = hl * t * (1 - 0.05 * (1 - v) * (1 - v) * t * t); return [beam(t) * r * s, keel(t) + (rim(t) - keel(t)) * (1 - r * c), z]; };
      var T = ends(by(D, 18, 10, 6)), m = by(D, 8, 4, 3), VS = steps(0, 1, m), at = function (z, y) { var t = z / hl, a = 0, b = 1; for (var q = 0; q < 14; q++) { var v = (a + b) / 2; if (f(t, v)[1] < y) a = v; else b = v; } return f(t, a)[0]; };
      for (k = 0; k < m; k++) {   // planks, each lapped over the one below
        var top = k === m - 1, st = VS[k + 1] <= 0.42 ? ['trim', 'keel'] : top ? ['trim', band] : ['coat', null], lap = D > 1 && k > 0 ? 0.009 : 0; H.group();
        H.sheet(T.map(function (t) { var a = f(t, VS[k]), b = f(t, (VS[k] + VS[k + 1]) / 2), c = f(t, VS[k + 1]); if (lap) { a = add(a, hullN(f, t, VS[k]), lap * Math.min(1, beam(t) * 6)); b = add(b, hullN(f, t, VS[k]), lap * 0.5 * Math.min(1, beam(t) * 6)); } return [a, b, c]; }), st);
        if (lap) { H.group(); H.sheet(T.map(function (t) { var a = f(t, VS[k]); return [a, add(a, hullN(f, t, VS[k]), lap * Math.min(1, beam(t) * 6))]; }), ['trim', 'tar']); }
      }
      // inside: planking, ribs, floor boards
      H.group(); hullSheet(H, f, T, D ? [0.12, 0.35, 0.6, 0.85, 1] : [0.1, 0.6, 1], 'trim', 'plank', -0.028, true);
      if (D > 1) for (i = -4; i <= 4; i++) { var t = i * 0.19, P = steps(0.98, 0.14, 6).map(function (v) { return add(f(t, v), hullN(f, t, v), -0.03); }), N = steps(0.98, 0.14, 6).map(function (v) { var q = hullN(f, t, v); return [-q[0], -q[1], -q[2]]; }); H.sweep(P, N, [[-0.018, -0.002], [-0.016, 0.026], [0.016, 0.026], [0.018, -0.002]], 'trim', 'oak'); }
      if (D) [0, 0.17, 0.34].forEach(function (x) { H.rbox(0.15, 0.02, len * (0.62 - x * 0.35), 0.006, 'trim', 'plank', place(x + (x ? 0 : 0.0), 0.165 + x * 0.05, 0, 0, 0, x * 0.16)); });
      // the rim: a cap over the edge and a rubbing strake outside
      var RT = ends(by(D, 22, 12, 6)), rp = RT.map(function (t) { return f(t, 1); }); H.sweep(rp, rp.map(up), D ? [[-0.028, -0.004], [-0.026, 0.024], [0.040, 0.024], [0.042, -0.004]] : [[-0.02, 0], [0, 0.03], [0.04, 0]], 'trim', 'oak');
      if (D) { var sv = 1 - 1 / m * 1.02, sp = RT.map(function (t) { return f(t, sv); }); H.sweep(sp, RT.map(function (t) { return hullN(f, t, sv); }), [[-0.020, -0.004], [-0.013, 0.024], [0.013, 0.024], [0.020, -0.004]], 'trim', 'oak'); }
      // stem and stern posts
      [1, -1].forEach(function (s) { var Q = [], N2 = [], q = D ? 8 : 3; for (i = 0; i <= q; i++) { var v = i / q, p = f(s, Math.min(1, v * 1.02)), y = v < 1 ? p[1] : rim(s) + (s > 0 ? 0.24 : 0.13); Q.push([0, y, p[2] + s * 0.006]); N2.push([0, 0, s]); } B.sweep(Q, N2, [[-0.034, -0.05], [-0.034, 0.035], [0.034, 0.035], [0.034, -0.05], [-0.034, -0.05]], 'trim', band, { caps: true }); var e = Q[q]; B.rbox(0.10, 0.045, 0.12, 0.014, 'trim', 'oak', place(0, e[1] + 0.015, e[2], 0, 0, 0)); });
      // seats, oars, a coil of rope
      var bench = function (z, d) { var w = at(z, 0.44) - 0.03; B.rbox(w * 2, 0.034, d, 0.010, 'trim', 'oak', place(0, 0.445, z, 0, 0, 0)); };
      if (big) {   // the bigger ones: a deck over the bow with a hatch, an engine under a box, a tiller
        var DT = steps(0.42, 0.985, by(D, 7, 5, 3)); H.group(); H.sheet(DT.map(function (t) { var p = f(t, 1); return [[p[0] - 0.015, p[1] - 0.012, p[2]], [p[0] * 0.5, p[1] + 0.022, p[2]], [0, p[1] + 0.034, p[2]]]; }), ['trim', 'plank']); var d0 = f(0.42, 1); B.rbox(d0[0] * 2 - 0.02, 0.10, 0.035, 0.010, 'trim', band, place(0, d0[1] + 0.012, d0[2], 0, 0, 0));
        B.rbox(0.62, 0.07, 0.50, 0.014, 'trim', 'oak', place(0, rim(0.62) + 0.055, 0.62 * hl, 0, -0.05, 0)); B.rbox(0.72, 0.46, 0.92, 0.030, 'coat', null, place(0, 0.40, -0.14 * hl, 0, 0, 0)); B.rbox(0.78, 0.035, 0.98, 0.012, 'trim', band, place(0, 0.645, -0.14 * hl, 0, 0, 0)); bench(-0.62 * hl, 0.34);
        if (D) { B.tube([[0, rim(-1) - 0.02, -hl + 0.02], [0, rim(-1) + 0.03, -hl + 0.35], [0, rim(-1) - 0.02, -hl + 0.95]], 0.020, 6, 'trim', 'oak'); B.turn([[0, 0.27], [0.024, 0.30], [0.033, 0.30], [0.030, 0]], 8, 'trim', ['shade', 'iron', 'iron'], place(0.18, 0.64, -0.26 * hl, 0, 0, PI / 2)); }
      } else {
        bench(-0.50 * hl, 0.30); bench(0.02 * hl, 0.24); bench(0.50 * hl, 0.26);
        if (D) [-1, 1].forEach(function (s) { var x = s * 0.30, y = 0.485, a = -0.62 * hl, b = 0.70 * hl; B.tube([[x, y, a], [x * 0.9, y + 0.005, 0], [x * 0.72, y + 0.05, b]], 0.021, 6, 'trim', 'oak'); B.rbox(0.105, 0.016, 0.50, 0.007, 'trim', 'oak', place(x * 0.70, y + 0.058, b + 0.10, -s * 0.045, -0.05, 0)); });
      }
      if (D) { var cz = (big ? 0.30 : 0.70) * hl; for (i = 0; i < 3; i++) B.tube(ring(i * 0.008, 0.20 + i * 0.030 + (big ? 0 : 0.03), cz, 0.135 - i * 0.012, D > 1 ? 14 : 9), 0.017, 5, 'trim', 'rope', true); [0.1, -0.32].forEach(function (t) { var p = f(t, 1); H.turn([[0, 0.10], [0.012, 0.095], [0.013, 0]], 6, 'trim', 'oak', place(p[0] - 0.008, p[1] + 0.02, p[2], 0, 0, PI / 2)); }); }
      H.mirror(); B.t = H.t.concat(B.t); var lid = ends(14).map(function (t) { return [Math.max(0, at(t * hl * 0.985, 0.335) - 0.05), 0.335, t * hl * 0.96]; }).filter(function (p) { return p[0] > 0; });
      return { bag: B, crease: 30, lid: lid.concat(lid.slice().reverse().map(function (p) { return [-p[0], p[1], p[2]]; })), at: at };
    };
  }
  // small open ones and bigger ones with an engine, each with a blue, green or red rim
  ['blue', 'green', 'red'].forEach(function (c) { C.MAKE['row-' + c] = gozzo(5, c); C.MAKE['gozzo-' + c] = gozzo(6.5, c); C.REACH['row-' + c] = C.REACH['gozzo-' + c] = [30, 1]; });
  // hauled out they lie on the keel and one bilge
  [['row-', 5], ['gozzo-', 6.5]].forEach(function (b) { var P = []; [-0.42, -0.3, -0.15, 0, 0.15, 0.3, 0.42].forEach(function (z) { P.push([0, 0.02, z * b[1]]); [0.30, 0.52, 0.70].forEach(function (x, i) { var y = [0.045, 0.11, 0.21][i] + 0.9 * z * z; P.push([x * (1 - z * z * 2.2), y, z * b[1]], [-x * (1 - z * z * 2.2), y, z * b[1]]); }); }); ['blue', 'green', 'red'].forEach(function (c) { C.REST[b[0] + c] = { at: P, sink: 0.05 }; }); });
  C.REST.scooter = { at: [[0, 0, 0.62], [0, 0, -0.56], [0.13, 0, -0.08], [-0.13, 0, -0.08]], sink: 0.004 }; C.REST.van = { at: [[0, 0, 1.2], [0.6, 0, -1.4], [-0.6, 0, -1.4]], sink: 0.004 };
  C.REST.nets = { at: [[0, 0.03, 0], [0.4, 0.03, 0], [-0.4, 0.03, 0], [0, 0.03, 0.4], [0, 0.03, -0.4]], sink: 0.03 };

  // ------------------------------------------------------------------ the launch
  // a varnished runabout, 6.4 m by 2.1 (vehicles.js, type 'boat'): the water is at y = 0, the driver sits at x 0.4, z -0.62
  C.MAKE.boat = function (D) {
    var H = new Bag(), B = new Bag(), hl = 3.2, i, k, sp = C.spline([[-1, 0.86, 0.43], [-0.72, 0.98, 0.44], [-0.35, 1.05, 0.465], [0.05, 1.05, 0.50], [0.38, 0.93, 0.555], [0.66, 0.66, 0.62], [0.86, 0.34, 0.68], [1, 0.012, 0.735]]);
    var edge = function (t) { var q = sp((t + 1) / 2 * 7), a = 0, b = 7; for (var j = 0; j < 14; j++) { var m = (a + b) / 2; if (sp(m)[0] < t) a = m; else b = m; } q = sp((a + b) / 2); return [q[1], q[2]]; };
    var f = function (t, v) {   // keel, a hard chine a little above the water, then the topsides: flared at the bow, leaning in at the stern
      var e = edge(t), bow = Math.max(0, t), cy = 0.02 + 0.30 * Math.pow(bow, 3), cx = e[0] * (0.93 - 0.30 * Math.pow(bow, 2)) + (t < 0 ? 0.055 * t * t : 0), ky = -0.32 + 0.44 * Math.pow(bow, 5), z = hl * t - 0.42 * Math.pow(bow, 6) * (1 - v) * (1 - v) * 1.6;
      if (v < 0.4) { var u = v / 0.4; return [cx * u, lerp(ky, cy, Math.pow(u, 1.25)), z]; } var w = (v - 0.4) / 0.6; return [lerp(cx, e[0], w) + (t < 0 ? 0.05 * -t : -0.05 * bow) * 4 * w * (1 - w), lerp(cy, e[1], w), z];
    };
    var T = ends(by(D, 26, 15, 9)), W = by(D, 7, 4, 2);
    H.group(); hullSheet(H, f, T, [0, 0.2, 0.4], 'trim', 'keel'); H.group(); hullSheet(H, f, T, [0.4, 0.52], 'trim', 'white'); H.group(); hullSheet(H, f, T, steps(0.52, 1, W), 'varnish', 'side');
    // the transom, slightly round
    var tr = steps(0, 1, by(D, 12, 8, 4)).map(function (v) { var p = f(-1, v), u = v * v * v; return [[p[0], p[1], p[2]], [p[0] * 0.5, p[1] + 0.041 * u, p[2] - 0.045], [0, p[1] + 0.055 * u, p[2] - 0.06]]; }); H.group(); H.sheet(tr, function (a) { return a / (tr.length - 1) < 0.5 ? ['trim', 'keel'] : ['varnish', 'side']; }, false);
    // the deck: a dark margin plank round the edge, narrow planks inside it, a hole for the seats
    var h0 = -1.22, h1 = 0.42, hx = 0.74, e0 = -2.62, e1 = -1.50, half = function (z) { var q = Math.abs((z - (h0 + h1) / 2) / ((h1 - h0) / 2)); return q >= 1 ? 0 : hx * Math.pow(1 - Math.pow(q, 8), 1 / 8); };
    var zs = T.map(function (t) { return t * hl; }).filter(function (z) { return [h0, h1].every(function (q) { return Math.abs(z - q) > 0.12; }); }); (D ? [0, 0.008, 0.03, 0.08] : [0, 0.05]).forEach(function (d) { zs.push(h0 + d, h1 - d); }); zs.sort(function (a, b) { return a - b; });
    var dk = zs.map(function (z) { var t = clamp(z / hl, -1, 1), e = edge(t), x = e[0], xh = Math.min(half(z), x * 0.9), xm = Math.max(xh, x - Math.min(0.13, x * 0.4)), n = by(D, 4, 3, 1), r = [[x, e[1], z]], y = function (q) { return e[1] + 0.055 * (1 - Math.pow(q / Math.max(x, 0.05), 2)); }; for (k = 0; k <= n; k++) { var q = lerp(xm, xh, k / n); r.push([q, y(q), z]); } return r; });
    H.group(); H.sheet(dk, function (a, b) { return ['varnish', b ? 'deck' : 'margin']; });
    var st = tr[tr.length - 1], sd = dk[0].filter(function (p, j) { return !j || j > 1; }), near = function (x) { return x > st[1][0] ? [x, lerp(st[1][1], st[0][1], (x - st[1][0]) / (st[0][0] - st[1][0])), lerp(st[1][2], st[0][2], (x - st[1][0]) / (st[0][0] - st[1][0]))] : [x, lerp(st[2][1], st[1][1], x / st[1][0]), lerp(st[2][2], st[1][2], x / st[1][0])]; }; H.group(); H.sheet([sd.map(function (p) { return near(p[0]); }), sd], ['varnish', 'margin']);
    var rim = []; zs.forEach(function (z, j) { if (z >= h0 - 1e-6 && z <= h1 + 1e-6) rim.push(dk[j][dk[j].length - 1]); });
    if (D) H.sweep(rim, rim.map(up), [[-0.022, -0.012], [-0.024, 0.014], [-0.004, 0.026], [0.016, 0.014], [0.018, -0.012]], 'trim', 'leather');
    H.group(); H.sheet([rim, rim.map(function (p) { return [p[0] * 0.985, p[1] - 0.16, p[2]]; }), rim.map(function (p) { return [p[0] * 0.97, 0.13, p[2]]; })], function (a) { return ['trim', a ? 'carpet' : 'leather']; }, true); B.group(); B.quad([-hx, 0.13, h0], [-hx, 0.13, h1], [hx, 0.13, h1], [hx, 0.13, h0], 'varnish', 'deck');
    // two seats in front, a bench behind them, cushions over the engine
    var pad = function (w, h, d, x, y, z, lean) { var n = D ? Math.round(w / 0.075) : 1, q = w / n; for (var j = 0; j < n; j++) B.rbox(q * 0.995, h, d, D ? 0.016 : 0.03, 'trim', 'leather', place(x + (j - (n - 1) / 2) * q, y, z, 0, lean, 0)); };
    [-0.4, 0.4].forEach(function (x) { pad(0.52, 0.13, 0.50, x, 0.505, -0.53, -0.08); pad(0.52, 0.44, 0.10, x, 0.70, -0.82, -0.2); B.rbox(0.50, 0.32, 0.44, 0.03, 'trim', 'carpet', place(x, 0.29, -0.55, 0, 0, 0)); if (D) B.tube([[x - 0.27, 0.52, -0.84], [x - 0.27, 0.94, -0.905], [x + 0.27, 0.94, -0.905], [x + 0.27, 0.52, -0.84]], 0.011, 6, 'trim', 'chrome'); });
    var eh = edge((e0 + e1) / 2 / hl)[1] + 0.055; B.rbox(1.24, 0.05, e1 - e0, 0.016, 'varnish', 'margin', place(0, eh + 0.012, (e0 + e1) / 2, 0, 0, 0)); [[-0.31, -2.06], [0.31, -2.06]].forEach(function (c) { pad(0.54, 0.09, 0.92, c[0], eh + 0.072, c[1], 0); });
    if (D) [-0.31, 0.31].forEach(function (x) { [-2.38, -1.74].forEach(function (z) { B.rbox(0.045, 0.016, 0.07, 0.005, 'trim', 'chrome', place(x * 2.05, eh + 0.042, z, 0, 0, 0)); }); });
    // the dashboard and the wrapped screen
    B.rbox(1.40, 0.20, 0.09, 0.035, 'trim', 'leather', place(0, 0.535, 0.40, 0, -0.35, 0)); B.rbox(1.28, 0.135, 0.02, 0.006, 'varnish', 'margin', place(0, 0.53, 0.35, 0, -0.35, 0));
    B.tube([[0.4, 0.712, -0.10], [0.4, 0.55, 0.33]], 0.019, D ? 8 : 4, 'trim', 'chrome');
    if (D) [[0.50, 0.045], [0.38, 0.045], [0.10, 0.032], [0, 0.032], [-0.10, 0.032]].forEach(function (d) { var a = place(d[0], 0.535, 0.336, PI / 2, 0, -0.35); B.turn([[0, 0.002], [d[1], 0.003]], 14, 'trim', 'dial', a); B.turn([[d[1], 0.002], [d[1] + 0.003, 0.007], [d[1] + 0.007, 0.004], [d[1] + 0.007, -0.01]], 14, 'trim', 'chrome', a); });
    var foot = [], top = [], sn = by(D, 12, 8, 4); for (i = 0; i <= sn; i++) { var u = i / sn, a2 = u * 1.25, x2 = 0.86 * Math.sin(a2) / Math.sin(1.25), z2 = 0.86 - 0.72 * Math.pow(u, 2.2), e2 = edge(z2 / hl); foot.push([x2, e2[1] + 0.055 * (1 - Math.pow(x2 / e2[0], 2)) - 0.004, z2]); top.push([x2 * 0.965, foot[i][1] + 0.315 - 0.13 * Math.pow(u, 3), z2 - 0.20 + 0.03 * u]); }
    H.group(); H.sheet(foot.map(function (p, j) { return [p, [lerp(p[0], top[j][0], 0.5), lerp(p[1], top[j][1], 0.5), lerp(p[2], top[j][2], 0.5) + 0.012], top[j]]; }), ['glass'], true); H.tube(top.concat([U.mid(top[sn], foot[sn], 0.5), foot[sn]]), by(D, 0.012, 0.013, 0.016), D ? 6 : 4, 'trim', 'chrome');
    if (D) H.sweep(foot, foot.map(up), [[-0.016, -0.006], [-0.011, 0.016], [0.011, 0.016], [0.016, -0.006]], 'trim', 'chrome');
    // chrome: the rubbing strake, the cutwater, lamp, cleats, vents, pipes; a pennant at the stern
    var RT = ends(by(D, 24, 14, 8)); H.sweep(RT.map(function (t) { return f(t, 0.965); }), RT.map(function (t) { return hullN(f, t, 0.96); }), [[-0.020, -0.004], [-0.014, 0.020], [0.014, 0.020], [0.020, -0.004]], 'trim', 'chrome');
    var cw = steps(0.42, 1, D ? 7 : 3).map(function (v) { return f(1, v); }); B.sweep(cw.map(function (p) { return [0, p[1] + (p === cw[cw.length - 1] ? 0.03 : 0), p[2] - 0.004]; }), cw.map(function () { return [0, 0.15, 1]; }), [[-0.026, -0.05], [-0.018, 0.006], [0, 0.016], [0.018, 0.006], [0.026, -0.05], [-0.026, -0.05]], 'trim', 'chrome', { caps: true });
    if (D) {
      var fy = function (z) { return edge(z / hl)[1] + 0.055; }; loft(B, [[-0.09, 0.004, 0.0, 0.01, 2], [-0.05, 0.05, 0, 0.055, 2.2], [0.04, 0.055, 0, 0.065, 2.2], [0.10, 0.004, 0.0, 0.02, 2]], 8, 10, 'trim', 'chrome', function (p) { return [p[0], p[1] + fy(2.55) - 0.01, p[2] + 2.55]; });
      [[0, 2.15], [0.55, -2.75], [-0.55, -2.75]].forEach(function (c) { var y = c[0] ? edge(c[1] / hl)[1] + 0.03 : fy(c[1]); [-0.045, 0.045].forEach(function (q) { B.rbox(0.022, 0.045, 0.022, 0.006, 'trim', 'chrome', place(c[0], y + 0.015, c[1] + q, 0, 0, 0)); }); B.rbox(0.026, 0.022, 0.22, 0.010, 'trim', 'chrome', place(c[0], y + 0.045, c[1], 0, 0, 0)); });
      [-0.34, 0.34].forEach(function (x) { for (i = 0; i < 3; i++) B.rbox(0.20, 0.012, 0.022, 0.005, 'trim', 'chrome', place(x, fy(1.35) - 0.004, 1.30 + i * 0.055, 0, -0.35, 0)); B.turn([[0, -0.02], [0.032, -0.02], [0.034, 0.05], [0.040, 0.05], [0.039, -0.04]], 12, 'trim', ['shade', 'black', 'chrome', 'chrome'], place(x * 1.3, 0.10, -3.24, PI / 2, 0, 0)); });
      B.turn([[0, 0.52], [0.008, 0.515], [0.009, 0]], 6, 'trim', 'chrome', place(0, fy(-3.0) - 0.02, -3.02, 0, 0.16, PI / 2)); B.group(); var F0 = [0, fy(-3.0) + 0.47, -3.10], F1 = [0.02, fy(-3.0) + 0.32, -3.075], F2 = [0.05, fy(-3.0) + 0.36, -3.47]; B.tri(F0, F1, F2, 'trim', 'blue'); B.tri(F0, F2, F1, 'trim', 'blue');
      B.rbox(0.20, 0.055, 0.02, 0.008, 'trim', 'plastic', place(0, 0.86, 0.66, 0, 0.1, 0));
    }
    H.mirror(); B.t = H.t.concat(B.t);
    return { bag: B, crease: 34, uv: function (p, q) { if (q.k !== 'varnish') return styleUv(q); return q.s === 'deck' ? [200.5 + p[0] / 0.072, p[2]] : q.s === 'side' ? [40.5 + p[1] / 0.125, p[2] + p[0]] : [p[0] > 0 ? 20.5 : 30.5, p[2]]; } };
  };
  C.REACH.boat = [50, 1];

  // ------------------------------------------------------------------ the scooter, on its stand
  C.MAKE.scooter = function (D) {
    var B = new Bag(), H = new Bag(), i, na = by(D, 16, 10, 7), wf = [0.62, 0.21], wr = [-0.56, 0.21];
    [wf, wr].forEach(function (w) { var R = w[1], n = by(D, 22, 14, 9), at = place(0, R, w[0], 0, 0, 0), h = 0.046; if (C.lo(0, 1)) { B.turn([[0, h * 0.6], [0.6 * R, h * 0.7], [0.86 * R, h], [R, 0], [0.86 * R, -h], [0.6 * R, -h * 0.7], [0, -h * 0.6]], n, 'trim', ['silver', 'tyre', 'tread', 'tread', 'tyre', 'silver'], at); return; }
      B.turn([[0.56 * R, h * 0.5], [0.62 * R, h * 0.95], [0.84 * R, h * 1.05], [0.96 * R, h * 0.7], [R, 0], [0.96 * R, -h * 0.7], [0.84 * R, -h * 1.05], [0.62 * R, -h * 0.95], [0.56 * R, -h * 0.5]], n, 'trim', ['tyre', 'tyre', 'tyre', 'tread', 'tread', 'tyre', 'tyre', 'tyre'], at); [1, -1].forEach(function (s) { var P = [[0, h * 0.75], [0.18 * R, h * 0.72], [0.24 * R, h * 0.3], [0.50 * R, h * 0.2], [0.58 * R, h * 0.62]]; B.turn(P, n, 'trim', ['chrome', 'iron', 'silver', 'silver'], s > 0 ? at : function (p) { var q = at([p[0], -p[1], p[2]]); return [-q[0], 2 * R - q[1] === q[1] ? q[1] : q[1], q[2]]; }); }); });
    // the tail with its two rounded cheeks, the step, the tunnel
    loft(B, [[-0.93, 0.02, 0.46, 0.55, 2], [-0.885, 0.115, 0.37, 0.65, 2.4], [-0.72, 0.165, 0.29, 0.725, 2.8], [-0.48, 0.175, 0.27, 0.745, 3], [-0.24, 0.165, 0.27, 0.74, 3], [-0.08, 0.13, 0.26, 0.66, 3], [-0.015, 0.10, 0.25, 0.42, 3]], by(D, 14, 9, 5), na, 'paint', null);
    [-1, 1].forEach(function (s) { loft(B, [[-0.80, 0.01, 0.42, 0.50, 2], [-0.74, 0.055, 0.33, 0.60, 2.2], [-0.55, 0.085, 0.26, 0.655, 2.3], [-0.34, 0.075, 0.27, 0.63, 2.3], [-0.20, 0.04, 0.33, 0.55, 2.2], [-0.15, 0.01, 0.40, 0.48, 2]], by(D, 12, 8, 4), na, 'paint', null, function (p) { return [p[0] + s * 0.165, p[1], p[2]]; }); if (D > 1) for (i = 0; i < 4; i++) B.rbox(0.008, 0.014, 0.13, 0.003, 'trim', 'shade', place(s * (0.249 - i * i * 0.0014), 0.415 + i * 0.034, -0.56, 0, 0, s * (0.05 - i * 0.07))); });
    B.rbox(0.36, 0.045, 0.52, 0.020, 'paint', null, place(0, 0.265, 0.17, 0, 0, 0)); B.rbox(0.20, 0.10, 0.60, 0.03, 'trim', 'iron', place(0, 0.205, 0.10, 0, 0, 0)); if (D) [-0.12, -0.04, 0.04, 0.12].forEach(function (x) { B.rbox(0.022, 0.010, 0.44, 0.004, 'trim', 'rubber', place(x, 0.291, 0.17, 0, 0, 0)); });
    // the leg shield: a thin curved sheet, bright round its edge
    var SV = by(D, 9, 6, 3), SU = by(D, 6, 4, 2), sh = function (u, v, o) { var w = 0.215 + 0.045 * Math.sin(v * 2.3) - 0.115 * Math.pow(v, 5); return [u * w, 0.255 + 0.70 * v, 0.505 - 0.10 * v - 0.055 * Math.pow(Math.abs(u), 2.2) + 0.035 * Math.pow(1 - Math.abs(u), 2) - o]; }, A = [], Z = [], E = [];
    for (i = 0; i <= SV; i++) { A.push(steps(1, 0, SU).map(function (u) { return sh(u, i / SV, 0); })); Z.push(steps(1, 0, SU).map(function (u) { return sh(u, i / SV, 0.022); })); }
    H.group(); H.sheet(A, ['paint'], true); H.group(); H.sheet(Z, ['paint'], false); for (i = 0; i <= SV; i++) E.push(sh(1, i / SV, 0.011)); steps(0.7, 0, 3).forEach(function (u) { E.push(sh(u, 1, 0.011)); }); H.tube(E, 0.0135, 5, 'trim', 'chrome');
    // the steering column, the mudguard over the front wheel
    B.tube([[0, 0.24, 0.655], [0, 0.55, 0.53], [0, 0.96, 0.385]], 0.032, 8, 'paint', null); var MP = [], MN = [], mn = by(D, 14, 9, 5); for (i = 0; i <= mn; i++) { var a = lerp(-0.35, PI * 0.93, i / mn); MP.push([0, wf[1] + Math.sin(a) * 0.222, wf[0] + Math.cos(a) * 0.222]); MN.push([0, Math.sin(a), Math.cos(a)]); }
    B.sweep(MP, MN, D ? [[-0.082, -0.10], [-0.080, -0.045], [-0.062, 0.002], [-0.030, 0.026], [0, 0.031], [0.030, 0.026], [0.062, 0.002], [0.080, -0.045], [0.082, -0.10]] : [[-0.08, -0.08], [0, 0.03], [0.08, -0.08]], 'paint', null); if (D) B.sweep(MP, MN, [[0.076, -0.10], [0.070, -0.05], [0.050, -0.006], [0, 0.018], [-0.050, -0.006], [-0.070, -0.05], [-0.076, -0.10]], 'trim', 'black');
    // the head: lamp, bars, grips, levers, mirrors
    loft(B, [[0.25, 0.02, 1.0, 1.03, 2], [0.285, 0.085, 0.955, 1.07, 2.4], [0.37, 0.105, 0.93, 1.09, 2.5], [0.455, 0.092, 0.935, 1.085, 2.3], [0.505, 0.076, 0.945, 1.075, 2.1], [0.512, 0.05, 0.965, 1.05, 2]], by(D, 9, 7, 4), na, 'paint', null);
    var L = place(0, 1.01, 0.512, -PI / 2, 0, 0), r = 0.058; B.turn([[0.001, r * 0.30], [r * 0.2, r * 0.29], [r * 0.62, r * 0.22], [r * 0.93, r * 0.09]], by(D, 18, 12, 7), 'trim', ['bulb', 'lens', 'bowl'], L); B.turn([[r * 0.9, r * 0.02], [r * 0.97, r * 0.18], [r * 1.12, r * 0.18], [r * 1.24, 0], [r * 1.24, -r * 0.5]], by(D, 18, 12, 7), 'trim', 'chrome', L);
    H.tube([[0.06, 1.015, 0.345], [0.20, 1.025, 0.315], [0.31, 1.030, 0.275]], 0.013, 6, 'trim', 'chrome'); H.tube([[0.215, 1.026, 0.311], [0.345, 1.031, 0.264]], 0.0195, 8, 'trim', 'rubber'); H.turn([[0, 0.012], [0.016, 0.009], [0.021, 0], [0.019, -0.004]], 8, 'trim', 'rubber', place(0.345, 1.031, 0.264, 0.35, 0, 0));
    if (D) { H.tube([[0.10, 1.01, 0.385], [0.20, 1.00, 0.378], [0.32, 1.005, 0.335]], 0.0055, 5, 'trim', 'chrome'); H.tube([[0.15, 1.03, 0.33], [0.19, 1.13, 0.33], [0.235, 1.20, 0.315]], 0.0055, 5, 'trim', 'chrome'); H.turn([[0, 0.014], [0.036, 0.010], [0.050, 0.002], [0.048, -0.004], [0, -0.004]], 14, 'trim', ['chrome', 'chrome', 'chrome', 'steel'], place(0.245, 1.215, 0.312, -PI / 2, 0, 0)); B.turn([[0, 0.012], [0.045, 0.010], [0.052, 0.002]], 14, 'trim', ['dial', 'chrome'], place(0, 1.085, 0.34, 0, 0.0, PI / 2)); }
    // the saddle, the rack behind it, the tail lamp, a plate, the stand and the pipe
    loft(B, [[-0.80, 0.02, 0.765, 0.785, 2], [-0.765, 0.115, 0.748, 0.825, 2.6], [-0.58, 0.148, 0.742, 0.852, 3], [-0.40, 0.142, 0.742, 0.838, 3], [-0.21, 0.105, 0.742, 0.842, 2.8], [-0.125, 0.06, 0.748, 0.815, 2.4], [-0.105, 0.02, 0.76, 0.785, 2]], by(D, 12, 8, C.lo(5, 4)), C.lo(na, 5), 'trim', 'saddle');
    if (D) { B.sweep(ring(0, 0.744, -0.45, 1, 16).map(function (p) { return [p[0] * 0.150, p[1], -0.45 + (p[2] + 0.45) * 0.33]; }), ring(0, 0, 0, 1, 16).map(function (p) { return unit(p); }), [[-0.008, -0.004], [-0.006, 0.006], [0.006, 0.006], [0.008, -0.004]], 'trim', 'chrome', { closed: true });
      H.tube([[0.09, 0.70, -0.80], [0.09, 0.80, -0.92], [0.085, 0.805, -1.06], [0, 0.805, -1.085]], 0.0085, 6, 'trim', 'chrome'); [-0.93, -1.0].forEach(function (z) { B.tube([[-0.09, 0.804, z], [0.09, 0.804, z]], 0.006, 5, 'trim', 'chrome'); });
      U.plate(B, place(0, 0.455, -0.942, PI, 0.12, 0), 0.17, 0.11, 'SA 214'); H.tube([[0.05, 0.24, -0.05], [0.13, 0.12, -0.10], [0.15, 0.012, -0.13]], 0.011, 6, 'trim', 'iron'); B.turn([[0, 0.17], [0.026, 0.168], [0.040, 0.12], [0.042, -0.12], [0.018, -0.18], [0.018, -0.34]], 10, 'trim', ['shade', 'iron', 'steel', 'steel', 'steel'], place(-0.115, 0.185, -0.70, PI / 2, 0, 0)); }
    B.rbox(0.10, 0.055, 0.045, 0.016, 'tail', 'ruby', place(0, 0.585, -0.925, 0, 0, 0)); if (D) B.rbox(0.115, 0.070, 0.03, 0.012, 'trim', 'chrome', place(0, 0.585, -0.912, 0, 0, 0));
    H.mirror(); B.t = H.t.concat(B.t); return { bag: B, crease: 42, uv: function (p, q) { return q.k === 'paint' ? [0.25, 0.25] : styleUv(q); } };
  };
  C.REACH.scooter = [26, 0.4];

  // ------------------------------------------------------------------ the lemon van: a cab on one front wheel, an open bed behind it
  var VAN = { L: 1.36, W: 1.38, R: 0.25, wb: 0, wide: 0.16, arch: 0.3,
    out: [[0, -0.68, 0.62, 0, -0.01, 0.99, 5, 0, 0, 0.35, 5], [0.45, -0.68, 0.62, 0, -0.01, 0.99, 5, 0, 0, 0.35, 5], [0.62, -0.675, 0.62, 0.01, -0.01, 0.99, 5, 0.01, 0, 0.35, 5], [0.685, -0.62, 0.62, 0.01, 0, 0.99, 5, 0.02, 0, 0.35, 5], [0.69, -0.35, 0.62, 0.012, 0, 0.99, 5, 0.03, 0, 0.34, 4], [0.69, 0.1, 0.62, 0.012, 0, 0.99, 5, 0.03, 0, 0.34, 4],
      [0.685, 0.36, 0.61, 0.012, 0, 0.99, 5, 0.03, 0.01, 0.34, 4], [0.65, 0.56, 0.60, 0.014, 0.015, 0.985, 4, 0.03, 0.04, 0.35, 3], [0.52, 0.665, 0.59, 0.01, 0.03, 0.98, 4, 0.02, 0.08, 0.36, 3], [0.28, 0.70, 0.59, 0, 0.035, 0.98, 4, 0, 0.09, 0.36, 3], [0, 0.71, 0.59, 0, 0.035, 0.98, 4, 0, 0.09, 0.36, 3]],
    lid: [[-0.66, 0.99], [-0.3, 0.995], [0.3, 0.995], [0.66, 0.985]],
    cab: [[0, -0.655, 0, -0.60, 1.68], [0.42, -0.655, 0.38, -0.60, 1.68], [0.60, -0.65, 0.55, -0.595, 1.675], [0.665, -0.58, 0.605, -0.54, 1.675], [0.67, -0.30, 0.61, -0.28, 1.68], [0.67, 0.10, 0.61, 0.0, 1.68], [0.665, 0.36, 0.605, 0.18, 1.68], [0.63, 0.55, 0.57, 0.34, 1.675], [0.50, 0.635, 0.44, 0.42, 1.675], [0.25, 0.66, 0.22, 0.445, 1.675], [0, 0.665, 0, 0.45, 1.675]],
    crown: 0.05, fillet: 0.07, doors: [[-0.50, 0.40]], doorLow: 0.42, floor: 0.36, glass: [{ x0: 0.50, x1: 0 }, { z0: -0.47, z1: 0.35 }, { x0: 0.44, x1: 0, back: true }] };
  C.MAKE.van = function (D) {
    var out = C.body(VAN, D, function (S, H, B, sk, P) {
      var rim = sk.rim, i; H.group(); H.sheet([rim.map(function (p) { return [p[0] - 0.004, p[1] - 0.006, p[2]]; }), rim.map(function (p) { return [Math.max(0, p[0] - 0.03), 0.40, p[2]]; })], ['trim', 'plastic'], true); B.group(); B.quad([-0.64, 0.40, -0.6], [-0.64, 0.40, 0.6], [0.64, 0.40, 0.6], [0.64, 0.40, -0.6], 'trim', 'carpet');
      B.rbox(1.12, 0.14, 0.44, 0.04, 'trim', 'saddle', place(0, 0.70, -0.30, 0, -0.06, 0)); B.rbox(1.12, 0.46, 0.10, 0.04, 'trim', 'saddle', place(0, 0.98, -0.52, 0, -0.1, 0)); if (D) { B.tube(ring(0.30, 0.0, 0.0, 0.17, 18).map(function (p) { return [p[0], 1.02 + p[2] * 0.34, 0.20 - p[2] * 0.94 * 0.5]; }), 0.011, 6, 'trim', 'black', true); B.tube([[0.30, 1.02, 0.20], [0.30, 0.7, 0.42]], 0.02, 6, 'trim', 'black'); B.rbox(1.18, 0.05, 0.20, 0.02, 'trim', 'plastic', place(0, 0.955, 0.52, 0, 0, 0)); }
      // two round lamps, an intake with a bar, amber lamps, a bumper; wipers, handles, mirrors
      [0.42].forEach(function (x) { P.lamp(H, S, x, 0.78, 0.078, D, { out: 0.016 }); if (D) P.lamp(H, S, x, 0.60, 0.030, D, { st: 'amber', out: 0.012 }); }); P.panel(B, S, false, -0.24, 0.24, 0.50, 0.60, 0.03, 0.003, 'trim', 'shade', { ring: D ? 'chrome' : null, nx: D ? 8 : 3, ny: D ? 6 : 2 });
      B.rbox(1.22, 0.085, 0.07, 0.022, 'trim', 'steelgrey', place(0, 0.385, 0.70, 0, 0, 0)); if (D) { P.sideTrim(S, H, D, { y: 0.70, z0: -0.62, z1: 0.50, st: 'chrome', w: 0.010, handle: [-0.38, 0.86], mirror: [0.40, 1.10] }); P.wipers(S, B, D, [-0.12], 0.44); var q = S.end(0, 0.44); U.plate(B, place(0, 0.385, 0.742, 0, 0, 0), 0.24, 0.07, 'SA 3062'); }
    });
    var B = out.bag, i, k, n; B.move(0, function (p) { return [p[0], p[1], p[2] + 0.34]; });
    // the frame, a wooden floor, ribbed sides on posts, a tailgate
    B.rbox(0.62, 0.12, 2.5, 0.02, 'trim', 'iron', place(0, 0.42, -0.95, 0, 0, 0)); B.rbox(1.42, 0.055, 1.80, 0.012, 'trim', 'plank', place(0, 0.60, -1.27, 0, 0, 0)); [-1, 1].forEach(function (s) { B.rbox(0.030, 0.36, 1.80, 0.010, 'paint', null, place(s * 0.695, 0.805, -1.27, 0, 0, 0)); if (D) [0.70, 0.80, 0.90].forEach(function (y) { B.rbox(0.026, 0.040, 1.74, 0.012, 'paint', null, place(s * 0.712, y, -1.27, 0, 0, 0)); }); B.rbox(0.05, 0.03, 1.84, 0.010, 'trim', 'steel', place(s * 0.695, 0.995, -1.27, 0, 0, 0)); [-0.39, -1.27, -2.15].forEach(function (z) { B.rbox(0.045, 0.42, 0.05, 0.010, 'trim', 'iron', place(s * 0.715, 0.80, z, 0, 0, 0)); }); });
    [[-0.385, 0], [-2.155, 1]].forEach(function (e) { B.rbox(1.40, 0.36, 0.030, 0.010, 'paint', null, place(0, 0.805, e[0], 0, 0, 0)); B.rbox(1.44, 0.03, 0.045, 0.010, 'trim', 'steel', place(0, 0.995, e[0], 0, 0, 0)); if (D && e[1]) [0.72, 0.86].forEach(function (y) { B.rbox(1.30, 0.045, 0.024, 0.011, 'paint', null, place(0, y, e[0] - 0.014, 0, 0, 0)); }); });
    // wheels, mud flaps, lamps, plate
    [[0, 0.60], [0.60, -1.50], [-0.60, -1.50]].forEach(function (w) { var g = U.sideWheel('city', 0.25, 0.15, D ? 1 : 0), sd = w[0] < 0 ? -1 : 1; if (sd < 0) { g.mirror(); g.t = g.t.filter(function (q) { return q.m; }); } g.t.forEach(function (q) { B.t.push({ p: q.p.map(function (p) { return [p[0] + w[0], p[1] + 0.25, p[2] + w[1]]; }), k: q.k, s: q.s, g: q.g + (w[0] + 2) * 0.1, n: q.n }); }); });
    if (D) { [-0.60, 0.60].forEach(function (x) { B.rbox(0.20, 0.22, 0.012, 0.004, 'trim', 'rubber', place(x, 0.29, -1.86, 0, 0, 0)); B.sweep(steps(0.15, PI - 0.15, 8).map(function (a) { return [x, 0.25 + Math.sin(a) * 0.30, -1.50 + Math.cos(a) * 0.30]; }), steps(0.15, PI - 0.15, 8).map(function (a) { return [0, Math.sin(a), Math.cos(a)]; }), [[-0.10, 0], [-0.095, 0.012], [0.095, 0.012], [0.10, 0]], 'trim', 'iron'); }); U.plate(B, place(0, 0.50, -2.19, PI, 0, 0), 0.26, 0.10, 'SA 3062'); }
    [-0.55, 0.55].forEach(function (x) { B.rbox(0.13, 0.075, 0.035, 0.012, 'tail', 'ruby', place(x, 0.50, -2.18, 0, 0, 0)); });
    // crates of slats, heaped with fruit; one stands on another
    [[-0.33, -0.69, 0, 'lemon', 0.03], [0.33, -0.70, 0, 'tomato', -0.04], [-0.33, -1.17, 0, 'orange', 0.02], [0.33, -1.18, 0, 'lemon', -0.02], [-0.32, -1.66, 0, 'tomato', 0.05], [0.33, -1.68, 0, 'lemon', 0.02], [-0.32, -0.71, 1, 'lemon', -0.07]].forEach(function (c, ci) {
      var y0 = 0.63 + c[2] * 0.27, at = function (x, y, z, a) { var s = Math.sin(c[4]), q = Math.cos(c[4]); return place(c[0] + x * q + z * s, y0 + y, c[1] - x * s + z * q, c[4] + (a || 0), 0, 0); };
      B.rbox(0.55, 0.02, 0.41, 0.004, 'trim', 'oak', at(0, 0.012, 0)); (D ? [0.055, 0.135, 0.215] : [0.13]).forEach(function (y) { var h = D ? 0.058 : 0.23; [-1, 1].forEach(function (s) { B.rbox(0.56, h, 0.012, 0.003, 'trim', 'oak', at(0, y, s * 0.208)); B.rbox(0.012, h, 0.41, 0.003, 'trim', 'oak', at(s * 0.278, y, 0)); }); }); B.rbox(0.53, 0.16, 0.39, 0.03, 'trim', c[3], at(0, 0.125, 0));
      if (D) for (n = 0; n < (D > 1 ? 18 : 10); n++) { var h1 = RP.M.hash2(ci * 3 + 1, n), h2 = RP.M.hash2(n + 7, ci * 5), m = D > 1 ? 6 : 5, gx = ((n % m) / (m - 1) - 0.5) * 0.44 + (h1 - 0.5) * 0.04, gz = (Math.floor(n / m) - 1) * 0.125 + (h2 - 0.5) * 0.04, p = at(gx, 0.232 + h1 * 0.035, gz)([0, 0, 0]); ball(B, p[0], p[1], p[2], 0.052 + h2 * 0.012, 'trim', D > 1 && n % 9 === 4 ? 'leaf' : c[3], D > 1 ? 8 : 6); }
    });
    return { bag: B, uv: function (p, q) { return q.k === 'paint' && p[2] < -0.36 ? [0.25, 0.25] : out.uv([p[0], p[1], p[2] - 0.34], q); } };
  };
  C.REACH.van = [44, 1];

  // ------------------------------------------------------------------ the coach
  var COACH = { L: 10.5, W: 2.5, R: 0.48, wb: 5.5, wide: 0.27, arch: 0.60, flare: 0.012, top: 'cream',
    out: [[0, -5.25, 0.95, 0, -0.05, 1.52, 5, 0, -0.10, 0.46, 3], [0.62, -5.24, 0.95, 0, -0.05, 1.52, 5, 0, -0.10, 0.46, 3], [1.02, -5.14, 0.95, 0.02, -0.05, 1.52, 5, 0.03, -0.08, 0.45, 3], [1.20, -4.86, 0.95, 0.025, -0.02, 1.52, 5, 0.05, -0.04, 0.43, 3], [1.245, -4.3, 0.95, 0.03, 0, 1.52, 5, 0.07, 0, 0.41, 3], [1.25, -2.75, 0.95, 0.03, 0, 1.52, 5, 0.08, 0, 0.40, 3], [1.25, 0, 0.95, 0.03, 0, 1.52, 5, 0.08, 0, 0.40, 3], [1.25, 2.75, 0.95, 0.03, 0, 1.52, 5, 0.08, 0, 0.40, 3],
      [1.245, 4.2, 0.95, 0.03, 0, 1.52, 5, 0.07, 0, 0.41, 3], [1.20, 4.80, 0.95, 0.03, 0.02, 1.52, 5, 0.05, 0.05, 0.43, 3], [1.00, 5.13, 0.94, 0.02, 0.05, 1.52, 4.5, 0.03, 0.12, 0.45, 3], [0.60, 5.24, 0.93, 0, 0.06, 1.52, 4.5, 0, 0.14, 0.46, 3], [0, 5.25, 0.93, 0, 0.06, 1.52, 4.5, 0, 0.14, 0.46, 3]],
    lid: [[-5.15, 1.52], [-4, 1.525], [4, 1.525], [5.15, 1.52]],
    cab: [[0, -5.17, 0, -4.98, 2.98], [0.60, -5.16, 0.56, -4.97, 2.98], [0.98, -5.07, 0.88, -4.90, 2.97], [1.165, -4.80, 1.04, -4.68, 2.965], [1.205, -4.3, 1.075, -4.25, 2.975], [1.21, -2.5, 1.08, -2.5, 2.985], [1.21, 0, 1.08, 0, 2.99], [1.21, 2.5, 1.08, 2.45, 2.985], [1.205, 4.15, 1.075, 4.0, 2.975], [1.165, 4.74, 1.04, 4.48, 2.965], [0.98, 5.05, 0.87, 4.76, 2.97], [0.58, 5.15, 0.52, 4.85, 2.98], [0, 5.165, 0, 4.86, 2.98]],
    crown: 0.09, fillet: 0.17, doors: [[3.62, 4.42]], doorLow: 0.50, floor: 0.45, glass: [{ x0: 0.94, x1: 0 }, { z0: 3.62, z1: 4.40 }, { z0: 2.32, z1: 3.50 }, { z0: 1.02, z1: 2.20 }, { z0: -0.28, z1: 0.90 }, { z0: -1.58, z1: -0.40 }, { z0: -2.88, z1: -1.70 }, { z0: -4.18, z1: -3.00 }, { x0: 0.90, x1: 0, back: true }] };
  C.MAKE.coach = function (D) {
    var out = C.body(COACH, D, function (S, H, B, sk, P) {
      var i, k, rim = sk.rim; H.group(); H.sheet([rim.map(function (p) { return [p[0] - 0.004, p[1] - 0.006, p[2]]; }), rim.map(function (p) { return [Math.max(0, p[0] - 0.04), 0.98, p[2]]; })], ['trim', 'plastic'], true); B.group(); B.quad([-1.18, 0.98, -5.1], [-1.18, 0.98, 5.0], [1.18, 0.98, 5.0], [1.18, 0.98, -5.1], 'trim', 'carpet');
      if (D) { for (i = 0; i < 9; i++) [-0.90, -0.42, 0.42, 0.90].forEach(function (x) { var z = 2.9 - i * 0.86; B.rbox(0.44, 0.14, 0.44, 0.04, 'seat', null, place(x, 1.40, z + 0.20, 0, -0.06, 0)); B.rbox(0.44, 0.78, 0.11, 0.045, 'seat', null, place(x, 1.72, z - 0.07, 0, -0.16, 0)); if (D > 1) B.rbox(0.30, 0.17, 0.125, 0.03, 'trim', 'leather', place(x, 1.98, z - 0.115, 0, -0.16, 0)); });
        B.rbox(0.46, 0.60, 0.11, 0.04, 'seat', null, place(0.62, 1.60, 3.72, 0, -0.12, 0)); B.tube(ring(0.62, 0, 0, 0.23, 20).map(function (p) { return [p[0], 1.70 + p[2] * 0.42, 4.42 - p[2] * 0.9]; }), 0.013, 6, 'trim', 'black', true); B.rbox(2.05, 0.10, 0.36, 0.04, 'trim', 'plastic', place(0, 1.56, 4.74, 0, 0.1, 0)); }
      // the nose: four lamps, a wide grille under a name board, bumpers; the belt line
      P.lamp(H, S, 0.94, 0.86, 0.095, D, { out: 0.018 }); P.lamp(H, S, 0.68, 0.86, 0.095, D, { out: 0.014 }); if (D) P.lamp(H, S, 1.02, 1.10, 0.040, D, { st: 'amber', out: 0.012 }); P.panel(B, S, false, -0.50, 0.50, 0.74, 0.98, 0.05, 0.004, 'trim', 'black', { ring: D ? 'chrome' : null, nx: D ? 12 : 4, ny: D ? 6 : 2 });
      if (D) for (i = 0; i < 4; i++) { var y = 0.785 + i * 0.05, PP = [], NN = []; for (k = 0; k <= 6; k++) { var q = S.end(lerp(0.46, -0.46, k / 6), y); PP.push(add(q.p, q.n, 0.008)); NN.push(q.n); } B.sweep(PP, NN, [[-0.008, -0.005], [-0.005, 0.006], [0.005, 0.006], [0.008, -0.005]], 'trim', 'chrome'); }
      P.bumpers(S, H, B, D, 0.52, 0.54, 4.55, -4.6, 0.06); if (D) { P.sideTrim(S, H, D, { y: 1.40, z0: -5.0, z1: 4.95, st: 'chrome', w: 0.016 }); P.sideTrim(S, H, D, { y: 1.18, z0: -5.0, z1: 4.95, st: 'cream', w: 0.050 }); P.wipers(S, B, D, [0.18, -0.86], 0.70); }
      P.panel(H, S, true, 0.86, 1.06, 0.74, 1.02, 0.03, 0.012, 'tail', 'ruby', { nx: D ? 5 : 2, ny: D ? 5 : 2 }); if (D) { var e = S.end(0, 0.78, true); U.plate(B, place(0, 0.80, e.p[2] - 0.015, PI, 0, 0), 0.40, 0.14, 'SA 11830'); e = S.end(0, 0.52); U.plate(B, place(0, 0.53, e.p[2] + 0.085, 0, 0, 0), 0.38, 0.09, 'SA 11830'); }
      // the board over the screen, mirrors on arms, a rack on the roof with the passengers' bags
      B.rbox(1.10, 0.20, 0.10, 0.02, 'trim', 'ink', place(0, 3.02, 4.62, 0, -0.12, 0)); if (D) { var bp = place(0, 3.02, 4.62, 0, -0.12, 0); B.text('BELVEDERE', function (p) { return bp([p[0], p[1], 0.0515]); }, 0.105, 0.115, 0.016, 'trim', 'white'); [-1, 1].forEach(function (s) { B.tube([[s * 1.10, 2.72, 4.55], [s * 1.30, 2.70, 4.86], [s * 1.34, 2.50, 4.90]], 0.012, 6, 'trim', 'chrome'); B.rbox(0.15, 0.30, 0.05, 0.024, 'trim', 'chrome', place(s * 1.34, 2.36, 4.90, s * 0.2, 0, 0)); }); }
      [-0.80, 0.80].forEach(function (x) { B.tube([[x, 3.06, -3.9], [x, 3.20, -3.85], [x, 3.20, 1.15], [x, 3.06, 1.2]], 0.016, D ? 6 : 4, 'trim', 'chrome'); }); if (D) for (i = 0; i < 8; i++) B.tube([[-0.80, 3.10, -3.6 + i * 0.64], [0.80, 3.10, -3.6 + i * 0.64]], 0.011, 5, 'trim', 'chrome');
      [[-0.36, -3.1, 0.62, 0.26, 0.44, 'case1', 0.1], [0.34, -3.2, 0.58, 0.20, 0.42, 'case2', -0.06], [-0.30, -2.35, 0.70, 0.22, 0.46, 'saddle', 0.03], [0.38, -2.45, 0.50, 0.34, 0.50, 'case1', 0.2], [-0.2, -1.5, 0.66, 0.24, 0.44, 'case2', -0.12], [0.42, -1.6, 0.54, 0.18, 0.40, 'case1', 0.0], [0.1, -0.7, 0.60, 0.26, 0.46, 'saddle', 0.3]].forEach(function (b) { B.rbox(b[2], b[3], b[4], 0.03, 'trim', b[5], place(b[0], 3.115 + b[3] / 2, b[1], b[6], 0, 0)); if (D > 1) [-0.18, 0.18].forEach(function (o) { B.rbox(0.035, b[3] + 0.012, b[4] + 0.012, 0.006, 'trim', 'oak', place(b[0] + o * Math.cos(b[6]), 3.115 + b[3] / 2, b[1] - o * Math.sin(b[6]), b[6], 0, 0)); }); });
      // wheels
      [[1, S.wz[0]], [-1, S.wz[0]], [1, S.wz[1]], [-1, S.wz[1]]].forEach(function (w) { var g = U.sideWheel('city', 0.48, 0.27, D ? 1 : 0); if (w[0] < 0) { g.mirror(); g.t = g.t.filter(function (q) { return q.m; }); } g.t.forEach(function (q) { B.t.push({ p: q.p.map(function (p) { return [p[0] + w[0] * 1.09, p[1] + 0.48, p[2] + w[1]]; }), k: q.k, s: q.s, g: q.g + (w[0] + 2 + (w[1] > 0 ? 0.5 : 0)) * 0.1, n: q.n }); }); });
    });
    return out;
  };
  C.REACH.coach = [60, 1];

  // ------------------------------------------------------------------ the bus shelter: open to +z, 3.6 m wide
  C.MAKE.shelter = function (D) {
    var B = new Bag(), w = 1.8, i;
    // a thin roof, higher at the front, with a deep rounded edge; steel posts; a glazed back in frames
    var R = [[-0.78, 2.26], [-0.80, 2.30], [-0.78, 2.345], [0.80, 2.475], [0.87, 2.45], [0.87, 2.33], [0.81, 2.31], [0.78, 2.40], [-0.78, 2.26]]; B.group(); B.sheet([-w - 0.12, w + 0.12].map(function (x) { return R.map(function (p) { return [x, p[1], p[0]]; }); }), ['paint'], false);
    [-w - 0.12, w + 0.12].forEach(function (x, e) { B.group(); for (i = 1; i < R.length - 2; i++) { var a = [x, R[0][1], R[0][0]], b = [x, R[i][1], R[i][0]], c = [x, R[i + 1][1], R[i + 1][0]]; if (e) B.tri(a, c, b, 'paint'); else B.tri(a, b, c, 'paint'); } });
    [[-w, -0.68, 2.28], [0, -0.68, 2.28], [w, -0.68, 2.28], [-w, 0.52, 2.38], [w, 0.52, 2.38]].forEach(function (p) { B.rbox(0.06, p[2], 0.06, 0.014, 'trim', 'steelgrey', place(p[0], p[2] / 2, p[1], 0, 0, 0)); if (D) B.rbox(0.15, 0.02, 0.15, 0.004, 'trim', 'steelgrey', place(p[0], 0.01, p[1], 0, 0, 0)); });
    [0.34, 2.12].forEach(function (y) { B.rbox(2 * w, 0.045, 0.045, 0.010, 'trim', 'steelgrey', place(0, y, -0.68, 0, 0, 0)); [-w, w].forEach(function (x) { B.rbox(0.045, 0.045, 1.2, 0.010, 'trim', 'steelgrey', place(x, y, -0.08, 0, 0, 0)); }); });
    B.group(); [[-w, 0], [0, w]].forEach(function (p) { B.quad([p[0] + 0.03, 0.36, -0.68], [p[0] + 0.03, 2.10, -0.68], [p[1] - 0.03, 2.10, -0.68], [p[1] - 0.03, 0.36, -0.68], 'glass'); }); [-w, w].forEach(function (x) { B.group(); B.quad([x, 0.36, -0.65], [x, 2.10, -0.65], [x, 2.10, 0.49], [x, 0.36, 0.49], 'glass'); });
    // a timetable in a frame, and the stop's sign on a pole of its own
    if (D) { B.rbox(0.50, 0.70, 0.03, 0.008, 'trim', 'steelgrey', place(-0.9, 1.45, -0.645, 0, 0, 0)); B.rbox(0.44, 0.64, 0.01, 0.002, 'trim', 'plate', place(-0.9, 1.45, -0.627, 0, 0, 0)); B.rbox(0.44, 0.10, 0.004, 0.001, 'trim', 'blue', place(-0.9, 1.72, -0.621, 0, 0, 0)); B.group(); for (i = 0; i < 9; i++) [-0.13, 0.02, 0.13].forEach(function (x, j) { var l = -0.9 + x - 0.05, y = 1.62 - i * 0.052, q = 0.045 + 0.03 * RP.M.hash2(i, j); B.quad([l, y, -0.6205], [l + q, y, -0.6205], [l + q, y + 0.014, -0.6205], [l, y + 0.014, -0.6205], 'trim', 'ink'); }); }
    B.tube([[2.45, 0, 0.75], [2.45, 2.62, 0.75]], 0.030, D ? 8 : 5, 'trim', 'steelgrey'); [2.17, 2.55].forEach(function (y) { B.rbox(0.10, 0.03, 0.03, 0.006, 'trim', 'steelgrey', place(2.50, y, 0.75, 0, 0, 0)); }); B.rbox(0.52, 0.52, 0.03, 0.012, 'trim', 'blue', place(2.80, 2.36, 0.75, 0, 0, 0)); [1, -1].forEach(function (s) { var at = place(2.80, 2.36, 0.75, s > 0 ? 0 : PI, 0, 0); B.rbox(0.44, 0.13, 0.006, 0.002, 'trim', 'plate', function (p) { return at([p[0], p[1] - 0.14, p[2] + 0.017]); }); if (D) { B.text('FERMATA', function (p) { return at([p[0], p[1] - 0.14, 0.0215]); }, 0.058, 0.082, 0.011, 'trim', 'ink'); B.text('BUS', function (p) { return at([p[0], p[1] + 0.06, 0.0165]); }, 0.135, 0.17, 0.024, 'trim', 'white'); } });
    if (D) B.turn([[0, 0.05], [0.10, 0.045], [0.16, 0.0]], 12, 'trim', 'steelgrey', place(2.45, 0, 0.75, 0, 0, PI / 2));
    return { bag: B, crease: 30, uv: function (p, q) { return q.k === 'paint' ? [0.25, 0.25] : styleUv(q); } };
  };
  C.REACH.shelter = [44, 1];

  // ------------------------------------------------------------------ a heap of nets with its floats
  C.MAKE.nets = function (D) {
    var B = new Bag(), nr = by(D, 16, 9, 4), na = by(D, 56, 26, 9), R = [], i, k;
    // folds: long soft ridges that wander round the heap, one laid over the next
    var fold = function (x, z) { var a = Math.atan2(z, x), r = Math.hypot(x, z), w = a * 2 + 7 * r + 1.1 * Math.sin(a * 3 + r * 4); return 0.050 * Math.pow(0.5 + 0.5 * Math.sin(w * 3), 1.6) + 0.034 * Math.pow(0.5 + 0.5 * Math.sin(w * 7.3 + 2 * Math.sin(z * 9)), 2) + 0.030 * Math.sin(x * 13 + 2 * Math.sin(z * 11)); };
    var h = function (x, z) { var r = Math.hypot(x / 0.86, z / 0.62), d = clamp(1 - r * r, 0, 1); return 0.34 * Math.pow(d, 0.62) * (1 + 0.22 * Math.sin(x * 4 + 1) * Math.cos(z * 5)) + fold(x, z) * Math.min(1, d * 4); };
    for (i = 0; i <= nr; i++) { var row = [], q = Math.pow(i / nr, 0.8); for (k = 0; k <= na; k++) { var a = (k === na ? 0 : k / na) * 2 * PI, w = 1 + 0.10 * Math.sin(a * 3 + 1) + 0.06 * Math.sin(a * 7) + 0.04 * Math.sin(a * 13 + 2), x = Math.cos(a) * 0.86 * q, z = Math.sin(a) * 0.62 * q; row.push([x * w, i === nr ? -0.02 : h(x, z), z * w]); } R.push(row); }
    B.group(); B.sheet(R, ['net', 'net']);
    // the cork line wandering over it, and a coil of rope beside
    if (D) { var P = [], n = 34; for (i = 0; i <= n; i++) { var u = i / n, a2 = u * 8.2 + 0.7 * Math.sin(u * 17), r2 = 0.30 + 0.50 * Math.pow(Math.abs(Math.sin(u * 4.1 + 0.6)), 1.4), px = Math.cos(a2) * 0.86 * r2, pz = Math.sin(a2) * 0.62 * r2; P.push([px, h(px, pz) + 0.020, pz]); } B.tube(P, 0.007, 4, 'trim', 'rope'); for (i = 1; i < n; i += D > 1 ? 1 : 2) { var d = unit(sub(P[i + 1], P[i - 1])); B.turn([[0, 0.030], [0.020, 0.024], [0.024, 0], [0.020, -0.024], [0, -0.030]], D > 1 ? 7 : 5, 'trim', i % 6 ? 'cork' : 'white', place(P[i][0], P[i][1] + 0.012, P[i][2], Math.atan2(-d[2], d[0]), 0, 0)); } }
    if (D) for (i = 0; i < 5; i++) B.tube(ring(0.74 + i % 2 * 0.012, 0.018 + i * 0.026, 0.50, 0.185 - i % 3 * 0.012, D > 1 ? 18 : 11), 0.0145, 5, 'trim', 'rope', true);
    return { bag: B, crease: 80, uv: function (p, q) { if (q.k !== 'net') return styleUv(q); var a = Math.atan2(p[2] / 0.62, p[0] / 0.86), r = Math.hypot(p[0] / 0.86, p[2] / 0.62), a0 = Math.atan2(q.p[0][2] + q.p[1][2] + q.p[2][2], (q.p[0][0] + q.p[1][0] + q.p[2][0]) * 0.72); a += Math.round((a0 - a) / (2 * PI)) * 2 * PI; return [a * 0.60, r * 0.55 - p[1] * 0.9]; } };
  };
  C.REACH.nets = [24, 0.3];
})();
