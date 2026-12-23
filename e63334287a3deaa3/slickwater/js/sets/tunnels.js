/*
 * The mouths of the four road tunnels, all shut (RP.Shut goes on here): where their streets end in the map's flat ground stands a portal of our own
 * drawing, a stone wall with arches, a tiled throat and a roller gate, and City Patrol's boards before it.
 *   sets 'holland' (its exit at Laight Street), 'lincoln' (west of 10th Avenue), 'midtown' (Queens-Midtown, east of 2nd Avenue), 'battery': +z leads into the tunnel
 * The real portals lie in cuts some metres down; the land here is flat, so ours stand on it.
 */
(function () {
  'use strict';
  var Y = RP.Yard, S = RP.Shape, mk = Y.make, box = mk.box, sc = mk.sc, PI = Math.PI, IN = 5, GATE = 3.4;
  var TILE = Y.rgb('#cfcaba'), RED = [1, 0.06, 0.04], SOOT = [0.02, 0.02, 0.02];
  //        x, z, yaw of the road's end; at: the wall from there; mid, w: its middle and width; d: how deep it stands; n arches a wide, h high; stone
  var ALL = {
    holland: { x: 374.9, z: 4389.6, yaw: 2.411, at: 3, mid: -1, w: 11, d: 8, n: 1, a: 7.2, h: 5.0, H: 8.2, c: '#b9ae98', name: 'HOLLAND TUNNEL', wing: 0 },
    lincoln: { x: -1060, z: 464.5, yaw: -1.335, at: 2.4, mid: 0.5, w: 15, d: 9, n: 2, a: 6.0, h: 4.9, H: 8.0, c: '#c0b79f', name: 'LINCOLN TUNNEL', wing: 9 },
    midtown: { x: 1569.9, z: 686.9, yaw: 1.544, at: 7, mid: -4, w: 20, d: 14, n: 2, a: 7.4, h: 5.0, H: 7.8, c: '#a9a69c', name: 'QUEENS MIDTOWN TUNNEL', wing: 10 },
    battery: { x: 622, z: 6250.6, yaw: 0.505, at: 7, mid: 1, w: 20, d: 14, n: 2, a: 7.4, h: 5.0, H: 8.2, c: '#b3a88f', name: 'BATTERY TUNNEL', wing: 10 }
  };
  // a flat piece facing out, its stone in true size
  function q(g, a, b, c, d, col, u, v, lay) { S.panel(g, a, b, c, d, col, 'stone', lay == null ? mk.scan('concrete') : lay, [0, 0, u / 2.7, v / 2.7]); }
  function mouth(o, fine) {
    return function (g) {
      var C = Y.rgb(o.c), W = o.w / 2, H = o.H, sp = o.w / o.n, cs = [], i, k, N = fine ? 14 : 7, spring = o.h - o.a * 0.28, rise = o.a * 0.28; for (i = 0; i < o.n; i++) cs.push(-W + (i + 0.5) * sp);
      var top = function (u) { return spring + rise * Math.sqrt(Math.max(0, 1 - u * u)); }, D = -o.d;
      // the front: piers, and over each arch
      var x = -W; cs.forEach(function (c) { var l = c - o.a / 2, r = c + o.a / 2; q(g, [x, -0.3, 0], [l, -0.3, 0], [l, H, 0], [x, H, 0], C, l - x, H); x = r;
        for (k = 0; k < N; k++) { var u0 = -1 + 2 * k / N, u1 = -1 + 2 * (k + 1) / N, a = c + u0 * o.a / 2, b = c + u1 * o.a / 2, ya = top(u0), yb = top(u1); q(g, [a, ya, 0], [b, yb, 0], [b, H, 0], [a, H, 0], C, b - a, H - ya);
          S.panel(g, [a, ya, -IN], [b, yb, -IN], [b, yb, 0], [a, ya, 0], sc(TILE, 0.8), 'gloss');   // the vault, seen from below
          // cut stones round the arch, standing out a hand
          if (fine) { var e = 0.55, m = (u0 + u1) / 2, ex = function (u, y) { return [c + u * (o.a / 2 + e), y + e * (0.55 + 0.45 * (1 - u * u)), 0.12]; }; S.panel(g, [a, ya, 0.12], [b, yb, 0.12], ex(u1, yb), ex(u0, ya), sc(C, k % 2 ? 1.12 : 1.02), 'stone'); S.panel(g, [a, ya, -0.05], [b, yb, -0.05], [b, yb, 0.12], [a, ya, 0.12], sc(C, 0.7), 'stone'); void m; } }
        // the throat's walls in tile, a dark band at the foot; the gate; two lamps
        [[l, 1], [r, -1]].forEach(function (s) { var a = [s[0], -0.1, 0], b = [s[0], -0.1, -IN], t = spring, f = function (y, z) { return [s[0], y, z]; }; if (s[1] > 0) { S.panel(g, a, b, f(1.1, -IN), f(1.1, 0), sc(TILE, 0.28), 'gloss'); S.panel(g, f(1.1, 0), f(1.1, -IN), f(t, -IN), f(t, 0), TILE, 'gloss'); } else { S.panel(g, b, a, f(1.1, 0), f(1.1, -IN), sc(TILE, 0.28), 'gloss'); S.panel(g, f(1.1, -IN), f(1.1, 0), f(t, 0), f(t, -IN), TILE, 'gloss'); } if (fine) box(g, s[0] + s[1] * 0.25, 0.1, -GATE / 2, 0.5, 0.22, GATE, C, 'stone'); });
        if (fine) for (k = 0; k < 24; k++) box(g, c, 0.1 + k * 0.2, -GATE, o.a, 0.17, 0.1, sc(mk.STEEL, k % 2 ? 0.62 : 0.7), 'steel'); S.panel(g, [l, -0.1, -GATE - 0.06], [r, -0.1, -GATE - 0.06], [r, o.h, -GATE - 0.06], [l, o.h, -GATE - 0.06], fine ? SOOT : sc(mk.STEEL, 0.6), 'dull');
        for (k = 0; k < 12; k++) box(g, l + (k + 0.5) * o.a / 12, 0.32, -GATE + 0.07, o.a / 12, 0.3, 0.02, k % 2 ? mk.YELLOW : mk.BLACK, 'paint'); box(g, c, o.h - 0.35, -1.6, o.a * 0.5, 0.08, 0.24, mk.LAMP, 'glow');
        // no way: a red cross over the lane
        box(g, c, o.h + 0.95, 0.16, 1.0, 1.0, 0.2, mk.BLACK, 'dull'); [1, -1].forEach(function (s) { S.panel(g, [c - 0.36 * s - 0.07, o.h + 0.59, 0.27], [c - 0.36 * s + 0.07, o.h + 0.59, 0.27], [c + 0.36 * s + 0.07, o.h + 1.31, 0.27], [c + 0.36 * s - 0.07, o.h + 1.31, 0.27], RED, 'screen'); });
      }); q(g, [x, -0.3, 0], [W, -0.3, 0], [W, H, 0], [x, H, 0], C, W - x, H);
      // sides, back, roof; the cornice and the piers' caps
      q(g, [W, -0.3, 0], [W, -0.3, D], [W, H, D], [W, H, 0], C, o.d, H); q(g, [-W, -0.3, D], [-W, -0.3, 0], [-W, H, 0], [-W, H, D], C, o.d, H); q(g, [W, -0.3, D], [-W, -0.3, D], [-W, H, D], [W, H, D], C, o.w, H); S.panel(g, [-W, H - 0.4, 0], [W, H - 0.4, 0], [W, H - 0.4, D], [-W, H - 0.4, D], sc(C, 0.35), 'stone');
      box(g, 0, H - 1.55, 0.1, o.w + 0.2, 0.22, 0.4, sc(C, 1.08), 'stone'); box(g, 0, H + 0.05, 0.12, o.w + 0.5, 0.32, 0.75, sc(C, 1.1), 'stone'); [[0, D, o.w + 0.4, 0.5], [W, D / 2, 0.5, o.d], [-W, D / 2, 0.5, o.d]].forEach(function (b) { box(g, b[0], H + 0.02, b[1], b[2], 0.26, b[3], sc(C, 1.05), 'stone'); });
      if (fine) for (i = 0; i <= o.n; i++) { x = -W + i * sp; x = Math.max(-W + 0.6, Math.min(W - 0.6, x)); if (o.n > 1 || i !== 1 || true) { box(g, x, (H - 1.6) / 2, 0.14, 0.8, H - 1.6, 0.3, sc(C, 1.05), 'stone'); box(g, x, 0.3, 0.2, 1.05, 0.7, 0.5, sc(C, 0.92), 'stone'); } }
      // the walls that lead in, falling away from the portal
      if (o.wing) [-1, 1].forEach(function (s) { var a = s * (W + 0.2), t = 0.4 * s, h0 = 4.2, h1 = 1.0, L = o.wing, A = [a - t / 2, a + t / 2].sort(function (p, r) { return p - r; }), P = function (x, y, z) { return [x, y, z]; }; q(g, P(A[1], -0.3, L), P(A[1], -0.3, 0), P(A[1], h0, 0), P(A[1], h1, L), C, L, h0); q(g, P(A[0], -0.3, 0), P(A[0], -0.3, L), P(A[0], h1, L), P(A[0], h0, 0), C, L, h0); S.panel(g, P(A[0], -0.3, L), P(A[1], -0.3, L), P(A[1], h1, L), P(A[0], h1, L), C, 'stone'); S.panel(g, P(A[0], h1, L), P(A[1], h1, L), P(A[1], h0, 0), P(A[0], h0, 0), sc(C, 1.1), 'stone'); });
    };
  }
  Object.keys(ALL).forEach(function (n) {
    var o = ALL[n], W = o.w / 2; mk.def('mouth_' + n, [mouth(o, true), mouth(o, false)], [70, 460], { rad: Math.hypot(W + 1, o.d), cy: 4, cast: 1 });
    Y.pic('name_' + n, 1000, 90, function (c) { c.clearRect(0, 0, 1000, 90); c.font = '700 74px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = 'rgba(255,248,230,0.55)'; c.fillText(o.name.split('').join('\u200a'), 501, 50, 980); c.fillStyle = '#2b2419'; c.fillText(o.name.split('').join('\u200a'), 500, 47, 980); });
    var f = W + 1.5, ar = [[o.mid - f, o.at - 15], [o.mid + f, o.at - 15], [o.mid + f, o.at + o.d + 1.5], [o.mid - f, o.at + o.d + 1.5]];
    RP.Sets.define(n, {
      x: o.x, z: o.z, yaw: o.yaw, y: 0, r: 28, area: ar, clear: ar, spots: { front: [o.mid, o.at - 14, 0], gate: [o.mid - (o.n > 1 ? o.w / 4 : 0), o.at + 2.4, 0] },
      build: function (L) {
        var m = o.mid, z = o.at, k, n1, x; L.add('mouth_' + n, m, z, PI, { solid: false }); L.sign('name_' + n, m, o.H - 1.28, z - 0.06, Math.min(o.w * 0.86, 15), 0, PI);
        // solid: the gates and all behind them, the piers, the walls that lead in
        L.solid({ x: m, z: z + (o.d + GATE) / 2, hx: W, hz: (o.d - GATE) / 2, y0: -0.3, y1: o.H + 0.3, mat: 'stone' }); L.solid({ x: m, z: z + GATE / 2, hx: W, hz: GATE / 2, y0: o.h - 0.2, y1: o.H + 0.3, mat: 'stone' });
        var sp = o.w / o.n; for (k = 0; k <= o.n; k++) { var a = k ? -W + (k - 0.5) * sp + o.a / 2 : -W, b = k < o.n ? -W + (k + 0.5) * sp - o.a / 2 : W; L.solid({ x: m + (a + b) / 2, z: z + GATE / 2 - 0.1, hx: (b - a) / 2, hz: GATE / 2 + 0.1, y0: -0.3, y1: o.h, mat: 'stone' }); }
        if (o.wing) [-1, 1].forEach(function (s) { for (k = 0; k < 3; k++) L.solid({ x: m + s * (W + 0.2), z: z - (k + 0.5) * o.wing / 3, hx: 0.2, hz: o.wing / 6, y0: -0.3, y1: 4.2 - 3.2 * (k + 0.5) / 3, mat: 'stone' }); });
        // the closure
        n1 = Math.max(2, Math.floor(o.w / 3.05)); for (k = 0; k < n1; k++) { x = m - o.w / 2 + (k + 0.5) * o.w / n1; L.add('jersey', x, z - 2.4, (L.rnd() - 0.5) * 0.03, { s: Math.min(1, o.w / n1 / 3.02) }); }
        L.add('vmstunnel', m + W - 2.2, z - 5.2, PI + 0.12); if (o.w > 14) L.add('vmsback', m - W + 2.2, z - 5.2, PI - 0.12); for (k = 0; k < 4; k++) { L.add('barrel', m + W - 0.8, z - 8 - k * 2, k); L.add('barrel', m - W + 0.8, z - 8 - k * 2, k * 2); } for (k = -1; k < 2; k++) L.add('coney', m + k * 1.5, z - 4.4, k);
        for (k = 0; k < o.n; k++) { x = m - W + (k + 0.5) * sp; L.lamp(x, z + 0.6, PI, 1.5, 4.4, 13, 0.9, true); L.paint('oil', x + 0.6, z - 0.6, 1.6, 2.6, 0, { p: 0.6 }); }
      }
    });
  });
})();
