/*
 * The houses of the Villages and the Lower East Side (on top of villagekit.js): brick and brownstone rows with stoops, tenements with fire
 * stairs, shop fronts. V.house(k, o, near) draws the front of one, from its shell (near false) and from its detail (near true):
 *
 *   o.a, o.b     its left and right end as you stand before it · o.H to the top of the cornice · o.n windows across · o.st floors over the street or the stoop
 *   o.c          the wall (V.WALLS): red deep orange buff tan brown grey white cream pink dark lime
 *   o.t          'fed' Federal (about 1800 to 1835: low, dormers, flat stone lintels, a fan light) · 'greek' (to 1850: columns or pilasters at the door,
 *                a dentil cornice) · 'ital' (to 1870: a hood on brackets over the door, caps over the windows, a cornice on brackets) · 'neo' (to 1885: the same, all
 *                corners) · 'queen' (1880s: arches, bands, a stepped top) · 'ren' (from 1890: tenements in light brick, keystones, a heavy cornice) · 'ten' a plain tenement
 *   o.bh         the stoop's height (0: the door is on the street) · o.door which window the door stands under · o.tr paint of the cornice (V.TRIMS)
 *   o.shop       { c: paint (V.PAINTS), name, ink, aw: awning, blade: words on a hanging sign, two: a second one beside it } a shop front instead of the ground floor
 *   o.dorm       how many dormers · o.esc fire stairs · o.shut shutters · o.six panes six over six · o.port columns at the door · o.vine ivy
 *

 * TO USE IT FOR ANOTHER DISTRICT (functions and options here stay as they are):
 *   V.houses('myRow', P, H, [{ a: [x, z], b: [x, z], n: 3, st: 4, c: 'brown', t: 'ital', bh: 1.8 }], { cut: [[x, z]], near: 90 })
 *   P the outline (it goes to the roof at H), a and b the front's left and right end from the street, cut the points of the plain buildings it stands in for.
 *   A second front with side: true for a corner. The file must load after villagekit.js and villagehouse.js; V.hard makes the walls solid.
 *   Whole districts from the commission's records: tools/landmarks/villages/rows.py; V.rows() makes them all.
 *
 * Its solid stoop and columns: V.houseSolid(k, o), once, in the shell.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, V = RP.Villages, P0 = { plain: true };
  V.LOOK = {}; function look(n, o, from) { S(n, o, from); V.LOOK[n] = Object.assign({}, V.LOOK[from] || { bay: 2.4, fh: 3.3 }, o); return n; }
  V.look = look;
  V.WALLS = { red: ['brick', '#815548'], deep: ['brick', '#664239'], orange: ['brick', '#946653'], buff: ['brickbuff', '#a09280'], tan: ['brickbuff', '#877868'], brown: ['stone', '#665248'], grey: ['stucco', '#8c8e8d'], white: ['stucco', '#c9c6bd'], cream: ['stucco', '#bcb094'], pink: ['stucco', '#b08a7e'], dark: ['stucco', '#404243'], lime: ['stone', '#b5aa94'] };
  V.wallset = function (c, tex, wall, mu, more) {
    var n = 'h' + c; mu = mu || '#d5d2c8'; look(n + 'W', Object.assign({ kind: 1, bay: 2.4, fh: 3.3, w: 1.04, h: 1.95, sill: 0.7, dep: 0.17, px: 1, py: 2, fr: 0.07, tex: tex, wall: wall, mu: mu, bl: 0.5, lit: 0.9, e: 0.25, rough: 0.9 }, more));
    look(n + 'G', { px: 3, py: 4, fr: 0.045 }, n + 'W'); look(n + 'A', { kind: 5 }, n + 'W'); look(n + 'L', { fh: 3.8, h: 2.6, sill: 0.42 }, n + 'W'); look(n + 'M', { fh: 3.8, h: 2.6, sill: 0.42, px: 3, py: 6, fr: 0.045 }, n + 'W'); S(n + 'P', { kind: 0 }, n + 'W'); return n;
  };
  Object.keys(V.WALLS).forEach(function (c) { V.wallset(c, V.WALLS[c][0], V.WALLS[c][1], /white|cream|lime|buff/.test(c) ? '#3c3a36' : null); });
  V.TRIMS = { black: '#232526', brown: '#46332a', green: '#30463b', cream: '#b7ab91', white: '#cfccc2', grey: '#7f8482', red: '#5c2b24', rust: '#6b4a3c' };
  Object.keys(V.TRIMS).forEach(function (c) { S('t' + c, { kind: 0, tex: 'stucco', wall: V.TRIMS[c], rough: 0.6, grit: 0.6 }); }); S('tstone', { kind: 0, tex: 'stone', wall: '#a79c87', rough: 0.85 });
  // shop paints: G the glass of the front, P its wood
  V.PAINTS = { black: '#1f2122', green: '#26443a', red: '#7c241d', blue: '#2b4660', navy: '#1f2a3c', white: '#cbc8be', wood: '#6a4a32', cream: '#bfb293', yellow: '#c0922f', teal: '#3c6a69', pink: '#b9707a', grey: '#6f7473' };
  Object.keys(V.PAINTS).forEach(function (c) { S('s' + c + 'G', { kind: 1, bay: 1.7, fh: 3.6, w: 1.56, h: 2.1, sill: 0.62, dep: 0.12, px: 1, py: 1, fr: 0.05, tex: 'stucco', wall: V.PAINTS[c], mu: V.PAINTS[c], bl: 0, lit: 3, rough: 0.5, grit: 0.4, e: 0.1 }); S('s' + c + 'P', { kind: 0 }, 's' + c + 'G'); });
  ['Red #a3281f', 'Green #24513c', 'Navy #22304a', 'White #d6d2c6', 'Black #202122', 'Yellow #d0a437', 'Orange #c4602c', 'Teal #2f7470', 'Wine #5d1f2a'].forEach(function (c) { c = c.split(' '); S('aw' + c[0], { kind: 0, tex: 'stucco', wall: c[1], rough: 0.95, grit: 0.35 }); });
  S('awStripe', { kind: 2, bay: 0.5, fh: 50, h: 0, w: 0, mw: 0.25, wall: '#d9d4c6', sp: '#d9d4c6', mu: '#a3281f', tex: 'stucco', grit: 0.3, e: 0 }); S('vIvy', { kind: 0, tex: 'stucco', wall: '#3c4634', rough: 1, grit: 1 }); S('vIvy1', { wall: '#4c5f37' }, 'vIvy'); S('vIvy2', { wall: '#65774a' }, 'vIvy'); S('vShut', { kind: 2, bay: 0, fh: 0.09, h: 0.03, mw: 0, wall: '#1f2b26', sp: '#121a17', tex: 'stucco', grit: 0.3, e: 0 });

  // where everything on a front sits
  function lay(o) {
    if (o._l) return o._l; var len = Math.hypot(o.b[0] - o.a[0], o.b[1] - o.a[1]), n = o.n, e = Math.min(0.32, len * 0.05), t = o.t || 'ital', c = 'h' + (o.c || 'red'), hc = o.hc || { fed: 0.4, greek: 0.75, ital: 1.0, neo: 1.0, queen: 1.1, ren: 1.35, ten: 1.1 }[t], bh = o.bh || 0, g = o.shop ? o.g || 3.7 : bh, top = o.H - hc, st = o.st, i, y = g, F = [], six = o.six == null ? t === 'fed' || t === 'greek' : o.six;
    if (!o.shop && bh) F.push([0, bh, six ? 'G' : 'W', 'base']); var w = []; for (i = 0; i < st - (o.shop ? 1 : 0); i++) w.push(o.shop || !bh ? 1 : i === 0 ? 1.2 : i === st - 1 ? 0.88 : 1); if (!w.length) w = [1]; var s = w.reduce(function (a, b) { return a + b; }, 0);
    w.forEach(function (v, i) { var h = (top - g) * v / s, arch = o.arch && (o.arch === true || o.arch.indexOf(i) >= 0); F.push([y, y + h, arch ? 'A' : v > 1.1 ? (six ? 'M' : 'L') : six ? 'G' : 'W', i === 0 && !o.shop ? 'door' : 'up']); y += h; });
    if (o.side) { F.forEach(function (f) { f[3] = 'up'; if (f[2] === 'L') f[2] = 'W'; if (f[2] === 'M') f[2] = 'G'; }); if (o.shop && !o.shops && !o.real) F.unshift([0, g, six ? 'G' : 'W', 'up']); }
    return (o._l = { len: len, n: n, e: e, bw: (len - 2 * e) / n, t: t, c: c, hc: hc, g: g, top: top, F: F, di: o.side ? -1 : o.door == null ? 0 : o.door, tr: 't' + (o.tr || { fed: 'white', greek: 'white', ital: 'brown', neo: 'black', queen: 'red', ren: 'cream', ten: 'green' }[t]), st: o.stone || (t === 'fed' || t === 'greek' ? 'tstone' : /red|deep|orange/.test(o.c || 'red') ? 'vBrown' : c + 'P') });
  }
  V.lay = lay;
  function each(l, f, F) { var k = V.LOOK[l.c + f[2]], q = (f[1] - f[0]) / k.fh, y0 = f[0] + k.sill * q, y1 = y0 + k.h * q, w = k.w * l.bw / k.bay, i; for (i = 0; i < l.n; i++) if (f[3] !== 'door' && f[3] !== 'base' || i !== l.di) F(l.e + (i + 0.5) * l.bw, w, y0, y1, i, f[2] === 'A'); }

  // what stands in a shop window from x0 to x1, up to y1, by the shop's name: flat shapes a hand's breadth before the glass, against the light after dark
  var INK = ['awRed', 'awNavy', 'awYellow', 'awGreen', 'vCream', 'awOrange', 'awTeal', 'awWine', 'vWood', 'awBlack'];
  V.goods = function (k, x0, x1, y1, name, q) {
    var w = x1 - x0, h = q * 7 + name.length * 5 + Math.round(x0 * 3), i, j, x, z = 0.045, ink = function (n) { return INK[(h * 3 + n * 7) % INK.length]; }, box = function (a, b, c, d, s) { k.quad([a, c, z], [b, c, z], [b, d, z], [a, d, z], s, P0); }, shelf = function (y) { box(x0, x1, y - 0.035, y, 'vWood'); };
    if (w < 0.6) return;
    if (/SUPPLY|SINKS|STEEL|KITCHEN|POTS|OVENS|SLICERS|COOLER|CHINA|KNIVES|STOOLS|PIZZA PAN/.test(name)) { for (j = 0; j < 3; j++) { y = 0.6 + j * 0.56; box(x0, x1, y - 0.03, y, 'vSteel'); for (x = x0 + 0.06, i = 0; x < x1 - 0.2; i++) { var pw = 0.16 + ((h + i * 3 + j) % 4) * 0.05, ph = 0.12 + ((h + i * 5 + j * 2) % 4) * 0.07; pw = Math.min(pw, x1 - x - 0.03); box(x, x + pw, y, y + ph, (h + i + j) % 6 ? 'vSteel' : 'vCopper'); box(x - 0.02, x + pw + 0.02, y + ph, y + ph + 0.02, 'awBlack'); x += pw + 0.07; } } return; }
    if (/BOOK|POETS|COMICS|RECORD|CURIOS|TAROT|CHESS|GAMES/.test(name)) { var rec = /RECORD/.test(name) ? 0.3 : 0; for (j = 0; j < 3; j++) { var y = 0.62 + j * 0.56; shelf(y); for (x = x0 + 0.05, i = 0; x < x1 - 0.12; i++) { var a = rec || 0.05 + ((h + i * 5 + j) % 4) * 0.045, t = rec || 0.2 + ((h + i * 3 + j * 2) % 5) * 0.045; if ((h + i + j) % 7 !== 3) box(x, Math.min(x + a, x1), y, y + t, ink(i + j * 3)); x += a + (rec ? 0.07 : 0.012); } } }
    else if (/VINTAGE|SHOE|FABRIC|HATS|LEATHER|LINEN/.test(name)) for (i = 0; i < 2; i++) { x = x0 + w * (0.28 + i * 0.44); var s = ink(i); k.poly([[x - 0.17, 0.85, z], [x + 0.17, 0.85, z], [x + 0.1, 1.4, z], [x + 0.17, 1.72, z], [x - 0.17, 1.72, z], [x - 0.1, 1.4, z]], s, { n: [0, 0, 1] }); box(x - 0.05, x + 0.05, 1.72, 1.92, 'vCream'); box(x - 0.02, x + 0.02, 0.5, 0.85, 'vIron'); }
    else if (/WINE|PICKLES|CANDLES|TEA|HARDWARE|CHEESE|BAGEL|PASTIC|CUPCAKE|BREAD|FLOWER|SPIRITS/.test(name)) { var tall = /WINE|SPIRITS/.test(name); for (j = 0; j < (tall ? 3 : 2); j++) { y = 0.66 + j * 0.52; shelf(y); for (i = 0; i < Math.floor(w / 0.17); i++) { x = x0 + 0.1 + i * 0.17; var b = tall ? 0.04 : 0.055 + ((h + i) % 3) * 0.008; if (x > x1 - 0.06) break; box(x - b, x + b, y, y + (tall ? 0.22 : 0.1 + ((h + i * j) % 3) * 0.05), tall ? ['awGreen', 'awWine', 'awBlack', 'vWood'][(h + i) % 4] : ink(i + j)); if (tall) box(x - 0.014, x + 0.014, y + 0.22, y + 0.32, 'awBlack'); } } }
    else if (/GUITAR|JAZZ|MUSIC|MIKE|HORN|BLUES|CELLAR|TAP|BAR/.test(name)) { for (i = 0; i < 3; i++) { x = x0 + w * (i + 0.5) / 3; box(x - w * 0.14, x + w * 0.14, 1.05 + (i % 2) * 0.12, 1.62 + (i % 2) * 0.12, ink(i)); box(x - w * 0.1, x + w * 0.1, 1.12 + (i % 2) * 0.12, 1.24 + (i % 2) * 0.12, 'vCream'); } box(x0, x1, 0.5, 0.8, 'awBlack'); }
    else if (/BARBER|LAUNDRY|TATTOO|REPAIR/.test(name)) { box(x0 + w * 0.2, x1 - w * 0.2, 1.2, 1.85, 'vCream'); for (i = 0; i < 4; i++) box(x0 + w * 0.27, x1 - w * (0.27 + (h + i) % 3 * 0.06), 1.3 + i * 0.13, 1.34 + i * 0.13, i === 3 ? 'awRed' : 'awBlack'); box(x0, x1, 0.5, 0.72, ink(1)); }
    else if (/LAMP|LIGHT|CHANDEL|BULB|CRYSTAL/.test(name)) {   // a bright wall behind, a shelf of table lamps with their shades
      box(x0, x1, 0.5, y1, 'vCream'); z = 0.055; shelf(1.02); for (i = 0; i < Math.max(2, Math.floor(w / 0.42)); i++) { x = x0 + (i + 0.5) * w / Math.max(2, Math.floor(w / 0.42)); box(x - 0.035, x + 0.035, 1.02, 1.2 + (h + i) % 2 * 0.06, ['vGold', 'vCopper', 'awNavy', 'awGreen'][(h + i) % 4]); k.poly([[x - 0.15, 1.2, 0.06], [x + 0.15, 1.2, 0.06], [x + 0.09, 1.42, 0.06], [x - 0.09, 1.42, 0.06]], (h + i) % 3 ? 'neonWarm' : ink(i), { n: [0, 0, 1] }); } }
    else {   // somewhere to eat: a half curtain on a brass rod, a menu, heads at the tables
      var c = ['vCream', 'awRed', 'awGreen', 'vCream', 'awNavy', 'awWine'][(name.length * 5 + (name.charCodeAt(0) || 0)) % 6]; box(x0, x1, 0.5, 1.22, c); for (i = 1; i < 6; i++) box(x0 + w * i / 6 - 0.012, x0 + w * i / 6 + 0.012, 0.5, 1.22, 'awBlack'); box(x0, x1, 1.22, 1.25, 'vGold'); if ((h + q) % 2) box(x1 - 0.36, x1 - 0.1, 1.42, 1.8, 'vCream'); }
    if ((h + q) % 5 === 0 && y1 > 2.4) box(x0 + 0.08, x0 + 0.44, y1 - 0.42, y1 - 0.16, 'awRed');
  };
  V.shop = function (k, x0, x1, g, o, near) {
    var c = 's' + (o.c || 'black'), len = x1 - x0, n = Math.max(2, Math.round(len / 1.75)), bw = (len - 0.2) / n, d = o.d == null ? (n / 2 | 0) : o.d, i, x;
    if (!near) { k.wall(x1, 0, x0, 0, 0, g, c + 'G', { n: n, fl: 1 }); if (o.aw && !o.flat) V.awning(k, x0 + 0.15, x1 - 0.15, g - 0.95, 1.15, 'aw' + o.aw, { h: 0.62 }); return; }
    V.slab(k, x0, x1, g - 0.9, g - 0.22, 0.16, c + 'P', { under: true }); V.run(k, x0, x1, g - 0.24, [[0.16, 0], [0.3, 0.1], [0.3, 0.2], [0, 0.24]], c + 'P'); [x0 + 0.1, x1 - 0.1].forEach(function (x) { V.slab(k, x - 0.1, x + 0.1, 0, g - 0.9, 0.14, c + 'P'); }); V.slab(k, x0, x1, 0, 0.5, 0.1, c + 'P');
    for (i = 1; i < n; i++) V.slab(k, x0 + 0.1 + i * bw - 0.05, x0 + 0.1 + i * bw + 0.05, 0.5, g - 0.9, 0.07, c + 'P', { top: false }); x = x0 + 0.1 + (d + 0.5) * bw; V.slab(k, x - 0.75, x + 0.75, 0, 0.16, 0.5, 'tstone'); k.quad([x - 0.5, 0.16, 0.11], [x + 0.5, 0.16, 0.11], [x + 0.5, 2.5, 0.11], [x - 0.5, 2.5, 0.11], 'vDoor');
    for (i = 0; i < n; i++) if (i !== d) V.goods(k, x0 + 0.17 + i * bw, x0 + 0.03 + (i + 1) * bw, g - 0.98, o.name || '', i);
    if (o.name) { var h = Math.min(0.36, 0.86 * len / V.width(o.name, 1)); if (o.neon) V.text(k, o.name, (x0 + x1) / 2, g - 0.56 - h / 2, h, 0.24, o.neon, { neon: 0.022 }); else V.text(k, o.name, (x0 + x1) / 2, g - 0.56 - h / 2, h, 0.175, o.ink || (/white|cream|yellow|pink/.test(o.c || '') ? 'vBlack' : 'vCream'), { w: 0.95 }); }
    if (o.blade) { x = o.bx == null ? x1 - 0.25 : o.bx; var q = o.blade.length * 0.26 + 0.25; [-1, 1].forEach(function (s) { V.blade(k, x, g + 0.2, 0.35, o.blade, 0.2, s, o.bs || 'vBlack', o.bi || 'vCream', q); }); k.tube([[x, g + 0.35 + q, 0], [x, g + 0.35 + q, 1.0]], 0.025, 4, 'vIron'); }
    if (o.warm) for (i = 0; i < n; i++) V.lantern(k, x0 + 0.1 + (i + 0.5) * bw, g - 0.16, 0.42, 0.3, 'vIron');
  };
  // an upright sign standing out from the wall at x, its two faces seen along the street; words one letter under the other
  V.blade = function (k, x, y, z, words, h, side, s, ink, H, o) {
    o = o || {}; var w = o.w || h * 1.7, H2 = H || words.length * h * 1.28 + 0.2, X = x + side * 0.06, n = [side, 0, 0]; k.quad(side > 0 ? [X, y, z + w] : [X, y, z], side > 0 ? [X, y, z] : [X, y, z + w], side > 0 ? [X, y + H2, z] : [X, y + H2, z + w], side > 0 ? [X, y + H2, z + w] : [X, y + H2, z], s, P0);
    if (side > 0) { k.quad([X - 0.12, y, z + w], [X, y, z + w], [X, y + H2, z + w], [X - 0.12, y + H2, z + w], s, P0); } var u = h / 6, C = z + w / 2; words.split('').forEach(function (c, i) { var Y = y + H2 - (i + 1) * (H2 - 0.1) / words.length + h * 0.14; (V.glyphs[c] || []).forEach(function (l) { l = l.map(function (p) { return [X + side * (o.neon ? 0.05 : 0.015), Y + p[1] * u, C - side * (p[0] - 2) * u]; }); if (o.neon) k.tube(l, o.neon, 4, ink); else for (var j = 0; j + 1 < l.length; j++) { var a = l[j], b = l[j + 1], dy = b[1] - a[1], dz = b[2] - a[2], q = Math.hypot(dy, dz) || 1, f = u * 0.55, py = dz / q * f, pz = -dy / q * f; k.poly([[a[0], a[1] + py, a[2] + pz], [a[0], a[1] - py, a[2] - pz], [b[0], b[1] - py, b[2] - pz], [b[0], b[1] + py, b[2] + pz]], ink, { n: n }); } }); }); return k;
  };

  V.house = function (k, o, near) {
    var l = lay(o), len = V.front(k, o.a, o.b), c = l.c, x = l.e + (l.di + 0.5) * l.bw, i, j, H = o.H, hc = l.hc, t = l.t, P = c + 'P', bh = o.bh || 0, dw = Math.min(1.15, l.bw * 0.62), D = o.depth || 11;
    if (!near) {
      l.F.forEach(function (f, i) { var s = c + f[2]; if (f[3] === 'up') { k.wall(len, 0, 0, 0, f[0], f[1], s, { n: l.n, e: l.e, fl: 1 }); return; } var x0 = l.e + l.di * l.bw, x1 = x0 + l.bw, w = f[3] === 'base' && t !== 'fed' ? (o.c === 'brown' ? c + f[2] : 'hbrown' + f[2]) : s;
        if (l.di) k.wall(x0, 0, l.e, 0, f[0], f[1], w, { n: l.di, e: 0, fl: 1 }); if (l.di < l.n - 1) k.wall(len - l.e, 0, x1, 0, f[0], f[1], w, { n: l.n - 1 - l.di, e: 0, fl: 1 }); w = w.slice(0, -1) + 'P'; k.wall(l.e, 0, 0, 0, f[0], f[1], w); k.wall(len, 0, len - l.e, 0, f[0], f[1], w); k.wall(x1, 0, x0, 0, f[0], f[1], w);
        if (f[3] === 'door') k.quad([x - dw / 2, bh + 0.1, 0.02], [x + dw / 2, bh + 0.1, 0.02], [x + dw / 2, bh + 2.7, 0.02], [x - dw / 2, bh + 2.7, 0.02], 'vDoor'); });
      if (o.real) {} else if (o.shops) V.shops(k, o, l, false); else if (o.shop && !o.side) { var hw = o.shop.half ? len * o.shop.half : len; V.shop(k, 0, hw, l.g, o.shop, false); if (hw < len) { if (o.shop.two) V.shop(k, hw, len, l.g, o.shop.two, false); else { k.wall(len, 0, hw, 0, 0, l.g, P); k.quad([(hw + len) / 2 - 0.55, 0.15, 0.03], [(hw + len) / 2 + 0.55, 0.15, 0.03], [(hw + len) / 2 + 0.55, 2.7, 0.03], [(hw + len) / 2 - 0.55, 2.7, 0.03], 'vDoor'); } } }
      k.wall(len, 0, 0, 0, l.top, H, t === 'queen' ? P : l.tr); if (t === 'queen') { V.run(k, 0, len, l.top, [[0, 0], [0.1, 0.12], [0.1, 0.4], [0.24, 0.5], [0.24, hc - 0.1], [0.32, hc], [0, hc]], P); } else V.run(k, 0, len, l.top, V.crown(hc, { fed: 0.35, greek: 0.45, ital: 0.75, neo: 0.7, ren: 0.95, ten: 0.75 }[t]), l.tr);
      if (o.dorm) { var y1 = H + Math.min(2.7, D * 0.24), m = -D / 2; k.quad([0, H - 0.05, 0.2], [len, H - 0.05, 0.2], [len, y1, m], [0, y1, m], 'vSlate', P0); k.quad([len, H, -D], [0, H, -D], [0, y1, m], [len, y1, m], 'vSlate', P0); k.poly([[len, H, 0], [len, H, -D], [len, y1, m]], P); k.poly([[0, H, -D], [0, H, 0], [0, y1, m]], P); for (i = 0; i < o.dorm; i++) V.dormer(k, len * (i + 0.5) / o.dorm, H + 0.15, 1.35, 1.35, -0.45, l.tr, { d: 2.2, ped: 0.45 }); [0.4, len - 0.4].forEach(function (x, i) { if (i === (o.seed || 0) % 2) k.box(x, m, 0.7, 1.4, y1 - 0.8, y1 + 1.3, P, P0); }); }
      if (o.mans) { var h2 = o.mans; k.quad([0, H, 0.05], [len, H, 0.05], [len, H + h2, -0.9], [0, H + h2, -0.9], 'vSlate', P0); [0, len].forEach(function (x, j) { k.poly([[x, H, 0.05], [x, H + h2, -0.9], [x, H + h2, -5], [x, H, -5]], P, { n: [j ? 1 : -1, 0, 0] }); }); k.quad([0, H + h2, -0.9], [len, H + h2, -0.9], [len, H + h2, -D], [0, H + h2, -D], 'vTar', P0); k.quad([len, H, -D], [0, H, -D], [0, H + h2, -D], [len, H + h2, -D], P, P0); for (i = 0; i < l.n; i++) V.dormer(k, l.e + (i + 0.5) * l.bw, H + 0.25, 1.25, h2 - 0.8, 0.02, l.tr, { d: 0.9, ped: 0.3 }); V.run(k, 0, len, H + h2 - 0.2, [[-0.9, 0], [-0.7, 0.12], [-0.7, 0.28], [-1.1, 0.28]], l.tr); }
      return len;
    }
    // ---- windows' stones, sills, shutters
    var s = l.st; l.F.forEach(function (f) { each(l, f, function (x, w, y0, y1, i, arch) {
      V.slab(k, x - w / 2 - 0.1, x + w / 2 + 0.1, y0 - 0.13, y0, t === 'fed' ? 0.07 : 0.12, s, { under: true }); if (f[3] === 'base') { for (j = 0; j < 4; j++) V.stroke(k, x - w / 2 + (j + 0.5) * w / 4, y0, x - w / 2 + (j + 0.5) * w / 4, y1, 0.025, 0.04, 'vIron'); return; }
      if (arch) { V.ring(k, x, y1 - w / 2, w, 0.17, 0.08, s, { n: 6, inner: false, key: t !== 'queen' }); }
      else if (t === 'fed') V.slab(k, x - w / 2 - 0.13, x + w / 2 + 0.13, y1, y1 + 0.24, 0.045, s, { under: true });
      else if (t === 'greek') { V.slab(k, x - w / 2 - 0.13, x + w / 2 + 0.13, y1, y1 + 0.2, 0.05, s, { under: true, top: false }); V.slab(k, x - w / 2 - 0.17, x + w / 2 + 0.17, y1 + 0.2, y1 + 0.28, 0.11, s, { under: true }); }
      else if (t === 'ital') { V.slab(k, x - w / 2 - 0.12, x + w / 2 + 0.12, y1, y1 + 0.24, 0.07, s, { under: true, top: false }); V.slab(k, x - w / 2 - 0.22, x + w / 2 + 0.22, y1 + 0.24, y1 + 0.36, 0.21, s, { under: true }); if (f[3] === 'door' || o.rich) [-1, 1].forEach(function (q) { V.slab(k, x + q * (w / 2 + 0.05) - 0.06, x + q * (w / 2 + 0.05) + 0.06, y1 - 0.1, y1 + 0.24, 0.15, s, { under: true, top: false }); V.slab(k, x + q * (w / 2 + 0.07) - 0.06, x + q * (w / 2 + 0.07) + 0.06, y0, y1 - 0.1, 0.06, s, { top: false }); }); }
      else if (t === 'neo') { V.slab(k, x - w / 2 - 0.2, x + w / 2 + 0.2, y1, y1 + 0.3, 0.1, s, { under: true }); [-1, 1].forEach(function (q) { V.slab(k, x + q * (w / 2 + 0.11) - 0.09, x + q * (w / 2 + 0.11) + 0.09, y1 - 0.3, y1, 0.1, s, { under: true, top: false }); }); k.poly([[x - w / 2, y1 + 0.3, 0.06], [x + w / 2, y1 + 0.3, 0.06], [x, y1 + 0.46, 0.06]], s); }
      else { V.slab(k, x - w / 2 - 0.12, x + w / 2 + 0.12, y1, y1 + 0.27, 0.06, s, { under: true }); if (t === 'ren') V.slab(k, x - 0.11, x + 0.11, y1 - 0.04, y1 + 0.42, 0.13, s, { under: true }); }
      if (o.shut) [-1, 1].forEach(function (q) { var X = x + q * (w * 0.78 + 0.02); V.slab(k, X - w * 0.25, X + w * 0.25, y0, y1, 0.06, 'vShut', { top: false, win: true }); });
    }); if ((t === 'queen' || t === 'ren') && f[0] > l.g - 0.1) V.slab(k, 0, len, f[0] - 0.02, f[0] + 0.16, 0.09, s, { under: true }); });
    if (bh && !o.shop && !o.side) V.slab(k, 0, len, bh - 0.12, bh + 0.08, 0.07, t === 'fed' ? s : 'vBrown', { under: true });
    // ---- the cornice's brackets, teeth
    var d = { fed: 0.35, greek: 0.45, ital: 0.75, neo: 0.7, ren: 0.95, ten: 0.75, queen: 0.2 }[t], N; if (t === 'fed' || t === 'greek') { N = Math.round(len / 0.3); for (i = 0; i < N; i++) V.slab(k, (i + 0.22) * len / N, (i + 0.7) * len / N, l.top + hc * 0.44, l.top + hc * 0.64, d * 0.55, l.tr, { top: false, under: true }); }
    else if (t === 'queen') { N = Math.round(len / 0.5); for (i = 0; i < N; i++) V.slab(k, (i + 0.2) * len / N, (i + 0.75) * len / N, l.top + 0.12, l.top + 0.5, 0.22, P, { top: false, under: true }); }
    else { N = l.n * (t === 'ital' ? 1 : 2); for (i = 0; i <= N; i++) (t === 'ital' && i && i < N ? [-0.13, 0.13] : [0]).forEach(function (q) { x = Math.max(0.12, Math.min(len - 0.12, len * i / N)) + q; var z = d * 0.76, m = i % l.n === 0 ? 0.09 : 0.07; k.poly([[x + m, l.top + hc * 0.66, 0], [x + m, l.top + hc * 0.66, z], [x + m, l.top + hc * 0.4, z * 0.72], [x + m, l.top - 0.02, 0.1], [x + m, l.top - 0.02, 0]].reverse(), l.tr, { n: [1, 0, 0] }); k.poly([[x - m, l.top + hc * 0.66, 0], [x - m, l.top + hc * 0.66, z], [x - m, l.top + hc * 0.4, z * 0.72], [x - m, l.top - 0.02, 0.1], [x - m, l.top - 0.02, 0]], l.tr, { n: [-1, 0, 0] }); k.quad([x - m, l.top + hc * 0.4, z * 0.72], [x + m, l.top + hc * 0.4, z * 0.72], [x + m, l.top + hc * 0.66, z], [x - m, l.top + hc * 0.66, z], l.tr, P0); k.quad([x - m, l.top - 0.02, 0.1], [x + m, l.top - 0.02, 0.1], [x + m, l.top + hc * 0.4, z * 0.72], [x - m, l.top + hc * 0.4, z * 0.72], l.tr, P0); }); }
    if (o.ped) { k.pediment(len / 2, H - 0.05, d * 0.8, Math.min(3.4, len * 0.45), 0.9, 0.12, l.tr); if (o.year) V.text(k, String(o.year), len / 2, H + 0.08, 0.32, d * 0.8 + 0.06, 'tcream', { w: 1 }); }
    // ---- the door
    x = l.e + (l.di + 0.5) * l.bw; if (o.real) V.run(k, 0, len, l.g - 0.05, [[0, 0], [0.18, 0.06], [0.18, 0.18], [0, 0.22]], s); else if (o.shops) V.shops(k, o, l, true); else if (o.side) x = 0; else if (!o.shop) {
      var y = bh || 0.12, dh = 2.55, w = dw; k.quad([x - w / 2, y, 0.05], [x + w / 2, y, 0.05], [x + w / 2, y + 2.1, 0.05], [x - w / 2, y + 2.1, 0.05], o.dc || 'vDoor'); k.quad([x - w / 2, y + 2.16, 0.05], [x + w / 2, y + 2.16, 0.05], [x + w / 2, y + dh, 0.05], [x - w / 2, y + dh, 0.05], 'vPane', { u: 0 });
      if (o.port) { [-1, 1].forEach(function (q) { k.column(x + q * (w / 2 + 0.24), 0.75, 0.16, y - 0.02, y + dh + 0.05, o.ps || 'vWhite', { order: o.port, n: 10 }); V.slab(k, x + q * (w / 2 + 0.24) - 0.16, x + q * (w / 2 + 0.24) + 0.16, y, y + dh + 0.05, 0.08, o.ps || 'vWhite'); }); V.slab(k, x - w / 2 - 0.48, x + w / 2 + 0.48, y + dh + 0.05, y + dh + 0.6, 0.95, o.ps || 'vWhite', { under: true }); V.run(k, x - w / 2 - 0.48, x + w / 2 + 0.48, y + dh + 0.55, [[0.95, 0], [1.1, 0.12], [1.1, 0.24], [0, 0.24]], o.ps || 'vWhite'); }
      else if (t === 'fed') { [-1, 1].forEach(function (q) { V.slab(k, x + q * (w / 2 + 0.12) - 0.09, x + q * (w / 2 + 0.12) + 0.09, y, y + 2.12, 0.12, 'vWhite'); }); V.slab(k, x - w / 2 - 0.22, x + w / 2 + 0.22, y + 2.1, y + 2.2, 0.14, 'vWhite', { under: true }); V.ring(k, x, y + 2.2, w, 0.16, 0.1, s, { n: 8, rise: w * 0.42, key: true }); }
      else if (t === 'greek') { [-1, 1].forEach(function (q) { V.slab(k, x + q * (w / 2 + 0.17) - 0.15, x + q * (w / 2 + 0.17) + 0.15, y, y + dh, 0.17, s); }); V.slab(k, x - w / 2 - 0.36, x + w / 2 + 0.36, y + dh, y + dh + 0.4, 0.2, s, { under: true }); V.slab(k, x - w / 2 - 0.44, x + w / 2 + 0.44, y + dh + 0.4, y + dh + 0.52, 0.34, s, { under: true }); }
      else if (t === 'ital') { [-1, 1].forEach(function (q) { var X = x + q * (w / 2 + 0.19); V.slab(k, X - 0.15, X + 0.15, y, y + dh, 0.14, s); V.slab(k, X - 0.12, X + 0.12, y + dh - 0.45, y + dh + 0.05, 0.42, s, { under: true, top: false }); }); V.slab(k, x - w / 2 - 0.4, x + w / 2 + 0.4, y + dh + 0.05, y + dh + 0.3, 0.52, s, { under: true }); V.run(k, x - w / 2 - 0.4, x + w / 2 + 0.4, y + dh + 0.28, [[0.52, 0], [0.64, 0.1], [0.64, 0.2], [0, 0.34]], s); }
      else if (t === 'neo') { [-1, 1].forEach(function (q) { var X = x + q * (w / 2 + 0.2); V.slab(k, X - 0.17, X + 0.17, y, y + dh, 0.2, s); V.slab(k, X - 0.19, X + 0.19, y + dh - 0.4, y + dh + 0.02, 0.34, s, { under: true }); }); V.slab(k, x - w / 2 - 0.42, x + w / 2 + 0.42, y + dh, y + dh + 0.36, 0.4, s, { under: true }); k.pediment(x, y + dh + 0.36, 0.36, w + 0.7, 0.42, 0.1, s); }
      else { [-1, 1].forEach(function (q) { V.half(k, x + q * (w / 2 + 0.22), 0.14, y, y + dh, s, { cor: true, z: 0.1, n: 5 }); }); V.slab(k, x - w / 2 - 0.45, x + w / 2 + 0.45, y + dh, y + dh + 0.45, 0.4, s, { under: true }); V.run(k, x - w / 2 - 0.45, x + w / 2 + 0.45, y + dh + 0.42, [[0.4, 0], [0.55, 0.1], [0.55, 0.2], [0, 0.2]], s); }
      if (bh) { var st = V.stoopFit(o, x, len, bh); V.stoopAt(k, x, 1.75, bh, st, o.stoop || (t === 'fed' ? 'tstone' : 'vBrown')); var f0 = x - 0.95, f1 = x + 0.95; if (st.turn) { f0 = st.turn < 0 ? 0 : x - 0.8; f1 = st.turn > 0 ? len : x + 0.8; } var zf = Math.min(1.7, 0.55 + bh * 0.9); if (f0 > 1) V.fence(k, 0.05, zf, f0, zf, 0.15, 0.95, { gap: 0.26 }); if (len - f1 > 1) V.fence(k, f1, zf, len - 0.05, zf, 0.15, 0.95, { gap: 0.26 }); }
      else V.slab(k, x - 0.8, x + 0.8, 0, 0.14, 0.45, 'tstone');
    } else { var hw = o.shop.half ? len * o.shop.half : len; V.shop(k, 0, hw, l.g, o.shop, true); if (hw < len) { if (o.shop.two) V.shop(k, hw, len, l.g, o.shop.two, true); else { x = (hw + len) / 2; [-1, 1].forEach(function (q) { V.slab(k, x + q * 0.72 - 0.12, x + q * 0.72 + 0.12, 0, 2.8, 0.18, s); }); V.slab(k, x - 0.95, x + 0.95, 2.8, 3.15, 0.3, s, { under: true }); } } V.run(k, 0, len, l.g - 0.05, [[0, 0], [0.18, 0.06], [0.18, 0.18], [0, 0.22]], s); }
    if (o.esc) { var ew = Math.min(o.escw || 3.9, len * 0.62), ex = len / 2 + (o.escx || 0), lx = ew * (0.42 / 3.9 - 0.5), sx = l.e + (l.di + 0.5) * l.bw;   // (its drop ladder comes down beside the stoop, not on it)
      if (bh && !o.shop && l.di >= 0 && Math.abs(ex + lx - sx) < 1.35) { var er = sx + 1.35 - lx, el = sx - 1.35 - lx; if (er + ew / 2 < len - 0.05) ex = er; else if (el - ew / 2 > 0.05) ex = el; else { ew = Math.max(2.6, Math.min(ew, len - 0.1 - sx - 1.0)); ex = len - 0.05 - ew / 2; } }
      V.escape(k, ex, ew, l.F.filter(function (f) { return f[0] > 2; }).map(function (f) { return f[0] + 0.45; }), { s: o.es || 'vIron', bars: 0.45, cor: l.top }); }
    if (o.vine) V.ivy(k, o.vine[0] * len, o.vine[1] * len, o.vine[2] || 0, o.vine[3] * H, o.seed || 1);
    if (o.flag) V.flag(k, len * 0.5, l.g + 0.5, 0.1, 1.4, 0.9, o.flag);
    return len;
  };
  // ivy: small pointed leaves turned every way in three greens, thinner toward the edges and the top
  V.ivy = function (k, x0, x1, y0, y1, seed) {
    var r = function (i) { var q = Math.sin(i * 91.7 + seed * 13.1) * 43758.5; return q - Math.floor(q); }, w = x1 - x0, h = y1 - y0, n = Math.round(w * h * 24), i; function at(i) { var a = r(i), b = r(i + 5000); return [x0 + w * (0.5 + (a - 0.5) * (1.1 - b * 0.5)), y0 + h * b * (0.75 + 0.25 * r(i + 700))]; }
    for (i = 0; i < n; i++) { var p = at(i), l = 0.07 + r(i + 1900) * 0.07, a = -1.57 + (r(i + 2300) - 0.5) * 2.4, ux = Math.cos(a), uy = Math.sin(a), z = 0.06 + r(i + 3100) * 0.09, f = r(i + 3700); k.poly([[p[0] - ux * l * 0.6, p[1] - uy * l * 0.6, z - 0.02], [p[0] + uy * l * 0.75, p[1] - ux * l * 0.75, z], [p[0] + ux * l, p[1] + uy * l, z + 0.05], [p[0] - uy * l * 0.75, p[1] + ux * l * 0.75, z]], f < 0.45 ? 'vIvy' : f < 0.8 ? 'vIvy1' : 'vIvy2', { n: L.norm([r(i + 4100) - 0.5, 0.4, 1]) }); }
  };
  // what makes the Bowery the Bowery: a window hung full of lit lamps (lamps: true), or steel shelves, pots and stools on the pavement (pots: true)
  V.wares = function (k, x0, x1, g, o, near) {
    var len = x1 - x0, i, x, z, h = Math.round(len * 100) + (o.name || '').length * 7;
    if (o.lamps && near) { var n = Math.min(16, Math.floor((len - 0.6) / 0.42)); for (i = 0; i < n; i++) { x = x0 + 0.4 + (i + 0.5) * (len - 0.8) / n; var q = (h * (i + 3) * 7) % 11, y = g - 1.35 - q * 0.075, r = 0.1 + (q % 4) * 0.035; if (Math.abs(x - (x0 + x1) / 2) < 0.8 && y < 2.5) y = 2.55; k.tube([[x, g - 0.95, 0.2], [x, y + r, 0.2]], 0.008, 3, 'vIron');
      if (q % 3 === 0) k.lathe(x, 0.2, [[r * 1.7, y - 0.02], [r * 1.5, y + 0.05], [r * 0.5, y + r * 1.6], [0, y + r * 1.7]], 7, 'neonWarm'); else if (q % 3 === 1) k.lathe(x, 0.2, [[0, y - r], [r * 0.8, y - r * 0.6], [r, y], [r * 0.7, y + r * 0.7], [0, y + r]], 7, 'neonWhite'); else [-1, 0, 1].forEach(function (e) { k.lathe(x + e * r * 1.1, 0.2, [[0, y - 0.05], [0.045, y], [0.02, y + 0.13], [0, y + 0.15]], 5, 'neonWarm'); }); } }
    var c; if (o.pots) for (i = 0; i < (len > 6 ? 2 : 1); i++) { x = i ? x1 - 1.05 : x0 + 1.05; z = 0.62; if (!near) { V.solid(k, x - 0.75, x + 0.75, 0.35, 0.95, 0, 1.6); continue; } if ((h + i) % 3 === 1) { [-0.72, 0.72].forEach(function (e) { [0.38, 0.9].forEach(function (d) { k.tube([[x + e, 0.15, d], [x + e, 1.75, d]], 0.018, 4, 'vSteel'); }); }); [0.4, 0.95, 1.5].forEach(function (y, j) { V.slab(k, x - 0.74, x + 0.74, y, y + 0.03, 0.92, 'vSteel', { z0: 0.36, under: true }); for (var m = 0; m < 4; m++) { var R = 0.1 + ((m * 5 + j * 3 + h) % 4) * 0.02, H = 0.12 + ((m * 3 + j) % 3) * 0.09; k.lathe(x - 0.54 + m * 0.36, z, [[R, y + 0.03], [R, y + 0.03 + H], [R * 0.9, y + 0.03 + H], [0, y + 0.02 + H]], 8, 'vSteel'); } }); }
      else if ((h + i) % 3) {   // a steel sink with two bowls on four legs, and a stack of chairs beside it
        [-0.7, 0.15].forEach(function (e) { [0.38, 0.88].forEach(function (d) { k.tube([[x + e, 0.15, d], [x + e, 0.85, d]], 0.022, 4, 'vSteel'); }); }); V.slab(k, x - 0.75, x + 0.2, 0.62, 0.92, 0.93, 'vSteel', { z0: 0.34, under: true }); V.slab(k, x - 0.75, x + 0.2, 0.92, 1.18, 0.38, 'vSteel', { z0: 0.34 }); [-0.51, -0.04].forEach(function (e) { k.quad([x + e - 0.18, 0.925, 0.86], [x + e + 0.18, 0.925, 0.86], [x + e + 0.18, 0.925, 0.44], [x + e - 0.18, 0.925, 0.44], 'awBlack', P0); });
        for (c = 0; c < 6; c++) V.slab(k, x + 0.32, x + 0.74, 0.58 + c * 0.09, 0.63 + c * 0.09, 0.86, c % 2 ? 'awRed' : 'vWood', { z0: 0.44, under: true }); [0.34, 0.72].forEach(function (e) { k.tube([[x + e, 0.15, 0.84], [x + e, 0.58, 0.82]], 0.018, 4, 'vWood'); k.tube([[x + e, 0.15, 0.44], [x + e, 1.55, 0.4]], 0.018, 4, 'vWood'); }); V.slab(k, x + 0.33, x + 0.73, 1.25, 1.52, 0.44, 'vWood', { z0: 0.38, under: true });
      } else for (c = 0; c < 4; c++) { var X = x - 0.6 + c * 0.4; k.lathe(X, z, [[0.17, 0.15], [0.17, 0.18], [0.025, 0.2], [0.025, 0.82], [0.17, 0.84], [0.18, 0.92], [0, 0.94]], 8, c % 2 ? 'awRed' : 'awBlack'); } }
  };
  // several shops side by side under one house (o.shops: [from, to, shop] in metres), plain wall and a house door between them; a cafe (cafe: true) has its tables out
  V.shops = function (k, o, l, near) {
    var x = 0, P = l.c + 'P', gap = function (a, b) { if (b - a < 0.05) return; if (!near) k.wall(b, 0, a, 0, 0, l.g, P, { plain: true }); };
    o.shops.forEach(function (q) { gap(x, q[0]); V.shop(k, q[0], q[1], l.g, q[2], near); if (q[2].cafe) V.tables(k, q[0] + 0.5, q[1] - 0.5, near); if (q[2].lamps || q[2].pots) V.wares(k, q[0], q[1], l.g, q[2], near); x = q[1]; }); gap(x, l.len); if (!near) return;
    o.shops.forEach(function (q, i) { var n = o.shops[i + 1]; if (n && n[0] - q[1] > 1.2) { var m = (n[0] + q[1]) / 2; k.quad([m - 0.5, 0.15, 0.05], [m + 0.5, 0.15, 0.05], [m + 0.5, 2.7, 0.05], [m - 0.5, 2.7, 0.05], 'vDoor'); V.slab(k, m - 0.75, m + 0.75, 2.75, 3.05, 0.25, l.st, { under: true }); } });
    V.run(k, 0, l.len, l.g - 0.05, [[0, 0], [0.18, 0.06], [0.18, 0.18], [0, 0.22]], l.st);
  };
  // small round tables with two chairs each along a front, behind a low rail
  V.tables = function (k, x0, x1, near) {
    var n = Math.max(1, Math.floor((x1 - x0) / 1.9)), i; for (i = 0; i < n; i++) { var x = x0 + (i + 0.5) * (x1 - x0) / n, z = 1.75; if (!near) { V.solid(k, x - 0.35, x + 0.35, z - 0.35, z + 0.35, 0, 0.9); continue; }
      k.lathe(x, z, [[0.24, 0.16], [0.03, 0.2], [0.03, 0.86], [0.36, 0.87], [0.36, 0.91], [0, 0.91]], 9, 'vIron'); [-1, 1].forEach(function (q) { var c = x + q * 0.62; V.slab(k, c - 0.19, c + 0.19, 0.58, 0.62, z + 0.19, 'vWood', { z0: z - 0.19, under: true }); V.slab(k, c + q * 0.17 - 0.02, c + q * 0.17 + 0.02, 0.62, 1.05, z + 0.19, 'vWood', { z0: z - 0.19, under: true }); [-0.16, 0.16].forEach(function (d) { k.tube([[c - 0.16, 0.15, z + d], [c - 0.16, 0.6, z + d]], 0.015, 4, 'vIron'); k.tube([[c + 0.16, 0.15, z + d], [c + 0.16, 0.6, z + d]], 0.015, 4, 'vIron'); }); }); }
  };
  // The stoop where the sidewalk is narrow (o.walk: metres from the front to the curb, V.WALK, tools/landmarks/villages/stoops.py): 1.2 m stay free to walk. A steeper flight if that is enough; else a landing at
  // the door and the steps down along the wall, to the side with more room (turn: -1 left, 1 right), as many of the oldest houses here have it
  V.stoopFit = function (o, x, len, h) {
    var n = Math.max(1, Math.round(h / 0.18)), m = (o.walk || 99) - 1.2, q, room; if (0.55 + n * 0.27 <= m) return { run: 0.27, land: 0.55 }; if (0.4 + n * 0.215 <= m) return { run: Math.min(0.27, (m - 0.4) / n), land: 0.4 };
    q = o.esc || len - x >= x ? 1 : -1; room = (q > 0 ? len - x : x) - 0.7; if (room < n * 0.2 && !o.esc) { q = -q; room = (q > 0 ? len - x : x) - 0.7; } if (room < n * 0.2) return { run: 0.2, land: 0.25 };
    return { turn: q, run: Math.min(0.27, room / n), land: 0, deep: Math.max(0.8, Math.min(1.1, m)) };
  };
  V.stoopAt = function (k, x, w, h, f, s) {   // s: what it is made of; none: only what is solid of it
    if (!f.turn) { if (s) V.stoop(k, x, w, h, { s: s, run: f.run, land: f.land }); else V.stoopSolid(k, x, w, h, f); return; }
    var m = k.m.slice(), q = f.turn, d = f.deep, X = x + q * 0.7; if (s) { V.slab(k, x - 0.7, x + 0.7, 0.1, h, d, s, { top: true }); var R = [[x - q * 0.68, 0.03], [x - q * 0.68, d - 0.04], [X, d - 0.04]]; k.tube(R.map(function (p) { return [p[0], h + 0.92, p[1]]; }), 0.03, 4, 'vIron');
      for (var i = 0; i < 2; i++) for (var j = 0, a = R[i], b = R[i + 1], c = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.2); j <= c; j++) { var u = a[0] + (b[0] - a[0]) * j / c, v = a[1] + (b[1] - a[1]) * j / c; k.tube([[u, h, v], [u, h + 0.92, v]], 0.012, 3, 'vIron'); } } else V.solid(k, x - 0.7, x + 0.7, 0, d, 0, h);
    k.at(m[0] + X * m[2] + d / 2 * m[3], m[1] - X * m[3] + d / 2 * m[2], Math.atan2(q * m[2], -q * m[3]), m[4]); if (s) V.stoop(k, 0, d - 0.06, h, { s: s, run: f.run, land: 0 }); else V.stoopSolid(k, 0, d, h, f); k.m = m;
  };
  V.houseSolid = function (k, o) { var l = lay(o); V.front(k, o.a, o.b); var x = l.e + (l.di + 0.5) * l.bw; if (o.bh && !o.shop && !o.side) V.stoopAt(k, x, 1.95, o.bh, V.stoopFit(o, x, Math.hypot(o.b[0] - o.a[0], o.b[1] - o.a[1]), o.bh), null); };
  // whole buildings: an outline and one house front or several
  V.houses = function (id, P, H, fronts, o) {
    o = o || {}; fronts = [].concat(fronts); var c = [0, 0], W = L.wound(P), i; for (i = 0; i < W.length; i += 2) { c[0] += W[i] * 2 / W.length; c[1] += W[i + 1] * 2 / W.length; } fronts.forEach(function (f, i) { f.H = f.H || H; f.seed = f.seed == null ? i : f.seed; });
    var skip = fronts.map(function (f) { var m = [(f.a[0] + f.b[0]) / 2, (f.a[1] + f.b[1]) / 2], b = -1, n = W.length / 2; for (var i = 0; i < n; i++) { var j = (i + 1) % n, dx = W[j * 2] - W[i * 2], dz = W[j * 2 + 1] - W[i * 2 + 1], q = Math.hypot(dx, dz), t = ((m[0] - W[i * 2]) * dx + (m[1] - W[i * 2 + 1]) * dz) / q / q; if (t > 0 && t < 1 && Math.abs((m[0] - W[i * 2]) * dz - (m[1] - W[i * 2 + 1]) * dx) / q < 0.6) b = i; } return b; });
    L.add(id, { local: true, x: o.x || c[0], z: o.z || c[1], near: o.near || 90, cut: o.cut, shell: function (k) { V.body(k, P, o.bodyH || H, { fronts: skip, par: fronts[0].dorm ? 0 : 0.35, s: o.s || 'vParty', top: o.top, rear: o.rear }); fronts.forEach(function (f) { V.house(k, f, false); V.houseSolid(k, f); }); if (o.shell) { k.at(); o.shell(k); } }, detail: fronts.map(function (f) { return function (k) { V.house(k, f, true); }; }).concat(o.detail || []) });
  };

  // ------------------------------------------------------------------ the rows of the historic districts (villagerows.js), house by house
  // shops with a look of their own, by address; the others get one by chance
  V.NAMED = {}; V.EXTRA = {};   // (EXTRA: address -> function (k, its fronts), what else it has; villagesknown.js)
  V.LAMPS = ['LIGHTING', 'CHANDELIERS', 'BOWERY LAMP WORKS', 'LAMPS & SHADES', 'STARLIGHT LIGHTING CO', 'CRYSTAL & BRASS', 'BULBS SHADES REPAIRS'];
  V.KITCHENS = ['RESTAURANT SUPPLY', 'CHEFS EQUIPMENT', 'BAR STOOLS & BOOTHS', 'POTS PANS KNIVES', 'STAINLESS SINKS', 'PIZZA OVENS', 'SCALES & SLICERS', 'CHINA & GLASSWARE', 'KITCHEN EQUIPMENT CO'];
  // whole shop rows of corners people know: [from, to (of the front's length), shop]; the address alone is its front, 'address|1' its first side
  var cafe = function (c, name, aw, ink, more) { return Object.assign({ c: c, name: name, aw: aw, ink: ink, warm: true, cafe: true }, more); };
  V.CORNERS = {
    '189-195 Bleecker': [[0, 1, cafe('green', 'CAFFE LANTERNA', 'Green', 'vGold')]],
    '91-93 MacDougal': [[0, 0.34, { c: 'red', name: 'FALAFEL KING STREET', aw: 'Yellow', blade: 'FALAFEL' }], [0.37, 0.66, cafe('black', 'THE BEAT CELLAR', 'Red', 'vCream', { blade: 'MUSIC' })], [0.72, 1, cafe('wood', 'CAFFE LANTERNA', 'Green', 'vGold')]],
    '91-93 MacDougal|1': [[0, 1, cafe('wood', 'CAFFE LANTERNA', 'Green', 'vGold')]],
    '190 Bleecker': [[0, 1, cafe('red', 'BAR FIGLIO', 'Red', 'vGold')]],
    '87-89 MacDougal': [[0, 0.3, cafe('red', 'BAR FIGLIO', 'Red', 'vGold', { blade: 'CAFE' })], [0.34, 0.62, { c: 'blue', name: 'CREPES', aw: 'Navy' }], [0.68, 1, { c: 'black', name: 'CHESS & CHECKERS', ink: 'vGold' }]],
    '185 Bleecker': [[0, 0.48, { c: 'black', name: 'THE OPEN MIKE', neon: 'neonRed', blade: 'MUSIC' }], [0.54, 1, { c: 'yellow', name: 'SLICE & SONS', aw: 'Red', blade: 'PIZZA' }]],
    '186 Bleecker': [[0, 1, { c: 'green', name: 'PASTICCERIA NONNA', aw: 'White', ink: 'vGold' }]],
    '189 West 10th': [[0, 0.3, { c: 'navy', name: 'THE PAPER LANTERN', ink: 'vGold', aw: 'Navy', cafe: true }], [0.34, 0.62, { c: 'green', name: 'RARE RECORDS', ink: 'vCream' }], [0.68, 1, { c: 'cream', name: 'CHEESE & BREAD', aw: 'Stripe' }]],
    '233 West 4th': [[0, 1, { c: 'black', name: 'THE CORNER TAP', ink: 'vGold', warm: true, blade: 'BAR' }]],
    '118 West 3rd': [[0, 1, { c: 'black', name: 'THE VELVET HORN', neon: 'neonBlue', aw: 'Navy', blade: 'JAZZ' }]],
    '120 West 3rd': [[0, 1, { c: 'red', name: 'MIDNIGHT FALAFEL', aw: 'Yellow' }]], '121 West 3rd': [[0, 1, { c: 'black', name: 'BASEMENT BLUES', neon: 'neonRed', blade: 'MUSIC' }]]
  };
  V.NAMES = ['BOOKS', 'RECORDS', 'TAROT', 'BAGELS', 'THE BLUE KETTLE', 'SLICE & SONS', 'VINTAGE', 'RAMEN', 'POETS CAFE', 'TATTOO', 'CHEESE', 'HARDWARE', 'FALAFEL', 'THE OLD TAP', 'FLOWERS', 'LAUNDRY', 'CHESS SHOP', 'TRATTORIA NINA', 'ESPRESSO', 'DUMPLINGS', 'BARBER', 'CANDLES', 'SHOE REPAIR', 'THE LITTLE OVEN', 'GUITARS', 'CURIOS', 'WINE & SPIRITS', 'PASTICCERIA', 'THE PURPLE DOOR', 'PICKLES', 'NOODLE BAR', 'CUPCAKES', 'JAZZ TONIGHT', 'COMICS', 'TEA ROOM', 'THE LAST WALTZ'];
  var PC = ['black', 'green', 'red', 'navy', 'white', 'wood', 'cream', 'teal', 'blue', 'green', 'black', 'grey', 'wood'], AW = ['Red', 'Green', 'Black', 'Stripe', 'Navy', 'White', 'Wine', 'Yellow', 'Teal'], TR = { fed: ['white', 'cream', 'green'], greek: ['white', 'cream', 'brown', 'white'], ital: ['brown', 'black', 'green', 'cream', 'rust', 'brown'], neo: ['black', 'brown', 'red', 'green', 'rust'], queen: ['red'], ren: ['cream', 'green', 'grey', 'brown'], ten: ['green', 'brown', 'black', 'red', 'cream', 'grey'] };
  // Which houses of the list have shops in assets/city/shops.bin: r.real = { side of the outline: that front of the list }, once, when the first of them is asked for. Such
  // a front (o.real) has no street floor here: shopfront.js, hand(), puts one of the city's own shopfronts there, V.G metres high. A house up a high stoop stays
  // a home, save on the avenues, and the corners people know (V.CORNERS, V.NAMED) keep the shops drawn for them. Gives [{ r: the house, a, b: the ends, f: its line in the list, t: its tile, front: not a side }].
  V.G = 3.7; var real = null;
  V.realShops = function () {
    if (real || !RP.Shopfront || !RP.Shopfront.near) return real || []; real = [];
    V.ROWS.forEach(function (G) { G.forEach(function (r) {
      if (V.NAMED[r[0]] || Object.keys(V.CORNERS).some(function (k) { return k.split('|')[0] === r[0]; }) || r[9] > 0.95 && !(r[11] & 1) && !/(Sixth|Greenwich|Second|Eighth) Av|Hudson/.test(r[0])) return;
      r[12].forEach(function (v, i) { if (i && !(i % 2)) return; var e = V.side(r[3], v), q = RP.Shopfront.near(e[0], e[1]); if (!q) return; (r.real = r.real || {})[v] = q.f; real.push({ r: r, a: e[0], b: e[1], f: q.f, t: q.t, front: !i }); });
    }); });
    // the wide blocks as well (villageblocks.js; V.BLOCKS holds V.MOREBLOCKS by now, and Midtown West's), side by side; a block with a shop of its own by name keeps it
    V.BLOCKS.forEach(function (G) { G.forEach(function (r) { if (r.real || V.NAMED[r[0]] || V.CORNERS[r[0]] || /stab|gar/.test(r[6]) || r[4] < 4.7) return; r[8].forEach(function (v, i) { var e = V.side(r[3], v), q = RP.Shopfront.near(e[0], e[1]); if (!q) return; (r.real = r.real || {})[v] = q.f; real.push({ r: r, a: e[0], b: e[1], f: q.f, t: q.t, front: !i }); }); }); });
    return real;
  };
  V.rowFront = function (r) {   // one line of the list as fronts for V.house
    V.realShops(); var R = r.real;
    var h = 0, i, s = r[0], f = r[11], F = [], e = V.side(r[3], r[12][0]); for (i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 99991; var pick = function (a, q) { return a[(h / (q || 1) | 0) % a.length]; };
    var o = { a: e[0], b: e[1], H: r[4] - (f & 32 ? 2.9 : 0), c: r[5], t: r[6], n: r[7], st: r[8], bh: r[9], walk: V.WALK && V.WALK[s + '|' + Math.round(r[1])], door: r[10], seed: h, dorm: f & 2 ? 2 : 0, esc: !!(f & 4), shut: !!(f & 16), mans: f & 32 ? 2.9 : 0, tr: pick(TR[r[6]], 3), vine: f & 8 ? [h % 2 ? 0 : 0.35, h % 2 ? 0.65 : 1, 0.2, 0.85] : null, ped: /ten|ren|neo/.test(r[6]) && f & 4 && h % 3 === 0, six: /fed|greek/.test(r[6]) || h % 7 === 0 };
    if (r[5] === 'red' || r[5] === 'deep' || r[5] === 'orange') o.stone = pick(['vBrown', 'tstone', 'vBrown', 'tcream'], 7); o.depth = Math.min(12, Math.sqrt(Math.abs(L.area(r[3]))) * 1.1);
    if (V.NAMED[s]) { f |= 1; o.bh = 0; } if (f & 1) { var l = Math.hypot(e[1][0] - e[0][0], e[1][1] - e[0][1]); o.shop = V.NAMED[s] || { c: pick(PC, 5), name: pick(V.NAMES, 11), aw: h % 5 < 3 ? pick(AW, 13) : null, half: l > 6.6 ? 0.72 : 0, blade: h % 6 === 0 ? pick(['BAR', 'BOOKS', 'CAFE', 'PIZZA', 'TATTOO', 'TEA'], 17) : null, neon: h % 9 === 0 ? pick(['neonRed', 'neonPink', 'neonBlue', 'neonWarm'], 19) : null, warm: h % 7 === 0 }; }
    var CAFE = /CAFE|CAFF|ESPRESSO|TRATTORIA|OVEN|TEA ROOM|WINE BAR/, mk = function (j) { var q = function (l, n) { return l[((h >> 3) + j * 7 + n) % l.length]; }, nm = q(V.NAMES, 0), bw = /^Bowery (\w+)/.exec(s);
        if (bw && !(r[2] < 3780 && (h + j) % 2)) { var la = bw[1] === 'lamps' && (h + j) % 5; nm = q(la ? V.LAMPS : V.KITCHENS, 0); return { c: q(['yellow', 'red', 'white', 'blue', 'black', 'white', 'green'], j), name: nm, aw: (h + j) % 4 === 0 ? q(['Red', 'Yellow', 'Navy', 'Green'], j) : null, blade: (h + j) % 3 === 0 ? (la ? 'LAMPS' : 'STOOLS') : null, lamps: !!la, pots: !la }; } return { c: q(PC, j), name: nm, aw: (h + j) % 5 < 3 || CAFE.test(nm) ? q(AW, j * 2) : null, blade: (h + j) % 5 === 0 ? q(['BAR', 'BOOKS', 'CAFE', 'PIZZA', 'MUSIC', 'TEA'], j) : null, warm: (h + j) % 6 === 0, cafe: CAFE.test(nm) }; },
      row = function (l, x0, x1, j) { var n = Math.max(1, Math.round((x1 - x0) / 6.2)), w = (x1 - x0) / n, S = []; for (var i = 0; i < n; i++) S.push([x0 + i * w + (i ? 0.75 : 0.1), x0 + (i + 1) * w - (i < n - 1 ? 0.75 : 0.1), i || j ? mk(i + j) : o.shop]); return S; }, big = V.CORNERS[s];
    if (o.shop) { l = Math.hypot(e[1][0] - e[0][0], e[1][1] - e[0][1]); if (CAFE.test(o.shop.name)) o.shop.cafe = true; if (big) o.shops = big.map(function (q, i) { return [q[0] * l, q[1] * l, q[2]]; }); else if (l > 10.5 || /^Bowery /.test(s)) { if (/^Bowery /.test(s)) o.shop = mk(0); o.shops = row(l, 0, l, 0); } }
    if (R && R[r[12][0]]) { o.real = o.shop = {}; o.shops = null; o.bh = 0; o.g = V.G; }
    F.push(o); for (i = 1; i < r[12].length; i += 2) { e = V.side(r[3], r[12][i]); F.push(Object.assign({}, o, { a: e[0], b: e[1], n: r[12][i + 1], side: true, shop: o.shop, shops: null, real: null, esc: false, vine: null, dorm: 0, ped: false, mans: 0, _l: null })); if (R && R[r[12][i]]) { Object.assign(F[F.length - 1], { real: {}, shop: {}, g: V.G }); continue; } if (o.real) continue; if (o.shop) { var L2 = Math.hypot(e[1][0] - e[0][0], e[1][1] - e[0][1]), m = Math.min(L2, 19), at0 = Math.hypot(e[0][0] - o.b[0], e[0][1] - o.b[1]) < 2 || Math.hypot(e[0][0] - o.a[0], e[0][1] - o.a[1]) < 2; F[F.length - 1].shops = V.CORNERS[s + '|' + (i + 1) / 2] ? V.CORNERS[s + '|' + (i + 1) / 2].map(function (q) { return [q[0] * L2, q[1] * L2, q[2]]; }) : at0 ? row(L2, 0, m, 3) : row(L2, L2 - m, L2, 3); } } return F;
  };
  // what stands on a flat roof, in the front's frame: a chimney on the party wall, the head of the stairs, and on the tall tenements a wooden water tank on its legs. Only where the outline has room for it
  V.roofBits = function (k, r, f, q) {
    var l = V.front(k, f.a, f.b), m = k.m, H = f.H, on = function (x, z) { return V.inside(r[3], m[0] + x * m[2] + z * m[3], m[1] - x * m[3] + z * m[2]); }, fit = function (x, z, a, b) { return on(x - a, z - b) && on(x + a, z - b) && on(x + a, z + b) && on(x - a, z + b); }, h = Math.abs(Math.round(q * 10)), z = -5 - h % 4;
    if (h % 3 && fit(0.6, z, 0.3, 0.6)) k.box(0.6, z, 0.6, 1.2, H, H + 1.5, 'vParty', P0);
    if (f.st >= 4 && fit(l * 0.55, z - 1, 1, 1.5)) { k.box(l * 0.55, z - 1, 1.8, 2.8, H, H + 2.3, h % 2 ? 'vParty' : 'vBrickD', { plain: true, top: 'vTar' }); }
    if (f.st >= 6 && h % 5 < 2 && l > 6.5 && fit(l * 0.3, z - 3.5, 1.5, 1.5)) { var x = l * 0.3, y = z - 3.5; [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (e) { k.box(x + e[0], y + e[1], 0.14, 0.14, H, H + 2.6, 'vIron', P0); }); k.lathe(x, y, [[1.5, H + 2.5], [1.5, H + 5.4], [1.62, H + 5.4], [0, H + 6.5]], 10, 'vWood'); }
  };
  // old advertisements washed out on a bare party wall: address -> [side of the outline, from, to (of its length), lowest, highest metre, lines]
  V.GHOSTS = { '91 Christopher': [-1, 0.12, 0.88, 12.1, 18, ['FINE HATS', '& GLOVES']], 'Bowery kitchens 3930': [-1, 0.04, 0.42, 6, 15.5, ['COLD', 'STORAGE', 'FIREPROOF']] };
  V.ghost = function (k, r) {
    var q = V.GHOSTS[r[0]], n = r[3].length / 2, j = q[0], b = -1e9; if (j < 0) for (var i = 0; i < n; i++) { if (r[12].some(function (v, m) { return v === i && (!m || m % 2); })) continue; var e = V.side(r[3], i), z = (e[0][1] + e[1][1]) / 2; if (z > b) { b = z; j = i; } }
    var s = V.side(r[3], j), l = V.front(k, s[0], s[1]), x0 = l * q[1], x1 = l * q[2], h = (q[4] - q[3]) / q[5].length; k.quad([x0, q[3], 0.02], [x1, q[3], 0.02], [x1, q[4], 0.02], [x0, q[4], 0.02], 'vWash');
    q[5].forEach(function (t, i) { V.text(k, t, (x0 + x1) / 2, q[4] - (i + 0.82) * h, Math.min(h * 0.62, 0.9 * (x1 - x0) / V.width(t, 1)), 0.04, 'vWashInk', { w: 1.5 }); });
  };
  // the steel doors to a shop's cellar, let into the pavement
  V.cellar = function (k, f) { var l = V.front(k, f.a, f.b); if (l < 5) return; V.slab(k, 0.5, 2.0, 0.15, 0.2, 1.75, 'vIron', { z0: 0.3 }); V.slab(k, 1.235, 1.265, 0.16, 0.22, 1.75, 'vSteel', { z0: 0.3 }); [1.05, 1.45].forEach(function (x) { V.slab(k, x - 0.02, x + 0.02, 0.2, 0.25, 1.15, 'vSteel', { z0: 0.95 }); }); };
  V.rows = function (list, pre) {   // list, pre: only these, under another name (lowereast.js)
    if (!list) V.split(V.ROWS, 'rows');
    (list || V.ROWS).forEach(function (G, gi) {
      var c = G[0], all = null, fronts = function () { return all || (all = G.map(V.rowFront)); };
      L.add((pre || 'rows') + gi, { local: true, rows: G, x: c[1], z: c[2], near: 62, high: 14, cut: G.map(function (r) { return [r[1], r[2], 0.8]; }),
        shell: function (k) { G.forEach(function (r, i) { k.at(); var F = fronts()[i], sides = r[12].filter(function (v, j) { return j === 0 || j % 2; }); V.body(k, r[3], F[0].H, { fronts: sides, par: F[0].dorm || F[0].mans ? 0 : 0.35, s: r[5] === 'brown' || i % 3 || F[0].H > 16 ? 'vParty' : 'h' + r[5] + 'P' }); F.forEach(function (f) { V.house(k, f, false); V.houseSolid(k, f); }); if (!F[0].dorm && !F[0].mans && !(r.up && r.up.length)) V.roofBits(k, r, F[0], c[1] + i); if (V.GHOSTS[r[0]]) V.ghost(k, r); }); },
        detail: G.map(function (r) { return function (k) { var i = G.indexOf(r); fronts()[i].forEach(function (f) { V.house(k, f, true); }); if (r[11] & 1 && r[1] * 10 % 3 < 1.6) V.cellar(k, fronts()[i][0]); if (V.EXTRA[r[0]]) V.EXTRA[r[0]](k, fronts()[i]); }; }) });
    });
  };
})();
