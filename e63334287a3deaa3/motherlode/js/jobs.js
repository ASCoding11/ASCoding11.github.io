/*
 * Idle Mine Tycoon's daily jobs: the list, and how each one is counted. How a day is picked, the prizes, the saved field and
 * the card are the same in every tycoon game (../../tycoon-jobs.js, which explains the fields used here).
 *
 * Only the player's own hands count: levels the Foreman buys, powers the Power Planner sets off and sleepers the Supervisor
 * wakes carry a mark in core.js's events (by, auto) and are passed over, and nothing here runs while the player is away.
 *
 * THE CRYSTAL. A mine that runs itself leaves little to do by hand, so on a day with a crystal job one crystal glows in the
 * rock of a shaft of the mine on view (core.crystal = { m, i, hp, id }). HP taps on that shaft break it, and the next one shows in
 * another shaft a moment later. A tap on it is also an ordinary tap on the shaft and digs the same nugget; the crystal
 * itself pays nothing, so days with one and days without earn the same.
 *
 * SIZES. A job is about half a minute to a minute of play: no more than MAX_TAPS taps (checked in test.js), or some 30 seconds of
 * hurried trips. Until December 2026 they were three times as long (150 nuggets, 90 trips), and players called them chores. A
 * trips and runs were cut again (30 to 12 at most, half a minute) for the same reason. A
 * job already under way in a save from then shrinks to the size it has now and keeps the part of it that was done.
 *
 * THE PRIZES are shorter boosts and more Stars than in the other games. This economy grows so fast that ten minutes of x2 three
 * times a day opened new mines about a third sooner over the first two weeks (scripted players, ten seeds), and two minutes a
 * quarter; with one minute each it was about a tenth. They are three minutes now, the same as the x2 for watching an ad: work must not
 * pay less than an ad. With Prism Deep's new prices (data.js D.FULL) every mine is built in about 9 to 11 days with all three
 * jobs a day and without (scripted players, three seeds). The Stars, even at three times the share, move nothing one can measure.
 */
(function (root) {
  'use strict';
  var HP = 5, WAIT = 1.2, MAX_TAPS = 50;
  var D = root.MLData || (typeof require === 'function' ? require('./data.js') : null);

  function open(c) { var a = []; c.S.mines.forEach(function (M, m) { if (M.open) a.push(m); }); return a; }
  function sum(c, f) { return open(c).reduce(function (n, m) { return n + f(c.S.mines[m], m); }, 0); }
  function deepest(c) { return open(c).reduce(function (n, m) { return Math.max(n, c.S.mines[m].shafts.length); }, 0); }
  function older(c, day) { var a = open(c); a.pop(); return D.MINES[a[day % a.length]].id; }   // an open mine that is not the newest
  function mineOpen(c, a) { return c.S.mines.some(function (M, m) { return M.open && D.MINES[m].id === a; }); }
  function mineIs(e, j) { return D.MINES[e.m].id === j.a; }
  function mineName(c, j) { var M = D.MINES.filter(function (x) { return x.id === j.a; })[0]; return { m: say(M ? M.name : '') }; }
  function say(s) { return root.BackRoomLang ? root.BackRoomLang.t(s) : s; }
  function where(e) { return e.m + '.' + (e.kind || 'shaft') + '.' + (e.i || 0); }
  function managed(M) { return M.shafts.filter(function (s) { return s.mgr; }).length + (M.lift.boss ? 1 : 0) + (M.yard.boss ? 1 : 0); }
  function powersOn(M) { return M.shafts.filter(function (s) { return s.ab > 0; }).length + (M.lift.ab > 0 ? 1 : 0) + (M.yard.ab > 0 ? 1 : 0); }
  function planner(c) { return c.S.plan.L > 0 && c.S.plan.on; }
  // how many people sit down in `sec` seconds, all mines together (core.js arm)
  function naps(c, sec) { return sum(c, function (M) { return managed(M) / ((D.SLACK.min + D.SLACK.max) / 2 * D.SLACK.mgr * (M.brk ? D.HELP.brk.mult[M.brk - 1] : 1)); }) * sec; }
  // parts (shafts, lifts, minecarts) with a level left to buy; now: one the cash in hand covers
  function parts(c, now) {
    return sum(c, function (M, m) {
      return M.shafts.map(function (s, i) { return ['shaft', i]; }).concat([['lift', 0], ['yard', 0]]).filter(function (x) { var u = c.upInfo(m, x[0], x[1], 1); return u && u.n && (!now || u.can); }).length;
    });
  }
  // trips to ask for: about 30 seconds of hurried ones, between lo and hi
  function trips(sec, lo, hi) { return Math.max(lo, Math.min(hi, Math.round(30 / sec))); }
  function liftTrip(c) { var M = c.S.mines[c.S.cur], n = M.shafts.length; return (2 * n * D.LIFT.row + (n + 1) * D.LIFT.load) / (2 * c.liftSpd(c.S.cur)); }
  function cartTrip(c) { return (2 * D.YARD.run + 2 * D.YARD.load) / (2 * c.yardSpd(c.S.cur)); }

  var LIST = [
    // the crystal
    { id: 'crystal', g: 'rock', on: 'crystal', n: 8, t: 'Crack {n} crystals', how: 'A crystal glows in the rock of one of your shafts. Tap it until it breaks, then find the next one.' },
    { id: 'crysmine', g: 'rock', on: 'crystal', n: 8, a: older, keep: mineOpen, hit: mineIs, v: mineName, ok: function (c) { return open(c).length > 1; }, t: 'Crack {n} crystals in {m}', how: 'Go to that mine and look for the crystal glowing in the rock. Tap it until it breaks.' },
    { id: 'crysrow', g: 'rock', on: 'crystal', n: 6, gap: 12, t: 'Crack {n} crystals in a row', how: 'Break each one within {s} seconds of the last. Too slow and the count starts again.' },
    { id: 'crysdeep', g: 'rock', on: 'crystal', key: where, per: 1, n: function (c) { return Math.min(8, deepest(c)); }, ok: function (c) { return deepest(c) >= 4; }, t: 'Crack a crystal in {n} different shafts', how: 'The crystal shows in a shaft that still needs one. Scroll to find it. Any mine counts.' },
    { id: 'crystour', g: 'rock', on: 'crystal', key: function (e) { return e.m; }, per: 2, n: function (c) { return Math.min(4, open(c).length); }, ok: function (c) { return open(c).length > 1; }, t: 'Crack {p} crystals in each of {n} mines', how: 'The crystal is always in the mine you are looking at. Break some, then go to another mine.' },
    // digging by hand
    { id: 'dig', g: 'dig', on: 'nugget', n: 50, t: 'Dig {n} nuggets by hand', how: 'Tap your shafts. Every nugget that flies out counts.' },
    { id: 'digmine', g: 'dig', on: 'nugget', n: 50, a: older, keep: mineOpen, hit: mineIs, v: mineName, ok: function (c) { return open(c).length > 1; }, t: 'Dig {n} nuggets in {m}', how: 'Go to that mine and tap its shafts. Every nugget counts.' },
    { id: 'digall', g: 'dig', on: 'nugget', key: where, per: 6, n: function (c) { return Math.min(8, deepest(c)); }, ok: function (c) { return deepest(c) >= 4; }, t: 'Dig {p} nuggets in each of {n} shafts', how: 'Tap one shaft until it has given enough, then move on to the next. Any mine counts.' },
    { id: 'digrow', g: 'dig', on: 'nugget', n: 40, gap: 2, t: 'Dig {n} nuggets without a break', how: 'Keep tapping. Stop for {s} seconds and the count starts again.' },
    { id: 'digtour', g: 'dig', on: 'nugget', key: function (e) { return e.m; }, per: 12, n: function (c) { return Math.min(4, open(c).length); }, ok: function (c) { return open(c).length > 2; }, t: 'Dig {p} nuggets in each of {n} mines', how: 'Tap shafts in one mine, then go to the next mine and do it again.' },
    // the lift and the minecart
    { id: 'lift', g: 'haul', on: 'lift', n: function (c) { return trips(liftTrip(c), 4, 12); }, t: 'Hurry the lift on {n} trips', how: 'Tap the lift while it is moving. Each trip you hurry counts once, when it reaches the top.' },
    { id: 'cart', g: 'haul', on: 'cart', n: function (c) { return trips(cartTrip(c), 4, 12); }, t: 'Hurry the minecart on {n} runs', how: 'Tap the minecart while it is moving. Each run you hurry counts once, when it sells.' },
    { id: 'lifttour', g: 'haul', on: 'lift', key: function (e) { return e.m; }, per: 4, n: function (c) { return Math.min(4, open(c).length); }, ok: function (c) { return open(c).length > 1; }, t: 'Hurry {p} lift trips in each of {n} mines', how: 'Tap the lift while it is moving. Do enough trips in one mine, then go to the next.' },
    // the crew
    { id: 'wake', g: 'crew', on: 'wake', n: function (c) { return Math.max(2, Math.min(5, Math.round(naps(c, 50)))); }, ok: function (c) { return !c.perks.auto && c.S.sup < 3 && naps(c, 200) >= 4; }, t: 'Wake {n} sleepy workers', how: 'Tap anyone who sits down for a nap, in any mine, before they get up by themselves.' },
    { id: 'power', g: 'crew', on: 'power', n: function (c) { return Math.min(4, sum(c, managed)); }, ok: function (c) { return !planner(c) && sum(c, managed) >= 5; }, t: 'Use {n} manager powers yourself', how: 'Tap a manager whose power is ready. Any mine counts.' },
    { id: 'powers', g: 'crew', on: 'power', most: true, n: function (c) { return Math.min(5, best(c)); }, hit: function (e, j, c) { return powersOn(c.S.mines[e.m]); }, ok: function (c) { return !planner(c) && best(c) >= 5; }, t: 'Have {n} manager powers on at once', how: 'A power lasts {l} seconds. Set them off fast, all in the same mine.', v: function () { return { l: D.ABILITY.sec }; } },
    { id: 'levels', g: 'crew', on: 'level', key: where, n: function (c) { return Math.max(3, Math.min(7, Math.floor(parts(c) * 0.25))); }, ok: function (c) { return parts(c, true) >= 8; }, keep: function (c) { return parts(c) >= 5; }, t: 'Level up {n} different parts yourself', how: 'Shafts, lifts and minecarts, in any mine. Old mines are cheap. What the Foreman buys does not count.' }
  ];
  function best(c) { return open(c).reduce(function (n, m) { return Math.max(n, managed(c.S.mines[m])); }, 0); }

  function Jobs(core, Daily, emit) {
    var hur = {}, id = 0, wait = 0;
    core.crystal = null;
    var jobs = Daily.make({
      core: core, list: LIST, state: function () { return core.S; }, tick: tick,
      // a save from before the jobs has no clock of its own: past the start once it has a second mine, four shafts or a cash-in
      played: function () { return core.S.stats.prest > 0 || core.S.mines[1].open || core.S.mines[0].shafts.length > 3 ? Daily.WAIT : 0; },
      run: function () { return core.S.stats.prest; }, sec: 180, share: 0.1,   // measured: see THE PRIZES above
      boost: function (sec) { core.addBoost('job', 2, sec); },
      gain: function () { return core.starsFor(); },
      // starOff keeps what the next cash-in gives the same (core.starsFor)
      gift: function (n) { core.S.stars += n; core.S.starOff += n; },
      coin: function (n) { return n === 1 ? '+1 ' + say('Star') : '+' + n + ' ' + say('Stars'); },
      emit: function (e) { e.k = 'daily'; emit(e); }
    });
    // jobs begun when they were bigger (SIZES above)
    if (core.S.jobs) core.S.jobs.j.forEach(function (j) {
      var d = jobs.def(j.i); if (!d || j.d || d.key || typeof d.n === 'function' && d.on !== 'lift' && d.on !== 'cart' && d.on !== 'wake') return;
      var n = Math.max(1, Math.round(typeof d.n === 'function' ? d.n(core, j.a) : d.n)); if (n < j.g) { j.n = Math.min(n - 1, Math.floor(j.n * n / j.g)); j.g = n; }
    });
    // the crystal: in the mine on view while there is a crystal job to do, never twice running in the same shaft if it can help it
    function tick(dt) {
      var j = jobs.wants('crystal'), x = core.crystal, S = core.S;
      if (!j || (x && (x.m !== S.cur || !S.mines[x.m].shafts[x.i]))) { core.crystal = x = null; if (!j) return; }
      if (x) return;
      if ((wait -= dt) > 0) return;
      var n = S.mines[S.cur].shafts.length, a = [], per = jobs.def(j.i).per || 0, full = jobs.def(j.i).key === where;
      for (var i = 0; i < n; i++) if (!(full && j.s && j.s[S.cur + '.shaft.' + i] >= per)) a.push(i);
      if (!a.length) for (i = 0; i < n; i++) a.push(i);
      if (a.length > 1) a = a.filter(function (k) { return k !== core.lastCrystal; });
      var gold = core.vein && core.vein.now; if (gold && gold.m === S.cur && a.length > 1) a = a.filter(function (k) { return k !== gold.i; });   // not on top of a gold vein
      core.crystal = { m: S.cur, i: a[Daily.hash(++id, S.jobs.d) % a.length], hp: HP, max: HP, id: id };
      core.lastCrystal = core.crystal.i;
    }
    // a tap on the crystal is a tap on its shaft too; it chips the crystal only when the shaft gave a nugget
    core.tapCrystal = function () {
      var x = core.crystal; if (!x) return 0;
      var got = core.tapShaft(x.m, x.i); if (!(got > 0)) return got;
      if (--x.hp > 0) { emit({ k: 'chip', m: x.m, i: x.i, hp: x.hp }); return got; }
      core.crystal = null; wait = WAIT;
      emit({ k: 'crystal', m: x.m, i: x.i });
      return got;
    };
    core.on(function (e) {
      var k = e.k;
      if (k === 'crystal') jobs.did('crystal', e);
      else if (k === 'nugget') jobs.did('nugget', e);
      else if (k === 'hurry') { if (core.S.mines[e.m][e.kind].ph !== 'idle') hur[e.m + e.kind] = 1; }
      else if (k === 'unload' || k === 'sale') { var w = e.m + (k === 'sale' ? 'yard' : 'lift'); if (hur[w]) { hur[w] = 0; jobs.did(k === 'sale' ? 'cart' : 'lift', e); } }
      else if (k === 'wake') { if (!e.auto) jobs.did('wake', e); }
      else if (k === 'ability') { if (!e.by) jobs.did('power', e); }
      else if (k === 'up') { if (!e.by) jobs.did('level', e); }
    });
    return jobs;
  }
  Jobs.LIST = LIST; Jobs.HP = HP; Jobs.MAX_TAPS = MAX_TAPS;

  if (typeof module !== 'undefined' && module.exports) module.exports = Jobs;
  else root.MLJobs = Jobs;
})(typeof window !== 'undefined' ? window : globalThis);
