/*
 * What stands on the roofs (RP.Rooftops). tools/city puts a tank here and a cooling unit there; this adds what a New York roof is really full of:
 * the stair's house, skylights, rows of units with their ducts, solar panels, decks with a table and plants, washing, a pigeon loft.
 *
 * Nothing is baked: when a tile is in, its height picture (t.h, 1/64 m a step, a metre a cell) and whose roof each cell is (t.own) are read, a few
 * buildings a frame, nearest tile first. Of every flat roof the largest rectangle along its street is taken and furnished by its size, its height
 * and a number of its own, round the things that stand there already. Hand-made houses (Landmarks) have no height in that picture, so theirs
 * are left alone, and so are the roofs a mission uses.
 *   RP.Rooftops.tiles[k]   { n: roofs furnished, ms: what it cost, list: [[x, z, y, kind]] }
 */
(function () {
  'use strict';
  var Y = RP.Yard, S = RP.Shape, mk = Y.make, C = RP.City, P = RP.Pool, U = RP.Rooftops = { tiles: {}, busy: 0 }, box = mk.box, bar = mk.bar, sc = mk.sc, PI = Math.PI, HP = PI / 2;
  var GR = [0.33, 0.34, 0.335], DK = [0.045, 0.047, 0.05], TAR = [0.075, 0.073, 0.07];
  function hash(a, b) { var s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); }

  // ------------------------------------------------------------------ the models: near, far
  function def(n, fn, lines, o, solid) { mk.def(n, lines.map(function (v, i) { return function (g) { fn(g, i); }; }), lines, o, solid); }
  def('rfunit', function (g, d) {   // a packaged unit, 3.6 m long, on its curb
    var i; box(g, 0, 0.12, 0, 3.3, 0.24, 1.8, DK, 'dull'); box(g, 0, 0.98, 0, 3.6, 1.48, 2.0, GR, 'galv'); box(g, 1.1, 1.76, 0, 1.2, 0.1, 1.2, DK, 'dull'); if (d) return;
    S.lathe(g, 1.1, 0, [[0.52, 1.8], [0.52, 1.96], [0.46, 1.96], [0.46, 1.84], [0, 1.84]], 12, sc(GR, 0.8), 'galv'); for (i = 0; i < 8; i++) [-1, 1].forEach(function (s) { box(g, -1.0, 0.5 + i * 0.14, s * 1.0, 1.3, 0.05, 0.05, sc(GR, 0.6), 'galv'); }); box(g, 0.55, 0.98, 1.01, 0.02, 1.4, 0.02, DK, 'dull'); box(g, 1.2, 0.98, 1.01, 0.9, 1.2, 0.03, sc(GR, 0.92), 'galv'); box(g, -1.95, 1.0, 0, 0.35, 0.6, 1.5, sc(GR, 0.85), 'galv');
  }, [55, 430], { rad: 2.2, cy: 0.9, cast: 0 }, { hx: 1.8, hz: 1, h: 1.75, cover: true });
  def('rfduct', function (g, d) { box(g, 0, 0.62, 0, 6, 0.55, 0.75, sc(GR, 0.95), 'galv'); if (d) return; for (var i = -2; i <= 2; i++) { box(g, i * 1.45, 0.62, 0, 0.05, 0.62, 0.82, sc(GR, 0.75), 'galv'); if (i % 2 === 0) [-0.3, 0.3].forEach(function (z) { box(g, i * 1.3, 0.17, z, 0.06, 0.34, 0.06, DK, 'dull'); }); } }, [50, 320], { rad: 3, cy: 0.6, cast: 0 }, { hx: 3, hz: 0.38, h: 0.9, cover: true });
  def('rfstairs', function (g, d) {   // the stair's house: a sloping back, a steel door
    var c = [0.36, 0.33, 0.30]; box(g, 0, 1.25, 0.5, 2.3, 2.5, 2.2, c, 'stone'); box(g, 0, 2.55, 0.5, 2.5, 0.12, 2.4, TAR, 'dull'); S.panel(g, [1.15, 0, -2.6], [-1.15, 0, -2.6], [-1.15, 2.5, -0.6], [1.15, 2.5, -0.6], TAR, 'dull'); [-1, 1].forEach(function (s) { S.panel(g, [s * 1.15, 0, s > 0 ? -0.6 : -2.6], [s * 1.15, 0, s > 0 ? -2.6 : -0.6], [s * 1.15, 2.5, -0.6], [s * 1.15, 2.5, -0.6], c, 'stone'); });
    box(g, 0, 1.05, 1.62, 0.92, 2.06, 0.05, [0.12, 0.05, 0.035], 'paint'); if (d) return; box(g, 0, 2.12, 1.62, 1.08, 0.07, 0.08, DK, 'dull'); [-0.5, 0.5].forEach(function (x) { box(g, x, 1.05, 1.62, 0.07, 2.12, 0.08, DK, 'dull'); }); box(g, 0.34, 1.02, 1.67, 0.05, 0.16, 0.05, GR, 'galv'); box(g, 0, 2.3, 1.68, 0.26, 0.16, 0.14, DK, 'dull'); box(g, 0, 0.03, 2.05, 1.2, 0.06, 0.8, [0.2, 0.2, 0.19], 'stone');
  }, [55, 430], { rad: 2.7, cy: 1.2, cast: 0 }, { cz: 0.2, hx: 1.15, hz: 1.45, h: 2.6, mat: 'stone', cover: true });
  def('rflight', function (g, d) {   // a glass ridge over the stairwell or the shop, 3 m long
    var G = [0.05, 0.075, 0.085], h = 0.35, t = 1.0, i; box(g, 0, h / 2, 0, 3.1, h, 1.7, sc(GR, 0.7), 'galv'); S.panel(g, [-1.5, h, 0.8], [1.5, h, 0.8], [1.5, t, 0], [-1.5, t, 0], G, 'gloss'); S.panel(g, [1.5, h, -0.8], [-1.5, h, -0.8], [-1.5, t, 0], [1.5, t, 0], G, 'gloss'); [-1, 1].forEach(function (s) { S.panel(g, [s * 1.5, h, s * 0.8], [s * 1.5, h, -s * 0.8], [s * 1.5, t, 0], [s * 1.5, t, 0], sc(GR, 0.6), 'galv'); });
    if (d) return; for (i = 0; i <= 5; i++) [-1, 1].forEach(function (s) { bar(g, [-1.5 + i * 0.6, h, s * 0.8], [-1.5 + i * 0.6, t + 0.02, 0], 0.022, 4, GR, 'galv'); }); bar(g, [-1.55, t + 0.02, 0], [1.55, t + 0.02, 0], 0.035, 5, GR, 'galv');
  }, [55, 380], { rad: 1.8, cy: 0.5, cast: 0 }, { hx: 1.55, hz: 0.85, h: 0.9, mat: 'glass', cover: true });
  def('rfsolar', function (g, d) {   // a row of six panels, 6.2 m, tilted to the south (+z)
    var B = [0.012, 0.018, 0.045], y0 = 0.3, y1 = 0.95, i; S.panel(g, [-3.1, y0, 0.8], [3.1, y0, 0.8], [3.1, y1, -0.75], [-3.1, y1, -0.75], B, 'gloss'); S.panel(g, [3.1, y0 - 0.04, 0.8], [-3.1, y0 - 0.04, 0.8], [-3.1, y1 - 0.04, -0.75], [3.1, y1 - 0.04, -0.75], sc(GR, 0.5), 'dull'); if (d) return;
    for (i = 0; i <= 6; i++) bar(g, [-3.1 + i * 1.033, y0 + 0.006, 0.8], [-3.1 + i * 1.033, y1 + 0.006, -0.75], 0.018, 4, sc(GR, 1.5), 'galv'); [[y0, 0.8], [y1, -0.75]].forEach(function (e) { bar(g, [-3.1, e[0], e[1]], [3.1, e[0], e[1]], 0.018, 4, sc(GR, 1.5), 'galv'); }); for (i = -1; i <= 1; i++) { bar(g, [i * 2.6, 0, -0.72], [i * 2.6, y1 - 0.04, -0.72], 0.025, 4, GR, 'galv'); box(g, i * 2.6, 0.07, 0, 0.25, 0.14, 1.6, [0.3, 0.3, 0.29], 'stone'); }
  }, [50, 400], { rad: 3.2, cy: 0.6, cast: 0 }, { hx: 3.1, hz: 0.8, h: 0.8, mat: 'glass', cover: true });
  def('rfscreen', function (g, d) {   // the machine room of a tower behind its louvers, 7 by 4.4
    box(g, 0, 1.7, 0, 7, 3.4, 4.4, sc(GR, 0.62), 'galv'); box(g, 0, 3.42, 0, 7.15, 0.1, 4.55, DK, 'dull'); if (d) return; for (var i = 0; i < 11; i++) { [-1, 1].forEach(function (s) { box(g, 0, 0.35 + i * 0.28, s * 2.22, 6.7, 0.05, 0.07, sc(GR, 0.95), 'galv'); box(g, s * 3.52, 0.35 + i * 0.28, 0, 0.07, 0.05, 4.1, sc(GR, 0.95), 'galv'); }); }
  }, [70, 520], { rad: 4.4, cy: 1.7, cast: 0 }, { hx: 3.5, hz: 2.2, h: 3.4, cover: true });

  // ------------------------------------------------------------------ one roof
  function Roof(t, x, z, y, yaw, w, d, h, area) { this.t = t; this.x = x; this.z = z; this.y = y; this.yaw = yaw; this.w = w; this.d = d; this.h = h; this.area = area; this.c = Math.cos(yaw); this.s = Math.sin(yaw); this.n = 0; this.K = []; this.O = []; this.H = y * 64; }
  var Q = Roof.prototype;
  Q.rnd = function () { this.n++; return hash(this.n * 1.37 + this.x * 0.71, this.z * 0.913 + this.n * 0.11); };
  Q.pick = function (a) { return a[Math.floor(this.rnd() * a.length)]; };
  // room for a thing of half sizes a (across), b (deep) turned by yaw 0 or a quarter
  Q.ok = function (x, z, a, b) {
    if (Math.abs(x) + a > this.w / 2 || Math.abs(z) + b > this.d / 2) return false; var i, o = this.O; for (i = 0; i < o.length; i += 4) if (Math.abs(o[i] - x) < o[i + 2] + a && Math.abs(o[i + 1] - z) < o[i + 3] + b) return false; return true;
  };
  Q.put = function (m, x, z, turn, a, b, o) { var q = turn & 1, A = q ? b : a, B = q ? a : b; if (!this.ok(x, z, A, B)) return false; this.O.push(x, z, A, B); this.K.push(['add', m, x, z, turn * HP, o || null]); return true; };
  Q.any = function (m, a, b, o, tries) { for (var i = 0; i < (tries || 7); i++) if (this.put(m, (this.rnd() - 0.5) * (this.w - 2 * a), (this.rnd() - 0.5) * (this.d - 2 * b), this.rnd() < 0.5 ? 0 : 2, a, b, o)) return true; return false; };
  // a deck: boards, an iron rail, a table or two sofas, plants along the edge
  Q.deck = function () {
    var a = Math.min(4.2, this.w / 2 - 0.4), b = Math.min(3, this.d / 2 - 0.4), i, x, z, s; if (a < 2 || b < 1.7) return false;
    for (i = 0; i < 6; i++) { x = (this.rnd() < 0.5 ? -1 : 1) * (this.w / 2 - a) * (i < 2 ? 1 : this.rnd()); z = (this.rnd() < 0.5 ? -1 : 1) * (this.d / 2 - b) * (i < 2 ? 1 : this.rnd()); if (this.ok(x, z, a, b)) break; } if (i === 6) return false; this.O.push(x, z, a, b); var K = this.K, self = this;
    K.push(['slab', 'planks', x, z, a * 2, b * 2, 0, { c: this.pick(['#8a6a4a', '#7c7266', '#94775a']), y: 0.05 }]); [[-a, b, 0, a * 2], [a, b, HP, b * 2], [a, -b, PI, a * 2]].forEach(function (e) { K.push(['net', 'iron', x + e[0], 0.05, z + e[1], e[2], e[3], 1.0, { tint: '#23272a' }]); });
    if (this.rnd() < 0.6) K.push(['add', 'picnic', x - a * 0.3, z, HP, null]); else { K.push(['add', 'roofsofa', x - a * 0.4, z - b + 0.7, 0, null]); K.push(['add', 'chair', x + a * 0.1, z + 0.2, 2.6, null]); } if (this.rnd() < 0.5) K.push(['add', 'grill', x + a - 0.7, z - b + 0.7, 0.4, null]); if (this.rnd() < 0.35 && a > 3) K.push(['add', 'rooftarp', x - a * 0.2, z, 0, null]);
    for (i = 0; i < 3; i++) { s = x + a - 0.6; K.push(['add', self.pick(['bush', 'box', 'bush']), s, z + b - 0.7 - i * 0.9, i, { s: 0.55 + self.rnd() * 0.3 }]); } return true;
  };
  Q.fill = function (has) {   // has: the building has a room on its roof already
    var i, j, r = this.rnd(), w = this.w, d = this.d, A = w * d, n, k; this.kind = 'small';
    if (this.h > 55) { this.kind = 'tower'; if (A > 160) this.put('rfscreen', (this.rnd() - 0.5) * (w - 8), (this.rnd() - 0.5) * (d - 6), 0, 3.6, 2.3); n = Math.min(5, A / 90); for (i = 0; i < n; i++) this.any('rfunit', 2.1, 1.3); if (A > 90) this.any('rfduct', 3.2, 0.7); return; }
    if (A > 420) {   // a shop, a warehouse, a school: machines in rows, or the sun
      this.kind = 'big'; if (!has) this.any('rfstairs', 1.4, 2.8); var sun = r < 0.24, gl = r > 0.62;
      if (sun) { this.kind = 'solar'; n = 0; for (j = -d / 2 + 3; j < d / 2 - 2; j += 2.9) for (i = -w / 2 + 4.6; i < w / 2 - 3.6; i += 6.5) if (n < 26 && this.put('rfsolar', i, j, Math.cos(this.yaw) > 0 ? 0 : 2, 3.15, 1.1)) n++; }
      var row = (this.rnd() < 0.5 ? -1 : 1) * d * 0.2, st = 9 + this.rnd() * 5, m = Math.max(1, Math.min(4, Math.round(d / 17))); n = 0;
      for (j = 0; j < m; j++) { var v = m === 1 ? row : (j + 0.5) / m * d - d / 2 + this.rnd() * 3 - 1.5, u0 = this.rnd() * 6; for (i = -w / 2 + 4 + u0; i < w / 2 - 3; i += st) if (n < 14 && this.rnd() < (m === 1 ? 0.85 : 0.6)) { if (this.put('rfunit', i, v, this.rnd() < 0.8 ? 0 : 2, 2.1, 1.3)) { n++; if (this.rnd() < 0.6) this.put('rfduct', i + 5.2, v, 0, 3.05, 0.55); } } }
      if (gl) for (i = -w / 2 + 5; i < w / 2 - 4; i += 7) this.put('rflight', i, -row, 0, 1.7, 1.1); return;
    }
    if (!has && this.h > 7 && r < 0.75) { k = (this.rnd() < 0.5 ? -1 : 1); if (!this.put('rfstairs', k * (w / 2 - 1.6), (this.rnd() - 0.5) * Math.max(0, d - 6), 0, 1.4, 2.8)) this.any('rfstairs', 1.4, 2.8); }
    if (this.h > 19 && !this.tank && Math.min(w, d) > 6.5 && this.rnd() < 0.7) { for (i = 0; i < 6; i++) if (this.put('tank', (this.rnd() - 0.5) * (w - 5), (this.rnd() - 0.5) * (d - 5), 0, 2.4, 2.4, { s: 0.85 + this.rnd() * 0.15 })) break; }
    if (A > 60 && this.h < 40 && this.rnd() < 0.3) { if (this.deck()) this.kind = 'deck'; } else if (this.h < 24 && this.rnd() < 0.10) this.any('pigeonloft', 1.6, 1.1); else if (this.h < 24 && this.rnd() < 0.12) this.any('washing', 3.2, 0.8);
    if (this.rnd() < 0.5) this.any('rflight', 1.7, 1.1); if (A > 90) for (i = 0; i < Math.min(3, A / 90); i++) if (this.rnd() < 0.6) this.any('rfunit', 2.1, 1.3); if (A > 130 && this.rnd() < 0.4) this.any('rfduct', 3.1, 0.6);
  };

  // ------------------------------------------------------------------ finding them
  // the largest rectangle of cells that are this building's and this high, in a frame turned by yaw round the building's middle
  var up = new Int16Array(400), SK = new Int32Array(1600);
  function largest(t, id, y, x0, z0, x1, z1, yaw) {
    var c = Math.cos(yaw), s = Math.sin(yaw), mx = (x0 + x1 + 1) / 2, mz = (z0 + z1 + 1) / 2, wx = x1 - x0 + 1, wz = z1 - z0 + 1, rw = Math.min(390, Math.ceil(Math.abs(c) * wx + Math.abs(s) * wz)), rh = Math.min(390, Math.ceil(Math.abs(s) * wx + Math.abs(c) * wz)), best = 0, R = null, i, j, k, n, q, a, own = t.own, H = t.h;
    for (i = 0; i < rw; i++) up[i] = 0;
    for (j = 0; j < rh; j++) {
      for (i = 0; i < rw; i++) { var u = i - rw / 2 + 0.5, v = j - rh / 2 + 0.5, X = Math.floor(mx + u * c + v * s), Z = Math.floor(mz + v * c - u * s); k = Z * 256 + X; up[i] = X >= 0 && Z >= 0 && X < 256 && Z < 256 && own[k] === id && Math.abs(H[k] - y) < 13 ? up[i] + 1 : 0; }
      n = 0; for (i = 0; i <= rw; i++) { q = i < rw ? up[i] : 0; a = i; while (n && SK[n - 1] >= q) { var h = SK[n - 1], o = SK[n - 2]; n -= 2; if (h * (i - o) > best && h > 5 && i - o > 5) { best = h * (i - o); R = R || {}; R.u = (o + i) / 2 - rw / 2; R.v = j + 1 - h / 2 - rh / 2; R.w = i - o; R.d = h; } a = o; } if (q) { SK[n++] = a; SK[n++] = q; } }
    }
    if (!R) return null; R.x = t.x0 + mx + R.u * c + R.v * s; R.z = t.z0 + mz + R.v * c - R.u * s; return R;
  }
  function scan(o) {   // every building's box, its commonest height (a neighbor's that reaches over: its share in this tile, as a roof of its own)
    var t = o.t, own = t.own, H = t.h, B = o.B = o.B || {}, i = o.at || 0, b, h, to = o.at = i + 8192; for (; i < to; i++) { var id = own[i]; if (!id) continue; b = B[id]; var x = i & 255, z = i >> 8; if (!b) b = B[id] = { id: id, x0: x, x1: x, z0: z, z1: z, n: 0, y: {}, top: 0 }; else { if (x < b.x0) b.x0 = x; if (x > b.x1) b.x1 = x; b.z1 = z; } b.n++; h = H[i] >> 3; b.y[h] = (b.y[h] || 0) + 1; if (H[i] > b.top) b.top = H[i]; }
    if (to < 65536) return;   // (an eighth of it a frame)
    o.Q = Object.keys(B).map(function (k) { return B[k]; }).filter(function (b) { return b.n > 60; }); o.B = null; o.i = 0;
    o.P = []; [17, 18, 19, 20, 21, 22].forEach(function (k) { var A = t.props && t.props[k]; if (A) for (i = 0; i < A.length; i += 6) o.P.push(A[i], A[i + 2], k === 17 ? 2.6 : k === 18 ? 1.5 : 0.9, k); });
  }
  function one(o, b) {
    var t = o.t, k, y = 0, m = 0; for (k in b.y) { var n = b.y[k] + (b.y[+k + 1] || 0); if (n > m) { m = n; y = b.y[k] >= (b.y[+k + 1] || 0) ? +k : +k + 1; } } if (m < 60) return; y = y * 8 + 4; if (y < 4.5 * 64 || y > 330 * 64) return;
    var x = t.x0 + (b.x0 + b.x1) / 2, z = t.z0 + (b.z0 + b.z1) / 2; if (RP.Roads.over && RP.Roads.over(x, z) > 0) return; if (kept(x, z)) return;
    var e = RP.Roads.near(x, z, 90).filter(function (q) { return !q.e.deck; })[0], yaw = 0; if (e) { yaw = RP.Roads.at(e.e, e.s, 0, {}).yaw; while (yaw > PI / 4) yaw -= HP; while (yaw < -PI / 4) yaw += HP; }
    var R = largest(t, b.id, y, b.x0, b.z0, b.x1, b.z1, yaw); if (!R || R.w * R.d < 50) return; if (R.d > R.w) { yaw += HP; var q = R.w; R.w = R.d; R.d = q; }
    // its exact height: of the cell in the middle
    var hy = t.h[Math.floor(R.z - t.z0) * 256 + Math.floor(R.x - t.x0)] / 64, f = new Roof(t, R.x, R.z, hy, yaw, R.w - 1.8, R.d - 1.8, hy - C.floor(x, z), m), i, r = Math.hypot(R.w, R.d) / 2 + 3; if (hy < 4) return;
    for (i = 0; i < o.P.length; i += 4) { var dx = o.P[i] - R.x, dz = o.P[i + 1] - R.z; if (Math.abs(dx) > r || Math.abs(dz) > r) continue; if (o.P[i + 3] === 17) f.tank = true; f.O.push(dx * f.c - dz * f.s, dx * f.s + dz * f.c, o.P[i + 2], o.P[i + 2]); }
    if (RP.Boards) RP.Boards.roof(o, f); f.fill(b.top > y + 100); if (!f.K.length) return; o.n++; o.list.push([R.x, R.z, hy, f.kind]); var L = o.L; L.frame(f.x, f.z, f.yaw); L.y = hy; f.K.forEach(function (c) { L[c[0]](c[1], c[2], c[3], c[4], c[5], c[6], c[7], c[8]); });
  }
  // a roof a mission walks over
  function kept(x, z) { var l = RP.Sets && RP.Sets.list || [], i; for (i = 0; i < l.length; i++) if (Math.hypot(l[i].x - x, l[i].z - z) < (/roof|noodle|auction/.test(l[i].name) ? 75 : 25)) return true; var K = RP.Yards && RP.Yards.keep || []; for (i = 0; i < K.length; i += 2) if (Math.abs(K[i] - x) < 14 && Math.abs(K[i + 1] - z) < 14) return true; return false; }
  function frame() {
    var k, o, best = null, bd = 1e9, f = RP.G.focus || RP.R.camera.position, t0 = performance.now(), n = 0, end = t0 + (RP.Yards.fast ? 60 : 0.4); for (k in U.tiles) { o = U.tiles[k]; if (o.done) continue; n++; var d = Math.hypot(o.t.x0 + 128 - f.x, o.t.z0 + 128 - f.z); if (d < bd) { bd = d; best = o; } } U.busy = n; if (!best) return; o = best;
    if (!o.Q) scan(o); else { while (o.i < o.Q.length && performance.now() < end) { try { one(o, o.Q[o.i++]); } catch (e) { console.error('rooftops', e); } } if (o.i >= o.Q.length) { if (RP.Boards) RP.Boards.walls(o.t); o.done = true; o.Q = o.P = null; if (o.n) { o.L.done(); if (o.t.near) o.L.near(true); } } } o.ms += performance.now() - t0; o.worst = Math.max(o.worst, performance.now() - t0);
  }
  C.on('tile', function (t) { if (!t.own || U.tiles[t.k]) return; U.tiles[t.k] = { t: t, L: Y.lot('roofs ' + t.k, { x: 0, z: 0, y: 0, passing: true }), n: 0, ms: 0, worst: 0, list: [], done: false, Q: null }; });
  C.on('drop', function (t) { var o = U.tiles[t.k]; if (!o) return; if (o.done && o.n) o.L.drop(); delete U.tiles[t.k]; });
  C.on('near', function (t) { var o = U.tiles[t.k]; if (o && o.done && o.n) o.L.near(true); }); C.on('far', function (t) { var o = U.tiles[t.k]; if (o && o.done && o.n) o.L.near(false); });
  RP.sys.add('rooftops', { order: 42, frame: frame });
})();
