/* Idle Garage Tycoon: the business, with no page and no three.js, so node can run it (test.js and the balance bot).
     const core = GH.makeCore(savedObjectOrNull)     in the page (window.GH, after ../tycoon.js and data.js)
     const { makeCore } = require('./core.js')       in node
   core.S is the whole saved state (plain JSON). core.step(dt) runs the business for dt seconds; the page calls it on
   a fixed 0.1 s step (Tycoon.stepper) so the money is the same at any frame rate, and draws what S says.

   THE FLOW. Customers arrive (rate from advertising, the sign, parking, reputation) and wait in the queue (as many as
   the waiting area and parking hold; more simply drive past). A free bay takes the first in the queue. A bay with a
   mechanic (mechanics fill bays from the first) works by itself; any other bay waits for the player, who works it
   by holding E (core.work). Mechanics' takings go into the cash register (S.till), which the player empties by
   stepping on it (core.collect); the player's own jobs pay into their hand (S.cash). Car sales closed by a
   salesperson, the wash tunnel, the gallery and the parts works pay into the register too.
   Service pay = job pay x reputation level x pricing upgrade x Founder service x VIP x perk x2 x boosts.
   Each category is applied once, in payMult(); the 2x perk and paid boosts are their own categories.

   THE RUSH (D.COMBO, D.LUCKY, D.GIFT): cars you finish yourself back to back build a combo that multiplies their pay;
   now and then a golden "lucky" customer pays several times the job plus a tip; gift boxes drop on the lot (the page
   draws core.gift at L.GIFTS[core.gift.spot]) and pay out when walked into (core.openGift). None of it runs while away.

   HOOKS for the site wallet (no shop here; the site sets these): setPerks({x2, auto, speed, vip, offline, car, mega,
   crew1, crew2, crew3}) (not saved, set on every load; mega: another x2 on service and sales pay; crew1-3: each lets
   one more of every helper be hired past the normal max, core.crewExtra()), addBoost(id, mult, seconds) (saved, real-time expiry), cashFor(seconds), grant(cash),
   skipTime(seconds), redeem(id, fn) with redeemed (saved, last 200). See README.

   HELPERS (D.STAFF): every one is bought, the first of most on a pad and the rest in the Staff panel, each dearer than
   the last; training (core.train) makes a role faster. Each role has a normal max from the buildings (core.staffBase), and
   the Extra Hands passes add one each to every role that is open (core.staffCap); mechanics past the number of bays
   are assistants who make the staffed bays work +25% faster each (core.mechAssist). Mechanics work bays, the cashier empties the register, the
   valet cuts the gap between cars in a bay, the detailer adds a bonus per finished car, restorers work (and with
   Auto-restore, run) the restoration bay, salespeople close sales, the foreman wakes slackers and buys from his own pot, filled with a share of
   cash on the cheapest upgrade or training. SLACKING (D.SLACK): now and then a helper stops working until the player
   walks up (core.wake) or the foreman gets there; it is runtime only (not saved) and never happens while away or in
   skipTime, so offline pay is the normal rate. */
(function (root) {
  'use strict';
  var T = root.Tycoon || (typeof require !== 'undefined' ? require('../../tycoon.js') : null);
  var D = (root.GH && root.GH.DATA) || (typeof require !== 'undefined' ? require('./data.js') : null);

  var Daily = root.TycoonJobs || (typeof require !== 'undefined' ? require('../../tycoon-jobs.js') : null), Jobs = root.GHJobs || (typeof require !== 'undefined' ? require('./jobs.js') : null);
  var Barn = root.GHBarn || (typeof require !== 'undefined' ? require('./barn.js') : null);

  var byId = function (list) { var o = {}; list.forEach(function (x) { o[x.id] = x; }); return o; };
  var CAR = byId(D.CARS), JOB = byId(D.JOBS), PAD = byId(D.PADS.concat(D.CUP)), STAFF = byId(D.STAFF), UPG = byId(D.UPGRADES);
  var RACE = byId(D.RACES), CON = byId(D.CONTRACTS), FOUND = byId(D.FOUNDER), DIV = byId(D.DIVISIONS);
  var VERSION = 1;
  var MS1 = D.MILESTONES.map(function (m) { return m + 1; });
  var num = function (n, d) { return (typeof n === 'number' && isFinite(n) && n >= 0) ? n : (d || 0); };
  var LOOKS = { paint: 0, finish: 0, wheels: 0, tint: 0, stripe: 0, spoiler: 0, engine: 0, brakes: 0, tires: 0 };

  function fresh() {
    return {
      v: VERSION, cash: 0, till: 0, life: 0, cycle: 0, rep: 0, fp: 0, fpUp: {}, built: {}, staff: { mechanic: 0, cashier: 0, valet: 0, detailer: 0, restorer: 0, sales: 0, foreman: 0, factory: 0 }, lv: {}, auto: { foreman: false, asked: 0, budget: 1, resto: true, pot: 0 },   // pot: what he has put aside (D.FOREMAN); asked: the player said how the foreman may spend (core.foreAsk); until then he spends nothing
     
      up: {}, cars: [{ uid: 1, id: 'kettle', c: Object.assign({}, LOOKS, { paint: -1 }), gal: false }], stock: [], seen: { kettle: 1 },
      resto: null, cust: [], buyers: [], kits: 0, washT: 0, shipT: 30, kitT: 0, arriveT: 0, buyT: 10, uidN: 10, time: 0, handW: D.HAND.wholeMax,
      plans: {},   // buildings of earlier companies: D.PLANS
      carP: {},    // what the first of a dear car costs, set when its building opens: D.CAR_MIN
      stats: { serve: 0, restore: 0, sell: 0, race: 0, custom: 0, contracts: 0, collect: 0, prestige: 0, drove: 0, gifts: 0, lucky: 0, woke: 0 },
      races: {}, contracts: { offer: [], active: [], done: {} }, obj: 0, objV: 5, steps: 0, ach: {}, achP: 0, boosts: {}, redeemed: [], gifts: {},
      lastSeen: 0, cycleN: 0, fpAll: 0, cups: 0, fpOff: 0, oldRun: 0, midRun: 0, bal: D.BAL, flow: [0, 0, 0],
      jobs: null,  // today's three jobs (../tycoon-jobs.js); null = new today
      barn: null   // the wrecks you rebuild by hand (js/barn.js); null = the barn is still shut
    };
  }

  function sanitize(o) {
    var S = fresh();
    if (!o || typeof o !== 'object') return S;
    ['cash', 'till', 'life', 'cycle', 'rep', 'fp', 'kits', 'washT', 'shipT', 'kitT', 'arriveT', 'buyT', 'time', 'lastSeen', 'cycleN'].forEach(function (k) { S[k] = num(o[k], S[k]); });
    S.uidN = Math.max(10, num(o.uidN, 10)); S.obj = Math.min(Math.max(D.OBJECTIVES.length, D.OBJ_WAS), Math.floor(num(o.obj)));
    // the third mechanic moved from place 17 to 29 (Dec 2026): a save that counted in the old order keeps its objective
    if (num(o.objV) < 2 && S.obj > 17 && S.obj <= 29) S.obj--;
    if (num(o.objV) < 3 && S.obj > 31 && S.obj <= 35) S.obj++;   // founding moved up from after the pavilion to after level 5
    if (num(o.objV) < 4) S.obj += (S.obj > 28 ? 1 : 0) + (S.obj > 32 ? 1 : 0) + (S.obj > 34 ? 1 : 0);   // 3, 6 and 9 cars came in at three places
    if (num(o.objV) < 5 && S.obj > 7) S.obj++;   // the first upgrade came in at place 7 (a save that stood there gets it, done already if it has one)
    S.steps = Math.min(D.CAR_STEPS.length, Math.floor(num(o.steps)));   // how many of those have paid
    S.achP = Math.floor(num(o.achP));
    if (o.built) for (var k in o.built) if (PAD[k] && k !== D.CUP.id && o.built[k]) S.built[k] = 1;
    if (o.carP) for (k in o.carP) if (CAR[k] && CAR[k].own && num(o.carP[k]) > CAR[k].own) S.carP[k] = num(o.carP[k]);
    if (o.plans) for (k in o.plans) if (PAD[k] && o.plans[k]) S.plans[k] = 1;
    if (o.staff) for (k in S.staff) S.staff[k] = Math.floor(num(o.staff[k]));
    if (o.up) for (k in o.up) if (UPG[k]) S.up[k] = Math.min(UPG[k].max, Math.floor(num(o.up[k])));
    if (o.lv) for (k in o.lv) if (STAFF[k] && num(o.lv[k]) >= 1) S.lv[k] = Math.min(D.TRAIN.max, Math.floor(num(o.lv[k])));
    if (o.auto && typeof o.auto === 'object') { S.auto.resto = o.auto.resto !== false; S.auto.budget = Math.max(0, Math.min(D.FOREMAN.budgets.length - 1, Math.floor(num(o.auto.budget, 1))));
      // a save from before he asked: whoever had switched him off or picked another budget has answered already, the rest are asked once
      S.auto.asked = o.auto.asked === undefined ? (o.auto.foreman === false || S.auto.budget !== 1 ? 1 : 0) : o.auto.asked ? 1 : 0;
      S.auto.foreman = !!S.auto.asked && o.auto.foreman !== false; S.auto.pot = Math.max(0, num(o.auto.pot)); }
    // a helper already on the books (an older save) counts as its hire pad bought
    D.PADS.forEach(function (p) { if (p.hire && S.staff[p.hire] >= (p.n || 1)) S.built[p.id] = 1; });
    if (o.fpUp) for (k in o.fpUp) if (FOUND[k]) S.fpUp[k] = Math.min(FOUND[k].max, Math.floor(num(o.fpUp[k])));
    // every Founder Point ever earned (it sets the income bonus). A save from before this was kept: the points in
    // hand plus what the Founder upgrades it owns cost.
    var spentFp = 0; for (k in S.fpUp) spentFp += FOUND[k].base * S.fpUp[k] * (S.fpUp[k] + 1) / 2;
    S.fpAll = Math.max(num(o.fpAll), S.fp + spentFp - S.achP);
    S.cups = Math.floor(num(o.cups));
    if (Array.isArray(o.flow)) S.flow = [num(o.flow[0]), num(o.flow[1]), Math.min(1, num(o.flow[2]))];
    // THE LONGER GAME (bal 2, December 2026). A save from before it keeps every Founder Point it holds, can found with the
    // points it had waiting (fpOff makes up the difference, one way or the other), and its company keeps the old prices and
    // the old division pay (oldRun; old and oldNeed in data.js) until it founds the next one.
    if (num(o.bal) >= 2) { S.fpOff = typeof o.fpOff === 'number' && isFinite(o.fpOff) ? o.fpOff : 0; S.oldRun = o.oldRun ? 1 : 0; }
    else { S.fpOff = S.fpAll + 10 * Math.pow(S.cycle / 1e6, D.FOUND_OLD) - pointsAt(S.life); S.oldRun = 1; }
    S.midRun = num(o.bal) === 2 ? 1 : num(o.bal) === 3 ? (o.midRun ? 1 : 2) : num(o.bal) === 4 ? ([1, 2].indexOf(o.midRun) >= 0 ? o.midRun : 3) : [1, 2, 3].indexOf(o.midRun) >= 0 ? o.midRun : 0;   // (1: mid, 2: last in data.js: the last buildings keep the price they had when this company began; 3: only the Grand Cups do)
    var uids = {};
    function car(c) {
      if (!c || !CAR[c.id] || CAR[c.id].perk) return null;
      var uid = Math.floor(num(c.uid)); if (!uid || uids[uid]) uid = ++S.uidN; uids[uid] = 1; S.uidN = Math.max(S.uidN, uid);
      var cc = Object.assign({}, LOOKS, { paint: -1 });
      if (c.c) for (var k in LOOKS) { var v = c.c[k]; if (typeof v === 'number' && isFinite(v)) cc[k] = Math.floor(v); }
      ['engine', 'brakes', 'tires'].forEach(function (k) { cc[k] = Math.max(0, Math.min(3, cc[k])); });
      var out = { uid: uid, id: c.id, c: cc, gal: !!c.gal };
      if (c.won || CAR[c.id].barn) out.won = 1; if (c.h) out.h = 1;
      if (CAR[c.id].barn && c.c) cc.seat = Math.min(D.BARN.seats.length - 1, Math.floor(num(c.c.seat)));   // the seat you sewed
      return out;
    }
    if (Array.isArray(o.cars)) { S.cars = []; o.cars.forEach(function (c) { var x = car(c); if (x) S.cars.push(x); }); }
    if (!S.cars.some(function (c) { return c.id === 'kettle'; })) S.cars.unshift({ uid: ++S.uidN, id: 'kettle', c: Object.assign({}, LOOKS, { paint: -1 }), gal: false });
    if (Array.isArray(o.stock)) o.stock.forEach(function (c) { var x = car(c); if (x && !CAR[x.id].starter) S.stock.push(x); });
    if (o.seen) for (k in o.seen) if (CAR[k]) S.seen[k] = 1;
    if (o.resto && CAR[o.resto.id]) S.resto = { id: o.resto.id, uid: Math.floor(num(o.resto.uid)) || ++S.uidN, stage: Math.min(D.RESTORE.length, Math.floor(num(o.resto.stage))), work: num(o.resto.work), paid: !!o.resto.paid, own: o.resto.own ? 1 : 0, help: o.resto.help === 0 ? 0 : 1, base: num(o.resto.base) };
    if (Array.isArray(o.cust)) o.cust.forEach(function (c) { if (c && JOB[c.job]) S.cust.push({ id: Math.floor(num(c.id)) || ++S.uidN, job: c.job, vip: !!c.vip, st: ['arrive', 'wait', 'bay', 'pay', 'leave'].indexOf(c.st) >= 0 ? c.st : 'wait', t: num(c.t), bay: c.bay == null ? -1 : Math.floor(c.bay), work: num(c.work), model: CAR[c.model] ? c.model : 'sprig', col: typeof c.col === 'string' ? c.col.slice(0, 9) : '#888', by: c.by === 'me' ? 'me' : 'staff', lucky: !!c.lucky }); });
    if (o.stats) for (k in S.stats) S.stats[k] = Math.floor(num(o.stats[k]));
    if (o.races) for (k in o.races) if (RACE[k] && o.races[k]) { var r = o.races[k]; S.races[k] = { best: num(r.best), medal: Math.min(3, Math.floor(num(r.medal))), ghost: Array.isArray(r.ghost) ? r.ghost.filter(function (n) { return typeof n === 'number' && isFinite(n); }).slice(0, 6000) : null }; }
    if (o.contracts) {
      if (Array.isArray(o.contracts.offer)) S.contracts.offer = o.contracts.offer.filter(function (id) { return CON[id]; }).slice(0, 3);
      if (Array.isArray(o.contracts.active)) S.contracts.active = o.contracts.active.filter(function (a) { return a && CON[a.id]; }).slice(0, 3).map(function (a) { var x = { id: a.id, n: Math.floor(num(a.n)) }; if (num(a.m) > 0) x.m = Math.floor(a.m); if (num(a.g) > 0) x.g = Math.floor(a.g); return x; });
      if (num(o.contracts.rest) > 0) S.contracts.rest = Math.min(D.CON_REST, num(o.contracts.rest));   // seconds until new offers come in
      if (o.contracts.done) for (k in o.contracts.done) if (CON[k]) S.contracts.done[k] = Math.floor(num(o.contracts.done[k]));
    }
    if (o.ach) for (k in o.ach) if (o.ach[k]) S.ach[k] = 1;
    if (o.gifts) for (k in o.gifts) if (o.gifts[k]) S.gifts[k] = 1;
    if (o.boosts) for (k in o.boosts) { var b = o.boosts[k]; if (b && num(b.mult) > 0 && num(b.until) > 0) S.boosts[String(k).slice(0, 40)] = { mult: Math.min(100, b.mult), until: b.until }; }
    if (Array.isArray(o.redeemed)) S.redeemed = o.redeemed.filter(function (x) { return typeof x === 'string'; }).slice(-200);
    if (o.set && typeof o.set === 'object') S.set = JSON.parse(JSON.stringify(o.set));
    ['sfx', 'music'].forEach(function (k) { if (S.set && S.set[k] != null) S.set[k] = Math.max(0, Math.min(1, +S.set[k] || 0)); });
    if (o.handW != null) S.handW = Math.min(D.HAND.wholeMax, num(o.handW));
    S.jobs = Daily.clean(o.jobs); S.barn = Barn.clean(o.barn);
    return S;
  }

  // Founder Points for this much earned in all, and the other way round
  function pointsAt(e) { return 10 * Math.pow(Math.max(0, e) / 1e6, D.FOUND_POW); }
  function lifeFor(p) { return p > 0 ? 1e6 * Math.pow(p / 10, 1 / D.FOUND_POW) : 0; }

  function migrate(o, v) { return o; }   // version 1 is the first; later versions add steps here

  function makeCore(saved, opts) {
    opts = opts || {};
    var S = sanitize(saved);
    var core = { S: S, D: D, T: T, ev: [], perks: { x2: false, auto: false, speed: false, vip: false, offline: false, car: false, mega: false, crew1: false, crew2: false, crew3: false }, rate: 0 };
    var now = opts.now || function () { return Date.now(); };
    core.now = now;
    var rnd = opts.random || Math.random;
    var srcSum = {}, srcRate = {}, srcW = 0;   // income by source: this second's sum, a slow average a second, and how much of that average is filled in (0 to 1), so the Business panel is right soon after a load
    var flow0 = 0, flow1 = 0;                // this second's lumpy income without its multipliers (core.steadyRate)
    var win = [], winT = 0, winSum = 0, svcSum = 0, svc = 0;    // income per second over the last minute of business time
    var offAcc = null;                       // while running offline time: where its money went
    core.mine = '';                          // where the player is working by hand, set by the page every frame (js/jobs.js)
    function yours(where, on) { return atHand(where) || !offAcc && core.jobs.yours(where, on); }
    /* WORK BY HAND (D.HAND). What a second of your own work is worth: a share of what the shop earns a second, so it never fades to
       nothing beside the big buildings. handSecs turns a claim (seconds worked, and the walk) into seconds paid: never more of them than
       have really gone by since the last pay, so faster tools or two jobs at once cannot run away with it. It is income of its own
       ('hand'): out of the averages it is sized by, or it would grow by itself. */
    var handW = '', handAt = -1e9, handPaid = 0, restoSecs = 0;   // where you stand, when you last did something there, up to when your time is paid
    function atHand(where) { return !offAcc && core.mine === where && S.time - handAt < D.HAND.idle; }   // the crew steps back there
    function handSecs(claim) { var s = Math.max(0, Math.min(claim, S.time - handPaid)); handPaid = S.time; return s; }
    core.handRate = function () { return core.steadyRate() * core.boostMult(tnow()); };
    core.wholePrize = function () { return S.handW * core.handRate(); };   // what restoring a car from start to end by yourself pays now
    function stepHand(dt) {
      S.handW = Math.min(D.HAND.wholeMax, S.handW + dt * D.HAND.wholeMax / D.HAND.wholeIn);   // also while you are away
      if (offAcc) return;
      if (core.mine !== handW) { handW = core.mine; handAt = S.time; return; }
      var none = handW === 'show' ? !S.buyers.length : /^bay:/.test(handW) && !S.cust.some(function (c) { return c.st === 'bay' && 'bay:' + c.bay === handW; });
      if (none && S.time - handAt < D.HAND.idle) handAt = S.time;   // no car or no buyer there yet: that is waiting, not idling
    }
    function emit(e) { core.ev.push(e); if (core.ev.length > 200) core.ev.shift(); }

    // ---------- what's built, and the numbers that follow from it
    var has = core.has = function (id) { return !!S.built[id]; };
    function fpl(id) { return S.fpUp[id] || 0; }
    function upMult(id) { var L = S.up[id] || 0, u = UPG[id]; return (1 + u.per * L) * Math.pow(2, T.passed(L, D.MILESTONES)); }
    core.upMult = upMult;
    core.repLevel = function () { var l = 1; for (var i = 1; i < D.REP_LEVELS.length; i++) if (S.rep >= D.REP_LEVELS[i]) l = i + 1; return l; };
    core.bays = function () { return 1 + (has('bay2') ? 1 : 0) + (has('expand') ? 1 : 0) + (has('bay4') ? 1 : 0) + (has('bay6') ? 2 : 0); };
    core.queueCap = function () { return 2 + (has('wait') ? 3 : 0) + (has('parking') ? 3 : 0) + (has('expand') ? 2 : 0) + (has('lounge') ? 3 : 0) + (has('coast') ? 4 : 0); };
    core.displays = function () { return (has('show') ? 2 : 0) + (has('lot') ? 4 : 0) + (has('glass') ? 4 : 0) + (has('hypershow') ? 4 : 0); };
    core.gallerySpots = function () { return (has('gallery') ? 6 : 0) + (has('tower') ? 6 : 0); };
    core.workMult = function () { return (has('tools') ? 1.25 : 1) * (has('lift') ? 1.3 : 1) * upMult('gear') * (1 + 0.1 * fpl('hands')); };
    core.staffMult = function () { return (has('hq') ? 1.25 : 1) * (core.perks.speed ? 1.5 : 1) * (1 + 0.1 * fpl('hands')); };
    core.arrivalRate = function () {   // customers a second
      var l = core.repLevel();
      return (1 / 5) * (has('sign') ? 1.4 : 1) * (has('parking') ? 1.3 : 1) * (has('coast') ? 1.5 : 1) * upMult('ads') * (1 + 0.12 * (l - 1));
    };
    core.boostMult = function (t) { var m = 1, tt = t == null ? now() : t; for (var k in S.boosts) if (S.boosts[k].until > tt) m *= S.boosts[k].mult; return m; };
    var clock = null;   // a virtual clock while running offline time
    function tnow() { return clock == null ? now() : clock; }
    core.payMult = function (vip) {
      return Math.pow(1.25, core.repLevel() - 1) * upMult('pricing') * (1 + 0.15 * fpl('service')) * (vip ? 2.5 : 1) * core.perkMult() * core.boostMult(tnow()) * core.legacyMult() * core.barn.mult() * core.carMult();
    };
    // Founder Points ever earned: each adds D.LEGACY to all income, for good (spending them does not lower it)
    core.legacyMult = function (extra) { return (1 + D.LEGACY * (S.fpAll + (extra || 0))) * (1 + D.CUP.per * S.cups); };   // and every Grand Cup
    // the passes: 2x Profits and Mega Profits, and the flat part of the others (D.PERK), so each of them pays at every stage
    core.perkMult = function () {
      var p = core.perks, m = (p.x2 ? 2 : 1) * (p.mega ? 2 : 1);
      if (p.auto) m *= D.PERK.auto; if (p.speed) m *= D.PERK.speed; if (p.vip) m *= D.PERK.vip;
      return m * Math.pow(D.PERK.hands, core.crewExtra());
    };
    core.saleMult = function () { return (has('hq') ? 1.1 : 1) * core.perkMult() * core.boostMult(tnow()) * core.legacyMult() * core.barn.mult() * core.carMult(); };
    // your collection: every different car after the Kettle adds D.CAR_BONUS to all income, and those on show in the gallery add more
    core.carMult = function () { return 1 + D.CAR_BONUS * Math.max(0, core.distinctOwned() - 1) + core.showBonus(); };
    core.repMult = function () { return 1 + 0.1 * fpl('repute'); };
    function listPrice(id) { var p = PAD[id]; return S.oldRun && p.old || S.midRun === 1 && p.mid || (S.midRun === 1 || S.midRun === 2) && p.last || p.cost; }   // (a company from before December 2026 keeps its prices)
    core.cupCost = function () {
      var u = D.CUP, w = u.was, n = S.cups, now = n < u.first.length ? u.first[n] : u.cost * Math.pow(u.g, n - u.first.length);
      return Math.round(S.midRun ? Math.min(now, (S.midRun === 1 ? w.mid : S.midRun === 2 ? w.last : w.cost) * Math.pow(w.g, n)) : now);   // (a company begun under the old prices never pays more than they were)
    };
    core.padCost = function (id) { return id === D.CUP.id ? core.cupCost() : Math.round(listPrice(id) * (1 - 0.05 * fpl('build')) * (S.plans[id] ? D.PLANS : 1)); };

    // ---------- helpers: training, and slacking (runtime only: a reload wakes everyone)
    core.trainLevel = function (role) { return S.lv[role] || 0; };
    core.trainMult = function (role) { var L = S.lv[role] || 0; return (1 + D.TRAIN.per * L) * Math.pow(2, T.passed(L, D.TRAIN.milestones)); };
    core.trainAdds = function (role) { var L = S.lv[role] || 0, at = function (l) { return (1 + D.TRAIN.per * l) * Math.pow(2, T.passed(l, D.TRAIN.milestones)); }; return Math.round((at(L + 1) / at(L) - 1) * 100); };   // what the next level adds, in percent
    core.trainCost = function (role) { return Math.round(STAFF[role].train * Math.pow(D.TRAIN.g, S.lv[role] || 0)); };
    core.train = function (role) {
      if (!STAFF[role] || !(cnt(role) > 0)) return { ok: false, why: 'Hire one first' };
      if ((S.lv[role] || 0) >= D.TRAIN.max) return { ok: false, why: 'Maxed' };
      if (!spend(core.trainCost(role))) return { ok: false, why: 'Not enough cash' };
      S.lv[role] = (S.lv[role] || 0) + 1; emit({ t: 'train', role: role, lvl: S.lv[role] }); return { ok: true };
    };
    var SLACKY = { mechanic: 1, cashier: 1, valet: 1, detailer: 1, restorer: 1, sales: 1 };
    // every helper at work now: { key: 'mechanic:0', role, i }. Mechanics count only while they have a bay.
    core.helpers = function () {
      var out = [];
      D.STAFF.forEach(function (st) {
        var n = st.id === 'mechanic' ? Math.min(cnt('mechanic'), core.bays()) : cnt(st.id);
        if (st.id === 'restorer' && !has('resto')) n = 0;
        if (st.id === 'sales' && !has('show')) n = 0;
        if (st.id === 'factory' && !has('parts')) n = 0;
        for (var i = 0; i < n; i++) out.push({ key: st.id + ':' + i, role: st.id, i: i });
      });
      return out;
    };
    var slack = {}, slackNext = {}, burst = {};
    core.slacking = function (key) { return !!slack[key]; };
    core.burstLeft = function (key) { return Math.max(0, burst[key] || 0); };
    function hm(key) { return slack[key] ? 0 : (burst[key] > 0 ? D.SLACK.burstMult : 1); }   // a helper's work factor now
    core.helperMult = hm;
    function roleWork(role, n) { var s = 0; for (var i = 0; i < n; i++) s += hm(role + ':' + i); return s; }   // helpers' summed work
    function slackGap() { return (D.SLACK.min + rnd() * (D.SLACK.max - D.SLACK.min)) * (has('breakroom') ? D.SLACK.room : 1) * (core.perks.speed ? 2 : 1); }
    core.slackers = function () {
      var out = []; for (var k in slack) { var p = k.split(':'); out.push({ key: k, role: p[0], i: +p[1], kind: slack[k].kind, t: slack[k].t }); } return out;
    };
    core.wake = function (key, by) {
      if (!slack[key]) return false;
      delete slack[key]; slackNext[key] = slackGap();
      if (by !== 'foreman') { burst[key] = D.SLACK.burst; S.stats.woke = (S.stats.woke || 0) + 1; }
      emit({ t: 'woke', key: key, by: by || 'player' });
      return true;
    };
    var firstSlack = true;
    function stepSlack(dt) {
      if (offAcc) return;
      var live = {}, room = has('breakroom');
      if (goalIs('wake') && !core.slackers().length) { var hk = core.helpers().filter(function (h) { return SLACKY[h.role]; })[0]; if (hk) slackNext[hk.key] = Math.min(slackNext[hk.key] == null ? 1e9 : slackNext[hk.key], D.GIFT.goal); }
      core.helpers().forEach(function (h) {
        var k = h.key; live[k] = 1;
        if (burst[k] > 0) burst[k] -= dt;
        if (!SLACKY[h.role]) return;
        var sl = slack[k];
        if (sl) {
          sl.t += dt;
          if (sl.t >= sl.max) { delete slack[k]; slackNext[k] = slackGap(); emit({ t: 'slackEnd', key: k }); }
          else if (cnt('foreman') > 0 && sl.t >= D.SLACK.foreman / (core.trainMult('foreman') * core.staffMult())) core.wake(k, 'foreman');
          return;
        }
        if (slackNext[k] == null) {   // the very first slacker of a new game comes soon, so the player meets the idea
          slackNext[k] = firstSlack && !(S.stats.woke > 0) ? 40 + rnd() * 15 : slackGap(); firstSlack = false;
        }
        slackNext[k] -= dt;
        if (slackNext[k] <= 0) {
          var kinds = D.SLACK.kinds;
          slack[k] = { t: 0, kind: room ? 'break' : kinds[Math.floor(rnd() * kinds.length)], max: room ? D.SLACK.roomMax : D.SLACK.last };
          emit({ t: 'slack', key: k, kind: slack[k].kind });
        }
      });
      for (var k in slack) if (!live[k]) delete slack[k];
      for (k in slackNext) if (!live[k]) delete slackNext[k];
    }

    // ---------- money in
    function earn(amount, where, to) {   // to: 'hand' (the player's own work) or 'till' (staff and machines)
      amount = T.safe(amount); if (!amount) return 0;
      S.life += amount; S.cycle += amount; if (where !== 'contract' && where !== 'race' && where !== 'gift' && where !== 'hand') winSum += amount;
      if (where === 'service' || where === 'wash' || where === 'tip') svcSum += amount;
      srcSum[where] = (srcSum[where] || 0) + amount;
      if (where === 'service' || where === 'detail' || where === 'wash') flow0 += amount / core.payMult(false); else if (where === 'sales') flow1 += amount / core.saleMult();
      earnSum += amount;
      if (offAcc) offAcc.total += amount;
      var got = to === 'till' ? amount - foreCut(amount) : amount;
      if (offAcc) { offAcc.by[where] = (offAcc.by[where] || 0) + amount; S.cash += got; return amount; }
      if (to === 'till' && !core.perks.auto) S.till += got; else S.cash += got;
      emit({ t: 'pay', amt: amount, where: where, to: to === 'till' && !core.perks.auto ? 'till' : 'hand' });
      return amount;
    }
    function addRep(n) { S.rep += n * core.repMult(); }
    core.collect = function () {
      var a = S.till; if (!(a > 0)) return 0;
      S.cash += a; S.till = 0; S.stats.collect++; emit({ t: 'collect', amt: a }); return a;
    };
    function spend(c) { c = Math.ceil(c); if (!(c >= 0) || S.cash < c) return false; S.cash -= c; return true; }
    core.spend = spend;

    // ---------- customers and bays
    var CUST_COLS = ['#ff3d6e', '#ff8a1f', '#ffd21f', '#3ddc6a', '#1fc8ff', '#4d6bff', '#b04dff', '#ff5ad1', '#22e0c0', '#ff6a3d'];
    var luckyDue = false;
    function pickJob() {
      var l = core.repLevel(), open = D.JOBS.filter(function (j) { return j.lvl <= l && (!j.need || has(j.need)); });
      // newer jobs weigh more, so the shop drifts toward the better paid work as it grows
      var tot = 0, w = open.map(function (j, i) { var x = 1 + i * 0.8; tot += x; return x; }), r = rnd() * tot;
      for (var i = 0; i < open.length; i++) { r -= w[i]; if (r <= 0) return open[i]; }
      return open[open.length - 1];
    }
    // Half the customers drive one of the best cars your reputation brings in, half any ordinary car up to that, so a
    // full lot is never three wedges in ten colours. Looks only: nothing pays by the car. One rnd() call, as ever.
    function pickModel() {
      var l = core.repLevel(), all = D.CARS.filter(function (c) { return !c.perk && !c.barn && !c.late && c.tier <= Math.max(1, Math.ceil(l / 1.5)); });
      var top = all.filter(function (c) { return c.tier >= Math.max(1, Math.floor(l / 2)); }), r = rnd() * 2, from = r < 1 ? top : all;
      return from[Math.floor(r % 1 * from.length)] || CAR.sprig;
    }
    // Every colour while few kinds of car come in, then four for each kind: a shape is kept for each car in each colour.
    function pickColour(m) {
      var few = core.repLevel() < 4, r = rnd(); return CUST_COLS[few ? Math.floor(r * CUST_COLS.length) : (D.CARS.indexOf(m) + 3 * Math.floor(r * 4)) % CUST_COLS.length];
    }
    function spawnCustomer(st) {
      var j = pickJob(), m = pickModel();
      var c = { id: ++S.uidN, job: j.id, vip: core.perks.vip && rnd() < 0.2, st: st || 'arrive', t: 0, bay: -1, work: 0, model: m.id, col: pickColour(m), by: 'staff' };
      if (luckyDue && !offAcc) { luckyDue = false; c.lucky = true; c.col = '#ffc928'; }
      S.cust.push(c); return c;
    }
    core.customers = function () { return S.cust; };
    core.bayList = function () {
      var n = core.bays(), out = [];
      for (var i = 0; i < n; i++) out.push({ i: i, cust: null, staffed: i < Math.min(cnt('mechanic'), n) });
      S.cust.forEach(function (c) { if (c.st === 'bay' && c.bay >= 0 && c.bay < n) out[c.bay].cust = c; });
      return out;
    };
    // the combo: your own finished cars, each within D.COMBO.gap seconds of the last
    core.combo = { n: 0, t: -1, best: 0, row: 0 };   // row: your own cars in a row, for the objective (D.COMBO.rowGap)
    core.comboMult = function () { return 1 + D.COMBO.per * core.combo.n; };
    function finishJob(c, byMe) {
      var j = JOB[c.job], tip = 0, extra = 0;
      if (byMe) { core.combo.row = core.combo.t >= 0 && S.time - core.combo.t <= D.COMBO.rowGap ? core.combo.row + 1 : 1; core.combo.n = core.combo.t >= 0 && S.time - core.combo.t <= D.COMBO.gap ? Math.min(D.COMBO.max, core.combo.n + 1) : 0; core.combo.t = S.time; core.combo.best = Math.max(core.combo.best, core.combo.n); }
      var pay = j.pay * core.payMult(c.vip) * (byMe ? core.comboMult() : 1);
      if (c.lucky) { pay *= D.LUCKY.mult; tip = Math.max(50, core.liveRate() * D.LUCKY.tip); S.stats.lucky = (S.stats.lucky || 0) + 1; }
      earn(pay, 'service', byMe ? 'hand' : 'till');
      if (byMe) { extra = Math.max(0, handSecs((c.me || 0) + D.HAND.walk) * D.HAND.share * core.comboMult() * core.handRate() - pay); if (extra) earn(extra, 'hand', 'hand'); }
      if (tip) earn(tip, 'tip', byMe ? 'hand' : 'till');   // its own source, so the Business panel's garage share is job pay only
      detailCar(c, pay);
      addRep(j.rep * (c.vip ? 2 : 1) * (c.lucky ? 3 : 1));
      S.stats.serve++; bump('serve', 1, c, byMe);
      c.st = 'pay'; c.t = 0; c.by = byMe ? 'me' : 'staff';
      emit({ t: 'jobdone', bay: c.bay, job: c.job, amt: pay + extra + tip, me: !!byMe, vip: c.vip, lucky: !!c.lucky, tip: tip, combo: byMe ? core.combo.n : 0 });
      if (byMe) core.jobs.did('fix', c);
    }
    // the detailer polishes finished cars: a free one takes the car and adds a share of its pay to the register
    var detBusy = [];
    core.detailBusy = function (i) { return detBusy[i] || 0; };
    function detailCar(c, pay) {
      for (var i = 0, dn = cnt('detailer'); i < dn; i++) {
        if ((detBusy[i] || 0) > 0 || slack['detailer:' + i]) continue;
        detBusy[i] = D.DETAIL.secs / (core.trainMult('detailer') * core.staffMult() * hm('detailer:' + i));
        var amt = pay * D.DETAIL.share * (1 + 0.05 * (S.lv.detailer || 0));
        earn(amt, 'detail', 'till'); c.det = i;
        emit({ t: 'detail', bay: c.bay, i: i, amt: amt });
        return;
      }
    }
    function stepCrew(dt) {
      for (var i = 0; i < detBusy.length; i++) if (detBusy[i] > 0) detBusy[i] -= dt;
      // the cashier empties the register every few seconds
      if (cnt('cashier') > 0) {
        var w = roleWork('cashier', cnt('cashier'));
        if (w > 0) {
          cashT += dt * w * core.trainMult('cashier') * core.staffMult();
          if (cashT >= D.CASHIER.every) { cashT = 0; if (S.till > 0) { var a = S.till; S.cash += a; S.till = 0; emit({ t: 'cashier', amt: a }); } }
        }
      }
      // auto-restore: the restorers buy the next wreck and send finished cars to the showroom (or the collection)
      if (!core.hold && S.auto.resto && cnt('restorer') > 0 && has('resto') && (restoT += dt) >= 2) {
        restoT = 0;
        if (core.restoreReady()) core.finishRestore(!has('show'));
        else if (!S.resto) {
          var cap = has('show') ? core.tierCap() : 7, best = null, want = core.jobs.wreck();
          core.wrecks().forEach(function (car) { if (car.tier <= cap && core.trade(car.id) && core.wreckPrice(car.id) <= S.cash * 0.2 && (!best || car.price > best.price)) best = car; });
          if (want && core.wreckPrice(want) <= S.cash * 0.5) best = CAR[want];   // the one a job of today has kept for the player
          if (best) core.buyWreck(best.id);
        }
      }
      // the foreman: every few seconds, the cheapest upgrade or training, once his pot holds it (D.FOREMAN)
      if (cnt('foreman') > 0 && S.auto.foreman) {
        if ((potT += dt) >= 1) { potT = 0; foreWant(); cutSum *= 0.98; earnSum *= 0.98; }
        if (!core.hold) foreT += dt * core.trainMult('foreman') * core.staffMult() * cnt('foreman');
        if (foreT >= D.FOREMAN.every) { foreT = 0; foremanBuy(); }
      }
    }
    var cashT = 0, restoT = 0, foreT = 0, potT = 1;
    // true while the shop is open (game.js): the staff spend nothing, so the cash a Buy now pack tops up is still there
    core.hold = false;
    core.foremanPick = function () {
      var best = null;
      D.UPGRADES.forEach(function (u) { if (u.need && !has(u.need)) return; var q = core.upgradeQuote(u.id, 1); if (q.n && (!best || q.cost < best.cost)) best = { kind: 'up', id: u.id, cost: q.cost }; });
      D.STAFF.forEach(function (st) { if (!(cnt(st.id) > 0) || (S.lv[st.id] || 0) >= D.TRAIN.max) return; var c = core.trainCost(st.id); if (!best || c < best.cost) best = { kind: 'train', id: st.id, cost: c }; });
      return best;
    };
    // What he is saving for. With nothing left to buy the pot goes back to you, and he takes no more
    var want = 0, cutSum = 0, earnSum = 0;   // the sums: how much of the last minute's money he took (core.timeTo)
    function foreWant() { var b = core.foremanPick(); want = b ? Math.ceil(b.cost) : 0; if (!b) foreBack(); return b; }
    function foreBack() { S.cash += S.auto.pot; S.auto.pot = 0; }
    // his share of money on its way to the register, never more than he still needs
    function foreCut(amount) {
      if (!(cnt('foreman') > 0) || !S.auto.foreman) return 0;
      var c = Math.max(0, Math.min(amount * D.FOREMAN.budgets[S.auto.budget], want - S.auto.pot));
      S.auto.pot += c; cutSum += c; if (offAcc) offAcc.fore += c; return c;
    }
    // true once, when he has been hired and nobody has told him yet how to spend (game.js asks)
    core.foreAsk = function () { return cnt('foreman') > 0 && !S.auto.asked; };
    core.foreAnswer = function (i) { S.auto.asked = 1; core.setAuto('foreman', i >= 0); if (i >= 0) core.setAuto('budget', i); };
    function foremanBuy() {
      var b = foreWant(); if (!b || want > S.auto.pot) return null;
      var c = want, had = S.cash; S.cash = c;   // out of the pot, not out of your cash
      var r = b.kind === 'up' ? core.upgrade(b.id, 1) : core.train(b.id); S.cash = had;
      if (!r.ok) return null;
      S.auto.pot -= c; if (offAcc) offAcc.buys++;
      emit({ t: 'foreman', kind: b.kind, id: b.id, cost: b.cost }); foreWant(); return b;
    }
    core.setAuto = function (k, v) {
      if (k !== 'resto') S.auto.asked = 1;
      if (k === 'budget') S.auto.budget = Math.max(0, Math.min(D.FOREMAN.budgets.length - 1, Math.floor(v) || 0));
      else if (k === 'foreman' || k === 'resto') S.auto[k] = !!v;
      if (!S.auto.foreman) foreBack();
    };

    // The player works bay i for dt seconds (holding E there). Returns the job's progress 0..1, or -1 if no car.
    core.work = function (i, dt) {
      var c = S.cust.filter(function (x) { return x.st === 'bay' && x.bay === i; })[0];
      if (!c) return -1;
      c.work += dt * core.workMult(); c.me = (c.me || 0) + dt; handAt = S.time;
      var need = JOB[c.job].work;
      if (c.work >= need) { finishJob(c, true); return 1; }
      return c.work / need;
    };

    // a free bay stands empty this long between cars: short with a valet on duty (D.CHANGE)
    var emptyT = [];
    core.valetOn = function () { return cnt('valet') > 0 && roleWork('valet', cnt('valet')) > 0; };
    core.changeover = function () {
      if (!core.valetOn()) return D.CHANGE.slow;
      return D.CHANGE.valet / (core.trainMult('valet') * Math.max(1, roleWork('valet', cnt('valet'))) * core.staffMult());
    };
    function stepService(dt) {
      var n = core.bays(), mech = Math.min(cnt('mechanic'), n);
      // arrivals: one every 1/rate seconds, if the queue has room (otherwise they drive past)
      S.arriveT -= dt;
      if (S.arriveT <= 0) {
        var queued = S.cust.filter(function (c) { return c.st === 'arrive' || c.st === 'wait'; }).length;
        if (queued < core.queueCap()) spawnCustomer('arrive');
        S.arriveT += 1 / core.arrivalRate();
        if (S.arriveT < 0) S.arriveT = 0;
      }
      var used = {}, ch = core.changeover();
      S.cust.forEach(function (c) { if (c.st === 'bay') used[c.bay] = 1; });
      for (var e = 0; e < n; e++) emptyT[e] = used[e] ? 0 : (emptyT[e] || 0) + dt;
      for (var k = 0; k < S.cust.length; k++) {
        var c = S.cust[k];
        c.t += dt;
        if (c.st === 'arrive' && c.t >= 3) { c.st = 'wait'; c.t = 0; }
        if (c.st === 'wait') {
          for (var b = 0; b < n; b++) if (!used[b] && emptyT[b] >= ch) { used[b] = 1; c.st = 'bay'; c.bay = b; c.t = 0; c.work = 0; emptyT[b] = 0; if (core.valetOn()) emit({ t: 'valet', bay: b, cust: c.id }); break; }
        } else if (c.st === 'bay') {
          if (c.bay >= n) { c.st = 'wait'; continue; }
          if (c.bay < mech && c.t > 1.2 && !yours('bay:' + c.bay, 'fix')) {   // a mechanic walks over, then works (not while they slack off, or while it is your bay for one of today's jobs)
            c.work += dt * D.STAFF[0].speed * core.workMult() * core.staffMult() * core.trainMult('mechanic') * core.mechAssist() * hm('mechanic:' + c.bay);
            if (c.work >= JOB[c.job].work) finishJob(c, false);
          }
        } else if (c.st === 'pay' && c.t >= 1.5) { c.st = 'leave'; c.t = 0; }
      }
      S.cust = S.cust.filter(function (c) { return !(c.st === 'leave' && c.t >= 4); });
    }

    // ---------- lucky customers and gift boxes (only while someone is playing)
    var luckyT = D.LUCKY.min * 0.6, giftT = 20;
    core.gift = null;   // { spot, amt, t } while a box is on the lot
    // a goal about something that turns up by chance (a gift box, a lucky customer, a slacking helper) brings one within
    // a few seconds: the list never sends anybody to look for a thing that is not there
    function goalIs(id) { var o = core.objective(); return !!o && o.id === id; }
    function stepRush(dt) {
      if (offAcc) return;
      if (core.jobs.wants('gift')) giftT = Math.min(giftT, 6);
      if (goalIs('lucky') && !luckyDue && !S.cust.some(function (c) { return c.lucky; })) luckyT = Math.min(luckyT, D.GIFT.goal);
      luckyT -= dt; if (luckyT <= 0) { luckyDue = true; luckyT = D.LUCKY.min + rnd() * (D.LUCKY.max - D.LUCKY.min); }
      if (core.gift) { core.gift.t += dt; if (core.gift.t > D.GIFT.life) { core.gift = null; emit({ t: 'giftgone' }); } }
      else if (S.stats.serve >= 3) {
        giftT -= dt; if (goalIs('gift')) giftT = Math.min(giftT, D.GIFT.goal);
        if (giftT <= 0) {
          giftT = D.GIFT.min + rnd() * (D.GIFT.max - D.GIFT.min);
          core.gift = { spot: Math.floor(rnd() * (goalIs('gift') ? D.GIFT.near : D.GIFT.spots)), amt: Math.round(Math.max(D.GIFT.least, core.liveRate() * D.GIFT.secs)), t: 0 };
          emit({ t: 'gift', spot: core.gift.spot });
        }
      }
    }
    core.openGift = function () {
      var g = core.gift; if (!g) return 0;
      core.gift = null; S.stats.gifts = (S.stats.gifts || 0) + 1;
      earn(g.amt, 'gift', 'hand');
      emit({ t: 'giftopen', amt: g.amt, spot: g.spot }); core.jobs.did('gift', g);
      return g.amt;
    };

    // ---------- wash tunnel, gallery, parts works
    function stepMachines(dt) {
      if (has('wash')) {
        S.washT += dt;
        while (S.washT >= 8) { S.washT -= 8; earn(JOB.wash.pay * 2 * core.payMult(false), 'wash', 'till'); emit({ t: 'wash' }); }
      }
      var g = core.galleryIncome();
      if (g > 0) earn(g * dt, 'gallery', 'till');
      for (var di = 0; di < D.DIVISIONS.length; di++) { var dv = D.DIVISIONS[di]; if (S.built[dv.id]) earn(core.divisionRate(dv.id) * dt, 'div_' + dv.id, 'till'); }
      if (has('parts')) {
        S.kitT += dt * core.kitRate(); var made = Math.floor(S.kitT); S.kitT -= made; S.kits += made;
        S.shipT -= dt;
        if (S.shipT <= 0) {   // a truck takes every kit made since the last one, so more hands and faster work always sell
          S.shipT = 40;
          var k = S.kits;
          if (k) { S.kits = 0; earn(k * core.kitPrice(), 'parts', 'till'); emit({ t: 'ship', n: k }); }
        }
      }
    }
    core.kitRate = function () { return has('parts') ? cnt('factory') * core.staffMult() * core.trainMult('factory') / 25 : 0; };   // kits a second: one worker makes one in 25 s
    core.kitPrice = function () { return D.KIT_PRICE * core.saleMult(); };
    // divisions: a built one pays its pad's list price every `pay` seconds (see D.DIVISIONS)
    core.divisionBase = function (id) { return !DIV[id] ? 0 : S.oldRun && DIV[id].old ? listPrice(id) / DIV[id].old : PAD[id].cost / DIV[id].pay; };
    core.divisionRate = function (id) { return S.built[id] && DIV[id] ? core.divisionBase(id) * upMult('brand') * core.saleMult() : 0; };
    core.divisionIncome = function () { var s = 0; D.DIVISIONS.forEach(function (d) { s += core.divisionRate(d.id); }); return s; };
    /* Where the money comes from, for the Business panel: each department's income a second (a 30 second average,
       so a car sale does not make the list jump) and its share. Departments: the garage (jobs, polish and the wash
       tunnel), the dealership, the gallery, the parts works, then one line for each division. */
    core.incomeBy = function () {
      var out = [], tot = 0;
      function add(id, name, keys, ok) { if (!ok) return; var r = 0; keys.forEach(function (k) { r += srcRate[k] || 0; }); r /= Math.max(0.2, srcW); out.push({ id: id, name: name, rate: r }); tot += r; }
      add('garage', 'Garage', ['service', 'detail', 'wash', 'hand'], true);
      add('dealer', 'Dealership', ['sales'], has('show'));
      add('gallery', 'Collector gallery', ['gallery'], has('gallery'));
      add('parts', 'Parts works', ['parts'], has('parts'));
      D.DIVISIONS.forEach(function (d) { add(d.id, d.name, ['div_' + d.id], has(d.id)); });
      out.forEach(function (o) { o.share = tot > 0 ? o.rate / tot : 0; });
      return out;
    };
    core.galleryIncome = function () {   // visitors a second pay this much
      if (!has('gallery')) return 0;
      var cap = core.gallerySpots(), s = 0, n = 0;
      core.allCars().forEach(function (c) { if (c.gal && n < cap) { n++; s += CAR[c.id].price * D.GALLERY_RATE; } });
      return s * core.saleMult();
    };

    // ---------- restoration
    core.wrecks = function () {
      if (!has('resto')) return [];
      var l = core.repLevel();
      return D.CARS.filter(function (c) { return c.forSale !== false && !c.perk && !c.late && c.rep <= l && c.tier <= 6 && core.carOpen(c.id); });
    };
    core.wreckPrice = function (id) { return Math.round(core.listNow(id) * D.WRECK_PRICE); };
    // the list price stock, wrecks and their parts are a share of: the first of a dear car, the one in data.js, or more in a busy shop
    core.listNow = function (id) { return core.trade(id) ? Math.max(CAR[id].price, D.TRADE.cost * D.TRADE.secs[CAR[id].tier] * core.shopRate()) : core.carPrice(id); };
    // a wreck you bought or work on yourself: the restorers leave it to you until then (S.time). After a reload, too, if none of them has touched it
    var mineTill = S.resto && !S.resto.help ? S.time + D.HAND.hold : 0;
    core.buyWreck = function (id, me) {
      if (!has('resto') || S.resto || !CAR[id] || core.wrecks().indexOf(CAR[id]) < 0) return { ok: false, why: S.resto ? 'The restoration bay is busy' : 'Not available' };
      if (!spend(core.wreckPrice(id))) return { ok: false, why: 'Not enough cash' };
      S.resto = { id: id, uid: ++S.uidN, stage: 0, work: 0, paid: false, own: core.trade(id) ? 0 : 1, help: 0, base: core.listNow(id) }; mineTill = !me ? 0 : S.time + (core.jobs.wants('stage') ? D.WRECK_HOLD : D.HAND.hold);
      S.seen[id] = 1; emit({ t: 'wreck', id: id });
      return { ok: true };
    };
    core.restoreNeed = function () { return S.resto ? D.RESTORE_WORK(CAR[S.resto.id]) : 0; };
    core.stageParts = function () { var r = S.resto; if (!r || r.stage >= D.RESTORE.length) return 0; return Math.round(core.restoBase() * D.RESTORE[r.stage].parts); };
    core.restoBase = function () { var r = S.resto; return !r ? 0 : r.base || CAR[r.id].price; };   // what this wreck's parts are a share of
    core.restoreSpeed = function () { return 1 + 0.2 * fpl('resto'); };
    function payParts() {   // each stage's parts are bought when it starts; with no cash it waits
      var r = S.resto; if (r.paid) return true;
      var p = core.stageParts();
      if (p === 0 || spend(p)) { r.paid = true; return true; }
      return false;
    }
    var helped = 0;
    function restoreAdd(amount, byMe) {
      var r = S.resto; if (!r || r.stage >= D.RESTORE.length) return false;
      if (!payParts()) return false;
      if (!byMe) { helped = r.uid; r.help = 1; }   // a restorer had a hand in this one
      r.work += amount;
      var need = core.restoreNeed() * D.RESTORE[r.stage].work;
      if (r.work >= need) { r.work = 0; r.stage++; r.paid = false; emit({ t: 'stage', stage: r.stage }); if (byMe) core.jobs.did('stage', { id: r.id, whole: r.stage >= D.RESTORE.length && helped !== r.uid }); }
      return true;
    }
    core.restoreWork = function (dt) { handAt = S.time; if (S.resto && !core.restoreReady() && !S.resto.help) mineTill = Math.max(mineTill, S.time + D.HAND.hold); if (restoreAdd(Math.min(dt / D.HAND.car * core.restoreNeed(), dt * core.workMult() * core.restoreSpeed() * upMult('resgear')), true)) restoSecs += dt; return S.resto ? S.resto.stage : -1; };
    core.restoreReady = function () { return !!(S.resto && S.resto.stage >= D.RESTORE.length); };
    core.finishRestore = function (keep) {
      if (!core.restoreReady()) return { ok: false };
      var r = S.resto; if (r.own && !core.owns(r.id)) keep = true;   // the first one of a dear car is yours: that is what its price was for
      var car = { uid: r.uid, id: r.id, c: Object.assign({}, LOOKS, { paint: -1 }), gal: false };
      if (!r.help) car.h = 1;   // all your own work: it sells for more (D.TRADE.hand)
      if (keep) S.cars.push(car); else S.stock.push(car);
      // a car you brought back all by yourself: the prize that has grown since the last one (D.HAND.wholeMax)
      // and for the seconds you worked on it what a repair pays (D.HAND.share), if that is all there is
      var prize = r.help ? 0 : core.wholePrize(), paid = Math.max(prize, restoSecs ? handSecs(restoSecs + D.HAND.walk) * D.HAND.carShare * core.handRate() : 0);
      if (prize) S.handW = 0; if (paid) earn(paid, 'hand', 'hand'); restoSecs = 0;
      S.resto = null; S.stats.restore++; bump('restore', 1, car, !r.help);
      addRep(10 * CAR[r.id].tier);
      emit({ t: 'restored', id: r.id, keep: !!keep, amt: paid, prize: prize > 0, whole: !r.help });
      return { ok: true };
    };
    function stepResto(dt) {
      if (yours('resto', 'stage')) return;
      if (S.time < mineTill && !offAcc && S.resto && helped !== S.resto.uid) return;
      if (S.resto && cnt('restorer') > 0 && !core.restoreReady() && (S.resto.paid || !core.hold))
        restoreAdd(dt * STAFF.restorer.speed * roleWork('restorer', cnt('restorer')) * core.trainMult('restorer') * core.staffMult() * core.restoreSpeed() * upMult('resgear') * core.workMult());
    }

    // ---------- dealership
    core.catalog = function () { var l = core.repLevel(); return D.CARS.filter(function (c) { return c.forSale !== false && !c.perk && !c.late; }).map(function (c) { return { car: c, open: c.rep <= l && core.trade(c.id), first: c.rep <= l && !core.trade(c.id) }; }); };
    /* THE FIRST ONE OF A CAR. A dear car (own, pad in data.js) costs its collector's price until you have one, and comes up for sale with
       its building; from then on more of it are trade: stock and wrecks at `price`. So the next car stays something to save up for, and a
       car can't be had for the collection by way of the showroom. */
    core.owns = function (id) { return S.cars.some(function (c) { return c.id === id; }); };
    core.trade = function (id) { return !CAR[id].late && (!CAR[id].own || core.owns(id)); };
    core.carPrice = function (id) { return CAR[id].own && !core.owns(id) ? S.carP[id] || CAR[id].own : CAR[id].price; };
    core.carOpen = function (id) { var c = CAR[id]; return c.forSale !== false && !c.perk && c.rep <= core.repLevel() && (!c.pad || has(c.pad) || core.owns(id)) && !(c.late && core.owns(id)); };
    // the next car for the collection: the cheapest you can get and don't have, or else the one the next building brings
    core.nextCar = function () {
      var left = D.CARS.filter(function (c) { return c.forSale !== false && !c.perk && !core.owns(c.id); }), by = function (a, b) { return core.carPrice(a.id) - core.carPrice(b.id); };
      var c = left.filter(function (x) { return core.carOpen(x.id); }).sort(by)[0], n = c || left.filter(function (x) { return x.pad && !has(x.pad); }).sort(by)[0];
      return n ? { id: n.id, open: !!c, price: core.carPrice(n.id), pad: c ? '' : n.pad } : null;
    };
    core.buyCar = function (id) {   // for the personal collection, at list price
      var c = CAR[id]; if (!c || c.forSale === false || c.perk) return { ok: false, why: 'Not for sale' };
      if (c.rep > core.repLevel()) return { ok: false, why: 'Needs reputation level ' + c.rep };
      if (!core.carOpen(id)) return { ok: false, why: core.owns(id) ? 'There is only one of these' : 'Not for sale yet' };
      if (!spend(core.carPrice(id))) return { ok: false, why: 'Not enough cash' };
      var car = { uid: ++S.uidN, id: id, c: Object.assign({}, LOOKS, { paint: -1 }), gal: false };
      S.cars.push(car); S.seen[id] = 1; emit({ t: 'bought', id: id }); return { ok: true, car: car };
    };
    core.stockPrice = function (id) { return Math.round(core.listNow(id) * D.STOCK_PRICE); };
    core.buyStock = function (id) {   // stock to sell in the showroom, at the dealer's price
      var c = CAR[id]; if (!c || c.forSale === false || c.perk || !has('show')) return { ok: false, why: 'Build the showroom first' };
      if (c.rep > core.repLevel()) return { ok: false, why: 'Needs reputation level ' + c.rep };
      if (!core.trade(id)) return { ok: false, why: 'Own one yourself first' };
      if (S.stock.length >= core.displays() + 4) return { ok: false, why: 'No room: sell some stock first' };
      if (!spend(core.stockPrice(id))) return { ok: false, why: 'Not enough cash' };
      S.stock.push({ uid: ++S.uidN, id: id, c: Object.assign({}, LOOKS, { paint: -1 }), gal: false }); S.seen[id] = 1;
      return { ok: true };
    };
    // the last one of a kind stays: it is part of the collection's bonus
    core.last = function (id) { return S.cars.filter(function (c) { return c.id === id; }).length < 2; };
    core.listForSale = function (uid) {   // move a car from the collection into stock (never the starter)
      var i = S.cars.findIndex(function (c) { return c.uid === uid; });
      if (i < 0 || CAR[S.cars[i].id].starter || CAR[S.cars[i].id].perk || S.cars[i].won || core.last(S.cars[i].id) || !has('show')) return { ok: false };
      var c = S.cars.splice(i, 1)[0]; c.gal = false; S.stock.push(c); return { ok: true };
    };
    core.unlist = function (uid) {
      var i = S.stock.findIndex(function (c) { return c.uid === uid; }); if (i < 0) return { ok: false };
      if (S.buyers.some(function (b) { return b.uid === uid; })) return { ok: false, why: 'A buyer is looking at it' };
      S.cars.push(S.stock.splice(i, 1)[0]); return { ok: true };
    };
    core.tierCap = function () { return has('hypershow') ? 7 : has('glass') ? 4 : 3; };   // buyers for cars above this don't come
    core.salePrice = function (c) {
      var mods = c.c ? (c.c.engine + c.c.brakes + c.c.tires) * 0.04 : 0;
      return Math.max(CAR[c.id].price * (c.h ? D.TRADE.handList : 1) * (1 + mods) * core.saleMult(), D.TRADE.secs[CAR[c.id].tier] * (c.h ? D.TRADE.hand : 1) * (1 + mods) * core.shopRate());
    };
    // what a car sells for with and without your own work, as the restoration page and the job board say it
    core.handPrice = function (id, hand) { return core.salePrice({ id: id, h: hand ? 1 : 0 });
    };
    function sell(b, byMe) {
      var i = S.stock.findIndex(function (c) { return c.uid === b.uid; });
      S.buyers.splice(S.buyers.indexOf(b), 1);
      if (i < 0) return 0;
      var car = S.stock.splice(i, 1)[0], amt = core.salePrice(car);
      earn(amt, 'sales', byMe ? 'hand' : 'till');
      addRep(6 * CAR[car.id].tier);
      S.stats.sell++; bump('sell', 1, car, byMe);
      emit({ t: 'sold', id: car.id, uid: car.uid, amt: amt, me: !!byMe }); if (byMe) core.jobs.did('sell', car);
      return amt;
    }
    core.sellTo = function (buyerId) {   // the player closes a deal in person
      var b = S.buyers.filter(function (x) { return x.id === buyerId && x.st !== 'deal'; })[0];
      if (!b || b.t < 2) return 0;
      handAt = S.time; return sell(b, true);
    };
    core.buyerWait = function (id) { return 20 * Math.pow(1.55, CAR[id].tier - 1); };
    core.dealTime = function () { return 14 / upMult('pitch'); };
    function stepSales(dt) {
      var shown = S.stock.slice(0, core.displays()), cap = core.tierCap();
      // each car on display draws its own buyers; dearer cars draw them more rarely
      var demand = (has('lounge') ? 1.2 : 1) * (has('fountain') ? 1.15 : 1) * (1 + 0.08 * (core.repLevel() - 1));
      shown.forEach(function (c) {
        if (CAR[c.id].tier > cap || S.buyers.some(function (b) { return b.uid === c.uid; })) return;
        if (rnd() < dt * demand / core.buyerWait(c.id)) S.buyers.push({ id: ++S.uidN, uid: c.uid, st: 'look', t: 0, w: 0 });
      });
      var closers = 0, busy = 0, sm = core.trainMult('sales');
      for (var si = 0, sn = cnt('sales'); si < sn; si++) if (!slack['sales:' + si]) closers++;
      S.buyers.slice().forEach(function (b) {
        b.t += dt;
        if (!S.stock.some(function (c) { return c.uid === b.uid; })) { S.buyers.splice(S.buyers.indexOf(b), 1); return; }
        if (b.t > (yours('show', 'sell') ? 20 : 3) && busy < closers) {
          busy++; b.st = 'deal'; b.w += dt * core.staffMult() * sm;
          if (b.w >= core.dealTime()) sell(b, false);
        } else if (b.t > 240 && b.st === 'look') S.buyers.splice(S.buyers.indexOf(b), 1);   // gave up waiting
      });
    }

    // ---------- customization and driving stats
    core.allCars = function () {
      var out = S.cars.slice();
      if (core.hasFounder()) out.push(core.founderCar);
      return out;
    };
    // The Founder's Car: a look out of the shop's drops (looks.js), or the old pass. Only a look: see driveStats.
    var carLook = false;
    core.lookCar = function (on) { carLook = !!on; };
    core.hasFounder = function () { return carLook || !!core.perks.car; };
    // the collector gallery shows up to gallerySpots() cars from the collection (visitors pay to see them)
    core.setGallery = function (uid, on) {
      var c = S.cars.filter(function (x) { return x.uid === uid; })[0];
      if (!c || !has('gallery')) return { ok: false, why: 'Build the collector gallery first' };
      if (on && !c.gal && S.cars.filter(function (x) { return x.gal; }).length >= core.gallerySpots()) return { ok: false, why: 'The gallery is full' };
      c.gal = !!on; return { ok: true };
    };
    // Each different car on show adds its rarity's `show` points to all income while the gallery stands; a second one of the same car adds
    // nothing (visitors still pay for it). list: the cars to count, or none for those on show now.
    core.onShow = function () { return S.cars.filter(function (c) { return c.gal; }).slice(0, core.gallerySpots()); };
    core.showBonus = function (list) {
      if (!has('gallery')) return 0;
      var o = {}, n = 0; (list || core.onShow()).forEach(function (c) { if (!o[c.id]) { o[c.id] = 1; n += D.RARITY[CAR[c.id].rar].show; } });
      return n / 100;
    };
    // the cars that fill the gallery best: one of each, the rarest first and then the dearest, and second ones only in spots left over.
    // Of two of the same car, the one already on show stays there.
    core.bestShow = function () {
      var seen = {}, one = [], more = [], by = function (a, b) { return CAR[b.id].rar - CAR[a.id].rar || CAR[b.id].price - CAR[a.id].price; };
      S.cars.slice().sort(function (a, b) { return (b.gal ? 1 : 0) - (a.gal ? 1 : 0); }).forEach(function (c) { (seen[c.id] ? more : one).push(c); seen[c.id] = 1; });
      return one.sort(by).concat(more.sort(by)).slice(0, core.gallerySpots());
    };
    core.showGain = function () { return Math.max(0, core.showBonus(core.bestShow()) - core.showBonus()); };   // what core.showBest would add
    core.showBest = function () {
      if (!has('gallery')) return { ok: false, why: 'Build the collector gallery first' };
      var b = core.bestShow(); S.cars.forEach(function (c) { c.gal = b.indexOf(c) >= 0; }); return { ok: true, n: b.length };
    };
    core.founderCar = { uid: 9, id: 'founder', c: Object.assign({}, LOOKS, { paint: 11, finish: 1, wheels: 3, spoiler: 2, stripe: 1 }), gal: false, perk: true };
    core.findCar = function (uid) { return core.allCars().filter(function (c) { return c.uid === uid; })[0] || null; };
    core.customCost = function (uid, part, value) {
      var c = core.findCar(uid), p = D.CUSTOM[part]; if (!c || !p) return Infinity;
      var base = Math.max(p.min, CAR[c.id].price * p.cost);
      if (p.kind === 'perf') base *= (value || 1);
      return Math.round(base);
    };
    core.customize = function (uid, part, value) {
      var c = core.findCar(uid), p = D.CUSTOM[part];
      if (!c || c.perk || !p || !has('custom') || (CAR[c.id].skip || []).indexOf(part) >= 0) return { ok: false, why: 'Build the customization studio first' };
      value = Math.floor(value);
      var max = p.kind === 'perf' ? p.max : part === 'paint' ? D.PAINTS.length - 1 : p.opts.length - 1;
      if (!(value >= 0 && value <= max) || c.c[part] === value) return { ok: false, why: 'Already fitted' };
      if (p.kind === 'perf' && value < c.c[part]) return { ok: false, why: 'Already fitted' };
      if (!spend(core.customCost(uid, part, value))) return { ok: false, why: 'Not enough cash' };
      c.c[part] = value; S.stats.custom++; bump('custom', 1, c, true); emit({ t: 'custom', uid: uid, part: part }); core.jobs.did('custom', { part: part });
      return { ok: true };
    };
    core.driveStats = function (uid) {
      var c = core.findCar(uid) || S.cars[0], pow = function (x) { var m = CAR[x.id]; return m.top * (1 + 0.08 * x.c.engine) + m.acc * 0.5 + m.hand * 0.5; };
      if (c.perk) c = S.cars.reduce(function (a, b) { return pow(b) > pow(a) ? b : a; });   // the Founder's Car drives like the best of your own
      var m = CAR[c.id], cc = c.c || LOOKS;
      return {
        top: (14 + m.top * 6.2) * (1 + 0.08 * cc.engine),     // m/s
        acc: (3.2 + m.acc * 1.25) * (1 + 0.12 * cc.engine),   // m/s²
        hand: (0.55 + m.hand * 0.075) * (1 + 0.08 * cc.tires),
        brake: (9 + m.brake * 1.6) * (1 + 0.15 * cc.brakes),
        grip: (0.5 + m.grip * 0.05) * (1 + 0.08 * cc.tires),
        off: m.off / 10
      };
    };

    // ---------- pads (Roblox-style: step on it to build)
    function needs(p) { return S.oldRun && p.oldNeed || p.need; }
    function lvlOf(p) { return S.oldRun && p.old ? 0 : p.lvl || 0; }
    core.padState = function (id) {
      var p = PAD[id]; if (!p) return 'none';
      if (S.built[id]) return 'built';
      if (needs(p).some(function (n) { return !S.built[n]; })) return 'hidden';
      if (core.repLevel() < lvlOf(p)) return 'locked';
      return 'open';
    };
    core.buy = function (id) {   // atomic: checks everything, then takes the money and builds, once
      var p = PAD[id], st = core.padState(id);
      if (st === 'built') return { ok: false, why: 'Already built' };
      if (st === 'hidden') return { ok: false, why: 'Build ' + PAD[needs(p).filter(function (n) { return !S.built[n]; })[0]].name + ' first' };
      if (st === 'locked') return { ok: false, why: 'Needs reputation level ' + p.lvl };
      if (!spend(core.padCost(id))) return { ok: false, why: 'Not enough cash' };
      if (id === D.CUP.id) { S.cups++; emit({ t: 'cup', n: S.cups }); return { ok: true }; }   // the pad stays, for the next cup
      S.built[id] = 1;
      D.CARS.forEach(function (c) { if (c.own && c.pad === id && !core.owns(c.id)) S.carP[c.id] = Math.max(c.own, two(D.CAR_MIN * 60 * core.steadyRate() / core.perkMult())); });
      if (id === 'mech1') S.staff.mechanic = Math.max(1, S.staff.mechanic);
      if (p.hire) { S.staff[p.hire] = Math.max(p.n || 1, S.staff[p.hire]); emit({ t: 'hired', role: p.hire, pad: true, cost: core.padCost(id) }); }
      addRep(4 * p.stage * p.stage);
      emit({ t: 'built', id: id });
      return { ok: true };
    };

    // ---------- staff and upgrades
    // the Extra Hands passes each put one more helper in every open role, free and at once (never saved, never on the
    // payroll). Helpers hired past the max, when the passes were room for more paid ones, are kept and count as the pass's.
    core.crewExtra = function () { return (core.perks.crew1 ? 1 : 0) + (core.perks.crew2 ? 1 : 0) + (core.perks.crew3 ? 1 : 0); };
    core.staffCap = function (role) { return core.staffBase(role); };
    core.freeHands = function (role) { var x = core.crewExtra(), b = x ? core.staffBase(role) : 0; return b > 0 ? Math.max(0, x - Math.max(0, S.staff[role] - b)) : 0; };
    function cnt(role) { return (S.staff[role] || 0) + core.freeHands(role); }
    core.staffCount = cnt;   // everyone at work in a role
    // mechanics past the number of bays help the staffed bays: +25% work each
    core.mechAssist = function () { return 1 + 0.25 * Math.max(0, cnt('mechanic') - core.bays()); };
    core.staffBase = function (role) {
      if (role === 'mechanic') return has('staff') ? core.bays() : has('mech2') ? Math.min(2, core.bays()) : has('mech1') ? 1 : 0;
      if (role === 'cashier') return has('cashier') ? 1 : 0;
      if (role === 'valet') return has('valet') ? 1 + (has('bay6') ? 1 : 0) + (has('coast') ? 1 : 0) : 0;
      if (role === 'detailer') return has('detailer') ? 1 + (has('lounge') ? 1 : 0) + (has('glass') ? 1 : 0) : 0;
      if (role === 'foreman') return has('foreman') ? 1 : 0;
      if (role === 'sales') return has('show') ? Math.max(1, Math.ceil(core.displays() / 2)) : 0;
      if (role === 'restorer') return has('resto') && has('staff') ? 4 : 0;
      if (role === 'factory') return has('parts') ? 6 : 0;
      return 0;
    };
    // each next helper of a role costs growth x more, and every helper on the payroll makes the next one D.PAYROLL dearer
    // and helpers cost more as the business grows (D.STAGE_PAY per stage reached), so they stay a real choice
    core.stage = function () { var st = 1; D.PADS.forEach(function (p) { if (S.built[p.id] && p.stage > st) st = p.stage; }); return st; };
    core.hireCost = function (role) { var s = STAFF[role]; return Math.round(s.base * Math.pow(s.g, S.staff[role]) * Math.pow(D.PAYROLL, core.crewCount()) * Math.pow(D.STAGE_PAY, core.stage() - 1)); };
    core.hire = function (role) {
      if (!STAFF[role] || S.staff[role] >= core.staffCap(role)) return { ok: false, why: 'No room for more' };
      var cost = core.hireCost(role);
      if (!spend(cost)) return { ok: false, why: 'Not enough cash' };
      S.staff[role]++; emit({ t: 'hired', role: role, cost: cost }); return { ok: true };
    };
    core.upgradeQuote = function (id, mode) {   // {n, cost} for the buy button's mode
      var u = UPG[id], L = S.up[id] || 0;
      // the kit counts levels from 1 (cost(c0, g, L) is the price at level L); ours start at 0, so shift by one
      var n = T.qty(mode, u.c0, u.g, L + 1, S.cash, u.max + 1, MS1);
      return { n: n, cost: Math.ceil(T.bulk(u.c0, u.g, L + 1, n)), level: L, next: T.next(L, D.MILESTONES.filter(function (m) { return m <= u.max; })) };
    };
    core.upgrade = function (id, mode) {
      var u = UPG[id]; if (!u || (u.need && !has(u.need))) return { ok: false, why: 'Not open yet' };
      var q = core.upgradeQuote(id, mode);
      if (!q.n) return { ok: false, why: 'Maxed' };
      if (!spend(q.cost)) return { ok: false, why: 'Not enough cash' };
      S.up[id] = (S.up[id] || 0) + q.n; emit({ t: 'upgrade', id: id, n: q.n }); return { ok: true, n: q.n };
    };

    // ---------- races (the page drives; the core checks order and pays)
    var run = null;
    core.raceStart = function (id, checkpoints) {
      var r = RACE[id]; if (!r || (r.need && !has(r.need))) return false;
      run = { id: id, next: 0, total: checkpoints * r.laps }; core.jobs.raceOn(); return true;
    };
    core.raceCheckpoint = function (n) { if (!run || n !== run.next) return false; run.next++; return true; };
    core.raceRun = function () { return run; };
    core.raceCancel = function () { run = null; };
    core.raceFinish = function (seconds, ghost) {
      if (!run || run.next !== run.total || !(seconds > 0)) { run = null; return null; }
      var r = RACE[run.id], rec = S.races[run.id] || (S.races[run.id] = { best: 0, medal: 0, ghost: null });
      run = null;
      if (seconds < r.gold * 0.45) return null;   // not a real lap
      var medal = seconds <= r.gold ? 3 : seconds <= r.silver ? 2 : seconds <= r.bronze ? 1 : 0;
      var first = !rec.best, pb = !rec.best || seconds < rec.best;
      var prize = Math.round(Math.max(r.prize * (1 + 0.5 * (core.repLevel() - 1)), r.secs * core.liveRate()) * [0.5, 1, 1.5, 2.5][medal] * (first ? 3 : 1) * (r.id === 'ridge' ? 1 : has('track') ? 2 : 1));
      if (pb) { rec.best = seconds; if (ghost) rec.ghost = ghost.slice(0, 6000); }
      var newMedal = medal > rec.medal; if (newMedal) rec.medal = medal;
      earn(prize, 'race', 'hand'); addRep(r.rep * (first ? 2 : 1) * (medal ? 1 : 0.5));
      core.jobs.raced({ id: r.id, time: seconds }); S.stats.race++; bump('race', 1, null, true); bump('raceTime', seconds, { track: r.id }, true);
      var gift = null;
      if (medal === 3 && r.gift && !S.gifts[r.gift]) { S.gifts[r.gift] = 1; winCar(r.gift); gift = r.gift; }
      return { time: seconds, medal: medal, prize: prize, pb: pb, first: first, gift: gift, newMedal: newMedal };
    };

    // ---------- contracts
    function bump(kind, n, info, me) {   // me: done by the player and not by the crew (a.m, for core.contractHand)
      S.contracts.active.forEach(function (a) {
        var c = CON[a.id]; if (c.kind !== kind) return;
        if (kind === 'raceTime') { if (info.track === c.track && n < c.goal) a.n = a.m = 1; return; }
        if (c.tierMin && (!info || CAR[info.id || info.model].tier < c.tierMin)) return;
        if (c.tierMax && (!info || CAR[info.id || info.model].tier > c.tierMax)) return;
        a.n += n; if (me) a.m = (a.m || 0) + n;
      });
    }
    // how many: a customer-car contract grows with the cars the shop gets through (D.CON_SERVE), fixed when you take it (a.g)
    core.contractGoal = function (c, a) {
      if (c.kind === 'raceTime') return 1; if (a) return a.g || c.goal; if (c.kind === 'own') return Math.max(c.goal, core.distinctOwned() + 1);   // one car more than you have
      if (c.kind !== 'serve') return c.goal;
      var n = core.serveRate() * 60 * c.mins * D.CON_SERVE, p = n < 100 ? 5 : n < 1000 ? 50 : 500; return Math.max(c.goal, Math.round(n / p) * p);
    };
    // cars a second the staffed bays get through: what comes in, or what they can do if that is less
    core.serveRate = function () {
      var l = core.repLevel(), n = Math.min(cnt('mechanic'), core.bays()), w = 0, tot = 0; if (!n) return 0;
      D.JOBS.filter(function (j) { return j.lvl <= l && (!j.need || has(j.need)); }).forEach(function (j, i) { var x = 1 + i * 0.8; tot += x; w += x * j.work; });
      return Math.min(core.arrivalRate(), n / (1.3 + core.changeover() + w / tot / (D.STAFF[0].speed * core.workMult() * core.staffMult() * core.trainMult('mechanic') * core.mechAssist())));
    };
    core.contractReward = function (id) { var c = CON[id]; return Math.round(Math.max(0.3, Math.min(svc, core.expectRate())) * 60 * c.mins * D.CON_PAY[D.CON_GROUP[c.kind]] + 2 * c.rep); };
    // on top of it, for the part you did yourself: seconds of what the shop earns. Eight of your own (or all, if it asks for fewer) are the whole of it
    core.contractHand = function (id, a) {
      var c = CON[id], own = !a || c.kind === 'own' || c.kind === 'display' ? 1 : Math.min(1, (a.m || 0) / Math.min(D.HAND.conOwn, core.contractGoal(c, a)));
      return own * (D.HAND.con[0] + D.HAND.con[1] * c.mins) * core.handRate();
    };
    core.serviceRate = function () { return svc; };
    /* A steady income a second, for the cash packs, the free-cash ad and contracts: what the divisions, the gallery and the
       parts works pay now, plus an average over the last few minutes of the work that comes in lumps (jobs, polish, the wash,
       car sales), kept without its multipliers so a rise in pay counts at once. No boosts: a pack must not be worth less
       when one ends. S.flow (saved) = [jobs, sales, how much of the average is filled in]. */
    core.steadyRate = function () { var b = core.boostMult(tnow()), f = S.flow, w = Math.max(0.05, f[2]); return (core.shopRate() + f[1] / w * core.saleMult()) / b; };
    core.shopRate = function () { var f = S.flow, w = Math.max(0.05, f[2]); return core.divisionIncome() + core.galleryIncome() + core.kitRate() * core.kitPrice() + f[0] / w * core.payMult(false); };   // all but car sales, boosts and all
    // what a company that has earned this much makes, at the least: a pack bought in a quiet minute is still worth having
    core.expectRate = function () { return Math.max(core.steadyRate(), 0.5 + S.cycle / 3000); };
    function winAvg(n) { var l = Math.min(n, win.length), s = 0; for (var i = win.length - l; i < win.length; i++) s += win[i]; return l ? s / l : 0; }
    /* The income the cash box and the Business panel show: the last minute's takings, a second (core.rate, the last
       half minute, jumps by half with every big job). Seconds this page has not seen yet count as the saved average, so
       a garage that was earning does not come back from a reload at $0/s, or at ten times its income after one sale. */
    core.income = function () {
      var n = win.length, r = winAvg(60);
      if (n < 60) r = S.flow[2] > 0.02 ? (r * n + core.steadyRate() * core.boostMult(tnow()) * (60 - n)) / 60 : r * n / Math.max(n, 10);
      return Math.max(r, core.divisionIncome());
    };
    // what the business makes a second right now (gift boxes and lucky tips are sized by this, so they stay a treat
    // and never out-earn the business itself)
    core.liveRate = function () { return Math.max(core.rate, core.divisionIncome(), 0.5); };
    function refreshOffers() {
      var l = core.repLevel(), act = S.contracts.active.map(function (a) { return a.id; });
      var pool = D.CONTRACTS.filter(function (c) { return c.lvl <= l && (!c.need || has(c.need)) && (c.kind !== 'own' || (core.nextCar() || {}).open) && act.indexOf(c.id) < 0 && S.contracts.offer.indexOf(c.id) < 0; });
      pool.sort(function (a, b) { return (S.contracts.done[a.id] || 0) - (S.contracts.done[b.id] || 0) || b.lvl - a.lvl; });
      var grp = function (id) { return D.CON_GROUP[CON[id].kind]; }, has1 = {}; act.forEach(function (id) { has1[grp(id)] = 1; });
      var one = function (id) { var g = grp(id); return has1[g] ? false : (has1[g] = 1, true); };
      S.contracts.offer = S.contracts.offer.filter(one);
      if (!(S.contracts.rest > 0)) pool.forEach(function (c) { if (one(c.id)) S.contracts.offer.push(c.id); });
    }
    core.acceptContract = function (id) {
      var i = S.contracts.offer.indexOf(id); if (i < 0 || S.contracts.active.length >= 3) return { ok: false, why: 'Three at a time' };
      S.contracts.offer.splice(i, 1); var a = { id: id, n: 0 }; if (CON[id].kind === 'serve' || CON[id].kind === 'own') a.g = core.contractGoal(CON[id]); S.contracts.active.push(a);
      if (CON[id].kind === 'own' || CON[id].kind === 'display') stepContracts();
      return { ok: true };
    };
    core.dropContract = function (id) { S.contracts.active = S.contracts.active.filter(function (a) { return a.id !== id; }); refreshOffers(); };
    function stepContracts() {
      S.contracts.active.forEach(function (a) {
        var c = CON[a.id];
        if (c.kind === 'own') a.n = core.distinctOwned();
        if (c.kind === 'display') a.n = S.cars.filter(function (x) { return x.gal; }).length;
      });
      S.contracts.active.slice().forEach(function (a) {
        var c = CON[a.id];
        if (a.n >= core.contractGoal(c, a)) {
          var cash = core.contractReward(a.id) + Math.round(core.contractHand(a.id, a));
          S.contracts.active.splice(S.contracts.active.indexOf(a), 1);
          S.contracts.done[a.id] = (S.contracts.done[a.id] || 0) + 1; S.stats.contracts++; S.contracts.rest = D.CON_REST;
          earn(cash, 'contract', 'hand'); addRep(c.rep);
          emit({ t: 'contract', id: a.id, cash: cash });
        }
      });
      refreshOffers();
    }

    // ---------- collection, objectives, achievements
    core.distinctOwned = function () { var o = {}; S.cars.forEach(function (c) { o[c.id] = 1; }); return Object.keys(o).length; };
    var OBJ = {
      serve1: function () { return S.stats.serve >= 1; }, tools: function () { return has('tools'); }, serve10: function () { return S.stats.serve >= 10; },
      lift: function () { return has('lift'); }, upgrade: function () { for (var k in S.up) if (S.up[k] > 0) return true; return false; }, combo: function () { return core.combo.row >= D.COMBO.row || cnt('mechanic') >= core.bays(); }, parking: function () { return has('parking'); },
      gift: function () { return (S.stats.gifts || 0) >= 1; }, lucky: function () { return (S.stats.lucky || 0) >= 1; },
      bay2: function () { return has('bay2'); }, mech1: function () { return S.staff.mechanic >= 1; }, drive: function () { return S.stats.drove >= 1; },
      collect: function () { return S.stats.collect >= 1 || core.perks.auto || cnt('cashier') > 0; }, sprint: function () { return !!(S.races.sprint && S.races.sprint.best); },
      sign: function () { return has('sign'); }, expand: function () { return has('expand'); }, staff: function () { return S.staff.mechanic >= 3; },
      cashier: function () { return S.staff.cashier >= 1; }, mech2: function () { return S.staff.mechanic >= 2; }, wake: function () { return (S.stats.woke || 0) >= 1; },
      valet: function () { return S.staff.valet >= 1; }, train: function () { for (var k in S.lv) if (S.lv[k] > 0) return true; return false; },
      breakroom: function () { return has('breakroom'); }, detailer: function () { return S.staff.detailer >= 1; }, foreman: function () { return S.staff.foreman >= 1; },
      contract: function () { return S.stats.contracts >= 1; }, resto: function () { return has('resto'); }, restore1: function () { return S.stats.restore >= 1; },
      show: function () { return has('show'); }, sell1: function () { return S.stats.sell >= 1; }, custom: function () { return S.stats.custom >= 1; },
      rep5: function () { return core.repLevel() >= 5; }, glass: function () { return has('glass'); }, coast: function () { return has('coast'); },
      ridge: function () { return !!(S.races.ridge && S.races.ridge.best); }, hypershow: function () { return has('hypershow'); },
      prestige: function () { return S.stats.prestige >= 1; }, aurora: function () { return !!S.gifts.aurora; }
    };
    var OBJ_FROM = D.OBJECTIVES.map(function (o) { return o.id; }).indexOf(D.OBJ_FROM), STEP = {};   // STEP: the 3, 6 and 9 car goals: their places in the list
    D.OBJECTIVES.forEach(function (o, i) { if (o.cars) { STEP[o.cars] = i; OBJ[o.id] = function () { return S.steps >= D.CAR_STEPS.length || S.gifts.aurora || core.distinctOwned() >= o.cars; }; } });
    var LATE = D.OBJECTIVES.map(function (o) { return o.id; }).indexOf('aurora'), objSeen = -1;   // the goals after this one: the long way (data.js)
    core.objLate = LATE;
    core.objCount = function (o) { return o.k === 'cars' ? core.distinctOwned() : o.k === 'found' ? S.stats.prestige : o.k === 'barn' ? core.barn.done() : o.k === 'cups' ? S.cups : S.stats[o.k] || 0; };
    D.OBJECTIVES.forEach(function (o, i) { if (i > LATE) OBJ[o.id] = o.k ? function () { return core.objCount(o) >= o.n; } : function () { return has(o.id) || S.cups > 0; }; });
    // a save that was past them when they came in meets the ones it has not won before the last goal, 12 cars
    core.objective = function () {
      var o = D.OBJECTIVES[S.obj] || endGoal(), s = D.CAR_STEPS[S.steps];
      return s && S.obj >= LATE && !S.gifts.aurora ? D.OBJECTIVES[STEP[s.n]] : o;
    };
    // the goals after the list (data.js D.OBJ_END). END: each with n, the number it is on its way to; endOn: the one on show, which stays until
    // it, or another one, is done. Then the nearest of the others: one you never do (the races) can't stand there for good
    var END = D.OBJ_END.map(function (o) { return Object.assign({ cash: 1, end: 1, n: 0 }, o); }), endOn = null;
    function endNext(o) { return (Math.floor(core.objCount(o) / o.step) + 1) * o.step; }
    END.forEach(function (o) { o.n = endNext(o); });
    function endGoal(but) {
      if (!but && endOn && (!endOn.need || has(endOn.need))) return endOn;
      var part = function (o) { return 1 - (o.n - core.objCount(o)) / o.step; };
      return endOn = END.filter(function (o) { return o !== but && (!o.need || has(o.need)); }).reduce(function (a, o) { return !a || part(o) > part(a) ? o : a; }, null);
    }
    function stepEnd() {
      END.forEach(function (o) {
        var n = o.n, at = core.objCount(o); if (at < n && at >= n - o.step) return;
        o.n = endNext(o); if (at < n || S.obj < D.OBJECTIVES.length) return;   // (not while the list still has goals)
        var oc = core.objCash(o); S.cash += oc; if (offAcc) offAcc.goals += oc;
        endGoal(endOn || o); emit({ t: 'obj', id: o.id, n: n, cash: oc });
      });
    }
    // what a goal pays: the figure in the list, or, from D.OBJ_FROM on, a few seconds of what the shop earns (two figures, so the words hold still)
    function two(v) { var p = v > 100 ? Math.pow(10, Math.floor(Math.log(v) / Math.LN10) - 1) : 1; return Math.round(v / p) * p; }
    core.objCash = function (o) { if (o && o.end) return two(D.OBJ_LATE * core.steadyRate()); if (o && D.OBJECTIVES.indexOf(o) < OBJ_FROM) return o.cash || 0; if (!o || !o.cash) return 0;
      // (the late ones that count something can fall in the first minutes of a new company, one is even won by founding it: no least there, or $1M would buy the whole start of it)
      var late = D.OBJECTIVES.indexOf(o) > LATE; return Math.max(late && o.k ? 0 : o.cash, two((late ? D.OBJ_LATE : D.OBJ_SECS) * core.steadyRate())); };
    // the car the next step wins: the one it names, or the next dearer you don't have, or the best of the others
    core.stepCar = function () {
      var s = D.CAR_STEPS[S.steps]; if (!s) return null;
      var left = D.CARS.filter(function (c) { return c.forSale !== false && !c.perk && !c.late && !S.cars.some(function (x) { return x.id === c.id; }); });
      return left.filter(function (c) { return c.price >= CAR[s.car].price; })[0] || left[left.length - 1] || null;
    };
    function winCar(id) { S.cars.push({ uid: ++S.uidN, id: id, c: Object.assign({}, LOOKS, { paint: -1 }), gal: false, won: 1 }); S.seen[id] = 1; }
    function winBarn(id, looks) { winCar(id); Object.assign(S.cars[S.cars.length - 1].c, looks); return earn(Math.round(Math.max(D.BARN.least, core.liveRate() * D.BARN.prize)), 'gift', 'hand'); }
    function stepCars() {
      var s = D.CAR_STEPS[S.steps]; if (!s || S.obj <= STEP[s.n] || !(S.gifts.aurora || core.distinctOwned() >= s.n)) return false;
      var c = core.stepCar(); S.steps++;
      if (c) winCar(c.id); else S.cash += CAR[s.car].price;   // every car there is: what it would have cost
      emit({ t: 'step', n: s.n, id: c ? c.id : '', cash: c ? 0 : CAR[s.car].price }); return true;
    }
    /* THE PAD THE NEXT STEP LEADS TO, one answer for the words under the goal and for the arrow (game.js), so they never
       name two different things: { pad, why } or null.
       'goal'   the goal's own pad is open
       'first'  something else has to stand first: the cheapest open pad on the way to it (a new company starts from the
                tool rack while its goal is a showroom twenty pads on)
       'rep'    the way there waits for a reputation level (lvl); pad is the next open one meanwhile, or null
       'next'   the goal is not about a pad: the next build meanwhile, core.nextBuild (ready: you can pay for it, so the arrow may go there;
                pad null and lvl: it waits for a reputation level; n: a Grand Cup) */
    var GOALPAD = { restore1: 'resto', sell1: 'show', custom: 'custom', ridge: 'track', staff: 'staff' };   // (goals you do in a building: it has to stand first)
    core.aim = function () {
      var o = core.objective(), id = o && (GOALPAD[o.id] || (PAD[o.id] ? o.id : null));
      var open = D.PADS.filter(function (p) { return core.padState(p.id) === 'open'; }), price = function (a, b) { return core.padCost(a.id) - core.padCost(b.id); };
      if (id && !S.built[id]) {
        var way = {}, shut = 0;
        (function back(x) { if (way[x] || S.built[x]) return; way[x] = 1; needs(PAD[x]).forEach(back); })(id);
        var can = open.filter(function (p) { return way[p.id]; }).sort(price)[0];
        if (can) return { pad: can.id, why: can.id === o.id && !GOALPAD[o.id] ? 'goal' : 'first' };
        for (var k in way) if (core.padState(k) === 'locked') shut = Math.max(shut, lvlOf(PAD[k]));
        return { pad: open.length ? open.sort(price)[0].id : null, id: id, why: 'rep', lvl: shut };
      }
      var g = core.nextBuild();
      return g ? { pad: g.open ? g.id : null, id: g.id, why: 'next', ready: g.open && S.cash >= core.padCost(g.id), lvl: g.lvl, n: g.n || 0 } : null;
    };
    /* The next thing to build, always the same answer while you save up for it: the first in the list you can pay for, or else the
       cheapest that is open, or else the next one waiting for a reputation level, or the next Grand Cup; null when all is built. */
    core.nextBuild = function () {
      var open = D.PADS.filter(function (p) { return core.padState(p.id) === 'open'; }), p = open.filter(function (q) { return S.cash >= core.padCost(q.id); })[0] || open.sort(function (a, b) { return core.padCost(a.id) - core.padCost(b.id); })[0];
      return p ? { id: p.id, name: p.name, open: true, lvl: 0 } : core.nextGoal();
    };
    // seconds until you have this much (0: you have it, Infinity: it makes nothing yet). By the long average of the business:
    // one car sold must not halve the time and take it back a minute later
    core.timeTo = function (cost) { var l = cost - S.cash - S.till, r = (S.flow[2] > 0.5 ? core.steadyRate() * core.boostMult(tnow()) : core.income()) * (1 - (earnSum > 0 && cnt('foreman') > 0 && S.auto.foreman ? cutSum / earnSum : 0)); return l <= 0 ? 0 : r > 0 ? l / r : Infinity; };
    var ACH = {
      first: function () { return S.life > 0; }, hire: function () { return core.crewCount() > 0; },
      crew: function () { return S.staff.cashier > 0 && S.staff.valet > 0 && S.staff.detailer > 0 && S.staff.foreman > 0; }, wake10: function () { return (S.stats.woke || 0) >= 10; },
      k1: function () { return S.life >= 1000; }, auto: function () { return cnt('mechanic') >= core.bays() && core.bays() >= 2; },
      race: function () { return S.stats.race >= 1; }, gold: function () { for (var k in S.races) if (S.races[k].medal === 3) return true; return false; },
      restore: function () { return S.stats.restore >= 1; }, sale: function () { return S.stats.sell >= 1; }, custom: function () { return S.stats.custom >= 1; },
      m1: function () { return S.life >= 1e6; }, coast: function () { return has('coast'); }, five: function () { return core.distinctOwned() >= 5; },
      rare: function () { return S.cars.some(function (c) { return CAR[c.id].rar >= 2; }); }, legend: function () { return S.cars.some(function (c) { return CAR[c.id].rar >= 4; }); },
      serve100: function () { return S.stats.serve >= 100; }, serve1000: function () { return S.stats.serve >= 1000; }, contracts10: function () { return S.stats.contracts >= 10; },
      b1: function () { return S.life >= 1e9; }, prestige: function () { return S.stats.prestige >= 1; }, mythic: function () { return S.cars.some(function (c) { return c.id === 'aurora'; }); }
    };
    // Somebody who never drives, trains or paints a car would have that as their goal for good, and the whole list waits behind it: such a
    // goal goes by once D.OBJ_GONE pads from further down the list stand. Not the ones about a pad, a level, a new company or cars to own.
    var TRY = { upgrade: 1, combo: 1, drive: 1, wake: 1, gift: 1, train: 1, lucky: 1, restore1: 1, sell1: 1, custom: 1 };
    function outgrown(at) {
      if (!TRY[D.OBJECTIVES[at].id]) return false;
      for (var i = at + 1, n = 0; i < D.OBJECTIVES.length; i++) if (PAD[D.OBJECTIVES[i].id] && S.built[D.OBJECTIVES[i].id] && ++n >= D.OBJ_GONE) return true;
      return false;
    }
    function stepGoals() {
      var lvl = core.repLevel();
      if (core._lvl && lvl > core._lvl) emit({ t: 'level', lvl: lvl });
      core._lvl = lvl;
      // the Aurora Zero: own 12 different cars after founding a company once
      if (!S.gifts.aurora && S.stats.prestige >= 1 && core.distinctOwned() >= 12) {
        S.gifts.aurora = 1; winCar('aurora'); emit({ t: 'gift', id: 'aurora' });
      }
      var guard = 0;
      while (S.obj < D.OBJECTIVES.length && guard++ < 60) {
        var o = D.OBJECTIVES[S.obj], after = D.OBJECTIVES[S.obj + 1];
        if (!OBJ[o.id]()) { if (o.opt && after && OBJ[after.id]() || outgrown(S.obj)) { S.obj++; continue; } objSeen = S.obj; break; }   // (opt: only a suggestion, so it goes once you have done the one after it)
        if (S.obj > LATE && objSeen !== S.obj) { S.obj++; continue; }   // done before you got to it
        S.obj++;
        var oc = core.objCash(o); if (oc) { S.cash += oc; if (offAcc) offAcc.goals += oc; }
        emit({ t: 'obj', id: o.id, cash: oc });
      }
      stepEnd(); while (stepCars()) guard++;
      D.ACHIEVEMENTS.forEach(function (a) { if (!S.ach[a.id] && ACH[a.id]()) { S.ach[a.id] = 1; emit({ t: 'ach', id: a.id }); } });
      // a Founder Point to spend for each award, for those won before there was one too (S.achP: how many have paid). From the second
      // company on, when there is a shop for them; and they add nothing to the income bonus (fpAll): with it the Estate opened 37% sooner
      var due = S.cycleN > 0 ? Object.keys(S.ach).length * D.ACH_FP - S.achP : 0;
      if (due > 0) { S.achP += due; S.fp += due; emit({ t: 'achfp', n: due }); }
    }

    // ---------- the step
    var goalT = 0, barnT = 1;
    core.step = function (dt) {
      S.time += dt; stepHand(dt);
      stepSlack(dt); stepService(dt); stepCrew(dt); stepMachines(dt); stepResto(dt); stepSales(dt); stepRush(dt);
      if (S.contracts.rest > 0) S.contracts.rest -= dt;
      goalT += dt; if (goalT >= 0.5) { goalT = 0; stepContracts(); stepGoals(); }
      if (!offAcc) core.jobs.tick(dt);
      barnT += dt; if (barnT >= 1 && !offAcc) { barnT = 0; core.barn.step(); }
      winT += dt;
      if (winT >= 1) { var fk = Math.min(0.5, winT / D.FLOW); S.flow[0] += (flow0 / winT - S.flow[0]) * fk; S.flow[1] += (flow1 / winT - S.flow[1]) * fk; S.flow[2] += (1 - S.flow[2]) * fk; flow0 = flow1 = 0; win.push(winSum / winT); winSum = 0; winT = 0; if (win.length > 60) win.shift(); core.rate = winAvg(30); svc = svc * 0.97 + svcSum * 0.03; svcSum = 0; srcW = srcW * 0.965 + 0.035; for (var sk in srcRate) if (!(sk in srcSum)) srcSum[sk] = 0; for (sk in srcSum) { srcRate[sk] = srcRate[sk] == null ? srcSum[sk] * (srcW < 0.2 ? 0.035 : 0.2) : srcRate[sk] * 0.965 + srcSum[sk] * 0.035; } srcSum = {}; }
      for (var k in S.boosts) if (S.boosts[k].until <= tnow()) { delete S.boosts[k]; if (!offAcc) emit({ t: 'boostEnd', id: k }); }
    };

    // ---------- offline: run the business with nobody there, at the offline efficiency (simulated time x eff)
    core.offlineEff = function () { return core.perks.offline ? 1 : Math.min(1, 0.5 + 0.1 * fpl('offline')); };
    core.offlineCap = function () { return core.perks.offline ? D.OFFLINE.perkCap : D.OFFLINE.cap; };   // 3 h, 6 h with Idle Pro
    function runAway(seconds, eff) {
      var sim = seconds * eff, dt = 1, steps = Math.floor(sim / dt), start = (S.lastSeen || now());
      var cash0 = S.cash, till0 = S.till;
      offAcc = { total: 0, by: {}, goals: 0, fore: 0, buys: 0 }; slack = {}; burst = {};   // nobody slacks while you're away
      var saveRun = run; run = null;
      for (var i = 0; i < steps; i++) { clock = start + (i * dt / eff) * 1000; core.step(dt); }
      clock = null; run = saveRun;
      var acc = offAcc; offAcc = null;
      core.ev = core.ev.filter(function (e) { return e.t === 'ach' || e.t === 'obj' || e.t === 'level' || e.t === 'contract' || e.t === 'step' || e.t === 'achfp'; });
      return { away: seconds, eff: eff, total: acc.total, gross: eff ? acc.total / eff : 0, by: acc.by, spent: Math.max(0, cash0 + acc.total + acc.goals - S.cash), fore: acc.fore, buys: acc.buys, till: till0 };
    }
    // A clock set back does not move lastSeen back (setting it forward again would pay for the same hours twice), unless
    // it is more than two days out: then the old time was the wrong one.
    function seen(t) { return S.lastSeen > t && S.lastSeen - t < 172800000 ? S.lastSeen : t; }
    // Pays for the time since lastSeen, once: lastSeen moves to now before anything else can run.
    core.welcomeBack = function () {
      var t = now(), secs = T.away(S.lastSeen, t, core.offlineCap()), raw = S.lastSeen > 0 ? Math.max(0, (t - S.lastSeen) / 1000) : 0;
      S.lastSeen = t = seen(t);
      if (secs < 60) return null;
      // boosts count down while away (their expiry is a real time, so nothing to do) ; only automated work runs
      var r = runAway(secs, core.offlineEff());
      r.raw = Math.max(raw, secs); r.cap = core.offlineCap();
      S.lastSeen = t;
      return r;
    };
    core.touch = function () { S.lastSeen = seen(now()); };
    core.skipTime = function (seconds) {
      seconds = Math.min(T.safe(seconds), 7 * 86400);
      var keep = S.lastSeen; S.lastSeen = now();
      var r = runAway(seconds, 1); S.lastSeen = now(); return r;
    };

    // ---------- prestige: found a new company for Founder Points
    // Founder Points come from everything ever earned (S.life), so a new company adds points only by going past the ones
    // before it: pointsAt(all earnings) in all, less the ones already given. fpOff: see sanitize, THE LONGER GAME.
    core.prestigeGain = function () { return Math.max(0, Math.floor(pointsAt(S.life) + S.fpOff + 1e-6) - S.fpAll); };
    core.foundNeed = function () { return Math.max(0, lifeFor(S.fpAll + D.FOUND_MIN - S.fpOff) - S.life); };   // still to earn before founding is possible
    core.prestige = function () {
      var g = core.prestigeGain(); if (g < D.FOUND_MIN) return { ok: false, why: 'Earn more in this company first' };
      var keep = { cars: S.cars.map(function (c) { c.gal = false; return c; }), seen: S.seen, ach: S.ach, races: S.races, fp: S.fp + g, fpAll: S.fpAll + g, fpOff: S.fpOff, cups: S.cups, objV: S.objV, fpUp: S.fpUp, plans: Object.assign({}, S.plans, S.built), stats: S.stats, life: S.life, redeemed: S.redeemed, boosts: S.boosts, gifts: S.gifts, set: S.set, uidN: S.uidN, obj: S.obj, steps: S.steps, achP: S.achP, cycleN: S.cycleN + 1, jobs: S.jobs, barn: S.barn, auto: Object.assign({}, S.auto, { pot: 0 }), contracts: { offer: [], active: [], done: S.contracts.done } };
      var n = fresh();
      for (var k in n) S[k] = n[k];
      for (k in keep) S[k] = keep[k];
      S.cash = 500 * fpl('capital'); S.flow = [0, 0, 0]; S.oldRun = S.midRun = 0;
      if (fpl('garage')) { S.built.tools = 1; S.built.bay2 = 1; }
      if (fpl('crew')) startCrew();
      S.stats.prestige++; srcRate = {}; srcSum = {}; srcW = 0; win = []; winSum = 0; winT = 0; flow0 = flow1 = 0; core.rate = 0; svc = 0; svcSum = 0;   // (the old company's last second counted as the new one's income)
      core.gift = null; giftT = D.GIFT.min; luckyDue = false; core.combo.n = 0; slack = {}; burst = {}; slackNext = {}; run = null;   // nothing of the old company's lot carries over
      S.lastSeen = now();
      spawnCustomer('bay').bay = 0;
      emit({ t: 'prestige', fp: g });
      return { ok: true, fp: g };
    };
    // Loyal crew: the first mechanic and the cashier are on the books from the first minute (their pads count as built)
    function startCrew() { S.staff.mechanic = Math.max(1, S.staff.mechanic); S.staff.cashier = Math.max(1, S.staff.cashier); S.built.mech1 = 1; S.built.cashier = 1; }
    /* What founding now would do, for the Founder tab and the HUD prompt: the points, the income bonus before and
       after, and whether it is worth it yet: D.WORTH, or already D.STALL.worth when this company has stopped (core.stalled). */
    var stuck = '';   // the building this company got stuck on: said once, it stays said until that is bought or half as far away, so the button does not come and go
    core.stalled = function () {
      var b = core.nextBuild(), k = b ? b.id + S.cups : '', t = b ? core.timeTo(core.padCost(b.id)) : 0;
      if (!(t < Infinity && t > D.STALL.mins * (stuck === k ? 30 : 60))) k = '';   // (Infinity: it makes nothing yet)
      return !!(stuck = k);
    };
    core.foundInfo = function () {
      var g = core.prestigeGain(), a = core.legacyMult(), b = core.legacyMult(g), need = core.foundNeed();
      return { fp: g, mins: D.BACK[Math.min(S.cycleN, D.BACK.length - 1)], ok: g >= D.FOUND_MIN, now: a, after: b, gain: b / a, worth: g >= D.FOUND_MIN && (b / a >= D.WORTH || b / a >= D.STALL.worth && core.stalled()), great: g >= D.FOUND_MIN && b / a >= D.WORTH * 1.5, need: need, pct: need > 0 ? S.life / (S.life + need) : 1 };
    };
    /* A big building (or a Grand Cup) you can pay for now, or within D.FIRST seconds: it goes before a new company, which would take
       it away just as you get there. Its id and whether you have the money, or null. game.js keeps "New company ready" back for it. */
    core.foundFirst = function () {
      var g = core.nextBuild(), t = g && g.open && PAD[g.id].big ? core.timeTo(core.padCost(g.id)) : Infinity;
      return t <= D.FIRST ? { id: g.id, ready: S.cash >= core.padCost(g.id) } : null;
    };
    core.founderCost = function (id) { return FOUND[id].base * ((S.fpUp[id] || 0) + 1); };
    core.founderBuy = function (id) {
      var f = FOUND[id]; if (!f || (S.fpUp[id] || 0) >= f.max) return { ok: false };
      var c = core.founderCost(id); if (S.fp < c) return { ok: false, why: 'Not enough Founder Points' };
      S.fp -= c; S.fpUp[id] = (S.fpUp[id] || 0) + 1;
      if (id === 'garage' && !S.built.tools) { S.built.tools = 1; S.built.bay2 = 1; }
      if (id === 'crew') startCrew();
      return { ok: true };
    };

    // ---------- progress meters for the HUD: pads built, cars collected, and the next big unlock
    core.crewCount = function () { var n = 0; for (var k in S.staff) n += S.staff[k] || 0; return n; };
    core.builtCount = function () { return D.PADS.filter(function (p) { return S.built[p.id]; }).length; };
    core.carCount = function () { var o = {}; S.cars.forEach(function (c) { if (!CAR[c.id].perk) o[c.id] = 1; }); return Object.keys(o).length; };
    core.carTotal = D.CARS.filter(function (c) { return !c.perk; }).length;
    // the next pad to build, in order (the HUD's "Next: Tool rack 72%" bar fills with your cash as you earn); then the next Grand Cup
    core.nextGoal = function () {
      for (var i = 0; i < D.PADS.length; i++) {
        var p = D.PADS[i], st = core.padState(p.id); if (st !== 'open' && st !== 'locked') continue;
        return { id: p.id, name: p.name, big: !!p.big, open: st === 'open', lvl: st === 'locked' ? p.lvl : 0, pct: Math.min(1, S.cash / core.padCost(p.id)) };
      }
      if (core.padState(D.CUP.id) === 'open') return { id: D.CUP.id, name: D.CUP.name, n: S.cups + 1, big: true, open: true, lvl: 0, pct: Math.min(1, S.cash / core.cupCost()) };
      return null;
    };

    // ---------- hooks for the site wallet (see the top of this file and README)
    core.setPerks = function (p) {
      p = p || {};
      ['x2', 'auto', 'speed', 'vip', 'offline', 'car', 'mega', 'crew1', 'crew2', 'crew3'].forEach(function (k) { core.perks[k] = !!p[k]; });
      if (core.perks.auto && S.till > 0) { S.cash += S.till; S.till = 0; }
      emit({ t: 'perks' });
    };
    core.addBoost = function (id, mult, seconds) {
      id = String(id || 'boost').slice(0, 40); mult = Number(mult); seconds = Number(seconds);
      if (!(mult > 0 && mult <= 100) || !(seconds > 0)) return false;
      var t = now(), b = S.boosts[id];
      if (b && b.until > t) b.until += seconds * 1000; else S.boosts[id] = { mult: mult, until: t + seconds * 1000 };
      emit({ t: 'boost', id: id }); return true;
    };
    core.activeBoosts = function () { var t = now(), out = []; for (var k in S.boosts) if (S.boosts[k].until > t) out.push({ id: k, mult: S.boosts[k].mult, left: (S.boosts[k].until - t) / 1000 }); return out; };
    // cash packs. running (the free-cash ad): only what is really coming in now
    core.cashFor = function (seconds, running) { return T.safe(seconds) * (running ? Math.max(core.steadyRate(), 0.5) : core.expectRate()); };
    // past the first minutes (the garage is expanded, or this is not the first company): the game offers ads and Buy now
    core.settled = function () { return S.stats.prestige > 0 || has('expand'); };
    core.grant = function (cash, why) {   // paid or gifted cash: into cash only, never into the Founder Points valuation
      cash = T.safe(cash); if (!cash) return 0;
      S.cash += cash; emit({ t: 'grant', amt: cash, why: why || '' }); return cash;
    };
    Object.defineProperty(core, 'redeemed', { get: function () { return S.redeemed; } });
    core.redeem = function (id, fn) {
      id = String(id); if (!id || S.redeemed.indexOf(id) >= 0) return false;
      S.redeemed.push(id); if (S.redeemed.length > 200) S.redeemed.splice(0, S.redeemed.length - 200);
      if (fn) fn(core);
      return true;
    };

    core.jobs = Jobs(core, Daily);   // the three jobs a day (js/jobs.js)
    core.barn = Barn(core, winBarn);   // the wrecks you rebuild by hand (js/barn.js)
    // the very first customer is already parked in the first bay, so there's something to do at once
    if (!saved) { var c0 = spawnCustomer('bay'); c0.bay = 0; c0.job = 'wash'; c0.model = 'sprig'; c0.col = '#ff3d6e'; S.arriveT = 1.5; }
    refreshOffers();
    core._lvl = core.repLevel();
    return core;
  }

  /* The page's one way to write the save (game.js). save() runs every 5 s, after each purchase and as the page closes;
     replace(code) puts a pasted save code in its place, and wipe() deletes it. After either one the page reloads, and
     nothing it still holds may be written over the result, so save() does nothing from then on. */
  function makeSaver(store, core) {
    var api = {
      done: false,
      save: function () { if (api.done) return false; core.touch(); return store.save(core.S); },
      replace: function (text) {
        var o = store.importText(text); if (!o || api.done) return false;
        api.save(); store.shelve(core.S.life);
        api.done = !!store.save(sanitize(o)); return api.done;
      },
      // the game played until now goes on the shelf first (tycoon.js, OLD GAMES); back() puts one of those back
      wipe: function () { if (api.done) return; api.save(); store.shelve(core.S.life); api.done = true; store.wipe(); },
      back: function (id) { if (api.done) return false; api.save(); api.done = !!store.swap(id, core.S.life); return api.done; }
    };
    return api;
  }

  var api = { makeCore: makeCore, makeSaver: makeSaver, sanitize: sanitize, migrate: migrate, VERSION: VERSION, fresh: fresh };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else { root.GH = root.GH || {}; for (var k in api) root.GH[k] = api[k]; }
})(typeof window !== 'undefined' ? window : globalThis);
