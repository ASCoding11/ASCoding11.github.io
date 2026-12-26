/*
 * Runs the missions (RP.Run). They are written as data (DESIGN.md, 9) and add themselves with RP.missions.register; the city goes on
 * around them. One at a time.
 *
 *   RP.Run.cur             the mission that is running (its own object, mm: { id, def, step, ... }) or null; the same as RP.G.mission
 *   RP.Run.start(id, from) from: the number of the step to begin at (0; or a checkpoint's)
 *   RP.Run.fail(why)       lost: the 'Try again' screen · RP.Run.retry() from the last checkpoint · RP.Run.quit() leave it
 *   RP.Run.open(id)        may it be played now (its `needs` are done) · RP.Run.done(id) has it been
 *   RP.Run.offers()        the ones that wait for you now: [{ id, def, x, z }]
 *   RP.Run.cast(id)        fetches the bodies of its people (its `people: ['nell', 'patrol', ...]`, kinds of js/chars.js) and gives a Promise.
 *                          Asked for as soon as a mission is offered, and waited for before one starts
 *
 * Progress is in RP.save.story = { done: { id: { n: times, best: seconds, medals: { id: 1 } } }, cur: { id, step, cp } }: cp is the last checkpoint (R.cp:
 * who, where, health, what you carried, and what the other of the two had: cp.two), so that Continue goes on there when the page was loaded anew in the middle of a job; older saves have none. The first version of
 * the game kept its own in RP.save.missions; that stays as it is.
 *
 * A retry begins with a blank mm: setup(mm), then enter(mm) of the checkpoint's step. What has to be remembered across it (which plan was
 * chosen, say) the mission keeps in its own corner of the save. A step with plan: 'loud' is only for mm.plan === 'loud'; others skip it.
 */
(function () {
  'use strict';
  var G = RP.G, L = RP.missions.list, S, R = RP.Run = { cur: null, stats: { takedowns: 0 } };
  R.fresh = function () { S = RP.part('story', { done: {}, cur: null }); R.cp = null; }; R.fresh();   // (again after New game, which empties it)

  R.done = function (id) { return !!S.done[id]; };
  R.open = function (id) { var d = L[id]; return !!d && (d.needs || []).every(R.done); };
  R.hour = function (d) { var h = d.hours; if (!h) return true; var k = RP.Clock.h; return h[0] < h[1] ? k >= h[0] && k < h[1] : k >= h[0] || k < h[1]; };
  // where a mission or a step is: an RP.PLACES id, a place, or a function giving one
  R.place = function (at) { if (typeof at === 'function') at = at(); if (typeof at === 'string') { var o = RP.PLACES[at]; if (!o) console.error('[missions] no place ' + at); return o || null; } return at || null; };
  function door(at) { var o = R.place(at); if (!o || !o.door) return o; return { x: o.door[0], z: o.door[1], yaw: o.door[2], y: o.y }; }

  R.cast = function (id) { var d = L[id], l = d && d.people, C = RP.Chars; if (!l || !C || !C.need) return Promise.resolve(); return C.need.apply(C, l).catch(function () {}); };
  // from the street: at once, nearly always; on a slow line its people get four more seconds to arrive
  function go(id) { var on = true; if (R.waits) return; R.waits = id; function now() { if (!on) return; on = false; R.waits = null; if (!R.cur && G.player && !G.over) R.start(id); } R.cast(id).then(now); setTimeout(now, 4000); }

  // ------------------------------------------------------------------ the ones that wait for you: a mark, and E when you stand there
  var shown = '', FRESH = 1.0, offT = 0;
  R.offers = function () { return RP.missions.order.filter(function (id) { return R.open(id) && !R.done(id); }).map(function (id) { var d = L[id], o = door(d.at) || { x: 0, z: 0 }; return { id: id, def: d, x: o.x, z: o.z }; }); };
  function offer() {
    var on = !R.cur && !!G.player, l = on ? R.offers() : [], key = l.map(function (o) { return o.id + (R.hour(o.def) ? '' : '!'); }).join(); if (key === shown) return; shown = key;
    for (var k in RP.Marks.all) if (k.indexOf('job.') === 0) RP.Marks.del(k); for (k in RP.Use.all) if (k.indexOf('job.') === 0) RP.Use.del(k);
    l.forEach(function (o, i) {
      var d = o.def, open = R.hour(d); R.cast(o.id);
      RP.Marks.add({ id: 'job.' + o.id, x: o.x, z: o.z, icon: d.kind === 'heist' ? 'heist' : d.kind === 'side' ? 'side' : 'job', name: d.title, keep: true, edge: i === 0, goal: i === 0 && !RP.Marks.route });
      RP.Use.add({ id: 'job.' + o.id, at: { x: o.x, z: o.z }, r: 3.2, rank: 1, label: open ? RP.t('Start: {title}', { title: RP.t(d.title) }) : RP.t('Come back after {h}:00', { h: d.hours[0] }), when: function () { return !R.cur; }, fn: function () { if (R.hour(d)) d.people ? go(o.id) : R.start(o.id); } });
    });
  }

  // ------------------------------------------------------------------ one run
  R.start = function (id, from) {
    var d = L[id]; if (!d) return false; if (R.cur) tidy('quit'); from = from || 0;
    var mm = R.cur = G.mission = { id: id, def: d, step: from, from: from, t0: G.time, spent: from && R.cp && R.cp.id === id ? R.cp.spent : 0 }; G.over = false; if (!from) R.cp = null; shown = '-'; offer();
    if (d.setup) d.setup(mm); S.cur = { id: id, step: from }; RP.writeSave();
    RP.emit('mission', id, 'start'); if (!from) RP.HUD.card(d.kind === 'heist' ? 'Heist' : d.kind === 'side' ? 'Side job' : RP.t('Mission {n}', { n: d.num }), d.title, '', 4.5);
    var p = G.player, v = p && p.vehicle, x = p && p.pos.x, z = p && p.pos.z; enter(mm);
    if (p && (p.vehicle !== v || Math.hypot(p.pos.x - x, p.pos.z - z) > 5)) { if (p.vehicle) p.yaw = p.vehicle.yaw; RP.Cam.reset(p); }   // put into a car or somewhere else: look that way
    return true;
  };
  function enter(mm) {
    var s = mm.def.steps[mm.step], p = G.player, keep = s && (s.checkpoint || mm.step === 0); if (!s) return;
    if (keep) {
      R.cp = { id: mm.id, step: mm.step, who: p.who, x: p.pos.x, y: p.pos.y, z: p.pos.z, yaw: p.yaw, hp: Math.max(p.hp, 60), armour: p.armour, spent: mm.spent + G.time - mm.t0, h: RP.Clock.h, kit: kit(p), two: RP.Switch && RP.Switch.pockets() }; S.cur = { id: mm.id, step: mm.step, cp: R.cp };   // (cp: a phone's browser loads the page anew whenever it likes)
    }
    RP.HUD.objective(s.text || '', typeof s.sub === 'function' ? s.sub(mm) : s.sub || ''); aim(mm, s); if (s.enter) s.enter(mm); if (keep) RP.writeSave();   /* (after enter: it puts things in the job's own corner of the save, and a page loaded anew has to find them as Try again does) */ RP.emit('mission', mm.id, 'step', mm.step); if (mm.step > 0 && s.text) RP.Audio.ui('objective');
  }
  function kit(p) { var o = {}; for (var id in p.inv) o[id] = { mag: p.inv[id].mag, reserve: p.inv[id].reserve, mods: p.inv[id].mods ? Object.assign({}, p.inv[id].mods) : undefined }; return { inv: o, cur: p.cur }; }
  function unkit(p, k) { if (!k) return; for (var id in k.inv) { RP.Player.give(p, id, 0); var e = p.inv[id], o = k.inv[id]; if (!e) continue; if (o.mag != null) e.mag = o.mag; if (o.reserve != null) e.reserve = o.reserve; if (o.mods) e.mods = Object.assign({}, o.mods); } RP.Player.equip(p, k.cur, true); }
  // the step's place on the maps, with the way there (no height given: whatever the ground is there, a porch or a raised lawn, once that street is in)
  function aim(mm, s) {
    var o = s.at ? R.place(s.at) : null; G.objPos = o ? (mm.objV || (mm.objV = new THREE.Vector3())).set(o.x, o.y != null ? o.y : Math.max(0, RP.W.ground(o.x, o.z, 3).y), o.z) : null;
    if (!o) { RP.Marks.del('goal'); mm.goal = null; return; } if (mm.goal && RP.Marks.all.goal) { mm.goal.x = o.x; mm.goal.y = o.y; mm.goal.in = !!o.room; mm.goal.z = o.z; mm.goal.r = o.r; return; }
    mm.goal = RP.Marks.add({ id: 'goal', x: o.x, y: o.y, in: !!o.room, z: o.z, r: o.r, icon: 'goal', name: s.text, goal: true, edge: true });
  }
  function step(dt) {
    var mm = R.cur; if (!mm || G.over) { if ((offT -= dt) < 0) { offT = FRESH; if (!G.over) offer(); } return; }
    var s = mm.def.steps[mm.step], why = s && s.fail && s.fail(mm); if (why) return R.fail(why); if (s && s.at && (typeof s.at === 'function' || (mm.look = (mm.look || 0) + 1) % 60 === 0)) aim(mm, s);
    if (s && s.check(mm, dt)) { var L = mm.def.steps; do mm.step++; while (L[mm.step] && L[mm.step].plan && L[mm.step].plan !== mm.plan); if (mm.step >= L.length) return finish(mm); mm.goal = null; RP.Marks.del('goal'); enter(mm); }
  }
  function tidy(how) {
    var mm = R.cur; if (!mm) return; R.cur = G.mission = null; G.objPos = null; RP.Marks.del('goal'); if (mm.def.clear) try { mm.def.clear(mm); } catch (e) { console.error(e); } S.cur = null; shown = '-'; RP.HUD.objective('', ''); RP.emit('mission', mm.id, how); RP.writeSave();
  }
  function mmss(s) { s = Math.round(s); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
  R.time = function () { var mm = R.cur; return mm ? mm.spent + G.time - mm.t0 : 0; };
  function finish(mm) {
    var d = mm.def, t = R.time(), pay = d.reward ? d.reward(mm) : d.pay || 0, o = S.done[d.id] || { n: 0, best: 0, medals: {} }, won = (d.medals || []).filter(function (m) { try { return m.test(mm); } catch (e) { return false; } });
    o.n++; o.best = o.best ? Math.min(o.best, Math.round(t)) : Math.round(t); o.medals = o.medals || {}; won.forEach(function (m) { o.medals[m.id] = 1; }); S.done[d.id] = o; tidy('done'); R.cp = null;
    if (pay) RP.Cash.add(pay, d.title); RP.Audio.ui('ok'); RP.HUD.card('Job done', d.title, (pay ? '$' + pay.toLocaleString('en-US') + ' · ' : '') + mmss(t), 6);
    RP.writeSave();   // (the card shows the medals: js/hud.js)
  }
  R.fail = function (why) { var mm = R.cur; if (!mm || G.over) return; G.over = true; R.why = why; RP.emit('mission', mm.id, 'fail', why); RP.after(1.1, function () { RP.Game.lost(why, mm.def); }); };
  // from the last checkpoint: the same mission starts again there, with what you carried
  R.retry = function () {
    var c = R.cp, mm = R.cur, id = c ? c.id : mm && mm.id; if (!id) return; tidy('retry'); if (c) { S.cur = { id: id, step: c.step, cp: c }; RP.writeSave(); }   // (kept while the place loads: the page may go away just then)
    RP.Game.go(c || door(L[id].at) || G.player.pos, { fresh: true, then: function () { R.resume({ id: id, step: c ? c.step : 0, cp: c }); } });
  };
  // o: { id, step, cp } as the save has it (story.cur). You stand there already (Game.go): your health, what you carried and the time you had taken, then the step begins. First whoever it was: the two may have changed over since, and each has pockets of their own. Saves from before 25 December 2026 have no cp
  R.resume = function (o) { var c = o.cp, p = G.player; if (c) { if (c.who && RP.Switch && p.who !== c.who) RP.Switch.to(c.who); if (c.two && RP.Switch) RP.Switch.pockets(c.two);   /* (after the change-over, which puts down what the first one has now, and that they were left right here) */ p.hp = +c.hp || 100; p.armour = +c.armour || 0; unkit(p, c.kit); R.cp = Object.assign({}, c, { id: o.id, step: o.step }); } R.start(o.id, o.step || 0); };
  R.saved = function () { var c = S.cur; return c && L[c.id] && L[c.id].steps[c.step || 0] && c.cp && isFinite(c.cp.x) && isFinite(c.cp.z) && c.cp.x != null && c.cp.kit ? c : null; };   // the job you were in when the page went away, with its place
  R.quit = function () { G.over = false; tidy('quit'); R.cp = null; if (RP.Talk) RP.Talk.hush(); if (RP.HUD.cardT > 0.05) RP.HUD.cardT = 0.05; };

  // Agent 00X's old names, which some of the copied files still use
  R.interactable = function (label, at, r, fn) { RP.Use.add({ id: 'run', at: at, r: r, label: label, fn: function () { RP.Use.del('run'); fn(); } }); };
  R.pickup = function (kind, x, z, y) { return RP.Items.pickup(kind, x, z, y); };
  RP.on('guardDown', function (g, info) { if (info && info.takedown) R.stats.takedowns++; });

  RP.sys.add('missions', { order: 80, start: function () { shown = '-'; offT = 0; }, clear: function () { if (R.cur) tidy('quit'); shown = '-'; for (var k in RP.Marks.all) if (k.indexOf('job.') === 0) RP.Marks.del(k); }, step: step });
})();
