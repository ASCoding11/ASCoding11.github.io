/* Union Square, Gramercy and the east side to the river (see chelsea.js for the shared pieces, L.D). */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, PI = Math.PI, D = L.D;

  // ------------------------------------------------------------------ Consolidated Edison (1914 to 1928): the Tower of Light
  S('ced', { kind: 1, bay: 3.2, fh: 3.95, w: 1.5, h: 2.2, sill: 0.9, n: 1, dep: 0.3, px: 1, py: 2, tex: 'stucco', wall: '#b5ae9f', mu: '#4b4b46', jh: 0.7, jw: 1.5, bl: 0.45, e: 1.6, rough: 0.72, grit: 0.8 }); S('cedP', { kind: 0, jh: 0, jw: 0 }, 'ced'); S('cedQ', { kind: 0 }, 'ced');
  S('cedW', { bay: 5.2, fh: 4.1, w: 3.6, h: 2.6, sill: 0.8, n: 3, mw: 0.22, span: 1, sp: '#8d887c', jw: 0, jh: 0, e: 1.2 }, 'ced'); S('cedShop', { bay: 5.2, fh: 7, w: 3.8, h: 5.6, sill: 0.4, n: 1, px: 3, py: 3, bl: 0, lit: 2.5, dep: 0.6, e: 1.4 }, 'ced'); S('cedLamp', { kind: 4, tex: 'stucco', wall: '#ffe7b0', sp: '#58675a', glow: 3.2, grit: 0 }); S('cedBr', { kind: 0, tex: 'stucco', wall: '#4f7a68', rough: 0.6, metal: 0.2, grit: 0.7 });
  // heights and plan from the laser scan of 2017: a square tower of 28 m behind a colonnade 14 m high, wings of 67 m with a storey set back on top
  L.add('conEd', {
    x: 1100, z: 2418, near: 260, high: 80, cut: [[1116.3, 2431.9, 4]],
    shell: function (k) {
      var W = [1061.4, 2376.2, 1159.7, 2376.2, 1159.7, 2441, 1092.6, 2441, 1092.6, 2410, 1061.4, 2410], T = [1066.7, 2411, 1092.6, 2411, 1092.6, 2436.7, 1066.7, 2436.7], cx = 1079.65, cz = 2423.85, i, G = [1061.4, 2410, 1092.6, 2410, 1092.6, 2441.6, 1061.4, 2441.6], W2 = [1066.7, 2381.8, 1159.6, 2381.8, 1159.6, 2436.7, 1092.6, 2436.7, 1092.6, 2411, 1066.7, 2411];   // the tower stands back behind a foot of three floors with columns, the block steps in at 67 m: so the laser scan
      k.prism(W, 0, 8.4, 'cedShop', { fl: 1 }); k.prism(W, 8.4, 16.4, 'cedW', { fl: 2 }); k.prism(W, 16.4, 59, 'cedW', { fl: 10 }); k.prism(W, 59, 67.4, 'cedW', { fl: 2 }); [8, 16, 58.4].forEach(function (y) { D.band(k, W, y, 'cedP', 0.45); }); D.crown(k, W, 65.8, 'cedP', 1.9); k.cap(W, 67.8, 'gravel'); k.prism(W2, 67.4, 73.4, 'cedW', { fl: 1 }); k.cap(W2, 73.4, 'gravel'); k.parapet(W2, 73.4, 0.9, 'cedP'); k.box(1129, 2397, 48, 24, 73, 75.6, 'cedQ', { top: 'gravel' }); k.prism([1101, 2399.9, 1159, 2399.9, 1159, 2423, 1124.1, 2423, 1124.1, 2414.9, 1101, 2414.9], 73, 81.8, 'cedQ', { top: 'gravel' }); k.box(1134.2, 2407.2, 20.3, 9.6, 81.8, 89.9, 'cedQ', { top: 'gravel' }); k.box(1154, 2407.2, 10, 9.6, 81.8, 89.9, 'cedQ', { top: 'gravel' }); k.box(1128, 2420, 9.6, 7.6, 73, 90, 'cedQ', { top: 'gravel' }); k.box(1144.6, 2420, 9.6, 7.6, 73, 90.4, 'cedQ', { top: 'gravel' });
      k.prism(G, 0, 8.6, 'cedShop', { fl: 1, sides: [1, 2, 3] }); k.prism(G, 8.6, 12.6, 'ced', { fl: 1, sides: [1, 2, 3] }); D.crown(k, G, 12.4, 'cedP', 0.7); k.cap(G, 14.1, 'gravel'); k.parapet(G, 13.6, 1, 'cedP'); k.prism(T, 14.1, 92.8, 'ced', { fl: 20 }); D.band(k, T, 20, 'cedP', 0.3); D.crown(k, T, 85, 'cedP', 0.8); k.cap(T, 93.4, 'cedP'); k.parapet(T, 92.8, 1.1, 'cedP');
      // the clock storey, set in, urns at its corners
      k.flood = ['#fff0d2', 0.4, 1.4, 90, 130]; var C = L.grow(T, -2.2), C2 = L.grow(T, -3.8), hx = 10.75, hz = 10.65; k.prism(C, 92.8, 97, 'ced', { fl: 1, t: 0.4 }); k.prism(C, 97, 107, 'cedQ'); k.cap(C, 107, 'cedP'); D.band(k, C, 106, 'cedP', 0.4);
      for (i = 0; i < 4; i++) { k.at(cx, cz, i * PI / 2); var r = i & 1 ? hx : hz; k.flood = null; D.clock(k, 0, 101.9, r + 0.14, 2.9, { face: 'mltFace', rim: 'cedP', hand: 'mltHand', num: 'near', n: 24 }); }
      k.at(); k.flood = ['#fff0d2', 0.4, 1.4, 90, 130]; [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (c) { var x = cx + c[0] * 11.6, z = cz + c[1] * 11.4; k.box(x, z, 2.2, 2.2, 93, 97.6, 'cedP', { plain: true }); k.lathe(x, z, [[0.5, 97.6], [1.0, 99], [1.1, 100.4], [0.5, 101], [0.7, 101.4], [0.1, 103]], 8, 'cedP'); });
      // the temple: corner piers with columns between them, open to the light inside
      k.box(cx, cz, 13.4, 13.2, 107, 120.6, 'cedLampW', { plain: true }); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (c) { k.box(cx + c[0] * 7.6, cz + c[1] * 7.5, 3.2, 3.2, 107, 120.4, 'cedP', { plain: true }); });
      for (i = 0; i < 4; i++) { k.at(cx, cz, i * PI / 2); var f = i & 1 ? 8.4 : 8.3, w = 7.6; [-0.6, -0.2, 0.2, 0.6].forEach(function (u) { k.lathe(u * w * 0.86, f, [[0.62, 108], [0.5, 119.4], [0.8, 120.4]], 6, 'cedP'); }); k.box(0, f, w * 2 - 5, 1.7, 107, 108.2, 'cedP', { plain: true }); }
      k.at(); var R = [cx - 9.2, cz - 9.1, cx + 9.2, cz - 9.1, cx + 9.2, cz + 9.1, cx - 9.2, cz + 9.1]; k.prism(R, 120.4, 123.4, 'cedP'); k.cap(R, 120.4, 'cedP', { down: true }); D.crown(k, R, 122.6, 'cedP', 0.9); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (c) { k.box(cx + c[0] * 8.4, cz + c[1] * 8.3, 1.4, 1.4, 124, 126.4, 'cedP', { plain: true }); });
      k.cap(R, 124, 'cedP'); var Q = L.grow(R, -1.6); k.cornice(Q, 124, [[0, 0], [0, 1.6], [-1.0, 2.2], [-5.2, 9.2]], 'cedP'); k.cap(L.grow(Q, -5.2), 133.2, 'cedP');
      k.flood = ['#ffe9b8', 0.8, 0.8, 130, 147]; k.lathe(cx, cz, [[2.6, 133], [2.2, 134], [2.9, 135], [2.7, 135.6]], 8, 'cedBr', { flat: true }); k.lathe(cx, cz, [[1.95, 135.6], [2.1, 139.8]], 8, 'cedLamp', { flat: true }); for (i = 0; i < 8; i++) { var a = PI / 8 + i * PI / 4, s = Math.sin(a), c = Math.cos(a); k.tube([[cx + s * 2.6, 135.2, cz + c * 2.6], [cx + s * 2.35, 137.8, cz + c * 2.35], [cx + s * 2.9, 140.2, cz + c * 2.9]], 0.22, 4, 'cedBr'); k.lathe(cx + s * 1.5, cz + c * 1.5, [[0.22, 141.4], [0, 143.6]], 4, 'cedBr'); }
      k.lathe(cx, cz, [[2.5, 139.8], [2.7, 140.4], [1.8, 141.4], [1.7, 142.2], [0.5, 143.4], [0.1, 145.4]], 8, 'cedBr', { flat: true }); k.flood = null;
      k.solid(1110.6, 2393, 49.2, 17, 0, 67.4); k.solid(1126, 2425.5, 33.6, 15.6, 0, 67.4); k.solid(1077, 2425.8, 15.6, 15.8, 0, 14.1); k.solid(1079.65, 2423.85, 13, 12.85, 14, 92.8); RP.Villages.hard(k, W2, 67.4, 73.4);
    },
    detail: function (k) {
      var W = [1061.4, 2376.2, 1159.7, 2376.2, 1159.7, 2441, 1092.6, 2441], G = [1061.4, 2410, 1092.6, 2410, 1092.6, 2441.6, 1061.4, 2441.6]; D.along(k, W, 5.2, function () { k.box(0, 0.2, 0.9, 0.5, 16.6, 58.4, 'cedP', { plain: true }); k.box(0, 0.8, 0.5, 1.5, 64.4, 66.2, 'cedP', { plain: true, under: true }); }, { ends: true, e: 1.3, only: [0, 1, 2] });
      D.along(k, G, 5.2, function () { k.column(0, 0.55, 0.62, 0.15, 12.2, 'cedP', { n: 10 }); }, { ends: true, e: 1.2, only: [2, 3] });
      for (var c = 0; c < 4; c++) { k.at(1079.65, 2423.85, c * PI / 2); D.numerals(k, 0, 101.9, (c & 1 ? 10.75 : 10.65) + 0.14, 2.9, 'mltHand'); } k.at();
    }
  });
  S('cedLampW', { kind: 4, tex: 'stucco', wall: '#ffe2a6', sp: '#6f6a5e', glow: 0.55, grit: 0.4 });

  // ------------------------------------------------------------------ Zeckendorf Towers (1987): four red towers, each with a lit pyramid
  S('zk', { kind: 1, bay: 3.6, fh: 2.95, w: 2.2, h: 1.75, sill: 0.75, n: 2, mw: 0.08, dep: 0.15, px: 1, py: 1, tex: 'brick', wall: '#7c5042', mu: '#bfbdb5', bn: 0, bl: 0.5, e: 1.2, rough: 0.85 }); S('zkP', { kind: 0 }, 'zk'); S('zkS', { kind: 0, tex: 'stucco', wall: '#b9ae9c' }, 'zk'); S('zkB', { kind: 1, bay: 7.2, fh: 4.4, w: 5.4, h: 2.9, sill: 0.8, n: 4, py: 2 }, 'zk'); S('zkArch', { kind: 5, bay: 7.2, fh: 6.4, w: 5.2, h: 5.6, sill: 0.4, n: 1, px: 4, py: 3 }, 'zk');
  S('zkPyr', { kind: 1, bay: 1.9, fh: 1.9, w: 1.7, h: 1.7, sill: 0.1, n: 1, dep: 0.03, px: 1, py: 1, fr: 0.05, tex: 'stucco', wall: '#c9ccc8', mu: '#d8dad6', gl: '#e4e6da', f0: 0.12, e: 0, bl: 0, lit: 0, grit: 0.2 });
  L.add('zeckendorf', {
    x: 983, z: 2409, local: true, near: 220, high: 80, cut: [[992.1, 2408.3, 4]],
    shell: function (k) {
      var B = [910.8, 2378.3, 1039.8, 2378.3, 1039.8, 2441.2, 948, 2441.2, 910.8, 2385.5]; k.prism(B, 0, 6.2, 'zkShop', { fl: 1 }); k.prism(B, 6.2, 16.6, 'zkB', { fl: 2 }); k.prism(B, 16.6, 23.4, 'zkArch', { fl: 1 }); D.band(k, B, 6, 'zkS', 0.3); D.band(k, B, 16.2, 'zkS', 0.3); k.cap(B, 23.4, 'gravel'); k.parapet(B, 23.4, 1.2, 'zkS'); [[[911, 2378.4, 947.9, 2378.4, 947.9, 2397, 960.9, 2397, 960.9, 2413.3, 951.6, 2421.8, 947.9, 2421.8, 947.9, 2441, 911, 2383.4], 29], [k.rect(985.2, 2378.4, 1002.1, 2388), 29], [k.rect(985.2, 2429.2, 1002.1, 2441.1), 29], [k.rect(1027.3, 2396.9, 1039.7, 2421.7), 29], [k.rect(987.5, 2388, 1000.4, 2397), 36.9]].forEach(function (q) { k.prism(q[0], 23.4, q[1], 'zk', { fl: q[1] > 30 ? 4 : 2 }); k.cap(q[0], q[1], 'gravel'); k.parapet(q[0], q[1], 0.9, 'zkS'); });   // the ring of low roofs round the court (laser scan)
      [[947.9, 2378.3, 1], [1016.9, 2378.3, -1], [947.9, 2421.8, 1], [1016.9, 2421.8, -1]].forEach(function (t) {
        var x0 = t[0], x1 = x0 + 23, z0 = t[1], z1 = z0 + (z0 < 2400 ? 18.6 : 19.4), P = [x0 + 3.7, z0, x1 - 3.7, z0, x1 - 3.7, z0 + 3.8, x1, z0 + 3.8, x1, z1 - 3.8, x1 - 3.7, z1 - 3.8, x1 - 3.7, z1, x0 + 3.7, z1, x0 + 3.7, z1 - 3.8, x0, z1 - 3.8, x0, z0 + 3.8, x0 + 3.7, z0 + 3.8], wx = t[2] > 0 ? [x1 - 0.1, x1 + 14.4] : [x0 - 14.4, x0 + 0.1], w = [wx[0], z0 + 0.6, wx[1], z0 + 0.6, wx[1], z1 - 0.6, wx[0], z1 - 0.6];
        k.prism(w, 23.4, 61.9, 'zk', { fl: 13 }); k.cap(w, 61.9, 'gravel'); k.parapet(w, 61.9, 1.1, 'zkS'); k.prism(P, 23.4, 84.6, 'zk', { fl: 21, e: 0.5 }); k.cap(P, 84.6, 'gravel'); D.band(k, P, 84, 'zkS', 0.35); var Q = [x0 + 3.6, z0 + 2.2, x1 - 3.6, z0 + 2.2, x1 - 3.6, z1 - 2.2, x0 + 3.6, z1 - 2.2]; k.prism(Q, 84.6, 90, 'zk', { fl: 1, b: 1, t: 1.4 }); D.crown(k, Q, 89.4, 'zkS', 0.6);
        // the pyramid glows from inside
        var cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, hw = 7.3, hd = 6.6, y0 = 90.2, y1 = 103, A = [[cx - hw, y0, cz + hd], [cx + hw, y0, cz + hd], [cx + hw, y0, cz - hd], [cx - hw, y0, cz - hd]], tip = [cx, y1, cz]; k.cap(Q, 90.2, 'zkS'); k.flood = ['#ffe9b0', 2.2, 2.6, 90, 103]; for (var i = 0; i < 4; i++) k.poly([A[i], A[(i + 1) % 4], tip], 'zkPyr', { win: true }); for (i = 0; i < 4; i++) k.tube([A[i], tip], 0.16, 4, 'steel'); k.flood = null; });
      k.solid(994, 2409.8, 46, 31.5, 0, 24); k.solid(930, 2391, 19, 12.7, 0, 24); k.solid(947, 2403, 10, 14, 0, 24);
    },
    detail: function (k) { var B = [910.8, 2378.3, 1039.8, 2378.3, 1039.8, 2441.2, 948, 2441.2, 910.8, 2385.5]; D.along(k, B, 7.2, function (u, i) { k.quad([-3, 3.9, 1.3], [3, 3.9, 1.3], [3, 4.9, 0.15], [-3, 4.9, 0.15], i % 3 ? 'awnG' : 'awnR', { plain: true }); k.quad([3, 4.9, 0.15], [3, 3.9, 1.3], [-3, 3.9, 1.3], [-3, 4.9, 0.15], 'awnG', { plain: true }); }, { e: 1.4, only: [2, 3] }); }
  });
  S('zkShop', { bay: 7.2, fh: 6, w: 5.8, h: 4.5, sill: 0.3, n: 2, mw: 0.12, py: 1, dep: 0.4, bl: 0, lit: 5, mu: '#33352f', tex: 'stone', wall: '#a59b8a' }, 'zk');

  // ------------------------------------------------------------------ One Union Square South (1999): the wall with the numbers. The real one is an artwork; clock and brick relief here are our own
  S('us1', { kind: 1, bay: 3.6, fh: 2.95, w: 2.9, h: 1.9, sill: 0.7, n: 2, mw: 0.08, dep: 0.12, px: 1, py: 1, tex: 'brick', wall: '#7d4d49', mu: '#a7aaa8', gl: '#cfe0ec', f0: 0.14, bl: 0.35, e: 0.8 }); S('us1P', { kind: 0 }, 'us1'); S('us1G', { kind: 1, bay: 2.1, fh: 2.9, w: 2.02, h: 2.82, sill: 0.04, n: 1, dep: 0.03, px: 1, py: 1, fr: 0.035, tex: 'stucco', wall: '#6d7168', mu: '#5d625b', gl: '#dfe6cf', f0: 0.18, bl: 1, e: 0, lit: 0.5, grit: 0.2 }); S('us1Shop', { kind: 1, bay: 3.4, fh: 7, w: 3.3, h: 6.8, sill: 0.1, n: 2, mw: 0.07, dep: 0.1, px: 1, py: 2, fr: 0.04, tex: 'stucco', wall: '#2f3335', mu: '#55595a', bl: 0, lit: 5, e: 0, grit: 0.2 }); S('us1D', { kind: 4, tex: 'stucco', wall: '#ff7a2a', sp: '#d8571c', glow: 2.4, grit: 0 }); S('us1Gold', { kind: 0, tex: 'stucco', wall: '#d9a83c', metal: 0.7, rough: 0.35, grit: 0.2 }); S('us1Br', { kind: 2, bay: 0, fh: 0.62, h: 0.12, w: 1, mw: 0, tex: 'brick', wall: '#6f3f3b', sp: '#4e2c2a', e: 0 });
  L.add('unionSouth1', {
    x: 920, z: 2490, local: true, near: 220, high: 50, cut: [[928.5, 2492.9, 4], [953.3, 2519.1, 2]],
    shell: function (k) {
      var B = [878.7, 2471.8, 941.3, 2471.8, 957.7, 2496.5, 976.9, 2534.2, 901, 2534.2]; k.prism(B, 0, 7.4, 'us1Shop', { fl: 1 }); k.prism(B, 7.4, 25.9, 'us1P', { each: function (i) { return i === 0 ? { s: 'us1G' } : null; } }); k.cap(B, 25.9, 'gravel'); k.parapet(B, 25.9, 1, 'us1P'); D.band(k, B, 7, 'steel', 0.3);
      k.prism([938.6, 2471.2, 941.9, 2471.2, 944.6, 2475.6, 941, 2477.6], 7.4, 25.9, 'us1G', { sides: [1] });
      var T1 = [898.2, 2486.2, 934.4, 2486.2, 946.8, 2506, 905.1, 2505.8], T2 = [939.6, 2484.8, 951.4, 2504, 958.5, 2519.5, 937.8, 2519.4, 930.7, 2505.9, 920.2, 2486.2]; k.prism(T2, 25.9, 59.1, 'us1', { fl: 11 }); k.cap(T2, 59.1, 'gravel'); k.prism(T1, 25.9, 73.3, 'us1', { fl: 16 }); k.cap(T1, 73.3, 'gravel'); k.parapet(T1, 73.3, 1, 'us1P'); k.prism([927.4, 2491.7, 936.5, 2492.5, 938.5, 2496.4, 938.1, 2501.6, 927.4, 2501.8], 73.3, 79.7, 'us1P', { top: 'gravel' });
      // the brick panel, 38 m high: a gilded sunrise over courses of brick, and a steel gnomon like a sundial's
      k.box(900.9, 2476, 15.6, 9.6, 7.4, 37.8, 'us1Br', { top: 'gravel' }); k.at(900.9, 2471.1, PI); var i, a, n = 19; for (i = 0; i < n; i++) { a = PI * (i + 0.5) / n; var c = Math.cos(a), s = Math.sin(a), r0 = 3.0, r1 = i % 2 ? 6.6 : 7.4, w = 0.2; k.quad([c * r0 + s * w, 20 + s * r0 - c * w, 0.12], [c * r1, 20 + s * r1, 0.12], [c * r1 - s * 0.05, 20 + s * r1 + c * 0.05, 0.12], [c * r0 - s * w, 20 + s * r0 + c * w, 0.12], 'us1Gold', { n: [0, 0, 1] }); }
      D.disc(k, 0, 20, 0.16, 2.3, 'us1Gold', 24); for (i = 0; i < 6; i++) k.box(0, 0.12, 13.4 - i * 1.6, 0.18, 18.2 - i * 1.7, 18.5 - i * 1.7, 'us1Gold', { plain: true }); k.tube([[0, 20, 0.2], [2.6, 30.6, 2.6]], [0.26, 0.05], 6, 'steel');
      // the clock: hours, minutes, seconds and then the same again, counted down to midnight
      k.at(925.5, 2471.55, PI); k.box(0, 0, 26, 0.12, 16.7, 19.5, 'black', { under: true }); D.text(k, '184207051753', 0, 17.2, 0.12, 1.75, 'us1D', { t: 1.15, wide: 0.72, gap: 3 }); k.at();
      k.solid(910, 2484, 31, 12.4, 0, 26); k.solid(934, 2515, 33, 19, 0, 26);
    },
    detail: function (k) { k.at(910, 2471.8, PI); [[-22, 'neonB'], [-6, 'neonR'], [10, 'neonW']].forEach(function (s, i) { k.box(s[0], 0.3, 12, 0.5, 4.8, 6.4, 'black', { under: true }); D.text(k, ['RACK & RUIN', 'PILL & BEYOND', 'PLUG & PRAY'][i], s[0], 5.15, 0.6, 0.9, s[1], { t: 1.1 }); });
      // the cinema at the back, Broadway and 13th Street (after photographs, Commons "Broadway and 13th Street, Manhattan"): a black marquee with a line of orange light round it, a red name, a band of glass with blue light behind
      k.at(897.6, 2524.8, Math.atan2(-0.941, 0.336)); k.box(0, 1.3, 17, 2.6, 5.3, 7.1, 'black', { under: true }); k.box(0, 1.33, 17.1, 2.68, 5.35, 5.5, 'us1D', { plain: true }); k.box(0, 1.33, 17.1, 2.68, 6.9, 7.05, 'us1D', { plain: true }); D.text(k, 'THE LAST LOCAL + CHOWDER', 0, 5.85, 2.64, 0.72, 'us1D', { t: 1 });
      k.box(-1, 0.25, 13, 0.4, 18.4, 21.4, 'black', { under: true }); D.text(k, 'CINEMA', -1, 18.95, 0.5, 1.9, 'neonR', { t: 1.3 }); [9, 14].forEach(function (y, i) { k.box(-1, 0.1, 17, 0.2, y, y + 3.6, 'us1G', { plain: false }); k.box(-1, 0.22, 17, 0.1, y + 3.6, y + 3.75, 'neonB', { plain: true }); });
      k.at(); }
  });

  // ------------------------------------------------------------------ Tammany Hall (1929), its new glass dome like a turtle's shell (2020)
  S('tam', { kind: 1, bay: 4.1, fh: 5.6, w: 1.5, h: 3.1, sill: 1.2, n: 1, dep: 0.25, px: 3, py: 4, fr: 0.07, tex: 'brick', wall: '#88594a', mu: '#ded9cc', bl: 0.2, e: 1.4 }); S('tamP', { kind: 0 }, 'tam'); S('tamS', { kind: 0, tex: 'stucco', wall: '#c2baa9', jh: 0.9, jw: 1.8, rough: 0.7 }); S('tamSP', { jh: 0, jw: 0 }, 'tamS'); S('tamBase', { kind: 5, bay: 4.1, fh: 5.4, w: 2.4, h: 4.3, sill: 0.3, n: 1, dep: 0.4, px: 2, py: 3, tex: 'stucco', wall: '#c2baa9', mu: '#30332f', jh: 0.7, bl: 0, lit: 4, e: 1.2 });
  S('tamGl', { kind: 1, bay: 2, fh: 1.7, w: 1.92, h: 1.62, sill: 0.04, n: 1, dep: 0.02, px: 2, py: 1, fr: 0.05, tex: 'stucco', wall: '#5b6064', mu: '#4a4f53', gl: '#cddbe4', f0: 0.25, bl: 0, e: 0, lit: 1.6, grit: 0.1 });
  S('tamF', { kind: 0, tex: 'stucco', wall: '#33383b', metal: 0.5, rough: 0.5 });
  L.add('tammany', {
    x: 932, z: 2234, local: true, near: 200, cut: [[932.7, 2238.8, 3]],
    shell: function (k) {
      var B = [910.8, 2222, 955.6, 2222, 955.6, 2246.6, 910.8, 2246.6]; k.prism(B, 0, 5.8, 'tamBase', { fl: 1 }); k.prism(B, 5.8, 16.4, 'tam', { fl: 2, t: 0.6 }); D.band(k, B, 5.5, 'tamSP', 0.3); D.crown(k, B, 15.4, 'tamSP', 0.8); k.cap(B, 16.6, 'gravel');
      // the pedimented front on the square: four columns over an arched base
      k.at(910.8, 2234.3, -PI / 2); k.box(0, 0.45, 14.4, 0.9, 0, 5.8, 'tamS', { plain: true }); k.far(true); [-6, -2, 2, 6].forEach(function (x) { k.box(x, 0.7, 0.8, 0.8, 5.8, 14.4, 'tamSP', { plain: true }); }); k.far(false); k.beam(-7.2, 7.2, 1.3, 1.4, 14.4, 1.9, 'tamSP'); k.pediment(0, 16.4, 1.0, 14.6, 3, 0.6, 'tamSP', 'tamP');
      // the shell: two curved leaves of glass that swell over the walls
      k.at(); var secs = [], i, j, m = 10, n = 12; for (i = 0; i <= m; i++) { var u = i / m, x = 913.4 + u * 40, row = [], h = Math.pow(Math.sin(PI * (0.08 + 0.84 * u)), 0.6) * 10.6; for (j = 0; j <= n; j++) { var v = j / n * PI, z = 2234.3 - Math.cos(v) * 10.9; row.push([x + Math.sin(v) * 1.4 * (u < 0.5 ? 1 : -1), 16.6 + Math.pow(Math.sin(v), 0.62) * h * (0.86 + 0.14 * Math.cos((u - 0.42) * 6)), z]); } secs.push(row); } L.tamSecs = secs; k.loft(secs, 'tamGl', { win: true }); k.loft([secs[0].map(function (p) { return [p[0], 16.6, p[2]]; }), secs[0]], 'tamGl', { win: true }); k.loft([secs[m], secs[m].map(function (p) { return [p[0], 16.6, p[2]]; })], 'tamGl', { win: true });
      k.solid(933.2, 2234.3, 22.4, 12.4, 0, 26);
    },
    detail: function (k) { k.at(); var Q = L.tamSecs, a, b; if (Q) for (a = 0; a < Q.length; a++) { if (a % 2 === 0) k.tube(Q[a], 0.07, 4, 'tamF'); for (b = 0; b < 12; b += 2) if (a % 2 === 0 && a + 2 < Q.length) { k.tube([Q[a][b], Q[a + 1][b + 1], Q[a + 2][b + 2]], 0.06, 4, 'tamF'); k.tube([Q[a][b + 2], Q[a + 1][b + 1], Q[a + 2][b]], 0.06, 4, 'tamF'); } }   // the triangular net of the frame
      k.at(910.8, 2234.3, -PI / 2); k.row([-6, -2, 2, 6], 0.75, 0.5, 5.8, 14.4, 'tamSP', { order: 1, n: 12 }); [-4, 0, 4].forEach(function (x) { k.quad([x - 1.1, 0.15, 0.95], [x + 1.1, 0.15, 0.95], [x + 1.1, 4.2, 0.95], [x - 1.1, 4.2, 0.95], 'dShop'); }); var B = [910.8, 2222, 955.6, 2222, 955.6, 2246.6, 910.8, 2246.6]; D.along(k, B, 4.1, function () { k.box(0, 0.1, 1.9, 0.35, 10.6, 11, 'tamSP', { plain: true }); k.box(0, 0.1, 1.9, 0.35, 6.6, 6.9, 'tamSP', { plain: true }); }, { e: 1.4, only: [0, 2] }); D.along(k, B, 6, function () { k.balustrade(-2.8, 2.8, -0.3, 16.6, 1, 'tamSP'); }, { e: 1 }); }
  });

  // ------------------------------------------------------------------ Decker Building (1893): narrow, moorish, a little minaret
  S('dek', { kind: 5, bay: 2.7, fh: 3.7, w: 1.5, h: 2.7, sill: 0.6, n: 1, dep: 0.3, px: 1, py: 2, tex: 'stucco', wall: '#b1a58f', mu: '#3b352d', jh: 0.6, bl: 0.35, e: 0.55, grit: 0.95 }); S('dekP', { kind: 0, jh: 0, wall: '#a89a83' }, 'dek'); S('dekB', { kind: 0, tex: 'brickold', wall: '#7d5548' }); S('dekC', { kind: 2, bay: 0.7, fh: 0.7, h: 0.3, w: 1, mw: 0.3, tex: 'stucco', wall: '#b1a58f', sp: '#7d715d', mu: '#b1a58f', e: 0 });
  L.add('decker', {
    x: 748, z: 2264.6, local: true, near: 200, high: 40, cut: [[738.6, 2265.1, 2]],
    shell: function (k) {
      var B = [717, 2260, 757.6, 2260, 757.6, 2269.2, 717, 2269.2]; k.prism(B, 0, 46.4, 'dekB', { sides: [0, 2, 3] }); k.cap(B, 46.4, 'gravel'); k.at(757.6, 2264.6, PI / 2);
      k.wall(4.6, 0, -4.6, 0, 0, 5.4, 'dekP'); k.quad([-3.6, 0.15, 0.05], [3.6, 0.15, 0.05], [3.6, 4.6, 0.05], [-3.6, 4.6, 0.05], 'dShop'); k.wall(4.6, 0, -4.6, 0, 5.4, 9.6, 'dek', { n: 3 }); k.wall(4.6, 0, -4.6, 0, 9.6, 36, 'dek', { n: 3, fl: 7 }); [5.2, 9.4, 20.6, 28.2, 35.6].forEach(function (y) { k.box(0, 0.2, 9.6, 0.7, y, y + 0.45, 'dekP', { plain: true, under: true }); });
      // the loggia of the two top floors under a deep, bracketed roof
      k.face(-4.6, 0, 4.6, 0, 36, [0, 0, 9.2, 0, 9.2, 8.8, 0, 8.8], [k.arch(2, 0.6, 1.9, 5.2, 8), k.arch(4.6, 0.6, 1.9, 5.2, 8), k.arch(7.2, 0.6, 1.9, 5.2, 8)], 'dekC', { deep: 0.9, fill: 'dWin', rim: false }); k.box(0, 0.7, 10.2, 1.6, 44.8, 45.4, 'dekP', { plain: true, under: true }); k.quad([-5.1, 45.4, 1.5], [5.1, 45.4, 1.5], [5.1, 47.4, 0], [-5.1, 47.4, 0], 'tile', { plain: true });
      // the minaret, eight-sided, its cap
      k.box(0, -3, 5.4, 5.4, 46.4, 50.6, 'dekP', { plain: true }); k.lathe(0, -3, [[2.3, 50.6], [2.3, 55.2]], 8, 'dekArc', { flat: true, win: 1.75 * 8, turn: PI / 8 }); k.lathe(0, -3, [[2.4, 55.2], [2.9, 55.5], [2.9, 55.9], [2.2, 56], [1.9, 58.2], [1.1, 60.2], [0.3, 61.4], [0.3, 62], [0.05, 63.6]], 8, 'dekP', { flat: true, turn: PI / 8 }); k.at(); D.block(k, B, 46);
    },
    detail: function (k) {
      k.at(757.6, 2264.6, PI / 2); k.balustrade(-4, 4, 1.1, 9.8, 1.0, 'dekP'); k.box(0, 0.6, 8.4, 1.4, 9.4, 9.8, 'dekP', { plain: true, under: true }); for (var i = 0; i < 9; i++) k.box(-4.4 + i * 1.1, 0.65, 0.35, 1.3, 43.9, 44.8, 'dekP', { plain: true, under: true });
      [-1.35, 1.35].forEach(function (x) { k.tube([[x, 10, 0.2], [x, 35.4, 0.2]], 0.14, 6, 'dekP'); }); for (i = 1; i < 7; i++) for (var j = -1; j < 2; j++) { var A = k.arch(j * 2.7, 9.6 + i * 3.77 + 0.6, 1.8, 1.8, 8), p = []; for (var q = 4; q < A.length; q += 2) p.push([A[q], A[q + 1], 0.08]); k.tube(p, 0.13, 4, 'dekP'); }
      k.box(0, 0.5, 8.6, 0.6, 4.6, 5.4, 'black', { under: true }); D.text(k, 'DECKER', 0, 4.75, 0.85, 0.5, 'dekP');
    }
  });
  S('dekArc', { kind: 5, bay: 1.75, fh: 4.6, w: 1.1, h: 3.6, sill: 0.5, py: 3, e: 0.1 }, 'dek'); S('tile', { kind: 2, bay: 0.3, fh: 0.34, h: 0.05, w: 1, mw: 0.05, tex: 'stucco', wall: '#8e4c34', sp: '#5a2f22', mu: '#7a4230', rough: 0.8, e: 0 });

  // ------------------------------------------------------------------ the Century Building (1881), the red one at the top of the square, a bookshop
  S('cen', { kind: 1, bay: 2.75, fh: 4.5, w: 1.6, h: 2.9, sill: 0.8, n: 1, dep: 0.3, px: 1, py: 2, tex: 'brick', wall: '#7d4336', mu: '#cfc7b7', bn: 1, bh: 0.4, sp: '#c9a893', bl: 0.3, e: 0.9 }); S('cenP', { kind: 0, bn: 0 }, 'cen'); S('cenS', { kind: 0, tex: 'stucco', wall: '#a88e7d', rough: 0.75 }); S('cenIron', { kind: 1, bay: 5.4, fh: 5.6, w: 4.9, h: 4.6, sill: 0.4, n: 3, mw: 0.16, px: 1, py: 1, dep: 0.4, tex: 'stucco', wall: '#24392e', mu: '#24392e', bl: 0, lit: 5, e: 0.3 }); S('cenG', { kind: 0, tex: 'stucco', wall: '#24392e', rough: 0.5 });
  L.add('east17_33', {
    x: 833, z: 2176, local: true, near: 200, cut: [[825.2, 2180.1, 3]],
    shell: function (k) {
      var B = [819.5, 2147.7, 855.9, 2147.7, 855.9, 2171, 841.1, 2171, 841.1, 2204.5, 819.5, 2204.5]; k.prism(B, 0, 5.8, 'cenIron', { fl: 1 }); k.prism(B, 5.8, 24.2, 'cen', { fl: 4 }); D.band(k, B, 5.6, 'cenG', 0.35); D.crown(k, B, 23.6, 'cenS', 0.7); k.cap(B, 24.6, 'gravel');
      var F = [819.5, 2187, 841.1, 2187, 841.1, 2204.5, 819.5, 2204.5], N = [819.5, 2147.7, 855.9, 2147.7, 855.9, 2166, 819.5, 2166]; [F, N].forEach(function (P) { D.mansard(k, P, 24.6, 31.4, [[0, 0], [3.4, 1]], 'slate'); k.cap(L.grow(P, -3.4), 31.4, 'gravel'); }); k.prism([819.7, 2164, 855.7, 2164, 855.7, 2170.8, 840.9, 2170.8, 840.9, 2189, 819.7, 2189], 24.6, 30.6, 'cen', { fl: 1, top: 'gravel' });
      // the street front: a big gable in the middle, dormers, chimneys
      [[830.3, 2204.5, 0], [837.7, 2147.7, PI]].forEach(function (f) { k.at(f[0], f[1], f[2]); k.face(-3.2, 0.1, 3.2, 0.1, 24, [0, 0, 6.4, 0, 6.4, 4.4, 5.4, 4.6, 3.2, 8.6, 1, 4.6, 0, 4.4], [[1.4, 1, 2.9, 1, 2.9, 3.8, 1.4, 3.8], [3.5, 1, 5, 1, 5, 3.8, 3.5, 3.8]], 'cenP', { deep: 0.3, fill: 'dWin' }); k.box(0, -2, 6.2, 4, 24.4, 28.4, 'cenP', { plain: true }); [-7.4, 7.4].forEach(function (x) { k.box(x, -0.8, 2.2, 1.7, 24.4, 27.4, 'cenP', { plain: true, top: null }); k.quad([x - 0.8, 25, 0.08], [x + 0.8, 25, 0.08], [x + 0.8, 27.2, 0.08], [x - 0.8, 27.2, 0.08], 'dWin'); k.poly([[x - 1.3, 27.4, 0.12], [x + 1.3, 27.4, 0.12], [x, 29, 0.12]], 'cenS'); }); });
      k.at(); [[821, 2190], [839.6, 2190]].forEach(function (c) { k.box(c[0], c[1], 1.6, 2.6, 24, 34.4, 'cenP', { plain: true }); k.cornice([c[0] - 0.8, c[1] - 1.3, c[0] + 0.8, c[1] - 1.3, c[0] + 0.8, c[1] + 1.3, c[0] - 0.8, c[1] + 1.3], 33.6, [[0, 0], [0.25, 0.3], [0.25, 0.6], [0, 0.7]], 'cenS'); });
      k.solid(830.3, 2176, 10.8, 28.4, 0, 30); k.solid(848.5, 2159.3, 7.4, 11.6, 0, 30);
    },
    detail: function (k) {
      k.at(830.3, 2204.5, 0); k.box(0, 0.3, 20, 0.5, 4.9, 5.9, 'cenG', { under: true }); D.text(k, 'SHELF LIFE BOOKS', 0, 5.08, 0.6, 0.62, 'neonW', { t: 0.9 }); k.quad([-1.6, 0.15, 0.2], [1.6, 0.15, 0.2], [1.6, 3.4, 0.2], [-1.6, 3.4, 0.2], 'door'); [-7.4, -4.4, 4.4, 7.4].forEach(function (x) { k.quad([x - 1.3, 3.3, 1.2], [x + 1.3, 3.3, 1.2], [x + 1.3, 4.6, 0.15], [x - 1.3, 4.6, 0.15], 'awnG', { plain: true }); k.quad([x + 1.3, 4.6, 0.15], [x + 1.3, 3.3, 1.2], [x - 1.3, 3.3, 1.2], [x - 1.3, 4.6, 0.15], 'awnG', { plain: true }); });
      [-10.4, -3.4, 3.4, 10.4].forEach(function (x) { k.box(x, 0.12, 0.8, 0.45, 5.8, 24, 'cenS', { plain: true }); }); for (var x = -8.8; x < 9; x += 2.95) if (Math.abs(x) > 2) k.box(x, 0.1, 1.3, 0.35, 10, 10.6, 'cenS', { plain: true });
    }
  });

  // ------------------------------------------------------------------ the Everett Building (1908) and Guardian Life (1911): the two that hold the square's north-east corner
  S('evr', { kind: 1, bay: 5.0, fh: 4.0, w: 3.9, h: 2.8, sill: 0.7, n: 3, mw: 0.22, dep: 0.3, px: 1, py: 2, span: 1, sp: '#968b78', tex: 'stucco', wall: '#b9ad97', mu: '#4b4a40', bl: 0.4, e: 1.2 }); S('evrP', { kind: 0 }, 'evr'); S('evrShop', { bay: 5, fh: 7, w: 4.1, h: 5.8, sill: 0.4, n: 1, px: 2, py: 2, span: 0, bl: 0, lit: 5, dep: 0.5 }, 'evr');
  L.add('parkSouth200', {
    x: 864, z: 2186, local: true, near: 190, high: 40, cut: [[864.6, 2181.4, 3]],
    shell: function (k) {
      var B = [858.6, 2161.2, 880.9, 2161.2, 880.9, 2205.2, 841.1, 2205.2, 841.1, 2182.2, 858.6, 2182.2]; k.prism(B, 0, 7.4, 'evrShop', { fl: 1 }); k.prism(B, 7.4, 60, 'evr', { fl: 13 }); k.prism(B, 60, 68, 'evr', { fl: 2 }); D.band(k, B, 7, 'evrP', 0.45); D.band(k, B, 15.4, 'evrP', 0.3); D.band(k, B, 59.6, 'evrP', 0.5); D.crown(k, B, 67.4, 'copper', 1.4); k.cap(B, 69, 'gravel'); k.box(863, 2188, 14, 12, 69, 74, 'evrP', { top: 'gravel' }); D.tank(k, 862, 2176, 69, 2.4); k.solid(861, 2193.7, 19.9, 11.5, 0, 68); k.solid(869.7, 2172, 11.2, 11, 0, 68);
      k.at(880.9, 2205.2, PI / 4); k.box(0, 0.7, 0.3, 1.6, 9.4, 9.7, 'bronze'); k.box(0, 1.5, 1.7, 0.4, 8.2, 10, 'bronze', { under: true }); D.clock(k, 0, 9.1, 1.72, 0.72, { rim: 'bronze' }); k.at();
    },
    detail: function (k) { var B = [858.6, 2161.2, 880.9, 2161.2, 880.9, 2205.2, 841.1, 2205.2]; D.along(k, B, 5, function () { k.box(0, 0.18, 0.95, 0.45, 7.8, 59.6, 'evrP', { plain: true }); k.box(0, 0.6, 0.5, 1.1, 66.2, 67.6, 'copper', { plain: true, under: true }); }, { ends: true, e: 1.2, only: [1, 2] }); }
  });
  S('grd', { kind: 1, bay: 4.0, fh: 3.65, w: 2.5, h: 2.2, sill: 0.75, n: 2, mw: 0.5, dep: 0.3, px: 1, py: 2, tex: 'stucco', wall: '#bdb5a3', mu: '#3c3d38', jh: 0.72, bl: 0.45, e: 1.2 }); S('grdP', { kind: 0, jh: 0 }, 'grd'); S('grdShop', { kind: 5, bay: 5.6, fh: 7.2, w: 3.6, h: 6, sill: 0.3, n: 1, px: 2, py: 3, bl: 0, lit: 4, dep: 0.6 }, 'grd'); S('grdRoof', { kind: 2, bay: 0, fh: 0.5, h: 0.05, w: 1, mw: 0, tex: 'brickold', wall: '#7c4636', sp: '#4c2c24', e: 0 });
  L.add('parkSouth201', {
    x: 928, z: 2192, local: true, near: 200, high: 60, cut: [[927.4, 2187.4, 3]],
    shell: function (k) {
      var B = [910.8, 2179.8, 946, 2179.8, 946, 2204.7, 910.8, 2204.7]; k.prism(B, 0, 8.2, 'grdShop', { fl: 1 }); k.prism(B, 8.2, 60.4, 'grd', { fl: 14 }); k.prism(B, 60.4, 68, 'grd', { fl: 2 }); [7.8, 15.4, 60].forEach(function (y) { D.band(k, B, y, 'grdP', 0.45); }); D.crown(k, B, 67.2, 'grdP', 1.3); k.cap(B, 68.9, 'grdP');
      D.mansard(k, L.grow(B, -0.7), 69, 85.4, [[0, 0], [0.8, 0.3], [2.2, 0.72], [4.2, 1]], 'grdRoof'); var T = L.grow(B, -4.9); k.cap(T, 85.4, 'gravel'); D.band(k, T, 85, 'copper', 0.4); D.dormers(k, L.grow(B, -0.8), 70, { step: 4.1, w: 2, h: 2.6, s: 'grdP', e: 1.6 }); D.dormers(k, L.grow(B, -1.5), 74.4, { step: 8.2, w: 1.7, h: 2.2, s: 'grdP', e: 1.6, peak: 0 }); D.dormers(k, L.grow(B, -2.6), 78.6, { step: 8.2, w: 1.5, h: 1.8, s: 'copper', e: 2.4, round: true });
      k.box(931, 2189, 14, 7, 85.4, 91, 'grdRoof', { top: 'gravel' });
      // the letters on the roof, read from the square
      [[928.4, 2199.2, 0, 24], [916.2, 2192.3, -PI / 2, 14]].forEach(function (s, i) { k.at(s[0], s[1], s[2]); var w = s[3]; k.box(0, -0.6, w, 0.16, 86, 86.2, 'steel'); k.box(0, -0.6, w, 0.16, 88.8, 89, 'steel'); for (var x = -w / 2; x <= w / 2; x += 2.4) { k.box(x, -0.6, 0.14, 0.14, 85.4, 89, 'steel', { plain: true }); } D.text(k, i ? 'ONION SQ' : 'ONION SQUARE', 0, 86.2, -0.3, 2.5, 'neonW', { deep: 0.2, both: true, t: 1.1 }); }); k.at(); k.lathe(941, 2186, [[0.12, 85], [0.05, 104]], 4, 'steel');
      D.block(k, B, 68);
    },
    detail: function (k) { var B = [910.8, 2179.8, 946, 2179.8, 946, 2204.7, 910.8, 2204.7]; D.along(k, B, 4, function () { k.box(0, 0.5, 0.45, 1.1, 66, 67.4, 'grdP', { plain: true, under: true }); }, { ends: true, e: 1.2, only: [2, 3] }); k.at(910.8, 2192.3, -PI / 2); k.box(0, 1.5, 7, 3, 4.4, 4.8, 'bronze', { under: true }); [[-9, 'flag1'], [9, 'flag0']].forEach(function (f) { k.tube([[f[0], 9, 0.1], [f[0], 11.4, 2.6]], 0.05, 4, 'steel'); }); }
  });
})();
