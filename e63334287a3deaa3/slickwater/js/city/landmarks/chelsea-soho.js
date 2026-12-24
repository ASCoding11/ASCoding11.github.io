/*
 * SoHo west of the middle of Broadway, house by house after the landmark commission's reports of 1973 and 2010 (sohofronts.js, made by tools/landmarks/chelsea-soho.py):
 *   i   fronts of cast iron (V.iron), those the Villages' own groups (villagedata.js) do not have
 *   m   brick, marble or stone above a street floor of iron columns: flat stone lintels (f), curved hoods (s) or round arches (a), a bracketed iron cornice
 *   l   the tall lofts of the 1890s and later, and what came after the war: drawn as in Ladies' Mile (V.loft, chelsea-lofts.js)
 * All of them can have a loading platform with glass lights in it, fire stairs, urns, a pediment with the year.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, V = RP.Villages, D = L.D, P0 = { plain: true };
  var WALL = { red: ['brick', '#74503f'], deep: ['brick', '#5c4038'], orange: ['brick', '#80594a'], paint: ['brick', '#a59d90'], brown: ['stone', '#6b5546'], marble: ['stone', '#bdb9ae'], lime: ['stone', '#aca28e'], white: ['stucco', '#c2bfb5'] };
  Object.keys(WALL).forEach(function (c) {
    var n = 'sh' + c, w = WALL[c], o = { kind: 1, bay: 2.6, fh: 4, w: 1.3, h: 2.4, sill: 0.8, n: 1, mw: 0, dep: 0.3, px: 2, py: 2, fr: 0.07, tex: w[0], wall: w[1], mu: /marble|white|paint/.test(c) ? '#2d302f' : '#b9b3a4', bl: 0.45, lit: 0.9, e: 0.42, rough: 0.88 };
    S(n, o); S(n + 'A', { kind: 5, h: 2.7, sill: 0.7 }, n); S(n + 'P', { kind: 0 }, n); S(n + 'K', { bay: 4.4, w: 1.1, h: 1.9, sill: 1, dep: 0.14, wall: w[0] === 'brick' ? w[1] : '#70564a', tex: 'brick', e: 1.6 }, n);
  });
  S('shStone', { kind: 0, tex: 'stone', wall: '#a79d8a' }); S('shBrownT', { kind: 0, tex: 'stone', wall: '#6e5748' });
  // iron plates full of round glass, to light the cellar
  S('shVault', { kind: 2, bay: 0.16, fh: 0.16, h: 0.05, w: 0.1, mw: 0.05, wall: '#3b3d3c', sp: '#8d9a94', mu: '#3b3d3c', tex: 'stucco', grit: 0.5, e: 0 });
  // a cut or rounded corner between two iron fronts: the short sides of the outline between them, with glass and the same mouldings (F: the fronts' sides; o as for V.iron; o.wall: brick or stone above the street floor)
  ['cream', 'white', 'grey', 'blue', 'tan', 'dark', 'black', 'olive', 'red', 'sand'].forEach(function (c) { S('i' + c + 'V', { bay: 1, w: 0.92, h: 3.05, sill: 0.42, px: 1, dep: 0.12, fr: 0.05, e: 0 }, 'i' + c + 'W'); });
  V.corner = function (k, P, F, o) {
    var n = P.length / 2, c = 'i' + o.c, f = o.st > 1 ? (o.H - o.h - o.g) / (o.st - 1) : 0; k.at(); F.forEach(function (a) {
      var j = (a + 1) % n, Q = [], i, len = function (i) { var q = (i + 1) % n; return Math.hypot(P[q * 2] - P[i * 2], P[q * 2 + 1] - P[i * 2 + 1]); }; while (F.indexOf(j) < 0 && len(j) < 4.6 && Q.length < 8) { Q.push(j); j = (j + 1) % n; } if (!Q.length || F.indexOf(j) < 0) return;
      var R = [], e = 0.05, one = Q.length === 1; Q.concat([j]).forEach(function (i) { R.push(P[i * 2], P[i * 2 + 1]); });
      for (i = 0; i + 3 < R.length; i += 2) { var dx = R[i + 2] - R[i], dz = R[i + 3] - R[i + 1], l = Math.hypot(dx, dz), x = dz / l * e, z = -dx / l * e, w = function (y0, y1, s, fl) { k.wall(R[i] + x, R[i + 1] + z, R[i + 2] + x, R[i + 3] + z, y0, y1, s, fl ? { n: 1, fl: fl, e: one ? 0.35 : 0 } : null); }, glass = !one || l > 1.7; w(0, o.g, glass ? c + (one ? 'G' : 'V') : c + 'P', glass ? 1 : 0); if (o.st > 1) w(o.g, o.H - o.h, o.wall ? (l > 1.7 ? 'sh' + o.wall : 'sh' + o.wall + 'P') : glass ? c + (one ? 'W' : 'V') : c + 'P', glass ? o.st - 1 : 0); w(o.H - o.h, o.H, c + 'P'); }
      k.cornice(R, o.H - o.h, V.crown(o.h, 0.95), c + 'P', { open: true }); for (i = 1; i < (o.wall ? 2 : o.st); i++) k.cornice(R, o.g + (i - 1) * f - 0.3, V.belt(0.42, i === 1 ? 0.5 : 0.3), c + 'P', { open: true });
    });
  };
  function hash(s) { var h = 7, i; for (i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }
  function sides(r, fn) { for (var i = 0; i < r[9].length; i += 2) { var s = V.side(r[3], r[9][i]), l = Math.hypot(s[1][0] - s[0][0], s[1][1] - s[0][1]); fn(s, r[9][i + 1], l, i / 2); } }
  // what V.iron needs: the whole front (i), or only the street floor under a brick one (m)
  function front(r, s, n, l, i) {
    var x = r[10], H = r[4], st = r[8], h = hash(r[0]), g = st < 2 ? H - 0.8 : Math.min(4.9, H / st * 1.12), o = { a: s[0], b: s[1], g: g, n: n, c: r[6], t: r[7], d: h % 3, H: H, st: st, h: H > 20 ? 1.35 : 1.05 };
    if (r[5] === 'i') { o.k = n > 5 ? 3 : 0; o.esc = x.esc && !i && n > 2; o.q = x.q; o.cor = x.cor; if (x.ped && l > 7) o.ped = Math.min(6, l * 0.42); return o; }
    o.wall = r[6]; o.head = r[7]; o.c = x.p || 'cream'; o.t = 'c'; o.top = H - o.h; o.f = st > 1 ? (o.top - g) / (st - 1) : 0; return o;
  }
  function street(o) { return { a: o.a, b: o.b, g: o.g, n: o.n, c: o.c, t: 'c', d: o.d, st: 1, H: o.g + 0.35, h: 0.75 }; }
  // a platform along part of the front, steps at one end
  function plat(o, l, r) {   // (never under the foot of the fire escape's ladder, or nobody could climb it)
    var w = Math.min(l - 0.6, 3 + l * 0.35), right = r[10].pl === 2, a = right ? l - 0.3 - w : 0.3, n = o.n, bw = (l - 0.84) / n, q = Math.min(3.4, l * 0.55), u = 0.42 + bw * (n % 2 ? Math.floor(n / 2) + 0.5 : n / 2) - q / 2 + 0.42 * q / 3.9;
    if (r[10].esc && u + 0.75 > a && u - 0.75 < a + w) { right = true; a = u + 0.75; w = l - 0.3 - a; } return [a, a + w, right];
  }
  function body(k, r) {
    var F = r[9].filter(function (v, i) { return i % 2 === 0; }), P = r[3], n = P.length / 2, i, w = r[5] === 'i' ? null : 'sh' + r[6], H = r[4]; k.at(); V.body(k, P, H, { fronts: F, par: 0.35, s: w ? w + 'P' : undefined });
    for (i = 0; i < n; i++) if (F.indexOf(i) < 0) { var j = (i + 1) % n, a = P[i * 2], b = P[i * 2 + 1], c = P[j * 2], d = P[j * 2 + 1], q = Math.hypot(c - a, d - b), e = 0.03; if (q > 9) k.wall(a + (d - b) / q * e, b - (c - a) / q * e, c + (d - b) / q * e, d - (c - a) / q * e, 1, H - 0.5, (w || 'shdeep') + 'K', { fl: r[8] }); }
    r[11].forEach(function (u) { k.prism(u[1], u[2] === 0 ? 0 : Math.max(H, u[2]) - 0.1, u[0], (w || 'shdeep') + (u[2] === 0 && u[0] > 6.5 ? 'K' : 'P'), { fl: Math.max(1, Math.round(u[0] / 4.2)) }); k.cap(u[1], u[0], 'vTar'); });   // (foot 0: a lower wing behind the house)
    if (r[8] > 4 && hash(r[0]) % 4 === 0) { var x = 0, z = 0; for (i = 0; i < n; i++) { x += P[i * 2] / n; z += P[i * 2 + 1] / n; } if (n === 4 && !r[11].some(function (u) { return u[2] !== 0; })) D.tank(k, x, z, H + 0.1, 1.6); }
  }
  function shell(k, r) {
    if (r[5] === 'l') return V.loft.shell(k, loft(r)); body(k, r);
    sides(r, function (s, n, l, i) {
      var o = front(r, s, n, l, i), w = 'sh' + o.wall, c = 'i' + o.c, p; if (r[5] === 'i') V.iron(k, o, false);
      else {
        V.front(k, o.a, o.b); k.wall(l, 0, 0, 0, 0, o.g, c + 'G', { n: n, e: 0.42, fl: 1, t: 0.7 }); if (o.st > 1) k.wall(l, 0, 0, 0, o.g, o.top, w + (o.head === 'a' ? 'A' : ''), { n: n, e: 0.42, fl: o.st - 1 }); k.wall(l, 0, 0, 0, o.st > 1 ? o.top : o.g, o.H, c + 'P');
        V.run(k, 0, l, o.H - o.h, V.crown(o.h, 0.8), c + 'P'); if (o.st > 1) V.run(k, 0, l, o.g - 0.4, V.crown(0.75, 0.9), c + 'P');
        if (r[10].ped && l > 6 && !i) { p = Math.min(5, l * 0.45) / 2; k.poly([[l / 2 - p, o.H, 0.6], [l / 2 + p, o.H, 0.6], [l / 2, o.H + p * 0.6, 0.6]], c + 'P', { n: [0, 0, 1] }); k.quad([l / 2 - p, o.H, 0.7], [l / 2, o.H + p * 0.6 + 0.1, 0.7], [l / 2, o.H + p * 0.6 + 0.1, 0], [l / 2 - p, o.H, 0], c + 'P', P0); k.quad([l / 2, o.H + p * 0.6 + 0.1, 0.7], [l / 2 + p, o.H, 0.7], [l / 2 + p, o.H, 0], [l / 2, o.H + p * 0.6 + 0.1, 0], c + 'P', P0); }
      }
      if (r[10].pl && !i && l > 5) { p = plat(o, l, r); V.solid(k, p[0], p[1], 0, 1.15, 0, 0.5); }
    }); if (r[5] !== 'l') { var o = front(r, V.side(r[3], r[9][0]), r[9][1], 9, 0); V.corner(k, r[3], r[9].filter(function (v, i) { return i % 2 === 0; }), { H: o.H, st: o.st, g: o.g, h: o.h, c: o.c, wall: o.wall }); } k.at();
  }
  function detail(k, r) {
    if (r[5] === 'l') return V.loft.detail(k, loft(r)); var x = r[10], all = 0; sides(r, function (s, n) { all += n * r[8]; });
    sides(r, function (s, n, l, i) {
      var o = front(r, s, n, l, i), c = 'i' + o.c + 'P', j, b, u, y, p; V.iron(k, r[5] === 'i' ? o : street(o), true);
      if (r[5] === 'm' && o.st > 1) {
        var bw = (l - 0.84) / n, ww = bw * 0.5, tr = /marble|lime|white|paint/.test(o.wall) ? 'sh' + o.wall + 'P' : o.wall === 'brown' || hash(r[0]) % 3 === 0 ? 'shBrownT' : 'shStone', arch = o.head === 'a', many = all > 60 && !(x.fine && !i), big = all > 95;
        for (j = 0; j < o.st - 1; j++) for (b = 0; b < n; b++) {
          u = 0.42 + (b + 0.5) * bw; y = o.g + j * o.f; if (big) { if (!arch) k.quad([u - ww / 2 - 0.14, y + o.f * 0.8, 0.09], [u + ww / 2 + 0.14, y + o.f * 0.8, 0.09], [u + ww / 2 + 0.14, y + o.f * 0.875, 0.09], [u - ww / 2 - 0.14, y + o.f * 0.875, 0.09], tr, P0); continue; } V.slab(k, u - ww / 2 - 0.13, u + ww / 2 + 0.13, y + o.f * 0.17, y + o.f * 0.2, 0.17, tr, { top: true });
          if (arch) { if (!many) V.ring(k, u, y + o.f * 0.85 - ww / 2, ww, 0.17, 0.12, tr, { key: true, n: 6, inner: false });
            if (x.fine && !i) { p = y + o.f * 0.91; V.run(k, u - ww / 2 - 0.42, u + ww / 2 + 0.42, p, [[0.2, 0], [0.42, 0.1], [0.42, 0.22], [0, 0.26]], tr); [-1, 1].forEach(function (q) { var a = u + q * (ww / 2 + 0.26); V.slab(k, a - 0.1, a + 0.1, p - 0.55, p, 0.3, tr, { under: true, top: false }); V.slab(k, a - 0.1, a + 0.1, p - 0.75, p - 0.55, 0.16, tr, { under: true, top: false }); }); }   // a slab on two brackets over each window
            if (x.fine && !i && !j && b === n / 2) { p = o.g + 0.36; var a0 = u - bw * 1.45, a1 = u + bw * 0.45, q; V.slab(k, a0, a1, p, p + 0.14, 0.8, tr, { under: true }); V.slab(k, a0, a1, p + 0.72, p + 0.86, 0.8, tr, { under: true, z0: 0.55 }); for (q = 0; q < 15; q++) k.lathe(a0 + 0.35 + (a1 - a0 - 0.7) * q / 14, 0.67, [[0.05, p + 0.14], [0.09, p + 0.32], [0.04, p + 0.6], [0.06, p + 0.72]], 5, tr); [a0 + 0.14, a1 - 0.14].forEach(function (e) { V.slab(k, e - 0.15, e + 0.15, p + 0.14, p + 0.9, 0.84, tr, { z0: 0.5 }); k.lathe(e, 0.67, [[0.13, p + 0.9], [0.06, p + 1.02], [0.2, p + 1.3], [0.17, p + 1.44], [0.05, p + 1.54], [0, p + 1.66]], 7, tr); }); }   // the balustrade under the middle windows of the second floor, an urn at either end
          }
          else { V.slab(k, u - ww / 2 - 0.14, u + ww / 2 + 0.14, y + o.f * 0.8, y + o.f * 0.875, o.head === 's' ? 0.13 : 0.09, tr, { under: true }); if (o.head === 's' && !many) k.poly([[u - ww / 2 - 0.2, y + o.f * 0.875, 0.2], [u + ww / 2 + 0.2, y + o.f * 0.875, 0.2], [u + ww * 0.3, y + o.f * 0.905, 0.2], [u, y + o.f * 0.92, 0.2], [u - ww * 0.3, y + o.f * 0.905, 0.2]], tr, { n: [0, 0, 1] }); }
        }
        if (x.q) for (y = o.g + 0.3; y < o.top - 0.6; y += 0.9) [0, l - 0.5].forEach(function (a) { V.slab(k, a, a + 0.5, y, y + 0.55, 0.08, tr); });
        var N = Math.max(2, Math.round(l / (big ? 2 : 1.1))); for (j = 0; j <= N; j++) { u = 0.18 + (l - 0.36) * j / N; b = j === 0 || j === N ? 0.17 : 0.09; V.slab(k, u - b, u + b, o.H - o.h * (b > 0.1 ? 0.95 : 0.7), o.H - o.h * 0.32, b > 0.1 ? 0.7 : 0.55, c, { under: true, top: false }); }
        if (x.esc && !i && n > 1) V.escape(k, 0.42 + bw * (n % 2 ? Math.floor(n / 2) + 0.5 : n / 2), Math.min(3.4, l * 0.55), Array.apply(null, Array(o.st - 1)).map(function (v, q) { return o.g + q * o.f + 0.45; }), { bars: 0.42 });
      }
      if (x.y && l > 6 && !i && x.ped) { p = r[5] === 'i' ? o.ped : Math.min(5, l * 0.45); V.text(k, String(x.y), l / 2, o.H + p * 0.05, p * 0.09, r[5] === 'i' ? 0.73 : 0.63, /dark|black|red|olive/.test(o.c) ? 'vWhite' : 'vIron', { w: 1 }); }
      if (x.urn) [0.35, l - 0.35].forEach(function (a) { k.lathe(a, 0.45, [[0.2, o.H], [0.1, o.H + 0.22], [0.27, o.H + 0.55], [0.24, o.H + 0.75], [0.08, o.H + 0.95], [0, o.H + 1.2]], 6, c); });
      if (x.pl && !i && l > 5) {
        p = plat(o, l, r); k.quad([p[0], 0.5, 1.15], [p[1], 0.5, 1.15], [p[1], 0.5, 0.05], [p[0], 0.5, 0.05], 'shVault'); V.slab(k, p[0], p[1], 0.36, 0.5, 1.17, 'vIron', { top: false, under: true, z0: 1.0 }); for (u = p[0] + 0.15; u < p[1]; u += 1.6) k.box(u, 1.05, 0.09, 0.09, 0.1, 0.4, 'vIron', P0);
        for (j = 0; j < 2; j++) { u = p[2] ? p[0] - 0.3 * (j + 1) : p[1] + 0.3 * j; V.slab(k, u, u + 0.3, 0.32 - j * 0.13, 0.37 - j * 0.13, 1.0, 'vIron', { under: true, z0: 0.15 }); }
      }
    }); k.at();
  }
  function loft(r) { return r.loft || (r.loft = [r[0], r[1], r[2], r[3], r[4], r[6], r[7], r[8], r[9].filter(function (v, i) { return i % 2 === 0; }), r[11]]); }
  // what the report tells of one house and the list has no word for
  var LOOK = { '443-445 Broadway': { p: 'cream', fine: 1, esc: 0 } }; V.SOHO.forEach(function (G) { G.forEach(function (r) { if (LOOK[r[0]]) Object.assign(r[10], LOOK[r[0]]); }); });
  V.SOHO.forEach(function (G, gi) {
    G.forEach(function (r) { if (r[5] === 'l') V.loft.fronts(loft(r)).forEach(function (o) { o.r = r; o.G = G; V.GRAND.push(o); }); else sides(r, function (s, n, l, i) { var o = front(r, s, n, l, i); if (l > 2.6) V.GRAND.push({ a: o.a, b: o.b, H: o.H, g: o.g, n: n, c: o.c, d: o.d, r: r, G: G }); }); });   // (the shops between the columns: shopfront.js)
    L.add('soho' + gi, { local: true, rows: G, x: G[0][1], z: G[0][2], near: 90, high: 18, cut: G.map(function (r) { return [r[1], r[2], 0.8]; }), shell: function (k) { G.forEach(function (r) { shell(k, r); }); }, detail: G.map(function (r) { return function (k) { detail(k, r); }; }) });
  });
})();
