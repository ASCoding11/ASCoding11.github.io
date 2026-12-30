/*
 * Idle Garage Tycoon's daily jobs: the list, and how each one is counted. How a day is picked, the prizes, the saved field and the
 * card are the same in every tycoon game (../../tycoon-jobs.js, which explains the fields used here).
 *
 * YOUR OWN HANDS. By the second day the crew finishes a car the moment it is in its bay, so nothing would be left to do by hand.
 * While a job asks for it, the crew steps back where you stand: core.mine says where that is (the page sets it every frame:
 * 'bay:0', 'resto', 'show' or ''), and core.js keeps the mechanic of that bay, the restorers or the salespeople waiting. After IDLE
 * seconds with nothing done there they go on, and anywhere else they never stop, so a job you skip costs nothing. With Auto-restore
 * on, the wreck a job names comes in next while you stand there. Gift boxes land sooner while a job wants them. None of this
 * happens while you are away.
 *
 * THE PRIZES were two-minute boosts, and are three minutes since December 2026, the same as the x2 for watching an ad: work must not pay less. Ten minutes of x2 three times a day built the hypercar pavilion 23% sooner in minutes played
 * and the tower most of a day sooner by the calendar (scripted players, twelve seeds, eight days). With two minutes only Harbor Row
 * comes more than about a tenth sooner: 25 minutes into the first visit in place of 30, and one minute of x2 does the same there.
 *
 * THE CAR. The page tells drove() how the car moved every frame: metres, slides, bumps and deliveries are counted there.
 */
(function (root) {
  'use strict';
  var D = (root.GH && root.GH.DATA) || (typeof require !== 'undefined' ? require('./data.js') : null);
  var CAR = {}, STAGES = D.RESTORE.length; D.CARS.forEach(function (c) { CAR[c.id] = c; });
  var IDLE = 45, BUMP = 4, CRUISE = 0.4;   // m/s into a wall that is a crash; how much of its top speed a car does in town, corners and all

  function between(lo, hi, n, step) { step = step || 1; return Math.max(lo, Math.min(hi, Math.round(n / step) * step)); }
  // seconds from one car to the next in a bay you work yourself: the gap, the drive in, and the work
  function perCar(c) {
    var l = c.repLevel(), w = 0, n = 0; D.JOBS.forEach(function (j) { if (j.lvl <= l && (!j.need || c.has(j.need))) { w += j.work; n++; } });
    return Math.max(c.changeover() + 2 + w / n / c.workMult(), 1 / c.arrivalRate());
  }
  function handSpeed(c) { return c.workMult() * c.restoreSpeed() * c.upMult('resgear'); }
  function restoreTime(c, car) { return Math.max(D.HAND.car, D.RESTORE_WORK(car) / handSpeed(c)); }   // (a car takes HAND.car seconds at least, however good the tools)
  // wrecks one can pay for a few times over, that take no longer than two minutes each by hand; and the day's one of the best four
  function wrecks(c) { return c.wrecks().filter(function (w) { return c.trade(w.id) && c.wreckPrice(w.id) * 3 <= c.S.cash && restoreTime(c, w) <= 120; }).sort(function (a, b) { return a.price - b.price; }).slice(-4); }
  function wreck(c, day) { var w = wrecks(c); return w.length ? w[day % w.length].id : ''; }
  function auto(c) { return c.S.auto.resto && c.staffCount('restorer') > 0; }
  function gap(c) { return auto(c) ? 4 : 10; }   // seconds from one wreck to the next: Auto-restore brings it, or you go through the panel
  function stepTime(c) { var w = wrecks(c); return w.length ? (restoreTime(c, w[w.length - 1]) + gap(c)) / STAGES : 99; }
  // buyers a minute for the cars on show
  function buyers(c) {
    var n = 0; c.S.stock.slice(0, c.displays()).forEach(function (x) { if (CAR[x.id].tier <= c.tierCap()) n += 60 / (c.buyerWait(x.id) + 10); }); return n;
  }
  function owned(c) { var o = {}; c.S.cars.forEach(function (x) { o[x.id] = 1; }); return Object.keys(o).length; }
  function pace(c) { return Math.max.apply(null, c.allCars().map(function (x) { return c.driveStats(x.uid).top; })) * 0.75 * CRUISE; }   // metres a second round town in your fastest car
  // the time to beat: your own best with a tenth to spare, or Bronze for a first go
  function target(id) {
    var r = D.RACES.filter(function (x) { return x.id === id; })[0];
    return function (c) { var b = c.S.races[id]; return b && b.best ? Math.min(r.bronze, Math.ceil(b.best * 1.1)) : r.bronze; };
  }
  function under(id) { return function (e, j) { return e.id === id && e.time <= j.a; }; }
  function secs(c, j) { return { q: j.a }; }

  var LIST = [
    // in the garage
    { id: 'fix', g: 'shop', on: 'fix', n: function (c) { return between(5, 15, 130 / perCar(c)); }, t: 'Fix {n} cars yourself', how: 'Work at any bay with your own hands. The mechanic steps back while you are there.' },
    { id: 'row', g: 'shop', on: 'fix', gap: 12, n: function (c) { return between(5, 12, 90 / perCar(c)); }, ok: function (c) { return perCar(c) < 9; }, t: 'Fix {n} cars in a row', how: 'Each one within {s} seconds of the last. Stay in your bay: the mechanic steps back while you are there.' },
    { id: 'steps', g: 'shop', on: 'stage', n: function (c) { return between(5, 20, 60 / stepTime(c)); }, ok: function (c) { return c.has('resto') && stepTime(c) < 60; }, t: 'Do {n} restoration steps yourself', how: 'Work at the restoration bay, on any wreck. The restorers step back while you are there.' },
    { id: 'wreck', g: 'shop', on: 'stage', a: wreck, keep: function (c) { return c.has('resto'); }, hit: function (e, j) { return e.id === j.a && e.whole; }, v: function (c, j) { return { w: CAR[j.a] ? CAR[j.a].name : '' }; }, n: function (c, id) { var w = CAR[id]; return w ? between(2, Math.max(2, Math.min(8, Math.floor(c.S.cash / c.wreckPrice(id) / 1.5))), 60 / (restoreTime(c, w) + gap(c))) : 2; }, ok: function (c) { return wrecks(c).length > 0; }, t: 'Restore {n} {w} wrecks yourself', how: 'All five steps of each one must be yours. The restorers step back while you are there.' },
    // on the track
    { id: 'sprint', g: 'race', on: 'race', a: target('sprint'), v: secs, hit: under('sprint'), n: 2, t: 'Town Sprint in {q} seconds, {n} times', how: 'Drive into its start arch to begin. Every run inside the time counts.' },
    { id: 'ridge', g: 'race', on: 'race', a: target('ridge'), v: secs, hit: under('ridge'), n: 2, ok: function (c) { return c.has('track'); }, t: 'Ridge Circuit in {q} seconds, {n} times', how: 'Drive into its start arch to begin. Every run inside the time counts.' },
    { id: 'races', g: 'race', on: 'race', n: 3, t: 'Finish {n} races', how: 'Any race and any time. Drive into a start arch to begin.' },
    { id: 'neat', g: 'race', on: 'race', hit: function (e) { return e.clean; }, n: 2, t: 'Finish {n} races without a crash', how: 'Go through every gate and hit nothing on the way. A slow run is fine.' },
    // on the road
    { id: 'parts', g: 'road', on: 'drop', n: function (c) { return between(5, 12, 140 * pace(c) / 190); }, t: 'Deliver parts to {n} places by car', how: 'Get in your car and follow the arrow to the pink light. The next place shows as soon as you arrive.' },
    { id: 'drift', g: 'road', on: 'drift', n: 20, t: 'Drift for {n} seconds in all', how: 'Go fast, steer hard and hold Drift (Space on a keyboard). Short slides and long ones all add up.' },
    { id: 'clean', g: 'road', on: 'metre', hit: function (e) { return e.bump ? -1 : e.m; }, n: function (c) { return between(500, 2000, 90 * pace(c), 100); }, t: 'Drive {n} m without a crash', how: 'Hit something and the count starts again. Crawling along does not count.' },
    { id: 'tour', g: 'road', on: 'metre', hit: function (e) { return e.m || 0; }, key: function (e) { return e.uid; }, per: 500, n: function (c) { return Math.min(4, owned(c)); }, ok: function (c) { return owned(c) >= 2; }, t: 'Drive {p} m in each of {n} cars', how: 'Take any of your cars out. The Cars menu brings the next one round.' },
    // on the lot
    { id: 'gifts', g: 'lot', on: 'gift', n: 5, t: 'Open {n} gift boxes', how: 'They land on the lot sooner than usual. Run: a box does not stay for long.' },
    { id: 'sell', g: 'lot', on: 'sell', n: function (c) { return between(4, 15, 2.5 * buyers(c)); }, ok: function (c) { return c.has('show') && buyers(c) >= 1; }, t: 'Sell {n} cars yourself', how: 'Meet the buyers beside the cars on show. The salespeople step back while you are there.' },
    { id: 'custom', g: 'lot', on: 'custom', key: function (e) { return e.part; }, n: 5, ok: function (c) { return c.has('custom') && c.S.cash > 1e5; }, t: 'Change {n} different things on your cars', how: 'Paint, wheels, stripes and more, in the studio. Each kind of part counts once.' }
  ];

  // where parts are delivered: road corners round the town that are open from the first day (checked in the browser and in test.js)
  var DROPS = [[110, 8], [110, -52], [62, -90], [0, -116], [-60, -90], [-110, -60], [-110, -2], [-62, 48], [-146, 48], [-228, 48], [66, 48], [8, 48]];

  function Jobs(core, Daily) {
    var crash = false, route = { k: '', at: null }, clock = 0, since = 0, was = '';   // since: when you last came to this spot, or a job last counted
    function tick(dt) {
      clock += dt; var k = core.mine; jobs.today().forEach(function (j) { k += '|' + j.n; });
      // no buyer beside a car: there is nothing to do yet, so that is not idling (the salespeople came back after 45 quiet seconds and took every buyer)
      if (k !== was || (core.mine === 'show' && !core.S.buyers.length)) { was = k; since = clock; }
    }
    var jobs = Daily.make({
      core: core, list: LIST, state: function () { return core.S; }, run: function () { return core.S.stats.prestige; }, tick: tick, sec: 180,   // measured: see THE PRIZES above
      // time also runs while away in this game, so a save from before the jobs is past the first minutes if it has come far enough
      played: function () { return core.settled() ? Daily.WAIT : Math.min(Daily.WAIT / 2, core.S.time); },
      boost: function (sec) { core.addBoost('job', 2, sec); },
      gain: function () { return core.prestigeGain(); },
      gift: function (n) { core.S.fp += n; core.S.fpAll += n; core.S.fpOff += n; },   // fpOff: the next founding still gives all of its own
      coin: function (n) { return (n === 1 ? say('+1 Founder Point') : say('+{n} Founder Points')).replace('{n}', n); },
      emit: function (e) { e.t = 'job'; core.ev.push(e); }
    });
    function say(s) { return root.BackRoomLang ? root.BackRoomLang.t(s) : s; }
    // the crew steps back: `where` is where the player stands, `on` what they are doing there
    jobs.yours = function (where, on) { return core.mine === where && clock - since < IDLE && !!jobs.wants(on); };
    // the wreck a job wants next, while the player is there to restore it
    jobs.wreck = function () { if (!jobs.yours('resto', 'stage')) return ''; var j = jobs.today().filter(function (x) { return x.i === 'wreck' && !x.d; })[0]; return j ? j.a : ''; };
    // the place the next box of parts goes to, or null. The round is the same for everyone that day; no place is just next door
    jobs.drop = function () {
      var j = jobs.wants('drop'); if (!j || core.raceRun()) return null;
      var day = core.S.jobs.d, n = Math.floor(j.n), key = day + ':' + n; if (route.k === key) return route.at;
      var at = Daily.hash(day, 0) % DROPS.length;
      for (var i = 1; i <= n; i++) {
        var from = DROPS[at], near = DROPS.map(function (p, k) { return k; }).filter(function (k) { var d = Math.hypot(DROPS[k][0] - from[0], DROPS[k][1] - from[1]); return d > 90 && d < 240; });
        at = near[Daily.hash(day, i) % near.length];
      }
      route = { k: key, at: { x: DROPS[at][0], z: DROPS[at][1] } }; return route.at;
    };
    // the car this frame: { uid, x, z, speed, slip, impact }
    jobs.drove = function (dt, v) {
      var sp = Math.abs(v.speed), d;
      if (v.impact > BUMP) { crash = true; jobs.did('metre', { bump: 1 }); }
      else if (sp > 5) jobs.did('metre', { m: sp * dt, uid: v.uid });
      if (v.slip > 4 && sp > 8) jobs.did('drift', dt);
      if ((d = jobs.drop()) && Math.hypot(v.x - d.x, v.z - d.z) < 8) jobs.did('drop', d);
    };
    jobs.raced = function (e) { e.clean = !crash; jobs.did('race', e); };
    jobs.raceOn = function () { crash = false; };
    return jobs;
  }
  LIST.filter(function (d) { return d.id === 'drift'; })[0].hit = function (e) { return e; };
  Jobs.LIST = LIST; Jobs.DROPS = DROPS;

  if (typeof module !== 'undefined' && module.exports) module.exports = Jobs;
  else root.GHJobs = Jobs;
})(typeof window !== 'undefined' ? window : globalThis);
