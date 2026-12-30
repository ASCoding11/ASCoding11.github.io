/*
 * West Street and Twelfth Avenue, Route 9A along the Hudson from the Battery to 59th Street (RP.Highway): what makes it look like no other street of the island.
 * Its roadways are pale concrete in slabs, its planted strips stand behind low walls of rough stone, and its lamps, signals and bollards are iron of one dark green.
 *
 *   RP.Highway.at(z)         [south roadway's outer edge, its inner edge, north roadway's inner edge, its outer edge] as x, or null
 *   RP.Highway.on(x, z, m)   is this place on it, or within m metres of its curbs?
 *   RP.Highway.swap(m, x, z) the model that stands here instead of m (props.js asks for every lamp and signal)
 *   RP.Highway.signs        the green signs that stand over it
 *   RP.Highway.crossings()   its zebra crossings, [x, z, x, z, stop line before it?] in decimetres from curb to curb: paint.js paints these and none of the network's guesses
 *   RP.Highway.walk(x, z, m) is this on one of the walkways that lead through the planted middle strip at those crossings?
 *   RP.Highway.ready()       once the streets are in: hands the edges to the ground's shader (ground.js: rows 40 to 159 of its table), which lays the concrete
 *
 * The edges come from the street network itself, one line every 16 m from z -1200 on. Looked up in photographs taken from its footbridges in 2024 (credits/streets.md).
 */
(function () {
  'use strict';
  var H = RP.Highway = {}, Z0 = -1200, STEP = 16, N = 480, Q = null, SWAP = { sigpost0: 'sigpost0g', sigpost1: 'sigpost1g', shortpost: 'shortpostg', sighead: 'sigheadg' };
  function edges() {
    if (Q) return Q; var R = RP.Roads; if (!R || !R.E || !R.E.length) return null; Q = new Float32Array(N * 4).fill(NaN);
    R.E.forEach(function (e) {
      if (e.name !== 'West St' && e.name !== '12 Av' && e.name !== '11 Av' || !e.f.length === !e.r.length) return; var A = R.N[e.a], B = R.N[e.b], w = e.name === '11 Av'; if (Math.max(A.x, B.x) > (w ? -880 : 600) || Math.min(A.z, B.z) < Z0 || w && Math.min(A.z, B.z) < 1840) return;
      // which way it goes: downtown the outer curb is to the west, uptown to the east
      var dir = (B.z > A.z) === (e.f.length > 0) ? 1 : -1, lo = Math.ceil((Math.min(A.z, B.z) - Z0) / STEP), hi = Math.floor((Math.max(A.z, B.z) - Z0) / STEP), up = B.z > A.z, i, a, b, k, s, p, q;
      for (i = Math.max(0, lo); i <= hi && i < N; i++) {
        var z = Z0 + i * STEP; a = 0; b = e.L; for (k = 0; k < 14; k++) { s = (a + b) / 2; p = R.at(e, s, 0, {}); if ((p.z < z) === up) a = s; else b = s; } p = R.at(e, s, 0, {}); var c = Math.abs(Math.cos(p.yaw)) || 1, west = p.x - (up ? e.wr : e.wl) / c, east = p.x + (up ? e.wl : e.wr) / c; q = i * 4 + (dir > 0 ? 0 : 2);
        if (!(Q[q] <= west)) Q[q] = west; if (!(Q[q + 1] >= east)) Q[q + 1] = east;
      }
    });
    // a station where one of the two is missing (a junction, a ramp) takes it from its neighbours, up to 100 m away
    for (var o = 0; o < 4; o++) for (var i = 0; i < N; i++) if (Q[i * 4 + o] !== Q[i * 4 + o]) { var a = i - 1, b = i; while (b < N && Q[b * 4 + o] !== Q[b * 4 + o]) b++; if (a < 0 || b >= N || b - a > 7) { i = b; continue; } for (; i < b; i++) Q[i * 4 + o] = Q[a * 4 + o] + (Q[b * 4 + o] - Q[a * 4 + o]) * (i - a) / (b - a); }
    return Q;
  }
  H.at = function (z) {
    var q = edges(), t = (z - Z0) / STEP, i = Math.floor(t), o = [], k; if (!q || i < 0 || i >= N - 1) return null; t -= i; for (k = 0; k < 4; k++) { o[k] = q[i * 4 + k] * (1 - t) + q[i * 4 + 4 + k] * t; if (o[k] !== o[k]) return null; } return o;
  };
  H.on = function (x, z, m) { if (x > 640 || x < -1440 || z > 6480 || z < Z0) return false; var e = H.at(z); return !!e && x > e[0] - (m || 0) && x < e[3] + (m || 0); };
  H.swap = function (m, x, z) { var s = SWAP[m]; return s && H.on(x, z, 9) ? s : m; };
  // a lamp of the City's list that stands on it: in the middle one with a bell over each roadway, at the sides one over the road and a small one over the path. True when it was put
  H.lamp = function (x, z, y, warm, t, add) {
    var e = H.at(z); if (!e || !H.on(x, z, 9)) return false; var a = H.at(z + 8) || e, b = H.at(z - 8) || e, k = (a[0] - b[0]) / 16, mid = x > e[1] - 1.5 && x < e[2] + 1.5, c = 1 / Math.hypot(1, k), yaw = Math.atan2(c, -k * c); if (x > (e[1] + e[2]) / 2) yaw += Math.PI;   // (its arm over the road: east from the west side, west from the east side)
    var s = Math.sin(yaw) * 2.3, u = Math.cos(yaw) * 2.3; add(mid ? 'scroll0' : 'scroll1', x, y, z, yaw); t.stLamps.push(x + s, y + 7.1, z + u, warm); if (mid) t.stLamps.push(x - s, y + 7.1, z - u, warm); return true;
  };
  // every crossing there is from the Battery to 59th Street, read off the State of New Jersey's aerial pictures of 2023: z in the middle strip; 1 only over the road downtown, 2 only over the one uptown;
  // a third number: how deep, in decimetres, and it runs due east (Fulton Street, at the memorial's corner: the State of New York's pictures of 2024, a tower leans over it on the others)
  var CROSS = [-812, -712, -553, -394.5, -234, -77, 88, 142, 222, 254, 408, 494, 892, 1209, 1267, 1293, 1528.5, 1697, 1987, 2158, 2229, 2352, 2386, 2474, 2552, 2882, 2965, 2980, 3189, 3206, 3336, 3350, 3473, 3501, 3595, 3613, 3762, 3823, 3940,
    4237, 4312, 4331, 4468, 4518, 4539, [4709, 1], 4731, 4865, 4886, 5084, 5142, 5163, 5270, 5292, 5435, 5458, [5524.3, 0, 85], 5720, 5753, 5862, 5883, 6098], ODD = [[-1147, 1826, -1133.5, 1824.5, 1], [-1118, 1819.5, -1131, 1822, 1]], CR = null, WALKS = [];
  H.LAST = 6250;   // (beyond it, before the park, the network's own crossings stay)
  H.crossings = function () {
    if (CR || !edges()) return CR || []; CR = []; var L = [];
    CROSS.forEach(function (c) {
      var z = c[0] || c, only = c[1] || 0, e = H.at(z), a = H.at(z + 10), b = H.at(z - 10); if (!e || !a || !b) return; var sl = (a[1] + a[2] - b[1] - b[2]) / 40, xm = (e[1] + e[2]) / 2;
      function P(o) { if (c[2]) return [e[o], z]; var Z = z, x, i, q; for (i = 0; i < 6; i++) { q = H.at(Z) || e; x = q[o]; Z = z - sl * (x - xm); } return [x, Z]; }   // (straight across: at a right angle to the road)
      L.push({ z: z, only: only, w: c[2], p: [0, 1, 2, 3].map(P), sl: sl });
    });
    L.forEach(function (c, i) {
      var p = c.p; function put(a, b, stop) { CR.push([Math.round(a[0] * 10), Math.round(a[1] * 10), Math.round(b[0] * 10), Math.round(b[1] * 10), stop ? 1 : 0].concat(c.w ? [c.w] : [])); }
      if (c.only !== 2) put(p[0], p[1], !L.some(function (o) { return o.only !== 2 && o.z < c.z && o.z > c.z - 34; })); if (c.only !== 1) put(p[3], p[2], !L.some(function (o) { return o.only !== 1 && o.z > c.z && o.z < c.z + 34; }));   // (who drives stops before the first of a pair)
      if (!c.only) (c.w ? [-1.88, 1.88] : [0]).forEach(function (d) { WALKS.push([p[1][0], p[1][1] + d, p[2][0], p[2][1] + d, d]); });   // (the last: one half of a wide one, no bollards where the two meet)
    });
    ODD.forEach(function (q) { CR.push(q.map(function (v, i) { return i < 4 ? Math.round(v * 10) : v; })); }); return CR;
  };
  H.walk = function (x, z, m) { if (!H.on(x, z, 0)) return false; H.crossings(); for (var i = 0; i < WALKS.length; i++) { var w = WALKS[i]; if (Math.abs(w[1] - z) > 14) continue; var dx = w[2] - w[0], dz = w[3] - w[1], l = Math.hypot(dx, dz), t = ((x - w[0]) * dx + (z - w[1]) * dz) / l; if (t > -0.6 && t < l + 0.6 && Math.abs((z - w[1]) * dx - (x - w[0]) * dz) / l < 1.8 + (m || 0)) return true; } return false; };
  // is a crossing or a stop line painted from (x, z) to (X, Z) one over this road?
  H.over = function (x, z, X, Z) { var a = (x + X) / 2, b = (z + Z) / 2; if (b > H.LAST || !H.on(a, b, -1)) return 0; var e = H.at(b), f = H.at(b + 6) || e, sl = (f[0] - e[0]) / 6, l = Math.hypot(X - x, Z - z) || 1; return Math.abs((X - x) * sl + Z - z) / l / Math.hypot(1, sl) < 0.75 ? (a < (e[1] + e[2]) / 2 ? 1 : 2) : 0; };
  // the crossing of 51st Street: a net of white lines, nobody waits on it [x, z, x, z] in metres
  H.net = function () {
    var o = [], a = -1322, b = -1292.5, c = -493.5, d = -471.5, k, D = 4.2; [1, -1].forEach(function (s) { for (k = -8; k < 14; k++) { var x0 = a + k * D, q = []; [[c, 0], [d, 1]].forEach(function (r) { q.push([x0 + (r[1] ? s : 0) * (d - c) + (s < 0 ? (d - c) : 0), r[0]]); }); var p = q[0], r = q[1], t0 = 0, t1 = 1, dx = r[0] - p[0]; [[a, 1], [b, -1]].forEach(function (w) { var t = (w[0] - p[0]) / dx, inn = (dx > 0) === (w[1] > 0); if (inn) t0 = Math.max(t0, t); else t1 = Math.min(t1, t); }); if (t1 - t0 > 0.08) o.push([p[0] + dx * t0, c + (d - c) * t0, p[0] + dx * t1, c + (d - c) * t1]); } }); return o;
  };
  // where one length of wall ends and the next begins, 4.8 m along the road, the same whatever tile comes in first
  var CUT = null; function cuts() { if (CUT) return CUT; CUT = [Z0 + 40]; for (var z = CUT[0], a, b, k; z < 6440;) { a = H.at(z); b = H.at(z + 8); k = a && b ? (b[0] - a[0]) / 8 : 0; z += 4.8 / Math.hypot(1, k); CUT.push(z); } return CUT; }
  // the low stone walls: wherever a roadway's curb has a planted strip right behind it
  RP.Props.more.push(function (t, S) {
    if (t.x0 > 640 || t.x0 + 256 < -1440 || t.z0 > 6440 || t.z0 + 256 < Z0 + 40 || !edges()) return; var C = RP.City, c = cuts(), i, o, d, n = 0;
    for (i = 1; i < c.length; i++) {
      var z = (c[i - 1] + c[i]) / 2; if (z < t.z0 - 6 || z > t.z0 + 262) continue; var e = H.at(z), a = H.at(c[i - 1]), b = H.at(c[i]); if (!e || !a || !b) continue;
      for (o = 0; o < 4; o++) {
        var sl = (b[o] - a[o]) / (c[i] - c[i - 1]), l = Math.hypot(1, sl), out = o === 0 || o === 2 ? -1 : 1, nx = out / l, nz = -out * sl / l, x0 = e[o], k, hit = -1, was = false;   // (out: away from its road. o 0: the west side, 1 and 2: the middle strip, 3: the east side)
        for (d = -3; d < 3.6; d += 0.2) { k = C.kind(x0 + nx * d, z + nz * d); if (k === 0) { was = true; hit = -1; } else if (k === 4 && was) { hit = d; break; } else if (k !== 2 && k !== 1 && k !== 8) was = false; } if (hit < 0 && !(hit > -3 && k === 4 && was)) continue;
        d = hit + 0.12; var x = x0 + nx * d, zz = z + nz * d, tx = sl / l, tz = 1 / l; if (x < t.x0 || x >= t.x0 + 256 || zz < t.z0 || zz >= t.z0 + 256) continue; if (H.walk(x + tx * 1.9, zz + tz * 1.9, 0.1) || H.walk(x - tx * 1.9, zz - tz * 1.9, 0.1) || H.walk(x, zz, 0.1)) continue;
        if ([-2.2, -1.1, 1.1, 2.2].some(function (q) { var g = C.kind(x + tx * q + nx * 0.35, zz + tz * q + nz * 0.35); return g !== 4 && g !== 255; })) continue;
        S.add('stonewall', x, 0.15, zz, Math.atan2(-tz, tx), 1, 1); n++;
      }
    }
    t.stones = n;   // (how many lengths of low wall; t.walls is the tile's own house walls)
    // the walkways through the middle strip: slabs of pale concrete from curb to curb, an iron bollard at each of their corners
    H.crossings(); WALKS.forEach(function (w) {
      if (w[1] < t.z0 - 12 || w[1] > t.z0 + 268) return; var dx = w[2] - w[0], dz = w[3] - w[1], l = Math.hypot(dx, dz), ux = dx / l, uz = dz / l, a = 0, b = l, s, yaw = Math.atan2(-uz, ux); if (l < 1.5 || l > 26) return; function k(s, o) { return C.kind(w[0] + ux * s - uz * (o || 0), w[1] + uz * s + ux * (o || 0)); }
      for (a = -0.5; a < l && !firm(k(a)); a += 0.1); for (b = l + 0.5; b > a && !firm(k(b)); b -= 0.1); if (b - a < 1) return; var m = Math.max(1, Math.round((b - a) / 1.25)), h = (b - a) / m;
      for (s = 0; s < m; s++) { var S1 = a + h * (s + 0.5), X = w[0] + ux * S1, Z = w[1] + uz * S1; if (X < t.x0 || X >= t.x0 + 256 || Z < t.z0 || Z >= t.z0 + 256 || !firm(k(S1, 1)) && !firm(k(S1, -1))) continue; S.add('walkslab', X, 0.15, Z, yaw, h / 1.25, 1); }
      [a + 0.45, b - 0.45].forEach(function (q) { [-1.85, 1.85].forEach(function (o) { var X = w[0] + ux * q - uz * o, Z = w[1] + uz * q + ux * o; if (w[4] * o < 0 || b - a < 1.8 && q !== a + 0.45 || !firm(k(q, o)) || X < t.x0 || X >= t.x0 + 256 || Z < t.z0 || Z >= t.z0 + 256) return; S.add('ballpost', X, 0.15, Z, 0, 1, 1); }); });
    });
    // where the middle strip ends at a crossing: iron bollards round its nose
    function mid(z) { var e = H.at(z); if (!e || e[2] - e[1] < 1.2 || e[2] - e[1] > 26) return -1; return C.kind((e[1] + e[2]) / 2, z); }
    function firm(k) { return k === 1 || k === 4 || k === 5 || k === 6 || k === 8; }
    for (i = 0; i < 256; i++) for (o = -1; o < 2; o += 2) {
      z = t.z0 + i + 0.5; if (!firm(mid(z)) || !firm(mid(z - o * 4)) || [1, 3, 5, 7].some(function (q) { return mid(z + o * q) !== 0; })) continue; e = H.at(z); x = (e[1] + e[2]) / 2; if (x < t.x0 || x >= t.x0 + 256 || C.flat(x, z)) continue;
      // walked inwards from the tip: how wide it is there, a post at each edge once it is wide enough, some 1.5 m from the last one
      var lx = null, lz = null; for (var q = 0.7, first = true; q < 6; q += 0.3) {
        var Z = z - o * q, w = [0, 0]; [-1, 1].forEach(function (s, u) { while (w[u] < 9 && firm(C.kind(x + s * (w[u] + 0.2), Z))) w[u] += 0.2; }); if (first) { S.add('ballpost', x + (w[1] - w[0]) / 2, 0.15, Z, 0, 1, 1); first = false; lx = [x, x]; lz = [Z, Z]; continue; }
        if (q > 4.2 && C.kind(x, Z) === 4) break; [-1, 1].forEach(function (s, u) { var X = x + s * (w[u] - 0.45); if (w[u] < 0.9 || Math.hypot(X - lx[u], Z - lz[u]) < 1.45) return; lx[u] = X; lz[u] = Z; S.add('ballpost', X, 0.15, Z, 0, 1, 1); });
      }
    }
  });
  // ------------------------------------------------------------------ the big green signs over the road, on trusses of dark steel (wording and make from photographs of them)
  // z, way: 1 for who drives downtown, -1 uptown; span: a truss across the whole road to this x on the far side, else an arm from a post at the right (left: from the middle strip); boards from left to right: [width, height, exit number, lines, the white board under it]
  var SIGNS = [
    { z: 5893, way: 1, span: 430.2, b: [[4.6, 2.2, 'EXIT 1', 'FDR Drive|NORTH|v v', 'PASSENGER CARS ONLY'], [3.9, 2.4, '', '@9A SOUTH|Battery Pk|v', 'ALL TRUCKS AND BUSES']] },
    { z: 4296, way: -1, b: [[4.4, 2.1, 'EXIT 3', '#78 TO WEST|Holland Tunnel|>', '']] },
    { z: 1398, way: -1, b: [[4.9, 2.6, '', '#495 Lincoln Tun|W 40 St   W 30 St|1/2 MILE   RIGHT LANE', 'TRUCK - BUS ROUTE']] },
    { z: 142, way: 1, left: true, b: [[4.6, 2.3, '', 'W 42 St|#495 Lincoln Tun|<   <', 'TRUCK - BUS ROUTE']] },
    { z: -505, way: -1, b: [[3.7, 2.1, 'EXIT 7', 'W 56 St|W 57 St|1/4 MILE', '']] },
    { z: -845, way: -1, b: [[4.4, 2.3, 'EXIT 8', 'W 59 St|Ship Terminal|^', 'ALL TRUCKS AND BUSES']] },
    // and those over the Holland Tunnel's roads: from one post to the other, left to right as they are read. A board's last part: where it begins, its foot; how it is made
    { at: [391, 4352.2, 375.2, 4357.2], pole: true, b: [[3.3, 2, 'EXIT 3', 'Brooklyn|THIRD RIGHT', '', { at: 1.3, right: true }], [3.4, 2.1, 'EXIT 2', 'Uptown|Hudson St|SECOND RIGHT', '', { at: 5.8, right: true }], [3.4, 2.1, 'EXIT 1', '@9A|West St /', '', { at: 10.4, right: true }]] },
    { at: [317.4, 4264.6, 311.4, 4291.2], b: [[4.6, 1.35, '', 'RT 9A - WEST STREET|NEXT RIGHT', '', { at: 19.6, y: 6.1, lamps: '#ff5a2c' }]] },
    { at: [199.3, 4119.4, 215.2, 4114.7], b: [[8.8, 2.3, '', 'HOLLAND TUNNEL|STAY IN LANE', "CLEARANCE 12'-6\"", { at: 3.9, y: 5.6, lamps: '#ffb12c', name: true }]] }];
  var CW = 1536, CH = 1400, made = [], mat = null, lit = -1;
  function draw(c, b, X, Y, W, HH) {
    var how = b[5] || {}, k = W / b[0], ex = b[2] ? 0.6 * k : 0, wh = b[4] ? 0.55 * k : 0, h = HH - ex - wh, L = b[3].split('|'), i; c.textBaseline = 'middle'; c.lineJoin = 'round';
    function rr(x, y, w, h, r, f, s) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); c.fillStyle = f; c.fill(); if (s) { c.strokeStyle = s; c.lineWidth = k * 0.045; c.stroke(); } }
    function say(t, x, y, z, f, m) { c.font = '600 ' + Math.round(z) + 'px Arial, Helvetica, sans-serif'; c.textAlign = 'center'; c.fillStyle = f; c.fillText(t, x, y, m); }
    function arrow(x, y, z, a) { c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = '#eef2ee'; c.beginPath(); c.moveTo(0, z); c.lineTo(-z * 0.85, z * 0.05); c.lineTo(-z * 0.25, z * 0.3); c.lineTo(-z * 0.25, -z); c.lineTo(z * 0.25, -z); c.lineTo(z * 0.25, z * 0.3); c.lineTo(z * 0.85, z * 0.05); c.closePath(); c.fill(); c.restore(); }
    c.fillStyle = '#5b6562'; c.fillRect(X, Y, W, HH); if (ex) c.clearRect(X - 1, Y - 1, W + 2, ex + 1); var G = '#0a6340', w1 = '#eef2ee'; if (ex) { rr(X + 3 + (how.right ? W * 0.56 : 0), Y + 2, W * 0.42, ex + 8, 6, G, w1); say(b[2], X + W * (how.right ? 0.77 : 0.21) + 3, Y + ex * 0.55, ex * 0.62, w1); }
    if (how.lamps) { c.fillStyle = '#0b0c0d'; c.fillRect(X, Y, W, h); } else rr(X + 3, Y + ex + 3, W - 6, h - 6, k * 0.12, G, w1); if (wh) { c.fillStyle = '#d9dcd8'; c.fillRect(X + 1, Y + HH - wh, W - 2, wh); say(b[4], X + W / 2, Y + HH - wh * 0.47, wh * 0.6, '#1b1e1f', W - 14); }
    L.forEach(function (t, i) {
      var y = Y + ex + h * (i + 0.62) / (L.length + 0.24), z = h / L.length * (i === L.length - 1 || /^[A-Z]+$/.test(t) ? 0.46 : 0.64), cx = X + W / 2;
      if (how.lamps) { var lamp = !how.name || i, size = Math.round(h / L.length * (lamp ? 0.62 : 0.58)); c.font = (lamp ? '700 ' : '600 ') + size + 'px ' + (lamp ? '"Courier New", monospace' : 'Arial, Helvetica, sans-serif'); c.textAlign = 'center'; c.fillStyle = lamp ? how.lamps : w1; c.fillText(t, cx, y, W - 20); return; }
      if (t === '@9A') { var q = z * 0.62; rr(cx - q, y - q, q * 2, q * 2, q * 0.45, '#f2f3ef', '#1b1e1f'); say('9A', cx, y, q * 1.15, '#1b1e1f'); return; }
      if (/ \/$/.test(t)) { say(t.slice(0, -2), X + W * 0.4, y, z * 1.25, w1, W * 0.62); arrow(X + W * 0.84, y, z * 0.6, -Math.PI * 0.75); return; }
      if (/^[v<>^ ]+$/.test(t)) { var A = t.split(/ +/); A.forEach(function (a, n) { arrow(cx + (A.length > 1 ? (n - 0.5) * W * 0.62 : 0), y, z * 0.62, { v: 0, '^': Math.PI, '<': Math.PI / 2, '>': -Math.PI / 2 }[a]); }); return; }
      var m = /^([@#])(\S+) (.*)$/.exec(t); if (m) { var r = h / L.length * 0.46, sx = X + W * (m[3].length > 9 ? 0.17 : 0.25); if (m[1] === '@') rr(sx - r, y - r, r * 2, r * 2, r * 0.45, '#f2f3ef', '#1b1e1f'); else { rr(sx - r, y - r, r * 2, r * 2, r * 0.7, '#1f3f86', w1); c.fillStyle = '#b3272d'; c.fillRect(sx - r * 0.8, y - r * 0.82, r * 1.6, r * 0.42); } say(m[2], sx, y + (m[1] === '#' ? r * 0.25 : 0), r * (m[2].length > 2 ? 0.95 : 1.15), m[1] === '@' ? '#1b1e1f' : '#fff'); say(m[3], (sx + r + X + W) / 2, y, z * (m[3].toUpperCase() === m[3] ? 0.75 : 0.95), w1, X + W - sx - r - 16); return; }
      if (/   /.test(t)) { t.split('   ').forEach(function (q, n) { say(q, X + W * (0.26 + n * 0.48), y, z, w1, W * 0.44); }); return; } say(t, cx, y, z, w1, W - 24);
    });
  }
  function signs() {
    var T = THREE, cv = document.createElement('canvas'), c, tex, X = 0, Y = 0, n = 0; cv.width = CW; cv.height = CH; c = cv.getContext('2d'); c.fillStyle = '#15211d'; c.fillRect(0, 0, CW, CH);
    mat = new T.MeshLambertMaterial({ emissive: 0xffffff, emissiveIntensity: 0, alphaTest: 0.5 });
    SIGNS.forEach(function (s) {
      var e = H.at(s.z), f = H.at(s.z + 6), g = H.at(s.z - 6), F = s.at; if (F) e = f = g = [0, 0, 0, 0]; if (!e || !f || !g) return; var sl = (f[0] - g[0]) / 12, l = Math.hypot(1, sl), o = s.way > 0 ? [e[0], e[1]] : [e[3], e[2]], P = [], N = [], U = [], I = [], wide = Math.abs(o[1] - o[0]) / l;
      // its own axes: a across the road from the post, up, b towards whoever reads it
      var turn = s.left ? 1 : 0, dir = (s.way > 0 ? 1 : -1) * (turn ? -1 : 1), ax = dir / l, az = -dir * sl / l, bx = -s.way * sl / l, bz = -s.way / l, px = o[turn] - ax * 0.95, pz = s.z - az * 0.95;
      if (F) { l = Math.hypot(F[2] - F[0], F[3] - F[1]); ax = (F[2] - F[0]) / l; az = (F[3] - F[1]) / l; bx = -az; bz = ax; px = F[0]; pz = F[1]; }
      function V(a, y, b, nx, ny, nb, u, v) { P.push(px + ax * a + bx * b, y, pz + az * a + bz * b); N.push(ax * nx + bx * nb, ny, az * nx + bz * nb); U.push(u, v); }
      var right = ax * bz - az * bx > 0;   // (does a run to the right of who reads it?)
      function quad(a, b, c, d, n, uv) { var k = P.length / 3; [a, b, c, d].forEach(function (q, i) { V(q[0], q[1], q[2], n[0], n[1], n[2], uv ? uv[i][0] : F ? 1 - 13 / CW : 1 - 3 / CW, uv ? uv[i][1] : 0.0015); }); var o = k * 3, e = [P[o + 3] - P[o], P[o + 4] - P[o + 1], P[o + 5] - P[o + 2]], h = [P[o + 6] - P[o], P[o + 7] - P[o + 1], P[o + 8] - P[o + 2]], out = (e[1] * h[2] - e[2] * h[1]) * N[o] + (e[2] * h[0] - e[0] * h[2]) * N[o + 1] + (e[0] * h[1] - e[1] * h[0]) * N[o + 2]; if (out > 0) I.push(k, k + 1, k + 2, k, k + 2, k + 3); else I.push(k, k + 2, k + 1, k, k + 3, k + 2); }
      function bar(p, q, r) { var d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], L = Math.hypot(d[0], d[1], d[2]), u, v, i; d = d.map(function (x) { return x / L; }); u = Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [d[2], 0, -d[0]]; L = Math.hypot(u[0], u[1], u[2]) || 1; u = u.map(function (x) { return x / L; }); v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
        for (i = 0; i < 4; i++) { var m = i < 2 ? 1 : -1, A = i % 2 ? v : u, B = i % 2 ? u : v, S = i % 2 ? -1 : 1, w = function (P, t) { return [0, 1, 2].map(function (j) { return P[j] + r * (A[j] * m + B[j] * m * t * S); }); }; quad(w(p, 1), w(p, -1), w(q, -1), w(q, 1), A.map(function (x) { return x * m; })); } }
      function deck(a0, a1, y0, y1, step) { var a, up = false; bar([a0, y0, 0], [a1, y0, 0], 0.075); bar([a0, y1, 0], [a1, y1, 0], 0.075); for (a = a0; a < a1 - 0.2; a += step) { var b = Math.min(a1, a + step); bar([a, up ? y1 : y0, 0], [b, up ? y0 : y1, 0], 0.04); bar([b, y0, 0], [b, y1, 0], 0.045); up = !up; } }
      var total = s.b.reduce(function (t, b) { return t + b[0] + 0.45; }, -0.45), far = F ? l : s.span ? Math.abs(s.span - o[0]) / l + 0.95 : total + 2.4, y0 = 6.0, y1 = 7.5, at = s.span ? far - total - 2.2 : far - total - 0.1, feet = F ? [[0, 0], [far, 0]] : s.span ? [[0, -0.7], [0, 0.7], [far, -0.7], [far, 0.7]] : [[0, 0]];
      if (s.pole) { bar([0, 6.9, 0], [far, 6.9, 0], 0.13); [0, far].forEach(function (a) { bar([a, 0.1, 0], [a, 7.9, 0], 0.17); bar([a, 0.1, 0], [a, 0.5, 0], 0.3); }); }
      else if (F) { [6, 7.75].forEach(function (y) { bar([-0.2, y, 0], [far + 0.2, y, 0], 0.14); }); [0, far].forEach(function (a) { bar([a, 0.1, 0], [a, 7.95, 0], 0.2); bar([a, 0.1, 0], [a, 0.6, 0], 0.34); }); for (var v = 2.2; v < far - 1; v += 2.2) bar([v, 6, 0], [v, 7.75, 0], 0.07); }
      else if (s.span) { P.length = 0; [-0.7, 0.7].forEach(function (b) { var k = P.length; deck(0, far, y0, y1, 1.6); for (var i = k + 0; i < P.length; i += 3) { P[i] += bx * b; P[i + 2] += bz * b; } }); [0, far].forEach(function (a) { bar([a, 0.1, -0.7], [a, y1 + 0.1, -0.7], 0.14); bar([a, 0.1, 0.7], [a, y1 + 0.1, 0.7], 0.14); [0.4, 2.3, 4.2].forEach(function (y, i) { bar([a, y, i % 2 ? 0.7 : -0.7], [a, y + 1.9, i % 2 ? -0.7 : 0.7], 0.05); }); }); }
      else { deck(0, far, y0, y1, 1.45); bar([0, 0.1, 0], [0, y1 + 0.35, 0], 0.2); bar([0, 0.1, 0], [0, 0.55, 0], 0.32); }
      // the boards, in the order whoever comes reads them
      (right ? s.b : s.b.slice().reverse()).forEach(function (b) {
        var h = b[1] + (b[2] ? 0.6 : 0) + (b[4] ? 0.55 : 0), W = 500, HH = Math.min(330, Math.round(W * h / b[0])); if (X + W > CW) { X = 0; Y += 335; } draw(c, b, X, Y, W, HH);
        var u0 = X / CW, u1 = (X + W) / CW, v1 = 1 - Y / CH, v0 = 1 - (Y + HH) / CH, r = !right, z = s.span ? 0.95 : 0.22, how = b[5] || {}, bot = how.y || 6.75 - b[1] / 2 - (b[4] ? 0.55 : 0), A = how.at || at, B = A + b[0], q = [[A, bot, z], [B, bot, z], [B, bot + h, z], [A, bot + h, z]], uv = r ? [[u1, v0], [u0, v0], [u0, v1], [u1, v1]] : [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]; X += W + 6;
        quad(q[0], q[1], q[2], q[3], [0, 0, 1], uv); q = q.map(function (t, i) { return [t[0], t[1] - (i > 1 && b[2] ? 0.62 : 0), z - 0.06]; }); quad(q[1], q[0], q[3], q[2], [0, 0, -1]); [0.2, 0.5, 0.8].forEach(function (t) { bar([A + b[0] * t, bot + 0.1, z - 0.1], [A + b[0] * t, bot + h - 0.1, z - 0.1], 0.035); }); at = B + 0.45;
      });
      var G = new T.BufferGeometry(), m; G.setAttribute('position', new T.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); G.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); G.setIndex(I); G.computeBoundingSphere();
      m = new T.Mesh(G, mat); m.name = 'sign ' + s.z; m.castShadow = true; m.receiveShadow = false; m.matrixAutoUpdate = false; RP.R.scene.add(m); made.push({ m: m, x: px, z: pz }); n++;
      feet.forEach(function (q) { RP.W.addBox({ x: px + ax * q[0] + bx * q[1], z: pz + az * q[0] + bz * q[1], y0: 0, y1: 7.6, hx: 0.17, hz: 0.17, yaw: 0, mat: 'metal', kind: 'street' }); });
    });
    c.fillStyle = '#46524e'; c.fillRect(CW - 6, CH - 6, 6, 6); c.fillStyle = '#85877e'; c.fillRect(CW - 18, CH - 6, 10, 6); tex = new T.Texture(cv); tex.encoding = T.sRGBEncoding; tex.anisotropy = RP.R.aniso || 4; tex.needsUpdate = true; mat.map = mat.emissiveMap = tex; mat.needsUpdate = true; if (RP.Squeeze) RP.Squeeze.settle(tex, 'a');
  }
  H.signs = made; H.SIGNS = SIGNS;
  RP.sys.add('highway', { order: 44, frame: function () {   // (seen from 420 m; at night the lamps under them light the boards)
    if (!made.length) return; var c = RP.R.camera.position; made.forEach(function (q) { q.m.visible = Math.abs(q.x - c.x) + Math.abs(q.z - c.z) < 600; }); if (RP.night !== lit) { lit = RP.night || 0; mat.emissiveIntensity = 0.13 * lit; }
  } });
  if (RP.Flora) { var had = RP.Flora.no; RP.Flora.no = function (x, z) { return H.walk(x, z, 0.5) || !!(had && had(x, z)); }; }
  H.ready = function () {
    var q = edges(), g = RP.Ground && RP.Ground.table, i; if (!q || !g) return; var d = g.value.image.data, o = 40 * 16; for (i = 0; i < N * 4; i++) d[o + i] = q[i] === q[i] ? q[i] : 1e6; g.value.needsUpdate = true; if (!made.length) signs();
  };
})();
