/*
 * What stands on the roofs (RP.Rooftops). tools/city puts a tank here and a cooling unit there; this adds what a New York roof is really full of:
 * the stair's house, skylights, rows of units with their ducts, solar panels, decks with a table and plants, washing, a pigeon loft.
 *
 * Nothing is baked: when a tile is in, its height picture (t.h, 1/64 m a step, a metre a cell) and whose roof each cell is (t.own) are read, a few
 * buildings a frame, nearest tile first. Of every flat roof the largest rectangle along its street is taken and furnished by its size, its height
 * and a number of its own, round the things that stand there already. The roofs a mission uses are left alone.
 * Hand-made houses (Landmarks) have no height in that picture. The ordinary ones among them, those made from a list (o.rows: 5,800 of them), are read as they are
 * drawn: of each group's shell the flat pieces and what stands above them are kept until the tile's turn comes; then every outline gets the same treatment.
 *   RP.Rooftops.tiles[k]   { n: roofs furnished, ms: what it cost, list: [[x, z, y, kind]] }
 */
(function () {
  'use strict';
  var Y = RP.Yard, S = RP.Shape, mk = Y.make, C = RP.City, P = RP.Pool, U = RP.Rooftops = { tiles: {}, busy: 0, count: { tank: 0, pent: 0 } }, box = mk.box, bar = mk.bar, sc = mk.sc, PI = Math.PI, HP = PI / 2;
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

  def('rfcond', function (g, d) {   // two condensers on sleepers
    [-0.62, 0.62].forEach(function (x) { box(g, x, 0.6, 0, 0.92, 0.86, 0.92, sc(GR, 1.1), 'galv'); if (d) return; box(g, x, 0.09, 0, 1.0, 0.18, 0.7, [0.2, 0.15, 0.1], 'wood'); S.lathe(g, x, 0, [[0.38, 1.03], [0.38, 1.08], [0.32, 1.08], [0.32, 1.035], [0, 1.035]], 10, DK, 'dull'); for (var i = 0; i < 5; i++) [-1, 1].forEach(function (s) { box(g, x, 0.3 + i * 0.14, s * 0.47, 0.8, 0.04, 0.03, sc(GR, 0.6), 'galv'); }); }); if (!d) bar(g, [0.1, 0.25, 0.5], [0.1, 0.12, 1.4], 0.03, 4, DK, 'dull');
  }, [35, 260], { rad: 1.4, cy: 0.6, cast: 0 }, { hx: 1.1, hz: 0.48, h: 1.03, cover: true });
  def('rfhatch', function (g, d) { box(g, 0, 0.25, 0, 0.95, 0.5, 1.15, sc(GR, 0.7), 'galv'); box(g, 0, 0.54, 0, 1.05, 0.08, 1.25, sc(GR, 0.95), 'galv'); if (!d) box(g, 0, 0.6, 0.45, 0.24, 0.05, 0.06, DK, 'dull'); }, [30, 190], { rad: 0.9, cy: 0.3, cast: 0 }, { hx: 0.5, hz: 0.6, h: 0.58, cover: true });
  def('rfvent', function (g, d) {   // the pipes of the kitchens and baths, a round cowl on one
    var n = d ? 4 : 8; bar(g, [0, 0, 0], [0, 0.95, 0], 0.13, n, sc(GR, 0.9), 'galv'); S.lathe(g, 0, 0, [[0.26, 0.9], [0.28, 1.02], [0.16, 1.2], [0, 1.24]], n, sc(GR, 0.9), 'galv'); if (d) return; bar(g, [0.75, 0, 0.2], [0.75, 0.7, 0.2], 0.055, 6, DK, 'dull'); bar(g, [0.95, 0, -0.35], [0.95, 0.5, -0.35], 0.055, 6, DK, 'dull'); S.lathe(g, 0, 0, [[0.24, 0], [0.15, 0.12]], n, TAR, 'dull');
  }, [28, 170], { rad: 0.8, cy: 0.6, cast: 0 }, { hx: 0.14, hz: 0.14, h: 1.2 });

  // from the government's photos of twenty roofs (tools/photos/air.py above): rooms set back from the edge, the elevator's house, terraces with planters all along
  def('rfpent', function (g, d) {   // a room on the roof, 7 by 4.6 m: glass and a door to the terrace (+z), a flat lid that reaches over
    var W = [0.62, 0.6, 0.56], G = [0.035, 0.05, 0.06], i; box(g, 0, 1.45, 0, 7, 2.9, 4.6, W, 'stone'); box(g, 0, 2.98, 0.25, 7.4, 0.16, 5.3, sc(GR, 0.8), 'dull'); box(g, 0, 1.3, 2.31, 5.8, 2.3, 0.04, G, 'gloss'); if (d) return;
    [0, 1, 3].forEach(function (k) { S.panel(g, [-2.86 + k * 1.16, 0.2, 2.34], [-1.78 + k * 1.16, 0.2, 2.34], [-1.78 + k * 1.16, 2.42, 2.34], [-2.86 + k * 1.16, 2.42, 2.34], [0.16, 0.115, 0.06], 'glow'); }); for (i = 0; i <= 5; i++) box(g, -2.9 + i * 1.16, 1.3, 2.35, 0.07, 2.36, 0.07, DK, 'paint'); [0.13, 2.47].forEach(function (y) { box(g, 0, y, 2.35, 5.87, 0.08, 0.07, DK, 'paint'); }); [-1, 1].forEach(function (s) { box(g, s * 3.51, 1.6, -0.3, 0.04, 1.2, 1.5, G, 'gloss'); box(g, s * 3.53, 0.96, -0.3, 0.1, 0.07, 1.66, sc(GR, 0.9), 'stone'); });
    box(g, -1.9, 3.3, -1.2, 0.95, 0.6, 0.95, sc(GR, 1.05), 'galv'); bar(g, [2.4, 3.05, -1.4], [2.4, 3.9, -1.4], 0.1, 6, sc(GR, 0.8), 'galv');
  }, [62, 520], { rad: 4.6, cy: 1.6, cast: 0 }, { hx: 3.5, hz: 2.3, h: 3.05, mat: 'stone', cover: true });
  def('rflift', function (g, d) {   // the elevator's machine house: brick, a louver, a ladder up its side
    var c = [0.36, 0.33, 0.30], i; box(g, 0, 2, 0, 3.4, 4, 3.8, c, 'stone'); box(g, 0, 4.05, 0, 3.6, 0.14, 4, TAR, 'dull'); if (d) return; box(g, 0.2, 2.9, 1.92, 1.3, 1, 0.05, DK, 'dull'); for (i = 0; i < 6; i++) box(g, 0.2, 2.5 + i * 0.16, 1.96, 1.24, 0.05, 0.06, sc(GR, 0.8), 'galv'); box(g, -0.95, 1.05, 1.92, 0.9, 2.06, 0.05, [0.12, 0.05, 0.035], 'paint');
    [-0.22, 0.22].forEach(function (z) { bar(g, [1.84, 0.1, z], [1.84, 4.7, z], 0.022, 4, DK, 'dull'); }); for (i = 0; i < 13; i++) bar(g, [1.84, 0.4 + i * 0.33, -0.22], [1.84, 0.4 + i * 0.33, 0.22], 0.014, 4, DK, 'dull');
  }, [70, 560], { rad: 3.4, cy: 2, cast: 0 }, { hx: 1.7, hz: 1.9, h: 4.1, mat: 'stone', cover: true });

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
  // planters along the sides of the roof where nothing stands: greens of all heights, a gap here and there
  var GREEN = ['bush', 'bush', 'box', 'bush'];
  Q.hedge = function (most) {
    var w = this.w / 2 - 0.45, d = this.d / 2 - 0.45, self = this, n = 0, side = Math.floor(this.rnd() * 4), i, u, L; for (i = 0; i < 3 && n < most; i++, side++) { var a = side & 1, m = side & 2 ? 1 : -1; L = a ? d : w; for (u = -L + 0.7; u < L - 0.6 && n < most; u += 1.25) { if (self.rnd() < 0.14) continue; var x = a ? m * w : u, z = a ? u : m * d; if (!self.ok(x, z, 0.4, 0.4)) continue; self.O.push(x, z, 0.4, 0.4); self.K.push(['add', self.pick(GREEN), x, z, self.rnd() * 6, { s: 0.6 + self.rnd() * 0.45 }]); n++; } }
  };
  // machines stand close together on one frame, not one here and one there
  Q.group = function (nx, nz) {
    var a = nx * 2.15, b = nz * 1.5, i, j, t; for (t = 0; t < 8; t++) { var x = (this.rnd() - 0.5) * (this.w - 2 * a - 0.4), z = (this.rnd() - 0.5) * (this.d - 2 * b - 0.4); if (this.w < 2 * a || this.d < 2 * b || !this.ok(x, z, a, b)) continue; this.O.push(x, z, a, b); for (i = 0; i < nx; i++) for (j = 0; j < nz; j++) this.K.push(['add', 'rfunit', x + (i - (nx - 1) / 2) * 4.3, z + (j - (nz - 1) / 2) * 3, 0, null]); return true; } return false;
  };
  // is it a part of town where people live on top of the old lofts: Tribeca, SoHo, NoHo, the Village, Chelsea
  Q.lofts = function () { return this.z > 1500 && this.z < 5400 && this.x < 1500 ? 0.5 : 0.16; };
  // (has: the scan or whoever built the house by hand put a room up here already. Then a terrace goes before that one)
  Q.pent = function (has) { if (has) return true; U.count.pent++; for (var i = 0; i < 6; i++) { var x = (this.rnd() - 0.5) * (this.w - 9), z = (this.rnd() - 0.5) * Math.max(0, this.d - 8); if (this.put('rfpent', x, z, 0, 3.8, 3.1, this.pick(ROOM))) return true; } return false; };
  var ROOM = ['#e8e4da', '#b9b2a4', '#8f8a82', '#c9beac'].map(function (c) { return { tint: c }; });
  var STAIR = ['#a06a57', '#8d8a84', '#a39a8c', '#75706a', '#8f5f4e'].map(function (c) { return { tint: c }; });
  Q.fill = function (has) {   // has: the building has a room on its roof already
    var i, j, r = this.rnd(), w = this.w, d = this.d, A = w * d, n, k; this.kind = 'small';
    if (this.h > 55) { this.kind = 'tower'; if (A > 160) this.put('rfscreen', (this.rnd() - 0.5) * (w - 8), (this.rnd() - 0.5) * (d - 6), 0, 3.6, 2.3); n = Math.min(5, A / 90); for (i = 0; i < n; i++) this.any('rfunit', 2.1, 1.3); if (A > 90) this.any('rfduct', 3.2, 0.7); return; }
    if (A > 420) {   // a shop, a warehouse, a school: machines in rows, or the sun
      this.kind = 'big'; if (!has) this.any('rfstairs', 1.4, 2.8, this.pick(STAIR)); var sun = r < 0.24, gl = r > 0.62;
      if (sun) { this.kind = 'solar'; n = 0; for (j = -d / 2 + 3; j < d / 2 - 2; j += 2.9) for (i = -w / 2 + 4.6; i < w / 2 - 3.6; i += 6.5) if (n < 26 && this.put('rfsolar', i, j, Math.cos(this.yaw) > 0 ? 0 : 2, 3.15, 1.1)) n++; }
      var row = (this.rnd() < 0.5 ? -1 : 1) * d * 0.2, st = 9 + this.rnd() * 5, m = Math.max(1, Math.min(4, Math.round(d / 17))); n = 0;
      for (j = 0; j < m; j++) { var v = m === 1 ? row : (j + 0.5) / m * d - d / 2 + this.rnd() * 3 - 1.5, u0 = this.rnd() * 6; for (i = -w / 2 + 4 + u0; i < w / 2 - 3; i += st) if (n < 14 && this.rnd() < (m === 1 ? 0.85 : 0.6)) { if (this.put('rfunit', i, v, this.rnd() < 0.8 ? 0 : 2, 2.1, 1.3)) { n++; if (this.rnd() < 0.6) this.put('rfduct', i + 5.2, v, 0, 3.05, 0.55); } } }
      if (!sun && this.h > 14) { if (!has) this.any('rflift', 1.8, 2, this.pick(STAIR)); if (this.rnd() < this.lofts() && this.pent(has)) { this.deck(); this.hedge(34); this.kind = 'terrace'; } if (this.rnd() < 0.6) this.group(3, 2); for (i = 0; i < 6; i++) this.any('rfvent', 1.0, 0.5); }
      if (gl) for (i = -w / 2 + 5; i < w / 2 - 4; i += 7) this.put('rflight', i, -row, 0, 1.7, 1.1); return;
    }
    if (A > 130 && this.h > 11 && this.h < 50 && this.rnd() < this.lofts() && this.pent(has)) { if (this.rnd() < 0.7) this.deck(); this.kind = 'terrace'; this.green = 26; has = true; }
    if (!has && A > 170 && this.h > 16 && this.rnd() < 0.55) this.any('rflift', 1.8, 2, this.pick(STAIR)); if (A > 150 && this.rnd() < 0.45) this.group(A > 260 ? 3 : 2, this.rnd() < 0.5 ? 1 : 2);
    if (!has && this.h > 7 && r < 0.75) { k = (this.rnd() < 0.5 ? -1 : 1); if (!this.put('rfstairs', k * (w / 2 - 1.6), (this.rnd() - 0.5) * Math.max(0, d - 6), 0, 1.4, 2.8, this.pick(STAIR))) this.any('rfstairs', 1.4, 2.8, this.pick(STAIR)); } else if (!has) this.any('rfhatch', 0.7, 0.8);
    if (this.h > 19 && !this.tank && !(this.t && this.t.real) && Math.min(w, d) > 6.5 && this.rnd() < 0.7) { for (i = 0; i < 6; i++) if (this.put('tank', (this.rnd() - 0.5) * (w - 5), (this.rnd() - 0.5) * (d - 5), 0, 2.4, 2.4, { s: 0.85 + this.rnd() * 0.15 })) { U.count.tank++; break; } }
    if (A > 60 && this.h < 40 && this.rnd() < 0.3) { if (this.deck()) this.kind = 'deck'; } else if (this.h < 24 && this.rnd() < 0.10) this.any('pigeonloft', 1.6, 1.1); else if (this.h < 24 && this.rnd() < 0.12) this.any('washing', 3.2, 0.8);
    if (this.rnd() < 0.5) this.any('rflight', 1.7, 1.1); if (A > 90) for (i = 0; i < Math.min(3, A / 90); i++) if (this.rnd() < 0.6) this.any('rfunit', 2.1, 1.3); if (A > 130 && this.rnd() < 0.4) this.any('rfduct', 3.1, 0.6);
    if (this.rnd() < 0.45) this.any('rfcond', 1.2, 0.9); for (i = 0; i < 1 + A / 60 && i < 7; i++) this.any('rfvent', 1.0, 0.5); if (A > 200) this.any('rfcond', 1.2, 0.9); if (this.kind === 'deck' || this.green) this.hedge(this.green || 12);
  };

  // the High Line runs over some low roofs near Tenth Avenue: what stood on them came up through its boards (12 m wide are kept free)
  var LINE = null;
  Q.under = function () {
    if (this.y > 10.6 || !RP.Parks || !RP.Parks.lineWalk) return; LINE = LINE || RP.Parks.lineWalk(); var r = Math.hypot(this.w, this.d) / 2 + 6, i, dx, dz;
    for (i = 0; i < LINE.length; i++) { dx = LINE[i][0] - this.x; dz = LINE[i][1] - this.z; if (Math.abs(dx) < r && Math.abs(dz) < r && LINE[i][2] > this.y - 0.5) this.O.push(dx * this.c - dz * this.s, dx * this.s + dz * this.c, 6, 6); }
  };

  // ------------------------------------------------------------------ finding them
  // the largest rectangle of cells, rw by rh of them, that are full(i, j): its middle (u, v) from the middle, its size w by d; each side more than min
  var up = new Int16Array(400), SK = new Int32Array(1600);
  function biggest(rw, rh, full, min) {
    var best = 0, R = null, i, j, n, q, a; for (i = 0; i < rw; i++) up[i] = 0;
    for (j = 0; j < rh; j++) {
      for (i = 0; i < rw; i++) up[i] = full(i, j) ? up[i] + 1 : 0;
      n = 0; for (i = 0; i <= rw; i++) { q = i < rw ? up[i] : 0; a = i; while (n && SK[n - 1] >= q) { var h = SK[n - 1], o = SK[n - 2]; n -= 2; if (h * (i - o) > best && h > min && i - o > min) { best = h * (i - o); R = R || {}; R.u = (o + i) / 2 - rw / 2; R.v = j + 1 - h / 2 - rh / 2; R.w = i - o; R.d = h; } a = o; } if (q) { SK[n++] = a; SK[n++] = q; } }
    }
    return R;
  }
  // ... of cells that are this building's and this high, in a frame turned by yaw round the building's middle
  function largest(t, id, y, x0, z0, x1, z1, yaw) {
    var c = Math.cos(yaw), s = Math.sin(yaw), mx = (x0 + x1 + 1) / 2, mz = (z0 + z1 + 1) / 2, wx = x1 - x0 + 1, wz = z1 - z0 + 1, rw = Math.min(390, Math.ceil(Math.abs(c) * wx + Math.abs(s) * wz)), rh = Math.min(390, Math.ceil(Math.abs(s) * wx + Math.abs(c) * wz)), own = t.own, H = t.h;
    var R = biggest(rw, rh, function (i, j) { var u = i - rw / 2 + 0.5, v = j - rh / 2 + 0.5, X = Math.floor(mx + u * c + v * s), Z = Math.floor(mz + v * c - u * s), k = Z * 256 + X; return X >= 0 && Z >= 0 && X < 256 && Z < 256 && own[k] === id && Math.abs(H[k] - y) < 13; }, 5);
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
    f.under(); if (RP.Boards) RP.Boards.roof(o, f); f.fill(b.top > y + 100); if (!f.K.length) return; o.n++; o.list.push([R.x, R.z, hy, f.kind]); var L = o.L; L.frame(f.x, f.z, f.yaw); L.y = hy; f.K.forEach(function (c) { L[c[0]](c[1], c[2], c[3], c[4], c[5], c[6], c[7], c[8]); });
  }

  // ------------------------------------------------------------------ the hand-made houses
  // while a group's shell is made: its flat roofs, and every piece that reaches higher than the lowest of them (nine numbers a triangle)
  function keep(o, k, t0) {
    var X = k.X, P = k.P, N = k.N, F = [], A = [], low = 1e9, t, a, b, c, i;
    for (t = t0; t < X.length; t += 3) { a = X[t]; if (P[a * 3 + 1] < 4.3 || N[a * 4 + 1] < 124) continue; b = X[t + 1]; c = X[t + 2]; if (Math.abs(P[a * 3 + 1] - P[b * 3 + 1]) + Math.abs(P[a * 3 + 1] - P[c * 3 + 1]) > 0.02) continue; if (Math.abs((P[b * 3] - P[a * 3]) * (P[c * 3 + 2] - P[a * 3 + 2]) - (P[c * 3] - P[a * 3]) * (P[b * 3 + 2] - P[a * 3 + 2])) < 6) continue; F.push(a, b, c); low = Math.min(low, P[a * 3 + 1]); }
    if (!F.length) return null; for (t = t0; t < X.length; t += 3) { a = X[t] * 3 + 1; b = X[t + 1] * 3 + 1; c = X[t + 2] * 3 + 1; if (P[a] < low + 0.5 && P[b] < low + 0.5 && P[c] < low + 0.5) continue; A.push(X[t], X[t + 1], X[t + 2]); }
    function pack(l) { var q = new Float32Array(l.length * 3); for (i = 0; i < l.length; i++) { q[i * 3] = P[l[i] * 3]; q[i * 3 + 1] = P[l[i] * 3 + 1]; q[i * 3 + 2] = P[l[i] * 3 + 2]; } return q; }
    return { flat: pack(F), over: pack(A) };
  }
  if (RP.Landmarks) (RP.Landmarks.before = RP.Landmarks.before || []).push(function () { RP.Landmarks.list.forEach(function (o) { if (!o.rows || !o.local) return; var f = o.shell; o.shell = function (k) { var t = k.X.length; f.call(o, k); try { o.tops = keep(o, k, t); } catch (e) { console.error('rooftops, ' + o.id, e); } }; }); });
  function inside(P, x, z) { var o = false, n = P.length, i, j; for (i = 0, j = n - 2; i < n; j = i, i += 2) if (P[i + 1] > z !== P[j + 1] > z && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) o = !o; return o; }
  function house(o, T, P) {   // o: the tile's record, T: what keep() kept, P: the outline
    var i, j, x, z, y = 0, A = {}, m = 0, F = T.flat, V = T.over, l = 0, yaw = 0, x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, n = P.length;
    for (i = 0; i < F.length; i += 9) { x = (F[i] + F[i + 3] + F[i + 6]) / 3; z = (F[i + 2] + F[i + 5] + F[i + 8]) / 3; if (!inside(P, x, z)) continue; j = Math.round(F[i + 1] * 20); A[j] = (A[j] || 0) + Math.abs((F[i + 3] - F[i]) * (F[i + 8] - F[i + 2]) - (F[i + 6] - F[i]) * (F[i + 5] - F[i + 2])) / 2; if (A[j] > m) { m = A[j]; y = F[i + 1]; } }
    if (m < 45) return;
    for (i = 0; i < n; i += 2) { var dx = P[(i + 2) % n] - P[i], dz = P[(i + 3) % n] - P[i + 1], e = Math.hypot(dx, dz); if (e > l) { l = e; yaw = Math.atan2(-dz, dx); } x0 = Math.min(x0, P[i]); x1 = Math.max(x1, P[i]); z0 = Math.min(z0, P[i + 1]); z1 = Math.max(z1, P[i + 1]); }
    var cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; if (kept(cx, cz)) return; var c = Math.cos(yaw), s = Math.sin(yaw), hw = 0, hd = 0; for (i = 0; i < n; i += 2) { dx = P[i] - cx; dz = P[i + 1] - cz; hw = Math.max(hw, Math.abs(dx * c - dz * s)); hd = Math.max(hd, Math.abs(dx * s + dz * c)); }
    var g = Math.max(hw, hd) > 16 ? 1 : 0.5, rw = Math.min(390, Math.floor(hw * 2 / g)), rh = Math.min(390, Math.floor(hd * 2 / g)), R = biggest(rw, rh, function (i, j) { var u = (i - rw / 2 + 0.5) * g, v = (j - rh / 2 + 0.5) * g; return inside(P, cx + u * c + v * s, cz + v * c - u * s); }, 4.4 / g); if (!R) return;
    R.u *= g; R.v *= g; R.w *= g; R.d *= g; if (R.w * R.d < 45) return; x = cx + R.u * c + R.v * s; z = cz + R.v * c - R.u * s; if (R.d > R.w) { yaw += HP; j = R.w; R.w = R.d; R.d = j; }
    var f = new Roof(o.t, x, z, y, yaw, R.w - 1.5, R.d - 1.5, y - C.floor(x, z), m), top = 0, a = f.w / 2 - 0.1, b = f.d / 2 - 0.1;
    for (i = 0; i < V.length; i += 9) {   // what stands there already
      var h = Math.max(V[i + 1], V[i + 4], V[i + 7]); if (h < y + 0.6 || Math.min(V[i + 1], V[i + 4], V[i + 7]) > y + 7) continue; var u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9; for (j = 0; j < 9; j += 3) { dx = V[i + j] - x; dz = V[i + j + 2] - z; var u = dx * f.c - dz * f.s, v = dx * f.s + dz * f.c; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
      if (u0 > a || u1 < -a || v0 > b || v1 < -b) continue; f.O.push((u0 + u1) / 2, (v0 + v1) / 2, (u1 - u0) / 2 + 0.25, (v1 - v0) / 2 + 0.25); top = Math.max(top, h - y);
    }
    f.tank = top > 4; f.under(); if (RP.Boards) RP.Boards.roof(o, f); f.fill(top > 1.9); if (!f.K.length) return; o.hn++; o.list.push([x, z, y, f.kind, 1]); var L = o.M = o.M || Y.lot('house roofs ' + o.t.k, { x: 0, z: 0, y: 0, passing: true }); L.frame(x, z, yaw); L.y = y; f.K.forEach(function (c) { L[c[0]](c[1], c[2], c[3], c[4], c[5], c[6], c[7], c[8]); });
  }
  // the houses of a tile, once its square stands; true when there is nothing left to do
  function hand(o, end) {
    var L = RP.Landmarks, q = L && L.squares && L.squares[o.t.k], g, r; if (!q) return true; if (q.state !== 2) return false; if (!o.G) { o.G = q.list.filter(function (l) { return l.rows && l.tops; }); o.gi = o.ri = 0; }
    while (o.gi < o.G.length) { g = o.G[o.gi]; r = g.rows[o.ri++]; if (!r || !g.tops) { g.tops = null; o.gi++; o.ri = 0; continue; } if (r[3] && r[3].length > 5) try { house(o, g.tops, r[3]); } catch (e) { console.error('rooftops, ' + r[0], e); } if (performance.now() > end) return false; }
    o.G = null; if (o.M) { o.M.done(); if (o.t.near) o.M.near(true); } return true;
  }
  // a roof a mission walks over
  function kept(x, z) { if ((U.cars || []).some(function (r) { return x > r[0] && x < r[1] && z > r[2] && z < r[3]; })) return true; var l = RP.Sets && RP.Sets.list || [], i; for (i = 0; i < l.length; i++) if (Math.hypot(l[i].x - x, l[i].z - z) < (/roof|noodle|auction/.test(l[i].name) ? 75 : 25)) return true; var K = RP.Yards && RP.Yards.keep || []; for (i = 0; i < K.length; i += 2) if (Math.abs(K[i] - x) < 14 && Math.abs(K[i + 1] - z) < 14) return true; return RP.Roads.deck(x, z, 9) != null; }   // (nor under a raised road: a stair house came up through the FDR Drive)
  function frame() {
    var k, o, best = null, bd = 1e9, f = RP.G.focus || RP.R.camera.position, t0 = performance.now(), n = 0, end = t0 + (RP.Yards.fast ? 60 : 0.4); for (k in U.tiles) { o = U.tiles[k]; if (o.done) continue; n++; var d = Math.hypot(o.t.x0 + 128 - f.x, o.t.z0 + 128 - f.z); if (d < bd) { bd = d; best = o; } } U.busy = n; if (!best) return hands(f, end, t0); o = best;
    if (!o.Q) scan(o); else { while (o.i < o.Q.length && performance.now() < end) { try { one(o, o.Q[o.i++]); } catch (e) { console.error('rooftops', e); } } if (o.i >= o.Q.length) { if (RP.Boards) RP.Boards.walls(o.t); o.done = true; o.Q = o.P = null; if (o.n) { o.L.done(); if (o.t.near) o.L.near(true); } } } o.ms += performance.now() - t0; o.worst = Math.max(o.worst, performance.now() - t0);
  }
  function hands(f, end, t0) { var k, o, d, best = null, bd = 1e9; for (k in U.tiles) { o = U.tiles[k]; if (o.hand) continue; var q = RP.Landmarks && RP.Landmarks.squares && RP.Landmarks.squares[k]; if (q && q.state !== 2) { U.busy++; continue; } d = Math.hypot(o.t.x0 + 128 - f.x, o.t.z0 + 128 - f.z); if (d < bd) { bd = d; best = o; } } if (!best) return; U.busy++; best.hand = hand(best, end); best.hms += performance.now() - t0; best.worst = Math.max(best.worst, performance.now() - t0); }
  C.on('tile', function (t) { if (!t.own || U.tiles[t.k]) return; U.tiles[t.k] = { t: t, L: Y.lot('roofs ' + t.k, { x: 0, z: 0, y: 0, passing: true }), n: 0, ms: 0, worst: 0, list: [], done: false, Q: null, M: null, hn: 0, hms: 0, hand: false }; });
  C.on('drop', function (t) { var o = U.tiles[t.k]; if (!o) return; if (o.done && o.n) o.L.drop(); if (o.M && o.hand) o.M.drop(); delete U.tiles[t.k]; });
  C.on('near', function (t) { var o = U.tiles[t.k]; if (o && o.done && o.n) o.L.near(true); if (o && o.hand && o.M) o.M.near(true); }); C.on('far', function (t) { var o = U.tiles[t.k]; if (o && o.done && o.n) o.L.near(false); if (o && o.hand && o.M) o.M.near(false); });
  RP.sys.add('rooftops', { order: 42, frame: function () { RP.sys.bit('roofs', frame); } });
})();
