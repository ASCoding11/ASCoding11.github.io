/*
 * What stands on the city's open ground (RP.Yards): empty lots, car parks, gardens, building sites, back yards, the grounds of the big estates,
 * courts, playgrounds, ball fields, piers. The finder (tools/yards/find.js) has cut all open ground into rectangles once and for all
 * (assets/yards/lots.json); here each of them is given a use, by its class, its size, what lies on its four sides, how tall the
 * city is round it, and a number of its own, so it is the same every time and never quite like the next one.
 *
 *   RP.Yards.at(x, z)          { kind, x, z, yaw, w, d } of the lot there, or null (kinds: the names in USE below)
 *   RP.Yards.list('site', x, z, r)   those of a kind round a place, for the tiles that are in
 *
 * Two steps, so that no frame is held up. When a tile comes in, every rectangle is planned at once (cheap: numbers in lists). Cars,
 * trees, street lamps and benches go straight into the tile's own props, before the parts that draw them look: the cars are real ones (js/parked.js)
 * and the lamps light the ground (js/night.js). Everything else becomes orders for one Lot (js/sets/kit.js) a tile, carried out a few a frame.
 *
 * In a plan the lot's own frame is used: x across, z towards the front (the street, where it has one), 0, 0 in the middle; w wide, d deep.
 */
(function () {
  'use strict';
  var Y = RP.Yard, P = RP.Pool, C = RP.City, U = RP.Yards = { tiles: {} }, DATA = null, GREEN = {}, FULL = {}, BUILT = {}, KEEP = [], REAL = {}, ASPH = {}, SCHOOLS = {}, PI = Math.PI, HP = PI / 2;
  var FLAT = { 3: 1, 4: 1, 5: 1, 6: 1, 7: 1, 9: 1, 10: 1, 11: 1, 12: 1, 13: 1, 16: 1, 17: 1 };
  function sin(a) { return Math.sin(a); } function hash(a, b) { var s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); }

  // ------------------------------------------------------------------ a plan
  function Plan(t, r) {   // r: [class, x, z, yaw, hx, hz, sides], turned so that a street is in front if there is one
    var s = [r[6] & 3, r[6] >> 2 & 3, r[6] >> 4 & 3, r[6] >> 6 & 3], best = 3, i, hx = r[4], hz = r[5]; for (i = 0; i < 4; i++) if ((s[i] === 1 ? 4 : s[i] === 0 ? 1 : 0) + (i > 1 ? hx : hz) / 200 > (s[best] === 1 ? 4 : s[best] === 0 ? 1 : 0) + (best > 1 ? hx : hz) / 200) best = i;
    this.t = t; this.cls = r[0]; this.x = r[1]; this.z = r[2]; this.yaw = r[3] + [-HP, HP, PI, 0][best]; this.w = (best > 1 ? hx : hz) * 2; this.d = (best > 1 ? hz : hx) * 2; this.F = s[best]; this.B = s[best ^ 1]; var q = [[3, 2], [2, 3], [1, 0], [0, 1]][best]; this.R = s[q[0]]; this.L = s[q[1]];
    this.estate = !!(r[6] & 256); this.wet = !!(r[6] & 512); this.tall = (r[6] >> 10 & 15) * 6; this.area = this.w * this.d; this.c = Math.cos(this.yaw); this.s = Math.sin(this.yaw); this.seed = hash(this.x, this.z); this.n = 0; this.K = []; this.O = [];
  }
  var Q = Plan.prototype;
  Q.rnd = function () { this.n++; return hash(this.n * 1.37 + this.x * 0.71, this.z * 0.913 + this.n * 0.11); };
  Q.pick = function (a) { return a[Math.floor(this.rnd() * a.length)]; };
  Q.wx = function (x, z) { return this.x + x * this.c + z * this.s; }; Q.wz = function (x, z) { return this.z + z * this.c - x * this.s; };
  // x, z, half sizes: here a landmark's own walls stand on what the map calls open ground (tests/courts-check.js finds such places)
  var WALLED = [181, 2102, 31, 28, -319, 1551, 9, 18, -761, 1710, 14, 15, 785, 697, 9, 12, 638, 654, 12, 16,
    905, 218, 46, 12];   // (the last: people walk to Grand Central's doors there)
  var SITES = [778, -1093, 36, 34];   // houses pulled down since the City's model, dug up now: x, z, half sizes (Madison Av and E 59 St: cleared in December 2025)
  function dug(f) { for (var i = 0; i < SITES.length; i += 4) if (Math.abs(SITES[i] - f.x) < SITES[i + 2] && Math.abs(SITES[i + 1] - f.z) < SITES[i + 3]) return true; return false; }
  var PLAIN = [482, -1515, 60, 97];   // (and no murals, posters or tags on these walls: the zoo and the Arsenal)
  function plain(f) { for (var i = 0; i < PLAIN.length; i += 4) if (Math.abs(PLAIN[i] - f.x) < PLAIN[i + 2] && Math.abs(PLAIN[i + 1] - f.z) < PLAIN[i + 3]) return true; return false; }
  // is there room: nothing of the city's there, nothing of ours, no place a mission needs, and open ground under it
  Q.free = function (x, z, r) {
    var X = this.wx(x, z), Z = this.wz(x, z), i, o, k; if (RP.Rooms && RP.Rooms.front && RP.Rooms.front(X, Z, 9)) return false;   // (nothing stands before a room's front: a car has to get in)
    for (i = 0; i < this.O.length; i += 3) { o = this.O; if (Math.hypot(o[i] - X, o[i + 1] - Z) < o[i + 2] + r) return false; }
    for (i = 0; i < KEEP.length; i += 2) if (Math.abs(KEEP[i] - X) < 5 + r && Math.abs(KEEP[i + 1] - Z) < 5 + r) return false;
    for (i = 0; i < WALLED.length; i += 4) if (Math.abs(WALLED[i] - X) < WALLED[i + 2] + r && Math.abs(WALLED[i + 1] - Z) < WALLED[i + 3] + r) return false;
    for (i = 0; i < 5; i++) { k = kindAt(this.t, X + (i === 1 ? r : i === 2 ? -r : 0) * 0.7, Z + (i === 3 ? r : i === 4 ? -r : 0) * 0.7); if (k > 17 || k < 3 || !FLAT[k]) return false; } return true;
  };
  // a road has been laid over it since find.js cut it out (the FDR Drive on its true line: STRIP in worker.js)
  function eaten(f) { for (var i = 0, n = 0; i < 100; i++) if (kindAt(f.t, f.wx(((i % 10 + 0.5) / 10 - 0.5) * f.w, ((i / 10 | 0) / 9 - 0.5) * f.d), f.wz(((i % 10 + 0.5) / 10 - 0.5) * f.w, ((i / 10 | 0) / 9 - 0.5) * f.d)) === 0) n++; return n > 5; }
  function kindAt(t, x, z) { var i = Math.floor((x - t.x0) * 2), j = Math.floor((z - t.z0) * 2); if (i < 0 || j < 0 || i > 511 || j > 511) return C.kind(x, z) === 255 && !C.at(x, z) ? 3 : C.kind(x, z); return t.h[(j >> 1) * 256 + (i >> 1)] > 64 ? 254 : t.kinds[j * 512 + i]; }
  Q.take = function (x, z, r) { this.O.push(this.wx(x, z), this.wz(x, z), r); };
  Q.put = function (m, x, z, yaw, r, o) { if (r && !this.free(x, z, r)) return false; if (r) this.take(x, z, r); this.K.push(['add', m, x, z, yaw || 0, o]); return true; };
  ['net', 'paint', 'slab', 'line', 'sign', 'fence', 'solid', 'lamp', 'car'].forEach(function (f) { Q[f] = function () { if (this.kept && (f === 'fence' || f === 'solid' || f === 'net')) return; this.K.push([f].concat([].slice.call(arguments))); }; });
  // under a bridge or an elevated road
  Q.roofed = function (x, z) { var D = RP.Roads && RP.Roads.deck, y; if (!D) return false; y = RP.Roads.deck(this.wx(x, z), this.wz(x, z), 40); return y != null && y > 2.5; };
  // things the city itself draws: into the tile's props
  // a steel car lift, one car under it and up to two on its decks (what a full lot in Midtown looks like); the ones up there can't be taken (upstairs() below)
  Q.lift = function (x, z, yaw) { if (!this.free(x, z, 1.6)) return false; this.take(x, z, 0.9); this.K.push(['add', 'stacker', x, z, yaw], ['low', x, z]); var i, d; for (i = 0; i < 3; i++) if (this.rnd() < [0.85, 0.95, 0.7][i]) { d = i * 0.17; this.prop(3, x + Math.sin(yaw) * d, z + Math.cos(yaw) * d, yaw + (this.rnd() < 0.5 ? PI : 0), 0, 0, i ? C.floor(this.wx(x, z), this.wz(x, z)) + [0, 2.0, 4.0][i] : null); } return true; };
  Q.prop = function (k, x, z, yaw, a, b, y) { var X = this.wx(x, z), Z = this.wz(x, z), t = this.t; if (X < t.x0 || Z < t.z0 || X >= t.x0 + 256 || Z >= t.z0 + 256) return false; (t.more[k] = t.more[k] || []).push(X, y == null ? C.floor(X, Z) : y, Z, RP.M.wrap(this.yaw + (yaw || 0)), a || 0, b || 0); return true; };
  Q.tree = function (x, z, big) { if (this.t.real || this.roofed(x, z) || !this.free(x, z, 1.4)) return; this.take(x, z, 1.4); this.prop(0, x, z, this.rnd() * 6, this.pick([0, 0, 1, 1, 2, 3, 4, 5]), 2 + this.rnd() * (big || 5)); };
  Q.streetlamp = function (x, z, yaw) { if (this.roofed(x, z) || !this.free(x, z, 0.5)) return; this.take(x, z, 0.5); this.prop(2, x, z, yaw, this.lampKind == null ? 0 : this.lampKind, 0); };
  Q.bench = function (x, z, yaw) { if (this.free(x, z, 0.8)) { this.take(x, z, 0.8); this.prop(13, x, z, yaw, 0, 0); } };
  Q.parked = function (x, z, yaw) { if (!this.free(x, z, 1.6)) return false; this.prop(3, x, z, yaw, 0, 0); return true; };
  // grass and weeds along the edges and here and there
  Q.weeds = function (n, all) { for (var i = 0; i < n; i++) { var a = this.rnd(), b = this.rnd(), e = this.rnd(), x = (a - 0.5) * this.w * 0.96, z = (b - 0.5) * this.d * 0.96; if (e > (all || 0.3)) { if (this.rnd() * (this.w + this.d) < this.w) z = (this.F === 1 || this.rnd() < 0.5 ? -1 : 1) * (this.d / 2 - this.rnd() * 0.7); else x = (this.rnd() < 0.5 ? -1 : 1) * (this.w / 2 - this.rnd() * 0.7); } if (this.free(x, z, 0.15)) this.K.push(['add', this.rnd() < 0.08 ? 'bush' : 'tuft', x, z, this.rnd() * 6, { s: 0.6 + this.rnd() * 1.1, y: -0.12 }]); } };
  Q.dirtEdge = function (c) { var w = this.w, d = this.d; if (this.B) this.paint('dirt', 0, -d / 2 + 0.7, w, 1.7, 0, { c: c || '#6d6454' }); if (this.L) this.paint('dirt', -w / 2 + 0.7, 0, 1.7, d, 0, { c: c || '#6d6454' }); if (this.R) this.paint('dirt', w / 2 - 0.7, 0, 1.7, d, 0, { c: c || '#6d6454' }); };
  // walls of the houses beside: a mural, or a few tags. (the wall is looked for when it is built)
  Q.walls = function (mural) { if (plain(this)) return; var self = this; [['L', -this.w / 2, 0, -HP, this.d], ['R', this.w / 2, 0, HP, this.d], ['B', 0, -this.d / 2, PI, this.w]].forEach(function (s) { if (self[s[0]] !== 2 || s[4] < 7) return; if (self.rnd() < mural) self.K.push(['mural', s[1], s[2], s[3], Math.min(s[4] * 0.85, 14), 'mural' + (1 + Math.floor(self.rnd() * 4))]); else for (var i = 0; i < 2; i++) { var e = (self.rnd() - 0.5) * s[4] * 0.8; self.K.push(['mural', s[1] + (s[1] ? 0 : e), s[2] + (s[1] ? e : 0), s[3], 1.8 + self.rnd() * 1.3, 'tag' + (1 + Math.floor(self.rnd() * 2)), 0.5 + self.rnd() * 0.5]); } }); };
  // a fence round it, open where a building stands already; gate: how wide the way in is (at gx along the front)
  Q.around = function (o, gate, gx) { var w = this.w / 2 - 0.12, d = this.d / 2 - 0.12, g = gate ? [[w + gx - gate / 2, w + gx + gate / 2]] : null; if (this.F !== 2) this.fence([[-w, d], [w, d]], Object.assign({}, o, { gaps: g })); if (this.L !== 2) this.fence([[-w, -d], [-w, d]], o); if (this.R !== 2) this.fence([[w, d], [w, -d]], o); if (this.B !== 2) this.fence([[w, -d], [-w, -d]], o); };
  // a low iron fence: a net and its box
  Q.iron = function (x0, z0, x1, z1, h) { if (this.kept) return; var L = Math.hypot(x1 - x0, z1 - z0), yaw = Math.atan2(-(z1 - z0), x1 - x0); if (L < 0.6) return; this.net('iron', x0, 0, z0, yaw, L, h || 0.95, { tint: '#23272a' }); this.solid({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, hx: L / 2, hz: 0.04, y1: h || 0.95, yaw: yaw, mat: 'metal', see: true, thru: true }); };
  // a railing at the water
  Q.rail = function (x0, z0, x1, z1) { if (this.kept) return; var L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 2.4)), yaw = Math.atan2(-(z1 - z0), x1 - x0), i; for (i = 0; i < n; i++) this.K.push(['add', 'quayrail', x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n, yaw, { s: L / n / 2.4, sy: 1 }]); this.solid({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, hx: L / 2, hz: 0.05, y1: 1.12, yaw: yaw, mat: 'metal', see: true, thru: true }); };
  Q.water = function (fn) { var w = this.w / 2, d = this.d / 2; if (this.F === 3) fn.call(this, -w, d - 0.3, w, d - 0.3, 0, 1); if (this.B === 3) fn.call(this, w, -d + 0.3, -w, -d + 0.3, 0, -1); if (this.L === 3) fn.call(this, -w + 0.3, -d, -w + 0.3, d, -1, 0); if (this.R === 3) fn.call(this, w - 0.3, d, w - 0.3, -d, 1, 0); };

  // ------------------------------------------------------------------ the uses
  var USE = U.USE = {}, RUST = ['#7a4a32', '#38586e', '#8c2f26', '#566b46', '#8d8f8c', '#b5742c'];

  // car parks: rows at right angles to an aisle, painted bays, real cars in most of them
  // the bus companies' yards on the far West Side: buses wall to wall, nose to the fence
  USE.buses = function (f) {
    var along = f.w >= f.d, A = along ? f.w : f.d, V = along ? f.d : f.w, full = f.full[0] / 100, n = Math.floor((A - 2) / 3.45), rows = V < 27 ? [[-V / 2 + 7.2, 0]] : V < 42 ? [[-V / 2 + 7.2, 0], [V / 2 - 7.2, PI]] : [[-V / 2 + 7.2, 0], [-V / 2 + 20.2, 0], [V / 2 - 7.2, PI]], f1 = f;
    f.slab('asphalt', 0, 0, f.w, f.d, 0, { c: '#888d93' }); f.paint('cracks', 0, 0, f.w * 0.9, f.d * 0.9, 0, { p: 0.5 }); f.around({ h: 3.05, top: 'barb' }, 9, 0);
    rows.forEach(function (r, k) { for (var i = 0; i < n; i++) { var u = -A / 2 + 1 + (i + 0.5) * (A - 2) / n, p = along ? [u, r[0]] : [r[0], u], e = along ? [0, 1] : [1, 0], yaw = (along ? 0 : HP) + r[1]; if (f1.rnd() > (k === 1 && rows.length > 2 ? full * 0.6 : full) || [-5.4, 0, 5.4].some(function (m) { return !f1.free(p[0] + e[0] * m, p[1] + e[1] * m, 1.5); })) { f1.paint('oil', p[0], p[1], 1.6, 2.4, 0, { p: 0.6 }); continue; } f1.prop(3, p[0], p[1], yaw, 0, 0); f1.K.push(['low', p[0], p[1], 'bus']); } });
  };
  // the bus lot beside the Lincoln Tunnel's third tube: nose to tail along the street, and two rows along the ramp's wall (x, z, turn, in the city's metres)
  USE.coaches = function (f) {
    var P = [], i, W = PI - 1.134; for (i = 0; i < 5; i++) P.push([-1075.5, 421.8 + i * 3.2, HP]); for (i = 0; i < 4; i++) P.push([-1049 + i * 14.4, 421.8, HP], [-1049 + i * 14.4, 425.2, HP]); P.push([-1049, 428.6, HP], [-1034.6, 428.6, HP]);
    for (i = 0; i < 4; i++) P.push([-1053 + i * 12.6 - 1.5, 456.3 - i * 5.88 - 3.3, W]); for (i = 0; i < 2; i++) P.push([-1036 + i * 12.6 - 2.9, 448.4 - i * 5.88 - 6.4, W]);
    P.forEach(function (p) { if (f.prop(3, p[0] - f.x, p[1] - f.z, p[2], 0, 0)) f.K.push(['low', p[0] - f.x, p[1] - f.z, 'bus']); });
  };
  USE.parking = function (f) {   // (few: the yard beside the Arsenal in Central Park, for a handful of official cars: no booth, no signs)
    if (f.full && f.full[2] === 2) return USE.buses(f);
    var know = f.full, along = (f.w >= f.d) !== !!(know && know[1] && Math.min(f.w, f.d) > 8), A = along ? f.w : f.d, V = along ? f.d : f.w, T = along ? 0 : HP, few = Math.hypot(f.x - 474.5, f.z + 1432.5) < 12, full = few ? 0.2 : know ? know[0] / 100 : 0.35 + 0.55 * f.seed, rows = [], i, j, m, self = f, PB = 2.65;
    function at(u, v) { return along ? [u, v] : [v, u]; }
    f.slab(f.seed < 0.5 ? 'patchy' : 'asphalt', 0, 0, f.w, f.d, 0, { c: f.seed < 0.5 ? '#8d929a' : '#888d93' });
    if (V < 5.6) rows.push([0, 0, true]); else if (V < 11) rows.push([(along ? f.B : f.L) === 2 || (along ? f.F === 1 : f.R === 1) ? -V / 2 + 2.7 : V / 2 - 2.7, 1]); else if (V < 15.6) rows.push([-V / 2 + 2.7, 1]); else { m = Math.floor((V + 0.6) / 16); for (i = 0; i < m; i++) { var c = -V / 2 + (i + 0.5) * V / m, e = V / m / 2; rows.push([m > 1 && i ? c - e + 2.6 : -V / 2 + 2.7, 1], [m > 1 && i < m - 1 ? c + e - 2.6 : V / 2 - 2.7, -1]); } }
    var ends = f.F === 1 && !along ? 5.5 : 0, n = Math.floor((A - 1 - ends) / PB), u0 = -A / 2 + 0.5 + ((A - 1 - ends) - n * PB) / 2;
    rows.forEach(function (r, k) {
      if (r[2]) { var nn = Math.floor((A - 1) / 6.2); for (i = 0; i < nn; i++) { var p = at(-A / 2 + 0.5 + (i + 0.5) * 6.2, r[0]); if (self.rnd() < full) self.parked(p[0], p[1], along ? HP : 0); } p = at(0, r[0]); self.paint('bays', p[0], p[1], 2.4, nn * 6.2, along ? HP : 0, { p: 6.2, wear: 0.45, c: '#d8d3c2' }); return; }
      var q = at(u0 + n * PB / 2, r[0]); self.paint('bays', q[0], q[1], 5.0, n * PB, along ? HP : 0, { p: PB, wear: 0.35 + 0.3 * self.seed, c: self.seed > 0.75 ? '#e2b53a' : '#dedacb' });
      for (i = 0; i < n; i++) { p = at(u0 + (i + 0.5) * PB, r[0]); var edge = Math.abs(r[0]) > V / 2 - 3, face = (along ? (r[1] > 0 ? 0 : PI) : (r[1] > 0 ? HP : -HP)); if (know && know[2] && self.rnd() < full && self.lift(p[0], p[1], face)) continue; if (self.rnd() < full && self.parked(p[0] + (along ? 0 : (self.rnd() - 0.5) * 0.4), p[1] + (along ? (self.rnd() - 0.5) * 0.4 : 0), face + (self.rnd() < 0.7 ? PI : 0))) { if (self.rnd() < 0.2) self.paint('oil', p[0], p[1], 1.3, 1.7, 0, { p: 0.5 }); } else { if (self.rnd() < 0.6) self.paint('oil', p[0], p[1], 1.4, 1.9, 0, { p: 0.7 }); if (self.rnd() < 0.05) self.put('coney', p[0], p[1], 0, 0.4); }
        if (edge) { var b = at(u0 + (i + 0.5) * PB, r[0] - r[1] * 2.15); if (self.free(b[0], b[1], 0.2)) self.K.push(['add', 'wheelstop', b[0], b[1], along ? 0 : HP]); } }
    });
    if (!few && V > 11) { var aisle = rows.length > 1 ? (rows[0][0] + rows[1][0]) / 2 : V / 2 - 3.2; for (i = -1; i < 2; i += 2) { var pt = at(i * A * 0.24, aisle + i * 1.4); f.sign('arrow', pt[0], 0.014, pt[1], 0.75, 1.75, along ? i * HP : (i > 0 ? PI : 0), { flat: true, wear: 0.4 }); } }
    f.paint('cracks', 0, 0, f.w * 0.9, f.d * 0.9, 0, { p: 0.5 }); f.dirtEdge(); if (f.area > 260) f.paint('patch', (f.rnd() - 0.5) * f.w * 0.5, (f.rnd() - 0.5) * f.d * 0.5, 4 + f.rnd() * 4, 3 + f.rnd() * 3, 0.03, { c: '#6d6c69' });
    if (!few && f.F === 1 && f.area > 220 && V > 11) { var bx = f.w / 2 - 1.7; if (f.put('booth', bx, f.d / 2 - 1.7, PI, 1.5) || f.put('booth', -bx, f.d / 2 - 1.7, PI, 1.5)) { } if (f.put('signpost', -f.w / 2 + 1.5, f.d / 2 - 0.6, 0, 0.5)) { f.sign('park', -f.w / 2 + 1.5, 1.8, f.d / 2 - 0.56, 2.0, 1.8, 0); f.sign('park', -f.w / 2 + 1.5, 1.8, f.d / 2 - 0.64, 2.0, 1.8, PI); } }
    if (f.area > 420) { f.streetlamp(-f.w / 2 + 0.7, 0, HP); f.streetlamp(f.w / 2 - 0.7, 0, -HP); if (A > 45) { [-1, 1].forEach(function (s) { var p = at(s * A * 0.33, -V / 2 + 0.5); f.streetlamp(p[0], p[1], along ? 0 : HP); }); } }
    f.weeds(Math.min(26, f.area / 30), 0.05); f.walls(f.F === 1 ? 0.4 : 0.1);
  };

  // an empty lot behind chain link: dirt, weeds, what people have thrown over
  USE.vacant = function (f) {
    var i, n; f.slab('dirt', 0, 0, f.w, f.d, 0, { c: f.seed < 0.5 ? '#b0a38c' : '#a59c8c' }); f.paint('gravel', (f.rnd() - 0.5) * f.w * 0.3, 0, f.w * 0.7, f.d * 0.8, f.rnd(), { c: '#a39d90' }); if (f.rnd() < 0.6) f.slab('concrete', (f.rnd() - 0.5) * f.w * 0.4, (f.rnd() - 0.5) * f.d * 0.4, f.w * 0.4, f.d * 0.35, 0.02, { c: '#9b968c', y: 0.02, wear: 0.4 });
    f.paint('tyres', f.w * 0.1, f.d * 0.1, 2.6, f.d * 0.7, 0.1, { p: 1.6 }); f.around({ h: 2.44, top: f.seed > 0.7 ? 'razor' : null, tint: '#94938d' }, f.seed < 0.3 ? 3.2 : 0, f.w * 0.15);
    var J = [['tyreheap', 1.4], ['pallets', 0.9], ['heap', 1.8], ['drum', 0.4], ['crate', 0.7], ['bags', 0.8], ['planks', 1.2], ['block', 0.8], ['skip', 2.2], ['tyres', 0.5], ['pallet', 0.7]]; n = 6 + Math.min(16, f.area / 32); for (i = 0; i < n; i++) { var j = f.pick(J), e = f.rnd() < 0.7, x = (f.rnd() - 0.5) * (f.w - 3), z = e ? -f.d / 2 + 1.6 + f.rnd() * f.d * 0.25 : (f.rnd() - 0.5) * (f.d - 3); f.put(j[0], x, z, f.rnd() * 6, j[1], j[0] === 'skip' ? { tint: f.pick(RUST) } : j[0] === 'heap' ? { tint: f.pick(['#8d8171', '#7d7a74', '#a3957c']) } : null); }
    if (f.rnd() < 0.35 && f.area > 160) { x = (f.rnd() - 0.5) * (f.w - 5); z = -f.d * 0.1; if (f.free(x, z, 2)) { f.take(x, z, 2.2); f.car(f.pick(['van', 'saloon', 'wagon']), x, z, f.rnd() * 6, f.pick(['#8c8274', '#6b5a4c', '#5d6a6e'])); } }
    n = f.rnd() < 0.7 ? 1 + f.area / 180 : 0; for (i = 0; i < n; i++) f.tree((f.rnd() - 0.5) * (f.w - 3), -f.d / 2 + 1.5 + f.rnd() * f.d * 0.4, 3); f.weeds(Math.min(80, f.area / 5), 0.6); f.walls(0.65); if (f.F === 1) f.sign('keepout', -f.w * 0.25, 1.3, f.d / 2 - 0.06, 0.75, 0.5, 0);
  };

  // is there an entrance in a wall that looks into this lot? The very rule by which the walls' own shader puts the doors (facade.js, F.street)
  function entrance(f) {
    var t = f.t; if (!t.wallBuf || !t.wallBuf.byteLength || !RP.Facade || !RP.Facade.STYLES) return true; var I = t._wI || (t._wI = new Int16Array(t.wallBuf)), V = new Uint16Array(t.wallBuf), b = new Uint8Array(t.wallBuf), ox = t.x0 + 128, oz = t.z0 + 128, R = Math.hypot(f.w, f.d) / 2 + 20;
    for (var o = 0; o < I.length; o += 16) {
      var ax = I[o] / 64 + ox - f.x, az = I[o + 1] / 64 + oz - f.z; if (Math.abs(ax) > R || Math.abs(az) > R || V[o + 4] / 64 > 1) continue; var wf = b[o * 2 + 23], st = RP.Facade.STYLES[b[o * 2 + 16]]; if (!((wf & 12) || st && st.base !== 1 && (wf & 3) === 1)) continue;
      var dx = I[o + 2] / 64 + ox - f.x - ax, dz = I[o + 3] / 64 + oz - f.z - az, l = Math.hypot(dx, dz); if (l < 3.5) continue; for (var u = 0.15; u < 1; u += 0.35) { var x = ax + dx * u - dz / l * 1.3, z = az + dz * u + dx / l * 1.3; if (Math.abs(x * f.c - z * f.s) < f.w / 2 && Math.abs(x * f.s + z * f.c) < f.d / 2) return true; x += dz / l * 2.6; z -= dx / l * 2.6; if (Math.abs(x * f.c - z * f.s) < f.w / 2 && Math.abs(x * f.s + z * f.c) < f.d / 2) return true; }
    } return false;
  }
  // a painted plywood wall from place to place, pasted with bills; gap: [middle, width] left open along it
  function boards(f, x0, z0, x1, z1, tint, gap, bills) {
    var L = Math.hypot(x1 - x0, z1 - z0), yaw = Math.atan2(-(z1 - z0), x1 - x0), ux = (x1 - x0) / L, uz = (z1 - z0) / L; (gap ? [[0, gap[0] - gap[1] / 2], [gap[0] + gap[1] / 2, L]] : [[0, L]]).forEach(function (s) {
      var l = s[1] - s[0], n = Math.max(1, Math.round(l / 2.43)), i; if (l < 0.7) return; for (i = 0; i < n; i++) { var a = s[0] + l * i / n; f.K.push(['add', 'hoarding', x0 + ux * a, z0 + uz * a, yaw, { s: l / n / 2.43, sy: 1, tint: tint }]); }
      if (bills && f.rnd() < 0.85) for (a = s[0] + 0.5 + f.rnd() * 2; a + 3.3 < s[1]; a += 3.25 + (f.rnd() < 0.45 ? 0 : 1.5 + f.rnd() * 5)) { var m = a + 1.6; f.sign(f.pick(['bills', 'bills2', 'bills3']), x0 + ux * m - uz * 0.035, 0.62, z0 + uz * m + ux * 0.035, 3.2, 1.0, yaw, { wear: 0.3 }); }
    });
  }
  var PLYS = ['#2f5f45', '#2f5f45', '#27503c', '#2c4f7c', '#a98557', '#8f2f2a', '#4a4f52'];
  // boarded up: nobody has built here yet. Weeds and rubble behind, a container, a truck; the gate of chain link stands ajar
  USE.boarded = function (f) {
    var w = f.w / 2, d = f.d / 2, tint = PLYS[Math.floor(hash(f.z, f.x) * PLYS.length)], i, n, g = f.w > 9 ? [f.w * (f.seed < 0.5 ? 0.25 : 0.75), 3.4] : null, gx = g ? g[0] - w : 0;
    f.slab('dirt', 0, 0, f.w, f.d, 0, { c: '#a79a84' }); f.paint('gravel', (f.rnd() - 0.5) * w * 0.5, -d * 0.2, f.w * 0.6, f.d * 0.6, f.rnd() * 0.4, { c: '#98938a' }); f.slab('concrete', (f.rnd() - 0.5) * w, -d * 0.2, f.w * 0.35, f.d * 0.45, 0.02, { c: '#8f8b83', y: 0.02, wear: 0.5 }); if (g) f.paint('tyres', gx, d * 0.2, 2.6, f.d * 0.7, 0, { p: 1.6 });
    if (f.F !== 2) boards(f, -w, d - 0.12, w, d - 0.12, tint, g, true); if (f.L !== 2) boards(f, -w + 0.12, -d, -w + 0.12, d - 0.2, tint, null, f.L === 1); if (f.R !== 2) boards(f, w - 0.12, d - 0.2, w - 0.12, -d, tint, null, f.R === 1); if (f.B !== 2) boards(f, w, -d + 0.12, -w, -d + 0.12, tint, null, f.B === 1);
    if (g) { f.fence([[gx - 1.7, d - 0.15], [gx - 1.2, d - 1.75]], { h: 2.2 }); f.fence([[gx + 1.7, d - 0.15], [gx + 0.3, d - 1.0]], { h: 2.2 }); f.take(gx, d - 1.5, 1.7); }
    f.sign(f.seed < 0.45 ? 'site' : 'keepout', gx > 0 ? -w + 1.3 : w - 1.3, 0.9, d - 0.05, f.seed < 0.45 ? 1.4 : 0.75, f.seed < 0.45 ? 1.26 : 0.5, 0);
    var s = gx > 0 ? -1 : 1; if (f.d > 6.4 && f.w > 15 && f.rnd() < 0.55) { var cx = s * (w - 4.2); if (f.free(cx, -d + 1.9, 1.3) && f.free(cx - 2, -d + 1.9, 1.2) && f.free(cx + 2, -d + 1.9, 1.2)) { [-2, 0, 2].forEach(function (q) { f.take(cx + q, -d + 1.9, 1.4); }); f.K.push(['add', 'can20', cx, -d + 1.9, 0, { tint: f.pick(RUST) }]); } }
    if (f.w > 12 && f.rnd() < 0.6) { if (f.d > 8 && f.free(gx, -d + 3.4, 1.4) && f.free(gx, -d + 5, 1.4)) { f.take(gx, -d + 3.4, 1.6); f.take(gx, -d + 5, 1.6); f.car(f.pick(['van', 'van', 'towtruck']), gx, -d + 4.0, 0.06, f.pick(['#d9d6cc', '#8c8274', '#5d6a6e'])); } else f.parked(gx, -d + 2.4, HP); }
    var J = [['heap', 1.8], ['heap', 1.8], ['bricks', 0.8], ['pallets', 0.9], ['tyreheap', 1.4], ['drum', 0.4], ['planks', 1.2], ['block', 0.8], ['pipes', 1.7], ['skip', 2.2], ['bags', 0.8], ['pallet', 0.7]]; n = 3 + Math.min(12, f.area / 28); for (i = 0; i < n; i++) { var j = f.pick(J); f.put(j[0], (f.rnd() - 0.5) * (f.w - 2.4), -d + 1.2 + f.rnd() * Math.max(0.5, f.d - 3), f.rnd() * 6, j[1], j[0] === 'skip' ? { tint: f.pick(RUST) } : j[0] === 'heap' ? { tint: f.pick(['#8d8171', '#7d7a74', '#a3957c']) } : null); }
    if (f.rnd() < 0.5) f.tree((f.rnd() - 0.5) * (f.w - 4), -d + 1.8, 3); f.weeds(Math.min(60, 8 + f.area / 5), 0.5); f.walls(0.4);
  };

  // a garden its neighbours keep: beds, a shed, a table, a path from the gate
  USE.garden = function (f) {
    var i, j, x, z; f.slab('lawn', 0, 0, f.w, f.d, 0, { c: '#5f7139' }); f.slab('dirt', 0, 0, 1.7, f.d, 0, { c: '#a08c6c', y: 0.012 }); f.around({ h: 1.8, tint: '#3c5a46' }, 1.8, 0);
    for (i = -1; i < 2; i += 2) for (z = -f.d / 2 + 4; z < f.d / 2 - 2; z += 2.6) for (x = 2.5; x < f.w / 2 - 1.4; x += 3.3) if (f.rnd() < 0.62 && f.put('planter', i * x, z, 0, 1.0, { tint: '#ffffff' })) { var b = f.pick(['bedPink', 'bedWhite', 'bedYellow', 'bedRed', 'tuft', 'tuft', 'bush']); for (j = -1; j < 2; j += 2) f.K.push(['add', b, i * x + j * 0.55, z, f.rnd() * 6, { y: 0.25, s: 0.55 + f.rnd() * 0.3 }]); }
    f.put('yardshed', -f.w / 2 + 1.9, -f.d / 2 + 1.6, 0, 1.4, { tint: f.pick(['#7f9a8a', '#a3563f', '#6f87a3', '#c2a25c']) }); f.put('picnic', f.w / 2 - 2.2, -f.d / 2 + 2.2, 0.3, 1.3); f.put('bench', 0, 0, 0, 0); f.K.pop(); f.tree(f.w * 0.3, -f.d * 0.25, 4); f.tree(-f.w * 0.3, f.d * 0.2, 4); f.weeds(Math.min(40, f.area / 9), 0.5); f.walls(0.75); f.sign('garden', Math.min(2.2, f.w / 2 - 1), 0.5, f.d / 2 - 0.06, 1.3, 1.17, 0);
    for (i = 0; i < f.w / 2.4; i++) f.K.push(['add', 'bush', -f.w / 2 + 1 + i * 2.4, -f.d / 2 + 0.6, i, { s: 0.7 + f.rnd() * 0.4 }]);
  };

  // a building going up
  USE.site = function (f) {
    var nx = dug(f) ? 0 : Math.min(6, Math.floor((f.w - 4) / 6)), nz = Math.min(5, Math.floor((f.d - 7) / 6)), i, j, k, up = nx * nz > 1 ? 2 + Math.floor(f.rnd() * Math.min(7, 2 + f.tall / 8)) : 1, w = f.w / 2, d = f.d / 2, z0 = -d + 1 + nz * 3, tint = f.pick(['#2f6a55', '#2c4f7c', '#3a6b8c', '#7a3a32']), gx = w - 4.5;
    f.slab('dirt', 0, 0, f.w, f.d, 0, { c: '#b0a28a' }); f.paint('gravel', 0, d - 3, f.w * 0.95, 6, 0, { c: '#9a958a' }); f.paint('tyres', gx, d - 5, 3, 10, 0, { p: 1.8 }); f.paint('tyres', gx - 3, d - 4, 3, 9, 0.7, { p: 1.8 });
    // the hoarding, bills on it
    function run(x0, z0, x1, z1, gap, bills) { var L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 2.43)), yaw = Math.atan2(-(z1 - z0), x1 - x0); for (i = 0; i < n; i++) { var u = (i + 0.5) / n, x = x0 + (x1 - x0) * u; if (gap && Math.abs(x - gx) < 2.9) continue; f.K.push(['add', 'hoarding', x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n, yaw, { s: L / n / 2.43, sy: 1, tint: tint }]); if (bills && i % 3 === 1 && f.rnd() < 0.7) f.sign('bills', x, 0.55, z0 + 0.035, 2.3 * 1.4, 1.0, 0, { wear: 0.25 }); } }
    if (f.F !== 2) run(-w, d - 0.1, w, d - 0.1, true, true); if (f.L !== 2) run(-w + 0.1, -d, -w + 0.1, d); if (f.R !== 2) run(w - 0.1, d, w - 0.1, -d); if (f.B !== 2) run(w, -d + 0.1, -w, -d + 0.1); f.sign('site', -w + 2.2, 0.45, d - 0.06, 2.0, 1.8, 0);
    for (i = 0; i < nx; i++) for (j = 0; j < nz; j++) { var x = (i - (nx - 1) / 2) * 6 - 1, z = z0 + (j - (nz - 1) / 2) * 6, top = up - (hash(i + f.x, j + f.z) < 0.3 && up > 1 ? 1 : 0); if (!f.free(x, z, 2.6)) continue; f.take(x, z, 2.9); for (k = 0; k < top; k++) f.K.push(['add', k === top - 1 ? 'frametop' : 'frame', x, z, 0, { y: k * 3.41 }]); }
    var fz = z0 + nz * 3 + 0.15; if (nz) for (i = 0; i < nx * 6 / 2.1 - 1; i++) for (k = 0; k < Math.min(up * 1.7, 9); k++) if (hash(i, k + f.x) < 0.94) f.K.push(['add', 'scaffold', -nx * 3 - 1 + i * 2.1, fz, 0, { y: k * 2 }]); if (nz && nx > 1) f.net('debris', -nx * 3 - 1, 0.3, fz + 1.25, 0, nx * 3, Math.min(up * 3.4, 18), { tint: f.pick(['#2f7d4f', '#d0d3d4', '#c96a2a']), bulge: 1 });
    if (f.area > 700 && f.rnd() < 0.75) f.put('crane', -w + 3, d - 4.2, f.rnd() * 6, 2.3); f.put('digger', gx - 4.5, d - 4.5, 2 + f.rnd() * 2, 2.3); [['pipes', 1.7], ['rebar', 1.6], ['bricks', 0.8], ['bricks', 0.8], ['mixer', 0.6], ['loo', 0.8], ['skip', 2.2], ['planks', 1.2], ['genset', 1.4], ['heap', 1.9], ['pallets', 0.9], ['waterwall', 1], ['barrel', 0.5]].forEach(function (m) { for (k = 0; k < 4; k++) if (f.put(m[0], (f.rnd() - 0.5) * (f.w - 4), fz + 1.8 + f.rnd() * Math.max(1, d - fz - 3), m[1] > 1.3 ? HP + (f.rnd() - 0.5) * 0.5 : f.rnd() * 6, m[1], m[0] === 'skip' ? { tint: f.pick(RUST) } : m[0] === 'heap' ? { tint: '#8a7455' } : m[0] === 'bricks' ? { tint: f.pick(['#ffffff', '#d8c8b0']) } : null)) break; }); f.put('lighttower', -w + 1.6, fz + 2.2, 0.6, 1);
  };

  // materials, containers, trucks: where the city is low, and by the water
  USE.works = function (f) {
    var i, w = f.w / 2, d = f.d / 2, x, z; f.slab('patchy', 0, 0, f.w, f.d, 0, { c: '#a5a199' }); f.paint('cracks', 0, 0, f.w * 0.9, f.d * 0.9, 0, { p: 0.5 }); f.paint('tyres', 0, 0, 3, f.d * 0.8, 0.05, { p: 1.8 }); f.paint('gravel', w * 0.4, -d * 0.3, f.w * 0.4, f.d * 0.4, 0.2, { c: '#8a8578' });
    f.around({ h: 2.44, top: 'barb', cloth: f.rnd() < 0.3 ? '#2f4f3c' : null }, 6, 0);
    for (i = 0; i * 2.75 < f.w - 5 && f.area > 260; i++) { x = -w + 2.2 + i * 2.75; if (f.rnd() < 0.62 && f.free(x, -d + 4, 1.2) && f.free(x, -d + 6.2, 1.2)) { var big = f.d > 22 && f.rnd() < 0.4; z = -d + (big ? 6.8 : 3.9); f.take(x, z, 1.35); f.take(x, z + 2, 1.35); f.K.push(['add', big ? 'can40' : 'can20', x, z, HP, { tint: f.pick(RUST) }]); if (f.rnd() < 0.35) f.K.push(['add', big ? 'can40' : 'can20', x, z, HP, { y: 2.6, tint: f.pick(RUST) }]); } }
    var J = [['pallets', 0.9], ['pallets', 0.9], ['pipes', 1.7], ['drum', 0.4], ['drum', 0.4], ['stacker', 1.7], ['genset', 1.4], ['heap', 1.9], ['tyreheap', 1.4], ['planks', 1.2], ['bricks', 0.8], ['skip', 2.2], ['crate', 0.7], ['block', 0.8], ['jersey', 1.5]]; for (i = 0; i < Math.min(22, 3 + f.area / 60); i++) { var j = f.pick(J), s = f.rnd() < 0.5 ? -1 : 1; f.put(j[0], s * (w - 1.8 - f.rnd() * w * 0.45), (f.rnd() - 0.5) * (f.d - 4), f.rnd() < 0.5 ? 0 : HP, j[1], j[0] === 'skip' ? { tint: f.pick(RUST) } : j[0] === 'heap' ? { tint: f.pick(['#8d8171', '#7d7a74', '#a3957c']) } : null); }
    for (i = 0; i < Math.min(9, f.area / 220); i++) if (f.rnd() < 0.7) f.parked(w - 3.2, -d * 0.5 + i * 2.9, HP + (f.rnd() - 0.5) * 0.12); f.streetlamp(-w + 0.8, 0, HP); if (f.area > 700) f.streetlamp(w - 0.8, d * 0.4, -HP); f.dirtEdge(); f.weeds(Math.min(40, f.area / 25), 0.05); f.walls(0.15);
  };

  // behind the houses: a yard to each, board fences between them, everybody's things
  USE.backyards = function (f) {
    var along = f.w >= f.d, A = along ? f.w : f.d, V = along ? f.d : f.w, n = Math.max(1, Math.round(A / 6.4)), st = A / n, i, j; function at(u, v) { return along ? [u, v] : [v, u]; }
    for (i = 0; i < n; i++) {
      var u = -A / 2 + (i + 0.5) * st, k = f.rnd(), p = at(u, 0), sw = along ? st : V, sd = along ? V : st; if (k < 0.42) f.slab('lawn', p[0], p[1], sw, sd, 0, { c: f.pick(['#5f7139', '#6b7440', '#566b35']) }); else f.slab(f.pick(['pavers', 'concrete', 'brickold', 'concrete']), p[0], p[1], sw, sd, 0, { c: f.pick(['#a39a8c', '#98948b', '#8f7f72']) });
      if (i) { var m = Math.max(1, Math.round((V - 0.4) / 2.4)), l = (V - 0.4) / m; for (j = 0; j < m; j++) { p = at(u - st / 2, -V / 2 + 0.2 + (along ? j + 1 : j) * l); if (f.free(p[0], p[1], 0.2)) f.K.push(['add', 'woodfence', p[0], p[1], along ? HP : 0, { s: l / 2.4, sy: 1, tint: f.seed < 0.5 ? '#ffffff' : '#d8c9b2' }]); } if (!along) for (j = 0; j < m; j++) { } }
      function put(mn, a, b, r, o) { var q = at(u + a * (st / 2 - r - 0.2), b * (V / 2 - r - 0.2)); return f.put(mn, q[0], q[1], f.pick([0, HP, PI, 0.2]), r, o); }
      if (f.rnd() < 0.28 && st > 4 && V > 6) put('yardshed', f.rnd() < 0.5 ? -1 : 1, -1, 1.3, { tint: f.pick(['#7f9a8a', '#a3563f', '#6f87a3', '#b8a888']) }); if (f.rnd() < 0.4) put('picnic', 0, f.rnd() - 0.5, 1.2); else if (f.rnd() < 0.5) { put('chair', 0.2, 0.1, 0.35); put('chair', -0.4, 0.2, 0.35); } if (f.rnd() < 0.4) put('grill', 0.7, 0.5, 0.35);
      if (f.rnd() < 0.35 && V > 7) { p = at(u, 0.1 * V); f.K.push(['add', 'washing', p[0], p[1], along ? HP : 0, { s: Math.min(1, V / 7.5) }]); } if (f.rnd() < 0.5) put('planter', -0.9, 0.2, 0.9); if (f.rnd() < 0.3) put('bags', 0.9, 0.9, 0.6); if (f.rnd() < 0.5) { p = at(u + (f.rnd() - 0.5) * 2, (f.rnd() - 0.5) * V * 0.5); f.tree(p[0], p[1], 5); }
      for (j = 0; j < 4; j++) { p = at(u + (f.rnd() - 0.5) * st * 0.9, (f.rnd() < 0.5 ? -1 : 1) * (V / 2 - 0.6)); if (f.rnd() < 0.7 && f.free(p[0], p[1], 0.3)) f.K.push(['add', f.pick(['bush', 'bush', 'tuft', 'bedPink', 'ivybed']), p[0], p[1], f.rnd() * 6, { s: 0.6 + f.rnd() * 0.5 }]); }
    }
  };

  // paved ground between tall houses: planters, somewhere to sit, a tree or two
  // (one block, one paving: squares that touch match)
  USE.court = function (f) {
    var w = f.w / 2, d = f.d / 2, along = f.w >= f.d, A = along ? f.w : f.d, V = along ? f.d : f.w, b = hash(Math.floor(f.x / 90), Math.floor(f.z / 90)), P1 = [['pavers', '#c6cdd4'], ['hex', '#b4b9bd'], ['pavers', '#aeb3b8'], ['setts', '#b9bcbe']][Math.floor(b * 4)], i, k, n, u, v, q, self = f, c = f.seed * 7 % 1;
    function at(u, v) { return along ? [u, v] : [v, -u]; } function face(s) { return along ? (s > 0 ? 0 : PI) : (s > 0 ? HP : -HP); }   // (face: looking towards +v or -v)
    var gl = f.L === 1 ? 0 : 0.8, gr = f.R === 1 ? 0 : 0.8, gb = f.B === 1 ? 0 : 0.8, gf = f.F === 1 ? 0 : 0.8, y = 0.006 + f.seed * 0.005; f.slab(P1[0], (gr - gl) / 2, (gf - gb) / 2, f.w + gl + gr, f.d + gf + gb, 0, { c: P1[1], y: y });
    if (V > 7) { q = b > 0.75 ? '#d2d4d4' : '#8e9499'; n = Math.max(1, Math.round(A / 7.5)); for (i = 0; i <= n; i++) { u = -A / 2 + 0.3 + i * (A - 0.6) / n; k = at(u, 0); f.slab(b > 0.75 ? 'pavers' : 'setts', k[0], k[1], along ? 0.45 : V, along ? V : 0.45, 0, { c: q, y: y + 0.004 }); } [-1, 1].forEach(function (s) { k = at(0, s * (V / 2 - 0.3)); f.slab(b > 0.75 ? 'pavers' : 'setts', k[0], k[1], along ? A : 0.45, along ? 0.45 : A, 0, { c: q, y: y + 0.005 }); }); }
    function green(x, z, yaw) { if (!f.free(x, z, 1.3)) return; f.take(x, z, 1.4); f.K.push(['add', 'pzbox', x, z, yaw]); var C = Math.cos(yaw), Z = Math.sin(yaw), l = f.pick([['bush', 'bush', 'bush'], ['bush', 'bedWhite', 'bush'], ['bedPink', 'bush', 'bedPink'], ['bedYellow', 'bedRed', 'bedYellow']]); for (var j = -1; j < 2; j++) f.K.push(['add', l[j + 1], x + j * 0.85 * C, z - j * 0.85 * Z, f.rnd() * 6, { y: 0.4, s: l[j + 1] === 'bush' ? 0.62 : 0.85 }]); }
    function tree(x, z, big) { if (f.roofed(x, z) || !f.free(x, z, 1.2)) return false; f.take(x, z, 1.2); f.K.push(['add', 'pzpit', x, z, 0]); f.prop(0, x, z, Math.floor(f.rnd() * 4) * HP, Math.floor(b * 40) % 6, 2 + f.rnd() * (big || 3)); return true; }
    if (V < 5) { n = Math.max(1, Math.round(A / 7)); for (i = 0; i < n; i++) { u = -A / 2 + (i + 0.5) * A / n; v = V > 3.2 ? ((along ? f.B : f.L) === 2 ? -V / 2 + 0.95 : V / 2 - 0.95) : 0; k = at(u, v); if (V > 2.6) green(k[0], k[1], along ? 0 : HP); } if (f.B === 2 && f.F !== 1 && f.w > 9) { f.put('dumpster', w - 1.6, -d + 1.1, 0, 1.0, { tint: '#2f5a45' }); f.put('bags', w - 3.6, -d + 0.9, 0, 0.6); } return; }
    // the middle, if it is a real square
    var mid = V >= 13 && A >= 13; if (mid) {
      if (c < 0.22) f.put('pzball', 0, 0, 0, 2.7); else if (c < 0.62) f.put(['pzhoops', 'pzstones', 'pzribbon'][Math.floor(f.rnd() * 3)], 0, 0, f.rnd() * 6, 1.4);
      else if (c < 0.82) { k = at(0, -V * 0.12); if (f.put('pzkiosk', k[0], k[1], face(1), 1.9)) { var C2 = Math.cos(face(1)), S2 = Math.sin(face(1)); f.K.push(['sign', 'pzcoffee', k[0] + S2 * 1.11, 2.42, k[1] + C2 * 1.11, 2.1, 0.4, face(1)]); } for (i = 0; i < 6; i++) { k = at(-4.2 + (i % 3) * 4.2, -V * 0.12 + 4 + Math.floor(i / 3) * 2.8 + f.rnd() * 0.5); if (f.put('pzcafe', k[0], k[1], f.rnd() * 6, 1.1) && i % 2 === 0) f.K.push(['add', 'parasol', k[0], k[1], f.rnd() * 6]); } }
      else for (i = 0; i < Math.min(5, A / 9); i++) { k = at((i - (Math.min(5, Math.floor(A / 9)) - 1) / 2) * 7, 0); if (!f.free(k[0], k[1], 1.7)) continue; f.take(k[0], k[1], 1.8); f.K.push(['add', 'pzring', k[0], k[1], 0]); f.prop(0, k[0], k[1], i, Math.floor(b * 40) % 6, 4 + f.rnd() * 4, 0.55); }
    }
    // trees in a row along the long sides, a bench between two of them, green boxes and lamps
    var rows = V >= 10 ? [-1, 1] : [(along ? f.B : f.L) === 2 ? -1 : 1]; n = Math.max(1, Math.round(A / 7.5)); rows.forEach(function (s) {
      var e = V / 2 - (V >= 10 ? 2.1 : 1.6), doors = s > 0 ? (along ? f.F : f.R) === 2 : (along ? f.B : f.L) === 2;
      for (i = 0; i < n; i++) { u = -A / 2 + (i + 0.5) * A / n; k = at(u, s * e); if (doors && f.rnd() < 0.45) green(k[0], k[1], along ? 0 : HP); else tree(k[0], k[1], V > 18 ? 6 : 3); if (i < n - 1) { k = at(u + A / n / 2, s * e); if ((i + (s > 0 ? 1 : 0)) % 3 === 1) f.streetlamp(k[0], k[1], face(-s)); else f.bench(k[0], k[1], face(-s)); } }
    });
    if (V > 26 && A > 26) [-0.27, 0.27].forEach(function (t) { for (i = -1; i < 2; i += 2) { k = at(i * A * 0.27, t * V); green(k[0], k[1], along ? 0 : HP); k = at(i * A * 0.27, t * V + (t > 0 ? -1.6 : 1.6)); f.bench(k[0], k[1], face(t > 0 ? -1 : 1)); } });
    // at the street: flags before a tall house, posts, a rack for bicycles, a bin
    if (f.F === 1) { if (f.tall > 35 && f.w > 16 && f.d > 9) for (i = -1; i < 2; i++) f.put('pzflag', w * 0.55 + i * 2.6, d - 3.6, 0.3, 0.5); if (f.w > 9) { if (f.free(-w + 2, d - 0.8, 0.5)) { f.take(-w + 2, d - 0.8, 0.5); f.prop(4, -w + 2, d - 0.8, 0); } if (f.free(-w + 4.5, d - 0.9, 0.9)) { f.take(-w + 4.5, d - 0.9, 0.9); f.prop(12, -w + 4.5, d - 0.9, 0); } for (i = 0; i < f.w / 2.4 && f.seed < 0.5; i++) f.put('pzpost', -w + 1 + i * 2.4, d - 0.25, 0, 0.15); } }
    if (f.B === 2 && f.F !== 1) f.put('dumpster', w - 1.6, -d + 1.1, 0, 1.0, { tint: '#2f5a45' });
  };

  // the front of a house, a narrow strip along the street
  USE.front = function (f) {
    var w = f.w / 2, d = f.d / 2, i; if (f.tall > 30 || f.seed < 0.25) { if (f.d > 5.4 && f.w > 9) for (i = 0; i < f.w / 9 - 0.6; i++) { var tx = -w + 5 + i * 9; if (i % 3 === 2) f.put('ring', tx, d - 1.6, 0, 1.0); else f.tree(tx + 3.4, 0.2, 3); if (i % 3 === 0) f.bench(tx + 0.4, -0.3, 0); } if (f.w > 14) for (i = 0; i < f.w / 11; i++) f.put('planter', -w + 3 + i * 11, d - 1.1, 0, 1.2, { sy: 1.4 }) && f.K.push(['add', 'bush', -w + 2.5 + i * 11, d - 1.1, i, { y: 0.35, s: 0.7 }], ['add', 'bush', -w + 3.6 + i * 11, d - 1.1, i, { y: 0.35, s: 0.75 }]); return; }
    // little gardens behind iron, a way to each door
    var n = Math.max(1, Math.round(f.w / 6.2)), st = f.w / n; for (i = 0; i < n; i++) { var x = -w + (i + 0.2) * st, L = st * 0.62; if (!f.free(x + L / 2, 0, 0.6) || !f.free(x + 0.3, d - 0.5, 0.2)) continue; f.slab('lawn', x + L / 2, -0.15, L, f.d - 0.6, 0, { c: '#5a6b36' }); f.iron(x, d - 0.45, x + L, d - 0.45); f.iron(x, -d + 0.2, x, d - 0.45); f.iron(x + L, d - 0.45, x + L, -d + 0.2); for (var j = 0; j < 3; j++) f.K.push(['add', f.pick(['bush', 'bush', 'bedPink', 'bedWhite', 'ivybed', 'tuft']), x + 0.5 + f.rnd() * (L - 1), (f.rnd() - 0.6) * f.d * 0.5, f.rnd() * 6, { s: 0.5 + f.rnd() * 0.5 }]); }
  };

  // the grounds between an estate's towers: lawns behind a low rail, trees, benches along the paths
  USE.estate = function (f) {
    var w = f.w / 2 - 1, d = f.d / 2 - 1, i, n; if (w < 2 || d < 2) return; f.slab('lawn', 0, 0, w * 2, d * 2, 0, { c: f.pick(['#5f7139', '#667238', '#5a6d38']) }); f.paint('dirt', (f.rnd() - 0.5) * w, (f.rnd() - 0.5) * d, w * 0.8, d * 0.6, 0.3, { c: '#8b7c62', p: 1 });
    f.iron(-w, d, w, d, 0.5); f.iron(w, d, w, -d, 0.5); f.iron(w, -d, -w, -d, 0.5); f.iron(-w, -d, -w, d, 0.5);
    n = Math.min(12, 1 + f.area / 85); for (i = 0; i < n; i++) f.tree((f.rnd() - 0.5) * (w * 2 - 2), (f.rnd() - 0.5) * (d * 2 - 2), 9); for (i = 0; i < Math.min(10, f.area / 60); i++) { var x = (f.rnd() - 0.5) * w * 1.8, z = (f.rnd() < 0.5 ? -1 : 1) * (d - 0.7); if (f.free(x, z, 0.4)) f.K.push(['add', f.pick(['bush', 'bush', 'tuft', 'bedYellow']), x, z, f.rnd() * 6, { s: 0.6 + f.rnd() * 0.5 }]); }
    if (f.w > 14) { f.bench(-w * 0.4, d + 0.55, 0); f.bench(w * 0.4, d + 0.55, 0); } if (f.area > 900) f.streetlamp(0, d + 0.6, 0);
  };

  // a garden court under trees that really stand there (f.trees: where, in the lot's frame): ivy and shrubs round the trunks, a path where there is room for one, benches along it
  USE.grove = function (f) {
    var along = f.w >= f.d, A = along ? f.w : f.d, V = along ? f.d : f.w, i, j, k, p, v = 0, best = -1; function at(u, q) { return along ? [u, q] : [q, -u]; }
    f.slab('lawn', 0, 0, f.w, f.d, 0, { c: f.pick(['#4c5c33', '#56643a', '#495a36']) }); f.trees.slice(0, 24).forEach(function (t) { if (Math.abs(t[0]) < f.w / 2 - 1.2 && Math.abs(t[1]) < f.d / 2 - 1.2) f.paint('dirt', t[0], t[1], 2.4, 2.4, 0, { c: '#6e6049', p: 0.9 }); });
    var T = f.trees.map(function (t) { return along ? [t[0], t[1]] : [-t[1], t[0]]; });
    for (i = -4; i < 5; i++) { p = i / 4 * (V / 2 - 1.1); var m = 9; for (j = 0; j < T.length; j++) m = Math.min(m, Math.abs(T[j][1] - p)); m -= Math.abs(i) * 0.05; if (m > best) { best = m; v = p; } }
    var walk = V > 5 && best > 1.0; if (walk) { k = at(0, v); f.slab(f.seed < 0.5 ? 'pavers' : 'brickold', k[0], k[1], along ? A : 1.7, along ? 1.7 : A, 0, { c: f.seed < 0.5 ? '#a9a59a' : '#8a7d74', y: 0.014 }); }
    if (walk) for (i = -A / 2 + 3.5; i < A / 2 - 2; i += 8 + f.rnd() * 3) { var s = v > 0 ? -1 : 1; k = at(i, v + s * 1.3); if (f.free(k[0], k[1], 0.8)) f.bench(k[0], k[1], along ? (s > 0 ? PI : 0) : (s > 0 ? -HP : HP)); }
    function plant(x, z, big) { if (Math.abs(x) > f.w / 2 - 0.4 || Math.abs(z) > f.d / 2 - 0.4 || walk && Math.abs((along ? z : x) - v) < 1.25 || !f.free(x, z, 0.3)) return; f.K.push(['add', f.pick(['ivybed', 'ivybed', 'bush']), x, z, f.rnd() * 6, { s: (big ? 0.8 : 0.55) + f.rnd() * 0.5 }]); }
    f.trees.slice(0, 24).forEach(function (t) { for (j = 0; j < 4; j++) { var a = f.rnd() * 6.28, r = 0.9 + f.rnd() * 1.3; plant(t[0] + Math.cos(a) * r, t[1] + sin(a) * r); } });
    for (i = 0; i < Math.min(44, (f.w + f.d) / 1.4); i++) { p = f.rnd() < f.w / (f.w + f.d) ? [(f.rnd() - 0.5) * f.w, (f.rnd() < 0.5 ? -1 : 1) * (f.d / 2 - 0.6)] : [(f.rnd() < 0.5 ? -1 : 1) * (f.w / 2 - 0.6), (f.rnd() - 0.5) * f.d]; plant(p[0], p[1], true); }
    if (f.F === 1) { var g = !along && walk ? v : 0, w = f.w / 2; f.iron(-w, f.d / 2 - 0.1, g - 1, f.d / 2 - 0.1); f.iron(g + 1, f.d / 2 - 0.1, w, f.d / 2 - 0.1); } if (f.area > 260 && walk) { k = at(0, v + (v > 0 ? -1.4 : 1.4)); if (f.free(k[0], k[1], 0.4)) f.streetlamp(k[0], k[1], 0); } f.weeds(Math.min(50, f.area / 7), 0.4);
  };

  // courts for basketball, tennis and handball; side by side where there's room
  USE.court10 = function (f) {
    var along = f.w >= f.d, A = along ? f.w : f.d, V = along ? f.d : f.w, T = along ? HP : 0, k = f.rnd(), i; function at(u, v) { return along ? [u, v] : [v, u]; }
    if (f.real) { gray(f); } var C1 = f.real ? ['#77797a'] : ['#3f6b57', '#4a6f8c', '#8c4a3a', '#5b7a52', '#6b6f73'], C2 = ['#2f5548', '#2f4f6b', '#a86a42', '#7c4038', '#55585c'], base = f.pick(C1), key = f.pick(C2); f.slab('asphalt', 0, 0, f.w, f.d, 0, { c: base }); f.paint('cracks', 0, 0, f.w * 0.9, f.d * 0.9, 0, { p: 0.4 });
    var tennis = A >= 27 && V >= 13 && k < 0.42, n, p, real = f.real; if (real) tennis = false;
    if (real) ; else if (tennis) { n = Math.max(1, Math.floor(A / 17)); var side = A / n >= 13 && V >= 27; if (!side) n = Math.max(1, Math.floor(V / 14)); for (i = 0; i < n; i++) { var o = side ? at(-A / 2 + (i + 0.5) * A / n, 0) : at(0, -V / 2 + (i + 0.5) * V / n), y = side ? T - HP : T; f.paint('tennis', o[0], o[1], 13, 26, y, { c: '#3f7a5e' }); var cx = Math.cos(y), sx = Math.sin(y); f.net('tennis', o[0] - cx * 6.4, 0, o[1] + sx * 6.4, y, 12.8, 1.0, { bulge: 1 }); f.solid({ x: o[0], z: o[1], hx: 6.4, hz: 0.04, y1: 0.95, yaw: y, mat: 'cloth', see: true, thru: true }); [-1, 1].forEach(function (s) { f.K.push(['add', 'netpost', o[0] + s * cx * 6.4, o[1] - s * sx * 6.4, 0]); }); } }
    else if (A >= 16 && V >= 8.5) { n = Math.max(1, Math.floor(A / 16) >= 2 && V >= 24 ? Math.floor(A / 16.5) : 1); var cross = n > 1, wv = cross ? A / n : V; for (i = 0; i < n; i++) { p = cross ? at(-A / 2 + (i + 0.5) * wv, 0) : [0, 0]; var len = Math.min(28.6, (cross ? V : A) - 0.8), wid = Math.min(15.2, wv - 0.8), ya = cross ? T - HP : T; f.paint('hoops', p[0], p[1], wid, len, ya, { c: key, p: 1 + Math.floor(f.rnd() * 3) }); [-1, 1].forEach(function (s) { var z = s * (len / 2 - 0.65); f.put('hoop', p[0] + sin(ya) * z, p[1] + Math.cos(ya) * z, ya + (s > 0 ? PI : 0), 0.15); }); } }
    else { p = at(-A / 2 + 0.8, 0); f.put('handwall', p[0], p[1], T, 0.2); var q = at(-A / 2 + 1 + 5.4, 0); f.paint('handball', q[0], q[1], 6.6, 10.8, T + PI, {}); }
    var gw = Math.min(2.4, f.w * 0.3); if (real) pen(f, gw); else if (!f.kept) f.K.push(['fence', [[-f.w / 2 - 0.4, f.d / 2 + 0.4], [f.w / 2 + 0.4, f.d / 2 + 0.4], [f.w / 2 + 0.4, -f.d / 2 - 0.4], [-f.w / 2 - 0.4, -f.d / 2 - 0.4], [-f.w / 2 - 0.4, f.d / 2 + 0.4]], { h: 3.4, tint: '#6f7a74', gaps: [[2, 2 + gw + 1.4], [f.w + f.d + 2, f.w + f.d + 5]] }]);
    f.sign('court', f.w / 2 - 2.2, 1.2, f.d / 2 + 0.46, 1.1, 0.92, 0); for (i = 0; i < 2; i++) { p = at((i ? 1 : -1) * A * 0.2, V / 2 - 0.45); if (V > 14.6 || !tennis) f.put('ybench', p[0], p[1], along ? PI : -HP, 0.5); } if (f.area > 300) { p = at(0, V / 2 + 1.3); f.streetlamp(p[0], p[1], along ? PI : -HP); }
  };

  // The city's real courts, each where it lies, as big as it is and in its own paint (assets/yards/courts.json, tools/yards/courts.py). They are planned before the lots of their tile;
  // a lot one of them lies in keeps its fence, benches and lamps but gets no court of its own
  function gray(f) { f.real.forEach(function (c) { if (c[9] > 0) f.around = c[9]; }); if (f.around && f.around !== 6) f.slab('asphalt', 0, 0, f.w, f.d, 0, { c: Y.COURT[f.around], y: 0.014 }); }
  function on(c, X, Z, m) { var dx = X - c[1], dz = Z - c[2], s = sin(c[3]), o = Math.cos(c[3]); return Math.abs(dx * s + dz * o) < c[4] / 2 + m && Math.abs(dx * o - dz * s) < c[5] / 2 + m; }
  function near(t, x, z, r) { var out = [], i = t.x0 / 256, j = t.z0 / 256, a, b; for (a = -1; a < 2; a++) for (b = -1; b < 2; b++) (REAL[(i + a) + '_' + (j + b)] || []).forEach(function (c) { if (Math.hypot(c[1] - x, c[2] - z) < r + c[4] / 2) out.push(c); }); return out; }
  // its fence, side by side: none where a court runs on over the lot's edge
  function pen(f, gw) {
    if (f.kept) return; var w = f.w / 2 + 0.4, d = f.d / 2 + 0.4, P = [[-w, d], [w, d], [w, -d], [-w, -d]], i, j; for (i = 0; i < 4; i++) { var a = P[i], b = P[(i + 1) % 4], hit = 0; for (j = 0; j <= 24; j++) { var X = f.wx(a[0] + (b[0] - a[0]) * j / 24, a[1] + (b[1] - a[1]) * j / 24), Z = f.wz(a[0] + (b[0] - a[0]) * j / 24, a[1] + (b[1] - a[1]) * j / 24); if (f.real.some(function (c) { return on(c, X, Z, -0.5); })) hit++; } if (!hit) f.K.push(['fence', [a, b], { h: 3.4, tint: '#6f7a74', gaps: i % 2 ? [] : [[2, 3.4 + gw]] }]); }
  }
  USE.ballcourt = function (f) {
    var c = f.court, k = c[0], L = c[4], W = c[5], q = c[6] < 0 ? f.pick(k === 't' ? [1, 1, 2, 0] : k === 'h' ? [6, 0, 6] : [0, 0, 0, 1, 2, 3]) : c[6], key = c[7], how = c[8], one = c[10] === 1, s, e, i, up = 0;
    if (c[6] < 0 && q && k === 'b') { key = f.pick([3, 2, 0, 4]); how = 2; } if (key === q) how = 0;
    if (RP.Parks && RP.Parks.at && RP.Parks.at(f.x, f.z)) { up = 0.04; for (i = 0, e = 0; i < 12; i++) { var an = i / 6 * PI, rx = Math.max(-1, Math.min(1, sin(an) * 1.5)) * (W / 2 + 1.3), rz = Math.max(-1, Math.min(1, Math.cos(an) * 1.5)) * (L / 2 + 1.3); if (kindAt(f.t, f.wx(rx, rz), f.wz(rx, rz)) === 10) e++; } if (e > 9) f.slab('asphalt', 0, 0, W + 2.8, L + 2.8, 0, { c: Y.COURT[Math.max(0, c[9])], y: 0.042 }); }
    if (k === 'b') {
      f.paint('hoops', 0, 0, W, L, 0, { c: Y.COURT[q], p: 100 * (Math.max(0, key) + 1) + (one ? 10 : 0) + (how || 1), y: 0.012 + up, wear: q || how ? 0.2 : 0.35 });
      for (s = one ? 1 : -1; s < 2; s += 2) f.put('hoop', 0, -s * (L / 2 - 0.65), s > 0 ? 0 : PI, 0.1);
    } else if (k === 't') {
      f.paint('tennis', 0, 0, Math.max(W, 11.2), Math.max(L, 24), 0, { c: Y.COURT[q || 1], y: 0.012 + up }); f.net('tennis', -6.1, 0, 0, 0, 12.2, 1.0, { bulge: 1 }); f.solid({ x: 0, z: 0, hx: 6.1, hz: 0.04, y1: 0.95, yaw: 0, mat: 'cloth', see: true, thru: true }); f.put('netpost', -6.1, 0, 0, 0.1); f.put('netpost', 6.1, 0, 0, 0.1);
    } else if (k === 'h') {   // a wall between two courts that stand back to back is one wall
      f.slab('concrete', 0, 0, W, L, 0, { c: q === 6 || !q ? '#b9b6ad' : Y.COURT[q], y: 0.014 + up }); f.paint('handball', 0, -L / 2 + 5.6, 6.6, 10.8, PI, { y: 0.02 + up });
      var x = f.wx(0, -L / 2), z = f.wz(0, -L / 2); if (!(f.t._hw = f.t._hw || []).some(function (p) { return Math.hypot(p[0] - x, p[1] - z) < 2.6; })) { f.t._hw.push([x, z]); f.put('handwall', 0, -L / 2 + 0.2, 0, 0.1); }
    } else {
      f.slab('asphalt', 0, 0, W, L, 0, { c: Y.COURT[q], y: 0.014 + up }); e = Math.min(9, L / 2 - 0.4); i = Math.min(4.5, W / 2 - 0.3); var o = { c: '#e4e2d8', wear: 0.2, y: 0.02 + up }; f.line(-i, -e, i, -e, 0.06, o); f.line(-i, e, i, e, 0.06, o); f.line(-i, -e, -i, e, 0.06, o); f.line(i, -e, i, e, 0.06, o); f.line(-i, 0, i, 0, 0.06, o); f.line(-i, -3, i, -3, 0.06, o); f.line(-i, 3, i, 3, 0.06, o); f.put('netpost', -i - 0.5, 0, 0, 0.1, { sy: 2.1 }); f.put('netpost', i + 0.5, 0, 0, 0.1, { sy: 2.1 });
    }
  };

  // What the map calls grass and the flights show paved: school yards and playgrounds (assets/yards/paved.json, tools/yards/paved.py). The tile's ground takes the other kind before anything is planned
  function regrade(t) {
    var A = ASPH[t.k], g = t.ground && t.ground.geometry; if (!g) return; var D = g.attributes.aP.data.array, i, j, n = 0;
    // what is left between the walk and what stands on a lot is flags in New York, not tar (the parking lots, yards and sites bring their own ground)
    for (i = 0; i < D.length; i += 6) if (D[i + 3] >> 8 === 3) { D[i + 3] = 256 + (D[i + 3] & 255); n++; }
    var at = 0; return function go() { if (A && at < A.length) one(A[at++]); if (A && at < A.length) return go; if (n) g.attributes.aP.data.needsUpdate = true; return null; };   // (one of them a frame: js/city/city.js)
    function one(p) {
      var P = [], b = [1e9, 1e9, -1e9, -1e9], K = p[0]; for (i = 1; i < p.length; i += 2) { P.push([p[i] / 4, p[i + 1] / 4]); b = [Math.min(b[0], p[i] / 4), Math.min(b[1], p[i + 1] / 4), Math.max(b[2], p[i] / 4), Math.max(b[3], p[i + 1] / 4)]; }
      function inside(x, z, m) { if (x < b[0] - m || z < b[1] - m || x > b[2] + m || z > b[3] + m) return false; var c = false, k, l; for (k = 0, l = P.length - 1; k < P.length; l = k++) { var a = P[k], e = P[l]; if (a[1] > z !== e[1] > z && x < (e[0] - a[0]) * (z - a[1]) / (e[1] - a[1]) + a[0]) c = !c; if (m) { var dx = e[0] - a[0], dz = e[1] - a[1], u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(a[0] + dx * u - x, a[1] + dz * u - z) < m) return true; } } return c; }
      for (i = 0; i < D.length; i += 6) if ((D[i + 3] >> 8 === 4 || D[i + 3] >> 8 === 10) && inside(D[i] / 64 + 128, D[i + 2] / 64 + 128, 0.45)) { D[i + 3] = K * 256 + (D[i + 3] & 255); n++; }
      for (j = Math.max(0, b[1] * 2 | 0); j < Math.min(512, b[3] * 2 + 1); j++) for (i = Math.max(0, b[0] * 2 | 0); i < Math.min(512, b[2] * 2 + 1); i++) if (t.kinds[j * 512 + i] === 4 && inside((i + 0.5) / 2, (j + 0.5) / 2, 0)) t.kinds[j * 512 + i] = K === 7 ? 10 : 6;   // (as high as it was: a car park's own class lies at the road's level)
    }
  }
  // A school yard as the flights show it: [what, x, z ...] in the world's metres, angles in degrees (tools/yards/schools.json). s a painted piece, o a disc, O a circle, * a star, f a turf field, r a running loop
  // round it, k a small court's lines, c a parked car, g w j b p h: climber, swings, springer, bench, sprinkler, hoop
  USE.schoolyard = function (f) {
    var X = f.x, Z = f.z, up = 0; function col(k) { return Y.COURT[k]; } f.items.forEach(function (e, n) {
      var k = e[0], x = e[1] - X, z = e[2] - Z, a = (e[5] || 0) * PI / 180, y = 0.012 + n * 0.0012 + up, d; if (kindAt(f.t, e[1], e[2]) === 254) return;
      if (k === 's') f.slab('asphalt', x, z, e[3], e[4], a, { c: col(e[6]), y: y }); else if (k === 'o') f.paint('ring', x, z, e[3] * 2, e[3] * 2, 0, { c: col(e[4]), p: e[3], y: y, wear: 0.1 }); else if (k === 'O') f.paint('ring', x, z, e[3] * 2, e[3] * 2, 0, { c: col(e[4]), p: e[5], y: y }); else if (k === '*') f.paint('star', x, z, e[3] * 2, e[3] * 2, e[1], { c: col(e[4]), y: y, wear: 0.1 });
      else if (k === 'r') f.paint('loop', x, z, e[3], e[4], a, { c: col(e[7]), p: e[6], y: y, wear: 0.1 });
      else if (k === 'f') { f.slab('lawn', x, z, e[3], e[4], a, { c: '#5d7a4c', y: y }); if (e[6]) { d = { c: '#e9e8dd', wear: 0.12, y: y + 0.004 }; f.paint('loop', x, z, e[3] - 2, e[4] - 2, a, Object.assign({ p: 0.12 }, d)); f.paint('ring', x, z, 9, 9, 0, Object.assign({ p: 0.12 }, d)); var c0 = Math.cos(a), s0 = sin(a), h = e[3] / 2 - 1; f.line(x - h * c0, z + h * s0, x + h * c0, z - h * s0, 0.12, d); } }
      else if (k === 'k') { var c = Math.cos(a), s = sin(a), w = e[3] / 2 - 0.3, l = e[4] / 2 - 0.4, o = { c: '#dedcd2', wear: 0.2, y: y + 0.006 }, L = function (u0, v0, u1, v1) { f.line(x + u0 * c + v0 * s, z - u0 * s + v0 * c, x + u1 * c + v1 * s, z - u1 * s + v1 * c, 0.06, o); }; if (e[6]) f.slab('asphalt', x, z, e[3], e[4], a, { c: col(e[6]), y: y }); L(-w, -l, w, -l); L(-w, l, w, l); L(-w, -l, -w, l); L(w, -l, w, l); L(-w, 0, w, 0); L(-w, -l * 0.32, w, -l * 0.32); L(-w, l * 0.32, w, l * 0.32); L(0, l * 0.32, 0, l); L(0, -l, 0, -l * 0.32); }
      else if (k === 'c') f.parked(x, z, e[3] * PI / 180); else if (k === 'h') f.put('hoop', x, z, e[3] * PI / 180, 0.2); else f.put({ g: 'climber', w: 'swings', j: 'springer', b: 'ybench', p: 'sprinkler' }[k], x, z, e[3], k === 'g' ? 2 : 0.8);
    });
  };
  // (ground that is a park's, or that somebody asked to be kept clear: no fence of ours there)
  function kept(x, z) { var P = RP.Parks; return !!(P && P.at && P.at(x, z)) || !!(P && P.claims && P.claims.some(function (f) { return f(x, z, 0.5); })) || KEEP.some(function (v, i) { return !(i & 1) && Math.abs(v - x) < 3 && Math.abs(KEEP[i + 1] - z) < 3; }); }
  // (a lot that reaches over a ramp to a tunnel, js/city/ramps.js: no yard on it)
  function gone(f) { var K = RP.Cuts, n = Math.ceil(f.w / 3), m = Math.ceil(f.d / 3), i, j, c; if (!K) return false; for (i = 0; i <= n; i++) for (j = 0; j <= m; j++) { var u = (i / n - 0.5) * f.w, v = (j / m - 0.5) * f.d; if ((c = K.at(f.wx(u, v), f.wz(u, v))) && c.R) return true; } return false; }
  // (what is left of it beside the ramp: the largest piece with one side cut back)
  function beside(f) {
    var x0 = f.x, z0 = f.z, w0 = f.w, d0 = f.d, b = null; for (var k = 0; k < 4; k++) { var side = k & 1 ? -1 : 1, deep = k > 1, full = deep ? d0 : w0; for (var c = 2; c < full - 9; c += 2) { var u = deep ? 0 : side * c / 2, v = deep ? side * c / 2 : 0; f.w = deep ? w0 : w0 - c; f.d = deep ? d0 - c : d0; f.x = x0 + u * f.c + v * f.s; f.z = z0 - u * f.s + v * f.c; if (b && f.w * f.d <= b[4]) break; if (!gone(f)) { b = [f.x, f.z, f.w, f.d, f.w * f.d]; break; } } }
    if (!b || b[4] < 200) return null; f.x = b[0]; f.z = b[1]; f.w = b[2]; f.d = b[3]; f.area = Math.min(f.area, b[4]); f.full = null; return f;
  }
  // where a paved yard meets a sidewalk: the chain link on its posts, with a way in
  function school(t, p) {
    var f = new Plan(t, [10, t.x0 + 128, t.z0 + 128, 0, 1, 1, 0]), i, j, gap = 0; f.yaw = 0; f.c = 1; f.s = 0; f.kind = 'schoolfence'; if (p[0] !== 7) return null;
    for (i = 1; i < p.length; i += 2) { var q = (i + 2 - 1) % (p.length - 1) + 1, ax = p[i] / 4, az = p[i + 1] / 4, dx = p[q] / 4 - ax, dz = p[q + 1] / 4 - az, l = Math.hypot(dx, dz), n = Math.floor(l / 1.5), run = -1; if (l < 5 || ax < 0.5 && dx === 0) continue; dx /= l; dz /= l;
      for (j = 0; j <= n + 1; j++) { var u = Math.min(l, j * l / n), wx = t.x0 + ax + dx * u, wz = t.z0 + az + dz * u, ok = j <= n && [1, -1].some(function (s) { return [0.7, 1.6].some(function (o) { var k = kindAt(t, wx + dz * o * s, wz - dx * o * s); return k === 1 || k === 2; }); }) && !kept(wx, wz) && wx > t.x0 && wz > t.z0 && wx < t.x0 + 256 && wz < t.z0 + 256;
        if (ok && run < 0) run = u; if (!ok && run >= 0) { var e = Math.min(l, (j - 1) * l / n); if (e - run > 4) { var g = !gap && e - run > 9 ? [[(e - run) * 0.4, (e - run) * 0.4 + 3.2]] : []; if (g.length) { gap = 1; f.way = [t.x0 + ax + dx * (run + g[0][0]), t.z0 + az + dz * (run + g[0][0]), dx, dz, 3.2]; } f.K.push(['fence', [[ax + dx * run - 128, az + dz * run - 128], [ax + dx * e - 128, az + dz * e - 128]], { h: 3.05, tint: '#7b837f', gaps: g }]); } run = -1; } } }
    return f.K.length && gap ? f : null;
  }

  // in a park the pitches of the map get their lines from Parks: not where a real court is known
  function upstairs() {   // (cars on lifts: Parked hands out the next one on the ground, a shot leaves them where they are, and nothing taller than a sedan stands between two decks)
    var K = RP.Parked; if (!K || K.lifts) return; K.lifts = true; var near0 = K.nearest, wake0 = K.wake; function up(c) { return c.lift; }
    K.nearest = function (x, z, r) { var c = near0(x, z, r), H = null; while (c && up(c)) { (H = H || []).push(c); c.gone = true; c = near0(x, z, r); } if (H) H.forEach(function (h) { h.gone = false; }); return c; };
    K.wake = function (b) { var c = b && b.parked || b; return c && c.y != null && up(c) ? null : wake0(b); };
    // (kind: this one and no other, a bus in a bus yard)
    K.low = function (x, z, kind) { var c, H = []; while ((c = near0(x, z, 0.9))) { H.push(c); c.gone = true; } H.forEach(function (h) { h.gone = false; h.lift = !kind && h.y > C.floor(h.x, h.z) + 1.5; var k = RP.Cars.kinds[h.want || h.k]; if (kind ? h.k === kind : !(k && k.H > 1.72)) return; if (h.h) { RP.Cars.free(h.h); h.h = null; K.shown--; } if (h.box) { RP.W.drop(h.box); h.box = null; } if (kind) { if (RP.Cars.has(kind)) { h.k = kind; h.want = null; } else { h.want = kind; h.lean = 0; } } else { h.want = null; h.k = ['saloon', 'coupe', 'muscle'].filter(function (n) { return RP.Cars.has(n); })[Math.floor(h.q * 97) % 2] || 'saloon'; } }); };
  }
  function parks() {
    var K = RP.Parks, was = K && K.play; if (!was) return; K.play = function (p, S, what, x, z, yaw, hl, hw) {
      if (/basketball|streetball|netball|handball|tennis|pickleball|volleyball/.test(what) && !/table|beach/.test(what)) { var o = Math.cos(yaw), s = sin(yaw), a, b, i = Math.floor(x / 256), j = Math.floor(z / 256); for (a = -1; a < 2; a++) for (b = -1; b < 2; b++) if ((REAL[(i + a) + '_' + (j + b)] || []).some(function (c) { var dx = c[1] - x, dz = c[2] - z; return Math.abs(dx * o - dz * s) < hl + 1 && Math.abs(dx * s + dz * o) < hw + 1; })) return; }
      return was.apply(this, arguments);
    };
  }

  // a strip too narrow for a game: the dogs have it
  USE.dogrun = function (f) {
    var along = f.w >= f.d, A = (along ? f.w : f.d) / 2, V = (along ? f.d : f.w) / 2, i, w = f.w / 2, d = f.d / 2; function at(u, v) { return along ? [u, v] : [v, u]; } f.slab('dirt', 0, 0, f.w, f.d, 0, { c: '#b5a68c' }); f.paint('gravel', 0, 0, f.w * 0.9, f.d * 0.9, 0, { c: '#a89c86' });
    f.fence([[-w, d], [w, d], [w, -d], [-w, -d], [-w, d]], { h: 1.5, tint: '#2b302e', gaps: [[1.5, 3]] }); for (i = -A + 4; i < A - 2; i += 8) { var p = at(i, -V + 0.9), q = at(i + 4, V - 1.2); f.put('ybench', p[0], p[1], along ? 0 : HP, 0.8); f.tree(q[0], q[1], 8); } p = at(A * 0.3, 0); f.put('pipes', p[0], p[1], along ? HP : 0, 1.7); p = at(-A * 0.35, 0); f.put('tyres', p[0], p[1], 0, 0.6); f.sign('dogs', -w + 4.2, 0.35, d + 0.05, 0.95, 0.8, 0);
  };

  USE.playground = function (f) {
    var w = f.w / 2, d = f.d / 2, i, c = f.pick(['#3f7fa0', '#a8563c', '#4f8a62', '#7a5f93']); f.slab('asphalt', 0, 0, f.w, f.d, 0, { c: '#6d7376' }); f.slab('stucco', -f.w * 0.12, 0, f.w * 0.7, f.d * 0.8, 0, { c: c, y: 0.014 }); f.paint('ring', -f.w * 0.12, 0, Math.min(f.w * 0.6, f.d * 0.7), Math.min(f.w * 0.6, f.d * 0.7), 0, { c: '#efe3c0', p: 0.35 }); f.paint('ring', -f.w * 0.12, 0, Math.min(f.w * 0.4, f.d * 0.45), Math.min(f.w * 0.4, f.d * 0.45), 0, { c: '#e6b422', p: 0.35 });
    f.iron(-w, d, -1, d, 1.2); f.iron(1, d, w, d, 1.2); f.iron(w, d, w, -d, 1.2); f.iron(w, -d, -w, -d, 1.2); f.iron(-w, -d, -w, d, 1.2); var big = f.w > 13 && f.d > 11; if (big || f.w > 10) f.put('climber', -f.w * 0.2, -f.d * 0.1, f.w > f.d ? 0 : HP, 3); if (f.area > 160) f.put('swings', f.w > f.d ? f.w * 0.28 : 0, f.w > f.d ? 0 : f.d * 0.3, f.w > f.d ? HP : 0, 2.6); if (f.area > 500) { f.put('climber', f.w * 0.12, f.d * 0.3, 0.4, 3); f.put('sprinkler', -f.w * 0.36, f.d * 0.32, 0.4, 1.4); f.paint('oil', -f.w * 0.36, f.d * 0.32, 5, 5, 0, { p: 0.2 }); }
    for (i = 0; i < 3 + f.area / 150; i++) f.put('springer', (f.rnd() - 0.5) * f.w * 0.8, (f.rnd() - 0.5) * f.d * 0.8, f.rnd() * 6, 0.9); for (i = 0; i < f.w / 7; i++) f.put('ybench', -w + 3 + i * 5, -d + 0.8, 0, 0.8); f.put('chess', w - 1.6, d - 1.8, 0.4, 1.1); f.put('chess', w - 1.6, -d + 2.4, 0, 1.1); f.tree(w - 1.4, 0, 8); f.tree(-w + 1.4, -d + 1.6, 8); if (f.area > 200) f.streetlamp(w - 0.8, d - 0.8, -2.3);
  };

  // turf: lines, goals, a stand; dirt: the diamond's infield, its backstop
  USE.field = function (f) {
    var along = f.w >= f.d, A = (along ? f.w : f.d) - 3, V = (along ? f.d : f.w) - 3, T = along ? HP : 0, a = A / 2, v = V / 2, o = { c: '#eceade', wear: 0.12 }; function at(u, q) { return along ? [u, q] : [q, u]; } function ln(u0, v0, u1, v1) { var p = at(u0, v0), q = at(u1, v1); f.line(p[0], p[1], q[0], q[1], 0.12, o); } if (V < 14) return;
    ln(-a, -v, a, -v); ln(-a, v, a, v); ln(-a, -v, -a, v); ln(a, -v, a, v); ln(0, -v, 0, v); f.paint('ring', 0, 0, Math.min(18, V * 0.4), Math.min(18, V * 0.4), 0, { c: '#eceade', p: 0.12, wear: 0.12 }); var bx = Math.min(12, A * 0.17), by = Math.min(15, V * 0.3); [-1, 1].forEach(function (s) { ln(s * a, -by, s * (a - bx), -by); ln(s * a, by, s * (a - bx), by); ln(s * (a - bx), -by, s * (a - bx), by); var p = at(s * (a + 0.1), 0), y = along ? -s * HP : (s > 0 ? PI : 0); f.K.push(['add', 'goal', p[0], p[1], y]); f.net('goal', p[0] - Math.cos(y) * 2.45 - sin(y) * 1.5, 0.02, p[1] + sin(y) * 2.45 - Math.cos(y) * 1.5, y, 4.9, 1.3, { tint: '#e8e8e4' }); f.solid({ x: p[0] - sin(y) * 1.4, z: p[1] - Math.cos(y) * 1.4, hx: 2.4, hz: 0.05, y1: 1.4, yaw: y, mat: 'cloth', see: true, thru: true }); });
    if (f.area > 1800) { var b = at(-A * 0.18, -v - 2.2), c = at(A * 0.18, -v - 2.2); f.put('bleacher', b[0], b[1], along ? 0 : HP, 2); f.put('bleacher', c[0], c[1], along ? 0 : HP, 2); [-1, 1].forEach(function (s) { var p = at(s * A * 0.3, v + 1.4); f.put('mast', p[0], p[1], along ? PI : -HP, 0.5); }); }
  };
  USE.diamond = function (f) {
    var w = f.w / 2, d = f.d / 2, i, r = Math.min(9.7, Math.min(w, d) * 0.62); f.paint('gravel', 0, 0, r * 0.9, r * 0.9, 0.78, { c: '#a08a66' }); [[0, -1], [1, 0], [0, 1], [-1, 0]].forEach(function (p, i) { f.slab('stucco', p[0] * r, p[1] * r, 0.42, 0.42, PI / 4, { c: '#efece2', y: 0.03 }); }); f.line(0, -r, r, 0, 0.09, { c: '#ece8da' }); f.line(0, -r, -r, 0, 0.09, { c: '#ece8da' });
    f.fence([[-7, -r + 1.5], [-3.5, -r - 3.6], [3.5, -r - 3.6], [7, -r + 1.5]], { h: 4.6, tint: '#7e8580' }); f.put('bleacher', -7.5, -r - 2.5, 0.75, 1.5); f.put('ybench', 9, -r + 3, -HP, 0.8);
  };

  // piers and the paved edge of the river: a railing, benches that look at it, lamps, trees in boxes, things for ships
  USE.quay = function (f) {
    var i; if (f.cls === 3) f.slab(f.seed < 0.5 ? 'pavers' : 'concrete', 0, 0, f.w, f.d, 0, { c: '#a29c90' });
    f.water(function (x0, z0, x1, z1, ox, oz) { var L = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / L, uz = (z1 - z0) / L, n; this.rail(x0, z0, x1, z1); var out = Math.atan2(ox, oz); for (n = 4; n < L - 3; n += 9) this.bench(x0 + ux * n - ox * 2, z0 + uz * n - oz * 2, out); for (n = 8; n < L - 2; n += 24) this.streetlamp(x0 + ux * n - ox * 1.1, z0 + uz * n - oz * 1.1, out + PI); for (n = 14; n < L - 2; n += 30) { this.put('cleat', x0 + ux * n - ox * 0.7, z0 + uz * n - oz * 0.7, 0, 0.3); this.put('ring', x0 + ux * (n + 3) - ox * 0.45, z0 + uz * (n + 3) - oz * 0.45, out + PI, 0.3); } });
    for (i = 0; i < Math.min(12, f.area / 130); i++) { var x = (f.rnd() - 0.5) * (f.w - 5), z = (f.rnd() - 0.5) * (f.d - 5); if (f.free(x, z, 1.5)) { f.take(x, z, 1.5); f.K.push(['add', 'planter', x, z, 0, { s: 1.2, sy: 1.5 }]); if (f.rnd() < 0.6) f.prop(0, x, z, i, f.pick([1, 1, 5]), 2 + f.rnd() * 3); else f.K.push(['add', 'bush', x - 0.5, z, i, { y: 0.4, s: 0.8 }], ['add', 'bush', x + 0.6, z, i, { y: 0.4, s: 0.7 }]); } }
  };

  // a street of the graph runs over what the map calls open ground (the ways up to the bridges): nothing may shut it off
  function driven(f) { if (!RP.Roads || !RP.Roads.near) return false; for (var i = -2; i < 3; i++) for (var j = -1; j < 2; j++) if (!f.roofed(i * f.w * 0.24, j * f.d * 0.46) && RP.Roads.near(f.wx(i * f.w * 0.24, j * f.d * 0.46), f.wz(i * f.w * 0.24, j * f.d * 0.46), 24).some(function (n) { return n.d < n.e.w / 2 - 0.3; })) return true; return false; }
  // a lane of a drive or a ramp runs over it: a car park with its cars stood across the FDR Drive at 36th Street
  function laned(f) { if (!RP.Props || !RP.Props.lane) return false; var nx = Math.max(2, Math.ceil(f.w / 4)), nz = Math.max(2, Math.ceil(f.d / 3)), i, j, h; for (i = 0; i <= nx; i++) for (j = 0; j <= nz; j++) { var x = (i / nx - 0.5) * f.w, z = (j / nz - 0.5) * f.d; if (f.roofed(x, z)) continue; h = RP.Props.lane(f.wx(x, z), f.wz(x, z)); if (h && h.e.kind !== 'street') return true; } return false; }
  // a house built by hand (Landmarks) stands behind it: its walls are not in the tile, and it has its doors
  function handmade(f) { var q = f.t._hand || (f.t._hand = RP.Landmarks ? RP.Landmarks.housesBy(f.t.x0 + 128, f.t.z0 + 128, 326) : []); return q.some(function (h) { var dx = h.x - f.x, dz = h.z - f.z, R = h.r || 34; return Math.abs(dx * f.c - dz * f.s) < f.w / 2 + R * 0.8 && Math.abs(dx * f.s + dz * f.c) < f.d / 2 + R; }); }
  // a strip along the street with no door on it is nobody's front garden: it is boarded up, fenced in, parked on or kept by the neighbours
  function blind(f) {
    if (handmade(f)) return null; if (f.d < 5.4 || f.w < 7.5 || f.area < 48 || f.w > f.d * 5.5 || f.L === 3 || f.R === 3 || f.B === 3 || f.B === 1 || f.roofed(0, 0) || entrance(f)) return null; var k = hash(f.x + 3.1, f.z + 5.7);
    if (f.tall > 36) return k < 0.45 ? 'boarded' : null; return k < 0.42 ? 'boarded' : k < 0.58 ? 'vacant' : k < 0.82 && f.d > 7 ? 'parking' : f.d > 7 ? 'garden' : 'boarded';
  }
  // the real trees in a lot (laser scan of 2017), in its own frame
  function trees(f) { var B = f.t.real && f.t.props[0], o = [], i; if (B) for (i = 0; i < B.length; i += 6) { var dx = B[i] - f.x, dz = B[i + 2] - f.z, x = dx * f.c - dz * f.s, z = dx * f.s + dz * f.c; if (Math.abs(x) < f.w / 2 && Math.abs(z) < f.d / 2) o.push([x, z]); } return o; }
  // what the flights show (tools/yards/green.py): the big lots by name (the fourth and fifth number: everything that near), the others by how much of them is green
  function seen(f) { for (var i = 0, l = GREEN.seen || []; i < l.length; i++) if (Math.abs(l[i][0] - f.x) < (l[i][3] || 5) && Math.abs(l[i][1] - f.z) < (l[i][4] || 5)) return l[i][2]; return null; }
  function asSeen(f, u) {
    if (!(f.green >= 0) || f.cls !== 3 || f.estate || !/^(court|works|vacant|boarded|site|parking)$/.test(u)) return u;
    if (f.green > 35 && Math.min(f.w, f.d) > 3.5) { f.trees = trees(f); return f.area > 500 ? 'estate' : 'grove'; }
    // (Manhattan has hardly an empty lot left: one in seven of those the dice gave stays one. The rest is paved, for cars where the houses are low)
    if (u === 'court' || u === 'parking' || hash(f.x * 0.37, f.z * 0.53) < 0.15) return u; return f.F === 1 && f.tall < 25 && f.area > 150 && f.seed < 0.6 ? 'parking' : 'court';
  }
  function use(f) {
    var u = seen(f); if (u) return u === 'none' ? null : u; u = asSeen(f, use1(f)); if (f.cls === 3 && /^(court|works|vacant|boarded|site|parking)$/.test(u)) { f.trees = trees(f); if (f.trees.length > 2 && f.area / f.trees.length < 130 && Math.min(f.w, f.d) > 3.5) u = 'grove'; }
    // a strip between a front and the sidewalk along it is where people walk in, whichever way it was measured: a tower's plaza, or paved from the wall to the walk (fronts, below)
    if (f.cls === 3 && !f.estate && /^(works|vacant|boarded|site|parking|court)$/.test(u) && Math.min(f.w, f.d) <= 9 && (f.w < f.d ? f.L === 1 && f.R === 2 || f.R === 1 && f.L === 2 : f.F === 1 && f.B === 2) && (handmade(f) || f.w < f.d && entrance(f))) return f.tall > 36 ? 'court' : null;
    return u;
  }
  function use1(f) {
    if (f.cls !== 3 && !f.estate && laned(f)) return null; var u = use0(f); if (f.cls === 3 && f.F === 1 && !f.estate) { if (/front|vacant|works|garden|site|court|parking/.test(u) && driven(f)) { (U.driven = U.driven || []).push([Math.round(f.x), Math.round(f.z), u, f.w, f.d]); return null; } if (u === 'front') u = blind(f) || u; else if (u === 'vacant' && hash(f.z, f.x + 9) < 0.45 && !entrance(f)) u = 'boarded'; } return u;
  }
  function use0(f) {
    var k = f.seed, narrow = Math.min(f.w, f.d), sides = (f.L === 2) + (f.R === 2) + (f.B === 2);
    switch (f.cls) {
      case 7: return 'parking'; case 10: return Math.min(f.w, f.d) < 8.5 && Math.max(f.w, f.d) > 19 ? 'dogrun' : 'court10'; case 13: return 'playground'; case 12: return 'field'; case 11: return 'diamond'; case 9: case 17: return 'quay';
      case 3:
        if (f.roofed(0, 0)) return f.F === 1 && f.area > 120 ? (k < 0.5 ? 'parking' : 'works') : null;
        if (f.estate) return narrow > 8 ? 'estate' : null; if (f.L === 3 || f.R === 3 || f.B === 3 || f.F === 3) return f.tall > 25 || k < 0.6 ? 'quay' : 'works';
        if (f.F === 1) {
          if (f.d < 7.5 || f.w < 7 && sides < 2) return 'front'; if (f.tall > 36) return f.area > 500 && k < 0.12 ? 'site' : f.area > 300 && k > 0.88 ? 'parking' : 'court';
          if (f.w < 6.5 || f.d < 11) return 'front'; if (f.area > 330 && k < 0.13) return 'site'; if (f.area < 1500 && sides) return k < 0.36 ? 'vacant' : k < 0.58 ? 'garden' : k < 0.86 ? 'parking' : 'works'; return k < 0.3 ? (f.area < 1300 ? 'vacant' : 'works') : k < 0.7 ? 'parking' : f.tall < 20 ? 'works' : 'court';
        }
        if (f.tall > 36) return 'court'; if (f.area > 900) return f.tall < 14 ? 'works' : k < 0.5 ? 'parking' : 'court'; return sides || f.F === 2 ? 'backyards' : k < 0.5 ? 'backyards' : 'court';
    } return null;
  }

  // ------------------------------------------------------------------ under the raised roads: bay by bay between their legs (js/sets/under.js). Cars, the city's own store behind wire, or tables
  function inside(p, x, z, m) { var dx = x - p.x, dz = z - p.z; return Math.abs(dx * p.c - dz * p.s) < p.w / 2 + m && Math.abs(dx * p.s + dz * p.c) < p.d / 2 + m; }
  function stilts(t, o) {
    if (!RP.Under) return; RP.Under.bays(t).forEach(function (b) {
      var f = new Plan(t, [7, b.x, b.z, b.yaw, b.hw, b.l / 2, 0]), i, j, B, k = kindAt(t, b.x, b.z); f.yaw = b.yaw; f.w = b.hw * 2; f.d = b.l; f.c = Math.cos(b.yaw); f.s = Math.sin(b.yaw); f.seed = hash(b.run, 7.7); f.bay = b; f.kind = 'under'; f.near = [];
      for (i = 0; i < o.plans.length; i++) { var p = o.plans[i]; if (inside(p, b.x, b.z, 0)) return; if (Math.hypot(p.x - b.x, p.z - b.z) < Math.hypot(p.w, p.d) / 2 + 20) f.near.push(p); }
      if (spoken(b.x, b.z, 8, /^viaduct/)) return; for (j in t.props) { if (+j > 16) continue; B = t.props[j]; for (i = 0; i < B.length; i += 6) if (Math.abs(B[i] - b.x) < 18 && Math.abs(B[i + 2] - b.z) < 18) f.O.push(B[i], B[i + 2], +j === 3 ? 2.2 : 0.7); }
      USE.under(f, k === 5 || k === 6 || k === 17 || k === 4 ? 'sit' : f.seed < 0.55 ? 'cars' : 'store'); o.plans.push(f);
    });
  }
  USE.under = function (f, what) {
    var b = f.bay, w = b.hw, d = f.d / 2, i, s, x, z; function road(x, z, r) { return RP.Roads.near(f.wx(x, z), f.wz(x, z), r + 14).some(function (n) { return !n.e.deck && n.d < n.e.w / 2 + r + 0.2; }); } function ok(x, z, r) { if (!f.free(x, z, r)) return false; for (var i = 0; i < f.near.length; i++) if (inside(f.near[i], f.wx(x, z), f.wz(x, z), r + 0.3)) return false; return !road(x, z, r); }
    f.under = what; (f.t.under = f.t.under || []).push(b.x, b.y - 2, b.z, 2); f.K.push(['add', 'underlamp', 0, 0, 0, { y: b.y - 1.75 - C.floor(b.x, b.z), solid: false }]); f.paint('oil', (f.rnd() - 0.5) * w, (f.rnd() - 0.5) * d, 2.4, 2.6, f.rnd() * 6, { p: 0.5 }); f.paint('cracks', 0, 0, w * 1.7, d * 1.8, 0, { p: 0.4 });
    if (what === 'cars') {
      var n = Math.floor((f.d - 3) / 2.75), z0 = -n * 2.75 / 2; for (s = -1; s < 2; s += 2) { var got = 0; for (i = 0; i < n; i++) { x = s * 2.75; z = z0 + (i + 0.5) * 2.75; if (!ok(x, z, 1.5) || !ok(x + s * 1.6, z, 1)) continue; got++; if (f.rnd() < 0.78) f.parked(x + (f.rnd() - 0.5) * 0.3, z, (f.rnd() < 0.6 ? HP : -HP) + (f.rnd() - 0.5) * 0.05); } if (got === n) f.paint('bays', x, 0, 5, n * 2.75, HP * 0, { p: 2.75, wear: 0.5, c: '#d8d3c2' }); }
    } else if (what === 'store') {
      var e = w - 1, g = { h: 2.44, top: 'barb' }, open = true; for (s = -1; s < 2 && open; s += 2) for (z = -d; z <= d && open; z += 1.5) if (!ok(s * e, z, 0.3) && Math.abs(z) < d - 1.2) open = false;
      if (open) { for (s = -1; s < 2; s += 2) f.fence([[s * e, -d + 0.45], [s * e, d - 0.45]], s > 0 && b.first ? Object.assign({ gaps: [[4, 9]] }, g) : g); if (b.first) f.fence([[-e + 0.45, -d], [e - 0.45, -d]], g); if (b.last) f.fence([[-e + 0.45, d], [e - 0.45, d]], g); }
      var J = [['jersey', 1.5], ['jersey', 1.5], ['block', 0.8], ['pallets', 0.9], ['drum', 0.4], ['drum', 0.4], ['genset', 1.4], ['heap', 1.9], ['tyreheap', 1.4], ['pipes', 1.7], ['barrel', 0.4], ['barrel', 0.4], ['skip', 2.2], ['cart', 0.8], ['crate', 0.7]]; if (open && f.rnd() < 0.6 && ok(-e + 1.8, 0, 1.3) && ok(-e + 1.8, 2, 1.3) && ok(-e + 1.8, -2, 1.3)) { [-2, 0, 2].forEach(function (q) { f.take(-e + 1.8, q, 1.4); }); f.K.push(['add', 'can20', -e + 1.8, 0, 0, { tint: f.pick(RUST) }]); }
      for (i = 0; i < (open ? 16 : 6); i++) { var j = f.pick(J), a = f.rnd() < 0.5 ? -1 : 1; x = a * (e - j[1] - 0.3 - f.rnd() * 0.8); z = (f.rnd() * 2 - 1) * (d - j[1] - 1); if (Math.abs(x) < 0.9 || !ok(x, z, j[1])) continue; f.put(j[0], x, z, f.pick([0, HP, 0.08, HP - 0.1]), j[1], j[0] === 'skip' ? { tint: f.pick(RUST) } : j[0] === 'heap' ? { tint: f.pick(['#8d8171', '#7d7a74', '#a3957c']) } : j[0] === 'genset' ? { tint: f.pick(['#c79a2e', '#5b6f7c', '#b5532c']) } : j[0] === 'drum' ? { tint: f.pick(RUST) } : null); }
      f.paint('tyres', 0, 0, 2.6, f.d * 0.9, 0, { p: 1.8 });
    } else for (i = 0; i < 2; i++) { z = (i - 0.5) * d; x = (f.rnd() - 0.5) * 3; if (f.rnd() < 0.6) { if (ok(x, z, 1.5)) f.put(f.pick(['picnic', 'picnic', 'chess']), x, z, f.pick([0, HP]), 1.6); } else if (ok(x, z, 1)) f.bench(x, z, f.pick([HP, -HP])); if (ok(w - 1, z, 0.9)) f.put('planter', w - 1, z, HP, 0.9); }
  };

  // ------------------------------------------------------------------ a tile: plan it, some lots a frame (city.js asks for the rest)
  function spoken(x, z, r, but, open) {   // open: a closed-in court or a big lot. Ordinary houses that Landmarks has built one by one (local) leave those to us, only the great ones keep their grounds
      // somebody else's ground: a mission's set, a landmark, a place with a name
    if (Math.hypot(x - 458, z - 5628) < 120) return true;   // the World Trade Center memorial: the map's data calls its two pools playgrounds. Nothing of ours stands there
    if (Math.hypot(x - 586.6, z - 5562.8) < 80) return true;   // nor on the open plaza round the Oculus: a lawn with a fence round it stood across its door to Church Street
    if (RP.Sets && RP.Sets.has(x, z, r)) return true; var L = RP.Landmarks ? RP.Landmarks.housesBy(x, z, 260 + r) : [], i; for (i = 0; i < L.length; i++) if (Math.hypot(L[i].x - x, L[i].z - z) < (L[i].r || 34) + r * 0.6 && !/Bridge|highLine/.test(L[i].id) && !(open && L[i].local) && !(but && but.test(L[i].id))) return true; return false;
  }
  function tileIn(t) { return C.steps(plan(t)); }
  function* plan(t) {
    var A = DATA && (DATA[t.k] || []), t0 = performance.now(); if (!A || U.tiles[t.k]) return; var o = U.tiles[t.k] = { t: t, plans: [], at: 0, cmd: 0, L: Y.lot('open ' + t.k, { x: 0, z: 0, passing: true }) }, i, j, k, f; t.more = {};
    for (k in SCHOOLS) { var sc = SCHOOLS[k]; if (sc[0] < t.x0 || sc[1] < t.z0 || sc[0] >= t.x0 + 256 || sc[1] >= t.z0 + 256 || RP.Parks && RP.Parks.claims && RP.Parks.claims.some(function (q) { return q(sc[0], sc[1], 0); })) continue; f = new Plan(t, [10, sc[0], sc[1], 0, 14, 14, 0]); f.yaw = 0; f.c = 1; f.s = 0; f.kind = 'schoolyard'; f.items = sc[2]; USE.schoolyard(f); o.plans.push(f); }
    if (t.k === '-5_1' || t.k === '-4_1') { f = new Plan(t, [7, -1040, 425, 0, 43, 5, 0]); f.yaw = 0; f.c = 1; f.s = 0; f.w = 86; f.d = 10; f.kind = 'coaches'; USE.coaches(f); o.plans.push(f); }
    (REAL[t.k] || []).forEach(function (c) {
      f = new Plan(t, [10, c[1], c[2], c[3], c[5] / 2, c[4] / 2, 0]); f.yaw = c[3]; f.c = Math.cos(f.yaw); f.s = sin(f.yaw); f.w = c[5]; f.d = c[4]; f.green = -1; f.court = c; f.kind = 'ballcourt'; if (spoken(f.x, f.z, 6, null, true)) return;
      for (var j = 0, ok = 0; j < 9; j++) if (FLAT[kindAt(t, f.wx((j % 3 - 1) * f.w * 0.4, ((j / 3 | 0) - 1) * f.d * 0.4), f.wz((j % 3 - 1) * f.w * 0.4, ((j / 3 | 0) - 1) * f.d * 0.4))]) ok++; if (ok < 7) { (U.nocourt = U.nocourt || []).push([c[0], Math.round(c[1]), Math.round(c[2]), ok]); return; } f.O = []; USE.ballcourt(f); o.plans.push(f);
    });
    (ASPH[t.k] || []).forEach(function (p) { if (p.length > 8) { var q = school(t, p); if (q) o.plans.push(q); } });
    var end = performance.now() + 2; for (i = 0; i < A.length; i += 7) {
      if (performance.now() > end) { yield 0; end = performance.now() + 2; }
      f = new Plan(t, [A[i], t.x0 + A[i + 1] / 4, t.z0 + A[i + 2] / 4, A[i + 3] / 500, A[i + 4] / 4, A[i + 5] / 4, A[i + 6]]); f.green = GREEN[t.k] ? GREEN[t.k][i / 7] : -1; f.full = FULL[t.k] && FULL[t.k][i / 7]; var over = BUILT[t.k] && BUILT[t.k][i / 7]; if (over === 1) continue; if (over) f.O = over.slice();   // (a house of Landmarks' stands on it)
      if (gone(f) && !(f = beside(f)) || eaten(f)) continue;
      if (Math.abs(f.x + 1042) < 45 && Math.abs(f.z - 440) < 19) continue;   // (the coaches' own lot)
      if (Math.abs(f.x - 2728) < 14 && Math.abs(f.z - 4528) < 22) continue;   // (gardens: js/sets/pier42.js)
      var RC = near(t, f.x, f.z, Math.hypot(f.w, f.d) / 2), cov = 0; if (RC.length) for (j = 0; j < 100; j++) { var gx = f.wx(((j % 10) / 9 - 0.5) * f.w, ((j / 10 | 0) / 9 - 0.5) * f.d), gz = f.wz(((j % 10) / 9 - 0.5) * f.w, ((j / 10 | 0) / 9 - 0.5) * f.d); if (RC.some(function (c) { return on(c, gx, gz, 0); })) cov++; } if (!dug(f) && spoken(f.x, f.z, Math.min(f.w, f.d) / 2, null, f.cls === 3 && (f.area > 250 || f.F !== 1)) || RP.Play && RP.Play.on(f.x, f.z, f.c, f.s, f.w, f.d)) continue; k = dug(f) ? 'site' : use(f); if (cov > (k === 'playground' ? 30 : 8) || cov && k === 'court10') { f.real = RC; k = f.cls === 10 || /playground|field|diamond|dogrun/.test(k || '') ? 'court10' : k && 'court'; } else if (cov) f.real = RC; if (!k) continue; for (j = 0; j < WALLED.length; j += 4) if (Math.abs(WALLED[j] - f.x) < WALLED[j + 2] && Math.abs(WALLED[j + 1] - f.z) < WALLED[j + 3]) break; if (j < WALLED.length) continue;
      // a place a mission needs is in it, or at its edge: nothing that shuts it off
      for (j = 0; j < KEEP.length; j += 2) { var kx = KEEP[j] - f.x, kz = KEEP[j + 1] - f.z; if (Math.abs(kx * f.c - kz * f.s) < f.w / 2 + 3 && Math.abs(kx * f.s + kz * f.c) < f.d / 2 + 3) { f.kept = true; if (/site|vacant|boarded|works|garden|estate|backyards|front/.test(k)) k = 'court'; break; } } f.kind = k;
      // what the city has put there already
      var R = Math.hypot(f.w, f.d) / 2 + 2; for (j in t.props) { var B = t.props[j]; if (+j === 17 || +j > 17 && +j < 23) continue; if (+j === 3 && (k === 'parking')) { for (var q = 0, m = []; q < B.length; q += 6) { var dx = B[q] - f.x, dz = B[q + 2] - f.z, lx = dx * f.c - dz * f.s, lz = dx * f.s + dz * f.c; if (Math.abs(lx) < f.w / 2 + 0.5 && Math.abs(lz) < f.d / 2 + 0.5) continue; for (var e = 0; e < 6; e++) m.push(B[q + e]); } if (m.length < B.length) t.props[j] = B = new Float32Array(m); } for (q = 0; q < B.length; q += 6) if (Math.abs(B[q] - f.x) < R && Math.abs(B[q + 2] - f.z) < R) f.O.push(B[q], B[q + 2], +j === 3 ? 2.2 : 0.7); }
      if (f.real) f.real.forEach(function (c) { var n = Math.max(1, Math.round(c[4] / c[5] * 2)), i; for (i = 0; i < n; i++) { var u = ((i + 0.5) / n - 0.5) * c[4]; f.O.push(c[1] + sin(c[3]) * u, c[2] + Math.cos(c[3]) * u, c[5] / 2 - 0.4); } });   // (the real courts in it stay clear)
      try { USE[k](f); } catch (e2) { console.error('yard ' + k, e2); continue; } o.plans.push(f);
    }
    yield 0; try { stilts(t, o); } catch (e3) { console.error('yard under', e3); }
    for (k in t.more) { B = t.props[k]; var M = t.more[k], G = new Float32Array((B ? B.length : 0) + M.length); if (B) G.set(B); G.set(M, B ? B.length : 0); t.props[k] = G; } t.more = null; o.ms = performance.now() - t0; o.bms = o.dms = 0; if (!o.plans.length && !t.wallBuf) delete U.tiles[t.k];
  }
  // where a wall stands in front of (x, z), looking along (dx, dz): its distance and how high it goes
  var _w = [0, 0, 0];
  function wall(t, x, z, dx, dz, far) {
    if (!t.wallBuf) return 0; var I = t._wI || (t._wI = new Int16Array(t.wallBuf)), V = new Uint16Array(t.wallBuf), ox = x - t.x0 - 128, oz = z - t.z0 - 128, best = far; for (var o = 0; o < I.length; o += 16) { var ax = I[o] / 64 - ox, az = I[o + 1] / 64 - oz, ex = I[o + 2] / 64 - I[o] / 64, ez = I[o + 3] / 64 - I[o + 1] / 64, D = dx * ez - dz * ex; if (Math.abs(D) < 1e-6 || V[o + 4] / 64 > 1) continue; var s = (ax * ez - az * ex) / D, u = (ax * dz - az * dx) / D; if (s > -2 && s < best && u >= 0 && u <= 1) { best = s; _w[0] = V[o + 5] / 64; _w[1] = ex; _w[2] = ez; } } return best < far ? best : null;
  }
  function mural(L, f, c) {
    if (plain(f)) return;
    var x = c[1], z = c[2], yaw = c[3], w = c[4], X = f.wx(x, z), Z = f.wz(x, z), dir = f.yaw + yaw, dx = sin(dir), dz = Math.cos(dir), tx = dz, tz = -dx, a = wall(f.t, X - tx * w * 0.42, Z - tz * w * 0.42, dx, dz, 3), ha = _w[0], b, hb; if (a == null) return; b = wall(f.t, X + tx * w * 0.42, Z + tz * w * 0.42, dx, dz, 3); hb = _w[0]; if (b == null || Math.abs(a - b) > 0.12) return;
    var h = w / Y.picShape[c[5]], room = Math.min(ha, hb) - 0.5; if (room < 2.2) return; if (h > room) { w *= room / h; h = room; } var m = (a + b) / 2 - 0.05, s = yaw; (U.murals = U.murals || []).length < 200 && U.murals.push({ x: X + dx * m, z: Z + dz * m, dx: dx, dz: dz, w: w, pic: c[5] }); L.sign(c[5], x + sin(s) * m, c[6] || (h > 3 ? 0.4 : 0.8), z + Math.cos(s) * m, w, h, yaw + PI - Math.atan2(b - a, w * 0.84), { wear: 0.28, c: '#e2ddd3' });
  }

  // ------------------------------------------------------------------ then build it, a little a frame, nearest first
  // Landmarks' houses reach over what the map calls open ground here and there: their walls (as [x, z, cos, sin, hx, hz]) round a tile, asked for when its square stands
  function walled(t) {
    var A = [], q = RP.Landmarks ? RP.Landmarks.housesBy(t.x0 + 128, t.z0 + 128, 326) : [], i, j, b; for (i = 0; i < q.length; i++) { b = q[i].boxes; if (!b || Math.abs(q[i].x - t.x0 - 128) > 230 || Math.abs(q[i].z - t.z0 - 128) > 230) continue; for (j = 0; j < b.length; j++) if (b[j].y1 > 0.6 && b[j].y0 < 2) A.push(b[j].x, b[j].z, Math.cos(b[j].yaw || 0), Math.sin(b[j].yaw || 0), b[j].hx, b[j].hz); } return new Float32Array(A);
  }
  function within(A, x, z, m) { for (var i = 0; i < A.length; i += 6) { var dx = x - A[i], dz = z - A[i + 1]; if (Math.abs(dx) > 70 || Math.abs(dz) > 70) continue; if (Math.abs(dx * A[i + 2] - dz * A[i + 3]) < A[i + 4] + m && Math.abs(dx * A[i + 3] + dz * A[i + 2]) < A[i + 5] + m) return true; } return false; }
  function stuck(A, f, c) { if (within(A, f.wx(c[2], c[3]), f.wz(c[2], c[3]), 0.1)) return true; var S = Y.SOLID[c[1]], k, v; if (!S || !S.cx && !S.cz) return false; k = Math.cos(c[4] || 0); v = Math.sin(c[4] || 0); var x = c[2] + (S.cx || 0) * k + (S.cz || 0) * v, z = c[3] + (S.cz || 0) * k - (S.cx || 0) * v; return within(A, f.wx(x, z), f.wz(x, z), 0); }   // (a fence's origin is at its end)
  // the squares whose hand-made houses can stand on this tile: its own, and the neighbors' with a house at the line. Their walls have to be known before a yard is laid out behind them
  function squares(t) { var S = RP.Landmarks && RP.Landmarks.squares, A = [], i, j, q; if (!S) return A; for (i = -1; i < 2; i++) for (j = -1; j < 2; j++) { q = S[C.key(t.x0 + 128 + i * 256, t.z0 + 128 + j * 256)]; if (q && (!i && !j || q.list.some(function (l) { return l.x > t.x0 - 60 && l.x < t.x0 + 316 && l.z > t.z0 - 60 && l.z < t.z0 + 316; }))) A.push(q); } return A; }
  function waits(o, now, d) {
    if (!o.sq) o.sq = squares(o.t); if (o.sq.every(function (q) { return q.state === 2; })) return false; if (d > 420) return true;   // (nothing of a yard is drawn from there)
    o.since = o.since || now; return now - o.since < 12000;   // (not for ever: a square that never comes must not keep the yards away)
  }
  // What lies between a house and the sidewalk before it (the map calls it a lot, up to 8.5 m deep, before a tower to 14): paved from wall to walk. Low houses: concrete flags, or bluestone; taller
  // ones: granite. Found by looking out from every wall that stands on the ground, a metre at a time. Places that have a use of their own (a car park, a garden) keep it
  var BARE = 8.5, PAVED = /parking|vacant|boarded|works|garden|grove|site|court|playground|field|quay|estate|backyards/;
  function* fronts(o) {
    var t = o.t, W = [], i, j, ox = t.x0 + 128, oz = t.z0 + 128, H = t.h, own = o.plans.filter(function (f) { return PAVED.test(f.kind); }), n = 0; o.bare = o.paved = o.used = 0; o.strips = [];   // (metres of front: with a lot before them, paved here, with a use of their own)
   
    if (t.wallBuf) { var I = t._wI || (t._wI = new Int16Array(t.wallBuf)), V = new Uint16Array(t.wallBuf), V8 = new Uint8Array(t.wallBuf); for (i = 0; i < I.length; i += 16) if (V[i + 4] / 64 <= 1 && V[i + 5] / 64 > 3) W.push([I[i] / 64 + ox, I[i + 1] / 64 + oz, I[i + 2] / 64 + ox, I[i + 3] / 64 + oz, V[i + 5] / 64, hash(t.x0 + V8[i * 2 + 30], t.z0)]); }
    (RP.Landmarks ? RP.Landmarks.housesBy(ox, oz, 326) : []).forEach(function (h) { (h.boxes || []).forEach(function (b) { if (b.y0 > 1 || b.y1 < 3 || Math.abs(b.x - ox) > 140 || Math.abs(b.z - oz) > 140) return; var c = Math.cos(b.yaw || 0), s = Math.sin(b.yaw || 0), P = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(function (e) { return [b.x + e[0] * b.hx * c + e[1] * b.hz * s, b.z + e[1] * b.hz * c - e[0] * b.hx * s]; }); for (var k = 0; k < 4; k++) { var p = P[k], q = P[(k + 1) & 3]; W.push([q[0], q[1], p[0], p[1], b.y1, hash(h.x, h.z)]); } }); });
    function cell(x, z) { var a = Math.floor((x - t.x0) * 2), b = Math.floor((z - t.z0) * 2); return a < 0 || b < 0 || a > 511 || b > 511 ? C.kind(x, z) : t.kinds[b * 512 + a]; }
    function high(x, z) { var a = Math.floor(x - t.x0), b = Math.floor(z - t.z0); return a < 0 || b < 0 || a > 255 || b > 255 ? false : H[b * 256 + a] > 90; }
    for (i = 0; i < W.length; i++) {
      var w = W[i], dx = w[2] - w[0], dz = w[3] - w[1], L = Math.hypot(dx, dz); if (L < 1.2 || (w[0] + w[2]) / 2 < t.x0 || (w[0] + w[2]) / 2 >= t.x0 + 256 || (w[1] + w[3]) / 2 < t.z0 || (w[1] + w[3]) / 2 >= t.z0 + 256) continue; dx /= L; dz /= L; var nx = dz, nz = -dx, m = Math.ceil(L), D = [], d;
      for (j = 0; j < m; j++) { var u = (j + 0.5) * L / m, x = w[0] + dx * u, z = w[1] + dz * u, got = 0; for (d = 0.3; d < (w[4] > 27 ? 14 : BARE); d += 0.25) { var k = cell(x + nx * d, z + nz * d); if (d > 1.3 && high(x + nx * d, z + nz * d) && k !== 1) break; if (k === 3) continue; if (k === 1) got = d; break; } D.push(got); }
      for (j = 0; j < m;) {   // stretches of one depth, 12 m at most
        if (D[j] < 0.55) { j++; continue; } var a = j, sum = 0; while (j < m && D[j] >= 0.55 && Math.abs(D[j] - D[a]) < 0.45 && j - a < 12) sum += D[j++]; var e = sum / (j - a), l = (j - a) * L / m, mid = (a + j) / 2 * L / m, len = l; o.bare += len;
        // round the outer corner of a house, to the walk of the other street
        [-1, 1].forEach(function (s) { if (s < 0 ? a : j < m) return; var u = s < 0 ? 0 : L, g; for (g = 0.4; g < (w[4] > 27 ? 14 : BARE); g += 0.4) { var hx = w[0] + dx * (u + s * g), hz = w[1] + dz * (u + s * g), k1 = cell(hx + nx * 0.4, hz + nz * 0.4), k2 = cell(hx + nx * e * 0.6, hz + nz * e * 0.6); if (high(hx + nx * 1.4, hz + nz * 1.4)) return; if (k1 === 1 && k2 === 1) { if (g > 0.5) { l += g; mid += s * g / 2; } return; } if (k1 !== 3 && k1 !== 1 || k2 !== 3 && k2 !== 1) return; } });
        var X = w[0] + dx * mid + nx * e / 2, Z = w[1] + dz * mid + nz * e / 2; if (l < 0.9) continue;
        if (own.some(function (f) { var p = X - f.x, q = Z - f.z; return Math.abs(p * f.c - q * f.s) < f.w / 2 + 0.3 && Math.abs(p * f.s + q * f.c) < f.d / 2 + 0.3; }) || spokenFor(X, Z)) { o.used += len; continue; } o.strips.push([X, Z, Math.atan2(nx, nz), l, e, w[4], w[5]]); o.paved += len;
      } if ((++n & 31) === 0) yield 0;
    }
  }
  function spokenFor(x, z) { return Math.hypot(x - 458, z - 5628) < 120 || RP.Sets && RP.Sets.has(x, z, 0) || RP.Play && RP.Play.on(x, z, 1, 0, 2, 2); }
  var FLAG = ['#8b9199', '#92989f', '#868c93', '#969ba0'], STONE = ['#b3b9c1', '#a1a7af', '#bbc1c8', '#c0c4c9'];   // (bluish here: the paint's light is warmer than the ground's)
  function pave(o) {   // (a short piece, a recess or a slanted corner, goes with the long front beside it: its stone, and the way its joints run)
    var S = o.strips, big = S.filter(function (q) { return q[3] > 5; }); o.L.frame(0, 0, 0); S.forEach(function (q) { var m = q, bd = 20; if (q[3] <= 5) big.forEach(function (e) { var r = Math.hypot(e[0] - q[0], e[1] - q[1]) - e[3] / 2; if (r < bd) { bd = r; m = e; } }); var k = m[6], tall = m[5] > 27, b = k * 7.31 % 1, p = tall ? (b < 0.75 ? 2 : 0) : b < 0.26 ? 1 : 0; o.L.paint('flags', q[0], q[1], q[3], q[4] + 0.08, q[2], { y: 0.003, p: p, seed: ((m[2] % HP) + HP) % HP, c: p === 1 ? (k < 0.5 ? '#626b75' : '#6b727a') : (p === 2 ? STONE : FLAG)[Math.floor(k * 4)] }); }); o.rims = 0; o.plans.forEach(function (f) { rim(o, f); }); }
  // the lots lie a little inside the ground they stand for: what is left round a garden or a court, up to the walk or the wall, gets the sidewalk's flags
  function rim(o, f) {
    if (f.cls !== 3 || !/^(court|grove|estate|garden|backyards|court10|front)$/.test(f.kind)) return; var t = f.t, H = t.h, q = f.yaw, hue = FLAG[Math.floor(f.seed * 4)];
    function end(x, z) { if (C.kind(x, z) !== 3) return true; var a = Math.floor(x - t.x0), b = Math.floor(z - t.z0); return a < 0 || b < 0 || a > 255 || b > 255 || H[b * 256 + a] > 160; }
    [[0, 1, 'F'], [1, 0, 'R'], [0, -1, 'B'], [-1, 0, 'L']].forEach(function (e, k) {
      if (f[e[2]] !== 1 && f[e[2]] !== 2) return; var A = k & 1 ? f.d : f.w, D = (k & 1 ? f.w : f.d) / 2, n = Math.max(1, Math.round(A / 3)), st = A / n, run = null, i, g, u;
      function put() { if (!run || run.g < 0.2) return; var m = (run.a + run.b) / 2, v = D + run.g / 2, x = e[0] * v + e[1] * m, z = e[1] * v - e[0] * m; o.rims++; o.L.paint('flags', f.wx(x, z), f.wz(x, z), run.b - run.a + (run.a <= -A / 2 + 0.01 ? 0.5 : 0) + 0.02, run.g + 0.1, q + k * HP, { y: 0.002, p: 0, seed: ((q % HP) + HP) % HP, c: hue }); }
      for (i = 0; i <= n; i++) {
        g = -1; if (i < n) { u = -A / 2 + (i + 0.5) * st; for (g = 0.1; g < 2.2; g += 0.2) { var x = e[0] * (D + g) + e[1] * u, z = e[1] * (D + g) - e[0] * u; if (end(f.wx(x, z), f.wz(x, z))) break; } if (g >= 2.2) g = 0; }
        if (run && i < n && Math.abs(run.g - g) < 0.15) { run.b += st; continue; } put(); run = i < n ? { a: u - st / 2, b: u + st / 2, g: g } : null;
      }
    });
  }
  function build(o, end) {
    if (!o.wall) o.wall = walled(o.t); if (!o.laid) { var g = o.lay || (o.lay = fronts(o)); while (!g.next().done) if (performance.now() > end) return false; pave(o); o.laid = true; o.lay = null; if (performance.now() > end) return false; }
    while (o.at < o.plans.length) { var f = o.plans[o.at], K = f.K; if (!o.cmd) o.L.frame(f.x, f.z, f.yaw); while (o.cmd < K.length) { var c = K[o.cmd++]; if (c[0] === 'mural') mural(o.L, f, c); else if (c[0] === 'low') { upstairs(); if (RP.Parked && RP.Parked.low) RP.Parked.low(f.wx(c[1], c[2]), f.wz(c[1], c[2]), c[3]); } else if (o.wall.length && (c[0] === 'add' && stuck(o.wall, f, c) || c[0] === 'solid' && within(o.wall, f.wx(c[1].x, c[1].z), f.wz(c[1].x, c[1].z), 0))) continue; else o.L[c[0]](c[1], c[2], c[3], c[4], c[5], c[6], c[7], c[8]); if ((o.cmd & 7) === 0 && performance.now() > end) return false; } f.K = null; f.O = null; o.cmd = 0; o.at++; } return true;
  }
  U.busy = 0;
  function frame() {
    var k, o, best = null, bd = 1e9, f = RP.G.focus || RP.R.camera.position, t0 = performance.now(), n = 0; for (k in U.tiles) { o = U.tiles[k]; if (o.done || o.t.told === false) continue; n++; var d = Math.hypot(o.t.x0 + 128 - f.x, o.t.z0 + 128 - f.z); if (!U.fast && waits(o, t0, d)) { if (d > 420) n--; continue; } if (d < bd) { bd = d; best = o; } } U.busy = n; if (!best) return;
    var ok = build(best, t0 + (U.fast ? 60 : 2)); best.bms += performance.now() - t0; if (!ok) return; if (performance.now() - t0 > 1 && !U.fast) return; best.done = true; var t1 = performance.now(); best.L.done(); best.dms = performance.now() - t1; if (best.t.near) best.L.near(true);
  }
  function drop(t) { var o = U.tiles[t.k]; if (!o) return; if (o.done) o.L.drop(); delete U.tiles[t.k]; }
  C.on('tile', regrade); C.on('tile', tileIn); C.on('drop', drop); C.on('near', function (t) { var o = U.tiles[t.k]; if (o && o.done) o.L.near(true); }); C.on('far', function (t) { var o = U.tiles[t.k]; if (o && o.done) o.L.near(false); });
  U.list = function (kind, x, z, r) { var out = []; for (var k in U.tiles) U.tiles[k].plans.forEach(function (f) { if ((!kind || f.kind === kind) && Math.hypot(f.x - x, f.z - z) < r) out.push(f); }); return out; };
  U.at = function (x, z) { var t = C.at(x, z), o = t && U.tiles[t.k]; if (o) for (var i = 0; i < o.plans.length; i++) { var f = o.plans[i], dx = x - f.x, dz = z - f.z; if (Math.abs(dx * f.c - dz * f.s) < f.w / 2 && Math.abs(dx * f.s + dz * f.c) < f.d / 2) return f; } return null; };
  RP.sys.add('yards', {
    order: 5,   // (its list has to be there before the first tile is)
    load: function () { var g = fetch('assets/yards/green.json').then(function (r) { return r.json(); }).then(function (d) { GREEN = d; }).catch(function () { }); var h = fetch('assets/yards/courts.json').then(function (r) { return r.json(); }).then(function (d) { REAL = U.real = d; parks(); }).catch(function () { }), m = Promise.all(['paved', 'schools', 'full', 'built'].map(function (n) { return fetch('assets/yards/' + n + '.json').then(function (r) { return r.json(); }).catch(function () { return {}; }); })).then(function (d) { ASPH = d[0]; SCHOOLS = d[1]; FULL = d[2]; BUILT = d[3]; }); return fetch('assets/yards/lots.json?v=3').then(function (r) { return r.json(); }).then(function (d) { return g.then(function () { return h; }).then(function () { return m; }).then(function () { return d; }); }).then(function (d) { DATA = d; KEEP = U.keep = d.keep || []; delete d.keep; }); },
    start: function () { for (var k in U.tiles) if (U.tiles[k].done) U.tiles[k].L.reset(); },
    frame: function () { RP.sys.bit('yards', frame, 2); }
  });
})();
