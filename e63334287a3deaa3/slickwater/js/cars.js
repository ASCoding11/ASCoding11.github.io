/*
 * The cars you see (RP.Cars): every car, wheel and pane in the city in two batched draws, plus one for their shadows. The shapes are made
 * offline (tools/cars/) and loaded from assets/cars/: fleet.json says what each kind is, <kind>.bin holds four levels of detail.
 * vehicles.js says how they drive, parked.js puts the 90,000 parked ones there.
 *
 *   RP.Cars.kinds            { saloon: { name, W, H, L, wb, R, wheelAt, seat, ... }, ... }
 *   h = RP.Cars.add(kind, '#223344', num)  a car to show; num (0 to 65535) makes its number plate. It is drawn once it has a place; null when the pool is full
 *   RP.Cars.put(h, x, y, z, yaw, pitch, roll)          (radians)
 *   RP.Cars.wheels(h, steer, turn, lift)  how far the front wheels steer, how far all have turned, and lift[i] of each (metres)
 *   RP.Cars.riders(h, n)       the people in a bus: which of its busloads (0 .. RP.Cars.loads(kind) - 1), or nobody (-1)
 *   RP.Cars.person(h, n)       somebody at the wheel (one of six, 0 to 5), or nobody (-1)
 *   RP.Cars.lod(h, level)    0 all there (within 4 m, 8 on High), 1, 2, 3 far away, 3.25 its bare shell, 3.5 a plainer one, 4 not drawn. RP.Cars.lodAt(distance, h.lvl) says which
 *   RP.Cars.lamps(h, { head, tail, brake, reverse, left, right, inside, sign, red, blue })     each 0 to 1; only what changes
 *   RP.Cars.color(h, hex) · RP.Cars.dirt(h, 0 to 1) · RP.Cars.dent(h, x, y, z, depth, dir) (in the car's own metres; dir 0 pushed back from the
 *   nose, 1 from the tail, 2 from its left, 3 from its right, 4 from above) · RP.Cars.broken(h, bits) (1 << part) · RP.Cars.mend(h)
 *   RP.Cars.free(h)
 *
 * Every corner of a shape carries: its material (a row of fleet.json's table: colour, roughness, metal, lacquer, lamp group), how near the
 * next panel gap is (drawn in the shader, so it stays thin and never flickers), how much sky it sees, and which breakable part it belongs to
 * (1 windscreen, 2 back window, 3 and 4 left and right windows, 5 and 6 headlamps, 7 and 8 tail lamps). Each car has a row of RGBA floats
 * (tCar): paint and dirt, ten lamps, broken parts, eight dents.
 */
(function () {
  'use strict';
  var T = THREE, M = RP.M, C = RP.Cars = { kinds: {}, ready: false, count: 0 }, DIR = 'assets/cars/', SC = 32767 / 4096;
  var ROW = 12, MAX = { low: 700, medium: 1700, high: 2900 };
  // what people here drive: mostly white, black and grey. A kind with a colour of its own (a cab) keeps it
  var USUAL = '#e4e5e4 #e4e5e4 #dcdcd8 #e4e5e4 #0e0f11 #0e0f11 #15171a #0e0f11 #55595d #6b6f72 #3e4246 #7c8084 #9fa3a6 #b3b6b8 #8d9194 #1d2f4d #27405f #3a5a78 #6b1417 #8d1b1c #2c3a32 #6d6353 #46525a #3b2a24'.split(' ');
  C.colour = function (kind, r) { var K = C.kinds[kind]; if (K.color && !K.any) return K.color; return USUAL[Math.floor(r * USUAL.length) % USUAL.length]; };
  // how far each level of detail is used, in metres (0, 1, 2, 3). Level 3 (260 triangles) is a wedge that shows on anything wider than some 60 pixels: on
  // Medium it isn't used at all, level 2 goes on to where the shell begins (some 50 cars more of it, 70,000 triangles)
  var REACH = C.REACH = { low: [3.2, 11, 40, 180], medium: [4.2, 17, 65, 300], high: [8, 36, 100, 420] };
  var FAR = C.FAR = { low: 48, medium: 65, high: 135 }, DOT = 130;   // from here to the end of level 3 a car is its shell: about a hundred triangles; from DOT on (twice as far on High) half of that
  var N, O, G, S, car, tCar, tMat, tCut, GEO = {}, free = [], used = [], togo = 0;

  // ------------------------------------------------------------------ files
  // Behind the title comes what fills the first street (RP.sys.soon); the rest one after the other (RP.sys.later 'car:<kind>'), what is seen most first,
  // and five of them before the long jobs (the shop signs take a slow computer a minute and more, and the jobs wait for each other). A car whose
  // shapes are not there yet is shown as the kind most like it (LIKE), never as a box or a hole: h.want says what it should be, C.due(h) when it can be.
  // C.has(kind): it can be shown as itself.
  C.FIRST = ['cab', 'saloon', 'crossover', 'duchess'];
  var NEXT = ['van', 'blackcar', 'patrol', 'bus', 'boxtruck', 'suv', 'motorbike', 'hatch', 'cabsuv', 'pickup', 'minivan', 'patrolsuv', 'muscle', 'sports', 'scooter', 'garbage', 'ebike', 'ambulance', 'fire', 'foodtruck'];
  var LIKE = { patrol: 'saloon', hatch: 'saloon', muscle: 'saloon', sports: 'saloon', blackcar: 'saloon', weddingCar: 'saloon', suv: 'crossover', patrolsuv: 'crossover', cabsuv: 'cab', minivan: 'crossover', pickup: 'crossover', motorbike: '', scooter: '', ebike: '', speedboat: '', heli: '' };
  C.has = function (k) { return !!GEO[k]; };
  C.due = function (h) { return !!(h && h.want && GEO[h.want]); };
  C.stand = function (k) { if (GEO[k]) return k; var s = LIKE[k] == null ? (GEO.van ? 'van' : 'crossover') : LIKE[k]; return s && GEO[s] ? s : null; };
  C.load = function (all) {
    var v = 'v=' + (C.version || 4);
    var got = {}; function file(k) { return fetch(DIR + k + '.bin?' + v).then(function (r) { if (!r.ok) throw new Error(k + '.bin ' + r.status); return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); }); }
    return fetch(DIR + 'fleet.json?' + v + '.5').then(function (r) { return r.json(); }).then(function (F) {
      C.kinds = F.kinds; C.mats = F.mats; C.mats.push(['blind', '#262c2f', 0.06, 0, 1, 20]);   // (dark film with a little dust on it: the back windows of a van with a load in it, nothing to see through)
      function get(k) { return (got[k] || file(k)).then(function (b) { got[k] = null; F.kinds[k].raw = b; }); }
      Object.keys(F.kinds).forEach(function (k) {
        if (all === true || C.FIRST.indexOf(k) >= 0) return RP.sys.soon('car ' + k, function () { return get(k).then(function () { if (C.ready) build(k); }); }); var n = NEXT.indexOf(k); RP.sys.later('car:' + k, function () { return get(k).then(function () { if (C.ready) build(k); }); }, n < 0 ? 60 : n < 5 ? 0.5 + n / 10 : 3 + n);
      });
    });
  };
  function shapes(k) {   // cuts a file into its shapes: ten of them, 0..7 opaque and clear for each level, 8 and 9 the wheel
    var K = C.kinds[k], at = 0, L = [], b = new Uint8Array(K.raw), step = function (A, o, n) { var q = 0, i, d; for (i = 0; i < n; i++) { d = b[at + i] << 8 | b[at + n + i]; q = (q + (d & 1 ? ~(d >> 1) : d >> 1)) << 16 >> 16; A[i * 3 + o] = q; } at += n * 2; };
    K.geo.forEach(function (g) {
      var n = g[0], m = g[1], geo = new T.BufferGeometry(), P = new Int16Array(n * 3), Q = new Int16Array(n * 3), A = new Uint8Array(n * 4), X = new Uint16Array(m), i, j, hi = 0, e;
      for (j = 0; j < 3; j++) step(P, j, n); for (j = 0; j < 3; j++) step(Q, j, n); for (j = 0; j < 4; j++) { for (i = 0; i < n; i++) A[i * 4 + j] = b[at + i]; at += n; }
      for (i = 0; i < m; i++) { e = b[at + i] << 8 | b[at + m + i]; X[i] = hi - e; if (e === 0) hi++; } at += m * 2;
      geo.setAttribute('position', new T.BufferAttribute(P, 3, true)); geo.setAttribute('normal', new T.BufferAttribute(Q, 3, true)); geo.setAttribute('aux', new T.BufferAttribute(A, 4, false)); geo.setIndex(new T.BufferAttribute(X, 1)); geo.computeBoundingBox(); geo.computeBoundingSphere(); L.push(geo);
    }); K.raw = null; if (!K.air && !K.water) { plates(L[4]); plates(L[6]); } if (/van$/i.test(k) && k !== 'minivan') blind(L); return L;
  }
  // From a distance the bodywork is plain, without the hollow the number plate sits in: it covered the plate but for two slivers. So the plate comes
  // forward to just before the skin, as far as a line along the car through its corners and its middle finds the skin before it
  // a van's back windows are dark glass: through them one saw past its sides, which have no inside, into the street
  function blind(L) { var name = function (n) { return C.mats.findIndex(function (m) { return m[0] === n; }); }, from = name('privacy'), to = name('blind'); [1, 3].forEach(function (l) { var A = L[l].attributes.aux.array; for (var i = 0; i < A.length; i += 4) if (A[i] === from) A[i] = to; }); }
  function plates(g) {
    var P = g.attributes.position.array, A = g.attributes.aux.array, I = g.index.array, U = 4096, e, i, j, on = function (v) { return A[v * 4] >= 46 && A[v * 4] <= 49; };
    for (e = -1; e < 2; e += 2) {
      var x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z = -1e9, n = P.length / 3, out = -1e9; for (i = 0; i < n; i++) if (on(i) && P[i * 3 + 2] * e > 0) { x0 = Math.min(x0, P[i * 3]); x1 = Math.max(x1, P[i * 3]); y0 = Math.min(y0, P[i * 3 + 1]); y1 = Math.max(y1, P[i * 3 + 1]); z = Math.max(z, P[i * 3 + 2] * e); }
      if (x1 < x0) continue; for (i = 0; i < I.length; i += 3) { var a = I[i], b = I[i + 1], c = I[i + 2]; if (on(a)) continue; a *= 3; b *= 3; c *= 3; var bx = P[b] - P[a], by = P[b + 1] - P[a + 1], cx = P[c] - P[a], cy = P[c + 1] - P[a + 1], d = bx * cy - by * cx; if (!d) continue;
        for (j = 0; j < 5; j++) { var X = (j === 4 ? (x0 + x1) / 2 : j & 1 ? x1 : x0) - P[a], Y = (j === 4 ? (y0 + y1) / 2 : j & 2 ? y1 : y0) - P[a + 1], u = (X * cy - Y * cx) / d, v = (bx * Y - by * X) / d; if (u >= 0 && v >= 0 && u + v <= 1) out = Math.max(out, (P[a + 2] + u * (P[b + 2] - P[a + 2]) + v * (P[c + 2] - P[a + 2])) * e); } }
      d = Math.min(0.25 * U, out + 0.012 * U - z); if (d > 0) for (i = 0; i < n; i++) if (on(i) && P[i * 3 + 2] * e > 0) P[i * 3 + 2] += Math.round(d * e);
    }
  }

  // A car seen from a street away, made from its level 2: a skin over eleven slices (sill, waist, roof), each face in the colour most
  // of the car has there, with its wheels as dark patches and its lamps, which are all one sees of it at night
  function shell(K, g, c, SL) {
    var z0 = K.oz - K.L / 2, dz = K.L / SL, area = [], wide = [], top = [], i, j, k, f, belt = 9, lamps = {}, P = [], Q = [], A = [], X = [], KS = 32767 / SC;
    for (i = 0; i < SL; i++) { top.push(0); wide.push([0, 0, 0]); area.push([{}, {}, {}]); }
    function each(geo, fn) { var p = geo.attributes.position.array, a = geo.attributes.aux.array, x = geo.index.array, t, u, v; for (t = 0; t < x.length; t += 3) { var i0 = x[t] * 3, i1 = x[t + 1] * 3, i2 = x[t + 2] * 3, ux = (p[i1] - p[i0]) / KS, uy = (p[i1 + 1] - p[i0 + 1]) / KS, uz = (p[i1 + 2] - p[i0 + 2]) / KS, vx = (p[i2] - p[i0]) / KS, vy = (p[i2 + 1] - p[i0 + 1]) / KS, vz = (p[i2 + 2] - p[i0 + 2]) / KS, nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz) / 2, n = Math.min(12, 1 + Math.ceil(Math.max(Math.hypot(ux, uy, uz), Math.hypot(vx, vy, vz)) / 0.22)); if (l < 1e-6) continue; for (u = 0; u < n; u++) for (v = 0; v < n - u; v++) { var a0 = (u + 0.33) / n, b0 = (v + 0.33) / n; fn(p[i0] / KS + ux * a0 + vx * b0, p[i0 + 1] / KS + uy * a0 + vy * b0, p[i0 + 2] / KS + uz * a0 + vz * b0, nx / l / 2, ny / l / 2, l / (n * (n + 1) / 2), a[x[t] * 4], a[x[t] * 4 + 3]); } } }
    each(c, function (x, y, z, nx) { if (Math.abs(nx) > 0.6 && y < belt && y > K.H * 0.38) belt = y; }); if (belt > 8) belt = K.H * 0.6;
    function at(z) { return Math.max(0, Math.min(SL - 1, Math.floor((z - z0) / dz))); }
    function glow(m) { var q = C.mats[m][5]; return q === 1 ? 'h' : q === 3 || q === 4 ? 't' : ''; }
    var see = function (x, y, z, nx, ny, a, m) { var s = at(z), q = glow(m), w = Math.abs(x), b = y < belt ? 0 : 1; if (q) { q += x > 0 ? 1 : 0; var o = lamps[q] || (lamps[q] = { n: 0, x: 0, y: 0, m: m }); o.n += a; o.x += x * a; o.y += y * a; } if (w < K.W / 2 + 0.02) { if (y > top[s]) top[s] = y; if (y > 0.25) wide[s][b] = Math.max(wide[s][b], w); if (ny > 0.5 && y > belt) wide[s][2] = Math.max(wide[s][2], w); } };
    each(g, see); each(c, see);
    var hue = function (x, y, z, nx, ny, a, m) { var s = at(z), w = Math.abs(x), b = ny > 0.55 && y > top[s] - 0.12 ? 2 : nx * x > 0 && Math.abs(nx) > 0.45 ? (y < belt ? 0 : 1) : -1; if (b < 0 || b < 2 && w < wide[s][b] * 0.8 || y < 0.3 || /^(tyre|tread|well|under|hole|farrim|rubber|shade)$/.test(C.mats[m][0]) || b === 0 && /^(black|clad|gloss|glass|farglass|privacy)$/.test(C.mats[m][0])) return; area[s][b][m] = (area[s][b][m] || 0) + a; }; each(g, hue); each(c, hue);
    function most(o, d) { var best = d, n = 0; for (var q in o) if (o[q] > n) { n = o[q]; best = +q; } return best; }
    function quad(a, b, c2, d, m) { var n = P.length / 3, u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], x = u[1] * v[2] - u[2] * v[1], y = u[2] * v[0] - u[0] * v[2], z = u[0] * v[1] - u[1] * v[0], l = Math.hypot(x, y, z) || 1; [a, b, c2, d].forEach(function (q) { P.push(q[0] * KS, q[1] * KS, q[2] * KS); Q.push(x / l * 32767, y / l * 32767, z / l * 32767); A.push(m, 255, 255, 0); }); X.push(n, n + 1, n + 2, n, n + 2, n + 3); }
    var ring = []; for (i = 0; i <= SL; i++) { var e = i === 0 ? 0 : i === SL ? SL - 1 : -1, a = e < 0 ? i - 1 : e, b = e < 0 ? i : e, T1 = (top[a] + top[b]) / 2, W0 = (wide[a][0] + wide[b][0]) / 2, wb = Math.min(belt, T1 - 0.02), up = T1 > belt + 0.1; ring.push([z0 + i * dz, W0 * (e < 0 ? 0.96 : 0.9), W0, wb, up ? Math.min(W0, Math.max(wide[a][2], wide[b][2], 0.3)) : W0 * 0.92, T1]); }
    for (i = 0; i < SL; i++) { var p = ring[i], q = ring[i + 1], lo = most(area[i][0], 0), mid = most(area[i][1], lo), up2 = most(area[i][2], lo); for (k = 1; k > -2; k -= 2) { var F = function (y0, w0, y1, w1, m) { var a = [k * p[w0], y0 < 0 ? 0.24 : p[y0], p[0]], b = [k * q[w0], y0 < 0 ? 0.24 : q[y0], q[0]], c3 = [k * q[w1], q[y1], q[0]], d = [k * p[w1], p[y1], p[0]]; if (k > 0) quad(b, a, d, c3, m); else quad(a, b, c3, d, m); }; F(-1, 1, 3, 2, lo); if (Math.max(p[5], q[5]) > belt + 0.05) F(3, 2, 5, 4, mid); } quad([p[4], p[5], p[0]], [-p[4], p[5], p[0]], [-q[4], q[5], q[0]], [q[4], q[5], q[0]], up2); }
    [[ring[0], -1, most(area[0][0], 0)], [ring[SL], 1, most(area[SL - 1][0], 0)]].forEach(function (o) { var r = o[0], d = o[1]; quad([-d * r[1], 0.24, r[0]], [d * r[1], 0.24, r[0]], [d * r[4], r[5], r[0]], [-d * r[4], r[5], r[0]], o[2]); });
    var dark = 0; C.mats.forEach(function (m, n) { if (m[0] === 'rubber') dark = n; });
    K.wheelAt.forEach(function (w) { var d = w[0] > 0 ? 1 : -1, x = d * (K.W / 2 + 0.015), R = K.R * 0.86, a = [x, 0.02, w[2] - R], b = [x, 0.02, w[2] + R], c3 = [x, w[1] + R, w[2] + R * 0.7], e = [x, w[1] + R, w[2] - R * 0.7]; if (d > 0) quad(b, a, e, c3, dark); else quad(a, b, c3, e, dark); });
    K.head = lamps.h1 && [lamps.h1.x / lamps.h1.n, lamps.h1.y / lamps.h1.n]; K.tail = lamps.t1 && [lamps.t1.x / lamps.t1.n, lamps.t1.y / lamps.t1.n];   // (how far out and how high: V.frame's light on the street)
    for (k in lamps) { var o = lamps[k], h = k.charAt(0) === 'h', d = h ? 1 : -1, x = o.x / o.n, y = o.y / o.n, z = h ? z0 + K.L + 0.02 : z0 - 0.02, w = h ? 0.10 : 0.15, t = h ? 0.05 : 0.06; quad([x - d * w, y - t, z], [x + d * w, y - t, z], [x + d * w, y + t, z], [x - d * w, y + t, z], o.m); }
    var G2 = new T.BufferGeometry(); G2.setAttribute('position', new T.BufferAttribute(new Int16Array(P), 3, true)); G2.setAttribute('normal', new T.BufferAttribute(new Int16Array(Q), 3, true)); G2.setAttribute('aux', new T.BufferAttribute(new Uint8Array(A), 4, false)); G2.setIndex(new T.BufferAttribute(new Uint16Array(X), 1)); G2.computeBoundingBox(); G2.computeBoundingSphere(); return G2;
  }

  // The people who drive the others' cars: a seated figure of about five hundred triangles behind the glass, in the cars' own draw call.
  // Origin: the middle of the hips. On two wheels: hands and feet where vehicles.js puts yours
  var SKIN = ['#c99d82', '#99705a', '#5a4035', '#b98a6f', '#745343', '#d0ab95'], HAIR = ['#1d1613', '#15100e', '#0f0c0b', '#5b3d26', '#120e0c', '#8a8580'], SHIRT = ['#39465a', '#7a2f2c', '#c9c4b8', '#2b2d30', '#4f6350', '#8c98a5'], SIX = 6;
  var COATS = ['#1b1c1f', '#2a3350', '#8b8f94', '#5c2630', '#b59a6e', '#3d4f45', '#d8d4ca', '#6a4a35', '#a2443a', '#4c6d86'], MANE = ['#6d4a2c', '#17110e', '#a98a5c', '#3a2718', '#9c9893'];   // (what the riders of the buses wear besides)
  function addSkins() { C.skin0 = C.mats.length; for (var i = 0; i < SIX; i++) { C.mats.push(['skin' + i, SKIN[i], 0.55, 0, 0, 0], ['hair' + i, HAIR[i], 0.6, 0, 0, 0], ['shirt' + i, SHIRT[i], 0.9, 0, 0, 0]); } COATS.forEach(function (c, i) { C.mats.push(['wear' + i, c, 0.9, 0, 0, 0]); }); MANE.forEach(function (c, i) { C.mats.push(['mane' + i, c, 0.6, 0, 0, 0]); }); C.mats.push(['jeans', '#232a35', 0.9, 0, 0, 0], ['shoe', '#15130f', 0.7, 0, 0, 0]); }
  function figure(n, ride, sit) {   // (sit: a passenger: { hands: [right, left] or none, legs: 0 none 1 sitting 2 standing, lean })
    var P = [], Q = [], A = [], X = [], KS = 32767 / SC, m0 = C.skin0 + n * 3, skin = m0, hair = m0 + 1, shirt = m0 + 2, jean = C.skin0 + SIX * 3 + COATS.length + MANE.length, shoe = jean + 1, big = 0.96 + (n % 3) * 0.04;
    // a limb: rings round a line of points [x, y, z, half width, half depth]
    function limb(L, m, seg) {
      var b = P.length / 3, i, j, k = seg || 8; for (i = 0; i < L.length; i++) {
        var p = L[Math.max(0, i - 1)], q = L[Math.min(L.length - 1, i + 1)], d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = Math.hypot(d[0], d[1], d[2]) || 1; d = [d[0] / l, d[1] / l, d[2] / l];
        var a = Math.abs(d[0]) > 0.8 ? [0, 0, 1] : [1, 0, 0], t = a[0] * d[0] + a[1] * d[1] + a[2] * d[2], u = [a[0] - d[0] * t, a[1] - d[1] * t, a[2] - d[2] * t], ul = Math.hypot(u[0], u[1], u[2]); u = [u[0] / ul, u[1] / ul, u[2] / ul]; var v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]], c = L[i];
        for (j = 0; j <= k; j++) { var g = j / k * 6.2832, cs = Math.cos(g), sn = Math.sin(g), w = c[3], e = c[4] == null ? w : c[4], nx = u[0] * cs / w + v[0] * sn / e, ny = u[1] * cs / w + v[1] * sn / e, nz = u[2] * cs / w + v[2] * sn / e; var tip = i === 0 ? -1 : i === L.length - 1 ? 1 : 0; if (tip) { nx = nx * w + d[0] * tip * 1.5; ny = ny * w + d[1] * tip * 1.5; nz = nz * w + d[2] * tip * 1.5; } var nl = Math.hypot(nx, ny, nz) || 1; P.push((c[0] + u[0] * cs * w + v[0] * sn * e) * big * KS, (c[1] + u[1] * cs * w + v[1] * sn * e) * big * KS, (c[2] + u[2] * cs * w + v[2] * sn * e) * big * KS); Q.push(nx / nl * 32767, ny / nl * 32767, nz / nl * 32767); A.push(m, 255, 235, 0); }
      }
      for (i = 0; i < L.length - 1; i++) for (j = 0; j < k; j++) { var o = b + i * (k + 1) + j; X.push(o, o + 1, o + k + 1, o + 1, o + k + 2, o + k + 1); }
    }
    var f = ride ? ride.lean : sit ? sit.lean : -0.10, at = function (y, z) { return [y, z + f * y]; }, body = [[-0.10, 0, 0.13, 0.10], [0, 0, 0.165, 0.125], [0.16, 0, 0.150, 0.105], [0.32, 0.01, 0.182, 0.120], [0.44, 0, 0.205, 0.105], [0.505, -0.01, 0.15, 0.080], [0.545, -0.01, 0.05, 0.05]].map(function (b) { var q = at(b[0], b[1]); return [0, q[0], q[1], b[2], b[3]]; });
    var hy = 0.695, hz = f * 0.6 + (ride ? 0.05 : 0.035), i; limb(body, shirt, 12); limb([[0, 0.52, f * 0.52, 0.052], [0, 0.62, hz - 0.012, 0.05]], skin, 8);
    limb([[0, hy - 0.115, hz + 0.022, 0.030, 0.035], [0, hy - 0.085, hz + 0.014, 0.055, 0.068], [0, hy - 0.02, hz + 0.004, 0.071, 0.092], [0, hy + 0.05, hz, 0.072, 0.096], [0, hy + 0.10, hz - 0.004, 0.050, 0.070], [0, hy + 0.118, hz - 0.005, 0.012, 0.016]], skin, 12);
    limb([[0, hy - 0.045, hz + 0.092, 0.010, 0.010], [0, hy - 0.02, hz + 0.108, 0.013, 0.014], [0, hy + 0.015, hz + 0.092, 0.008, 0.008]], skin, 5);
    // brows, eyes (or dark glasses), a mouth: enough of a face for a glance through a window
    var fz = hz + 0.086; if (ride || n % 3 === 1) for (i = 1; i > -2; i -= 2) limb([[i * 0.008, hy + 0.012, fz + 0.012, 0.012, 0.010], [i * 0.030, hy + 0.012, fz + 0.008, 0.020, 0.010], [i * 0.058, hy + 0.012, fz - 0.022, 0.012, 0.009]], shoe, 6);
    else for (i = 1; i > -2; i -= 2) { limb([[i * 0.016, hy + 0.030, fz + 0.001, 0.005], [i * 0.050, hy + 0.030, fz - 0.017, 0.005]], hair, 4); limb([[i * 0.020, hy + 0.010, fz - 0.002, 0.006], [i * 0.042, hy + 0.010, fz - 0.010, 0.005]], shoe, 4); }
    limb([[-0.024, hy - 0.060, hz + 0.080, 0.004], [0, hy - 0.060, hz + 0.088, 0.006], [0.024, hy - 0.060, hz + 0.080, 0.004]], hair, 4);
    if (ride && ride.full) { limb([[0, hy - 0.125, hz + 0.01, 0.085, 0.105], [0, hy - 0.07, hz + 0.012, 0.112, 0.138], [0, hy + 0.02, hz, 0.122, 0.148], [0, hy + 0.09, hz - 0.006, 0.106, 0.128], [0, hy + 0.135, hz - 0.01, 0.062, 0.080], [0, hy + 0.150, hz - 0.01, 0.012, 0.015]], shirt, 14); limb([[-0.108, hy + 0.012, hz + 0.045, 0.030, 0.034], [-0.075, hy + 0.012, hz + 0.105, 0.032, 0.036], [0, hy + 0.012, hz + 0.128, 0.034, 0.038], [0.075, hy + 0.012, hz + 0.105, 0.032, 0.036], [0.108, hy + 0.012, hz + 0.045, 0.030, 0.034]], shoe, 8); }
    else if (ride) limb([[0, hy + 0.012, hz - 0.012, 0.098, 0.122], [0, hy + 0.07, hz - 0.012, 0.095, 0.120], [0, hy + 0.12, hz - 0.014, 0.066, 0.086], [0, hy + 0.142, hz - 0.015, 0.02, 0.03]], shoe, 12);
    else limb([[0, hy - 0.06, hz - 0.050, 0.060, 0.050], [0, hy + 0.0, hz - 0.030, 0.079, 0.072], [0, hy + 0.055, hz - 0.016, 0.080, 0.092], [0, hy + 0.105, hz - 0.010, 0.060, 0.082], [0, hy + 0.128, hz - 0.010, 0.015, 0.02]], hair, 12);
    for (i = 1; i > -2; i -= 2) {
      var sh = [i * 0.19, 0.46, f * 0.46], hd = ride ? [i * ride.hand[0], ride.hand[1], ride.hand[2]] : sit ? sit.hands[i > 0 ? 0 : 1] : [i * 0.155, 0.325, 0.385], el = [(sh[0] + hd[0]) / 2 + i * 0.07, (sh[1] + hd[1]) / 2 - 0.10, (sh[2] + hd[2]) / 2 - 0.03], wr = [hd[0] + (el[0] - hd[0]) * 0.28, hd[1] + (el[1] - hd[1]) * 0.28, hd[2] + (el[2] - hd[2]) * 0.28];
      limb([[sh[0] * 0.70, sh[1] + 0.01, sh[2], 0.055], [sh[0], sh[1] - 0.005, sh[2] + 0.01, 0.060], [el[0], el[1], el[2], 0.043], [wr[0], wr[1], wr[2], 0.034]], shirt, 7); limb([[wr[0], wr[1], wr[2], 0.026], [hd[0], hd[1], hd[2], 0.036, 0.028], [hd[0] - i * 0.01, hd[1] + 0.03, hd[2] + 0.045, 0.022]], skin, 6);
      if (sit && !sit.legs) continue; var up = sit && sit.legs > 1; var ft = up ? [i * 0.10, -0.85, 0] : ride ? [i * ride.foot[0], ride.foot[1], ride.foot[2]] : sit ? [i * 0.10, -0.40, 0.42] : [i * 0.12, -0.24, 0.80], kn = up ? [i * 0.10, -0.42, 0.03] : ride ? [i * 0.17, (ft[1]) * 0.42 + 0.05, 0.34] : [i * 0.14, 0.13, 0.42]; limb([[i * 0.085, -0.01, 0.02, 0.085], [kn[0], kn[1], kn[2], 0.06], [ft[0], ft[1], ft[2], 0.042]], jean, 7); limb([[ft[0], ft[1] - 0.05, ft[2] - 0.05, 0.035], [ft[0], ft[1] - 0.05, ft[2] + 0.06, 0.045, 0.035], [ft[0], ft[1] - 0.06, ft[2] + 0.18, 0.030, 0.022]], shoe, 6);
    }
    var G2 = new T.BufferGeometry(); G2.setAttribute('position', new T.BufferAttribute(new Int16Array(P), 3, true)); G2.setAttribute('normal', new T.BufferAttribute(new Int16Array(Q), 3, true)); G2.setAttribute('aux', new T.BufferAttribute(new Uint8Array(A), 4, false)); G2.setIndex(new T.BufferAttribute(new Uint16Array(X), 1)); G2.computeBoundingBox(); G2.computeBoundingSphere(); return G2;
  }
  // Who rides in the buses: a whole busload is one shape in the bus's own space, so it takes one place in the pool and no draw call of its own. Near
  // (levels 0 and 1) they are the figures above, further off a body, a face and hair of forty triangles. Seats: tools/cars/kinds/heavy.mjs, street.mjs
  var LOADS = { bus: [3, 6, 10, 15, 21], topdeck: [9, 16, 24] }, RIDE = [62000, 260000], CROWD = {}, _tpl = {};   // (RIDE: room for them all, places and corners)
  var LAP = [[0.13, 0.13, 0.24], [-0.13, 0.13, 0.24]], PHONE = [[0.07, 0.29, 0.26], [-0.12, 0.13, 0.24]], HOLD = [[0.20, 0.86, 0.10], [-0.20, -0.06, 0.03]], WINDOW = [[0.13, 0.13, 0.24], [-0.05, 0.14, 0.25]];
  function template(n, pose, legs) { var k = n + '/' + pose + '/' + legs; return _tpl[k] || (_tpl[k] = figure(n, null, { hands: [LAP, PHONE, HOLD, WINDOW][pose], legs: legs, lean: pose === 2 ? 0.02 : pose === 1 ? 0.06 : -0.10 })); }
  function plain(n, legs) {   // seen from across the street
    var k = 'p' + n + legs; if (_tpl[k]) return _tpl[k]; var P = [], Q = [], A = [], X = [], KS = 32767 / SC, m0 = C.skin0 + n * 3;
    function drum(L, m, s) { var b = P.length / 3, i, j; L.forEach(function (c, i) { for (j = 0; j < s; j++) { var g = (j + 0.5) / s * 6.2832, x = Math.cos(g), z = Math.sin(g), top = i === L.length - 1 ? 1 : 0, l = Math.hypot(1, top); P.push(x * c[2] * KS, c[0] * KS, (c[1] + z * c[3]) * KS); Q.push(x / l * 32767, top / l * 32767, z / l * 32767); A.push(m, 255, 255, 0); } }); for (i = 0; i < L.length - 1; i++) for (j = 0; j < s; j++) { var o = b + i * s + j, p = b + i * s + (j + 1) % s; X.push(o, o + s, p, p, o + s, p + s); } for (j = 1; j < s - 1; j++) X.push(b + (L.length - 1) * s, b + (L.length - 1) * s + j + 1, b + (L.length - 1) * s + j); }
    drum([[-0.05, 0, 0.17, 0.12], [0.42, -0.02, 0.23, 0.12], [0.54, -0.03, 0.07, 0.06]], m0 + 2, 6); drum([[0.55, -0.03, 0.05, 0.06], [0.63, 0, 0.07, 0.09], [0.76, 0, 0.065, 0.085]], m0, 5); drum([[0.66, -0.045, 0.082, 0.07], [0.77, -0.02, 0.080, 0.092], [0.83, -0.02, 0.045, 0.06]], m0 + 1, 5); if (legs > 1) drum([[-0.88, 0, 0.13, 0.08], [0, 0, 0.16, 0.11]], C.skin0 + SIX * 3 + COATS.length + MANE.length, 5);
    return (_tpl[k] = { attributes: { position: { array: new Float32Array(P), count: P.length / 3 }, normal: { array: Q }, aux: { array: A } }, index: { array: X, count: X.length }, plain: true });
  }
  // where one can be: [x, height of the hips, z, 0 sits · 1 stands]
  function places(kind) {
    var L = [], i, s, z; for (i = 0; i < 12; i++) { z = 3.2 - i * 0.74; if (z < 0 && z > -1.6) continue; for (s = -1; s < 2; s += 2) [0.52, 0.93].forEach(function (x) { L.push([s * x, 1.06 + (z < -2.2 ? 0.30 : 0), z - 0.06, 0, x > 0.7 ? 1 : 0.6]); }); }
    if (kind === 'bus') { [[0.30, 3.55], [-0.12, 1.9], [0.12, 0.6], [-0.5, -0.35], [0.45, -0.8], [-0.2, -1.2], [0.05, -2.0]].forEach(function (q) { L.push([q[0], 1.34, q[1], 1, 0.45]); }); return L; }
    var T = []; for (i = 0; i < 10; i++) for (s = -1; s < 2; s += 2) [0.50, 0.92].forEach(function (x) { T.push([s * x, 3.64, 4.02 - i * 9.4 / 11, 0, 1]); }); return T.concat(L.slice(0, 10).map(function (q) { return [q[0], q[1], q[2], 0, 0.5]; }));   // (on the open deck first: that is what they paid for)
  }
  function busload(kind, count, seed, near) {
    var R = M.rng(seed), S = places(kind).map(function (q) { return [q, R() / q[4]]; }).sort(function (a, b) { return a[1] - b[1]; }).slice(0, count), G2 = [], nv = 0, ni = 0;
    S.forEach(function (e) { var q = e[0], n = R() * SIX | 0, r = R(), pose = q[3] ? 2 : r < 0.4 ? 1 : r < 0.7 ? 0 : 3, g = near ? template(n, pose, q[3] ? 2 : 1) : plain(n, q[3] ? 2 : 0); G2.push([g, q, q[3] ? (q[0] < 0 ? 1.57 : -1.57) + (R() - 0.5) * 1.2 : (Math.abs(q[0]) > 0.7 ? -Math.sign(q[0]) * R() * 0.3 : (R() - 0.5) * 0.4), 0.95 + R() * 0.09, C.skin0 + n * 3, C.skin0 + SIX * 3 + COATS.length + (n === 2 || n === 4 ? 1 : R() * MANE.length | 0), C.skin0 + SIX * 3 + (R() * COATS.length | 0)]); nv += g.attributes.position.count; ni += g.index.count; });
    var P = new Int16Array(nv * 3), Q = new Int16Array(nv * 3), A = new Uint8Array(nv * 4), X = new Uint16Array(ni), v = 0, x = 0, KS = 32767 / SC, i;
    G2.forEach(function (o) { var g = o[0], a = g.attributes.position.array, b = g.attributes.normal.array, q = o[1], c = Math.cos(o[2]), s = Math.sin(o[2]), k = o[3], n = g.attributes.position.count, I = g.index.array; for (i = 0; i < n; i++) { var j = i * 3, w = (v + i) * 3; P[w] = (a[j] * c + a[j + 2] * s) * k + q[0] * KS; P[w + 1] = a[j + 1] * k + q[1] * KS; P[w + 2] = (a[j + 2] * c - a[j] * s) * k + q[2] * KS; Q[w] = b[j] * c + b[j + 2] * s; Q[w + 1] = b[j + 1]; Q[w + 2] = b[j + 2] * c - b[j] * s; } A.set(g.attributes.aux.array, v * 4); for (i = 0; i < n; i++) { var m = A[(v + i) * 4]; if (m === o[4] + 1) A[(v + i) * 4] = o[5]; else if (m === o[4] + 2) A[(v + i) * 4] = o[6]; } for (i = 0; i < I.length; i++) X[x + i] = I[i] + v; v += n; x += I.length; });
    var G3 = new T.BufferGeometry(); G3.setAttribute('position', new T.BufferAttribute(P, 3, true)); G3.setAttribute('normal', new T.BufferAttribute(Q, 3, true)); G3.setAttribute('aux', new T.BufferAttribute(A, 4, false)); G3.setIndex(new T.BufferAttribute(X, 1)); G3.computeBoundingBox(); G3.computeBoundingSphere(); C.rideRoom = [(C.rideRoom || [0])[0] + nv, (C.rideRoom || [0, 0])[1] + ni]; return G3;
  }
  // the people in h: which of its busloads (0 the emptiest), or nobody (-1). C.loads(kind): how many there are
  C.loads = function (kind) { return LOADS[kind] ? LOADS[kind].length : 0; };
  C.riders = function (h, n) { if (h.ride === n) return; h.ride = n; crowdOf(h, h.lvl); };
  function crowdOf(h, l) {
    var W = CROWD[h.kind], on = W && h.ride >= 0 && l < 3; if (!on) { if (h.r >= 0) { O.setVisibleAt(h.r, false); free.push(h.r); h.r = -1; } return; }
    if (!(h.r >= 0)) { if (free.length < 6) return; h.r = free.pop(); for (var k = 0; k < ROW; k++) row(h.r, k, 0, 0, 0, 0); row(h.r, 2, 0, 0, h.l[6], 0); O.setVisibleAt(h.r, true); } O.setGeometryIdAt(h.r, W[Math.min(h.ride, W.length - 1)][l < 2 ? 0 : 1]); place(h);
  }
  // (from the hips: hands, ankles, how far the back leans)
  var RIDERS = { motorbike: { full: true, hip: 0.93, lean: 0.34, hand: [0.32, 0.135, 0.56], foot: [0.175, -0.50, 0.08] }, ebike: { hip: 1.01, lean: 0.20, hand: [0.275, 0.11, 0.38], foot: [0.13, -0.62, 0.10] }, scooter: { full: true, hip: 0.87, lean: 0.10, hand: [0.29, 0.185, 0.435], foot: [0.12, -0.50, 0.44] } }, WHO = {};
  // somebody at the wheel of h (n: which of the six), or nobody (-1)
  C.person = function (h, n) { if (h.who === n) return; h.who = n; seatOf(h, h.lvl); };
  var SUNK = C.SUNK = { sports: 0.1, muscle: 0.03, duchess: 0.075 };   // m a tall driver sits down into the cushion, so that no hair comes through a low roof
  function seatOf(h, l) {
    var ride = RIDERS[h.kind], on = h.who >= 0 && l < (ride ? 3.4 : 1.5); if (!on) { if (h.p != null && h.p >= 0) { O.setVisibleAt(h.p, false); free.push(h.p); h.p = -1; } return; }
    if (h.p == null || h.p < 0) { if (free.length < 6) return; h.p = free.pop(); for (var k = 0; k < ROW; k++) row(h.p, k, 0, 0, 0, 0); O.setVisibleAt(h.p, true); } O.setGeometryIdAt(h.p, WHO[ride ? h.kind : 'car'][h.who % SIX]); place(h);
  }

  // ------------------------------------------------------------------ the one material
  var HEAD = [
    'attribute vec4 aux; uniform highp sampler2D tCar; uniform highp sampler2D tMat; uniform float uNight; flat varying float vNum; flat varying ivec2 vHit;',
    'varying vec4 vCol; varying vec4 vSurf; varying vec4 vPos; varying vec3 vGlow; varying vec2 vDent; varying vec3 vON;',
    'vec4 carAt(int row, int k){ return texelFetch(tCar, ivec2(k, row), 0); }'
  ].join('\n');
  // what a lamp group shines with now
  var GLOW = [
    'vec3 glowOf(int g, int row, vec3 c){',
    '  if (g == 0) return vec3(0.0); vec4 a = carAt(row, 1), b = carAt(row, 2), d = carAt(row, 3);',
    '  if (g == 1) return vec3(1.0, 0.95, 0.86) * a.x * mix(5.0, 9.0, uNight);',
    '  if (g == 2) return vec3(0.93, 0.97, 1.0) * max(a.x * 0.55, step(0.02, a.y) * 1.0) * mix(3.2, 1.6, uNight);',
    '  if (g == 3) return vec3(1.0, 0.035, 0.03) * max(a.y * 0.55, a.z * 1.6);',
    '  if (g == 4) return vec3(1.0, 0.045, 0.035) * max(a.y * 0.7, a.z * 5.0);',
    '  if (g == 5) return vec3(1.0, 0.97, 0.92) * a.w * 3.0;',
    '  if (g == 6) return vec3(1.0, 0.42, 0.04) * b.x * 4.5; if (g == 7) return vec3(1.0, 0.42, 0.04) * b.y * 4.5;',
    '  if (g == 8) return c * min(b.z, 1.0) * mix(0.5, 1.6, uNight); if (g == 9) return vec3(1.0, 0.03, 0.03) * d.x * 14.0; if (g == 10) return vec3(0.04, 0.16, 1.0) * d.y * 14.0;',
    '  if (g == 11) return vec3(1.0, 0.86, 0.55) * b.w * mix(0.9, 2.2, uNight); if (g == 12) return vec3(1.0, 0.42, 0.05) * a.y * 1.2;',
    '  return vec3(0.0);',
    '}'].join('\n');
  // knocks push the skin in, in a rounded hollow with a crumpled edge. What lies behind goes along (the first 35 cm by exactly as much), or the
  // skin would come out through the grille; the folds are never deeper than a hand, or the metal would look like torn paper
  var DENT = [
    'float crumple(vec3 p, float d){ vec2 q = d < 1.5 ? p.xy : d < 3.5 ? p.zy : p.xz; return sin(q.x * 9.0 + sin(q.y * 11.0) * 1.3) * 0.6 + sin(q.y * 13.0 + q.x * 5.0) * 0.4; }',
    'vec3 dented(vec3 p, int row, int n, out float amt){ vec3 o = p; amt = 0.0;',
    '  for (int i = 0; i < 8; i++) { if (i >= n) break; vec4 q = carAt(row, 4 + i); float dirn = floor(q.w), dep = fract(q.w), r = 0.28 + dep * 1.5; vec3 e = p - q.xyz; if (dirn < 1.5) { e.x *= 0.62; e.z = max(0.0, abs(e.z) - 0.35) * 0.6; } else if (dirn < 3.5) { e.z *= 0.62; e.x = max(0.0, abs(e.x) - 0.25) * 0.8; } else e.y = max(0.0, abs(e.y) - 0.2) * 0.8; float k = clamp(1.0 - dot(e, e) / (r * r), 0.0, 1.0); k = k * k * (3.0 - 2.0 * k);',
    '    vec3 v = dirn < 0.5 ? vec3(0., .12, -1.) : dirn < 1.5 ? vec3(0., .12, 1.) : dirn < 2.5 ? vec3(-1., 0., 0.) : dirn < 3.5 ? vec3(1., 0., 0.) : vec3(0., -1., 0.);',
    '    float f = crumple(p, dirn); o += v * k * (dep * 1.15 + min(dep * 0.6, 0.12) * f); if (dirn < 1.5) o.y += k * dep * (0.42 * smoothstep(0.55, 0.95, p.y) * (1.0 + f) - 0.30 * smoothstep(0.5, 0.2, p.y)); amt = max(amt, k * min(1.0, dep * 6.0)); }',
    '  return o; }'].join('\n');
  // the same hollow as a height for the light, pixel by pixel: a flat door has too few corners to show it by its shape alone
  var HOLLOW = DENT.split('\n')[0] + '\nfloat hollow(vec3 p, int row, int n){ float h = 0.0; for (int i = 0; i < 8; i++) { if (i >= n) break; vec4 q = texelFetch(tCar, ivec2(4 + i, row), 0); float dirn = floor(q.w), dep = fract(q.w), r = 0.28 + dep * 1.5; vec3 e = p - q.xyz; if (dirn < 1.5) { e.x *= 0.62; e.z = max(0.0, abs(e.z) - 0.35) * 0.6; } else if (dirn < 3.5) { e.z *= 0.62; e.x = max(0.0, abs(e.x) - 0.25) * 0.8; } else e.y = max(0.0, abs(e.y) - 0.2) * 0.8; float k = clamp(1.0 - dot(e, e) / (r * r), 0.0, 1.0); k = k * k * (3.0 - 2.0 * k); h -= k * (dep * 1.15 + min(dep * 0.6, 0.12) * crumple(p, dirn)); } return h; }';
  // what came off in a crash (js/loose.js): 1 front bumper, 2 rear bumper, 4 bonnet. A car keeps its cuts in its last two dents' places. The body shows what was behind
  // them, sunk in and dark; the part itself is the same shape once more, only that part of it, and a third time mirrored, for its inside
  // 8 the boot lid, 16 and 32 the front doors, left and right. Where each kind is cut is in tCut, a row a kind: bumpers, bonnet, lid, door (how far out its skin begins below and above the belt, seat, belt), the door's outline
  var OFF = ['uniform highp sampler2D tCut;', 'vec4 cutAt(int kind, int i){ return texelFetch(tCut, ivec2(i, kind), 0); }',
    'int offAt(vec3 p, int kind, int which){ vec4 a = cutAt(kind, 0), b = cutAt(kind, 1), c = cutAt(kind, 2); if ((which & 48) > 0) { vec4 d = cutAt(kind, 3); float x = abs(p.x); if (((p.x > 0.0 ? 16 : 32) & which) > 0 && d.x > 0.0 && x > mix(d.x, d.y, clamp((p.y - d.w) / 0.45, 0.0, 1.0))) { bool k = false; vec2 q = p.zy, m = cutAt(kind, 8).zw;',
    '    for (int i = 0; i < 10; i++) { vec4 t = cutAt(kind, 4 + i / 2); vec2 n = (i & 1) == 0 ? t.xy : t.zw; if ((n.y > q.y) != (m.y > q.y) && q.x < (m.x - n.x) * (q.y - n.y) / (m.y - n.y) + n.x) k = !k; m = n; } if (k || x > c.w) return p.x > 0.0 ? 16 : 32; } }',
    '  if (p.z > a.x && p.y < a.y) return 1; if (p.z < a.z && p.y < a.w) return 2; float x = abs(p.x) / max(b.z, 0.1); if (x < 1.0 && p.z > b.x && p.z < b.y - 0.13 * x * x * x && p.y > b.w) return 4; if (p.z < c.x && p.y > c.y && abs(p.x) < c.z) return 8; return 0; }'].join('\n');
  function vert(sh, clear) {
    sh.vertexShader = '#define FARG ' + C.mats.findIndex(function (m) { return m[0] === 'farglass'; }) + '\n' + HEAD + '\n' + GLOW + '\n' + DENT + '\n' + OFF + '\n' + sh.vertexShader
      .replace('#include <begin_vertex>', ['#include <begin_vertex>',
        '  int row = int(getIndirectIndex(gl_DrawID)), mi = int(aux.x + 0.5); ivec2 mr = ivec2(0, mi); vec4 m0 = texelFetch(tMat, mr, 0), m1 = texelFetch(tMat, mr + ivec2(1, 0), 0), c0 = carAt(row, 0), c3 = carAt(row, 3);',
        '  vec3 lp = position * ' + SC.toFixed(6) + '; float dam = 0.0; int nd = int(c3.w + 0.5); if (nd > 0) { bool pl = m1.z > 12.5 && m1.z < 16.5; vec3 at = pl ? vec3(0.0, lp.yz) : lp; float mx = int(c3.z + 0.5) >> 17 == 1 ? -1.0 : 1.0; at.x *= mx; vec3 dd = dented(at, row, nd, dam) - at, dp = lp + vec3(dd.x * mx, dd.yz); if (pl) dp.z += sign(lp.z) * 0.035 * dam; transformed = dp / ' + SC.toFixed(6) + '; }',
        '  int bits = int(c3.z + 0.5), off = bits >> 10; if (off > 0 && off < 64) { int kd = int(carAt(row, 11).x + 0.5), w = offAt(lp, kd, off); if ((w & off) > 0) { vec4 ca = cutAt(kd, 0); vec3 dq = w > 8 ? vec3(0.0) : w == 8 ? vec3(0.0, lp.y > cutAt(kd, 2).y + 0.10 ? -0.24 * smoothstep(0.0, 0.12, cutAt(kd, 2).x - lp.z) : 0.0, 0.10) : w == 1 ? vec3(-0.05 * lp.x, 0.0, -0.10 * smoothstep(0.0, 0.25, lp.z - ca.x)) : w == 2 ? vec3(-0.05 * lp.x, 0.0, 0.10 * smoothstep(0.0, 0.25, ca.z - lp.z)) : vec3(0.0, -0.11, 0.0); transformed += dq / ' + SC.toFixed(6) + '; } }',
        '  int part = int(aux.w + 0.5); bool gone = part > 0 && ((int(c3.z + 0.5) >> part) & 1) == 1;',
        '  vCol = vec4(mi == 0 ? c0.rgb : m0.rgb, mi == 0 ? m1.z - 1.0 : m1.z); vON = normal; vSurf = vec4(m0.a, m1.x, m1.y, aux.y / 255.0); vPos = vec4(lp, aux.z / 255.0); vDent = vec2(dam, fract(c0.a)); vNum = floor(c0.a); vHit = ivec2(row, nd + off * 16);',
        '  bool burnt = ((bits >> 9) & 1) == 1; if (burnt) { vDent.y = -1.0; vSurf.yz = vec2(0.0); if (vCol.a > 12.5 && vCol.a < 15.5) { vCol.a = 0.0; vSurf.w = 1.0; } }',
        clear ? '  vGlow = vec3(0.0); if (gone) transformed = vec3(0.0);' +
          // the shade under a bike that has gone over stays flat on the road, and moves out to the side the bike lies on (drawn with the bike's own place it stood up beside it)
          '\n#ifdef USE_BATCHING\n if (vCol.a > 22.5) { vec3 fw = normalize(batchingMatrix[2].xyz), rt = normalize(vec3(fw.z, 0.0, -fw.x)), up = cross(fw, rt); float s2 = dot(batchingMatrix[1].xyz, batchingMatrix[1].xyz), ln = dot(batchingMatrix[1].xyz, rt) / sqrt(s2), fl = smoothstep(0.35, 0.85, abs(ln)); if (fl > 0.0) transformed = mix(transformed, transpose(mat3(batchingMatrix)) * (fw * lp.z + rt * (lp.x * 1.5 + 0.5 * sign(ln)) + up * 0.03) / s2, fl); }\n#endif' : '  vGlow = gone ? vec3(0.0) : glowOf(int(m1.z + 0.5), row, m0.rgb); if (carAt(row, 2).z > 1.5 && !gone) { if (mi == FARG) { if (lp.y > 0.5 && lp.y < 3.1) vGlow += vec3(1.0, 0.93, 0.80) * (abs(lp.x) > 1.0 ? 0.30 : 0.10); } else if (abs(lp.x) < 1.2 && lp.y > 0.42 && lp.y < 3.0 && lp.z > -5.7 && lp.z < 5.0 && !(lp.y > 2.5 && normal.y > 0.05)) vGlow += (m0.rgb + 0.07) * vec3(1.0, 0.95, 0.86) * mix(1.0, 2.2, smoothstep(0.6, 2.6, lp.y)); }   /* a bus with its lights on inside */ if (gone) { vCol.rgb *= 0.25; vSurf.x = 0.7; vSurf.z = 0.0; }'].join('\n'));
  }
  var FHEAD = [
    'varying vec4 vCol; varying vec4 vSurf; varying vec4 vPos; varying vec3 vGlow; varying vec2 vDent; float cGap, cDirt; flat varying float vNum; flat varying ivec2 vHit; uniform sampler2D tGlyph; uniform highp sampler2D tCar;',
    // the number on a plate: q is the place on it (0 to 1). BCDHJLMPRTVXYZ only, so that it never spells anything
    'vec3 plateAt(vec2 q, float kind, vec3 bg){ vec3 ink = vec3(0.010, 0.020, 0.055); uint n = uint(vNum) * 2654435761u; n ^= n >> 13; float c = q.x * 7.0, i = floor(clamp(c, 0.0, 6.99)), g; uint d = (n >> uint(i * 3.0)) % 10u, l = (n >> uint(4.0 + i * 4.0)) % 14u;',
    '  bool letter = kind < 13.5 ? i < 2.5 : kind < 14.5 ? i < 0.5 || i > 5.5 : i < 1.5; g = letter ? 10.0 + float(l) : float(d); if (kind > 13.5 && kind < 14.5 && letter) g = i < 0.5 ? 18.0 : 11.0; if (kind > 14.5 && letter) g = i < 0.5 ? 11.0 : 17.0;',
    '  float y = (q.y - 0.15) / 0.62, lod = clamp(log2(max(fwidth(c) * 40.0, fwidth(y) * 64.0)), 0.0, 3.0), a = y < 0.0 || y > 1.0 ? 0.0 : textureLod(tGlyph, vec2((g + clamp(c - i, 0.02, 0.98)) / 24.0, y), lod).r;',
    '  float e = max(fwidth(q.y), 0.001); bg = mix(bg, ink, smoothstep(0.85 - e, 0.85 + e, q.y)); bg = mix(vec3(0.57, 0.25, 0.009), bg, smoothstep(0.07 - e, 0.07 + e, q.y)); return mix(bg, ink, smoothstep(0.35, 0.65, a)); }',
    'float ch(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }',
    'float cn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(ch(i), ch(i + vec3(1,0,0)), f.x), mix(ch(i + vec3(0,1,0)), ch(i + vec3(1,1,0)), f.x), f.y), mix(mix(ch(i + vec3(0,0,1)), ch(i + vec3(1,0,1)), f.x), mix(ch(i + vec3(0,1,1)), ch(i + vec3(1,1,1)), f.x), f.y), f.z); }'
  ].join('\n');
  // Through a doorway without its door: a cabin of boxes (floor, two seats, the bench behind, the tunnel, the dashboard), met by the line of sight. That line in the car's own metres comes
  // from how the skin's place changes across the screen, in the car's metres and in the camera's
  var WAY = ['void slab(vec3 o, vec3 id, vec3 c, vec3 h, vec3 col, inout float t, inout vec3 r, inout float l){ vec3 m = (c - o) * id, k = abs(id) * h, a = m - k, b = m + k; float n = max(a.x, max(a.y, a.z)), f = min(b.x, min(b.y, b.z)); if (n < f && n > 0.0 && n < t) { t = n; r = col; l = a.y > max(a.x, a.z) ? 1.0 : a.x > a.z ? 0.6 : 0.42; } }',
    'vec3 doorway(vec3 p, vec3 e, vec3 c){ vec4 cd = cutAt(gKind, 3); vec3 ax = dFdx(p), ay = dFdy(p), bx = dFdx(e), by = dFdy(e), na = cross(ax, ay), nb = cross(bx, by); float la = length(na), lb = length(nb); if (la < 1e-9 || lb < 1e-9) return c; na /= la; nb /= lb;',
    '  vec3 v = normalize(e); float g = dot(v, nb); vec3 q = v - nb * g; float xx = dot(bx, bx), yy = dot(by, by), xy = dot(bx, by), det = xx * yy - xy * xy, qx = dot(q, bx), qy = dot(q, by); vec3 d = normalize((ax * (qx * yy - qy * xy) + ay * (qy * xx - qx * xy)) / max(det, 1e-12) + na * g);',
    '  float s = sign(p.x), be = cd.w, z = cd.z, t = 1e5, l = 1.0; vec3 id = 1.0 / (d + vec3(1e-5)), r = vec3(0.0), cloth = vec3(0.072, 0.071, 0.070), far = (vec3(-s * 0.72, d.y < 0.0 ? be - 0.71 : be + 0.4, d.z < 0.0 ? z - 1.05 : z + 1.25) - p) * id; if (d.x * s > 0.0) far.x = 1e5; t = min(far.x, min(far.y, far.z)); r = t == far.y ? vec3(0.060, 0.058, 0.055) : vec3(0.050); l = t == far.y ? 1.0 : 0.6;',
    '  for (int i = 0; i < 2; i++) { float x = i == 0 ? s * 0.37 : -s * 0.37; slab(p, id, vec3(x, be - 0.50, z + 0.06), vec3(0.24, 0.10, 0.25), cloth, t, r, l); slab(p, id, vec3(x, be - 0.14, z - 0.25), vec3(0.23, 0.30, 0.075), cloth, t, r, l); }',
    '  slab(p, id, vec3(0.0, be - 0.60, z + 0.1), vec3(0.09, 0.16, 1.1), vec3(0.070), t, r, l); slab(p, id, vec3(0.0, be - 0.16, z + 0.86), vec3(0.70, 0.17, 0.20), vec3(0.055, 0.057, 0.060), t, r, l); slab(p, id, vec3(0.0, be - 0.50, z - 0.85), vec3(0.66, 0.11, 0.24), cloth, t, r, l);',
    '  vec3 h = p + d * t; float in0 = clamp((s * p.x - s * h.x) / 1.2, 0.0, 1.0); return r * (0.45 + 0.75 * l) * mix(1.0, 0.45, in0) * (0.85 + 0.3 * cn(h * 60.0)) * smoothstep(-0.02, 0.10, h.y - (be - 0.71) + (l > 0.9 ? 0.1 : 0.0)); }'].join('\n');
  // what the player's own car wears (C.dress, js/garage.js): paint that shifts, fades and glitters, and a livery laid on from the side and the
  // top in the car's own metres. One car at a time, by its row
  var OWN = { uOwn: { value: -1 }, tOwn: { value: null } }; ['A', 'B', 'C', 'D', 'K', 'F', 'S', 'U', 'L'].forEach(function (k) { OWN['uO' + k] = { value: new T.Vector4() }; });
  var WEAR0 = ['varying vec3 vON; uniform int uOwn; uniform sampler2D tOwn; uniform vec4 uOA, uOB, uOC, uOD, uOK, uOF, uOS, uOU, uOL; uniform float uOwnT;',
    'float oh(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }'].join('\n');
  var WEAR = ['if (vHit.x == uOwn && gOff == 0 && vCol.a < -0.5 && vDent.y >= 0.0) {',
    '  vec3 p = vPos.xyz, n = abs(vON), c = uOA.rgb, l3; float f = 1.0 - clamp(abs(dot(normalize(normal), normalize(vViewPosition))), 0.0, 1.0), z = p.z / uOD.x + 0.5, y = clamp((p.y - uOD.z) / (uOD.y - uOD.z), 0.0, 1.0), far = 1.0 - smoothstep(12.0, 34.0, length(vViewPosition)), e2 = 0.0;',
    '  vec2 q = n.x > max(n.y, n.z) ? p.zy : n.y > n.z ? p.zx : p.xy; c = mix(c, uOB.rgb, uOK.x * smoothstep(0.12, 0.85, f + uOK.y * sin(z * 6.2 + y * 2.2)));',
    '  if (uOF.z > 0.5) { float h = 0.7 + 0.045 * sin(p.z * 5.0 + uOwnT * 0.9) + 0.025 * sin(p.z * 11.0 - uOwnT * 0.7), hy = p.y / uOD.w, l = n.y > max(n.x, n.z) ? 1.0 : hy - h, w = fwidth(hy) + 0.01; c = mix(uOC.rgb * (0.75 + 0.5 * hy), c, smoothstep(-w, w, l)); c = mix(c, vec3(0.85), smoothstep(0.065 + w, 0.065 - w, abs(l - 0.03))); }',
    '  else c = mix(c, uOC.rgb, uOK.z * (1.0 - smoothstep(0.02, 0.62, y)));',
    '  if (uOK.w > 0.0) { vec2 g = q * 260.0; float s = oh(floor(g)); s = smoothstep(0.86, 1.0, s) * (0.35 + 0.65 * fract(s * 57.0 + f * 5.0)) * (1.0 - smoothstep(0.3, 1.0, max(fwidth(g.x), fwidth(g.y)))); c += (uOB.rgb * 0.5 + 0.1) * s * uOK.w; }',
    '  if (uOF.x > 0.5) { vec2 g = q * 11.0, i = floor(g); float s = oh(i), t = 0.55 + 0.45 * sin(uOwnT * 1.6 + s * 40.0), r = length(fract(g) - vec2(oh(i + 3.1), oh(i + 7.7)) * 0.6 - 0.2); totalEmissiveRadiance += vec3(0.8, 0.85, 1.0) * step(0.62, s) * t * smoothstep(0.07, 0.02, r) * far; }',
    '  float sweep = fract(uOwnT * 0.16) * 2.4 - 0.7, gl = exp(-pow(abs(z + y * 0.22 - sweep) * 9.0, 2.0)); if (uOF.y > 0.5) c += vec3(1.0, 0.8, 0.45) * gl * 0.25;',
    '  if (uOS.x >= 0.0) { metalnessFactor = uOS.x * (1.0 - cDirt); roughnessFactor = mix(uOS.y, 0.92, max(cGap, cDirt * 0.8)); }',
    '  if (uOL.x > 0.5) { vec2 uv = vec2(p.z / uOU.x + 0.5, 0.0); if (n.x > max(n.y, n.z)) uv.y = 1.0 - (uOU.y - p.y) / uOU.x; else { uv.y = 1.0 - (uOU.z + p.x) / uOU.x; if (n.z > n.y) uv.x = sign(vON.z) * (uOD.x * 0.5 - abs(p.y - uOD.w)) / uOU.x + 0.5; }',
    '    vec4 t = texture2D(tOwn, uv); l3 = pow(t.rgb / max(t.a, 0.01), vec3(2.2)); float br = smoothstep(0.22, 0.5, max(l3.r, max(l3.g, l3.b))); c = mix(c, l3, t.a); totalEmissiveRadiance += l3 * br * uOL.y * t.a * (0.10 + (uOF.w > 0.5 ? gl * 0.5 : 0.0)) * (1.0 - 0.8 * cDirt);',
    '    metalnessFactor = mix(metalnessFactor, uOL.z * br * 0.8, t.a); roughnessFactor = mix(roughnessFactor, 0.32 - uOL.z * br * 0.1, t.a); }',
    '  diffuseColor.rgb = mix(c * 0.72, vec3(0.125, 0.112, 0.094), cDirt * 0.72) * mix(1.0, 0.80, 1.0 - smoothstep(0.1, 0.9, vSurf.w)) * (1.0 - 0.94 * cGap); }'].join('\n');
  C.dressed = function () { return OWN.uOwn.value; };   // (its row: tests)
  C.dress = function (h, o) {
    if (!h || h.i < 0) { OWN.uOwn.value = -1; return; } var v = function (k, a) { OWN['uO' + k].value.set(a[0], a[1], a[2] || 0, a[3] || 0); }; OWN.uOwn.value = h.i; v('A', o.a); v('B', o.b); v('C', o.c); v('D', o.dim); v('K', o.k); v('F', o.fx); v('S', o.surf); v('U', o.uv); v('L', o.lay); OWN.tOwn.value = o.map || glyphs();
  };
  // the paint's bump from its gaps and dents: h is a height in metres
  var BUMP = 'vec3 bumped(vec3 n, vec3 vp, float h){ vec3 sx = dFdx(vp), sy = dFdy(vp), r1 = cross(sy, n), r2 = cross(n, sx); float d = dot(sx, r1); vec3 g = sign(d) * (dFdx(h) * r1 + dFdy(h) * r2); return normalize(abs(d) * n - g); }';
  function frag(sh, clear) {
    var q = RP.R.qname, mirror = q !== 'low' && RP.CityLight.MIRROR;
    sh.fragmentShader = FHEAD + '\n' + (clear ? '' : WEAR0 + '\nint gOff = 0, gKind = 0;\n') + OFF + '\n' + (clear ? '' : WAY + '\n') + HOLLOW + '\n' + BUMP + '\n' + sh.fragmentShader
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>' + (clear ? '\n { int off = vHit.y >> 4; if ((off & 48) > 0 && (offAt(vPos.xyz, int(texelFetch(tCar, ivec2(11, vHit.x), 0).x + 0.5), off) & off) > 8) discard; }' : '\n int nDent = vHit.y & 15; { int off = vHit.y >> 4; if (off > 0) { gKind = int(texelFetch(tCar, ivec2(11, vHit.x), 0).x + 0.5); int w = offAt(vPos.xyz, gKind, off & 63); if (off > 63) { if ((off & 63) != w) discard; if (off > 127) gOff = 64; } else { gOff = w & off; if (gOff > 8 && vPos.y > cutAt(gKind, 3).w - 0.02) discard; } } }'))
      .replace('#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>\n' + (mirror ? RP.Sky.GLSL + '\n' + RP.CityLight.MIRROR : ''))
      .replace('#include <color_fragment>', clear ? '#include <color_fragment>\n diffuseColor.rgb = vCol.rgb;' : ['#include <color_fragment>',
        '  { float w = max(fwidth(vSurf.w), 1e-4), g = vSurf.w * 0.012; cGap = clamp((0.17 - vSurf.w) / w + 0.5, 0.0, 1.0) * min(1.0, 0.7 / w); float soft = 1.0 - smoothstep(0.1, 0.9, vSurf.w);',
        '    vec3 lp = vPos.xyz; bool burnt = vDent.y < 0.0; float low = smoothstep(0.62, 0.12, lp.y), spat = cn(lp * vec3(9.0, 14.0, 9.0)) * 0.6 + cn(lp * 37.0) * 0.4; cDirt = vDent.y * clamp(low * 1.3 * (0.35 + spat) + 0.10 * spat * (1.0 - low) + (1.0 - vPos.w) * 0.35, 0.0, 1.0);',
        '    diffuseColor.rgb = vCol.rgb; if (vCol.a > 12.5 && vCol.a < 15.5) { cGap = 0.0; soft = 0.0; cDirt = vDent.y * 0.3 * spat; diffuseColor.rgb = mix(plateAt(vec2(vSurf.w, vPos.w), vCol.a, vCol.rgb), vec3(0.125, 0.112, 0.094), cDirt); } else if (vCol.a < 0.5 || vCol.a > 20.0) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.125, 0.112, 0.094), cDirt * 0.72); diffuseColor.rgb *= mix(1.0, 0.80, soft) * (1.0 - 0.94 * cGap);',
        // burnt out: bare metal, rusting in patches, soot above the windows and the wheels
        '    if (burnt) { float a = cn(lp * 5.0) * 0.65 + cn(lp * 19.0) * 0.35, b = cn(lp * 41.0); cDirt = 1.0; diffuseColor.rgb = mix(vec3(0.022, 0.019, 0.017), mix(vec3(0.062, 0.036, 0.024), vec3(0.085, 0.078, 0.072), smoothstep(0.35, 0.8, cn(lp * 3.1 + 7.0))), smoothstep(0.30, 0.85, a + (lp.y - 0.9) * 0.22)) * (0.8 + 0.4 * b) * (1.0 - 0.85 * cGap); }',
        // behind a bumper: a steel beam, foam and dark plastic; under the bonnet: the lid of an engine, hoses, a battery; the inside of a part is bare plastic or primer
        '    if (gOff > 0) { cDirt = 0.35; cGap = 0.0; float n = cn(lp * 9.0), m = cn(lp * 31.0); vec3 c = vec3(0.016, 0.017, 0.018) * (0.6 + 0.8 * m); if (gOff == 64) c = vec3(0.030, 0.031, 0.033) * (0.7 + 0.6 * m) * (0.75 + 0.25 * step(0.12, abs(fract(lp.x * 2.6) - 0.5))); else if (gOff < 3) { vec4 ca = cutAt(gKind, 0); float y0 = (gOff == 1 ? ca.y : ca.w) - 0.13, b = smoothstep(0.065, 0.055, abs(lp.y - y0)); c = mix(c, vec3(0.16, 0.165, 0.17) * (0.75 + 0.35 * m), b * step(abs(lp.x), 0.72)); }',
        // the open boot: carpet, a bag and the lip; a doorway: `doorway` looks into the cabin
        '      else if (gOff == 8) { vec4 cc = cutAt(gKind, 2); c = vec3(0.020, 0.020, 0.021) * (0.55 + 0.7 * m); vec2 q = vec2(lp.x / cc.z, cc.x - lp.z); c = mix(c, vec3(0.055, 0.040, 0.026) * (0.7 + 0.5 * n), step(abs(q.x - 0.35), 0.28) * step(abs(q.y - 0.35), 0.17)); c = mix(c, vec3(0.05), step(0.93, abs(q.x))); }',
        '      else if (gOff > 8) c = doorway(lp, -vViewPosition, c);',
        '      else { vec4 cb = cutAt(gKind, 1); vec2 q = vec2(lp.x / cb.z, (lp.z - cb.x) / (cb.y - cb.x)); float e = step(abs(q.x), 0.52) * step(abs(q.y - 0.50), 0.26), r = step(0.18, abs(fract(q.x * 5.0) - 0.5)); c *= 0.5 + n; c = mix(c, vec3(0.045, 0.047, 0.050) * (0.55 + 0.6 * r), e); c = mix(c, vec3(0.10, 0.012, 0.010), step(abs(q.x - 0.78), 0.05) * step(abs(q.y - 0.30), 0.05)); c = mix(c, vec3(0.022, 0.024, 0.03), step(abs(q.x - 0.74), 0.17) * step(abs(q.y - 0.58), 0.13)); c = mix(c, vec3(0.14), step(abs(q.y - 0.93), 0.035) * step(abs(q.x), 0.9)); }',
        '      diffuseColor.rgb = c; } }'].join('\n'))
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(vSurf.x, 0.92, ' + (clear ? '0.0' : 'max(cGap, cDirt * 0.8)') + ');')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vSurf.y' + (clear ? '' : ' * (1.0 - 0.8 * cDirt)') + ';' + (clear ? '' : ' if (gOff > 0) { metalnessFactor = 0.0; roughnessFactor = 0.78; }'))
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + (clear ? '' : '  { float s = vCol.a > 12.5 && vCol.a < 15.5 ? 1.0 : clamp(vSurf.w, 0.0, 1.0); float h = -0.0016 * (1.0 - s) * (1.0 - s) * (1.0 - s); if (nDent > 0 && s > 0.0) h += hollow(vPos.xyz, vHit.x, nDent) + 0.006 * vDent.x * (cn(vPos.xyz * 21.0) + 0.5 * cn(vPos.xyz * 47.0)); if (s < 1.0 || nDent > 0) normal = bumped(normal, -vViewPosition, h); }'))
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>' + (clear ? '' : '\n' + WEAR))
      .replace('#include <clearcoat_normal_fragment_begin>', '#include <clearcoat_normal_fragment_begin>\n#ifdef USE_CLEARCOAT\n clearcoatNormal = normal;\n#endif')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += ' + (clear ? 'vGlow' : 'gOff > 0 ? vec3(0.0) : vGlow') + ';')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>' + (clear ? '' : '\n material.clearcoat = vSurf.z * (1.0 - cGap) * (1.0 - 0.85 * cDirt) * (1.0 - 0.5 * vDent.x); if (gOff > 0) material.clearcoat = 0.0;'))
      .replace('#include <lights_fragment_maps>', ['#include <lights_fragment_maps>',
        '  { float ao = vCol.a > 12.5 && vCol.a < 15.5 ? 0.8 : vPos.w; vec3 wr = inverseTransformDirection(reflect(-geometryViewDir, geometryNormal), viewMatrix), wp = cameraPosition + vFogDir;',
        mirror ? '    if (vSurf.x < 0.2 || vSurf.z > 0.05) { vec3 mc = cityMirror(wp, wr, 0.0) * 0.92; ' + (clear ? '' : 'if (vSurf.z > 0.05) clearcoatRadiance = mc * 1.5;') + ' if (vSurf.x < 0.2) radiance = mix(mc, radiance, vSurf.x * 4.0); }' : '',
        '    irradiance *= ao; iblIrradiance *= ao; float so = clamp(ao * 1.35 - 0.12 + max(0.0, wr.y) * 0.25, 0.0, 1.0); radiance *= so; ' + (clear ? '' : 'clearcoatRadiance *= so; ') + '}'].join('\n'));
    if (mirror) sh.fragmentShader = '#define MIRROR_N ' + (q === 'high' ? 7 : 5) + '\n#define MIRROR_K ' + (q === 'high' ? '1.75' : '2.1') + '\n' + sh.fragmentShader;
  }
  var _gl = null; function glyphs() {   // 24 letters side by side
    if (_gl) return _gl; var c = document.createElement('canvas'), x = c.getContext('2d'), S = '0123456789BCDHJLMPRTVXYZ', i; c.width = 960; c.height = 64; x.fillStyle = '#000'; x.fillRect(0, 0, 960, 64); x.fillStyle = '#fff'; x.font = 'bold 74px Arial, Helvetica, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
    for (i = 0; i < 24; i++) { x.save(); x.translate(i * 40 + 20, 59); x.scale(Math.min(0.66, 32 / x.measureText(S[i]).width), 1); x.fillText(S[i], 0, 0); x.restore(); } _gl = new T.CanvasTexture(c); _gl.generateMipmaps = true; _gl.minFilter = T.LinearMipmapLinearFilter; return _gl;
  }
  // is this place on the car's skin on its open door? uDoorA: side (1 left, -1 right), how far out the skin begins below and above the belt, the belt
  var CUT = ['uniform vec4 uDoorA; uniform vec3 uDoorB; uniform vec2 uDoorP[14]; uniform int uDoorN, uPart;', 'int inDoor(vec3 p){ float x = p.x * uDoorA.x; if (x < mix(uDoorA.y, uDoorA.z, clamp((p.y - uDoorA.w) / (uDoorB.z - uDoorA.w), 0.0, 1.0))) return 0; if (x > uDoorB.x) return abs(p.z - uDoorB.y) < 0.5 ? 1 : 0; bool k = false; vec2 q = p.zy; int j = uDoorN - 1;',
    ' for (int i = 0; i < 14; i++) { if (i >= uDoorN) break; vec2 a = uDoorP[i], b = uDoorP[j]; if ((a.y > q.y) != (b.y > q.y) && q.x < (b.x - a.x) * (q.y - a.y) / (b.y - a.y) + a.x) k = !k; j = i; } return k ? 1 : 0; }\n'].join('\n');
  // (solo: one car drawn by itself, by its row, in two parts, with a door open and the door: js/doors.js says which part and where the door is)
  function material(clear, solo) {
    var m = new T.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.5, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.035, specularIntensity: clear ? 1 : 0.5 }); m.name = clear ? 'car-glass' : 'car';
    if (clear) { m.transparent = true; m.depthWrite = false; m.clearcoat = 0; m.premultipliedAlpha = true; }
    m.onBeforeCompile = function (sh) {
      Object.assign(sh.uniforms, RP.Sky.U, { tCut: { value: tCut }, tCar: { value: tCar }, tMat: { value: tMat }, tGlyph: { value: glyphs() }, uNight: RP.nightU }, clear ? null : OWN, clear ? null : { uOwnT: RP.windU }); vert(sh, clear); frag(sh, clear);
      // glass: what it mirrors is added over the car behind it, and it hides as much as it is dark. The shade on the road is only dark
      if (clear) sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', [
        '  float c1 = clamp(abs(dot(geometryNormal, geometryViewDir)), 0.0, 1.0), fr = 0.04 + 0.96 * pow(1.0 - c1, 5.0), kind = vCol.a, al;',
        '  if (kind > 22.5) { gl_FragColor = vec4(0.0, 0.0, 0.0, vPos.w * vPos.w); }',
        '  else { al = kind > 21.5 ? 0.62 : kind > 20.5 ? 0.06 : vSurf.y; vec3 sp = totalSpecular + vec3(0.0); vec3 body = totalDiffuse * al; al = al + (1.0 - al) * fr; if (kind > 21.5) body *= 1.5; gl_FragColor = vec4(body + sp, clamp(al, 0.0, 1.0)); }'].join('\n'))
        .replace('float metalnessFactor = vSurf.y;', 'float metalnessFactor = 0.0;').replace('#include <premultiplied_alpha_fragment>', '')
        // (what is added is the glass's own share only: Low's tone curve lifts black to a dark blue and the haze lies over all of a thing, so both go by how much it hides. Unshared, the shade under a car shone violet at night)
        .replace('#include <tonemapping_fragment>', '#include <tonemapping_fragment>\n#if defined( TONE_MAPPING )\n  gl_FragColor.rgb = kind > 22.5 ? vec3(0.0) : max(gl_FragColor.rgb - toneMapping(vec3(0.0)) * (1.0 - gl_FragColor.a), 0.0);\n#endif')
        .replace('#include <fog_fragment>', T.ShaderChunk.fog_fragment.replace('fCol, hazeOver', 'fCol * gl_FragColor.a, hazeOver'));
      if (solo) { Object.assign(sh.uniforms, solo); sh.vertexShader = 'uniform int uRow;\n' + sh.vertexShader.replace('int(getIndirectIndex(gl_DrawID))', 'uRow'); sh.fragmentShader = CUT + sh.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n if (inDoor(vPos.xyz) != uPart) discard;'); }
    };
    m.customProgramCacheKey = function () { return 'gbcar-' + (clear ? 'c' : 'o') + (solo ? 's' : '') + RP.R.qname; }; return m;
  }

  // ------------------------------------------------------------------ the pool
  C.init = function () {
    addSkins(); var men = {}; ['car', 'motorbike', 'ebike', 'scooter'].forEach(function (k) { men[k] = []; for (var i = 0; i < SIX; i++) men[k].push(figure(i, RIDERS[k])); });
    var q = RP.R.qname, no = 0, io = 0, nc = 0, ic = 0, ns = 0, is = 0, k, i; N = MAX[q]; REACH = C.REACH[q] || REACH.medium;
    for (k in C.kinds) C.kinds[k].geo.forEach(function (g, i) { if (i < 8 && i % 2) { nc += g[0]; ic += g[1]; } else { no += g[0]; io += g[1]; } if (i === 4 || i === 6) { ns += g[0]; is += g[1]; } }); no += Object.keys(C.kinds).length * 520; io += Object.keys(C.kinds).length * 780; for (k in men) men[k].forEach(function (g) { no += g.attributes.position.count; io += g.index.count; }); no += RIDE[0] + 3; io += RIDE[1] + 3; nc += 3; ic += 3; ns += 3; is += 3;
    car = new Float32Array(N * ROW * 4); tCar = new T.DataTexture(car, ROW, N, T.RGBAFormat, T.FloatType); tCar.needsUpdate = true;
    cutting(); var mt = new Float32Array(C.mats.length * 8); C.mats.forEach(function (m, j) { var c = RP.col(m[1]); mt.set([c.r, c.g, c.b, m[2], m[3] ? 1 : 0, m[4], m[5], 0], j * 8); if (m[5] >= 20) mt[j * 8 + 4] = m[4]; }); tMat = new T.DataTexture(mt, 2, C.mats.length, T.RGBAFormat, T.FloatType); tMat.needsUpdate = true;
    O = new T.BatchedMesh(N, no, io, material(false)); G = new T.BatchedMesh(N, nc, ic, material(true)); [O, G].forEach(function (b) { b.sortObjects = false; b.frustumCulled = false; b.receiveShadow = true; }); O.name = 'cars'; G.name = 'cars glass'; G.renderOrder = 2; G.receiveShadow = true;
    if (RP.R.q.shadow) { S = new T.BatchedMesh(160, ns, is, new T.MeshBasicMaterial()); S.sortObjects = false; S.frustumCulled = false; S.castShadow = true; S.layers.set(2); S.name = 'cars shade'; }
    var nil = [O, G, S].map(function (b) { return b && b.addGeometry(speck(b !== S)); });   // (what an empty place stands for: the first cars may still be on their way)
    togo = Object.keys(C.kinds).length; for (k in C.kinds) if (C.kinds[k].raw) build(k);
    for (k in men) WHO[k] = men[k].map(function (g) { return O.addGeometry(g); });
    RP.R.scene.add(O); RP.R.scene.add(G); if (S) RP.R.scene.add(S); C.ready = true; C.O = O; C.G = G;
    // opaque and clear instances are taken in step, so one row of tCar serves both
    for (i = N - 1; i >= 0; i--) free.push(i); for (i = 0; i < N; i++) { O.addInstance(nil[0]); G.addInstance(nil[1]); O.setVisibleAt(i, false); G.setVisibleAt(i, false); }
    if (S) for (i = 0; i < 160; i++) { S.addInstance(nil[2]); S.setVisibleAt(i, false); freeS.push(i); }
  };
  function speck(aux) { var g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Int16Array(9), 3, true)); g.setAttribute('normal', new T.BufferAttribute(new Int16Array(9), 3, true)); if (aux) g.setAttribute('aux', new T.BufferAttribute(new Uint8Array(12), 4, false)); g.setIndex(new T.BufferAttribute(new Uint16Array([0, 1, 2]), 1)); return g; }
  function build(k) {   // (s: what throws its shadow: level 2, and from 4 m away level 3)
    var L = shapes(k), D = { o: [], c: [], w: [], s: null }, i; for (i = 0; i < 4; i++) { D.o.push(O.addGeometry(L[i * 2])); D.c.push(G.addGeometry(L[i * 2 + 1])); } for (i = 8; i < 10; i++) D.w.push(O.addGeometry(L[i]));
    D.far = C.kinds[k].wheelAt.length < 4 ? D.o[3] : O.addGeometry(shell(C.kinds[k], L[4], L[5], 11)); D.dot = D.far === D.o[3] ? D.far : O.addGeometry(shell(C.kinds[k], L[4], L[5], 5)); if (S) D.s = [4, 6].map(function (i) { L[i].deleteAttribute('aux'); return S.addGeometry(L[i]); }); 
    if (LOADS[k]) CROWD[k] = LOADS[k].map(function (n, i) { return [1, 0].map(function (near) { var g = busload(k, n, 77 + i * 13, near), id = O.addGeometry(g); g.dispose(); return id; }); });
    // (what js/scars.js looks for a bullet's place in: levels 1 and 2 as they came, 4 MB for all of them)
    D.skin = [2, 4].map(function (i) { return { P: L[i].attributes.position.array, X: L[i].index.array }; });
    L.forEach(function (g) { g.dispose(); }); GEO[k] = D; if (--togo === 0) slim();
  }
  // Every kind is in: the graphics card has the numbers, so the page's own copy of them (some 50 MB) can go. Not before: a kind that comes in is
  // written into it. An empty list stays instead of null: three asks it how wide an index is
  function slim() {
    function gone() { this.array = new this.array.constructor(0); this.onUploadCallback = function () {}; }
    [O, G, S].forEach(function (b) { if (!b) return; var g = b.geometry, k; for (k in g.attributes) { g.attributes[k].onUpload(gone); g.attributes[k].needsUpdate = true; } g.index.onUpload(gone); g.index.needsUpdate = true; }); C.slim = true;
  }
  // the bodywork of h as numbers (1 / 4096 m): { P: places, X: triangles }; the level shown or the one next to it. null for a shell
  C.skin = function (h) { var D = GEO[h.kind]; return D && h.lvl < 3 ? D.skin[h.lvl < 2 ? 0 : 1] : null; };
  var freeS = [];
  function row(i, k, a, b, c, d) { var o = (i * ROW + k) * 4; car[o] = a; car[o + 1] = b; car[o + 2] = c; car[o + 3] = d; tCar.needsUpdate = true; }
  C.haul = [];   // the vans and box trucks among them: js/livery.js paints a firm's name on their sides
  C.add = function (kind, hex, num) {
    var want = null; if (!GEO[kind]) { if (!C.kinds[kind]) return null; RP.sys.need('car:' + kind); want = kind; kind = C.stand(kind); } if (!kind || free.length < 6) return null; var h = { want: want, kind: kind, K: C.kinds[kind], hex: hex, num: num == null ? Math.random() * 65535 | 0 : num, i: free.pop(), w: null, s: -1, lvl: 4, who: -1, p: -1, ride: -1, r: -1, m: new T.Matrix4(), dents: 0, bits: 0, dirty: 0.25, steer: 0, turn: 0, lift: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], l: new Float32Array(10) };
    if (kind === 'van' || kind === 'boxtruck') C.haul.push(h); C.count++; for (var k = 0; k < ROW; k++) row(h.i, k, 0, 0, 0, 0); paint(h); return h;
  };
  function paint(h) { var c = RP.col(h.hex || '#888888'), a = h.num + M.clamp(h.dirty, 0, 0.98); c.r *= 0.72; c.g *= 0.72; c.b *= 0.72; /* half of what lacquered paint gives back is the sky's */ row(h.i, 0, c.r, c.g, c.b, a); if (h.w) h.w.forEach(function (i) { row(i, 0, c.r, c.g, c.b, a); }); }
  C.color = function (h, hex) { h.hex = hex; paint(h); }; C.dirt = function (h, d) { h.dirty = d; paint(h); };
  C.left = function () { return free.length; };   // places left. Parked cars leave the last KEPT to what drives: a car without a place is not drawn
  C.KEPT = 160;
  C.free = function (h) { if (!h || h.i < 0) return; var q = C.haul.indexOf(h); if (q >= 0) C.haul.splice(q, 1); C.lod(h, 4); free.push(h.i); h.i = -1; C.count--; };
  // through a scope a car a hundred metres off fills the picture like one at twenty: it is as near as it looks, but no nearer than level 2 (no wheels
  // or shade of its own, which are few), and none is drawn that wouldn't be without it: the places in the pool are counted)
  C.view = function () { var c = RP.R.camera; return M.clamp(Math.tan(c.fov * Math.PI / 360) / 0.6, 0.15, 1); };
  C.lodAt = function (d, was) { var l = level(d, was), z = l > 2 && l < 4 ? C.view() : 1; return z < 0.85 ? Math.max(2, level(d * z, was)) : l; };
  function level(d, was) { var i = 0; for (; i < 4; i++) if (d < REACH[i] * (was <= i ? 1.08 : 1)) return i < 3 || d < FAR[RP.R.qname] * (was <= 3 ? 1.06 : 1) ? i : d < DOT * (RP.R.qname === 'high' ? 2 : 1) * (was <= 3.25 ? 1.06 : 1) ? 3.25 : 3.5; return 4; }
  // for js/doors.js: a car out of the pool's hands for a moment (its wheels and its driver stay), a shape of it as a mesh of its own (the same numbers
  // on the graphics card), and the car's stuff for such a mesh
  C.solo = function (h, on) { h.solo = on; if (h.i >= 0) { O.setVisibleAt(h.i, h.lvl < 4 && !on); G.setVisibleAt(h.i, h.lvl <= 3 && !on); } };
  C.piece = function (h, clear) { var b = clear ? G : O, D = GEO[h.kind], r = b.getGeometryRangeAt((clear ? D.c : D.o)[0]), g = new T.BufferGeometry(); for (var k in b.geometry.attributes) g.setAttribute(k, b.geometry.attributes[k]); g.setIndex(b.geometry.index); g.setDrawRange(r.start, r.count); g.boundingSphere = new T.Sphere(new T.Vector3(), 3 / SC); return g; };
  C.stuff = function (clear, solo) { return material(clear, solo); }; C.SC = SC; C.skinOf = function (kind) { return GEO[kind] && GEO[kind].skin[0]; };
  C.lod = function (h, l) {
    if (h.lvl === l) return; h.lvl = l; var D = GEO[h.kind], on = l < 4, k; if (on) { O.setGeometryIdAt(h.i, l === 3.5 ? D.dot : l > 3 ? D.far : D.o[l]); if (l <= 3) G.setGeometryIdAt(h.i, D.c[l]); } O.setVisibleAt(h.i, on && !h.solo); G.setVisibleAt(h.i, l <= 3 && !h.solo);
    if (l < 2) {   // wheels of its own, near enough to see them turn
      if (!h.w && free.length > h.K.wheelAt.length) { h.w = h.K.wheelAt.map(function () { var i = free.pop(); O.setVisibleAt(i, true); for (k = 0; k < ROW; k++) row(i, k, 0, 0, 0, 0); return i; }); paint(h); }
      if (h.w) h.w.forEach(function (i) { O.setGeometryIdAt(i, D.w[l]); });
    } else if (h.w) { h.w.forEach(function (i) { O.setVisibleAt(i, false); free.push(i); }); h.w = null; }
    if (S) { if (l < 2) { if (h.s < 0 && freeS.length) { h.s = freeS.pop(); S.setVisibleAt(h.s, true); } if (h.s >= 0) S.setGeometryIdAt(h.s, D.s[l]); } else if (l >= 2 && h.s >= 0) { S.setVisibleAt(h.s, false); freeS.push(h.s); h.s = -1; } }
    if (h.who >= 0) seatOf(h, l); if (h.ride >= 0) crowdOf(h, l); if (on) place(h);
  };
  var _m = new T.Matrix4(), _m2 = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler(), _p = new T.Vector3(), _s = new T.Vector3(SC, SC, SC), ONE = new T.Vector3(1, 1, 1), _r3 = new T.Vector3();
  function place(h) {   // (h.m: without the scale of the stored numbers)
    _m.copy(h.m).scale(_s); O.setMatrixAt(h.i, _m); G.setMatrixAt(h.i, _m); if (h.s >= 0) { S.setMatrixAt(h.s, _m); S._matricesTexture.needsUpdate = true; }
    O._matricesTexture.needsUpdate = G._matricesTexture.needsUpdate = true; if (h.r >= 0) O.setMatrixAt(h.r, _m); if (h.w) rims(h);
    if (h.p >= 0) { var se = h.K.seat, R2 = RIDERS[h.kind]; _m2.makeTranslation(R2 ? 0 : se[0], R2 ? R2.hip : se[1] - (SUNK[h.kind] || 0), se[2]); _m.multiplyMatrices(h.m, _m2).scale(_s); O.setMatrixAt(h.p, _m); }
  }
  // a helicopter's two rotors are one shape that turns round x: lying flat on the mast, and small and faster on the tail
  function rotors(h, W) { for (var k = 0; k < h.w.length; k++) { var a = W[k], s = SC * a[3]; if (a[4]) { _e.set(h.turn % 6.2832, 0, Math.PI / 2, 'ZYX'); } else _e.set((h.turn * 5.3) % 6.2832, 0, 0, 'YXZ'); _m2.compose(_p.set(a[0], a[1], a[2]), _q.setFromEuler(_e), _r3.set(s, s, s)); _m.multiplyMatrices(h.m, _m2); O.setMatrixAt(h.w[k], _m); } }
  function rims(h) {
    var W = h.K.wheelAt; if (h.K.air) return rotors(h, W); for (var k = 0; k < h.w.length; k++) { var a = W[k], r = a[0] < 0; _e.set(r ? -h.turn : h.turn, (a[2] > 0.3 ? h.steer * (a[3] == null ? 1 : a[3]) : 0) + (r ? Math.PI : 0), 0, 'YXZ'); _m2.compose(_p.set(a[0], a[1] + h.lift[k], a[2]), _q.setFromEuler(_e), _s); _m.multiplyMatrices(h.m, _m2); O.setMatrixAt(h.w[k], _m); }
  }
  C.put = function (h, x, y, z, yaw, pitch, roll) { h.m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(pitch || 0, yaw, roll || 0, 'YXZ')), ONE); if (h.lvl < 4) place(h); };
  C.wheels = function (h, steer, turn, lift) { h.steer = steer; h.turn = turn; if (lift) for (var i = 0; i < lift.length; i++) h.lift[i] = lift[i]; };   // (before put)
  var LN = { head: 0, tail: 1, brake: 2, reverse: 3, left: 4, right: 5, inside: 6 /* 2: a bus lit inside at night */, sign: 7, red: 8, blue: 9 };
  C.lamps = function (h, o) { var ch = false; for (var k in o) { var i = LN[k]; if (i != null && h.l[i] !== o[k]) { h.l[i] = o[k]; ch = true; } } if (!ch) return; var l = h.l; row(h.i, 1, l[0], l[1], l[2], l[3]); row(h.i, 2, l[4], l[5], l[6], l[7]); if (h.r >= 0) row(h.r, 2, 0, 0, l[6], 0); row(h.i, 3, l[8], l[9], h.bits, h.dents); };
  // parts come off (js/loose.js): which are gone is in the broken bits from 1 << 10 on (4: the cuts are there too). piece: the part w itself, two places in the pool
  function cuts(i, K) { row(i, 11, K.cut || 0, 0, 0, 0); }
  function cutting() {   // tCut, once
    var N = Object.keys(C.kinds), a = new Float32Array(N.length * 36); N.forEach(function (k, i) {
      var K = C.kinds[k], L = K.loose; K.cut = i; if (!L) return; var b = L.b || [9, 9, 0.1, 9], t = L.t || [-99, 99, 0], o = i * 36, W = K.W / 2, D = K.door, be = K.belt || K.H * 0.66, j; a.set([L.f[0], L.f[1], L.r[0], L.r[1], b[0], b[1], b[2], b[3], t[0], t[1], t[2], W + 0.02], o);
      if (D && D.length <= 10) { a.set([W * 0.74, W * 0.5, K.seat ? K.seat[2] : 0, be], o + 12); for (j = 0; j < 10; j++) { var p = D[Math.min(j, D.length - 1)]; a[o + 16 + j * 2] = p[0]; a[o + 17 + j * 2] = p[1]; } }
    }); tCut = new T.DataTexture(a, 9, N.length, T.RGBAFormat, T.FloatType); tCut.needsUpdate = true;
  }
  C.OFF = 10; C.pieceOf = function (h, w) {
    if (!h || h.i < 0 || !h.K.loose || free.length < C.KEPT) return null; var P = { i: free.pop(), j: free.pop(), kind: h.kind, w: w, lvl: -1 }; [P.i, P.j].forEach(function (i, n) { for (var k = 0; k < 10; k++) { var o = (h.i * ROW + k) * 4; row(i, k, car[o], car[o + 1], car[o + 2], car[o + 3]); } row(i, 1, 0, 0, 0, 0); row(i, 2, 0, 0, 0, 0); cuts(i, h.K); var w1 = n && w > 8 ? 48 - w : w; row(i, 3, 0, 0, (w1 | 64 | (n ? 128 : 0)) << 10 | h.bits & 1023, Math.min(6, h.dents)); O.setMatrixAt(i, _m.makeScale(0, 0, 0)); }); return P;
  };
  C.piecePut = function (P, m, d) {   // m: where the whole car would stand for the part to be there
    var l = d < 12 ? 1 : d < 40 ? 2 : d < 90 ? 3 : 4; if (l !== P.lvl) { P.lvl = l; var D = GEO[P.kind]; [P.i, P.j].forEach(function (i, n) { if (l < 4) O.setGeometryIdAt(i, D.o[l]); O.setVisibleAt(i, l < (n ? 3 : 4)); }); } if (l > 3) return;
    _m.copy(m).scale(_s); O.setMatrixAt(P.i, _m); _s.x = -SC; _m.copy(m).scale(_s); _s.x = SC; O.setMatrixAt(P.j, _m); O._matricesTexture.needsUpdate = true;
  };
  C.pieceFree = function (P) { [P.i, P.j].forEach(function (i) { O.setVisibleAt(i, false); free.push(i); }); P.i = -1; };
  C.broken = function (h, bits) { if (bits >> 10 && !(h.bits >> 10) && h.K.loose) { if (h.dent && h.dent.length > 6) { h.dent.length = 6; h.dents = 6; } cuts(h.i, h.K); } h.bits = bits; row(h.i, 3, h.l[8], h.l[9], bits, h.dents); };
  C.dent = function (h, x, y, z, depth, dir) {
    var D = h.dent = h.dent || [], i, best = -1, bd = 0.35; for (i = 0; i < D.length; i++) { var d = Math.hypot(D[i][0] - x, D[i][1] - y, D[i][2] - z); if (d < bd && D[i][4] === dir) { bd = d; best = i; } }
    if (best >= 0) D[best][3] = Math.min(0.34, D[best][3] + depth * 0.6); else if (D.length < (h.bits >> 10 ? 6 : 8)) { D.push([x, y, z, Math.min(0.34, depth), dir]); best = D.length - 1; } else { best = 0; for (i = 1; i < D.length; i++) if (D[i][3] < D[best][3]) best = i; if (depth <= D[best][3]) return; D[best] = [x, y, z, Math.min(0.34, depth), dir]; }
    h.dents = D.length; var q = D[best]; row(h.i, 4 + best, q[0], q[1], q[2], q[4] + q[3]); row(h.i, 3, h.l[8], h.l[9], h.bits, h.dents);
  };
  C.mend = function (h) { h.dent = []; h.dents = 0; h.bits = 0; row(h.i, 3, h.l[8], h.l[9], 0, 0); };
  // (names older parts still ask for)
  C.parked = function () { return []; }; C.finish = C.stream = C.clear = function () {}; C.SPEC = {};
  RP.sys.add('cars', { order: 29, load: C.load, init: C.init });
})();
