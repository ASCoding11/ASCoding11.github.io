/*
 * What stands between the old tenements of the Lower East Side, Chinatown and Nolita (lines: lowereastnewdata.js, made by tools/landmarks/lowereast.py): schools, firehouses, the brick
 * flats of the fifties to the nineties, the condominiums and glass houses since, hotels, low shops, garages, the big lofts. Outline, setbacks, height and the wall's material are measured,
 * kind and year are the City's, public names are real; the shops are the ones the City's register has there. How the windows are grouped, the lobbies, canopies, hotel and house names are
 * our guess from the kind and the year: no photo of these fronts was used.
 *   post after the war   bay 1984 to 2002   new since 2003   glass   hotel   school   fire   shop one or two floors   garage   pre before the war, too big for lowereast.js
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, V = RP.Villages, E = RP.LowerEast, P0 = { plain: true }, HAVE = {};
  var INNS = ['HOTEL EARLY BIRD', 'THE FIFTH FLOOR WALKUP', 'HOTEL PUSHCART', 'THE SPARE KEY', 'HOTEL NIGHT MARKET', 'THE FOLDING BED', 'HOTEL LAST STOP', 'THE CORNER ROOM'], LOW = [['DELI & GROCERY', 'yellow', 'Green'], ['HARDWARE', 'red'], ['LAUNDRY', 'blue'], ['FRUIT & VEGETABLES', 'green', 'Green'], ['PHARMACY', 'white', 'Navy'], ['PIZZA', 'red', 'Red'], ['BAKERY', 'cream', 'Wine'], ['99 CENTS & UP', 'yellow'], ['BARBER', 'black'], ['TEA HOUSE', 'teal'], ['NAILS', 'pink'], ['PICKLES', 'green']];
  // the houses of worship: [what it looks like, name over the door (historic ones by their own name, else only what it is), the walls' tone for trims]. What is known: the Allen Street house was a public bath of 1905
  // (York & Sawyer; limestone, shells and water about its front), St Joseph has two domed towers, most on East Broadway are old row houses; the rest is our reading of their year and shape
  var PRAY = { '512 West 20': ['church', 'CONGREGATIONAL CHURCH'], '430 West 20': ['house', 'SAN JOSE NURSERY'], '330 West 23': ['house', 'LEO HOUSE'], '334 West 23': ['house', 'LEO HOUSE'],
    '135 Allen': ['bath', 'CHURCH OF GRACE'], '53 Catherine': ['twin', 'SAN GIUSEPPE'], '5 Monroe': ['house', 'RECTORY'], '147 East Broadway': ['syn', 'MESIVTHA TIFERETH JERUSALEM'], '233 East Broadway': ['shul', 'BETH HACHASIDIM DE POLEN'], '237 East Broadway': ['shul', 'SHEARITH ADATH ISRAEL'], '239 East Broadway': ['shul', 'CONG. AUSTRIA HUNGARY'],
    '311 East Broadway': ['shul', 'AGUDATH TAHARATH'], '283 East Broadway': ['shul', 'HOUSE OF SAGES'], '262 Delancey': ['shul', 'CONGREGATION'], '317 Henry': ['shul', 'STUDY HOUSE'], '15 Market': ['church', 'FIRST CHINESE BAPTIST CHURCH'], '2 Oliver': ['church', 'MISSION HOUSE'], '166 Eldridge': ['church', 'PENTECOSTAL CHURCH'], '43 Delancey': ['church', 'SEVENTH DAY CHURCH'],
    '39 Catherine': ['church', 'CHINESE METHODIST CHURCH'], '158 Eldridge': ['mod', 'CHINESE ALLIANCE CHURCH'], '103 Madison': ['mod', 'CHINESE CHURCH'], '209 East Broadway': ['mod', 'PRIMITIVE CHRISTIAN CHURCH'], '193 Madison': ['mod', 'KINGDOM HALL'], '286 Delancey': ['mod', 'DEWITT REFORMED CHURCH'], '77 Eldridge': ['mod', 'BETHEL CHURCH'], '66 Forsyth': ['church', 'IGLESIA PENTECOSTAL'], '136 Henry': ['house', 'BAPTIST MISSION'], '138 Henry': ['church', 'TRINITY CHURCH'], '189 Madison': ['house', 'IGLESIA EL MESIAS'], '177 East Broadway': ['house', 'LING LIANG CHURCH'], '5 Elizabeth': ['house', 'TRUST IN GOD CHURCH'] };
  function holy(r) { return PRAY[r[0]] || [r[7] > 2 ? 'house' : 'church', '']; }
  function hash(s) { var h = 7, i; for (i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }
  var LOOK = {   // the windows of each kind
    post: { bay: 3.75, fh: 2.75, w: 2.3, h: 1.45, sill: 0.9, n: 3, mw: 0.06, px: 1, py: 1, dep: 0.1, mu: '#8f9596', bl: 0.55 }, bay: { bay: 3.3, fh: 2.8, w: 1.75, h: 1.6, sill: 0.8, n: 2, mw: 0.08, px: 1, py: 1, dep: 0.14, mu: '#55595b', bl: 0.5 },
    'new': { bay: 3.4, fh: 3, w: 2.55, h: 2.15, sill: 0.5, n: 2, mw: 0.07, px: 1, py: 1, dep: 0.24, mu: '#25282a', bl: 0.35 }, glass: { bay: 1.55, fh: 3.2, w: 1.47, h: 2.75, sill: 0.3, n: 1, px: 1, py: 1, dep: 0.07, fr: 0.05, bl: 0.3, f0: 0.11, e: 0.05, metal: 0.12, rough: 0.45 },
    hotel: { bay: 3.1, fh: 2.95, w: 1.8, h: 1.85, sill: 0.65, n: 1, px: 1, py: 1, dep: 0.16, mu: '#33373a', bl: 0.6 }, old: { bay: 6.4, fh: 4, w: 5, h: 2.55, sill: 0.9, n: 4, mw: 0.26, px: 1, py: 3, dep: 0.2, mu: '#d5d1c4', bl: 0.5 }, mid: { bay: 7.6, fh: 3.7, w: 7.1, h: 1.9, sill: 0.95, n: 6, mw: 0.07, px: 1, py: 2, dep: 0.1, mu: '#9ea3a4', bl: 0.5 },
    fire: { bay: 3.4, fh: 3.8, w: 1.9, h: 1.7, sill: 1, n: 2, px: 1, py: 1, dep: 0.18, mu: '#3b3f40' }, shop: { bay: 3.6, fh: 3.6, w: 2.7, h: 1.7, sill: 0.9, n: 2, px: 1, py: 1, dep: 0.12, mu: '#5b5f60' }, garage: { bay: 4.2, fh: 3.8, w: 3.1, h: 1.7, sill: 1.2, n: 1, px: 5, py: 3, dep: 0.12, fr: 0.05, mu: '#4c5152' }, pre: { bay: 2.5, fh: 3.5, w: 1.3, h: 2, sill: 0.75, n: 1, px: 1, py: 2, dep: 0.2, mu: '#cfcabc', bl: 0.5 },
    pray: { kind: 5, bay: 3.3, fh: 5.6, w: 1.55, h: 3.5, sill: 0.9, n: 1, px: 3, py: 6, dep: 0.3, fr: 0.045, mu: '#5d5648', gl: '#c9b48a', bl: 0.1, lit: 0.6 }
  };
  function style(r, look) {
    var n = 'ln' + r[5] + look, q = E.WALLS[r[5]], o; if (HAVE[n]) return n; HAVE[n] = 1; o = Object.assign({ kind: 1, tex: q[0], wall: q[1], sp: q[2], lit: 0.9, e: 0.7 }, LOOK[look]); if (look === 'glass') { o.mu = q[1]; o.sp = q[1]; o.tex = 'stucco'; } if (q[0] === 'stone' && look !== 'glass') { o.jh = 0.6; o.jw = 1.2; }
    S(n, o); S(n + 'P', { kind: 0 }, n); S(n + 'K', { kind: 1, bay: 5.2, w: 1.3, h: 1.4, sill: 0.9, n: 1, px: 1, py: 2, e: 2, dep: 0.1 }, n); return n;
  }
  S('lnFoot', { kind: 1, bay: 3.2, fh: 4, w: 2.2, h: 2.1, sill: 1, n: 2, mw: 0.08, px: 1, py: 1, dep: 0.2, tex: 'stone', wall: '#8b877e', mu: '#33373a', bl: 0.6, lit: 1.1, e: 0.6 }); S('lnFootP', { kind: 0 }, 'lnFoot'); S('lnPale', { tex: 'stone', wall: '#b9b2a2', jh: 0.55, jw: 1.1 }, 'lnFoot'); S('lnPaleP', { kind: 0 }, 'lnPale');
  S('lnHall', { kind: 1, bay: 1.7, fh: 4, w: 1.62, h: 3.5, sill: 0.15, px: 1, py: 1, fr: 0.05, dep: 0.1, tex: 'stucco', wall: '#33373a', mu: '#2b2f31', bl: 0, lit: 2.2, e: 0.05 }); S('lnMetal', { kind: 0, tex: 'stucco', wall: '#8d9396', metal: 0.3, rough: 0.4, grit: 0.4 }); S('lnDark', { kind: 0, tex: 'stucco', wall: '#33373a', rough: 0.5, grit: 0.4 });
  S('lnRed', { kind: 2, bay: 0, fh: 0.45, h: 0.07, mw: 0, wall: '#9c2620', sp: '#5f1612', tex: 'stucco', e: 0, rough: 0.45 }); S('lnRoll', { wall: '#7c8180', sp: '#555a59', fh: 0.14, h: 0.03 }, 'lnRed'); S('lnHedge', { leaf: 1, kind: 0, tex: 'stucco', wall: '#3f5a2c', rough: 1, grit: 1 }); S('lnFlagR', { kind: 0, tex: 'stucco', wall: '#a3282b', rough: 0.9 }); S('lnFlagB', { kind: 0, tex: 'stucco', wall: '#26345f', rough: 0.9 }); S('lnFlagG', { kind: 0, tex: 'stucco', wall: '#e8e3d6', rough: 0.9 });

  function lookOf(r) { return r[6] === 'pray' ? { house: 'pre', shul: 'pre', mod: 'mid' }[holy(r)[0]] || 'pray' : r[6] === 'school' ? (r[11] < 1936 ? 'old' : 'mid') : /hotel|new|bay|post/.test(r[6]) && /glass$|mirror$/.test(r[5]) ? 'glass' : r[6]; }
  var MEND = { '46 Mulberry': ['blueglass', 'glass'], '165 Broome': ['brown', 'new'], '86 Delancey': ['paneldark', 'new'], '81 Delancey': ['darkred', 'pre'], '530 Grand': ['estatered', 'post'], '409 Grand': ['estatered', 'post'], '504 Grand': ['estatered', 'pre'], '28 East Broadway': ['aluminium', 'glass'], '60 Canal': ['precast', 'bay'], '20 East Broadway': ['darkbrown', 'new'], '37 Division': ['brown', 'new'], '27 Division': ['paintwhite', 'post'], '150 Delancey': ['darkred', 'hotel'] };      // photographs know better than the City's list: the hotel is blue-green glass, stepped back above; the co-ops along Grand Street are of brown-red brick
  E.WALLS.estatered = ['brick', RP.Walls.brick('#a1857b'), '#c4b79e'];
  E.NEW = E.NEW.filter(function (r) { return !(E.OUT && E.OUT[r[0]]); });
  E.ROWS.forEach(function (G) { G.forEach(function (r) { if (r[0] === '59 East Broadway') E.NEW.push([r[0], r[1], r[2], r[3], r[4], 'bluemirror', 'glass', 7, [r[12][0]], 3.2, 4.4, 2005, [], '']); }); });   // (mirror glass from top to bottom)
  E.WALLS.bronzeskin = ['stucco', '#7f6a52', '#5d5145']; E.NEW.forEach(function (r) { if (r[0] === '242 Broome' && r[2] > 4010) r[5] = 'bronzeskin'; });      // (its folded metal skin)
  E.NEW.forEach(function (r) { var m = MEND[r[0]]; if (m && E.WALLS[m[0]]) { r[5] = m[0]; r[6] = m[1]; } });
  E.NEW.forEach(function (r) { if (r[6] === 'pray' && holy(r)[0] === 'bath') r[5] = 'limestone'; style(r, lookOf(r)); });      // (now: the table of styles is made once)
  // how high the wall over a street side goes on in the same plane (many houses have a low wing at the back, so that their first level is only a floor high)
  function rise(T, a, b, y) {
    var dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), go = true; dx /= l; dz /= l;
    while (go) { go = false; T.forEach(function (t) { if (t[0] > y + 0.4 || t[1] <= y + 0.05) return; var P = t[2], n = P.length / 2, on = 0; for (var i = 0; i < n; i++) { var j = (i + 1) % n, X = P[i * 2] - a[0], Z = P[i * 2 + 1] - a[1], U = P[j * 2] - a[0], W = P[j * 2 + 1] - a[1]; if (Math.abs(X * dz - Z * dx) > 0.5 || Math.abs(U * dz - W * dx) > 0.5) continue; var u = X * dx + Z * dz, v = U * dx + W * dz; on += Math.max(0, Math.min(l, Math.max(u, v)) - Math.max(0, Math.min(u, v))); } if (on > l * 0.8) { y = t[1]; go = true; } }); }
    return y;
  }
  function facts(r) {
    if (r._n) return r._n; V.realShops(); var k = r[6], h = hash(r[0] + Math.round(r[1])), T = [[0, r[4], r[3]]].concat(r[12]), top = 0, main = r[4], a0 = Math.abs(L.area(r[3])), look = lookOf(r); T.forEach(function (t) { top = Math.max(top, t[1]); if (Math.abs(L.area(t[2])) > a0 * 0.45 || Math.abs(L.area(t[2])) > 220) main = Math.max(main, t[1]); });
    var w = style(r, look), st = Math.max(1, r[7]), g = Math.max(3.4, Math.min(5.2, r[10])), f; if (st < 2 || main < g + 2.4) { g = Math.min(main, r[4]) - 0.02; f = 3.3; st = 1; } else { if (look === 'pray') st = 1 + Math.max(1, Math.round((main - 0.9 - g) / 5.6)); f = (main - 0.9 - g) / (st - 1); if (f < 2.55 || f > (look === 'pray' ? 9 : 4.9)) f = LOOK[look].fh, st = 1 + Math.max(1, Math.round((main - 0.9 - g) / f)), f = (main - 0.9 - g) / (st - 1); }
    var F = r[8].map(function (i, j) { var s = V.side(r[3], i); return { i: i, a: s[0], b: s[1], l: Math.hypot(s[1][0] - s[0][0], s[1][1] - s[0][1]), main: !j, H: rise(T, s[0], s[1], r[4]) }; });
    return (r._n = { k: k, h: h, T: T, top: top, main: main, w: w, P: w + 'P', st: st, g: g, f: f, F: F, look: look, foot: /glass|hotel|new/.test(k) ? 'lnHall' : k === 'pre' || k === 'pray' && holy(r)[0] === 'house' || look === 'old' ? 'lnPale' : k === 'shop' || k === 'garage' || k === 'fire' || k === 'pray' ? w + 'P' : 'lnFoot' });
  }
  function levels(o, y0, y1) { return Math.max(1, Math.round((y1 - y0) / o.f)); }
  function shell(k, r) {
    var o = facts(r); o.T.forEach(function (t, ti) {
      var P = L.wound(t[2]), n = P.length / 2, y0 = t[0], y1 = t[1], A = Math.abs(L.area(P)), small = ti && A < 90 && y0 >= o.main - 1, i; k.at(); V.hard(k, P, y0, y1);
      for (i = 0; i < n; i++) {
        var j = (i + 1) % n, f = ti || o.F.filter(function (q) { return q.i === i; })[0], s = V.side(P, i), l = V.front(k, s[0], s[1]); if (l < 0.05) continue; var W = function (a, b, st, q) { if (b - a > 0.05) k.wall(l, 0, 0, 0, a, b, st, q); };
        if (small || l < 2.2 && !(f && !ti)) { W(y0, y1, o.P); continue; }
        if (ti || !f) { if (y0 || y1 < 9 || l < 5) { if (!y0 || l < 2.8) W(y0, y1, o.P); else W(y0, y1, o.w, { fl: levels(o, y0, y1), b: y0 < o.g ? o.g - y0 : 0 }); } else W(0, y1, o.w + 'K', { fl: Math.max(1, Math.round(y1 / o.f)) }); continue; }
        var own = r.real && r.real[i], g = Math.min(o.g, y1); if (own) W(V.G, Math.max(V.G, g), o.P); else if (/shop|garage|fire|pray/.test(o.k)) W(0, g, o.foot, { fl: 1 }); else W(0, g, o.foot, { fl: 1 });
        if (y1 > g + 1.6) W(Math.max(g, own ? V.G : 0), y1, o.w, { fl: levels(o, g, y1 - (y1 > o.main - 1 ? 0.8 : 0)), t: y1 > o.main - 1 ? 0.8 : 0 }); else W(Math.max(g, own ? V.G : 0), y1, o.P);
      }
      k.at(); k.cap(P, y1, A > 60 ? 'gravel' : 'vTar'); if (A > 130 && !small && E.low()) k.prism(P, y1, y1 + 0.9, o.look === 'glass' ? 'lnMetal' : o.P, P0); else if (A > 130 && !small) k.parapet(P, y1, o.look === 'glass' ? 0.7 : 0.95, o.look === 'glass' ? 'lnMetal' : o.P, 0.28);
    }); k.at();
    if (o.k === 'pray' && holy(r)[0] === 'twin') r[12].forEach(function (t) { var A = Math.abs(L.area(t[2])), x = 0, z = 0, n = t[2].length / 2, i; if (A > 60 || t[1] < o.main) return; for (i = 0; i < n; i++) { x += t[2][i * 2] / n; z += t[2][i * 2 + 1] / n; } dome(k, x, z, t[1], Math.sqrt(A) * 0.46); });
    o.F.forEach(function (f) {   // what one sees from down the street: the line over the shops, a cornice
      V.front(k, f.a, f.b); if ((o.k === 'pre' || o.k === 'pray' && holy(r)[0] !== 'mod') && f.H > o.main - 1.5) V.run(k, 0, f.l, f.H - 0.4, V.crown ? V.crown(1.1, 0.75) : V.belt(1, 0.7), 'lnPaleP'); if (o.st > 1 && f.H > o.g + 0.5) V.slab(k, 0, f.l, o.g - 0.12, o.g + 0.2, 0.14, o.k === 'glass' || o.k === 'new' || o.k === 'hotel' ? 'lnMetal' : 'lnPaleP', { under: true });
    }); k.at();
  }

  function dome(k, x, z, y, r) { var Q = [[r * 1.05, y], [r * 1.05, y + 0.35], [r, y + 0.4], [r, y + 0.9]], i; for (i = 0; i <= 7; i++) Q.push([Math.max(0.28, r * Math.cos(i / 7 * 1.45)), y + 0.9 + r * 1.1 * Math.sin(i / 7 * 1.45)]); var t = Q[Q.length - 1][1]; Q.push([0.28, t + 0.9], [0.02, t + 1.3]); k.lathe(x, z, Q, 14, 'vCopper'); k.box(x, z, 0.1, 0.1, t + 1.2, t + 2.7, 'vGold', P0); k.box(x, z, 0.8, 0.1, t + 2, t + 2.12, 'vGold', P0); }
  function star(k, x, y, r, z, s) { [0, 1].forEach(function (e) { var P = [], i; for (i = 0; i < 3; i++) { var a = Math.PI / 2 + e * Math.PI + i * Math.PI * 2 / 3; P.push([x + Math.cos(a) * r, y + Math.sin(a) * r]); } for (i = 0; i < 3; i++) V.stroke(k, P[i][0], P[i][1], P[(i + 1) % 3][0], P[(i + 1) % 3][1], r * 0.14, z + e * 0.012, s); }); }
  function shell5(k, x, y, r, z, s) { for (var i = 0; i < 7; i++) { var a = Math.PI * (0.06 + 0.88 * i / 6); V.stroke(k, x, y, x + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.17, z + (i % 2) * 0.03, s); } V.slab(k, x - r * 0.35, x + r * 0.35, y - r * 0.12, y + r * 0.1, z + 0.05, s); }
  function arched(k, x, w, h, z, s) { k.quad([x - w / 2, 0.15, z], [x + w / 2, 0.15, z], [x + w / 2, h, z], [x - w / 2, h, z], 'vDoor'); var P = [], i; for (i = 0; i <= 10; i++) P.push([x + Math.cos(i * Math.PI / 10) * w / 2, h + Math.sin(i * Math.PI / 10) * w / 2, z]); k.poly(P, 'lnDark', { n: [0, 0, 1] }); V.ring(k, x, h, w, 0.3, 0.16, s); [-1, 1].forEach(function (e) { V.slab(k, Math.min(x + e * w / 2, x + e * (w / 2 + 0.3)), Math.max(x + e * w / 2, x + e * (w / 2 + 0.3)), 0.1, h, 0.16, s); }); }
  function pray(k, r, o, f, l, g, H) {   // doors, name, sign of the faith; the gable of a plain church
    var q = holy(r), t = q[0], x = l / 2, s = 'lnPaleP', jew = /syn|shul/.test(t), n = q[1], top = Math.min(3.1, g - 0.9), two = l > 11 && /bath|syn|twin/.test(t);
    if (!f.main) return;
    V.slab(k, x - Math.min(l / 2 - 0.1, 2.6), x + Math.min(l / 2 - 0.1, 2.6), 0, 0.17, 0.9, s);
    if (t === 'house' || t === 'mod') { doors(k, x, 1.9, 2.6, 0.06); V.slab(k, x - 1.35, x + 1.35, 2.6, 2.9, t === 'mod' ? 1.5 : 0.4, t === 'mod' ? 'lnMetal' : s, { under: true }); } else (two ? [l * 0.2, l * 0.8] : [x]).forEach(function (u) { arched(k, u, Math.min(1.9, l * 0.3), Math.max(1.9, top - 0.95), 0.07, s); });
    if (two) for (var i = 0; i < 3; i++) { var u = l * (0.36 + i * 0.14); k.quad([u - 0.5, 1.1, 0.05], [u + 0.5, 1.1, 0.05], [u + 0.5, 2.9, 0.05], [u - 0.5, 2.9, 0.05], 'vSashK', { fl: 1 }); V.slab(k, u - 0.65, u + 0.65, 0.95, 1.1, 0.12, s); }
    if (n) { var h = Math.min(0.42, (l - 1.2) / V.width(n, 1)), w = V.width(n, h) / 2 + 0.3, y = Math.max(3.05, g - 0.75); V.slab(k, x - w, x + w, y, y + h * 1.9, 0.12, s, { under: true }); V.text(k, n, x, y + h * 0.45, h, 0.14, 'vBlack', { w: 1.1 }); }
    if (H < g + 2.5) return;
    if (t === 'bath') { [0.2, 0.8].forEach(function (e) { shell5(k, l * e, top + 0.42, 0.62, 0.12, s); }); for (i = 0; i <= 4; i++) V.slab(k, Math.min(l - 0.6, 0.05 + i * (l - 0.65) / 4), Math.min(l - 0.6, 0.05 + i * (l - 0.65) / 4) + 0.55, g + 0.25, H - 0.6, 0.16, s); }
    var ey = H - 1.5; if (jew) star(k, x, ey, 0.55, 0.1, 'vGold'); else if (t !== 'bath') V.cross(k, x, t === 'mod' ? H - 2.6 : H + (t === 'church' && l < 18 ? l * 0.2 + 0.5 : 0.7), t === 'mod' ? 0.2 : -0.15, 1.7, 'vGold', 0.14);
    if (t === 'church' && l < 18) { var G = [[0, H - 0.05, 0.03], [l, H - 0.05, 0.03], [l, H + 0.7, 0.03], [x, H + l * 0.2 + 0.7, 0.03], [0, H + 0.7, 0.03]], B = G.map(function (p) { return [p[0], p[1], -0.32]; }).reverse(); k.poly(G, o.P, { n: [0, 0, 1] }); k.poly(B, o.P, { n: [0, 0, -1] }); [[4, 3], [3, 2]].forEach(function (e) { var a = G[e[0]], b = G[e[1]]; k.quad([a[0], a[1], 0.18], [b[0], b[1], 0.18], [b[0], b[1], -0.4], [a[0], a[1], -0.4], s, P0); k.quad([a[0], a[1] - 0.28, 0.18], [b[0], b[1] - 0.28, 0.18], [b[0], b[1], 0.18], [a[0], a[1], 0.18], s, P0); }); if (H > 9) { V.disc(k, x, H + 0.1, 0.62, 0.06, 'vPane'); V.ring(k, x, H + 0.1, 1.24, 0.2, 0.12, s); } }
  }
  function flag(k, x, y) { k.tube([[x, y, 0.1], [x, y + 1.9, 2.6]], 0.045, 5, 'vSteel'); function at(u, v) { return [x + Math.sin(u * 5) * 0.06, y + 1.8 - u * 1.25 - v, 2.5 - u * 1.6 + v * 0.1]; } function bit(a, b, c, d, s) { var Q = [at(a, c), at(b, c), at(b, d), at(a, d)]; k.poly(Q, s, { n: [1, 0, 0] }); k.poly(Q.slice().reverse(), s, { n: [-1, 0, 0] }); } for (var i = 0; i < 7; i++) bit(i < 4 ? 0.42 : 0, 1, i / 7, (i + 1) / 7, i % 2 ? 'lnFlagG' : 'lnFlagR'); bit(0, 0.42, 0, 4 / 7, 'lnFlagB'); }
  function doors(k, x, w, h, z) { k.quad([x - w / 2, 0.15, z], [x + w / 2, 0.15, z], [x + w / 2, h, z], [x - w / 2, h, z], 'vDoor'); }
  function hedge(k, x0, x1) { if (x1 - x0 < 1.6) return; V.slab(k, x0, x1, 0.1, 0.5, 0.75, 'lnFootP', { z0: 0.15 }); V.slab(k, x0 + 0.06, x1 - 0.06, 0.45, 0.95, 0.69, 'lnHedge', { z0: 0.21 }); }
  function numeral(r) { var m = /^\d+/.exec(r[0]); return m ? m[0] : ''; }
  function lobby(k, r, o, x, w, big) {   // glass doors, a canopy, the number
    var h = Math.min(3, o.g - 0.7); V.slab(k, x - w / 2 - 0.22, x - w / 2, 0.1, h + 0.12, 0.2, 'lnDark'); V.slab(k, x + w / 2, x + w / 2 + 0.22, 0.1, h + 0.12, 0.2, 'lnDark'); k.quad([x - w / 2, 0.15, 0.08], [x + w / 2, 0.15, 0.08], [x + w / 2, h, 0.08], [x - w / 2, h, 0.08], 'lnHall', { fl: 1 });
    if (big && o.k === 'post') { var c = 'aw' + ['Green', 'Navy', 'Wine', 'Black'][o.h % 4], u = w / 2 + 0.3, y = 2.75, z = 3; k.quad([x - u, y, z], [x + u, y, z], [x + u, y + 0.35, 0.2], [x - u, y + 0.35, 0.2], c, P0); k.quad([x - u, y - 0.35, z], [x + u, y - 0.35, z], [x + u, y, z], [x - u, y, z], c, P0); [-u, u].forEach(function (d) { k.leaf([[x + d, y - 0.35, 0.2], [x + d, y - 0.35, z], [x + d, y, z], [x + d, y + 0.35, 0.2]], c); k.tube([[x + d, 0.15, z - 0.08], [x + d, y, z - 0.08]], 0.03, 5, 'vSteel'); }); V.text(k, numeral(r), x, y - 0.29, 0.22, z + 0.02, 'vCream', { w: 1 }); }
    else { V.slab(k, x - w / 2 - 0.5, x + w / 2 + 0.5, h + 0.12, h + 0.34, 1.6, 'lnMetal', { under: true }); V.text(k, numeral(r), x, h + 0.42, 0.3, 0.16, o.foot === 'lnPale' ? 'vBlack' : 'vWhite', { w: 1.1 }); }
  }
  function detail(k, r) {
    var o = facts(r), low = !!RP.R && RP.R.qname === 'low', seq = 0; k.at();
    o.F.forEach(function (f) {
      var l = V.front(k, f.a, f.b), own = r.real && r.real[f.i], i, x, y, H = f.H, g = Math.min(o.g, H), h = o.h + f.i * 13, fl = H > g + 1.6 ? levels(o, g, H) : 0, m = Math.max(1, Math.round(l / LOOK[o.look].bay)), u = (l - 1.4) / m, X = function (q) { return 0.7 + (q + 0.5) * u; };
      // the street floor
      if (o.k === 'shop' && !own) { var n = Math.max(1, Math.round(l / 6)), b = (l - 0.4) / n; if (l > 3.4) for (i = 0; i < n; i++) { var q = LOW[(h + seq++ * 5) % LOW.length]; V.shop(k, 0.2 + i * b + 0.06, 0.2 + (i + 1) * b - 0.06, Math.min(g - 0.15, 3.9), { c: q[1], name: b > 2.8 ? q[0] : null, aw: q[2] }, true); } }
      else if (o.k === 'garage') { n = Math.max(1, Math.min(4, Math.round(l / 7))); b = (l - 1) / n; for (i = 0; i < n; i++) { x = 0.5 + (i + 0.5) * b; var d = Math.min(4.4, b - 1) / 2, t = Math.min(3.9, g - 0.5); if (d < 0.6) continue; k.quad([x - d, 0.12, 0.05], [x + d, 0.12, 0.05], [x + d, t, 0.05], [x - d, t, 0.05], 'lnRoll'); V.slab(k, x - d - 0.15, x + d + 0.15, t, t + 0.3, 0.1, 'lnDark', { under: true }); } if (f.main && l > 7 && g > 4) V.sign(k, l / 2 - 2, l / 2 + 2, g - 0.05, g + 0.6, 0.2, 'vWhite', h % 2 ? 'PARKING' : 'WAREHOUSE', 'awNavy'); }
      else if (o.k === 'pray') pray(k, r, o, f, l, g, H);
      else if (o.k === 'fire') { n = f.main ? Math.max(1, Math.min(3, Math.floor(l / 6))) : 0; b = l / Math.max(1, n); for (i = 0; i < n; i++) { x = (i + 0.5) * b; t = Math.min(4.2, g - 0.4); k.quad([x - 1.95, 0.12, 0.06], [x + 1.95, 0.12, 0.06], [x + 1.95, t, 0.06], [x - 1.95, t, 0.06], 'lnRed'); k.quad([x - 1.6, 1.9, 0.08], [x + 1.6, 1.9, 0.08], [x + 1.6, 2.6, 0.08], [x - 1.6, 2.6, 0.08], 'vPane'); [-1, 1].forEach(function (e) { V.slab(k, x + e * 2.12 - 0.17, x + e * 2.12 + 0.17, 0.1, t, 0.16, 'lnPaleP'); V.lantern(k, x + e * 2.5, 2.9, 0.25, 0.5, 'lnRed'); }); V.slab(k, x - 2.3, x + 2.3, t, t + 0.35, 0.18, 'lnPaleP', { under: true }); } if (f.main) { V.sign(k, l / 2 - 3.4, l / 2 + 3.4, g + 0.1, g + 0.8, 0.14, 'lnRed', r[13], 'vGold'); if (H > 9) flag(k, l * 0.2, g + 1.4); } }
      else if (o.k === 'school') {
        if (f.main) { x = l / 2; V.slab(k, x - 2.6, x + 2.6, 0, 0.16, 1.5, 'lnPaleP'); [-1, 1].forEach(function (e) { doors(k, x + e * 0.95, 1.6, 2.7, 0.09); }); [-2, 0, 2].forEach(function (e) { V.slab(k, x + e * 1.02 - 0.2, x + e * 1.02 + 0.2, 0.1, 3, 0.26, 'lnPaleP'); });
          if (o.look === 'old') { V.slab(k, x - 2.6, x + 2.6, 3, 3.75, 0.36, 'lnPaleP', { under: true }); V.text(k, r[13] || 'PUBLIC SCHOOL', x, 3.22, Math.min(0.34, 4.8 / V.width(r[13] || 'PUBLIC SCHOOL', 1)), 0.38, 'vBlack', { w: 1.1 }); } else { V.slab(k, x - 4.2, x + 4.2, 3, 3.3, 2.6, 'lnMetal', { under: true }); V.text(k, r[13] || 'SCHOOL', x, 3.42, Math.min(0.5, 7.6 / V.width(r[13] || 'SCHOOL', 1)), 0.12, 'vSteel', { w: 1.2 }); } if (H > 7) flag(k, Math.min(l - 1, x + 4), Math.min(H - 2.5, g + 1)); }
        else if (l > 14) { doors(k, l * 0.3, 1.7, 2.6, 0.09); V.slab(k, l * 0.3 - 1.1, l * 0.3 + 1.1, 2.6, 2.95, 0.3, 'lnPaleP', { under: true }); }
        if (o.look === 'old' && !low) for (i = 0; i <= m; i += 2) V.slab(k, Math.max(0.05, 0.7 + i * u - 0.35), Math.min(l - 0.05, 0.7 + i * u + 0.35), g + 0.2, H - 0.7, 0.14, 'lnPaleP', { top: false });
      } else if (!own) { if (f.main) { x = o.k === 'hotel' || l < 9 ? l / 2 : l * (0.35 + h % 3 * 0.15); d = Math.min(3.2, l * 0.4); lobby(k, r, o, x, d, true); if (o.k !== 'pre' && o.k !== 'hotel') { hedge(k, 0.4, x - d / 2 - 1.1); hedge(k, x + d / 2 + 1.1, l - 0.4); } } else if (o.k === 'post' || o.k === 'bay') hedge(k, 0.5, Math.min(l - 0.5, 14)); }
      else if (f.main && l > 14) { V.lantern(k, 0.4, 2.5, 0.2, 0.4); }
      if (f.main && o.k === 'hotel') { var nm = INNS[o.h % INNS.length], s = Math.min(0.5, (l - 1) / V.width(nm, 1)); var hw = V.width(nm, s) / 2 + 0.4; V.slab(k, l / 2 - hw, l / 2 + hw, o.g + 0.24, o.g + 0.46 + s * 1.35, 0.16, 'lnDark', { under: true }); V.text(k, nm, l / 2, o.g + 0.36, s, 0.2, 'neonWarm', { neon: 0.03 }); if (H > 15) [-1, 1].forEach(function (e) { V.blade(k, l - 0.6, 7, 0.3, 'HOTEL', 0.8, e, 'lnDark', 'neonWarm', 6.4); }); }
      if (/PRECINCT/.test(r[13]) && f.main) [-1, 1].forEach(function (e) { V.lantern(k, l * (0.35 + o.h % 3 * 0.15) + e * 2.1, 2.4, 0.3, 1, 'vGreen'); });
      if (r[13] && f.main && !/school|fire/.test(o.k)) V.sign(k, l / 2 - Math.min(4.5, l * 0.42), l / 2 + Math.min(4.5, l * 0.42), g + 0.25, g + 0.95, 0.16, 'lnDark', r[13], 'vWhite');
      // the floors above
      if (!fl) return; var fh = (H - (H > o.main - 1 ? 0.8 : 0) - g) / fl;
      if (o.look === 'glass') { for (i = 1; i < fl; i++) V.slab(k, 0, l, g + i * fh - 0.13, g + i * fh + 0.13, 0.12, 'lnMetal', { noEnds: true, under: i < 5 }); if (!low && h % 2) for (i = 0; i <= m; i += 2) V.slab(k, Math.min(l - 0.1, 0.7 + i * u) - 0.04, Math.min(l - 0.1, 0.7 + i * u) + 0.04, g + 0.2, H - 0.2, 0.22, 'lnMetal', { top: false }); }
      else if (o.k === 'new' || o.k === 'hotel') { for (i = 1; i < fl; i++) if (h % 3 || i % 3 === 0) V.slab(k, 0, l, g + i * fh - 0.1, g + i * fh + 0.08, 0.07, h % 2 ? 'lnMetal' : 'lnDark', { noEnds: true }); }
      else if (o.k === 'pre') { if (fl > 4) V.run(k, 0, l, g + fh - 0.15, V.belt(0.3, 0.16), 'lnPaleP'); if (fl > 3) V.run(k, 0, l, g + (fl - 1) * fh - 0.15, V.belt(0.35, 0.22), 'lnPaleP'); }
      else if (o.look !== 'pray') for (i = 1; i <= Math.min(fl, low ? 4 : 9); i++) { y = g + (i - 1) * fh; V.slab(k, 0, l, y + LOOK[o.look].sill * fh / LOOK[o.look].fh - 0.14, y + LOOK[o.look].sill * fh / LOOK[o.look].fh, 0.07, o.k === 'post' ? 'lnFootP' : 'lnPaleP', { noEnds: true }); }
      if (/post|bay|pre/.test(o.k)) for (i = 0; i < m; i++) for (y = 0; y < Math.min(low ? 3 : 7, fl); y++) if ((i * 37 + y * 53 + h) % 9 === 0) k.box(X(i) - 0.35, 0.2, 0.62, 0.42, g + y * fh + LOOK[o.look].sill, g + y * fh + LOOK[o.look].sill + 0.4, 'lnMetal', P0);
      if (o.k === 'pre' && !r[13] && r[11] < 1929 && fl > 2 && fl < 7 && l > 6 && /brick/.test(E.WALLS[r[5]][0])) for (i = 0; i < (l > 26 && !low ? 3 : l > 14 ? 2 : 1); i++) { var ys = []; for (y = 0; y < fl; y++) ys.push(g + y * fh + 0.45); n = l > 26 && !low ? 3 : l > 14 ? 2 : 1; V.escape(k, (i + 0.5) * l / n, 3.9, ys, { bars: low ? 0.8 : 0.42, cor: H }); }
    }); k.at();
  }
  V.BLOCKS.push(E.NEW.filter(function (r) { return !/school|fire|pray/.test(r[6]) && !/PRECINCT|HEALTH/.test(r[13]); }));      // (so that V.realShops looks for the City's shops at them; villageblocks.js has made its own by now)
  var G = {}; E.NEW.forEach(function (r) { var c = Math.floor(r[1] / 128) + '_' + Math.floor(r[2] / 128); (G[c] = G[c] || []).push(r); });
  Object.keys(G).forEach(function (c) { G[c].forEach(function (r, i) {
    L.add('lenew' + c + '_' + i, { local: true, x: r[1], z: r[2], near: Math.max(36, Math.min(50, 30 + Math.sqrt(Math.abs(L.area(r[3]))) * 0.6)), high: Math.min(r[4], 14), cut: [[r[1], r[2], 0.8]], outline: r[3], shell: function (k) { shell(k, r); }, detail: function (k) { detail(k, r); } });
  }); });
})();
