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
