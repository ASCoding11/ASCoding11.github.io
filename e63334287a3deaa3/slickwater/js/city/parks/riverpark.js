/*
 * East River Park, from E 12th Street down to Corlears Hook. The ground, paths, courts and trees come from tools/parks/riverpark.py; here stands what is built on it:
 * stands by the fields, and at the south end the amphitheater of 2025: a round stage with a wide rim to sit on, rows of pale concrete in arcs on a low hill of grass
 * (its roof wasn't built yet), blocks of stone round the new basketball courts, counters to lean on along the river.
 */
(function () {
  'use strict';
  var K = RP.Parks, Y = 0.15, SX = 3113, SZ = 4222, W = -1.68;   // (the middle of the stage; the way the hill lies from it, as sin/cos)
  function sm(t) { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }
  function hill(x, z) { x -= SX; z -= SZ; var r = Math.hypot(x, z); if (r < 20.4 || r > 47) return 0; return 1.75 * sm((r - 20.4) / 12) * sm((47 - r) / 10) * sm(((x * Math.sin(W) + z * Math.cos(W)) / r - 0.05) / 0.4); }
  // no street tree of the City's in the middle of a field
  var FIELDS = [[2752, 2790, 2832, 2893], [2806, 2940, 2900, 3090], [2880, 3165, 2985, 3340], [2952, 3370, 3020, 3484], [2976, 3500, 3032, 3578], [3002, 3620, 3060, 3702], [3022, 3806, 3056, 3852], [3056, 4032, 3136, 4160], [3066, 4180, 3140, 4270]];
  if (RP.Flora && RP.Flora.no) { var no = RP.Flora.no; RP.Flora.no = function (x, z) { return x > 2750 && x < 3140 && z > 2790 && z < 4270 && FIELDS.some(function (f) { return x > f[0] && x < f[2] && z > f[1] && z < f[3]; }) || no(x, z); }; }
  // a stand of benches: x, z the middle of its front, yaw where people look, w metres wide, n rows
  function stand(k, x, z, yaw, w, n, s) { var i, c = Math.cos(yaw), q = Math.sin(yaw); for (i = 0; i < n; i++) { var d = -(i + 0.5) * 0.7, X = x + q * d, Z = z + c * d, y = Y + 0.42 + i * 0.34; k.box(X + q * 0.12, Z + c * 0.12, w, 0.3, y - 0.05, y, s || 'pkSteel', { yaw: yaw, plain: true, under: true }); k.box(X, Z, w, 0.7, s ? 0 : y - 0.38, y - 0.3, s || 'pkSteel', { yaw: yaw, plain: true, under: true }); k.solid(X, Z, w / 2, 0.35, 0, y - 0.1, yaw); }
    if (!s) for (i = -1; i < 2; i++) { X = x + c * i * w * 0.45 - q * n * 0.35; Z = z - q * i * w * 0.45 - c * n * 0.35; k.box(X, Z, 0.06, n * 0.7, 0, 0.3, 'pkIron', { yaw: yaw, plain: true }); } }
  function deg(a) { return a * Math.PI / 180; }
  function theatre(k) {
    var i, j, a, rows = [[20.6, 0.5], [24.2, 0.5], [27.8, 0.5]], n = 48, P = [], r;
    k.lathe(SX, SZ, [[9.6, Y - 0.1], [9.6, Y + 0.42], [9.45, Y + 0.48], [8.5, Y + 0.48], [8.4, Y + 0.4], [8.4, Y + 0.1]], n, 'pkConc'); k.solid(SX, SZ, 5.9, 5.9, 0, Y + 0.17);
    for (i = 0; i < 24; i++) { a = i / 24 * Math.PI * 2; k.solid(SX + Math.sin(a) * 9, SZ + Math.cos(a) * 9, 1.2, 0.55, 0, Y + 0.48, a); }
    rows.forEach(function (q, row) {   // seats in arcs, with ways up between them
      for (j = -3; j < 4; j++) { var mid = W + j * 0.38, half = 0.19 - 1.0 / q[0], m = 4; if (Math.abs(j) === 3 && row === 2) continue; for (i = 0; i < m; i++) { a = mid - half + (i + 0.5) / m * 2 * half; r = q[0]; var x = SX + Math.sin(a) * r, z = SZ + Math.cos(a) * r, y = Y + hill(SX + Math.sin(a) * (r + 0.4), SZ + Math.cos(a) * (r + 0.4)), w = 2 * r * Math.sin(half / m) + 0.05; k.box(x, z, w, 0.8, y - 0.5, y + 0.42, 'pkConc', { yaw: a, plain: true }); k.solid(x, z, w / 2, 0.4, y - 0.5, y + 0.42, a); if (i & 1) P.push([x, y, z, a + Math.PI]); } }
    });
  }
  function counter(k, x, z, yaw, w) { var c = Math.cos(yaw), s = Math.sin(yaw), i; k.box(x, z, w, 0.55, Y + 1.02, Y + 1.09, 'pkTeak', { yaw: yaw, plain: true, under: true }); for (i = 0; i <= 5; i++) { var u = (i / 5 - 0.5) * (w - 0.3); k.box(x + c * u, z - s * u, 0.08, 0.42, 0, Y + 1.02, 'pkIron', { yaw: yaw, plain: true }); } k.solid(x, z, w / 2, 0.28, 0, Y + 1.09, yaw); }
  K.add('east0', { near: 300, build: [function (k) { stand(k, 2818.5, 2805, deg(-107), 13, 3); stand(k, 2797, 2899.5, deg(162), 24, 4, 'pkConc'); stand(k, 2766.5, 2881, deg(107), 20, 3, 'pkConc'); }] });
  K.add('east1', { near: 300, build: [function (k) { [[2803.4, 3010], [2806, 3018.5], [2808.8, 3027], [2811.6, 3035.5]].forEach(function (q) { stand(k, q[0], q[1], deg(108), 7, 4); }); }, function (k) { stand(k, 2879, 3209, deg(70), 9, 4); stand(k, 2893, 3254.5, deg(196), 9, 4); stand(k, 2917.5, 3307, deg(75), 8, 4); stand(k, 2928, 3345, deg(200), 9, 4); }] });
  K.add('east2', { near: 300, lamp: 'pksolar', build: [function (k) {   // blocks of stone in two steps by the basketball courts
    for (var i = 0; i < 26; i++) { var h = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1, t = i % 13, up = i > 12 ? 1 : 0, z = 3812 + t * 3.0, x = 3061 + (3829 - z) * -0.158 + up * 1.3 + h * 0.3; k.box(x, z, 1.25, 2.5 + h * 0.4, 0, Y + 0.45 + up * 0.42 + h * 0.08, 'pkGranite', { yaw: 0.158 + (h - 0.5) * 0.1, plain: true }); k.solid(x, z, 0.62, 1.35, 0, Y + 0.5 + up * 0.42, 0.158); }
  }] });
  K.add('east3', { ground: [['pale', 0.17, K.disc(SX, SZ, 8.45, 40), true]], near: 300, lamp: 'pksolar', follow: true, h: hill, build: [theatre, function (k) { stand(k, 3069.5, 4147, deg(35), 9, 4); [[3099.0, 4296.3, 0.79], [3089.1, 4303.5, 1.08], [3121.0, 4255.7, 1.23], [3128.0, 4235.7, 1.23]].forEach(function (q) { counter(k, q[0], q[1], q[2], 6.4); }); }] });
})();
