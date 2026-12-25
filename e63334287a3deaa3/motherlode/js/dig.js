/*
 * Idle Mine Tycoon's dig: something to do with your own hands under the mine. You drive a little digger through the rock and
 * bring up old bones, one after another, until six creatures stand in the cave (numbers and the list: data.js D.DIG; how it
 * looks and is steered: digview.js).
 *
 * THREE ROUNDS (D.DIG.rounds, round()): once all six stand, the same bones turn up again, of gold, and after those of crystal, and each
 * takes the place of the one before it on the skeleton. Nothing is asked twice the same way: in every round a bone asks for a job it has
 * not asked for yet (dig, then clean, then fit, then dig), in a patch of its own, with the numbers of a creature further down the list
 * (rules()). A bone of the later rounds pays more for good, and money on the spot (sec).
 *
 * THREE JOBS, never the same one twice in a row (the letters `jobs` of each creature in D.DIG.list; job()):
 *   dig    find it: below. The first bone of all.
 *   clean  the bone sits in a block of sand and mud (block). A brush follows the finger, never faster than D.DIG.clean.speed,
 *          and wears down what it passes over; hard lumps want taps (hit), and a glowing one blows everything round it clean.
 *          The block has seven bands; a band nearly clean falls clean, so nobody hunts for the last crumb.
 *   fit    the bone lies in seven pieces, some of them turned (turns): turn them, drag them home (turn, put). Where it broke
 *          is cuts and pieceAt, from the bone's drawing and its number in D.DIG.cuts. No two pieces of a bone look alike, and no
 *          piece looks right in two ways round, so a piece only ever has one place: test.js compares all of them, shape by shape.
 * All three fill the same seven bits of the save. A save with tunnels in it is a bone being dug, whatever the letter says: that is
 * how a bone begun before the other two jobs existed ends the way it began.
 *
 * A BONE TO FIND lies broken in D.DIG.bits pieces somewhere in a patch of rock (site). Nobody shows you where: the lamp on the digger
 * does, from 1 (far from the nearest piece) to 5 (in one of the four squares beside the digger), so you drive, watch the lamp and work it out. Tap a spot, or
 * hold and pull, and the digger goes there, round boulders and the quickest way it knows: earth is quick, stone is slow, open
 * tunnels are fast, and a crackling rock blows a hole when the drill touches it. All the pieces found make the bone whole; it
 * goes on the skeleton and pays its round's `per` on every sale for good, whatever is cashed in.
 *
 * WHEN. It opens with Frostfang Peak, the first time (its trophy says so, and trophies stay). Another bone turns up every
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
  var G = D.DIG, W = G.w, H = G.h, PARTS = G.parts, HERD = G.list.length * PARTS, ALL = HERD * G.rounds.length;
  var OPEN = 0, EARTH = 1, STONE = 2, BOULDER = 3, BANG = 4;

  function whole(v, max) { return typeof v === 'number' && isFinite(v) && v > 0 ? Math.min(max, Math.floor(v)) : 0; }
  function rnd(seed) { seed = seed * 48271 % 2147483647 || 1; return function () { seed = seed * 16807 % 2147483647; return seed / 2147483647; }; }
  function round(n) { return Math.min(G.rounds.length - 1, Math.floor(n / HERD)); }
  function creature(n) { return Math.min(G.list.length - 1, Math.floor((n - round(n) * HERD) / PARTS)); }
  // whose numbers bone n goes by: its own creature's the first time, then one three further on, then the last one's
  function rules(n) { return G.list[Math.min(G.list.length - 1, creature(n) + 3 * round(n))]; }

  // The patch bone n lies in: { t: what each tile is, bits: [[x, y] of each piece] }. The top row is open: the digger starts there.
  function site(n) {
    var C = rules(n), r = rnd(n * 7919 + 101), t = [], i, x, y, k;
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
  // The job of bone n: 'dig', 'clean' or 'fit'
  function job(n) { return ['dig', 'clean', 'fit'][('dcf'.indexOf(G.list[creature(n)].jobs[n % PARTS]) + round(n)) % 3]; }
  // The block bone n sits in: what each of its cells is (SAND, MUD, LUMP, BLAST), C.w wide and two rows to a band
  var K = G.clean, KW = K.w, KH = K.h, BAND = KH / G.bits, SAND = 1, MUD = 2, LUMP = 3, BLAST = 4;
  function block(n) {
    var C = rules(n), r = rnd(n * 6151 + 77), t = [], i, k, x, y;
    for (i = 0; i < KW * KH; i++) t.push(SAND);
    for (k = 0; k < C.mud; k++) { x = Math.floor(r() * KW); y = Math.floor(r() * KH); for (i = 0; i < 8; i++) { if (x >= 0 && x < KW && y >= 0 && y < KH) t[y * KW + x] = MUD; if (r() < 0.5) x += r() < 0.5 ? -1 : 1; else y += r() < 0.5 ? -1 : 1; } }
    function put(kind, many) { for (k = 0; k < many;) { x = Math.floor(r() * KW); y = Math.floor(r() * KH); if (t[y * KW + x] >= LUMP) continue; t[y * KW + x] = kind; k++; } }
    put(LUMP, C.lump); put(BLAST, C.blast); return t;
  }
  // The pieces of bone n as they lie there: how many quarter turns each one still needs
  function turns(n) {
    var C = rules(n), r = rnd(n * 4409 + 31), t = [], i, j, x;
    for (i = 0; i < G.bits; i++) t.push(i < C.turned ? 1 + Math.floor(r() * 3) : 0);
    for (i = G.bits - 1; i > 0; i--) { j = Math.floor(r() * (i + 1)); x = t[i]; t[i] = t[j]; t[j] = x; }
    return t;
  }
  // Where bone n broke, on its picture of D.DIG.sheet (w x h; solid(i): is there bone at pixel i): six cuts, one after another. Each is
  // a zigzag, a little askew, across the way piece k runs; what lies beyond it is piece 1, 2, ... 6. How far askew, how wide the
  // zigzag and how much it cuts off comes from the bone's number in D.DIG.cuts. Measured from the middle of the picture.
  function cuts(n, solid) {
    var w = G.sheet.w, h = G.sheet.h, r = rnd(n * 1000 + G.cuts[n]), own = [[]], units = [G.bits], out = [], i, k;
    for (i = 0; i < w * h; i++) if (solid(i)) own[0].push([i % w + 0.5 - w / 2, Math.floor(i / w) + 0.5 - h / 2]);
    while (own.length < G.bits) {
      for (k = 0, i = 1; i < units.length; i++) if (units[i] > units[k]) k = i;
      var P = own[k], len = P.length, a = units[k] >> 1, mx = 0, my = 0, xx = 0, xy = 0, yy = 0;
      P.forEach(function (p) { mx += p[0] / len; my += p[1] / len; }); P.forEach(function (p) { var x = p[0] - mx, y = p[1] - my; xx += x * x; xy += x * y; yy += y * y; });
      var t = Math.atan2(2 * xy, xx - yy) / 2 + (r() - 0.5) * 0.9, c = { k: k, x: mx, y: my, u: Math.cos(t), v: Math.sin(t), tooth: 4 + r() * 5, phase: r() * 4, at: 0 };
      c.at = P.map(function (p) { return side(c, p[0], p[1]); }).sort(function (u, v) { return u - v; })[Math.floor(len * (a / units[k] + (r() - 0.5) * 0.3))];
      out.push(c); own.push(P.filter(function (p) { return side(c, p[0], p[1]) > 0; })); own[k] = P.filter(function (p) { return side(c, p[0], p[1]) <= 0; });
      units.push(units[k] - a); units[k] = a;
    }
    return out;
  }
  function side(c, x, y) { var a = (x - c.x) * c.u + (y - c.y) * c.v, b = (y - c.y) * c.u - (x - c.x) * c.v; return a + Math.abs(((b / c.tooth + c.phase) % 4 + 4) % 4 - 2) * c.tooth * 0.6 - c.at; }
  // which piece the point (x, y) of that picture belongs to
  function pieceAt(list, x, y) { for (var i = 0, k = 0; i < list.length; i++) if (list[i].k === k && side(list[i], x, y) > 0) k = i + 1; return k; }
  function reach(t) {
    var seen = [], q = [G.start]; seen[G.start] = true;
    while (q.length) near(q.pop(), function (j) { if (!seen[j] && t[j] !== BOULDER) { seen[j] = true; q.push(j); } });
    return seen;
  }
  function near(i, fn) { var x = i % W; if (x > 0) fn(i - 1); if (x < W - 1) fn(i + 1); if (i >= W) fn(i - W); if (i < W * (H - 1)) fn(i + W); }

  function Dig(core, emit) {
    var api = { all: ALL, herd: HERD, w: W, h: H }, look = 0, S0 = null, forN = -1, grid = null, path = [], goal = -1, face = [0, 1];
    var mv = { to: -1, p: 0 }, B0 = null, F0 = null;   // B0: the block being cleaned, F0: the pieces being fitted
    function st() { return core.S.dig; }
    function bit(s, i) { return (s.c[Math.floor(i / W)] >> (i % W)) & 1; }
    api.open = function () { return !!core.S.troph.m3 || !!st(); };
    api.dug = function () { var s = st(); return s ? s.n : 0; };
    api.mult = function () { return 1 + G.rounds.reduce(function (sum, r, k) { return sum + r.per * Math.max(0, Math.min(HERD, api.dug() - k * HERD)); }, 0); };
    // the round being dug: { k: which, n: bones of it up, of }. A herd just finished stays the one spoken of until a bone of the next is there
    api.round = function () { var n = api.dug(), k = round(n); if (k && n === k * HERD && !api.left()) k--; return { k: k, n: n - k * HERD, of: HERD }; };
    api.left = function () { var s = st(); return s ? Math.min(s.o, ALL) - s.n : 0; };
    // the bone in work now: { n, c: which creature, part, got: pieces done, of, job: 'dig', 'clean' or 'fit' }
    api.now = function () { var s = st(); if (!s || s.n >= Math.min(s.o, ALL)) return null; return { n: s.n, round: round(s.n), c: creature(s.n), part: s.n % PARTS, got: count(s.b), of: G.bits, job: s.c.some(Boolean) ? 'dig' : job(s.n) }; };
    function is(j) { var b = api.now(); return !!b && b.job === j; }
    function count(b) { var k = 0; while (b) { k += b & 1; b >>= 1; } return k; }
    // the patch in work, with the tunnels dug so far; null when there is no bone to find
    api.site = function () {
      var s = st(), i; if (!is('dig')) return null;
      if (S0 === null || forN !== s.n) { S0 = site(s.n); forN = s.n; grid = S0.t.slice(); for (i = 0; i < W * H; i++) if (bit(s, i)) grid[i] = OPEN; path = []; goal = -1; mv.to = -1; mv.p = 0; }
      return S0;
    };
    api.tile = function (x, y) { api.site(); return grid[y * W + x]; };
    // the squares beside the digger that can hide a piece: the ones "Right beside it!" is about
    api.beside = function () { var s = st(), out = []; if (api.site()) near(s.y * W + s.x, function (i) { if (grid[i] !== OPEN && grid[i] !== BOULDER) out.push([i % W, Math.floor(i / W)]); }); return out; };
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
    // ---- the block: { t: what each cell is, hp: what is left of it, x, y: the brush, to: where the finger is or null }
    api.block = function () {
      var s = st(); if (!is('clean')) return null;
      if (!B0 || B0.n !== s.n) {
        B0 = { n: s.n, t: block(s.n), hp: [], x: KW / 2, y: KH / 2, to: null };
        for (var i = 0; i < KW * KH; i++) { if (s.b >> band(i) & 1) B0.t[i] = 0; B0.hp.push(K.hp[B0.t[i]]); }
      }
      return B0;
    };
    function band(i) { return Math.floor(i / KW / BAND); }
    // the finger is on cell (x, y), as numbers with a fraction; nothing (null) lifts it. fresh: it has just come down there
    api.brush = function (x, y, fresh) {
      var b = api.block(); if (!b) return; if (x == null) { b.to = null; return; }
      b.to = [Math.max(0, Math.min(KW, x)), Math.max(0, Math.min(KH, y))]; if (fresh) { b.x = b.to[0]; b.y = b.to[1]; }
    };
    // a tap: the lump under it, or the nearest within a cell, takes a knock. True when there was one
    api.hit = function (x, y) {
      var b = api.block(), best = -1, m = 1.3, i, d; if (!b) return false;
      for (i = 0; i < KW * KH; i++) if (b.t[i] >= LUMP) { d = Math.hypot(i % KW + 0.5 - x, Math.floor(i / KW) + 0.5 - y); if (d < m) { m = d; best = i; } }
      if (best < 0) return false;
      b.hp[best]--; emit({ k: 'knock', x: best % KW, y: Math.floor(best / KW), left: b.hp[best] }); if (b.hp[best] <= 0) wear(b, best); bands(b); return true;
    };
    function wear(b, i) {   // cell i comes clean
      var was = b.t[i], x = i % KW, y = Math.floor(i / KW); if (!was) return; b.t[i] = 0; b.hp[i] = 0; emit({ k: 'clean', x: x, y: y, was: was });
      if (was !== BLAST) return; emit({ k: 'bang', x: x, y: y });
      for (var j = 0; j < KW * KH; j++) if (b.t[j] && Math.hypot(j % KW - x, Math.floor(j / KW) - y) < 2.3) wear(b, j);
    }
    // a band with no lump and hardly any dirt left falls clean, and that is one piece of the bone
    function bands(b) {
      var s = st(), n = s.n, k, i, left, lump;
      for (k = 0; k < G.bits; k++) { if (s.b >> k & 1) continue; left = 0; lump = false; for (i = k * BAND * KW; i < (k + 1) * BAND * KW; i++) { if (b.t[i] >= LUMP) lump = true; else if (b.t[i]) left++; }
        if (lump || left > K.last) continue; for (i = k * BAND * KW; i < (k + 1) * BAND * KW; i++) wear(b, i); if (gain(s, k, KW / 2 - 0.5, (k + 0.5) * BAND - 0.5) || s.n !== n) return; }
    }
    function brushing(b, dt) {
      if (!b.to) return; var dx = b.to[0] - b.x, dy = b.to[1] - b.y, far = Math.hypot(dx, dy), go = Math.min(far, K.speed * dt), steps = Math.ceil(go / 0.25), hit = false; if (go < 1e-6) return;
      for (var a = 0; a < steps; a++) {
        b.x += dx / far * go / steps; b.y += dy / far * go / steps;
        for (var i = 0; i < KW * KH; i++) if (b.t[i] && b.t[i] < LUMP && Math.hypot(i % KW + 0.5 - b.x, Math.floor(i / KW) + 0.5 - b.y) < K.reach) { b.hp[i] -= go / steps; if (b.hp[i] <= 0) { wear(b, i); hit = true; } }
      }
      if (hit) bands(b);
    }
    // ---- the pieces: how many quarter turns each still needs
    api.pieces = function () { var s = st(); if (!is('fit')) return null; if (!F0 || F0.n !== s.n) F0 = { n: s.n, t: turns(s.n).map(function (v, k) { return api.found(k) ? 0 : v; }) }; return F0.t; };
    api.turn = function (k) { var t = api.pieces(); if (!t || api.found(k)) return false; t[k] = (t[k] + 3) % 4; emit({ k: 'turn', i: k, left: t[k] }); return true; };
    // piece k is held over its own place: it goes in, if it is the right way round
    api.put = function (k) { var t = api.pieces(); if (!t || api.found(k) || t[k]) return false; gain(st(), k, -1, -1); return true; };
    // where the player points: the digger goes there. Nothing (null) stops it.
    api.go = function (x, y) {
      if (x == null) api.brush(null);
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
      var s = st(); if (is('clean')) { brushing(api.block(), dt); return; } if (!api.site()) return;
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
      for (var k = 0; k < S0.bits.length; k++) if (!(s.b >> k & 1) && S0.bits[k][0] === s.x && S0.bits[k][1] === s.y) return gain(s, k, s.x, s.y);
      return false;
    }
    // piece k of the bone is done, at (x, y) of its picture; true when that was the last one
    function gain(s, k, x, y) {
      s.b |= 1 << k; emit({ k: 'bit', i: k, got: count(s.b), of: G.bits, x: x, y: y });
      if (count(s.b) < G.bits) return false;
      var c = creature(s.n), part = s.n % PARTS, k = round(s.n), cash = G.rounds[k].sec ? core.earnBone(G.rounds[k].sec) : 0;
      s.n++; blank(s); path = []; goal = -1; forN = -1; B0 = F0 = null; face = [0, 1];
      emit({ k: 'bone', c: c, part: part, round: k, cash: cash, n: s.n, left: api.left(), whole: s.n % PARTS === 0, herd: s.n % HERD === 0, all: s.n >= ALL });
      return true;
    }
    function blank(s) { s.c = []; for (var y = 0; y < H; y++) s.c.push(0); s.b = 0; s.x = G.start % W; s.y = Math.floor(G.start / W); }
    // called with every step of the mine: now and then another bone turns up
    api.tick = function (dt) {
      look -= dt; if (look > 0) return; look = 1;
      if (!api.open()) return;
      var s = st(), now = core.jobs.now(), gap = G.every * 36e5, more, none;
      if (!s) { s = core.S.dig = { t: now, o: G.first, n: 0 }; blank(s); emit({ k: 'digNew' }); return; }
      more = Math.floor((now - s.t) / gap); if (!(more > 0)) return;
      s.t += more * gap; more = Math.min(more, ALL - s.o); none = !api.left(); if (more > 0) { s.o += more; emit({ k: 'digMore', n: api.left(), first: none && s.n > 0 && s.n % HERD === 0 ? round(s.n) : 0 }); }   // first: the round that begins with it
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
  Dig.site = site; Dig.job = job; Dig.block = block; Dig.turns = turns; Dig.cuts = cuts; Dig.pieceAt = pieceAt; Dig.SAND = SAND; Dig.MUD = MUD; Dig.LUMP = LUMP; Dig.BLAST = BLAST; Dig.creature = creature; Dig.round = round; Dig.rules = rules; Dig.OPEN = OPEN; Dig.EARTH = EARTH; Dig.STONE = STONE; Dig.BOULDER = BOULDER; Dig.BANG = BANG;

  if (typeof module !== 'undefined' && module.exports) module.exports = Dig;
  else root.MLDig = Dig;
})(typeof window !== 'undefined' ? window : globalThis);
