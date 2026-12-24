/*
 * The big ordinary buildings of 14th to 34th Street that nobody lists and everybody walks past: the toy makers' tower on Madison Square, the insurance block on Seventh Avenue, Madison Green
 * beside the Flatiron, and two apartment towers. Outlines, setbacks and heights are the City's; colour, bays and crowns were read off the government's aerial photos (NAIP 2019 and 2022, looked at with
 * tools/photos/air.py); what stands at the pavement comes from general knowledge.
 * A building is a stack of steps [y0, y1, outline, layers], a layer is [foot, top, style, floors]; `pick` gives a wall another style by the way it looks (nx, nz) and its length.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, D = L.D, V = RP.Villages, P0 = { plain: true };
  function stack(id, o) {
    L.add(id, { local: !o.sky, x: o.x, z: o.z, near: o.near || 150, high: o.high, cut: o.cut || [[o.x, o.z, 1.5]],
      shell: function (k) {
        o.T.forEach(function (t, i) { t[3].forEach(function (l, j) { k.prism(t[2], l[0], l[1], l[2], { fl: l[3] || 1, top: j === t[3].length - 1 ? 'gravel' : null, each: o.pick ? function (q, x0, z0, x1, z1) { var n = Math.hypot(x1 - x0, z1 - z0), s = o.pick(l[2], (z1 - z0) / n, (x0 - x1) / n, n, l, i); return s ? { s: s } : null; } : null }); }); });
        (o.bands || []).forEach(function (b) { D.band(k, o.T[b[0]][2], b[1], b[2], b[3]); }); (o.crowns || []).forEach(function (b) { D.crown(k, o.T[b[0]][2], b[1], b[2], b[3]); });
        if (o.roof) o.roof(k); k.at();
      },
      detail: function (k) { o.more(k); k.at(); } });
  }
  // a shop front: posts, a rail, a sign over each named bay; a doorway where it says '*'
  function shops(k, a, b, N, y, post, sign) {
    var l = V.front(k, a, b), n = N.length, w = l / n, i; for (i = 0; i <= n; i++) V.slab(k, Math.max(0, i * w - 0.35), Math.min(l, i * w + 0.35), 0, y, 0.22, post); V.slab(k, 0, l, 0, 0.45, 0.14, post);
    N.forEach(function (s, j) { var m = (j + 0.5) * w; if (s === '*') { V.slab(k, m - w * 0.36, m + w * 0.36, y - 1.5, y - 1.2, 2.4, 'vBlack', { under: true }); k.quad([m - 1.7, 0.1, 0.1], [m + 1.7, 0.1, 0.1], [m + 1.7, y - 1.6, 0.1], [m - 1.7, y - 1.6, 0.1], 'vDoor'); [-0.85, 0, 0.85].forEach(function (d) { V.slab(k, m + d - 0.04, m + d + 0.04, 0.1, y - 1.6, 0.16, 'vGold'); }); return; }
      V.slab(k, m - w / 2 + 0.45, m + w / 2 - 0.45, y - 1.25, y - 0.35, 0.18, sign || 'vBlack'); if (s) V.text(k, s, m, y - 1.02, Math.min(0.46, (w - 1.6) / V.width(s, 1)), 0.2, 'vCream'); });
    // behind the glass: the room and the goods of the shop whose name is over it (shops.js). A bay without a name belongs to the one before it (at the beginning: to the next); a bay is cut into panes about 2 m wide, a door in the middle
    if (RP.Shops && RP.Shops.behind) for (i = 0; i < n; i = e) {
      var e = i + 1, P = [], nm, q, c, h = Math.min(4.9, y - 1.28), b, j; if (N[i] === '*') continue; nm = N[i]; while (e < n && N[e] !== '*' && (!N[e] || !nm)) { nm = nm || N[e]; e++; } if (!nm) continue; if (h < y - 1.3) for (j = i; j < e; j++) V.slab(k, j * w + 0.35, (j + 1) * w - 0.35, h, h + 0.14, 0.14, post);   // (in a floor twice as high: plain glass above a rail)
     
      c = Math.max(1, Math.round((w - 0.8) / 2)); q = (w - 0.8) / c; b = Math.floor((e - i) * c / 2); for (j = 0; j < (e - i) * c; j++) { var x = (i + Math.floor(j / c)) * w + 0.4 + (j % c) * q; P.push([x + 0.03, x + q - 0.03, j === b]); if (j % c) V.slab(k, x - 0.04, x + 0.04, 0.45, h, 0.1, post); if (j === b) V.slab(k, x, x + q, 2.35, 2.45, 0.1, post), V.slab(k, x + q - 0.3, x + q - 0.24, 0.9, 1.6, 0.14, 'vGold'); }
      RP.Shops.behind(k, P, 0.45, h, nm);
    }
    k.at();
  }
  V.bigStack = stack; V.bigShops = shops;   // (chelsea-sky.js)
  // ------------------------------------------------------------------ the toy makers' second house on Madison Square (1915), Broadway from 24th to 25th: sixteen pale floors under a green copper cornice, and since 2015 a stepped pale crown of flats
  S('tyB', { kind: 1, bay: 5.2, fh: 4.1, w: 4, h: 2.6, sill: 0.8, n: 2, mw: 0.42, px: 1, py: 2, dep: 0.38, tex: 'brickbuff', wall: '#c9c1ac', mu: '#3c4340', bl: 0.3, lit: 0.9, e: 0.7 }); S('tyL', { tex: 'stone', wall: '#d0c8b6', jh: 0.7, jw: 1.5 }, 'tyB'); S('tyP', { kind: 0, tex: 'stone', wall: '#d0c8b6' });
  S('tyA', { kind: 5, bay: 5.2, fh: 8.4, w: 3.9, h: 7.4, sill: 0.4, n: 2, px: 2, py: 5, dep: 0.45, mw: 0.2 }, 'tyL'); S('tyG', { kind: 1, bay: 5.2, fh: 6, w: 4.3, h: 4.8, sill: 0.4, n: 2, mw: 0.12, py: 1, bl: 0, lit: 3, dep: 0.4, mu: '#2f3630' }, 'tyL'); S('tyC', { kind: 0, tex: 'stucco', wall: '#7f9c88', rough: 0.75 });
  S('tyN', { kind: 1, bay: 3.1, fh: 4, w: 2.1, h: 3.1, sill: 0.45, n: 1, px: 1, py: 1, dep: 0.4, tex: 'stucco', wall: '#d3d0c6', mu: '#3a3f42', bl: 0.3, lit: 1.2, e: 0.5 });
  var ty = [495.1, 1641.4, 495.1, 1657.6, 547.3, 1657.5, 550.5, 1652.6, 534.5, 1614.8, 517.2, 1614.8, 517.2, 1641.4];
  stack('toyTower', { x: 526.3, z: 1640.1, high: 90, T: [
    [0, 10.9, [501.9, 1614.8, 501.9, 1629.1, 517.2, 1629, 517.2, 1614.8], [[0, 10.9, 'tyB', 2]]],
    [0, 67.8, ty, [[0, 6, 'tyG', 1], [6, 14.4, 'tyL', 2], [14.4, 55, 'tyB', 10], [55, 67.8, 'tyA', 1]]],
    [67.8, 84.7, [510.3, 1641.4, 510.3, 1654.6, 542.9, 1654.6, 546, 1650.6, 532.1, 1619.3, 519.4, 1619.3, 519.4, 1633.1, 517.2, 1633.1, 517.2, 1641.4], [[67.8, 84.7, 'tyN', 4]]],
    [84.7, 93, [511.5, 1641.4, 511.5, 1652.1, 538.8, 1652.1, 541.5, 1647.7, 530.7, 1621.7, 520.7, 1621.7, 520.7, 1641.4], [[84.7, 93, 'tyN', 2]]],
    [93, 98.4, [518.8, 1632.1, 518.8, 1645.1, 528.2, 1645.1, 528.2, 1650.2, 534.7, 1650.2, 538.3, 1644.4, 536, 1637.1, 529.3, 1637.1, 529.3, 1632.1], [[93, 98.4, 'tyN', 1]]]],
    pick: function (s, nx, nz, n, l, i) { return i === 1 && (nx < -0.9 || nz < -0.9 && n > 20 || nx < 0 && nz < 0) ? 'tyP' : null; },
    bands: [[1, 5.7, 'tyP', 0.35], [1, 14.1, 'tyP', 0.45], [1, 54.6, 'tyP', 0.5], [2, 84.2, 'tyP', 0.3], [3, 92.5, 'tyP', 0.3]], crowns: [[1, 66.6, 'tyC', 1.5]],
    more: function (k) {
      shops(k, [495.1, 1657.6], [547.3, 1657.5], ['JACK & BOX', 'YO-YO SUPPLY CO', null, '*', null, 'THE WIND-UP', 'TIN SOLDIER TAILORS', null], 5.6, 'tyP'); shops(k, [550.5, 1652.6], [534.5, 1614.8], ['SPINNING TOP COFFEE', null, '*', 'BUTTON EYES', 'MARBLES', null], 5.6, 'tyP');
      [[[495.1, 1657.6], [547.3, 1657.5]], [[550.5, 1652.6], [534.5, 1614.8]]].forEach(function (f) { var l = V.front(k, f[0], f[1]), n = Math.round((l - 1.4) / 5.2), w = (l - 1.4) / n, j; for (j = 0; j <= n; j++) { var x = Math.max(0.5, Math.min(l - 0.5, 0.7 + j * w)); V.slab(k, x - 0.42, x + 0.42, 14.5, 54.5, 0.2, 'tyP'); V.slab(k, x - 0.5, x + 0.5, 55.2, 66.2, 0.42, 'tyP'); } for (j = 0; j < l / 1.3 - 1; j++) V.slab(k, 0.6 + j * 1.3, 1 + j * 1.3, 65.9, 66.6, 1.1, 'tyC', { under: true }); k.at(); });
    } });
  // ------------------------------------------------------------------ the insurance company's block (Starrett & Van Vleck, 1923), Seventh Avenue from 31st to 32nd: eleven bays of three windows, tall openings at the foot and the top, terraces stepping back behind them
  S('eqB', { kind: 1, bay: 5.4, fh: 3.85, w: 4.5, h: 2.2, sill: 0.9, n: 3, mw: 0.42, px: 1, py: 2, dep: 0.35, tex: 'brickbuff', wall: '#beb49e', mu: '#4a4a44', bl: 0.4, lit: 1, e: 0.6 }); S('eqP', { kind: 0, tex: 'stone', wall: '#cfc6b2' }); S('eqL', { kind: 1, bay: 5.4, fh: 8, w: 4, h: 6.9, sill: 0.4, n: 3, mw: 0.14, px: 1, py: 4, dep: 0.6, tex: 'stone', wall: '#cfc6b2', mu: '#2f3331', bl: 0, lit: 1.4, e: 0.6, jh: 0.75, jw: 1.6 });
  S('eqG', { fh: 6.6, h: 5.6, sill: 0.4, py: 1, lit: 3 }, 'eqL'); S('eqT', { kind: 5, fh: 11, h: 10, py: 5, px: 3, n: 1, w: 3.9 }, 'eqL'); S('eqQ', { kind: 0, tex: 'brickbuff', wall: '#beb49e' }); S('eqU', { bay: 2.7, w: 1.5, n: 1, mw: 0 }, 'eqB');
  var q0 = [18.5, 1050.2, 18.5, 1110.5, 97.3, 1110, 97.3, 1086.3, 64.1, 1086.2, 64.1, 1074.4, 97.3, 1074.4, 97.3, 1071.7, 104.8, 1071.7, 104.8, 1050.1], q1 = [18.5, 1050.2, 18.5, 1106.7, 59.4, 1106.8, 59.4, 1105.5, 97.3, 1105.4, 97.3, 1086.3, 64.1, 1086.2, 64.1, 1074.4, 97.3, 1074.4, 97.3, 1071.7, 104.8, 1071.7, 104.8, 1051.3];
  stack('penn11', { x: 59.9, z: 1082.8, high: 100, T: [
    [0, 10.4, [64.1, 1074.4, 64.1, 1086.3, 97.3, 1086.3, 97.3, 1074.4], [[0, 10.4, 'eqQ']]],
    [0, 45.9, q0, [[0, 6.6, 'eqG', 1], [6.6, 14.6, 'eqL', 1], [14.6, 45.9, 'eqB', 7]]],
    [45.9, 73.9, q1, [[45.9, 61.9, 'eqB', 4], [61.9, 73.9, 'eqB', 3]]],
    [73.9, 85.9, [18.5, 1053.3, 18.5, 1106.7, 59.4, 1106.8, 59.4, 1098.7, 97.3, 1098.7, 97.3, 1086.3, 64.1, 1086.2, 64.1, 1074.4, 97.3, 1074.4, 97.3, 1071.7, 104.8, 1071.7, 104.8, 1056.9, 59.1, 1056.9, 59.1, 1053.3], [[73.9, 85.9, 'eqT', 1]]],
    [85.9, 95.1, [20.1, 1056.2, 20.1, 1104.2, 57.1, 1104.1, 57.1, 1096.2, 65.9, 1096.2, 65.9, 1086.2, 64.1, 1086.2, 64.1, 1059.5, 57.2, 1059.5, 57.2, 1056.1], [[85.9, 95.1, 'eqU', 2]]],
    [95.1, 104.2, [22.6, 1058.5, 22.7, 1101.8, 54.7, 1101.8, 54.7, 1093.6, 64.1, 1093.6, 64.1, 1061.6, 54.7, 1061.6, 54.7, 1058.4], [[95.1, 104.2, 'eqU', 2]]],
    [104.2, 121.4, [47.8, 1065.3, 47.8, 1089.9, 59.2, 1089.9, 59.2, 1065.3], [[104.2, 121.4, 'eqQ']]], [104.2, 111.1, [31.5, 1065.7, 31.5, 1089, 46.2, 1089, 46.2, 1065.7], [[104.2, 111.1, 'eqQ']]]],
    pick: function (s, nx, nz, n, l, i) { return nx > 0.9 && (i < 3) && s !== 'eqB' ? 'eqQ' : null; },
    bands: [[1, 6.3, 'eqP', 0.3], [1, 14.2, 'eqP', 0.6], [1, 45, 'eqP', 0.35], [2, 73, 'eqP', 0.7], [4, 94.4, 'eqP', 0.35], [5, 103.4, 'eqP', 0.4], [6, 120.6, 'eqP', 0.3]], crowns: [[3, 85, 'eqP', 1]],
    roof: function (k) { [1071.4, 1083.4].forEach(function (z) { [35.3, 42.4].forEach(function (x) { k.lathe(x, z, [[2.7, 111.1], [2.7, 112.7], [2.2, 112.7], [2.1, 112]], 8, 'eqP', { flat: true }); }); }); },
    more: function (k) {
      shops(k, [18.5, 1050.2], [18.5, 1110.5], ['ACTUARY & SONS', null, 'LAST CALL LUGGAGE', null, 'THE FINE PRINT', '*', 'TRACK NINETEEN', null, 'DELAYED DELI', null, 'UMBRELLAS'], 6, 'eqP'); shops(k, [18.5, 1110.5], [97.3, 1110], ['UMBRELLAS', null, 'SHOE REPAIR', null, null, '*', null, 'NAPKIN CAFE', null, null, 'KEYS CUT', null, null, null], 6, 'eqP');
      [[[18.5, 1050.2], [18.5, 1110.5], 1], [[18.5, 1110.5], [97.3, 1110], 0]].forEach(function (f) { var l = V.front(k, f[0], f[1]), n = Math.round((l - 1.2) / 5.4), w = (l - 1.2) / n, j; for (j = 0; j <= n; j++) { var x = Math.max(0.5, Math.min(l - 0.5, 0.6 + j * w)); V.slab(k, x - 0.5, x + 0.5, 6.8, 13.9, 0.32, 'eqP'); V.slab(k, x - 0.4, x + 0.4, 14.9, f[2] ? 72.8 : 44.8, 0.16, 'eqQ'); if (f[2] && x > 2.7 && x < l - 3) V.slab(k, x - 0.5, x + 0.5, 74.2, 84.4, 0.4, 'eqP'); } k.at(); });
      // the little stone posts along the edges of the terraces
      [[3, 86.6, 5.4], [4, 95.1, 5.4], [5, 104.2, 5.4]].forEach(function (b) { D.along(k, [[], [], [], [18.5, 1053.3, 18.5, 1106.7, 59.4, 1106.8], [20.1, 1056.2, 20.1, 1104.2, 57.1, 1104.1], [22.6, 1058.5, 22.7, 1101.8, 54.7, 1101.8]][b[0]], b[2], function () { k.box(0, -0.35, 0.9, 0.7, b[1], b[1] + 1.5, 'eqP', P0); }, { ends: true, e: 1, only: [0, 1] }); });
    } });
  // ------------------------------------------------------------------ Madison Green (1982), beside the Flatiron: tan brick fins from the pavement to the sky, and between them four stripes of wide windows
  S('mgW', { kind: 1, bay: 3.1, fh: 3.02, w: 2.6, h: 1.75, sill: 0.8, n: 2, mw: 0.08, px: 1, py: 1, dep: 0.16, tex: 'brickbuff', wall: '#a59a80', mu: '#3b3a36', sp: '#7d7462', span: 1, bl: 0.45, lit: 1.1, e: 1 }); S('mgP', { kind: 0, tex: 'brickbuff', wall: '#ac9f84' }); S('mgS', { bay: 5, w: 1.7, n: 1, mw: 0, span: 0, wall: '#ac9f84', e: 1.6 }, 'mgW');
  S('mgG', { kind: 1, bay: 3.8, fh: 4.6, w: 3.4, h: 3.7, sill: 0.35, n: 1, px: 1, py: 1, dep: 0.4, tex: 'stucco', wall: '#8a7f69', mu: '#2c2b28', bl: 0, lit: 3, e: 0.4 });
  stack('madisonGreen', { x: 671.7, z: 1790.5, high: 90, T: [
    [0, 84.4, [648.8, 1775.6, 649.5, 1778.2, 651.3, 1777.7, 653.5, 1785.4, 651.7, 1785.9, 652.5, 1788.6, 654.3, 1788.1, 657.4, 1799.1, 655.6, 1799.6, 656.3, 1802.3, 658.2, 1801.8, 660.3, 1809.5, 658.5, 1810, 659.3, 1812.8, 661.1, 1812.2, 662.3, 1816.3, 671.8, 1816.3, 671.8, 1818, 674.7, 1818, 674.7, 1816.3, 678.9, 1816.3, 678.9, 1805.5, 675.1, 1805.5, 675.1, 1791.8, 676.2, 1791.8, 676.2, 1790, 690, 1790, 690, 1792.2, 693.1, 1792.2, 693.1, 1790, 696.8, 1790, 696.8, 1771.4, 692.8, 1771.4, 692.8, 1769.6, 690.5, 1769.6, 690.5, 1771.4, 678.7, 1771.4, 678.7, 1769.6, 676.1, 1769.6, 676.1, 1771.4, 664.4, 1771.4, 664.4, 1769.6, 662.1, 1769.6, 662.1, 1771.4, 649.6, 1771.4, 650.6, 1775.1], [[0, 4.6, 'mgG', 1], [4.6, 84.4, 'mgW', 29]]],
    [84.4, 87.8, [652.1, 1773.7, 661.5, 1809.5, 662.3, 1809.2, 663.8, 1814.6, 676.9, 1813.9, 676.9, 1806.4, 673.2, 1806.4, 672.7, 1793.1, 674.2, 1793.1, 674.2, 1789, 676.7, 1789, 676.7, 1787.7, 694, 1788.4, 693.9, 1773.7], [[84.4, 87.8, 'mgP']]],
    [87.8, 96, [661, 1779.6, 663.1, 1787.3, 672.6, 1787.2, 672.6, 1785.6, 675.7, 1785.6, 675.7, 1779.6], [[87.8, 96, 'mgP']]]],
    pick: function (s, nx, nz, n) { return s === 'mgP' ? null : n < 3.2 ? 'mgP' : s === 'mgW' && (nz > 0.9 || nx > 0.9) ? 'mgS' : null; },
    roof: function (k) { k.lathe(667.5, 1783.4, [[3.9, 96], [3.9, 99.8], [0, 101.4]], 10, 'mgP', { flat: true }); },
    more: function (k) {
      shops(k, [651.3, 1777.7], [653.5, 1785.4], ['WEDGE PIZZA', null], 4.5, 'mgP'); shops(k, [654.3, 1788.1], [657.4, 1799.1], [null, 'GREEN THUMB PLANTS', null], 4.5, 'mgP'); shops(k, [658.2, 1801.8], [660.3, 1809.5], ['TRIANGLE OPTICS', null], 4.5, 'mgP'); shops(k, [676.1, 1771.4], [664.4, 1771.4], [null, 'HALF PAST BAGEL', null], 4.5, 'mgP'); shops(k, [690.5, 1771.4], [678.7, 1771.4], ['PILLOW FIGHT', null, 'NAILS'], 4.5, 'mgP');
      var l = V.front(k, [662.3, 1816.3], [671.8, 1816.3]); V.slab(k, 1, l - 1, 3.4, 3.8, 3.4, 'mgP', { under: true }); [1.6, l - 1.6].forEach(function (x) { k.box(x, 3, 0.35, 0.35, 0, 3.4, 'mgP', P0); }); V.text(k, 'THE GREEN WEDGE', l / 2, 3.46, 0.26, 3.45, 'vGold');
    } });
  // ------------------------------------------------------------------ the slab at Park Avenue South and 22nd (1987): four floors along the avenue, a pale tower behind, a swimming pool under green glass on the roof
  S('puW', { kind: 1, bay: 3.4, fh: 3, w: 2.5, h: 1.7, sill: 0.8, n: 2, mw: 0.08, px: 1, py: 1, dep: 0.16, tex: 'stucco', wall: '#bdb7a8', mu: '#54534e', bl: 0.45, lit: 1.1, e: 0.8, jw: 3.4, jh: 3 }); S('puP', { kind: 0, tex: 'stucco', wall: '#bdb7a8', jw: 3.4, jh: 3 }); S('puS', { bay: 6, w: 1.6, n: 1, mw: 0, e: 2 }, 'puW'); S('puG', { kind: 1, bay: 4.2, fh: 5, w: 3.6, h: 4, sill: 0.35, n: 2, py: 1, bl: 0, lit: 3, dep: 0.4, mu: '#33342f', e: 0.5 }, 'puW');
  S('puA', { kind: 1, bay: 1.6, fh: 2.4, w: 1.5, h: 2.3, sill: 0.05, n: 1, px: 1, py: 1, dep: 0.04, tex: 'stucco', wall: '#6f8f8a', mu: '#6f8f8a', gl: '#3d8c8a', f0: 0.2, bl: 0, lit: 2, e: 0 });
  stack('parkSouth280', { x: 849.3, z: 1860.5, high: 85, T: [
    [0, 15.6, [817.3, 1867.6, 849.4, 1867.6, 849.4, 1876.9, 879.5, 1877, 879.7, 1852.8, 873.9, 1847, 854.3, 1846.8, 854.3, 1848.1, 817.4, 1848], [[0, 5, 'puG', 1], [5, 15.6, 'puW', 3]]],
    [15.6, 40.4, [817.3, 1867.5, 849.4, 1867.6, 849.4, 1876.8, 863.5, 1876.4, 863.5, 1853, 854.2, 1853, 854.3, 1848.2, 817.4, 1848], [[15.6, 40.4, 'puW', 8]]],
    [40.4, 75.9, [824.6, 1867.5, 849.4, 1867.6, 849.4, 1876.8, 863.5, 1876.4, 863.5, 1853, 854.2, 1853, 854.3, 1848.2, 824.9, 1848.1], [[40.4, 75.9, 'puW', 12]]],
    [75.9, 80.7, [842, 1853, 842, 1867.5, 862.8, 1869.4, 863.4, 1860, 856.9, 1860, 852.9, 1853], [[75.9, 80.7, 'puP']]], [80.7, 85.9, [850.1, 1867.9, 856.8, 1867.9, 856.9, 1856.9, 850.2, 1856.8], [[80.7, 85.9, 'puP']]]],
    pick: function (s, nx, nz, n) { return s === 'puW' ? n < 5 ? 'puP' : nz > 0.8 ? 'puS' : null : null; },
    bands: [[0, 4.7, 'puP', 0.3], [0, 15, 'puP', 0.15]],
    roof: function (k) { k.prism([826.2, 1854.4, 842, 1854.4, 842, 1866.6, 826.2, 1866.6], 75.9, 78.4, 'puA', { fl: 1 }); k.at(834.1, 1860.5, 0); k.quad([-7.9, 78.4, 6.1], [7.9, 78.4, 6.1], [7.9, 80.6, 0], [-7.9, 80.6, 0], 'puA'); k.quad([7.9, 78.4, -6.1], [-7.9, 78.4, -6.1], [-7.9, 80.6, 0], [7.9, 80.6, 0], 'puA'); k.poly([[-7.9, 78.4, -6.1], [-7.9, 78.4, 6.1], [-7.9, 80.6, 0]], 'puA', { n: [-1, 0, 0] }); k.at(); },
    more: function (k) {
      shops(k, [879.5, 1877], [879.7, 1852.8], ['PARK & BARK', null, 'THE SOFT BOILED EGG', null, null, 'BANK OF MOM'], 4.7, 'puP'); shops(k, [873.9, 1847], [854.3, 1846.8], ['BANK OF MOM', null, null, '*', null], 4.7, 'puP');
    } });
  // ------------------------------------------------------------------ the tower on Sixth Avenue at 25th (2001): forty cream floors with stepped corners over a glass-fronted shop, and an oval ring for a crown
  S('ovW', { kind: 1, bay: 3.2, fh: 2.99, w: 2.35, h: 1.8, sill: 0.7, n: 2, mw: 0.08, px: 1, py: 1, dep: 0.18, tex: 'brickbuff', wall: '#bfb394', mu: '#5a5a54', bl: 0.45, lit: 1.1, e: 0.5 }); S('ovP', { kind: 0, tex: 'stucco', wall: '#cfc7b1' }); S('ovR', { kind: 1, bay: 2.6, fh: 7.4, w: 1.5, h: 5.6, sill: 0.9, n: 1, px: 1, py: 1, dep: 0.5, tex: 'stucco', wall: '#cfc7b1', mu: '#cfc7b1', gl: '#4a5358', bl: 0, lit: 1.2, e: 0 }); S('ovG', { kind: 1, bay: 4, fh: 4.9, w: 3.6, h: 4.1, sill: 0.3, n: 2, py: 1, bl: 0, lit: 3, dep: 0.35, mu: '#3a3c3a', e: 0.4 }, 'ovW');
  var tw = [291, 1573.6, 295.5, 1573.6, 295.5, 1576.4, 305.5, 1576.4, 305.5, 1573.4, 310.4, 1569.7, 310.4, 1554.6, 309.3, 1554.6, 309.3, 1547.2, 310.3, 1547.2, 310.3, 1532, 305.9, 1528.4, 305.9, 1525.5, 295.9, 1525.5, 295.9, 1528.5, 291, 1532.2];
  stack('sixthOval', { x: 301.9, z: 1551.3, high: 120, T: [
    [0, 4.9, [288.6, 1580.4, 326.1, 1580.5, 326.1, 1553.7, 341.7, 1553.7, 341.7, 1521.2, 288.6, 1521.2], [[0, 4.9, 'ovG', 1]]],
    [4.9, 19.1, [288.6, 1580.4, 303.1, 1580.5, 303.1, 1576.4, 305.5, 1573.4, 310.4, 1569.7, 310.4, 1532, 305.9, 1528.4, 303.2, 1525.5, 303.2, 1521.2, 288.6, 1521.2, 288.6, 1543.7, 291, 1543.7, 291, 1558.4, 288.6, 1558.4], [[4.9, 19.1, 'ovW', 4]]],
    [19.1, 101.3, tw, [[19.1, 101.3, 'ovW', 27]]], [101.3, 113.3, [291, 1569.8, 297.2, 1569.8, 297.2, 1573.9, 304.4, 1573.9, 304.4, 1569.7, 310.4, 1569.7, 310.4, 1532, 304.3, 1532, 304.3, 1527.6, 297, 1527.6, 297, 1532.2, 291, 1532.2], [[101.3, 113.3, 'ovW', 4]]],
    [113.3, 119, [297.9, 1545.5, 297.9, 1556.3, 305.4, 1556.3, 305.4, 1545.5], [[113.3, 119, 'ovP']]]],
    bands: [[0, 4.6, 'ovP', 0.3], [1, 18.5, 'ovP', 0.2], [2, 100.7, 'ovP', 0.25], [3, 112.7, 'ovP', 0.25]],
    pick: function (s, nx, nz, n) { return s === 'ovW' && n < 2.9 ? 'ovP' : null; },
    roof: function (k) { var A = [], B = [], n = 20, i, a; for (i = 0; i < n; i++) { a = i * 2 * Math.PI / n; A.push(301.7 + Math.cos(a) * 8, 1550.9 + Math.sin(a) * 11.8); B.push(301.7 + Math.cos(a) * 7.3, 1550.9 + Math.sin(a) * 11.1); }
      k.prism(A, 113.3, 120.7, 'ovR', { fl: 1 }); k.prism(A, 120.7, 124.5, 'ovP'); k.cap(L.wound(A), 124.5, 'ovP', { holes: [L.wound(B)] }); B = L.wound(B); for (i = 0; i < n; i++) { var j = (i + 1) % n; k.wall(B[j * 2], B[j * 2 + 1], B[i * 2], B[i * 2 + 1], 113.3, 124.5, 'ovP', P0); } },
    more: function (k) { shops(k, [288.6, 1521.2], [288.6, 1580.4], ['LAMP HOSPITAL', null, null, 'FOURTH HELPING', null, null, 'THE FLEA CIRCUS', null, null, null, 'WAX & WICK', null], 4.7, 'ovP'); shops(k, [288.6, 1580.4], [326.1, 1580.5], [null, null, '*', null, null, null, 'BUTTON BAR', null], 4.7, 'ovP'); } });
})();
