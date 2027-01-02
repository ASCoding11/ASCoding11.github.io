/*
 * Road Rascals: the rules. Everything that decides what happens is here and nothing that draws: the course generator,
 * where every vehicle, log, pontoon and train is at a moment, one hop, every way to be knocked out, the sweeper behind
 * you, the bots, and replays. No page, no clock, no Math.random, so node runs it (tests/core.test.mjs) and every player
 * in a room gets exactly the same course and traffic from one seed and one start time.
 *
 * Units: columns and rows. Columns run -6 to 6 (x to the right), rows count up as you go forward, one row is one tile.
 * Time is in seconds and moves in steps of 1/120 (STEP). Traffic is never simulated: every position is worked out from
 * the time alone (offs(), trainAt(), floatAt()), so nothing about it ever has to be sent or remembered.
 * Only + - * / and floor are used on numbers that decide anything (no sin or pow): those can differ in the last digit
 * between browsers, and a replay has to come out the same everywhere.
 */
(function (root) {
  'use strict';
  var W = 6, COLS = 13, STEP = 1 / 120, HOP = 0.125, GLIDE = 0.085, FLY = 0.46, WLEN = 25;
  var PR = 0.25, CZ = 0.36;             // half the player's width, half a vehicle's depth, both a little less than drawn
  var EDGE = 7.1;                       // carried past this by a log or a walkway, you're gone
  var WORLDS = ['town', 'snow', 'desert', 'harbour', 'space'];
  var F = 0, R = 1, B = 2, L = 3;       // directions: forward, right, back, left
  var DX = [0, 1, 0, -1], DR = [1, 0, -1, 0];
  var LEN = [1.5, 2.1, 3.6, 6.2];       // vehicle lengths by size: small, middle, long, extra long

  function rng(a) {
    a = a >>> 0;
    return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function hash(s) { var h = 2166136261, i; s = String(s); for (i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function mod(a, n) { return a - Math.floor(a / n) * n; }
  // How hard row r is, 0 to never quite 1. Under the first rules it is a half at row 120. The second rules are the same
  // up to row 10, then climb faster for the next 50 or so (a half at row 63) and level off sooner. Anything that doesn't ask for RULES gets the first ones: they
  // are kept so that an online room with an older copy of the page in it, and a daily run made before, still agree.
  var RULES = 2, LIFT = 90, TIGHT = 1.2;       // TIGHT: tiles off the spare room between vehicles, all of it by row 30
  function diff(r, rules) { if (rules > 1 && r > 10) r += LIFT * (r - 10) / (r + 20); return r <= 0 ? 0 : r / (r + 120); }

  // ---------------- The course ----------------
  // What each world is made of: [kind, weight]. `own` is the idea only that world has (town: traffic lights, snow: ice
  // you slide on, desert: quicksand, harbour: pontoons that dip, space: launch pads and moving walkways).
  var MIX = {
    town: { own: ['light'], w: [['road', 5], ['light', 2.2], ['water', 2], ['pads', 1], ['rail', 1.4]] },
    snow: { own: ['ice'], w: [['road', 4], ['ice', 3], ['water', 2], ['rail', 1.1], ['pads', 0.7]] },
    desert: { own: ['sand'], w: [['road', 4.6], ['sand', 3], ['rail', 1.6], ['water', 1]] },
    harbour: { own: ['float'], w: [['road', 3.4], ['float', 2.8], ['water', 1.8], ['rail', 1], ['light', 1]] },
    space: { own: ['belt', 'launch'], w: [['road', 3], ['belt', 2.4], ['launch', 2], ['water', 1.8], ['rail', 1.2], ['pads', 0.6]] }
  };
  function full() { var a = [], i; for (i = 0; i < COLS; i++) a.push(1); return a; }
  function none() { var a = [], i; for (i = 0; i < COLS; i++) a.push(0); return a; }
  function count(a) { var n = 0, i; for (i = 0; i < COLS; i++) if (a[i]) n++; return n; }
  // Which columns of a still row can be reached from the ones reachable before it: straight on, then along the row.
  function flood(prev, open) {
    var a = none(), i;
    for (i = 0; i < COLS; i++) if (prev[i] && open[i]) a[i] = 1;
    for (i = 1; i < COLS; i++) if (a[i - 1] && open[i]) a[i] = 1;
    for (i = COLS - 2; i >= 0; i--) if (a[i + 1] && open[i]) a[i] = 1;
    return a;
  }

  // No dead ends: wherever you can stand on one row, the next row has a way on from there. For every stretch of `prev`
  // with nothing open ahead of it, one column is opened. Without this a course could be passable on the left and a trap,
  // rows long, on the right.
  function exits(prev, open, rnd, fix) {
    var i, a = -1, ok = 0, c;
    for (i = 0; i <= COLS; i++) {
      if (i < COLS && prev[i]) { if (a < 0) { a = i; ok = 0; } if (open[i]) ok = 1; }
      else if (a >= 0) { if (!ok) { c = a + Math.floor(rnd() * (i - a)); open[c] = 1; fix(c); } a = -1; }
    }
  }

  var CLEAR = 16;      // for this many rows nothing stands in the way straight ahead of the start, so a first go can be all taps
  var BACK = { k: 'grass', w: 0, r: -1, b: full(), coins: [] };
  function Course(seed, o) {
    o = o || {};
    this.seed = seed >>> 0; this.o = o;
    this.first = clamp(o.world | 0, 0, 4); this.one = !!o.one;     // one: stay in the first world all the way
    this.finish = o.finish | 0; this.rules = o.rules > 1 ? RULES : 1;
    this.rnd = rng(seed); this.L = []; this.todo = []; this.reach = full();
    this.wi = 0; this.wr = 0; this.seg = 0; this.last = ''; this.ld = 1; this.sinceRail = 9;
  }
  Course.prototype.world = function (i) { return this.one ? this.first : (this.first + i) % 5; };
  Course.prototype.lane = function (r) { if (r < 0) return BACK; while (this.L.length <= r) this.gen(); return this.L[r]; };
  Course.prototype.pick = function (a) { return a[Math.floor(this.rnd() * a.length)]; };

  Course.prototype.plan = function () {
    var r = this.L.length, d = diff(r, this.rules), rnd = this.rnd, T = this.todo, i, n, k, m;
    if (r === 0) { T.push({ k: 'grass', clear: 1 }, { k: 'grass', clear: 1 }, { k: 'grass', dens: 0.1 }, { k: 'road', easy: 1 }, { k: 'grass' }); return; }
    if (this.finish && r >= this.finish) { T.push({ k: 'grass', clear: 1, fin: r === this.finish ? 1 : 0 }); return; }
    if (r - this.wr >= WLEN && !this.one) { this.wi++; this.wr = r; this.seg = 0; this.last = ''; T.push({ k: 'grass', gate: 1 }, { k: 'grass' }); return; }
    var mix = MIX[WORLDS[this.world(this.wi)]];
    this.seg++;
    if (this.seg === 2 && this.o.show !== 0) k = this.pick(mix.own);
    else {
      var tot = 0, w = mix.w.map(function (e) { var x = e[1]; if (e[0] === this.last) x *= 0.45; if (e[0] === 'rail' && r < 14) x = 0; if (e[0] === 'road') x *= 1 + d * 0.5; tot += x; return x; }, this), v = rnd() * tot;
      for (i = 0; i < w.length - 1 && v >= w[i]; i++) v -= w[i];
      k = mix.w[i][0];
    }
    this.last = k; n = 1; m = rnd();
    if (k === 'road') n = 1 + Math.floor(m * Math.min(1.7 + d * 3.6, r < 140 ? 3.99 : 4.99));
    else if (k === 'light') n = 1 + Math.floor(m * (2.1 + d * 1.5));
    else if (k === 'water') n = 1 + Math.floor(m * (1.7 + d * 3));
    else if (k === 'pads') n = 1 + Math.floor(m * (1.4 + d * 1.4));
    else if (k === 'rail') n = 1 + Math.floor(m * (1.2 + d * 1.6));
    else if (k === 'ice') n = 2 + Math.floor(m * (1.6 + d * 2));
    else if (k === 'sand') n = 1 + Math.floor(m * (1.8 + d * 2));
    else if (k === 'float') n = 1 + Math.floor(m * (1.6 + d * 2));
    else if (k === 'belt') n = 1 + Math.floor(m * (1.8 + d * 1.6));
    if (k === 'launch') {
      var cols = [], c0 = Math.floor(rnd() * 5), c1 = 6 + Math.floor(rnd() * 5);
      cols.push(c0 + 1, c1 + 1);
      T.push({ k: 'grass', up: cols, dens: 0.1 }, { k: rnd() < 0.5 ? 'road' : 'water' }, { k: 'road' }, { k: 'grass', keep: cols, dens: 0.12 });
    } else {
      for (i = 0; i < n; i++) T.push({ k: k, i: i, n: n });
      // later on, two kinds of danger back to back with no rest between them
      if (d > 0.3 && rnd() < d * 0.55 && k !== 'ice' && k !== 'float' && k !== 'pads') T.push({ k: k === 'road' ? (rnd() < 0.4 && r > 30 ? 'rail' : 'road') : 'road' });
    }
    // a rest: one row, sometimes two or three
    m = rnd(); n = m < 0.6 + d * 0.25 ? 1 : m < 0.93 ? 2 : 3;
    for (i = 0; i < n; i++) T.push({ k: 'grass', after: k });
  };

  Course.prototype.gen = function () {
    if (this.finish && this.L.length === this.finish) this.todo.length = 0;     // the finish line is always on clear, dry ground
    if (!this.todo.length) this.plan();
    var s = this.todo.shift(), r = this.L.length, d = diff(r, this.rules), rnd = this.rnd, i, c, n, v, x, g, a, tries;
    var l = { k: s.k, r: r, w: this.world(this.wi), coins: [], sd: Math.floor(rnd() * 1e9) };
    if (s.gate) l.gate = 1; if (s.fin) l.fin = 1;
    if (this.finish && r > this.finish + 14) { l.k = 'grass'; l.b = none(); this.L.push(l); return; }
    var open = full(), need = 4, out = s.k !== 'ice' && this.way || []; if (s.k !== 'ice') this.way = null;
    if (s.k === 'grass') {
      l.b = none();
      if (!s.clear) {
        var dens = s.dens != null ? s.dens : 0.1 + 0.22 * d;
        if (s.after === 'water' || s.after === 'belt') dens = Math.min(dens, 0.2);
        for (i = 0; i < COLS; i++) if (rnd() < dens) { l.b[i] = 1 + Math.floor(rnd() * 6); open[i] = 0; }
        (s.keep || s.up || []).forEach(function (q) { l.b[q] = 0; open[q] = 1; });
        for (tries = 0; tries < 30 && count(a = flood(this.reach, open)) < need; tries++) {
          c = Math.floor(rnd() * COLS); for (i = 0; i < COLS && open[c]; i++) c = (c + 5) % COLS;
          l.b[c] = 0; open[c] = 1;
        }
      }
      out.forEach(function (q) { l.b[q] = 0; open[q] = 1; });
      if (r < CLEAR) { l.b[W] = 0; open[W] = 1; }
      exits(this.reach, open, rnd, function (q) { l.b[q] = 0; });
      if (s.up) { l.up = none(); s.up.forEach(function (q) { l.up[q] = 1; }); }
      this.reach = flood(this.reach, open);
      if (r > 2 && rnd() < 0.34) this.coin(l, this.reach, rnd() < 0.06 ? 5 : 1);
    } else if (s.k === 'road' || s.k === 'light') {
      this.ld = rnd() < 0.78 ? -this.ld : this.ld;
      l.dir = this.ld;
      v = s.easy ? 1.7 : 1.7 + rnd() * 1.6 + d * (1.6 + rnd() * 3.2);
      if (s.k === 'light') { v *= 1.25; l.T = 5.2 + rnd() * 2.2; l.G = l.T * (0.5 + 0.14 * d); l.ph = rnd() * l.T; }
      l.v = v;
      var pl = r ? this.L[r - 1] : null, long = rnd() < 0.18 + d * 0.22 && !(pl && pl.long), gap = 1.9 + v * (long ? 0.95 : 0.62);
      if (long) l.long = 1;
      l.cars = []; x = 0;
      var spread = 5.2 - 3.6 * d - (this.rules > 1 ? TIGHT * clamp((r - 10) / 20, 0, 1) : 0);
      while (x < 50) {
        i = long ? (rnd() < 0.45 + d * 0.2 ? 3 : 2) : rnd() < 0.5 ? 0 : rnd() < 0.72 ? 1 : 2;
        l.cars.push({ x: x + LEN[i] / 2, n: LEN[i], s: i, m: Math.floor(rnd() * 4), t: Math.floor(rnd() * 8) });
        x += LEN[i] + gap + rnd() * spread + (rnd() < 0.18 ? 3 : 0);
      }
      l.S = x;
      if (rnd() < 0.2) this.coin(l, this.reach, 1);
      this.reach = full();            // you can walk along a road, so anywhere past it can be reached
    } else if (s.k === 'rail') {
      l.dir = rnd() < 0.5 ? 1 : -1; l.v = 30; l.n = 12 + Math.floor(rnd() * 3) * 4; l.P = 9.4 - d * 3 + rnd() * 2.4; l.ph = rnd() * l.P; l.warn = 1.1;
      if (rnd() < 0.25) this.coin(l, this.reach, 1);
      this.reach = full();
    } else if (s.k === 'water') {
      this.ld = -this.ld; l.dir = this.ld;
      l.v = 1 + rnd() * 0.9 + d * (0.5 + rnd() * 1.3);
      l.cars = []; x = 0;
      while (x < 46) {
        n = 2 + Math.floor(rnd() * (3.4 - d * 1.2)); if (rnd() < 0.12) n++;
        g = 1.1 + rnd() * (1.3 + d * 1.5);
        l.cars.push({ x: x + n / 2, n: n, s: n, m: Math.floor(rnd() * 3), t: Math.floor(rnd() * 8) });
        x += n + g;
      }
      l.S = x; this.reach = full();
    } else if (s.k === 'pads') {
      l.p = none();
      for (i = 0; i < COLS; i++) l.p[i] = rnd() < 0.55 - d * 0.16 ? 1 : 0;
      for (tries = 0; tries < 40 && count(flood(this.reach, l.p)) < 2; tries++) l.p[Math.floor(rnd() * COLS)] = 1;
      out.forEach(function (q) { l.p[q] = 1; });
      exits(this.reach, l.p, rnd, function () {});
      this.reach = flood(this.reach, l.p);
    } else if (s.k === 'float') {
      l.p = none();
      for (i = 0; i < COLS; i++) l.p[i] = rnd() < 0.78 - d * 0.18 ? 1 : 0;
      for (tries = 0; tries < 40 && count(flood(this.reach, l.p)) < 3; tries++) l.p[Math.floor(rnd() * COLS)] = 1;
      out.forEach(function (q) { l.p[q] = 1; });
      exits(this.reach, l.p, rnd, function () {});
      l.T = 3.8 - d * 0.9 + rnd() * 0.7; l.ph = rnd(); l.wv = (rnd() < 0.5 ? 1 : -1) * (0.05 + rnd() * 0.08); l.up = 0.64;
      this.reach = flood(this.reach, l.p);
    } else if (s.k === 'sand') {
      l.b = none(); l.q = none(); l.hold = 1.25 - 0.45 * d;
      for (i = 0; i < COLS; i++) { if (rnd() < 0.07 + d * 0.08) { l.b[i] = 1 + Math.floor(rnd() * 6); open[i] = 0; } else l.q[i] = rnd() < 0.86 ? 1 : 0; }
      for (tries = 0; tries < 30 && count(flood(this.reach, open)) < need; tries++) { c = Math.floor(rnd() * COLS); if (l.b[c]) { l.b[c] = 0; l.q[c] = 1; open[c] = 1; } }
      if (r < CLEAR && l.b[W]) { l.b[W] = 0; l.q[W] = 1; open[W] = 1; }
      exits(this.reach, open, rnd, function (q) { l.b[q] = 0; l.q[q] = 1; });
      this.reach = flood(this.reach, open);
      if (rnd() < 0.3) this.coin(l, this.reach, 1);
    } else if (s.k === 'ice') {
      // Rocks on the ice stop you, so they are what you steer by. A straight way through is always left open: the
      // columns in `way`, one for every place you could come from, have no rock in any row of the pond or just past it.
      if (s.i === 0) { this.way = []; for (i = 0; i <= COLS; i++) { if (i < COLS && this.reach[i]) { if (a == null) a = i; } else if (a != null) { this.way.push(a + Math.floor(rnd() * (i - a))); a = null; } } }
      l.b = none(); l.i = none();
      for (i = 0; i < COLS; i++) {
        if (rnd() < 0.13 + d * 0.12 && this.way.indexOf(i) < 0) { l.b[i] = 1 + Math.floor(rnd() * 6); open[i] = 0; }
        else l.i[i] = rnd() < 0.9 ? 1 : 0;
      }
      if (r < CLEAR && l.b[W]) { l.b[W] = 0; l.i[W] = 1; open[W] = 1; }
      exits(this.reach, open, rnd, function (q) { l.b[q] = 0; l.i[q] = 1; });
      this.reach = flood(this.reach, open);
      if (rnd() < 0.35) this.coin(l, this.reach, 1);
    } else if (s.k === 'belt') {
      this.ld = -this.ld; l.dir = this.ld; l.v = 1.1 + rnd() * 0.8 + d * 1.1;
      this.reach = full();
    }
    this.L.push(l);
  };
  Course.prototype.coin = function (l, reach, v) {
    var a = [], i; for (i = 1; i < COLS - 1; i++) if (reach[i] && !(l.up && l.up[i])) a.push(i);
    if (a.length) l.coins.push({ c: this.pick(a) - W, v: v });
  };

  // ---------------- Where things are at time t ----------------
  // How far a lane's traffic has moved. A lane with lights runs for G seconds of every T and stands still for the rest,
  // easing off and pulling away over RAMP.
  var RAMP = 0.45;
  function run(l, t) {
    if (l.k !== 'light') return l.v * t;
    var u = t + l.ph, k = Math.floor(u / l.T), q = u - k * l.T, one = l.G - RAMP, s;
    if (q < RAMP) s = q * q / (2 * RAMP);
    else if (q < l.G - RAMP) s = q - RAMP / 2;
    else if (q < l.G) { var e = l.G - q; s = one - e * e / (2 * RAMP); }
    else s = one;
    return l.v * (k * one + s);
  }
  // 'go', 'slow' (about to stop), 'stop', or 'ready' (about to go)
  function lightAt(l, t) { var q = mod(t + l.ph, l.T); return q < l.G - 0.7 ? 'go' : q < l.G - 0.1 ? 'slow' : q < l.T - 0.7 ? 'stop' : 'ready'; }
  function offs(l, i, D) { return mod(l.cars[i].x + l.dir * D, l.S) - l.S / 2; }     // the middle of vehicle or log i
  function carX(l, i, t) { return offs(l, i, run(l, t)); }
  function trainAt(l, t) {                                                            // { on, x (middle), warn }
    var q = mod(t + l.ph, l.P), a = q - l.warn, f = -30 + l.v * a;
    return { warn: q < l.warn + (36 + l.n) / l.v, on: a >= 0 && f - l.n < 30, x: l.dir * (f - l.n / 2), n: l.n };
  }
  function floatAt(l, c, t) {                                                         // 0 up … 1 under; wob: about to go
    var u = mod(t / l.T + l.ph + c * l.wv, 1), y = 0;
    if (u > l.up) { y = Math.min(1, (u - l.up) / 0.07); if (u > 0.94) y = Math.max(0, (1 - u) / 0.06); }
    return { y: y, wob: u > l.up - 0.17 && u <= l.up, u: u };
  }
  function slotOf(l, x, t, tol) {        // the place on a log nearest x at time t, or null
    var D = run(l, t), i, best = null, bd = tol;
    for (i = 0; i < l.cars.length; i++) {
      var m = offs(l, i, D), n = l.cars[i].n; if (Math.abs(x - m) > n / 2 + tol) continue;
      var o = clamp(Math.floor(x - m + n / 2), 0, n - 1) - n / 2 + 0.5, e = Math.abs(m + o - x);
      if (e < bd) { bd = e; best = { i: i, o: o, x: m + o }; }
    }
    return best;
  }

  // ---------------- One player ----------------
  function newP(o) {
    o = o || {};
    return { id: o.id || 0, x: o.x || 0, r: o.r || 0, hop: 0, ht: 0, hd: HOP, fx: 0, fr: 0, tx: 0, tr: 0, dir: 0, ride: -1, off: 0, to: -1, toff: 0,
      glide: 0, fly: 0, sink: 0, alive: 1, dk: '', dt: 0, dv: 0, inv: 0, ns: 0, bump: 0, best: o.r || 0, coins: 0, got: {}, q: [], hops: 0, fin: 0, mar: 0,
      sx: o.x || 0, sr: o.r || 0, n: { road: 0, rail: 0, log: 0, ice: 0, sand: 0, float: 0, belt: 0, fly: 0, light: 0, close: 0, shove: 0 }, ev: null };
  }
  var SIM = ['x', 'r', 'hop', 'ht', 'hd', 'fx', 'fr', 'tx', 'tr', 'dir', 'ride', 'off', 'to', 'toff', 'glide', 'fly', 'sink', 'alive', 'inv', 'ns', 'bump', 'best', 'mar'];
  function cloneSim(p) { var o = { q: [], ev: null, sim: 1 }, i; for (i = 0; i < SIM.length; i++) o[SIM[i]] = p[SIM[i]]; return o; }
  function say(p, e, a) { if (p.ev) p.ev.push({ e: e, id: p.id, a: a }); }
  function die(p, k, t, v) { if (!p.alive) return; p.alive = 0; p.dk = k; p.dt = t; p.dv = v || 0; p.q.length = 0; say(p, 'die', k); }
  function posZ(p) { return p.hop ? p.fr + (p.tr - p.fr) * Math.min(1, p.ht / p.hd) : p.r; }
  function posX(p) { return p.hop ? p.fx + (p.tx - p.fx) * Math.min(1, p.ht / p.hd) : p.x; }
  function solid(l, c) { return c < -W || c > W || (l.b && l.b[c + W] > 0); }
  // The column to land in on a still row from x, stepping to the next one over if x is between two and the near one is shut.
  function colFor(l, x) {
    var c = clamp(Math.round(x), -W, W), o;
    if (!solid(l, c)) return c;
    if (Math.abs(x - c) > 0.12) { o = x > c ? c + 1 : c - 1; if (!solid(l, o)) return o; }
    return null;
  }

  // Start a hop. Returns false (and a little bump) if something is in the way.
  function start(C, p, dir, t, forced) {
    var dr = DR[dir], tr = p.r + dr, l = C.lane(tr), here = C.lane(p.r), dur = HOP, tx, s, to = -1, toff = 0;
    p.dir = dir;
    if (tr < 0) return bump(p, t);
    if (l.k === 'water') {
      if (!dr && p.ride >= 0) {
        var log = l.cars[p.ride], o = p.off + DX[dir];
        if (Math.abs(o) <= log.n / 2) { to = p.ride; toff = o; tx = carX(l, p.ride, t + dur) + o; }
      }
      if (to < 0) { s = slotOf(l, p.x + DX[dir], t + dur, 0.85); if (s) { to = s.i; toff = s.o; tx = s.x; } else tx = p.x + DX[dir]; }
    } else if (l.k === 'belt') {
      tx = clamp(p.x + DX[dir], -W - 0.45, W + 0.45); if (!dr && Math.abs(p.x + DX[dir]) > W + 0.5) return bump(p, t);
      if (!dr) tx += l.dir * l.v * dur;
    } else if (l.k === 'road' || l.k === 'light' || l.k === 'rail') {
      tx = Math.round(p.x) + DX[dir]; if (tx < -W || tx > W) { if (dr) tx = clamp(tx, -W, W); else return bump(p, t); }
    } else {
      s = dr ? colFor(l, p.x) : solid(l, Math.round(p.x) + DX[dir]) ? null : Math.round(p.x) + DX[dir];
      if (s === null) return bump(p, t);
      tx = s;
    }
    if (p.n) { if (here.k === 'road' || here.k === 'light') closeCall(p, here, t); }
    p.hop = 1; p.ht = 0; p.hd = dur; p.fx = p.x; p.fr = p.r; p.tx = tx; p.tr = tr; p.to = to; p.toff = toff; p.glide = 0; p.fly = 0; p.ride = -1; p.hops++; p.bump = 0;
    say(p, forced ? 'shoved' : 'hop', dir);
    return true;
  }
  function bump(p, t) { p.bump = t + 0.07; say(p, 'bump', p.dir); return false; }
  function closeCall(p, l, t) {
    var D = run(l, t), i, m, e, reach = 0.3 + l.v * 0.16;
    for (i = 0; i < l.cars.length; i++) { m = offs(l, i, D); e = (p.x - m) * l.dir - l.cars[i].n / 2; if (e > 0 && e < reach) { p.n.close++; say(p, 'close'); return; } }
  }

  function land(C, p, t) {
    var from = p.fr, l, c, i, flew = p.fly;
    p.hop = 0; p.x = p.tx; p.r = p.tr; p.fly = 0; l = C.lane(p.r); c = Math.round(p.x) + W;
    if (l.k === 'water') {
      if (p.to >= 0) { p.ride = p.to; p.off = p.toff; p.x = carX(l, p.ride, t) + p.off; if (p.n) p.n.log++; say(p, 'log'); }
      else { die(p, 'splash', t); return; }
    } else if (l.k === 'pads') { if (!l.p[c]) { die(p, 'splash', t); return; } }
    else if (l.k === 'float') { i = floatAt(l, c - W, t); if (!l.p[c] || i.y > 0.75) { die(p, 'splash', t); return; } if (p.n) p.n.float++; }
    else if (l.k === 'sand') { p.sink = 0; if (l.q[c] && p.n) p.n.sand++; }
    if (l.up && l.k === 'grass' && l.up[c]) {        // a launch pad: over the next two rows
      p.hop = 1; p.ht = 0; p.hd = FLY; p.fx = p.x; p.fr = p.r; p.tx = p.x; p.tr = p.r + 3; p.to = -1; p.fly = 1; p.dir = F; p.q.length = 0;
      if (p.n) p.n.fly++; say(p, 'fly'); 
    }
    if (p.r > p.best) {
      if (p.n) for (i = p.best + 1; i <= p.r; i++) { var k = C.lane(i - 1).k; if (k === 'road' || k === 'light') p.n.road++; if (k === 'light') p.n.light++; if (k === 'rail') p.n.rail++; if (k === 'belt') p.n.belt++; }
      p.best = p.r; say(p, 'row', p.r);
      if (C.finish && p.r >= C.finish && !p.fin) { p.fin = t; say(p, 'fin'); }
    }
    if (l.k === 'grass' && !p.fly) { p.sr = p.r; p.sx = p.x; }
    if (l.coins.length && p.got) for (i = 0; i < l.coins.length; i++) if (l.coins[i].c + W === c && !p.got[p.r + ':' + i]) { p.got[p.r + ':' + i] = 1; p.coins += l.coins[i].v; say(p, 'coin', l.coins[i].v); }
    if (flew) say(p, 'touch');
    // sliding: on ice you carry on the way you were going until something stops you or you choose another way
    if (l.k === 'ice' && l.i[c]) {
      if (p.q.length) return;
      var nr = p.r + DR[p.dir], nl = C.lane(nr), nc = Math.round(p.x) + DX[p.dir];
      if (nr < 0 || (nl.k !== 'ice' && nl.k !== 'grass') || solid(nl, nc)) { say(p, 'stop'); return; }
      p.hop = 1; p.ht = 0; p.hd = GLIDE; p.fx = p.x; p.fr = p.r; p.tx = nc; p.tr = nr; p.to = -1; p.glide = 1; if (p.n) p.n.ice++;
      say(p, 'glide');
    }
  }

  // Does a vehicle or train touch the player now? Returns its velocity (never 0), or 0.
  function struck(C, p, t) {
    var z = posZ(p), x = posX(p), a = Math.floor(z), k, l, i, m, h = PR + p.mar, D;
    for (k = a; k <= a + 1; k++) {
      if (Math.abs(z - k) >= CZ + PR || k < 0) continue;
      l = C.lane(k);
      if (l.k === 'road' || l.k === 'light') {
        D = run(l, t);
        for (i = 0; i < l.cars.length; i++) { m = offs(l, i, D); if (Math.abs(x - m) < l.cars[i].n / 2 - 0.07 + h) return { v: l.dir * l.v, train: 0, m: m, n: l.cars[i].n }; }
      } else if (l.k === 'rail') { m = trainAt(l, t); if (m.on && Math.abs(x - m.x) < m.n / 2 + h + p.mar * 3) return { v: l.dir * l.v, train: 1, m: m.x, n: m.n }; }
    }
    return null;
  }

  // One step of 1/120 s ending at time t.
  function stepP(C, p, t) {
    if (!p.alive) return;
    var l, d, s;
    if (p.hop) { p.ht += STEP; if (p.ht >= p.hd - 1e-9) land(C, p, t); }
    else {
      l = C.lane(p.r);
      if (l.k === 'water') { if (p.ride >= 0) p.x = carX(l, p.ride, t) + p.off; if (Math.abs(p.x) > EDGE) { die(p, 'swept', t, l.dir * l.v); return; } }
      else if (l.k === 'belt') { p.x += l.dir * l.v * STEP; if (Math.abs(p.x) > EDGE) { die(p, 'lost', t, l.dir * l.v); return; } }
      else if (l.k === 'float') { s = floatAt(l, Math.round(p.x), t); if (s.y > 0.75) { die(p, 'splash', t); return; } }
      else if (l.k === 'sand' && l.q[Math.round(p.x) + W]) { p.sink += STEP / l.hold; if (p.sink >= 1) { die(p, 'sand', t); return; } }
    }
    if (p.alive && !p.hop && p.q.length && t >= p.bump) { d = p.q.shift(); start(C, p, d, t); }
    if (p.alive && !p.fly && t >= p.inv) {
      s = struck(C, p, t);
      if (s) { if (s.train) die(p, 'train', t, s.v); else die(p, p.hop && !p.glide && p.tr !== p.fr && Math.abs(posZ(p) - p.fr) < 0.75 && Math.abs(posX(p) - s.m) < s.n / 2 - 0.2 ? 'bonk' : 'car', t, s.v); }
    }
  }
  // A press. The next hop waits its turn (two at most), so fast tapping never loses one.
  function press(p, dir) { if (!p.alive || p.fly) return false; if (p.q.length >= 2) p.q[1] = dir; else p.q.push(dir); return true; }
  // Pushed one tile by another player. Nobody can be pushed again for NOSHOVE s, or straight after a respawn.
  var NOSHOVE = 0.8;
  function shove(C, p, dir, t) {
    if (!p.alive || p.hop || t < p.ns || t < p.inv) return false;
    p.q.length = 0;
    if (!start(C, p, dir, t, true)) { p.bump = 0; return false; }
    p.ns = t + NOSHOVE; return true;
  }
  function respawn(C, p, t) {
    var r = p.sr, x = p.sx, n = newP({ id: p.id, x: x, r: r }), k = ['best', 'coins', 'got', 'hops', 'fin', 'n', 'ev', 'mar'], i;
    for (i = 0; i < k.length; i++) n[k[i]] = p[k[i]];
    for (i in n) p[i] = n[i];
    p.inv = t + 1.2; p.ns = t + 1.5; say(p, 'back');
  }

  // ---------------- The sweeper ----------------
  // Alone, it keeps its own pace, faster further on, and is never more than LAG rows behind your best. In Last one
  // standing it goes by the clock alone, so every player has it in the same place.
  var LAG = 9;
  function PACE(b, rules) { return 0.5 + 0.9 * diff(b, rules); }
  function sweepClock(t) { var u = t - 5; if (u <= 0) return -7; var a = Math.min(u, 120), v = 0.55 + 0.028 * a; return -7 + 0.55 * a + 0.014 * a * a + (u > 120 ? (u - 120) * v : 0); }

  // ---------------- A run ----------------
  // mode: 'endless', 'race' (to C.finish, you come back when knocked out) or 'stand' (one life each)
  function newRun(o) {
    var C = new Course(o.seed, { world: o.world, finish: o.finish, one: o.one, rules: o.rules }), n = o.n || 1, i, ps = [];
    for (i = 0; i < n; i++) ps.push(newP({ id: i, x: n === 1 ? 0 : [0, 2, -2, 4, -4, 6, -6, 1][i] }));
    return { C: C, mode: o.mode || 'endless', i: 0, t: 0, ps: ps, sweep: -7, go: 0, log: [], shoves: !!o.shoves, li: 0 };
  }
  function pressRun(Rn, p, dir) {
    if (!press(p, dir)) return false;
    if (!Rn.go) { Rn.go = 1; Rn.g0 = Rn.i; }
    if (Rn.mode === 'endless') { Rn.log.push(dir, Rn.i - Rn.li); Rn.li = Rn.i; }
    return true;
  }
  function stepRun(Rn) {
    var i, p, q, b = 0, k;
    Rn.i++; Rn.t = Rn.i * STEP;
    for (i = 0; i < Rn.ps.length; i++) {
      p = Rn.ps[i]; if (p.remote) continue;
      if (Rn.shoves && p.alive && !p.hop && p.q.length && Rn.t >= p.bump) nudge(Rn, p, p.q[0]);
      stepP(Rn.C, p, Rn.t);
      if (p.best > b) b = p.best;
      if (Rn.mode === 'race' && !p.alive && Rn.t > p.dt + 1.3 && !p.fin) respawn(Rn.C, p, Rn.t);
    }
    if (Rn.mode === 'endless') { if (Rn.go) Rn.sweep = Math.max(Rn.sweep + PACE(b, Rn.C.rules) * STEP, b - LAG); }
    else if (Rn.mode === 'stand') Rn.sweep = Rn.tow ? Math.max(sweepClock(Rn.t), b - 9.5) : sweepClock(Rn.t);   // tow: two on one screen, where nobody may fall out of the picture
    if (Rn.mode !== 'race') for (i = 0; i < Rn.ps.length; i++) { p = Rn.ps[i]; if (!p.remote && p.alive && posZ(p) < Rn.sweep - 0.1) die(p, 'sweep', Rn.t); }
  }
  // About to hop into someone: push them on first. Nobody is pushed on the first two rows, so a start is never a mess.
  function nudge(Rn, p, dir) {
    var i, q, tr = p.r + DR[dir], tx = p.x + DX[dir];
    if (p.r < 2) return;
    for (i = 0; i < Rn.ps.length; i++) {
      q = Rn.ps[i]; if (q === p || !q.alive || q.r !== tr || q.hop || Math.abs(q.x - tx) > 0.62) continue;
      if (q.remote) { if (Rn.t >= (q.ns || 0)) { q.ns = Rn.t + NOSHOVE; p.n.shove++; say(p, 'shove', q.id); if (Rn.onShove) Rn.onShove(p, q, dir); } }
      else if ((Rn.onPush && Rn.onPush(q, dir)), shove(Rn.C, q, dir, Rn.t)) { q.by = p.id; q.byT = Rn.t; p.n.shove++; say(p, 'shove', q.id); }
    }
  }

  // ---------------- Replays ----------------
  // A solo run is its seed plus every press: direction and how many steps since the last one. Playing those back gives
  // the same run to the row, which is how the daily ranking checks a score and how your ghost runs.
  // 0-3 is a press. A round online also has 4-7, pushed by someone in direction 0-3, and 8, nothing (a very long wait).
  var PK = ['abcdefghi', 'ABCDEFGHI', 'WXYZSTUVR'];
  function pack(log) { var s = '', i, v; for (i = 0; i < log.length; i += 2) { v = Math.min(log[i + 1], 46655).toString(36); s += PK[v.length - 1][log[i]] + v; } return s; }
  function unpack(s, all) {
    var out = [], i = 0, c, k, n, v; s = String(s || '');
    while (i < s.length) {
      c = s.charAt(i); for (n = 1; n < 4 && (k = PK[n - 1].indexOf(c)) < 0;) n++;
      if (n > 3 || (k > 3 && !all) || s.length < i + 1 + n || !/^[0-9a-z]+$/.test(c = s.substr(i + 1, n))) return null;
      v = parseInt(c, 36); out.push(k, v); i += 1 + n;
    }
    return out;
  }
  function player(o, str) {                // a run that plays itself; call step() until done
    var log = unpack(str), Rn = newRun(o), at = 0, next = log && log.length ? log[1] : Infinity;
    return { ok: !!log, run: Rn, step: function () { while (log && at < log.length && Rn.i >= next) { pressRun(Rn, Rn.ps[0], log[at]); at += 2; next = at < log.length ? next + log[at + 1] : Infinity; } stepRun(Rn); return Rn.ps[0].alive; }, left: function () { return log.length - at; } };
  }
  function verify(o, str) {                // how far a recorded run really got
    var P = player(o, str), idle = 0; if (!P.ok) return -1;
    while (P.step()) { if (!P.left() && ++idle > 120 * 30) break; if (P.run.i > 120 * 1800) break; }
    return P.run.ps[0].best;
  }

  // ---------------- A round online, played back by everyone in it ----------------
  // Your own page plays you and keeps a tape: each press and each push you took, with its step. Everyone else plays the
  // tape back with the same rules and gets the same run, so a finishing time, the moment somebody went out and the row
  // they reached are worked out on every page, never just read from a message.
  function Tape() { this.s = ''; this.li = 0; }
  Tape.prototype.add = function (k, i) { while (i - this.li > 46655) { this.s += pack([8, 46655]); this.li += 46655; } this.s += pack([k, i - this.li]); this.li = i; };
  // o: as for newRun, x: where they start, from: the step the round opens to presses
  function Judge(o, x, from) {
    this.Rn = newRun({ seed: o.seed, world: o.world, mode: o.mode, finish: o.finish, one: o.one, rules: o.rules }); this.p = this.Rn.ps[0]; this.p.x = this.p.sx = x;
    this.from = from || 0; this.s = ''; this.li = 0; this.up = 0; this.q = []; this.bad = false; this.p.ev = null;
  }
  // s: the tape so far, up: the step it is complete to. What was settled before can't change, and nothing is from later than now.
  Judge.prototype.feed = function (s, up, now) {
    if (this.bad) return false; up = Math.floor(up);
    if (typeof s !== 'string' || !(up >= 0) || up < this.up && s.length <= this.s.length) return false;       // an old message, late
    if (up > now + 240) return false;          // ahead of the round's clock: wait until it isn't
    var more, i, at = this.li, q = [];
    if (s.length > 24000 || s.slice(0, this.s.length) !== this.s || !(more = unpack(s.slice(this.s.length), true))) { this.bad = true; return false; }
    for (i = 0; i < more.length; i += 2) { at += more[i + 1]; if (more[i] < 8) { if (at < this.up || at < this.from || at > up || (more[i] > 3 && this.Rn.mode !== 'stand')) { this.bad = true; return false; } q.push([more[i], at]); } }
    this.q = this.q.concat(q); this.li = at; this.s = s; this.up = Math.max(this.up, up); return true;
  };
  // Play on to step i, or as far as the tape goes; at most `most` steps in one go. True once it is there.
  Judge.prototype.to = function (i, most) {
    var Rn = this.Rn, p = this.p, e, n = most || 1e9; i = Math.min(i, this.up);
    while (Rn.i < i && n-- > 0) {
      while (this.q.length && this.q[0][1] <= Rn.i) { e = this.q.shift(); if (e[0] < 4) { if (press(p, e[0])) Rn.go = 1; } else shove(Rn.C, p, e[0] - 4, Rn.t); }
      if (p.fin || (Rn.mode === 'stand' && !p.alive)) { Rn.i = i; Rn.t = i * STEP; this.q.length = 0; break; }        // finished or out: nothing after that counts
      stepRun(Rn);
    }
    return Rn.i >= i;
  };
  Judge.prototype.out = function () { return this.Rn.mode === 'stand' && !this.p.alive ? this.p.dt : null; };

  // ---------------- Finding a way through (the bots, and the test that no course is impossible) ----------------
  function Heap() { this.a = []; }
  Heap.prototype.push = function (n) { var a = this.a, i = a.length, p; a.push(n); while (i && a[p = (i - 1) >> 1].f > n.f) { a[i] = a[p]; i = p; } a[i] = n; };
  Heap.prototype.pop = function () { var a = this.a, top = a[0], n = a.pop(), i = 0, c; if (a.length) { while ((c = 2 * i + 1) < a.length) { if (c + 1 < a.length && a[c + 1].f < a[c].f) c++; if (a[c].f >= n.f) break; a[i] = a[c]; i = c; } a[i] = n; } return top; };
  // Search ahead with the real rules. o: ahead (rows to gain), cd (pause after each hop, s), mar (extra room around
  // vehicles), max (positions to look at), sweep(t) (where the sweeper will be). Returns the moves ([dir or -1 to wait]).
  function plan(C, p0, t0, o) {
    var goal = p0.r + (o.ahead || 5), cd = o.cd == null ? 0.05 : o.cd, W8 = 0.1, open = new Heap(), seen = {}, n = 0, best = null, node, p, t, d, q, tt, k, m, best0, cn = Math.round(cd / STEP), wn = Math.round(W8 / STEP);
    if (C.finish) goal = Math.min(goal, C.finish);
    p = cloneSim(p0); p.mar = o.mar || 0; t = t0;
    while (p.hop && p.alive) { t += STEP; stepP(C, p, t); }
    open.push({ p: p, t: t, f: 0, up: null, a: -1 });
    while (open.a.length && n < (o.max || 900)) {
      node = open.pop(); n++; p = node.p; t = node.t;
      if (!best || p.r > best.p.r) best = node;
      if (p.r >= goal) { best = node; break; }
      for (d = -1; d < 4; d++) {
        if (d === B && n > 200 && !o.back) continue;
        q = cloneSim(p); tt = t;
        if (d < 0) { for (k = 0; k < wn && q.alive; k++) { tt += STEP; stepP(C, q, tt); } }
        else {
          q.q.push(d); m = q.r; best0 = q.x;
          for (k = 0; k < 200 && q.alive; k++) { tt += STEP; stepP(C, q, tt); if (!q.hop) break; }
          if (!q.alive || (q.r === m && Math.abs(q.x - best0) < 0.3 && C.lane(m).k !== 'belt')) continue;
          for (k = 0; k < cn && q.alive; k++) { tt += STEP; stepP(C, q, tt); }
        }
        if (!q.alive || (o.sweep && q.r < o.sweep(tt) + 0.6)) continue;
        k = q.r + '|' + Math.round(q.x * 3) + '|' + Math.round(tt * 10) + '|' + Math.round(q.sink * 4);
        if (seen[k]) continue; seen[k] = 1;
        open.push({ p: q, t: tt, up: node, a: d, f: (tt - t0) + (goal - q.r) * (HOP + cd + 0.06) + (d === B ? 0.1 : 0) + Math.abs(q.x) * 0.01 });
      }
    }
    var out = []; if (best) for (node = best; node.up; node = node.up) out.unshift(node.a);
    return { moves: out, reached: best ? best.p.r : p0.r, ok: !!best && best.p.r >= goal, looked: n };
  }
  // A bot: thinks ahead like the solver, waits a little between hops, and now and then misjudges.
  // skill 0 (dawdles, careless) to 1 (quick, careful).
  function newBot(seed, skill) { return { rnd: rng(seed), sk: skill, next: 0.2, mv: [], think: 0, hesT: 0 }; }
  function stepBot(Rn, p, b) {
    if (!p.alive || p.hop || p.q.length || p.fin) { if (!p.alive) { b.mv.length = 0; b.next = Rn.t + 1.6 + b.rnd() * 0.5; } return; }
    if (b.ns !== p.ns) { b.ns = p.ns; b.mv.length = 0; }      // pushed (or put back): the old plan starts from the wrong place, so think again
    if (Rn.t < b.next) return;
    var sk = b.sk, rnd = b.rnd, d;
    if (!b.mv.length || b.think <= 0) {
      if (Rn.busy >= 1) return;           // one bot thinks at a time, so a frame never does two searches
      Rn.busy = (Rn.busy || 0) + 1;
      var rest = 0.05 + (1 - sk) * 0.17, ahead = 1; while (ahead < 9 && (Rn.C.lane(p.r + ahead).k !== 'grass' || Rn.C.lane(p.r + ahead).up)) ahead++;   // the next safe row
      var res = plan(Rn.C, p, Rn.t, { ahead: ahead, cd: rest, mar: rnd() < 0.04 + (1 - sk) * 0.09 ? -0.2 : 0.05 + sk * 0.1, max: 420, sweep: Rn.mode === 'stand' ? sweepClock : null });
      b.mv = res.moves; b.think = 12; b.safe = res.ok;
      if (!b.mv.length) { b.next = Rn.t + 0.12; return; }
    }
    d = b.mv.shift(); b.think--;
    if (d < 0) { b.next = Rn.t + 0.1 - STEP; b.think++; return; }
    press(p, d); if (!Rn.go) Rn.go = 1;
    // plans were made for a steady rhythm; a longer pause means the rest of the plan is stale, so think again
    var pause = 0.05 + (1 - sk) * 0.17, safe = Rn.C.lane(p.r + DR[d]).k === 'grass', extra = rnd() < (safe ? 0.7 - sk * 0.4 : 0.1 - sk * 0.08) ? 0.1 + rnd() * (0.7 - sk * 0.45) : 0;
    b.next = Rn.t + HOP + pause + extra; if (extra > 0) b.mv.length = 0;
  }

  root.RHCore = { W: W, COLS: COLS, STEP: STEP, HOP: HOP, GLIDE: GLIDE, FLY: FLY, WLEN: WLEN, WORLDS: WORLDS, LEN: LEN, DX: DX, DR: DR, LAG: LAG, PACE: PACE, RULES: RULES, rng: rng, hash: hash, mod: mod, clamp: clamp, diff: diff,
    Course: Course, run: run, carX: carX, lightAt: lightAt, trainAt: trainAt, floatAt: floatAt, posX: posX, posZ: posZ, newP: newP, stepP: stepP, start: start, press: press, shove: shove, respawn: respawn,
    sweepClock: sweepClock, newRun: newRun, pressRun: pressRun, stepRun: stepRun, pack: pack, unpack: unpack, player: player, verify: verify, Tape: Tape, Judge: Judge, plan: plan, newBot: newBot, stepBot: stepBot };
})(typeof window !== 'undefined' ? window : globalThis);
