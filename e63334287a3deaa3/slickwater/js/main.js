/*
 * Starts the game and runs it (RP.Game): the loop, the title, jumping between places, the menus.
 *
 * Loop: a fixed 60 Hz simulation (at most 6 steps a frame; the rest is dropped so a stall never snowballs), then one picture with the
 * camera, animation, effects and HUD. Everything that happens in the city is a system (js/sys.js); this file only calls them in order.
 * The files that came from Agent 00X and haven't become systems yet are wrapped at the bottom (`adapt`): when a part registers a system
 * of the same name ('player', 'people', 'cars', 'fights', 'use', 'hud', 'map', 'sound'), the wrapper here steps aside.
 *
 *   RP.Game.play(how)        'new' | 'load': from the title into the city
 *   RP.Game.go(place, o)     to another place, with the picture dark while the streets there come in. place: { x, z, y, yaw } or an
 *                            RP.PLACES id; o: { car: bring the car along, fresh: start everything anew, then: fn }. Returns a Promise
 *   RP.Game.lost(why, def)   the 'Try again' screen of a mission · RP.Game.pause(on) · RP.Game.title() · RP.Game.keep() saves where you are
 *   RP.after(seconds, fn)    a moment later, on the game's own clock (it waits while the game is paused; a new game forgets it)
 *   RP.G.running, .paused, .loading
 *
 * ?test gives window.__RP__ for scripted tests: await start(how), await go(x, z, yaw), step(n), sim(n), press(action, on), look(dx, dy), state().
 */
(function () {
  'use strict';
  var T = THREE, M = RP.M, W = RP.W, TU = RP.TUNING, G = RP.G, R = RP.R, S = RP.sys, Game = RP.Game = {};
  var $ = function (id) { return document.getElementById(id); };
  G.ents = []; G.guards = []; G.civilians = []; G.running = false; G.paused = true; G.loading = false; G.over = false;
  var focus = G.focus = { x: 0, y: 0, z: 0, vx: 0, vz: 0 };

  // ------------------------------------------------------------------ a moment later
  var later = [];
  RP.after = function (sec, fn) { later.push({ t: G.time + sec, fn: fn }); };
  function runLater() { for (var i = 0; i < later.length; i++) if (later[i].t <= G.time) { var f = later[i].fn; later.splice(i--, 1); f(); } }

  // ------------------------------------------------------------------ where you are, in the save
  var YOU = { who: 'jonah', x: null, z: null, y: 0, yaw: 0, hp: 100, armour: 0, h: 12.5, kit: null }, FIRST = { corsa: 45 };
  function you() { return RP.part('you', YOU); }
  Game.keep = function () {
    var p = G.player, y = you(), k; if (!p || !p.alive || G.over) return; y.who = p.who; y.x = Math.round(p.pos.x * 10) / 10; y.y = Math.round(p.pos.y * 10) / 10; y.z = Math.round(p.pos.z * 10) / 10; y.yaw = Math.round(p.yaw * 100) / 100; y.hp = Math.round(p.hp); y.armour = Math.round(p.armour); y.h = Math.round(RP.Clock.h * 100) / 100;
    y.kit = { cur: p.cur, inv: {} }; for (k in p.inv) y.kit.inv[k] = [p.inv[k].mag, p.inv[k].reserve, p.inv[k].mods || 0]; RP.writeSave();
  };
  var keepT = 0;

  // ------------------------------------------------------------------ the city that is there, and getting to another part of it
  function here(x, z) { return RP.City.nearMissing === 0 && RP.Collide.ready(x, z) && (!RP.Rooms || RP.Rooms.settled(x, z)); }
  function sleep(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
  function dark(on) { var f = $('fade'); f.classList.toggle('on', on); f.classList.remove('slow'); clearTimeout(dark.t); if (on) dark.t = setTimeout(function () { f.classList.add('slow'); }, 1400); }
  function look(x, y, z) { focus.x = x; focus.y = y; focus.z = z; focus.vx = focus.vz = 0; }
  // waits until the streets round there are in (the loop goes on turning meanwhile; tests turn it themselves)
  function wait(x, z) {
    var t0 = performance.now(), n = 0; return new Promise(function (ok) { (function again() { if (RP.test && !RP.live) tick(1 / 60, true); if (++n > 3 && here(x, z) || performance.now() - t0 > 40000) return ok(); setTimeout(again, RP.test ? 8 : 30); })(); });
  }
  Game.go = function (at, o) {
    o = o || {}; if (typeof at === 'string') at = RP.PLACES[at]; var d = at.door, x = d ? d[0] : at.x, z = d ? d[1] : at.z, yaw = d ? d[2] : at.yaw || 0, y = at.y || 0, p = G.player, v = p && p.vehicle;
    G.loading = true; dark(true); RP.HUD && RP.In.reset();
    return sleep(RP.test ? 0 : 380).then(function () {
      if (o.fresh) begin({ x: x, y: y, z: z, yaw: yaw }, 'retry'); look(x, y, z); return wait(x, z);
    }).then(function () {
      p = G.player; y = W.ground(x, z, (at.y == null ? 0 : at.y) + 1.6).y; if (o.car && v && !o.fresh) { v.pos.set(x, y, z); v.yaw = yaw; v.v = 0; if (v.vel && v.vel.set) v.vel.set(0, 0, 0); v.ppos = null; } else if (p && p.vehicle) RP.Vehicles.exit(p);
      if (p) { p.pos.set(x, y, z); p.vel.set(0, 0, 0); p.yaw = yaw; p.ppos = null; p.onGround = true; p.fallStart = y; p.graceT = G.time + 3; RP.Cam.reset(p); } W.navStale = true;
      G.over = false; if (o.then) o.then(p); G.loading = false; acc = 0; if (RP.test && !RP.live) tick(1 / 60); dark(false); return p;
    });
  };

  // ------------------------------------------------------------------ a game begins
  function clearWorld() {
    S.run('clear'); later.length = 0; G.ents.forEach(function (e) { if (e.actor) e.actor.dispose(); }); G.ents = []; G.guards = []; G.civilians = []; G.player = null; G.objPos = null; G.mission = null; R.hurt = R.low = 0; RP.Use.clear(); RP.Marks.clear();
  }
  // everything new round the player: a fresh player at a place, and every system told so
  function begin(at, how) {
    var y = you(), old = G.player, who = old ? old.who : y.who; clearWorld(); G.scale = 1; G.hitstop = 0; G.over = false; RP.HUD.reset(); RP.In.reset();
    var p = RP.Player.create({ x: at.x, y: at.y || 0, z: at.z, yaw: at.yaw || 0 }, y.kit ? {} : FIRST); if (!p.who) p.who = who; if (!('car' in p)) Object.defineProperty(p, 'car', { get: function () { return p.vehicle || null; } });
    if (y.kit) { for (var id in y.kit.inv) { var k = y.kit.inv[id]; RP.Player.give(p, id, 0); if (p.inv[id]) { p.inv[id].mag = +k[0] || 0; p.inv[id].reserve = +k[1] || 0; if (k[2]) p.inv[id].mods = k[2]; } } if (p.inv[y.kit.cur]) RP.Player.equip(p, y.kit.cur, true); }
    p.armour = M.clamp(+y.armour || 0, 0, TU.maxArmour); RP.Cam.reset(p); G.running = true; G.paused = false; S.run('start', how); return p;
  }
  Game.play = function (how) {
    RP.Audio.init(); var y = you(), first = RP.missions.order[0], go; if (how === 'new') { if (saved()) RP.save.cash = 0; ['x', 'z'].forEach(function (k) { y[k] = null; }); y.kit = null; y.hp = 100; y.armour = 0; y.who = 'jonah'; RP.save.story = null; RP.part('story', { done: {}, cur: null }); y.h = 12.5; }
    var at = y.x == null ? RP.PLACES[first && RP.missions.list[first].at] || RP.PLACES.garage : { x: y.x, y: y.y, z: y.z, yaw: y.yaw }, cur = (RP.save.story || {}).cur; if (cur && !RP.missions.list[cur.id]) cur = null; go = cur || y.x == null && first && { id: first, step: 0 };
    RP.Clock.set(y.h); showScreen(null); $('hud').hidden = false; G.running = true; G.paused = false; if (!RP.test) lockPointer(); RP.Run.fresh();
    return Game.go(at, { fresh: true, then: function (p) { if (how === 'load') p.hp = M.clamp(+y.hp || 100, 40, TU.maxHealth); if (!warmed) { warmed = true; R.warm(); } sound(); if (go) RP.Run.start(go.id, go.step || 0); else RP.emit('alert', RP.Alert.level); } });
  };
  var warmed = false;
  Game.title = function () { G.running = false; G.paused = true; G.loading = false; dark(false); clearWorld(); sound(); titlePlace(); offer(); showScreen('title'); unlockPointer(); };

  // ------------------------------------------------------------------ knocked out
  // in a mission: try again from its last checkpoint. Otherwise you wake up outside the nearest hospital, a little poorer
  var CARE = [[1690, 1935], [1870, -1580], [-420, -210], [30, 2660], [1130, 5520], [3420, 5530], [2700, -1150], [3560, 2650]];   // (near where the city's hospitals are)
  RP.on('playerDead', function () { if (RP.Run.cur) RP.Run.fail('You were knocked out'); else RP.after(2.6, wasted); });
  function wasted() {
    var p = G.player, b = null, bd = 1e9; CARE.forEach(function (c) { var d = Math.hypot(c[0] - p.pos.x, c[1] - p.pos.z); if (d < bd) { bd = d; b = c; } });
    var s = RP.Roads.snap(b[0], b[1]) || { x: b[0], z: b[1], yaw: 0, e: null }, bill = Math.min(500, Math.round(RP.Cash.n * 0.1 / 10) * 10), o = {}; if (s.e) RP.Roads.at(s.e, s.s, s.e.wr + 1.6, o); else o = s;
    keepKit(p); Game.go({ x: o.x, z: o.z, y: o.y, yaw: o.yaw }, { fresh: true, then: function () { if (bill) RP.Cash.add(-bill, 'hospital'); RP.HUD.card('Knocked out', 'They patched you up', bill ? RP.t('It cost you ${n}', { n: bill }) : '', 5); RP.emit('wasted'); } });
  }
  function keepKit(p) { var y = you(); y.kit = { cur: p.cur, inv: {} }; for (var k in p.inv) y.kit.inv[k] = [p.inv[k].mag, p.inv[k].reserve, p.inv[k].mods || 0]; y.armour = 0; }

  Game.lost = function (why, def) {
    G.paused = true; sound(); $('resTitle').textContent = RP.t(def.kind === 'heist' ? 'Heist failed' : 'Job failed'); $('resName').textContent = RP.t(why); $('resRows').innerHTML = ''; var tips = def.tips; if (tips) { var e = document.createElement('p'); e.className = 'tip'; e.textContent = RP.t(tips[lostN++ % tips.length]); $('resRows').appendChild(e); }
    $('resRetry').onclick = function () { showScreen(null); G.paused = false; if (!RP.test) lockPointer(); RP.Run.retry(); }; $('resNext').onclick = leave; showScreen('results'); unlockPointer();
  };
  var lostN = 0;
  function leave() { var p = G.player, dead = !p || !p.alive; showScreen(null); G.paused = false; if (!RP.test) lockPointer(); RP.Run.quit(); if (dead) wasted(); sound(); }

  // ------------------------------------------------------------------ screens
  function showScreen(id) {
    document.querySelectorAll('.screen').forEach(function (s) { s.hidden = s.id !== id; }); document.body.classList.toggle('inmenu', !!id); $('hud').hidden = !!id && id !== 'pause'; if (RP.touch) $('touch').hidden = !!id;
    // every screen opens with a control focused (keyboard and gamepad start from it); the game itself has none
    if (id) focusFirst(id); else if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  }
  RP.showScreen = showScreen;
  // ---- menus without a mouse: arrows, the d-pad or the left stick move between a screen's controls, Enter or A presses, Esc or B goes
  // back, left and right change a setting
  function curScreen() { return document.querySelector('.screen:not([hidden])'); }
  function focusables(scr) { return Array.prototype.filter.call(scr.querySelectorAll('button, a.btn, select, input'), function (el) { return !el.hidden && el.offsetParent !== null; }); }
  function focusFirst(id) { var scr = $(id), el = scr && (scr.querySelector('.btn.primary:not([hidden]), .mcard') || focusables(scr)[0]); if (el) try { el.focus({ preventScroll: true }); } catch (e) {} }
  function moveFocus(d) { var scr = curScreen(); if (!scr) return; var L = focusables(scr), i = L.indexOf(document.activeElement); i = i < 0 ? (d > 0 ? 0 : L.length - 1) : (i + d + L.length) % L.length; if (L[i]) { L[i].focus(); if (L[i].scrollIntoView) L[i].scrollIntoView({ block: 'nearest' }); } }
  function adjust(d) {   // left / right on a setting; false if the focused control is not one
    var el = document.activeElement; if (!el) return false;
    if (el.tagName === 'SELECT') { var n = M.clamp(el.selectedIndex + d, 0, el.options.length - 1); if (n !== el.selectedIndex) { el.selectedIndex = n; el.dispatchEvent(new Event('change', { bubbles: true })); } return true; }
    if (el.type === 'range') { if (d > 0) el.stepUp(); else el.stepDown(); el.dispatchEvent(new Event('change', { bubbles: true })); return true; } return false;
  }
  function goBack() { var scr = curScreen(), b = scr && scr.querySelector('#lockerDone, #missionsBack, #setBack, #ctlBack, #mapBack, #pResume, #noteOk'); if (b) b.click(); }
  var mp = { dir: '', t: 0, a: false, b: false };
  function menuPad(dt) {
    if (!curScreen() || !navigator.getGamepads) return; var pads = navigator.getGamepads(), gp = null, i; for (i = 0; i < pads.length; i++) if (pads[i] && pads[i].connected) { gp = pads[i]; break; } if (!gp) return;
    var B = function (n) { return !!(gp.buttons[n] && gp.buttons[n].pressed); }, ax = gp.axes[0] || 0, ay = gp.axes[1] || 0, dir = B(12) || ay < -0.6 ? 'u' : B(13) || ay > 0.6 ? 'd' : B(14) || ax < -0.6 ? 'l' : B(15) || ax > 0.6 ? 'r' : '', go = false;
    if (dir !== mp.dir) { mp.dir = dir; mp.t = 0.38; go = !!dir; } else if (dir) { mp.t -= dt; if (mp.t <= 0) { mp.t = 0.13; go = true; } }
    if (go) { document.body.classList.add('padnav'); if (dir === 'u') moveFocus(-1); else if (dir === 'd') moveFocus(1); else if (!adjust(dir === 'r' ? 1 : -1)) moveFocus(dir === 'r' ? 1 : -1); }
    var a = B(0), b = B(1); if (a && !mp.a && document.activeElement && document.activeElement !== document.body) { document.body.classList.add('padnav'); document.activeElement.click(); } if (b && !mp.b) goBack(); mp.a = a; mp.b = b;
  }
  window.addEventListener('keydown', function (e) {
    if (!curScreen() || e.defaultPrevented) return; var el = document.activeElement, plain = !el || el === document.body || el.tagName === 'BUTTON' || el.tagName === 'A';
    if (e.code === 'ArrowDown' || (plain && e.code === 'ArrowRight')) { moveFocus(1); e.preventDefault(); } else if (e.code === 'ArrowUp' || (plain && e.code === 'ArrowLeft')) { moveFocus(-1); e.preventDefault(); } else if (e.code === 'Escape' && !G.running) goBack();
  });
  window.addEventListener('mousemove', function () { document.body.classList.remove('padnav'); });
  // one size rule for the HUD and the weapon wheel: drawn for a 900 px tall window, larger on taller ones
  function uiScale() { RP.uiScale = RP.touch ? 1 : M.clamp(window.innerHeight / 900, 1, 1.6); document.documentElement.style.setProperty('--ui', RP.uiScale.toFixed(3)); }
  uiScale(); window.addEventListener('resize', uiScale);
  function lockPointer() { if (!RP.touch && $('view').requestPointerLock) try { var q = $('view').requestPointerLock(); if (q && q.catch) q.catch(function () {}); } catch (e) {} }
  function unlockPointer() { if (document.pointerLockElement) document.exitPointerLock(); }
  function sound() { RP.Audio.hold(document.hidden || !G.running || G.paused); }
  document.addEventListener('visibilitychange', function () { sound(); if (document.hidden && G.running && !G.paused && !G.loading && !RP.test) pause(true); });
  function pause(on) {
    if (!G.running || G.over || G.loading) return; G.paused = on; sound(); if (RP.HUD.wheelOn) RP.HUD.closeWheel(false); if (on) { pauseText(); Game.keep(); } showScreen(on ? 'pause' : null); if (on) unlockPointer(); else lockPointer();
  }
  Game.pause = pause;
  // the full map: the game waits behind it, and Close goes back to where it was opened from
  var mapFrom = null;
  function openMap(from) { if (!G.running || G.over || G.loading) return; mapFrom = from; G.paused = true; sound(); if (RP.HUD.wheelOn) RP.HUD.closeWheel(false); showScreen('map'); unlockPointer(); RP.Map.open(); }
  function pauseText() { var o = RP.HUD.obj || {}, m = RP.Run.cur; $('pObj').textContent = o.text ? RP.again(o.text) : RP.Roads.corner(focus.x, focus.z); $('pHint').textContent = RP.again(o.sub || ''); $('pRestart').hidden = $('pLeave').hidden = !m; }
  RP.on('wantPause', function () { pause(true); });
  // the EN | ES switch: lang.js turns the page's own text over; what was put together here is made again
  document.addEventListener('backroom:lang', function () { offer(); listJobs(); if (G.running) pauseText(); });
  function saved() { return you().x != null; }
  function offer() { var on = saved(); $('btnGoOn').hidden = !on; $('btnPlay').classList.toggle('primary', !on); $('btnPlay').textContent = RP.t('New game'); sure = false; }
  var sure = false;
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function mmss(s) { s = Math.round(s); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
  // the jobs that have been done, to play again, and the one that waits
  function listJobs() {
    var done = (RP.save.story || {}).done || {}, L = RP.missions.list, ids = RP.missions.order.filter(function (id) { return done[id] || RP.Run.open(id); });
    $('missionList').innerHTML = ids.map(function (id) {
      var d = L[id], o = done[id], won = o ? (d.medals || []).filter(function (m) { return o.medals && o.medals[m.id]; }).length : 0;
      return '<button class="mcard" data-m="' + id + '"><span class="mnum">' + esc(d.kind === 'heist' ? RP.t('Heist') : d.kind === 'side' ? RP.t('Side job') : RP.t('Mission {n}', { n: d.num })) + '</span><b>' + esc(RP.t(d.title)) + '</b><p>' + esc(RP.t(d.blurb || '')) + '</p>' + (o ? '<span class="mdone">' + esc(RP.t('Completed') + ' · ' + RP.t('Best {v}', { v: mmss(o.best) }) + ((d.medals || []).length ? ' · ' + RP.t('{n} of {m} medals', { n: won, m: d.medals.length }) : '')) + '</span>' : '') + '</button>';
    }).join('') || '<p>' + esc(RP.t('Nothing yet. The first one finds you.')) + '</p>';
    $('missionList').querySelectorAll('[data-m]').forEach(function (b) { b.onclick = function () { var id = b.getAttribute('data-m'), at = RP.Run.place(L[id].at), run = function () { showScreen(null); G.paused = false; if (!RP.test) lockPointer(); Game.go(at, { fresh: true, then: function () { sound(); RP.Run.start(id, 0); } }); }; RP.Audio.init(); if (!G.running) { G.running = true; RP.Clock.set(you().h); } run(); }; });
  }
  function buildMenus() {
    offer(); listJobs();
    $('btnGoOn').onclick = function () { Game.play('load'); };
    $('btnPlay').onclick = function () { if (saved() && !sure) { sure = true; $('btnPlay').textContent = RP.t('Start over? Press again'); return; } Game.play('new'); };
    $('btnMissions').onclick = function () { listJobs(); showScreen('missions'); }; $('missionsBack').onclick = function () { showScreen('title'); };
    $('btnSettings').onclick = function () { RP.Audio.init(); openSettings('title'); }; $('btnControls').onclick = function () { openControls('title'); };
    $('pResume').onclick = function () { pause(false); }; $('pRestart').onclick = function () { showScreen(null); G.paused = false; lockPointer(); RP.Run.retry(); }; $('pLeave').onclick = leave;
    $('pSettings').onclick = function () { openSettings('pause'); }; $('pMap').onclick = function () { openMap('pause'); }; $('mapBack').onclick = function () { pause(mapFrom === 'pause'); }; $('pControls').onclick = function () { openControls('pause'); };
    $('pQuit').onclick = function () { Game.keep(); Game.title(); };
    $('noteOk').onclick = function () { try { localStorage.setItem('slickwater:note', '2'); } catch (e) {} showScreen('title'); };
    if (RP.touch) { $('tPause').addEventListener('click', function () { pause(true); }); $('tMap').addEventListener('click', function () { openMap(null); }); }
    $('setBack').onclick = function () { RP.saveSettings(); if (qWant && qWant !== R.qname) { if (G.running) Game.keep(); R.setQuality(qWant); return; } showScreen(setFrom); };
  }
  // the controls of the device in hand first, the others a tab away
  function openControls(from) { showTab(RP.touch && RP.In.lastDevice !== 'pad' ? 'touch' : RP.In.lastDevice === 'pad' ? 'pad' : 'keys'); $('ctlBack').onclick = function () { showScreen(from); }; showScreen('controls'); }
  function showTab(k) {
    document.querySelectorAll('#ctlTabs .btn').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-c') === k); b.onclick = function () { showTab(b.getAttribute('data-c')); }; });
    document.querySelectorAll('.ctl').forEach(function (c) { c.hidden = c.getAttribute('data-c') !== k; }); document.querySelectorAll('.ctl [data-ic]').forEach(function (s) { if (!s.firstChild) s.innerHTML = RP.HUD.icon(s.getAttribute('data-ic')); });
  }
  var setFrom = 'title', qWant = null;
  function openSettings(from) {
    setFrom = from; qWant = null; showScreen('settings'); var S = RP.settings, f = $('setForm'), i, el;
    for (i = 0; i < f.elements.length; i++) { el = f.elements[i]; if (!el.name) continue; var v = el.name === 'quality' ? R.qname : S[el.name]; if (el.type === 'checkbox') el.checked = !!v; else if (v != null) el.value = v; }
    f.onchange = function (e) {
      var t = e.target; if (!t.name) return; if (t.name === 'quality') { qWant = t.value; $('qNote').hidden = qWant === R.qname; return; }   // applied by Done (the page reloads)
      S[t.name] = t.type === 'checkbox' ? t.checked : t.type === 'range' ? parseFloat(t.value) : t.value; if (t.name === 'volume') RP.Audio.setVolume(S.volume); if (t.name === 'music' && RP.Music.setVolume) RP.Music.setVolume(); RP.saveSettings(); RP.emit('setting', t.name);
    };
  }

  // ------------------------------------------------------------------ the title: a slow look up Broadway
  var VIEW = { x: 2, y: 17, z: 78, tx: -14, ty: 27, tz: -150 }, menuT = 0;
  function titlePlace() { RP.Clock.set(18.6); look(VIEW.x, VIEW.y, VIEW.z); }
  function menuCamera(dt) {
    menuT += dt; var c = R.camera, a = menuT * 0.02; c.position.set(VIEW.x + Math.sin(a) * 9, VIEW.y + Math.sin(a * 0.7) * 5, VIEW.z + Math.cos(a) * 14); c.fov = 46; c.updateProjectionMatrix(); c.lookAt(VIEW.tx, VIEW.ty, VIEW.tz); c.updateMatrixWorld();
  }

  // ------------------------------------------------------------------ the loop
  var acc = 0, last = 0, STEP = TU.step;
  function loop(now) { requestAnimationFrame(loop); var dt = Math.min(0.1, (now - last) / 1000 || 0.016); last = now; if (document.hidden || (RP.test && !RP.live)) return; tick(dt); }
  function tick(dt) {
    var p, on, sdt = 0; RP.In.update(dt); RP.In.edges(); menuPad(dt); p = G.player; on = G.running && !!p;
    if (on && !G.loading) {
      if (RP.In.take('pause')) { var sc = curScreen(); if (G.paused && sc && sc.id !== 'pause') goBack(); else pause(!G.paused); }   // (Esc in Settings goes back to the pause menu, not into the street)
      if (RP.In.take('map')) { var s2 = curScreen(); if (!s2) openMap(null); else if (s2.id === 'map') goBack(); else if (s2.id === 'pause') openMap('pause'); }
    }
    if (on && !G.paused && !G.loading) {
      // V: first person on and off (taken here, once per press: by the time the camera updates, this frame's presses have gone to the simulation)
      if (RP.In.take('camera')) { RP.Cam.fp = !RP.Cam.fp; RP.settings.firstPerson = RP.Cam.fp; }
      RP.HUD.stepWheel(p); sdt = dt * G.scale; if (G.hitstop > 0) { G.hitstop -= dt; sdt *= 0.05; }
      acc += sdt; var n = 0; while (acc >= STEP && n < 6) { keepPrev(); simStep(STEP); acc -= STEP; n++; } if (n >= 6) acc = 0; if (n > 0) RP.In.clearEdges(); blend(acc / STEP);
      p = G.player; if (p && !G.loading) { var at = p.rpos || p.pos, v = p.vehicle; focus.x = at.x; focus.y = at.y; focus.z = at.z; focus.vx = v ? Math.sin(v.yaw) * (v.v || 0) : p.vel.x; focus.vz = v ? Math.cos(v.yaw) * (v.v || 0) : p.vel.z; RP.Cam.update(dt, p); }
      if ((keepT += dt) > 25 && !RP.Run.cur && p && p.alive && p.onGround && !p.vehicle && RP.Alert.level === 0) { keepT = 0; Game.keep(); }
    } else { RP.In.clearEdges(); if (!on) menuCamera(dt); }
    S.run('frame', dt, sdt, on);
    var c = R.camera.position; if (RP.Sky.dome) { RP.Sky.dome.position.copy(c); if (RP.Sky.dome.scale.x < 50) RP.Sky.dome.scale.setScalar(R.camera.far * 0.9); }
    R.followSun(on && p ? p.pos : c); if (!RP._noDraw) R.draw(dt); perf(dt);
  }
  // The simulation moves in fixed 60 Hz steps but pictures come when the screen asks for them, so drawing the newest step's positions
  // makes motion stutter. Instead each picture draws everybody part-way between the last two steps: keepPrev remembers where they were
  // before a step, blend sets e.rpos / e.ryaw (people) and places the vehicles. Gameplay reads pos; only what is drawn reads rpos.
  function keepPrev() {
    var E = G.ents, V = RP.Vehicles.list, i, e, PJ = RP.Combat.projs;
    for (i = 0; i < E.length; i++) { e = E[i]; if (!e.pos) continue; if (!e.ppos) { e.ppos = e.pos.clone(); e.rpos = e.pos.clone(); } else e.ppos.copy(e.pos); e.pyaw = e.yaw || 0; }
    for (i = 0; i < V.length; i++) { e = V[i]; if (!e.ppos) { e.ppos = e.pos.clone(); e.rpos = e.pos.clone(); } else e.ppos.copy(e.pos); e.pyaw = e.yaw || 0; e.ppitch = e.pitch || 0; e.proll = e.roll || 0; }
    RP.Rag.keep(); for (i = 0; i < PJ.length; i++) { e = PJ[i]; if (e.pp) e.pp.copy(e.p); else e.pp = e.p.clone(); }
  }
  function blend(a) {
    var E = G.ents, V = RP.Vehicles.list, i, e, PJ = RP.Combat.projs;
    for (i = 0; i < E.length; i++) {
      e = E[i]; if (!e.pos) continue; if (!e.ppos) { e.ppos = e.pos.clone(); e.rpos = e.pos.clone(); e.pyaw = e.yaw || 0; }
      // more than 2 m in one step is a jump cut (a checkpoint, a seat, getting up from a fall): nothing slides there
      if (e.ppos.distanceToSquared(e.pos) > 4) { e.rpos.copy(e.pos); e.ryaw = e.yaw || 0; } else { e.rpos.lerpVectors(e.ppos, e.pos, a); e.ryaw = e.pyaw + M.wrap((e.yaw || 0) - e.pyaw) * a; }
    }
    for (i = 0; i < V.length; i++) {
      e = V[i]; if (!e.g) continue; if (!e.ppos) { e.ppos = e.pos.clone(); e.rpos = e.pos.clone(); e.pyaw = e.yaw || 0; e.ppitch = e.pitch || 0; e.proll = e.roll || 0; }
      if (e.ppos.distanceToSquared(e.pos) > 9) { e.rpos.copy(e.pos); e.ryaw = e.yaw || 0; e.rpitch = e.pitch || 0; e.rroll = e.roll || 0; }
      else { e.rpos.lerpVectors(e.ppos, e.pos, a); e.ryaw = e.pyaw + M.wrap((e.yaw || 0) - e.pyaw) * a; e.rpitch = e.ppitch + ((e.pitch || 0) - e.ppitch) * a; e.rroll = e.proll + ((e.roll || 0) - e.proll) * a; }
      e.g.position.copy(e.rpos); e.g.rotation.set(e.rpitch, e.ryaw, e.rroll, 'YXZ'); if (e.driver || e.traffic) { e.g.updateMatrixWorld(true); if (e.traffic && RP.Traffic && RP.Traffic.reseat) RP.Traffic.reseat(e); }   // hands reach for the wheel where it is drawn
    }
    RP.Rag.blend(a); for (i = 0; i < PJ.length; i++) { e = PJ[i]; if (e.pp && e.m && !e.stuck && e.pp.distanceToSquared(e.p) < 9) e.m.position.lerpVectors(e.pp, e.p, a); }
  }
  RP.blend = blend;
  function simStep(dt) { G.time += dt; runLater(); RP.HUD.interact = null; if (G.player) S.run('step', dt); }
  // the numbers the tests and ?fps read
  var pf = { n: 0, t: 0, worst: 0 };
  function perf(dt) {
    pf.n++; pf.t += dt; pf.worst = Math.max(pf.worst, dt);
    if (pf.t > 1) { RP.perf = { fps: pf.n / pf.t, worst: pf.worst * 1000, calls: R.stats.calls, tris: R.stats.tris }; if (!$('fps').hidden) $('fps').textContent = Math.round(RP.perf.fps) + ' fps · ' + R.stats.calls + ' calls · ' + Math.round(R.stats.tris / 1000) + 'k tris · ' + S.cost(true); pf = { n: 0, t: 0, worst: 0 }; }
  }

  // ------------------------------------------------------------------ the files that came from Agent 00X, as systems, until their parts take them over
  function adapt() {
    function add(name, o) { if (!S.get(name)) S.add(name, o); }
    var P = function () { return G.player; }, was = null, hit = false;
    add('player', { order: 20, step: function (dt) { RP.Player.step(P(), dt); }, frame: function (dt, sdt, on) { if (on && sdt) RP.Player.frame(P(), sdt); } });
    add('people', { order: 21, load: function () { return RP.Chars.load(); }, init: function () { RP.Chars.loadLate().then(function () { window.__late = true; }); }, step: function (dt) { RP.AI.step(dt); RP.AI.stepCivs(dt); }, frame: function (dt, sdt, on) { if (on && sdt) RP.AI.frame(sdt); }, clear: function () { RP.Rag.list = []; } });
    add('cars', { order: 30, init: function () { if (RP.Cars.finish) RP.Cars.finish(); }, clear: function () { RP.Vehicles.clear(); was = null; },
      step: function (dt) { RP.Vehicles.update(dt); var v = P().vehicle || null; if (v !== was) { if (was) RP.emit('leave', was); if (v) { v.used = true; RP.emit('enter', v); } was = v; } },
      frame: function (dt) { var t = G.time + (G.running ? 0 : performance.now() / 1000); if (RP.Cars.stream) RP.Cars.stream(R.camera.position, t); } });
    add('fights', { order: 60, init: function () { RP.FX.init(); }, start: function () { RP.Alert.reset(true); }, clear: function () { RP.Items.clear(); RP.Combat.projs.forEach(function (q) { R.scene.remove(q.m); }); RP.Combat.projs = []; RP.Combat.noises = []; RP.FX.smokes = []; },
      step: function (dt) { RP.Combat.step(dt); RP.Rag.update(dt); RP.Alert.step(dt); RP.Items.update(dt); }, frame: function (dt, sdt, on) { if (!on) RP.FX.update(dt); else if (sdt) RP.FX.update(sdt); } });
    // E: what lies there first, then what can be done here (RP.Use); getting into a car is F, the player's own
    RP.on('interact', function () { hit = true; });
    add('use', { order: 75, step: function (dt) {
      var p = P(), h = hit || !!(p.vehicle && RP.In.pressed('interact')); hit = false; if (!p.alive || p.locked) return; if (RP.Items.near) { if (h) RP.Items.interact(p); return; }
      RP.Use.step(p, dt, RP.In.down('interact'), h); if (RP.Use.best) RP.HUD.interact = RP.t(RP.Use.best.label);
    } });
    add('hud', { order: 90, init: function () { RP.HUD.init(); purse(); }, frame: function (dt, sdt, on) { if (!on) RP.HUD.warmIcons(); else if (sdt) RP.HUD.update(dt, P()); } });
    add('map', { order: 90, frame: function (dt, sdt, on) { if (on && sdt) RP.Map.watch(sdt); } });
    add('sound', { order: 91, start: function () { RP.Music.start(); }, clear: function () { RP.Audio.alarm(false); }, frame: function (dt, sdt, on) {
      if (!on || !sdt) return; var p = P(); RP.Audio.indoor = !!W.indoor(p.pos.x, p.pos.y + 1, p.pos.z); RP.Audio.listen(R.camera); RP.Audio.ambient(0, RP.night < 0.5, RP.Alert.level > 0 ? 1 : 0); RP.Music.update(dt);
    } });
  }
  // money, top right: shown for a few seconds when it changes
  function purse() {
    var b = $('purse'), t = 0, sum = 0; if (!b) return; function say() { b.firstElementChild.textContent = '$' + RP.Cash.n.toLocaleString('en-US'); }
    RP.on('cash', function (n) { say(); sum += n; var s = b.lastElementChild; s.textContent = (sum < 0 ? '−$' : '+$') + Math.abs(sum).toLocaleString('en-US'); s.className = sum < 0 ? 'on out' : 'on'; b.classList.add('on'); clearTimeout(t); t = setTimeout(function () { b.classList.remove('on'); s.className = ''; sum = 0; }, 4500); });
    RP.on('nocash', function () { say(); b.classList.add('on'); RP.emit('callout', 'Not enough money'); clearTimeout(t); t = setTimeout(function () { b.classList.remove('on'); }, 2500); });
  }

  // ------------------------------------------------------------------ boot
  Game.boot = function () {
    var canvas = $('view'), bar = $('loadBar'), say = function (t) { $('loadText').textContent = RP.t(t); };
    try { R.init(canvas); } catch (e) { console.error(e); say('This device could not start 3D graphics (WebGL).'); return; }
    if (RP.Stand) RP.Stand.add(); adapt(); RP.buildTextures(); RP.In.init(canvas); if (/[?&]fps\b/.test(location.search)) $('fps').hidden = false; say('Loading the city');
    var t0 = performance.now(); G.focus = null;
    S.load(function (k) { bar.style.width = Math.round(k * 70) + '%'; }).then(function () {
      say('Building the streets'); bar.style.width = '74%'; return sleep(20);
    }).then(function () {
      S.run('init'); buildMenus(); G.focus = focus; titlePlace(); G.loading = true; menuCamera(0); requestAnimationFrame(loop); return wait(focus.x, focus.z);
    }).then(function () {
      G.loading = false; bar.style.width = '100%'; RP.buildMs = performance.now() - t0; $('loading').hidden = true; var seen = false; try { seen = localStorage.getItem('slickwater:note') === '2'; } catch (e) {}
      showScreen(seen || RP.test ? 'title' : 'note'); window.__ready = true;
    }).catch(function (e) { console.error(e); $('loadText').textContent = RP.t('Something failed to load: {e}. Try reloading the page.', { e: e && e.message || e }); });
  };
  window.addEventListener('pointerdown', function () { RP.Audio.init(); }, { once: false }); window.addEventListener('keydown', function () { RP.Audio.init(); }, { once: true });
  window.addEventListener('pagehide', function () { if (G.running && !RP.Run.cur) Game.keep(); });

  // ------------------------------------------------------------------ the test hook
  if (RP.test) {
    var held = {};
    window.__RP__ = {
      start: function (how) { return Game.play(how || 'new'); }, go: function (x, z, yaw, o) { return Game.go({ x: x, z: z, yaw: yaw || 0 }, o); }, tick: function () { tick(1 / 60); },
      step: function (n, dt) { dt = dt || 1 / 60; for (var i = 0; i < (n || 1); i++) { RP._fake = RP._fake || {}; for (var k in held) RP._fake[k] = held[k]; tick(dt); } return this.state(); },
      sim: function (n) { RP._noDraw = true; try { this.step(n); } finally { RP._noDraw = false; } this.step(1); return this.state(); },
      press: function (a, on) { held[a] = on; RP._fake = RP._fake || {}; RP._fake[a] = on; }, move: function (x, y) { RP._fakeMove = { x: x, y: y }; }, look: function (dx, dy) { RP.In.mouseDX += dx; RP.In.mouseDY += dy; },
      state: function () {
        var p = G.player; if (!p) return { running: G.running, errors: S.errors.length }; var e = p.inv[p.cur], m = RP.Run.cur;
        return { state: p.state, pos: [+p.pos.x.toFixed(2), +p.pos.y.toFixed(2), +p.pos.z.toFixed(2)], yaw: +p.yaw.toFixed(2), speed: +p.speed.toFixed(2), hp: Math.round(p.hp), armour: Math.round(p.armour), weapon: p.cur, mag: e.mag, reserve: e.reserve, aiming: p.aiming, car: p.vehicle ? p.vehicle.type || true : null, kmh: p.vehicle ? Math.round(Math.abs(p.vehicle.v || 0) * 3.6) : 0,
          prompt: RP.HUD.interact, mission: m && m.id, step: m && m.def.steps[m.step] && m.def.steps[m.step].id, over: G.over, time: +G.time.toFixed(2), cash: RP.Cash.n, ents: G.ents.length, cars: RP.Vehicles.list.length, calls: R.stats.calls, tris: R.stats.tris, errors: S.errors.length };
      },
      G: G, RP: RP
    };
    var upd = RP.In.update;   // fake input: merged into the actions, so presses and holds both work
    RP.In.update = function (dt) { upd(dt); var f = RP._fake || {}; for (var k in f) if (f[k]) RP.In.now[k] = true; if (RP._fakeMove) { RP.In.move.x = RP._fakeMove.x; RP.In.move.y = RP._fakeMove.y; } };
  }
})();
