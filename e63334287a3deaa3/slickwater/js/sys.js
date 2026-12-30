/*
 * What every part of the game plugs into (DESIGN.md, "The shared pieces"): the list of systems main.js runs, each part's
 * own corner of the save, the "E" prompts, the marks on the map and the money. Loaded straight after core.js.
 */
(function () {
  'use strict';
  var M = RP.M;

  // ------------------------------------------------------------------ systems
  // RP.sys.add('props', { order, load, init, start, clear, step, frame }); every function is optional.
  //   load()             before the title: a Promise for what must be there (files). What play needs but the title doesn't: RP.sys.soon;
  //                      what can wait longer: RP.sys.later (both below)
  //   init()             once, when everything is loaded and the renderer runs
  //   start(how)         a game begins or goes on: RP.G.player exists. how: 'new' | 'load' | 'retry' | 'mission'
  //   clear()            take away everything you put in for the game that ends
  //   step(dt)           the simulation: exactly 60 times a second of game time, never while paused
  //   frame(dt, sdt, on) once for each picture, after the camera has moved. dt: seconds since the last one; sdt: the same in
  //                      game time (slowed or stopped); on: a game is running (false behind the title)
  // Lower order runs first: 10 city, 20 player and people, 30 vehicles, 40 traffic and crowd, 50 police, 60 fights, 70 rooms and
  // props, 80 missions, 90 screens and sound. A system that throws is reported and skipped, and after 30 times switched off, so
  // one part's mistake never stops the others; tests read RP.sys.errors.
  var L = [], S = RP.sys = { list: L, errors: [] };
  S.add = function (name, o) { o.name = name; if (o.order == null) o.order = 50; o.bad = 0; L.push(o); L.sort(function (a, b) { return a.order - b.order; }); return o; };
  S.get = function (name) { for (var i = 0; i < L.length; i++) if (L[i].name === name) return L[i]; return null; };
  function fail(o, fn, e) {
    var s = o.name + '.' + fn + ': ' + (e && e.stack || e); if (S.errors.length < 60) S.errors.push(s);
    if (o.bad++ < 3) console.error('[' + o.name + '.' + fn + ']', e); if (o.bad === 30) { o.off = true; console.error('[' + o.name + '] switched off'); }
  }
  // (S.cost(): how many milliseconds of script each system takes in a frame, a slow average, and its worst: 'city 0.2/3.1 …')
  S.run = function (fn, a, b, c) {
    for (var i = 0, t0 = performance.now(), t1, t; i < L.length; i++) {
      var o = L[i]; if (!o[fn] || o.off) continue; try { o[fn](a, b, c); } catch (e) { fail(o, fn, e); }
      t1 = performance.now(); t = t1 - t0; t0 = t1; if (fn === 'init') o.initMs = t; if (fn === 'step' || fn === 'frame') o.t = (o.t || 0) + t; if (fn === 'frame') { o.ms = (o.ms || 0) * 0.97 + o.t * 0.03; if (o.t > (o.max || 0)) o.max = o.t; o.t = 0; }
    }
    if (fn === 'frame') { used = 0; room = Math.max(3, Math.min(8, (a || 0) * 180)); }
  };
  // What is built bit by bit as you go (houses, yards, shop windows, walls, street things, people's bodies) takes turns, so that not all of it falls into one picture:
  // S.bit('yards', fn) calls fn, which does a little of yours, unless the others have had their share of this picture already (3 ms at 60 a second, 6 at 30). Nobody waits
  // for more than `most` pictures in a row (5; fewer for what you would miss from afar), and while loading or with everything asked for at once (tests, pictures) nobody waits at all. True when it was called.
  var used = 0, room = 3, waits = {};
  S.bit = function (name, fn, most) {
    var G = RP.G, t; if (used >= room && G.running && !G.loading && !(RP.Landmarks && RP.Landmarks.now) && !(RP.Yards && RP.Yards.fast) && (waits[name] = (waits[name] || 0) + 1) <= (most || 5)) return false;
    waits[name] = 0; t = performance.now(); fn(); used += performance.now() - t; return true;
  };
  S.cost = function (reset) { var s = L.filter(function (o) { return o.ms > 0.02 || o.max > 1; }).map(function (o) { return o.name + ' ' + (o.ms || 0).toFixed(1) + '/' + (o.max || 0).toFixed(1); }).join('  '); if (reset) L.forEach(function (o) { o.max = 0; }); return s; };
  // (S.boot(): what took long before the title: 'city load 900, streets init 120 …', ms)
  S.boot = function () { var l = []; L.forEach(function (o) { if (o.loadMs > 40) l.push([o.loadMs, o.name + ' load']); if (o.initMs > 15) l.push([o.initMs, o.name + ' init']); }); return l.sort(function (a, b) { return b[0] - a[0]; }).map(function (q) { return q[1] + ' ' + Math.round(q[0]); }).join(', '); };
  // (tell(share) as it goes on; wait: false leaves what is for later to S.rest(), which only the game itself does)
  S.load = function (tell, wait) {
    var n = 0, k = 0; return Promise.all(L.filter(function (o) { return o.load; }).map(function (o) { n++; var t = performance.now(); return Promise.resolve().then(function () { return o.load(); }).catch(function (e) { fail(o, 'load', e); o.off = true; }).then(function () { o.loadMs = performance.now() - t; k++; if (tell) tell(k / n); }); })).then(function () { var p = begin(); return wait === false ? null : p.then(S.rest); });
  };
  // whose files are still on their way (tests/play.js says it when the title never comes)
  S.waiting = function () { return L.filter(function (o) { return o.load && o.loadMs == null; }).map(function (o) { return o.name; }).concat(SOON.filter(function (o) { return o.ms == null; }).map(function (o) { return 'soon ' + o.name; })); };
  // What play needs from its first moment and the title doesn't (people, cars: 4 MB, and nobody walks or drives behind the title): S.soon('people', fn) before S.load. It starts
  // when the title's own files are in, all at once, while the streets are laid; Game.go doesn't let anybody into the city before S.all() is through. S.here(): the share that is
  // there, 1 for all. What comes later waits for it, so it doesn't take the line away. What fails is asked for again: twice more, or with `must` (nobody can be put into the city without
  // people) until it is there. S.stuck(): something is being asked for again, and Game.go says so instead of staying dark for good.
  var SOON = [], came = 0, all = null, let_in; all = new Promise(function (ok) { let_in = ok; });
  S.soon = function (name, fn, must) { SOON.push({ name: name, fn: fn, must: must, bad: 0 }); }; S.stuck = function () { return SOON.some(function (o) { return o.out; }); };
  function fetchIt(o) { return Promise.resolve().then(o.fn).then(function () { o.out = false; }, function (e) { console.error('[soon: ' + o.name + ']', e); if (++o.bad > 2 && !o.must) { o.out = false; return; } o.out = true; return new Promise(function (ok) { setTimeout(ok, 3000); }).then(function () { return fetchIt(o); }); }); }
  S.all = function () { return all; }; S.here = function () { return SOON.length ? came / SOON.length : 1; };
  function begin() {
    Promise.all(SOON.map(function (o) { var t = performance.now(); return fetchIt(o).then(function () { o.ms = performance.now() - t; came++; }); })).then(function () { came = SOON.length; let_in(); if (open) next(); });
    return all;
  }

  // What nobody misses in the first minute comes after the title: S.later('buses', fn, rank) in your load(). fn() gives a Promise; they run one after the
  // other, lowest rank first (50), so they never take the line away from the streets. Until yours is through, do with what you have. It gives a Promise that
  // is through when yours is; S.need('buses') moves it to the front (a mission that cannot begin without). Tests and test pages get everything before they start.
  var Q = [], busy = 0, since = 0, again = 0, open = false, idle = [];
  S.later = function (name, fn, rank) { var j = { name: name, fn: fn, rank: rank == null ? 50 : rank }; j.p = new Promise(function (ok) { j.ok = ok; }); Q.push(j); S.late[name] = j; if (open) next(); return j.p; };
  S.late = {};
  S.need = function (name) { var j = S.late[name]; if (!j) return Promise.resolve(); if (!j.done && j.rank !== -1) { j.rank = -1; if (open) next(); } return j.p; };
  S.rest = function () { open = true; return new Promise(function (ok) { idle.push(ok); next(); }); };
  // (one after the other, so nothing stutters; a second one runs beside a job that takes more than a second, and at once whatever somebody needs now)
  function next() {
    if (Q.length && S.here() < 1 && !Q.some(function (j) { return j.rank < 0; })) return;   // (begin() calls again)
    if (!Q.length) { if (!busy) idle.splice(0).forEach(function (f) { f(); }); return; } Q.sort(function (a, b) { return a.rank - b.rank; });
    if (busy > 1) return; if (busy && Q[0].rank >= 0 && performance.now() - since < 1000) { if (!again) again = setTimeout(function () { again = 0; next(); }, 1050); return; }
    var j = Q.shift(), t = since = performance.now(); busy++;
    Promise.resolve().then(j.fn).catch(function (e) { console.error('[later: ' + j.name + ']', e); }).then(function () { j.ms = performance.now() - t; j.done = true; busy--; j.ok(); next(); });
  }

  // ------------------------------------------------------------------ saves
  // RP.part('garage', { owned: [] }): your own corner of the save (RP.save.garage), filled in with what is missing. Write it with
  // RP.writeSave(). Never change the meaning of a field that players may have saved; add a new one.
  RP.part = function (name, defaults) {
    var o = RP.save[name]; if (!o || typeof o !== 'object' || Array.isArray(o)) o = RP.save[name] = {};
    for (var k in defaults) if (o[k] === undefined) o[k] = JSON.parse(JSON.stringify(defaults[k])); return o;
  };

  // ------------------------------------------------------------------ things to do with E (Use)
  // RP.Use.add({ id, at: {x, y, z} or a function giving one, r: how near (1.7 m), label: 'Rob the till', hold: seconds to keep it
  // down (0), when(p): only while true, fn(p): what it does, rank: the higher one wins }). The nearest one you are facing is
  // shown; there is never more than one prompt. RP.Use.del(id). Take yours away in clear().
  var U = RP.Use = { all: {}, best: null, held: 0 }, _f = { x: 0, z: 0 };
  U.add = function (o) { o.r = o.r || 1.7; U.all[o.id] = o; return o; };
  U.del = function (id) { if (U.best && U.best.id === id) { U.best = null; U.held = 0; } delete U.all[id]; };
  U.clear = function () { U.all = {}; U.best = null; U.held = 0; };
  U.pick = function (p) {
    var b = null, bs = -1e9, k, o, a; _f.x = Math.sin(p.yaw); _f.z = Math.cos(p.yaw);
    for (k in U.all) {
      o = U.all[k]; a = typeof o.at === 'function' ? o.at() : o.at; if (!a) continue; var dx = a.x - p.pos.x, dz = a.z - p.pos.z, d2 = dx * dx + dz * dz;
      if (d2 > o.r * o.r || Math.abs((a.y == null ? p.pos.y : a.y) - p.pos.y) > 2 || (o.when && !o.when(p))) continue;
      var d = Math.sqrt(d2), s = (o.rank || 0) * 10 - d + (d > 0.4 ? (dx * _f.x + dz * _f.z) / d * 0.8 : 0.8) + (o === U.best ? 0.25 : 0); if (s > bs) { bs = s; b = o; }
    }
    if (b !== U.best) { U.best = b; U.held = 0; } return b;
  };
  // each step: down = the Use button is held, hit = it went down in this step. True when something was used
  U.step = function (p, dt, down, hit) {
    var o = U.pick(p); if (!o) return false;
    if (!o.hold) { if (!hit) return false; o.fn(p); return true; }
    if (!down) { U.held = 0; U.armed = false; return false; } if (hit) U.armed = true; if (!U.armed) return false;
    U.held = Math.min(1, U.held + dt / o.hold); if (U.held < 1) return true; U.held = 0; U.armed = false; o.fn(p); return true;
  };

  // ------------------------------------------------------------------ marks: what the small map, the big map and the street show
  // RP.Marks.add({ id, x, z, y, icon, name, color, near: only within this many metres, edge: stays on the small map's rim, goal: true:
  // the way there is shown }). at(): for things that move. icon: see js/hud.js. RP.Marks.goal(id or null) picks where the way leads;
  // a mission's own goal comes before the player's own pin ('pin').
  var K = RP.Marks = { all: {}, route: null };
  K.add = function (o) { K.all[o.id] = o; if (o.goal) K.goal(o.id); K.stamp = (K.stamp || 0) + 1; return o; };
  K.del = function (id) { if (K.route === id) K.route = K.all.pin && id !== 'pin' ? 'pin' : null; delete K.all[id]; K.stamp = (K.stamp || 0) + 1; };
  K.goal = function (id) { K.route = id == null ? (K.all.pin ? 'pin' : null) : id; K.stamp = (K.stamp || 0) + 1; };
  K.where = function (o) { return o.at ? o.at() : o; };
  K.clear = function () { for (var k in K.all) if (!K.all[k].keep) delete K.all[k]; K.route = K.all.pin ? 'pin' : null; };

  // ------------------------------------------------------------------ money
  // RP.Cash.n; RP.Cash.add(400, 'job') and RP.Cash.pay(250, 'paint') (false when there is not enough). Both save, and tell the HUD
  var $ = RP.Cash = {
    get n() { return Math.max(0, Math.round(+RP.save.cash || 0)); },
    add: function (n, why) { n = Math.round(n); if (!n) return; RP.save.cash = $.n + n; RP.writeSave(); RP.emit('cash', n, why || ''); },
    pay: function (n, why) { n = Math.round(n); if ($.n < n) { RP.emit('nocash', n); return false; } RP.save.cash = $.n - n; RP.writeSave(); RP.emit('cash', -n, why || ''); return true; }
  };
})();
