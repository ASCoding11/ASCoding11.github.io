/*
 * More of Downtown and SoHo made by hand: Richard Morris Hunt's iron store at 478-482 Broadway (the SoHo report, LP-0768: nine bays in threes, Ionic orders three storeys
 * high, a curved screen under the fourth floor's lintel, a hollow ribbed frieze under a thin cornice), and the footbridge over Harrison Street.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, V = RP.Villages, S = L.style, P0 = { plain: true }, PU = { plain: true, under: true };

  // ------------------------------------------------------------------ 478-482 Broadway (1874)
  var H = 25.5, G = 5.2, F2 = 4.2, Y4 = G + 3 * F2, FR = 22, OUT = [899.3, 4119.8, 929.7, 4121.5, 929.0, 4135.5, 960.5, 4137.2, 960.1, 4145.1, 898.1, 4141.7];
  S('huntW', { bay: 2.4, w: 2.06, h: 3.35, sill: 0.4, dep: 0.5, fr: 0.05, e: 0.6 }, 'icreamW');
  var FR1 = { n: 9 }, FR2 = { n: 3 };
  (function () { var P = L.wound(OUT); [[FR1, 890, 4131], [FR2, 970, 4141]].forEach(function (q) { var e = V.side(P, V.facing(P, q[1], q[2])); q[0].a = e[0]; q[0].b = e[1]; }); })();
  V.GRAND = (V.GRAND || []).concat([FR1, FR2].map(function (f) { return { a: f.a, b: f.b, H: H, g: G, n: f.n, c: 'cream', e: 0.6, d: 0 }; }));
  // the frieze: hollow, out from the wall by z at height t (0 to 1)
  function hollow(t) { return 0.16 + 0.74 * t * t; }
  function hunt(k, f, near) {
    var P = 'icreamP', e = 0.6, len = V.front(k, f.a, f.b), n = f.n, bw = (len - 2 * e) / n, X = function (i) { return e + i * bw; }, i, j, x, y, q, prof = [];
    if (!near) {
      k.wall(len, 0, 0, 0, 0, G, 'icreamG', { n: n, e: e, fl: 1, t: 0.7 }); k.wall(len, 0, 0, 0, G, Y4, 'huntW', { n: n, e: e, fl: 3 }); k.wall(len, 0, 0, 0, Y4, FR, 'huntW', { n: n, e: e, fl: 1 }); k.wall(len, 0, 0, 0, FR, H, P);
      for (i = 0; i <= 4; i++) prof.push([hollow(i / 4), i / 4 * 2.5]); V.run(k, 0, len, FR, prof.concat([[1.12, 2.55], [1.16, 2.85], [0, 2.9]]), P); V.run(k, 0, len, G - 0.34, [[0, 0], [0.34, 0.14], [0.34, 0.42], [0, 0.46]], P); V.run(k, 0, len, Y4 - 0.3, [[0, 0], [0.5, 0.16], [0.5, 0.42], [0, 0.46]], P); return;
    }
    for (i = 0; i <= n; i++) {
      x = Math.max(0.36, Math.min(len - 0.36, X(i))); var big = i % 3 === 0;
      if (big) {   // piers with cut lines at the street, the tall order, its scrolls, and a pier of its own on the top floor
        V.slab(k, x - 0.34, x + 0.34, 0, G - 0.4, 0.3, P, { top: false }); for (q = -1; q < 2; q++) V.slab(k, x + q * 0.17 - 0.03, x + q * 0.17 + 0.03, 0.9, G - 1.1, 0.325, 'vIron', { top: false, noEnds: true }); V.slab(k, x - 0.4, x + 0.4, 0, 0.7, 0.36, P);
        V.slab(k, x - 0.36, x + 0.36, G + 0.12, G + 0.95, 0.42, P); V.half(k, x, 0.3, G + 0.95, Y4 - 0.75, P, { cap: 0.2, foot: 0.34, n: 7 }); V.slab(k, x - 0.42, x + 0.42, Y4 - 0.76, Y4 - 0.3, 0.44, P, { under: true }); [-1, 1].forEach(function (s) { V.loop(k, x + s * 0.34, Y4 - 0.92, 0.05, 0.13, 0.42, P, 8); });
        V.slab(k, x - 0.3, x + 0.3, Y4 + 0.14, FR, 0.26, P, { top: false }); V.slab(k, x - 0.36, x + 0.36, FR - 0.5, FR - 0.24, 0.36, P, { under: true });
      } else {
        V.half(k, x, 0.13, 0.12, G - 0.5, P, { cap: 0.4, foot: 0.3 }); for (j = 0; j < 3; j++) V.half(k, x, 0.1, G + j * F2 + (j ? 0.32 : 0.12), G + (j + 1) * F2 - 0.4, P, { cap: 0.34, foot: 0.22 });
      }
      for (q = 0; q < 2 && i < n; q++) V.half(k, X(i + (q ? 0.5 : 0)) || x, 0.08, Y4 + 0.2, FR - 0.3, P, { cap: 0.3, foot: 0.2 });
    }
    V.slab(k, 0, len, G - 0.5, G - 0.34, 0.3, P, { under: true }); for (j = 1; j < 3; j++) V.slab(k, 0.4, len - 0.4, G + j * F2 - 0.4, G + j * F2 + 0.32, 0.16, P, { under: true });
    // the screen: a flat curve from order to order under the fourth floor's lintel, bars standing on it
    for (i = 0; i < n; i += 3) {
      var a = X(i) + 0.3, b = X(i + 3) - 0.3, N = 14, at = function (t) { return Y4 - 0.75 - 1.5 * Math.pow(Math.abs(2 * t - 1), 2.2); };
      for (j = 0; j < N; j++) { var t0 = j / N, t1 = (j + 1) / N, x0 = a + (b - a) * t0, x1 = a + (b - a) * t1; k.quad([x0, at(t0) - 0.2, 0.24], [x1, at(t1) - 0.2, 0.24], [x1, at(t1), 0.24], [x0, at(t0), 0.24], P, { n: [0, 0, 1], plain: true }); if (j && Y4 - 0.4 - at(t0) > 0.36) V.slab(k, x0 - 0.035, x0 + 0.035, at(t0), Y4 - 0.4, 0.22, P, { top: false }); }
      V.slab(k, a, b, Y4 - 0.42, Y4 - 0.3, 0.26, P, { under: true });
    }
    for (i = 0; i < n * 2; i++) { x = X(i / 2 + 0.25); V.loop(k, x, FR - 0.62, 0.2, 0.09, 0.1, P, 8); V.slab(k, x - bw / 4, x + bw / 4, FR - 0.32, FR - 0.24, 0.12, P, { under: true }); }
    // ribs up the hollow, a slender bracket over every bay
    q = Math.round(len / 0.42); for (i = 0; i <= q; i++) { x = 0.08 + (len - 0.16) * i / q; for (j = 0; j < 3; j++) { var u = j / 3, v = (j + 1) / 3; k.quad([x - 0.05, FR + 0.1 + u * 2.3, hollow(u) + 0.06], [x + 0.05, FR + 0.1 + u * 2.3, hollow(u) + 0.06], [x + 0.05, FR + 0.1 + v * 2.3, hollow(v) + 0.06], [x - 0.05, FR + 0.1 + v * 2.3, hollow(v) + 0.06], P, P0); } }
    for (i = 0; i <= n; i++) { x = Math.max(0.12, Math.min(len - 0.12, X(i))); y = i % 3 ? 0.07 : 0.13; k.tube([[x, FR - 0.1, 0.3], [x, FR + 1.1, 0.42], [x, FR + 2.0, 0.72], [x, FR + 2.55, 1.08]], y, 5, P); }
  }
  L.add('hunt478', { local: true, x: 912, z: 4131, near: 130, cut: [[926.8, 4135.2, 1.5]],
    shell: function (k) { var P = L.wound(OUT); V.body(k, P, H - 0.3, { fronts: [V.facing(P, 890, 4131), V.facing(P, 970, 4141)], par: 0.4, s: 'vRear', top: [[927.0, 4139.6, 9.8, 7.4, 3.1, -0.057]] }); hunt(k, FR1, false); hunt(k, FR2, false); k.at(); },
    detail: [function (k) { hunt(k, FR1, true); k.at(); }, function (k) { hunt(k, FR2, true); k.at(); }] });

  // ------------------------------------------------------------------ the footbridge of Independence Plaza over Harrison Street: a deck of concrete and brick on four pairs of posts, cars and people go under it
  S('mBrgC', { kind: 0, tex: 'concrete', wall: '#8f8a80', rough: 0.95, grit: 0.8 }); S('mBrgB', { kind: 0, tex: 'brick', wall: '#7d5a48', rough: 0.95, bw: 0.22, grit: 0.7 });
  S('mBrgH', { leaf: 1, kind: 0, tex: 'stucco', wall: '#3c4d2a', rough: 1, grit: 1 });
  L.add('harrisonBridge', { local: true, x: 189.4, z: 4842.9, near: 90, high: 7, cut: [[189.4, 4842.9, 1.5]], shell: function (k) {
    var yaw = 0.3395, w = 9.5, d = 30.3, u = 4.95, t = 5.85; k.at(189.4, 4842.9, yaw); k.box(0, 0, w, d, u, t, 'mBrgC', PU); k.solid2(0, 0, w / 2, d / 2, u, t);
    [-1, 1].forEach(function (s) { k.box(s * (w / 2 - 0.15), 0, 0.3, d, t, t + 1.15, 'mBrgB', P0); k.box(s * (w / 2 - 0.15), 0, 0.44, d, t + 1.15, t + 1.3, 'mBrgC', PU); k.solid2(s * (w / 2 - 0.15), 0, 0.15, d / 2, t, t + 1.3);
      [-10.6, -14.2, 10.6, 14.2].forEach(function (z) { k.box(s * 3.4, z, 0.75, 0.75, 0, u - 0.5, 'mBrgC', P0); k.solid2(s * 3.4, z, 0.38, 0.38, 0, u); }); });
    [-10.6, -14.2, 10.6, 14.2].forEach(function (z) { k.box(0, z, w - 0.6, 0.8, u - 0.5, u, 'mBrgC', PU); }); k.at();
  }, detail: function (k) {
    k.at(189.4, 4842.9, 0.3395); [-7.4, 0, 7.4].forEach(function (z) { [-2.6, 2.6].forEach(function (x) { k.box(x, z, 0.3, 1.3, 4.86, 4.95, 'mLampW', PU); }); }); [-1, 1].forEach(function (s) { k.box(s * 4.78, 0, 0.06, 30.3, 5.05, 5.12, 'mBrgB', PU); }); [-9, -3, 3, 9].forEach(function (z) { k.box(0, z, 2.6, 1.2, 5.85, 6.5, 'mBrgC', P0); k.box(0, z, 2.3, 0.9, 6.5, 6.95, 'mBrgH', P0); }); k.at();
  } });
})();
