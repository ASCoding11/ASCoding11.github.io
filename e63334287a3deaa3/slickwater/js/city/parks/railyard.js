/*
 * The High Line's last half mile: from 30th Street west along the rail yards, round their corner by the river and down to the street at 34th. Here
 * the old railway was left as it was found: a plain path, the rails still in their gravel, and whatever seeded itself. Its line is OpenStreetMap's.
 * Below it lie the yards between 11th and 12th Avenue, where the commuter trains wait for the evening: tracks, silver trains, a wall and a fence.
 * (In the real city 11th Avenue passes a storey above the tracks, which run on under it; here the yard lies at the street's own height and ends at a wall.)
 */
(function () {
  'use strict';
  var K = RP.Parks, P = RP.Pool, X = RP.Furniture.geo, box = X.box, lv = X.lv, L = P.LAYER, TOP = 8.9, HW = 4.7, N = 5, A = [], tot = 0, i, j;
  function h(a, b) { var s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); }
  var LINE = [[-934.2, 1202.6], [-941, 1196.8], [-948, 1191.2], [-956, 1185.4], [-965.5, 1181.2], [-978, 1179.6], [-1000, 1179], [-1075, 1179.4], [-1170, 1179.8], [-1259.3, 1180.4], [-1268.6, 1179.7], [-1280.2, 1177.6], [-1293.9, 1172.7], [-1308.1, 1165], [-1320.2, 1156.3], [-1331.8, 1145], [-1340.8, 1132.4], [-1348, 1117.4], [-1352.8, 1103], [-1355, 1087], [-1355.6, 1051.6], [-1355.5, 988],
    [-1353.9, 972.1], [-1349.9, 959.7], [-1343.9, 946.1], [-1335, 933.1], [-1323.3, 920.6], [-1309.1, 910.2], [-1293.6, 902.5], [-1275.9, 897.4], [-1260.6, 896.4], [-1244, 898], [-1229.1, 900.8]];
  for (i = 0; i + 1 < LINE.length; i++) { var a = LINE[i], b = LINE[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 4)); for (j = 0; j < n; j++) { var t = j / n; A.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 0, 0, tot + l * t]); } tot += l; }
  A.push([-1229.1, 900.8, 0, 0, tot]);
  A.forEach(function (o, i) { var p = A[Math.max(0, i - 1)], q = A[Math.min(A.length - 1, i + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]); o[2] = (q[0] - p[0]) / l; o[3] = (q[1] - p[1]) / l; });
  function pt(o, c) { return [o[0] + o[3] * c, o[1] - o[2] * c]; }
  // the deck goes down to the street over its last 190 m, at the slope of a ramp
  function high(d) { var t = (tot - d) / 190; return t >= 1 ? TOP : 0.17 + (TOP - 0.17) * Math.max(0, t); }
  function road(o) { return o[0] > -1119 && o[0] < -1090 && o[1] > 1150 || o[1] > 956 && o[1] < 972; }   // (no legs in 11th Avenue, nor in 33rd Street)
  var way = K.lineWalk; K.lineWalk = function () { var q = []; A.forEach(function (o, i) { if (!i) return; var e = A[i - 1]; [0.5, 1].forEach(function (t) { var m = pt([e[0] + (o[0] - e[0]) * t, e[1] + (o[1] - e[1]) * t, o[2], o[3]], PATH); m.push(high(e[4] + (o[4] - e[4]) * t) + 0.05); q.push(m); }); }); return q.reverse().concat(way()); };
  var PATH = 1.5, RAIL = -1.75;   // the path's middle on one side of the deck, the old track's on the other
  // (+: towards the street and the river, -: towards the yards)
  var WILD = [['pkgrass', 0.4, 0.95], ['tuft', 0.25, 1.3], ['pkcone', 0.12, 1], ['fern', 0.05, 0.8], ['bedYellow', 0.06, 0.7], ['bedWhite', 0.05, 0.7], ['pkgrass', 0.07, 1.25]];
  for (i = 0; i < N; i++) (function (part) {
    var lo = Math.floor((A.length - 1) * part / N), hi = Math.floor((A.length - 1) * (part + 1) / N), Q = A.slice(lo, hi + 1), x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9, B;
    Q.forEach(function (o) { x0 = Math.min(x0, o[0] - 7); x1 = Math.max(x1, o[0] + 7); z0 = Math.min(z0, o[1] - 7); z1 = Math.max(z1, o[1] + 7); }); B = [Math.floor(x0), Math.floor(z0), Math.ceil(x1), Math.ceil(z1)];
    function piece(k, pk, o, e, i) {
      var y = high(o[4]), f = high(e[4]), l = Math.hypot(e[0] - o[0], e[1] - o[1]), yaw = Math.atan2(e[0] - o[0], e[1] - o[1]), low = y < 3.2, door = o[0] < -939 && o[0] > -953 && o[1] > 1180, at = function (q, c, h) { var p = pt(q, c); return [p[0], h, p[1]]; };
      var strip = function (c0, c1, h, s) { K.face(k, [at(o, c0, y + h), at(o, c1, y + h), at(e, c1, f + h), at(e, c0, f + h)], s, [0, 1, 0]); };
      strip(-HW, PATH - 1.5, door ? 0.05 : 0.02, door ? 'pkPath' : 'pkGrit');   // (door: here the Spur's passage opens, spur.js: no railing, no rails, no plants)
      strip(PATH - 1.5, PATH + 1.5, 0.05, 'pkPath'); strip(PATH + 1.5, HW, 0.02, 'pkGrit');
      if (!low) K.face(k, [at(o, -HW, y - 1.5), at(o, HW, y - 1.5), at(e, HW, f - 1.5), at(e, -HW, f - 1.5)], 'pkIron', [0, -1, 0]);
      [-1, 1].forEach(function (s) {   // girders with their ribs, legs, railings
        var nn = [o[3] * s, 0, -o[2] * s], g0 = low ? 0 : y - 1.5, g1 = low ? 0 : f - 1.5; var lip = door && s < 0 ? 0.02 : 0.16; K.face(k, [at(o, s * HW, g0), at(e, s * HW, g1), at(e, s * HW, f + lip), at(o, s * HW, y + lip)], low ? 'pkConc' : 'pkIron', nn, true);
        if (!low) { var r = at(o, s * (HW + 0.06), 0); k.box(r[0], r[2], 0.16, 0.12, y - 1.5, y + 0.14, 'pkIron', { yaw: yaw, plain: true }); if (i % 4 === 0 && !road(o)) { r = at(o, s * 3.6, 0); k.box(r[0], r[2], 0.42, 0.42, 0, y - 1.5, 'pkIron', { yaw: yaw, plain: true, top: null }); k.solid(r[0], r[2], 0.22, 0.22, 0, y - 1.5, yaw); } }
        if (door && s < 0) return; var c = s * (HW - 0.12); k.tube([at(o, c, y), at(o, c, y + 1.14)], 0.03, 4, 'pkIron'); k.tube([at(o, c, y + 1.14), at(e, c, f + 1.14)], 0.04, 5, 'pkSteel'); [0.3, 0.58, 0.86].forEach(function (u) { k.tube([at(o, c, y + u), at(e, c, f + u)], 0.012, 3, 'pkIron'); });
        var q = pt(o, c), w = pt(e, c); k.solid((q[0] + w[0]) / 2, (q[1] + w[1]) / 2, 0.06, l / 2 + 0.05, low ? 0 : Math.min(y, f), Math.max(y, f) + 1.1, yaw);
        // the old rails, on their sleepers
        if (door) return; c = RAIL + s * 0.75; K.face(k, [at(o, c - 0.035, y + 0.17), at(o, c + 0.035, y + 0.17), at(e, c + 0.035, f + 0.17), at(e, c - 0.035, f + 0.17)], 'pkRust', [0, 1, 0]); K.face(k, [at(o, c + 0.035, y), at(e, c + 0.035, f), at(e, c + 0.035, f + 0.17), at(o, c + 0.035, y + 0.17)], 'pkRust', [o[3], 0, -o[2]], true);
      });
      for (var j = 0; j < 5 && !door; j++) { var t = (j + 0.5) / 5, m = pt([o[0] + (e[0] - o[0]) * t, o[1] + (e[1] - o[1]) * t, o[2], o[3]], RAIL); k.box(m[0], m[1], 2.35, 0.21, y + (f - y) * t, y + (f - y) * t + 0.07, 'pkSleeper', { yaw: yaw, plain: true }); }
      k.solids.push({ x: (o[0] + e[0]) / 2, z: (o[1] + e[1]) / 2, hx: HW, hz: l / 2 + 0.25, y0: low ? 0 : Math.min(y, f) - 1.5, y1: Math.max(y, f) + 0.04, ramp: [y + 0.04, f + 0.04], yaw: yaw, mat: 'stone' });
      if (i % 12 === 5) {   // a bench of old timber
        var p = pt(o, PATH + 1.25); k.box(p[0], p[1], 0.5, 2.6, y + 0.34, y + 0.47, 'pkSleeper', { yaw: yaw, plain: true, under: true }); [-1, 1].forEach(function (s) { k.box(p[0] + Math.sin(yaw) * s, p[1] + Math.cos(yaw) * s, 0.42, 0.2, f - 0.2, y + 0.34, 'pkSleeper', { yaw: yaw, plain: true }); }); k.solid(p[0], p[1], 0.26, 1.3, y, y + 0.47, yaw); pk.kitSeats.push([p[0], y, p[1], yaw - Math.PI / 2]);
      }
    }
    K.add('highwest' + part, { box: B, near: 220, J: { b: B, g: [], l: [], t: [], e: [], p: {}, s: [], n: [], r: [] }, gate: 1,
      things: function (S, p, Lm) {
        Q.forEach(function (o, i) {
          var y = high(o[4]) + 0.03, e = Q[i + 1], door = o[0] < -939 && o[0] > -953 && o[1] > 1180; if (!e) return;
          for (var j = 0; j < 17; j++) { var r = h(o[4] + j * 3.3, j * 7.1), c = j < 6 ? RAIL + (r - 0.5) * 1.2 : j < 11 ? -HW + 0.25 + r * 1.25 : j < 13 ? PATH - 1.75 - r * 0.35 : PATH + 1.7 + r * 1.2, d = h(j, o[4]), x = o[0] + (e[0] - o[0]) * d + o[3] * c, z = o[1] + (e[1] - o[1]) * d - o[2] * c, u = h(Math.floor(o[4] / 9) + (j < 6 ? 3 : 8), 5) * 0.6 + r * 0.4, n = 0; if (h(x, z) < 0.2 || door && c < PATH) continue; while (n < WILD.length - 1 && u > WILD[n][1]) { u -= WILD[n][1]; n++; } var s = WILD[n][2] * (0.6 + 0.5 * h(z, x)) * (j < 6 ? 0.75 : 1); S.add(WILD[n][0], x, high(o[4] + (e[4] - o[4]) * d) + 0.02, z, r * 40, s, s, P.tint(0.95 + 0.3 * h(x, 2), 0.95, 0.8)); }
          if (i % 7 === 3) { var q = pt(o, PATH - 1.4); Lm.push(q[0], y + 0.9, q[1], 1); }
          if (h(o[4], 3) < 0.1 && y > 5 && !door) { q = pt(o, -HW + 0.9); RP.Flora.addTree(S, 'cherry', q[0], y, q[1], r * 6, 2.8 + h(o[4], 4) * 1.4, 1); }
        });
      },
      build: Q.map(function (o, a) { return a % 5 ? null : a; }).filter(function (a) { return a !== null && a < Q.length - 1; }).map(function (a) { return function (k, pk) { for (var i = a; i < a + 5 && i + 1 < Q.length; i++) piece(k, pk, Q[i], Q[i + 1], lo + i); }; })
    });
  })(i);
  // nothing of the street's comes up through the deck
  function over(x, z) { if (x > -940 || z > 1192 || z < 885) return false; for (var i = 0; i < A.length; i++) { var o = A[i], a = x - o[0], b = z - o[1]; if (a * a + b * b < 46 && high(o[4]) > 0.5) return true; } return false; }
  RP.City.on('tile', function (t) { if (!t.props || t.x0 > -940 || t.x0 + 256 < -1365 || t.z0 > 1192 || t.z0 + 256 < 885) return; var B = t.props[0], l = [], i, j; if (!B || B.length % 6) return; for (i = 0; i < B.length; i += 6) if (!over(B[i], B[i + 2])) for (j = 0; j < 6; j++) l.push(B[i + j]); if (l.length < B.length) t.props[0] = new B.constructor(l); });

  // ------------------------------------------------------------------ the yards
  var YB = [-1346, 978, -1118, 1119], X0 = -1314, X1 = -1121.5, Z0 = 984, GAP = 5.05, TR = 26, CAR = 25.9;
  var STEEL = [0.5, 0.515, 0.53], DARK = [0.02, 0.022, 0.026], BALLAST = [0.115, 0.105, 0.095], TIE = [0.075, 0.06, 0.048], RUST = [0.2, 0.125, 0.085], GREY = [0.13, 0.135, 0.14], YEL = [0.55, 0.36, 0.03];
  var models = K.models; K.models = function () { var q = RP.R.qname, m = q === 'high' ? 1.4 : q === 'low' ? 0.6 : 1; return models().concat([function () {
    P.model('pktrack', { levels: lv(3, function (g, l) {   // six metres of it, along x
      if (l < 2) for (var i = 0; i < (l ? 5 : 10); i++) box(g, -2.7 + i * (l ? 1.2 : 0.6), 0, 0, l ? 0.3 : 0.22, 0.07, 2.5, TIE, 'wood', { skip: l ? 'blrfk' : 'b' }, L.boards, 1); else box(g, 0, 0, 0, 6, 0.05, 2.3, [0.05, 0.043, 0.037], 'dull', { skip: 'blrfk' });
      [-0.7175, 0.7175].forEach(function (z) { box(g, 0, 0.05, z, 6, 0.14, l > 1 ? 0.16 : 0.08, l > 1 ? [0.36, 0.33, 0.3] : [0.42, 0.39, 0.36], 'galv', { skip: l > 1 ? 'blrfk' : 'blr' }); }); if (!l) box(g, 0, 0.09, -1.15, 6, 0.1, 0.09, RUST, 'dull', { skip: 'blr' });
    }), lines: [18 * m, 45 * m, 420 * m], rad: 3.4, cy: 0.1, cast: -1 });
    P.model('pkpane', { levels: lv(1, function (g, l, gl) { box(gl, 0, 0, 0, 1, 1, 0.02, [0.55, 0.62, 0.62], 'gloss', { skip: 'tblrk' }); }), lines: [160 * m], rad: 1.3, cy: 0.5, cast: -1 });   // a clear pane, a metre by a metre: size it (highline.js)
    P.model('pktrain', { levels: lv(3, function (g, l) {   // a silver commuter car, 25.9 m, along x
      var W = 3.05, H = 3.72, Y = 0.95, i, z; box(g, 0, Y, 0, 25.4, H - Y - 0.35, W, STEEL, 'galv', { skip: l > 1 ? 'b' : '' }); box(g, 0, H - 0.35, 0, 25.3, 0.28, W - 0.5, [0.4, 0.41, 0.42], 'galv', { skip: 'b' });
      [-1, 1].forEach(function (s) { z = s * (W / 2 + 0.012);
        box(g, 0, 2.02, z, 24.6, 0.78, 0.02, DARK, 'gloss', { skip: l ? 'tblr' + (s > 0 ? 'k' : 'f') : 'b' });
        if (l < 2) { [-6.6, 6.6].forEach(function (x) { box(g, x, Y + 0.06, z + s * 0.012, 1.35, 1.95, 0.02, [0.36, 0.375, 0.39], 'galv', { skip: 'b' }); box(g, x, 2.05, z + s * 0.026, 1.02, 0.7, 0.01, DARK, 'gloss', { skip: 'tblr' }); }); if (!l) for (i = 0; i < 5; i++) box(g, 0, Y + 0.14 + i * 0.17, z, 25.2, 0.035, 0.03, [0.4, 0.41, 0.42], 'galv', { skip: 'lr' }); }
        box(g, s * 12.72, Y + 0.05, 0, 0.05, 2.5, 2.7, GREY, 'dull', { skip: 'b' }); if (l < 2) { box(g, s * 12.76, 1.95, 0.0, 0.03, 0.95, 2.2, DARK, 'gloss', { skip: 'b' }); box(g, s * 12.76, Y + 0.1, 0, 0.03, 0.34, 2.5, YEL, 'paint', { skip: 'b' }); }
        box(g, s * 9.1, 0.32, 0, 2.9, 0.64, 2.5, DARK, 'dull', { skip: 'b' }); if (!l) [-1.05, 1.05].forEach(function (x) { [-0.95, 0.95].forEach(function (c) { box(g, s * 9.1 + x, 0.2, c * 1.0, 0.84, 0.84, 0.14, RUST, 'steel', { skip: 'b' }); }); });
      });
      if (l < 2) { box(g, 0, 0.42, 0, 9, 0.55, 2.3, DARK, 'dull', {}); [-7.5, 0, 7.5].forEach(function (x) { box(g, x, H - 0.09, 0, 2.6, 0.2, 1.5, [0.3, 0.31, 0.32], 'galv', { skip: 'b' }); }); }
    }), lines: [24 * m, 75 * m, 560 * m], rad: 13.2, cy: 1.9, cast: q === 'low' ? -1 : 2 });
  }]); };
  // which stand there: whole trains of five to seven cars, about two tracks in three taken
  var TRAINS = []; for (i = 0; i < TR; i++) { var free = i % 5 === 3 || h(i, 1.7) < 0.08, cars = 5 + Math.floor(h(i, 9.1) * 2.99); if (!free) TRAINS.push([i, cars, X1 - 6 - h(i, 4.4) * Math.max(0, X1 - X0 - 10 - cars * CAR)]); }
  K.add('westyard', { box: YB, near: 420, J: { b: YB, g: [], l: [], t: [], e: [], p: {}, s: [], n: [], r: [] }, gate: 1, ground: [['ballast', 0.03, [YB[0] + 1, YB[1] + 1, YB[2] - 1, YB[1] + 1, YB[2] - 1, YB[3] - 1, YB[0] + 1, YB[3] - 1]]],
    things: function (S, p) {
      for (var i = 0; i < TR; i++) for (var x = X0 + 3; x < X1; x += 6) S.add('pktrack', x, 0.18, Z0 + i * GAP, 0);
      TRAINS.forEach(function (t) { var z = Z0 + t[0] * GAP; for (var c = 0; c < t[1]; c++) S.add('pktrain', t[2] - (c + 0.5) * CAR, 0.33, z, 0, 1, 1, P.tint(0.92 + 0.12 * h(c, t[0]), 0.93 + 0.1 * h(c, t[0]), 0.95 + 0.08 * h(c, t[0]))); K.solid(p, { x: t[2] - t[1] * CAR / 2, z: z, hx: t[1] * CAR / 2, hz: 1.55, y0: 0, y1: 4.05, mat: 'metal' }); });
      // the fence on the wall, all the way round
      [[YB[0], YB[1], YB[2], YB[1]], [YB[0], YB[3], YB[2], YB[3]], [YB[2], YB[1], YB[2], YB[3]], [YB[0], YB[1], YB[0], YB[3]]].forEach(function (e) { var l = Math.hypot(e[2] - e[0], e[3] - e[1]), n = Math.round(l / 3), i; for (i = 0; i < n; i++) S.add('pklink', e[0] + (e[2] - e[0]) * (i + 0.5) / n, 1.05, e[1] + (e[3] - e[1]) * (i + 0.5) / n, e[0] === e[2] ? Math.PI / 2 : 0, l / n / 3, 0.75); K.solid(p, { x: (e[0] + e[2]) / 2, z: (e[1] + e[3]) / 2, hx: Math.max(0.14, (e[2] - e[0]) / 2), hz: Math.max(0.14, (e[3] - e[1]) / 2), y0: 0, y1: 3.3, mat: 'stone' }); });
    },
    build: [function (k) {
      var cx = (YB[0] + YB[2]) / 2, cz = (YB[1] + YB[3]) / 2, w = YB[2] - YB[0], d = YB[3] - YB[1], i;
      [[cx, YB[1], w + 0.28, 0.28], [cx, YB[3], w + 0.28, 0.28], [YB[0], cz, 0.28, d], [YB[2], cz, 0.28, d]].forEach(function (b) { k.box(b[0], b[1], b[2], b[3], 0, 1.05, 'pkConc', { plain: true }); });
      for (i = 0; i < TR; i++) { var z = Z0 + i * GAP; k.box(X1 + 0.5, z, 0.5, 2.2, 0.15, 1.05, 'pkRust', { plain: true }); k.box(X1 + 0.2, z, 0.12, 2.4, 0.75, 1.1, 'pkRed', { plain: true, under: true }); }
      [[-1316.5, 1040], [-1222, 981], [-1222, 1115.5], [-1318, 1112]].forEach(function (m) { k.tube([[m[0], 0, m[1]], [m[0], 21, m[1]]], 0.17, 7, 'pkSteel'); k.box(m[0], m[1], 2.6, 0.5, 20.6, 21.1, 'pkSteel', { plain: true, under: true }); k.solid(m[0], m[1], 0.2, 0.2, 0, 21); });
    }]
  });
})();
