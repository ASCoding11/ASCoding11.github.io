/*
 * Tenth Avenue at West 18th Street, as seen from the High Line: the black and white tower with its slanting seam (459 West 18th, 2008), the folded curtain of blue glass beside it (447 West 18th), the pale yellow
 * corner house on a dark red ground floor (130 Tenth Avenue) and the little brick house with a gable and an arched window next to it.
 * Outlines and heights: the City's model. Where the seams, folds and windows run: photographs (credits/lowereast.md), to about half a metre. The names on the shop are ours.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, V = RP.Villages, E = RP.LowerEast, P0 = { plain: true }, U = { under: true };
  ['459 West 18', '447 West 18', '130 10 Av'].forEach(function (a) { E.OUT[a] = 1; });
  function flat(k, a, b, y0, y1, z, s) { if (b - a > 0.02 && y1 - y0 > 0.02) k.quad([a, y0, z], [b, y0, z], [b, y1, z], [a, y1, z], s, P0); }
  function poly(k, P, z, s) { k.poly(P.map(function (p) { return [p[0], p[1], z]; }), s, { n: [0, 0, 1] }); }
  function win(k, a, b, y0, y1, z, s) { if (b - a > 0.15) k.wall(b, z, a, z, y0, y1, s, { n: 1, fl: 1, e: 0 }); }
  function low() { return !!RP.R && RP.R.qname === 'low'; }

  // ---- 459 West 18th Street
  S('lxK', { kind: 2, bay: 0, fh: 0.42, h: 0.02, mw: 0, tex: 'stucco', wall: '#2a2928', sp: '#141518', rough: 0.45, metal: 0.25, e: 0 }); S('lxW', { kind: 2, bay: 2.4, fh: 1.55, h: 0.03, mw: 0.03, tex: 'stucco', wall: '#c3c7c8', sp: '#8d9294', mu: '#8d9294', rough: 0.4, e: 0 });
  S('lxG', { kind: 1, bay: 3, fh: 2, w: 2.94, h: 1.92, sill: 0.04, px: 1, py: 1, fr: 0.03, dep: 0.03, tex: 'stucco', wall: '#8f9698', mu: '#8f9698', bl: 0.45, lit: 0.9, e: 0, f0: 0.2, rough: 0.2 }); S('lxQ', { kind: 0, tex: 'stucco', wall: '#6d7f80', rough: 0.15 }); S('lxT', { kind: 0, tex: 'stucco', wall: '#8b8f92', rough: 0.35, metal: 0.6 });
  var X0 = -786.2, X1 = -771.1, ZF = 2131.1, W = X1 - X0, FH = 3.17, G0 = 4.6;
  function seam(y) { return y < 27.1 ? 11.5 - 3.5 * (y - 20.8) / 6.3 : 8 + 3.9 * (y - 27.1) / 11.2; }   // where black meets white below the terrace, and where the tall part's slanting edge runs above it
  L.add('leWest18', {
    local: true, x: -779, z: 2122, near: 130, high: 38, cut: [[-774.7, 2122.6, 1], [-783.1, 2126.7, 1]], outline: [X0, 2116.2, X1, 2116.2, X1, ZF, X0, ZF],
    shell: function (k) {
      V.hard(k, L.wound([X0, 2116.2, X1, 2116.2, X1, ZF, X0, ZF]), 0, 27.1); V.hard(k, L.wound([X0, 2118.8, X1, 2118.8, X1, 2127, X0, 2127]), 27.1, 37); V.hard(k, L.wound([-774.3, 2112.2, X1, 2112.2, X1, ZF, -774.3, ZF]), 27.1, 38.3);
      k.at(X0, ZF, 0);                                                              // 18th Street
      flat(k, 0, W, 0, G0, -0.7, 'lxK'); flat(k, 0, W, G0, 20.8, 0, 'lxK'); poly(k, [[0, 20.8], [11.5, 20.8], [8, 27.1], [0, 27.1]], 0, 'lxK'); poly(k, [[11.5, 20.8], [W, 20.8], [W, 38.3], [11.9, 38.3], [8, 27.1]], 0, 'lxW');
      flat(k, 0, W, 27.1, 37, -4.1, 'lxW'); k.poly([[0, G0, 0], [0, G0, -0.7], [W, G0, -0.7], [W, G0, 0]], 'lxK', { n: [0, -1, 0] });
      k.poly([[8, 27.1, -4.1], [8, 27.1, 0], [11.9, 38.3, 0], [11.9, 38.3, -4.1]], 'lxW', { n: [-0.94, 0.33, 0] });
      k.poly([[0, 27.1, 0], [9, 27.1, 0], [9, 27.1, -4.1], [0, 27.1, -4.1]], 'lxT', { n: [0, 1, 0] });
      var f, u, y, r = [[1.2, 6.2], [7, 7.8], [9.2, 10.2], [11.2, 14.2]], q = [[1.2, 4.4], [5.4, 6.6], [7.6, 8.8], [10.2, 14.2]];
      for (f = 0; f < 10; f++) {
        y = G0 + f * FH + 0.55; if (f < 5) (f % 2 ? q : r).forEach(function (w) { win(k, w[0], w[1], y, y + 1.95, 0.03, 'lxG'); });
        else if (f < 7) { var e0 = seam(y) - 0.9, e1 = seam(y + 1.95) - 0.9; win(k, 1.2, e1, y, y + 1.95, 0.03, 'lxG'); poly(k, [[e1, y], [e0, y], [e1, y + 1.95]], 0.03, 'lxQ'); u = seam(y) + 1; win(k, u, 14.2, y, y + 1.95, 0.03, 'lxG'); }
        else { u = seam(y + 1.95) + 0.9; win(k, u, 14.2, y, y + 1.95, 0.03, 'lxG'); poly(k, [[seam(y) + 0.9, y], [u, y], [u, y + 1.95]], 0.03, 'lxQ'); win(k, 1.1, 6.6, y + 0.4, y + 2.35, -4.07, 'lxG');
          var a = seam(y + 0.4), b = seam(y + 2.35); k.poly([[a - 0.04, y + 0.4, -4], [a - 0.04, y + 0.4, -0.6], [b - 0.04, y + 2.35, -0.6], [b - 0.04, y + 2.35, -4]], 'lxQ', { n: [-0.94, 0.33, 0] }); }
      }
      V.front(k, [X0, 2118.8], [X0, ZF]);                                           // towards Tenth Avenue: no window at all
      flat(k, 0, 12.3, 0, 22.5, 0, 'lxK'); poly(k, [[7.1, 22.5], [12.3, 22.5], [12.3, 27.1], [8.2, 27.1]], 0, 'lxK'); poly(k, [[0.9, 22.5], [7.1, 22.5], [8.2, 27.1], [8.2, 37], [0.9, 37]], 0, 'lxW'); flat(k, 0, 0.9, 22.5, 37, 0, 'lxK');
      V.front(k, [X1, ZF], [X1, 2112.2]); flat(k, 0, 18.9, 0, 24.8, 0, 'lxK'); flat(k, 0, 4.1, 24.8, 38.3, 0, 'lxW'); flat(k, 4.1, 18.9, 24.8, 37, 0, 'lxW');
      V.front(k, [X1, 2118.8], [X0, 2118.8]); k.wall(W, 0, 0, 0, 6.3, 37, 'lxG', { fl: 10, n: 5, e: 0 });
      k.at(); k.prism([-778.4, 2112.2, X1, 2112.2, X1, 2118.7, -778.4, 2118.7], 0, 34, 'lxK', { plain: true, top: 'vTar' }); k.prism([X0, 2116.2, -778.4, 2116.2, -778.4, 2118.7, X0, 2118.7], 0, 6.3, 'lxK', { plain: true, top: 'vTar' });
      k.cap(L.wound([X0, 2118.8, X1, 2118.8, X1, 2127, X0, 2127]), 37, 'vTar'); k.prism([-774.3, 2112.3, X1 - 0.02, 2112.3, X1 - 0.02, ZF - 4.15, -774.3, ZF - 4.15], 37, 38.3, 'lxW', { plain: true, top: 'vTar' }); k.cap(L.wound([-774.3, ZF - 4.2, X1, ZF - 4.2, X1, ZF, -774.3, ZF]), 38.3, 'vTar');
      k.prism([-779.6, 2119.6, -773.4, 2119.6, -773.4, 2125.2, -779.6, 2125.2], 37, 43.4, 'lxK', { plain: true, top: 'vTar' });
    },
    detail: [function (k) {
      k.at(X0, ZF, 0); var i; V.slab(k, 0.3, W - 0.3, 3.5, 4.3, 1.5, 'lxT', U); flat(k, 1, 6.2, 0.2, 3.4, -0.66, 'lxQ'); flat(k, 7.6, 10.4, 0.1, 3.2, -0.66, 'vBlack'); flat(k, 10.8, 14.4, 0.2, 3.4, -0.66, 'lxG'); V.text(k, '459', 9, 3.72, 0.42, 1.53, 'vBlack', { w: 1.2 });
      if (!low()) for (i = 0; i < 5; i++) { var y = G0 + i * FH + 0.55, o = i % 2; [[6.35, 6.9], [7.95, 9.05], [10.35, 11.05]].forEach(function (w) { flat(k, w[0] - o * 1.3, w[1] - o * 1.3, y, y + 1.95, 0.04, 'lxW'); }); }
      V.rails(k, 0.1, 0, 8, 0, 27.1, 1.05); [[-778, 2119, 39.4], [-776.4, 2119, 40], [-783, 2121, 38.6]].forEach(function (p) { k.at(); k.box(p[0], p[1], 0.35, 0.35, 37, p[2] + 3.5, 'lxT', { plain: true }); }); k.at();
    }]
  });

  // ---- 447 West 18th Street: four bands of blue glass, each folded in another place, so that one juts out over the next like an open book
  S('lxB', { kind: 1, bay: 1.62, fh: 3.45, w: 1.56, h: 1.7, sill: 1.65, px: 1, py: 1, fr: 0.03, dep: 0.03, tex: 'stucco', wall: '#27506a', mu: '#25404f', bl: 0.3, lit: 1, e: 0, f0: 0.25, rough: 0.2, metal: 0.2 }); S('lxB1', { kind: 0, tex: 'stucco', wall: '#9ba690', rough: 0.25 }); S('lxB2', { kind: 0, tex: 'stucco', wall: '#466f87', rough: 0.2, metal: 0.2 }); S('lxB3', { kind: 0, tex: 'stucco', wall: '#1b3d50', rough: 0.2, metal: 0.2 }); S('lxM', { kind: 0, tex: 'stucco', wall: '#33393e', rough: 0.5 });
  var BX = -771.1, BL = 35.8, BANDS = [[4.2, 11.1, [[0, -0.3], [11, -1.3], [22, -0.3], [BL, -1]], 0], [11.1, 18, [[0, -0.2], [7, 0], [16, -1.2], [25, -0.1], [BL, -0.9]], 0], [18, 24.9, [[0, -0.6], [6, -0.9], [17, 0.15], [29, -0.9], [BL, -0.5]], 0], [24.9, 40.4, [[0, 0], [10, -0.9], [21, 0.1], [BL, -0.8]], -4.6]];
  L.add('leModern', {
    local: true, x: -753.2, z: 2122, near: 130, high: 38, cut: [[-752.7, 2119, 1]], outline: [BX, 2112, BX + BL, 2112, BX + BL, ZF, BX, ZF],
    shell: function (k) {
      var A = L.wound([BX + 0.03, 2111.9, BX + BL, 2111.9, BX + BL, ZF - 1.4, BX + 0.03, ZF - 1.4]), B = L.wound([BX + 0.03, 2111.9, BX + BL, 2111.9, BX + BL, ZF - 5.6, BX + 0.03, ZF - 5.6]); V.hard(k, A, 0, 24.9); V.hard(k, B, 24.9, 40.4); k.prism(A, 0, 24.85, 'lxM', { plain: true, top: 'lxT' }); k.prism(B, 24.85, 40.35, 'lxM', { plain: true, top: 'vTar' });
      k.at(BX, ZF, 0); flat(k, 0, BL, 0, 4.2, -1.3, 'lxM'); k.wall(BL, -1.25, 0, -1.25, 0.2, 4.1, 'vPane', { fl: 1 });
      BANDS.forEach(function (b, j) {
        var F = b[2], i, q, d = b[3], back = d ? -5.6 : -1.45; for (i = 1; i < F.length; i++) { var p = F[i - 1], r = F[i], l = Math.hypot(r[0] - p[0], r[1] - p[1]); k.wall(r[0], r[1] + d, p[0], p[1] + d, b[0], b[1], 'lxB', { n: Math.round(l / 1.62), fl: Math.round((b[1] - b[0]) / 3.45), e: 0 });
          k.poly([[p[0], b[0], back], [r[0], b[0], back], [r[0], b[0], r[1] + d], [p[0], b[0], p[1] + d]], 'lxB3', { n: [0, -1, 0] }); k.poly([[p[0], b[1], p[1] + d], [r[0], b[1], r[1] + d], [r[0], b[1], back], [p[0], b[1], back]], 'lxT', { n: [0, 1, 0] }); }
        q = F[F.length - 1]; k.poly([[BL, b[0], q[1] + d], [BL, b[0], back], [BL, b[1], back], [BL, b[1], q[1] + d]], 'lxM', { n: [1, 0, 0] }); q = F[0]; k.poly([[0, b[0], back], [0, b[0], q[1] + d], [0, b[1], q[1] + d], [0, b[1], back]], 'lxM', { n: [-1, 0, 0] });
      });
      k.at(); k.prism([-761, 2114, -753, 2114, -753, 2119, -761, 2119], 40.3, 43.6, 'lxM', { plain: true, top: 'vTar' }); k.prism([-745, 2113.5, -739, 2113.5, -739, 2118, -745, 2118], 40.3, 43.2, 'lxM', { plain: true, top: 'vTar' });
    },
    detail: [function (k) {
      BANDS.forEach(function (b, j) { var F = b[2], i, f, c, m, fl = Math.round((b[1] - b[0]) / 3.45), fh = (b[1] - b[0]) / fl; for (i = 1; i < F.length; i++) { var p = F[i - 1], r = F[i], l; k.at(); l = V.front(k, [BX + p[0], ZF + p[1] + b[3]], [BX + r[0], ZF + r[1] + b[3]]); m = Math.round(l / 1.62); var w = l / m;   // some panes with the curtain drawn, some panels a shade off
          for (f = 0; f < fl; f++) for (c = 0; c < m; c++) { var h = (j * 31 + i * 17 + f * 7 + c * 13 + ((f * c * 5) % 11)) % 10, y = b[0] + f * fh; if (h < 2) flat(k, c * w + 0.05, c * w + w - 0.05, y + 1.67, y + fh - 0.12, 0.04, 'lxB1'); else if (h > 6 && f) flat(k, c * w + 0.05, c * w + w - 0.05, y + 0.06, y + 1.58, 0.04, h > 7 ? 'lxB3' : 'lxB2'); }
          if (!low()) for (f = 0; f <= fl; f++) V.slab(k, 0, l, b[0] + f * fh - 0.05, b[0] + f * fh + 0.05, 0.07, 'lxM', { noEnds: true }); } });
      k.at(BX, ZF, 0); V.rails(k, 0.1, -1, BL - 0.1, -1, 24.9, 1.1); [0.2, 9, 18, 27, BL - 0.2].forEach(function (x) { k.box(x, -1, 0.4, 0.4, 0, 4.2, 'lxM', { plain: true }); }); V.slab(k, 20, 25, 3.2, 3.5, 0.6, 'lxT', U); k.at();
    }]
  });

  // ---- 130 Tenth Avenue and the brick house beside it
  S('lxY', { kind: 0, tex: 'stucco', wall: '#b89c66', rough: 0.95, grit: 0.7 }); S('lxR', { kind: 0, tex: 'brick', wall: '#66201c', rough: 0.9 }); S('lxC', { kind: 0, tex: 'stucco', wall: '#4b4a42', rough: 0.8 }); S('lxBr', { kind: 0, tex: 'brick', wall: '#80503f', rough: 0.95, grit: 0.6 }); S('lxSl', { kind: 0, tex: 'stucco', wall: '#5a5550', rough: 0.95, grit: 1 }); S('lxGn', { kind: 0, tex: 'stucco', wall: '#31544f', rough: 0.6 });
  S('lxS', { kind: 1, bay: 1.3, fh: 2, w: 1.1, h: 1.86, sill: 0.06, px: 1, py: 2, fr: 0.06, dep: 0.12, tex: 'stucco', wall: '#c2a263', mu: '#3b352c', bl: 0.5, lit: 0.9, e: 0.02 });
  S('lxS2', { wall: '#80503f' }, 'lxS');
  var Y = L.wound([-809.2, 2123, -798, 2123, -798, ZF, -809.2, ZF]), GX = -798, HB = [-798, 2123.2, -786.3, 2123.2, -786.3, ZF, -798, ZF];
  function arch(k, x, y, w, h, z, s) { var P = [[x - w / 2, y], [x + w / 2, y]], i; for (i = 0; i <= 8; i++) { var a = i * Math.PI / 8; P.push([x + Math.cos(a) * w / 2, y + h + Math.sin(a) * w / 2]); } poly(k, P, z, s); }
  L.add('leYellow', {
    local: true, x: -797.8, z: 2127, near: 70, high: 12, cut: [[-797.4, 2126.7, 1]], outline: [-809.2, 2123, -786.3, 2123, -786.3, ZF, -809.2, ZF],
    shell: function (k) {
      V.hard(k, Y, 0, 12.2); k.prism(Y, 0, 12.2, 'lxY', { plain: true, top: 'vTar' });
      var l = V.front(k, [-809.2, 2123], [-809.2, ZF]), f; flat(k, 0, l, 0, 3.5, 0.03, 'lxR'); for (f = 0; f < 3; f++) [1.5, 4.05, 6.6].forEach(function (x) { win(k, x - 0.55, x + 0.55, 4.5 + f * 2.65, 6.2 + f * 2.65, 0.03, 'lxS'); }); V.run(k, 0, l, 11.9, V.crown(0.8, 0.55), 'lxC');
      l = V.front(k, [-809.2, ZF], [-798, ZF]); flat(k, 0, l, 0, 3.5, 0.03, 'lxR'); for (f = 0; f < 3; f++) win(k, 5.7, 6.7, 4.5 + f * 2.65, 6.2 + f * 2.65, 0.03, 'lxS'); V.run(k, 0, l, 11.9, V.crown(0.8, 0.55), 'lxC');
      k.at(); V.hard(k, L.wound(HB), 0, 5.9); k.prism([-791.4, 2123.2, -786.3, 2123.2, -786.3, ZF - 0.02, -791.4, ZF - 0.02], 0, 6.2, 'lxBr', { plain: true, top: 'vTar' });
      k.at(GX, ZF, 0); flat(k, 0, 6.6, 0, 5.9, 0, 'lxBr'); poly(k, [[0, 5.9], [6.6, 5.9], [3.3, 7.9]], 0, 'lxBr'); [[[-0.2, 5.75], [3.3, 8.05], [-1, 1]], [[3.3, 8.05], [6.8, 5.75], [1, 1]]].forEach(function (q) { var a = q[0], b = q[1]; k.poly([[a[0], a[1], 0.25], [b[0], b[1], 0.25], [b[0], b[1], -7.9], [a[0], a[1], -7.9]], 'lxSl', { n: [q[2][0] * 0.55, 0.83, 0] }); });
      k.at(); V.front(k, [-791.4, 2123.2], [GX, 2123.2]); flat(k, 0, 6.6, 0, 5.9, 0, 'lxBr'); k.at();
    },
    detail: [function (k) {
      var l = V.front(k, [-809.2, 2123], [-809.2, ZF]), i, f; V.slab(k, 0, l, 3.42, 3.62, 0.14, 'lxC', U); for (i = 0; i < 13; i++) V.slab(k, 0.15 + i * 0.63, 0.3 + i * 0.63, 11.55, 12, 0.36, 'lxC', U); for (f = 0; f < 3; f++) [1.5, 4.05, 6.6].forEach(function (x) { V.slab(k, x - 0.62, x + 0.62, 4.36 + f * 2.65, 4.48 + f * 2.65, 0.1, 'lxC', U); });
      [[0.6, 1.7], [5.2, 6.4]].forEach(function (w) { win(k, w[0], w[1], 1.2, 2.7, 0.06, 'lxS'); }); flat(k, 3.1, 4.1, 0.1, 2.5, 0.06, 'lxC'); V.text(k, 'THE LAST FORK', l / 2, 3.72, 0.5, 0.05, 'lxC', { w: 1.2 }); V.text(k, 'SUPPER', 5.6, 2.9, 0.28, 0.06, 'vGold', { w: 1.2 });
      l = V.front(k, [-809.2, ZF], [-798, ZF]); V.slab(k, 0, l, 3.42, 3.62, 0.14, 'lxC', U); for (i = 0; i < 18; i++) V.slab(k, 0.15 + i * 0.63, 0.3 + i * 0.63, 11.55, 12, 0.36, 'lxC', U); V.escape(k, 6.2, 3, [4.25, 6.9, 9.55], { bars: 0.4, s: 'lxY' }); [[1, 1.9], [3.4, 4.3]].forEach(function (w) { win(k, w[0], w[1], 1.3, 2.6, 0.06, 'lxS'); }); flat(k, 9.4, 10.4, 0.1, 2.5, 0.06, 'lxC'); V.text(k, 'THE LAST FORK', 8.4, 3.72, 0.45, 0.05, 'lxC', { w: 1.2 });
      k.at(); [[-805, 2127], [-802, 2127], [-805, 2129]].forEach(function (p) { k.box(p[0], p[1], 1.8, 1.1, 12.7, 14, 'lxT', { plain: true, top: 'lxT' }); }); k.box(-803.5, 2128, 6, 4, 12.55, 12.7, 'vIron', { plain: true, under: true });
    }, function (k) {
      k.at(GX, ZF, 0); var i; arch(k, 3.3, 3.3, 1.9, 1.2, 0.03, 'lxGn'); arch(k, 3.3, 3.45, 1.55, 1.05, 0.05, 'lxQ'); [2.95, 3.65].forEach(function (x) { V.stroke(k, x, 3.4, x, 5.1, 0.07, 0.07, 'lxGn'); }); V.stroke(k, 2.5, 4.5, 4.1, 4.5, 0.07, 0.07, 'lxGn'); V.ring(k, 3.3, 4.5, 2, 0.22, 0.1, 'lxBr', { n: 8, inner: false });
      V.slab(k, 0, 6.6, 2.75, 3, 0.1, 'lxBr', U); flat(k, 0, 6.6, 0, 1, 0.03, 'lxR'); flat(k, 0.5, 1.7, 0.1, 2.5, 0.05, 'lxR'); [[2.5, 3.6], [4.4, 5.5]].forEach(function (w) { win(k, w[0], w[1], 1.2, 2.5, 0.05, 'lxS2'); }); V.stroke(k, 0, 5.95, 3.3, 7.95, 0.22, 0.1, 'lxGn'); V.stroke(k, 3.3, 7.95, 6.6, 5.95, 0.22, 0.1, 'lxGn'); k.box(1.4, -3, 0.7, 0.7, 6.4, 8.7, 'lxBr', { plain: true });
      [[7.4, 8.2], [9.9, 10.7]].forEach(function (w) { win(k, w[0], w[1], 3.5, 5.1, 0.04, 'lxS2'); V.slab(k, w[0] - 0.1, w[1] + 0.1, 5.1, 5.35, 0.08, 'lxR', U); }); flat(k, 7.2, 8.4, 0.1, 2.5, 0.04, 'lxR'); flat(k, 9, 11.2, 0.1, 2.6, 0.04, 'abRoll'); V.slab(k, 6.6, 11.7, 5.95, 6.3, 0.14, 'lxBr', U); k.at();
    }]
  });
})();
