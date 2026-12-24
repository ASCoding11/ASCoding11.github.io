/*
 * First Avenue's east side from 53rd Street to the bridge, list `mideast`: every house after openly licensed street photographs of June 2015 (Panoramax, CC BY-SA, looked at for
 * facts: material, colour, windows, what the ground floor is; nothing traced, no picture used, names our own; credits/mideast.md). Outlines are the City's (tools/landmarks/tiers.py).
 * A front is a row of strips, each with one window of its own kind per floor: that is what tells these plain houses apart. The last part is the south and north side of the bridge's
 * approach: the great arch over the avenue, the market hall's arches, the steel upper deck, the glass pavilion and its terrace.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, E = L.E, V = RP.Villages, PI = Math.PI, P0 = { plain: true }, PU = { plain: true, under: true }, D = {};
  D.first400 = [[0,6.7,[1664.7,-890.5,1693.5,-890.5,1693.5,-892.8,1691.9,-892.8,1691.9,-951.9,1664.7,-951.9]],[6.7,29,[1664.7,-890.5,1689.9,-890.5,1689.9,-908.1,1681.9,-908.1,1681.9,-915.1,1685.1,-915.1,1685.1,-927.7,1681.9,-927.7,1681.9,-934,1687.8,-934,1687.8,-945.4,1688.7,-945.4,1687.8,-951.9,1664.7,-951.9]],[29,40.7,[1664.7,-890.5,1689.9,-890.5,1689.9,-902.8,1686.6,-902.8,1686.6,-908.1,1681.9,-908.1,1681.9,-916.9,1684,-916.9,1684,-926.2,1681.9,-926.2,1681.9,-934,1685.1,-934,1685.1,-939.9,1687.8,-939.9,1687.8,-951.9,1664.7,-951.9]],[40.7,47.8,[1664.7,-890.5,1689.9,-890.5,1689.9,-902.8,1686.6,-902.8,1686.6,-908.1,1680.2,-908.1,1680.7,-934,1685.1,-934,1685.1,-939.9,1687.8,-939.9,1687.8,-951.9,1664.7,-951.9]],[47.8,52.5,[1664.7,-901.7,1665.8,-901.7,1665.8,-891.4,1682.7,-890.5,1682.7,-894.2,1689.9,-894.2,1689.9,-902.8,1686.6,-902.8,1686.6,-908.1,1678.5,-908.1,1678.5,-913.8,1680.7,-913.8,1680.7,-934,1685.1,-934,1685.1,-939.9,1687.8,-939.9,1687.8,-945.4,1688.7,-945.4,1688.7,-948.8,1682.7,-948.8,1682.7,-951.9,1664.7,-951,1664.7,-929.8,1665.8,-929.8,1665.8,-912.7,1664.7,-912.7]],[52.5,59.6,[1664.7,-947.5,1664.7,-945.4,1667.6,-945.4,1669.1,-897.2,1665.8,-897.2,1665.8,-895.3,1667.6,-895.3,1667.6,-894.2,1689.9,-894.2,1689.9,-902.8,1686.6,-902.8,1686.6,-908.1,1678.5,-908.1,1678.5,-913.8,1680.2,-913.8,1678.5,-926.2,1680.7,-926.2,1680.7,-934,1685.1,-934,1685.1,-939.9,1687.8,-939.9,1688.7,-948.8,1669.1,-948.8,1669.1,-947.5]],[59.6,65.7,[1672.2,-901.7,1674.6,-901.7,1674.6,-899,1680.7,-899,1681.9,-908.1,1672.2,-908.1]],[59.6,65.7,[1672.2,-934,1680.7,-934,1680.7,-941.6,1678.5,-941.6,1678.5,-944.2,1674.6,-944.2,1674.6,-941.6,1672.2,-941.6]],[59.6,65.7,[1672.2,-918.7,1677.2,-918.7,1677.2,-924.1,1672.2,-924.1]],[65.7,69.7,[1672.2,-901.7,1681.9,-901.7,1681.9,-908.1,1672.2,-908.1]],[65.7,69.7,[1672.2,-934,1680.7,-934,1680.7,-941.6,1672.2,-941.6]],[69.7,70.5,[1672.2,-934,1680.7,-934,1680.7,-941.6,1672.2,-941.6]]];
  D.first56 = [[0,46.8,[1665,-1000.4,1681.4,-1000.4,1681.4,-983,1702.6,-983,1702.6,-1002.2,1685.2,-1002.2,1682.8,-1004.8,1682.8,-1011.5,1665,-1011.5]],[46.8,53.3,[1677.3,-1003.2,1677.3,-1000.4,1681.4,-1000.4,1681.4,-994.3,1686.9,-994.3,1686.9,-1000.4,1682.8,-1000.4,1682.8,-1003.2]]];
  D.first57 = [[0,47.6,[1664.9,-1018.2,1676.5,-1018.2,1676.5,-1024.8,1681.7,-1024.8,1681.7,-1027,1686.5,-1027,1686.5,-1013.4,1696,-1013.4,1696,-1028.4,1698.8,-1028.4,1698.8,-1043.6,1664.9,-1043.6]],[47.6,51.3,[1666.4,-1032,1666.4,-1029.4,1667.8,-1029.4,1667.8,-1019.7,1674.1,-1019.7,1674.1,-1024.8,1675.3,-1027,1677.4,-1027,1677.4,-1029.4,1680.7,-1029.4,1680.7,-1027,1684.8,-1027,1684.8,-1032,1687.6,-1032,1687.6,-1023.9,1692.9,-1023.9,1692.9,-1040.5,1667.8,-1040.5,1667.8,-1032]]];
  D.first59 = [[0,47,[1665.6,-1123.3,1665.6,-1096,1677.7,-1096,1677.7,-1111.9,1684.3,-1111.9,1684.3,-1099,1693.8,-1099,1693.8,-1113.7,1697,-1113.7,1697,-1123.3]],[47,53.9,[1665.6,-1120.2,1665.6,-1106.9,1668.4,-1106.9,1668.4,-1099,1675.9,-1099,1675.9,-1113.7,1684.3,-1113.7,1685.4,-1101.8,1692.5,-1101.8,1692.5,-1108.7,1693.8,-1108.7,1693.8,-1111.9,1692.5,-1111.9,1692.5,-1115,1697,-1115,1697,-1120.2]],[53.9,63,[1668.4,-1120.2,1668.4,-1111.9,1675.9,-1111.9,1675.9,-1120.2]]];
  D.first54 = [[0,111.6,[1671,-857.3,1671,-826.7,1682.8,-826.7,1682.8,-832.8,1692.2,-832.8,1693.4,-829,1692.2,-817.7,1714.5,-817.7,1714.5,-823,1712.6,-823,1712.6,-831.1,1713.8,-831.1,1713.8,-832.8,1724,-832.8,1724,-826.7,1735.5,-826.7,1735.5,-857.3,1724,-857.3,1724,-848.5,1713.8,-848.5,1713.8,-852.1,1712.6,-852.1,1712.6,-857.3,1714.5,-857.3,1714.5,-866.4,1692.2,-866.4,1692.2,-857.3,1693.4,-857.3,1693.4,-848.5,1682.8,-848.5,1682.8,-857.3]],[111.6,119.3,[1695,-826.7,1711.3,-826.7,1711.3,-856.6,1695,-856.6]],[119.3,125.6,[1711.3,-834.6,1711.3,-839.6,1703.5,-839.6,1703.5,-830.2,1706.2,-830.2,1706.2,-832.8,1708.2,-832.8,1708.2,-834.6]]];

  // ------------------------------------------------------------------ brick and its windows. kinds: s one light, n a narrow one, t a slit, p two lights, w three, c a corner window
  var KIND = { s: [1, 1.55, 1], n: [0.8, 1.5, 1], t: [0.42, 1.2, 1], p: [1.95, 1.55, 2], w: [2.9, 1.55, 3], c: [3.05, 1.7, 3] };
  function brick(id, wall, mu, o) { o = o || {}; S(id, { kind: 0, tex: o.tex || 'brick', wall: wall, bay: 2, fh: 2, rough: 0.86 }); Object.keys(KIND).forEach(function (c) { var q = KIND[c]; S(id + c, { kind: 1, bay: 40, fh: 2.95, w: q[0], h: o.h || q[1], sill: 0.85, n: q[2], mw: 0.07, dep: 0.14, px: 1, py: 2, fr: 0.06, tex: o.tex || 'brick', wall: wall, mu: mu, bl: 0.45, e: 0, rough: 0.86 }); }); S(id + 'g', { bay: 3.1, w: 1.5, n: 2, e: 0.8 }, id + 's'); }
  brick('fiW', '#a8a7a0', '#25282a'); brick('fiX', '#b9b9b4', '#3a3d3e'); brick('fiB', '#5c493e', '#c4c0b4'); brick('fiR', '#5f4538', '#4b443e'); brick('fiY', '#94866d', '#8f8b80', { h: 1.7 }); brick('fiG', '#7f7f7c', '#46423b', { tex: 'stucco', h: 1.75 }); brick('fiD', '#46342f', '#35302c'); brick('fiV', '#b0aca0', '#5a5650');
  S('fiBlk', { kind: 0, tex: 'stucco', wall: '#1f2122', rough: 0.45, grit: 0.3 }); S('fiLime', { kind: 0, tex: 'stone', wall: '#b3a992', bay: 2.4, fh: 1.2, jw: 1.2, jh: 0.6, rough: 0.75 }); S('fiSmooth', { kind: 0, tex: 'stucco', wall: '#bcb39c', rough: 0.75 }); S('fiWht', { kind: 0, tex: 'stucco', wall: '#cfccc2', rough: 0.7 }); S('fiSlate', { kind: 0, tex: 'stone', wall: '#3f4243', bay: 0.8, fh: 0.25, jw: 0.7, jh: 0.24, rough: 0.8 });
  S('fiParty', { kind: 0, tex: 'stucco', wall: '#8a806f', rough: 0.95, grit: 0.9 }); S('fiTrav', { kind: 0, tex: 'stone', wall: '#c3bba8', bay: 3, fh: 3, rough: 0.6 }); S('fiPur', { kind: 0, tex: 'stucco', wall: '#46303c', rough: 0.7 }); S('fiWood', { kind: 0, tex: 'planks', wall: '#a5642f', rough: 0.7 }); S('fiYel', { kind: 0, tex: 'stucco', wall: '#c9a51f', rough: 0.6 }); S('fiGrn', { kind: 0, tex: 'stucco', wall: '#1f4a3a', rough: 0.7 }); S('fiRed', { kind: 0, tex: 'stucco', wall: '#a8202a', rough: 0.6 });
  S('fiGrille', { kind: 2, bay: 0.8, fh: 0.09, w: 0.76, h: 0.05, tex: 'stucco', wall: '#8a8c8b', rough: 0.6 }); S('fiIvy', { kind: 0, tex: 'stucco', wall: '#26301f', rough: 1, grit: 1 }); S('fiBrn', { kind: 0, tex: 'brick', wall: '#7a5a45', bay: 2, fh: 2, rough: 0.9 });
  // a front (side, the middle of the wall, its strips from left to right as seen from the street: [kind or '-', width]). A strip shows the middle of one very wide bay, so each window keeps its true size
  function strips(k, f, x, z, base, list, y0, y1, fl) {
    E.front(k, f, x, z); var u = -list.reduce(function (a, q) { return a + q[1]; }, 0) / 2; list.forEach(function (q) {
      var w = q[1], p = q[0] === '-' ? 1 : 0, s = p ? base : base + q[0], a = p ? u : 20 - w / 2, h = p ? y1 : fl * 2.95, b = p ? y0 : 0, i = k.v(u, y0, 0, 0, 0, 1, a, b, s, p);
      k.v(u + w, y0, 0, 0, 0, 1, a + w, b, s, p); k.v(u + w, y1, 0, 0, 0, 1, a + w, h, s, p); k.v(u, y1, 0, 0, 0, 1, a, h, s, p); k.t(i, i + 1, i + 2); k.t(i, i + 2, i + 3); u += w;
    }); k.at();
  }
  function str(s) { return s.split(' ').map(function (q) { return [q[0], +q.slice(1)]; }); }
  // a tier without the sides that strips stand in for: on = [['x' or 'z', where] ...]
  function tier(k, t, y0, y1, s, on, o) { var W = L.wound(t[2]); k.prism(W, y0, y1, s, { t: 0, b: 0, each: function (i, x0, z0, x1, z1) { return on.some(function (q) { return q[0] === 'x' ? Math.abs(x0 - q[1]) + Math.abs(x1 - q[1]) < 0.3 : Math.abs(z0 - q[1]) + Math.abs(z1 - q[1]) < 0.3 && Math.max(x0, x1) - Math.min(x0, x1) > (q[2] || 5); }) ? false : null; } }); k.cap(W, y1, 'gravel'); return W; }
  function sleeves(k, list, y0, fl, fh, kinds, dx) { var w = list.reduce(function (a, q) { return a + q[1]; }, 0), u = -w / 2; list.forEach(function (q) { var c = u + q[1] / 2, i; u += q[1]; if (kinds.indexOf(q[0]) < 0) return; for (i = 0; i < fl; i++) k.quad([c - 0.4 + (dx || 0), y0 + i * fh + 0.3, 0.03], [c + 0.4 + (dx || 0), y0 + i * fh + 0.3, 0.03], [c + 0.4 + (dx || 0), y0 + i * fh + 0.72, 0.03], [c - 0.4 + (dx || 0), y0 + i * fh + 0.72, 0.03], 'fiGrille'); }); }
  // window air conditioners, here and there
  function acs(k, list, y0, fl, fh, seed) { var r = RP.M.rng(seed), w = list.reduce(function (a, q) { return a + q[1]; }, 0), u = -w / 2; list.forEach(function (q) { var c = u + q[1] / 2, i; u += q[1]; if (q[0] === '-' || q[0] === 't') return; for (i = 0; i < fl; i++) if (r() < 0.3) k.box(c + (q[0] === 's' ? 0 : 0.45), 0.2, 0.62, 0.4, y0 + i * fh + 0.86, y0 + i * fh + 1.26, 'fiWht', { plain: true, under: true, top: 'fiWht' }); }); }
  function quoins(k, x, y0, y1, d, s) { for (var y = y0, i = 0; y < y1 - 0.2; y += 0.5, i++) { var w = i & 1 ? 0.55 : 0.8; V.slab(k, d > 0 ? x : x - w, d > 0 ? x + w : x, y, Math.min(y1, y + 0.44), 0.07, s); } }
  function fire(k, x, w, ys) { ys.forEach(function (y, i) { V.slab(k, x - w / 2, x + w / 2, y - 0.07, y, 1, 'vIron', { under: true }); V.fence(k, x - w / 2, 0.97, x + w / 2, 0.97, y, 0.9, { gap: 0.35 }); [-1, 1].forEach(function (d) { V.fence(k, x + d * w / 2, 0.05, x + d * w / 2, 0.97, y, 0.9, { gap: 0.35 }); }); if (ys[i + 1]) { var a = x - w * 0.32, b = x + w * 0.3; [0.35, 0.75].forEach(function (z) { k.tube([[a, y, z], [b, ys[i + 1], z]], 0.03, 3, 'vIron'); }); for (var t = 0.1; t < 0.95; t += 0.11) k.box(a + (b - a) * t, 0.55, 0.2, 0.42, y + (ys[i + 1] - y) * t - 0.02, y + (ys[i + 1] - y) * t, 'vIron', PU); } }); }
  function shops(id, rows, c, w) { var n = E.ROWS.length; E.shopRow(id, rows, c, w); V.GRAND = V.GRAND.concat(E.ROWS.slice(n)); }

  // ------------------------------------------------------------------ 53rd to 54th: white brick on a travertine foot behind a low brown terrace with flower boxes
  var F54 = str('-6 s3.2 s3.2 s3.2 s3 s3.2 s3.2 s3.2 -2.4'); shops('first54', [['w', 1670.95, -841.9, 30.3, -1, 0]], 'black', { g: 5.2, n: [6] });
  var GAR = [[1667.9, -870.3, 1.9, 16], [1676.6, -877.3, 15.4, 1.9]]; if (RP.Park && RP.Park.PLANT) [[1671.6, -873.4], [1678, -873.8], [1671.8, -866.4], [1678.4, -867.6]].forEach(function (p, i) { RP.Park.PLANT.push(['locust', p[0], p[1], 7 + i * 0.6, 0.8]); });
  L.add('first54', { x: 1700, z: -842, near: 130, local: true, cut: [[1704.6, -839.8, 2]],
    shell: function (k) { var T = D.first54; tier(k, T[0], 0, 5.9, 'fiTrav', []); tier(k, T[0], 5.9, 111.6, 'fiVg', [['x', 1671]]); strips(k, 'w', 1671, -842, 'fiV', F54, 5.9, 111.6, 36); tier(k, T[1], 111.6, 119.3, 'fiV', []); tier(k, T[2], 119.3, 125.6, 'fiV', []); k.parapet(L.wound(T[0][2]), 111.6, 1, 'fiV'); E.solid(k, T, 30); },
    detail: function (k) { E.shopDraw(k, 'first54', 'fiTrav'); E.front(k, 'w', 1671, -842); V.slab(k, -15.3, 15.3, 5.75, 6, 0.7, 'fiBlk', { under: true }); acs(k, F54, 5.9, 4, 2.94, 54);
      // the terrace's wall, rail and flower boxes, open at the two ends
      k.box(0.6, 4.1, 24, 0.35, 0, 0.95, 'fiBrn', { plain: true, top: 'fiSmooth' }); k.solid2(0.6, 4.1, 12, 0.18, 0, 1.2); V.fence(k, -11.4, 4.1, 12.6, 4.1, 0.95, 0.75, { gap: 0.2 }); for (var i = 0; i < 9; i++) { var x = -10 + i * 2.65; k.box(x, 4.4, 1.5, 0.26, 0.95, 1.2, 'fiRed', { plain: true, under: true, top: 'soil' }); k.box(x, 4.4, 1.4, 0.3, 1.2, 1.42, 'hedge', P0); }
      // the garden at the corner of 55th Street: a low wall, a thick hedge, trees over it
      k.at(); GAR.forEach(function (g) { k.box(g[0], g[1], g[2], g[3], 0, 0.6, 'fiBrn', { plain: true, top: 'soil' }); k.solid(g[0], g[1], g[2] / 2, g[3] / 2, 0, 1.6); k.box(g[0], g[1], g[2] - 0.3, g[3] - 0.3, 0.6, 1.75, 'hedge', P0); }); } });

  // ------------------------------------------------------------------ 54th to 55th: the white glazed house of the fifties, windows of every width in black frames, three lights round its corners, over a black shop floor
  var A1 = str('c3.4 s2.4 s2.4 p3.4 t1 t1 w4.4 t1.4 s2.2 s2.2 p3.6 t1.4 p3.4 t1 t1 w4.4 t1.4 s2.2 s2.2 p3.6 t1.4 p3.4 p3 s2.4 c3.2'), A2 = str('c3.2 s2.1 s2.1 s2.1 s2.1 s2.1 s2.1 s2.1 s2.1 s2.1 c3.1'), A3 = str('c3.1 s2.1 s2.1 s2.1 s2.1 s2.1 s2.1 s2.1 s2.1 c3.2'); shops('first400', [['w', 1664.65, -921.2, 61.4, -1, 0]], 'black', { g: 4.6 });
  L.add('first400', { x: 1678, z: -921, near: 130, local: true, cut: [[1678.2, -921.9, 2]],
    shell: function (k) {
      D.first400.forEach(function (t, i) { if (!i) { tier(k, t, 0, 6.4, 'fiBlk', []); return; } var y0 = i === 1 ? 6.4 : t[0]; tier(k, t, y0, t[1], t[0] > 59 ? 'fiW' : 'fiWg', t[0] < 47 ? [['x', 1664.7], ['z', -890.5, 20], ['z', -951.9, 20]] : []); if (t[0] > 47 && t[0] < 59) k.parapet(L.wound(t[2]), t[1], 0.9, 'fiW'); });
      strips(k, 'w', 1664.7, -921.2, 'fiW', A1, 6.4, 47.8, 14); strips(k, 's', 1677.3, -890.5, 'fiW', A2, 6.4, 47.8, 14); strips(k, 'n', 1676.25, -951.9, 'fiW', A3, 6.4, 47.8, 14); E.solid(k, D.first400, 30);
    },
    detail: function (k) {
      E.shopDraw(k, 'first400', 'fiBlk'); [['w', 1664.7, -921.2, A1, 30.7], ['s', 1677.3, -890.5, A2, 12.6], ['n', 1676.25, -951.9, A3, 11.55]].forEach(function (q, i) { E.front(k, q[0], q[1], q[2]); V.slab(k, -q[4], q[4], 6.1, 6.5, 0.12, 'fiBlk', { under: true }); acs(k, q[3], 6.4, 9, 2.957, 400 + i); });
      E.front(k, 's', 1677.3, -890.5); [-9.8, -5.6, -1.4, 9.4].forEach(function (x) { E.pane(k, x - 1.7, x + 1.7, 0.5, 3.6, 0.06, 'winBig'); }); E.doors(k, 4.6, 2.2, 2.7, 'glassDoor', 0.12); E.canopy(k, 4.6, 3, 5, 3.1, 'fiBlk', { posts: 'chrome', t: 0.3 }); E.front(k, 'n', 1676.25, -951.9); [9, 4.8, 0.6, -3.6, -7.8].forEach(function (x) { E.pane(k, x - 1.7, x + 1.7, 0.5, 3.6, 0.06, 'winBig'); });
      // black panels with a few ribs between some of the windows, on the avenue
      E.front(k, 'w', 1664.7, -921.2); [24.9].forEach(function (x) { for (var j = 0; j < 14; j++) { V.slab(k, x - 0.9, x + 0.9, 6.4 + j * 2.957 + 2.45, 6.4 + j * 2.957 + 3.75 - (j > 12 ? 0.9 : 0), 0.04, 'fiBlk'); } });
    } });

  // ------------------------------------------------------------------ 55th to 56th: the grey corner house with quoins, two dark brick houses, and the white block that stands behind them and beside them
  var G1 = str('s2.6 s2.6 s2.6 -1.6 s2.6 -2.2 s2.6 -0.5'); shops('firstGrey', [['w', 1664.95, -991.75, 17.3, -1, 0], ['s', 1667.55, -983.05, 5.2, -1, 0], ['s', 1673, -983, 5.6, -1, 0], ['s', 1678.6, -983, 5.5, -1, 0]], 'black', { g: 3.7 });
  L.add('firstGrey', { x: 1672, z: -990, near: 120, local: true, cut: [[1667.5, -983.1, 1.5], [1673, -989.3, 1.5], [1678.6, -988.9, 1.5]],
    shell: function (k) {
      var A = L.wound([1665, -1000.4, 1670.2, -1000.4, 1670.2, -983.1, 1665, -983.1]); k.prism(A, 0, 4.1, 'fiWht'); tier(k, [0, 0, A], 4.1, 13.3, 'fiG', [['x', 1665], ['z', -983.1, 3]]); strips(k, 'w', 1665, -991.75, 'fiG', G1, 4.1, 13.3, 3); strips(k, 's', 1667.6, -983.1, 'fiG', str('n1.7 n1.8 n1.7'), 4.1, 13.3, 3); k.cornice(A, 13, [[0, 0], [0.15, 0.1], [0.5, 0.5], [0.55, 0.8], [0, 0.85]], 'fiBlk');
      [[1670.2, 1675.8, 14.2], [1675.8, 1681.4, 13.6]].forEach(function (b, i) { var B = L.wound([b[0], -994.7, b[1], -994.7, b[1], -983.05, b[0], -983.05]); k.prism(B, 0, 4, 'fiD'); tier(k, [0, 0, B], 4, b[2], i ? 'fiD' : 'fiB', [['z', -983.05, 3]]); strips(k, 's', (b[0] + b[1]) / 2, -983.05, i ? 'fiD' : 'fiB', str('s1.87 s1.86 s1.87'), 4, b[2], 3); k.solid((b[0] + b[1]) / 2, -988.9, 2.8, 5.8, 0, b[2]); });
      k.solid(1667.6, -991.75, 2.6, 8.65, 0, 13.3);
    },
    detail: function (k) {
      E.shopDraw(k, 'firstGrey', 'fiWht'); E.front(k, 'w', 1665, -991.75); quoins(k, -8.65, 4.1, 13, 1, 'fiSmooth'); quoins(k, 8.65, 4.1, 13, -1, 'fiSmooth'); var u = -8.65; G1.forEach(function (q) { var c = u + q[1] / 2; u += q[1]; if (q[0] === '-') return; for (var i = 0; i < 3; i++) frame(k, c, 4.1 + i * 3.067 + 0.85, 1.0, 1.75); });
      E.front(k, 's', 1667.6, -983.1); quoins(k, -2.6, 4.1, 13, 1, 'fiSmooth'); [-1.75, 0, 1.75].forEach(function (c) { for (var i = 0; i < 3; i++) frame(k, c, 4.1 + i * 3.067 + 0.85, 0.8, 1.75); });
      [[1673, 14.2], [1678.6, 13.6]].forEach(function (b) { E.front(k, 's', b[0], -983.05); V.slab(k, -2.8, 2.8, b[1] - 0.4, b[1] + 0.15, 0.3, 'fiD', { under: true }); [-1.87, 0, 1.87].forEach(function (c) { for (var i = 0; i < 3; i++) { var fh = (b[1] - 4) / 3, y = 4 + i * fh + 0.85; V.slab(k, c - 0.62, c + 0.62, y - 0.14, y, 0.1, 'fiBrn', { under: true }); V.slab(k, c - 0.62, c + 0.62, y + 1.55, y + 1.75, 0.06, 'fiBrn'); } }); });
    } });
  function frame(k, c, y, w, h) { V.slab(k, c - w / 2 - 0.2, c - w / 2, y, y + h, 0.08, 'fiSmooth'); V.slab(k, c + w / 2, c + w / 2 + 0.2, y, y + h, 0.08, 'fiSmooth'); V.slab(k, c - w / 2 - 0.2, c + w / 2 + 0.2, y + h, y + h + 0.24, 0.1, 'fiSmooth', { under: true }); V.slab(k, c - w / 2 - 0.3, c + w / 2 + 0.3, y - 0.18, y, 0.14, 'fiSmooth', { under: true }); }
  var W1 = str('w4.2 p2.7 w4.2'), W2 = str('w3.9 p2.7 w4 w4 p2.7 w3.9');
  L.add('first56', { x: 1684, z: -997, near: 120, local: true, cut: [[1682.9, -999.3, 1.5]],
    shell: function (k) { var T = D.first56; tier(k, T[0], 0, 4.4, 'fiX', []); tier(k, T[0], 4.4, 46.8, 'fiXg', [['x', 1665], ['z', -983]]); strips(k, 'w', 1665, -1005.95, 'fiX', W1, 4.4, 46.8, 14); strips(k, 's', 1692, -983, 'fiX', W2, 4.4, 46.8, 14); k.parapet(L.wound(T[0][2]), 46.8, 1, 'fiX'); tier(k, T[1], 46.8, 53.3, 'fiX', []); E.solid(k, T, 30); k.solid(1673, -1005.9, 8, 5.5, 0, 30); k.solid(1692, -992.6, 10.6, 9.6, 0, 30);
      // the one floor that fills the gap to the next house, a dark green screen of leaves on its roof
      k.box(1673, -1014.85, 16, 6.7, 0, 4.5, 'fiX', { plain: true, top: 'gravel' }); k.box(1665.6, -1014.85, 0.3, 6.6, 4.5, 7.6, 'fiIvy', { plain: true, top: 'fiIvy' }); k.solid(1673, -1014.85, 8, 3.35, 0, 4.5); },
    detail: function (k) { E.front(k, 'w', 1665, -1005.95); sleeves(k, W1, 4.4, 14, 3.03, 'pw'); drug(k, -12.2, 5.55); E.front(k, 's', 1692, -983); sleeves(k, W2, 4.4, 14, 3.03, 'pw'); V.slab(k, -10.6, 10.6, 4.2, 4.45, 0.12, 'fiSmooth'); E.doors(k, 0, 2.2, 2.7, 'glassDoor', 0.15); E.canopy(k, 0, 3.4, 4.5, 3, 'fiBlk', { posts: 'chrome', t: 0.3 }); } });
  // the drug store: a black sign band the whole width, white brick, panes, a dark service door at the far end. ours is not a real one
  function drug(k, a, b) { V.slab(k, a, b, 3.05, 4.25, 0.3, 'fiBlk', { under: true }); k.letters('PILLBOX', 1.2, 3.38, 0.31, 0.62, 'fiWht'); k.letters('PILLBOX', -8.9, 3.45, 0.31, 0.46, 'fiWht'); [[-4.6, 1.5], [-2.9, 1.6], [2.7, 2.2], [4.7, 1.3]].forEach(function (q) { k.quad([q[0] - q[1] / 2, 0.45, 0.05], [q[0] + q[1] / 2, 0.45, 0.05], [q[0] + q[1] / 2, 3.05, 0.05], [q[0] - q[1] / 2, 3.05, 0.05], 'winBig'); }); E.doors(k, 0.2, 2.2, 2.75, 'glassDoor', 0.1); k.quad([-9.4, 0.05, 0.05], [-8, 0.05, 0.05], [-8, 2.5, 0.05], [-9.4, 2.5, 0.05], 'fiBlk'); }

  // ------------------------------------------------------------------ 56th to 57th: brown brick of the twenties on a limestone floor, limestone quoins to the belt, a row of small shops under awnings
  var B1 = str('s2.5 n2.1 p3.2 s2.3 s2.6 s2.6 s2.3 p3.2 n2.1 s2.5'), B2 = str('s2.5 n2.1 p3.2 s2.3 s2.5 n2.1 p3.2 p3.6 s2.3 p3.2 n2.1 s2.5 s2.3'); shops('first57', [['w', 1664.85, -1030.9, 25.4, -1, 0]], 'black', { g: 4 });
  L.add('first57', { x: 1681, z: -1029, near: 130, local: true, cut: [[1680.9, -1027.8, 1.5]],
    shell: function (k) { var T = D.first57; tier(k, T[0], 0, 4.3, 'fiLime', []); var W = L.wound(T[0][2]); k.prism(W, 4.3, 47.6, 'fiBg', { t: 0, b: 0, each: function (i, x0, z0, x1, z1) { if (Math.abs(x0 - 1664.9) + Math.abs(x1 - 1664.9) < 0.3 || Math.abs(z0 + 1043.6) + Math.abs(z1 + 1043.6) < 0.3) return false; return Math.abs(z0 + 1018.2) + Math.abs(z1 + 1018.2) < 0.3 ? { s: 'fiParty' } : null; } }); k.cap(W, 47.6, 'gravel'); k.parapet(W, 47.6, 1, 'fiB'); strips(k, 'w', 1664.9, -1030.9, 'fiB', B1, 4.3, 47.6, 14); strips(k, 'n', 1681.85, -1043.6, 'fiB', B2, 4.3, 47.6, 14); tier(k, T[1], 47.6, 51.3, 'fiB', []); E.solid(k, T, 30); k.solid(1670.7, -1030.9, 5.8, 12.7, 0, 30); },
    detail: function (k) { E.shopDraw(k, 'first57', 'fiLime'); [['w', 1664.9, -1030.9, 12.7, B1], ['n', 1681.85, -1043.6, 16.95, B2]].forEach(function (q, i) { E.front(k, q[0], q[1], q[2]); var w = q[3]; V.slab(k, -w, w, 4.1, 4.35, 0.14, 'fiSmooth', { under: true }); V.slab(k, -w, w, 9.95, 10.35, 0.22, 'fiSmooth', { under: true }); quoins(k, -w, 4.35, 9.95, 1, 'fiSmooth'); quoins(k, w, 4.35, 9.95, -1, 'fiSmooth'); acs(k, q[4], 4.3, 8, 3.093, 570 + i); V.slab(k, -w, w, 47.3, 47.9, 0.3, 'fiSmooth', { under: true }); });
      E.front(k, 'n', 1681.85, -1043.6); E.doors(k, 2, 1.8, 2.7, 'door', 0.2); E.canopy(k, 2, 2.4, 4.6, 2.9, 'clothG', { posts: 'brass', t: 0.3 }); [-13, -9, -4.5, 7, 11, 15].forEach(function (x) { k.quad([x - 0.7, 1.2, 0.06], [x + 0.7, 1.2, 0.06], [x + 0.7, 3.2, 0.06], [x - 0.7, 3.2, 0.06], 'winBig'); }); } });

  // ------------------------------------------------------------------ 57th to 58th: five houses painted the same yellow tan, white lintels, a fire escape on every seam, and each with a shop front of another kind
  shops('firstTan', [['w', 1664.65, -1089.75, 6.2, -1, 0], ['w', 1664.65, -1077.3, 6.2, -1, 0]], 'black', { g: 3.6, n: [2, 2] });
  L.add('firstTan', { x: 1672, z: -1077, near: 120, local: true, cut: [[1673.7, -1063.8, 1.5], [1677.9, -1071.7, 1.5], [1675, -1076.2, 1.5], [1680.2, -1086.5, 1.5], [1672.5, -1092.8, 1.5]],
    shell: function (k) {
      var A = L.wound([1664.7, -1092.9, 1680.2, -1092.9, 1680.2, -1074.1, 1678.3, -1074.1, 1678.3, -1061.85, 1664.7, -1061.85]); k.prism(A, 0, 4, 'fiSlate'); var W = tier(k, [0, 0, A], 4, 13.45, 'fiYg', [['x', 1664.7], ['z', -1061.85]]); var F = []; for (var i = 0; i < 15; i++) F.push(['s', 2.07]); strips(k, 'w', 1664.7, -1077.38, 'fiY', F, 4, 13.45, 3); strips(k, 's', 1671.5, -1061.85, 'fiY', str('-2.5 s2.3 t1.5 s2.1 -1 s2.2 -2'), 4, 13.45, 3); k.parapet(W, 13.45, 0.7, 'fiWht'); k.solid(1672.4, -1077.4, 7.7, 15.5, 0, 13.4);
    },
    detail: [function (k) {
      E.front(k, 'w', 1664.7, -1077.38); for (var i = 0; i < 15; i++) for (var j = 0; j < 3; j++) { var x = -15.525 + (i + 0.5) * 2.07, y = 4 + j * 3.15 + 0.85; V.slab(k, x - 0.68, x + 0.68, y + 1.7, y + 1.98, 0.08, 'fiWht', { under: true }); V.slab(k, x - 0.62, x + 0.62, y - 0.14, y, 0.12, 'fiWht', { under: true }); }
      V.slab(k, -15.5, 15.5, 12.9, 13.1, 0.12, 'fiWht', { under: true }); [-9.3, 0].forEach(function (x) { fire(k, x + 1.05, 3.6, [4.6, 7.75, 10.9]); });
      E.front(k, 's', 1671.5, -1061.85); V.slab(k, -6.8, 6.8, 3.9, 4.1, 0.12, 'fiWht', { under: true }); fire(k, -0.6, 4.4, [4.6, 7.75, 10.9]); [[-3.15, 1.35], [0.65, 1.35], [3.7, 1.35]].forEach(function (q) { for (var j = 0; j < 3; j++) { var y = 4 + j * 3.15 + 0.85; V.slab(k, q[0] - 0.68, q[0] + 0.68, y + 1.7, y + 1.98, 0.08, 'fiWht', { under: true }); } });
    }, function (k) {
      E.front(k, 'w', 1664.7, -1077.38);
      // the corner: black, all folding glass doors, red letters
      V.slab(k, 3.15, 15.5, 2.75, 3.9, 0.16, 'fiBlk', { under: true }); V.slab(k, 3.15, 15.5, 3.88, 4.12, 0.3, 'fiWht', { under: true }); V.slab(k, 3.15, 5.4, 0, 2.75, 0.12, 'fiBlk'); V.slab(k, 14.9, 15.5, 0, 2.75, 0.12, 'fiBlk'); k.quad([5.4, 0.1, 0.05], [14.9, 0.1, 0.05], [14.9, 2.75, 0.05], [5.4, 2.75, 0.05], 'winBig'); for (var x = 5.4; x < 15; x += 0.95) V.slab(k, x - 0.05, x + 0.05, 0, 2.75, 0.13, 'fiBlk'); V.slab(k, 5.4, 14.9, 0, 0.5, 0.1, 'fiBlk'); E.doors(k, 4.3, 1.1, 2.5, 'glassDoor', 0.14); k.letters('CINDERS', 8.6, 3.05, 0.18, 0.55, 'fiRed');
      // the wooden one: planks, green trims, a bare awning frame
      V.slab(k, -9.25, -3.15, 0, 3.7, 0.12, 'fiWood'); [[-8.2, 1.1], [-5.9, 0], [-4.4, 1.7]].forEach(function (q) { if (!q[1]) { E.doors(k, q[0], 1, 2.4, 'glassDoor', 0.18); return; } k.quad([q[0] - q[1] / 2, 1, 0.15], [q[0] + q[1] / 2, 1, 0.15], [q[0] + q[1] / 2, 2.5, 0.15], [q[0] - q[1] / 2, 2.5, 0.15], 'winBig'); [[-1, 0], [1, 0]].forEach(function (d) { V.slab(k, q[0] + d[0] * q[1] / 2 - 0.05, q[0] + d[0] * q[1] / 2 + 0.05, 0.95, 2.55, 0.2, 'fiGrn'); }); V.slab(k, q[0] - q[1] / 2, q[0] + q[1] / 2, 0.9, 1, 0.22, 'fiGrn', { under: true }); V.slab(k, q[0] - q[1] / 2, q[0] + q[1] / 2, 2.5, 2.6, 0.2, 'fiGrn', { under: true }); });
      for (x = -9; x <= -3.3; x += 0.7) k.tube([[x, 3.5, 0.12], [x, 3.2, 0.7], [x, 2.75, 1]], 0.02, 3, 'chrome'); [[3.5, 0.13], [3.2, 0.7], [2.75, 1]].forEach(function (q) { k.tube([[-9, q[0], q[1]], [-3.4, q[0], q[1]]], 0.02, 3, 'chrome'); });
      // the purple bistro (a real shop) with benches, and the yellow and black bar under a green canopy
      V.slab(k, -3.1, 3.1, 3.6, 3.95, 0.2, 'fiPur', { under: true }); [-1.6, 0.4].forEach(function (x) { k.box(x, 0.62, 1.7, 0.42, 0.38, 0.45, 'fiBlk', PU); k.box(x, 0.44, 1.7, 0.06, 0.45, 0.9, 'fiBlk', PU); [-0.75, 0.75].forEach(function (d) { k.box(x + d, 0.62, 0.07, 0.4, 0, 0.38, 'fiBlk', P0); }); }); V.slab(k, -15.5, -9.3, 3.6, 3.95, 0.2, 'fiYel', { under: true }); E.awning(k, -12.4, 6, 3.05, 1.5, 'fiGrn', { h: 0.75 });
      E.shopDraw(k, 'firstTan', 'fiYel'); E.front(k, 'w', 1664.7, -1077.3); [-2.75, 0, 2.75].forEach(function (x) { V.slab(k, x - 0.37, x + 0.37, 0, 3.05, 0.4, 'fiPur'); });
    }] });

  // ------------------------------------------------------------------ 58th to 59th: red-brown brick over an arcade of wide round arches edged in white stone
  var R1 = str('p3.6 t1.7 s2.4 t1.7 s2.4 p3 s2.4 p3.4 s2.2 p4.5'), R2 = str('p3.6 t1.7 s2.4 p3 s2.4 t1.7 p3.4 s2.4 t1.7 p3 s2.4 p3.7'); shops('first59', [['w', 1665.5, -1109.65, 27.3, -1, 0]], 'black', { g: 4.3, n: [5] });
  S('fiOld', { kind: 0, tex: 'brick', wall: '#75594a', bay: 2, fh: 2, rough: 0.9 });
  L.add('first59', { x: 1681, z: -1110, near: 130, local: true, cut: [[1681, -1111, 1.5]],
    shell: function (k) {
      var T = D.first59; tier(k, T[0], 0, 4.8, 'fiOld', []); tier(k, T[0], 4.8, 47, 'fiRg', [['x', 1665.6], ['z', -1123.3]]); strips(k, 'w', 1665.6, -1109.65, 'fiR', R1, 4.8, 47, 14); strips(k, 'n', 1681.3, -1123.3, 'fiR', R2, 4.8, 47, 14); k.parapet(L.wound(T[0][2]), 47, 1, 'fiR'); tier(k, T[1], 47, 53.9, 'fiRg', []); tier(k, T[2], 53.9, 63, 'fiR', []); E.solid(k, T, 30); k.solid(1671.6, -1109.65, 6, 13.65, 0, 30);
      E.front(k, 'w', 1665.6, -1109.65); arches(k, 27.3, 5, true); E.front(k, 'n', 1681.3, -1123.3); arches(k, 31.4, 6);
    },
    detail: function (k) {
      E.shopDraw(k, 'first59', 'fiOld'); [['w', 1665.6, -1109.65, 27.3, R1, 5], ['n', 1681.3, -1123.3, 31.4, R2, 6]].forEach(function (q, n) {
        E.front(k, q[0], q[1], q[2]); var w = q[3] / 2, i, bw = q[3] / q[5]; V.slab(k, -w, w, 4.75, 5, 0.78, 'fiWht', { under: true }); V.slab(k, -w, w, 19.6, 19.85, 0.14, 'fiWht', { under: true }); for (var x = -w + 0.2; x < w; x += 0.55) V.slab(k, x - 0.1, x + 0.1, 19.38, 19.6, 0.1, 'fiWht', { under: true, top: false }); sleeves(k, q[4], 4.8, 9, 3.014, 'ps', 0); acs(k, q[4], 4.8, 0, 3, 59);
        for (i = 0; i < q[5]; i++) { var c = -w + (i + 0.5) * bw; V.ring(k, c, 2.3, bw - 1.15, 0.24, 0.8, 'fiWht', { n: 11, inner: false, z0: 0.64, rise: 1.7 }); [-1, 1].forEach(function (d) { V.slab(k, c + d * (bw / 2 - 0.575 + 0.12) - 0.12, c + d * (bw / 2 - 0.575 + 0.12) + 0.12, 0, 2.3, 0.8, 'fiWht', { z0: 0.64 }); k.box(c + d * (bw / 2 - 0.3), 1.1, 0.6, 0.6, 0, 0.5, 'fiWood', { plain: true, top: 'soil' }); k.box(c + d * (bw / 2 - 0.3), 1.1, 0.5, 0.5, 0.5, 1.05, 'hedge', { plain: true, top: 'hedge' }); }); if (n) k.quad([c - 2, 0.3, 0.05], [c + 2, 0.3, 0.05], [c + 2, 4.1, 0.05], [c - 2, 4.1, 0.05], 'winBig'); V.lantern(k, -w + i * bw + 0.01, 3.6, 0.95, 0.5, 'vIron'); }
      });
    } });
  function arches(k, l, n) { var A = [], b = l / n; for (var i = 0; i < n; i++) A.push(k.arch((i + 0.5) * b, 0, b - 1.15, 2.3, 11, 1.7)); k.face(-l / 2, 0, l / 2, 0, 0, [0, 0, l, 0, l, 4.8, 0, 4.8], A, 'fiOld', { off: 0.7, deep: 0.55, noFoot: true }); k.quad([-l / 2, 4.8, 0], [-l / 2, 4.8, 0.7], [l / 2, 4.8, 0.7], [l / 2, 4.8, 0], 'fiWht', { n: [0, 1, 0] }); }

  // ------------------------------------------------------------------ the bridge's approach at 59th Street (1909): bridges.js has the roadway; this is the granite round it. off and s as in bridges.js
  S('qmStone', { kind: 0, tex: 'stone', wall: '#7f7c74', bay: 3, fh: 1, jw: 1.5, jh: 0.55, rough: 0.92, grit: 0.9 }); S('qmCut', { kind: 0, tex: 'stone', wall: '#8b887e', rough: 0.85 }); S('qmRing', { kind: 0, tex: 'stone', wall: '#716e67', rough: 0.95, grit: 0.9 }); S('qmTile', { kind: 2, bay: 0.42, fh: 0.42, w: 0.24, h: 0.24, tex: 'stucco', wall: '#a9b4ba', sp: '#3a4348', rough: 0.5 });
  S('qmPost', { kind: 0, tex: 'stucco', wall: '#aca28c', rough: 0.6, grit: 0.4 }); S('qmBeam', { kind: 0, tex: 'stucco', wall: '#45423d', rough: 0.7, grit: 0.4 }); S('qmSash', { kind: 0, tex: 'stucco', wall: '#24342e', rough: 0.55 }); S('qmMaroon', { kind: 0, tex: 'stucco', wall: '#5d2026', rough: 0.45, grit: 0.2 }); S('qmGlobe', { kind: 4, tex: 'stucco', wall: '#fff0cf', sp: '#d9d6ca', glow: 2.2, grit: 0 });
  S('qmVault', { kind: 0, tex: 'brickbuff', wall: '#8c8374', rough: 0.8, grit: 0.7 }); S('qmFence', { kind: 0, tex: 'stucco', wall: '#2c5a41', rough: 0.8, grit: 0.5 }); S('qmPale', { kind: 0, tex: 'concrete', wall: '#9d9a92', rough: 0.9 }); S('qmDark', { kind: 0, tex: 'concrete', wall: '#5b5e61', rough: 0.85 });
  var OFF = 15.2, FROM = 100, TO = 262, AV = [125.5, 159.3], H0 = 172, BAY = 8.2, NB = 10, UP1 = 257, TOPH = 1.35, SPR = 3.55, RISE = 3, AW = 6.2;
  // The upper level, as the laser scan of 2017 has it: from Second Avenue's side two roads of their own with open steel between them, the south one down to
  // East 58th Street, the north one over East 61st and down before 62nd. From JOIN on they close in on each other until they lie side by side between the steel
  // webs at UP1 (from there on: queensboro() in eastriver.js). [x, z, height over the street] of each one's middle
  var JOIN = 205, UW = 4.3, UPPER = {
    south: [[1757, -1174.5, 25.6], [1744, -1174.2, 24.6], [1730, -1173.3, 23.5], [1717, -1171.6, 22.5], [1705, -1169.6, 21.5], [1675, -1168.6, 19.3], [1650, -1168, 17.4], [1635, -1167.7, 16.2], [1620, -1167.4, 15], [1600, -1167, 13.3], [1580, -1167, 11.7], [1560, -1167, 10.2], [1545, -1167, 9], [1533, -1166.3, 7.9], [1521, -1163.6, 7.1], [1511, -1158.6, 6.6], [1503.6, -1150.6, 6.3], [1499, -1140.5, 6.05], [1497.2, -1130, 5.6], [1496.7, -1118, 4.6], [1496.6, -1104, 3.4], [1496.6, -1088, 2.2], [1496.6, -1072, 1.05], [1496.6, -1060, 0.17], [1496.6, -1055.4, 0.17]],
    north: [[1757, -1182.9, 25.6], [1744, -1183.4, 24.6], [1730, -1184.7, 23.5], [1717, -1186.6, 22.5], [1705, -1188.6, 21.5], [1675, -1191.6, 19.3], [1650, -1193.6, 17.4], [1635, -1194.6, 16.2], [1620, -1195.5, 15], [1600, -1196.3, 13.3], [1580, -1197.2, 11.7], [1566, -1199.3, 10.7], [1553, -1203.2, 9.9], [1541.5, -1208.8, 9], [1531.5, -1216.2, 8.1], [1523.6, -1226, 7.3], [1518.4, -1237.5, 6.8], [1516, -1250, 6.6], [1515.5, -1264, 6.4], [1515.5, -1279, 5.9], [1515.6, -1293, 5.3], [1515.7, -1308, 4.1], [1515.7, -1324, 2.75], [1515.7, -1340, 1.4], [1515.7, -1358, 0.17], [1515.7, -1365.6, 0.17]] };
  function upper(W) {
    // a path with the same questions as a bridge's (Way in bridges.js): at(s), p(q, off, h), run(s0, s1, step)
    function path(P) {
      var A = [], i, j, s = 0; function cr(a, b, c, d, t) { return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t); }
      for (i = 0; i + 1 < P.length; i++) { var a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)]; for (j = 0; j < 8; j++) A.push([0, 1, 2].map(function (k) { return cr(a[k], b[k], c[k], d[k], j / 8); })); } A.push(P[P.length - 1].slice());
      A.forEach(function (q, i) { if (i) s += Math.hypot(q[0] - A[i - 1][0], q[1] - A[i - 1][1]); q.s = s; });
      var U = { len: s, at: function (s) { s = Math.max(0, Math.min(U.len, s)); for (var i = 1; i < A.length - 1 && A[i].s < s; i++); var a = A[i - 1], b = A[i], t = (s - a.s) / (b.s - a.s), l = Math.hypot(b[0] - a[0], b[1] - a[1]), x = (b[0] - a[0]) / l, z = (b[1] - a[1]) / l; return { s: s, x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, y: a[2] + (b[2] - a[2]) * t, tx: x, tz: z, yaw: Math.atan2(x, z) }; },
        p: function (q, o, h) { return [q.x - q.tz * o, q.y + (h || 0), q.z + q.tx * o]; },
        run: function (s0, s1, step) { var n = Math.max(1, Math.ceil((s1 - s0) / step)), R = [], i; for (i = 0; i <= n; i++) { var q = U.at(s0 + (s1 - s0) * i / n), a = U.at(q.s - 2), b = U.at(q.s + 2), l = Math.hypot(b.x - a.x, b.z - a.z); q.tx = (b.x - a.x) / l; q.tz = (b.z - a.z) / l; q.yaw = Math.atan2(q.tx, q.tz); R.push(q); } return R; } }; return U;
    }
    var wide = [path(UPPER.south), path(UPPER.north)];
    // no tree of the City's grows through them
    if (RP.Flora && RP.Flora.NOT) wide.forEach(function (U) { U.run(0, U.len, 1).forEach(function (q) { if (q.y < 12) for (var o = -6; o <= 6; o++) { var t = U.p(q, o); RP.Flora.NOT[Math.round(t[0]) + ',' + Math.round(t[2])] = 1; } }); });
    // nor does anything stand where they come down: no street things, no fences or sheds of the yards
    var low = []; wide.forEach(function (U) { U.run(0, U.len, 2).forEach(function (q) { if (q.y < 3.6) low.push([q.x, q.z]); }); }); low.forEach(function (c) { if (RP.Props) RP.Props.clear.push([c[0], c[1], UW + 0.5]); });
    var told = false; RP.City.on('tile', function () { if (told || !RP.Yards || !RP.Yards.keep) return; told = true; low.forEach(function (c) { RP.Yards.keep.push(c[0], c[1]); }); });
    function box(k, a, b, o, w, y0, h, x) { var c = Math.atan2(b[0] - a[0], b[2] - a[2]), l = Math.hypot(b[0] - a[0], b[2] - a[2]) / 2 + 0.12; k.solids.push(Object.assign({ x: (a[0] + b[0]) / 2, z: (a[2] + b[2]) / 2, hx: w, hz: l, y0: y0, y1: Math.max(a[1], b[1]) + h, ramp: [a[1] + h, b[1] + h], yaw: c, mat: 'stone' }, x)); }
    L.add('bridgeRamps', { x: 1560, z: -1190, near: 0, high: 40, group: 'qb', shell: function (k) {
      wide.forEach(function (U, south) { south = !south;   // (cars go up the south one and come down the north one: the yellow line is on their left)
        var A = U.run(0, U.len, 5), B = A.filter(function (q) { return q.s < U.len - 7; }), foot = 0, i, m, s; for (i = 0; i < A.length; i++) if (A[i].y > 2.6) foot = i; var H = A.slice(0, foot + 1), F = A.slice(foot);
        k.sweep(A, [[-UW, 0], [UW, 0]], 'road'); k.sweep(H, [[UW, 0], [UW, -0.35], [UW - 0.5, -0.45], [UW - 0.5, -0.95], [0.5 - UW, -0.95], [0.5 - UW, -0.45], [-UW, -0.35], [-UW, 0]], 'qmBeam');
        [1, -1].forEach(function (m) { var P = [[m * (UW + 0.02), -0.36], [m * (UW + 0.02), 0.86], [m * (UW - 0.28), 0.86], [m * (UW - 0.36), 0]]; k.sweep(B, m > 0 ? P.reverse() : P, 'qmPale'); for (i = 0; i + 1 < F.length; i++) { var a = U.p(F[i], m * UW, -0.3), b = U.p(F[i + 1], m * UW, -0.3), l = [a[0], -0.1, a[2]], r = [b[0], -0.1, b[2]]; if (m > 0) k.quad(r, l, a, b, 'qmPale'); else k.quad(l, r, b, a, 'qmPale'); }
          k.sweep(A, [[m * 3.72 - 0.06, 0.035], [m * 3.72 + 0.06, 0.035]], m > 0 === south ? 'paintY' : 'paint'); });
        for (s = 4; s < U.len - 4; s += 12) k.sweep(U.run(s, s + 3.2, 3.2), [[-0.06, 0.035], [0.06, 0.035]], 'paint');
        // the end of the stone, where it gets high enough to go under
        i = A[foot]; var e0 = U.p(i, UW, -0.3), e1 = U.p(i, -UW, -0.3); k.quad([e1[0], -0.1, e1[2]], [e0[0], -0.1, e0[2]], e0, e1, 'qmPale'); k.quad([e0[0], -0.1, e0[2]], [e1[0], -0.1, e1[2]], e1, e0, 'qmPale');
        for (i = 0; i + 1 < A.length; i++) { box(k, U.p(A[i], 0), U.p(A[i + 1], 0), 0, UW, i < foot ? Math.min(A[i].y, A[i + 1].y) - 0.95 : -0.2, 0, { deck: true, kind: 'deck' }); if (i + 1 < B.length) [-1, 1].forEach(function (m) { box(k, U.p(A[i], m * (UW - 0.15)), U.p(A[i + 1], m * (UW - 0.15)), 0, 0.15, Math.min(A[i].y, A[i + 1].y) - 0.4, 0.86, { kind: 'rail' }); }); }
        // legs under the part that has left the bridge, none in a street
        var last = -99; for (s = 220; s < A[foot].s - 4; s += 1.5) { if (s - last < 13) continue; var q = U.at(s), L2 = [-1, 1].map(function (m) { return U.p(q, m * 2.9); }); if (L2.some(function (c) { return RP.Roads.near(c[0], c[2], 20).some(function (n) { return n.e.ok && !n.e.deck && n.d < n.e.w / 2 + 2; }); })) continue; last = s;
          k.at(q.x, q.z, q.yaw); k.box(0, 0, 7.6, 0.8, q.y - 1.75, q.y - 0.9, 'qmPost', { plain: true, under: true, top: null }); [-2.9, 2.9].forEach(function (x) { k.box(x, 0, 0.62, 0.62, 0, q.y - 1.7, 'qmPost', { plain: true, top: null }); k.box(x, 0, 1.1, 1.1, 0, 0.5, 'qmPale', { plain: true }); }); k.at(); L2.forEach(function (c) { k.solids.push({ x: c[0], z: c[2], hx: 0.36, hz: 0.36, y0: 0, y1: q.y - 1.7, yaw: q.yaw, mat: 'metal' }); }); }
      });
      // the open steel between the two: long beams, and crossed ones from bay to bay
      function Q(s) { var q = W.at(s); q.y += up(W, s); return q; } var s, T = []; for (s = 42; s < JOIN; s += BAY) T.push(s); T.push(JOIN);
      var Z = T.map(function (s) { var q = Q(s), a = W.at(s - 3), b = W.at(s + 3), l = Math.hypot(b.x - a.x, b.z - a.z); q.tx = (b.x - a.x) / l; q.tz = (b.z - a.z) / l; return q; }); [-6.4, -2.1, 2.1, 6.4].forEach(function (o) { k.sweep(Z, [[o - 0.16, -1.05], [o - 0.16, -0.5], [o + 0.16, -0.5], [o + 0.16, -1.05], [o - 0.16, -1.05]].map(function (v) { return [o + (v[0] - o) * 1.5, v[1]]; }), 'qmPost'); });
      for (s = 0; s + 1 < Z.length; s++) [-4.25, 0, 4.25].forEach(function (o) { k.tube([W.p(Z[s], o - 2.1, -0.8), W.p(Z[s + 1], o + 2.1, -0.8)], 0.16, 4, 'qmPost'); k.tube([W.p(Z[s], o + 2.1, -0.8), W.p(Z[s + 1], o - 2.1, -0.8)], 0.16, 4, 'qmPost'); });
    } });
  }
  // how high the upper level lies over the lower one
  function up(W, s) { if (s < JOIN + 8) { var P = UPPER.south, x = W.at(s).x, i = 0; while (i < P.length - 2 && P[i + 1][0] > x) i++; var h = P[i][2] + (P[i + 1][2] - P[i][2]) * (P[i][0] - x) / (P[i][0] - P[i + 1][0]); return h - W.at(s).y; } var a = up(W, JOIN); return a + (RP.Bridges.lift('queensboro') - a) * Math.min(1, (s - JOIN) / (UP1 - JOIN)); }
  function hall() {
    var W = RP.Bridges && RP.Bridges.list.filter(function (w) { return w.d.style === 'queensboro'; })[0]; if (!W) return; W.roof = [40, UP1]; upper(W);
    // trees of the City's list that would grow up through the roadway or stand in a turret (whole metres, as in notrees.js)
    if (RP.Flora && RP.Flora.NOT) [[1797, -1195], [1789, -1196], [1821, -1185], [1796, -1177], [1801, -1183], [1829, -1181], [1806, -1169], [1815, -1170], [1821, -1170], [1774, -1198], [1778, -1177], [1772, -1169], [1771, -1163], [1782, -1165], [1789, -1165]].forEach(function (t) { for (var i = -1; i < 2; i++) for (var j = -1; j < 2; j++) RP.Flora.NOT[(t[0] + i) + ',' + (t[1] + j)] = 1; });
    var c = W.at(181), Y = function (s) { return W.at(s).y; };
    // one side: m 1 south, -1 north; put(s) gives the place along the wall, its left end being the west in the south and the east in the north
    function side(k, m) { var a = W.p(W.at(m > 0 ? FROM : TO), m * OFF), b = W.p(W.at(m > 0 ? TO : FROM), m * OFF); V.front(k, [a[0], a[2]], [b[0], b[2]]); return function (s) { return m > 0 ? s - FROM : TO - s; }; }
    function lintel(k, x, y, w, rise, t, d, n) { V.ring(k, x, y, w, t, d, 'qmRing', { n: n, inner: false, rise: rise }); }
    L.add('bridgeMarket', { x: c.x, z: c.z, near: 200, high: 40, local: true, cut: [[1702, -1151, 2]],
      shell: function (k) {
        var L0 = TO - FROM, s, i;
        [1, -1].forEach(function (m) {
          var u = side(k, m), O = [0, 0, L0, 0], H = [k.arch(u((AV[0] + AV[1]) / 2), 0, AV[1] - AV[0], 1.2, 16, 5.8)];
          for (i = 8; i >= 0; i--) { var x = L0 * i / 8; O.push(x, Y(m > 0 ? FROM + x : TO - x) + TOPH); }
          for (i = 0; i < NB; i++) H.push(k.arch(u(H0 + (i + 0.5) * BAY), 0, AW, SPR, 10, RISE)); if (m < 0) H = [H[0]].concat(H.slice(1).reverse()); k.face(0, 0, L0, 0, 0, O, H, 'qmStone', { deep: 0.8, noFoot: true });
          for (i = 0; i < NB; i++) { var X = u(H0 + (i + 0.5) * BAY); k.quad([X - AW / 2, 0, -0.75], [X + AW / 2, 0, -0.75], [X + AW / 2, SPR + RISE, -0.75], [X - AW / 2, SPR + RISE, -0.75], 'winBig'); }
        }); k.at();
        // the far end, and the posts and beams that carry the upper roadway
        var e = W.at(TO), a = W.p(e, OFF), b = W.p(e, -OFF); k.wall(b[0], b[2], a[0], a[2], 0, e.y - 0.4, 'qmStone', P0); e = W.at(FROM); a = W.p(e, OFF); b = W.p(e, -OFF); k.wall(a[0], a[2], b[0], b[2], 0, e.y - 1.9, 'qmStone', P0);
        [1, -1].forEach(function (m) { var A = W.run(FROM, TO, 27), P = [[m * (OFF + 0.0), 0.1], [m * (OFF + 0.2), 0.45], [m * (OFF + 0.55), 0.75], [m * (OFF + 0.55), TOPH], [m * 14.6, TOPH], [m * 14.6, 0]]; k.sweep(A, m > 0 ? P.reverse() : P, 'qmCut'); });
        for (s = H0 - 5 * BAY - 5 - 10 * BAY; s < UP1 - 4; s += BAY) { var q = W.at(s), uy = q.y + up(W, s); k.at(q.x, q.z, q.yaw); [-1, 1].forEach(function (m) { k.box(m * 15, 0, 0.5, 0.62, s < FROM ? 0 : s < TO ? q.y + TOPH - 0.1 : q.y - 1.5, uy - 1.2, 'qmPost', { plain: true, top: null }); }); k.box(0, 0, 29.6, 0.45, uy - 1.5, uy - 0.45 - (s < JOIN ? 0.5 : 0), 'qmBeam', { plain: true, under: true, top: null }); k.at(); }
        // two round stone turrets where the steel begins
        [1, -1].forEach(function (m) { var q = W.at(256.3), p = W.p(q, m * 17.4), y = q.y; k.lathe(p[0], p[2], [[3.6, 0], [3.5, y - 1], [3.8, y - 0.6], [3.8, y + 0.2], [3.4, y + 0.3], [3.4, y + 9.6], [4, y + 10.2], [4, y + 10.9], [3.5, y + 11], [3.2, y + 12], [2.1, y + 13.1], [0.7, y + 13.7], [0.6, y + 14.4], [0, y + 14.9]], 14, 'qmCut'); k.solid(p[0], p[2], 3, 3, 0, y + 11); });
        // solid: the hall, its ends, the piers of the great arch
        for (s = 161; s < TO; s += 20.2) { var t = Math.min(TO, s + 20.2), z = W.at((s + t) / 2); k.solids.push({ x: z.x, z: z.z, hx: OFF, hz: (t - s) / 2, y0: 0, y1: Y(s) - 2, yaw: z.yaw, mat: 'stone' }); } z = W.at((FROM + AV[0]) / 2); [-1, 1].forEach(function (m) { var p = W.p(z, m * (OFF - 0.4)); k.solids.push({ x: p[0], z: p[2], hx: 0.4, hz: (AV[0] - FROM) / 2, y0: 0, y1: 3, yaw: z.yaw, mat: 'stone' }); });
        // the vault over the avenue: thin brown tiles laid like brick, between broad ribs of stone (the rough shape: arcade() in bridges.js, whose curve this follows)
        var ps = RP.Bridges.posts(W, 70, 281, 18, 4.6), mid = (AV[0] + AV[1]) / 2; for (i = 1; i < ps.length; i++) if (ps[i - 1] < mid && ps[i] > mid) {
          var l = ps[i] - ps[i - 1], vy = Math.min(W.at(ps[i - 1]).y, W.at(ps[i]).y) - 1.2, vr = Math.min(l / 2 - 1.6, vy - 2.6), C = []; for (s = 0; s <= 10; s++) { t = PI * (1 - s / 10); z = W.at((ps[i] + ps[i - 1]) / 2 + Math.cos(t) * (l / 2 - 1.5)); z.y = vy - vr - 0.46 + Math.sin(t) * vr; C.push(z); }
          k.sweep(C, [[W.hw - 0.3, 0], [-W.hw + 0.3, 0]], 'qmVault'); [-14, -7, 0, 7, 14].forEach(function (o) { k.sweep(C, [[o + 0.65, 0], [o + 0.65, -0.42], [o - 0.65, -0.42], [o - 0.65, 0]], 'qmCut'); [C[0], C[10]].forEach(function (c, e) { k.at(c.x, c.z, c.yaw); k.box(o, e ? -0.2 : 0.2, 1.3, 0.7, 0, c.y + 0.2, 'qmCut', { plain: true, top: null }); k.at(); }); });
        }
        kiosk(k);
      },
      detail: [function (k) {
        [1, -1].forEach(function (m) {
          var u = side(k, m), i, x, j;
          // the great arch: long rough voussoirs, a pierced panel over each haunch
          var ax = u((AV[0] + AV[1]) / 2), w = AV[1] - AV[0]; lintel(k, ax, 1.2, w, 5.8, 1.0, 0.22, 24); [-1, 1].forEach(function (d) { var xs = ax + d * 15.9, top = Y(m > 0 ? FROM + xs : TO - xs) - 0.55, P = [[xs + d * 0.6, 4.2, 0.06], [xs + d * 0.6, top, 0.06], [xs - d * 9, top + 0.02, 0.06], [xs - d * 9, 7.75, 0.06], [xs - d * 5, 7.05, 0.06], [xs - d * 2, 5.85, 0.06]]; if (top > 8.3) k.poly(d > 0 ? P : P.reverse(), 'qmTile', { n: [0, 0, 1], win: true }); });
          // the great piers beside it: a sunk panel with a shield, a strip of pierced tile below it
          [[160.4, 170.4], [113.6, 124.2]].forEach(function (p) { var a = Math.min(u(p[0]), u(p[1])), b = Math.max(u(p[0]), u(p[1])), c = (a + b) / 2, y = Y((p[0] + p[1]) / 2); V.slab(k, a, a + 2.6, 0, y, 0.3, 'qmStone'); V.slab(k, b - 2.6, b, 0, y, 0.3, 'qmStone'); V.slab(k, a, b, 0, 0.8, 0.45, 'qmCut'); if (y < 6.4) return; k.quad([c - 1.5, 1.4, 0.05], [c + 1.5, 1.4, 0.05], [c + 1.5, 4.4, 0.05], [c - 1.5, 4.4, 0.05], 'qmTile'); V.slab(k, c - 1.5, c + 1.5, 4.7, y - 0.4, 0.08, 'qmCut'); var sy = (4.7 + y - 0.4) / 2; k.poly([[c - 0.62, sy + 0.7, 0.16], [c - 0.62, sy - 0.1, 0.16], [c, sy - 0.85, 0.16], [c + 0.62, sy - 0.1, 0.16], [c + 0.62, sy + 0.7, 0.16]], 'qmRing', { n: [0, 0, 1] }); [-0.95, 0.95].forEach(function (d) { V.disc(k, c + d, sy, 0.24, 0.14, 'qmRing', 7); }); });
          // the hall: flat piers, rings, tile over the arches, green steel windows
          for (i = 0; i < NB; i++) {
            x = u(H0 + (i + 0.5) * BAY); var t = Y(H0 + (i + 0.5) * BAY) - 0.55, r = AW / 2, P = [], a; lintel(k, x, SPR, AW, RISE, 0.62, 0.14, 10); V.slab(k, x - BAY / 2 - 0.45, x - BAY / 2 + 0.45, 0, t + 0.3, 0.28, 'qmCut');
            P.push([x + 3.55, SPR + 1.7, 0.05], [x + 3.55, t, 0.05], [x - 3.55, t, 0.05], [x - 3.55, SPR + 1.7, 0.05]); for (j = 0; j <= 8; j++) { a = PI * (1 - (0.17 + 0.66 * j / 8)); P.push([x + Math.cos(a) * (r + 0.72), SPR + Math.sin(a) * (RISE + 0.72), 0.05]); } k.poly(P, 'qmTile', { n: [0, 0, 1], win: true });
            [-0.5, 0, 0.5].forEach(function (f) { V.slab(k, x + f * r - 0.07, x + f * r + 0.07, 0, SPR + RISE * Math.sqrt(1 - f * f), -0.55, 'qmSash', { z0: -0.75, top: false }); }); [0.05, 1.9, SPR + 0.1, 5.1].forEach(function (y, n) { var ww = y > SPR ? r * Math.sqrt(1 - Math.pow((y - SPR) / RISE, 2)) : r; V.slab(k, x - ww, x + ww, y - 0.06, y + (n === 2 ? 0.24 : 0.06), -0.52, 'qmSash', { z0: -0.75, under: true }); });
          }
          V.slab(k, u(H0 + NB * BAY) - 0.45, u(H0 + NB * BAY) + 0.45, 0, Y(H0 + NB * BAY) - 0.25, 0.28, 'qmCut');
          for (x = 0.4; x < TO - FROM; x += 0.95) { var yy = Y(m > 0 ? FROM + x : TO - x); V.slab(k, x - 0.16, x + 0.16, yy + 0.02, yy + 0.62, 0.42, 'qmCut', { top: false }); }
        }); k.at();
      }, plaza] });
  }
  // the glass pavilion that leads down to the shop under the terrace: thin posts, a flat roof far out over them, a red sign (ours)
  var KX = [1686.4, 1717.4], KZ = [-1157, -1145], TE = [1678, 1722, -1164.3, -1142.2], TY = 0.65;
  function kiosk(k) {
    var x0 = KX[0], x1 = KX[1], z0 = KZ[0], z1 = KZ[1]; k.box((TE[0] + TE[1]) / 2, (TE[2] + TE[3]) / 2, TE[1] - TE[0], TE[3] - TE[2], 0, TY, 'qmCut', { plain: true, top: 'qmPale' }); k.solid((TE[0] + TE[1]) / 2, (TE[2] + TE[3]) / 2, (TE[1] - TE[0]) / 2, (TE[3] - TE[2]) / 2, 0, TY);
    [['s', (x0 + x1) / 2, z1, x1 - x0], ['n', (x0 + x1) / 2, z0, x1 - x0], ['w', x0, (z0 + z1) / 2, z1 - z0], ['e', x1, (z0 + z1) / 2, z1 - z0]].forEach(function (f) { E.front(k, f[0], f[1], f[2]); k.quad([-f[3] / 2, TY, 0], [f[3] / 2, TY, 0], [f[3] / 2, 4.9, 0], [-f[3] / 2, 4.9, 0], 'winBig'); }); k.at();
    k.box((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0 + 4.6, z1 - z0 + 4.2, 4.95, 5.6, 'qmMaroon', { plain: true, under: true, top: 'gravel' }); k.box((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0 - 3, z1 - z0 - 3, 5.6, 6.3, 'qmMaroon', { plain: true, top: 'gravel' }); k.solid((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, 0, 5.6);
  }
  function globe(k, x, z, y) { k.lathe(x, z, [[0.26, y], [0.24, y + 0.4], [0.1, y + 0.55], [0.07, y + 3.6], [0.13, y + 3.7], [0, y + 3.8]], 8, 'fiBlk'); [[0, 0, 4.15], [-0.62, 0, 3.6], [0.62, 0, 3.6]].forEach(function (g) { var a = g[0]; k.tube([[x, y + 3.2, z], [x + a, y + g[2] - 0.28, z]], 0.035, 4, 'fiBlk'); k.lathe(x + a, z, [[0, y + g[2] - 0.27], [0.19, y + g[2] - 0.18], [0.27, y + g[2]], [0.19, y + g[2] + 0.18], [0, y + g[2] + 0.27]], 8, 'qmGlobe'); }); k.solid(x, z, 0.15, 0.15, 0, y + 3); }
  function plaza(k) {
    var x, z, i, j, y = 0.175, r = RP.M.rng(59), x0 = 1663, x1 = 1676.2, z0 = -1163, z1 = -1141.5, nx = 3, nz = 5, dx = (x1 - x0) / nx, dz = (z1 - z0) / nz, g = 0.5; function q(a, b, c, d, s) { k.quad([a, y, d], [b, y, d], [b, y, c], [a, y, c], s, P0); }
    for (i = 0; i <= nx; i++) q(x0 + i * dx - g, x0 + i * dx + g, z0 - g, z1 + g, 'qmPale'); for (i = 0; i < nx; i++) for (j = 0; j <= nz; j++) { q(x0 + i * dx + g, x0 + (i + 1) * dx - g, z0 + j * dz - g, z0 + j * dz + g, 'qmPale'); if (j < nz) q(x0 + i * dx + g, x0 + (i + 1) * dx - g, z0 + j * dz + g, z0 + (j + 1) * dz - g, 'qmDark'); }
    // steps up to the terrace, with rails, between two planters
    E.front(k, 'w', TE[0], -1153.3); k.steps(0, 0, 11.5, TY, 4, 'qmCut', 0.36); [-5.5, 0, 5.5].forEach(function (x) { k.tube([[x, 0.15, 1.5], [x, 1.1, 1.5], [x, 1.6, 0.05], [x, TY, 0.05]], 0.03, 4, 'fiBlk'); }); k.at(); for (i = 0; i < 4; i++) k.solid(TE[0] - 0.36 * (i + 0.5), -1153.3, 0.18, 5.75, 0, TY * (4 - i) / 4);
    [[1672.6, -1162.6, 9.4, 1.7], [1675.8, -1144.6, 2.6, 4.6]].forEach(function (p) { k.box(p[0], p[1], p[2], p[3], 0, 0.75, 'qmCut', { plain: true, top: 'soil' }); k.solid(p[0], p[1], p[2] / 2, p[3] / 2, 0, 0.9); var n = Math.round(Math.max(p[2], p[3]) / 1.5), al = p[2] > p[3]; for (i = 0; i < n; i++) { var t = ((i + 0.5) / n - 0.5) * (al ? p[2] : p[3]), h = 1.5 + r() * 0.8, X = p[0] + (al ? t : 0), Z = p[1] + (al ? 0 : t); k.shrub(X, Z, 0.75, 0.72, h, 'hedge', 8); } });
    [[1664.2, -1161.6], [1664.2, -1142.6], [1676.6, -1160.4]].forEach(function (p) { globe(k, p[0], p[1], 0.15); });
    // the pavilion's posts, bars, doors and sign
    [['s', (KX[0] + KX[1]) / 2, KZ[1], KX[1] - KX[0]], ['n', (KX[0] + KX[1]) / 2, KZ[0], KX[1] - KX[0]], ['w', KX[0], (KZ[0] + KZ[1]) / 2, KZ[1] - KZ[0]], ['e', KX[1], (KZ[0] + KZ[1]) / 2, KZ[1] - KZ[0]]].forEach(function (f, n) {
      E.front(k, f[0], f[1], f[2], 0); var w = f[3] / 2, m = Math.round(f[3] / 1.55); for (i = 0; i <= m; i++) V.slab(k, -w + f[3] * i / m - 0.035, -w + f[3] * i / m + 0.035, TY, 4.95, 0.09, 'chrome', { top: false }); [TY + 0.05, 3.2, 4.85].forEach(function (y) { V.slab(k, -w, w, y - 0.04, y + 0.04, 0.09, 'chrome', { under: true }); }); for (i = 0; i <= 4; i++) if (n < 2 || i % 2 === 0) k.lathe(-w + f[3] * i / 4, 1.7, [[0.09, TY], [0.09, 4.96]], 7, 'chrome');
      if (n === 0 || n === 2) { k.box(n ? 0 : -9.5, 1.75, n ? 8.4 : 9.4, 0.2, 3.55, 4.95, 'fiRed', { plain: true, under: true }); k.letters('DEALWELL', n ? 0 : -9.5, 3.86, 1.87, 0.78, 'fiWht'); k.at(f[1], f[2], n ? -PI / 2 : 0, TY); E.doors(k, n ? 0 : -9.5, 2.2, 2.45, 'glassDoor', 0.13); }
    }); k.at();
  }
  L.before = (L.before || []).concat(hall);
})();
