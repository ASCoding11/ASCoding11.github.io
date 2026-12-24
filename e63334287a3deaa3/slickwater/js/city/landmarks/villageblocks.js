/*
 * The bigger and the humbler buildings of the Villages' historic districts, from RP.Villages.BLOCKS (villageblocksdata.js, made by tools/landmarks/villages/blocks.py from
 * the City's register): what the row houses of villagehouse.js are not.
 *   flat   flats of the 1880s to 1913: single windows with stone sills and lintels, a cornice, fire stairs     pre   apartment houses to 1942: a stone base, windows in ones, twos and
 *   threes, bands, a parapet with a crest, a canopy, a tank     post   after the war: glazed or red brick, wide windows, balconies     new   since 1990: big windows, metal bands
 *   stab   stables: a wide carriage door, a hay door above     gar   garages     shop   one or two floors of shops
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, V = RP.Villages, D = L.D, G0 = { plain: true };
  var C = { red: ['brick', '#7d5548'], deep: ['brick', '#624037'], orange: ['brick', '#946653'], tan: ['brickbuff', '#8f7d64'], buff: ['brickbuff', '#a5967a'], brown: ['brick', '#5c4a40'], fawn: ['brick', '#76614e'], crimson: ['brick', '#733a35'], gold: ['brickbuff', '#80715c'], white: ['brickbuff', '#bdbab0'], grey: ['brickbuff', '#8a8a86'], lime: ['stone', '#aca595'], cream: ['stucco', '#bcb094'] };
  Object.keys(C).forEach(function (c) {
    var n = 'ab' + c, f = /white|grey|lime|cream/.test(c) ? '#3b3f40' : '#c9c5b8';
    S(n + 'S', { kind: 1, bay: 2.3, fh: 3, w: 1.08, h: 1.72, sill: 0.8, px: 1, py: 2, fr: 0.05, dep: 0.17, tex: C[c][0], wall: C[c][1], mu: f, bl: 0.55, lit: 0.9, e: 0.4, rough: 0.88 });
    S(n + 'D', { bay: 3.4, w: 2.25, n: 2, mw: 0.13 }, n + 'S'); S(n + 'T', { bay: 3.8, w: 2.75, h: 1.7, n: 3, mw: 0.06, px: 1, py: 3, fr: 0.035, mu: '#2f3533' }, n + 'S'); S(n + 'W', { bay: 3.8, w: 2.75, h: 1.55, sill: 0.85, n: 1, px: 3, py: 1, fr: 0.05, dep: 0.09, mu: '#8d9294' }, n + 'S');
    S(n + 'N', { bay: 3.4, w: 2.7, h: 2.35, sill: 0.35, n: 1, px: 2, py: 1, fr: 0.05, dep: 0.2, mu: '#26292a', bl: 0.3 }, n + 'S'); S(n + 'P', { kind: 0 }, n + 'S'); S(n + 'K', { bay: 4, w: 1.1, px: 1, py: 2, dep: 0.12, e: 1.4 }, n + 'S');
  });
  S('abBase', { kind: 1, bay: 3.2, fh: 4, w: 1.3, h: 2.0, sill: 1.25, px: 1, py: 2, fr: 0.05, dep: 0.25, tex: 'stone', wall: '#a89d88', mu: '#2f3533', bl: 0.7, lit: 0.8, jh: 0.6, jw: 1.2 }); S('abBaseP', { kind: 0 }, 'abBase'); S('abPost', { tex: 'stone', wall: '#77756f', w: 2.4, h: 1.8, n: 1, px: 3, py: 1 }, 'abBase'); S('abPostP', { kind: 0 }, 'abPost');
  S('abRoll', { kind: 2, bay: 0, fh: 0.13, h: 0.03, mw: 0, wall: '#5b605d', sp: '#363b39', tex: 'stucco', grit: 0.8, e: 0, rough: 0.6 }); S('abGate', { wall: '#2d4a3b', sp: '#1b2e25' }, 'abRoll'); S('abGateR', { wall: '#6b2a22', sp: '#41170f' }, 'abRoll');
  S('abAC', { kind: 0, tex: 'stucco', wall: '#b9b8b0', rough: 0.6, grit: 0.7 }); S('abRail', { kind: 0, tex: 'stucco', wall: '#9ba1a3', rough: 0.5, grit: 0.3 });
  var PAINT = ['black', 'green', 'red', 'navy', 'wood', 'cream', 'blue', 'teal', 'grey'], AW = ['Black', 'Green', 'Navy', 'Wine', 'Red', 'Teal'], INK = { cream: 'vBlack', white: 'vBlack', yellow: 'vBlack' };
  var NAMES = ['CORNER BOOKS', 'CAFE POMPOM', 'PIZZA BY THE SLICE', 'DRY CLEANERS', 'NAILS', 'WINE & SPIRITS', 'HARDWARE', 'BAGELS', 'THE SMALL BAR', 'FLOWERS', 'PHARMACY', 'NOODLES', 'SHOE REPAIR', 'VINTAGE', 'OLIVE & FIG', 'PET SHOP', 'BARBER', 'CHEESE', 'SUSHI TEN', 'THE QUIET CAFE', 'DUMPLINGS', 'OPTICIAN', 'BAKERY', 'RECORDS', 'TACOS', 'TEA ROOM', 'LAUNDRY', 'FRAMES', 'CANDLES', 'DELI & GROCERY'];
  function num(s) { var h = 7, i; for (i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }
  function pick(a, h) { return a[h % a.length]; }
  function parts(r) {
    if (r.q) return r.q; V.realShops(); var t = r[6], H = r[4], h = num(r[0] + r[1]), st = r[7], hc = t === 'flat' ? 1.2 : t === 'pre' ? 0.9 : t === 'post' ? 0.7 : t === 'new' ? 0.8 : 0.8, g = st < 2 ? H - hc : /stab|gar|shop/.test(t) ? (H - hc) / st + 0.2 : H > 18 ? 4.1 : 3.6; if (r.real) g = V.G;   // (r.real: shopfront.js puts the City's own shops there)
    return (r.q = { t: t, H: H, h: h, st: st, hc: hc, g: g, f: st > 1 ? (H - hc - g) / (st - 1) : 0, w: 'ab' + r[5], base: t === 'post' || t === 'new' ? 'abPost' : 'abBase', shops: r[11] & 1, deco: r[11] & 4 });
  }
  // how the windows of an upper floor are grouped: [from, to, look, how many]; the same from both ends, as on most of these houses
  function rhythm(q, len, i) {
    if (q.R && q.R[i]) return q.R[i]; var t = q.t, e = 0.55, W = [], u, m, a, out = [], pat, u0;
    if (t === 'pre') { pat = q.deco ? ['T', 'S', 'T', 'T'] : [['D', 'S', 'D', 'D'], ['S', 'S', 'D', 'S'], ['D', 'S', 'S', 'D'], ['T', 'S', 'T', 'S']][q.h % 4]; u0 = 3; } else if (t === 'post') { pat = [['W', 'W', 'S', 'W'], ['W', 'S', 'W', 'S']][q.h % 2]; u0 = 3.7; } else if (t === 'new') { pat = ['N']; u0 = 3.5; } else { pat = ['S']; u0 = 2.05; }
    m = Math.max(1, Math.round((len - 2 * e) / u0)); for (a = 0; a < m; a++) W.push(pat[Math.min(a, m - 1 - a) % pat.length]); u = (len - 2 * e) / m;
    for (a = 0; a < m; a++) if (out.length && out[out.length - 1][2] === W[a]) { out[out.length - 1][1] += u; out[out.length - 1][3]++; } else out.push([e + a * u, e + (a + 1) * u, W[a], 1]); (q.R = q.R || {})[i] = out; out.u = u; out.m = m; out.W = W; return out;
  }
  function edges(k, r, fn) { r[8].forEach(function (i, j) { var s = V.side(r[3], i), len = V.front(k, s[0], s[1]); if (len > 1.2) fn(len, i, j, s); }); k.at(); }
  function crest(k, len, q, P) {   // a stepped piece over the middle of the parapet
    var w = Math.min(6, len * 0.3), x = len / 2; V.slab(k, x - w / 2, x + w / 2, q.H, q.H + 0.9, 0.12, P, { z0: -0.25 }); V.slab(k, x - w / 4, x + w / 4, q.H + 0.9, q.H + 1.5, 0.12, P, { z0: -0.25 });
  }
  // the bays of the street floor of a shop row or a house with shops: [x0, x1, 'shop' or 'door']
  function bays(q, len, i, main) { var l = [], d = main ? (q.t === 'shop' ? -1 : 1) : -1, w = d > 0 ? 2.4 : 0, n = Math.max(1, Math.round((len - 0.8 - w) / (q.t === 'pre' || q.t === 'post' ? 6.6 : 5.2))), b = (len - 0.8 - w) / n, at = d > 0 ? n >> 1 : -1, x = 0.4, a; if (b < 2.2) return [[0.3, len - 0.3, 'door']]; for (a = 0; a <= n; a++) { if (a === at) { l.push([x, x + w, 'door']); x += w; } if (a < n) { l.push([x, x + b, 'shop']); x += b; } } return l; }

  function shell(k, r) {
    var q = parts(r), P = L.wound(r[3]), n = P.length / 2, w = q.w, A = Math.abs(L.area(P)), i; k.at(); V.body(k, P, q.H, { fronts: r[8], s: w + 'P', par: q.t === 'post' || q.t === 'new' ? 0.9 : 0.45 });
    if (q.H > 9) for (i = 0; i < n; i++) if (r[8].indexOf(i) < 0) { var j = (i + 1) % n, dx = P[j * 2] - P[i * 2], dz = P[j * 2 + 1] - P[i * 2 + 1], l = Math.hypot(dx, dz), ex = dz / l * 0.03, ez = -dx / l * 0.03; if (l > (q.t === 'flat' ? 14 : 7)) k.wall(P[i * 2] + ex, P[i * 2 + 1] + ez, P[j * 2] + ex, P[j * 2 + 1] + ez, q.t === 'flat' ? 8 : 1, q.H - 0.5, w + 'K', { fh: 3.1 }); }
    edges(k, r, function (len, i, j) {
      var W = function (x0, x1, y0, y1, s, o) { k.wall(x1, 0, x0, 0, y0, y1, s, o); }, y = q.g, top = q.H - q.hc, R, own = r.real && r.real[i];
      if (/stab|gar|shop/.test(q.t)) {
        if (own) { if (q.st < 2) W(0, len, q.g, top, w + 'P'); } else W(0, len, 0, r.real && q.st < 2 ? top : q.g, w + 'P'); if (q.st > 1) W(0, len, q.g, top, w + (q.t === 'gar' ? 'T' : 'S'), { n: Math.max(1, Math.round(len / (q.t === 'gar' ? 3.9 : 2.3))), e: 0.5, fl: q.st - 1 }); W(0, len, top, q.H, w + 'P');
        if (q.t === 'shop' && !own) bays(q, len, i, !j).forEach(function (b) { if (b[2] === 'shop') k.wall(b[1], 0.04, b[0], 0.04, 0.1, Math.min(3.7, q.g - 0.2), 's' + pick(PAINT, q.h + Math.round(b[0])) + 'G', { n: Math.max(2, Math.round((b[1] - b[0]) / 1.75)), fl: 1 }); });
        V.run(k, 0, len, q.H - 0.55, V.crown(0.55, q.t === 'stab' ? 0.32 : 0.18), w + 'P'); return;
      }
      if (!own) W(0, len, 0, q.g, q.base, { n: Math.max(1, Math.round(len / 3.2)), e: 0.5, fl: 1 }); R = rhythm(q, len, i); W(0, R[0][0], q.g, top, w + 'P'); R.forEach(function (b) { W(b[0], b[1], q.g, top, w + b[2], { n: b[3], fl: q.st - 1 }); }); W(R[R.length - 1][1], len, q.g, top, w + 'P'); W(0, len, top, q.H, w + 'P');
      if (q.shops && !own) bays(q, len, i, !j).forEach(function (b) { if (b[2] === 'shop') k.wall(b[1], 0.05, b[0], 0.05, 0.1, q.g - 0.35, 's' + pick(PAINT, q.h + Math.round(b[0])) + 'G', { n: Math.max(2, Math.round((b[1] - b[0]) / 1.75)), fl: 1 }); });
      if (q.t === 'flat') { V.run(k, 0, len, top, V.crown(q.hc, 0.75), pick(['abBaseP', w + 'P', 'vIron', 'vGreen', 'vCream'], q.h >>> 3)); V.run(k, 0, len, q.g - (own ? 0 : 0.3), V.belt(0.35, 0.2), 'abBaseP'); }
      else if (q.t === 'pre') { V.run(k, 0, len, q.g - (own ? 0 : 0.35), V.belt(0.4, 0.22), 'abBaseP'); if (q.st > 5) V.run(k, 0, len, q.g + q.f - 0.2, V.belt(0.3, 0.16), 'abBaseP'); if (q.st > 7) V.run(k, 0, len, top - q.f - 0.15, V.belt(0.35, 0.25), 'abBaseP'); V.run(k, 0, len, q.H - 0.3, V.belt(0.3, 0.14), 'abBaseP'); }
      else { V.run(k, 0, len, q.H - 0.25, V.belt(0.25, 0.08), q.t === 'new' ? 'abRail' : 'abPostP'); if (q.t === 'new') for (y = 1; y < q.st; y++) V.slab(k, 0, len, q.g + (y - 1) * q.f - 0.12, q.g + (y - 1) * q.f + 0.1, 0.06, 'abRail', { noEnds: true }); }
      if (q.t === 'post') balconies(k, q, R, false);
    });
    var top = r[9].reduce(function (m, u) { return Math.abs(L.area(u[1])) > 45 ? Math.max(m, u[0]) : m; }, 0);   // (a small part of a tower set back has windows like the rest of it; what stands on that is the lift's house, and bare)
    r[9].forEach(function (u) { var a = Math.abs(L.area(u[1])); k.prism(u[1], q.H, u[0], (a > 45 || u[0] - q.H > 7 && u[0] < top + 3) && q.t !== 'flat' ? w + 'S' : w + 'P', { fl: Math.max(1, Math.round((u[0] - q.H) / 3)) }); k.cap(u[1], u[0], 'vTar'); });
    if (q.H > 19 && q.t !== 'new') { var U = r[9].filter(function (u) { var a = Math.abs(L.area(u[1])); return a > 14 && a < 160; })[0], x = 0, z = 0, B = U ? U[1] : P; for (i = 0; i < B.length; i += 2) { x += B[i] * 2 / B.length; z += B[i + 1] * 2 / B.length; } if (V.inside(B, x, z)) D.tank(k, x, z, (U ? U[0] : q.H) + 0.1, A > 500 ? 1.9 : 1.6); }
  }
  // the balconies of the houses of the fifties and sixties: a stack at every other wide window
  function balconies(k, q, R, near) {
    if (R.m < 4 || q.h % 3 === 0) return; for (var a = 1; a < R.m - 1; a += 3) if (R.W[a] === 'W') for (var f = 1; f < q.st - 1; f++) { var x = 0.55 + (a + 0.5) * R.u, y = q.g + f * q.f, w = R.u * 0.47; if (!near) { V.slab(k, x - w, x + w, y - 0.18, y, 1.3, 'abPostP', { under: true }); V.slab(k, x - w, x + w, y + 0.12, y + 1.0, 1.3, 'abRail', { z0: 1.24 }); } }
  }
  function doorway(k, x, q, r, w) {   // the way in: stone at its sides, two lamps, the number, a canopy to the kerb before the grand ones
    var h = Math.min(2.9, q.g - 0.9), s = q.base + 'P'; [-1, 1].forEach(function (d) { V.slab(k, x + d * (w / 2 + 0.2) - 0.2, x + d * (w / 2 + 0.2) + 0.2, 0.1, h, 0.24, s); }); V.slab(k, x - w / 2 - 0.55, x + w / 2 + 0.55, h, h + 0.45, 0.36, s, { under: true }); k.quad([x - w / 2, 0.15, 0.07], [x + w / 2, 0.15, 0.07], [x + w / 2, h, 0.07], [x - w / 2, h, 0.07], 'vDoor');
    var n = /^\d+/.exec(r[0]); if (n) V.text(k, n[0], x, h + 0.09, 0.27, 0.38, 'vBlack', { w: 1 }); [-1, 1].forEach(function (d) { V.lantern(k, x + d * (w / 2 + 0.72), 2.1, 0.22, 0.42); });
    if ((q.t === 'pre' && q.H > 26 || q.t === 'post') && !q.shops) { var c = 'aw' + pick(['Green', 'Navy', 'Wine', 'Black'], q.h), y = 2.75, z = 3.4, u = w / 2 + 0.25; k.quad([x - u, y, z], [x, y + 0.42, z], [x, y + 0.42, 0.3], [x - u, y, 0.3], c, G0); k.quad([x, y + 0.42, z], [x + u, y, z], [x + u, y, 0.3], [x, y + 0.42, 0.3], c, G0); k.quad([x - u, y - 0.3, z], [x + u, y - 0.3, z], [x + u, y, z], [x - u, y, z], c, G0); k.poly([[x - u, y, z], [x + u, y, z], [x, y + 0.42, z]], c, { n: [0, 0, 1] }); [[-u, -1], [u, 1]].forEach(function (d) { k.leaf([[x + d[0], y - 0.3, 0.3], [x + d[0], y - 0.3, z], [x + d[0], y, z], [x + d[0], y, 0.3]], c); k.tube([[x + d[0], 0.15, z - 0.08], [x + d[0], y, z - 0.08]], 0.035, 5, 'vGold'); }); }
  }
  function detail(k, r) {
    var q = parts(r), w = q.w, P = w + 'P', seq = 0; k.at();
    edges(k, r, function (len, i, j, s) {
      var x, a, h = q.h + i * 13, top = q.H - q.hc, nm = function (b) { var c = pick(PAINT, q.h + Math.round(b[0])), n = pick(NAMES, q.h + seq++ * 7), g = q.t === 'shop' ? Math.min(3.7, q.g - 0.2) : q.g - 0.35; V.shop(k, b[0] + 0.04, b[1] - 0.04, g, { c: c, name: b[1] - b[0] > 2.6 ? n : null, ink: INK[c] || null, aw: (h + seq) % 3 === 0 ? pick(AW, h + seq) : null }, true); };
      var own = r.real && r.real[i]; if (q.t === 'shop') { if (!own) bays(q, len, i, !j).forEach(function (b) { if (b[2] === 'shop') nm(b); else k.quad([b[0] + 0.4, 0.15, 0.05], [b[1] - 0.4, 0.15, 0.05], [b[1] - 0.4, 2.6, 0.05], [b[0] + 0.4, 2.6, 0.05], 'vDoor'); }); return; }
      if (q.t === 'stab') {   // the carriage door under a stone lintel or an arch, a door beside it, the hay door and its beam above
        x = len > 6 ? len * 0.5 : len * 0.46; var ar = q.h % 2 && q.g > 3.8, dw = Math.min(3, len * 0.44, ar ? (q.g - 2.5) * 2 : 9), dh = ar ? q.g - 0.5 - dw / 2 : Math.min(3, q.g - 0.7), gate = ['abGate', 'abGateR', 'vDoor'][q.h % 3]; if (!j) {
          k.quad([x - dw / 2, 0.12, 0.05], [x + dw / 2, 0.12, 0.05], [x + dw / 2, dh, 0.05], [x - dw / 2, dh, 0.05], gate); V.slab(k, x - 0.03, x + 0.03, 0.12, dh, 0.09, 'vIron'); if (ar) { V.ring(k, x, dh, dw, 0.3, 0.14, 'abBaseP', { n: 8, inner: false, key: true }); V.slab(k, x - dw / 2 - 0.3, x + dw / 2 + 0.3, dh - 0.14, dh + 0.06, 0.16, 'abBaseP', { under: true }); } else V.slab(k, x - dw / 2 - 0.3, x + dw / 2 + 0.3, dh, dh + 0.4, 0.14, 'abBaseP', { under: true }); [-1, 1].forEach(function (d) { V.slab(k, x + d * (dw / 2 + 0.16) - 0.16, x + d * (dw / 2 + 0.16) + 0.16, 0.1, 0.7, 0.22, 'abBaseP'); V.lantern(k, x + d * (dw / 2 + 0.36), 2.3, 0.22, 0.44); });
          if (len > 5.4) { a = len - 0.85; k.quad([a - 0.48, 0.15, 0.05], [a + 0.48, 0.15, 0.05], [a + 0.48, 2.4, 0.05], [a - 0.48, 2.4, 0.05], 'vDoor'); V.slab(k, a - 0.62, a + 0.62, 2.4, 2.62, 0.13, 'abBaseP', { under: true }); }
          if (q.st > 1 && q.h % 3) { k.quad([x - 0.8, q.g + 0.15, 0.07], [x + 0.8, q.g + 0.15, 0.07], [x + 0.8, q.g + 2.45, 0.07], [x - 0.8, q.g + 2.45, 0.07], gate); V.slab(k, x - 0.09, x + 0.09, q.g + 2.75, q.g + 2.95, 1.1, 'vIron', { under: true }); k.tube([[x, q.g + 2.75, 0.95], [x, q.g + 1.9, 0.95]], 0.018, 3, 'vIron'); }
          for (a = 0; a < 3; a++) if (len > 5.4) k.box(0.5 + a * 0.5, 0.35, 0.42, 0.3, 0.15, 0.5, ['awGreen', 'vBrick', 'vIron'][a], G0);
        } if (q.st > 1) V.trims(k, s[0], s[1], { y0: q.g, fh: q.f, fl: q.st - 1, n: Math.max(1, Math.round(len / 2.3)), e: 0.5, w: 1.08, h: 1.72, sl: 0.8, s: 'abBaseP' }); return;
      }
      if (q.t === 'gar') {
        var m = Math.max(1, Math.min(4, Math.round(len / 6.5))), b = (len - 1) / m; for (a = 0; a < m; a++) { x = 0.5 + (a + 0.5) * b; var u = Math.min(4.2, b - 1.1) / 2, y1 = Math.min(3.9, q.g - 0.5); k.quad([x - u, 0.12, 0.05], [x + u, 0.12, 0.05], [x + u, y1, 0.05], [x - u, y1, 0.05], (q.h + a) % 3 ? 'abRoll' : 'abGate'); V.slab(k, x - u - 0.2, x + u + 0.2, y1, y1 + 0.35, 0.12, 'vIron', { under: true }); [-1, 1].forEach(function (d) { k.lathe(x + d * (u + 0.22), 0.3, [[0.1, 0.1], [0.1, 0.95], [0, 1.05]], 6, 'awYellow'); }); }
        for (a = 0; a <= m; a++) { x = Math.max(0.3, Math.min(len - 0.3, 0.5 + a * b)); V.slab(k, x - 0.28, x + 0.28, 0.1, q.H - 0.55, 0.16, P, { top: false }); } if (!j) V.sign(k, len / 2 - 1.9, len / 2 + 1.9, q.g - 0.12, q.g + 0.6, 0.2, 'vWhite', q.h % 2 ? 'GARAGE' : 'MOTOR REPAIRS', 'awRed'); return;
      }
      var R = rhythm(q, len, i), X = function (a) { return 0.55 + a * R.u; }; if (own) {} else if (q.shops) bays(q, len, i, !j).forEach(function (b) { if (b[2] === 'shop') nm(b); else doorway(k, (b[0] + b[1]) / 2, q, r, 1.25); });
      else if (!j) { doorway(k, q.t === 'flat' && len < 9 ? X(R.m - 0.5) : len / 2, q, r, q.t === 'flat' ? 1.2 : Math.min(2.2, len * 0.25)); if (q.t !== 'flat' || q.h % 2) { var gap = q.t === 'flat' && len < 9 ? len - 2.6 : len / 2 - 2; if (gap > 1.5) { V.rails(k, 0.3, gap, 0.9, 0.15, 0.85, { gap: 0.3 }); if (gap < len / 2) V.rails(k, len - gap, len - 0.3, 0.9, 0.15, 0.85, { gap: 0.3 }); } } }
      if (q.t === 'flat') {
        var fl = Math.min(q.st - 1, Math.max(2, Math.floor(560 / (R.m * 9)))); V.trims(k, s[0], s[1], { y0: q.g, fh: q.f, fl: fl, n: R.m, e: 0.55, w: 1.08, h: 1.72, sl: 0.8, s: q.h % 3 ? 'abBaseP' : 'vBrown' });
        var br = Math.max(2, Math.round(len / 1.5)); for (a = 0; a <= br; a++) V.slab(k, 0.2 + a * (len - 0.4) / br - 0.09, 0.2 + a * (len - 0.4) / br + 0.09, top - 0.1, top + 0.62, 0.42, 'abBaseP', { under: true, top: false });
        if (r[11] & 2 && q.st > 3 && len > 5) for (a = 0; a < (len > 22 ? 2 : 1); a++) { var ew = Math.min(4, R.u * 2 - 0.1), c = len > 22 ? Math.round(R.m * (a ? 0.75 : 0.25)) : Math.round(R.m / 2), ys = []; for (var f = 0; f < q.st - 1; f++) ys.push(q.g + f * q.f + 0.45); V.escape(k, X(Math.max(1, Math.min(R.m - 1, c))), ew, ys, { bars: 0.4 }); }
      } else if (q.t === 'pre') {
        for (a = 0; a <= R.m; a += Math.max(2, Math.round(R.m / 4))) V.slab(k, Math.min(len - 0.3, X(a)) - 0.24, Math.min(len - 0.3, X(a)) + 0.24, q.deco ? q.g : top - q.f, q.H + (q.deco ? 0.9 : 0.35), 0.13, q.deco ? P : 'abBaseP', { z0: -0.2 }); if (len > 9) crest(k, len, q, q.deco ? P : 'abBaseP');
        for (a = 0; a < R.m; a++) for (f = 0; f < Math.min(5, q.st - 1); f++) { x = X(a + 0.5); V.slab(k, x - R.u * 0.36, x + R.u * 0.36, q.g + f * q.f + 0.66, q.g + f * q.f + 0.8, 0.1, 'abBaseP', { noEnds: true }); }
      }
      if (q.t !== 'new') for (a = 0; a < R.m; a++) for (f = 0; f < Math.min(9, q.st - 1); f++) if ((a * 37 + f * 53 + q.h) % 11 === 0) { x = X(a + 0.5) + (R.W[a] === 'S' ? 0 : -0.55); y0 = q.g + f * q.f + 0.82; k.box(x, 0.16, 0.62, 0.42, y0, y0 + 0.4, 'abAC', G0); } var y0;
    }); k.at();
  }
  V.BLOCKS = V.BLOCKS.concat(V.MOREBLOCKS || []);   // (villageplain.js: the ordinary ones of the East Village)
  // Midtown's that stay the City's own: that is measured by laser now (setbacks, wings, penthouses), these stood there as plain blocks, up to 115 m off (tools/photos/compare.py)
  var OWN = {}; [[-233.3,-370.6],[-209.7,-906.2],[-145.9,-144],[-307.1,-999.8],[-117.3,-521.9],[-381.7,-267.4],[-315.5,-530.4],[-245.8,-599.9],[-229.2,132],[-384.3,-1031.4],[-308.4,-27.8],[-247.1,-283.6],[-201.6,-222.2],[-316.3,99.8],[-385.3,-535.6],[-186.2,-349.9],[-333.8,-994.7],[-313.2,201.6],[-308.4,-755.3],[-341.2,-1028.2],[-87.3,-784.2],[-143.1,-1111.2],[-243.1,-451.8],[-186.7,-744],[-315.6,-583.7],[-391.4,-506.5],[-132.9,-700.1],[-353.5,-1022.4],[-58.8,-777.2],[-341.8,-862.5],[-261.4,-420.8],[-159.7,-305.3],[-261.6,-867.8],[-378.4,-31.8],[-239.6,-847.2],[-250.7,-417],[-139.6,-535.3],[-336.3,-428.4],[-221.4,-533.7],[-220.2,-854.8],[-311.9,-67],[-205.5,-300.7],[-374.9,-821.7],[-362.2,-822.6],[-201.9,-860],[-227.8,-856.3],[-380.2,-746]].forEach(function (q) { OWN[q] = 1; });
  // the second of the two apartment towers of 1999 between 58th and 59th, west of Ninth: the City's record has one of them, the scan both
  V.BLOCKS.forEach(function (G) { G.forEach(function (r) { if (r[0] === '400 West 59' && r[1] === -613) r[9].push([141, [-577, -1097.8, -577, -1093, -572.8, -1093, -572.8, -1073, -597.3, -1073, -597.3, -1093, -593, -1093, -593, -1097.8]], [119, [-573.5, -1073, -573.5, -1066.8, -594, -1066.8, -594, -1073]], [151, [-580, -1090, -580, -1077, -590, -1077, -590, -1090]]); }); });
  V.BLOCKS.forEach(function (G) { for (var i = G.length - 1; i >= 0; i--) if (OWN[[G[i][1], G[i][2]]]) G.splice(i, 1); });   // (before the lower parts are split off, or their wings would stay)
  V.split(V.BLOCKS, 'blocks');
  V.BLOCKS.forEach(function (G, gi) {
    if (!G.length) return; var c = G[0], hi = 0; G.forEach(function (r) { hi = Math.max(hi, r[4]); });
    L.add('vblock' + gi, { local: true, rows: G, x: c[1], z: c[2], near: 62, high: Math.min(hi, 14), cut: G.map(function (r) { return [r[1], r[2], 0.8]; }), shell: function (k) { G.forEach(function (r) { shell(k, r); }); }, detail: G.map(function (r) { return function (k) { detail(k, r); }; }) });
  });
})();
