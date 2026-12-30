/*
 * Pier 42's park, beside the drive south of Corlears Hook, as it is since it was rebuilt: gardens between winding paths, two splash pads and a climbing hill, green courts, a promenade
 * along the water. The map's data (assets/parks/pier42.json) still have the bare concrete pier: its ground is put right here as the park is read (RP.Parks, own.prep), its trees set by hand.
 * The outlines are drawn by tools/yards/pier42.py into js/sets/pier42data.js.
 */
(function () {
  'use strict';
  if (!RP.Parks || !RP.Parks.add || !RP.PIER42) return;
  // [x, z, height, kind]: the older trees by the water at the Hook are the big ones, those of the new gardens are young
  var TREES = [[2952, 4389, 9.5, 'locust'], [2957, 4383, 10, 'oak'], [2968, 4377, 11, 'oak'], [2975, 4369, 12, 'plane'], [2982, 4365, 11.5, 'plane'], [2989, 4359, 11, 'oak'], [2998, 4350, 9, 'locust'], [3004, 4343, 8, 'locust'], [2999, 4337, 7, 'cherry'],
    [2892, 4419, 5.5, 'locust'], [2901, 4417, 6, 'oak'], [2911, 4408, 5.5, 'cherry'], [2921, 4402, 6, 'locust'], [2929, 4399, 5, 'cherry'], [2905, 4414, 5, 'oak'], [2728, 4541, 6.5, 'locust'], [2739, 4532, 6, 'cherry'], [2795, 4495, 5.5, 'cherry'], [2799, 4494, 6, 'locust']];
  function inn(r, x, z) { for (var i = 0, j = r.length - 2, on = false; i < r.length; j = i, i += 2) if (r[i + 1] > z !== r[j + 1] > z && x < r[i] + (z - r[i + 1]) / (r[j + 1] - r[i + 1]) * (r[j] - r[i])) on = !on; return on; }
  // the last bay of the old pier shed, left standing without its roof over the courts by the pound: red steel, 10 m at the eaves, 12 at the ridge (laser scan of 2017, when the shed was whole)
  var L = RP.Landmarks; L.style('p42Red', { kind: 0, tex: 'stucco', wall: '#7d2f27', rough: 0.6, grit: 0.5 });
  L.add('pier42steel', { local: true, x: 2744, z: 4575.2, near: 90, high: 13, shell: function (k) {
    var u = { plain: true, under: true }, P0 = { plain: true }, A = 24.4, B = 10.2, x, z, i, top = function (z) { return 10 + 2.1 * (1 - Math.abs(z) / A); }; k.at(2744, 4575.2, 0.657);
    for (i = 0; i < 4; i++) { x = -B + i * 6.8; [-A, -A / 3, A / 3, A].forEach(function (z) { k.box(x, z, 0.36, 0.36, 0, top(z) - 0.2, 'p42Red', P0); if (Math.abs(z) > A - 1) k.box(x, z, 0.8, 0.8, 0, 0.35, 'swConc', P0); }); [-1, 1].forEach(function (s) { k.tube([[x, top(A), s * A], [x, top(0), 0]], 0.2, 4, 'p42Red'); k.tube([[x, 8.4, s * A / 3], [x, top(0) - 0.2, 0]], 0.1, 4, 'p42Red'); k.tube([[x, 8, s * A], [x, top(A * 0.86), s * A * 0.86]], 0.12, 4, 'p42Red'); }); k.box(x, 0, 0.16, A * 2 / 3, 8.4, 8.6, 'p42Red', u); }
    for (i = -8; i <= 8; i++) { z = i * A / 8; k.box(0, z, 2 * B + 0.6, 0.16, top(z), top(z) + 0.22, 'p42Red', u); } [-A, A].forEach(function (z) { k.box(0, z, 2 * B, 0.24, 7.7, 8.0, 'p42Red', u); });
    [-B, B].forEach(function (x) { [-A, A / 3].forEach(function (z) { k.tube([[x, 0.4, z], [x, 7.8, z + A * 2 / 3]], 0.05, 4, 'p42Red'); k.tube([[x, 7.8, z], [x, 0.4, z + A * 2 / 3]], 0.05, 4, 'p42Red'); }); }); k.at();
  }, detail: function (k) { var c = Math.cos(0.657), q = Math.sin(0.657); for (var i = 0; i < 4; i++) [-1, -1 / 3, 1 / 3, 1].forEach(function (z) { var x = -10.2 + i * 6.8, w = z * 24.4; k.solid(2744 + x * c + w * q, 4575.2 - x * q + w * c, 0.2, 0.2, 0, 10, 0.657); }); } });   // (k.solid wants the City's own places: k.at does not count for it)

  var FR = [[-11, -25], [11, -25], [11, 25], [-11, 25]]; RP.Sets.define('pier42frame', { x: 2744, z: 4575.2, yaw: 0.657, y: 0.15, r: 28, area: FR, clear: FR, build: function (L) { [[-8, -22, 0], [8, -22, 0]].forEach(function (p) { L.add('jersey', p[0], p[1] - 1.6, p[2]); }); } });   // (no tree under the steel)

  RP.Parks.add('pier42', { prep: function (J) {
    var b = J.b, soft = RP.PIER42.filter(function (g) { return g[0] !== 'conc'; }), on = function (x, z, names) { return soft.some(function (g) { return (!names || names.indexOf(g[0]) >= 0) && inn(g[2], x, z) && !g.slice(3).some(function (h) { return inn(h, x, z); }); }); };
    J.g = RP.PIER42.map(function (g) { return g.slice(); }); J.bed = 'grasses';
    // what the old map put on the lawns or in the middle of a path goes; along a path's edge it may stay
    function way(px, pz) { var x = b[0] + px / 100, z = b[1] + pz / 100; return RP.PIER42.ways.some(function (w) { for (var i = 1; i + 3 < w.length; i += 2) { var dx = w[i + 2] - w[i], dz = w[i + 3] - w[i + 1], t = Math.max(0, Math.min(1, ((x - w[i]) * dx + (z - w[i + 1]) * dz) / (dx * dx + dz * dz))); if (Math.hypot(w[i] + dx * t - x, w[i + 1] + dz * t - z) < Math.max(1.5, w[0] / 2 - 0.3)) return true; } return false; }); }
    J.e = J.e.filter(function (e) { return !on(e[0], e[1]) && !way(e[0], e[1]); }); for (var k in J.p) { var a = J.p[k], o = []; for (var i = 0; i < a.length; i += 3) if (!on(a[i], a[i + 1]) && !way(a[i], a[i + 1])) o.push(a[i], a[i + 1], a[i + 2]); J.p[k] = o; }
    // trees: those above, and young ones over the beds, one to about 90 square meters
    J.t = TREES.map(function (t) { return [t[3], t[2] * 10, (t[0] - b[0]) * 100, (t[1] - b[1]) * 100]; }).map(function (t) { return [t[0], t[2], t[3], t[1]]; });
    for (var x = 2646, n = 0; x < 3020; x += 7.5) for (var z = 4312; z < 4580; z += 7.5) { n++; var s = Math.sin(n * 12.9898) * 43758.5453, r = s - Math.floor(s), px = (x + r * 5 - b[0]) * 100, pz = (z + (r * 7 % 1) * 5 - b[1]) * 100; if (r < 0.62 && on(px, pz, ['bed']) && on(px + 90, pz, ['bed']) && on(px - 90, pz, ['bed']) && on(px, pz + 90, ['bed']) && on(px, pz - 90, ['bed'])) J.t.push([['locust', 'cherry', 'oak', 'locust', 'pear'][n % 5], px, pz, 42 + r * 40]); }
  } });
})();
