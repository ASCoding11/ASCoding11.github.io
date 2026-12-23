/*
 * The old commercial blocks of downtown, house by house (RP.Villages.LOFTS, made by tools/landmarks/downtown/rows.py from the landmark
 * commission's records): Tribeca's marble and sandstone stores and lofts over iron shop fronts, its brick warehouses with loading docks and
 * iron awnings, its few iron fronts, and the brick counting houses of the Seaport, Stone Street and the Fraunces Tavern block.
 * Iron fronts are V.iron (villagekit.js), counting houses V.house (villagehouse.js); loft() below draws the rest.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, V = RP.Villages, P0 = { plain: true };
  // ------------------------------------------------------------------ walls: W square-headed windows, A round-headed ones, P the bare stone or brick
  var C = { marble: ['stone', '#cbc7bb'], white: ['stucco', '#cdcac1'], sand: ['stone', '#a5957b'], brown: ['stone', '#6b574a'], lime: ['stone', '#b8ae99'], grey: ['stucco', '#94948f'], red: ['brick', '#7a5a4f'], deep: ['brick', '#655048'], rust: ['brick', '#8a6a58'], umber: ['brick', '#746556'], buff: ['brickbuff', '#a8977d'] };
  Object.keys(C).forEach(function (c) {
    var b = /brick/.test(C[c][0]), n = 'q' + c; V.look(n + 'W', { kind: 1, bay: b ? 2.55 : 2, fh: 3.8, w: b ? 1.5 : 1.12, h: 2.35, sill: 0.62, dep: 0.26, px: b ? 2 : 1, py: 2, fr: 0.06, tex: C[c][0], wall: C[c][1], mu: b ? '#2c3632' : '#34322e', bl: 0.45, lit: 0.9, e: 0.45, rough: 0.88, jh: b ? 0 : 0.6 });
    V.look(n + 'A', { kind: 5, h: 2.6 }, n + 'W'); S(n + 'P', { kind: 0 }, n + 'W');
  });
  // the counting houses' shop fronts: posts and lintels of granite; and doors, docks and awnings
  S('sgranG', { kind: 1, bay: 1.6, fh: 3.6, w: 1.16, h: 2.75, sill: 0.12, dep: 0.3, px: 2, py: 3, fr: 0.05, tex: 'stone', wall: '#8b8780', mu: '#26342f', bl: 0, lit: 2, rough: 0.85, e: 0.12 }); S('sgranP', { kind: 0 }, 'sgranG');
  S('qDock', { kind: 0, tex: 'concrete', wall: '#8d8a83', rough: 0.95 }); S('qRoll', { kind: 2, bay: 0, fh: 0.13, h: 0.03, mw: 0, wall: '#4d5653', sp: '#2b302f', tex: 'stucco', e: 0, rough: 0.6 }); S('qShed', { kind: 0, tex: 'stucco', wall: '#565b59', rough: 0.6, grit: 0.9 }); S('qStep', { kind: 0, tex: 'stone', wall: '#7f7c76' });
  var NAMES = ['RUGS & KILIMS', 'THE PRINT ROOM', 'LAMPS', 'SOUP COUNTER', 'STUDIO FOUR', 'OLD BUTTONS', 'WINE CELLAR', 'FABRICS', 'THE LONG TABLE', 'PIANOS', 'SAILCLOTH', 'BAKERY', 'GALLERY 9', 'FRAMES', 'THE EGG DEPOT', 'COFFEE & CO', 'TILE WORKS', 'CHAIRS'], PORT = ['THE BRASS ANCHOR', 'OYSTERS', 'CHOWDER', 'ROPE & TAR', 'ALE HOUSE', 'SPICE CO', 'CHARTS', 'THE LAST FERRY', 'FISH & CHIPS', 'SEA BOOKS', 'TAPROOM', 'THE CROW\'S NEST', 'COFFEE', 'PIZZA'];
  function num(s) { var h = 0, i; for (i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 99991; return h; }
  function pick(a, h) { return a[h % a.length]; }
  function has(c) { return /marble|white|lime|grey/.test(c); }

  /*
   * One front, from its shell (near false) and its detail (near true). o.a, o.b its ends · H height · st storeys with the street floor · n bays · c wall ·
   * t 'ital' flat hoods on the windows · 'emp' round-shouldered ones, quoins · 'neo' bands and blocks · 'loft' brick, plain lintels · 'ware' the same with a dock and an iron awning ·
   * arch: round windows on the top floor and the first · side: not the main front · esc fire stairs · h a number of its own, that shops and paint come from
   */
  function loft(k, o, near) {
    var len = V.front(k, o.a, o.b), H = o.H, b = o.t === 'loft' || o.t === 'ware', c = 'q' + o.c, P = c + 'P', hc = b ? 1.05 : 1.35, g = Math.min(4.7, (H - hc) / o.st + 0.8), top = H - hc, f = (top - g) / (o.st - 1), n = o.n, e = 0.45, bw = (len - 2 * e) / n, ip = pick(['black', 'dark', 'cream', 'grey', 'olive', 'white', 'red', 'dark'], o.h), I = 'i' + ip, crown = b ? P : 'i' + pick(['cream', 'white', 'grey', 'dark', 'sand'], o.h >> 3) + 'P', i, j, x;
    var ng = Math.max(1, Math.round((len - 0.8) / (b ? 3.1 : 2.4))), gw = (len - 0.8) / ng, st = function (j) { return o.arch && (j === o.st - 1 || j === 1) ? 'A' : 'W'; };
    if (!near) {
      if (o.t === 'ware' || o.side && b) k.wall(len, 0, 0, 0, 0, g, c + (o.arch ? 'A' : 'W'), { n: ng, fl: 1, e: 0.4 }); else k.wall(len, 0, 0, 0, 0, g, I + 'G', { n: ng, fl: 1, e: 0.4, t: 0.6 });
      for (j = 1; j < o.st; j = i) { for (i = j + 1; i < o.st && st(i) === st(j); i++); k.wall(len, 0, 0, 0, g + (j - 1) * f, g + (i - 1) * f, c + st(j), { n: n, e: e, fl: i - j }); }
      k.wall(len, 0, 0, 0, top, H, crown); V.run(k, 0, len, top, b ? [[0, 0], [0.12, 0.1], [0.12, hc * 0.5], [0.34, hc * 0.72], [0.34, hc], [0, hc]] : [[0.05, 0], [0.06, hc * 0.5], [0.62, hc * 0.68], [0.72, hc], [0, hc]], crown); V.run(k, 0, len, g - 0.32, [[0, 0], [0.22, 0.12], [0.22, 0.32], [0, 0.32]], o.t === 'ware' ? P : I + 'P');
      if (o.t === 'ware' && !o.side) { V.solid(k, 0.5, len - 0.5, 0, 1.15, 0, 0.95); shed(false); }
      return len;
    }
    function shed(near) {   // the iron awning over a loading dock, hung from the wall
      var y = g - 0.55, d = 2.5, q; k.quad([0.3, y - 0.35, d], [len - 0.3, y - 0.35, d], [len - 0.3, y + 0.35, 0.05], [0.3, y + 0.35, 0.05], 'qShed', P0); k.quad([len - 0.3, y - 0.42, d], [0.3, y - 0.42, d], [0.3, y + 0.28, 0.05], [len - 0.3, y + 0.28, 0.05], 'qShed', P0); k.quad([0.3, y - 0.62, d], [len - 0.3, y - 0.62, d], [len - 0.3, y - 0.33, d], [0.3, y - 0.33, d], 'qShed', P0);
      if (near) for (q = 0; q <= ng; q++) { var X = 0.45 + (len - 0.9) * q / ng; k.tube([[X, y - 0.3, d - 0.1], [X, y + 2.1, 0.05]], 0.03, 4, 'vIron'); }
    }
    // ---- the street floor
    if (o.t === 'ware') {
      if (!o.side) {
        V.slab(k, 0.5, len - 0.5, 0, 0.95, 1.15, 'qDock'); V.slab(k, 0.5, len - 0.5, 0.78, 0.95, 1.22, 'vIron', { under: true }); shed(true); for (i = 0; i < 3; i++) V.slab(k, len - 0.5, len - 0.05, 0, 0.32 * (3 - i), 0.38 * (i + 1), 'qStep');
      }
      for (i = 0; i < ng; i++) { x = 0.4 + (i + 0.5) * gw; if (!o.side && (i + o.h) % 3 !== 1) { k.quad([x - gw * 0.36, 0.95, 0.03], [x + gw * 0.36, 0.95, 0.03], [x + gw * 0.36, g - 0.75, 0.03], [x - gw * 0.36, g - 0.75, 0.03], (i + o.h) % 2 ? 'qRoll' : 'vDoor'); V.slab(k, x - gw * 0.42, x + gw * 0.42, g - 0.78, g - 0.48, 0.09, 'qStep', { under: true }); } }
    } else if (!(o.side && b)) {
      for (i = 0; i <= ng; i++) { x = 0.4 + i * gw; if (i === 0 || i === ng) { V.slab(k, i ? len - 0.62 : 0.02, i ? len - 0.02 : 0.62, 0, g - 0.62, 0.2, b ? P : I + 'P'); V.slab(k, i ? len - 0.68 : 0, i ? len : 0.68, 0, 0.7, 0.27, I + 'P'); } else V.half(k, x, 0.16, 0.12, g - 0.62, I + 'P', { cor: true, cap: 0.48, foot: 0.4 }); }
      V.slab(k, 0, len, g - 0.62, g - 0.32, 0.18, I + 'P', { under: true }); if (!o.side) { V.slab(k, 0.5, len - 0.5, 0, 0.16, 0.85, 'vIron'); for (i = 0; i < ng; i++) if (ng < 3 ? i === 0 : i % 3 === 1) { x = 0.4 + (i + 0.5) * gw; k.quad([x - 0.7, 0.16, 0.07], [x + 0.7, 0.16, 0.07], [x + 0.7, 3, 0.07], [x - 0.7, 3, 0.07], 'vDoor'); } }
      if (!o.side && o.h % 2) { var w = pick(NAMES, o.h >> 2), h = Math.min(0.3, 0.7 * len / V.width(w, 1)); V.text(k, w, len / 2, g - 0.6, h, 0.2, /cream|white|grey/.test(ip) ? 'vIron' : 'vWhite', { w: 0.8 }); } else if (!o.side && o.h % 4 === 0) V.awning(k, 0.7, Math.min(len - 0.7, 0.7 + 2 * gw), g - 0.75, 1.3, pick(['awBlack', 'awNavy', 'awWine', 'awGreen'], o.h >> 4), { h: 0.7 });
    }
    // ---- the windows above
    for (j = 1; j < o.st; j++) {
      var y = g + (j - 1) * f, A = st(j) === 'A', q = f / 3.8, y0 = y + 0.62 * q, y1 = y0 + (A ? 2.6 : 2.35) * q, ww = (b ? 1.5 / 2.55 : 1.12 / 2) * bw, s = b ? 'qStep' : P;
      for (i = 0; i < n; i++) {
        x = e + (i + 0.5) * bw; V.slab(k, x - ww / 2 - 0.12, x + ww / 2 + 0.12, y0 - 0.16, y0, 0.13, s, { under: true });
        if (A) V.ring(k, x, y1 - ww / 2, ww, 0.2, 0.09, b ? P : s, { n: 6, inner: false, key: !b });
        else if (o.t === 'ital') { V.slab(k, x - ww / 2 - 0.1, x + ww / 2 + 0.1, y1, y1 + 0.22, 0.07, s, { under: true, top: false }); V.slab(k, x - ww / 2 - 0.2, x + ww / 2 + 0.2, y1 + 0.22, y1 + 0.36, 0.24, s, { under: true }); }
        else if (o.t === 'emp') { V.slab(k, x - ww / 2 - 0.16, x + ww / 2 + 0.16, y1, y1 + 0.3, 0.12, s, { under: true, top: false }); k.poly([[x - ww / 2 - 0.16, y1 + 0.3, 0.12], [x + ww / 2 + 0.16, y1 + 0.3, 0.12], [x + ww * 0.3, y1 + 0.46, 0.12], [x - ww * 0.3, y1 + 0.46, 0.12]], s); [-1, 1].forEach(function (u) { V.slab(k, x + u * (ww / 2 + 0.09) - 0.07, x + u * (ww / 2 + 0.09) + 0.07, y0, y1, 0.07, s, { top: false }); }); }
        else V.slab(k, x - ww / 2 - 0.16, x + ww / 2 + 0.16, y1, y1 + 0.28, 0.06, s, { under: true });
      }
      if (j > 1 && (o.t === 'neo' || o.t === 'emp')) V.run(k, 0, len, y - 0.1, [[0, 0], [0.16, 0.08], [0.16, 0.22], [0, 0.22]], P);
      if (!b && j < o.st) for (i = 0; i < 5; i++) [0, len - 0.42].forEach(function (u) { V.slab(k, u, u + (i % 2 ? 0.3 : 0.42), y + 0.15 + i * f / 5, y + 0.15 + (i + 0.8) * f / 5, 0.06, P, { top: false }); });
    }
    for (i = 0; i <= n; i += b ? n : 1) { x = Math.max(0.16, Math.min(len - 0.16, e + i * bw)); if (!b) V.slab(k, x - 0.11, x + 0.11, top + 0.12, top + hc * 0.72, 0.5, crown, { under: true }); }
    if (b) for (i = 0; i < Math.round(len / 0.55); i++) V.slab(k, (i + 0.25) * 0.55, (i + 0.65) * 0.55, top - 0.3, top + 0.1, 0.13, P, { under: true, top: false });
    if (o.esc) V.escape(k, len / 2, Math.min(3.6, len * 0.5), Array.apply(null, Array(o.st - 1)).map(function (v, i) { return g + i * f + 0.35; }), { s: 'vIron', bars: 0.45 });
    return len;
  }

  function fronts(r) {   // one line of the list as fronts
    var h = num(r[0]), F = [], i, kind = r[5]; for (i = 0; i < r[10].length; i += 2) {
      var e = V.side(r[3], r[10][i]), n = r[10][i + 1], l = Math.hypot(e[1][0] - e[0][0], e[1][1] - e[0][1]), main = !i;
      if (kind === 'h') F.push({ a: e[0], b: e[1], H: r[4], c: r[7], t: r[6], n: n, st: r[8], bh: 0, door: 0, seed: h + i, side: !main && l < 9, dorm: main && r[9] & 1 ? 1 + (l > 8) : 0, depth: Math.min(11, Math.sqrt(Math.abs(L.area(r[3])))), tr: pick(['white', 'cream', 'black', 'green'], h >> 2), stone: 'tstone', esc: false, six: true,
        shop: { c: r[9] & 4 ? 'gran' : pick(['black', 'green', 'red', 'navy', 'wood'], h), name: main ? pick(PORT, (h >> 1) + i) : null, ink: r[9] & 4 ? 'vBlack' : null, aw: main && h % 3 === 0 ? pick(['Red', 'Green', 'Navy', 'Black'], h >> 5) : null } });
      else if (kind === 'i') F.push({ a: e[0], b: e[1], H: r[4], st: r[8], g: 4.8, n: n, t: r[6], c: r[7], d: h, k: n > 5 ? 3 : 0, esc: main && h % 3 === 0, iron: true });
      else F.push({ a: e[0], b: e[1], H: r[4], st: r[8], n: n, t: r[6], c: r[7], arch: r[9] & 2, esc: main && r[9] & 8, side: !main, h: h });
    } return F;
  }
  function draw(k, r, o, near) { if (r[5] === 'h') { V.house(k, o, near); if (!near) V.houseSolid(k, o); } else if (r[5] === 'i') V.iron(k, o, near); else loft(k, o, near); }
  V.GRAND = V.GRAND || []; V.LOFTS.forEach(function (G) { G.forEach(function (r) { if (r[5] === 'i') fronts(r).forEach(function (f) { V.GRAND.push(f); }); }); });   // (what is between their columns: shopfront.js)
  V.LOFTS.forEach(function (G, gi) {
    var all = null, fs = function () { return all || (all = G.map(fronts)); };
    L.add('dlofts' + gi, { local: true, rows: G, x: G[0][1], z: G[0][2], near: 78, high: 30, cut: G.map(function (r) { return [r[1], r[2], 0.8]; }),
      shell: function (k) { G.forEach(function (r, i) { k.at(); var F = fs()[i], pitched = r[5] === 'h' && F[0].dorm; V.body(k, r[3], r[4], { fronts: r[10].filter(function (v, j) { return j % 2 === 0; }), par: pitched ? 0 : 0.45, s: r[5] === 'h' ? 'vParty' : 'vRear', top: r[11] }); F.forEach(function (f) { draw(k, r, f, false); }); }); },
      detail: G.map(function (r, i) { return function (k) { fs()[i].forEach(function (f) { draw(k, r, f, true); }); }; }) });
  });
})();
