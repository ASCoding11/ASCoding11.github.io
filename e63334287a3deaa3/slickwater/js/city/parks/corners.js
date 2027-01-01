/*
 * Where Broadway crosses the avenues: Herald Square (the bell under its granite arch), Greeley Square, Worth Square's obelisk,
 * Columbus Circle's fountains and terraces of flowers, Grand Army Plaza (six basins, the general in gold, horse carriages at the kerb).
 */
(function () {
  'use strict';
  var K = RP.Parks, TAU = Math.PI * 2, Y = 0.15, W = -Math.PI / 2;
  function sets(p, S, x0, z0, x1, z1, st, sh, keep) { K.scatter(p, S, ['pkset2', 'pkset1', 'pkset0', 'pkset1'], x0, z0, x1, z1, st, sh, ['hexa', 'pave', 'conc', 'setts', 'pale', 'dark', 'gravel', 'blue'], keep); }
  K.sets = sets;
  function umb(p, S, a, c) { a.forEach(function (q, i) { S.add('pkumb', q[0], p.y(q[0], q[1]), q[1], i, 1, 1, RP.Pool.tint.apply(null, c || [0.92, 0.88, 0.78])); S.add('pkset2', q[0], p.y(q[0], q[1]), q[1], i * 1.7); K.solid(p, { x: q[0], z: q[1], hx: 0.3, hz: 0.3, y0: Y, y1: Y + 0.75, mat: 'metal' }); }); }
  K.umb = umb;
  // big stone pots with tulips and daffodils over ivy, as they stand all over both squares
  function urns(p, S, a) { a.forEach(function (q, i) { var y = p.y(q[0], q[1]); S.add('pkpot', q[0], y, q[1], i, 1.45); S.add(i % 3 ? 'bedPink' : 'bedRed', q[0], y + 0.78, q[1], i, 0.62); S.add('bedYellow', q[0], y + 0.72, q[1], i * 2 + 1, 0.68); K.solid(p, { x: q[0], z: q[1], hx: 0.55, hz: 0.55, y0: y, y1: y + 0.85, mat: 'stone' }); }); }
  // the kiosks of both squares: long octagons of dark green iron and glass, under a pale glass roof with a lantern on it (sizes and places: the State's aerial picture of 2024)
  function kiosk(k, x, z, w, d, sides) {
    var y = Y, H = 2.9, g = 'pkGreen', i, L = RP.Landmarks; function oct(a, b, c) { return L.wound([-a + c, -b, a - c, -b, a, -b + c, a, b - c, a - c, b, -a + c, b, -a, b - c, -a, -b + c]); }
    var A = oct(w / 2, d / 2, 1.2), O = oct(w / 2 + 0.7, d / 2 + 0.7, 1.5), T = oct(w / 2 - 1.3, d / 2 - 1.3, 0.35), U = oct(w / 2 - 1.5, d / 2 - 1.5, 0.3), n = A.length;
    k.at(x, z, 0, y); k.prism(A, -0.1, 1.0, g); k.prism(oct(w / 2 - 0.06, d / 2 - 0.06, 1.2), 1.0, H - 0.4, 'pkGlass'); k.prism(A, H - 0.4, H, g); for (i = 0; i < n; i += 2) k.box(A[i], A[i + 1], 0.14, 0.14, 0.1, H, g, { plain: true, top: null });
    function ring(P, y0, Q, y1, s) { for (var i = 0; i < n; i += 2) { var j = (i + 2) % n, m = [(P[i] + P[j]) / 2, 1.2, (P[i + 1] + P[j + 1]) / 2]; K.face(k, [[P[i], y0, P[i + 1]], [P[j], y0, P[j + 1]], [Q[j], y1, Q[j + 1]], [Q[i], y1, Q[i + 1]]], s, m); } }
    k.cap(O, H, g, { down: true }); k.prism(O, H, H + 0.16, g); ring(O, H + 0.16, T, H + 1.0, 'coRoof'); k.prism(T, H + 1.0, H + 1.35, 'pkGlass'); ring(oct(w / 2 - 1.05, d / 2 - 1.05, 0.45), H + 1.35, U.map(function (v) { return v * 0.12; }), H + 1.95, 'coRoof'); k.cap(oct(w / 2 - 1.05, d / 2 - 1.05, 0.45), H + 1.35, g, { down: true }); k.lathe(0, 0, [[0.1, H + 1.85], [0.05, H + 2.2], [0, H + 2.45]], 6, g);
    sides.forEach(function (e) { k.box(e[0] * (w / 2 + 0.16), e[1] * (d / 2 + 0.16), e[0] ? 0.4 : w * 0.5, e[1] ? 0.4 : d * 0.5, 1.0, 1.06, 'pkSteel', { plain: true, under: true }); }); k.at(); k.solid(x, z, w / 2, d / 2, y - 0.3, y + H + 1.2);
  }
  var styles0 = K.styles; K.styles = function () { styles0(); RP.Landmarks.style('coRoof', { kind: 0, tex: 'stucco', wall: '#9db5a9', rough: 0.35, grit: 0.25 }); RP.Landmarks.style('coDark', { kind: 0, tex: 'stone', wall: '#4a3f3a', rough: 0.4, jw: 3, jh: 0 }); };
  // ---- Herald Square (the shop the list of midtown's plain houses has on the monument's spot goes: heraldfree.js)
  K.add('herald', { near: 150, cut: [[254, 812, 3]], noHouse: true, noTree: function (x, z) { return x > 245 && x < 262 && z > 800 && z < 807.5; }, noLine: function (l, X, Z) { var q = l[4], i; if (l[0] !== 'fence') return false; for (i = 0; i < q.length; i += 2) if (X(q[i]) < 244 || X(q[i]) > 262 || Z(q[i + 1]) < 797 || Z(q[i + 1]) > 808) return false; return true; },
    things: function (S, p) { sets(p, S, 247, 818, 260, 846, 2.3, 0.75, [[253.6, 818.5, 2.6]]); umb(p, S, [[233, 822], [236, 834], [241, 846], [230, 812]], [0.25, 0.55, 0.62]); urns(p, S, [[249.6, 817.4], [257.6, 817.4], [249.9, 827], [258.4, 829], [252.6, 838], [259.4, 841]]); }, build: [bell, function (k) { kiosk(k, 249.6, 803.8, 6.0, 4.3, [[0, -1]]); kiosk(k, 257.6, 803.8, 6.0, 4.3, [[0, -1]]); }] });
  // the tower that kept the newspaper's clock and bell: a niche under a round arch looks down the square, in it the goddess, the bell and its two smiths; a clock on both faces, owls at the corners
  function bell(k) {
    var x = 253.6, z = 811.9, s = 'pkGraniteP', e; k.at(x, z, 0, Y); k.box(0, 0.2, 7.8, 5.6, -0.2, 0.35, s, { plain: true }); k.box(0, 0.2, 6.6, 4.5, 0.35, 0.7, s, { plain: true }); k.box(0, -0.45, 5.5, 2.7, 0.7, 3.0, s, { plain: true }); k.box(0, -0.45, 5.8, 3.0, 3.0, 3.25, s, { plain: true, under: true }); k.box(0, 1.35, 3.4, 1.3, 0.7, 3.1, s, { plain: true });
    k.box(0, -1.3, 5.2, 0.9, 3.25, 9.3, s, { plain: true }); K.arches(k, -2.05, 2.05, -0.2, 1.3, 3.25, 6.9, 9.3, 1, 1.1, s); [-1, 1].forEach(function (a) { k.box(a * 2.56, -0.2, 0.08, 1.3, 6.9, 9.3, s, { plain: true, top: null }); });
    k.box(0, -0.55, 5.5, 2.5, 9.3, 9.55, s, { plain: true, under: true }); k.box(0, -0.55, 6.0, 3.0, 9.55, 9.85, s, { plain: true, under: true }); k.box(0, -0.55, 3.3, 2.3, 9.85, 12.0, s, { plain: true }); k.box(0, -0.55, 3.8, 2.8, 12.0, 12.3, s, { plain: true, under: true }); k.box(0, -0.55, 2.9, 1.9, 12.3, 12.7, s, { plain: true });
    [1, -1].forEach(function (f) { var i, n = 24, zz = -0.55 + f * 1.17, P = []; for (i = 0; i < n; i++) P.push([Math.cos(i / n * TAU) * 0.8, 10.95 + Math.sin(i / n * TAU) * 0.8, zz]); K.face(k, P, 'pkCream', [0, 0, f]); k.tube(P.concat([P[0]]), 0.06, 5, 'pkBronzeD'); for (i = 0; i < 12; i++) { var a = i / 12 * TAU; k.box(Math.sin(a) * 0.66, zz + f * 0.01, 0.05, 0.03, 10.9 + Math.cos(a) * 0.66, 11.0 + Math.cos(a) * 0.66, 'pkIron', { plain: true }); }
      k.tube([[0, 10.95, zz + f * 0.03], [0.22, 11.35, zz + f * 0.03]], 0.035, 4, 'pkIron'); k.tube([[0, 10.95, zz + f * 0.03], [-0.55, 10.85, zz + f * 0.03]], 0.025, 4, 'pkIron');
      [-1, 1].forEach(function (a) { var ox = a * 2.45, oz = -0.55 + f * 0.95; k.lathe(ox, oz, [[0.2, 9.85], [0.3, 10.1], [0.27, 10.4], [0.17, 10.58], [0.2, 10.72], [0.15, 10.88], [0, 10.92]], 9, 'pkBronzeD'); [-1, 1].forEach(function (b) { K.face(k, [[ox + b * 0.05, 10.82, oz], [ox + b * 0.17, 10.8, oz], [ox + b * 0.13, 11.02, oz]], 'pkBronzeD', [0, 0, f], true); }); }); });
    for (e = 0; e < 5; e++) [-0.8, 0.8].forEach(function (a) { k.lathe(a, -1.76, [[0.16, 4.2 + e * 0.95], [0.16, 4.3 + e * 0.95], [0, 4.32 + e * 0.95]], 6, 'pkBronzeD'); });   // (on the back: stars that light up)
    // the goddess with her shield on a pedestal, before her the bell, a smith with a hammer on either side
    k.box(0, -0.25, 1.1, 0.8, 3.25, 4.7, 'pkBronzeD', { plain: true }); k.box(0, 1.0, 1.5, 0.9, 3.1, 3.35, 'pkBronzeD', { plain: true }); k.lathe(0, 1.05, [[0.66, 3.35], [0.62, 3.5], [0.46, 3.9], [0.4, 4.3], [0.24, 4.5], [0, 4.56]], 16, 'pkBronze'); k.at();
    K.man(k, x - 1.1, Y + 3.1, z + 1.25, 1.2, 1.95, 'pkBronze', { arm: [2, 3] }); K.man(k, x + 1.1, Y + 3.1, z + 1.25, -1.2, 1.95, 'pkBronze', { arm: [3, 2] }); K.man(k, x, Y + 4.7, z - 0.1, 0, 2.9, 'pkBronze', { robe: true, cape: true, hat: 'cocked', arm: [2, 1], staff: 1 }); k.solid(x, z, 3.3, 2.4, 0, 12.5);
  }
  // ---- Greeley Square: the editor sits in his chair and looks up the square, tulips at his feet
  K.add('greeley', { near: 150, cut: [[291, 1029, 3], [302, 1029.1, 3]], noHouse: true, things: function (S, p) {
      sets(p, S, 288, 975, 303, 1011, 2.3, 0.75, [[294, 949, 3]]); S.add('pkpong', 294.6, Y, 988, 0.4); umb(p, S, [[297, 980], [292, 994], [298, 1001], [293, 1007]], [0.2, 0.5, 0.35]); urns(p, S, [[290.6, 1012.6], [299.2, 1011.6], [288.6, 1003], [297.2, 1004.6], [289.2, 990.5], [294.4, 983.4], [287.5, 973.2], [297.2, 1024.2]]);
      for (var i = 0; i < 9; i++) for (var j = 0; j < 2; j++) S.add((i + j) % 3 === 0 ? 'bedPink' : (i * 2 + j) % 4 === 1 ? 'bedRed' : 'bedYellow', 292.9 + i * 0.65, Y + 0.1, 1015.5 + j * 0.75, i * 1.3 + j, 0.62);
    }, build: [function (k) {
    var x = 295.5, z = 1019.7, y = K.plinth(k, x, z, 0, [[3.4, 3.4, 0.35], [2.5, 2.7, 0.3], [1.8, 2.1, 1.55], [2.1, 2.4, 0.22]], Y, 'coDark'); K.man(k, x, y, z + 0.1, Math.PI, 2.7, 'pkBronze', { sit: true, coat: true, beard: true, arm: [5, 5] }); k.box(x, z + 0.62, 1.0, 0.1, y + 0.5, y + 1.45, 'pkBronze', { plain: true, under: true }); [-0.45, 0.45].forEach(function (a) { k.box(x + a, z + 0.62, 0.09, 0.12, y, y + 1.6, 'pkBronze', { plain: true }); });
    k.box(x, 1014.95, 6.0, 0.22, Y, Y + 0.28, 'pkGraniteP', { plain: true }); [-3, 3].forEach(function (a) { k.box(x + a, 1016, 0.22, 2.1, Y, Y + 0.28, 'pkGraniteP', { plain: true }); }); k.solid(x, 1016, 3.1, 1.1, Y, Y + 0.3);
    kiosk(k, 291.7, 1028, 4.6, 5.0, [[0, 1], [-1, 0]]); kiosk(k, 302.4, 1028.9, 4.8, 7.4, [[1, 0], [0, 1]]);
  }] });
  // ---- Worth Square: a general lies under his obelisk
  K.add('worth', { near: 170, build: [function (k) {
    var x = 564.3, z = 1610.1, y = K.plinth(k, x, z, -0.2, [[7.6, 7.6, 0.4], [5.0, 5.0, 0.6], [3.4, 3.4, 2.4], [3.8, 3.8, 0.3]], Y, 'pkGranite'), i, a; k.at(x, z, -0.2, y); for (i = 0; i < 4; i++) { a = i * TAU / 4; var n = [Math.sin(a), 0.03, Math.cos(a)], P = function (u, h, r) { return [Math.sin(a) * r + Math.cos(a) * u, h, Math.cos(a) * r - Math.sin(a) * u]; }; K.face(k, [P(-1.1, 0, 1.1), P(1.1, 0, 1.1), P(0.72, 10.6, 0.72), P(-0.72, 10.6, 0.72)], 'pkGranite', n); K.face(k, [P(-0.72, 10.6, 0.72), P(0.72, 10.6, 0.72), P(0, 11.8, 0)], 'pkGranite', [n[0], 0.8, n[2]]); [2.4, 4.6, 6.8].forEach(function (h) { var r = 1.1 - 0.38 * h / 10.6; K.face(k, [P(-r, h, r + 0.02), P(r, h, r + 0.02), P(r - 0.01, h + 0.35, r + 0.01), P(-r + 0.01, h + 0.35, r + 0.01)], 'pkBronze', n); }); }
    k.at(); K.horse(k, x, Y + 1.6, z + 1.75, W, 1.5, 'pkBronze', { rider: { arm: [3, 5], hat: 'cocked' } });
  }] });
  // ---- Columbus Circle: three arcs of water that fall toward the column, terraces of flowers behind them
  var CX = -277.5, CZ = -1138.5, ARC = [[-2.55, -0.75], [-0.42, 1.42], [1.72, 2.96]];
  K.add('circle', { near: 200, things: function (S, p) { for (var i = 0; i < 27; i++) { var a = i / 27 * TAU; S.add('pkbollard', CX + Math.sin(a) * 32.6, Y, CZ + Math.cos(a) * 32.6, 0); } },
    build: [function (k, p) { for (var i = 0; i < 15; i++) { var a = i / 15 * TAU + 0.2, x = CX + Math.sin(a) * 12.4, z = CZ + Math.cos(a) * 12.4, q = Math.hypot(x + 288, z + 1149) < 5 || Math.hypot(x + 283, z + 1123) < 5 || Math.hypot(x + 262, z + 1138) < 4; if (q) continue; k.box(x, z, 4.1, 0.75, Y + 0.38, Y + 0.48, 'pkTeak', { yaw: a, plain: true, under: true }); [-1.4, 1.4].forEach(function (e) { k.box(x + Math.cos(a) * e, z - Math.sin(a) * e, 0.3, 0.5, Y, Y + 0.38, 'pkGranite', { yaw: a, plain: true }); }); k.solid(x, z, 2.05, 0.37, Y, Y + 0.48, a); p.kitSeats.push([x, Y, z, a + Math.PI]); } }],
    here: function (p) { var J = []; ARC.forEach(function (q) { for (var a = q[0]; a < q[1]; a += 0.105) J.push([CX + Math.sin(a) * 21.4, 1.4, CZ + Math.cos(a) * 21.4, 0.9, 4.2, a + Math.PI, 0.025, 34, 1.3]); }); K.jets(p, J); }, gone: K.jetsOff });
  // ---- Grand Army Plaza
  var PX = 550.8, PZ = -1085.8, GX = 550.6, GZ = -1183;
  K.add('gap', { near: 220, stone: 'limeP', ground: [['water', 0.32, K.disc(PX, PZ, 8.6, 48), true], ['water', 1.55, K.disc(PX, PZ, 5.3, 40), true], ['gravel', 0.014, [545.2, -1167.5, 556.2, -1167.5, 556.2, -1150.5, 545.2, -1150.5], true], ['gravel', 0.014, [543.8, -1171.6, 557.4, -1171.6, 557.4, -1186, 556.4, -1190.5, 553.6, -1193.4, 550.6, -1194, 547.6, -1193.4, 544.8, -1190.5, 543.8, -1186], true]],
    things: function (S, p) { umb(p, S, [[530.6, -1112], [530.6, -1094], [571, -1100]], [0.25, 0.3, 0.6]); },
    build: [pomona, general, function (k) { [[534, -1143.4, 1], [545.5, -1143.8, 0], [557.5, -1143.4, 2]].forEach(function (q) { carriage(k, q[0], q[1], W, q[2]); }); }],
    here: function (p) { var J = [[PX, 6.6, PZ, 0.3, 0.2, null, 0.02, 40, 0.3]], i, a; for (i = 0; i < 26; i++) { a = i / 26 * TAU; J.push([PX + Math.sin(a) * 1.75, 4.9, PZ + Math.cos(a) * 1.75, 0.02, 0.35, a, 0.02, 26, 1.6]); J.push([PX + Math.sin(a) * 3.7, 3.2, PZ + Math.cos(a) * 3.7, 0.02, 0.4, a, 0.02, 30, 1.7]); } K.jets(p, J); }, gone: K.jetsOff });
  function pomona(k) {   // basins one above the other, a lady with a basket of fruit on top
    var s = 'limeP'; [[8.6, 0, 0.75], [5.5, 0.75, 1.7]].forEach(function (q) { K.basin(k, PX, PZ, q[0], Y + q[1] * 0.0, q[2], 0.5, s); }); k.lathe(PX, PZ, [[2.5, Y + 1.4], [2.5, Y + 1.9], [2.2, Y + 2.1], [2.1, Y + 2.7], [3.4, Y + 2.95], [3.75, Y + 3.05], [3.75, Y + 3.2], [3.4, Y + 3.18], [3.3, Y + 3.0], [1.2, Y + 2.95]], 40, s); k.lathe(PX, PZ, [[1.15, Y + 2.9], [1.0, Y + 3.4], [0.9, Y + 4.3], [1.6, Y + 4.6], [1.8, Y + 4.72], [1.8, Y + 4.85], [1.5, Y + 4.8], [0.7, Y + 4.7], [0.6, Y + 5.2], [0.7, Y + 5.35], [0, Y + 5.38]], 32, s);
    K.man(k, PX, Y + 5.36, PZ, Math.PI, 2.3, 'pkBronze', { arm: [2, 4] }); k.lathe(PX - 0.35, PZ - 0.45, [[0.18, Y + 6.55], [0.3, Y + 6.8], [0.26, Y + 6.95], [0, Y + 7.0]], 10, 'pkBronze'); [[-10.6, -9], [10.6, -9]].forEach(function (q) { k.lathe(PX + q[0], PZ + q[1], [[0.5, Y], [0.5, Y + 1.0], [0.62, Y + 1.1], [0.2, Y + 1.25], [0.55, Y + 1.7], [0.6, Y + 1.85], [0, Y + 1.8]], 16, s); k.solid(PX + q[0], PZ + q[1], 0.45, 0.45, 0, Y + 1.8); });
    for (var i = 0; i < 16; i++) { var a = i / 16 * TAU; k.solid(PX + Math.sin(a) * 8.75, PZ + Math.cos(a) * 8.75, 1.8, 0.35, 0, Y + 0.75, a); } k.solid(PX, PZ, 5.3, 2.2, 0, Y + 1.7); k.solid(PX, PZ, 2.2, 5.3, 0, Y + 1.7); k.solid(PX, PZ, 3.9, 3.9, 0, Y + 1.7);
    // two low walls in curves behind it, with steps to sit on
    [11.4, 14.6].forEach(function (r, j) { k.lathe(PX, PZ, [[r + 0.35, Y - 0.1], [r + 0.35, Y + 0.6 - j * 0.15], [r - 0.35, Y + 0.6 - j * 0.15], [r - 0.35, Y - 0.1]], 28, s, { a0: 2.35, a1: 3.93 }); });
  }
  function general(k) {   // the general rides, a winged figure walks before him
    var y = K.plinth(k, GX, GZ, 0, [[4.6, 8.2, 0.35], [3.8, 7.2, 0.35], [2.7, 6.2, 1.3], [3.0, 6.5, 0.25]], Y, 'pkPink'), g = 'pkGold'; K.horse(k, GX, y, GZ - 0.9, 0, 3.7, g, { rider: { arm: [5, 5], cape: true, coat: true } }); K.man(k, GX + 0.75, y, GZ + 2.35, 0, 2.7, g, { robe: true, arm: [0, 3] });
    [-1, 1].forEach(function (e) { K.face(k, [[GX + 0.75 + e * 0.12, y + 2.1, GZ + 2.15], [GX + 0.75 + e * 0.95, y + 3.1, GZ + 1.45], [GX + 0.75 + e * 0.85, y + 1.9, GZ + 1.3], [GX + 0.75 + e * 0.25, y + 1.1, GZ + 1.9]], g, [e * 0.5, 0, 1], true); }); [-1, 1].forEach(function (e) { k.lathe(GX + e * 8.4, GZ + 11.2, [[0.4, Y], [0.4, Y + 0.6], [0.22, Y + 0.8], [0.13, Y + 1.2], [0.1, Y + 4.4], [0.3, Y + 4.5], [0.34, Y + 5.0], [0, Y + 5.3]], 10, 'pkBronze'); k.lathe(GX + e * 8.4, GZ + 11.2, [[0.29, Y + 4.52], [0.31, Y + 4.95]], 8, 'pkGlow'); });
  }
  // a horse and an open carriage, white and red, with its hood folded: it stands facing yaw
  function carriage(k, x, z, yaw, n) {
    var c = [['pkWhite', 'pkRed'], ['pkCream', 'pkGreen'], ['pkWhite', 'pkBlue']][n % 3], s = Math.sin(yaw), q = Math.cos(yaw), at = function (d) { return [x + s * d, z + q * d]; }; k.at(x, z, yaw, Y);
    [[-1.0, 0.56], [1.05, 0.45]].forEach(function (w) { [-0.68, 0.68].forEach(function (e) { var i, m = 12, P = []; for (i = 0; i <= m; i++) P.push([e, w[1] + Math.cos(i / m * TAU) * w[1], w[0] + Math.sin(i / m * TAU) * w[1]]); k.tube(P, 0.03, 5, 'pkIron'); for (i = 0; i < 8; i++) k.tube([[e, w[1], w[0]], P[Math.round(i * 1.5)]], 0.014, 3, c[1]); }); k.tube([[-0.68, w[1], w[0]], [0.68, w[1], w[0]]], 0.035, 5, 'pkIron'); });
    K.skin(k, [[0, 0.62, -1.7], [0, 0.55, -1.2], [0, 0.5, 0], [0, 0.55, 0.8], [0, 0.72, 1.3]], [0.3, 0.52, 0.56, 0.5, 0.42], [0.2, 0.2, 0.14, 0.2, 0.12], 10, c[0]); k.box(0, -1.05, 1.06, 0.6, 0.7, 1.0, c[1], { plain: true }); k.box(0, -1.4, 1.1, 0.16, 0.7, 1.55, c[1], { plain: true }); k.box(0, 0.35, 1.0, 0.36, 0.7, 0.98, c[1], { plain: true }); k.box(0, 1.1, 0.95, 0.42, 0.85, 1.32, c[1], { plain: true }); [-0.55, 0.55].forEach(function (e) { k.box(e, -0.9, 0.05, 1.2, 0.6, 1.12, c[0], { plain: true }); k.box(e, 0.62, 0.05, 0.9, 0.6, 1.0, c[0], { plain: true }); });
    K.skin(k, [[0, 1.6, -1.55], [0, 1.75, -1.72], [0, 1.55, -1.9]], [0.56, 0.6, 0.56], [0.08, 0.12, 0.08], 8, 'pkIron'); [-0.42, 0.42].forEach(function (e) { k.tube([[e, 0.6, 1.3], [e, 0.95, 2.0], [e, 1.05, 4.1]], 0.03, 5, 'pkTeak'); k.lathe(e * 1.35, 1.0, [[0.07, 1.2], [0.09, 1.42], [0, 1.5]], 6, 'pkGold'); }); k.at();
    var h = at(3.25); K.horse(k, h[0], Y, h[1], yaw, 2.5, ['pkWhite', 'pkBronzeD', 'pkTeak'][n % 3], { lift: 0 }); h = at(1.1); K.man(k, h[0], Y + 0.95, h[1], yaw, 1.75, 'pkIron', { sit: true, coat: true, hat: 'top', arm: [5, 5] }); h = at(1.2); k.solid(h[0], h[1], 0.75, 3.3, 0, Y + 1.5, yaw);
  }
  K.carriage = carriage;
})();
