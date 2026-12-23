// The East Village shops people give directions by, in houses of V.ROWS (villagerows.js, villageplain.js): V.NAMED gives a house its shop, V.EXTRA what else hangs, stands or is
// painted there. The places are real, the names, signs and pictures are ours; made from general knowledge, without photographs.
(function () {
  'use strict';
  var L = RP.Landmarks, V = RP.Villages, PI = Math.PI;
  var S = function (n, c) { L.style(n, { kind: 0, tex: 'stucco', wall: c, rough: 0.92, grit: 0.3 }); }; S('knInk', '#1f2226'); S('knSun', '#f0b429'); S('knRed', '#c2362f'); S('knSea', '#1f7f8c'); S('knPink', '#d98aa0'); S('knCream', '#ecdfc4'); S('knLeaf', '#3f7d4a'); S('knSky', '#6fa9cf'); S('knMeat', '#7a2f22');
  // small lights in rows, back and forth over a front: x0..x1, y0..y1, so many rows, colours in turn
  var strings = function (k, x0, x1, y0, y1, rows, C, z) {
    for (var r = 0; r < rows; r++) { var y = y0 + (y1 - y0) * r / Math.max(1, rows - 1), n = Math.round((x1 - x0) / 0.2), P = []; for (var i = 0; i <= n; i++) { var t = i / n, x = x0 + (x1 - x0) * t, Y = y - 0.16 * Math.sin(t * PI * 4) * Math.sin(t * PI * 4); if (i % 5 === 0) P.push([x, Y + 0.05, z]);
      k.quad([x, Y - 0.075, z + 0.03], [x + 0.032, Y, z + 0.03], [x, Y + 0.04, z + 0.03], [x - 0.032, Y, z + 0.03], C[(i + r) % C.length]); } for (i = 1; i < P.length; i++) V.stroke(k, P[i - 1][0], P[i - 1][1], P[i][0], P[i][1], 0.014, z, 'vIron'); }
  };
  // painted boards with a line of words each, one under the other
  var boards = function (k, x0, x1, y1, h, W) { W.forEach(function (w, i) { var y = y1 - (i + 1) * (h + 0.05), n = Math.min(h * 0.62, 0.9 * (x1 - x0) / V.width(w[0], 1)); V.slab(k, x0, x1, y, y + h, 0.3, w[1]); V.text(k, w[0], (x0 + x1) / 2, y + (h - n) / 2, n, 0.31, w[2], { w: 1.2 }); }); };
  var at = function (k, f) { return V.front(k, f.a, f.b); };

  // First Avenue below 6th Street: two rival curry houses side by side up one flight of steps, every inch of them hung with lights
  V.NAMED['1 Av 3110'] = { c: 'red', name: 'SPICE LANTERN', ink: 'vGold', aw: 'Red' };
  V.EXTRA['1 Av 3110'] = function (k, F) {
    var l = at(k, F[0]), m = l / 2; strings(k, 0.15, m - 0.1, 0.9, 3.5, 7, ['neonRed', 'neonWarm', 'neonRed', 'neonPink'], 0.42); strings(k, m + 0.1, l - 0.15, 0.9, 3.5, 7, ['neonBlue', 'neonWarm', 'neonPink', 'neonWarm'], 0.42);
    strings(k, 0.15, l - 0.15, 3.95, 6.6, 8, ['neonRed', 'neonWarm', 'neonBlue', 'neonPink', 'neonWarm'], 0.3); boards(k, 0.2, m - 0.1, 7.5, 0.62, [['SPICE LANTERN', 'knRed', 'knSun']]); boards(k, m + 0.1, l - 0.2, 7.5, 0.62, [['THE BETTER ONE', 'knSea', 'knCream']]);
  };
  // the curry row, 6th Street between First and Second, south side
  [['324 East 6th', 'MANGO & CLOVE', 'green', 'Yellow'], ['330 East 6th', 'THE SILVER SITAR', 'navy', 'Red'], ['332 East 6th', 'SAFFRON STAIRS', 'red', 'Yellow'], ['334 East 6th', 'TWO ELEPHANTS', 'teal', 'Red'], ['336 East 6th', 'TANDOOR TONIGHT', 'wine', 'Wine'], ['338 East 6th', 'MONSOON CAFE', 'blue', 'Green'], ['340 East 6th', 'CARDAMOM HOUSE', 'red', 'Red']].forEach(function (q, i) {
    V.NAMED[q[0]] = { c: q[2] === 'wine' ? 'red' : q[2], name: q[1], ink: 'vGold', aw: q[3], warm: i % 2 === 0, blade: i % 3 === 1 ? 'CURRY' : null };
    V.EXTRA[q[0]] = function (k, F) { var l = at(k, F[0]); strings(k, 0.2, l - 0.2, 3.75, i % 2 ? 4.3 : 3.75, i % 2 ? 3 : 1, i % 3 ? ['neonWarm', 'neonRed'] : ['neonWarm', 'neonPink', 'neonBlue'], 0.32); };
  });
  // Second Avenue and St Mark's Place: the corner newsstand, open all night, yellow boards round the corner and racks on the pavement
  V.NAMED['131 Second Av'] = { c: 'yellow', name: 'STAR CORNER', ink: 'knRed' };
  V.EXTRA['131 Second Av'] = function (k, F) {
    F.forEach(function (f, j) { var l = at(k, f), n = j ? Math.min(l, 9) : l, w = n / 3, i, y, x, near = j && Math.hypot(f.a[0] - F[0].b[0], f.a[1] - F[0].b[1]) > 2, x0 = near ? l - n : 0;
      [['EGG CREAMS', 'knSun', 'knRed'], ['NEWSPAPERS', 'knRed', 'knCream'], ['OPEN ALL NIGHT', 'knSun', 'knRed']].forEach(function (b, i) { boards(k, x0 + i * w + 0.08, x0 + (i + 1) * w - 0.08, 4.75, 0.72, [b]); });
      for (i = 0; i < 2; i++) { x = x0 + (i ? n - 1.3 : 1.3); for (y = 0; y < 3; y++) { V.slab(k, x - 0.7, x + 0.7, 0.45 + y * 0.42, 0.48 + y * 0.42, 0.95 - y * 0.12, 'vSteel', { z0: 0.42, under: true }); for (var m = 0; m < 5; m++) V.slab(k, x - 0.66 + m * 0.27, x - 0.43 + m * 0.27, 0.48 + y * 0.42, 0.8 + y * 0.42, 0.82 - y * 0.12, ['knSky', 'knCream', 'knRed', 'knSun', 'knLeaf', 'knPink'][(m + y * 2 + i + j) % 6], { z0: 0.76 - y * 0.12 }); } } });
  };
  // Second Avenue and 9th Street: the Ukrainian diner that never closes, tables out round the corner and a wall of painted flowers behind them
  V.NAMED['2 Av 2872'] = { c: 'navy', name: 'POPPY & RYE DINER', neon: 'neonWarm', warm: true, blade: 'PIEROGI' };
  V.CORNERS['2 Av 2872|1'] = [[0.66, 1, { c: 'navy', name: 'OPEN 24 HOURS', neon: 'neonRed', cafe: true }]];
  V.EXTRA['2 Av 2872'] = function (k, F) {
    var l = at(k, F[0]), g, i, j; V.text(k, 'BORSCHT', 1.5, 2.15, 0.24, 0.16, 'neonRed', { neon: 0.02 }); g = F[1]; if (!g) return; l = at(k, g); var x0 = l * 0.33, x1 = l * 0.65, w = x1 - x0, z = 0.11; V.slab(k, x0, x1, 0.2, 3.6, 0.1, 'knInk');
    var leaf = function (x, y, a, r, c, z) { var u = Math.cos(a), v = Math.sin(a); k.poly([[x, y, z], [x + u * r * 0.45 + v * r * 0.24, y + v * r * 0.45 - u * r * 0.24, z], [x + u * r, y + v * r, z], [x + u * r * 0.45 - v * r * 0.24, y + v * r * 0.45 + u * r * 0.24, z]], c, { n: [0, 0, 1] }); };
    // one long bending stem with leaves both ways and berries at the tips, big heads of two rings of petals along it (after the painted flowers of Ukrainian chests; the design is ours)
    var X = function (t) { return x0 + 0.5 + (w - 1) * t; }, Y = function (t) { return 1.85 + 0.62 * Math.sin(t * PI * 5); }; for (i = 0; i < 48; i++) V.stroke(k, X(i / 48), Y(i / 48), X((i + 1) / 48), Y((i + 1) / 48), 0.055, z, 'knLeaf');
    for (i = 0; i < 40; i++) { var t = (i + 0.5) / 40, q = i % 2 ? 1 : -1, a = q * (0.75 + (i * 5 % 4) * 0.22) + (i % 3 ? 0 : 0.5), r = 0.5 + (i * 7 % 5) * 0.09; leaf(X(t), Y(t), a, r, i % 5 === 2 ? 'knSun' : 'knLeaf', z + 0.004); if (i % 4 === 1) for (j = 0; j < 3; j++) V.disc(k, X(t) + Math.cos(a) * (r + 0.1) + (j - 1) * 0.13, Y(t) + Math.sin(a) * (r + 0.1) + (j === 1 ? 0.12 : 0) * q, 0.075, z + 0.006, 'knRed', 7); }
    for (i = 0; i < 5; i++) { var x = X((i + 0.5) / 5), y = Y((i + 0.5) / 5), R = i % 2 ? 0.62 : 0.8, c = [['knRed', 'knPink'], ['knSun', 'knRed'], ['knRed', 'knSun']][i % 3]; for (j = 0; j < 12; j++) leaf(x, y, j * PI / 6, R, c[0], z + 0.012); for (j = 0; j < 12; j++) leaf(x, y, (j + 0.5) * PI / 6, R * 0.66, c[1], z + 0.018); V.disc(k, x, y, R * 0.26, z + 0.024, 'knInk', 12); V.disc(k, x, y, R * 0.13, z + 0.03, 'knSun', 8); }
    [0.28, 3.42].forEach(function (y) { V.slab(k, x0, x1, y - 0.03, y + 0.03, 0.115, 'knRed'); for (j = 0; j < w / 0.42; j++) V.disc(k, x0 + 0.21 + j * 0.42, y + (y < 1 ? 0.12 : -0.12), 0.045, z + 0.004, 'knSun', 6); });
  };
  // Avenue A across from the park: the candy counter in a narrow front papered with pictures of what it fries, and the diner with its neon
  V.NAMED['Av A 2961'] = { c: 'white', name: 'CANDY & FRIES', ink: 'knRed', aw: 'Red' };
  V.EXTRA['Av A 2961'] = function (k, F) {
    var l = at(k, F[0]), i, j, T = [['HOT DOG', 'knMeat'], ['EGG CREAM', 'knCream'], ['FRIES', 'knSun'], ['SOFT ICE', 'knPink'], ['BEIGNETS', 'knCream'], ['SHAKES', 'knSky'], ['COFFEE', 'knMeat'], ['ONION RINGS', 'knSun']];
    for (i = 0; i < 2; i++) for (j = 0; j < 4; j++) { var t = T[i * 4 + j], x = 0.2 + i * (l - 1.75), y = 0.65 + j * 0.56; V.slab(k, x, x + 1.35, y, y + 0.5, 0.2, (i + j) % 2 ? 'knRed' : 'knInk'); V.disc(k, x + 0.28, y + 0.25, 0.17, 0.212, t[1], 10); V.text(k, t[0], x + 0.9, y + 0.17, Math.min(0.17, 0.78 / V.width(t[0], 1)), 0.212, 'knCream', {}); }
    V.text(k, 'OPEN 24 HRS', l / 2, 2.35, 0.17, 0.2, 'neonRed', { neon: 0.018 });
  };
  V.NAMED['Av A 2976'] = { c: 'navy', name: 'BLACK SEA DINER', neon: 'neonBlue', warm: true, blade: 'DINER' };
  V.EXTRA['Av A 2976'] = function (k, F) { var l = at(k, F[0]); V.text(k, 'PIEROGI', 1.35, 2.15, 0.24, 0.16, 'neonRed', { neon: 0.02 }); V.text(k, 'BORSCHT', l - 1.35, 2.15, 0.24, 0.16, 'neonPink', { neon: 0.02 }); };
  // Avenue A and 7th Street: the corner bar, and on its side wall a painted guitarist before the rays of the sun (ours, of the size of the one that is there)
  V.NAMED['Av A 3024'] = { c: 'black', name: 'THE LOW TIDE', neon: 'neonRed', blade: 'BAR' };
  V.CORNERS['Av A 3024|1'] = [[0.04, 0.5, { c: 'black', name: 'THE LOW TIDE', neon: 'neonRed' }]];
  V.EXTRA['Av A 3024'] = function (k, F) {
    var g = F.slice(1).filter(function (q) { return Math.abs(q.a[1] - q.b[1]) < 2 && Math.hypot(q.a[0] - q.b[0], q.a[1] - q.b[1]) > 6; })[0]; if (!g) return; var l = at(k, g), x0 = Math.max(0.4, l - 7.6), x1 = l - 0.5, z = 0.42, m = (x0 + x1) / 2, i, a, b;
    V.slab(k, x0, x1, 0.25, 3.9, z - 0.02, 'knRed');
    for (i = 0; i < 9; i++) { a = PI * (0.04 + i * 0.105); b = a + 0.16; var q = function (t) { var c = Math.cos(t), s = Math.sin(t), R = Math.min(Math.abs(c) > 1e-3 ? (x1 - m) / Math.abs(c) : 99, 2.5 / Math.max(s, 1e-3)); return [m + c * R, 1.4 + s * R, z]; }; k.poly([[m, 1.4, z], q(a), q(b)], i % 2 ? 'knSun' : 'knCream'); }
    V.disc(k, m, 1.75, 0.95, z + 0.01, 'knSea', 24); V.disc(k, m, 2.72, 0.34, z + 0.02, 'knCream', 16); k.poly([[m - 0.42, 2.72, z + 0.03], [m + 0.36, 2.78, z + 0.03], [m + 0.3, 3.2, z + 0.03], [m - 0.1, 3.32, z + 0.03], [m - 0.38, 3.08, z + 0.03]], 'knInk'); V.slab(k, m - 0.16, m + 0.16, 2.2, 2.42, z + 0.02, 'knCream');
    k.poly([[m - 0.75, 0.3, z + 0.025], [m + 0.75, 0.3, z + 0.025], [m + 0.68, 2.0, z + 0.025], [m + 0.3, 2.28, z + 0.025], [m - 0.3, 2.28, z + 0.025], [m - 0.68, 2.0, z + 0.025]], 'knInk'); V.disc(k, m - 0.45, 0.95, 0.42, z + 0.03, 'knSun', 16); V.disc(k, m - 0.02, 1.08, 0.33, z + 0.03, 'knSun', 16); V.stroke(k, m - 0.1, 1.05, m + 1.75, 1.95, 0.13, z + 0.035, 'knMeat'); V.disc(k, m - 0.12, 1.05, 0.1, z + 0.04, 'knInk', 10);
    V.stroke(k, m + 0.6, 1.95, m + 1.15, 1.5, 0.22, z + 0.04, 'knInk'); V.stroke(k, m - 0.62, 1.95, m - 0.85, 1.25, 0.22, z + 0.04, 'knInk'); V.stroke(k, m - 0.85, 1.25, m - 0.2, 1.05, 0.2, z + 0.045, 'knInk'); V.disc(k, m + 1.2, 1.52, 0.12, z + 0.05, 'knCream', 8); V.disc(k, m - 0.2, 1.05, 0.12, z + 0.05, 'knCream', 8);
    V.text(k, 'PLAY IT LOUD', m, 0.42, 0.42, z + 0.05, 'knCream', { w: 1.8 });
  };
  // the old pastry shop on 11th Street, pink neon in the window, and the butcher of Second Avenue with his sausages hung in rows
  V.NAMED['E 11 St 1612'] = { c: 'green', name: 'PASTICCERIA NONNA ROSA', neon: 'neonPink', aw: 'White', warm: true, blade: 'PASTRY' };
  V.EXTRA['E 11 St 1612'] = function (k, F) { var l = at(k, F[0]); V.text(k, 'CANNOLI', 1.7, 2.1, 0.26, 0.16, 'neonPink', { neon: 0.02 }); V.text(k, 'EST 1894', l - 1.7, 2.1, 0.24, 0.16, 'neonWarm', { neon: 0.018 }); };
  V.NAMED['2 Av 2884'] = { c: 'red', name: 'SMOKED MEATS', ink: 'knCream', aw: 'Stripe' };
  V.EXTRA['2 Av 2884'] = function (k, F) { var l = at(k, F[0]), i, c = l / 2; for (i = 0; i < 22; i++) { var x = 0.4 + (l - 0.8) * i / 21, h = 0.4 + (i * 7 % 5) * 0.07; if (Math.abs(x - c) < 0.95) continue; k.lathe(x, 0.2, [[0, 2.2 - h], [0.05, 2.25 - h], [0.05, 2.15], [0, 2.22]], 5, i % 3 ? 'knMeat' : 'knRed'); } };
})();
