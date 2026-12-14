/*
 * Motherlode economy (MLCore): the whole game state and its rules, with no DOM, so node can test it (test.js).
 *
 *   var core = MLCore.create(savedObjectOrNull)      a fresh game, or a save (cleaned by MLCore.sanitize first)
 *   core.tick(realSeconds)                            runs whole 0.05 s steps (Tycoon.stepper), so any frame rate plays the same
 *   core.on(fn)                                       fn(event) for the screen's juice: {k:'dump'|'load'|'unload'|'sale'|...}
 *
 * THE CHAIN (per mine; every open mine runs at once and shares one cash pile). Amounts are dollars of ore.
 *   Shaft i: miners walk to the rock, dig, walk back and drop rate*2 s of ore in the crate (a 2 s trip at normal speed).
 *            Without a manager (or the Auto-Run pass) a trip only starts when the shaft is tapped (one more can be queued).
 *            Every tap also chips a nugget (D.SHAFT.nugget seconds of output, at least $1) that is sold on the spot.
 *   Lift:    always running (the starting crew): goes down stopping at each crate with ore until the cage is full, comes
 *            up and tips the load on the pile; waits at the top while the pile is full.
 *   Yard:    1-6 workers take loads from the pile to the market truck and sell them there: cash += load * saleMult().
 *   Ore is conserved: every dollar mined is in a crate, the cage, the pile, a worker's arms or sold (test.js checks it).
 *   A lift or warehouse boss adds +50% load; any manager has a power (double speed 30 s, rest 3 min).
 *
 * MONEY. saleMult = (1 + 0.1 * stars) * (1 + 0.02 * trophies) * (2 with 2x Profits) * boosts. Stars come from cashing
 * in (prestige: Tycoon.prestige(run earnings)), which resets the mines and keeps stars, trophies, goals and boosts.
 *
 * HOOKS for the shop (tycoon-shop.js): setPerks({x2, auto, speed, storage, offline, lift}) (not saved),
 * addBoost(id, mult, seconds) (saved; the same id adds time), cashFor(seconds) (what the whole chain would sell in that
 * time with every shaft running), grant(cash, why) (not counted toward stars), skipTime(seconds) (pays what the
 * managed chain makes in that time), redeem(id, fn) / redeemed (each id applied once; the last 200 kept in the save).
 *
 * OFFLINE: offline(now) pays the managed chain's steady rate for the time away (Tycoon.away, 24 h cap, 48 h with Idle
 * Pro) at 50% (100% with Idle Pro), once: it moves lastSeen to now.
 */
(function (root) {
  'use strict';
  var T = root.Tycoon || (typeof require === 'function' ? require('../../tycoon.js') : null);
  var D = root.MLData || (typeof require === 'function' ? require('./data.js') : null);
  var PERKS = ['x2', 'auto', 'speed', 'storage', 'offline', 'lift'];
  var TRIP = 2 * D.SHAFT.walk + D.SHAFT.dig;
  var NW = D.YARD.workers.length;

  function num(v, d) { return (typeof v === 'number' && isFinite(v)) ? v : (d || 0); }
  function pos(v) { v = num(v); return v > 0 ? v : 0; }
  function int(v, lo, hi, d) { v = Math.floor(num(v, d)); return Math.max(lo, Math.min(hi, v)); }

  function newShaft() { return { L: 1, bin: 0, ph: 'idle', t: 0, load: 0, q: 0, mgr: false, ab: 0, cd: 0, burst: 0, tok: D.SHAFT.nuggetPerSec }; }
  function newLift() { return { L: 1, y: 0, ph: 'idle', t: 0, cargo: 0, stop: 0, tgt: 0, boss: false, ab: 0, cd: 0, burst: 0 }; }
  function newWorker() { return { ph: 'idle', t: 0, carry: 0 }; }
  function newYard() { var w = []; for (var i = 0; i < NW; i++) w.push(newWorker()); return { L: 1, pile: 0, w: w, gap: 0, boss: false, ab: 0, cd: 0, burst: 0 }; }
  function newMine(open) { return { open: !!open, shafts: open ? [newShaft()] : [], lift: newLift(), yard: newYard() }; }
  function fresh() {
    return {
      v: 1, cash: 0, stars: 0, runEarn: 0, totalEarn: 0, cur: 0,
      mines: D.MINES.map(function (_, m) { return newMine(m === 0); }),
      goal: 0, troph: {}, stats: { taps: 0, sold: 0, abil: 0, prest: 0, hired: 0, mined: 0, nug: 0 },
      boosts: [], redeemed: [], lastSeen: 0, set: {}
    };
  }

  // A saved object from anywhere (localStorage, an import code) made safe: wrong types become defaults, numbers are
  // finite and in range, arrays are the right length. Unknown keys are dropped.
  function sanitize(o) {
    var S = fresh();
    if (!o || typeof o !== 'object') return S;
    S.cash = pos(o.cash); S.stars = int(o.stars, 0, 1e9, 0); S.runEarn = pos(o.runEarn); S.totalEarn = Math.max(pos(o.totalEarn), S.runEarn);
    S.cur = int(o.cur, 0, D.MINES.length - 1, 0);
    S.goal = int(o.goal, 0, 1e6, 0);
    S.lastSeen = pos(o.lastSeen);
    if (o.troph && typeof o.troph === 'object') D.TROPHIES.forEach(function (t) { if (o.troph[t.id]) S.troph[t.id] = 1; });
    if (o.stats && typeof o.stats === 'object') for (var k in S.stats) S.stats[k] = pos(o.stats[k]);
    if (Array.isArray(o.boosts)) S.boosts = o.boosts.filter(function (b) { return b && typeof b.id === 'string' && pos(b.t) > 0 && pos(b.m) > 0; })
      .slice(0, 8).map(function (b) { return { id: b.id.slice(0, 24), m: Math.min(10, pos(b.m)), t: Math.min(7 * 86400, pos(b.t)) }; });
    if (Array.isArray(o.redeemed)) S.redeemed = o.redeemed.filter(function (x) { return typeof x === 'string'; }).slice(-200);
    if (o.set && typeof o.set === 'object') S.set = JSON.parse(JSON.stringify(o.set));
    if (Array.isArray(o.mines)) D.MINES.forEach(function (MD, m) {
      var a = o.mines[m]; if (!a || typeof a !== 'object') return;
      var M = S.mines[m];
      M.open = m === 0 || !!a.open;
      if (!M.open) return;
      M.shafts = (Array.isArray(a.shafts) ? a.shafts : []).slice(0, MD.shafts).map(function (b) {
        var s = newShaft(); if (!b || typeof b !== 'object') return s;
        s.L = int(b.L, 1, D.MAXL, 1); s.bin = pos(b.bin); s.mgr = !!b.mgr; s.ab = Math.min(D.ABILITY.sec, pos(b.ab)); s.cd = Math.min(D.ABILITY.cd + D.ABILITY.sec, pos(b.cd));
        return s;                                 // a trip in progress is dropped (it had not dug anything yet)
      });
      if (!M.shafts.length) M.shafts.push(newShaft());
      var l = a.lift || {}; M.lift.L = int(l.L, 1, D.MAXL, 1); M.lift.boss = !!l.boss; M.lift.ab = Math.min(D.ABILITY.sec, pos(l.ab)); M.lift.cd = Math.min(D.ABILITY.cd + D.ABILITY.sec, pos(l.cd));
      M.lift.cargo = pos(l.cargo);                // the cage comes back to the top with what it held
      var y = a.yard || {}; M.yard.L = int(y.L, 1, D.MAXL, 1); M.yard.boss = !!y.boss; M.yard.ab = Math.min(D.ABILITY.sec, pos(y.ab)); M.yard.cd = Math.min(D.ABILITY.cd + D.ABILITY.sec, pos(y.cd));
      var carried = 0; if (Array.isArray(y.w)) y.w.forEach(function (w) { if (w && typeof w === 'object') carried += pos(w.carry); });
      M.yard.pile = pos(y.pile) + carried;        // workers' loads go back on the pile
    });
    return S;
  }

  function create(saved) {
    var S = sanitize(saved);
    var perks = {}; PERKS.forEach(function (k) { perks[k] = false; });
    var subs = [];
    var ring = [], ringT = 0, ringAcc = 0;        // income in the last 10 seconds, for the "$/s" on the counter
    var checkT = 0;
    var core = { D: D, STEP: D.STEP, perks: perks };
    Object.defineProperty(core, 'S', { get: function () { return S; } });
    function emit(e) { for (var i = 0; i < subs.length; i++) try { subs[i](e); } catch (x) {} }
    core.on = function (fn) { subs.push(fn); return function () { subs = subs.filter(function (f) { return f !== fn; }); }; };

    // ---------------------------------------------------------------- numbers
    function MD(m) { return D.MINES[m]; }
    function passed(L) { return T.passed(L, D.MS); }
    function rate(m, i, L) { return MD(m).mult * D.SHAFT.P0 * Math.pow(D.SHAFT.PG, i) * L * Math.pow(2, passed(L)); }
    function miners(L) { return T.passed(L, D.SHAFT.miners); }
    function workers(L) { return T.passed(L, D.YARD.workers); }
    function shaftSpd(s) { return (perks.speed ? 1.5 : 1) * (s.ab > 0 ? D.ABILITY.mult : 1) * (s.burst > 0 ? D.TAPBURST.mult : 1); }
    function crateCap(m, i) { var s = S.mines[m].shafts[i]; return rate(m, i, s.L) * D.SHAFT.crateSec * (perks.storage ? 2 : 1); }
    function liftCap(m) { var l = S.mines[m].lift; return MD(m).mult * D.LIFT.cap0 * Math.pow(D.LIFT.capG, l.L - 1) * Math.pow(D.LIFT.msMult, passed(l.L)) * (l.boss ? D.BOSS.mult : 1) * (perks.lift ? 2 : 1); }
    function liftBaseSpd(L) { return Math.min(D.LIFT.spdMax, 1 + D.LIFT.spdPerL * (L - 1)); }
    function liftSpd(m) { var l = S.mines[m].lift; return liftBaseSpd(l.L) * (perks.speed ? 1.5 : 1) * (l.ab > 0 ? D.ABILITY.mult : 1) * (l.burst > 0 ? D.TAPBURST.mult : 1); }
    function wCap(m) { var y = S.mines[m].yard; return MD(m).mult * D.YARD.cap0 * Math.pow(D.YARD.capG, y.L - 1) * Math.pow(D.YARD.msMult, passed(y.L)) * (y.boss ? D.BOSS.mult : 1); }
    function yardSpd(m) { var y = S.mines[m].yard; return (perks.speed ? 1.5 : 1) * (y.ab > 0 ? D.ABILITY.mult : 1) * (y.burst > 0 ? D.TAPBURST.mult : 1); }
    function yardRate(m, spd) { var y = S.mines[m].yard; return workers(y.L) * wCap(m) * spd / (2 * D.YARD.walk + 2 * D.YARD.load); }
    function pileCap(m) { return Math.max(D.YARD.pileMin * MD(m).mult, yardRate(m, 1) * D.YARD.pileSec) * (perks.storage ? 2 : 1); }
    function isAuto(s) { return perks.auto || s.mgr; }
    function trophies() { var n = 0; for (var k in S.troph) if (S.troph[k]) n++; return n; }
    function boostMult() { var x = 1; S.boosts.forEach(function (b) { if (b.t > 0) x *= b.m; }); return x; }
    function saleMult() { return (1 + D.STAR.bonus * S.stars) * (1 + D.TROPHY * trophies()) * (perks.x2 ? 2 : 1) * boostMult(); }

    // Steady rate of one mine's chain, $ of ore a second before saleMult. all: count every shaft as running.
    function flowOf(m, all) {
      var M = S.mines[m]; if (!M.open) return { shafts: 0, lift: 0, yard: 0, rate: 0, neck: '' };
      var sh = 0, deep = 0, stops = 0, sp = perks.speed ? 1.5 : 1;
      M.shafts.forEach(function (s, i) { if (all || isAuto(s)) { sh += rate(m, i, s.L) * sp; deep = i + 1; stops++; } });
      var lift = 0;
      if (stops) { var trip = (2 * deep * D.LIFT.row + (stops + 1) * D.LIFT.load) / (liftBaseSpd(M.lift.L) * sp); lift = liftCap(m) / trip; }
      var yard = yardRate(m, sp);
      var r = Math.min(sh, lift || Infinity, yard);
      if (!stops) r = 0;
      var neck = !stops ? '' : r === sh ? 'shafts' : r === lift ? 'lift' : 'yard';
      return { shafts: sh, lift: lift, yard: yard, rate: r, neck: neck };
    }
    function rateAll(all) { var r = 0; S.mines.forEach(function (M, m) { r += flowOf(m, all).rate; }); return r; }

    // ---------------------------------------------------------------- earning
    function earn(cash, m, why) {
      cash = pos(cash); if (!cash) return 0;
      S.cash += cash; S.runEarn += cash; S.totalEarn += cash; ringAcc += cash;
      return cash;
    }

    // ---------------------------------------------------------------- the step
    function stepShaft(m, i, dt) {
      var s = S.mines[m].shafts[i];
      if (s.tok < D.SHAFT.nuggetPerSec) s.tok = Math.min(D.SHAFT.nuggetPerSec, s.tok + D.SHAFT.nuggetPerSec * dt);
      if (s.ab > 0) s.ab = Math.max(0, s.ab - dt);
      if (s.cd > 0) s.cd = Math.max(0, s.cd - dt);
      if (s.burst > 0) s.burst = Math.max(0, s.burst - dt);
      var sp = shaftSpd(s);
      if (s.ph === 'idle') {
        if (s.bin < crateCap(m, i) && (isAuto(s) || s.q > 0)) { if (!isAuto(s)) s.q--; s.ph = 'go'; s.t = D.SHAFT.walk; }
        return;
      }
      s.t -= dt * sp;
      if (s.t > 0) return;
      if (s.ph === 'go') { s.ph = 'dig'; s.t += D.SHAFT.dig; }
      else if (s.ph === 'dig') { s.ph = 'back'; s.t += D.SHAFT.walk; s.load = rate(m, i, s.L) * TRIP; }
      else if (s.ph === 'back') {
        var put = Math.min(s.load, Math.max(0, crateCap(m, i) - s.bin));
        s.bin += put; S.stats.mined += put; s.load = 0; s.ph = 'idle'; s.t = 0;
        emit({ k: 'dump', m: m, i: i, amt: put });
      }
    }
    function nextStop(M, from) { for (var j = from; j < M.shafts.length; j++) if (M.shafts[j].bin > 0) return j + 1; return 0; }
    function stepLift(m, dt) {
      var M = S.mines[m], l = M.lift;
      if (l.ab > 0) l.ab = Math.max(0, l.ab - dt);
      if (l.cd > 0) l.cd = Math.max(0, l.cd - dt);
      if (l.burst > 0) l.burst = Math.max(0, l.burst - dt);
      var sp = liftSpd(m), v = sp / D.LIFT.row;
      if (l.ph === 'idle') {
        if (l.cargo > 0) { l.ph = 'unload'; l.t = D.LIFT.load; return; }
        var st = nextStop(M, 0);
        if (st && M.yard.pile < pileCap(m)) { l.ph = 'down'; l.tgt = st; }
        return;
      }
      if (l.ph === 'down') { l.y = Math.min(l.tgt, l.y + v * dt); if (l.y >= l.tgt) { l.ph = 'load'; l.t = D.LIFT.load; l.stop = l.tgt; } return; }
      if (l.ph === 'up') { l.y = Math.max(0, l.y - v * dt); if (l.y <= 0) { l.ph = 'unload'; l.t = D.LIFT.load; } return; }
      l.t -= dt * sp;
      if (l.t > 0) return;
      if (l.ph === 'load') {
        var s = M.shafts[l.stop - 1], cap = liftCap(m);
        var take = s ? Math.min(s.bin, Math.max(0, cap - l.cargo)) : 0;
        if (s) { s.bin -= take; if (s.bin < 1e-9 * cap) { l.cargo += s.bin; s.bin = 0; } }
        l.cargo += take;
        if (take > 0) emit({ k: 'load', m: m, i: l.stop - 1, amt: take });
        var nx = nextStop(M, l.stop);
        if (nx && l.cargo < cap * 0.999) { l.ph = 'down'; l.tgt = nx; }
        else { l.ph = 'up'; l.tgt = 0; }
      } else if (l.ph === 'unload') {
        var room = Math.max(0, pileCap(m) - M.yard.pile), put = Math.min(l.cargo, room);
        M.yard.pile += put; l.cargo -= put;
        if (put > 0) emit({ k: 'unload', m: m, amt: put });
        if (l.cargo > 1e-12) { l.t = 0.1; }      // the pile is full: wait at the top
        else { l.cargo = 0; l.ph = 'idle'; l.stop = 0; }
      }
    }
    function stepYard(m, dt) {
      var y = S.mines[m].yard;
      if (y.ab > 0) y.ab = Math.max(0, y.ab - dt);
      if (y.cd > 0) y.cd = Math.max(0, y.cd - dt);
      if (y.burst > 0) y.burst = Math.max(0, y.burst - dt);
      if (y.gap > 0) y.gap -= dt;
      var sp = yardSpd(m), n = workers(y.L), cap = wCap(m);
      for (var k = 0; k < NW; k++) {
        var w = y.w[k];
        if (w.ph === 'idle') {
          if (k < n && y.pile > 0 && y.gap <= 0) { w.ph = 'pick'; w.t = D.YARD.load; y.gap = 0.3 / sp; }
          continue;
        }
        w.t -= dt * sp;
        if (w.t > 0) continue;
        if (w.ph === 'pick') {
          var take = Math.min(y.pile, cap); y.pile -= take; if (y.pile < 1e-9 * cap) { take += y.pile; y.pile = 0; }
          w.carry = take;
          if (take > 0) { w.ph = 'go'; w.t += D.YARD.walk; } else { w.ph = 'idle'; w.t = 0; }
        } else if (w.ph === 'go') { w.ph = 'sell'; w.t += D.YARD.load; }
        else if (w.ph === 'sell') {
          var amt = w.carry; w.carry = 0; S.stats.sold += amt;
          var got = earn(amt * saleMult(), m, 'sale');
          emit({ k: 'sale', m: m, w: k, amt: amt, cash: got });
          w.ph = 'back'; w.t += D.YARD.walk;
        } else if (w.ph === 'back') { w.ph = 'idle'; w.t = 0; }
      }
    }
    function step(dt) {
      dt = dt || D.STEP;
      for (var m = 0; m < S.mines.length; m++) {
        var M = S.mines[m]; if (!M.open) continue;
        for (var i = 0; i < M.shafts.length; i++) stepShaft(m, i, dt);
        stepLift(m, dt); stepYard(m, dt);
      }
      for (var b = S.boosts.length - 1; b >= 0; b--) { S.boosts[b].t -= dt; if (S.boosts[b].t <= 0) { var gone = S.boosts.splice(b, 1)[0]; emit({ k: 'boostEnd', id: gone.id }); } }
      ringT += dt;
      if (ringT >= 1) { ring.push(ringAcc); ringAcc = 0; ringT -= 1; if (ring.length > 10) ring.shift(); }
      checkT += dt;
      if (checkT >= 0.25) { checkT = 0; checkGoal(); checkTrophies(); }
    }
    core.step = step;
    var stepper = T.stepper(D.STEP, step, 400);
    core.tick = function (real) { return stepper(real); };

    // ---------------------------------------------------------------- taps
    core.tapShaft = function (m, i) {
      var M = S.mines[m]; if (!M || !M.open || !M.shafts[i]) return 0;
      var s = M.shafts[i];
      S.stats.taps++;
      s.burst = 1;
      if (!isAuto(s)) { if (s.ph === 'idle' && s.q < 1) s.q = 1; else if (s.q < 1) s.q = 1; }
      var got = 0;
      if (s.tok >= 1) {
        s.tok -= 1;
        var v = Math.max(D.SHAFT.nuggetMin * MD(m).mult, rate(m, i, s.L) * D.SHAFT.nugget);
        S.stats.nug += v;
        got = earn(v * saleMult(), m, 'nugget');
        emit({ k: 'nugget', m: m, i: i, cash: got });
      }
      return got;
    };
    core.tapLift = function (m) { var M = S.mines[m]; if (!M || !M.open) return; M.lift.burst = D.TAPBURST.sec; S.stats.taps++; };
    core.tapYard = function (m) { var M = S.mines[m]; if (!M || !M.open) return; M.yard.burst = D.TAPBURST.sec; S.stats.taps++; };

    // ---------------------------------------------------------------- buying
    function c0(m, kind, i) {
      var mult = MD(m).mult;
      if (kind === 'shaft') return mult * D.SHAFT.C0 * Math.pow(D.SHAFT.PG, i);
      if (kind === 'lift') return mult * D.LIFT.C0;
      return mult * D.YARD.C0;
    }
    function gOf(kind) { return kind === 'shaft' ? D.SHAFT.G : kind === 'lift' ? D.LIFT.G : D.YARD.G; }
    function dept(m, kind, i) { var M = S.mines[m]; if (!M || !M.open) return null; return kind === 'shaft' ? M.shafts[i] || null : kind === 'lift' ? M.lift : kind === 'yard' ? M.yard : null; }
    // mode: 1, 10, 50, 100 or 'max'. n levels for cost; can: affordable now.
    core.upInfo = function (m, kind, i, mode) {
      var d = dept(m, kind, i); if (!d) return null;
      var n = T.qty(mode === 'max' ? 'max' : (+mode || 1), c0(m, kind, i), gOf(kind), d.L, S.cash, D.MAXL, D.MS);
      var cost = n ? T.bulk(c0(m, kind, i), gOf(kind), d.L, n) : 0;
      return { L: d.L, n: n, to: d.L + n, cost: cost, can: n > 0 && cost <= S.cash + 1e-9, top: d.L >= D.MAXL, next: T.next(d.L, D.MS) };
    };
    core.buyUp = function (m, kind, i, mode) {
      var inf = core.upInfo(m, kind, i, mode); if (!inf || !inf.can) return 0;
      var d = dept(m, kind, i), before = passed(d.L);
      S.cash -= inf.cost; if (S.cash < 0) S.cash = 0;
      d.L += inf.n;
      var ms = passed(d.L) - before;
      emit({ k: 'up', m: m, kind: kind, i: i, n: inf.n, L: d.L, ms: ms, cost: inf.cost });
      return inf.n;
    };
    core.buildCost = function (m) { var M = S.mines[m]; if (!M || !M.open || M.shafts.length >= MD(m).shafts) return 0; var i = M.shafts.length; return MD(m).mult * D.SHAFT.unlock0 * Math.pow(D.SHAFT.unlockG, i - 1); };
    core.build = function (m) {
      var c = core.buildCost(m); if (!c || S.cash < c) return false;
      S.cash -= c; S.mines[m].shafts.push(newShaft());
      emit({ k: 'build', m: m, i: S.mines[m].shafts.length - 1, cost: c });
      return true;
    };
    core.hireCost = function (m, kind, i) { return kind === 'shaft' ? MD(m).mult * D.SHAFT.mgr0 * Math.pow(D.SHAFT.mgrG, i) : MD(m).mult * (kind === 'lift' ? D.LIFT.boss : D.YARD.boss); };
    core.hired = function (m, kind, i) { var d = dept(m, kind, i); return !!d && (kind === 'shaft' ? d.mgr : d.boss); };
    core.hire = function (m, kind, i) {
      var d = dept(m, kind, i); if (!d || core.hired(m, kind, i)) return false;
      var c = core.hireCost(m, kind, i); if (S.cash < c) return false;
      S.cash -= c; if (kind === 'shaft') d.mgr = true; else d.boss = true;
      S.stats.hired++;
      emit({ k: 'hire', m: m, kind: kind, i: i, cost: c });
      return true;
    };
    core.ability = function (m, kind, i) {
      var d = dept(m, kind, i); if (!d || !core.hired(m, kind, i) || d.cd > 0) return false;
      d.ab = D.ABILITY.sec; d.cd = D.ABILITY.cd + D.ABILITY.sec; S.stats.abil++;
      emit({ k: 'ability', m: m, kind: kind, i: i });
      return true;
    };
    core.openMine = function (m) {
      var M = S.mines[m]; if (!M || M.open) return false;
      if (m > 0 && !S.mines[m - 1].open) return false;
      if (S.cash < MD(m).cost) return false;
      S.cash -= MD(m).cost; M.open = true; M.shafts = [newShaft()]; S.cur = m;
      emit({ k: 'mine', m: m });
      return true;
    };
    core.view = function (m) { if (S.mines[m] && S.mines[m].open) { S.cur = m; return true; } return false; };

    // ---------------------------------------------------------------- prestige
    core.starsFor = function () { return T.prestige(S.runEarn, D.STAR.unit); };
    core.canPrestige = function () { return core.starsFor() >= D.STAR.min; };
    core.prestige = function () {
      var gain = core.starsFor(); if (gain < D.STAR.min) return 0;
      S.stars += gain; S.cash = 0; S.runEarn = 0; S.cur = 0; S.stats.prest++;
      S.mines = D.MINES.map(function (_, m) { return newMine(m === 0); });
      emit({ k: 'prestige', gain: gain });
      return gain;
    };

    // ---------------------------------------------------------------- goals and trophies
    function count(kind, i) {
      var best = 0;
      switch (kind) {
        case 'taps': return S.stats.taps;
        case 'sold': return S.stats.sold;
        case 'earn': return S.totalEarn;
        case 'abil': return S.stats.abil;
        case 'prest': return S.stats.prest;
        case 'mgrs': return S.stats.hired;
        case 'mines': return S.mines.filter(function (M) { return M.open; }).length;
        case 'shafts': S.mines.forEach(function (M) { if (M.open) best = Math.max(best, M.shafts.length); }); return best;
        case 'shaftL': S.mines.forEach(function (M) { if (M.open && M.shafts[i]) best = Math.max(best, M.shafts[i].L); }); return best;
        case 'anyL': S.mines.forEach(function (M) { M.shafts.forEach(function (s) { best = Math.max(best, s.L); }); }); return best;
        case 'mgr': S.mines.forEach(function (M) { if (M.open && M.shafts[i] && M.shafts[i].mgr) best = 1; }); return best;
        case 'liftL': S.mines.forEach(function (M) { if (M.open) best = Math.max(best, M.lift.L); }); return best;
        case 'yardL': S.mines.forEach(function (M) { if (M.open) best = Math.max(best, M.yard.L); }); return best;
      }
      return 0;
    }
    core.count = count;
    // The goal shown now: one of D.GOALS, or past the list "Earn $X" (x10 each time).
    core.goal = function () {
      if (S.goal < D.GOALS.length) return D.GOALS[S.goal];
      var k = S.goal - D.GOALS.length;
      return { id: 'earn' + k, text: 'Earn {c} in all', kind: 'earn', n: 1e7 * Math.pow(10, k), pay: 60, min: 0, endless: true };
    };
    core.goalReward = function (g) { g = g || core.goal(); return Math.max(g.min * 1, rateAll(false) * saleMult() * g.pay); };   // one goal per check (below), so rewards can't chain
    function checkGoal() {
      for (var guard = 0; guard < 1; guard++) {
        var g = core.goal();
        if (count(g.kind, g.i) < g.n) return;
        var r = core.goalReward(g);
        S.cash += r; S.goal++;
        emit({ k: 'goal', g: g, cash: r });
      }
    }
    function checkTrophies() {
      D.TROPHIES.forEach(function (t) { if (!S.troph[t.id] && count(t.kind) >= t.n) { S.troph[t.id] = 1; emit({ k: 'trophy', t: t }); } });
    }
    core.checkNow = function () { checkGoal(); checkTrophies(); };

    // ---------------------------------------------------------------- reading
    core.rate = function (m, i) { var s = S.mines[m].shafts[i]; return rate(m, i, s.L); };
    core.rateAt = rate;
    core.miners = miners; core.workers = workers; core.passed = passed;
    core.crateCap = crateCap; core.liftCap = liftCap; core.liftSpd = liftSpd; core.liftBaseSpd = liftBaseSpd; core.wCap = wCap; core.pileCap = pileCap;
    core.yardRate = function (m) { return yardRate(m, perks.speed ? 1.5 : 1); };
    core.flow = flowOf;
    core.isAuto = function (m, i) { var s = S.mines[m].shafts[i]; return !!s && isAuto(s); };
    core.saleMult = saleMult; core.boostMult = boostMult; core.trophies = trophies;
    core.income = function () { if (!ring.length) return ringAcc; var t = 0; ring.forEach(function (x) { t += x; }); return t / ring.length; };
    core.idleRate = function () { return rateAll(false) * saleMult(); };       // managed chain, $ a second
    core.fullRate = function () { return rateAll(true) * saleMult(); };        // as if every shaft had a manager
    core.inventory = function () {                                            // every dollar of ore still in a mine
      var t = 0;
      S.mines.forEach(function (M) {
        M.shafts.forEach(function (s) { t += s.bin; });
        t += M.lift.cargo + M.yard.pile; M.yard.w.forEach(function (w) { t += w.carry; });
      });
      return t;
    };

    // ---------------------------------------------------------------- away and the shop
    core.offlineCap = function () { return perks.offline ? D.OFFLINE.perkCap : D.OFFLINE.cap; };
    core.offlineEff = function () { return perks.offline ? 1 : D.OFFLINE.eff; };
    core.offline = function (now) {
      var sec = T.away(S.lastSeen, now, core.offlineCap());
      S.lastSeen = now || S.lastSeen;
      if (!(sec >= 60)) return { sec: 0, cash: 0 };
      var cash = core.idleRate() * sec * core.offlineEff();
      cash = earn(cash, -1, 'away');
      emit({ k: 'away', sec: sec, cash: cash });
      return { sec: sec, cash: cash };
    };
    core.touch = function (now) { S.lastSeen = now; };
    core.setPerks = function (p) { p = p || {}; PERKS.forEach(function (k) { perks[k] = !!p[k]; }); emit({ k: 'perks', perks: perks }); return perks; };
    core.addBoost = function (id, mult, seconds) {
      id = String(id || 'boost').slice(0, 24); mult = Math.min(10, pos(mult) || 1); seconds = pos(seconds);
      if (!seconds) return false;
      var b = S.boosts.filter(function (x) { return x.id === id; })[0];
      if (b) { b.t = Math.min(7 * 86400, b.t + seconds); b.m = Math.max(b.m, mult); }
      else S.boosts.push({ id: id, m: mult, t: seconds });
      emit({ k: 'boost', id: id, mult: mult, sec: seconds });
      return true;
    };
    core.cashFor = function (seconds) { return Math.max(1, core.fullRate()) * pos(seconds); };
    core.grant = function (cash, why) {
      cash = pos(cash); if (!cash) return 0;
      S.cash += cash; S.totalEarn += cash;            // not runEarn: bought cash never turns into stars
      emit({ k: 'grant', cash: cash, why: String(why || '') });
      return cash;
    };
    core.skipTime = function (seconds) {
      var cash = core.idleRate() * pos(seconds);
      earn(cash, -1, 'skip');
      emit({ k: 'skip', sec: pos(seconds), cash: cash });
      return cash;
    };
    core.redeem = function (id, fn) {
      id = String(id || ''); if (!id || S.redeemed.indexOf(id) >= 0) return false;
      S.redeemed.push(id); if (S.redeemed.length > 200) S.redeemed = S.redeemed.slice(-200);
      if (typeof fn === 'function') fn();
      return true;
    };
    Object.defineProperty(core, 'redeemed', { get: function () { return S.redeemed.slice(); } });
    core.save = function () { return S; };
    return core;
  }

  var MLCore = { create: create, sanitize: sanitize, fresh: fresh, TRIP: TRIP };
  if (typeof module !== 'undefined' && module.exports) module.exports = MLCore;
  else root.MLCore = MLCore;
})(typeof window !== 'undefined' ? window : globalThis);
