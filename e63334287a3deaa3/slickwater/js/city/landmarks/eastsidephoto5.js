/*
 * More East Side buildings after open photographs (credits/eastside.md): Malaysia's red-pink granite house, the Bahamas' granite porch, the brick and the arches of the Beekman Tower,
 * the pale second floor of 160 East 48th, 34 Gramercy Park East's doorway, the red side of 135 East 36th. Uses the pieces of eastsidephoto2.js; must load after eastsidephoto4.js, mideast-42.js and mideast-towers.js.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, E = L.E, V = RP.Villages, D = L.D, Q = RP.East.photo, at = Q.at, rect = Q.rect, tex = Q.tex, U = { under: true }, P0 = { plain: true };

  // ------------------------------------------------------------------ 313 East 43rd Street: polished granite, red and pink in turns, tall narrow windows; over the steps a green metal gable with a fan in it
  S('egPinkW', { kind: 1, bay: 2.48, fh: 4, w: 1.02, h: 2.75, sill: 0.75, n: 1, dep: 0.35, px: 1, py: 2, fr: 0.05, tex: 'stone', wall: '#694b43', mu: '#2c2f2e', gl: '#a9b2a4', jw: 2.48, jh: 1, bl: 0.35, e: 0, rough: 0.35 }); S('egPinkP', { kind: 0 }, 'egPinkW'); tex('egPinkF', 'stone', '#665850', { jw: 2.48, jh: 0.9, rough: 0.4 }); tex('egCanG', 'stucco', '#2f4a43', { metal: 0.4, rough: 0.5 }); tex('egCanL', 'stucco', '#6f8f86', { metal: 0.3, rough: 0.5 });
  L.add('es313e43', { x: 1494, z: 134, near: 100, high: 10, local: true, cut: [[1497.2, 127.8, 1], [1489.7, 142.5, 1]], shell: function (k) {
    var P = L.wound([1483.2, 122.7, 1489.7, 122.7, 1489.7, 116.7, 1505.5, 116.7, 1505.5, 142.5, 1483.2, 142.5]); k.prism(P, 1.2, 21.2, 'egPinkW', { fl: 5, top: 'gravel' }); k.at(); k.prism(L.grow(P, 0.06), 0, 1.2, 'egPinkF', { top: false }); k.at(); k.parapet(P, 21.2, 0.9, 'egPinkP'); k.at(); V.solid(k, 1483.2, 1505.5, 116.7, 142.5, 0, 22);
    at(k, 's', 1494.35, 142.5); V.slab(k, -11.1, -7.6, 0, 5, 0.09, 'egPinkP'); rect(k, -10.35, -8.35, 0.6, 3.7, 0.12, 'esDark'); rect(k, -10.25, -8.45, 0.65, 3.1, 0.15, 'esPane'); V.slab(k, -10.7, -8, 0, 0.6, 0.5, 'egGranG'); V.slab(k, -10.7, -8, 0, 0.4, 0.9, 'egGranG'); V.slab(k, -10.7, -8, 0, 0.2, 1.3, 'egGranG'); k.at();
  }, detail: function (k) {
    at(k, 's', 1494.35, 142.5); var c = -9.35, w = 1.75, y = 3.75, d = 2.5, i, a, b;
    V.slab(k, c - w, c + w, y, y + 0.28, d, 'egCanG', U); k.quad([c - w, y + 0.28, d], [c - w, y + 0.28, 0.1], [c, y + 1.75, 0.1], [c, y + 1.75, d], 'egCanG'); k.quad([c, y + 1.75, d], [c, y + 1.75, 0.1], [c + w, y + 0.28, 0.1], [c + w, y + 0.28, d], 'egCanG'); k.poly([[c - w, y + 0.28, d - 0.02], [c + w, y + 0.28, d - 0.02], [c, y + 1.75, d - 0.02]], 'egCanG', { n: [0, 0, 1] });
    for (i = 0; i < 9; i++) { a = Math.PI * (i + 0.12) / 9; b = Math.PI * (i + 0.88) / 9; var r = function (t) { return Math.min(1.45, 1.3 / (Math.sin(t) + 0.84 * Math.abs(Math.cos(t)) + 0.12)); }; k.poly([[c + Math.cos(a) * 0.4, y + 0.3 + Math.sin(a) * 0.4, d + 0.02], [c + Math.cos(a) * r(a), y + 0.3 + Math.sin(a) * r(a), d + 0.02], [c + Math.cos(b) * r(b), y + 0.3 + Math.sin(b) * r(b), d + 0.02], [c + Math.cos(b) * 0.4, y + 0.3 + Math.sin(b) * 0.4, d + 0.02]], 'egCanL', { n: [0, 0, 1] }); }
    V.slab(k, c - 0.02, c + 0.02, 0.65, 3.1, 0.18, 'esDark'); V.slab(k, c - 0.36, c + 0.36, 3.2, 3.5, 0.15, 'esBronze'); V.text(k, '313 E. 43', c, 3.28, 0.15, 0.17, 'vGold', { w: 1 }); V.slab(k, -7.9, -7.3, 2, 2.7, 0.13, 'egMetal'); [[-11, 1.5], [-7.4, 1.5]].forEach(function (p) { k.lathe(p[0], p[1], [[0.2, 0], [0.2, 0.75], [0.14, 0.9], [0, 0.95]], 10, 'egPinkF'); }); k.at();
  } });

  // ------------------------------------------------------------------ 231 East 46th Street: over the old street floor a front of pale pink granite, two columns, a lintel with the country's name
  tex('egRosa', 'stone', '#9d8577', { jw: 2.6, jh: 1.65, rough: 0.45 }); tex('egRosaL', 'stone', '#a68e80', { jw: 9, jh: 9, rough: 0.45 });
  L.add('es231e46', { x: 1340, z: -100, near: 90, high: 6, local: true, shell: function (k) {
    at(k, 's', 1339.95, -96.1); V.slab(k, -4.15, 4.15, 0, 5, 0.18, 'egRosa', U); V.slab(k, -4.2, 4.2, 5, 5.25, 0.34, 'egRosaL', U); V.slab(k, -1.65, 1.65, 3.65, 5.1, 1, 'egRosaL', U); V.slab(k, -1.75, 1.75, 3.5, 3.68, 1.1, 'egRosaL', U); V.slab(k, -1.7, 1.7, 5.05, 5.2, 1.08, 'egRosaL', U);
    rect(k, -1.02, 1.02, 0.7, 3.35, 0.21, 'egMetal'); [-1, 1].forEach(function (s) { V.slab(k, s * 1.4 - 0.25, s * 1.4 + 0.25, 0, 1.05, 1, 'egRosaL'); }); [[0.7, 0.45], [0.47, 0.75], [0.24, 1.05]].forEach(function (p) { V.slab(k, -1.15, 1.15, 0, p[0], p[1], 'egRosaL'); }); k.at();
  }, detail: function (k) {
    at(k, 's', 1339.95, -96.1); V.text(k, 'COMMONWEALTH OF THE BAHAMAS', 0, 4.5, 0.13, 1.02, 'esDark', { w: 0.95 }); V.text(k, '231', 0, 4.1, 0.2, 1.02, 'esDark', { w: 1.2 });
    [-1, 1].forEach(function (s) { k.lathe(s * 1.4, 0.76, [[0.21, 1.05], [0.17, 1.2], [0.165, 3.3], [0.21, 3.5]], 12, 'egRosaL'); [0, 1, 2].forEach(function (i) { rect(k, s * 0.5 - 0.36, s * 0.5 + 0.36, 0.95 + i * 0.77, 1.62 + i * 0.77, 0.24, 'esPane'); }); V.slab(k, s * 2.25 - 0.13, s * 2.25 + 0.13, 2.75, 3.5, 0.34, 'glowwhite'); V.slab(k, s * 2.25 - 0.15, s * 2.25 + 0.15, 3.42, 3.52, 0.37, 'egMetal', U); V.slab(k, s * 2.25 - 0.15, s * 2.25 + 0.15, 2.72, 2.82, 0.37, 'egMetal', U); k.tube([[s * 1.02, 0.75, 1.1], [s * 1.02, 1.5, 1.05], [s * 1.02, 1.75, 0.5]], 0.03, 5, 'chrome'); });
    rect(k, 2.75, 3.55, 1.7, 2.6, 0.21, 'egMetal'); rect(k, -3.5, -2.7, 1.7, 2.1, 0.21, 'egMetal'); k.at();
  } });

  // ------------------------------------------------------------------ the Beekman Tower (1928): one warm brick from the sidewalk to the crown, three round-headed windows a floor high low on 49th Street and on First Avenue, a carved band over them
  S('egBeekT', { wall: '#85705a', sp: '#5f5042' }, 'brMT'); S('egBeekP', { kind: 0 }, 'egBeekT'); tex('egBeekC', 'stone', '#8b7a66', { rough: 0.8 }); S('egArchW', { kind: 1, bay: 1.7, fh: 2.9, w: 1.62, h: 2.8, sill: 0.05, n: 2, mw: 0.06, dep: 0.05, px: 1, py: 3, fr: 0.05, tex: 'stucco', wall: '#c5c3ba', mu: '#d0cec5', bl: 0.1, e: 0, lit: 1.4 });
  (function () {
    var b = L.by.mitchell3, PI = Math.PI; if (!b) return;
    var T = [[0,10.6,[1665.3,-364.9,1665.3,-362,1666.3,-362,1666.3,-347.6,1665.3,-347.6,1665.3,-344.7,1666.3,-343.6,1669.1,-343.6,1669.1,-344.7,1683.7,-344.7,1683.7,-343.6,1703.4,-343.6,1703.4,-364.9,1696.7,-364.9,1696.7,-362,1687.3,-362,1687.3,-368.2,1677.5,-368.2,1677.5,-366.1,1666.3,-366.1]],[10.6,33,[1696.7,-364.9,1696.7,-343.6,1703.4,-343.6,1703.4,-364.9]],[10.6,33,[1665.3,-364.9,1665.3,-362,1666.3,-362,1666.3,-347.6,1665.3,-347.6,1665.3,-344.7,1666.3,-343.6,1669.1,-343.6,1669.1,-344.7,1683.7,-344.7,1683.7,-343.6,1686.6,-343.6,1687.3,-344.7,1687.3,-347.6,1686.6,-347.6,1687.3,-364.9,1686.6,-366.1,1683.7,-366.1,1683.7,-364.9,1669.1,-364.9,1669.1,-366.1,1666.3,-366.1]],[33,57.2,[1665.3,-364.9,1665.3,-362,1666.3,-362,1666.3,-347.6,1665.3,-347.6,1665.3,-344.7,1666.3,-343.6,1669.1,-343.6,1669.1,-344.7,1683.7,-344.7,1683.7,-343.6,1686.6,-343.6,1687.3,-344.7,1687.3,-347.6,1686.6,-347.6,1687.3,-364.9,1686.6,-366.1,1683.7,-366.1,1683.7,-364.9,1669.1,-364.9,1669.1,-366.1,1666.3,-366.1]],[57.2,63.7,[1666.3,-344.7,1685.1,-344.7,1686.6,-345.9,1686.6,-363.7,1685.1,-364.9,1666.3,-364.9]],[63.7,75.5,[1666.3,-359.4,1666.3,-349.4,1667.9,-349.4,1667.9,-347.6,1670.4,-347,1670.4,-344.7,1681.6,-344.7,1681.6,-347,1683.7,-347.6,1683.7,-349.4,1686.6,-349.4,1686.6,-359.4,1683.7,-359.4,1683.7,-361.6,1681.6,-362,1681.6,-364.9,1670.4,-364.9,1670.4,-362,1667.9,-361.6,1667.9,-359.4]],[75.5,85.8,[1670.4,-358.7,1670.4,-350.6,1672.1,-349.4,1680.1,-349.4,1681.6,-350.6,1681.6,-358.7,1680.1,-359.4,1672.1,-359.4]]];   // the City's outlines, as in mideast-data.js
    b.shell = function (k) {
      E.stack(k, T, function (a) { return a < 1 ? 'egBeekP' : a > 74 ? 'egBeekP' : 'egBeekT'; }, { par: 'egBeekP' }); k.flood = ['#ffd49a', 1.3, 0.8, 60, 92];
      for (var i = 0; i < 8; i++) { var a = PI / 8 + i * PI / 4, x = 1676 + Math.sin(a) * 6, z = -354.6 + Math.cos(a) * 5.4; k.box(x, z, 1.3, 1.3, 63, 87.6, 'egBeekP', { yaw: a, plain: true }); k.lathe(x, z, [[0.7, 87.6], [0, 89.4]], 4, 'egBeekC', { flat: true }); }
      k.lathe(1676, -354.6, [[4.4, 85.8], [4.4, 90.6], [3.2, 91.4], [0, 92]], 8, 'egBeekP', { flat: true, turn: PI / 8 }); k.flood = null; E.solid(k, T, 80); foot(k, false);
    };
    var d = b.detail; b.detail = function (k) { d.apply(this, arguments); k.at(); foot(k, true); };
    function foot(k, near) {
      [['s', 1676.4, -344.7, [-3.4, 0, 3.4], 6.9], ['s', 1693.5, -343.6, [-5.6, -1.9, 1.9, 5.6], 0], ['e', 1703.4, -354, [-7, -3.5, 3.5, 7], 0], ['w', 1666.3, -354.8, [-4, 0, 4], 0]].forEach(function (f) {
        at(k, f[0], f[1], f[2]); f[3].forEach(function (x) {
          if (!near) { rect(k, x - 0.85, x + 0.85, 1.1, 3.4, 0.05, 'egArchW', true); rect(k, x - 0.85, x + 0.85, 5.6, 7.7, 0.05, 'egArchW', true); arch(k, x, 7.7, 7.7, 0.85, 0.05, 'esDark'); return; }
          V.ring(k, x, 7.7, 1.7, 0.3, 0.14, 'egBeekC', { n: 9, inner: false }); [-0.42, 0, 0.42].forEach(function (d) { V.stroke(k, x, 7.7, x + d * 1.4, 7.7 + (d ? 0.58 : 0.82), 0.05, 0.08, 'vWhite'); }); V.slab(k, x - 0.85, x + 0.85, 7.66, 7.74, 0.09, 'vWhite', U); V.slab(k, x - 1, x + 1, 5.4, 5.6, 0.2, 'egBeekC', U); V.slab(k, x - 1, x + 1, 3.4, 3.65, 0.12, 'egBeekC', U);
        });
        var w = Math.abs(f[3][0]) + 1.6; if (!near) V.slab(k, -w, w, 9.5, 10.7, 0.16, 'egBeekC', U); else { for (var x = -w + 0.3; x < w - 0.2; x += 0.62) V.slab(k, x, x + 0.34, 9.7, 10.45, 0.27, 'egBeekC', U); f[3].forEach(function (c) { V.slab(k, c - 0.42, c + 0.42, 9.6, 11.4, 0.34, 'egBeekC', U); V.disc(k, c, 10.6, 0.26, 0.37, 'esDark', 8); }); }
      }); k.at();
    }
    function arch(k, x, y0, y1, r, z, s) { var P = [[x - r, y0, z], [x + r, y0, z]], i; for (i = 0; i <= 8; i++) P.push([x + r * Math.cos(Math.PI * i / 8), y1 + r * Math.sin(Math.PI * i / 8), z]); k.poly(P, s, { n: [0, 0, 1] }); }
  })();

  // ------------------------------------------------------------------ 160 East 48th Street / 760 Third Avenue (1929): the second floor pale grey between two mouldings, a dark blue fascia over the shops
  S('egPaleF', { kind: 1, bay: 3, fh: 3.9, w: 1.35, h: 1.8, sill: 1, n: 1, dep: 0.15, px: 1, py: 2, fr: 0.05, tex: 'stucco', wall: '#a7a7a3', mu: '#e0dfda', bl: 0.45, e: 0 }); S('egPaleC', { kind: 0 }, 'egPaleF');
  if (D && L.by.third760) { var o = L.by.third760, sh = o.shell; o.shell = function (k) { sh.apply(this, arguments); k.at(); var P = L.wound(D.third760[0][2]); k.prism(L.grow(P, 0.12), 5.7, 9.6, 'egPaleF', { fl: 1, top: false }); k.cornice(P, 9.5, [[0.12, 0], [0.42, 0.12], [0.42, 0.45], [0, 0.5]], 'egPaleC'); k.cornice(P, 5, [[0.12, 0], [0.34, 0.05], [0.34, 0.7], [0.12, 0.75]], 'egNavy'); k.at(); }; }

  function wrap(id, shell, detail) { var b = L.by[id]; if (!b) return; var s = b.shell, d = b.detail; if (shell) b.shell = function (k) { s.apply(this, arguments); k.at(); shell(k); k.at(); }; if (detail) b.detail = function (k) { if (d) d.apply(this, arguments); k.at(); detail(k); k.at(); }; }

  // ------------------------------------------------------------------ 34 Gramercy Park East: the brownstone doorway on the park, orange terra-cotta columns in pairs, GRAMERCY cut into the lintel, two bays from the sidewalk to the roof
  tex('egBrownS', 'stone', '#6b4a40', { jw: 1.2, jh: 0.55, rough: 0.85 }); tex('egBrownC', 'stone', '#5a3d35', { rough: 0.85 }); tex('egBrownL', 'stone', '#96705f'); tex('egTerraO', 'stucco', '#a9683f', { rough: 0.55 });
  wrap('gramercy34', function (k) {
    at(k, 'w', 1130.3, 1970.8); [-4.2, 4.2].forEach(function (x) { var P = [[x - 2, 0], [x - 1.15, 1.15], [x + 1.15, 1.15], [x + 2, 0]], i; [[0, 8.4, 'egBrownS'], [8.4, 28.2, 'ffRedP']].forEach(function (t) { for (i = 0; i < 3; i++) k.quad([P[i][0], t[0], P[i][1]], [P[i + 1][0], t[0], P[i + 1][1]], [P[i + 1][0], t[1], P[i + 1][1]], [P[i][0], t[1], P[i][1]], t[2], P0); }); k.poly(P.slice().reverse().map(function (p) { return [p[0], 28.2, p[1]]; }), 'egBrownC', { n: [0, 1, 0] }); [4.2, 8.3, 12.2, 16.2, 20.2, 24.1, 27.9].forEach(function (y) { V.slab(k, x - 1.25, x + 1.25, y, y + 0.3, 1.27, 'egBrownC', U); }); for (i = 0; i < 7; i++) rect(k, x - 0.62, x + 0.62, 1.2 + i * 3.95, 3.5 + i * 3.95, 1.17, 'vSash', true); });
    V.slab(k, -2.15, 2.15, 4.2, 5.5, 1.75, 'egBrownC', U); V.slab(k, -2.25, 2.25, 5.5, 5.8, 1.95, 'egBrownS', U); V.slab(k, -1.9, 1.9, 5.8, 6.7, 1.7, 'egBrownC'); [-1, 1].forEach(function (s) { V.slab(k, s * 1.55 - 0.55, s * 1.55 + 0.55, 0, 1.3, 1.75, 'egBrownS'); }); [[0.9, 0.7], [0.6, 1.1], [0.3, 1.5]].forEach(function (p) { V.slab(k, -1, 1, 0, p[0], p[1], 'egBrownC'); });
  }, function (k) {
    at(k, 'w', 1130.3, 1970.8); [-1.85, -1.28, 1.28, 1.85].forEach(function (x) { k.column(x, 1.4, 0.17, 1.3, 4.2, 'egTerraO', { order: 1, n: 10 }); }); V.text(k, 'GRAMERCY', 0, 4.68, 0.5, 1.8, 'egBrownL', { w: 1, sp: 1.15 });
    [-1.6, 1.6].forEach(function (x) { V.disc(k, x, 6.25, 0.28, 1.74, 'egBrownS', 12); }); for (var x = -1.2; x < 1.25; x += 0.3) V.slab(k, x - 0.09, x + 0.09, 5.95, 6.5, 1.75, 'egBrownS'); [-2.6, 2.6].forEach(function (x) { k.tube([[x, 0.1, 2], [x, 2.4, 2]], 0.05, 6, 'vIron'); V.lantern(k, x, 2.4, 2, 0.55); });
  });

  // ------------------------------------------------------------------ 135 East 36th Street, corner of Lexington: the long side painted red, a dark oriel two floors high
  tex('egRedPt', 'brick', '#743a30'); tex('egOriel', 'stucco', '#2c2a29', { rough: 0.6 });
  L.add('es135side', { x: 1039, z: 694, near: 90, high: 14, local: true, shell: function (k) {
    at(k, 'e', 1039.75, 696.35); V.slab(k, -7.9, 7.85, 0, 16.4, 0.1, 'egRedPt'); [-6, -3.4, 5.6].forEach(function (x) { [1.9, 5.5, 9, 12.4].forEach(function (y) { rect(k, x - 0.5, x + 0.5, y, y + 1.85, 0.13, 'vSash', true); }); }); rect(k, 0.5, 1.5, 12.4, 14.2, 0.13, 'vSash', true);
    V.slab(k, -0.7, 2.7, 4.6, 11.3, 0.95, 'egOriel', U); V.slab(k, -0.9, 2.9, 11.3, 11.6, 1.15, 'egOriel', U); [5.3, 8.6].forEach(function (y) { [0, 1, 2].forEach(function (i) { rect(k, -0.55 + i * 1.07, 0.4 + i * 1.07, y, y + 2, 0.98, 'vSash', true); }); });
    V.slab(k, -7.95, 7.95, 16.4, 16.9, 0.55, 'egBrownC', U); k.quad([-7.9, 16.9, 0.35], [7.9, 16.9, 0.35], [7.9, 20.1, -0.5], [-7.9, 20.1, -0.5], 'vSlate', P0); V.slab(k, -7.95, 7.95, 20.05, 20.3, -0.35, 'egBrownC', { z0: -0.75, under: true }); [-5.4, -1.6, 2.4, 6].forEach(function (x) { V.slab(k, x - 0.75, x + 0.75, 16.9, 19.1, 0.4, 'egBrownC', { z0: -0.4, under: true }); rect(k, x - 0.45, x + 0.45, 17.2, 18.8, 0.43, 'vSash', true); }); k.at();
  }, detail: function (k) { at(k, 'e', 1039.75, 696.35); [-6, -3.4, 5.6].forEach(function (x) { [1.9, 5.5, 9, 12.4].forEach(function (y) { V.slab(k, x - 0.65, x + 0.65, y - 0.17, y, 0.22, 'egBrownC', U); V.slab(k, x - 0.65, x + 0.65, y + 1.85, y + 2.1, 0.2, 'egBrownC', U); }); }); k.at(); } });
})();
