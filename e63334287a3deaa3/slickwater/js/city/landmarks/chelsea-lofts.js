/*
 * The loft, store and office buildings of Ladies' Mile, Madison Square North and the gallery streets of West Chelsea: each from its record in the landmark
 * commission's data (chelsealofts.js, made by tools/landmarks/chelsea-lofts.py). A front has three parts, as they were built from about 1880 to 1930:
 * a base of two floors (show windows and signs below), a plain shaft, and a top of one or two floors with arches under a deep cornice.
 *   beaux   stone base, wide windows in threes, arches and a heavy cornice at the top     round   brick with arches at the top of tall piers, a corbelled cornice
 *   gothic  thin piers that run up through the roof line, dark panels between floors      plain   brick or concrete piers, steel sash from pier to pier, no cornice
 *   iron    a front of cast iron (the Villages' V.iron)
 * LOOK corrects by address what the record does not say.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, V = RP.Villages, D = L.D, PI = Math.PI, P0 = { plain: true };
  // open: a shop in every bay, no roll gate · boards: painted panels in some of the sashes above · blade: a tall sign that stands out, [metres from the left end of side `side`, words]
  var LOOK = { '558 7 Av': { c: 'dark', open: true, boards: true, side: 3, blade: [29.6, 'BIFF & POW'] } };   // (the low black corner of West 40th, after an open photo of 2023; the comics upstairs)
  // which lofts have windows and no shops on the street: r[11] is 1 (a school, a parish house), or r[11] is a list (the low wings at the back, from the newer tools) and no shop is known along its
  // wall: those by name. (A list alone does not say it: for a while it took the shops from 213 lofts.) After new lofts with a list: look for a front of shops.bin along each wall
  var NOSHOP = {}; '10 Jones|10-16 Bleecker|107-109 West 13th|115 East 54th|119 East 54th|120 East 55th|123-127 Bank|125 East 56th|140 Sullivan|155-161 Waverly Place|16 East 55th|171-173 MacDougal|209 West 40|215 West 40|221 East 30th|23 Jane|238 East 26th|242 West 38|245 West 55|25 Jane|253 West 35|27-31 Bleecker|32-36 Bleecker|320 East 57th|326 West 48|33-37 Bethune|357-359 West 12th|383-389 Lafayette|39 West 8th|4-6 Washington Place|402-408 Lafayette|408 West 58|415 East 57th|429 West 53|43 Great Jones|430 East 57th|430 West 55|432 West 45|438 West 51|442 West 49|444 East 57th|451 West 54|455 East 57th|46 Great Jones|5 Av 2498|5 Av 2596|50 Bond|500 Madison Av|53 Downing|55 Great Jones|59 Bank|59-61 Barrow|605 West 47|615 West 50|620 West 52|633 West 44|634 West 52|68 Jane|7-9 Bond|715-727 Broadway|759 Greenwich|777-781 Washington|88-90 Jane|Av C 2646|Av D 2580|E 10 St 829|E 10 St 843|E 11 St 822|E 11 St 857|E 11 St 873|E 12 St 822|E 12 St 843|E 13 St 810|Mercer St 846|Morton St -174|Perry St -496|Vandam St -14|W 13 St 381|Washington Pl 817'.split('|').forEach(function (n) { NOSHOP[n] = 1; });
  function plain(r) { return Array.isArray(r[11]) ? NOSHOP[r[0]] : r[11]; }
  var WALL = { lime: ['stone', '#b3a994'], marble: ['stone', '#c4c0b4'], terra: ['stucco', '#bfb49c'], buff: ['brickbuff', '#a59473'], tan: ['brickbuff', '#8a785f'], red: ['brick', '#7d5548'], deep: ['brick', '#624037'], brown: ['stone', '#6b5546'], grey: ['concrete', '#99978f'], dark: ['stucco', '#403f42'] };
  var TRIM = { lime: 'lime', marble: 'marble', terra: 'terra', buff: 'terra', tan: 'lime', red: 'lime', deep: 'brown', brown: 'brown', grey: 'grey', dark: 'dark' };
  Object.keys(WALL).forEach(function (c) {
    var n = 'lf' + c, w = WALL[c], f = /red|deep|brown/.test(c) ? '#26302b' : '#34352f';
    S(n, { kind: 1, bay: 5.4, fh: 4, w: 4.3, h: 2.55, sill: 0.8, n: 3, mw: 0.2, dep: 0.36, px: 1, py: 2, fr: 0.07, tex: w[0], wall: w[1], mu: f, bl: 0.4, lit: 0.9, e: 0.7, rough: 0.85 });
    S(n + 'S', { bay: 3.1, w: 2.0, n: 2, mw: 0.16 }, n); S(n + 'V', { span: 1, sp: '#4b4a44', w: 4.5, h: 2.7 }, n); S(n + 'N', { bay: 2.7, w: 1.9, n: 2, mw: 0.1, span: 1, sp: '#5a5850', h: 2.6 }, n);
    S(n + 'A', { kind: 5, bay: 2.7, w: 1.8, h: 3.2, sill: 0.5, n: 1, px: 2 }, n); S(n + 'F', { w: 4.7, h: 3.1, sill: 0.5, n: 1, px: 6, py: 4, fr: 0.045, mw: 0.1, bl: 0.12 }, n);
    S(n + 'B', { bay: 5.4, fh: 4.4, w: 4.3, h: 3.4, sill: 0.5, n: 3, py: 2, dep: 0.45, bl: 0.2 }, n); S(n + 'G', { bay: 5.4, fh: 5, w: 4.4, h: 3.5, sill: 0.55, n: 1, px: 3, py: 1, dep: 0.5, bl: 0, lit: 3 }, n);
    S(n + 'P', { kind: 0 }, n); S(n + 'R', { kind: 0, jh: 0.62, jw: 1.2 }, n); S(n + 'K', { bay: 4.2, w: 1.5, h: 1.9, sill: 1, n: 1, mw: 0, px: 3, py: 4, fr: 0.045, dep: 0.16, tex: 'brick', wall: c === 'buff' || c === 'terra' || c === 'lime' ? '#8a7a68' : '#6d544a', e: 1.6 }, n);
  });
  S('lfBoard', { kind: 0, tex: 'stucco', wall: '#6a2468', rough: 0.6 }); S('lfBurst', { kind: 0, tex: 'stucco', wall: '#d9a92c', rough: 0.6 });
  var PT = ['black', 'green', 'red', 'navy', 'wood', 'cream', 'teal', 'grey'];
  function hash(s) { var h = 7, i; for (i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }
  // the parts of a building: heights of base, shaft and top, and what each is made of
  function parts(r) {
    if (r.q) return r.q; var o = LOOK[r[0]] || {}, H = r[4], c = o.c || r[5], t = o.t || r[6], st = o.st || r[7], h = hash(r[0]), hc = { beaux: 1.7, round: 1.2, gothic: 0.6, plain: 0.5, iron: 1.4 }[t], g = st === 1 ? H - hc : Math.min(st > 4 ? 5 : 4.6, st < 4 ? (H - hc) * (st < 3 ? 0.56 : 0.42) : 9), f = st === 1 ? 1 : (H - hc - g) / (st - 1), nt = st > 7 ? 2 : st > 3 ? 1 : 0, nb = st > 5 && t !== 'plain' ? 1 : 0;
    return (r.q = { H: H, c: c, t: t, st: st, h: h, hc: hc, g: g, f: f, nt: nt, nb: nb, y1: g + nb * f, y2: H - hc - nt * f, tr: TRIM[c], west: r[1] < -500, meat: !!r[10], sty: o.sty || (t === 'plain' ? 'F' : t === 'gothic' ? 'N' : t === 'round' ? 'V' : ['', '', 'S', 'V'][h % 4]) });
  }
  // the street sides next to each other are one front: their corners, right to left as seen from the street
  function runs(r) {
    if (r.runs) return r.runs; var P = r[3], n = P.length / 2, F = r[8], used = {}, out = []; if (F.length === n) return (r.runs = [{ P: P, open: false }]);
    F.forEach(function (i) { if (used[i] || F.indexOf((i + n - 1) % n) >= 0) return; var Q = [P[i * 2], P[i * 2 + 1]], j = i; while (F.indexOf(j) >= 0 && !used[j]) { used[j] = 1; j = (j + 1) % n; Q.push(P[j * 2], P[j * 2 + 1]); } out.push({ P: Q, open: true }); }); return (r.runs = out);
  }
  function edges(r, fn) { r[8].forEach(function (i) { var s = V.side(r[3], i), len = V.front(k0, s[0], s[1]); if (len > 1.2) fn(len, i, s); }); k0.at(); } var k0 = null;
  function shell(k, r) {
    var q = parts(r), P = r[3], n = P.length / 2, w = 'lf' + q.c, tr = 'lf' + q.tr, i; k.at(); V.body(k, P, q.H, { fronts: r[8], par: q.t === 'plain' || q.t === 'gothic' ? 0.9 : 0.4, s: w + 'P' });
    // light in the walls at the back and over the neighbours
    for (i = 0; i < n; i++) if (r[8].indexOf(i) < 0) { var j = (i + 1) % n, a = P[i * 2], b = P[i * 2 + 1], c = P[j * 2], d = P[j * 2 + 1], l = Math.hypot(c - a, d - b), e = 0.03; if (l < 9) continue; k.wall(a + (d - b) / l * e, b - (c - a) / l * e, c + (d - b) / l * e, d - (c - a) / l * e, 1, q.H - 0.6, w + 'K', { fl: q.st }); }
    k0 = k; edges(r, function (len, i, s) {
      if (q.t === 'iron') { V.iron(k, { a: s[0], b: s[1], H: q.H, st: q.st, g: q.g, n: Math.max(2, Math.round(len / 2.6)), c: ['cream', 'white', 'grey', 'tan'][q.h % 4], t: ['c', 'p', 'v'][q.h % 3], k: 4, h: 1.4 }, false); return; }
      var m = Math.max(1, Math.round((len - 1.4) / 5.4)), W = function (y0, y1, st, o) { k.wall(len, 0, 0, 0, y0, y1, st, o); };
      W(0, q.g, (q.nb ? tr : w) + 'G', { n: m, fl: 1 }); if (q.nb) W(q.g, q.y1, tr + 'B', { n: m, fl: 1 }); var ns = Math.round((q.y2 - q.y1) / q.f); if (ns > 0) W(q.y1, q.y2, w + q.sty, { n: /[SN]/.test(q.sty) ? m * 2 : m, fl: ns });
      if (q.nt) W(q.y2, q.H - q.hc, (q.t === 'beaux' ? tr : w) + (q.t === 'beaux' || q.t === 'round' ? 'A' : q.sty), { n: q.t === 'plain' ? m : m * 2, fl: q.nt }); W(q.H - q.hc, q.H, (q.t === 'beaux' ? tr : w) + 'P'); if (q.meat) awning(k, len, q, false);
    }); k.at(); if (q.t === 'iron') return up(k, r, q, w);
    runs(r).forEach(function (u) {
      var o = { open: u.open }; if (q.t === 'beaux') { D.crown(k, u.P, q.H - q.hc + 0.2, tr + 'P', Math.min(1.5, 0.7 + q.H * 0.014), o); D.band(k, u.P, q.y1 - 0.3, tr + 'P', 0.34, o); if (q.nt) D.band(k, u.P, q.y2 - 0.3, tr + 'P', 0.3, o); }
      else if (q.t === 'round') { D.crown(k, u.P, q.H - q.hc + 0.1, w + 'P', 0.8, o); D.band(k, u.P, q.y1 - 0.3, tr + 'P', 0.3, o); } else D.band(k, u.P, q.H - 0.5, tr + 'P', 0.18, o);
    }); up(k, r, q, w);
  }
  // the meatpackers' awning: a flat iron roof over the whole sidewalk, hung on rods from the wall, with a deep ribbed edge and the rail the meat went along under it
  function awning(k, len, q, near) {
    var y = Math.min(q.g - 0.35, 4.1), z = 3.3, a = 0.15, b = len - 0.15, n = Math.max(2, Math.round(len / 3.4)), i, x; if (len < 5) return;
    if (!near) { k.quad([a, y, z], [b, y, z], [b, y + 0.12, 0], [a, y + 0.12, 0], 'mpTop', P0); k.quad([b, y - 0.1, z], [a, y - 0.1, z], [a, y - 0.02, 0], [b, y - 0.02, 0], 'mpUnder', P0); k.quad([a, y - 0.42, z], [b, y - 0.42, z], [b, y + 0.06, z], [a, y + 0.06, z], 'mpEdge'); [[a, -1], [b, 1]].forEach(function (e) { k.poly([[e[0], y - 0.42, z], [e[0], y + 0.06, z], [e[0], y + 0.12, 0], [e[0], y - 0.1, 0]], 'mpEdge', { n: [e[1], 0, 0] }); }); return; }
    for (i = 0; i <= n; i++) { x = a + 0.1 + (b - a - 0.2) * i / n; k.box(x, z / 2, 0.09, z, y - 0.24, y - 0.08, 'vIron', { plain: true, under: true }); if (y + 1.9 < q.H - 0.3) k.tube([[x, y + 1.9, 0.02], [x, y + 0.05, z - 0.35]], 0.022, 3, 'vIron'); } [1.1, 2.3].forEach(function (d) { k.box(len / 2, d, b - a, 0.05, y - 0.36, y - 0.24, 'vSteel', { plain: true, under: true }); });
  }
  S('mpTop', { kind: 2, bay: 0, fh: 0.6, h: 0.04, mw: 0, wall: '#54524c', sp: '#3d3b37', tex: 'stucco', grit: 1, e: 0 }); S('mpUnder', { kind: 0, tex: 'stucco', wall: '#4b4e4c', grit: 0.9 }); S('mpEdge', { kind: 2, bay: 0.22, fh: 50, h: 0, w: 0, mw: 0.09, wall: '#6a6d69', sp: '#6a6d69', mu: '#4a4d4a', tex: 'stucco', grit: 0.9, e: 0 });
  function up(k, r, q, w) {   // what stands on the roof, and a tank where there is none
    var P = r[3], x = 0, z = 0, n = P.length / 2, i; r[9].forEach(function (u) { var b = u[2] == null ? q.H : u[2]; if (u[2] === 0) { k.prism(u[1], 0, u[0], u[0] > 6.5 ? w + 'K' : w + 'P', { fl: Math.max(1, Math.round(u[0] / 4)) }); k.cap(u[1], u[0], 'vTar'); return; } k.prism(u[1], b, u[0], L.area(u[1]) > 120 ? w : w + 'P', { fl: Math.max(1, Math.round((u[0] - b) / 4)) }); k.cap(u[1], u[0], 'vTar'); });
    r[9].some(function (u) { var c = L.area(u[1]); if (u[2] === 0 || c < 30 || c > 160 || q.h % 2) return false; D.tank(k, (u[1][0] + u[1][4]) / 2, (u[1][1] + u[1][5]) / 2, u[0], 1.6); return true; }); if (r[9].some(function (u) { return u[2] !== 0; }) || q.h % 3 || q.H < 20) return; for (i = 0; i < n; i++) { x += P[i * 2] / n; z += P[i * 2 + 1] / n; } if (inside(P, x, z)) D.tank(k, x, z, q.H + 0.1, 1.7);
  }
  function inside(P, x, z) { var c = false, n = P.length / 2, i, j; for (i = 0, j = n - 1; i < n; j = i++) if ((P[i * 2 + 1] > z) !== (P[j * 2 + 1] > z) && x < (P[j * 2] - P[i * 2]) * (z - P[i * 2 + 1]) / (P[j * 2 + 1] - P[i * 2 + 1]) + P[i * 2]) c = !c; return c; }
  function detail(k, r) {
    var q = parts(r), tr = 'lf' + q.tr, w = 'lf' + q.c, no = 0; k.at(); k0 = k; edges(r, function (len, i, s) {
      var x; if (q.t === 'iron' && len * q.st > 60) {   // a wide one: only its columns, or it would take as much as ten others
        var ni = Math.max(2, Math.round(len / 2.6)), ic = 'i' + ['cream', 'white', 'grey', 'tan'][q.h % 4] + 'P', b, wi = (len - 0.84) / ni; for (b = 0; b <= ni; b++) { x = 0.42 + b * wi; V.slab(k, x - 0.22, x + 0.22, 0.1, q.g - 0.7, 0.24, ic, { top: false }); if (len * q.st < 250 || b % 2 === 0) V.slab(k, x - 0.15, x + 0.15, q.g, q.H - 1.4, 0.18, ic, { top: false }); } return;
      }
      if (q.t === 'iron') { V.iron(k, { a: s[0], b: s[1], H: q.H, st: q.st, g: q.g, n: Math.max(2, Math.round(len / 2.6)), c: ['cream', 'white', 'grey', 'tan'][q.h % 4], t: ['c', 'p', 'v'][q.h % 3], k: 4, h: 1.4 }, true); return; }
      if (len < 4) return; if (q.meat) awning(k, len, q, true); V.run(k, 0, len, q.g - 0.35, V.belt(0.42, 0.26), tr + 'P'); var m = Math.max(1, Math.round((len - 1.4) / 5.4)), bw = (len - 1.4) / m, a, base = q.nb ? tr : w, X = function (a) { return 0.7 + a * bw; };
      for (a = 0; a <= m; a++) {
        x = Math.max(0.42, Math.min(len - 0.42, X(a))); V.slab(k, x - 0.42, x + 0.42, 0.1, q.g - 0.4, 0.2, base + 'P'); V.slab(k, x - 0.5, x + 0.5, 0.1, 0.8, 0.28, base + 'P');
        if (q.nb) V.slab(k, x - 0.38, x + 0.38, q.g + 0.1, q.y1 - 0.4, 0.16, base + 'P');
        if (q.t === 'gothic') V.slab(k, x - 0.3, x + 0.3, q.y1, q.H + 1.3, 0.3, w + 'P'); else if (q.t === 'plain' || q.t === 'round') V.slab(k, x - 0.34, x + 0.34, q.y1, q.H - q.hc - (q.t === 'round' ? q.nt * q.f : 0), 0.18, w + 'P');
      }
      if (q.t === 'beaux' || q.t === 'round') { var c = Math.max(2, Math.round(len / 1.35)), ch = q.H - q.hc + 0.15; for (a = 0; a < c; a++) { x = (a + 0.5) * len / c; V.slab(k, x - 0.13, x + 0.13, ch, ch + 0.75, q.t === 'beaux' ? 0.7 : 0.4, (q.t === 'beaux' ? tr : w) + 'P', { under: true, top: false }); } }
      var o = LOOK[r[0]] || {}, fl; if (o.boards) for (a = 0; a < m; a++) for (fl = 0; fl < q.st - 1; fl++) if ((a + fl) % 3 !== 2) [-1, 1].forEach(function (d) {   // panels with a burst on them, two to a window
        var cx = X(a + 0.5) + d * 1.02, y0 = q.g + fl * q.f + 0.62, y1 = y0 + 2.75, cy = (y0 + y1) / 2, j; k.quad([cx - 0.88, y0, 0.05], [cx + 0.88, y0, 0.05], [cx + 0.88, y1, 0.05], [cx - 0.88, y1, 0.05], 'lfBoard', P0);
        for (j = 0; j < 4; j++) { var t = j * PI / 4 + d * 0.2, s1 = Math.sin(t), c1 = Math.cos(t), R = j % 2 ? 0.55 : 0.75; k.quad([cx - c1 * R, cy - s1 * R, 0.07 + j * 0.004], [cx + s1 * 0.14, cy - c1 * 0.14, 0.07 + j * 0.004], [cx + c1 * R, cy + s1 * R, 0.07 + j * 0.004], [cx - s1 * 0.14, cy + c1 * 0.14, 0.07 + j * 0.004], 'lfBurst', P0); }
      });
      if (o.blade && i === o.side) [-1, 1].forEach(function (d) { V.blade(k, o.blade[0], q.g + 0.3, 0.3, o.blade[1], 0.58, d, 'lfBoard', 'neonY'); });
      // the street floor: a door to the lofts in one bay, shops in the others: here only their joinery, as the glass, the goods and the names are the city's own (shopfront.js, shops.js)
      bays(r, q, i, m).forEach(function (v, a) {
        var x0 = X(a) + 0.5, x1 = X(a + 1) - 0.5, mid = (x0 + x1) / 2, h = q.h + a * 7 + i * 3;
        if (v.k === 'door') { V.slab(k, mid - 1.5, mid - 1.1, 0.1, 3.5, 0.34, tr + 'P'); V.slab(k, mid + 1.1, mid + 1.5, 0.1, 3.5, 0.34, tr + 'P'); V.slab(k, mid - 1.75, mid + 1.75, 3.5, 4.0, 0.5, tr + 'P', { under: true }); k.quad([mid - 1.1, 0.15, 0.06], [mid + 1.1, 0.15, 0.06], [mid + 1.1, 3.5, 0.06], [mid - 1.1, 3.5, 0.06], 'vDoor'); var num = /^\d+/.exec(r[0]); if (num) V.text(k, num[0], mid, 3.6, 0.28, 0.52, 'vBlack', { w: 1 }); if (h % 2) { V.lantern(k, mid - 1.3, 2.5, 0.5, 0.42); V.lantern(k, mid + 1.3, 2.5, 0.5, 0.42); } return; }
        if (v.k === 'none') return;   // (a school or a parish house: windows, no shops)
        if (v.k === 'gate') { k.quad([x0, 0.15, 0.05], [x1, 0.15, 0.05], [x1, 3.6, 0.05], [x0, 3.6, 0.05], 'lfGate'); return; }
        var c = 's' + v.c + 'P', g = shopTop(q), n = Math.max(2, Math.round((x1 - x0) / 1.75)), w = (x1 - x0 - 0.2) / n, j;
        V.slab(k, x0, x1, g - 0.9, g - 0.22, 0.16, c, { under: true }); V.run(k, x0, x1, g - 0.24, [[0.16, 0], [0.3, 0.1], [0.3, 0.2], [0, 0.24]], c); V.slab(k, x0, x0 + 0.2, 0, g - 0.9, 0.14, c); V.slab(k, x1 - 0.2, x1, 0, g - 0.9, 0.14, c); V.slab(k, x0, x1, 0, 0.5, 0.1, c);
        for (j = 1; j < n; j++) V.slab(k, x0 + 0.1 + j * w - 0.05, x0 + 0.1 + j * w + 0.05, 0.5, g - 0.9, 0.09, c, { top: false });
        x = x0 + 0.1 + (v.d + 0.5) * w; V.slab(k, x - 0.75, x + 0.75, 0, 0.16, 0.5, 'tstone'); k.quad([x - 0.5, 0.16, 0.11], [x + 0.5, 0.16, 0.11], [x + 0.5, 2.5, 0.11], [x - 0.5, 2.5, 0.11], 'vDoor');
      });
    }); k.at();
  }
  // what stands in each bay of side i: { k: 'door' to the lofts, 'gate', 'shop' or 'none' (windows: plain(r)), c: its paint, d: which of its panes is the door }
  function bays(r, q, i, m) {
    var door = m > 1 ? (q.h + i) % m : -1, out = [], a, h; for (a = 0; a < m; a++) { h = q.h + a * 7 + i * 3; out.push({ k: a === door ? 'door' : plain(r) ? 'none' : (q.meat ? h % 7 === 3 : q.west ? h % 3 === 0 : h % 5 === 4) && !(LOOK[r[0]] || {}).open ? 'gate' : 'shop', c: q.west ? ['grey', 'black', 'white'][h % 3] : PT[h % PT.length], d: h % 2 }); } return out;
  }
  function shopTop(q) { return Math.max(q.meat ? Math.min(q.g - 0.45, 3.6) : q.g - 0.45, Math.min(q.H - 0.3, 3.3)); }   // (under the meatpackers' awning, or nobody could read the name; and never lower than a door)
  // the same for the shops: one front a side, m bays wide, 0.7 m of pier at each end (loft: true)
  function lofts(r) {
    var q = parts(r), out = []; if (q.t !== 'iron' && !plain(r)) r[8].forEach(function (i) { var s = V.side(r[3], i), l = Math.hypot(s[1][0] - s[0][0], s[1][1] - s[0][1]), m = Math.max(1, Math.round((l - 1.4) / 5.4)); if (l >= 4) out.push({ a: s[0], b: s[1], H: q.H, g: q.g, n: m, e: 0.7, c: 'black', d: 0, loft: bays(r, q, i, m), top: shopTop(q), meat: q.meat }); }); return out;
  }
  S('lfGate', { kind: 2, bay: 0, fh: 0.12, h: 0.03, mw: 0, wall: '#6d706e', sp: '#4b4e4d', tex: 'stucco', grit: 0.8, e: 0 });
  V.loft = { shell: shell, detail: detail, fronts: lofts };   // (SoHo's tall lofts too: chelsea-soho.js)
  V.GRAND = V.GRAND || []; V.CHLOFTS.forEach(function (G) { G.forEach(function (r) { var q = parts(r); lofts(r).forEach(function (o) { o.r = r; o.G = G; V.GRAND.push(o); }); if (q.t === 'iron') r[8].forEach(function (i) {   // (what is between their columns: shopfront.js)
    var s = V.side(r[3], i), l = Math.hypot(s[1][0] - s[0][0], s[1][1] - s[0][1]); if (l > 2.6) V.GRAND.push({ a: s[0], b: s[1], H: q.H, g: q.g, n: Math.max(2, Math.round(l / 2.6)), c: ['cream', 'white', 'grey', 'tan'][q.h % 4], r: r, G: G }); }); }); });
  V.CHLOFTS.forEach(function (G, gi) {
    var c = G[0]; L.add('lofts' + gi, { local: true, rows: G, x: c[1], z: c[2], near: 62, high: 14, cut: G.map(function (r) { return [r[1], r[2], 0.8]; }), shell: function (k) { G.forEach(function (r) { shell(k, r); }); }, detail: G.map(function (r) { return function (k) { detail(k, r); }; }) });
  });
})();
