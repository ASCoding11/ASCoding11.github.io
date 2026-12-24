/*
 * Explore, Giza: three landmarks of the city that a plain block can't stand for (see explore/ in README.md): the Grand Egyptian Museum
 * at the edge of the desert, Cairo Tower and the mosque on the Citadel. All are more than a mile off, so they are drawn to be seen
 * from the pyramids. The rest of the city comes from far.json, made by city_far.py. Runs in the Web Worker after tombs.js.
 */
(function (G) {
  'use strict';
  const EX = G.EX, L = EX.landmarks, P = EX.parts, K = G.ASKit, X = L.extra, PI = Math.PI;
  const far = (T, id) => (T.cells['far:' + id] || (T.cells['far:' + id] = { w: new EX.Walls(), b: new K.Builder(0), far: true })).b, set = (b, k, r, g, c) => { b.set(k); b.tint(r, g, c); };

  // the museum: long folds of roof that fan out from the pyramids, over walls of pale stone
  X.push(T => {
    const b = far(T, 'gem'), R = [[-1314, 1506], [-1274, 1506], [-1222, 1500], [-1269, 1567], [-1275, 1607], [-1296, 1604], [-1403, 1742], [-1447, 1797], [-1575, 1797], [-1594, 1849], [-1650, 1994], [-1667, 1985], [-1580, 1741], [-1550, 1747], [-1427, 1436], [-1399, 1435], [-1377, 1471], [-1341, 1471], [-1301, 1482]], z0 = -37, z1 = -12;
    set(b, 'casing', 0.92, 0.88, 0.82); P.skin(b, R, z0, z1); set(b, 'concrete', 0.86, 0.80, 0.70); P.lid(b, R, z1); set(b, 'casing', 0.80, 0.76, 0.70); P.skin(b, [[-1640, 1625], [-1572, 1652], [-1606, 1728], [-1664, 1722]], z0 - 2, z1 - 6); P.lid(b, [[-1640, 1625], [-1572, 1652], [-1606, 1728], [-1664, 1722]], z1 - 6);
    for (let i = 0; i < 6; i++) { const a = [-1300 - i * 24, 1500 - i * 7], e = [-1408 - i * 26, 1728 + Math.min(i, 3) * 18], n = [e[1] - a[1], a[0] - e[0]], l = Math.hypot(...n), w = 11, o = [n[0] / l * w, n[1] / l * w], q = (p, s, h) => [p[0] + o[0] * s, h, -(p[1] + o[1] * s)]; set(b, 'concrete', 0.95, 0.88, 0.77); b.quad(...q(a, 1, z1), ...q(e, 1, z1), ...q(e, 0, z1 + 15), ...q(a, 0, z1 + 8)); b.quad(...q(e, -1, z1), ...q(a, -1, z1), ...q(a, 0, z1 + 8), ...q(e, 0, z1 + 15)); set(b, 'pane', 0.5, 0.5, 0.5, 0.05); b.tri(...q(a, -1, z1), ...q(a, 1, z1), ...q(a, 0, z1 + 8)); b.tri(...q(e, 1, z1), ...q(e, -1, z1), ...q(e, 0, z1 + 15)); }
  });
  // a lotus stalk of concrete lattice, 187 m tall, on an island in the Nile
  X.push(T => { const b = far(T, 'tower'); b.push(); b.move(8688, -40, -7425); set(b, 'concrete', 0.96, 0.88, 0.78); b.lathe([[8, 0], [7.4, 18], [6.6, 90], [6.6, 132], [7.6, 142], [10.2, 150], [10.4, 153], [7, 153.5], [6.4, 158], [3, 160], [1, 162], [0.6, 187], [0, 187]], 20); b.pop(); });
  // Muhammad Ali's mosque: one great dome, half domes round it and two minarets like sharpened pencils
  X.push(T => {
    const b = far(T, 'citadel'); set(b, 'casing', 0.92, 0.88, 0.80); P.skin(b, [[11900, 5480], [12060, 5380], [12260, 5440], [12280, 5620], [12080, 5760], [11930, 5690]], -45, -8); P.lid(b, [[11900, 5480], [12060, 5380], [12260, 5440], [12280, 5620], [12080, 5760], [11930, 5690]], -8);
    b.push(); b.move(12110, -8, -5540); b.turn(-0.76); set(b, 'casing', 1, 0.96, 0.88); b.box(-21, 0, -21, 21, 21, 21, ''); b.box(-21, 0, 21, 21, 12, 74, ''); const dome = (x, y, z, r, k) => { b.push(); b.move(x, y, z); const p = []; for (let i = 0; i <= 8; i++) p.push([r * Math.cos(i / 8 * PI / 2), r * k * Math.sin(i / 8 * PI / 2)]); b.lathe(p, 18); b.pop(); }; set(b, 'lead', 0.80, 0.82, 0.84); b.push(); b.move(0, 21, 0); b.lathe([[12, 0], [12, 14]], 20); b.pop(); dome(0, 35, 0, 11.5, 1.0); for (const [x, z] of [[12, 0], [-12, 0], [0, 12], [0, -12]]) dome(x, 21, z, 9.5, 0.95); for (const s of [-1, 1]) for (const t of [-1, 1]) dome(s * 16, 21, t * 16, 5, 1);
    set(b, 'casing', 1, 0.97, 0.90); for (const s of [-1, 1]) { b.push(); b.move(s * 19, 0, 24); b.lathe([[2.6, 0], [2.3, 40], [3.1, 41], [2.1, 43], [1.9, 60], [2.7, 61], [1.7, 63], [1.6, 70], [0.1, 84]], 12); b.pop(); } b.pop();
  });
})(typeof self !== 'undefined' ? self : this);
