/*
 * The cruise terminal's upper deck on the Hudson, West 46th to 54th Street: the road at the piers' roofs, on columns, with a loop at each end down to the lower road
 * (that one, its ramps and the blue wall are js/sets/terminal.js). Where it runs, how high and how wide it is: the city's laser scan of 2017 and the State's aerial of 2024.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, P0 = { plain: true };
  S('tdCon', { kind: 0, tex: 'concrete', wall: '#a49b8a', jw: 6, jh: 0, rough: 0.92 }); S('tdDark', { kind: 0, tex: 'concrete', wall: '#6d685e', rough: 0.95 }); S('tdRail', { kind: 0, tex: 'stucco', wall: '#a7acb1', rough: 0.5, grit: 0.3 });
  // [x, z, height over the street, half its width] of the middle, from the north loop's foot to the south one's
  var P = [[-1341, -620, 6.9, 5], [-1344.5, -620, 7.3, 5], [-1352, -620, 8, 5.3], [-1360, -620, 8.7, 5.3], [-1368.2, -617.6, 9.4, 5.4], [-1372.3, -611, 10, 5.4], [-1369.8, -603.4, 10.6, 5.3], [-1363, -598, 11.2, 5.2], [-1356, -594, 12, 5.3], [-1350.2, -587.5, 13, 5.7], [-1348, -578, 13.5, 6],
    [-1348, -560, 13.5, 6], [-1348, -400, 13.5, 6], [-1348, -240, 13.5, 6], [-1346.5, -222, 13.5, 5], [-1344.6, -200, 13.4, 3.9], [-1344, -186, 13, 3.6], [-1345, -175.5, 12.5, 3.9], [-1348.8, -168.6, 12, 4.2], [-1354.8, -166.4, 11.6, 4.4], [-1360, -169, 11.3, 4.4], [-1361.8, -175.5, 11, 4.4], [-1358.5, -182.5, 10.4, 4.3], [-1353.5, -189, 9.7, 4.3], [-1350, -197, 8.9, 4.2], [-1349.6, -206, 8, 4.2], [-1351, -216, 7.2, 4.2], [-1351.5, -226, 6.8, 4.2]];
  var Q = [];
  (function () {
    function cr(a, b, c, d, t) { return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t); }
    var i, j; for (i = 0; i + 1 < P.length; i++) { var a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)], long = Math.hypot(c[0] - b[0], c[1] - b[1]) > 60, n = long ? 8 : 3; for (j = 0; j < n; j++) Q.push(long ? [0, 1, 2, 3].map(function (k) { return b[k] + (c[k] - b[k]) * j / n; }) : [0, 1, 2, 3].map(function (k) { return cr(a[k], b[k], c[k], d[k], j / n); })); }
    Q.push(P[P.length - 1]); Q = Q.map(function (q, i) { var a = Q[Math.max(0, i - 1)], b = Q[Math.min(Q.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return { x: q[0], z: q[1], y: q[2], w: q[3], tx: (b[0] - a[0]) / l, tz: (b[1] - a[1]) / l }; });
  })();
  // a point m halves of the width and o metres to the right of the way south, h over the road
  function at(q, m, o, h) { var r = m * q.w + (o || 0); return [q.x - q.tz * r, q.y + (h || 0), q.z + q.tx * r]; }
  function each(f) { for (var i = 0; i + 1 < Q.length; i++) f(Q[i], Q[i + 1], i); }
  function solid(k, a, b, w, y0, h, x) { var l = Math.hypot(b[0] - a[0], b[2] - a[2]) / 2 + 0.2; k.solids.push(Object.assign({ x: (a[0] + b[0]) / 2, z: (a[2] + b[2]) / 2, hx: w, hz: l, y0: y0, y1: Math.max(a[1], b[1]) + h, ramp: [a[1] + h, b[1] + h], yaw: Math.atan2(b[0] - a[0], b[2] - a[2]), mat: 'stone' }, x)); }

  L.add('terminalDeck', { x: -1348, z: -400, near: 330, high: 16, shell: function (k) {
    each(function (a, b, i) {
      k.quad(at(a, 1), at(b, 1), at(b, -1), at(a, -1), 'road', { n: [0, 1, 0] }); k.quad(at(a, -1, 0, -0.95), at(b, -1, 0, -0.95), at(b, 1, 0, -0.95), at(a, 1, 0, -0.95), 'tdDark', { n: [0, -1, 0] });
      [1, -1].forEach(function (m) {
        var n = [-a.tz * m, 0, a.tx * m], q = [at(a, m, 0, -0.95), at(b, m, 0, -0.95), at(b, m, 0, 0.9), at(a, m, 0, 0.9)], r = [at(a, m, -m * 0.3), at(b, m, -m * 0.3), at(b, m, -m * 0.24, 0.9), at(a, m, -m * 0.24, 0.9)]; if (m < 0) { q = [q[1], q[0], q[3], q[2]]; r = [r[1], r[0], r[3], r[2]]; }
        r = [r[1], r[0], r[3], r[2]]; k.quad(q[1], q[0], q[3], q[2], 'tdCon', { n: n }); k.quad(r[1], r[0], r[3], r[2], 'tdCon', { n: [-n[0], 0, -n[2]] });
        k.quad(at(a, m, 0, 0.9), at(b, m, 0, 0.9), at(b, m, -m * 0.24, 0.9), at(a, m, -m * 0.24, 0.9), 'tdCon', { n: [0, 1, 0] });
        solid(k, at(a, m, -m * 0.15), at(b, m, -m * 0.15), 0.15, Math.min(a.y, b.y) - 0.5, 1.3, { kind: 'rail' });
      });
      solid(k, at(a, 0), at(b, 0), Math.min(a.w, b.w), Math.min(a.y, b.y) - 0.95, 0, { deck: true, kind: 'deck' });
    });
    // what holds it up: square columns outside the lower road, a deep beam across
    function bent(q, w) { var yaw = Math.atan2(q.tx, q.tz); k.at(q.x, q.z, yaw); k.box(0, 0, w * 2 + 0.9, 0.95, q.y - 2.0, q.y - 0.9, 'tdCon', { plain: true, under: true, top: null }); [-w, w].forEach(function (x) { k.box(x, 0, 0.85, 0.85, 0, q.y - 1.9, 'tdCon', { plain: true, top: null }); }); k.at(); [-w, w].forEach(function (x) { k.solids.push({ x: q.x + Math.cos(yaw) * x, z: q.z - Math.sin(yaw) * x, hx: 0.45, hz: 0.45, y0: 0, y1: q.y - 1.9, yaw: yaw, mat: 'stone', cover: true }); }); }
    for (var i = 0, z; i < 18; i++) { z = -575 + i * 19.6; bent({ x: -1348, z: z, y: 13.5, tx: 0, tz: 1 }, 5.75); }
    [2, 9, 15, 18, 21, 24].forEach(function (i) { bent(Q[i], Q[i].w - 0.9); }); Q.forEach(function (q, i) { if (q.z > -215 && i % 4 === 0 && q.y > 9.5) bent(q, q.w - 0.8); });
  }, detail: function (k) {
    var s = 0;
    each(function (a, b, i) {
      var l = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(1, Math.round(l / 2.4)), j; function mix(m, o, h, t) { var p = at(a, m, o, h), q = at(b, m, o, h); return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t]; }
      [1, -1].forEach(function (m) { k.tube([at(a, m, -m * 0.12, 1.32), at(b, m, -m * 0.12, 1.32)], 0.035, 4, 'tdRail'); for (j = 0; j < n; j++) k.tube([mix(m, -m * 0.12, 0.88, j / n), mix(m, -m * 0.12, 1.32, j / n)], 0.03, 4, 'tdRail'); });
      [-0.1, 0.1].forEach(function (o) { k.quad(at(a, 0, o + 0.05, 0.03), at(b, 0, o + 0.05, 0.03), at(b, 0, o - 0.05, 0.03), at(a, 0, o - 0.05, 0.03), 'paintY', { n: [0, 1, 0] }); }); s += l;
    });
    // bays for the coaches and taxis along the piers' doors
    for (var z = -545; z < -260; z += 14) k.quad([-1353.6, 13.535, z], [-1353.6, 13.535, z + 0.12], [-1351, 13.535, z + 0.12], [-1351, 13.535, z], 'paint', { n: [0, 1, 0] });
  } });
})();
