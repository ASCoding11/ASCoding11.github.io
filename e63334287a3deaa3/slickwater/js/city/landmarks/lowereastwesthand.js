/*
 * Three by hand between West 14th and 23rd Street: Our Lady of Guadalupe (two row houses of 14th Street behind a Spanish Baroque front of 1921), the brick church on 23rd Street
 * that has been a synagogue since 1920, and the seminary's hall on Tenth Avenue (Charles C. Haight, 1895: red brick, Collegiate Gothic; a hotel today).
 * Outlines and heights: the City's 3D model and the laser scan of 2017. How the fronts are divided, and all the ornament, is our own reading: no photograph was compared.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, V = RP.Villages, P0 = { plain: true }, U = { under: true };
  S('lwbW', { kind: 1, bay: 2.45, fh: 3.4, w: 1.05, h: 2.05, sill: 0.7, px: 1, py: 2, dep: 0.2, tex: 'stone', wall: '#6d5546', mu: '#3f3029', bl: 0.5, lit: 0.8, e: 0.3 }); S('lwbP', { kind: 0 }, 'lwbW');
  S('lwrP', { kind: 0, tex: 'brick', wall: '#74463a', grit: 1 }); S('lwhW', { kind: 1, bay: 3.1, fh: 3.7, w: 1.7, h: 2.3, sill: 0.75, px: 3, py: 3, fr: 0.05, dep: 0.26, tex: 'brick', wall: '#7a4237', mu: '#b7ab96', bl: 0.35, lit: 0.8, e: 0.4 }); S('lwhP', { kind: 0 }, 'lwhW'); S('lwSt', { kind: 0, tex: 'stone', wall: '#b1a58e', rough: 0.9 });
  function solidQ(k, a, b, c, d, z, s) { k.quad([a, c, z], [b, c, z], [b, d, z], [a, d, z], s, P0); }
  function pointed(k, x, y, w, h, z, s) { var P = [[x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z], [x + w * 0.3, y + h + w * 0.42, z], [x, y + h + w * 0.66, z], [x - w * 0.3, y + h + w * 0.42, z], [x - w / 2, y + h, z]]; k.poly(P, s, { n: [0, 0, 1] }); return P; }
  function rim(k, P, z, s, t) { for (var i = 2; i < P.length; i++) { var a = P[i], b = P[(i + 1) % P.length]; V.stroke(k, a[0], a[1], b[0], b[1], t || 0.24, z, s); } var c = P[1], d = P[2]; V.stroke(k, c[0], c[1], d[0], d[1], t || 0.24, z, s); }
  // a pitched roof over a wing: its gable A-B and the far one D-C
  function roof(k, A, B, C, D, e, r, s) { k.at(); var v = function (p, y) { return [p[0], y, p[1]]; }, m = function (p, q) { return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; }, f = m(A, B), b = m(C, D); k.quad(v(B, e), v(C, e), v(b, r), v(f, r), 'vSlate', P0); k.quad(v(D, e), v(A, e), v(f, r), v(b, r), 'vSlate', P0); [[A, f, B], [B, f, A], [D, b, C], [C, b, D]].forEach(function (t) { k.poly([v(t[0], e), v(t[1], r), v(t[2], e)], s); }); }

  // ------------------------------------------------------------------ Our Lady of Guadalupe. In its front's frame: 15.2 m wide, seen from the south side of the street
  var GA = [-138.1, 2440.1], GB = [-122.9, 2440.1], GP = [-138.1, 2440.1, -138.1, 2420.5, -122.9, 2420.5, -122.9, 2440.1], GH = 18.9;
  L.add('lwGuadalupe', { local: true, x: -130.5, z: 2430, near: 80, high: 14, cut: [[-135.6, 2426, 0.8], [-128.1, 2422.5, 0.8]], shell: function (k) {
    k.at(); V.hard(k, L.wound(GP), 0, GH); k.prism(L.wound(GP), 0, GH, 'lwbW', { fl: 5, top: 'vTar' }); V.body(k, [-138, 2420.5, -138, 2406.9, -122.9, 2406.9, -122.9, 2420.5], 11, { par: 0, s: 'vParty' });
    var f = V.front(k, GA, GB), m = f / 2; V.slab(k, m - 4.6, m + 4.6, 0, 8.7, 0.35, 'lwSt'); V.run(k, 0, f, GH - 0.9, V.belt(0.9, 0.8), 'lwbP');
  }, detail: function (k) {
    var f = V.front(k, GA, GB), m = f / 2, i, z = 0.37, s = 'lwSt';
    V.slab(k, m - 2.6, m + 2.6, 0, 0.5, 1.6, s); V.slab(k, m - 2.2, m + 2.2, 0.5, 0.75, 1, s);
    k.quad([m - 1.1, 0.75, z + 0.02], [m + 1.1, 0.75, z + 0.02], [m + 1.1, 3.4, z + 0.02], [m - 1.1, 3.4, z + 0.02], 'vDoor', P0); V.pane(k, V.round(m, 3.4, 2.2, 0.01), z + 0.03, 'stG'); V.ring(k, m, 3.4, 2.2, 0.35, z + 0.2, s, { n: 10, inner: false, key: true });
    [-1, 1].forEach(function (e) {      // pairs of columns, their urns, the scrolls beside the niche, a lantern, a lower door each side
      [1.75, 2.45].forEach(function (d) { k.lathe(m + e * d, 0.85, [[0.26, 0.5], [0.26, 0.9], [0.18, 1], [0.15, 4.2], [0.25, 4.5], [0.25, 4.65]], 8, s); }); V.slab(k, m + e * 2.1 - 0.7, m + e * 2.1 + 0.7, 0.5, 0.9, 1.1, s);
      k.lathe(m + e * 2.45, 0.7, [[0.12, 5.4], [0.28, 5.8], [0.2, 6.1], [0.06, 6.3], [0.02, 6.6]], 7, s); V.stroke(k, m + e * 2.3, 5.5, m + e * 1.3, 6.6, 0.3, z + 0.12, s); V.stroke(k, m + e * 1.3, 6.6, m + e * 1.05, 7.7, 0.26, z + 0.12, s); V.lantern(k, m + e * 3.3, 3.1, 0.75, 0.7);
      solidQ(k, m + e * 3.9 - 0.5, m + e * 3.9 + 0.5, 0.15, 2.4, z + 0.02, 'vDoor'); V.slab(k, m + e * 3.9 - 0.7, m + e * 3.9 + 0.7, 2.4, 2.65, z + 0.15, s, U);
      solidQ(k, m + e * 3.7 - 0.5, m + e * 3.7 + 0.5, 4.4, 6.6, z + 0.02, 'vSashK'); V.slab(k, m + e * 3.7 - 0.7, m + e * 3.7 + 0.7, 6.6, 6.85, z + 0.18, s, U); V.slab(k, m + e * 3.7 - 0.7, m + e * 3.7 + 0.7, 4.2, 4.4, z + 0.18, s, U);
    });
    V.slab(k, m - 2.9, m + 2.9, 4.65, 5.05, 1.25, s, U); V.slab(k, m - 2.75, m + 2.75, 5.05, 5.4, 1.05, s); V.pane(k, V.round(m, 5.7, 1.5, 1.4), z + 0.02, 'stG'); V.ring(k, m, 7.1, 1.5, 0.22, z + 0.15, s, { n: 8, inner: false });
    V.fence(k, m - 2.8, 1.2, m + 2.8, 1.2, 5.05, 0.85, { gap: 0.16 }); V.slab(k, m - 4.8, m + 4.8, 8.4, 8.75, 0.75, s, U); V.cross(k, m, 8.75, 0.45, 1.5, 'vGold', 0.13);
    var n = 'NUESTRA SENORA DE GUADALUPE', h = Math.min(0.36, 8.6 / V.width(n, 1)); V.text(k, n, m, 7.98, h, z + 0.03, 'vBlack', { w: 1.1 });
    for (i = 0; i < 6; i++) { var x = f * (i + 0.5) / 6; [9.6, 13.4].forEach(function (y) { V.slab(k, x - 0.8, x + 0.8, y + 2.9, y + 3.1, 0.2, 'lwbP', U); }); }
  } });

  // ------------------------------------------------------------------ the synagogue on 23rd Street: a plain brick church with a gable, three tall round-headed windows
  var EA = [-130.8, 1768.8], EB = [-145.7, 1768.8];
  L.add('lwEmunath', { local: true, x: -138.2, z: 1781.5, near: 70, high: 14, cut: [[-138.2, 1781.5, 0.8]], shell: function (k) {
    V.body(k, [-145.7, 1769.1, -130.8, 1769.1, -130.7, 1794.1, -145.7, 1794.1], 14.6, { par: 0, s: 'lwrP' }); roof(k, [-130.8, 1769.1], [-145.7, 1769.1], [-145.7, 1794.1], [-130.7, 1794.1], 14.6, 18, 'lwrP');
    var f = V.front(k, EA, EB), m = f / 2; k.poly([[0, 0, 0], [f, 0, 0], [f, 14.9, 0], [m, 18.6, 0], [0, 14.9, 0]], 'lwrP', { n: [0, 0, 1] }); k.poly([[f, 14, -0.35], [0, 14, -0.35], [0, 14.9, -0.35], [m, 18.6, -0.35], [f, 14.9, -0.35]], 'lwrP', { n: [0, 0, -1] });
    [[m, 2.4, 7.2], [m - 4.5, 1.6, 5.6], [m + 4.5, 1.6, 5.6]].forEach(function (w) { V.pane(k, V.round(w[0], 5.6, w[1], w[2] - w[1] / 2), 0.05, 'stG'); }); V.stroke(k, 0, 14.9, m, 18.6, 0.4, 0.25, 'lwSt'); V.stroke(k, m, 18.6, f, 14.9, 0.4, 0.25, 'lwSt');
  }, detail: function (k) {
    var f = V.front(k, EA, EB), m = f / 2, s = 'lwSt', n = 'CONG. EMUNATH ISRAEL', h = Math.min(0.5, 8 / V.width(n, 1));
    [[m, 2.4, 7.2], [m - 4.5, 1.6, 5.6], [m + 4.5, 1.6, 5.6]].forEach(function (w) { V.ring(k, w[0], 5.6 + w[2] - w[1] / 2, w[1], 0.32, 0.18, s, { n: 10, inner: false, key: true }); V.slab(k, w[0] - w[1] * 0.65, w[0] + w[1] * 0.65, 5.35, 5.6, 0.22, s, U); V.stroke(k, w[0], 5.6, w[0], 5.6 + w[2], 0.1, 0.1, s); [2, 4].forEach(function (y) { V.stroke(k, w[0] - w[1] / 2, 5.6 + y, w[0] + w[1] / 2, 5.6 + y, 0.09, 0.1, s); }); });
    V.slab(k, m - 5.6, m + 5.6, 0, 0.3, 1.2, s); [-4.3, 0, 4.3].forEach(function (d) { solidQ(k, m + d - 0.9, m + d + 0.9, 0.3, 2.9, 0.06, 'vDoor'); V.ring(k, m + d, 2.9, 1.8, 0.26, 0.16, s, { n: 8, inner: false }); V.pane(k, V.round(m + d, 2.9, 1.8, 0.01), 0.07, 'stG'); });
    V.slab(k, 0, f, 4.75, 5, 0.16, s, U); V.text(k, n, m, 4.15, h, 0.05, 'vGold', { w: 1.1 }); [0, 1].forEach(function (e) { var P = [], i; for (i = 0; i < 3; i++) { var a = Math.PI / 2 + e * Math.PI + i * Math.PI * 2 / 3; P.push([m + Math.cos(a) * 0.85, 15.3 + Math.sin(a) * 0.85]); } for (i = 0; i < 3; i++) V.stroke(k, P[i][0], P[i][1], P[(i + 1) % 3][0], P[(i + 1) % 3][1], 0.12, 0.1 + e * 0.012, 'vGold'); });
    for (var y = 0; y < 2; y++) V.slab(k, y ? f - 0.8 : 0, y ? f : 0.8, 0, 14.6, 0.16, 'lwrP');
  } });

  // ------------------------------------------------------------------ the seminary's hall: two wings under slate at Tenth Avenue and 20th Street, the entrance block between them and the garden
  var HS = [-806.3, 1925.8, -739.7, 1925.8, -739.7, 1937.8, -806.3, 1937.8], HW = [-800.3, 1937.7, -782.6, 1937.7, -782.6, 1971.3, -800.3, 1971.3], HN = [-800, 1971.2, -778.5, 1971.2, -778.5, 1982, -800, 1982], E1 = 14.8;
  function sides() { return [[[-806.3, 1925.8], [-806.3, 1937.8]], [[-800.3, 1937.8], [-800.3, 1971.2]], [[-800, 1971.2], [-800, 1982]], [[-800, 1982], [-778.5, 1982]]]; }
  L.add('lwSeminaryHall', { local: true, x: -789, z: 1948, near: 105, high: 20, cut: [[-776.5, 1948.1, 0.8]], shell: function (k) {
    k.at(); [HS, HW, HN].forEach(function (P, i) { P = L.wound(P); V.hard(k, P, 0, i === 2 ? 17.6 : E1); k.prism(P, 0, i === 2 ? 17.6 : E1, 'lwhW', { fl: i === 2 ? 5 : 4, top: 'vTar' }); if (i === 2) k.parapet(P, 17.6, 1, 'lwhP', 0.35); });
    roof(k, [-806.3, 1937.8], [-806.3, 1925.8], [-739.7, 1925.8], [-739.7, 1937.8], E1, 22, 'lwhP'); roof(k, [-782.6, 1933], [-800.3, 1933], [-800.3, 1971.3], [-782.6, 1971.3], E1, 21.6, 'lwhP'); k.at(); [[-790, 1931.8], [-768, 1931.8], [-750, 1931.8], [-791.4, 1955]].forEach(function (p) { k.box(p[0], p[1], 1.6, 1.1, 20, 24.4, 'lwhP', P0); });
  }, detail: function (k) {
    sides().forEach(function (e, j) {
      var a = e[0], b = e[1], f = V.front(k, a, b), top = j > 1 ? 17.6 : E1, i, s = 'lwSt'; V.slab(k, 0, f, 0, 0.9, 0.14, s); [3.75, top - 0.35].forEach(function (y) { V.slab(k, 0, f, y - 0.12, y + 0.16, 0.13, s, U); });
      for (i = 0; i * 0.9 < top - 1; i++) [0, 1].forEach(function (q) { var w = i % 2 ? 0.5 : 0.3; V.slab(k, q ? f - w : 0, q ? f : w, 0.9 + i * 0.9, 1.25 + i * 0.9, 0.05, s, { top: false }); });
      if (j === 1) {      // the way in: a pointed arch with stone about it, dormers over the eaves, buttresses
        var P = pointed(k, f / 2, 0.2, 2.6, 2.3, 0.1, 'vDoor'); rim(k, P, 0.24, s, 0.36); V.slab(k, f / 2 - 2.4, f / 2 + 2.4, 0, 0.2, 1.4, s); [-1, 1].forEach(function (q) { V.lantern(k, f / 2 + q * 2.1, 2.4, 0.4, 0.8); });
        for (i = 0; i < 4; i++) { var x = f * (i + 0.5) / 4; k.poly([[x - 1.4, top - 0.1, 0.02], [x + 1.4, top - 0.1, 0.02], [x + 1.4, top + 1.9, 0.02], [x, top + 3.6, 0.02], [x - 1.4, top + 1.9, 0.02]], 'lwhP', { n: [0, 0, 1] }); solidQ(k, x - 0.7, x + 0.7, top + 0.3, top + 1.9, 0.06, 'vSashK'); V.stroke(k, x - 1.4, top + 1.9, x, top + 3.6, 0.26, 0.12, s); V.stroke(k, x, top + 3.6, x + 1.4, top + 1.9, 0.26, 0.12, s); [-1, 1].forEach(function (q) { k.quad([x + q * 1.4, top, 0], [x + q * 1.4, top, -2.6], [x, top + 3.6, -4.2], [x, top + 3.6, 0], 'vSlate', { plain: true, two: true }); }); if (i === 1 || i === 3) V.slab(k, f * i / 4 - 0.35, f * i / 4 + 0.35, 0, 11, 0.6, 'lwhP'); }
      }
      if (!j) { var Q = pointed(k, f / 2, 5.2, 3.6, 5.2, 0.08, 'stG'); rim(k, Q, 0.2, s, 0.3); [-0.6, 0.6].forEach(function (d) { V.stroke(k, f / 2 + d, 5.2, f / 2 + d, 11.4, 0.12, 0.16, s); }); V.stroke(k, 0, top, f / 2, 22.2, 0.4, 0.2, s); V.stroke(k, f / 2, 22.2, f, top, 0.4, 0.2, s); }
    });
  } });
})();
