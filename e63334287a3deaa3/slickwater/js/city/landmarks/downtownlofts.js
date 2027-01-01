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
  var C = { marble: ['stone', '#cbc7bb'], white: ['stucco', '#cdcac1'], sand: ['stone', '#a5957b'], brown: ['stone', '#6b574a'], lime: ['stone', '#b8ae99'], grey: ['stucco', '#94948f'], red: ['brick', '#7d5447'], deep: ['brick', '#65463c'], rust: ['brick', '#8c6450'], umber: ['brick', '#746556'], buff: ['brickbuff', '#a8977d'], pale: ['brickbuff', '#bdb5a6'], ash: ['brickbuff', '#8b8780'] };
  (V.NEWWALL || []).forEach(function (q) { C[q[0]] = q[1]; });   // (walls after photographs: downtownseen.js)
  Object.keys(C).forEach(function (c) {
    var b = /brick/.test(C[c][0]), n = 'q' + c; V.look(n + 'W', { kind: 1, bay: b ? 2.55 : 2, fh: 3.8, w: b ? 1.5 : 1.12, h: 2.35, sill: 0.62, dep: 0.26, px: b ? 2 : 1, py: 2, fr: 0.06, tex: C[c][0], wall: C[c][1], mu: C[c][2] || (b ? '#2c3632' : '#34322e'), bl: 0.45, lit: 0.9, e: 0.45, rough: 0.88, jh: b ? 0 : 0.6 });
    V.look(n + 'A', { kind: 5, h: 2.6 }, n + 'W'); V.look(n + 'T', { kind: 1, bay: 4.3, w: 3.3, h: 2.9, sill: 0.45, n: 3, mw: 0.24, dep: 0.45, px: 1, span: 1, sp: b ? '#5d4a40' : '#8a8475' }, n + 'W'); V.look(n + 'R', { kind: 5, bay: 4.3, w: 3.3, h: 3.4, sill: 0.02, dep: 0.45, px: 3, py: 3 }, n + 'W'); V.look(n + 'D', { kind: 5, bay: 2.15, w: 1.35, h: 2.6, sill: 0.6, dep: 0.35 }, n + 'W'); S(n + 'P', { kind: 0 }, n + 'W');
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
   * 'grand' (SoHo): a base, tall arches over several storeys, a crown of small windows · sf iron and glass at the street on every side, filled by shopfront.js · arch: round windows on the top floor and the first · side: not the main front · esc fire stairs · h a number of its own, that shops and paint come from
   */
  // SoHo's sidewalk lights: iron plates with rows of thick glass, let into the flags in front of a store so that daylight falls into its cellar; by night the cellar shines up
  S('vRearL', { tex: 'brickbuff', wall: '#bdb5a6' }, 'vRear');   // 24 to 28 Laight Street: cream on its long side too
  S('vVault', { kind: 1, bay: 0.15, fh: 0.15, w: 0.105, h: 0.105, sill: 0.022, dep: 0.012, px: 1, py: 1, fr: 0.004, tex: 'stucco', wall: '#3a3d3e', mu: '#2c2f30', bl: 0, lit: 2.4, rough: 0.55, e: 0.02, grit: 0.5 }); S('vVaultP', { kind: 0 }, 'vVault');
  V.vaults = function (k, len, z0, z1, h) {
    var n = Math.max(1, Math.round((len - 1) / 1.65)), w = (len - 1) / n, i, y = 0.163; for (i = 0; i < n; i++) { var a = 0.5 + i * w + 0.05, b = a + w - 0.1; if ((i + h) % 5 === 4) { k.quad([a, y, z1], [b, y, z1], [b, y, z0], [a, y, z0], 'vVaultP', P0); continue; } k.quad([a, y, z1], [b, y, z1], [b, y, z0], [a, y, z0], 'vVault'); }
    [[z0 - 0.07, z0], [z1, z1 + 0.07]].forEach(function (q) { k.quad([0.5, y + 0.004, q[1]], [len - 0.5, y + 0.004, q[1]], [len - 0.5, y + 0.004, q[0]], [0.5, y + 0.004, q[0]], 'vVaultP', P0); }); for (i = 0; i <= n; i++) { var x = 0.5 + i * w; k.quad([x - 0.05, y + 0.002, z1], [x + 0.05, y + 0.002, z1], [x + 0.05, y + 0.002, z0], [x - 0.05, y + 0.002, z0], 'vVaultP', P0); }
  };
  function street(o) { var b = o.t === 'loft' || o.t === 'ware' || o.t === 'grand', len = Math.hypot(o.b[0] - o.a[0], o.b[1] - o.a[1]), hc = b ? 1.05 : 1.35; return { g: Math.min(4.7, (o.H - hc) / o.st + 0.8), n: Math.max(1, Math.round((len - 0.8) / (b ? 3.1 : 2.4))), c: pick(['black', 'dark', 'cream', 'grey', 'olive', 'white', 'red', 'dark'], o.h) }; }
  function loft(k, o, near) {
    if (o.t === 'grand') return grand(k, o, near);
    var len = V.front(k, o.a, o.b), H = o.H, b = o.t === 'loft' || o.t === 'ware', c = 'q' + o.c, P = c + 'P', hc = b ? 1.05 : 1.35, g = Math.min(4.7, (H - hc) / o.st + 0.8), top = H - hc, f = (top - g) / (o.st - 1), n = o.n, e = 0.45, bw = (len - 2 * e) / n, ip = pick(['black', 'dark', 'cream', 'grey', 'olive', 'white', 'red', 'dark'], o.h), I = 'i' + ip, crown = o.cor || (b ? P : 'i' + pick(['cream', 'white', 'grey', 'dark', 'sand'], o.h >> 3) + 'P'), i, j, x;
    var ng = Math.max(1, Math.round((len - 0.8) / (b ? 3.1 : 2.4))), gw = (len - 0.8) / ng, st = function (j) { return o.arch && (j === o.st - 1 || j === 1) ? 'A' : 'W'; };
    if (!near) {
      if (o.t === 'ware' || o.side && b && !o.sf) k.wall(len, 0, 0, 0, 0, g, c + (o.arch ? 'A' : 'W'), { n: ng, fl: 1, e: 0.4 }); else k.wall(len, 0, 0, 0, 0, g, I + 'G', { n: ng, fl: 1, e: 0.4, t: 0.6 });
      for (j = 1; j < o.st; j = i) { for (i = j + 1; i < o.st && st(i) === st(j); i++); k.wall(len, 0, 0, 0, g + (j - 1) * f, g + (i - 1) * f, c + st(j), { n: n, e: e, fl: i - j }); }
      k.wall(len, 0, 0, 0, top, H, crown); V.run(k, 0, len, top, o.cor ? V.crown(hc + 0.5, 1.5) : b ? [[0, 0], [0.12, 0.1], [0.12, hc * 0.5], [0.34, hc * 0.72], [0.34, hc], [0, hc]] : [[0.05, 0], [0.06, hc * 0.5], [0.62, hc * 0.68], [0.72, hc], [0, hc]], crown); V.run(k, 0, len, g - 0.32, [[0, 0], [0.22, 0.12], [0.22, 0.32], [0, 0.32]], o.t === 'ware' ? P : I + 'P');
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
    } else if (!(o.side && b) || o.sf) {
      for (i = 0; i <= ng; i++) { x = 0.4 + i * gw; if (i === 0 || i === ng) { V.slab(k, i ? len - 0.62 : 0.02, i ? len - 0.02 : 0.62, 0, g - 0.62, 0.2, b ? P : I + 'P'); V.slab(k, i ? len - 0.68 : 0, i ? len : 0.68, 0, 0.7, 0.27, I + 'P'); } else V.half(k, x, 0.16, 0.12, g - 0.62, I + 'P', { cor: true, cap: 0.48, foot: 0.4 }); }
      V.slab(k, 0, len, g - 0.62, g - 0.32, 0.18, I + 'P', { under: true }); if (!o.side) { V.slab(k, 0.5, len - 0.5, 0, 0.16, 0.85, 'vIron'); if (!o.sf) for (i = 0; i < ng; i++) if (ng < 3 ? i === 0 : i % 3 === 1) { x = 0.4 + (i + 0.5) * gw; V.ironDoor(k, x, 0.16, I + 'P', o.h + i * 5); } }
      if (o.sf) { if (!o.side && o.v && o.h % 3) V.vaults(k, len, 0.95, 2.15, o.h); } else if (!o.side && o.h % 2) { var w = pick(NAMES, o.h >> 2), h = Math.min(0.3, 0.7 * len / V.width(w, 1)); V.text(k, w, len / 2, g - 0.6, h, 0.2, /cream|white|grey/.test(ip) ? 'vIron' : 'vWhite', { w: 0.8 }); } else if (!o.side && o.h % 4 === 0) V.awning(k, 0.7, Math.min(len - 0.7, 0.7 + 2 * gw), g - 0.75, 1.3, pick(['awBlack', 'awNavy', 'awWine', 'awGreen'], o.h >> 4), { h: 0.7 });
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

  // the big stores of Broadway and its side streets, 1885 to 1915: iron and glass, a storey under a band, piers that end in arches, a crown of small round windows
  function grand(k, o, near) {
    var len = V.front(k, o.a, o.b), H = o.H, c = 'q' + o.c, P = c + 'P', hc = 1.7, q = street(o), g = q.g, I = 'i' + q.c + 'P', ng = q.n, n = o.n, e = 0.45, bw = (len - 2 * e) / n, top = H - hc, f = (top - g) / (o.st - 1), nt = o.st > 7 ? 2 : 1, na = Math.max(1, o.st - 2 - nt), ya = g + f, yb = ya + (na - 1) * f, yc = yb + f, i, x, y;
    if (o.st < 5) { ya = g; na++; }
    if (!near) {
      k.wall(len, 0, 0, 0, 0, g, 'i' + q.c + 'G', { n: ng, fl: 1, e: 0.4, t: 0.6 }); if (ya > g) k.wall(len, 0, 0, 0, g, ya, c + 'T', { n: n, e: e, fl: 1 }); if (yb > ya) k.wall(len, 0, 0, 0, ya, yb, c + 'T', { n: n, e: e, fl: na - 1 }); k.wall(len, 0, 0, 0, yb, yc, c + 'R', { n: n, e: e, fl: 1 }); k.wall(len, 0, 0, 0, yc, top, c + 'D', { n: n * 2, e: e, fl: nt });
      k.wall(len, 0, 0, 0, top, H, P); V.run(k, 0, len, top, [[0.05, 0], [0.08, hc * 0.45], [0.75, hc * 0.66], [0.9, hc * 0.95], [0, hc]], P); V.run(k, 0, len, g - 0.32, [[0, 0], [0.26, 0.12], [0.26, 0.36], [0, 0.36]], P); if (ya > g) V.run(k, 0, len, ya - 0.3, [[0, 0], [0.3, 0.12], [0.3, 0.4], [0, 0.44]], P); V.run(k, 0, len, yc - 0.22, [[0, 0], [0.34, 0.16], [0.34, 0.4], [0, 0.44]], P); return len;
    }
    for (i = 0; i <= ng; i++) { x = 0.4 + i * (len - 0.8) / ng; if (i === 0 || i === ng) V.slab(k, i ? len - 0.6 : 0.02, i ? len - 0.02 : 0.6, 0, g - 0.32, 0.24, P); else V.half(k, x, 0.16, 0.12, g - 0.62, I, { cor: true, cap: 0.48, foot: 0.4 }); } V.slab(k, 0.6, len - 0.6, g - 0.62, g - 0.32, 0.18, I, { under: true }); if (!o.side) { V.slab(k, 0.6, len - 0.6, 0, 0.16, 0.7, 'vIron'); if (o.v && o.h % 3) V.vaults(k, len, 0.8, 2.15, o.h); }
    for (i = 0; i <= n; i++) { x = Math.max(0.42, Math.min(len - 0.42, e + i * bw)); V.slab(k, x - 0.36, x + 0.36, ya + 0.14, yb + f * 0.42, 0.2, P, { top: false }); V.slab(k, x - 0.44, x + 0.44, ya + 0.1, ya + 0.7, 0.28, P); V.slab(k, x - 0.46, x + 0.46, yb + f * 0.42, yb + f * 0.42 + 0.34, 0.3, P, { under: true }); if (ya > g) for (y = g + 0.3; y + 0.55 < ya - 0.3; y += 0.72) V.slab(k, x - 0.42, x + 0.42, y, y + 0.58, 0.12, P, { top: false }); }
    for (i = 0; i < n; i++) { x = e + (i + 0.5) * bw; V.ring(k, x, yb + 3.4 * f / 3.8 - 1.62 * bw / 4.3, Math.min(3.3 * bw / 4.3, 6), 0.3, 0.16, P, { n: 8, inner: false, key: true }); }
    for (y = 0; y < nt; y++) for (i = 0; i < n * 2; i++) { x = e + (i + 0.5) * bw / 2; V.slab(k, x - 0.8, x + 0.8, yc + y * f + 0.46 * f / 3.8, yc + y * f + 0.6 * f / 3.8, 0.14, P, { under: true }); }
    for (i = 0, y = Math.round(len / 0.8); i < y; i++) V.slab(k, (i + 0.22) * len / y, (i + 0.78) * len / y, top + hc * 0.36, top + hc * 0.64, 0.6, P, { under: true });
    if (o.esc) V.escape(k, len / 2, 3.4, Array.apply(null, Array(o.st - 1)).map(function (v, i) { return g + i * f + 0.35; }), { s: 'vIron', bars: 0.45 });
    return len;
  }

  // whose street floor is shopfront.js's: the ones marked in the list, and Canal Street's south side from Broadway to Lafayette Street
  function shops(r) { return r[9] & 16 && r[6] !== 'ware' || /Canal$/.test(r[0]) && r[1] > 870 && r[1] < 960; }
  // Schermerhorn Row (1811-12): four storeys of brick under one tall slate roof. Eaves and ridge as the laser scan has them: the City's model gives a flat roof between the two
  var ROOF = { '18 Fulton': [13.2, 19.1], '12 Fulton': [13.3, 19.4], '10 Fulton': [13.4, 19.1], '8 Fulton': [13.7, 19.2], '6 Fulton': [13.9, 19.4], '4 Fulton': [14, 19.3], '195 Front': [13.6, 19.1], '91 South': [13.9, 19.2], '2 Fulton': [15.6, 0, 5], '92 South': [15.9, 0, 5] };   // (the corner's two were raised a storey later: their roof is low)
  V.LOFTS.forEach(function (G) { G.forEach(function (r) { var q = ROOF[r[0]]; if (q && r[2] > 5650 && r[2] < 5790) { r[4] = q[0]; r[8] = q[2] || 4; r[11] = []; r.ridge = q[1]; } }); });
  function steep(k, r, f) {   // over one house: two slopes, brick gables, a dormer or two, chimneys at the party wall
    var l = V.front(k, f.a, f.b), H = r[4], y = r.ridge, D = 0, P = 'h' + f.c + 'P', PU = { plain: true, under: true }, i, m = k.m; for (i = 0; i < r[3].length; i += 2) D = Math.max(D, -((r[3][i] - m[0]) * m[3] + (r[3][i + 1] - m[1]) * m[2])); m = -D / 2;
    k.quad([0, H - 0.05, 0.2], [l, H - 0.05, 0.2], [l, y, m], [0, y, m], 'vSlate', PU); k.quad([l, H, -D], [0, H, -D], [0, y, m], [l, y, m], 'vSlate', PU); k.poly([[l, H, 0], [l, H, -D], [l, y, m]], P); k.poly([[0, H, -D], [0, H, 0], [0, y, m]], P);
    var n = l > 8 ? 2 : 1; for (i = 0; i < n; i++) V.dormer(k, l * (i + 0.5) / n, H + 0.9, 1.3, 1.4, -1.5, 'tblack', { d: 2.4, ped: 0.45 }); k.box(num(r[0]) % 2 ? 0.45 : l - 0.45, m + 1, 0.8, 2.2, y - 1.2, y + 1.7, P, PU);
  }
  function fronts(r) {   // one line of the list as fronts
    var h = num(r[0]), F = [], i, kind = r[5]; for (i = 0; i < r[10].length; i += 2) {
      var e = V.side(r[3], r[10][i]), n = r[10][i + 1], l = Math.hypot(e[1][0] - e[0][0], e[1][1] - e[0][1]), main = !i;
      if (r[8] < 2) continue; if (kind === 'h') F.push({ a: e[0], b: e[1], H: r[4], c: r[7], t: r[6], n: n, st: r[8], bh: 0, door: 0, seed: h + i, side: !main && l < 9, dorm: main && r[9] & 1 && !r.ridge ? 1 + (l > 8) : 0, depth: Math.min(11, Math.sqrt(Math.abs(L.area(r[3])))), tr: pick(['white', 'cream', 'black', 'green'], h >> 2), stone: 'tstone', esc: false, six: true,
        shop: { c: r[9] & 4 ? 'gran' : pick(['black', 'green', 'red', 'navy', 'wood'], h), name: main ? pick(r[2] > 5300 ? PORT : NAMES, (h >> 1) + i) : null, ink: r[9] & 4 ? 'vBlack' : null, aw: main && h % 3 === 0 ? pick(['Red', 'Green', 'Navy', 'Black'], h >> 5) : null } });
      else if (kind === 'i') F.push({ a: e[0], b: e[1], H: r[4], st: r[8], g: 4.8, n: n, t: r[6], c: r[7], d: h, k: n > 5 ? 3 : 0, esc: main && h % 3 === 0, iron: true });
      else F.push({ a: e[0], b: e[1], H: r[4], st: r[8], n: n, t: r[6], c: r[7], arch: r[9] & 2, esc: main && r[9] & 8, side: !main, h: h, sf: shops(r), v: r[2] < 4480, cor: r.cor });
    } return F;
  }
  // the lower wings of a house (r[13]: [height, outline, storeys, [side, windows ...]]) as lines of their own, in the same dress
  function wings(r) { return r.W || (r.W = (r[13] || []).map(function (w) { var q = r.slice(0, 12); q[3] = w[1]; q[4] = w[0]; q[8] = w[2]; q[9] = r[9] & ~9; q[10] = w[3]; q[11] = []; q.F = fronts(q); q.wing = true; return q; })); }
  function draw(k, r, o, near) { if (r[5] === 'h') { V.house(k, o, near); if (!near) V.houseSolid(k, o); } else if (r[5] === 'i') V.iron(k, o, near); else loft(k, o, near); }
  // a wooden water tank on a steel frame: over every second roof from six storeys up (it takes a tank to bring water higher than the mains do), where the City's model has nothing else standing
  function tank(k, r, f) {
    var h = num(r[0]) >> 2, l = V.front(k, f.a, f.b), m = k.m, H = r[4], i, a, on = function (x, z) { return V.inside(r[3], m[0] + x * m[2] + z * m[3], m[1] - x * m[3] + z * m[2]); }; if (f.st < 6 || h % 5 > 2 || l < 6) return;
    for (i = 0; i < 6; i++) {
      var x = l * (0.26 + 0.24 * ((h + i) % 3)), z = -4.2 - 3.2 * (i >> 1) - h % 3, X = m[0] + x * m[2] + z * m[3], Z = m[1] - x * m[3] + z * m[2]; if (![[-2, -2], [2, -2], [2, 2], [-2, 2]].every(function (e) { return on(x + e[0], z + e[1]); }) || r[11].some(function (t) { return Math.hypot(t[0] - X, t[1] - Z) < 2 + Math.max(t[2], t[3]) / 2; })) continue;
      var y = H + 2.6 + h % 4 * 0.5; [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (e) { k.box(x + e[0] * 1.15, z + e[1] * 1.15, 0.16, 0.16, H - 0.3, y, 'vIron', P0); }); k.box(x, z, 3, 3, y - 0.18, y, 'vIron', { plain: true, under: true }); k.lathe(x, z, [[1.6, y], [1.55, y + 3.2], [1.75, y + 3.2], [0, y + 4.4]], 10, 'vWood'); return;
    }
  }
  // advertisements painted on a bare side wall a hundred years ago (firms of our own), half washed off: r[12] = [side, from what height]
  var OLD = [['HOLLIS & SON', 'CORSETS', 'WHOLESALE'], ['STEAM', 'LAUNDRY', '2 FLOORS UP'], ['FINE', 'BUTTONS', 'EST. 1868'], ['KESSEL BROS', 'TWINE & CORD'], ['PAPER BOXES', 'ALL SIZES'], ['SILKS', 'RIBBONS', 'LACES'], ['THE BEST', 'RYE BREAD', 'IN TOWN'], ['DOLLS & TOYS', 'JOBBERS'], ['UMBRELLAS', 'MADE HERE'], ['HATS', 'CAPS', 'FEATHERS'], ['LOFTS TO LET', 'INQUIRE WITHIN'], ['MACHINERY', 'BOUGHT & SOLD']];
  function ghost(k, r) {
    var s = V.side(r[3], r[12][0]), l = V.front(k, s[0], s[1]), t = pick(OLD, num(r[0])), y1 = r[4] - 1.2, y0 = Math.max(r[12][1], y1 - 9.5), w = Math.min(l - 1, 12), x0 = l / 2 - w / 2, h = (y1 - y0) / t.length; k.quad([x0, y0, 0.03], [x0 + w, y0, 0.03], [x0 + w, y1, 0.03], [x0, y1, 0.03], 'vWash', P0);
    t.forEach(function (q, i) { V.text(k, q, l / 2, y1 - (i + 0.8) * h, Math.min(h * 0.6, 0.88 * w / V.width(q, 1)), 0.05, 'vWashInk', { w: 1.5 }); });
  }
  V.GRAND = V.GRAND || []; V.LOFTS.forEach(function (G) { G.forEach(function (r) { if (r[5] === 'i') fronts(r).forEach(function (f) { f.r = r; f.G = G; V.GRAND.push(f); }); else if (shops(r) && r[5] !== 'h') fronts(r).forEach(function (f) { var q = street(f); V.GRAND.push({ a: f.a, b: f.b, H: f.H, g: q.g, n: q.n, c: q.c, e: 0.4, d: 0, r: r, G: G }); }); }); });   // (what is between their columns: shopfront.js)
  V.LOFTS.forEach(function (G, gi) {
    var fs = function (r) { return r.F || (r.F = fronts(r)); };   // (by the house, not by its number: landmarks.js takes houses out of G that somebody has made by hand)
    L.add('dlofts' + gi, { local: true, rows: G, x: G[0][1], z: G[0][2], near: 78, high: 30, cut: G.map(function (r) { return [r[1], r[2], 0.8]; }),
      shell: function (k) { G.forEach(function (o) { [o].concat(wings(o)).forEach(function (r) { k.at(); var F = fs(r), pitched = r[5] === 'h' && F[0] && (F[0].dorm || r.ridge); V.body(k, r[3], r[4], { fronts: F.length ? r[10].filter(function (v, j) { return j % 2 === 0; }) : [], par: pitched ? 0 : 0.45, s: r[5] === 'h' ? 'vParty' : / Laight$|^163 Front/.test(r[0]) && r[7] === 'pale' ? 'vRearL' : 'vRear', top: r[11] }); F.forEach(function (f) { draw(k, r, f, false); }); if (r.ridge && F[0] && !r.wing) steep(k, r, F[0]); k.at(); if (!r.wing) tank(k, r, F[0]); }); }); },
      detail: G.map(function (r) { return function (k) { [r].concat(wings(r)).forEach(function (q) { fs(q).forEach(function (f) { draw(k, q, f, true); }); }); if (r[12] && r[12].length) { k.at(); ghost(k, r); } }; }) });
  });
})();
