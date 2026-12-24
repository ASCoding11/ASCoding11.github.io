/*
 * Midtown East, list `mideast`: single buildings people know between Fifth Avenue and the river, 50th to 59th Street, that the generator (tools/landmarks/mideastplain.py) made too plain:
 * 1 Sutton Place South, 450 East 52nd Street, the studios at 322 East 57th Street and the way into the park with the falls on East 51st. Outlines and heights: the City's and the
 * laser scan's (tiers, as in mideast-talldata.js); what was read where stands with each, and in credits/mideast.md, round sixteen.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, E = L.E, PI = Math.PI, P0 = { plain: true }, D = {};
  // the numbers of an outline's walls whose middle passes a test (the kit turns an outline round before it counts them)
  function walls(P, f) { var Q = L.wound(P), n = Q.length / 2, o = [], i, j; for (i = 0; i < n; i++) { j = (i + 1) % n; if (f((Q[i * 2] + Q[j * 2]) / 2, (Q[i * 2 + 1] + Q[j * 2 + 1]) / 2)) o.push(i); } return o; }
  D.oneSutton = [[0,47.1,[1882,-952,1882,-891.5,1915.4,-891.5,1915.4,-909.5,1896,-909.5,1896,-933.1,1908.9,-933.1,1908.9,-952]],[47.1,49.2,[1882,-935.2,1882,-891.5,1915.4,-891.5,1915.4,-909.5,1896,-909.5,1896,-933.1,1908.9,-933.1,1908.9,-952,1906.2,-952,1906.2,-949.3,1888.7,-949.3,1887.5,-947.6,1887.5,-937.4,1886.5,-937.4,1885.8,-935.2]],[49.2,50.7,[1884.3,-907.3,1885.8,-907.3,1885.8,-906.1,1891.6,-906.1,1892.4,-892.6,1895.4,-892.6,1896,-891.5,1915.4,-891.5,1915.4,-909.5,1896,-909.5,1896,-933.1,1908.9,-933.1,1908.9,-952,1906.2,-952,1906.2,-949.3,1888.7,-949.3,1887.5,-947.6,1887.5,-937.4,1886.5,-937.4,1885.8,-935.2,1884.3,-935.2,1886.5,-920]],[50.7,51.9,[1884.3,-907.3,1885.8,-907.3,1885.8,-906.1,1891.6,-906.1,1892.4,-892.6,1898.2,-893.8,1907.9,-893.8,1907.9,-891.5,1910.9,-891.5,1910.9,-893.8,1913.2,-895.5,1912.7,-899.2,1913.2,-899.2,1912.7,-909.5,1896,-909.5,1896,-933.1,1906.2,-933.1,1906.2,-947.6,1898.2,-947.6,1897.2,-941.6,1887.5,-941.6,1887.5,-937.4,1886.5,-937.4,1885.8,-935.2,1884.3,-935.2,1886.5,-920]],[51.9,54.1,[1884.3,-907.3,1885.8,-907.3,1885.8,-906.1,1891.6,-906.1,1892.4,-892.6,1898.2,-893.8,1907.9,-893.8,1907.9,-891.5,1910.9,-891.5,1910.9,-893.8,1913.2,-895.5,1912.7,-899.2,1913.2,-899.2,1912.7,-909.5,1907.9,-909.5,1907.9,-908.2,1895.4,-908.2,1893.7,-914.6,1885.8,-913.5]],[51.9,54.1,[1884.3,-935.2,1885.8,-929.5,1893.7,-929.5,1893.7,-930.9,1895.4,-930.9,1896,-934.4,1904.6,-936.3,1906.2,-935.2,1906.2,-947.6,1898.2,-947.6,1897.2,-941.6,1887.5,-941.6,1887.5,-937.4,1886.5,-937.4,1885.8,-935.2]],[54.1,56.6,[1904.6,-907.3,1904.6,-895.5,1907.9,-895.5,1907.9,-893.8,1913.2,-895.5,1912.7,-899.2,1913.2,-899.2,1912.7,-906.1]],[54.1,56.6,[1884.3,-907.3,1885.8,-907.3,1885.8,-906.1,1892.4,-906.1,1893.7,-907.3,1893.7,-914.6,1885.8,-913.5]],[54.1,56.6,[1884.3,-935.2,1885.8,-929.5,1893.7,-929.5,1893.7,-930.9,1895.4,-930.9,1893.7,-937.4,1885.8,-936.3,1885.8,-935.2]],[56.6,63.7,[1884.3,-907.3,1885.8,-907.3,1885.8,-906.1,1892.4,-906.1,1893.7,-907.3,1893.7,-914.6,1885.8,-913.5]],[56.6,63.7,[1887.5,-936.3,1887.5,-929.5,1893.7,-929.5,1893.7,-930.9,1895.4,-930.9,1893.7,-937.4]]];
  D.campanile = [[0,54.1,[1844.8,-554.2,1844.8,-527,1856.3,-527,1856.3,-554.2]],[54.1,57.7,[1844.8,-547.4,1844.8,-527,1856.3,-527,1856.3,-554.2,1853.3,-554.2,1853.3,-548.5,1852.2,-548.5,1852.2,-547.4]],[57.7,61.1,[1844.8,-545.2,1844.8,-530,1856.3,-530,1856.3,-551.9,1853.3,-551.9,1853.3,-548.5,1850,-547.4,1850,-545.2]],[61.1,65.2,[1844.8,-545.2,1844.8,-535.1,1847.5,-535.1,1847.5,-532.7,1853.3,-532.7,1853.3,-545.2]],[65.2,73.6,[1847.5,-543.6,1847.5,-537.2,1853.3,-537.2,1853.3,-543.6]]];
  D.studios57 = [[0,6,[1504.6,-951.5,1504.6,-921.8,1519.8,-921.8,1519.8,-937.2,1523.8,-937.2,1523.8,-951.5]],[6,49.4,[1504.6,-951.5,1504.6,-924.8,1519.8,-924.8,1519.8,-937.2,1523.8,-937.2,1523.8,-951.5]],[49.4,58,[1504.6,-948.8,1504.6,-926.5,1519.8,-926.5,1519.8,-937.2,1523.8,-937.2,1523.8,-948.8]],[58,66.6,[1504.6,-945.9,1504.6,-926.5,1519.8,-926.5,1519.8,-937.2,1523.8,-937.2,1523.8,-945.9]],[66.6,71.4,[1504.6,-944.6,1504.6,-927.9,1519.8,-927.9,1519.8,-937.2,1523.8,-937.2,1523.8,-943.7,1515.1,-943.7,1515.1,-940.8,1511.6,-940.8,1511.6,-943.7]],[71.4,80.3,[1508.9,-938.2,1508.9,-931.3,1519.8,-931.3,1519.8,-938.2]]];
  S('haIron', { kind: 0, tex: 'stucco', wall: '#1c1e1e', rough: 0.45, grit: 0.3 }); S('haLamp', { kind: 4, tex: 'stucco', wall: '#fff0d0', sp: '#cfc8b4', glow: 1.4, grit: 0 });

  // ------------------------------------------------------------------ 1 Sutton Place South (1926): red brick over four floors of pale stone, and in the middle three arches two storeys
  // high that cars drive in through. Where the arches, the two pale belts and the pale strips up the front stand was read off the government's aerial photograph of 2023
  S('hsRed', { kind: 1, bay: 2.55, fh: 3.46, w: 1.15, h: 1.85, sill: 0.75, dep: 0.2, px: 1, py: 2, tex: 'brick', wall: '#6e483c', mu: '#d8d2c3', bl: 0.45, e: 0.9, rough: 0.86 });
  S('hsBase', { kind: 1, bay: 2.55, fh: 3.1, w: 1.15, h: 1.9, sill: 0.7, dep: 0.26, px: 1, py: 2, tex: 'stone', wall: '#bcb29d', mu: '#d5cfbf', jw: 1.3, jh: 0.62, bl: 0.4, e: 0.9 });
  S('hsStone', { kind: 0, tex: 'stone', wall: '#c4baa5', jw: 1.3, jh: 0.62, rough: 0.78 }); S('hsTrim', { kind: 0, tex: 'stone', wall: '#cdc4b1', rough: 0.75 });
  L.add('oneSutton', {
    x: 1895.3, z: -921.8, near: 170, local: true, cut: [[1895.3, -921.8, 2]],
    shell: function (k) {
      function drive(x, z) { return x > 1882.1 && x < 1889 && z > a - 0.1 && z < b + 0.1; } var T = D.oneSutton, P = T[0][2], zc = -921.75, a = zc - 10.4, b = zc + 10.4, X = 1888.5, N = [1882, -952, 1882, a, X, a, X, b, 1882, b].concat(P.slice(2));   // (the foot, with the drive cut out of it)
      k.prism(N, 0, 9.1, 'hsBase', { fl: 3, sides: walls(N, function (x, z) { return !drive(x, z); }) }); k.prism(N, 0, 9.1, 'hsStone', { sides: walls(N, drive) }); k.poly([[1882, 9.1, a], [X, 9.1, a], [X, 9.1, b], [1882, 9.1, b]], 'hsTrim', { n: [0, -1, 0] });
      k.prism(P, 9.1, 12.5, 'hsBase', { fl: 1 }); k.prism(P, 12.5, 47.1, 'hsRed', { fl: 10 }); k.cap(P, 47.1, 'gravel');
      E.stack(k, T, 'hsRed', { from: 47.5, par: 'hsTrim', ph: 0.7 });
      E.front(k, 'w', 1882, zc); k.face(-10.4, 0, 10.4, 0, 0, [0, 0, 20.8, 0, 20.8, 9.1, 0, 9.1], [3.7, 10.4, 17.1].map(function (u) { return k.arch(u, 0.02, 4.4, 5, 12); }), 'hsStone', { deep: 1.1 }); k.at();
      k.cornice(P, 12.1, [[0, 0], [0.3, 0.15], [0.3, 0.5], [0, 0.6]], 'hsTrim'); [24.3, 36.6].forEach(function (y) { k.cornice(P, y, [[0, 0], [0.14, 0], [0.14, 0.8], [0, 0.8]], 'hsTrim'); }); k.cornice(P, 46.2, [[0, 0], [0.7, 0.5], [0.75, 0.95], [0.1, 1.05], [0.1, 1.9], [-0.35, 1.9]], 'hsTrim');
      E.front(k, 'w', 1882, zc); [-29.1, -15, 17.8, 29.4].forEach(function (u) { k.box(u, 0.03, 0.9, 0.16, 12.6, 46.3, 'hsTrim', { plain: true }); }); k.at();
      E.solid(k, [[0, 9.1, N], [9.1, 47.1, P]]); E.solid(k, T.slice(1)); [-10, -3.35, 3.35, 10].forEach(function (d) { k.solid(1882.6, zc + d, 0.6, d * d > 50 ? 0.6 : 1.1, 0, 9.1); });
    },
    detail: function (k) {
      E.front(k, 'w', 1888.5, -921.75); k.quad([-10, 0.17, 0.05], [10, 0.17, 0.05], [10, 0.17, 6.4], [-10, 0.17, 6.4], 'hsStone', P0);
      [-6.7, 0, 6.7].forEach(function (u, i) { if (i === 1) { E.pane(k, u - 2.2, u + 2.2, 0.2, 4.6, 0.05, 'lobby'); E.doors(k, u, 2.4, 3, 'glassDoor', 0.1); k.box(u, 0.4, 5, 0.8, 4.5, 4.8, 'hsTrim', P0); } else E.pane(k, u - 1.3, u + 1.3, 1, 4.4, 0.05, 'lobby'); });
      [-3.35, 3.35].forEach(function (u) { k.lathe(u, 1.4, [[0.05, 5.6], [0.3, 5.9], [0.36, 6.5], [0.12, 6.9], [0, 7]], 8, 'haLamp', { flat: true }); k.tube([[u, 6.9, 1.4], [u, 9.1, 1.4]], 0.03, 4, 'haIron'); }); k.at();
      // keystones, and a clipped tree on either side of the drive
      E.front(k, 'w', 1882, -921.75); [-6.7, 0, 6.7].forEach(function (u) { k.box(u, 0.12, 0.7, 0.36, 6.9, 8, 'hsTrim', P0); }); [-11.6, 11.6].forEach(function (u) { k.box(u, 0.9, 1, 1, 0.15, 0.95, 'hsStone', P0); k.shrub(u, 0.9, 0.95, 0.55, 1.5, 'hedge'); }); k.at();
    }
  });

  // ------------------------------------------------------------------ 450 East 52nd Street (1927), at the end of the street over the river: Venetian Gothic of its day. Two floors of rough
  // stone with a pointed door, tracery on the second, rough beige brick above (Daytonian in Manhattan, 6 May 2020; the colour from the photographs of 2019 and 2022)
  S('caBr', { kind: 1, bay: 2.85, fh: 3.35, w: 1.5, h: 1.75, sill: 0.85, n: 2, mw: 0.08, dep: 0.22, px: 1, py: 3, tex: 'brickbuff', wall: '#a89478', mu: '#4a443a', bl: 0.4, e: 0.9, rough: 0.95, grit: 1 });
  S('caRock', { kind: 0, tex: 'ashlar', wall: '#968b78', rough: 0.95, grit: 0.8 }); S('caTrim', { kind: 0, tex: 'stone', wall: '#beb299', rough: 0.8 }); S('caWin', { kind: 1, bay: 1, fh: 3, w: 0.96, h: 2.95, sill: 0.03, n: 1, px: 2, py: 5, fr: 0.03, dep: 0.03, tex: 'stucco', wall: '#3c382f', mu: '#4a443a', bl: 0.3, e: 0 });
  function pointed(u, v, w, h, n) { var P = [u - w / 2, v, u + w / 2, v], i, r = w, a; n = n || 6; for (i = 0; i <= n; i++) { a = PI / 3 * i / n; P.push(u - w / 2 + Math.cos(a) * r, v + h + Math.sin(a) * r); } for (i = n - 1; i >= 0; i--) { a = PI / 3 * i / n; P.push(u + w / 2 - Math.cos(a) * r, v + h + Math.sin(a) * r); } return P; }
  function trefoil(u, v, r) { var P = [], j, i; for (j = 0; j < 3; j++) for (i = 0; i <= 5; i++) { var c = PI / 2 + j * PI * 2 / 3, a = c - PI * 0.55 + i * PI * 1.1 / 5; P.push(u + Math.cos(c) * r * 0.5 + Math.cos(a) * r * 0.55, v + Math.sin(c) * r * 0.5 + Math.sin(a) * r * 0.55); } return P; }
  L.add('campanile', {
    x: 1850.6, z: -539.3, near: 170, local: true, cut: [[1850.6, -539.3, 2]],
    shell: function (k) {
      var T = D.campanile, P = T[0][2]; k.prism(P, 0, 7.8, 'caRock', { sides: walls(P, function (x, z) { return x < 1845.5 || z > -527.5; }) }); k.prism(P, 7.8, 54.1, 'caBr', { fl: 13 }); k.cap(P, 54.1, 'gravel'); E.stack(k, T, 'caBr', { from: 54.5, par: 'caTrim', ph: 0.8 });
      // both fronts: pairs of pointed windows on the second floor with a trefoil between their heads, plain ones below; the door is on the street
      [['n', 1850.55, -554.2, 11.5, 3], ['e', 1856.3, -540.6, 27.2, 7]].forEach(function (f) {
        var w = f[3], n = f[4], s = w / n, H = [], i, u; for (i = 0; i < n; i++) { u = s * (i + 0.5); H.push(pointed(u - 0.62, 4.45, 0.95, 1.25, 4), pointed(u + 0.62, 4.45, 0.95, 1.25, 4), trefoil(u, 7.0, 0.3)); if (f[0] === 'n' && i === 1) H.push(pointed(u, 0.02, 2.3, 1.75, 7)); else H.push([u - 0.75, 1, u + 0.75, 1, u + 0.75, 3, u - 0.75, 3]); }
        E.front(k, f[0], f[1], f[2]); k.face(-w / 2, 0, w / 2, 0, 0, [0, 0, w, 0, w, 7.8, 0, 7.8], H, 'caRock', { deep: 0.4, fill: 'caWin' }); k.at();
      });
      k.cornice(P, 7.6, [[0, 0], [0.28, 0.12], [0.28, 0.42], [0, 0.5]], 'caTrim'); k.cornice(P, 47.2, [[0, 0], [0.16, 0], [0.16, 0.4], [0, 0.4]], 'caTrim'); k.cornice(P, 53.2, [[0, 0], [0.45, 0.4], [0.45, 0.9], [0, 0.9], [0, 1.9], [-0.35, 1.9]], 'caTrim'); E.solid(k, T);
    },
    detail: function (k) {
      E.front(k, 'n', 1850.55, -554.2); k.face(-1.55, 0.06, 1.55, 0.06, 0, [0, 0, 3.1, 0, 3.1, 4.25, 0, 4.25], [pointed(1.55, 0.02, 2.3, 1.75, 7)], 'caTrim', { deep: 0.3 }); E.doors(k, 0, 1.9, 2.5, 'glassDoor', -0.3);
      [-2.1, 2.1].forEach(function (u) { k.box(u, 0.25, 0.1, 0.4, 2.7, 2.8, 'haIron', P0); k.lathe(u, 0.42, [[0.05, 2.1], [0.16, 2.25], [0.18, 2.65], [0.04, 2.85], [0, 2.9]], 6, 'haLamp', { flat: true }); });
      // small balls of stone along the edge of the roof line, like the corbels of its models
      for (var x = -5.2; x < 5.4; x += 0.95) k.box(x, 0.18, 0.34, 0.36, 52.5, 53.2, 'caTrim', P0); k.at(); E.front(k, 'e', 1856.3, -540.6); for (x = -13; x < 13.2; x += 0.95) k.box(x, 0.18, 0.34, 0.36, 52.5, 53.2, 'caTrim', P0); k.at();
    }
  });

  // ------------------------------------------------------------------ 322 East 57th Street (1930): a pale stone front of studios, each with one window two floors high, 54 panes of glass in
  // it (listings of the house). How the big and the small windows share the front is ours: no open picture shows it well enough
  S('stLime', { kind: 0, tex: 'stone', wall: '#bfb7a6', jw: 1.4, jh: 0.7, rough: 0.78 });
  S('stBig', { kind: 1, bay: 6.6, fh: 6.2, w: 4.5, h: 4.4, sill: 1, n: 3, mw: 0.14, dep: 0.3, px: 3, py: 6, fr: 0.035, tex: 'stone', wall: '#bfb7a6', mu: '#2f3230', jw: 1.4, jh: 0.7, bl: 0.12, e: 0 });
  S('stSmall', { kind: 1, bay: 3, fh: 3.1, w: 1.2, h: 1.75, sill: 0.8, dep: 0.22, px: 2, py: 3, fr: 0.04, tex: 'stone', wall: '#bfb7a6', mu: '#2f3230', jw: 1.4, jh: 0.7, bl: 0.4, e: 0 }); S('stBack', { kind: 1, bay: 3.2, fh: 3.1, w: 1.2, h: 1.7, sill: 0.8, dep: 0.16, tex: 'brickbuff', wall: '#a79c88', mu: '#4b4a45', bl: 0.45, e: 1 });
  L.add('studios57', {
    x: 1514, z: -937.1, near: 170, local: true, cut: [[1514, -937.1, 2]],
    shell: function (k) {
      function front(z, y0, y1) { var f = Math.round((y1 - y0) / 3.1), g = Math.max(1, Math.round(f / 2)); E.front(k, 'n', 1514.2, z); [[-9.6, -3, 'stBig', g], [-3, 3, 'stSmall', f], [3, 9.6, 'stBig', g]].forEach(function (c) { k.wall(c[1], 0, c[0], 0, y0, y1, c[2], { fl: c[3], n: c[2] === 'stBig' ? 1 : 2 }); }); k.at(); }
      D.studios57.forEach(function (t, i) {
        var P = t[2], S0 = walls(P, function (x, z) { return z > P[1] + 0.1; }); if (i > 3) { k.prism(P, t[0], t[1], 'stBack'); k.cap(P, t[1], 'gravel'); return; } k.prism(P, t[0], t[1], i ? 'stBack' : 'stLime', { sides: S0 }); k.cap(P, t[1], 'gravel'); if (i) front(P[1], t[0], t[1]);
        if (i) k.cornice(P, t[1] - 0.5, [[0, 0], [0.25, 0.2], [0.25, 0.5], [0, 0.5], [0, 1.4], [-0.35, 1.4]], 'stLime');
      });
      var H = [[1.2, 0.5, 5.4, 0.5, 5.4, 4.2, 1.2, 4.2], [8, 0.02, 11.2, 0.02, 11.2, 4, 8, 4], [13.8, 0.5, 18, 0.5, 18, 4.2, 13.8, 4.2]]; E.front(k, 'n', 1514.2, -951.5); k.face(-9.6, 0, 9.6, 0, 0, [0, 0, 19.2, 0, 19.2, 6, 0, 6], H, 'stLime', { deep: 0.35, fill: 'lobby' }); k.box(0, 0.15, 19.2, 0.3, 5.5, 6, 'hsTrim', P0); k.at(); E.solid(k, D.studios57);
    },
    detail: function (k) {
      E.front(k, 'n', 1514.2, -951.5); E.doors(k, 0, 2, 2.7, 'glassDoor', -0.2); E.canopy(k, 0, 3, 2.6, 3.2, 'haIron', { t: 0.2 }); [-7.9, 7.9].forEach(function (u) { E.planter(k, u, 0.9, 1.1, 1.1, 0.7, 'haIron'); }); [-2.2, 2.2].forEach(function (u) { k.lathe(u, 0.3, [[0.05, 2.4], [0.16, 2.55], [0.18, 3], [0, 3.2]], 6, 'haLamp', { flat: true }); });
      // iron rails before the great windows
      [-6.3, 6.3].forEach(function (u) { for (var y = 6.95, i = 0; i < 7; i++, y += 6.2) { k.box(u, 0.2, 4.5, 0.05, y + 0.75, y + 0.8, 'haIron', P0); for (var x = -2.2; x <= 2.21; x += 0.44) k.box(u + x, 0.2, 0.04, 0.04, y, y + 0.78, 'haIron', P0); } }); k.at();
    }
  });

  // ------------------------------------------------------------------ The way into the small park with the falls on East 51st Street (1971): steps of granite under a trellis of rusty steel,
  // walls of brown brick, a hatch for coffee, and along the west side a raised terrace under the same trellis with clear domes on it (The Cultural Landscape Foundation).
  // The falls, chairs and trees are parks/pocket.js's; the City has a house here, which was a shop until now
  S('gaSteel', { kind: 0, tex: 'stucco', wall: '#5e3c2a', rough: 0.85, metal: 0.2, grit: 0.8 }); S('gaBrick', { kind: 0, tex: 'brickold', wall: '#6d5142', rough: 0.9 }); S('gaGran', { kind: 0, tex: 'stone', wall: '#8e8a84', jw: 1.6, jh: 0.5, rough: 0.85 }); S('gaDome', { kind: 0, tex: 'stucco', wall: '#c9d2d4', rough: 0.12, f0: 0.3, grit: 0.05 });
  L.add('greenacreGate', {
    x: 1285, z: -497, near: 130, local: true, cut: [[1285, -497, 1.5]],
    shell: function (k) {
      function trellis(x0, z0, x1, z1, y) { var x, z; [x0, x1].forEach(function (a) { k.box(a, (z0 + z1) / 2, 0.16, z1 - z0, y - 0.3, y, 'gaSteel', P0); }); for (z = z0; z <= z1 + 0.01; z += (z1 - z0) / Math.round((z1 - z0) / 0.6)) k.box((x0 + x1) / 2, z, x1 - x0 + 0.5, 0.07, y, y + 0.16, 'gaSteel', P0); }
      trellis(1282, -497.6, 1298.8, -493.8, 3.6); trellis(1282, -526, 1285, -498.4, 3.6); k.box(1283.3, -495.7, 2.6, 3.4, 0, 3, 'gaBrick', P0); k.solid(1283.3, -495.7, 1.3, 1.7, 0, 3);
      [1288.2, 1298.7].forEach(function (x) { k.box(x, -495.7, 0.4, 3.6, 0, 2.2, 'gaBrick', P0); k.solid(x, -495.7, 0.2, 1.8, 0, 2.2); });
      [[1290.8, -497.5], [1296, -497.5], [1290.8, -493.9], [1296, -493.9], [1285, -526], [1285, -519], [1285, -512], [1285, -505]].forEach(function (q) { k.box(q[0], q[1], 0.14, 0.14, 0, 3.4, 'gaSteel', P0); k.solid(q[0], q[1], 0.08, 0.08, 0, 3.4); });
    },
    detail: function (k) {
      E.front(k, 's', 1283.3, -494); E.pane(k, -0.9, 0.9, 1.05, 2.3, 0.03, 'lobby'); k.box(0, 0.25, 2, 0.5, 0.98, 1.05, 'gaGran', P0); k.at();
      for (var z = -524; z < -499; z += 2.4) k.lathe(1283.5, z, [[0.95, 3.76], [0.85, 4.02], [0.5, 4.2], [0, 4.26]], 10, 'gaDome'); k.box(1293.4, -493.2, 9.6, 0.5, 0.1, 0.2, 'gaGran', P0);
      [1289.2, 1297.7].forEach(function (x) { E.planter(k, x, -494.3, 1, 1, 0.65, 'gaGran', 'hedge'); });
    }
  });
})();
