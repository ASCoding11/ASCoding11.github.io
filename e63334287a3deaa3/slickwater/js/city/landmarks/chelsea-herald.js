/* Herald Square, Penn Station and NoMad (see chelsea.js for the shared pieces, L.D). Company names here are ours. */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, PI = Math.PI, D = L.D;
  function daisy(k, x, y, z, r, s) { for (var i = 0; i < 9; i++) { var a = i * PI / 4.5, q = Math.sin(a), c = Math.cos(a), w = r * 0.26, p = function (u, v) { return [x + q * v + c * u, y + c * v - q * u, z]; }; k.poly([p(-w * 0.35, r * 0.2), p(w * 0.35, r * 0.2), p(w, r * 0.72), p(w * 0.5, r), p(-w * 0.5, r), p(-w, r * 0.72)], s, { n: [0, 0, 1] }); } }
  L.D.daisy = daisy;

  // ------------------------------------------------------------------ the biggest store in the world (1902 to 1931)
  S('bs', { kind: 1, bay: 5.6, fh: 4.6, w: 4.0, h: 3.5, sill: 0.6, n: 3, mw: 0.16, dep: 0.35, px: 1, py: 2, span: 1, sp: '#3f4a44', tex: 'brick', wall: '#6d4237', mu: '#48534c', bl: 0.3, e: 1.6 }); S('bsS', { kind: 1, bay: 5.6, fh: 4.7, w: 3.6, h: 3.2, sill: 0.7, n: 2, mw: 0.3, dep: 0.35, px: 1, py: 2, tex: 'stucco', wall: '#b3aa98', mu: '#3f4a44', jh: 0.7, bl: 0.2, e: 1.6 }); S('bsP', { kind: 0, jh: 0 }, 'bsS'); S('bsA', { kind: 5, bay: 5.6, fh: 8.8, w: 3.8, h: 7.4, sill: 0.6, n: 1, px: 3, py: 4, dep: 0.5 }, 'bsS');
  S('bsShop', { kind: 1, bay: 5.6, fh: 5.6, w: 4.7, h: 4.5, sill: 0.5, n: 1, dep: 0.5, px: 1, py: 1, fr: 0.08, bl: 0, lit: 6, mu: '#7a5a2c' }, 'bsS'); S('bsW', { kind: 1, bay: 4.4, fh: 4.1, w: 2.8, h: 2.4, sill: 0.8, n: 2, mw: 0.24, dep: 0.3, px: 1, py: 2, tex: 'brick', wall: '#78503f', mu: '#565a54', bn: 5, bh: 0.7, sp: '#b3aa98', bl: 0.35, e: 1.4 }); S('bsRed', { kind: 0, tex: 'stucco', wall: '#b3161f', rough: 0.55, grit: 0.25 }); S('bsWh', { kind: 4, tex: 'stucco', wall: '#fff4e6', sp: '#e7e3da', glow: 1.2, grit: 0.1 }); S('bsRedN', { kind: 4, tex: 'stucco', wall: '#ff2a2a', sp: '#c0121c', glow: 1.6, grit: 0.1 });
  L.add('bigStore', {
    x: 122, z: 833, local: true, near: 260, high: 50, cut: [[94.8, 830.5, 4], [234.2, 857.9, 2]],
    shell: function (k) {
      var E = [110, 802.4, 206.9, 802.4, 212.5, 803.2, 231, 852, 231, 862.6, 110, 862.6], W = [14, 809, 31.5, 809, 31.5, 802.5, 110, 802.5, 110, 862.5, 14, 862.5], ES = { sides: [0, 1, 2, 3, 4] };
      k.prism(E, 0, 5.8, 'bsShop', { fl: 1, sides: ES.sides }); k.prism(E, 5.8, 10.8, 'bsS', { fl: 1, sides: ES.sides }); k.prism(E, 10.8, 33.6, 'bs', { fl: 5, sides: ES.sides }); k.prism(E, 33.6, 42.4, 'bsA', { fl: 1, sides: ES.sides }); k.prism(E, 42.4, 47, 'bsS', { fl: 1, sides: ES.sides });
      [5.5, 10.4, 33.2].forEach(function (y) { D.band(k, E, y, 'bsP', 0.4); }); D.crown(k, E, 45.6, 'copper', 1.5); k.cap(E, 47.4, 'gravel'); k.parapet(E, 47.4, 1.2, 'copper'); k.prism([117, 814.5, 122.3, 814.5, 122.3, 850.6, 117, 850.6], 47.4, 63, 'bsP', { top: 'gravel' }); k.box(158, 850, 45, 11, 47.4, 53, 'bsP', { top: 'gravel' });
      // the Seventh Avenue half: a stepped deco hulk
      k.prism(W, 0, 5.8, 'bsShop', { fl: 1, sides: [0, 1, 2, 4, 5] }); k.prism(W, 5.8, 16, 'bsS', { fl: 2 }); k.prism(W, 16, 62.9, 'bsW', { fl: 11 }); k.cap(W, 62.9, 'gravel'); D.band(k, W, 15.6, 'bsP', 0.4); k.parapet(W, 62.9, 1.1, 'bsP');
      var a = [18, 809, 31.5, 806.6, 97, 810, 97, 857.6, 50, 860.2, 18, 858.4], b = [20.5, 809.5, 97, 814.3, 97, 857.4, 20.5, 855.2]; k.prism(a, 62.9, 77.2, 'bsW', { fl: 3 }); k.cap(a, 77.2, 'gravel'); k.parapet(a, 77.2, 1, 'bsP'); k.prism(b, 77.2, 88.4, 'bsW', { fl: 3 }); k.cap(b, 88.4, 'gravel'); k.parapet(b, 88.4, 1, 'bsP'); k.prism([25.8, 810, 66, 810, 69.9, 852.7, 45, 856, 45, 828, 25.8, 827.9], 88.4, 98.3, 'bsW', { fl: 2, top: 'gravel' }); k.prism([86.6, 818.6, 101.8, 818.6, 101.8, 853, 86.6, 853], 88.4, 94.2, 'bsP', { top: 'gravel' }); D.tank(k, 78, 836, 88.4, 2.6); D.tank(k, 78, 845, 88.4, 2.6);
      // the little corner house that never sold, wrapped in the store's great sign
      k.flood = ['#ffffff', 0.7, 0.7, 6, 26]; k.box(236.2, 858, 9.4, 10.6, 0, 6.6, 'bsShop', { e: 0.3 }); k.box(236.2, 858, 9.8, 11, 6.6, 26.6, 'bsRed', { plain: true, top: 'gravel' }); [[241.12, 858, PI / 2, 10.4], [236.2, 863.52, 0, 9.2]].forEach(function (f) { k.at(f[0], f[1], f[2]); k.box(0, 0.08, f[3], 0.12, 7.4, 25.8, 'bsRed', { plain: true }); D.text(k, 'THE', 0, 21.6, 0.24, 1.4, 'bsWh', { t: 1.2, deep: 0.14 }); D.text(k, 'WORLDS', 0, 19.2, 0.2, 1.4, 'bsWh', { t: 1 }); D.text(k, 'BIGGEST', 0, 16.8, 0.2, 1.4, 'bsWh', { t: 1, wide: 0.9 }); D.text(k, 'STORE', 0, 14.4, 0.2, 1.4, 'bsWh', { t: 1 }); D.text(k, "DAISY'S", 0.6, 9, 0.2, 1.7, 'bsWh', { t: 1.1, wide: 0.8, gap: 1.3 }); }); k.flood = null; k.at();
      k.box(236.2, 852.4, 5, 0.6, 26.6, 28.4, 'bsP', { plain: true }); k.solid(236.2, 858, 4.8, 5.4, 0, 26); k.solid(112, 832.5, 98, 30, 0, 47); k.solid(219, 846, 12, 16.5, 0, 47); k.solid(214, 822, 6, 12, 0, 47);
      // the names on the roof, letters 3.4 m high, and the banners
      [[170, 862.6, 0], [224, 830, Math.atan2(48.8, -18.5)]].forEach(function (f) { k.at(f[0], f[1], f[2]); for (var x = -11; x < 12; x += 2.75) k.box(x, -1.6, 0.14, 0.14, 47.4, 53.2, 'steel', { plain: true }); k.box(0, -1.6, 23, 0.14, 49.2, 49.4, 'steel'); daisy(k, -9.6, 51.2, -1.3, 1.9, 'bsRedN'); D.text(k, "DAISY'S", 1.6, 49.6, -1.3, 3.3, 'bsRedN', { t: 1, wide: 0.85, deep: 0.2, both: true }); }); k.at();
    },
    detail: [function (k) {
      var E = [110, 802.4, 206.9, 802.4, 212.5, 803.2, 231, 852, 231, 862.6, 110, 862.6]; D.along(k, E, 5.6, function (u, i) { k.box(0, 0.55, 3.4, 1.1, 12, 31.4, 'bsBay', { e: 0, fl: 4, under: true, top: 'copper' }); k.box(0, 0.62, 3.7, 1.3, 31.2, 31.9, 'copper', { plain: true, under: true }); k.quad([-2.3, 3.6, 1.5], [2.3, 3.6, 1.5], [2.3, 4.9, 0.15], [-2.3, 4.9, 0.15], 'awnR', { plain: true }); k.quad([2.3, 4.9, 0.15], [2.3, 3.6, 1.5], [-2.3, 3.6, 1.5], [-2.3, 4.9, 0.15], 'awnR', { plain: true }); void i; void u; }, { e: 1.6, only: [2, 4] });
    }, function (k) {
      var E = [110, 802.4, 206.9, 802.4, 212.5, 803.2, 231, 852, 231, 862.6, 110, 862.6], W = [14, 809, 31.5, 809, 31.5, 802.5, 110, 802.5, 110, 862.5, 14, 862.5]; D.along(k, E, 5.6, function (u, i) { k.box(0, 0.7, 0.5, 1.3, 44.2, 46, 'copper', { plain: true, under: true }); if (i % 4 === 1) { k.box(0, 0.75, 0.1, 1.5, 32.6, 32.8, 'steel'); k.box(0, 1.25, 1.9, 0.12, 22.6, 32.6, 'bsRed', { plain: true }); daisy(k, 0, 29.8, 1.33, 0.75, 'bsWh'); } }, { ends: true, e: 1.6, only: [2, 4] });
      D.along(k, W, 4.4, function (u, i) { k.quad([-1.9, 3.6, 1.5], [1.9, 3.6, 1.5], [1.9, 4.9, 0.15], [-1.9, 4.9, 0.15], 'awnR', { plain: true }); k.quad([1.9, 4.9, 0.15], [1.9, 3.6, 1.5], [-1.9, 3.6, 1.5], [-1.9, 4.9, 0.15], 'awnR', { plain: true }); void i; }, { e: 1.4, only: [4, 5] });
      // the old main door on 34th Street: columns, a clock, four stone maidens stand for the four seasons
      k.at(172, 862.6, 0); k.box(0, 0.7, 13, 1.4, 0, 1.0, 'granite'); [-5.6, -1.9, 1.9, 5.6].forEach(function (x) { k.column(x, 1.5, 0.5, 0.15, 7.2, 'bsP', { n: 10 }); k.figure(x, 8.6, 1.4, 3, 'bsP'); }); k.beam(-6.8, 6.8, 2.3, 2.2, 7.2, 1.4, 'bsP'); D.clock(k, 0, 10.2, 1.0, 0.9, { rim: 'gold' }); k.box(0, 0.5, 2.4, 0.9, 8.6, 11.6, 'bsP', { plain: true }); D.text(k, "DAISY'S", 0, 7.5, 2.42, 0.62, 'gold', { t: 1.1 });
    }]
  });
  S('bsBay', { kind: 1, bay: 1.12, fh: 4.7, w: 1.02, h: 3.2, sill: 0.8, n: 1, dep: 0.06, px: 1, py: 2, fr: 0.06, span: 1, sp: '#39473f', tex: 'stucco', wall: '#39473f', mu: '#4d5b52', bl: 0.25, e: 0 });

  // ------------------------------------------------------------------ the old General Post Office (1913), now the train hall
  S('po', { kind: 1, bay: 5.0, fh: 14, w: 2.5, h: 10.6, sill: 1.6, n: 1, dep: 0.7, px: 3, py: 6, fr: 0.09, tex: 'stucco', wall: '#bab4a6', mu: '#3a4038', jh: 0.8, jw: 1.8, rough: 0.68, grit: 0.75, bl: 0, e: 1.4, lit: 1.6 }); S('poP', { kind: 0, jh: 0, jw: 0 }, 'po'); S('poQ', { kind: 0 }, 'po'); S('poF', { kind: 6, jh: 0, jw: 0 }, 'po'); S('poAt', { bay: 5.0, fh: 4.6, w: 1.7, h: 1.9, sill: 1.6, px: 2, py: 2, dep: 0.4 }, 'po');
  S('poGlass', { kind: 1, bay: 2, fh: 2, w: 1.92, h: 1.92, sill: 0.04, n: 1, dep: 0.02, px: 1, py: 1, fr: 0.05, tex: 'stucco', wall: '#8c979b', mu: '#a7b0b2', gl: '#d5e6ec', f0: 0.2, bl: 0, e: 0, lit: 3, grit: 0.15 });
  L.add('farley', {
    x: -420, z: 1041, local: true, near: 280, cut: [[-411.5, 1041.2, 5]],
    shell: function (k) {
      var M = [-534, 984.2, -323, 984.2, -323, 1097.8, -534, 1097.8], i, H = [-383, 1006.7, -336.4, 1006.7, -336.4, 1075.4, -383, 1075.4], C = [-427, 996.4, -409.1, 996.4, -409.1, 1055.1, -427, 1055.1], W = [-525.2, 990, -427.6, 990, -427.6, 1086.4, -525.2, 1086.4], E = [-402.8, 987.7, -319, 987.7, -319, 1092.4, -402.8, 1092.4]; k.flood = ['#fff0d6', 0.4, 0.35, 0, 32];
      k.prism(M, 0, 5, 'poAt', { fl: 1, sides: [0, 2, 3] }); k.prism(M, 5, 20.4, 'po', { fl: 1, sides: [0, 2, 3] }); k.prism(M, 20.4, 26.6, 'poQ', { sides: [0, 2, 3] }); D.crown(k, M, 23.6, 'poP', 1.5); D.band(k, M, 4.7, 'poP', 0.35); D.band(k, M, 20.2, 'poP', 0.3); // behind the cornice a gutter, then the attic round two courts: the narrow one between the two halves, and the hall's; five lift houses (all from the scan)
      k.cap(M, 26.6, 'gravel', { holes: [H, C] }); [[W, 28.6, []], [E, 29.9, [H]]].forEach(function (p) { k.prism(p[0], 26.6, p[1], 'poAt', { fl: 1 }); k.cap(p[0], p[1], 'gravel', { holes: p[2] }); D.band(k, p[0], p[1] - 0.6, 'poP', 0.3); }); for (i = 0; i < 4; i++) { var c0 = i * 2, c1 = (i * 2 + 2) % 8; k.wall(C[c1], C[c1 + 1], C[c0], C[c0 + 1], 9.6, 26.6, 'poAt', { fl: 4 }); k.wall(H[c1], H[c1 + 1], H[c0], H[c0 + 1], 15, 29.9, 'poQ'); } k.cap(C, 9.6, 'gravel'); [[-506.7, 1013.8], [-506.7, 1077.6], [-455.7, 1013.8], [-455.7, 1077.6], [-444.4, 1041.2]].forEach(function (p) { k.box(p[0], p[1], 11.6, 12, 28.6, 35.6, 'poQ', { top: 'gravel' }); });
      // the hall's roof: four long vaults of glass over the old sorting court
      for (i = 0; i < 4; i++) { var z0 = 1006.7 + i * 17.18, secs = [], j; for (j = 0; j <= 8; j++) { var u = j / 8; secs.push([-383, -336.4].map(function (x) { return [x, 20 + Math.sin(u * PI) * 5.4, z0 + u * 17.18]; })); } k.loft(secs, 'poGlass', { win: true, flip: true }); [-383, -336.4].forEach(function (x, e) { var A = []; for (j = 0; j <= 8; j++) A.push([x, 20 + Math.sin(j / 8 * PI) * 5.4, z0 + j / 8 * 17.18]); k.poly(e ? A : A.reverse(), 'poGlass', { n: [e ? 1 : -1, 0, 0], win: true }); }); }
      // the avenue front: end pavilions, and between them twenty columns above the great stair
      [[981.9, 997.6], [1084.2, 1099.7]].forEach(function (z) { var P = [-323, z[0], -306.2, z[0], -306.2, z[1], -323, z[1]], cz = (z[0] + z[1]) / 2; k.prism(P, 0, 26.6, 'poQ', { sides: [0, 2] }); k.at(-306.2, cz, PI / 2); var w = z[1] - z[0]; k.face(-w / 2, 0, w / 2, 0, 0, [0, 0, w, 0, w, 26.6, 0, 26.6], [k.arch(w / 2, 6.6, 4.4, 8.2, 12), [w / 2 - 3, 0.15, w / 2 + 3, 0.15, w / 2 + 3, 4.1, w / 2 - 3, 4.1]], 'poQ', { deep: 1.2, fill: 'winBig', rim: false }); k.at(); D.crown(k, P, 23.6, 'poP', 1.5); D.band(k, P, 20.2, 'poP', 0.3); k.cap(P, 26.6, 'gravel'); k.prism(L.grow(P, -1.2), 26.6, 31.8, 'poAt', { fl: 1, top: 'gravel' }); D.band(k, L.grow(P, -1.2), 31.2, 'poP', 0.35); });
      k.wall(-318.6, 997.6, -318.6, 1084.2, 5, 20.6, 'poWin', { fl: 1, n: 21, e: 0.2 }); k.prism([-323, 997.6, -307.6, 997.6, -307.6, 1084.2, -323, 1084.2], 20.6, 26.6, 'poP', { sides: [1] }); k.cap([-323, 997.6, -307.6, 997.6, -307.6, 1084.2, -323, 1084.2], 20.6, 'poP', { down: true }); k.cap([-323, 997.6, -307.6, 997.6, -307.6, 1084.2, -323, 1084.2], 26.6, 'gravel'); D.crown(k, [-307.6, 1084.2, -307.6, 997.6], 23.6, 'poP', 1.5, { open: true });
      k.flood = ['#ffe9c4', 1.0, 0.8, 0, 32]; k.far(true); for (i = 0; i < 20; i++) k.lathe(-309.2, 999.8 + i * 4.316, [[1.0, 5], [0.92, 18.2], [1.3, 20.6]], 8, 'poF', { win: 20 }); k.far(false);
      // the stair, the whole width of it
      for (i = 0; i < 14; i++) { var st = [-306.8 + 0.42 * i, 1040.9]; k.box(st[0] - 5, st[1], 10.4, 86.4, i === 0 ? 0 : 0, 5 - i * 0.35, 'granite', { plain: true }); k.solid(st[0] - 5, st[1], 5.2, 43.2, 0, 5 - i * 0.35); } k.flood = null;
      [[-534, -427, 984.2, 1097.8, 26.6], [-409.1, -383, 984.2, 1097.8, 26.6], [-336.4, -318.6, 984.2, 1097.8, 26.6], [-383, -336.4, 984.2, 1006.7, 26.6], [-383, -336.4, 1075.4, 1097.8, 26.6], [-427, -409.1, 984.2, 996.4, 26.6], [-427, -409.1, 1055.1, 1097.8, 26.6], [-427, -409.1, 996.4, 1055.1, 9.6], [-383, -336.4, 1006.7, 1075.4, 24], [-525.2, -427.6, 990, 1086.4, 28.6], [-402.8, -383, 987.7, 1092.4, 29.9], [-336.4, -319, 987.7, 1092.4, 29.9], [-383, -336.4, 987.7, 1006.7, 29.9], [-383, -336.4, 1075.4, 1092.4, 29.9]].forEach(function (b) { k.solid((b[0] + b[1]) / 2, (b[2] + b[3]) / 2, (b[1] - b[0]) / 2, (b[3] - b[2]) / 2, b[4] > 27 ? 26 : 0, b[4]); }); k.solid(-314.6, 989.7, 8.4, 7.9, 0, 31); k.solid(-314.6, 1092, 8.4, 7.8, 0, 31);
    },
    detail: [function (k) { k.flood = ['#ffe9c4', 1.1, 0.9, 0, 32]; for (var i = 0; i < 10; i++) k.column(-309.2, 999.8 + i * 4.316, 0.98, 5, 20.6, 'poP', { order: 1, fluted: 'poF', n: 14 }); }, function (k) { k.flood = ['#ffe9c4', 1.1, 0.9, 0, 32]; for (var i = 10; i < 20; i++) k.column(-309.2, 999.8 + i * 4.316, 0.98, 5, 20.6, 'poP', { order: 1, fluted: 'poF', n: 14 }); }, function (k) {
      k.flood = ['#fff0d6', 0.5, 0.4, 0, 32]; k.at(-307.6, 1040.9, PI / 2); D.text(k, 'NEITHER SNOW NOR RAIN NOR HEAT NOR GLOOM OF NIGHT STAYS THESE COURIERS FROM THE SWIFT COMPLETION OF THEIR APPOINTED ROUNDS', 0, 21.9, 0.06, 0.8, 'sash', { t: 0.75, wide: 0.72, gap: 1.75 });
      k.at(); D.along(k, [-323, 984.2, -323, 1097.8], 1, function () {}, {}); var M = [-534, 984.2, -323, 984.2, -323, 1097.8, -534, 1097.8]; D.along(k, M, 5, function () { k.box(0, 0.35, 1.5, 0.8, 5, 18.4, 'poF', { plain: true }); k.box(0, 0.45, 2, 1.1, 18.4, 20.4, 'poP', { plain: true }); }, { ends: true, e: 1.4, only: [0, 2] });
    }, function (k) { k.flood = ['#fff0d6', 0.5, 0.4, 0, 32]; [[989.7], [1092]].forEach(function (z) { k.at(-306.2, z[0], PI / 2); [-6.4, -4, 4, 6.4].forEach(function (x) { k.box(x, 0.3, 1.5, 0.7, 5, 18.4, 'poF', { plain: true }); k.box(x, 0.4, 2, 1, 18.4, 20.4, 'poP', { plain: true }); }); k.flood = null; k.box(0, 0.9, 7.2, 1.9, 4.2, 4.9, 'black', { under: true }); D.text(k, 'TO TRAINS', 0, 4.3, 1.88, 0.45, 'neonW', { t: 1 }); k.flood = ['#fff0d6', 0.5, 0.4, 0, 32]; }); }]
  });
  S('poWin', { bay: 4.1, fh: 15.6, w: 2.6, h: 12.6, sill: 1.4, px: 3, py: 7, dep: 0.4 }, 'po');

  // ------------------------------------------------------------------ the great deco hotel on Eighth Avenue (1930), red letters on its roof
  S('ny', { kind: 1, bay: 3.0, fh: 3.05, w: 1.25, h: 1.7, sill: 0.75, n: 1, dep: 0.22, px: 1, py: 2, span: 1, sp: '#8d7f6c', tex: 'brickbuff', wall: '#97806a', mu: '#4b4741', bl: 0.5, e: 1.0 }); S('nyP', { kind: 0, tex: 'stucco', wall: '#b5a996' }, 'ny'); S('nyShop', { bay: 6, fh: 6, w: 4.8, h: 4.8, sill: 0.4, n: 2, span: 0, tex: 'stucco', wall: '#a99d89', bl: 0, lit: 5, dep: 0.4 }, 'ny');
  L.add('newYorker', {
    x: -319, z: 832, near: 220, high: 90, cut: [[-320.5, 833, 3]],
    shell: function (k) {
      var B = [-344.2, 802.5, -291.3, 802.5, -291.3, 862.5, -344.2, 862.5], x0 = -344.2, x1 = -291.3;
      k.prism(B, 0, 6.4, 'nyShop', { fl: 1 }); k.prism(B, 6.4, 16.3, 'ny', { fl: 3 }); D.band(k, B, 6, 'nyP', 0.35); D.band(k, B, 15.8, 'nyP', 0.35); k.cap(B, 16.3, 'gravel');
      // four light courts cut into each long side, and setbacks that climb to a slab
      var cross = function (a, b, c, d, w) { return [a, c, -329.9, c, -329.9, w[0], -323.3, w[0], -323.3, c, -312.8, c, -312.8, w[0], -306.5, w[0], -306.5, c, b, c, b, 828.6, -305.1, 828.6, -305.1, 837.1, b, 837.1, b, d, -306.5, d, -306.5, w[1], -312.8, w[1], -312.8, d, -323.3, d, -323.3, w[1], -329.9, w[1], -329.9, d, a, d, a, 837.1, -330.7, 837.1, -330.7, 828.6, a, 828.6]; }, W = [815.8, 849.1];
      [[x0, x1, 802.5, 862.5, 16.3, 62.8], [x0, -294.5, 805.6, 859.5, 62.8, 76.3], [-341, -297.7, 807.8, 857.7, 76.3, 89], [-338, -300.6, 811.4, 853.6, 89, 101]].forEach(function (l) { var P = cross(l[0], l[1], l[2], l[3], W); k.prism(P, l[4], l[5], 'ny', { e: 0.7 }); k.cap(P, l[5], 'gravel'); if (l[4] < 60 || l[5] > 100) k.parapet(P, l[5], 1.3, 'nyP'); });
      var T1 = [-336.7, 813, -302.2, 813, -302.2, 851.4, -336.7, 851.4], T2 = [-330.7, 815.8, -305.1, 815.8, -305.1, 849, -330.7, 849], T3 = [-326.6, 822.1, -309.7, 822.1, -309.7, 843.1, -326.6, 843.1]; k.flood = ['#ffd9a8', 0.1, 0.8, 95, 136]; k.prism(T1, 101, 113, 'ny'); k.cap(T1, 113, 'gravel'); k.parapet(T1, 113, 1.2, 'nyP'); k.prism(T2, 113, 127, 'ny'); k.cap(T2, 127, 'gravel'); k.parapet(T2, 127, 1.4, 'nyP'); k.prism(T3, 127, 135.8, 'nyP', { top: 'gravel' }); k.flood = null;
      [[-304.6, 832.4, PI / 2], [-331.2, 832.4, -PI / 2]].forEach(function (f) { k.at(f[0], f[1], f[2]); for (var i = 0; i < 2; i++) { var y = i ? 128.4 : 134; D.text(k, i ? 'YORKISH' : 'NEW', 0, y, 0.3, i ? 4.4 : 4.4, 'neonR', { t: 1.15, wide: 0.86, deep: 0.35, both: true }); } for (var x = -15; x < 16; x += 10) { k.box(x, -0.4, 0.2, 0.2, 127, 138.6, 'steel', { plain: true }); } k.box(0, -0.4, 31, 0.2, 133.2, 133.5, 'steel'); }); k.at();
      D.block(k, B, 62);
    },
    detail: function (k) { k.at(-291.3, 832.5, PI / 2); k.box(0, 1.6, 16, 3.2, 4.6, 5.4, 'bronze', { under: true }); D.text(k, 'THE INSOMNIAC', 0, 5.5, 3.1, 0.8, 'neonR', { t: 1.1 }); k.quad([-4, 0.15, 0.12], [4, 0.15, 0.12], [4, 4.4, 0.12], [-4, 4.4, 0.12], 'door'); var B = [-344.2, 802.5, -291.3, 802.5, -291.3, 862.5, -344.2, 862.5]; D.along(k, B, 6, function () { k.box(0, 0.15, 0.8, 0.5, 6.4, 18.4, 'nyP', { plain: true }); }, { ends: true, e: 1, only: [0, 1, 2] }); }
  });

  // ------------------------------------------------------------------ 1 Penn Plaza (1972), 2 Penn (1968, its glass front of 2023)
  S('p1', { kind: 1, bay: 1.55, fh: 3.7, w: 1.42, h: 2.2, sill: 0.8, n: 1, dep: 0.14, px: 1, py: 1, fr: 0.04, span: 1, sp: '#1f2124', tex: 'stucco', wall: '#7d8184', mu: '#2a2c2f', gl: '#a9b2ba', f0: 0.16, bl: 0.3, e: 0.4, metal: 0.4, rough: 0.4, grit: 0.25 }); S('p1D', { wall: '#1f2124', w: 1.46 }, 'p1'); S('p1P', { kind: 0, wall: '#232528' }, 'p1'); S('p1Lob', { kind: 1, bay: 4.6, fh: 9, w: 4.4, h: 8.7, sill: 0.1, n: 3, mw: 0.08, py: 2, dep: 0.1, bl: 0, lit: 5, span: 0 }, 'p1D');
  L.add('penn1', {
    x: -146, z: 924, near: 200, high: 90, cut: [[-132, 924.9, 4]],
    shell: function (k) {
      var A = [-206.9, 912.1, -197.8, 912.1, -197.8, 907.5, -123.7, 907.5, -123.7, 912, -114.6, 912, -114.6, 934.2, -123.5, 934.2, -123.5, 939, -197.5, 939, -197.5, 934.5, -206.9, 934.5], B = [-206.9, 907, -161, 907, -161, 901.6, -124.8, 901.6, -124.8, 893.6, -68.8, 893.6, -68.8, 953, -124, 953, -124, 945, -161, 945, -161, 939.4, -206.9, 939.4];
      k.prism(B, 0, 9.6, 'p1Lob', { fl: 1 }); k.prism(B, 9.6, 25.1, 'p1D', { fl: 4 }); k.cap(B, 25.1, 'gravel'); k.prism([-160, 901.7, -87.2, 901.7, -87.2, 945, -160, 945], 25.1, 46.3, 'p1D', { fl: 6, top: 'gravel' }); k.prism(A, 25.1, 212, 'p1D', { fl: 50, each: function (i) { return i === 2 || i === 8 ? { s: 'p1' } : null; } }); k.prism(A, 212, 225.4, 'p1P'); k.cap(A, 225.4, 'tar'); k.lathe(-160, 923, [[0.5, 225], [0.3, 243], [0.06, 262]], 5, 'steel');
      k.solid(-137.8, 923.3, 69, 21.7, 0, 25); k.solid(-96.4, 923.3, 27.6, 29.7, 0, 25);
    }
  });
  S('p2', { kind: 1, bay: 1.6, fh: 4.1, w: 1.55, h: 3.3, sill: 0.75, n: 1, dep: 0.05, px: 1, py: 1, fr: 0.03, span: 1, sp: '#52606b', tex: 'stucco', wall: '#5d666c', mu: '#7c868c', gl: '#c4d6e2', f0: 0.26, bl: 0.2, e: 0.1, metal: 0.3, rough: 0.3, grit: 0.2 }); S('p2B', { bay: 3.2, fh: 5.2, w: 3.1, h: 4.8, sill: 0.2, span: 0, wall: '#8a9196', gl: '#d9e6ee', lit: 2, bl: 0 }, 'p2'); S('p2C', { kind: 0, tex: 'concrete', wall: '#a7a49d', rough: 0.7 });
  L.add('penn2', {
    x: -52, z: 1041, near: 210, high: 60, cut: [[-60.8, 1039.2, 3], [-26.6, 1040.2, 3]],
    shell: function (k) {
      var B = [-83.4, 987.2, -41.2, 987.2, -41.2, 1094.8, -83.4, 1094.8], F = [-41.2, 976, -20, 976, -20, 1107, -41.2, 1107]; k.prism(B, 0, 12.4, 'p1Lob', { fl: 1 }); k.prism(B, 12.4, 126, 'p2', { fl: 27 }); k.cap(B, 126, 'gravel'); k.parapet(B, 126, 1.4, 'p2C'); k.box(-62, 1036, 14, 50, 126, 132, 'p2C', { top: 'gravel' });
      // two storeys of glass held up over the sidewalk by a row of tall square columns
      k.prism(F, 14.4, 25, 'p2B', { fl: 2 }); k.cap(F, 14.4, 'p2C', { down: true }); k.cap(F, 25, 'gravel'); k.prism([-41.2, 1003, -27, 1003, -27, 1080, -41.2, 1080], 25, 31.5, 'p2B', { fl: 1, top: 'gravel' }); D.band(k, F, 14, 'p2C', 0.3); D.band(k, F, 25, 'p2C', 0.25);
      for (var i = 0; i < 11; i++) { var z = 979 + i * 12.5; k.box(-21.6, z, 1.5, 1.7, 0, 14.4, 'p2C', { plain: true, top: null }); k.solid(-21.6, z, 0.75, 0.85, 0, 14); } k.box(-34, 1040, 9, 24, 0, 11, 'p1Lob', { top: 'p2C' }); k.at(-29.4, 1040, PI / 2); k.box(0, 0.6, 22, 0.8, 7.6, 9.6, 'black', { under: true }); D.text(k, 'PENN STATION', 0, 8, 1.05, 1.2, 'neonW', { t: 1 }); k.at();
      k.solid(-62.3, 1041, 21.1, 53.8, 0, 126); k.solid(-34, 1040, 4.5, 12, 0, 11);
    },
    detail: function (k) { k.at(-30, 1041, 0); for (var z = -60; z < 62; z += 6) for (var x = -8; x < 9; x += 5) k.box(x, z, 0.35, 2.6, 14.25, 14.38, 'glow', { under: true, plain: true }); }
  });

  // ------------------------------------------------------------------ the old Hotel Martinique (1898 to 1911): French Renaissance with a green mansard
  S('mq', { kind: 1, bay: 3.2, fh: 3.75, w: 1.5, h: 2.4, sill: 0.6, n: 1, dep: 0.3, px: 2, py: 2, tex: 'stucco', wall: '#a89c86', mu: '#33342f', jh: 0.62, bl: 0.45, e: 1.0, grit: 0.95 }); S('mqP', { kind: 0, jh: 0 }, 'mq'); S('mqShop', { bay: 4.8, fh: 6, w: 3.8, h: 4.9, sill: 0.4, n: 1, dep: 0.4, bl: 0, lit: 5, px: 2, py: 2 }, 'mq'); S('mqRoof', { kind: 2, bay: 0, fh: 0.8, h: 0.04, w: 1, mw: 0, tex: 'stucco', wall: '#5f8a79', sp: '#3f6154', rough: 0.7, grit: 0.7, e: 0 });
  L.add('martinique', {
    x: 348, z: 1008, local: true, near: 200, high: 40, cut: [[361, 971.8, 0.6], [352.8, 1006, 3]],
    shell: function (k) {
      var B = [349.3, 998.8, 361, 1001.5, 371.1, 1001.5, 371.1, 1031.6, 335.4, 1031.6, 332.8, 1029.2, 323.2, 1005.5], A = [340.8, 971.8, 361, 971.8, 361, 1001.4, 349.3, 1001.4, 349.3, 993, 345, 993, 345, 983.2, 340.8, 983.2]; k.prism(B, 0, 6.2, 'mqShop', { fl: 1 }); k.prism(B, 6.2, 57, 'mq', { fl: 14 }); k.prism(A, 0, 57, 'mq'); k.cap(A, 57, 'gravel'); [5.9, 17.4, 44.6].forEach(function (y) { D.band(k, B, y, 'mqP', 0.4); }); D.crown(k, B, 50, 'mqP', 1.1); D.crown(k, B, 56.4, 'mqP', 0.8); k.cap(B, 57.6, 'mqP');
      D.mansard(k, L.grow(B, -0.7), 57.6, 66.4, [[0, 0], [0.7, 0.25], [2.1, 0.75], [4.2, 1]], 'mqRoof'); var T = L.grow(B, -4.9); k.cap(T, 66.4, 'gravel'); D.dormers(k, L.grow(B, -0.7), 57.8, { step: 3.2, w: 2, h: 2.9, s: 'mqP', roof: 'mqRoof', e: 1.2, only: [3, 5, 2], back: 0.1 }); D.dormers(k, L.grow(B, -1.6), 62.2, { step: 6.4, w: 1.3, h: 1.4, s: 'mqRoof', round: true, e: 3, only: [3, 5, 2] });
      // the high pavilion over 32nd Street, its little dome
      k.box(353.5, 1023.6, 14, 11, 57.6, 69, 'mqP', { plain: true, top: null }); var Q = [346.5, 1018.1, 360.5, 1018.1, 360.5, 1029.1, 346.5, 1029.1]; D.mansard(k, Q, 69, 76, [[0, 0], [1, 0.4], [3, 1]], 'mqRoof'); k.cap(L.grow(Q, -3), 76, 'mqRoof'); D.dormers(k, Q, 64.4, { n: 3, step: 4, w: 2.2, h: 3, s: 'mqP', round: true, only: [2] }); k.dome(353.5, 1024, 2.6, 76, 3.2, 12, 'mqRoof'); k.lathe(353.5, 1024, [[0.3, 79], [0.05, 82]], 5, 'copper'); D.tank(k, 340, 1012, 66.4, 2);
      k.solid(353, 1018, 18, 13.6, 0, 57); k.solid(336, 1016, 9, 10, 0, 57); k.solid(353, 985, 8, 14, 0, 57);
    },
    detail: function (k) {
      var B = [371.1, 1031.6, 335.4, 1031.6, 332.8, 1029.2, 323.2, 1005.5]; [[353.2, 1031.6, 0, 35.7], [328, 1017.3, Math.atan2(-23.7, 9.6), 25.6]].forEach(function (f) { k.at(f[0], f[1], f[2]); var n = Math.round((f[3] - 2) / 3.2), i, y; for (i = 0; i < n; i++) { var x = (i - (n - 1) / 2) * (f[3] - 2) / n; [17.9, 45.1].forEach(function (y) { k.box(x, 0.5, 1.9, 0.9, y, y + 0.14, 'mqP', { plain: true, under: true }); for (var j = -4; j < 5; j++) k.box(x + j * 0.22, 0.9, 0.04, 0.04, y, y + 1, 'sash', { plain: true, top: null }); k.box(x, 0.9, 1.9, 0.07, y + 0.95, y + 1.02, 'sash', { plain: true }); }); k.box(x, 0.15, 2.1, 0.4, 24, 24.4, 'mqP', { plain: true }); k.box(x + (f[3] - 2) / n / 2, 0.5, 0.5, 1, 48.4, 50.4, 'mqP', { plain: true, under: true }); } void y; }); void B;
      k.at(353.2, 1031.6, 0); k.box(0, 1.5, 6, 3, 4, 4.4, 'black', { under: true }); D.text(k, 'HERALD ARMS', 0, 4.5, 2.9, 0.6, 'neonW');
    }
  });

  // ------------------------------------------------------------------ Herald Towers, the old Hotel McAlpin (1912), once the biggest hotel in the world
  S('ht', { kind: 1, bay: 3.05, fh: 3.35, w: 1.25, h: 1.85, sill: 0.75, n: 1, dep: 0.2, px: 1, py: 2, tex: 'brick', wall: '#73493c', mu: '#c9c4b8', bl: 0.5, e: 1.0 }); S('htS', { tex: 'stucco', wall: '#b9b2a2', mu: '#6e6b63', jh: 0.7 }, 'ht'); S('htP', { kind: 0, jh: 0 }, 'htS'); S('htA', { kind: 5, bay: 4.6, fh: 5.6, w: 2.6, h: 4.6, sill: 0.4, px: 2, py: 3, bl: 0.1 }, 'htS'); S('htShop', { kind: 1, bay: 5, fh: 5.6, w: 4.4, h: 4.6, sill: 0.3, n: 1, dep: 0.4, px: 2, py: 1, bl: 0, lit: 6, wall: '#4a4640' }, 'htS');
  L.add('herald', {
    x: 320, z: 922, local: true, near: 220, high: 60, cut: [[324.1, 922.4, 3]],
    shell: function (k) {
      var B = [287.8, 893, 348.8, 893, 348.8, 952.8, 303.3, 952.9, 288.7, 915.1], P = [287.8, 893, 348.8, 893, 348.8, 907.4, 340.4, 907.4, 340.4, 923.2, 348.8, 923.2, 348.8, 952.8, 303.3, 952.9, 297.1, 937.1, 325.1, 937.1, 325.1, 930.9, 294.9, 930.9, 288.7, 915.1, 325.1, 915.1, 325.1, 909.3, 287.9, 909.3];
      k.prism(B, 0, 5.8, 'htShop', { fl: 1 }); k.prism(B, 5.8, 11, 'htA', { fl: 1 }); k.prism(B, 11, 21.3, 'htS', { fl: 3 }); k.cap(B, 21.3, 'gravel'); D.band(k, B, 5.4, 'htP', 0.4); D.band(k, B, 10.8, 'htP', 0.35); D.band(k, B, 20.8, 'htP', 0.4);
      k.prism(P, 21.3, 73.2, 'ht', { e: 0.8 }); k.prism(P, 73.2, 91.4, 'htS', { e: 0.8 }); D.band(k, P, 73, 'htP', 0.45); D.crown(k, P, 82, 'htP', 0.9); D.crown(k, P, 90.4, 'htP', 1.1); k.cap(P, 91.6, 'gravel'); [[320, 900, 44, 9], [324, 944.6, 40, 9], [322, 922.6, 40, 8]].forEach(function (b) { k.box(b[0], b[1], b[2], b[3], 91.6, 98.2, 'htS', { top: 'gravel' }); }); D.tank(k, 336, 928, 98.2, 2.4); D.tank(k, 344, 944, 98.2, 2.2);
      k.solid(320, 922.9, 29, 30, 0, 21); k.solid(320, 901, 32, 8, 0, 90); k.solid(326, 945, 23, 8, 0, 90);
    },
    detail: function (k) { var B = [287.8, 893, 348.8, 893, 348.8, 952.8, 303.3, 952.9, 288.7, 915.1]; D.along(k, B, 5, function (u, i) { k.box(0, 0.3, 4.6, 0.5, 4.3, 5.4, ['bsRed', 'awnK', 'awnN', 'awnG'][i % 4], { under: true, plain: true }); }, { e: 0.8, only: [2, 3, 0] }); var names = ['SOLE MATES', 'HAUL', 'PHONE HOME', 'SOCK DRAWER']; [-15, -5, 5, 15].forEach(function (x, i) { k.at(326 + x, 952.9, 0); D.text(k, names[i], 0, 4.55, 0.6, 0.55, 'neonW'); }); }
  });

  // ------------------------------------------------------------------ the shopping mall on Herald Square (a store of 1910 in a coat of mirror glass)
  S('ml', { kind: 1, bay: 1.7, fh: 2.6, w: 1.64, h: 2.54, sill: 0.03, n: 1, dep: 0.02, px: 1, py: 1, fr: 0.03, tex: 'stucco', wall: '#4b565e', mu: '#59656d', gl: '#aebfca', f0: 0.42, bl: 0, e: 0, lit: 0.25, grit: 0.15 }); S('mlP', { kind: 0, wall: '#7e8a90', metal: 0.4, rough: 0.35 }, 'ml'); S('mlShop', { bay: 5, fh: 7, w: 4.8, h: 6.6, sill: 0.1, n: 2, mw: 0.08, py: 1, f0: 0.08, gl: '#ffffff', lit: 6 }, 'ml');
  L.add('mall33', {
    x: 197, z: 1002, local: true, near: 200, high: 40, cut: [[172.8, 1002.4, 4], [190.3, 1037.3, 2]],
    shell: function (k) {
      var B = [135.6, 971.4, 251, 971.4, 257.7, 984, 257.7, 1032, 135.6, 1032]; k.prism(B, 0, 7.4, 'mlShop', { fl: 1 }); k.prism(B, 7.4, 47.4, 'ml'); k.cap(B, 47.4, 'gravel'); [7.2, 47].forEach(function (y) { D.band(k, B, y, 'mlP', 0.4); }); k.prism([137.2, 974, 252, 974, 252, 1029.6, 137.2, 1029.6], 47.4, 51.7, 'mlP', { top: 'gravel' }); k.prism([143.2, 978.6, 235.9, 978.6, 235.9, 1024.7, 143.2, 1024.7], 51.7, 58, 'mlP', { top: 'gravel' }); k.box(215, 1001, 28, 13, 58, 59.4, 'poGlass');
      k.at(257.7, 1002, PI / 2); k.box(0, 0.35, 22, 0.8, 10, 44, 'ml', { e: 0 }); [-11, 11].forEach(function (x) { k.box(x, 0.7, 0.5, 1.2, 7.4, 49, 'neonB', { plain: true }); }); D.text(k, 'MALL', 13.4, 45, 1, 5, 'neonB', { up: true, t: 1, gap: 1 }); k.box(13.4, 0.5, 5, 0.8, 18.6, 46.4, 'black', { plain: true }); k.at();
      k.box(191.2, 1040.2, 4.8, 17.4, 14, 25, 'copper', { top: 'copper', under: true }); k.solid(196.6, 1001.7, 61, 30.3, 0, 47);   // the old copper bridge over 32nd Street
    },
    detail: function (k) { k.at(191.2, 1040.2, PI / 2); for (var y = 0; y < 3; y++) for (var x = -3; x < 4; x++) [1, -1].forEach(function (q) { k.at(191.2, 1040.2, q * PI / 2); k.quad([x * 2.3 - 0.85, 14.8 + y * 3.4, 2.44], [x * 2.3 + 0.85, 14.8 + y * 3.4, 2.44], [x * 2.3 + 0.85, 17.4 + y * 3.4, 2.44], [x * 2.3 - 0.85, 17.4 + y * 3.4, 2.44], 'dWin'); }); }
  });

  // ------------------------------------------------------------------ the glass store on the west side of Herald Square, bent along Broadway
  S('hs', { kind: 1, bay: 1.9, fh: 4.4, w: 1.84, h: 3.4, sill: 0.8, n: 1, dep: 0.03, px: 1, py: 1, fr: 0.03, span: 1, sp: '#39434c', tex: 'stucco', wall: '#4d565d', mu: '#6c767d', gl: '#8fa6b6', f0: 0.34, bl: 0.05, e: 0, grit: 0.15 }); S('hsGl', { fh: 5.6, bay: 3, w: 2.94, h: 5.5, sill: 0.05, span: 0, gl: '#f0f6f8', f0: 0.08, lit: 6, bl: 0, wall: '#d8dbdb', mu: '#c2c8ca' }, 'hs'); S('hsP', { kind: 0, wall: '#c9cdce', metal: 0.2 }, 'hs');
  L.add('heraldGlass', {
    x: 236, z: 922, local: true, near: 200, high: 40, cut: [[234.8, 918.4, 2]],
    shell: function (k) {
      var B = [223.6, 893, 243.9, 893, 249.5, 896.9, 255.5, 913, 257.5, 923.2, 257.5, 950.6, 255.1, 953, 211.6, 953, 211.6, 923.2, 223.6, 923.2]; k.prism(B, 0, 16.8, 'hsGl', { fl: 3 }); k.prism(B, 16.8, 46.9, 'hs', { fl: 7 }); [5.4, 16.6, 46.6].forEach(function (y) { D.band(k, B, y, 'hsP', 0.3); }); k.cap(B, 46.9, 'gravel'); k.parapet(B, 46.9, 1.2, 'hsP'); k.box(216, 934, 8, 20, 46.9, 51, 'hsP', { top: 'gravel' }); D.tank(k, 238, 922, 46.9, 2.2);
      k.at(257.5, 937, PI / 2); k.box(0, 0.35, 15, 0.6, 18, 34, 'black', { plain: true }); k.quad([-7.2, 18.4, 0.7], [7.2, 18.4, 0.7], [7.2, 33.6, 0.7], [-7.2, 33.6, 0.7], 'hsAd'); k.flood = ['#ffffff', 0.8, 0.8, 18, 34]; D.text(k, 'WEAR IT', 0, 27.4, 0.76, 2.2, 'bsWh', { t: 1.2, wide: 0.8 }); D.text(k, 'ONCE', 0, 23.4, 0.76, 2.8, 'bsWh', { t: 1.2, wide: 0.9 }); D.text(k, 'RETURN IT MONDAY', 0, 20.2, 0.76, 1.0, 'bsWh', { t: 1, wide: 0.7 }); k.flood = null; k.at(); k.solid(240.5, 938, 17, 15, 0, 46); k.solid(236, 908, 12.4, 15, 0, 46); k.solid(252, 918, 4, 6, 0, 46);
    },
    detail: function (k) { k.at(257.5, 937, PI / 2); D.text(k, 'THREADBARE', 0, 6.2, 0.2, 1.3, 'bsRedN', { t: 1.3 }); k.at(240, 953, 0); D.text(k, 'THREADBARE', 0, 6.2, 0.2, 1.3, 'bsRedN', { t: 1.3 }); }
  });
  S('hsAd', { kind: 4, tex: 'stucco', wall: '#d5478a', sp: '#c23f7c', glow: 0.9, grit: 0.05 });

  // ------------------------------------------------------------------ Gilsey House (1871): cast iron painted white, a mansard and a clock on the corner
  S('gil', { kind: 1, bay: 2.9, fh: 4.3, w: 1.55, h: 2.8, sill: 0.6, n: 1, dep: 0.35, px: 1, py: 2, tex: 'stucco', wall: '#c3beb1', mu: '#4a4844', bl: 0.4, e: 0.8, rough: 0.6, grit: 0.6 }); S('gilA', { kind: 5 }, 'gil'); S('gilP', { kind: 0 }, 'gil'); S('gilShop', { bay: 4.4, fh: 5, w: 3.8, h: 4.1, sill: 0.4, n: 1, px: 2, py: 1, bl: 0, lit: 5 }, 'gil'); S('gilRoof', { kind: 2, bay: 0, fh: 0.4, h: 0.05, w: 1, mw: 0, tex: 'tar', wall: '#4d5257', sp: '#33373b', rough: 0.7, e: 0 });
  L.add('gilsey', {
    x: 446, z: 1254, local: true, near: 200, cut: [[447.9, 1251.5, 3]],
    shell: function (k) {
      var B = [441.4, 1238.5, 469, 1238.5, 469, 1267.6, 427.6, 1267.6, 423.2, 1263.6, 417.6, 1249.2, 427, 1249.1]; k.flood = ['#fff2dc', 0.3, 0.2, 4, 30]; k.prism(B, 0, 5.2, 'gilShop', { fl: 1 }); for (var i = 0; i < 5; i++) { k.prism(B, 5.2 + i * 4.5, 9.7 + i * 4.5, i === 3 ? 'gilA' : 'gil', { fl: 1 }); D.band(k, B, 5 + i * 4.5, 'gilP', 0.3); } D.crown(k, B, 26.6, 'gilP', 1.0); k.cap(B, 28.2, 'gilP');
      var M = L.grow(B, -0.5); D.mansard(k, M, 28.2, 38.4, [[0, 0], [0.6, 0.3], [1.4, 0.65], [2.8, 1]], 'gilRoof'); k.cap(L.grow(M, -2.8), 38.4, 'gravel'); D.band(k, L.grow(M, -2.7), 38, 'gilP', 0.25); D.dormers(k, M, 28.4, { step: 2.9, w: 1.7, h: 2.6, s: 'gilP', e: 1, only: [2, 4, 1], min: 3 }); D.dormers(k, L.grow(M, -0.8), 32.8, { step: 5.8, w: 2.6, h: 2.4, s: 'gilP', round: true, e: 1.6, only: [2, 4], min: 3 });
      // the corner pavilion: a steep curved roof, the clock in its brow
      var a = Math.atan2(-4.4, 4), cx = 425.4, cz = 1265.6, yaw = Math.atan2(-(1267.6 - 1263.6), 427.6 - 423.2); yaw = -PI / 4; void a; k.at(cx, cz, yaw); k.box(0, -2.6, 6.8, 5.6, 28.2, 33.4, 'gilP', { plain: true, top: null }); k.quad([-1.6, 28.8, 0.24], [1.6, 28.8, 0.24], [1.6, 32.4, 0.24], [-1.6, 32.4, 0.24], 'dWin'); D.band(k, [-3.4, -5.4, 3.4, -5.4, 3.4, 0.2, -3.4, 0.2], 33, 'gilP', 0.35); D.mansard(k, [-3.5, -5.5, 3.5, -5.5, 3.5, 0.3, -3.5, 0.3], 33.6, 43, [[0, 0], [0.3, 0.35], [1, 0.7], [2.2, 1]], 'gilRoof'); k.cap([-1.3, -3.3, 1.3, -3.3, 1.3, -1.9, -1.3, -1.9], 43, 'gilP'); k.box(0, 0.15, 3.6, 0.9, 34, 37.6, 'gilP', { plain: true }); D.clock(k, 0, 35.8, 0.62, 1.25, { rim: 'gilP' }); k.poly([[-2.2, 37.6, 0.7], [2.2, 37.6, 0.7], [0, 39.4, 0.7]], 'gilP'); k.box(0, -2.6, 3, 1.8, 43, 43.6, 'gilP', { plain: true }); [-1.2, 1.2].forEach(function (x) { k.lathe(x, -2.6, [[0.2, 43.6], [0.05, 45.4]], 5, 'gilP'); }); k.flood = null; k.at();
      k.solid(446.4, 1258.4, 22.6, 9.2, 0, 30); k.solid(448, 1244, 21, 5.5, 0, 30); k.solid(422.6, 1256.4, 4.4, 7, 0, 30, 0);
    },
    detail: function (k) { var B = [441.4, 1238.5, 469, 1238.5, 469, 1267.6, 427.6, 1267.6, 423.2, 1263.6, 417.6, 1249.2, 427, 1249.1]; k.flood = ['#fff2dc', 0.3, 0.2, 4, 30]; for (var f = 0; f < 5; f++) (function (y) { D.along(k, B, 2.9, function (u, i) { k.lathe(-0.5, 0.3, [[0.2, y], [0.17, y + 3.6], [0.28, y + 3.9]], 6, 'gilP'); if (i || 1) k.lathe(0.0, 0.3, [[0.2, y], [0.17, y + 3.6], [0.28, y + 3.9]], 6, 'gilP'); }, { ends: true, e: 1, only: [2, 4], min: 3 }); })(5.6 + f * 4.5); D.along(k, B, 4.4, function (u, i) { k.box(0, 0.35, 3.8, 0.5, 4.0, 4.9, ['awnN', 'awnR', 'awnK', 'awnG'][i % 4], { under: true, plain: true }); }, { e: 0.8, only: [2, 4], min: 3 }); }
  });

  // ------------------------------------------------------------------ the domed hotel on the corner of 28th Street (the Johnston Building, 1903)
  S('nmd', { kind: 1, bay: 3.0, fh: 3.8, w: 1.6, h: 2.4, sill: 0.7, n: 1, dep: 0.3, px: 1, py: 2, tex: 'stucco', wall: '#b8ad99', mu: '#33342f', jh: 0.6, bl: 0.4, e: 0.7 }); S('nmdP', { kind: 0, jh: 0 }, 'nmd'); S('nmdB', { tex: 'brick', wall: '#84584a', jh: 0 }, 'nmd'); S('nmdShop', { bay: 4, fh: 5, w: 3.2, h: 4.2, sill: 0.3, px: 2, py: 2, bl: 0, lit: 5 }, 'nmd');
  L.add('nomad', {
    x: 478, z: 1378, local: true, near: 200, high: 40, cut: [[471.7, 1371.8, 3]],
    shell: function (k) {
      var B = [465, 1363.2, 491.7, 1363.2, 491.7, 1378.5, 478.6, 1378.6, 481.8, 1386.6, 499.2, 1386.6, 499.2, 1393.7, 472.8, 1393.7, 461.9, 1367.2]; k.prism(B, 0, 5.4, 'nmdShop', { fl: 1 }); k.prism(B, 5.4, 13, 'nmd', { fl: 2 }); k.prism(B, 13, 36, 'nmd', { fl: 6 }); k.prism(B, 36, 47.2, 'nmdB', { fl: 3 }); [5, 12.6, 35.6].forEach(function (y) { D.band(k, B, y, 'nmdP', 0.4); }); D.crown(k, B, 46, 'nmdP', 1.2); k.cap(B, 47.6, 'gravel'); k.box(484, 1371, 13, 11, 47.6, 52, 'nmdB', { top: 'gravel' });
      var x = 465.6, z = 1367.4; k.lathe(x, z, [[4.0, 5.4], [4.0, 46]], 12, 'nmd', { win: 24 }); k.lathe(x, z, [[4.6, 46], [5, 47], [4.2, 47.4], [4.1, 50.6], [4.5, 51]], 14, 'nmdP'); k.dome(x, z, 4.1, 51, 5.2, 14, 'mqRoof'); k.lathe(x, z, [[1.0, 56], [0.95, 57.6], [1.2, 57.8], [0.3, 59.2], [0.05, 61.4]], 8, 'copper'); k.solid(478, 1371, 13.6, 7.8, 0, 47); k.solid(485, 1390, 12, 4, 0, 47); k.solid(472, 1380, 5, 12, 0, 47, Math.atan2(10.9, 26.5));
    },
    detail: function (k) { var x = 465.6, z = 1367.4, i, a; for (i = 0; i < 8; i++) { a = -PI + i * PI / 5; k.box(x + Math.sin(a) * 4.15, z + Math.cos(a) * 4.15, 1.1, 0.12, 47.9, 50, 'dWin', { yaw: a, plain: true }); } }
  });

  // ------------------------------------------------------------------ Marble Collegiate Church (1854)
  S('mc', { kind: 5, bay: 5.6, fh: 13.6, w: 2.1, h: 10, sill: 2.2, n: 1, dep: 0.5, px: 2, py: 6, tex: 'stucco', wall: '#bab7af', mu: '#77746c', jh: 0.7, jw: 1.5, bl: 0, gl: '#b6b9de', lit: 2, e: 1.2, grit: 0.85 }); S('mcP', { kind: 0, jh: 0, jw: 0 }, 'mc'); S('mcQ', { kind: 0 }, 'mc'); S('mcB', { bay: 2.6, fh: 7, w: 1.3, h: 5.6, sill: 0.7, px: 1, py: 4, e: 1.1, lit: 0.3, gl: '#ffffff' }, 'mc');
  L.add('marbleChurch', {
    x: 545, z: 1252, local: true, near: 200, high: 30, cut: [[557.8, 1253.3, 3]],
    shell: function (k) {
      k.flood = ['#fff2dc', 0.4, 0.5, 0, 66]; k.prism([523, 1238.6, 562, 1238.6, 562, 1266.6, 523, 1266.6], 0, 13.6, 'mc', { fl: 1 }); D.band(k, [523, 1238.6, 562, 1238.6, 562, 1266.6, 523, 1266.6], 13.2, 'mcP', 0.4); k.at(542.5, 1252.6, 0); k.gable(-19.6, 19.6, -14, 14, 13.6, 21.4, 'slate', 'mcQ', 0.3);
      k.at(562, 1252.6, PI / 2); k.face(-14, 0.5, 14, 0.5, 0, [0, 0, 28, 0, 28, 14.4, 14, 23, 0, 14.4], [k.arch(5, 1.4, 2.4, 7.4, 10), k.arch(23, 1.4, 2.4, 7.4, 10)], 'mcQ', { deep: 0.6, fill: 'mc', noFoot: true }); [-14, 14].forEach(function (x) { k.box(x, 0.3, 2, 2, 0, 19, 'mcQ', { plain: true }); k.lathe(x, 0.3, [[1.3, 19], [1.2, 21.6], [1.5, 22], [0, 28]], 8, 'mcP', { flat: true }); });
      // the tower: door, clock storey, belfry, spire
      var P = [-4.1, -3.6, 4.1, -3.6, 4.1, 4.8, -4.1, 4.8]; k.prism(P, 0, 21, 'mcQ', { sides: [0, 1, 3] }); k.face(-4.1, 4.8, 4.1, 4.8, 0, [0, 0, 8.2, 0, 8.2, 21, 0, 21], [k.arch(4.1, 0.6, 2.8, 4.2, 10), k.arch(4.1, 9, 2.2, 6, 10)], 'mcQ', { deep: 0.9, fill: 'mc' }); k.prism(P, 21, 30.6, 'mcB', { fl: 1, n: 2 }); [20.6, 30.2].forEach(function (y) { D.band(k, P, y, 'mcP', 0.4); }); k.prism(L.grow(P, -0.5), 30.6, 38, 'mcQ'); [0, 1, 2, 3].forEach(function (i) { k.at(562 + 0.6, 1252.6, i * PI / 2); var r = 3.65; k.poly([[0, 32, r], [1.4, 34.4, r], [0, 36.8, r], [-1.4, 34.4, r]], 'mcP', { n: [0, 0, 1] }); D.disc(k, 0, 34.4, r + 0.04, 0.7, 'sash', 12); }); k.at(562, 1252.6, PI / 2); D.crown(k, L.grow(P, -0.5), 37.4, 'mcP', 0.6);
      k.cap(L.grow(P, -0.5), 38.2, 'mcP'); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (c) { k.lathe(c[0] * 3.3, 0.6 + c[1] * 3.4, [[0.6, 38], [0.5, 40.6], [0.7, 40.9], [0, 45.4]], 6, 'mcP', { flat: true }); }); k.lathe(0, 0.6, [[2.7, 38], [2.7, 43.6], [3.1, 44], [2.6, 44.4], [2.2, 47], [2.5, 47.4], [0.3, 63.6], [0.12, 65.8], [0, 65.9]], 8, 'mcP', { flat: true, turn: PI / 8 }); k.flood = null; k.at();
      k.solid(543, 1252.6, 20, 14, 0, 21); k.solid(564.6, 1252.6, 2.4, 4.1, 0, 38);
    },
    detail: function (k) { k.at(567, 1252.6, PI / 2); k.quad([-1.2, 0.6, -0.6], [1.2, 0.6, -0.6], [1.2, 4.4, -0.6], [-1.2, 4.4, -0.6], 'door'); k.steps(0, 0, 5, 0.6, 3, 'granite', 0.4); for (var x = -13; x < 14; x += 0.36) if (Math.abs(x) > 2.8) k.box(x, 2.4, 0.05, 0.05, 0.15, 1.7, 'gold', { plain: true, top: null }); [-8, 8].forEach(function (x) { k.box(x, 2.4, 10.4, 0.07, 1.45, 1.52, 'gold', { plain: true }); k.solid(567 + 2.4, 1252.6 - x, 0.1, 5.2, 0, 1.6); }); k.at(562, 1252.6, 0); D.along(k, [523, 1238.6, 562, 1238.6, 562, 1266.6, 523, 1266.6], 5.6, function () { k.box(0, 0.4, 0.9, 0.9, 0, 12.6, 'mcP', { plain: true, top: null }); k.quad([-0.45, 12.6, 0.85], [0.45, 12.6, 0.85], [0.45, 14, 0], [-0.45, 14, 0], 'mcP'); }, { ends: true, e: 1, only: [0, 2] }); }
  });

  // ------------------------------------------------------------------ the Little Church Around the Corner (1849): low, brown, green copper roofs, a garden with a lychgate
  S('lc', { kind: 5, bay: 3.2, fh: 4.4, w: 1.2, h: 3.2, sill: 0.8, n: 1, dep: 0.35, px: 2, py: 4, tex: 'brickold', wall: '#6b5a4a', mu: '#b0a48e', bl: 0, gl: '#c3b48e', lit: 3, e: 0.7 }); S('lcP', { kind: 0 }, 'lc'); S('lcS', { kind: 0, tex: 'stone', wall: '#8d7a66' }); S('lcRoof', { kind: 2, bay: 0.6, fh: 30, h: 0.02, w: 1, mw: 0.05, tex: 'stucco', wall: '#46534b', sp: '#46534b', mu: '#36423b', rough: 0.7, e: 0 }); S('lcWood', { kind: 0, tex: 'planks', wall: '#5a4433' });
  L.add('littleChurch', {
    x: 648, z: 1246, local: true, near: 170, cut: [[637.5, 1248.4, 2], [669, 1259.5, 2]],
    shell: function (k) {
      k.prism([629.6, 1243.6, 636.2, 1243.6, 636.2, 1250.4, 629.6, 1250.4], 0, 11.6, 'lc', { fl: 2 }); k.lathe(632.9, 1247, [[5.0, 11.4], [4.7, 11.8], [0.2, 17.4], [0, 19.4]], 4, 'lcRoof', { flat: true, turn: PI / 4 });
      k.prism([636.2, 1237.6, 672, 1237.6, 672, 1247.4, 636.2, 1247.4], 0, 5.2, 'lc', { fl: 1 }); k.at(654, 1242.5, 0); k.gable(-18, 18.2, -4.9, 4.9, 5.2, 11, 'lcRoof', 'lcP', 0.4);
      [[651.6, 1251, 5.6], [671.5, 1255.4, 8.4]].forEach(function (g) { k.at(g[0], (1244 + g[1]) / 2, PI / 2); var l = (g[1] - 1244) / 2; k.gable(-l, l, -g[2] / 2, g[2] / 2, 4.6, 9.6, 'lcRoof', 'lcP', 0.35); k.at(); k.prism([g[0] - g[2] / 2, 1244, g[0] + g[2] / 2, 1244, g[0] + g[2] / 2, g[1], g[0] - g[2] / 2, g[1]], 0, 4.6, 'lc', { fl: 1, sides: [1, 3] }); k.at(g[0], g[1], 0); k.face(-g[2] / 2, 0, g[2] / 2, 0, 0, [0, 0, g[2], 0, g[2], 4.6, 0, 4.6], [k.arch(g[2] / 2, 0.15, 2.4, 1.8, 8, 1.7)], 'lcP', { deep: 0.4, fill: 'door', rim: false }); });
      k.at(); k.lathe(663.2, 1256.6, [[3.1, 0], [3.1, 4.6]], 8, 'lcOct', { flat: true, win: 8 }); k.lathe(663.2, 1256.6, [[3.6, 4.4], [0.2, 7.8], [0, 8.6]], 8, 'lcRoof', { flat: true }); k.prism([660, 1247.4, 667.4, 1247.4, 667.4, 1255, 660, 1255], 0, 4.4, 'lc', { fl: 1, top: 'lcRoof' }); [643, 657, 662.4].forEach(function (x) { k.at(x, 1246, 0); k.prism([-0.9, -2, 0.9, -2, 0.9, 0, -0.9, 0], 6, 7.6, 'lcP', { top: 'lcRoof' }); k.quad([-0.6, 6.4, 0.03], [0.6, 6.4, 0.03], [0.6, 7.4, 0.03], [-0.6, 7.4, 0.03], 'dWin'); }); k.at(); k.box(660, 1240, 1.2, 1.2, 8, 13.6, 'lcP', { plain: true });
      // the lychgate at the sidewalk
      k.at(647, 1262.6, 0); [[-1.5, -1.3], [1.5, -1.3], [1.5, 1.3], [-1.5, 1.3]].forEach(function (p) { k.box(p[0], p[1], 0.6, 0.6, 0, 1.3, 'lcS', { plain: true }); k.box(p[0], p[1], 0.26, 0.26, 1.3, 3, 'lcWood', { plain: true }); k.solid(647 + p[0], 1262.6 + p[1], 0.3, 0.3, 0, 3); }); k.box(0, 0, 3.6, 3.2, 2.9, 3.1, 'lcWood', { plain: true, under: true }); k.lathe(0, 0, [[3.5, 2.8], [2.1, 3.9], [0.15, 5.9], [0.1, 6.5], [0, 6.6]], 4, 'lcSl', { flat: true, turn: PI / 4 });
      k.at(); k.solid(632.9, 1247, 3.3, 3.4, 0, 12); k.solid(654, 1242.5, 18, 4.9, 0, 9); k.solid(651.6, 1249, 2.8, 2, 0, 8); k.solid(671.5, 1251, 4.2, 4.4, 0, 8); k.solid(663.4, 1253, 3.3, 6.4, 0, 6);
    },
    detail: function (k) { for (var x = 630; x < 674; x += 0.3) if (Math.abs(x - 647) > 1.6) k.box(x, 1263.6, 0.05, 0.05, 0.15, 1.5, 'black', { plain: true, top: null }); k.box(637.6, 1263.6, 15.4, 0.08, 1.3, 1.38, 'black', { plain: true }); k.box(661.3, 1263.6, 25.4, 0.08, 1.3, 1.38, 'black', { plain: true }); [[640, 1257], [654, 1256]].forEach(function (b) { k.box(b[0], b[1], 1.7, 0.5, 0.45, 0.52, 'lcWood', { plain: true, under: true }); k.box(b[0], b[1] - 0.25, 1.7, 0.06, 0.6, 1, 'lcWood', { plain: true }); }); k.solid(637.6, 1263.6, 7.7, 0.08, 0, 1.5); k.solid(661.3, 1263.6, 12.7, 0.08, 0, 1.5); }
  });
  S('lcOct', { bay: 2, fh: 3.8, w: 1.4, h: 2.8, sill: 0.6, px: 2, py: 2, wall: '#6b5a4a' }, 'lc'); S('lcSl', { kind: 2, bay: 0, fh: 0.32, h: 0.05, w: 1, mw: 0, tex: 'brickold', wall: '#74473a', sp: '#452a24', e: 0 });

  // ------------------------------------------------------------------ 262 Fifth Avenue (2024): a pencil with a blank metal spine full of round holes
  S('f26', { kind: 1, bay: 5.2, fh: 4.75, w: 5.0, h: 3.9, sill: 0.4, n: 2, mw: 0.06, dep: 0.25, px: 1, py: 1, fr: 0.05, tex: 'stucco', wall: '#b9c1c6', mu: '#8a949a', gl: '#c7dbe8', f0: 0.24, bl: 0.2, e: 0.2, metal: 0.5, rough: 0.35, grit: 0.15 }); S('f26P', { kind: 0, wall: '#85898a', jh: 4.75, jw: 2.4, metal: 0.15, rough: 0.6 }, 'f26');
  L.add('fifth262', {
    x: 556, z: 1293, near: 200, high: 100, cut: [],
    shell: function (k) {
      var x0 = 545.6, x1 = 566.4, z0 = 1285.6, z1 = 1299.6; k.wall(x0, z0, x1, z0, 0, 250, 'f26', { n: 4, fl: 52 }); k.wall(x1, z0, x1, z1, 0, 250, 'f26', { n: 3, fl: 52 }); k.wall(x1, z1, x0, z1, 0, 250, 'f26P'); k.wall(x0, z1, x0, z0, 0, 262, 'f26P'); k.cap([x0, z0, x1, z0, x1, z1, x0, z1], 250, 'gravel'); k.box(548.2, 1292.6, 5.2, 14, 250, 262, 'f26P', { plain: true }); k.box(559, 1292.6, 15, 14, 257.4, 262, 'f26P', { plain: true, under: true }); [565.8].forEach(function (x) { k.box(x, 1286.2, 0.8, 0.8, 250, 257.4, 'f26P'); k.box(x, 1299, 0.8, 0.8, 250, 257.4, 'f26P'); });
      k.at(x0, 1292.6, -PI / 2); for (var i = 0; i < 26; i++) { [-3.6, 3.6].forEach(function (x) { D.disc(k, x, 14 + i * 9.3 + (x > 0 ? 4.6 : 0), 0.05, 0.85, 'sash', 10); }); } k.at(556, z1, 0); for (i = 0; i < 24; i++) D.disc(k, -7.4, 30 + i * 9.3, 0.05, 0.85, 'sash', 10); k.at(); D.block(k, [x0, z0, x1, z1], 250);
    }
  });

  // ------------------------------------------------------------------ Madison House (2019): slim, white fluted corners; two old houses on Madison Avenue stand in a notch of its foot (the City's)
  S('mh', { kind: 1, bay: 2.5, fh: 3.95, w: 2.3, h: 3.5, sill: 0.25, n: 1, dep: 0.3, px: 1, py: 1, fr: 0.05, span: 1, sp: '#6c757b', tex: 'stucco', wall: '#c2c4c2', mu: '#8d9498', gl: '#c4d5e0', f0: 0.22, bl: 0.25, e: 0.3, rough: 0.5, grit: 0.3 }); S('mhP', { kind: 0 }, 'mh');
  L.add('east30_15', {
    x: 698, z: 1156, near: 180, high: 100, cut: [[698.1, 1156, 4]],
    shell: function (k) {
      var B = [682.3, 1127.9, 725.9, 1127.6, 726.3, 1136.8, 716.6, 1136.8, 716.8, 1141.8, 697.2, 1141.6, 697.4, 1151.7, 726.3, 1151.7, 726.2, 1157.7, 697.4, 1157.7, 697.5, 1182.4, 674.3, 1182, 674.3, 1155.6, 682.5, 1155.1], T = [686, 1135.2, 714, 1135.2, 716.6, 1137.8, 716.8, 1153.8, 714.2, 1156.4, 696.6, 1156.4, 696.6, 1172, 694, 1174.4, 682.8, 1174.4, 680.3, 1172, 680.3, 1157.6, 682.6, 1155.2, 686, 1155.2]; k.prism(B, 0, 7, 'mhLob', { fl: 1 }); k.prism(B, 7, 38, 'mh', { fl: 8 }); k.cap(B, 38, 'gravel'); k.parapet(B, 38, 1.2, 'mhP'); k.flat(T, 38, 'mhP', { down: true }); k.prism(T, 38, 232, 'mh', { fl: 49 }); k.prism(T, 232, 245, 'mh', { fl: 1 }); k.cap(T, 240, 'gravel');
      D.along(k, T, 5, function () { k.prism([-0.45, 0, 0.45, 0, 0.2, 0.8, -0.2, 0.8], 38, 246.5, 'mhP', { sides: [1, 2, 3] }); }, { ends: true, e: 0.4 }); k.solid(699.5, 1134.7, 17.2, 6.9, 0, 38); k.solid(721.4, 1132.2, 4.8, 4.5, 0, 38); k.solid(689.9, 1149.6, 7.4, 8, 0, 38); k.solid(711.8, 1154.7, 14.4, 3, 0, 38); k.solid(686, 1169, 11.6, 13.4, 0, 38);
    }
  });
  S('mhLob', { bay: 5, fh: 7, w: 4.7, h: 6.4, sill: 0.1, n: 2, span: 0, bl: 0, lit: 5 }, 'mh');
})();
