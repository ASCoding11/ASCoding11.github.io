/*
 * Idle Woodshop Tycoon's far bank, over the river from the Oak Forest (numbers, seeds and giant trees: data.js D.FAR; how it
 * looks: bank.js). Two things to do with your own hands, there to fill the long way from the Makers' House to the Giant
 * Redwoods. Both stay for good, in every new camp too, and helpers never touch either.
 *
 * GIANT TREES (the pad 'bridge'). Three plots. At an empty one you pick a seed: D.FAR.seeds, from a few minutes to an hour. It
 * grows by itself, time away counts, and a grown tree waits as long as it takes. A dozen swings of your axe, whatever axe that
 * is, bring it down and it pays `sec` seconds of this camp's average sales (core.cashFor). Each seed has its own eight kinds of
 * tree; which one comes up is settled when you plant it: a new kind at its 1st, 3rd, 6th to 8th ... seed (`at`), one you know in between.
 *
 * THE LOG RUN (the pad 'logrun'). Every D.FAR.run.every seconds you can start one: logs come down the river in three lanes and
 * you catch them by standing in their way on the bridge. It pays by how many you caught, and after so many good runs
 * (most of them caught) something new comes down the river too (D.FAR.run.levels). Nothing is lost by missing, leaving or never starting one.
 *
 * Saved as S.far: p the three plots ([seed, kind, seconds to go] or 0), n seeds planted of each sort, seen a bit for every
 * kind felled, cut how many you felled, lv how many good runs, runs how many you finished, w seconds to the next one.
 */
(function (root) {
  'use strict';
  var D = root.HW && root.HW.DATA || (typeof require === 'function' ? require('./data.js') : null);
  var F = D.FAR, R = F.run, KINDS = F.kinds;
  function whole(v, max) { return typeof v === 'number' && isFinite(v) && v > 0 ? Math.min(max, Math.floor(v)) : 0; }

  function River(core) {
    var api = { all: F.seeds.length * KINDS }, sw = 0, hits = [0, 0, 0], run = null;
    function st() { return core.S.far || (core.S.far = River.clean({})); }
    function dist(q) { var P = core.S.p; return Math.hypot(P.x - q[0], P.z - q[1]); }
    api.open = function () { return core.padDone('bridge') && core.areaOpen('forest'); };

    // ---------------------------------------------------------------- giant trees
    // the plots: { k: seed, look: which kind (0 to 23), left: seconds to go, of, hit: how far it is chopped } or null when empty
    api.plot = function (i) {
      var q = st().p[i]; if (!q) return null;
      return { k: q[0], look: q[0] * KINDS + q[1], left: q[2], of: F.seeds[q[0]].min * 60, hit: hits[i] / F.hits };
    };
    api.ripe = function () { var n = 0; if (api.open()) st().p.forEach(function (q) { if (q && !(q[2] > 0)) n++; }); return n; };
    api.empty = function () { var n = 0; if (api.open()) st().p.forEach(function (q) { if (!q) n++; }); return n; };
    // the empty plot you are at, -1 for none
    api.at = function () { if (!api.open()) return -1; for (var i = 0; i < F.plots.length; i++) if (!st().p[i] && dist(F.plots[i]) <= F.near) return i; return -1; };
    api.seen = function (k) { var m = st().seen, n = 0; for (var i = 0; i < api.all; i++) if ((k == null || Math.floor(i / KINDS) === k) && m & (1 << i)) n++; return n; };
    // seeds of this sort until a kind comes up that you have not planted yet (0: all planted)
    api.next = function (k) { var n = st().n[k]; for (var i = 0; i < KINDS; i++) if (F.seeds[k].at[i] > n) return F.seeds[k].at[i] - n; return 0; };
    api.pay = function (k) { return core.cashFor(F.seeds[k].sec); };
    // which of its eight the n-th seed of a sort is (n from 1)
    function lookOf(k, n) { var at = F.seeds[k].at, have = 0; while (have < KINDS && at[have] <= n) have++; return at[have - 1] === n ? have - 1 : (n * 5 + 1) % have; }
    api.plant = function (i, k) {
      var s = st(); if (!api.open() || !(i >= 0 && i < F.plots.length) || s.p[i] || !F.seeds[k]) return false;
      s.n[k]++; hits[i] = 0; s.p[i] = [k, lookOf(k, s.n[k]), F.seeds[k].min * 60];
      core.ev.push({ e: 'seed', i: i, k: k }); return true;
    };
    // the trees stand in your way like any other
    api.solids = function () { return api.open() ? F.plots.filter(function (q, i) { return st().p[i]; }) : []; };
    // the grown tree in reach of your axe, -1 for none
    api.inReach = function () { if (!api.open()) return -1; for (var i = 0; i < F.plots.length; i++) { var q = st().p[i]; if (q && !(q[2] > 0) && dist(F.plots[i]) <= F.r + D.PLAYER.reach) return i; } return -1; };
    api.swing = function () { return Math.min(1, sw / core.swingTime()); };
    // one step of chopping; true while there is a giant tree to chop
    api.chop = function (dt) {
      var i = api.inReach(); if (i < 0) return false;
      if ((sw += dt) < core.swingTime()) return true;
      sw = 0; hits[i]++; core.ev.push({ e: 'ghit', i: i, n: hits[i] });
      if (hits[i] >= F.hits) {
        var s = st(), q = s.p[i], look = q[0] * KINDS + q[1], fresh = !(s.seen & (1 << look)), pay = api.pay(q[0]);
        s.p[i] = 0; hits[i] = 0; s.seen |= 1 << look; s.cut++; core.grant(pay, 'giant');
        core.ev.push({ e: 'giant', i: i, k: q[0], look: look, fresh: fresh, pay: pay, seen: api.seen() });
      }
      return true;
    };

    // ---------------------------------------------------------------- the log run
    api.runs = function () { return api.open() && core.padDone('logrun'); };
    // after lv good runs: which of the levels it is, what comes down the river, and how many good runs until there is something new (0: all seen)
    function stage(lv) { var i = 0; while (i + 1 < R.levels.length && R.levels[i + 1].from <= lv) i++; return i; }
    api.level = function () { return stage(st().lv); };
    api.twist = function (lv) { return R.levels[stage(lv)]; };
    api.toNew = function () { var n = R.levels[api.level() + 1]; return n ? n.from - st().lv : 0; };
    api.wait = function () { return api.runs() ? st().w : 0; };
    api.running = function () { return run; };
    api.canRun = function () { return api.runs() && !run && !(st().w > 0); };
    api.atRun = function () { return api.runs() && !run && dist(R.at) <= F.near; };
    // every thing that comes down in a run of level lv: { t: when, l: lane, k: 'log', 'gold' or 'duck', to: the lane it drifts to }
    function plan(lv, seed) {
      var L = api.twist(lv), s = seed % 233280, list = [], t = 1.2, i = 0, last = 1;
      function r() { s = (s * 9301 + 49297) % 233280; return s / 233280; }
      while (t < R.secs) {
        var l = Math.floor(r() * 3); if (l === last && r() < 0.6) l = (l + 1 + Math.floor(r() * 2)) % 3; last = l;
        var k = L.gold && i % 5 === 3 ? 'gold' : L.duck && i % 4 === 2 ? 'duck' : 'log', it = { t: t, l: l, k: k, to: l };
        if (L.turn && k !== 'duck' && i % 3 === 1) it.to = l === 1 ? (r() < 0.5 ? 0 : 2) : 1;
        list.push(it); if (L.pair && k === 'log' && it.to === l && i % 3 === 2) list.push({ t: t, l: l === 1 ? (r() < 0.5 ? 0 : 2) : 1, k: 'log', to: -1 });
        t += L.gap * (0.85 + r() * 0.3); i++;
      }
      list.forEach(function (q) { if (q.to < 0) q.to = q.l; q.x = R.from; q.st = 0; });
      return list;
    }
    function worth(q) { return q.k === 'gold' ? 3 : q.k === 'duck' ? 0 : 1; }
    api.start = function () {
      var s = st(); if (!api.canRun()) return false;
      var lv = s.lv, list = plan(lv, 37 + s.runs * 101 + lv * 7), of = 0; list.forEach(function (q) { of += worth(q); });
      run = { t: 0, lv: lv, list: list, got: 0, of: of, speed: Math.min(R.top, api.twist(lv).speed + R.more * Math.max(0, lv - R.levels[R.levels.length - 1].from)) };
      core.ev.push({ e: 'run', lv: lv, stage: stage(lv) }); return true;
    };
    function lane(q) { var a = R.lanes[q.l], b = R.lanes[q.to], k = Math.max(0, Math.min(1, (R.x + 7.5 - q.x) / 4.5)); return a + (b - a) * k; }
    function stepRun(dt) {
      var P = core.S.p, left = 0; run.t += dt;
      run.list.forEach(function (q) {
        if (q.st > 1) return; if (q.st === 0) { if (run.t < q.t) { left++; return; } q.st = 1; }
        left++; q.x -= run.speed * dt; q.z = lane(q);
        if (P.z > 12 && P.z < 17.2 && Math.abs(q.x - P.x) < 0.7 && Math.abs(q.z - P.z) < R.reach) {
          q.st = 2; run.got = Math.max(0, run.got + (q.k === 'duck' ? -2 : worth(q))); core.ev.push({ e: 'catch', k: q.k, x: q.x, z: q.z, got: run.got });
        } else if (q.x < R.x - 3) { q.st = 3; if (q.k !== 'duck') core.ev.push({ e: 'miss', x: q.x, z: q.z }); }
      });
      if (left) return;
      var s = st(), share = run.of ? Math.min(1, run.got / run.of) : 0, good = share >= R.good, at = api.level(), pay = core.cashFor(R.sec * share), was = run;
      s.runs++; s.w = R.every; if (good) s.lv++; run = null; if (pay > 0) core.grant(pay, 'run');
      core.ev.push({ e: 'runEnd', got: was.got, of: was.of, pay: pay, lv: was.lv, good: good, fresh: api.level() > at });
    }

    api.step = function (dt) {
      var s = core.S.far; if (!s) return;
      s.p.forEach(function (q) { if (q && q[2] > 0) q[2] = Math.max(0, q[2] - dt); });
      if (s.w > 0) s.w = Math.max(0, s.w - dt);
      if (run) { if (api.runs()) stepRun(dt); else run = null; }
    };
    api.pass = function (secs) { var s = core.S.far; run = null; if (!s) return; s.p.forEach(function (q) { if (q) q[2] = Math.max(0, q[2] - secs); }); s.w = Math.max(0, s.w - secs); };   // time away
    api.halt = function () { run = null; hits = [0, 0, 0]; };   // another save or a new camp
    return api;
  }
  // a saved far bank, every field checked; anything that makes no sense reads as empty
  River.clean = function (o) {
    if (!o || typeof o !== 'object') return null;
    var a = Array.isArray(o.p) ? o.p : [], n = Array.isArray(o.n) ? o.n : [];
    return { p: F.plots.map(function (x, i) { var q = a[i]; return Array.isArray(q) && F.seeds[q[0]] && q[1] >= 0 && q[1] < KINDS ? [whole(q[0], 9), whole(q[1], KINDS - 1), Math.min(F.seeds[q[0]].min * 60, Math.max(0, +q[2] || 0))] : 0; }),
      n: F.seeds.map(function (x, i) { return whole(n[i], 1e9); }), seen: whole(o.seen, Math.pow(2, F.seeds.length * KINDS) - 1), cut: whole(o.cut, 1e9), lv: whole(o.lv, 1e6), runs: whole(o.runs, 1e9), w: Math.min(R.every, Math.max(0, +o.w || 0)) };
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = River;
  else root.HWRiver = River;
})(typeof window !== 'undefined' ? window : globalThis);
