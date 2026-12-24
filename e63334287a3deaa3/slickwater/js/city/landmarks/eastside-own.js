/*
 * What eastside.js's lines can't say, by hand: pieces added to some of its buildings (RP.East.more), and the places without a building: the mouth of the Queens-Midtown Tunnel between 36th and
 * 37th, the ferry landing at 35th Street and the heliport at 34th.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, E = L.E, V = RP.Villages, O = RP.East, M = O.more, PI = Math.PI, P0 = { plain: true }, PU = { plain: true, under: true };
  S('esPane', { kind: 1, bay: 1.2, fh: 1.5, w: 1.14, h: 1.42, sill: 0.04, n: 1, dep: 0.05, px: 1, py: 1, fr: 0.05, wall: '#4c4334', mu: '#4c4334', tex: 'stucco', bl: 0, e: 0, lit: 2.2, f0: 0.08 }); S('esDark', { kind: 0, tex: 'stucco', wall: '#17191b', rough: 0.5 }); S('esStain', { kind: 1, bay: 0.55, fh: 0.7, w: 0.5, h: 0.65, sill: 0.02, dep: 0.03, px: 1, py: 1, fr: 0.02, tex: 'stucco', wall: '#33332f', mu: '#33332f', gl: '#8f8c9c', bl: 0, e: 0, lit: 1.6, f0: 0.06, rough: 0.6 });
  S('esTile', { kind: 0, tex: 'stucco', wall: '#bdbcb0', jw: 0.6, jh: 0.3, rough: 0.35, grit: 0.4 }); S('esGreen', { kind: 0, tex: 'stucco', wall: '#1f5a41', rough: 0.5, grit: 0.2 }); S('esBlue', { kind: 0, tex: 'stucco', wall: '#274c73', rough: 0.5, grit: 0.2 }); S('esWhite', { kind: 0, tex: 'stucco', wall: '#cfcfc8', rough: 0.5, grit: 0.3 }); S('esLawn', { kind: 0, tex: 'lawn', wall: '#5a6f38', rough: 0.95 });
  S('esGlassRoof', { kind: 1, bay: 1.6, fh: 1.6, w: 1.5, h: 1.5, sill: 0.05, dep: 0.02, px: 1, py: 1, fr: 0.03, wall: '#c5c9c8', mu: '#c5c9c8', tex: 'stucco', bl: 0, e: 0, lit: 0, f0: 0.15 }); S('esGlow', { kind: 4, wall: '#ffe9c0', sp: '#d9d6cb', glow: 1.1 }); S('esGlowG', { kind: 4, wall: '#5dff9a', sp: '#2f6b48', glow: 1 });
  // an arch-headed piece of surface, w wide, from y, h high to the springing
  function arch(k, x, y, w, h, z, s) { var P = [[x - w / 2, y, z], [x + w / 2, y, z]], i; for (i = 0; i <= 10; i++) P.push([x + Math.cos(PI * i / 10) * w / 2, y + h + Math.sin(PI * i / 10) * w / 2, z]); k.poly(P, s, { n: [0, 0, 1], win: s === 'esStain' }); }

  // ------------------------------------------------------------------ the Church of Our Saviour, Park Avenue at 38th: limestone, round arches, a square tower on the corner
  M.esPark59 = { door: 1, shell: function (k) {
    k.at(916.15, 583.25, -PI / 2); arch(k, 0, 5.1, 5.4, 4.4, 0.06, 'esStain'); V.ring(k, 0, 9.5, 5.4, 0.7, 0.35, 'esStone', { n: 10 }); [-1, 1].forEach(function (s) { V.slab(k, s * 3.05 - 0.35, s * 3.05 + 0.35, 5.1, 9.5, 0.35, 'esStone'); V.slab(k, s * 7.9 - 0.7, s * 7.9 + 0.7, 5.1, 16.4, 0.4, 'esfLimeP'); });
    k.poly([[-8.8, 16.1, 0.02], [8.8, 16.1, 0.02], [0, 21.5, 0.02]], 'esfLimeP', { n: [0, 0, 1] }); [-1, 1].forEach(function (s) { k.quad([s * 9, 16, s > 0 ? 0.4 : -8.4], [s * 9, 16, s > 0 ? -8.4 : 0.4], [0, 21.7, s > 0 ? -8.4 : 0.4], [0, 21.7, s > 0 ? 0.4 : -8.4], 'esfGreyP', P0); });
    [[936.7, 570.9, -PI / 2], [940.4, 567.5, PI], [944.2, 570.9, PI / 2], [940.4, 574.3, 0]].forEach(function (f) { k.at(f[0], f[1], f[2]); [-1, 1].forEach(function (s) { arch(k, s * 1.5, 27.6, 1.9, 5.2, 0.05, 'esDark'); V.ring(k, s * 1.5, 32.8, 1.9, 0.3, 0.2, 'esStone', { n: 6, inner: false }); }); V.slab(k, -3.9, 3.9, 26, 26.5, 0.3, 'esStone', { under: true }); });
    k.at(); k.loft([[[936.3, 38.4, 567.1], [944.6, 38.4, 567.1], [944.6, 38.4, 574.7], [936.3, 38.4, 574.7]], [[940.3, 43, 570.8], [940.5, 43, 570.8], [940.5, 43, 571], [940.3, 43, 571]]], 'esfGreyP', { flat: true, close: true, flip: true });
    k.at(931, 577.5, PI); for (var i = 0; i < 3; i++) arch(k, -4 + i * 4, 18.2, 1.5, 3.4, 0.05, 'esStain');
  }, detail: function (k) {
    k.at(916.15, 583.25, -PI / 2); E.doors(k, 0, 3, 3.6, 'door', 0.12); V.ring(k, 0, 3.6, 3, 0.35, 0.4, 'esStone', { n: 8 }); arch(k, 0, 3.6, 3, 0, 0.1, 'esStain'); for (var i = 0; i < 4; i++) V.slab(k, -3 - i * 0.35, 3 + i * 0.35, 0.1, 0.72 - i * 0.16, 0.9 + i * 0.35, 'esfGreyP');
    V.rails(k, -8.8, -3.9, 1.2, 0.15, 1, {}); V.rails(k, 3.9, 8.8, 1.2, 0.15, 1, {}); [-1, 1].forEach(function (s) { V.lantern(k, s * 2.6, 2.6, 0.75, 0.6); arch(k, s * 5.2, 6.4, 1.1, 3, 0.06, 'esStain'); }); V.text(k, 'CHURCH OF OUR SAVIOUR', 0, 13.3, 0.42, 0.06, 'esBronze', { w: 0.9 }); k.box(0, 0.1, 0.24, 0.24, 21.6, 24.2, 'esStone', P0); k.box(0, 0.1, 1.2, 0.24, 23, 23.24, 'esStone', P0);
  } };

  // ------------------------------------------------------------------ the tunnel's ventilation building by the river at 41st: buff brick, eight sides, tall slits of louvres
  M.esFirst = { shell: function (k, d) {
    O.eachWall(d.t[0][2], function (x0, z0, x1, z1) { var l = O.stand(k, x0, z0, x1, z1), n = Math.floor((l - 2.4) / 3.3); for (var i = 0; i < n; i++) { var x = (i - (n - 1) / 2) * 3.3; V.slab(k, x - 0.85, x + 0.85, 8, 25.4, 0.05, 'esLouv', { noEnds: true, win: true }); V.slab(k, x - 1.1, x + 1.1, 25.4, 25.9, 0.18, 'esStone', { under: true }); V.slab(k, x - 1.1, x + 1.1, 7.5, 8, 0.18, 'esStone', { under: true }); } });
  }, detail: function (k, d) { O.eachWall(d.t[0][2], function (x0, z0, x1, z1, i) { var l = O.stand(k, x0, z0, x1, z1); if (l < 14) return; E.doors(k, 0, 2.4, 2.9, 'door', 0.12); if (i % 3 === 0) V.text(k, 'QUEENS-MIDTOWN TUNNEL', 0, 5.6, 0.55, 0.12, 'esBronze', { w: 0.9 }); }); } };

  // ------------------------------------------------------------------ the post office on 23rd: limestone, five tall bays in bronze
  M.es23e149 = { door: 1, shell: function (k, d) {
    k.at(1129.2, 1737.2, 0); for (var i = 0; i < 5; i++) { var x = (i - 2) * 4.4; V.slab(k, x - 1.35, x + 1.35, 2.1, 8.8, 0.05, 'esPane', { noEnds: true, win: true }); V.slab(k, x - 1.35, x + 1.35, 5.1, 5.7, 0.14, 'esBronze', { under: true }); } for (i = 0; i < 6; i++) V.slab(k, (i - 2.5) * 4.4 - 0.6, (i - 2.5) * 4.4 + 0.6, 2, 9.1, 0.32, 'esfLimeP'); V.slab(k, -11.8, 11.8, 9.1, 9.6, 0.42, 'esStone', { under: true });
    k.at(1137, 1677.2, PI); for (i = 0; i < 7; i++) { x = (i - 3) * 5; V.slab(k, x - 1.2, x + 1.2, 2.2, 6.4, 0.05, 'esPane', { noEnds: true, win: true }); }
  }, detail: function (k) {
    k.at(1129.2, 1737.2, 0); V.text(k, 'UNITED STATES POST OFFICE', 0, 10.1, 0.75, 0.06, 'esBronze', { w: 1.1 }); [-1, 1].forEach(function (s) { E.doors(k, s * 8.8, 2, 2.7, 'glassDoor', 0.16); V.slab(k, s * 8.8 - 1.3, s * 8.8 + 1.3, 2.7, 3, 0.3, 'esBronze', { under: true }); V.lantern(k, s * 6.6, 2.7, 0.65, 0.8); }); V.slab(k, -10.4, 10.4, 0.1, 0.5, 0.6, 'esfGreyP'); E.flag(k, 0, 11.2, 0.4, 5, 'us');
  } };

  // ------------------------------------------------------------------ the old Police Academy on 20th: blue panels over a stone foot, green lamps at its doors, the precinct on 21st behind
  M.es20e205 = { door: 0, detail: function (k) {
    k.at(1317.7, 1979.3, 0); V.text(k, 'POLICE ACADEMY', 11, 3.95, 0.6, 0.12, 'esStone', { w: 1 }); [-1, 1].forEach(function (s) { V.lantern(k, s * 4.4, 2.3, 0.4, 0.7, 'vIron', 'esGlowG'); }); E.flag(k, -8, 6, 0.3, 5, 'us');
    k.at(1339.5, 1925, PI); V.text(k, '13TH PRECINCT', 0, 4, 0.6, 0.12, 'esStone', { w: 1 }); E.doors(k, 0, 3, 2.6, 'glassDoor', 0.1); V.slab(k, -2.6, 2.6, 3, 3.3, 1.8, 'esStone', { under: true }); [-1, 1].forEach(function (s) { V.lantern(k, s * 2.2, 2.2, 0.4, 0.7, 'vIron', 'esGlowG'); }); E.flag(k, 6, 6, 0.3, 5, 'us');
  } };

  // ------------------------------------------------------------------ the old Lying-In Hospital, Second at 17th: a temple of arches on the roof
  M.esSecond305 = { shell: function (k) {
    var W = [[1407.65, 2175.8, PI / 2, 5, 5.4], [1400.2, 2160, PI, 2, 5]]; W.forEach(function (f) { k.at(f[0], f[1], f[2]); V.slab(k, -f[3] * f[4] / 2, f[3] * f[4] / 2, 42.8, 51.8, 0.12, 'esTerra'); for (var i = 0; i < f[3]; i++) { var x = (i - (f[3] - 1) / 2) * f[4]; arch(k, x, 44, 2.6, 3.6, 0.16, 'esDark'); V.ring(k, x, 47.6, 2.6, 0.35, 0.34, 'esStone', { n: 6, inner: false }); [-1, 1].forEach(function (s) { k.lathe(x + s * 1.9, 0.45, [[0.28, 43.2], [0.24, 48.9]], 8, 'esStone'); }); } V.run(k, -f[3] * f[4] / 2 - 0.4, f[3] * f[4] / 2 + 0.4, 49.6, V.belt(0.7, 0.7), 'esStone'); });
    k.at(1407.65, 2175.8, PI / 2); k.poly([[-7, 52, 0.4], [7, 52, 0.4], [0, 55, 0.4]], 'esTerra', { n: [0, 0, 1] }); k.quad([7, 52, 0.4], [7, 52, -5], [0, 55, -5], [0, 55, 0.4], 'esCopper', P0); k.quad([-7, 52, -5], [-7, 52, 0.4], [0, 55, 0.4], [0, 55, -5], 'esCopper', P0);
  }, detail: function (k) { k.at(1406.75, 2176, PI / 2); [-1, 1].forEach(function (s) { k.column(s * 1.9, 1, 0.34, 0.6, 4.6, 'esStone'); V.disc(k, s * 7.5, 6.4, 0.9, 0.3, 'esTerra', 16); V.disc(k, s * 7.5, 6.4, 0.62, 0.34, 'esStone', 12); }); V.slab(k, -2.8, 2.8, 4.6, 5.5, 1.5, 'esStone', { under: true }); V.text(k, 'RUTHERFORD PLACE', 0, 4.8, 0.45, 1.53, 'esBronze', { w: 0.9 }); E.doors(k, 0, 2.4, 3.2, 'door', 0.14); } };

  // ------------------------------------------------------------------ The Future, 32nd at Third: balconies like the teeth of a saw, in perforated metal
  M.es32e200 = { shell: function (k, d, q) {
    [[1225.35, 1088.7, -PI / 2, [-6.9, 4.4, 8.6]]].forEach(function (f) { k.at(f[0], f[1], f[2]); f[3].forEach(function (x) { for (var y = q.gh + q.f; y < 109; y += q.f) { var a = [x - 2.1, y, 0], b = [x + 0.8, y, 2], c = [x + 2.1, y, 0], up = function (p, h) { return [p[0], p[1] + h, p[2]]; }; k.poly([a, c, b].map(function (p) { return up(p, 0.1); }).reverse(), 'esSlab', { n: [0, 1, 0] }); k.poly([a, c, b].map(function (p) { return up(p, -0.12); }), 'esSlab', { n: [0, -1, 0] }); k.quad(up(a, -0.12), up(b, -0.12), up(b, 1.15), up(a, 1.15), 'esRail', P0); k.quad(up(b, -0.12), up(c, -0.12), up(c, 1.15), up(b, 1.15), 'esRail', P0); } }); });
  } };

  // ------------------------------------------------------------------ small churches: a gable on the street, an arched door, a big window with lancets beside it
  // o: s the stone of the trim, wall, round (else pointed), rise of the gable over the eaves, eave: height of the wall in front, t: [x, width, height] a tower, name, back: how deep the roof
  // Good Shepherd as photographed: purple brick with bands and corner stones of limestone, one great pointed window with stone tracery to the left, a lesser gable over the door to the right
  function pointed(x, w, y, s, n) { var P = [], i, r = w, h = w / 2; for (i = 0; i <= n; i++) { var a = Math.PI / 3 * i / n; P.push([x - h + r * Math.cos(a), y + r * Math.sin(a) * s]); } for (i = n - 1; i >= 0; i--) { a = Math.PI / 3 * i / n; P.push([x + h - r * Math.cos(a), y + r * Math.sin(a) * s]); } return P; }
  function goth(k, w, e, r, near) {
    var x = -w * 0.16, W = 5, y0 = 4.6, y1 = 10.2, st = 'esStone', z = near ? 0.12 : 0.08, i, j, P;
    if (!near) { P = [[x - W / 2, y0, z], [x + W / 2, y0, z]].concat(pointed(x, W, y1, 1, 6).map(function (p) { return [p[0], p[1], z]; })); k.poly(P, 'esStain', { n: [0, 0, 1], win: true }); [1.3, 4.1, 7.6, 11.2].forEach(function (y) { [[-w / 2, x - W / 2 - 0.5], [x + W / 2 + 0.5, w / 2]].forEach(function (q) { V.slab(k, q[0], q[1], y, y + 0.32, 0.1, st); }); });
      k.poly([[w * 0.19, e - 3, 0.5], [w * 0.49, e - 3, 0.5], [w * 0.49, e + 1, 0.5], [w * 0.34, e + 5, 0.5], [w * 0.19, e + 1, 0.5]], 'es_mulb_Po', { n: [0, 0, 1] }); V.slab(k, w * 0.19, w * 0.49, 0, e - 3, 0.5, 'es_mulb_Po'); k.poly([[w * 0.28, e - 2.6, 0.56], [w * 0.4, e - 2.6, 0.56], [w * 0.4, e, 0.56], [w * 0.34, e + 1.4, 0.56], [w * 0.28, e, 0.56]], 'esStain', { n: [0, 0, 1], win: true }); return; }
    var A = pointed(x, W, y1, 1, 8), B = pointed(x, W + 0.9, y1, 1, 8); for (i = 0; i + 1 < A.length; i++) k.quad([A[i][0], A[i][1], 0.3], [B[i][0], B[i][1], 0.3], [B[i + 1][0], B[i + 1][1], 0.3], [A[i + 1][0], A[i + 1][1], 0.3], st, P0);
    [-1, 1].forEach(function (s) { V.slab(k, x + s * (W / 2 + 0.22) - 0.23, x + s * (W / 2 + 0.22) + 0.23, y0, y1, 0.3, st); for (j = 0; j < 9; j++) V.slab(k, x + s * (W / 2 + 0.6) - 0.3, x + s * (W / 2 + 0.6) + 0.3, y0 + j * 0.66, y0 + j * 0.66 + 0.33, 0.16, st); }); V.slab(k, x - W / 2 - 0.7, x + W / 2 + 0.7, y0 - 0.4, y0, 0.5, st, { under: true });
    for (i = 1; i < 6; i++) V.slab(k, x - W / 2 + i * W / 6 - 0.07, x - W / 2 + i * W / 6 + 0.07, y0, y1 + 0.2, 0.22, st); for (i = 0; i < 6; i++) { var c = pointed(x - W / 2 + (i + 0.5) * W / 6, W / 6, y1 - 0.1, 1.1, 3); for (j = 0; j + 1 < c.length; j++) V.stroke(k, c[j][0], c[j][1], c[j + 1][0], c[j + 1][1], 0.1, 0.22, st); }
    [[x, y1 + 2.7, 0.55], [x - 0.85, y1 + 1.5, 0.52], [x + 0.85, y1 + 1.5, 0.52]].forEach(function (q) { V.ring(k, q[0], q[1], q[2] * 1.5, 0.12, 0.22, st, { n: 6 }); for (i = 0; i < 6; i++) { var a = Math.PI + Math.PI * i / 6, b = Math.PI + Math.PI * (i + 1) / 6, R = q[2] * 0.83; V.stroke(k, q[0] + R * Math.cos(a), q[1] + R * Math.sin(a), q[0] + R * Math.cos(b), q[1] + R * Math.sin(b), 0.12, 0.22, st); } });
    V.stroke(k, w * 0.19, e + 1, w * 0.34, e + 5, 0.4, 0.62, st); V.stroke(k, w * 0.34, e + 5, w * 0.49, e + 1, 0.4, 0.62, st); V.disc(k, w * 0.34, e + 2.8, 0.55, 0.56, st, 14); V.disc(k, w * 0.34, e + 2.8, 0.38, 0.6, 'esDark', 14); [0.2, 0.48].forEach(function (u) { for (j = 0; j < 18; j++) V.slab(k, w * u - (j % 2 ? 0.2 : 0.34), w * u + (j % 2 ? 0.2 : 0.34), 0.4 + j * 0.66, 0.73 + j * 0.66, 0.6, st); });
  }
  function church(id, o) {
    var A = function (k, x, y, w, h, z, st) { if (o.round) arch(k, x, y, w, h, z, st); else { var P = V.pointed(x, y, w, h, 5), Q = [], i; for (i = 0; i < P.length; i += 2) Q.push([P[i], P[i + 1], z]); k.poly(Q, st, { n: [0, 0, 1], win: st === 'esStain' }); } }, st = o.s || 'esStone';
    M[id] = { door: 1, shell: function (k, d, q) {
      var f = d.s[0], w = f[3], e = o.eave, r = o.rise, b = -(o.back || 14), g = w / 2 - (o.t ? 0 : 0.2), W = q.plain; O.front(k, f); if (d.t[0][1] < e) V.slab(k, -w / 2, w / 2, d.t[0][1] - 0.1, e, 0, W, { z0: b, noEnds: false });
      k.poly([[-g, e, 0.05], [g, e, 0.05], [0, e + r, 0.05]], W, { n: [0, 0, 1] }); k.quad([g, e, 0.3], [g, e, b], [0, e + r, b], [0, e + r, 0.3], 'esSlate', P0); k.quad([-g, e, b], [-g, e, 0.3], [0, e + r, 0.3], [0, e + r, b], 'esSlate', P0);
      [-1, 1].forEach(function (s) { var a = Math.atan2(r, g), c = 0.45; k.quad([s > 0 ? 0 : -g - 0.2, s > 0 ? e + r : e - 0.1, 0.35], [s > 0 ? g + 0.2 : 0, s > 0 ? e - 0.1 : e + r, 0.35], [s > 0 ? g + 0.2 : 0, s > 0 ? e + c : e + r + c + 0.1, 0.35], [s > 0 ? 0 : -g - 0.2, s > 0 ? e + r + c + 0.1 : e + c, 0.35], st, P0); });
      if (o.goth) { goth(k, w, e, r, false); return; }
      var bw = w * 0.34, y = o.y || 5; A(k, 0, y, bw, (e - y) * 0.62, 0.1, 'esStain'); if (o.round) V.ring(k, 0, y + (e - y) * 0.62, bw, 0.35, 0.3, st, { n: 8, inner: false }); [-1, 1].forEach(function (s) { A(k, s * w * 0.33, y - 0.6, w * 0.09, (e - y) * 0.45, 0.1, 'esStain'); V.slab(k, s * w * 0.46 - 0.3, s * w * 0.46 + 0.3, 0, e * 0.9, 0.35, W); });
      if (o.t) { var t = o.t, tw = t[1] / 2; k.box(t[0], -tw + 0.4, t[1], t[1], 0, t[2], W, P0); k.cornice([t[0] - tw, -t[1] + 0.4, t[0] + tw, -t[1] + 0.4, t[0] + tw, 0.4, t[0] - tw, 0.4], t[2] - 0.5, V.belt(0.5, 0.3), st); A(k, t[0], t[2] - 5.4, t[1] * 0.4, 3, 0.45, 'esDark'); if (t[3]) k.lathe(t[0], -tw + 0.4, [[tw * 1.3, t[2]], [0, t[2] + t[3]]], 4, 'esSlate', { flat: true }); }
    }, detail: function (k, d, q) {
      O.front(k, d.s[0]); var w = d.s[0][3], x = o.door || 0; if (o.goth) goth(k, w, o.eave, o.rise, true); A(k, x, 0.5, 2.1, 1.9, 0.16, 'door'); if (o.round) V.ring(k, x, 2.4, 2.1, 0.3, 0.4, st, { n: 8 }); [-1, 1].forEach(function (s) { V.slab(k, x + s * 1.3 - 0.2, x + s * 1.3 + 0.2, 0.1, 2.5, 0.4, st); V.lantern(k, x + s * 1.9, 2.2, 0.3, 0.5); }); for (var i = 0; i < 3; i++) V.slab(k, x - 1.5 - i * 0.3, x + 1.5 + i * 0.3, 0.1, 0.5 - i * 0.14, 0.6 + i * 0.32, 'esfGreyP');
      k.box(0, 0.1, 0.16, 0.16, o.eave + o.rise + 0.4, o.eave + o.rise + 2.2, st, P0); k.box(0, 0.1, 0.9, 0.16, o.eave + o.rise + 1.4, o.eave + o.rise + 1.56, st, P0); V.rails(k, -w / 2 + 0.2, x - 1.9, 1, 0.15, 0.95, {}); V.rails(k, x + 1.9, w / 2 - 0.2, 1, 0.15, 0.95, {}); if (o.name) V.sign(k, w * 0.18, w * 0.46, 1.4, 2.5, 0.12, 'esDark', o.name, 'esStone', { h: 0.26 });
    } };
  }
  if (V.photo) V.photo();
  // the old Kips Bay brewery, First Avenue from 37th to 38th Street: two buildings, a dome of green copper on either corner, green bays at the corner of 37th
  (function () {
    // (the tower at 316 Third Avenue reaches out over the old tenement on the corner of 24th Street, which is a house of eastsidephoto.js)
    var A = RP.EastData.ewThird318; if (A) { A.c = [1177, 1686.5]; A.f = 21; A.y = 2006; A.s = []; A.t = [[14.6, 63.6, [1164.6, 1682.8, 1164.6, 1685.1, 1190.8, 1685.1, 1190.8, 1682.8]]]; O.towers({ ewThird318: 'k white NWN | Glass 5 | noshops' }); }
    // (the City measured the domes as boxes on the roof: out with those)
    [['esFirst650', 1668, 624], ['esFirst656', 1668, 569]].forEach(function (u) { var d = RP.EastData[u[0]]; if (d) d.t = d.t.filter(function (t) { return t[0] < 20 || t[2].length > 8 || !V.inside(t[2], u[1], u[2]); }); });
    function dome(k, x, z, y) { k.at(); k.lathe(x, z, [[3.5, y], [3.5, y + 0.5], [3.25, y + 0.6], [3.2, y + 2], [2.7, y + 3.3], [1.7, y + 4.3], [0.75, y + 4.8], [0.75, y + 5.5], [0.3, y + 5.9], [0, y + 7]], 14, 'esCopper'); [-Math.PI / 2, Math.PI, 0, Math.PI / 2].forEach(function (a) { k.at(x, z, a); V.slab(k, -0.75, 0.75, y + 0.6, y + 2.3, 3.45, 'esCopper', { z0: 2.2 }); V.disc(k, 0, y + 1.5, 0.5, 3.48, 'esDark', 10); }); k.at(); }
    M.esFirst650 = { shell: function (k) { dome(k, 1668.6, 623.6, 27.7); [[1665.1, 623.9, -PI / 2], [1668.3, 627.1, 0]].forEach(function (f) { k.at(f[0], f[1], f[2]); V.slab(k, -1.5, 1.5, 5, 12, 0.7, 'esCopper', { under: true }); for (var j = 0; j < 2; j++) k.quad([-1.3, 5.9 + j * 3.5, 0.72], [1.3, 5.9 + j * 3.5, 0.72], [1.3, 8.1 + j * 3.5, 0.72], [-1.3, 8.1 + j * 3.5, 0.72], 'vPane', { u: 0 }); }); k.at(); }, detail: function (k) { k.at(1665.1, 604, -PI / 2); V.slab(k, -4, 4, 4.6, 5.2, 0.3, 'esRustRed', { under: true }); [-3.9, -1.3, 1.3, 3.9].forEach(function (x) { V.slab(k, x - 0.2, x + 0.2, 0.1, 4.6, 0.3, 'esRustRed'); }); k.at(); } };
    M.esFirst656 = { shell: function (k) { dome(k, 1668.5, 569.5, 26.3); } };
  })();
  S('esSlate', { kind: 0, tex: 'stucco', wall: '#565b60', rough: 0.8, grit: 0.7 });
  church('es27e221', { round: 1, eave: 11.5, rise: 3.8, name: 'ST ILLUMINATOR' }); church('es31e238', { eave: 12.5, rise: 8.6, back: 24, name: 'GOOD SHEPHERD', goth: 1, door: 5.6 }); church('es22e151', { eave: 15, rise: 7.6, back: 20, y: 6, name: 'GUSTAVUS ADOLPHUS', s: 'esBrown' }); church('es34e152', { eave: 8.6, rise: 3.6, back: 24, name: 'ARMENIAN EVANGELICAL' });
  church('es20e332', { eave: 7.6, rise: 4, back: 24, y: 4, name: 'HOLY TRINITY' }); church('es17e143', { round: 1, eave: 5.6, rise: 2.4, back: 18, y: 3.6, name: 'ST JOHN' }); S('esBrown', { kind: 0, tex: 'stucco', wall: '#6a4d3e', rough: 0.85 });
  // the Greek church on 15th: a plain box of 1961 with a mosaic band and a cross
  M.es15e244 = { door: 1, shell: function (k, d) { O.front(k, d.s[1]); for (var i = 0; i < 5; i++) V.slab(k, -5.6 + i * 2.8 - 0.35, -5.6 + i * 2.8 + 0.35, 4.6, 13.4, 0.05, 'esStain', { noEnds: true, win: true }); O.front(k, d.s[0]); for (i = 0; i < 8; i++) V.slab(k, -10.5 + i * 3 - 0.35, -10.5 + i * 3 + 0.35, 4.6, 13.4, 0.05, 'esStain', { noEnds: true, win: true }); }, detail: function (k, d) { O.front(k, d.s[1]); E.doors(k, 0, 3, 2.8, 'door', 0.12); V.slab(k, -2.6, 2.6, 3, 3.4, 1.6, 'esStone', { under: true }); k.box(0, 0.25, 0.3, 0.2, 8, 13, 'esBronze', P0); k.box(0, 0.25, 2.6, 0.2, 11, 11.3, 'esBronze', P0); V.text(k, "ST MARY'S", 0, 3.7, 0.5, 0.1, 'esBronze', { w: 0.9 }); } };
  // ------------------------------------------------------------------ two branches of the public library, two firehouses, the art school on 23rd, the Scandinavians on Park
  M.es23e226 = { door: 1, shell: function (k, d) { O.front(k, d.s[0]); [-4.7, 0, 4.7].forEach(function (x) { arch(k, x, 1.6, 2.9, 3.6, 0.08, 'esStain'); V.ring(k, x, 5.2, 2.9, 0.35, 0.28, 'esStone', { n: 8, inner: false }); }); }, detail: function (k, d) { O.front(k, d.s[0]); V.text(k, 'NEW YORK PUBLIC LIBRARY', 0, 7.3, 0.55, 0.08, 'esBronze', { w: 0.9 }); E.doors(k, 4.7, 1.8, 2.8, 'door', 0.14); [3.3, 6.1].forEach(function (x) { V.lantern(k, x, 2.4, 0.4, 0.6); }); E.flag(k, 0, 8.6, 0.3, 4, 'us'); } };
  M.esThird446 = { detail: function (k) { k.at(1188.95, 1133.5, PI / 2); V.sign(k, -2.4, 2.4, 4.2, 5.1, 0.16, 'esStone', 'PUBLIC LIBRARY', 'vBlack', { h: 0.42 }); k.at(1176.6, 1128.65, PI); V.text(k, 'KIPS BAY LIBRARY', 0, 6.4, 0.7, 0.06, 'esStone', { w: 0.9 }); } };
  function fire(id, words, w, n) { M[id] = { door: 1, shell: function (k, d) { O.front(k, d.s[0]); for (var i = 0; i < n; i++) { var x = (i - (n - 1) / 2) * (w + 1); V.slab(k, x - w / 2, x + w / 2, 0.05, 4, 0.12, 'esRed', { noEnds: true }); V.slab(k, x - w / 2 - 0.25, x + w / 2 + 0.25, 4, 4.35, 0.25, 'esStone', { under: true }); [1, 2, 3].forEach(function (j) { V.slab(k, x - w / 2 + 0.3, x + w / 2 - 0.3, 1.5 + j * 0.02, 1.52 + j * 0.02, 0.14, 'esDark', { noEnds: true }); }); V.slab(k, x - w / 2 + 0.4, x + w / 2 - 0.4, 2.3, 3.1, 0.14, 'glassDoor', { noEnds: true }); } }, detail: function (k, d) { O.front(k, d.s[0]); V.sign(k, -Math.min(w, 3.4), Math.min(w, 3.4), 4.45, 5.15, 0.12, 'esRed', words, 'vWhite', { h: 0.4 }); [-1, 1].forEach(function (s) { V.lantern(k, s * (n * (w + 1) / 2 + 0.1), 2.6, 0.35, 0.6, 'vIron', 'neonRed'); }); E.flag(k, 0, 6.2, 0.3, 4, 'us'); } }; }
  fire('es40e238', 'ENGINE 21', 4, 1); fire('es29e238', 'ENGINE 16  LADDER 7', 4.4, 2);
  M.es23e209 = { detail: function (k) { k.at(1276.8, 1737.95, 0); V.text(k, 'VISUAL ARTS', -6.2, 5.6, 0.6, 0.12, 'vWhite', { w: 1 }); [-9.4, -5.6, 5.6, 9.4].forEach(function (x) { k.tube([[x, 15.6, 0], [x, 15.6, 1.5]], 0.05, 5, 'steel'); k.quad([x, 9.6, 0.25], [x, 9.6, 1.35], [x, 15.5, 1.35], [x, 15.5, 0.25], 'esRed', { plain: true }); k.quad([x, 9.6, 1.35], [x, 9.6, 0.25], [x, 15.5, 0.25], [x, 15.5, 1.35], 'esRed', { plain: true }); }); } };
  M.esPark56 = { detail: function (k, d) { O.front(k, d.s[0]); [['us', -2.6], [['clothB', 'clothW', 'clothB'], 2.6]].forEach(function (f) { E.flag(k, f[1], 6.4, 0.3, 4.4, f[0]); }); } };

  // the inn in two houses of 1834 on Irving Place: it has no sign outside, only steps, a dark door with a light over it, tall parlour windows and a plain cornice
  ['esIrving56', 'esIrving56b'].forEach(function (id, i) { var x = i ? -2.4 : 2.4; M[id] = { door: 1,
    shell: function (k, d) { O.front(k, d.s[0]); var w = d.s[0][3] / 2; V.slab(k, -w, w, 13.1, 13.6, 0.4, 'esBrown', { under: true }); V.slab(k, -w, w, 0, 1.3, 0.12, 'esBrown'); V.stoopSolid(k, x, 1.7, 1.25); },
    detail: function (k, d) { O.front(k, d.s[0]); var w = d.s[0][3] / 2; V.stoop(k, x, 1.7, 1.25, { s: 'esBrown' }); V.slab(k, x - 0.62, x + 0.62, 1.25, 3.5, 0.14, 'door', { noEnds: true }); V.slab(k, x - 0.62, x + 0.62, 3.55, 4, 0.12, 'glassDoor', { noEnds: true }); [-0.8, 0.8].forEach(function (q) { V.slab(k, x + q - 0.16, x + q + 0.16, 1.25, 4.05, 0.24, 'esStone'); }); V.slab(k, x - 1.1, x + 1.1, 4.05, 4.45, 0.4, 'esStone', { under: true }); V.lantern(k, x + (i ? 1.25 : -1.25), 2.9, 0.3, 0.55);
      if (i) V.rails(k, x + 1.1, w - 0.1, 1.2, 0.15, 0.95, {}); else V.rails(k, -w + 0.1, x - 1.1, 1.2, 0.15, 0.95, {}); } }; });

  // the garage on its pier at the end of 23rd, where the seaplanes tie up: open decks, two ways in from the service road, a stair tower with the name on it
  function parking(k, x, w) { V.slab(k, x - w / 2, x + w / 2, 0.05, 2.9, 0.08, 'esDark', { noEnds: true }); [-1, 1].forEach(function (s) { V.slab(k, x + s * (w / 2 + 0.2) - 0.2, x + s * (w / 2 + 0.2) + 0.2, 0, 3.1, 0.3, 'esStripe'); }); V.slab(k, x - w / 2 - 0.4, x + w / 2 + 0.4, 2.9, 3.2, 0.35, 'esStripe', { under: true }); }
  M.esMarginal = { door: 1, shell: function (k) { k.at(2024.7, 1716.2, -PI / 2); V.slab(k, -4.2, 4.2, 0, 13.6, 0.25, 'esSlab', { z0: -5 }); k.at(2060, 1735.8, 0); parking(k, -10, 6); parking(k, 14, 6); }, detail: function (k) { k.at(2024.7, 1716.2, -PI / 2); V.sign(k, -3.6, 3.6, 8.6, 10.2, 0.34, 'esDark', 'PARKING', 'vWhite', { h: 0.95 }); V.text(k, 'SEAPLANES  MARINA', 0, 7.5, 0.5, 0.3, 'esDark', { w: 0.9 }); E.doors(k, 0, 2.2, 2.6, 'glassDoor', 0.3); } };
  M.es37e417 = { door: 1, shell: function (k, d) { O.front(k, d.s[0]); parking(k, -d.s[0][3] * 0.2, 6); }, detail: function (k, d) { O.front(k, d.s[0]); V.sign(k, -d.s[0][3] * 0.2 - 2.4, -d.s[0][3] * 0.2 + 2.4, 3.4, 4.3, 0.3, 'esDark', 'PARKING', 'vWhite', { h: 0.55 }); } };

  // ------------------------------------------------------------------ the mouth of the Queens-Midtown Tunnel: the approach from Second Avenue goes down between 36th and 37th. Here the street stays level and the lawn over the tubes is a terrace
  L.add('esTunnel', { x: 1600, z: 676, near: 140, high: 8, local: true, shell: function (k) {
    var X = 1577, H = 6.4, B = L.wound([1577, 668, 1577, 699, 1633, 699, 1633, 648, 1604, 648, 1590, 656]), n = B.length / 2, side = [], i;
    for (i = 0; i < n; i++) if (Math.abs(B[i * 2] - X) > 1 || Math.abs(B[(i * 2 + 2) % B.length] - X) > 1) side.push(i);
    k.prism(B, 0, H, 'esfLimeP', { sides: side }); k.cap(B, H - 0.1, 'esLawn'); k.cornice(B, H - 0.4, [[0, 0], [0.25, 0.1], [0.25, 0.5], [-0.35, 0.5], [-0.35, 0]], 'esStone');
    // its face with the two mouths, tiled inside, dark at the end
    k.face(X, 668, X, 699, 0, [0, 0, 31, 0, 31, 7.6, 21, 7.6, 21, 9.4, 10, 9.4, 10, 7.6, 0, 7.6], [[5, 0, 13.4, 0, 13.4, 4.9, 5, 4.9], [17.6, 0, 26, 0, 26, 4.9, 17.6, 4.9]], 'esfLimeP', { deep: 9, off: 0.5, edge: 'esTile', fill: 'esDark', rim: false });
    k.at(X, 683.5, -PI / 2); [[-15.5, 15.5, 7.6], [-5.5, 5.5, 9.4]].forEach(function (r) { V.slab(k, r[0], r[1], r[2] - 0.35, r[2], 0.75, 'esStone', { under: true, z0: -0.6 }); });
    [-6.3, 6.3].forEach(function (x) { V.slab(k, x - 4.6, x + 4.6, 4.9, 5.4, 0.72, 'esStone', { under: true }); [-2.1, 2.1].forEach(function (u) { k.quad([x + u + 0.12, 4.86, -8.6], [x + u - 0.12, 4.86, -8.6], [x + u - 0.12, 4.86, 0], [x + u + 0.12, 4.86, 0], 'esGlow', { plain: true, n: [0, -1, 0] }); }); });
    k.at(); k.solid(1609.5, 677.5, 23.5, 21.5, 0, H); k.solid(1618.5, 652, 14.5, 4, 0, H); k.solid(1583, 664, 3, 4, 0, H); [[670.5, 2.5], [683.5, 2.1], [696.5, 2.5]].forEach(function (z) { k.solid(1581.5, z[0], 4.5, z[1], 0, 9); }); k.solid(1581.5, 683.5, 4.5, 15.5, 4.9, 7.6);
  }, detail: function (k) {
    k.at(1577, 683.5, -PI / 2); V.text(k, 'QUEENS MIDTOWN', 0, 7.7, 0.95, 0.56, 'esBronze', { w: 1 }); V.text(k, 'TUNNEL', 0, 6, 0.95, 0.56, 'esBronze', { w: 1, sp: 2.6 }); [-6.3, 6.3].forEach(function (x) { V.sign(k, x - 2.6, x + 2.6, 3.9, 4.7, 0.6, 'esGreen', 'CLEARANCE 12 FT', 'vWhite', { z0: 0.4 }); });
    // the sign bridge over the approach
    k.at(1534, 683.5, -PI / 2); [-15, 15].forEach(function (x) { k.tube([[x, 0.1, 0], [x, 7.2, 0]], 0.16, 8, 'steel'); }); [6.2, 7.2].forEach(function (y) { k.tube([[-15, y, 0], [15, y, 0]], 0.09, 6, 'steel'); }); for (var i = 0; i < 12; i++) k.tube([[-15 + i * 2.5, i % 2 ? 7.2 : 6.2, 0], [-12.5 + i * 2.5, i % 2 ? 6.2 : 7.2, 0]], 0.05, 5, 'steel');
    V.sign(k, -10.6, -2, 5.3, 7.7, 0.35, 'esGreen', 'QUEENS', 'vWhite', { z0: 0.15, h: 1 }); V.sign(k, 2, 10.6, 5.3, 7.7, 0.35, 'esGreen', 'LONG ISLAND', 'vWhite', { z0: 0.15, h: 0.9 }); [-6.3, 6.3].forEach(function (x) { V.disc(k, x, 4.75, 0.3, 0.3, 'esGlowG', 10); });
    k.at(); [[1590, 660], [1604, 655], [1622, 653], [1626, 690], [1606, 694], [1590, 694]].forEach(function (p) { k.box(p[0], p[1], 6, 1.6, 6.3, 7.3, 'esLeaf', P0); });
  } });

  // ------------------------------------------------------------------ the ferry landing at the foot of 35th Street: a bridge out to a float, both under white roofs
  L.add('esFerry', { x: 1828, z: 750, near: 160, high: 8, local: true, shell: function (k) {
    var roof = function (x0, z0, x1, z1, y) { var m = (z0 + z1) / 2, q = (x0 + x1) / 2, w = x1 - x0 > z1 - z0; if (w) { k.quad([x0, y, z1], [x1, y, z1], [x1, y + 0.7, m], [x0, y + 0.7, m], 'esWhite', P0); k.quad([x1, y, z0], [x0, y, z0], [x0, y + 0.7, m], [x1, y + 0.7, m], 'esWhite', P0); k.quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], 'esWhite', { plain: true, n: [0, -1, 0] }); } else { k.quad([x1, y, z1], [x1, y, z0], [q, y + 0.7, z0], [q, y + 0.7, z1], 'esWhite', P0); k.quad([x0, y, z0], [x0, y, z1], [q, y + 0.7, z1], [q, y + 0.7, z0], 'esWhite', P0); k.quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], 'esWhite', { plain: true, n: [0, -1, 0] }); } k.box(q, m, x1 - x0, z1 - z0, y - 0.25, y, 'esBlue', P0); };
    roof(1809, 741, 1846, 747, 3.6); roof(1846, 768, 1856, 803, 3.6);
  }, detail: function (k) {
    var x, z; for (x = 1811; x < 1846; x += 6.6) [741.6, 746.4].forEach(function (z) { k.tube([[x, 0.1, z], [x, 3.4, z]], 0.09, 6, 'esWhite'); }); for (z = 770; z < 803; z += 8) [1846.8, 1855.2].forEach(function (x) { k.tube([[x, 0.1, z], [x, 3.4, z]], 0.09, 6, 'esWhite'); });
    k.at(1808.8, 744, -PI / 2); V.sign(k, -4.4, 4.4, 3.5, 4.7, 0.14, 'esBlue', 'E 34 ST FERRY', 'vWhite', { h: 0.75 }); k.at(1827, 741, PI); V.rails(k, -17, 17, 0, 0.1, 1.1, { gap: 0.5 }); k.at(1827, 747, 0); V.rails(k, -17, 17, 0, 0.1, 1.1, { gap: 0.5 }); k.at(1846.3, 786, -PI / 2); V.rails(k, -17, 17, 0, 0.1, 1.1, { gap: 0.5 });
    k.at(); for (z = 772; z < 802; z += 9) { k.box(1850, z, 0.5, 2.2, 0.45, 0.55, 'esBlue', P0); k.box(1850, z, 0.4, 0.3, 0.1, 0.45, 'esAC', P0); } k.box(1811, 748.6, 0.5, 0.9, 0.1, 1.8, 'esBlue', P0); k.box(1811, 750, 0.5, 0.9, 0.1, 1.8, 'esBlue', P0); k.solid(1811, 749.3, 0.4, 1.2, 0, 1.8);
    [[1856.6, 768], [1856.6, 785], [1856.6, 802], [1845.6, 803.5]].forEach(function (p) { k.lathe(p[0], p[1], [[0.4, -1], [0.4, 5.2], [0, 5.9]], 8, 'esWhite'); k.solid(p[0], p[1], 0.35, 0.35, 0, 5.4); });
  } });

  // ------------------------------------------------------------------ the heliport at 34th Street: a slab over the river, white rings, a low blue house, a windsock
  L.add('esHeliport', { x: 1826, z: 920, near: 170, high: 6, local: true, shell: function (k) {
    var y = 0.17, ring = function (x, z, r) { for (var i = 0; i < 24; i++) { var a = PI * i / 12, b = PI * (i + 1) / 12, p = function (t, q) { return [x + Math.cos(t) * q, y, z - Math.sin(t) * q]; }; k.poly([p(a, r - 0.35), p(a, r), p(b, r), p(b, r - 0.35)], 'esWhite', { n: [0, 1, 0] }); } [[-1.5, 0, 0.5, 5], [1.5, 0, 0.5, 5], [0, 0, 2.6, 0.5]].forEach(function (b) { k.cap([x + b[0] - b[2] / 2, z + b[1] - b[3] / 2, x + b[0] + b[2] / 2, z + b[1] - b[3] / 2, x + b[0] + b[2] / 2, z + b[1] + b[3] / 2, x + b[0] - b[2] / 2, z + b[1] + b[3] / 2], y, 'esWhite'); }); };
    ring(1834, 929, 5.6); ring(1836, 948, 5.6); k.box(1809, 902, 9, 16, 0, 3.4, 'esfGlass', { top: 'gravel' }); k.box(1809, 902, 9.8, 16.8, 3.4, 4.1, 'esBlue', { plain: true, top: 'gravel' }); k.solid(1809, 902, 4.5, 8, 0, 4.1);
  }, detail: function (k) {
    k.at(1813.95, 902, PI / 2); V.text(k, 'HELIPORT', 0, 3.5, 0.5, 0.03, 'vWhite', { w: 1 }); E.doors(k, 0, 2.2, 2.4, 'glassDoor', 0.06); k.at(1809, 910.45, 0); V.text(k, 'E 34 STREET', 0, 3.5, 0.5, 0.03, 'vWhite', { w: 1 });
    k.at(); k.tube([[1841, 0.1, 918.5], [1841, 6, 918.5]], 0.07, 6, 'esWhite'); k.tube([[1841, 5.9, 918.5], [1841.8, 5.8, 919], [1843, 5.4, 919.8]], 0.26, 8, 'clothR'); k.solid(1841, 918.5, 0.12, 0.12, 0, 6);
    k.at(1822, 917.2, 0); V.rails(k, -8, 6, 0, 0.1, 1.2, { gap: 0.6 }); for (var i = 0; i < 5; i++) { k.at(); k.box(1842.6, 922 + i * 7, 0.25, 0.25, 0.1, 0.5, 'esGlowG', P0); }
  } });

  // ------------------------------------------------------------------ 470 Park Avenue South, 31st to 32nd Street: the silk trade's two lofts of 1912, a foot painted white, and the bronze clock on it.
  // The figures and the relief on the clock are our own; outlines and heights from the tiles, i.e. the scan of 2017
  S('esSilk', { kind: 1, bay: 5.4, fh: 3.7, w: 4.1, h: 2.45, sill: 0.8, n: 3, mw: 0.16, dep: 0.3, px: 1, py: 2, fr: 0.05, tex: 'brickbuff', wall: '#9b8a70', mu: '#3f423f', bl: 0.35, e: 0.9 }); S('esSilkP', { kind: 0, tex: 'stucco', wall: '#b3a68e', rough: 0.8 });
  S('esMilk', { kind: 1, bay: 5.4, fh: 8.6, w: 4, h: 6.6, sill: 0.5, n: 1, px: 3, py: 3, fr: 0.07, dep: 0.45, tex: 'stucco', wall: '#cbcac4', mu: '#2c2f30', bl: 0, lit: 2.4, e: 0.9, rough: 0.6, grit: 0.4 }); S('esMilkP', { kind: 0 }, 'esMilk'); S('esClock', { kind: 0, tex: 'stucco', wall: '#5b4e3c', metal: 0.55, rough: 0.42, grit: 0.5 }); S('esClockF', { kind: 0, tex: 'stucco', wall: '#8d7a5c', metal: 0.4, rough: 0.5, grit: 0.3 });
  L.add('silk470', { local: true, x: 866, z: 1080, near: 150, high: 50, cut: [[865.1, 1067.5, 2], [859.8, 1096.2, 2]],
    shell: function (k) {
      var N = [854, 1049.7, 880.2, 1049.7, 880.2, 1083.5, 862.5, 1083.5, 862.5, 1080.5, 854, 1080.5], Q = [852.1, 1083.5, 880.2, 1083.5, 880.2, 1110, 849.2, 1110, 849.2, 1094, 852.1, 1094];
      k.wall(880.2, 1049.7, 880.2, 1056.6, 0, 8.6, 'esMilkP', P0); k.wall(880.2, 1056.6, 880.2, 1083.5, 0, 8.6, 'esMilk', { fl: 1 }); k.prism(N, 0, 8.6, 'esMilk', { fl: 1, sides: [0, 2, 3, 4, 5] }); k.prism(Q, 0, 8.6, 'esMilk', { fl: 1 });
      [[N, 46, 10], [Q, 61, 14]].forEach(function (b) { k.prism(b[0], 8.6, b[1], 'esSilk', { fl: b[2] }); k.cornice(b[0], 8.3, [[0, 0], [0.25, 0.1], [0.35, 0.5], [0.95, 0.8], [1.05, 1.15], [0, 1.4]], 'esMilkP'); k.cornice(b[0], b[1] - 4, [[0, 0], [0.3, 0.1], [0.3, 0.4], [0, 0.5]], 'esSilkP'); k.cornice(b[0], b[1] - 1.3, [[0, 0], [0.25, 0.2], [1, 0.9], [1.1, 1.3], [0, 1.6]], 'esSilkP'); k.cap(b[0], b[1], 'gravel'); });
      k.box(858.4, 1057.1, 8.6, 14.8, 46, 49.9, 'esSilkP', { top: 'gravel' }); k.box(871.3, 1076.4, 17, 13, 46, 48.7, 'esSilkP', { top: 'gravel' }); k.box(862.5, 1096, 24, 20, 61, 64.1, 'esSilkP', { top: 'gravel' }); k.box(858.7, 1099.2, 9.6, 10.4, 64.1, 71.9, 'esSilkP', { top: 'gravel' });
      // the clock's box, so that it is there from down the avenue
      k.at(880.2, 1053.2, PI / 2); k.box(0, 0.55, 2.1, 0.9, 4.3, 6.6, 'esClock', P0); k.at();
      k.solid(867.1, 1066.6, 13.1, 16.9, 0, 46); k.solid(865.4, 1096.7, 14.8, 13.2, 0, 61);
    },
    detail: function (k) {
      k.at(880.2, 1053.2, PI / 2); var i, z = 1.0; V.slab(k, -1.15, 1.15, 6.55, 6.72, 1.12, 'esClock', { under: true }); V.slab(k, -1.15, 1.15, 4.2, 4.36, 1.12, 'esClock', { under: true }); V.slab(k, -0.8, 0.8, 3.95, 4.2, 0.95, 'esClock', { under: true });
      V.disc(k, 0, 5.5, 0.84, z + 0.05, 'esClock', 28); V.disc(k, 0, 5.5, 0.74, z + 0.08, 'esClockF', 28); for (i = 0; i < 12; i++) { var a = i * PI / 6, r = i % 3 ? 0.56 : 0.5; V.stroke(k, Math.sin(a) * r, 5.5 + Math.cos(a) * r, Math.sin(a) * 0.67, 5.5 + Math.cos(a) * 0.67, i % 3 ? 0.05 : 0.08, z + 0.1, 'esDark'); }
      V.stroke(k, 0, 5.5, -0.3, 5.75, 0.08, z + 0.12, 'esDark'); V.stroke(k, 0, 5.5, 0.12, 6.05, 0.06, z + 0.13, 'esDark'); V.disc(k, 0, 5.5, 0.07, z + 0.15, 'esDark', 10);
      // leaves and berries in the corners, a braid below
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (c) { var x = c[0] * 0.84, y = 5.45 + c[1] * 0.86; V.disc(k, x, y, 0.13, z + 0.07, 'esClockF', 8); [[0.3, 0.02], [0.04, 0.3], [0.2, 0.17]].forEach(function (d) { V.stroke(k, x, y, x - c[0] * d[0], y - c[1] * d[1], 0.08, z + 0.06, 'esClockF'); }); });
      for (i = 0; i < 9; i++) V.disc(k, -0.96 + i * 0.24, 4.28, 0.08, 1.15, 'esClockF', 6);
      // a spinner and a weaver, sitting back to back
      [-1, 1].forEach(function (s) { var x = s * 0.62; k.box(x, 0.55, 0.42, 0.4, 6.72, 6.98, 'esClock', P0); k.lathe(x, 0.55, [[0.2, 6.98], [0.22, 7.15], [0.15, 7.45], [0.19, 7.62], [0.07, 7.72]], 8, 'esClock'); k.lathe(x, 0.55, [[0.02, 7.7], [0.11, 7.78], [0.12, 7.88], [0.02, 8]], 8, 'esClock');
        k.tube([[x, 7.08, 0.62], [x + s * 0.34, 7.1, 0.66], [x + s * 0.4, 6.76, 0.66]], 0.09, 6, 'esClock'); k.tube([[x + s * 0.1, 7.56, 0.62], [x + s * 0.3, 7.36, 0.72], [x + s * 0.46, 7.46, 0.68]], 0.055, 5, 'esClock'); });
      k.tube([[0.1, 6.75, 0.6], [1.12, 8.1, 0.62]], 0.03, 4, 'esClockF'); V.ring(k, -1.02, 7.44, 0.42, 0.06, 0.68, 'esClockF', { n: 12, inner: false }); k.at();
    }
  });

  S('esCrystal', { kind: 1, bay: 1.5, fh: 3.6, w: 1.46, h: 3.5, sill: 0.05, n: 1, dep: 0.03, px: 1, py: 1, fr: 0.03, wall: '#8d9ba3', mu: '#a9b6bc', gl: '#c6d8e1', tex: 'stucco', bl: 0.1, e: 0, lit: 0.8, f0: 0.22, metal: 0.4, rough: 0.25, grit: 0.1 });

  // ------------------------------------------------------------------ the dark tower at 23rd and Lexington (121 East 22nd, 2019): a grid of deep windows that breaks up at the corner into folded glass
  M.ew23e122 = { body: function (k, d, q) {
    var c = 7.5, x = 1039.9, z = 1768.3, H = 77.7, P = [993.9, z, x - c, z, x - c, z + c, x, z + c, x, 1798, 1016.8, 1798, 1016.8, 1828.7, 993.9, 1828.7], i, n = 7, R = [], s = q.s.st;
    O.eachWall(P, function (a, b, e, f) { if (Math.abs(a - x + c) < 0.1 && Math.abs(e - x + c) < 0.1 || Math.abs(b - z - c) < 0.1 && Math.abs(f - z - c) < 0.1) return; k.wall(a, b, e, f, 0, 5.5, 'esfGlass', { fl: 1 }); k.wall(a, b, e, f, 5.5, H, s, { fl: 21 }); }); k.cap(L.wound(P), H, 'gravel'); k.parapet(L.wound(P), H, 1, q.plain);
    for (i = 0; i <= n; i++) { var o = i % 2 ? 0.2 : 5; R.push([[x - c, H * i / n, z], [x - o, H * i / n, z + o], [x, H * i / n, z + c]]); }
    for (i = 0; i < n; i++) { var a = R[i], b = R[i + 1]; [[a[0], a[1], b[1]], [a[0], b[1], b[0]], [a[1], a[2], b[1]], [a[2], b[2], b[1]]].forEach(function (t) { var m = L.norm(L.cross([t[1][0] - t[0][0], t[1][1] - t[0][1], t[1][2] - t[0][2]], [t[2][0] - t[0][0], t[2][1] - t[0][1], t[2][2] - t[0][2]])); if (m[0] - m[2] < 0) { t = [t[0], t[2], t[1]]; m = [-m[0], -m[1], -m[2]]; } k.poly(t, 'esCrystal', { n: m, win: true }); }); }
    k.poly([[x - c, H, z], [x - c, H, z + c], [x, H, z + c], R[n][1]], 'gravel', { n: [0, 1, 0] }); E.solid(k, [[0, H, d.t[0][2]]], 60);
  } };

  // ------------------------------------------------------------------ 15 Union Square West: the jeweler's cast-iron arches of 1870 stand behind black glass since 2008
  M.ewUnionsquarewest15 = { detail: function (k, d) {
    d.s.forEach(function (s) { if (s[3] < 14) return; O.front(k, s); var n = Math.round(s[3] / 4), w = (s[3] - 1) / n; for (var i = 0; i < n; i++) for (var f = 0; f < 4; f++) { var x = -s[3] / 2 + 0.5 + (i + 0.5) * w, y = 6.6 + f * 4.7; V.ring(k, x, y + 2.6, w - 1, 0.32, 0.07, 'esfMarbP', { n: 6, inner: false }); [-1, 1].forEach(function (e) { V.slab(k, x + e * (w / 2 - 0.34) - 0.16, x + e * (w / 2 - 0.34) + 0.16, y, y + 2.6, 0.07, 'esfMarbP', { noEnds: true, top: false }); }); } });
  } };

  // ------------------------------------------------------------------ houses that aren't in the City's outlines (eastsideshapes.js), and the cleared corners of 2026: tax lots without a building, behind the green fence
  O.towers({ esGramercy38: 'l #8d8377 S | Lime 11 | round fresh flats noshops trim=lime', esThird585: 'k red S | Iron 4 | old flats crown=.7' });
  // each: middle, the fence from corner to corner (street on its right hand seen from inside: runs so that the plot lies to the left), the plot
  [['esLot22', 1571, 1813, [[1560.2, 1828.4, 1582.4, 1828.4]], [1560.2, 1798.4, 1560.2, 1828.4, 1582.4, 1828.4, 1582.4, 1798.4]],
    ['esLot38', 1251, 541, [[1220.4, 532.6, 1220.4, 549.3], [1220.4, 549.3, 1282.6, 549.3]], [1220.4, 532.6, 1220.4, 549.3, 1282.6, 549.3, 1282.6, 527, 1241.6, 527, 1241.6, 532.6]],
    ['esLot33', 612, 946, [[598.6, 938.4, 598.6, 953.4], [598.6, 953.4, 627, 953.4]], [598.6, 938.4, 598.6, 953.4, 627, 953.4, 627, 938.4]],
    ['esLot28', 1028, 1337, [[1016.4, 1345.6, 1038.8, 1345.6], [1038.8, 1345.6, 1038.8, 1327.8]], [1016.4, 1327.8, 1016.4, 1345.6, 1038.8, 1345.6, 1038.8, 1327.8]]].forEach(function (q) {
    var each = function (k, fn) { q[3].forEach(function (f) { var dx = f[2] - f[0], dz = f[3] - f[1], l = Math.hypot(dx, dz); k.at((f[0] + f[2]) / 2, (f[1] + f[3]) / 2, Math.atan2(-dz, dx)); fn(l, f); }); k.at(); };
    L.add(q[0], { x: q[1], z: q[2], near: 90, high: 4, local: true, shell: function (k) {
      k.cap(L.wound(q[4]), 0.12, 'soil'); each(k, function (l) { V.slab(k, -l / 2, l / 2, 0, 2.45, 0.05, 'esGreen', { z0: -0.05 }); V.slab(k, -l / 2, l / 2, 2.45, 2.58, 0.12, 'esGreen', { z0: -0.12, under: true }); });
      q[3].forEach(function (f) { k.solid((f[0] + f[2]) / 2, (f[1] + f[3]) / 2, Math.max(0.12, Math.abs(f[2] - f[0]) / 2), Math.max(0.12, Math.abs(f[3] - f[1]) / 2), 0, 2.5); });
    }, detail: function (k) { each(k, function (l) { for (var i = 0, n = Math.round(l / 2.44), x; i < n; i++) { x = -l / 2 + (i + 0.5) * l / n; V.slab(k, x - l / n / 2 - 0.02, x - l / n / 2 + 0.02, 0.05, 2.4, 0.07, 'esDark', { noEnds: true, top: false }); if (i % 3 === 0) V.text(k, 'POST NO BILLS', x, 1.75, 0.17, 0.08, 'vWhite', { w: 1 }); if (i % 4 === 1) k.quad([x - 0.3, 1.25, 0.07], [x + 0.3, 1.25, 0.07], [x + 0.3, 1.85, 0.07], [x - 0.3, 1.85, 0.07], 'esPane'); } }); } });
  });
})();
