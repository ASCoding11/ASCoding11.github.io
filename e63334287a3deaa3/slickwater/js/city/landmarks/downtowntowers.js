/*
 * Ralph Walker's two brick mountains, from the landmark commission's reports: the Barclay-Vesey Building of 1923-27 (LP-1745) and the telegraph house at 60 Hudson Street
 * of 1928-30 (LP-1749). Both are brick down to a low plinth of granite. Barclay-Vesey: 19 bays by 23, a vaulted walk of twelve arches on Vesey Street that opens at both ends,
 * carved limestone round the shops and the second-floor windows, piers that rise over every setback, a crown of tall arched windows between buttresses. 60 Hudson: brick that
 * goes from dark red at the sidewalk to rose at the top, and a two-storey screen on the slanting line of Hudson Street with the three slabs standing back behind it.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, V = RP.Villages, S = L.style, D = L.D, P0 = { plain: true }, PU = { plain: true, under: true }, PN = { plain: true, top: false };
  function lenOf(e) { return Math.hypot(e[0][0] - e[1][0], e[0][1] - e[1][1]); }
  // the walls of one stage: windows counted for every side, short jogs left bare
  function stage(k, P, y0, y1, s, bay, fl, o) { k.prism(P, y0, y1, s, Object.assign({ t: 0.9, each: function (i, a, b, c, d) { var l = Math.hypot(c - a, d - b), n = Math.round((l - 0.8) / bay); return n < 1 ? { s: s + 'P' } : { n: n, e: 0.4, fl: fl }; } }, o || {})); }
  // the piers run on over the edge of a setback, a stone on each
  function teeth(k, P, y, bay, w, h, s, cap, every) {
    P = L.wound(P); for (var i = 0; i < P.length / 2; i++) { var e = V.side(P, i), l = lenOf(e), n = Math.round((l - 0.8) / bay), j; if (n < 1) continue; V.front(k, e[0], e[1]); for (j = 0; j <= n; j += every || 1) { var x = Math.max(w / 2, Math.min(l - w / 2, 0.4 + j * (l - 0.8) / n)); k.box(x, -0.3, w, 0.9, y - 0.6, y + h, s, { top: cap, plain: true }); } } k.at();
  }
  // a street front with openings cut in it. items: { x, w, h, spring?, P?, back?, deep? } ; without a back you can walk through
  function ground(k, len, h, items, s, deep, edge) {
    k.face(0, 0, len, 0, 0, [0, 0, len, 0, len, h, 0, h], items.map(function (q) { return q.P || (q.rise ? k.arch(q.x, 0, q.w, q.h - q.rise, 8, q.rise) : [q.x - q.w / 2, 0, q.x + q.w / 2, 0, q.x + q.w / 2, q.h, q.x - q.w / 2, q.h]); }), s, { deep: deep, rim: false, edge: edge });
    items.forEach(function (q) { if (q.back) k.quad([q.x - q.w / 2, 0, -deep], [q.x + q.w / 2, 0, -deep], [q.x + q.w / 2, q.h, -deep], [q.x - q.w / 2, q.h, -deep], q.back, { u: q.u || 0 }); });
  }
  function plinth(k, len, items, h, s) { var x = 0; items.concat([{ x: len, w: 0 }]).forEach(function (q) { var b = q.x - q.w / 2; if (b - x > 0.1) V.slab(k, x, b, 0, h, 0.1, s); x = q.x + q.w / 2; }); }

  // ================================================================== the Barclay-Vesey Building
  S('bvB', { kind: 1, bay: 3.35, fh: 4.9, w: 1.55, h: 2.75, sill: 1.05, n: 1, dep: 0.34, px: 3, py: 2, span: 1, fr: 0.05, tex: 'brickbuff', wall: '#93836b', sp: '#7d6d58', mu: '#3b3a37', bl: 0.35, e: 0.4, rough: 0.85 }); S('bvBP', { kind: 0 }, 'bvB');
  S('bvL', { tex: 'stone', kind: 0, wall: '#cfc5b0', jh: 0.7, jw: 1.1, rough: 0.8 }); S('bvTile', { tex: 'herring', kind: 0, wall: '#b9a283', rough: 0.6 }); S('bvZ', { tex: 'stucco', kind: 0, wall: '#6d5634', metal: 0.7, rough: 0.42 });
  S('bvY', { tex: 'stucco', kind: 0, wall: '#a88a50', metal: 0.7, rough: 0.4 }); S('bvShop', { kind: 1, bay: 1.5, fh: 5.4, w: 1.38, h: 3.5, sill: 0.7, dep: 0.06, px: 1, py: 1, fr: 0.05, tex: 'stucco', wall: '#54442b', mu: '#6d5634', bl: 0, lit: 2.6, e: 0, rough: 0.5 }); S('bvGate', { kind: 0, tex: 'stucco', wall: '#3e4141', jh: 0.24, rough: 0.6, metal: 0.4 });
  S('bvTop', { kind: 5, bay: 7.4, fh: 11.8, w: 2.7, h: 9.4, sill: 0.7, px: 4, py: 7, dep: 0.6, fr: 0.06, span: 0, lit: 1.6 }, 'bvB');
  var B = D.barclayVesey.l, BP = L.wound(B[0][2]), G = 7.6, F = (52.1 - G) / 9;
  function sideTo(x, z) { return V.side(BP, V.facing(BP, x, z)); }
  var W = sideTo(290, 5405), E = sideTo(420, 5408), SO = sideTo(364, 5470), NO = sideTo(343, 5340), AR = 12, ARW = 5.4;
  // 19 bays: arch, 1, 3, 1, 1, the door over 3, 1, 1, 3, 1, arch; on both ends of the walk the arch by Vesey Street is open
  function bays(len, n, list, south) { var bw = (len - 1.2) / n, at = 0, out = []; list.forEach(function (q, m) { var c = 0.6 + (at + q[0] / 2) * bw; at += q[0]; if (q[1] === 'gap') return; var it = q[1] === 'arch' ? { x: c, w: 4.4, h: 5.6, rise: 1.3, back: 'bvShop' } : q[1] === 'door' ? { x: c, w: 6.6, h: 11.4, door: true } : q[1] === 'gate' ? { x: c, w: 11.2, h: 5.2, back: 'bvGate' } : { x: c, w: q[0] === 1 ? 1.9 : bw * q[0] - 1.9, h: 5.4, back: 'bvShop' }; if (south === m) { it.back = null; it.x = m ? len - 3.1 : 3.1; it.w = 3.9; it.open = true; } out.push(it); }); return out; }
  var LIST = [[2, 'arch'], [1], [3], [1], [1], [3, 'door'], [1], [1], [3], [1], [2, 'arch']], ITW = bays(lenOf(W), 19, LIST, 10), ITE = bays(lenOf(E), 19, LIST, 0), ITN = bays(lenOf(NO), 23, [[1], [2], [2], [2], [2], [4, 'gate'], [2], [2], [2], [2], [2]]);
  function front(k, len, items) {   // West Street and Washington Street: brick with the shops cut in, a stone porch two storeys high in the middle
    var d = items.filter(function (q) { return q.door; })[0], a = d.x - 5.05, b = d.x + 5.05, Y = G + F, z = -1.7, n = Math.round((len - 0.8) / 3.35), m = (n - 3) / 2;
    ground(k, len, G, items.filter(function (q) { return !q.door; }).concat([{ x: d.x, w: 10.1, h: G }]), 'bvBP', 0.7); k.wall(a, 0, 0, 0, G, Y, 'bvB', { n: m, e: 0.4, fl: 1, t: 0.9 }); k.wall(len, 0, b, 0, G, Y, 'bvB', { n: m, e: 0.4, fl: 1, t: 0.9 }); k.wall(len, 0, 0, 0, Y, 52.1, 'bvB', { n: n, e: 0.4, fl: 8, t: 0.9 });
    k.face(a, 0, b, 0, 0, [0, 0, b - a, 0, b - a, Y, 0, Y], [[5.05 - 3.3, 0, 5.05 + 3.3, 0, 5.05 + 3.3, 10.6, 5.05 + 2.5, 11.4, 5.05 - 2.5, 11.4, 5.05 - 3.3, 10.6]], 'bvL', { deep: -z, rim: false });
    k.flood = ['#ffdf9e', 0.7, 0.9, 0, 12]; k.quad([d.x - 3.3, 0, z], [d.x + 3.3, 0, z], [d.x + 3.3, 11.4, z], [d.x - 3.3, 11.4, z], 'bvZ', P0); k.flood = null;
  }
  function frontNear(k, len, items) {
    items.forEach(function (q) {
      var a = q.x - q.w / 2, b = q.x + q.w / 2, z = -1.7, j;
      if (q.door) {   // the bronze: three pairs of doors, a screen of stems and leaves over them, a lantern; the stone lintel with the feet of the great piers
        k.flood = ['#ffdf9e', 0.7, 0.9, 0, 12]; [-2.2, 0, 2.2].forEach(function (x) { [-0.5, 0.5].forEach(function (s) { k.quad([q.x + x + s - 0.42, 0.5, z + 0.1], [q.x + x + s + 0.42, 0.5, z + 0.1], [q.x + x + s + 0.42, 2.75, z + 0.1], [q.x + x + s - 0.42, 2.75, z + 0.1], 'winBig'); }); }); [-3.25, -1.1, 1.1, 3.25].forEach(function (x) { k.box(q.x + x, z + 0.2, 0.26, 0.4, 0, 4.1, 'bvZ', P0); k.lathe(q.x + x, z + 0.2, [[0.16, 4.1], [0.1, 4.5], [0, 4.9]], 4, 'bvZ', { flat: true }); });
        V.slab(k, a, b, 2.95, 3.6, z + 0.3, 'bvZ', { z0: z, under: true }); for (j = 0; j < 13; j++) { var x = a + 0.3 + j * (q.w - 0.6) / 12; V.slab(k, x - 0.05, x + 0.05, 3.6, 10.5, z + 0.2, 'bvZ', { z0: z, top: false }); if (j < 12) for (var u = 0; u < 7; u++) { var y = 4 + u * 0.94, c = x + 0.25; k.poly([[c, y, z + 0.1], [c + 0.17, y + 0.4, z + 0.12], [c, y + 0.8, z + 0.1], [c - 0.17, y + 0.4, z + 0.12]], u % 2 ? 'bvZ' : 'bvY', { n: [0, 0, 1] }); } }
        k.lathe(q.x, -0.7, [[0.1, 11.4], [0.1, 9.9], [0.42, 9.8], [0.36, 8.9], [0.05, 8.5]].reverse(), 6, 'crownwin', { flat: true }); k.flood = null;
        V.slab(k, q.x - 5, q.x + 5, G + F - 1.05, G + F - 0.1, 0.16, 'bvL', { under: true }); [-1.68, 1.68].forEach(function (x) { V.slab(k, q.x + x - 0.65, q.x + x + 0.65, 10.9, G + F + 1.5, 0.5, 'bvL', { under: true }); V.slab(k, q.x + x - 0.4, q.x + x + 0.4, 10.4, G + F + 2.2, 0.32, 'bvL', { under: true }); }); [[a - 0.55, a], [b, b + 0.55]].forEach(function (e) { V.slab(k, e[0], e[1], 0, 11.2, 0.18, 'bvL'); }); return;
      }
      if (q.rise) surround(k, q.x, q.w, q.h - q.rise, q.rise, 0.5); else { V.slab(k, a - 0.4, b + 0.4, q.h, G - 0.15, 0.14, 'bvL', { under: true }); }
      if (q.back) shop(k, a, b, q.h - (q.rise || 0), -0.7);
    });
    plinth(k, len, items, 1.0, 'granite'); second(k, len, 19, items.filter(function (q) { return q.door; })[0].x);
  }
  function surround(k, x, w, sp, rise, t) {   // the stone round an arch
    var N = 10, j; [-1, 1].forEach(function (s) { V.slab(k, x + (s < 0 ? -w / 2 - t : w / 2), x + (s < 0 ? -w / 2 : w / 2 + t), 1, sp, 0.12, 'bvL'); }); for (j = 0; j < N; j++) { var p = [j, j + 1].map(function (q) { var a = Math.PI * q / N; return [Math.cos(a), Math.sin(a)]; }), a = p[0], b = p[1]; k.quad([x + a[0] * w / 2, sp + a[1] * rise, 0.12], [x + a[0] * (w / 2 + t), sp + a[1] * (rise + t), 0.12], [x + b[0] * (w / 2 + t), sp + b[1] * (rise + t), 0.12], [x + b[0] * w / 2, sp + b[1] * rise, 0.12], 'bvL', { n: [0, 0, 1], plain: true }); }
  }
  function shop(k, a, b, h, z) {   // bronze: a sill, a transom of thin bars, a comb of little points along its top
    var n = Math.max(3, Math.round((b - a) / 0.62)), j, w = (b - a) / n; V.slab(k, a, b, h - 1.25, h - 1.1, z + 0.16, 'bvZ', { z0: z, under: true }); for (j = 1; j < n; j++) V.slab(k, a + j * w - 0.03, a + j * w + 0.03, h - 1.1, h - 0.3, z + 0.12, 'bvZ', { z0: z, top: false, noEnds: true });
    V.slab(k, a, b, h - 0.34, h - 0.2, z + 0.2, 'bvZ', { z0: z, under: true }); for (j = 0; j < n; j++) k.poly([[a + j * w, h - 0.2, z + 0.18], [a + (j + 1) * w, h - 0.2, z + 0.18], [a + (j + 0.5) * w, h + 0.14, z + 0.18]], 'bvZ', { n: [0, 0, 1] });
  }
  function second(k, len, n, skip) {   // the second floor's windows: a stone frame that ends in a carved peak, a band of keys under it; then the piers all the way up
    var bw = (len - 0.8) / n, j, y = G + 1.05; for (j = 0; j < n; j++) { var x = 0.4 + (j + 0.5) * bw; if (skip && Math.abs(x - skip) < 5) continue;
      [-1, 1].forEach(function (s) { k.quad([x + s * 0.95 - 0.17, y - 0.1, 0.1], [x + s * 0.95 + 0.17, y - 0.1, 0.1], [x + s * 0.95 + 0.17, y + 2.75, 0.1], [x + s * 0.95 - 0.17, y + 2.75, 0.1], 'bvL', P0); }); k.poly([[x - 1.12, y + 2.75, 0.1], [x + 1.12, y + 2.75, 0.1], [x + 1.12, y + 3, 0.1], [x + 0.6, y + 3.3, 0.1], [x + 0.35, y + 3.75, 0.1], [x, y + 3.95, 0.1], [x - 0.35, y + 3.75, 0.1], [x - 0.6, y + 3.3, 0.1], [x - 1.12, y + 3, 0.1]], 'bvL', { n: [0, 0, 1] });
      V.slab(k, x - 1.2, x + 1.2, y - 0.38, y - 0.08, 0.2, 'bvL', { under: true }); k.quad([x - 0.45, y - 0.85, 0.08], [x + 0.45, y - 0.85, 0.08], [x + 0.45, y - 0.38, 0.08], [x - 0.45, y - 0.38, 0.08], 'bvL', P0); }
    for (j = 0; j <= n; j++) { var c = Math.max(0.35, Math.min(len - 0.35, 0.4 + j * bw)); V.slab(k, c - 0.33, c + 0.33, G + F + 0.2, 52.6, 0.16, 'bvBP', { top: false }); }
  }
  var len, bw;
  L.town('barclayVesey', {
    local: false, near: 260, high: 80,
    shell: function (k) {
      var P = BP, s, inn; len = V.front(k, W[0], W[1]); front(k, len, ITW); len = V.front(k, E[0], E[1]); front(k, len, ITE);
      len = V.front(k, NO[0], NO[1]); ground(k, len, G, ITN, 'bvBP', 0.7); k.wall(len, 0, 0, 0, G, 52.1, 'bvB', { n: 23, e: 0.4, fl: 9, t: 0.9 });
      // Vesey Street: the walk under twelve flat arches of tile
      len = V.front(k, SO[0], SO[1]); bw = len / AR; var it = [], rev = []; for (s = 0; s < AR; s++) { it.push({ x: (s + 0.5) * bw, w: 4.5, h: 5.6, rise: 1.3 }); } ground(k, len, G, it, 'bvBP', 1.1); k.wall(len, 0, 0, 0, G, 52.1, 'bvB', { n: 23, e: 0.4, fl: 9, t: 0.9 });
      it.forEach(function (q) { rev.push(k.arch(len - q.x, 0, q.w, q.h - q.rise, 8, q.rise)); }); k.flood = ['#ffd9a0', 0.8, 0.9, 0, 8]; k.face(len, -1.1, 0, -1.1, 0, [0, 0, len, 0, len, G - 0.4, 0, G - 0.4], rev, 'bvBP', {}); k.quad([0, 0, -ARW], [len, 0, -ARW], [len, G - 0.4, -ARW], [0, G - 0.4, -ARW], 'bvBP', P0);
      it.forEach(function (q) { k.quad([q.x - 2.25, 0, -ARW + 0.05], [q.x + 2.25, 0, -ARW + 0.05], [q.x + 2.25, 4.9, -ARW + 0.05], [q.x - 2.25, 4.9, -ARW + 0.05], 'bvShop'); for (var j = 0; j < 6; j++) { var f = function (t) { return [q.x - bw / 2 + bw * t, 4.9 + 1.5 * Math.sin(Math.PI * t)]; }, a = f(j / 6), b = f((j + 1) / 6); k.quad([a[0], a[1], -ARW], [b[0], b[1], -ARW], [b[0], b[1], -1.1], [a[0], a[1], -1.1], 'bvTile', P0); } });
      k.flood = null; k.cap([0, -ARW, len, -ARW, len, 0, 0, 0], 0.16, 'granite'); for (s = 0; s <= AR; s++) k.solid2(Math.max(0.4, Math.min(len - 0.4, s * bw)), -0.55, (bw - 4.5) / 2, 0.55, 0, G); k.solid2(len / 2, -2.7, len / 2, 2.7, 6.6, 52); k.at();
      var f = L.wallOf(P, 0.02, 1), a = f.i * 2, b = (a + 2) % 8, o = [Math.sin(f.yaw) * ARW, Math.cos(f.yaw) * ARW]; inn = P.slice(); inn[a] -= o[0]; inn[a + 1] -= o[1]; inn[b] -= o[0]; inn[b + 1] -= o[1]; k.hull(inn, 0, 52);
      k.cap(P, 52.1, 'gravel'); k.parapet(P, 52.1, 1.0, 'bvL', 0.5);
      B.forEach(function (l) {
        if (l[1] < 53) return; var top = l[0] > 125, H = l.slice(3); stage(k, l[2], l[0], l[1], l[0] > 125 && l[0] < 130 ? 'bvTop' : 'bvB', top && l[0] < 130 ? 7.4 : 3.35, top ? (l[0] < 130 ? 1 : 2) : Math.max(1, Math.round((l[1] - l[0]) / 3.9))); H.forEach(function (h) { h = L.wound(h); for (var q = 0; q < h.length; q += 2) { var r = (q + 2) % h.length; k.wall(h[r], h[r + 1], h[q], h[q + 1], l[0], l[1], 'bvB', { t: 0.9 }); } });
        k.cap(l[2], l[1], 'gravel', H.length ? { holes: H } : null); k.parapet(l[2], l[1], 0.9, 'bvL', 0.4);
      });
      // the crown: buttresses between the tall windows, stepping back to the big piers of the top
      k.flood = ['#ffe6bd', 0.6, 0.9, 122, 152];
      [[128.4, 4, 1.7, [[122.5, 136.5, 1.9, 1.7], [136.5, 143.2, 1.5, 0.7]]], [140.2, 3, 2.6, [[139, 151.4, 2.5, 0.6]]]].forEach(function (q) { var l = B.filter(function (m) { return Math.abs(m[0] - q[0]) < 0.2; })[0], T = L.wound(l[2]), j, m; for (j = 0; j < T.length / 2; j++) { var e = V.side(T, j), w = lenOf(e); if (w < 9) continue; V.front(k, e[0], e[1]); for (m = 0; m < q[1]; m++) q[3].forEach(function (b) { k.box(Math.max(b[2] / 2 - 0.3, m * w / q[1]), b[3] / 2 - 0.5, b[2], b[3] + 1, b[0], b[1], 'bvBP', { top: 'bvL', plain: true }); }); } }); k.flood = null; k.at();
    },
    detail: function (k) {
      len = V.front(k, W[0], W[1]); frontNear(k, len, ITW); len = V.front(k, E[0], E[1]); frontNear(k, len, ITE);
      len = V.front(k, NO[0], NO[1]); ITN.forEach(function (q) { var a = q.x - q.w / 2, b = q.x + q.w / 2; V.slab(k, a - 0.4, b + 0.4, q.h, G - 0.15, 0.14, 'bvL', { under: true }); if (q.back === 'bvShop') shop(k, a, b, q.h, -0.7); }); plinth(k, len, ITN, 1, 'granite'); second(k, len, 23);
      len = V.front(k, SO[0], SO[1]); bw = len / AR; var it = [], s; for (s = 0; s < AR; s++) { it.push({ x: (s + 0.5) * bw, w: 4.5 }); surround(k, (s + 0.5) * bw, 4.5, 4.3, 1.3, 0.5); } plinth(k, len, it, 1, 'granite'); second(k, len, 23);
      k.flood = ['#ffd9a0', 0.8, 0.9, 0, 8]; it.forEach(function (q) { shop(k, q.x - 2.25, q.x + 2.25, 4.75, -ARW + 0.05); [-1, 1].forEach(function (d) { V.slab(k, q.x + d * 2.45 - 0.2, q.x + d * 2.45 + 0.2, 0, 4.9, -ARW + 0.16, 'bvL', { z0: -ARW }); }); V.slab(k, q.x - 2.65, q.x + 2.65, 4.8, 5.15, -ARW + 0.2, 'bvL', { z0: -ARW, under: true }); }); for (s = 0; s < AR; s += 2) k.lathe((s + 0.5) * bw, -3.2, [[0.05, 4.3], [0.26, 4.5], [0.3, 5.1], [0.05, 5.4], [0.03, 6.4]], 6, 'crownwin', { flat: true }); k.flood = null; k.at();
      B.forEach(function (l) { if (l[1] < 125) teeth(k, l[2], l[1], 3.35, 1.1, 2.0, 'bvBP', 'bvL', l[1] < 53 ? 1 : 2); });
    }
  });

  // ================================================================== 60 Hudson Street
  var SH = ['#5c3d2d', '#664634', '#714f3a', '#7c5a43', '#87654c', '#926f54', '#9d7a5e', '#a7866a'], ST = [0, 22, 34.6, 47.2, 60, 75, 92, 108, 200];
  SH.forEach(function (c, j) { var m = { kind: 1, bay: 3.05, fh: 4.2, w: 1.35, h: 2.3, sill: 0.95, n: 1, dep: 0.26, px: 2, py: 2, span: 1, fr: 0.05, tex: 'brick', wall: c, sp: c, mu: '#2f2c2a', bl: 0.3, e: 0.4, rough: 0.8 }; S('h60' + j, m); S('h60' + j + 'P', { kind: 0 }, 'h60' + j); });
  S('h60C', { kind: 0, tex: 'stone', wall: '#a8917f', rough: 0.85, jh: 0 }); S('h60G', { kind: 0, tex: 'stone', wall: '#8a5f55', rough: 0.3 });
  S('h60M', { kind: 1, bay: 0.62, fh: 4, w: 0.55, h: 3.9, sill: 0.05, dep: 0.05, px: 1, py: 1, fr: 0.03, tex: 'stucco', wall: '#4d3a26', mu: '#5f4a30', bl: 0, lit: 2, e: 0, rough: 0.5 }); S('h60V', { kind: 0, tex: 'stucco', wall: '#3b3532', jh: 0.2, metal: 0.4, rough: 0.6 });
  var PRE = 'h60';
  function shade(y) { var j = 0; while (ST[j + 1] <= y + 0.01) j++; return j; }
  function graded(k, P, y0, y1, fh, o) { var y = y0; while (y < y1 - 0.1) { var j = shade(y), t = Math.min(y1, ST[j + 1]); if (y1 - t < 4) t = y1; stage(k, P, y, t, PRE + j, 3.05, Math.max(1, Math.round((t - y) / fh)), o); y = t; } }
  var H = D.hudson60.l, HP = L.wound(H[0][2]), HG = 9.4, c = D.hudson60.c, NWc = [c[0] - 58.9, c[1] - 28.4], SWc = [c[0] - 38.1, c[1] + 26.4], SCR = 9.9;
  function hs(x, z) { return V.side(HP, V.facing(HP, c[0] + x, c[1] + z)); }
  var HE = hs(55, 2), HS = hs(2, 42), HN = hs(-4, -42);
  // openings: O shops under corbelled shoulders, F the same with a flat lintel and louvres above, N narrow windows, L a loading bay, A the tall windows of the old hall, D a small door
  function cut(q) { var x = q.x, w = q.w / 2, t = 0.32; if (q.k === 'O' || q.k === 'E' || q.k === 'D') { var y = q.h - (q.k === 'D' ? 0.9 : 1.6), P = [x - w, 0, x + w, 0, x + w, y, x + w - t, y, x + w - t, y + 0.45, x + w - 2 * t, y + 0.45, x + w - 2 * t, y + 0.8], j, g = w - 2 * t; if (q.k === 'D') return [x - w, 0, x + w, 0, x + w, y, x + w - t, y, x + w - t, q.h, x - w + t, q.h, x - w + t, y, x - w, y]; for (j = 1; j < 6; j++) { var a = Math.PI * j / 6; P.push(x + Math.cos(a) * g, y + 0.8 + Math.sin(a) * 0.8); } return P.concat([x - g, y + 0.8, x - w + t, y + 0.45, x - w + t, y, x - w, y].slice(0, 2), [x - g, y + 0.45, x - w + t, y + 0.45, x - w + t, y, x - w, y]); } return null; }
  function line(list, len, e) { var n = 0, at = 0, bw; list.forEach(function (q) { n += q[0]; }); bw = (len - 2 * e) / n; return list.map(function (q) { var x = e + (at + q[0] / 2) * bw, t = q[1], o = { x: x, k: t, bw: bw * q[0] }; at += q[0]; o.w = t === 'E' ? 5.2 : t === 'D' ? 1.7 : t === 'N' ? 1.15 : t === 'A' ? 1.7 : bw * q[0] - 1.9; o.h = t === 'E' ? 9 : t === 'O' ? 7.7 : t === 'F' ? 7.2 : t === 'L' ? 4.6 : t === 'D' ? 3.4 : t === 'A' ? 7.4 : 3.6; o.back = t === 'L' ? 'h60V' : 'h60M'; o.P = cut(o); return o; }).filter(function (o) { return o.k !== 'S'; }); }
  function rep(a, n) { var o = []; while (n--) o = o.concat(a); return o; }
  var SL = Math.hypot(NWc[0] - SWc[0], NWc[1] - SWc[1]), IH = line([[1, 'D'], [2.6, 'O'], [2.6, 'O'], [0.4, 'S'], [3.4, 'E'], [0.4, 'S'], [2.6, 'O'], [2.6, 'O'], [1, 'D']], SL, 0.8), IE = line([[2, 'O'], [2, 'O'], [2, 'F'], [2, 'O'], [2, 'O'], [2, 'O'], [2, 'F'], [2, 'O'], [2, 'O']], lenOf(HE), 0.6),
    IS = line(rep([[1, 'N']], 9).concat([[4, 'L'], [2, 'S'], [2, 'L'], [2, 'L'], [1, 'S'], [2, 'O'], [2, 'O']]), lenOf(HS), 0.6), NL = Math.hypot(HN[0][0] - NWc[0], HN[0][1] - NWc[1]), IN = line([[2, 'O'], [2, 'O'], [2, 'O'], [2, 'S']].concat(rep([[1, 'A']], 9), [[2, 'S'], [1, 'S'], [2, 'O'], [2, 'O'], [2, 'O'], [1, 'S'], [1, 'D']]), NL, 0.6);
  function back(k, it) { it.forEach(function (q) { var lou = q.k === 'F' && PRE === 'h60', y = lou ? 4.2 : q.h; k.quad([q.x - q.w / 2, 0, -0.62], [q.x + q.w / 2, 0, -0.62], [q.x + q.w / 2, y, -0.62], [q.x - q.w / 2, y, -0.62], q.back); if (lou) k.quad([q.x - q.w / 2, y, -0.62], [q.x + q.w / 2, y, -0.62], [q.x + q.w / 2, q.h, -0.62], [q.x - q.w / 2, q.h, -0.62], 'h60V', P0); }); }
  function wallH(k, len, h, it) { ground(k, len, h, it.map(function (q) { return { x: q.x, w: q.w, h: q.h, P: q.P }; }), PRE + '0P', 0.62); back(k, it); }
  function fan(k, x, w, y0, y1, big) {   // brick folded like a curtain, opening upward from the arch
    var n = big ? 9 : 7, j, d = big ? 0.42 : 0.26, g = big ? 1.12 : 1.05, f = function (t, top) { var u = 2 * t - 1; return [x + u * w / 2 * (top ? g : 1), top ? y1 + (1 - u * u) * (big ? 0.7 : 0.3) : y0 + 0.8 * Math.sqrt(Math.max(0, 1 - u * u))]; };
    for (j = 0; j < n; j++) { var a = f(j / n), b = f((j + 0.5) / n), e = f((j + 1) / n), A = f(j / n, 1), B2 = f((j + 0.5) / n, 1), C = f((j + 1) / n, 1); k.quad([a[0], a[1], 0.06], [b[0], b[1], d], [B2[0], B2[1], d], [A[0], A[1], 0.06], PRE + '1P', P0); k.quad([b[0], b[1], d], [e[0], e[1], 0.06], [C[0], C[1], 0.06], [B2[0], B2[1], d], PRE + '1P', P0); k.poly([[A[0], A[1], 0], [B2[0], B2[1], d], [C[0], C[1], 0]], 'h60C', { n: [0, 1, 0] }); }
  }
  function nearH(k, len, h, it, screen) {
    it.forEach(function (q) {
      var a = q.x - q.w / 2, b = q.x + q.w / 2, z = -0.62, j; if (q.k === 'N' || q.k === 'A' || q.k === 'L') { V.slab(k, a - 0.2, b + 0.2, q.h, q.h + 0.35, 0.1, 'h60C', { under: true }); return; }
      if (q.k === 'D') { V.slab(k, a, b, 2.4, 2.56, z + 0.16, 'bvZ', { z0: z, under: true }); for (j = 0; j < 3; j++) V.slab(k, q.x - 0.5 + j * 0.42, q.x - 0.34 + j * 0.42, q.h + 0.4, HG - 1.4, 0.12, PRE + '1P'); return; }
      // the bronze shop: a sill with upright bars, posts, a frieze of little facets; the window over it
      if (q.k !== 'E') { V.slab(k, a, b, 0, 0.75, z + 0.1, 'bvZ', { z0: z }); [a + 0.9, b - 0.9].forEach(function (x) { V.slab(k, x - 0.06, x + 0.06, 0.75, 4.1, z + 0.16, 'bvZ', { z0: z, top: false }); }); V.slab(k, a, b, 3.05, 3.15, z + 0.12, 'bvZ', { z0: z, under: true }); }
      V.slab(k, a, b, 4.05, 4.4, z + 0.24, 'bvZ', { z0: z, under: true }); for (j = 0; j < 9; j++) { var x = a + (j + 0.5) * q.w / 9; k.poly([[x - 0.18, 4.22, z + 0.25], [x, 4.08, z + 0.29], [x + 0.18, 4.22, z + 0.25], [x, 4.37, z + 0.29]], 'bvY', { n: [0, 0, 1] }); }
      if (q.k === 'O') fan(k, q.x, q.w - 0.6, q.h - 0.8, screen ? h - 0.2 : HG - 0.5); if (q.k === 'F') [-1, 1].forEach(function (s) { for (var m = 0; m < 3; m++) k.poly([[q.x + s * 1.05 - 0.7, 7.5 + m * 0.5, 0.05], [q.x + s * 1.05, 7.85 + m * 0.5, 0.16], [q.x + s * 1.05 + 0.7, 7.5 + m * 0.5, 0.05], [q.x + s * 1.05 + 0.7, 7.75 + m * 0.5, 0.05], [q.x + s * 1.05, 8.1 + m * 0.5, 0.16], [q.x + s * 1.05 - 0.7, 7.75 + m * 0.5, 0.05]], PRE + '2P', { n: [0, 0, 1] }); });
      if (q.k === 'O') [a - 0.3, b + 0.3].forEach(function (x, m) { V.slab(k, x - 0.24, x + 0.24, 0.9, q.h - 0.7, 0.14, PRE + '1P'); V.slab(k, x + (m ? -0.24 : -0.05), x + (m ? 0.05 : 0.24), q.h - 0.7, q.h + 0.5, 0.2, PRE + '1P', { under: true }); });
    });
    plinth(k, len, it, 0.95, 'h60G');
  }
  function piers(k, len, n, e, y0, y1) {   // every other pier modelled: two thin ribs up to the first setback
    var j, bw = (len - 2 * e) / n; for (j = 1; j < n; j += 2) [-0.4, 0, 0.4].forEach(function (d) { for (var y = y0; y < y1 - 0.1;) { var s = shade(y), t = Math.min(y1, ST[s + 1]), x = e + j * bw + d; V.slab(k, x - 0.1, x + 0.1, y, t, 0.13, PRE + s + 'P', PN); y = t; } });
  }
  function door(k, x, name, top) {
    var z = -0.62, j, i2, u;   // the door: bronze in diamonds, the number in gold, four doors with pointed panes, the great fan
      k.flood = ['#ffd9a0', 0.8, 0.9, 0, 9]; for (j = -5; j < 6; j++) for (i2 = 0; i2 < 5; i2++) { u = x + j * 0.45; var y = 4.5 + i2 * 0.85; if (Math.abs(j) > 4 && i2 > 2) continue; [[u, u + 0.225], [u, u - 0.225]].forEach(function (d) { k.quad([d[0] - 0.02, y, z + 0.08], [d[0] + 0.02, y, z + 0.08], [d[1] + 0.02, y + 0.425, z + 0.08], [d[1] - 0.02, y + 0.425, z + 0.08], 'bvZ', { n: [0, 0, 1], plain: true }); k.quad([d[1] - 0.02, y + 0.425, z + 0.08], [d[1] + 0.02, y + 0.425, z + 0.08], [d[0] + 0.02, y + 0.85, z + 0.08], [d[0] - 0.02, y + 0.85, z + 0.08], 'bvZ', { n: [0, 0, 1], plain: true }); }); }
      for (j = 0; j < 4; j++) { u = x - 1.95 + j * 1.3; k.box(u, z + 0.08, 1.16, 0.12, 0, 2.9, 'bvZ', P0); k.poly([[u - 0.38, 0.6, z + 0.16], [u + 0.38, 0.6, z + 0.16], [u + 0.38, 2.2, z + 0.16], [u, 2.65, z + 0.16], [u - 0.38, 2.2, z + 0.16]], 'winBig', { n: [0, 0, 1] }); }
      V.slab(k, x - 2.6, x + 2.6, 2.9, 3.1, z + 0.3, 'bvZ', { z0: z, under: true }); k.letters(name, x, 5.1, z + 0.14, 0.52, 'gold', { r: 0.5 }); k.flood = null; fan(k, x, 4.5, 8.2, top, true);
  }
  L.town('hudson60', {
    local: false, near: 260, high: 60,
    shell: function (k) {
      PRE = 'h60'; k.hull(HP, 0, 55.6); [[HE, IE], [HS, IS]].forEach(function (q) { var l = V.front(k, q[0][0], q[0][1]); wallH(k, l, HG, q[1]); });
      // the screen on Hudson Street, the corner of Worth Street that belongs to it, and the roof of the space behind it
      var l = V.front(k, NWc, SWc); wallH(k, l, SCR, IH); k.quad([l, 0, -0.7], [0, 0, -0.7], [0, SCR, -0.7], [l, SCR, -0.7], PRE + '0P', P0); k.box(l / 2, -0.35, l, 0.8, SCR, SCR + 0.3, 'h60C', P0); k.solid2(l / 2, -0.45, l / 2, 0.45, 0, SCR + 0.3); [-1, 1].forEach(function (s) { k.box(l / 2 + s * 3.5, 0.15, 1.5, 1.3, 0, SCR + 0.9, PRE + '0P', { top: 'h60C', plain: true }); k.box(l / 2 + s * 4.6, 0, 0.9, 1, 0, SCR - 0.5, PRE + '0P', { top: 'h60C', plain: true }); });
      l = V.front(k, HN[0], NWc); wallH(k, l, HG, IN); k.solid2(l - 5, -0.4, 5, 0.4, 0, HG); k.at(); [[[-58.9, -28.4], [-49, -28.4], [-49.8, -4.3]], [[-49.8, -4.3], [-43, -4.1], [-43.5, 11.3]], [[-43.5, 11.3], [-37.6, 11.5], [-38.1, 26.4]]].forEach(function (t) { k.cap(t.reduce(function (a, p) { return a.concat([c[0] + p[0], c[1] + p[1]]); }, []), HG - 0.35, 'gravel'); });
      H.forEach(function (m, j) {
        var y0 = j ? m[0] : HG, HO = m.slice(3); if (m[0] > 97 && L.area(m[2]) && Math.abs(L.area(m[2])) < 40) { k.prism(m[2], m[0], m[1], PRE + '7P', { top: 'gravel' }); return; }
        graded(k, m[2], y0, m[1], j ? 3.95 : 4.2); HO.forEach(function (h) { h = L.wound(h); for (var q = 0; q < h.length; q += 2) { var r = (q + 2) % h.length; k.wall(h[r], h[r + 1], h[q], h[q + 1], y0, m[1], PRE + shade(y0), { t: 0.9 }); } }); k.cap(m[2], m[1], 'gravel', HO.length ? { holes: HO } : null); k.parapet(m[2], m[1], 1.1, PRE + shade(m[1]) + 'P', 0.4);
      });
    },
    detail: function (k) {
      var l; PRE = 'h60'; [[HE, IE], [HS, IS]].forEach(function (q) { l = V.front(k, q[0][0], q[0][1]); nearH(k, l, HG, q[1]); piers(k, l, Math.round((l - 0.8) / 3.05), 0.4, HG, 56.4); }); l = V.front(k, HN[0], NWc); nearH(k, l, HG, IN); l = V.front(k, HN[0], HN[1]); piers(k, l, Math.round((l - 0.8) / 3.05), 0.4, HG, 56.4);
      l = V.front(k, NWc, SWc); nearH(k, l, SCR, IH, true); door(k, l / 2, '60 HUDSON', SCR + 1.5);
      k.at(); H.forEach(function (m) { if (m[1] < 97 && m[1] > 50) teeth(k, m[2], m[1] + 0.6, 6.1, 1.3, 1.5, PRE + shade(m[1]) + 'P', 'h60C', 1); });
    }
  });

  // ================================================================== the Long Distance Building, 32 Sixth Avenue (LP-1747; Ralph Walker, 1930-32): brick hung like a curtain, red to orange, a band of lighter brick along every edge
  ['#634a3e', '#6c5143', '#755848', '#7f604d', '#896853', '#927059', '#9a7860', '#a28068'].forEach(function (c, j) { S('a32' + j, { wall: c, sp: '#4f3d34', bay: 3.2, fh: 4.5, w: 1.6 }, 'h600'); S('a32' + j + 'P', { kind: 0 }, 'a32' + j); }); S('a32C', { kind: 0, tex: 'brick', wall: '#c39c7d' });
  var A = D.americas32.l, AP = L.wound(A[0][2]), ac = D.americas32.c, as = function (x, z) { return V.side(AP, V.facing(AP, ac[0] + x, ac[1] + z)); }, AW = as(-45, 12), AS = as(6, 45), AE = as(45, 4), AN = as(-4, -38), IAW = line(rep([[2, 'F']], 3).concat([[0.6, 'S'], [3.4, 'E'], [0.6, 'S']], rep([[2, 'F']], 3)), lenOf(AW), 0.6), IAS = line(rep([[2, 'F']], 7), lenOf(AS), 0.6), IAE = line([[2, 'F'], [2, 'F'], [2, 'F'], [0.5, 'S'], [2.6, 'O'], [0.5, 'S'], [2, 'F'], [2, 'F'], [2, 'F']], lenOf(AE), 0.6), IAN = line([[2, 'F'], [2, 'F'], [2, 'F'], [2, 'F'], [2, 'L'], [2, 'S'], [2, 'F'], [2, 'F'], [2, 'F'], [2, 'F'], [2, 'F']], lenOf(AN), 0.6);
  L.town('americas32', {
    local: false, near: 260, high: 80,
    shell: function (k) {
      PRE = 'a32'; k.hull(AP, 0, 72.8); [[AW, IAW], [AS, IAS], [AE, IAE], [AN, IAN]].forEach(function (q) { var l = V.front(k, q[0][0], q[0][1]); wallH(k, l, HG, q[1]); }); k.at();
      for (var j = 0; j < AP.length / 2; j++) { var e = V.side(AP, j), l = lenOf(e); if (l < 14) { V.front(k, e[0], e[1]); k.wall(l, 0, 0, 0, 0, HG, 'a320P'); } } k.at();
      A.forEach(function (m, i) { graded(k, m[2], i ? m[0] : HG, m[1], 4.5); k.cap(m[2], m[1], 'gravel'); k.parapet(m[2], m[1], 1.5, 'a32C', 0.4); });
      [[-12, 0], [10, 6]].forEach(function (c) { k.at(ac[0] + c[0], ac[1] + c[1]); [[2.2, 143, 1.6, 158], [1.6, 158, 1, 172], [0.8, 172, 0.2, 190]].forEach(function (s, i) { k.pyr(0, 0, [[s[0], s[1]], [s[2], s[3]]], i % 2 ? 'dRedS' : 'dSnow'); }); }); k.at();
    },
    detail: function (k) {
      PRE = 'a32'; [[AW, IAW], [AS, IAS], [AE, IAE], [AN, IAN]].forEach(function (q) { var l = V.front(k, q[0][0], q[0][1]); nearH(k, l, HG, q[1]); piers(k, l, Math.round((l - 0.8) / 3.05), 0.4, HG, 73.6); }); var l = V.front(k, AW[0], AW[1]); door(k, l / 2, '32 SIXTH', HG + 1.2); k.at();
      A.forEach(function (m) { if (m[1] < 141) teeth(k, m[2], m[1] + 0.6, 6.1, 1.4, 1.9, PRE + shade(m[1]) + 'P', 'a32C', 1); });
    }
  });

  // ================================================================== 90 West Street (LP-1984; Cass Gilbert, 1905-07): two storeys of flat arches in granite, twelve of clustered shafts, three of tall arches, and a green roof full of dormers, all to be seen from the river
  S('w90G', { kind: 5, bay: 5.8, fh: 9.4, w: 4.1, h: 8.1, sill: 0.5, dep: 0.7, px: 3, py: 4, fr: 0.1, tex: 'stone', wall: '#bdb3a0', mu: '#33413b', jh: 0.8, jw: 1.5, bl: 0, lit: 2.4, e: 0 }); S('w90GP', { kind: 0 }, 'w90G');
  S('w90T', { kind: 1, bay: 5.8, fh: 3.85, w: 4.3, h: 2.35, sill: 0.8, n: 2, mw: 0.55, dep: 0.36, px: 1, py: 2, span: 1, tex: 'stucco', wall: '#cdc2ab', sp: '#b4a88f', mu: '#5c5648', bl: 0.35, e: 0, rough: 0.5 }); S('w90TP', { kind: 0 }, 'w90T'); S('w90S', { bay: 2.7, w: 1.4, n: 1 }, 'w90T'); S('w90A', { kind: 5, fh: 12, w: 4.2, h: 11, sill: 0.4, n: 1, px: 3, py: 6, span: 0, lit: 1.5 }, 'w90T'); S('w90AS', { bay: 2.7, w: 1.4, px: 1 }, 'w90A');
  S('w90B', { kind: 1, bay: 3.3, fh: 3.85, w: 1.3, h: 2, sill: 0.8, dep: 0.15, px: 1, py: 2, tex: 'brickbuff', wall: '#a8987c', mu: '#5c5648', e: 0.4 }); S('w90R', { kind: 0, tex: 'stucco', wall: '#5d7f70', rough: 0.6 }); S('w90Bl', { kind: 0, tex: 'stucco', wall: '#3f6187', rough: 0.4 });
  var N9 = D.west90.l, NP = L.wound(N9[0][2]), nc = D.west90.c, ns = function (x, z) { return V.side(NP, V.facing(NP, nc[0] + x, nc[1] + z)); }, N1 = 13.4, N2 = 59.6, N3 = 63.6, N4 = 75.6, N5 = 80.2, N6 = 82, NF = [[ns(-26, 4), 7, 3], [ns(-4, -28), 5, 2], [ns(3, 34), 4, 99]];
  function n90(k, q) { q.l = V.front(k, q[0][0], q[0][1]); q.s = 2.7; q.b = (q.l - 5.4) / q[1]; return q.l; }
  L.town('west90', {
    local: false, near: 260, high: 60,
    shell: function (k) {
      k.hull(NP, 0, 82); var i, j, T = L.grow(NP, -3.6), fr = NF.map(function (q) { return V.facing(NP, (q[0][0][0] + q[0][1][0]) / 2, (q[0][0][1] + q[0][1][1]) / 2); }), n = NP.length / 2;
      k.prism(NP, 0, N5, 'w90TP', { each: function (i, a, b, c, d) { if (fr.indexOf(i) >= 0) return false; var l = Math.hypot(c - a, d - b); return l < 4 ? null : { s: 'w90B', n: Math.max(1, Math.round((l - 0.8) / 3.3)), e: 0.4, fl: 20 }; } });
      NF.forEach(function (q) {
        var l = n90(k, q), a = 2.7, b = l - 2.7, m = q[1];
        [[0, 9.4, 'w90G', 'w90G', 1], [9.4, N2, 'w90T', 'w90S', 13], [N2, N3, 'w90T', 'w90S', 1], [N3, N4, 'w90A', 'w90AS', 1], [N4, N5, 'w90T', 'w90S', 1]].forEach(function (g) { k.wall(b, 0, a, 0, g[0], g[1], g[2], { n: m, e: 0, fl: g[4], t: 0.7 }); [[a, 0], [l, b]].forEach(function (e) { k.wall(e[0], 0, e[1], 0, g[0], g[1], g[3], { n: 1, e: 0.2, fl: g[4], t: 0.7 }); }); });
      }); k.at(); k.flood = ['#fff0cc', 0.8, 0.9, 62, 98];
      k.cornice(NP, 9.2, [[0, 0], [0.5, 0.3], [0.5, 0.6], [0, 0.7]], 'w90GP'); k.cornice(NP, N1 - 0.6, [[0, 0], [0.7, 0.5], [0.7, 0.9], [0, 1]], 'w90TP'); k.cornice(NP, N2 - 0.3, [[0, 0], [0.4, 0.3], [0, 0.6]], 'w90TP'); k.cornice(NP, N3 - 0.4, [[0, 0], [0.5, 0.4], [0.5, 0.7], [0, 0.8]], 'w90TP'); k.cornice(NP, N5 - 0.2, [[0, 0], [0.6, 0.6], [1.5, 1.2], [1.6, 2], [0.4, 2.2]], 'w90TP');
      for (i = 0; i < n; i++) {   // the roof: three storeys of standing-seam copper, a parapet of arched dormers, two rows of small ones over it
        j = (i + 1) % n; var a = [NP[i * 2], NP[i * 2 + 1]], b = [NP[j * 2], NP[j * 2 + 1]], c = [T[j * 2], T[j * 2 + 1]], d = [T[i * 2], T[i * 2 + 1]]; k.quad([b[0], N6, b[1]], [a[0], N6, a[1]], [d[0], 95, d[1]], [c[0], 95, c[1]], 'w90R', P0);
      }
      NF.forEach(function (q) { var l = n90(k, q), m; for (m = 0; m < q[1]; m++) { var x = 2.7 + (m + 0.5) * q.b; dormer(k, x, -0.5, 3.6, N6, 86.2, 2.4, 'w90TP', 1.6); dormer(k, x - q.b * 0.25, -1.9, 1.3, 87.6, 89.6, 2.2, 'w90R', 0.9); dormer(k, x + q.b * 0.25, -1.9, 1.3, 87.6, 89.6, 2.2, 'w90R', 0.9); if (m) dormer(k, x - q.b / 2, -2.8, 1.2, 91, 92.6, 1.6, 'w90R', 0.8); } });
      k.at(); [0, 1, 2].forEach(function (q) { var e = NF[q][0]; [e[0], e[1]].forEach(function (p) { k.lathe(p[0], p[1], [[1.1, 62], [1.1, 85.5], [1.35, 85.8], [1.2, 87], [0.05, 91.5]], 6, 'w90TP', { flat: true }); }); });
      k.cap(T, 95, 'gravel'); k.parapet(T, 95, 1.0, 'w90R'); var o = k.on(N9[2][2], -1, 0.4); k.box(0, 0, o.w * 0.7, o.d * 0.7, 95, 98, 'w90R', P0); k.flood = null; k.at();
    },
    detail: function (k) {
      NF.forEach(function (q) {
        var l = n90(k, q), m, j, x, ex = q[2] < 9 ? 2.7 + (q[2] + 0.5) * q.b : -99; k.flood = ['#fff0cc', 0.8, 0.9, 62, 98];
        for (m = 0; m <= q[1]; m++) {   // the clustered shafts, their capitals, the columns of the arcade, a creature on each
          x = 2.7 + m * q.b; V.half(k, x, 0.34, N1 + 0.4, N2 - 0.4, 'w90TP', { cap: 0.9, foot: 0.8 }); [-0.42, 0.42].forEach(function (d) { V.slab(k, x + d - 0.1, x + d + 0.1, N1 + 0.4, N2 - 1, 0.16, 'w90TP', PN); }); V.half(k, x, 0.32, N3 + 0.5, N4, 'w90TP', { cap: 1.1, foot: 0.8 }); k.box(x, 0.45, 0.5, 0.9, N4 + 0.1, N4 + 0.9, 'w90TP', { plain: true, under: true }); k.lathe(x, 0.7, [[0.32, N4 + 0.8], [0.4, N4 + 1.5], [0.22, N4 + 2], [0.26, N4 + 2.4], [0, N4 + 2.7]], 5, 'w90TP', { flat: true });
        }
        for (m = 0; m < q[1]; m++) {
          x = 2.7 + (m + 0.5) * q.b; V.slab(k, x - 0.14, x + 0.14, N1 + 0.6, N2 - 3, 0.12, 'w90TP', PN); k.box(x, 0.4, q.b - 1.3, 0.8, N1 + 0.1, N1 + 0.34, 'w90TP', PU); for (j = 0; j < 7; j++) V.slab(k, x - 1.8 + j * 0.6 - 0.02, x - 1.8 + j * 0.6 + 0.02, N1 + 0.34, N1 + 1, 0.76, 'vIron', { z0: 0.72, top: false, noEnds: true }); V.slab(k, x - 2.1, x + 2.1, N1 + 1, N1 + 1.05, 0.78, 'vIron', { z0: 0.72 });
          [-1, 1].forEach(function (d) { arc(k, x + d * 1.05, 1.0, N2 - 1.9, 0.75, 0.2, 0.2, 'w90TP'); arc(k, x + d * 1.05, 0.98, N4 + 3.1, 0.7, 0.18, 0.7, 'w90TP'); [-0.6, 0, 0.6].forEach(function (u) { k.poly([[x + d * 1.3 + u - 0.26, N4 - 0.55, 0.08], [x + d * 1.3 + u, N4 - 0.95, 0.08], [x + d * 1.3 + u + 0.26, N4 - 0.55, 0.08], [x + d * 1.3 + u, N4 - 0.15, 0.08]], u ? 'w90Bl' : 'gold', { n: [0, 0, 1] }); }); });
          arc(k, x, 2.1, N3 + 9.3, 1.9, 0.35, 0.3, 'w90TP'); k.lathe(x, 0.2, [[0.16, N4 - 0.6], [0.3, N4 - 0.1], [0, N4 + 0.9]], 4, 'w90TP', { flat: true }); [1, 2].forEach(function (f) { V.slab(k, x - 2, x + 2, N3 + 0.5 + f * 3.6, N3 + 1.3 + f * 3.6, -0.1, 'w90TP', { z0: -0.35, under: true }); }); [-0.7, 0.7].forEach(function (d) { V.slab(k, x + d - 0.07, x + d + 0.07, N3 + 0.4, N3 + 10.6, -0.12, 'w90TP', { z0: -0.35, top: false }); });
          V.slab(k, x - 2.05, x + 2.05, 5.0, 5.9, -0.25, 'w90R', { z0: -0.7, under: true }); [-0.7, 0.7].forEach(function (d) { V.slab(k, x + d - 0.08, x + d + 0.08, 0.6, 8.2, -0.3, 'w90R', { z0: -0.7, top: false }); }); arc(k, x, 2.05, 6.6, 2.0, 0.45, 0.12, 'w90GP');
        }
        k.flood = null; V.slab(k, 0, l, 0, 0.6, 0.12, 'h60G'); [0.4, l - 0.4].forEach(function (c) { V.half(k, c, 0.34, 0.6, 9.1, 'w90GP', { cap: 0.7, foot: 0.5 }); });
        if (ex > 0) { k.flood = ['#ffe3ad', 0.8, 0.9, 0, 11]; arc(k, ex, 2.05, 6.6, 2.0, 0.7, 0.7, 'w90GP'); [-1, 1].forEach(function (d) { V.half(k, ex + d * 2.45, 0.24, 0.3, 6.8, 'marbleP', { whole: true, z: 0.55, cap: 0.7, foot: 0.4 }); V.slab(k, ex + d * 2.45 - 0.42, ex + d * 2.45 + 0.42, 6.8, 9.3, 0.7, 'w90GP', { under: true }); k.lathe(ex + d * 2.45, 0.6, [[0.1, 9.9], [0.3, 10.4], [0.3, 11], [0.05, 11.5]], 6, 'crownwin', { flat: true }); }); k.box(ex, 1.2, 4.2, 2.4, 3.4, 3.7, 'vIron', PU); k.letters('90 WEST', ex, 3.42, 2.42, 0.3, 'gold', { r: 0.5 }); k.flood = null; }
      }); k.at();
    }
  });
  function arc(k, x, w, sp, rise, t, d, s) { var N = 8, j; for (j = 0; j < N; j++) { var a = Math.PI * j / N, b = Math.PI * (j + 1) / N, p = function (g, o) { return [x + Math.cos(g) * (w + o), sp + Math.sin(g) * (rise + o), d]; }, q = p(a, 0), r = p(b, 0); k.quad(q, p(a, t), p(b, t), r, s, { n: [0, 0, 1], plain: true }); if (d > 0.15) k.quad([q[0], q[1], 0], q, r, [r[0], r[1], 0], s, P0); } }
  function dormer(k, x, z, w, y0, y1, dp, s, h) { k.box(x, z - dp / 2, w, dp, y0, y1, s, P0); k.quad([x - w * 0.34, y0 + 0.5, z + 0.04], [x + w * 0.34, y0 + 0.5, z + 0.04], [x + w * 0.34, y1 - 0.2, z + 0.04], [x - w * 0.34, y1 - 0.2, z + 0.04], 'winBig'); k.poly([[x - w / 2, y1, z], [x + w / 2, y1, z], [x, y1 + h, z]], s, { n: [0, 0, 1] }); k.quad([x - w / 2, y1, z - dp], [x - w / 2, y1, z], [x, y1 + h, z], [x, y1 + h, z - dp], s, P0); k.quad([x + w / 2, y1, z], [x + w / 2, y1, z - dp], [x, y1 + h, z - dp], [x, y1 + h, z], s, P0); }

  // ================================================================== the Downtown Athletic Club, 20 West Street (LP-2075; Starrett & Van Vleck, 1929-30): mottled orange brick, a tall portal of brick columns, windows joined by metal bands of chevrons
  S('w20', { kind: 1, bay: 4.4, fh: 3.95, w: 2.1, h: 2.1, sill: 0.8, n: 2, mw: 0.1, dep: 0.22, px: 1, py: 2, span: 1, tex: 'brick', wall: '#977460', sp: '#6b6654', mu: '#3a3630', bl: 0.35, e: 1, rough: 0.8 }); S('w20P', { kind: 0 }, 'w20'); S('w20S', { bay: 6.5, w: 1.1, n: 1, sp: '#977460' }, 'w20'); S('w20V', { kind: 0, tex: 'brick', wall: '#866350' }); S('w20G', { kind: 1, bay: 0.9, fh: 1.4, w: 0.8, h: 1.3, sill: 0.05, dep: 0.05, tex: 'stucco', wall: '#5a4a34', mu: '#7a6440', bl: 0, lit: 2.2, e: 0 });
  var C = D.west20.l, CP = L.wound(C[0][2]), cc = D.west20.c, CW = V.side(CP, V.facing(CP, cc[0] - 22, cc[1] + 5)), CE = V.side(CP, V.facing(CP, cc[0] + 30, cc[1] - 3));
  L.town('west20', {
    local: false, near: 240, high: 80,
    shell: function (k) {
      k.hull(CP, 0, 15.6); C.forEach(function (m, i) {
        var P = L.wound(m[2]), fl = Math.max(1, Math.round((m[1] - m[0]) / 3.95)); k.prism(P, m[0], m[1], 'w20P', { t: 0.8, each: function (j, a, b, c, d) { var l = Math.hypot(c - a, d - b), w = Math.abs(d - b) > Math.abs(c - a); if (m[0] > 153) return null; if (w && l > 8) return { s: 'w20', n: i ? Math.max(2, Math.round((l - 2) / 4.3)) : 5, e: 1, fl: i ? fl : 4 }; return l > 12 && i ? { s: 'w20S', n: Math.round(l / 6.5), e: 1, fl: fl } : null; } });
        k.cap(P, m[1], 'gravel'); k.parapet(P, m[1], 1.2, 'dLimP2', 0.4);
      });
    },
    detail: function (k) {
      [[CW, 1], [CE, 0.75]].forEach(function (q) { var l = V.front(k, q[0][0], q[0][1]), x = l / 2, f = q[1], j, y;   // three columns of set-out brick on each side, the bronze and glass between them, corbels and a band of upright brick over it
        V.slab(k, x - 4.4 * f, x + 4.4 * f, 0, 14.2 * f, 0.35, 'w20P'); V.slab(k, x - 4.6 * f, x + 4.6 * f, 12.2 * f, 15.2 * f, 0.75, 'w20V', { under: true }); for (j = 0; j < 5; j++) V.slab(k, x - 1.9 * f, x + 1.9 * f, (10 + j * 0.45) * f, (10.4 + j * 0.45) * f, 0.4 + j * 0.07, 'w20V', { under: true });
        [-1, 1].forEach(function (s) { for (j = 0; j < 3; j++) V.half(k, x + s * (2.5 + j * 0.72) * f, 0.32 * f, 2.4, 12.2 * f, 'w20V', { z: 0.36, cap: 0.6, foot: 0.3 }); V.slab(k, x + s * 3.2 * f - 1.25 * f, x + s * 3.2 * f + 1.25 * f, 0, 2.4, 0.8, 'h60G'); k.disc(x + s * 3.2 * f, 1.5, 0.83, 0.32, 'bvY', 12); });
        k.flood = ['#ffdda0', 0.8, 0.9, 0, 12]; k.quad([x - 1.9 * f, 3.6, 0.37], [x + 1.9 * f, 3.6, 0.37], [x + 1.9 * f, 9.8 * f, 0.37], [x - 1.9 * f, 9.8 * f, 0.37], 'w20G'); for (y = 0; y < 4; y++) for (j = -1; j < 2; j += 2) { var a = x + j * 0.95 * f, b = 4 + y * (9.8 * f - 4) / 4; k.poly([[a - 0.8 * f, b, 0.4], [a, b + 0.55, 0.44], [a + 0.8 * f, b, 0.4], [a + 0.8 * f, b + 0.22, 0.4], [a, b + 0.77, 0.44], [a - 0.8 * f, b + 0.22, 0.4]], 'bvY', { n: [0, 0, 1] }); }
        k.quad([x - 1.6 * f, 0, 0.38], [x + 1.6 * f, 0, 0.38], [x + 1.6 * f, 2.9, 0.38], [x - 1.6 * f, 2.9, 0.38], 'winBig'); k.box(x, 0.38, 0.12, 0.12, 0, 2.9, 'bvZ', P0); k.box(x, 1.4, 4.4 * f, 2.4, 3.05, 3.4, 'bvZ', PU); k.letters(f === 1 ? '20 WEST' : 'WASHINGTON ST', x, 3.42, 2.55, 0.42, 'gold', { r: 0.5 }); k.flood = null;
        [-1, 1].forEach(function (s) { V.slab(k, s < 0 ? 0 : x + 4.4 * f, s < 0 ? x - 4.4 * f : l, 0, 0.9, 0.1, 'h60G'); }); V.slab(k, 0, l, 14.4, 15.9, 0.14, 'w20V', { under: true });
      }); k.at();
      C.forEach(function (m) { if (m[1] < 154 && m[1] > 16) teeth(k, m[2], m[1] + 0.6, 4.3, 1.5, 1.3, 'w20V', 'dLimP2', 1); });
    }
  });
})();
