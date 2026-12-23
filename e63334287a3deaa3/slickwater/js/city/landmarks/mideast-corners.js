/*
 * Midtown East, corners known by one odd thing (list `mideast`): the school with a tower on its back at First Avenue and 51st, the wrapped balconies at Second and 49th, the tower that is
 * going up on Madison between 44th and 45th. Outlines are the City's (tools/landmarks/tiers.py), looks after published descriptions (credits/mideast.md).
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, E = L.E, V = RP.Villages, PI = Math.PI, P0 = { plain: true }, D = {};
  D.regent = [[0,7.1,[1596.8,-493.9,1634.1,-493.9,1634.1,-531.1,1604.2,-531.1,1604.2,-514.5,1596.8,-514.5]],[7.1,22.3,[1596.8,-493.9,1634.1,-493.9,1634.1,-531.1,1612.9,-531.1,1612.9,-522.8,1614,-522.8,1614,-521.5,1612.9,-521.5,1612.9,-518.5,1604.2,-518.5,1604.2,-514.5,1596.8,-514.5]],[22.3,47.6,[1596.8,-514.5,1596.8,-500.1,1629.7,-500.1,1629.7,-531.1,1612.9,-531.1,1612.9,-522.8,1614,-522.8,1614,-521.5,1612.9,-521.5,1612.9,-518.5,1604.2,-518.5,1604.2,-514.5]],[47.6,53.8,[1596.8,-503.9,1600.2,-503.9,1600.2,-502.3,1604.2,-502.3,1604.2,-503.9,1607.3,-503.9,1607.3,-502.3,1614,-502.3,1614,-503.9,1618.7,-503.9,1618.7,-502.3,1622.7,-502.3,1622.7,-503.9,1628.3,-503.9,1628.3,-508.8,1629.7,-508.8,1629.7,-512.4,1628.3,-512.4,1628.3,-515.7,1629.7,-515.7,1629.7,-518.5,1628.3,-518.5,1628.3,-522.8,1629.7,-522.8,1629.7,-527,1628.3,-527,1628.3,-531.1,1612.9,-531.1,1612.9,-522.8,1614,-522.8,1614,-521.5,1612.9,-521.5,1612.9,-518.5,1604.2,-518.5,1604.2,-514.5,1596.8,-514.5]],[53.8,60.3,[1596.8,-503.9,1628.3,-503.9,1628.3,-531.1,1612.9,-531.1,1612.9,-522.8,1614,-522.8,1614,-521.5,1612.9,-521.5,1612.9,-518.5,1604.2,-518.5,1604.2,-514.5,1596.8,-514.5]],[60.3,67,[1596.8,-506.4,1628.3,-506.4,1628.3,-531.1,1612.9,-531.1,1612.9,-522.8,1614,-522.8,1614,-521.5,1612.9,-521.5,1612.9,-518.5,1604.2,-518.5,1604.2,-514.5,1596.8,-514.5]],[67,73.7,[1596.8,-514.5,1596.8,-508.8,1625.6,-508.8,1625.6,-531.1,1612.9,-531.1,1612.9,-522.8,1614,-522.8,1614,-521.5,1612.9,-521.5,1612.9,-518.5,1604.2,-518.5,1604.2,-514.5]],[73.7,80.3,[1604.2,-512.4,1622.4,-512.4,1622.4,-525.8,1612.9,-525.8,1612.9,-522.8,1614,-522.8,1614,-521.5,1612.9,-521.5,1612.9,-518.5,1604.2,-518.5]]];
  D.sterling = [[0,89.3,[1381.7,-372.6,1381.7,-354.7,1402.2,-354.7,1402.2,-381.4,1385,-381.4,1385,-373.7,1382.9,-373.7]],[89.3,94.8,[1385,-372.6,1385,-364.6,1395.8,-364.6,1395.8,-373.7,1388.6,-373.7,1388.6,-372.6]]];

  function shops(id, rows, c, w) { var n = E.ROWS.length; E.shopRow(id, rows, c, w); V.GRAND = V.GRAND.concat(E.ROWS.slice(n)); }

  // ------------------------------------------------------------------ 351 East 51st: the Romanesque school of 1892, five floors with round arches under the eaves; in 2000 a tower of wine-red brick was set on it, stepping back like a wedding cake
  S('coSc', { kind: 1, bay: 3.2, fh: 4.3, w: 1.75, h: 2.7, sill: 0.8, n: 2, dep: 0.4, px: 1, py: 2, tex: 'brick', wall: '#857055', mu: '#3f3a34', bl: 0.35, e: 1.2 }); S('coScA', { kind: 5, fh: 5.2, h: 3.9, sill: 0.6, w: 1.9, n: 1, px: 2, py: 3 }, 'coSc'); S('coScP', { kind: 0 }, 'coSc'); S('coBr', { kind: 0, tex: 'stone', wall: '#7b5f4a', jw: 1.5, jh: 0.75, rough: 0.9 }); S('coBrS', { jw: 0, jh: 0 }, 'coBr');
  S('coWi', { kind: 1, bay: 3.2, fh: 3.15, w: 1.9, h: 1.85, sill: 0.75, n: 2, dep: 0.2, px: 1, py: 1, tex: 'brick', wall: '#683f3a', mu: '#cbc4b4', bl: 0.35, e: 1.1 }); S('coWiP', { kind: 0 }, 'coWi'); S('coCs', { kind: 0, tex: 'stone', wall: '#b7a98f', jw: 0, jh: 0 });
  shops('regent', [['e', 1634.1, -512.4, 37.4, 31.2, 4]], 'dark', { g: 5, n: [9] });
  L.add('regent351', { x: 1615, z: -512, near: 190, local: true, cut: [[1619.3, -515.2, 2]],
    shell: function (k) {
      var T = D.regent, A = L.wound(T[0][2]), B = L.wound(T[1][2]); k.prism(A, 0, 5.6, 'coBr'); k.cap(A, 7.1, 'gravel'); k.prism(T[1][2], 5.6, 14.2, 'coSc', { fl: 2 }); k.prism(T[1][2], 14.2, 22.3, 'coScA', { fl: 1, t: 2.9, b: 0 }); k.cap(B, 22.3, 'gravel'); k.parapet(B, 22.3, 1, 'coBrS'); k.cornice(B, 21.4, V.crown(1.3, 0.8), 'coBrS'); k.cornice(B, 13.9, V.belt(0.6, 0.3), 'coBrS');
      T.slice(2).forEach(function (t, i) { k.prism(t[2], t[0], t[1], 'coWi', { t: 0.3 }); k.cap(L.wound(t[2]), t[1], 'gravel'); if (i !== 1) k.cornice(L.wound(t[2]), t[1] - 0.5, [[0, 0], [0.3, 0.15], [0.3, 1.4], [-0.3, 1.4]], 'coCs'); }); E.solid(k, T, 40);
    },
    detail: function (k) {
      E.shopDraw(k, 'regent', 'coBrS');
      // gables over the ends and the middle of the avenue's front, round-arched windows under them, finials; stone bands on every floor
      [['e', 1634.1, -512.5, 37.2, 3], ['s', 1615.4, -493.9, 37.3, 3]].forEach(function (q, n) {
        E.front(k, q[0], q[1], q[2]); var w = q[3] / 2, i, j; [5.6, 9.9].forEach(function (y) { V.slab(k, -w, w, y - 0.15, y + 0.15, 0.16, 'coBrS', { under: true }); });
        [-w + 5.3, 0, w - 5.3].forEach(function (x) { k.poly([[x - 4.2, 22.3, 0.14], [x + 4.2, 22.3, 0.14], [x + 4.2, 24, 0.14], [x, 28.6, 0.14], [x - 4.2, 24, 0.14]], 'coScP', { n: [0, 0, 1] }); k.poly([[x + 4.2, 22.3, -0.4], [x - 4.2, 22.3, -0.4], [x - 4.2, 24, -0.4], [x, 28.6, -0.4], [x + 4.2, 24, -0.4]], 'coScP', { n: [0, 0, -1] }); [-1, 1].forEach(function (s) { k.tube([[x + s * 4.4, 23.9, -0.12], [x, 28.8, -0.12]], 0.3, 4, 'coBrS'); k.lathe(x + s * 4.2, -0.12, [[0.42, 22.3], [0.42, 25], [0.55, 25.1], [0, 26.6]], 4, 'coBrS', { flat: true }); }); k.lathe(x, -0.12, [[0.25, 28.6], [0.3, 29.2], [0, 30.4]], 6, 'coBrS'); V.ring(k, x, 24.7, 2.4, 0.3, 0.3, 'coBrS'); V.disc(k, x, 24.7, 1.05, 0.17, 'winBig'); });
        for (i = 0; i < 11; i++) { var c = -w + (i + 0.5) * q[3] / 11; [-1, 1].forEach(function (s) { V.slab(k, c + s * 1.25 - 0.16, c + s * 1.25 + 0.16, 14.4, 17.9, 0.14, 'coBrS', { top: false }); }); for (j = 0; j < 6; j++) { var a = PI * j / 6, b = PI * (j + 1) / 6; k.quad([c + Math.cos(a) * 1.05, 17.9 + Math.sin(a) * 1.05, 0.12], [c + Math.cos(a) * 1.45, 17.9 + Math.sin(a) * 1.45, 0.12], [c + Math.cos(b) * 1.45, 17.9 + Math.sin(b) * 1.45, 0.12], [c + Math.cos(b) * 1.05, 17.9 + Math.sin(b) * 1.05, 0.12], 'coBrS', P0); } }
        if (n) { for (i = 0; i < 9; i++) if (i !== 4) { E.pane(k, -w + (i + 0.5) * q[3] / 9 - 1, -w + (i + 0.5) * q[3] / 9 + 1, 1.3, 4.3, 0.06, 'winBig'); V.slab(k, -w + (i + 0.5) * q[3] / 9 - 1.2, -w + (i + 0.5) * q[3] / 9 + 1.2, 4.3, 4.8, 0.15, 'coBrS', { under: true }); } E.doors(k, 0, 2.6, 3, 'door', 0.12); E.canopy(k, 0, 4, 4.6, 3.3, 'clothG', { t: 0.5, posts: 'brass' }); }
      }); k.at();
    } });

  // ------------------------------------------------------------------ 255 East 49th (1985): balconies of dark glass wrapped round its corners on every floor, and a roof that won't be flat
  S('coSt', { kind: 1, bay: 3.4, fh: 2.85, w: 2.5, h: 1.6, sill: 0.8, n: 2, dep: 0.16, px: 1, py: 1, tex: 'brickbuff', wall: '#a58c74', mu: '#35383a', bl: 0.4, e: 0.6 }); S('coStP', { kind: 0 }, 'coSt'); S('coDk', { kind: 0, tex: 'stucco', wall: '#1f272b', rough: 0.15, metal: 0.3, grit: 0.1 });
  shops('sterling', [['e', 1402.1, -368, 26.8, 16, 4]], 'dark', { g: 4.6, n: [6] });
  L.add('e49_255', { x: 1391, z: -368, near: 180, local: true, cut: [[1389.8, -371.6, 2]],
    shell: function (k) {
      var T = D.sterling, i, P = T[0][2]; k.prism(P, 0, 5, 'coStP'); k.prism(P, 5, 89.3, 'coSt', { t: 0 }); k.cap(L.wound(P), 89.3, 'gravel'); k.parapet(L.wound(P), 89.3, 1.1, 'coStP');
      for (i = 1; i < 29; i++) { var y = 5 + i * 2.907; [[1401.4, -355.4, 1], [1401.4, -380.7, -1]].forEach(function (c) { k.box(c[0] - 0.9, c[1] - c[2] * 0.9, 5, 5, y, y + 1.05, 'coDk', { plain: true, under: true }); }); }
      // the roof: a wedge of dark glass that climbs to the avenue
      var a = 1384.6, b = 1400.6, c = -376, d = -360, y0 = 89.3, y1 = 92, y2 = 101; k.poly([[a, y1, d], [b, y2, d], [b, y2, c], [a, y1, c]], 'coDk'); k.poly([[b, y0, d], [b, y0, c], [b, y2, c], [b, y2, d]], 'coDk', { n: [1, 0, 0] }); k.poly([[a, y0, c], [a, y0, d], [a, y1, d], [a, y1, c]], 'coStP', { n: [-1, 0, 0] }); k.poly([[a, y0, d], [b, y0, d], [b, y2, d], [a, y1, d]], 'coStP', { n: [0, 0, 1] }); k.poly([[b, y0, c], [a, y0, c], [a, y1, c], [b, y2, c]], 'coStP', { n: [0, 0, -1] }); E.solid(k, T, 40);
    },
    detail: function (k) { E.shopDraw(k, 'sterling', 'coStP'); E.front(k, 's', 1392, -354.7); E.doors(k, 0, 2.4, 2.8, 'glassDoor', 0.14); E.canopy(k, 0, 4.4, 4.4, 3.4, 'coDk', { t: 0.4 }); [-7.4, -4.2, 4.2, 7.4].forEach(function (x) { E.pane(k, x - 1.2, x + 1.2, 0.7, 3.8, 0.06, 'winBig'); }); k.at(); } });

  // ------------------------------------------------------------------ 343 Madison, 44th to 45th: the old transit offices are gone, a tower for 2029 is going up over the station's new stairs. December 2026: steel well above the street, three cranes
  S('coFe', { kind: 0, tex: 'stucco', wall: '#7a4335', rough: 0.8, metal: 0.2, grit: 0.4 }); S('coCc', { kind: 0, tex: 'stucco', wall: '#9f9b92', rough: 0.95 }); S('coPl', { kind: 0, tex: 'stucco', wall: '#24503d', rough: 0.85, grit: 0.6 }); S('coNt', { kind: 0, tex: 'stucco', wall: '#b8562a', rough: 0.95, grit: 0.3 }); S('coCr', { kind: 0, tex: 'stucco', wall: '#c4c2ba', rough: 0.6, grit: 0.4 });
  var CX = 773, CZ = 35, X = [-19, -9.5, 0, 9.5, 19], Z = [-28, -16.8, -5.6, 5.6, 16.8, 28], FH = 5.2, N = 9;
  L.add('madison343site', { x: CX, z: CZ, near: 260, local: true, high: 90,
    shell: function (k) {
      var i, f, y; k.at(CX, CZ, 0); [[0, 32.2, 45, 0.2], [0, -32.2, 45, 0.2], [22.4, 0, 0.2, 64.6], [-22.4, 0, 0.2, 64.6]].forEach(function (b) { k.box(b[0], b[1], b[2], b[3], 0, 2.6, 'coPl'); });
      for (f = 1; f <= N; f++) { y = f * FH; if (f < N - 1) k.box(0, 0, 38.6, 56.6, y, y + 0.3, 'coCc', { under: true }); X.forEach(function (x) { k.box(x, 0, 0.35, 56.4, y - 0.65, y, 'coFe', { plain: true, under: true }); }); Z.forEach(function (z) { k.box(0, z, 38.4, 0.35, y - 0.65, y, 'coFe', { plain: true, under: true }); }); }
      X.forEach(function (x, a) { Z.forEach(function (z, b) { k.box(x, z, 0.6, 0.6, 0, N * FH + ((a + b) % 3 ? 0 : 4.5), 'coFe', P0); }); }); k.box(2, 0, 15, 22, 0, 53, 'coCc');
      for (f = 4; f < N - 1; f++) { y = f * FH + 0.3; [[0, 28.4, 38.6, 0.06], [0, -28.4, 38.6, 0.06], [19.4, 0, 0.06, 56.8], [-19.4, 0, 0.06, 56.8]].forEach(function (b) { k.box(b[0], b[1], b[2], b[3], y, y + 1.3, 'coNt'); }); }
      // three cranes: mast, cab, counterweight, a boom that leans, its rope
      [[-20.8, 12, 74, 2.5, 30], [20.8, -12, 82, -0.6, 32], [6, 30.4, 66, 1.2, 28]].forEach(function (c) { var sx = Math.sin(c[3]), cz = Math.cos(c[3]), l = c[4], h = c[2]; k.box(c[0], c[1], 1.7, 1.7, 0, h, 'coCr'); k.box(c[0], c[1], 3, 3, h, h + 2.4, 'coCr'); k.box(c[0] - sx * 5, c[1] - cz * 5, 3, 3, h, h + 2, 'coCc'); k.tube([[c[0], h + 2, c[1]], [c[0] + sx * l * 0.72, h + l * 0.8, c[1] + cz * l * 0.72]], 0.5, 4, 'coCr'); k.tube([[c[0], h + 2, c[1]], [c[0] - sx * 3.5, h + 11, c[1] - cz * 3.5], [c[0] + sx * l * 0.72, h + l * 0.8, c[1] + cz * l * 0.72]], 0.08, 3, 'coCr'); k.tube([[c[0] + sx * l * 0.72, h + l * 0.8, c[1] + cz * l * 0.72], [c[0] + sx * l * 0.72, N * FH + 6, c[1] + cz * l * 0.72]], 0.05, 3, 'coCr'); });
      k.at(); k.solid(CX, CZ, 22.5, 32.3, 0, 3); k.solid(CX, CZ, 19.4, 28.4, 3, N * FH);
    },
    detail: function (k) {
      var i, f, y; k.at(CX, CZ, 0); for (i = 0; i <= 18; i++) [32.35, -32.35].forEach(function (z) { k.box(-22.4 + i * 2.488, z, 0.1, 0.1, 0, 2.75, 'coCc'); }); for (i = 0; i <= 26; i++) k.box(-22.55, -32.2 + i * 2.477, 0.1, 0.1, 0, 2.75, 'coCc');
      for (f = 1; f < N; f++) { y = f * FH + 0.3; [28.4, -28.4].forEach(function (z) { [0.55, 1.1].forEach(function (h) { k.box(0, z, 38.6, 0.05, y + h, y + h + 0.05, 'coCr'); }); }); [19.4, -19.4].forEach(function (x) { [0.55, 1.1].forEach(function (h) { k.box(x, 0, 0.05, 56.8, y + h, y + h + 0.05, 'coCr'); }); }); }
      // braces in two bays, the hoist up the avenue's side with its cage, gates with stripes, bundles of steel, a cabin
      for (f = 0; f < N; f++) [-28.05, 28.05].forEach(function (z) { k.tube([[-9.5, f * FH, z], [0, (f + 1) * FH - 0.7, z]], 0.16, 4, 'coFe'); k.tube([[0, f * FH, z], [-9.5, (f + 1) * FH - 0.7, z]], 0.16, 4, 'coFe'); });
      for (y = 0; y < 44; y += 2.2) k.box(-20.4, -10, 0.1, 1.8, y, y + 0.1, 'coCr'); [-10.9, -9.1].forEach(function (z) { k.box(-20.4, z, 0.14, 0.14, 0, 45, 'coCr'); }); k.box(-21.4, -10, 1.7, 3, 22, 24.8, 'coNt'); [-20, 18].forEach(function (z) { k.box(-22.56, z, 0.1, 6, 0.1, 3.1, 'coCr'); for (i = 0; i < 6; i++) k.box(-22.64, z - 2.5 + i, 0.04, 0.5, 0.3, 2.9, i & 1 ? 'coNt' : 'coPl'); });
      for (i = 0; i < 9; i++) k.box(-14 + (i % 3) * 0.5, 14 + (i % 2) * 0.3, 0.3, 9, (N - 2) * FH + 0.3 + Math.floor(i / 3) * 0.32, (N - 2) * FH + 0.6 + Math.floor(i / 3) * 0.32, 'coFe'); k.box(12, -20, 6, 2.5, (N - 2) * FH + 0.3, (N - 2) * FH + 2.9, 'coPl'); k.at();
    } });

  // ------------------------------------------------------------------ 815 Second Avenue (1963), the church's headquarters: thin vaults over its entrance, gold mosaic on their undersides, and the chapel's coloured glass on the street
  S('coGo', { kind: 0, tex: 'stucco', wall: '#c99a35', rough: 0.3, metal: 0.6, grit: 0.8 }); S('coCh', { kind: 0, tex: 'stucco', wall: '#c9c4b8', rough: 0.85 }); ['#571d24', '#1b2c55', '#7d5f24', '#23443a', '#2a3f6b'].forEach(function (c, i) { S('coGl' + i, { kind: 0, tex: 'stucco', wall: c, rough: 0.2, metal: 0.1, grit: 0.1 }); });
  L.add('chapel815', { x: 1407, z: 123, near: 140, local: true, shell: function () {}, detail: function (k) {
    E.front(k, 'e', 1406.02, 123); var i, j, r = RP.M.rng(815); for (i = 0; i < 4; i++) { var c = -7.2 + i * 4.8; for (j = 0; j < 8; j++) { var a = PI * j / 8, b = PI * (j + 1) / 8, A = [c + Math.cos(a) * 2.3, 3.5 + Math.sin(a) * 1.5], B = [c + Math.cos(b) * 2.3, 3.5 + Math.sin(b) * 1.5]; k.quad([A[0], A[1], 0.1], [A[0], A[1], 3], [B[0], B[1], 3], [B[0], B[1], 0.1], 'coGo', P0); k.quad([A[0], A[1] + 0.16, 3], [A[0], A[1] + 0.16, 0.1], [B[0], B[1] + 0.16, 0.1], [B[0], B[1] + 0.16, 3], 'coCh', P0); k.quad([A[0], A[1], 3], [A[0], A[1] + 0.16, 3], [B[0], B[1] + 0.16, 3], [B[0], B[1], 3], 'coCh', P0); } }
    for (i = 0; i < 5; i++) k.box(-9.6 + i * 4.8, 2.9, 0.24, 0.24, 0, 3.6, 'coCh', P0);
    for (i = 0; i < 4; i++) { var x = -7.2 + i * 4.8; if (i === 1) { E.doors(k, x, 3, 2.9, 'glassDoor', 0.2); continue; } k.box(x, 0.16, 3.9, 0.08, 0.5, 3.4, 'coDk'); var u = x - 1.85; while (u < x + 1.7) { var w = Math.min(0.16 + r() * 0.24, x + 1.85 - u), y = 0.58; while (y < 3.2) { var h = Math.min(0.2 + r() * 0.5, 3.32 - y); k.quad([u, y, 0.22], [u + w, y, 0.22], [u + w, y + h, 0.22], [u, y + h, 0.22], 'coGl' + Math.floor(r() * 5), P0); y += h + 0.04; } u += w + 0.04; } } k.at();
  } });
})();
