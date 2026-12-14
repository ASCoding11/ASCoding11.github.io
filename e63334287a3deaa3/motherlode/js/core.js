/*
 * Motherlode: the whole economy, with no page and no three.js, so node can run it (test.js, the balancing bots).
 *
 *   var core = MLCore.create(savedObjectOrNull, Date.now())     in the page (window.MLCore)
 *   var MLCore = require('./core.js')                           in node
 *
 * HOW ORE MOVES (per mine, every fixed step of STEP seconds; see step()):
 *   Shafts: miners work in cycles (walk to the face, dig, walk back). While a cycle runs the shaft's ore accrues at its
 *     rate; at the end it goes into the shaft's bin (capped). If the bin can't take it all, the miners wait ('full')
 *     with the rest until there is room. Without a manager a cycle only starts when the player taps the shaft.
 *   Lift: a trip goes down to the deepest shaft with ore waiting, then climbs, stopping at every shaft with ore.
 *     At each stop it takes min(bin, room left / shafts still to visit with ore), so every shaft gets at least an
 *     equal share of a full cage and none is ever left waiting for ever. At the top it unloads into surface storage
 *     (or, in Frostpeak, onto the thaw racks); if that's full it waits with its cargo.
 *   Surface: in Golden Canyon a smelter turns raw ore into bars (worth D.SMELT.barMult times as much). In Frostpeak,
 *     ore sits on heated racks for D.RACK.thaw seconds before it reaches storage.
 *   Warehouse: workers walk to the pile, pick up a share of what's there (bars first, then raw ore, each in
 *     proportion), and sell it at the far end. Cash is only ever earned here, from ore that really got there.
 *   Nothing is created or lost between departments: every tonne mined is in a bin, a cage, a rack, a pile, a
 *   worker's barrow, or sold (test.js checks this).
 *
 * RATES (t/s) and bonuses, each category counted once and multiplied together:
 *   shaft  = P0_i * h^(L-1) * 2^milestones * (1 + 0.15 research) * (1 + manager passive) * ability * speed
 *   lift   = capacity per trip = base * h^(L-1) * 2^ms * (1 + 0.15 research) * (1 + passive) * ability * Express Lift
 *            trip time = 2 * depth / speed + stops * load time + unload time
 *   yard   = carried per trip = base * trip * h^(L-1) * 2^ms * (1 + 0.15 research) * (1 + passive) * ability; trip/speed
 *   price  = ore value * (1 + 0.1 yield) * (1 + 0.05 assay) * (1 + 0.1 market) * (1 + 0.25 investor) * specimen set
 *            * Chief Executive passive * x2 perk * paid boosts (* bar multiplier for smelted bars)
 *   speed  = (1 + 0.15 rail carts) * 1.5 with Faster Crews (miners and warehouse); lift speed grows with its level
 *            (to 3x), research and Faster Crews.
 *   Sustainable output = min(mining, lift, [racks], warehouse); rates(m) reports each, the bottleneck and the real
 *   cash per second (a smoothed average of actual sales).
 *
 * CURRENCIES: each mine has its own cash (so redeveloping one mine resets only that mine). Research Points (RP)
 *   and Prestige Points (PP) are company-wide. RP come from milestones, opening shafts, specimens, goals and
 *   achievements; PP from redeveloping a mine: floor(10 * sqrt(earnings this cycle / the mine's unit)).
 *
 * OFFLINE (offline()/skipTime()): the time away (Tycoon.away, capped at 24 h, or 48 h with the offline perk) is run
 *   as a flow of rates in up to 600 slices through the same chain and storage limits, but only departments that run
 *   on their own (a manager, or the Auto-Run perk) move anything. Ore moves at full rate; the cash it sells for is
 *   paid at the offline efficiency (50%, raised by research and the Charter; 100% with the offline perk or for a
 *   paid skip). Abilities don't count while away. The reward is added once: lastSeen is moved to now in the same call.
 *
 * HOOKS FOR THE SITE'S WALLET (set from outside; see the README):
 *   setPerks({ x2, auto, speed, storage, offline, lift }) (not saved), addBoost(id, mult, seconds) (saved),
 *   cashFor(seconds), grant(cash, why), skipTime(seconds), redeem(id, fn) / redeemed (saved, last 200).
 */
(function (root) {
  'use strict';
  var D = (typeof module !== 'undefined' && module.exports) ? require('./data.js') : root.MLData;
  var T = (typeof module !== 'undefined' && module.exports) ? require('../../tycoon.js') : root.Tycoon;

  var STEP = 0.05;
  var VERSION = 1;
  var SLOTS = ['shaft', 'lift', 'yard', 'exec'];

  function num(x, d) { return (typeof x === 'number' && isFinite(x) && x >= 0) ? x : (d || 0); }
  function int(x, lo, hi, d) { x = Math.floor(num(x, d)); return Math.max(lo, Math.min(hi, x)); }
  function arr(a, n) { var o = []; for (var i = 0; i < n; i++) o.push(num(a && a[i])); return o; }
  function sum(a) { var s = 0; for (var i = 0; i < a.length; i++) s += a[i]; return s; }
  function rng(S) { var t = (S.seed = (S.seed + 0x6D2B79F5) >>> 0); t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }

  function shaftCount(r) { return D.REGIONS[r].ores.length; }
  function oreOf(r, i) { return D.ORES[D.REGIONS[r].ores[i]]; }
  function P0(i) { return 1.2 * Math.pow(1.25, i); }               // base t/s of shaft i at level 1
  function shaftC0(r, i) { return 8 * oreOf(r, i).value * D.REGIONS[r].valueMult * P0(i); }
  function depth(i) { return (i + 1) * D.SHAFT_M; }

  function newShaft() { return { L: 1, bin: 0, acc: 0, ph: 'idle', t: 0, run: 0 }; }
  function newMine(r, open) {
    var n = shaftCount(r);
    return {
      open: !!open, cash: 0, earned: 0, cycleEarned: 0, redevelops: 0, ema: 0, win: 0, winT: 0,
      shafts: open ? [newShaft()] : [],
      lift: { L: 1, ph: 'idle', pos: 0, stop: -1, next: -1, t: 0, run: 0, cargo: arr(null, n) },
      yard: { L: 1, ph: 'idle', t: 0, run: 0, carry: arr(null, n), carryBars: arr(null, n) },
      surf: arr(null, n), bars: arr(null, n), racks: [],
      smelt: { L: 1 }, rack: { L: 1 },
      mgrs: {}, abil: {}, spec: {}, found: 0
    };
  }

  function fresh(now) {
    return {
      v: VERSION, clock: now || 0, seed: ((now || 1) * 2654435761) >>> 0 || 7, cur: 0,
      mines: D.REGIONS.map(function (_, r) { return newMine(r, r === 0); }),
      rp: 0, rpEarned: 0, pp: 0, ppEarned: 0, research: {}, charter: {}, goal: 0, ach: {},
      stats: { taps: 0, abilities: 0, research: 0, prestiges: 0, sold: 0, trips: 0, digs: 0, mined: 0 },
      boosts: [], redeemed: [], lastSeen: now || 0, set: {}
    };
  }

  // Bring any loaded object (old, edited, half broken) into a valid state. Unknown fields are dropped from mines.
  function sanitize(o, now) {
    var S = fresh(now);
    if (!o || typeof o !== 'object') return S;
    S.seed = (num(o.seed) >>> 0) || S.seed;
    S.cur = int(o.cur, 0, D.REGIONS.length - 1, 0);
    S.rp = num(o.rp); S.rpEarned = num(o.rpEarned); S.pp = num(o.pp); S.ppEarned = num(o.ppEarned);
    S.goal = int(o.goal, 0, D.GOALS.length, 0);
    S.lastSeen = num(o.lastSeen, now);
    ['research', 'charter'].forEach(function (k) {
      var list = k === 'research' ? D.RESEARCH : D.CHARTER;
      list.forEach(function (it) { var l = int(o[k] && o[k][it.id], 0, it.max, 0); if (l) S[k][it.id] = l; });
    });
    if (o.ach) D.ACH.forEach(function (a) { if (o.ach[a.id]) S.ach[a.id] = true; });
    if (o.stats) for (var k in S.stats) S.stats[k] = num(o.stats[k]);
    if (Array.isArray(o.boosts)) o.boosts.forEach(function (b) { if (b && typeof b.id === 'string' && num(b.mult) > 0 && num(b.until) > 0) S.boosts.push({ id: b.id.slice(0, 40), mult: Math.min(100, b.mult), until: b.until }); });
    if (Array.isArray(o.redeemed)) S.redeemed = o.redeemed.filter(function (x) { return typeof x === 'string'; }).slice(-200);
    if (o.set && typeof o.set === 'object') S.set = o.set;
    var maxL = 100000;
    D.REGIONS.forEach(function (R, r) {
      var src = o.mines && o.mines[r], M = S.mines[r], n = shaftCount(r);
      if (!src) return;
      M.open = r === 0 ? true : !!src.open;
      M.cash = num(src.cash); M.earned = num(src.earned); M.cycleEarned = num(src.cycleEarned); M.redevelops = num(src.redevelops); M.ema = num(src.ema);
      M.found = num(src.found);
      var cnt = M.open ? int(src.shafts && src.shafts.length, 1, n, 1) : 0;
      M.shafts = [];
      for (var i = 0; i < cnt; i++) {
        var s = (src.shafts && src.shafts[i]) || {}, sh = newShaft();
        sh.L = int(s.L, 1, maxL, 1); sh.bin = num(s.bin); sh.acc = num(s.acc);
        sh.ph = ['idle', 'work', 'full'].indexOf(s.ph) >= 0 ? s.ph : 'idle'; sh.t = num(s.t); sh.run = s.run ? 1 : 0;
        M.shafts.push(sh);
      }
      var l = src.lift || {};
      M.lift.L = int(l.L, 1, maxL, 1); M.lift.cargo = arr(l.cargo, n);
      M.lift.ph = ['idle', 'down', 'load', 'up', 'unload', 'wait'].indexOf(l.ph) >= 0 ? l.ph : 'idle';
      M.lift.pos = num(l.pos); M.lift.stop = int(l.stop, -1, n - 1, -1); M.lift.next = int(l.next, -1, n - 1, -1); M.lift.t = num(l.t); M.lift.run = l.run ? 1 : 0;
      if (M.lift.ph === 'down' && M.lift.stop < 0) M.lift.ph = 'up';
      var y = src.yard || {};
      M.yard.L = int(y.L, 1, maxL, 1); M.yard.carry = arr(y.carry, n); M.yard.carryBars = arr(y.carryBars, n);
      M.yard.ph = ['idle', 'go', 'back'].indexOf(y.ph) >= 0 ? y.ph : 'idle'; M.yard.t = num(y.t); M.yard.run = y.run ? 1 : 0;
      M.surf = arr(src.surf, n); M.bars = arr(src.bars, n);
      M.racks = Array.isArray(src.racks) ? src.racks.slice(0, 50).map(function (b) { return { a: arr(b && b.a, n), t: num(b && b.t) }; }) : [];
      M.smelt.L = int(src.smelt && src.smelt.L, 1, maxL, 1); M.rack.L = int(src.rack && src.rack.L, 1, maxL, 1);
      if (src.mgrs) for (var key in src.mgrs) { var tp = src.mgrs[key]; if (validSlot(r, key) && mgrDef(slotKind(key), tp)) M.mgrs[key] = tp; }
      if (src.abil) for (var k2 in src.abil) { var a = src.abil[k2]; if (validSlot(r, k2) && a) M.abil[k2] = { until: num(a.until), ready: num(a.ready) }; }
      if (src.spec) (D.SPECIMENS[R.id] || []).forEach(function (nm) { if (src.spec[nm]) M.spec[nm] = true; });
    });
    if (!S.mines[S.cur].open) S.cur = 0;
    return S;
  }
  function slotKind(key) { return key.charAt(0) === 's' ? 'shaft' : key; }
  function validSlot(r, key) { if (key === 'lift' || key === 'yard' || key === 'exec') return true; var m = /^s(\d+)$/.exec(key); return !!m && +m[1] < shaftCount(r); }
  function mgrDef(kind, id) { var l = D.MGR[kind] || []; for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i]; return null; }

  // ------------------------------------------------------------------------------------------------- the core object
  function create(saved, now) {
    now = now || Date.now();
    var S = sanitize(saved, now);
    S.clock = now;
    var perks = { x2: false, auto: false, speed: false, storage: false, offline: false, lift: false };
    var ev = [];
    var core = { S: S, ev: ev, D: D, STEP: STEP, VERSION: VERSION, perks: perks };

    function emit(e) { if (ev.length < 300) ev.push(e); }
    function res(id) { return S.research[id] || 0; }
    function ch(id) { return S.charter[id] || 0; }
    function maxLevel() { return D.MAX_LEVEL + 100 * ch('ch_licence'); }
    function mineOf(m) { return S.mines[m]; }
    function isAuto(M, key) { return perks.auto || !!M.mgrs[key]; }
    function abilActive(M, key) { var a = M.abil[key]; return !!(a && a.until > S.clock && M.mgrs[key]); }
    function abilMult(M, key, kind) {
      var m = 1, t = M.mgrs[key];
      if (t && abilActive(M, key)) { var d = mgrDef(slotKind(key), t); if (d && d.ab.kind === kind) m *= d.ab.mult; }
      if (M.mgrs.exec && abilActive(M, 'exec')) m *= 2;
      return m;
    }
    function passive(M, key) { var t = M.mgrs[key]; if (!t) return 0; var d = mgrDef(slotKind(key), t); return d ? d.passive * (1 + 0.25 * res('mg_pass')) : 0; }
    function discount(M) { var a = M.mgrs.yard; if (a === 'accountant' && abilActive(M, 'yard')) return 0.6; return 1; }

    // ---- rates at a given level (what the panels show) ----
    function msMult(L) { return Math.pow(2, T.passed(L, D.MS)); }
    function crewSpeed() { return (1 + 0.15 * res('ext_walk')) * (perks.speed ? 1.5 : 1); }
    function shaftRate(m, i, L, live) {   // t/s
      var M = mineOf(m);
      var r = P0(i) * Math.pow(D.SHAFT.h, L - 1) * msMult(L) * (1 + 0.15 * res('ext_rate')) * (1 + passive(M, 's' + i)) * crewSpeed();
      if (live) r *= abilMult(M, 's' + i, 'mine');
      return r;
    }
    function shaftCap(m, i, L) { return P0(i) * Math.pow(D.SHAFT.h, L - 1) * msMult(L) * D.SHAFT.binSec * (1 + 0.3 * res('ext_bin')) * (perks.storage ? 2 : 1); }
    function miners(L) { return 1 + T.passed(L, D.MINER_AT); }
    function liftCap(m, L, live) {
      var M = mineOf(m);
      var c = D.LIFT.base * Math.pow(D.LIFT.h, L - 1) * msMult(L) * (1 + 0.15 * res('tr_cap')) * (1 + passive(M, 'lift')) * (perks.lift ? 2 : 1);
      if (live) c *= abilMult(M, 'lift', 'lift');
      return c;
    }
    function liftSpeed(L) { return D.LIFT.speed * Math.min(D.LIFT.speedMax, 1 + 0.02 * (L - 1)) * (1 + 0.1 * res('tr_speed')) * (perks.speed ? 1.5 : 1); }
    function loadT() { return D.LIFT.load * Math.pow(0.88, res('tr_load')); }
    function liftTrip(m, L, deepest, stops) { return 2 * depth(deepest) / liftSpeed(L) + stops * loadT() + D.LIFT.unload; }
    function yardCarry(m, L, live) {
      var M = mineOf(m);
      var c = D.YARD.base * D.YARD.trip * Math.pow(D.YARD.h, L - 1) * msMult(L) * (1 + 0.15 * res('wh_cap')) * (1 + passive(M, 'yard'));
      if (live) c *= abilMult(M, 'yard', 'yard');
      return c;
    }
    function yardTrip() { return D.YARD.trip / crewSpeed(); }
    function workers(L) { return 1 + T.passed(L, D.WORKER_AT); }
    function storeCap(m) { var M = mineOf(m); return D.YARD.base * Math.pow(D.YARD.h, M.yard.L - 1) * msMult(M.yard.L) * D.YARD.trip * D.YARD.storeSec * (1 + 0.4 * res('wh_store')) * (perks.storage ? 2 : 1); }
    function smeltRate(L) { return D.SMELT.base * Math.pow(D.SMELT.h, L - 1) * msMult(L); }
    function rackCap(L) { return D.RACK.base * Math.pow(D.RACK.h, L - 1) * msMult(L) * (perks.storage ? 2 : 1); }
    function boostMult() { var b = 1; S.boosts.forEach(function (x) { if (x.until > S.clock) b *= x.mult; }); return b; }
    function priceMult(m) {
      var M = mineOf(m), R = D.REGIONS[m];
      var set = (D.SPECIMENS[R.id] || []).every(function (n) { return M.spec[n]; }) ? 1.1 : 1;
      return R.valueMult * (1 + 0.1 * res('ext_yield')) * (1 + 0.05 * res('wh_sell')) * (1 + 0.1 * res('co_value')) * (1 + 0.25 * ch('ch_income')) *
        set * (1 + passive(M, 'exec')) * (perks.x2 ? 2 : 1) * boostMult();
    }
    function price(m, i, bar) { return oreOf(m, i).value * priceMult(m) * (bar ? D.SMELT.barMult : 1); }

    // ---- the flow, one mine, one step ----
    function stepMine(m, dt) {
      var M = mineOf(m), R = D.REGIONS[m], n = shaftCount(m);
      // shafts
      for (var i = 0; i < M.shafts.length; i++) {
        var sh = M.shafts[i], key = 's' + i;
        var cyc = D.SHAFT.cycle / crewSpeed();
        if (sh.ph === 'idle' && (isAuto(M, key) || sh.run)) { sh.ph = 'work'; sh.t = 0; sh.run = 0; }
        if (sh.ph === 'work') {
          sh.t += dt; var got = shaftRate(m, i, sh.L, true) * dt; sh.acc += got; S.stats.mined += got;
          if (sh.t >= cyc) {
            sh.t = cyc; sh.ph = 'full'; S.stats.digs++;
            rollRare(m, i, sh);
            emit({ k: 'dig', m: m, i: i });
          }
        }
        if (sh.ph === 'full') {
          var cap = shaftCap(m, i, sh.L), put = Math.min(sh.acc, Math.max(0, cap - sh.bin));
          sh.bin += put; sh.acc -= put;
          if (sh.acc <= 1e-9) { sh.acc = 0; sh.ph = 'idle'; sh.t = 0; }
        }
      }
      // lift
      var L = M.lift, cap = liftCap(m, L.L, true), spd = liftSpeed(L.L);
      if (L.ph === 'idle' && (isAuto(M, 'lift') || L.run)) {
        var deep = -1;
        for (var j = M.shafts.length - 1; j >= 0; j--) if (M.shafts[j].bin > 1e-9) { deep = j; break; }
        if (deep >= 0) { L.ph = 'down'; L.stop = deep; L.next = deep; L.run = 0; S.stats.trips++; }
        else if (L.run && !isAuto(M, 'lift')) L.run = 0;
      }
      if (L.ph === 'down') {
        L.pos += spd * dt;
        if (L.pos >= depth(L.stop)) { L.pos = depth(L.stop); L.ph = 'load'; L.t = loadT(); }
      } else if (L.ph === 'load') {
        L.t -= dt;
        if (L.t <= 0) {
          var stocked = 0;
          for (var k = 0; k <= L.stop; k++) if (M.shafts[k] && M.shafts[k].bin > 1e-9) stocked++;
          var room = Math.max(0, cap - sum(L.cargo)), share = stocked ? room / stocked : 0;
          var sh2 = M.shafts[L.stop], take = Math.min(sh2.bin, share);
          sh2.bin -= take; L.cargo[L.stop] += take;
          if (sh2.bin < 1e-9) sh2.bin = 0;
          emit({ k: 'load', m: m, i: L.stop, amt: take });
          L.next = -1;
          if (sum(L.cargo) < cap - 1e-9) for (var q = L.stop - 1; q >= 0; q--) if (M.shafts[q].bin > 1e-9) { L.next = q; break; }
          L.ph = 'up';
        }
      } else if (L.ph === 'up') {
        L.pos -= spd * dt;
        if (L.next >= 0 && L.pos <= depth(L.next)) { L.pos = depth(L.next); L.stop = L.next; L.ph = 'load'; L.t = loadT(); }
        else if (L.pos <= 0) { L.pos = 0; L.ph = 'unload'; L.t = D.LIFT.unload; }
      } else if (L.ph === 'unload') {
        L.t -= dt;
        if (L.t <= 0) { L.ph = 'wait'; }
      }
      if (L.ph === 'wait') {
        var moved = 0;
        if (R.twist === 'thaw') {
          var onRacks = 0; M.racks.forEach(function (b) { onRacks += sum(b.a); });
          var spaceR = Math.max(0, rackCap(M.rack.L) - onRacks), tot = sum(L.cargo);
          if (tot > 0 && spaceR > 1e-9) {
            var f = Math.min(1, spaceR / tot), batch = { a: arr(null, n), t: D.RACK.thaw };
            for (var z = 0; z < n; z++) { var mv = L.cargo[z] * f; L.cargo[z] -= mv; batch.a[z] = mv; moved += mv; }
            M.racks.push(batch);
          }
        } else {
          var space = Math.max(0, storeCap(m) - sum(M.surf) - sum(M.bars)), tot2 = sum(L.cargo);
          if (tot2 > 0 && space > 1e-9) {
            var f2 = Math.min(1, space / tot2);
            for (var z2 = 0; z2 < n; z2++) { var mv2 = L.cargo[z2] * f2; L.cargo[z2] -= mv2; M.surf[z2] += mv2; moved += mv2; }
          }
        }
        if (moved > 0) emit({ k: 'unload', m: m, amt: moved });
        if (sum(L.cargo) <= 1e-9) { for (var c0 = 0; c0 < n; c0++) L.cargo[c0] = 0; L.ph = 'idle'; L.stop = -1; }
      }
      // Frostpeak: thaw racks
      if (R.twist === 'thaw' && M.racks.length) {
        for (var b = 0; b < M.racks.length; b++) M.racks[b].t -= dt;
        while (M.racks.length && M.racks[0].t <= 0) {
          var bt = M.racks[0], sp = Math.max(0, storeCap(m) - sum(M.surf)), tb = sum(bt.a);
          if (tb <= 1e-9) { M.racks.shift(); continue; }
          if (sp <= 1e-9) break;
          var fb = Math.min(1, sp / tb);
          for (var z3 = 0; z3 < n; z3++) { var mv3 = bt.a[z3] * fb; bt.a[z3] -= mv3; M.surf[z3] += mv3; }
          if (sum(bt.a) <= 1e-9) M.racks.shift(); else break;
        }
      }
      // Golden Canyon: smelter
      if (R.twist === 'smelter') {
        var raw = sum(M.surf);
        if (raw > 1e-9) {
          var amt = Math.min(raw, smeltRate(M.smelt.L) * dt), fs = amt / raw;
          for (var z4 = 0; z4 < n; z4++) { var mv4 = M.surf[z4] * fs; M.surf[z4] -= mv4; M.bars[z4] += mv4; }
        }
      }
      // warehouse
      var Y = M.yard, trip = yardTrip();
      if (Y.ph === 'idle' && (isAuto(M, 'yard') || Y.run)) {
        if (sum(M.surf) + sum(M.bars) > 1e-9) { Y.ph = 'go'; Y.t = 0; Y.run = 0; }
        else if (Y.run && !isAuto(M, 'yard')) Y.run = 0;
      }
      if (Y.ph === 'go') {
        Y.t += dt;
        if (Y.t >= trip / 2) {
          var want = yardCarry(m, Y.L, true);
          var tb2 = sum(M.bars), takeB = Math.min(want, tb2);
          if (tb2 > 0) { var fbb = takeB / tb2; for (var z5 = 0; z5 < n; z5++) { var a5 = M.bars[z5] * fbb; M.bars[z5] -= a5; Y.carryBars[z5] += a5; } }
          var left = want - takeB, ts = sum(M.surf), takeS = Math.min(left, ts);
          if (ts > 0) { var fss = takeS / ts; for (var z6 = 0; z6 < n; z6++) { var a6 = M.surf[z6] * fss; M.surf[z6] -= a6; Y.carry[z6] += a6; } }
          Y.ph = 'back';
        }
      } else if (Y.ph === 'back') {
        Y.t += dt;
        if (Y.t >= trip) {
          var cash = 0, tons = 0;
          for (var z7 = 0; z7 < n; z7++) {
            cash += Y.carry[z7] * price(m, z7, false) + Y.carryBars[z7] * price(m, z7, true);
            tons += Y.carry[z7] + Y.carryBars[z7]; Y.carry[z7] = 0; Y.carryBars[z7] = 0;
          }
          earn(m, cash, true);
          S.stats.sold += tons;
          if (cash > 0) emit({ k: 'sell', m: m, cash: cash, tons: tons });
          Y.ph = 'idle'; Y.t = 0;
        }
      }
      // smoothed real income
      M.winT += dt;
      if (M.winT >= 1) { M.ema += (M.win / M.winT - M.ema) * 0.12; M.win = 0; M.winT = 0; }
    }

    function earn(m, cash, counts, lump) {   // lump: offline or a goal reward, kept out of the live income average
      cash = T.safe(cash); if (!cash) return;
      var M = mineOf(m);
      M.cash += cash; if (!lump) M.win += cash;
      if (counts) { M.earned += cash; M.cycleEarned += cash; }
    }

    function rollRare(m, i, sh) {
      var M = mineOf(m), R = D.REGIONS[m], list = D.SPECIMENS[R.id] || [];
      var p = D.RARE_CHANCE * abilMult(M, 's' + i, 'rare'), n = miners(sh.L);
      for (var k = 0; k < n; k++) {
        if (rng(S) < p) {
          var name = list[Math.floor(rng(S) * list.length)], isNew = !M.spec[name];
          M.found++;
          if (isNew) { M.spec[name] = true; addRP(2); }
          else { var bonus = shaftRate(m, i, sh.L, false) * 60 * price(m, i, false); earn(m, bonus, true); addRP(1); }
          emit({ k: 'rare', m: m, i: i, name: name, isNew: isNew });
          return;
        }
      }
    }
    function addRP(n) { S.rp += n; S.rpEarned += n; }

    // ---- stepping ----
    core.step = function (dt) {
      dt = dt || STEP;
      S.clock += dt * 1000;
      for (var m = 0; m < S.mines.length; m++) if (S.mines[m].open) stepMine(m, dt);
      S._chk = (S._chk || 0) + dt;
      if (S._chk >= 0.5) { S._chk = 0; checkGoals(); checkAch(); }
      S.boosts = S.boosts.filter(function (b) { return b.until > S.clock; });
    };
    var acc = 0;
    // advance by real seconds in fixed steps; `now` (ms) resyncs the clock to the wall so boosts and cooldowns
    // count real time
    core.tick = function (real, now) {
      if (real > 0) { acc += Math.min(real, 2); while (acc >= STEP) { core.step(STEP); acc -= STEP; } }
      if (now) { S.clock = now; S.lastSeen = now; }
    };

    // ---- player actions ----
    core.tap = function (m, kind, i) {
      var M = mineOf(m); if (!M || !M.open) return false;
      if (kind === 'shaft') {
        var sh = M.shafts[i]; if (!sh) return false;
        if (sh.ph !== 'idle' || sh.run) return false;
        sh.run = 1; S.stats.taps++; return true;
      }
      if (kind === 'lift') {
        if (M.lift.ph !== 'idle' || M.lift.run) return false;
        var any = M.shafts.some(function (s) { return s.bin > 1e-9; });
        if (!any) return false;
        M.lift.run = 1; S.stats.taps++; return true;
      }
      if (kind === 'yard') {
        if (M.yard.ph !== 'idle' || M.yard.run) return false;
        if (sum(M.surf) + sum(M.bars) <= 1e-9) return false;
        M.yard.run = 1; S.stats.taps++; return true;
      }
      return false;
    };

    // Upgrades: kind 'shaft' (with i), 'lift', 'yard', 'smelt', 'rack'
    function deptOf(m, kind, i) { var M = mineOf(m); return kind === 'shaft' ? M.shafts[i] : M[kind]; }
    function costParams(m, kind, i) {
      var R = D.REGIONS[m];
      if (kind === 'shaft') return { c0: shaftC0(m, i), g: D.SHAFT.g };
      var vm = R.valueMult * Math.pow(oreOf(m, 0).value, 1) ;
      if (kind === 'lift') return { c0: D.LIFT.c0 * vm, g: D.LIFT.g };
      if (kind === 'yard') return { c0: D.YARD.c0 * vm, g: D.YARD.g };
      if (kind === 'smelt') return { c0: D.SMELT.c0 * vm / 40, g: D.SMELT.g };
      if (kind === 'rack') return { c0: D.RACK.c0 * vm / 2000, g: D.RACK.g };
    }
    function valueAt(m, kind, i, L) {
      if (kind === 'shaft') return shaftRate(m, i, L, false);
      if (kind === 'lift') return liftCap(m, L, false);
      if (kind === 'yard') return yardCarry(m, L, false) / yardTrip();
      if (kind === 'smelt') return smeltRate(L);
      if (kind === 'rack') return rackCap(L) / D.RACK.thaw;
    }
    core.upInfo = function (m, kind, i, mode) {
      var d = deptOf(m, kind, i); if (!d) return null;
      var M = mineOf(m), p = costParams(m, kind, i), disc = discount(M), mx = maxLevel();
      var n = T.qty(mode, p.c0 * disc, p.g, d.L, M.cash, mx, D.MS);
      var cost = T.bulk(p.c0 * disc, p.g, d.L, n);
      var nx = T.next(d.L, D.MS);
      return {
        L: d.L, n: n, cost: cost, can: n > 0 && cost <= M.cash + 1e-9, max: d.L >= mx, maxLevel: mx,
        cur: valueAt(m, kind, i, d.L), next: valueAt(m, kind, i, Math.min(mx, d.L + Math.max(1, n))),
        milestone: nx, toMilestone: nx ? nx - d.L : 0, discount: disc < 1,
        workers: kind === 'shaft' ? miners(d.L) : kind === 'yard' ? workers(d.L) : 1,
        nextWorkers: kind === 'shaft' ? miners(d.L + Math.max(1, n)) : kind === 'yard' ? workers(d.L + Math.max(1, n)) : 1
      };
    };
    core.buy = function (m, kind, i, mode) {
      var info = core.upInfo(m, kind, i, mode); if (!info || !info.can) return false;
      var M = mineOf(m), d = deptOf(m, kind, i), before = d.L;
      if (!(M.cash >= info.cost)) return false;
      M.cash = Math.max(0, M.cash - info.cost);
      d.L += info.n;
      // milestones crossed: RP and an event each
      D.MS.forEach(function (ms, idx) {
        if (before < ms && d.L >= ms) {
          addRP(kind === 'shaft' ? (idx < 3 ? 1 : 2) : 1);
          emit({ k: 'milestone', m: m, kind: kind, i: i, L: ms });
        }
      });
      emit({ k: 'buy', m: m, kind: kind, i: i, n: info.n });
      return true;
    };

    // Shafts
    core.nextShaft = function (m) {
      var M = mineOf(m), i = M.shafts.length, R = D.REGIONS[m];
      if (i >= shaftCount(m)) return null;
      var cost = R.unlocks[i] * Math.pow(0.92, res('co_permit')) * Math.pow(0.9, ch('ch_permit'));
      var req = D.SHAFT_REQ[i] || {}, miss = [];
      if (req.lift && M.lift.L < req.lift) miss.push({ what: 'lift', need: req.lift, have: M.lift.L });
      if (req.yard && M.yard.L < req.yard) miss.push({ what: 'yard', need: req.yard, have: M.yard.L });
      return { i: i, ore: R.ores[i], cost: cost, can: !miss.length && M.cash >= cost, miss: miss, req: req, depth: depth(i), rate: shaftRate(m, i, 1, false), value: price(m, i, false) };
    };
    core.unlockShaft = function (m) {
      var info = core.nextShaft(m); if (!info || !info.can) return false;
      var M = mineOf(m);
      M.cash = Math.max(0, M.cash - info.cost);
      M.shafts.push(newShaft());
      addRP(1 + Math.floor(info.i / 3));
      emit({ k: 'shaft', m: m, i: info.i });
      return true;
    };

    // Mines (regions)
    core.mineInfo = function (r) {
      var R = D.REGIONS[r], M = mineOf(r);
      if (M.open) return { open: true };
      var from = R.unlockFrom, F = mineOf(from);
      return { open: false, cost: R.unlock, from: from, fromOpen: F.open, can: F.open && F.cash >= R.unlock };
    };
    core.unlockMine = function (r) {
      var info = core.mineInfo(r); if (info.open || !info.can) return false;
      var F = mineOf(info.from); F.cash = Math.max(0, F.cash - info.cost);
      var M = mineOf(r); M.open = true; if (!M.shafts.length) M.shafts.push(newShaft());
      emit({ k: 'mine', m: r });
      return true;
    };

    // Managers. Slots: 's<i>' for a shaft, 'lift', 'yard', 'exec'.
    core.slotKind = slotKind;
    core.mgrTypes = function (key) {
      var kind = slotKind(key), list = D.MGR[kind] || [];
      if (key === 'lift') list = list.concat([]);
      return list.filter(function (t) { return t.basic && kind !== 'exec' || unlockedMgr(t.id === 'liftengineer' ? 'engineer' : t.id); });
    };
    function unlockedMgr(id) { for (var i = 0; i < D.RESEARCH.length; i++) if (D.RESEARCH[i].unlockMgr === id) return res(D.RESEARCH[i].id) > 0; return false; }
    core.hireCost = function (m, key) {
      var vm = D.REGIONS[m].valueMult * oreOf(m, 0).value;
      if (key === 'lift') return 40 * vm;
      if (key === 'yard') return 60 * vm;
      if (key === 'exec') return 2e5 * vm;
      var i = +key.slice(1);
      return i === 0 ? 25 * vm : Math.max(30 * vm, D.REGIONS[m].unlocks[i] * 0.5);
    };
    core.hire = function (m, key, type) {
      var M = mineOf(m); if (M.mgrs[key]) return false;
      if (key.charAt(0) === 's' && !M.shafts[+key.slice(1)]) return false;
      var types = core.mgrTypes(key), t = null;
      types.forEach(function (x) { if (x.id === type) t = x; });
      if (!t) t = types[0]; if (!t) return false;
      var cost = core.hireCost(m, key);
      if (M.cash < cost) return false;
      M.cash = Math.max(0, M.cash - cost);
      M.mgrs[key] = t.id;
      emit({ k: 'hire', m: m, key: key, type: t.id });
      return true;
    };
    core.setMgr = function (m, key, type) {   // swap the type in a slot already hired (free; resets its ability)
      var M = mineOf(m); if (!M.mgrs[key]) return false;
      var ok = core.mgrTypes(key).some(function (x) { return x.id === type; });
      if (!ok) return false;
      M.mgrs[key] = type; M.abil[key] = { until: 0, ready: S.clock };
      return true;
    };
    core.abilInfo = function (m, key) {
      var M = mineOf(m), t = M.mgrs[key]; if (!t) return null;
      var d = mgrDef(slotKind(key), t); if (!d) return null;
      var a = M.abil[key] || { until: 0, ready: 0 };
      var dur = d.ab.dur * (1 + 0.2 * res('mg_dur')) * (1 + 0.15 * ch('ch_ability'));
      var cd = Math.max(dur, d.ab.cd * Math.pow(0.9, res('mg_cd')));
      return { def: d, active: a.until > S.clock, left: Math.max(0, (a.until - S.clock) / 1000), ready: a.ready <= S.clock, wait: Math.max(0, (a.ready - S.clock) / 1000), dur: dur, cd: cd };
    };
    core.useAbility = function (m, key) {
      var info = core.abilInfo(m, key); if (!info || !info.ready) return false;
      mineOf(m).abil[key] = { until: S.clock + info.dur * 1000, ready: S.clock + info.cd * 1000 };
      S.stats.abilities++;
      emit({ k: 'ability', m: m, key: key });
      return true;
    };
    core.activeBoosts = function (m) {   // for the HUD: every ability running in mine m, and paid boosts
      var M = mineOf(m), out = [];
      Object.keys(M.mgrs).forEach(function (key) { var a = core.abilInfo(m, key); if (a && a.active) out.push({ key: key, name: a.def.ab.name, left: a.left, desc: a.def.ab.desc }); });
      S.boosts.forEach(function (b) { if (b.until > S.clock) out.push({ key: 'boost:' + b.id, name: 'x' + b.mult + ' income', left: (b.until - S.clock) / 1000, paid: true }); });
      return out;
    };

    // Research and Charter
    function itemCost(it, lvl) { return Math.ceil(it.c * Math.pow(it.k, lvl)); }
    core.resInfo = function (id) { var it = null; D.RESEARCH.forEach(function (x) { if (x.id === id) it = x; }); if (!it) return null; var l = res(id); return { it: it, L: l, max: l >= it.max, cost: itemCost(it, l), can: l < it.max && S.rp >= itemCost(it, l) }; };
    core.buyResearch = function (id) { var r = core.resInfo(id); if (!r || !r.can) return false; S.rp -= r.cost; S.research[id] = r.L + 1; S.stats.research++; emit({ k: 'research', id: id }); return true; };
    core.charterInfo = function (id) { var it = null; D.CHARTER.forEach(function (x) { if (x.id === id) it = x; }); if (!it) return null; var l = ch(id); return { it: it, L: l, max: l >= it.max, cost: itemCost(it, l), can: l < it.max && S.pp >= itemCost(it, l) }; };
    core.buyCharter = function (id) { var r = core.charterInfo(id); if (!r || !r.can) return false; S.pp -= r.cost; S.charter[id] = r.L + 1; emit({ k: 'charter', id: id }); return true; };

    // ---- what the player sees about flow ----
    core.rates = function (m) {
      var M = mineOf(m), R = D.REGIONS[m], o = { shafts: [] };
      var mineT = 0, mineV = 0, deepest = -1;
      M.shafts.forEach(function (sh, i) {
        var r = shaftRate(m, i, sh.L, true); mineT += r; mineV += r * price(m, i, false); deepest = i;
        o.shafts.push({ rate: r, bin: sh.bin, cap: shaftCap(m, i, sh.L), full: sh.ph === 'full', auto: isAuto(M, 's' + i) });
      });
      var stops = M.shafts.length;
      var lt = deepest >= 0 ? liftTrip(m, M.lift.L, deepest, stops) : 1;
      var liftT = liftCap(m, M.lift.L, true) / lt;
      var yardT = yardCarry(m, M.yard.L, true) / yardTrip();
      var rackT = R.twist === 'thaw' ? rackCap(M.rack.L) / D.RACK.thaw : Infinity;
      var smeltT = R.twist === 'smelter' ? smeltRate(M.smelt.L) : 0;
      var sus = Math.min(mineT, liftT, rackT, yardT);
      var bottleneck = sus === mineT ? 'mining' : sus === liftT ? 'lift' : sus === rackT ? 'racks' : 'yard';
      // The ore mix that really reaches the warehouse: when the lift or the warehouse holds things up, the lift takes
      // an equal share from every shaft (capped at what each shaft makes), so deep, valuable shafts count for more.
      var avg = mineT > 0 ? mineV / mineT : 0;
      if (sus < mineT - 1e-12 && sus > 0) {
        var rs = o.shafts.map(function (x, i) { return { r: x.rate, v: price(m, i, false) }; }).sort(function (a, b) { return a.r - b.r; });
        var leftT = sus, val = 0;
        for (var w = 0; w < rs.length; w++) { var give = Math.min(rs[w].r, leftT / (rs.length - w)); val += give * rs[w].v; leftT -= give; }
        avg = val / sus;
      }
      if (R.twist === 'smelter' && sus > 0) avg *= 1 + (D.SMELT.barMult - 1) * Math.min(1, smeltT / sus);
      var onRacks = 0; M.racks.forEach(function (b) { onRacks += sum(b.a); });
      o.mineT = mineT; o.mineV = mineV; o.liftT = liftT; o.yardT = yardT; o.rackT = rackT; o.smeltT = smeltT;
      o.sus = sus; o.susV = sus * avg; o.bottleneck = bottleneck; o.real = M.ema; o.tripTime = lt;
      o.liftCap = liftCap(m, M.lift.L, true); o.cargo = sum(M.lift.cargo);
      o.store = sum(M.surf) + sum(M.bars); o.storeCap = storeCap(m); o.bars = sum(M.bars);
      o.racks = onRacks; o.rackCap = rackCap(M.rack.L);
      o.underground = 0; M.shafts.forEach(function (sh) { o.underground += sh.bin + sh.acc; });
      o.autoAll = M.shafts.every(function (_, i) { return isAuto(M, 's' + i); }) && isAuto(M, 'lift') && isAuto(M, 'yard');
      o.miners = M.shafts.map(function (sh) { return miners(sh.L); });
      o.workers = workers(M.yard.L);
      return o;
    };
    core.miners = miners; core.workers = workers; core.depth = depth; core.price = price; core.isAuto = function (m, key) { return isAuto(mineOf(m), key); };
    core.liftSpeed = function (m) { return liftSpeed(mineOf(m).lift.L); };
    core.shaftCycle = function () { return D.SHAFT.cycle / crewSpeed(); };
    core.yardTrip = yardTrip;
    core.rareChance = function (m, i) { return D.RARE_CHANCE * abilMult(mineOf(m), 's' + i, 'rare'); };
    core.totalEarned = function () { var t = 0; S.mines.forEach(function (M) { t += M.earned; }); return t; };
    core.income = function () { var t = 0; S.mines.forEach(function (M, m) { if (M.open) t += core.rates(m).susV; }); return t; };
    core.realIncome = function () { var t = 0; S.mines.forEach(function (M) { if (M.open) t += M.ema; }); return t; };

    // ---- prestige (redevelopment) ----
    core.prestigeInfo = function (m) {
      var M = mineOf(m), R = D.REGIONS[m];
      var pts = Math.floor(T.prestige(M.cycleEarned, R.unit) * (1 + 0.1 * res('co_prestige')));
      var need = R.unit / 4;   // 5 PP worth of earnings
      return { pts: pts, can: pts >= 5, earned: M.cycleEarned, need: need, seed: 900 * ch('ch_seed') * core.rates(m).susV };
    };
    core.prestige = function (m) {
      var info = core.prestigeInfo(m); if (!info.can) return false;
      var M = mineOf(m), keep = { mgrs: M.mgrs, spec: M.spec, earned: M.earned, redevelops: M.redevelops + 1, found: M.found };
      var N = newMine(m, true);
      N.mgrs = keep.mgrs; N.spec = keep.spec; N.earned = keep.earned; N.redevelops = keep.redevelops; N.found = keep.found;
      N.cash = T.safe(info.seed);
      S.mines[m] = N;
      S.pp += info.pts; S.ppEarned += info.pts; S.stats.prestiges++;
      emit({ k: 'prestige', m: m, pts: info.pts });
      return true;
    };

    // ---- offline: rates flowing through the real chain ----
    function offlineEff() { if (perks.offline) return 1; return Math.min(1, D.OFFLINE_EFF + 0.1 * res('co_offline') + 0.1 * ch('ch_offline')); }
    function offlineCap() { return perks.offline ? 48 * 3600 : D.OFFLINE_CAP; }
    function flow(seconds, eff, counts) {
      var report = { seconds: seconds, eff: eff, mines: [], total: 0, gross: 0 };
      if (!(seconds > 0)) return report;
      S.mines.forEach(function (M, m) {
        if (!M.open) return;
        var R = D.REGIONS[m], n = shaftCount(m), N = Math.min(600, Math.max(1, Math.ceil(seconds / 2))), dt = seconds / N;
        var gross = 0, mined = 0, lifted = 0, sold = 0;
        var rates = M.shafts.map(function (sh, i) { return isAuto(M, 's' + i) ? shaftRate(m, i, sh.L, false) : 0; });
        var caps = M.shafts.map(function (sh, i) { return shaftCap(m, i, sh.L); });
        var liftOn = isAuto(M, 'lift'), yardOn = isAuto(M, 'yard');
        var lcap = liftCap(m, M.lift.L, false), ycap = yardCarry(m, M.yard.L, false) / yardTrip(), scap = storeCap(m);
        // ore on the thaw racks is folded into one pool for the flow, keeping its mix
        var rackMix = arr(null, n); M.racks.forEach(function (b) { for (var z = 0; z < n; z++) rackMix[z] += b.a[z]; });
        for (var s = 0; s < N; s++) {
          for (var i = 0; i < M.shafts.length; i++) {
            var add = Math.min(rates[i] * dt, Math.max(0, caps[i] - M.shafts[i].bin));
            M.shafts[i].bin += add; mined += add; S.stats.mined += add;
          }
          if (liftOn) {
            var deep = -1; for (var j = M.shafts.length - 1; j >= 0; j--) if (M.shafts[j].bin > 1e-9) { deep = j; break; }
            if (deep >= 0) {
              var stocked = 0; for (var q = 0; q <= deep; q++) if (M.shafts[q].bin > 1e-9) stocked++;
              var E = lcap / liftTrip(m, M.lift.L, deep, stocked) * dt;
              var dest = R.twist === 'thaw' ? Math.max(0, rackCap(M.rack.L) - sum(rackMix)) : Math.max(0, scap - sum(M.surf) - sum(M.bars));
              var room = Math.min(E, dest), left = stocked;
              for (var k = deep; k >= 0 && room > 1e-12; k--) {
                var sh = M.shafts[k]; if (sh.bin <= 1e-9) continue;
                var take = Math.min(sh.bin, room / left); left--;
                sh.bin -= take; room -= take; lifted += take;
                if (R.twist === 'thaw') rackMix[k] += take; else M.surf[k] += take;
              }
            }
          }
          if (R.twist === 'thaw') {
            var rt = sum(rackMix);
            if (rt > 1e-12) {
              var th = Math.min(rt, rackCap(M.rack.L) / D.RACK.thaw * dt, Math.max(0, scap - sum(M.surf))), ft = th / rt;
              for (var z1 = 0; z1 < n; z1++) { var mv = rackMix[z1] * ft; rackMix[z1] -= mv; M.surf[z1] += mv; }
            }
          }
          if (R.twist === 'smelter') {
            var raw = sum(M.surf);
            if (raw > 1e-12) { var am = Math.min(raw, smeltRate(M.smelt.L) * dt), fs = am / raw; for (var z2 = 0; z2 < n; z2++) { var m2 = M.surf[z2] * fs; M.surf[z2] -= m2; M.bars[z2] += m2; } }
          }
          if (yardOn) {
            var want = ycap * dt, tb = sum(M.bars), tB = Math.min(want, tb);
            if (tb > 1e-12) { var fb = tB / tb; for (var z3 = 0; z3 < n; z3++) { var a3 = M.bars[z3] * fb; M.bars[z3] -= a3; gross += a3 * price(m, z3, true); sold += a3; } }
            var ts = sum(M.surf), tS = Math.min(want - tB, ts);
            if (ts > 1e-12) { var fsr = tS / ts; for (var z4 = 0; z4 < n; z4++) { var a4 = M.surf[z4] * fsr; M.surf[z4] -= a4; gross += a4 * price(m, z4, false); sold += a4; } }
          }
        }
        if (R.twist === 'thaw') { M.racks = sum(rackMix) > 1e-9 ? [{ a: rackMix, t: 0 }] : []; }
        var net = T.safe(gross * eff);
        S.stats.sold += sold;
        earn(m, net, counts, true);
        report.mines.push({ m: m, name: R.name, gross: gross, net: net, mined: mined, lifted: lifted, sold: sold, liftOn: liftOn, yardOn: yardOn });
        report.total += net; report.gross += gross;
      });
      return report;
    };
    core.offline = function (now) {      // call once after loading; pays the time away once
      now = now || Date.now();
      var secs = T.away(S.lastSeen, now, offlineCap());
      S.lastSeen = now; S.clock = now;
      if (secs < 60) return null;
      var rep = flow(secs, offlineEff(), true);
      return rep;
    };
    core.offlineEff = offlineEff;

    // ---- hooks for the site's wallet (see the top of this file) ----
    core.setPerks = function (p) { p = p || {}; ['x2', 'auto', 'speed', 'storage', 'offline', 'lift'].forEach(function (k) { perks[k] = !!p[k]; }); emit({ k: 'perks' }); return perks; };
    core.addBoost = function (id, mult, seconds) {
      id = String(id || 'boost').slice(0, 40); mult = num(mult); seconds = num(seconds);
      if (!(mult > 0) || !(seconds > 0)) return false;
      var b = null; S.boosts.forEach(function (x) { if (x.id === id) b = x; });
      if (b && b.until > S.clock) b.until += seconds * 1000;
      else if (b) { b.until = S.clock + seconds * 1000; b.mult = Math.min(100, mult); }
      else S.boosts.push({ id: id, mult: Math.min(100, mult), until: S.clock + seconds * 1000 });
      emit({ k: 'boost', id: id });
      return true;
    };
    core.cashFor = function (seconds) {
      var inc = Math.max(core.income(), 0.5 + core.totalEarned() / 3000);
      return T.safe(inc * num(seconds));
    };
    core.grant = function (cash, why) {
      cash = T.safe(cash); if (!cash) return 0;
      var M = mineOf(S.cur); M.cash += cash;   // cash only: not earnings, not prestige valuation
      emit({ k: 'grant', cash: cash, why: String(why || '') });
      return cash;
    };
    core.skipTime = function (seconds) { var rep = flow(num(seconds), 1, false); emit({ k: 'skip', rep: rep }); return rep; };
    core.redeem = function (id, fn) {
      id = String(id || ''); if (!id || S.redeemed.indexOf(id) >= 0) return false;
      S.redeemed.push(id); if (S.redeemed.length > 200) S.redeemed = S.redeemed.slice(-200);
      if (typeof fn === 'function') fn(core);
      return true;
    };
    Object.defineProperty(core, 'redeemed', { get: function () { return S.redeemed.slice(); } });

    // ---- goals and achievements ----
    var GOAL_CHECK = {
      dig: function () { return S.stats.digs > 0; },
      lift: function () { return S.stats.trips > 0; },
      sell: function () { return S.stats.sold > 0; },
      up1: function () { return S.mines[0].shafts[0].L >= 2; },
      mgr1: function () { return !!S.mines[0].mgrs.s0; },
      mgrl: function () { return !!S.mines[0].mgrs.lift; },
      mgry: function () { return !!S.mines[0].mgrs.yard; },
      shaft2: function () { return S.mines[0].shafts.length >= 2; },
      lift10: function () { return S.mines[0].lift.L >= 10; },
      ability: function () { return S.stats.abilities > 0; },
      shaft3: function () { return S.mines[0].shafts.length >= 3; },
      research: function () { return S.stats.research > 0; },
      s1l25: function () { return S.mines[0].shafts[0].L >= 25; },
      yard25: function () { return S.mines[0].yard.L >= 25; },
      shaft5: function () { return S.mines[0].shafts.length >= 5; },
      canyon: function () { return S.mines[1].open; },
      smelter: function () { return S.mines[1].smelt.L >= 10; },
      shaft8: function () { return S.mines[0].shafts.length >= 8; },
      prestige: function () { return S.stats.prestiges > 0; },
      frost: function () { return S.mines[2].open; },
      shaft12: function () { return S.mines[0].shafts.length >= 12; },
      all: function () { return S.mines.every(function (M, m) { return M.shafts.length >= shaftCount(m); }); }
    };
    function checkGoals() {
      var guard = 0;
      while (S.goal < D.GOALS.length && guard++ < 30) {
        var g = D.GOALS[S.goal];
        if (!GOAL_CHECK[g.id] || !GOAL_CHECK[g.id]()) break;
        if (g.rp) addRP(g.rp);
        if (g.cash) earn(0, g.cash, false, true);
        emit({ k: 'goal', id: g.id, text: g.text });
        S.goal++;
      }
    }
    core.goal = function () { return S.goal < D.GOALS.length ? D.GOALS[S.goal] : null; };
    var ACH_CHECK = {
      first_cash: function () { return S.stats.sold > 0; },
      first_mgr: function () { return S.mines.some(function (M) { return Object.keys(M.mgrs).length > 0; }); },
      auto: function () { return S.mines.some(function (M, m) { return M.open && Object.keys(M.mgrs).length && M.shafts.every(function (_, i) { return M.mgrs['s' + i]; }) && M.mgrs.lift && M.mgrs.yard; }); },
      k1: function () { return S.mines.some(function (M) { return M.earned >= 1e3; }); },
      m1: function () { return S.mines.some(function (M) { return M.earned >= 1e6; }); },
      b1: function () { return S.mines.some(function (M) { return M.earned >= 1e9; }); },
      shaft5: function () { return S.mines.some(function (M) { return M.shafts.length >= 5; }); },
      shaft10: function () { return S.mines.some(function (M) { return M.shafts.length >= 10; }); },
      shaft15: function () { return S.mines[0].shafts.length >= 15; },
      lv100: function () { return S.mines.some(function (M) { return M.shafts.some(function (s) { return s.L >= 100; }); }); },
      lv200: function () { return S.mines.some(function (M) { return M.shafts.some(function (s) { return s.L >= 200; }); }); },
      region2: function () { return S.mines.filter(function (M) { return M.open; }).length >= 2; },
      region3: function () { return S.mines.every(function (M) { return M.open; }); },
      rare: function () { return S.mines.some(function (M) { return M.found > 0; }); },
      set: function () { return S.mines.some(function (M, m) { return (D.SPECIMENS[D.REGIONS[m].id] || []).every(function (n) { return M.spec[n]; }); }); },
      prestige: function () { return S.stats.prestiges > 0; },
      ability10: function () { return S.stats.abilities >= 10; },
      research10: function () { return S.stats.research >= 10; },
      bottleneck: function () { var r = core.rates(S.cur); var a = [r.mineT, r.liftT, r.yardT], mx = Math.max.apply(null, a), mn = Math.min.apply(null, a); return mn >= 5 && mn >= mx * 0.9; }
    };
    function checkAch() {
      D.ACH.forEach(function (a) {
        if (S.ach[a.id] || !ACH_CHECK[a.id] || !ACH_CHECK[a.id]()) return;
        S.ach[a.id] = true; addRP(a.rp); emit({ k: 'ach', id: a.id, name: a.name });
      });
    }
    core.check = function () { checkGoals(); checkAch(); };

    core.serialize = function () {
      var o = JSON.parse(JSON.stringify(S));
      delete o._chk; o.v = VERSION;
      o.mines.forEach(function (M) { delete M.win; delete M.winT; });
      return o;
    };
    core.reset = function () { var s = fresh(Date.now()); s.set = S.set; for (var k in S) delete S[k]; for (var k2 in s) S[k2] = s[k2]; };
    core.devCash = function (x) { var M = mineOf(S.cur); M.cash += T.safe(x); };
    return core;
  }

  var MLCore = { create: create, sanitize: sanitize, fresh: fresh, VERSION: VERSION, STEP: STEP, P0: P0, depth: depth,
    migrate: function (o, v) { return o; } };   // version 1 is the first; later versions add steps here
  if (typeof module !== 'undefined' && module.exports) module.exports = MLCore;
  else root.MLCore = MLCore;
})(typeof window !== 'undefined' ? window : globalThis);
