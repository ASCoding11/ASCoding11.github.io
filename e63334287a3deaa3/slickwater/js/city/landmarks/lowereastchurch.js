/* Churches of the Lower East Side the City's list only knows as "church": Most Precious Blood in Baxter Street, San Salvatore in Broome Street, St Barbara in
 * Forsyth Street (built as a synagogue), Our Lady of Sorrows in Pitt Street with its friary. Outlines and heights from the City's footprints and 3D model, the
 * colours from the USDA's aerial photos, what the first two are made of from the National Register's nomination; how the fronts are divided is our own reading. */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, V = RP.Villages, P0 = { plain: true };
  S('lkbP', { kind: 0, tex: 'stucco', wall: '#a39c8e', rough: 0.9, grit: 1 }); S('lksP', { kind: 0, tex: 'brickbuff', wall: '#a89b82', grit: 1 }); S('lkfP', { kind: 0, tex: 'stone', wall: '#a89779', jw: 0.9, jh: 0.42, grit: 1 });
  S('lkoW', { kind: 1, bay: 2.9, fh: 3.7, w: 1.15, h: 2.05, sill: 0.95, px: 2, py: 2, dep: 0.22, tex: 'brick', wall: '#7c4238', mu: '#4a3a32', bl: 0.5, lit: 0.7, e: 0.6 }); S('lkoP', { kind: 0 }, 'lkoW'); S('lkPale', { kind: 0, tex: 'stone', wall: '#b9b0a0', rough: 0.9 });
  function door(k, x, w, h, z) { k.quad([x - w / 2, 0.35, z], [x + w / 2, 0.35, z], [x + w / 2, h, z], [x - w / 2, h, z], 'vDoor', P0); }
  // the street front: two sides (towers, each T high) and between them a gable; q.s the wall, q.t what is round the openings
  function front(k, near, q) {
    var l = V.front(k, q.a, q.b), w = q.w, m = l / 2, c = l - 2 * w, i, x, sides = [[0, w, q.T[0]], [l - w, l, q.T[1]]];
    if (!near) {
      k.poly([[w, 0, 0], [l - w, 0, 0], [l - w, q.e, 0], [m, q.r, 0], [w, q.e, 0]], q.s, { n: [0, 0, 1] }); k.poly([[l - w, q.e - 0.5, -0.4], [w, q.e - 0.5, -0.4], [w, q.e, -0.4], [m, q.r, -0.4], [l - w, q.e, -0.4]], q.s, { n: [0, 0, -1] });
      sides.forEach(function (t) { k.box((t[0] + t[1]) / 2, 0.25 - w / 2, w, w, 0, t[2], q.s, { plain: true, top: 'vTar' }); V.solid(k, t[0], t[1], 0.25 - w, 0.25, 0, t[2]); if (q.cap) { var X = (t[0] + t[1]) / 2, Z = 0.25 - w / 2; k.lathe(X, Z, [[w * 0.74, t[2]], [w * 0.4, t[2] + w * 0.55], [0.05, t[2] + w * 0.95]], 4, q.cap, { flat: true, a0: Math.PI / 4 }); } });
      if (q.rose) V.disc(k, m, q.rose[0], q.rose[1], 0.05, 'stG', 18); else V.pane(k, V.round(m, q.big[0], q.big[1], q.big[2]), 0.05, 'stG');
      sides.forEach(function (t) { x = (t[0] + t[1]) / 2; V.pane(k, V.round(x, q.lo[0], q.lo[1], q.lo[2]), 0.3, 'stG'); if (t[2] > 15) V.pane(k, V.round(x, t[2] - 4.6, q.lo[1], 2.2), 0.3, 'vBlack'); });
      V.slab(k, m - c / 2 + 0.2, m + c / 2 - 0.2, 0, 0.35, 1.5, 'tstone'); return;
    }
    (q.doors || [0]).forEach(function (d) { door(k, m + d, 1.7, 3.2, 0.06); V.ring(k, m + d, 3.2, 1.9, 0.3, 0.22, q.t, { n: 8, inner: false }); [-1, 1].forEach(function (e) { V.slab(k, m + d + e * 1.1 - 0.15, m + d + e * 1.1 + 0.15, 0.35, 3.3, 0.2, q.t); }); });
    if (q.rose) { V.loop(k, m, q.rose[0], q.rose[1], 0.35, 0.22, q.t, 18); for (i = 0; i < 8; i++) V.stroke(k, m, q.rose[0], m + Math.cos(i * Math.PI / 4) * q.rose[1], q.rose[0] + Math.sin(i * Math.PI / 4) * q.rose[1], 0.12, 0.14, q.t); }
    else { V.ring(k, m, q.big[0] + q.big[2], q.big[1], 0.4, 0.24, q.t, { n: 12, inner: false, key: true }); [-0.17, 0.17].forEach(function (u) { V.stroke(k, m + u * q.big[1], q.big[0], m + u * q.big[1], q.big[0] + q.big[2] + q.big[1] * 0.45, 0.12, 0.14, q.t); }); V.stroke(k, m - q.big[1] / 2, q.big[0] + q.big[2], m + q.big[1] / 2, q.big[0] + q.big[2], 0.12, 0.14, q.t); V.slab(k, m - q.big[1] * 0.62, m + q.big[1] * 0.62, q.big[0] - 0.25, q.big[0], 0.25, q.t, { under: true }); }
    V.stroke(k, w, q.e, m, q.r, 0.45, 0.25, q.t); V.stroke(k, m, q.r, l - w, q.e, 0.45, 0.25, q.t); V.slab(k, m - 0.09, m + 0.09, q.r, q.r + 1.7, 0.1, q.t, { z0: -0.1 }); V.slab(k, m - 0.5, m + 0.5, q.r + 1, q.r + 1.18, 0.1, q.t, { z0: -0.1 });
    sides.forEach(function (t) { x = (t[0] + t[1]) / 2; V.ring(k, x, q.lo[0] + q.lo[2], q.lo[1], 0.2, 0.42, q.t, { n: 8, inner: false }); V.run(k, t[0], t[1], t[2] - 0.6, V.belt(0.6, 0.6), q.t); if (t[2] > 15) { V.ring(k, x, t[2] - 2.4, q.lo[1], 0.2, 0.42, q.t, { n: 8, inner: false }); V.slab(k, t[0], t[1], t[2] - 5.4, t[2] - 5.1, 0.42, q.t, { under: true }); } });
    if (q.stripes) for (i = 1; i * 1.05 < q.e; i++) { var y = i * 1.05, hit = q.big && y > q.big[0] - 0.6 && y < q.big[0] + q.big[2] + q.big[1] / 2 + 0.5, a = hit ? q.big[1] / 2 + 0.5 : y < 5.4 ? null : 0; if (a !== null) (a ? [[w, m - a], [m + a, l - w]] : [[w, l - w]]).forEach(function (z) { V.slab(k, z[0], z[1], y, y + 0.36, 0.03, 'lkPale', { top: false }); }); if (y > 5.4) sides.forEach(function (t) { if (Math.abs(y - q.lo[0] - q.lo[2] / 2) > q.lo[2]) V.slab(k, t[0], t[1], y, y + 0.36, 0.28, 'lkPale', { top: false }); }); }
  }
  // the roof of the nave from its front corners A, B to its back ones D, C, the ridge r, the eaves e; a gable wall at the back
  function nave(k, A, B, C, D, e, r, s) {
    k.at(); var v = function (p, y) { return [p[0], y, p[1]]; }, mid = function (p, q) { return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; }, f = mid(A, B), b = mid(C, D); k.quad(v(B, e), v(C, e), v(b, r), v(f, r), 'vSlate', P0); k.quad(v(D, e), v(A, e), v(f, r), v(b, r), 'vSlate', P0); k.poly([v(D, e), v(b, r), v(C, e)], s); k.poly([v(C, e), v(b, r), v(D, e)], s);
  }
  function add(id, c, shell, detail, cut) { L.add(id, { local: true, x: c[0], z: c[1], near: 95, high: 22, cut: cut || [[c[0], c[1], 1]], shell: shell, detail: detail }); }
  function windows(k, a, b, n, y, w, h, near, t) { var l = V.front(k, a, b), i; for (i = 0; i < n; i++) { var x = l * (i + 0.5) / n; if (near) V.ring(k, x, y + h, w, 0.18, 0.1, t, { n: 7, inner: false }); else V.pane(k, V.round(x, y, w, h), 0.05, 'stG'); } }

  var BAX = { a: [1163.0, 4433], b: [1164.4, 4454.6], w: 5.2, T: [20, 20.4], e: 15.6, r: 20.2, s: 'lkbP', t: 'lkPale', rose: [10.6, 2], lo: [6.4, 1.4, 3], doors: [0, -3.4, 3.4], cap: 'vSlate' };
  add('leBlood', [1171.1, 4443.2], function (k) {
    V.body(k, [1167.6, 4432.4, 1192, 4432.3, 1193.3, 4451.5, 1169, 4453.2], 11.6, { par: 0, s: 'lkbP' }); V.body(k, [1165, 4438, 1192.3, 4436.6, 1193, 4447.4, 1165.6, 4449.4], 15.5, { par: 0, s: 'lkbP', hard: false }); nave(k, [1163.7, 4438], [1164.4, 4449.4], [1193, 4447.4], [1192.3, 4436.6], 15.5, 19.9, 'lkbP'); front(k, false, BAX);
  }, function (k) { front(k, true, BAX); });

  var BRO = { a: [1313.2, 4101.6], b: [1298.3, 4101.9], w: 3.7, T: [16.4, 16.4], e: 14.6, r: 18, s: 'lksP', t: 'lkPale', rose: [10.4, 1.9], lo: [5.6, 1.2, 3], doors: [0] };
  add('leSalvatore', [1311.5, 4124.8], function (k) {
    V.body(k, [1312.4, 4102.4, 1298.4, 4102.4, 1300.2, 4111.4, 1304.7, 4132.1, 1318.2, 4131], 10.2, { par: 0, s: 'lksP' }); V.body(k, [1309, 4102.2, 1301.7, 4102.2, 1308.3, 4134.8, 1310.8, 4136.5, 1313.6, 4136, 1315.1, 4134], 14.4, { par: 0, s: 'lksP', hard: false }); nave(k, [1309, 4102], [1301.7, 4102], [1307.9, 4133], [1315, 4131.5], 14.4, 16.9, 'lksP');
    V.body(k, [1315.1, 4131.3, 1333, 4129.8, 1334.7, 4137.6, 1315.5, 4139.1], 14, { par: 0.4, s: 'lksP', rear: [0, 1, 2, 3] }); front(k, false, BRO);
  }, function (k) { front(k, true, BRO); });

  var FOR = { a: [1650.6, 4504.9], b: [1652.5, 4518.3], w: 3, T: [18.4, 18.4], e: 15.4, r: 20.2, s: 'lkfP', t: 'lkPale', big: [6.2, 5, 4], lo: [6.4, 1.2, 4], doors: [-2.1, 2.1], cap: 'vCopper' };
  add('leBarbara', [1666.8, 4509.8], function (k) {
    V.body(k, [1651.2, 4505, 1679.4, 4500.9, 1681.2, 4514.3, 1653, 4518.1], 14, { par: 0, s: 'vParty' }); nave(k, [1650.9, 4505.4], [1652.6, 4517.8], [1681.1, 4513.8], [1679.5, 4501.4], 14, 19.4, 'vParty'); windows(k, [1656, 4517.75], [1679, 4514.65], 5, 5, 1.6, 4, false); front(k, false, FOR);
  }, function (k) { front(k, true, FOR); windows(k, [1656, 4517.75], [1679, 4514.65], 5, 5, 1.6, 4, true, 'lkPale'); });

  var PIT = { a: [2336.9, 3645.2], b: [2334, 3624.2], w: 5.4, T: [22, 22], e: 18.6, r: 24.2, s: 'lkoP', t: 'lkPale', big: [7.4, 4.8, 4.6], lo: [6.6, 1.6, 4], doors: [0, -3.2, 3.2], stripes: true, cap: 'vCopper' }, FRI = [2329.5, 3594.1, 2333.3, 3622.4, 2320.1, 3624.2, 2317.2, 3602.9, 2310.9, 3603.8, 2309.7, 3594.5, 2326.7, 3592.2];
  add('leSorrows', [2324.6, 3637.1], function (k) {
    V.body(k, [2333.4, 3624.4, 2303.6, 3628.4, 2306.4, 3648.5, 2336.2, 3645.2], 15.6, { par: 0, s: 'lkoP' }); nave(k, [2336.4, 3640.6], [2334.8, 3629], [2304.2, 3633.2], [2305.7, 3644], 15.6, 22.2, 'lkoP'); k.at(); k.lathe(2317.6, 3636.7, [[4.7, 17], [4.7, 25], [5, 25.2], [3.4, 27.4], [0.5, 28.6], [0.05, 30.4]], 8, 'vCopper', { flat: true }); front(k, false, PIT);
  }, function (k) { front(k, true, PIT); });
  add('leFriary', [2321, 3604.9], function (k) { var P = L.wound(FRI); V.hard(k, P, 0, 22); k.prism(P, 0, 22, 'lkoW', { fl: 6, top: 'vTar' }); k.parapet(P, 22, 0.8, 'lkoP', 0.35); },
    function (k) { [[2331, 3594], [2340, 3610], [2318, 3585]].forEach(function (p, j) { var P = L.wound(FRI), e = V.side(P, V.facing(P, p[0], p[1])), l = V.front(k, e[0], e[1]), f; if (l < 5) return; for (f = 0; f < 6; f++) [0.45, 3.1].forEach(function (y) { V.slab(k, 0, l, f * 22 / 6 + y, f * 22 / 6 + y + 0.3, 0.04, 'lkPale', { top: false }); }); V.run(k, 0, l, 21.4, V.belt(0.7, 0.5), 'lkPale'); }); door(k, 3, 1.6, 3, 0.06); });
})();
