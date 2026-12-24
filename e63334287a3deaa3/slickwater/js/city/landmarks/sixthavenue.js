/*
 * Sixth Avenue between 51st and 59th Street: the towers and squares there that had only the common set of fronts. 1301 with its silver fins, a black pool and
 * green bronze giants; the rose granite tower on 52nd with its arcade of eight-sided columns, and the square between it and the black tower on the avenue.
 * Outlines and setbacks: the City's tiles (tools/landmarks/plans.py). What the fronts are like: seen on open street photos named in credits/timessquare.md.
 * The sculptures are ours: only that something of that size and stuff stands there is true.
 */
// made: s1301 w52_31
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, PI = Math.PI, PLAN = {"s1301":[178.7,-600.0,[[0,22.5,[-362,273,-63,273,-61,212,564,213,565,121,680,121,681,-178,566,-178,565,-272,-70,-273,-71,-334,-343,-334,-344,32,-362,34]],[22.5,41.3,[-362,219,564,213,565,121,680,121,681,-178,566,-178,565,-272,-343,-277,-344,32,-362,34]],[41.3,44.4,[-362,129,-58,129,-57,212,17,212,18,129,680,121,681,-178,566,-178,565,-272,313,-272,313,-246,293,-245,292,-184,102,-201,101,-184,-343,-184,-344,32,-362,34]],[44.4,67.0,[-362,129,680,121,681,-178,514,-184,513,-201,443,-201,442,-184,183,-184,182,-201,102,-201,101,-184,-343,-184,-344,32,-362,34]],[67.0,87.6,[-220,-184,-220,129,680,121,681,-178,514,-184,513,-201,443,-201,442,-184,183,-184,182,-201,102,-201,101,-184]],[67.0,87.6,[-307,-108,-307,81,-262,81,-250,64,-250,-17,-262,-19,-250,-108]],[87.6,174.6,[-57,-184,-57,129,680,121,681,-178,514,-184,513,-201,443,-201,442,-184,183,-184,182,-201,102,-201,101,-184]],[174.6,184.0,[-57,-184,-57,129,680,121,681,-178,514,-184,513,-201,443,-201,442,-184,183,-184,182,-201,102,-201,101,-184],[467,49,443,37,444,-58,466,-57,466,28,620,28,620,-107,640,-108,641,37,620,38,619,81,545,81,544,49]],[184.0,189.5,[240,-17,240,49,313,49,313,-17]],[184.0,189.5,[145,-82,145,38,182,38,182,-82]],[189.5,189.8,[240,-17,240,49,313,49,313,-17]]]],"w52_31":[391.3,-602.6,[[0,21.1,[-247,-256,-247,249,-224,250,-223,268,194,268,195,246,219,246,220,234,446,234,445,-7,313,-7,313,-234,211,-234,210,-256,185,-257,185,-278,-223,-278,-223,-256]],[21.1,104.9,[-226,-183,-226,173,-181,174,-180,220,-136,220,-136,268,98,268,99,220,145,220,146,173,192,172,191,-181,144,-182,143,-229,97,-229,96,-278,-137,-278,-137,-229,-184,-229,-184,-184]],[104.9,112.4,[-216,-165,-226,129,-214,130,-213,159,-168,159,-168,203,-124,204,-124,251,-92,252,-92,268,47,268,48,247,80,247,81,203,126,203,127,157,170,157,170,130,192,129,191,-136,170,-136,170,-165,126,-165,126,-211,80,-212,79,-258,53,-258,53,-278,-93,-278,-94,-254,-125,-254,-125,-212,-173,-212,-173,-165]],[112.4,116.3,[-226,-108,-226,98,-181,98,-180,132,-137,133,-137,177,-95,177,-94,220,-67,221,-67,268,23,268,23,221,54,221,55,172,100,172,100,129,143,128,144,96,192,96,191,-107,142,-107,141,-137,94,-138,94,-184,51,-184,51,-230,21,-230,21,-278,-67,-278,-67,-229,-95,-228,-95,-183,-137,-182,-138,-137,-180,-137,-181,-108]],[116.3,119.9,[-226,-87,-226,82,-167,82,-166,113,-122,114,-121,159,-75,159,-75,203,-43,204,-43,268,7,268,7,203,35,203,36,159,82,158,83,113,127,113,128,80,192,80,191,-89,128,-89,127,-124,82,-125,82,-170,36,-170,35,-213,6,-214,6,-278,-44,-278,-45,-213,-80,-213,-80,-170,-124,-170,-125,-124,-167,-124,-167,-87]],[119.9,123.6,[-167,-124,-166,113,-122,114,-121,159,-75,159,-75,203,35,203,36,159,82,158,83,113,127,113,127,-124,82,-124,82,-170,36,-170,35,-213,6,-213,-80,-213,-80,-170,-124,-170,-125,-124]],[123.6,127.4,[-139,-89,-139,82,-92,83,-91,129,-46,129,-45,175,3,175,3,132,50,131,50,80,99,80,99,-89,53,-90,52,-138,7,-138,7,-183,-51,-183,-51,-138,-97,-138,-97,-90],[-94,16,-94,64,-117,65,-117,-70,80,-70,80,62,55,62,54,16]]]]};
  function at(c, P) { var Q = []; for (var i = 0; i < P.length; i += 2) Q.push(c[0] + P[i] / 10, c[1] + P[i + 1] / 10); return Q; }
  function levels(id) { var p = PLAN[id]; return p[2].map(function (l) { return [l[0], l[1], at(p, l[2])]; }); }
  function P0(n, wall, o) { S(n, Object.assign({ kind: 0, tex: 'stone', wall: wall, jw: 1.3, jh: 0.65 }, o)); }
  function each(P, fn) { P = L.wound(P); for (var i = 0, n = P.length; i < n; i += 2) { var ax = P[i], az = P[i + 1], bx = P[(i + 2) % n], bz = P[(i + 3) % n], l = Math.hypot(bx - ax, bz - az); if (l > 0.3) fn(ax, az, (bx - ax) / l, (bz - az) / l, l); } }
  // blades standing out from every wall of an outline
  function fins(k, P, y0, y1, step, wide, out, s) { each(P, function (x, z, dx, dz, l) { if (l < 2.4) return; var m = Math.round(l / step), yaw = Math.atan2(-dz, dx); for (var j = 0; j <= m; j++) k.box(x + dx * l * j / m + dz * out / 2, z + dz * l * j / m - dx * out / 2, wide, out, y0, y1, s, { plain: true, yaw: yaw, top: false }); }); }
  // a rough lump of bronze or stone: rings of different middles and widths [y, x, z, rx, rz, turn], n sides, knobbly by b
  function lump(k, cx, cz, R, n, s, b, seed) {
    var M = RP.M.rng(seed), Q = R.map(function (r) { var q = []; for (var i = 0; i < n; i++) { var a = i / n * PI * 2 + (r[5] || 0), g = 1 + (M() - 0.5) * b, x = Math.sin(a) * r[3] * g, z = Math.cos(a) * r[4] * g; q.push([cx + r[1] + x, r[0] + (M() - 0.5) * b * 0.5, cz + r[2] + z]); } return q; }), i, j;
    for (j = 0; j + 1 < Q.length; j++) for (i = 0; i < n; i++) { var a = Q[j][i], c = Q[j][(i + 1) % n], d = Q[j + 1][(i + 1) % n], e = Q[j + 1][i]; k.poly([a, c, d], s); k.poly([a, d, e], s); }
    var T = Q[Q.length - 1]; for (i = 1; i + 1 < n; i++) k.poly([T[0], T[i], T[i + 1]], s);
  }

  // ------------------------------------------------------------------ 1301 Sixth (1964): dark glass between silver fins, stepping back at both corners of the avenue
  S('sxFin', { kind: 1, bay: 3.1, fh: 3.75, w: 2.05, h: 2.35, sill: 0.75, n: 2, mw: 0.06, span: 1, dep: 0.12, px: 1, py: 1, fr: 0.04, tex: 'stucco', wall: '#a3a5a3', sp: '#3b3f42', mu: '#7d8283', gl: '#8a98a0', f0: 0.22, bl: 0.35, e: 0, rough: 0.55, metal: 0.1, grit: 0.2, jw: 0, jh: 0 });
  P0('sxFinP', '#cfd0cc', { tex: 'stucco', rough: 0.55, metal: 0.05, jw: 0, jh: 0 }); P0('sxPier', '#a3a5a3', { tex: 'stucco', rough: 0.55, metal: 0.1, jw: 1.55, jh: 1.4 });
  S('sxLob', { kind: 1, bay: 6.2, fh: 7.4, w: 5.3, h: 6.7, sill: 0.35, n: 3, mw: 0.1, dep: 0.5, px: 2, py: 2, fr: 0.05, tex: 'stucco', wall: '#abadaa', mu: '#4a4e50', gl: '#9fb5ae', f0: 0.18, bl: 0, e: 0, lit: 3.4, rough: 0.55, metal: 0.05, grit: 0.2, jw: 0, jh: 0 });
  P0('sxGran', '#26282a', { rough: 0.22, jw: 1.6, jh: 0.9 }); P0('sxGranL', '#4b4e51', { rough: 0.4, jw: 1.6, jh: 0.9 }); P0('sxWater', '#20292b', { tex: 'stucco', rough: 0.3, jw: 0, jh: 0 }); P0('sxVerd', '#437866', { tex: 'rock', rough: 0.85, jw: 0, jh: 0, grit: 1 }); P0('sxSoil', '#3b2f25', { tex: 'dirt', jw: 0, jh: 0 }); P0('sxLeaf', '#44612f', { tex: 'stucco', jw: 0, jh: 0, rough: 1 });
  P0('sxBlue', '#2f63b8', { tex: 'stucco', rough: 0.35, jw: 0, jh: 0, grit: 0.1 }); P0('sxBlueD', '#264f98', { tex: 'stucco', rough: 0.35, jw: 0, jh: 0, grit: 0.1 });
  // rows of small green tufts in a bed; now and then a flower
  function tufts(k, x0, z0, x1, z1, y, step, fl, seed) { var M = RP.M.rng(seed); for (var x = x0; x <= x1; x += step) for (var z = z0; z <= z1; z += step) { var r = step * (0.3 + M() * 0.2), h = 0.18 + M() * 0.16, px = x + (M() - 0.5) * 0.15, pz = z + (M() - 0.5) * 0.15; k.lathe(px, pz, [[r * 0.2, y], [r, y + h], [r * 0.3, y + h * 0.8]], 6, 'sxLeaf', { turn: M() * 2, flat: true }); if (fl && M() < 0.6) k.lathe(px, pz, [[0.015, y + h * 0.7], [0.05, y + h + 0.1], [0.045, y + h + 0.17], [0, y + h + 0.18]], 5, fl[Math.floor(M() * fl.length)]); } }
  function pool(k, x0, z0, x1, z1) {   // black granite: a low bevelled step, a rim, the water right up to it
    var A = k.rect(x0, z0, x1, z1); k.cornice(A, 0, [[0.9, 0], [0.9, 0.18], [0.45, 0.5], [0.1, 0.5]], 'sxGranL'); k.prism(A, 0.4, 0.95, 'sxGran', { plain: true }); k.flat(A, 0.95, 'sxWater'); k.solid((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2 + 0.7, (z1 - z0) / 2 + 0.7, 0, 0.95);
  }
  // our own bronze giants: travellers in long cloaks, hat pulled down, one with a bag
  function cloak(k, x, z, h, turn, bag, seed) {
    var u = h / 7; lump(k, x, z, [[0.9, 0, 0, 1.15 * u, 0.95 * u], [0.9 + 0.9 * u, 0.1, 0, 0.92 * u, 0.8 * u, 0.15], [0.9 + 2.1 * u, 0.02, 0.05, 1.02 * u, 0.86 * u, 0.32], [0.9 + 3.2 * u, -0.1, 0.05, 0.86 * u, 0.7 * u, 0.5], [0.9 + 4.3 * u, -0.08, 0, 1.05 * u, 0.74 * u, 0.65], [0.9 + 5 * u, 0, 0, 0.98 * u, 0.66 * u, 0.75], [0.9 + 5.4 * u, 0.05, 0, 0.42 * u, 0.4 * u, 0.85], [0.9 + 5.75 * u, 0.08, 0.02, 0.5 * u, 0.5 * u, 0.9], [0.9 + 6.15 * u, 0.1, 0.03, 0.52 * u, 0.52 * u, 1]].map(function (r) { r[5] = (r[5] || 0) + turn; return r; }), 11, 'sxVerd', 0.24, seed);
    k.lathe(x + 0.1, z + 0.03, [[0.4 * u, 0.9 + 6.05 * u], [1.02 * u, 0.9 + 6.12 * u], [0.98 * u, 0.9 + 6.24 * u], [0.55 * u, 0.9 + 6.34 * u], [0.5 * u, 0.9 + 6.85 * u], [0.3 * u, 0.9 + 7 * u], [0, 0.9 + 6.9 * u]], 11, 'sxVerd');
    if (bag) lump(k, x + Math.sin(turn) * 1.35 * u, z + Math.cos(turn) * 1.35 * u, [[0.9, 0, 0, 0.75 * u, 0.42 * u, 0.7], [0.9 + 1.25 * u, 0, 0, 0.7 * u, 0.38 * u, 0.7], [0.9 + 1.4 * u, 0, 0, 0.2 * u, 0.12 * u, 0.7]], 8, 'sxVerd', 0.12, seed + 1);
  }
  // a walker folded out of flat blue plates, umbrella under the arm
  function walker(k, x, z, y, yaw) {
    k.at(x, z, yaw, y); var n = 0, Q = function (R) { for (var j = 0; j + 1 < R.length; j++) { var A = R[j], B = R[j + 1], m = A.length; for (var i = 0; i < m; i++) { var q = (i + 1) % m; k.poly([A[i], A[q], B[q]], n++ % 3 ? 'sxBlue' : 'sxBlueD'); k.poly([A[i], B[q], B[i]], n++ % 3 ? 'sxBlue' : 'sxBlueD'); } } };
    var ring = function (cx, cy, cz, rx, rz, t) { var p = []; for (var i = 0; i < 5; i++) { var a = i / 5 * PI * 2 + (t || 0); p.push([cx + Math.sin(a) * rx, cy, cz + Math.cos(a) * rz]); } return p; };
    Q([ring(-0.28, 0, 0.62, 0.2, 0.48), ring(-0.27, 0.28, 0.5, 0.19, 0.24), ring(-0.27, 1.25, 0.34, 0.25, 0.28, 0.4), ring(-0.2, 2.35, 0.02, 0.36, 0.42, 0.2)]); Q([ring(0.28, 0, -0.62, 0.2, 0.44), ring(0.27, 0.3, -0.72, 0.18, 0.22), ring(0.27, 1.3, -0.24, 0.25, 0.28, 0.3), ring(0.2, 2.35, 0.02, 0.36, 0.42, 0.2)]);
    Q([ring(0, 1.75, -0.05, 0.72, 0.66, 0.1), ring(0, 2.7, 0, 0.6, 0.46, 0.5), ring(0, 3.9, 0.05, 0.85, 0.46, 0.3), ring(0, 4.25, 0.03, 0.6, 0.34, 0.2), ring(0, 4.4, 0.08, 0.2, 0.2), ring(0, 4.62, 0.14, 0.3, 0.34, 0.5), ring(0, 5.0, 0.1, 0.3, 0.34, 0.2), ring(0, 5.22, 0.06, 0.06, 0.08)]);
    Q([ring(-0.82, 2.25, 0.34, 0.12, 0.14), ring(-0.95, 2.95, 0, 0.17, 0.2, 0.4), ring(-0.72, 4.05, 0.03, 0.22, 0.24, 0.2)]); Q([ring(0.82, 2.3, 0.5, 0.12, 0.14), ring(0.95, 2.95, 0.02, 0.17, 0.2, 0.4), ring(0.72, 4.05, 0.03, 0.22, 0.24, 0.2)]);
    k.tube([[0.8, 1.95, 1.9], [0.82, 2.35, 0.5], [0.84, 2.75, -0.9]], [0.03, 0.16, 0.05], 5, 'sxBlueD'); k.at();
  }
  (function () {
    var v = levels('s1301'); L.add('s1301', { x: 178.7, z: -600, near: 160, high: 60, local: true, cut: [[178.7, -600, 3]], shell: function (k) {
      v.forEach(function (l, i) {
        var y = l[0], small = i === 5 || y > 180, P = l[2]; if (!y) { k.prism(P, 0, 7.4, 'sxLob', { fl: 1 }); k.cornice(P, 7.2, [[0, 0], [0.45, 0.05], [0.45, 0.75], [0, 0.8]], 'sxPier'); y = 7.9; }
        k.prism(P, y, l[1], small ? 'mwLouvre' : y > 170 ? 'sxPier' : 'sxFin', {}); k.cap(P, l[1], 'gravel'); if (y > 170 && !small) k.cornice(P, l[1] - 0.5, [[0, 0], [0.12, 0], [0.12, 1.4], [-0.3, 1.4], [-0.3, 0.5]], 'sxPier');
      });
      // the fins: right up the two walls of the avenue, wider apart on the long sides
      fins(k, v[1][2], 7.9, 41.3, 1.55, 0.09, 0.42, 'sxFinP'); fins(k, v[6][2], 41.3, 176, 3.1, 0.12, 0.45, 'sxFinP');
      k.solid(194.5, -602.8, 52, 14.6, 0, 60); k.solid(188.8, -603, 46.3, 24, 0, 40); k.solid(158, -603, 14, 30, 0, 22);
      pool(k, 238.6, -631, 250.4, -621.6); cloak(k, 244.6, -626.2, 6.4, 0.8, false, 5); pool(k, 238.6, -585.6, 249, -579.4); cloak(k, 241.6, -582.6, 5, 2.2, true, 9); cloak(k, 246.2, -582.2, 3.9, 4.2, false, 14);
      var B = k.rect(250.8, -578.6, 255, -574.6); k.prism(B, 0, 0.62, 'sxGranL', { plain: true }); k.flat(B, 0.62, 'sxSoil'); tufts(k, 251.2, -578.2, 254.7, -574.9, 0.62, 0.42, null, 3); walker(k, 252.9, -576.6, 0.6, 0.35); k.solid(252.9, -576.6, 2.1, 2, 0, 0.62);
      k.at(246.75, -602.8, PI / 2); k.box(0, 1.5, 13, 3, 4.4, 4.75, 'sxFinP', { plain: true, under: true }); k.at();
    } });
  })();

  // ------------------------------------------------------------------ the rose tower on 52nd (1987): speckled granite, all its corners cut in steps, on an arcade of giant columns
  var ROSE = { tex: 'stone', wall: '#947b70', rough: 0.45, grit: 1, jw: 1.55, jh: 1.3 };
  P0('sxRose', '#947b70', ROSE); P0('sxRoseD', '#7d675d', Object.assign({}, ROSE, { wall: '#7d675d' }));
  S('sxRoseW', Object.assign({}, ROSE, { kind: 1, bay: 2.3, fh: 3.9, w: 1.45, h: 2.45, sill: 0.75, n: 1, dep: 0.3, px: 1, py: 1, fr: 0.05, span: 0, mu: '#1f2523', gl: '#7f9a90', f0: 0.26, bl: 0.3, e: 0 }));
  S('sxHall', { kind: 1, bay: 4.6, fh: 17.5, w: 4.1, h: 16.9, sill: 0.3, n: 3, mw: 0.12, dep: 0.15, px: 3, py: 7, fr: 0.06, tex: 'stucco', wall: '#191b1b', mu: '#1c1f1e', gl: '#7fa08e', f0: 0.2, bl: 0, e: 0, lit: 3, rough: 0.4, grit: 0.1, jw: 0, jh: 0 });
  P0('sxPlaza', '#9c877d', Object.assign({}, ROSE, { wall: '#9c877d', jw: 1.5, jh: 1.5, rough: 0.6 })); P0('sxLamp', '#fff0cf', { tex: 'stucco', jw: 0, jh: 0, e: 0 }); P0('sxTulR', '#c23a4a', { tex: 'stucco', jw: 0, jh: 0 }); P0('sxTulY', '#e9c64a', { tex: 'stucco', jw: 0, jh: 0 }); P0('sxTulP', '#d98bb0', { tex: 'stucco', jw: 0, jh: 0 }); P0('sxRock', '#9d9486', { tex: 'rock', jw: 0, jh: 0, rough: 0.9, grit: 1 }); P0('sxIron', '#17191a', { tex: 'stucco', jw: 0, jh: 0, rough: 0.45, metal: 0.4 });
  function giant(k, x, z) {   // eight sides, 2.3 m thick; the foot spreads, with a triangle on every face of it; the head flares
    k.lathe(x, z, [[1.5, 0], [1.5, 1.1], [1.18, 2.5], [1.18, 13.6], [1.62, 15.6], [1.62, 17.5]], 8, 'sxRose', { flat: true, turn: PI / 8 });
    for (var i = 0; i < 8; i++) { var a = i * PI / 4, c = Math.cos(a), s = Math.sin(a), p = function (u, r, y) { return [x + s * r + c * u, y, z + c * r - s * u]; }; k.poly([p(-0.5, 1.4, 1.12), p(0.5, 1.4, 1.12), p(0, 1.12, 2.45)], 'sxRoseD'); k.poly([p(-0.38, 1.12, 13.7), p(0.38, 1.12, 13.7), p(0, 1.45, 15.4)], 'sxRoseD'); }
    k.solid(x, z, 1.15, 1.15, 0, 17);
  }
  function planter(k, x, z, w, d, seed) {   // two steps of rose granite with cut corners, tulips in it
    var o = function (g) { var a = w / 2 + g, b = d / 2 + g, c = 1.1; return [x - a + c, z - b, x + a - c, z - b, x + a, z - b + c, x + a, z + b - c, x + a - c, z + b, x - a + c, z + b, x - a, z + b - c, x - a, z - b + c]; }; k.prism(o(0.55), 0, 0.42, 'sxRoseD', { plain: true, top: 'sxRose' }); k.prism(o(0), 0.42, 0.85, 'sxRoseD', { plain: true }); k.flat(o(0), 0.85, 'sxSoil'); k.cornice(o(0), 0.78, [[0, 0], [0.06, 0], [0.06, 0.12], [-0.28, 0.12], [-0.28, 0.02]], 'sxRose');
    tufts(k, x - w / 2 + 0.7, z - d / 2 + 0.7, x + w / 2 - 0.6, z + d / 2 - 0.6, 0.85, 0.62, ['sxTulR', 'sxTulY', 'sxTulP'], seed); k.solid(x, z, w / 2 + 0.5, d / 2 + 0.5, 0, 0.85);
  }
  function bin(k, x, z) { k.lathe(x, z, [[0.27, 0], [0.33, 0.85], [0.37, 0.88], [0.37, 0.97], [0.2, 1.02], [0, 1.02]], 10, 'sxIron', { flat: true }); k.solid(x, z, 0.3, 0.3, 0, 1); }
  function lantern(k, x, z) { k.lathe(x, z, [[0.17, 0], [0.13, 0.4], [0.055, 0.5], [0.05, 3.5], [0.12, 3.55]], 8, 'sxIron'); k.lathe(x, z, [[0.13, 3.55], [0.2, 4]], 8, 'sxLamp', { flat: true }); k.lathe(x, z, [[0.36, 3.98], [0.1, 4.28], [0.03, 4.45], [0, 4.45]], 8, 'sxIron'); k.solid(x, z, 0.12, 0.12, 0, 4); }
  (function () {
    var v = levels('w52_31'), A = v[0][2]; L.add('w52_31', { x: 391.3, z: -602.6, near: 150, high: 60, local: true, cut: [[391.3, -602.6, 3]], shell: function (k) {
      var I = k.rect(371.7, -625.2, 408, -581), W = k.rect(408, -626, 422.6, -579.2), E = k.rect(422.6, -603.3, 435.9, -579.2), i;
      k.prism(I, 0, 17.5, 'sxHall', { fl: 1 }); k.prism(W, 0, 17.5, 'sxRoseW', {}); k.prism(E, 0, 17.5, 'sxRoseW', {}); k.cap(A, 17.5, 'sxRoseD', { down: true }); k.prism(A, 17.5, 21.1, 'sxRose', { plain: true }); k.cornice(A, 17.5, [[0, 0], [0.12, 0], [0.12, 0.55], [0, 0.6]], 'sxRoseD'); k.cornice(A, 20.5, [[0, 0], [0.22, 0.1], [0.22, 0.75], [-0.35, 0.75], [-0.35, 0.5]], 'sxRose'); k.cap(A, 21.1, 'gravel');
      for (i = 0; i < 11; i++) giant(k, 368.2, -626 + i * 4.86); for (i = 1; i < 9; i++) { giant(k, 368.2 + i * 4.75, -577.4); giant(k, 368.2 + i * 4.75, -628.8); }
      v.slice(1).forEach(function (l, i) { k.prism(l[2], l[0], l[1], i > 4 ? 'sxRose' : 'sxRoseW', { t: 0.8 }); k.cap(l[2], l[1], 'sxRoseD'); k.cornice(l[2], l[1] - 0.4, [[0, 0], [0.14, 0.05], [0.14, 0.9], [-0.35, 0.9], [-0.35, 0.4]], 'sxRose'); });
      k.solid(390, -603, 18, 22, 0, 60); k.solid(415, -602.6, 7, 23, 0, 21); k.solid(429, -591, 7, 12, 0, 21);
      // the square between here and the black tower
      k.box(356.4, -603, 20.6, 53.6, 0.02, 0.17, 'sxPlaza', { plain: true });
      [[352, -623, 6, 5, 21], [351.4, -593, 6.4, 5, 22], [351.8, -579.4, 6, 4.4, 23], [350.6, -606, 4.4, 4, 24]].forEach(function (p) { planter(k, p[0], p[1], p[2], p[3], p[4]); });
      [[362.6, -616], [362.8, -596], [358, -581]].forEach(function (p) { bin(k, p[0], p[1]); }); [[357.4, -620], [357.2, -600], [357.4, -586]].forEach(function (p) { lantern(k, p[0], p[1]); });
      // our own pile: seven rough stones, each turned a little further and a little smaller than the one below
      k.box(360, -609, 3.2, 3.2, 0.15, 0.95, 'sxRock', { plain: true, yaw: 0.1 }); for (i = 0; i < 7; i++) { var w = 1.9 - i * 0.13, y = 0.95 + i * 0.93; lump(k, 360 + Math.sin(i) * 0.14, -609 + Math.cos(i * 1.7) * 0.14, [[y, 0, 0, w * 0.86, w * 0.62, i * 0.42], [y + 0.3, 0, 0, w, w * 0.74, i * 0.42], [y + 0.68, 0, 0, w * 0.96, w * 0.7, i * 0.42], [y + 0.95, 0, 0, w * 0.7, w * 0.5, i * 0.42]], 8, 'sxRock', 0.12, 40 + i); } k.solid(360, -609, 1.7, 1.7, 0, 7);
    } });
  })();
})();
