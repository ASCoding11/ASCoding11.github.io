/*
 * Idle Woodshop Tycoon's daily jobs: the list, and how each one is counted. How a day is picked, the prizes, the saved field and
 * the card are the same in every tycoon game (../../tycoon-jobs.js, which explains the fields used here).
 *
 * Only what the player does on foot counts: in core.js's events a helper is by / who 0 or more, the player is -1, and
 * nothing here runs while they are away. `hear` gets every event the moment it happens, before the page empties the list.
 *
 * HOW MUCH. A job asks for about two and a half minutes of work at the player's own axe, stack and boots (work, below), so it stays
 * that long on day 30: a tree that takes one blow today counts for less than it did on day 1, and there are more of them to
 * fell. But never more than 40 trees, 200 logs or 100 planks: players called 80 trees a chore (December 2026). A wood the axe is still far too weak for (HARD seconds a tree) is never asked for.
 *
 * THE PRIZES are three-minute boosts. Ten minutes of x2 three times a day opened the fourth lumberjack 22% sooner (scripted
 * players, eight seeds, twelve days); three minutes open it 14% sooner in minutes played, and everything else by less than 9%.
 */
(function (root) {
  'use strict';
  var D = root.HW && root.HW.DATA || (typeof require === 'function' ? require('./data.js') : null);
  var SEC = 150, HARD = 6, QUICK = 60;
  // a wood in words: its trees and its logs (both are in es.js)
  var TREES = { pine: 'pine trees', oak: 'oak trees', maple: 'maple trees', cherry: 'cherry trees', redwood: 'redwood trees', golden: 'golden trees', frost: 'frostwood trees', ember: 'emberwood trees', star: 'starwood trees' };
  var LOGS = { pine: 'pine logs', oak: 'oak logs', maple: 'maple logs', cherry: 'cherry logs', redwood: 'redwood logs', golden: 'golden logs', frost: 'frostwood logs', ember: 'emberwood logs', star: 'starwood logs' };

  function say(s) { return root.BackRoomLang ? root.BackRoomLang.t(s) : s; }
  function between(lo, hi, n, step) { step = step || 1; return Math.max(lo, Math.min(hi, Math.round(n / step) * step)); }
  function chop(c, sp) { return Math.ceil(D.SPECIES[sp].hp / c.dmg()) * c.swingTime(); }
  // seconds of one trip from the trees of this wood to the sawmill and back
  function trip(c, sp) {
    var at = D.STATIONS.saw.in, n = 0, s = 0;
    D.TREES.forEach(function (t) { if (t.sp === sp) { n++; s += Math.abs(t.x - at[0]) + Math.abs(t.z - at[1]); } });
    return 2 * s / n / c.moveSpeed() + 2;
  }
  // seconds of work for one tree of this wood, felled, picked up and its logs brought to the sawmill
  function work(c, sp) { return chop(c, sp) + 1.2 + D.SPECIES[sp].logs / c.stackCap() * trip(c, sp); }
  function can(c, sp) { return c.woodsOn().indexOf(sp) >= 0 && chop(c, sp) <= HARD; }
  function woods(c) { return c.woodsOn().filter(function (sp) { return can(c, sp); }); }
  function easy(c) { return woods(c).reduce(function (b, sp) { return !b || work(c, sp) < work(c, b) ? sp : b; }, '') || 'pine'; }
  function pick(c, day) { var w = woods(c); w = w.length > 3 ? w.slice(-4) : w; return w[day % w.length] || 'pine'; }   // one of the newest four
  function areas(c) { return D.AREAS.filter(function (a) { return D.TREES.some(function (t, i) { return t.a === a.id && c.treeOn(i) && can(c, t.sp); }); }).length; }
  function stack(c) { var sp = easy(c); return c.stackCap() / D.SPECIES[sp].logs * work(c, sp); }   // seconds to fill the stack and empty it
  function logs(c, sp) { return between(20, 200, SEC / work(c, sp) * D.SPECIES[sp].logs, 5); }
  function wood(map) { return function (c, j) { return { w: say(map[j.a] || '') }; }; }
  function isWood(e, j) { return e.sp === j.a; }
  // seconds for a tree in every area, walking a ring round the camp from one near tree to the next, with time to spare
  function lap(c) {
    var at = null, s = 0;
    ['meadow', 'hills', 'ember', 'redwoods', 'frost', 'forest'].forEach(function (id) {
      var best = null, bt = Infinity;
      D.TREES.forEach(function (t, i) {
        if (t.a !== id || !c.treeOn(i) || !can(c, t.sp)) return;
        var w = (at ? Math.hypot(t.x - at.x, t.z - at.z) / c.moveSpeed() : 0) + chop(c, t.sp); if (w < bt) { bt = w; best = t; }
      });
      if (best) { at = best; s += bt; }
    });
    return 5 * Math.max(2, Math.ceil(1.6 * s / 5));
  }
  function stack(c) { var sp = easy(c); return c.stackCap() / D.SPECIES[sp].logs * work(c, sp); }   // seconds to fill the stack and empty it
  function logs(c, sp) { return between(20, 200, SEC / work(c, sp) * D.SPECIES[sp].logs, 5); }
  function wood(map) { return function (c, j) { return { w: say(map[j.a] || '') }; }; }
  function isWood(e, j) { return e.sp === j.a; }

  var LIST = [
    // the axe
    { id: 'wood', g: 'chop', on: 'fell', a: pick, keep: can, hit: isWood, v: wood(TREES), n: function (c, sp) { return between(4, 40, SEC / work(c, sp)); }, t: 'Fell {n} {w}', how: 'With your own axe. The trees your lumberjacks fell do not count.' },
    { id: 'fell', g: 'chop', on: 'fell', n: function (c) { return between(10, 40, SEC / work(c, easy(c))); }, t: 'Fell {n} trees yourself', how: 'Any wood. Empty your arms at the sawmill when they are full.' },
    { id: 'kinds', g: 'chop', on: 'fell', key: function (e) { return e.sp; }, per: 8, n: function (c) { return Math.min(4, woods(c).length); }, ok: function (c) { return woods(c).length > 1; }, t: 'Fell {p} trees of each of {n} woods', how: 'Pick the woods you like, and fell enough of each with your own axe.' },
    { id: 'quick', g: 'chop', on: 'fell', most: true, hit: function (e) { return e.quick; }, v: function () { return { q: QUICK }; }, n: function (c) { return rush(c); }, ok: function (c) { return rush(c) >= 4; }, t: 'Fell {n} trees within {q} seconds', how: 'Start with empty arms and trees that stand close together. You can try as often as you like.' },
    // the haul
    { id: 'logs', g: 'haul', on: 'log', n: function (c) { return logs(c, easy(c)); }, t: 'Take {n} logs to the sawmill', how: 'Any wood, carried by you. What your helpers bring does not count.' },
    { id: 'logsof', g: 'haul', on: 'log', a: pick, keep: can, hit: isWood, v: wood(LOGS), n: logs, ok: function (c) { return woods(c).length > 1; }, t: 'Take {n} {w} to the sawmill', how: 'Fell the trees, pick up the logs and carry them across the camp yourself.' },
    { id: 'full', g: 'haul', on: 'full', n: function (c) { return between(3, 12, SEC / stack(c)); }, t: 'Take {n} full stacks to the sawmill', how: 'Fill your arms with logs until no more fit, then walk to the sawmill.' },
    { id: 'fullrow', g: 'haul', on: 'full', gap: 75, n: function (c) { return between(3, 8, SEC / stack(c)); }, ok: function (c) { return stack(c) <= 45; }, t: 'Take {n} full stacks in a row', how: 'To the sawmill, each one within {s} seconds of the last. Too slow and the count starts again.' },
    { id: 'planks', g: 'haul', on: 'plank', n: function (c) { return between(20, 100, 4 * c.stackCap(), 5); }, ok: function (c) { return c.stOpen('shop'); }, t: 'Take {n} planks to the workshop', how: 'Pick them up beside the sawmill and drop them off at the workshop yourself.' },
    // the counter
    { id: 'serve', g: 'camp', on: 'serve', n: 6, t: 'Serve {n} customers from your arms', how: 'Carry planks or furniture to the counter and stand there. A customer counts when nothing they take comes off the shelf.' },
    { id: 'own', g: 'camp', on: 'own', n: function (c) { return between(15, 100, 3 * c.stackCap(), 5); }, t: 'Sell {n} pieces from your own arms', how: 'Pick up planks or furniture and stand at the counter with them.' },
    { id: 'furn', g: 'camp', on: 'own', hit: function (e) { return e.k === 'furn'; }, n: function (c) { return between(10, 60, 2 * c.stackCap(), 5); }, ok: function (c) { return c.stOpen('shop'); }, t: 'Sell {n} pieces of furniture by hand', how: 'Pick up furniture at the workshop, carry it to the counter and stand there with it.' },
    { id: 'race', g: 'camp', on: 'fell', most: true, a: lap, hit: function (e) { return e.lap; }, v: function (c, j) { return { q: j.a }; }, n: areas, ok: function (c) { return areas(c) >= 3 && c.stackCap() > 4 * areas(c); }, t: 'Fell a tree in all {n} areas within {q} seconds', how: 'Start with empty arms and work out the best way round. You can try as often as you like.' },
    { id: 'tour', g: 'chop', on: 'fell', key: function (e) { return e.a; }, per: 8, n: areas, ok: function (c) { return areas(c) >= 3; }, t: 'Fell {p} trees in each of {n} areas', how: 'A walk round the whole camp with your axe. Every area with trees you can cut.' }
  ];
  // trees one could fell in QUICK seconds with a quarter of them to spare: until the arms are full, or with one walk to the sawmill
  function rush(c) {
    return woods(c).reduce(function (b, sp) {
      var one = chop(c, sp) + 1.3, arms = c.stackCap() / D.SPECIES[sp].logs, t = 0.75 * QUICK;
      return Math.max(b, Math.floor(Math.min(25, t / one, arms)), Math.floor(Math.min(25, (t - trip(c, sp)) / one, 2 * arms)));
    }, 0);
  }

  function Jobs(core, Daily) {
    var from = {};              // pieces the customer being served got out of the player's arms
    var last = [], clock = 0, been = {};   // when the player's last trees fell, and the last one in each area (seconds of play)
    var jobs = Daily.make({
      core: core, list: LIST, state: function () { return core.S; }, tick: function (dt) { clock += dt; },
      played: function () { return core.S.playTime; }, run: function () { return core.S.prestiges; }, sec: 180,   // measured: see THE PRIZES above
      boost: function (sec) { core.addBoost('job', 2, sec); },
      gain: function () { return core.legacyGain(); },
      gift: function (n) { core.S.seeds += n; },   // seeds are for spending: Legacy itself is not touched
      coin: function (n) { return n === 1 ? say('+1 Legacy seed') : say('+{n} Legacy seeds').replace('{n}', n); },
      emit: function (e) { e.e = 'job'; core.ev.push(e); }
    });
    jobs.hear = function (e) {
      var k = e.e;
      if (k === 'fell') {
        if (e.by !== -1) return;
        last = last.filter(function (t) { return clock - t < QUICK; }); last.push(clock);
        var t = D.TREES[e.tree], r = jobs.today().filter(function (j) { return j.i === 'race'; })[0], n = 0;
        been[t.a] = clock; for (var a in been) if (r && clock - been[a] <= r.a) n++;
        jobs.did('fell', { sp: t.sp, a: t.a, quick: last.length, lap: n });
      } else if (k === 'drop') {
        if (e.who !== -1) return;
        if (e.st !== 'saw') { jobs.did('plank', e); return; }
        jobs.did('log', e);
        var st = core.S.p.stack; if (st.length === core.stackCap() - 1 && st.every(function (it) { return it[0] === 'log'; })) jobs.did('full', e);
      } else if (k === 'sell') { if (e.who === -1 && e.from === 'stack') { from[e.c] = (from[e.c] || 0) + 1; jobs.did('own', e); } }
      else if (k === 'served') { if (e.by === -1 && from[e.c] >= e.n) jobs.did('serve', e); from = {}; }
    };
    return jobs;
  }
  Jobs.LIST = LIST;

  if (typeof module !== 'undefined' && module.exports) module.exports = Jobs;
  else root.HWJobs = Jobs;
})(typeof window !== 'undefined' ? window : globalThis);
