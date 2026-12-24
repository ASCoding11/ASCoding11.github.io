/*
 * Where the streets go down into the road tunnels (RP.Ramps): real slopes between concrete walls, down to a barred gate with the lit tube behind it. All shut tonight.
 * Lines and depths from the laser scan of 2017; the city here is flat, so a depth is measured from the street beside it.
 *
 *   One entry a ramp: R its cross-sections from the street down to the portal, each [x, z of the left edge, x, z of the right edge, height] (left and right as you drive down)
 *     F  more street at height 0 round its top: the islands the City's map shows there, over what is roadway in life · G  lawn beside it · T  its trees: kind, x, z, height · med: where the wall between the two roadways runs (0 left edge, 1 right edge; null none)
 *     B  which stretches (from section i to i + 1) run under a street that goes on over them · meds: walls between roadways, [where, from section, to section] · pier: where one stands in the portal
 *     lines: [where, metres right, width, white 0 or yellow 1, dashed, from, to], if not the usual ones · mouth: the name here.js knows the tunnel by
 *     rail: colour of the pipe on the walls · name, sub: the sign over the portal · deep: how far you see into the tube
 *   The digging: cuts.js. Tests: tests/ramps-check.js
 */
(function () {
  'use strict';
  var Y = RP.Yard, S = RP.Shape, mk = Y.make, box = mk.box, bar = mk.bar, sc = mk.sc, PI = Math.PI, TOP = 0.15, UP = 1.0, TH = 0.4, HI = 4.15, O = RP.Ramps = {};
  var UN = -1.35, CON = Y.rgb('#a39f94'), TILE = Y.rgb('#cfcbbd'), GIRD = Y.rgb('#54524c'), YEL = Y.rgb('#c79a2e'), WHI = Y.rgb('#c9c7be'), TAR = [0.05, 0.05, 0.052], SOOT = [0.012, 0.012, 0.013], RED = [1, 0.06, 0.04], WARM = [1, 0.86, 0.62];
  var ALL = O.list = [
    // First Avenue under the United Nations: in at 41st Street, out at 47th
    { id: 'un42', R: [[1640.8, 306, 1658.6, 306, 0], [1640.8, 299, 1658.6, 299, -0.4], [1640.8, 290, 1658.6, 290, -1.2], [1640.8, 280, 1658.6, 280, -2.1], [1640.8, 270, 1658.6, 270, -3.0], [1640.8, 260, 1658.6, 260, -4.0], [1640.8, 252.6, 1658.6, 252.6, -4.8]],
      F: [[[1639.4, 306], [1660.4, 306], [1660.4, 326], [1639.4, 326]]], med: 0.5, rail: '#8b9092', name: 'FIRST AVENUE TUNNEL', sub: '42 ST TO 47 ST', deep: 44 },
    { id: 'un47', R: [[1662.2, -232, 1640.6, -232, 0], [1662.2, -221, 1640.6, -221, -0.4], [1662.2, -210, 1640.6, -210, -1.05], [1662.2, -200, 1640.6, -200, -1.95], [1662.2, -190, 1640.6, -190, -2.9], [1662.2, -180, 1640.6, -180, -3.9], [1662.2, -166.9, 1640.6, -166.9, -5.1]],
      F: [[[1640, -252], [1664.4, -252], [1664.4, -232], [1640, -232]], [[1639.6, -264.5], [1648.9, -264.5], [1648.9, -252], [1639.6, -252]], [[1656.2, -266], [1664.4, -266], [1664.4, -252], [1656.2, -252]]], med: 0.5, rail: '#8b9092', name: 'FIRST AVENUE TUNNEL', sub: '42 ST TO 47 ST', deep: 44 },
    // the Queens-Midtown Tunnel. Its way out: from the portal under the approach street and under Second Avenue up to 37th. (In life one lane more leaves it for 36th under the house on the corner)
    { id: 'qmout', R: [[1302, 645.4, 1302, 661.6, 0], [1314, 645.4, 1314, 661.6, -0.7], [1326, 645.4, 1326, 661.8, -1.5], [1338, 645.4, 1338, 663.4, -2.3], [1348, 645.4, 1348, 666.6, -2.95], [1358, 645.4, 1358, 670.8, -3.5], [1370, 645.4, 1370, 671.4, -4.05], [1382, 645.4, 1382, 671.4, -4.6], [1394, 645.4, 1394, 671.4, -5.15], [1406.4, 645.4, 1406.4, 671.4, -5.75], [1437, 645.4, 1437, 671.4, -7.0],
      [1450, 645.4, 1450, 671.2, -7.1], [1464, 645.6, 1464, 671, -7.15], [1478, 646, 1478, 670.4, -7.25], [1492, 647.4, 1492, 669.6, -7.3], [1519, 650, 1519, 666.4, -7.6], [1530, 650, 1530, 666.2, -7.9], [1541, 648.4, 1541.6, 665, -8.3], [1549.5, 646.4, 1552, 662.8, -8.7], [1557.5, 644.8, 1565, 658, -9.0]],
      F: [[[1274, 638], [1302, 638], [1302, 661.6], [1288, 661.6]]], B: [9, 14], med: null, meds: [[0.31, 5, 9], [0.6, 5, 9]], pier: 0.5, lines: [[0, 0.45, 0.12, 0, 0, 0, 19], [1, -0.45, 0.12, 1, 0, 0, 19], [0.31, -0.6, 0.12, 0, 0, 5, 9], [0.31, 0.6, 0.12, 1, 0, 5, 9], [0.6, -0.6, 0.12, 0, 0, 5, 9], [0.6, 0.6, 0.12, 1, 0, 5, 9], [0.155, 0, 0.12, 0, 1, 5, 9], [0.455, 0, 0.12, 0, 1, 5, 9], [0.8, 0, 0.12, 0, 1, 5, 9], [0.33, 0, 0.12, 0, 1, 0, 5], [0.66, 0, 0.12, 0, 1, 0, 5], [0.25, 0, 0.12, 0, 1, 9, 19], [0.48, 0, 0.12, 0, 0, 9, 19], [0.52, 0, 0.12, 0, 0, 9, 19], [0.75, 0, 0.12, 0, 1, 9, 19]],
      rail: '#5d6f68', name: 'QUEENS MIDTOWN TUNNEL', sub: 'NO ENTRY', deep: 40 },
    // and its way in, from 36th Street round the lawn and down toward First Avenue
    { id: 'qmin', R: [[1520, 670.5, 1520, 703, 0], [1530, 673.3, 1530, 702.8, -0.6], [1540, 676.8, 1540, 702.6, -1.25], [1550, 679, 1552, 702.5, -1.85], [1560, 680, 1565, 702.2, -2.45], [1570, 679.7, 1576, 701, -3.0], [1579, 677.8, 1587, 697.4, -3.5], [1588, 674, 1597, 692, -4.0], [1597, 668.6, 1607, 684.8, -4.5], [1605, 661.8, 1616, 675.5, -4.95], [1613, 654.2, 1625, 665, -5.3], [1621.5, 645.5, 1633, 655, -5.6]],
      F: [], G: [[[1569, 646], [1620.4, 645.6], [1612.2, 654.2], [1604.2, 661.6]], [[1569, 646], [1604.2, 661.6], [1596.4, 668.2], [1587.6, 673.4]], [[1569, 646], [1587.6, 673.4], [1578.8, 677.2], [1569.6, 679.1]], [[1566.6, 658.4], [1569, 658], [1569.6, 679.1], [1560, 679.4]], [[1530, 667], [1541.6, 666], [1560, 679.4], [1550, 678.4]], [[1541.6, 666], [1552, 663.6], [1566.6, 658.4], [1560, 679.4]], [[1580, 704.6], [1588.6, 698.4], [1598.6, 693], [1635.6, 704.6]], [[1598.6, 693], [1608.4, 686.2], [1617.4, 676.6], [1635.6, 704.6]], [[1617.4, 676.6], [1626.4, 666.2], [1634.2, 656.6], [1635.6, 704.6]]],
      T: 'plane,1574,649,17 oak,1585,650,15 plane,1596,649.5,18 oak,1607,650,14 locust,1579,659,13 plane,1591,661,16 oak,1572,670,14 locust,1583,669,12 locust,1553,670,11 locust,1564,666,12 plane,1604,697,17 oak,1614,691,15 plane,1624,680,18 oak,1625,693,16 plane,1632,670,15 locust,1595,700,12 oak,1616,701,14', med: null, pier: 0.5, lines: [[0, 0.45, 0.12, 1, 0, 0, 11], [1, -0.45, 0.12, 0, 0, 0, 11], [0.25, 0, 0.12, 0, 1, 0, 11], [0.5, 0, 0.12, 0, 1, 0, 11], [0.75, 0, 0.12, 0, 1, 0, 11]], rail: '#5d6f68', name: 'QUEENS MIDTOWN TUNNEL', sub: 'QUEENS · LONG ISLAND', deep: 34, mouth: 'midtown' }
  ];
  function mix(a, b, t) { return a + (b - a) * t; }
  // a point o of the way from the left edge to the right one, at section i (it may lie between two); out: metres further to the right
  function sec(c, i, o, out) { var k = Math.min(c.R.length - 2, Math.floor(i)), t = i - k, a = c.R[k], b = c.R[k + 1], xl = mix(a[0], b[0], t), zl = mix(a[1], b[1], t), xr = mix(a[2], b[2], t), zr = mix(a[3], b[3], t), w = Math.hypot(xr - xl, zr - zl), f = o + (out || 0) / w; return [mix(xl, xr, f), mix(a[4], b[4], t), mix(zl, zr, f), w]; }
  // the two ends of a stretch under a street: how wide, which way is right and which way is in, seen from outside
  function ends(c, i) { function one(q, s) { var x = q[2] - q[0], z = q[3] - q[1], w = Math.hypot(x, z); return { w: w, r: [x / w * s, z / w * s], d: [z / w * s, -x / w * s] }; } var a = one(c.R[i], 1), b = one(c.R[i + 1], -1); return { w0: a.w, r0: a.r, d0: a.d, w1: b.w, r1: b.r, d1: b.d }; }
  ALL.forEach(function (c) {
    var R = c.R, n = R.length, a = R[0], e = R[n - 1], ml = [(e[0] + e[2]) / 2, (e[1] + e[3]) / 2], w = Math.hypot(e[2] - e[0], e[3] - e[1]), r = [(e[2] - e[0]) / w, (e[3] - e[1]) / w]; c.w = w; c.n = n; c.end = { x: ml[0], z: ml[1], y: e[4], r: r, d: [r[1], -r[0]] };   // (r: to the right, d: on into the tube)
    if (c.med != null) { c.pier = c.med; c.meds = [[c.med, 0, n - 1]]; } c.meds = c.meds || []; c.over = {}; (c.B || []).forEach(function (i) { c.over[i] = true; });
    c.Q = []; c.C = []; for (var i = 0; i + 1 < n; i++) { var p = R[i], q = R[i + 1]; (c.over[i] ? c.C : c.Q).push(['r', [p[0], p[1], p[4]], [p[2], p[3], p[4]], [q[2], q[3], q[4]], [q[0], q[1], q[4]]]); } (c.F || []).forEach(function (f) { c.Q.push(['r'].concat(f.map(function (p) { return [p[0], p[1], 0]; }))); }); (c.G || []).forEach(function (f) { c.Q.push(['g'].concat(f.map(function (p) { return [p[0], p[1], TOP]; }))); });
    var g = Math.atan2(c.end.d[1], c.end.d[0]) * 180 / PI; g = (g % 180 + 180) % 180; if (g > 91) g -= 90; c.turn = Math.min(255, Math.round(g * 2.8));
    var D = c.end.d, L = c.deep; c.lid = [[[e[0], e[1]], [e[2], e[3]], [e[2] + D[0] * L, e[3] + D[1] * L], [e[0] + D[0] * L, e[1] + D[1] * L]]]; RP.Cuts.add(c); void a;
  });

  // where the wall lamps are: [section, side]
  function packs(c) { var l = [], i, run = 0; for (i = 0; i + 1 < c.n; i++) { var a = sec(c, i, 0.5), b = sec(c, i + 1, 0.5); run += Math.hypot(b[0] - a[0], b[2] - a[2]); if (run > 17 && !c.over[i] && (a[1] + b[1]) / 2 < -2.4) { run = 0; l.push([i + 0.5, 0], [i + 0.5, 1]); } } return l; }

  // ------------------------------------------------------------------ walls, median, portal, tube: one model a ramp
  function build(c, far) {
    return function (g) {
      var X = c.x, Z = c.z, con = mk.scan('concrete'), tar = mk.scan('asphalt'), k = 1 / RP.Scans.size('concrete'), N = c.n - 1, E = c.end, i, j, s;
      function P(i, o, out, y) { var q = sec(c, i, o, out); return [q[0] - X, (y == null ? q[1] : y) - TOP, q[2] - Z]; }          // y: its height, or (null) the roadway's
      function Q(u, v, y) { return [E.x + E.r[0] * u + E.d[0] * v - X, y - TOP, E.z + E.r[1] * u + E.d[1] * v - Z]; }           // u to the right of the portal's middle, v into the tube
      function len(i0, i1, o) { var a = sec(c, i0, o), b = sec(c, i1, o); return Math.hypot(b[0] - a[0], b[2] - a[2]); }
      function up(p, h) { return [p[0], p[1] + h, p[2]]; }
      function face(a, b, d, e, col, uv, m, l) { S.panel(g, a, b, d, e, col, m || 'stone', l === undefined ? con : l || undefined, uv); }
      // ---- the two walls, cast in lengths of about five metres
      [0, 1].forEach(function (o) {
        var sg = o ? 1 : -1, run = 0; function strip(i0, i1, out0, y0, out1, y1, col, uv, m) { var a = P(i0, o, sg * out0, y0[0]), b = P(i1, o, sg * out0, y0[1]), d = P(i1, o, sg * out1, y1[1]), e = P(i0, o, sg * out1, y1[0]); if (o) face(b, a, e, d, col, uv && [uv[2], uv[1], uv[0], uv[3]], m); else face(a, b, d, e, col, uv, m); }
        for (i = 0; i < N; i++) {
          var l = len(i, i + 1, o), n = far ? 1 : Math.max(1, Math.round(l / 5)); for (j = 0; j < n; j++) {
            var i0 = i + j / n, i1 = i + (j + 1) / n, u0 = run * k, u1 = (run + l / n) * k, ya = sec(c, i0, o)[1], yb = sec(c, i1, o)[1], cov = c.over[i], t = cov ? -0.3 : TOP + UP, col = sc(CON, 0.86 + 0.2 * ((i * 5 + j * 3 + o * 2) % 7) / 7), foot = 0.75; run += l / n;
            var seam = function () { var w = 0.016 / (l / n) / n; strip(i0 - w, i0 + w, -0.008, [ya - 0.1, ya - 0.1], -0.008, [t - 0.14, t - 0.14], sc(CON, 0.42), null, 'dull'); };
            var ma = Math.min(t, ya + foot), mb = Math.min(t, yb + foot);
            strip(i0, i1, 0, [ya - 0.3, yb - 0.3], 0, [ma, mb], sc(col, 0.55), [u0, 0, u1, foot * k]); if (t - Math.min(ma, mb) > 0.02) strip(i0, i1, 0, [ma, mb], 0, [t, t], col, [u0, 0, u1, (t - (ya + yb) / 2) * k]);   // (the foot black with tyre dust)
            if (cov) { if (!far && j) seam(); continue; }
            strip(i0, i1, -0.05, [t, t], TH + 0.05, [t, t], sc(CON, 1.12), [u0, 0, u1, 0.5 * k]); strip(i1, i0, TH, [-0.15, -0.15], TH, [t, t], col, [u0, 0, u1, 1.3 * k]);
            if (!far) { strip(i0, i1, -0.05, [t - 0.14, t - 0.14], -0.05, [t, t], sc(CON, 1.02), [u0, 0, u1, 0.14 * k]); if (j || i) seam();
              // the pipe rail on top
              var m = Math.max(1, Math.round(l / n / 2.4)), h; for (h = 0; h < m; h++) { var q = P(mix(i0, i1, h / m), o, sg * TH / 2, t); bar(g, q, up(q, 0.36), 0.03, 5, Y.rgb(c.rail), 'galv'); } }
          }
          if (!c.over[i]) bar(g, P(i, o, sg * TH / 2, TOP + UP + 0.36), P(i + 1, o, sg * TH / 2, TOP + UP + 0.36), 0.05, far ? 3 : 7, Y.rgb(c.rail), 'galv');
        }
        // where the wall begins: its blunt end, striped
        var z0 = [P(0, o, 0, -0.1), P(0, o, sg * TH, -0.1), P(0, o, sg * TH, TOP + UP), P(0, o, 0, TOP + UP)]; if (o) face(z0[0], z0[1], z0[2], z0[3], YEL, null, 'paint', 0); else face(z0[1], z0[0], z0[3], z0[2], YEL, null, 'paint', 0);
      });
      // a lamp on the wall here and there where it is deep
      packs(c).forEach(function (q) { var a = P(q[0], q[1], q[1] ? -0.16 : 0.16), l = 0.35 / Math.max(1, len(Math.floor(q[0]), Math.floor(q[0]) + 1, q[1])), o = q[1] ? -0.17 : 0.17, i0 = q[1] ? q[0] + l : q[0] - l, i1 = q[1] ? q[0] - l : q[0] + l, h = 3.3; void a;
        var A = up(P(i0, q[1], 0), h), B = up(P(i1, q[1], 0), h), D = up(P(i1, q[1], o), h), F = up(P(i0, q[1], o), h); face(F, D, up(D, 0.3), up(F, 0.3), GIRD, null, 'paint', 0); face(up(F, 0.3), up(D, 0.3), up(B, 0.3), up(A, 0.3), GIRD, null, 'paint', 0); face(A, F, up(F, 0.3), up(A, 0.3), GIRD, null, 'paint', 0); face(D, B, up(B, 0.3), up(D, 0.3), GIRD, null, 'paint', 0); face(A, B, D, F, WARM, null, 'glow', 0); });
      // ---- lines on the roadway: white by the walls and between two lanes, yellow by the median
      var W = c.w, M = c.pier == null ? null : c.pier, lanes = M == null ? [[0, 1]] : [[0, M], [M, 1]];
      function line(o, out, w, col, dash, from, to) { for (i = from || 0; i < (to || N); i++) { var l = len(i, i + 1, o), n = dash ? Math.max(1, Math.round(l / 9)) : 1; for (j = 0; j < n; j++) { var a = i + j / n, b = i + (j + (dash ? 0.36 : 1)) / n; face(up(P(a, o, out - w / 2), 0.022), up(P(a, o, out + w / 2), 0.022), up(P(b, o, out + w / 2), 0.022), up(P(b, o, out - w / 2), 0.022), col, null, 'paint', 0); } } }
      if (!far && c.lines) c.lines.forEach(function (l) { line(l[0], l[1], l[2], l[3] ? YEL : WHI, l[4], l[5], l[6]); });
      else if (!far) { lanes.forEach(function (q, h) { var wide = (q[1] - q[0]) * W, n = Math.max(1, Math.floor(wide / 3.3)); for (var e = 1; e < n; e++) line(mix(q[0], q[1], e / n), 0, 0.12, WHI, true); line(q[0], h ? 0.62 : 0.45, 0.12, h ? YEL : WHI); line(q[1], h || M == null ? -0.45 : -0.62, 0.12, h || M == null ? WHI : YEL); }); }
      // ---- the median: a barrier of the usual profile, from a little way down
      c.meds.forEach(function (md) { var M = md[0]; for (i = md[1]; i < md[2]; i++) { var i0 = i > md[1] ? i : i + 0.35, h = 0.82; [-1, 1].forEach(function (s) { var T3 = [[0.3, 0], [0.3, 0.08], [0.14, 0.33], [0.08, h]]; for (j = 0; j < 3; j++) { var a = T3[j], b = T3[j + 1], q = [P(i0, M, s * a[0]), P(i + 1, M, s * a[0]), P(i + 1, M, s * b[0]), P(i0, M, s * b[0])]; q = [up(q[0], a[1] - (j ? 0 : 0.05)), up(q[1], a[1] - (j ? 0 : 0.05)), up(q[2], b[1]), up(q[3], b[1])]; if (s > 0) face(q[0], q[1], q[2], q[3], sc(CON, j ? 1 : 0.7)); else face(q[1], q[0], q[3], q[2], sc(CON, j ? 1 : 0.7)); } });
        face(up(P(i0, M, -0.08), h), up(P(i0, M, 0.08), h), up(P(i + 1, M, 0.08), h), up(P(i + 1, M, -0.08), h), sc(CON, 1.15)); if (i === md[1]) face(P(i0, M, -0.3), P(i0, M, 0.3), up(P(i0, M, 0.1), h), up(P(i0, M, -0.1), h), YEL, null, 'paint', 0);
        if (i === md[2] - 1 && md[2] < N) face(P(i + 1, M, 0.3), P(i + 1, M, -0.3), up(P(i + 1, M, -0.1), h), up(P(i + 1, M, 0.1), h), YEL, null, 'paint', 0); } });
      // ---- the portal: a girder with its concrete parapet over the opening
      var y = E.y, ce = y + HI, t = TOP + UP, hw = W / 2, v, x; if (ce > -0.45) ce = -0.45;
      // (x, z: the middle of the opening, w its width, r to its right, d into it, ce the height of its lintel)
      function girder(x, z, w, r, d, ce) {
        function Q(u, v, y) { return [x + r[0] * u + d[0] * v - X, y - TOP, z + r[1] * u + d[1] * v - Z]; } var hw = w / 2, st = Math.min(TOP + 0.1, ce + 1.35), i, j;
        face(Q(-hw, 0, ce), Q(hw, 0, ce), Q(hw, 0, t), Q(-hw, 0, t), CON, [0, 0, w * k, (t - ce) * k]);
        face(Q(-hw, -0.12, ce + 0.05), Q(hw, -0.12, ce + 0.05), Q(hw, -0.12, st), Q(-hw, -0.12, st), GIRD, null, 'paint', 0); face(Q(-hw, -0.3, st), Q(hw, -0.3, st), Q(hw, -0.3, st + 0.08), Q(-hw, -0.3, st + 0.08), sc(GIRD, 1.2), null, 'paint', 0); face(Q(-hw, -0.3, st + 0.08), Q(hw, -0.3, st + 0.08), Q(hw, 0, st + 0.08), Q(-hw, 0, st + 0.08), sc(GIRD, 1.3), null, 'paint', 0);
        face(Q(-hw, -0.3, ce), Q(hw, -0.3, ce), Q(hw, -0.3, ce + 0.07), Q(-hw, -0.3, ce + 0.07), sc(GIRD, 1.2), null, 'paint', 0); face(Q(-hw, 0, ce), Q(-hw, -0.3, ce), Q(hw, -0.3, ce), Q(hw, 0, ce), sc(GIRD, 0.5), null, 'paint', 0);
        if (!far) for (i = 1; i < w / 1.5; i++) { var a = -hw + i * 1.5; face(Q(a, -0.28, ce + 0.07), Q(a, -0.12, ce + 0.07), Q(a, -0.12, st), Q(a, -0.28, st), sc(GIRD, 0.9), null, 'paint', 0); face(Q(a, -0.12, ce + 0.07), Q(a, -0.28, ce + 0.07), Q(a, -0.28, st), Q(a, -0.12, st), sc(GIRD, 0.9), null, 'paint', 0); }
        // (a deep one: the wall over it in courses, with a ledge)
        if (t - st > 2) { for (j = 1, i = Math.floor((TOP - st) / 1.4); j <= i && !far; j++) { var h = st + j * (TOP - st) / (i + 0.4); face(Q(-hw, -0.01, h - 0.02), Q(hw, -0.01, h - 0.02), Q(hw, -0.01, h + 0.02), Q(-hw, -0.01, h + 0.02), sc(CON, 0.42), null, 'dull'); } face(Q(-hw, -0.16, TOP - 0.1), Q(hw, -0.16, TOP - 0.1), Q(hw, -0.16, TOP + 0.12), Q(-hw, -0.16, TOP + 0.12), sc(CON, 1.12)); face(Q(-hw, -0.16, TOP + 0.12), Q(hw, -0.16, TOP + 0.12), Q(hw, 0, TOP + 0.12), Q(-hw, 0, TOP + 0.12), sc(CON, 1.2)); face(Q(hw, -0.16, TOP - 0.1), Q(-hw, -0.16, TOP - 0.1), Q(-hw, 0, TOP - 0.1), Q(hw, 0, TOP - 0.1), sc(CON, 0.5)); }
        face(Q(hw, TH, -0.15), Q(-hw, TH, -0.15), Q(-hw, TH, t), Q(hw, TH, t), CON, [0, 0, w * k, 1.3 * k]); face(Q(-hw, -0.05, t), Q(hw, -0.05, t), Q(hw, TH + 0.05, t), Q(-hw, TH + 0.05, t), sc(CON, 1.12), [0, 0, w * k, 0.5 * k]);
        bar(g, Q(-hw, TH / 2, t + 0.36), Q(hw, TH / 2, t + 0.36), 0.05, far ? 3 : 7, Y.rgb(c.rail), 'galv'); if (!far) for (i = 0; i <= Math.round(w / 2.4); i++) { var p = Q(-hw + w * i / Math.round(w / 2.4), TH / 2, t); bar(g, p, up(p, 0.36), 0.03, 5, Y.rgb(c.rail), 'galv'); }
      }
      girder(E.x, E.z, W, E.r, E.d, ce);
      // ---- under a street: the road (up there the ground goes on, so this one is drawn here), the beams, lamps, and a girder either side
      (c.B || []).forEach(function (i) {
        var A = sec(c, i, 0.5), D = sec(c, i + 1, 0.5), a = ends(c, i), n = far ? 1 : 6, j, m, L = Math.hypot(D[0] - A[0], D[2] - A[2]), kt = 1 / RP.Scans.size('asphalt');
        girder(A[0], A[2], a.w0, a.r0, a.d0, UN); girder(D[0], D[2], a.w1, a.r1, a.d1, UN);
        for (j = 0; j < n; j++) { var u = i + j / n, v = i + (j + 1) / n, e = Math.min(1, 0.45 + 0.55 * Math.pow(Math.abs((j + 0.5) / n - 0.5) * 2, 2)); face(P(u, 0, 0), P(u, 1, 0), P(v, 1, 0), P(v, 0, 0), sc(TAR, 0.8 + e), [0, j * L / n * kt, a.w0 * kt, (j + 1) * L / n * kt], 'dull', tar); face(P(u, 1, 0, UN + 0.5), P(u, 0, 0, UN + 0.5), P(v, 0, 0, UN + 0.5), P(v, 1, 0, UN + 0.5), sc(CON, 0.3), null, 'dull'); }
        if (!far) for (j = 1; j < a.w0 / 2.6; j++) { var o = j * 2.6 / a.w0; [-0.14, 0.14].forEach(function (s) { var q = [P(i, o, s, UN), P(i + 1, o, s, UN), P(i + 1, o, s, UN + 0.5), P(i, o, s, UN + 0.5)]; if (s < 0) face(q[1], q[0], q[3], q[2], sc(GIRD, 0.6), null, 'paint', 0); else face(q[0], q[1], q[2], q[3], sc(GIRD, 0.6), null, 'paint', 0); }); face(P(i, o, 0.16, UN), P(i, o, -0.16, UN), P(i + 1, o, -0.16, UN), P(i + 1, o, 0.16, UN), sc(GIRD, 0.8), null, 'paint', 0); }
        [0.2, 0.5, 0.8].forEach(function (o) { for (m = 1; m < 4; m++) { var u = i + m / 4, h = 0.7 / L; face(P(u - h, o, 0.12, UN - 0.03), P(u - h, o, -0.12, UN - 0.03), P(u + h, o, -0.12, UN - 0.03), P(u + h, o, 0.12, UN - 0.03), WARM, null, 'screen', 0); } });
      });
      // ---- the tube: tiled walls that lose the daylight, a black band at the foot, lamps under the roof, a wall between the two roadways
      var B = c.deep, dark = function (v) { return 0.10 + 0.34 * Math.exp(-v / 5); }, V = far ? [0, 8, B] : [0, 2.5, 6, 12, 20, 30, B], tubes = M == null ? [[-hw, hw]] : [[-hw, mix(-hw, hw, M) - 0.35], [mix(-hw, hw, M) + 0.35, hw]];
      for (i = 0; i + 1 < V.length; i++) { var a = V[i], b = V[i + 1], q = dark((a + b) / 2); tubes.forEach(function (h) {
        face(Q(h[0], a, y), Q(h[1], a, y), Q(h[1], b, y), Q(h[0], b, y), sc(TAR, 0.5 + q), null, 'dull', tar); face(Q(h[1], a, ce), Q(h[0], a, ce), Q(h[0], b, ce), Q(h[1], b, ce), sc(CON, q * 0.5), null, 'dull');
        [[h[0], a, b], [h[1], b, a]].forEach(function (f) { face(Q(f[0], f[1], y), Q(f[0], f[2], y), Q(f[0], f[2], y + 0.9), Q(f[0], f[1], y + 0.9), sc(TILE, q * 0.3), null, 'dull'); face(Q(f[0], f[1], y + 0.9), Q(f[0], f[2], y + 0.9), Q(f[0], f[2], ce), Q(f[0], f[1], ce), [TILE[0] * Math.min(q, 0.2), TILE[1] * Math.min(q, 0.2) * 0.93, TILE[2] * Math.min(q, 0.2) * 0.8], null, 'glow', 0); }); }); }
      tubes.forEach(function (h, e) {
        face(Q(h[0], B, y), Q(h[1], B, y), Q(h[1], B, ce), Q(h[0], B, ce), SOOT, null, 'dull', 0); var m = (h[0] + h[1]) / 2, w = h[1] - h[0];
        for (v = 3; v < B; v += far ? 10 : 5) [-0.28, 0.28].forEach(function (s) { var x = m + s * w; face(Q(x + 0.11, v - 0.7, ce - 0.04), Q(x - 0.11, v - 0.7, ce - 0.04), Q(x - 0.11, v + 0.7, ce - 0.04), Q(x + 0.11, v + 0.7, ce - 0.04), sc(WARM, Math.max(0.35, 1 - v / B)), null, 'screen', 0); });
        // the gate: bars in a frame; far off, fewer and thicker
        var gy = 0.55, st = far ? 0.8 : 0.2, r = far ? 0.045 : 0.02; for (x = h[0] + st; x < h[1] - 0.05; x += st) bar(g, Q(x, gy, y), Q(x, gy, ce), r, far ? 3 : 4, mk.DARK, 'steel'); [0.12, 1.5, 2.9].forEach(function (f) { var A = Q(h[0], gy, y + f), D = Q(h[1], gy, y + f); bar(g, A, D, 0.05, 4, mk.DARK, 'steel'); }); bar(g, Q(m, gy - 0.02, y), Q(m, gy - 0.02, ce), 0.07, 4, mk.DARK, 'steel');
        // a red cross over each lane, and a striped beam somebody would hit first
        for (i = -1; i < 2; i += 2) { x = m + i * w / 4; box0(x, ce + 0.62, 0.9, 0.9); if (!far) [1, -1].forEach(function (s) { face(Q(x - 0.3 * s - 0.07, -0.42, ce + 0.32), Q(x - 0.3 * s + 0.07, -0.42, ce + 0.32), Q(x + 0.3 * s + 0.07, -0.42, ce + 0.92), Q(x + 0.3 * s - 0.07, -0.42, ce + 0.92), RED, null, 'screen', 0); }); }
        for (i = 0; i < (far ? 1 : 14); i++) face(Q(h[0] + w * i / (far ? 1 : 14), gy - 0.09, y + 1.0), Q(h[0] + w * (i + 1) / (far ? 1 : 14), gy - 0.09, y + 1.0), Q(h[0] + w * (i + 1) / (far ? 1 : 14), gy - 0.09, y + 1.28), Q(h[0] + w * i / (far ? 1 : 14), gy - 0.09, y + 1.28), i % 2 ? mk.BLACK : sc(YEL, 1.1), null, 'paint', 0);
        void e;
      });
      function box0(x, yy, w, h) { face(Q(x - w / 2, -0.4, yy - h / 2), Q(x + w / 2, -0.4, yy - h / 2), Q(x + w / 2, -0.4, yy + h / 2), Q(x - w / 2, -0.4, yy + h / 2), mk.BLACK, null, 'dull', 0); }
      if (M != null) { x = mix(-hw, hw, M); face(Q(x - 0.35, 0, y), Q(x + 0.35, 0, y), Q(x + 0.35, 0, ce), Q(x - 0.35, 0, ce), sc(CON, 0.8)); if (!far) for (i = 0; i < 6; i++) face(Q(x - 0.35, -0.02, y + 0.9 + i * 0.25), Q(x + 0.35, -0.02, y + 0.9 + i * 0.25), Q(x + 0.35, -0.02, y + 1.15 + i * 0.25), Q(x - 0.35, -0.02, y + 1.15 + i * 0.25), i % 2 ? mk.BLACK : YEL, null, 'paint', 0); }
      // (nobody sees it: what keeps the sun out of the tube)
      face(Q(-hw, 0, -0.32), Q(hw, 0, -0.32), Q(hw, B, -0.32), Q(-hw, B, -0.32), SOOT, null, 'dull', 0); face(Q(hw, 0, -0.34), Q(-hw, 0, -0.34), Q(-hw, B, -0.34), Q(hw, B, -0.34), SOOT, null, 'dull', 0);
    };
  }
  // the ground it needs: along both its edges, a little way out
  function rim(c) { var A = [], B = [], i, q; for (i = 0; i < c.n; i++) { q = sec(c, i, 0, -1); A.push([q[0] - c.x, q[2] - c.z]); q = sec(c, i, 1, 1); B.unshift([q[0] - c.x, q[2] - c.z]); } q = c.F[0]; if (q) { A.unshift([q[0][0] - c.x, q[0][1] - c.z], [q[1][0] - c.x, q[1][1] - c.z]); B.push([q[2][0] - c.x, q[2][1] - c.z], [q[3][0] - c.x, q[3][1] - c.z]); } return A.concat(B); }
  // trees on the lawns
  ALL.forEach(function (c) { c.T = (c.T || '').split(' ').filter(Boolean).map(function (q) { q = q.split(','); return [q[0], +q[1], +q[2], +q[3]]; }); });
  function trees(t) { return [].concat.apply([], ALL.map(function (c) { return c.T; })).filter(function (q) { return q[1] >= t.x0 && q[1] < t.x0 + 256 && q[2] >= t.z0 && q[2] < t.z0 + 256; }); }
  RP.City.on('tile', function (t) { var l = trees(t); if (!l.length || !RP.Pool || !RP.Flora || !RP.Flora.addTree) return; var A = RP.Pool.set(); l.forEach(function (q) { RP.Flora.addTree(A, q[0], q[1], TOP, q[2], q[1] * 7.3 % 6.28, q[3]); }); RP.Pool.put('ramp trees ' + t.k, A); });
  RP.City.on('drop', function (t) { if (RP.Pool && RP.Pool.drop && trees(t).length) RP.Pool.drop('ramp trees ' + t.k); });
  var SIGN = {};
  ALL.forEach(function (c) {
    var E = c.end, yaw = Math.atan2(-E.d[0], -E.d[1]), area = c.F.length && !c.B ? [[c.b[0] - 0.6, c.b[1] - 0.6], [c.b[2] + 0.6, c.b[1] - 0.6], [c.b[2] + 0.6, c.b[3] + 0.6], [c.b[0] - 0.6, c.b[3] + 0.6]].map(function (p) { return [p[0] - c.x, p[1] - c.z]; }) : rim(c);
    mk.def('ramp_' + c.id, [build(c, false), build(c, true)], [95, 560], { rad: c.r + c.deep, cy: -2, cast: 1 });
var pic = 'ramp ' + c.name; if (!SIGN[pic]) { SIGN[pic] = 1; Y.pic(pic, 460, 100, function (x) { x.fillStyle = '#17683c'; x.fillRect(0, 0, 460, 100); x.strokeStyle = '#eef2ee'; x.lineWidth = 4; x.strokeRect(6, 6, 448, 88); x.fillStyle = '#eef2ee'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 38px Arial, Helvetica, sans-serif'; x.fillText(c.name, 230, 36, 424); x.font = '700 28px Arial, Helvetica, sans-serif'; x.fillText(c.sub, 230, 72, 424); }); }   // (the sheet is nearly full: one sign a tunnel)
    RP.Sets.define('ramp_' + c.id, { x: c.x, z: c.z, yaw: 0, y: TOP, r: c.r, area: area, clear: area, spots: { gate: [E.x - E.d[0] * 6 - c.x, E.z - E.d[1] * 6 - c.z, yaw + PI, E.y - TOP], top: [(c.R[0][0] + c.R[0][2]) / 2 - c.x, (c.R[0][1] + c.R[0][3]) / 2 - c.z, yaw + PI] },
      build: function (L) {
        var X = c.x, Z = c.z, i, N = c.n - 1; L.add('ramp_' + c.id, 0, 0, 0, { solid: false });
        function wall(a, b, y0, y1, hw, o) { var dx = b[0] - a[0], dz = b[2] - a[2]; L.solid(Object.assign({ x: (a[0] + b[0]) / 2 - X, z: (a[2] + b[2]) / 2 - Z, yaw: Math.atan2(dx, dz), hx: hw, hz: Math.hypot(dx, dz) / 2 + 0.02, y0: y0 - TOP, y1: y1 - TOP, mat: 'stone', cover: true }, o)); }
        for (i = 0; i < N; i++) { var lo = c.R[i + 1][4] - 0.6, hi; hi = c.over[i] ? -0.3 : TOP + UP; wall(sec(c, i, 0, -TH / 2), sec(c, i + 1, 0, -TH / 2), lo, hi, TH / 2); wall(sec(c, i, 1, TH / 2), sec(c, i + 1, 1, TH / 2), lo, hi, TH / 2);
          if (c.over[i]) { var A = sec(c, i, 0.5), D = sec(c, i + 1, 0.5), en = ends(c, i), dx = D[0] - A[0], dz = D[2] - A[2]; L.solid({ x: (A[0] + D[0]) / 2 - X, z: (A[2] + D[2]) / 2 - Z, yaw: Math.atan2(dx, dz), hx: Math.max(en.w0, en.w1) / 2 + TH, hz: Math.hypot(dx, dz) / 2, y0: UN - TOP, y1: -0.06 - TOP, mat: 'stone' });
            [[i, en.d0], [i + 1, en.d1]].forEach(function (q) { var a = sec(c, q[0], 0, -TH), b = sec(c, q[0], 1, TH), f = function (s) { return [s[0] + q[1][0] * TH / 2, 0, s[2] + q[1][1] * TH / 2]; }; wall(f(a), f(b), UN, TOP + UP, TH / 2); }); }
          c.meds.forEach(function (md) { if (i < md[1] || i >= md[2]) return; for (var j = 0; j < 2; j++) { var f = i === md[1] ? 0.35 : 0, a = sec(c, i + f + (1 - f) * j / 2, md[0]), b = sec(c, i + f + (1 - f) * (j + 1) / 2, md[0]); wall(a, b, Math.min(a[1], b[1]) - 0.3, Math.max(a[1], b[1]) + 0.8, 0.2); } }); }
        var p = sec(c, N, 0, -TH), q = sec(c, N, 1, TH), v = 0.8, e = function (s, v) { return [s[0] + E.d[0] * v, s[1], s[2] + E.d[1] * v]; }; wall(e(p, v), e(q, v), E.y - 1, TOP - 0.3, 0.4, { mat: 'metal', cover: false }); wall(e(p, TH / 2), e(q, TH / 2), E.y + HI, TOP + UP, TH / 2);
        function at(u, v) { return [E.x + E.r[0] * u - E.d[0] * v - X, E.z + E.r[1] * u - E.d[1] * v - Z]; } function dy(x, z) { return RP.Cuts.deep(c, x + X, z + Z) - TOP; }
        var s = at(c.pier == null ? 0 : -c.w / 4, 0.43); L.sign(pic, s[0], E.y + HI + 0.25 - TOP, s[1], 3.2, 0, yaw); if (c.pier != null) { s = at(c.w / 4, 0.43); L.sign(pic, s[0], E.y + HI + 0.25 - TOP, s[1], 3.2, 0, yaw); }
        // the closure at the foot
        [[-0.5, 6.5, 'vmstunnel'], [0.5, 6.5, 'vmstunnel']].forEach(function (m) { if (c.pier == null && m[0] < 0) return; var p = at(m[0] * (c.w - 3.8), m[1]); L.add(m[2], p[0], p[1], yaw + (m[0] < 0 ? 0.1 : -0.1), { y: dy(p[0], p[1]) }); });
        for (i = 0; i < 8; i++) { var u = ((i % 4) / 3 - 0.5) * (c.w - 3) + (i > 3 ? 1.2 : 0); if (c.pier != null && Math.abs(u - (c.pier - 0.5) * c.w) < 0.8) continue; p = at(u, i > 3 ? 7.4 : 3.2); L.add('barrel', p[0], p[1], i, { y: dy(p[0], p[1]) }); }
        c.T.forEach(function (q) { L.solid({ x: q[1] - X, z: q[2] - Z, hx: 0.22, hz: 0.22, y0: 0, y1: 4, mat: 'wood' }); });
        // lamps: two over the gate, one on each wall every eighteen metres
        [-0.25, 0.25].forEach(function (u) { var p = at(u * c.w, 1.5); (L.lit = L.lit || []).push([p[0] + X, E.y + 0.1, p[1] + Z, -E.d[0], -E.d[1], 1.5, HI - 0.3, 13, 1.5, 1]); });
        packs(c).forEach(function (q) { var a = sec(c, q[0], q[1], q[1] ? -0.3 : 0.3), b = sec(c, q[0], 0.5), l = Math.hypot(b[0] - a[0], b[2] - a[2]); L.lit.push([a[0], a[1] + 0.1, a[2], (b[0] - a[0]) / l, (b[2] - a[2]) / l, 0.6, 3.2, 13, 1.3, 1]); });
        (c.B || []).forEach(function (i) { [0.25, 0.75].forEach(function (o) { var q = sec(c, i + 0.5, o); L.lit.push([q[0], q[1] + 0.1, q[2], 0, 1, 0.1, UN - q[1] - 0.3, 16, 1.4, 1]); }); });
      } });
    // (here.js looks for the tunnel's mouth under its short name: a place at the gate, +z on into it)
    if (c.mouth) RP.Sets.define(c.mouth, { x: E.x, z: E.z, yaw: yaw + PI, y: E.y, r: 4, area: [[-c.w / 2, -3], [c.w / 2, -3], [c.w / 2, 2], [-c.w / 2, 2]], spots: { front: [0, -14, 0], gate: [-c.w / 4, 0.2, 0] }, build: function () {} });
  });

  // ------------------------------------------------------------------ the East Side's level pictures of the same road (eastsidecut.js, eastside-own.js) give way to it; the striped lot where the house stood stays
  var LM = RP.Landmarks, B = LM && LM.by || {}, none = function () {}, PL = { plain: true };
  if (B.esTunnel) B.esTunnel.shell = B.esTunnel.detail = none; if (B.esTunnelWest) B.esTunnelWest.shell = B.esTunnelWest.detail = none;
  if (B.esTunnelEast) { B.esTunnelEast.shell = function (k) { k.cap([1437.5, 672.2, 1489.7, 672.2, 1489.7, 688, 1437.5, 688], 0.19, 'ecRoad', PL); };
    B.esTunnelEast.detail = function (k) { for (var i = 0; i < 6; i++) k.cap(LM.wound([1440 + i * 8, 681.6, 1440.4 + i * 8, 681.6, 1445.4 + i * 8, 687.2, 1445 + i * 8, 687.2]), 0.21, 'ecPaint', PL); k.cap([1438, 687.2, 1489, 687.2, 1489, 687.45, 1438, 687.45], 0.21, 'ecPaint', PL); }; }
})();
