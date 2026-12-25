/*
 * Parks (RP.Park): the woods of Central Park and the trees of every square, yard and housing lawn; ferns, shrubs and weeds under them,
 * outcrops of schist, the parks' own lamps and benches, and blades of grass round you.
 *
 *   K.wood(x, z)     how thick the trees stand there, 0 open lawn to 1 the Ramble. The one place to change where the woods are
 *   K.OFF            [x0, z0, x1, z1] each: places somebody else plants (parks.js). Nothing of ours stands there but the blades of grass.
 *                    Add to it as the file loads, before the first tile comes in
 *   K.PLANT          [kind, x, z, height] each: single trees where a place needs them just so (two rows beside a flight of steps). The same rule:
 *                    a building that must be seen keeps the lawn before it in OFF and puts its own trees here, in js/city/landmarks/*.js
 *   K.trees(t, S)    called by trees.js with a tile and its set of trees
 *   The rest of a tile comes a little at a time (K.MS milliseconds a frame), the nearest tile first; solid boxes with 'near' and 'far'.
 *   Grass: one draw of a square of cells that travels with you; the graphics card places every blade from its cell's own number and a
 *   small picture of where the ground is lawn, so nothing is ever moved by the processor. None on Low.
 */
(function () {
  'use strict';
  var T = THREE, P = RP.Pool, F = RP.Flora, S = RP.Shape, M = RP.M, L = P.LAYER, Geo = P.Geo, TAU = Math.PI * 2, K = RP.Park = { MS: 1, OFF: [], PLANT: [] }, hh = F.hash;
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function smooth(a, b, v) { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }
  function vn(x, z, k) { var i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return (hh(i, j, k) * (1 - u) + hh(i + 1, j, k) * u) * (1 - v) + (hh(i, j + 1, k) * (1 - u) + hh(i + 1, j + 1, k) * u) * v; }

  // ------------------------------------------------------------------ where the woods are
  // open lawns [x, z, half width, half length] and thickets [x, z, radius]
  var LAWN = [[36, -1773, 135, 105], [130, -3078, 95, 125], [60, -4180, 150, 120]], THICK = [[110, -2560, 190], [-60, -4900, 230], [330, -1330, 90]];
  function inCP(x, z) { return x > -520 && x < 540 && z < -1130 && z > -5230; }
  K.wood = function (x, z) {
    if (!inCP(x, z)) return 0.6; var w = 0.12 + 1.15 * smooth(0.3, 0.72, vn(x / 62, z / 62, 71) * 0.65 + vn(x / 23, z / 23, 72) * 0.35), i, q, d;
    for (i = 0; i < THICK.length; i++) { q = THICK[i]; d = Math.hypot(x - q[0], z - q[1]) / q[2]; w += 0.6 * (1 - smooth(0.6, 1.1, d)); }
    for (i = 0; i < LAWN.length; i++) { q = LAWN[i]; d = Math.hypot((x - q[0]) / q[2], (z - q[1]) / q[3]); w *= smooth(0.95, 1.12, d); }
    return clamp(w, 0, 1);
  };
  // the ground, by the tile in hand alone (its neighbours may not be there yet, and things must stand the same every time)
  var TT = null; function kd(x, z) { var t = TT; return t.kinds[clamp(Math.floor((z - t.z0) * 2), 0, 511) * 512 + clamp(Math.floor((x - t.x0) * 2), 0, 511)]; }
  function lawnAt(x, z) { return kd(x, z) === 4; }
  function grass(x, z) { var t = TT; return x >= t.x0 && z >= t.z0 && x < t.x0 + 256 && z < t.z0 + 256 && lawnAt(x, z) && !off(x, z); }   // (and inside the tile)
  function off(x, z) { for (var i = 0; i < K.OFF.length; i++) { var o = K.OFF[i]; if (x > o[0] && x < o[2] && z > o[1] && z < o[3]) return true; } return false; }
  function round(x, z, r, n) { for (var a = 0; a < n; a++) if (!lawnAt(x + Math.sin(a * TAU / n) * r, z + Math.cos(a * TAU / n) * r)) return false; return true; }
  function doors(t) { var o = [], k; for (k in RP.PLACES || {}) { var p = RP.PLACES[k], d = p.door || [p.x, p.z]; if (d[0] > t.x0 - 6 && d[0] < t.x0 + 262 && d[1] > t.z0 - 6 && d[1] < t.z0 + 262) o.push(d); } return o; }
  var MIX = [['oak', 0.27], ['elm', 0.45], ['plane', 0.60], ['pear', 0.72], ['locust', 0.84], ['cherry', 0.93], ['ginkgo', 1]];
  // outcrops, found first, so that everything else keeps off them: [x, z, yaw, scale, height scale, which]
  function rocks(t) {
    var i, j; t.pkRocks = []; for (j = 0; j < 5; j++) for (i = 0; i < 5; i++) {
      var X = t.x0 + i * 51.2, Z = t.z0 + j * 51.2; if (hh(X, Z, 73) > 0.42) continue; var x = X + 5 + hh(X, Z, 74) * 41, z = Z + 5 + hh(X, Z, 75) * 41, s = 0.6 + Math.pow(hh(X, Z, 76), 2) * 1.7;
      if (inCP(x, z) && K.wood(x, z) > 0.2 && grass(x, z) && round(x, z, 3.4 * s, 10)) t.pkRocks.push([x, z, 0.4 + hh(X, Z, 77) * 0.7, s, s * (0.8 + 0.5 * hh(X, Z, 79)), Math.floor(hh(X, Z, 78) * 2.99)]);
    }
  }
  function onRock(t, x, z, m) { for (var i = 0; t.pkRocks && i < t.pkRocks.length; i++) { var r = t.pkRocks[i], c = Math.cos(r[2]), s = Math.sin(r[2]), a = x - r[0], b = z - r[1]; if (Math.hypot((a * c - b * s) / (3 * r[3] + m), (a * s + b * c) / (2.15 * r[3] + m)) < 1) return true; } return false; }
  K.trees = function (t, S) {
    var i, j, k, D = doors(t), c = 8; TT = t; rocks(t);
    for (j = 0; j < 32; j++) for (i = 0; i < 32; i++) {
      var X = t.x0 + i * c, Z = t.z0 + j * c, x = X + 0.6 + hh(X, Z, 81) * 6.8, z = Z + 0.6 + hh(X, Z, 82) * 6.8; if (t.real && z > -1132 || !grass(x, z)) continue;   // (where the real trees are known nobody else plants)
      var w = K.wood(x, z); if (onRock(t, x, z, 0.5)) continue; if (hh(X, Z, 83) > w * 0.92 || !round(x, z, 1.7, 6)) continue;
      // ball fields stay clear
      var ball = false; for (k = 0; k < 8 && !ball; k++) { var q = kd(x + Math.sin(k * 0.785) * 24, z + Math.cos(k * 0.785) * 24); if (q === 11 || q === 10) ball = true; } if (ball) continue;
      for (k = 0; k < D.length; k++) if (Math.hypot(D[k][0] - x, D[k][1] - z) < 5) { ball = true; break; } if (ball) continue;
      var r = hh(X, Z, 84), n = 0; while (r > MIX[n][1]) n++; var nm = MIX[n][0], Kd = F.KIND[nm], a = hh(X, Z, 85), H = Kd.H * (a < 0.22 ? 0.4 + a : 0.74 + 0.42 * a);
      F.addTree(S, nm, x, 0.13, z, hh(X, Z, 86) * TAU, H, 0.94, 'w');
    }
    K.PLANT.forEach(function (p) { if (Math.floor(p[1] / 256) === t.tx && Math.floor(p[2] / 256) === t.tz) F.addTree(S, p[0], p[1], p[4] || 0.2, p[2], hh(p[1], p[2], 87) * TAU, p[3], 1, 'w'); });
  };

  // ------------------------------------------------------------------ models
  var GRN = { lo: [0.42, 0.46, 0.36], hi: [1.15, 1.2, 0.9] }, IRON = [0.02, 0.026, 0.023];
  // an outcrop: a low whaleback of grey schist, steep on one side, split along its layers
  function rock(seed) {
    return [[34, 26], [14, 10], [6, 4]].map(function (q) {
      var g = new Geo(), n = q[0], m = q[1], i, j, id = [], H = [], ly = P.SCAN + (RP.Scans.id.stone != null ? RP.Scans.id.stone : 0);
      function h(u, v) { var r = Math.hypot(u, v), e = 1 - smooth(0.55 + 0.3 * vn(u * 2 + 9, v * 2 + seed, 91), 1.0, r); var a = vn(u * 2.1 + seed, v * 2.1, 92) * 0.8 + vn(u * 5 + seed, v * 1.6, 93) * 0.45, s = (a + u * 0.32 + 0.25) * 4.5, f = Math.floor(s); return e * (f + 0.25 * (s - f) + 0.75 * smooth(0.66, 0.9, s - f)) / 4.5 * 1.15 - 0.12 * (1 - e); }
      for (j = 0; j <= m; j++) for (i = 0; i <= n; i++) { var u = i / n * 2 - 1, v = j / m * 2 - 1; H.push([u * 3.2, h(u, v) * 1.05, v * 2.3]); }
      // the picture follows the surface: how far along it each point lies, both ways
      function run(i, j, di, dj) { var l = 0; while (i > 0 && di || j > 0 && dj) { var a = P3(i, j), b = P3(i - di, j - dj); l += Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); i -= di; j -= dj; } return l; }
      function P3(i, j) { return H[clamp(j, 0, m) * (n + 1) + clamp(i, 0, n)]; }
      for (j = 0; j <= m; j++) for (i = 0; i <= n; i++) {
        var p = P3(i, j), a = P3(i - 1, j), b = P3(i + 1, j), c = P3(i, j - 1), d = P3(i, j + 1), sx = (b[1] - a[1]) / Math.max(0.01, b[0] - a[0]), sz = (d[1] - c[1]) / Math.max(0.01, d[2] - c[2]), k = (0.72 + 0.25 * vn(p[0] * 1.7, p[2] * 1.7 + seed, 94) + 0.3 * vn(p[0] * 0.5, p[2] * 5 + p[1] * 6 + seed, 97)) * (1 - 0.5 * smooth(0.7, 1.8, Math.hypot(sx, sz))), moss = clamp(0.7 - p[1] * 1.2, 0, 0.45) * vn(p[0], p[2], 95) * 1.6;
        id.push(g.v(p[0], p[1], p[2], -sx, 1, -sz, [0.185 * (1 - moss) + 0.07 * moss, 0.175 * (1 - moss) + 0.095 * moss, 0.152 * (1 - moss) + 0.035 * moss], k, run(i, j, 1, 0) * 0.42, run(i, j, 0, 1) * 0.42, ly, 'stone'));
      }
      for (j = 0; j < m; j++) for (i = 0; i < n; i++) { var A = j * (n + 1) + i; g.q(id[A + n + 1], id[A + n + 2], id[A + 1], id[A]); } return [[P.hard, g]];
    });
  }
  // the parks' lamp: a slim fluted post, 3.6 m, with an acorn of a lantern
  function lamp() {
    return [0, 1, 2].map(function (l) {
      var g = new Geo(), n = l ? (l > 1 ? 4 : 6) : 12; S.lathe(g, 0, 0, l > 1 ? [[0.13, 0], [0.05, 0.8], [0.045, 2.85]] : [[0.19, 0], [0.19, 0.12], [0.14, 0.2], [0.13, 0.55], [0.085, 0.68], [0.06, 0.95], [0.046, 2.6], [0.075, 2.66], [0.05, 2.74], [0.11, 2.86]], n, IRON, 'paint');
      S.lathe(g, 0, 0, l > 1 ? [[0.09, 2.86], [0.2, 3.1], [0.12, 3.42]] : [[0.1, 2.86], [0.17, 2.98], [0.2, 3.12], [0.19, 3.26], [0.13, 3.4]], n, [1, 0.86, 0.62], 'lamp', null, 1, { smooth: true }); S.lathe(g, 0, 0, [[0.2, 3.37], [0.15, 3.47], [0.05, 3.55], [0.02, 3.66], [0.0001, 3.68]], n, IRON, 'paint'); return [[P.hard, g]];
    });
  }
  function fan(seed, o, a, b) { return [a, b].map(function (n) { var g = new Geo(); F.fan(g, M.rng(seed), Object.assign({}, o, { n: n })); return [[P.leaf, g]]; }); }
  // last year's leaves under the trees, lying in a ragged drift
  function litter() {
    return [22, 9].map(function (n) {
      var g = new Geo(), R = M.rng(104), i, k; for (i = 0; i < n; i++) {
        var a = R() * TAU, r = 1.7 * Math.sqrt(R()), t = R() * TAU, s = (n > 9 ? 0.34 : 0.5) * (0.8 + 0.5 * R()), id = [], c = [[0.75, 0.50, 0.42], [0.95, 0.62, 0.45], [0.55, 0.40, 0.36]][Math.floor(R() * 3)], x = Math.sin(a) * r, z = Math.cos(a) * r, u = R() * 0.03;
        for (k = 0; k < 4; k++) { var e = k === 1 || k === 2 ? 1 : -1, f = k > 1 ? 1 : -1; id.push(g.v(x + (Math.cos(t) * e + Math.sin(t) * f) * s, 0.012 + u + (e * f > 0 ? 0.03 : 0), z + (Math.cos(t) * f - Math.sin(t) * e) * s, 0, 1, 0, c, 0.8 + 0.4 * R(), 0.5 + e * 0.49, 0.5 + f * 0.49, L[i % 3 ? 'oak' : 'plane'], 'leaf', 0, 0)); }
        g.q(id[3], id[2], id[1], id[0]);
      } return [[P.leaf, g]];
    });
  }
  K.jobs = function () {
    var q = RP.R.qname, k = q === 'high' ? 1.4 : q === 'low' ? 0.5 : 1, D = function (l) { return l.map(function (v) { return v * k; }); }, c = q === 'low' ? -1 : 1;
    return [function () { [3, 17, 41].forEach(function (s, i) { P.model('rock' + i, { levels: rock(s), lines: D([22, 60, 240]), rad: 3.9, cy: 0.6, cast: c }); }); },
      function () { P.model('parklamp', { levels: lamp(), lines: D([14, 45, 190]), rad: 1.9, cy: 1.8, cast: c }); P.model('litter', { levels: litter(), lines: D([16, 46]), rad: 1.9, cy: 0, cast: -1 }); },
      function () {
        P.model('fern', { levels: fan(101, { cell: 'fern', w: 0.17, h: 0.62, out: 1.0, r: 0.06, lo: GRN.lo, hi: GRN.hi }, 9, 4), lines: D([13, 42]), rad: 0.7, cy: 0.25, cast: -1 });
        P.model('weed', { levels: fan(102, { cell: 'herb', w: 0.2, h: 0.48, out: 0.45, r: 0.16, lo: GRN.lo, hi: GRN.hi }, 6, 3), lines: D([12, 38]), rad: 0.5, cy: 0.2, cast: -1 });
        P.model('tall', { levels: fan(103, { cell: 'straw', w: 0.22, h: 0.75, out: 0.35, r: 0.2, lo: [0.5, 0.5, 0.4], hi: [1.15, 1.1, 0.8] }, 7, 3), lines: D([13, 44]), rad: 0.6, cy: 0.35, cast: -1 });
      }].concat([function () {
        // the trees again, for the woods: the same shapes, giving way to simpler ones sooner (there are so many)
        P.models.slice().forEach(function (m) { if (!/^(oak|elm|plane|pear|locust|cherry|ginkgo)1?$/.test(m.name)) return; var o = Object.create(m); o.name = m.name + 'w'; o.woods = true; if (o.wide >= 0) o.wide = m.lv.length - 1; o.lines = m.lines.map(function (v, i) { return i === m.lines.length - 1 ? v * P.WOODS : v * (q === 'high' ? 0.62 : i < 2 ? 0.40 : 0.46); }); if (q !== 'high' && o.cast >= 0) o.cast = m.lv.length - 1;   /* (a wood's shadow is one shade: its simplest crowns will do) */ P.id[o.name] = P.models.length; P.models.push(o); });
      }]);
  };

  // ------------------------------------------------------------------ under the trees, along the paths: tile by tile
  var jobs = [];
  function tile(t) {
    var i, n = 0; TT = t; for (i = 0; i < t.kinds.length; i += 97) if (t.kinds[i] === 4) n++; if (n < 12) return; jobs.push({ t: t, i: 0, S: P.set(), L: [] });
    // lamps now: the Light part reads t.stLamps
    var l = [], c = 24, a, b, j, k; t.pkLamp = []; if (t.x0 > -780 && t.x0 < 800 && t.z0 < -1100 && t.z0 > -5500 || n > 300) for (b = 0; b * c < 256; b++) for (a = 0; a * c < 256; a++) { var X = t.x0 + a * c, Z = t.z0 + b * c; for (k = 0; k < 36; k++) { var x = X + hh(X + k, Z, 41) * c, z = Z + hh(X, Z + k, 42) * c, y = edge(x, z, 1.0); if (y == null || onRock(t, x, z, 0.3) || t.pkLamp.some(function (o) { return Math.hypot(o[0] - x, o[1] - z) < 15; })) continue; t.pkLamp.push([x, z, y]); l.push(x, 3.25, z, 2); break; } }
    if (l.length) { var o = t.stLamps || new Float32Array(0), q = new Float32Array(o.length + l.length); q.set(o); q.set(l, o.length); t.stLamps = q; }
  }
  // a point of lawn just off a path: which way the path lies, or null
  function edge(x, z, d) { if (!grass(x, z)) return null; var sx = 0, sz = 0, n = 0; for (var a = 0; a < 8; a++) { var s = Math.sin(a * 0.785), c = Math.cos(a * 0.785), k = kd(x + s * d, z + c * d); if (k === 5) { sx += s; sz += c; n++; } else if (k !== 4) return null; } return n > 0 && n < 6 ? Math.atan2(sx, sz) : null; }
  function solid(j, x, z, hx, hz, y1, yaw, mat) { j.L.push({ x: x, z: z, hx: hx, hz: hz, y0: 0, y1: y1, yaw: yaw, mat: mat, kind: 'street', cover: y1 > 1 && hx > 0.4 }); }
  function row(j) {   // a strip of the tile, 4 m deep
    var t = TT = j.t, S = j.S, r = j.i, i, X, Z = t.z0 + r * 4, x, z, y, k, w;
    for (i = 0; i < 64; i++) {
      X = t.x0 + i * 4; x = X + hh(X, Z, 51) * 4; z = Z + hh(X, Z, 52) * 4; if (!grass(x, z)) continue; w = K.wood(x, z); if (onRock(t, x, z, 0.2)) continue; var cp = inCP(x, z), q = hh(X, Z, 53);
      if (cp && w > 0.45 && q < (w - 0.25) * 1.3 && round(x, z, 0.9, 4)) {
        if (hh(X, Z, 50) < 0.92 && round(x, z, 2.4, 6)) S.add('litter', x, 0.15, z, q * 40, 1.15 + hh(X, Z, 49) * 0.6, 1);
        var f = hh(X, Z, 54), n = f < 0.3 ? 1 : 2; for (k = 0; k < n; k++) { var a = x + (hh(X, Z, 55 + k) - 0.5) * 3, b = z + (hh(X, Z, 58 + k) - 0.5) * 3, s = 0.7 + hh(X, Z, 61 + k) * 0.6; if (!grass(a, b) || onRock(t, a, b, 0.2) || !round(a, b, 0.6, 5)) continue; S.add(f < 0.3 ? 'bush' : f < 0.6 ? 'fern' : f < 0.85 ? 'weed' : 'tall', a, 0.14, b, q * 60 + k * 2, f < 0.3 ? s * 0.95 : s * 1.1, null, P.tint(0.85 + 0.3 * hh(X, Z, 64), 0.9 + 0.15 * hh(X, Z, 65), 0.8)); }
      } else if (cp && w > 0.15 && q > 0.93) S.add(q > 0.965 ? 'tall' : 'weed', x, 0.14, z, q * 90, 0.8);
      if ((i & 3) === 0 && (r & 3) === 0 && hh(X, Z, 70) < (cp ? 0.42 : 0.24)) for (k = 0; k < 10; k++) { x = X + hh(X + k, Z, 71) * 16; z = Z + hh(X, Z + k, 72) * 16; y = edge(x, z, 0.75); if (y == null || onRock(t, x, z, 1) || !round(x - Math.sin(y) * 0.5, z - Math.cos(y) * 0.5, 0.4, 4)) continue; S.add('parkbench', x, 0.15, z, y); solid(j, x, z, 1.15, 0.28, 0.6, y, 'wood'); break; }
    }
  }
  function near(t) { if (t.pkBoxes || !t.pkSolid) return; t.pkBoxes = t.pkSolid.map(function (b) { return RP.W.addBox(Object.assign({}, b)); }); }
  function far(t) { if (t.pkBoxes) RP.W.drop(t.pkBoxes); t.pkBoxes = null; }
  function drop(t) { far(t); t.pkSolid = null; jobs = jobs.filter(function (j) { return j.t !== t; }); P.drop('park ' + t.k); }
  K.busy = function () { return jobs.length; };
  K.work = function (ms) {
    if (!jobs.length) return; var end = performance.now() + ms, e = P.eyeU.value, best = 0, bd = 1e18, i; for (i = 0; i < jobs.length; i++) { var t = jobs[i].t, d = Math.pow(t.x0 + 128 - e.x, 2) + Math.pow(t.z0 + 128 - e.z, 2) - (jobs[i].i ? 3e4 : 0); if (d < bd) { bd = d; best = i; } }
    var j = jobs[best]; while (j.i < 64) { row(j); j.i++; if (performance.now() > end) return; }
    j.t.pkLamp.forEach(function (l) { j.S.add('parklamp', l[0], 0.15, l[1], l[2]); solid(j, l[0], l[1], 0.12, 0.12, 2.9, 0, 'metal'); });
    (j.t.pkRocks || []).forEach(function (r) { j.S.add('rock' + r[5], r[0], 0.1, r[1], r[2], r[3], r[4]); solid(j, r[0], r[1], 2.0 * r[3], 1.35 * r[3], 0.7 * r[3], r[2], 'stone'); });
    jobs.splice(best, 1); if (j.S.n) P.put('park ' + j.t.k, j.S); j.t.pkSolid = j.L; if (j.t.near) near(j.t);
  };

  // ------------------------------------------------------------------ blades of grass
  var G = K.grass = { on: false, mesh: null }, MN = 128, MC = 0.5, mask, mx = 1e9, mz = 1e9, any = false, U = { uO: { value: new T.Vector4() }, uE: { value: new T.Vector4() }, uM: { value: null }, uMO: { value: new T.Vector2() }, uWind: RP.windU, uHero: { value: new T.Vector3(0, -99, 0) } };
  function lawn() {
    var q = RP.R.qname; if (q === 'low' || RP.Grass) return;   /* (city/grass.js mows the lawns now) */ var c = 0.16, n = q === 'high' ? 230 : 150, g = new T.InstancedBufferGeometry(), v = [], i, id = new Float32Array(n * n);
    for (i = 0; i < 3; i++) v.push(-1, 0, i, 1, 0, i, 0, 1, i); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(new Float32Array(27), 3)); for (i = 0; i < n * n; i++) id[i] = i; g.setAttribute('aI', new T.InstancedBufferAttribute(id, 1)); g.instanceCount = n * n;
    mask = new T.DataTexture(new Uint8Array(MN * MN), MN, MN, T.RedFormat); mask.minFilter = mask.magFilter = T.LinearFilter; mask.wrapS = mask.wrapT = T.ClampToEdgeWrapping; mask.unpackAlignment = 1; mask.needsUpdate = true; U.uM.value = mask;
    var m = new T.MeshLambertMaterial({ side: T.DoubleSide, depthWrite: false }); m.name = 'streets-grass';   // (no depth: else the shading of corners sees a dark one round every blade; so drawn after all else)
    G.n = n; G.c = c; U.uE.value.w = n * c / 2;
    m.onBeforeCompile = function (s) {
      Object.assign(s.uniforms, U);
      s.vertexShader = ['attribute float aI; uniform vec4 uO, uE; uniform sampler2D uM; uniform vec2 uMO; uniform float uWind; uniform vec3 uHero; varying vec3 vG; varying float vHt;', 'vec4 h4(vec2 p){ vec4 q = fract(vec4(p.xyxy) * vec4(0.1031, 0.1030, 0.0973, 0.1099)); q += dot(q, q.wzxy + 33.33); return fract((q.xxyz + q.yzzw) * q.zywx); }',
        'float vnz(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h4(i).x, h4(i + vec2(1, 0)).x, f.x), mix(h4(i + vec2(0, 1)).x, h4(i + vec2(1, 1)).x, f.x), f.y); }'].join('\n') + '\n' + s.vertexShader
        .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0.0, 1.0, 0.0);')
        .replace('#include <begin_vertex>', ['const float N = ' + n + '.0, C = ' + c.toFixed(3) + '; vec2 k = vec2(mod(aI, N), floor(aI / N)), ce = uO.xy + mod(k - uO.xy, N); vec4 r = h4(mod(ce + uO.zw, 1600.0) + position.z * 17.0);',   // (uO.xy: the first cell, from the mesh's own corner; zw: that corner's cell)
          'vec2 b = (ce + r.xy) * C, w = b + vec2(modelMatrix[3].x, modelMatrix[3].z); float on = texture2D(uM, (w - uMO) / ' + (MN * MC).toFixed(1) + ').r, d = length(w - uE.xy); on = smoothstep(0.55, 0.95, on) * (1.0 - smoothstep(0.0, 0.12, d / uE.w - 0.25 - 0.6 * h4(ce + uO.zw + 7.0).x)); float fr = smoothstep(1.5, uE.w * 0.75, length(w - cameraPosition.xz));',
          'float pa = vnz(w * 0.35), H = (0.055 + 0.055 * r.z + 0.06 * pa * pa) * on, wi = 0.011 + 0.006 * r.w + 0.0011 * d; float an = r.w * 6.2832; vec2 f = vec2(sin(an), cos(an)); vec3 e = normalize(vec3(cameraPosition.x - w.x, 0.0, cameraPosition.z - w.y)); vec2 sd = normalize(mix(vec2(f.y, -f.x), vec2(e.z, -e.x), 0.5) + 1e-3);',
          'float gu = vnz(w * 0.16 - vec2(uWind * 0.55, uWind * 0.2)); vec2 le = f * (0.35 + 0.5 * r.x) + vec2(0.8, 0.3) * (gu * 0.55 + 0.08 * sin(uWind * 5.0 + r.x * 40.0)); vec2 aw = w - uHero.xz; float pd = length(aw); if (abs(uHero.y) < 1.5) le += aw / max(pd, 0.05) * 2.4 * (1.0 - smoothstep(0.15, 0.55, pd));',
          'vec3 transformed = vec3(b.x + sd.x * position.x * wi, 0.0, b.y + sd.y * position.x * wi); float hh1 = position.y * H; transformed.xz += le * hh1; transformed.y = 0.15 + hh1 / sqrt(1.0 + dot(le, le) * 0.6); if (on < 0.02) transformed = vec3(0.0, -50.0, 0.0);',
          'vHt = position.y; vec3 g0 = vec3(0.107, 0.162, 0.034) * (0.72 + 0.5 * vnz(w * 0.11 + 3.0)); vG = g0 * mix(vec3(0.9 + 0.25 * r.y) * mix(0.82, 1.28, position.y), vec3(1.04, 0.97, 1.1), fr * 0.9); if (r.z > 0.97) vG = mix(vec3(0.15, 0.16, 0.055), vG, fr * 0.9);'].join('\n'));
      s.fragmentShader = 'varying vec3 vG; varying float vHt;\n' + s.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb = vG;')
        .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz); vec3 nonPerturbedNormal = normal;')
        .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n#if NUM_DIR_LIGHTS > 0\n reflectedLight.directDiffuse += directLight.color * BRDF_Lambert(diffuseColor.rgb * vec3(1.1, 1.0, 0.5)) * vHt * 0.9 * pow(max(0.0, -dot(normalize(vViewPosition), directLight.direction)), 3.0);\n#endif');
    };
    m.customProgramCacheKey = function () { return 'gb-grass' + n; }; G.mesh = new T.Mesh(g, m); G.mesh.frustumCulled = false; G.mesh.renderOrder = 50; G.mesh.receiveShadow = RP.R.q.shadow > 0; G.mesh.matrixAutoUpdate = false; G.mesh.visible = false; RP.R.scene.add(G.mesh);
  }
  var _d = new T.Vector3();
  K.stale = function () { if (RP.Paint) RP.Paint.late(); mx = 1e9; };
  // the picture of where grass grows, made 16 rows a frame and swapped in when done. Little grows in the shade of a thick wood
  // (a figure every two metres is enough)
  var row0 = -1, bx = 0, bz = 0, bAny = 0, _w = new Float32Array(32);
  function maskRows(n) {
    var A = mask.image.data, C = RP.City, i, j;
    for (j = row0; j < row0 + n; j++) {
      var z = bz + (j + 0.5) * MC, t = null, kx = -1e9, o = j * MN; if ((j & 3) === 0) for (i = 0; i < 32; i++) { var wx = bx + i * 2 + 1; _w[i] = inCP(wx, z) ? K.wood(wx, z) : 0; }
      for (i = 0; i < MN; i++) { var x = bx + (i + 0.5) * MC, tx = Math.floor(x / 256); if (tx !== kx) { kx = tx; t = C.at(x, z); } var v = t && t.kinds[Math.floor((z - t.z0) * 2) * 512 + Math.floor((x - t.x0) * 2)] === 4 ? 255 - 130 * smooth(0.45, 0.95, _w[i >> 2]) : 0; A[o++] = v; if (v) bAny++; }
    }
    row0 += n; if (row0 >= MN) { row0 = -1; any = bAny > 80;   // (20 m2: less isn't worth a draw)
      U.uMO.value.set(bx, bz); mask.needsUpdate = true; }
  }
  function lawnFrame() {
    if (!G.mesh) return; var cam = RP.R.camera, e = P.eyeU.value; if (e.y > 9) { G.mesh.visible = false; return; } cam.getWorldDirection(_d); var l = Math.hypot(_d.x, _d.z) || 1, R = G.n * G.c / 2, cx = e.x + _d.x / l * R * 0.72, cz = e.z + _d.z / l * R * 0.72;
    if (row0 < 0 && (Math.abs(cx - mx) > 6 || Math.abs(cz - mz) > 6)) { if (Math.abs(cx - U.uMO.value.x - MN * MC / 2) > 40 || Math.abs(cz - U.uMO.value.y - MN * MC / 2) > 40) any = false; mx = cx; mz = cz; bx = Math.round(cx - MN * MC / 2); bz = Math.round(cz - MN * MC / 2); row0 = 0; bAny = 0; }
    if (row0 >= 0) maskRows(RP.CityLight && RP.CityLight.now ? MN - row0 : 16);
    G.mesh.visible = any; if (!any) return; var ax = Math.round(cx / 64) * 64, az = Math.round(cz / 64) * 64, c = G.c; G.mesh.position.set(ax, 0, az); G.mesh.updateMatrix(); G.mesh.updateMatrixWorld(true);
    U.uO.value.set(Math.floor((cx - ax) / c) - G.n / 2, Math.floor((cz - az) / c) - G.n / 2, ((ax / c) % 1600 + 1600) % 1600, ((az / c) % 1600 + 1600) % 1600); U.uE.value.x = cx; U.uE.value.y = cz; var p = RP.G && RP.G.player; if (p && p.pos) U.uHero.value.copy(p.pos); else U.uHero.value.y = -99;
  }
  K.frame = function () { if (jobs.length) RP.sys.bit('park', function () { K.work(RP.CityLight && RP.CityLight.now ? 1000 : K.MS); }); lawnFrame(); };
  K.tile = tile; K.drop = drop;
  K.init = function () { lawn(); var C = RP.City; C.on('tile', function (t) { tile(t); K.stale(); }); C.on('drop', drop); C.on('near', near); C.on('far', far); };
})();
