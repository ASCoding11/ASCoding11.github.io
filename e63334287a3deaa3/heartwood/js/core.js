/*
 * Idle Woodshop Tycoon economy and world rules. No drawing here, so node runs it for the tests (test.js).
 *
 * The camp is a little world on the x/z plane (map and numbers in data.js). core.step(dt, input) moves your lumberjack
 * (input = { mx, mz }, a direction of length 0..1) and does everything that happens by standing somewhere:
 *   near a tree        your axe swings by itself; when the tree falls its logs jump onto your back (the stack)
 *   a drop zone        logs go into the sawmill, planks into the workshop, one by one
 *   an output pile     the planks or furniture there jump onto your stack (with something else in your arms only when you
 *                      stop there, so nobody loads up by brushing past on the way to somewhere else)
 *   the market         planks and furniture are sold; the money lands on the counter
 *   the cash zone      the counter's money goes into your cash
 *   a pad              after a second of standing STILL on it your cash runs into it; full, it builds what it names (or
 *                      levels it up, once: step off and on again for the next). Walking over one never costs anything
 * Helpers (each one bought on a pad, at a price that climbs with every hire) do the same jobs on their own: lumberjacks
 * chop and carry logs to the sawmill, a sawyer and a carpenter run the machines faster and make what comes out worth
 * more, carriers and forklift drivers move planks and furniture on, a cashier banks the counter, a foreman wakes up
 * slackers. They are what earns while you are away.
 * SLACKING (data.js D.SLACK): now and then a helper stops to nap, play on their phone or lean on their axe, and their
 * work stops until you walk up to them (they hurry at x2 for a few seconds) or they get up by themselves. A Coffee stand
 * makes it rarer and turns some of it into short coffee breaks; a foreman wakes slackers for you. Slacking only happens
 * while you play: away earnings and skipTime count every helper as working.
 * Everything runs on a fixed 0.1 s step (game.js uses Tycoon.stepper), so it is the same at any frame rate.
 * Things that happen are pushed to core.ev ({ e: 'fell', ... }) for the drawing and the sound, which empty it.
 *
 * MONEY. An item is [kind, v]: v is its log's value (species v). Sold, it pays v x kind mult (log 1, plank 3,
 * furniture 9) x (1 + 25% per Better prices level) x Legacy (1 + 10% a point) x 2 with 2x Profits x timed boosts.
 * `run` is this run's earnings (for Legacy), `life` all earnings ever.
 *
 * BEST WOOD FIRST. The whole camp works the dearest wood it has: every pile (a machine's input and output, the
 * market shelf) is kept sorted by value, machines and carriers take the dearest first, a full pile lets a dearer item
 * push out its cheapest one, lumberjacks walk to the best grove with a free tree (whichever grove they were hired in),
 * and customers mostly ask for your newest wood. So each new wood takes over from the one before, and a fresh camp
 * after a Legacy starts again from pine. core.woodShare() says how much of the last minute's sales each wood made.
 *
 * LEGACY. Starting a new camp turns this run's earnings into Legacy points (+10% sales each, for good) and the same
 * number of seeds. Seeds buy the Legacy upgrades (data.js D.LUP), which also last for good.
 *
 * SHOP HOOKS (tycoon-shop.js):
 *   setPerks({x2, auto, speed, storage, offline, tool, mega, crew1..3})  not saved; set on each load; the numbers are
 *       D.PERK. x2: sales x2. auto: the counter banks itself, output piles fly to you from further away, customers tip.
 *       speed: helpers, machines and your axe 1.5x, your boots 1.2x, trees grow back 1.5x as fast. storage: your stack,
 *       helpers' loads and every pile x2, sales +20%. offline: away pay at 100% for up to 6 h (else 50%
 *       for up to 3 h). tool: Golden Axes for the whole camp: hits x2, and every 4th tree gives logs worth double. mega:
 *       Mega Profits, sales x2 again (x4 with x2). crew1-3: Extra Hands, each a free extra helper of every kind already
 *       hired (extraOf; lumberjacks per grove, carriers, forklift drivers, the foreman; the extra lumberjacks keep to the best wood) and sales +20%. Other keys are ignored.
 *       Trees are what limits a grown camp, so more hands or bigger loads alone soon add nothing: every pass has a part
 *       that counts at every stage (measured: README, Tycoon perks).
 *   addBoost(id, mult, seconds)   a timed sales boost (saved, ticks in real time and while away; same id extends).
 *   cashFor(seconds)              seconds x this camp's average income over its last five minutes of play (S.inc, saved, so
 *                                 the figure on a cash pack barely moves while it is read); never under 0.5 a second. A new
 *                                 camp starts it from nothing.
 *   settled()                     past the first minutes (the forest is open, or this isn't the first camp): ads and Buy
 *                                 now are not offered before.
 *   grant(cash, why)              adds cash only (not to this run's earnings, so it never inflates Legacy).
 *   skipTime(seconds)             the away calculation at 100%, paid now, returns the summary.
 *   redeem(id, fn)                runs fn once per receipt id, ever (the last 200 ids are kept in the save).
 */
(function (root) {
  'use strict';
  var T = root.Tycoon || (typeof require === 'function' ? require('../../tycoon.js') : null);
  var D = (root.HW && root.HW.DATA) || (typeof require === 'function' ? require('./data.js') : null);
  var Daily = root.TycoonJobs || (typeof require === 'function' ? require('../../tycoon-jobs.js') : null), Jobs = root.HWJobs || (typeof require === 'function' ? require('./jobs.js') : null);
  var House = root.HWHouse || (typeof require === 'function' ? require('./house.js') : null);
  var Boat = root.HWBoat || (typeof require === 'function' ? require('./boat.js') : null);
  var River = root.HWRiver || (typeof require === 'function' ? require('./river.js') : null);
  var Badges = root.HWBadges || (typeof require === 'function' ? require('./badges.js') : null);
  var DT = 0.1, KIND_ORDER = ['log', 'plank', 'furn'];
  var EXTRA_KIND = { jack: 1, carry: 1, fork: 1, boss: 1 };   // hires an Extra Hands pass adds one more of

  function num(v, d) { return (typeof v === 'number' && isFinite(v) && v >= 0) ? v : d; }
  function dist(ax, az, bx, bz) { var dx = ax - bx, dz = az - bz; return Math.sqrt(dx * dx + dz * dz); }
  var PAD = {}; D.PADS.forEach(function (p) { PAD[p.id] = p; });
  var AREA = {}; D.AREAS.forEach(function (a) { AREA[a.id] = a; });
  AREA.far = { id: 'far', name: 'The far bank', rect: D.FAR.rect, pad: 'bridge' };   // over the river: not one of the camp's areas (no fences, no more customers)
  var FOREVER = ['lodge', 'bridge', 'logrun'];   // pads a new camp keeps
  // the wood an item is made of, from its value: the dearest wood whose log value is not above it
  function spOf(v) { var w = D.WOODS[0]; for (var i = 0; i < D.WOODS.length; i++) if (D.SPECIES[D.WOODS[i]].v <= v * 1.0001) w = D.WOODS[i]; return w; }

  function makeCore() {
    var core = { D: D, T: T, DT: DT, PAD: PAD, AREA: AREA };
    var S, H = [], ev = [], perks = { x2: false, auto: false, speed: false, storage: false, offline: false, tool: false, mega: false, crew1: false, crew2: false, crew3: false };
    var offlineMode = false, offTally = 0, offBase = 0, revBuckets = [], revAcc = 0, revT = 0, autoT = 0, woodRev = {}, kindRev = { furn: 0, plank: 0, you: 0, crew: 0, sec: 0 };
    core.ev = ev;
    // the jobs of the day hear every event the moment it happens (js/jobs.js)
    Object.defineProperty(ev, 'push', { value: function (e) { if (core.jobs) core.jobs.hear(e); if (core.badges) core.badges.hear(e); return Array.prototype.push.call(ev, e); } });
    core.spOf = spOf;
    core.H = H;

    // ------------------------------------------------------------------ state
    function fresh() {
      var s = {
        v: 1, cash: 0, counter: 0, run: 0, life: 0, legacy: 0, legacyEver: 0, prestiges: 0,
        seeds: 0, lup: {}, runT: 0, lastT: 0,   // Legacy: seeds to spend, upgrade levels, this camp's play time and the one before's
        p: { x: D.PLAYER.start[0], z: D.PLAYER.start[1], vx: 0, vz: 0, fx: 0, fz: 1, stack: [], sw: 0, xt: 0, pad: '', padT: 0, chop: -1, far: -1, farT: 0, star: -1, door: -1, giant: -1 },
        trees: D.TREES.map(function (t) { return { st: 0, hp: D.SPECIES[t.sp].hp, left: 0, t: 0 }; }),
        pads: {}, sts: {}, boosts: {},
        stats: { sold: 0, felled: 0, logs: 0, pads: 0, banked: 0, woken: 0, served: 0, orders: 0 },
        tut: 0, lastSeen: 0, redeemed: [], playTime: 0, tips: 0,
        mk: { stock: [], n: 0, line: D.SHOP.start, t: 0, sv: 0 },
        ord: null,   // the big order (D.ORDER): { w: whose, n: pieces, got, t: seconds of play it has taken, pay }, and from the second choice on what newOrder says
        shops: [],   // how many orders each shop of D.ORDER.who has had
        bal: D.BAL, lg0: 0, inc: 0, incT: 0,   // which price list this save was made with (see oldPrices), Legacy already earned under the old one, average income and the seconds behind it
        jobs: null,   // today's three jobs (../tycoon-jobs.js); null = new today
        th: null,     // the treehouse (house.js); null = not begun
        boat: null,   // the river boat and its presents (boat.js); null = not heard of yet
        far: null,    // the far bank: giant trees and the log run (river.js); null = not there yet
        bdg: null,    // the camp badges (badges.js); null = nothing counted yet
        hall: [],     // who lives in the Makers' House (ids of D.MAKERS), in the order they moved in
        set: { q: '', sfx: 0.8, mus: 0.45, mute: false, sci: false }
      };
      for (var k in D.STATIONS) s.sts[k] = { inq: [], out: [], t: 0 };
      return s;
    }
    core.reset = function (keepLegacy) {
      var old = S;
      S = fresh();
      if (keepLegacy && old) ['life', 'legacy', 'legacyEver', 'prestiges', 'seeds', 'lup', 'lastT', 'set', 'redeemed', 'boosts', 'playTime', 'tut', 'tips', 'jobs', 'th', 'boat', 'far', 'shops', 'bdg'].forEach(function (k) { S[k] = old[k]; });
      if (keepLegacy && old) FOREVER.forEach(function (id) { if (old.pads[id]) S.pads[id] = { lv: old.pads[id].lv, paid: 0 }; });   // the Great Lodge and the far bank stand for good
      core.river.halt();
      core.S = S; woodRev = {}; kindRev = { furn: 0, plank: 0, you: 0, crew: 0, sec: 0 };
      H.length = 0; syncHelpers(true); lineUp();
      return S;
    };

    // load a saved object; every field is checked, so a broken or edited save can't break the game
    function items(a, max) {
      var out = [];
      if (!Array.isArray(a)) return out;
      for (var i = 0; i < a.length && out.length < max; i++) {
        var it = a[i];
        if (Array.isArray(it) && D.KINDS[it[0]] && typeof it[1] === 'number' && isFinite(it[1]) && it[1] > 0) out.push([it[0], it[1]]);
      }
      return out;
    }
    core.load = function (o) {
      var f = fresh();
      if (!o || typeof o !== 'object') { core.reset(false); return false; }
      ['cash', 'counter', 'run', 'life', 'legacy', 'legacyEver', 'prestiges', 'tut', 'lastSeen', 'playTime', 'tips', 'runT', 'lastT', 'lg0', 'inc', 'incT'].forEach(function (k) { f[k] = num(o[k], f[k]); });
      f.legacy = Math.floor(f.legacy); f.tut = Math.floor(f.tut); f.tips = Math.floor(f.tips) & 255;
      // seeds came after Legacy: a save from before them gets one for every point it has earned
      f.seeds = Math.floor(typeof o.seeds === 'number' ? num(o.seeds, 0) : f.legacy);
      if (o.lup && typeof o.lup === 'object') D.LUP.forEach(function (u) { var lv = Math.min(u.max, Math.floor(num(o.lup[u.id], 0))); if (lv > 0) f.lup[u.id] = lv; });
      if (o.stats && typeof o.stats === 'object') for (var j in f.stats) f.stats[j] = num(o.stats[j], 0);
      if (o.set && typeof o.set === 'object') { f.set.q = /^(low|medium|high)$/.test(o.set.q) ? o.set.q : ''; f.set.sfx = Math.min(1, num(o.set.sfx, 0.8)); f.set.mus = Math.min(1, num(o.set.mus, 0.45)); f.set.mute = o.set.mute === true; f.set.sci = !!o.set.sci; }
      if (o.boosts && typeof o.boosts === 'object') for (var b in o.boosts) { var x = o.boosts[b]; if (x && num(x.t, 0) > 0 && num(x.mult, 0) > 0) f.boosts[b] = { mult: x.mult, t: x.t }; }
      if (o.ord && typeof o.ord === 'object' && num(o.ord.n, 0) >= 1) f.ord = { w: Math.floor(num(o.ord.w, 0)) % D.ORDER.who.length, n: Math.min(D.ORDER.max, Math.floor(o.ord.n)), got: Math.floor(num(o.ord.got, 0)), t: num(o.ord.t, 0), pay: num(o.ord.pay, 0) };
      if (f.ord) moreOrder(f.ord, o.ord);
      if (Array.isArray(o.shops) && o.shops.length) f.shops = D.ORDER.who.map(function (w, i) { return Math.floor(num(o.shops[i], 0)); });
      f.jobs = Daily.clean(o.jobs); f.th = House.clean(o.th); f.boat = Boat.clean(o.boat); f.far = River.clean(o.far); f.bdg = Badges.clean(o.bdg);
      if (Array.isArray(o.hall)) o.hall.forEach(function (id) { if (MAKER[id] && f.hall.indexOf(id) < 0) f.hall.push(id); });
      if (Array.isArray(o.redeemed)) f.redeemed = o.redeemed.filter(function (s) { return typeof s === 'string'; }).slice(-200);
      if (o.pads && typeof o.pads === 'object') D.PADS.forEach(function (p) {
        var v = o.pads[p.id]; if (!Array.isArray(v)) return;
        // hires keep up to max + every Extra Hands pass (passes are set after loading, and a hire is never taken away)
        var lv = Math.min((p.max || 1) + (EXTRA_KIND[p.kind] ? D.EXTRA : 0), Math.floor(num(v[0], 0))), paid = num(v[1], 0);
        if (lv > 0 || paid > 0) f.pads[p.id] = { lv: lv, paid: Math.min(paid, padCostAt(p, lv)) };
        if (p.id === 'forest' || p.id === 'sawyer') { if (lv < 1) f.cash += Math.max(0, paid - padCostAt(p, 0)); }   // these two became cheaper (December 2026): what was put in too much comes back
      });
      S = f; core.S = S; revBuckets.length = 0; revAcc = 0; core.river.halt();
      f.hall.length = Math.min(f.hall.length, padLv('makers'));
      if (!(o.bal >= 2)) oldPrices();
      if (!(o.bal >= 3)) lodgeParts(num(((o.pads || {}).lodge || [])[1], 0));
      // Bigger Yards may not be on yet when a save loads (signed out, a new browser): keep what its double piles held
      var full = 2 / storeMult();
      if (o.p && typeof o.p === 'object') {
        var px = o.p.x, pz = o.p.z;
        if (typeof px === 'number' && typeof pz === 'number' && isFinite(px) && isFinite(pz) && walkable(px, pz)) { f.p.x = px; f.p.z = pz; }
        f.p.stack = items(o.p.stack, stackCap() * full);
      }
      if (Array.isArray(o.trees)) o.trees.forEach(function (t, i) {
        if (!f.trees[i] || !Array.isArray(t)) return;
        var sp = D.SPECIES[D.TREES[i].sp], st = Math.floor(num(t[0], 0));
        if (!(st >= 0 && st <= 2)) st = 0;
        f.trees[i] = { st: st, hp: Math.max(0, Math.min(sp.hp, num(t[1], sp.hp))), left: Math.min(sp.logs, Math.floor(num(t[2], 0))), t: Math.min(sp.regrow, num(t[3], 0)), g: t[4] === 1 ? 1 : 0 };
        if (st === 0 && !f.trees[i].hp) f.trees[i].hp = sp.hp;
        if (st === 1 && !f.trees[i].left) { f.trees[i].st = 2; f.trees[i].t = sp.regrow; }
      });
      if (o.sts && typeof o.sts === 'object') for (var k in D.STATIONS) {
        var so = o.sts[k]; if (!so || typeof so !== 'object') continue;
        var sd = D.STATIONS[k];
        f.sts[k] = { inq: items((so.inq || []).map(function (v) { return [sd.from, v]; }), stCap(k) * full).map(function (it) { return it[1]; }).sort(byNum),
                     out: items((so.out || []).map(function (v) { return [sd.to, v]; }), stOutCap(k) * full).map(function (it) { return it[1]; }).sort(byNum), t: 0 };
      }
      if (o.mk && typeof o.mk === 'object') {
        f.mk.n = Math.max(0, Math.floor(num(o.mk.n, 0))); f.mk.line = Math.max(0, Math.min(D.SHOP.lineMax, Math.floor(num(o.mk.line, D.SHOP.start))));
        f.mk.sv = Math.max(0, Math.min(0.99, num(o.mk.sv, 0))); f.mk.stock = items(o.mk.stock, D.SHOP.stock * 2).sort(byWorth);
      }
      H.length = 0; syncHelpers(true); lineUp();
      // what each helper was carrying (hl: [role, grove, number, load])
      if (Array.isArray(o.hl)) o.hl.forEach(function (v) {
        if (!Array.isArray(v)) return;
        H.forEach(function (h) { if (h.role === v[0] && h.grove === v[1] && h.n === v[2] && LOADS[h.role]) h.carry = items(v[3], helperCap() * full * (h.role === 'fork' ? D.HELPER.forkCap : 1)); });
      });
      return true;
    };
    var LOADS = { jack: 1, carry: 1, fork: 1 };
    // A save from before the December 2026 price list (D.OLDC): every pad it can already see keeps yesterday's price (the
    // difference counts as paid in), and Legacy already earned in this camp is still there to take. Built pads stay built.
    function oldPrices() {
      D.PADS.forEach(function (p) {
        var c = D.OLDC[p.id]; if (!c || !padVisible(p)) return;
        var lv = padLv(p.id), now = padCostAt(p, lv), was = Math.ceil(c * Math.pow(p.g || 1, lv)), rec = S.pads[p.id] || (S.pads[p.id] = { lv: 0, paid: 0 });
        if (now > was) rec.paid = Math.max(rec.paid, now - Math.max(0, was - rec.paid));
      });
      S.lg0 = S.run >= D.LEGACY.unit ? T.prestige(S.run, D.LEGACY.unit) : 0;
      S.bal = D.BAL;
    }
    // A save from before the Great Lodge came in parts: its floors are three levels each now, and what was put in for the next one
    // buys as many parts of it as it is enough for (the rest stays in the pad).
    function lodgeParts(paid) {
      var r = S.pads.lodge; S.bal = D.BAL; if (!r) return;
      r.lv = Math.min(PAD.lodge.max, r.lv * D.LODGE.parts);
      while (r.lv < PAD.lodge.max && paid >= padCostAt(PAD.lodge, r.lv)) paid -= padCostAt(PAD.lodge, r.lv++);
      r.paid = Math.max(0, paid);
    }
    core.save = function () {
      var o = {};
      ['cash', 'counter', 'run', 'life', 'legacy', 'legacyEver', 'prestiges', 'seeds', 'lup', 'runT', 'lastT', 'tut', 'lastSeen', 'playTime', 'tips', 'stats', 'set', 'boosts', 'redeemed', 'bal', 'lg0', 'inc', 'incT', 'ord', 'shops', 'jobs', 'th', 'boat', 'far', 'hall', 'bdg'].forEach(function (k) { o[k] = S[k]; });
      o.p = { x: +S.p.x.toFixed(2), z: +S.p.z.toFixed(2), stack: S.p.stack.map(function (it) { return [it[0], it[1]]; }) };
      o.trees = S.trees.map(function (t) { var a = [t.st, +t.hp.toFixed(2), t.left, +t.t.toFixed(1)]; if (t.g) a.push(1); return a; });
      o.pads = {}; D.PADS.forEach(function (p) { var v = S.pads[p.id]; if (v) o.pads[p.id] = [v.lv, v.paid]; });
      o.sts = {}; for (var k in S.sts) o.sts[k] = { inq: S.sts[k].inq.slice(), out: S.sts[k].out.slice() };
      o.mk = { stock: S.mk.stock.map(function (it) { return [it[0], it[1]]; }), n: S.mk.n, line: C.length, sv: +S.mk.sv.toFixed(2) };
      o.hl = H.filter(function (h) { return h.carry.length; }).map(function (h) { return [h.role, h.grove, h.n, h.carry]; });
      return JSON.parse(JSON.stringify(o));
    };

    // ------------------------------------------------------------------ rules that read the state
    function padLv(id) { return S.pads[id] ? S.pads[id].lv : 0; }
    // LEGACY UPGRADES (D.LUP): levels kept for good, bought with seeds
    var LUP = {}; D.LUP.forEach(function (u) { LUP[u.id] = u; });
    function lup(id) { return (S.lup && S.lup[id]) || 0; }
    function lupMult(id) { return 1 + LUP[id].per * lup(id); }
    core.lup = lup; core.LUP = LUP;
    core.lupCost = function (id) { var u = LUP[id]; return !u || lup(id) >= u.max ? Infinity : Math.ceil(u.c * Math.pow(2, lup(id))); };
    core.buyLup = function (id) {
      var c = core.lupCost(id); if (!isFinite(c) || !(S.seeds >= c)) return false;
      S.seeds -= c; S.lup[id] = lup(id) + 1;
      ev.push({ e: 'lup', id: id, lv: S.lup[id] });
      // what a new camp begins with works in this one too, from now: nobody pays for something and gets nothing
      if (id === 'start') core.grant(LUP.start.cash[S.lup.start - 1], 'start');
      if (id === 'friends') { friends(); syncHelpers(false); }
      return true;
    };
    // EXTRA HANDS (crew1-3): each pass is one more of every helper already hired on a pad (lumberjacks per grove, carriers,
    // forklift drivers, the foreman), free and at once. Single posts (cashier, sawyer, carpenter) stay one. Until December
    // 2026 a pass was only room for one more, paid in game cash: a camp that hired past the max that way keeps them all.
    function crewExtra() { return (perks.crew1 ? 1 : 0) + (perks.crew2 ? 1 : 0) + (perks.crew3 ? 1 : 0); }
    function padMax(p) { return p.max || 1; }
    function extraOf(id) { var p = PAD[id], lv = padLv(id); return EXTRA_KIND[p.kind] && lv ? Math.max(0, padMax(p) + crewExtra() - Math.max(lv, padMax(p))) : 0; }
    core.extraOf = extraOf;
    core.padMax = function (id) { return PAD[id] ? padMax(PAD[id]) : 0; };
    core.baseMax = function (id) { return PAD[id] ? PAD[id].max || 1 : 0; };
    core.crewExtra = crewExtra;
    core.canExtra = function (id) { var p = PAD[id]; return !!p && !!EXTRA_KIND[p.kind]; };
    function padCostAt(p, lv) { return Math.ceil(p.c * Math.pow(p.g || 1, lv)); }
    function padDone(id) { return padLv(id) > 0; }
    function areaOpen(id) { var a = AREA[id]; return !!a && (!a.pad || padDone(a.pad)) && (id !== 'far' || padDone('forest')); }
    function stOpen(k) { var sd = D.STATIONS[k]; return areaOpen(sd.area) && (!sd.req || padDone(sd.req)); }
    function treeOn(i) { var t = D.TREES[i]; return areaOpen(t.a) && (!t.req || padDone(t.req)); }
    function padVisible(p) {
      if (!areaOpen(p.a) || padLv(p.id) >= padMax(p)) return false;
      for (var i = 0; i < p.req.length; i++) { var r = p.req[i]; if (r === '@sold' ? !(S.stats.sold > 0) : !padDone(r)) return false; }
      return true;
    }
    var spdPerk = function () { return perks.speed ? 1.5 : 1; };
    function storeMult() { return perks.storage ? 2 : 1; }
    function stackCap() { return (D.PLAYER.cap + D.PLAYER.capPer * padLv('pack') + LUP.arms.cap * lup('arms')) * storeMult(); }
    function stCap(k) { return D.STATIONS[k].cap * storeMult(); }
    function stOutCap(k) { return D.STATIONS[k].outCap * storeMult(); }
    function stRate(k) { var sd = D.STATIONS[k]; return (1 + D.UPG.spd * padLv(sd.spd)) * spdPerk() * (opWorking(k) ? D.OP.speed : 1) / sd.t; }   // items a second
    function moveSpeed() { return D.PLAYER.speed * (1 + D.PLAYER.bootsPer * padLv('boots')) * (perks.speed ? 1.2 : 1); }
    function dmg() { return D.PLAYER.dmg * Math.pow(D.PLAYER.axeMult, padLv('axe')) * (1 + LUP.arms.dmg * lup('arms')) * (perks.tool ? 2 : 1); }
    function swingTime() { return D.PLAYER.swing / spdPerk(); }
    function crewLv() { return padLv('crew'); }
    function crewMult() { return (1 + D.HELPER.crewSpeed * crewLv()) * lupMult('crew'); }   // how fast helpers walk, chop and serve
    function helperSpeed() { return D.HELPER.speed * crewMult() * spdPerk(); }
    function regrow(sp) { return sp.regrow / lupMult('roots') / maker('garden') / (1 + D.UPG.nursery * padLv('nursery')) / (perks.speed ? D.PERK.grow : 1); }
    function helperCap() { return (D.HELPER.cap + crewLv() + D.HELPER.bagsPer * padLv('bags')) * storeMult(); }
    // a helper who is slacking right now (never while away: away pay counts everyone as working)
    function slacking(h) { return !offlineMode && h.slack > 0; }
    function hurry(h) { return !offlineMode && h.burst > 0 ? D.SLACK.burstMult : 1; }
    function opWorking(k) { for (var i = 0; i < H.length; i++) { var h = H[i]; if (h.role === 'op' && h.st === k) return !!h.at && !slacking(h); } return false; }
    core.opWorking = opWorking; core.slacking = slacking;
    function legacyMult() { return 1 + D.LEGACY.per * S.legacy; }
    function paidMult() { var m = 1; for (var k in S.boosts) m *= S.boosts[k].mult; return m; }
    function priceMult() { return (1 + D.UPG.price * padLv('price')) * (1 + D.UPG.kiln * padLv('kiln')) * legacyMult() * lupMult('fortune') * lodgeMult() * core.house.mult() * core.boat.mult() * core.badges.mult() * (perks.x2 ? 2 : 1) * (perks.mega ? 2 : 1) * (perks.auto ? D.PERK.tip : 1) * (perks.storage ? D.PERK.yards : 1) * Math.pow(D.PERK.hands, crewExtra()); }
    // THE GREAT LODGE: the building that is never finished. A floor at a time, each one +D.LODGE.per on every sale, and it
    // stays up when a new camp starts.
    function lodgeMult() { return 1 + D.LODGE.per * padLv('lodge'); }
    core.lodgeMult = lodgeMult;
    // THE MAKERS' HOUSE (D.MAKERS): every floor of it is room for one more of them, and the player says who. They stay as
    // long as the camp does.
    var MAKER = {}; D.MAKERS.forEach(function (m) { MAKER[m.id] = m; });
    function maker(id) { return S.hall.indexOf(id) >= 0 ? 1 + MAKER[id].per : 1; }
    core.hall = {
      rooms: function () { return Math.max(0, padLv('makers') - S.hall.length); },
      wants: function () { return core.hall.rooms() > 0 && core.hall.free().length > 0; },
      free: function () { return D.MAKERS.map(function (m) { return m.id; }).filter(function (id) { return S.hall.indexOf(id) < 0; }); },
      choose: function (id) { if (!MAKER[id] || S.hall.indexOf(id) >= 0 || !core.hall.rooms()) return false; S.hall.push(id); ev.push({ e: 'hall', id: id, n: S.hall.length }); return true; },
      // what the camp is like now, one figure for each of them, for the card (null: nothing to say yet): furniture's share of the
      // last few minutes' sales, how many of the customers you served, what share of its pay the camp makes while you are away,
      // [trees still growing back, all of them], what the order you are filling pays
      facts: function () {
        var k = kindRev, t = k.sec > 40 && k.furn + k.plank, sv = k.sec > 40 && k.you + k.crew, on = 0, off = 0;   // (after a load or a new camp: not until there is enough to go by)
        S.trees.forEach(function (tr, i) { if (treeOn(i)) { on++; if (tr.st) off++; } });
        return { carver: t ? k.furn / t : null, fiddler: sv ? k.you / sv : null, guard: core.offlineEff(), garden: [off, on], clerk: S.ord && S.ord.pay > 0 ? S.ord.pay : null };
      }
    };
    // what an order pays (the one you are filling, or o): more with a Clerk, more for a shop that has had orders before, and less for one that is late
    core.orderPay = function (o) { o = o || S.ord; return o ? Math.ceil((o.secs && S.ord === o && o.t > o.secs ? o.late : o.pay) * maker('clerk') * (1 + D.ORDER.loyal * Math.min(D.ORDER.most, S.shops[o.w] || 0))) : 0; };
    function saleValue(it) { return it[1] * D.KINDS[it[0]].mult * (it[0] === 'furn' ? (1 + D.UPG.carve * padLv('carve')) * maker('carver') : 1) * priceMult() * paidMult(); }
    function autoBank() { return perks.auto || padDone('cashier'); }
    core.padLv = padLv; core.padDone = padDone; core.areaOpen = areaOpen; core.stOpen = stOpen; core.treeOn = treeOn; core.padVisible = padVisible;
    core.padCost = function (id) { var p = PAD[id]; return padLv(id) >= padMax(p) ? Infinity : padCostAt(p, padLv(id)); };
    core.padLeft = function (id) { return Math.max(0, core.padCost(id) - (S.pads[id] ? S.pads[id].paid : 0)); };
    core.padFill = function (id) { var c = core.padCost(id); return isFinite(c) && S.pads[id] ? Math.min(1, S.pads[id].paid / c) : 0; };
    core.stackCap = stackCap; core.stCap = stCap; core.stOutCap = stOutCap; core.stRate = stRate; core.moveSpeed = moveSpeed; core.dmg = dmg;
    core.helperSpeed = helperSpeed; core.helperCap = helperCap; core.legacyMult = legacyMult; core.paidMult = paidMult; core.priceMult = priceMult;
    core.saleValue = saleValue; core.autoBank = autoBank; core.swingTime = swingTime;
    core.visiblePads = function () { return D.PADS.filter(padVisible); };
    core.perks = perks;

    // ------------------------------------------------------------------ space: where you can walk
    // inside an open area, half a unit from its fence; no fence where it meets another open area
    function inRect(r, x, z) { return x >= r[0] && x <= r[1] && z >= r[2] && z <= r[3]; }
    function openAt(x, z, not) { for (var i = 0; i < D.AREAS.length; i++) { var a = D.AREAS[i]; if (a !== not && areaOpen(a.id) && inRect(a.rect, x, z)) return true; } return false; }
    function walkable(x, z) {
      var M = 0.5;
      for (var i = 0; i < D.AREAS.length; i++) {
        var a = D.AREAS[i], r = a.rect;
        if (!areaOpen(a.id) || !inRect(r, x, z)) continue;
        if ((x >= r[0] + M || openAt(x - 1, z, a)) && (x <= r[1] - M || openAt(x + 1, z, a)) &&
            (z >= r[2] + M || openAt(x, z - 1, a)) && (z <= r[3] - M || openAt(x, z + 1, a))) return true;
      }
      if (areaOpen('far')) { r = D.FAR.walk; if (inRect(r, x, z)) return true; r = D.FAR.rect; return x > r[0] + M && x < r[1] - M && z > r[2] + M && z < r[3] - M; }
      return false;
    }
    core.walkable = walkable;
    function edge(a, b, ok) { // the furthest walkable point between a (walkable) and b (not)
      if (!ok(a)) return a;
      for (var i = 0; i < 12; i++) { var m = (a + b) / 2; if (ok(m)) a = m; else b = m; }
      return a;
    }
    function solids() {
      var out = [];
      for (var k in D.STATIONS) if (stOpen(k)) out.push(D.STATIONS[k].body);
      out.push(D.MARKET.body);
      for (k in D.SHEDS) if (padLv(k) > 0) out.push(D.SHEDS[k]);
      if (areaOpen('hills')) out.push(D.HOUSE.body);
      return out;
    }
    core.solids = solids;
    function pushOut(P) {
      var b = solids(), R = 0.45;
      for (var i = 0; i < b.length; i++) {
        var r = b[i];
        var cx = Math.max(r[0], Math.min(r[1], P.x)), cz = Math.max(r[2], Math.min(r[3], P.z));
        var dx = P.x - cx, dz = P.z - cz, d = Math.sqrt(dx * dx + dz * dz);
        if (d < R) {
          if (d < 1e-6) { // inside the box: out the nearest side
            var e = [P.x - r[0], r[1] - P.x, P.z - r[2], r[3] - P.z], m = Math.min.apply(null, e);
            if (m === e[0]) P.x = r[0] - R; else if (m === e[1]) P.x = r[1] + R; else if (m === e[2]) P.z = r[2] - R; else P.z = r[3] + R;
          } else { P.x = cx + dx / d * R; P.z = cz + dz / d * R; }
        }
      }
      core.river.solids().forEach(function (q) { var x = P.x - q[0], z = P.z - q[1], l = Math.sqrt(x * x + z * z), rg = D.FAR.r + 0.35; if (l < rg && l > 1e-6) { P.x = q[0] + x / l * rg; P.z = q[1] + z / l * rg; } });
      for (i = 0; i < D.TREES.length; i++) {
        if (S.trees[i].st !== 0 || !treeOn(i)) continue;
        var t = D.TREES[i], rr = D.SPECIES[t.sp].r + 0.35, ddx = P.x - t.x, ddz = P.z - t.z, dd = Math.sqrt(ddx * ddx + ddz * ddz);
        if (dd < rr && dd > 1e-6) { P.x = t.x + ddx / dd * rr; P.z = t.z + ddz / dd * rr; }
      }
    }
    function moveToward(o, x, z, sp, dt) {
      var dx = x - o.x, dz = z - o.z, d = Math.sqrt(dx * dx + dz * dz), s = sp * dt;
      if (d <= s || d < 1e-6) { o.x = x; o.z = z; return true; }
      o.x += dx / d * s; o.z += dz / d * s; o.fx = dx / d; o.fz = dz / d; o.moving = true;
      return false;
    }

    // helpers walk round the buildings, not through them: if the straight line to where they are going crosses one,
    // they head for the corner that makes the shortest way round it first
    function segHits(ax, az, bx, bz, r, m) {
      var dx = bx - ax, dz = bz - az, p = [-dx, dx, -dz, dz], q = [ax - (r[0] - m), r[1] + m - ax, az - (r[2] - m), r[3] + m - az], t0 = 0, t1 = 1;
      for (var i = 0; i < 4; i++) {
        if (Math.abs(p[i]) < 1e-9) { if (q[i] < 0) return false; continue; }
        var t = q[i] / p[i];
        if (p[i] < 0) { if (t > t1) return false; if (t > t0) t0 = t; } else { if (t < t0) return false; if (t < t1) t1 = t; }
      }
      return t1 - t0 > 1e-6;
    }
    function walkTo(h, x, z, sp, dt) {
      var b = solids(), M = 0.6;
      for (var i = 0; i < b.length; i++) {
        var r = b[i];
        if (!segHits(h.x, h.z, x, z, r, M - 0.12)) continue;
        var cs = [[r[0] - M, r[2] - M], [r[1] + M, r[2] - M], [r[0] - M, r[3] + M], [r[1] + M, r[3] + M]], best = null, bd = 1e9;
        for (var c = 0; c < 4; c++) {
          var d0 = dist(h.x, h.z, cs[c][0], cs[c][1]);
          if (d0 < 0.05 || segHits(h.x, h.z, cs[c][0], cs[c][1], r, M - 0.12)) continue;
          // from that corner: straight on if the way is clear, else by one more corner
          var d1 = Infinity;
          if (!segHits(cs[c][0], cs[c][1], x, z, r, M - 0.12)) d1 = dist(cs[c][0], cs[c][1], x, z);
          else for (var c2 = 0; c2 < 4; c2++) {
            if (c2 === c || segHits(cs[c][0], cs[c][1], cs[c2][0], cs[c2][1], r, M - 0.12) || segHits(cs[c2][0], cs[c2][1], x, z, r, M - 0.12)) continue;
            d1 = Math.min(d1, dist(cs[c][0], cs[c][1], cs[c2][0], cs[c2][1]) + dist(cs[c2][0], cs[c2][1], x, z));
          }
          if (d0 + d1 < bd) { bd = d0 + d1; best = cs[c]; }
        }
        if (best) { moveToward(h, best[0], best[1], sp, dt); return false; }
      }
      return moveToward(h, x, z, sp, dt);
    }
    // where helpers stand to hand things over, so they line up next to a spot instead of piling onto it:
    // an arc round a machine's drop or pick-up spot (side: the angle of its middle), and a place of their own behind the truck
    function arcSpot(pt, k, n, side, fork) {
      var a = fork ? side - (0.75 + 0.75 * k) : side + ((k % n) - (n - 1) / 2) * (2.4 / n), r = fork ? 2.3 : 1.3 + 0.55 * (Math.floor(k / n) % 3);   // (three rows: a full valley has 18 lumberjacks)
      return [pt[0] + Math.cos(a) * r, pt[1] + Math.sin(a) * r];
    }
    function shelfSpot(h) { var a = h.role === 'fork' ? D.SPOTS.dock : D.SPOTS.shelf; return a[h.n % a.length]; }
    core.shelfSpot = shelfSpot; core.arcSpot = arcSpot;

    // ------------------------------------------------------------------ helpers (hired on pads)
    function spawnAt(w) {
      if (w.role === 'jack') { var g = D.PADS.filter(function (p) { return p.kind === 'jack' && p.grove === w.grove; })[0]; return [g.x, g.z]; }
      if (w.role === 'cashier') return D.SPOTS.cashier.slice();
      if (w.pad) return [PAD[w.pad].x, PAD[w.pad].z];
      return [PAD.carry.x, PAD.carry.z];
    }
    // the same "random" every time for the same helper and slack number, without touching the save (no randomness in
    // the economy: the same play gives the same camp)
    function hrand(h, salt) {
      var str = h.role + h.grove + h.st0 + h.n + ':' + h.k + ':' + salt, a = 2166136261;
      for (var i = 0; i < str.length; i++) { a ^= str.charCodeAt(i); a = Math.imul(a, 16777619); }
      a ^= a >>> 13; a = Math.imul(a, 0x5bd1e995); a ^= a >>> 15;
      return (a >>> 0) / 4294967296;
    }
    // gentle: with one or two helpers each slacks every 1–2 minutes; a bigger crew spreads it out so the camp as a
    // whole sees about one slacker every half minute to a minute, never a constant stream
    function slackEvery() {
      var n = 0; for (var i = 0; i < H.length; i++) if (H[i].role !== 'boss') n++;
      return (1 + padLv('coffee')) * (perks.speed ? 2 : 1) * Math.max(1, n / 2);
    }
    function nextSlack(h, first) { var r = first ? D.SLACK.first : D.SLACK.every; return (r[0] + (r[1] - r[0]) * hrand(h, 'every')) * slackEvery(); }
    function syncHelpers(quiet) {
      var want = [];
      D.PADS.forEach(function (p) { if (p.kind === 'jack') for (var i = 0; i < padLv(p.id) + extraOf(p.id); i++) want.push({ role: 'jack', grove: p.grove, n: i }); });
      if (padDone('sawyer')) want.push({ role: 'op', st: 'saw', n: 0, pad: 'sawyer' });
      if (padDone('crafter')) want.push({ role: 'op', st: 'shop', n: 0, pad: 'crafter' });
      for (var c = 0; c < padLv('carry') + extraOf('carry'); c++) want.push({ role: 'carry', n: c });
      for (c = 0; c < padLv('fork') + extraOf('fork'); c++) want.push({ role: 'fork', n: c, pad: 'fork' });
      if (padDone('cashier')) want.push({ role: 'cashier', n: 0 });
      for (c = 0; c < padLv('foreman') + extraOf('foreman'); c++) want.push({ role: 'boss', n: c, pad: 'foreman' });
      // helpers no longer wanted go (an Extra Hands pass switched off: a captain trying the game without passes)
      var ids = {}; want.forEach(function (w) { ids[w.role + '|' + (w.grove || '') + '|' + (w.st || '') + '|' + w.n] = 1; });
      for (var hi = H.length - 1; hi >= 0; hi--) if (!ids[H[hi].role + '|' + H[hi].grove + '|' + H[hi].st0 + '|' + H[hi].n]) H.splice(hi, 1);
      want.forEach(function (w) {
        for (var i = 0; i < H.length; i++) if (H[i].role === w.role && H[i].grove === (w.grove || '') && H[i].st0 === (w.st || '') && H[i].n === w.n) return;
        var at = spawnAt(w);
        var h = { role: w.role, grove: w.grove || '', st0: w.st || '', n: w.n, x: at[0] + (w.n ? 0.8 : 0), z: at[1], fx: 0, fz: 1, st: w.st || 'find', tgt: -1, t: 0, carry: [], sw: 0, moving: false,
          k: 0, slack: 0, mode: '', burst: 0, slackT: 0, at: false };
        h.slackT = nextSlack(h, true);
        H.push(h);
        if (!quiet) ev.push({ e: 'hire', h: H.length - 1, role: w.role });
      });
    }

    // ------------------------------------------------------------------ trees
    function fell(i, by) {
      var tr = S.trees[i], sp = D.SPECIES[D.TREES[i].sp];
      S.stats.felled++;
      tr.st = 1; tr.hp = 0; tr.left = sp.logs; tr.t = 0.85;   // the logs can be picked up once it has fallen, bounced and popped
      tr.g = perks.tool && S.stats.felled % D.PERK.goldEvery === 0 ? 1 : 0;                      // a golden one: logs worth double
      ev.push({ e: 'fell', tree: i, by: by, gold: tr.g }); if (by === -1) handPay();
    }
    function takeLog(i) {
      var tr = S.trees[i], v = D.SPECIES[D.TREES[i].sp].v * (tr.g ? D.PERK.gold : 1);
      tr.left--;
      if (tr.left <= 0) { tr.st = 2; tr.t = regrow(D.SPECIES[D.TREES[i].sp]); }
      return ['log', v];
    }
    function stepTrees(dt) {
      for (var i = 0; i < S.trees.length; i++) {
        var tr = S.trees[i];
        if (tr.st === 1 && tr.t > 0) tr.t = Math.max(0, tr.t - dt);
        else if (tr.st === 2) {
          tr.t -= dt;
          if (tr.t <= 0 && treeOn(i)) {
            // don't grow out of someone standing on the spot
            var t = D.TREES[i], P = S.p;
            if (!offlineMode && dist(P.x, P.z, t.x, t.z) < D.SPECIES[t.sp].r + 0.5) { tr.t = 0.5; continue; }
            tr.st = 0; tr.hp = D.SPECIES[t.sp].hp; tr.t = 0; tr.g = 0;
            ev.push({ e: 'grow', tree: i });
          }
        }
      }
    }

    // ------------------------------------------------------------------ machines and the market
    // BEST WOOD FIRST: piles are kept sorted, cheapest first, so the end of the list is the dearest item. putSorted adds
    // an item in its place; into a full pile it only goes if it is worth more than the cheapest one there, which it
    // pushes out (that one is gone: the camp has moved on to better wood). Returns false if it did not go in.
    function putSorted(list, v, cap, worth) {
      var w = worth ? worth(v) : v, w0;
      if (list.length >= cap) { w0 = worth ? worth(list[0]) : list[0]; if (!(w > w0 * 1.0001)) return false; list.shift(); }
      var i = list.length; while (i > 0 && (worth ? worth(list[i - 1]) : list[i - 1]) > w) i--;
      list.splice(i, 0, v);
      return true;
    }
    function fitsSorted(list, v, cap) { return list.length < cap || v > list[0] * 1.0001; }
    function stepStations(dt) {
      for (var k in D.STATIONS) {
        if (!stOpen(k)) continue;
        var s = S.sts[k], base = 1 / stRate(k), top = s.inq.length - 1, per = base * (s.inq.length ? D.SPECIES[spOf(s.inq[top])].saw : 1);
        var vm = opWorking(k) ? D.OP.value : 1;
        if (!s.inq.length || !fitsSorted(s.out, s.inq[top] * vm, stOutCap(k))) { s.t = Math.min(s.t, per); continue; }
        s.t += dt;
        while (s.t >= per && s.inq.length && fitsSorted(s.out, s.inq[s.inq.length - 1] * vm, stOutCap(k))) {
          s.t -= per; putSorted(s.out, s.inq.pop() * vm, stOutCap(k));
          per = base * (s.inq.length ? D.SPECIES[spOf(s.inq[s.inq.length - 1])].saw : 1);
          if (!offlineMode) ev.push({ e: 'proc', st: k });
        }
      }
    }
    function sell(it, who, info) {
      var v = saleValue(it) * (who === -1 ? maker('fiddler') : 1);
      if (!offlineMode) kindRev[it[0]] += v;
      if (offlineMode) { offTally += v; offBase += v / paidMult(); }
      else S.counter += v;
      S.run += v; S.life += v; S.stats.sold++;
      if (!offlineMode && S.ord) { var od = S.ord; od.a = (od.a || 0) + 1; if (it[0] === 'furn') od.f = (od.f || 0) + 1; if (!od.k || od.k === it[0]) od.got++; }
      revAcc += v;
      var wsp = spOf(it[1]); woodRev[wsp] = (woodRev[wsp] || 0) + v;
      if (!offlineMode) { var e = { e: 'sell', v: v, k: it[0], who: who }; e.sp = spOf(it[1]); if (info) { e.c = info.c; e.from = info.from; e.n = info.n; } ev.push(e); }
      return v;
    }
    // the next big order: what the last one's pace sells in D.ORDER.secs, never more than 3 times or less than a third of it.
    // More fields than the ones above, all optional: a, f everything and the furniture sold since it began; k only this kind of thing
    // counts; secs, late it pays `late` when it took longer; b how many pieces it would be without anything special; r whose turn
    // it was; alt the other shop's wish while there is still time to change to it (D.ORDER.pick), pk 1 once you did
    function newOrder(last) {
      var O = D.ORDER, W = O.who.length, was = last && (last.b || last.n), all = last ? last.a || last.n : 0, n = last ? all / Math.max(1, last.t) * O.secs : O.first;
      if (last) n = Math.max(was / 3, Math.min(was * 3, n));
      function five(v) { return Math.max(O.min, Math.min(O.max, Math.round(v / 5) * 5)); }
      var o = { w: last ? ((last.r == null ? last.w : last.r) + 1) % W : 0, n: five(n), got: 0, t: 0, pay: Math.ceil(core.cashFor(O.pay)) };
      if (!last || !areaOpen('hills')) return o;
      var c = S.stats.orders, q = O.kinds[c % O.kinds.length], part = q.k ? (q.k === 'furn' ? last.f || 0 : all - (last.f || 0)) / Math.max(1, all) : 1;
      if (n * part < O.min) { q = O.kinds[2]; part = 1; }   // hardly any of that kind is sold here
      o.b = o.n; o.r = o.w; o.a = o.f = 0;
      o.alt = { w: (o.w + 2 + c * 3 % (W - 3)) % W, n: five(n * part * q.x), pay: Math.ceil(core.cashFor(q.pay)), k: q.k };
      if (q.secs) { o.alt.secs = q.secs; o.alt.late = Math.ceil(core.cashFor(q.late)); }
      return o;
    }
    // the fields a saved order may have (x: what was saved)
    function moreOrder(o, x) {
      ['a', 'f', 'b'].forEach(function (k) { if (num(x[k], 0) > 0) o[k] = Math.floor(x[k]); });
      if (typeof x.r === 'number' && D.ORDER.who[x.r]) o.r = x.r;
      function special(to, q) { if (q.k === 'furn' || q.k === 'plank') to.k = q.k; if (num(q.secs, 0) > 0) { to.secs = q.secs; to.late = num(q.late, 0); } }
      special(o, x); if (x.pk === 1) o.pk = 1;
      var q = x.alt; if (q && typeof q === 'object' && D.ORDER.who[q.w] && num(q.n, 0) >= 1) { o.alt = { w: q.w, n: Math.min(D.ORDER.max, Math.floor(q.n)), pay: num(q.pay, 0), k: '' }; special(o.alt, q); }
    }
    // who is next: the two that ask, while there is still time to choose, or null
    core.orderPick = function () { var o = S.ord; return o && o.alt ? { a: o, b: o.alt, left: Math.max(0, D.ORDER.pick - o.t) } : null; };
    // yes: change to the second one. What was sold meanwhile counts for either
    core.orderChoose = function (other) {
      var o = S.ord, q = o && o.alt; if (!q) return false; delete o.alt;
      if (other) { o.w = q.w; o.n = q.n; o.pay = q.pay; o.k = q.k; o.pk = 1; if (q.secs) { o.secs = q.secs; o.late = q.late; } o.got = q.k === 'furn' ? o.f || 0 : q.k === 'plank' ? (o.a || 0) - (o.f || 0) : o.a || 0; }
      ev.push({ e: 'orderGo', w: o.w, other: !!other }); return true;
    };
    // how good a friend a shop is: 0 to D.ORDER.signs.length (its sign over the river)
    core.shopSign = function (w) { var n = S.shops[w] || 0; return D.ORDER.signs.filter(function (q) { return n >= q; }).length; };
    function stepOrder(dt) {
      if (!S.ord) { if (padDone('workshop')) S.ord = newOrder(null); return; }
      var o = S.ord; o.t += dt; if (o.alt && o.t >= D.ORDER.pick) delete o.alt;
      if (o.got < o.n) return;
      var pay = core.orderPay(), late = !!o.secs && o.t > o.secs, sg = core.shopSign(o.w);
      S.stats.orders++; for (var i = 0; i < D.ORDER.who.length; i++) S.shops[i] = S.shops[i] || 0; S.shops[o.w]++;
      S.ord = newOrder(o); core.grant(pay, 'order'); ev.push({ e: 'order', w: o.w, n: o.n, pay: pay, late: late, sign: core.shopSign(o.w) > sg ? sg + 1 : 0 });
      if (S.ord.alt) ev.push({ e: 'orderPick', a: S.ord.w, b: S.ord.alt.w });
    }
    function bank(by) {
      if (offlineMode || !(S.counter > 0)) return 0;
      var v = S.counter; S.counter = 0; S.cash += v; S.stats.banked++;
      if (S.tut === 4) S.tut = 5;                             // whoever takes it: Auto-Collect emptied the counter before you could, and 'Collect your money' stayed for good
      if (!offlineMode) ev.push({ e: 'bank', v: v, by: by });
      return v;
    }
    // ------------------------------------------------------------------ the counter: a line of customers (see D.SHOP)
    // C: the customers in line, front first: { id, k (what they want), q (how many), x, z, ok (reached their place),
    // wait }. Not saved beyond how many there are (S.mk.line); each one's order comes from their number (S.mk.n), so a
    // reloaded line is the same people wanting the same things.
    var C = [];
    core.C = C;
    function extraAreas() { var n = 0; D.AREAS.forEach(function (a) { if (a.pad && areaOpen(a.id)) n++; }); return n; }
    function lineMax() { return Math.min(D.SHOP.lineMax, D.SHOP.line + padLv('sign') + extraAreas()); }
    function arriveEvery() { return D.SHOP.every / ((1 + D.SHOP.signPer * padLv('sign')) * (1 + D.SHOP.adsPer * padLv('ads')) * (1 + D.SHOP.areaPer * extraAreas()) * lupMult('word')); }
    function orderMult() { return (1 + D.SHOP.areaOrder * extraAreas()) * (1 + D.SHOP.adsOrder * padLv('ads')); }
    function serveTime(who) {
      var t = Math.pow(D.SHOP.tillPer, padLv('till')) / spdPerk();
      if (who < 0) return D.SHOP.serve * t;
      if (who === CREW) return D.SHOP.cashServe * t / crewMult() / D.SHOP.crewServe;
      return D.SHOP.cashServe * t / crewMult() / hurry(H[who]);
    }
    function crand(id, salt) { var a = 2166136261, str = 'c' + id + salt; for (var i = 0; i < str.length; i++) { a ^= str.charCodeAt(i); a = Math.imul(a, 16777619); } a ^= a >>> 13; a = Math.imul(a, 0x5bd1e995); a ^= a >>> 15; return (a >>> 0) / 4294967296; }
    // the woods you can grow right now; customers ask for one of them (the fancier, the rarer the ask)
    function woodsOn() { var o = []; D.WOODS.forEach(function (w) { for (var i = 0; i < D.TREES.length; i++) if (D.TREES[i].sp === w && treeOn(i)) { o.push(w); return; } }); return o.length ? o : [D.WOODS[0]]; }
    // most ask for your newest wood (about 6 in 10), then the one before it, and so on down
    function pickWood(id) {
      var ws = woodsOn(), n = ws.length, tot = 0, i; for (i = 0; i < n; i++) tot += Math.pow(D.SHOP.woodFade, n - 1 - i);
      var r = crand(id, 'w') * tot; for (i = n - 1; i >= 0; i--) { r -= Math.pow(D.SHOP.woodFade, n - 1 - i); if (r <= 0) return ws[i]; }
      return ws[n - 1];
    }
    function customer(id, slot) {
      var furn = stOpen('shop') && crand(id, 'k') < D.SHOP.furnShare, r = furn ? D.SHOP.furn : D.SHOP.plank;
      var q = Math.max(1, Math.round((r[0] + (r[1] - r[0]) * crand(id, 'q')) * orderMult()));
      var at = slot == null ? [D.SHOP.spawn[0] + D.SHOP.lanes[0], D.SHOP.spawn[1]] : D.SHOP.slots[slot];
      return { id: id, k: furn ? 'furn' : 'plank', sp: pickWood(id), any: false, q: q, x: at[0] + (slot == null ? (crand(id, 'x') - 0.5) * 0.4 : 0), z: at[1], ok: slot != null, wait: 0, look: Math.floor(crand(id, 'l') * 1e6) };
    }
    // (re)build the line from the save: the last S.mk.line customers, standing in their places
    function lineUp() {
      C.length = 0;
      var n = Math.min(S.mk.line, D.SHOP.lineMax), first = Math.max(0, S.mk.n - n);
      if (S.mk.n < n) S.mk.n = n;
      for (var i = 0; i < n; i++) C.push(customer(first + i, i));
    }
    function stockCap() { return D.SHOP.stock * storeMult(); }
    function fits(it, k, sp) { return it[0] === k && (!sp || spOf(it[1]) === sp); }
    function countKind(list, k, sp) { var n = 0; for (var i = 0; i < list.length; i++) if (fits(list[i], k, sp)) n++; return n; }
    function findTop(list, k, sp) { for (var i = list.length - 1; i >= 0; i--) if (fits(list[i], k, sp)) return i; return -1; }
    // what the server can hand over of kind k (of wood sp, or any wood): your stack (when you serve) and the stock shelf
    function haveFor(k, who, sp) { return (who < 0 ? countKind(S.p.stack, k, sp) : 0) + countKind(S.mk.stock, k, sp); }
    function wantSp(f) { return f.any ? null : f.sp; }
    // who serves right now: you on the Sell spot, else a cashier at their post (not slacking); -2 = nobody.
    // Away, before a cashier is hired, the crew minds the counter (CREW) once there is a lumberjack to cut and a carrier
    // to stock the shelf, at D.SHOP.crewServe of a cashier's pace: so helpers earn from the start, and a cashier still helps.
    var CREW = 1e6;
    function server() {
      if (!offlineMode && inZone(S.p, D.MARKET.sell)) return -1;
      for (var i = 0; i < H.length; i++) { var h = H[i]; if (h.role === 'cashier' && h.at && !slacking(h)) return i; }
      if (offlineMode && !padDone('cashier') && padDone('jack1') && padDone('carry')) return CREW;
      return -2;
    }
    function stepShop(dt) {
      var mk = S.mk, sp = D.SHOP.walk, road = [D.SHOP.road[0] + D.SHOP.lanes[0], D.SHOP.road[1]];
      // arrivals
      if (C.length < lineMax()) {
        mk.t += dt;
        if (mk.t >= arriveEvery()) { mk.t = 0; C.push(customer(mk.n++)); if (!offlineMode) ev.push({ e: 'arrive', c: C[C.length - 1].id }); }
      } else mk.t = Math.min(mk.t, arriveEvery());
      // everyone walks up to their place in line
      for (var i = 0; i < C.length; i++) {
        var c = C[i], to = D.SHOP.slots[i];
        if (c.z > road[1] + 0.05) to = road;   // still on the road up from the bridge
        var dx = to[0] - c.x, dz = to[1] - c.z, d = Math.sqrt(dx * dx + dz * dz);
        if (d <= sp * dt) { c.x = to[0]; c.z = to[1]; c.ok = to !== road; } else { c.x += dx / d * sp * dt; c.z += dz / d * sp * dt; if (i === 0) c.ok = false; }
      }
      var f = C[0], who = server();
      if (!f || !f.ok || who === -2) return;
      // the people behind look over the counter too: with nothing there for them yet they start to make up their mind while they stand in
      // line, so they know what they'll take when they get to the front. Until 25 December 2026 each one only began at the front: from the
      // workshop on the line stood still for 80% of the time beside a full shelf, and a better till or more customers changed nothing.
      for (var b = 1; b < C.length; b++) if (C[b].ok && C[b].wait < D.SHOP.patience && !haveFor(C[b].k, who, C[b].sp)) C[b].wait += dt;
      var have = haveFor(f.k, who, wantSp(f));
      if (!have) {
        // nothing they want: they wait (a thought bubble shows what); after a moment they settle for another wood,
        // after a while longer for the other thing
        f.wait += dt;
        var other = f.k === 'furn' ? 'plank' : 'furn';
        if (!f.any && f.wait > D.SHOP.woodWait && haveFor(f.k, who, null)) { f.any = true; f.wait = 0; return; }
        if (f.wait > (who === -1 ? D.SHOP.woodWait : D.SHOP.patience) && haveFor(other, who, null)) { f.any = true; var r = other === 'furn' ? D.SHOP.furn : D.SHOP.plank; f.k = other; f.q = Math.max(1, Math.round((r[0] + (r[1] - r[0]) * crand(f.id, 'q')) * orderMult())); f.wait = 0; }
        return;
      }
      mk.sv += dt / serveTime(who);
      if (mk.sv < 1) return;
      mk.sv = 0;
      var n = Math.min(f.q, have), v = 0, got = 0;
      for (var j = 0; j < n; j++) {
        var it = null, from = 'stock';
        if (who < 0) { var si = findTop(S.p.stack, f.k, wantSp(f)); if (si >= 0) { it = S.p.stack.splice(si, 1)[0]; from = 'stack'; } }
        if (!it) { var ki = findTop(mk.stock, f.k, wantSp(f)); if (ki >= 0) it = mk.stock.splice(ki, 1)[0]; }
        if (!it) break;
        v += sell(it, who, { c: f.id, from: from, n: got++ });
      }
      C.shift(); S.stats.served++; if (!offlineMode) kindRev[who < 0 ? 'you' : 'crew']++;
      if (who === -1) handPay();
      if (who < 0 && S.tut === 3) S.tut = 4;
      if (!offlineMode) ev.push({ e: 'served', c: f.id, k: f.k, sp: f.sp, n: got, v: v, by: who, x: f.x, z: f.z, look: f.look });
    }
    core.lineMax = lineMax; core.arriveEvery = arriveEvery; core.orderMax = orderMult; core.serveTime = serveTime; core.stockCap = stockCap; core.server = server;
    core.shopNeed = function () { var f = C[0]; if (!f) return null; var w = server(); return { k: f.k, sp: f.sp, any: f.any, q: f.q, ok: f.ok, have: haveFor(f.k, w === -2 ? -1 : w, wantSp(f)), who: w, sv: S.mk.sv }; };

    // before there is a cashier only you serve: once the carriers have filled the shelf, the line is as long as it gets and
    // you are somewhere else, say so once (S.tips bit 4)
    core.tellServe = function () {
      if (S.tips & 4 || S.tut < 6 || padDone('cashier') || C.length < lineMax() || !C[0].ok || S.mk.stock.length < 6 || server() !== -2) return false;
      S.tips |= 4; return true;
    };
    // the first item in a stack (from the top) that a place accepts
    function topIndex(stack, kinds) { for (var i = stack.length - 1; i >= 0; i--) if (kinds.indexOf(stack[i][0]) >= 0) return i; return -1; }
    function canDrop(k, v) { return fitsSorted(S.sts[k].inq, v, stCap(k)); }
    function dropInto(k, it) { return putSorted(S.sts[k].inq, it[1], stCap(k)); }
    function worthOf(it) { return it[1] * D.KINDS[it[0]].mult; }
    function byNum(a, b) { return a - b; }
    function byWorth(a, b) { return worthOf(a) - worthOf(b); }
    function stockPut(it) { return putSorted(S.mk.stock, it, stockCap(), worthOf); }

    // ------------------------------------------------------------------ you
    function inZone(P, pt) { return dist(P.x, P.z, pt[0], pt[1]) <= D.ZONE; }
    function onPad(P, p) { return Math.abs(P.x - p.x) <= D.PADR && Math.abs(P.z - p.z) <= D.PADR; }
    // the zone you are standing in, if any: { kind, st }
    function zoneAt(P) {
      for (var k in D.STATIONS) {
        if (!stOpen(k)) continue;
        if (inZone(P, D.STATIONS[k].in)) return { kind: 'in', st: k };
        if (inZone(P, D.STATIONS[k].out)) return { kind: 'out', st: k };
      }
      if (inZone(P, D.MARKET.sell)) return { kind: 'sell' };
      if (inZone(P, D.MARKET.cash)) return { kind: 'cash' };
      if (core.house.wants() && inZone(P, D.HOUSE.drop)) return { kind: 'house' };
      if (core.boat.wants() && inZone(P, D.BOAT.drop)) return { kind: 'boat' };
      return null;
    }
    core.zoneAt = function () { return zoneAt(S.p); };
    function padAt(P) { var v = D.PADS; for (var i = 0; i < v.length; i++) if (padVisible(v[i]) && onPad(P, v[i])) return v[i]; return null; }
    core.padAt = function () { return padAt(S.p); };
    // a tree in reach that can be chopped, or a stump with logs left
    function treeInReach(P, stump) {
      var best = -1, bd = 1e9;
      for (var i = 0; i < D.TREES.length; i++) {
        if (!treeOn(i)) continue;
        var tr = S.trees[i], t = D.TREES[i];
        if (stump ? !(tr.st === 1 && tr.left > 0 && tr.t <= 0) : tr.st !== 0) continue;
        var d = dist(P.x, P.z, t.x, t.z) - D.SPECIES[t.sp].r;
        if (d <= D.PLAYER.reach - 0.4 && d < bd) { bd = d; best = i; }
      }
      return best;
    }
    // the nearest tree a step or two out of reach (-1: none). treeInReach is the reach itself
    function justOut(P) {
      var best = -1, bd = D.PLAYER.reach + 1.2;
      for (var i = 0; i < D.TREES.length; i++) {
        var tr = S.trees[i], t = D.TREES[i]; if (!treeOn(i) || !(tr.st === 0 || tr.st === 1 && tr.left > 0)) continue;
        var d = dist(P.x, P.z, t.x, t.z) - D.SPECIES[t.sp].r; if (d < bd) { bd = d; best = i; }
      }
      return best;
    }
    // PADS NEVER TAKE MONEY BY THEMSELVES. On one the page has a button: core.putIn() puts in what the level still costs, or all
    // the cash there is when that is less, and what is in a pad stays in it. Only small change (core.small: a level under D.PAY.share
    // of your cash) is bought by standing still, one level after the other for as long as that holds.
    var pour = null;   // money on its way into a pad: { id, lv, to: what will be in it, r: $ a second }. It gets there even if you walk off
    core.small = function (id) { var l = core.padLeft(id); return isFinite(l) && l <= S.cash * D.PAY.share; };
    function pourIn(p, amt, secs) {
      var rec = S.pads[p.id] || (S.pads[p.id] = { lv: 0, paid: 0 });
      pour = { id: p.id, lv: rec.lv, to: rec.paid + amt, r: amt / secs };
    }
    core.putIn = function () {
      var p = padAt(S.p), amt = p && !pour ? Math.min(core.padLeft(p.id), S.cash) : 0; if (!(amt > 0)) return 0;
      pourIn(p, amt, D.PAY.time); return amt;
    };
    core.pouring = function () { return pour ? pour.id : ''; };
    function stepPour(P, dt) {
      var p = PAD[pour.id], rec = S.pads[pour.id], cost = core.padCost(pour.id);
      if (!rec || rec.lv !== pour.lv || !isFinite(cost)) { pour = null; return; }   // bought another way meanwhile
      var amt = Math.max(0, Math.min(pour.to - rec.paid, pour.r * dt, S.cash));
      if (amt > 0) { S.cash -= amt; rec.paid += amt; P.paying = 0.3; ev.push({ e: 'pay', pad: p.id, v: amt }); }
      if (cost - rec.paid <= cost * 1e-9) { pour = null; rec.paid = 0; rec.lv++; S.stats.pads++; unlocked(p); }
      else if (pour.to - rec.paid <= cost * 1e-9 || !(S.cash > 0)) pour = null;
    }
    // the second you stand still before small change goes in: 0 to 1, or -1 when there is no such wait
    core.padWait = function () { var P = S.p; return P.pad && !pour && P.padT > 0 && P.padT < D.PAY.still && core.small(P.pad) ? P.padT / D.PAY.still : -1; };
    core.closer = function () { return S.p.far >= 0 && S.p.farT > 0.7 ? S.p.far : -1; };
    // WORK BY HAND (D.HAND). The seconds you spend walking and working are paid the moment they lead to something: a tree felled, wood
    // brought where it is needed, a customer served. A share of the camp's average income, on top of what the wood itself brings, so your
    // own work still counts beside a big crew. It is left out of that average (revAcc), or it would grow by itself.
    var handT = 0, restT = 1e9;
    function handPay() {
      if (offlineMode || handT < 1) return;
      var v = T.safe(handT * D.HAND.share * S.inc); handT = 0;
      if (!(v >= 1)) return;
      S.cash += v; S.run += v; S.life += v; ev.push({ e: 'hand', v: v });
    }
    function stepPlayer(dt, inp) {
      var P = S.p, cap = stackCap();
      core.boat.step(dt); core.river.step(dt); core.badges.step(dt); P.giant = -1; if (core.house.step(dt)) return;   // on the zip line
      // move: ease towards the wanted velocity, then slide along walls
      var mx = (inp && inp.mx) || 0, mz = (inp && inp.mz) || 0, m = Math.sqrt(mx * mx + mz * mz);
      if (m > 1) { mx /= m; mz /= m; m = 1; }
      var sp = moveSpeed(), k = Math.min(1, dt * 14);
      P.vx += (mx * sp - P.vx) * k; P.vz += (mz * sp - P.vz) * k;
      if (m < 0.05 && Math.abs(P.vx) + Math.abs(P.vz) < 0.2) { P.vx = 0; P.vz = 0; }
      var nx = P.x + P.vx * dt, nz = P.z + P.vz * dt;
      // slide along fences: if the full step is blocked, go as far as the edge allows
      if (walkable(nx, P.z)) P.x = nx; else { P.x = edge(P.x, nx, function (v) { return walkable(v, P.z); }); P.vx = 0; }
      if (walkable(P.x, nz)) P.z = nz; else { P.z = edge(P.z, nz, function (v) { return walkable(P.x, v); }); P.vz = 0; }
      pushOut(P);
      if (m > 0.05) { P.fx = mx / m; P.fz = mz / m; }
      var moving = Math.abs(P.vx) + Math.abs(P.vz) > 0.4;
      // (whoever has not taken a step for a while and only stands at the counter is not working)
      if (m > 0.05 || P.chop >= 0) restT = 0; else restT += dt;
      if (restT < D.HAND.rest && (restT === 0 || server() === -1 && C.length)) handT = Math.min(D.HAND.max, handT + dt);

      // pads (see putIn): any step starts the wait for small change again
      var speed = Math.sqrt(P.vx * P.vx + P.vz * P.vz), still = m < 0.1 && speed < 0.6;
      var pad = padAt(P);
      if (!pad || pad.id !== P.pad) { P.pad = pad ? pad.id : ''; P.padT = 0; P.paying = 0; }
      if (P.paying) P.paying = Math.max(0, P.paying - dt);
      if (!still) P.padT = 0; else if (pad) P.padT += dt;
      if (!pour && pad && P.padT >= D.PAY.still - 1e-9 && core.small(pad.id)) pourIn(pad, core.padLeft(pad.id), D.PAY.next);
      if (pour) stepPour(P, dt);

      // a pile you run past with something else in your arms is left alone: stop there and you mean it
      function wanted(k) { return speed < 1.5 || !P.stack.some(function (it) { return it[0] !== k; }); }
      // drop, pick up, sell, bank: one item per xfer
      var z = zoneAt(P), xfer = Math.min(D.PLAYER.xfer, 1.6 / cap), busy = false;
      P.xt += dt;
      if (z) {
        if (z.kind === 'in') {
          var ii = topIndex(P.stack, [D.STATIONS[z.st].from]);
          if (ii >= 0 && canDrop(z.st, P.stack[ii][1])) {
            busy = true;
            while (P.xt >= xfer && ii >= 0 && canDrop(z.st, P.stack[ii][1])) {
              P.xt -= xfer; var it = P.stack.splice(ii, 1)[0]; dropInto(z.st, it); handPay();
              ev.push({ e: 'drop', st: z.st, k: it[0], sp: spOf(it[1]), who: -1 }); ii = topIndex(P.stack, [D.STATIONS[z.st].from]);
              if (S.tut === 1) S.tut = 2;
            }
          }
        } else if (z.kind === 'out') {
          if (S.sts[z.st].out.length && P.stack.length < cap && wanted(D.STATIONS[z.st].to)) {
            busy = true;
            while (P.xt >= xfer && S.sts[z.st].out.length && P.stack.length < cap) {
              P.xt -= xfer; P.stack.push([D.STATIONS[z.st].to, S.sts[z.st].out.pop()]);
              ev.push({ e: 'take', from: z.st, k: D.STATIONS[z.st].to, sp: spOf(P.stack[P.stack.length - 1][1]), who: -1 });
              if (S.tut === 2) S.tut = 3;
            }
          }
        } else if (z.kind === 'sell') {
          // serving the line happens in stepShop; standing here keeps you busy while someone is waiting
          if (C.length) busy = true;
        } else if (z.kind === 'cash' && S.counter > 0) {
          busy = true; bank('you');
        } else if (z.kind === 'house') {
          var li = core.house.pick(P.stack);
          if (li >= 0) busy = true;
          while (P.xt >= xfer && li >= 0) { P.xt -= xfer; core.house.take(P.stack.splice(li, 1)[0]); handPay(); li = core.house.wants() ? core.house.pick(P.stack) : -1; }
        } else if (z.kind === 'boat') {
          var bi = core.boat.pick(P.stack);
          if (bi >= 0) busy = true;
          while (P.xt >= xfer && bi >= 0) { P.xt -= xfer; core.boat.take(P.stack.splice(bi, 1)[0]); handPay(); bi = core.boat.pick(P.stack); }
        }
      }
      // Auto-Collect: output piles fly to you from further away
      if (perks.auto && !busy && P.stack.length < cap) {
        for (var sk in D.STATIONS) {
          if (!stOpen(sk) || !S.sts[sk].out.length || !wanted(D.STATIONS[sk].to)) continue;
          var o = D.STATIONS[sk].out;
          if (dist(P.x, P.z, o[0], o[1]) < 6) {
            busy = true;
            while (P.xt >= xfer && S.sts[sk].out.length && P.stack.length < cap) { P.xt -= xfer; P.stack.push([D.STATIONS[sk].to, S.sts[sk].out.pop()]); ev.push({ e: 'take', from: sk, k: D.STATIONS[sk].to, sp: spOf(P.stack[P.stack.length - 1][1]), who: -1, far: true }); }
            break;
          }
        }
      }

      // trees: pick up logs from a stump, else swing at the nearest tree in reach
      P.chop = -1;
      if (!busy) { P.giant = core.river.inReach(); if (P.giant >= 0 && core.river.chop(dt)) busy = true; }   // a giant tree over the river
      if (!busy && P.stack.length < cap) {
        var sti = treeInReach(P, true);
        if (sti >= 0) {
          busy = true;
          while (P.xt >= xfer && S.trees[sti].st === 1 && S.trees[sti].left > 0 && P.stack.length < cap) {
            P.xt -= xfer; P.stack.push(takeLog(sti)); S.stats.logs++;
            ev.push({ e: 'take', tree: sti, k: 'log', who: -1 });
            if (S.tut === 0) S.tut = 1;
          }
        } else {
          var ti = treeInReach(P, false);
          if (ti >= 0) {
            P.chop = ti; busy = true;
            P.sw += dt;
            var stt = swingTime();
            if (P.sw >= stt) {
              P.sw -= stt;
              var tr = S.trees[ti]; tr.hp -= dmg();
              ev.push({ e: 'hit', tree: ti, who: -1 });
              if (tr.hp <= 0) fell(ti, -1);
            }
          } else P.sw = Math.min(P.sw, swingTime() * 0.6);   // the first swing comes quickly
        }
      } else if (P.stack.length >= cap && treeInReach(P, false) >= 0 && !P.fullT) { P.fullT = 1.5; ev.push({ e: 'full' }); }
      if (P.fullT) P.fullT = Math.max(0, P.fullT - dt);
      // standing just out of reach of a tree, with nothing else to do here: which one, so the page can say "Step closer"
      var far = busy || !still || pad || z || P.stack.length >= cap ? -1 : justOut(P);
      if (far !== P.far) { P.far = far; P.farT = 0; } else if (far >= 0) P.farT += dt;
      // the star spot by the Legacy tree: only for somebody who stops on it, once until they walk off it again
      // (and the same for the door of the Makers' House while a floor of it is waiting for somebody)
      stopOn('star', core.legacyOn(), D.LEGACY.zone, D.LEGACY.stop); stopOn('door', core.hall.wants(), D.HALL.door, D.HALL.stop);
      function stopOn(k, on, q, sec) {
        if (!on || dist(P.x, P.z, q[0], q[1]) >= 1.3) P[k] = 0; else if (!still) P[k] = Math.min(P[k], 0);
        else if (P[k] >= 0 && (P[k] += dt) >= sec) { P[k] = -1; ev.push({ e: k }); }
      }
      if (!busy) P.xt = Math.min(P.xt, xfer);
      P.moving = moving;
    }
    function unlocked(p) {
      ev.push({ e: 'unlock', pad: p.id, lv: padLv(p.id) });
      if (p.kind === 'trees' || p.kind === 'wood' || p.kind === 'area') {
        var area = p.kind === 'area' ? p.area : null, n = 0;
        D.TREES.forEach(function (t, i) {
          if ((area && t.a === area && !t.req) || (!area && t.req === p.id)) { S.trees[i] = { st: 2, hp: 0, left: 0, t: 0.3 + 0.15 * n++ }; }
        });
      }
      // a new workshop opens with a few pieces made, so what it is worth shows on the first walk to the counter
      if (p.id === 'workshop') for (var j = 0; j < D.SHOP.opening; j++) S.sts.shop.out.push(bestWood());
      if (S.tut === 5) S.tut = 6;
      syncHelpers(false);
    }

    // ------------------------------------------------------------------ helpers' work
    // An Extra Hands lumberjack only cuts the best wood there is, and rests when all of it is busy: more cheap logs would fill
    // the shelf with old wood, and a customer who finds an older wood there pays less than one who settles for the best.
    function extraJack(h) { return h.n >= padLv(jackPad(h).id); }
    function jackPad(h) { return D.PADS.filter(function (p) { return p.kind === 'jack' && p.grove === h.grove; })[0]; }
    function bestWood() { var ws = woodsOn(); return D.SPECIES[ws[ws.length - 1]].v; }
    function stepJack(h, dt, i) {
      var sp = helperSpeed() * hurry(h), cap = helperCap(), tr, t;
      h.moving = false; h.t -= dt;
      if (h.st === 'find') {
        // the dearest wood with a tree nobody else is on (whichever grove it is in); of those, a stump with logs left
        // first, then the nearest. So the crew moves on to each new wood, and spills back to older groves when it is busy.
        var best = -1, bd = 1e9, bv = extraJack(h) ? bestWood() : -1;
        for (var j = 0; j < D.TREES.length; j++) {
          t = D.TREES[j]; tr = S.trees[j];
          if (!treeOn(j)) continue;
          var ok = (tr.st === 1 && tr.left > 0) || tr.st === 0;
          if (!ok) continue;
          var tv = D.SPECIES[t.sp].v;
          if (tv < bv) continue;
          var taken = false;
          for (var q = 0; q < H.length; q++) if (H[q] !== h && H[q].tgt === j) taken = true;
          if (taken) continue;
          var d = dist(h.x, h.z, t.x, t.z) - (tr.st === 1 ? 4 : 0);
          if (tv > bv || d < bd) { bv = tv; bd = d; best = j; }
        }
        if (best >= 0 && h.carry.length < cap) { h.tgt = best; h.st = 'go'; }
        else if (h.carry.length) { h.tgt = -1; h.st = 'deliver'; }
        else { h.tgt = -1; h.st = 'wait'; h.t = 0.6; }
      }
      if (h.st === 'wait') { if (h.t <= 0) h.st = 'find'; return; }
      if (h.st === 'go') {
        t = D.TREES[h.tgt]; tr = S.trees[h.tgt];
        if (!(tr.st === 0 || (tr.st === 1 && tr.left > 0))) { h.st = 'find'; h.tgt = -1; return; }
        var r = D.SPECIES[t.sp].r + 0.55, dx = h.x - t.x, dz = h.z - t.z, dd = Math.sqrt(dx * dx + dz * dz) || 1;
        if (walkTo(h, t.x + dx / dd * r, t.z + dz / dd * r, sp, dt)) {
          h.fx = -dx / dd; h.fz = -dz / dd;
          if (tr.st === 0) { h.st = 'chop'; h.ct = D.HELPER.chop; h.sw = 0; } else { h.st = 'take'; h.t = 0; }
        }
        return;
      }
      if (h.st === 'chop') {
        tr = S.trees[h.tgt];
        if (tr.st !== 0) { h.st = tr.st === 1 && tr.left > 0 ? 'take' : 'find'; return; }
        var rate = spdPerk() * crewMult() * hurry(h) * (perks.tool ? 2 : 1);
        h.sw += dt * rate; h.ct -= dt * rate;
        if (h.sw >= 0.5) { h.sw -= 0.5; if (!offlineMode) ev.push({ e: 'hit', tree: h.tgt, who: i, soft: true }); }
        if (h.ct <= 0) { fell(h.tgt, i); h.st = 'take'; h.t = 0.45; }
        return;
      }
      if (h.st === 'take') {
        tr = S.trees[h.tgt];
        if (h.t > 0) return;
        if (tr.st === 1 && tr.left > 0 && tr.t <= 0 && h.carry.length < cap) {
          h.carry.push(takeLog(h.tgt)); h.t = 0.12;
          if (!offlineMode) ev.push({ e: 'take', tree: h.tgt, k: 'log', who: i });
          return;
        }
        if (tr.st === 1 && tr.left > 0 && tr.t > 0) return;
        h.tgt = -1; h.st = h.carry.length >= cap ? 'deliver' : 'find';
        return;
      }
      if (h.st === 'deliver') {
        var to = D.STATIONS.saw.in, ji = 0;
        for (var hq = 0; hq < i; hq++) if (H[hq].role === 'jack') ji++;
        var at = arcSpot(to, ji, 6, Math.PI);
        if (walkTo(h, at[0], at[1], sp, dt)) {
          h.fx = to[0] - h.x; h.fz = to[1] - h.z; var fl = Math.sqrt(h.fx * h.fx + h.fz * h.fz) || 1; h.fx /= fl; h.fz /= fl;
          if (h.t > 0) return;
          if (!h.carry.length) { h.st = 'find'; return; }
          if (dropInto('saw', h.carry[h.carry.length - 1])) { var it = h.carry.pop(); h.t = 0.12; if (!offlineMode) ev.push({ e: 'drop', st: 'saw', k: it[0], sp: spOf(it[1]), who: i }); }
          else h.t = 0.4;
        }
      }
    }
    // while you stand at a pile for what the treehouse or the boat asks for, the carriers leave that pile to you
    function kept(st) {
      if (offlineMode || !inZone(S.p, D.STATIONS[st].out) || S.p.stack.length >= stackCap()) return false;
      var p = core.house.now(), k = D.STATIONS[st].to; return !!p && p.k === k || core.boat.asks(k);
    }
    function carrierJob() {
      // where planks go: the workshop if it is built and has room, else the market
      var shop = stOpen('shop'), jobs = [];
      var so = kept('saw') ? 0 : S.sts.saw.out.length, wo = shop && !kept('shop') ? S.sts.shop.out.length : 0;
      if (so) jobs.push({ from: 'saw', n: so, to: shop && S.sts.shop.inq.length < stCap('shop') ? 'shop' : 'sell' });
      if (wo) jobs.push({ from: 'shop', n: wo * 1.5, to: 'sell' });
      jobs.sort(function (a, b) { return b.n - a.n; });
      return jobs[0] || null;
    }
    function stepCarrier(h, dt, i) {
      var fork = h.role === 'fork', sp = helperSpeed() * hurry(h) * (fork ? D.HELPER.forkSpeed : 1), cap = helperCap() * (fork ? D.HELPER.forkCap : 1);
      h.moving = false; h.t -= dt;
      if (h.st === 'find' || h.st === 'wait') {
        if (h.carry.length) { h.st = 'deliver'; if (!h.job) h.job = { to: h.carry[0][0] === 'log' ? 'saw' : 'sell' }; }
        else {
          var j = carrierJob();
          if (j) { h.job = j; h.st = 'go'; }
          else { var idle = shelfSpot(h); walkTo(h, idle[0], idle[1], sp, dt); h.st = 'wait'; return; }
        }
      }
      if (h.st === 'go') {
        var o = D.STATIONS[h.job.from].out, oa = arcSpot(o, h.n, 4, 0, fork);
        if (walkTo(h, oa[0], oa[1], sp, dt)) {
          h.fx = o[0] - h.x; h.fz = o[1] - 1 - h.z; var ol = Math.sqrt(h.fx * h.fx + h.fz * h.fz) || 1; h.fx /= ol; h.fz /= ol;
          if (h.t > 0) return;
          var s = S.sts[h.job.from];
          if (s.out.length && h.carry.length < cap && !kept(h.job.from)) { h.carry.push([D.STATIONS[h.job.from].to, s.out.pop()]); h.t = 0.1; if (!offlineMode) ev.push({ e: 'take', from: h.job.from, k: D.STATIONS[h.job.from].to, sp: spOf(h.carry[h.carry.length - 1][1]), who: i }); }
          else if (h.carry.length) h.st = 'deliver';
          else h.st = 'find';
        }
        return;
      }
      if (h.st === 'deliver') {
        if (!h.carry.length) { h.st = 'find'; return; }
        var kind = h.carry[h.carry.length - 1][0];
        var to = kind === 'plank' && stOpen('shop') && S.sts.shop.inq.length < stCap('shop') && h.job && h.job.to === 'shop' ? 'shop' : kind === 'log' ? 'saw' : 'sell';
        var pt = to === 'sell' ? shelfSpot(h) : arcSpot(D.STATIONS[to].in, h.n, 4, Math.PI, fork), face = to === 'sell' ? D.SHOP.stockAt : D.STATIONS[to].in;
        if (walkTo(h, pt[0], pt[1], sp, dt)) {
          h.fx = face[0] - h.x; h.fz = face[1] - h.z; var dl = Math.sqrt(h.fx * h.fx + h.fz * h.fz) || 1; h.fx /= dl; h.fz /= dl;
          if (h.t > 0) return;
          var it = h.carry[h.carry.length - 1];
          if (to === 'sell') { if (stockPut(it)) { h.carry.pop(); h.t = 0.1; h.full = false; if (!offlineMode) ev.push({ e: 'stock', k: it[0], sp: spOf(it[1]), who: i }); } else { h.t = 0.5; h.full = true; } }
          else if (dropInto(to, it)) { h.carry.pop(); h.t = 0.1; if (!offlineMode) ev.push({ e: 'drop', st: to, k: it[0], sp: spOf(it[1]), who: i }); }
          else { h.job = { to: 'sell' }; }
        }
      }
    }
    function stepCashier(h, dt, i) {
      h.moving = false;
      h.at = walkTo(h, D.SPOTS.cashier[0], D.SPOTS.cashier[1], helperSpeed() * hurry(h), dt);
      if (h.at) { h.fx = -1; h.fz = 0; }
      h.t -= dt;
      if (h.t <= 0) { h.t = 0.8; if (S.counter > 0) bank(i); }
    }
    // the sawyer / carpenter: walks to their machine and works it (see opWorking)
    function opSpot(h) { var sd = D.STATIONS[h.st]; return [(sd.in[0] + sd.out[0]) / 2, sd.in[1] + 0.1]; }
    function stepOp(h, dt) {
      h.moving = false;
      if (!stOpen(h.st)) { h.at = false; return; }
      var sp = opSpot(h);
      h.at = walkTo(h, sp[0], sp[1], helperSpeed() * hurry(h), dt);
      if (h.at) { h.fx = 0; h.fz = -1; h.sw = (h.sw + dt * 1.6) % 1; }
    }
    // the foreman: walks to the nearest slacker and wakes them
    function stepBoss(h, dt, i) {
      h.moving = false;
      var best = -1, bd = 1e9;
      for (var j = 0; j < H.length; j++) {
        var o = H[j]; if (o === h || !slacking(o) || o.mode === 'break') continue;
        var taken = false; for (var q = 0; q < H.length; q++) if (H[q] !== h && H[q].role === 'boss' && H[q].tgt === j) taken = true;
        if (taken) continue;
        var d = dist(h.x, h.z, o.x, o.z); if (d < bd) { bd = d; best = j; }
      }
      h.tgt = best;
      var sp = D.HELPER.bossSpeed * crewMult() * spdPerk();
      if (best >= 0) {
        var t = H[best];
        if (dist(h.x, h.z, t.x, t.z) <= 1.2) { wake(t, best, 'boss'); h.tgt = -1; h.st = 'shout'; h.t = 0.8; return; }
        walkTo(h, t.x, t.z, sp, dt); return;
      }
      if (h.t > 0) { h.t -= dt; return; }
      walkTo(h, D.SPOTS.bossIdle[0] + h.n * 1.4, D.SPOTS.bossIdle[1], sp * 0.6, dt);
    }
    function wake(h, i, by) {
      h.slack = 0; h.mode = ''; h.burst = D.SLACK.burst; h.k++; h.slackT = nextSlack(h, false);
      S.stats.woken++;
      ev.push({ e: 'wake', h: i, by: by });
    }
    // dev / tests: make helper i start slacking on the next step (returns false if it can't)
    core.slackNow = function (i) { var h = H[i]; if (!h || h.role === 'boss' || slacking(h)) return false; h.slackT = 1e-6; return true; };
    core.wake = function (i) { var h = H[i]; if (h && slacking(h)) wake(h, i, 'you'); };
    // start slacking (or, with a Coffee stand, sometimes a proper coffee break)
    function startSlack(h, i) {
      var r = hrand(h, 'mode');
      if (padDone('coffee') && hrand(h, 'brk') < D.SLACK.brk) {
        h.mode = 'break'; h.slack = D.SLACK.brkT; h.bench = false;
        if (h.role === 'jack') { h.st = 'find'; h.tgt = -1; }
      } else {
        h.mode = h.role === 'jack' ? (r < 0.5 ? 'nap' : 'lean') : h.role === 'cashier' || h.role === 'op' ? (r < 0.7 ? 'phone' : 'nap') : (r < 0.5 ? 'nap' : 'phone');
        h.slack = D.SLACK.dur;
      }
      ev.push({ e: 'slack', h: i, mode: h.mode, role: h.role });
    }
    function benchSpot(h, i) { var b = D.SPOTS.bench; return [b[0] + (i % 4) * 0.62, b[1] + (Math.floor(i / 4) % 2) * 1.3]; }
    // true while slacking or on a break (the helper does no work this step)
    function stepSlack(h, dt, i) {
      if (offlineMode || h.role === 'boss') return false;
      if (h.burst > 0) h.burst = Math.max(0, h.burst - dt);
      if (h.slack > 0) {
        h.moving = false;
        if (h.mode === 'break') {
          if (!h.bench) { var b = benchSpot(h, i); if (walkTo(h, b[0], b[1], helperSpeed(), dt)) { h.bench = true; h.fx = 0; h.fz = 1; } return true; }
          h.slack -= dt;
          if (h.slack <= 0) { h.slack = 0; h.mode = ''; h.k++; h.slackT = nextSlack(h, false); ev.push({ e: 'breakEnd', h: i }); }
          return true;
        }
        if (dist(S.p.x, S.p.z, h.x, h.z) <= D.SLACK.wakeR) { wake(h, i, 'you'); return false; }
        h.slack -= dt;
        if (h.slack <= 0) { h.slack = 0; h.mode = ''; h.k++; h.slackT = nextSlack(h, false); ev.push({ e: 'slackEnd', h: i }); }
        return true;
      }
      h.slackT -= dt;
      if (h.slackT <= 0) { startSlack(h, i); return true; }
      return false;
    }
    function stepHelpers(dt) {
      for (var i = 0; i < H.length; i++) {
        var h = H[i];
        if (stepSlack(h, dt, i)) continue;
        if (h.role === 'jack') stepJack(h, dt, i);
        else if (h.role === 'carry' || h.role === 'fork') stepCarrier(h, dt, i);
        else if (h.role === 'cashier') stepCashier(h, dt, i);
        else if (h.role === 'op') stepOp(h, dt, i);
        else if (h.role === 'boss') stepBoss(h, dt, i);
      }
    }
    // what each helper is doing, for the Crew panel and the bubbles over their heads
    core.helperStatus = function (h) {
      if (slacking(h)) return h.mode === 'break' ? 'break' : h.mode;
      if (h.role === 'boss') return h.tgt >= 0 ? 'boss-go' : 'boss';
      if (h.role === 'cashier') return server() === H.indexOf(h) && C.length && C[0].ok ? 'serve' : 'bank';
      if (h.role === 'op') return h.at && stOpen(h.st) ? 'run' : 'walk';
      if (h.role === 'jack') return h.st === 'chop' ? 'chop' : h.st === 'deliver' || h.carry.length ? 'carry' : h.st === 'wait' ? 'wait' : 'walk';
      return h.carry.length ? (h.full ? 'full' : 'carry') : h.st === 'wait' ? 'wait' : 'walk';
    };
    core.slackers = function () { var o = []; for (var i = 0; i < H.length; i++) if (slacking(H[i]) && H[i].mode !== 'break') o.push(i); return o; };
    // the pad a helper was hired on
    core.helperPad = function (h) {
      if (h.role === 'jack') return D.PADS.filter(function (p) { return p.kind === 'jack' && p.grove === h.grove; })[0];
      if (h.role === 'op') return h.st0 === 'saw' ? PAD.sawyer : PAD.crafter;
      return PAD[{ carry: 'carry', fork: 'fork', cashier: 'cashier', boss: 'foreman' }[h.role]];
    };
    // buy a pad straight from the Crew panel (the same price as standing on it)
    core.buyPad = function (id) {
      var p = PAD[id]; if (!p || !padVisible(p)) return false;
      var left = core.padLeft(id); if (!(S.cash >= left) || !isFinite(left)) return false;
      S.cash -= left; S.pads[id] = { lv: padLv(id) + 1, paid: 0 }; S.stats.pads++; unlocked(p);
      return true;
    };

    // ALL THE SMALL UPGRADES AT ONCE, for the walk from pad to pad after a day away: level after level the cheapest upgrade that is
    // small change (core.small, the same rule as standing still on its pad). Never a build, a helper or an area: those you go and see
    // for yourself. buy left out: only says what it would buy, { n: levels, c: what they cost }
    core.smallUps = function (buy) {
      var lv = {}, cash = S.cash, n = 0, c = 0, list = D.PADS.filter(function (p) { return padVisible(p) && !isKey(p); });
      while (n < 200) {
        var best = null, bl = Infinity;
        list.forEach(function (p) {
          var k = lv[p.id] || 0, l = padLv(p.id) + k; if (l >= padMax(p)) return;
          var cost = padCostAt(p, l) - (k ? 0 : S.pads[p.id] ? S.pads[p.id].paid : 0); if (cost < bl) { bl = cost; best = p; }
        });
        if (!best || bl > cash * D.PAY.share) break;
        lv[best.id] = (lv[best.id] || 0) + 1; cash -= bl; c += bl; n++;
      }
      if (buy && pour) return { n: 0, c: 0 };
      if (buy) for (var id in lv) for (var i = 0; i < lv[id]; i++) { if (i) ev.pop(); core.buyPad(id); }   // one event a pad: its last level
      return { n: n, c: c };
    };

    // ------------------------------------------------------------------ one step
    function tickTimers(dt) {
      for (var b in S.boosts) { S.boosts[b].t -= dt; if (S.boosts[b].t <= 0) { delete S.boosts[b]; ev.push({ e: 'boostEnd', id: b }); } }
    }
    core.step = function (dt, inp) {
      dt = dt || DT;
      if (!offlineMode) { stepPlayer(dt, inp); S.playTime += dt; stepOrder(dt); core.jobs.tick(dt); }
      stepHelpers(dt);
      stepTrees(dt);
      stepStations(dt);
      stepShop(dt);
      if (perks.auto && !padDone('cashier') && S.counter > 0 && !offlineMode) { autoT -= dt; if (autoT <= 0) { autoT = 0.5; bank('auto'); } }
      tickTimers(dt);
      // income: money from sales in one-second buckets, the last 60 kept
      revT += dt;
      if (revT >= 1) { if (!offlineMode) { if (S.incT < D.INC) S.incT++; S.inc += (revAcc - S.inc) / S.incT; } revBuckets.push(revAcc); if (revBuckets.length > 60) revBuckets.shift(); revAcc = 0; revT -= 1; for (var w in woodRev) woodRev[w] *= 0.975; if (!offlineMode) { kindRev.sec++; for (w in kindRev) kindRev[w] *= 0.995; } }
      if (!offlineMode) S.runT += dt;
    };
    // how much of the last minute or so's sales each wood made: [{ sp, share }], dearest wood first (not saved)
    core.woodShare = function () {
      var tot = 0, out = [], k; for (k in woodRev) tot += woodRev[k];
      if (!(tot > 0)) return out;
      for (var i = D.WOODS.length - 1; i >= 0; i--) { k = D.WOODS[i]; if (woodRev[k] > tot * 0.001) out.push({ sp: k, share: woodRev[k] / tot }); }
      return out;
    };
    core.woodsOn = woodsOn;
    // the last minute's sales, a second. Just after a save loads that minute isn't there yet, so the saved average (S.inc)
    // stands in for the seconds that are missing: a camp that was earning doesn't come back at $0/s
    core.income = function () {
      var n = revBuckets.length, s = 0; for (var i = 0; i < n; i++) s += revBuckets[i];
      if (n < 60 && S.incT > n) return (s + S.inc * (60 - n)) / 60;
      return n ? s / n : 0;
    };

    // ------------------------------------------------------------------ where to go next (the arrow on the ground, and the test bot)
    function deliverDest(stack) {
      var kinds = {};
      stack.forEach(function (it) { kinds[it[0]] = 1; });
      if (kinds.furn) return { kind: 'sell', x: D.MARKET.sell[0], z: D.MARKET.sell[1] };
      if (kinds.plank) {
        if (stOpen('shop') && S.sts.shop.inq.length < stCap('shop') - (inFull === 'shop' ? 8 : 2)) return { kind: 'in', st: 'shop', x: D.STATIONS.shop.in[0], z: D.STATIONS.shop.in[1] };
        return { kind: 'sell', x: D.MARKET.sell[0], z: D.MARKET.sell[1] };
      }
      if (kinds.log && S.sts.saw.inq.length < stCap('saw')) return { kind: 'in', st: 'saw', x: D.STATIONS.saw.in[0], z: D.STATIONS.saw.in[1] };
      return null;
    }
    function bestTree(P) {
      var best = null, bs = -1;
      for (var i = 0; i < D.TREES.length; i++) {
        if (!treeOn(i)) continue;
        var tr = S.trees[i], t = D.TREES[i], sp = D.SPECIES[t.sp];
        var stump = tr.st === 1 && tr.left > 0, alive = tr.st === 0;
        if (!stump && !alive) continue;
        var taken = false;
        for (var q = 0; q < H.length; q++) if (H[q].tgt === i) taken = true;
        if (taken) continue;
        var d = dist(P.x, P.z, t.x, t.z), hits = alive ? Math.ceil(tr.hp / dmg()) : 0;
        var secs = hits * swingTime() + d / moveSpeed() + 1.5, logs = stump ? tr.left : sp.logs;
        var score = sp.v * logs / secs;
        if (score > bs) { bs = score; best = { kind: 'tree', tree: i, x: t.x, z: t.z, r: sp.r }; }
      }
      return best;
    }
    var inFull = '', woods = false;   // woods: it is the turn of a trip to the trees
    function plan() {
      var P = S.p, cap = stackCap(), n = P.stack.length, free = cap - n, z = zoneAt(P), g;
      // keep doing what you're doing where you stand
      if (z) {
        if (z.kind === 'in' && topIndex(P.stack, [D.STATIONS[z.st].from]) >= 0) {
          // (a full machine frees a place every second or so: that is no reason to turn round for one more item, so once
          // it has filled up the arrow only comes back when there is room for a few)
          var room = stCap(z.st) - S.sts[z.st].inq.length; if (room <= 0) inFull = z.st; else if (inFull === z.st && room >= 8) inFull = '';
          if (room > 0 && inFull !== z.st) return { kind: 'in', st: z.st, x: P.x, z: P.z, here: true };
        }
        if (z.kind === 'out' && free > 0 && (S.sts[z.st].out.length || (S.sts[z.st].inq.length && n < cap))) return { kind: 'out', st: z.st, x: P.x, z: P.z, here: true };
        // (with nothing of your own left to sell the arrow moves on once there is a cashier, or a pad you can finish: with carriers
        // filling the shelf it would otherwise keep you at the counter for good. It did: ten minutes of a late visit were ten
        // minutes of standing there. Then it takes turns: an armful from the trees, an armful for the counter)
        if (z.kind === 'sell' && C.length && (topIndex(P.stack, D.MARKET.take) >= 0 || !padDone('cashier') && !core.nextPad(true)) && (haveFor(C[0].k, -1, null) || S.mk.stock.length >= 5 || (!C[0].ok && (topIndex(P.stack, D.MARKET.take) >= 0 || S.mk.stock.length)))) return { kind: 'sell', x: P.x, z: P.z, here: true };
        if (z.kind === 'sell' && padDone('cashier')) woods = true;
      }
      var here = padAt(P);
      if (here && (pour || P.paying > 0 || P.padT > 0.3 && core.small(here.id))) return { kind: 'pad', id: here.id, x: here.x, z: here.z, here: true };
      // money on the counter
      if (S.counter > 0 && !autoBank()) return { kind: 'cash', x: D.MARKET.cash[0], z: D.MARKET.cash[1] };
      // a helper slacking (and no foreman on the way): go and wake them
      var sl = core.slackers(), sb = null, sd = 1e9;
      sl.forEach(function (i) { var h = H[i], on = false; H.forEach(function (o) { if (o.role === 'boss' && o.tgt === i) on = true; }); if (on) return; var d = dist(P.x, P.z, h.x, h.z); if (d < sd) { sd = d; sb = { kind: 'wake', h: i, x: h.x, z: h.z }; } });
      if (sb) return sb;
      // the first trip goes one step at a time, in the order the goal pill says it: wait for the planks, then sell them
      if (S.tut === 2 && free > 0 && S.sts.saw.out.length + S.sts.saw.inq.length > 0) return { kind: 'out', st: 'saw', x: D.STATIONS.saw.out[0], z: D.STATIONS.saw.out[1] };
      if (S.tut === 3 && topIndex(P.stack, D.MARKET.take) >= 0) return { kind: 'sell', x: D.MARKET.sell[0], z: D.MARKET.sell[1] };
      // a pad you can finish now (the cheapest)
      // (builds, helpers and new areas first; an upgrade only while it is cheap next to the next of those)
      var best = core.nextPad(true);
      if (best) return { kind: 'pad', id: best.id, x: best.x, z: best.z, here: best === here };
      // a full stack goes where it's wanted
      var dest = n ? deliverDest(P.stack) : null;
      if (n >= cap) woods = false; if (n >= cap && dest) return dest;
      // piles waiting at the machines
      if (free > 0) {
        var pile = null;
        for (var k in D.STATIONS) {
          if (!stOpen(k)) continue;
          var s = S.sts[k], o = D.STATIONS[k].out, nearO = dist(P.x, P.z, o[0], o[1]) < 3;
          var cnt = s.out.length;
          if (cnt >= Math.min(free, 3) || (nearO && cnt + s.inq.length > 0)) { if (!pile || cnt > pile.n) pile = { kind: 'out', st: k, x: o[0], z: o[1], n: cnt }; }
        }
        if (woods) { g = bestTree(P); if (g) return g; woods = false; }
        if (pile) return pile;
        // a line building up at the counter and stock to sell, with no cashier: go and serve
        if (!padDone('cashier') && S.mk.stock.length && C.length >= Math.min(3, lineMax()) && C[0].ok && haveFor(C[0].k, -1, null)) return { kind: 'sell', x: D.MARKET.sell[0], z: D.MARKET.sell[1] };
        g = bestTree(P);
        if (g) return g;
      }
      if (dest) return dest;
      return { kind: 'wait', x: D.STATIONS.saw.out[0], z: D.STATIONS.saw.out[1] + 1.5 };
    }
    // The arrow keeps its word: piles grow and trees fall all the time, and the best place to go would change under a
    // player who is half way there. So it stays with what it said until you get there, it is no use any more, or
    // something that matters more comes up (a pad you can finish, money to collect, a helper to wake).
    var held = null, heldT = 0, FIRST = { pad: 1, cash: 1, wake: 1 };
    function sameGoal(a, b) { return a.kind === b.kind && a.st === b.st && a.tree === b.tree && a.id === b.id; }
    function stillGood(g) {
      var n = S.p.stack.length, st = S.sts[g.st], tr = S.trees[g.tree];
      if (S.playTime - heldT > 12 || S.playTime < heldT) return false;
      if (g.kind === 'out') return n < stackCap() && st.out.length > 0;
      if (g.kind === 'in') return topIndex(S.p.stack, [D.STATIONS[g.st].from]) >= 0 && st.inq.length < stCap(g.st);
      if (g.kind === 'tree') return n < stackCap() && (tr.st === 0 || tr.st === 1 && tr.left > 0) && !H.some(function (h) { return h.tgt === g.tree; });
      return g.kind === 'sell' && C.length > 0 && haveFor(C[0].k, -1, null) > 0;
    }
    core.goal = function () {
      var g = plan();
      if (held && !g.here && !FIRST[g.kind] && S.tut !== 2 && S.tut !== 3 && !sameGoal(g, held) && dist(S.p.x, S.p.z, held.x, held.z) > 1.2 && stillGood(held)) return held;
      if (g.here || g.kind === 'wait') held = null; else if (!held || !sameGoal(g, held)) { held = g; heldT = S.playTime; }
      return g;
    };

    // key pads build something new (a level-0 helper, a machine, an area); the rest are upgrades
    var HIRE = { jack: 1, carry: 1, fork: 1, boss: 1, op: 1, cashier: 1, coffee: 1 };
    function isKey(p) { return !p.max || p.max === 1 || p.kind === 'lodge' || p.kind === 'hall' || HIRE[p.kind] && padLv(p.id) === 0; }
    core.HIRE = HIRE;
    core.isKey = isKey;
    // THE NEXT PAD, one answer for the goal pill and for the arrow, so the words and the arrow never name two different
    // things: a build, helper or area you can pay for now; else an upgrade that is cheap next to the next of those, or
    // that is all there is within a few minutes' saving (once a new camp would double your sales that is the better thing
    // to do, and dear upgrades only put the next big one off); else the next build, helper or area to save for.
    var SMALL = 0.07;   // (0.3 until 25 December 2026: the small ones queued up in front of the next build, $5.6K of them between the Oak Forest and the $1.5K workshop. Every new thing came later, and the camp earned less for it too)
    function cheapest() {
      var key = null, up = null;
      D.PADS.forEach(function (p) {
        if (!padVisible(p)) return;
        var left = core.padLeft(p.id);
        if (isKey(p)) { if (!key || left < key.left) key = { p: p, left: left }; }
        else if (!up || left < up.left) up = { p: p, left: left };
      });
      return { key: key, up: up };
    }
    // more than about four minutes' income away
    core.farOff = function (left, min) { return left - S.cash > Math.max(80, core.income() * 60 * (min || 4)); };
    // (it keeps its word: two pads that cost nearly the same would take turns with every sale and every coin spent, so it stays
    // with one until that is bought, until you can pay for the other and not for this one, or for half a minute)
    var aimed = null;
    function pickAim() {
      var c = cheapest(), key = c.key, up = c.up;
      if (key && key.left <= S.cash) return key.p;
      if (up && (!key || up.left <= key.left * SMALL || up.left < key.left && core.farOff(key.left) && core.legacyBoost() < 1)) return up.p;
      return key ? key.p : null;
    }
    core.aim = function () {
      var p = pickAim(), a = aimed;
      if (a && p && p !== a.p && a.s === S && padVisible(a.p) && a.lv === padLv(a.p.id)) {
        var can = core.padLeft(p.id) <= S.cash, had = core.padLeft(a.p.id) <= S.cash;
        if (had ? !can || !isKey(p) || isKey(a.p) : !can && S.playTime - a.t < 30 && !(isKey(p) && !isKey(a.p) && core.legacyBoost() >= 1)) return a.p;
      }
      if (!a || a.p !== p || a.s !== S || !p || a.lv !== padLv(p.id)) aimed = p ? { p: p, lv: padLv(p.id), t: S.playTime, s: S } : null;
      return p;
    };
    // with afford: the next pad if you can pay it off now, else null (what the arrow leads to); without: the next build,
    // helper or area to save for, whatever upgrades come before it
    core.nextPad = function (afford) {
      if (afford) { var a = core.aim(); return a && core.padLeft(a.id) <= S.cash ? a : null; }
      var c = cheapest(); return c.key ? c.key.p : c.up ? c.up.p : null;
    };

    // WHAT THE NEXT LEVEL OF A PAD ADDS, worked out from the real numbers (the same rule before and after the level), for
    // the words by the pad and in the Crew panel (game.js padDesc): n in percent, or in pieces for the loads
    core.adds = function (id) {
      var p = PAD[id], lv = padLv(id), was = S.pads[id];
      function more(f) { var a = f(); S.pads[id] = { lv: lv + 1, paid: 0 }; var b = f(); if (was) S.pads[id] = was; else delete S.pads[id]; return [a, b]; }
      function pc(f) { var r = more(f); return Math.round((r[1] / r[0] - 1) * 100); }
      function plus(f) { var r = more(f); return r[1] - r[0]; }
      function rate(f) { return pc(function () { return 1 / f(); }); }
      switch (p.kind) {
        case 'pack': return { n: plus(stackCap) };
        case 'axe': return { n: pc(dmg) };
        case 'boots': return { n: pc(moveSpeed) };
        case 'spd': return { n: pc(function () { return stRate(p.st); }) };
        case 'till': return { n: rate(function () { return serveTime(-1); }) };
        case 'sign': case 'ads': return { n: rate(arriveEvery) };
        case 'price': case 'kiln': case 'lodge': return { n: pc(priceMult) };
        case 'carve': return { n: pc(function () { return saleValue(['furn', 1]); }) };
        case 'nursery': return { n: rate(function () { return regrow(D.SPECIES.pine); }) };
        case 'crew': return { n: pc(crewMult), m: plus(helperCap) };
        case 'bags': return { n: plus(helperCap) };
        case 'trees': return { n: D.TREES.filter(function (t) { return t.req === id; }).length };
        case 'op': return { n: Math.round((D.OP.speed - 1) * 100), m: Math.round((D.OP.value - 1) * 100) };
        case 'fork': return { n: D.HELPER.forkCap };
        case 'build': return { n: D.KINDS.furn.mult / D.KINDS.plank.mult };
      }
      return {};
    };

    // the visible pad with the least left to pay
    core.cheapPad = function () { var best = null, bl = Infinity; D.PADS.forEach(function (p) { if (!padVisible(p)) return; var l = core.padLeft(p.id); if (l < bl) { bl = l; best = p; } }); return best; };

    // ------------------------------------------------------------------ Legacy (prestige)
    // 10 points at $1M, then growing slower than the camp does (D.LEGACY.pow), so a new camp is a help, not a skip
    core.legacyGain = function () { return S.run >= D.LEGACY.unit ? Math.max(Math.floor(10 * Math.pow(S.run / D.LEGACY.unit, D.LEGACY.pow) + 1e-9), S.lg0) : 0; };
    // time for a new camp: it would at least double your sales, and the next big thing is more than eight minutes away (or
    // `min`); or it is worth x1.5 and that is more than an hour away, so this camp has come to a stop (D.LEGACY.worth, stall). tellCamp says it once, in the very first camp (S.tips bit 2), at four minutes already, for the banner. stays: this player was asked and said "Not yet" in this
    // camp (bit 8): from then on the page says it once a visit at most (game.js campLine)
    core.stays = function (on) { if (on) S.tips |= 8; return !!(S.tips & 8); };
    core.campTime = function (min) {
      var L = D.LEGACY, g = core.legacyBoost(); if (g < L.worth) return false;
      var b = core.nextPad(false); return !b || core.farOff(core.padLeft(b.id), g >= 1 ? min || L.far : L.stall);
    };
    // something you can pay for now, or in a few seconds, is waiting, however small: then nobody talks about a new camp
    core.affords = function () { var p = core.cheapPad(); return !!p && core.padLeft(p.id) - S.cash <= core.income() * 20; };
    // Legacy means something: a quarter of the way to the first point, or after one (the star spot and the button show)
    core.legacyOn = function () { return S.legacy > 0 || S.seeds > 0 || S.run >= D.LEGACY.unit * 0.25; };
    core.tellCamp = function () { if (S.prestiges > 0 || S.tips & 2 || !core.campTime(4) || core.affords()) return false; S.tips |= 2; return true; };
    // how much bigger sales get with a new camp now: 1 = twice what they are (0 if there is nothing to gain yet)
    core.legacyBoost = function () { var g = core.legacyGain(); return g < 1 ? 0 : D.LEGACY.per * g / legacyMult(); };
    core.backMins = function () { return D.LEGACY.back.filter(function (b) { return S.run <= b[0]; })[0].slice(1); };   // [from, to], measured
    core.doLegacy = function () {
      var g = core.legacyGain(); if (g < 1) return false;
      var keep = { legacy: S.legacy + g, legacyEver: S.legacyEver + g, prestiges: S.prestiges + 1, seeds: S.seeds + g, lastT: S.runT };
      core.reset(true); revBuckets.length = 0; revAcc = 0;   // the last camp's income is not this one's
      S.tips &= ~8;
      S.legacy = keep.legacy; S.legacyEver = keep.legacyEver; S.prestiges = keep.prestiges; S.seeds = keep.seeds; S.lastT = keep.lastT; S.tut = 6;
      S.stats.sold = 1;   // you know the ropes: the first pads are there from the start, without a first sale
      startKit();
      ev.push({ e: 'legacy', gain: g });
      return g;
    };
    // what a new camp begins with (Legacy upgrades): Head start cash, and Old friends already hired
    function startKit() {
      var c = lup('start');
      if (c > 0) S.cash += LUP.start.cash[Math.min(c, LUP.start.cash.length) - 1];
      if (friends()) { H.length = 0; syncHelpers(true); }
    }
    // Old friends: a lumberjack (and the trees to cut), then a carrier, then a cashier, unless they are here already
    function friends() {
      var f = lup('friends');
      ['trees1', 'jack1', 'carry', 'cashier'].slice(0, f ? f + 1 : 0).forEach(function (id) { if (!padDone(id)) S.pads[id] = { lv: 1, paid: 0 }; });
      return f > 0;
    }

    // ------------------------------------------------------------------ away from the game
    // Only helpers work while you're away. The first part (up to 10 minutes) is simulated for real at 0.25 s steps,
    // with every pile and cap as in play; the rest is paid at the rate of the last 5 simulated minutes, with timed
    // boosts counted only for the seconds they still had. Then x efficiency (50%, or 100% with Idle Pro).
    core.offlineEff = function () { return perks.offline ? 1 : D.OFFLINE.eff; };
    core.offlineCap = function () { return perks.offline ? D.OFFLINE.pro : D.OFFLINE.cap; };
    function away(seconds, eff) {
      seconds = Math.max(0, seconds);
      var simT = Math.min(seconds, 600), step = 0.25, steps = Math.round(simT / step), tailStart = Math.max(0, steps - 1200);
      var cashB = S.cash, runB = S.run, lifeB = S.life, soldB = S.stats.sold, tailBase = 0, rb = revBuckets.slice(), ra = revAcc, rt = revT;
      offlineMode = true; offTally = 0; offBase = 0;
      var evLen = ev.length;
      try {
        for (var i = 0; i < steps; i++) {
          var b0 = offBase;
          core.step(step);
          if (i >= tailStart) tailBase += offBase - b0;
        }
      } finally { offlineMode = false; revBuckets = rb; revAcc = ra; revT = rt; }
      ev.length = evLen;
      var simGross = offTally, tailLen = (steps - tailStart) * step;
      S.cash = cashB; S.run = runB; S.life = lifeB;
      var rest = seconds - simT, baseRate = tailLen > 0 ? tailBase / tailLen : 0, extra = 0;
      if (rest > 0) {
        var ends = [0, rest], live = [], k;
        for (k in S.boosts) { live.push(S.boosts[k]); ends.push(Math.min(rest, S.boosts[k].t)); }
        ends.sort(function (a, b) { return a - b; });
        for (var j = 1; j < ends.length; j++) {
          var a = ends[j - 1], bb = ends[j]; if (bb <= a) continue;
          var m = 1; live.forEach(function (x) { if (x.t > a) m *= x.mult; });
          extra += baseRate * m * (bb - a);
        }
        tickTimers(rest);
        ev.length = evLen;
        // trees finish growing back
        S.trees.forEach(function (tr, ti) { if (tr.st === 2 && treeOn(ti)) { tr.st = 0; tr.hp = D.SPECIES[D.TREES[ti].sp].hp; tr.t = 0; } });
      }
      var gross = simGross + extra, paid = T.safe(gross * eff * maker('guard'));
      S.cash += paid; S.run += paid; S.life += paid;
      return { away: seconds, gross: gross, eff: eff, paid: paid, items: S.stats.sold - soldB, helpers: H.length, cap: core.offlineCap() };
    }
    core.offline = function (now) {
      var secs = T.away(S.lastSeen, now, core.offlineCap()), real = S.lastSeen > 0 ? Math.max(secs, (now - S.lastSeen) / 1000) : secs;
      S.lastSeen = now; core.boat.pass(real); core.river.pass(real);
      if (secs < 60) return null;
      var r = away(secs, core.offlineEff());
      r.real = real;   // how long you were really gone (r.away is what was counted, up to r.cap)
      ev.push({ e: 'offline', r: r });
      return r;
    };
    core.touch = function (now) { S.lastSeen = now; };

    // ------------------------------------------------------------------ shop hooks
    core.setPerks = function (p) { var n = crewExtra(); p = p || {}; for (var k in perks) perks[k] = !!p[k]; if (crewExtra() !== n) syncHelpers(true); return perks; };
    core.addBoost = function (id, mult, seconds) {
      id = String(id); mult = +mult; seconds = +seconds;
      if (!(mult > 0) || !(seconds > 0) || !isFinite(mult) || !isFinite(seconds)) return false;
      var b = S.boosts[id];
      if (b) { b.t += seconds; b.mult = mult; } else S.boosts[id] = { mult: mult, t: seconds };
      ev.push({ e: 'boost', id: id }); return true;
    };
    core.cashFor = function (seconds) { return T.safe(seconds) * Math.max(S.incT < 60 ? core.income() : 0, S.inc, 0.5); };
    core.settled = function () { return S.prestiges > 0 || padDone('forest'); };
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
    core.house = House(core, Daily);   // the treehouse (js/house.js)
    core.boat = Boat(core, Daily);   // the river boat (js/boat.js)
    core.river = River(core);   // the far bank (js/river.js)
    core.badges = Badges(core);   // the camp badges (js/badges.js)
    core.reset(false);
    core.jobs = Jobs(core, Daily);   // the three jobs a day (js/jobs.js)
    return core;
  }

  // older saves: 'heartwood:v1' was a different game (departments and menus) and is not carried over; a v2 save
  // from before a version field just loads, field by field
  function migrate(o) { return o; }
  makeCore.migrate = migrate;
  makeCore.KIND_ORDER = KIND_ORDER;
  if (typeof module !== 'undefined' && module.exports) module.exports = makeCore;
  else { root.HW = root.HW || {}; root.HW.makeCore = makeCore; }
})(typeof window !== 'undefined' ? window : globalThis);
