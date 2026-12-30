/*
 * Starts the game and runs it (RP.Game): the loop, the title, jumping between places. The screens are js/menu.js.
 *
 * Loop: a fixed 60 Hz simulation (at most 6 steps a frame; the rest is dropped so a stall never snowballs), then one picture with the
 * camera, animation, effects and HUD. Everything that happens in the city is a system (js/sys.js); this file only calls them in order.
 * The files that came from Agent 00X and haven't become systems yet are wrapped at the bottom (`adapt`): when a part registers a system
 * of the same name ('player', 'people', 'cars', 'fights', 'use', 'hud', 'map', 'sound'), the wrapper here steps aside.
 *
 *   RP.Game.play(how)        'new' | 'load': from the title into the city
 *   RP.Game.go(place, o)     to another place, with the picture dark while the streets there come in. place: { x, z, y, yaw } or an
 *                            RP.PLACES id; o: { car: bring the car along, fresh: start everything anew, wait: a Promise that has to be
 *                            through as well (12 s at most), then: fn }. Returns a Promise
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
  // first: from the title into the city, which takes a while: the picture is there at once. Otherwise only if it lasts
  function dark(on, first) { var f = $('fade'); f.classList.toggle('on', on); if (on) { base = 0; f.classList.toggle('slow', !!first); tellHow(0, 0); } clearTimeout(dark.t); if (on && !first) dark.t = setTimeout(function () { f.classList.add('slow'); }, 1400); }
  // what we are waiting for: the blocks round there (counted), then the famous houses' close pieces, then the people of the job, and once, on the way in from the title, the card gets everything ready it will draw (R.warm)
  var said = '', base = 0;
  function tellHow(what, share, a, b) {
    var s = what === 4 ? RP.t('Light and color: {a} of {b}', { a: a, b: b }) : what === 1 && b ? RP.t('Streets: {a} of {b} blocks', { a: a, b: b }) : RP.t(what === 5 ? 'People and cars' : what === 2 ? 'Doors, signs and windows' : what === 3 ? 'The people of the job' : 'The streets are on their way'), k = what === 4 ? 0.4 + share * 0.6 : what === 3 ? 0.38 : what === 2 ? 0.34 : what === 5 ? base = 0.02 + share * 0.13 : base + share * (0.3 - base);
    if (s !== said) $('fadeSay').textContent = said = s; $('fadeBar').style.transform = 'scaleX(' + k.toFixed(3) + ')';
  }
  function count(t1, n) { if (t1) return tellHow(2); if (halted && navigator.onLine === false) { $('fadeSay').textContent = said = RP.t('No connection. The game goes on when it is back'); return; } var C = RP.City, s = C.share(), left = C.nearMissing || 0, all = s < 1 ? Math.round(left / (1 - s)) : 0; if (!left && n < 4) return; if (left) count.all = all; tellHow(1, s, all ? all - left : count.all, all || count.all); }
  function look(x, y, z) { focus.x = x; focus.y = y; focus.z = z; focus.vx = focus.vz = 0; }
  // waits until the streets round there are in (the loop goes on turning meanwhile; tests turn it themselves)
  function wait(x, z, tell) {
    var was = performance.now(), on = 0, n = 0, t1 = 0, L = RP.Landmarks; if (L) L.now = true; count.all = 0; return new Promise(function (ok) { (function again() {
      if (RP.test && !RP.live) tick(1 / 60, true); if (tell) tell(); count(t1, n); var t = performance.now(); on += Math.min(250, t - was); was = t; if (++n > 3 && !t1 && here(x, z)) t1 = t;   // (on: how long it has waited with the page in front. While you are in another app nothing comes in)
      // (once the streets are in, the doors, flags and windows of the famous buildings round you get two seconds more, so none of it comes in before your eyes; and what the first picture is drawn with is built)
      if (t1 && (!L || !L.busy(x, z, 260, 170) || t - t1 > 2000) && (t - t1 > 20000 || !R.ahead(null)) || on > 40000 && !(halted && short() && (on < 90000 || navigator.onLine === false))) { if (L) L.now = false; return ok(); } setTimeout(again, RP.test ? 8 : 30); })(); });
  }
  // in play a street can still be on its way: a weak signal, a slow phone, a fast car. Without this you drove on over water and through the houses. The game stands still until it is
  // there: 0.3 s in the picture, after that behind the dark. A file that has not come in ninety seconds with a connection is not there: on without it. (tests that step the game by hand ask for it: RP.waits)
  // Whoever goes to another app in the middle of it has their place kept, and comes back to the pause screen, not to a car at full speed (gone)
  var gapT = 0, halted = false, gone = false, never = {};
  function lacks(x, z) { return RP.City.listed(x, z) && !RP.City.at(x, z) && !never[RP.City.key(x, z)]; }
  function short() { return lacks(focus.x, focus.z) || lacks(focus.x + focus.vx * 0.7, focus.z + focus.vz * 0.7); }
  function gap(dt) {
    if (RP.test && !RP.live && !RP.waits || !RP.City.count || RP.Switch && RP.Switch.busy) return false; if (focus.y < -4 || !short()) { gapT = 0; return false; }
    if ((gapT += dt) < 0.3) return true; gapT = 0; if (RP.lost) RP.lost.waits = (RP.lost.waits || 0) + 1; var h = halted = {}; gone = false; G.loading = true; sound(); dark(true); wait(focus.x, focus.z).then(function () { if (halted !== h) return;   /* (sent somewhere else meanwhile) */ [0, 0.7].forEach(function (s) { var x = focus.x + focus.vx * s, z = focus.z + focus.vz * s; if (lacks(x, z)) never[RP.City.key(x, z)] = 1; }); halted = G.loading = false; acc = 0; sound(); dark(false); if (gone) pause(true); gone = false; }); return true;
  }
  // the street is full when the picture comes back: people and cars are put there in the dark, as the camera will see it (when a game starts its ground isn't there yet)
  function arrive(p) {
    [p, p.vehicle].forEach(function (e) { if (e && e.rpos) e.rpos.copy(e.pos); }); RP.Cam.update(1 / 60, p);
    ['Traffic', 'Peds'].forEach(function (k) { if (RP[k] && RP[k].arrive) try { RP[k].arrive(); } catch (e) { console.error(e); } });   // (an empty street is better than a dark picture for good)
  }
  var trips = 0;
  Game.go = function (at, o) {
    o = o || {}; if (typeof at === 'string') at = RP.PLACES[at]; var d = at.door, x = d ? d[0] : at.x, z = d ? d[1] : at.z, yaw = d ? d[2] : at.yaw || 0, y = at.y || 0, p = G.player, v = p && p.vehicle;
    var mine = ++trips; if (halted) { halted = false; sound(); } G.loading = true; dark(true, o.first); RP.HUD && RP.In.reset();
    return sleep(RP.test ? 0 : 380).then(function () {
      if (S.here() === 1) return; look(x, y, z); (function on() { if (S.here() === 1) return; if (S.stuck() || navigator.onLine === false) $('fadeSay').textContent = said = RP.t('No connection. The game goes on when it is back'); else tellHow(5, S.here()); setTimeout(on, 200); })(); return S.all();   // (people and cars: they come behind the title, and somebody was quick)
    }).then(function () {
      if (o.fresh) begin({ x: x, y: y, z: z, yaw: yaw }, 'retry'); look(x, y, z); return wait(x, z);
    }).then(function () { if (o.wait) tellHow(3); return o.wait && Promise.race([o.wait, sleep(12000)]); }).then(function () {
      p = G.player; y = W.ground(x, z, (at.y == null ? 0 : at.y) + 1.6).y; if (o.car && v && !o.fresh) { v.pos.set(x, y, z); v.yaw = yaw; v.v = 0; if (v.vel && v.vel.set) v.vel.set(0, 0, 0); v.ppos = null; } else if (p && p.vehicle) RP.Vehicles.exit(p);
      if (p) { RP.Player.loose(p); p.pos.set(x, y, z); p.vel.set(0, 0, 0); p.yaw = yaw; p.ppos = null; p.onGround = true; p.fallStart = y; p.graceT = G.time + 3; RP.Cam.reset(p); }
      W.navStale = false; W.buildNav(x, z, y);   // (all at once, while it is dark: a bit a frame it stays that of the place before for a second or two, and nobody here finds their way)
      if (p) arrive(p);
      if (!o.warm) return; warmed = true; return R.warm(function (n, all) { tellHow(4, n / all, n, all); });
    }).then(function () {
      p = G.player; G.over = false;
      if (o.then) o.then(p); if (mine !== trips) return p;   // (a job that goes on somewhere else at once: that journey ends the wait. This one used to, and then the city never fetched the second place: hung after Try again)
      if (p && o.then) { var q = p.pos, moved = Math.hypot(q.x - x, q.z - z) > 8; look(q.x, q.y, q.z); if (moved || o.warm) arrive(p); }   // (the job has put you somewhere else: the first one begins in a car 40 m from here, and round here there are no sidewalks)
      G.loading = false; acc = 0; if (RP.test && !RP.live) tick(1 / 60); dark(false); return p;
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
    p.armour = M.clamp(+y.armour || 0, 0, TU.maxArmour); RP.Cam.reset(p); look(at.x, at.y || 0, at.z);   // (before anything starts: people and cars were put round the place you came from, and the new street stayed empty)
    G.running = true; G.paused = false; S.run('start', how); return p;
  }
  Game.told = function () { try { sessionStorage.removeItem('slickwater:why'); } catch (e) {} if (RP.Report) RP.Report.told = true; };   // you play again: the title needn't say any more why the page went away
  Game.play = function (how) {
    RP.Audio.init(); var y = you(), first = RP.missions.order[0], go; if (how === 'new') { if (saved()) RP.save.cash = 0; ['x', 'z'].forEach(function (k) { y[k] = null; }); y.kit = null; y.hp = 100; y.armour = 0; y.who = 'jonah'; RP.save.story = null; RP.part('story', { done: {}, cur: null }); y.h = 12.5; }
    if (y.x != null && shut(y.x, y.z)) { var g = RP.PLACES.garage, gd = g.door; y.x = gd ? gd[0] : g.x; y.z = gd ? gd[1] : g.z; y.y = null; y.yaw = gd ? gd[2] : 0; }
    var at = y.x == null ? RP.PLACES[first && RP.missions.list[first].at] || RP.PLACES.garage : { x: y.x, y: y.y, z: y.z, yaw: y.yaw }, cur = (RP.save.story || {}).cur; if (cur && !RP.missions.list[cur.id]) cur = null; go = cur || y.x == null && first && { id: first, step: 0 };
    var back = how !== 'new' && RP.Run.saved(); if (back) { at = back.cp; if (isFinite(back.cp.h)) y.h = back.cp.h; }   // (in the middle of a job: from its last checkpoint, as after 'Try again')
    RP.Clock.set(y.h); showScreen(null); $('hud').hidden = false; G.running = true; G.paused = false; if (!RP.test) lockPointer(); RP.Run.fresh();
    Game.told(); return Game.go(at, { fresh: true, first: true, warm: !warmed, wait: go && RP.Run.cast(go.id), then: function (p) { if (how === 'load') p.hp = M.clamp(+y.hp || 100, 40, TU.maxHealth); sound(); if (back) RP.Run.resume(back); else if (go) RP.Run.start(go.id, go.step || 0); else RP.emit('alert', RP.Alert.level); } });
  };
  var warmed = false;
  // the people the game will open with (nothing else took as long after New game), fetched while you read the title
  // the card's programs are built while somebody reads the title (what is left of them is built in the dark after New game: 'Light and color')
  function brew() { if (G.running || warmed) return; var more = document.hidden || R.brew(); setTimeout(brew, more ? 120 : 1000); }
  function early() { var cur = (RP.save.story || {}).cur, first = RP.missions.order[0], id = cur && RP.missions.list[cur.id] ? cur.id : first; if (id && RP.Run && RP.Run.cast) RP.Run.cast(id); }
  Game.title = function () { var o = RP.save.story, cur = o && o.cur; G.running = false; G.paused = true; G.loading = false; dark(false); clearWorld(); if (cur) { o.cur = cur; RP.writeSave(); }   /* (clearing the place ends the job you are in: Continue goes on from its checkpoint, as when the page is closed) */ sound(); titlePlace(); RP.Menu.offer(); showScreen('title'); unlockPointer();
    // (the dial stays dark until Broadway is in: it showed the street you left, then houses coming in one by one)
    if (!here(VIEW.x, VIEW.z)) { dark(true); clearTimeout(dark.t); wait(VIEW.x, VIEW.z).then(function () { if (!G.running && !G.loading) dark(false); }); }
  };

  // ------------------------------------------------------------------ knocked out
  // in a mission: try again from its last checkpoint. Otherwise you wake up outside the nearest hospital, a little poorer
  var CARE = [[1690, 1935], [1870, -1580], [-420, -210], [30, 2660], [1130, 5520], [3420, 5530], [2700, -1150], [3560, 2650]];   // (near where the city's hospitals are)
  RP.on('playerDead', function () { if (RP.Run.cur) RP.Run.fail('You were knocked out'); else RP.after(2.6, wasted); });
  function shut(x, z) { return !!RP.Roads.over && RP.Roads.over(x, z) > 0; }   // (over the river, where the bridges are closed: nobody wakes up there, there is no way back)
  // Let out of a cell or a hospital: stood by the kerb with the shops on the far side, and the first of a few places along the street
// where nothing stands in the way of them or of the camera behind them. Only once the walls there are loaded, so from `then`.
Game.putDown = function (p, s) {   // out on the sidewalk itself (not a bike lane or a tree bed), with nothing between you and the camera; the far side of the street when this one is full
  if (!p || !s || !s.e) return;
  var o = {}, best = null, few = 99, i, k, h, tries = [0, 2.5, -2.5, 5, -5, 7, -7];
  for (h = 1; h >= -1; h -= 2) for (i = 0; i < tries.length; i++) {
    var edge = h > 0 ? s.e.wr : s.e.wl, out = 1.3, bad = h > 0 ? 0 : 0.5;
    for (k = 0.8; k < 7; k += 0.4) { RP.Roads.at(s.e, s.s + tries[i], h * (edge + k), o); if (RP.City.kind(o.x, o.z) === 1) { out = k + 0.6; break; } }
    RP.Roads.at(s.e, s.s + tries[i], h * (edge + out), o); if (RP.City.kind(o.x, o.z) !== 1) bad += 3;
    var yaw = h > 0 ? o.yaw + Math.PI : o.yaw, y = W.ground(o.x, o.z, p.pos.y, 1.2).y; if (y == null || Math.abs(y - p.pos.y) > 1.5) continue;
    if (W.blocked(o.x, y, o.z, 0.45, 1.8)) bad += 4;
    for (k = 0; k < 5; k++) { var a = yaw + Math.PI + (k - 2) * 0.22; if (W.ray(o.x, y + 1.6, o.z, Math.sin(a), 0.12, Math.cos(a), 4.5)) bad++; }
    if (bad < few) { few = bad; best = { x: o.x, y: y, z: o.z, yaw: yaw }; if (!bad) { h = -1; break; } }
  }
  if (!best) return;
  p.pos.set(best.x, best.y, best.z); if (p.rpos) p.rpos.copy(p.pos); p.yaw = best.yaw; if (p.face != null) p.face = best.yaw; RP.Cam.reset(p);
};
function wasted() {
    var p = G.player, b = null, bd = 1e9; CARE.forEach(function (c) { if (shut(c[0], c[1])) return; var d = Math.hypot(c[0] - p.pos.x, c[1] - p.pos.z); if (d < bd) { bd = d; b = c; } });
    var s = RP.Roads.snap(b[0], b[1]) || { x: b[0], z: b[1], yaw: 0, e: null }, bill = Math.min(500, Math.round(RP.Cash.n * 0.1 / 10) * 10), o = {}; if (s.e) RP.Roads.at(s.e, s.s, s.e.wr + 1.6, o); else o = s;
    keepKit(p); Game.go({ x: o.x, z: o.z, y: o.y, yaw: o.yaw }, { fresh: true, then: function (q) { Game.putDown(q, s); if (bill) RP.Cash.add(-bill, 'hospital'); RP.HUD.card('Knocked out', 'They patched you up', bill ? RP.t('It cost you ${n}', { n: bill }) : '', 5); RP.emit('wasted'); } });
  }
  function keepKit(p) { var y = you(); y.kit = { cur: p.cur, inv: {} }; for (var k in p.inv) y.kit.inv[k] = [p.inv[k].mag, p.inv[k].reserve, p.inv[k].mods || 0]; y.armour = 0; }

  Game.lost = function (why, def) {
    G.paused = true; sound(); $('resTitle').textContent = RP.t(def.kind === 'heist' ? 'Heist failed' : 'Job failed'); $('resName').textContent = RP.t(why); $('resRows').innerHTML = ''; var tips = def.tips; if (tips) { var e = document.createElement('p'); e.className = 'tip'; e.textContent = RP.t(tips[lostN++ % tips.length]); $('resRows').appendChild(e); }
    $('resRetry').onclick = function () { showScreen(null); G.paused = false; if (!RP.test) lockPointer(); RP.Run.retry(); }; $('resNext').onclick = leave; showScreen('results'); unlockPointer();
  };
  var lostN = 0;
  function leave() { var p = G.player, dead = !p || !p.alive; showScreen(null); G.paused = false; if (!RP.test) lockPointer(); RP.Run.quit(); if (dead) wasted(); sound(); }

  // ------------------------------------------------------------------ paused, or not (the screens themselves: js/menu.js)
  function showScreen(id) { RP.Menu.show(id); }
  // one size rule for the HUD and the weapon wheel: drawn for a 900 px tall window, larger on taller ones
  function uiScale() { RP.uiScale = RP.touch ? 1 : M.clamp(window.innerHeight / 900, 1, 1.6); document.documentElement.style.setProperty('--ui', RP.uiScale.toFixed(3)); }
  uiScale(); window.addEventListener('resize', uiScale);
  // The size rules of game.css (@media with max-height and the like) count the whole screen, but a notch and the home bar take their part: an iPhone 812 px wide on its side has 712 left.
  // So the rules move by what is taken, and again when that changes (the phone is turned). Nothing happens where nothing is taken
  var spy = null, taken = '0 0', sizes = null;
  function spared() {
    if (!spy) { spy = document.createElement('i'); spy.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;width:0;height:0;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)'; document.body.appendChild(spy); }
    var c = getComputedStyle(spy), n = function (a) { return parseFloat(c['padding' + a]) || 0; }, N = RP.notch = { l: n('Left'), r: n('Right'), t: n('Top'), b: n('Bottom') }, x = Math.round(N.l + N.r), y = Math.round(N.t + N.b); if (x + ' ' + y === taken) return; taken = x + ' ' + y;
    if (!sizes) { sizes = []; [].forEach.call(document.styleSheets, function (f) { if (/game\.css/.test(f.href || '')) try { [].forEach.call(f.cssRules, function (r) { if (r.media && /(width|height):/.test(r.media.mediaText.replace(/\s/g, ''))) sizes.push([r, r.media.mediaText]); }); } catch (e) {} }); }
    sizes.forEach(function (q) { q[0].media.mediaText = q[1].replace(/((?:min|max)-(width|height)\s*:\s*)([\d.]+)px/g, function (_, k, d, v) { return k + (+v + (d === 'width' ? x : y)) + 'px'; }); });
  }
  spared(); window.addEventListener('resize', function () { spared(); setTimeout(spared, 150); setTimeout(spared, 500); });
  function lockPointer() { if (!RP.touch && $('view').requestPointerLock) try { var q = $('view').requestPointerLock(); if (q && q.catch) q.catch(function () {}); } catch (e) {} }
  function unlockPointer() { if (document.pointerLockElement) document.exitPointerLock(); }
  function sound() { RP.Audio.hold(document.hidden || !G.running || G.paused || !!halted); }
  document.addEventListener('visibilitychange', function () { sound(); if (!document.hidden || !G.running || G.paused || RP.test && !RP.waits) return; if (halted) { gone = true; Game.keep(); } else if (!G.loading && !RP.test) pause(true); });
  function pause(on) {
    if (!G.running || G.over || G.loading) return; G.paused = on; sound(); if (RP.HUD.wheelOn) RP.HUD.closeWheel(false); if (on) { RP.Menu.pauseText(); Game.keep(); } showScreen(on ? 'pause' : null); if (on) unlockPointer(); else lockPointer();
  }
  Game.pause = pause; Game.leave = leave; Game.sound = sound; Game.lock = function () { if (!RP.test) lockPointer(); }; Game.unlock = unlockPointer;
  RP.on('wantPause', function () { pause(true); });
  function saved() { return you().x != null || !!RP.Run.saved(); }
  Game.saved = saved; Game.hour = function () { return you().h; };
  // ------------------------------------------------------------------ the title: a slow look up Broadway
  var VIEW = { x: 2, y: 17, z: 78, tx: -14, ty: 27, tz: -150 }, menuT = 0;
  function titlePlace() { RP.Clock.set(21.05);   /* dusk: the sky still violet, the screens and windows lit */ look(VIEW.x, VIEW.y, VIEW.z); }
  function menuCamera(dt) {
    RP.Through.off();
    menuT += dt; var c = R.camera, a = menuT * 0.02; c.position.set(VIEW.x + Math.sin(a) * 9, VIEW.y + Math.sin(a * 0.7) * 5, VIEW.z + Math.cos(a) * 14); c.fov = 46; c.updateProjectionMatrix(); c.lookAt(VIEW.tx, VIEW.ty, VIEW.tz); c.updateMatrixWorld();
  }

  // ------------------------------------------------------------------ the loop
  var acc = 0, last = 0, STEP = TU.step;
  function loop(now) { requestAnimationFrame(loop); var dt = Math.min(0.1, (now - last) / 1000 || 0.016); last = now; if (document.hidden || (RP.test && !RP.live)) return; RP.Sharp.frame(now, G.running && !!G.player && !G.paused && !G.loading); tick(dt); }
  var unseen = 0;
  // (behind the dark: are programs for this picture still being built? For 20 s at most; then it is drawn all the same)
  var aheadT = 0; function ahead() { var n = R.ahead(null), t = performance.now(); if (!n) { aheadT = 0; return false; } aheadT = aheadT || t; return t - aheadT < 20000; }
  function tick(dt) {
    var p, on, sdt = 0; RP.In.update(dt); RP.In.edges(); RP.Menu.pad(dt); p = G.player; on = G.running && !!p;
    if (on && !G.loading) {
      if (RP.In.take('pause')) { var sc = RP.Menu.open(); if (G.paused && sc && sc.id !== 'pause') RP.Menu.back(); else pause(!G.paused); }   // (Esc in Settings goes back to the pause menu, not into the street)
      if (RP.In.take('map')) { var s2 = RP.Menu.open(); if (!s2) RP.Menu.map(null); else if (s2.id === 'map') RP.Menu.back(); else if (s2.id === 'pause') RP.Menu.map('pause'); }
    }
    if (on && !G.paused && !G.loading) {
      // V: first person on and off (taken here, once per press: by the time the camera updates, this frame's presses have gone to the simulation)
      if (RP.In.take('camera')) if (p && p.vehicle) RP.Cam.next(); else { RP.Cam.fp = !RP.Cam.fp; RP.settings.firstPerson = RP.Cam.fp; }
      RP.HUD.stepWheel(p); sdt = gap(dt) || G.still ? 0 : dt * G.scale;   /* (still: js/story/skip.js) */ if (G.hitstop > 0) { G.hitstop -= dt; sdt *= 0.05; }
      acc += sdt; var n = 0; while (acc >= STEP && n < 6) { keepPrev(); simStep(STEP); RP.In.clearEdges(); acc -= STEP; n++; } if (n >= 6) acc = 0; blend(acc / STEP);   // (a press is for one step: on a phone at 30 pictures a second there are two in each, and one press got you into a car and out again)
      p = G.player; if (p && !G.loading) { var at = p.rpos || p.pos, v = p.vehicle; focus.x = at.x; focus.y = at.y; focus.z = at.z; focus.vx = v ? Math.sin(v.yaw) * (v.v || 0) : p.vel.x; focus.vz = v ? Math.cos(v.yaw) * (v.v || 0) : p.vel.z; RP.Cam.update(dt, p); }
      if ((keepT += dt) > 25 && !RP.Run.cur && p && p.alive && p.onGround && !p.vehicle && RP.Alert.level === 0 && !(RP.Police && RP.Police.level)) { keepT = 0; Game.keep(); }
    } else { RP.In.clearEdges(); if (!on) menuCamera(dt); }
    S.run('frame', dt, sdt, on);
    var c = R.camera.position; if (RP.Sky.dome) { RP.Sky.dome.position.copy(c); if (RP.Sky.dome.scale.x < 50) RP.Sky.dome.scale.setScalar(R.camera.far * 0.9); }
    R.followSun(on && p ? p.pos : c); if (G.loading ? ++unseen % 6 !== 3 : unseen = 0) return; if (!RP._noDraw && !(G.loading && ahead())) R.draw(dt); perf(dt);   // (behind the loading screen or the dark: one picture in six, so that the time goes into the streets, and only when its programs are built)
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
  // the numbers the tests and ?fps read; Settings > Screen > Show frame rate: a short line of them in the corner (pictures a second by the clock, the slowest, how many dots are drawn)
  var pf = { n: 0, t: 0, worst: 0 }, fr = { n: 0, from: 0, last: 0, worst: 0 }, LONG = /[?&]fps\b/.test(location.search);
  function rate() {
    var e = $('fps'), now = performance.now(), d = now - fr.last; fr.last = now; if (LONG || e.hidden === !!RP.settings.fps) { if (LONG) return; e.hidden = !RP.settings.fps; e.className = 'short'; e.textContent = ''; fr.from = 0; } if (e.hidden) return;
    if (!fr.from || d > 2000) { fr.from = now; fr.n = fr.worst = 0; return; } fr.n++; fr.worst = Math.max(fr.worst, d); if (now - fr.from < 1000) return;
    var c = R.renderer.domElement; e.textContent = Math.round(fr.n * 1000 / (now - fr.from)) + ' fps \u00b7 ' + Math.round(fr.worst) + ' ms \u00b7 ' + c.width + '\u00d7' + c.height + ' ' + R.qname; fr.from = now; fr.n = fr.worst = 0;
  }
  function perf(dt) {
    rate(); pf.n++; pf.t += dt; pf.worst = Math.max(pf.worst, dt);
    if (pf.t > 1) { RP.perf = { fps: pf.n / pf.t, worst: pf.worst * 1000, calls: R.stats.calls, tris: R.stats.tris }; if (LONG) $('fps').textContent = Math.round(RP.perf.fps) + ' fps · ' + R.stats.calls + ' calls · ' + Math.round(R.stats.tris / 1000) + 'k tris · ' + S.cost(true); pf = { n: 0, t: 0, worst: 0 }; }
  }

  // ------------------------------------------------------------------ the files that came from Agent 00X, as systems, until their parts take them over
  function adapt() {
    function add(name, o) { if (!S.get(name)) S.add(name, o); }
    var P = function () { return G.player; }, hit = false;
    RP.on('enter', function (v) { v.used = true; });   // (yours now: nobody tidies it away)
    add('player', { order: 20, step: function (dt) { RP.Player.step(P(), dt); }, frame: function (dt, sdt, on) { if (on && sdt) RP.Player.frame(P(), sdt); } });
    S.soon('people', function () { return RP.Chars.load(); }, true);
    add('people', { order: 21, init: function () { S.all().then(RP.Chars.loadLate).then(function () { window.__late = true; }); }, step: function (dt) { RP.AI.step(dt); RP.AI.stepCivs(dt); }, frame: function (dt, sdt, on) { if (on && sdt) RP.AI.frame(sdt); }, clear: function () { RP.Rag.list = []; } });
    add('cars', { order: 30, init: function () { if (RP.Cars.finish) RP.Cars.finish(); }, clear: function () { RP.Vehicles.clear(); }, step: function (dt) { RP.Vehicles.update(dt); },
      frame: function (dt) { var t = G.time + (G.running ? 0 : performance.now() / 1000); if (RP.Cars.stream) RP.Cars.stream(R.camera.position, t); } });
    add('fights', { order: 60, init: function () { RP.FX.init(); }, start: function () { RP.Alert.reset(true); }, clear: function () { RP.Items.clear(); RP.Combat.projs.forEach(function (q) { R.scene.remove(q.m); }); RP.Combat.projs = []; RP.Combat.noises = []; RP.FX.smokes = []; },
      step: function (dt) { RP.Combat.step(dt); RP.Rag.update(dt); RP.Alert.step(dt); RP.Items.update(dt); }, frame: function (dt, sdt, on) { if (!on) RP.FX.update(dt); else if (sdt) RP.FX.update(sdt); } });
    // E: what lies there first, then what can be done here (RP.Use); getting into a car is F, the player's own
    RP.on('interact', function () { hit = true; });
    add('use', { order: 75, step: function (dt) {
      var p = P(), h = hit || !!(p.vehicle && RP.In.pressed('interact')); hit = false; if (!p.alive || p.locked) return; if (RP.Items.near) { RP.Use.best = null; RP.Use.held = 0; if (h) RP.Items.interact(p); return; }
      RP.Use.step(p, dt, RP.In.down('interact'), h); if (RP.Use.best) RP.HUD.interact = RP.t(RP.Use.best.label);
    } });
    add('hud', { order: 90, init: function () { RP.HUD.init(); purse(); }, frame: function (dt, sdt, on) { if (!on) RP.HUD.warmIcons(); else if (sdt) RP.HUD.update(dt, P()); } });
    add('map', { order: 90, frame: function (dt, sdt, on) { if (on && sdt) RP.Map.watch(sdt); } });
    add('sound', { order: 91, start: function () { RP.Music.start(); }, clear: function () { RP.Audio.alarm(false); }, frame: function (dt, sdt, on) {
      if (!on || !sdt) return; var p = P(); RP.Audio.indoor = !!W.indoor(p.pos.x, p.pos.y + 1, p.pos.z); RP.Audio.listen(R.camera); RP.Audio.ambient(0, RP.night < 0.5, RP.Alert.level > 0 || RP.Police && RP.Police.level ? 1 : 0); RP.Music.update(dt);
    } });
  }
  // money, top right: shown for a few seconds when it changes
  function purse() {
    var b = $('purse'), t = 0, sum = 0; if (!b) return; function say() { b.firstElementChild.textContent = '$' + RP.Cash.n.toLocaleString('en-US'); }
    RP.on('cash', function (n) { say(); sum += n; var s = b.lastElementChild; s.textContent = (sum < 0 ? '−$' : '+$') + Math.abs(sum).toLocaleString('en-US'); s.className = sum < 0 ? 'on out' : 'on'; b.classList.add('on'); clearTimeout(t); t = setTimeout(function () { b.classList.remove('on'); s.className = ''; sum = 0; }, 4500); });
    RP.on('nocash', function () { say(); b.classList.add('on'); RP.emit('callout', 'Not enough money'); clearTimeout(t); t = setTimeout(function () { b.classList.remove('on'); }, 2500); });
  }

  // ------------------------------------------------------------------ boot
  // (the screen while it loads is the Back Room's own, ../loadscreen.js: the download fills its first part by itself)
  Game.boot = function () {
    var canvas = $('view'), L = window.LoadScreen || { step: function () {}, part: function () {}, fail: function () {}, done: sleep, painted: sleep }, t0 = performance.now();
    if (typeof DecompressionStream !== 'function') { L.fail('This browser is too old for the game. Update it (an iPhone needs iOS 16.4 or newer), then try again.'); return; }   // (every tile, room and car comes packed)
    try { R.init(canvas); } catch (e) { console.error(e); L.fail('This device could not start 3D graphics (WebGL).'); return; }
    // the graphics card gives up (no room left, its driver starts anew): what was on it is gone, and the page keeps no copies. Save (pagehide, below) and start again, one quality
    // lower if that happened a moment ago as well
    canvas.addEventListener('webglcontextlost', function () {
      var k = 'slickwater:lost', was = 0, now = Date.now(), low = { high: 'medium', medium: 'low' }[R.qname]; if (RP.test) return; try { was = +sessionStorage.getItem(k) || 0; sessionStorage.setItem(k, now); } catch (e) {}
      if (G.running && !RP.Run.cur) Game.keep();
      function why(s) { try { sessionStorage.setItem('slickwater:why', s); } catch (e) {} }   // (the title says it: js/menu.js offer)
      if (now - was > 180000) { why('stop'); return location.reload(); } if (low) { why('low'); return R.setQuality(low); }
      G.running = false; G.paused = true; sound(); canvas.style.visibility = 'hidden'; showScreen('lost'); $('lostOk').onclick = function () { why('stop'); location.reload(); }; unlockPointer();
    });
    if (RP.Stand) RP.Stand.add(); adapt(); RP.buildTextures(); RP.In.init(canvas); if (LONG) $('fps').hidden = false; G.focus = null;
    S.load(null, !!RP.test).then(function () {
      RP.loadMs = performance.now(); L.step('Laying the streets'); return L.painted();
    }).then(function () {
      S.run('init'); RP.Menu.build(); G.focus = focus; titlePlace(); G.loading = true; menuCamera(0); requestAnimationFrame(loop); L.step('Putting up the buildings'); return L.painted();
    }).then(function () {
      return wait(focus.x, focus.z, function () { L.part(0.9 * RP.City.share()); });   // (the last tenth: the famous houses' fronts, and the first picture)
    }).then(function () {
      setTimeout(early, 200); G.loading = false; RP.readyMs = performance.now(); RP.buildMs = RP.readyMs - t0; var seen = false; try { seen = localStorage.getItem('slickwater:note') === '2'; } catch (e) {}
      showScreen(seen || RP.test ? 'title' : 'note'); var up = L.done(); if (!RP.test) { S.rest(); S.all().then(brew); return up; } if ($('ls')) $('ls').style.display = 'none';
    }).then(function () { window.__ready = true; try { sessionStorage.removeItem('slickwater:again'); } catch (e) {} }).catch(function (e) { console.error(e); L.fail('The game stopped while it was starting.'); });
  };
  ['pointerdown', 'touchend'].forEach(function (n) { window.addEventListener(n, function () { RP.Audio.init(); }, true); });   // (Safari counts the finger coming up as the tap)
  window.addEventListener('keydown', function () { RP.Audio.init(); }, { once: true });
  window.addEventListener('pagehide', function () { if (G.running && !RP.Run.cur) Game.keep(); });

  // ------------------------------------------------------------------ the test hook
  if (RP.test) {
    var held = {};
    window.__RP__ = {
      start: function (how) { return Game.play(how || 'new'); }, go: function (x, z, yaw, o) { return Game.go({ x: x, z: z, yaw: yaw || 0 }, o); }, tick: function () { tick(1 / 60); },
      step: function (n, dt) { dt = dt || 1 / 60; for (var i = 0; i < (n || 1); i++) { RP._fake = RP._fake || {}; for (var k in held) RP._fake[k] = held[k]; tick(dt); } if (R.stats.wide && !RP._noDraw && !G.loading) R.draw(0); return this.state(); },   // (counted: an ordinary frame)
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
