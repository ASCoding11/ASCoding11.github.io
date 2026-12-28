/*
 * The street floor of every ordinary building (RP.Shopfront): shops with their signs, house doors, lobbies, loading doors.
 *
 * Which shops: assets/city/shops.bin (tools/shops/build.py) has for every front of the city its shops in order, each with a look (KINDS), a width and
 * one of our signs (tools/signs). S.load reads it into one small picture, tShop. When a tile comes in, S.tile finds its fronts again (a run of
 * walls in one line, by where its middle is) and gives each wall two numbers, aShop: where the front's shops begin in that picture, and how many cells
 * of about a metre and a half it has. A front that isn't found gets a street floor without shops.
 *
 *   tShop, 1024 wide: first the cells, a texel each [shop low, shop high, cells back to the shop's first, its cells; from shop 65,536 on these two change places], then the shops, 8 texels each (PACK)
 *   tWin: 52 pictures of goods for the windows (tools/shops/windows.py), one for each `display`
 *   tSigns: six sheets of distances to the edge of a letter (tools/signs/pack.py), so the letters stay sharp and can be lit, raised or made of neon
 *
 *   S.of(t)            a tile's fronts as this file sees them, for whatever else hangs there (shops.js, fronts.js, night.js):
 *                      [{ x z: its left end from the tile's middle, dx dz: along it to the right, nx nz: out of it, L, gh, b, areas: [2], shops: [{ u, w, k: KINDS row, s: sign - 1, ... }], ups }]
 *   S.open(k, r)       is a shop open now (k: its KINDS row, r: its own number, 0 to 1)
 *   S.at(t, i)         the front of wall i of a tile, or null
 *
 * The rest is the middle of the walls' shader (js/city/facade.js puts GLSL in where its main says GROUNDFLOOR), worked out per pixel in metres:
 *   in    u along the wall (m), y above the street, L the wall's length, gh height of the street floor, shop (is this a shop), sA (its cell), base (the style's
 *         street floor without shops), si style, seed, cW cT cD the building's wall, trim and dark colours, w the size of a pixel, v the way to the eye,
 *         sn the way to the sun, uHr the hour (night.js)
 *   out   wall, fRough, nt (relief), fMetal, fSun, fOcc, fEmi, wGlass and cGlass (glass and what is behind it), f0
 */
(function () {
  'use strict';
  var T = THREE, S = RP.Shopfront = {}, VERSION = 50;
  // look  rooms (tools/tex/rooms.py, a = 0)  opens-closes (24: midnight; several: some shops one, some another)  fronts (FRONTS; posh streets take the capitals' line)  display  picture on the glass (tools/signs/make.js ICONS, -: none)  gate at night, of ten
  S.KINDS = [
    'none a 0-24 d 0 - 0',
    'door a 0-24 d 0 - 0',
    'lobby DHDJDG 0-24 l 0 - 0',
    'garage m 0-24 c 0 - 0',
    'empty o 0-0 aap 0 - 1',
    'deli mj 0-24,6-24,6-25,7-23 aaxxo 1 28 3',
    'pizza ad 10-26,11-24,11-23 axapf 2 0 4',
    'cafe af 7-19,7-20,6.5-21 pmaif 3 1 2',
    'diner bcd 0-24,6-25,7-23 aapx 3 28 1',
    'bakery af 7-20,7-19,8-21 apax 4 25 4',
    'bar bd 12-28,16-28,15-26 ppfmrf 5 7 3',
    'rest cdab 11-24,12-23,17-24 rfpmiaf 5 8 2',
    'chinese cia 10-23,11-24,10-22 axxa 6 23 4',
    'korean cif 11-27,11-24,0-24 axma 6 23 2',
    'sushi afc 12-23,12-24,17-23 pmrp 5 23 3',
    'fast afi 8-22,10-23,10-24,7-21 aaaxm 3 24 3',
    'roast ci 9-21,9-20 xxa 7 23 6',
    'produce m 7-20,7-21,0-24 oox 8 - 9',
    'fish m 8-19,8-18 oxo 9 12 9',
    'butcher mi 8-19,7-18 axo 10 - 7',
    'sweets fa 11-23,12-24,11-22 aapm 11 11 3',
    'juice fa 8-20,8-21 aamf 8 - 3',
    'super m 7-24,0-24,7-23 aaxa 12 28 3',
    'gourmet mi 9-20,8-21 ppia 13 - 3',
    'pharmacy kj 0-24,8-22,8-21 aaaa 14 21 2',
    'bank DGk 0-24 bbag 52 29 0',
    'nails nt 10-20,10-19.5 aaxa 15 - 5',
    'hair nt 10-20,9-19 apax 15 2 5',
    'barber dn 9-20,9-19 papa 15 2 5',
    'spa tD 10-22,10-21 apx 0 - 4',
    'laundry mk 7-22,6-23,0-24 axa 16 - 4',
    'cleaner mj 7-19,7.5-18.5 axax 17 - 5',
    'tailor jp 9-18.5,10-19 pxap 18 18 7',
    'florist jl 8-20,7-18,9-19 opp 19 13 6',
    'hardware mpj 8-19,8.5-18.5 xpxa 20 3 7',
    'liquor mk 10-23,11-24,9-22 axpa 21 8 6',
    'phone k 10-20,10-21 aaxx 22 - 7',
    'clothes nj 10-20,10-21,11-19 aaxi 23 31 6',
    'boutique nF 11-19,10-19,11-20 igmg 24 - 2',
    'shoes nk 10-20,11-19 aipa 25 4 5',
    'jewelry k 10-18,9.5-17.5,10-19 axsa 26 19 8',
    'optician k 10-19,10-20 apma 27 6 4',
    'gym t 6-23,5.5-22,0-24 agma 28 - 1',
    'books jl 10-21,11-20,10-19 ppip 29 14 4',
    'toys jn 10-20,11-19 apx 30 - 4',
    'souvenir j 9-24,9-23,8-25 xoxa 31 30 5',
    'electronics k 10-20,9-21 aaxx 22 - 7',
    'furniture lvC 10-19,11-19 iaga 32 - 3',
    'gallery qF 10-18,11-18 ggig 33 - 1',
    'hotel HIJ 0-24 slsm 0 - 0',
    'office Go 9-18,9-19,8-20 aaga 34 - 3',
    'school oG 8-17,8-18 ahha 34 - 1',
    'clinic Go 9-18,8-19 aaga 34 5 2',
    'church HJ 0-0,9-13 hh 0 - 0',
    'fabric jm 9-18,9-17.5 xaxp 35 18 8',
    'wholesale jm 9-18,9-17 xxax 31 - 9',
    'lighting l 10-18,9.5-18 xaxa 36 - 7',
    'supply mp 9-17,8.5-17.5 xoxa 37 - 8',
    'tattoo f 12-24,12-22 pmap 0 - 5',
    'smoke km 10-26,9-24 aax 38 - 5',
    'pets jm 9-20,10-19 apa 30 17 4',
    'theatre IH 12-23.5,18-23 ttm 0 - 0',
    'cosmetics kF 10-21,10-20 agim 39 - 3',
    'leather j 10-19,10-18.5 xoxa 40 - 8',
    'music jd 11-21,12-20 ppxa 41 15 5',
    'antiques lh 11-18,12-18 ppi 42 - 5',
    'sports mj 10-20,10-19 aapi 43 27 5',
    'dollar m 9-21,9-20 xxao 31 - 6',
    'herbs jm 9-19,9-20 xax 44 - 7',
    'vintage jl 12-20,11-20 ppxi 40 22 5'
  ].map(function (l) { var p = l.split(' '), n = function (c) { return c > 'Z' ? c.charCodeAt(0) - 97 : c.charCodeAt(0) - 65 + 26; }; return { name: p[0], rooms: p[1].split('').map(n), hours: p[2].split(',').map(function (h) { return h.split('-').map(Number); }), fronts: p[3], disp: +p[4], icon: p[5] === '-' ? 255 : +p[5], gate: +p[6] / 10 }; });
  S.K = {}; S.KINDS.forEach(function (k, i) { S.K[k.name] = i; k.i = i; });
  // pier signH kick pane transom mode what · the frames' colours · the front's own colours (-: the building's trim)
  // mode: 0 a board from end to end, 1 a board as long as the words, 2 letters on the front itself, 3 words on the glass · what: 1 no glass (a market's open front), 2 panels under the windows, 4 a door cell, 8 a lobby, 16 a car entrance, 32 columns, 64 a theatre
  // f: folding glass doors from end to end, as bars and restaurants have
  var FRONTS = {
    f: '.12 .60 .10 .80 0 0 2 | black dark own | black brown darkgreen cream dark',
    a: '.10 .78 .42 1.65 2.55 0 0 | alu alu dark bronze | dark grey alu', x: '.13 .95 .58 1.45 0 0 0 | alu alu dark | dark brown grey', p: '.24 .62 .74 1.15 2.45 0 2 | own own black | darkgreen maroon navy black teal red cream brown darkgreen black',
    i: '.44 .72 .36 2.30 2.95 1 34 | own black | cream white grey black sage navy', g: '.34 .80 .04 2.90 0 2 0 | dark alu | -', s: '.72 .62 .50 2.40 0 2 0 | brass bronze | -', m: '.14 .58 .42 .98 2.40 0 0 | black black | black black dark',
    o: '.12 .82 .00 9 0 0 1 | alu alu | dark grey', b: '.80 .80 .46 2.30 2.60 2 0 | bronze alu brass | -', r: '.22 .58 .40 .92 2.35 0 2 | own black brass | maroon black navy darkgreen brown red cream', l: '.50 .55 .00 1.30 2.60 2 8 | brass alu bronze black | -',
    d: '.10 0 0 9 0 2 4 | own | black darkgreen maroon brown grey', c: '.30 .85 0 9 0 0 16 | alu | yellow white grey', h: '.45 .60 .90 1.60 2.60 1 2 | brown darkgreen | -', t: '.30 .95 .00 1.40 2.50 0 72 | brass black | black maroon'
  };
  var COL = S.COL = { red: 'b81c22', maroon: '5e1420', white: 'f4f1ea', cream: 'efe3c6', black: '111112', gold: 'd9b25a', green: '16803c', darkgreen: '15392b', seagreen: '1f8a7a', navy: '15264a', blue: '1c57b0', teal: '0f6d72', yellow: 'ffcf1a', mustard: 'c9952a', orange: 'ee6b1c', pink: 'f29cba', purple: '5b2a86', magenta: 'd0217e', lilac: 'd6c3ea', lime: '9ed32f', mint: 'bfe3cf', sage: '9fb09a', brown: '57351f', grey: '7f8387', silver: 'c9ccce', alu: '9a9da0', dark: '232527', bronze: '4a3a2a', brass: 'a8823c' };
  var HEX = {};   // (one list a colour, for everybody: nobody writes into them)
  function hex(n) { if (HEX[n]) return HEX[n]; var v = parseInt(COL[n] || n, 16); return HEX[n] = Object.freeze([v >> 16, v >> 8 & 255, v & 255]); }
  for (var fk in FRONTS) { var q = FRONTS[fk].split(' | '); FRONTS[fk] = { p: q[0].split(' ').map(Number), frame: q[1].split(' '), own: q[2].split(' ') }; }
  S.FRONTS = FRONTS;
  var POSH = 'fifth mad soho nolita trib meat gram vil'.split(' '), FINE = { cafe: 'ipmf', bakery: 'pip', rest: 'rirmf', clothes: 'gigs', boutique: 'gsig', shoes: 'gisg', jewelry: 'ssps', cosmetics: 'gisg', furniture: 'igi', sweets: 'pim', bank: 'bs', optician: 'pim', gourmet: 'pip', bar: 'prpmf', books: 'pip', office: 'gab', nails: 'ap', hair: 'pig' };   // (the same looks on dearer streets)
  var SALON = { boutique: 1, clothes: 1, shoes: 1, jewelry: 1, cosmetics: 1, leather: 1 };   // on the dear streets: white rooms, a chandelier
  var ANY = [['red', 'white'], ['yellow', 'red'], ['blue', 'white'], ['green', 'white'], ['white', 'red'], ['darkgreen', 'yellow'], ['orange', 'white'], ['white', 'blue'], ['maroon', 'cream'], ['navy', 'yellow'], ['black', 'white'], ['teal', 'white']];   // a sign that only says what it is ("PIZZA") comes in all of these
  S.STYLE = { p: 0, b: 1, c: 2, h: 3, n: 4, g: 5, a: 0, v: 7 };
  function rnd(a, b) { var v = Math.imul(a | 0, 0x9E3779B1) ^ Math.imul((b | 0) + 0x7F4A, 0x85EBCA6B); v = Math.imul(v ^ v >>> 15, 0x2C1B3C6D); v = Math.imul(v ^ v >>> 12, 0x297A2D39); return ((v ^ v >>> 15) >>> 0) / 4294967296; }
  S.rnd = rnd;

  // ------------------------------------------------------------------ shops.bin: tiles[key] = { q: DataView, o: where its fronts begin, n }
  var tiles = null, head = null, view = null, U = S.U = { tShop: { value: null }, tSigns: { value: null }, tWin: { value: null }, uGone: { value: new Float32Array(48) }, uGoneN: { value: 0 } };   // uGone: panes that have been shot out (js/scars.js): middle and half width in world metres, half height in the same number (width + 100 x height, in cm)
  S.head = function () { return head; }; S.rnd = rnd; S.hex = hex;
  S.every = function (fn) { for (var k in tiles) list(tiles[k], true).forEach(function (f) { f.shops.forEach(function (s) { fn(f, s); }); }); };   // all of them
  function front(t) {   // a tile's fronts, with every shop's place, width and dice: once a tile, from the bytes
    var o = t.o, n = t.n, i, j, l = [];
    for (i = 0; i < n; i++) {
      var f = { x: view.getInt16(o, true) / 8, z: view.getInt16(o + 2, true) / 8, L: view.getUint16(o + 4, true) / 8, a: [view.getUint8(o + 6), view.getUint8(o + 7)], shops: [], ups: [], base: 0, nc: 0, id: t.id * 512 + i }, m = view.getUint8(o + 8), k = view.getUint8(o + 9); o += 10;
      for (j = 0; j < m; j++, o += 4) { var c = view.getUint8(o + 1); f.shops.push({ k: view.getUint8(o), at: f.nc, c: c, s: view.getUint16(o + 2, true) - 1 }); f.nc += c; }
      for (j = 0; j < k; j++, o++) f.ups.push(view.getUint8(o)); l.push(f);
    }
    t.end = o; return l;
  }
  // The fronts of one tile, dressed. The city's 50,000 shops would take 28 MB as objects, and a player ever sees a few blocks: so they are read from the bytes (660 KB) when
  // a tile is asked for, and the last 64 tiles stay. Reading one again gives the very same shops. (once: only to look at, not kept)
  var held = [];
  function list(t, once) {
    if (t.f) { if (held[held.length - 1] !== t) { held.splice(held.indexOf(t), 1); held.push(t); } return t.f; }
    var l = front(t), b = t.base, n = t.first; l.forEach(function (f) { f.base = b; b += f.nc; f.first = n; n += f.shops.length; f.shops.forEach(function (s, j) { dress(f, s, j); }); }); if (once) return l;
    t.f = l; held.push(t); if (held.length > 64) held.shift().f = null; return l;
  }
  // shops that stick prices, offers and notices all over their glass, and the streets where nearly every one does
  var PAPER = /^(deli|pizza|fast|phone|smoke|souvenir|electronics|liquor|dollar|pharmacy|supply|wholesale|laundry|cleaner|nails|hair|barber|juice|super|print|hardware|chinese|diner)$/, LOUD = /^(hk|tsq|34|garment|can|ct|les|har|bow|jm|kt)$/;
  var NEON = { bar: 0.8, diner: 0.7, pizza: 0.6, smoke: 0.6, rest: 0.4, deli: 0.35, fast: 0.4, tattoo: 0.8, liquor: 0.6, theatre: 0.5, souvenir: 0.3, garage: 0.3 }, TUBES = [[255, 46, 60], [255, 70, 150], [60, 200, 255], [255, 170, 40], [90, 255, 140], [255, 240, 215]];   // Eighth Avenue at night
  function dress(f, s, j) {   // what a shop looks like: everything the shader and shops.js need, from its kind, its street and its dice
    var K = S.KINDS[s.k], sd = f.id * 31 + j * 7, r = function (i) { return rnd(sd, i); }, a = f.a.map(function (i) { return i ? head.areas[i - 1] : ''; }), posh = POSH.indexOf(a[0]) >= 0 || POSH.indexOf(a[1]) >= 0, q = posh && r(1) < 0.75 && FINE[K.name] || K.fronts, ch = q[Math.floor(r(2) * q.length)], F = S.FRONTS[ch], p = F.p, sg = s.s >= 0 ? head.signs[s.s] : null, pick = function (l, i) { return l[Math.floor(r(i) * l.length)]; };
    s.r = r(3); s.K = K; s.ch = ch; s.F = F; s.hours = pick(K.hours, 4); s.posh = posh; s.room = posh && SALON[K.name] ? pick([35, 31, 34, 35, 34], 5) : pick(K.rooms, 5); s.gate = r(6) < K.gate * (posh ? 0.35 : 1.15) ? (r(7) < 0.72 && !posh ? 1 : 2) : 0;
    if (!posh && K.gate >= 0.3 && K.hours[0][1] - K.hours[0][0] < 24 && !(p[6] & 13) && s.c * f.L / f.nc < 9 && r(21) < (LOUD.test(a[0]) ? 0.075 : 0.04)) { s.gate = 1; s.hours = [0, 0]; }   // shut today: its painted gate stays down by day (and nothing stands outside)
    var own = pick(F.own, 8); s.front = own === '-' ? null : hex(own); var fr = pick(F.frame, 9); s.frame = hex(fr === 'own' ? (own === '-' ? 'dark' : own) : fr); s.style = 0; s.ground = s.front || [120, 116, 108]; s.ink = hex('black'); s.second = s.ink; s.small = 0; s.mode = p[5];
    if (sg) {
      var c = sg[2], cv = null; s.style = S.STYLE[sg[1]]; s.small = sg[4]; s.wide = sg[3];
      if (/^[^a-z]*$/.test(sg[0]) && sg[0].length < 19 && s.style < 2 && r(10) < 0.7) cv = ANY[Math.floor(r(11) * ANY.length)];
      var neon = (a[0] === 'tsq' || a[0] === 'hk') && s.style < 3 && r(17) < (NEON[K.name] || 0); if (neon) s.style = 4;
      s.ground = hex(cv ? cv[0] : c[0]); s.ink = hex(cv ? cv[1] : c[1]); s.second = hex(cv ? cv[1] : c[2] || c[1]);
      if (s.mode === 2 && s.style !== 7) s.mode = s.style === 1 || s.style === 0 ? 1 : 2;
      if (neon) { s.ground = [16, 15, 20]; s.ink = TUBES[Math.floor(r(18) * TUBES.length)]; s.second = TUBES[Math.floor(r(19) * TUBES.length)]; }
      if (s.style === 7) s.mode = 2; if ((s.style === 2 || s.style === 3) && r(12) < 0.45) s.mode = Math.max(s.mode, F.own[0] === '-' ? 2 : 0);
      if (s.mode === 2) { var g = s.front || [150, 145, 136], l = function (c) { return c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11; }; if (Math.abs(l(g) - l(s.ink)) < 70) s.ink = hex(l(g) > 95 ? 'dark' : 'white'); s.second = s.ink; }
      if (K.name === 'empty') { s.mode = 4; }
    }
    s.signH = p[1]; s.door = p[3] === 9 ? 0.5 : r(13) < 0.4 ? 0.5 : r(13) < 0.7 ? 0 : 1; if (s.c <= 2 && s.door === 0.5) s.door = r(14) < 0.5 ? 0 : 1; s.awn = 0;
    s.paper = !posh && PAPER.test(K.name) && r(20) < (LOUD.test(a[0]) || LOUD.test(a[1]) ? 0.9 : 0.5); return s;
  }
  function pack(A, o, s) {
    var F = s.F, p = F.p, k = S.K, put = function (i, a, b, c, d) { A[o + i * 4] = a; A[o + i * 4 + 1] = b; A[o + i * 4 + 2] = c; A[o + i * 4 + 3] = d; }, by = function (v) { return Math.max(0, Math.min(255, Math.round(v))); };
    put(0, s.k | (s.paper ? 128 : 0), p[6] | (s.k === k.empty ? 128 : 0), s.room, s.posh && s.K.disp === 23 ? 24 : s.K.disp); put(1, s.s + 1 & 255, s.s + 1 >> 8 | s.mode << 3 | (s.small ? 64 : 0), s.style, by(s.r * 255)); put(2, s.ground[0], s.ground[1], s.ground[2], by(s.hours[1] * 8)); put(3, s.ink[0], s.ink[1], s.ink[2], by(s.hours[0] * 8));
    put(4, s.second[0], s.second[1], s.second[2], by(s.signH * 100)); var f = s.front || [0, 0, 0]; put(5, f[0], f[1], f[2], by(p[0] * 100) + (s.front ? 0 : 100)); put(6, s.frame[0], s.frame[1], s.frame[2], by(p[2] * 100)); put(7, by(p[3] * 25), by(p[4] * 50), by(s.door * 255), (s.K.icon & 63) | s.gate << 6);
    A[o + 1 * 4 + 1] = s.s + 1 >> 8 & 7 | s.mode << 3 | (s.small ? 64 : 0); A[o + 7 * 4 + 3] = (s.K.icon === 255 ? 63 : s.K.icon) | s.gate << 6;
  }
  function read(buf) {
    view = new DataView(buf); var n = view.getUint32(0, true), o = 4 + n, i, j, l = [], cells = 0, shops = 0, W = 1024; o += -o & 3; head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))); tiles = {};
    for (n = view.getUint32(o, true), o += 4, i = 0; i < n; i++) { var t = { o: o + 4, n: view.getUint16(o + 2, true), id: (view.getInt8(o) + 64) * 128 + view.getInt8(o + 1) + 64 }; tiles[view.getInt8(o) + '_' + view.getInt8(o + 1)] = t; t.base = cells; t.first = shops; front(t).forEach(function (f) { cells += f.nc; shops += f.shops.length; }); o = t.end; l.push(t); }
    var H0 = Math.ceil(cells / W), H = H0 + Math.ceil(shops * 8 / W), A = new Uint8Array(W * H * 4); S.count = shops; if (shops > 131071) console.error('more shops than tShop can number');
    l.forEach(function (t) { list(t, true).forEach(function (f) { f.shops.forEach(function (s, j) { var id = f.first + j, q; for (q = 0; q < s.c; q++) { var a = (f.base + s.at + q) * 4; A[a] = id & 255; A[a + 1] = id >> 8; A[a + 2] = id > 65535 ? s.c : q; A[a + 3] = id > 65535 ? q : s.c; } pack(A, (H0 * W + id * 8) * 4, s); }); }); });
    var x = RP.picOnce(new T.DataTexture(A, W, H, T.RGBAFormat, T.UnsignedByteType)); x.minFilter = x.magFilter = T.NearestFilter; x.generateMipmaps = false; x.unpackAlignment = 4; x.needsUpdate = true; U.tShop.value = x; S.ROW = H0;
  }
  // the sheets of letters: six layers, one byte a point
  function sheets() {
    var low = RP.R.qname === 'low', N = low ? 1024 : 2048, A = RP.Squeeze && RP.Squeeze.array(N, N, 6, 'r', { aniso: Math.min(4, RP.R.aniso || 1) });
    if (A) return function (i) { return A.lay(i, { url: 'assets/tex/signs' + i + (low ? '.low' : '') + '.webp?v=' + VERSION }).then(function () { U.tSigns.value = A.tex; }); };   // (packed: half the room; squeeze.js)
    var t = new T.DataArrayTexture(null, N, N, 6); t.format = T.RedFormat; t.type = T.UnsignedByteType; t.wrapS = t.wrapT = T.ClampToEdgeWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = Math.min(4, RP.R.aniso || 1); t.unpackAlignment = 1; t.source.dataReady = false; t.needsUpdate = true;
    var r = RP.R.renderer, gl = r.getContext(), c = null, x, h = N / 8, S8 = [0, 1, 2, 3, 4, 5, 6, 7];
    function up(i, k, o, h) { r.state.activeTexture(gl.TEXTURE0); r.state.bindTexture(gl.TEXTURE_2D_ARRAY, r.properties.get(t).__webglTexture); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, k * h, i, N, h, 1, gl.RED, gl.UNSIGNED_BYTE, o); r.state.unbindTexture(); }
    var t0 = 0; function rest() { if (performance.now() - t0 < 6) return null; return new Promise(function (ok) { setTimeout(function () { t0 = performance.now(); ok(); }, 0); }); }   // (a wait costs a frame: only after 6 ms of work)
    function slow(i, B) { return new Promise(function (ok, no) { var im = new Image(); im.onload = function () { ok(im); }; im.onerror = no; im.src = URL.createObjectURL(B); }).then(function (im) {   // (a browser that can't cut pictures up in the background)
      if (!c) { c = document.createElement('canvas'); c.width = N; c.height = h; x = c.getContext('2d', { willReadFrequently: true }); }
      return S8.reduce(function (p, k) { return p.then(function () { x.drawImage(im, 0, k * h, N, h, 0, 0, N, h); var d = x.getImageData(0, 0, N, h).data, b = new Uint8Array(N * h), j; for (j = 0; j < b.length; j++) b[j] = d[j * 4]; up(i, k, b, h); return rest(); }); }, Promise.resolve()).then(function () { URL.revokeObjectURL(im.src); }); }); }
    r.initTexture(t); var one = function (i) { return fetch('assets/tex/signs' + i + (low ? '.low' : '') + '.webp?v=' + VERSION).then(function (q) { if (!q.ok) throw new Error('signs' + i); return q.blob(); }).then(function (B) {   // decoded in the background, a quarter at a time (every wait costs a frame, so as few as will do)
      var q = N / 4; return Promise.all([0, 1, 2, 3].map(function (k) { return createImageBitmap(B, 0, k * q, N, q, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); })).then(function (M) { t0 = performance.now(); return M.reduce(function (p, m, k) { return p.then(function () { up(i, k, m, q); m.close(); return k < 3 ? rest() : null; }); }, Promise.resolve()); }).catch(function () { return slow(i, B); });
    }); };
    return function (i) { return one(i).then(function () { r.state.activeTexture(gl.TEXTURE0); r.state.bindTexture(gl.TEXTURE_2D_ARRAY, r.properties.get(t).__webglTexture); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); r.state.unbindTexture(); U.tSigns.value = t; }); };   // (a sheet that isn't there yet is empty: plain boards)
  }
  function bytes(u) { return fetch(u).then(function (r) { if (!r.ok) throw new Error(u); return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); }); }
  S.data = function () { return bytes('assets/city/shops.bin?v=' + VERSION).then(read).catch(function (e) { console.warn('shops', e); }); };   // which shops there are: before the first tile
  // the lettering and the goods: after the title, plain boards until then. Each sheet is a job of its own, so that other parts' pictures come in between
  S.load = function () {
    var put = sheets(), one = function (i) { return function () { return put(i).catch(function (e) { console.warn('signs' + i, e); }); }; };
    for (var i = 1; i < 6; i++) RP.sys.later('signs' + i, one(i), 5 + i); RP.sys.later('goods', function () { return goods().catch(function (e) { console.warn('windows', e); }); }, 11); return one(0)();
  };

  // SoHo's iron fronts are built by hand (V.IRON, villages.js) and their plain buildings left out of the tiles, but which shops they have is in shops.bin all the
  // same. Each becomes a front of its tile again, without walls (wall: -1) and with `iron`: { n bays, e: the width of the end piers, d: which bays have doors, c: its paint,
  // gap: [[from, to], …] in metres from a: a real entrance, where no pane, sign, awning or table comes }.
  var irons = null;
  // one vacant shop is not to stand twice, once in its own house and once in the neighbour's that borrows its shops: a shop of the same tile and quarter moves in there
  function let_(D, f, s) {
    var L = []; list(D).forEach(function (q) { if (q.a[0] === f.a[0]) q.shops.forEach(function (e) { if (/^(boutique|clothes|shoes|furniture|gallery|cafe|cosmetics)$/.test(e.K.name)) L.push(e); }); }); if (!L.length) return s;
    return Object.assign({}, L[Math.floor(rnd(f.id, s.at + 7) * L.length)], { c: s.c });
  }
  function hand(t, D) {
    var V = RP.Villages; if (!V || !V.IRON) return;
    if (!irons) { irons = []; V.IRON.forEach(function (G, gi) { G.forEach(function (q) { q[8].forEach(function (v, i) { if (i % 2) return; var e = V.side(q[3], v), a = e[0], b = e[1]; irons.push({ x: a[0], z: a[1], x1: b[0], z1: b[1], H: q[4], n: q[8][i + 1], d: gi + i, c: q[7], g: q.g || 5, e: 0.42 }); }); }); }); (V.GRAND || []).forEach(function (o) { if (o.G && o.G.indexOf(o.r) < 0 || o.id && (RP.Landmarks.spared || []).indexOf(o.id) >= 0) return; irons.push({ x: o.a[0], z: o.a[1], x1: o.b[0], z1: o.b[1], H: o.H, n: o.n, d: o.d || 0, c: o.c, g: o.g || 5, e: o.e || 0.42, loft: o.loft, top: o.top, meat: o.meat, gap: o.gap, out: o.id ? 0.055 : 0 }); });   // (o.G: the list its house is in, which landmarks.js takes it out of when another part has made it; o.id: a building that was left out for a room you can walk into: the ordinary one stands there again, with its own shops)
      // two lists may have the same house (landmarks.js keeps the first of them): the same front counts once
      var seen = {}; irons = irons.filter(function (h) { var x = (h.x + h.x1) / 2, z = (h.z + h.z1) / 2, i, j, q; for (i = -1; i < 2; i++) for (j = -1; j < 2; j++) if ((q = seen[(Math.round(x) + i) + ',' + (Math.round(z) + j)]) && Math.hypot(q[0] - x, q[1] - z) < 1) return false; seen[Math.round(x) + ',' + Math.round(z)] = [x, z]; return true; });
    }
    irons.forEach(function (h) {
      var mx = (h.x + h.x1) / 2 - t.x0 - 128, mz = (h.z + h.z1) / 2 - t.z0 - 128, L = Math.hypot(h.x1 - h.x, h.z1 - h.z), f = null, best = 3; if (Math.abs(mx) > 200 || Math.abs(mz) > 200) return;
      list(D).forEach(function (q) { var d = Math.hypot(q.x - mx, q.z - mz) + Math.abs(q.L - L) * 0.5; if (d < best) { best = d; f = q; } });
      if (!f && Math.abs(mx) <= 128 && Math.abs(mz) <= 128 && !S.near([h.x, h.z], [h.x1, h.z1])) {   // the City's outline is cut up otherwise than the commission's: the shops of the nearest front on the same line, back to front, so two neighbours don't get the same one first
        best = 1e9; list(D).forEach(function (q) { var u = ((q.x - mx) * (h.x1 - h.x) + (q.z - mz) * (h.z1 - h.z)) / L, v = ((q.x - mx) * (h.z1 - h.z) - (q.z - mz) * (h.x1 - h.x)) / L; u = Math.abs(u); if (Math.abs(v) < 2.5 && u < (L + q.L) / 2 + 2 && u < best) { best = u; f = q; } });
        if (f) f = Object.assign({}, f, { id: f.id + 7777, shops: f.shops.slice().reverse().map(function (s) { var at = f.nc - s.at - s.c; if (s.K.name === 'empty') s = let_(D, f, s); return Object.assign({}, s, { at: at, c: s.c }); }) });
        else { list(D).some(function (q) { return q.shops.some(function (s) { return s.K.name === 'lobby' && (f = Object.assign({}, q, { id: Math.abs(Math.round(h.x * 7 + h.z * 13)) + 90000, nc: 1, ups: [], shops: [Object.assign({}, s, { at: 0, c: 1 })] })); }); }); }   // a back street, with no shops in the City's register: the lofts' own lobby and workroom behind the glass
      }
      if (!f || t.fronts.some(function (q) { return q.wall >= 0 && !q.house && q.id === f.id && Math.hypot(q.x + q.dx * q.L / 2 - mx, q.z + q.dz * q.L / 2 - mz) < 1.5; })) return;   // (the City's own building stands there still, with these shops on it)
      if (h.on && h.on !== t.k && RP.City.tiles[h.on]) return; h.on = t.k;   // (on the edge of two tiles, and both have a front there: one of them has it)
      if (f.shops.some(function (s) { return s.K.name === 'empty'; })) f = Object.assign({}, f, { shops: f.shops.map(function (s) { return s.K.name === 'empty' && rnd(f.id, s.at + 3) < 0.6 ? Object.assign({}, let_(D, f, s), { at: s.at }) : s; }) });   // (the register counts a shop as vacant for years: by now more than half are let)
      var dx = (h.x1 - h.x) / L, dz = (h.z1 - h.z) / L; t.fronts.push({ x: h.x - t.x0 - 128, z: h.z - t.z0 - 128, dx: dx, dz: dz, nx: -dz, nz: dx, L: L, gh: h.g, H: h.H, b: -1, si: 2, a: f.a, areas: f.a.map(function (c) { return c ? head.areas[c - 1] : ''; }), cw: L / f.nc, shops: f.shops, ups: [], id: f.id, wall: -1, n: 0, iron: { n: h.n, e: h.e, d: h.d, c: h.c, loft: h.loft, top: h.top, meat: h.meat, gap: h.gap, out: h.out } });
    });
  }

  // the front of the list that runs from a to b (its left and right end, seen from outside): { f, t: its tile's key }, or null
  S.near = function (a, b) {
    if (!tiles) return null; var x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2, L = Math.hypot(b[0] - a[0], b[1] - a[1]), i = Math.floor(x / 256), j = Math.floor(z / 256), best = 2.5, r = null, p, q, k;
    for (p = -1; p < 2; p++) for (q = -1; q < 2; q++) { k = (i + p) + '_' + (j + q); if (!tiles[k]) continue; var mx = x - (i + p) * 256 - 128, mz = z - (j + q) * 256 - 128; if (Math.abs(mx) > 200 || Math.abs(mz) > 200) continue; for (var F = list(tiles[k]), m = 0; m < F.length; m++) { var f = F[m], ax = f.x - mx, az = f.z - mz; if (ax > 2.5 || ax < -2.5 || az > 2.5 || az < -2.5) continue; var d = Math.sqrt(ax * ax + az * az) + Math.abs(f.L - L) * 0.5; if (d < best) { best = d; r = { f: f, t: k }; } } }
    return r;
  };
  // The same for the old houses (V.ROWS, villagehouse.js): they leave their street floor open, and it is put back here as a wall of the tile, V.G metres high, in one of
  // the places that the buildings taken out have left in the list of walls (all noughts). So it is a shopfront like any other: glass, goods, gate, lights, bullet holes.
  // And for the lofts, rows and office blocks made by hand whose street floor was bare glass (tools/shops/floors.py chose them, one by one or by their kind): the same
  // wall, just before the building's own.
  var floor = null;
  function floors() {
    if (floor || !head) return floor || []; floor = []; (head.floors || []).forEach(function (o) { var a = [o[0], o[1]], b = [o[2], o[3]], q = S.near(a, b); if (!q) return; var one = function (a, b, f) { floor.push({ r: ['', 0, 0, 0, o[5], 'grey'], a: a, b: b, f: f, t: q.t, g: o[4], front: false, tall: !!o[7] }); };
      if (!o[6]) return one(a, b, q.f);
      // o[6]: [[from, to], …] in metres from a, where the building keeps its own doors: the shops that would stand there are left out, the others stand in rows to either side
      var f = q.f, L = Math.hypot(b[0] - a[0], b[1] - a[1]), w = L / f.nc, run = [], k = 0, at = function (c) { return [a[0] + (b[0] - a[0]) * c / f.nc, a[1] + (b[1] - a[1]) * c / f.nc]; };
      var end = function () { var c = run[0] && run[0].at, n = 0; run.forEach(function (s) { n += s.c; if (/^(none|door|lobby|garage)$/.test(s.K.name) === false) k |= 1; }); if (n * w > 3.4 && k & 1) one(at(c), at(c + n), Object.assign({}, f, { id: f.id + 100000 * ((k >> 1) + 1), base: f.base + c, nc: n, ups: [], shops: run.map(function (s) { return Object.assign({}, s, { at: s.at - c }); }) })); k = (k >> 1) + 1 << 1; run = []; };
      f.shops.forEach(function (s) { if (o[6].some(function (g) { return s.at * w < g[1] && (s.at + s.c) * w > g[0]; })) end(); else run.push(s); }); end(); }); return floor;
  }
  function late(s) { return Object.assign({}, s, { hours: [Math.min(s.hours[0], 10), Math.max(s.hours[1], 24.5)] }); }   // Times Square's shops: open until past midnight, and no gates (the shader has the same hours)
  var BRICK = { red: 0, orange: 1, deep: 2, pink: 3, buff: 4, tan: 4, brown: 6, lime: 7, white: 7, cream: 7, grey: 5, dark: 2 };
  function houses(t, D, A, W, I, U, B) {
    var V = RP.Villages, w = 0, n = B.length / 32, has = {}; t.fronts.forEach(function (f) { has[f.id] = 1; });
    (V && V.realShops ? V.realShops() : []).concat(floors()).forEach(function (h) {
      if (h.t !== t.k || has[h.f.id]) return; has[h.f.id] = 1; while (w < n && (I[w * 16] || I[w * 16 + 1] || I[w * 16 + 2] || I[w * 16 + 3] || U[w * 16 + 13])) w++; if (w >= n) { console.warn('shops: no wall left for ' + h.r[0]); return; }
      var ox = t.x0 + 128, oz = t.z0 + 128, f = h.f, L = Math.hypot(h.b[0] - h.a[0], h.b[1] - h.a[1]), dx = (h.b[0] - h.a[0]) / L, dz = (h.b[1] - h.a[1]) / L, a = w * 16, e = w * 32, G = h.g || V.G, g = Math.round(G * 64), sd = Math.floor(rnd(f.id, 91) * 255);
      I[a] = Math.round((h.b[0] - ox) * 64); I[a + 1] = Math.round((h.b[1] - oz) * 64); I[a + 2] = Math.round((h.a[0] - ox) * 64); I[a + 3] = Math.round((h.a[1] - oz) * 64); U[a + 5] = U[a + 6] = U[a + 7] = g; U[a + 13] = Math.round(L * 64);
      B[e + 17] = BRICK[h.r[5]] || 0; B[e + 18] = sd; B[e + 19] = 128; B[e + 20] = 60; B[e + 21] = Math.round(G * 10); B[e + 22] = 1; B[e + 23] = 1 | 128; B[e + 29] = 3; B[e + 31] = sd ^ 85;   // (128 in 19: no scaffold)
      A[w * 2] = f.base + (h.tall ? 0.5 : 0); A[w * 2 + 1] = f.nc; W[w] = t.fronts.length;
      t.fronts.push({ x: h.a[0] - ox, z: h.a[1] - oz, dx: dx, dz: dz, nx: -dz, nz: dx, L: L, gh: G, H: h.r[4], b: 0, si: 0, a: f.a, areas: f.a.map(function (c) { return c ? head.areas[c - 1] : ''; }), cw: L / f.nc, shops: h.tall ? f.shops.map(late) : f.shops, ups: h.g ? [] : f.ups, id: f.id, wall: w, n: 1, house: true, tall: h.tall, cellar: L >= 5 && h.r[11] & 1 && h.r[1] * 10 % 3 < 1.6 && h.front }); w++;
    });
  }

  // ------------------------------------------------------------------ a tile's walls and their fronts
  S.tile = function (t) {
    if (!t.walls) return; var g = t.walls.geometry, B = t.wallBuf, n = B.byteLength / 32, A = new Float32Array(n * 2), I = new Int16Array(B), U16 = new Uint16Array(B), U8 = new Uint8Array(B), D = tiles && tiles[t.k], i, j; t.shopWall = null; t.fronts = [];
    if (D) {
      var G = {}, key = function (x, z) { return Math.round(x / 2) * 1000 + Math.round(z / 2); }; list(D).forEach(function (f) { var k = key(f.x, f.z); (G[k] = G[k] || []).push(f); }); var W = t.shopWall = new Int16Array(n).fill(-1);
      for (i = 0; i < n; i = j) {   // a run: from a wall at 0 to the next one at 0
        for (j = i + 1; j < n && U16[j * 16 + 12] > 0; j++); if (!(U8[i * 32 + 16 + 7] & 128) && !(U8[(j - 1) * 32 + 23] & 128)) continue; var a = i * 16, b = (j - 1) * 16, x0 = I[a] / 64, z0 = I[a + 1] / 64, x1 = I[b + 2] / 64, z1 = I[b + 3] / 64, x = (x0 + x1) / 2, z = (z0 + z1) / 2, L = U16[a + 13] / 64, f = null, best = 1.5, m, k, p, q;
        for (p = -1; p < 2; p++) for (q = -1; q < 2; q++) { m = G[key(x + p * 2, z + q * 2)]; if (m) for (k = 0; k < m.length; k++) { var d = Math.hypot(m[k].x - x, m[k].z - z) + Math.abs(m[k].L - L); if (d < best && !m[k].used) { best = d; f = m[k]; } } }
        if (!f) continue; var l = Math.hypot(x1 - x0, z1 - z0) || 1, dx = (x0 - x1) / l, dz = (z0 - z1) / l, o = { x: x1, z: z1, dx: dx, dz: dz, nx: -dz, nz: dx, L: L, gh: U8[i * 32 + 21] * 0.1, H: U16[a + 6] / 64, b: U8[i * 32 + 30], si: U8[i * 32 + 16], a: f.a, areas: f.a.map(function (c) { return c ? head.areas[c - 1] : ''; }), cw: L / f.nc, shops: f.shops, ups: f.ups, id: f.id, wall: i, n: j - i };
        for (k = i; k < j; k++) { A[k * 2] = f.base; A[k * 2 + 1] = U8[k * 32 + 23] & 128 ? f.nc : 0; W[k] = t.fronts.length; } t.fronts.push(o);
      }
    }
    if (D) { hand(t, D); houses(t, D, A, t.shopWall, I, U16, U8); }
    g.setAttribute('aShop', new T.InstancedBufferAttribute(A, 2));
  };
  S.init = function () { RP.City.on('tile', S.tile); };   // (before anything else that listens for tiles)
  S.of = function (t) { return t.fronts || []; };
  S.at = function (t, i) { return t.shopWall && t.shopWall[i] >= 0 ? t.fronts[t.shopWall[i]] : null; };
  // every lit shop of a tile: fn(front, shop, its left end x, z, its right end x, z, how white its light is, how strong)
  function lit(t, fn) {
    S.of(t).forEach(function (o) { o.shops.forEach(function (s) { var p = s.F.p[6]; if (!s.k || p & 4 || s.K.name === 'empty') return; var u = s.at * o.cw, x = t.x0 + 128 + o.x, z = t.z0 + 128 + o.z, v = u + s.c * o.cw; fn(o, s, x + o.dx * u, z + o.dz * u, x + o.dx * v, z + o.dz * v, s.K.disp > 11 && s.K.disp < 32 ? 0.85 : s.r > 0.5 ? 0.8 : 0.1, p & 16 ? 0.35 : p & 8 ? 0.7 : 1); }); });
  }
  // every shop's light on the sidewalk, for night.js: eight numbers each, in world metres
  S.lights = function (t) { var l = []; lit(t, function (o, s, x, z, u, v, w, k) { l.push(x, z, u, v, s.hours[0], s.hours[1], w, k); }); return l; };
  // and what a wet street mirrors of it (night.js): the same eight, then how high the glass begins and ends and the sign ends, a number of its own, and the colour of the sign
  S.mirror = function (t) {
    var l = [], q = {}, f = function (g, i, k) { return Math.pow((g + (i - g) * k) / 255, 2.2); };
    lit(t, function (o, s, x, z, u, v, w, k) { S.lay(o, s, q); var g = s.ground || s.ink, i = s.ink || g, m = s.style === 4 ? 0.85 : 0.35; l.push(x, z, u, v, s.hours[0], s.hours[1], w, k, q.kick || 0.3, q.sy0, q.sy1, s.r || 0, f(g[0], i[0], m), f(g[1], i[1], m), f(g[2], i[2], m), 0); }); return l;
  };
  S.open = function (s) { var h = RP.Clock ? RP.Clock.h : 15, o = s.hours[0], c = s.hours[1]; return h >= o && h < c || h + 24 >= o && h + 24 < c; };
  // the height of a shop's sign. Times Square's (o.tall; to the shader: half a cell more in aShop.x): street floors 5 to 9 m high, with big signs that are lit by day too
  S.signH = function (o, s) { return o.tall ? Math.max(1.3, Math.min(2.2, o.gh * 0.26)) : Math.min(s.signH, o.gh * 0.27); };
  // where the glass, the door and the sign of a shop are, as the shader below has them (metres from the shop's left end, heights from the street)
  S.lay = function (o, s, out) { var p = s.F.p, q = out || {}, w = s.c * o.cw; q.u = s.at * o.cw; q.w = w; q.pier = Math.min(p[0], w * 0.16); q.sy1 = o.gh - 0.18; q.signH = S.signH(o, s); q.sy0 = q.sy1 - q.signH; q.kick = p[2]; q.door = q.pier + 0.55 + s.door * Math.max(0, w - 2 * q.pier - 1.1); q.panes = Math.max(1, Math.floor((w - 2 * q.pier) / (p[3] * (o.tall ? 1.7 : 1)) + 0.3)); return q; };

  S.HOURS = 'float shopHours(float t, float o, float c){ t += 12.0; return max(step(o, t) * step(t, c), step(o, t - 24.0) * step(t - 24.0, c)); }';   // t: hours since noon, o c: opens and closes
  // the goods: 52 layers, cut out of one sheet (4 across) that is decoded in the background, a layer at a time
  function goods() {
    var low = RP.R.qname === 'low', w = low ? 256 : 512, h = w / 2, NG = 52, O = { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }, A = RP.Squeeze && RP.Squeeze.array(w, h, NG, 'a', { aniso: Math.min(4, RP.R.aniso || 1) });
    var sheet = function () { return fetch('assets/tex/windows' + (low ? '.low' : '') + '.webp?v=' + VERSION).then(function (q) { if (!q.ok) throw new Error('windows'); return q.blob(); }).then(function (B) { return createImageBitmap(B, O); }); }, each = function (all, one) { var p = Promise.resolve(), i; for (i = 0; i < NG; i += 4) p = p.then(function (i) { return Promise.all([0, 1, 2, 3].map(function (k) { return one(i + k); })); }.bind(null, i)); return p.then(function () { all.close(); }); };
    if (A) return sheet().then(function (all) { return each(all, function (i) { return createImageBitmap(all, i % 4 * w, (i >> 2) * h, w, h, O).then(function (m) { return A.lay(i, { bmp: m }); }); }); }).then(function () { U.tWin.value = A.tex; });   // (packed: a quarter of the room)
    var t = new T.DataArrayTexture(null, w, h, NG); t.format = T.RGBAFormat; t.type = T.UnsignedByteType; t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.ClampToEdgeWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = Math.min(4, RP.R.aniso || 1); t.source.dataReady = false; t.needsUpdate = true;
    var r = RP.R.renderer, gl = r.getContext(); r.initTexture(t);
    function bind() { r.state.activeTexture(gl.TEXTURE0); r.state.bindTexture(gl.TEXTURE_2D_ARRAY, r.properties.get(t).__webglTexture); }
    return sheet().then(function (all) {
      return each(all, function (i) { return createImageBitmap(all, i % 4 * w, (i >> 2) * h, w, h, O).then(function (m) { bind(); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, w, h, 1, gl.RGBA, gl.UNSIGNED_BYTE, m); r.state.unbindTexture(); m.close(); }); }).then(function () { bind(); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); r.state.unbindTexture(); U.tWin.value = t; });
    });
  }
  // the same few figures in other clothes: c a point of window picture `disp`, p where in it (up), h the window's dice. 24: gown, coat and bag, each dyed by itself; 23: only what has a strong colour
  S.DYE = ['vec3 dyeOf(float h){ h = fract(h * 7.13); return h < 0.16 ? vec3(0.03) : h < 0.30 ? vec3(0.55, 0.50, 0.42) : h < 0.42 ? vec3(0.40, 0.03, 0.04) : h < 0.55 ? vec3(0.03, 0.06, 0.20) : h < 0.67 ? vec3(0.05, 0.16, 0.09) : h < 0.78 ? vec3(0.42, 0.20, 0.06) : h < 0.89 ? vec3(0.62, 0.30, 0.34) : vec3(0.28, 0.33, 0.38); }',
    // which picture window n of a shop with dice h has: the two of clothes take turns with two more each, the jeweller's with three, so no two side by side are the same
    'float altOf(float disp, float h, float n){ if (disp == 26.0) { float j = mod(floor(fract(h * 3.7) * 4.0) + n, 4.0); return j < 0.5 ? disp : 48.0 + floor(j + 0.5); } if (disp != 23.0 && disp != 24.0) return disp; float m = mod(floor(fract(h * 3.7) * 3.0) + n, 3.0); return m < 0.5 ? disp : (disp > 23.5 ? 44.0 : 46.0) + floor(m + 0.5); }',
    'vec3 dye(vec3 c, vec2 p, float disp, float h){ float l = dot(c, vec3(0.3, 0.6, 0.1));',
    '  if (disp == 24.0) { if (p.x < 0.32) return mix(c, dyeOf(h) * clamp(l / 0.035, 0.35, 2.2), smoothstep(0.14, 0.07, l) * step(0.09, p.y) * step(p.y, 0.80)); if (p.x < 0.58) return mix(c, dyeOf(h + 0.37) * clamp(l / 0.62, 0.0, 1.3), smoothstep(0.92, 0.80, c.b / max(c.r, 0.01)) * smoothstep(0.12, 0.25, l) * step(0.33, p.y)); return mix(c, dyeOf(h + 0.71) * clamp(c.r / 0.32, 0.0, 1.8), smoothstep(2.0, 3.5, c.r / max(c.g, 0.005)) * step(0.05, c.r)); }',
    '  if (disp == 45.0 && p.x > 0.45 && p.x < 0.70 || disp == 47.0 && p.x < 0.57 && p.y < 0.28) return c; if (disp == 23.0 || disp > 44.5 && disp < 48.5) { float a = max(c.r, max(c.g, c.b)), s = (a - min(c.r, min(c.g, c.b))) / max(a, 0.01), k = fract(h * 5.77); return k < 0.34 ? c : mix(c, k < 0.67 ? c.gbr : c.brg, smoothstep(0.55, 0.75, s)); } return c; }'].join('\n');
  // what stands in the windows: a picture (3 m by 1.5) for each `display` of KINDS, on a plane WIN metres behind the glass, so it slides behind the frames as you walk by.
  // A window narrower than the picture shows a part of it, a wide one shows it again and again; either side of the door is a window of its own.
  S.WINDOW = [
    '        if (sB.w > 0.5 && !lob && !papered && shut * step(gate, 1.5) < 0.5) { float gz = tall ? 1.35 : 1.0, G3 = 3.0 * gz, wd = openF ? 0.10 : 0.42; vec2 g2 = q - v.xy / v.z * wd, seg = isDoor || openF ? vec2(pier, sw - pier) : g2.x < doorX ? vec2(pier, doorX - dw - 0.10) : vec2(doorX + dw + 0.10, sw - pier); float W = seg.y - seg.x, wn = max(1.0, floor(W / G3 + 0.4)), base = max(kick + 0.02, openF ? 0.12 : 0.34);',
    '          vec2 wp = vec2(W < G3 ? (g2.x - seg.x + (G3 - W) * floor(r2 * 2.99) * 0.5) / G3 : fract((g2.x - seg.x) / W * wn), (g2.y - base) / (1.5 * gz)); if (wn > 2.5 && h11(floor((g2.x - seg.x) / W * wn) * 3.7 + a1.w) < 0.38) wp.y = 2.0; vec2 wk = vec2(W < G3 ? 1.0 / G3 : wn / W, 0.66667 / gz); float inW2 = cov(g2.x, seg.x, seg.y, w.x) * step(0.55, W) * (1.0 - isD * (openF ? 0.0 : 1.0));',
    '          vec3 day = uSkyC * 0.42 + 0.02, lit = day + lc * mix(0.05, mix(0.34, 1.05, uHr.y), open) * (0.75 + 0.35 * clamp(wp.y, 0.0, 1.0)); if (g2.y < base) cGlass = mix(cGlass, mix(vec3(0.62, 0.60, 0.55), mix(cS, vec3(0.30, 0.20, 0.12), 0.6), step(0.5, r1)) * lit * (0.55 + 0.45 * smoothstep(0.0, base, g2.y)), inW2);',
    '          else if (wp.y < 1.0 && inW2 > 0.0 && !(sB.w == 26.0 && open < 0.5)) { float wi = floor((g2.x - seg.x) / W * wn), wd = altOf(sB.w, r2, wi); vec3 wq = vec3(clamp(wp.x, 0.002, 0.998), 1.0 - wp.y, wd - 1.0); vec2 da = dX * wk * vec2(1.0, -1.0), db = dY * wk * vec2(1.0, -1.0); vec4 gd = textureGrad(tWin, wq, da, db); float sh = near > 0.0 ? textureGrad(tWin, wq + vec3(-0.012, -0.02, 0.0), da * 5.0, db * 5.0).a : gd.a; cGlass *= 1.0 - 0.45 * sh * inW2; cGlass = mix(cGlass, dye(gd.rgb, wp, wd, r2 + 0.31 * wi) * lit, gd.a * inW2); } }'].join('\n');

  // is the glass gone here (js/scars.js)? p: the point on the glass, in the world
  S.GONE = 'uniform vec4 uGone[12]; uniform int uGoneN; float goneAt(vec3 p){ for (int i = 0; i < 12; i++) { if (i >= uGoneN) break; vec3 d = p - uGone[i].xyz; float h = floor(uGone[i].w); if (abs(d.y) < h * 0.01 && length(d.xz) < (uGone[i].w - h) * 10.0) return 1.0; } return 0.0; }';
  S.HEAD = [
    'uniform highp sampler2D tShop; uniform mediump sampler2DArray tSigns, tWin; flat varying vec2 vE;', S.GONE,
    'vec4 shopT(float i){ return floor(texelFetch(tShop, ivec2(int(mod(i, 1024.0)), int(i / 1024.0)), 0) * 255.0 + 0.5); }',
    // how far a point is inside a letter, in sheet points (64 to a sign's height); id: the sign, p: 0 to 1 across its cell and up
    'float letter(float id, vec2 p, vec2 dx, vec2 dy){ vec2 c = vec2(mod(id, 4.0), mod(floor(id * 0.25), 32.0)), k = vec2(0.25, -0.03125); p = clamp(p, vec2(0.004, 0.02), vec2(0.996, 0.98)); return (textureGrad(tSigns, vec3((c.x + p.x) * 0.25, (c.y + 1.0 - p.y) * 0.03125, floor(id / 128.0)), dx * k, dy * k).r - 0.5) * 18.0; }',
    'float icon(float id, vec2 p, vec2 dx, vec2 dy){ if (p.x < 0.0 || p.y < 0.0 || p.x > 1.0 || p.y > 1.0) return -9.0; vec2 k = vec2(0.0625, -0.0625); return (textureGrad(tSigns, vec3((mod(id, 16.0) + p.x) * 0.0625, 0.875 + (floor(id / 16.0) + 1.0 - p.y) * 0.0625, 5.0), dx * k, dy * k).r - 0.5) * 18.0; }',
    'DYES', 'HOURS'].join('\n').replace('DYES', S.DYE).replace('HOURS', S.HOURS);
  // at the top of the walls' main, once `ground` and `foot` are known
  S.FIND = 'bool shop = false; vec4 sA = vec4(0.0), sB = vec4(0.0); if (vE.y > 0.5 && foot && ground) { float ci = clamp(floor(u / L * vE.y), 0.0, vE.y - 1.0); sA = shopT(vE.x + ci); if (sA.z > sA.w) sA = vec4(sA.x, sA.y + 256.0, sA.wz); sB = shopT(SHOPROW * 1024.0 + (sA.x + sA.y * 256.0) * 8.0); shop = sB.x > 0.5; sA.z = ci - sA.z; }';

  S.GLSL = [
    '    float g = gh, sb = 0.0; bool side = L < 4.0;',
    '    if (shop) {',
    '      float q0 = SHOPROW * 1024.0 + (sA.x + sA.y * 256.0) * 8.0, cw = L / vE.y, sw = sA.w * cw, sx = u - sA.z * cw; vec4 a1 = shopT(q0 + 1.0), a2 = shopT(q0 + 2.0), a3 = shopT(q0 + 3.0), a4 = shopT(q0 + 4.0), a5 = shopT(q0 + 5.0), a6 = shopT(q0 + 6.0), a7 = shopT(q0 + 7.0);',
    '      int fl0 = int(sB.y), mb = int(a1.y); float sid = a1.x + float(mb & 7) * 256.0 - 1.0, mode = float((mb >> 3) & 7), sty = a1.z, r1 = a1.w / 255.0, r2 = h11(a1.w + 7.3), r3 = h11(a1.w + 3.1); bool small = (mb & 64) != 0, isDoor = (fl0 & 4) != 0, lob = (fl0 & 8) != 0, car = (fl0 & 16) != 0, papered = (fl0 & 128) != 0, openF = (fl0 & 1) != 0, ownC = a5.w < 99.5;',
    '      bool tall = fract(vE.x) > 0.25; if (tall && mode > 2.5) mode = 0.0; float pier = min(mod(a5.w, 100.0) * 0.01, sw * 0.16), signH = tall ? clamp(g * 0.26, 1.3, 2.2) : min(a4.w * 0.01, g * 0.27), sy1 = g - 0.18, sy0 = sy1 - signH, kick = a6.w * 0.01, trans = a7.y * 0.02, doorX = pier + 0.55 + a7.z / 255.0 * max(0.0, sw - 2.0 * pier - 1.1), inW = sw - 2.0 * pier, panes = max(1.0, floor(inW / (a7.x * (tall ? 0.068 : 0.04)) + 0.3)); if (trans > sy0 - 0.25) trans = 0.0;',
    '      vec3 cG = a2.rgb / 255.0, cI = a3.rgb / 255.0, c2 = a4.rgb / 255.0, cF = a6.rgb / 255.0, cS = ownC ? a5.rgb / 255.0 : vec3(0.0); cG *= cG; cI *= cI; c2 *= c2; cF *= cF; cS *= cS; if (!ownC) cS = cT * tS; else cS *= (0.78 + 0.26 * big) * mix(1.0, 0.75 + 0.25 * smoothstep(0.0, 0.9, y), age);',
    '      float open = tall ? shopHours(uHr.x, min(a3.w * 0.125, 10.0), max(a2.w * 0.125, 24.5)) : shopHours(uHr.x, a3.w * 0.125, a2.w * 0.125), gate = tall ? 0.0 : floor(a7.w / 64.0), ic = mod(a7.w, 64.0), lampK = max(uHr.y, tall ? 0.5 : 0.0) * mix(0.07, 1.0, open);',
    '      float inS = cov(sx, pier, sw - pier, w.x), below = cov(y, 0.0, sy0, w.y), dw = lob ? 1.0 : 0.5, dh = min(2.35, sy0 - 0.12);',
    '      vec3 front = cS; float metalF = 0.0, roughF = ownC ? 0.5 : fRough, fp = 1.0 - inS;',
    // the piers: the building's stone, or in a front of its own a pilaster with a base and a cap
    '      vec3 pc = ownC && pier > 0.2 ? cS : cT * tS * 0.95; { float e = min(sx, sw - sx); if ((fl0 & 32) != 0) { float f = cov(e, 0.05, pier - 0.03, w.x) * cov(y, 0.35, sy0 - 0.22, w.y), r = clamp((e - pier * 0.5) / (pier * 0.5), -1.0, 1.0); nt.x += (1.0 - inS) * f * r * 0.9 * sign(sw * 0.5 - sx); pc *= 1.0 - 0.45 * max(line(y, 0.35, 0.05, w.y), line(y, sy0 - 0.22, 0.06, w.y)); } else pc *= 1.0 - 0.35 * line(e, pier, 0.03, w.x); }',
    '      wall = mix(wall, pc, 1.0 - inS);',
    // ---- the sign
    '      float hS = signH * (small ? 0.97 : 0.90), my = (sy0 + sy1) * 0.5, inB = inS * cov(y, sy0, sy1, w.y), glow = 0.0; vec3 sg = cS * 0.9, em = vec3(0.0); float bw = 0.0;',
    '      if (mode == 4.0) { hS = 0.34; my = min(1.75, sy0 - 0.4); inB = 0.0; } else if (mode == 3.0) { hS = 0.36; my = 1.62; }',
    '      if (sid >= 0.0 && signH > 0.05) {',
    '        float ks = min(1.0, inW * (mode == 4.0 ? 0.84 : 0.95) / (hS * 7.6)), mx = sw * 0.5; vec2 k2 = vec2(1.0 / (hS * ks * 8.0), 1.0 / (hS * ks)); vec2 dA = vec2(dFdx(u), dFdx(y)), dB = vec2(dFdy(u), dFdy(y)), p = vec2(sx - mx, y - my) * k2 + 0.5; bool in1 = p.x > 0.0 && p.x < 1.0 && p.y > 0.0 && p.y < 1.0;',
    '        float px = hS * ks / 64.0, d = in1 ? letter(sid, p, dA * k2, dB * k2) * px : -1.0, far1 = smoothstep(0.035, 0.10, w.y), ink = mix(clamp(d / max(w.y, w.x) + 0.5, 0.0, 1.0), in1 ? 0.30 * step(abs(p.x - 0.5), 0.36) * step(abs(p.y - 0.55), 0.32) : 0.0, far1), low2 = small ? step(p.y, 0.29) : 0.0; vec3 ci = mix(cI, c2, low2);',
    '        float board = mode == 0.0 || mode == 3.0 ? inB : mode == 1.0 ? inB * cov(abs(sx - mx), -1.0, min(inW * 0.5, hS * ks * 4.0), w.x) : mode == 4.0 ? cov(abs(sx - mx), -1.0, hS * ks * 3.95, w.x) * cov(abs(y - my), -1.0, hS * ks * 0.72, w.y) : 0.0; bw = max(board, mode == 2.0 ? inB : 0.0); vec3 gr = mode == 2.0 ? cS : cG; float wear = 0.80 + 0.26 * big * (sty == 0.0 ? 1.0 : 0.5);',
    '        if (sty == 1.0) { float rim = max(cov(abs(y - my), signH * 0.5 - 0.045, 9.0, w.y), 0.0) * step(0.5, board); sg = mix(gr, ci, ink); em = sg * (0.10 + 1.25 * lampK); sg = mix(sg, vec3(0.42), rim * 0.8); em *= 1.0 - rim; roughF = mix(roughF, 0.25, board); }',
    '        else if (sty == 2.0) { vec2 po = v.xy / v.z * 0.075; po *= min(1.0, 0.028 / max(length(po), 1e-4)); float d2 = in1 ? letter(sid, p + po * k2, dA * k2, dB * k2) * px : -1.0, ret = clamp(d2 / max(w.y, w.x) + 0.5, 0.0, 1.0) * (1.0 - far1), sh = in1 ? smoothstep(-0.07, 0.01, letter(sid, p + vec2(0.0, 0.05) * k2, dA * k2, dB * k2) * px) : 0.0; sg = mix(gr * wear * (1.0 - 0.45 * sh * (1.0 - far1)), ci * 0.35, ret); sg = mix(sg, ci, ink); em = ci * ink * (0.06 + 1.9 * lampK) + ci * exp(min(d, 0.0) / 0.10) * 0.22 * lampK * float(in1); }',
    '        else if (sty == 3.0) { float ha = in1 ? exp(min(d, 0.0) / 0.055) : 0.0; sg = mix(gr * wear, ci, ink); em = mix(vec3(1.0, 0.86, 0.62), vec3(0.95, 0.97, 1.0), step(0.6, r2)) * ha * (1.0 - ink) * 0.85 * lampK; float m = max(ci.r, max(ci.g, ci.b)); if (m > 0.25) metalF = ink * 0.5; }',
    '        else if (sty == 4.0) { float tb = exp(-pow((d - 0.011) / max(0.0085, w.y * 0.5), 2.0)), gl = in1 ? exp(min(d, 0.0) / 0.07) : 0.0, on = mix(0.25, 1.0, open) * (0.30 + 0.70 * uHr.y); sg = mix(cG * 0.5, ci * 0.5, ink * 0.6); em = (ci * 2.6 + 0.25) * mix(tb, ink * 1.6, far1) * on + ci * gl * 0.30 * on; roughF = mix(roughF, 0.3, board); }',
    '        else if (sty == 5.0) { float ol = clamp((d + 0.012) / w.y + 0.5, 0.0, 1.0) * (1.0 - far1); sg = mix(cG * 0.8, vec3(0.02), ol); sg = mix(sg, vec3(0.80, 0.56, 0.20) * (0.72 + 0.4 * smoothstep(0.2, 0.9, p.y)), ink); metalF = ink * 0.85 * (1.0 - far1); roughF = mix(roughF, 0.22, board); em = sg * 0.16 * lampK; }',
    '        else { sg = mix(gr * wear, ci * (0.9 + 0.1 * big), ink * (1.0 - 0.25 * step(big, 0.45) * age)); em = sg * (mode == 2.0 ? 0.06 : 0.30) * lampK; }',
    '        if (mode == 0.0 || mode == 1.0) { float e = board * max(line(y, sy1, 0.05, w.y), line(y, sy0, 0.05, w.y)); sg = mix(sg, cF, min(e, 1.0) * 0.8); em *= 1.0 - e; }',
    '        if (mode == 1.0) { sg = mix(cS * 0.92, sg, board); em *= board; } if (mode == 3.0) bw = 0.0;',
    '      } else { sg = cS * 0.95; bw = inB; }',
    '      front = mix(front, sg, mode == 4.0 ? 0.0 : bw); if (ownC && (fl0 & 2) != 0) { float c = line(y, sy1 + 0.02, 0.10, w.y) + line(y, sy0 - 0.03, 0.06, w.y); front *= 1.0 - 0.3 * line(y, sy1 - 0.05, 0.03, w.y); nt.y += inS * c * 0.5; }',
    '      fEmi += em * (mode == 4.0 ? 0.0 : inS * bw);',
    // ---- the windows and the door, a hand's breadth back
    '      float dg = openF || car ? 0.05 : (fl0 & 2) != 0 ? 0.20 : 0.13; vec2 q = vec2(sx, y) - v.xy / v.z * dg; float top2 = sy0 - 0.08, isD = cov(q.x, doorX - dw, doorX + dw, w.x) * step(q.y, dh + 0.06), glz, fr;',
    '      float jamb = (1.0 - cov(q.x, pier, sw - pier, w.x)) * inS;',
    '      if (isDoor) { float ow = min(1.0, sw - 0.3), x0 = sw * 0.5; vec3 cDr = cS; wall = mix(wall, cT * tS * 0.9, 1.0); float op = cov(abs(sx - x0), -1.0, ow * 0.5, w.x) * cov(y, 0.0, min(2.75, g - 0.4), w.y); fr = max(1.0 - cov(abs(q.x - x0), -1.0, ow * 0.5 - 0.1, w.x), 1.0 - cov(q.y, 0.05, min(2.65, g - 0.5), w.y)); fr = max(fr, line(q.y, 2.12, 0.1, w.y)); glz = r1 < 0.5 ? cov(abs(q.x - x0), -1.0, 0.2, w.x) * cov(q.y, 1.0, 1.9, w.y) : cov(abs(q.x - x0), -1.0, 0.32, w.x) * cov(q.y, 0.35, 1.95, w.y); glz = max(glz, cov(abs(q.x - x0), -1.0, 0.36, w.x) * cov(q.y, 2.2, min(2.58, g - 0.55), w.y));',
    '        float hd = line(q.x, x0 + (r2 < 0.5 ? 0.38 : -0.38), 0.04, w.x) * line(q.y, 1.02, 0.12, w.y); front = mix(cDr * (0.8 + 0.2 * big), cT * tS * 0.6, max(jamb, 0.0)); front = mix(front, vec3(0.6, 0.52, 0.35), hd); inS = op; wGlass = glz * op * (1.0 - hd); wall = mix(wall, front, op); f0 = 0.06; fRough = mix(fRough, 0.45, op); nt *= 1.0 - op; fOcc *= mix(1.0, 0.6, op); cGlass = photo(vec2(clamp(q.x + 0.6, 0.05, 3.0), q.y), vec3(-v.x, -v.y, v.z), vec3(3.2, g, 6.0), 33.0, 1.0, vec3(1.0, 0.85, 0.62) * uHr.y * 0.6);',
    '        if (near > 0.0) { wall = over(wall, mark(vec2((sx - x0 - ow * 0.5 - 0.17) / 0.26 + 0.5, (y - 1.42) / 0.36 + 0.5), vec2(0.0, 3.0), 1.0, dX / 0.26, dY / 0.36), near); } }',
    '      else if (car) { float ox = cov(sx, pier, sw - pier, w.x), chev = step(0.5, fract((sx < sw * 0.5 ? sx + y : y - sx) / 0.5)); wall = mix(wall, mix(vec3(0.75, 0.52, 0.02), vec3(0.03), chev), (1.0 - ox) * step(y, 1.3)); wall = mix(wall, sg, bw); glz = ox * below; vec2 e2 = vec2(clamp(sx - pier, 0.02, inW - 0.02), clamp(y, 0.02, sy0)); float t2; vec3 rd = vec3(-v.x, -v.y, v.z), rs = vec3(inW, sy0 + 0.2, 16.0), hq = boxHit(e2, rd, rs, t2), hp = vec3(e2, 0.0) + rd * t2; bool cl = t2 == hq.y && rd.y > 0.0; float strip = cl ? step(abs(fract(hp.z / 4.0) - 0.5), 0.16) * step(abs(hp.x - inW * 0.5), 0.12) : 0.0;',
    '        vec3 cc = (t2 == hq.y ? (cl ? vec3(0.30) : vec3(0.16, 0.155, 0.15)) : mix(vec3(0.55, 0.42, 0.05), vec3(0.42, 0.42, 0.40), step(1.1, hp.y))); cGlass = cc * (uSkyC * 0.55 * exp(-hp.z * 0.5) + vec3(0.9, 0.95, 0.85) * 0.16) + strip * vec3(1.0, 1.0, 0.9) * 0.9; wall *= 1.0 - glz; fEmi += cGlass * glz; wGlass = 0.0; fRough = mix(fRough, 0.8, ox); fMetal *= 1.0 - ox; nt *= 1.0 - ox; }',
    '      else {',
    '        float gx = cov(q.x, pier + 0.05, sw - pier - 0.05, w.x), pw = inW / panes, tr2 = trans > 0.0 ? line(q.y, trans, 0.07, w.y) : 0.0; fr = max(grid(q.x - pier, pw, (fl0 & 2) != 0 ? 0.075 : 0.05, w.x) * step(1.5, panes), tr2); if (openF) fr = 0.0; if (trans > 0.0 && (fl0 & 2) != 0) fr = max(fr, grid(q.x - pier, pw * 0.5, 0.045, w.x) * step(trans, q.y));',
    '        glz = gx * cov(q.y, kick + 0.05, top2, w.y) * (1.0 - fr);',
    '        if (!openF) { float df = max(line(abs(q.x - doorX), dw, 0.08, w.x), line(q.y, dh, 0.08, w.y)) * step(abs(q.x - doorX), dw + 0.06) * step(q.y, dh + 0.06); if (lob) df = max(df, line(q.x, doorX, 0.09, w.x) * step(q.y, dh)); float dgl = cov(abs(q.x - doorX), lob ? 0.05 : -1.0, dw - 0.09, w.x) * cov(q.y, (fl0 & 2) != 0 ? 0.55 : 0.18, dh - 0.09, w.y); glz = mix(glz, dgl, isD) * (1.0 - df); fr = max(fr * (1.0 - isD), df); }',
    '        vec3 low3 = ownC ? cS * 0.92 : cF * 0.9 + cT * 0.1; if (kick > 0.1) { float pk = inS * cov(y, 0.0, kick, w.y) * (1.0 - isD), qx = abs(fract((sx - pier) / pw) - 0.5) * pw, rim = max(line(qx, pw * 0.5 - 0.11, 0.03, w.x) * cov(y, 0.10, kick - 0.10, w.y), (line(y, 0.10, 0.03, w.y) + line(y, kick - 0.10, 0.03, w.y)) * cov(qx, -1.0, pw * 0.5 - 0.11, w.x)); low3 *= 1.0 - 0.5 * pk * rim * ((fl0 & 2) != 0 ? 1.0 : 0.35); low3 *= 1.0 - 0.35 * smoothstep(0.3, 0.0, y); }',
    '        vec3 fra = mix(cF * (0.86 + 0.2 * big), low3, cov(y, -1.0, kick, w.y) * (1.0 - isD)); front = mix(front, fra, below * inS); front = mix(front, front * 0.45, jamb * below); metalF = mix(metalF, ownC && (fl0 & 2) != 0 ? 0.0 : 0.35, below * inS * (1.0 - cov(y, -1.0, kick, w.y)));',
    '        float hd = isD * line(abs(q.x - doorX), lob ? 0.12 : dw - 0.16, 0.035, w.x) * cov(q.y, 0.85, 1.4, w.y) * (lob ? 1.0 : step(0.0, (q.x - doorX) * (r3 < 0.5 ? 1.0 : -1.0))); front = mix(front, vec3(0.62, 0.61, 0.58), hd * near); glz *= 1.0 - hd * near;',
    // the gate that comes down at night: slats with paint on them, or a grille you see through
    '        float shut = gate > 0.5 && open < 0.5 ? 1.0 : 0.0; if (openF && open < 0.5) shut = 1.0; if (shut > 0.5) { float s = inS * step(y, sy0); if (gate < 1.5) { float sl = sin(y * 78.0) * smoothstep(0.05, 0.015, w.y); front = mix(front, (r1 < 0.6 ? vec3(0.25, 0.26, 0.26) : cS * 0.6 + 0.05) * (0.72 + 0.28 * sl) * (0.5 + 0.3 * big + 0.25 * streak) * (0.65 + 0.35 * smoothstep(0.0, 0.7, y)), s); if (near > 0.0 && r2 < 0.55 * age + 0.35) front = over(front, paint(vec2(sx - sw * (0.38 + 0.24 * r3), y - 1.45), min(2.1, sw * 0.7), h11(a1.w + 14.0), dX, dY), s * 0.92 * near * (0.88 + 0.12 * sl)); glz = 0.0; roughF = mix(roughF, 0.5, s); nt.y += s * 0.4 * cos(y * 78.0) * smoothstep(0.05, 0.015, w.y); }',
    '          else { float ba = max(grid(sx, 0.11, 0.012, w.x), grid(y + 0.05 * step(0.5, fract(sx / 0.22)), 0.16, 0.012, w.y)); front = mix(front, vec3(0.24), ba * s); glz *= 1.0 - ba; } }',
    // where the pane has been shot out nothing hangs on it any more: no papers, no letters, no tubes, no boards, and nothing mirrors
    '        float gone = uGoneN > 0 && !openF ? goneAt(cameraPosition + vFogDir * (1.0 + dg / max(0.05, v.z * length(vFogDir)))) : 0.0, nr = near * (1.0 - gone);',
    '        wGlass = glz * inS; f0 = 0.05 * (1.0 - gone);',
    '        vec3 lc = mix(vec3(1.0, 0.80, 0.55), vec3(0.94, 0.97, 1.0), step(0.5, sB.w > 11.5 && sB.w < 32.0 ? 0.6 : r2)), s3 = vec3(inW, g, lob ? 11.0 : 6.5 + 2.0 * r3); cGlass = photo(vec2(clamp(q.x - pier, 0.02, s3.x - 0.02), clamp(q.y, 0.02, g - 0.02)), vec3(-v.x, -v.y, v.z), s3, sB.z, r3 < 0.5 ? 1.0 : -1.0, lc * max(uHr.y, tall ? 0.4 : 0.0) * mix(0.10, 1.45, open));',
    '        if (papered) { float n1 = big, seam = grid(sx + 0.3 * r2, 0.92, 0.012, w.x); vec3 pp = r1 < 0.55 ? vec3(0.40, 0.27, 0.15) : r1 < 0.8 ? vec3(0.62, 0.62, 0.58) : vec3(0.10); cGlass = pp * (0.75 + 0.3 * n1) * (1.0 - 0.3 * seam) * (uSkyC * 0.30 + 0.02); if (mode == 4.0) cGlass = mix(cGlass, sg * (uSkyC * 0.32 + 0.03), bw); cGlass = mix(cGlass, vec3(0.02) * uSkyC, gone); }',
    '#ifdef SHOPWIN', 'SHOPWINDOW', '#endif',
    // on the glass: the trade's picture in white or gold, and OPEN in red and blue tubes
    '        if (nr > 0.0 && glz > 0.0 && !lob && !openF && !papered) { vec2 pi2 = vec2(q.x - doorX, q.y - 1.62) / 0.42 + 0.5; if (ic < 62.0 && r2 < 0.6) { float d = icon(ic, pi2, dX / 0.42, dY / 0.42) * 0.42 / 128.0, a = clamp(d / w.y + 0.5, 0.0, 1.0) * nr; cGlass = mix(cGlass, (r1 < 0.4 ? vec3(0.65, 0.46, 0.16) : vec3(0.72)) * (uSkyC * 0.35 + 0.05), a * 0.9); }',
    '          if (ownC && r3 < 0.26 && sw > 3.5) { float ox = doorX + (doorX < sw * 0.5 ? 1.0 : -1.0) * 1.25; vec2 po = vec2(q.x - ox, q.y - 1.95) / 0.52 + 0.5; float d = icon(28.0, po, dX / 0.52, dY / 0.52) * 0.52 / 128.0, tb = exp(-pow((d - 0.006) / max(0.006, w.y * 0.5), 2.0)), ov = abs(length((po - 0.5) * vec2(1.0, 1.7)) - 0.5) * 0.52, rg2 = exp(-pow(ov / max(0.008, w.y * 0.5), 2.0)); cGlass += (vec3(2.0, 0.10, 0.06) * tb + vec3(0.06, 0.20, 1.9) * rg2) * open * nr * (0.45 + 0.55 * uHr.y); } }',
    // papers on the inside of the glass (sB.x of 128 and more): a price in figures or the trade's picture under a band of colour, and lines of small print
    '        if (nr > 0.0 && glz > 0.0 && sB.x > 127.5 && !lob && !openF && !papered) { vec2 cs = vec2(0.46, 0.50), pq = vec2(q.x - pier, q.y - max(0.62, kick + 0.1)), pc2 = floor(pq / cs); float h = h11(pc2.x * 13.0 + pc2.y * 7.0 + a1.w * 1.7 + 5.0), h2 = h11(h * 91.0 + 3.0), h3 = h11(h * 57.0 + 9.0), hi = pc2.y == 2.0 ? 0.42 : pc2.y == 0.0 ? 0.30 : 0.18;',
    '          if (pc2.y >= 0.0 && pc2.y < 3.0 && !(isD > 0.5 && ic < 62.0 && r2 < 0.6) && h < hi * (0.7 + 0.8 * r3)) { vec2 ps = vec2(0.27 + 0.14 * h2, 0.30 + 0.14 * h3), pp = (pq - (pc2 + 0.5) * cs - vec2(h3 - 0.5, h2 - 0.5) * 0.05) / ps; pp += vec2(pp.y, -pp.x) * (h2 - 0.5) * 0.09; pp += 0.5; float pin = cov(pp.x, 0.0, 1.0, w.x / ps.x) * cov(pp.y, 0.0, 1.0, w.y / ps.y);',
    '            float hc = h11(h * 33.0 + 1.0); vec3 pa = hc < 0.38 ? vec3(0.78, 0.77, 0.73) : hc < 0.60 ? vec3(0.86, 0.68, 0.04) : hc < 0.72 ? vec3(0.80, 0.20, 0.02) : hc < 0.82 ? vec3(0.62, 0.03, 0.03) : hc < 0.92 ? vec3(0.40, 0.66, 0.06) : vec3(0.03, 0.13, 0.48), ik = hc > 0.72 && hc < 0.82 || hc > 0.92 ? vec3(0.85) : h2 < 0.5 ? vec3(0.55, 0.02, 0.02) : vec3(0.02);',
    '            float band = cov(pp.y, 0.80, 1.0, w.y / ps.y), txt = step(0.45, h11(floor(pp.x * 16.0) + floor(pp.y * 14.0) * 5.0 + h * 40.0)) * cov(pp.x, 0.10, 0.90, w.x / ps.x) * cov(fract(pp.y * 14.0), 0.25, 0.75, w.y / ps.y * 14.0) * cov(pp.y, 0.07, 0.28, w.y / ps.y); pa = mix(pa, ik, max(band, txt * 0.75)); vec2 bx = vec2(pp.x - 0.10, pp.y - 0.32) / vec2(0.80, 0.44);',
    '            if (bx.x > 0.0 && bx.x < 1.0 && bx.y > 0.0 && bx.y < 1.0) { if (h3 < 0.62) { float dn = floor(bx.x * 3.0), dg = dn < 0.5 ? 1.0 + floor(h2 * 8.99) : dn < 1.5 ? 9.0 : h > 0.12 ? 9.0 : 5.0; vec2 dp2 = vec2(fract(bx.x * 3.0), bx.y), kk = vec2(0.25 / (ps.x * 0.80 / 3.0), 0.33 / (ps.y * 0.44)); vec4 mk = mark(vec2((mod(dg, 4.0) + dp2.x) * 0.25, 1.0 - floor(dg / 4.0) * 0.33 - 0.33 * (1.0 - dp2.y)), vec2(3.0), 1.0, dX * kk, dY * kk); pa = mix(pa, ik, mk.a); pa = mix(pa, ik, cov(abs(bx.x - 0.333), -1.0, 0.032, w.x / ps.x * 1.25) * cov(bx.y, 0.08, 0.20, w.y / ps.y * 2.3)); }',
    '              else if (ic < 62.0) { float d = icon(ic, vec2((bx.x - 0.5) * 0.80 * ps.x / (0.44 * ps.y) + 0.5, bx.y), dX / (0.44 * ps.y), dY / (0.44 * ps.y)) * 0.44 * ps.y / 128.0; pa = mix(pa, ik, clamp(d / w.y + 0.5, 0.0, 1.0)); } }',
    '            cGlass = mix(cGlass, pa * (uSkyC * 0.34 + 0.02 + lc * uHr.y * open * 0.35), pin * nr); } }',
    '        fSun *= mix(1.0, sk > 0.0 ? cov(y, 0.0, sy0 - sn.y * sk * dg, w.y + 0.02) : 1.0, inS * step(y, sy0));',
    '        if (openF) { wGlass = 0.0; front *= 1.0 - glz; fEmi += cGlass * glz * inS; } if (hd * near > 0.01) roughF = mix(roughF, 0.3, hd);',
    '        wall = mix(wall, front, inS * cov(y, -1.0, sy1 + 0.10, w.y)); { float m = inS * cov(y, -1.0, sy1 + 0.10, w.y); fRough = mix(fRough, roughF, m); fMetal = mix(fMetal, metalF, m); if (ownC || y < sy0) nt *= 1.0 - m * 0.9; } fOcc *= mix(1.0, 0.8, inS * step(y, sy0)); }',
    // cast iron without a shop of ours: nearly all glass between slim round columns, over a low iron panel, a lit showroom behind it
    '    } else { bool iron = si == 2 && base == 2.0 && L > 2.4; if (iron) base = 3.0;',
    // a house with a stoop: its door and the tall windows of the parlour floor stand `rise` metres up, under them the basement's barred windows in rough stone
    '      float rise = (bf & 128) != 0 && base == 1.0 && (wf & 12) != 0 ? (si == 1 ? 1.55 : si == 22 ? 0.95 : 0.36) : 0.0, yS = y; bool under = rise > 0.0 && y < rise, parlour = rise > 0.8 && !under; if (under) g = rise; else { y -= rise; g -= rise; }',
    '      vec3 cB = base == 2.0 ? cT * 0.92 : parlour ? cW * 0.95 : base == 1.0 && si != 1 ? mix(cW, cT, step(0.5, h11(seed + 8.0))) : iron ? cT * 0.95 : base == 3.0 ? mix(cT, vec3(0.16, 0.16, 0.17), 0.6) : cW * 0.95;',
    '      float rg = base == 2.0 || (base == 1.0 && si != 1 && P3.x >= 4.0) ? max(grid(y, 0.56, 0.02, w.y), grid(u + fract(floor(y / 0.56) * 0.5) * 1.3, 1.3, 0.018, w.x) * (base == 2.0 ? 1.0 : 0.0)) : 0.0; if (under && rise > 0.8) rg = max(grid(y, 0.31, 0.03, w.y), grid(u + fract(floor(y / 0.31) * 0.5) * 0.9, 0.9, 0.025, w.x));',
    '      if (!parlour) wall = mix(wall, cB * (0.55 + 0.45 * tex) * (0.8 + 0.2 * big) * mix(1.0, 0.72 + 0.28 * smoothstep(0.0, 1.2, yS), age) * (1.0 - 0.55 * rg), base == 0.0 ? 0.0 : 1.0);',
    '      if (rg > 0.0 || !under && w.y < 0.06 && (base == 2.0 || (base == 1.0 && si != 1 && P3.x >= 4.0))) { float dj = (fract(y / 0.56 + 0.5) - 0.5) * 0.56; if (!under) nt.y += (cov(dj, -0.035, 0.0, w.y) - cov(dj, 0.0, 0.035, w.y)) * 0.8 * smoothstep(0.06, 0.03, w.y); }',   // the joint is a groove: its upper edge in shade, its lower lip in the light
    '      if (base == 5.0) { cB = cT * 0.95; }',
    '      float gb = base == 5.0 ? L : iron ? bw : base == 3.0 ? 3.1 : base == 4.0 ? 4.6 : base == 2.0 ? 3.3 : bw, ed = base == 1.0 || iron ? edge : 0.4, n = max(1.0, floor((L - 2.0 * ed) / gb + 0.5)), sw = (L - 2.0 * ed) / n, k = clamp(floor((u - ed) / sw), 0.0, n - 1.0), sx = u - ed - (k + 0.5) * sw, rk = h11(k * 7.0 + seed); bool main = (wf & 12) != 0 || base != 1.0 && face == 1, ends = si == 1 || si == 22 || h11(seed + 9.0) < 0.35; float dk = main ? floor(n * (base == 1.0 && ends ? (h11(seed + 1.0) < 0.5 ? 0.02 : 0.98) : 0.5)) : -9.0; bool door = abs(k - dk) < 0.5 && L > 3.5, none = under && (door || rise < 0.8); if (under) door = false;',
    '      float ow = iron ? sw - 0.36 : base == 3.0 ? sw - 0.3 : base == 4.0 ? min(3.4, sw - 0.8) : base == 2.0 ? min(2.1, sw - 0.9) : min(1.05, sw - 0.6), oh = iron ? g - 1.0 : base == 3.0 ? g - 0.55 : base == 4.0 ? min(3.4, g - 0.6) : base == 2.0 ? min(3.0, g - 0.75) : parlour ? min(2.3, g - 0.8) : under ? rise - 0.5 : 1.75, os = iron ? 0.45 : base == 3.0 ? 0.12 : base == 4.0 ? (rk < 0.5 ? 0.0 : 1.2) : base == 2.0 ? 0.55 : parlour ? 0.5 : under ? 0.22 : max(0.9, g - oh - 0.7), dp = base == 3.0 ? 0.35 : 0.22;',
    '      if (base == 5.0) { door = false; ow = min(3.8, sw - 1.6); oh = min(3.9, g - 0.5); os = 0.0; dp = 0.35; }',
    '      if (door) { os = 0.0; ow = base == 1.0 ? 1.25 : base == 4.0 ? ow : min(2.4, sw - 0.5); oh = min(base == 1.0 ? 2.75 : 2.9, g - os - 0.35); dp = 0.4; }',
    // what is fixed to the wall between the openings, and what is painted and pasted on it
    '      if (near > 0.0 && y < 3.4 && base != 3.0 && rise == 0.0) { float gap = sx - 0.5 * sw * sign(sx), hs = h11(k * 3.0 + step(0.0, sx) + seed + 21.0); bool rough2 = base == 4.0 || base == 0.0 || si == 0 || si == 18;',   // gap: from the middle of the pier
    '        if (rough2 && y < 2.6) { float c9 = floor(u / 5.5), t9 = h11(c9 * 5.0 + seed + 40.0); if (t9 < 0.5 * age) { vec4 g = paint(vec2(u - (c9 + 0.2 + 0.6 * h11(c9 + 31.0)) * 5.5, y - 1.0 - 0.5 * t9), 1.1 + 1.0 * h11(c9 + seed + 3.0), h11(c9 + seed + 44.0), dX, dY); g.rgb *= 0.35 + 0.5 * tex; wall = over(wall, g, 0.8 * near); } else if (t9 > 0.90) { float n3 = floor((u - c9 * 5.5) / 0.72); if (n3 < 5.0) wall = over(wall, mark(vec2((fract((u - c9 * 5.5) / 0.72) - 0.5) * 0.72 + 0.5, y - 0.75), vec2(floor(h11(n3 + c9) * 2.999), 2.0), 1.0, dX, dY), near); } }',
    '        if (sw - (base == 1.0 ? 1.05 : 2.1) > 0.55) { if (door && gap < 0.0 == (h11(seed + 6.0) < 0.5) && base != 4.0) wall = over(wall, mark((vec2((sx - sign(sx) * ((base == 1.0 ? 1.25 : min(2.4, sw - 0.5)) * 0.5 + 0.34)), y - 1.45)) / 0.62 + 0.5, vec2(0.0, 3.0), 1.0, dX / 0.62, dY / 0.62), near);',
    '          else if (hs < 0.07 && L > 9.0) wall = over(wall, mark((vec2(gap, y - 0.75)) / 0.8 + 0.5, vec2(2.0, 3.0), 1.0, dX / 0.8, dY / 0.8), near); } }',
    '      if (L > 2.4 && !none && (door || (base != 0.0 || rk < 0.6))) {',
    '        float inO = cov(sx, -ow * 0.5, ow * 0.5, w.x) * cov(y, os, os + oh, w.y); vec2 q = vec2(sx, y) - v.xy / v.z * dp; float inP = cov(q.x, -ow * 0.5, ow * 0.5, w.x) * cov(q.y, os, os + oh, w.y);',
    '        float tr = cov(sx, -ow * 0.5 - 0.16, ow * 0.5 + 0.16, w.x) * cov(y, os - 0.1, os + oh + 0.24, w.y) * (1.0 - inO); if (base < 3.0) wall = mix(wall, cT * tS, tr);',
    '        if (door && parlour) { float hd = cov(abs(sx), ow * 0.5, ow * 0.5 + 0.3, w.x) * cov(y, 0.0, oh + 0.16, w.y), cap = cov(abs(sx), -1.0, ow * 0.5 + 0.46, w.x), ho = cap * cov(y, oh + 0.16, oh + 0.46, w.y); wall = mix(wall, cT * tS * (1.0 - 0.3 * line(abs(sx), ow * 0.5 + 0.15, 0.05, w.x)), hd); wall = mix(wall, cT * tS * 1.05, ho); nt.y += ho * (cov(y, oh + 0.34, oh + 0.46, w.y) * 1.2 - cov(y, oh + 0.16, oh + 0.26, w.y) * 1.2); fSun *= 1.0 - cap * cov(y, oh + 0.16 - 0.5 * sn.y * sk, oh + 0.16, w.y) * 0.8 * step(0.02, sn.z); }',   // pilasters and a hood on brackets
    '        if (inO > 0.001) { vec3 cF = cD * 0.9; float f = 1.0, gz; vec2 g2 = vec2(q.x + ow * 0.5, q.y - os);',
    '          if (base == 5.0) { float pw = ow / 4.0, px = abs(fract(g2.x / pw) - 0.5) * pw, py = abs(fract(g2.y / 0.62) - 0.5) * 0.62, lights = cov(px, -1.0, pw * 0.5 - 0.09, w.x) * cov(g2.y, 1.86 + 0.08, 2.48 - 0.08, w.y); cF = vec3(0.42, 0.030, 0.022) * (0.8 + 0.2 * big) * (1.0 - 0.35 * max(line(px, pw * 0.5, 0.03, w.x), line(py, 0.31, 0.03, w.y))); f = 1.0 - lights; }',
    '          else if (base == 4.0 && (door || rk < 0.5)) { cF = mix(vec3(0.32, 0.33, 0.33), mix(vec3(0.10, 0.20, 0.16), vec3(0.24, 0.10, 0.08), h11(rk * 9.0)), step(0.45, rk + 0.3)) * (0.75 + 0.25 * sin(q.y * 60.0) * smoothstep(0.06, 0.02, w.y)) * (0.75 + 0.25 * big); }',
    '          else if (door) { float half2 = ow > 1.6 ? 1.0 : 0.0; f = max(1.0 - cov(g2.x, 0.12, ow - 0.12, w.x), 1.0 - cov(g2.y, 0.35, oh - 0.12, w.y)); f = max(f, line(g2.y, 2.2, 0.1, w.y)); if (half2 > 0.5) f = max(f, line(g2.x, ow * 0.5, 0.16, w.x)); cF = base == 1.0 ? mix(vec3(0.10, 0.035, 0.025), mix(vec3(0.03, 0.05, 0.045), vec3(0.16, 0.08, 0.035), h11(seed + 4.0)), h11(seed + 5.0)) : cD; if (base == 1.0) f = max(f, 1.0 - cov(g2.x, 0.3, ow - 0.3, w.x) * max(cov(g2.y, 1.1, 2.0, w.y), cov(g2.y, 2.3, oh - 0.14, w.y))); }',
    '          else { vec2 pn = base == 3.0 ? vec2(2.0, 1.0) : base == 2.0 ? vec2(3.0, 3.0) : vec2(1.0, 2.0); f = max(1.0 - cov(g2.x, 0.06, ow - 0.06, w.x), 1.0 - cov(g2.y, 0.06, oh - 0.06, w.y)); f = max(f, max(grid(g2.x, ow / pn.x, 0.05, w.x) * step(1.5, pn.x), grid(g2.y, oh / pn.y, 0.05, w.y) * step(1.5, pn.y))); if (base == 1.0 && !parlour) f = max(f, grid(q.x, 0.13, 0.016, w.x) * 0.9); }',
    '          gz = (1.0 - f) * inP; wall = mix(wall, mix(cB * 0.7, cF, inP), inO); wGlass = gz * inO; fRough = mix(fRough, 0.45, inO); nt *= 1.0 - inO; fOcc *= mix(1.0, 0.6, inO); fSun = mix(fSun, sk > 0.0 ? cov(q.y + sn.y * sk * dp, os, os + oh, w.y + 0.02) * cov(q.x + sn.x * sk * dp, -ow * 0.5, ow * 0.5, w.x + 0.02) : 0.0, inO);',
    '          float wide = base == 3.0 ? sw * 3.0 : 4.0; vec3 li = vec3(1.0, 0.86, 0.66) * uHr.y * (base == 1.0 ? step(rk, uHr.z) * 0.9 : base == 4.0 ? 0.25 : 0.5) + (base == 2.0 || base == 3.0 ? vec3(1.0, 0.88, 0.70) * (iron ? 0.30 : 0.20) : vec3(0.0)); wide = max(wide, sw); float rx = base == 3.0 ? mod(u - ed, wide) : base == 2.0 ? mod(k, 2.0) * sw + q.x + sw * 0.5 : clamp(q.x + 2.0, 0.05, 3.95); if (base == 2.0) wide = sw * 2.0; cGlass = photo(vec2(clamp(rx, 0.02, wide - 0.02), under ? clamp(q.y + 0.8, 0.02, 2.5) : clamp(q.y, 0.02, g - 0.02)), vec3(-v.x, -v.y, v.z), vec3(wide, under ? 2.6 : g, base == 1.0 ? 4.5 : 8.0), base == 1.0 ? 20.0 + floor(h11(seed + 2.2) * 11.99) : iron ? (h11(seed + 3.1) < 0.4 ? 16.0 : h11(seed + 3.1) < 0.7 ? 11.0 : 13.0) : 32.0 + floor(h11(seed + 3.1) * 3.99), 1.0, li); f0 = 0.07; }',
    '        if (door && near > 0.0 && base != 4.0) { float nd = 2.0 + floor(h11(seed + 60.0) * 1.7), m = floor(100.0 + 899.0 * h11(seed + 61.0)), dx = sx / 0.17 + nd * 0.5, d = floor(dx); if (d >= 0.0 && d < nd) { float dg = mod(floor(m / pow(10.0, nd - 1.0 - d) + 0.01), 10.0); if (d < 0.5) dg = max(dg, 1.0); vec2 p = vec2(fract(dx), (y - os - oh + 0.44) / 0.24), c = vec2(mod(dg, 4.0) * 0.25, floor(dg / 4.0) * 0.33); if (p.y > 0.0 && p.y < 1.0) { vec2 kk = vec2(0.25 / 0.17, 0.33 / 0.24); vec4 mk = mark(vec2(c.x + p.x * 0.25, 1.0 - c.y - 0.33 * (1.0 - p.y)), vec2(3.0), 1.0, dX * kk, dY * kk) * near; wall = over(wall, mk, 1.0); wGlass *= 1.0 - mk.a; } } }',
    '      }',
    '      if (iron && w.x < 0.16) { float px = sx - sign(sx) * sw * 0.5, ye = os + oh, cp = max(cov(y, ye - 0.22, ye, w.y), cov(y, 0.0, os, w.y)), ra = 0.13 * (1.0 + 0.3 * cp), on = cov(px, -ra, ra, w.x) * cov(y, 0.0, ye, w.y), t = clamp(px / 0.13, -1.0, 1.0); wall = mix(wall, cT * tS, on); wall *= 1.0 - on * 0.45 * max(line(y, os, 0.04, w.y), line(y, ye - 0.22, 0.03, w.y)); wGlass *= 1.0 - on; nt.x = mix(nt.x, smoothstep(0.16, 0.05, w.x) * t / sqrt(max(1.0 - t * t, 0.10)), on * (1.0 - cp)); }',
    '      y = yS; if (rise > 0.0) { float b = cov(y, rise - 0.02, rise + 0.14, w.y); wall = mix(wall, cT * tS, b); nt.y += b * (cov(y, rise + 0.08, rise + 0.14, w.y) - cov(y, rise - 0.02, rise + 0.04, w.y)); wGlass *= 1.0 - b; fSun *= 1.0 - cov(y, rise - 0.02 - 0.08 * sn.y * sk, rise - 0.02, w.y) * 0.7 * step(0.02, sn.z); }',   // the line between basement and house
    '    }'
  ].join('\n');
})();
