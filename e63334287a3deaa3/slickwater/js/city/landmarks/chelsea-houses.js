/*
 * The old houses of Chelsea (20th to 23rd, Eighth to Tenth), Gramercy Park, East 19th Street and Stuyvesant Square: each from its own record in the landmark
 * commission's data (chelsearows.js, made by tools/landmarks/chelsea-rows.py), drawn with the Villages' house maker (villagehouse.js: V.house, V.rowFront).
 * LOOK corrects by address what the record does not say; EXTRA adds what a house is known for, in its front's frame (x along it, z toward the street).
 */
(function () {
  'use strict';
  var L = RP.Landmarks, V = RP.Villages, R = V.CHELSEA, P0 = { plain: true }, LOOK = {}, EXTRA = {};
  function each(s, street, o) { s.split(' ').forEach(function (n) { LOOK[n + ' ' + street] = Object.assign({}, LOOK[n + ' ' + street], o); }); }
  // Cushman Row (1840): seven alike, red brick, brown stoops, wreaths round the attic windows, gardens behind iron fences
  each('406 408 410 412 414 416 418', 'West 20th', { c: 'red', t: 'greek', six: true, tr: 'white', shut: false, vine: null, stone: 'vBrown', bh: 1.5, yard: 3.1, wreath: true });
  // the painted fronts of East 19th Street between Irving Place and Third
  each('127 139 146', 'East 19th', { c: 'cream', tile: true }); each('129 141', 'East 19th', { c: 'pink', tile: true }); each('132 142 144', 'East 19th', { c: 'white' }); each('135 145', 'East 19th', { c: 'grey' }); each('128 130 134', 'East 19th', { c: 'red', shut: true });
  each('3 4', 'Gramercy Park West', { c: 'red', t: 'greek', lace: true, vine: null, shut: false }); each('1 2 5', 'Gramercy Park West', { c: 'red', t: 'greek' });
  each('2', 'Rutherford Place', { c: 'brown' });
  // the other houses of West 20th to 22nd stand back too
  R.forEach(function (G) { G.forEach(function (r) { if (/ West 2[012]/.test(r[0]) && +r[0].split(' ')[0] >= 400 && r[9] > 1 && !(r[11] & 1)) { var o = LOOK[r[0]] = LOOK[r[0]] || {}; if (!o.yard) o.yard = 2.9; } }); });
  function fronts(r) { var F = V.rowFront(r), o = LOOK[r[0]]; if (o) F.forEach(function (f) { Object.assign(f, o); });
    var q = V.CHREACH && V.CHREACH[r[0]], f = F[0], n = Math.max(1, Math.round((f.bh || 0) / 0.18)); if (q && f.bh) f.walk = Math.min(f.walk || 99, 1.21 + Math.max(q, 0.4 + n * 0.215)); return F; }      // (as far out as the laser scan saw it, and never steeper than one can climb)
  function door(f) { var l = f._l; return l.e + (l.di + 0.5) * l.bw; }
  function more(k, f, near) {
    if (f.side || !(f.yard || f.wreath || f.lace || f.tile)) return; var len = V.front(k, f.a, f.b), l = f._l, x = door(f), i, top = l.F[l.F.length - 1];
    if (f.yard && near) { [[0.05, x - 1], [x + 1, len - 0.05]].forEach(function (s) { if (s[1] - s[0] < 0.5) return; V.fence(k, s[0], f.yard, s[1], f.yard, 0, 1.05, { gap: 0.2 }); k.box((s[0] + s[1]) / 2, f.yard - 0.55, s[1] - s[0] - 0.2, 0.6, 0, 0.55, 'vIvy', P0); }); }
    if (f.wreath && near) for (i = 0; i < f.n; i++) V.loop(k, l.e + (i + 0.5) * l.bw, top[0] + (top[1] - top[0]) * 0.55, 0.78, 0.07, 0.09, 'vBrown', 12);
    if (f.tile) { k.quad([-0.1, f.H - 0.5, 0.75], [len + 0.1, f.H - 0.5, 0.75], [len + 0.1, f.H + 0.35, 0], [-0.1, f.H + 0.35, 0], 'chTile'); if (near) k.quad([x - 1.1, l.F[0][0] + 2.7, 0.8], [x + 1.1, l.F[0][0] + 2.7, 0.8], [x + 1.1, l.F[0][0] + 3.25, 0], [x - 1.1, l.F[0][0] + 3.25, 0], 'chTile'); }
    if (f.lace) {   // a porch of cast iron as fine as lace, the width of the house
      var y = l.F[0][0], z = 1.7, h = y + 3.4; k.box(len / 2, z / 2, len - 0.5, z, y - 0.16, y, 'vIron', { plain: true, under: true }); k.quad([0.2, h, z + 0.15], [len - 0.2, h, z + 0.15], [len - 0.2, h + 0.5, 0], [0.2, h + 0.5, 0], 'vIron', { plain: true });
      if (near) { var n = 5, w = (len - 0.6) / (n - 1); for (i = 0; i < n; i++) { var u = 0.3 + i * w; k.box(u, z, 0.07, 0.07, 0, h, 'vIron', P0); [0.5, 1.2, 1.9, 2.6].forEach(function (q) { [-0.13, 0.13].forEach(function (d) { if (u + d > 0.2 && u + d < len - 0.2) V.loop(k, u + d, y + q + 0.3, 0.13, 0.03, z, 'vIron', 6); }); }); if (i < n - 1) for (var j = 0; j < 5; j++) V.loop(k, u + (j + 0.5) * w / 5, h - 0.2, 0.16, 0.03, z, 'vIron', 6); } V.fence(k, 0.3, z, x - 0.8, z, y, 0.95, { gap: 0.16 }); if (len - 0.3 > x + 0.8) V.fence(k, x + 0.8, z, len - 0.3, z, y, 0.95, { gap: 0.16 }); if (/^4 /.test(f.addr)) [-1, 1].forEach(function (q) { V.lantern(k, x + q * 0.95, 1.9, z + 1.6, 0.75); k.box(x + q * 0.95, z + 1.6, 0.09, 0.09, 0, 1.9, 'vIron', P0); }); }
    }
  }
  L.style('chTile', { kind: 0, tex: 'brickold', wall: '#7f4a36', jw: 0.28, jh: 0.4 });
  R.forEach(function (G, gi) {
    var c = G[0], all = null, own = function (r) { if (!r.F) { r.F = fronts(r); r.F[0].addr = r[0]; } return r.F; }, list = function () { return all || (all = G.map(own)); };
    L.add('oldRows' + gi, {
      local: true, rows: G, x: c[1], z: c[2], near: 62, high: 14, cut: G.map(function (r) { return [r[1], r[2], 0.8]; }),
      shell: function (k) {
        G.forEach(function (r, i) {
          k.at(); var F = list()[i], f = F[0], sides = r[12].filter(function (v, j) { return j === 0 || j % 2; }); V.body(k, r[3], f.H, { fronts: sides, par: f.dorm || f.mans ? 0 : 0.35, s: f.c === 'brown' || i % 3 ? 'vParty' : 'h' + f.c + 'P' });
          (r[13] || []).forEach(function (w) { k.prism(w[1], w[2], w[0], 'vParty', { fl: 1, top: 'vTar' }); if (w[2] < 1) V.hard(k, w[1], 0, w[0]); });   // the wings behind it, what stands on its roof
          F.forEach(function (q) { V.house(k, q, false); V.houseSolid(k, q); more(k, q, false); }); if (f.yard) { V.front(k, f.a, f.b); var x = door(f), n = Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]); [[0.05, x - 1], [x + 1, n - 0.05]].forEach(function (s) { if (s[1] - s[0] > 0.5) V.solid(k, s[0], s[1], f.yard - 0.05, f.yard + 0.05, 0, 1.05); }); }
          if (!f.dorm && !f.mans && i % 2) { k.at(); k.box((f.a[0] + f.b[0]) * 0.2 + r[1] * 0.6, (f.a[1] + f.b[1]) * 0.2 + r[2] * 0.6, 0.6, 1.2, f.H, f.H + 1.4, 'vParty', P0); }
        });
      },
      detail: G.map(function (r) { return function (k) { own(r).forEach(function (f) { V.house(k, f, true); more(k, f, true); }); }; })
    });
  });
})();
