/*
 * The bus stops (RP.BusStops): at each a post with a round sign and the real lines that stop there, and where the express buses stop two machines one pays at first.
 * From the State's list (tools/streets/busstops.py writes assets/streets/stops.json). No car is parked in the stop: the 20 metres before the post, where the bus pulls in.
 */
(function () {
  'use strict';
  var U = RP.BusStops = {}, G = null, WORDS = [], LEN = 20;
  U.load = function () {
    return fetch('assets/streets/stops.json?v=1').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (d) {
      G = {}; WORDS = d.t; for (var i = 0; i < d.s.length; i += 5) { var x = d.s[i] / 20, z = d.s[i + 1] / 20, k = Math.floor(x / 256) + '_' + Math.floor(z / 256); (G[k] = G[k] || []).push({ x: x, z: z, yaw: d.s[i + 2] * Math.PI / 180, t: d.s[i + 3], pay: d.s[i + 4] }); }
    }).catch(function (e) { console.warn('Bus stops: none (' + e.message + ')'); });
  };
  function round(t, d) { var o = [], i = t.x0 / 256, j = t.z0 / 256; for (var a = -d; a <= d; a++) for (var b = -d; b <= d; b++) o = o.concat(G[(i + a) + '_' + (j + b)] || []); return o; }
  function walk(x, z) { var k = RP.City.kind(x, z); return k === 1 || k === 6 || k === 3 || k === 5 || k === 4; }
  // is there room at a place, among this tile's things and trees?
  U.free = function (t, S) {
    var A = S.l, N = RP.Pool.N, T = RP.Pool.sets['tree ' + t.k]; return function (x, z, r) { var i, w; for (i = 0; i < A.length; i += N) if (Math.abs(A[i] - x) < 3 && Math.abs(A[i + 2] - z) < 3 && !/^(grate|hatch|bag|pipe|vent)/.test(RP.Pool.models[A[i + 7]].name) && Math.hypot(A[i] - x, A[i + 2] - z) < r + (/^(shelter|newsstand|subway|vault|kiosk)/.test(RP.Pool.models[A[i + 7]].name) ? 2.2 : 0.35)) return false; if (T) for (i = 0; i < T.n; i++) { w = i * N; if (Math.hypot(T.a[w] - x, T.a[w + 2] - z) < r + 0.4) return false; } return true; };
  };
  U.walk = walk;
  RP.Props.more.push(function (t, S) {
    if (!G) return; var C = t.props[3], i;
    if (C && C.length) { var L = round(t, 1), out = []; for (i = 0; i < C.length; i += 6) { var gone = L.some(function (p) { var dx = C[i] - p.x, dz = C[i + 2] - p.z, s = Math.sin(p.yaw), c = Math.cos(p.yaw), f = dx * s + dz * c, r = -dx * c + dz * s; return f > -LEN && f < 3.4 && r < 0.6 && r > -3.4; }); if (!gone) for (var j = 0; j < 6; j++) out.push(C[i + j]); } if (out.length < C.length) t.props[3] = new Float32Array(out); }
    var free = U.free(t, S);
    t.stops = 0; (G[t.x0 / 256 + '_' + t.z0 / 256] || []).forEach(function (p) {
      var s = Math.sin(p.yaw), c = Math.cos(p.yaw);   // ahead (s, c), to the right (-c, s)
      function put(f, side, r) { for (var o = 0; o < 6; o += 0.4) { var x = p.x + s * f - c * (side + o), z = p.z + c * f + s * (side + o); if (walk(x, z) && walk(x + c * 0.4, z - s * 0.4)) return free(x, z, r) && RP.City.kind(x, z) !== 4 ? [x, z] : null; } return null; }
      for (var q = null, k = 0; k < 9 && !q; k++) q = put((k % 2 ? 1 : -1) * Math.ceil(k / 2) * 1.1, 0, 0.35); if (!q) return; t.stops++;
      S.add('busstop', q[0], RP.City.floor(q[0], q[1]), q[1], p.yaw, 1, 1, null, 0, RP.Props.word(WORDS[p.t]));
      if (p.pay) [-3.2, -4.3].forEach(function (f) { var a = put(f, 0.25, 0.4); if (a) S.add('busfare', a[0], RP.City.floor(a[0], a[1]), a[1], p.yaw + Math.PI, 1, 1); });
    });
  });
})();
