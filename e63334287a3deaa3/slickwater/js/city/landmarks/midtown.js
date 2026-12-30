/*
 * Midtown: Grand Central, the slab behind it, the Flatiron, the Public Library, St Patrick's, Rockefeller Center, the United Nations
 * and Hale Meridian (ours). See landmarks.js for the kit; outlines and heights are the City's (tools/landmarks/sect.py).
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, PI = Math.PI;

  // ------------------------------------------------------------------ Grand Central Terminal (1913)
  S('gct', { kind: 1, bay: 5.2, fh: 5.2, w: 2.2, h: 3.2, sill: 1.1, n: 1, dep: 0.45, px: 2, py: 3, tex: 'stone', wall: '#a49b8c', mu: '#2f3a34', jw: 1.7, jh: 0.8, bl: 0.3, e: 1.6 });
  S('gctP', { kind: 0 }, 'gct'); S('gctF', { kind: 6, jw: 0, jh: 0 }, 'gct');
  var GC = [-33.6, -20, -16.7, -10.1, -6.8, 6.8, 10.1, 16.7, 20, 33.6];   // the columns of the south front
  L.add('grandCentral', {
    x: 895, z: 163, near: 240, cut: [[895.3, 163.6, 3]],
    shell: function (k) {
      var B = [848, 118.5, 939.5, 118.5, 939.5, 185.4, 937, 185.4, 937, 205.4, 851, 205.4, 851, 185.4, 848, 185.4];
      k.flood = ['#f1ece0', 1.25, 1.0, 6, 46]; k.prism(B, 0, 34, 'gct', { t: 4, b: 7.5, each: function (i, x0, z0, x1, z1) { return z0 > 205 && z1 > 205 ? false : null; } });
      [[848, 126, 939.5, 126, 939.5, 118.5, 848, 118.5], [848, 185.4, 870.5, 185.4, 870.5, 126, 848, 126], [917.5, 185.4, 939.5, 185.4, 939.5, 126, 917.5, 126], [870.5, 185.4, 917.5, 185.4, 917.5, 183.5, 870.5, 183.5], [851, 205.4, 937, 205.4, 937, 185.4, 851, 185.4]].forEach(function (c) { k.cap(c, 34, 'gravel'); }); k.parapet(B, 34, 1.4, 'gctP', 0.6); k.cornice(B, 31.4, [[0, 0], [0.3, 0.3], [0.4, 0.9], [1.3, 1.2], [1.5, 2], [1.4, 2.4], [0, 2.6]], 'gctP');
      // the south front: three great arches between pairs of columns
      k.at(894, 205.4, 0); var H = [], i; for (i = -1; i < 2; i++) H.push(k.arch(43 + i * 26.8, 9, 9.4, 13.1, 14)); [-13.4, 13.4].forEach(function (u) { var O = [], a; H.push([43 + u - 1.8, 11.6, 43 + u + 1.8, 11.6, 43 + u + 1.8, 20.6, 43 + u - 1.8, 20.6]); for (a = 0; a < 12; a++) O.push(43 + u + Math.cos(a * PI / 6) * 1.15, 25 + Math.sin(a * PI / 6) * 1.7); H.push(O); });
      k.face(-43, 0, 43, 0, 0, [0, 0, 86, 0, 86, 34, 0, 34], H, 'gctP', { deep: 1.1, fill: 'winBig', rim: false });
      k.far(true); GC.forEach(function (x) { k.box(x, 0.8, 2, 1.6, 9, 28.4, 'gctP', { plain: true }); }); k.far(false);
      k.box(0, 1.1, 71, 2.6, 28.4, 31.4, 'gctP', { plain: true, under: true }); k.cornice([-35.5, -0.4, 35.5, -0.4, 35.5, 2.3, -35.5, 2.3], 31.3, [[0, 0], [0.3, 0.3], [0.4, 0.9], [1.2, 1.2], [1.4, 1.9], [0, 2.4]], 'gctP');
      // the attic, a blind wall with panels and wreaths, the board under the clock, shields under round gables at its ends
      k.box(0, -0.9, 85, 2.4, 33.6, 40.2, 'gctP', { plain: true }); k.cornice([-42.5, -2.1, 42.5, -2.1, 42.5, 0.3, -42.5, 0.3], 39.6, [[0, 0], [0.3, 0.2], [0.6, 0.6], [0.6, 0.9], [0, 1.1]], 'gctP'); k.box(0, 0.5, 17.4, 0.9, 34, 39.9, 'gctP', { plain: true });
      [[-29, 15.6], [29, 15.6]].forEach(function (p) { [35, 38.6].forEach(function (y) { k.box(p[0], 0.36, p[1], 0.16, y, y + 0.25, 'gctP', { plain: true, under: true }); }); [-1, 1].forEach(function (d) { k.box(p[0] + d * p[1] / 2, 0.36, 0.25, 0.16, 35, 38.85, 'gctP', { plain: true }); }); });
      [-13.6, 13.6].forEach(function (x) { var R = []; for (var a = 0; a < 13; a++) R.push([x + Math.cos(a * PI / 6) * 1.9, 37 + Math.sin(a * PI / 6) * 1.7, 0.5]); k.tube(R, 0.62, 6, 'gctP'); k.box(x, 0.4, 5.4, 0.3, 34, 39.6, 'gctP', { plain: true }); });
      [-39.6, 39.6].forEach(function (x) { k.box(x, 0, 5.6, 2.4, 34, 40.8, 'gctP', { plain: true }); var R = [[x + 2.8, 40.8, 1.25], [x + 2.2, 42.3, 1.25], [x + 1.2, 43.1, 1.25], [x, 43.4, 1.25], [x - 1.2, 43.1, 1.25], [x - 2.2, 42.3, 1.25], [x - 2.8, 40.8, 1.25]]; k.poly(R, 'gctP', { n: [0, 0, 1] }); for (var a = 0; a < 6; a++) k.quad(R[a], [R[a + 1][0], R[a + 1][1], 1.25], [R[a + 1][0], R[a + 1][1], -1.2], [R[a][0], R[a][1], -1.2], 'gctP', { plain: true }); k.tube([[x - 1.5, 40.6, 1.4], [x - 1.7, 38, 1.5], [x, 35.4, 1.5], [x + 1.7, 38, 1.5], [x + 1.5, 40.6, 1.4], [x, 41.6, 1.4], [x - 1.5, 40.6, 1.4]], 0.5, 6, 'gctP'); });
      // the clock over the name, in a rounded gable; three figures sit and stand on it (our own drawing of the group of 1914): plain ones from afar, the full ones near
      var GY = function (x) { return 35.8 + Math.sqrt(Math.max(0, 93 - x * x)); }, GP = [[-8.7, 39.7, 1.1]]; for (i = 0; i <= 12; i++) { var gx = 8.7 * Math.cos(PI * i / 12); GP.push([gx, GY(gx), 1.1]); } GP = GP.slice(1); k.poly(GP, 'gctP', { n: [0, 0, 1] });
      for (i = 0; i < 12; i++) { var ga = GP[i], gb = GP[i + 1]; k.quad([ga[0], ga[1], 1.6], [ga[0], ga[1], -1.6], [gb[0], gb[1], -1.6], [gb[0], gb[1], 1.6], 'gctP', { plain: true }); k.quad([ga[0] * 0.93, ga[1] - 0.75, 1.6], [ga[0], ga[1], 1.6], [gb[0], gb[1], 1.6], [gb[0] * 0.93, gb[1] - 0.75, 1.6], 'gctP', { plain: true }); }
      disc(k, 0, 42.6, 2.75, 2.35, 'gold'); disc(k, 0, 42.6, 2.8, 2.05, 'clockface'); k.lathe(0, 0, [[0, 0], [0, 0]], 3, 'gctP'); k.at(894, 205.4 + 1.4, 0, 42.6); k.tube([[0, 0, 0], [0, 0, 1.3]], 2.6, 16, 'gctP'); k.at(894, 205.4, 0);
      k.far(true); k.figure(0, 45, 1.4, 7.4, 'gctP', { arm: [1.4, 0.8], w: 1.5 }); [-1, 1].forEach(function (q) { k.tube([[q * 0.8, 46.4, 0.5], [q * 3, 48.6, 0.5], [q * 5, 48.4, 0.5]], [1.1, 0.9, 0.2], 6, 'gctP'); k.lathe(q * 4.7, 1.2, [[2.2, 42.4], [1.9, 44.4], [1, 46.8], [0.4, 47.6], [0.5, 48.4], [0, 48.9]], 8, 'gctP'); }); k.far(false);
      for (i = 0; i < 12; i++) { var ca = i * PI / 6, cs = Math.sin(ca), cc = Math.cos(ca); k.poly([[cs * 1.95 + cc * 0.08, 42.6 + cc * 1.95 - cs * 0.08, 2.86], [cs * 1.55 + cc * 0.08, 42.6 + cc * 1.55 - cs * 0.08, 2.86], [cs * 1.55 - cc * 0.08, 42.6 + cc * 1.55 + cs * 0.08, 2.86], [cs * 1.95 - cc * 0.08, 42.6 + cc * 1.95 + cs * 0.08, 2.86]], 'sash', { n: [0, 0, 1] }); }
      // (its hands tell the game's time: below)
      // behind the cornice a ring of offices in two steps, inside it two courts, and between them the hall under its long copper roof, lower than the ring (laser scan)
      k.at(); [[852.5, 860], [928, 935.5]].forEach(function (x) { var W = [x[0], 203.6, x[1], 203.6, x[1], 121, x[0], 121]; k.prism(W, 34, 40.2, 'gctP', { plain: true, top: 'gravel' }); k.cornice(W, 39.6, [[0, 0], [0.3, 0.2], [0.6, 0.6], [0.6, 0.9], [0, 1.1]], 'gctP'); });
      // over it the green copper roof of the ring, steep towards the streets, with a crest
      k.quad([857.4, 40.3, 203.4], [930.6, 40.3, 203.4], [928, 44.5, 198.9], [860, 44.5, 198.9], 'copper', { plain: true }); k.quad([857.4, 40.3, 121], [857.4, 40.3, 203.4], [860, 44.5, 198.9], [860, 44.5, 121], 'copper', { plain: true }); k.quad([930.6, 40.3, 203.4], [930.6, 40.3, 121], [928, 44.5, 121], [928, 44.5, 198.9], 'copper', { plain: true });
      k.box(894, 198.9, 68.6, 0.7, 44.3, 45.1, 'copper', { plain: true, under: true }); [859.9, 928.1].forEach(function (x) { k.box(x, 160, 0.7, 78, 44.3, 45.1, 'copper', { plain: true, under: true }); });
      [[[860, 199, 870.5, 199, 870.5, 126, 860, 126], 20, 44.4], [[917.5, 199, 928, 199, 928, 126, 917.5, 126], 20, 44.4], [[870.5, 199, 917.5, 199, 917.5, 183.5, 870.5, 183.5], 20, 44.4], [[860, 126, 928, 126, 928, 118.8, 860, 118.8], 20, 41.2], [[888, 183.5, 900, 183.5, 900, 172, 888, 172], 20, 39.4]].forEach(function (r) { k.prism(r[0], r[1], r[2], 'gctO', { e: 0 }); k.cap(r[0], r[2], 'gravel'); });
      k.cap([870.5, 183.5, 917.5, 183.5, 917.5, 126, 870.5, 126], 20, 'gravel'); k.prism([870.5, 172, 917.5, 172, 917.5, 130.5, 870.5, 130.5], 20, 33.4, 'gctP'); k.at(894, 151.25, 0); k.gable(-23.5, 23.5, -20.75, 20.75, 33.4, 41, 'copper', 'gctP', 0.4); k.at(); k.flood = null;
      k.solid(859.2, 152, 11.3, 33.4, 0, 34); k.solid(928.5, 152, 11, 33.4, 0, 34); k.solid(894, 194.4, 43, 11, 0, 34); k.solid(894, 122.2, 45.8, 3.8, 0, 34); k.solid(894, 155, 23.5, 28.6, 0, 20); k.solid(894, 151.25, 23.5, 20.75, 20, 34); k.solid(894, 151.25, 23.5, 9, 34, 38);
      k.solid(861.5, 162, 9, 41, 34, 40.4); k.solid(926.5, 162, 9, 41, 34, 40.4); k.solid(894, 191, 23.5, 8, 34, 44.4); k.solid(865.2, 162.5, 5.2, 36.5, 40, 44.4); k.solid(922.8, 162.5, 5.2, 36.5, 40, 44.4); k.solid(894, 122.4, 34, 3.6, 34, 41.2); k.solid(894, 177.8, 6, 5.8, 20, 39.4);
    },
    detail: [function (k) {
      k.at(894, 205.4, 0); k.flood = ['#f1ece0', 1.25, 1.0, 6, 46]; k.row(GC, 1.0, 0.98, 9, 28.4, 'gctP', { order: 1, fluted: 'gctF', n: 14 }); [-35, -18.35, -8.45, 8.45, 18.35, 35].forEach(function (x, i) { k.box(i % 5 ? x : x * 0.96, 0.9, i % 5 ? 6 : 2.8, 2.6, 7.4, 9, 'gctP', { plain: true }); });
      k.letters('GRAND CENTRAL', 0, 37.5, 0.98, 1.25, 'gctCut', { r: 0.5 }); k.letters('TERMINAL', 0, 35.4, 0.98, 1.25, 'gctCut', { r: 0.5 }); group(k);
      k.cornice([-43, 0, 43, 0], 7.4, [[0, 0], [0.5, 0.2], [0.5, 0.7], [0, 0.9]], 'gctP', { open: true });
    }, function (k) {
      k.at(894, 205.4, 0); k.flood = null;   // the street floor under the viaduct: doors and shop windows
      for (var i = -7; i < 8; i++) { var x = i * 5.6; k.quad([x - 2, 0.05, 0.08], [x + 2, 0.05, 0.08], [x + 2, 4.6, 0.08], [x - 2, 4.6, 0.08], Math.abs(i) < 2 ? 'door' : 'winBig'); k.box(x + 2.8, 0.25, 1.1, 0.5, 0, 5.6, 'granite', { plain: true }); }
      k.box(0, 0.35, 86, 0.7, 5.2, 5.9, 'bronze', { under: true });
      for (i = -1; i < 2; i++) { k.box(i * 26.8, 0.4, 1.5, 0.8, 26.3, 28.4, 'gctP', { under: true, plain: true }); } for (i = 2; i < 7; i++) k.quad([i * 5.6 - 2.3, 3, 1.9], [i * 5.6 + 2.3, 3, 1.9], [i * 5.6 + 2.3, 4.7, 0.15], [i * 5.6 - 2.3, 4.7, 0.15], 'mwRed', { plain: true });
    }]
  });
  S('gctCut', { kind: 0, tex: 'stucco', wall: '#5d564b', rough: 0.9, grit: 0.3 }); S('gctFig', { wall: '#978f81', jw: 0, jh: 0 }, 'gctP');
  // the group on the gable, local to the front: the messenger with his staff before an eagle's wings, two who lean on the clock's round gable
  function group(k) {
    var T = function (P, R, n) { k.tube(P, R, n || 8, 'gctFig'); }, H = function (x, y, z, r) { k.lathe(x, z, [[0, y], [r * 0.75, y + r * 0.25], [r, y + r], [r * 0.92, y + r * 1.6], [0, y + r * 2.2]], 9, 'gctFig'); };
    T([[0.5, 48.6, 1.4], [0.6, 46.9, 1.65], [0.45, 45.2, 1.5]], [0.62, 0.45, 0.3]); T([[-0.45, 48.6, 1.4], [-0.95, 47, 1.95], [-1.3, 45.3, 1.6]], [0.62, 0.45, 0.3]); T([[0, 48.2, 1.4], [0.05, 49.2, 1.45], [0.1, 50.2, 1.45], [0.05, 50.9, 1.4]], [0.72, 0.66, 0.95, 0.45], 10); T([[0.05, 50.8, 1.4], [0.05, 51.3, 1.45]], [0.3, 0.28]); H(0.05, 51.1, 1.5, 0.48);
    k.lathe(0.05, 1.5, [[0, 51.95], [0.85, 51.9], [0.7, 52.05], [0.42, 52.4], [0, 52.55]], 10, 'gctFig'); [-1, 1].forEach(function (q) { T([[q * 0.45, 52.05, 1.4], [q * 1.05, 52.6, 1.1]], [0.2, 0.05], 5); });
    T([[-0.85, 50.6, 1.4], [-2.1, 50.6, 1.8], [-3.2, 51.2, 2.1]], [0.38, 0.27, 0.15]); T([[0.95, 50.6, 1.4], [1.75, 49.5, 1.6], [2.1, 50.1, 2.1]], [0.38, 0.27, 0.17]); T([[2.0, 47.6, 2.1], [2.15, 51.9, 2.1]], 0.09, 6); [50.9, 51.4].forEach(function (y) { T([[1.75, y, 2.1], [2.1, y + 0.28, 2.25], [2.5, y, 2.1], [2.1, y - 0.2, 1.95]], 0.07, 4); });
    T([[-0.7, 50.7, 0.9], [-0.9, 49, 0.6], [0.4, 47.5, 0.6], [1.5, 45.9, 0.7], [1.9, 45, 0.8]], [0.4, 0.85, 1.05, 0.95, 0.6]);
    [-1, 1].forEach(function (q) {
      for (var i = 0; i < 7; i++) { var f = i / 6; T([[q * 0.8, 46.8 - f * 0.5, 0.5], [q * (2.7 - f * 0.7), 49.9 - f * 2.4, 0.35], [q * (5.3 - f * 2.3), 51 - f * 3.6, 0.2]], [0.55, 0.45, 0.1], 5); }
      T([[q * 4.5, 44.9, 1.5], [q * 4.2, 46.2, 1.5], [q * 3.85, 47.4, 1.6], [q * 3.75, 48.1, 1.65]], [1.05, 0.85, 0.95, 0.35], 10); H(q * 3.65, 48.1, 1.75, 0.5);
      T([[q * 4.7, 44.8, 2], [q * 6.2, 45.4, 2.5], [q * 7.2, 43.6, 2.6], [q * 7.9, 42.4, 2.8]], [0.72, 0.58, 0.4, 0.2]); T([[q * 4.7, 44.5, 2.2], [q * 6.0, 44.4, 2.9], [q * 6.8, 42.6, 2.8], [q * 7.4, 41.4, 3]], [0.7, 0.55, 0.38, 0.2]);
      T([[q * 3.1, 47.4, 1.8], [q * 2.6, 46.2, 2.3], [q * 2.7, 45.2, 2.6]], [0.36, 0.27, 0.17]); T([[q * 4.7, 47.4, 1.6], [q * 5.6, 46.3, 1.7], [q * 5.7, 45.4, 2.3]], [0.36, 0.27, 0.17]);
      T([[q * 3.4, 44.6, 1.3], [q * 5, 44.2, 1.4], [q * 6.3, 43.2, 1.5], [q * 7.7, 41.7, 1.6]], [0.9, 1.35, 1.1, 0.4]); T([[q * 5.2, 45.4, 1], [q * 6.6, 44.4, 1], [q * 7.9, 42.4, 1.1], [q * 8.3, 41, 1.2]], [0.7, 0.9, 0.6, 0.2]);
    });
  }
  S('gctO', { kind: 1, bay: 3.4, fh: 3.8, w: 1.3, h: 2.1, sill: 0.9, px: 2, py: 2 }, 'gct');
  // the hands of the big clocks outside, on the game's time: Grand Central's (the same as the ones in the loft behind it, rooms/high.js) and the Presbyterian church's in 55th Street
  // (each: middle x, y, z, the way it looks, half its width, metres from which its hands are drawn)
  (function () {
    var D = [[894, 42.6, 208.28, 0, 2.2, 260], [562.7, 45.8, -811.98, 0, 1.5, 200], [568.24, 45.8, -817.8, PI / 2, 1.5, 200]], G = [], last = -1;
    RP.sys.add('streetClocks', { order: 13, init: function () {
      if (G.length) return; var m = new THREE.MeshStandardMaterial({ color: 0x24211c, roughness: 0.6 }), B = [[1.12, 0.21], [1.72, 0.14]].map(function (q, i) { var b = new THREE.BoxGeometry(q[1], q[0] + 0.3, 0.05); b.translate(0, (q[0] - 0.3) / 2, 0.02 + i * 0.06); return b; });
      D.forEach(function (d) { var g = new THREE.Group(); g.position.set(d[0], d[1], d[2]); g.rotation.y = d[3]; g.scale.setScalar(d[4] / 2); B.forEach(function (b) { g.add(new THREE.Mesh(b, m)); }); g.visible = false; RP.R.scene.add(g); G.push(g); });
    }, frame: function () {
      if (!G.length) return; var c = RP.R.camera.position, h = RP.Clock.h, t = Math.floor(h * 240), i, d;
      for (i = 0; i < D.length; i++) { d = D[i]; G[i].visible = Math.hypot(c.x - d[0], c.z - d[2]) < d[5] && (c.x - d[0]) * Math.sin(d[3]) + (c.z - d[2]) * Math.cos(d[3]) > 0; if (t !== last) { G[i].children[0].rotation.z = -h / 6 * PI; G[i].children[1].rotation.z = -h * 2 * PI; } }
      last = t;
    } });
  })();
  S('clockface', { kind: 4, tex: 'stucco', wall: '#fff2cf', sp: '#e8dfc6', glow: 1.3, grit: 0 });
  function disc(k, x, y, z, r, s) { var P = [], i; for (i = 0; i < 20; i++) P.push([x + Math.cos(i * PI / 10) * r, y + Math.sin(i * PI / 10) * r, z]); k.poly(P, s, { n: [0, 0, 1] }); }

  // ------------------------------------------------------------------ the great slab over it (1963)
  S('slab', { kind: 1, bay: 1.82, fh: 3.72, w: 1.2, h: 2.15, sill: 0.8, n: 1, dep: 0.35, px: 1, py: 1, fr: 0.05, tex: 'concrete', wall: '#c3bcae', mu: '#4a4a48', sp: '#a79f91', bl: 0.45, e: 0.3, f0: 0.1, grit: 0.6 });
  S('slabGap', { kind: 2, bay: 1.82, fh: 1.1, w: 1, h: 0.55, mw: 0.6, wall: '#8d877b', sp: '#37363a', mu: '#b9b2a4', tex: 'concrete', e: 0.3 }); S('slabP', { kind: 0 }, 'slab');
  L.add('metLife', {
    x: 894, z: 66, near: 170, cut: [[894.4, 73.7, 3]],
    shell: function (k) {
      var O = [848.8, 87.1, 875, 93.8, 912.9, 93.8, 939.5, 86.7, 939.5, 57.9, 912.9, 51.2, 875.3, 51.2, 848.8, 57.4], B = [848.8, 5.2, 939.2, 5.2, 939.5, 101.8, 933.5, 101.8, 933.5, 118.3, 854.6, 118.3, 854.6, 101.8, 848.8, 101.8];
      k.prism(B, 0, 9, 'esbShop', { e: 1 }); k.prism(B, 9, 36.4, 'slab', { t: 1 }); k.cap(B, 36.4, 'gravel'); k.parapet(B, 36.4, 1, 'slabP'); k.box(892, 34, 76, 32, 36.4, 47.5, 'slabP', { plain: true, top: 'gravel' }); k.box(894, 98, 74, 8, 36.4, 45, 'slabP', { plain: true, top: 'gravel' });
      [[36.4, 96, 'slab'], [96, 103, 'slabGap'], [103, 178, 'slab'], [178, 185, 'slabGap'], [185, 229, 'slab'], [229, 241.7, 'slabGap']].forEach(function (s) { k.prism(O, s[0], s[1], s[2]); }); k.cap(O, 241.7, 'tar'); k.cornice(O, 239, [[0, 0], [0.4, 0.1], [0.4, 2.7], [-0.5, 2.7]], 'slabP');
      k.solid(894, 53, 45, 48, 0, 36.4);
    }
  });

  // ------------------------------------------------------------------ Flatiron Building (1902)
  S('flatBase', { kind: 1, bay: 2.78, fh: 4.2, w: 1.55, h: 2.7, sill: 0.75, n: 1, dep: 0.45, px: 1, py: 2, tex: 'stone', wall: '#b9b09e', mu: '#33413a', jw: 1.39, jh: 0.6, bl: 0.35, e: 0.4 });
  S('flat', { kind: 1, bay: 2.78, fh: 3.95, w: 1.5, h: 2.4, sill: 0.75, n: 1, dep: 0.35, px: 1, py: 2, tex: 'stone', wall: '#bdb29c', mu: '#33413a', jw: 1.39, jh: 0.44, bl: 0.4, e: 0.4 }); S('flatP', { kind: 0, bn: 0, jw: 1.4, jh: 0.6, wall: '#c0b6a1' }, 'flat');
  S('flatArch', { kind: 5, fh: 7.8, w: 1.75, h: 6.5, sill: 0.6, n: 1, bn: 0, dep: 0.6, px: 1, py: 4 }, 'flat'); S('flatTop', { fh: 4.2, w: 1.1, h: 1.9, sill: 1.1, bn: 0 }, 'flat'); S('flatShop', { kind: 1, bay: 5.56, fh: 5.6, w: 4.5, h: 4.5, sill: 0.45, n: 1, px: 3, py: 2, fr: 0.1, dep: 0.5, lit: 3, bl: 0, jh: 0.75 }, 'flatBase');
  S('flatBay', { bay: 1.75, w: 1.3, e: 0.12, dep: 0.2 }, 'flat');
  (function () { for (var a = ['flatBase', 'flat', 'flatArch', 'flatTop', 'flatShop'], i = 0; i < 5; i++) S(a[i] + 'N', { bay: 2.2, w: 1.5, e: 0, px: 1 }, a[i]); })();   // the same round the prow, three windows to a floor
  // the oriels: three to a side, from the sixth floor to the seventeenth, so that both fronts ripple
  var FLAT_W = [[[597.7, 1777.2, 597.7, 1827.8], -Math.PI / 2, [9.2, 25.2, 41.2]], [[603.9, 1776.9, 626.3, 1827.3], null, [11, 27.6, 44.2]]];
  function flatWall(f) { FLAT_W.forEach(function (w) { var p = w[0], dx = p[2] - p[0], dz = p[3] - p[1], l = Math.hypot(dx, dz); f(p, dx / l, dz / l, l, w[1] == null ? Math.atan2(dz / l, -dx / l) : w[1], w[2]); }); }
  L.add('flatiron', {
    x: 607, z: 1807, near: 240, cut: [[608, 1806.8, 3]],
    shell: function (k) {
      var P = L.wound([597.7, 1777.2, 598.9, 1775.3, 602.2, 1774.8, 603.9, 1776.9, 626.3, 1827.3, 624.6, 1830.1, 600.3, 1830.1, 597.7, 1827.8]), n = P.length;
      function ring(y0, y1, st, fl) { k.prism(P, y0, y1, st, { each: function (i) { var l = Math.hypot(P[(i * 2 + 2) % n] - P[i * 2], P[(i * 2 + 3) % n] - P[i * 2 + 1]), nose = P[i * 2 + 1] < 1778 && P[(i * 2 + 3) % n] < 1778; return nose ? { s: st + 'N', n: 1, fl: fl, e: 0 } : l < 4 ? { plain: true } : { fl: fl }; } }); }
      ring(0, 6, 'flatShop', 1); ring(6, 18.4, 'flatBase', 3); ring(18.4, 74.2, 'flat', 14); ring(74.2, 82.4, 'flatArch', 1); ring(82.4, 86.6, 'flatTop', 1); k.cap(P, 86.6, 'gravel');
      k.cornice(P, 5.6, [[0, 0], [0.4, 0.2], [0.4, 0.6], [0, 0.7]], 'flatP'); k.cornice(P, 17.6, [[0, 0], [0.6, 0.3], [0.65, 0.8], [0, 1]], 'flatP'); k.cornice(P, 21.9, [[0, 0], [0.3, 0.15], [0.3, 0.5], [0, 0.6]], 'flatP'); k.cornice(P, 73.4, [[0, 0], [0.6, 0.35], [0.7, 0.9], [0, 1.2]], 'flatP');
      k.cornice(P, 84.6, [[0, 0], [0.4, 0.6], [0.6, 1.3], [1.7, 1.8], [1.95, 2.3], [2, 2.9], [0.1, 3.1], [0.1, 4.3], [-0.4, 4.3], [-0.4, 2]], 'flatP');
      flatWall(function (p, dx, dz, l, yaw, at) { at.forEach(function (s) { var O = [-4.2, 0, 4.2, 0, 2.7, 1.05, -2.7, 1.05]; k.at(p[0] + dx * s, p[1] + dz * s, yaw); k.prism(O, 26.3, 70.3, 'flatBay', { fl: 11, sides: [1, 2, 3] }); k.cap(O, 70.3, 'flatP'); k.cap(O, 26.3, 'flatP', { down: true }); }); }); k.at();
      k.prism([601.3, 1784, 603.3, 1784, 620.8, 1825.6, 601.3, 1825.6], 86.6, 93.4, 'flatTop', { fl: 1, t: 1.5, b: 1 }); k.cap([601.3, 1784, 603.3, 1784, 620.8, 1825.6, 601.3, 1825.6], 93.4, 'gravel');
      k.lathe(601, 1777.6, [[0.05, 86.6], [0.05, 102]], 4, 'steel'); k.solid(604, 1803, 6.4, 26, 0, 86); k.solid(615, 1815, 6, 14, 0, 86);
    },
    detail: function (k) {
      // brackets under the cornice, keystones and piers of the arched floors, a ledge under every oriel; columns at the doors; the little glass shop at the prow
      flatWall(function (p, dx, dz, l, yaw, at) {
        var i, n = Math.round(l / 1.1), m = Math.round((l - 0.8) / 2.78); for (i = 0; i < n; i++) { k.at(p[0] + dx * (i + 0.5) * l / n, p[1] + dz * (i + 0.5) * l / n, yaw); k.box(0, 0.85, 0.42, 1.7, 85.3, 86.5, 'flatP', { plain: true, under: true }); }
        for (i = 0; i <= m; i++) { var s = 0.4 + (l - 0.8) * i / m; k.at(p[0] + dx * s, p[1] + dz * s, yaw); k.box(0, 0.16, 0.5, 0.32, 74.6, 80, 'flatP', { plain: true }); k.box(0, 0.24, 0.75, 0.48, 80, 80.6, 'flatP', { plain: true, under: true }); if (i < m) { s += (l - 0.8) / m / 2; k.at(p[0] + dx * s, p[1] + dz * s, yaw); k.box(0, 0.2, 0.36, 0.4, 81.2, 82.3, 'flatP', { plain: true, under: true }); k.lathe(0, 0.02, [[0.05, 83.0], [0.3, 82.8], [0.05, 82.5]], 6, 'flatP'); } }
        at.forEach(function (s) { k.at(p[0] + dx * s, p[1] + dz * s, yaw); k.box(0, 0.45, 7.4, 0.9, 25.5, 26.3, 'flatP', { plain: true, under: true }); [-2.9, -1, 1, 2.9].forEach(function (u) { k.box(u, 0.35, 0.4, 0.7, 24.6, 25.5, 'flatP', { plain: true, under: true }); }); });
        k.at(p[0] + dx * l / 2, p[1] + dz * l / 2, yaw); [-2, 2].forEach(function (u) { k.column(u, 0.7, 0.42, 0, 5, 'flatP', { order: 0 }); }); k.box(0, 0.7, 5.6, 1.4, 5, 5.8, 'flatP', { plain: true, under: true }); k.quad([-1.4, 0.05, 0.16], [1.4, 0.05, 0.16], [1.4, 4, 0.16], [-1.4, 4, 0.16], 'door');
      });
      k.at(); k.prism([597.3, 1776, 599, 1770.6, 600.6, 1770, 602.4, 1770.8, 604.6, 1776], 0, 4.4, 'winBig', { sides: [0, 1, 2, 3, 4] }); k.cap([597.3, 1776, 599, 1770.6, 600.6, 1770, 602.4, 1770.8, 604.6, 1776], 4.4, 'copper'); k.cornice([597.3, 1776, 599, 1770.6, 600.6, 1770, 602.4, 1770.8, 604.6, 1776], 4.0, [[0, 0], [0.3, 0.15], [0.3, 0.5], [0, 0.6]], 'copper');
    }
  });

  // ------------------------------------------------------------------ the Public Library on Fifth Avenue (1911)
  S('lib', { kind: 5, bay: 5.6, fh: 11.5, w: 2.9, h: 7.4, sill: 2.4, n: 1, dep: 0.7, px: 2, py: 4, tex: 'stucco', wall: '#bdb7a9', mu: '#3b3a34', jw: 1.8, jh: 0.72, rough: 0.6, grit: 0.75, bl: 0.2, e: 1.8 }); S('libW', { kind: 1, bay: 5.6, fh: 4.6, w: 1.6, h: 2.3, sill: 1.1, py: 2 }, 'lib');
  S('libStack', { kind: 1, bay: 3.2, fh: 22, w: 1.3, h: 19.5, sill: 1.2, n: 1, dep: 0.4, px: 1, py: 9 }, 'lib');
  // (its steps and lions stay in view: the terrace's locusts stand in two rows on either side, not where the park's trees would)
  if (RP.Park) { RP.Park.OFF.push([457, 256, 574, 386]); [-1, 1].forEach(function (s) { [25, 33.6, 42.2, 50.8].forEach(function (d, i) { RP.Park.PLANT.push(['locust', 552.5, 320.9 + s * d, 9.6 + (i * 7 + s) % 3 * 0.9], ['locust', 562, 320.9 + s * (d + 1.5), 10.4 + (i * 5 + s) % 3 * 0.8]); }); }); }
  L.add('library', {
    x: 501, z: 321, near: 240, cut: [[504, 322.1, 3], [448.1, 301, 2]],
    shell: function (k) {
      var B = [457.4, 262.1, 538.6, 262.1, 538.6, 380.2, 457.4, 380.2]; k.flood = ['#ffe9c8', 0.6, 0.25, 1, 24];
      k.prism(B, 0, 6, 'libW', { fl: 1, b: 1.2, t: 0.6 }); k.prism(B, 6, 21.4, 'lib', { fl: 1, t: 3.4, each: function (i, x0, z0, x1, z1) { return x0 < 458 && x1 < 458 ? { s: 'libStack', fl: 1 } : null; } }); k.cap(B, 21.4, 'gravel'); k.cornice(B, 18.6, [[0, 0], [0.2, 0.2], [0.25, 1], [0.9, 1.3], [1.05, 1.9], [0.1, 2.1], [0.1, 3.2], [-0.4, 3.2], [-0.4, 2.8]], 'marbleP');
      k.prism([457.4, 273, 486.6, 273, 486.6, 306, 525, 306, 525, 336.2, 486.6, 336.2, 486.6, 369.3, 457.4, 369.3], 21.4, 29.5, 'libW', { fl: 1, b: 2 }); k.at(472, 321, PI / 2); k.gable(-48, 48, -14.6, 14.6, 29.5, 38.2, 'copper', 'marble', 0.5); k.at(505, 321, 0); k.gable(-20, 20, -15, 15, 29.5, 37.2, 'copper', 'marble', 0.5); k.at();
      k.poly([[538.6, 0.24, 262.1], [568, 0.24, 262.1], [568, 0.24, 380.2], [538.6, 0.24, 380.2]], 'granite', { n: [0, 1, 0] });
      // the portico: three deep arches between pairs of columns, a high attic over it
      k.at(545, 320.9, PI / 2); k.face(-14.7, 0, 14.7, 0, 0, [0, 0, 29.4, 0, 29.4, 24.6, 0, 24.6], [k.arch(14.7, 2.2, 5.2, 8.9, 12), k.arch(5.6, 2.2, 4.4, 8.4, 12), k.arch(23.8, 2.2, 4.4, 8.4, 12)], 'marble', { deep: 3.4, fill: 'libDoor' });
      k.box(0, -3.4, 29.4, 6.8, 21, 24.6, 'marbleP', { plain: true }); k.cornice([-14.7, -6.5, 14.7, -6.5, 14.7, 0, -14.7, 0], 17.2, [[0, 0], [0.9, 0.3], [1.9, 0.9], [2.1, 1.7], [0.6, 1.9], [0.6, 5.4], [0.9, 5.7], [0.9, 6.3], [0, 6.6]], 'marbleP');
      k.far(true); [-14, -11, -3.9, -1.0 + 5, 11, 14].forEach(function (x) { k.box(x, 0.9, 1.3, 1.4, 2.2, 17.2, 'marbleP', { plain: true }); }); k.far(false);
      [-52.4, 52.4].forEach(function (x) { k.at(538.6, 320.9 - x, PI / 2); k.box(0, 0.6, 12.6, 1.2, 0, 18.6, 'lib', { e: 4.4, top: null }); k.pediment(0, 21.6, 1.2, 13, 2.8, 0.6, 'marbleP'); }); k.at(); k.flood = null;
      k.solid(498, 321.1, 40.6, 59, 0, 21); k.solid(541.3, 321, 3.7, 14.7, 0, 24);
    },
    detail: [function (k) {
      k.at(545, 320.9, PI / 2); k.flood = ['#ffe9c8', 0.8, 0.3, 1, 24]; [[-13.6, -10.3], [-4.1, -1.0 + 0], [4.1, 1.0 + 0], [13.6, 10.3]].forEach(function (p, i) { if (i === 1 || i === 2) p = [i === 1 ? -3.9 : 3.9]; k.row(p, 1.5, 0.72, 2.9, 17.2, 'marbleP', { order: 1, fluted: 'marbleF', n: 14 }); }); [-13.6, -10.3, -3.9, 3.9, 10.3, 13.6].forEach(function (x) { k.box(x, 1.5, 2.1, 2.1, 1.6, 2.9, 'marbleP'); });
      k.flood = null; k.climb(0, 2.6, 27, 1.7, 10, 'marbleP', 0.36); k.box(0, 1.3, 31, 2.7, 0, 1.7, 'marbleP'); k.hard(0, 1.3, 31, 2.7, 0, 1.7);
      // the two lions
      [-15.8, 15.8].forEach(function (x) { k.box(x, 6.4, 2.5, 6.4, 0, 0.5, 'granite', { plain: true }); k.box(x, 6.4, 2.1, 5.8, 0.5, 2.3, 'marbleP', { plain: true }); k.cornice([x - 1.05, 3.5, x + 1.05, 3.5, x + 1.05, 9.3, x - 1.05, 9.3], 2.0, [[0, 0], [0.2, 0.12], [0.2, 0.32], [0, 0.32]], 'marbleP'); k.lion(x, 2.3, 6.4, 4.4, 'marbleP'); });
    }, function (k) {
      k.flood = ['#ffe9c8', 0.6, 0.25, 1, 24]; for (var s = -1; s < 2; s += 2) { k.at(538.6, 320.9 - s * 32, PI / 2); for (var i = -2; i < 4; i++) { var x = (i - 0.5) * 5.6; k.column(x, 0.75, 0.55, 4.4, 17.4, 'marbleP', { order: 1, fluted: 'marbleF', n: 8 }); k.box(x, 0.7, 1.7, 1.5, 0, 4.4, 'marbleP'); } k.box(0, 0.7, 31, 1.6, 17.4, 18.7, 'marbleP', { plain: true, under: true }); }
      k.at(538.6, 320.9, PI / 2); [-40, 40].forEach(function (x) { k.balustrade(x - 17, x + 17, 10, 0.15, 1.1, 'marbleP'); });
    }, function (k) {   // LP-0246: a figure over a fountain in a niche on either side of the portico, flagpoles on bronze bases, the terrace's low wall along the avenue
      [-1, 1].forEach(function (s) {
        k.at(538.6, 320.9 + s * 16.5, PI / 2); k.flood = ['#ffe9c8', 0.6, 0.25, 1, 24]; k.face(-1.65, 0, 1.65, 0, 0, [0, 0, 3.3, 0, 3.3, 11.6, 0, 11.6], [k.arch(1.65, 2.0, 2.2, 6.2, 10)], 'marbleP', { off: 0.5, deep: 0.9, fill: 'marble', noFoot: true }); k.box(0, 0.3, 3.3, 1.7, 11.6, 12.2, 'marbleP', { plain: true, under: true });
        k.lathe(0, 1.0, [[0.5, 0], [0.45, 0.9], [1.5, 1.35], [1.6, 1.7], [1.45, 1.7], [1.3, 1.5], [0, 1.45]], 14, 'marbleP'); k.box(0, 0.35, 1.5, 0.8, 1.2, 2.8, 'marbleP', { plain: true }); k.solid(540, 320.9 + s * 16.5, 1.4, 1.6, 0, 2.6); if (RP.Parks && RP.Parks.man) RP.Parks.man(k, 538.95, 2.8, 320.9 + s * 16.5, PI / 2, 3.1, 'marbleP', { robe: true, arm: [4, 0] }); k.flood = null;
        var z = 320.9 + s * 38; k.at(559, z, PI / 2); k.box(0, 0, 3.4, 3.4, 0, 0.6, 'granite', { plain: true }); k.lathe(0, 0, [[1.35, 0.6], [1.3, 0.85], [0.95, 1.05], [0.9, 2.3], [1.1, 2.5], [0.75, 2.75], [0.5, 3.6], [0.62, 3.8], [0.3, 4.3], [0.17, 4.6], [0.09, 28.4], [0.26, 28.6], [0, 29]], 12, 'libBronze'); flag3(k, s > 0 ? 1 : 3); k.solid(559, z, 1.7, 1.7, 0, 3);
        k.at(); k.box(567.4, 320.9 + s * 38.6, 0.5, 40, 0, 0.85, 'granite', { plain: true }); k.box(567.4, 320.9 + s * 38.6, 0.7, 40.2, 0.85, 1.0, 'marbleP', { plain: true, under: true }); k.solid(567.4, 320.9 + s * 38.6, 0.3, 20, 0, 1.0);
      });
    }]
  });
  S('libBronze', { kind: 0, tex: 'stucco', wall: '#4a4636', rough: 0.4, metal: 0.6, grit: 0.6 });
  function flag3(k, n) { var W = [0, 1.6, 3.2, 4.8], D = [0, 0.35, -0.15, 0.3], i, j; for (i = 0; i < 3; i++) for (j = 0; j < 3; j++) { var y = 24.4 + j * 1.05 - i * 0.12, c = j === 1 ? 'flag4' : 'flag' + n, a = [W[i] + 0.1, y, D[i]], b = [W[i + 1] + 0.1, y - 0.12, D[i + 1]], e = [b[0], b[1] + 1.05, b[2]], f = [a[0], a[1] + 1.05, a[2]]; k.quad(a, b, e, f, c); k.quad(b, a, f, e, c); } }
  S('libDoor', { kind: 1, bay: 2.2, fh: 4.4, w: 2.0, h: 4.2, sill: 0.1, n: 1, px: 2, py: 2, fr: 0.1, dep: 0.1, wall: '#5a4a2e', mu: '#6b5732', sp: '#3a3024', tex: 'stucco', metal: 0.5, rough: 0.45, lit: 3, bl: 0, e: 0 });

  // ------------------------------------------------------------------ St Patrick's Cathedral (1879), spires 100 m
  S('gothic', { kind: 5, bay: 7.4, fh: 14, w: 3.4, h: 11, sill: 2.4, n: 1, dep: 0.7, px: 3, py: 5, fr: 0.12, tex: 'stucco', wall: '#b9b5aa', mu: '#c4c0b4', jw: 1.2, jh: 0.5, rough: 0.7, grit: 0.85, bl: 0, e: 1.2, lit: 2.5, gl: '#b8b0e8' }); S('gothicP', { kind: 0 }, 'gothic'); S('gothicS', { jw: 0, jh: 0, wall: '#cbc7bc' }, 'gothicP'); S('gothicD', { jw: 0, jh: 0, wall: '#6f6c66' }, 'gothicP');
  S('gothicT', { bay: 4.6, fh: 16, w: 2.2, h: 13, sill: 1.6, px: 2, py: 6, e: 1.3 }, 'gothic');
  function pinnacle(k, x, z, y, r, h) { k.box(x, z, r * 2, r * 2, y - h * 0.35, y, 'gothicS'); k.lathe(x, z, [[r * 1.45, y], [r * 0.18, y + h * 0.9], [r * 0.4, y + h * 0.93], [0, y + h]], 4, 'gothicS', { flat: true, turn: PI / 4 }); }
  L.add('stPatricks', {
    x: 662, z: -444.7, near: 230, cut: [[687.6, -445, 3]],
    shell: function (k) {
      k.at(605.4, -444.7, -PI / 2); k.flood = ['#ffeccb', 0.65, 0.3, 0, 100]; var q, i;   // x: along the avenue, z: toward it (so the nave runs back to -115)
      k.prism([-8.6, -94, 8.6, -94, 8.6, 0, -8.6, 0], 21.5, 31, 'gothic', { sides: [1, 3], fl: 1 }); k.at(605.4, -444.7, 0); k.gable(0, 101.6, -8.8, 8.8, 31, 44, 'slate', 'gothicP', 0.3);
      k.prism([0.5, -18.6, 95, -18.6, 95, 18.6, 0.5, 18.6], 0, 17.5, 'gothic', { sides: [0, 2], fl: 1 }); k.quad([10, 17.5, 18.6], [95, 17.5, 18.6], [95, 22.2, 8.6], [10, 22.2, 8.6], 'slate', { plain: true }); k.quad([95, 17.5, -18.6], [10, 17.5, -18.6], [10, 22.2, -8.6], [95, 22.2, -8.6], 'slate', { plain: true });
      // the transept, the apse, the Lady chapel
      k.prism([43, -23.2, 74, -23.2, 74, 22.6, 43, 22.6], 0, 17.5, 'gothicP'); k.prism([49.8, -23.2, 67.2, -23.2, 67.2, 22.6, 49.8, 22.6], 0, 31, 'gothicT', { fl: 1, b: 7 }); k.at(605.4 + 58.5, -445, PI / 2); k.gable(-23, 23.2, -8.7, 8.7, 31, 44, 'slate', 'gothicP'); k.at(605.4, -444.7, 0); k.cap([43, -23.2, 74, -23.2, 74, 22.6, 43, 22.6], 17.5, 'slate');
      k.prism([95, -18.6, 101.6, -10, 101.6, 10, 95, 18.6], 0, 17.5, 'gothicT', { fl: 1 }); k.cap([95, -18.6, 101.6, -10, 101.6, 10, 95, 18.6], 17.5, 'slate'); k.lathe(101.6, 0, [[8.6, 17.5], [8.6, 31], [0, 44]], 8, 'gothicP', { flat: true }); k.prism([101.6, -5, 114, -5, 117, -2, 117, 2, 114, 5, 101.6, 5], 0, 14, 'gothicT', { fl: 1 }); k.gable(101.6, 115, -5, 5, 14, 24, 'slate', 'gothicP');
      for (i = 0; i < 12; i++) { var x = 14 + i * 7.4; if (x > 40 && x < 76) continue; for (q = -1; q < 2; q += 2) { k.box(x, q * 19.2, 1.1, 1.6, 0, 18.6, 'gothicP'); pinnacle(k, x, q * 19, 20.2, 0.5, 5.4); } }
      // the west front: gable, rose, and the twin towers with their open spires
      k.at(605.4, -444.7, -PI / 2); k.face(-7.6, 0.3, 7.6, 0.3, 0, [0, 0, 15.2, 0, 15.2, 31, 7.6, 46.4, 0, 31], [round(7.6, 25, 4.3, 20), k.arch(7.6, 0.6, 5.2, 6, 10, 4)], 'gothicP', { deep: 1.3, fill: 'stained', noFoot: true });
      for (q = -1; q < 2; q += 2) {
        var cx = q * 12.9, cz = -5.2; k.prism([cx - 5.2, cz - 5.2, cx + 5.2, cz - 5.2, cx + 5.2, cz + 5.2, cx - 5.2, cz + 5.2], 0, 14.5, 'gothicP'); k.prism([cx - 5.0, cz - 5, cx + 5, cz - 5, cx + 5, cz + 5, cx - 5, cz + 5], 14.5, 32, 'gothicT', { fl: 1, e: 1.6 }); k.prism([cx - 4.8, cz - 4.8, cx + 4.8, cz - 4.8, cx + 4.8, cz + 4.8, cx - 4.8, cz + 4.8], 32, 47, 'gothicT', { fl: 1, e: 2 });
        k.cap([cx - 5, cz - 5, cx + 5, cz - 5, cx + 5, cz + 5, cx - 5, cz + 5], 47, 'gothicS'); [14.5, 32, 46.4].forEach(function (y) { k.cornice([cx - 5, cz - 5, cx + 5, cz - 5, cx + 5, cz + 5, cx - 5, cz + 5], y - 0.5, [[0, 0], [0.4, 0.3], [0.4, 0.8], [0, 1]], 'gothicS'); });
        k.lathe(cx, cz, [[4.5, 47], [4.4, 58]], 8, 'gothicT', { flat: true, win: 4.6 * 8, turn: PI / 8 }); k.lathe(cx, cz, [[4.7, 57.6], [4.7, 58.4], [4.1, 58.4], [2.2, 77], [2.3, 77.4], [0.35, 96.5], [0.7, 97.3], [0.2, 98], [0.12, 100.6], [0, 100.6]], 8, 'gothicS', { flat: true, turn: PI / 8 });
        for (i = 0; i < 4; i++) { var a = PI / 4 + i * PI / 2; pinnacle(k, cx + Math.sin(a) * 6.1, cz + Math.cos(a) * 6.1, 49, 0.75, 11); pinnacle(k, cx + Math.sin(a) * 7.1, cz + Math.cos(a) * 7.1, 33, 0.7, 6); }
        for (i = 0; i < 8; i++) { a = i * PI / 4; k.at(605.4, -444.7, -PI / 2); var gx = cx + Math.sin(a) * 4.45, gz = cz + Math.cos(a) * 4.45, t = [Math.cos(a), -Math.sin(a)]; k.poly([[gx - t[0] * 1.7, 57, gz - t[1] * 1.7], [gx + t[0] * 1.7, 57, gz + t[1] * 1.7], [gx, 62.5, gz]], 'gothicS', { n: [Math.sin(a), 0, Math.cos(a)] }); }
      }
      // buttresses in steps with pinnacles, at the towers' corners and beside the middle door, and the steep gable over it
      [-7.5, 7.5, -18.1, 18.1].forEach(function (u) { k.box(u, 1.1, 1.7, 2.2, 0, 12.6, 'gothicP'); k.box(u, 0.8, 1.45, 1.6, 12.6, 23.4, 'gothicP'); k.box(u, 0.5, 1.2, 1, 23.4, 32, 'gothicP'); pinnacle(k, u, 1.5, 14.2, 0.5, 4.6); pinnacle(k, u, 1.0, 25, 0.45, 5); });
      [-18.6, 18.6].forEach(function (u) { [-1.2, -9.4].forEach(function (z) { k.box(u, z, 2, 1.6, 0, 14, 'gothicP'); k.box(u - Math.sign(u) * 0.3, z, 1.4, 1.4, 14, 26, 'gothicP'); pinnacle(k, u, z, 15.6, 0.5, 5); }); });
      k.at(); k.flood = null; k.solid(652.4, -444.7, 48.7, 20, 0, 20); k.solid(653, -444.7, 48, 8.7, 0, 38); k.solid(664, -445, 8.7, 23, 0, 38); [-457.6, -431.8].forEach(function (z) { k.solid(610.6, z, 5, 5, 0, 60); }); k.solid(712, -445, 11, 5.5, 0, 19);
    },
    detail: [function (k) {   // the portals: a steep gable on each with leaves up its edges, moulding within moulding, bronze doors with saints
      k.at(605.4, -444.7, -PI / 2); k.climb(0, 2.2, 38, 1.2, 7, 'granite', 0.36); k.box(0, 1.1, 38, 2.2, 0, 1.2, 'granite', { plain: true }); k.hard(0, 1.1, 38, 2.2, 0, 1.2); var q, i, j;
      for (q = -1; q < 2; q++) {
        var x = q * 12.9, w = q ? 3.6 : 5.6, h = q ? 4.2 : 6, up = q ? 2.9 : 4, hw = w / 2 + 1.35, W = hw + (q ? 0.9 : 1.2), top = q ? 13.8 : 16.8, foot = q ? 6 : 7.4, A = pointed(w + 2.7, h, up + 1.1, 7), O = [W, 0, W, foot, 0, top, -W, foot, -W, 0].concat(A);
        k.face(x, 0, x + 1, 0, 1.2, O.map(function (v, n) { return n % 2 ? Math.max(0, v - 1.2) : v; }), [], 'gothicP', { off: 1.25, deep: 0, noFoot: true });
        for (i = 0; i < 3; i++) { var r = 0.42 * i, P = pointed(w + r * 2 + 0.3, h, up + r, 5), pts = []; for (j = 0; j < P.length; j += 2) pts.push([x + P[j], Math.max(1.2, P[j + 1]), 0.3 + i * 0.34]); k.tube(pts, 0.17, 5, 'gothicS'); }
        [-1, 1].forEach(function (s) { k.tube([[x + s * W, foot, 1.3], [x, top, 1.3]], 0.2, 4, 'gothicS'); crockets(k, [x + s * W, foot, 1.3], [x, top, 1.3], q ? 7 : 10, 0.24); k.box(x + s * (W - 0.25), 0.8, 0.7, 1.3, 1.2, foot, 'gothicS'); pinnacle(k, x + s * (W + 0.05), 1.2, foot + 0.6, 0.3, 3.2); });
        cross(k, x, top, 1.3, q ? 1.1 : 1.5); trefoil(k, x, top - (q ? 2.9 : 3.3), 1.32, q ? 0.62 : 0.72);
        k.quad([x - w / 2, 1.2, 0.08], [x + w / 2, 1.2, 0.08], [x + w / 2, q ? 5.2 : 6, 0.08], [x - w / 2, q ? 5.2 : 6, 0.08], 'gothDoor'); k.box(x, 0.18, w + 0.2, 0.36, q ? 5.2 : 6, q ? 5.7 : 6.6, 'gothicS', { plain: true, under: true }); k.box(x, 0.16, 0.12, 0.12, 1.2, q ? 5.2 : 6, 'gothBronze', { plain: true });
        for (i = 0; i < (q ? 2 : 4); i++) for (j = 0; j < (q ? 2 : 3); j++) { var dx = x + (i - (q ? 0.5 : 1.5)) * w / (q ? 2 : 4), y = 1.5 + j * (q ? 1.85 : 1.5); k.box(dx, 0.14, w / (q ? 2 : 4) - 0.3, 0.08, y - 0.1, y, 'gothBronze', { plain: true }); if (!q) k.lathe(dx, 0.16, [[0.17, y], [0.11, y + 0.62], [0.18, y + 0.92], [0.05, y + 1.0], [0.1, y + 1.1], [0, y + 1.22]], 6, 'gothBronze', { sq: 0.6 }); }
      }
      // the gallery: a saint in each niche, between the doors and the rose
      [-6.2, -4.9, -3.6, 3.6, 4.9, 6.2].forEach(function (u) { lancet(k, u, 17.9, 1.05, 2.5, 0.42, 0.09, 'gothicD'); k.lathe(u, 0.62, [[0.26, 18], [0.2, 19], [0.26, 19.4], [0.1, 19.6], [0.14, 19.78], [0, 19.92]], 6, 'gothicS'); }); k.box(0, 0.5, 14, 0.5, 17.5, 17.8, 'gothicS', { plain: true, under: true });
    }, function (k) {   // the rose, the great gable, the towers' windows and the leaves up the spires
      k.at(605.4, -444.7, -PI / 2); var i, j, q, a, P = [], Q = [], z = -0.25;
      for (i = 0; i <= 24; i++) { a = i / 24 * PI * 2; P.push([Math.cos(a) * 4.15, 25 + Math.sin(a) * 4.15, z + 0.3]); } k.tube(P, 0.24, 5, 'gothicS'); for (i = 0; i <= 10; i++) { a = i / 10 * PI * 2; Q.push([Math.cos(a) * 0.85, 25 + Math.sin(a) * 0.85, z]); } k.tube(Q, 0.13, 4, 'gothicS');
      for (i = 0; i < 12; i++) { a = i / 12 * PI * 2; k.tube([[Math.cos(a) * 0.85, 25 + Math.sin(a) * 0.85, z], [Math.cos(a) * 2.75, 25 + Math.sin(a) * 2.75, z]], 0.09, 4, 'gothicS'); a += PI / 12; ring(k, Math.cos(a) * 3.2, 25 + Math.sin(a) * 3.2, z, 0.74, 8, 0.09); }
      var F = pointed(10.6, 20, 6.8, 7), M = []; for (i = 0; i < F.length; i += 2) if (F[i + 1] > 13) M.push([F[i], F[i + 1] + 5, 0.5]); k.tube(M, 0.26, 5, 'gothicS');
      [-1, 1].forEach(function (s) { k.tube([[s * 7.4, 31.4, 0.5], [0, 46.6, 0.5]], 0.24, 4, 'gothicS'); crockets(k, [s * 7.4, 31.4, 0.5], [0, 46.6, 0.5], 15, 0.3); }); cross(k, 0, 46.6, 0.4, 2.4); [-2.2, -1.1, 0, 1.1, 2.2].forEach(function (u) { lancet(k, u, 33.8, 0.85, 6.4 - Math.abs(u) * 1.4, 0.34, 0.08, 'gothicD'); });
      for (q = -1; q < 2; q += 2) {
        var cx = q * 12.9;
        [[0, 0.04, 16.2, 13], [0, -0.35, 33.6, 12]].forEach(function (b) {   // in each window two lights under a ring; louvres in the belfry
          var y = b[2], h = b[3], f = b[1]; lancet(k, cx, y, 2.5, h, f + 0.1, 0.17); [-0.55, 0.55].forEach(function (d) { lancet(k, cx + d, y, 1, h - 2.4, f - 0.25, 0.08); }); ring(k, cx, y + h - 1.75, f - 0.25, 0.52, 8, 0.08);
          [-3.4, -2.35, 2.35, 3.4].forEach(function (d) { lancet(k, cx + d, y + 0.4, 0.85, h * 0.44, f + 0.1, 0.07, 'gothicD'); lancet(k, cx + d, y + h * 0.52, 0.85, h * 0.44, f + 0.1, 0.07, 'gothicD'); });
          if (y > 30) for (i = 0; i < 9; i++) k.box(cx, f - 0.4, 1.9, 0.5, y + 0.5 + i * 0.95, y + 0.66 + i * 0.95, 'gothicS', { plain: true, under: true });
        });
        k.pediment(cx, 45.6, 0.0, 4.2, 3.4, 0.3, 'gothicS'); crockets(k, [cx - 2.4, 45.7, 0.2], [cx, 49.6, 0.2], 5, 0.22); crockets(k, [cx + 2.4, 45.7, 0.2], [cx, 49.6, 0.2], 5, 0.22);
        for (i = 0; i < 8; i++) { a = i * PI / 4 + PI / 8; var c = Math.sin(a), d = Math.cos(a); k.lathe(cx + c * 4.9, -5.2 + d * 4.9, [[0.32, 56], [0.32, 59.4], [0.5, 59.6], [0, 63.4]], 4, 'gothicS', { flat: true, turn: a }); crockets(k, [cx + c * 4.1, 59, -5.2 + d * 4.1], [cx + c * 2.25, 77, -5.2 + d * 2.25], 7, 0.34); crockets(k, [cx + c * 2.2, 78, -5.2 + d * 2.2], [cx + c * 0.4, 96, -5.2 + d * 0.4], 7, 0.28); }
      }
    }]
  });
  // half an outline of a pointed arch, from its left foot over the point to its right foot: w wide, straight up to h, the point another up
  function pointed(w, h, up, n) { var P = [-w / 2, 0], i, t; for (i = 0; i <= n; i++) { t = i / n; P.push(-w / 2 * (1 - t * (0.45 + 0.55 * t)), h + up * Math.sin(t * PI / 2) * (0.92 + 0.08 * t)); } for (i = n - 1; i >= 0; i--) P.push(-P[(i + 1) * 2], P[(i + 1) * 2 + 1]); P.push(w / 2, 0); return P; }
  function lancet(k, x, y, w, h, z, r, back) { var P = pointed(w, h - w * 0.85, w * 0.85, 3), T = [], i; for (i = 0; i < P.length; i += 2) T.push([x + P[i], y + P[i + 1], z]); if (back) k.poly(T.slice().reverse().map(function (p) { return [p[0], p[1], z - 0.02]; }), back, { n: [0, 0, 1] }); k.tube(T, r, 4, 'gothicS'); }
  function ring(k, x, y, z, r, n, t) { var P = [], i, a; for (i = 0; i <= n; i++) { a = i / n * PI * 2; P.push([x + Math.cos(a) * r, y + Math.sin(a) * r, z]); } k.tube(P, t, 4, 'gothicS'); }
  function trefoil(k, x, y, z, r) { for (var i = 0; i < 3; i++) ring(k, x + Math.sin(i * PI * 2 / 3) * r * 0.75, y + Math.cos(i * PI * 2 / 3) * r * 0.75, z, r * 0.6, 7, 0.07); }
  function crockets(k, a, b, n, r) { for (var i = 1; i < n; i++) { var t = i / n, y = a[1] + (b[1] - a[1]) * t; k.lathe(a[0] + (b[0] - a[0]) * t, a[2] + (b[2] - a[2]) * t, [[r * 0.4, y], [r, y + r * 1.3], [0, y + r * 2.1]], 4, 'gothicS', { flat: true }); } }
  function cross(k, x, y, z, h) { k.box(x, z, h * 0.16, h * 0.16, y, y + h, 'gothicS', { plain: true }); k.box(x, z, h * 0.62, h * 0.16, y + h * 0.56, y + h * 0.72, 'gothicS', { plain: true, under: true }); }
  S('gothBronze', { kind: 0, tex: 'stucco', wall: '#8a6b3e', metal: 0.7, rough: 0.4, grit: 0.3 });
  function round(u, v, r, n) { var P = [], i; for (i = 0; i < n; i++) P.push(u + Math.cos(i / n * PI * 2) * r, v + Math.sin(i / n * PI * 2) * r); return P; }
  S('gothDoor', { kind: 0, tex: 'stucco', wall: '#4c3a26', metal: 0.6, rough: 0.5 });
  S('stained', { kind: 1, bay: 0.86, fh: 1.3, w: 0.8, h: 1.24, sill: 0.03, n: 1, px: 1, py: 1, fr: 0.05, mu: '#b9b4a8', wall: '#8f8b82', gl: '#7a86e0', bl: 0, lit: 3, e: 0 }, 'gothic');

  // ------------------------------------------------------------------ Rockefeller Center (1933 to 1939)
  S('rock', { kind: 1, bay: 2.75, fh: 3.62, w: 1.35, h: 1.95, sill: 0.8, n: 1, mw: 0.08, dep: 0.3, px: 1, py: 2, span: 1, tex: 'stone', wall: '#b3a793', sp: '#77746e', mu: '#55585a', bl: 0.45, e: 0.9, jh: 0.75, rough: 0.8 }); S('rockL', { bay: 4.05, fh: 3.65, w: 1.9, h: 2.15, sill: 0.8, n: 2, mw: 0.12, span: 0, jh: 0.9, wall: '#aa9c86' }, 'rock'); S('rockLP', { kind: 0 }, 'rockL'); S('rockP', { kind: 0, jw: 1.6 }, 'rock'); S('rockShop', { bay: 4.4, fh: 5.6, w: 3.4, h: 4.2, sill: 0.4, n: 2, mw: 0.1, span: 0, dep: 0.4, fr: 0.08, mu: '#8a6a3c', bl: 0, lit: 3 }, 'rock'); S('rockLS', { wall: '#aa9c86' }, 'rockShop');
  L.add('rockefeller', {
    x: 400, z: -364, near: 230, high: 60, cut: [[378.2, -363.9, 2], [405, -295.5, 2], [433.2, -445.3, 2], [490.3, -277.9, 2], [526.7, -344.1, 2], [529.7, -384.8, 2], [294.1, -392.5, 1]],
    shell: function (k) {
      var T = function (P, a, b, n) { k.prism(P, a, b, 'rock', { t: 1.3 }); k.cap(P, b, 'gravel'); if (!n) k.parapet(P, b, 1.0, 'rockP'); }, low = function (P, b) { k.prism(P, 0, 6, 'rockShop', { fl: 1, e: 1 }); T(P, 6, b); };
      low([287, -393.5, 449.6, -393.5, 449.6, -336, 287, -336], 10.6);
      T([312, -391.8, 386, -391.8, 386, -337.6, 312, -337.6], 10.6, 46.4); T([287, -389.6, 312, -389.6, 312, -338, 287, -338], 10.6, 63.4); T([386, -391.8, 411.2, -391.8, 411.2, -337.6, 386, -337.6], 10.6, 38.4); T([411.2, -391.8, 435.2, -391.8, 435.2, -337.6, 411.2, -337.6], 10.6, 24.6); T([287, -386, 313.6, -386, 313.6, -342.6, 287, -342.6], 63.4, 69); k.box(300, -365, 14, 26, 69, 73.4, 'rockP', { plain: true, top: 'gravel' });
      k.flood = ['#fff0d8', 0.5, 0.08, 45, 262]; var x = 442.9, st = [[10.6, 122.4, 449.8, 434.2], [122.4, 170.5, 449.8, 426], [170.5, 188.1, 446, 417.6], [188.1, 218, 443, 417.6], [218, 232.1, 443, 409.6], [232.1, 239.7, 434.2, 409.6]]; void x;
      st.forEach(function (s) { T([349, -375.2, 365.4, -375.2, 365.4, -380.5, s[3], -380.5, s[3], -375.1, s[2], -375.1, s[2], -353.5, s[3], -353.5, s[3], -348.8, 365.4, -348.8, 365.4, -353.9, 349, -353.9], s[0], s[1], s[1] < 230); });
      T([353.7, -373.3, 434.2, -373.3, 434.2, -355.5, 353.7, -355.5], 239.7, 246); T([372.1, -375, 417.6, -375, 417.6, -354, 372.1, -354], 246, 253); k.prism([375.3, -368.8, 438, -368.8, 438, -360.8, 375.3, -360.8], 239.7, 257, 'rockP', { top: 'gravel' });
      k.flood = null; low([359.3, -315.7, 453.2, -315.7, 453.2, -299.6, 444.9, -299.6, 444.9, -270.7, 453.2, -270.7, 453.2, -255, 359.3, -255], 11.6); T([383.4, -307, 444.4, -307, 444.4, -262.4, 383.4, -262.4], 11.6, 19.4); T([383.7, -294.2, 450.9, -294.2, 450.9, -272.6, 383.7, -272.6], 19.4, 62.8); T([383.7, -293.4, 450.9, -293.4, 450.9, -276.6, 383.7, -276.6], 62.8, 67.6); T([359.3, -304, 383.4, -304, 383.4, -268.9, 359.3, -268.9], 11.6, 22.8);
      low([396.1, -474.4, 453.2, -474.4, 453.2, -457.2, 448, -457.2, 448, -430.8, 453.2, -430.8, 453.2, -413.5, 396.1, -413.5], 13.2); T([396.1, -471, 420.5, -471, 420.5, -417, 396.1, -417], 13.2, 20.3); T([396.1, -454.4, 420.5, -454.4, 420.5, -434, 396.1, -434], 20.3, 49.6); T([420.5, -470.5, 448, -470.5, 448, -418, 420.5, -418], 13.2, 57); T([420.5, -464, 448, -464, 448, -425, 420.5, -425], 57, 70);
      low([472.2, -310, 498.7, -310, 498.7, -255, 472.2, -255], 27); T([472.2, -310, 498.7, -310, 498.7, -260, 472.2, -260], 27, 117); T([478, -310, 492.2, -310, 492.2, -260, 478, -260], 117, 130);
      // the two low houses on Fifth: a shop floor, punched windows in pairs, stepped shoulders, piers that end in carved heads over the avenue
      [[-355, -334.4, -353.6, -337.2], [-395, -374.4, -392.4, -375.8]].forEach(function (z) {
        var P = [507.2, z[0], 566.6, z[0], 566.6, z[1], 507.2, z[1]], U = function (x0, x1, a, b, s) { var Q = [x0, z[2], x1, z[2], x1, z[3], x0, z[3]]; k.prism(Q, a, b, s || 'rockL', { t: 1.2 }); k.cap(Q, b, 'gravel'); k.cornice(Q, b - 0.5, [[0, 0], [0.12, 0.1], [0.12, 0.9], [-0.35, 0.9], [-0.35, 0.5]], 'rockLP'); };
        k.prism(P, 0, 5.6, 'rockLS', { fl: 1, e: 1 }); k.prism(P, 5.6, 23.8, 'rockL', { fl: 5, t: 0.6 }); k.cap(P, 23.8, 'gravel'); k.cornice(P, 23.2, [[0, 0], [0.15, 0.1], [0.15, 1], [-0.35, 1], [-0.35, 0.6]], 'rockLP'); U(536, 565.6, 23.8, 28.6); U(508, 536, 23.8, 36); k.box(522, (z[2] + z[3]) / 2, 27, 12, 36, 39.4, 'rockLP', { plain: true, top: 'gravel' });
        for (var i = 0; i <= 5; i++) k.box(566.7, z[0] + 1 + i * 3.72, 0.35, 0.9, 5.6, 24.4, 'rockLP', { plain: true }); for (i = 0; i <= 4; i++) k.box(565.7, z[2] + 0.6 + i * 3.8, 0.35, 0.9, 24, 29.3, 'rockLP', { plain: true });
      });
      k.solid(368, -364, 82, 28.6, 0, 40); k.solid(406, -285, 47, 30.3, 0, 23); k.solid(424.6, -444, 28.6, 30.4, 0, 40); k.solid(485.4, -282.5, 13.3, 27.5, 0, 60); k.solid(537, -344.7, 29.7, 10.3, 0, 24); k.solid(537, -384.7, 29.7, 10.3, 0, 24);
    },
    detail: function (k) {
      // the tower's door on the plaza
      k.at(449.9, -364.3, PI / 2); k.face(-10, 0, 10, 0, 0, [0, 0, 20, 0, 20, 13, 0, 13], [[1.6, 0.1, 6, 0.1, 6, 9, 1.6, 9], [7.4, 0.1, 12.6, 0.1, 12.6, 9, 7.4, 9], [14, 0.1, 18.4, 0.1, 18.4, 9, 14, 9]], 'rockP', { off: 0.8, deep: -0.1, noFoot: true, fill: 'winBig' }); k.box(0, 0.9, 5.4, 0.3, 9.4, 12.2, 'gold');
      // on Fifth: a tall bronze door and slanting flags on each of the two low houses
      [-344.7, -384.7].forEach(function (z) { k.at(566.7, z, PI / 2); k.box(0, 0.35, 5, 0.7, 0, 10.8, 'rockLP', { plain: true }); k.box(0, 0.75, 3, 0.2, 0.1, 9, 'bronze', { plain: true }); k.quad([-1.3, 0.1, 0.9], [1.3, 0.1, 0.9], [1.3, 3, 0.9], [-1.3, 3, 0.9], 'door'); for (var i = 0; i < 6; i++) k.box(i % 2 ? 0.65 : -0.65, 0.9, 0.9, 0.15, 3.5 + (i >> 1) * 1.8, 4.9 + (i >> 1) * 1.8, 'gold', { plain: true }); [-7.4, 7.4].forEach(function (u) { k.ensign(u, 11, 0.4, 7, 0.7); }); });
      // (the rink, its flags and the gold figure are plaza.js)
    }
  });
  ['#8a1f27', '#1d3c78', '#b88d2c', '#1c5a3c', '#cbc7bc', '#a8521f'].forEach(function (c, i) { S('flag' + i, { kind: 0, tex: 'stucco', wall: c, rough: 0.8, grit: 0.2 }); });
  function flag(k, x, y, z, n) { n = Math.abs(n); for (var i = 0; i < 2; i++) { var a = [x + 0.06, y + i * 0.7, z], b = [x + 1.0, y + i * 0.7 - 0.12, z + 0.18], c = [x + 2.1, y + i * 0.7 - 0.05, z - 0.1], s = 'flag' + (n + i * (1 + n % 3)) % 6; [[a, b], [b, c]].forEach(function (e) { var u = [e[1][0], e[1][1] + 0.7, e[1][2]], v = [e[0][0], e[0][1] + 0.7, e[0][2]]; k.quad(e[0], e[1], u, v, s); k.quad(e[1], e[0], v, u, s); }); } }

  // ------------------------------------------------------------------ the United Nations (1952)
  S('unTube', { kind: 4, tex: 'stucco', wall: '#fff1d6', sp: '#d9d6ca', glow: 1.6, grit: 0 }); S('unGlass', { kind: 1, bay: 1.2, fh: 3.75, w: 1.12, h: 2.5, sill: 1.05, n: 1, mw: 0.05, dep: 0.05, px: 1, py: 1, fr: 0.04, span: 1, tex: 'stucco', wall: '#a9b5ac', sp: '#4f6b62', mu: '#a5afa9', gl: '#bfe3d3', f0: 0.22, bl: 0.35, e: 0.3, metal: 0.4, rough: 0.3, grit: 0.3 }); S('unGrid', { kind: 2, bay: 1.2, fh: 0.9, h: 0.4, w: 1, mw: 0.06, wall: '#93a39b', sp: '#3d4c47', mu: '#a5afa9', tex: 'stucco', e: 0.3 });
  L.add('unitedNations', {
    x: 1773, z: 120, near: 170, cut: [[1772.5, 139.3, 3], [1752.6, 34.1, 3]],
    shell: function (k) {
      var P = [1762.8, 113.3, 1783.7, 113.3, 1783.7, 199.7, 1762.8, 199.7], g = { each: function (i, x0, z0, x1, z1) { return Math.abs(z1 - z0) < 1 ? { s: 'marble', plain: true } : null; } };
      [[0, 22, 'unGlass'], [22, 26, 'unGrid'], [26, 60, 'unGlass'], [60, 64, 'unGrid'], [64, 104, 'unGlass'], [104, 108, 'unGrid'], [108, 148, 'unGlass'], [148, 155.6, 'unGrid']].forEach(function (s) { k.prism(P, s[0], s[1], s[2], g); }); k.cap(P, 150, 'gravel'); k.parapet(P, 155.6, 0.3, 'marbleP');
      // the General Assembly, by the laser scan: broad to the north, a waist two thirds down, a sagging roof with a low dome, over a wider foot
      var n = 12, i, E = [], W = [], y = function (t) { return 17.2 + 6 * Math.pow(Math.max(0, 0.72 - t) / 0.72, 1.6) + Math.max(0, t - 0.72) * 3; }, side = function (t) { return Math.pow(Math.min(1, t / 0.72), 0.8); };
      for (i = 0; i <= n; i++) { var t = i / n, z = -28.8 + 116.8 * t; W.push([1705.3 + 9 * side(t), y(t), z]); E.push([1772.3 - 8.6 * side(t), y(t), z]); }
      for (i = 0; i < n; i++) { var a = W[i], c = W[i + 1], d = E[i], e = E[i + 1], f = function (p) { return [p[0], 0, p[2]]; }; k.quad(f(a), f(c), c, a, 'marble', { plain: true }); k.quad(f(e), f(d), d, e, 'marble', { plain: true }); k.poly([a, c, e, d], 'gravel', { n: [0, 1, 0] }); }
      k.wall(1705.3, -28.8, 1772.3, -28.8, 0, y(0), 'unGrand'); [[1714.3, 1, 1], [1763.7, 0, 1]].forEach(function (q) { var a = [q[0], 0, 88], b = [q[0], 0, 80], c = [q[0], y(1) - 1, 80], d = [q[0], y(1) - 1, 88]; if (q[1]) k.quad(a, b, c, d, 'marble', { plain: true }); else k.quad(b, a, d, c, 'marble', { plain: true }); }); k.quad([1714.3, y(1) - 1, 80], [1763.7, y(1) - 1, 80], [1763.7, y(1) - 1, 88], [1714.3, y(1) - 1, 88], 'marbleP', { plain: true }); k.quad([1714.3, y(1) - 1, 88], [1763.7, y(1) - 1, 88], [1763.7, y(1), 88], [1714.3, y(1), 88], 'marbleP', { plain: true }); k.wall(1714.3, 80, 1763.7, 80, 0, y(1) - 1, 'unGrand'); k.dome(1739.5, 29, 16, y(0.5) - 0.6, 9, 24, 'copper');
      [[1701.5, -18], [1770, -18]].forEach(function (q) { k.box(q[0] + 3.7, q[1] + 34, 7.4, 68, 0, 5, 'marble', { plain: true, top: 'gravel' }); k.solid(q[0] + 3.7, q[1] + 34, 3.7, 34, 0, 5); });
      // the conference building over the riverside drive, its terrace, and the hall that joins the two
      // (the drive runs under it: the southbound lanes below the hall, a row of columns between the two directions, the northbound ones just past its edge)
      var road = function (z) { return 1820 - (z - 50) * 0.0463; }, mid = function (z) { return 1833 - (z - 50) * 0.0545; }, H0 = 5.4, z1; k.prism([1783.7, 41, road(41) - 0.4, 41, road(165) - 0.4, 165, 1783.7, 164], 0, H0, 'unGlass');
      k.prism([1783.7, 41, 1829.5, 41, 1826, 165.2, 1783.7, 164], H0, 18.6, 'unGlass', { top: 'gravel' }); k.prism([1829.5, 41, 1837, 41, 1833, 165.4, 1826, 165.2], H0, 14.2, 'unGlass', { top: 'gravel' }); k.poly([[road(41) - 0.4, H0, 41], [1837, H0, 41], [1833, H0, 165.3], [road(165) - 0.4, H0, 165]], 'marble', { n: [0, -1, 0] });
      k.box(1800.4, 34, 38.8, 14, 0, 5, 'marble', { plain: true, top: 'gravel' }); k.box(1829.4, 34, 19.2, 14, 4.7, 5, 'marble', { plain: true, top: 'gravel', under: true });
      for (z1 = 30; z1 < 165; z1 += 8) { var top = z1 < 41 ? 4.7 : H0; k.box(mid(z1), z1, 0.8, 0.8, 0, top - 0.6, 'marble', { plain: true }); k.solid(mid(z1), z1, 0.4, 0.4, 0, top); k.box((road(z1) + 1836.6 - (z1 - 41) * 0.032) / 2 - 0.2, z1, 1836.6 - (z1 - 41) * 0.032 - road(z1), 0.7, top - 0.6, top, 'marble', { plain: true, under: true }); }
      for (z1 = 46; z1 < 162; z1 += 8) k.box(road(z1) + 6.2, z1, 0.22, 3, H0 - 0.16, H0 - 0.02, 'unTube', { plain: true, under: true });
      k.box(1773.5, 66, 20.4, 23, 0, 14, 'unGlass', { top: 'gravel' });
      k.solid(1773, 156, 10.6, 43.3, 0, 155); k.solid(1738.8, 0, 31.5, 28.8, 0, 17); k.solid(1739, 58.4, 25, 29.6, 0, 17); [62, 103, 144].forEach(function (z) { var e = road(z + 20) - 0.4; k.solid((1784 + e) / 2, z, (e - 1784) / 2, 21, 0, H0); }); k.solid(1809, 103, 25, 62, H0, 18.6); k.solid(1833.5, 103, 1.5, 62, H0, 14.2); k.solid(1800.4, 34, 19.4, 7, 0, 5); k.solid(1829.4, 34, 9.6, 7, 4.7, 5); k.solid(1773.5, 66, 10.2, 11.5, 0, 14);
    },
    detail: function () { }   // (its flags: unflags.js)
  });
  // its library at the corner of 42nd Street (1961), by the laser scan and open photos of 2024: bare marble ends, glass on three floors along both sides, and on top a
  // reading room behind glass under a thin roof that sags like a sail. (The low block east of it, over the highway, is the City's own model)
  S('unLib', { bay: 1.36, fh: 4.2, w: 1.26, h: 3.5, sill: 0.62, sp: '#3c5750', mu: '#c4cbc6', gl: '#5f8f82', wall: '#c4cbc6', mw: 0.05 }, 'unGlass');
  L.add('unLibrary', {
    x: 1707.9, z: 209.2, near: 150, local: true, cut: [[1707.7, 209.2, 3]],
    shell: function (k) {
      var B = [1675.2, 197.1, 1740.8, 197.1, 1740.8, 221.4, 1675.2, 221.4], C = [1689.5, 203.6, 1727.5, 203.6, 1727.5, 214.8, 1689.5, 214.8], i, n = 12, y = function (t) { return 17.7 + 1.3 * Math.pow(Math.abs(t - 0.5) * 2, 1.7); }, X = function (t) { return 1685.8 + 45 * t; };
      k.prism(B, 0, 13.2, 'unLib', { fl: 3, each: function (i, x0, z0, x1, z1) { return Math.abs(x1 - x0) < 1 ? { s: 'marble', plain: true } : null; } }); [1675.2, 1740.8].forEach(function (x, i) { [197.1, 221.4].forEach(function (z, j) { k.box(x + (i ? -0.5 : 0.5), z, 1, 0.5, 0, 13.2, 'marbleP', { plain: true }); }); }); k.prism(L.grow(B, 0.12), 13.2, 14, 'marbleP', { plain: true, top: 'gravel' });
      k.prism(C, 14, 17.8, 'unLib', { fl: 1 }); for (i = 0; i < n; i++) { var a = i / n, b = (i + 1) / n; k.poly([[X(a), y(a), 201], [X(b), y(b), 201], [X(b), y(b), 217.4], [X(a), y(a), 217.4]], 'gravel', { n: [0, 1, 0] }); k.poly([[X(a), y(a) - 0.4, 217.4], [X(b), y(b) - 0.4, 217.4], [X(b), y(b) - 0.4, 201], [X(a), y(a) - 0.4, 201]], 'marbleP', { n: [0, -1, 0] }); [201, 217.4].forEach(function (z, s) { k.quad(s ? [X(a), y(a) - 0.4, z] : [X(b), y(b) - 0.4, z], s ? [X(b), y(b) - 0.4, z] : [X(a), y(a) - 0.4, z], s ? [X(b), y(b), z] : [X(a), y(a), z], s ? [X(a), y(a), z] : [X(b), y(b), z], 'marbleP'); }); }
      [0, 1].forEach(function (t) { var x = X(t), h = y(t), p = [[x, h - 0.4, 217.4], [x, h - 0.4, 201], [x, h, 201], [x, h, 217.4]]; if (t) k.quad(p[0], p[1], p[2], p[3], 'marbleP'); else k.quad(p[1], p[0], p[3], p[2], 'marbleP'); });
      k.solid(1708, 209.2, 32.8, 12.2, 0, 14); k.solid(1708.5, 209.2, 19, 5.6, 14, 17.8);
    }
  });
  // the low annex east of it, over the highway (1980), 8 m high: pale stone with one band of green glass under a flat roof, a lower wing towards the library (outline: the City's; its fronts simplified)
  S('unAnx', { bay: 2.4, fh: 7.4, w: 2.2, h: 3.4, sill: 2.4, span: 0, n: 1, mw: 0.08, wall: '#c2bdb0' }, 'unGlass'); S('unAnxO', { fh: 2.25, h: 1.5, sill: 0.35 }, 'unAnx');
  // (from x 1812.5 on it stands on columns: the highway's southbound lanes run through under it, x 1813.4 to 1822.6, and the northbound ones begin at 1828.5)
  L.add('unAnnex', { x: 1788, z: 207, near: 130, local: true, high: 9, cut: [[1780, 205.1, 2], [1756.5, 221.5, 2]], shell: function (k) {
    var A = [1758.1, 201.4, 1783.7, 201.4, 1783.7, 190.8, 1830.1, 190.9, 1828.7, 221.6, 1758.1, 221.5], B = [1740.9, 201.4, 1758.1, 201.4, 1758.1, 221.5, 1740.9, 221.5];
    // the drive runs through it: the southbound lanes between x 1812 and 1823.5, and the first of the northbound ones under its river end, on a wall between the two
    k.prism([1758.1, 201.4, 1783.7, 201.4, 1783.7, 190.8, 1810.6, 190.85, 1810.6, 221.55, 1758.1, 221.5], 0, 7.4, 'unAnx', { fl: 1, t: 0.4 }); k.prism([1824.3, 190.9, 1825.3, 190.9, 1825.3, 221.6, 1824.3, 221.6], 0, 4.9, 'marbleP', { plain: true });
    var O = [1810.6, 190.85, 1830.1, 190.9, 1828.7, 221.6, 1810.6, 221.55]; k.prism(O, 5.15, 7.4, 'unAnxO', { fl: 1, t: 0.4 }); k.prism(O, 4.9, 5.15, 'marbleP', { plain: true, under: true }); k.prism(L.grow(A, 0.35), 7.4, 8.1, 'marbleP', { plain: true, top: 'gravel', under: true }); k.prism(B, 0, 4.2, 'marble', { plain: true }); k.prism(L.grow(B, 0.2), 4.2, 4.7, 'marbleP', { plain: true, top: 'gravel', under: true });
    k.solid(1784.3, 211.5, 26.2, 10.1, 0, 8.1); k.solid(1797.1, 196.1, 13.4, 5.3, 0, 8.1); k.solid(1824.8, 206.2, 0.5, 15.4, 0, 4.9); k.solid(1820.1, 206.2, 9.5, 15.4, 4.9, 8.1); k.solid(1749.5, 211.5, 8.6, 10.1, 0, 4.7); }, detail: function () { } });
  S('unGrand', { kind: 1, bay: 3.2, fh: 20, w: 2.6, h: 18, sill: 0.6, n: 1, dep: 0.5, px: 1, py: 8, fr: 0.08, span: 0, tex: 'stucco', wall: '#dcd7cb', mu: '#8d9690', bl: 0, lit: 2, e: 0.8, gl: '#cfe6dd' });

  // ------------------------------------------------------------------ Hale Meridian, 57th Street: ours by name; it stands for 111 West 57th (2021), 435 m on a foot 19 m wide.
  // Pale terracotta piers and bronze on its long sides, glass to the north and south; from half way up it steps back from 57th Street until nothing is left. The old piano hall at its foot is limestone
  S('hale', { kind: 1, bay: 1.9, fh: 4.6, w: 1.15, h: 4.0, sill: 0.3, n: 1, mw: 0.06, dep: 0.4, px: 1, py: 2, fr: 0.06, span: 1, tex: 'stucco', wall: '#d9ccb2', sp: '#7c6a4c', mu: '#7a6440', gl: '#dfe8e6', f0: 0.22, bl: 0.2, e: 0.4, metal: 0.1, rough: 0.42, grit: 0.35, lit: 0.6 }); S('haleP', { kind: 0, wall: '#a58c62', metal: 0.5, rough: 0.36 }, 'hale');
  S('haleG', { bay: 3.2, w: 2.9, h: 4.2, sill: 0.2, dep: 0.12, px: 1, wall: '#a58c62', sp: '#8d959a', f0: 0.32, metal: 0.5, e: 0.3 }, 'hale'); S('haleHall', { kind: 1, bay: 3.8, fh: 4.1, w: 1.9, h: 2.4, sill: 0.8, n: 1, dep: 0.35, px: 2, py: 2, tex: 'stone', wall: '#d2c8b4', mu: '#4b4a46', jw: 1.3, jh: 0.62, e: 1.2, grit: 0.6 }); S('haleHallP', { kind: 0 }, 'haleHall');
  // made: west57_111
  L.add('haleMeridian', {
    x: 210.6, z: -1013, near: 200, high: 60, cut: [[210.6, -1013.2, 2]],
    shell: function (k) {
      var H = [195.4, -1008.6, 225.8, -1008.6, 225.8, -982.6, 195.4, -982.6], U = [199, -1008.6, 222, -1008.6, 222, -987, 199, -987], R = [195.4, -1043.7, 225.8, -1043.7, 225.8, -1033, 195.4, -1033], h, i;
      k.prism(H, 0, 9, 'haleLobby', { t: 1 }); k.prism(H, 9, 50, 'haleHall', { t: 1.6 }); [8.6, 13.2, 41.5, 49].forEach(function (y, n) { k.cornice(H, y, n === 3 ? [[0, 0], [0.4, 0.2], [1.2, 0.8], [1.2, 1.3], [0, 1.6], [0, 2.4], [-0.4, 2.4]] : [[0, 0], [0.4, 0.2], [0.4, 0.6], [0, 0.8]], 'haleHallP'); }); k.cap(H, 50, 'gravel'); k.prism(U, 50, 62, 'haleHall', { t: 1, top: 'gravel' }); k.prism([204, -1008.6, 217, -1008.6, 217, -994, 204, -994], 62, 70, 'haleHall', { t: 1 }); k.cap([204, -1008.6, 217, -1008.6, 217, -994, 204, -994], 70, 'copper'); k.prism(R, 0, 14, 'haleHall', { top: 'gravel' });
      // two halves, their steps half a storey-group apart, so the south edge looks like a feather
      for (h = 0; h < 2; h++) { var x0 = h ? 210.6 : 201.2, x1 = h ? 220 : 210.6, y = 0, Y = h ? [176, 218, 254, 287, 317, 344, 367, 387, 404, 420, 430] : [196, 236, 271, 303, 331, 356, 378, 397, 413, 426, 435.3];
        for (i = 0; i < 11; i++) { var z1 = -1008.6 - i * 2.05, P = [x0, -1033, x1, -1033, x1, z1, x0, z1], e = Y[i]; k.flood = i > 6 ? ['#ffd9a0', 1.1, 0.7, 366, 436] : null; k.prism(P, y, e, 'hale', { each: function (j, a, b, c, d) { return Math.abs(a - 210.6) < 0.1 && Math.abs(c - 210.6) < 0.1 ? { s: 'haleP', plain: true } : Math.abs(b - d) < 0.1 ? { s: 'haleG' } : null; } }); k.cap(P, e, 'haleP'); if (i) k.box((x0 + x1) / 2, z1, x1 - x0, 0.3, y, y + 3.4, 'haleG', { e: 0 }); y = e; } }
      k.flood = null; k.solid(210.6, -1013.1, 15.2, 30.5, 0, 200);
    },
    detail: function (k) { k.at(210.6, -982.6, 0); k.box(0, 1.6, 12, 3.2, 4.8, 5.3, 'bronze', { under: true }); for (var i = -4; i < 5; i++) k.box(i * 1.3, 1.6, 0.3, 2.6, 4.74, 4.8, 'glow', { under: true }); k.quad([-3.6, 0.05, 0.1], [3.6, 0.05, 0.1], [3.6, 4.7, 0.1], [-3.6, 4.7, 0.1], 'door'); for (i = -5; i < 6; i++) if (Math.abs(i) > 1) k.box(i * 2.9, 0.35, 0.35, 0.7, 0, 8.5, 'bronze'); }
  });
  S('haleLobby', { bay: 3.0, fh: 8.4, w: 2.8, h: 7.6, sill: 0.3, px: 1, py: 2, dep: 0.4, bl: 0, lit: 4 }, 'hale');
})();
