/*
 * What lies in the East River before Midtown: the memorial park on Roosevelt Island's tip (Louis Kahn's drawings of 1974, built 2012), the roofless
 * hospital of 1856 behind it, the lawns of the park to its north, and U Thant's islet with its arch and its light. Places and heights: the laser
 * scan of 2017 and the government's flight of 2024. The City's flat ground lies under all of it at 0.15.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, PI = Math.PI, Y = 0.4;
  S('isGranite', { kind: 0, tex: 'stone', wall: '#b0aea7', jw: 3.6, jh: 1.8, rough: 0.7 }); S('isPave', { wall: '#a19e96', jw: 0, jh: 0 }, 'isGranite'); S('isLawn', { kind: 0, tex: 'stucco', wall: '#4a5c37', rough: 1 }); S('isRocks', { kind: 0, tex: 'stone', wall: '#77736b', jw: 1.3, jh: 0.9, rough: 0.95 });
  S('isRuin', { kind: 1, tex: 'stone', wall: '#8d8b85', jw: 0.9, jh: 0.45, bay: 3.4, fh: 3.9, w: 1.25, h: 2.4, sill: 0.9, px: 1, py: 1, fr: 0.01, mu: '#2a2b2a', dep: 0.6, bl: 0, lit: 0, e: 1.2 }); S('isRuinP', { kind: 0 }, 'isRuin'); S('isIn', { kind: 0, tex: 'stone', wall: '#5b5a56', jw: 0.9, jh: 0.45 });
  S('isGuano', { kind: 0, tex: 'stucco', wall: '#9d988b', rough: 1 }); S('isSteel', { kind: 0, tex: 'stucco', wall: '#6b6f70', rough: 0.6 });
  // the lawn between the lindens falls from the top of the stairs (z -380) to the forecourt
  function rise(z) { return z < -380 ? Y : z > -262 ? Y : 3.7 - (z + 380) / 118 * 2.9; }

  L.add('riverMemorial', { x: 2238, z: -300, near: 0, seen: 4500, shell: function (k) {
    var P = L.wound([2213, -401, 2291, -391, 2263, -300, 2241, -216, 2222, -216, 2215, -300]), Q = L.wound([2204, -404, 2300, -396, 2276, -300, 2254, -212, 2210, -212, 2204, -300]), i, n = P.length;
    k.prism(P, -3, Y + 0.5, 'isGranite', { top: null }); k.cap(P, Y, 'isPave'); for (i = 0; i < n; i += 2) { var j = (i + 2) % n; k.quad([Q[j], -3, Q[j + 1]], [Q[i], -3, Q[i + 1]], [P[i], Y, P[i + 1]], [P[j], Y, P[j + 1]], 'isRocks', { plain: true }); }
    // the stairs, as wide as the lawn, and the lawn, its sides held by granite
    for (i = 0; i < 9; i++) { var z = -391 + i * 1.2, y = Y + (i + 1) * 0.37; k.quad([2271.5, y, z + 1.2], [2272, y, z], [2222.5, y, z - 5], [2223, y, z - 3.8], 'isPave', { plain: true }); k.quad([2272, y - 0.37, z], [2222.5, y - 0.37, z - 5], [2222.5, y, z - 5], [2272, y, z], 'isGranite', { plain: true }); }
    var a = [2223, 3.7, -384], b = [2271, 3.7, -379.5], c = [2246.5, 0.8, -262], d = [2225.5, 0.8, -262]; for (i = 0; i < 20; i++) { var s0 = -382 + i * 6, f = (i + 0.5) / 20, l0 = 2223 + 2.5 * f, r0 = 2271 - 24.5 * f; k.solid((l0 + r0) / 2, s0 + 3, (r0 - l0) / 2, 3.02, -1, 3.7 - 2.9 * f); } for (i = 0; i < 18; i++) { s0 = -398 + i * 10.1; f = s0 + 5 < -300 ? (s0 + 103 + 300) / 98 : 0; var g = s0 + 5 < -300 ? 0 : (s0 + 305) / 84; l0 = 2215 - 2 * (1 - f) * (g ? 0 : 1) + 7 * g; r0 = g ? 2263 - 22 * g : 2291 - 28 * f; k.solid((l0 + r0) / 2, s0 + 5, (r0 - l0) / 2, 5.06, -1, Y); }
    for (i = 0; i < 9; i++) k.solid(2247.2, -392.9 + i * 1.2 + 0.7, 24.6, 0.75, -1, Y + (i + 1) * 0.37, -0.1); k.poly([a, d, c, b], 'isLawn'); k.quad([d[0], Y, d[2]], [a[0], Y, a[2]], a, d, 'isGranite', { plain: true }); k.quad([b[0], Y, b[2]], [c[0], Y, c[2]], c, b, 'isGranite', { plain: true }); k.quad([c[0], Y, c[2]], [d[0], Y, d[2]], d, c, 'isGranite', { plain: true });
    // the room at the end: blocks 3.7 m high on three sides, open down the river; before it the niche for the portrait
    var room = function (x, z, hx, hz) { k.solid(2226 + x * Math.cos(-0.1) + z * Math.sin(-0.1), -200.5 - x * Math.sin(-0.1) + z * Math.cos(-0.1), hx, hz, 0, 3.9, -0.1); }; room(-10.4, -0.8, 0.95, 10.4); room(10.4, -0.8, 0.95, 10.4); room(-7.2, -11.4, 2.5, 0.9); room(7.2, -11.4, 2.5, 0.9); room(1.2, -12.9, 1.8, 0.95); k.solid(2226, -200.5, 11.5, 12.5, -1, Y, -0.1);
    k.at(2226, -200.5, -0.1); k.box(0, 0, 23, 25, -4, Y, 'isGranite', { plain: true }); [-1, 1].forEach(function (s) { for (var m = 0; m < 6; m++) k.box(s * 10.4, -9.6 + m * 3.5, 1.9, 3.35, Y, 3.9, 'isGranite', { plain: true }); k.box(s * 7.2, -11.4, 5, 1.8, Y, 3.9, 'isGranite', { plain: true }); }); k.at(2228.5, -213.4, -0.1); k.box(0, 0, 3.6, 1.9, Y, 3.9, 'isGranite', { plain: true }); k.at();
  } });

  // the smallpox hospital: walls of grey gneiss without a roof, battlements, ivy; the wings came fifty years later
  L.add('islandRuin', { x: 2257, z: -453, near: 0, seen: 4500, cut: [[2257, -453]], shell: function (k) {
    var P = L.wound([2278.9, -476.6, 2277.3, -465.9, 2264.2, -467.8, 2259.7, -437.4, 2273.0, -435.4, 2271.5, -425.0, 2238.6, -429.8, 2240.2, -440.5, 2246.2, -439.6, 2250.6, -469.8, 2244.7, -470.7, 2246.3, -481.4]), Q = [], n = P.length / 2, i, H = 10.4;
    for (i = 0; i < n; i++) { var a = (i + n - 1) % n, b = (i + 1) % n, ux = P[i * 2] - P[a * 2], uz = P[i * 2 + 1] - P[a * 2 + 1], vx = P[b * 2] - P[i * 2], vz = P[b * 2 + 1] - P[i * 2 + 1], l = Math.hypot(ux, uz), m = Math.hypot(vx, vz), c = 1 + (ux * vx + uz * vz) / l / m; Q.push(P[i * 2] + (-uz / l - vz / m) / c * 0.7, P[i * 2 + 1] + (ux / l + vx / m) / c * 0.7); }
    k.cap(L.wound([2230, -482, 2289, -474, 2281, -418, 2226, -424]), Y, 'isLawn'); k.solid(2257, -450, 27, 26, -1, Y, 0.14); k.prism(P, 0, H, 'isRuin', { top: null }); for (i = 0; i < n; i++) { b = (i + 1) % n; l = Math.hypot(P[b * 2] - P[i * 2], P[b * 2 + 1] - P[i * 2 + 1]); k.solid((P[i * 2] + P[b * 2] + Q[i * 2] + Q[b * 2]) / 4, (P[i * 2 + 1] + P[b * 2 + 1] + Q[i * 2 + 1] + Q[b * 2 + 1]) / 4, l / 2, 0.36, 0, H, Math.atan2(P[i * 2 + 1] - P[b * 2 + 1], P[b * 2] - P[i * 2])); k.wall(Q[b * 2], Q[b * 2 + 1], Q[i * 2], Q[i * 2 + 1], 0, H, 'isIn', { plain: true }); k.quad([P[b * 2], H, P[b * 2 + 1]], [P[i * 2], H, P[i * 2 + 1]], [Q[i * 2], H, Q[i * 2 + 1]], [Q[b * 2], H, Q[b * 2 + 1]], 'isRuinP', { plain: true }); }
    k.at(2255, -427.6, 0.144); [-14.6, -9.8, -5, 5, 9.8, 14.6].forEach(function (x) { k.box(x, 0, 2.2, 1.1, H, H + 0.9, 'isRuinP', { plain: true }); }); k.box(0, 0.9, 7, 3.4, 0, H + 2.2, 'isRuin'); k.box(0, 2.4, 3, 0.5, 0, 4.2, 'isIn', { plain: true }); k.at();
  } });

  // the lawns between the ruin and the street of the college; one of them a mound of what was pulled down there
  L.add('islandLawns', { x: 2270, z: -580, near: 0, seen: 4500, shell: function (k) {
    k.cap(L.wound([2222, -512, 2297, -506, 2312, -530, 2300, -552, 2282, -562, 2248, -552, 2216, -540]), Y, 'isLawn'); k.cap(L.wound([2214, -656, 2290, -664, 2286, -616, 2222, -608]), Y, 'isLawn'); k.cap(L.wound([2300, -660, 2338, -656, 2342, -622, 2322, -600, 2300, -606]), Y, 'isLawn');
    k.solid(2262, -532, 36, 20, -1, Y); k.solid(2252, -636, 34, 22, -1, Y); k.solid(2320, -633, 18, 25, -1, Y);
    var i, n = 14, R = function (f, y) { var o = []; for (i = 0; i < n; i++) { var a = i / n * 2 * PI; o.push([2256 + Math.sin(a) * 40 * f, y, -578 + Math.cos(a) * 25 * f]); } return o; }, A = R(1, 0.2), B = R(0.55, 4), C = [2254, 5, -580]; for (i = 0; i < n; i++) { var j = (i + 1) % n; k.poly([A[i], A[j], B[j], B[i]], 'isLawn'); k.poly([B[i], B[j], C], 'isLawn'); }
    for (i = 0; i < 13; i++) { var y = 0.4 + i * 0.36, w = y < 4 ? 1 - (y - 0.2) / 3.8 * 0.45 : 0.55 * (5 - y); [[0.92, 0.38], [0.7, 0.7], [0.38, 0.92]].forEach(function (q) { k.solid(2256, -578, 40 * w * q[0], 25 * w * q[1], -1, y); }); }
  } });

  // U Thant Island: the spoil of the trolley tunnel, white with the cormorants that live on it, a light on a frame of steel and the arch of 1977
  L.add('uThantIsland', { x: 2171, z: 217, near: 0, seen: 4500, shell: function (k) {
    var n = 18, i, m, R = [[1.16, -3.2], [1, 0.5], [0.72, 1.5], [0.3, 1.9]], O = R.map(function (r, q) { var o = []; for (i = 0; i < n; i++) { var a = i / n * 2 * PI, w = 1 + 0.09 * Math.sin(i * 5.3 + q); o.push([2171 + Math.sin(a) * 9.6 * r[0] * w - Math.cos(a) * 1.6, r[1] + 0.25 * Math.sin(i * 3.7 + q * 2), 217 + Math.cos(a) * 31 * r[0] * w]); } return o; });
    for (m = 0; m < 3; m++) for (i = 0; i < n; i++) { var j = (i + 1) % n; k.poly([O[m][i], O[m][j], O[m + 1][j]], m ? 'isGuano' : 'isRocks'); k.poly([O[m][i], O[m + 1][j], O[m + 1][i]], m ? 'isGuano' : 'isRocks'); } k.poly(O[3], 'isGuano');
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (s) { k.tube([[2173.6 + s[0] * 1.3, 1, 239 + s[1] * 1.3], [2173.6 + s[0] * 0.5, 13.4, 239 + s[1] * 0.5]], 0.09, 4, 'isSteel'); }); [4, 7, 10].forEach(function (y) { k.box(2173.6, 239, 2.6 - y * 0.12, 2.6 - y * 0.12, y, y + 0.12, 'isSteel', { plain: true, under: true }); }); k.box(2173.6, 239, 1.6, 1.6, 13.4, 14.3, 'isSteel', { plain: true, under: true });
    var A = []; for (i = 0; i <= 10; i++) { var a = PI * i / 10; A.push([2170.5, 1.4 + Math.sin(a) * 5.2, 215 - Math.cos(a) * 3.6]); } k.tube(A, 0.1, 4, 'isSteel');
  } });

  // ------------------------------------------------------------------ 120 lindens on the memorial's lawn: the City's own stand on the flat ground, so they make room
  var OLD = '2229,-254 2238,-253 2243,-253 2223,-251 2229,-250 2237,-249 2243,-248 2224,-247 2229,-245 2224,-243 2236,-243 2240,-242 2225,-240 2239,-238 2225,-236 2238,-234 2225,-232 2237,-231 2225,-228 2236,-227 2225,-202 2226,-196 2227,-372 2270,-367 2265,-367 2265,-362 2227,-360 2228,-353 2261,-354 2231,-350 2258,-345 2228,-345 2228,-342 2258,-340 2233,-339 2228,-337 2257,-336 2228,-332 2231,-332 2255,-331 2227,-329 2232,-329 2254,-327 2227,-326 2259,-325 2232,-325 2230,-322 2257,-319 2228,-319 2253,-317 2232,-315 2228,-313 2251,-312 2232,-310 2250,-308 2232,-306 2249,-303 2231,-301 2247,-299 2251,-299 2228,-297 2246,-294 2250,-294 2228,-292 2232,-292 2245,-290 2248,-290 2231,-287 2243,-285 2248,-285 2232,-282 2246,-281 2229,-278 2241,-276 2245,-276 2232,-273 2244,-271 2238,-268 2229,-259 2224,-258 2239,-256 2244,-256 2211,-264'.split(' ');
  function trees() {
    var F = RP.Flora, s = RP.Pool.set(), i, r; function one(x, z) { for (var d = 0; d < 4 && F.no(x, z); d++) x += d % 2 ? -0.9 * d : 0.6 * (d + 1); F.addTree(s, 'pear', x, rise(z) - 0.1, z, F.hash(x, z, 2) * 6.3, 5.1 + F.hash(x, z, 4) * 0.5, 1); }
    for (i = 0; i < 24; i++) for (r = 0; r < 2; r++) { var z = -374 + i * 4.6; one(2226.6 + r * 4.4 + i * 0.05, z); one(2270 - i * 1.17 - r * 4.4, z + 3); } for (i = 0; i < 7; i++) for (r = 0; r < 2; r++) { z = -258 + i * 4.6; one(2223.4 + r * 4.4 + i * 0.1, z); one(2244 - i * 1.05 - r * 4.2, z + 1); }
    RP.Pool.put('memorial', s); RP.Pool.farPut('memorial', s);
  }
  var N = RP.Flora.NOT = RP.Flora.NOT || {}, wood = false; OLD.forEach(function (q) { N[q] = 1; });
  RP.sys.add('islands', { order: 15, frame: function () {
    var c = RP.R.camera.position, d = Math.hypot(c.x - 2238, c.z + 310); if (!wood && d < 2200 && RP.Pool.farMesh) { trees(); wood = true; } else if (wood && d > 2500) { RP.Pool.drop('memorial'); RP.Pool.farDrop('memorial'); wood = false; }
  } });

  // ------------------------------------------------------------------ the merry-go-round in its glass house on Brooklyn's shore, beside the bridge (the house 2011, the carousel 1922): place, size and height are the City's
  S('cgFrame', { kind: 0, tex: 'stucco', wall: '#e2e5e4', rough: 0.4, grit: 0.2 }); S('cgRed', { kind: 0, tex: 'stucco', wall: '#8c2a24', rough: 0.6, grit: 0.2 }); S('cgTop', { kind: 0, tex: 'stucco', wall: '#c9b27a', rough: 0.6, grit: 0.2 }); S('cgWood', { kind: 0, tex: 'stucco', wall: '#7a4a2c', rough: 0.6, grit: 0.3 }); S('cgLight', { kind: 4, tex: 'stucco', wall: '#ffd48a', sp: '#e8cf9a', glow: 3.4, grit: 0 });
  // the brick warehouses behind it (1869 to 1885), long rows of arched windows with iron shutters, a glass storey of our time on the roof, and the roofless tobacco store beside them (outlines and heights: the City's; the fronts simplified)
  S('emBrick', { kind: 5, bay: 3.9, fh: 4.6, w: 1.6, h: 2.7, sill: 1, n: 1, dep: 0.45, px: 2, py: 2, tex: 'brick', wall: '#6b4436', mu: '#33302c', sp: '#4a3028', bl: 0.05, e: 1, rough: 0.9 }); S('emBrickP', { kind: 0 }, 'emBrick'); S('emDoor', { bay: 4.4, fh: 5, w: 2.7, h: 3.9, sill: 0.1, bl: 0, lit: 2 }, 'emBrick');
  S('emGlass', { kind: 1, bay: 2.6, fh: 4.6, w: 2.45, h: 4, sill: 0.3, n: 1, dep: 0.1, px: 1, py: 1, tex: 'stucco', wall: '#4d5255', mu: '#3a3e40', bl: 0.1, e: 0.2, rough: 0.5 });
  L.add('riverStores', { x: 2460.3, z: 5532.8, near: 150, local: true, high: 28, cut: [[2460.3, 5532.8, 3], [2379.8, 5567.3, 3]], shell: function (k) {
    var O = [2405.7, 5522.8, 2472.4, 5489.9, 2523.1, 5464.8, 2540.6, 5500.2, 2517.1, 5511.8, 2518.3, 5514.4, 2511.5, 5517.8, 2518.3, 5531.7, 2433, 5573.9, 2434.1, 5576.2, 2425.3, 5580.5, 2396.2, 5525.2, 2404.8, 5521], M = [2409.4, 5527.7, 2443.5, 5510.9, 2450.9, 5525.9, 2483, 5511.4, 2474.2, 5493.6, 2517.1, 5472.4, 2531.4, 5501.2, 2504, 5514.8, 2508.4, 5523.7, 2487.9, 5533.8, 2490.7, 5539.5, 2430.1, 5569.5], G = [2429, 5538.1, 2483, 5511.4, 2501.4, 5509.6, 2508.4, 5523.7, 2438.9, 5558], N = [2336.3, 5557.8, 2386.5, 5532.8, 2413.5, 5583.8, 2385.3, 5597.7];
    k.prism(O, 0, 5, 'emDoor', { fl: 1 }); k.prism(O, 5, 14.4, 'emBrick', { fl: 2 }); k.cap(O, 14.4, 'gravel'); k.cornice(O, 14, [[0, 0], [0.25, 0.2], [0.35, 0.6], [0, 0.9], [-0.4, 0.9], [-0.4, 0.4]], 'emBrickP'); k.prism(M, 14.4, 18.8, 'emBrick', { fl: 1 }); k.cap(M, 18.8, 'gravel'); k.cornice(M, 18.4, [[0, 0], [0.25, 0.2], [0.35, 0.6], [0, 0.9], [-0.4, 0.9], [-0.4, 0.4]], 'emBrickP'); k.prism(G, 18.8, 23.9, 'emGlass', { fl: 1, top: 'gravel' });
    k.prism(N, 0, 9, 'emDoor', { fl: 2 }); k.cap(N, 8.6, 'gravel'); k.cornice(N, 8.6, [[0, 0], [0.2, 0.2], [0.2, 0.8], [-0.4, 0.8], [-0.4, 0]], 'emBrickP');
  }, detail: function () { } });
  L.add('carouselHouse', { x: 2376.2, z: 5471.9, near: 260, local: true, high: 9, cut: [[2376.2, 5471.9, 3]],
    shell: function (k) {
      var H = 10.8, i, a; k.at(2376.2, 5471.9, 0.507); k.box(0, 0, 25, 25, -0.4, 0.35, 'granite', { plain: true, top: 'granite' });
      k.flood = ['#ffe0a8', 0.9, 1.3, 0, 8]; k.box(0, 0, 2 * H + 0.6, 2 * H + 0.6, 7.7, 8.3, 'cgFrame', { plain: true, top: 'cgFrame', under: true }); [-1, 1].forEach(function (u) { [-1, 1].forEach(function (v) { k.box(u * H, v * H, 0.5, 0.5, 0.35, 7.7, 'cgFrame', { plain: true }); k.box(u * H, v * 3.6, 0.35, 0.35, 0.35, 7.7, 'cgFrame', { plain: true }); k.box(v * 3.6, u * H, 0.35, 0.35, 0.35, 7.7, 'cgFrame', { plain: true }); }); });
      k.lathe(0, 0, [[0, 6.9], [7.4, 5.6], [7.6, 5.5], [7.6, 4.4], [7.2, 4.3]].reverse(), 16, 'cgTop', { flat: true }); k.lathe(0, 0, [[7.66, 4.5], [7.66, 4.72]], 16, 'cgLight'); k.lathe(0, 0, [[7.66, 5.3], [7.66, 5.5]], 16, 'cgLight'); k.lathe(0, 0, [[2.1, 0.6], [2.1, 4.6]], 12, 'cgRed'); k.lathe(0, 0, [[7.5, 0.35], [7.5, 0.75], [0, 0.76]], 16, 'cgWood');
      for (i = 0; i < 16; i++) { a = i * PI / 8; k.tube([[Math.sin(a) * 6.6, 0.75, Math.cos(a) * 6.6], [Math.sin(a) * 6.6, 4.4, Math.cos(a) * 6.6]], 0.05, 3, 'gold'); } k.flood = null; k.at();
      k.solid(2376.2, 5471.9, H + 0.3, H + 0.3, -0.4, 8.3, 0.507);
    },
    detail: function (k) {
      k.at(2376.2, 5471.9, 0.507); k.flood = ['#ffe0a8', 0.9, 1.3, 0, 8]; [-1, 1].forEach(function (u) { for (var i = -5; i < 6; i++) { k.box(u * 10.8, i * 1.8, 0.08, 0.08, 0.35, 7.7, 'cgFrame', { plain: true }); k.box(i * 1.8, u * 10.8, 0.08, 0.08, 0.35, 7.7, 'cgFrame', { plain: true }); } });
      for (var r = 0; r < 3; r++) for (var i = 0; i < 16 - r * 2; i++) { var n = 16 - r * 2, a = i / n * PI * 2 + r * 0.15, R = 6.6 - r * 1.35, y = 1.5 + 0.4 * Math.sin(i * 2.4 + r), c = i % 3 === 0 ? 'cgFrame' : i % 3 === 1 ? 'cgWood' : 'cgTop', p = function (t, h, o) { var b = a + t / R; return [Math.sin(b) * (R + (o || 0)), y + h, Math.cos(b) * (R + (o || 0))]; };   // the horses: body, neck and head, legs, tail
        k.tube([p(-0.55, 0.05), p(-0.2, 0.08), p(0.35, 0.08), p(0.55, 0.12)], [0.16, 0.24, 0.23, 0.12], 6, c); k.tube([p(0.45, 0.15), p(0.72, 0.6), p(0.98, 0.5)], [0.16, 0.11, 0.07], 5, c); k.tube([p(-0.6, 0.1), p(-0.85, -0.3)], [0.07, 0.03], 3, 'cgRed'); [[0.4, 0.8], [-0.45, -0.75]].forEach(function (l) { [-0.1, 0.1].forEach(function (o) { k.tube([p(l[0], -0.05, o), p(l[1], -0.35, o), p(l[1] - 0.12, -0.7, o)], [0.07, 0.045, 0.04], 3, c); }); }); k.box(p(0, 0)[0], p(0, 0)[2], 0.34, 0.34, y + 0.22, y + 0.34, 'cgRed', { plain: true, under: true }); if (r) k.tube([[p(0, 0)[0], 0.75, p(0, 0)[2]], [p(0, 0)[0], 4.4, p(0, 0)[2]]], 0.04, 3, 'gold'); }
      k.flood = null; k.at();
    } });
})();
