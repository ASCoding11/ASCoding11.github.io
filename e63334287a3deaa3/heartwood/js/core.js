/*
 * Heartwood: the economy and the forest, with no page and no three.js, so node can run it (test.js, the balance bot).
 *   const core = HW.makeCore()            (browser: after ../tycoon.js and data.js)
 *   const core = require('./core.js')()   (node)
 *
 * Everything is in core.S (plain JSON, saved as it is). core.step(dt) advances it by dt seconds; the page calls it on a
 * fixed 0.1 s step (Tycoon.stepper), so the money comes out the same at any frame rate. Drawing only reads S.
 *
 * THE FLOW in each region (all regions run at once; you look at one):
 *   trees grow -> lumberjacks walk to a ripe tree, fell it and carry its logs back to the FOREST PILE
 *   -> haulage vehicles carry loads from the pile to the sawmill YARD and the DEPOT. Routing is automatic by default:
 *      the mill yard is kept stocked with about 20 s of sawing and the rest goes on to be sold as logs; the player can
 *      switch to a fixed share (split) instead
 *   -> the sawmill turns 1 log into 2 planks: to the workshop BIN (kept stocked the same way, or the share fsplit), the rest to the depot
 *   -> the workshop turns 4 planks into 1 good -> the depot -> the yard sells it.
 * Every pile has a cap; when the next pile is full the department before it waits (a worker stands at the pile, a truck
 * waits to unload), so a slow department is visible as a growing pile. Nothing is created or lost between piles:
 * test.js checks logs in = logs everywhere + logs sold + logs sawn.
 * Sales capacity is in log LOADS a second: a log is 1 load, a plank 1/2, a good 2 (a good is 4 planks = 2 logs), so a
 * load is always one log's worth of wood however far it was processed; its value is 1x (log), 2x (planks) or 4x
 * (goods) the log price. The yard sells the most valuable loads first.
 *
 * MULTIPLIERS (each category counted once, multiplied together):
 *   department rate = p0 x h^(L-1) x 2^(milestones passed) x builds x Legacy x manager passive/ability x speed perk
 *   sale price      = species value x kind (1 a log, 1 a plank, 8 a good) x office x Legacy x Sales Director ability
 *                     x journal collections x achievements x x2 perk x paid boosts
 *
 * SHOP HOOKS (for a store built elsewhere; nothing here shows a store):
 *   setPerks({x2, auto, speed, storage, offline, tool})  not saved; set on each load. x2: sale revenue x2. auto: logs
 *       from trees you chop go straight to the yard/sawmill. speed: every crew, vehicle and machine 1.5x. storage: every
 *       cap x2. offline: offline at 100% and up to 48 h. tool: your own tool hits x2 (the gold axe).
 *   addBoost(id, mult, seconds)   a timed revenue boost (saved, ticks in real time and while away; same id extends).
 *   cashFor(seconds)              seconds x max(real income/s, 0.5 + lifetime earnings / 3000).
 *   grant(cash, why)              adds cash only (not to this run's earnings, so it never inflates Legacy).
 *   skipTime(seconds)             the offline calculation at 100%, credited, returns the summary.
 *   redeem(id, fn)                runs fn once per receipt id, ever (the last 200 ids are kept in the save).
 */
(function (root) {
  'use strict';
  var T = root.Tycoon || (typeof require === 'function' ? require('../../tycoon.js') : null);
  var D = (root.HW && root.HW.DATA) || (typeof require === 'function' ? require('./data.js') : null);
  var DT = 0.1;
  var KINDV = { logs: 1, planks: 1, goods: 8 };      // value of one item as a multiple of its species' log price
  var KINDU = { logs: 1, planks: 0.5, goods: 2 };    // loads (log-equivalents) per item
  var PILE = { x: 0, z: -7 }, DEPOT = { x: 9, z: 11 };
  var CREW_MS = [10, 25, 50, 100, 200, 400, 800];

  function rng(seed) { var a = seed >>> 0; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function sum(o) { var s = 0; for (var k in o) s += o[k]; return s; }
  function num(v, d) { return (typeof v === 'number' && isFinite(v) && v >= 0) ? v : d; }
  function regionDef(id) { for (var i = 0; i < D.REGIONS.length; i++) if (D.REGIONS[i].id === id) return D.REGIONS[i]; return null; }
  function deptDef(id) { for (var i = 0; i < D.DEPTS.length; i++) if (D.DEPTS[i].id === id) return D.DEPTS[i]; return null; }

  // tree spots for a region: fixed positions from a seed, nearest the forest pile first (the first ones are the base forest)
  var SPOTS = {};
  function spotsOf(rid) {
    if (SPOTS[rid]) return SPOTS[rid];
    var rd = regionDef(rid), giant = rd.twist === 'giants', r = rng(rid.length * 977 + rid.charCodeAt(0) * 31);
    var gap = giant ? 7.2 : 4.3, out = [], tries = 0, want = rd.spots + (giant ? 8 : 16);
    while (out.length < want && tries < 8000) {
      tries++;
      var x, z, west = r() < 0.22;
      if (west) { x = -31 + r() * 15; z = -12 + r() * 16; } else { x = (r() * 2 - 1) * (giant ? 33 : 27); z = -(giant ? 12 : 11) - r() * (giant ? 26 : 21); }
      if (Math.abs(x - PILE.x) < 5 && Math.abs(z - PILE.z) < 4) continue;
      var ok = true;
      for (var i = 0; i < out.length; i++) { var dx = out[i].x - x, dz = out[i].z - z; if (dx * dx + dz * dz < gap * gap) { ok = false; break; } }
      if (ok) out.push({ x: +x.toFixed(2), z: +z.toFixed(2), rot: r() * 6.283, d: 0 });
    }
    out.forEach(function (s) { s.d = Math.hypot(s.x - PILE.x, s.z - PILE.z); });
    out.sort(function (a, b) { return a.d - b.d; });
    SPOTS[rid] = out;
    return out;
  }

  function makeCore() {
    var core = { D: D, T: T, DT: DT, PILE: PILE, DEPOT: DEPOT, KINDV: KINDV, KINDU: KINDU, spotsOf: spotsOf, regionDef: regionDef, deptDef: deptDef };
    var S, ev = [], perks = { x2: false, auto: false, speed: false, storage: false, offline: false, tool: false };
    var rand = Math.random;
    core.ev = ev;
    core.setRandom = function (f) { rand = f; };

    // ------------------------------------------------------------------ state
    function newRegion(rid) {
      var rd = regionDef(rid), R = {
        open: true, lv: { forestry: 0, harvest: 0, transport: 0, sawmill: 0, factory: 0, sales: 1 },
        builds: {}, mgr: {}, ab: {}, trees: [], crew: [], veh: [], ground: [],
        pile: {}, yard: {}, bin: {}, depot: { logs: {}, planks: {}, goods: {} },
        split: 1, fsplit: 1, auto: true, flow: {}, rev: 0
      };
      var crewLv = S && S.lup ? (S.lup.crew || 0) * 5 : 0;
      if (crewLv) { R.lv.harvest += crewLv; R.lv.transport += crewLv; R.lv.sales += crewLv; }
      var sp = spotsOf(rid);
      for (var i = 0; i < sp.length; i++) {
        var s = pickSpecies(rd);
        // the first tree (nearest the camp) is always the region's easiest species, ready to cut
        R.trees.push({ s: i === 0 ? rd.species[0] : s, g: i < rd.spots ? 1 : 0.2 + 0.6 * ((i * 37) % 10) / 10, hp: 0, rare: '', c: 0 });
        R.trees[i].hp = D.SPECIES[R.trees[i].s].hp;
      }
      return R;
    }
    function fresh() {
      return {
        v: 1, cash: 0, run: 0, life: 0, legacy: 0, legacyEver: 0, prestiges: 0, lup: {},
        tool: 0, region: 'valley', regions: {}, acct: { hired: false, on: 0, cd: 0 },
        boosts: {}, seen: {}, ach: {}, obj: 0, stats: { felled: 0, chopped: 0, manual: 0, soldUnits: 0, contracts: 0, rares: 0, abilities: 0, builds: 0 },
        contracts: [], carry: {}, swing: 0, lastSeen: 0, redeemed: [], playTime: 0,
        set: { q: '', sfx: 0.8, mus: 0.45, sci: false }
      };
    }
    core.reset = function (keepLegacy) {
      var old = S;
      S = fresh();
      if (keepLegacy && old) {
        ['life', 'legacy', 'legacyEver', 'prestiges', 'lup', 'seen', 'ach', 'set', 'redeemed', 'boosts', 'playTime'].forEach(function (k) { S[k] = old[k]; });
        S.stats.contracts = old.stats.contracts; S.stats.rares = old.stats.rares;
        S.obj = old.obj; S.tool = Math.min(S.lup.tool || 0, 6);
      }
      S.regions.valley = newRegion('valley');
      core.S = S;
      newContracts();
      return S;
    };

    // load a saved object (anything: it is checked field by field, so a broken or edited save can't break the game)
    core.load = function (o) {
      var f = fresh();
      if (!o || typeof o !== 'object') { core.reset(false); return false; }
      ['cash', 'run', 'life', 'legacy', 'legacyEver', 'prestiges', 'tool', 'obj', 'lastSeen', 'swing', 'playTime'].forEach(function (k) { f[k] = num(o[k], f[k]); });
      f.tool = Math.min(Math.floor(f.tool), D.TOOLS.length - 1);
      f.obj = Math.floor(f.obj);
      ['lup', 'seen', 'ach', 'stats'].forEach(function (k) { if (o[k] && typeof o[k] === 'object') for (var j in o[k]) if (typeof o[k][j] === 'number' && isFinite(o[k][j]) && o[k][j] >= 0) f[k][j] = o[k][j]; });
      if (o.set && typeof o.set === 'object') { f.set.q = /^(low|medium|high)$/.test(o.set.q) ? o.set.q : ''; f.set.sfx = Math.min(1, num(o.set.sfx, 0.8)); f.set.mus = Math.min(1, num(o.set.mus, 0.45)); f.set.sci = !!o.set.sci; }
      if (o.acct) f.acct = { hired: !!o.acct.hired, on: num(o.acct.on, 0), cd: num(o.acct.cd, 0) };
      if (o.boosts && typeof o.boosts === 'object') for (var b in o.boosts) { var x = o.boosts[b]; if (x && num(x.t, 0) > 0 && num(x.mult, 0) > 0) f.boosts[b] = { mult: x.mult, t: x.t }; }
      if (Array.isArray(o.redeemed)) f.redeemed = o.redeemed.filter(function (s) { return typeof s === 'string'; }).slice(-200);
      if (o.carry) for (var c in o.carry) if (D.SPECIES[c]) f.carry[c] = num(o.carry[c], 0);
      f.region = regionDef(o.region) ? o.region : 'valley';
      S = f; core.S = S;
      var regs = o.regions && typeof o.regions === 'object' ? o.regions : {};
      D.REGIONS.forEach(function (rd) {
        var r = regs[rd.id];
        if (!r || !r.open) { if (rd.id === 'valley') S.regions.valley = newRegion('valley'); return; }
        S.regions[rd.id] = loadRegion(rd, r);
      });
      if (!S.regions[S.region]) S.region = 'valley';
      if (Array.isArray(o.contracts)) S.contracts = o.contracts.filter(function (k) { return k && D.SPECIES[k.sp] && KINDV[k.kind] && S.regions[k.region]; }).slice(0, 3).map(function (k) { return { client: String(k.client || '').slice(0, 40), kind: k.kind, sp: k.sp, region: k.region, need: Math.max(1, num(k.need, 10)), got: num(k.got, 0), reward: num(k.reward, 0) }; });
      if (S.contracts.length < 3) newContracts();
      return true;
    };
    function inv(o) { var r = {}; if (o && typeof o === 'object') for (var k in o) if (D.SPECIES[k]) { var v = num(o[k], 0); if (v > 0) r[k] = v; } return r; }
    function loadRegion(rd, r) {
      var R = newRegion(rd.id);
      for (var d in R.lv) R.lv[d] = Math.min(2000, Math.floor(num(r.lv && r.lv[d], R.lv[d])));
      if (R.lv.sales < 1) R.lv.sales = 1;
      if (r.builds) for (var b in r.builds) if (r.builds[b]) R.builds[b] = 1;
      if (r.mgr) for (var m in r.mgr) if (D.MANAGERS[m] && r.mgr[m]) R.mgr[m] = 1;
      if (r.ab) for (var a in r.ab) if (D.MANAGERS[a]) R.ab[a] = { on: num(r.ab[a].on, 0), cd: num(r.ab[a].cd, 0) };
      if (Array.isArray(r.trees)) r.trees.forEach(function (t, i) {
        if (!R.trees[i] || !t || !D.SPECIES[t.s]) return;
        R.trees[i] = { s: t.s, g: Math.min(1, num(t.g, 1)), hp: num(t.hp, D.SPECIES[t.s].hp), rare: t.rare === 'golden' || t.rare === 'ancient' ? t.rare : '', c: 0 };
      });
      R.pile = inv(r.pile); R.yard = inv(r.yard); R.bin = inv(r.bin);
      if (r.depot) { R.depot.logs = inv(r.depot.logs); R.depot.planks = inv(r.depot.planks); R.depot.goods = inv(r.depot.goods); }
      // logs being carried or hauled when the game was saved are put back on the pile, so none are lost
      (r.crew || []).forEach(function (w) { if (w && w.carry) addInv(R.pile, inv(w.carry)); });
      (r.veh || []).forEach(function (v) { if (v && v.load) addInv(R.pile, inv(v.load)); });
      (r.ground || []).forEach(function (g) { if (g && g.logs) R.ground.push({ i: Math.floor(num(g.i, 0)), logs: inv(g.logs), t: num(g.t, 0) }); });
      R.split = Math.min(1, num(r.split, 1)); R.fsplit = Math.min(1, num(r.fsplit, 1)); R.auto = r.auto !== false;
      return R;
    }
    core.save = function () { return S; };

    // ------------------------------------------------------------------ helpers on inventories
    function addInv(to, from, f) { f = f == null ? 1 : f; for (var k in from) { var v = from[k] * f; if (v > 0) to[k] = (to[k] || 0) + v; } }
    // take `amt` out of inventory o, each kind in proportion; returns what was taken
    function takeInv(o, amt) {
      var tot = sum(o), out = {};
      if (tot <= 0 || amt <= 0) return out;
      var f = Math.min(1, amt / tot);
      for (var k in o) { var v = o[k] * f; out[k] = v; o[k] -= v; if (o[k] < 1e-9) delete o[k]; }
      return out;
    }
    function units(dep) { return sum(dep.logs) + sum(dep.planks) * KINDU.planks + sum(dep.goods) * KINDU.goods; }
    core.sum = sum; core.units = units;

    // ------------------------------------------------------------------ numbers
    function ms(L) { return T.passed(L, D.MILESTONES); }
    function lvRate(L, h) { return L <= 0 ? 0 : Math.pow(h, L - 1) * Math.pow(2, ms(L)); }
    function abil(R, d) { var a = R.ab[d]; return a && a.on > 0 ? D.MANAGERS[d].mult : 1; }
    function speedPerk() { return perks.speed ? 1.5 : 1; }
    function capMult(R) { return (R.builds.yard ? 2 : 1) * (perks.storage ? 2 : 1); }

    core.tool = function () { return D.TOOLS[S.tool]; };
    core.toolDps = function (i) { var t = D.TOOLS[i == null ? S.tool : i]; return t.dmg / t.every; };
    core.playerDmg = function () { return D.TOOLS[S.tool].dmg * (perks.tool ? 2 : 1); };
    core.forestry = function (R) {
      var L = R.lv.forestry;
      var g = Math.pow(1.04, L) * Math.pow(2, ms(L)) * (R.builds.green ? 1.5 : 1) * Math.pow(1.2, S.lup.growth || 0) * abil(R, 'forestry');
      return { growth: g, yieldM: Math.pow(1.05, L) * Math.pow(1.1, S.lup.yield || 0) };
    };
    core.spotCount = function (rid) {
      var rd = regionDef(rid), R = S.regions[rid], step = rd.twist === 'giants' ? 2 : 4;
      return Math.min(spotsOf(rid).length, rd.spots + step * T.passed(R.lv.forestry, [10, 25, 50, 100]));
    };
    core.crewSize = function (R) { var L = R.lv.harvest; return L <= 0 ? 0 : Math.min(10, 1 + Math.floor(L / 5)) + (R.builds.bunk ? 1 : 0); };
    core.crewDps = function (R) { return core.toolDps() * D.CREW_DPS * lvRate(R.lv.harvest, 1.07) * abil(R, 'harvest') * (R.mgr.harvest ? 1.1 : 1) * speedPerk(); };
    core.walkSpeed = function (R) { return 2.4 * (1 + Math.min(3, 0.05 * Math.max(0, R.lv.harvest - 1))) * speedPerk(); };
    core.vehCount = function (R) { var L = R.lv.transport; return L <= 0 ? 0 : Math.min(4, 1 + T.passed(L, [25, 100, 400])); };
    core.vehCap = function (R) { return 4 * lvRate(R.lv.transport, 1.1); };
    core.tripTime = function (rid) {
      var R = S.regions[rid], rd = regionDef(rid);
      var sp = (R.builds.road ? 1.25 : 1) * (R.builds.gravel ? 1.5 : 1) * Math.pow(1.15, S.lup.haul || 0) * abil(R, 'transport') * (R.mgr.transport ? 1.1 : 1) * speedPerk();
      if (rd.twist === 'hills') sp *= R.builds.flume ? 2 / 1.6 : 1 / 1.6;
      return 8 / sp;
    };
    core.millRate = function (R) { return 1.0 * lvRate(R.lv.sawmill, 1.1) * abil(R, 'sawmill') * (R.mgr.sawmill ? 1.1 : 1) * speedPerk(); };
    core.factRate = function (R) { return 2.0 * lvRate(R.lv.factory, 1.1) * abil(R, 'factory') * (R.mgr.factory ? 1.25 : 1) * speedPerk(); };   // planks a second
    core.salesCap = function (R) { return 1.5 * lvRate(R.lv.sales, 1.1) * (R.builds.rail ? 2 : 1) * (R.mgr.sales ? 1.1 : 1) * speedPerk(); };
    core.collections = function () {
      var b = 1;
      D.REGIONS.forEach(function (rd) {
        if (rd.species.every(function (s) { return S.seen[s]; })) b += 0.02;
        if (rd.species.every(function (s) { return S.seen[s + ':golden']; })) b += 0.05;
        if (rd.species.every(function (s) { return S.seen[s + ':ancient']; })) b += 0.08;
      });
      return b;
    };
    core.paidMult = function () { var m = 1; for (var k in S.boosts) if (S.boosts[k].t > 0) m *= S.boosts[k].mult; return m; };
    core.priceMult = function (R) {
      return (R.builds.office ? 1.1 : 1) * Math.pow(1.1, S.lup.price || 0) * abil(R, 'sales') * core.collections() *
        (1 + 0.01 * Object.keys(S.ach).length) * (perks.x2 ? 2 : 1) * core.paidMult();
    };
    function cap(R, base, rate, secs) { return Math.max(base, rate * secs) * capMult(R); }
    core.caps = function (R) {
      var harvest = core.potential(R).harvest;
      return {
        pile: cap(R, 30, harvest, 120),
        yard: cap(R, 30, core.potential(R).transport, 120),
        bin: cap(R, 40, core.millRate(R) * 2, 120),
        depot: cap(R, 40, core.salesCap(R), 120)
      };
    };
    function avgSpecies(rd) {
      var w = 0, o = { hp: 0, yield: 0, grow: 0, value: 0, yg: 0 };
      rd.species.forEach(function (id) { var s = D.SPECIES[id]; w += s.w; o.hp += s.hp * s.w; o.yield += s.yield * s.w; o.grow += s.grow * s.w; o.value += s.value * s.w; o.yg += s.yield / s.grow * s.w; });
      for (var k in o) o[k] /= w;
      return o;
    }
    // what each department could move, in logs (loads) a second, if nothing else held it back
    core.potential = function (R, rid) {
      rid = rid || ridOf(R);
      var rd = regionDef(rid), a = avgSpecies(rd), f = core.forestry(R), n = core.spotCount(rid), sp = spotsOf(rid);
      var avgD = 0; for (var i = 0; i < n; i++) avgD += sp[i].d; avgD /= n || 1;
      var crew = core.crewSize(R), dps = core.crewDps(R), walk = avgD / core.walkSpeed(R);
      var cycle = (dps > 0 ? a.hp / dps : 1e9) + 2 * walk;
      var trip = core.tripTime(rid);
      return {
        forestry: n * a.yg * f.yieldM * f.growth,
        harvest: crew ? crew * a.yield * f.yieldM / cycle : 0,
        transport: core.vehCount(R) * core.vehCap(R) / (2 * trip + 3),
        sawmill: R.lv.sawmill ? core.millRate(R) : 0,
        factory: R.lv.factory ? core.factRate(R) / 2 : 0,
        sales: core.salesCap(R)
      };
    };
    function ridOf(R) { for (var k in S.regions) if (S.regions[k] === R) return k; return 'valley'; }
    core.ridOf = ridOf;
    // the department holding the flow back: the smallest capacity for the share of the flow that passes through it
    core.bottleneck = function (rid) {
      var R = S.regions[rid], p = core.potential(R, rid), best = null, bv = Infinity;
      var auto = R.auto, share = { forestry: 1, harvest: 1, transport: 1, sawmill: R.lv.sawmill ? (auto ? 1 : R.split) : 0, factory: R.lv.sawmill && R.lv.factory ? (auto ? 1 : R.split * R.fsplit) : 0, sales: 1 };
      if (!R.lv.harvest) return 'harvest';
      if (!R.lv.transport) return 'transport';
      for (var d in share) { if (share[d] <= 0) continue; var v = p[d] / share[d]; if (v < bv) { bv = v; best = d; } }
      return best;
    };

    // ------------------------------------------------------------------ the forest
    function pickSpecies(rd) {
      var tot = 0, i; for (i = 0; i < rd.species.length; i++) tot += D.SPECIES[rd.species[i]].w;
      var r = rand() * tot;
      for (i = 0; i < rd.species.length; i++) { r -= D.SPECIES[rd.species[i]].w; if (r <= 0) return rd.species[i]; }
      return rd.species[0];
    }
    function regrow(rd, t) {
      t.s = pickSpecies(rd); t.g = 0; t.hp = D.SPECIES[t.s].hp; t.c = 0; t.rare = '';
      for (var i = D.RARE.length - 1; i >= 0; i--) if (rand() < 1 / D.RARE[i].odds) { t.rare = D.RARE[i].id; break; }
    }
    core.cuttable = function (t) { return t.g >= 1 && D.SPECIES[t.s].tier <= S.tool + 1; };
    // fell tree i: returns its logs. who: 'crew' or 'player'
    function fell(rid, i, who) {
      var R = S.regions[rid], rd = regionDef(rid), t = R.trees[i], sp = D.SPECIES[t.s], f = core.forestry(R);
      var logs = {}; logs[t.s] = sp.yield * f.yieldM;
      S.stats.felled++;
      var first = !S.seen[t.s]; S.seen[t.s] = 1;
      var rare = t.rare, bonus = 0;
      if (rare) {
        var rr = D.RARE.filter(function (x) { return x.id === rare; })[0];
        bonus = logs[t.s] * sp.value * rr.mult * core.priceMult(R);
        earn(R, bonus); S.stats.rares++; S.seen[t.s + ':' + rare] = 1;
      }
      ev.push({ e: 'fell', rid: rid, i: i, s: t.s, who: who, rare: rare, bonus: bonus, first: first });
      // ownership of the crew worker that was on it ends
      // a lumberjack walking to (or cutting) a tree the player just felled turns round, empty-handed
      if (t.c && who === 'player') { var w = R.crew[t.c - 1]; if (w && w.ti === i && (w.st === 'walk' || w.st === 'chop')) { w.t = w.st === 'walk' ? Math.max(0, w.dur - w.t) : 0; if (w.st === 'chop') w.t = 0; w.st = 'back'; w.carry = null; } }
      regrow(rd, t);
      return logs;
    }
    function earn(R, cash, sale) { cash = T.safe(cash); S.cash += cash; S.run += cash; S.life += cash; R.rev += cash; if (sale) revNow += cash; }

    // the player's swing: does nothing while the tool is still coming round (so clicking fast doesn't cut faster)
    core.strike = function (i) {
      var rid = S.region, R = S.regions[rid], t = R.trees[i];
      if (S.swing > 0 || !t || i >= core.spotCount(rid) || t.g < 1) return null;
      if (D.SPECIES[t.s].tier > S.tool + 1) return { blocked: true, need: D.SPECIES[t.s].tier - 1 };
      S.swing = D.TOOLS[S.tool].every;
      t.hp -= core.playerDmg(); S.stats.chopped++;
      var res = { hit: true, left: Math.max(0, t.hp / D.SPECIES[t.s].hp) };
      if (t.hp <= 0) {
        var logs = fell(rid, i, 'player'); S.stats.manual++;
        res.felled = true; res.logs = logs;
        if (perks.auto) { routeIn(R, logs); res.auto = true; }
        else R.ground.push({ i: i, logs: logs, t: 0 });
      }
      return res;
    };
    // pick up logs from a pile on the ground (up to the carry limit); returns how many
    core.carryCap = function () { return 4 + 2 * S.tool; };
    core.carried = function () { return sum(S.carry); };
    core.pickup = function (gi) {
      var R = S.regions[S.region], g = R.ground[gi];
      if (!g) return 0;
      var room = core.carryCap() - sum(S.carry); if (room <= 0) return 0;
      var got = takeInv(g.logs, room); addInv(S.carry, got);
      if (sum(g.logs) < 1e-6) R.ground.splice(gi, 1);
      return sum(got);
    };
    // drop what you carry at the yard (the stand): always taken, it sells at the yard's pace
    core.deliver = function () {
      var R = S.regions[S.region], n = sum(S.carry);
      if (n <= 0) return 0;
      addInv(R.depot.logs, S.carry); S.carry = {};
      ev.push({ e: 'deliver', n: n });
      return n;
    };
    // logs that skip the haul (the auto-collect perk): to the sawmill yard by the split, the rest to the depot
    function routeIn(R, logs) {
      var toMill = millShare(R, sum(logs), core.caps(R));
      if (toMill > 0) addInv(R.yard, logs, toMill);
      if (toMill < 1) addInv(R.depot.logs, logs, 1 - toMill);
    }
    // the share of `amt` logs that goes to the sawmill yard: auto keeps ~20 s of sawing waiting, manual uses the split
    function millShare(R, amt, caps) {
      if (!R.lv.sawmill || amt <= 0) return 0;
      if (!R.auto) return R.split;
      var want = Math.min(caps.yard, core.millRate(R) * 20 + 4) - sum(R.yard);
      return Math.max(0, Math.min(1, want / amt));
    }
    function binShare(R, planks, caps) {
      if (!R.lv.factory || planks <= 0) return 0;
      if (!R.auto) return R.fsplit;
      var want = Math.min(caps.bin, core.factRate(R) * 20 + 8) - sum(R.bin);
      return Math.max(0, Math.min(1, want / planks));
    }

    // ------------------------------------------------------------------ the step
    var revNow = 0, revHist = [], revAcc = 0, revT = 0, flowAcc = {}, offlineMode = false;
    function managed(R, d) { return !offlineMode || !!R.mgr[d]; }

    function stepRegion(rid, dt) {
      var R = S.regions[rid], rd = regionDef(rid), n = core.spotCount(rid), sp = spotsOf(rid), f = core.forestry(R);
      var caps = core.caps(R), fl = R.flow;
      // growth: every spot in use grows back on its own (planters only speed it up), so the forest never runs out
      for (var i = 0; i < n; i++) {
        var t = R.trees[i];
        if (t.g < 1) { t.g = Math.min(1, t.g + dt * f.growth / D.SPECIES[t.s].grow); if (t.g >= 1) t.hp = D.SPECIES[t.s].hp; }
      }
      // logs you felled and left: after 25 s a crew stacks them on the pile
      for (i = R.ground.length - 1; i >= 0; i--) {
        var g = R.ground[i]; g.t += dt;
        if (g.t > 25 && R.lv.harvest > 0 && managed(R, 'harvest')) {
          var room0 = caps.pile - sum(R.pile); if (room0 <= 0) continue;
          addInv(R.pile, takeInv(g.logs, room0));
          if (sum(g.logs) < 1e-6) R.ground.splice(i, 1);
        }
      }
      // lumberjacks
      var want = core.crewSize(R);
      while (R.crew.length < want) R.crew.push({ st: 'idle', t: 0, dur: 0, ti: -1, carry: null });
      while (R.crew.length > want) { var gone = R.crew.pop(); if (gone.ti >= 0 && R.trees[gone.ti]) R.trees[gone.ti].c = 0; if (gone.carry) addInv(R.pile, gone.carry); }
      if (managed(R, 'harvest')) {
        var dps = core.crewDps(R), spd = core.walkSpeed(R);
        R.crew.forEach(function (w, wi) {
          if (w.st === 'idle') {
            var best = -1, bd = Infinity;
            for (var j = 0; j < n; j++) { var tj = R.trees[j]; if (!tj.c && core.cuttable(tj) && sp[j].d < bd) { bd = sp[j].d; best = j; } }
            if (best >= 0) { w.ti = best; R.trees[best].c = wi + 1; w.st = 'walk'; w.t = 0; w.dur = sp[best].d / spd; }
            return;
          }
          w.t += dt;
          if (w.st === 'walk') { if (w.t >= w.dur) { w.st = 'chop'; w.t = 0; } }
          else if (w.st === 'chop') {
            var tw = R.trees[w.ti];
            if (!tw || tw.c !== wi + 1 || tw.g < 1) { w.st = 'back'; w.t = 0; w.dur = sp[w.ti] ? sp[w.ti].d / spd : 1; w.carry = null; return; }
            tw.hp -= dps * dt;
            if (tw.hp <= 0) { w.carry = fell(rid, w.ti, 'crew'); w.st = 'back'; w.t = 0; w.dur = sp[w.ti].d / spd; }
          } else if (w.st === 'back') {
            if (w.t >= w.dur) { w.st = 'stack'; w.t = 0; }
          } else if (w.st === 'stack') {
            if (!w.carry) { w.st = 'idle'; w.ti = -1; return; }
            var room = caps.pile - sum(R.pile);
            if (room > 0) { var moved = takeInv(w.carry, room); addInv(R.pile, moved); fl.harvest = (fl.harvest || 0) + sum(moved); }
            if (sum(w.carry) < 1e-6) { w.carry = null; w.st = 'idle'; w.ti = -1; }
          }
        });
      }
      // haulage
      var nv = core.vehCount(R);
      while (R.veh.length < nv) R.veh.push({ st: 'load', t: 0, dur: 0, load: {} });
      if (managed(R, 'transport')) {
        var vcap = core.vehCap(R), trip = core.tripTime(rid);
        R.veh.forEach(function (v) {
          v.t += dt;
          if (v.st === 'load') {
            var have = sum(R.pile);
            if (v.t >= 1.5 && (have >= vcap || (v.t >= 3 && have > 0))) { v.load = takeInv(R.pile, vcap); v.st = 'go'; v.t = 0; v.dur = trip; }
          } else if (v.st === 'go') { if (v.t >= v.dur) { v.st = 'drop'; v.t = 0; } }
          else if (v.st === 'drop') {
            var load = sum(v.load);
            if (load > 1e-9) {
              var toMill = millShare(R, load, caps);
              var a = load * toMill, b = load - a;
              var ra = Math.max(0, caps.yard - sum(R.yard)), rb = Math.max(0, caps.depot - units(R.depot));
              var k = Math.min(1, a > 0 ? ra / a : 1, b > 0 ? rb / b : 1);
              if (k > 0) {
                var part = takeInv(v.load, load * k);
                addInv(R.yard, part, toMill); addInv(R.depot.logs, part, 1 - toMill);
                fl.transport = (fl.transport || 0) + load * k;
              }
            }
            if (sum(v.load) < 1e-6 && v.t >= 1.5) { v.load = {}; v.st = 'ret'; v.t = 0; v.dur = trip; }
          } else if (v.st === 'ret') { if (v.t >= v.dur) { v.st = 'load'; v.t = 0; } }
        });
      }
      // sawmill: 1 log -> 2 planks
      if (R.lv.sawmill && managed(R, 'sawmill')) {
        var amt = Math.min(core.millRate(R) * dt, sum(R.yard));
        if (amt > 0) {
          var fs = binShare(R, 2 * amt, caps);
          var pBin = 2 * amt * fs, pDep = 2 * amt - pBin;
          var roomBin = Math.max(0, caps.bin - sum(R.bin)), roomDep = Math.max(0, caps.depot - units(R.depot));
          var k2 = Math.min(1, pBin > 0 ? roomBin / pBin : 1, pDep > 0 ? roomDep / (pDep * KINDU.planks) : 1);
          if (k2 > 0) {
            var logs = takeInv(R.yard, amt * k2);
            addInv(R.bin, logs, 2 * fs); addInv(R.depot.planks, logs, 2 * (1 - fs));
            fl.sawmill = (fl.sawmill || 0) + amt * k2;
            S.stats.sawn = (S.stats.sawn || 0) + amt * k2;
          }
        }
      }
      // workshop: 4 planks -> 1 good
      if (R.lv.factory && managed(R, 'factory')) {
        var pl = Math.min(core.factRate(R) * dt, sum(R.bin));
        if (pl > 0) {
          var roomG = Math.max(0, caps.depot - units(R.depot));
          var k3 = Math.min(1, roomG / (pl / 4 * KINDU.goods));
          if (k3 > 0) { var used = takeInv(R.bin, pl * k3); addInv(R.depot.goods, used, 0.25); fl.factory = (fl.factory || 0) + pl * k3 / 2; }
        }
      }
      // the yard sells the most valuable loads first
      if (managed(R, 'sales')) {
        var budget = core.salesCap(R) * dt, pm = core.priceMult(R);
        var order = rd.species.slice().sort(function (x, y) { return D.SPECIES[y].value - D.SPECIES[x].value; });
        ['goods', 'planks', 'logs'].forEach(function (kind) {
          if (budget <= 0) return;
          order.concat(otherSpecies(R.depot[kind], order)).forEach(function (s) {
            var have = R.depot[kind][s] || 0; if (have <= 0 || budget <= 0) return;
            var q = Math.min(have, budget / KINDU[kind]);
            R.depot[kind][s] = have - q; if (R.depot[kind][s] < 1e-9) delete R.depot[kind][s];
            budget -= q * KINDU[kind];
            S.stats.soldUnits += q * KINDU[kind];
            fl.sales = (fl.sales || 0) + q * KINDU[kind];
            earn(R, q * KINDV[kind] * D.SPECIES[s].value * pm, true);
            contractProgress(rid, kind, s, q);
          });
        });
      }
    }
    function otherSpecies(o, order) { var r = []; for (var k in o) if (order.indexOf(k) < 0) r.push(k); return r; }

    core.step = function (dt) {
      dt = dt || DT;
      S.swing = Math.max(0, S.swing - dt);
      tickTimers(dt);
      for (var rid in S.regions) stepRegion(rid, dt);
      // income: real cash earned, over the last 15 seconds
      revAcc += revNow; revNow = 0; revT += dt;
      if (revT >= 1) { revHist.push(revAcc / revT); if (revHist.length > 15) revHist.shift(); revAcc = 0; revT = 0; for (var r in S.regions) { var R = S.regions[r]; R.flowH = R.flowH || []; R.flowH.push(R.flow); if (R.flowH.length > 15) R.flowH.shift(); R.flow = {}; } }
      if (!offlineMode) { S.playTime += dt; checkProgress(); }
    };
    function tickTimers(dt) {
      for (var k in S.boosts) { S.boosts[k].t -= dt; if (S.boosts[k].t <= 0) { delete S.boosts[k]; ev.push({ e: 'boostEnd', id: k }); } }
      for (var rid in S.regions) { var ab = S.regions[rid].ab; for (var d in ab) { ab[d].on = Math.max(0, ab[d].on - dt); ab[d].cd = Math.max(0, ab[d].cd - dt); } }
      S.acct.on = Math.max(0, S.acct.on - dt); S.acct.cd = Math.max(0, S.acct.cd - dt);
    }
    core.income = function () { if (!revHist.length) return 0; var s = 0; revHist.forEach(function (v) { s += v; }); return s / revHist.length; };
    // actual flow of a department over the last 15 s, a second
    core.actual = function (rid, d) { var R = S.regions[rid], h = R.flowH || [], s = 0; h.forEach(function (f) { s += f[d] || 0; }); return h.length ? s / h.length : 0; };

    // ------------------------------------------------------------------ buying
    function discount() { return Math.pow(1 - 0.04, S.lup.thrift || 0) * (S.acct.on > 0 ? D.ACCOUNTANT.mult : 1); }
    core.discount = discount;
    function c0Of(rid, d) { return deptDef(d).c0 * regionDef(rid).mult * discount(); }
    // levels a buy button (mode 1/10/25/100/'next'/'max') buys now, and what they cost
    core.quote = function (rid, d, mode) {
      var R = S.regions[rid], def = deptDef(d), L = R.lv[d], c0 = c0Of(rid, d), room = 2000 - L;
      var n;
      if (mode === 'max') n = Math.max(1, T.maxBuy(c0, def.g, L + 1, S.cash, room));
      else n = T.qty(mode, c0, def.g, L, S.cash, 2000, D.MILESTONES);
      if (n <= 0) return { n: 0, cost: Infinity };
      return { n: n, cost: T.bulk(c0, def.g, L + 1, n) };
    };
    core.locked = function (rid, d) {
      var R = S.regions[rid];
      if (d === 'sawmill' && !R.lv.sawmill && R.lv.transport < 5) return 'Haulage level 5 first';
      if (d === 'factory' && !R.lv.factory && R.lv.sawmill < 10) return 'Sawmill level 10 first';
      if (d === 'forestry' && !R.lv.forestry && !R.lv.harvest) return 'Hire a lumberjack first';
      return '';
    };
    core.buy = function (rid, d, mode) {
      var R = S.regions[rid]; if (!R || core.locked(rid, d)) return false;
      var q = core.quote(rid, d, mode);
      if (!(q.n > 0) || !(q.cost <= S.cash + 1e-9)) return false;
      var before = R.lv[d];
      S.cash = Math.max(0, S.cash - q.cost);
      R.lv[d] += q.n;
      var crossed = T.passed(R.lv[d], D.MILESTONES) - T.passed(before, D.MILESTONES);
      ev.push({ e: 'buy', rid: rid, d: d, from: before, to: R.lv[d], milestone: crossed > 0, first: before === 0 });
      return true;
    };
    core.buildCost = function (rid, b) { var def = buildDef(b); return def ? def.cost * regionDef(rid).mult : Infinity; };
    function buildDef(b) { if (b === 'flume') return D.FLUME; for (var i = 0; i < D.BUILDS.length; i++) if (D.BUILDS[i].id === b) return D.BUILDS[i]; return null; }
    core.buildDef = buildDef;
    core.builds = function (rid) { var l = D.BUILDS.slice(); if (regionDef(rid).twist === 'hills') l.splice(3, 0, D.FLUME); return l; };
    core.buildNeed = function (rid, b) {
      var R = S.regions[rid], n = buildDef(b).need;
      if (!n) return '';
      if (n.build && !R.builds[n.build]) return 'Build the ' + buildDef(n.build).name.toLowerCase() + ' first';
      if (n.dept && R.lv[n.dept] < n.level) return deptDef(n.dept).name + ' level ' + n.level + ' first';
      return '';
    };
    core.build = function (rid, b) {
      var R = S.regions[rid], c = core.buildCost(rid, b);
      if (!R || R.builds[b] || core.buildNeed(rid, b) || !(c <= S.cash)) return false;
      S.cash -= c; R.builds[b] = 1; S.stats.builds++;
      ev.push({ e: 'build', rid: rid, b: b });
      return true;
    };
    core.toolCost = function (i) { var shed = false; for (var r in S.regions) if (S.regions[r].builds.shed) shed = true; return D.TOOLS[i].cost * (shed ? 0.9 : 1); };
    core.buyTool = function () {
      var i = S.tool + 1; if (i >= D.TOOLS.length) return false;
      var c = core.toolCost(i); if (!(c <= S.cash)) return false;
      S.cash -= c; S.tool = i; ev.push({ e: 'tool', i: i }); return true;
    };
    core.mgrCost = function (rid, d) { return D.MANAGERS[d].cost * regionDef(rid).mult; };
    core.hire = function (rid, d) {
      var R = S.regions[rid], c = core.mgrCost(rid, d);
      if (!R || R.mgr[d] || !R.lv[d] || !(c <= S.cash)) return false;
      S.cash -= c; R.mgr[d] = 1; R.ab[d] = { on: 0, cd: 0 }; ev.push({ e: 'hire', rid: rid, d: d }); return true;
    };
    core.hireAccountant = function () { if (S.acct.hired || !(D.ACCOUNTANT.cost <= S.cash)) return false; S.cash -= D.ACCOUNTANT.cost; S.acct.hired = true; ev.push({ e: 'hire', d: 'acct' }); return true; };
    function abilityLen(dur) { return dur * (1 + 0.25 * (S.lup.chiefs || 0)); }
    core.useAbility = function (rid, d) {
      if (d === 'acct') { if (!S.acct.hired || S.acct.cd > 0) return false; S.acct.on = abilityLen(D.ACCOUNTANT.dur); S.acct.cd = D.ACCOUNTANT.cd; S.stats.abilities++; ev.push({ e: 'ability', d: d }); return true; }
      var R = S.regions[rid], a = R && R.ab[d];
      if (!R || !R.mgr[d] || !a || a.cd > 0) return false;
      a.on = abilityLen(D.MANAGERS[d].dur); a.cd = D.MANAGERS[d].cd; S.stats.abilities++;
      ev.push({ e: 'ability', rid: rid, d: d }); return true;
    };
    core.setSplit = function (rid, which, v) { var R = S.regions[rid]; v = Math.max(0, Math.min(1, +v || 0)); R.auto = false; if (which === 'fsplit') R.fsplit = v; else R.split = v; };
    core.setAuto = function (rid, on) { S.regions[rid].auto = !!on; };
    core.regionCost = function (rid) { return regionDef(rid).cost; };
    core.regionNeed = function (rid) {
      if (rid === 'amber' && !(S.regions.valley && S.regions.valley.lv.sawmill)) return 'Build a sawmill in Pinewood Valley first';
      if (rid === 'giant' && !S.regions.amber) return 'Open Amberfall Hills first';
      if (rid === 'giant' && !(S.regions.amber.lv.factory || S.regions.valley.lv.factory)) return 'Open a workshop first';
      return '';
    };
    core.openRegion = function (rid) {
      if (S.regions[rid] || core.regionNeed(rid) || !(core.regionCost(rid) <= S.cash)) return false;
      S.cash -= core.regionCost(rid); S.regions[rid] = newRegion(rid); S.region = rid;
      ev.push({ e: 'region', rid: rid }); return true;
    };
    core.goto = function (rid) { if (!S.regions[rid]) return false; S.region = rid; S.carry = S.carry || {}; return true; };

    // ------------------------------------------------------------------ contracts
    function newContracts() {
      while (S.contracts.length < 3) S.contracts.push(makeContract(S.region));
    }
    function makeContract(rid) {
      var R = S.regions[rid] || S.regions.valley, rd = regionDef(rid), kinds = ['logs'];
      if (R.lv.sawmill) kinds.push('planks', 'planks');
      if (R.lv.factory) kinds.push('goods', 'goods');
      var kind = kinds[Math.floor(rand() * kinds.length)];
      var avail = rd.species.filter(function (s) { return D.SPECIES[s].tier <= S.tool + 1; });
      var sp = (avail.length ? avail : rd.species)[Math.floor(rand() * (avail.length || rd.species.length))];
      var pot = core.potential(R, rid), flow = Math.min(pot.sales, Math.max(0.25, Math.min(pot.harvest, pot.transport || pot.harvest)));
      var per = flow / KINDU[kind];
      var need = Math.max(kind === 'goods' ? 5 : 12, per * (90 + rand() * 150));
      var mag = Math.pow(10, Math.floor(Math.log10(need)) - 1); need = Math.ceil(need / mag / 5) * 5 * mag;
      var used = S.contracts.map(function (c) { return c.client; });
      var cl = D.CLIENTS.filter(function (c) { return used.indexOf(c) < 0; });
      return { client: cl[Math.floor(rand() * cl.length)] || D.CLIENTS[0], kind: kind, sp: sp, region: rid, need: need, got: 0,
        reward: need * KINDV[kind] * D.SPECIES[sp].value * D.CONTRACT_REWARD };
    }
    function contractProgress(rid, kind, s, q) {
      for (var i = 0; i < S.contracts.length; i++) {
        var c = S.contracts[i];
        if (c.region !== rid || c.kind !== kind || c.sp !== s) continue;
        c.got = Math.min(c.need, c.got + q);
        if (c.got >= c.need - 1e-6) {
          earn(S.regions[rid], c.reward); S.stats.contracts++;
          ev.push({ e: 'contract', c: c });
          S.contracts.splice(i, 1); S.contracts.push(makeContract(S.region)); i--;
        }
      }
    }
    core.swapContract = function (i) { if (!S.contracts[i] || (S.swapAt || 0) > S.playTime) return false; S.contracts[i] = makeContract(S.region); S.swapAt = S.playTime + 90; return true; };

    // ------------------------------------------------------------------ objectives and achievements
    function anyR(f) { for (var r in S.regions) if (f(S.regions[r])) return true; return false; }
    var OBJ = [
      ['Chop down the pine tree by the cabin', function () { return S.stats.manual >= 1; }, 2],
      ['Take the logs to the yard and sell them', function () { return S.run > 0; }, 3],
      ['Buy the Reinforced axe', function () { return S.tool >= 1; }, 0],
      ['Hire a lumberjack', function () { return anyR(function (R) { return R.lv.harvest >= 1; }); }, 0],
      ['Hire a hauler with a wheelbarrow', function () { return anyR(function (R) { return R.lv.transport >= 1; }); }, 10],
      ['Upgrade the Lumber yard to level 5', function () { return anyR(function (R) { return R.lv.sales >= 5; }); }, 20],
      ['Plant faster: start Forestry', function () { return anyR(function (R) { return R.lv.forestry >= 1; }); }, 30],
      ['Build the storage yard', function () { return anyR(function (R) { return R.builds.yard; }); }, 50],
      ['Lumberjacks to level 10: a second lumberjack joins', function () { return anyR(function (R) { return R.lv.harvest >= 10; }); }, 100],
      ['Hire your first manager', function () { return anyR(function (R) { return Object.keys(R.mgr).length > 0; }); }, 150],
      ['Use a manager’s ability', function () { return S.stats.abilities >= 1; }, 100],
      ['Build the sawmill', function () { return anyR(function (R) { return R.lv.sawmill >= 1; }); }, 300],
      ['Finish a contract', function () { return S.stats.contracts >= 1; }, 400],
      ['Sawmill to level 10', function () { return anyR(function (R) { return R.lv.sawmill >= 10; }); }, 1500],
      ['Open the workshop', function () { return anyR(function (R) { return R.lv.factory >= 1; }); }, 5000],
      ['Open Amberfall Hills', function () { return !!S.regions.amber; }, 10000],
      ['Find a rare tree', function () { return S.stats.rares >= 1; }, 20000],
      ['Earn $1M this run', function () { return S.run >= 1e6; }, 0],
      ['Restructure the company for Legacy points', function () { return S.prestiges >= 1; }, 0],
      ['Open Giantwood Reach', function () { return !!S.regions.giant; }, 0],
      ['Fill every page of the journal', function () { return journalCount() >= journalTotal(); }, 0]
    ];
    core.OBJ = OBJ;
    core.objective = function () { return OBJ[S.obj] ? OBJ[S.obj][0] : ''; };
    var ACH = [
      ['first', 'First sale', 'Sell your first log', function () { return S.life > 0; }],
      ['crew', 'Employer', 'Hire your first lumberjack', function () { return anyR(function (R) { return R.lv.harvest > 0; }); }],
      ['auto', 'Runs itself', 'Have lumberjacks, haulage and a manager in one region', function () { return anyR(function (R) { return R.lv.harvest && R.lv.transport && Object.keys(R.mgr).length; }); }],
      ['k1', 'Four figures', 'Earn $1,000', function () { return S.life >= 1e3; }],
      ['mill', 'Planks!', 'Build a sawmill', function () { return anyR(function (R) { return R.lv.sawmill > 0; }); }],
      ['saw', 'Chainsaw', 'Buy a chainsaw', function () { return S.tool >= 4; }],
      ['rig', 'Heavy metal', 'Buy a harvester', function () { return S.tool >= 7; }],
      ['m1', 'Millionaire', 'Earn $1M', function () { return S.life >= 1e6; }],
      ['b1', 'Timber baron', 'Earn $1B', function () { return S.life >= 1e9; }],
      ['amber', 'Over the hill', 'Open a second region', function () { return Object.keys(S.regions).length >= 2; }],
      ['rare', 'Lucky strike', 'Fell a rare tree', function () { return S.stats.rares >= 1; }],
      ['ancient', 'Old soul', 'Fell an Ancient tree', function () { return Object.keys(S.seen).some(function (k) { return /:ancient$/.test(k); }); }],
      ['set', 'Field guide', 'Find every species in a region', function () { return D.REGIONS.some(function (rd) { return rd.species.every(function (s) { return S.seen[s]; }); }); }],
      ['c10', 'Reliable', 'Finish 10 contracts', function () { return S.stats.contracts >= 10; }],
      ['fifty', 'Well run', 'Get any department to level 50', function () { return anyR(function (R) { for (var d in R.lv) if (R.lv[d] >= 50) return true; return false; }); }],
      ['hundred', 'Industrial', 'Get any department to level 100', function () { return anyR(function (R) { for (var d in R.lv) if (R.lv[d] >= 100) return true; return false; }); }],
      ['allmgr', 'Full board', 'Hire all six managers in one region', function () { return anyR(function (R) { return Object.keys(R.mgr).length >= 6; }); }],
      ['legacy', 'Legacy', 'Restructure the company once', function () { return S.prestiges >= 1; }],
      ['felled1k', 'A thousand trees', 'Fell 1,000 trees', function () { return S.stats.felled >= 1000; }],
      ['giant', 'Among giants', 'Open Giantwood Reach', function () { return !!S.regions.giant; }]
    ];
    core.ACH = ACH;
    function checkProgress() {
      var guard = 0;
      while (OBJ[S.obj] && OBJ[S.obj][1]() && guard++ < 30) {
        var reward = OBJ[S.obj][2] * Math.max(1, regionDef(S.region).mult);
        if (reward) { S.cash += reward; }
        ev.push({ e: 'objective', text: OBJ[S.obj][0], reward: reward });
        S.obj++;
      }
      for (var i = 0; i < ACH.length; i++) if (!S.ach[ACH[i][0]] && ACH[i][3]()) { S.ach[ACH[i][0]] = 1; ev.push({ e: 'ach', a: ACH[i] }); }
    }
    function journalTotal() { var n = 0; D.REGIONS.forEach(function (rd) { n += rd.species.length * (1 + D.RARE.length); }); return n; }
    function journalCount() { var n = 0; for (var k in S.seen) n++; return n; }
    core.journalTotal = journalTotal; core.journalCount = journalCount;

    // ------------------------------------------------------------------ Legacy
    core.legacyGain = function () { return T.prestige(S.run, D.LEGACY_UNIT); };
    core.canLegacy = function () { return core.legacyGain() >= 10; };
    core.legacy = function () {
      var g = core.legacyGain(); if (g < 10) return false;
      var keepLegacy = S.legacy + g, ever = S.legacyEver + g, pr = S.prestiges + 1;
      core.reset(true);
      S.legacy = keepLegacy; S.legacyEver = ever; S.prestiges = pr;
      ev.push({ e: 'legacy', g: g });
      return g;
    };
    core.lupCost = function (id) { var d = D.LEGACY.filter(function (x) { return x.id === id; })[0], l = S.lup[id] || 0; return l >= d.max ? Infinity : Math.ceil(d.cost * Math.pow(d.g, l)); };
    core.buyLegacy = function (id) {
      var c = core.lupCost(id); if (!(c <= S.legacy)) return false;
      S.legacy -= c; S.lup[id] = (S.lup[id] || 0) + 1;
      if (id === 'tool') S.tool = Math.max(S.tool, Math.min(S.lup.tool, 6));
      ev.push({ e: 'lup', id: id }); return true;
    };

    // ------------------------------------------------------------------ away from the game
    // Offline: only departments with a manager keep working (and trees keep growing). The first part (up to 15 min) is
    // simulated for real at 0.25 s steps, with every cap and pile as in play; the rest is paid at the rate the yard
    // was earning over the last 5 simulated minutes (the steady state), and timed boosts are counted only for the
    // seconds they still had. Then x efficiency. Inventories end as the simulated part left them.
    core.offlineEff = function () { return perks.offline ? 1 : Math.min(1, D.OFFLINE.eff + 0.1 * (S.lup.offline || 0)); };
    core.offlineCap = function () { return perks.offline ? 172800 : D.OFFLINE.cap; };
    function away(seconds, eff) {
      seconds = Math.max(0, seconds);
      var simT = Math.min(seconds, 900), step = 0.25, total = 0, tail = 0, tailBase = 0, steps = Math.round(simT / step);
      var byR = {}, cashBefore = S.cash, runB = S.run, lifeB = S.life;
      for (var rid in S.regions) S.regions[rid].rev = 0;
      offlineMode = true;
      var rh = revHist.slice(), k;
      try {
        for (var i = 0; i < steps; i++) {
          var before = S.cash, pm = core.paidMult();
          core.step(step);
          var got = S.cash - before; total += got;
          if (i >= steps - 1200) { tail += got; tailBase += got / pm; }
        }
      } finally { offlineMode = false; revHist = rh; revAcc = 0; revT = 0; }
      for (rid in S.regions) byR[rid] = S.regions[rid].rev;
      // undo the simulated cash; it is paid below at the offline efficiency
      S.cash = cashBefore; S.run = runB; S.life = lifeB;
      var rest = seconds - simT, tailLen = Math.min(simT, 300);
      var baseRate = tailLen > 0 ? tailBase / tailLen : 0, extra = 0;
      if (rest > 0) {
        // piecewise over the boosts still running after the simulated part
        var ends = [0, rest], live = [];
        for (k in S.boosts) { live.push(S.boosts[k]); ends.push(Math.min(rest, S.boosts[k].t + 0)); }
        ends.sort(function (a, b) { return a - b; });
        for (i = 1; i < ends.length; i++) {
          var a = ends[i - 1], b = ends[i]; if (b <= a) continue;
          var m = 1; live.forEach(function (x) { if (x.t > a) m *= x.mult; });
          extra += baseRate * m * (b - a);
        }
        // the boosts and timers run down for the rest of the time too
        tickTimers(rest);
      }
      var gross = total + extra, paid = T.safe(gross * eff);
      var scale = total > 0 ? gross / total : 0, parts = [];
      for (rid in byR) if (byR[rid] > 0 || extra > 0) parts.push({ rid: rid, name: regionDef(rid).name, gross: total > 0 ? byR[rid] * scale : 0 });
      S.cash += paid; S.run += paid; S.life += paid;
      return { away: seconds, gross: gross, eff: eff, paid: paid, parts: parts };
    }
    // pay offline earnings for the time since lastSeen, exactly once (lastSeen moves to now before anything else)
    core.offline = function (now) {
      var secs = T.away(S.lastSeen, now, core.offlineCap());
      S.lastSeen = now;
      if (secs < 60) return null;
      var r = away(secs, core.offlineEff());
      ev.push({ e: 'offline', r: r });
      return r;
    };
    core.touch = function (now) { S.lastSeen = now; };

    // ------------------------------------------------------------------ shop hooks
    core.setPerks = function (p) { p = p || {}; for (var k in perks) perks[k] = !!p[k]; return perks; };
    core.perks = perks;
    core.addBoost = function (id, mult, seconds) {
      id = String(id); mult = +mult; seconds = +seconds;
      if (!(mult > 0) || !(seconds > 0) || !isFinite(mult) || !isFinite(seconds)) return false;
      var b = S.boosts[id];
      if (b) { b.t += seconds; b.mult = mult; } else S.boosts[id] = { mult: mult, t: seconds };
      ev.push({ e: 'boost', id: id }); return true;
    };
    core.cashFor = function (seconds) { return T.safe(seconds) * Math.max(core.income(), 0.5 + S.life / 3000); };
    core.grant = function (cash, why) { cash = T.safe(cash); S.cash += cash; ev.push({ e: 'grant', cash: cash, why: why || '' }); return cash; };
    core.skipTime = function (seconds) { var r = away(T.safe(seconds), 1); ev.push({ e: 'skip', r: r }); return r; };
    core.redeem = function (id, fn) {
      id = String(id);
      if (S.redeemed.indexOf(id) >= 0) return false;
      S.redeemed.push(id); if (S.redeemed.length > 200) S.redeemed.splice(0, S.redeemed.length - 200);
      if (fn) fn();
      return true;
    };
    core.dev = function (cash) { S.cash += T.safe(cash); };
    core.reset(false);
    return core;
  }

  // older saves: version 0 (a test build before Tycoon.store) kept money in `money`; core.load checks everything else
  function migrate(o, from) {
    if (from < 1 && o && typeof o.money === 'number' && o.cash == null) o.cash = o.money;
    return o;
  }
  makeCore.migrate = migrate;
  if (typeof module !== 'undefined' && module.exports) module.exports = makeCore;
  else { root.HW = root.HW || {}; root.HW.makeCore = makeCore; }
})(typeof window !== 'undefined' ? window : globalThis);
