/*
 * Idle Mine Tycoon's dig: something to do with your own hands under the mine. You drive a little digger through the rock and
 * bring up old bones, one after another, until six creatures stand in the cave (numbers and the list: data.js D.DIG; how it
 * looks and is steered: digview.js).
 *
 * A BONE lies broken in D.DIG.bits pieces somewhere in a patch of rock (site). Nobody shows you where: the lamp on the digger
 * does, from 1 (far from the nearest piece) to 5 (beside it), so you drive, watch the lamp and work it out. Tap a spot, or
 * hold and pull, and the digger goes there, round boulders and the quickest way it knows: earth is quick, stone is slow, open
 * tunnels are fast, and a crackling rock blows a hole when the drill touches it. All the pieces found make the bone whole; it
 * goes on the skeleton and pays +D.DIG.per on every sale for good, whatever is cashed in.
 *
 * WHEN. It opens with Cinder Gorge, the first time (its trophy says so, and trophies stay). Another bone turns up every
 * D.DIG.every hours, and they wait: three days away are nine bones to come back to. Nothing is lost, there is no streak, no
 * countdown, no fuel, and no way to fail. A clock turned back gives nothing twice. Nobody else digs for the player.
 * The same bone lies in the same place for everybody.
 *
 * Saved as one optional field, dig: { t: when the last bone turned up (ms), o: bones the player may have dug by now, n: dug, c: the tunnels of the
 * patch in work (a number for each row, a bit for each tile), b: pieces found there (bits), x, y: where the digger stands }.
 */
(function (root) {
  'use strict';
  var D = root.MLData || (typeof require === 'function' ? require('./data.js') : null);
  var G = D.DIG, W = G.w, H = G.h, PARTS = G.parts, ALL = G.list.length * PARTS;
  var OPEN = 0, EARTH = 1, STONE = 2, BOULDER = 3, BANG = 4;

  function whole(v, max) { return typeof v === 'number' && isFinite(v) && v > 0 ? Math.min(max, Math.floor(v)) : 0; }
  function rnd(seed) { seed = seed * 48271 % 2147483647 || 1; return function () { seed = seed * 16807 % 2147483647; return seed / 2147483647; }; }
  function creature(n) { return Math.min(G.list.length - 1, Math.floor(n / PARTS)); }

  // The patch bone n lies in: { t: what each tile is, bits: [[x, y] of each piece] }. The top row is open: the digger starts there.
  function site(n) {
    var C = G.list[creature(n)], r = rnd(n * 7919 + 101), t = [], i, x, y, k;
    for (i = 0; i < W * H; i++) t.push(i < W ? OPEN : EARTH);
    function blob(kind, many, size) {
      for (k = 0; k < many; k++) {
        x = Math.floor(r() * W); y = 2 + Math.floor(r() * (H - 2));
        for (i = 0; i < size; i++) { if (y > 1 && y < H && x >= 0 && x < W) t[y * W + x] = kind; if (r() < 0.5) x += r() < 0.5 ? -1 : 1; else y += r() < 0.5 ? -1 : 1; }
      }
    }
    blob(STONE, C.stone, 9); blob(OPEN, C.cave, 6); blob(BOULDER, C.boulder, 2); blob(BANG, C.bang, 1);
    // the pieces: apart from each other, a little way down, never under a boulder and never where the digger can't get to
    var ok = reach(t), bits = [], far = G.apart;
    for (i = 0; bits.length < G.bits; i++) {
      if (i > 200) { i = 0; far -= 0.5; }
      x = Math.floor(r() * W); y = 3 + Math.floor(r() * (H - 3));
      if (!ok[y * W + x] || t[y * W + x] === OPEN || t[y * W + x] === BANG || bits.some(function (b) { return Math.hypot(b[0] - x, b[1] - y) < far; })) continue;
      bits.push([x, y]);
    }
    return { t: t, bits: bits };
  }
  function reach(t) {
    var seen = [], q = [G.start]; seen[G.start] = true;
    while (q.length) near(q.pop(), function (j) { if (!seen[j] && t[j] !== BOULDER) { seen[j] = true; q.push(j); } });
    return seen;
  }
  function near(i, fn) { var x = i % W; if (x > 0) fn(i - 1); if (x < W - 1) fn(i + 1); if (i >= W) fn(i - W); if (i < W * (H - 1)) fn(i + W); }

  function Dig(core, emit) {
    var api = { all: ALL, w: W, h: H }, look = 0, S0 = null, forN = -1, grid = null, path = [], goal = -1, face = [0, 1];
    var mv = { to: -1, p: 0 };
    function st() { return core.S.dig; }
    function bit(s, i) { return (s.c[Math.floor(i / W)] >> (i % W)) & 1; }
    api.open = function () { return !!core.S.troph.m4 || !!st(); };
    api.dug = function () { var s = st(); return s ? s.n : 0; };
    api.mult = function () { return 1 + G.per * api.dug(); };
    api.left = function () { var s = st(); return s ? Math.min(s.o, ALL) - s.n : 0; };
    // the bone being dug up now: { n, c: which creature, part, got: pieces found, of }
    api.now = function () { var s = st(); if (!s || s.n >= Math.min(s.o, ALL)) return null; return { n: s.n, c: creature(s.n), part: s.n % PARTS, got: count(s.b), of: G.bits }; };
    function count(b) { var k = 0; while (b) { k += b & 1; b >>= 1; } return k; }
    // the patch in work, with the tunnels dug so far; null when there is no bone to dig up
    api.site = function () {
      var s = st(), i; if (!api.now()) return null;
      if (S0 === null || forN !== s.n) { S0 = site(s.n); forN = s.n; grid = S0.t.slice(); for (i = 0; i < W * H; i++) if (bit(s, i)) grid[i] = OPEN; path = []; goal = -1; mv.to = -1; mv.p = 0; }
      return S0;
    };
    api.tile = function (x, y) { api.site(); return grid[y * W + x]; };
    // where the digger is: { x, y, to: the tile it is cutting or driving to, p: how far (0 to 1), face }
    api.digger = function () { var s = st(); return { x: s.x, y: s.y, to: mv.to < 0 ? null : [mv.to % W, Math.floor(mv.to / W)], p: mv.p, face: face, cut: mv.to >= 0 && grid[mv.to] !== OPEN }; };
    // the lamp: 1 far ... 5 beside a piece
    api.lamp = function () {
      var s = st(), best = 99; if (!api.site()) return 0;
      S0.bits.forEach(function (b, k) { if (!(s.b >> k & 1)) best = Math.min(best, Math.hypot(b[0] - s.x, b[1] - s.y)); });
      for (var l = 0; l < G.lamp.length; l++) if (best <= G.lamp[l]) return 5 - l;
      return 1;
    };
    api.found = function (k) { return !!(st().b >> k & 1); };
    function cost(i) { return grid[i] === OPEN ? G.drive : grid[i] === EARTH ? G.earth : grid[i] === STONE ? G.stone : grid[i] === BANG ? G.earth : Infinity; }
    // the quickest way from here to tile `to`, or to the tile nearest it that can be reached
    function way(to) {
      var from = st().y * W + st().x, dist = [], prev = [], done = [], i, best;
      dist[from] = 0;
      for (;;) {
        best = -1; for (i = 0; i < W * H; i++) if (!done[i] && dist[i] !== undefined && (best < 0 || dist[i] < dist[best])) best = i;
        if (best < 0) break; done[best] = true;
        near(best, function (j) { var c = dist[best] + cost(j); if (c < Infinity && (dist[j] === undefined || c < dist[j])) { dist[j] = c; prev[j] = best; } });
      }
      var gx = to % W, gy = Math.floor(to / W), end = from, m = 1e9;
      for (i = 0; i < W * H; i++) if (done[i]) { var d = Math.abs(i % W - gx) + Math.abs(Math.floor(i / W) - gy) + dist[i] * 1e-4; if (d < m) { m = d; end = i; } }
      var out = []; while (end !== from) { out.unshift(end); end = prev[end]; }
      return out;
    }
    // where the player points: the digger goes there. Nothing (null) stops it.
    api.go = function (x, y) {
      if (!api.site()) return;
      if (x == null) { goal = -1; path = []; return; }
      x = Math.max(0, Math.min(W - 1, Math.round(x))); y = Math.max(0, Math.min(H - 1, Math.round(y)));
      if (y * W + x === goal && path.length) return;
      goal = y * W + x; path = way(goal);
    };
    api.going = function () { return path.length > 0 || mv.to >= 0; };
    function clear(i, blast) {
      var s = st(), was = grid[i]; if (was === OPEN) return;
      grid[i] = OPEN; s.c[Math.floor(i / W)] |= 1 << (i % W);
      emit({ k: 'dug', x: i % W, y: Math.floor(i / W), was: was, blast: !!blast });
      if (was !== BANG) return;
      emit({ k: 'bang', x: i % W, y: Math.floor(i / W) });
      var x = i % W, y = Math.floor(i / W);
      for (var a = -1; a <= 1; a++) for (var b = -1; b <= 1; b++) if (x + a >= 0 && x + a < W && y + b > 0 && y + b < H) clear((y + b) * W + x + a, true);
      if (goal >= 0) path = way(goal);
    }
    // dt seconds of driving, while the player is looking at the dig (game.js)
    api.step = function (dt) {
      var s = st(); if (!api.site()) return;
      for (var guard = 0; dt > 0 && guard < 8; guard++) {
        var next = path.length ? path[0] : -1;
        if (mv.to >= 0 && next !== mv.to) {                       // changed its mind: back out of the cut first
          var b = mv.p * G.drive; if (dt < b) { mv.p -= dt / G.drive; return; }
          dt -= b; mv.to = -1; mv.p = 0; continue;
        }
        if (next < 0) return;
        if (mv.to < 0) { mv.to = next; mv.p = 0; face = [next % W - s.x, Math.floor(next / W) - s.y]; }
        var c = cost(mv.to), need = (1 - mv.p) * c;
        if (dt < need) { mv.p += dt / c; return; }
        dt -= need; path.shift(); mv.to = -1; mv.p = 0; s.x = next % W; s.y = Math.floor(next / W); clear(next);
        if (take(s)) return;
      }
    };
    function take(s) {
      for (var k = 0; k < S0.bits.length; k++) if (!(s.b >> k & 1) && S0.bits[k][0] === s.x && S0.bits[k][1] === s.y) {
        s.b |= 1 << k; emit({ k: 'bit', got: count(s.b), of: G.bits, x: s.x, y: s.y });
        if (count(s.b) < G.bits) return false;
        var c = creature(s.n), part = s.n % PARTS;
        s.n++; blank(s); path = []; goal = -1; forN = -1; face = [0, 1];
        emit({ k: 'bone', c: c, part: part, n: s.n, left: api.left(), whole: s.n % PARTS === 0, all: s.n >= ALL });
        return true;
      }
      return false;
    }
    function blank(s) { s.c = []; for (var y = 0; y < H; y++) s.c.push(0); s.b = 0; s.x = G.start % W; s.y = Math.floor(G.start / W); }
    // called with every step of the mine: now and then another bone turns up
    api.tick = function (dt) {
      look -= dt; if (look > 0) return; look = 1;
      if (!api.open()) return;
      var s = st(), now = core.jobs.now(), gap = G.every * 36e5, more;
      if (!s) { s = core.S.dig = { t: now, o: G.first, n: 0 }; blank(s); emit({ k: 'digNew' }); return; }
      more = Math.floor((now - s.t) / gap); if (!(more > 0)) return;
      s.t += more * gap; more = Math.min(more, ALL - s.o); if (more > 0) { s.o += more; emit({ k: 'digMore', n: api.left() }); }
    };
    return api;
  }
  // a saved dig, every field checked; anything that makes no sense reads as not begun
  Dig.clean = function (o) {
    if (!o || typeof o !== 'object' || !whole(o.t, 1e15)) return null;
    var s = { t: whole(o.t, 1e15), o: Math.max(1, whole(o.o, ALL)), n: whole(o.n, ALL), c: [], b: whole(o.b, (1 << G.bits) - 1), x: whole(o.x, W - 1), y: whole(o.y, H - 1) }, t;
    s.o = Math.max(s.o, s.n);
    for (var y = 0; y < H; y++) s.c.push(Array.isArray(o.c) ? whole(o.c[y], (1 << W) - 1) : 0);
    // a digger inside solid rock goes back to the top
    t = s.n < ALL ? site(s.n).t : null; if (t && t[s.y * W + s.x] !== OPEN && !(s.c[s.y] >> s.x & 1)) { s.x = G.start % W; s.y = Math.floor(G.start / W); }
    if (s.b === (1 << G.bits) - 1) s.b = 0;
    return s;
  };
  Dig.site = site; Dig.creature = creature; Dig.OPEN = OPEN; Dig.EARTH = EARTH; Dig.STONE = STONE; Dig.BOULDER = BOULDER; Dig.BANG = BANG;

  if (typeof module !== 'undefined' && module.exports) module.exports = Dig;
  else root.MLDig = Dig;
})(typeof window !== 'undefined' ? window : globalThis);
