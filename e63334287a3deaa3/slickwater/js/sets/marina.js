/*
 * Boats at their moorings and the Downtown heliport (RP.Sets 'cove' and 'heliport').
 *   cove       sloops and motor yachts along the pontoons of the North Cove, Battery Park City. All of our own drawing; they lie there, nobody sails them
 *   heliport   the T-shaped pier south of Wall Street: asphalt, five pads, lights round their edges, a windsock, a fuel store. Two of its pads are in
 *              RP.Helis.AT (js/helis.js), so a helicopter that flies stands on them
 * Boat models have their waterline at y = 0 and their bow at +z.
 */
(function () {
  'use strict';
  var Y = RP.Yard, S = RP.Shape, mk = Y.make, box = mk.box, bar = mk.bar, sc = mk.sc, PI = Math.PI, P0 = RP.Pool.LAYER.paint, SEA = -1.9, WH = Y.rgb('#dcdad3'), NV = Y.rgb('#16283f'), GN = Y.rgb('#1d4438'), TEAK = Y.rgb('#8f7450'), RED = Y.rgb('#7a2a22'), ALU = Y.rgb('#b9bcbd'), GL = [0.02, 0.026, 0.03], CANVAS = Y.rgb('#23405e');

  // a hull: l long, b wide, f0 the deck's height at the stern, f1 at the bow; rake: how far the foot of the stem draws back; n stations
  function hull(g, l, b, f0, f1, rake, n, c, deck) {
    var A = [], i, s; for (i = 0; i <= n; i++) { var t = i / n, u = Math.min(1, Math.max(0, (t - 0.42) / 0.58)), w = b / 2 * (t < 0.42 ? 0.84 + 0.16 * Math.sin(t / 0.42 * PI / 2) : Math.pow(1 - Math.pow(u, 2.1), 0.8)); A.push({ w: Math.max(w, 0.04), z: -l / 2 + l * t, y: f0 + (f1 - f0) * Math.pow(t, 1.8), u: u }); }
    // [height as a part of the freeboard, how wide there, how far back at the stem]
    var R = [[-0.45, 0.55, 1.15], [0.14, 0.86, 0.92], [0.24, 0.89, 0.86], [1, 1, 0]];
    function P(i, k) { var a = A[i], r = R[k], y = k < 3 ? r[0] : a.y; return [a.w * (r[1] - (1 - r[1]) * a.u * 1.4), y, a.z - rake * r[2] * Math.pow(a.u, 3)]; }
    for (s = -1; s < 2; s += 2) for (var k = 0; k < 3; k++) { var col = k === 0 ? RED : k === 1 ? WH : c, V = []; for (i = 0; i <= n; i++) { var p = P(Math.max(0, i - 1), k), q = P(Math.min(n, i + 1), k), dx = q[0] - p[0], dz = q[2] - p[2], e = Math.hypot(dx, dz) || 1, a = P(i, k), d = P(i, k + 1); V.push([a, d].map(function (v) { return g.v(s * v[0], v[1], v[2], s * dz / e, k ? -0.12 : -0.4, -dx / e, col, 1, 0, 0, P0, k ? 'gloss' : 'dull'); })); }
      for (i = 0; i < n; i++) { if (s > 0) g.q(V[i + 1][0], V[i][0], V[i][1], V[i + 1][1]); else g.q(V[i][0], V[i + 1][0], V[i + 1][1], V[i][1]); } }
    for (i = 0; i < n; i++) { a = A[i]; d = A[i + 1]; S.panel(g, [a.w, a.y - 0.03, a.z], [-a.w, a.y - 0.03, a.z], [-d.w, d.y - 0.03, d.z], [d.w, d.y - 0.03, d.z], deck || TEAK, 'wood'); }
    var o = [P(0, 0), P(0, 1), P(0, 3)]; [[0, 1, RED], [1, 2, c]].forEach(function (m) { var a = o[m[0]], d = o[m[1]]; S.panel(g, [a[0], a[1], a[2]], [-a[0], a[1], a[2]], [-d[0], d[1], d[2]], [d[0], d[1], d[2]], m[2], 'gloss'); });
    A.at = function (z) { var t = (z + l / 2) / l * n, i = Math.max(0, Math.min(n - 1, Math.floor(t))), f = t - i; return [A[i].w + (A[i + 1].w - A[i].w) * f, A[i].y + (A[i + 1].y - A[i].y) * f]; }; return A;
  }
  // a cabin: from z0 to z1, w half its width aft and w * nose forward, its front leaning back by rake; g0, g1: where its band of glass runs
  function house(g, z0, z1, w, nose, y0, y1, rake, c, g0, g1, lit) {
    function R(t, o) { var y = y0 + (y1 - y0) * t, k = 1 - 0.09 * t, b = w * k + o, f = w * nose * k + o; return [[-b, y, z0 - o], [b, y, z0 - o], [f, y, z1 - rake * t + o], [-f, y, z1 - rake * t + o]]; }
    function skin(a, b, o, col, m, only) { var p = R(a, o), q = R(b, o); [[1, 0], [2, 1], [3, 2], [0, 3]].forEach(function (e, i) { if (only && i === 0) return; S.panel(g, p[e[0]], p[e[1]], q[e[1]], q[e[0]], col, m); }); }
    skin(0, 1, 0, c, 'gloss'); var t = R(1, 0.06); S.panel(g, t[1], t[0], t[3], t[2], sc(c, 1.02), 'paint'); if (g1) { skin(g0, g1, 0.015, GL, 'gloss', true); if (lit) skin(g0 + (g1 - g0) * 0.3, g0 + (g1 - g0) * 0.62, 0.022, sc(mk.LAMP, 0.3), 'glow', true); }
  }
  function rail(g, A, z0, z1, h, n, m, end) { var i, s, P; for (s = -1; s < 2; s += 2) { P = []; for (i = 0; i <= n; i++) { var z = z0 + (z1 - z0) * i / n, a = A.at(z); P.push([s * (a[0] - 0.08), a[1] + h, z]); if (m > 3) bar(g, [s * (a[0] - 0.08), a[1] - 0.03, z], [s * (a[0] - 0.08), a[1] + h, z], 0.014, 4, ALU, 'steel'); } S.tube(g, P, 0.016, m, ALU, 'steel'); if (m > 3) S.tube(g, P.map(function (p) { return [p[0], p[1] - h / 2, p[2]]; }), 0.008, 3, ALU, 'steel'); if (end) end(P[P.length - 1]); } }
  // a telescope for a quarter, on its post, looking out over +z
  mk.def('viewer', [function (g) { var G = [0.30, 0.32, 0.33], i; S.lathe(g, 0, 0, [[0.2, 0], [0.2, 0.05], [0.07, 0.12], [0.06, 1.05], [0.12, 1.12]], 10, G, 'paint'); mk.box(g, 0, 1.32, 0, 0.3, 0.32, 0.26, G, 'paint'); [-0.09, 0.09].forEach(function (x) { mk.bar(g, [x, 1.36, -0.22], [x, 1.34, 0.3], 0.065, 9, G, 'paint'); mk.bar(g, [x, 1.34, 0.3], [x, 1.34, 0.31], 0.05, 9, [0.01, 0.012, 0.015], 'gloss'); }); mk.box(g, 0, 1.12, 0.14, 0.12, 0.1, 0.04, mk.YELLOW, 'paint'); mk.box(g, 0, 0.08, -0.35, 0.42, 0.16, 0.34, G, 'stone'); },
    function (g) { mk.box(g, 0, 0.55, 0, 0.12, 1.1, 0.12, [0.3, 0.32, 0.33], 'paint'); mk.box(g, 0, 1.33, 0.02, 0.3, 0.32, 0.5, [0.3, 0.32, 0.33], 'paint'); }], [16, 110], { rad: 0.9, cy: 0.7 }, { hx: 0.16, hz: 0.2, h: 1.5, mat: 'metal', see: true });
  RP.Boatyard = { hull: hull, house: house, rail: rail };   // (landings.js builds its ferry with them)
  function sloop(c, cover) {
    return [0, 1, 2].map(function (d) { return function (g) {
      var A = hull(g, 13.4, 4.1, 1.05, 1.35, 0.7, d ? d > 1 ? 7 : 11 : 20, c), n = d ? d > 1 ? 3 : 5 : 9, top = 18.4, f = A.at(6.4)[1];
      house(g, -1.6, 3.6, 1.25, 0.55, 1.1, 1.62, 1.3, WH, 0.35, 0.78, d < 2); house(g, -2.6, -1.4, 1.1, 0.96, 1.1, 1.95, 0.55, CANVAS, 0.4, 0.8);   // the coach roof, the spray hood
      bar(g, [0, 1.2, 1.3], [0, top, 1.0], [0.1, 0.07], n, ALU, 'galv'); bar(g, [0, 2.6, 1.1], [0, 2.5, -4.2], 0.07, n, ALU, 'galv'); bar(g, [0, 2.84, 0.9], [0, 2.7, -4.1], [0.2, 0.11], n + 1, cover, 'dull');   // mast, boom, the sail rolled on it
      S.tube(g, [[0, f + 0.3, 6.25], [0, 9, 3.9], [0, top - 1.2, 1.35]], [0.1, 0.08, 0.03], d ? 4 : 7, Y.rgb('#d5d2c8'), 'dull'); if (d < 2) { bar(g, [0, 1.15, -6.5], [0, top, 1.0], 0.008, 3, ALU, 'steel'); [[7.2, 1.0], [12.6, 0.75]].forEach(function (y) { bar(g, [-y[1], y[0], 0.95], [y[1], y[0], 0.95], 0.03, 4, ALU, 'galv'); }); [-1, 1].forEach(function (s) { S.tube(g, [[s * 1.85, 1.2, 0.8], [s, 7.2, 0.95], [s * 0.75, 12.6, 0.95], [0, top - 0.3, 1.0]], 0.008, 3, ALU, 'steel'); }); }
      if (d < 2) { rail(g, A, -6.3, 6.2, 0.62, d ? 4 : 9, d ? 3 : 5); box(g, 0, 1.16, -4.3, 1.5, 0.1, 3.0, sc(TEAK, 0.55), 'wood'); [-1, 1].forEach(function (s) { box(g, s * 1.05, 1.3, -4.2, 0.55, 0.36, 3.0, WH, 'gloss'); box(g, s * 1.05, 1.5, -4.2, 0.5, 0.07, 2.8, cover, 'dull'); }); }
      if (!d) { S.tube(g, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(function (i) { return [Math.cos(i * PI / 6) * 0.5, 1.85 + Math.sin(i * PI / 6) * 0.5, -5.1]; }), 0.018, 5, ALU, 'steel'); box(g, 0, 1.45, -5.0, 0.24, 0.8, 0.2, WH, 'gloss'); [-3.6, -0.6, 2.4].forEach(function (z) { [-1, 1].forEach(function (s) { var a = A.at(z); S.ball(g, s * (a[0] + 0.1), 0.62, z, 0.15, 7, 5, NV, 'dull', null, 1.8); }); }); [0, 1].forEach(function (i) { box(g, 0, 1.68, 0.2 + i * 1.9, 0.6, 0.05, 0.6, GL, 'gloss'); }); box(g, 0, top + 0.1, 1.0, 0.12, 0.1, 0.12, mk.LAMP, 'glow'); }
    }; });
  }
  var SB = { hx: 1.95, hz: 6.2, h: 1.2, mat: 'plastic' };
  mk.def('sloopw', sloop(WH, CANVAS), [24, 80, 420], { rad: 11, cy: 7, cast: 1 }, SB); mk.def('sloopn', sloop(NV, Y.rgb('#c9c2ae')), [24, 80, 420], { rad: 11, cy: 7, cast: 1 }, SB); mk.def('sloopg', sloop(GN, Y.rgb('#7c2f2b')), [24, 80, 420], { rad: 11, cy: 7, cast: 1 }, SB);
  function yacht(c) {
    return [0, 1, 2].map(function (d) { return function (g) {
      var A = hull(g, 24, 5.9, 1.75, 3.0, 2.6, d ? d > 1 ? 7 : 12 : 22, c, d > 1 ? sc(TEAK, 0.9) : TEAK), i, s;
      house(g, -6.6, 6.6, 2.35, 0.5, 1.9, 4.15, 3.4, WH, 0.42, 0.82, true); box(g, 0, 4.22, -4.6, 5.0, 0.14, 10.4, WH, 'gloss'); house(g, -5.0, 1.4, 1.75, 0.72, 4.28, 5.0, 1.0, WH, 0, 0); house(g, -1.2, 1.2, 1.6, 0.8, 5.0, 5.5, 0.7, GL, 0, 0);   // the saloon, the upper deck over the stern, its wall and windscreen
      [-1, 1].forEach(function (s) { S.tube(g, [[s * 1.9, 4.3, -4.2], [s * 1.75, 6.3, -4.9], [s * 1.2, 6.6, -5.0]], 0.13, d ? 4 : 8, WH, 'gloss'); bar(g, [s * 2.2, 1.7, -9.4], [s * 2.2, 4.2, -9.4], 0.06, d ? 4 : 7, ALU, 'steel'); }); box(g, 0, 6.62, -4.7, 3.6, 0.12, 2.6, WH, 'gloss'); S.lathe(g, 0, -4.8, [[0.34, 6.7], [0.42, 6.85], [0.36, 7.1], [0, 7.25]], d ? 6 : 12, WH, 'gloss'); bar(g, [0.8, 6.6, -4.8], [0.8, 8.6, -5.3], 0.02, 3, WH, 'paint');
      if (d < 2) { rail(g, A, -1.5, 11.6, 0.8, d ? 5 : 10, d ? 3 : 5); [-3.2, -5.6, -8].forEach(function (z) { box(g, 0, 4.14, z, 3.4, 0.02, 0.16, mk.LAMP, 'glow'); }); for (i = 0; i < 4; i++) for (s = -1; s < 2; s += 2) { var a = A.at(i * 2.1 - 3); box(g, s * (a[0] * 0.965 + 0.01), 1.25, i * 2.1 - 3, 0.05, 0.3, 1.1, GL, 'gloss'); }
        box(g, 0, 2.05, -10.4, 3.4, 0.55, 0.7, WH, 'gloss'); box(g, 0, 2.36, -10.4, 3.2, 0.1, 0.62, CANVAS, 'dull'); box(g, 0, 2.3, -8.8, 1.7, 0.06, 0.9, TEAK, 'wood'); box(g, 0, 0.42, -12.5, 4.6, 0.12, 1.3, TEAK, 'wood'); box(g, 0, 3.0, 7.6, 2.0, 0.24, 2.0, CANVAS, 'dull'); }
      if (!d) { [-8, -3, 2].forEach(function (z) { [-1, 1].forEach(function (s) { var a = A.at(z); S.ball(g, s * (a[0] + 0.12), 0.9, z, 0.2, 8, 5, NV, 'dull', null, 1.9); }); }); bar(g, [0, 1.8, -11.7], [0, 3.6, -12.3], 0.02, 4, TEAK, 'wood'); }
    }; });
  }
  var YB = { hx: 2.8, hz: 11, h: 4.2, mat: 'plastic' }; mk.def('yachtw', yacht(WH), [30, 100, 480], { rad: 13, cy: 3, cast: 1 }, YB); mk.def('yachtn', yacht(NV), [30, 100, 480], { rad: 13, cy: 3, cast: 1 }, YB);

  // the pontoons as the map has them: x, z, yaw, from, to, half their width; then the boats on their left (-1) and right (1): [side, along, model, bow the other way]
  var PO = [
    [53.9, 5622, 0.294, 2.1, [[1, -1, 'yachtw'], [-1, 6, 'sloopn', 1]]], [80.2, 5611.6, 0.363, 1.8, [[-1, -2, 'yachtn'], [1, 5, 'sloopw', 1], [1, -9.3, 'sloopg']]], [99, 5598.8, 0.297, 1.2, [[1, 0.5, 'sloopw'], [-1, 0.5, 'sloopn', 1]]],
    [92.3, 5718.5, 0.319, 2.2, [[1, -5.5, 'sloopw', 1], [1, 8.8, 'sloopn'], [-1, 1, 'yachtw', 1]]], [117.2, 5711.3, 0.284, 2.2, [[-1, 0, 'yachtw'], [1, -6, 'sloopg']]], [57.6, 5719.1, 0.372, 3.0, [[1, -16, 'sloopw'], [1, 0, 'sloopn', 1]]]
  ];
  RP.Sets.define('cove', { x: 88, z: 5662, yaw: 0, y: SEA, r: 80, area: [[0, 0], [0, 0.01], [0.01, 0]],
    build: function (L) { PO.forEach(function (p) { var s = Math.sin(p[2]), c = Math.cos(p[2]); p[4].forEach(function (b) { var o = b[0] * (p[3] + (b[2][0] === 'y' ? 2.95 : 2.05) + 1.05), x = p[0] - 88 + b[1] * s + o * c, z = p[1] - 5662 + b[1] * c - o * s; L.add(b[2], x, z, p[2] + (b[3] ? PI : 0), { y: (Math.round(x * 7) & 3) * 0.02 - 0.03 }); }); }); }
  });

  // ------------------------------------------------------------------ the heliport
  mk.def('windsock', [0, 1].map(function (d) { return function (g) { bar(g, [0, 0, 0], [0, 6.2, 0], [0.07, 0.045], d ? 4 : 8, WH, 'paint'); var n = d ? 6 : 12, i; for (i = 0; i < 5; i++) { var a = i / 5, b = (i + 1) / 5, y = function (t) { return 6.05 - t * t * 0.7; }; S.tube(g, [[0, y(a), 0.15 + a * 2.6], [0, y(b), 0.15 + b * 2.6]], [0.42 - a * 0.22, 0.42 - b * 0.22], n, i % 2 ? WH : mk.ORANGE, 'dull'); } box(g, 0, 6.3, 0, 0.12, 0.14, 0.12, [1, 0.1, 0.06], 'glow'); }; }), [40, 300], { rad: 3.4, cy: 4, cast: 0 }, { hx: 0.1, hz: 0.1, h: 6 });
  mk.def('padlight', [function (g) { S.lathe(g, 0, 0, [[0.11, 0], [0.11, 0.05], [0.07, 0.08]], 8, mk.YELLOW, 'paint'); S.lathe(g, 0, 0, [[0.065, 0.08], [0.065, 0.17], [0, 0.2]], 8, [0.2, 1, 0.45], 'glow'); }, function (g) { box(g, 0, 0.1, 0, 0.17, 0.2, 0.17, [0.2, 1, 0.45], 'glow'); }], [18, 160], { rad: 0.3, cy: 0.1 });
  mk.def('fuelstore', [function (g) { box(g, 0, 0.12, 0, 6.4, 0.24, 2.9, mk.CONC, 'dull'); [-1, 1].forEach(function (s) { box(g, s * 2.1, 0.6, 0, 0.3, 0.8, 1.8, sc(WH, 0.7), 'paint'); }); S.tube(g, [[-2.9, 1.65, 0], [-2.7, 1.65, 0], [2.7, 1.65, 0], [2.9, 1.65, 0]], [0.5, 1.1, 1.1, 0.5], 18, WH, 'paint'); box(g, 0, 1.7, 1.1, 5.0, 0.24, 0.04, mk.ORANGE, 'paint'); box(g, 2.2, 0.95, 1.35, 0.8, 1.5, 0.4, mk.YELLOW, 'paint'); box(g, 2.2, 1.35, 1.56, 0.5, 0.3, 0.02, mk.DARK, 'dull'); }], [220], { rad: 3.6, cy: 1.3, cast: 0 }, { hx: 3.2, hz: 1.45, h: 2.7, mat: 'metal', cover: true });
  Y.pic('helih', 192, 192, function (c) { c.scale(0.75, 0.75); c.clearRect(0, 0, 256, 256); c.strokeStyle = c.fillStyle = '#e4e1d6'; c.lineWidth = 9; c.strokeRect(10, 10, 236, 236); c.beginPath(); c.arc(128, 128, 84, 0, 7); c.stroke(); c.fillRect(92, 78, 18, 100); c.fillRect(146, 78, 18, 100); c.fillRect(92, 119, 72, 18); });
  Y.pic('helisq', 128, 128, function (c) { c.scale(0.5, 0.5); c.clearRect(0, 0, 256, 256); c.strokeStyle = '#e4e1d6'; c.lineWidth = 9; c.strokeRect(10, 10, 236, 236); });
  Y.pic('heliname', 576, 72, function (c, w, h) { c.scale(0.75, 0.75); w = 768; h = 96; c.fillStyle = '#182a3d'; c.fillRect(0, 0, w, h); c.fillStyle = '#e0a12a'; c.fillRect(0, h - 9, w, 9); c.fillStyle = '#efe9d8'; c.font = '700 58px "Helvetica Neue", Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('DOWNTOWN HELIPORT', w / 2, 46, 720); });
  Y.pic('helirule', 240, 150, function (c, w, h) { c.scale(0.75, 0.75); w = 320; h = 200; c.fillStyle = '#efe9d8'; c.fillRect(0, 0, w, h); c.fillStyle = '#a3271d'; c.fillRect(0, 0, w, 52); c.fillStyle = '#efe9d8'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 30px Arial, sans-serif'; c.fillText('MIND YOUR HAT', w / 2, 27); c.fillStyle = '#222'; c.font = '600 22px Arial, sans-serif'; ['Blades turning beyond here.', 'We have a box of hats.', 'None of them is yours.'].forEach(function (s, i) { c.fillText(s, w / 2, 84 + i * 36, 300); }); });
  var PADS = [[13, -64], [13, -38], [-20, 17.5], [12, 17.5], [42, 17.5]], FLY = { 1: '#8c1a1c', 3: '#e9e7e0' }, YAW = -31 * PI / 180;   // FLY: which pads have a helicopter of the Cars' own (they paint the H)
  RP.Sets.define('heliport', { x: 1352, z: 6458, yaw: YAW, r: 86, y: 0.15, area: [[-44, 4], [-1, 4], [-1, -80], [26, -80], [26, 4], [55, 4], [55, 31], [-44, 31]], clear: [[-46, 2], [-3, 2], [-3, -90], [28, -90], [28, 2], [64, 2], [64, 34], [-46, 34]],
    spots: { pad: [12, 17.5, PI], gate: [-40, 17.5, PI / 2] },
    build: function (L) {
      var i, s; L.slab('patchy', 12.6, -38, 26, 81, 0, { c: '#77787a' }); L.slab('patchy', 6, 17.6, 97, 25, 0, { c: '#77787a' });
      PADS.forEach(function (p, i) { L.slab('patchy', p[0], p[1], 17, 17, 0, { c: '#4c5053', y: 0.01 }); L.paint('pic', p[0], p[1], 16, 16, i < 2 ? 0 : PI / 2, { p: FLY[i] ? Y.picId.helisq : Y.picId.helih, y: 0.018, wear: 0.35 }); for (var k = 0; k < 4; k++) for (var j = -1; j < 2; j++) { var a = k * PI / 2, u = j * 8.6, v = 8.6; if (j === 1) continue; L.add('padlight', p[0] + u * Math.cos(a) + v * Math.sin(a), p[1] + v * Math.cos(a) - u * Math.sin(a), 0, { solid: false }); } L.paint('oil', p[0] + 1.5, p[1] + 1, 3, 3, i); });
      // the yellow line taxiing goes by, the edge, hatching before the building
      L.paint('line', 13, -10, 0.16, 38, 0, { c: '#d9a21b' }); L.paint('line', 11, 6.6, 0.16, 92, PI / 2, { c: '#d9a21b' }); L.paint('hatch', -38, 17.5, 8, 22, 0, { c: '#d9a21b', wear: 0.4 }); [[0.4, -38, 80, 0], [25, -38, 80, 0]].forEach(function (l) { L.paint('line', l[0], l[1], 0.2, l[2], l[3], { c: '#d9d6cc' }); });
      for (i = 0; i < 7; i++) L.paint('cracks', -30 + i * 14, 9 + (i * 5 % 3) * 7, 6, 6, i, { p: 0.4 });
      if (RP.Helis && RP.Helis.AT) for (i in FLY) { var w = RP.Sets.place(RP.Sets.get('heliport'), PADS[i]); RP.Helis.AT.push([w.x, w.z, YAW + (i < 2 ? PI : -PI / 2), FLY[i], 0.15]); }
      L.add('windsock', 24, 5.6, 0.7); L.add('fuelstore', -33.5, 28, PI); L.fence([[-38, 25], [-38, 30.6], [-29, 30.6], [-29, 25]], { h: 2.4 }); [[-41, 8], [-41, 27.5]].forEach(function (p) { L.add('lighttower', p[0], p[1], PI / 2); });
      L.sign('heliname', -43.2, 5.4, 17.5, 11, 0, PI / 2); L.add('ybench', -42, 13, PI / 2); L.add('ybench', -42, 21, PI / 2); [[-36.5, 6.6], [-36.5, 28.6], [-31, 24], [-28, 24]].forEach(function (p) { L.add('coney', p[0], p[1], 0); });
      L.add('signpost', -37, 11.5, PI / 2); L.sign('helirule', -36.94, 1.9, 11.5, 1.5, 0, PI / 2); void s;
    }
  });
})();
