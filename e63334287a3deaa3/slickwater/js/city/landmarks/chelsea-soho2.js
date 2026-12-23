/*
 * SoHo's newer buildings, by hand: what stands today where the city's register still has parking lots. A landmark here takes its building out of the lists by itself (landmarks.js).
 * Outlines and heights from the City's model; fronts from general knowledge, no photograph compared.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, D = L.D, PI = Math.PI, V = RP.Villages, P0 = { plain: true }, U = { plain: true, under: true };
  function glass(n, frame, gl, o) { S(n, Object.assign({ kind: 1, bay: 3.1, fh: 3.6, w: 2.86, h: 3.3, sill: 0.12, n: 1, px: 1, py: 1, dep: 0.16, fr: 0.08, tex: 'stucco', wall: frame, mu: frame, bl: 0.3, lit: 1, e: 0, grit: 0.4, rough: 0.5 }, gl ? { gl: gl } : {}, o || {})); S(n + 'P', { kind: 0 }, n); S(n + 'G', { fh: 5, w: 2.94, h: 4.5, sill: 0.15, bl: 0, lit: 2.4 }, n); }
  V.glass = glass; glass('nvS', '#3a4045'); S('nvBlue', { gl: '#274f8c', bl: 0 }, 'nvS'); S('nvRed', { gl: '#8c2f28', bl: 0 }, 'nvS'); glass('mwW', '#a9aca8'); glass('mwZ', '#575b5c', null, { bay: 2.6, w: 2.0, h: 2.7, sill: 0.45 }); glass('pvW', '#c9c8c2', null, { bay: 2.8, fh: 5.4, w: 2.66, h: 4.9, bl: 0, lit: 3 });
  // ------------------------------------------------------------------ Grand Street from Broadway to Mercer Street (2006): a dark steel frame as regular as the iron fronts around it, big sheets of glass, some blue, some red
  var B = [870.3, 4185.4, 868.9, 4206.4, 808.4, 4202.2, 809.8, 4181.2], T = [[[857.2, 4184.4, 856.5, 4194.3, 817.7, 4191.6, 818.4, 4181.8], 53.2, 9], [[866.9, 4185.1, 866.2, 4195, 856.5, 4194.3, 857.2, 4184.4], 45.5, 7], [[818.4, 4181.8, 817.7, 4191.6, 813.8, 4191.3, 814.4, 4181.5], 49.2, 8]];
  // its shops on all three streets (shopfront.js), a door in every third sheet of glass
  var BS = [[[808.4, 4202.2], [868.9, 4206.4], 19], [[809.8, 4181.2], [808.4, 4202.2], 7], [[868.9, 4206.4], [870.3, 4185.4], 7]]; V.GRAND = V.GRAND || []; BS.forEach(function (s) { V.GRAND.push({ a: s[0], b: s[1], H: 22.3, g: 5, n: s[2], d: 0, c: 'dark', e: 0.1 }); });
  function tint(k, P, y0, y1, fl, seed) {   // coloured sheets in front of some of the windows
    var n = P.length / 2, i, j, f; for (i = 0; i < n; i++) { var a = [P[i * 2], P[i * 2 + 1]], q = (i + 1) % n, b = [P[q * 2], P[q * 2 + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.round(l / 3.1); if (l < 9) continue; var ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l, w = l / m, h = (y1 - y0) / fl; for (j = 0; j < m; j++) for (f = 0; f < fl; f++) { var r = (j * 7 + f * 13 + i * 5 + seed) % 11; if (r > 1) continue; var s = j * w, e = s + w; k.wall(a[0] + ux * s + uz * 0.06, a[1] + uz * s - ux * 0.06, a[0] + ux * e + uz * 0.06, a[1] + uz * e - ux * 0.06, y0 + f * h, y0 + (f + 1) * h, r ? 'nvRed' : 'nvBlue', { n: 1, fl: 1 }); } }
  }
  L.add('sohoSteel', { local: true, x: 838.9, z: 4187.9, near: 150, high: 40, cut: [[838.9, 4187.9, 1.5]],
    shell: function (k) {
      var P = L.wound(B); k.prism(P, 0, 5, 'nvSG', { fl: 1 }); k.prism(P, 5, 22.3, 'nvS', { fl: 5 }); k.cap(P, 22.3, 'gravel'); [5, 22].forEach(function (y) { D.band(k, P, y - 0.2, 'nvSP', 0.3); }); k.parapet(P, 22.3, 0.8, 'nvSP');
      T.forEach(function (t) { var Q = L.wound(t[0]); k.prism(Q, 22.3, t[1], 'nvS', { fl: t[2] }); k.cap(Q, t[1], 'gravel'); D.band(k, Q, t[1] - 0.3, 'nvSP', 0.3); }); [[828.2, 4186.8, 9, 5, 56.4], [850.2, 4188.2, 8, 5, 56.4]].forEach(function (b) { k.box(b[0], b[1], b[2], b[3], 53.2, b[4] + 1.5, 'nvSP', { yaw: -0.07, top: 'gravel' }); });
      D.block(k, P, 22);
    },
    detail: function (k) {
      var P = L.wound(B); BS.forEach(function (s, q) { var l = V.front(k, s[0], s[1]); for (var i = 1; i < s[2]; i += 3) V.ironDoor(k, 0.1 + (l - 0.2) * (i + 0.5) / s[2], 0.16, 'nvSP', q ? 5 : 0); }); k.at(); tint(k, P, 5, 22.3, 5, 3); T.forEach(function (t, i) { tint(k, L.wound(t[0]), 22.3, t[1], t[2], i); });
      D.along(k, P, 6.2, function () { k.box(0, 0.12, 0.34, 0.24, 0, 22, 'nvSP', P0); }, { ends: true, e: 0.3 });
    } });
  // ------------------------------------------------------------------ two houses back to back (2009): pale steel and glass on West Broadway, narrow grey bays on Wooster Street
  L.add('sohoMews', { local: true, x: 587.5, z: 4267.6, near: 120, high: 30, cut: [[587.5, 4267.6, 1.5], [620.5, 4268.7, 1.5]],
    shell: function (k) {
      [[[596.9, 4250.7, 576.6, 4249.4, 573.6, 4282, 594.9, 4283.2], 29.3, 'mwW', [586, 4266, 13, 24, 32.6], [589.6, 4268.4, 7.6, 8, 37.6]], [[636.9, 4245.8, 634.2, 4290.8, 612.2, 4289.4, 615.2, 4244.4], 25.1, 'mwZ', [622.8, 4267, 13.6, 38, 28.4], [619, 4270.6, 8, 8, 33.3]]].forEach(function (b) {
        var P = L.wound(b[0]), H = b[1], s = b[2]; k.prism(P, 0, 5, s + 'G', { fl: 1 }); k.prism(P, 5, H, s, { fl: Math.round((H - 5) / 3.6) }); k.cap(P, H, 'gravel'); k.parapet(P, H, 0.9, s + 'P'); D.band(k, P, 4.8, s + 'P', 0.3); k.box(b[3][0], b[3][1], b[3][2], b[3][3], H, b[3][4], s, { yaw: -0.07, top: 'gravel', fl: 1 }); k.box(b[4][0], b[4][1], b[4][2], b[4][3], H, b[4][4], s + 'P', { yaw: -0.07, top: 'gravel' }); D.block(k, P, H);
      });
    },
    detail: function (k) {   // thin frames that stand out from the glass, two bays wide and two floors high
      [[[576.6, 4249.4], [573.6, 4282], 5, 29.3, 'mwWP'], [[634.2, 4290.8], [636.9, 4245.8], 5, 25.1, 'mwZP']].forEach(function (f) { var l = V.front(k, f[0], f[1]), n = Math.round(l / 6.2), i; for (i = 0; i <= n; i++) { var x = Math.max(0.15, Math.min(l - 0.15, l * i / n)); V.slab(k, x - 0.15, x + 0.15, 0.1, f[3], 0.35, f[4], { top: true }); } for (i = 1; i < 4; i++) V.slab(k, 0, l, f[2] + (f[3] - f[2]) * i / 3 - 0.3, f[2] + (f[3] - f[2]) * i / 3, 0.35, f[4], { under: true }); }); k.at();
    } });
  // ------------------------------------------------------------------ the big hotel on West Broadway (1996): brick that steps back as it climbs, a base like the lofts', an iron canopy
  S('sgB', { kind: 1, bay: 3.3, fh: 3.15, w: 1.6, h: 1.75, sill: 0.75, n: 2, mw: 0.06, px: 1, py: 1, dep: 0.16, tex: 'brick', wall: '#8a6a55', mu: '#2f3330', bl: 0.5, lit: 0.9, e: 0.5 }); S('sgP', { kind: 0 }, 'sgB'); S('sgS', { kind: 0, tex: 'stone', wall: '#8f8677' });
  L.add('sohoHotel', { local: true, x: 534.6, z: 4256.7, near: 170, high: 40, cut: [[534.6, 4256.7, 1.5]],
    shell: function (k) {
      var A = [553.5, 4235.2, 551.1, 4279.8, 542.9, 4279.3, 543, 4276.9, 526.5, 4276, 526.7, 4271.3, 502.5, 4270, 504.2, 4238.7, 515.3, 4239.3, 515.2, 4242.2, 532.3, 4243.2, 532.6, 4236, 546, 4236.7, 546.1, 4234.9], M = [548.8, 4236.8, 546, 4277, 529.3, 4276.2, 529.7, 4268.7, 526.8, 4268.5, 527.1, 4264.4, 512.8, 4263.5, 513.7, 4246.3, 528.2, 4247.1, 532.2, 4243.6, 532.6, 4236];
      A = L.wound(A); k.prism(A, 0, 5.2, 'lflimeG', { fl: 1 }); k.prism(A, 5.2, 13.1, 'lflimeB', { fl: 2 }); k.cap(A, 13.1, 'gravel'); D.band(k, A, 4.9, 'sgS', 0.35); D.crown(k, A, 12.4, 'sgS', 0.7);
      [[M, 48.1], [[553.5, 4235.2, 552.9, 4246.2, 548.3, 4246, 548.8, 4236.8, 546, 4236.7, 546.1, 4234.9], 24.7], [[551.7, 4268.8, 551.1, 4279.8, 542.9, 4279.3, 543, 4276.9, 546, 4277, 546.4, 4268.5], 24.8], [[510.3, 4246.2, 509.4, 4263.3, 502.9, 4262.9, 503.8, 4245.9], 25.1], [[513.7, 4246.3, 512.8, 4263.5, 509.4, 4263.3, 510.3, 4246.2], 42.3]].forEach(function (b) { var Q = L.wound(b[0]); k.prism(Q, 13.1, b[1], 'sgB', { fl: Math.round((b[1] - 13.1) / 3.15) }); k.cap(Q, b[1], 'gravel'); D.band(k, Q, b[1] - 0.5, 'sgS', 0.25); k.parapet(Q, b[1], 0.8, 'sgP'); });
      var X = L.wound([545.4, 4245.3, 544.1, 4264, 527.2, 4262.8, 528.2, 4246]); k.prism(X, 48.1, 57.5, 'sgB', { fl: 3 }); k.cap(X, 57.5, 'gravel'); D.crown(k, X, 56.8, 'sgS', 0.7); D.tank(k, 536.4, 4254.6, 57.5, 2.2);
      D.block(k, A, 13); k.solid(537, 4257, 9, 20, 13, 57);
    },
    detail: function (k) {
      var l = V.front(k, [551.1, 4279.8], [553.5, 4235.2]), m = l / 2, i; V.slab(k, m - 5, m + 5, 4.2, 4.6, 3.2, 'vIron', { under: true }); V.text(k, 'THE GRAND SNORE', m, 4.75, 0.7, 3.1, 'neonWarm', { neon: 0.03 }); [-4.6, 0, 4.6].forEach(function (x) { k.tube([[m + x, 7.2, 0.05], [m + x, 4.6, 3]], 0.04, 4, 'vIron'); }); k.quad([m - 2, 0.15, 0.1], [m + 2, 0.15, 0.1], [m + 2, 3.6, 0.1], [m - 2, 3.6, 0.1], 'vDoor');
      for (i = 0; i <= 8; i++) { var x = Math.max(0.4, Math.min(l - 0.4, l * i / 8)); V.slab(k, x - 0.35, x + 0.35, 0.1, 12.3, 0.25, 'sgS', { top: false }); } k.at();
    } });
  // ------------------------------------------------------------------ Greene and Prince Streets: a low glass shop, and above it a wall painted as if the iron front went on round the corner; the painter has not finished
  S('pwBase', { kind: 0, tex: 'brick', wall: '#b0a58f' }); S('pwLine', { kind: 0, tex: 'brick', wall: '#8d8371' }); S('pwGlass', { kind: 0, tex: 'brick', wall: '#4a555c' }); S('pwLight', { kind: 0, tex: 'brick', wall: '#cbc2ae' }); S('pwChalk', { kind: 0, tex: 'brick', wall: '#d8d4cb' });
  L.add('greenePavilion', { local: true, x: 742.8, z: 3773, near: 120, high: 12, cut: [[742.8, 3773, 1.5]],
    shell: function (k) {
      var P = L.wound([745.2, 3766, 744, 3787.5, 738, 3787.1, 739.3, 3765.6]); k.prism(P, 0, 5.4, 'pvW', { fl: 1 }); k.prism(P, 5.4, 6, 'pvWP'); k.cap(P, 6, 'gravel'); D.band(k, P, 5.3, 'pvWP', 0.35); D.block(k, P, 6);
      var l = V.front(k, [738.25, 3783], [739.35, 3765.6]); k.quad([0.2, 6.3, 0.05], [l - 0.2, 6.3, 0.05], [l - 0.2, 24.2, 0.05], [0.2, 24.2, 0.05], 'pwBase', P0); k.at();
    },
    detail: function (k) {
      var l = V.front(k, [738.25, 3783], [739.35, 3765.6]), n = 6, w = (l - 0.8) / n, f, i, q = function (x0, x1, y0, y1, z, s) { k.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], s, P0); };
      for (f = 0; f < 4; f++) {
        var y = 6.9 + f * 4.15; q(0.2, l - 0.2, y - 0.4, y - 0.05, 0.07, 'pwLight'); q(0.2, l - 0.2, y - 0.52, y - 0.4, 0.07, 'pwLine');
        for (i = 0; i < n; i++) { var a = 0.4 + i * w, m = a + w / 2, c = w * 0.34; if (f > 1 && i > n - 2 - (f - 2)) { [[m - c, m - c + 0.06, y + 0.4, y + 3.3], [m + c - 0.06, m + c, y + 0.4, y + 3.3], [m - c, m + c, y + 0.4, y + 0.46], [m - c, m + c, y + 3.24, y + 3.3]].forEach(function (b) { q(b[0], b[1], b[2], b[3], 0.08, 'pwChalk'); }); continue; } q(m - c, m + c, y + 0.4, y + 3.3, 0.08, 'pwGlass'); q(m - 0.04, m + 0.04, y + 0.4, y + 3.3, 0.09, 'pwLight'); q(m - c, m + c, y + 1.8, y + 1.88, 0.09, 'pwLight'); q(a - 0.13, a + 0.13, y, y + 3.6, 0.08, 'pwLight'); q(a + 0.13, a + 0.24, y, y + 3.6, 0.08, 'pwLine'); }
      }
      // the painter's plank, still hanging there with two pots
      V.slab(k, l - 4.6, l - 0.6, 15.0, 15.12, 0.85, 'vWood', { under: true, z0: 0.25 }); [l - 4.4, l - 0.8].forEach(function (x) { k.tube([[x, 15.1, 0.55], [x, 24.6, 0.55]], 0.025, 3, 'vIron'); }); k.lathe(l - 3.4, 0.55, [[0.16, 15.12], [0.18, 15.45]], 8, 'vWhite'); k.lathe(l - 2.9, 0.5, [[0.16, 15.12], [0.18, 15.45]], 8, 'vRed');
      l = V.front(k, [744, 3787.5], [745.2, 3766]); V.text(k, 'LEFT SHOES ONLY', l / 2, 5.42, 0.42, 0.4, 'vBlack', { w: 1.1 }); k.at();
    } });
})();
