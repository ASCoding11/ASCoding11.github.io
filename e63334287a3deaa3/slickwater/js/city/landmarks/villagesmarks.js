// St Mark's Place between Third and Second Avenue: old houses and tenements with two shops one over the other, the lower half below the sidewalk behind a rail, the upper at the head of a stoop;
// fire stairs, awnings, upright signs, neon upstairs, racks and stands on the pavement. Outlines and heights from the City's 3D model; which shop is where is ours, names included.
(function () {
  'use strict';
  var L = RP.Landmarks, V = RP.Villages, S = L.style, UP = {}, P0 = { plain: true };
  // side (0 north, 1 south), west end, east end, back, height, middle of the plain building, wall, kind, storeys, windows across; up: [paint, name, awning] of the shop on the parlour floor, low: of the one in the cellar; shop: on the street
  var H = [
    [0, 1251.3, 1258.5, 2892.6, 18.9, 1254.9, 2905.2, 'red', 'ital', 5, 3, { up: ['black', 'TATTOO & PIERCING'], low: ['red', 'SAKE BAR'], esc: 1 }],
    [0, 1258.5, 1265.6, 2889.5, 19.5, 1262.5, 2903.6, 'cream', 'ten', 5, 3, { shop: { c: 'black', name: 'BOOTS & SHOES', aw: 'Black' }, esc: 1 }],
    [0, 1265.6, 1275.7, 2889.3, 19.1, 1268.9, 2901.9, 'deep', 'neo', 5, 4, { up: ['wood', 'RECORDS', 'Yellow'], low: ['green', 'TAVERN'], esc: 1 }],
    [0, 1275.7, 1283.7, 2893, 20.6, 1280.5, 2901.1, 'orange', 'ten', 5, 3, { up: ['red', 'VINTAGE LEATHER', 'Black'], low: ['black', 'COMICS CELLAR'], esc: 1 }],
    [0, 1283.7, 1291.5, 2891.7, 24, 1288.2, 2902.1, 'buff', 'ren', 6, 3, { shop: { c: 'red', name: 'DUMPLINGS', aw: 'Red' }, esc: 1 }],
    [0, 1291.5, 1299.5, 2888.7, 23, 1294.4, 2903.1, 'red', 'ren', 6, 3, { up: ['navy', 'KARAOKE'], low: ['yellow', 'CURRY HOUSE', 'Orange'], esc: 1 }],
    [0, 1299.5, 1307.3, 2891.8, 20.8, 1302.3, 2906, 'white', 'ital', 5, 3, { up: ['teal', 'T-SHIRTS & HATS', 'White'], low: ['red', 'PUNK VINTAGE'], esc: 1 }],
    [0, 1331.3, 1339.2, 2891.3, 20.3, 1334.1, 2903.6, 'red', 'ital', 5, 3, { up: ['black', 'COMICS'], low: ['wood', 'DARTS BAR'], esc: 1 }],
    [0, 1339.2, 1347, 2891.8, 21.3, 1343.4, 2906, 'pink', 'ten', 5, 3, { shop: { c: 'green', name: 'BUBBLE TEA', aw: 'Green' }, esc: 1 }],
    [0, 1347, 1355.1, 2904.1, 19.7, 1351, 2912.3, 'deep', 'ital', 5, 3, { up: ['white', 'HATS & SHADES', 'Navy'], low: ['black', 'RAMEN', 'Red'], esc: 1 }],
    [0, 1355.1, 1363, 2897.8, 19.1, 1359.1, 2909.2, 'grey', 'ten', 5, 3, { up: ['red', 'TAROT & CURIOS'], low: ['blue', 'JAZZ RECORDS'], esc: 1 }],
    [0, 1363, 1370.9, 2900.3, 20.2, 1367, 2905.7, 'orange', 'neo', 5, 3, { shop: { c: 'yellow', name: 'EGG CREAM & NEWS', aw: 'Yellow' }, esc: 1 }],
    [1, 1252, 1259.5, 2977, 18.2, 1255.9, 2960.6, 'red', 'greek', 4, 3, { up: ['black', 'LEATHER BOOTS'], low: ['navy', 'PIERCING'], esc: 1 }],
    [1, 1259.5, 1268, 2974.9, 18.7, 1262.7, 2960.5, 'brown', 'ital', 4, 3, { up: ['green', 'POETS BOOKS'], low: ['wood', 'CHESS & TEA'] }],
    [1, 1268, 1275.8, 2972.8, 18.7, 1270.1, 2961.3, 'cream', 'ten', 5, 3, { shop: { c: 'red', name: 'YAKITORI', aw: 'Red' }, esc: 1 }],
    [1, 1283.5, 1291.4, 2975, 19.9, 1287.5, 2962.6, 'orange', 'ital', 5, 3, { up: ['blue', 'VINTAGE DENIM', 'Navy'], low: ['black', 'NOODLES', 'Red'], esc: 1 }],
    [1, 1291.4, 1299.3, 2972.8, 19.9, 1295.6, 2962.6, 'red', 'neo', 5, 3, { up: ['wood', 'GUITARS'], low: ['green', 'POOL HALL'], esc: 1 }],
    [1, 1299.3, 1307.2, 2966.4, 21.9, 1302.6, 2959.3, 'white', 'ten', 6, 3, { shop: { c: 'black', name: 'TATTOO', ink: 'neonRed' }, esc: 1 }],
    [1, 1315.4, 1323.2, 2974.8, 19.7, 1318.6, 2962.1, 'deep', 'ital', 5, 3, { up: ['red', 'RECORDS & TAPES', 'Black'], low: ['black', 'BASEMENT BAR'], esc: 1 }],
    [1, 1323.2, 1331.2, 2973.8, 21.3, 1328.5, 2958.9, 'buff', 'ren', 6, 3, { shop: { c: 'teal', name: 'BAGELS', aw: 'White' }, esc: 1 }],
    [1, 1331.2, 1339.2, 2967, 20.6, 1335.2, 2955.4, 'red', 'ital', 5, 3, { up: ['black', 'LEATHER & STUDS'], low: ['yellow', 'FRIES & HOT DOGS', 'Yellow'], esc: 1 }],
    [1, 1339.2, 1347.1, 2960.2, 19.5, 1343.2, 2952, 'dark', 'ital', 5, 3, { up: ['pink', 'PALMS & TAROT'], low: ['black', 'KARAOKE'], esc: 1 }],
    [1, 1347.1, 1354.5, 2974.9, 23.6, 1351, 2959.3, 'orange', 'ren', 6, 3, { shop: { c: 'red', name: 'PIZZA SLICE', aw: 'Green' }, esc: 1 }],
    [1, 1354.5, 1362.8, 2974.8, 18.7, 1359.2, 2959.6, 'red', 'greek', 4, 3, { up: ['green', 'VINTAGE HATS'], low: ['red', 'SOBA'] }],
    [1, 1362.8, 1370.5, 2974.7, 20.7, 1366.4, 2960.1, 'cream', 'ital', 5, 3, { up: ['navy', 'COMICS & GAMES', 'Navy'], low: ['wood', 'WINE CELLAR'], esc: 1 }],
    [1, 1370.5, 1376.9, 2966.3, 23.2, 1372.5, 2954.9, 'red', 'ten', 6, 2, { shop: { c: 'white', name: 'CHEESE & BREAD', aw: 'Red' }, esc: 1 }]
  ], BH = 1.98, SINK = 0.98;
  H.forEach(function (h) { if (h[11].up) UP[h[0] + ' ' + Math.round((h[1] + h[2]) / 2 / 4)] = 1; });
  // from here on: the front's frame, dz before the wall and y over the street
  function on(k, f, dz, y) { var l = V.front(k, f.a, f.b), w = Math.atan2(f.a[1] - f.b[1], f.b[0] - f.a[0]); if (dz || y) k.at(f.a[0] + Math.sin(w) * dz, f.a[1] + Math.cos(w) * dz, w, y); return l; }
  function low(k, f, x0, x1, s, near) { on(k, f, 0.04, -SINK); V.shop(k, x0, x1, BH + SINK, { c: s[0], name: s[1], d: 0 }, near); if (!near) return;
    on(k, f); var xg = x0 + 0.1 + (x1 - x0 - 0.2) / Math.max(2, Math.round((x1 - x0) / 1.75)) / 2, z = 1.5; // the well before it: dark ground, a stone rim, steps going down at the door, a rail with a gap
    k.quad([x0 + 0.1, 0.165, z], [x1, 0.165, z], [x1, 0.165, 0.05], [x0 + 0.1, 0.165, 0.05], 'awBlack', P0); [0, 1, 2].forEach(function (i) { k.quad([xg - 0.55, 0.172 + i * 0.002, z - i * 0.42], [xg + 0.55, 0.172 + i * 0.002, z - i * 0.42], [xg + 0.55, 0.172 + i * 0.002, z - 0.3 - i * 0.42], [xg - 0.55, 0.172 + i * 0.002, z - 0.3 - i * 0.42], i ? 'tgrey' : 'tstone', P0); });
    V.slab(k, xg + 0.6, x1, 0.15, 0.32, z + 0.1, 'tstone', { z0: z - 0.08 }); V.fence(k, xg + 0.65, z, x1 - 0.05, z, 0.3, 0.9, { gap: 0.2 }); V.fence(k, x1 - 0.05, 0.1, x1 - 0.05, z, 0.3, 0.9, { gap: 0.2 }); if (s[2]) V.awning(k, x0 + 0.1, x1 - 0.1, BH - 0.86, 0.6, 'aw' + s[2], { h: 0.2, fall: 0.14 }); }
  function up(k, f, x0, x1, s, near) { var c = 's' + s[0], g = 3.45, d = 0.42, w = x1 - x0, n = Math.max(2, Math.round(w / 1.6)), b = (w - 0.2) / n, i;
    if (!near) { on(k, f); k.box((x0 + x1) / 2, d / 2, w, d, BH + 0.02, BH + g, c + 'P', { plain: true, under: true, top: 'vTar' }); on(k, f, d + 0.01, BH); k.wall(x1, 0, x0, 0, 0, g, c + 'G', { n: n, fl: 1 }); if (s[2]) V.awning(k, x0, x1, g - 0.9, 1, 'aw' + s[2], { h: 0.6 }); return; }
    on(k, f, d + 0.02, BH); V.slab(k, x0, x1, g - 0.85, g - 0.2, 0.12, c + 'P', { under: true }); V.run(k, x0 - 0.05, x1 + 0.05, g - 0.22, [[0.12, 0], [0.28, 0.1], [0.28, 0.2], [0, 0.24]], c + 'P'); V.slab(k, x0, x1, 0, 0.5, 0.07, c + 'P', { under: true });
    for (i = 0; i <= n; i++) V.slab(k, x0 + 0.1 + i * b - 0.05, x0 + 0.1 + i * b + 0.05, 0.5, g - 0.85, 0.07, c + 'P', { top: false }); var B = []; for (i = 0; i < n; i++) B.push([x0 + 0.15 + i * b, x0 + 0.05 + (i + 1) * b]); if (!(RP.Shops && RP.Shops.behind && RP.Shops.behind(k, B, 0.5, g - 0.85, s[1]))) for (i = 0; i < n; i++) V.goods(k, x0 + 0.17 + i * b, x0 + 0.03 + (i + 1) * b, g - 0.95, s[1], i);
    var h = Math.min(0.36, 0.88 * w / V.width(s[1], 1)); V.text(k, s[1], (x0 + x1) / 2, g - 0.52 - h / 2, h, 0.14, /white|cream|yellow|pink/.test(s[0]) ? 'vBlack' : 'vCream', { w: 1.45, lit: true }); }
  var F = H.map(function (h, i) { var z = h[0] ? 2943.4 : 2920.7, o = h[11], m = i % 2, A = h[0] ? [h[2], z] : [h[1], z], B = h[0] ? [h[1], z] : [h[2], z], w = h[2] - h[1];
    var f = { a: A, b: B, H: h[4], n: h[10], st: h[9], c: h[7], t: h[8], seed: i, tr: ['black', 'brown', 'green', 'cream', 'red'][i % 5], esc: !!o.esc, es: i % 4 === 2 ? 'vRed' : 'vIron' };
    if (o.up) { f.bh = BH; f.door = m ? h[10] - 1 : 0; f.st = h[9] - 0; } else f.shop = Object.assign({ half: 0.76 }, o.shop);
    return { f: f, o: o, P: [h[1], h[0] ? z : h[3], h[2], h[0] ? z : h[3], h[2], h[0] ? h[3] : z, h[1], h[0] ? h[3] : z], H: h[4], c: [h[5], h[6]], s: h[0], w: w }; });
  function shops(k, q, near) { if (!q.o.up) return; var l = V.lay(q.f), d = l.di, a = d ? 0.15 : l.e + l.bw + 0.08, b = d ? l.e + d * l.bw - 0.08 : q.w - 0.15; low(k, q.f, a, b, q.o.low, near); up(k, q.f, a, b, q.o.up, near); }
  [0, 1].forEach(function (s) { var G = F.filter(function (q) { return q.s === s; }); for (var i = 0; i < G.length; i += 3) (function (g, n) {
    L.add('marks' + 'NS'[s] + n, { local: true, x: g[g.length >> 1].f.a[0], z: g[0].f.a[1], near: 85, cut: g.map(function (q) { return [q.c[0], q.c[1], 1]; }),
      shell: function (k) { g.forEach(function (q) { k.at(); V.body(k, q.P, q.H, { fronts: [V.facing(q.P, (q.f.a[0] + q.f.b[0]) / 2, q.f.a[1] + (s ? -3 : 3))], par: 0.35, s: 'vParty' }); V.house(k, q.f, false); shops(k, q, false); V.houseSolid(k, q.f); }); },
      detail: g.map(function (q) { return function (k) { V.house(k, q.f, true); shops(k, q, true); }; }) }); })(G.slice(i, i + 3), i / 3); });
  // ------------------------------------------------------------------ St Marks Place, Third to Second Avenue: upright signs on every other house, neon in the upstairs windows, racks and stands out on the pavement (the houses are the ordinary ones)
  S('mkP', { kind: 4, tex: 'stucco', wall: '#ff5fa8', sp: '#c7467f', glow: 2.6, grit: 0 }); ['Tee #8a2f33', 'Den #33475f', 'Oli #5b5f3f', 'Sun #b98d34', 'Lil #6f5a80'].forEach(function (c) { c = c.split(' '); S('mk' + c[0], { kind: 0, tex: 'stucco', wall: c[1], rough: 0.95, grit: 0.4 }); });
  ['Red #c23a2e', 'Yellow #dcae3c', 'White #e6e0d0', 'Navy #35518a', 'Teal #3f938d', 'Green #3a7a58', 'Orange #d5743a'].forEach(function (c) { c = c.split(' '); S('lb' + c[0], { kind: 4, tex: 'stucco', wall: c[1], sp: c[1], glow: 0.75, grit: 0.2 }); });
  (function () {
    // [west end, east end] of each house; the north side's fronts stand at z 2920.6, the south side's at 2943.6
    var N = [1251.4, 1258.5, 1265.5, 1275.7, 1283.7, 1291.5, 1299.5, 1307.3, 1331.2, 1339.2, 1347, 1355.1, 1363, 1370.9], O = [1243.6, 1252, 1259.5, 1268, 1275.8, 1283.3, 1291.4, 1299.3, 1307.2, 1315.3, 1323.2, 1331.1, 1339.1, 1347.1, 1354.4, 1362.7, 1370.5, 1376.8],
      B = ['RAMEN lbRed vWhite', 'TATTOO vBlack neonRed', 'RECORDS lbYellow vBlack', 'YAKITORI lbWhite awRed', 'PIERCING vBlack mkP', 'KARAOKE lbNavy vWhite', 'DUMPLINGS lbYellow awRed', 'VINTAGE lbTeal vWhite', 'COMICS lbRed vWhite', 'BUBBLE TEA lbGreen vWhite', 'T-SHIRTS lbWhite vBlack', 'CURRY lbOrange vWhite', 'BOOTS vBlack vWhite', 'NOODLES lbWhite awRed'],
      U = ['TATTOO neonRed', 'PALMS READ mkP', 'KARAOKE neonBlue', 'OPEN LATE neonRed', 'PIERCING mkP', 'RAMEN neonWarm'], Q = [];
    [[N, 0], [O, 1]].forEach(function (q) { for (var i = 0; i + 1 < q[0].length; i++) if (q[0][i + 1] - q[0][i] < 12) Q.push({ a: q[1] ? [q[0][i + 1], 2943.5] : [q[0][i], 2920.7], b: q[1] ? [q[0][i], 2943.5] : [q[0][i + 1], 2920.7], n: Q.length, s: q[1], up: UP[q[1] + ' ' + Math.round((q[0][i] + q[0][i + 1]) / 2 / 4)] ? 1 : 0 }); });
    var rack = function (k, x, z, n, near) { var c = ['mkTee', 'mkDen', 'mkOli', 'vBlack', 'mkSun', 'mkLil', 'awWhite']; [x, x + 1.7].forEach(function (u) { k.tube([[u, 0.15, z], [u, 1.75, z]], 0.025, 5, 'vIron'); V.slab(k, u - 0.03, u + 0.03, 0.15, 0.2, z + 0.28, 'vIron', { z0: z - 0.28 }); }); k.tube([[x, 1.72, z], [x + 1.7, 1.72, z]], 0.025, 5, 'vIron'); for (var i = 0; i < 11; i++) V.slab(k, x + 0.1 + i * 0.14, x + 0.19 + i * 0.14, 0.85 - (i * 7 % 3) * 0.12, 1.66, z + 0.24, c[(i * 3 + n) % 7], { z0: z - 0.24, under: true }); },
      stand = function (k, x, z, n) { V.slab(k, x, x + 0.7, 0.15, 1.95, z + 0.35, n % 2 ? 'awTeal' : 'vBlack', { z0: z + 0.1 }); for (var i = 0; i < 7; i++) for (var j = 0; j < 2; j++) { k.quad([x + 0.08 + j * 0.31, 0.5 + i * 0.2, z + 0.36], [x + 0.31 + j * 0.31, 0.5 + i * 0.2, z + 0.36], [x + 0.31 + j * 0.31, 0.6 + i * 0.2, z + 0.36], [x + 0.08 + j * 0.31, 0.6 + i * 0.2, z + 0.36], ['mkSun', 'neonRed', 'mkLil', 'awTeal', 'mkTee'][(i + j * 2 + n) % 5]); } };
    for (var i = 0; i < Q.length; i += 5) (function (G) {
      L.add('stMarks' + G[0].n, { local: true, x: G[Math.floor(G.length / 2)].a[0], z: G[0].a[1], near: 100, shell: function (k) { G.forEach(function (q) { var w = B[q.n % B.length].match(/^(.*) (\S+) (\S+)$/), H = w[1].length * 0.52 + 0.3, l = V.front(k, q.a, q.b), y = (q.up ? 5.9 : 4.5) + q.n % 3 * 0.5; V.slab(k, 0.22, 0.46, y, y + H, 1.3, w[2], { z0: 0.2, under: true }); [y + 0.3, y + H - 0.3].forEach(function (h) { V.slab(k, 0.31, 0.37, h, h + 0.06, 0.22, 'vIron', { under: true }); });
          if (q.up) return; if (q.n % 3 === 0) V.solid(k, 1.2, 3, 0.8, 1.4, 0, 1.7); else if (q.n % 3 === 1) V.solid(k, l - 1.9, l - 1.2, 0.6, 1.3, 0, 1.95); }); },
        detail: G.map(function (q) { return function (k) { var w = B[q.n % B.length].match(/^(.*) (\S+) (\S+)$/), H = w[1].length * 0.52 + 0.3, l = V.front(k, q.a, q.b), y = (q.up ? 5.9 : 4.5) + q.n % 3 * 0.5, u = U[q.n % U.length].match(/^(.*) (\S+)$/); if (q.up) {} else if (q.n % 3 === 0) rack(k, 1.25, 1.1, q.n); else if (q.n % 3 === 1) stand(k, l - 1.9, 0.95, q.n);
          if (q.n % 2) V.text(k, u[1], l / 2 + 0.4, q.up ? 6.9 : 5.6, 0.36, 0.1, u[2], { neon: 0.034 }); V.blade2(k, 0.47, 0.21, 0.76, y + 0.12, H - 0.2, w[1], w[3], /^(neon|mk)/.test(w[3])); }; }) }); })(Q.slice(i, i + 5));
  })();
})();
