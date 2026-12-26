/*
 * The High Line east of Tenth Avenue at 30th Street (part of parks.js): the passage under the tall offices, the Spur, a square over the
 * avenue's middle between raised woods, with a plinth for one big work of art; then the bridge of trees along 30th Street and the bridge of
 * timber uptown from it, with stairs down at its end. Course, railings, beds and trees: OpenStreetMap (© OpenStreetMap contributors, ODbL).
 * The work on the plinth is ours: a boat folded from a sheet of paper, as big as a bus.
 */
(function () {
  'use strict';
  var K = RP.Parks, TOP = 8.9, LOW = 7.45, N0 = { g: [], l: [], t: [], e: [], p: {}, s: [], n: [], r: [] };
  function h(a, b) { var s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); }
  function put(id, b, o) { K.add(id, Object.assign({ box: b, near: 210, J: Object.assign({ b: b }, N0), gate: 1 }, o)); }
  function inside(P, x, z) { var r = false; for (var i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if (P[i + 1] > z !== P[j + 1] > z && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) r = !r; return r; }
  // a deck between two chains of points from west to east (n: its uptown edge, s: its downtown edge): floor, underside, girders, something to stand on
  function on(c, x) { for (var i = 0; i + 3 < c.length; i += 2) if (x <= c[i + 2]) return c[i + 1] + (c[i + 3] - c[i + 1]) * Math.max(0, x - c[i]) / Math.max(0.01, c[i + 2] - c[i]); return c[c.length - 1]; }
  function deck(k, n, s) {
    var X = [], i, x; [n, s].forEach(function (c) { for (i = 0; i < c.length; i += 2) X.push(c[i]); }); X.sort(function (a, b) { return a - b; }); X = X.filter(function (x, i) { return !i || x - X[i - 1] > 0.05; });
    for (i = 0; i + 1 < X.length; i++) { var a = X[i] + 0.03, b = X[i + 1] - 0.03, q = [[X[i], on(n, a)], [X[i + 1], on(n, b)], [X[i + 1], on(s, b)], [X[i], on(s, a)]]; K.face(k, q.map(function (p) { return [p[0], TOP, p[1]]; }), 'pkPath', [0, 1, 0]); K.face(k, q.map(function (p) { return [p[0], LOW, p[1]]; }), 'pkIron', [0, -1, 0]); }
    [[n, -1], [s, 1]].forEach(function (c) { var l = c[0], e = c[1]; for (i = 0; i + 3 < l.length; i += 2) K.face(k, [[l[i], LOW, l[i + 1]], [l[i + 2], LOW, l[i + 3]], [l[i + 2], TOP + 0.1, l[i + 3]], [l[i], TOP + 0.1, l[i + 1]]], 'pkIron', [-(l[i + 3] - l[i + 1]) * e, 0, (l[i + 2] - l[i]) * e], true); });
    var x0 = X[0], x1 = X[X.length - 1], m = Math.ceil((x1 - x0) / 1.5), w = (x1 - x0) / m; for (i = 0; i < m; i++) { x = x0 + (i + 0.5) * w; var a0 = Math.min(on(n, x - w / 2), on(n, x + w / 2)), a1 = Math.max(on(s, x - w / 2), on(s, x + w / 2)); k.solids.push({ x: x, z: (a0 + a1) / 2, hx: w / 2 + 0.02, hz: (a1 - a0) / 2, y0: LOW, y1: TOP, mat: 'stone' }); }
  }
  // the railing along a line of points: iron posts, three wires, a rail of teak
  function rail(k, P) {
    for (var i = 0; i + 3 < P.length; i += 2) {
      var a = [P[i], P[i + 1]], b = [P[i + 2], P[i + 3]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), yaw = Math.atan2(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 1.8)), x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2; if (l < 0.1) continue;
      k.box(x, z, 0.1, l + 0.06, TOP + 1.02, TOP + 1.08, 'pkTeak', { yaw: yaw, plain: true, under: true }); [0.28, 0.54, 0.79].forEach(function (y) { k.tube([[a[0], TOP + y, a[1]], [b[0], TOP + y, b[1]]], 0.012, 3, 'pkIron'); });
      for (var j = 0; j < n; j++) k.box(a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n, 0.05, 0.09, TOP, TOP + 1.02, 'pkIron', { yaw: yaw, plain: true }); k.solid(x, z, 0.06, l / 2 + 0.05, TOP, TOP + 1.08, yaw);
    }
  }
  function leg(k, x, z) { k.box(x, z, 0.5, 0.5, 0, LOW, 'pkIron', { plain: true, top: null }); k.box(x, z, 0.75, 0.75, 0, 0.5, 'pkConc', { plain: true }); k.solid(x, z, 0.36, 0.36, 0, LOW); }
  function bench(k, pk, x, z, l, yaw, back) {   // of teak, long; yaw: the way one looks who sits on it
    var c = Math.cos(yaw), s = Math.sin(yaw); k.box(x, z, l, 0.55, TOP + 0.34, TOP + 0.45, 'pkTeak', { yaw: yaw, plain: true, under: true }); [-0.4, 0.4].forEach(function (t) { k.box(x + c * l * t, z - s * l * t, 0.12, 0.44, TOP, TOP + 0.34, 'pkIron', { yaw: yaw, plain: true }); });
    if (back) k.box(x - s * 0.3, z - c * 0.3, l, 0.07, TOP + 0.5, TOP + 0.92, 'pkTeak', { yaw: yaw, plain: true, under: true }); k.solid(x, z, l / 2, 0.28, TOP, TOP + 0.45, yaw); for (var t = -l / 2 + 0.6; t < l / 2 - 0.3; t += 1.1) pk.kitSeats.push([x + c * t, TOP, z - s * t, yaw]);
  }
  // a raised bed: its wall of steel, soil, and what grows there in drifts
  function wall(k, P, y1) { for (var i = 0; i < P.length; i += 2) { var j = (i + 2) % P.length, l = Math.hypot(P[j] - P[i], P[j + 1] - P[i + 1]), yaw = Math.atan2(P[j] - P[i], P[j + 1] - P[i + 1]); k.box((P[i] + P[j]) / 2, (P[i + 1] + P[j + 1]) / 2, 0.09, l + 0.08, TOP, y1, 'pkRust', { yaw: yaw, plain: true }); k.solid((P[i] + P[j]) / 2, (P[i + 1] + P[j + 1]) / 2, 0.08, l / 2, TOP, y1, yaw); } }
  var LI = [['fern', 0.3, 1], ['pkhosta', 0.2, 1.05], ['pkgrass', 0.22, 0.85], ['bush', 0.13, 0.75], ['ivybed', 0.15, 1]];
  function plants(S, P, y) {
    var x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9, i, x, z; for (i = 0; i < P.length; i += 2) { x0 = Math.min(x0, P[i]); x1 = Math.max(x1, P[i]); z0 = Math.min(z0, P[i + 1]); z1 = Math.max(z1, P[i + 1]); }
    for (x = x0 + 0.35; x < x1; x += 0.72) for (z = z0 + 0.35; z < z1; z += 0.72) { var a = x + (h(x, z) - 0.5) * 0.5, b = z + (h(z, x) - 0.5) * 0.5, d = h(Math.floor(x / 2.2), Math.floor(z / 1.9)) * 0.7 + h(a, b) * 0.3, n = 0; if (!inside(P, a, b)) continue; while (n < LI.length - 1 && d > LI[n][1]) { d -= LI[n][1]; n++; } var q = LI[n][2] * (0.75 + 0.45 * h(b, a)); S.add(LI[n][0], a, y, b, h(a, 3) * 40, q, q, RP.Pool.tint(0.85 + 0.3 * h(a, 2), 0.95, 0.9)); }
  }
  function tree(S, p, kind, x, z, y, t) { RP.Flora.addTree(S, kind, x, y, z, h(x, z) * 6.28, t, 1); K.solid(p, { x: x, z: z, hx: 0.1, hz: 0.1, y0: TOP, y1: TOP + 2.4, mat: 'wood' }); }

  // ------------------------------------------------------------------ the corner by the offices and the passage under them
  // (its corner opens on the main line: railyard.js leaves the railing out there)
  put('spurpass', [-954, 1169, -858, 1197], {
    things: function (S, p, L) { [[-944.2, 1175.5], [-939, 1185.2]].forEach(function (q) { tree(S, p, 'locust', q[0], q[1], TOP + 0.3, 6); }); for (var x = -930; x < -862; x += 9) L.push(x, TOP + 0.7, 1171.9, 1); [[-946, 1174, -942.4, 1177], [-940.6, 1183.6, -937.4, 1186.8]].forEach(function (b) { plants(S, [b[0], b[1], b[2], b[1], b[2], b[3], b[0], b[3]], TOP + 0.42); }); },
    ground: [['bed', TOP + 0.4 - 0.15, [-946, 1174, -942.4, 1174, -942.4, 1177, -946, 1177], true], ['bed', TOP + 0.4 - 0.15, [-940.6, 1183.6, -937.4, 1183.6, -937.4, 1186.8, -940.6, 1186.8], true]],
    build: [function (k, pk) {
      deck(k, [-952, 1173, -934.1, 1173, -934, 1171.2, -859, 1171.2], [-952, 1181.6, -945.3, 1188, -938, 1193.7, -937.9, 1187, -871, 1187, -866.1, 1188.3, -859, 1187.6]);
      rail(k, [-952, 1181.4, -952, 1173.1, -934.2, 1173.1]); rail(k, [-937.8, 1193.2, -937.8, 1186.9, -871, 1186.9, -866.1, 1188.2, -859, 1187.5]);
      [[-946, 1174, -942.4, 1177], [-940.6, 1183.6, -937.4, 1186.8]].forEach(function (b) { wall(k, [b[0], b[1], b[2], b[1], b[2], b[3], b[0], b[3]], TOP + 0.45); });
    }, function (k, pk) {
      for (var i = 0; i < 5; i++) { leg(k, -924.5 + i * 14, 1173.2); leg(k, -924.5 + i * 14, 1186.2); } [[-948, 1175], [-948, 1184], [-937, 1175]].forEach(function (q) { leg(k, q[0], q[1]); });
      // lights in the ceiling's ribs, benches along the glass, seats at the railing between the great legs
      for (i = 0; i < 24; i++) k.box(-932.5 + i * 3.15, 1178.6, 0.14, 14.6, 13.55, 13.98, i % 3 ? 'pkSlate' : 'pkTeak', { plain: true, under: true }); for (i = 0; i < 5; i++) { bench(k, pk, -922 + i * 14, 1172.3, 6, 0, true); bench(k, pk, -924.4 + i * 14, 1185.2, 5, Math.PI, false); }
    }]
  });

  // ------------------------------------------------------------------ the Spur
  var NB = [-858.8, 1173.4, -840.2, 1175.3, -840.1, 1190.2, -858.8, 1179.2], SB = [-861.5, 1184.2, -856.3, 1185.1, -850.7, 1187.4, -840, 1193.5, -840, 1196.3, -844.5, 1198.5, -849.9, 1193.9, -854.4, 1190.1], B3 = [-830.8, 1182.6, -815.4, 1187.1, -815.4, 1189.3, -830.8, 1184.7], B4 = [-834.7, 1206.2, -815.6, 1212, -815.6, 1213.7, -834.7, 1207.9], PX = -826.6, PZ = 1198.9;
  put('spur', [-866, 1171, -807, 1216], { ground: [NB, SB, B3, B4].map(function (P) { return ['bed', TOP + 0.45 - 0.15, P, true]; }),
    things: function (S, p, L) {
      [NB, SB, B3, B4].forEach(function (P) { plants(S, P, TOP + 0.47); });
      [[-855.2, 1187.5], [-850.8, 1189.5], [-848.2, 1192.7], [-845, 1195.5], [-842, 1194.7], [-850, 1182.4], [-848.5, 1179.7], [-849.5, 1177.3], [-847.3, 1184.6], [-845.7, 1179.1], [-845.4, 1176.4], [-841.6, 1177.7], [-841.7, 1187.4], [-843.7, 1184], [-852.8, 1181.3], [-856.2, 1178], [-852.8, 1176.7]].forEach(function (q, i) { tree(S, p, ['pear', 'locust', 'cherry'][i % 3], q[0], q[1], TOP + 0.35, 5 + 2.4 * h(q[0], q[1])); });
      [[-858, 1182.2], [-848, 1187], [-838.8, 1186], [-838.8, 1200], [-832, 1204.5], [-817, 1210], [-811, 1200]].forEach(function (q) { L.push(q[0], TOP + 0.8, q[1], 1); });
    },
    build: [function (k, pk) {
      deck(k, [-859, 1171.2, -858.9, 1173.2, -840, 1175.1, -839.9, 1179.5, -831.1, 1182.2, -815.3, 1186.6, -809.1, 1186.6], [-859, 1187.6, -854.4, 1190.3, -849.9, 1194.1, -844.5, 1198.7, -841.1, 1201.6, -841, 1202.7, -834.9, 1202.8, -834.8, 1208.1, -824.7, 1211.2, -815.4, 1214, -815.3, 1202.6, -809.1, 1202.6]);
      rail(k, [-859, 1173.2, -840, 1175.1, -839.9, 1179.5, -831.1, 1182.2, -815.3, 1186.7, -809.1, 1186.7]); rail(k, [-859, 1187.5, -854.4, 1190.3, -849.9, 1194.1, -844.5, 1198.7, -841, 1201.7, -841, 1202.7, -834.9, 1202.8, -834.9, 1208.1, -824.7, 1211.2, -815.4, 1214, -815.4, 1202.6, -809.2, 1202.6, -809.2, 1190.6]);
      [NB, SB, B3, B4].forEach(function (P) { wall(k, P, TOP + 0.5); }); [[-841.5, 1177.5], [-857, 1175], [-841.5, 1184], [-857, 1187], [-842.5, 1191.5], [-835.6, 1205.3], [-811.5, 1189.6], [-813.3, 1209]].forEach(function (q) { leg(k, q[0], q[1]); });
    }, function (k, pk) {
      // steps of teak to sit on, their backs to the woods, faces to the avenue and the plinth
      [[-838.2, 1186.6, 7.6], [-838.2, 1198, 6.4]].forEach(function (b) { bench(k, pk, b[0], b[1], b[2], Math.PI / 2, true); k.box(b[0] + 0.95, b[1], b[2], 0.9, TOP, TOP + 0.2, 'pkTeak', { yaw: Math.PI / 2, plain: true }); k.solid(b[0] + 0.95, b[1], b[2] / 2, 0.45, TOP, TOP + 0.2, Math.PI / 2); });
      k.box(PX, PZ, 3.4, 3.4, TOP, TOP + 0.75, 'pkConc', { plain: true }); k.box(PX, PZ, 2.9, 2.9, TOP + 0.75, TOP + 1.15, 'pkConc', { plain: true }); k.solid(PX, PZ, 1.7, 1.7, TOP, TOP + 1.15);
      // the boat: four folds of hull on each side, the paper's point in the middle for a sail
      var y = TOP + 1.15, T = function (x, h, z) { return [PX + x * 1.25, y + h * 1.25, PZ + z * 1.25]; }, tri = function (a, b, c, s, n) { K.face(k, [a, b, c], s, n, true); };
      [-1, 1].forEach(function (s) {
        var a = T(1.2, 0, s * 0.42), b = T(-1.2, 0, s * 0.42), m = T(0, 1.3, s * 1.25), u = T(3.3, 1.95, 0), v = T(-3.3, 1.95, 0), p = T(0, 4.1, 0), g = T(0, 1.0, s * 0.42), r = T(1.75, 1.35, 0), l = T(-1.75, 1.35, 0);
        tri(a, b, m, 'pkRed', [0, 0, s]); tri(a, m, u, 'pkRed', [0, 0, s]); tri(b, m, v, 'pkRed', [0, 0, s]); tri(a, u, T(1.2, 0, 0), 'pkRed', [0, -1, s]); tri(b, v, T(-1.2, 0, 0), 'pkRed', [0, -1, s]); tri(p, g, r, 'pkCream', [0, 0, s]); tri(p, g, l, 'pkCream', [0, 0, s]);
        k.tube([u, m, v], 0.035, 4, 'pkCream');
      }); k.solid(PX, PZ, 2, 1.1, y, y + 4);
    }]
  });

  // ------------------------------------------------------------------ the bridge of trees along 30th Street, and the bridge of timber
  var WX0 = -809.1, WX1 = -714.6, mid = function (x) { return 1188.45 + (x + 812.8) * -4.1 / 95.4; }, TR = [[-1, -806, -720.8], [1, -806, -714.6]];
  function trough(t) { var s = t[0], a = t[1], b = t[2], c = 1.75 * s, d = 3.75 * s; return [a, mid(a) + c, b, mid(b) + c, b, mid(b) + d, a, mid(a) + d]; }
  put('spurwood', [-811, 1178, -712, 1196], { near: 230, ground: TR.map(function (t) { return ['bed', TOP + 0.6 - 0.15, trough(t), true]; }),
    things: function (S, p, L) { TR.forEach(function (t) { plants(S, trough(t), TOP + 0.62); for (var x = t[1] + 1.6, i = 0; x < t[2] - 1; x += 3.1 + 1.6 * h(x, t[0]), i++) tree(S, p, i % 4 ? 'pear' : 'locust', x, mid(x) + t[0] * (2.5 + 0.5 * h(x, 5)), TOP + 0.45, 5.2 + 3 * h(x, 9)); }); for (var x = WX0 + 5; x < WX1; x += 11) L.push(x, TOP + 0.75, mid(x) + 1.6, 1); },
    build: [function (k) {
      var n = 12, i, w = (WX1 - WX0) / n; for (i = 0; i < n; i++) { var a = WX0 + i * w, b = a + w, za = mid(a), zb = mid(b); K.face(k, [[a, TOP, za - 1.9], [b, TOP, zb - 1.9], [b, TOP, zb + 1.9], [a, TOP, za + 1.9]], 'pkConc', [0, 1, 0]); K.face(k, [[a, LOW, za - 1.9], [b, LOW, zb - 1.9], [b, LOW, zb + 1.9], [a, LOW, za + 1.9]], 'pkRust', [0, -1, 0]); k.solids.push({ x: (a + b) / 2, z: (za + zb) / 2, hx: w / 2 + 0.03, hz: 2.05, y0: LOW, y1: TOP, mat: 'stone' }); }
      TR.forEach(function (t) {   // the troughs, of steel that is left to rust: deep, narrower below
        var s = t[0], m = 8, l = (t[2] - t[1]) / m; for (var j = 0; j < m; j++) { var a = t[1] + j * l, b = a + l, q = function (x, c, y) { return [x, y, mid(x) + s * c]; };
          K.face(k, [q(a, 3.85, TOP + 0.72), q(b, 3.85, TOP + 0.72), q(b, 3.3, LOW - 0.35), q(a, 3.3, LOW - 0.35)], 'pkRust', [0, -0.2, s]); K.face(k, [q(a, 1.75, TOP), q(b, 1.75, TOP), q(b, 1.75, TOP + 0.72), q(a, 1.75, TOP + 0.72)], 'pkRust', [0, 0, -s]); K.face(k, [q(a, 1.75, LOW - 0.35), q(b, 1.75, LOW - 0.35), q(b, 3.3, LOW - 0.35), q(a, 3.3, LOW - 0.35)], 'pkRust', [0, -1, 0]);
          k.box((a + b) / 2, mid((a + b) / 2) + s * 1.8, l, 0.16, TOP + 0.72, TOP + 1.06, 'pkTeak', { yaw: 0.043, plain: true, under: true }); k.solid((a + b) / 2, mid((a + b) / 2) + s * 1.82, l / 2 + 0.05, 0.12, TOP, TOP + 1.08, 0.043); }
        [t[1], t[2]].forEach(function (x, i) { K.face(k, [[x, TOP + 0.72, mid(x) + s * 1.75], [x, TOP + 0.72, mid(x) + s * 3.85], [x, LOW - 0.35, mid(x) + s * 3.3], [x, LOW - 0.35, mid(x) + s * 1.75]], 'pkRust', [i ? 1 : -1, 0, 0]); });
      });
    }, function (k) {
      for (var i = 0; i < 6; i++) { var x = -803 + i * 16.6, z = mid(x), y = LOW - 0.35; [-1, 1].forEach(function (s) { k.tube([[x, 0, z + s * 0.35], [x, 3.2, z + s * 0.7], [x, y, z + s * 3]], [0.34, 0.3, 0.22], 6, 'pkRust'); }); k.box(x, z, 1.1, 1.9, 0, 0.45, 'pkConc', { plain: true }); k.solid(x, z, 0.5, 0.9, 0, 3.4); }
      rail(k, [WX0, mid(WX0) - 1.8, -806, mid(-806) - 1.8]); rail(k, [WX0, mid(WX0) + 1.8, -806, mid(-806) + 1.8]); rail(k, [-720.6, mid(-720) - 1.8, -719.8, mid(-720) - 1.8]); rail(k, [-715.4, mid(-715) - 1.8, WX1, mid(WX1) - 1.8, WX1, mid(WX1) + 1.8]);
    }]
  });
  var TX = -717.6, TZ0 = 1183.4, TZ1 = 1110.6, PN = 12, PL = (TZ0 - TZ1) / PN, HW = 2.15;
  put('spurtimber', [-723, 1080, -712, 1188], { near: 230,
    things: function (S, p, L) { for (var z = TZ0 - 4; z > TZ1; z -= 12) L.push(TX - 1.9, TOP + 0.9, z, 1); },
    build: [function (k) {   // two trusses with the walk between them: beams above and below, posts, braces that lean to and fro
      var zm = (TZ0 + TZ1) / 2, l = TZ0 - TZ1, i; [-1, 1].forEach(function (s) {
        var x = TX + s * (HW + 0.18); k.box(x, zm, 0.36, l, TOP - 1.15, TOP - 0.55, 'pkTeak', { plain: true, under: true }); k.box(x, zm, 0.36, l, TOP + 2.35, TOP + 2.95, 'pkTeak', { plain: true, under: true });
        for (i = 0; i <= PN; i++) { var z = TZ0 - i * PL; k.box(x, z, 0.3, 0.3, TOP - 0.55, TOP + 2.35, 'pkTeak', { plain: true }); if (i < PN) { var a = i % 2 ? TOP + 2.45 : TOP - 0.65, b = i % 2 ? TOP - 0.65 : TOP + 2.45, d = 0.17; [-0.14, 0.14].forEach(function (o) { K.face(k, [[x + o, a - d, z], [x + o, b - d, z - PL], [x + o, b + d, z - PL], [x + o, a + d, z]], 'pkTeak', [o, 0, 0]); }); [-d, d].forEach(function (o) { K.face(k, [[x - 0.14, a + o, z], [x + 0.14, a + o, z], [x + 0.14, b + o, z - PL], [x - 0.14, b + o, z - PL]], 'pkTeak', [0, o, 0]); }); } }
        [0.3, 0.55, 0.8].forEach(function (y) { k.tube([[TX + s * HW, TOP + y, TZ0], [TX + s * HW, TOP + y, TZ1]], 0.012, 3, 'pkSteel'); }); k.box(TX + s * (HW - 0.02), zm, 0.08, l, TOP + 1.02, TOP + 1.08, 'pkTeak', { plain: true, under: true }); k.solid(TX + s * (HW + 0.05), zm, 0.1, l / 2, TOP - 0.6, TOP + 2.9);
      });
      k.box(TX, zm, HW * 2, l, TOP - 0.5, TOP - 0.02, 'pkConc', { plain: true, under: 'pkTeak' }); k.solid(TX, zm + 0.4, HW, l / 2 + 0.9, TOP - 0.5, TOP - 0.01); for (i = 0; i <= PN; i++) k.box(TX, TZ0 - i * PL, HW * 2, 0.3, TOP - 0.95, TOP - 0.5, 'pkTeak', { plain: true, under: true });
      [1178, 1145].forEach(function (z) { [-1, 1].forEach(function (s) { k.tube([[TX, 0, z], [TX + s * 0.5, 3, z], [TX + s * 2.2, TOP - 1.1, z]], [0.42, 0.36, 0.26], 8, 'pkSteel'); }); k.box(TX, z, 1.6, 1.6, 0, 0.5, 'pkConc', { plain: true }); k.solid(TX, z, 0.7, 0.6, 0, 3.4); });
    }, function (k) {   // the landing at its uptown end, and the stairs down to the strip in the middle of the road
      var SX = -718.7, x0 = SX - 1.3, x1 = TX + HW + 0.3, z0 = TZ1, z1 = z0 - 2, w = 1.2, n = 52, r = 0.42, g = (TOP - 0.15) / n, i, s; k.box((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, 2, TOP - 0.4, TOP - 0.02, 'pkConc', { plain: true, under: true }); k.solid((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, 1, TOP - 0.4, TOP - 0.01);
      rail(k, [x0, z0, x0, z1]); rail(k, [SX + w + 0.1, z1, x1, z1, x1, z0]); leg(k, SX, z0 - 0.9);
      for (i = 0; i < n; i++) { var y = TOP - g * i, z = z1 - r * i; K.face(k, [[SX - w, y - g, z], [SX + w, y - g, z], [SX + w, y, z], [SX - w, y, z]], 'pkIron', [0, 0, -1]); K.face(k, [[SX - w, y - g, z], [SX + w, y - g, z], [SX + w, y - g, z - r], [SX - w, y - g, z - r]], 'pkConc', [0, 1, 0]); }
      var e = z1 - n * r; K.face(k, [[SX - w, TOP - 0.45, z1], [SX + w, TOP - 0.45, z1], [SX + w, 0.05, e + 0.6], [SX - w, 0.05, e + 0.6]], 'pkIron', [0, -1, -0.4]);
      k.solids.push({ x: SX, z: (z1 + e) / 2, hx: w + 0.1, hz: (z1 - e) / 2, y0: -0.5, y1: TOP, ramp: [0.15, TOP], yaw: 0, mat: 'stone' });
      for (s = -1; s < 2; s += 2) { var x = SX + s * (w + 0.05); K.face(k, [[x, TOP - 0.55, z1], [x, TOP + 0.05, z1], [x, 0.3, e], [x, 0, e], [x, 0, e + 0.6]], 'pkIron', [s, 0, 0], true); [0.35, 0.65, 1.05].forEach(function (y, i) { k.tube([[x, TOP + y, z1], [x, 0.15 + y, e]], i > 1 ? 0.035 : 0.014, i > 1 ? 5 : 3, i > 1 ? 'pkTeak' : 'pkIron'); }); for (i = 0; i <= 12; i++) { z = z1 + (e - z1) * i / 12; y = TOP + (0.15 - TOP) * i / 12; k.tube([[x, y, z], [x, y + 1.05, z]], 0.025, 4, 'pkIron'); } k.solids.push({ x: x, z: (z1 + e) / 2, hx: 0.06, hz: (z1 - e) / 2, y0: -0.5, y1: TOP + 1.05, ramp: [1.2, TOP + 1.05], yaw: 0, mat: 'metal' }); }
    }]
  });
})();
