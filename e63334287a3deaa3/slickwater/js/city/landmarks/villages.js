/*
 * SoHo, NoHo and Little Italy (list `villages` in tools/landmarks/known.json; see MANHATTAN.md). The pieces are in villagekit.js, the
 * ordinary iron fronts in villagedata.js (made by tools/landmarks/villages/build.py; run that again when the tiles change, it also finds
 * the buildings to cut). The Villages are in villageswest.js, the East Village and the Lower East Side in villageseast.js.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, PI = Math.PI, V = RP.Villages;
  // the buildings that stand at these places (x, z, x, z ...): left out for ours
  V.cut = function () { var r = [], i; for (i = 0; i < arguments.length; i += 2) { var m = V.MID[arguments[i] + ',' + arguments[i + 1]]; if (m) r.push([m[0], m[1], 0.8]); else console.warn('villages: run build.py for ' + arguments[i] + ',' + arguments[i + 1]); } return r; };

  // ------------------------------------------------------------------ SoHo's iron fronts, block by block
  // V.openShops = true (before the fronts are built): the street floors' openings are left empty for real shops; V.ironShops() lists them, each with the id of its landmark
  // and `front`, the same for all openings of one front
  V.openShops = false;   // (shopfront.js, hand(): the shops' glass, goods and names stand before the closed street floor, V.iron keeps its columns, doors and steps)
  V.ironShops = function () { var R = []; V.IRON.forEach(function (G, gi) { G.forEach(function (q, j) { q[8].forEach(function (v, i) { if (i % 2) return; V.ironBays(front(q, v, i, gi)).forEach(function (b) { b.id = 'iron' + gi; b.front = gi + '/' + j + '/' + i; b.address = q[0]; b.paint = q[7]; R.push(b); }); }); }); }); return R; };
  // the cut or rounded corners between two iron fronts (V.corner in chelsea-soho.js, with floors that get lower toward the top)
  V.ironCorner = function (k, P, F, o) {
    var n = P.length / 2, c = 'i' + o.c, Y = V.levels(o, o.H - o.h), len = function (i) { var q = (i + 1) % n; return Math.hypot(P[q * 2] - P[i * 2], P[q * 2 + 1] - P[i * 2 + 1]); }; k.at();
    F.forEach(function (a) {
      var j = (a + 1) % n, Q = [], R = [], i, m, e = 0.05; while (F.indexOf(j) < 0 && len(j) < 4.6 && Q.length < 8) { Q.push(j); j = (j + 1) % n; } if (!Q.length || F.indexOf(j) < 0) return;
      var one = Q.length === 1; Q.concat([j]).forEach(function (i) { R.push(P[i * 2], P[i * 2 + 1]); });
      for (i = 0; i + 3 < R.length; i += 2) {
        var dx = R[i + 2] - R[i], dz = R[i + 3] - R[i + 1], l = Math.hypot(dx, dz), x = dz / l * e, z = -dx / l * e, glass = !one || l > 1.7, w = function (y0, y1, s, fl) { k.wall(R[i] + x, R[i + 1] + z, R[i + 2] + x, R[i + 3] + z, y0, y1, s, fl ? { n: 1, fl: 1, e: one ? 0.35 : 0 } : null); };
        w(0, o.g, glass ? c + (one ? 'G' : 'V') : c + 'P', glass); if (glass) for (m = 1; m < o.st; m++) w(Y[m - 1], Y[m], c + (one ? 'W' : 'V'), true); else w(o.g, o.H - o.h, c + 'P'); w(o.H - o.h, o.H, c + 'P');
      }
      k.cornice(R, o.H - o.h, V.crown(o.h, 0.95), c + 'P', { open: true }); for (i = 1; i < o.st; i++) k.cornice(R, Y[i - 1] - 0.3, V.belt(0.42, i === 1 ? 0.5 : 0.3), c + 'P', { open: true });
    });
  };
  // (305 Canal Street has no fire stairs: its body is slanted and stands over their landings)
  function front(q, v, i, gi) { var e = V.side(q[3], v); return { a: e[0], b: e[1], H: q[4], st: q[5], g: q.g || 5, r: q.r, n: q[8][i + 1], t: q[6], c: q[7], d: gi + i, k: q[8][i + 1] > 5 ? 3 : 0, trim: q.trim, cap: q.cap, esc: q.esc && !i || !i && q[0] !== '305 Canal Street' && q[8][i + 1] > 2 && (q[3][0] * 3 | 0) % 3 === 0 }; }
  V.split(V.IRON, 'iron');
  V.IRON.forEach(function (G, gi) {
    var cx = G[0][1], cz = G[0][2], fronts = function (k, q, near) { q[8].forEach(function (v, i) { if (i % 2) return; var o = front(q, v, i, gi); o.open = V.openShops; V.iron(k, o, near); }); };
    L.add('iron' + gi, { local: true, rows: G, x: cx, z: cz, near: 62, high: 20, cut: G.map(function (q) { return [q[1], q[2], 0.8]; }),
      shell: function (k) { G.forEach(function (q) { k.at(); V.body(k, q[3], q[4], { fronts: q[8].filter(function (v, i) { return i % 2 === 0; }), top: q[9], par: 0.3 }); fronts(k, q, false); V.ironCorner(k, q[3], q[8].filter(function (v, i) { return i % 2 === 0; }), { H: q[4], st: q[5], g: q.g || 5, r: q.r, h: 1.25, c: q[7] }); }); },
      detail: G.map(function (q) { return function (k) { fronts(k, q, true); }; }) });
  });

  // ------------------------------------------------------------------ the Haughwout Building (1857): a Venetian palace in iron, with a clock
  var HA = [902.5, 4064.3, 927.5, 4066.1, 927.1, 4071.8, 933.3, 4072.3, 932.5, 4084, 901.1, 4084.5], haw = [{ a: [902.5, 4064.3], b: [901.1, 4084.5], n: 9 }, { a: [901.1, 4084.5], b: [932.5, 4084], n: 14 }];
  haw.forEach(function (o) { o.H = 23.4; o.h = 1.9; o.st = 5; o.g = 4.8; o.ys = [4.8, 9.65, 14.15, 18.85]; o.t = 'v'; o.c = 'cream'; o.e = 0.5; });
  V.GRAND = (V.GRAND || []).concat(haw);   // fronts with a building of their own whose street floors have shops too (shopfront.js puts them in)
  L.add('haughwout', { local: true, x: 916, z: 4075, near: 170, cut: V.cut(916, 4075),
    shell: function (k) { var P = L.wound(HA), f = [V.facing(P, 896, 4074), V.facing(P, 916, 4092)]; V.body(k, P, 23.4, { fronts: f, par: 0.2, top: [[924, 4075, 5, 4, 2.6, -0.07]] }); haw.forEach(function (o) { V.iron(k, o, false); }); },
    detail: [function (k) { V.iron(k, haw[0], true); V.clock(k, 10.05, 8.2, 0.78, 0.42, { rim: 'icreamP' }); }, function (k) { V.iron(k, haw[1], true); V.escape(k, 26.9, 3.6, [5.12, 9.97, 14.47, 19.17], { s: 'icreamP', bars: 0.45 }); }]
  });

  // ------------------------------------------------------------------ the King of Greene Street, 72-76 (1873): French, cream, a portico running up its middle
  // columns standing free on every floor from x0 to x1, d out from the wall; ys: the floors
  function portico(k, x0, x1, ys, d, s, near, mid) {
    var i, xs = mid ? [x0, (x0 + x1) / 2, x1] : [x0, x1]; for (i = 0; i + 1 < ys.length; i++) { V.slab(k, x0 - 0.32, x1 + 0.32, ys[i + 1] - 0.55, ys[i + 1] + 0.08, d + 0.25, s, { under: true }); if (near) { V.run(k, x0 - 0.32, x1 + 0.32, ys[i + 1] - 0.18, [[d + 0.25, 0], [d + 0.5, 0.16], [d + 0.5, 0.28], [0, 0.28]], s); xs.forEach(function (x) { [-0.19, 0.19].forEach(function (q) { if (q > 0 && x === xs[1] && mid) return; V.half(k, x + (mid && x === xs[1] ? 0 : q * 1.1), 0.15, ys[i] + 0.7, ys[i + 1] - 0.55, s, { z: d, whole: true, cor: true, n: 4, foot: 0.3, cap: 0.42 }); }); V.slab(k, x - 0.42, x + 0.42, ys[i] + 0.08, ys[i] + 0.7, d + 0.24, s, { z0: d - 0.24 }); }); } }
  }
  // a pediment broken in the middle, an urn in the gap
  function broken(k, x, y, w, h, z, s, urn) { [-1, 1].forEach(function (q) { var a = x + q * w / 2, b = x + q * w * 0.16; k.poly([[a, y, z], [b, y + h * 0.75, z], [b, y + h * 0.52, z], [a - q * 0.5, y, z]], s, { n: [0, 0, 1] }); k.quad(q > 0 ? [b, y + h * 0.75, z] : [a, y, z], q > 0 ? [a, y, z] : [b, y + h * 0.75, z], q > 0 ? [a, y, z - 0.7] : [b, y + h * 0.75, z - 0.7], q > 0 ? [b, y + h * 0.75, z - 0.7] : [a, y, z - 0.7], s, { plain: true }); }); if (urn) k.lathe(x, z - 0.3, [[0.24, y], [0.12, y + h * 0.25], [0.32, y + h * 0.6], [0.36, y + h * 0.8], [0.12, y + h], [0.14, y + h * 1.1], [0, y + h * 1.35]], 8, s); }
  V.broken = broken; V.portico = portico;
  var KG = [747.7, 3965.1, 773.8, 3966.8, 772.3, 3989.4, 746.2, 3987.7], kg = { a: [747.7, 3965.1], b: [746.2, 3987.7], H: 23.7, h: 1.6, st: 5, g: 6.2, ys: [6.2, 10.6, 14.7, 18.7], n: 10, t: 'c', c: 'cream', e: 0.6, k: 4, q: true, cor: true }, kgY = [0.1, 6.2, 10.6, 14.7, 18.7, 22.6];
  kg.heavy = [0, 4, 6, 10]; V.GRAND.push(kg);
  L.add('greene72', { local: true, x: 760, z: 3977, near: 90, cut: V.cut(760, 3977),
    shell: function (k) { V.body(k, KG, 23.7, { fronts: [V.facing(KG, 735, 3976)], par: 0.2, top: [[755.9, 3975.4, 10, 3.4, 3.7, -0.07]] }); V.iron(k, kg, false); portico(k, 9.2, 13.45, kgY, 0.95, 'icreamP', false); V.slab(k, 8.8, 13.85, 22.3, 23.7, 1.7, 'icreamP', { under: true }); broken(k, 11.33, 23.7, 5.4, 2.0, 1.6, 'icreamP', true); V.solid(k, 8.8, 9.6, 0, 1.3, 0, 6); V.solid(k, 13.1, 13.9, 0, 1.3, 0, 6); },
    detail: [function (k) { V.iron(k, kg, true); }, function (k) { V.front(k, kg.a, kg.b); portico(k, 9.2, 13.45, kgY, 0.95, 'icreamP', true, true); broken(k, 11.33, 6.25, 4.6, 1.3, 1.45, 'icreamP', true); k.lathe(11.33, 1.0, [[0.2, 24.0], [0.5, 24.5], [0.25, 25.1]], 8, 'icreamP');
      [6.3, 16.3].forEach(function (x) { V.slab(k, x - 1.2, x + 1.2, 10.25, 10.4, 1.0, 'icreamP', { under: true }); V.disc(k, x, 9.9, 0.24, 0.3, 'icreamP', 10); }); V.stoop(k, 11.33, 4.4, 0.75, { s: 'vIron', rail: false, land: 1.3 }); }]
  });

  // ------------------------------------------------------------------ the Queen of Greene Street, 28-30 (1872): a great mansard full of dormers
  S('iblueR', { kind: 0, tex: 'tar', wall: '#474d55', jw: 0.42, jh: 0.26, rough: 0.7 });
  var QN = [728.3, 4249.8, 757.3, 4251.8, 756.3, 4266.7, 727.3, 4264.8], qn = { a: [728.3, 4249.8], b: [727.3, 4264.8], H: 26, h: 1.5, st: 5, g: 6.05, ys: [6.05, 11.15, 15.5, 19.7], n: 6, t: 'c', c: 'blue', e: 0.55, k: 2, cor: true, q: true }, qnY = [0.1, 6.05, 11.15, 15.5, 19.7, 24.8]; V.GRAND.push(qn);
  // a dormer: w wide, its sill at y, h to the eaves, front at z (back is the slope)
  V.dormer = function (k, x, y, w, h, z, s, o) {
    o = o || {}; var d = o.d || 1.6, n = o.n || 1, P = { plain: true }; k.quad([x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z], [x - w / 2, y + h, z], s, P); [-1, 1].forEach(function (q) { var a = [x + q * w / 2, y, z], b = [x + q * w / 2, y, z - d], c = [x + q * w / 2, y + h, z - d], e = [x + q * w / 2, y + h, z]; if (q > 0) k.quad(a, b, c, e, s, P); else k.quad(b, a, e, c, s, P); });
    for (var i = 0; i < n; i++) { var ww = (w - 0.5) / n, X = x - w / 2 + 0.25 + (i + 0.5) * ww; k.quad([X - ww * 0.42, y + 0.25, z + 0.03], [X + ww * 0.42, y + 0.25, z + 0.03], [X + ww * 0.42, y + h - 0.3, z + 0.03], [X - ww * 0.42, y + h - 0.3, z + 0.03], o.pane || 'vSash', { u: 0 }); }
    var r = o.ped == null ? w * 0.28 : o.ped, e = 0.22; if (r) { k.poly([[x - w / 2 - e, y + h, z + 0.12], [x + w / 2 + e, y + h, z + 0.12], [x, y + h + r, z + 0.12]], s, { n: [0, 0, 1] }); [-1, 1].forEach(function (q) { var a = [x + q * (w / 2 + e), y + h, z + 0.14], b = [x, y + h + r, z + 0.14], c = [x, y + h + r, z - d - 0.6], f = [x + q * (w / 2 + e), y + h, z - d]; if (q < 0) k.quad(a, b, c, f, s, P); else k.quad(b, a, f, c, s, P); }); } else k.quad([x - w / 2 - e, y + h, z + 0.15], [x + w / 2 + e, y + h, z + 0.15], [x + w / 2 + e, y + h + 0.1, z - d], [x - w / 2 - e, y + h + 0.1, z - d], s, P); return k;
  };
  L.add('greene28', { local: true, x: 742, z: 4258, near: 150, cut: V.cut(742, 4258),
    shell: function (k) {
      V.body(k, QN, 26, { fronts: [V.facing(QN, 715, 4257)], par: 0 }); var l = V.iron(k, qn, false), P = { plain: true }, p = [[0.1, 26], [-0.75, 28.4], [-1.25, 30.6], [-1.3, 31.2]], i;
      for (i = 0; i < 3; i++) k.quad([0, p[i][1], p[i][0]], [l, p[i][1], p[i][0]], [l, p[i + 1][1], p[i + 1][0]], [0, p[i + 1][1], p[i + 1][0]], 'iblueR', P); V.run(k, 0, l, 30.9, [[-1.3, 0], [-0.95, 0.15], [-0.95, 0.4], [-1.6, 0.4]], 'iblueP'); [0, l].forEach(function (x, j) { k.poly([[x, 26, 0.1], [x, 28.4, -0.75], [x, 31.2, -1.3], [x, 31.2, -25], [x, 26, -25]], 'vParty', { n: [j ? 1 : -1, 0, 0] }); }); k.quad([0, 31.2, -1.3], [l, 31.2, -1.3], [l, 31.2, -26], [0, 31.2, -26], 'vTar', P); k.quad([l, 26, -26], [0, 26, -26], [0, 31.2, -26], [l, 31.2, -26], 'vRear'); k.box(l / 2, -13, 10, 7, 31.2, 33.5, 'vParty', { plain: true, top: 'vTar' });
      portico(k, l / 2 - 2.35, l / 2 + 2.35, qnY, 0.9, 'iblueP', false); V.slab(k, l / 2 - 2.8, l / 2 + 2.8, 24.6, 26, 1.5, 'iblueP', { under: true }); broken(k, l / 2, 26, 5.8, 1.5, 1.45, 'iblueP', false);
      V.dormer(k, l / 2, 26.2, 4.2, 3.6, 0.55, 'iblueP', { n: 2, d: 2.1, ped: 0 }); broken(k, l / 2, 29.9, 4.7, 1.9, 0.75, 'iblueP', true); [2.6, l - 2.6].forEach(function (x) { V.dormer(k, x, 26.4, 2.3, 3.0, 0.2, 'iblueP', { d: 1.7, ped: 1.0 }); k.lathe(x, 0, [[0.14, 30.3], [0.2, 30.7], [0.05, 31], [0.08, 31.4], [0, 32]], 6, 'iblueP'); });
      V.solid(k, l / 2 - 2.8, l / 2 - 1.9, 0, 1.3, 0, 5.8); V.solid(k, l / 2 + 1.9, l / 2 + 2.8, 0, 1.3, 0, 5.8);
    },
    detail: [function (k) { V.iron(k, qn, true); }, function (k) { var l = V.front(k, qn.a, qn.b); portico(k, l / 2 - 2.35, l / 2 + 2.35, qnY, 0.9, 'iblueP', true, true); [-2.0, 0, 2.0].forEach(function (x) { V.half(k, l / 2 + x, 0.14, 26.4, 29.8, 'iblueP', { z: 0.6, cor: true, n: 4 }); }); for (var i = 0; i < 28; i++) k.tube([[0.3 + i * (l - 0.6) / 27, 31.3, -1.2], [0.3 + i * (l - 0.6) / 27, 31.9, -1.2]], 0.02, 3, 'vIron'); k.tube([[0.2, 31.75, -1.2], [l - 0.2, 31.75, -1.2]], 0.025, 3, 'vIron'); V.stoop(k, l / 2, 4.6, 0.9, { s: 'vIron', rail: false, land: 1.2 }); }]
  });

  // ------------------------------------------------------------------ the Little Singer Building (1904): green iron lace over red terracotta and glass
  S('sgG', { kind: 0, tex: 'stucco', wall: '#5d6f65', rough: 0.55, grit: 0.35 }); S('sgT', { kind: 0, tex: 'brick', wall: '#87675a', rough: 0.85 });
  S('sg', { kind: 1, bay: 2.1, fh: 3.8, w: 1.88, h: 2.75, sill: 0.85, n: 2, mw: 0.12, dep: 0.35, px: 1, py: 2, fr: 0.05, span: 0, tex: 'stucco', wall: '#5f7068', mu: '#33463e', bl: 0.25, lit: 1, e: 0.1, grit: 0.3 }); S('sgE', { kind: 1, bay: 2, fh: 3.8, w: 1.15, h: 2.3, sill: 0.95, py: 2, dep: 0.3, tex: 'brick', wall: '#87675a', mu: '#33463e', e: 0.2 }); S('sgShop', { fh: 4.2, h: 3.6, sill: 0.3, py: 1, lit: 3, bl: 0 }, 'sg');
  var SG = [854.4, 3796.7, 865.1, 3797.5, 864.5, 3804.9, 895, 3807.2, 896.1, 3792.1, 866, 3789.8, 867.1, 3774.5, 856.2, 3773.7], sgF = [[[895, 3807.2], [896.1, 3792.1], 5], [[867.1, 3774.5], [856.2, 3773.7], 3]];
  function singer(k, f, near) {
    var l = V.front(k, f[0], f[1]), n = f[2], w = 2.15, x0 = (l - n * w) / 2, x1 = l - x0, g = 8.4, H = 48.3, a = 43.9, i, j, x, y, fh = (a - g) / 9;
    if (!near) {
      k.wall(x1, 0, x0, 0, 0, g, 'sgShop', { n: n, fl: 2 }); k.wall(x1, 0, x0, 0, g, a, 'sg', { n: n, fl: 9 }); k.wall(x0, 0.0, 0, 0.0, g, a, 'sgE', { n: 1, fl: 9 }); k.wall(l, 0, x1, 0, g, a, 'sgE', { n: 1, fl: 9 }); k.wall(x0, 0, 0, 0, 0, g, 'sgT'); k.wall(l, 0, x1, 0, 0, g, 'sgT'); k.wall(l, 0, 0, 0, a, H, 'sg', { n: n + 2, fl: 1, t: 0.7 });
      V.run(k, 0, l, a - 0.35, [[0, 0], [0.3, 0.15], [1.5, 0.55], [1.7, 0.8], [1.7, 1], [0, 1]], 'sgG'); V.run(k, 0, l, H - 0.7, V.crown(0.9, 0.7), 'sgG'); V.run(k, 0, l, g - 0.5, V.belt(0.6, 0.7), 'sgG'); return;
    }
    for (j = 0; j < 2; j++) { x = j ? x1 : x0; V.slab(k, x - 0.24, x + 0.24, 0, a - 1, 0.32, 'sgG'); x = j ? l - 0.16 : 0.16; V.slab(k, x - 0.16, x + 0.16, 0, a - 0.3, 0.2, 'sgG'); }
    // floor by floor a balcony of iron curls, thin posts between the windows
    for (i = 0; i < 9; i++) { y = g + i * fh + 0.1; V.slab(k, x0 + 0.24, x1 - 0.24, y - 0.28, y, 0.55, 'sgG', { under: true, noEnds: true }); k.quad([x0 + 0.24, y + 0.72, 0.52], [x1 - 0.24, y + 0.72, 0.52], [x1 - 0.24, y + 0.8, 0.52], [x0 + 0.24, y + 0.8, 0.52], 'sgG'); for (j = 0; j < n * 2; j++) { x = x0 + 0.24 + (j + 0.5) * (x1 - x0 - 0.48) / n / 2; var u = 0.4; [[-1, -1], [1, -1]].forEach(function (q) { V.stroke(k, x + q[0] * u, y, x, y + 0.42, 0.05, 0.53, 'sgG'); V.stroke(k, x, y + 0.42, x + q[0] * u, y + 0.74, 0.05, 0.53, 'sgG'); }); }
      [0, 1].forEach(function (e) { var X = e ? (l + x1) / 2 : x0 / 2; V.slab(k, X - 0.75, X + 0.75, y + 0.72, y + 0.8, 0.35, 'sgG', { under: true }); V.slab(k, X - 0.75, X + 0.75, y + 0.02, y + 0.1, 0.35, 'sgG', { under: true }); for (j = 0; j < 6; j++) V.stroke(k, X - 0.6 + j * 0.24, y + 0.06, X - 0.6 + j * 0.24, y + 0.76, 0.035, 0.34, 'sgG'); }); }
    // the great arches: over the shops, and under the big cornice
    [[g - 0.5, 2.6, 3], [a - 0.5, 5.4, 5]].forEach(function (A) { var W = x1 - x0 - 0.5, X = l / 2, R = A[1], c, b, N = 12; [1, 0.84].forEach(function (f, m) { for (c = 0; c < N; c++) { b = PI * c / N; var e = PI * (c + 1) / N; V.stroke(k, X - Math.cos(b) * W / 2 * f, A[0] - R + Math.sin(b) * R * f, X - Math.cos(e) * W / 2 * f, A[0] - R + Math.sin(e) * R * f, m ? 0.08 : 0.24, m ? 0.34 : 0.42, 'sgG'); } });
      for (c = 0; c <= N; c++) { b = PI * c / N; V.stroke(k, X - Math.cos(b) * W * 0.42, A[0] - R + Math.sin(b) * R * 0.84, X - Math.cos(b) * W / 2, A[0] - R + Math.sin(b) * R, 0.06, 0.36, 'sgG'); } [-1, 1].forEach(function (q) { for (c = 0; c < 4; c++) V.ring(k, X + q * W * (0.47 - c * 0.075), A[0] - 0.42 - c * 0.06, 0.62 - c * 0.1, 0.06, 0.4, 'sgG', { n: 5, inner: false }); }); });
    for (j = 0; j <= 7; j++) { x = 0.3 + j * (l - 0.6) / 7; k.tube([[x, a - 2.3, 0.1], [x, a - 1.5, 0.75], [x, a - 0.2, 1.5]], [0.07, 0.08, 0.1], 4, 'sgG'); k.tube([[x, a - 1.4, 0.15], [x, a - 0.7, 0.35], [x, a - 0.35, 0.8]], 0.05, 4, 'sgG'); }
    for (i = 1; i < n; i++) { x = x0 + i * w; k.tube([[x, 0, 0.12], [x, a - 1.5, 0.12]], 0.075, 5, 'sgG'); }
  }
  L.add('singer561', { local: true, x: 880, z: 3799, near: 170, cut: V.cut(880, 3799),
    shell: function (k) { var P = L.wound(SG); V.body(k, P, 48.3, { fronts: [V.facing(P, 905, 3800), V.facing(P, 862, 3765)], s: 'vBrickT', par: 0.5, top: [[883, 3804.6, 12, 2.6, 2.6, -0.07], [872.5, 3794.4, 10, 3, 2.6, -0.07]] }); sgF.forEach(function (f) { singer(k, f, false); }); },
    detail: sgF.map(function (f) { return function (k) { singer(k, f, true); }; })
  });

  // ------------------------------------------------------------------ 101 Spring Street (1871): the thinnest iron and the most glass
  V.paint('islate', '#6b7072', '#24282a');
  var SP = [[828.2, 3893.4], [826.8, 3916.8], [834.6, 3917.6], [836.4, 3894]], sp = [{ a: SP[0], b: SP[1], n: 10 }, { a: SP[1], b: SP[2], n: 3 }]; sp.forEach(function (o) { o.H = 24.4; o.st = 5; o.g = 5.1; o.t = 'c'; o.c = 'slate'; o.k = o.n > 3 ? 5 : 0; });
    L.add('spring101', { local: true, x: 831.4, z: 3905.6, near: 90, cut: V.cut(831.4, 3905.6),
    shell: function (k) { var P = L.wound([].concat.apply([], SP)); V.body(k, P, 24.4, { fronts: [V.facing(P, 815, 3905), V.facing(P, 830, 3930)], par: 0.2 }); sp.forEach(function (o) { V.iron(k, o, false); }); }, detail: sp.map(function (o) { return function (k) { V.iron(k, o, true); }; }) });
})();
