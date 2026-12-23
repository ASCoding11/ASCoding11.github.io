/*
 * What tells you which street you are on between 14th and 34th when the buildings alone don't: the flower district's jungle on the pavement of 28th Street, the
 * curry houses of Lexington Avenue, the wholesalers' signs of Broadway, the taxi garages by the river. All of it stands in front of the city's own buildings
 * (no cut); the fronts are [from, to, metres from the street's middle, height] along a street, measured with tools/landmarks/chelsea-fronts.py: run it again when
 * the tiles change. Below that two buildings: the hospital's glass tower on the East River and the pavilion at 34th Street and Eighth Avenue.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, D = L.D, PI = Math.PI, P0 = { plain: true }, PN = { plain: true, top: null }, U = { plain: true, under: true };
  // a line along a street's middle: its start and direction; side 1 is on the right hand of whoever walks along it. Puts the frame on a front, +z to the street
  function line(x0, z0, x1, z1) {
    var l = Math.hypot(x1 - x0, z1 - z0), dx = (x1 - x0) / l, dz = (z1 - z0) / l; return function (k, f, side) { var m = (f[0] + f[1]) / 2, nx = -dz * side, nz = dx * side, x = x0 + dx * m + nx * f[2], z = z0 + dz * m + nz * f[2]; k.at(x, z, Math.atan2(-nx, -nz)); return { w: f[1] - f[0], x: x, z: z }; };
  }
  ['Red #a02a20', 'Gold #c08a24', 'Green #22593a', 'Blue #23457a', 'Purple #5a2f66', 'Orange #c05f22', 'Black #1f2022', 'White #d4d1c6', 'Pink #b84a72', 'Yellow #d4a21c', 'Teal #1f6a68'].forEach(function (c) { c = c.split(' '); S('cq' + c[0], { kind: 0, tex: 'stucco', wall: c[1], rough: 0.6, grit: 0.45 }); });
  S('cqLeafA', { kind: 0, tex: 'stucco', wall: '#4d7336', rough: 0.9, grit: 0.9 }); S('cqLeafB', { wall: '#6c8d43' }, 'cqLeafA'); S('cqLeafC', { wall: '#3a5f38' }, 'cqLeafA'); S('cqPot', { kind: 0, tex: 'stucco', wall: '#8a5038' }); S('cqTub', { kind: 0, tex: 'stucco', wall: '#3a3c3d' }); S('cqWood', { kind: 0, tex: 'planks', wall: '#8b7352' }); S('cqTyre', { kind: 0, tex: 'stucco', wall: '#1b1b1c', rough: 0.95 });
  // something one can't walk through, in the frame of a front
  function hard(k, x, z, hx, hz, h) { var m = k.m, c = m[2], s = m[3]; k.solid(m[0] + x * c + z * s, m[1] - x * s + z * c, hx, hz, 0, h, Math.atan2(s, c)); }
  // a sign over a shop: a painted band with its words, an awning under it, neon in the window
  function sign(k, w, words, o) {
    var y = o.y || 3.15, h = o.h || 1.5, t = Math.min(0.62, 0.9 * (w - 0.5) / (words.length * 0.95 * 1.05)), q = o.neon ? Math.min(0.26, (w - 1.4) / (o.neon.length * 0.95)) : 0;
    if (o.near) { D.text(k, words, 0, y + (h - t) / 2, 0.46, t, o.ink || 'white', { t: 1.15 }); if (o.neon) D.text(k, o.neon, 0, 1.83, 0.14, q, o.nc || 'neonR', { t: 0.8 }); return; }
    k.box(0, 0.22, w - 0.3, 0.44, y, y + h, 'cq' + o.c, U);
    if (o.aw) { var a = 'cq' + o.aw, b = w / 2 - 0.3; k.quad([-b, y - 0.75, 1.25], [b, y - 0.75, 1.25], [b, y, 0.4], [-b, y, 0.4], a, P0); k.quad([b, y - 0.75, 1.25], [-b, y - 0.75, 1.25], [-b, y, 0.4], [b, y, 0.4], a, P0); k.quad([-b, y - 0.98, 1.25], [b, y - 0.98, 1.25], [b, y - 0.75, 1.25], [-b, y - 0.75, 1.25], a, P0); }
    if (o.neon) k.box(0, 0.1, o.neon.length * q * 0.98 + 0.3, 0.05, 1.7, 1.86 + q + 0.1, 'cqBlack', P0);
    if (o.blade) { var H = o.blade.length * 0.46 + 0.3, X = w / 2 - 0.35; k.box(X, 0.85, 0.16, 0.9, 4.6, 4.6 + H, 'cq' + (o.bc || o.c), U); k.box(X, 0.3, 0.05, 0.6, 4.5 + H, 4.55 + H, 'black', P0); }
  }
  function blade(k, f, w, o) { if (!o.blade) return; var H = o.blade.length * 0.46 + 0.3, m = k.m, X = w / 2 - 0.35, c = m[2], s = m[3], yaw = Math.atan2(s, c), x = m[0] + X * c + 0.85 * s, z = m[1] - X * s + 0.85 * c; [1, -1].forEach(function (q) { k.at(x, z, yaw + q * PI / 2); D.text(k, o.blade, 0, 4.45 + H, 0.1, 0.33, o.bn || 'white', { up: true, t: 1.1, gap: 2.2 }); }); }

  // ------------------------------------------------------------------ the flower district, 28th Street between Sixth and Seventh: palms, tubs, buckets, trolleys, a path left in the middle of the pavement
  var W28 = line(20, 1354, 255, 1354), N28 = [[39.5, 47.5, 8.5], [47.5, 61.9, 8.5], [61.9, 76.2, 8.5], [76.2, 85, 8.5], [85, 91.5, 8.5], [91.5, 99.7, 8.5], [99.7, 115.1, 8.5], [131.1, 146.2, 8.5], [157.3, 161.6, 8.5], [161.6, 168.1, 8.5], [168.1, 174.8, 8.5], [174.8, 180.9, 8.5], [180.9, 187.6, 8.5]], S28 = [[25.3, 32.6, 10], [32.6, 43.5, 10], [43.5, 55.2, 10], [55.2, 69, 10], [92.9, 107.6, 10], [123.5, 131, 10], [132.9, 147.5, 10], [147.5, 162.6, 10], [164.8, 170.5, 10]];
  var FLO = [['MOTHER FERN', 'Green'], ["PETAL TO THE METAL", 'Black'], ['28TH ST. CUT FLOWERS', 'White', 'cqGreen'], ['TREE HUGGERS', 'Green'], ['MOSS BOSS', 'Teal'], ['LILY PADDED BILLS', 'Purple'], ['ORCHID YOU NOT', 'Pink'], ['PALM READERS', 'Yellow', 'cqBlack'], ['SILK FLOWERS', 'White', 'cqPink'], ['ROOT CAUSE', 'Green'], ['WHOLESALE ROSES', 'Red'], ['BASKETS & BOWS', 'Blue'], ['STEM CELLS', 'Teal'], ['THE LAST TULIP', 'Orange']], PET = ['cqRed', 'cqPink', 'cqYellow', 'cqWhite', 'cqPurple', 'cqOrange'];
  function rnd(s) { s = Math.imul(s ^ 0x5bd1e995, 0x27d4eb2d); return function () { s = Math.imul(s ^ s >>> 15, 0x2c1b3c6d); s ^= s >>> 12; return ((s = Math.imul(s, 0x297a2d39)) >>> 0) / 4294967296; }; }
  function blad(k, x, y, z, a, l, up, wd, s) { var c = Math.cos(a), q = Math.sin(a), px = -q * wd, pz = c * wd, m = [x + c * l * 0.5, y + up, z + q * l * 0.5], e = [x + c * l, y + up * 0.35, z + q * l]; [[0, 1], [1, 0]].forEach(function (o) { k.quad(o[0] ? [m[0] + px, m[1], m[2] + pz] : [x, y, z], o[0] ? [x, y, z] : [m[0] + px, m[1], m[2] + pz], o[0] ? [m[0] - px, m[1], m[2] - pz] : e, o[0] ? e : [m[0] - px, m[1], m[2] - pz], s, P0); }); }
  function plant(k, r, x, z, big) {
    var h = big ? 1.5 + r() * 1.3 : 0.5 + r() * 0.5, p = big ? 0.42 : 0.26, y = 0.12 + p * 1.2, n = big ? 7 : 5, i, s = ['cqLeafA', 'cqLeafB', 'cqLeafC'][r() * 3 | 0]; k.lathe(x, z, [[p * 0.36, 0.12], [p * 0.5, y], [0, y - 0.03]], 6, r() < 0.5 ? 'cqPot' : 'cqTub', { flat: true }); if (big) hard(k, x, z, 0.3, 0.3, 1);
    if (big && r() < 0.55) { k.box(x, z, 0.09, 0.09, y, y + h, 'cqWood', PN); for (i = 0; i < n; i++) blad(k, x, y + h, z, i / n * 6.283 + r() * 0.5, 0.75 + r() * 0.35, 0.3 + r() * 0.2, 0.11, s); }
    else for (i = 0; i < n; i++) { var a = i / n * 6.283 + r(), t = big ? h * (0.25 + 0.75 * i / n) : 0; blad(k, x, y + t * 0.8, z, a, (big ? 0.55 : 0.32) + r() * 0.15, big ? 0.35 : h * 0.7, big ? 0.15 : 0.08, s); }
  }
  function bucket(k, r, x, z) { var s = PET[r() * PET.length | 0], h = 0.5 + r() * 0.12, i; k.lathe(x, z, [[0.13, 0.12], [0.17, h]], 6, 'cqTub', { flat: true }); k.lathe(x, z, [[0.12, h], [0.24, h + 0.2]], 6, 'cqLeafB', { flat: true }); k.lathe(x, z, [[0.24, h + 0.19], [0.2, h + 0.33], [0, h + 0.37]], 6, s, { flat: true }); }
  function garden(id, side, F, from, off) {
    L.add(id, {
      local: true, x: 20 + (F[0][0] + F[F.length - 1][1]) / 2, z: 1354, near: 75, high: 8,
      shell: function (k) { F.forEach(function (f, i) { var g = W28(k, f, side), n = FLO[(i + off) % FLO.length]; sign(k, g.w, n[0], { c: n[1], ink: n[2], aw: i % 2 ? n[1] : null }); k.at(); }); },
      detail: [0, 1, 2].map(function (part) { return function (k) {
        F.forEach(function (f, i) {
          if (i % 3 !== part) return; var n = FLO[(i + off) % FLO.length], g = W28(k, f, side), r = rnd(from + i * 71), x, b = g.w / 2 - 0.4; sign(k, g.w, n[0], { ink: n[2], near: true }); for (x = -b; x < b; x += 1.35) if (Math.abs(x) > 0.85) { plant(k, r, x, 0.55 + r() * 0.3, r() < 0.55); if (r() < 0.6) bucket(k, r, x + 0.6, 1.0 + r() * 0.2); }
          if (i % 2 === 0) { k.box(b * 0.5, 2.95, 1.9, 0.6, 0.7, 0.76, 'cqWood', U); hard(k, b * 0.5, 2.95, 0.95, 0.3, 1.2); [-0.85, 0.85].forEach(function (d) { k.box(b * 0.5 + d, 2.95, 0.07, 0.5, 0.12, 0.7, 'cqTub', PN); }); for (x = -0.7; x < 0.8; x += 0.35) { k.lathe(b * 0.5 + x, 2.95, [[0.1, 0.76], [0.12, 0.95], [0.2, 1.1], [0.17, 1.24], [0, 1.28]], 6, PET[r() * 6 | 0], { flat: true }); } }
          else for (x = -0.8; x < 1; x += 0.85) plant(k, r, x - b * 0.4, 2.95, r() < 0.5); k.at();
        });
      }; })
    });
  }
  garden('flowersNorthWest', -1, N28.slice(0, 7), 100, 0); garden('flowersNorthEast', -1, N28.slice(7), 300, 7); garden('flowersSouth', 1, S28, 500, 4);

  // ------------------------------------------------------------------ Curry Hill, Lexington Avenue from 26th to 29th
  var LEX = line(1050, 1280, 1050, 1505), CUR = [
    [-1, 4.9, 11.7, 13.2, 'KORMA CHAMELEON', 'Red', 'Gold', 'BUFFET', 'CURRY'], [-1, 18.4, 25, 13.1, 'SPICE SPICE BABY', 'Gold', 'Gold', null, 'SPICES', 'black'], [-1, 25, 31.7, 13, 'NAAN BETTER', 'Orange', null, 'OPEN'], [-1, 38.3, 45.1, 13, 'SARI NOT SARI', 'Pink', 'Purple'], [-1, 45.1, 51.8, 12.9, 'THE DOSA KNOWS', 'Green', 'Green', 'DOSA', 'DOSA'], [-1, 58.6, 65, 12.8, 'BASMATI FOR TWO', 'Purple', 'Gold', 'OPEN'],
    [-1, 83.4, 91, 12.3, 'TIKKA CHANCE', 'Red', 'Red', 'KEBAB', 'KEBAB'], [-1, 91, 98.8, 12.4, 'LEXINGTON SWEETS', 'White', 'Pink', null, null, 'cqPink'], [-1, 106.4, 121.1, 12.2, 'GHEE WHIZ', 'Yellow', 'Black', 'LUNCH BUFFET', 'BIRYANI', 'black'], [-1, 129, 136.2, 12.1, 'PANEER PRESSURE', 'Blue', null, 'OPEN'], [-1, 162.5, 169.7, 12.7, 'CHAAT ROOM', 'Teal', 'Orange', 'CHAAT', 'CHAI'],
    [1, 4.3, 10.1, 9.8, 'CHAI HARD', 'Orange', 'Orange', 'CHAI', 'CHAI'], [1, 14.9, 20, 10.2, 'DAL HOUSE', 'Blue', null, 'OPEN'], [1, 25.2, 30.3, 10.2, 'RAJ ON WHEELS', 'Purple', 'Purple'], [1, 83.7, 89.3, 11.5, 'SAMOSA TIME', 'Gold', 'Red', null, 'HALAL', 'black'], [1, 95.2, 101.5, 11.4, 'CARDAMOM & POP', 'Green', 'Gold', null, 'SPICES'], [1, 107.5, 114, 11.3, 'BOLLYWOOD VIDEO', 'Black', null, 'DVD', 'MOVIES'], [1, 119.9, 125.5, 10.4, 'VINDALOO SKY', 'Red', 'Gold', 'BUFFET', 'CURRY'], [1, 131.4, 137.6, 10.8, 'THALI HO', 'Teal', 'Teal']];
  function look(c) { return { c: c[5], aw: c[6], neon: c[7], blade: c[8], ink: c[9], nc: /CH|DOSA/.test(c[7] || '') ? 'neonY' : 'neonR' }; }
  L.add('curryHill', {
    local: true, x: 1050, z: 1366, near: 120, high: 10, shell: function (k) { CUR.forEach(function (c) { var g = LEX(k, c.slice(1, 4), c[0]); sign(k, g.w, c[4], look(c)); k.at(); }); },
    detail: function (k) {   // sacks and tins of spice in front of the shops, lights along the awnings
      CUR.forEach(function (c, i) { var g = LEX(k, c.slice(1, 4), c[0]), o = look(c), x; blade(k, c, g.w, o); LEX(k, c.slice(1, 4), c[0]); o.near = true; sign(k, g.w, c[4], o); if (c[6]) for (x = -g.w / 2 + 0.5; x < g.w / 2 - 0.4; x += 0.9) k.box(x, 1.27, 0.07, 0.07, 2.12, 2.2, i % 2 ? 'neonY' : 'neonR', U); if (/SPICE|POP|SWEET/.test(c[4])) for (x = -g.w / 2 + 0.7; x < g.w / 2 - 0.6; x += 0.62) if (Math.abs(x) > 0.8) { k.lathe(x, 0.6, [[0.24, 0.12], [0.27, 0.62], [0.22, 0.7]], 7, 'cqWood', { flat: true }); k.lathe(x, 0.6, [[0.23, 0.68], [0, 0.86]], 7, ['cqOrange', 'cqYellow', 'cqRed', 'cqGreen'][Math.abs(Math.round(x * 3)) % 4], { flat: true }); } k.at(); });
    }
  });

  // ------------------------------------------------------------------ Broadway from 26th to 30th: wholesale only
  var BWY = line(384, 1197, 504, 1510), WHO = [
    [-1, 17.6, 31.3, 12.3, 'WIG WHAM', 'Black', 'WHOLESALE', 'WIGS', 'Pink'], [-1, 39.5, 60.5, 12.1, 'PERFUME BY THE POUND', 'Purple', 'WHOLESALE ONLY'], [-1, 147.1, 155.5, 11.5, 'WATCH THIS', 'Blue', 'WATCHES', 'WATCH', 'Yellow'], [-1, 155.5, 163.4, 11.8, 'HATS ALL FOLKS', 'Red', 'WHOLESALE'], [-1, 214.6, 222.8, 12, 'BIG BAG THEORY', 'Yellow', 'HANDBAGS', 'BAGS', 'Red'], [-1, 231.5, 239.9, 12.1, 'KING OF RINGS', 'Black', 'WHOLESALE', 'GOLD', 'Yellow'], [-1, 239.9, 248.2, 12, 'SCARF ACE', 'Green', 'SCARVES'],
    [1, 182.3, 189.8, 10.6, 'SHADES OF GRAY', 'Orange', 'SUNGLASSES'], [1, 189.8, 198, 10.6, 'BEAD IT', 'Teal', 'BEADS', 'BEADS', 'Pink'], [1, 198, 211, 10, 'SOCKS IN THE CITY', 'Red', 'WHOLESALE ONLY'], [1, 211, 225, 10, 'JUST LUGGAGE', 'Blue', 'LUGGAGE', 'TRUNKS', 'Yellow'], [1, 225, 239, 10, 'WIG OUT', 'Pink', 'HUMAN HAIR'], [1, 272.9, 288.6, 11, 'TOY VEY', 'Yellow', 'TOYS'], [1, 294.9, 301.2, 10.7, 'EARRINGS', 'Purple', 'WHOLESALE']];
  L.add('wholesaleRow', {
    local: true, x: 445, z: 1354, near: 150, high: 10,
    shell: function (k) { WHO.forEach(function (c) { var g = BWY(k, c.slice(1, 4), c[0]), y = c[5] === 'Yellow'; sign(k, g.w, c[4], { c: c[5], ink: y ? 'black' : 'white', neon: c[6], nc: y ? 'neonB' : 'neonY', blade: c[7], bc: c[8] }); k.at(); }); },
    detail: function (k) { WHO.forEach(function (c, i) { var g = BWY(k, c.slice(1, 4), c[0]), j; blade(k, c, g.w, { blade: c[7], bn: c[8] === 'Yellow' ? 'black' : 'white' }); BWY(k, c.slice(1, 4), c[0]); sign(k, g.w, c[4], { ink: c[5] === 'Yellow' ? 'black' : 'white', neon: c[6], nc: c[5] === 'Yellow' ? 'neonB' : 'neonY', near: true }); for (j = 0; j < 3; j++) k.box(-g.w / 2 + 0.7 + j * 0.62, 0.45, 0.55, 0.5, 0.12, 0.5 + (i * 7 + j * 5) % 3 * 0.3, 'cqWood', P0); hard(k, -g.w / 2 + 1.32, 0.45, 0.9, 0.25, 0.9); k.at(); }); }
  });

  // ------------------------------------------------------------------ taxi garages and tyre shops of the far West Side
  function garage(id, ln, side, f, name, c, sub, tyres) {
    var p = { m: null, solids: [], at: function (x, z, y) { this.p = [x, z, y]; } }; ln(p, f, side); L.add(id, {
      local: true, x: p.p[0], z: p.p[1], near: 110, high: 8, shell: function (k) {
        var g = ln(k, f, side), n = Math.max(2, Math.round(g.w / 5.5)), b = g.w / n, i; k.box(0, 0.05, g.w - 0.1, 0.22, 0, 1.1, 'cq' + c, P0); for (i = 0; i <= n; i++) k.box(Math.max(-g.w / 2 + 0.4, Math.min(g.w / 2 - 0.4, -g.w / 2 + i * b)), 0.08, 0.7, 0.3, 0, 4, 'cq' + c, P0); for (i = 0; i < n; i++) k.quad([-g.w / 2 + i * b + 0.7, 0.1, 0.19], [-g.w / 2 + (i + 1) * b - 0.7, 0.1, 0.19], [-g.w / 2 + (i + 1) * b - 0.7, 3.8, 0.19], [-g.w / 2 + i * b + 0.7, 3.8, 0.19], i === 1 ? 'black' : 'lfGate', i === 1 ? P0 : null);
        k.box(0, 0.25, g.w - 0.2, 0.5, 4, 5.3, 'cq' + c, U); D.text(k, name, 0, 4.35, 0.52, Math.min(0.75, (g.w - 1) / name.length * 0.95), /Yellow|White/.test(c) ? 'black' : 'white', { t: 1.2 }); k.at();
      },
      detail: function (k) { var g = ln(k, f, side), i, j, x = g.w / 2 - 1.2; D.text(k, sub, -g.w / 2 + 0.7 + sub.length * 0.13, 5.5, 0.3, 0.26, 'neonR', { t: 0.9 }); for (i = 0; i < tyres; i++) for (j = 0; j < 3 + i % 3; j++) k.lathe(x - i * 0.75, 0.75, [[0.16, 0.14 + j * 0.2], [0.32, 0.12 + j * 0.2], [0.35, 0.22 + j * 0.2], [0.32, 0.31 + j * 0.2], [0.16, 0.29 + j * 0.2]], 9, 'cqTyre'); k.box(-g.w / 2 + 0.35, 1.3, 0.12, 1.5, 5.2, 6.4, 'cq' + (c === 'Yellow' ? 'Black' : 'Yellow'), U); k.at(); }
    });
  }
  garage('taxiGarage', line(-1085, 1511, -840, 1511), -1, [70.8, 111.8, 7.9], 'HACK & SONS TAXI', 'Yellow', 'OFF DUTY FOREVER', 3); garage('taxiGarage2', line(-1085, 1590, -840, 1590), 1, [32, 84.8, 9.8], 'METER RUNNING TAXI CORP.', 'Yellow', 'DRIVERS WANTED', 4);
  garage('autoBody', line(-1085, 1668, -840, 1668), -1, [2.2, 67, 8.2], 'NOBODY LIKE AUTO BODY', 'Blue', 'DENTS WHILE YOU WAIT', 5); garage('flatFix', line(-1085, 1668, -840, 1668), -1, [184.6, 201.8, 8.1], 'FLAT FIXED', 'Red', 'OPEN 25 HOURS', 7);

  // ------------------------------------------------------------------ the cinema on 23rd Street near Eighth, and the art school near Third
  L.add('cinema23', {
    local: true, x: -251, z: 1769, near: 130, high: 12,
    shell: function (k) {
      line(-276, 1752.5, 0, 1752.5)(k, [15.7, 34, 16.4], 1); k.box(0, 0.15, 17.9, 0.3, 4.2, 13.5, 'cqRed', P0); k.box(0, 0.2, 17.9, 0.4, 0, 4.2, 'cqBlack', P0); k.quad([-7.8, 0.2, 0.42], [7.8, 0.2, 0.42], [7.8, 3.3, 0.42], [-7.8, 3.3, 0.42], 'pvG'); k.box(0, 1.5, 15, 2.9, 3.6, 5, 'cqBlack', U); k.box(0, 1.5, 14.6, 3, 3.85, 4.75, 'cqScreen', P0);
      D.text(k, 'NOW SHOWING: THE LONG STOPLIGHT', 0, 4.12, 3.03, 0.36, 'black', { t: 1.1 }); D.text(k, 'CHELSEA PICTURES', 0, 9, 0.36, 0.9, 'neonW', { t: 1 }); [-7.6, 7.6].forEach(function (x) { k.box(x, 0.5, 0.35, 0.6, 5.2, 13.8, 'neonR', U); }); k.at();
    },
    detail: function (k) { line(-276, 1752.5, 0, 1752.5)(k, [15.7, 34, 16.4], 1); for (var x = -7.2; x <= 7.3; x += 0.48) { k.box(x, 3.02, 0.1, 0.1, 3.64, 3.74, 'neonY', U); k.box(x, 3.02, 0.1, 0.1, 4.86, 4.96, 'neonY', U); } [-5.6, -3.4, 3.4, 5.6].forEach(function (q, i) { k.box(q, 0.45, 1.3, 0.08, 1, 2.9, 'cqGold', P0); k.box(q, 0.5, 1.14, 0.06, 1.08, 2.82, ['cqBlue', 'cqOrange', 'cqPurple', 'cqTeal'][i], P0); }); k.at(); }
  });
  S('cqScreen', { kind: 4, tex: 'stucco', wall: '#fff3da', sp: '#e2ddd0', glow: 1.4, grit: 0.1 });
  L.add('artSchool', {
    local: true, x: 1276, z: 1738, near: 130, high: 24,
    shell: function (k) {
      [[45.5, 60.6], [60.6, 82.9]].forEach(function (f, i) { line(1205, 1752, 1421, 1752)(k, [f[0], f[1], 14.1], -1); var w = f[1] - f[0]; k.box(0, 0.2, w - 0.2, 0.4, 3.4, 4.9, 'cqBlack', U); D.text(k, i ? 'SCHOOL OF LOOKING' : 'GALLERY', 0, 3.85, 0.42, i ? 0.75 : 0.6, 'white', { t: 1.1 }); for (var x = -w / 2 + 2; x < w / 2 - 1; x += 5.6) { k.box(x, 0.75, 0.07, 1.2, 7, 14, 'cqRed', U); k.box(x, 0.7, 0.05, 1.4, 14, 14.06, 'black', P0); } }); k.at();
    }
  });

  // ------------------------------------------------------------------ the hospital's glass tower on the East River, 33rd to 34th Street (2018), a sharp prow to the north
  S('lk', { kind: 1, bay: 1.6, fh: 4.6, w: 1.52, h: 3.5, sill: 0.95, n: 1, dep: 0.05, px: 1, py: 1, fr: 0.04, tex: 'stucco', wall: '#a9b6bd', mu: '#c3ccd0', gl: '#a9c6d6', f0: 0.3, bl: 0.35, lit: 1.2, e: 0.2, rough: 0.35, grit: 0.25 }); S('lkP', { kind: 0 }, 'lk'); S('lkG', { fh: 9, bay: 3.2, w: 3.1, h: 8.6, sill: 0.2, px: 1, py: 3, bl: 0, lit: 3 }, 'lk');
  S('ts', { kind: 1, bay: 2.9, fh: 3.75, w: 1.7, h: 1.75, sill: 1, n: 2, dep: 0.15, px: 1, py: 1, tex: 'brickbuff', wall: '#b9b6ab', mu: '#6b7072', bl: 0.5, lit: 1.3, e: 0.8 }); S('tsP', { kind: 0 }, 'ts');
  var KP = [1708.8, 997, 1724.2, 997, 1724.3, 991.7, 1781.7, 991.8, 1776, 968.1, 1771.1, 941.8, 1767.1, 906.3, 1753.7, 906.3, 1753.6, 899.7, 1737.8, 905.5, 1708.8, 905.5], TP = [1666.7, 997.2, 1666.8, 1030.6, 1720, 1030.3, 1720.2, 1041.8, 1740.1, 1041.7, 1740.1, 1030.2, 1770.5, 1030.1, 1770.3, 991.5, 1724.2, 991.7, 1724.1, 997];
  L.add('hospitalTower', {
    x: 1742, z: 975, near: 220, high: 110, cut: [[1751.7, 950.2, 3], [1717.8, 1023.3, 3]],
    shell: function (k) {
      k.prism(KP, 0, 9, 'lkG', { fl: 1 }); k.prism(KP, 9, 100, 'lk', { fl: 20 }); D.band(k, KP, 8.8, 'lkP', 0.4); D.band(k, KP, 53, 'lkP', 0.35); k.cap(KP, 100, 'gravel'); k.parapet(KP, 100, 2.4, 'lkP'); k.prism(k.rect(1716, 912, 1752, 984), 100, 110, 'lkP', { top: 'gravel' }); k.prism(TP, 0, 6, 'lkG', { fl: 1 }); k.prism(TP, 6, 71, 'ts', { fl: 17 }); k.cap(TP, 71, 'gravel'); k.parapet(TP, 71, 1, 'tsP'); k.prism(k.rect(1690, 1000, 1750, 1026), 71, 75.4, 'tsP', { top: 'gravel' });
    },
    detail: function (k) { k.at(1708.8, 951, -PI / 2); k.box(0, 2.5, 26, 5, 5, 5.5, 'lkP', U); D.text(k, 'EMERGENCY', 0, 5.75, 4.9, 0.9, 'neonR', { t: 1.1 }); [-12, 12].forEach(function (x) { k.box(x, 4.4, 0.4, 0.4, 0, 5, 'lkP', PN); }); k.at(); }
  });

  // ------------------------------------------------------------------ the low pavilion at 34th Street and Eighth Avenue: glass, a bright sign, the crowd's corner
  S('pvG', { kind: 1, bay: 2.8, fh: 5, w: 2.7, h: 4.4, sill: 0.3, n: 1, dep: 0.08, px: 1, py: 2, fr: 0.06, tex: 'stucco', wall: '#2a2c2e', mu: '#2f3234', bl: 0, lit: 5, e: 0.15, rough: 0.4 }); S('pvP', { kind: 0 }, 'pvG');
  L.add('eighth34', {
    local: true, x: -250, z: 916, near: 130, high: 7, cut: [[-250, 916, 4]], shell: function (k) { var P = k.rect(-260.8, 901.6, -244.7, 945.2); k.prism(P, 0, 5, 'pvG', { fl: 1 }); k.prism(P, 5, 6.4, 'pvP', { top: 'gravel' }); D.band(k, P, 4.9, 'cqRed', 0.3); k.at(-260.8, 923.4, -PI / 2); D.text(k, 'DOUGH & BEHOLD', -9, 5.35, 0.1, 0.72, 'neonY', { t: 1.1 }); D.text(k, 'SPORTS THING', 11, 5.35, 0.1, 0.72, 'neonR', { t: 1.1 }); k.at(-252.75, 901.6, PI); D.text(k, 'DOUGH & BEHOLD', 0, 5.35, 0.1, 0.7, 'neonY', { t: 1.1 }); k.at(); },
    detail: function (k) { k.at(-260.8, 923.4, -PI / 2); [-14, 3, 15].forEach(function (x) { k.quad([x - 1, 0.12, 0.05], [x + 1, 0.12, 0.05], [x + 1, 2.9, 0.05], [x - 1, 2.9, 0.05], 'door'); k.box(x, 0.7, 3, 1.4, 3, 3.15, 'pvP', U); }); k.at(); }
  });
})();
