/*
 * What stands at the corners and before big doors (RP.Posts): the red fire alarm boxes (the City's list, tools/streets/callboxes.py) and rows of steel posts that keep cars off the sidewalk.
 */
(function () {
  'use strict';
  var U = RP.Posts = {}, G = null;
  // rows of steel posts, measured on aerial pictures of 2023: from x z to x z, a step apart
  var ROWS = U.ROWS = [[162, 227.4, 259.5, 227.4, 1.5], [261.4, 226, 261.4, 204, 1.5], [-262.6, 1047, -262.6, 1105, 1.5], [-249.5, 1110.4, -238, 1110.4, 1.5]];
  U.load = function () {
    return fetch('assets/streets/callboxes.json?v=1').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (d) {
      G = {}; for (var i = 0; i < d.s.length; i += 3) { var x = d.s[i] / 20, z = d.s[i + 1] / 20, k = Math.floor(x / 256) + '_' + Math.floor(z / 256); (G[k] = G[k] || []).push([x, z, d.s[i + 2] * Math.PI / 180]); }
    }).catch(function (e) { console.warn('Alarm boxes: none (' + e.message + ')'); });
  };
  // the columns of the raised FDR Drive (js/city/fdrdrive.js): no car is parked into one or its concrete foot
  function feet() {
    if (U.feet) return U.feet; var W = (RP.Bridges && RP.Bridges.list || []).filter(function (w) { return w.d.name === 'FDR Drive' && w.feet; }); if (!W.length) return [];
    U.feet = []; W.forEach(function (w) { w.feet.forEach(function (s) { var p = w.p(w.at(s), w.hw < 5 ? 0 : 0.83); U.feet.push([p[0], p[2]]); }); }); return U.feet;
  }
  RP.Props.more.push(function (t) {
    var C = t.props[3], out = [], i, j, F; if (!C || !C.length) return; F = feet().filter(function (f) { return f[0] > t.x0 - 4 && f[0] < t.x0 + 260 && f[1] > t.z0 - 4 && f[1] < t.z0 + 260; }); if (!F.length) return;
    for (i = 0; i < C.length; i += 6) { var s = Math.sin(C[i + 3]), c = Math.cos(C[i + 3]); if (!F.some(function (f) { var x = f[0] - C[i], z = f[1] - C[i + 2]; return Math.abs(x * s + z * c) < 3.1 && Math.abs(x * c - z * s) < 1.65; })) for (j = 0; j < 6; j++) out.push(C[i + j]); }
    if (out.length < C.length) t.props[3] = new Float32Array(out);
  });
  RP.Props.more.push(function (t, S) {
    var B = RP.BusStops, free = B.free(t, S), n;
    ROWS.forEach(function (r) { var l = Math.hypot(r[2] - r[0], r[3] - r[1]), m = Math.round(l / r[4]); for (n = 0; n <= m; n++) { var x = r[0] + (r[2] - r[0]) * n / m, z = r[1] + (r[3] - r[1]) * n / m; if (Math.floor(x / 256) === t.x0 / 256 && Math.floor(z / 256) === t.z0 / 256 && B.walk(x, z) && free(x, z, 0.15)) S.add('steelpost', x, RP.City.floor(x, z), z, 0, 1, 1); } });
    t.alarms = 0; if (G) (G[t.x0 / 256 + '_' + t.z0 / 256] || []).forEach(function (p) {
      var s = Math.sin(p[2]), c = Math.cos(p[2]);
      for (var k = 0; k < 6; k++) for (var o = 0; o < 4; o += 0.4) { var f = k * 1.2, x = p[0] + s * f - c * o, z = p[1] + c * f + s * o; if (!B.walk(x, z) || !B.walk(x + c * 0.4, z - s * 0.4)) continue; if (free(x, z, 0.4)) { S.add('callbox', x, RP.City.floor(x, z), z, p[2] + Math.PI / 2, 1, 1); t.alarms++; return; } break; }
    });
    // the green vents over the gas and steam vaults: nobody publishes where they stand, so one at every ninth of those crossings or so, a little way up the block by the curb
    if (G) (G[t.x0 / 256 + '_' + t.z0 / 256] || []).forEach(function (p) {
      if (RP.Flora.hash(p[0], p[1], 9) > 0.11) return; var s = Math.sin(p[2]), c = Math.cos(p[2]);
      for (var f = 26; f < 48; f += 1.5) for (var o = 0; o < 4; o += 0.4) { var x = p[0] + s * f - c * o, z = p[1] + c * f + s * o; if (Math.floor(x / 256) !== t.x0 / 256 || Math.floor(z / 256) !== t.z0 / 256 || !B.walk(x, z) || !B.walk(x + c * 0.4, z - s * 0.4)) continue; if (free(x, z, 0.75)) { S.add('gasvent', x, RP.City.floor(x, z), z, p[2] + Math.PI / 2, 1, 1); return; } break; }
    });
  });
})();
