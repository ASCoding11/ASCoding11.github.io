/*
 * Boot, the mission runner (RP.Run), menus and the main loop.
 * Loop: a fixed 60 Hz simulation (at most 6 steps a frame; the rest is dropped so a stall never snowballs), then one
 * render with animation, camera, effects and HUD. The weapon wheel slows time to a quarter; a melee hit freezes it
 * for a few hundredths of a second (hit stop) so blows land.
 * ?test exposes window.__RP__ for scripted tests: start(id), step(n), press(action, on), look(dx, dy), state().
 */
(function () {
  'use strict';
  var T = THREE, M = RP.M, W = RP.W, TU = RP.TUNING;
  var G = RP.G, R = RP.R;
  var $ = function (id) { return document.getElementById(id); };
  G.ents = []; G.guards = []; G.civilians = [];

  // ------------------------------------------------------------------ the mission runner
  var Run = RP.Run = { stats: { takedowns: 0 }, interact: null };
  function mmss(s) { s = Math.round(s); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
  Run.time = function () { return mmss(G.time); };
  Run.pickup = function (kind, x, z, y) { return RP.Items.pickup(kind, x, z, y); };
  Run.interactable = function (label, at, r, fn) { Run.interact = { label: label, p: new T.Vector3(at.x, at.y, at.z), r: r, fn: fn }; };
  // Things that happen a moment later (a grenade leaving the hand, the reload after the last round, the end of a
  // mission) run on the game's own clock: they wait while the game is paused or slowed, and a mission that starts
  // over drops whatever the last one still had waiting.
  var later = [];
  RP.after = function (sec, fn) { later.push({ t: G.time + sec, fn: fn }); };
  function runLater() { for (var i = 0; i < later.length; i++) if (later[i].t <= G.time) { var f = later[i].fn; later.splice(i--, 1); f(); } }
  function clearWorld() {
    RP.Cine.stop(); later.length = 0; Run.due = null; RP.Audio.clear();
    G.ents.forEach(function (e) { if (e.actor) e.actor.dispose(); });
    if (G.mission && G.mission.def.clear) G.mission.def.clear();
    $('clock').hidden = true;
    G.ents = []; G.guards = []; G.civilians = []; G.player = null;
    Run.interact = null; R.hurt = R.low = 0; RP.Items.clear(); RP.RoadBlock.clear(); RP.Traffic.clear(); RP.Vehicles.clear(); RP.Aboard.clear(); RP.Marks.clear(); RP.Heli.clear();
    RP.Combat.projs.forEach(function (p) { R.scene.remove(p.m); }); RP.Combat.projs = []; RP.Combat.noises = [];
    RP.Rag.list = []; RP.FX.smokes = []; RP.FX.fires = []; RP.AI.forget();
  }
  // back: free roam's spot to get up at, with the run as it was (see again below)
  // film: an opening film follows, which shows the mission's name itself
  Run.start = function (id, fromStep, back, film) {
    var m = RP.missions.list[id]; if (!m || !back && Run.swap(id, fromStep)) return;
    clearWorld(); RP.HUD.reset(); RP.In.reset();
    G.mission = { def: m, id: id, step: fromStep || 0, reinforce: m.reinforce, spawns: m.spawns, from: fromStep || 0 };
    var mm = G.mission;
    for (var k in m) if (typeof m[k] !== 'function' && !(k in mm)) mm[k] = m[k];
    // a checkpoint belongs to one run of one mission: a fresh start forgets it, a retry takes back what was true there
    if (!fromStep && !back) { Run.cp = 0; Run.cpPos = null; Run.cpS = null; Run.cpKit = null; if (Run.falls.at !== id + ':0') Run.falls = { at: '', n: 0 }; }
    var was = fromStep || back ? Run.cpS : null;
    G.time = was ? was.time : 0; G.scale = 1; G.night = !!m.night; G.hitstop = 0; G.over = false;
    R.setAtmos(m.atmos);
    Run.stats = { takedowns: was ? was.takedowns : 0 };
    var st = back || m.start;
    if (fromStep && m.steps[fromStep] && m.steps[fromStep].at && m.checkpointSpot) st = m.checkpointSpot;
    var p = RP.Player.create(st, m.loadout);
    if (m.armour) p.armour = m.armour;
    if (was && Run.cpKit) { p.armour = Math.max(p.armour, Run.cpKit.armour); for (var w in Run.cpKit.mods) if (p.inv[w]) p.inv[w].mods = Object.assign({}, Run.cpKit.mods[w]); var cw = p.cur; if (p.inv[cw] && p.inv[cw].mods) { p.cur = 'fists'; RP.Player.equip(p, cw, true); } }   // the mods and armour you had there
    p.graceT = back ? G.time + 5 : fromStep ? G.time + 2.5 : 5;   // (nobody spots you from afar while the title is still up)
    RP.Cam.reset(p);
    RP.Alert.reset(m.alert);
    if (was && was.own) mm.own = JSON.parse(JSON.stringify(was.own));
    m.setup(mm);
    G.guards.forEach(function (g, i) { g.no = i; });   // (the men the mission posts: a checkpoint remembers which of them are down)
    if (RP.Goals) { RP.Goals.start(mm, was); RP.Day.start(mm, was); }
    if (was) { p.kills = was.kills; p.shots = was.shots; p.hits = was.hits; if (was.unseen != null) mm.unseen = was.unseen; }
    // cars and a launch to take (map data: RP.map.vehicles = [[type, x, z, yaw], ...]; a mission can add its own)
    ((RP.map && RP.map.vehicles) || [['city', -16, 15.5, Math.PI / 2], ['spider', 30, 17.5, -Math.PI / 2], ['boat', 30, 52, Math.PI / 2]]).concat(m.vehicles || []).forEach(function (v) { RP.Vehicles.spawn(v[0], v[1], v[2], v[3], v[4]); });
    if (RP.Locker) RP.Locker.start();
    if (m.traffic) RP.Vehicles.prewarm();
    if (G.night) { RP.Searchlight.prepare(); RP.Lamps.prepare(); }
    RP.Lamps.set(G.night);
    RP.RoadBlock.start(m.blocks);
    RP.Traffic.start(m);   // bystanders' cars on the coast road (missions with traffic: true)
    // skip to a checkpoint: run the earlier steps' enter() so the world matches, put the player where they were
    if (fromStep) {
      for (var i = 0; i < fromStep; i++) if (m.steps[i].enter) m.steps[i].enter(mm);
      if (Run.cpPos) { p.pos.copy(Run.cpPos); p.yaw = Run.cpYaw; RP.Cam.reset(p); }
      // guards spawned by earlier waves are gone at a checkpoint
      if (mm.waveGuards) mm.waveGuards.forEach(function (list, wi) { if (wi < fromStep - 1) list.forEach(gone); });
    }
    // and so are the posted ones you had dealt with, and the groups that had come for you
    if (was && was.down) { G.guards.forEach(function (g) { if (g.no != null && was.down.indexOf(g.no) >= 0) gone(g); }); RP.Alert.groups = was.groups || 0; }
    enterStep(mm);
    if (!fromStep && !back && !film) RP.HUD.card(m.free ? 'Free roam' : m.job ? 'Job' : RP.t('Mission {n}', { n: m.num }), m.title, m.where, 5.5);
    RP.emit('alert', RP.Alert.level);
    R.followSun(G.player.pos); R.warm();
    RP.Music.start(); G.paused = false; G.running = true; sound(); keep(null, null, back);
    showScreen(null);
    lockPointer();
  };
  function gone(g) { g.hp = 0; g.alive = false; g.actor.root.visible = false; g.ghost = true; }
  // who is down at a checkpoint: of the posted men (by number), and how many of the mission's named groups are used up
  function losses() {
    var out = { down: [], groups: RP.Alert.groups || 0 };
    G.guards.forEach(function (g) { if (g.no != null) { if (!g.alive) out.down.push(g.no); } else if (g.alive && g.group != null) out.groups = Math.min(out.groups, g.group); });
    return out;
  }
  // a start chosen in a menu: the loading screen (../loadscreen.js) with the mission's name on it while the start holds the page.
  // Only from the menus: trying again from a checkpoint goes straight back in
  // A fresh start plays the mission's opening film the first time (js/cine.js), or when its card's little button asks for it (again)
  Run.open = function (id, step, back, again) {
    var m = RP.missions.list[id]; if (!m) return; var film = !step && !back && !RP.test && RP.Cine.wanted(id, again);
    var go = function () {
      Run.start(id, step, back, film); if (back) RP.HUD.card('Free roam', m.title, 'The guards you took down stay down.', 5.5);
      if (film && G.running && G.mission.id === id) RP.Cine.play(id, function () { if (RP.Cine.lost && !RP.In.locked && !RP.touch) pause(true); });   // (Esc during the film let the mouse go: Resume takes it back)
    }; if (RP.test) return go();   // (the checks step the game by hand, at once)
    window.LoadScreen.again({ line: m.title, say: 'Setting the scene' }).then(function () { go(); window.LoadScreen.done(); });
  };
  // what this run has done so far, and what is carried: for a checkpoint, and for getting up again in free roam
  function mark(mm) {
    var lost = losses();
    Run.cpS = { time: G.time, takedowns: Run.stats.takedowns, kills: G.player.kills, shots: G.player.shots, hits: G.player.hits, unseen: mm.unseen, down: lost.down, groups: lost.groups, goals: RP.Goals ? RP.Goals.keep() : null, own: mm.own ? JSON.parse(JSON.stringify(mm.own)) : null, day: mm.day ? mm.day.key : null };
    Run.cpKit = { armour: G.player.armour, mods: {} };
    for (var w in G.player.inv) if (G.player.inv[w].mods) Run.cpKit.mods[w] = Object.assign({}, G.player.inv[w].mods);
  }
  function enterStep(mm) {
    var s = mm.def.steps[mm.step]; if (!s) return;
    RP.HUD.objective(s.text, s.sub);
    G.objPos = s.at ? new T.Vector3(s.at.x, s.at.y || 0, s.at.z) : null;
    if (s.checkpoint) { Run.cp = mm.step; Run.cpPos = G.player.pos.clone(); Run.cpYaw = G.player.yaw; mark(mm); if (mm.step > 0) RP.emit('toast', 'Checkpoint'); if (G.running) keep(); }
    if (s.enter) s.enter(mm);
    if (mm.step > 0) RP.Audio.ui('objective');
  }
  // A reload (or new graphics, which need one) in the middle of a mission: its last checkpoint waits in this tab, and the
  // title offers to go on from it. Quitting or finishing forgets it.
  var KEEP = 'blacktie:run';
  function keep(id, cp, roam) {
    var c = Run.cpPos; if (cp == null) cp = Run.cp || 0;
    try { sessionStorage.setItem(KEEP, JSON.stringify({ v: 1, id: id || G.mission.id, cp: cp, pos: c ? [c.x, c.y, c.z] : null, yaw: Run.cpYaw || 0, s: Run.cpS, kit: Run.cpKit, falls: Run.falls, roam: roam ? { x: roam.x, y: roam.y, z: roam.z, yaw: roam.yaw || 0 } : null })); return true; } catch (e) { return false; }
  }
  // Graphics found too slow for this computer (RP.R.watch) change here, where a mission starts, starts again or is left:
  // the page reloads on Low and the title offers to go straight on. If this browser can't keep the run or the setting, nothing changes.
  var SWAP = 'blacktie:swap';
  Run.swap = function (id, step) {
    if (!R.slow() || id && !keep(id, step || 0)) return false;
    try { if (!JSON.parse(localStorage.getItem('blacktie:settings')).autoLow) return false; sessionStorage.setItem(SWAP, '1'); } catch (e) { return false; }
    G.running = false; location.reload(); return true;
  };
  // the title says so once, after that reload
  function swapped() { var w = null; try { w = sessionStorage.getItem(SWAP); sessionStorage.removeItem(SWAP); } catch (e) {} $('swapNote').hidden = !w; }
  function forget() { try { sessionStorage.removeItem(KEEP); } catch (e) {} offer(); }
  function kept() {
    var k = null; try { k = JSON.parse(sessionStorage.getItem(KEEP) || 'null'); } catch (e) {}
    var m = k && k.v === 1 && RP.missions.list[k.id], num = function (n) { return typeof n === 'number' && isFinite(n); };
    if (!m) return null;
    if (!(k.cp > 0 && m.steps[k.cp] && m.steps[k.cp].checkpoint && Array.isArray(k.pos) && k.pos.length === 3 && k.pos.every(num) && k.s && ['time', 'takedowns', 'kills', 'shots', 'hits'].every(function (n) { return num(k.s[n]); }))) k.cp = 0;
    // free roam has no checkpoints: what was done there, and the safe place to go on from
    var w = k.roam; if (!(m.safe && k.s && Array.isArray(k.s.down) && w && [w.x, w.z].every(num))) k.roam = null;
    return k;
  }
  // free roam is kept each time a guard goes down, and as the page is left or reloaded
  function keepRoam() { var mm = G.mission, p = G.player; if (!mm || !mm.def.safe || !G.running || G.over || !p) return; mark(mm); keep(null, null, safeSpot() || mm.def.start); }
  RP.on('guardDown', function () { if (G.mission && G.mission.def.safe) RP.after(0.1, keepRoam); });
  window.addEventListener('pagehide', keepRoam);
  function offer() { var k = kept(), b = $('btnGoOn'); b.hidden = !k; $('btnPlay').classList.toggle('primary', !k); if (k) b.textContent = RP.t('Continue: {title}', { title: RP.t(RP.missions.list[k.id].title) }); }
  function goOn() {
    var k = kept(); if (!k) return offer();
    if (k.roam) { Run.cp = 0; Run.cpPos = null; Run.cpS = k.s; }
    if (k.cp) {
      Run.cp = k.cp; Run.cpPos = new T.Vector3(k.pos[0], k.pos[1], k.pos[2]); Run.cpYaw = +k.yaw || 0; Run.cpS = k.s;
    }
    if (k.cp || k.roam) {
      Run.cpKit = k.kit && k.kit.armour >= 0 && k.kit.mods && typeof k.kit.mods === 'object' ? k.kit : null;
    }
    if (k.falls && typeof k.falls.at === 'string' && k.falls.n > 0) Run.falls = { at: k.falls.at, n: k.falls.n };
    Run.open(k.id, k.cp, k.roam);
  }
  function sound() { RP.Audio.hold(document.hidden || !G.running || G.paused); }
  // whoever comes back to the page (a call, another app) finds the game paused, not in the middle of a fight
  document.addEventListener('visibilitychange', function () { if (document.hidden && !G.paused) pause(true); sound(); if (!document.hidden && !$('missions').hidden && RP.Day.stale()) listMissions(); });   // (a new day since the list was made)
  function stepMission(dt) {
    var mm = G.mission; if (!mm || G.over) return;
    var s = mm.def.steps[mm.step]; adrift(mm, dt);
    if (s && !mm.losing && s.check(mm, dt)) {
      mm.step++;
      if (mm.step >= mm.def.steps.length) { finish(true); return; }
      enterStep(mm);
    }
    var p = G.player;
    // interactables (set first; a weapon swap prompt from RP.Items wins)
    RP.HUD.interact = null;
    if (Run.interact && p.alive && p.pos.distanceTo(Run.interact.p) < Run.interact.r) RP.HUD.interact = RP.t(Run.interact.label);
    RP.Items.update(dt);
    RP.W.navWarm(1.5);
    RP.RoadBlock.update(dt);
    RP.Traffic.update(dt);
    RP.Vehicles.update(dt);
    RP.Heli.update(dt);
  }
  RP.on('interact', function (p) {
    if (RP.Items.interact(p)) return;
    if (Run.interact && p.pos.distanceTo(Run.interact.p) < Run.interact.r) { var f = Run.interact.fn; Run.interact = null; f(); return; }   // (before a car alongside: this is what the prompt says)
    if (p.state === 'move') RP.Vehicles.interact(p);
  });
  RP.on('guardDown', function (g, info) { if (info && info.takedown) Run.stats.takedowns++; });
  // Free roam has no failing: a fall, or a launch lost out at sea, and you are back at the nearest safe place (the mission's
  // `safe`: no guard still standing within 35 m of it or in sight), the guards you took down still down, the clock running on
  function safeSpot() {
    var mm = G.mission, p = G.player, up = G.guards.filter(function (g) { return g.alive && g.no != null; }), best = null, bd = 1e9;
    mm.def.safe.forEach(function (k) {
      var s = RP.map.spots[k] || k, d = Math.hypot(s.x - p.pos.x, s.z - p.pos.z); if (d > bd) return;
      if (up.some(function (g) { return [g.post].concat(g.patrol || []).some(function (q) { var y = q === g.post && g.ty.stay ? g.pos.y : W.terrainH(q.x, q.z), r = Math.hypot(q.x - s.x, q.z - s.z); return r < 35 || r < 70 && W.los(q.x, y + 1.6, q.z, s.x, s.y + 1.6, s.z); }); })) return;
      bd = d; best = s;
    });
    return best;
  }
  function again(title, why) {
    var mm = G.mission; if (G.over) return; mark(mm); Run.start(mm.id, 0, safeSpot() || mm.def.start);
    RP.HUD.card(title || 'Free roam', title ? 'Back on dry land' : 'Back on your feet', why || 'The guards you took down stay down.', 5.5);
  }
  function fell(title, why) { if (G.mission.def.safe) Run.due = function () { again(title, why); }; else finish(false, title, why); }   // (between two frames: it changes the whole world)
  // Quiet help on Easy and Normal: fall at the same checkpoint again and again, and their hits hurt a little less each
  // time. Not in a job, whose medals are the same for everyone
  Run.falls = { at: '', n: 0 };
  Run.mercy = function () { var m = G.mission; return !m || m.def.job || RP.settings.difficulty === 'hard' || Run.falls.at !== m.id + ':' + (Run.cp || 0) ? 1 : 1 - 0.2 * Math.min(3, Run.falls.n); };
  RP.on('playerDead', function () { var at = G.mission.id + ':' + (Run.cp || 0); Run.falls = { at: at, n: Run.falls.at === at ? Run.falls.n + 1 : 1 }; RP.after(2.6, function () { fell(); }); });
  // the end of a try for another reason than a fall: a moment to see it happen, then the results with what went wrong
  Run.lose = function (title, why) {
    var mm = G.mission; if (G.over || !mm || mm.losing) return;
    mm.losing = true; RP.after(1.8, function () { fell(title, why); });
  };
  // a launch finished out at sea has nowhere to let you off, whatever the mission; and a step that needs a launch
  // (`boat: true`) can't be done once the one waiting there is a wreck
  function adrift(mm, dt) {
    var p = G.player, v = p && p.alive && p.vehicle; mm.adrift = v && v.dead && v.ty.water ? (mm.adrift || 0) + dt : 0;
    var s = mm.def.steps[mm.step], L = RP.Vehicles.list.filter(function (b) { return b.ty.water; }), by = function (at, dead) { return L.some(function (b) { return !b.dead === !dead && Math.hypot(b.pos.x - at.x, b.pos.z - at.z) < 60; }); };
    // (one you left somewhere else yourself is not a wreck: it is lost when the one waiting there is, with no other near, or when none is left at all)
    var none = s && s.boat && s.at && p && p.alive && !p.vehicle && !by(s.at) && !by(p.pos) && (by(s.at, true) || !L.some(function (b) { return !b.dead; }));
    if (mm.adrift > 2 || none) Run.lose('Launch wrecked', none ? 'The launch is your way out. Keep the shooting away from it.' : 'Ease off near the rocks, the piers and the other boats.');
  }
  function finish(won, title, why) {
    if (G.over) return;
    G.over = true; if (won) { if (G.player) G.player.godT = 1;   // (nobody falls between the win and its last shot)
      forget(); Run.falls = { at: '', n: 0 }; }
    var mm = G.mission, d = mm.def;
    if (!won && d.job && Run.cp && Run.cpS) { Run.cpS.time = G.time; keep(); }   // (a job is against the clock: trying again from a checkpoint does not give the time back)
    if (won) {
      var rec = record(d, d.job ? d.score(mm) : Math.round(G.time));
      if ((d.id === 'villa' || d.ghost) && mm.unseen) rec.ghost = true;
      RP.writeSave();
    }
    var rows = (won || d.more) && d.rate ? d.rate(mm) : [];
    $('resTitle').textContent = title || (d.job ? (won ? 'Job done' : d.lost || 'Job failed') : won ? 'Mission complete' : 'Mission failed');
    $('resName').textContent = d.title;
    $('resRows').innerHTML = rows.map(function (r) { return '<div><span>' + r[0] + '</span><b>' + (r[1] === true ? 'Yes' : r[1] === false ? 'No' : r[1]) + '</b></div>'; }).join('');
    if (why) $('resRows').innerHTML = '<p class="tip">' + RP.t(why) + '</p>';
    else if (!won && mm.tip) $('resRows').innerHTML = '<p class="tip">' + RP.t(mm.tip) + '</p>';   // (what this very run went wrong by)
    else if (!won && !d.job && d.tips) { var tl = d.footTips && !G.player.vehicle ? d.footTips : d.tips, tp = tl[Run.tip = ((Run.tip == null ? -1 : Run.tip) + 1) % tl.length]; $('resRows').innerHTML = '<p class="tip">' + RP.t(tp) + '</p>'; }
    if (RP.Goals) { RP.Goals.finished(won); dayRow(RP.Day.finished(won)); }
    if (RP.Locker) RP.Locker.finished(won, $('resRows').parentNode);
    $('resRetry').textContent = won ? 'Play again' : (Run.cp ? 'Retry from checkpoint' : 'Retry');
    $('resRetry').onclick = function () { Run.start(mm.id, won ? 0 : (Run.cp || 0)); };
    // after the last mission, a job or free roam there are always the jobs to go on to
    var nx = won && !d.free && !d.job ? nextMission(d.id) : null; $('resNext').hidden = !won && !d.job; $('resNext').textContent = nx ? 'Next mission' : 'Jobs'; $('resNext').classList.toggle('primary', won); $('resRetry').classList.toggle('primary', !won);
    $('resNext').onclick = function () { if (nx) return Run.open(nx); G.running = false; toTitle(true); listMissions(); showScreen('missions'); var j = document.querySelector('#missionList .job'); if (j) { j.scrollIntoView({ block: 'nearest' }); j.focus({ preventScroll: true }); } };
    // a won mission ends on a last shot, which runs on behind the results (js/cine.js)
    var show = function () { RP.Audio.alarm(false); if (!RP.Cine.on) { G.paused = true; sound(); } showScreen('results'); unlockPointer(); };
    RP.after(won ? 0.9 : 0, function () { if (!(won && !RP.test && RP.Cine.close(d.id, show))) show(); });
  }
  // the assignment of the day, under the rows of the mission it was given for
  function dayRow(r) { var e = $('resDay'); e.hidden = !r; if (r) e.innerHTML = '<div class="ghead">Assignment of the day</div><span class="goal ' + (r.ok ? 'on' : 'off') + '"><i>' + (r.ok ? '✓' : '✕') + '</i><span>' + r.text + (r.note ? '<small>' + r.note + '</small>' : '') + '</span><b>' + (r.ok ? 'Done' : 'Not yet') + '</b></span>'; }
  // the best so far: a time (less is better) or, for a job with `more`, a count
  function record(d, v) { var rec = RP.save.done[d.id] || {}, old = rec.best > 0 && rec.best < 1e9 ? rec.best : 0; rec.done = true; rec.best = !old ? v : d.more ? Math.max(old, v) : Math.min(old, v); RP.save.done[d.id] = rec; return rec; }
  Run.record = function (d, v) { record(d, v); RP.writeSave(); };
  function nextMission(id) { var o = RP.missions.order.filter(function (k) { return !RP.missions.list[k].free && !RP.missions.list[k].job; }); var i = o.indexOf(id); return o[i + 1] || null; }

  // ------------------------------------------------------------------ screens
  function showScreen(id) {
    if (RP.HUD.wheelOn) RP.HUD.closeWheel(false);   // (the weapon cards lie over every screen)
    document.querySelectorAll('.screen').forEach(function (s) { s.hidden = s.id !== id; });
    document.body.classList.toggle('inmenu', !!id);
    $('hud').hidden = !!id && id !== 'pause';
    if (RP.touch) $('touch').hidden = !!id;
    // every screen opens with a control focused (keyboard and gamepad start from it); the game itself has none
    if (id) focusFirst(id); else if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  }
  // ---- menus without a mouse: arrows, the d-pad or the left stick move between a screen's controls (focus stays
  // inside the screen that is showing), Enter or A presses, Esc or B goes back, left and right change a setting
  function curScreen() { return document.querySelector('.screen:not([hidden])'); }
  function focusables(scr) { return Array.prototype.filter.call(scr.querySelectorAll('button, a.btn, select, input'), function (el) { return !el.hidden && el.offsetParent !== null; }); }
  function focusFirst(id) {
    var scr = $(id); if (!scr) return;
    var el = scr.querySelector('.btn.primary:not([hidden]), .mcard:not(.day)') || focusables(scr)[0];   // the main button, or the first mission
    if (el) try { el.focus({ preventScroll: true }); } catch (e) {}
  }
  function moveFocus(d) {
    var scr = curScreen(); if (!scr) return;
    var L = focusables(scr), i = L.indexOf(document.activeElement);
    i = i < 0 ? (d > 0 ? 0 : L.length - 1) : (i + d + L.length) % L.length;
    if (L[i]) { L[i].focus(); if (L[i].scrollIntoView) L[i].scrollIntoView({ block: 'nearest' }); }
  }
  function adjust(d) {   // left / right on a setting; false if the focused control is not one
    var el = document.activeElement; if (!el) return false;
    if (el.tagName === 'SELECT') { var n = M.clamp(el.selectedIndex + d, 0, el.options.length - 1); if (n !== el.selectedIndex) { el.selectedIndex = n; el.dispatchEvent(new Event('change', { bubbles: true })); } return true; }
    if (el.type === 'range') { if (d > 0) el.stepUp(); else el.stepDown(); el.dispatchEvent(new Event('change', { bubbles: true })); return true; }
    return false;
  }
  function goBack() { var scr = curScreen(), b = scr && scr.querySelector('#lockerDone, #missionsBack, #setBack, #ctlBack, #mapBack, #pResume, #resMenu, #noteOk'); if (asked && scr.id === 'pause') b = $('pNo'); if (b) b.click(); }
  var mp = { dir: '', t: 0, a: false, b: false };
  function menuPad(dt) {
    if (!curScreen() || !navigator.getGamepads) return;
    var pads = navigator.getGamepads(), gp = null;
    for (var i = 0; i < pads.length; i++) if (pads[i] && pads[i].connected) { gp = pads[i]; break; }
    if (!gp) return;
    var B = function (n) { return !!(gp.buttons[n] && gp.buttons[n].pressed); }, ax = gp.axes[0] || 0, ay = gp.axes[1] || 0;
    var dir = B(12) || ay < -0.6 ? 'u' : B(13) || ay > 0.6 ? 'd' : B(14) || ax < -0.6 ? 'l' : B(15) || ax > 0.6 ? 'r' : '';
    var go = false;
    if (dir !== mp.dir) { mp.dir = dir; mp.t = 0.38; go = !!dir; }       // a press, then repeats while held
    else if (dir) { mp.t -= dt; if (mp.t <= 0) { mp.t = 0.13; go = true; } }
    if (go) {
      document.body.classList.add('padnav');
      if (dir === 'u') moveFocus(-1); else if (dir === 'd') moveFocus(1);
      else if (!adjust(dir === 'r' ? 1 : -1)) moveFocus(dir === 'r' ? 1 : -1);
    }
    var a = B(0), b = B(1);
    if (a && !mp.a && document.activeElement && document.activeElement !== document.body) { document.body.classList.add('padnav'); document.activeElement.click(); }
    if (b && !mp.b) goBack();
    mp.a = a; mp.b = b;
  }
  window.addEventListener('keydown', function (e) {
    if (!curScreen() || e.defaultPrevented) return;   // (the language switch has arrows of its own)
    var el = document.activeElement, plain = !el || el === document.body || el.tagName === 'BUTTON' || el.tagName === 'A';
    if (e.code === 'ArrowDown' || (plain && e.code === 'ArrowRight')) { moveFocus(1); e.preventDefault(); }
    else if (e.code === 'ArrowUp' || (plain && e.code === 'ArrowLeft')) { moveFocus(-1); e.preventDefault(); }
    else if (e.code === 'Escape' && !G.running) goBack();
  });
  window.addEventListener('mousemove', function () { document.body.classList.remove('padnav'); });
  // one size rule for the HUD and the weapon wheel: drawn for a 900 px tall window, larger on taller ones
  function uiScale() { RP.uiScale = RP.touch ? 1 : M.clamp(window.innerHeight / 900, 1, 1.6); document.documentElement.style.setProperty('--ui', RP.uiScale.toFixed(3)); }
  uiScale(); window.addEventListener('resize', uiScale);
  RP.showScreen = showScreen;
  // (never in ?test: a browser without a window sends itself mouse moves without end while the mouse is held, and fills its memory with them.
  // And the browser may say no, when the click was too long ago: newer ones answer with a promise, and a refusal nobody listens to is an error)
  function lockPointer() { if (RP.touch || RP.test || !$('view').requestPointerLock) return; try { var ask = $('view').requestPointerLock(); if (ask && ask.catch) ask.catch(function () {}); } catch (e) {} }
  RP.lockPointer = lockPointer;
  function unlockPointer() { if (document.pointerLockElement) document.exitPointerLock(); }
  function pause(on) {
    if (!G.running || G.over) return;
    if (RP.Cine.on) { if (on) RP.Cine.freed(); return; }   // (a film can be skipped, not paused)
    G.paused = on; sound();
    if (RP.HUD.wheelOn) RP.HUD.closeWheel(false);
    if (on) { ask(); pauseText(); }
    showScreen(on ? 'pause' : null);
    if (on) unlockPointer(); else lockPointer();
  }
  // the full map (js/map.js): the game waits behind it, and Close goes back to where it was opened from
  var mapFrom = null;
  function openMap(from) {
    if (!G.running || G.over) return;
    mapFrom = from; G.paused = true; sound(); if (RP.HUD.wheelOn) RP.HUD.closeWheel(false);
    showScreen('map'); unlockPointer(); RP.Map.open();
  }
  // the pause screen asks before it throws a run away: the question takes the menu's place, Go back (or Esc) is the safe answer
  var asked = null;
  function ask(q, yes, go, by) {
    var b = $('pAsk'), m = b.previousElementSibling; b.hidden = !q; m.hidden = !!q; $('pRestart').hidden = !Run.cp;
    if (q) { b.firstChild.textContent = RP.t(q); $('pYes').textContent = RP.t(yes); $('pYes').onclick = function () { asked = null; go(); }; asked = [q, yes, go, by]; $('pNo').focus({ preventScroll: true }); }
    else { if (asked) asked[3].focus({ preventScroll: true }); asked = null; }
  }
  function pauseText() { $('pObj').textContent = RP.again(RP.HUD.obj.text); $('pHint').textContent = RP.again(RP.HUD.obj.sub); if (RP.Goals) RP.Goals.paused(); }
  RP.on('wantPause', function () { pause(true); });
  // the EN | ES switch: lang.js turns the page's own text over; what was put together here is made again
  document.addEventListener('backroom:lang', function () { offer(); listMissions(); tally(); if (G.running) { pauseText(); if (asked) ask.apply(null, asked); } });

  // the missions, with what has been done in each (made again whenever the screen opens)
  function listMissions() {
    var list = $('missionList'), html = RP.Day.card(), jobs = false;
    RP.missions.order.forEach(function (id) {
      var m = RP.missions.list[id], rec = RP.save.done[id] || {};
      if (m.job) {
        if (!jobs) { jobs = true; html += '<h3 class="mhead">Jobs <span>Play them again for a better medal</span></h3>'; }
        html += '<button class="mcard job" data-m="' + id + '"><span class="mnum">' + m.kind + '</span><b>' + m.title + '</b><em>' + m.where + '</em><p>' + m.blurb + '</p>' + RP.Goals.card(id) + RP.Jobs.line(m, rec) + '</button>'; return;
      }
      html += '<div class="mwrap"><button class="mcard" data-m="' + id + '"><span class="mnum">' + (m.free ? 'Open world' : RP.t('Mission {n}', { n: m.num })) + '</span><b>' + m.title + '</b><em>' + m.where + '</em><p>' + m.blurb + '</p>' + RP.Goals.card(id) +
        (rec.done ? '<span class="mdone">' + RP.t('Completed') + (rec.ghost ? ' · ' + RP.t('Ghost') : '') + (rec.best > 0 && rec.best < 1e9 ? ' · ' + RP.t('Best {v}', { v: mmss(rec.best) }) : '') + '</span>' : '') + '</button>' +
        (RP.Cine.has(id) && !RP.Cine.wanted(id) ? '<button class="mfilm" data-f="' + id + '">Watch the opening</button>' : '') + '</div>';
    });
    list.innerHTML = html; $('tally').textContent = RP.Goals.tally();
    list.querySelectorAll('[data-m]').forEach(function (b) { b.onclick = function () { RP.Audio.init(); Run.open(b.getAttribute('data-m')); }; });
    list.querySelectorAll('[data-f]').forEach(function (b) { b.onclick = function () { RP.Audio.init(); Run.open(b.getAttribute('data-f'), 0, null, true); }; });
  }
  function toTitle(on) { RP.Audio.alarm(false); sound(); forget(); if (!on && Run.swap()) return; clearWorld(); menuScene(); tally(); showScreen('title'); }   // (on: only passing through)
  function tally() { var e = $('titleTally'); e.hidden = !RP.Goals.total()[0]; e.textContent = RP.Goals.tally(); }
  function buildMenus() {
    listMissions(); tally();
    $('btnGoOn').onclick = function () { RP.Audio.init(); goOn(); }; offer();
    $('btnPlay').onclick = function () { RP.Audio.init(); listMissions(); showScreen('missions'); };
    $('btnFree').onclick = function () { RP.Audio.init(); Run.open('free'); };
    $('btnSettings').onclick = function () { RP.Audio.init(); openSettings('title'); };
    $('btnControls').onclick = function () { openControls('title'); };
    $('missionsBack').onclick = function () { showScreen('title'); };
    $('pResume').onclick = function () { pause(false); };
    $('pRestart').onclick = function () { Run.start(G.mission.id, Run.cp || 0); };
    $('pAgain').onclick = function () { var go = function () { Run.start(G.mission.id, 0); }; if (G.mission.def.job) go(); else ask('Start again from the beginning? Your progress in this mission will be lost.', 'Restart mission', go, this); };
    $('pNo').onclick = function () { ask(); };
    $('pSettings').onclick = function () { openSettings('pause'); };
    $('pMap').onclick = function () { openMap('pause'); }; $('mapBack').onclick = function () { pause(mapFrom === 'pause'); };
    $('pControls').onclick = function () { openControls('pause'); };
    $('pQuit').onclick = function () { ask('Quit to the title? Your progress in this mission will be lost.', 'Quit to title', function () { G.running = false; G.paused = true; toTitle(); }, this); };
    $('resMenu').onclick = function () { G.running = false; toTitle(); };
    $('noteOk').onclick = function () { try { localStorage.setItem('blacktie:note', '1'); } catch (e) {} showScreen('title'); };
    if (RP.touch) { $('tPause').addEventListener('click', function () { pause(true); }); $('tMap').addEventListener('click', function () { openMap(null); }); }
    $('setBack').onclick = function () { if (qWant && qWant !== R.qname) { R.setQuality(qWant); return; } if (qWant) RP.settings.quality = qWant; RP.saveSettings(); showScreen(setFrom); };
  }
  // the controls of the device in hand first, the others a tab away
  function openControls(from) {
    showTab(RP.touch && RP.In.lastDevice !== 'pad' ? 'touch' : RP.In.lastDevice === 'pad' ? 'pad' : 'keys');
    $('ctlBack').onclick = function () { showScreen(from); }; showScreen('controls');
  }
  function showTab(k) {
    document.querySelectorAll('#ctlTabs .btn').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-c') === k); b.onclick = function () { showTab(b.getAttribute('data-c')); }; });
    document.querySelectorAll('.ctl').forEach(function (c) { c.hidden = c.getAttribute('data-c') !== k; });
    document.querySelectorAll('.ctl [data-ic]').forEach(function (s) { if (!s.firstChild) s.innerHTML = RP.HUD.icon(s.getAttribute('data-ic')); });
  }
  var setFrom = 'title', qWant = null;
  var AA_NOTE = {
    assistFull: 'Aiming at a guard locks on and follows them. Look away to let go; flick to switch to the next one.',
    assistPartial: 'Aiming at a guard brings the crosshair onto them, then the view is all yours.',
    freeAssist: 'Never moves your view to a guard when you aim. It only steadies the last bit of the way onto them.',
    free: 'No help at all: every shot goes exactly where you point.'
  };
  function aaNote() { $('aaNote').textContent = RP.t(AA_NOTE[RP.settings.targeting] || ''); }
  function openSettings(from) {
    setFrom = from; qWant = null; showScreen('settings');
    var S = RP.settings, f = $('setForm');
    f.quality.value = R.slow() ? 'low' : R.qname; f.targeting.value = S.targeting; aaNote(); f.difficulty.value = S.difficulty;
    f.sens.value = S.sens; f.volume.value = S.volume; f.music.value = S.music; f.invertY.checked = S.invertY; f.blood.checked = S.blood; f.camShake.checked = S.camShake; f.vibrate.checked = S.vibrate !== false; f.fov.value = S.fov || 0; f.aimSens.value = S.aimSens || 1; f.subtitles.checked = S.subtitles !== false;
    f.onchange = function (e) {
      var t = e.target;
      if (t.name === 'quality') { qWant = t.value; $('qNote').hidden = qWant === R.qname; return; }   // applied by Done (the page reloads)
      if (t.type === 'checkbox') S[t.name] = t.checked; else if (t.type === 'range') S[t.name] = parseFloat(t.value); else S[t.name] = t.value;
      if (t.name === 'targeting') aaNote();
      if (t.name === 'volume') RP.Audio.setVolume(S.volume);
      if (t.name === 'music') RP.Music.setVolume();
      RP.saveSettings();
    };
  }

  // the title screen shows a slow drift over the town
  var menuT = 0;
  function menuScene() { R.setAtmos('golden'); G.night = false; RP.Lamps.set(false); }
  function menuCamera(dt) {
    menuT += dt * 0.04;
    var a = menuT, c = R.camera;
    c.position.set(Math.sin(a) * 60 + 10, 34 + Math.sin(a * 0.7) * 6, 95 + Math.cos(a) * 20);
    c.fov = 50; c.updateProjectionMatrix(); c.lookAt(0, 10, -20);
    R.followSun(new T.Vector3(0, 8, -10));
  }

  // ------------------------------------------------------------------ loop
  var acc = 0, last = 0, STEP = TU.step;
  function frame(now) {
    requestAnimationFrame(frame);
    var ms = now - last, dt = Math.min(0.1, ms / 1000 || 0.016); last = now;
    if (!RP.test) RP.watch(ms);
    if (document.hidden || (RP.test && !RP.live)) return;
    tick(dt);
  }
  RP.watch = function (ms) {   // (the tests call it with made-up frame times)
    if (R.watch(ms, G.running && !G.paused && !G.over && !RP.Cine.on && !document.hidden && !curScreen())) RP.emit('sub', 'The game is slow on this computer. At the next start or retry the graphics go to Low. You can change that in Settings.', 8, true);
  };
  function tick(dt) {
    if (Run.due) { var due = Run.due; Run.due = null; due(); }
    RP.In.update(dt);
    RP.In.edges();
    menuPad(dt);
    var p = G.player, film = RP.Cine.on && RP.Cine.frame(dt);   // (a film: the game itself stands still)
    if (film) acc = 0;
    else if (G.running && p) {
      if (RP.In.take('pause')) { var sc = curScreen(); if (G.paused && sc && (sc.id === 'settings' || sc.id === 'controls' || sc.id === 'map' || asked)) goBack(); else pause(!G.paused); }   // (Esc in Settings goes back to the pause menu, not into the fight; and from its question to its menu)
      if (RP.In.take('map')) { var on = curScreen(); if (!on) openMap(null); else if (on.id === 'map') goBack(); else if (on.id === 'pause') openMap('pause'); }
      if (!G.paused) {
        // V: first person on and off (taken here, once per press: by the time the camera updates, the presses of
        // this frame have been handed to the simulation and cleared)
        if (RP.In.take('camera')) { RP.Cam.fp = !RP.Cam.fp; RP.settings.firstPerson = RP.Cam.fp; }
        RP.HUD.stepWheel(p, dt);
        var sdt = dt * G.scale;
        if (G.hitstop > 0) { G.hitstop -= dt; sdt *= 0.05; }
        acc += sdt; var n = 0;
        while (acc >= STEP && n < 6) { keepPrev(); simStep(STEP); RP.In.clearEdges(); acc -= STEP; n++; }   // (a press is for one step only: a slow machine runs several a frame, and Sneak would go on and off again)
        if (n >= 6) acc = 0;
        blend(acc / STEP);
        RP.Cam.update(dt, p);
        RP.Player.frame(p, sdt);
        RP.AI.frame(sdt); RP.Heli.frame(sdt); RP.Lamps.frame(); RP.Aboard.frame(sdt); RP.Marks.frame(sdt); RP.Map.watch(sdt);
        RP.FX.update(sdt);
        RP.HUD.update(dt, p);
        RP.Audio.frame(dt, p, R.camera);
        RP.Music.update(dt);
      }
      R.followSun(p.pos);
    } else if (!G.running) {
      menuCamera(dt); RP.FX.update(dt); RP.HUD.warmIcons();
      RP.W.navWarm(8);   // the path grid's edge checks (about a second of work in all) are done here, behind the title, not during play
    }
    if (!G.running || G.paused || film) RP.In.clearEdges();
    RP.windU.value += dt;
    var clock = film ? RP.Cine.clock() : G.time + (G.running ? 0 : performance.now() / 1000); RP.Sea.update(clock, R.camera); RP.Cars.stream(R.camera.position, clock);
    if (!RP._noDraw) R.draw(dt);
    perf(dt);
  }
  // The simulation moves in fixed 60 Hz steps but frames come when the screen asks for them, so drawing the newest
  // step's positions makes motion stutter (badly on 120 and 144 Hz screens, where most frames would show no movement
  // at all). Instead each frame draws everybody part-way between the last two steps: keepPrev remembers where they
  // were before a step, blend sets e.rpos / e.ryaw (people) and places the vehicles for this frame. Gameplay reads
  // pos; only what is drawn (models, the camera's pivot, contact shadows) reads rpos.
  function keepPrev() {
    var E = G.ents, V = RP.Vehicles.list, i, e;
    for (i = 0; i < E.length; i++) { e = E[i]; if (!e.pos) continue; if (!e.ppos) { e.ppos = e.pos.clone(); e.rpos = e.pos.clone(); } else e.ppos.copy(e.pos); e.pyaw = e.yaw || 0; }
    for (i = 0; i < V.length; i++) { e = V[i]; if (!e.ppos) { e.ppos = e.pos.clone(); e.rpos = e.pos.clone(); } else e.ppos.copy(e.pos); e.pyaw = e.yaw || 0; e.ppitch = e.pitch || 0; e.proll = e.roll || 0; }
    RP.Rag.keep();
    // things in flight (grenades, rockets) and the helicopter
    var PJ = RP.Combat.projs;
    for (i = 0; i < PJ.length; i++) { e = PJ[i]; if (e.pp) e.pp.copy(e.p); else e.pp = e.p.clone(); }
    RP.Heli.keep();
  }
  function blend(a) {
    var E = G.ents, V = RP.Vehicles.list, i, e;
    for (i = 0; i < E.length; i++) {
      e = E[i]; if (!e.pos) continue;
      if (!e.ppos) { e.ppos = e.pos.clone(); e.rpos = e.pos.clone(); e.pyaw = e.yaw || 0; }
      // more than 2 m in one step is a jump cut (a checkpoint, a seat, getting up from a fall): nothing slides there
      if (e.ppos.distanceToSquared(e.pos) > 4) { e.rpos.copy(e.pos); e.ryaw = e.yaw || 0; }
      else { e.rpos.lerpVectors(e.ppos, e.pos, a); e.ryaw = e.pyaw + M.wrap((e.yaw || 0) - e.pyaw) * a; }
    }
    for (i = 0; i < V.length; i++) {
      e = V[i]; if (!e.g) continue;
      if (!e.ppos) { e.ppos = e.pos.clone(); e.rpos = e.pos.clone(); e.pyaw = e.yaw || 0; e.ppitch = e.pitch || 0; e.proll = e.roll || 0; }
      if (e.ppos.distanceToSquared(e.pos) > 9) { e.rpos.copy(e.pos); e.ryaw = e.yaw || 0; e.rpitch = e.pitch || 0; e.rroll = e.roll || 0; }
      else { e.rpos.lerpVectors(e.ppos, e.pos, a); e.ryaw = e.pyaw + M.wrap((e.yaw || 0) - e.pyaw) * a; e.rpitch = e.ppitch + ((e.pitch || 0) - e.ppitch) * a; e.rroll = e.proll + ((e.roll || 0) - e.proll) * a; }
      e.g.position.copy(e.rpos); e.g.rotation.set(e.rpitch, e.ryaw, e.rroll, 'YXZ'); RP.Vehicles.lay(e);
      if (e.driver || e.traffic || e.crew || e.men) { e.g.updateMatrixWorld(true); if (e.traffic && RP.Traffic.reseat) RP.Traffic.reseat(e); }   // hands reach for the wheel where it is drawn
    }
    RP.Rag.blend(a);
    var PJ = RP.Combat.projs;
    for (i = 0; i < PJ.length; i++) { e = PJ[i]; if (e.pp && e.m && !e.stuck && e.pp.distanceToSquared(e.p) < 9) e.m.position.lerpVectors(e.pp, e.p, a); }
    RP.Heli.blend(a);
  }
  RP.blend = blend; RP.keepPrev = keepPrev;
  function simStep(dt) {
    G.time += dt;
    runLater();
    RP.Player.step(G.player, dt);
    RP.AI.step(dt);
    RP.AI.stepCivs(dt);
    RP.Combat.step(dt);
    RP.Rag.update(dt);
    RP.Alert.step(dt);
    if (RP.Goals) RP.Goals.step(dt);
    stepMission(dt);
  }
  // frame-time readout (?fps) and the numbers the tests read
  var pf = { n: 0, t: 0, worst: 0 };
  function perf(dt) {
    pf.n++; pf.t += dt; pf.worst = Math.max(pf.worst, dt);
    if (pf.t > 1) { RP.perf = { fps: pf.n / pf.t, worst: pf.worst * 1000, calls: R.stats.calls, tris: R.stats.tris }; if ($('fps')) $('fps').textContent = Math.round(RP.perf.fps) + ' fps · ' + R.stats.calls + ' calls · ' + Math.round(R.stats.tris / 1000) + 'k tris'; pf = { n: 0, t: 0, worst: 0 }; }
  }

  // ------------------------------------------------------------------ boot
  function boot() {
    var canvas = $('view'), L = window.LoadScreen;   // (its first stage, the download, is measured by the loading screen itself)
    try {
      R.init(canvas);
    } catch (e) { L.fail('This device could not start 3D graphics (WebGL).'); return; }
    // the graphics are gone (R.watchLoss): the game waits. If they don't come back by themselves within a few seconds of somebody looking, only a reload helps
    var gone = 0;
    R.watchLoss(canvas, function (lost) {
      clearInterval(gone); if (!lost) { if ($('glost').classList.contains('on')) $('glost').classList.remove('on'); return; }
      if (!G.paused) pause(true);
      var t = 0; gone = setInterval(function () { if (document.hidden || (t += 0.5) < 6) return; clearInterval(gone); $('glost').classList.add('on'); try { $('glostGo').focus({ preventScroll: true }); } catch (e) {} }, 500);
    });
    $('glostGo').onclick = function () { location.reload(); };
    RP.buildTextures();
    RP.In.init(canvas);
    RP.HUD.init();
    buildMenus();
    if (/[?&]fps\b/.test(location.search)) $('fps').hidden = false;
    Promise.all([RP.Chars.load(), RP.Scans.load(), RP.Flora.load(), RP.Sky.load(), RP.Rocks.load()]).then(function () {
      if (!RP.test) RP.Audio.load();                       // behind everything that has to be there first
      L.step('Building the coast');
      return L.painted();
    }).then(function () {
      var t0 = performance.now();
      var map = RP.maps.list.amalfi.build();
      RP.Sea.build(map.seaBed, map.reef);
      RP.Cars.finish();
      RP.FX.init();
      RP.buildMs = performance.now() - t0;
      L.step('Setting the scene');
      return L.painted();
    }).then(function () {
      menuScene(); swapped();
      R.warm();
      var seen = false; try { seen = localStorage.getItem('blacktie:note') === '1'; } catch (e) {}
      showScreen(seen || RP.test ? 'title' : 'note');
      requestAnimationFrame(frame);
      window.__ready = true; L.done();
      RP.Chars.loadLate().then(function () { window.__late = true; });
    }).catch(function (e) {
      console.error(e);
      L.fail('Part of the game did not arrive. Check your connection, then try again.');
    });
  }
  window.addEventListener('pointerdown', function () { RP.Audio.init(); }, { once: false });
  window.addEventListener('keydown', function () { RP.Audio.init(); }, { once: true });

  // ------------------------------------------------------------------ test hook
  if (RP.test) {
    var held = {};
    window.__RP__ = {
      start: function (id, step) { Run.start(id, step); return true; },
      step: function (n, dt) { dt = dt || 1 / 60; for (var i = 0; i < (n || 1); i++) { for (var k in held) RP._fake[k] = held[k]; tick(dt); } return this.state(); },
      sim: function (n) { RP._noDraw = true; try { this.step(n); } finally { RP._noDraw = false; } this.step(1); return this.state(); },
      press: function (a, on) { held[a] = on; RP._fake = RP._fake || {}; RP._fake[a] = on; },
      move: function (x, y) { RP._fakeMove = { x: x, y: y }; },
      look: function (dx, dy) { RP.In.mouseDX += dx; RP.In.mouseDY += dy; },
      state: function () {
        var p = G.player; if (!p) return { running: false };
        return { state: p.state, pos: [+p.pos.x.toFixed(2), +p.pos.y.toFixed(2), +p.pos.z.toFixed(2)], yaw: +p.yaw.toFixed(2), speed: +p.speed.toFixed(2), hp: Math.round(p.hp), armour: Math.round(p.armour),
          weapon: p.cur, mag: p.inv[p.cur].mag, reserve: p.inv[p.cur].reserve, aiming: p.aiming, stealth: p.stealth, cover: p.cover ? { low: p.cover.low, edge: p.cover.edge, peek: +p.cover.peek.toFixed(2) } : null,
          alert: RP.Alert.level, guards: G.guards.filter(function (g) { return g.alive; }).length, guardStates: G.guards.map(function (g) { return g.state; }).join(','), step: G.mission && G.mission.step, over: G.over, time: +G.time.toFixed(2),
          perf: RP.perf, calls: R.stats.calls, tris: R.stats.tris, kills: p.kills };
      },
      G: G, RP: RP
    };
    // fake input injection for tests
    var origUpdate = RP.In.update;
    RP.In.update = function (dt) {
      origUpdate(dt);
      var f = RP._fake || {};
      // keep "pressed" edges working: merge into the action state
      for (var k in f) if (f[k]) RP.In.now[k] = true;
      if (RP._fakeMove) { RP.In.move.x = RP._fakeMove.x; RP.In.move.y = RP._fakeMove.y; }
    };
  }
  window.addEventListener('load', boot);
})();
