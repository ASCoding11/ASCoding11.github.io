/*
 * Midtown East above the river drive (list `mideast`, credits/mideast.md): the paved terrace behind the houses of Beekman Place, the gardens of River House and of the Campanile. All of it ends at
 * the drive's west wall, which belongs to the drive. Measured in the States' aerial photographs (2022, 2023, 2025); what the terrace's wall is made of is ours.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, E = L.E, V = RP.Villages, P0 = { plain: true }, UP = { n: [0, 1, 0] };
  S('rvW', { kind: 0, tex: 'stone', wall: '#756b60', jw: 1.1, jh: 0.55, rough: 0.95 }); S('rvC', { kind: 0, tex: 'stone', wall: '#a49b8c', jw: 0, jh: 0 }); S('rvP', { kind: 0, tex: 'stone', wall: '#6d625b', jw: 0.6, jh: 0.6, rough: 0.9 }); S('rvL', { kind: 0, tex: 'stone', wall: '#8f877b', jw: 0, jh: 0, rough: 0.85 });
  S('rvG', { kind: 0, tex: 'lawn', wall: '#59633c', rough: 0.95 });
  function flat(k, y, P, s) { k.poly(P.map(function (p) { return [p[0], y, p[1]]; }), s, UP); }
  // a strip of paving w wide on the ground (or a terrace) from one point to another
  function strip(k, y, x0, z0, x1, z1, w, s) { var dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz), a = -dz / l * w / 2, b = dx / l * w / 2; flat(k, y, [[x0 + a, z0 + b], [x1 + a, z1 + b], [x1 - a, z1 - b], [x0 - a, z0 - b]], s); }

  // ------------------------------------------------------------------ the terrace: 97 m long, 18 wide, eight metres over the little park at its foot
  var X0 = 1817.5, X1 = 1835.6, Z0 = -474.7, Z1 = -377.2, H = 7.6, XM = (X0 + X1) / 2;
  L.add('beekmanTerrace', { x: XM, z: -426, near: 190, local: true, cut: [[1826.6, -426, 2]],
    shell: function (k) { var P = [X0, Z0, X1, Z0, X1, Z1, X0, Z1]; k.prism(P, 0, H, 'rvW'); k.cap(P, H, 'rvP'); k.solid(XM, (Z0 + Z1) / 2, (X1 - X0) / 2, (Z1 - Z0) / 2, 0, H); },
    detail: function (k) {
      var l = V.front(k, [X1, Z1], [X1, Z0]), i, y = H + 0.02; for (i = 0; i <= 16; i++) V.slab(k, Math.min(l - 0.8, i * l / 16), Math.min(l, i * l / 16 + 0.8), 0, H - 0.5, 0.3, 'rvW'); V.slab(k, 0, l, H - 0.5, H + 0.25, 0.4, 'rvC', { under: true, z0: -0.2 }); V.fence(k, 0.1, 0, l - 0.1, 0, H + 0.2, 1.05, { gap: 0.2 }); k.at();
      [[X0, Z1, X1, Z1], [X0, Z0, X1, Z0]].forEach(function (q) { k.box(XM, q[1], X1 - X0, 0.35, H, H + 0.25, 'rvC', P0); V.fence(k, q[0], q[1], q[2], q[3], H + 0.2, 1.05, { gap: 0.2 }); });
      strip(k, y, X0 + 1.1, Z0, X0 + 1.1, Z1, 0.5, 'rvL'); [-462, -432, -419.5, -390].forEach(function (z) { strip(k, y, X0, z, X1, z, 0.45, 'rvL'); });
      [-448, -405].forEach(function (z) { [[-1, 0, 0, -1], [0, -1, 1, 0], [1, 0, 0, 1], [0, 1, -1, 0]].forEach(function (q) { strip(k, y + 0.01, XM + q[0] * 7, z + q[1] * 7, XM + q[2] * 7, z + q[3] * 7, 0.45, 'rvL'); }); [[-7, 0], [7, 0], [0, -7], [0, 7]].forEach(function (q) { pot(k, XM + q[0], z + q[1]); }); });
      [-462, -432, -419.5, -390].forEach(function (z) { pot(k, XM, z); pot(k, X1 - 1.4, z); });
      for (i = 0; i < 12; i++) { var z = Z0 + 6 + i * 7.8; k.box(X1 - 1.1, z, 0.5, 1.9, H + 0.42, H + 0.5, 'vWood', P0); k.box(X1 - 0.86, z, 0.06, 1.9, H + 0.6, H + 0.95, 'vWood', P0); [-0.75, 0.75].forEach(function (d) { k.box(X1 - 1.1, z + d, 0.45, 0.08, H, H + 0.42, 'vIron', P0); }); }
    } });
  function pot(k, x, z) { k.lathe(x, z, [[0.45, H], [0.62, H + 0.6], [0.5, H + 0.6]], 8, 'rvC'); k.shrub(x, z, H + 0.5, 0.65, 1.3); }

  // ------------------------------------------------------------------ River House: a lawn with a path to a garden house, behind a hedge along the drive; the Campanile's lawn south of 52nd Street's end
  L.add('riverGardens', { x: 1866, z: -580, near: 190, local: true, cut: [],
    shell: function (k) { flat(k, 0.2, [[1855, -588.6], [1874, -588.6], [1875.2, -634], [1855, -634]], 'rvG'); flat(k, 0.2, [[1857, -567], [1873.2, -567], [1874, -588.6], [1857, -588.6]], 'soil'); flat(k, 0.2, [[1857.4, -526], [1869.8, -526], [1871, -565], [1857.4, -565]], 'rvG'); flat(k, 0.2, [[1840, -482], [1866.6, -482], [1869.8, -526], [1840, -526]], 'rvG');
      k.box(1869.8, -625.8, 7.4, 4.4, 0.05, 3, 'rvC', { plain: true, top: 'rvC' }); k.box(1869.6, -630.4, 5.6, 3.8, 0.05, 2.7, 'rvC', { plain: true, top: 'rvC' }); k.solid(1869.8, -628, 3.7, 4.4, 0, 3); },
    detail: function (k) {
      [[1867.6, -515.8, 1868.2, -527.8], [1868.2, -527.8, 1869.3, -545.9], [1869.3, -545.9, 1870.3, -559], [1870.3, -559, 1872.3, -584], [1872.3, -584, 1874.1, -605.9], [1874.1, -605.9, 1875.8, -625.8]].forEach(function (q) { var dx = q[2] - q[0], dz = q[3] - q[1], l = Math.hypot(dx, dz), a = Math.atan2(dx, dz); k.box((q[0] + q[2]) / 2, (q[1] + q[3]) / 2, 1.1, l, 0.05, 1.9, 'hedge', { yaw: a, plain: true }); });
      var A = [[1861.5, -634], [1862.6, -622], [1861.8, -612], [1860.4, -603], [1857.4, -599]], i; for (i = 0; i < 4; i++) strip(k, 0.23, A[i][0], A[i][1], A[i + 1][0], A[i + 1][1], 1.1, 'rvL'); strip(k, 0.23, 1862.6, -622, 1866.4, -625.5, 1.1, 'rvL');
      E.front(k, 'w', 1866.1, -625.8); E.doors(k, 0, 1.3, 2.3, 'glassDoor', 0.06); k.at(); k.box(1864, -565.6, 14, 0.4, 0, 2.2, 'rvW', { plain: true, top: 'rvC' }); k.solid(1864, -565.6, 7, 0.25, 0, 2.2); k.box(1864.5, -588.9, 18, 0.35, 0, 0.5, 'rvW', { plain: true, top: 'rvC' });
      [[1858.5, -630], [1858, -616], [1859, -596], [1872, -619], [1859, -560], [1859, -545], [1858.8, -531]].forEach(function (p) { k.shrub(p[0], p[1], 0.05, 1.1, 1.6); });
    } });
  // 60 Sutton Place South: balconies with white edges on both its ends toward the river (the house itself is `mpSn60` in mideast-tall.js)
  S('rvE', { kind: 0, tex: 'stucco', wall: '#c4c0b6' });
  L.add('sutton60balconies', { x: 1853, z: -682, near: 260, local: true, cut: [], shell: function (k) {
    [[1852, -652, -662], [1853.3, -692.6, -703]].forEach(function (q) { var l = V.front(k, [q[0], q[1]], [q[0], q[2]]), f; for (f = 1; f < 17; f++) { var y = 1.9 + f * 2.95; V.slab(k, 0.3, l, y - 0.2, y, 1.5, 'rvE', { under: true }); k.quad([0.3, y, 1.46], [l, y, 1.46], [l, y + 1, 1.46], [0.3, y + 1, 1.46], 'vIron', P0); E.pane(k, 1.2, l - 1.2, y + 0.05, y + 2.2, 0.05, 'glassDoor'); } k.at(); });
  } });
  // Third Avenue: copper-coloured fins up the dark glass tower at 42nd Street with its dark louvred head, and the two bands of louvres round the grey tower at 55th (the towers themselves are `third666` and `third919` in mideast-towers.js)
  S('tvF', { kind: 0, tex: 'stucco', wall: '#94806d', metal: 0.1, rough: 0.5 }); S('tvL', { kind: 0, tex: 'stucco', wall: '#2b2825', rough: 0.8 }); S('tvM', { kind: 0, tex: 'stucco', wall: '#57554f', metal: 0.05, rough: 0.5 });
  L.add('third666fins', { x: 1172, z: 191, near: 320, local: true, cut: [], shell: function (k) {
    [[1189.9, 222, 1189.9, 161.3, 5.6, 40], [1159.5, 222, 1189.9, 222, 5.6, 40], [1189.9, 161.3, 1159.5, 161.3, 5.6, 40], [1184.5, 214.3, 1184.5, 168.9, 40, 131.6], [1159.5, 214.3, 1184.5, 214.3, 40, 131.6], [1184.5, 168.9, 1159.5, 168.9, 40, 131.6], [1153.2, 175.1, 1153.2, 208.1, 52.3, 131.6]].forEach(function (q) {
      var l = V.front(k, [q[0], q[1]], [q[2], q[3]]), n = Math.round(l / 3.1), i; if (q[5] > 100) V.slab(k, 0, l, 125.4, 130.4, 0.12, 'tvL', { under: true });
      for (i = 0; i <= n; i++) V.slab(k, Math.max(0, l * i / n - 0.05), Math.min(l, l * i / n + 0.05), q[4], q[5] + 0.9, 0.3, 'tvF'); k.at();
    });
  } });
  L.add('third919bands', { x: 1262, z: -842, near: 420, local: true, cut: [], shell: function (k) {
    [[1228, -859, 1228, -824.4], [1228, -824.4, 1296.4, -824.4], [1296.4, -824.4, 1296.4, -859], [1296.4, -859, 1228, -859]].forEach(function (q) {
      var l = V.front(k, [q[0], q[1]], [q[2], q[3]]), n = Math.round(l / 5.25), i; [[46.5, 52.5], [162, 166]].forEach(function (y) { V.slab(k, 0, l, y[0], y[1], 0.13, 'tvL', { under: true }); });
      for (i = 0; i <= n; i++) V.slab(k, Math.max(0, l * i / n - 0.12), Math.min(l, l * i / n + 0.12), 8, 178, 0.18, 'tvM'); k.at();
    });
  } });
  if (RP.Park) [['plane', 1866, -584, 15], ['plane', 1872, -577, 14], ['plane', 1866.5, -571, 15], ['oak', 1860.5, -578, 13], ['plane', 1866.5, -639, 13], ['oak', 1872, -637, 12], ['plane', 1844, -521, 13], ['oak', 1853, -523, 14], ['plane', 1862, -521, 15], ['plane', 1867, -512, 14], ['oak', 1858, -509, 15], ['plane', 1849, -508, 14], ['plane', 1864, -498, 15], ['oak', 1855, -495, 14]].forEach(function (p, i) { RP.Park.PLANT.push([p[0], p[1], p[2], p[3] + i % 3 * 0.7, 0.1]); });
})();
