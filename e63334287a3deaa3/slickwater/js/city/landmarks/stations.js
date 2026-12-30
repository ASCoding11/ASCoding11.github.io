/*
 * The subway's own houses at 72nd Street (list `streets`): the old control house of 1904 by Heins & LaFarge and the glass one across the street from it. Sizes and
 * roofs from the laser scan of 2017 (tools/photos/scan.py), brick, stone, doors and ornament from the City's designation report LP-1021. The glass house's walls are
 * only a likeness: no report describes them. (Bowling Green's control house is Downtown's: downtownmarks.js)
 * Every house is built round its own middle: +z is its downtown end, +x its east side.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, PI = Math.PI, P0 = { plain: true };
  S('stBuff', { kind: 0, tex: 'brickbuff', wall: '#a99c86', bay: 2, fh: 2, rough: 0.86 });
  S('stLime', { kind: 0, tex: 'stone', wall: '#cbc2ae', rough: 0.8 }); S('stGran', { kind: 0, tex: 'stone', wall: '#77736d', jw: 1.1, jh: 0.6, rough: 0.75 }); S('stTerra', { kind: 0, tex: 'stucco', wall: '#b8ab8f', rough: 0.6 });
  S('stCu', { kind: 0, tex: 'stucco', wall: '#6f8f80', jw: 0.55, jh: 0, rough: 0.7, grit: 0.7 }); S('stCuP', { jw: 0 }, 'stCu'); S('stLouv', { kind: 2, bay: 1.4, fh: 0.16, w: 1.3, h: 0.11, tex: 'stucco', wall: '#5e7a6d', rough: 0.6 });
  S('stWin', { kind: 1, bay: 0.62, fh: 0.75, w: 0.55, h: 0.68, sill: 0.03, n: 1, dep: 0.05, px: 1, py: 1, fr: 0.05, tex: 'stucco', wall: '#23302a', mu: '#23302a', bl: 0, e: 0, rough: 0.5, lit: 3 });
  S('stDoor', { kind: 1, bay: 1.02, fh: 2.3, w: 0.8, h: 1.45, sill: 0.62, n: 1, dep: 0.04, px: 1, py: 2, fr: 0.05, tex: 'stucco', wall: '#26352e', mu: '#1c2822', bl: 0, e: 0, rough: 0.45, lit: 3 }); S('stIron', { kind: 0, tex: 'stucco', wall: '#1d211f', rough: 0.5 });
  S('stGlass', { kind: 1, bay: 1.25, fh: 1.45, w: 1.18, h: 1.38, sill: 0.03, n: 1, dep: 0.06, px: 1, py: 1, fr: 0.03, tex: 'stucco', wall: '#5c6468', mu: '#5c6468', bl: 0, e: 0, rough: 0.4, lit: 1.1 }); S('stSteel', { kind: 0, tex: 'stucco', wall: '#70787b', rough: 0.45 });

  function arc(cx, cy, r, a0, a1, n) { var P = []; for (var i = 0; i <= n; i++) { var a = (a0 + (a1 - a0) * i / n) * PI / 180; P.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } return P; }
  // a curved gable: the right half of its line from the shoulder up; both() makes the whole face [u, v ...] over a wall w wide
  function both(H, w, y0) { var O = [0, y0, w, y0]; H.forEach(function (p) { O.push(w / 2 + p[0], p[1]); }); for (var i = H.length - 1; i >= 0; i--) if (H[i][0] > 0.01) O.push(w / 2 - H[i][0], H[i][1]); return O; }
  // the coping that follows it, a flat band standing out in front and running back over the wall
  function coping(k, H, z, t, d, s) {
    var A = H.map(function (p) { return p.slice(); }).concat(H.slice(0, -1).reverse().map(function (p) { return [-p[0], p[1]]; }));
    for (var i = 0; i + 1 < A.length; i++) { var a = A[i], b = A[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 0.01) continue; var nx = (b[1] - a[1]) / l * t, ny = -(b[0] - a[0]) / l * t, f = z + 0.12, c = [a[0] + nx, a[1] + ny], e = [b[0] + nx, b[1] + ny];
      k.poly([[a[0], a[1], f], [c[0], c[1], f], [e[0], e[1], f], [b[0], b[1], f]], s, { n: [0, 0, 1] }); k.poly([[c[0], c[1], f], [c[0], c[1], z - d], [e[0], e[1], z - d], [e[0], e[1], f]], s, { n: [nx, ny, 0] }); }
  }
  function ball(k, x, y, z, s) { k.box(x, z, 0.36, 0.36, y, y + 0.28, s, P0); k.lathe(x, z, [[0.08, y + 0.28], [0.19, y + 0.42], [0.22, y + 0.55], [0.16, y + 0.7], [0, y + 0.77]], 8, s); }
  // stone blocks at a corner, long and short by turns; sx, sz: which way out
  function quoins(k, x, z, sx, sz, y0, y1, s) { for (var y = y0, i = 0; y + 0.3 < y1; y += 0.36, i++) { var a = i % 2 ? 0.62 : 0.38, b = i % 2 ? 0.38 : 0.62; k.box(x - sx * (a / 2 - 0.05), z - sz * (b / 2 - 0.05), a, b, y, y + 0.33, s, P0); } }
  function windows(l, n, w, y, h) { var A = [], p = l / n; for (var i = 0; i < n; i++) { var u = p * (i + 0.5); A.push([u - w / 2, y, u + w / 2, y, u + w / 2, y + h, u - w / 2, y + h]); } return A; }
  // one long side: turn it to the front, then the wall with its high windows; near: the sills
  function side(k, h, q, near) { k.at(h.x, h.z, h.yaw + q * PI / 2); var l = h.l, z = h.w / 2, W = windows(l, h.n, 1.05, 1.75, 1.45); if (!near) k.face(-l / 2, z, l / 2, z, 0, [0, 0.55, l, 0.55, l, h.eave, 0, h.eave], W, h.brick, { deep: 0.2, rim: false, fill: 'stWin' }); else W.forEach(function (H) { var u = (H[0] + H[2]) / 2 - l / 2; k.box(u, z + 0.04, 1.35, 0.24, 1.6, 1.75, 'stLime', { plain: true, under: true }); k.box(u, z + 0.01, 1.35, 0.1, 3.2, 3.45, 'stLime', { plain: true, under: true }); }); }
  function shed(k, h, over) { k.at(h.x, h.z, h.yaw + PI / 2); k.gable(-h.l / 2 + 0.1, h.l / 2 - 0.1, -h.w / 2, h.w / 2, h.eave, h.ridge, h.roof || 'stCu', null, over); k.at(h.x, h.z, h.yaw); }
  function shape(k, h, P) { k.at(h.x, h.z, h.yaw); k.prism(P || [-h.w / 2 - 0.08, -h.l / 2 - 0.08, h.w / 2 + 0.08, -h.l / 2 - 0.08, h.w / 2 + 0.08, h.l / 2 + 0.08, -h.w / 2 - 0.08, h.l / 2 + 0.08], 0, 0.55, 'stGran', P0); }

  // ---------------------------------------------------------------- 72nd Street, 1904
  var A = { x: -842.8, z: -2150.4, yaw: 0.378, w: 11, l: 13.4, eave: 3.85, ridge: 6.5, n: 6, brick: 'stBuff' }, AB = 7.6, AZ = A.l / 2 + 0.9;
  var AG = [[3.8, 4.35], [3.8, 4.8], [3.35, 4.9]].concat(arc(3.35, 6.35, 1.45, 270, 180, 6).slice(1)).concat([[1.9, 6.65], [1.55, 6.7]], arc(0, 6.25, 1.61, 16.2, 90, 6).slice(1));
  var AD = [-1.62, -0.54, 0.54, 1.62];
  L.add('station72', { x: A.x, z: A.z, near: 120, local: true, cut: [[-842.9, -2150.2, 2]],
    shell: function (k) {
      shape(k, A); side(k, A, 1); side(k, A, 3); shed(k, A, 0.55);
      k.box(0, 0, 1.7, A.l - 0.6, 5.7, 6.75, 'stLouv', { v0: 5.7 }); k.at(A.x, A.z, A.yaw + PI / 2); k.gable(-A.l / 2 + 0.3, A.l / 2 - 0.3, -0.85, 0.85, 6.75, 7.2, 'stCuP', 'stCuP', 0.2);
      [0, PI].forEach(function (y) {
        k.at(A.x, A.z, A.yaw + y); var z = A.l / 2, w = A.w; k.face(-w / 2, z, w / 2, z, 0, [0, 0.55, w, 0.55, w, A.eave, w / 2, A.ridge, 0, A.eave], [], A.brick);
        // the bay that stands out, with its four doors and the great window over them
        k.face(-AB / 2, AZ, AB / 2, AZ, 0, both(AG, AB, 0), [[AB / 2 - 2.2, 0.15, AB / 2 + 2.2, 0.15, AB / 2 + 2.2, 2.45, AB / 2 - 2.2, 2.45], k.arch(AB / 2, 3.15, 3.9, 0.55, 12, 1.75)], A.brick, { deep: 0.3, rim: false });
        k.quad([-2.2, 0.15, AZ - 0.28], [2.2, 0.15, AZ - 0.28], [2.2, 2.45, AZ - 0.28], [-2.2, 2.45, AZ - 0.28], 'stDoor'); k.quad([-2, 3.1, AZ - 0.28], [2, 3.1, AZ - 0.28], [2, 5.5, AZ - 0.28], [-2, 5.5, AZ - 0.28], 'stWin');
        [-1, 1].forEach(function (q) { var X = q * AB / 2, a = [X, z - 0.1], b = [X, AZ]; if (q > 0) k.wall(b[0], b[1], a[0], a[1], 0, 4.8, A.brick, P0); else k.wall(a[0], a[1], b[0], b[1], 0, 4.8, A.brick, P0); });
        // behind the gable: its back, and a roof from it to the big one
        k.poly(AG.concat(AG.slice(0, -1).reverse().map(function (p) { return [-p[0], p[1]]; })).map(function (p) { return [p[0], p[1], AZ - 0.35]; }).reverse(), A.brick, { n: [0, 0, -1] });
        k.poly([[-AB / 2, 4.3, AZ - 0.35], [AB / 2, 4.3, AZ - 0.35], [AB / 2, 4.3, z - 2], [-AB / 2, 4.3, z - 2]], 'stCuP', { n: [0, 1, 0] });
      }); k.at();
    },
    detail: function (k) {
      side(k, A, 1, true); side(k, A, 3, true);
      [0, PI].forEach(function (y) {
        k.at(A.x, A.z, A.yaw + y); var z = A.l / 2, i; coping(k, AG, AZ, 0.2, 0.36, 'stTerra'); [-1, 1].forEach(function (q) {
          quoins(k, q * A.w / 2, z, q, 1, 0.55, 3.7, 'stLime'); quoins(k, q * AB / 2, AZ, q, 1, 0.55, 4.3, 'stLime'); ball(k, q * 3.6, 5, AZ - 0.12, 'stTerra'); ball(k, q * 1.75, 6.85, AZ - 0.12, 'stTerra');
          k.box(q * (A.w + AB) / 4, z + 0.03, (A.w - AB) / 2, 0.16, 1.45, 1.6, 'stLime', { plain: true, under: true }); k.box(q * A.w / 2, 0, 0.16, A.l, 1.45, 1.6, 'stLime', { plain: true, under: true });
          for (i = 0; i < 6; i++) k.box(q * (2.36 + (i % 2) * 0.07), AZ + 0.03, i % 2 ? 0.46 : 0.32, 0.2, 0.2 + i * 0.4, 0.56 + i * 0.4, 'stLime', P0);
        });
        ball(k, 0, 8, AZ - 0.12, 'stTerra'); k.box(0, AZ + 0.05, 5.1, 0.26, 2.55, 2.75, 'stLime', { plain: true, under: true }); k.pediment(0, 2.78, AZ + 0.02, 1.7, 0.36, 0.16, 'stLime');
        [-1.08, 0, 1.08].forEach(function (x) { k.box(x, AZ - 0.2, 0.12, 0.16, 0.15, 2.45, 'stIron', P0); }); AD.forEach(function (x) { k.box(x + 0.32, AZ - 0.22, 0.04, 0.08, 1.05, 1.35, 'steel', P0); });
        [-0.72, 0.72].forEach(function (x) { k.box(x, AZ - 0.16, 0.2, 0.2, 3.15, 5.2, 'stLime', P0); }); for (i = 0; i < 9; i++) k.box(-1.8 + i * 0.45, AZ - 0.2, 0.03, 0.03, 3.15, 3.7 + Math.sqrt(Math.max(0, 1 - Math.pow((-1.8 + i * 0.45) / 1.95, 2))) * 1.7, 'stIron', P0); k.box(0, AZ - 0.2, 3.9, 0.03, 3.68, 3.72, 'stIron', P0);
        // stones round the arch
        for (i = 0; i < 11; i++) { var a0 = PI * (i + 0.06) / 11, a1 = PI * (i + 0.94) / 11, r = i % 2 ? 0.3 : 0.42, p = function (a, d) { return [Math.cos(a) * (1.95 + d), 3.7 + Math.sin(a) * (1.75 + d), AZ + 0.06]; }; k.poly([p(a0, 0), p(a0, r), p(a1, r), p(a1, 0)], 'stLime', { n: [0, 0, 1] }); }
        // 72 in a cross
        k.box(0, AZ + 0.02, 1.3, 0.1, 6.25, 6.95, 'stTerra', P0); k.box(0, AZ + 0.01, 0.7, 0.1, 5.98, 7.25, 'stTerra', P0); var g = function (x0, y0, x1, y1) { k.box((x0 + x1) / 2, AZ + 0.08, x1 - x0, 0.04, y0, y1, 'stIron', P0); };
        g(-0.46, 6.74, -0.1, 6.82); k.poly([[-0.2, 6.74, AZ + 0.1], [-0.36, 6.38, AZ + 0.1], [-0.27, 6.38, AZ + 0.1], [-0.1, 6.74, AZ + 0.1]], 'stIron', { n: [0, 0, 1] });
        g(0.08, 6.74, 0.44, 6.82); g(0.36, 6.6, 0.44, 6.74); g(0.08, 6.56, 0.44, 6.64); g(0.08, 6.46, 0.16, 6.56); g(0.08, 6.38, 0.44, 6.46);
      }); k.at();
    }
  });

  // ---------------------------------------------------------------- the glass house across the street
  var G = { x: -863.3, z: -2201.8, yaw: 0.314, w: 12.4, l: 26.8, eave: 3.9, ridge: 6.6, roof: 'stSteel' };
  L.add('station72n', { x: G.x, z: G.z, near: 120, local: true, cut: [[-863.3, -2201.8, 2]],
    shell: function (k) {
      shape(k, G); var w = G.w / 2, l = G.l / 2, m = 2.1, ym = G.eave + (G.ridge - G.eave) * (1 - m / w); k.wall(w, l, w, -l, 0.55, G.eave, 'stGlass', { e: 0 }); k.wall(-w, -l, -w, l, 0.55, G.eave, 'stGlass', { e: 0 });
      [-1, 1].forEach(function (q) { var a = [q * (w + 0.6), G.eave - 0.25, q > 0 ? l + 0.5 : -l - 0.5], b = [a[0], a[1], -a[2]], c = [q * m, ym, b[2]], d = [q * m, ym, a[2]]; k.quad(a, b, c, d, 'stSteel', P0); if (q > 0) k.wall(m, l, m, -l, ym, 8, 'stGlass', { e: 0 }); else k.wall(-m, -l, -m, l, ym, 8, 'stGlass', { e: 0 }); });
      k.at(G.x, G.z, G.yaw + PI / 2); k.gable(-l - 0.5, l + 0.5, -m, m, 7.7, 8.4, 'stSteel', 'stSteel', 0.35);
      [0, PI].forEach(function (y) { k.at(G.x, G.z, G.yaw + y); var n = w * 2; k.face(-w, l, w, l, 0, [0, 0.55, w - 3, 0.55, w - 3, 2.6, w + 3, 2.6, w + 3, 0.55, n, 0.55, n, G.eave, w + m, ym, w + m, 7.8, w - m, 7.8, w - m, ym, 0, G.eave], [], 'stGlass', { win: true }); k.quad([-3, 0.15, l - 0.25], [3, 0.15, l - 0.25], [3, 2.6, l - 0.25], [-3, 2.6, l - 0.25], 'stDoor'); }); k.at();
    },
    detail: function (k) {
      var w = G.w / 2, l = G.l / 2, i; k.at(G.x, G.z, G.yaw); for (i = 0; i <= 6; i++) [-1, 1].forEach(function (q) { k.box(q * (w + 0.06), -l + i * G.l / 6, 0.22, 0.22, 0, G.eave, 'stSteel', P0); });
      [0, PI].forEach(function (y) { k.at(G.x, G.z, G.yaw + y); k.box(0, l + 0.5, 6.6, 1.3, 2.6, 2.78, 'stSteel', { plain: true, under: true }); [-3.1, 0, 3.1].forEach(function (x) { k.box(x, l + 0.02, 0.18, 0.24, 0.15, 2.6, 'stSteel', P0); }); [-1, 1].forEach(function (q) { k.tube([[q * (w + 0.6), G.eave - 0.2, l + 0.4], [q * 2.1, 5.9, l + 0.4]], 0.09, 6, 'stSteel'); k.tube([[q * 2.1, 5.7, l + 0.1], [q * 2.1, 7.9, l + 0.1]], 0.09, 6, 'stSteel'); }); }); k.at();
    }
  });
})();
