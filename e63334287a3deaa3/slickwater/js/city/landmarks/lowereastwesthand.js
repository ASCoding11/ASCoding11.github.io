/*
 * The seminary's hall on Tenth Avenue at 20th Street (Charles C. Haight, 1895: red brick, Collegiate Gothic; a hotel today). Outline and heights: the City's 3D model and the laser
 * scan of 2017. How the fronts are divided, and all the ornament, is our own reading: no photograph was compared.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, V = RP.Villages, P0 = { plain: true }, U = { under: true };
  S('lwhW', { kind: 1, bay: 3.1, fh: 3.7, w: 1.7, h: 2.3, sill: 0.75, px: 3, py: 3, fr: 0.05, dep: 0.26, tex: 'brick', wall: '#7a4237', mu: '#b7ab96', bl: 0.35, lit: 0.8, e: 0.4 }); S('lwhP', { kind: 0 }, 'lwhW'); S('lwSt', { kind: 0, tex: 'stone', wall: '#b1a58e', rough: 0.9 });
  function solidQ(k, a, b, c, d, z, s) { k.quad([a, c, z], [b, c, z], [b, d, z], [a, d, z], s, P0); }
  function pointed(k, x, y, w, h, z, s) { var P = [[x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z], [x + w * 0.3, y + h + w * 0.42, z], [x, y + h + w * 0.66, z], [x - w * 0.3, y + h + w * 0.42, z], [x - w / 2, y + h, z]]; k.poly(P, s, { n: [0, 0, 1] }); return P; }
  function rim(k, P, z, s, t) { for (var i = 2; i < P.length; i++) { var a = P[i], b = P[(i + 1) % P.length]; V.stroke(k, a[0], a[1], b[0], b[1], t || 0.24, z, s); } var c = P[1], d = P[2]; V.stroke(k, c[0], c[1], d[0], d[1], t || 0.24, z, s); }
  // a pitched roof over a wing: its gable A-B and the far one D-C
  function roof(k, A, B, C, D, e, r, s) { k.at(); var v = function (p, y) { return [p[0], y, p[1]]; }, m = function (p, q) { return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; }, f = m(A, B), b = m(C, D); k.quad(v(B, e), v(C, e), v(b, r), v(f, r), 'vSlate', P0); k.quad(v(D, e), v(A, e), v(f, r), v(b, r), 'vSlate', P0); [[A, f, B], [B, f, A], [D, b, C], [C, b, D]].forEach(function (t) { k.poly([v(t[0], e), v(t[1], r), v(t[2], e)], s); }); }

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
