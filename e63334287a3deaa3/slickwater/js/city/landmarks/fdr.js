/*
 * The deck over the FDR Drive from 54th to 58th Street (list `streets`): the highway runs under the gardens of Sutton Place, behind a row of columns by the
 * river. Its river side and that it is one level garden from house to house were read off the laser scan of 2017 (tools/photos/scan.py; credits/streets.md);
 * the houses that stand on it were in the City's model already, hanging over the road. In life the land there is as high as the deck and the road lies below
 * it; the game's ground is level, so here the road is the street's height and the garden is up on the deck. The columns, the wall and what grows are ours.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, P0 = { plain: true }, PU = { plain: true, under: true }, FOOT = 5.33, TOP = 5.95, BEAM = 4.85, END = [-1088, -731.5], STAIR = -967;
  S('fdDeck', { kind: 0, tex: 'concrete', wall: '#a19d94', rough: 0.9, grit: 0.8 }); S('fdWall', { kind: 0, tex: 'concrete', wall: '#8d8a83', jw: 3.2, jh: 2.4, rough: 0.92, grit: 1 }); S('fdLawn', { kind: 0, tex: 'lawn', wall: '#4a5636', rough: 1 });
  S('fdPave', { kind: 0, tex: 'pavers', wall: '#a59d92', rough: 0.85 }); S('fdRail', { kind: 0, tex: 'stucco', wall: '#1d2020', rough: 0.45, grit: 0.3 }); S('fdStep', { kind: 0, tex: 'stone', wall: '#9a968d', rough: 0.85 }); S('fdTube', { kind: 4, tex: 'stucco', wall: '#fff1d6', sp: '#d9d6ca', glow: 1.6, grit: 0 });
  // z, the deck's land side, its river side
  var EDGE = [[-1088, 1930.3, 1950.3], [-1052, 1930.4, 1949.9], [-1046, 1934.5, 1949.8], [-1025, 1934.4, 1948.9], [-1021, 1932.3, 1948.6], [-1012, 1931.7, 1948.4], [-1004, 1931.2, 1947], [-996, 1930.7, 1946], [-980, 1929.7, 1945], [-964, 1928.7, 1946.3], [-940, 1927.3, 1945.4], [-924, 1927.3, 1945], [-892, 1927.8, 1944.9], [-876, 1928.7, 1946], [-860, 1928.2, 1946], [-852, 1927.7, 1944.9], [-844, 1926.7, 1944.4], [-836, 1925.2, 1943.4], [-828, 1923.7, 1942.4], [-820, 1922.2, 1940.9], [-812, 1920.2, 1939.4], [-804, 1917.2, 1938], [-796, 1914.7, 1936], [-788, 1911.7, 1933.9], [-780, 1909.2, 1932], [-772, 1906.7, 1929.4], [-764, 1904.2, 1927.4], [-756, 1901.7, 1925], [-748, 1900.2, 1922.9], [-740, 1898.3, 1920.4], [-731.5, 1896, 1917.8]];
  // the strip between the two roadways, south of 56th Street
  var MID = [[-890, 1936.5], [-868, 1936.7], [-852, 1935.7], [-844, 1935], [-836, 1934], [-828, 1932.5], [-820, 1930.5], [-812, 1928.5], [-804, 1926.7], [-796, 1924.7], [-780, 1920.5], [-764, 1916.2], [-748, 1912.2], [-731.5, 1907.4]];
  // the line between the two directions where they share one roadway (tools/streets/fdr.js prints it): a concrete barrier stands on it
  var LINE = [[-1279, 1944.4], [-1270, 1943.8], [-1250, 1943], [-1230, 1941.8], [-1210, 1942.2], [-1190, 1941.8], [-1170, 1942.3], [-1130, 1942.5], [-1110, 1943.3], [-1090, 1943.1], [-1070, 1942], [-1050, 1941.6], [-1030, 1940.8], [-1010, 1939.5], [-990, 1937.3], [-970, 1936.3], [-950, 1937.3], [-930, 1936.7], [-910, 1936.5], [-898, 1936.5]];
  function on(A, z, i) { for (var n = 0; n + 2 < A.length && z > A[n + 1][0]; n++); var a = A[n], b = A[n + 1], t = Math.max(0, Math.min(1, (z - a[0]) / (b[0] - a[0]))); return a[i] + (b[i] - a[i]) * t; }
  function W(z) { return on(EDGE, z, 1); } function E(z) { return on(EDGE, z, 2); }
  function lean(f, z) { return Math.atan2(f(z + 3) - f(z - 3), 6); }
  function cuts(a, b) { var o = [a]; EDGE.forEach(function (e) { if (e[0] > a + 0.5 && e[0] < b - 0.5) o.push(e[0]); }); o.push(b); return o; }
  // a house stands on the deck here (what the scan calls 58 m is 60 m of house in the tiles)
  function house(z) { return z > -884 && z < -854 || z > -801 && z < -777 || z > -761; }
  var TILES = [[-1088, -1024], [-1024, -896], [-896, -768], [-768, -731.5]];

  function slab(k, x, z, hx, hz, y0, y1, yaw, o) { k.solids.push(Object.assign({ x: x, z: z, hx: hx, hz: hz, y0: y0, y1: y1, yaw: yaw || 0, mat: 'stone' }, o)); }
  function strip(k, xa, xb, z0, z1, y, s, down) { var A = [[xa(z0), y, z0], [xb(z0), y, z0], [xb(z1), y, z1], [xa(z1), y, z1]]; if (down) A.reverse(); k.poly(A, s, { n: [0, down ? -1 : 1, 0] }); }
  function off(f, d) { return function (z) { return f(z) + d; }; }
  function side(k, f, z0, z1, y0, y1, s, out) { var a = [f(z0), z0], b = [f(z1), z1]; if (out > 0) k.quad([b[0], y0, b[1]], [a[0], y0, a[1]], [a[0], y1, a[1]], [b[0], y1, b[1]], s); else k.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], s); }
  function shell(z0, z1) { return function (k) {
    var C = cuts(z0, z1), i, z; barrier(k, z0, z1);
    for (i = 0; i + 1 < C.length; i++) { var a = C[i], b = C[i + 1], m = (a + b) / 2, w = (W(a) + W(b)) / 2, e = (E(a) + E(b)) / 2, yaw = Math.atan2(E(b) - E(a), b - a), yw = Math.atan2(W(b) - W(a), b - a), l = (b - a) / 2, gap = m > -1064 && m < -1046;
      strip(k, W, E, a, b, FOOT, 'fdDeck', true); strip(k, off(W, 0.35), off(E, -3.1), a, b, TOP, 'fdLawn'); strip(k, off(E, -3.1), off(E, -0.35), a, b, TOP + 0.02, 'fdPave');
      // the river side: a deep edge of concrete, a coping
      side(k, E, a, b, BEAM, TOP + 0.35, 'fdDeck', 1); side(k, off(E, -0.35), a, b, TOP, TOP + 0.35, 'fdDeck', -1); strip(k, off(E, -0.35), E, a, b, TOP + 0.35, 'fdDeck'); strip(k, off(E, -0.35), E, a, b, BEAM, 'fdDeck', true); side(k, off(E, -0.35), a, b, BEAM, FOOT, 'fdDeck', -1);
      side(k, W, a, b, BEAM, TOP + 0.35, 'fdDeck', -1); side(k, off(W, 0.35), a, b, TOP, TOP + 0.35, 'fdDeck', 1); strip(k, W, off(W, 0.35), a, b, TOP + 0.35, 'fdDeck');
      slab(k, (w + e) / 2, m, (e - w) / 2 + 0.2, l + 0.05, FOOT, TOP, 0, { deck: true, kind: 'deck' }); slab(k, e - 0.18, m, 0.18, l / Math.cos(yaw), BEAM, TOP + 1.25, yaw); if (Math.abs(m - STAIR) > 9) slab(k, w + 0.18, m, 0.18, l / Math.cos(yw), BEAM, TOP + 1.25, yw);
      if (a >= -1046) { side(k, W, a, b, 0, BEAM, 'fdWall', -1); side(k, off(W, 0.35), a, b, 0, FOOT, 'fdWall', 1); slab(k, w + 0.18, m, 0.18, l / Math.cos(yw), 0, BEAM, yw); } }
    // columns, each pair with its beam; between the two roadways a third
    for (z = Math.ceil(z0 / 8) * 8; z < z1; z += 8) { var x0 = W(z), x1 = E(z); if (z < END[0] + 3) z = z; k.box((x0 + x1) / 2, z, x1 - x0 - 0.5, 0.7, BEAM, FOOT, 'fdDeck', { plain: true, under: true, top: null });
      post(k, x1 - 0.42, z, lean(E, z)); if (z < -1046) { if (z < -1064) post(k, x0 + 0.42, z, lean(W, z)); } if (z >= -888) post(k, on(MID, z, 1), z, 0); }
    [[END[0], -1], [END[1], 1]].forEach(function (q) { if (q[0] < z0 || q[0] > z1) return; var x0 = W(q[0]), x1 = E(q[0]); if (q[1] < 0) k.wall(x1, q[0], x0, q[0], BEAM, TOP + 0.35, 'fdDeck', P0); else k.wall(x0, q[0], x1, q[0], BEAM, TOP + 0.35, 'fdDeck', P0); slab(k, (x0 + x1) / 2, q[0] - q[1] * 0.18, (x1 - x0) / 2, 0.18, BEAM, TOP + 1.25, 0); });
    // the stair up from the little park at the end of 57th Street
    if (STAIR > z0 && STAIR < z1) { var n = 36, run = 0.32, sx = W(STAIR), i2; for (i2 = 0; i2 < n; i2++) k.box(sx - run * (i2 + 0.5), STAIR, run, 3.2, 0, TOP - (TOP - 0.15) * i2 / n, 'fdStep', P0);
      [-1, 1].forEach(function (d) { k.face(d > 0 ? sx - n * run : sx, STAIR + d * 1.78, d > 0 ? sx : sx - n * run, STAIR + d * 1.78, 0, d > 0 ? [0, 0, n * run, 0, n * run, TOP + 0.35, 0, 0.5] : [0, 0, n * run, 0, n * run, 0.5, 0, TOP + 0.35], [], 'fdWall'); k.quad([sx - n * run, 0.5, STAIR + d * 1.78 + 0.18], [sx, TOP + 0.35, STAIR + d * 1.78 + 0.18], [sx, TOP + 0.35, STAIR + d * 1.78 - 0.18], [sx - n * run, 0.5, STAIR + d * 1.78 - 0.18], 'fdDeck', { n: [-0.45, 0.89, 0] }); slab(k, sx - n * run / 2, STAIR + d * 1.78, n * run / 2, 0.18, 0, TOP + 0.5, 0); });
      slab(k, sx - n * run / 2, STAIR, 1.6, n * run / 2, -0.3, TOP, Math.PI / 2, { ramp: [0.15, TOP], deck: true, kind: 'deck' }); slab(k, sx + 0.4, STAIR, 0.9, 1.6, FOOT, TOP, 0, { deck: true, kind: 'deck' }); }
  }; }
  function barrier(k, z0, z1) {
    z0 = Math.max(z0, LINE[0][0]); z1 = Math.min(z1, LINE[LINE.length - 1][0]); if (z1 <= z0) return; function m(z) { return on(LINE, z, 1); }
    var C = [z0], i; LINE.forEach(function (p) { if (p[0] > z0 + 0.5 && p[0] < z1 - 0.5) C.push(p[0]); }); C.push(z1);
    for (i = 0; i + 1 < C.length; i++) { var a = C[i], b = C[i + 1], P = [[0.3, 0], [0.26, 0.12], [0.12, 0.38], [0.08, 0.84]], j;
      for (j = 0; j < 3; j++) [-1, 1].forEach(function (d) { var A = [m(a) + d * P[j][0], P[j][1], a], B = [m(b) + d * P[j][0], P[j][1], b], B2 = [m(b) + d * P[j + 1][0], P[j + 1][1], b], A2 = [m(a) + d * P[j + 1][0], P[j + 1][1], a]; if (d > 0) k.quad(B, A, A2, B2, 'fdDeck'); else k.quad(A, B, B2, A2, 'fdDeck'); });
      strip(k, off(m, -0.08), off(m, 0.08), a, b, 0.84, 'fdDeck'); slab(k, (m(a) + m(b)) / 2, (a + b) / 2, 0.16, Math.hypot(m(b) - m(a), b - a) / 2, 0, 0.84, Math.atan2(m(b) - m(a), b - a)); }
    [[z0, -1], [z1, 1]].forEach(function (e) { if (e[0] !== LINE[0][0] && e[0] !== LINE[LINE.length - 1][0]) return; var x = m(e[0]); k.poly([[x - 0.3, 0, e[0]], [x + 0.3, 0, e[0]], [x + 0.08, 0.84, e[0]], [x - 0.08, 0.84, e[0]]], 'fdDeck', { n: [0, 0, e[1]] }); });
  }
  function post(k, x, z, yaw) { k.at(x, z, yaw); k.box(0, 0, 0.62, 1.05, 0, BEAM, 'fdDeck', { plain: true, top: null }); k.box(0, 0, 0.8, 1.7, BEAM - 0.45, BEAM, 'fdDeck', PU); k.at(); k.solid(x, z, 0.31, 0.52, 0, BEAM, yaw); }
  // from near: rails on the copings, tubes of light under the deck; and inside it what throws its shadow (only what is built for near does)
  function detail(z0, z1) { return function (k) {
    var C = cuts(z0, z1), i; for (i = 0; i + 1 < C.length; i++) { strip(k, off(W, 0.1), off(E, -0.1), C[i], C[i + 1], TOP - 0.2, 'fdDeck'); strip(k, off(W, 0.1), off(E, -0.1), C[i], C[i + 1], FOOT + 0.2, 'fdDeck', true); if (C[i] >= -1046) [-1, 1].forEach(function (d) { side(k, off(W, 0.17), C[i], C[i + 1], 0, TOP, 'fdDeck', d); }); }
    [[off(E, -0.18), 0], [off(W, 0.18), 1]].forEach(function (f) { var P = [], z; for (z = z0; z < z1 + 0.01; z += 4) P.push([f[0](z), 0, z]); [0.42, 0.95].forEach(function (h) { var run = []; P.forEach(function (p) { if (f[1] && Math.abs(p[2] - STAIR) < 3) { if (run.length > 1) k.tube(run, 0.03, 4, 'fdRail'); run = []; return; } run.push([p[0], TOP + h, p[2]]); }); if (run.length > 1) k.tube(run, 0.03, 4, 'fdRail'); });
      for (z = z0; z < z1; z += 0.5) if (!(f[1] && Math.abs(z - STAIR) < 3)) k.box(f[0](z), z, 0.022, 0.022, TOP + 0.35, TOP + 0.93, 'fdRail', { plain: true, top: null }); });
    lights(z0, z1, function (x, z) { k.box(x, z, 0.22, 2.4, FOOT - 0.12, FOOT - 0.02, 'fdTube', PU); });
  }; }
  function lights(z0, z1, f) { for (var z = Math.ceil(z0 / 16) * 16 + 4; z < z1; z += 16) (z >= -890 ? [0.27, 0.73] : [0.35, 0.7]).forEach(function (t) { f(W(z) + (E(z) - W(z)) * t, z); }); }

  TILES.forEach(function (t, i) { L.add('fdrDeck' + i, { x: i === 3 ? 1912 : 1937, z: (t[0] + t[1]) / 2, near: 170, local: true, shell: shell(t[0], t[1]), detail: detail(t[0], t[1]) }); });

  L.add('fdrWall', { x: 1942, z: -1184, near: 0, local: true, shell: function (k) { barrier(k, LINE[0][0], END[0]); } });
  // the last house of Sutton Square stands on the deck: the hand-made one would come down to the road, the ordinary one begins at the deck (lift in worker.js)
  // (the same with the bridges between two houses over 14th Street, Avenue D and 17th Street, which the City's list has as houses)
  var HANG = ['16 Sutton Square', 'E 14 St 2527', 'E 14 St 2538', 'E 17 St 1508'];
  function hang(o) { if (o.rows) for (var i = o.rows.length - 1; i >= 0; i--) if (HANG.indexOf(o.rows[i][0]) >= 0) { o.rows.splice(i, 1); o.cut.splice(i, 1); o.detail.splice(i, 1); } return !o.rows || o.rows.length > 0; }
  L.list.forEach(hang); var add = L.add; L.add = function (id, o) { if (hang(o)) return add.apply(this, arguments); };   // (some lists of houses come after this file)
  RP.City.cut('fdrStump', 1430, 5950, 3);   // a hut in the City's model as high as the elevated road near Old Slip: it stood through its lanes
  // the garden's trees: a tile's worth is planted with the tile
  var TREES = [], z, x, i, h = RP.Flora && RP.Flora.hash, kept = function (z) { return house(z) || house(z - 3) || house(z + 3) || z < -1045 && z > -1058; };
  if (h) for (z = END[0] + 5, i = 0; z < END[1] - 3; z += 8.5, i++) if (!kept(z) && Math.abs(z - STAIR) > 5) TREES.push([['cherry', 'locust', 'pear', 'elm'][Math.floor(h(z, 5, 1) * 4)], W(z) + 2.8 + (E(z) - W(z) - 8.4) * h(z, 3, 1), z + h(z, 4, 1) * 2, h(z, 7, 1) * 6, 4.6 + h(z, 9, 1) * 3.2]);
  // what the City counted there in its map stands in the road's way or would grow through the deck
  if (h) { for (z = END[0]; z <= END[1]; z++) { for (x = Math.floor(W(z)) - 1; x <= E(z) + 1; x++) RP.Flora.NOT[x + ',' + z] = 1; if (Math.abs(z - STAIR) < 4) for (x = 1913; x < 1930; x++) RP.Flora.NOT[x + ',' + z] = 1; } TREES.forEach(function (q) { delete RP.Flora.NOT[Math.round(q[1]) + ',' + Math.round(q[2])]; }); }
  if (RP.Props && h) {
    for (z = END[0] + 4; z < END[1]; z += 8) RP.Props.clear.push([(W(z) + E(z)) / 2, z, (E(z) - W(z)) / 2 + 0.5]); RP.Props.clear.push([1923, STAIR, 6]);
    RP.Props.more.push(function (t, S) {
      var a = Math.max(END[0], t.z0), b = Math.min(END[1], t.z0 + 256), z; if (t.x0 > 1940 || t.x0 + 256 < 1940 || a >= b) return;
      lights(a, b, function (x, z) { t.stLamps.push(x, FOOT - 0.3, z, 2); });
      for (z = Math.ceil(a / 1.2) * 1.2; z < b; z += 1.2) { if (kept(z)) continue; S.add('hedge', E(z) - 3.45, TOP, z, Math.PI / 2 + lean(E, z)); if (Math.abs(z - STAIR) > 3) S.add('hedge', W(z) + 0.75, TOP, z, Math.PI / 2 + lean(W, z)); }
      TREES.forEach(function (q, i) { if (q[2] < t.z0 || q[2] >= t.z0 + 256) return; RP.Flora.addTree(S, q[0], q[1], TOP - 0.02, q[2], q[3], q[4], 1, ''); if (i % 2) S.add('bench', E(q[2]) - 2.75, TOP + 0.02, q[2] + 3, Math.PI / 2 + lean(E, q[2])); });
    });
  }
})();
