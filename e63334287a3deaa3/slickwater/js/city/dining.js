/*
 * Restaurants with tables in the parking lane (RP.Dining): a wooden floor level with the sidewalk, a rail of planters towards the traffic
 * and round the ends, tables, and parasols or a light roof with bulbs. Where: assets/streets/dining.json (tools/streets/dining.py), from the
 * City's list of licences; how each one looks is our own.
 *
 *   RP.Dining.tile(t)       before anybody else looks at a tile: nobody parks where the tables are
 *   RP.Dining.put(t, add)   for props.js: stands them there
 *   RP.Dining.walk(t)       the licensed places on the sidewalk, for who dresses the shops: [{ x, z (building line), yaw (out to the street), w: width of the sidewalk, n: length }]
 */
(function () {
  'use strict';
  var D = RP.Dining = {}, by = {}, G = RP.Furniture.geo, S = RP.Shape, P = RP.Pool, hh, OUT = 2.3, LONG = 3, TILE = 256;
  D.load = function () {
    return fetch('assets/streets/dining.json?v=3').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (d) {
      for (var i = 0; i < d.P.length; i += 6) { var q = d.P.slice(i, i + 6), o = { x: q[0] / 10, z: q[1] / 10, yaw: q[2] * Math.PI / 180, road: q[3] === 1, w: q[4] / 10, n: q[5] / 10 }, k = Math.floor(o.x / TILE) + '_' + Math.floor(o.z / TILE); (by[k] = by[k] || []).push(o); }
    }).catch(function (e) { console.warn('Dining: no tables in the street (' + e.message + ')'); });
  };
  function round(t) { var o = [], i, j; for (i = -1; i < 2; i++) for (j = -1; j < 2; j++) o = o.concat(by[(t.x0 / TILE + i) + '_' + (t.z0 / TILE + j)] || []); return o.filter(function (q) { return q.road; }); }
  D.walk = function (t) { return (by[t.x0 / TILE + '_' + t.z0 / TILE] || []).filter(function (q) { return !q.road; }); };

  // ------------------------------------------------------------------ the models. +z is the traffic, z 0 the curb, y 0 the road
  var WOOD = [0.30, 0.19, 0.11], COL = [[0.03, 0.10, 0.07], [0.34, 0.21, 0.12], [0.035, 0.04, 0.045]], SHADE = [[0.72, 0.68, 0.58], [0.45, 0.05, 0.03], [0.05, 0.13, 0.25]];
  D.models = [0, 1, 2, 3, 4].map(function (k) { return ['deck' + k, 'deck', k, [11, 34, 150], 2.2, 1.2, 1]; }).concat([['deckrail', 'deckrail', 0, [30, 60, 170], 1.6, 0.5, 1], ['deckend', 'deckend', 0, [30, 60, 170], 1.3, 0.5, 1]]);
  function shade(g, x, z, l, c) {
    var n = 8, i, r = 1.12; S.tube(g, [[x, 0.15, z], [x, 2.62, z]], 0.022, l ? 3 : 6, WOOD, 'wood');
    for (i = 0; i < n; i++) { var a = i / n * 6.2832, b = (i + 1) / n * 6.2832, m = (a + b) / 2, q = [[x, 2.62, z], [x + Math.sin(a) * r, 2.24, z + Math.cos(a) * r], [x + Math.sin(b) * r, 2.24, z + Math.cos(b) * r]], v = function (p, s, u) { return g.v(p[0], p[1], p[2], Math.sin(m) * 0.32 * s, 0.94 * s, Math.cos(m) * 0.32 * s, u, 1, 0, 0, P.LAYER.film, 'dull'); }, d = [c[0] * 0.5, c[1] * 0.5, c[2] * 0.5]; g.t(v(q[0], 1, c), v(q[1], 1, c), v(q[2], 1, c)); g.t(v(q[0], -1, d), v(q[2], -1, d), v(q[1], -1, d)); }
  }
  RP.Furniture.make.deck = function (k) {   // (3 and 4: 0 and 2 at night, their parasol tied up)
    var shut = k > 2; if (shut) k = k === 3 ? 0 : 2;
    return G.lv(3, function (g, l) {
      var i, c = COL[k], n = l ? 1 : 15; for (i = 0; i < n; i++) { var w = OUT / n, s = l ? 1 : 0.86 + (i * 7 % 5) * 0.07; G.box(g, 0, 0.1, w * (i + 0.5), LONG, 0.05, w - (l ? 0 : 0.012), [WOOD[0] * s, WOOD[1] * s, WOOD[2] * s], 'wood', { skip: 'b' }); }
      G.box(g, 0, 0, OUT / 2, LONG, 0.1, OUT - 0.06, [0.02, 0.02, 0.02], 'dark', { skip: 'bt' });
      [-0.75, 0.75].forEach(function (x) {
        G.box(g, x, 0.87, 0.95, 0.62, 0.03, 0.7, k === 1 ? [0.62, 0.6, 0.56] : [0.36, 0.23, 0.13], 'wood'); G.box(g, x, 0.15, 0.95, 0.06, 0.72, 0.06, G.IRON, 'paint', { skip: 'bt' });
        if (l < 2) G.box(g, x, 0.15, 0.95, 0.4, 0.02, 0.4, G.IRON, 'paint', { skip: 'b' });
        if (l > 1) return; if (!l) { S.lathe(g, x + 0.1, 0.95, [[0.03, 0.9], [0.035, 0.98], [0.001, 0.98]], 6, [0.7, 0.35, 0.08], 'lamp'); [-0.2, 0.2].forEach(function (z) { S.lathe(g, x, 0.95 + z, [[0.1, 0.915], [0.06, 0.903], [0.001, 0.903]], 10, [0.8, 0.8, 0.78], 'gloss'); }); }
      });
      if (l < 2) [-1.27, -0.23, 0.23, 1.27].forEach(function (x, j) { var v0 = g.k, v; G.chair(g, l, x, 0.95, j % 2 ? -Math.PI / 2 : Math.PI / 2, COL[(k + 2) % 3]); for (v = v0; v < g.k; v++) g.d[v * 15 + 1] += 0.15; });
      if (k === 1) {
        [[-1.44, 0.12], [1.44, 0.12], [-1.44, 2.2], [1.44, 2.2]].forEach(function (p) { G.box(g, p[0], 0.15, p[1], 0.09, p[1] < 1 ? 2.62 : 2.4, 0.09, c, 'wood', { skip: 'b' }); });
        [[0.12, 2.68], [2.2, 2.46]].forEach(function (p) { G.box(g, 0, p[1], p[0], LONG, 0.12, 0.07, c, 'wood'); });
        var u = [0.66, 0.63, 0.55], v = function (x, y, z, s) { return g.v(x, y, z, 0, 0.995 * s, 0.1 * s, s > 0 ? u : [0.4, 0.37, 0.3], 1, 0, 0, P.LAYER.film, 'dull'); }; g.q(v(-1.5, 2.6, 2.36, 1), v(1.5, 2.6, 2.36, 1), v(1.5, 2.84, 0, 1), v(-1.5, 2.84, 0, 1)); g.q(v(-1.5, 2.78, 0, -1), v(1.5, 2.78, 0, -1), v(1.5, 2.55, 2.36, -1), v(-1.5, 2.55, 2.36, -1));
        if (l < 2) for (i = 0; i < 6; i++) S.box(g, -1.25 + i * 0.5, 2.4 - (i % 2 ? 0.03 : 0), 2.14, 0.028, 0.036, 0.028, [1, 0.62, 0.28], 'lamp');
      } else if (shut) RP.Carts.tied(g, l, 0, 0.95, SHADE[k], SHADE[k], 1.5, 2.66); else shade(g, 0, 0.95, l, SHADE[k]);
    });
  };
  // the trough towards the traffic, and across an end: planks, earth, a white and red strip where a driver looks
  function trough(g, l, w, d, turn) {
    var b = function (x, y, z, sx, sy, sz, c, m, o) { if (turn) G.box(g, z, y, x, sz, sy, sx, c, m, o); else G.box(g, x, y, z, sx, sy, sz, c, m, o); }, i, c = [0.55, 0.55, 0.55];
    if (l) b(0, 0, 0, w, 0.82, d, c, 'wood', { skip: 'b' }); else { for (i = 0; i < 5; i++) b(0, 0.02 + i * 0.16, 0, w, 0.148, d, [c[0] * (0.9 + i % 3 * 0.08), c[1] * (0.9 + i % 3 * 0.08), c[2] * (0.9 + i % 3 * 0.08)], 'wood', { skip: 'b' }); b(0, 0.8, 0, w - 0.06, 0.012, d - 0.06, [0.05, 0.036, 0.026], 'dark', { skip: 'b' }); }
  }
  RP.Furniture.make.deckrail = function () { return G.lv(3, function (g, l) { trough(g, l, LONG, 0.32, false); }); };
  RP.Furniture.make.deckend = function () { return G.lv(3, function (g, l) { trough(g, l, 2.54, 0.32, true); for (var i = 0; i < (l > 1 ? 1 : 5); i++) G.box(g, 0.165, l > 1 ? 0.1 : 0.1 + i * 0.13, 1.12, 0.01, l > 1 ? 0.65 : 0.13, 0.2, i % 2 ? [1.3, 0.12, 0.06] : [1.6, 1.6, 1.55], 'paint'); }); };

  // ------------------------------------------------------------------ where they go
  D.tile = function (t) {
    var A = t.props && t.props[3], L = round(t), o = [], i, j; if (!A || !L.length) return;
    for (i = 0; i < A.length; i += 6) { var x = A[i], z = A[i + 2]; if (!L.some(function (q) { var dx = x - q.x, dz = z - q.z, s = Math.sin(q.yaw), c = Math.cos(q.yaw), f = dx * s + dz * c, r = Math.abs(dx * c - dz * s); return f > -1.5 && f < 4.5 && r < q.n / 2 + 3.4; })) for (j = 0; j < 6; j++) o.push(A[i + j]); }
    t.props[3] = new Float32Array(o);
  };
  D.put = function (t, add) {
    hh = hh || RP.Flora.hash; var H = t.props[1] || [], W = t.props[6] || [];
    (by[t.x0 / TILE + '_' + t.z0 / TILE] || []).forEach(function (q) {
      if (!q.road) return; var s = Math.sin(q.yaw), c = Math.cos(q.yaw), a = [-1, 0, 1], k = Math.floor(hh(q.x, q.z, 3) * 3), T = P.tint.apply(null, [[0.09, 0.21, 0.155], [1.0, 0.62, 0.36], [0.12, 0.13, 0.15]][k]);
      // a hydrant or a bus stop has to stay free: the part beside it is left out
      a = a.filter(function (m) { var x = q.x + c * m * LONG, z = q.z - s * m * LONG, i; for (i = 0; i < H.length; i += 6) if (Math.hypot(H[i] - x, H[i + 2] - z) < 4) return false; for (i = 0; i < W.length; i += 6) if (Math.hypot(W[i] - x, W[i + 2] - z) < 14) return false; return RP.City.kind(x + s * 1.2, z + c * 1.2) === 0 && RP.City.kind(x + s * 2.1, z + c * 2.1) === 0; });
      if (a.length === 2 && a[0] === -1 && a[1] === 1) a = [1]; if (a.length < 2) return;
      a.forEach(function (m) {
        var x = q.x + c * m * LONG, z = q.z - s * m * LONG, i; add('deck' + k, x, 0, z, q.yaw); add('deckrail', x + s * 2.42, 0, z + c * 2.42, q.yaw, 1, 1, T);
        for (i = 0; i < 4; i++) { var e = -1.1 + i * 0.74, n = hh(x, z, 20 + i); add(n < 0.45 ? 'box' : n < 0.7 ? 'bush' : ['bedPink', 'bedWhite', 'bedRed'][Math.floor(hh(q.x, q.z, 5) * 3)], x + s * 2.42 + c * e, 0.76, z + c * 2.42 - s * e, n * 6, 0.42 + n * 0.12); }
      });
      [[a[0], -1], [a[a.length - 1], 1]].forEach(function (e) { var m = e[0] * LONG + e[1] * 1.66, x = q.x + c * m + s * 1.31, z = q.z - s * m + c * 1.31; add('deckend', x, 0, z, q.yaw + (e[1] < 0 ? Math.PI : 0), 1, 1, T); for (var i = -1; i < 2; i++) add('box', x + s * i * 0.62, 0.76, z + c * i * 0.62, i, 0.42); });
    });
  };
})();
