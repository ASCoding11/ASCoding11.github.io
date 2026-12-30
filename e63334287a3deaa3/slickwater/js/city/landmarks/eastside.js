/*
 * The East Side from 14th to 42nd Street (list `eastside`, see MANHATTAN.md): the bigger buildings between the famous ones, each known by its address. ONE LINE EACH in T:
 *
 *   id: 'skin colour rhythm | foot height | what else'
 *     skin    k brick with windows in groups · p stone or concrete panels with holes · g glass from edge to edge · b bands of windows · v piers that run up · d windows deep in a concrete grid · o the open decks of a garage
 *              l a loft building (O.loft): rhythm is one letter, W wide windows in threes · S pairs · V dark panels between the floors · N narrow bays that run up · F steel sash; words beaux round gothic plain say which kind, trim= its stone
 *     colour  a name in C, or a hex number
 *     rhythm  (k, p) the windows of a front from its corner to its middle, the other half mirrored: W wide · D a pair · S one sash · T three small-paned · N floor to ceiling · B a bathroom's
 *     foot    a name in FEET and its height in metres
 *     else    words apart by spaces, NAME or NAME=value (see HOW): bal=we:.2,.8  balconies on the west and east front at a fifth and four fifths of its width
 *
 * Outline, floors and street fronts are the City's (RP.EastData, eastsidedata.js, made by tools/landmarks/eastside/build.py): the number of floors is the one in its records, so the windows
 * count right. Shops are the ones shops.bin has there: E.shopRow and V.GRAND, as Midtown East's towers do it. What was judged from memory stands in credits/eastside.md.
 * What a line can't say is added by hand in eastside-own.js: O.more[id] = { shell, detail }, drawn after the line's own.
 *     more words: blank  no windows in the foot · bare  no other stone in it either · noshops · on=ns:b  another skin on these fronts · above=15  glass storeys on top of the old house from that height · f=24  so many floors · old fresh office flats  what the year or the skin would not tell
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, E = L.E, V = RP.Villages, DATA = RP.EastData, PI = Math.PI, P0 = { plain: true }, PU = { plain: true, under: true }, O = RP.East = { made: {}, more: {} };

  // ------------------------------------------------------------------ colours and skins
  var C = { red: ['brick', '#75503f'], deep: ['brick', '#5c433b'], rust: ['brick', '#845944'], brown: ['brick', '#58473d'], tan: ['brickbuff', '#94816a'], buff: ['brickbuff', '#a8987c'], beige: ['brickbuff', '#b0a48f'], pink: ['brickbuff', '#a08478'], white: ['brickbuff', '#c4c1b8'], grey: ['brickbuff', '#8b8a86'], dark: ['brickbuff', '#4b4a49'],
    gold: ['brickbuff', '#a98c5c'], maroon: ['brick', '#4e322b'], salmon: ['brick', '#94674f'], sand: ['brickbuff', '#9f8a68'], lime: ['stone', '#b9ae9a'], rough: ['stone', '#a39678'], ash: ['stone', '#a8a294'], terra: ['stucco', '#c6c1b3'], stonebrown: ['stone', '#665248'], pale: ['stone', '#cbc6ba'], conc: ['concrete', '#a39c90'], cream: ['stucco', '#c0b69f'], lilac: ['stucco', '#98908f'], mulb: ['brick', '#634548'] };
  // (what each window of a rhythm is: how wide its bay, its opening, how high it sits, panes; two last: panes across and up)
  var W = { W: [3.9, 2.75, 1.55, 0.82, 3, 0.07], D: [3.1, 1.95, 1.65, 0.8, 2, 0.12], S: [2.35, 1.1, 1.7, 0.78, 1, 0.1], T: [3.7, 2.55, 1.7, 0.75, 3, 0.09], N: [3.5, 2.75, 2.35, 0.3, 2, 0.07], B: [1.7, 0.62, 1.05, 1.35, 1, 0.1], P: [3, 0, 0, 0, 1, 0] }, have = {};
  function tone(c) { return C[c] || ['brickbuff', c]; }
  // the style for one kind of window in one brick, made once: old houses have sashes with small frames, those since the war sheets of glass in metal
  O.win = function (c, t, age) {
    var n = 'es_' + c.replace('#', '') + '_' + t + age; if (have[n]) return n; have[n] = 1; var q = tone(c), w = W[t], old = age === 'o', pale = /white|pale|cream|beige/.test(c);
    if (t === 'P') return S(n, { kind: 0, tex: q[0], wall: q[1], rough: 0.88, jh: q[0] === 'stone' ? 0.8 : 0, jw: q[0] === 'stone' ? 1.4 : 0 });
    return S(n, { kind: 1, bay: w[0], fh: 3, w: w[1], h: w[2], sill: w[3], n: w[4], mw: w[5], dep: old ? 0.22 : 0.13, px: 1, py: old && t !== 'N' ? 2 : 1, fr: old ? 0.05 : 0.045, tex: q[0], wall: q[1], mu: old ? pale ? '#4b4a45' : '#b9b3a4' : age === 'n' ? '#2f3436' : pale ? '#6f7577' : '#8d9294', bl: 0.5, lit: 0.9, e: 0, rough: c === 'white' ? 0.5 : 0.88, jh: q[0] === 'stone' ? 0.8 : 0, jw: q[0] === 'stone' ? 1.4 : 0 });
  };
  var KIN = {
    g: { bay: 1.5, fh: 3.85, w: 1.45, h: 3.6, sill: 0.14, dep: 0.04, fr: 0.03, tex: 'stucco', f0: 0.2, bl: 0.12, metal: 0.4, rough: 0.3, grit: 0.12, lit: 0.8 }, b: { bay: 1.5, fh: 3.7, w: 1.5, h: 1.95, sill: 0.95, mw: 0.06, dep: 0.08, fr: 0.04, tex: 'stucco', f0: 0.13, bl: 0.3, rough: 0.5, grit: 0.4, lit: 0.9 },
    v: { bay: 1.5, fh: 3.7, w: 1.12, h: 2.5, sill: 0.75, dep: 0.26, span: 1, fr: 0.03, tex: 'stucco', f0: 0.15, bl: 0.25, metal: 0.25, rough: 0.45, grit: 0.3, lit: 0.9 }, d: { bay: 2.7, fh: 3.75, w: 1.95, h: 2.3, sill: 0.75, dep: 0.8, tex: 'concrete', bl: 0.25, grit: 0.7 },
    o: { bay: 5.4, fh: 3, w: 5.05, h: 1.55, sill: 1.15, dep: 0.5, px: 1, py: 1, fr: 0.01, tex: 'concrete', gl: '#1c1d1d', bl: 0, f0: 0.01, rough: 0.95, lit: 0, grit: 0.8 }
  };
  S('esAdd', Object.assign({ kind: 1, n: 1, px: 1, py: 1, e: 0.3, wall: '#7b868b', mu: '#59646a', gl: '#c4d2d8' }, KIN.g));   // (above=15: glass storeys put on top of an old house, from that height)
  // ------------------------------------------------------------------ the foot: what the lowest floors are made of
  var foot = { kind: 1, bay: 4.4, fh: 4.6, w: 3.2, h: 3.1, sill: 0.75, n: 2, mw: 0.08, dep: 0.25, px: 1, py: 1, fr: 0.06, bl: 0.25, e: 0.6, lit: 2, f0: 0.08 };
  S('esfGran', Object.assign({}, foot, { tex: 'stone', wall: '#6d5a53', mu: '#8d9294', jw: 1.6, jh: 0.9, rough: 0.35, grit: 0.4 })); S('esfBlack', { wall: '#2b2b2d', mu: '#a7acad' }, 'esfGran'); S('esfGrey', { wall: '#8c8b88', mu: '#4a4e50' }, 'esfGran'); S('esfMarb', { wall: '#c5c1b8', mu: '#77797a' }, 'esfGran');
  S('esfLime', { kind: 1, bay: 3.3, fh: 4, w: 1.5, h: 2.35, sill: 0.95, n: 1, dep: 0.35, px: 1, py: 2, fr: 0.06, tex: 'stone', wall: '#b5aa95', mu: '#3f403c', jw: 1.3, jh: 0.62, bl: 0.4, e: 0.8, lit: 1.3 }); S('esfArch', { kind: 5, bay: 4.6, fh: 8, w: 3, h: 6.4, sill: 0.6, px: 3, py: 4, bl: 0, lit: 3 }, 'esfLime');
  S('esfRust', { jh: 0.5, jw: 0, wall: '#a4977f' }, 'esfLime'); S('esfGlass', { kind: 1, bay: 2.4, fh: 4.8, w: 2.34, h: 4.5, sill: 0.15, n: 1, dep: 0.06, px: 1, py: 1, fr: 0.05, tex: 'stucco', wall: '#5b6163', mu: '#7c8486', bl: 0, e: 0, lit: 3, f0: 0.09, grit: 0.2, rough: 0.4 }); S('esfIron', { kind: 1, bay: 4.6, fh: 4.6, w: 4.1, h: 3.7, sill: 0.5, n: 3, mw: 0.12, dep: 0.25, px: 1, py: 2, fr: 0.05, tex: 'stucco', wall: '#3c4340', mu: '#59615d', bl: 0.1, e: 0.4, lit: 2, rough: 0.6, grit: 0.4 });
  S('esfShow', { kind: 1, bay: 5.4, fh: 5.4, w: 4.35, h: 4.1, sill: 0.55, n: 1, dep: 0.45, px: 3, py: 2, fr: 0.05, bl: 0, lit: 3 }, 'esfLime');   // (a loft's street floor: stone piers, show windows between)
  ['Gran', 'Black', 'Grey', 'Marb', 'Lime', 'Arch', 'Rust', 'Glass', 'Iron', 'Show'].forEach(function (n) { S('esf' + n + 'P', { kind: 0 }, 'esf' + n); });
  S('esRail', { kind: 0, tex: 'stucco', wall: '#97968f', rough: 0.45, metal: 0.4, grit: 0.3 }); S('esRailG', { wall: '#9fb4b8', rough: 0.15, metal: 0.2, grit: 0.05 }, 'esRail'); S('esRailB', { wall: '#3a3d3e' }, 'esRail'); S('esSlab', { kind: 0, tex: 'concrete', wall: '#a7a296', rough: 0.85 }); S('esLouv', { kind: 2, bay: 0, fh: 0.24, h: 0.06, mw: 0, wall: '#6d7374', sp: '#363a3b', tex: 'stucco', grit: 0.6, e: 0, rough: 0.6 });
  S('esStone', { kind: 0, tex: 'stone', wall: '#b9ae99', rough: 0.85 }); S('esTerra', { kind: 0, tex: 'stucco', wall: '#c9c0aa', rough: 0.6, grit: 0.6 }); S('esStripe', { kind: 0, tex: 'stucco', wall: '#8a5a3a', rough: 0.6 }); S('esCopper', { kind: 0, tex: 'stucco', wall: '#6b8c7d', rough: 0.7, grit: 0.8 }); S('esLeaf', { leaf: 1, kind: 0, tex: 'lawn', wall: '#41562b', rough: 0.95 }); S('esAC', { kind: 0, tex: 'stucco', wall: '#a9a9a2', rough: 0.6, grit: 0.7 }); S('esBronze', { kind: 0, tex: 'stucco', wall: '#5a4632', metal: 0.5, rough: 0.4, grit: 0.3 }); S('esGate', { kind: 0, tex: 'stucco', wall: '#41474a', rough: 0.55 }); S('esTank', { kind: 0, tex: 'stucco', wall: '#6a5440', rough: 0.9 }); S('esRed', { kind: 0, tex: 'stucco', wall: '#8c2f27', rough: 0.6, grit: 0.3 });

  // ------------------------------------------------------------------ the lofts (skin l): the store and loft buildings of about 1890 to 1930. Toward the streets a stone floor over the foot, a plain
  // shaft of wide windows between piers, a top floor or two with arches, a cornice; toward the neighbours brick with a window here and there. Looks el_<colour> + a letter
  O.loftset = function (c) {
    var n = 'el_' + c.replace('#', ''); if (have[n]) return n; have[n] = 1; var q = tone(c), w = q[1], st = q[0] === 'stone', dark = parseInt(w.slice(1, 3), 16) < 140;
    S(n, { kind: 1, bay: 5.4, fh: 4, w: 4.3, h: 2.55, sill: 0.8, n: 3, mw: 0.2, dep: 0.36, px: 1, py: 2, fr: 0.07, tex: q[0], wall: w, mu: dark ? '#26302b' : '#34352f', bl: 0.4, lit: 0.9, e: 0.7, rough: 0.85 });
    S(n + 'W', {}, n); S(n + 'S', { bay: 3.1, w: 2.4, n: 2, mw: 0.16 }, n); S(n + 'V', { span: 1, sp: '#4b4a44', w: 4.5, h: 2.7 }, n); S(n + 'N', { bay: 2.7, w: 1.9, n: 2, mw: 0.1, span: 1, sp: '#5a5850', h: 2.6 }, n); S(n + 'F', { w: 4.7, h: 3, sill: 0.5, n: 1, px: 6, py: 4, fr: 0.045, mw: 0.1, bl: 0.12 }, n);
    S(n + 'A', { kind: 5, bay: 2.7, w: 1.8, h: 3.1, sill: 0.5, n: 1, px: 2 }, n); S(n + 'B', { fh: 4.4, h: 3.3, sill: 0.5, dep: 0.45, bl: 0.2 }, n); S(n + 'P', { kind: 0, jh: st ? 0.62 : 0, jw: st ? 1.2 : 0 }, n);
    S(n + 'K', { bay: 4.2, w: 1.4, h: 1.85, sill: 1, n: 1, mw: 0, px: 3, py: 4, fr: 0.045, dep: 0.16, tex: 'brick', wall: dark ? '#64483e' : '#85745f', e: 1.6 }, n); S(n + 'Q', { kind: 0 }, n + 'K'); return n;
  };
  O.loft = function (k, x0, z0, x1, z1, y0, y1, s, q, first) {
    var len = O.stand(k, x0, z0, x1, z1), h = len / 2, last = Math.abs(y1 - q.top) < 0.6, m = Math.max(1, Math.round((len - 1.4) / (s.v === 'N' ? 2.7 : s.v === 'S' ? 3.1 : 5.4))), f = q.f, W = function (a, b, st, o) { if (b - a > 0.05) k.wall(h, 0, -h, 0, a, b, st, o); };
    if (len < 2.4 || y1 - y0 < 2) { W(y0, y1, s.n + 'P', P0); k.at(); return; }
    var fl = Math.max(1, Math.round((y1 - y0) / f)), nb = first && fl > 4 && s.t !== 'plain' ? 1 : 0, nt = last && /beaux|round/.test(s.t) ? fl > 7 ? 2 : fl > 3 ? 1 : 0 : 0, a = y0 + nb * f, b = y1 - nt * f, m5 = Math.max(1, Math.round((len - 1.4) / 5.4)), i, x;
    if (nb) W(y0, a, s.tr + 'B', { n: m5, fl: 1 }); W(a, b, s.n + s.v, { n: m, fl: fl - nb - nt }); if (nt) W(b, y1, (s.t === 'beaux' ? s.tr : s.n) + 'A', { n: m5 * 2, fl: nt });
    if (s.t !== 'beaux' && len > 5) for (i = 0; i <= m5; i++) { x = Math.max(-h + 0.4, Math.min(h - 0.4, -h + 0.7 + i * (len - 1.4) / m5)); V.slab(k, x - 0.32, x + 0.32, a, s.t === 'gothic' && last ? y1 + 1.5 : b, s.t === 'gothic' ? 0.32 : 0.2, s.n + 'P'); } k.at();
  };
  var LINE = { band: function (k, P, y, s, q, o) { k.cornice(P, y, [[0, 0], [q, q * 0.5], [q * 1.1, q * 1.5], [0, q * 1.8]], s, o); }, crown: function (k, P, y, s, q, o) { k.cornice(P, y, [[0, 0], [q * 0.15, q * 0.1], [q * 0.2, q * 0.6], [q * 0.8, q * 0.85], [q * 0.92, q * 1.25], [q, q * 1.3], [q, q * 1.5], [-0.3, q * 1.6]], s, o); } };
  // the walls of a tier that look at a street, those side by side as one line: [[points, open] ...]
  O.streetside = function (d, P) {
    P = L.wound(P); var n = P.length / 2, on = [], i, out = [], j; for (i = 0; i < n; i++) { j = (i + 1) % n; on.push(O.faces(d, P[i * 2], P[i * 2 + 1], P[j * 2], P[j * 2 + 1])); } if (on.every(Boolean)) return [[P, false]];
    for (i = 0; i < n; i++) if (on[i] && !on[(i + n - 1) % n]) { var Q = [P[i * 2], P[i * 2 + 1]]; for (j = i; on[j]; ) { j = (j + 1) % n; Q.push(P[j * 2], P[j * 2 + 1]); if (j === i) break; } out.push([Q, true]); } return out;
  };
  O.faces = function (d, x0, z0, x1, z1) { var e = Math.abs(x1 - x0) > Math.abs(z1 - z0) ? x1 > x0 ? 'n' : 's' : z1 > z0 ? 'e' : 'w'; return Math.hypot(x1 - x0, z1 - z0) > 1.5 && d.s.some(function (s) { return s[0] === e; }); };
  // ------------------------------------------------------------------ pieces
  function area(P) { var a = 0, n = P.length; for (var i = 0; i < n; i += 2) { var j = (i + 2) % n; a += P[i] * P[j + 1] - P[j] * P[i + 1]; } return Math.abs(a / 2); }
  O.area = area; O.bb = function (P) { var x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (var i = 0; i < P.length; i += 2) { x0 = Math.min(x0, P[i]); x1 = Math.max(x1, P[i]); z0 = Math.min(z0, P[i + 1]); z1 = Math.max(z1, P[i + 1]); } return [x0, z0, x1, z1]; };
  // the roof most of the house ends at, and how high a floor is by the City's count of them
  O.floors = function (d, gh) { var A = area(d.t[0][2]), y = 0; d.t.forEach(function (t) { if (area(t[2]) > A * 0.3 && t[1] > y) y = t[1]; }); var n = d.f > 2 ? Math.round(d.f) - Math.max(1, Math.round(gh / 4.2)) : 0, f = n > 0 ? (y - gh) / n : 0; if (f < (d.sure ? 2.45 : 2.6) || f > 4.3) { f = d.f > 2 && f > 4.3 && f < 5.2 ? f : 3; f = (y - gh) / Math.max(1, Math.round((y - gh) / f)); } return { top: y, f: f, n: Math.round((y - gh) / f) }; };
  // a front of len metres as runs of the same window: [from, to, kind, how many]
  var RUN = {};
  O.runs = function (len, pat) {
    var key = Math.round(len * 10) + pat, r = RUN[key]; if (r) return r; var e = Math.min(0.7, len * 0.08), li = len - 2 * e, m, a, sum = 0, best = null, bd = 1e9, w = function (m, a) { return pat[Math.min(a, m - 1 - a) % pat.length]; };
    for (m = 1; m < 90; m++) { for (sum = 0, a = 0; a < m; a++) sum += W[w(m, a)][0]; var d = Math.abs(sum - li) / Math.sqrt(m); if (d < bd) { bd = d; best = [m, sum]; } if (sum > li * 1.4) break; }
    var k = li / best[1], x = e; r = []; for (a = 0; a < best[0]; a++) { var t = w(best[0], a), u = W[t][0] * k, l = r[r.length - 1]; if (l && l[2] === t) { l[1] += u; l[3]++; } else r.push([x, x + u, t, 1]); x += u; } r.e = e; return (RUN[key] = r);
  };
  // one wall in brick: windows in their rhythm, floors counted from the foot
  O.wall = function (k, x0, z0, x1, z1, y0, y1, c, age, pat, gh, f) {
    var len = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / len, uz = (z1 - z0) / len, P = O.win(c, 'P', age), at = function (a, b, s, o) { k.wall(x1 - ux * b, z1 - uz * b, x1 - ux * a, z1 - uz * a, y0, y1, s, o); }; if (len < 0.05 || y1 - y0 < 0.05) return;
    if (len < 2.4 || y1 - y0 < 1.9) { k.wall(x0, z0, x1, z1, y0, y1, P, P0); return; } var R = O.runs(len, pat), h = y1 - gh;
    at(0, R.e, P, P0); at(len - R.e, len, P, P0); R.forEach(function (r) { if (r[2] === 'P') at(r[0], r[1], P, P0); else at(r[0], r[1], O.win(c, r[2], age), { n: r[3], fl: h / f, v0: gh, e: 0 }); });
  };
  O.eachWall = function (P, fn) { P = L.wound(P); for (var n = P.length / 2, i = 0; i < n; i++) { var j = (i + 1) % n; fn(P[i * 2], P[i * 2 + 1], P[j * 2], P[j * 2 + 1], i); } };
  O.body = function (k, d, s, gh, f) {
    d.t.forEach(function (t) {
      var a = Math.max(t[0], gh), b = t[1], w = function (x0, z0, x1, z1) { if (d.bend && Math.hypot(x1 - x0, z1 - z0) < 2.4 && Math.abs(Math.hypot((x0 + x1) / 2 - d.bend[0], (z0 + z1) / 2 - d.bend[1]) - d.bend[2]) < 0.25) k.wall(x0, z0, x1, z1, a, b, 'esArc', { fl: (b - gh) / f, v0: gh, n: 1 }); /* (a round corner, eastsideshapes.js) */ else if (s.k) { var side = Math.abs(x1 - x0) > Math.abs(z1 - z0) ? x1 > x0 ? 'n' : 's' : z1 > z0 ? 'e' : 'w'; O.wall(k, x0, z0, x1, z1, a, b, s.c, s.age, area(t[2]) < 45 ? 'P' : s.sides && s.sides[side] || s.pat, gh, f); } else { var q = s.on && s.on[Math.abs(x1 - x0) > Math.abs(z1 - z0) ? x1 > x0 ? 'n' : 's' : z1 > z0 ? 'e' : 'w'] || s.st; k.wall(x0, z0, x1, z1, a, b, b - a < 2 ? s.plain : q, { fl: (b - gh) / f, v0: gh }); } };
      if (s.l) { var bent = w; w = function (x0, z0, x1, z1) { if (d.bend && Math.hypot(x1 - x0, z1 - z0) < 2.4) bent(x0, z0, x1, z1); else if (O.faces(d, x0, z0, x1, z1) && area(t[2]) > 45) O.loft(k, x0, z0, x1, z1, a, b, s, s.q, Math.abs(a - gh) < 0.1); else { var l = Math.hypot(x1 - x0, z1 - z0); k.wall(x0, z0, x1, z1, a, b, s.n + (l < 8 || area(t[2]) < 45 ? 'Q' : 'K'), { fl: Math.max(1, Math.round((b - gh) / f)), v0: gh }); } }; }
      if (s.above && b > s.above + 1) { var w0 = w, b0 = b; w = function (x0, z0, x1, z1) { if (a < s.above - 1) { b = s.above; w0(x0, z0, x1, z1); b = b0; } k.wall(x0, z0, x1, z1, Math.max(a, s.above), b, 'esAdd', { fl: Math.max(1, Math.round((b - Math.max(a, s.above)) / f)) }); }; }
      if (b > a + 0.05) { O.eachWall(t[2], w); (t[3] || []).forEach(function (h) { O.eachWall(h, function (x0, z0, x1, z1) { w(x1, z1, x0, z0); }); }); }
      k.cap(L.wound(t[2]), b, 'gravel', { holes: t[3] }); if (area(t[2]) > 45) k.parapet(L.wound(t[2]), b, s.par || 1, s.plain);
    });
  };
  // how high the wall runs that stands over a street front at x (or z) = u
  O.high = function (d, side, u) { var h = side[0] === 'n' || side[0] === 's', v = side[h ? 2 : 1], y = 0; d.t.forEach(function (t) { O.eachWall(t[2], function (x0, z0, x1, z1) { var a = h ? z0 : x0, b = h ? z1 : x1, p = h ? x0 : z0, q = h ? x1 : z1; if (Math.abs(a - v) < 0.7 && Math.abs(b - v) < 0.7 && Math.min(p, q) - 0.3 < u && Math.max(p, q) + 0.3 > u && t[0] <= y + 0.5) y = Math.max(y, t[1]); }); }); return y; };
  // stand before the wall from (x0, z0) to (x1, z1) of an outline, any way it runs: x to the right, z out of it; gives its length
  O.stand = function (k, x0, z0, x1, z1) { var dx = x1 - x0, dz = z1 - z0; k.at((x0 + x1) / 2, (z0 + z1) / 2, Math.atan2(dz, -dx)); return Math.hypot(dx, dz); };
  O.front = function (k, s) { return E.front(k, s[0], s[1], s[2]); };
  O.along = function (s, x) { return s[0] === 's' ? s[1] + x : s[0] === 'n' ? s[1] - x : s[0] === 'w' ? s[2] + x : s[2] - x; };   // x to the right in the front's frame -> the world's x or z
  O.slab = function (k, x0, x1, y0, y1, z1, s, o) { V.slab(k, x0, x1, y0, y1, z1, s, o); };
  O.balcony = function (k, x, w, y, d, rail, floor) { V.slab(k, x - w / 2, x + w / 2, y - (floor ? 0.08 : 0.2), y, d, floor || 'esSlab', { under: true }); if (rail === 'solid') V.slab(k, x - w / 2, x + w / 2, y, y + 1.02, d, 'esSlab', { z0: d - 0.12 }); else V.slab(k, x - w / 2, x + w / 2, y + 0.1, y + 1.05, d + 0.02, rail, { z0: d - 0.03, top: false, noEnds: true }); [-1, 1].forEach(function (q) { k.quad([x + q * w / 2, y + 0.1, q > 0 ? d : 0], [x + q * w / 2, y + 0.1, q > 0 ? 0 : d], [x + q * w / 2, y + 1.05, q > 0 ? 0 : d], [x + q * w / 2, y + 1.05, q > 0 ? d : 0], rail === 'solid' ? 'esSlab' : rail, P0); }); };
  O.tank = function (k, x, z, y, r, h) { h = h || 7.9; var a = Math.max(0.5, h - 5.3), b = h - 1.7; [-1, 1].forEach(function (p) { [-1, 1].forEach(function (q) { k.box(x + p * r * 0.6, z + q * r * 0.6, 0.18, 0.18, y, y + a, 'esBronze', { plain: true, top: null }); }); }); k.cap([x - r, z - r, x + r, z - r, x + r, z + r, x - r, z + r], y + a, 'esBronze', { down: true }); k.lathe(x, z, [[r, y + a], [r * 0.97, y + b], [r * 1.08, y + b], [0, y + h]], 10, 'esTank'); };
  O.shops = function (id, rows, c, w) { var n = E.ROWS.length; E.shopRow(id, rows, c, w); V.GRAND = (V.GRAND || []).concat(E.ROWS.slice(n)); };

  // ------------------------------------------------------------------ what the words after the second bar do: (k, the building, its line, value). shell or detail
  var RAIL = { m: 'esRail', g: 'esRailG', b: 'esRailB', s: 'solid' };
  var HOW = {
    // bal=we:.2,.8/3.4*1.5m   fronts : places along them / width * depth, rail (m metal, g glass, b dark, s solid) — on every floor from the third
    // (a house in eastsidebays.js has them where the laser scan of 2017 found them: side, middle, width, depth, from, to; the letter of bal= still says which rail)
    bal: function (k, d, q, v) { var B = RP.EastBays && RP.EastBays[q.id]; if (B) { var r = RAIL[(/[mgbs]$/.exec(v) || 'm')[0]]; B.split(' ').forEach(function (u) { var p = u.slice(1).split(','), b = p.map(Number), e = p[6] ? 'esRailB' : 0; k.at(b[0], b[1], { s: 0, n: Math.PI, e: Math.PI / 2, w: -Math.PI / 2 }[u[0]]); for (var y = q.gh + q.f; y < Math.min(b[5] + 1, q.top - 2); y += q.f) if (y > b[4] - 1.5) O.balcony(k, 0, b[2], y + 0.12, b[3], e || r, e); }); k.at(); return; } v = v.split(';'); if (v[1]) { v.forEach(function (u) { HOW.bal(k, d, q, u); }); return; } v = v[0]; var m = /^([nsew]+):([\d.,]+)(?:\/([\d.]+))?(?:\*([\d.]+))?([mgbs])?/.exec(v), w = +(m[3] || 3.3), dep = +(m[4] || 1.4); d.s.forEach(function (s) { if (m[1].indexOf(s[0]) < 0 || s[3] < 9) return; O.front(k, s); m[2].split(',').forEach(function (u) { var x = Math.max(-s[3] / 2 + w / 2 + 0.2, Math.min(s[3] / 2 - w / 2 - 0.2, (u - 0.5) * s[3])), top = O.high(d, s, O.along(s, x)); for (var y = q.gh + q.f * (q.lo || 1); y < top - 2; y += q.f) O.balcony(k, x, w, y + 0.12, dep, RAIL[m[5] || 'm']); }); }); k.at(); },
    // lines round the house: belt=2,9 above these floors
    belt: function (k, d, q, v) { v.split(',').forEach(function (n) { var y = +n < 0 ? q.top + n * q.f : q.gh + n * q.f; d.t.forEach(function (t) { if (t[0] <= y - 1 && t[1] >= y + 0.5) k.cornice(L.wound(t[2]), y - 0.2, V.belt(0.45, 0.28), q.trim); }); }); },
    // a cornice at the main roof: how far it stands out
    crown: function (k, d, q, v) { var w = +v || 0.9; d.t.forEach(function (t) { if (Math.abs(t[1] - q.top) < 0.4 && area(t[2]) > 60) k.cornice(L.wound(t[2]), t[1] - w * 1.1, V.crown(w * 1.3, w), q.trim); }); },
    tank: function (k, d, q, v) { var T = RP.EastTanks && RP.EastTanks[q.id]; if (T) { T.split(' ').forEach(function (u) { var p = u.split(',').map(Number), y = 0; d.t.forEach(function (t) { if (t[1] > y && V.inside(t[2], p[0], p[1])) y = t[1]; }); if (y && p[2] - y > 3.4) O.tank(k, p[0], p[1], y + 0.05, p[3], p[2] - y); }); return; } var t = d.t[d.t.length - 1], b = O.bb(t[2]), x = (b[0] + b[2]) / 2, z = (b[1] + b[3]) / 2; if (V.inside(t[2], x, z)) O.tank(k, x, z, t[1] + 0.1, +v || 1.9); },
    // pale floor slabs that show as lines in the brick
    slabs: function (k, d, q, v) { d.t.forEach(function (t) { if (area(t[2]) < 60) return; var P = L.wound(t[2]); for (var y = Math.max(q.gh, q.gh + Math.ceil((t[0] - q.gh) / q.f) * q.f); y < t[1] - 0.5; y += q.f) k.cornice(P, y - 0.14, [[0.03, 0], [0.03, 0.26]], v && v !== '1' ? v : 'esSlab'); }); },
    // piers that run up over the windows, one between every so many metres; pier=nw:5.4
    pier: function (k, d, q, v) { var m = /^([nsew]*):?([\d.]+)/.exec(v); d.s.forEach(function (s) { if (m[1] && m[1].indexOf(s[0]) < 0) return; O.front(k, s); var n = Math.max(1, Math.round((s[3] - 0.8) / m[2])); for (var i = 0; i <= n; i++) { var x = -s[3] / 2 + 0.4 + i * (s[3] - 0.8) / n, top = O.high(d, s, O.along(s, x)); V.slab(k, x - 0.36, x + 0.36, q.gh, top + (q.old ? 1.4 : 0.6), 0.3, q.plain); } }); k.at(); },
    // the head of the house in copper: a steep roof over the highest piece of any size
    copper: function (k, d, q, v) { var t = d.t.filter(function (t) { return area(t[2]) > 60; }).pop(), b = O.bb(t[2]), g = Math.min(b[2] - b[0], b[3] - b[1]) / 2, h = +v || 7, a = [[t[1], 0], [t[1] + h, 1]].map(function (c) { var m = g * 0.72 * c[1]; return [[b[0] + m, c[0], b[1] + m], [b[2] - m, c[0], b[1] + m], [b[2] - m, c[0], b[3] - m], [b[0] + m, c[0], b[3] - m]]; }); k.loft(a, 'esCopper', { flat: true, close: true, flip: true }); k.cap([a[1][0][0], a[1][0][2], a[1][1][0], a[1][1][2], a[1][2][0], a[1][2][2], a[1][3][0], a[1][3][2]], t[1] + h, 'esCopper'); },
    // a row of blunt stone teeth along every edge (the skyscrapers of the twenties)
    teeth: function (k, d, q) { d.t.forEach(function (t) { if (t[1] < q.top * 0.5 || area(t[2]) < 60) return; O.eachWall(t[2], function (x0, z0, x1, z1) { var l = Math.hypot(x1 - x0, z1 - z0), n = Math.round(l / 5); if (l < 4) return; for (var i = 0; i <= n; i++) k.box(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n, 0.8, 0.8, t[1] - 3, t[1] + 2.2, q.trim, P0); }); }); },
    // a mechanical floor of louvres on the highest roof
    screen: function (k, d, q, v) { var t = d.t[d.t.length - 1], P = L.grow(L.wound(t[2]), -1.2), h = +v || 4; if (area(P) > 30 && P.length < 14) { k.prism(P, t[1], t[1] + h, 'esLouv'); k.cap(P, t[1] + h, 'gravel'); } },
    // windows that turn the corner of the house, on every floor
    corner: function (k, d, q) { d.t.forEach(function (t) { if (area(t[2]) < 80) return; O.eachWall(t[2], function (x0, z0, x1, z1, i) { var P = L.wound(t[2]), n = P.length / 2, h = (i + 2) % n, l = Math.hypot(x1 - x0, z1 - z0), m = Math.hypot(P[h * 2] - x1, P[h * 2 + 1] - z1), ux = (x1 - x0) / l, uz = (z1 - z0) / l, vx = (P[h * 2] - x1) / m, vz = (P[h * 2 + 1] - z1) / m; if (l < 7 || m < 7 || ux * vz - uz * vx < 0.9) return; var a = Math.max(t[0], q.gh), st = O.win(q.s.c || 'white', 'W', q.s.age || 'm'), o = 0.04; k.wall(x1 - ux * 2.1 + uz * o, z1 - uz * 2.1 - ux * o, x1 + uz * o + ux * o, z1 - ux * o + uz * o, a, t[1], st, { n: 1, e: 0, fl: (t[1] - q.gh) / q.f, v0: q.gh }); k.wall(x1 + vz * o - vx * o, z1 - vx * o - vz * o, x1 + vx * 2.1 + vz * o, z1 + vz * 2.1 - vx * o, a, t[1], st, { n: 1, e: 0, fl: (t[1] - q.gh) / q.f, v0: q.gh }); }); }); }
  };
  var ORDER = ['pier', 'belt', 'crown', 'slabs', 'bal', 'corner', 'copper', 'teeth', 'screen', 'tank'];

  // ------------------------------------------------------------------ the way in, the beds, the sills: by the age of the house
  var CLOTH = ['clothG', 'clothB', 'clothK', 'clothR'];
  function hash(s) { var h = 7; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }
  O.entry = function (k, x, q, id, wide) {   // x: along the front; a canopy to the curb before the houses of flats, a sheet of metal over the door of the offices
    var h = hash(id), gh = Math.min(q.gh, 5), w = wide || (q.old ? 2.2 : 3.4), P = q.footP; E.pane(k, x - w / 2, x + w / 2, 0.16, Math.min(gh - 1, 3), 0.1, 'glassDoor', P0); [-1, 1].forEach(function (s) { V.slab(k, x + s * (w / 2 + 0.25) - 0.25, x + s * (w / 2 + 0.25) + 0.25, 0.1, Math.min(gh - 0.6, 3.4), q.old ? 0.4 : 0.22, P); V.lantern(k, x + s * (w / 2 + 0.95), 2.1, q.old ? 0.22 : 0.16, 0.45); });
    V.slab(k, x - w / 2 - 0.5, x + w / 2 + 0.5, Math.min(gh - 1, 3), Math.min(gh - 0.5, 3.6), q.old ? 0.5 : 0.3, P, { under: true }); var n = /^\d+/.exec(q.a); if (n && q.office) V.text(k, n[0], x, 3.05, 0.42, 0.42, 'chrome', { w: 1 });
    if (q.office) { E.canopy(k, x, w + 1.4, 2.4, 3.7, q.old ? 'esBronze' : 'chrome', { t: 0.35 }); return; }
    var c = CLOTH[h % 4], u = 1.35, z = 3.6, y = 2.7, i; if (q.old || h % 3) { k.quad([x - u, y, z], [x, y + 0.5, z], [x, y + 0.5, 0.4], [x - u, y, 0.4], c, P0); k.quad([x, y + 0.5, z], [x + u, y, z], [x + u, y, 0.4], [x, y + 0.5, 0.4], c, P0); k.quad([x - u, y - 0.3, z], [x + u, y - 0.3, z], [x + u, y, z], [x - u, y, z], c, P0); k.poly([[x - u, y, z], [x + u, y, z], [x, y + 0.5, z]], c, { n: [0, 0, 1] }); [-1, 1].forEach(function (s) { k.quad([x + s * u, y - 0.3, s > 0 ? z : 0.4], [x + s * u, y - 0.3, s > 0 ? 0.4 : z], [x + s * u, y, s > 0 ? 0.4 : z], [x + s * u, y, s > 0 ? z : 0.4], c, P0); k.tube([[x + s * (u - 0.06), 0.15, z - 0.1], [x + s * (u - 0.06), y - 0.05, z - 0.1]], 0.035, 5, 'brass'); }); k.quad([x + u, y - 0.02, z], [x - u, y - 0.02, z], [x - u, y - 0.02, 0.4], [x + u, y - 0.02, 0.4], c, { plain: true, n: [0, -1, 0] }); if (n) V.text(k, n[0], x, y - 0.24, 0.18, z + 0.02, 'vWhite', { w: 1 }); }
    else { k.box(x, 1.5, w + 2.4, 3, 3.3, 3.62, 'esSlab', PU); [-1, 1].forEach(function (s) { k.lathe(x + s * (w / 2 + 0.7), 2.6, [[0.16, 0.15], [0.16, 3.3]], 8, 'esfMarbP'); }); }
  };
  O.beds = function (k, x0, x1, q) { for (var x = x0; x < x1 - 1.5; x += 5.4) { var w = Math.min(4.6, x1 - x - 0.4); k.box(x + w / 2, 0.55, w, 0.95, 0.12, 0.58, q.footP, { plain: true, top: 'soil' }); k.box(x + w / 2, 0.55, w - 0.22, 0.72, 0.58, 1.02, 'esLeaf', P0); } };
  O.detail = function (k, id, d, q) {
    if (q.shopped) E.shopDraw(k, id, q.footP, !q.old); var door = q.lobby >= 0, own = O.more[id] && O.more[id].door;   // (own: its way in is made by hand)
    d.s.forEach(function (s, i) {
      if (s[3] < 6) return; O.front(k, s); var l = s[3], h = l / 2; if (!s[6] && !own) {
        var at = s[4] >= 0 ? s[4] - h : (hash(id) % 3 - 1) * l * 0.16; if (!door && (i === q.main)) { door = true; O.entry(k, at, q, id); if (!q.office && !q.old) { O.beds(k, -h + 0.6, at - 3.4, q); O.beds(k, at + 3.4, h - 0.5, q); } else if (q.old && !q.office) { [[-h + 0.4, at - 2.6], [at + 2.6, h - 0.4]].forEach(function (r) { if (r[1] - r[0] > 1.2) V.rails(k, r[0], r[1], 0.85, 0.15, 0.85, { gap: 0.3 }); }); } }
        else { k.quad([h - 2.4, 0.15, 0.1], [h - 1.3, 0.15, 0.1], [h - 1.3, 2.45, 0.1], [h - 2.4, 2.45, 0.1], 'esGate'); if (!q.old && !q.office) O.beds(k, -h + 0.6, h - 3.4, q); }
      }
      // sills, lintels and air conditioners on the floors you see from the sidewalk
      if (q.s.k && l > 6) { O.front(k, s); O.eachWin(l, q.s.pat, function (x, t, w, n) { for (var f = 0; f < Math.min(q.n, q.old ? 6 : 8); f++) { var y = q.gh + f * q.f, g = q.f / 3, y0 = y + W[t][3] * g; if (y + q.f > O.high(d, s, O.along(s, x)) + 0.4) break; if (q.old && t !== 'N') V.slab(k, x - w / 2 - 0.1, x + w / 2 + 0.1, y0 - 0.14, y0, 0.1, q.trim, { noEnds: true }); if (!q.fresh && (n * 7 + f * 13 + hash(id)) % (q.old ? 9 : 4) === 0 && t !== 'B' && t !== 'N') { if (q.old) k.box(x, 0.16, 0.62, 0.42, y0, y0 + 0.4, 'esAC', P0); else V.slab(k, x - 0.36, x + 0.36, y0 - 0.52, y0 - 0.12, 0.05, 'esAC', { noEnds: true }); } } }); }
    }); k.at();
  };
  O.eachWin = function (len, pat, fn) { var n = 0; O.runs(len, pat).forEach(function (r) { if (r[2] === 'P') return; var u = (r[1] - r[0]) / r[3]; for (var i = 0; i < r[3]; i++) fn(r[0] + (i + 0.5) * u - len / 2, r[2], W[r[2]][1] * u / W[r[2]][0], n++); }); };

  // ------------------------------------------------------------------ a line of T becomes a building
  O.read = function (id, line) {
    var d = DATA[id], p = line.split('|').map(function (s) { return s.trim(); }), a = p[0].split(/\s+/), b = p[1].split(/\s+/), q = { id: id, a: d.a, o: {}, main: 0 }, t0 = d.t[0]; if (t0[1] < 4.2) d.t = d.t.filter(function (t) { return t[1] > 4.2 || t === t0; }).map(function (t) { return [t === t0 ? 0 : Math.max(4.2, t[0]), Math.max(4.2, t[1])].concat(t.slice(2)); }); /* (a yard's roof lower than a shop is high) */ t0 = d.t[0]; (p[2] || '').split(/\s+/).forEach(function (w) { if (w) { var i = w.indexOf('='); if (i < 0) q.o[w] = '1'; else q.o[w.slice(0, i)] = w.slice(i + 1); } });
    if (RP.EastTanks && RP.EastTanks[id]) q.o.tank = '1'; if (RP.EastBays && RP.EastBays[id] && !q.o.bal) q.o.bal = d.y > 1994 ? 'g' : 'm'; q.old = !!q.o.old || d.y > 1800 && d.y < 1946 && !q.o.fresh; q.fresh = !!q.o.fresh || d.y > 1994; q.office = !!q.o.office || /[gbvdo]/.test(a[0]) && !q.o.flats; q.gh = Math.min(+b[1] || 5, t0[1] > 6 ? t0[1] : 99); q.foot = 'esf' + b[0]; q.footP = q.foot + 'P'; if (q.o.blank) q.foot = q.footP; if (q.o.f) { d.f = +q.o.f; d.sure = 1; } var F = O.floors(d, q.gh); q.f = F.f; q.top = F.top; q.n = F.n;
    if (a[0] === 'l') { var ty = (/beaux|round|gothic|plain/.exec(p[2] || '') || ['beaux'])[0], tr = q.o.trim || (ty === 'round' ? 'rough' : 'lime'); q.s = { l: 1, q: q, t: ty, v: a[2] || 'W', n: O.loftset(a[1]), tr: O.loftset(tr) }; q.plain = q.s.n + 'P'; q.s.st = q.s.n; q.loft = 1; q.old = !q.o.fresh; q.office = !q.o.flats; }
    else if (/[kp]/.test(a[0])) { q.s = { k: 1, c: a[1], pat: a[2] || 'S', age: q.fresh ? 'n' : q.old ? 'o' : 'm' }; q.plain = O.win(a[1], 'P', q.s.age); (q.s.pat + (q.o.corner ? 'W' : '') + (q.o.sides || '').replace(/[a-z=,]/g, '')).split('').forEach(function (t) { O.win(a[1], t, q.s.age); }); /* (all looks have to be there before the table is made) */ if (q.o.sides) { q.s.sides = {}; q.o.sides.split(',').forEach(function (u) { q.s.sides[u[0]] = u.slice(1); }); } } else { var c = tone(a[1]), n = 'est_' + id; S(n, Object.assign({ kind: 1, n: 1, px: 1, py: 1, e: 0.3, wall: c[1] }, KIN[a[0]], C[a[1]] && !/g/.test(a[0]) ? { tex: c[0] } : {}, { mu: a[2] || c[1] }, a[3] ? { gl: a[3] } : {}, a[4] ? { sp: a[4] } : {}, q.o.bay ? { bay: +q.o.bay, w: q.o.bay * KIN[a[0]].w / KIN[a[0]].bay } : {})); q.plain = n + 'P'; S(q.plain, { kind: 0 }, n); q.s = { st: n, plain: q.plain }; } if (q.o.bare) q.foot = q.footP = q.plain;
    if (q.o.on) { var u = q.o.on.split(':'), m = 'eso_' + id; S(m, Object.assign({}, KIN[u[1]], { kind: 1 }), q.s.st); q.s.on = {}; u[0].split('').forEach(function (c) { q.s.on[c] = m; }); }
    if (q.o.above) q.s.above = parseFloat(q.o.above); q.s.plain = q.plain; q.s.par = q.old ? 1.2 : 1; q.trim = q.loft ? q.s.tr + 'P' : q.o.trim ? q.o.trim === 'self' ? q.plain : 'es' + q.o.trim : q.old ? 'esStone' : q.plain; q.lo = +q.o.lo || 1;
    q.lobby = -1; d.s.forEach(function (s) { if (s[6] && s[4] >= 0) q.lobby = 0; }); if (q.o.main) d.s.forEach(function (s, i) { if (s[0] === q.o.main) q.main = i; }); return q;
  };
  O.shell = function (k, d, q) {
    O.body(k, d, q.s, q.gh, q.f); var P = L.wound(d.t[0][2]); d.t.forEach(function (t) { if (t[0] < q.gh - 0.05) k.prism(L.grow(L.wound(t[2]), 0.06), t[0], Math.min(q.gh, t[1]), q.foot, { v0: 0, fl: Math.max(1, Math.round((Math.min(q.gh, t[1]) - t[0]) / 4.4)) }); }); if (d.t[0][1] > q.gh + 1) k.cornice(P, q.gh - 0.12, q.old ? V.belt(0.6, 0.4) : [[0, 0], [0.16, 0.05], [0.16, 0.4], [0, 0.45]], q.old ? q.footP : q.plain);
    if (q.loft) d.t.forEach(function (t) {
      if (Math.abs(t[1] - q.top) > 0.5 || area(t[2]) < 60) return; var s = q.s, own = s.n + 'P', D = LINE; O.streetside(d, t[2]).forEach(function (u) { var o = { open: u[1] }; if (s.t === 'beaux') { D.crown(k, u[0], t[1] - 0.6, q.trim, Math.min(1.5, 0.7 + t[1] * 0.014), o); D.band(k, u[0], q.gh + q.f - 0.2, q.trim, 0.32, o); D.band(k, u[0], t[1] - (q.n > 7 ? 2 : 1) * q.f - 0.3, q.trim, 0.3, o); } else if (s.t === 'round') { D.crown(k, u[0], t[1] - 0.6, own, 0.8, o); D.band(k, u[0], q.gh + q.f - 0.2, q.trim, 0.3, o); } else D.band(k, u[0], t[1] - 0.4, q.trim, 0.2, o); });
    });
    ORDER.forEach(function (w) { if (q.o[w]) { k.at(); HOW[w](k, d, q, q.o[w]); } }); k.at(); E.solid(k, d.t, 185);
  };
  O.towers = function (T) {
    Object.keys(T).forEach(function (id) {
      var d = DATA[id]; if (!d) { console.warn('eastside: no outline for ' + id); return; } var q = O.read(id, T[id]), R = d.s.filter(function (s) { if (q.o.noshops) s[6] = 0; return s[6]; }); O.made[id] = q;
      if (R.length) { q.shopped = true; O.shops(id, R.map(function (s) { return s.slice(0, 6); }), q.o.paint || ['dark', 'black', 'grey', 'tan', 'olive', 'white'][hash(id) % (q.old ? 6 : 3)], { g: Math.max(3.9, Math.min(5.2, q.gh)) }); }
      L.add(id, { x: d.c[0], z: d.c[1], near: 110, high: 10, local: q.top < 185 ? true : undefined, cut: [[d.c[0], d.c[1], 1]], shell: function (k) { var m = O.more[id]; if (m && m.body) m.body(k, d, q); else O.shell(k, d, q); if (m && m.shell) { k.at(); m.shell(k, d, q); k.at(); } }, detail: function (k) { O.detail(k, id, d, q); var m = O.more[id]; if (m && m.detail) { k.at(); m.detail(k, d, q); k.at(); } } });
    });
  };
})();
