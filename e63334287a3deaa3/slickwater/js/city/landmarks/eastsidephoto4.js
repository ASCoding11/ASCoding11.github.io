/*
 * More East Side buildings after open photographs (credits/eastside.md): 50 Lexington with its white balconies and glass corner, 240 East 38th between its blank cream walls, the dark brown towers at 34th Street,
 * the painter's house at 37th and Lexington, the carved doorway of 331 Lexington, the slate roof of 136 East 38th, 747 and 750 Third Avenue. Uses the pieces of eastsidephoto2.js; must load after eastsidephoto3.js and mideast-towers.js.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, E = L.E, V = RP.Villages, O = RP.East, M = O.more, Q = O.photo, at = Q.at, rect = Q.rect, hole = Q.hole, tex = Q.tex, U = { under: true }, P0 = { plain: true };
  function wrap(id, shell, detail) { var b = L.by[id]; if (!b) return; var s = b.shell, d = b.detail; b.shell = function (k) { s.apply(this, arguments); k.at(); shell(k); k.at(); }; if (detail) b.detail = function (k) { if (d) d.apply(this, arguments); k.at(); detail(k); k.at(); }; }

  // ------------------------------------------------------------------ 50 Lexington Avenue (1987), corner of 24th: orange-brown brick, a glazed corner from bottom to top, stacks of balconies with slanting ends and white railings
  S('egBars', { kind: 1, bay: 0.17, fh: 0.95, w: 0.11, h: 0.78, sill: 0.06, n: 1, dep: 0.01, px: 1, py: 1, fr: 0, tex: 'stucco', wall: '#d2d0c8', mu: '#d2d0c8', gl: '#54483c', bl: 0, e: 0, lit: 0, f0: 0.02, rough: 0.6 });
  S('egSun', { kind: 1, bay: 1.05, fh: 2.8, w: 0.94, h: 2.05, sill: 0.42, n: 1, dep: 0.03, px: 1, py: 2, fr: 0.05, tex: 'stucco', wall: '#a99f90', mu: '#d5d6d2', gl: '#b4bfc2', bl: 0.5, e: 0, lit: 1, f0: 0.14, rough: 0.5 }); tex('egDeck', 'concrete', '#8d8272'); tex('egCap', 'concrete', '#b3a994');
  function lex50(k, d, q) {
    var top = q.top, f = q.f, y, g = q.gh;
    k.prism(L.wound([1033.2, 1645.2, 1033.2, 1646.3, 1035.3, 1646.3, 1038.1, 1643.6, 1038.1, 1641.2, 1036.5, 1641.2, 1034, 1645]), g, top + 0.2, 'egSun', { fl: Math.round((top - g) / f), top: 'egCap' }); k.at();
    [['s', 1028, 1645.1, 5.4], ['s', 1019.2, 1644, 4.8], ['e', 1036.9, 1635.8, 5.4], ['e', 1037, 1625.4, 5.2], ['e', 1036.6, 1618, 4.4], ['w', 1020, 1621.5, 4.8], ['w', 1015.4, 1637, 5]].forEach(function (b) {
      at(k, b[0], b[1], b[2]); var w = b[3] / 2, e = w - 1.15, z = 1.55;
      for (y = g + f; y < top - 1; y += f) {
        k.quad([-e, y - 0.18, z], [e, y - 0.18, z], [e, y + 0.06, z], [-e, y + 0.06, z], 'egDeck', P0); k.poly([[-w, y - 0.18, 0], [w, y - 0.18, 0], [e, y - 0.18, z], [-e, y - 0.18, z]], 'egDeck', { n: [0, -1, 0] }); k.poly([[-w, y + 0.06, 0], [-e, y + 0.06, z], [e, y + 0.06, z], [w, y + 0.06, 0]], 'egDeck', { n: [0, 1, 0] });
        k.quad([-e, y + 0.06, z], [e, y + 0.06, z], [e, y + 1.06, z], [-e, y + 1.06, z], 'egBars'); k.quad([-w, y - 0.18, 0], [-e, y - 0.18, z], [-e, y + 1.06, z], [-w, y + 1.06, 0], 'egBars'); k.quad([e, y - 0.18, z], [w, y - 0.18, 0], [w, y + 1.06, 0], [e, y + 1.06, z], 'egBars');
      }
      V.slab(k, -w, w, top - 0.2, top + 1.1, 1.5, 'egCap', U); k.at();
    });
  }
  M.ewLexington50 = Object.assign({}, M.ewLexington50, { shell: lex50 });

  // ------------------------------------------------------------------ 240 East 38th Street: dark glass that comes to a blunt point toward either street, between blank walls of cream panels
  S('egInk', { kind: 1, bay: 1.55, fh: 3.75, w: 1.49, h: 3.66, sill: 0.04, n: 1, dep: 0.02, px: 1, py: 2, fr: 0.03, tex: 'stucco', wall: '#23292d', mu: '#30383d', gl: '#6f8290', bl: 0.22, e: 0, lit: 0.8, metal: 0.4, f0: 0.2, rough: 0.25, grit: 0.1 }); tex('egBuffP', 'stone', '#b0a28a', { jw: 3.1, jh: 1.85, rough: 0.8 });
  M.es38e240 = { door: 1, body: function (k, d, q) {
    var H = 114.2, G = [[1374.7, 612, 1358.8, 618.9], [1358.8, 618.9, 1349.3, 615.9], [1349.3, 615.9, 1344.3, 612]], P = L.wound([1328.8, 585.3, 1328.8, 604.7, 1336, 604.7, 1336, 612, 1344.3, 612, 1349.3, 615.9, 1358.8, 618.9, 1374.7, 612, 1381.9, 611, 1381.9, 581.2, 1373.6, 580.2, 1359.4, 575.4, 1344, 580.2, 1336, 581.2, 1336, 585.3]);
    O.eachWall(P, function (x0, z0, x1, z1) { var glass = Math.abs(x1 - x0) > 3 && Math.abs(z1 - z0) > 2 && Math.abs(x1 - x0) < 17; k.wall(x0, z0, x1, z1, 0, H, glass ? 'egInk' : 'egBuffP', glass ? { fl: 30 } : P0); }); k.cap(P, H, 'gravel'); k.parapet(P, H, 1, 'egBuffP');
    k.prism(L.wound([1353.8, 583.6, 1353.8, 609.7, 1367.1, 609.7, 1367.1, 583.6]), H, 117.9, 'egPlazaG', { top: 'gravel' }); k.at(); E.solid(k, d.t, 185);
    at(k, 's', 1366.2, 615.8); k.at();
  } }; tex('egPlazaG', 'stucco', '#7f8582', { rough: 0.7 });

  // ------------------------------------------------------------------ 300 East 34th Street: a pale line at every floor of the dark brick; 385 Third Avenue: the blank south wall with its seams
  M.esSecond604 = { shell: function (k, d, q) { var P = L.grow(L.wound(d.t[2][2]), 0.07), y; for (y = q.gh + q.f; y < q.top - 1; y += q.f) k.prism(P, y - 0.02, y + 0.3, 'egLine', { top: false }); } };
  M.esThird385 = { shell: function (k) { at(k, 's', 1230, 1393.2); [15.5, 23.8, 32.1, 40.4, 48.7].forEach(function (y) { V.slab(k, -9.2, y > 40 ? 9 : 9, y, y + 0.14, 0.04, 'egLine', { noEnds: true, top: false }); }); [-3, 3].forEach(function (x) { V.slab(k, x - 0.07, x + 0.07, 12.5, 55, 0.04, 'egLine', { top: false }); }); } };

  // ------------------------------------------------------------------ 130 East 37th Street, corner of Lexington: a brownstone made over for a painter: rough pinkish stucco, quoins, a studio window to the north under a slope of glass, two dark metal bays, windows where each room wanted one
  tex('egFlesh', 'stucco', '#a08b80', { grit: 1 }); tex('egFleshT', 'stone', '#86706a'); tex('egIronG', 'stucco', '#3b3c3a', { rough: 0.55 }); S('egSkylt', { kind: 1, bay: 0.62, fh: 3, w: 0.56, h: 2.9, sill: 0.05, n: 1, dep: 0.02, px: 1, py: 2, fr: 0.03, tex: 'stucco', wall: '#4c5a5c', mu: '#4c5a5c', gl: '#8fb6c4', bl: 0, e: 0, lit: 1.2, f0: 0.15 });
  function quoins(k, x, y0, y1, dir) { for (var y = y0, i = 0; y < y1 - 0.3; y += 0.5, i++) { var w = i % 2 ? 0.5 : 0.32; V.slab(k, dir > 0 ? x : x - w, dir > 0 ? x + w : x, y, y + 0.44, 0.07, 'egFleshT', U); } }
  function bay(k, near, x, w, y0, y1, dep) {
    if (!near) { V.slab(k, x - w / 2, x + w / 2, y0, y1, dep, 'egIronG', U); k.quad([x - w / 2 - 0.15, y1, dep + 0.15], [x + w / 2 + 0.15, y1, dep + 0.15], [x + w / 2, y1 + 0.75, 0], [x - w / 2, y1 + 0.75, 0], 'egIronG', P0); rect(k, x - w / 2 + 0.15, x + w / 2 - 0.15, y0 + 0.75, y1 - 0.35, dep + 0.02, 'vSash', true); return; }
    var n = Math.round(w / 0.5), i; for (i = 0; i <= n; i++) V.slab(k, x - w / 2 + 0.12 + i * (w - 0.24) / n - 0.035, x - w / 2 + 0.12 + i * (w - 0.24) / n + 0.035, y0 + 0.7, y1 - 0.3, dep + 0.07, 'egIronG'); V.slab(k, x - w / 2 - 0.1, x + w / 2 + 0.1, y1 - 0.12, y1 + 0.03, dep + 0.2, 'egIronG', U); V.slab(k, x - w / 2 - 0.08, x + w / 2 + 0.08, y0 + 0.6, y0 + 0.72, dep + 0.12, 'egIronG', U); V.slab(k, x - w / 2 + 0.15, x + w / 2 - 0.15, y1 - 1.25, y1 - 1.17, dep + 0.06, 'egIronG');
  }
  function painter(k, near) {
    var x0 = 1033.6, x1 = 1039, z0 = 645, z1 = 660.1, B = 16.6, T = 18.9;
    if (!near) {
      k.box((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, 0, B, 'egFlesh', P0); k.at(); k.box((x0 + x1) / 2, (z0 + 2.6 + z0 + 9) / 2, x1 - x0, 6.4, B, T, 'egFlesh', { plain: true, top: 'gravel' }); k.at(); k.cap(L.wound([x0, z0 + 9, x1, z0 + 9, x1, z1, x0, z1]), B, 'gravel');
      k.quad([x1, B, z0], [x0, B, z0], [x0, T, z0 + 2.6], [x1, T, z0 + 2.6], 'egSkylt'); k.poly([[x1, B, z0], [x1, T, z0 + 2.6], [x1, B, z0 + 2.6]], 'egFlesh', { n: [1, 0, 0] }); k.poly([[x0, B, z0], [x0, B, z0 + 2.6], [x0, T, z0 + 2.6]], 'egFlesh', { n: [-1, 0, 0] }); k.box(x1 - 0.7, z0 + 4, 1.2, 1.6, T, T + 1.6, 'egFlesh', { plain: true, top: 'egFleshT' }); V.solid(k, x0, x1, z0, z1, 0, B);
    }
    at(k, 'n', 1036.3, z0); bay(k, near, 0, 4, 1.3, 5.6, 0.9); [7.1, 10.2].forEach(function (y) { [-1.7, 0, 1.7].forEach(function (x) { hole(k, near, x, y, 0.95, 1.95, { t: 'egFleshT' }); }); }); hole(k, near, 0, 13, 3.3, 2, { t: 'egFleshT', bars: near ? [7, 4] : 0 }); if (!near) V.slab(k, -2.7, 2.7, B - 0.15, B + 0.1, 0.25, 'egFleshT', U); else { [-1.9, -0.95, 0, 0.95, 1.9].forEach(function (x) { rect(k, x - 0.36, x + 0.36, 15.75, 16.3, 0.05, 'esDark'); }); quoins(k, -2.7, 0.2, 16.4, 1); quoins(k, 2.7, 0.2, 16.4, -1); V.fence(k, -2.7, 1.5, 2.7, 1.5, 0.12, 1.1, { gap: 0.16 }); }
    at(k, 'e', x1, 652.55); bay(k, near, -5.6, 2.1, 3.1, 6.5, 0.8); hole(k, near, -5.6, 0.2, 1.1, 2.3, { d: 'esDark', t: 'egFleshT' });
    [[6.1, 3.2, 1, 2.2], [6.1, 7, 1, 2.2], [6.1, 10.1, 1, 1.9], [6.1, 13.2, 1, 1.9], [3.6, 5.2, 0.5, 1.5], [3.6, 8.7, 0.5, 1.5], [3.5, 14.1, 0.9, 1.2], [1.5, 1.2, 0.7, 1.4], [1.5, 6.2, 0.6, 2.4], [1.5, 13.6, 0.8, 1.9], [0, 2.4, 0.6, 2], [-0.6, 4.7, 0.6, 2.4], [-0.6, 8.2, 0.6, 2.4], [-0.6, 11.6, 0.9, 2], [-2.2, 1, 0.6, 1.5], [-2.4, 4.1, 0.6, 1.8], [-2.4, 7.4, 0.6, 1.5], [-2.4, 10.4, 0.5, 1.2], [-5.8, 8.3, 0.8, 1.9], [-5.8, 11.6, 0.8, 1.7], [-5.8, 14.2, 0.8, 1.5]].forEach(function (h) { hole(k, near, h[0], h[1], h[2], h[3], { t: 'egFleshT' }); });
    if (near) { quoins(k, 7.5, 0.2, 16.4, -1); quoins(k, -7.5, 0.2, 16.4, 1); V.slab(k, -1.25, 0.05, 11.35, 11.5, 0.6, 'egIronG', U); V.rails(k, -1.25, 0.05, 0.58, 11.5, 0.85, { gap: 0.13 }); }
    k.at();
  }
  L.add('es130e37', { x: 1036.3, z: 652.4, near: 100, high: 10, local: true, cut: [[1036.3, 652.2, 1]], shell: function (k) { painter(k, false); }, detail: function (k) { painter(k, true); } });

  // ------------------------------------------------------------------ 136 East 38th Street: its slate roof goes round the corner to Lexington Avenue; six dormers in all
  L.add('es136roof', { x: 1039, z: 570, near: 90, high: 20, local: true, shell: function (k) {
    at(k, 'e', 1039.5, 570.55); k.quad([-3.75, 17.4, 0.45], [3.75, 17.4, 0.45], [3.75, 20.3, 0.02], [-3.75, 20.3, 0.02], 'vSlate', P0); V.slab(k, -3.75, 4.4, 16.6, 17.4, 0.7, 'egTrim', U); [-2.2, 1.6].forEach(function (x) { V.slab(k, x - 0.7, x + 0.7, 17.4, 19.4, 0.62, 'egTrim', U); rect(k, x - 0.42, x + 0.42, 17.75, 19.1, 0.65, 'vSash', true); }); k.at();
  }, detail: function (k) { at(k, 'e', 1039.5, 570.55); for (var x = -3.6; x < 4.2; x += 0.75) V.slab(k, x, x + 0.28, 16.1, 16.62, 0.5, 'egTrim', { under: true, top: false }); k.at(); } });

  // ------------------------------------------------------------------ 331 Lexington Avenue: between two shops a doorway far too grand for the house: grey granite columns, carved white marble, four consoles under a heavy lintel
  tex('egMarb', 'stone', '#b9b5aa', { rough: 0.7 }); tex('egMarbS', 'stone', '#99948a'); tex('egGranB', 'stucco', '#5a5f6a', { rough: 0.3, grit: 0.8 });
  wrap('enLexington331', function (k) { at(k, 'w', 1061.3, 492.1); V.slab(k, -1.75, 1.75, 0, 4.7, 0.5, 'egMarb', U); V.slab(k, -1.95, 1.95, 4.45, 4.75, 0.95, 'egMarb', U); rect(k, -0.95, 0.95, 0.35, 3.3, 0.52, 'esOak'); }, function (k) {
    at(k, 'w', 1061.3, 492.1); [-1.2, 1.2].forEach(function (x) { V.slab(k, x - 0.36, x + 0.36, 0, 0.95, 0.95, 'egMarbS'); k.column(x * 0.95, 0.72, 0.13, 0.95, 3.05, 'egGranB', { order: 1, n: 10 }); V.slab(k, x * 1.28 - 0.17, x * 1.28 + 0.17, 0.95, 3.5, 0.62, 'egMarbS'); for (var y = 1; y < 3.4; y += 0.16) V.slab(k, x * 1.28 - 0.1, x * 1.28 + 0.1, y, y + 0.08, 0.66, 'egMarb', { noEnds: true }); });
    V.slab(k, -1.7, 1.7, 3.3, 3.55, 0.7, 'egMarbS', U); for (var x = -1.6; x < 1.55; x += 0.16) V.slab(k, x, x + 0.09, 3.38, 3.48, 0.75, 'egMarb', U); [-1.5, -1.1, 1.1, 1.5].forEach(function (c) { V.slab(k, c - 0.14, c + 0.14, 3.75, 4.45, 0.9, 'egMarbS', U); V.slab(k, c - 0.11, c + 0.11, 3.6, 3.85, 0.72, 'egMarbS', U); });
    V.disc(k, 0, 4, 0.2, 0.56, 'egMarbS', 12); V.ring(k, 0, 4, 0.5, 0.06, 0.6, 'egMarbS', { n: 10, full: true }); [-1, 1].forEach(function (q) { for (var i = 0; i < 4; i++) V.stroke(k, q * (0.3 + i * 0.17), 4.05 - Math.sin(i * 0.8) * 0.14, q * (0.47 + i * 0.17), 4.05 - Math.sin((i + 1) * 0.8) * 0.14, 0.11, 0.56, 'egMarbS'); });
    [-0.48, 0.48].forEach(function (q) { rect(k, q - 0.27, q + 0.27, 0.75, 3, 0.54, 'vPane'); V.slab(k, q * 0.12 - 0.02, q * 0.12 + 0.02, 1.5, 1.8, 0.6, 'brass'); }); V.slab(k, -0.015, 0.015, 0.35, 3.3, 0.56, 'esDark'); V.text(k, '331', 0.48, 2.5, 0.16, 0.57, 'vGold', { w: 1 }); V.slab(k, -1.7, 1.7, 0, 0.18, 1.35, 'egMarbS');
  });

  // ------------------------------------------------------------------ 747 Third Avenue: a grid of grey metal and grey-green glass, dark louvres on the low floors. 750 Third Avenue: navy panels and glass behind white fins; from the setback up white piers; a granite portal two floors high
  if (L.S.mt_third747) Object.assign(L.S.mt_third747, { wall: '#5d6461', mu: '#9a9e9a', gl: '#8fa1a1', tex: 'stucco', w: 1.36, h: 2.15, sill: 0.95, metal: 0.35, jw: 0, jh: 0 });
  S('egFins', { kind: 1, bay: 1.45, fh: 3.7, w: 1.33, h: 1.95, sill: 1.1, n: 1, dep: 0.05, px: 1, py: 1, fr: 0.03, span: 1, sp: '#272e37', tex: 'stucco', wall: '#b9bdbd', mu: '#8c9396', gl: '#8398a8', bl: 0.35, e: 0, lit: 0.9, metal: 0.3, f0: 0.16, rough: 0.4, grit: 0.2 }); S('egFinsP', { kind: 0, wall: '#272e37' }, 'egFins');
  S('egPier', { kind: 1, bay: 1.6, fh: 3.7, w: 0.98, h: 2.35, sill: 0.8, n: 1, dep: 0.3, px: 1, py: 1, fr: 0.03, span: 1, sp: '#8d9293', tex: 'stucco', wall: '#c6c7c3', mu: '#7d8485', gl: '#9fb0b8', bl: 0.3, e: 0, lit: 0.9, f0: 0.14, rough: 0.5, grit: 0.3 }); S('egPierP', { kind: 0 }, 'egPier'); tex('egGranG', 'stone', '#6f7473', { jw: 1.6, jh: 0.9, rough: 0.45 }); tex('egGranK', 'stone', '#232324', { rough: 0.25, jw: 1.6, jh: 1 });
  (function () {
    var b = L.by.third750, t = L.D.third750; if (!b || !t) return;
    b.shell = function (k) {
      t.forEach(function (q) { var up = q[0] > 62, P = L.wound(q[2]), a = q[0], h = q[1] - q[0], s = h < 3 || q[0] > 120 ? up ? 'egPierP' : 'egFinsP' : up ? 'egPier' : 'egFins'; if (a < 1) k.prism(P, 0, q[1], 'egGranK', { top: 'gravel' }); else k.prism(P, a, q[1], s, { fl: Math.max(1, Math.round(h / 3.7)), top: 'gravel' }); k.at(); if (h > 5) k.parapet(P, q[1], 0.9, up ? 'egPierP' : 'egFinsP'); }); k.at(); E.solid(k, t, 185);
      at(k, 'e', 1189.5, -126.5); [[-10, -7.4, 6.4], [7.4, 10, 6.4], [-5, -3.6, 13.2], [3.6, 5, 13.2]].forEach(function (p) { V.slab(k, p[0], p[1], 0, p[2], 0.7, 'egGranG'); }); V.slab(k, -5, 5, 12, 13.2, 0.7, 'egGranG', U); V.slab(k, -10, -5, 5.3, 6.4, 0.7, 'egGranG', U); V.slab(k, 5, 10, 5.3, 6.4, 0.7, 'egGranG', U); rect(k, -3.6, 3.6, 0.1, 12, 0.08, 'egInk', true); V.slab(k, -3.6, 3.6, 5.4, 6.3, 0.5, 'egGranG', U); [-1.6, 1.6].forEach(function (x) { k.lathe(x, 0.45, [[0.32, 0], [0.32, 12]], 10, 'egGranG'); }); k.at();
    };
  })();

  // ------------------------------------------------------------------ 42nd to 49th Street. 235 East 42nd: dark panels and glass in a fine grid of pale metal; 451 Lexington: red brick, windows and grey panels in upright strips, two floors of green glass on the corner
  function skin(n, o) { if (L.S[n]) Object.assign(L.S[n], o); }
  skin('mt_e42_235', { bay: 1.5, w: 1.4, h: 1.9, sill: 1, wall: '#33393c', mu: '#a3a9aa', gl: '#8b9ba3', n: 1, metal: 0.35, fr: 0.05 }); skin('mt_e42_235P', { wall: '#4a5154' });
  skin('mf_e42_235', { wall: '#5d6466' });
  skin('mt_lex451', { bay: 4.3, w: 2.5, h: 2.1, sill: 0.75, n: 2, mw: 0.08, py: 1, span: 1, sp: '#8f8b82', tex: 'brick', wall: '#6d4439', mu: '#4b4c4a' }); skin('mt_lex451P', { tex: 'brick', wall: '#6d4439' });
  S('egBank2', { kind: 1, bay: 1.6, fh: 4, w: 1.52, h: 3.8, sill: 0.1, n: 1, dep: 0.03, px: 1, py: 1, fr: 0.04, tex: 'stucco', wall: '#2c4a44', mu: '#33544d', gl: '#6f9a90', bl: 0, e: 0, lit: 2, f0: 0.16 });
  wrap('lex451', function (k) { at(k, 'n', 1067.2, 1.5); k.quad([-5.9, 4.7, 0.3], [6, 4.7, 0.3], [6, 8.6, 0.3], [-5.9, 8.6, 0.3], 'egBank2', { fl: 1 }); V.slab(k, -5.9, 6.3, 8.6, 9, 0.5, 'egGranG', U); at(k, 'w', 1061.2, 8.6); k.quad([-7.1, 4.7, 0.3], [6.4, 4.7, 0.3], [6.4, 8.6, 0.3], [-7.1, 8.6, 0.3], 'egBank2', { fl: 1 }); V.slab(k, -7.4, 6.4, 8.6, 9, 0.5, 'egGranG', U); });

  // ------------------------------------------------------------------ 815 Second Avenue (1963), the Episcopal Church's house: narrow windows between concrete fins that end in points above the roof, flat arches over the shops
  tex('egFin', 'concrete', '#a59b89'); skin('mt_second815', { kind: 1, bay: 2.52, w: 1.1, h: 2.15, sill: 0.85, n: 1, dep: 0.3, py: 1, span: 0, tex: 'concrete', wall: '#877e6f', mu: '#55544e', gl: '#a9b2b0', bl: 0.5, metal: 0, rough: 0.85 }); skin('mt_second815P', { tex: 'concrete', wall: '#877e6f' });
  function church(k) {
    [['e', 1405.9, 123.5, 18.9, 15, 40.4], ['s', 1393.9, 142.4, 12, 10, 40.4]].forEach(function (f) {
      at(k, f[0], f[1], f[2]); var w = f[3], n = f[4], b = 2 * w / n, i, x, a = Math.round(n / 2.5), c = 2 * w / a, j;
      for (i = 0; i <= n; i++) { x = Math.max(-w + 0.2, Math.min(w - 0.2, -w + i * b)); V.slab(k, x - 0.2, x + 0.2, 6.2, f[5], 0.55, 'egFin'); k.poly([[x - 0.2, f[5], 0.55], [x + 0.2, f[5], 0.55], [x, f[5] + 1.3, 0.2]], 'egFin', { n: [0, 0, 1] }); k.poly([[x + 0.2, f[5], 0.55], [x + 0.2, f[5], 0], [x, f[5] + 1.3, 0.2]], 'egFin', { n: [1, 0, 0] }); k.poly([[x - 0.2, f[5], 0], [x - 0.2, f[5], 0.55], [x, f[5] + 1.3, 0.2]], 'egFin', { n: [-1, 0, 0] }); }
      for (i = 0; i < a; i++) { x = -w + (i + 0.5) * c; var P = []; for (j = 0; j <= 8; j++) P.push([x + (j / 8 - 0.5) * (c - 0.7), 5.15 + 0.75 * (1 - Math.pow(j / 4 - 1, 2)), 0.62]); for (j = 0; j < 8; j++) k.quad([P[j][0], P[j][1], 0.62], [P[j + 1][0], P[j + 1][1], 0.62], [P[j + 1][0], 6.4, 0.62], [P[j][0], 6.4, 0.62], 'egFin', P0); }
      for (i = 0; i <= a; i++) { x = Math.max(-w + 0.35, Math.min(w - 0.35, -w + i * c)); V.slab(k, x - 0.35, x + 0.35, 0, 6.4, 0.62, 'egFin'); } V.slab(k, -w, w, 6.4, 6.65, 0.66, 'egFin', U);
    }); k.at();
  }
  wrap('second815', church);

  // ------------------------------------------------------------------ 459 Lexington Avenue, corner of 45th: three floors, the upper two all blue glass and shop signs round a cut corner, the lowest tan stone
  S('egBlueG', { kind: 1, bay: 1.35, fh: 3.7, w: 1.24, h: 2.25, sill: 1.15, n: 1, dep: 0.04, px: 1, py: 1, fr: 0.03, span: 1, sp: '#23364a', tex: 'stucco', wall: '#5f7f98', mu: '#5f7f98', gl: '#93a9b5', bl: 0.05, e: 0, lit: 2.2, f0: 0.15, rough: 0.4 }); tex('egTanS', 'stone', '#8b735f', { jw: 1.7, jh: 1, rough: 0.5 });
  S('egShow', { kind: 1, bay: 2.9, fh: 3.9, w: 2.8, h: 3.75, sill: 0.05, n: 1, dep: 0.05, px: 1, py: 1, fr: 0.04, tex: 'stucco', wall: '#33383b', mu: '#4a5054', bl: 0, e: 0, lit: 3, f0: 0.08 });
  var P459 = [1061.8, -28.8, 1061.9, -18.2, 1063.5, -16.2, 1081.4, -16.2, 1081.4, -25, 1083.4, -25, 1083.3, -28.9];
  L.add('es459lex', { x: 1071, z: -21, near: 100, high: 10, local: true, cut: [[1068.9, -16.9, 1]], shell: function (k) {
    var P = L.wound(P459); k.prism(P, 0, 4.7, 'egTanS', { top: false }); k.prism(P, 4.7, 12.1, 'egBlueG', { fl: 2, top: 'gravel' }); k.at(); k.parapet(P, 12.1, 0.5, 'egInkP'); k.at(); V.solid(k, 1062, 1081.4, -28.8, -16.4, 0, 12.4);
    at(k, 's', 1066.6, -17); V.slab(k, -1.9, 1.9, 12.7, 14.6, 0.1, 'esIvory', { z0: -0.12 }); [-1.4, 1.4].forEach(function (x) { V.slab(k, x - 0.05, x + 0.05, 12, 12.8, 0, 'esDark'); }); k.at();
    at(k, 's', 1072.45, -16.2); [[-8.3, -5.4], [-4.8, -1.9], [-1.3, 1.6], [6, 8.6]].forEach(function (p) { rect(k, p[0], p[1], 0.7, 3.3, 0.012, 'egShow', true); }); V.slab(k, 2.1, 5.6, 3.15, 4.6, 0.25, 'esOrange2', U); rect(k, 2.1, 5.6, 0.15, 3.1, 0.012, 'egShow', true); at(k, 'w', 1061.85, -23.5); [[-4.8, -1.9], [-1.4, 1.4], [1.9, 4.6]].forEach(function (p) { rect(k, p[0], p[1], 0.6, 3.3, 0.012, 'egShow', true); }); k.at();
  }, detail: function (k) {
    at(k, 's', 1066.6, -17); V.text(k, 'BLACK TIE', 0, 13.75, 0.5, 0.13, 'esDark', { w: 1 }); V.text(k, 'WHITE LIES', 0, 13, 0.5, 0.13, 'esRustRed', { w: 1 }); k.at(); at(k, 's', 1072.45, -16.2);
    var room = function (p, y0, name) { if (RP.Shops && RP.Shops.behind) RP.Shops.behind(k, [[p[0], p[1], 0]], y0, 3.3, name); };   // the lit rooms behind the glass come from shops.js
    [[-8.3, -5.4], [-4.8, -1.9], [-1.3, 1.6], [6, 8.6]].forEach(function (p) { room(p, 0.7, 'CAFE'); }); room([2.1, 5.6], 0.15, 'BUBBLE'); k.at(); at(k, 'w', 1061.85, -23.5); [[-4.8, -1.9], [-1.4, 1.4], [1.9, 4.6]].forEach(function (p) { room(p, 0.6, 'CAFE'); }); k.at(); at(k, 's', 1072.45, -16.2);
    ['BAGEL', 'SOUP', 'SALAD', 'SECONDS'].forEach(function (t, i) { var x = -8.6 + i * 3.35; V.slab(k, x - 0.2, x + 0.2, 1.7, 4.6, 0.22, 'egDark', U); for (var j = 0; j < t.length; j++) V.text(k, t[j], x, 4.2 - j * 0.38, 0.27, 0.24, 'vGold', { w: 1 }); }); V.text(k, 'BOBA FATE', 3.85, 3.65, 0.42, 0.28, 'vWhite', { w: 1 });
    V.slab(k, -8.8, 1.4, 8.45, 9.1, 0.14, 'esDark', U); V.text(k, 'THE SECRET IDENTITY  COMICS', -3.7, 8.6, 0.36, 0.17, 'glowwhite', { w: 1 }); V.text(k, 'TUXEDOS', 4.8, 11.6, 0.36, 0.1, 'vWhite', { w: 1 });
    [['egScarlet', -7.6], ['egBlue', -6.2], ['egYellow', -4.8], ['egTurq', -3.4], ['esRustRed', -2], ['egNavy', -0.6]].forEach(function (c) { rect(k, c[1] - 0.52, c[1] + 0.52, 6, 7.9, 0.09, c[0]); V.disc(k, c[1], 7.2, 0.3, 0.11, 'esIvory', 10); V.slab(k, c[1] - 0.3, c[1] + 0.3, 6.05, 6.8, 0.12, 'esDark'); });
    [[-8.3, -5.4], [-4.8, -1.9], [-1.3, 1.6], [2.1, 5.6], [6, 8.6]].forEach(function (p) { V.slab(k, (p[0] + p[1]) / 2 - 0.03, (p[0] + p[1]) / 2 + 0.03, 0.2, 3.3, 0.1, 'egIronG'); V.slab(k, p[0], p[1], 0.6, 0.7, 0.12, 'egIronG', U); }); k.at(1062.7, -17.2, Math.atan2(-2, 1.6)); rect(k, -0.8, 0.8, 0.12, 2.9, 0.05, 'esDark'); V.text(k, 'CAFE', 0, 3.75, 0.36, 0.07, 'egTurq', { w: 1.1 }); V.text(k, 'LEX', 0, 3.2, 0.36, 0.07, 'egTurq', { w: 1.1 }); V.slab(k, -0.03, 0.03, 0.15, 2.8, 0.09, 'egMetal'); k.at();
  } }); tex('esOrange2', 'stucco', '#c4562a', { rough: 0.5 }); tex('egInkP', 'stucco', '#2a3a48', { rough: 0.6 });

  // ------------------------------------------------------------------ the mission at 321 East 44th Street: a grey granite portal two floors high, inside it a niche that closes in steps, golden doors with studs; the Y at 224 East 47th: a limestone middle of three bays with "Railroad Branch" cut into it
  tex('egGranL', 'stone', '#8b8d8c', { jw: 2, jh: 0.95, rough: 0.55 }); tex('egGranM', 'stone', '#737675', { jw: 1.4, jh: 0.7, rough: 0.55 }); tex('egGoldD', 'stucco', '#a8803c', { metal: 0.6, rough: 0.35 });
  function kuwait(k, near) {
    at(k, 's', 1527.9, 63.1); var i;
    if (!near) { V.slab(k, -7.4, 7.4, 0, 9.2, 0.15, 'egGranL', U); [-1, 1].forEach(function (s) { V.slab(k, s * 3.3 - 0.75, s * 3.3 + 0.75, 0, 9.2, 0.75, 'egGranL'); }); V.slab(k, -4.05, 4.05, 8.2, 9.4, 0.8, 'egGranL', U); V.slab(k, -7.4, 7.4, 9.2, 9.6, 0.3, 'egGranM', U); for (i = 0; i < 5; i++) [-1, 1].forEach(function (s) { var a = 0.35 + i * 0.45, y = 7.6 - i * 0.55; V.slab(k, s > 0 ? a : -2.55, s > 0 ? 2.55 : -a, y, y + 0.56, 0.5, 'egGranM', U); }); rect(k, -1.35, 1.35, 0.1, 3.2, 0.2, 'egGoldD'); }
    else {
      V.slab(k, -0.02, 0.02, 0.1, 3.2, 0.24, 'esDark'); for (i = 0; i < 24; i++) { var x = -1.05 + (i % 4) * 0.7, y = 0.4 + Math.floor(i / 4) * 0.48; V.slab(k, x - 0.14, x + 0.14, y, y + 0.28, 0.26, 'egGoldD'); V.disc(k, x, y + 0.14, 0.05, 0.28, 'esDark', 6); } for (i = 0; i < 7; i++) V.slab(k, -1.55 + i * 0.443, -1.55 + i * 0.443 + 0.43, 3.45, 3.95, 0.24, i % 2 ? 'egGranM' : 'egGranL'); V.disc(k, 0, 5.4, 0.48, 0.22, 'egGoldD', 20); V.disc(k, 0, 5.4, 0.36, 0.24, 'esIvory', 20);
      [-2.62, 2.62].forEach(function (s) { k.tube([[s, 0.3, 0.6], [s, 8.1, 0.6]], 0.08, 6, 'chrome'); V.lantern(k, s * 0.75, 2.9, 0.35, 0.4); }); [-5.6, 5.6].forEach(function (s) { V.slab(k, s - 1.1, s + 1.1, 3, 6.5, 0.18, 'esDark'); for (i = 0; i < 6; i++) { V.stroke(k, s - 1.1, 3 + i * 0.6, s + 1.1, 3.5 + i * 0.6, 0.04, 0.21, 'egMetal'); V.stroke(k, s + 1.1, 3 + i * 0.6, s - 1.1, 3.5 + i * 0.6, 0.04, 0.21, 'egMetal'); } }); V.slab(k, -4.1, -2.5, 0, 0.9, 0.85, 'egGranG'); V.slab(k, 2.5, 4.1, 0, 0.9, 0.85, 'egGranG');
    } k.at();
  }
  M.et44e319 = { door: 1, shell: function (k) { kuwait(k, false); }, detail: function (k) { kuwait(k, true); } };
  function railroad(k, near) {
    at(k, 'n', 1326.4, -157); var X = [-3.7, 0, 3.7];
    if (!near) { V.slab(k, -6, 6, 0, 9.6, 0.3, 'esStone', U); V.slab(k, -6, 6, 0, 1, 0.38, 'egGranG'); V.slab(k, -6, 6, 8.1, 9.3, 0.42, 'esStone', U); V.slab(k, -6.1, 6.1, 9.3, 9.6, 0.6, 'esStone', U); V.slab(k, -1.7, 1.7, 5, 5.3, 0.6, 'esStone', U); rect(k, -1.15, 1.15, 0.1, 3.4, 0.33, 'esDark'); }
    X.forEach(function (x) { hole(k, near, x, 5.6, 1.5, 2.2, { z: 0.3, t: 'esStone', bars: near ? [3, 2] : 0 }); if (x) hole(k, near, x, 1.3, 1.4, 2.4, { z: 0.3, t: 'esStone' }); });
    if (near) { V.text(k, 'RAILROAD BRANCH', 0, 8.5, 0.5, 0.45, 'egMarbS', { w: 1, sp: 2.6 }); V.text(k, 'VANDERBILT BRANCH', 0, 4.35, 0.5, 0.33, 'esBronze', { w: 1 }); [-5.4, -1.9, 1.9, 5.4].forEach(function (x) { V.slab(k, x - 0.32, x + 0.32, 5, 7.6, 0.4, 'esStone', { noEnds: false }); V.slab(k, x - 0.45, x + 0.45, 7.5, 8.1, 0.52, 'esStone', U); V.disc(k, x, 7.75, 0.2, 0.55, 'egMarbS', 10); }); canopy(k, 1.6, 2.6, 2.7, 'esRedDoor', 'Y'); [-2.2, 2.2].forEach(function (x) { V.lantern(k, x, 2.6, 0.45, 0.6); }); } k.at();
  }
  function canopy(k, w, d, y, s, name) { var i, a, b, P = []; for (i = 0; i < 8; i++) { a = Math.PI * i / 8; b = Math.PI * (i + 1) / 8; k.quad([Math.cos(a) * w, y + Math.sin(a) * 1.1, d], [Math.cos(a) * w, y + Math.sin(a) * 1.1, 0.3], [Math.cos(b) * w, y + Math.sin(b) * 1.1, 0.3], [Math.cos(b) * w, y + Math.sin(b) * 1.1, d], s); } for (i = 0; i <= 8; i++) P.push([Math.cos(Math.PI * i / 8) * w, y + Math.sin(Math.PI * i / 8) * 1.1, d]); k.poly(P, s, { n: [0, 0, 1] }); V.text(k, name, 0, y + 0.25, 0.55, d + 0.03, 'vWhite', { w: 1.4 }); [-1, 1].forEach(function (q) { k.tube([[q * (w - 0.05), 0.1, d - 0.1], [q * (w - 0.05), y, d - 0.1]], 0.04, 5, 'brass'); }); }
  M.et47e230 = { door: 1, shell: function (k) { railroad(k, false); }, detail: function (k) { railroad(k, true); } };
})();
