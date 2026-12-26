/*
 * The heliport at East 34th Street (RP.Sets 'pads34'): a slab over the river beside the Drive, five places side by side, each between two yellow lines that run
 * out to the edge, a hatched walk along the wall, one white office on blocks. Lines, edges and the darker half of the tarmac are where the aerial of 2024 and the
 * laser scan have them (tools/photos). It takes the place of the East Side's first one (esHeliport), whose house stood in the car park.
 * Its frame is the city's own, moved to the middle: w(x, z) turns the city's metres into it.
 */
(function () {
  'use strict';
  var Y = RP.Yard, mk = Y.make, box = mk.box, bar = mk.bar, sc = mk.sc, PI = Math.PI, WH = Y.rgb('#dcdbd5'), BL = Y.rgb('#23415c'), GL = [0.02, 0.026, 0.03], RED = Y.rgb('#a3271d'), CX = 1832, CZ = 958;
  function w(x, z) { return [x - CX, z - CZ]; } function mix(a, b, t) { return a + (b - a) * t; }
  function along(P, z) { for (var i = 0; i < P.length - 3 && z > P[i + 3]; i += 2); return mix(P[i], P[i + 2], (z - P[i + 1]) / (P[i + 3] - P[i + 1])); }
  // its west side by the Drive's wall, the quay, and where the old light tarmac ends and the new dark one begins (x, z, ...)
  var WEST = [1808, 914, 1814.5, 935, 1820, 957, 1838, 1003.4], EAST = [1840.6, 914, 1841.2, 955, 1857.6, 998], SEAM = [1825.6, 914, 1831.5, 950, 1838.6, 1003.4], END = [1838, 1003.4, 1857.6, 997.4];
  var LINES = [[1815.5, 931.8, 1839, 923.8], [1820, 948.4, 1839.8, 941.2], [1825, 964.6, 1842.4, 958.6], [1831.4, 980.8, 1848.6, 974.6], [1837, 996.2, 1854, 990]];
  mk.def('pads34house', [0, 1].map(function (d) { return function (g) {
    var i; for (i = -4; i <= 4; i += 2) box(g, 0, 0.2, i, 2.6, 0.4, 0.4, mk.CONC, 'stone'); box(g, 0, 1.85, 0, 3.3, 2.9, 11, WH, 'paint'); box(g, 0, 3.36, 0, 3.6, 0.14, 11.3, sc(WH, 0.72), 'dull'); box(g, 0, 0.62, 0, 3.36, 0.36, 11.05, BL, 'paint');
    [-3.9, -1.6, 2.1, 4.1].forEach(function (z) { [-1, 1].forEach(function (s) { box(g, s * 1.655, 2.1, z, 0.04, 1.0, 1.4, GL, 'gloss'); if (!d) { box(g, s * 1.68, 1.56, z, 0.09, 0.08, 1.56, mk.GALV, 'galv'); box(g, s * 1.68, 2.64, z, 0.09, 0.08, 1.56, mk.GALV, 'galv'); box(g, s * 1.68, 2.1, z, 0.05, 1.0, 0.05, mk.GALV, 'galv'); } }); });
    box(g, 1.665, 1.55, 0.25, 0.05, 2.1, 1.0, BL, 'paint'); box(g, 1.69, 1.95, 0.25, 0.04, 0.8, 0.6, GL, 'gloss'); for (i = 0; i < 3; i++) box(g, 1.95 + i * 0.3, 0.42 - i * 0.15, 0.25, 0.32, 0.06, 1.3, mk.GALV, 'galv');
    if (!d) [-0.4, 0.9].forEach(function (z) { bar(g, [1.75, 1.4, z], [2.7, 0.95, z], 0.025, 5, mk.GALV, 'galv'); bar(g, [2.7, 0, z], [2.7, 0.95, z], 0.025, 5, mk.GALV, 'galv'); }); [-3, 3.2].forEach(function (z) { box(g, -0.3, 3.85, z, 1.2, 0.8, 1.1, sc(WH, 0.8), 'galv'); });
  }; }), [50, 380], { rad: 6.2, cy: 1.9, cast: 1 }, { hx: 1.65, hz: 5.5, h: 3.5, mat: 'metal', cover: true });
  mk.def('pads34edge', [0, 1].map(function () { return function (g) { box(g, -0.75, 0.14, 0, 1.5, 0.28, 0.34, WH, 'paint'); box(g, 0.75, 0.14, 0, 1.5, 0.28, 0.34, RED, 'paint'); }; }), [60, 330], { rad: 1.6, cy: 0.15, cast: 0 });
  Y.pic('pads34', 480, 60, function (c, W, h) { c.fillStyle = '#23415c'; c.fillRect(0, 0, W, h); c.fillStyle = '#e0a12a'; c.fillRect(0, h - 7, W, 7); c.fillStyle = '#efe9d8'; c.font = '700 34px "Helvetica Neue", Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('EAST 34TH STREET HELIPORT', W / 2, 29, 456); });
  var edge = [w(1806.4, 913), w(1842.8, 912), w(1843.4, 954.6), w(1860, 998), w(1838.4, 1004.6), w(1818.4, 957.4), w(1812.9, 935.4)];
  RP.Sets.define('pads34', { x: CX, z: CZ, yaw: 0, r: 62, y: 0.15, area: edge, clear: edge, spots: { pad: w(1835, 950).concat(PI / 2), gate: w(1814, 909).concat(0) },
    build: function (L) {
      var z, i, k, o = 0.03, a, b, dark = []; for (z = 914; z < 1003; z++) { var m = z + 0.5, x0 = along(WEST, m), x2 = m < 998 ? along(EAST, m) : 1857.6, x1; if (m > END[3]) x2 = Math.min(x2, mix(END[2], END[0], (m - END[3]) / (END[1] - END[3]))); x1 = Math.min(x2, along(SEAM, m)); a = w((x0 + x2) / 2, m); L.slab('patchy', a[0], a[1], x2 - x0, 1.7, 0, { c: '#85878a', y: o }); if (x2 - x1 > 0.4) dark.push([(x1 + x2) / 2, m, x2 - x1]); } dark.forEach(function (q) { a = w(q[0], q[1]); L.slab('patchy', a[0], a[1], q[2], 1.7, 0, { c: '#686c70', y: o + 0.004 }); });
      function line(p, wide, c, y) { a = w((p[0] + p[2]) / 2, (p[1] + p[3]) / 2); L.paint('line', a[0], a[1], wide, Math.hypot(p[2] - p[0], p[3] - p[1]), Math.atan2(p[2] - p[0], p[3] - p[1]), { c: c, y: y || o + 0.012, wear: 0.3 }); }
      a = w(1817.2, 913); L.slab('patchy', a[0], a[1], 18.4, 2.6, 0, { c: '#85878a', y: o });   // (over the old quay's coping)
      // the lines between the places, white under yellow, with a round end each; the short bars a skid is set down by
      LINES.forEach(function (p, j) { line(p, 0.62, '#d9d6cc'); line(p, 0.34, '#d9a21b', o + 0.018); var t = 0.34, x = mix(p[0], p[2], t), y = mix(p[1], p[3], t), q = LINES[j + 1]; line([x - 0.5, y - 1.7, x + 0.5, y + 1.7], 0.5, '#d9a21b', o + 0.02); if (!q) return; var ax = mix(p[0], q[0], 0.5), az = mix(p[1], q[1], 0.5), bx = mix(p[2], q[2], 0.5), bz = mix(p[3], q[3], 0.5); line([mix(ax, bx, 0.04), mix(az, bz, 0.04), mix(ax, bx, 0.34), mix(az, bz, 0.34)], 0.5, '#c9bd98'); x = mix(ax, bx, 0.5); y = mix(az, bz, 0.5); line([x - 1.1, y - 3.8, x + 1.1, y + 3.8], 0.6, '#c9bd98'); a = w(mix(ax, bx, 0.72), mix(az, bz, 0.72)); L.paint('oil', a[0], a[1], 3, 3, j, { y: o + 0.014 }); });
      // the hatched walk beside the wall
      for (z = 936; z < 1001; z += 1.7) { var u = along(WEST, z) + 1.0; line([u, z, u + 2.4, z + 0.75], 0.3, '#c9a64a'); } for (i = 2; i < WEST.length - 2; i += 2) [0.8, 3.5].forEach(function (q) { line([WEST[i] + q, WEST[i + 1], WEST[i + 2] + q, WEST[i + 3] - (i > 3 ? 3 : 0)], 0.14, '#d9a21b'); });
      for (i = 0; i < 6; i++) { a = w(1822 + i * 4.4, 920 + i * 14); L.paint('cracks', a[0], a[1], 6, 6, i, { p: 0.4, y: o + 0.01 }); }
      // the red and white edge, green lights along it
      [[1826.6, 913.2, 1840.6, 913.2]].concat([[1840.6, 913.6, 1841.2, 955], [1841.2, 955, 1857.4, 997.6]]).forEach(function (e) { var dx = e[2] - e[0], dz = e[3] - e[1], l = Math.hypot(dx, dz), n = Math.round(l / 3), yaw = Math.atan2(-dz, dx); for (k = 0; k < n; k++) { a = w(e[0] + dx * (k + 0.5) / n, e[1] + dz * (k + 0.5) / n); L.add('pads34edge', a[0], a[1], yaw, { solid: false }); if (k % 2) L.add('padlight', a[0] - dz / l * 0.6 * (dz ? 1 : 0), a[1] + dx / l * 0.6, 0, { solid: false }); } a = w((e[0] + e[2]) / 2, (e[1] + e[3]) / 2); L.solid({ x: a[0], z: a[1], yaw: yaw, hx: l / 2, hz: 0.17, y1: 0.28, mat: 'stone', see: true }); });
      // shut in towards the Drive; a gate from the car park, another to the river walk
      function F(P, q) { L.fence(P.map(function (p) { return w(p[0], p[1]); }), Object.assign({ h: 2.4, brk: false }, q)); } F([[1811.6, 913.4], [1808.2, 913.4], [1814.7, 935], [1820.2, 957], [1838.2, 1003.2], [1850.6, 999.4]]); F([[1817, 913.4], [1826.4, 913.4]]);
      a = w(1813.4, 926.6); L.add('pads34house', a[0], a[1], 0.27); b = [a[0] + Math.cos(0.27) * 1.72, a[1] - Math.sin(0.27) * 1.72]; L.sign('pads34', b[0], 3.02, b[1], 4.6, 0, PI / 2 + 0.27); a = w(1822, 913.33); L.sign('pads34', a[0], 1.9, a[1], 5.6, 0, PI);
      function P(id, x, z, yaw) { var q = w(x, z); L.add(id, q[0], q[1], yaw || 0); } P('windsock', 1839, 915.6, 0.7); P('fuelstore', 1822.4, 917.2, 0); P('lighttower', 1812.4, 921, PI / 2); P('lighttower', 1822.8, 960.6, PI / 2 + 0.37); P('lighttower', 1836, 994.6, PI / 2 + 0.37);
      P('padtug', 1829, 918.2, 1.9); P('padcart', 1818, 932.8, 0.3); P('padcart', 1828.2, 971.6, 0.5); P('padhose', 1822, 951.4, 1.2); P('padhose', 1833, 984, 1.4); [[1817.6, 938.4], [1824, 962], [1833.8, 987.6]].forEach(function (p) { P('padfire', p[0], p[1], PI / 2); }); [[1811.2, 914.6], [1817.5, 914.6], [1851, 998], [1846, 999.6], [1843.6, 1000.2]].forEach(function (p) { P('coney', p[0], p[1]); }); P('ybench', 1816.3, 923.6, PI / 2 + 0.27);
    } });
  var old = RP.Landmarks && RP.Landmarks.by && RP.Landmarks.by.esHeliport; if (old) old.shell = old.detail = function () {};
  if (RP.Helis && RP.Helis.AT) { RP.Helis.AT.forEach(function (p) { if (p[0] === 1834 && p[1] === 929) { p[0] = 1833.6; p[1] = 934; p[2] = 1.9; p[4] = 0.19; } }); RP.Helis.AT.push([1841.4, 967.4, 1.9, '#8c1a1c', 0.19]); }
  RP.sys.add('pads34', { order: 41, init: function () { RP.City.on('tile', function (t) {
    var l = [], o, q; [[1816, 927], [1813.4, 921], [1823.8, 961], [1837, 995]].forEach(function (p) { if (Math.floor(p[0] / 256) * 256 === t.x0 && Math.floor(p[1] / 256) * 256 === t.z0) l.push(p[0], 3.4, p[1], 2); }); if (!l.length) return; o = t.stLamps || new Float32Array(0); q = new Float32Array(o.length + l.length); q.set(o); q.set(l, o.length); t.stLamps = q;
  }); } });
})();
