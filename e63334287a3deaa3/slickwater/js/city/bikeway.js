/*
 * The two-way bicycle path beside West Street from Chambers Street to Battery Place (RP.Bikeway), where the parks' own files stop: dark asphalt with white edges and
 * yellow dashes, a planted bed behind a low stone wall on either side of it, square marks over the side streets, and posts that keep cars out at every corner.
 *
 *   B   piece by piece from north to south, lines across it in decimetres: [z, x of the near bed's edge at the road, the path's east edge, its west edge, the far bed's west edge],
 *       last how far it goes on over the corner's sidewalk to the curb, uptown and downtown. Read off the City's map by tools/streets/bikeway.py
 *
 * Every piece is one of RP.Parks (parks.js), so its ground, plants and things come and go like a park's. Looked up in photographs (credits/streets.md).
 */
(function () {
  'use strict';
  var K = RP.Parks, W = RP.Bikeway = {}, B = [[[50880,1571,1537,1497,1466],[51280,1701,1662,1628,1597],[51360,1726,1690,1655,1625],[100,117]],
    [[51680,1831,1796,1756,1724],[52640,2140,2104,2070,2033],[52720,2163,2129,2095,2059],[100,95]],
    [[53040,2270,2220,2178,2178],[53120,2288,2242,2199,2199],[53240,2289,2247,2204,2204],[53320,2281,2250,2205,2205],[53400,2285,2256,2212,2212],[53480,2300,2276,2232,2232],[53800,2405,2378,2334,2334],[53840,2422,2391,2347,2347],[53880,2430,2405,2360,2360],[53920,2444,2414,2369,2369],[53960,2481,2431,2386,2386],[54000,2511,2456,2401,2401],[54040,2560,2510,2445,2445],[54080,2594,2544,2494,2494],[54120,2614,2559,2519,2519],[54160,2626,2576,2531,2531],[54280,2654,2613,2565,2565],[72,132]],
    [[54640,2741,2718,2666,2617],[54720,2764,2749,2695,2636],[54840,2799,2784,2731,2677],[54960,2834,2804,2754,2714],[55160,2893,2830,2779,2754],[117,0]],
    [[55360,2924,2879,2829,2803],[55520,2958,2933,2882,2855],[55760,3025,2999,2949,2930],[0,62]],
    [[56000,3145,3080,3024,3008],[56120,3182,3122,3069,3049],[56400,3235,3213,3162,3139],[56520,3274,3249,3199,3174],[56560,3291,3266,3211,3191],[56600,3309,3274,3224,3199],[56640,3356,3301,3241,3216],[56720,3386,3346,3291,3241],[56920,3454,3419,3366,3314],[57120,3523,3486,3433,3403],[22,165]],
    [[57640,3714,3655,3611,3579],[57800,3766,3675,3626,3576],[57920,3803,3698,3648,3588],[58000,3826,3718,3667,3608],[58280,3905,3794,3743,3733],[58440,3945,3845,3792,3772],[58520,3965,3875,3820,3795],[58560,3976,3896,3841,3806],[58600,3985,3915,3860,3830],[58640,3996,3941,3886,3866],[177,120]],
    [[58960,4080,4050,3995,3960],[59400,4223,4193,4137,4101],[59760,4320,4285,4235,4205],[60800,4568,4533,4479,4447],[60960,4604,4569,4514,4484],[75,62]],
    [[61240,4665,4630,4584,4514],[61400,4712,4666,4623,4553],[61640,4761,4713,4672,4604],[61960,4796,4756,4713,4676],[62240,4852,4816,4772,4742],[62480,4917,4879,4834,4793],[62520,4929,4890,4845,4801],[77,0]],
    [[62760,5011,4966,4920,4860],[63120,5091,5048,5004,4940],[63200,5108,5066,5022,4958],[63480,5169,5128,5084,5084],[63760,5232,5189,5146,5082],[64160,5321,5279,5234,5167],[64240,5340,5296,5251,5179],[0,130]]];
  W.B = B; var P = B.map(function (b) {   // lines in metres: [z, bed, east, west, bed], the ones on the corners with no beds
    var e = b[b.length - 1], q = b.slice(0, -1).map(function (l) { return l.map(function (v) { return v / 10; }); }), n = q.length;
    function on(a, b, d) { var u = (a[2] + a[3] - b[2] - b[3]) / 2, v = a[0] - b[0], l = Math.hypot(u, v) || 1, x = u / l * d; return [a[0] + v / l * d, a[2] + x, a[2] + x, a[3] + x, a[3] + x, true]; }
    return { q: q, up: e[0] ? on(q[0], q[1], e[0] / 10) : null, down: e[1] ? on(q[n - 1], q[n - 2], e[1] / 10) : null };
  });
  function strip(q, a, b) { var o = [], i; for (i = 0; i < q.length; i++) o.push(q[i][a], q[i][0]); for (i = q.length - 1; i >= 0; i--) o.push(q[i][b], q[i][0]); return o; }
  // a point s metres down the middle of a run of lines: [x, z, along x, along z, half its width]
  function walk(q) {
    var S = [0], i; for (i = 1; i < q.length; i++) S.push(S[i - 1] + Math.hypot((q[i][2] + q[i][3] - q[i - 1][2] - q[i - 1][3]) / 2, q[i][0] - q[i - 1][0]));
    var f = function (s) { for (var i = 0; i < q.length - 2 && S[i + 1] < s; i++); var a = q[i], b = q[i + 1], l = S[i + 1] - S[i] || 1, t = (s - S[i]) / l, ux = (b[2] + b[3] - a[2] - a[3]) / 2 / l, uz = (b[0] - a[0]) / l; return [(a[2] + a[3]) / 2 + ux * l * t, a[0] + uz * l * t, ux, uz, (a[2] - a[3] + (b[2] - b[3] - a[2] + a[3]) * t) / 2 * Math.abs(uz)]; }; f.L = S[S.length - 1]; return f;
  }
  P.forEach(function (p, i) {
    var q = (p.up ? [p.up] : []).concat(p.q, p.down ? [p.down] : []), at = p.at = walk(q), G = [], x0 = 1e9, x1 = -1e9, z0 = q[0][0], z1 = q[q.length - 1][0], next = P[i + 1], s, g = [], cut = [[2, 1], [3, 4]], b;
    q.forEach(function (l) { x0 = Math.min(x0, l[4]); x1 = Math.max(x1, l[1]); }); b = [Math.floor(x0) - 2, Math.floor(z0) - 2, Math.ceil(x1) + 2, Math.ceil(z1) + 2];
    function cm(o) { return o.map(function (v, i) { return Math.round((v - b[i & 1]) * 100); }); }
    function put(m, y, a, b, u, w) { G.push([m, y, [a[0] - a[3] * u, a[1] + a[2] * u, b[0] - b[3] * u, b[1] + b[2] * u, b[0] - b[3] * w, b[1] + b[2] * w, a[0] - a[3] * w, a[1] + a[2] * w], true]); }
    g.push(['bike', 0, cm(strip(q, 2, 3))]); cut.forEach(function (c) { var o = p.q.filter(function (l) { return Math.abs(l[c[0]] - l[c[1]]) > 0.7; }); if (o.length > 1) { g.push(['bed', 0, cm(strip(o, c[0], c[1]))]); G.push(['bed', 0.035, strip(o, c[0], c[1]), true]); } }); G.push(['bike', 0.035, strip(q, 2, 3), true]);   // (a hair higher than Battery Park City's own paving, which lies under all of it)
    for (s = 0.3; s < at.L - 0.3; s += 6) { var a = at(s), e = at(Math.min(at.L - 0.3, s + 6)); [-1, 1].forEach(function (k) { put('line', 0.06, a, e, k * (a[4] - 0.32), k * (a[4] - 0.2)); }); }
    for (s = 2; s < at.L - 3; s += 8.5) put('yline', 0.06, at(s), at(s + 2.8), -0.07, 0.07);
    // over the side street: two rows of white squares to the next piece
    if (next) { var u = at(at.L), v = [((next.up || next.q[0])[2] + (next.up || next.q[0])[3]) / 2, (next.up || next.q[0])[0]], L = Math.hypot(v[0] - u[0], v[1] - u[1]), d = [(v[0] - u[0]) / L, (v[1] - u[1]) / L], n = Math.floor((L - 1) / 1.5), A = function (s) { return [u[0] + d[0] * s, u[1] + d[1] * s, d[0], d[1]]; }; if (L < 45) for (s = 0; s < n; s++) { var o = (L - (n - 1) * 1.5 - 0.6) / 2 + s * 1.5; [-1, 1].forEach(function (k) { put('line', -0.143, A(o), A(o + 0.6), k * 2.0, k * 2.5); }); } }
    K.add('bikeway' + i, { box: b, J: { b: b, g: g, l: [], t: [], e: [], p: {}, s: [], n: [], r: [], bed: 'shrub' }, near: 150, ground: G, things: function (S) {
      // the walls: along the road, and between the path and the far bed
      [[1, 0.3], [3, -0.25]].forEach(function (c) { var l = p.q, i, r = 0; for (i = 0; i + 1 < l.length; i++) { var X = l[i][c[0]] - c[1], Z = l[i][0], dx = l[i + 1][c[0]] - c[1] - X, dz = l[i + 1][0] - Z, L = Math.hypot(dx, dz), other = c[0] === 1 ? 2 : 4, n = Math.max(1, Math.round(L / 4.8)); if (Math.abs(l[i][c[0]] - l[i][other]) < 1.2 || Math.abs(l[i + 1][c[0]] - l[i + 1][other]) < 1.2) continue; for (r = 0; r < n; r++) S.add('stonewall', X + dx * (r + 0.5) / n, 0.15, Z + dz * (r + 0.5) / n, Math.atan2(-dz, dx), L / n / 4.8, 1); } });
      // the posts: one in the middle and one on either side, two metres in from the curb
      [p.up && 1.6, p.down && at.L - 1.6].forEach(function (s) { if (!s) return; var a = at(s); [-1.5, 0, 1.5].forEach(function (o) { S.add('steelpost', a[0] - a[3] * o, 0.16, a[1] + a[2] * o, 0, 1, 1); }); });
    } });
  });
  // no tree and nothing of the street's stands on the path itself
  W.on = function (x, z, m) { if (x < 140 || x > 540 || z < 5070 || z > 6445) return false; for (var i = 0; i < P.length; i++) { var p = P[i], q = (p.up ? [p.up] : []).concat(p.q, p.down ? [p.down] : []); if (z < q[0][0] || z > q[q.length - 1][0]) continue; for (var j = 0; j < q.length - 1; j++) if (z <= q[j + 1][0]) { var a = q[j], b = q[j + 1], t = (z - a[0]) / (b[0] - a[0]); return x < a[2] + (b[2] - a[2]) * t + (m || 0) && x > a[3] + (b[3] - a[3]) * t - (m || 0); } } return false; };
  ['bpcn', 'bpcs', 'rector'].forEach(function (id) { var o = K.own[id] = K.own[id] || {}, had = o.noTree; o.noTree = function (x, z) { return W.on(x, z, 0.4) || !!(had && had(x, z)); }; });
  if (RP.Flora) { var had = RP.Flora.no; RP.Flora.no = function (x, z) { return W.on(x, z, 0.3) || !!(had && had(x, z)); }; }
})();
