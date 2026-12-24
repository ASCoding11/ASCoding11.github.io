/*
 * What stands at the curb instead of a parked car (RP.Curbside): rows of the electric bikes and scooters the deliveries ride, cargo bicycles for parcels,
 * and the containers builders leave before a house. Nobody is with them: carts and trucks with a person belong to street life.
 * Each takes the place of one parked car of the tile (t.props[3]), so it is never in a lane, on a crossing or before a hydrant. The same every time.
 *
 *   HOODS    [x0, z0, x1, z1, rows of bikes, cargo bicycles, containers]: how many of a hundred parked cars give way to each; the first that fits counts
 * The shares are judged from street photographs, not counted; containers after one house in about sixty.
 */
(function () {
  'use strict';
  var U = RP.Curbside = { HOODS: [
    [900, 4080, 1850, 4950, 6, 0.3, 0.7], [1000, 2440, 2300, 3520, 5.5, 0.3, 1.4], [1300, 3520, 2700, 4300, 5, 0.3, 1.4], [-700, 2440, 1000, 3560, 3, 0.6, 1.5], [-1150, -1130, -270, 900, 5, 0.6, 1.2],   // Chinatown, the East Village, the Lower East Side, the Village, Hell's Kitchen
    [-270, -1130, 1000, 1750, 1.4, 1.6, 0.6], [1000, -1130, 2000, 2440, 2.6, 0.8, 1], [-1200, 900, 1000, 2440, 2.2, 0.8, 1.2], [-1200, 3560, 1300, 4950, 1.6, 0.8, 1.4], [-600, 4950, 2600, 7000, 1.2, 0.8, 0.5],   // Midtown, the East Side, Chelsea, SoHo and Tribeca, Downtown
    [-1600, -5400, 2200, -1130, 2, 0.8, 1.3], [-3000, -13000, 3000, -5400, 2, 0, 0.8]] };                                                                                                      // either side of the park, uptown
  var BOX = [[0.02, 0.02, 0.025], [0.02, 0.02, 0.025], [0.03, 0.30, 0.28], [0.45, 0.10, 0.02], [0.02, 0.18, 0.05], [0.5, 0.33, 0.02]], PAINT = [[0.03, 0.03, 0.035], [0.45, 0.02, 0.02], [0.6, 0.6, 0.58], [0.03, 0.08, 0.25], [0.08, 0.2, 0.19], [0.2, 0.21, 0.22]],
    STEEL = [[0.02, 0.12, 0.06], [0.04, 0.07, 0.2], [0.35, 0.09, 0.03], [0.1, 0.1, 0.1], [0.4, 0.27, 0.02]], CARGO = [[0.6, 0.62, 0.62], [0.05, 0.1, 0.16], [0.4, 0.33, 0.22]];
  function hood(x, z) { for (var i = 0; i < U.HOODS.length; i++) { var h = U.HOODS[i]; if (x > h[0] && z > h[1] && x < h[2] && z < h[3]) return h; } return null; }
  U.what = function (x, z) {   // 0 the car stays, 1 bikes, 2 a cargo bicycle, 3 a container
    var h = hood(x, z), v = RP.Flora.hash(x, z, 71) * 100; if (!h) return 0; if (v < h[4]) return 1; v -= h[4]; if (v < h[5]) return 2; return v - h[5] < h[6] ? 3 : 0; };
  RP.Props.more.push(function (t, S) {
    var C = t.props[3], out = [], hh = RP.Flora.hash, T = RP.Pool.tint, i, j, k; if (!C || !C.length) return; t.curb = { bikes: 0, cargo: 0, skips: 0 };
    for (i = 0; i < C.length; i += 6) {
      var x = C[i], z = C[i + 2], w = U.what(x, z), e = w && RP.Roads.near(x, z, 16)[0], yaw = C[i + 3], s = Math.sin(yaw), c = Math.cos(yaw), free = !!e && e.e.kind === 'street' && C[i + 1] < 1 && RP.City.kind(x, z) === 0;
      if (free) { var u = RP.Roads.at(e.e, e.s, 0); free = Math.abs(Math.sin(u.yaw - yaw)) < 0.12 && (e.side > 0 ? e.e.wr : e.e.wl) - e.d < 1.75 && e.s > e.e.sa + 6 && e.s < e.e.L - e.e.sb - 6; }   // (a car at the curb of a street, along it)
      if (free && w === 3) for (j = 0; j < C.length && free; j += 6) if (j !== i) { var dx = C[j] - x, dz = C[j + 2] - z; free = Math.abs(dx * s + dz * c) > 5.1 || Math.abs(dx * c - dz * s) > 1.9; }   // (longer than a car)
      if (!free) { for (k = 0; k < 6; k++) out.push(C[i + k]); continue; }
      if (w === 1) { var n = 4 + Math.floor(hh(x, z, 72) * 3); for (k = 0; k < n; k++) { var a = (k - (n - 1) / 2) * 0.78, r = hh(x + k, z, 73), mo = r < 0.42, b = hh(x, z + k, 74), q = mo ? PAINT[Math.floor(b * 6)] : BOX[Math.floor(b * 6)], o = (hh(x + k, z + k, 75) - 0.5) * 0.16; S.add((mo ? 'moped' : 'ebike') + (hh(x - k, z, 76) < 0.6 ? 1 : 0), x + s * a + c * o, 0, z + c * a - s * o, yaw + (hh(x, z - k, 77) < 0.85 ? 0 : Math.PI) + (b - 0.5) * 0.22, 1, 1, T(q[0], q[1], q[2])); t.curb.bikes++; } }
      else if (w === 2) { q = CARGO[Math.floor(hh(x, z, 78) * 3)]; S.add('cargobike', x, 0, z, yaw, 1, 1, T(q[0], q[1], q[2])); t.curb.cargo++; }
      else { q = STEEL[Math.floor(hh(x, z, 79) * 5)]; S.add('skip' + (hh(x, z, 80) < 0.4 ? 1 : 0), x, 0, z, yaw, 1, 1, T(q[0], q[1], q[2])); [-3.1, 3.1].forEach(function (d) { S.add('cone', x + s * d + c * 0.4, 0, z + c * d - s * 0.4, d); }); t.curb.skips++; }
    }
    t.props[3] = new Float32Array(out);
  });
})();
