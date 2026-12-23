/*
 * The big ship in the river: a liner of our own design, the 'Duchess of Hoboken', in the slip between Piers 88 and 90, where the liners have always lain.
 * She is made with the landmarks' kit (js/city/landmarks.js), because she is seen from a kilometre and more; her name and her gangway's lamps are the set 'liner'.
 * In her own frame x runs across her (+x is the pier's side, north), z along her to the bow (+z, east), y from the water. 280 m long, 32 wide, 57 to the funnels' tops.
 */
(function () {
  'use strict';
  var L = RP.Landmarks; if (!L) return; var S = L.style, PI = Math.PI, CX = -1514, CZ = -519.5, SEA = -1.9, LEN = 280, HW = 16;
  S('hull', { kind: 0, tex: 'stucco', wall: '#12323c', rough: 0.42, jw: 9, jh: 2.9, grit: 0.5 }); S('boot', { kind: 0, tex: 'stucco', wall: '#6e2a22', rough: 0.7, grit: 0.7 }); S('white', { kind: 0, tex: 'stucco', wall: '#dedcd4', rough: 0.55, grit: 0.45 }); S('gold', { kind: 0, tex: 'stucco', wall: '#c79a3b', rough: 0.45, grit: 0.3 }); S('soot', { kind: 0, tex: 'stucco', wall: '#17191b', rough: 0.8 }); S('teal', { kind: 0, tex: 'stucco', wall: '#1c5a63', rough: 0.45, jh: 2.4, jw: 40, grit: 0.35 });
  S('ports', { kind: 1, bay: 2.9, fh: 2.9, w: 0.55, h: 0.6, sill: 1.1, n: 1, dep: 0.1, px: 1, py: 1, fr: 0.05, mu: '#b9b7ae', bl: 0.1, lit: 2.2, e: 0, f0: 0.12 }, 'hull');
  S('cabins', { kind: 1, bay: 3.1, fh: 2.8, w: 2.86, h: 2.4, sill: 0.16, n: 2, mw: 0.07, dep: 1.15, px: 1, py: 1, fr: 0.06, mu: '#c9c7be', bl: 0.45, lit: 2.4, e: 0.2, f0: 0.14 }, 'white'); S('prom', { kind: 1, bay: 4.2, fh: 2.9, w: 3.7, h: 2.1, sill: 0.45, n: 3, mw: 0.08, dep: 0.35, px: 1, py: 1, fr: 0.05, mu: '#d8d6cd', bl: 0, lit: 4, e: 0.2, f0: 0.16 }, 'white'); S('bridge', { kind: 1, bay: 2.1, fh: 3.2, w: 1.95, h: 1.35, sill: 1.15, n: 1, dep: 0.12, px: 1, py: 1, fr: 0.05, mu: '#2b2f31', bl: 0, lit: 0.6, e: 0.1, f0: 0.2 }, 'white');
  S('teak', { kind: 0, tex: 'stucco', wall: '#7f7059', rough: 0.85, jw: 0.8, jh: 0.8 }); S('courts', { kind: 0, tex: 'stucco', wall: '#3f6f5a', rough: 0.9 }); S('water', { kind: 0, tex: 'stucco', wall: '#2f8fae', rough: 0.12, grit: 0.1 }); S('boat', { kind: 0, tex: 'stucco', wall: '#d9622a', rough: 0.5, grit: 0.3 }); S('beads', { kind: 4, tex: 'stucco', wall: '#fff0c8', sp: '#e9e4d4', glow: 1.6, grit: 0.1 }); S('rope', { kind: 0, tex: 'stucco', wall: '#cbbf9f', rough: 0.95 });

  var N = 22, W = []; for (var i = 0; i <= N; i++) { var t = -1 + 2 * i / N, a = Math.abs(t), w = HW * Math.pow(Math.max(0, 1 - Math.pow(a, t > 0 ? 3.4 : 10)), t > 0 ? 0.72 : 0.42); W.push([t, Math.max(w, t > 0 ? 0.25 : 9.5), t * LEN / 2, t > 0.62 ? (t - 0.62) * 44 : t < -0.8 ? (t + 0.8) * 40 : 0]); }   // where, half width, z, how far the foot draws back
  function side(y0, y1, f0, f1, w0, w1) { return W.map(function (s) { var u = s[0] > 0.45 ? (s[0] - 0.45) / 0.55 : 0, p = function (y, f, g) { return [-s[1] * (1 - u * (1 - g)), y, s[2] - s[3] * f]; }; return [p(y0, f0, w0), p(y1, f1, w1)]; }); }
  function both(k, A, s) { k.loft(A, s, { flip: true }); k.loft(A.map(function (r) { return r.map(function (p) { return [-p[0], p[1], p[2]]; }); }), s); }
  function plan(z0, z1, w, r) { return [-w, z0, w, z0, w, z1 - r, w * 0.72, z1 - r * 0.3, w * 0.3, z1, -w * 0.3, z1, -w * 0.72, z1 - r * 0.3, -w, z1 - r]; }
  L.add('liner', {
    x: CX, z: CZ, near: 340, high: 60,
    shell: function (k) {
      k.at(CX, CZ, PI / 2, SEA); var i, y, q;
      // the hull: its red foot, the dark side, a gold line, the white rail
      both(k, side(-1.2, 0.9, 1, 0.94, 0.45, 0.52), 'boot'); both(k, side(0.9, 12.6, 0.94, 0.2, 0.52, 0.94), 'hull'); both(k, side(12.6, 13.05, 0.2, 0.17, 0.95, 0.96), 'gold'); both(k, side(13.05, 16.4, 0.17, 0, 0.94, 1), 'white');
      var st = W[0], b = st[3]; k.quad([-st[1], 12.6, st[2] - b * 0.2], [st[1], 12.6, st[2] - b * 0.2], [st[1] * 1, 0.9, st[2] - b * 0.94], [-st[1], 0.9, st[2] - b * 0.94], 'hull', { n: [0, 0, -1] }); k.quad([-st[1], 16.4, st[2]], [st[1], 16.4, st[2]], [st[1], 12.6, st[2] - b * 0.2], [-st[1], 12.6, st[2] - b * 0.2], 'white', { n: [0, 0, -1] }); k.quad([-st[1], 0.9, st[2] - b * 0.94], [st[1], 0.9, st[2] - b * 0.94], [st[1], -1.2, st[2] - b], [-st[1], -1.2, st[2] - b], 'boot', { n: [0, 0, -1] });
      // three rows of portholes where her sides are straight
      for (i = 3; i < 16; i++) { var A = W[i], B = W[i + 1]; k.wall(-B[1] - 0.05, B[2], -A[1] - 0.05, A[2], 3.4, 12.1, 'ports'); k.wall(A[1] + 0.05, A[2], B[1] + 0.05, B[2], 3.4, 12.1, 'ports'); }
      // the open decks at bow and stern, in one piece
      var D = []; W.forEach(function (s) { D.push(-s[1], s[2]); }); W.slice().reverse().forEach(function (s) { D.push(s[1], s[2]); }); k.cap(D, 15.3, 'teak');
      // the house: a promenade, the boat deck set back, seven floors of balconies going down in steps to the stern
      k.prism(plan(-122, 100, 14.6, 12), 15.3, 18.4, 'prom', { top: 'teak' }); k.prism(plan(-118, 96, 12.2, 10), 18.4, 21.8, 'prom');
      [[-112, 92, 21.8, 27.4], [-101, 90, 27.4, 33], [-88, 87, 33, 38.6], [-72, 78, 38.6, 41.4]].forEach(function (d) { var P = plan(d[0], d[1], 15.9, 14); k.prism(P, d[2], d[3], 'cabins', { top: 'teak' }); if (d[2] < 22) k.cap(P, d[2], 'white', { down: true }); });
      // the bridge with its wings over the water; the glass house on top, the pool, the court
      k.box(0, 83, 41, 5.2, 34.2, 37.6, 'bridge', { under: true, top: 'white' }); k.box(0, 26, 17, 62, 41.4, 44.6, 'prom', { top: 'courts' }); k.box(0, -28, 13, 24, 41.4, 42.5, 'white', { plain: true, top: null }); k.quad([-6, 42.45, -39.5], [-6, 42.45, -16.5], [6, 42.45, -16.5], [6, 42.45, -39.5], 'water', { n: [0, 1, 0] }); k.box(0, -94.5, 9, 9, 33, 34, 'white', { plain: true, top: 'water' });
      // two funnels, leaning back
      [18, -52].forEach(function (z, n) { var y0 = n ? 41.4 : 44.6, P = function (h) { return [0, y0 + h, z - h * 0.34]; }, r = 4.6; k.box(0, z + 0.5, 11, 13, y0, y0 + 1.7, 'white', { plain: true, top: 'white' }); k.tube([P(0.5), P(8)], r, 18, 'teal'); k.tube([P(8), P(9.6)], r + 0.08, 18, 'gold'); k.tube([P(9.6), P(12.4)], r, 18, 'soot'); k.lathe(0, z - 12.2 * 0.34, [[r * 0.98, y0 + 12.1], [0, y0 + 12.15]], 18, 'soot'); });
      // the mast over the bridge, white domes
      k.tube([[0, 41.4, 72], [0, 57, 69]], [0.7, 0.25], 7, 'white'); k.box(0, 70.4, 9, 0.4, 48.6, 49, 'white', { under: true }); k.box(0, 69.8, 5.4, 0.35, 52.4, 52.7, 'white', { under: true }); [[-5.6, 64, 1.5], [5.6, 64, 1.5], [0, -66, 1.9]].forEach(function (d) { k.lathe(d[0], d[1], [[d[2] * 0.5, 41.4], [d[2] * 0.5, 42.2], [d[2] * 0.9, 42.8], [d[2], 43.7], [d[2] * 0.72, 44.9], [0, 45.4]], 10, 'white'); });
      // her boats, under the overhang; the way over from the pier
      for (i = 0; i < 9; i++) for (q = -1; q < 2; q += 2) { var z = -98 + i * 21; k.tube([[q * 14.7, 20, z - 5], [q * 14.7, 19.9, z - 3.4], [q * 14.7, 19.9, z + 3.4], [q * 14.7, 20, z + 5]], [0.35, 1.35, 1.35, 0.35], 7, i % 9 === 4 ? 'white' : 'boat'); }
      k.box(20.2, 22, 9, 3.2, 8.6, 12, 'prom', { under: true, top: 'white' }); k.box(20.2, -46, 9, 3.2, 8.6, 12, 'prom', { under: true, top: 'white' });
      k.at(); k.solid(CX - 10, CZ, 118, HW, -4, 14.5); k.solid(CX + 117, CZ, 11, 10.5, -4, 14.5); k.solid(CX, CZ, 100, 15, 14.5, 39);
    },
    detail: [function (k) {
      k.at(CX, CZ, PI / 2, SEA); var i, q, p;
      // rails at bow and stern
      for (i = 0; i < N; i++) if (W[i][2] > 88 || W[i][2] < -118) for (q = -1; q < 2; q += 2) { var a = W[i], b = W[i + 1]; [16.9, 17.4].forEach(function (y) { k.tube([[q * (a[1] - 0.15), y, a[2]], [q * (b[1] - 0.15), y, b[2]]], 0.035, 4, 'white'); }); for (p = 0; p < 6; p++) { var t = p / 6, x = q * (a[1] + (b[1] - a[1]) * t - 0.15), z = a[2] + (b[2] - a[2]) * t; k.tube([[x, 16.3, z], [x, 17.4, z]], 0.03, 4, 'white'); } }
      // on the foredeck: the breakwater, winches, a small crane; anchors
      k.box(0, 106, 17, 0.4, 15.3, 16.7, 'white'); [-4, 4].forEach(function (x) { k.lathe(x, 114, [[0.9, 15.3], [0.9, 15.7], [0.55, 15.8], [0.55, 16.6], [0.95, 16.7], [0, 16.8]], 10, 'soot'); k.box(x, 119, 1.2, 1.8, 15.3, 16.2, 'soot'); }); k.tube([[0, 15.3, 124], [0, 24, 123]], [0.35, 0.12], 6, 'white'); [-1, 1].forEach(function (s) { k.box(s * 6.6, 119, 1.0, 2.2, 9.4, 11.6, 'soot'); });
      // the boats' davits
      for (i = 0; i < 9; i++) for (q = -1; q < 2; q += 2) [-3.6, 3.6].forEach(function (d) { k.tube([[q * 12.3, 18.4, -98 + i * 21 + d], [q * 13.4, 21.3, -98 + i * 21 + d], [q * 14.7, 21.4, -98 + i * 21 + d]], 0.13, 4, 'white'); });
    }, function (k) {
      // lines to the quay, sagging; the strings of lamps from stem to stern
      k.at(CX, CZ, PI / 2, SEA); function sag(a, b, d, r, s, n) { var P = [], i; for (i = 0; i <= n; i++) { var u = i / n; P.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - d * 4 * u * (1 - u), a[2] + (b[2] - a[2]) * u]); } if (r) k.tube(P, r, 4, s); return P; }
      [[[-2.5, 14.6, 133], [-34, 2.4, 160]], [[2.5, 14.6, 133], [18, 2.4, 160]], [[-3, 14.4, 130], [-18, 2.4, 160]], [[14.5, 14, -134], [24.5, 3, -150]], [[15, 14, -128], [24.5, 3, -112]], [[13, 14.2, 100], [24.5, 3, 80]]].forEach(function (m) { sag(m[0], m[1], 1.6, 0.06, 'rope', 7); });
      [[[0, 17.6, 138], [0, 56.6, 69], 3, 34], [[0, 56.6, 69], [0, 56.4, 14], 3.4, 24], [[0, 56.4, 14], [0, 53.4, -56], 3.6, 28], [[0, 53.4, -56], [0, 17.6, -138], 3, 36]].forEach(function (m) { sag(m[0], m[1], m[2], 0.025, 'soot', 10); sag(m[0], m[1], m[2], 0, null, m[3]).forEach(function (p) { k.lathe(p[0], p[2], [[0, p[1] - 0.34], [0.17, p[1] - 0.18], [0, p[1]]], 5, 'beads'); }); });
      // chairs in rows on the top deck
      for (var i = 0; i < 40; i++) { var s = i % 2 ? 1 : -1; k.box(s * (9.4 + (i >> 1) % 2 * 2.3), -41 + (i >> 2) * 2.7, 1.8, 0.65, 41.7, 41.95, i % 5 ? 'white' : 'water', { under: true }); }
    }]
  });

  // her name on both sides
  RP.Yard.pic('duchess', 768, 72, function (c, w, h) { c.scale(0.75, 0.75); w = 1024; h = 96; c.clearRect(0, 0, w, h); c.font = '700 70px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#12323c'; c.fillText('DUCHESS OF HOBOKEN', w / 2, h / 2 + 3, 990); });
  RP.Sets.define('liner', { x: CX + 33, z: CZ, yaw: 0, y: 0, r: 60, area: [[0, 0], [0, 0.01], [0.01, 0]], spots: { quay: [125, 26, -PI / 2] },
    build: function (L) { L.sign('duchess', 0, 11.35, HW + 0.02, 30, 0, 0); L.sign('duchess', 0, 11.35, -HW - 0.02, 30, 0, PI); } });
})();
