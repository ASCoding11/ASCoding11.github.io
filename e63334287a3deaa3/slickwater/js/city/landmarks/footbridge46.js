/*
 * The footbridge over the highway at West 46th Street and the forecourt of the carrier's museum: a thin white deck that hangs from two masts in the median, a cloth roof over its stairs
 * on the avenue's far side, stairs down beside the bicycle path, and the white tents over the ticket court. Heights and places: the city's laser scan of 2017, New Jersey's aerials
 * of 2023 and 2025; colours: open street photos of May 2024 (credits/landmarks.md).
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, P0 = { plain: true }, PI = Math.PI, ZM = -60.2, HW = 2.45;
  S('fbWhite', { kind: 0, tex: 'stucco', wall: '#dfe1df', rough: 0.5, grit: 0.35 }); S('fbRail', { kind: 0, tex: 'stucco', wall: '#c3c8c8', rough: 0.45, grit: 0.25 }); S('fbDeck', { kind: 0, tex: 'concrete', wall: '#84837c', jw: 3, jh: 0, rough: 0.92 }); S('fbPier', { kind: 0, tex: 'stucco', wall: '#3b3532', rough: 0.75, grit: 0.7 }); S('fbCloth', { kind: 0, tex: 'stucco', wall: '#f1f0ea', rough: 0.8, grit: 0.12 });
  // the deck, west to east: [x, height]
  var D = [[-1377, 4.2], [-1370, 4.35], [-1361, 4.8], [-1352, 5.2], [-1343, 5.5], [-1334, 5.9], [-1325, 6.2], [-1316, 6.5], [-1307, 6.62], [-1298, 6.4], [-1289, 5.9], [-1281, 5.3]], EAST = [-1281, -1274.6], ST = { x: -1337.6, w: 1.25, z0: ZM + HW, z1: -42, y: 5.74 }, SE = { x: -1278.6, w: 1.5, z0: ZM - HW, z1: -75, y: 5.3 };
  function high(x) { for (var i = 0; i + 1 < D.length; i++) if (x <= D[i + 1][0]) return D[i][1] + (D[i + 1][1] - D[i][1]) * (x - D[i][0]) / (D[i + 1][0] - D[i][0]); return 5.3; }
  function solid(k, a, b, w, y0, h, x) { k.solids.push(Object.assign({ x: (a[0] + b[0]) / 2, z: (a[2] + b[2]) / 2, hx: w, hz: Math.hypot(b[0] - a[0], b[2] - a[2]) / 2 + 0.12, y0: y0, y1: Math.max(a[1], b[1]) + h, ramp: [a[1] + h, b[1] + h], yaw: Math.atan2(b[0] - a[0], b[2] - a[2]), mat: 'metal' }, x)); }
  function two(k, a, b, c, d, s) { k.quad(a, b, c, d, s); k.quad(b, a, d, c, s); }
  // a flight of stairs along z, with the sides' white strings
  function flight(k, q, deep) {
    var n = Math.round(q.y / 0.17), dz = (q.z1 - q.z0) / n, i, m = dz > 0 ? 1 : -1; for (i = 0; i < n; i++) { var y = q.y - 0.17 * (i + 1) * (q.y / (n * 0.17)); if (deep) k.box(q.x, q.z0 + (i + 0.5) * dz, q.w * 2, Math.abs(dz) + 0.03, y - 0.12, y + 0.02, 'fbDeck', P0); }
    [-1, 1].forEach(function (s) { var x = q.x + s * (q.w + 0.06); two(k, [x, q.y - 0.42, q.z0], [x, -0.1, q.z1], [x, 0.25, q.z1], [x, q.y + 0.12, q.z0], 'fbWhite'); });
    if (!deep) { solid(k, [q.x, q.y, q.z0], [q.x, 0.15, q.z1], q.w, 0, 0, { deck: true, kind: 'deck', y0: -0.2 }); [-1, 1].forEach(function (s) { solid(k, [q.x + s * (q.w + 0.06), q.y, q.z0], [q.x + s * (q.w + 0.06), 0.15, q.z1], 0.06, 0, 1.05, { kind: 'rail', see: true, thru: true }); }); }
    else [-1, 1].forEach(function (s) { var x = q.x + s * (q.w + 0.06), j, N = 7; [0.55, 1.02].forEach(function (h) { k.tube([[x, q.y + h, q.z0], [x, 0.15 + h, q.z1]], 0.03, 5, 'fbRail'); }); for (j = 0; j <= N; j++) { var y = q.y + (0.15 - q.y) * j / N, z = q.z0 + (q.z1 - q.z0) * j / N; k.tube([[x, y, z], [x, y + 1.02, z]], 0.03, 4, 'fbRail'); } });
  }
  // a stretched cloth over n by m cells; f(u, v), u and v from -1 to 1
  function cloth(k, f, n, m) { for (var i = 0; i < n; i++) for (var j = 0; j < m; j++) { var u = -1 + 2 * i / n, v = -1 + 2 * j / m, a = 2 / n, b = 2 / m; two(k, f(u, v), f(u, v + b), f(u + a, v + b), f(u + a, v), 'fbCloth'); } }

  L.add('footbridge46', { x: -1325, z: -60, near: 260, high: 17, shell: function (k) {
    var i, m; for (i = 0; i + 1 < D.length; i++) {
      var a = D[i], b = D[i + 1], z0 = ZM - HW, z1 = ZM + HW; k.quad([a[0], a[1], z1], [b[0], b[1], z1], [b[0], b[1], z0], [a[0], a[1], z0], 'fbDeck', { n: [0, 1, 0] }); k.quad([a[0], a[1] - 0.85, z0 + 0.5], [b[0], b[1] - 0.85, z0 + 0.5], [b[0], b[1] - 0.85, z1 - 0.5], [a[0], a[1] - 0.85, z1 - 0.5], 'fbWhite', { n: [0, -1, 0] });
      [-1, 1].forEach(function (s) { var z = ZM + s * HW, y = 0.16, P = [[a[0], a[1] - 0.45, z], [b[0], b[1] - 0.45, z], [b[0], b[1] + y, z], [a[0], a[1] + y, z]], Q = [[a[0], a[1] - 0.85, z - s * 0.5], [b[0], b[1] - 0.85, z - s * 0.5], [b[0], b[1] - 0.45, z], [a[0], a[1] - 0.45, z]]; if (s < 0) { P = [P[1], P[0], P[3], P[2]]; Q = [Q[1], Q[0], Q[3], Q[2]]; } k.quad(P[0], P[1], P[2], P[3], 'fbWhite'); k.quad(Q[0], Q[1], Q[2], Q[3], 'fbWhite'); });
      solid(k, [a[0], a[1], ZM], [b[0], b[1], ZM], HW, Math.min(a[1], b[1]) - 0.85, 0, { deck: true, kind: 'deck' });
    }
    // rails: open where the two stairs leave
    function rail(s, x0, x1) { solid(k, [x0, high(x0), ZM + s * (HW - 0.05)], [x1, high(x1), ZM + s * (HW - 0.05)], 0.06, 3.6, 1.2, { kind: 'rail', see: true, thru: true }); }
    rail(-1, D[0][0], -1307); rail(-1, -1307, -1281); rail(1, D[0][0], ST.x - ST.w); rail(1, ST.x + ST.w, -1307); rail(1, -1307, -1281);
    // the landing on the far side, on its lift and four legs
    k.box((EAST[0] + EAST[1]) / 2, ZM, EAST[1] - EAST[0], HW * 2, 4.45, 5.3, 'fbWhite', { plain: true, under: true, top: 'fbDeck' }); solid(k, [EAST[0], 5.3, ZM], [EAST[1], 5.3, ZM], HW, 4.45, 0, { deck: true, kind: 'deck' }); [[EAST[1], ZM - HW, EAST[1], ZM + HW], [EAST[0], ZM + HW, EAST[1], ZM + HW], [SE.x + SE.w, ZM - HW, EAST[1], ZM - HW], [EAST[0], ZM - HW, SE.x - SE.w, ZM - HW]].forEach(function (q) { if (Math.abs(q[0] - q[2]) + Math.abs(q[1] - q[3]) > 0.3) solid(k, [q[0], 5.3, q[1]], [q[2], 5.3, q[3]], 0.06, 5.2, 1.2, { kind: 'rail', see: true, thru: true }); });
    k.box(-1273.2, ZM + 0.6, 2.6, 2.9, 0, 9.4, 'navyV'); k.solid(-1273.2, ZM + 0.6, 1.3, 1.45, 0, 9.4); [[-1280.5, ZM - 2], [-1280.5, ZM + 2], [-1275.2, ZM - 2], [-1275.2, ZM + 2]].forEach(function (q) { k.box(q[0], q[1], 0.35, 0.35, 0, 4.5, 'fbWhite', { plain: true, top: null }); k.solid(q[0], q[1], 0.18, 0.18, 0, 4.5); });
    flight(k, ST); flight(k, SE);
    // the masts in the median with the beam that carries the deck, the dark piers under the rest
    [-1, 1].forEach(function (s) { var z = ZM + s * (HW + 0.42); k.tube([[-1307, 0, z], [-1307, 16, z]], [0.36, 0.24], 8, 'fbWhite'); k.solid(-1307, z, 0.36, 0.36, 0, 16);
      [[-1331, 0], [-1323, 0], [-1315, 0], [-1299, 0], [-1291, 0], [-1284, 0]].forEach(function (q) { k.tube([[-1307, 15.7, z], [q[0], high(q[0]) + 0.1, ZM + s * (HW + 0.02)]], 0.05, 4, 'fbWhite'); }); }); k.box(-1307, ZM, 0.7, HW * 2 + 1.2, 5.0, 5.75, 'fbWhite', { plain: true, under: true });
    [[-1340.4, 0.8, 1.7], [-1358.6, 0.45, 1.5], [-1371.5, 0.45, 1.5]].forEach(function (q) { var y = high(q[0]) - 0.8; k.box(q[0], ZM, q[1] * 2, q[2] * 2, -1.9, y, 'fbPier', { plain: true, top: null }); k.solid(q[0], ZM, q[1], q[2], -1.9, y); });
  }, detail: function (k) {
    var i, j, x, s; [-1, 1].forEach(function (s) {
      var z = ZM + s * (HW - 0.05); for (x = D[0][0]; x < -1281; x += 1.5) { if (s > 0 && Math.abs(x + 0.75 - ST.x) < ST.w + 0.75) continue; var b = Math.min(-1281, x + 1.5), over = x > -1330 && x < -1283 ? 2.35 : 1.15, ya = high(x), yb = high(b); k.tube([[x, ya, z], [x, ya + over, z]], 0.035, 4, 'fbRail'); for (j = 1; j <= (over > 2 ? 5 : 4); j++) { var h = j * (over > 2 ? 0.45 : 0.27) + 0.06; k.tube([[x, ya + h, z], [b, yb + h, z]], j === (over > 2 ? 5 : 4) ? 0.035 : 0.014, 4, 'fbRail'); } }
    });
    [[EAST[1], ZM - HW, EAST[1], ZM + HW], [EAST[0], ZM + HW, EAST[1], ZM + HW], [SE.x + SE.w, ZM - HW, EAST[1], ZM - HW]].forEach(function (q) { [0.4, 0.78, 1.15].forEach(function (h) { k.tube([[q[0], 5.3 + h, q[1]], [q[2], 5.3 + h, q[3]]], 0.03, 4, 'fbRail'); }); });
    flight(k, ST, true); flight(k, SE, true);
    // the cloth over the far stairs: wide at the ends, narrow in the middle
    cloth(k, function (u, v) { return [-1277.6 + u * (3.1 + 3.2 * v * v) - v * 1.6, 9.4 + 1.5 * u * u * v * v + 0.9 * Math.abs(v) - 0.5 * u * u * (1 - v * v), -65 + v * (10.6 - 1.7 * (1 - u * u))]; }, 4, 8);
    [[-1282.3, -75.2], [-1270.2, -75.2], [-1285.3, -54.8], [-1273.0, -54.8]].forEach(function (q) { k.tube([[q[0], 0, q[1]], [q[0], 11.7, q[1]]], 0.1, 6, 'fbWhite'); });
    // the tents of the ticket court: two rows of three
    [-1357.9, -1352.4].forEach(function (cx) { [[-90.5, 4.5], [-78.2, 7.4], [-68.6, 1.9]].forEach(function (q) {
      cloth(k, function (u, v) { return [cx + u * (2.7 - 0.75 * (1 - v * v)), 7.3 + 1.7 * u * u * v * v - 0.5 * (u * u + v * v) + (1 - u * u) * (1 - v * v) * 0.5, q[0] + v * (q[1] - q[1] * 0.12 * (1 - u * u))]; }, 4, 4);
      [-1, 1].forEach(function (v) { [-1, 1].forEach(function (u) { k.tube([[cx + u * 2.66, 0, q[0] + v * q[1]], [cx + u * 2.66, 8.1, q[0] + v * q[1]]], 0.08, 5, 'fbWhite'); }); }); }); });
  } });
  // nothing of the city's grows or stands where the stairs come down or the legs are
  if (RP.Flora && RP.Flora.NOT) [[-1340, -57, -1335, -41], [-1285, -77, -1270, -54], [-1309, -64, -1305, -56], [-1342, -64, -1335, -56]].forEach(function (r) { for (var x = r[0]; x <= r[2]; x++) for (var z = r[1]; z <= r[3]; z++) RP.Flora.NOT[x + ',' + z] = 1; });
  if (RP.Props && RP.Props.clear) [[-1337.6, -43, 2.4], [-1337.6, -48, 2.2], [-1337.6, -54, 2.2], [-1278.6, -75, 2.6], [-1278.6, -70, 2.2], [-1277, -62, 5], [-1307, -57, 1.2], [-1307, -63, 1.2]].forEach(function (c) { RP.Props.clear.push(c); });
})();
