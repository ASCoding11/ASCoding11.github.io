/*
 * Idle Mine Tycoon economy (MLCore): the whole game state and its rules, with no DOM, so node can test it (test.js).
 *
 *   var core = MLCore.create(savedObjectOrNull)      a fresh game, or a save (cleaned by MLCore.sanitize first)
 *   core.tick(realSeconds)                            runs whole 0.05 s steps (Tycoon.stepper), so any frame rate plays the same
 *   core.on(fn)                                       fn(event) for the screen's juice: {k:'dump'|'load'|'unload'|'sale'|...}
 *
 * THE CHAIN (per mine; every open mine runs at once and shares one cash pile). Amounts are dollars of ore.
 *   Shaft i: miners walk to the rock, dig, walk back and drop rate*2.4 s of ore in the crate (a 2.4 s trip at normal speed).
 *            Without a manager (or the Auto-Run pass) a trip only starts when the shaft is tapped (one more can be queued).
 *            Every tap also chips a nugget (D.SHAFT.nugget seconds of output, at least $1) that is sold on the spot.
 *   Lift:    goes down stopping at each crate with ore until the cage is full, comes up and tips the load on the pile;
 *            waits at the top while the pile is full. Without its manager (the operator) it makes one trip per tap.
 *   Yard:    the minecart (1-6 wagons) runs on rails from the pile to the market truck and sells its load there:
 *            cash += load * saleMult(). Without its manager (the driver) it makes one run per tap.
 *   Ore is conserved: every dollar mined is in a crate, the cage, the pile, the minecart or sold (test.js checks it).
 *   Any manager has a power (double speed 30 s, rest 3 min). The Auto-Run pass runs every part without managers.
 *
 * HELPERS (all bought, see D.HELP): the Foreman buys upgrades, the Supervisor wakes slackers, the Power Planner fires
 * powers, a break room per mine makes slacking rarer. SLACKING: a part that runs on its own (a managed shaft, the lift
 * operator, the minecart driver) sits down now and then while you play (D.SLACK) until tapped; never with Auto-Run,
 * and never in away earnings or skipTime (they use the steady rate).
 *
 * HIRED HANDS (D.HANDS): extra miners a shaft hires (+25% output each), up to handMax() a shaft: 2. Each Extra Hands pass
 * (perks crew1-3) puts one more in every shaft, right away (extraHands).
 *
 * MONEY. saleMult = (1 + starValue * stars) * (1 + 0.02 * trophies) * (2 with 2x Profits) * (2 with Mega Profits) * (1 + 0.01 * bones,
 * dig.js) * boosts, and a mine whose every shaft has been built once sells for D.FULL more, and every other mine for D.FULL_ALL more, for good (fullMult, S.full). Stars come from cashing
 * in (prestige), which resets the mines and keeps stars, trophies, goals, boosts, helpers, Star Powers, bones and finished mines' +25%. A company
 * that has earned E dollars in all (S.starEarn: mined money only, over every run) is worth starsAt(E) = floor(k * ((E /
 * unit)^pow - 1)) Stars (D.STAR); cashing in hands over the ones not held yet. Counting from everything ever earned means
 * a string of tiny runs gives almost nothing, and each cash-in needs the company to grow. starValue is 0.1, more with
 * the Brighter Stars power.
 * With passes too: Deep Bins and each Extra Hands also sell everything for D.PERK more, because bigger crates or more
 * miners alone add nothing whenever something else is the slowest part of a mine.
 *
 * THE GOLDEN HEADFRAME (D.TOWER, S.tower = its floors): the goal that never runs out, open once every mine is. Each floor is
 * +10% on every sale, every fifth one +75% (towerAdd), for good: it is never reset by cashing in.
 *
 * STAR POWERS (D.POWERS, S.pow = {id: level}): permanent upgrades bought with Stars. S.stars is every Star ever earned
 * and always counts for income; starsLeft() = S.stars - the price of the power levels owned, so nothing is stored twice.
 * Head Start (cash after cashing in), Loyal Crew (free managers after cashing in), Brighter Stars, Greased Gear (lift and
 * minecart speed), Strong Arm (taps), Rich Veins (gold veins), Night Shift (away hours), Haggler (cheaper shafts and mines).
 *
 * HOOKS for the shop (tycoon-shop.js): setPerks({x2, auto, speed, storage, offline, lift, mega, crew1, crew2, crew3})
 * (not saved; any other key is ignored),
 * addBoost(id, mult, seconds) (saved; the same id adds time), cashFor(seconds) (what the whole chain would sell in that
 * time with every shaft running), grant(cash, why) (not counted toward stars), skipTime(seconds) (pays what the
 * managed chain makes in that time), redeem(id, fn) / redeemed (each id applied once; the last 200 kept in the save).
 *
 * OFFLINE: offline(now) pays the managed chain's steady rate for the time away (Tycoon.away, 3 h cap, 6 h with Idle
 * Pro) at 50% (100% with Idle Pro), once: it moves lastSeen to now. Only parts with a manager count (a shaft, the lift and
 * the minecart all need one for a mine to earn while you're away), or every part with Auto-Run. A boost pays there for as
 * long as it has left, and is used up by the time that was paid. touch(now) keeps lastSeen; both notice a clock set back.
 */
(function (root) {
  'use strict';
  var T = root.Tycoon || (typeof require === 'function' ? require('../../tycoon.js') : null);
  var D = root.MLData || (typeof require === 'function' ? require('./data.js') : null);
  var Daily = root.TycoonJobs || (typeof require === 'function' ? require('../../tycoon-jobs.js') : null), Jobs = root.MLJobs || (typeof require === 'function' ? require('./jobs.js') : null);
  var Dig = root.MLDig || (typeof require === 'function' ? require('./dig.js') : null), Vein = root.MLVein || (typeof require === 'function' ? require('./vein.js') : null);
  var PERKS = ['x2', 'auto', 'speed', 'storage', 'offline', 'lift', 'mega', 'crew1', 'crew2', 'crew3'];
  var TRIP = 2 * D.SHAFT.walk + D.SHAFT.dig;

  function num(v, d) { return (typeof v === 'number' && isFinite(v)) ? v : (d || 0); }
  function pos(v) { v = num(v); return v > 0 ? v : 0; }
  function int(v, lo, hi, d) { v = Math.floor(num(v, d)); return Math.max(lo, Math.min(hi, v)); }

  // slk: seconds of slacking left (0 = working); nsk: seconds of play until the next slack (-1 = not set yet); sw: how
  // long the current slack has lasted; sk: what they do (0 nap, 1 phone, 2 coffee in a break room). Not kept in saves.
  // x: hired hands (extra miners, D.HANDS).
  function newShaft() { return { L: 1, x: 0, bin: 0, ph: 'idle', t: 0, load: 0, q: 0, mgr: false, ab: 0, cd: 0, burst: 0, tok: D.SHAFT.nuggetPerSec, slk: 0, nsk: -1, sw: 0, sk: 0 }; }
  // q: trips asked for by taps (at most 1 waiting), for a lift or minecart without its manager.
  function newLift() { return { L: 1, y: 0, ph: 'idle', t: 0, cargo: 0, stop: 0, tgt: 0, q: 0, boss: false, ab: 0, cd: 0, burst: 0, slk: 0, nsk: -1, sw: 0, sk: 0 }; }
  // The minecart: ph idle | load | go | sell | back; t: seconds (at speed 1) left in the phase; carry: ore on board.
  function newYard() { return { L: 1, pile: 0, ph: 'idle', t: 0, carry: 0, q: 0, boss: false, ab: 0, cd: 0, burst: 0, slk: 0, nsk: -1, sw: 0, sk: 0 }; }
  function newMine(open) { return { open: !!open, shafts: open ? [newShaft()] : [], lift: newLift(), yard: newYard(), brk: 0 }; }
  var MODES = ['half', 'all', 'save'];
  var OWE_MAX = 86400;   // seconds: see seen() below
  function fresh() {
    return {
      v: 3, cash: 0, stars: 0, runEarn: 0, starEarn: 0, totalEarn: 0, cur: 0,
      mines: D.MINES.map(function (_, m) { return newMine(m === 0); }),
      goal: 0, gid: '', troph: {}, pow: {}, stats: { taps: 0, sold: 0, abil: 0, prest: 0, hired: 0, mined: 0, nug: 0, wakes: 0, autoWakes: 0, slacks: 0, foreBuys: 0, hands: 0 },
      fore: { L: 0, on: true, mode: 'half' }, sup: 0, plan: { L: 0, on: true },
      tower: 0, starOff: 0, bal: D.BAL, oldRun: 0,   // the Golden Headframe's floors; sanitize, A SAVE FROM BEFORE
      boosts: [], redeemed: [], lastSeen: 0, awayPaid: 0, awayOwe: 0, set: {},
      jobs: null,  // today's three jobs (../tycoon-jobs.js); null = new today
      dig: null,   // the dig (dig.js); null = not begun
      full: {}     // mines whose every shaft has been built once, by id: +D.FULL there and +D.FULL_ALL in every other mine, for good
    };
  }

  // How old a saved object is, read from what is in it: 3 has `pow` or `starEarn`, 2 has `gid`, `fore`, `plan` or a lift or
  // minecart with its own operator (`boss`), 1 has none of them. Its `v` can't tell: until 22 December 2026 Tycoon.store
  // stamped its own version (1) on every save and save code, so saves with today's fields can say v 1 too. v is believed only when it says a save is newer.
  function ageOf(o) {
    if (o.v >= 3 || o.starEarn != null || (o.pow && typeof o.pow === 'object')) return 3;
    if (o.v >= 2 || typeof o.gid === 'string' || (o.fore && typeof o.fore === 'object') || (o.plan && typeof o.plan === 'object')) return 2;
    var boss = Array.isArray(o.mines) && o.mines.some(function (a) { return a && ((a.lift && a.lift.boss != null) || (a.yard && a.yard.boss != null)); });
    return boss ? 2 : 1;
  }

  // Goals are saved by index and id (gid). Old saves (no gid) used OLD_GOALS, so their index is mapped through the id.
  var OLD_GOALS = ['tap', 'sell', 'up1', 'lv5', 'mgr', 'lift', 'yard', 'lv10', 's2', 'mgr2', 'e5k', 's3', 'abil', 'l25', 's4', 'e1m', 's5', 'mine2', 'star'];
  function goalIndex(o) {
    var ids = D.GOALS.map(function (g) { return g.id; });
    var at = typeof o.gid === 'string' && o.gid ? ids.indexOf(o.gid) : -1;
    if (at >= 0) return at;
    var g = int(o.goal, 0, 1e6, 0);
    // '' = past the list. A save from before the long road (v2: 25 goals) picks up at the first new goal.
    if (typeof o.gid === 'string') return o.gid ? g : ageOf(o) < 3 ? Math.min(D.GOALS_V2, D.GOALS.length) : Math.max(g - int(o.glen, 1, 1e4, D.GOALS_WAS) + D.GOALS.length, D.GOALS.length);   // past a list that has grown since: as far past the new one
    if (g >= OLD_GOALS.length) return Math.min(D.GOALS_V2, D.GOALS.length);
    return Math.max(0, ids.indexOf(OLD_GOALS[g]));
  }

  var ONCE = {}; D.TROPHIES.forEach(function (t) { if (t.sec) ONCE[t.id] = 1; });
  var GOAL_MGR2 = D.GOALS.map(function (g) { return g.id; }).indexOf('mgr2');

  // STARS. All the Stars a company has earned by the time its mines have earned E dollars in all:
  // k * ((E / unit)^pow - 1), rounded down (none before `unit`). earnFor is the other way round: the earnings at
  // which Star number n arrives.
  function oldStarsAt(E) { var P = D.STAR.old; return E > P.unit ? Math.floor(P.k * (Math.pow(E / P.unit, P.pow) - 1) + 1e-9) : 0; }
  function starsAt(E) { return E > D.STAR.unit ? Math.floor(D.STAR.k * (Math.pow(E / D.STAR.unit, D.STAR.pow) - 1) + 1e-9) : 0; }
  function earnFor(n, P) { P = P || D.STAR; return n > 0 ? P.unit * Math.pow(n / P.k + 1, 1 / P.pow) : 0; }

  // The endless goals: "Earn $10M", then ten times more each time. earnStep: the first one not reached yet by someone who
  // has earned this much. Past EARN_LAST there is nothing left to ask for (numbers end at 1.8e308), so the last one stays.
  var EARN_LAST = 300;
  function earnGoal(k) { return k >= EARN_LAST ? Number.MAX_VALUE : 1e7 * Math.pow(10, k); }
  function earnStep(total) { var k = 0; while (k < EARN_LAST && total >= earnGoal(k)) k++; return k; }

  // A saved object from anywhere (localStorage, an import code) made safe: wrong types become defaults, numbers are
  // finite and in range, arrays are the right length. Unknown keys are dropped.
  function sanitize(o) {
    var S = fresh();
    if (!o || typeof o !== 'object') return S;
    var age = ageOf(o);
    S.cash = pos(o.cash); S.stars = Math.floor(Math.min(1e300, pos(o.stars))); S.runEarn = pos(o.runEarn); S.totalEarn = Math.max(pos(o.totalEarn), S.runEarn);
    // starEarn: everything ever earned by the mines (never bought cash), which is what Stars are counted from. A save
    // from before it existed starts where its Stars already are, so the Stars it has are kept and new ones come from here on.
    S.starEarn = o.starEarn == null ? earnFor(S.stars, o.bal >= 2 ? null : D.STAR.old) + S.runEarn : Math.max(pos(o.starEarn), S.runEarn);
    S.cur = int(o.cur, 0, D.MINES.length - 1, 0);
    S.goal = Math.min(goalIndex(o), D.GOALS.length + earnStep(S.totalEarn));   // never past the next "Earn $X"
    S.lastSeen = pos(o.lastSeen); S.awayPaid = pos(o.awayPaid); S.awayOwe = Math.min(OWE_MAX, pos(o.awayOwe));
    if (o.pow && typeof o.pow === 'object') for (var pk in D.POWERS) { var pl = int(o.pow[pk], 0, D.POWERS[pk].max, 0); if (pl) S.pow[pk] = pl; }
    if (o.troph && typeof o.troph === 'object') D.TROPHIES.forEach(function (t) { if (o.troph[t.id]) S.troph[t.id] = 1; });
    if (o.stats && typeof o.stats === 'object') for (var k in S.stats) S.stats[k] = pos(o.stats[k]);
    if (Array.isArray(o.boosts)) S.boosts = o.boosts.filter(function (b) { return b && typeof b.id === 'string' && pos(b.t) > 0 && pos(b.m) > 0; })
      .slice(0, 8).map(function (b) { return { id: b.id.slice(0, 24), m: Math.min(10, pos(b.m)), t: Math.min(7 * 86400, pos(b.t)) }; });
    if (Array.isArray(o.redeemed)) S.redeemed = o.redeemed.filter(function (x) { return typeof x === 'string'; }).slice(-200);
    if (o.set && typeof o.set === 'object') S.set = JSON.parse(JSON.stringify(o.set));
    ['sfx', 'music'].forEach(function (k) { if (S.set[k] != null) S.set[k] = Math.max(0, Math.min(1, +S.set[k] || 0)); });
    S.jobs = Daily.clean(o.jobs); S.dig = Dig.clean(o.dig);
    var H = D.HELP;
    if (o.fore && typeof o.fore === 'object') { S.fore.L = int(o.fore.L, 0, H.fore.max, 0); S.fore.on = o.fore.on !== false; S.fore.mode = MODES.indexOf(o.fore.mode) >= 0 ? o.fore.mode : 'half'; }
    S.sup = int(o.sup, 0, H.sup.max, 0);
    S.tower = int(o.tower, 0, D.TOWER.max, 0);
    if (o.plan && typeof o.plan === 'object') { S.plan.L = int(o.plan.L, 0, H.plan.max, 0); S.plan.on = o.plan.on !== false; }
    if (Array.isArray(o.mines)) D.MINES.forEach(function (MD, m) {
      var a = o.mines[m]; if (!a || typeof a !== 'object') return;
      var M = S.mines[m];
      M.open = m === 0 || !!a.open;
      if (!M.open) return;
      M.shafts = (Array.isArray(a.shafts) ? a.shafts : []).slice(0, MD.shafts).map(function (b) {
        var s = newShaft(); if (!b || typeof b !== 'object') return s;
        s.L = int(b.L, 1, D.MAXL, 1); s.x = int(b.x, 0, D.HANDS.top, 0); s.bin = pos(b.bin); s.mgr = !!b.mgr; s.ab = Math.min(D.ABILITY.sec, pos(b.ab)); s.cd = Math.min(D.ABILITY.cd + D.ABILITY.sec, pos(b.cd));
        return s;                                 // a trip in progress is dropped (it had not dug anything yet)
      });
      if (!M.shafts.length) M.shafts.push(newShaft());
      M.brk = int(a.brk, 0, D.HELP.brk.max, 0);
      var l = a.lift || {}; M.lift.L = int(l.L, 1, D.MAXL, 1); M.lift.boss = !!l.boss; M.lift.ab = Math.min(D.ABILITY.sec, pos(l.ab)); M.lift.cd = Math.min(D.ABILITY.cd + D.ABILITY.sec, pos(l.cd));
      M.lift.cargo = pos(l.cargo);                // the cage comes back to the top with what it held
      var y = a.yard || {}; M.yard.L = int(y.L, 1, D.MAXL, 1); M.yard.boss = !!y.boss; M.yard.ab = Math.min(D.ABILITY.sec, pos(y.ab)); M.yard.cd = Math.min(D.ABILITY.cd + D.ABILITY.sec, pos(y.cd));
      var carried = pos(y.carry); if (Array.isArray(y.w)) y.w.forEach(function (w) { if (w && typeof w === 'object') carried += pos(w.carry); });
      M.yard.pile = pos(y.pile) + carried;        // what the minecart (or, in v1 saves, the carriers) held goes back on the pile
      // v1 saves ran the lift and the warehouse for free; a mine that already had a shaft manager keeps them running.
      if (age < 2 && M.shafts.some(function (s) { return s.mgr; })) { M.lift.boss = true; M.yard.boss = true; }
    });
    D.MINES.forEach(function (MD, m) { if ((o.full && typeof o.full === 'object' && o.full[MD.id]) || S.mines[m].shafts.length >= MD.shafts) S.full[MD.id] = 1; });
    S.gid = S.goal < D.GOALS.length ? D.GOALS[S.goal].id : '';
    // A SAVE FROM BEFORE THE LONGER GAME (no `bal`). It keeps every Star it holds, and the ones it was about to cash in: starOff
    // is how many more that is than the new, slower curve gives for the same earnings, and new Stars come on top of it. The
    // run it is in keeps the old prices of mines and shafts (oldRun) until it cashes in: 1 the first list, 2 the second (`bal` 2, only the shafts of Prism Deep differ, midG).
    if (o.bal >= 2) { S.starOff = Math.floor(Math.min(1e300, pos(o.starOff))); S.oldRun = o.bal >= 3 ? int(o.oldRun, 0, 2, 0) : o.oldRun ? 1 : 2; }
    else {
      S.starOff = Math.max(0, Math.max(S.stars, oldStarsAt(S.starEarn)) - starsAt(S.starEarn));
      S.oldRun = 1;
    }
    return S;
  }

  // opts: { random: fn() → [0,1) (default Math.random), slack: false to switch slacking off (used by some tests) }
  function create(saved, opts) {
    opts = opts || {};
    var S = sanitize(saved);
    var rnd = typeof opts.random === 'function' ? opts.random : Math.random;
    var slackOn = opts.slack !== false;
    var foreT = 0, planT = 0, restT = 0, handTok = D.SHAFT.handPerSec;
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
    function rule(m) { return MD(m).rule || {}; }                               // what is special about mine m (data.js D.MINES)
    // A shaft's hired hands multiply its output (handsMult), whatever level L is asked about.
    function handsMult(m, i) { var M = S.mines[m], s = M && M.shafts[i]; return 1 + D.HANDS.bonus * (s ? (s.x || 0) + extraHands(s) : 0); }
    // Extra Hands: how many passes, and how many free hands they put in shaft s (one that hired past the cap with the old passes keeps those, and they count).
    function crewExtra() { return (perks.crew1 ? 1 : 0) + (perks.crew2 ? 1 : 0) + (perks.crew3 ? 1 : 0); }
    function extraHands(s) { return Math.max(0, D.HANDS.max + crewExtra() - Math.max(s.x || 0, D.HANDS.max)); }
    function rate(m, i, L) { return MD(m).mult * D.SHAFT.P0 * Math.pow(D.SHAFT.PG, i) * L * Math.pow(2, passed(L)) * handsMult(m, i); }
    function miners(L) { return T.passed(L, D.SHAFT.miners); }
    function wagons(L) { return T.passed(L, D.YARD.wagons); }
    // Star Powers
    function powL(id) { return S.pow[id] || 0; }
    function powPrice(id, L) { var P = D.POWERS[id]; return Math.round(P.c0 * Math.pow(P.g, L - 1)); }
    function starsSpent() { var t = 0; for (var id in D.POWERS) for (var l = 1; l <= powL(id); l++) t += powPrice(id, l); return t; }
    function starsLeft() { return Math.max(0, S.stars - starsSpent()); }
    function starVal() { return D.STAR.bonus + D.POWERS.shine.add * powL('shine'); }
    function gearMult() { return 1 + D.POWERS.gear.add * powL('gear'); }
    function moverMult() { return (perks.speed ? 1.5 : 1) * gearMult(); }
    function dealMult() { return 1 - D.POWERS.deal.off * powL('deal'); }
    function crewShafts() { var l = powL('crew'); return l ? D.POWERS.crew.shafts[l - 1] : 0; }
    // Loyal Crew: the free managers of mine m (the lift and minecart crews, and the first shafts' managers).
    function applyCrew(m) {
      var M = S.mines[m], n = crewShafts(); if (!M || !M.open || !powL('crew')) return;
      M.lift.boss = true; M.yard.boss = true;
      M.shafts.forEach(function (s, i) { if (i < n) s.mgr = true; });
    }
    function shaftSpd(s) { return (perks.speed ? 1.5 : 1) * (s.ab > 0 ? D.ABILITY.mult : 1) * (s.burst > 0 ? D.TAPBURST.mult : 1); }
    function crateCap(m, i) { var s = S.mines[m].shafts[i]; return rate(m, i, s.L) * D.SHAFT.crateSec * (perks.storage ? 2 : 1); }
    function liftCapAt(m, L) { return MD(m).mult * D.LIFT.cap0 * Math.pow(D.LIFT.capG, L - 1) * Math.pow(D.LIFT.msMult, passed(L)) * (rule(m).load || 1) * (perks.lift ? 2 : 1); }
    function liftCap(m) { return liftCapAt(m, S.mines[m].lift.L); }
    function liftBaseSpd(L) { return Math.min(D.LIFT.spdMax, D.LIFT.spd0 * Math.pow(D.LIFT.spdG, L - 1)); }
    function liftSpd(m) { var l = S.mines[m].lift; return liftBaseSpd(l.L) * (rule(m).lift || 1) * moverMult() * (l.ab > 0 ? D.ABILITY.mult : 1) * (l.burst > 0 ? D.TAPBURST.mult : 1); }
    function wCapAt(m, L) { return MD(m).mult * D.YARD.cap0 * Math.pow(D.YARD.capG, L - 1) * Math.pow(D.YARD.msMult, passed(L)) * (rule(m).load || 1) * (perks.storage ? 2 : 1); }
    function wCap(m) { return wCapAt(m, S.mines[m].yard.L); }                 // one wagon's load
    function cartCapAt(m, L) { return wCapAt(m, L) * wagons(L); }
    function cartCap(m) { return cartCapAt(m, S.mines[m].yard.L); }            // the whole train's load
    function cartBaseSpd(L) { return Math.min(D.YARD.spdMax, D.YARD.spd0 * Math.pow(D.YARD.spdG, L - 1)); }
    function yardSpd(m) { var y = S.mines[m].yard; return cartBaseSpd(y.L) * (rule(m).cart || 1) * moverMult() * (y.ab > 0 ? D.ABILITY.mult : 1) * (y.burst > 0 ? D.TAPBURST.mult : 1); }
    function cartRateAt(m, L, sp) { return cartCapAt(m, L) * cartBaseSpd(L) * (rule(m).cart || 1) * sp / (2 * D.YARD.run + 2 * D.YARD.load); }
    function yardRate(m, sp) { return cartRateAt(m, S.mines[m].yard.L, sp); }
    // A lift round trip to shaft `deep` with `stops` loading stops, in seconds at its base speed for level L.
    function liftRateAt(m, L, deep, stops, sp) { var trip = (2 * deep * D.LIFT.row + (stops + 1) * D.LIFT.load) / (liftBaseSpd(L) * (rule(m).lift || 1) * sp); return liftCapAt(m, L) / trip; }
    function pileCap(m) { return Math.max(D.YARD.pileMin * MD(m).mult, yardRate(m, gearMult()) * D.YARD.pileSec * (perks.storage ? 0.5 : 1)) * (perks.storage ? 2 : 1); }
    function isAuto(s) { return perks.auto || s.mgr; }
    function liftAuto(m) { return perks.auto || S.mines[m].lift.boss; }
    function yardAuto(m) { return perks.auto || S.mines[m].yard.boss; }
    function trophies() { var n = 0; for (var k in S.troph) if (S.troph[k] && !ONCE[k]) n++; return n; }   // (the ones that pay for good)
    core.trophiesAll = function () { return D.TROPHIES.filter(function (t) { return S.troph[t.id]; }).length; };
    function boostMult() { var x = 1; S.boosts.forEach(function (b) { if (b.t > 0) x *= b.m; }); return x; }
    function starMult(extra) { return 1 + starVal() * (S.stars + (extra || 0)); }
    function saleMult() { return starMult() * (1 + D.TROPHY * trophies()) * (perks.x2 ? 2 : 1) * (perks.mega ? 2 : 1) * (perks.auto ? D.PERK.auto : 1) * (perks.lift ? D.PERK.lift : 1) * (perks.offline ? D.PERK.pro : 1) * (perks.storage ? D.PERK.bins : 1) * Math.pow(D.PERK.hands, crewExtra()) * towerMult() * core.dig.mult() * boostMult(); }
    // a mine finished once (all shafts built) pays D.FULL more itself, and all the others D.FULL_ALL more for each such mine, for good
    function fullMult(m) { var n = 0, k; for (k in S.full) if (k !== MD(m).id) n++; return (S.full[MD(m).id] ? 1 + D.FULL : 1) * (1 + D.FULL_ALL * n); }
    core.isFull = function (m) { return !!S.full[MD(m).id]; };
    function towerMult() { var b = Math.floor(S.tower / D.TOWER.step); return Math.pow(1 + D.TOWER.per, S.tower - b) * Math.pow(1 + D.TOWER.big, b); }

    // Steady rate of one mine's chain, $ of ore a second before saleMult. all: count every part as running (as if it
    // had a manager); otherwise only parts with a manager (or everything with Auto-Run) count.
    function flowOf(m, all) {
      var M = S.mines[m]; if (!M.open) return { shafts: 0, lift: 0, yard: 0, rate: 0, neck: '' };
      var sh = 0, deep = 0, stops = 0, sp = perks.speed ? 1.5 : 1, mv = moverMult();
      M.shafts.forEach(function (s, i) {
        if (all || isAuto(s)) { sh += rate(m, i, s.L) * sp; deep = i + 1; stops++; }
      });
      var lift = 0;
      if (stops && (all || liftAuto(m))) lift = liftRateAt(m, M.lift.L, deep, stops, mv);
      var yard = all || yardAuto(m) ? yardRate(m, mv) : 0;
      var r = Math.min(sh, lift, yard);
      if (!stops) r = 0;
      var neck = !stops ? '' : r === sh ? 'shafts' : r === lift ? 'lift' : 'yard';
      return { shafts: sh, lift: lift, yard: yard, rate: r * echoMult(m) * fullMult(m), neck: neck };
    }
    // Which part the ore is piling up behind: 'lift', 'yard' or '' (none, or a part that only waits for taps). A full crate
    // alone doesn't make it the lift: behind a slow minecart the pile fills, the lift can't tip out, and then the crates
    // fill too. So it is the slowest part (flowOf, the same one the panel says to upgrade first), once something is full.
    function jamOf(m) {
      var M = S.mines[m]; if (!M.open) return '';
      var nk = flowOf(m).neck, full = function (s, i) { return s.bin >= crateCap(m, i) * 0.98; };
      if (nk === 'yard' && yardAuto(m)) return M.yard.pile >= pileCap(m) * 0.98 || M.shafts.some(full) ? 'yard' : '';
      return nk === 'lift' && liftAuto(m) && M.shafts.some(full) ? 'lift' : '';
    }
    function echoMult(m) { var R = rule(m); return R.every ? 1 + (R.pays - 1) / R.every : 1; }   // Prism Deep's echo, on average
    function rateAll(all) { var r = 0; S.mines.forEach(function (M, m) { r += flowOf(m, all).rate; }); return r; }

    // ---------------------------------------------------------------- earning
    // the "$/s" on the counter is what the mine makes now: not what it made while you were away, nor a time skip
    function earn(cash, m, why) {
      cash = pos(cash); if (!cash) return 0;
      S.cash += cash; S.runEarn += cash; S.starEarn += cash; S.totalEarn += cash; if (why !== 'away' && why !== 'skip' && why !== 'vein' && why !== 'bone') ringAcc += cash;
      return cash;
    }

    // ---------------------------------------------------------------- slacking
    // u: a shaft, the lift or the minecart. can: they run on their own right now. boss: their part has a manager.
    function slackLen(m) { var M = S.mines[m]; return M.brk ? D.HELP.brk.dur[M.brk - 1] : D.SLACK.dur; }
    function arm(u, m, boss) {
      var M = S.mines[m], k = (boss ? D.SLACK.mgr : 1) * (M.brk ? D.HELP.brk.mult[M.brk - 1] : 1);
      u.nsk = (D.SLACK.min + rnd() * (D.SLACK.max - D.SLACK.min)) * k;
    }
    function slackTick(u, dt, m, kind, i, w, can, boss) {
      if (!slackOn || perks.auto) { if (u.slk > 0) { u.slk = 0; arm(u, m, boss); } return false; }
      if (u.slk > 0) {
        u.slk -= dt; u.sw += dt;
        if (S.sup > 0 && u.sw >= D.HELP.sup.delay[S.sup - 1]) { wake(m, kind, i, w, true); return false; }
        if (u.slk <= 0) { u.slk = 0; arm(u, m, boss); emit({ k: 'slackEnd', m: m, kind: kind, i: i, w: w }); return false; }
        return true;
      }
      if (!can) return false;
      if (u.nsk < 0) { arm(u, m, boss); u.nsk = Math.max(u.nsk, D.SLACK.first); }
      u.nsk -= dt;
      if (u.nsk > 0) return false;
      u.slk = slackLen(m); u.sw = 0; u.sk = S.mines[m].brk ? 2 : (rnd() < 0.5 ? 0 : 1);
      S.stats.slacks++;
      emit({ k: 'slack', m: m, kind: kind, i: i, w: w, sk: u.sk, first: S.stats.slacks === 1 });
      return true;
    }
    function unit(m, kind, i, w) { var M = S.mines[m]; if (!M || !M.open) return null; return kind === 'shaft' ? M.shafts[i] || null : kind === 'lift' ? M.lift : kind === 'yard' ? M.yard : null; }
    function wake(m, kind, i, w, auto) {
      var u = unit(m, kind, i, w); if (!u || !(u.slk > 0)) return false;
      var M = S.mines[m], boss = kind === 'shaft' ? u.mgr : kind === 'lift' ? M.lift.boss : M.yard.boss;
      u.slk = 0; u.sw = 0; arm(u, m, boss);
      u.burst = Math.max(u.burst, D.SLACK.wakeBurst);
      if (auto) S.stats.autoWakes++; else S.stats.wakes++;
      emit({ k: 'wake', m: m, kind: kind, i: i, w: w, auto: !!auto });
      return true;
    }
    core.wake = function (m, kind, i, w) { return wake(m, kind, i || 0, w == null ? -1 : w, false); };
    // Everyone sitting down in mine m: [{ kind, i, w, left, sk }].
    core.slackers = function (m) {
      var M = S.mines[m], out = []; if (!M || !M.open) return out;
      M.shafts.forEach(function (s, i) { if (s.slk > 0) out.push({ kind: 'shaft', i: i, w: -1, left: s.slk, sk: s.sk }); });
      if (M.lift.slk > 0) out.push({ kind: 'lift', i: 0, w: -1, left: M.lift.slk, sk: M.lift.sk });
      if (M.yard.slk > 0) out.push({ kind: 'yard', i: 0, w: -1, left: M.yard.slk, sk: M.yard.sk });
      return out;
    };
    // The goal "Wake up a slacker" is up: somebody sits down within a few seconds instead of minutes, in the mine on view.
    function sitSoon() {
      if (!slackOn || perks.auto) return; var M = S.mines[S.cur], us = M.shafts.filter(function (s) { return s.mgr; }); if (M.lift.boss) us.push(M.lift); if (M.yard.boss) us.push(M.yard);
      if (!us.length || us.some(function (u) { return u.slk > 0 || (u.nsk >= 0 && u.nsk <= D.SLACK.goal); })) return; us[0].nsk = D.SLACK.goal;
    }
    // Make someone sit down now (dev tools and tests).
    core.forceSlack = function (m, kind, i) { var u = unit(m, kind, i || 0, -1); if (!u || u.slk > 0) return false; u.nsk = 1e-9; u.sk = S.mines[m].brk ? 2 : 0; return true; };

    // ---------------------------------------------------------------- the foreman and the power planner
    // THE FOREMAN, on every setting: (1) for a minute after the welcome-back card he leaves the money alone (youFirst): the player
    // chooses first. (2) What the player is saving for stays: he never takes the cash below the price of the next mine (or the
    // next floor of the Golden Headframe) once that is within reach, a visit's earnings away (foreKeep). (3) Missing managers come
    // first, and he saves for one he can't pay yet. Then, by setting: 'half' and 'all' buy levels for the slowest part
    // ('half' leaves the price of the next shaft alone too, foreKeepShaft); 'save'
    // builds the next shaft the moment he can and buys no level as long as there is a shaft to build.
    core.youFirst = function () { restT = D.HELP.fore.rest; };
    core.foreRest = function () { return restT; };
    core.nextMine = function () { for (var k = 0; k < S.mines.length; k++) if (!S.mines[k].open) return k; return -1; };
    core.foreKeep = function (inc) {   // inc: what comes in by itself a second, if you have it at hand
      var k = core.nextMine(), c = k < 0 ? core.towerCost() : core.mineCost(k);
      return c && c <= S.cash + (inc != null ? inc : core.idleRate() / boostMult()) * D.HELP.fore.visit ? c : 0;
    };
    // on 'half' he also leaves the price of the next shaft alone, if that comes first: { c, m: the mine it is in }, or null
    core.foreKeepShaft = function (inc) {
      var b = S.fore.mode === 'half' ? core.foreShaft() : -1, c = b < 0 ? 0 : core.buildCost(b), k; if (!c) return null;
      if (inc == null) inc = core.idleRate() / boostMult();
      k = core.foreKeep(inc); return (!k || c < k) && c <= S.cash + inc * D.HELP.fore.visit ? { c: c, m: b } : null;
    };
    // what one more level of a part adds, in $ a second, if the rest of the mine keeps up
    function gainOf(m, kind, i) {
      var M = S.mines[m], L = kind === 'shaft' ? M.shafts[i].L : M[kind].L, n = M.shafts.length, mv = moverMult();
      function at(l) { return kind === 'shaft' ? rate(m, i, l) * (perks.speed ? 1.5 : 1) : kind === 'lift' ? liftRateAt(m, l, n, n, mv) : cartRateAt(m, l, mv); }
      return (at(L + 1) - at(L)) * saleMult() / boostMult() * echoMult(m) * fullMult(m);
    }
    // the shaft 'save' is about: in the mine on view, else in the newest mine that has one to build (-1: none)
    core.foreShaft = function () { if (core.buildCost(S.cur)) return S.cur; for (var m = S.mines.length - 1; m >= 0; m--) if (core.buildCost(m)) return m; return -1; };
    function foreHire(order) {   // the price of the first missing manager he can't pay yet, or -1 when he has just hired one; 0: nobody is missing
      for (var o = 0; o < order.length; o++) {
        var m = order[o], M = S.mines[m], miss = M.shafts.map(function (s, i) { return s.mgr ? null : ['shaft', i]; }).concat([M.lift.boss ? null : ['lift', 0], M.yard.boss ? null : ['yard', 0]]).filter(Boolean);
        if (!miss.length || perks.auto) continue;
        miss.sort(function (a, b) { return core.hireCost(m, a[0], a[1]) - core.hireCost(m, b[0], b[1]); });
        if (core.hireCost(m, miss[0][0], miss[0][1]) <= S.cash - core.foreKeep() && core.hire(m, miss[0][0], miss[0][1], 'fore')) { emit({ k: 'foreman', m: m, kind: miss[0][0], i: miss[0][1], n: 0 }); return -1; }
        return core.hireCost(m, miss[0][0], miss[0][1]);
      }
      return 0;
    }
    function foremanAct() {
      if (restT > 0) return;
      var order = [S.cur]; for (var a = S.mines.length - 1; a >= 0; a--) if (a !== S.cur && S.mines[a].open) order.push(a);
      var miss = foreHire(order); if (miss < 0) return;
      var mode = S.fore.mode, b = mode === 'save' ? core.foreShaft() : -1;
      if (b >= 0) { if (!miss && core.buildCost(b) <= S.cash - core.foreKeep()) core.build(b, 'fore'); return; }
      // On the way to the next mine he only buys a level that has paid for itself in half of the time it still takes, so it
      // comes sooner, never later; with the price in hand, only from what is over it. While he saves for a manager: small levels
      // only, a twentieth of that price at most.
      function budgetOk(cost, m, kind, i) {
        if (cost > S.cash * (mode === 'all' ? 1 : 0.5) || (miss && cost > miss * 0.05)) return false;
        var inc = core.idleRate() / boostMult(), sh = core.foreKeepShaft(inc);
        return [sh ? sh.c : 0, core.foreKeep(inc)].every(function (keep) {
          var wait = keep && (keep - S.cash) / Math.max(1e-9, inc);
          return !keep || (S.cash >= keep ? cost <= S.cash - keep : cost <= gainOf(m, kind, i) * wait / 2);
        });
      }
      var left = D.HELP.fore.buys[S.fore.L - 1];
      for (var o = 0; o < order.length && left > 0; o++) {
        var m = order[o], M = S.mines[m]; if (!M.open) continue;
        var last = null, n = 0;
        while (left > 0) {
          var f = flowOf(m, true);
          var opts = f.neck === 'lift' || f.neck === 'yard' ? [[f.neck, 0]] : M.shafts.map(function (s, i) { return ['shaft', i]; });
          var best = null, bc = Infinity;
          opts.forEach(function (x) { var inf = core.upInfo(m, x[0], x[1], 1); if (inf && inf.n && inf.cost < bc) { bc = inf.cost; best = x; } });
          if (!best || !budgetOk(bc, m, best[0], best[1]) || !core.buyUp(m, best[0], best[1], 1, 'fore')) break;
          left--; n++; last = best; S.stats.foreBuys++;
        }
        if (n) { emit({ k: 'foreman', m: m, kind: last[0], i: last[1], n: n }); return; }
      }
    }
    function plannerAct() {
      S.mines.forEach(function (M, m) {
        if (!M.open) return;
        M.shafts.forEach(function (s, i) { if (s.mgr && s.cd <= 0) core.ability(m, 'shaft', i, 'plan'); });
        if (M.lift.boss && M.lift.cd <= 0) core.ability(m, 'lift', 0, 'plan');
        if (M.yard.boss && M.yard.cd <= 0) core.ability(m, 'yard', 0, 'plan');
      });
    }

    // ---------------------------------------------------------------- the step
    // A part's step is work: dt x its speed, spent phase by phase (*Move uses some and says what is left). So a part fast
    // enough to finish several phases inside one step does, and twice the speed is twice the ore however fast it already goes.
    var PHASES = 80;
    function stepShaft(m, i, dt) {
      var s = S.mines[m].shafts[i];
      if (s.tok < D.SHAFT.nuggetPerSec) s.tok = Math.min(D.SHAFT.nuggetPerSec, s.tok + D.SHAFT.nuggetPerSec * dt);
      if (s.ab > 0) s.ab = Math.max(0, s.ab - dt);
      if (s.cd > 0) s.cd = Math.max(0, s.cd - dt);
      if (s.burst > 0) s.burst = Math.max(0, s.burst - dt);
      if (slackTick(s, dt, m, 'shaft', i, -1, isAuto(s), s.mgr)) return;   // sitting down: everything waits
      for (var u = dt * shaftSpd(s), n = 0; u > 0 && n < PHASES; n++) u = shaftMove(m, i, s, u);
    }
    function shaftMove(m, i, s, u) {
      if (s.ph === 'idle') {
        if (!(s.bin < crateCap(m, i) && (isAuto(s) || s.q > 0))) return 0;
        if (!isAuto(s)) s.q--; s.ph = 'go'; s.t = D.SHAFT.walk;
      }
      s.t -= u;
      if (s.t > 0) return 0;
      u = -s.t;
      if (s.ph === 'go') { s.ph = 'dig'; s.t = D.SHAFT.dig; }
      else if (s.ph === 'dig') { s.ph = 'back'; s.t = D.SHAFT.walk; s.load = rate(m, i, s.L) * TRIP; }
      else if (s.ph === 'back') {
        var put = Math.min(s.load, Math.max(0, crateCap(m, i) - s.bin));
        s.bin += put; S.stats.mined += put; s.load = 0; s.ph = 'idle'; s.t = 0;
        emit({ k: 'dump', m: m, i: i, amt: put });
      }
      return u;
    }
    function nextStop(M, from) { for (var j = from; j < M.shafts.length; j++) if (M.shafts[j].bin > 0) return j + 1; return 0; }
    function stepLift(m, dt) {
      var M = S.mines[m], l = M.lift;
      if (l.ab > 0) l.ab = Math.max(0, l.ab - dt);
      if (l.cd > 0) l.cd = Math.max(0, l.cd - dt);
      if (l.burst > 0) l.burst = Math.max(0, l.burst - dt);
      var auto = liftAuto(m);
      if (slackTick(l, dt, m, 'lift', 0, -1, auto, l.boss)) return;
      for (var u = dt * liftSpd(m), n = 0; u > 0 && n < PHASES; n++) u = liftMove(m, M, l, auto, u);
    }
    function liftMove(m, M, l, auto, u) {
      if (l.ph === 'idle') {
        if (l.cargo > 0) { l.ph = 'unload'; l.t = D.LIFT.load; return u; }
        var st = nextStop(M, 0);
        if (!(st && M.yard.pile < pileCap(m) && (auto || l.q > 0))) return 0;
        if (!auto) l.q--; l.ph = 'down'; l.tgt = st; return u;
      }
      if (l.ph === 'down' || l.ph === 'up') {
        var way = Math.abs(l.tgt - l.y) * D.LIFT.row;
        if (u < way) { l.y += (l.tgt > l.y ? 1 : -1) * u / D.LIFT.row; return 0; }
        l.y = l.tgt; l.t = D.LIFT.load;
        if (l.ph === 'down') { l.ph = 'load'; l.stop = l.tgt; } else l.ph = 'unload';
        return u - way;
      }
      l.t -= u;
      if (l.t > 0) return 0;
      u = -l.t;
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
        if (l.cargo > 1e-12) { l.t = 0.1; return 0; }      // the pile is full: wait at the top
        l.cargo = 0; l.ph = 'idle'; l.stop = 0;
      }
      return u;
    }
    function stepYard(m, dt) {
      var y = S.mines[m].yard;
      if (y.ab > 0) y.ab = Math.max(0, y.ab - dt);
      if (y.cd > 0) y.cd = Math.max(0, y.cd - dt);
      if (y.burst > 0) y.burst = Math.max(0, y.burst - dt);
      var auto = yardAuto(m);
      if (slackTick(y, dt, m, 'yard', 0, -1, auto, y.boss)) return;
      for (var u = dt * yardSpd(m), n = 0; u > 0 && n < PHASES; n++) u = yardMove(m, y, auto, u);
    }
    function yardMove(m, y, auto, u) {
      if (y.ph === 'idle') {
        if (!(y.pile > 0 && (auto || y.q > 0))) return 0;
        if (!auto) y.q--; y.ph = 'load'; y.t = D.YARD.load;
      }
      y.t -= u;
      if (y.t > 0) return 0;
      u = -y.t;
      if (y.ph === 'load') {
        var cap = cartCap(m), take = Math.min(y.pile, cap); y.pile -= take; if (y.pile < 1e-9 * cap) { take += y.pile; y.pile = 0; }
        y.carry = take;
        if (take > 0) { y.ph = 'go'; y.t = D.YARD.run; emit({ k: 'cart', m: m, amt: take }); } else { y.ph = 'idle'; y.t = 0; }
      } else if (y.ph === 'go') { y.ph = 'sell'; y.t = D.YARD.load; }
      else if (y.ph === 'sell') {
        var amt = y.carry; y.carry = 0; S.stats.sold += amt;
        var R = rule(m), echo = !!R.every && (y.ec = (y.ec || 0) + 1) % R.every === 0;
        var got = earn(amt * saleMult() * fullMult(m) * (echo ? R.pays : 1), m, 'sale');
        emit({ k: 'sale', m: m, amt: amt, cash: got, echo: echo });
        y.ph = 'back'; y.t = D.YARD.run;
      } else if (y.ph === 'back') { y.ph = 'idle'; y.t = 0; }
      return u;
    }
    function step(dt) {
      dt = dt || D.STEP;
      for (var m = 0; m < S.mines.length; m++) {
        var M = S.mines[m]; if (!M.open) continue;
        for (var i = 0; i < M.shafts.length; i++) stepShaft(m, i, dt);
        stepLift(m, dt); stepYard(m, dt);
      }
      if (handTok < D.SHAFT.handPerSec) handTok = Math.min(D.SHAFT.handPerSec, handTok + D.SHAFT.handPerSec * dt);
      if (restT > 0) restT = Math.max(0, restT - dt);
      if (S.fore.L > 0 && S.fore.on) { foreT += dt; if (foreT >= D.HELP.fore.every[S.fore.L - 1]) { foreT = 0; foremanAct(); } }
      if (S.plan.L > 0 && S.plan.on) { planT += dt; if (planT >= 0.5) { planT = 0; plannerAct(); } }
      if (S.boosts.length) useBoosts(dt);
      core.jobs.tick(dt); core.dig.tick(dt); core.vein.tick(dt);
      ringT += dt;
      if (ringT >= 1) { ring.push(ringAcc); ringAcc = 0; ringT -= 1; if (ring.length > 10) ring.shift(); }
      checkT += dt;
      if (checkT >= 0.25) { checkT = 0; checkGoal(); checkTrophies(); }
    }
    core.step = step;
    var stepper = T.stepper(D.STEP, step, 400);
    core.tick = function (real) { return stepper(real); };

    // ---------------------------------------------------------------- taps
    core.handShare = function (l) { return D.SHAFT.hand + D.SHAFT.handArm * (l == null ? powL('arm') : l); };
    core.tapShaft = function (m, i) {
      var M = S.mines[m]; if (!M || !M.open || !M.shafts[i]) return 0;
      var s = M.shafts[i];
      S.stats.taps++;
      if (s.slk > 0) { wake(m, 'shaft', i, -1, false); return 0; }
      // (it also hurries the miners; not those of a manager from the first cash-in on: the deepest shaft earns most of all there is, so
      // twice as fast there was twice the income before the nugget even counted)
      if (!(S.stars > 0 && isAuto(s))) s.burst = 1;
      if (!isAuto(s)) { if (s.ph === 'idle' && s.q < 1) s.q = 1; else if (s.q < 1) s.q = 1; }
      var got = 0;
      if (s.tok >= 1) {
        s.tok -= 1;
        var v = Math.max(D.SHAFT.nuggetMin * MD(m).mult, rate(m, i, s.L) * D.SHAFT.nugget) * (rule(m).tap || 1) * (1 + powL('arm'));
        S.stats.nug += v;
        v *= saleMult() * fullMult(m);
        // From the first cash-in on a tap is worth a share of what everything earns a second, on every shaft: at least D.SHAFT.hand
        // (more with Strong Arm), so work by hand keeps paying, and at most D.SHAFT.handMax, so four taps a second never more than
        // double it. Taps past handPerSec a second only get the small share. Before the first cash-in a tap is a nugget and no more
        if (S.stars > 0) {
          var own = handTok >= 1, lo = core.idleRate() * core.handShare(), hi = Math.max(core.fullRate() * (own ? D.SHAFT.handMax : D.SHAFT.hand), D.SHAFT.nuggetMin * MD(m).mult * (1 + powL('arm')) * saleMult());
          if (own) handTok -= 1; v = Math.min(hi, own ? Math.max(v, lo) : v);
        }
        got = earn(v, m, 'nugget');
        emit({ k: 'nugget', m: m, i: i, cash: got });
      }
      return got;
    };
    // Tapping the lift or the minecart wakes whoever is slacking there ('wake'). Without its manager a tap sends it on
    // one trip ('send'; one more can be queued while it runs); a moving one is also hurried ('hurry').
    function tapMover(m, kind) {
      var M = S.mines[m]; if (!M || !M.open) return '';
      var d = kind === 'lift' ? M.lift : M.yard, auto = kind === 'lift' ? liftAuto(m) : yardAuto(m);
      S.stats.taps++;
      if (d.slk > 0) { wake(m, kind, 0, -1, false); return 'wake'; }
      var res = d.ph === 'idle' ? 'send' : 'hurry';
      if (!auto && d.q < 1) d.q = 1;
      if (d.ph !== 'idle') d.burst = Math.max(d.burst, D.TAPBURST.sec);
      emit({ k: 'hurry', m: m, kind: kind });
      return auto && res === 'send' ? 'hurry' : res;
    }
    core.tapLift = function (m) { return tapMover(m, 'lift'); };
    core.tapYard = function (m) { return tapMover(m, 'yard'); };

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
    core.buyUp = function (m, kind, i, mode, by) {   // by: 'fore' when the Foreman buys
      var inf = core.upInfo(m, kind, i, mode); if (!inf || !inf.can) return 0;
      var d = dept(m, kind, i), before = passed(d.L);
      S.cash -= inf.cost; if (S.cash < 0) S.cash = 0;
      d.L += inf.n;
      var ms = passed(d.L) - before;
      emit({ k: 'up', m: m, kind: kind, i: i, n: inf.n, L: d.L, ms: ms, cost: inf.cost, by: by });
      return inf.n;
    };
    core.buildCost = function (m) { var M = S.mines[m]; if (!M || !M.open || M.shafts.length >= MD(m).shafts) return 0; var i = M.shafts.length; if (m === 0 && i <= D.SHAFT.first.length) return D.SHAFT.first[i - 1] * dealMult(); return MD(m).mult * D.SHAFT.unlock0 * Math.pow(S.oldRun === 1 && MD(m).oldG || S.oldRun === 2 && MD(m).midG || MD(m).unlockG || D.SHAFT.unlockG, i - 1) * dealMult(); };
    core.build = function (m, by) {   // by: 'fore' when the Foreman builds
      var c = core.buildCost(m); if (!c || S.cash < c) return false;
      S.cash -= c; S.mines[m].shafts.push(newShaft()); applyCrew(m);
      emit({ k: 'build', m: m, i: S.mines[m].shafts.length - 1, cost: c, by: by });
      if (S.mines[m].shafts.length >= MD(m).shafts && !S.full[MD(m).id]) { S.full[MD(m).id] = 1; emit({ k: 'full', m: m }); }
      return true;
    };
    core.hireCost = function (m, kind, i) { return kind === 'shaft' ? MD(m).mult * D.SHAFT.mgr0 * Math.pow(D.SHAFT.mgrG, i) : MD(m).mult * (kind === 'lift' ? D.LIFT.boss : D.YARD.boss); };
    core.hired = function (m, kind, i) { var d = dept(m, kind, i); return !!d && (kind === 'shaft' ? d.mgr : d.boss); };
    core.hire = function (m, kind, i, by) {
      var d = dept(m, kind, i); if (!d || core.hired(m, kind, i)) return false;
      var c = core.hireCost(m, kind, i); if (S.cash < c) return false;
      S.cash -= c; if (kind === 'shaft') d.mgr = true; else d.boss = true;
      S.stats.hired++;
      emit({ k: 'hire', m: m, kind: kind, i: i, cost: c, by: by });
      return true;
    };
    // Hired hands: handMax() a shaft (D.HANDS.max), handCost(m, i) the next one; extraHands(m, i) the free ones from Extra Hands.
    core.handMax = function () { return D.HANDS.max; };
    core.extraHands = function (m, i) { var s = dept(m, 'shaft', i); return s ? extraHands(s) : 0; };
    core.handCost = function (m, i) { var s = dept(m, 'shaft', i); if (!s) return 0; return MD(m).mult * D.HANDS.c0 * Math.pow(D.SHAFT.PG, i) * Math.pow(D.HANDS.g, s.x); };
    core.handsMult = handsMult;
    core.hireHand = function (m, i) {
      var s = dept(m, 'shaft', i); if (!s || s.x >= core.handMax() || s.x >= D.HANDS.top) return false;
      var c = core.handCost(m, i); if (S.cash < c) return false;
      S.cash -= c; s.x++; S.stats.hands++;
      emit({ k: 'hand', m: m, i: i, n: s.x, cost: c });
      return true;
    };
    core.ability = function (m, kind, i, by) {   // by: 'plan' when the Power Planner does it
      var d = dept(m, kind, i); if (!d || !core.hired(m, kind, i) || d.cd > 0) return false;
      d.ab = D.ABILITY.sec; d.cd = D.ABILITY.cd + D.ABILITY.sec; S.stats.abil++;
      emit({ k: 'ability', m: m, kind: kind, i: i, by: by });
      return true;
    };
    // ---------------------------------------------------------------- helpers (all bought; each level costs more)
    // type: 'fore', 'sup', 'plan', 'brk' (m). helpLevel: 0 = not hired. helpCost: the next level's price (0 at the top).
    core.helpLevel = function (type, m, i) {
      var M = S.mines[m];
      if (type === 'brk') return M ? M.brk : 0;
      if (type === 'fore') return S.fore.L;
      if (type === 'sup') return S.sup;
      if (type === 'plan') return S.plan.L;
      return 0;
    };
    core.helpCost = function (type, m, i) {
      var H = D.HELP[type]; if (!H) return 0;
      var L = core.helpLevel(type, m, i); if (L >= H.max) return 0;
      var M = S.mines[m];
      if (type === 'brk') { if (!M || !M.open) return 0; return T.cost(MD(m).mult * H.c0, H.g, L + 1); }
      return T.cost(H.c0, H.g, L + 1);
    };
    core.buyHelp = function (type, m, i) {
      var c = core.helpCost(type, m, i); if (!c || S.cash < c) return false;
      S.cash -= c;
      var M = S.mines[m], L;
      if (type === 'brk') L = ++M.brk;
      else if (type === 'fore') L = ++S.fore.L;
      else if (type === 'sup') L = ++S.sup;
      else if (type === 'plan') L = ++S.plan.L;
      emit({ k: 'helper', type: type, m: m, i: i || 0, L: L, cost: c });
      return true;
    };
    core.setForeman = function (o) { o = o || {}; if (o.on != null) S.fore.on = !!o.on; if (MODES.indexOf(o.mode) >= 0) S.fore.mode = o.mode; foreT = 0; return S.fore; };
    core.setPlanner = function (on) { S.plan.on = !!on; return S.plan; };

    core.mineCost = function (m) { return MD(m) ? (S.oldRun === 1 && MD(m).old || S.oldRun === 2 && MD(m).mid || MD(m).cost) * dealMult() : 0; };
    // The Golden Headframe: the next floor's price (0 until every mine is open, or at the very top), and buying it.
    core.towerOpen = function () { return S.tower > 0 || S.mines.every(function (M) { return M.open; }); };
    core.towerAdd = function (n) { return n % D.TOWER.step ? D.TOWER.per : D.TOWER.big; };   // what floor n adds to every sale
    core.towerNext = function () { var n = S.tower + 1, b = core.towerAdd(n) > D.TOWER.per; return { kind: 'tower', text: b ? 'Headframe {n}, +{p}%: {c}' : 'Headframe floor {n}: {c}', n: n, c: core.towerCost(), p: Math.round(core.towerAdd(n) * 100) }; };   // the goal box's words
    core.towerCost = function () { return core.towerOpen() && S.tower < D.TOWER.max ? T.cost(D.TOWER.c0, D.TOWER.g, S.tower + 1) : 0; };
    core.buyTower = function () {
      var c = core.towerCost(); if (!c || S.cash < c) return false;
      var g = core.goal(), r = g.kind === 'tower' ? core.goalReward(g) : 0;
      S.cash += r - c; S.tower++; emit({ k: 'tower', L: S.tower, cost: c, cash: r });
      return true;
    };
    core.towerMult = towerMult;
    core.openMine = function (m) {
      var M = S.mines[m]; if (!M || M.open) return false;
      if (m > 0 && !S.mines[m - 1].open) return false;
      var mc = core.mineCost(m); if (S.cash < mc) return false;
      S.cash -= mc; M.open = true; M.shafts = [newShaft()]; M.shafts[0].mgr = true; S.cur = m; applyCrew(m);   // the first shaft's manager comes with the mine
      emit({ k: 'mine', m: m });
      return true;
    };
    core.view = function (m) { if (S.mines[m] && S.mines[m].open) { S.cur = m; return true; } return false; };

    // ---------------------------------------------------------------- prestige
    // Stars waiting to be cashed in: what everything earned so far is worth, less the Stars already held.
    // what is left to earn before there are enough new Stars (D.STAR.min) to cash in
    core.starNeed = function () { return Math.max(0, earnFor(S.stars - S.starOff + D.STAR.min) - S.starEarn); };
    core.starsFor = function () { return Math.max(0, starsAt(S.starEarn) + S.starOff - S.stars); };
    core.canPrestige = function () { return core.starsFor() >= D.STAR.min; };
    // What the Stars are worth: the income multiplier now, and after cashing in (extra Stars).
    core.starMult = starMult; core.starVal = starVal;
    core.starGainMult = function () { return starMult(core.starsFor()) / starMult(); };   // cashing in multiplies income by this
    core.starReady = function () { return core.canPrestige() && core.starGainMult() >= (S.stars || S.stats.prest ? D.STAR_READY : D.STAR_FIRST); };
    core.backMins = function () { var n = S.mines.reduce(function (t, M) { return t + (M.open ? M.shafts.length : 0); }, 0); return D.BACK.filter(function (b) { return n <= b[0]; })[0].slice(1); };   // [from, to]
    // Run earnings at which the next Star is earned, and how far along this run is toward it (0..1).
    core.nextStar = function () {
      var n = Math.max(S.stars - S.starOff, starsAt(S.starEarn)), lo = earnFor(n), hi = earnFor(n + 1);
      return { at: hi, left: Math.max(0, hi - S.starEarn), p: hi > lo ? Math.max(0, Math.min(1, (S.starEarn - lo) / (hi - lo))) : 0 };
    };
    // From the first cash-in on, Shaft 1 and the lift of Sunny Hollow run by themselves at the start of every run (their two
    // people come along), so a new run never begins with everything to do by hand. Only the minecart waits for a driver.
    function freeCrew() { S.mines[0].shafts[0].mgr = true; S.mines[0].lift.boss = true; }
    if (S.stats.prest > 0) freeCrew();             // a save from before December 2026 may be in the middle of a run without them
    core.headCash = function () { var l = powL('head'); return l ? D.POWERS.head.cash[l - 1] : 0; };
    core.prestige = function () {
      var gain = core.starsFor(); if (gain < D.STAR.min) return 0;
      var before = starMult();
      S.stars += gain; S.cash = core.headCash(); S.runEarn = 0; S.cur = 0; S.oldRun = 0; S.stats.prest++;
      S.mines = D.MINES.map(function (_, m) { return newMine(m === 0); });
      freeCrew(); applyCrew(0); ring = []; ringT = ringAcc = 0;   // the counter starts at $0/s with the new run
      emit({ k: 'prestige', gain: gain, from: before, to: starMult(), head: S.cash });
      return gain;
    };
    // ---------------------------------------------------------------- star powers
    core.powerLevel = powL;
    core.powerCost = function (id) { var P = D.POWERS[id]; if (!P || powL(id) >= P.max) return 0; return powPrice(id, powL(id) + 1); };
    core.starsLeft = starsLeft; core.starsSpent = starsSpent;
    core.powerLevels = function () { var t = 0; for (var id in D.POWERS) t += powL(id); return t; };
    core.buyPower = function (id) {
      var c = core.powerCost(id); if (!c || starsLeft() < c) return false;
      var head = core.headCash();
      S.pow[id] = powL(id) + 1;
      S.cash += core.headCash() - head;            // Head Start pays the run that is going on too: what the new level adds
      if (id === 'crew') S.mines.forEach(function (M, m) { applyCrew(m); });   // they come back to work straight away
      emit({ k: 'power', id: id, L: S.pow[id], cost: c, cash: core.headCash() - head });
      return true;
    };
    core.crewShafts = crewShafts; core.gearMult = gearMult; core.moverMult = moverMult; core.dealMult = dealMult;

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
        case 'wakes': return S.stats.wakes;
        case 'wakesG': return perks.auto ? 1e9 : S.stats.wakes + S.stats.autoWakes;   // with Auto-Run nobody slacks, so the goal is done
        case 'fore': return S.fore.L;
        case 'sup': return S.sup;
        case 'plan': return S.plan.L;
        case 'powers': return core.powerLevels();
        case 'handsN': return S.stats.hands;
        case 'bones': return core.dig ? core.dig.dug() : 0;
        case 'floors': return S.tower;
        case 'stars': return S.stars;
        case 'brk': S.mines.forEach(function (M) { if (M.open) best = Math.max(best, M.brk); }); return best;
        case 'lboss': S.mines.forEach(function (M) { if (M.open && M.lift.boss) best = 1; }); return perks.auto ? 1 : best;
        case 'yboss': S.mines.forEach(function (M) { if (M.open && M.yard.boss) best = 1; }); return perks.auto ? 1 : best;
        case 'fullcrew': S.mines.forEach(function (M) { if (M.open && M.lift.boss && M.yard.boss && M.shafts.length >= 3 && M.shafts.every(function (s) { return s.mgr; })) best = 1; }); return best;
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
    // How far a goal is. With Auto-Run nobody needs a manager, a Supervisor or a break room, so the goals that ask for one
    // are done without paying for it (a manager's goal once its shaft is there). Trophies still count the real thing.
    core.goalCount = function (g) {
      if (perks.auto && (g.kind === 'sup' || g.kind === 'brk' || (g.kind === 'mgr' && count('shafts') > (g.i || 0)))) return g.n;
      return count(g.kind, g.i);
    };
    // True once the player has got going: managers for two shafts, or that goal, a cash-in or a second mine behind them.
    // The game doesn't offer "Buy now" before that (game.js quickOffer).
    core.settled = function () {
      if (S.stats.prest > 0 || S.mines[1].open || S.goal > GOAL_MGR2) return true;
      return S.mines[0].shafts.filter(function (s) { return s.mgr; }).length >= 2;
    };
    // The goal shown now: one of D.GOALS, or past the list "Earn $X" (x10 each time).
    // Once every shaft of every mine is built, or the first floor of the Golden Headframe is, its next floor is the goal (`at`: how
    // full the bar is; buyTower pays the reward).
    core.goal = function () {
      if (S.goal < D.GOALS.length) return D.GOALS[S.goal];
      var tc = core.towerCost(); if (tc && (S.tower > 0 || S.mines.every(function (M, m) { return M.shafts.length >= D.MINES[m].shafts; }))) return Object.assign(core.towerNext(), { id: 'tower' + S.tower, at: Math.min(1, S.cash / tc), pay: 60, min: 0, endless: true });
      var k = S.goal - D.GOALS.length;
      return { id: 'earn' + k, text: 'Earn {c} in all', kind: 'earn', n: earnGoal(k), pay: 60, min: 0, endless: true };
    };
    core.goalReward = function (g) { g = g || core.goal(); return Math.max(g.min * 1, rateAll(false) * saleMult() * g.pay); };   // one goal per check (below), so rewards can't chain
    function checkGoal() {
      for (var guard = 0; guard < 1; guard++) {
        var g = core.goal();
        if (core.goalCount(g) < g.n) { if (g.kind === 'wakesG') sitSoon(); return; }
        var r = core.goalReward(g), k = 1;
        // past the list: every amount already passed at once, not one message after the other (it was 37 in a row on day 5)
        if (g.endless && g.kind === 'earn') { k = Math.max(1, D.GOALS.length + earnStep(S.totalEarn) - S.goal); r *= Math.min(k, 10); g = Object.assign({}, g, { n: earnGoal(S.goal + k - 1 - D.GOALS.length) }); }
        S.cash += r; S.goal += k; S.gid = S.goal < D.GOALS.length ? D.GOALS[S.goal].id : '';
        emit({ k: 'goal', g: g, cash: r });
      }
    }
    function checkTrophies() {
      var won = [];
      D.TROPHIES.forEach(function (t) { if (S.troph[t.id] || count(t.kind) < t.n) return; S.troph[t.id] = 1; if (t.sec) won.push(t); else emit({ k: 'trophy', t: t }); });
      if (!won.length) return;   // the ones that pay money come as one message (a save from before them wins a dozen the moment it opens), three times the money at most
      // (right after a cash-in nothing earns yet, and that is when the ones for cashing in and for Stars are won: then they pay what
      // Head Start gives, so the run starts with twice as much. The income of the old run would buy the whole new one at once)
      var pay = Math.max(rateAll(false) * saleMult() * won[0].sec, core.headCash(), D.POWERS.head.cash[0]) * Math.min(3, won.length); S.cash += pay;
      emit({ k: 'trophy', t: won[won.length - 1], n: won.length, cash: pay });
    }
    core.checkNow = function () { checkGoal(); checkTrophies(); };

    // ---------------------------------------------------------------- reading
    core.rate = function (m, i) { var s = S.mines[m].shafts[i]; return rate(m, i, s.L); };
    core.rateAt = rate;
    core.miners = miners; core.wagons = wagons; core.passed = passed;
    core.crateCap = crateCap; core.liftCap = liftCap; core.liftCapAt = liftCapAt; core.liftSpd = liftSpd; core.liftBaseSpd = liftBaseSpd;
    core.wCap = wCap; core.cartCap = cartCap; core.cartCapAt = cartCapAt; core.cartBaseSpd = cartBaseSpd; core.yardSpd = yardSpd; core.pileCap = pileCap;
    core.yardRate = function (m) { return yardRate(m, moverMult()); };
    core.liftAuto = liftAuto; core.yardAuto = yardAuto;
    // Before/after numbers for the panel: what one more level (or n levels) of the lift or minecart gives.
    core.liftStats = function (m, L) { L = L || S.mines[m].lift.L; return { L: L, spd: liftBaseSpd(L), cap: liftCapAt(m, L) }; };
    core.cartStats = function (m, L) { L = L || S.mines[m].yard.L; return { L: L, spd: cartBaseSpd(L), cap: cartCapAt(m, L), wagons: wagons(L), rate: cartRateAt(m, L, 1) }; };
    core.flow = flowOf; core.jam = jamOf;
    // How much of its mine's digging a shaft does (0..1), and how much of the company's income each mine brings in
    // (every part counted as running, so a mine still waiting for managers shows what it is worth).
    core.shaftShare = function (m, i) {
      var M = S.mines[m]; if (!M || !M.open || !M.shafts[i]) return 0;
      var t = 0; M.shafts.forEach(function (s, k) { t += rate(m, k, s.L); });
      return t > 0 ? rate(m, i, M.shafts[i].L) / t : 0;
    };
    core.mineShares = function () {
      var r = S.mines.map(function (M, m) { return flowOf(m, true).rate; }), t = 0;
      r.forEach(function (x) { t += x; });
      return r.map(function (x) { return t > 0 ? x / t : 0; });
    };
    core.isAuto = function (m, i) { var s = S.mines[m].shafts[i]; return !!s && isAuto(s); };
    core.saleMult = saleMult; core.boostMult = boostMult; core.trophies = trophies; core.fullMult = fullMult;
    core.income = function () { if (!ring.length) return ringAcc; var t = 0; ring.forEach(function (x) { t += x; }); return t / ring.length; };
    core.idleRate = function () { return rateAll(false) * saleMult(); };       // managed chain, $ a second
    core.fullRate = function () { return rateAll(true) * saleMult(); };        // as if every shaft had a manager
    core.inventory = function () {                                            // every dollar of ore still in a mine
      var t = 0;
      S.mines.forEach(function (M) {
        M.shafts.forEach(function (s) { t += s.bin; });
        t += M.lift.cargo + M.yard.pile + M.yard.carry;
      });
      return t;
    };

    // ---------------------------------------------------------------- away and the shop
    core.offlineCap = function () { return (perks.offline ? D.OFFLINE.perkCap : D.OFFLINE.cap) + D.POWERS.night.hours * 3600 * powL('night'); };
    core.offlineEff = function () { return perks.offline ? 1 : D.OFFLINE.eff; };
    // The clock, every time the game looks at it. Away time is counted from lastSeen, so a computer clock put forward pays
    // for hours that haven't happened. That can't be told from a real absence until the clock goes back again: then what
    // was counted in those hours (at most awayPaid, every away second counted so far) is owed, and the next away time pays
    // that off first. OWE_MAX keeps it to a day for someone whose clock was simply wrong. Under a minute is a clock being
    // corrected, not a jump.
    function seen(now) {
      if (!now) return;
      var back = (S.lastSeen - now) / 1000;
      if (S.lastSeen && back > 60) { S.awayOwe = Math.min(OWE_MAX, S.awayOwe + Math.min(back, S.awayPaid)); S.awayPaid = 0; }
      S.lastSeen = now;
    }
    // Boosts over the next `sec` seconds: what they multiply income by, added up second by second (sec with none running).
    function boostArea(sec) {
      var ends = S.boosts.map(function (b) { return Math.min(b.t, sec); }).concat(sec).sort(function (a, b) { return a - b; }), t0 = 0, sum = 0;
      ends.forEach(function (t1) {
        if (!(t1 > t0)) return;
        var m = 1; S.boosts.forEach(function (b) { if (b.t > t0) m *= b.m; });
        sum += m * (t1 - t0); t0 = t1;
      });
      return sum;
    }
    function useBoosts(sec) {
      for (var b = S.boosts.length - 1; b >= 0; b--) { S.boosts[b].t -= sec; if (S.boosts[b].t <= 1e-6) { var gone = S.boosts.splice(b, 1)[0]; emit({ k: 'boostEnd', id: gone.id }); } }
    }
    // Away earnings: the steady rate of the parts that run by themselves. A boost runs while the player is away too: it
    // pays for as long as it has left and is used up by that much. Only time that is paid uses it, so hours past the cap,
    // an absence under a minute or a mine with nothing running take nothing off a boost somebody bought.
    // sec: seconds counted; boost: how many of them had a boost running.
    core.offline = function (now) {
      var sec = T.away(S.lastSeen, now, core.offlineCap()), cap = core.offlineCap();
      seen(now);
      if (!(sec >= 60)) return { sec: 0, cash: 0, cap: cap, boost: 0 };
      core.youFirst();
      var capped = sec >= cap - 1, owe = Math.min(sec, S.awayOwe);
      S.awayPaid += sec; S.awayOwe -= owe; sec -= owe;
      if (sec < 1) return { sec: 0, cash: 0, cap: cap, boost: 0 };
      var cash = core.idleRate() / boostMult() * boostArea(sec) * core.offlineEff(), on = 0;
      S.boosts.forEach(function (b) { on = Math.max(on, Math.min(b.t, sec)); });
      cash = earn(cash, -1, 'away');
      if (cash > 0) useBoosts(sec); else on = 0;
      emit({ k: 'away', sec: sec, cash: cash, cap: cap, capped: capped });
      return { sec: sec, cash: cash, cap: cap, capped: capped, boost: on };
    };
    core.veinSec = function (l) { return D.VEIN.sec * (1 + D.POWERS.vein.add * (l == null ? powL('vein') : l)); };   // what a whole one pays, in seconds of income
    core.earnVein = function (m, sec) { return sec > 0 ? earn(core.cashFor(sec * core.veinSec() / D.VEIN.sec, true), m, 'vein') : 0; };
    core.earnBone = function (sec) { return earn(Math.max(core.cashFor(sec, true), core.headCash()), S.cur, 'bone'); };   // (right after a cash-in nothing earns yet)
    core.touch = seen;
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
    // running: only what runs by itself right now, without boosts (what an ad pays, tycoon-ads.js); else the whole chain
    core.cashFor = function (seconds, running) { return Math.max(1, running ? core.idleRate() / boostMult() : core.fullRate()) * pos(seconds); };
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
    core.jobs = Jobs(core, Daily, emit);   // the three jobs a day; they listen to the events above
    core.dig = Dig(core, emit);            // the dig under the mine
    core.vein = Vein(core, emit);          // the gold veins
    core.save = function () { S.glen = D.GOALS.length; S.gid = S.goal < D.GOALS.length ? D.GOALS[S.goal].id : ''; return S; };
    return core;
  }

  var MLCore = { create: create, sanitize: sanitize, fresh: fresh, TRIP: TRIP, starsAt: starsAt, oldStarsAt: oldStarsAt, earnFor: earnFor };
  if (typeof module !== 'undefined' && module.exports) module.exports = MLCore;
  else root.MLCore = MLCore;
})(typeof window !== 'undefined' ? window : globalThis);
