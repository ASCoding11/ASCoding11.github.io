/*
 * The streets of the Lower East Side, Chinatown, Little Italy and Nolita, house by house (RP.LowerEast, `E`), on top of villagekit.js.
 * The list is lowereastdata.js, made by tools/landmarks/lowereast.py: what the National Register's nominations say of a front, else what its year, width and floors tell.
 *
 *   families   town  houses of 1790 to 1850, later flats: low, plain lintels, dormers     pre  tenements before the law of 1879: flat brick, iron hoods, a cornice on brackets
 *              old   'dumbbells' of 1879 to 1901: arches, bands, terracotta, big tin cornices with gables, suns, names     law  after 1901: wider, splayed arches with keystones,
 *              quoins, light brick, a deep cornice or the bare wall where it was     loft  factories and stores     mod  the 1920s: plain light brick, a stepped top
 *   heads      flat cap ped hood round seg point jack band none       what stands over the windows
 *   cornices   simp dent brac trip deep corb · with arch, ped or sun: a gable in the middle · step, peak: a brick parapet · gone: the scar and a coping
 *   extras     b bands · q quoins · p plaques · t terracotta panels · r bands of rough brick on the lower floors · x bricks of two colours · k corbels · w fancy fire stairs · f balconies all
 *              the way across · e fire stairs · d dormers · m mansard · c Chinese work: painted balconies, a tiled roof (which floors: E.FIX) · g glazed
 * E.FIX has what is known better than the list, by address. The street floor is one of the city's own shopfronts where there is a shop (V.realShops), else a door and barred windows.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, V = RP.Villages, E = RP.LowerEast, P0 = { plain: true };

  // ------------------------------------------------------------------ looks
  var WALLS = { red: ['brick', '#7a5145'], phil: ['brick', '#86493c'], rust: ['brick', '#884332'], deep: ['brick', '#5f423b'], orange: ['brick', '#946a55'], barn: ['brick', '#74382f'], buff: ['brickbuff', '#a5967c'], tan: ['brickbuff', '#8d7a63'], ochre: ['brickbuff', '#a08457'], brown: ['brick', '#5a4539'], greybrick: ['brickbuff', '#86847d'],
    white: ['brick', '#c2bfb5'], cream: ['brick', '#b8ab8c'], grey: ['brick', '#8b8d8a'], dark: ['brick', '#47494b'], pink: ['brick', '#b08d80'], blue: ['brick', '#6f7f8a'], green: ['brick', '#58695b'], yellow: ['brickbuff', '#b0a178'], lime: ['stone', '#b9ae98'], brownstone: ['stone', '#695045'], mint: ['brick', '#8fae9e'], iron: ['stucco', '#50647a'], slate: ['brick', '#8c95a0'], sky: ['brick', '#6fa3bd'] };
  Object.keys(WALLS).forEach(function (c) {
    var w = WALLS[c], n = 'le_' + c, pale = /buff|tan|ochre|white|cream|lime|yellow|pink|mint|slate|sky/.test(c);
    S(n + 'W', { kind: 1, bay: 1.8, fh: 3.1, w: 0.95, h: 1.72, sill: 0.72, dep: 0.16, px: 1, py: 2, fr: 0.055, tex: w[0], wall: w[1], mu: pale ? '#4b4a46' : '#cfccc2', bl: 0.6, lit: 0.95, e: 0.28, rough: 0.9 });
    S(n + 'V', { mu: pale ? '#cfccc2' : '#3c3a37' }, n + 'W'); S(n + 'A', { kind: 5, h: 1.86 }, n + 'W'); S(n + 'L', { bay: 2.9, w: 1.55, h: 1.95, sill: 0.7, px: 2, py: 2, fr: 0.045, mu: '#3b403d' }, n + 'W'); S(n + 'R', { bay: 3.2, w: 1.0, dep: 0.12, bl: 0.7 }, n + 'W'); S(n + 'P', { kind: 0 }, n + 'W');
  });
  function flat(n, c, o) { S(n, Object.assign({ kind: 0, tex: 'stucco', wall: c, rough: 0.62, grit: 0.7 }, o)); }
  flat('leTerra', '#8f5f47', { tex: 'stone' }); flat('leStone', '#a59a86', { tex: 'stone' }); flat('leLime', '#c0b6a1', { tex: 'stone' }); flat('leBrownT', '#6a5146', { tex: 'stone' }); flat('leCreamT', '#bdb196'); flat('leGrimT', '#6e6a61', { tex: 'stone' });
  var TIN = { green: '#32483d', brown: '#4a372d', cream: '#b3a78d', black: '#2a2c2c', white: '#c9c6bc', grey: '#767b79', red: '#662e26', verdi: '#6b8677', blue: '#3b5265', sky: '#86aeb3', teal: '#2f5e63', gold: '#b08f45' }; Object.keys(TIN).forEach(function (c) { flat('leTin' + c, TIN[c]); });
  var IRON = { black: '#25272a', green: '#2f5140', red: '#8a2f26', cream: '#b5aa8f', grey: '#757a7b', blue: '#37566d', sky: '#7fb0b8', brown: '#4d3229', yellow: '#b79a52' }; Object.keys(IRON).forEach(function (c) { S('leEsc' + c, { kind: 0, tex: 'stucco', wall: IRON[c], rough: 0.55, grit: 0.5, metal: 0.1 }); });
  flat('leJade', '#2b5f4d', { rough: 0.4 }); flat('leCinna', '#94301f', { rough: 0.45 }); flat('leGilt', '#c39a3c', { rough: 0.4, metal: 0.4 }); S('leTile', { kind: 2, bay: 0, fh: 0.24, h: 0.05, mw: 0, wall: '#356b53', sp: '#1b3a2d', tex: 'stucco', grit: 0.5, e: 0, rough: 0.45 }); S('leTileG', { wall: '#b98a34', sp: '#6d4d18' }, 'leTile');
  S('leBase', { kind: 1, bay: 2, fh: 3.5, w: 0.95, h: 1.6, sill: 1.1, px: 1, py: 2, fr: 0.05, dep: 0.16, tex: 'stone', wall: '#8b8172', mu: '#2f3130', bl: 0.8, lit: 0.8, e: 0.3 }); S('leBaseP', { kind: 0 }, 'leBase'); S('leBaseB', { wall: '#5f4a41' }, 'leBase'); S('leBaseBP', { kind: 0 }, 'leBaseB'); S('leScar', { kind: 0, tex: 'stucco', wall: '#8a8276', rough: 0.95, grit: 1 });
  S('leAC', { kind: 0, tex: 'stucco', wall: '#b7b6ae', rough: 0.6, grit: 0.7 });
  var TRIM = { stone: 'leStone', cream: 'leCreamT', brown: 'leBrownT', terra: 'leTerra', lime: 'leLime', red: 'leTinred', green: 'leTingreen', black: 'leTinblack', sky: 'leTinsky', teal: 'leTinteal', white: 'leTinwhite', gold: 'leTingold' };

  // ------------------------------------------------------------------ what is known better than the list: r[5..] by name
  E.FIX = {   // from the nomination's own words: which floors have the balconies (bal, from the first over the shops), what the roof line does (roof: a tiled one; tow: small towers at its ends; can: tiles over the shops)
    '263 Mulberry': { st: 4, n: 5, fx: 'ms', hd: 'cap', tr: 'brown' }, '16 Mott': { fx: 'c', bal: [1], roof: false, tow: 1 }, '22 Mott': { fx: 'ce', bal: [0], roof: false }, '41 Mott': { fx: 'c', bal: [0], pag: 1, roof: false }, '47 Mott': { fx: 'c', bal: [0], roof: false, tow: 1 },
    '68 Mott': { fx: 'c', bal: [3], open: true, nomore: 1 }, '51 Bayard': { fx: 'c', bal: [0, 1], roof: false }, '62 Bayard': { fx: 'c', bal: [0, 1, 4] }, '77 Bayard': { fx: 'c', bal: [], roof: false, can: 1 }, '10 Pell': { fx: 'c', bal: [3], roof: false }, '16 Pell': { fx: 'c', bal: [1, 2, 3], open: true, roof: false },
    '21 Pell': { fx: 'c', bal: [], roof: false, can: 1 }, '34 Pell': { fx: 'c', bal: [], roof: false, screen: 1 }, '36 Pell': { fx: 'ec', bal: [], tileup: 1, roof: false }, '26 Pell': { fx: 'ce', bal: [], roof: false, tow: 1 }, '30 Pell': { fx: 'ce', bal: [], roof: false, tow: 1 },
    '10 Doyers': { shops: [{ name: 'TEN DOLLAR BARBER', c: 'red' }, { name: 'NOODLE HOUSE', c: 'green', aw: 'Green' }, { name: 'HAIR SALON', c: 'white' }], c: 'yellow', fx: 'c', bal: [], tileup: 1, roof: false, can: 1 }, '11 Doyers': { shops: [{ name: 'GOLDEN TEA PARLOR', c: 'yellow', aw: 'Red', blade: 'TEA' }, { name: 'BARBER', c: 'blue' }], c: 'yellow', hd: 'flat', cn: 'gone', fx: '', tr: 'lime' }, '16 Doyers': { shops: [{ name: 'BARBER', c: 'white' }], c: 'yellow' }, '15 Doyers': { shops: [{ name: 'HAIRCUTS UPSTAIRS', c: 'teal' }, { name: 'DUMPLINGS', c: 'red', aw: 'Yellow' }] }, '3 Doyers': { shops: [{ name: 'BARBER SHOP', c: 'navy' }, { name: 'THE CROOKED BAR', c: 'black' }] }, '9 Doyers': { shops: [{ name: 'BEAUTY SALON', c: 'pink' }] }, '1 Doyers': { shops: [{ name: 'TRAVEL & PHONE CARDS', c: 'yellow' }, { name: 'BARBER', c: 'red' }] }, '121 Mulberry': { nm: 'ANNA ESPOSITO' }
  };
  E.low = function () { return !!RP.R && RP.R.qname === 'low'; };      // (on Low this quarter's shells go without what one hardly sees from the street: a third of a cornice, a rail, the far roof boxes)
  E.crown = function (h, d) { return E.low() ? [[0.05, 0], [0.05, h * 0.5], [d, h * 0.75], [d, h], [0, h]] : [[0.05, 0], [0.05, h * 0.42], [d * 0.8, h * 0.66], [d, h * 0.94], [d, h], [0, h]]; };   // V.crown with the few steps one sees: there are 1,769 of them
  E.OUT = { '55 Mulberry': 1, '60 Mott': 1, '232 Broome': 1, '220 South': 1 };   // (the pavilion in Columbus Park: the parks have it; the association's hall at 62 Mott stands in lowereastown.js; the dispensary at 75 Essex Street in lowereastdispensary.js, the storage house at 220 South Street in lowereaststorage.js)
  var K5 = { H: 4, sides: 12, c: 5, t: 6, n: 7, st: 8, hd: 13, cn: 14, fx: 15, tr: 16, y: 17 };

  function hash(s) { var h = 7, i; for (i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 99991; return h; }
  // The Bowery's two trades, which the city's register has nearly lost among bars and galleries: kitchen supply from Houston down to Delancey Street, lamps from there to Grand. One front each
  // (their own names; the houses between keep what the register says). They are in V.NAMED, so that V.realShops leaves them alone.
  var TRADE = { '267': ['BIG LADLE SUPPLY', 'red'], '255': ['HOTEL & BAR CHINA', 'blue'], '244': ['SECOND HAND OVENS', 'yellow', 'Yellow'], '221': ['MIXERS & SLICERS', 'white', 'Red'], '216': ['STEEL SINKS CUT TO SIZE', 'white'], '214': ['STOOLS TABLES BOOTHS', 'green', 'Green'],
    '212': ['POT RACK KITCHENS', 'yellow'], '210': ['WOK & CLEAVER SUPPLY', 'red', 'Red'], '206': ['CHEFS WHITES & KNIVES', 'black'], '209': ['PIZZA PAN DEPOT', 'blue', 'Navy'], '197': ['COUNTER & COOLER CO', 'white'], '186': ['SHEET METAL KITCHENS', 'green'],
    '169': ['HALF MOON LIGHTING', 'black', null, 1], '161': ['CHANDELIER ROW', 'white', null, 1], '157 1/2': ['BULBS & SHADES', 'yellow', null, 1], '136': ['BRASS LAMP EXCHANGE', 'green', null, 1], '135': ['CRYSTAL LIGHTING HOUSE', 'blue', null, 1], '131': ['LAST LAMP ON THE BOWERY', 'black', null, 1] };
  Object.keys(TRADE).forEach(function (n) {
    var q = TRADE[n], a = n + ' Bowery', o = { c: q[1], name: q[0], aw: q[2] || null, lamps: !!q[3], pots: !q[3] }; V.NAMED[a] = o; (E.FIX[a] = E.FIX[a] || {}).shops = [o];
  });
  // The old trades east of Allen Street. Known for that very house: pickles from the barrel at 49 Essex, candy at 108 Rivington, knishes at 137 East Houston, underwear and robes at 73 Orchard Street. The others only for the street
  // (leather and suits on Orchard, linens on Grand, hats, prayer books on Essex): the house and all the names are ours. [name, colour, awning, what stands on the sidewalk]
  var OLD = { '49 Essex': ['SOUR POWER PICKLES', 'green', 'Green', 'barrels'], '108 Rivington': ['PENNYWEIGHT CANDY', 'red', 'Red'], '137 East Houston': ['HOT KNISHES', 'cream', 'Wine'], '73 Orchard': ['ROBES & UNDERWEAR', 'white', 'Navy'],
    '155 Orchard': ['LEATHER BY THE POUND', 'black', null, 'rack'], '161 Orchard': ['LEATHER JACKETS', 'red', 'Red', 'rack'], '131 Orchard': ['HALF PRICE SUITS', 'blue', 'Navy', 'rack'], '146 Orchard': ['TAILOR UPSTAIRS & DOWN', 'green'], '99 Orchard': ['TAILOR ALTERATIONS', 'yellow', 'Yellow'], '122 Orchard': ['HATS HATS HATS', 'black'],
    '295 Grand': ['LINENS & TOWELS', 'blue', 'Navy'], '302 Grand': ['LINEN BARGAINS', 'yellow', 'Yellow'], '325 Grand': ['BIALYS HOT ALL NIGHT', 'cream'], '45 Essex': ['HOLY BOOKS & SCROLLS', 'blue'], '25 Essex': ['CAPS & HATTER', 'green', 'Green'] };
  Object.keys(OLD).forEach(function (a) { var q = OLD[a], o = { c: q[1], name: q[0], aw: q[2] || null }; if (q[3]) o[q[3]] = true; V.NAMED[a] = o; (E.FIX[a] = E.FIX[a] || {}).shops = [o]; });
  // Temple houses: old tenements whose street floor is a hall of worship. Which houses: the owners' names in the City's lots (PLUTO). The names on them are ours. [name, kind: 0 red columns under a tiled roof, 1 a shop made over; colours of a 1]
  E.TEMPLES = { '214 Centre': ['STILL WATER BUDDHIST HALL', 0], '158 Henry': ['CLEAR MOON TEMPLE', 0], '99 Madison': ['GOOD SEED BUDDHIST HALL', 1, 'yellow'], '7 East Broadway': ['OCEAN OF KINDNESS TEMPLE', 1, 'red'],
    '48 East Broadway': ['HALL OF THANKS', 0], '54 East Broadway': ['QUIET BELL TEMPLE', 1, 'red'], '56 East Broadway': ['QUIET BELL TEMPLE', 0], '83 Division': ['EAST GATE BUDDHIST HALL', 0], '20 Eldridge': ['THOUSAND LAMPS TEMPLE', 0], '9 Allen': ['JADE CLOUD TEMPLE', 1, 'yellow'],
    '61 Canal': ['ROUND MIRROR BUDDHIST TEMPLE', 1, 'red'], '59 Hester': ['HALL OF THE QUIET WAY', 1, 'yellow', 1] };
  Object.keys(E.TEMPLES).forEach(function (a) { V.NAMED[a] = {}; (E.FIX[a] = E.FIX[a] || {}).temple = E.TEMPLES[a]; });
  // two characters stroke by stroke, "Buddha" and "temple", in a square of one
  var BUDDHA = [[0.28, 0.95, 0.05, 0.55], [0.17, 0.72, 0.17, 0.03], [0.35, 0.82, 0.88, 0.82], [0.88, 0.82, 0.88, 0.6], [0.36, 0.6, 0.88, 0.6], [0.36, 0.6, 0.34, 0.38], [0.34, 0.38, 0.95, 0.38], [0.95, 0.38, 0.9, 0.12], [0.9, 0.12, 0.8, 0.16], [0.53, 0.97, 0.53, 0.35], [0.53, 0.35, 0.34, 0.02], [0.73, 0.97, 0.73, 0.02]],
    TEMPLE = [[0.2, 0.82, 0.8, 0.82], [0.5, 0.98, 0.5, 0.62], [0.05, 0.62, 0.95, 0.62], [0.08, 0.4, 0.92, 0.4], [0.67, 0.55, 0.67, 0.04], [0.67, 0.04, 0.52, 0.11], [0.28, 0.3, 0.4, 0.16]];
  function glyph(k, G, x, y, h, z, s) { G.forEach(function (q) { V.stroke(k, x + (q[0] - 0.5) * h, y + q[1] * h, x + (q[2] - 0.5) * h, y + q[3] * h, h * 0.085, z, s); }); }
  E.temple = function (k, l, g, q, near) {
    var m = l / 2, w = Math.min(l - 0.5, 7.6), a = m - w / 2, b = m + w / 2, i, x, wall = q[2] === 'yellow' ? 'awYellow' : 'leCinna', ink = q[2] === 'yellow' ? 'leCinna' : 'leGilt', big = !q[1], y1 = g - (big ? 1.15 : 1.05), d = 0.8;
    if (!near) {
      k.wall(l, 0, 0, 0, 0, g, 'leBase', { plain: true }); V.slab(k, a, b, y1, g - 0.12, 0.14, wall, { under: true }); if (big) E.tiles(k, a, b, g - 0.05, 1.05, 0.7, { up: 0.3 }); k.quad([a, 0.15, 0.03], [b, 0.15, 0.03], [b, y1, 0.03], [a, y1, 0.03], big ? 'leCinna' : 'awBlack', P0);
      return; }
    // the board over the door: gold with the two characters, the name in our letters under it or beside
    var hh = big ? 0.56 : 0.62, bw = q[3] ? 0 : hh * 2 + 0.5; if (bw) { V.slab(k, m - bw / 2 - 0.06, m + bw / 2 + 0.06, g - 0.92, g - 0.14, 0.2, big ? 'awBlack' : wall, { under: true }); glyph(k, TEMPLE, m + hh * 0.56, g - 0.86, hh, 0.215, ink); glyph(k, BUDDHA, m - hh * 0.56, g - 0.86, hh, 0.215, ink); }
    if (big || q[3]) { var h = Math.min(q[3] ? 0.34 : 0.2, (q[3] ? 0.7 : 0.62) * w / V.width(q[0], 1)); V.text(k, q[0], m, q[3] ? g - 0.72 : y1 + 0.02, h * (big ? 0.95 : 1), 0.155, ink); }
    else { var cut = q[0].lastIndexOf(' ', q[0].length / 2 + 4), t = [q[0].slice(0, cut), q[0].slice(cut + 1)], u = (w - bw) / 2; t.forEach(function (s, j) { V.text(k, s, j ? b - u / 2 : a + u / 2, g - 0.7, Math.min(0.24, 0.84 * u / V.width(s, 1)), 0.155, ink); }); }
    // double doors, red with rows of gilt studs
    [-1, 1].forEach(function (e) { V.slab(k, m + (e < 0 ? -d : 0.02), m + (e < 0 ? -0.02 : d), 0.16, 2.45, 0.09, 'leCinna'); for (var r = 0; r < 4; r++) for (var c = 0; c < 3; c++) k.box(m + e * (0.17 + c * 0.23), 0.1, 0.07, 0.05, 0.5 + r * 0.5, 0.57 + r * 0.5, 'leGilt'); V.disc(k, m + e * 0.12, 1.2, 0.07, 0.13, 'leGilt', 8); });
    V.slab(k, m - d - 0.1, m + d + 0.1, 2.45, y1, 0.12, 'leJade'); V.slab(k, m - d - 0.35, m + d + 0.35, 0, 0.16, 0.55, 'leStone');
    if (big) {   // four round red columns on stone drums, lattice windows between them
      [a + 0.2, m - d - 0.32, m + d + 0.32, b - 0.2].forEach(function (X) { k.lathe(X, 0.24, [[0.24, 0], [0.24, 0.24], [0.17, 0.3]], 10, 'leStone'); k.lathe(X, 0.24, [[0.155, 0.28], [0.145, y1]], 10, 'awRed'); k.lathe(X, 0.24, [[0.175, y1 - 0.3], [0.175, y1 - 0.18]], 10, 'leGilt'); });
      [[a + 0.42, m - d - 0.52], [m + d + 0.52, b - 0.42]].forEach(function (s) { var W = s[1] - s[0], n = Math.max(2, Math.round(W / 0.22)); if (W < 0.4) return; V.slab(k, s[0], s[1], 0, 0.8, 0.12, 'leStone'); k.quad([s[0], 0.8, 0.045], [s[1], 0.8, 0.045], [s[1], y1, 0.045], [s[0], y1, 0.045], 'neonWarm', P0); for (i = 0; i <= n; i++) V.stroke(k, s[0] + i * W / n, 0.8, s[0] + i * W / n, y1, 0.045, 0.07, 'leJade'); for (i = 0; i < 7; i++) V.stroke(k, s[0], 0.9 + i * (y1 - 1) / 6, s[1], 0.9 + i * (y1 - 1) / 6, 0.045, 0.075, 'leJade'); });
    } else [[a, m - d - 0.1], [m + d + 0.1, b]].forEach(function (s, j) {   // the shop's window: a gold figure seated on a lotus before a red cloth, oranges and candles
      var W = s[1] - s[0], c = (s[0] + s[1]) / 2, z = 0.06; V.slab(k, s[0], s[1], 0, 0.7, 0.13, wall); k.quad([s[0], 0.7, 0.045], [s[1], 0.7, 0.045], [s[1], y1, 0.045], [s[0], y1, 0.045], 'awRed', P0); [s[0], s[1] - 0.07].forEach(function (X) { V.slab(k, X, X + 0.07, 0.7, y1, 0.12, wall); }); if (W < 0.7) return;
      if (!q[3]) { V.disc(k, c, 1.78, 0.33, z, 'awYellow', 18); k.poly([[c - 0.34, 1, z + 0.01], [c + 0.34, 1, z + 0.01], [c + 0.3, 1.14, z + 0.01], [c + 0.17, 1.24, z + 0.01], [c + 0.19, 1.5, z + 0.01], [c + 0.08, 1.62, z + 0.01], [c - 0.08, 1.62, z + 0.01], [c - 0.19, 1.5, z + 0.01], [c - 0.17, 1.24, z + 0.01], [c - 0.3, 1.14, z + 0.01]], 'leGilt', { n: [0, 0, 1] }); V.disc(k, c, 1.74, 0.115, z + 0.015, 'leGilt', 12); V.disc(k, c, 1.87, 0.045, z + 0.015, 'leGilt', 8); }
      k.quad([s[0] + 0.1, 0.78, z], [s[1] - 0.1, 0.78, z], [s[1] - 0.1, 0.98, z], [s[0] + 0.1, 0.98, z], 'awYellow', P0); [-1, 1].forEach(function (e) { if (W < 1.2) return; for (var o = 0; o < 3; o++) V.disc(k, c + e * W * 0.33 + (o - 1) * 0.1 * (o < 2 ? 1 : 0) + (o === 2 ? 0 : 0), o === 2 ? 1.13 : 1.04, 0.055, z + 0.01, 'awOrange', 8); k.quad([c + e * W * 0.22 - 0.02, 0.98, z], [c + e * W * 0.22 + 0.02, 0.98, z], [c + e * W * 0.22 + 0.02, 1.2, z], [c + e * W * 0.22 - 0.02, 1.2, z], 'neonWarm', P0); });
    });
    [a + 0.3, b - 0.3].forEach(function (X) { k.lathe(X, 0.62, [[0.06, 2.42], [0.2, 2.5], [0.23, 2.62], [0.2, 2.74], [0.06, 2.82]], 10, 'awRed'); k.box(X, 0.62, 0.1, 0.1, 2.38, 2.43, 'leGilt'); k.box(X, 0.62, 0.1, 0.1, 2.82, 2.87, 'leGilt'); V.stroke(k, X, 2.18, X, 2.38, 0.03, 0.62, 'leGilt'); k.tube([[X, 2.86, 0.62], [X, y1 + 0.02, 0.1]], 0.012, 4, 'vIron'); });
  };
  function pick(a, h) { return a[h % a.length]; }
  function facts(r) {
    if (r._f) return r._f; var X = r[19] || {}, F = E.FIX[r[0]], k; if (F) for (k in F) if (K5[k] != null) r[K5[k]] = F[k]; else X[k] = F[k];
    var h = hash(r[0] + Math.round(r[1])), t = r[6], cn = r[14], fx = r[15], H = r[4], real = r.real || {}, R = V.realShops() && r.real || {}, st = r[8];
    if (!X.shops && !X.temple && !R[r[12][0]] && E.fill) X.shops = E.fill(r);
    var hc = { gone: 0.55, simp: 0.7, dent: 0.75, brac: 1.05, trip: 1.5, deep: 1.25, corb: 0.95, step: 0.5, peak: 0.5, arch: 1.15, ped: 1.15, sun: 1.3 }[cn] || 0.8; if (H < 9.5) hc = Math.min(hc, 0.8);
    var tin = X.tin || pick(t === 'law' ? ['green', 'cream', 'verdi', 'grey', 'brown', 'white'] : ['brown', 'green', 'black', 'cream', 'red', 'grey', 'green', 'white', 'brown', 'blue'], h >> 2), c = 'le_' + r[5];
    var o = { X: X, h: h, t: t, c: c, P: c + 'P', H: H, hc: hc, top: H - hc, cn: cn, hd: r[13], fx: fx, has: function (q) { return fx.indexOf(q) >= 0; }, tr: TRIM[r[16]] || (/white|cream|grey|pink|blue|green|yellow|barn|dark|mint|iron|slate|sky/.test(r[5]) ? c + 'P' : 'leStone'), tin: 'leTin' + tin, st: st, y: r[17],
      es: 'leEsc' + (X.es || pick(['black', 'black', 'green', 'black', 'red', 'black', 'cream', 'black', 'grey', 'black'], h >> 5)), F: [] };
    if (!X.tin && (/corb|step|peak|gone/.test(cn) || t === 'mod')) o.tin = c + 'P';
    r[12].forEach(function (v, i) { if (i && !(i % 2)) return; var e = V.side(r[3], v), len = Math.hypot(e[1][0] - e[0][0], e[1][1] - e[0][1]), n = i ? r[12][i + 1] : r[7], shop = !!R[v]; if (len < 1) return; o.F.push({ a: e[0], b: e[1], len: len, n: n, main: !i, shop: shop, g: shop || o.F.length && o.F[0].shop ? V.G : Math.min(3.9, Math.max(3.1, H / st * 1.05)), e: Math.min(0.45, len * 0.05) }); });
    var g = o.F[0].g; o.g = g; o.fl = Math.max(0, st - 1); if (o.fl) o.f = (o.top - g) / o.fl; o.F.forEach(function (f) { f.g = g; f.bw = (f.len - 2 * f.e) / f.n; });
    // where the fire stairs hang: over two windows in the middle, or at one side on three; two of them on a wide front
    if (o.has('e') && o.fl > 1) { var M = o.F[0], q = M.len, w = Math.min(3.9, M.bw * 2 - 0.12), at; if (w < 2.7) w = Math.min(3.1, q * 0.8); if (o.has('f')) { w = 3.9; at = [q / 2]; } else if (M.n >= 7 && q > 11) at = [M.e + M.bw * Math.round(M.n * 0.25), q - M.e - M.bw * Math.round(M.n * 0.25)]; else if (M.n % 2 === 0) at = [q / 2]; else if (M.n === 5) at = [q / 2 + (h % 2 ? 0.5 : -0.5) * M.bw]; else at = [M.e + M.bw * (h % 2 ? 1 : M.n - 1)]; o.esc = { w: w, at: at.map(function (x) { return Math.max(w / 2 + 0.05, Math.min(q - w / 2 - 0.05, x)); }) }; }
    return (r._f = o);
  }
  E.facts = facts;
  // the windows' places on a floor: fn(middle, width, sill, head, number)
  function holes(o, f, i, fn) { var arch = kindOf(o, i) === 'A', loft = o.t === 'loft', q = o.f / 3.1, y = o.g + i * o.f + (loft ? 0.7 : 0.72) * q, h = (loft ? 1.95 : arch ? 1.86 : 1.72) * q, w = (loft ? 1.55 / 2.9 : 0.95 / 1.8) * f.bw, j; for (j = 0; j < f.n; j++) fn(f.e + (j + 0.5) * f.bw, w, y, y + h, j, arch); }
  function kindOf(o, i) { if (o.t === 'loft' && o.hd !== 'hood' && o.hd !== 'round') return 'L'; if (o.hd === 'round' || o.hd === 'hood') return 'A'; if ((o.hd === 'band' || o.hd === 'seg') && o.t === 'old' && i === o.fl - 1 && o.h % 3) return 'A'; return o.h % 4 === 0 ? 'V' : 'W'; }

  // ------------------------------------------------------------------ pieces
  // the middle of a cornice: a round or pointed gable, a sun in it, a name, a year
  function gable(k, o, f, near) {
    var l = f.len, cn = o.cn, w = Math.min(cn === 'sun' ? 3 : 2.6, l * 0.4), x = l / 2, y = o.H - 0.04, z = 0.42, i, n = 8, P = [], h = cn === 'ped' ? 0.75 : w * 0.36; if (!/arch|ped|sun/.test(cn) || !f.main) return;
    if (cn === 'ped') P = [[x - w / 2, y, z], [x + w / 2, y, z], [x, y + h, z]]; else for (i = 0; i <= n; i++) { var a = Math.PI * i / n; P.push([x + Math.cos(a) * w / 2, y + Math.sin(a) * h, z]); }
    k.poly(P, o.tin, { n: [0, 0, 1] }); k.poly(P.map(function (p) { return [p[0], p[1], z - 0.5]; }).reverse(), o.tin, { n: [0, 0, -1] }); for (i = 0; i + 1 < P.length; i++) { var A = P[cn === 'ped' ? (i + 1) % 3 : i], B = P[cn === 'ped' ? (i + 2) % 3 : i + 1], m = L.norm([B[1] - A[1], A[0] - B[0], 0]); k.quad([A[0], A[1], z + 0.08], [A[0], A[1], z - 0.5], [B[0], B[1], z - 0.5], [B[0], B[1], z + 0.08], o.tin, { n: m[1] < 0 ? [-m[0], -m[1], 0] : m, plain: true }); }
    if (!near) return; var lit = /cream|white/.test(o.tin) ? 'leTingrey' : 'leTincream';
    if (cn === 'ped') { V.stroke(k, x - w / 2, y + 0.04, x, y + h - 0.02, 0.1, z + 0.05, o.tin); V.stroke(k, x + w / 2, y + 0.04, x, y + h - 0.02, 0.1, z + 0.05, o.tin); } else V.ring(k, x, y, w - 0.24, 0.13, z + 0.1, o.tin, { n: 8, inner: false, z0: z, rise: h - 0.12 });
    if (o.X.yr || o.X.nm) return; if (cn === 'sun' || o.h % 3 === 0 && cn === 'arch') for (i = 1; i < 10; i++) { a = Math.PI * i / 10; V.stroke(k, x + Math.cos(a) * w * 0.1, y + Math.sin(a) * h * 0.2, x + Math.cos(a) * w * 0.36, y + Math.sin(a) * h * 0.72, 0.07, z + 0.04, o.tin); } else if (o.h % 2) V.disc(k, x, y + h * 0.42, h * 0.24, z + 0.04, o.tin, 8); else if (o.y > 1865 && o.y < 1912) V.text(k, String(o.y), x, y + h * 0.22, 0.26, z + 0.03, lit, { w: 0.9 });
  }
  function top(k, o, f, near) {
    var l = f.len, H = o.H, y = o.top, cn = o.cn, hc = o.hc, T = o.tin, i, n, x, d;
    if (!near) {
      if (cn === 'gone') { k.wall(l, 0, 0, 0, y, H, o.h % 3 ? o.P : 'leScar'); V.slab(k, 0, l, H - 0.12, H + 0.02, 0.07, o.h % 2 ? 'leGrimT' : 'leStone', { z0: -0.3, under: true }); return; }
      if (cn === 'step' || cn === 'peak') { k.wall(l, 0, 0, 0, y, H, o.P); if (cn === 'step') { [[0.62, 0.55], [0.3, 1.05]].forEach(function (s, j) { V.slab(k, l / 2 - l * s[0] / 2, l / 2 + l * s[0] / 2, H + (j ? 0.55 : 0), H + s[1], 0.0, o.P, { z0: -0.3 }); k.quad([l / 2 + l * s[0] / 2, H + (j ? 0.55 : 0), -0.3], [l / 2 - l * s[0] / 2, H + (j ? 0.55 : 0), -0.3], [l / 2 - l * s[0] / 2, H + s[1], -0.3], [l / 2 + l * s[0] / 2, H + s[1], -0.3], o.P, P0); }); } else { k.poly([[l * 0.12, H, 0], [l * 0.88, H, 0], [l * 0.62, H + 1.1, 0], [l * 0.38, H + 1.1, 0]], o.P, { n: [0, 0, 1] }); k.poly([[l * 0.88, H, -0.02], [l * 0.12, H, -0.02], [l * 0.38, H + 1.1, -0.02], [l * 0.62, H + 1.1, -0.02]], o.P, { n: [0, 0, -1] }); } V.slab(k, 0, l, H - 0.1, H + 0.03, 0.08, o.tr, { z0: -0.3, under: true }); return; }
      d = { simp: 0.4, dent: 0.5, brac: 0.75, trip: 0.85, deep: 1.05, corb: 0.42, arch: 0.75, ped: 0.75, sun: 0.85 }[cn] || 0.6; o.d = d; k.wall(l, 0, 0, 0, y, H, T);
      V.run(k, 0, l, y, cn === 'corb' ? [[0.06, 0], [0.06, hc * 0.4], [0.2, hc * 0.5], [0.2, hc * 0.7], [d, hc * 0.8], [d, hc], [0, hc]] : E.crown(hc, d), T); gable(k, o, f, false); return;
    }
    gable(k, o, f, true); if (o.X.nm || o.X.yr) { var s = (o.X.nm || '') + (o.X.yr ? (o.X.nm ? ' ' : '') + o.X.yr : ''), sh = Math.min(0.36, l * 0.8 / V.width(s, 1)); if (f.main) V.text(k, s, l / 2, cn === 'gone' || cn === 'step' ? H - 0.95 : y + hc * 0.12, sh, 0.09, /cream|white/.test(T) ? 'leTinbrown' : 'leTincream', { w: 1.1 }); }
    if (/gone|step|peak/.test(cn)) { if (cn !== 'gone' || o.h % 3) return; n = f.n + 1; for (i = 0; i < n; i++) { x = 0.2 + i * (l - 0.4) / (n - 1); V.slab(k, x - 0.1, x + 0.1, y - 0.05, H - 0.16, 0.02, 'leScar', { top: false }); } return; }
    d = o.d || 0.6; if (cn === 'corb') { n = Math.round(l / 0.42); for (i = 0; i < n; i++) V.slab(k, (i + 0.2) * l / n, (i + 0.72) * l / n, y + 0.05, y + hc * 0.72, 0.3, T, { top: false, under: true }); return; }
    if (cn === 'simp' || cn === 'dent') { n = Math.round(l / (cn === 'dent' ? 0.32 : 0.95)); for (i = 0; i < n; i++) V.slab(k, (i + 0.25) * l / n, (i + (cn === 'dent' ? 0.7 : 0.45)) * l / n, y + hc * 0.42, y + hc * 0.64, d * 0.6, T, { top: false, under: true }); return; }
    var big = cn === 'deep' || cn === 'trip', N = big && l < 9 ? 4 : Math.max(2, Math.round(l / 1.9)), m = big ? 0.13 : 0.09, b0 = y - (big ? 0.5 : 0.1); for (i = 0; i <= N; i++) { x = Math.max(m + 0.02, Math.min(l - m - 0.02, l * i / N)); var z = d * 0.76, w = y + hc * 0.66, v = y + hc * 0.36; [1, -1].forEach(function (q) { var A = [[x + q * m, w, 0], [x + q * m, w, z], [x + q * m, v, z * 0.72], [x + q * m, b0, 0.1], [x + q * m, b0, 0]]; k.poly(q > 0 ? A.reverse() : A, T, { n: [q, 0, 0] }); }); k.quad([x - m, v, z * 0.72], [x + m, v, z * 0.72], [x + m, w, z], [x - m, w, z], T, P0); k.quad([x - m, b0, 0.1], [x + m, b0, 0.1], [x + m, v, z * 0.72], [x - m, v, z * 0.72], T, P0); }
    var B = Math.round(l / 0.42); for (i = 0; i < B; i++) V.slab(k, (i + 0.3) * l / B, (i + 0.6) * l / B, y + hc * 0.5, y + hc * 0.64, d * 0.5, T, { top: false, under: true }); if (cn === 'trip' || cn === 'sun') for (i = 0; i < N; i++) { x = l * (i + 0.5) / N; V.slab(k, x - l / N * 0.3, x + l / N * 0.3, y + hc * 0.1, y + hc * 0.36, 0.1, T); }
  }
  // what stands over a window, and its sill (flat pieces without ends or tops: nobody sees those from the street, and there are thousands)
  var SILL = { top: false, under: true, noEnds: true };
  function head(k, o, x, w, y0, y1, arch, i, main) {
    var s = o.tr, hd = o.hd, T = o.tin, q; if (hd !== 'band') V.slab(k, x - w / 2 - 0.09, x + w / 2 + 0.09, y0 - 0.13, y0, 0.1, s, SILL);
    if (arch) { V.ring(k, x, y1 - w / 2, w, hd === 'hood' ? 0.2 : 0.17, hd === 'hood' ? 0.17 : 0.07, hd === 'hood' ? T : s, { n: 6, inner: false, key: o.t === 'old' && hd !== 'hood' }); if (hd === 'hood') [-1, 1].forEach(function (e) { V.slab(k, x + e * (w / 2 + 0.1) - 0.1, x + e * (w / 2 + 0.1) + 0.1, y1 - w / 2 - 0.26, y1 - w / 2, 0.17, T, { top: false, under: true }); }); return; }
    if (hd === 'flat' || hd === 'band' && !main) V.slab(k, x - w / 2 - 0.13, x + w / 2 + 0.13, y1, y1 + 0.23, 0.06, s, SILL);
    else if (hd === 'cap') { V.slab(k, x - w / 2 - 0.12, x + w / 2 + 0.12, y1, y1 + 0.2, 0.08, T, SILL); V.slab(k, x - w / 2 - 0.19, x + w / 2 + 0.19, y1 + 0.2, y1 + 0.32, 0.22, T, { under: true, top: false }); }
    else if (hd === 'ped') { V.slab(k, x - w / 2 - 0.16, x + w / 2 + 0.16, y1, y1 + 0.16, 0.16, T, { under: true, top: false }); k.poly([[x - w / 2 - 0.2, y1 + 0.16, 0.16], [x + w / 2 + 0.2, y1 + 0.16, 0.16], [x, y1 + 0.42, 0.16]], T, { n: [0, 0, 1] }); [1, -1].forEach(function (e) { var a = [x + e * (w / 2 + 0.2), y1 + 0.16], b = [x, y1 + 0.42]; k.poly([[a[0], a[1], 0.16], [a[0], a[1], 0], [b[0], b[1], 0], [b[0], b[1], 0.16]], T, { n: L.norm([e * 0.26, w / 2 + 0.2, 0]) }); }); }
    else if (hd === 'seg') { q = w / 2 + 0.1; k.poly([[x - q, y1 - 0.02, 0.06], [x + q, y1 - 0.02, 0.06], [x + q, y1 + 0.12, 0.06], [x + q * 0.5, y1 + 0.27, 0.06], [x - q * 0.5, y1 + 0.27, 0.06], [x - q, y1 + 0.12, 0.06]], s, { n: [0, 0, 1] }); }
    else if (hd === 'jack' || hd === 'point') { q = w / 2; k.poly([[x - q, y1, 0.04], [x + q, y1, 0.04], [x + q + 0.17, y1 + 0.34, 0.04], [x - q - 0.17, y1 + 0.34, 0.04]], s, { n: [0, 0, 1] }); k.poly([[x - 0.08, y1 - 0.03, 0.1], [x + 0.08, y1 - 0.03, 0.1], [x + 0.13, y1 + 0.42, 0.1], [x - 0.13, y1 + 0.42, 0.1]], s, { n: [0, 0, 1] }); }
  }
  // Chinese work of the 1920s to 60s: a painted balcony all the way across with a lattice of red and green, on posts or hung out; and a roof of green tiles with its corners up
  E.balcony = function (k, x0, x1, y, h, o, near) {
    o = o || {}; var d = o.d || 1.15, a = o.a || 'leCinna', b = o.b || 'leJade', i, n = Math.max(2, Math.round((x1 - x0) / 1.9)), w = (x1 - x0) / n, Y = y + 1.0;
    V.slab(k, x0, x1, y - 0.18, y, d, b, { under: true }); if (!near) { V.slab(k, x0, x1, Y - 0.08, Y, d, a, { z0: d - 0.08, under: true }); V.slab(k, x0, x1, y + 0.3, y + 0.38, d, a, { z0: d - 0.05, under: true }); for (i = 0; i <= n; i++) V.slab(k, x0 + i * w - (i ? i === n ? 0.12 : 0.06 : 0), x0 + i * w + (i ? i === n ? 0 : 0.06 : 0.12), y, y + (o.open ? 1 : h), d, a, { z0: d - 0.12, top: false }); if (!o.open) V.slab(k, x0, x1, y + h - 0.35, y + h, d + 0.04, a, { z0: d - 0.14, under: true }); return; }
    for (i = 0; i < n; i++) { var X = x0 + i * w, m = X + w / 2, s = 0.045, z = d - 0.02, t = [y + 0.42, Y - 0.12], p = [X + 0.14, X + w - 0.14], u = (p[1] - p[0]) / 2; V.stroke(k, m, t[0], m, t[1], s, z, b); V.stroke(k, p[0], (t[0] + t[1]) / 2, p[1], (t[0] + t[1]) / 2, s, z, b); [-1, 1].forEach(function (e) { V.stroke(k, m + e * u * 0.55, t[0], m + e * u * 0.55, t[1], s, z, b); V.stroke(k, m + e * u * 0.3, y + 0.02, m + e * u * 0.3, y + 0.3, s, z, a); });
      if (!o.open) { [-1, 1].forEach(function (e) { k.poly([[m + e * w * 0.44, y + h - 0.35, z], [m + e * w * 0.44, y + h - 0.85, z], [m + e * w * 0.2, y + h - 0.35, z]], b, { n: [0, 0, 1] }); }); V.disc(k, m, y + h - 0.17, 0.11, d + 0.06, 'leGilt', 8); } }
  };
  E.tiles = function (k, x0, x1, y, d, h, o) {   // a tiled roof sloping out from the wall to d, its two corners turned up
    o = o || {}; var s = o.s || 'leTile', n = 6, i, z1 = o.z || 0, up = function (t) { var e = Math.abs(t * 2 - 1); return e > 0.6 ? Math.pow((e - 0.6) / 0.4, 2) * (o.up || 0.45) : 0; }, X = function (t) { return x0 - 0.2 + t * (x1 - x0 + 0.4); };
    for (i = 0; i < n; i++) { var a = i / n, b = (i + 1) / n; k.quad([X(a), y + up(a), d], [X(b), y + up(b), d], [X(b), y + h, z1], [X(a), y + h, z1], s, {}); k.quad([X(b), y + up(b) - 0.02, d], [X(a), y + up(a) - 0.02, d], [X(a), y + h - 0.08, z1], [X(b), y + h - 0.08, z1], 'leCinna', P0); k.quad([X(a), y + up(a) - 0.16, d + 0.02], [X(b), y + up(b) - 0.16, d + 0.02], [X(b), y + up(b), d + 0.02], [X(a), y + up(a), d + 0.02], o.edge || 'leGilt', P0); }
    V.slab(k, x0, x1, y + h - 0.04, y + h + 0.16, z1 + 0.14, o.edge || 'leGilt', { z0: z1 - 0.14 });
  };
  function chinese(k, o, f, near) {
    var X = o.X, l = f.len, H = o.H, T = X.gold ? 'leTileG' : 'leTile'; (X.bal || (X.bal = [o.fl - 1])).forEach(function (i) { if (i >= o.fl) return; E.balcony(k, 0.12, l - 0.12, o.g + i * o.f + 0.12, o.f - 0.2, { open: X.open }, near); });
    if (X.screen) { var y0 = o.g + o.f * 0.1, y1 = o.g + o.f * Math.min(o.fl, 2) - 0.2, m = l / 2, w = Math.min(l * 0.7, 6), n = Math.round(w / 0.45), q = Math.round((y1 - y0) / 0.6), i; if (!near) [m - w / 2, m + w / 2 - 0.08].forEach(function (x) { V.slab(k, x, x + 0.08, y0, y1, 0.3, 'leJade', SILL); }); else { for (i = 1; i < n; i++) V.stroke(k, m - w / 2 + i * w / n, y0, m - w / 2 + i * w / n, y1, 0.04, 0.26, 'leJade'); for (i = 0; i <= q; i++) V.stroke(k, m - w / 2, y0 + i * (y1 - y0) / q, m + w / 2, y0 + i * (y1 - y0) / q, 0.05, 0.28, i % 3 ? 'leJade' : 'leGilt'); } }
    if (near) return;
    if (X.roof !== false) E.tiles(k, 0, l, o.top + 0.1, 1.5, 1.15, { s: T }); if (X.can) E.tiles(k, 0.1, l - 0.1, o.g + 0.12, 0.9, 0.75, { s: T, up: 0.25, edge: 'leJade' }); if (X.tileup) E.tiles(k, 0, l, H - 0.35, 0.7, 0.75, { s: T, up: 0.35 });
    if (X.tow) [0, 1].forEach(function (e) { E.tower(k, e ? l - 1.05 : 1.05, -0.95, H - 0.05, 1.8, 1.5, T); });
    if (X.pag) { E.tower(k, l / 2, -2.6, H, Math.min(4.2, l * 0.62), 2.6, T, 2); }
  }
  // a small tower with a tiled roof whose four corners turn up; o: one roof over the other
  E.tower = function (k, x, z, y, w, h, T, roofs, o) {   // o.over: how far the eaves reach, o.steep
    var j, a; roofs = roofs || 1; o = o || {}; for (j = 0; j < roofs; j++) { var u = w / 2 * (1 - j * 0.32), y0 = y + j * (h + w * 0.17 * (o.steep || 0.75) / 0.75), y1 = y0 + (j ? h * 0.7 : h), R = u * (o.over || 1.45), t = u * 0.45 * (j + 1 < roofs ? 1.35 : 0.25), top = y1 + u * (o.steep || 0.75), up = u * 0.28; k.prism([x - u * 0.82, z - u * 0.82, x + u * 0.82, z - u * 0.82, x + u * 0.82, z + u * 0.82, x - u * 0.82, z + u * 0.82], y0, y1, j || roofs > 1 ? 'leCreamT' : 'leStone');
      for (a = 0; a < 4; a++) { var c = [[-1, 1], [1, 1], [1, -1], [-1, -1]], A = c[a], B = c[(a + 1) % 4], m = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], P = function (q, r, yy) { return [x + q[0] * r, yy, z + q[1] * r]; }; k.poly([P(A, R, y1 + up), P(m, R, y1), P(m, t, top), P(A, t, top)], T); k.poly([P(m, R, y1), P(B, R, y1 + up), P(B, t, top), P(m, t, top)], T); k.poly([P(m, R, y1 - 0.02), P(A, R, y1 + up - 0.02), P(A, u * 0.8, y1 - 0.1), P(m, u * 0.8, y1 - 0.1)], 'leCinna', P0); k.poly([P(B, R, y1 + up - 0.02), P(m, R, y1 - 0.02), P(m, u * 0.8, y1 - 0.1), P(B, u * 0.8, y1 - 0.1)], 'leCinna', P0);
        if (Math.abs(A[0]) && u > 0.8) k.box(x + A[0] * u * 0.86, z + A[1] * u * 0.86, 0.16, 0.16, y0, y1, 'leCinna'); }
      if (j === roofs - 1) k.box(x, z, t * 2, t * 2, top - 0.05, top + u * 0.35, 'leGilt'); }
  };

  // ------------------------------------------------------------------ one front
  function shell(k, r, o, f) {
    var l = V.front(k, f.a, f.b), g = o.g, i, w, y, c = o.c;
    if (!f.shop) ground(k, r, o, f, false);
    if (o.fl) { var a = 0, q; for (i = 1; i <= o.fl; i++) if (i === o.fl || kindOf(o, i) !== kindOf(o, a)) { q = kindOf(o, a); k.wall(l, 0, 0, 0, g + a * o.f, g + i * o.f, c + (q === 'A' && !f.main ? 'W' : q), { n: f.n, e: f.e, fl: i - a }); a = i; } } else k.wall(l, 0, 0, 0, g, o.top, o.P);
    top(k, o, f, false);
    if (!f.main) return;
    if (o.has('c')) chinese(k, o, f, false);
    if (o.has('d')) { var D = Math.min(10, r[4]), h = o.H; k.quad([0, h - 0.05, 0.15], [l, h - 0.05, 0.15], [l, h + 2.3, -D / 2], [0, h + 2.3, -D / 2], 'vSlate', P0); k.quad([l, h, -D], [0, h, -D], [0, h + 2.3, -D / 2], [l, h + 2.3, -D / 2], 'vSlate', P0); k.poly([[l, h, 0], [l, h, -D], [l, h + 2.3, -D / 2]], o.X.side || o.P); k.poly([[0, h, -D], [0, h, 0], [0, h + 2.3, -D / 2]], o.X.side || o.P); if (!o.X.bare) [0.27, 0.73].forEach(function (t) { V.dormer(k, l * t, h + 0.15, 1.2, 1.25, -0.4, o.tin, { d: 2, ped: 0.4 }); }); }
    else if (o.has('m')) { k.quad([0, o.H, 0.05], [l, o.H, 0.05], [l, o.H + 2.5, -0.8], [0, o.H + 2.5, -0.8], 'vSlate', P0); k.quad([0, o.H + 2.5, -0.8], [l, o.H + 2.5, -0.8], [l, o.H + 2.5, -8], [0, o.H + 2.5, -8], 'vTar', P0); [0, l].forEach(function (x, j) { k.poly([[x, o.H, 0.05], [x, o.H + 2.5, -0.8], [x, o.H + 2.5, -8], [x, o.H, -8]], o.P, { n: [j ? 1 : -1, 0, 0] }); }); for (i = 0; i < f.n; i++) V.dormer(k, f.e + (i + 0.5) * f.bw, o.H + 0.2, 1.1, 1.6, 0.02, o.tin, { d: 0.8, ped: 0.3 }); }
    // the fire stairs from afar: three strokes a floor, which give way to the real ones
    if (o.esc) { k.far(true); o.esc.at.forEach(function (x) { var x0 = o.has('f') ? 0.15 : x - o.esc.w / 2, x1 = o.has('f') ? l - 0.15 : x + o.esc.w / 2; for (i = 0; i < o.fl; i++) { y = g + i * o.f + 0.45; V.slab(k, x0, x1, y - 0.1, y, 1.0, o.es, SILL); (E.low() ? [[0.84, 0.94]] : [[0.86, 0.93], [0.42, 0.46]]).forEach(function (e) { k.quad([x0, y + e[0], 1], [x1, y + e[0], 1], [x1, y + e[1], 1], [x0, y + e[1], 1], o.es, P0); }); if (i + 1 < o.fl) { var a = x - o.esc.w * 0.38, b = x + o.esc.w * 0.36; V.stroke(k, a, y, b, y + o.f, 0.2, 0.5, o.es); } } }); k.far(false); }
  }
  function ground(k, r, o, f, near) {   // a house without a shop: a step or two up to the door, windows behind bars
    var l = f.len, g = o.g, n = Math.max(1, Math.min(f.n, Math.round(l / 1.9))), e = f.e, bw = (l - 2 * e) / n, di = f.main ? (o.t === 'town' ? n - 1 : n >> 1) : -1, s = o.h % 3 ? 'leBase' : 'leBaseB', x = e + (di + 0.5) * bw, up = f.main ? 0.5 : 0; if (o.t === 'loft' || o.t === 'town') s = o.c + 'W'; var P = s === o.c + 'W' ? o.P : s + 'P';
    if (o.X.temple && f.main) { E.temple(k, l, g, o.X.temple, near); return; }
    if (o.X.shops && f.main) { var Q = o.X.shops; Q.forEach(function (q, i) { V.shop(k, l * i / Q.length + 0.12, l * (i + 1) / Q.length - 0.12, g, q, near); if (q.lamps || q.pots || q.barrels || q.rack) V.wares(k, l * i / Q.length + 0.12, l * (i + 1) / Q.length - 0.12, g, q, near); if (!near) k.wall(l * i / Q.length + 0.12, 0, l * i / Q.length - (i ? 0.12 : 0), 0, 0, g, o.P); }); if (!near) k.wall(l, 0, l - 0.12, 0, 0, g, o.P); return; }
    if (!near) {
      if (di < 0) { k.wall(l, 0, 0, 0, 0, g, s, { n: n, e: e, fl: 1 }); return; } k.wall(e, 0, 0, 0, 0, g, P); k.wall(l, 0, l - e, 0, 0, g, P); if (di) k.wall(e + di * bw, 0, e, 0, 0, g, s, { n: di, e: 0, fl: 1 }); if (di < n - 1) k.wall(l - e, 0, e + (di + 1) * bw, 0, 0, g, s, { n: n - 1 - di, e: 0, fl: 1 }); k.wall(x + bw / 2, 0, x - bw / 2, 0, 0, g, P);
      k.quad([x - 0.55, up, 0.03], [x + 0.55, up, 0.03], [x + 0.55, up + 2.3, 0.03], [x - 0.55, up + 2.3, 0.03], 'vDoor'); for (var i = 0; i < 3; i++) { V.slab(k, x - 0.9, x + 0.9, 0.15, 0.15 + up * (3 - i) / 3 * 0.72, 0.3 + i * 0.3, 'leStone'); } return;
    }
    V.slab(k, 0, l, g - 0.32, g - 0.04, 0.16, o.tr, { under: true }); if (di < 0) return; [-1, 1].forEach(function (q) { V.slab(k, x + q * 0.78 - 0.16, x + q * 0.78 + 0.16, 0.15, up + 2.45, 0.2, o.tr); }); V.slab(k, x - 1.05, x + 1.05, up + 2.45, up + 2.8, 0.4, o.tr, { under: true }); V.lantern(k, x + 1.15, 2.4, 0.2, 0.36);
    var m = /^\d+/.exec(r[0]); if (m) V.text(k, m[0], x, up + 2.5, 0.22, 0.42, 'leGilt', { w: 1 });
    for (var j = 0; j < n; j++) if (j !== di) { var c = e + (j + 0.5) * bw, w = bw * 0.475, y0 = 1.1 / 3.5 * g, y1 = 2.7 / 3.5 * g; V.slab(k, c - w / 2 - 0.08, c + w / 2 + 0.08, y0 - 0.12, y0, 0.1, o.tr); for (var b = 0; b < 5; b++) V.stroke(k, c - w / 2 + (b + 0.5) * w / 5, y0, c - w / 2 + (b + 0.5) * w / 5, y1, 0.022, 0.05, 'vIron'); }
  }
  function detail(k, r, o, f) {
    var low = !!RP.R && RP.R.qname === 'low', l = V.front(k, f.a, f.b), i, j, g = o.g, m = f.main, fine = m || !low && f.n * o.fl < 40, s = o.tr;   // (on Low: fewer bars on the fire stairs, no trims high up on a side wall)
    if (f.shop) V.run(k, 0, l, g - 0.04, [[0, 0], [0.18, 0.06], [0.18, 0.2], [0, 0.24]], o.t === 'pre' || o.t === 'town' ? o.tin : s); else ground(k, r, o, f, true);
    for (i = 0; i < o.fl; i++) {
      var y = g + i * o.f, Y0 = 0, Y1 = 0; if (fine || i < (low ? 1 : 3)) holes(o, f, i, function (x, w, y0, y1, j, arch) { Y0 = y0; Y1 = y1; head(k, o, x, w, y0, y1, arch && m, i, m); if ((j * 37 + i * 53 + o.h) % 9 === 0 && o.t !== 'loft') { k.box(x, 0.17, w * 0.72, 0.44, y0 + 0.01, y0 + 0.4, 'leAC', P0); } });
      if (o.hd === 'band' && Y1) { V.slab(k, 0, l, Y0 - 0.16, Y0, 0.08, s, { noEnds: true }); if (kindOf(o, i) !== 'A') V.slab(k, 0, l, Y1, Y1 + 0.24, 0.07, s, { noEnds: true, under: true }); } else if (o.has('b') && (i === 0 || i === o.fl - 1 || o.h % 2)) V.slab(k, 0, l, y - 0.06, y + 0.2, 0.08, s, { noEnds: true, under: true });
      if (!m) continue;
      if (o.has('r') && i < 2) for (j = 0; j < 7; j++) { var yy = y + (j + 0.2) * o.f / 7; if (yy + 0.14 > Y0 - 0.2 && yy < Y1 + 0.4) { for (var a = 0; a <= f.n; a++) { var c0 = a ? f.e + (a - 0.5) * f.bw + f.bw * 0.3 : 0, c1 = a < f.n ? f.e + (a + 0.5) * f.bw - f.bw * 0.3 : l; if (c1 - c0 > 0.1) k.quad([c0, yy, 0.035], [c1, yy, 0.035], [c1, yy + 0.26, 0.035], [c0, yy + 0.26, 0.035], o.P, P0); } } else V.slab(k, 0, l, yy, yy + 0.26, 0.035, o.P, { noEnds: true }); }
      if ((o.has('p') || o.has('t')) && i > 0) holes(o, f, i, function (x, w, y0, y1, j) { if (o.has('t') || j % 2 === (o.h & 1)) { var h = Math.min(0.5, (y0 - 0.16) - (Y1 - o.f + 0.45)); if (h > 0.2) { V.slab(k, x - w * 0.36, x + w * 0.36, y0 - 0.2 - h, y0 - 0.2, 0.06, s === o.P ? 'leTerra' : s); if (o.has('p')) V.disc(k, x, y0 - 0.2 - h / 2, h * 0.32, 0.1, s === 'leTerra' ? 'leCreamT' : 'leTerra', 7); } } });
      if (o.has('x') && i % 2 === 0) for (j = 0; j <= f.n; j++) { var x = Math.max(0.3, Math.min(l - 0.3, f.e + j * f.bw)); k.poly([[x, Y0 + 0.1, 0.03], [x + 0.2, (Y0 + Y1) / 2, 0.03], [x, Y1 - 0.1, 0.03], [x - 0.2, (Y0 + Y1) / 2, 0.03]], s, { n: [0, 0, 1] }); }
    }
    if (o.has('q') && m) { var Q = Math.floor((o.top - g) / 0.62); for (i = 0; i < Q; i++) [0, 1].forEach(function (e) { var w = i % 2 ? 0.34 : 0.56; V.slab(k, e ? l - w : 0, e ? l : w, g + i * 0.62 + 0.03, g + i * 0.62 + 0.55, 0.05, s, { top: false }); }); }
    top(k, o, f, true); if (!m) return;
    if (o.has('c')) chinese(k, o, f, true);
    if (o.esc) {
      var ys = []; for (i = 0; i < o.fl; i++) ys.push(g + i * o.f + 0.45);
      o.esc.at.forEach(function (x, n) { thin(k, function () { V.escape(k, x, o.esc.w, ys, { s: o.es, bars: o.has('w') ? 0.3 : 0.42, cor: o.top }); }, low); if (o.has('w') && !low) ys.forEach(function (y) { for (var b = 0; b < 4; b++) { var c = x - o.esc.w / 2 + (b + 0.5) * o.esc.w / 4; V.stroke(k, c - 0.3, y + 0.1, c, y + 0.4, 0.03, 1.07 * o.esc.w / 3.9 + 0.02, o.es); V.stroke(k, c + 0.3, y + 0.1, c, y + 0.4, 0.03, 1.07 * o.esc.w / 3.9 + 0.02, o.es); } }); });
      if (o.has('f')) ys.forEach(function (y) { [[0.15, o.esc.at[0] - o.esc.w / 2], [o.esc.at[0] + o.esc.w / 2, l - 0.15]].forEach(function (q) { if (q[1] - q[0] < 0.4) return; V.slab(k, q[0], q[1], y - 0.06, y, 1.0, 'vGrate', { under: true }); V.fence(k, q[0], 0.98, q[1], 0.98, y, 0.9, { s: o.es, gap: low ? 0.85 : 0.42 }); }); });
    }
  }
  // the bars of railings and rungs as flat strips instead of three-sided rods: a third of the triangles of a fire escape, and there is one on every house
  function thin(k, fn, half) {   // half: every second rod only, the rails flat, no struts (Low)
    var t = k.tube, c = 0; k.tube = function (p, r, n, s) {
      if (half && p.length > 2 && r === 0.02) { for (var i = 0; i + 1 < p.length; i++) { var A = p[i], B = p[i + 1]; this.quad([A[0], A[1] - 0.025, A[2]], [B[0], B[1] - 0.025, B[2]], [B[0], B[1] + 0.025, B[2]], [A[0], A[1] + 0.025, A[2]], s, P0); } return this; }
      if (half && r === 0.022) return this;
      if (p.length !== 2 || r > 0.015 && !(half && r === 0.016)) return t.apply(this, arguments); if (half && c++ % 2) return this; var a = p[0], b = p[1], q = r * 1.25; if (Math.abs(a[0] - b[0]) < 1e-4) return this.quad([a[0] - q, a[1], a[2]], [a[0] + q, a[1], a[2]], [b[0] + q, b[1], b[2]], [b[0] - q, b[1], b[2]], s, P0); return this.quad([a[0], a[1] - q, a[2]], [b[0], b[1] - q, b[2]], [b[0], b[1] + q, b[2]], [a[0], a[1] + q, a[2]], s, { plain: true, n: [0, 0, 1] }); };
    try { fn(); } finally { delete k.tube; if (k.tube !== t) k.tube = t; }
  }
  function wings(k, o) {   // the lower parts at the back and what stands on the roof, as the laser scan measured them: [from, to, outline, sides one can see]
    (o.X.b || []).forEach(function (b) {
      var P = L.wound(b[2]), same = P[0] === b[2][0] && P[1] === b[2][1] && P[2] === b[2][2], n = P.length / 2, i; V.hard(k, P, b[0] ? b[0] - 0.3 : 0, b[1]);
      for (i = 0; i < n; i++) { if (same && b[3].indexOf(i) < 0) continue; var j = (i + 1) % n, big = !b[0] && b[1] > 5; k.wall(P[i * 2], P[i * 2 + 1], P[j * 2], P[j * 2 + 1], b[0] ? b[0] - 0.1 : 0, b[1], big ? o.t === 'loft' ? 'vRear' : o.c + 'R' : 'vParty', big ? { b: 4 } : null); }
      k.cap(P, b[1], 'vTar');
    });
  }
  E.shell = function (k, r) { var o = facts(r); o.F.forEach(function (f) { shell(k, r, o, f); }); };
  E.detail = function (k, r) { var o = facts(r); o.F.forEach(function (f) { detail(k, r, o, f); }); };

  // houses of the older rows (V.rows) that stood too high or too low for the laser scan: ours are in the list instead, so they come out there
  (function () {
    // (two corner houses there had a bare wall on their other street: Broome and Prince)
    V.ROWS.forEach(function (G) { G.forEach(function (r) { if (r[0] === 'Bowery lamps 4111' && r[12].length === 1) r[12] = [1, 0, 15]; else if (r[0] === 'Bowery kitchens 3758' && r[12].length === 3) r[12] = r[12].concat(4, 3); else if (r[0] === 'Bowery lamps 4018') r[5] = 'cream'; }); });
    var hit = [], drop = function (o) { L.list.splice(L.list.indexOf(o), 1); delete L.by[o.id]; };
    (E.TAKE || []).forEach(function (q) { L.list.some(function (o) { if (!/^rows\d/.test(o.id) || !o.rows) return false; for (var i = 0; i < o.rows.length; i++) if (Math.hypot(o.rows[i][1] - q[0], o.rows[i][2] - q[1]) < 1) { o.rows.splice(i, 1); if (hit.indexOf(o) < 0) hit.push(o); return true; } return false; }); });
    // (a wing goes with its house: left in the list it would count as the same house and keep ours out, and then go itself)
    var kept = new Set(); L.list.concat(hit).forEach(function (o) { (o.rows || []).forEach(function (r) { kept.add(r); }); });
    L.list.forEach(function (o) { if (!/^rows\d/.test(o.id) || !o.rows) return; var n = o.rows.filter(function (r) { return !r.wing || kept.has(r.wing); }); if (n.length === o.rows.length) return; o.rows = n; if (hit.indexOf(o) < 0) hit.push(o); });
    hit.forEach(drop); V.rows(hit.map(function (o) { return o.rows; }).filter(function (G) { return G.length; }), 'rowsb');      // (the rest of each row, made anew)
  })();
  // ------------------------------------------------------------------ the rows. They go into the Villages' list too, after V.rows() has made its own: so V.realShops finds the city's shops for them
  E.ROWS.forEach(function (G, gi) {
    G = G.filter(function (r) { return !(E.OUT && E.OUT[r[0]]); }); if (!G.length) return; V.ROWS.push(G); var c = G[0], hi = 0; G.forEach(function (r) { hi = Math.max(hi, r[4]); });
    L.add('le' + gi, { local: true, rows: G, x: c[1], z: c[2], near: 40, high: Math.min(hi, 14), cut: G.map(function (r) { return [r[1], r[2], 0.8]; }),
      shell: function (k) { G.forEach(function (r, i) { k.at(); var o = facts(r), P = r[3], sides = r[12].filter(function (v, j) { return j === 0 || j % 2; }); V.body(k, P, o.H, { fronts: sides, rear: r[18], rearS: o.t === 'loft' ? null : o.c + 'R', par: 0, s: o.X.side || (o.h % 3 || /white|cream|lime|pink/.test(r[5]) ? 'vParty' : o.P) }); wings(k, o); k.at(); E.shell(k, r); if (!(E.low() && o.h % 2) && !o.has('d') && !o.has('m') && !(o.X.b || []).some(function (b) { return b[0]; })) V.roofBits(k, r, { a: o.F[0].a, b: o.F[0].b, H: o.H, st: r[8] }, c[1] + i); }); },
      detail: G.map(function (r) { return function (k) { E.detail(k, r); var o = facts(r); if (!o.has('d') && !o.has('m')) { k.at(); k.parapet(L.wound(r[3]), o.H, 0.35, 'vParty', 0.3); } }; }) });
  });
})();
