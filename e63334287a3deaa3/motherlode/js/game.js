/*
 * Idle Mine Tycoon: the screen. Draws the mine side-on on #view (a 560-unit-wide column, scaled to the screen and scrolled
 * up and down), the confetti and slacker arrows on #fxb (under the panels) and the flying coins on #fx (over
 * everything), runs the HUD, the upgrade panel, the menus, input, sound and saving. The rules and numbers are in
 * core.js and data.js; the drawings in art.js.
 *
 * FEEL. Every moment has a size, and its feedback is budgeted to match (see juice()):
 *   small   a tap, a level, a sale: a tap ring, a few particles, a floating number, the button squashes.
 *   medium  a x2 milestone, a hire, a goal: a toast in the HUD band, confetti under the panels, a short shake.
 *   large   a new shaft, a new mine, cashing in: the #cine banner, a flash, the camera glides or cuts under the
 *           flash, more confetti, a longer shake. Cashing in also rolls the income multiplier up and opens Star Powers.
 * The shake is "trauma": kick(0..1) adds some, it fades by itself and the offset is trauma squared along a smooth
 * wobble (never a new random jump each frame). Nothing pops in: floats, toasts and banners ease in and out.
 *
 * WORLD. x 0..560, y 0 = the ground. The surface (sky, headframe, pile, the railway, warehouse, truck) is above 0;
 * shaft i is the band i*170 .. (i+1)*170 below it (tunnel floor at +150). The lift column is x 14..118 on the left of
 * every shaft. The minecart runs on rails from the pile (x 124) to the truck (x 462).
 *
 * INPUT. A tap on a miner (or anywhere in a shaft) digs and chips a nugget; on the lift or the minecart sends it on a
 * trip (without its manager) or hurries it; on anyone slacking wakes them up; on a level button or a manager opens the
 * upgrade panel; on the Build sign builds the next shaft. Drag (or the mouse wheel, or the arrow keys) scrolls, with a
 * little glide when you let go. Slackers off the screen get an arrow at the edge; tapping it scrolls to them.
 *
 * CREW (the dock's Crew button): every department's status with quick hire and upgrade buttons, and the helpers
 * (Foreman, Supervisor, Power Planner, break room) with their switches. REWARDED ADS (../tycoon-ads.js): the
 * data-tycoon-ad buttons and the welcome card's "double it"; the game pauses and goes quiet while an ad plays.
 *
 * For the site's wallet: window.Motherlode = { core, save, store, ... } and a 'tycoon:ready' event on document once
 * the save is loaded; tycoon-shop.js attaches then. Shop buttons (data-tycoon-shop) only show when the shop is open.
 */
(function () {
  'use strict';
  var D = window.MLData, A = window.MLArt, T = window.Tycoon, AU = window.MLAudio;
  function L(s, v) { return A.L(s, v); }
  var money = function (n) { return T.money(n); };

  var WW = 560, ROW = 170, SURF = 390;
  var LX = 14, LW = 104;                                  // lift column
  var CRATE = { x: 128, w: 56, h: 34 };
  var WALK0 = 226, FACE = 488;                            // miners walk between here and the rock face
  var UPB = { x: 292, y: 22, w: 140, h: 52 };             // a shaft's level button, with its output under the level (relative to the row)
  var CRYS = FACE + 30;                                   // the middle of a crystal job's crystal, in the rock face
  var VEIN = [[FACE - 4, 130], [FACE + 15, 97], [FACE + 34, 130], [FACE + 53, 97]];   // where the bright spot of a gold vein (js/vein.js) can be, all under the shaft's number and share
  var MGR = { x: 162, y: 52, r: 27 };                     // a shaft's manager slot
  var LIFTB = { x: 8, y: -330, w: 124, h: 52 }, LIFTM = { x: 168, y: -306 };
  var YARDB = { x: 274, y: -258, w: 134, h: 52 }, YARDM = { x: 440, y: -232 };
  // With the phone sideways there is room beside the mine and none above it: the buttons of the lift and the minecart stand left and
  // right of the rails (place), so the view can start two shafts deep instead of up in the sky. SIDE: how far they reach out.
  var UPRIGHT = [LIFTB.x, LIFTB.y, LIFTM.x, LIFTM.y, YARDB.x, YARDB.y, YARDM.x, YARDM.y], SIDEWAYS = [-140, -72, -78, -108, 578, -72, 645, -108], SIDE = 146, HUT = -182;
  function place(land) { var p = land ? SIDEWAYS : UPRIGHT; LIFTB.x = p[0]; LIFTB.y = p[1]; LIFTM.x = p[2]; LIFTM.y = p[3]; YARDB.x = p[4]; YARDB.y = p[5]; YARDM.x = p[6]; YARDM.y = p[7]; }
  var PILE = { x: 124, w: 104 }, TRUCK = 450, RAIL0 = 120, RAIL1 = 466, RAILY = -12, FHOME = 252;

  // ---------------------------------------------------------------- save and core
  var store = T.store('motherlode:v2', 1, function (o) { return o; });
  var saved = null; try { saved = store.load(); } catch (e) {}
  var core = MLCore.create(saved);
  var S = function () { return core.S; };
  // Sound is off while an ad plays, while the tab is hidden, and for good once a newer tab has taken over this save.
  // It starts with the first tap or key and comes back by itself after a call or another app (tycoon.js).
  var snd = T.sound({ ctx: AU.ctx, start: AU.start, quiet: function () { return adPlaying; } });
  T.oneTab(store, snd.check);                                  // the tab opened last owns the save (tycoon.js)
  var set = core.S.set;
  function defSet() {
    set = core.S.set;
    var touch = matchMedia && matchMedia('(pointer: coarse)').matches;
    if (set.sfx == null) set.sfx = 0.7;
    if (set.music == null) set.music = 0.35;
    if (!set.gfx) set.gfx = touch ? 'med' : 'high';
    if (set.mode == null) set.mode = 1;
    T.sci = !!set.sci;
  }
  defSet();

  // ---------------------------------------------------------------- canvases and layout
  var view = document.getElementById('view'), fx = document.getElementById('fx'), fxb = document.getElementById('fxb');
  var g = view.getContext('2d'), gf = fx.getContext('2d'), gb = fxb.getContext('2d');
  var jobLn = q('#jobLn');                                // the line of today's jobs, under the goal
  var VW = 0, VH = 0, LAND = false, EL = 0, ER = 0, DPR = 1, SC = 1, OX = 0, OX0 = 0, camY = -SURF, vy = 0, trauma = 0;
  // Reduced motion (a setting of the device): no shaking, flashes or confetti here, no pulsing in the page's own styles.
  var calmQ = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  function calm() { return !!(calmQ && calmQ.matches); }
  function kick(a) { if (calm()) return; trauma = Math.min(1, Math.max(trauma, a)); }
  // with the side panel open, slide the mine left so the panel doesn't cover it (when there is room to the left)
  // With a panel open the mine moves left, but not so far that the box of the goal covers the lift's button (goalR: its right edge)
  var goalR = 0;
  function oxTarget() {
    if (!panel || panel.hidden || VW < 700 && !LAND) return OX0;
    if (LAND) return Math.max(EL + 6 + SIDE * SC, Math.min(OX0, (EL + VW - ER - Math.min(340, VW * 0.46) - 16 - WW * SC) / 2));
    var pw = Math.min(380, VW * 0.46) + 20;
    var room = VW - pw - WW * SC;
    return Math.max(8, Math.min(OX0, room, Math.max(room / 2, goalR + 10 - LIFTB.x * SC)));
  }
  var TOPPAD = 130, BOTPAD = 96;
  function q(sel) { return document.querySelector(sel); }
  function gfx() { return set.gfx || 'med'; }
  function partMul() { return gfx() === 'low' ? 0.35 : gfx() === 'med' ? 0.7 : 1; }
  function resize() {
    var home = Math.abs(camY - homeCam()) < 4;          // looking at the top of the mine: still so once the phone is turned
    VW = innerWidth; VH = innerHeight;
    var dp = window.devicePixelRatio || 1;
    DPR = gfx() === 'low' ? 1 : gfx() === 'med' ? Math.min(1.5, dp) : Math.min(2, dp);
    [view, fx, fxb].forEach(function (c) { c.width = Math.round(VW * DPR); c.height = Math.round(VH * DPR); });
    var land = LAND = T.low();
    TOPPAD = land ? 52 : VW < 700 ? (second ? 148 + Math.max(0, Math.min(18, VH - 780)) : 118) : 124;   // a tall phone has room for a toast under the box
    BOTPAD = land ? 10 : 92;
    SC = Math.max(0.5, Math.min(VW / WW, (VH - TOPPAD - BOTPAD) / (SURF + 2 * ROW - 60), 1.2));
    OX0 = (VW - WW * SC) / 2;
    place(land);
    if (land) {                                          // the mine with its two buttons in the middle of what the notch (EL, ER) and the bar on the right leave
      var nt = T.notch(); EL = nt.l; ER = nt.r;
      SC = Math.max(0.4, Math.min((VW - 86 - EL - ER) / (WW + 2 * SIDE + 10), Math.max(0.5, (VH - TOPPAD) / 520), 1));
      OX0 = Math.max(EL + 6 + SIDE * SC, EL + (VW - 86 - EL - ER - WW * SC) / 2);
    }
    OX = oxTarget();
    if (home) camY = homeCam(); clampCam();
  }
  function minCam() { return -SURF - TOPPAD / SC + 6; }
  // the rows below the grass: the shafts, then the sign for the next one, or the Golden Headframe's once this mine is full
  function rowsShown(m) { var M = S().mines[m]; return M.shafts.length + (M.shafts.length < D.MINES[m].shafts || core.towerCost() ? 1 : 0); }
  // and under them the way into the dig, once there is one
  function caveRow() { return S().dig ? rowsShown(S().cur) : -1; }
  function maxCam() { var bottom = (rowsShown(S().cur) + (S().dig ? 1 : 0)) * ROW + 60, pad = BOTPAD; if (panel && !panel.hidden && VW < 700 && !LAND) pad = VH * 0.67; return Math.max(minCam(), bottom - (VH - pad) / SC); }
  // the top of the mine; with the phone sideways from the hut's roof down, just under the goal box
  function homeCam() { if (LAND) return Math.max(minCam(), Math.min(maxCam(), HUT - (boxB + 4) / SC)); return Math.max(minCam(), Math.min(maxCam(), 175 - (VH - BOTPAD) / SC, boxed() ? LIFTB.y - (boxB + 5) / SC : 1e9)); }
  function boxed() { return !!panel && !panel.hidden && VW >= 700 && oxTarget() + LIFTB.x * SC < goalR; }   // no room beside it: then the button goes under the box
  function clampCam() { camY = Math.max(minCam(), Math.min(maxCam(), camY)); }
  function toWorld(px, py) { return { x: (px - OX) / SC, y: py / SC + camY }; }
  function toScreen(x, y) { return { x: OX + x * SC, y: (y - camY) * SC }; }

  // ---------------------------------------------------------------- effects
  var parts = [], floats = [], coins = [], confetti = [], rings = [], vis = {}, hits = [], tNow = 0;
  function backOut(x) { x = Math.max(0, Math.min(1, x)) - 1; return Math.max(0, 1 + 2.7 * x * x * x + 1.7 * x * x); }   // never a hair below 0 (it sizes arcs)
  function cubeOut(x) { x = 1 - Math.max(0, Math.min(1, x)); return 1 - x * x * x; }
  // a button that was just used squashes and springs back: squash(key) is its stretch now (0 at rest)
  function bump(key, a) { V(key).sq = a == null ? 1 : a; }
  function squash(key, dt) { var v = vis[key]; if (!v || !(v.sq > 0)) return 0; v.sq = Math.max(0, v.sq - dt * 4.5); return Math.sin(v.sq * Math.PI) * 0.16; }
  function ring(x, y, col) { rings.push({ x: x, y: y, t: 0, col: col || '#fff' }); if (rings.length > 12) rings.shift(); }
  function V(key) { return vis[key] || (vis[key] = { sw: 0, ang: 0, last: 0 }); }
  function burst(x, y, n, cols, sp) {
    n = Math.round(n * partMul());
    for (var i = 0; i < n; i++) {
      var a = -Math.PI / 2 + (Math.random() - 0.5) * 2.6, v = (sp || 160) * (0.4 + Math.random());
      parts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.6 + Math.random() * 0.5, t: 0, col: cols[i % cols.length], s: 3 + Math.random() * 5, r: Math.random() * 6, spark: Math.random() < 0.3 });
    }
  }
  var pic = TycoonIcons.html; TycoonIcons.page();          // the little pictures: emoji in the texts, drawn by ../tycoon-icons.js
  // money that comes in at one place: while the last "+$" is still by its start the new one is added to it, as two of them can't be read
  var paid = {};
  function payFloat(at, x, y, cash, size, say, col) {
    say = say || function (n) { return '+' + money(n); };
    var p = paid[at], f = p && p.f; if (f && f.t < 0.6 && floats.indexOf(f) >= 0) { p.sum += cash; f.txt = say(p.sum); f.t = Math.min(f.t, 0.1); f.size = Math.max(f.size, size); return; }
    floatText(x, y, say(cash), col || '#ffe14a', size); paid[at] = { f: floats[floats.length - 1], sum: cash };
  }
  // the levels just bought at one button, added up the same way: "+7 LV", not seven on top of each other
  function saysLv(n) { return '+' + n + ' ' + L('LV'); }
  function floatText(x, y, txt, col, size) { floats.push({ x: x, y: y, txt: txt, col: col || '#ffe14a', size: size || 26, t: 0, life: 1.25 }); if (floats.length > 40) floats.shift(); }
  function cashTarget() { var r = q('#coin').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }
  function flyCoins(wx, wy, n) {
    var p = toScreen(wx, wy), tg = cashTarget();
    n = calm() ? 1 : Math.max(1, Math.round(n * (gfx() === 'low' ? 0.5 : 1)));
    for (var i = 0; i < n; i++) {
      coins.push({ x0: p.x + (Math.random() - 0.5) * 30, y0: p.y + (Math.random() - 0.5) * 20, cx: p.x + (Math.random() - 0.5) * 160, cy: Math.min(p.y, tg.y) - 60 - Math.random() * 120,
        x1: tg.x, y1: tg.y, t: -i * 0.06, dur: 0.6 + Math.random() * 0.25, spin: Math.random() * 6 });
    }
    if (coins.length > 120) coins.splice(0, coins.length - 120);
  }
  // Confetti. From the top of the screen, or bursting up from (x, y) in screen pixels. `top` draws it over the
  // panels too (the biggest moments only); `star` makes gold stars of it. At most 260 pieces fly at once.
  function party(n, x, y, top, star) {
    if (calm()) return;
    n = Math.round((n || 80) * partMul());
    var cols = ['#ff4f8b', '#ffd21f', '#6be04a', '#3fb6ff', '#b04dff', '#ff8a1f'];
    for (var i = 0; i < n; i++) {
      var px = x == null ? Math.random() * VW : x, py = y == null ? -10 : y;
      var a = x == null ? Math.PI / 2 : -Math.PI / 2 + (Math.random() - 0.5) * 2.4, v = x == null ? 60 + Math.random() * 120 : 250 + Math.random() * 350;
      confetti.push({ x: px, y: py, vx: Math.cos(a) * v + (Math.random() - 0.5) * 60, vy: Math.sin(a) * v, r: Math.random() * 6, vr: (Math.random() - 0.5) * 12, col: star ? (i % 3 ? '#ffd21f' : '#fff7b0') : cols[i % cols.length], w: 6 + Math.random() * 6, h: 4 + Math.random() * 4, t: -Math.random() * (x == null ? 0.5 : 0), life: 2.2 + Math.random(), top: !!top, star: !!star });
    }
    if (confetti.length > 260) confetti.splice(0, confetti.length - 260);
  }
  // ---------------------------------------------------------------- the banner for big moments
  var cineEl = q('#cine'), cineT = 0, cineTill = 0;
  function flash() { if (calm()) return; cineEl.hidden = false; cineEl.classList.remove('flash'); void cineEl.offsetWidth; cineEl.classList.add('flash'); clearTimeout(cineT); cineT = setTimeout(cineOff, 700); }
  function cineOff() { if (cineEl.classList.contains('go')) return; cineEl.hidden = true; cineEl.classList.remove('flash'); }
  // kicker (small label), title (big), sub (one line under it). o: { sec, sm (smaller, higher up), star (gold), flash,
  // side (in the rock left of the mine when there is room for it, so what is new stays in sight) }
  function cine(kicker, title, sub, o) {
    o = o || {};
    q('#cineK').textContent = kicker || ''; q('#cineT').innerHTML = pic(esc(title || '')); q('#cineS').textContent = sub || '';
    cineEl.hidden = false; cineEl.className = ''; void cineEl.offsetWidth;
    var room = o.side && !LAND ? oxTarget() - EL - 24 : 0, side = room >= 300; if (side) cineEl.style.setProperty('--cw', Math.min(400, room) + 'px');
    var sec = o.sec || 2.4; cineEl.style.setProperty('--cd', sec + 's');
    cineTill = Date.now() + sec * 1000 + 60; if (LAND && backToast()) nextToast();   // (a low screen: the banner lies over the messages, so they come after it)
    cineEl.className = 'go' + (o.sm ? ' sm' : '') + (side ? ' side' : '') + (o.star ? ' star' : '') + (o.flash ? ' flash' : '');
    clearTimeout(cineT); cineT = setTimeout(function () { cineEl.className = ''; cineEl.hidden = true; }, sec * 1000 + 60);
  }
  // a number that counts up in an element (the welcome card, the Stars card)
  function roll(el, from, to, ms, fmt) {
    var t0 = performance.now();
    (function step(now) { if (!el.isConnected) return; var u = Math.min(1, (now - t0) / ms); el.textContent = fmt(from + (to - from) * cubeOut(u)); if (u < 1) requestAnimationFrame(step); })(t0);
  }
  function buzz(ms) { if (bodyTouch && navigator.vibrate) try { navigator.vibrate(ms || 10); } catch (e) {} }
  var bodyTouch = false;

  // ---------------------------------------------------------------- the dig, on its own screen (digview.js)
  var dv = MLDigView({ core: function () { return core; }, money: money, sharp: function () { return gfx() === 'low' ? 1.25 : 2; }, L: L, calm: calm, save: function () { save(); }, cine: cine,
    party: function (n, x, y) { party(n, x, y, true); }, closed: function () { tq.forEach(function (x) { x.at = Date.now(); }); if (!tBusy) nextToast(); updateHud(true); } });

  // ---------------------------------------------------------------- core events → juice
  var cashPop = 0;
  // while the dig fills the screen the mine keeps working, but quietly
  var QUIET = /^(sale|nugget|dump|load|cart|unload|up|foreman|slack|slackEnd|wake|ability|chip|crystal|veinNew|veinHit|vein)$/;
  // what the Foreman did by himself, at most once in a while: after a cash-in he may build ten shafts in a row
  var foreSaid = -99;
  function foreSays(tx, m) { if (tNow - foreSaid < 12) return; foreSaid = tNow; toast('📋 ' + tx, L(D.MINES[m].name), 'gold'); }
  function juice(e) {
    var m = S().cur;
    if (dv.isOpen()) { if (QUIET.test(e.k)) { dirty = true; return; } dv.event(e); }
    switch (e.k) {
      case 'sale':
        if (e.m !== m) return;
        if (e.echo) { floatText(TRUCK - 20, -128, L('Echo x{n}!', { n: D.MINES[e.m].rule.pays }), '#ff9ad5', 30); ring(TRUCK - 20, -60, '#ff9ad5'); burst(TRUCK - 20, -70, 18, ['#ff9ad5', '#b8f4ff', '#fff'], 280); }
        payFloat('truck', TRUCK - 20, -90, e.cash, e.echo ? 32 : 24);
        flyCoins(TRUCK - 20, -60, 1 + Math.min(3, Math.floor(Math.log10(1 + e.cash) / 3)));
        V('truck').b = 1;
        AU.play('cash', Math.random());
        break;
      case 'nugget':
        if (e.m !== m || inVein) return;
        var sx = minerX(m, e.i, 0) + 20, sy = e.i * ROW + 96;
        payFloat('s' + e.i, sx, sy - 40, e.cash, 22);
        flyCoins(sx, sy - 20, 1);
        break;
      case 'dump': if (e.m === m) burst(CRATE.x + CRATE.w / 2, e.i * ROW + 150 - CRATE.h, 5, [oreOf(m, e.i).col, oreOf(m, e.i).hi], 90); break;
      case 'load': if (e.m === m) AU.play('chunk', 0.3); break;
      case 'cart': if (e.m === m) { AU.play('chunk', 0.5); var tx0 = trainX(m); burst(tx0 + 30, RAILY - 30, 5, ['#fff', oreOf(m, 0).col], 110); } break;
      case 'unload': if (e.m === m) { burst(PILE.x + PILE.w / 2, -20, 6, ['#fff', oreOf(m, 0).col], 120); AU.play('chunk', 0.6); } break;
      case 'up':
        var w = btnWorld(e.m, e.kind, e.i);
        if (w && e.m === m) { payFloat('lv' + e.kind + (e.i || 0), w.x + w.w / 2, w.y - 6, e.n, 24, saysLv, '#9dff6a'); burst(w.x + w.w / 2, w.y + 10, 10, ['#9dff6a', '#fff', '#ffd21f'], 200); }
        // a held Upgrade button climbs a semitone a level, up to an octave
        var nowB = performance.now(); buyRun = nowB - buyAt < 600 ? Math.min(12, buyRun + 1) : 0; buyAt = nowB;
        AU.play(e.n >= 10 ? 'big' : 'buy', buyRun ? buyRun / 2 : Math.random()); buzz(10);
        if (e.m === m) bump('b' + e.kind + (e.i || 0));
        if (e.ms) {
          kick(0.45); party(50); AU.play('milestone');
          if (w && e.m === m) { ring(w.x + w.w / 2, w.y + w.h / 2, '#ffd21f'); burst(w.x + w.w / 2, w.y + 10, 16, ['#ffd21f', '#fff', '#ff8a1f'], 300); }
          toast(e.kind === 'shaft' ? L('Output x2!') : L('Load x2!'), L('{n} reached level {l}', { n: deptName(e.m, e.kind, e.i), l: e.L }), 'gold');
        } else if (e.n >= 10) kick(0.22);
        dirty = true; refreshPanel(); break;
      case 'build':
        // the Foreman built it: said, but the picture stays where the player is looking
        if (e.by === 'fore') { if (e.m === m) { AU.play('build'); burst(320, e.i * ROW + 90, 24, ['#c98a4b', '#ffd21f', '#fff'], 300); } foreSays(L('The Foreman built Shaft {n}', { n: e.i + 1 }), e.m); dirty = true; refreshPanel(); refreshCard(); break; }
        AU.play('build'); buzz(30);
        if (e.m === m) {
          kick(0.65); party(60);
          burst(320, e.i * ROW + 90, 30, ['#c98a4b', '#ffd21f', '#fff'], 320);
          cine(L('New shaft'), L('Shaft {n}', { n: e.i + 1 }), L('{o}: each level digs {x} times as much as in the shaft above', { o: L(oreOf(m, e.i).name), x: D.SHAFT.PG }), { sm: true, side: true, sec: 1.9 });
          scrollTo(e.i * ROW + ROW / 2);
        }
        dirty = true; refreshPanel(); break;
      case 'hire':
        if (e.by === 'fore') { if (e.m === m) AU.play('hire'); foreSays(e.kind === 'shaft' ? L('The Foreman hired a manager for Shaft {n}', { n: e.i + 1 }) : e.kind === 'lift' ? L('The Foreman hired a lift operator') : L('The Foreman hired a minecart driver'), e.m); dirty = true; refreshPanel(); refreshCard(); break; }
        AU.play('hire'); buzz(20); party(24); kick(0.25);
        toast(e.kind === 'shaft' ? L('Manager hired!') : e.kind === 'lift' ? L('Lift operator hired!') : L('Minecart driver hired!'),
          e.kind === 'shaft' ? L('Shaft {n} now digs by itself, even while you’re away.', { n: e.i + 1 }) : e.kind === 'lift' ? L('The lift now runs by itself, even while you’re away.') : L('The minecart now runs by itself, even while you’re away.'), 'gold');
        dirty = true; refreshPanel(); refreshCard(); break;
      case 'hand':
        AU.play('hire'); buzz(15);
        if (e.m === m) { var hn = core.miners(S().mines[m].shafts[e.i].L) + e.n + core.extraHands(m, e.i), hx = minerX(m, e.i, Math.max(0, hn - 1), hn); burst(hx, e.i * ROW + 110, 16, ['#6fe0ff', '#fff', '#ffd21f'], 220); floatText(hx, e.i * ROW + 60, '+' + Math.round(D.HANDS.bonus * 100) + '%', '#8fe0ff', 24); }
        refreshPanel(true); break;
      case 'helper':
        AU.play('hire'); buzz(20); party(24);
        toast(helperName(e.type) + ' · ' + L('Level {n}', { n: e.L }), helperLine(e.type, e.m), 'gold');
        refreshCard(1); break;
      case 'foreman': if (e.m === m) foremanGo(e.kind, e.i); break;
      case 'slack':
        if (e.m === m) { var sp0 = slackPos(m, e.kind, e.i); V('slk' + e.kind + e.i).pop = 1; if (sp0 && onScreen(sp0.y)) AU.play('yawn'); }
        if (e.first) toast(L('Slacker!'), L('Someone sat down on the job. Tap them to get them back to work!'), 'pink');
        refreshCard(); break;
      case 'slackEnd': refreshCard(); break;
      case 'wake':
        if (e.m === m) {
          var wp = slackPos(m, e.kind, e.i);
          if (wp) {
            burst(wp.x, wp.y, e.auto ? 8 : 18, ['#ffd21f', '#8fe0ff', '#fff', '#6be04a'], 260);
            floatText(wp.x, wp.y - 40, e.auto ? '📣 ' + L('Back to work!') : L('Back to work!'), '#ffe14a', e.auto ? 20 : 26);
            floatText(wp.x + 50, wp.y - 6, '×2', '#8fe0ff', 30);
            V('wk' + e.kind + e.i).t = D.SLACK.wakeBurst;
          }
          if (e.auto) AU.play('whistle'); else { AU.play('wake'); buzz(25); kick(0.25); }
        }
        refreshCard(); break;
      case 'ability': AU.play('power'); kick(0.35); refreshPanel(); break;
      case 'goal':
        AU.play('goal'); party(30); buzz(20);
        toast(L('Goal done!') + (e.cash > 0 ? ' +' + money(e.cash) : ''), '', 'gold');
        var gb = q('#goal'); gb.classList.remove('done'); void gb.offsetWidth; gb.classList.add('done');
        flyCoins((WW / 2), camY + 200 / SC, 8);
        break;
      case 'trophy': AU.play('trophy'); toast('🏆 ' + (e.n > 1 ? L('{n} new trophies', { n: e.n }) : L('Trophy: {n}', { n: L(e.t.name) })), e.t.sec ? '+' + money(e.cash) : L('+2% income for good'), 'pink'); break;
      case 'mine':
        // large: the camera cuts to the new mine under a flash, and the banner says what it is worth
        AU.play('welcome'); AU.play('build'); buzz(40); kick(0.8); party(140, null, null, true);
        vis = {}; camGoal = null; vy = 0; camY = homeCam(); dirty = true;
        cine(L('New mine'), L(D.MINES[e.m].name), L('Ore here is worth {x} times more than in {n}', { x: T.fmt(D.MINES[e.m].mult / D.MINES[e.m - 1].mult), n: L(D.MINES[e.m - 1].name) }), { flash: true, sec: 2.8 });
        if (D.MINES[e.m].ruleTx) toast(L(D.MINES[e.m].name), L(D.MINES[e.m].ruleTx), 'gold');
        break;
      case 'full':
        AU.play('milestone'); buzz(40); kick(0.7); party(110);
        if (e.m === m) cine(L('Every shaft built'), L(D.MINES[e.m].name), L('+{p}% here and +{q}% in every other mine, for good. Cashing in keeps it.', FULLP), { flash: true, sec: 3 });
        break;
      case 'digNew': toast(L('Old bones under the mine!'), L('Tap the bone line up here to dig them up.'), 'gold'); updateHud(true); break;
      case 'digMore': if (e.first) { toast(L(e.first > 1 ? 'Something sparkles under the mine!' : 'Something shines under the mine!'), L(e.first > 1 ? 'Bones of crystal. Tap the bone line up here.' : 'Bones of gold. Tap the bone line up here.'), 'gold'); updateHud(true); } break;
      case 'tower':
        var big = core.towerAdd(e.L) > D.TOWER.per;
        AU.play('build'); AU.play('milestone'); buzz(50); kick(big ? 0.9 : 0.6); party(big ? 220 : 120, null, null, true);
        cine(L('Golden Headframe'), L('Floor {n}', { n: e.L }), L('All income +{p}%, for good. It stays when you cash in.', { p: Math.round(core.towerAdd(e.L) * 100) }), { flash: true, sec: 2.6 });
        camGoal = minCam(); dirty = true; break;
      case 'prestige': prestigeShow(e); break;
      case 'power':
        AU.play('power'); AU.play('buy', 3); buzz(20);
        justGot = { id: e.id, at: Date.now() }; refreshCard(1);
        break;
      case 'boost': AU.play('power'); party(24); break;
      // today's jobs (js/jobs.js): a tap on the crystal, the crystal in pieces, a job finished
      case 'chip': if (e.m === m) { V('crys').hit = 1; burst(CRYS, e.i * ROW + 86, 5, ['#fff', '#7df0ff', '#c79bff'], 190); } break;
      case 'crystal':
        if (e.m !== m) return;
        AU.play('big'); buzz(25); kick(0.3);
        ring(CRYS, e.i * ROW + 86, '#7df0ff'); burst(CRYS, e.i * ROW + 86, 26, ['#fff', '#7df0ff', '#c79bff', '#ff9ad5'], 340);
        var cj = core.jobs.wants('crystal'); floatText(CRYS - 70, e.i * ROW + 60, cj ? core.jobs.count(cj) : L('Finished'), '#c8fbff', 30);
        break;
      // a gold vein (js/vein.js): a new one, a tap on it, wide open
      case 'veinNew': AU.play('power'); toast(L('Shaft {n} hit gold!', { n: e.i + 1 }), !veinSaid++ ? L('Tap the gold to crack it open. The bright spot counts three times.') : L('Crack it open: it pays {n} minutes of income.', { n: core.veinSec() / 60 }), 'gold'); break;
      case 'veinHit':
        if (e.m !== m) return;
        var vv = V('vein'), vp = VEIN[vv.spot || 0]; vv.hit = 1; vv.run = e.on ? Math.min(12, (vv.run || 0) + 1) : 0;
        AU.play(e.on ? 'bit' : 'pick', e.on ? vv.run / 12 : Math.random()); buzz(e.on ? 14 : 8);
        burst(vp[0], e.i * ROW + vp[1], e.on ? 12 : 4, ['#ffe14a', '#fff', '#ffb21f'], e.on ? 300 : 170);
        if (e.cash) { floatText(FACE - 60, e.i * ROW + 100, '+' + money(e.cash), '#ffe14a', 30); flyCoins(FACE + 20, e.i * ROW + 80, 5); kick(0.25); }
        break;
      case 'vein':
        AU.play('big'); AU.play('milestone'); buzz(60); flyCoins(FACE + 20, e.i * ROW + 86, 16);
        if (e.m !== m) return;
        kick(0.55); party(70); ring(FACE + 20, e.i * ROW + 86, '#ffe14a'); burst(FACE + 20, e.i * ROW + 86, 34, ['#ffe14a', '#fff', '#ffb21f', '#ff8a1f'], 420);
        floatText(FACE - 130, e.i * ROW + 112, '+' + money(e.cash), '#ffe14a', 46); dirty = true; break;
      case 'daily':
        if (e.first) { toast(L("Today's jobs"), TycoonJobs.says(e, core.jobs)[0], 'gold'); break; }
        AU.play('trophy'); party(e.all ? 110 : 45); buzz(30);
        var ds = TycoonJobs.says(e, core.jobs); toast('✓ ' + e.title, ds[0], 'gold'); if (ds[1]) toast('⭐ ' + ds[1], L('They count like any other Stars.'), 'gold');
        updateHud(true); break;
      case 'grant': AU.play('cash'); flyCoins(WW / 2, camY + 300 / SC, 14); party(30); break;
    }
  }
  core.on(juice);
  var buyRun = 0, buyAt = 0, veinSaid = 0, inVein = false;
  // Cashing in, the biggest moment in the game: a flash covers the reset, gold stars rain, the banner counts the
  // income multiplier up from what it was to what it is now, and then the Stars card opens to spend them.
  function prestigeShow(e) {
    closePanel(); vis = {}; camGoal = null; vy = 0; camY = homeCam(); dispCash = S().cash; dirty = true;
    coins.length = floats.length = 0; tq.length = 0; var old = toasts.firstChild; if (old) old.classList.add('out');   // what the toasts were about is gone
    AU.play('welcome'); AU.play('milestone'); buzz(60); kick(1);
    party(170, null, null, true, true);
    if (S().stats.prest === 1) toast('🤝 ' + L('Two of your crew came along!'), L('Shaft 1 and the lift run by themselves from now on.'), 'gold', 4);
    cine('+' + T.fmt(e.gain) + ' ⭐', 'x' + multTx(e.from), L('All income, for good. Now do it again, faster!'), { flash: true, star: true, sec: 3.2 });
    setTimeout(function () { roll(q('#cineT'), e.from, e.to, 1100, function (v) { return 'x' + multTx(v); }); }, 450);
    setTimeout(function () { party(80, VW / 2, VH * 0.55, true, true); AU.play('big'); }, 1500);
    setTimeout(function () { if (modalEl.hidden && canBuyPower()) openStars(); }, 3300);
  }
  function multTx(v) { return v < 100 ? (Math.round(v * 10) / 10).toString() : T.fmt(Math.round(v)); }
  function pctTx(x) { var p = x * 100; return (p >= 99.5 ? '100' : p >= 10 ? Math.round(p) : p >= 1 ? p.toFixed(1) : p > 0 ? '<1' : '0') + '%'; }
  function canBuyPower() { var left = core.starsLeft(); return D.POWER_ORDER.some(function (id) { var c = core.powerCost(id); return c && c <= left; }); }

  // ---------------------------------------------------------------- helpers for drawing
  function oreOf(m, i) { var MD = D.MINES[m]; return D.ORES[MD.ores[Math.min(i, MD.ores.length - 1)]]; }
  function oreIdx(m, i) { var MD = D.MINES[m]; return MD.ores[Math.min(i, MD.ores.length - 1)]; }
  function deptName(m, kind, i) { return kind === 'shaft' ? L('Shaft {n}', { n: i + 1 }) : kind === 'lift' ? L('The lift') : L('The minecart'); }
  function spdTx(v) { return v.toFixed(2) + 'x'; }
  function helperName(t) { return t === 'fore' ? L('The Foreman') : t === 'sup' ? L('The Supervisor') : t === 'plan' ? L('The Power Planner') : L('Break room'); }
  function helperLine(t, m) {
    var H = D.HELP[t], Lv = core.helpLevel(t, m) || 1;
    if (t === 'fore' && H.buys[Lv - 1] === 1) return L('Buys an upgrade for the slowest part every {s} s.', { s: H.every[Lv - 1] });
    if (t === 'fore') return L('Buys an upgrade for the slowest part every {s} s (up to {n} levels at a time).', { s: H.every[Lv - 1], n: H.buys[Lv - 1] });
    if (t === 'sup') return L('Wakes anyone slacking after {s} s.', { s: H.delay[Lv - 1] });
    if (t === 'plan') return L('Managers use their powers by themselves when they’re ready.');
    return L('Workers here slack {x} times less often, for {s} s at most.', { x: H.mult[Lv - 1], s: H.dur[Lv - 1] });
  }
  // The minecart train: how many wagons, how long each is drawn, and where its left end is now.
  function trainInfo(m) { var y = S().mines[m].yard, n = core.wagons(y.L), ww = n <= 2 ? 40 : n <= 4 ? 32 : 26; return { n: n, ww: ww, len: A.trainLen(n, ww) }; }
  function trainX(m) {
    var y = S().mines[m].yard, ti = trainInfo(m), x0 = RAIL0 + 6, x1 = RAIL1 - 4 - ti.len, run = D.YARD.run;
    var p = y.ph === 'go' || y.ph === 'back' ? Math.max(0, Math.min(1, 1 - y.t / run)) : 0, e = p * p * (3 - 2 * p);
    return y.ph === 'go' ? x0 + (x1 - x0) * e : y.ph === 'sell' ? x1 : y.ph === 'back' ? x1 + (x0 - x1) * e : x0;
  }
  // Where a slacker is drawn (world), for the bubble, the wake effects and the edge arrows.
  function slackPos(m, kind, i) {
    var M = S().mines[m]; if (!M) return null;
    if (kind === 'shaft') return M.shafts[i] ? { x: WALK0 + 24, y: i * ROW + 112 } : null;
    if (kind === 'lift') return { x: LX + LW / 2, y: stopBottom(M.lift.y) - 56 };
    var ti = trainInfo(m); return { x: trainX(m) + ti.len - 10, y: RAILY - 40 };
  }
  function onScreen(wy) { return wy > camY - 20 && wy < camY + VH / SC + 20; }
  function btnWorld(m, kind, i) {
    if (kind === 'shaft') return { x: UPB.x, y: i * ROW + UPB.y, w: UPB.w, h: UPB.h };
    if (kind === 'lift') return LIFTB; return YARDB;
  }
  // where miner k of n digs: 36 apart, closer together when a shaft has more than six (hired hands)
  function minerX(m, i, k, n) { var st = n > 6 ? 200 / (n - 1) : 36; return FACE - 24 - k * st; }
  function stopBottom(y) { return y <= 1 ? -6 + y * 156 : 150 + (y - 1) * ROW; }
  function addHit(x, y, w, h, fn, pri) {
    if (pri >= 2) { var ax = Math.max(0, 42 / SC - w) / 2, ay = Math.max(0, 42 / SC - h) / 2; x -= ax; w += 2 * ax; y -= ay; h += 2 * ay; }   // (a small screen shrinks the mine, not your thumb)
    hits.push({ x: x, y: y, w: w, h: h, fn: fn, pri: pri || 0 }); }

  // ---------------------------------------------------------------- drawing
  var dirty = true, sunT = 0, rockId = '', rockPat = null, TREES = [-120, -250, -390, -540, 670, 800, 950, 1100];
  function draw(dt) {
    var m = S().cur, MD = D.MINES[m], pal = MD.pal, M = S().mines[m];
    hits = [];
    g.setTransform(DPR, 0, 0, DPR, 0, 0);
    var sh = trauma * trauma * (gfx() === 'low' ? 0.5 : 1);
    var shx = sh ? 9 * sh * (Math.sin(tNow * 53) + Math.sin(tNow * 31 + 1.3)) * 0.5 : 0, shy = sh ? 7 * sh * (Math.sin(tNow * 47 + 0.7) + Math.sin(tNow * 37 + 2.1)) * 0.5 : 0;
    var k = DPR * SC;
    g.setTransform(k, 0, 0, k, DPR * (OX + shx), DPR * (-camY * SC + shy));
    var left = -OX / SC - 20, right = (VW - OX) / SC + 20, top = camY - 20, bot = camY + VH / SC + 20;
    // sky
    if (top < 0) {
      var sk = g.createLinearGradient(0, -SURF - 200, 0, 0); sk.addColorStop(0, pal.sky[0]); sk.addColorStop(1, pal.sky[1]);
      g.fillStyle = sk; g.fillRect(left, Math.min(top, -SURF - 200), right - left, -Math.min(top, -SURF - 200));
      if (MD.night) { if (gfx() !== 'low') A.nightStars(g, left, -SURF - 60, right - left, 300, tNow, 46); A.moon(g, 470, -SURF + 70, 30); }
      else A.sun(g, 470, -SURF + 70, 34, tNow);
      // clouds drift
      if (gfx() !== 'low') for (var c = 0; c < 5; c++) {
        var cx = ((c * 230 + tNow * (8 + c * 3)) % (right - left + 300)) + left - 150;
        A.cloud(g, cx, -SURF + 40 + (c % 3) * 34 - camY * 0.05, 0.55 + (c % 2) * 0.25, MD.night ? 0.22 : 0.95);
      }
      // hills (a little parallax)
      var par = (camY - minCam()) * 0.25;
      g.fillStyle = pal.hill2; g.beginPath(); g.moveTo(left, 0);
      for (var x = left; x <= right + 40; x += 40) g.lineTo(x, -96 - Math.sin(x * 0.012 + 1) * 30 + par * 0.5);
      g.lineTo(right, 0); g.closePath(); g.fill();
      g.fillStyle = pal.hill; g.beginPath(); g.moveTo(left, 0);
      for (x = left; x <= right + 40; x += 30) g.lineTo(x, -54 - Math.sin(x * 0.02) * 18 + par * 0.3);
      g.lineTo(right, 0); g.closePath(); g.fill();
      g.lineWidth = 3; g.strokeStyle = 'rgba(42,24,64,.25)'; g.stroke();
    }
    // scenery beside the mine (fills the sides on a wide screen)
    if (top < 0) {
      var kind = MD.tree || (MD.id === 'frost' ? 'pine' : MD.id === 'ruby' ? 'cactus' : 'round');
      TREES.forEach(function (tx, j) { if (tx > left - 80 && tx < right + 80) A.tree(g, tx, -8, 0.9 + (j % 3) * 0.18, j % 3 === 1 && kind === 'round' ? 'pine' : kind, pal); });
      var fl = ['#ff4f8b', '#ffffff', '#b04dff', '#ff8a1f'];
      if (MD.flowers !== false) for (var fx2 = Math.floor(left / 46) * 46; fx2 < right; fx2 += 46) { if (fx2 > 100 && fx2 < 520) continue; A.flower(g, fx2 + 10, -8, fl[(Math.abs(fx2) / 46 | 0) % 4]); }
    }
    // ground and rock
    if (rockId !== MD.id) { rockId = MD.id; rockPat = g.createPattern(A.rockTile(pal, MD.id), 'repeat'); }
    g.fillStyle = rockPat; g.fillRect(left, 0, right - left, Math.max(0, bot));
    // what is buried in it, on both sides of the mine (js/deep.js)
    if (bot > 0) MLDeep.draw(g, { m: m, id: MD.id, pal: pal, left: left, right: right, top: top, bot: bot, x0: LX, x1: WW, row: ROW, k: k, t: calm() || gfx() === 'low' ? 1.3 : tNow, calm: calm() || gfx() === 'low', rows: M.shafts.length,
      trees: MD.tree || MD.id === 'frost' ? null : TREES, ore: function (i) { return oreOf(m, i); }, hit: calm() || gfx() === 'low' ? null : addHit, tap: function (x, y, kind, cols) { AU.play(kind === 'geode' || kind === 'ice' ? 'lamp' : kind === 'pool' ? 'brush' : 'chunk', 0.8); burst(x, y + (cols ? 0 : 14), cols ? 8 : 5, cols || [pal.rock[0], pal.rock[2], pal.dirt], 160); } });
    g.fillStyle = pal.dirt; g.fillRect(left, 0, right - left, 16);
    g.fillStyle = pal.grass; g.fillRect(left, -12, right - left, 14);
    g.strokeStyle = A.INK; g.lineWidth = 3; g.beginPath(); g.moveTo(left, -12); g.lineTo(right, -12); g.stroke();
    g.fillStyle = A.shade(pal.grass, -0.15);
    for (x = Math.floor(left / 26) * 26; x < right; x += 26) { g.beginPath(); g.moveTo(x, -12); g.lineTo(x + 6, -22); g.lineTo(x + 12, -12); g.fill(); }
    // lift column
    var shown = rowsShown(m), depth = M.shafts.length;
    g.fillStyle = A.shade(pal.tunnel, -0.2);
    A.rr(g, LX, -10, LW, depth * ROW + 10 - 6, 10); g.fill(); g.lineWidth = 4; g.strokeStyle = A.INK; g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.15)'; g.lineWidth = 4;
    g.beginPath(); g.moveTo(LX + 12, -8); g.lineTo(LX + 12, depth * ROW - 8); g.moveTo(LX + LW - 12, -8); g.lineTo(LX + LW - 12, depth * ROW - 8); g.stroke();
    // shafts
    var r0 = Math.max(0, Math.floor(top / ROW) - 1), r1 = Math.min(shown - 1, Math.ceil(bot / ROW) + 1);
    for (var i = r0; i <= r1; i++) {
      if (i < M.shafts.length) drawShaft(m, i, dt);
      else if (M.shafts.length < MD.shafts) drawBuild(m, i);
      else drawTowerSign(i);
    }
    var cr = caveRow(); if (cr >= 0 && cr * ROW < bot) drawCave(cr);
    // a few locked rows below
    if (M.shafts.length < MD.shafts && cr < 0) for (i = Math.max(shown, r0); i < Math.min(shown + 2, Math.ceil(bot / ROW) + 1); i++) {
      var yy = i * ROW;
      g.globalAlpha = 0.5; A.text(g, '🔒', WW / 2, yy + 80, 30); g.globalAlpha = 1;
    }
    // surface
    A.clock = tNow;
    if (top < 20) drawSurface(m, dt);
    drawLift(m, dt);
    drawForeman(m, dt);
    if (A.look.pet) drawPet(dt);
    // particles
    for (i = parts.length - 1; i >= 0; i--) {
      var p = parts[i]; p.t += dt; if (p.t > p.life) { parts.splice(i, 1); continue; }
      p.vy += 600 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += dt * 6;
      var a = 1 - p.t / p.life;
      g.globalAlpha = Math.min(1, a * 1.5);
      if (p.spark) A.star4(g, p.x, p.y, p.s * 1.4 * a + 1, '#fff');
      else { g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.col; g.fillRect(-p.s / 2, -p.s / 2, p.s, p.s); g.lineWidth = 1.5; g.strokeStyle = A.INK; g.strokeRect(-p.s / 2, -p.s / 2, p.s, p.s); g.restore(); }
    }
    g.globalAlpha = 1;
    // tap rings: a quick circle that opens and fades where a tap landed
    for (i = rings.length - 1; i >= 0; i--) {
      var rg = rings[i]; rg.t += dt; if (rg.t > 0.34) { rings.splice(i, 1); continue; }
      var ru = rg.t / 0.34, re = cubeOut(ru);
      g.globalAlpha = 1 - ru; g.strokeStyle = rg.col; g.lineWidth = 5 * (1 - ru) + 1; A.circ(g, rg.x, rg.y, 8 + 30 * re); g.stroke();
    }
    g.globalAlpha = 1;
    // floating numbers: pop in with a little overshoot, rise fast then slow, fade at the end
    for (i = floats.length - 1; i >= 0; i--) {
      var f = floats[i]; f.t += dt; if (f.t > f.life) { floats.splice(i, 1); continue; }
      var e = f.t / f.life, pop = 0.45 + 0.55 * backOut(f.t / 0.2);
      g.globalAlpha = e > 0.7 ? (1 - e) / 0.3 : 1;
      A.text(g, f.txt, f.x, f.y - cubeOut(e) * 56, f.size * pop, f.col);
    }
    g.globalAlpha = 1;
    drawHand(m);
  }

  function drawShaft(m, i, dt) {
    var M = S().mines[m], s = M.shafts[i], pal = D.MINES[m].pal, y0 = i * ROW, ore = oreOf(m, i), oi = oreIdx(m, i);
    var tx = LX + LW + 4, tw = WW - tx - 4;
    // tunnel
    A.rr(g, tx, y0 + 20, tw, 132, 18);
    var tg = g.createLinearGradient(0, y0 + 20, 0, y0 + 152); tg.addColorStop(0, A.shade(pal.tunnel2, 0.15)); tg.addColorStop(1, pal.tunnel);
    g.fillStyle = tg; g.fill(); g.lineWidth = 4; g.strokeStyle = A.INK; g.stroke();
    g.fillStyle = A.shade(pal.tunnel, -0.25); g.fillRect(tx + 4, y0 + 140, tw - 8, 10);
    // support beams and lanterns
    var th = A.look.theme;
    [236, 384].forEach(function (bx) {
      g.fillStyle = th ? th.beam : pal.beam; g.strokeStyle = A.INK; g.lineWidth = 3;
      g.fillRect(bx, y0 + 24, 12, 120); g.strokeRect(bx, y0 + 24, 12, 120);
      g.fillRect(bx - 20, y0 + 22, 52, 11); g.strokeRect(bx - 20, y0 + 22, 52, 11);
      if (th && th.post) th.post(g, bx, y0, tNow);
      var lg = g.createRadialGradient(bx + 6, y0 + 50, 2, bx + 6, y0 + 50, 60); lg.addColorStop(0, 'rgba(255,230,140,.5)'); lg.addColorStop(1, 'rgba(255,230,140,0)');
      g.fillStyle = lg; g.fillRect(bx - 60, y0 + 0, 132, 110);
      A.circ(g, bx + 6, y0 + 44, 6); g.fillStyle = '#fff3a0'; g.fill(); g.lineWidth = 2.5; g.stroke();
    });
    var cry = core.crystal; cry = cry && cry.m === m && cry.i === i ? cry : null;
    // the rock face with ore
    g.save(); A.rr(g, tx, y0 + 20, tw, 132, 18); g.clip();
    g.fillStyle = D.MINES[m].pal.rock[1];
    g.beginPath(); g.moveTo(WW, y0 + 20); g.lineTo(FACE + 10, y0 + 20); g.quadraticCurveTo(FACE - 12, y0 + 60, FACE + 4, y0 + 90); g.quadraticCurveTo(FACE - 14, y0 + 120, FACE + 6, y0 + 152); g.lineTo(WW, y0 + 152); g.closePath();
    g.fill(); g.lineWidth = 4; g.strokeStyle = A.INK; g.stroke();
    var R = A.rnd(i * 31 + m * 7 + 5);
    for (var k = 0; k < 6; k++) {
      // (two by two under the shaft's number and its share, which stand in the face's top corner)
      var ox = FACE + 13 + (k % 2) * 31 + R() * 10, oy = y0 + 86 + (k >> 1) * 23 + R() * 8, os = 18 + R() * 8;
      A.ore(g, oi, ox, oy, os, ore);
      if (gfx() !== 'low' && Math.sin(tNow * 2 + k * 1.7 + i) > 0.92) A.star4(g, ox + 6, oy - 6, 6, '#fff');
    }
    g.restore();
    // crate
    var fill = s.bin / Math.max(1e-9, core.crateCap(m, i)), full = fill > 0.98;
    A.crate(g, CRATE.x, y0 + 150 - CRATE.h, CRATE.w, CRATE.h, fill, ore, full);
    // miners
    // the miners its levels bring, then its hired hands (drawn in blue hats), at most 8 on screen
    var base = core.miners(s.L), n = Math.min(8, base + (s.x || 0) + core.extraHands(m, i)), v = V('s' + m + ':' + i);
    var dur = s.ph === 'go' || s.ph === 'back' ? D.SHAFT.walk : s.ph === 'dig' ? D.SHAFT.dig : 1;
    var p = s.ph === 'idle' ? 0 : Math.max(0, Math.min(1, 1 - s.t / dur));
    var swing = s.ph === 'dig' ? (p * 2) % 1 : 0;
    var slk = s.slk > 0;
    if (s.ph === 'dig' && !slk) { if (v.sw < 0.7 && swing >= 0.7) strike(m, i, ore); v.sw = swing; } else v.sw = 0;
    for (var pass = 1; pass >= 0; pass--) for (k = n - 1; k >= 0; k--) {
      if (k % 2 !== pass) continue;
      var dx = minerX(m, i, k, n), x, mode = 'idle', dir = 1, w0 = WALK0 + k * (n > 6 ? 18 : 22);
      if (s.ph === 'go') { x = w0 + (dx - w0) * p; mode = 'walk'; }
      else if (s.ph === 'dig') { x = dx; mode = 'dig'; }
      else if (s.ph === 'back') { x = dx + (w0 - dx) * p; mode = 'carry'; dir = -1; }
      else { x = w0; mode = 'idle'; }
      var back = k % 2 === 1;                             // every other miner a step further back, a little smaller
      var hand = k >= base;
      if (slk) { A.slacker(g, WALK0 - 4 + k * (n > 6 ? 24 : 30), y0 + (back ? 143 : 150), { s: back ? 0.8 : 0.88, t: tNow + k * 0.7, sk: (s.sk + k) % 2 === 1 && s.sk < 2 ? 1 : s.sk, k: k + i * 2, hat: hand ? '#8fe0ff' : null, shirt: hand ? '#22c4b4' : null }); continue; }
      A.miner(g, x, y0 + (back ? 143 : 150), { s: back ? 0.84 : 0.92, dir: dir, mode: mode, t: tNow + k * 0.21, swing: (swing + k * 0.17) % 1, ore: ore, k: k + i * 2, gold: false, hand: hand });
    }
    // slacking: a thought bubble, and the whole tunnel wakes them
    if (slk) { var v2 = V('slk' + 'shaft' + i); v2.pop = Math.max(0, (v2.pop || 0) - dt * 3); A.bubble(g, WALK0 + 30, y0 + 78, s.sk, tNow + i, 1 + (v2.pop || 0) * 0.4); }
    wakeGlow('shaft', i, tx + 3, y0 + 23, tw - 6, 126, dt);
    if (cry) drawCrystal(cry, y0, dt);
    var vn = core.vein.now; vn = vn && vn.m === m && vn.i === i ? vn : null; if (vn) drawVein(vn, y0, dt);
    // tap hint for a shaft with no manager
    var auto = core.isAuto(m, i);
    if (!auto && !slk && s.ph === 'idle' && s.q === 0) {
      var bob = Math.abs(Math.sin(tNow * 5)) * 6;
      A.button(g, WALK0 - 20, y0 + 62 - bob, 74, 30, 'gold');
      A.text(g, L('TAP!'), WALK0 + 17, y0 + 77 - bob, 17, '#fff');
    }
    // whole tunnel is a tap area
    addHit(tx, y0 + 20, tw, 132, function () { tapShaft(m, i); }, 0);
    if (cry) addHit(CRYS - 62, y0 + 20, WW - CRYS + 62, 132, tapCrystal, 1);
    if (vn) addHit(FACE - 46, y0 + 20, WW - FACE + 46, 132, tapVein, 1);
    // level button
    var inf = core.upInfo(m, 'shaft', i, 1), can = inf && inf.can;
    var bx = UPB.x, by = y0 + UPB.y;
    var pulse = can ? 1 + Math.sin(tNow * 6) * 0.03 : 1, sq = squash('bshaft' + i, dt), shr = core.shaftShare(m, i);
    g.save(); g.translate(bx + UPB.w / 2, by + UPB.h / 2); g.scale(pulse * (1 + sq), pulse * (1 - sq * 0.6)); g.translate(-bx - UPB.w / 2, -by - UPB.h / 2);
    var rate = core.rate(m, i) * (core.perks.speed ? 1.5 : 1) * core.saleMult() * core.fullMult(m);
    levelButton(bx, by, UPB.w, UPB.h, s.L, money(rate) + '/s', can, shr);
    g.restore();
    addHit(bx - 6, by - 6, UPB.w + 12, UPB.h + 14, function () { openPanel(m, 'shaft', i); }, 2);
    // shaft number, and its share of what this mine digs (the newest shaft takes nearly all of it)
    // Dark behind both while something glows in the rock there, or they get lost in it.
    var many = M.shafts.length > 1; if (cry || vn) { A.rr(g, WW - 78, y0 + 24, 70, many ? 50 : 28, 11); g.fillStyle = 'rgba(38,20,74,.86)'; g.fill(); }
    A.text(g, '#' + (i + 1), WW - 14, y0 + 38, 21, '#ffe14a', 'right');
    if (many) A.text(g, pctTx(shr), WW - 14, y0 + 61, 20, shr >= 0.5 ? '#ffe14a' : shr >= 0.1 ? '#fff' : '#cfc5df', 'right');
    // manager slot
    drawMgrSlot(m, 'shaft', i, MGR.x, y0 + MGR.y);
    // power on: glow
    if (s.ab > 0) { g.strokeStyle = 'rgba(111,224,255,' + (0.5 + 0.3 * Math.sin(tNow * 10)) + ')'; g.lineWidth = 6; A.rr(g, tx + 3, y0 + 23, tw - 6, 126, 16); g.stroke(); }
  }
  // The crystal of a crystal job (js/jobs.js): three shards in the rock face that lose a piece at every other tap, with a
  // soft light round them so it can be found while scrolling. It sits still for people who ask for less motion.
  function drawCrystal(c, y0, dt) {
    var v = V('crys'), y = y0 + 140, quiet = calm(); if (v.id !== c.id) { v.id = c.id; v.hit = 0; v.in = quiet ? 1 : 0; }
    v.in = Math.min(1, (v.in || 0) + dt * 4); v.hit = Math.max(0, (v.hit || 0) - dt * 6);
    var pul = quiet ? 0.8 : 0.72 + 0.28 * Math.sin(tNow * 3.2), sh = quiet ? 0 : Math.sin(tNow * 70) * 4 * v.hit, k = backOut(v.in) * (1 + 0.08 * v.hit);
    var gl = g.createRadialGradient(CRYS, y - 42, 6, CRYS, y - 42, 92); gl.addColorStop(0, 'rgba(160,245,255,' + (0.85 * pul) + ')'); gl.addColorStop(0.5, 'rgba(190,140,255,' + (0.38 * pul) + ')'); gl.addColorStop(1, 'rgba(190,140,255,0)');
    g.fillStyle = gl; g.fillRect(CRYS - 92, y0 + 22, WW - CRYS + 92, 128);
    g.save(); g.translate(CRYS + sh, y); g.scale(k, k); g.lineJoin = 'round';
    var left = Math.ceil(c.hp / c.max * 4);   // 4 whole ... 1 nearly gone
    [[-28, -0.5, 44, 16, '#b98cff', '#e6d4ff', 3], [27, 0.45, 46, 16, '#ff9ad5', '#ffe0f2', 2], [0, 0, 62, 23, '#5fe3ff', '#e2fcff', 1]].forEach(function (s) {
      if (left < s[6]) return;
      var h = s[6] === 1 ? s[2] * (0.62 + 0.38 * c.hp / c.max) : s[2], w = s[3];
      g.save(); g.translate(s[0] * 0.55, 0); g.rotate(s[1]);
      g.beginPath(); g.moveTo(-w * 0.7, 6); g.lineTo(-w, -h * 0.68); g.lineTo(0, -h); g.lineTo(w, -h * 0.68); g.lineTo(w * 0.7, 6); g.closePath();
      g.fillStyle = s[4]; g.fill(); g.lineWidth = 4; g.strokeStyle = A.INK; g.stroke();
      g.beginPath(); g.moveTo(-w * 0.55, 2); g.lineTo(-w * 0.72, -h * 0.64); g.lineTo(-2, -h * 0.9); g.lineTo(-w * 0.05, 2); g.closePath(); g.fillStyle = s[5]; g.fill();
      g.restore();
    });
    // cracks, more of them the fewer taps are left
    var cr = c.max - c.hp; g.strokeStyle = A.INK; g.lineWidth = 2.5; g.beginPath();
    if (cr > 0) { g.moveTo(-8, -44); g.lineTo(2, -34); g.lineTo(-4, -24); }
    if (cr > 2) { g.moveTo(2, -34); g.lineTo(13, -38); }
    if (cr > 4) { g.moveTo(-4, -24); g.lineTo(6, -12); g.lineTo(0, 0); }
    g.stroke(); g.restore();
    if (!quiet) for (var j = 0; j < 3; j++) { var a = (tNow * 0.7 + j / 3) % 1; A.star4(g, CRYS - 34 + j * 32, y - 30 - a * 70, 7 * Math.sin(a * Math.PI), '#fff'); }
  }
  // A gold vein (js/vein.js): gold runs through the rock face in a jagged seam, wider the more of it is open, with a bright ring on the spot
  // that counts three times. It holds still for people who ask for less motion.
  function drawVein(v, y0, dt) {
    var u = V('vein'), quiet = calm(), done = 1 - v.hp / v.max, p = VEIN[v.spot]; if (u.id !== v.id) { u.id = v.id; u.hit = 0; u.run = 0; u.in = quiet ? 1 : 0; }
    if (u.spot !== v.spot) { u.spot = v.spot; u.sp = quiet ? 1 : 0; }
    u.in = Math.min(1, (u.in || 0) + dt * 3); u.sp = Math.min(1, (u.sp || 0) + dt * 7); u.hit = Math.max(0, (u.hit || 0) - dt * 7);
    var pul = quiet ? 0.85 : 0.75 + 0.25 * Math.sin(tNow * 4), sh = quiet ? 0 : Math.sin(tNow * 80) * 3.5 * u.hit, cx = FACE + 26, cy = y0 + 88;
    var tx = LX + LW + 4; g.save(); A.rr(g, tx, y0 + 20, WW - tx - 4, 132, 18); g.clip();
    var gl = g.createRadialGradient(cx, cy, 8, cx, cy, 130); gl.addColorStop(0, 'rgba(255,236,120,' + (0.8 * pul * u.in) + ')'); gl.addColorStop(0.5, 'rgba(255,170,40,' + (0.36 * pul * u.in) + ')'); gl.addColorStop(1, 'rgba(255,170,40,0)');
    g.fillStyle = gl; g.fillRect(cx - 130, y0 + 20, 200, 132);
    g.translate(sh, 0); g.lineJoin = g.lineCap = 'round';
    // the seam and its branches: ink, gold, a light edge
    var w = (9 + 13 * done) * backOut(u.in), seam = function () {
      g.beginPath(); g.moveTo(FACE + 40, y0 + 16); g.lineTo(FACE + 22, y0 + 44); g.lineTo(FACE + 38, y0 + 66); g.lineTo(FACE + 12, y0 + 92); g.lineTo(FACE + 34, y0 + 118); g.lineTo(FACE + 26, y0 + 156);
      g.moveTo(FACE + 38, y0 + 66); g.lineTo(FACE + 58, y0 + 84); g.lineTo(WW + 4, y0 + 78); g.moveTo(FACE + 34, y0 + 118); g.lineTo(FACE + 54, y0 + 130); g.moveTo(FACE + 12, y0 + 92); g.lineTo(FACE + 2, y0 + 108); g.lineTo(FACE - 4, y0 + 132);
    };
    seam(); g.lineWidth = w + 7; g.strokeStyle = A.INK; g.stroke(); seam(); g.lineWidth = w; g.strokeStyle = '#ffb21f'; g.stroke();
    g.save(); g.translate(-w * 0.16, -w * 0.12); seam(); g.lineWidth = Math.max(2, w * 0.36); g.strokeStyle = '#fff0a0'; g.stroke(); g.restore();
    // nuggets work loose as it opens
    var R = A.rnd(v.id * 13 + 3); for (var k = 0, n = 3 + Math.floor(done * 7); k < n; k++) A.coin(g, FACE - 12 + R() * 66, y0 + 146 - R() * 12 - k * 1.5, 7 + R() * 3, R() * 6);
    // cracks that glow
    if (done > 0.2) { g.strokeStyle = '#fff'; g.globalAlpha = 0.5 + 0.5 * done; g.lineWidth = 2.5; g.beginPath(); for (k = 0; k < Math.floor(done * 9); k++) { var a = R() * 6.28, r0 = 12 + R() * 10; g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); g.lineTo(cx + Math.cos(a + 0.2) * (r0 + 14), cy + Math.sin(a + 0.2) * (r0 + 14)); g.lineTo(cx + Math.cos(a) * (r0 + 26), cy + Math.sin(a) * (r0 + 26)); } g.stroke(); g.globalAlpha = 1; }
    g.restore();
    // the bright spot
    var s = backOut(u.sp) * (quiet ? 1 : 1 + 0.08 * Math.sin(tNow * 9)); g.save(); g.translate(p[0] + sh, y0 + p[1]); g.scale(s, s);
    A.circ(g, 0, 0, 21); g.fillStyle = 'rgba(255,255,255,.92)'; g.fill(); g.lineWidth = 4; g.strokeStyle = A.INK; g.stroke(); A.circ(g, 0, 0, 13); g.fillStyle = '#ffd21f'; g.fill(); g.lineWidth = 3; g.stroke(); A.star4(g, 0, 0, 10, '#fff'); g.restore();
    if (!quiet) for (k = 0; k < 4; k++) { var b = (tNow * 0.6 + k / 4) % 1; A.star4(g, FACE - 6 + k * 20, y0 + 120 - b * 84, 8 * Math.sin(b * Math.PI), '#fff'); }
  }
  // Every level button in the mine looks the same: the level on top, a short line under it, an arrow when affordable.
  // share (shafts only, 0..1): a slim strip along the bottom, filled by how much of the mine's ore this shaft digs.
  // px: letters in the mine, grown on a small screen until they can be read there (at most by half)
  function px(n, least) { return Math.max(n, Math.min(n * 1.5, least / SC)); }
  function levelButton(x, y, w, h, lv, sub, can, share) {
    var tc = A.button(g, x, y, w, h, can ? 'up' : 'off'), cx = x + w / 2 - (can ? 11 : 0), has = share != null, sm = px(13, 10), full = false;
    if (sm > 13) {   // grown letters: a word too long to stand beside the arrow gets the whole width, and the arrow moves up beside the level
      g.font = '700 ' + sm + 'px Fredoka,ui-rounded,system-ui,sans-serif'; var tw = g.measureText(sub).width;
      full = can && tw > w - 40; if (tw > w - 16) sm *= (w - 16) / tw;
    }
    A.text(g, L('LV') + ' ' + lv, cx, y + h * (has ? 0.31 : 0.36) - (px(13, 10) - 13) * 0.3, px(20, 12), tc);
    A.plainText(g, sub, full ? x + w / 2 : cx, y + h * (has ? 0.65 : 0.74), sm, can ? '#0d4a20' : '#3f3358');
    if (can) A.text(g, '⬆', x + w - 20, y + h * (full ? (has ? 0.31 : 0.36) : has ? 0.42 : 0.5), 19, '#fff');
    if (has) {
      var bw = w - 30, bx = x + 15, by = y + h - 10;
      A.rr(g, bx, by, bw, 5, 2.5); g.fillStyle = 'rgba(42,24,64,.35)'; g.fill();
      A.rr(g, bx, by, Math.max(5, bw * Math.min(1, share)), 5, 2.5); g.fillStyle = share >= 0.5 ? '#ffe14a' : '#fff'; g.fill();
    }
  }
  function strike(m, i, ore) {
    var y0 = i * ROW;
    burst(FACE - 4, y0 + 110, 6, [ore.col, ore.hi, D.MINES[m].pal.rock[1]], 220);
    if (Math.abs(y0 + 100 - (camY + VH / SC / 2)) < VH / SC) AU.play('pick', Math.random());
  }
  // the x2 after a wake-up: a pulsing cyan outline for a few seconds
  function wakeGlow(kind, i, x, y, w, h, dt) {
    var v = V('wk' + kind + i); if (!(v.t > 0)) return;
    v.t = Math.max(0, v.t - dt);
    g.strokeStyle = 'rgba(143,224,255,' + (0.45 + 0.35 * Math.sin(tNow * 14)) * Math.min(1, v.t) + ')'; g.lineWidth = 6; A.rr(g, x, y, w, h, 16); g.stroke();
  }
  function drawMgrSlot(m, kind, i, x, y) {
    var hired = core.hired(m, kind, i), d = kind === 'shaft' ? S().mines[m].shafts[i] : S().mines[m][kind], r = MGR.r;
    if (hired) {
      A.manager(g, x, y, r, kind, i + (kind === 'lift' ? 3 : kind === 'yard' ? 5 : 0));
      if (d.ab > 0) { g.strokeStyle = '#6fe0ff'; g.lineWidth = 6; g.beginPath(); g.arc(x, y, r + 5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * d.ab / D.ABILITY.sec); g.stroke(); }
      else if (d.cd > 0) { g.strokeStyle = 'rgba(42,24,64,.5)'; g.lineWidth = 5; g.beginPath(); g.arc(x, y, r + 5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - d.cd / (D.ABILITY.cd + D.ABILITY.sec))); g.stroke(); }
      else { var pr = 1 + Math.sin(tNow * 6) * 0.08; g.strokeStyle = '#6be04a'; g.lineWidth = 5; A.circ(g, x, y, (r + 5) * pr); g.stroke(); A.text(g, '⚡', x + r - 2, y - r + 4, 16, '#ffe14a'); }
    } else {
      var can = S().cash >= core.hireCost(m, kind, i);
      var pul = can ? 1 + Math.sin(tNow * 6) * 0.07 : 1;
      A.circ(g, x, y, r * pul); g.fillStyle = can ? '#ffd21f' : 'rgba(255,255,255,.7)'; g.fill();
      g.setLineDash([6, 5]); g.lineWidth = 3; g.strokeStyle = A.INK; g.stroke(); g.setLineDash([]);
      A.text(g, '+', x, y - 4, 30, can ? '#fff' : '#c9bedb');
      A.hireWord(g, L('HIRE'), x, y + 15);
    }
    addHit(x - r - 8, y - r - 8, 2 * r + 16, 2 * r + 16, function () { openPanel(m, kind, i, true); }, 3);
  }
  function drawBuild(m, i) {
    var y0 = i * ROW, cost = core.buildCost(m), can = S().cash >= cost;
    var x = 170, w = 300, h = 96, y = y0 + 32;
    var bob = can ? Math.sin(tNow * 4) * 3 : 0, nv = vis.nope;
    if (nv && nv.sq > 0) { nv.sq = Math.max(0, nv.sq - 0.06); x += Math.sin(nv.sq * 20) * 8 * nv.sq; }   // can't afford it: the sign shakes its head
    A.signpost(g, x, y + bob, w, h, can);
    var bs = L('BUILD SHAFT {n}', { n: i + 1 }); A.text(g, bs, x + w / 2 + (bs.length > 14 ? 14 : 0), y + 30 + bob, bs.length > 14 ? 21 : 24, '#fff');   // (Spanish is longer: clear of the gem on the sign)
    var tc = A.button(g, x + 60, y + 50 + bob, w - 120, 38, can ? 'up' : 'off');
    A.text(g, money(cost), x + w / 2, y + 69 + bob, 20, tc);
    A.ore(g, oreIdx(m, i), x + 30, y + 30 + bob, 28, oreOf(m, i));
    if (i + 1 === D.MINES[m].shafts && !core.isFull(m)) A.text(g, L('The last one: +{q}% in every mine, for good', FULLP), x + w / 2, y - 12, 15, '#ffe14a');
    // short of cash with the shop open: a small "Buy now" tag under the sign (tapping the sign asks to buy it)
    var qo = !can && quickOffer(cost - S().cash);
    if (qo) { A.button(g, x + w / 2 - 66, y + h + 12, 132, 30, 'pink'); A.text(g, L('Buy now') + ' ' + qo.price, x + w / 2, y + h + 27, 15, '#fff'); }
    addHit(x, y, w, h + (qo ? 50 : 10), function () { tryBuild(m); }, 2);
  }
  // The way into the dig (dig.js, digview.js): the cave with the skeleton as far as it stands, and what waits there.
  function drawCave(i) {
    var y0 = i * ROW, x = 130, w = 416, h = 140, y = y0 + 14, b = core.dig.now(), n = core.dig.left(), rd = core.dig.round();
    dv.cave(g, x, y, w, h, tNow);
    A.text(g, L('THE DIG'), x + 14, y + 18, 17, '#ffe14a', 'left'); A.text(g, rd.n + '/' + rd.of, x + w - 14, y + 18, 15, ['#fff', '#ffcf33', '#aef1ff'][rd.k], 'right');
    if (b) { var pu = calm() ? 0 : Math.sin(tNow * 4) * 2; A.button(g, x + w / 2 - 88, y + h - 26 + pu, 176, 34, 'up'); A.text(g, '🦴 ' + (n > 1 ? L('{n} bones waiting', { n: n }) : L('A bone is waiting')), x + w / 2, y + h - 9 + pu, 15, '#fff'); }
    addHit(x, y, w, h + 14, openDig, 2);
  }
  function openDig() { closePanel(); if (!modalEl.hidden) closeModal(); if (dv.open()) { digSeen = true; backToast(); clearTimeout(cineT); cineTill = 0; cineEl.className = ''; cineEl.hidden = true; } }
  // The Golden Headframe's sign, under the last shaft of a finished mine: its next floor and the price.
  function drawTowerSign(i) {
    var y0 = i * ROW, cost = core.towerCost(), can = S().cash >= cost, x = 130, w = 340, h = 112, y = y0 + 26, bob = can ? Math.sin(tNow * 4) * 3 : 0, nv = vis.nope;
    if (nv && nv.sq > 0) { nv.sq = Math.max(0, nv.sq - 0.06); x += Math.sin(nv.sq * 20) * 8 * nv.sq; }
    A.signpost(g, x, y + bob, w, h, true);
    A.text(g, L('GOLDEN HEADFRAME'), x + w / 2, y + 24 + bob, 22, '#ffe14a');
    var nx = core.towerNext(), bg = nx.n + (D.TOWER.step - nx.n % D.TOWER.step) % D.TOWER.step;
    A.text(g, bg === nx.n ? L('Floor {n}: all income +{p}%, for good', nx) : L('Floor {n}: income +{p}%. Floor {k}: +{q}%', { n: nx.n, p: nx.p, k: bg, q: Math.round(D.TOWER.big * 100) }), x + w / 2, y + 48 + bob, 14, '#fff');
    var tc = A.button(g, x + 90, y + 64 + bob, w - 180, 38, can ? 'up' : 'off');
    A.text(g, money(cost), x + w / 2, y + 83 + bob, 20, tc);
    addHit(x, y, w, h + 10, tryTower, 2);
  }
  function tryTower() {
    var cost = core.towerCost();
    if (core.buyTower()) { save(); return; }
    if (quickBuy(cost - S().cash, L('Golden Headframe: floor {n}', { n: S().tower + 1 }), function () { core.buyTower(); save(); })) return;
    AU.play('error'); kick(0.2); bump('nope'); toast(L('Not enough cash'), L('You need {c} more.', { c: money(cost - S().cash) }), '');
  }
  // A pet from the shop's looks: it strolls up and down whichever floor you are looking at (the rails first), and never
  // stands in the way: taps go through it.
  var pet = { x: 300, y: 0, to: 400, a: 0, rest: 0, dir: 1 };
  function drawPet(dt) {
    var mid = camY + VH / SC * 0.5, n = S().mines[S().cur].shafts.length, row = Math.max(0, Math.min(n - 1, Math.floor((mid + 20) / ROW))), y = camY < -150 ? -10 : row * ROW + 150;
    if (Math.abs(y - pet.y) > 1) { pet.a -= dt * 4; if (pet.a <= 0) { pet.a = 0; pet.y = y; pet.x = pet.to = y < 0 ? 330 : 300; } } else pet.a = Math.min(1, pet.a + dt * 3);
    var d = pet.to - pet.x, go = Math.abs(d) > 2;
    if (go) { pet.dir = d > 0 ? 1 : -1; pet.x += pet.dir * Math.min(Math.abs(d), 62 * dt); pet.rest = 1.5 + Math.random() * 3; }
    else if ((pet.rest -= dt) <= 0) pet.to = pet.y < 0 ? 180 + Math.random() * 280 : 200 + Math.random() * 230;
    g.save(); g.globalAlpha = pet.a; g.translate(pet.x, pet.y); g.scale(pet.dir, 1);
    A.look.pet(g, tNow, go); g.restore();
  }
  function drawSurface(m, dt) {
    var M = S().mines[m], pal = D.MINES[m].pal, y = M.yard, ore = oreOf(m, Math.max(0, M.shafts.length - 1));
    var gold = core.perks.lift, l = M.lift;
    // headframe
    var vl = V('lift'); vl.ang += (l.ph === 'down' ? 1 : l.ph === 'up' ? -1 : 0) * dt * core.liftSpd(m) * 8;
    A.headframe(g, LX, LW, -250, vl.ang, pal.accent, gold);
    // pile
    A.pile(g, PILE.x, -10, PILE.w, y.pile / Math.max(1e-9, core.pileCap(m)), ore);
    var pfull = y.pile >= core.pileCap(m) * 0.98;
    if (pfull) { A.button(g, PILE.x + 18, -86, 70, 26, 'red'); A.text(g, L('FULL'), PILE.x + 53, -73, 15, '#fff'); }
    // warehouse (the depot), with the break room sign once one is built
    A.tower(g, 200, -10, S().tower, tNow);
    A.warehouse(g, 280, -10, 120, pal);
    if (M.brk) A.breakSign(g, 340, -126, M.brk, tNow);
    // truck
    var vt = V('truck'); vt.b = Math.max(0, (vt.b || 0) - dt * 4);
    g.save(); g.translate(TRUCK + 30, 0); g.scale(-1, 1);
    A.truck(g, 0, -10, y.ph === 'sell' ? 0.8 : 0.25, ore, tNow, Math.sin(vt.b * Math.PI) * 4);
    g.restore();
    // the railway and the minecart
    A.rails(g, RAIL0, RAIL1, RAILY);
    var ti = trainInfo(m), tx = trainX(m), cap = core.cartCap(m), moving = (y.ph === 'go' || y.ph === 'back') && !(y.slk > 0);
    var lp = y.ph === 'load' ? 1 - y.t / D.YARD.load : 0, fill = y.ph === 'go' || y.ph === 'sell' && y.t > D.YARD.load / 2 ? Math.min(1, y.carry / Math.max(1e-9, cap)) * 0.7 + 0.3 : y.ph === 'load' ? Math.min(1, y.pile / Math.max(1e-9, cap)) * lp : 0;
    var drv = y.boss || core.perks.auto;
    A.minecart(g, tx, RAILY, { wagons: ti.n, ww: ti.ww, fill: fill, ore: ore, t: tNow, run: moving, driver: drv, sk: y.slk > 0 ? y.sk : -1, gold: core.perks.speed });
    if (y.burst > 0 || y.ab > 0) A.star4(g, tx + ti.len + 6, RAILY - 46 + Math.sin(tNow * 20) * 4, 8, '#fff');
    if (y.slk > 0) {
      var dx = Math.min(tx + ti.len + 22, RAIL1 + 30), vy2 = V('slkyard0'); vy2.pop = Math.max(0, (vy2.pop || 0) - dt * 3);
      A.slacker(g, dx, RAILY + 2, { s: 0.78, t: tNow, sk: y.sk, hat: '#22c55e', shirt: '#22c55e', pants: '#3a3f6a', k: 3 });
      A.bubble(g, dx + 4, RAILY - 54, y.sk, tNow, 0.9 + (vy2.pop || 0) * 0.4);
    }
    wakeGlow('yard', 0, tx - 6, RAILY - 60, ti.len + 12, 66, dt);
    // tap hint: an unmanaged minecart waits for a tap while there is ore on the pile
    if (!core.yardAuto(m) && y.ph === 'idle' && y.q === 0 && y.pile > 0 && !(y.slk > 0)) {
      var bb0 = Math.abs(Math.sin(tNow * 5)) * 6 + (pfull ? 22 : 0);      // above the pile's FULL tag, not over it
      A.button(g, tx + ti.len / 2 - 37, RAILY - 96 - bb0, 74, 30, 'gold');
      A.text(g, L('TAP!'), tx + ti.len / 2, RAILY - 81 - bb0, 17, '#fff');
    }
    // tap area: the railway and the truck
    addHit(RAIL0, -200, 560 - RAIL0, 200, function () { tapYard(m); }, 0);
    // lift and warehouse buttons
    deptButton(m, 'lift', LIFTB, dt);
    drawMgrSlot(m, 'lift', 0, LIFTM.x, LIFTM.y);
    deptButton(m, 'yard', YARDB, dt);
    drawMgrSlot(m, 'yard', 0, YARDM.x, YARDM.y);
    // "Too slow!" under the lift or the minecart, only once ore has really been backing up behind it for a few
    // seconds (core.jam) while it runs by itself: never on a mine that is just waiting for taps
    var show = null, jam = core.jam(m);
    ['yard', 'lift'].forEach(function (kd) {
      var v = V('neck' + kd), bk = jam === kd;
      v.n = Math.max(0, Math.min(4, (v.n || 0) + (bk ? dt : -dt)));
      v.on = v.on ? v.n > 0.5 : v.n > 2.5;
      v.a = Math.max(0, Math.min(1, (v.a || 0) + (v.on && !show ? dt * 5 : -dt * 5)));
      if (v.on && !show) show = kd;
      if (v.a > 0.02) {
        var b = kd === 'lift' ? LIFTB : YARDB, bb = Math.abs(Math.sin(tNow * 4)) * 4, sc2 = backOut(v.a);
        g.save(); g.globalAlpha = Math.min(1, v.a * 1.5); g.translate(b.x + b.w / 2, b.y + b.h + 21 + bb); g.scale(sc2, sc2);
        A.button(g, -50, -13, 100, 26, 'red'); A.text(g, L('Too slow!'), 0, 0, 14, '#fff');
        g.restore();
      }
    });
  }
  function deptButton(m, kind, b, dt) {
    var d = S().mines[m][kind], inf = core.upInfo(m, kind, 0, 1), can = inf && inf.can;
    var pulse = can ? 1 + Math.sin(tNow * 6) * 0.03 : 1, sq = squash('b' + kind + '0', dt);
    g.save(); g.translate(b.x + b.w / 2, b.y + b.h / 2); g.scale(pulse * (1 + sq), pulse * (1 - sq * 0.6)); g.translate(-b.x - b.w / 2, -b.y - b.h / 2);
    levelButton(b.x, b.y, b.w, b.h, d.L, kind === 'lift' ? L('LIFT') : L('MINECART'), can);
    g.restore();
    addHit(b.x - 6, b.y - 22, b.w + 12, b.h + 30, function () { openPanel(m, kind, 0); }, 2);
  }
  function drawLift(m, dt) {
    var M = S().mines[m], l = M.lift, bottom = stopBottom(l.y), h = 96, w = 84, x = LX + (LW - w) / 2;
    // cable
    g.strokeStyle = A.INK; g.lineWidth = 3; g.beginPath(); g.moveTo(LX + LW / 2, -236); g.lineTo(LX + LW / 2, bottom - h - 10); g.stroke();
    var cap = core.liftCap(m), slk = l.slk > 0;
    A.cage(g, x, bottom - h, w, h, { fill: Math.min(1, l.cargo / Math.max(1e-9, cap)), ore: oreOf(m, Math.max(0, l.stop - 1)), t: tNow, gold: core.perks.lift, col: D.MINES[m].pal.accent, op: l.boss || core.perks.auto, sk: slk ? l.sk : -1 });
    if (l.burst > 0 || l.ab > 0) A.star4(g, x + w + 4, bottom - h + 10 + Math.sin(tNow * 20) * 4, 8, '#fff');
    if (slk) { var v = V('slklift0'); v.pop = Math.max(0, (v.pop || 0) - dt * 3); A.bubble(g, LX + LW / 2 + 6, bottom - h - 14, l.sk, tNow, 0.85 + v.pop * 0.4); }
    wakeGlow('lift', 0, x - 4, bottom - h - 4, w + 8, h + 8, dt);
    // tap hint: an unmanaged lift waits at the top for a tap while a crate has ore
    if (!core.liftAuto(m) && !slk && l.ph === 'idle' && l.q === 0 && !(l.cargo > 0) && M.shafts.some(function (s) { return s.bin > 0; })) {
      var bob = Math.abs(Math.sin(tNow * 5)) * 6;
      A.button(g, LX + LW / 2 - 37, bottom - h - 46 - bob, 74, 30, 'gold');
      A.text(g, L('TAP!'), LX + LW / 2, bottom - h - 31 - bob, 17, '#fff');
    }
    addHit(LX, -230, LW, M.shafts.length * ROW + 230, function () { tapLift(m); }, 1);
  }
  // The Foreman walks to whatever he upgrades (he takes the lift between floors: a quick fade).
  var fm = { x: FHOME, y: RAILY, tx: FHOME, ty: RAILY, a: 1, fade: 0, next: null, dir: 1, idle: 0 };
  function floorOf(kind, i) { return kind === 'shaft' ? i * ROW + 150 : RAILY; }
  function foremanGo(kind, i) {
    var b = btnWorld(S().cur, kind, i), tx = Math.max(150, Math.min(470, b.x + b.w / 2)), ty = floorOf(kind, i);
    if (kind === 'lift') tx = 150;
    if (Math.abs(ty - fm.y) > 1) { fm.next = { x: tx, y: ty }; fm.fade = -1; } else { fm.tx = tx; }
    fm.idle = 0;
  }
  function drawForeman(m, dt) {
    if (!(S().fore.L > 0)) return;
    if (fm.fade < 0) { fm.a -= dt * 4; if (fm.a <= 0) { fm.a = 0; fm.y = fm.next.y; fm.x = fm.next.y === RAILY ? FHOME : LX + LW + 26; fm.tx = fm.next.x; fm.next = null; fm.fade = 1; } }
    else if (fm.fade > 0) { fm.a += dt * 4; if (fm.a >= 1) { fm.a = 1; fm.fade = 0; } }
    var d = fm.tx - fm.x, walking = Math.abs(d) > 2 && fm.fade >= 0;
    if (walking) { fm.dir = d > 0 ? 1 : -1; fm.x += fm.dir * Math.min(Math.abs(d), 150 * dt); fm.idle = 0; }
    else { fm.idle += dt; if (fm.idle > 6 && fm.y !== RAILY) { fm.next = { x: FHOME, y: RAILY }; fm.fade = -1; fm.idle = 0; } else if (fm.idle > 6 && Math.abs(fm.x - FHOME) > 2) fm.tx = FHOME; }
    if (!onScreen(fm.y - 40)) return;
    A.foreman(g, fm.x, fm.y + 2, { s: 0.8, dir: fm.dir, mode: walking ? 'walk' : 'idle', t: tNow, a: fm.a * (S().fore.on ? 1 : 0.55) });
    if (!S().fore.on && fm.a > 0.5) A.text(g, '⏸', fm.x, fm.y - 70, 16, '#fff');
    else if (core.foreRest() > 0 && fm.a > 0.5) A.text(g, '⏳ ' + Math.ceil(core.foreRest()), fm.x, fm.y - 70, 15, '#fff');
  }
  function drawHand(m) {
    if (!panel.hidden || !modalEl.hidden) return;
    var gl = core.goal(), pt = gl.point; if (!pt) return;
    var M = S().mines[m], x = null, y = null;
    if (pt === 'miner0') {
      if (!M.shafts[0] || core.isAuto(m, 0)) return;
      // the first sale needs the lift and the minecart too: point at whichever is waiting for a tap
      if (gl.id === 'sell' && !core.yardAuto(m) && M.yard.ph === 'idle' && M.yard.pile > 0) { x = trainX(m) + trainInfo(m).len / 2; y = RAILY - 40; }
      else if (gl.id === 'sell' && !core.liftAuto(m) && M.lift.ph === 'idle' && M.shafts[0].bin > 0) { x = LX + LW / 2; y = -60; }
      else { x = WALK0 + 6; y = 96; }
    }
    else if (pt === 'up0') { var i0 = core.upInfo(m, 'shaft', 0, 1); if (!i0 || !i0.can) return; x = UPB.x + UPB.w / 2; y = UPB.y + 30; }
    else if (/^mgr\d$/.test(pt)) { var j = +pt.slice(3); if (!M.shafts[j] || core.hired(m, 'shaft', j) || S().cash < core.hireCost(m, 'shaft', j)) return; x = MGR.x; y = j * ROW + MGR.y + 4; }
    else if (pt === 'pow0') { var s0 = M.shafts[0]; if (!core.hired(m, 'shaft', 0) || s0.ab > 0 || s0.cd > 0) return; x = MGR.x; y = MGR.y + 4; }
    else if (pt === 'mgrL' || pt === 'mgrY') { var kk = pt === 'mgrL' ? 'lift' : 'yard'; if (core.hired(m, kk, 0) || S().cash < core.hireCost(m, kk, 0)) return; var mp = kk === 'lift' ? LIFTM : YARDM; x = mp.x; y = mp.y + 4; }
    else if (pt === 'upL' || pt === 'upY') { var kd = pt === 'upL' ? 'lift' : 'yard', ii = core.upInfo(m, kd, 0, 1); if (!ii || !ii.can) return; var b = kd === 'lift' ? LIFTB : YARDB; x = b.x + b.w / 2; y = b.y + 30; }
    else if (pt === 'build') { var c = core.buildCost(m); if (!c || S().cash < c) return; x = 320; y = M.shafts.length * ROW + 120; }
    if (x == null) return;
    var bob = Math.abs(Math.sin(tNow * 4)) * 14;
    A.hand(g, x + 4, y + 6 + bob, 1);
  }

  // The two overlay canvases, in screen pixels. #fxb (under the panels): the slacker arrows and most confetti.
  // #fx (over everything): the coins flying to the cash counter and the confetti of the biggest moments.
  // Slackers off the screen: one arrow (between a shaft's manager and its level button, so it covers neither) at the top edge and one at the bottom, each with a count; tapping it scrolls
  // to the nearest one that way.
  var edgeHits = [];
  function drawEdges() {
    edgeHits = [];
    if (!modalEl.hidden) return;
    var m = S().cur, list = core.slackers(m), topY = LAND ? Math.max(60, boxB + 10) : TOPPAD + 4;
    var botY = VH - (LAND ? 36 : panel.hidden ? 110 : VW < 700 ? VH * 0.69 : 110);
    var up = { n: 0, wy: -1e9 }, dn = { n: 0, wy: 1e9 };
    list.forEach(function (x) {
      var p = slackPos(m, x.kind, x.i); if (!p) return;
      var sy = toScreen(p.x, p.y).y;
      if (sy < topY - 10) { up.n++; up.wy = Math.max(up.wy, p.y); }
      else if (sy > botY + 10) { dn.n++; dn.wy = Math.min(dn.wy, p.y); }
    });
    [[up, -1, topY + 28], [dn, 1, botY - 28]].forEach(function (a) {
      var o = a[0], d = a[1]; if (!o.n) return;
      var ex = Math.max(44, Math.min(VW - 44, OX + 240 * SC)), ey = a[2] + Math.sin(tNow * 6) * 4 * d;
      gb.save(); gb.translate(ex, ey);
      gb.beginPath(); gb.moveTo(-11, d * 20); gb.lineTo(0, d * 34); gb.lineTo(11, d * 20); gb.closePath(); gb.fillStyle = '#ff4f8b'; gb.fill(); gb.lineWidth = 3; gb.strokeStyle = A.INK; gb.stroke();
      gb.beginPath(); gb.arc(0, 0, 23, 0, Math.PI * 2); gb.fillStyle = '#fff'; gb.fill(); gb.stroke();
      TycoonIcons.draw(gb, '💤', 0, 0, 28, A.INK);
      if (o.n > 1) { gb.beginPath(); gb.arc(19, -17, 11, 0, Math.PI * 2); gb.fillStyle = '#ff4f5e'; gb.fill(); gb.lineWidth = 2.5; gb.stroke(); A.plainText(gb, String(o.n), 19, -16, 13, '#fff'); }
      gb.restore();
      edgeHits.push({ x: ex, y: a[2], wy: o.wy });
    });
    // the crystal of a crystal job and a gold vein, when they are off the screen: which way to scroll
    var used = 0; pointTo(core.crystal, '#5fe3ff', function () { gb.beginPath(); gb.moveTo(-7, 11); gb.lineTo(-9, -5); gb.lineTo(0, -14); gb.lineTo(9, -5); gb.lineTo(7, 11); gb.closePath(); });
    pointTo(core.vein.now, '#ffc21f', function () { gb.beginPath(); gb.moveTo(-11, 7); gb.lineTo(-13, -3); gb.lineTo(-4, -11); gb.lineTo(8, -9); gb.lineTo(13, 1); gb.lineTo(6, 10); gb.closePath(); });
    function pointTo(c, col, shape) {
      if (!c || c.m !== m) return;
      var cy = c.i * ROW + 86, sy = toScreen(0, cy).y, d = sy < topY ? -1 : sy > botY + 10 ? 1 : 0; if (!d) return;
      var cx = Math.max(44, Math.min(VW - 44, OX + CRYS * SC)) - (used === d ? 52 : 0), y1 = d < 0 ? topY + 28 : botY - 28; used = d;
      var vn = core.vein.now, vy0 = vn && vn.m === m && vn !== c ? toScreen(0, vn.i * ROW).y : 1e9; if (y1 > vy0 - 20 && y1 < vy0 + ROW * SC + 20) cx = OX + 408 * SC;   // never on top of a vein
      gb.save(); gb.translate(cx, y1);
      gb.beginPath(); gb.moveTo(-11, d * 20); gb.lineTo(0, d * 34); gb.lineTo(11, d * 20); gb.closePath(); gb.fillStyle = col; gb.fill(); gb.lineWidth = 3; gb.strokeStyle = A.INK; gb.stroke();
      gb.beginPath(); gb.arc(0, 0, 23, 0, Math.PI * 2); gb.fillStyle = '#fff'; gb.fill(); gb.stroke();
      shape(); gb.fillStyle = col; gb.fill(); gb.lineWidth = 2.5; gb.stroke();
      gb.restore();
      edgeHits.push({ x: cx, y: y1, wy: cy });
    }
  }
  var fxDirty = { t: true, b: true };
  function drawFx(dt) {
    var cc = modalEl.hidden && panel.hidden ? gf : gb;     // coins fly over the mine, and under a card or a panel that is open
    gf.setTransform(DPR, 0, 0, DPR, 0, 0); gb.setTransform(DPR, 0, 0, DPR, 0, 0);
    if (fxDirty.t) { gf.clearRect(0, 0, VW, VH); fxDirty.t = false; }
    if (fxDirty.b) { gb.clearRect(0, 0, VW, VH); fxDirty.b = false; }
    drawEdges(); if (edgeHits.length) fxDirty.b = true;
    for (var i = coins.length - 1; i >= 0; i--) {
      var c = coins[i]; c.t += dt; if (c.t < 0) continue;
      var u = Math.min(1, c.t / c.dur), e = u * u * (3 - 2 * u);
      var x = (1 - e) * (1 - e) * c.x0 + 2 * (1 - e) * e * c.cx + e * e * c.x1, y = (1 - e) * (1 - e) * c.y0 + 2 * (1 - e) * e * c.cy + e * e * c.y1;
      var last = Math.max(0, u - 0.72) / 0.28; cc.globalAlpha = 1 - last * 0.7;       // small and pale on the last stretch: it crosses the cash number there
      A.coin(cc, x, y, (11 - 3 * e) * (1 - last * 0.4) * backOut(Math.min(1, c.t / 0.12)), c.spin + c.t * 14); cc.globalAlpha = 1;
      if (cc === gf) fxDirty.t = true; else fxDirty.b = true;
      if (u >= 1) { coins.splice(i, 1); cashPop = 1; AU.play('coin', Math.random()); }
    }
    for (i = confetti.length - 1; i >= 0; i--) {
      var p = confetti[i]; p.t += dt; if (p.t > p.life || p.y > VH + 20) { confetti.splice(i, 1); continue; }
      p.vy += 300 * dt; p.vx *= 0.99; p.vy *= 0.985; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt;
      var cg = p.top ? gf : gb; if (p.top) fxDirty.t = true; else fxDirty.b = true;
      cg.globalAlpha = Math.max(0, Math.min(1, (p.life - p.t) / 0.4));
      if (p.star) A.star4(cg, p.x, p.y, p.w * (0.9 + 0.3 * Math.sin(p.t * 9 + p.r)), p.col);
      else { cg.save(); cg.translate(p.x, p.y); cg.rotate(p.r); cg.scale(1, Math.cos(p.t * 8)); cg.fillStyle = p.col; cg.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); cg.restore(); }
      cg.globalAlpha = 1;
    }
  }

  // ---------------------------------------------------------------- actions
  function tapShaft(m, i) {
    var was = S().mines[m].shafts[i] && S().mines[m].shafts[i].slk > 0;
    var got = core.tapShaft(m, i);
    if (was) return;                                        // a wake-up: the 'wake' event does the juice
    AU.play('pick', Math.random()); buzz(8);
    burst(FACE - 10, i * ROW + 100, 3, [oreOf(m, i).col, '#fff'], 160);
    if (!got) floatText(WALK0 + 40, i * ROW + 70, L('Dig!'), '#fff', 20);
  }
  function tapCrystal() {
    var x = core.crystal; if (!x) return;
    var was = S().mines[x.m].shafts[x.i].slk > 0;
    core.tapCrystal(); if (!was) { AU.play('pick', Math.random()); buzz(8); }
  }
  // w: where the tap was in the mine; it is on the spot when no other place for the spot is nearer, so a thumb needn't aim. The keyboard is always on it
  function tapVein(w) {
    var v = core.vein.now; if (!v) return;
    var far = VEIN.map(function (p) { return w ? Math.hypot(w.x - p[0], w.y - v.i * ROW - p[1]) : 0; }), was = S().mines[v.m].shafts[v.i].slk > 0;
    var on = far[v.spot] < 60 && far[v.spot] <= Math.min.apply(null, far);
    inVein = true; core.vein.hit(on); inVein = false; if (was) AU.play('pick', 0.5);
  }
  // A new vein shows in a shaft on the screen, away from a crystal; one nobody has opened comes along to the mine the player goes to.
  // Not while a card, the dig or a banner has the screen.
  function veinTick() {
    var v = core.vein.now, m = S().cur; if (v ? v.m === m : !core.vein.due()) return;
    if (dv.isOpen() || !modalEl.hidden || !cineEl.hidden) return;
    // the shafts well inside the screen; when none is, the one nearest its middle
    var n = S().mines[m].shafts.length, a = [], near = -1, best = 1e9;
    for (var i = 0; i < n; i++) {
      if (core.crystal && core.crystal.m === m && core.crystal.i === i) continue;
      var y = toScreen(0, i * ROW + 86).y, d = Math.abs(y - VH / 2); if (d < best) { best = d; near = i; }
      if (y > (LAND ? 100 : 130) && y < VH - (LAND ? 40 : 90)) a.push(i);
    }
    if (near >= 0) core.vein.show(m, a.length ? a[Math.floor(Math.random() * a.length)] : near);
  }
  function tapLift(m) {
    var r = core.tapLift(m), l = S().mines[m].lift;
    if (r === 'wake' || !r) return;
    AU.play('whoosh', 0.2); buzz(8);
    floatText(LX + LW / 2, stopBottom(l.y) - 110, r === 'send' ? L('Go!') : L('Faster!'), r === 'send' ? '#ffe14a' : '#8fe0ff', 20);
  }
  function tapYard(m) {
    var r = core.tapYard(m);
    if (r === 'wake' || !r) return;
    AU.play('whoosh'); buzz(8);
    var x = trainX(m) + trainInfo(m).len / 2;
    burst(x, RAILY - 20, 6, ['#fff', '#ffd21f'], 150);
    floatText(x, RAILY - 100, r === 'send' ? L('Go!') : L('Hurry!'), r === 'send' ? '#ffe14a' : '#8fe0ff', 22);
  }
  function tryBuild(m) {
    if (core.build(m)) return;
    var short = core.buildCost(m) - S().cash;
    if (quickBuy(short, L('Shaft {n}', { n: S().mines[m].shafts.length + 1 }), function () { core.build(m); save(); })) return;
    AU.play('error'); kick(0.2); bump('nope');
    toast(L('Not enough cash'), L('You need {c} more.', { c: money(short) }), '');
  }
  // Instant buy (tycoon-shop.js): the smallest cash pack that covers what is missing, while the shop is open to this player.
  // Nobody is offered it before they have the hang of the game (core.settled).
  function quickOffer(short) { try { return short > 0 && core.settled() && window.TycoonShop && TycoonShop.quickOffer ? TycoonShop.quickOffer(short) : null; } catch (e) { return null; } }
  function quickBuy(short, label, done) {
    if (!quickOffer(short)) return false;
    AU.play('click');
    try { return TycoonShop.quickBuy(short, label, function () { done(); AU.play('big'); party(40); }); } catch (e) { return false; }
  }
  // The small "Buy now" button under an unaffordable Hire or Level up button ('' when there is nothing to offer).
  function quickBtn(cost, attrs) {
    var o = quickOffer(cost - S().cash);
    return o ? '<button class="cb p qn" ' + attrs + '>⚡ ' + esc(L('Buy now')) + ' <small>' + esc(o.price) + '</small></button>' : '';
  }
  // Buy now for something that costs `cost`: get(), which buys it with the game's cash, runs once the pack is paid in, or
  // straight away when the cash came in by itself before the tap.
  function quickGet(cost, label, get) {
    function go() { get(); save(); refreshPanel(1); refreshCard(1); }
    var short = cost - S().cash; if (short > 0) quickBuy(short, label, go); else go();
  }
  function quickHire(m, kind, i) {
    var who = kind === 'shaft' ? L('{n}: manager', { n: deptName(m, kind, i) }) : kind === 'lift' ? L('Lift operator') : L('Minecart driver');
    quickGet(core.hireCost(m, kind, i), who, function () { core.hire(m, kind, i); });
  }
  function quickHand(m, i) { quickGet(core.handCost(m, i), L('{n}: hired hand', { n: deptName(m, 'shaft', i) }), function () { core.hireHand(m, i); }); }
  function quickHelp(type, m) {
    var Lv = core.helpLevel(type, m), name = helperName(type);
    quickGet(core.helpCost(type, m), Lv ? L('{n}: level {l}', { n: name, l: Lv + 1 }) : name, function () { core.buyHelp(type, m); });
  }
  function scrollTo(y) { var target = y - (VH / SC) / 2; camGoal = Math.max(minCam(), Math.min(maxCam(), target)); }
  var camGoal = null;

  // ---------------------------------------------------------------- input
  // Every finger taps on its own, so two thumbs on two rocks both count, however their taps overlap. The first one down also
  // scrolls (down); the others only tap.
  var fingers = {}, down = null, lastMoveY = 0, lastMoveT = 0;
  function adOpen() { return !!(window.TycoonAds && TycoonAds.isOpen && TycoonAds.isOpen()); }
  // a rewarded ad (tycoon-ads.js) pauses the mine and its sound while it plays
  var adPlaying = false;
  document.addEventListener('tycoon:ad', function (e) {
    adPlaying = !!(e.detail && e.detail.playing);
    fingers = {}; down = null; vy = 0;
    snd.check();
    if (!adPlaying) { lastT = performance.now(); save(); }
  });
  view.addEventListener('pointerdown', function (e) {
    if (adOpen()) return;
    if (e.pointerType === 'touch' && !bodyTouch) { bodyTouch = true; document.body.classList.add('touch'); }
    view.setPointerCapture && view.setPointerCapture(e.pointerId);
    var f = fingers[e.pointerId] = { x: e.clientX, y: e.clientY, cam: camY, moved: false, id: e.pointerId, far: e.pointerType === 'touch' ? 12 : 9 };
    if (down) return;
    down = f; vy = 0; camGoal = null; lastMoveY = e.clientY; lastMoveT = performance.now();
  });
  view.addEventListener('pointermove', function (e) {
    var f = fingers[e.pointerId]; if (!f) return;
    var dy = e.clientY - f.y;
    if (!f.moved && Math.abs(dy) > f.far) { f.moved = true; f.y = e.clientY; dy = 0; }   // (it starts from here, so the mine doesn't jump)
    if (f.moved && f === down) {
      camY = down.cam - dy / SC; clampCam();
      var now = performance.now(), dtm = Math.max(1, now - lastMoveT);
      vy = -(e.clientY - lastMoveY) / SC / (dtm / 1000) * 0.9; lastMoveY = e.clientY; lastMoveT = now;
    }
  });
  function up(e) {
    var d = fingers[e.pointerId]; if (!d) return;
    delete fingers[e.pointerId];
    if (d === down) { down = null; if (!d.moved || performance.now() - lastMoveT > 80) vy = 0; }
    if (d.moved) return;
    for (var a = 0; a < edgeHits.length; a++) { var eh = edgeHits[a]; if (Math.abs(e.clientX - eh.x) < 34 && Math.abs(e.clientY - eh.y) < 34) { scrollTo(eh.wy); AU.play('click'); return; } }
    var w = toWorld(e.clientX, e.clientY), best = null;
    for (var i = 0; i < hits.length; i++) { var h = hits[i]; if (w.x >= h.x && w.x <= h.x + h.w && w.y >= h.y && w.y <= h.y + h.h && (!best || h.pri >= best.pri)) best = h; }
    if (best) { ring(w.x, w.y, best.pri >= 2 ? '#ffe14a' : '#fff'); best.fn(w); }
  }
  view.addEventListener('pointerup', up);
  view.addEventListener('pointercancel', function (e) { if (fingers[e.pointerId] === down) down = null; delete fingers[e.pointerId]; });
  addEventListener('blur', function () { fingers = {}; down = null; });
  view.addEventListener('wheel', function (e) { e.preventDefault(); camGoal = null; vy = 0; camY += e.deltaY / SC * (e.deltaMode === 1 ? 30 : 1); clampCam(); }, { passive: false });
  window.addEventListener('keydown', function (e) {
    if (window.TycoonShop && TycoonShop.isOpen && TycoonShop.isOpen()) return;   // the shop panel has the keys
    if (adOpen()) return;                                                         // so does a rewarded ad
    if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    if (T.combo(e)) return;                                                       // Cmd+C is the browser's, not the crew's
    var k = T.letter(e, 'wscm');
    if (dv.isOpen()) { if (dv.key(e)) { e.preventDefault(); return; } if (k !== 'm') return; }
    if (e.key === 'Escape') { if (!modalEl.hidden) closeModal(); else if (!panel.hidden) closePanel(); else openMenu(); e.preventDefault(); return; }
    if (!modalEl.hidden) return;
    var step = 60 / SC;
    if (e.key === 'ArrowDown' || k === 's') { camGoal = null; camY += step; clampCam(); e.preventDefault(); }
    else if (e.key === 'ArrowUp' || k === 'w') { camGoal = null; camY -= step; clampCam(); e.preventDefault(); }
    else if (e.key === 'PageDown') { camGoal = null; camY += VH / SC * 0.8; clampCam(); }
    else if (e.key === 'PageUp') { camGoal = null; camY -= VH / SC * 0.8; clampCam(); }
    else if (e.key === 'Home') { camGoal = homeCam(); }
    else if (k === 'c' && !e.repeat) { openCrew(); }
    else if (k === 'm' && !e.repeat) { mute(!set.mute); toast(set.mute ? L('Sound is off') : L('Sound is on'), ''); }
    else if (e.key === ' ' && core.crystal && onScreen(core.crystal.i * ROW + 86)) { if (!e.repeat) tapCrystal(); e.preventDefault(); }
    else if (e.key === ' ' && core.vein.now && core.vein.now.m === S().cur && onScreen(core.vein.now.i * ROW + 86)) { if (!e.repeat) tapVein(); e.preventDefault(); }
    else if (e.key === ' ') { var m = S().cur, M = S().mines[m]; for (var i = 0; i < M.shafts.length; i++) if (!core.isAuto(m, i)) { tapShaft(m, i); break; } e.preventDefault(); }
  });

  // ---------------------------------------------------------------- toasts
  // One toast at a time, each for D.TOAST.sec; a few wait their turn and old ones are dropped, so the screen stays calm. While
  // the dig is open they wait until the player is back.
  var toasts = q('#toasts'), tq = [], tBusy = false, tCur = null;
  function toast(title, text, cls, sec) {                  // sec: longer than the usual D.TOAST.sec, for something to read
    if (tq.some(function (t) { return t.title === title && t.text === text; })) return;
    tq.push({ title: title, text: text, cls: cls, sec: sec, at: Date.now() });
    while (tq.length > D.TOAST.queue) tq.shift();
    if (!tBusy) nextToast();
  }
  // a message already up goes back to the front of the line, to be said again. Its own timer then does nothing, so tBusy must not stay on
  function backToast() { if (!tBusy || !toasts.firstChild) return false; toasts.innerHTML = ''; tq.unshift(tCur); tBusy = false; return true; }
  function nextToast() {
    if (dv.isOpen() || welcoming) { tBusy = false; return; }   // nor under the welcome-back card
    var now = Date.now();
    if (LAND && now < cineTill) { tBusy = true; setTimeout(function () { tq.forEach(function (x) { x.at = Date.now(); }); nextToast(); }, cineTill - now); return; }
    while (tq.length && now - tq[0].at > D.TOAST.stale * 1000) tq.shift();
    var t = tq.shift(); if (!t) { tBusy = false; return; }
    tBusy = true; tCur = t;
    var d = document.createElement('div'); d.className = 'toast ' + (t.cls || '');
    d.innerHTML = pic((t.title ? '<b>' + esc(t.title) + '</b>' : '') + (t.text ? '<span>' + esc(t.text) + '</span>' : ''));
    toasts.innerHTML = ''; toasts.appendChild(d); placeToasts();
    var ms = (t.sec || D.TOAST.sec * (tq.length ? 0.75 : 1)) * 1000;
    setTimeout(function () { d.classList.add('out'); }, ms);
    setTimeout(function () { if (!d.parentNode) return; d.parentNode.removeChild(d); nextToast(); }, ms + 230);
  }
  // Where a toast goes: in the top bar on a wide screen, under the goal box on a narrow one. It
  // keeps clear of the panel, of the lift's button (sideways) and of a job's crystal, when one is at that height.
  function placeToasts() {
    var land = LAND, wide = VW > 1040 && !land, lo = 8, hi = VW - 8, y, mid = VW / 2, r;
    y = wide ? 8 : q('#goal').getBoundingClientRect().bottom + 6;
    if (wide) { lo = Math.max(q('#money').getBoundingClientRect().right, q('#goal').getBoundingClientRect().right) + 8; hi = q('#topR').getBoundingClientRect().left - 8; }
    else if (panel && !panel.hidden && !(VW < 700 && !land)) hi = panel.getBoundingClientRect().left - 8;
    if (land) { r = toScreen(LIFTB.x + LIFTB.w, 0).x + 6; if (hi - r > 200) lo = r; mid = lo + 170; }
    [core.crystal, core.vein.now].forEach(function (x) { if (x && x.m === S().cur) { r = toScreen(CRYS - 46, x.i * ROW + 34); if (r.y < y + 62 && toScreen(0, x.i * ROW + 136).y > y && r.x - 6 - lo > 150) hi = Math.min(hi, r.x - 6); } });
    var w = Math.min(land ? 340 : 400, hi - lo); toasts.style.width = w + 'px'; toasts.style.left = Math.max(lo, Math.min(hi - w, mid - w / 2)) + 'px'; toasts.style.top = y + 'px';
  }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  // ---------------------------------------------------------------- the upgrade panel
  var panel = q('#panel'), pbody = q('#pbody'), pcur = null;
  function deptOf(p) { var M = S().mines[p.m]; return p.kind === 'shaft' ? M.shafts[p.i] : M[p.kind]; }
  function shopOn() { try { return !!(window.TycoonShop && TycoonShop.available && TycoonShop.available()); } catch (e) { return false; } }
  // The boxes of the panel stay for good; refreshPanel writes what changed into them (Tycoon.menu), so a button is never replaced
  // under a finger or a click.
  pbody.innerHTML = '<div class="lv"><b id="plv"></b><span class="to" id="pto"></span></div>' +
    '<div class="ms" id="pms"></div><div class="bar"><i id="pmsb"></i></div>' +
    '<div class="st" id="pst"></div>' +
    '<div class="modes" id="pmodes">' + [1, 10, 50, 'max'].map(function (n) { return '<button data-m="' + n + '">x' + n + '</button>'; }).join('') + '</div>' +
    '<button class="cb g shine" id="buy"></button>' +
    '<div class="needcash" id="pneed" hidden><span id="pneedtx"></span><button class="cb p shine" id="pquick" hidden>' + pic('⚡') + ' <span id="pqt"></span> <small id="pqp"></small></button></div>' +
    '<div class="mg" id="pmg"></div><div class="mg hands" id="phand" hidden></div><p class="note" id="pnote"></p>';
  var mgM = T.menu(q('#pmg')), handM = T.menu(q('#phand'));
  // html into a box that menu looks after. force: 0 not while a finger is on it; 1 now; 2 now and drawn afresh. True when it was drawn afresh.
  function fill(menu, box, html, force) {
    html = pic(html);
    if (!force && menu.held() || force !== 2 && menu.patch(html)) return false;
    menu.redraw(function () { box.innerHTML = html; }); return true;
  }
  (function () {
    q('#pmodes').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; var v = b.getAttribute('data-m'); set.mode = v === 'max' ? 'max' : +v; AU.play('click'); refreshPanel(); });
    var buy = q('#buy'), rep = null;
    function once() {
      if (!pcur) return; var n = core.buyUp(pcur.m, pcur.kind, pcur.i, set.mode);
      if (!n) { AU.play('error'); buy.classList.add('press'); setTimeout(function () { buy.classList.remove('press'); }, 90); }
      else { buy.classList.remove('hit'); void buy.offsetWidth; buy.classList.add('hit'); }
      save(); return n > 0;
    }
    buy.addEventListener('pointerdown', function (e) { e.preventDefault(); clearTimeout(rep); if (once()) rep = setTimeout(function loop() { if (once()) rep = setTimeout(loop, 110); }, 420); });   // holding stops at the first level the cash can't cover
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) { buy.addEventListener(ev, function () { clearTimeout(rep); }); });
    buy.addEventListener('click', function (e) { if (e.detail === 0) once(); });
    q('#pquick').addEventListener('click', function () {
      if (!pcur) return;
      var p = pcur, inf = core.upInfo(p.m, p.kind, p.i, set.mode); if (!inf || inf.can || !inf.n) return;
      var n = inf.n;
      quickBuy(inf.cost - S().cash, L('{n}: level {l}', { n: deptName(p.m, p.kind, p.i), l: inf.to }), function () { core.buyUp(p.m, p.kind, p.i, n); save(); refreshPanel(); });
    });
    q('#phand').addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b || !pcur) return;
      if (b.id === 'phire2') { if (!core.hireHand(pcur.m, pcur.i)) { AU.play('error'); toast(L('Not enough cash'), L('You need {c} more.', { c: money(core.handCost(pcur.m, pcur.i) - S().cash) })); } save(); }
      if (b.id === 'phandq') quickHand(pcur.m, pcur.i);
      if (b.id === 'pextra') { AU.play('click'); try { TycoonShop.open('crew'); } catch (x) {} }
      refreshPanel(1);
    });
    q('#pmg').addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b || !pcur) return;
      if (b.id === 'phire') { if (!core.hire(pcur.m, pcur.kind, pcur.i)) { AU.play('error'); toast(L('Not enough cash'), L('You need {c} more.', { c: money(core.hireCost(pcur.m, pcur.kind, pcur.i) - S().cash) })); } save(); }
      if (b.id === 'phireq') quickHire(pcur.m, pcur.kind, pcur.i);
      if (b.id === 'ppow') { if (core.ability(pcur.m, pcur.kind, pcur.i)) save(); }
      refreshPanel(1);
    });
  })();
  function openPanel(m, kind, i) {
    AU.play('click');
    pcur = { m: m, kind: kind, i: i || 0 };
    panel.hidden = false; document.body.classList.add('panel');
    // a phone held upright: the panel is a bottom sheet, so bring what it is about into the top of the screen
    if (VW < 700 && !LAND) {
      var wy = kind === 'shaft' ? i * ROW + 20 : -330;
      camGoal = Math.max(minCam(), Math.min(maxCam(), wy - (TOPPAD + 20) / SC));
    } else if (!LAND && kind !== 'shaft' && boxed()) camGoal = homeCam();
    var ic = q('#pic'); ic.innerHTML = '';
    var cv = document.createElement('canvas'); cv.width = cv.height = 76; ic.appendChild(cv);
    var c = cv.getContext('2d'); c.scale(2, 2);
    if (kind === 'shaft') A.ore(c, oreIdx(m, i), 19, 19, 30, oreOf(m, i));
    else TycoonIcons.draw(c, kind === 'lift' ? '🛗' : '🚃', 19, 19, 30, A.INK);
    q('#ptitle').textContent = deptName(m, kind, i);
    q('#psub').textContent = kind === 'shaft' ? L('{o} · {d} m deep', { o: L(oreOf(m, i).name), d: (i + 1) * 40 }) : kind === 'lift' ? L('Brings ore up from every shaft') : L('Runs ore to the truck on the rails and sells it');
    q('#pmodes').lastChild.textContent = L('Max'); q('#pqt').textContent = L('Buy now'); q('#phand').hidden = kind !== 'shaft'; pbody.scrollTop = 0;
    refreshPanel(2);
  }
  function closePanel() { panel.hidden = true; pcur = null; document.body.classList.remove('panel'); }
  q('#pclose').addEventListener('click', function () { AU.play('click'); closePanel(); });
  function refreshPanel(force) {
    if (!pcur || panel.hidden) return;
    var p = pcur, d = deptOf(p); if (!d) { closePanel(); return; }
    var inf = core.upInfo(p.m, p.kind, p.i, set.mode), M = S().mines[p.m];
    q('#plv').textContent = L('Level {n}', { n: d.L });
    q('#pto').textContent = inf.n ? '→ ' + inf.to : '';
    var nx = inf.next;
    q('#pms').innerHTML = nx ? esc(L('Level {n}:', { n: nx })) + ' <b>' + esc(p.kind === 'shaft' ? L('output x2') : L('load x2')) + '</b>' : esc(L('Top level'));
    var prev = 0; D.MS.forEach(function (x) { if (x <= d.L) prev = x; });
    q('#pmsb').style.width = (nx ? Math.max(4, (d.L - prev) / (nx - prev) * 100) : 100) + '%';
    // stats now → after this purchase
    var rows = [];
    function after(fn) { var L0 = d.L; d.L = inf.to || L0; var v = fn(); d.L = L0; return v; }
    var sm = core.saleMult() * core.fullMult(p.m), spd = core.perks.speed ? 1.5 : 1, mv = core.moverMult();
    if (p.kind === 'shaft') {
      rows.push([L('Output'), money(core.rate(p.m, p.i) * spd * sm) + '/s', inf.n ? money(after(function () { return core.rate(p.m, p.i); }) * spd * sm) + '/s' : '']);
      rows.push([L('Miners'), core.miners(d.L) + (d.x ? ' + ' + d.x + ' 👷' : ''), inf.n ? core.miners(inf.to) + (d.x ? ' + ' + d.x + ' 👷' : '') : '']);
      if (M.shafts.length > 1) rows.push([L('Share of this mine'), pctTx(core.shaftShare(p.m, p.i)), inf.n ? pctTx(after(function () { return core.shaftShare(p.m, p.i); })) : '']);
    } else if (p.kind === 'lift') {
      var l0 = core.liftStats(p.m, d.L), l1 = inf.n ? core.liftStats(p.m, inf.to) : null;
      rows.push([L('Moves about'), money(core.flow(p.m, true).lift * sm) + '/s', inf.n ? money(after(function () { return core.flow(p.m, true).lift; }) * sm) + '/s' : '', 'spd']);
      rows.push([L('Speed'), spdTx(l0.spd * mv), l1 ? spdTx(l1.spd * mv) : '']);
      rows.push([L('Load per trip'), money(core.liftCap(p.m)), l1 ? money(l1.cap * (core.perks.lift ? 2 : 1)) : '']);
    } else {
      var y0 = core.cartStats(p.m, d.L), y1 = inf.n ? core.cartStats(p.m, inf.to) : null;
      rows.push([L('Sells about'), money(y0.rate * mv * sm) + '/s', y1 ? money(y1.rate * mv * sm) + '/s' : '', 'spd']);
      rows.push([L('Speed'), spdTx(y0.spd * mv), y1 ? spdTx(y1.spd * mv) : '']);
      rows.push([L('Wagons'), y0.wagons, y1 ? y1.wagons : '']);
      rows.push([L('Each wagon carries'), money(core.wCap(p.m)), y1 ? money(y1.cap / y1.wagons) : '']);
    }
    q('#pst').innerHTML = pic(rows.map(function (r) { return '<span' + (r[3] ? ' class="' + r[3] + '"' : '') + '>' + esc(r[0]) + '</span><b' + (r[3] ? ' class="' + r[3] + '"' : '') + '>' + esc(r[1]) + (r[2] !== '' && String(r[2]) !== String(r[1]) ? ' <em>→ ' + esc(r[2]) + '</em>' : '') + '</b>'; }).join(''));
    [].forEach.call(document.querySelectorAll('#pmodes button'), function (b) { var v = b.getAttribute('data-m'); b.classList.toggle('on', String(set.mode) === v); });
    var buy = q('#buy');
    if (inf.top) { buy.innerHTML = esc(L('Top level')); buy.className = 'cb off'; q('#pneed').hidden = true; }
    else {
      buy.innerHTML = esc(L('Upgrade x{n}', { n: inf.n })) + '<small>' + esc(money(inf.cost)) + '</small>';
      buy.className = 'cb ' + (inf.can ? 'g shine' : 'off');
      q('#pneed').hidden = inf.can;
      q('#pneedtx').textContent = L('{c} more', { c: money(inf.cost - S().cash) });
      var qo = !inf.can && quickOffer(inf.cost - S().cash);
      q('#pquick').hidden = !qo; if (qo) q('#pqp').textContent = qo.price;
    }
    if (p.kind === 'shaft') handsCard(p, force);
    // manager
    var mg = q('#pmg'), hired = core.hired(p.m, p.kind, p.i), qh = hired ? '' : quickBtn(core.hireCost(p.m, p.kind, p.i), 'id="phireq"');
    var mtitle = p.kind === 'shaft' ? L('Shaft manager') : p.kind === 'lift' ? L('Lift operator') : L('Minecart driver');
    var pw = p.kind === 'shaft' ? L('Dig Rush') : p.kind === 'lift' ? L('Express') : L('Hustle');
    var html;
    if (!hired) {
      var hc = core.hireCost(p.m, p.kind, p.i), can = S().cash >= hc;
      html = '<canvas width="112" height="112"></canvas><div class="mt"><b>' + esc(mtitle) + '</b>' +
        esc(p.kind === 'shaft' ? L('Digs for you, even while you’re away. No more tapping!') : p.kind === 'lift' ? L('Runs the lift for you, even while you’re away. No more tapping!') : L('Drives the minecart for you, even while you’re away. No more tapping!')) + '</div>' +
        '<div class="bc"><button class="cb ' + (can ? 'y shine' : 'off') + '" id="phire">' + esc(L('Hire')) + '<br>' + esc(money(hc)) + '</button>' + qh + '</div>';
    } else {
      var st = d.ab > 0 ? L('On: {s}', { s: T.time(d.ab) }) : d.cd > 0 ? L('Rest: {s}', { s: T.time(d.cd) }) : L('Ready!');
      html = '<canvas width="112" height="112"></canvas><div class="mt"><b>' + esc(mtitle) + '</b>' + esc(L('{p}: double speed for 30 s.', { p: pw })) + '</div>' +
        '<button class="cb ' + (d.ab <= 0 && d.cd <= 0 ? 'b shine' : 'off') + '" id="ppow">⚡ ' + esc(st) + '</button>';
    }
    if (fill(mgM, mg, html, force)) {
      var cv = mg.querySelector('canvas'), c = cv.getContext('2d'); c.scale(2, 2);
      if (hired) A.manager(c, 28, 28, 25, p.kind, p.i + (p.kind === 'lift' ? 3 : p.kind === 'yard' ? 5 : 0));
      else { A.circ(c, 28, 28, 25); c.fillStyle = '#fff'; c.fill(); c.setLineDash([5, 4]); c.lineWidth = 3; c.strokeStyle = A.INK; c.stroke(); c.setLineDash([]); A.text(c, '?', 28, 28, 26, '#ffb21f'); }
    }
    var note = '';
    var f = core.flow(p.m, true);
    if (f.neck === p.kind || (f.neck === 'shafts' && p.kind === 'shaft')) note = (p.kind === 'shaft' ? L('The shafts are the slowest part of this mine: upgrading them earns more right away.') : L('This is the slowest part of the mine: upgrade it first!'));
    q('#pnote').textContent = note;
    moreCue();
  }
  // a fade at the bottom of the panel while there is more to scroll to
  function moreCue() { pbody.classList.toggle('more', pbody.scrollHeight - pbody.clientHeight - pbody.scrollTop > 6); }
  pbody.addEventListener('scroll', moreCue, { passive: true });

  // Hired hands in the shaft panel: hire one more, "Max" at the cap; the extra ones Extra Hands brings; and while the shop
  // is open, the next Extra Hands pass.
  function nextCrewPass() { var ids = ['crew1', 'crew2', 'crew3']; for (var k = 0; k < ids.length; k++) if (!core.perks[ids[k]]) return ids[k]; return ''; }
  function handsCard(p, force) {
    var el = q('#phand'); if (!el) return;
    var s = deptOf(p), x = s.x || 0, free = core.extraHands(p.m, p.i), max = core.handMax(), c = core.handCost(p.m, p.i), can = x < max && S().cash >= c;
    var extra = x >= max && shopOn() && nextCrewPass(), price = extra ? (TycoonShop.price(extra) || '') : '';
    var qh = x < max && !can ? quickBtn(c, 'id="phandq"') : '';
    var pct = Math.round(D.HANDS.bonus * 100), btn;
    if (x < max) btn = '<button class="cb ' + (can ? 'y shine' : 'off') + '" id="phire2">' + esc(L('Hire')) + '<br>' + esc(money(c)) + '</button>' + qh;
    else if (extra) btn = '<button class="cb p" id="pextra">' + esc(L('+1 more')) + '<br>' + esc(price) + '</button>';
    else btn = '<button class="cb off" disabled>' + esc(L('Max')) + '</button>';
    fill(handM, el, '<span class="hi">👷</span><div class="mt"><b>' + esc(L('Hired hands {n}/{m}', { n: x, m: max })) + (free ? ' +' + free : '') + (x >= max ? ' · ' + esc(L('Max')) : '') + '</b>' +
      esc(L('Extra miners: +{p}% output each.', { p: pct })) + (x + free ? ' ' + esc(L('Now +{p}%.', { p: Math.round(D.HANDS.bonus * (x + free) * 100) })) : '') + '</div><div class="bc">' + btn + '</div>', force);
  }

  // ---------------------------------------------------------------- modals
  var modalEl = q('#modal'), mbox = q('#mbox'), mbody = q('#mbody');
  // live: what the card says now, for one that keeps up with the game while it is open (refreshCard, a few times a second); after:
  // what to do each time it was drawn afresh (pictures, buttons).
  var cardM = T.menu(mbody), live = null, liveAfter = null, cardT = 0;
  function openModal(title, html, small, fresh, after) {
    AU.play('click');
    crewOn = false; starsOn = false; again = null; live = fresh || null; liveAfter = after || null;
    clearTimeout(cineT); cineEl.className = ''; cineEl.hidden = true;      // a card takes over from any banner still up
    q('#mtitle').textContent = title; mbody.innerHTML = pic(html); mbox.className = small ? 'sm' : '';
    q('#boardHost').hidden = true; modalEl.hidden = false; modalAt = performance.now(); mbody.scrollTop = 0; if (after) after();
  }
  function refreshCard(force) { if (live && !modalEl.hidden && fill(cardM, mbody, live(), force) && liveAfter) liveAfter(); }
  function closeModal() { modalEl.hidden = true; crewOn = false; starsOn = false; live = null; var f = onModalClose; onModalClose = null; f && f(); }
  var onModalClose = null, starsOn = false, again = null, welcoming = false;   // again: what opens this card once more, in the other language
  q('#mclose').addEventListener('click', closeModal);
  var modalAt = 0;      // a tap beside the card shuts it, but not the second half of the double tap that opened it
  modalEl.addEventListener('pointerdown', function (e) { if (e.target === modalEl && e.timeStamp - modalAt > 500) closeModal(); });

  // ---------------------------------------------------------------- the crew: every department and the helpers
  var crewOn = false;
  function deptStatus(m, kind, i) {
    var M = S().mines[m], d = kind === 'shaft' ? M.shafts[i] : M[kind];
    if (d.slk > 0) return ['slk', '💤 ' + (d.sk === 1 ? L('On the phone! Tap to wake') : d.sk === 2 ? L('Coffee break! Tap to wake') : L('Napping! Tap to wake'))];
    var auto = kind === 'shaft' ? core.isAuto(m, i) : kind === 'lift' ? core.liftAuto(m) : core.yardAuto(m);
    if (!auto) return ['tap', '👆 ' + L('Waits for your taps')];
    if (d.ab > 0) return ['pow', '⚡ ' + L('Power on')];
    var jam = core.jam(m);
    if (jam === kind) return ['full', L('Too slow: ore is piling up. Upgrade it!')];
    if (kind === 'shaft' && d.bin >= core.crateCap(m, i) * 0.98) return ['full', jam === 'yard' ? L('Crate full: the minecart can’t keep up') : L('Crate full: the lift can’t keep up')];
    if (kind === 'lift' && M.yard.pile >= core.pileCap(m) * 0.98) return ['full', L('Pile full: the minecart can’t keep up')];
    return ['ok', '✅ ' + L('Working')];
  }
  function crewRow(m, kind, i) {
    var M = S().mines[m], d = kind === 'shaft' ? M.shafts[i] : M[kind], st = deptStatus(m, kind, i), hired = core.hired(m, kind, i), btn;
    var icon = kind === 'shaft' ? '⛏️' : kind === 'lift' ? '🛗' : '🚃', hn = kind === 'shaft' ? (d.x || 0) + core.extraHands(m, i) : 0, hands = hn ? ' · 👷' + hn : '';
    if (st[0] === 'slk') btn = '<button class="cb r shine" data-act="wake" data-k="' + kind + '" data-i="' + i + '">' + esc(L('Wake!')) + '</button>';
    else if (!hired) { var hc = core.hireCost(m, kind, i); btn = '<div class="bc"><button class="cb ' + (S().cash >= hc ? 'y shine' : 'off') + '" data-act="hire" data-k="' + kind + '" data-i="' + i + '">' + esc(L('Hire')) + ' <small>' + esc(money(hc)) + '</small></button>' + quickBtn(hc, 'data-act="qhire" data-k="' + kind + '" data-i="' + i + '"') + '</div>'; }
    else { var inf = core.upInfo(m, kind, i, 1); btn = inf.top ? '<button class="cb off" disabled>' + esc(L('Top level')) + '</button>' : '<button class="cb ' + (inf.can ? 'g' : 'off') + '" data-act="up" data-k="' + kind + '" data-i="' + i + '">⬆ <small>' + esc(money(inf.cost)) + '</small></button>'; }
    var who = kind === 'shaft' ? (hired ? L('Manager') : L('No manager')) : kind === 'lift' ? (hired ? L('Operator') : L('No operator')) : (hired ? L('Driver') : L('No driver'));
    var shr = kind === 'shaft' && M.shafts.length > 1 ? ' · ' + pctTx(core.shaftShare(m, i)) : '';
    return '<div class="crow ' + st[0] + '"><span class="ci">' + icon + '</span><div class="cn"><b>' + esc(deptName(m, kind, i)) + ' <em>' + esc(L('LV')) + ' ' + d.L + ' · ' + esc(who) + hands + shr + '</em></b><span>' + esc(st[1]) + '</span></div>' + btn + '</div>';
  }
  // under the Foreman's settings: what this one does, and what he is waiting or saving for right now
  function foreLines() {
    var F = S().fore, b = core.foreShaft(), sh = core.foreKeepShaft(), keep = core.foreKeep(), nm = core.nextMine(), out = [];
    out.push(F.mode === 'all' ? L('Spends all he can on the slowest part.') : F.mode === 'half' ? L('One buy never takes more than half of your cash.') : b >= 0 ? L('Builds the next shaft as soon as you can pay for it, and buys no levels until then.') : L('No shaft left to build, so he buys levels.'));
    out.push(L('Missing managers always come first.'));
    if (F.on && core.foreRest() > 0) out.push('<b>⏳ ' + esc(L('He waits a minute, so you can choose first.')) + '</b>');
    else if (F.on && sh) out.push('<b>' + esc(L('Keeps {c} for {n}.', { c: money(sh.c), n: L('Shaft {n} in {m}', { n: S().mines[sh.m].shafts.length + 1, m: L(D.MINES[sh.m].name) }) })) + '</b>');
    else if (F.on && keep) out.push('<b>' + esc(L('Keeps {c} for {n}.', { c: money(keep), n: nm < 0 ? L('Golden Headframe') : L(D.MINES[nm].name) })) + '</b>');
    return '<span class="fline">' + out.map(function (t) { return t.charAt(0) === '<' ? t : esc(t); }).join(' ') + '</span>';
  }
  function helperCard(type, m) {
    var H = D.HELP[type], Lv = core.helpLevel(type, m), c = core.helpCost(type, m), can = c && S().cash >= c;
    var icon = type === 'fore' ? '📋' : type === 'sup' ? '📣' : type === 'plan' ? '🗓️' : '☕';
    var what = type === 'fore' ? L('Buys upgrades for you, starting with the slowest part.') : type === 'sup' ? L('Wakes up slackers for you.') : type === 'plan' ? L('Managers use their powers by themselves.') : L('A place to rest: workers in this mine slack far less.');
    var btn = !c ? '<button class="cb off" disabled>' + esc(L('Top level')) + '</button>'
      : '<div class="bc"><button class="cb ' + (can ? 'y shine' : 'off') + '" data-act="help" data-t="' + type + '">' + esc(Lv ? L('Level up') : type === 'brk' ? L('Build') : L('Hire')) + ' <small>' + esc(money(c)) + '</small></button>' + quickBtn(c, 'data-act="qhelp" data-t="' + type + '"') + '</div>';
    if (type === 'brk' && !Lv && core.goal().kind === 'brk') { for (var b = 0; b < m; b++) if (S().mines[b].open && core.helpCost('brk', b) < c / 10) { what += ' ' + L('For the goal any mine counts: in {m} it costs only {c}.', { m: L(D.MINES[b].name), c: money(core.helpCost('brk', b)) }); break; } }
    var lvTx = ' <em>' + esc(!Lv ? (type === 'brk' ? L('Not built') : L('Not hired')) : H.max > 1 ? L('Level {n} of {m}', { n: Lv, m: H.max }) : '✓') + '</em>';
    var extra = '';
    if (type === 'fore' && Lv) extra = '<div class="seg sm" data-fset><button data-on="1" class="' + (S().fore.on ? 'on' : '') + '">' + esc(L('On')) + '</button><button data-on="0" class="' + (!S().fore.on ? 'on' : '') + '">' + esc(L('Off')) + '</button></div>' +
      '<div class="seg sm" data-fmode>' + [['half', L('Spend half')], ['all', L('Spend all')], ['save', L('Save for next shaft')]].map(function (o) { return '<button data-mode="' + o[0] + '" class="' + (S().fore.mode === o[0] ? 'on' : '') + '">' + esc(o[1]) + '</button>'; }).join('') + '</div>' + foreLines();
    if (type === 'plan' && Lv) extra = '<div class="seg sm" data-pset><button data-on="1" class="' + (S().plan.on ? 'on' : '') + '">' + esc(L('On')) + '</button><button data-on="0" class="' + (!S().plan.on ? 'on' : '') + '">' + esc(L('Off')) + '</button></div>';
    return '<div class="hcard' + (Lv ? ' got' : '') + '" data-h="' + type + '"><div class="hrow"><span class="ci">' + icon + '</span><div class="cn"><b>' + esc(helperName(type)) + lvTx + '</b><span>' + esc(Lv ? helperLine(type, m) : what) + '</span></div>' + btn + '</div>' + extra + '</div>';
  }
  function crewHtml() {
    var m = S().cur, M = S().mines[m], rows = [];
    M.shafts.forEach(function (_, i) { rows.push(crewRow(m, 'shaft', i)); });
    rows.push(crewRow(m, 'lift', 0)); rows.push(crewRow(m, 'yard', 0));
    var auto = core.perks.auto;
    return '<h3 class="ch">' + esc(L('{n}: your crew', { n: L(D.MINES[m].name) })) + '</h3>' + rows.join('') +
      '<h3 class="ch">' + esc(L('Helpers')) + '</h3><div class="hgrid">' + ['fore', 'sup', 'plan', 'brk'].map(function (t) { return helperCard(t, m); }).join('') + '</div>' +
      '<p class="note">' + esc(auto ? L('Auto-Run is on: every part runs by itself and nobody slacks.') : L('Every part needs its own manager to run by itself (and to earn while you’re away). Managed workers sometimes slack off: tap them, or hire a Supervisor.')) + '</p>';
  }
  // aim: the helper the goal asks for. The card opens there (on a low screen the helpers are under the fold) and rings it once.
  function openCrew(aim) {
    openModal(L('Crew'), crewHtml(), false, crewHtml); crewOn = true;
    var b = typeof aim === 'string' && mbody.querySelector('.hcard[data-h="' + aim + '"]'); if (!b) return;
    b.scrollIntoView({ block: 'center' }); if (b.animate && !calm()) b.animate([{ boxShadow: '0 0 0 0 #ffb21f' }, { boxShadow: '0 0 0 7px #ffb21f' }, { boxShadow: '0 0 0 0 rgba(255,178,31,0)' }], { duration: 700, iterations: 3 });
  }
  mbody.addEventListener('click', function (e) {
    if (!crewOn) return;
    var b = e.target.closest('button'); if (!b) return;
    var m = S().cur, act = b.getAttribute('data-act'), k = b.getAttribute('data-k'), i = +(b.getAttribute('data-i') || 0), ok = true;
    if (act === 'wake') ok = k === 'shaft' ? (core.tapShaft(m, i), true) : k === 'lift' ? core.tapLift(m) === 'wake' : core.tapYard(m) === 'wake';
    else if (act === 'hire') { ok = core.hire(m, k, i); if (!ok) toast(L('Not enough cash'), L('You need {c} more.', { c: money(core.hireCost(m, k, i) - S().cash) })); }
    else if (act === 'up') ok = core.buyUp(m, k, i, 1) > 0;
    else if (act === 'qhire') { quickHire(m, k, i); return; }
    else if (act === 'qhelp') { quickHelp(b.getAttribute('data-t'), m); return; }
    else if (act === 'help') { var t = b.getAttribute('data-t'); ok = core.buyHelp(t, m); if (!ok) toast(L('Not enough cash'), L('You need {c} more.', { c: money(core.helpCost(t, m) - S().cash) })); }
    else if (b.parentNode.hasAttribute('data-fset')) { core.setForeman({ on: b.getAttribute('data-on') === '1' }); AU.play('click'); }
    else if (b.parentNode.hasAttribute('data-fmode')) { core.setForeman({ mode: b.getAttribute('data-mode') }); AU.play('click'); }
    else if (b.parentNode.hasAttribute('data-pset')) { core.setPlanner(b.getAttribute('data-on') === '1'); AU.play('click'); }
    if (!ok) AU.play('error');
    save(); refreshCard(1);
  });

  // Mines: every mine with its art, what it earns and how much of the company's income that is (the newest mine
  // takes nearly all of it), or what the next one costs and how much more its ore is worth.
  // the Golden Headframe's card, after the six mines: what it is for, its next floor, or what opens it
  function towerCard() {
    var c = core.towerCost(), n = S().tower, short = c - S().cash, p = Math.round(D.TOWER.per * 100);
    var btn = c ? '<button class="cb ' + (short <= 0 ? 'y shine' : 'off') + '" data-tower="1">' + esc(L('Build floor {n} for {c}', { n: n + 1, c: money(c) })) + '</button>' : '<button class="cb off" disabled>🔒 ' + esc(L('Open every mine first')) + '</button>';
    return '<div class="card mine tow' + (c ? '' : ' lock') + '"><div class="art"><canvas data-tower-art width="400" height="168"></canvas></div><b>' + esc(L('Golden Headframe')) + (n ? ' · ' + esc(L('Floor {n}', { n: n })) : '') + '</b><span class="rule">✨ ' +
      esc(L('Every floor is +{p}% on all income, and every {k}th is +{q}%, for good. It never runs out, and it stays when you cash in.', { p: p, k: D.TOWER.step, q: Math.round(D.TOWER.big * 100) })) + '</span>' + (n ? '<span class="step">' + esc(L('Now: income x{x}', { x: multTx(core.towerMult()) })) + '</span>' : '') +
      (c && short > 0 ? '<div class="shr"><i style="width:' + Math.max(2, Math.min(100, S().cash / c * 100)).toFixed(1) + '%"></i></div>' : '') + btn + '</div>';
  }
  function towerArt(cv) {
    if (!cv) return; var c = cv.getContext('2d'), W = cv.width, H = cv.height, sk = c.createLinearGradient(0, 0, 0, H);
    sk.addColorStop(0, '#6b4bd8'); sk.addColorStop(1, '#ffb36b'); c.fillStyle = sk; c.fillRect(0, 0, W, H);
    A.sun(c, W * 0.84, 44, 20, 0); c.fillStyle = '#7ee04f'; c.fillRect(0, H - 14, W, 14);
    c.save(); c.translate(W / 2, H - 12); c.scale(0.82, 0.82); A.tower(c, 0, 0, Math.max(1, S().tower), 0.6); c.restore();
  }
  var FULLP = { p: Math.round(D.FULL * 100), q: Math.round(D.FULL_ALL * 100) };
  function minesHtml() {
    // what each mine brings in by itself (its managed parts), so the amount and the share always agree
    var rates = S().mines.map(function (M, m) { return core.flow(m, false).rate; }), tot = rates.reduce(function (a, b) { return a + b; }, 0), sm = core.saleMult(), nOpen = S().mines.filter(function (M) { return M.open; }).length;
    var far = S().cash >= 1e15 || tot * sm >= 1e15 || core.mineCost(nOpen) >= 1e15;   // letters after T on this card
    return '<div class="grid">' + D.MINES.map(function (MD, m) {
      var M = S().mines[m], prevOpen = m === 0 || S().mines[m - 1].open, here = S().cur === m, cost = core.mineCost(m), short = cost - S().cash;
      var btn = M.open ? (here ? '<button class="cb off" disabled>' + esc(L('You are here')) + '</button>' : '<button class="cb b" data-go="' + m + '">' + esc(L('Go there')) + '</button>')
        : prevOpen ? '<button class="cb ' + (short <= 0 ? 'y shine' : 'off') + '" data-open="' + m + '">' + esc(L('Open for {c}', { c: money(cost) })) + '</button>' +
          (short > 0 && quickOffer(short) ? '<button class="cb p" data-quick="' + m + '">⚡ ' + esc(L('Buy now')) + ' ' + esc(quickOffer(short).price) + '</button>' : '')
        : '<button class="cb off" disabled>🔒 ' + esc(L('Open {n} first', { n: L(D.MINES[m - 1].name) })) + '</button>';
      var info;
      if (M.open) info = '<span>' + esc(L('{n} of {t} shafts · {r}', { n: M.shafts.length, t: MD.shafts, r: money(rates[m] * sm) + '/s' })) + '</span>' +
        (nOpen > 1 ? '<div class="shr"><i style="width:' + Math.max(2, tot ? rates[m] / tot * 100 : 0).toFixed(1) + '%"></i></div><span class="shl">' + esc(L('{p} of your income', { p: pctTx(tot ? rates[m] / tot : 0) })) + '</span>' : '') +
        '<span class="' + (core.isFull(m) ? 'step got' : 'shl') + '">' + esc(core.isFull(m) ? L('✓ Every shaft built: +{p}% here and +{q}% in every other mine, for good', FULLP) : L('Build all {t} shafts: +{p}% here and +{q}% in every other mine, for good', { t: MD.shafts, p: FULLP.p, q: FULLP.q })) + '</span>';
      else info = '<span class="step">' + esc(L('First shaft manager included')) + '</span><span class="step">' + esc(L('Ore here is worth {x} times more than in {n}', { x: T.fmt(MD.mult / D.MINES[m - 1].mult), n: L(D.MINES[m - 1].name) })) + '</span>' +
        (prevOpen && short > 0 ? '<div class="shr"><i style="width:' + Math.max(2, Math.min(100, S().cash / cost * 100)).toFixed(1) + '%"></i></div><span class="shl">' + esc(L('{c} more', { c: money(short) })) + '</span>' : '');
      return '<div class="card mine' + (M.open ? '' : ' lock') + '"><div class="art"><canvas data-art="' + m + '" width="400" height="168"></canvas></div><b>' + esc(L(MD.name)) + '</b>' + (MD.ruleTx ? '<span class="rule">✨ ' + esc(L(MD.ruleTx)) + '</span>' : '') + info + btn + '</div>';
    }).join('') + towerCard() + '</div><p class="note">' + esc(L('Every open mine keeps digging while you look at another one. Cash is shared. A new mine soon earns far more than the ones before it.')) + (far && !set.sci ? ' <b>' + esc(L(LETTERS)) + '</b>' : '') + '</p>';
  }
  var LETTERS = '1aa is 1,000T, 1ab is 1,000aa, 1ac is 1,000ab, and so on.';
  // six mines and the Headframe: a wide card on a computer, so none is under the fold; on a phone it opens at your newest mine
  function openMines() {
    openModal(L('Mines'), minesHtml(), false, minesHtml, minesDrawn); mbox.className = 'wide';
    var c = mbody.querySelectorAll('.card.mine:not(.lock)'), l = c[c.length - 1]; if (c.length > 1) mbody.scrollTop = l.getBoundingClientRect().top - mbody.getBoundingClientRect().top - 10;
  }
  function minesDrawn() {
    [].forEach.call(mbody.querySelectorAll('canvas[data-art]'), function (cv) { mineArt(cv, +cv.getAttribute('data-art')); });
    towerArt(mbody.querySelector('[data-tower-art]'));
    q('#mbody .grid').addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.hasAttribute('data-tower')) { closeModal(); closePanel(); tryTower(); return; }
      if (b.hasAttribute('data-quick')) { var mq = +b.getAttribute('data-quick'); closeModal(); quickBuy(core.mineCost(mq) - S().cash, L(D.MINES[mq].name), function () { if (core.openMine(mq)) { closePanel(); save(); } }); return; }
      if (b.hasAttribute('data-go')) { core.view(+b.getAttribute('data-go')); vis = {}; camGoal = null; camY = homeCam(); flash(); closeModal(); closePanel(); save(); }
      if (b.hasAttribute('data-open')) { var m = +b.getAttribute('data-open'); if (core.openMine(m)) { closeModal(); closePanel(); save(); } else { AU.play('error'); toast(L('Not enough cash'), L('You need {c} more.', { c: money(core.mineCost(m) - S().cash) })); } }
    });
  }
  function mineArt(cv, m) {
    var c = cv.getContext('2d'), pal = D.MINES[m].pal, W = cv.width, H = cv.height;
    var sk = c.createLinearGradient(0, 0, 0, H * 0.55); sk.addColorStop(0, pal.sky[0]); sk.addColorStop(1, pal.sky[1]); c.fillStyle = sk; c.fillRect(0, 0, W, H);
    if (D.MINES[m].night) { A.nightStars(c, 0, 0, W, H * 0.4, 1, 14); A.moon(c, W * 0.82, H * 0.22, 16); } else A.sun(c, W * 0.82, H * 0.22, 18, 0);
    c.fillStyle = pal.hill2; c.beginPath(); c.moveTo(0, H * 0.6); for (var x = 0; x <= W; x += 20) c.lineTo(x, H * 0.42 - Math.sin(x * 0.02 + m) * 18); c.lineTo(W, H * 0.6); c.fill();
    c.fillStyle = pal.grass; c.fillRect(0, H * 0.55, W, 10);
    c.fillStyle = c.createPattern(A.rockTile(pal, D.MINES[m].id), 'repeat'); c.fillRect(0, H * 0.55 + 10, W, H);
    for (var k = 0; k < 4; k++) A.ore(c, D.MINES[m].ores[k * 3], 60 + k * 90, H * 0.8, 30, D.ORES[D.MINES[m].ores[k * 3]]);
    A.miner(c, W * 0.5, H * 0.55, { s: 0.9, mode: 'idle', t: 0, k: m });
  }
  function openTrophies() {
    var gl = goalNow(), pay = goalPay(gl);
    var html = '<div class="card" style="margin-bottom:12px"><b>🎯 ' + esc(goalTx(gl)) + '</b>' + (pay ? '<span>' + esc(L('Reward: {c}', { c: pay.replace('+', '') })) + '</span>' : '') + '</div>' +
      '<p class="note" style="margin:0 0 10px">' + esc(L('You have {n} of {m}. The first 32 add 2% to all your income each, for good: +{p}% now. The others pay 10 minutes of income, once.', { n: core.trophiesAll(), m: D.TROPHIES.length, p: core.trophies() * 2 })) + '</p>' +
      // the next ones first, the nearest on top, with how far you are; then the ones you have
      '<div class="grid">' + D.TROPHIES.map(function (t) { var n = core.count(t.kind) / t.n; return { t: t, k: S().troph[t.id] ? -1 : t.kind === 'earn' ? n / 1e3 : Math.min(1, n) }; }).sort(function (a, b) { return b.k - a.k; }).map(function (x) {
        var t = x.t, got = !!S().troph[t.id], at = got || t.kind === 'earn' || t.n < 2 ? '' : ' <b class="tn">' + (t.n < 1e4 ? Math.floor(core.count(t.kind)) + '/' + t.n : T.fmt(core.count(t.kind)) + '/' + T.fmt(t.n)) + '</b>';
        return '<div class="card troph' + (got ? ' got' : '') + '"><div class="ti">' + (got ? '🏆' : '🔒') + '</div><div><b>' + esc(L(t.name)) + '</b><br>' + esc(L(t.text)) + at + '</div></div>';
      }).join('') + '</div>';
    openModal(L('Trophies'), html);
  }
  // Today's jobs: the card is drawn by ../tycoon-jobs.js.
  function openJobs() {
    openModal(L("Today's jobs"), core.jobs.card(), true, function () { return core.jobs.card(); }, function () {
      TycoonJobs.wire(mbody, core.jobs, function () { save(); refreshCard(1); q('#mclose').focus(); });
    });
  }
  // The menu: everything that isn't the mine itself, in one place.
  function openMenu() {
    var can = core.canPrestige(), nt = core.trophiesAll(), ready = core.starReady();
    var item = function (id, ic, name, line, hot) { return '<button class="mi' + (hot ? ' hot' : '') + '" data-mi="' + id + '"><span class="ci">' + ic + '</span><span class="cn"><b>' + esc(name) + '</b><span>' + esc(line) + '</span></span></button>'; };
    var jd = core.jobs.today(), html = '<div class="menu">' +
      (core.jobs.ready() ? item('jobs', '📋', L("Today's jobs") + ' · ' + jd.filter(function (j) { return j.d; }).length + '/' + jd.length, core.jobs.kept() ? core.jobs.keptTx() : L('Three small jobs, each with a prize')) : '') +
      (S().dig ? item('dig', '🦴', L('The dig') + ' · ' + core.dig.round().n + '/' + core.dig.round().of, core.dig.left() > 1 ? L('{n} bones waiting', { n: core.dig.left() }) : core.dig.left() ? L('A bone is waiting') : L('Every bone: +{p}% on every sale, for good', { p: Math.round(D.DIG.rounds[core.dig.round().k].per * 100) })) : '') +
      item('stars', '⭐', L('Stars') + ' · ' + T.fmt(S().stars), can ? L('Cash in: +{n} Stars, income x{x}', { n: T.fmt(core.starsFor()), x: multTx(core.starGainMult()) }) : L('Each Star: +{p}% income for good', { p: Math.round(core.starVal() * 100) }), ready) +
      item('troph', '🏆', L('Trophies') + ' · ' + nt + '/' + D.TROPHIES.length, L('For things you do: income for good, or money')) +
      item('mines', '🗺️', L('Mines'), L('{n} of {t} open', { n: S().mines.filter(function (M) { return M.open; }).length, t: D.MINES.length })) +
      item('set', '⚙', L('Settings'), store.ok ? L('Sound, graphics, language, save code') : L('This browser isn’t saving your game: copy your save code here'), !store.ok) +
      item('mute', set.mute ? '🔇' : '🔊', set.mute ? L('Sound is off') : L('Sound is on'), set.mute ? L('Tap to turn it on') : L('Tap to turn it off')) +
      '<a class="mi" href="../"><span class="ci">⬅️</span><span class="cn"><b>' + esc(L('Back to the Back Room')) + '</b><span>' + esc(store.ok ? L('Your mine is saved') : L('More games')) + '</span></span></a></div>';
    openModal(L('Menu'), html, true);
    [].forEach.call(mbody.querySelectorAll('[data-mi]'), function (b) {
      b.addEventListener('click', function () { var w = b.getAttribute('data-mi'); if (w === 'jobs') openJobs(); else if (w === 'dig') openDig(); else if (w === 'stars') openStars(); else if (w === 'troph') openTrophies(); else if (w === 'mines') openMines(); else if (w === 'mute') { mute(!set.mute); openMenu(); } else openSettings(); });
    });
  }
  // Sound: two sliders in Settings, and one switch over both of them (the menu, or M).
  function applySound() { AU.set(set.mute ? 0 : set.sfx, set.mute ? 0 : set.music); }
  function mute(on) { set.mute = !!on; applySound(); save(); }
  // ---------------------------------------------------------------- Stars: cashing in and the Star Powers
  var POW = {
    crew: ['🤝', 'Loyal Crew', function (l) { var n = D.POWERS.crew.shafts[l - 1]; return n === 1 ? L('In every mine the lift operator, the minecart driver and the first shaft manager work for free.') : L('In every mine the lift operator, the minecart driver and the managers of the first {n} shafts work for free.', { n: n }); }, function (l) { return String(D.POWERS.crew.shafts[l - 1]); }],
    head: ['💰', 'Head Start', function (l) { return L('Every run starts with {c} in the bank. A level you buy counts at once.', { c: money(D.POWERS.head.cash[l - 1]) }); }, function (l) { return money(D.POWERS.head.cash[l - 1]); }],
    shine: ['✨', 'Brighter Stars', function (l) { return L('Every Star is worth +{p}% income.', { p: Math.round((D.STAR.bonus + D.POWERS.shine.add * l) * 100) }); }, function (l) { return '+' + Math.round((D.STAR.bonus + D.POWERS.shine.add * l) * 100) + '%'; }],
    gear: ['⚙️', 'Greased Gear', function (l) { return L('The lift and the minecart move {p}% faster.', { p: Math.round(D.POWERS.gear.add * l * 100) }); }, function (l) { return Math.round(D.POWERS.gear.add * l * 100) + '%'; }],
    arm: ['💪', 'Strong Arm', function (l) { return L('Every tap pays at least {p}% of what you earn in a second.', { p: Math.round(core.handShare(l) * 100) }); }, function (l) { return Math.round(core.handShare(l) * 100) + '%'; }],
    vein: ['⛏️', 'Rich Veins', function (l) { return L('A gold vein pays {n} minutes of income.', { n: core.veinSec(l) / 60 }); }, function (l) { return core.veinSec(l) / 60 + ' min'; }],
    deal: ['🏷️', 'Haggler', function (l) { return L('New shafts and new mines cost {p}% less.', { p: Math.round(D.POWERS.deal.off * l * 100) }); }, function (l) { return Math.round(D.POWERS.deal.off * l * 100) + '%'; }],
    night: ['🌙', 'Night Shift', function (l) { var h = D.POWERS.night.hours * l; return h === 1 ? L('Away earnings count 1 more hour.') : L('Away earnings count {h} more hours.', { h: h }); }, function (l) { return '+' + D.POWERS.night.hours * l + ' h'; }]
  };
  var justGot = {};                                       // the Star Power bought last, and when: its card lights up
  function powerCard(id) {
    var P = D.POWERS[id], info = POW[id], lv = core.powerLevel(id), cost = core.powerCost(id), can = cost && core.starsLeft() >= cost;
    var line = esc(info[2](Math.max(1, lv))) + (lv > 0 && lv < P.max ? ' <i>→ ' + esc(info[3](lv + 1)) + '</i>' : '');
    var btn = !cost ? '<button class="cb off" disabled>' + esc(L('Max')) + '</button>' : '<button class="cb ' + (can ? 'y shine' : 'off') + '" data-pow="' + id + '"><i class="star">⭐</i> ' + T.fmt(cost) + '</button>';
    return '<div class="pw' + (!cost ? ' max' : can ? ' can' : '') + (justGot.id === id && Date.now() - justGot.at < 700 ? ' bought' : '') + '"><span class="pi">' + info[0] + '</span><div class="pn"><b>' + esc(L(info[1])) + '<em>' + lv + '/' + P.max + '</em></b><span>' + line + '</span></div>' + btn + '</div>';
  }
  // Cashing in, in words: is it worth it yet, and how long the way back takes (core.backMins, measured).
  function starAdvice() {
    var m = core.starMult(), t = core.backMins(), near, x = core.starGainMult(), w = S().stars || S().stats.prest ? D.STAR_READY : D.STAR_FIRST, ok = core.starReady(), b = core.headCash();
    near = !ok && multTx(m * x) === multTx(m * w);          // never "from x2" under a picture that already says x2
    return '<p class="sadv' + (ok ? ' yes' : '') + '"><b>' + esc(ok ? x >= w * 1.5 ? L('A big jump, and worth it now.') : L('Worth it now.') : near ? L('Nearly: a few more Stars and it is worth it.') : L('You can, but the jump is still small. Keep digging: it is worth it from x{w}.', { w: multTx(m * w) })) + '</b> ' +
      esc(L('You start again with {b}, and it takes about {t} to {u} minutes of play until you earn as much as now. Then you go further than before.', { b: money(b), t: t[0], u: t[1] })) + '</p>';
  }
  function starFlow(gain) {
    return '<div class="sflow"><div><small>' + esc(L('Income now')) + '</small><b>x' + multTx(core.starMult()) + '</b></div><i>➜</i><div class="to"><small>' + esc(L('After cashing in')) + '</small><b>x' + multTx(core.starMult(gain)) + '</b></div></div>';
  }
  // The question before it happens: what stays and what starts over, in this player's own mine.
  function askHtml() {
    var s = S(), gain = core.starsFor(), names = D.MINES.filter(function (MD, m) { return m && s.mines[m].open; }).map(function (MD) { return L(MD.name); }), help = ['fore', 'sup', 'plan'].filter(function (t) { return core.helpLevel(t, 0); }).map(helperName), full = 0;
    for (var k in s.full) full++;
    function list(title, a) { return '<div><b>' + esc(title) + '</b><ul>' + a.filter(Boolean).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>'; }
    return '<div class="askq"><div><p class="sq">' + esc(L('Cash in your mines now?')) + '</p>' + starFlow(gain) + starAdvice() + '</div><div class="keep">' +
      list(L('You keep'), [L('Your Stars and Star Powers'), help.join(' · '), core.powerLevel('crew') ? '' : L('Shaft 1’s manager and the lift operator: they come along for free'), L('Trophies, goals and boosts'), core.jobs.ready() ? L("Today's jobs") : '',
        s.dig ? L('The dig and its bones') : '', full ? L('What every finished mine adds: +{p}% there, +{q}% in the others', { p: Math.round(D.FULL * 100), q: Math.round(D.FULL_ALL * 100) }) : '', s.tower ? L('The Golden Headframe') : '', shopOn() ? L('What you bought in the shop') : '']) +
      list(L('You start over'), [L('Your cash: {m}', { m: money(s.cash) }), names.length ? L(names.length > 1 ? 'These mines close until you open them again: {m}' : 'This mine closes until you open it again: {m}', { m: names.join(', ') }) : '', L('Every shaft and every level'), L('All other managers, the hired hands and the break rooms')]) + '</div>' +
      '<div class="sgo"><button class="cb" id="starNo">' + esc(L('Not yet')) + '</button><button class="cb y shine" id="starYes">' + starTx(L('Cash in: +{n} ⭐', { n: T.fmt(gain) })) + '</button></div></div>';
  }
  function starTx(t) { return esc(t).replace('⭐', '<i class="star">⭐</i>'); }
  function starsHtml() {
    if (starAsk && core.canPrestige()) return askHtml();
    var gain = core.starsFor(), can = core.canPrestige(), ready = core.starReady(), now = S().stars, need = core.starNeed(), ns = core.nextStar();
    var cash = '<div class="scash' + (ready ? ' ready' : '') + '">' +
      starFlow(gain) +
      '<div class="sgain">' + esc(can ? L('+{n} Stars are waiting', { n: T.fmt(gain) }) : (now ? L('Earn {c} more to bank more Stars', { c: money(need) }) : L('Earn {c} more to bank your first Stars', { c: money(need) }))) + '</div>' +
      '<div class="bar sbar"><i style="width:' + (ns.p * 100).toFixed(1) + '%"></i></div>' +
      '<div class="snext">' + esc(L('Next Star: earn {c} more', { c: money(ns.left) })) + '</div>' +
      (can ? starAdvice() : '') +
      '<button class="cb ' + (ready ? 'y shine' : can ? '' : 'off') + '" id="starGo">' + starTx(can ? L('Cash in: +{n} ⭐', { n: T.fmt(gain) }) : L('Not yet')) + '</button>' +
      '<p class="note">' + esc(L('Cashing in trades your mines for Stars: every mine you opened closes, and you start again in Sunny Hollow. The game asks first and shows what you keep.')) + '</p></div>';
    var left = core.starsLeft();
    return '<div class="shead"><div class="big">⭐ ' + T.fmt(now) + '</div><div class="smul">' + esc(L('All income')) + ' <b>x' + multTx(core.starMult()) + '</b></div></div>' +
      '<p class="note ctr" style="margin-top:6px">' + esc(L('Every Star is +{p}% income, for good. Stars come from everything your mines have ever earned, so each run has to go further than the last.', { p: Math.round(core.starVal() * 100) })) + '</p>' + cash +
      '<h3 class="ch">' + esc(L('Star Powers')) + '<em>' + esc(L('⭐ {n} to spend', { n: T.fmt(left) })) + '</em></h3>' +
      '<div class="pgrid">' + powIds.map(function (id) { return powerCard(id); }).join('') + '</div>' +
      '<p class="note">' + esc(L('Powers are kept for good. Spending Stars on them never lowers your income.')) + '</p>';
  }
  var starAsk = false, askAt = 0;                         // the card, or the question before cashing in
  var powIds = D.POWER_ORDER;                             // what you can still buy first, as it was when the card opened: nothing moves while you buy
  function openStars() { starAsk = false; powIds = [true, false].reduce(function (a, more) { return a.concat(D.POWER_ORDER.filter(function (id) { return !!core.powerCost(id) === more; })); }, []); openModal(L('Stars'), starsHtml(), false, starsHtml); starsOn = true; }
  function askStars(on) { starAsk = on; askAt = Date.now(); AU.play('click'); refreshCard(2); mbody.scrollTop = 0; q(on ? '#starNo' : '#starGo').focus({ preventScroll: true }); }
  mbody.addEventListener('click', function (e) {
    if (!starsOn) return;
    var b = e.target.closest('button'); if (!b) return;
    if (b.hasAttribute('data-pow')) {
      var id = b.getAttribute('data-pow');
      if (!core.buyPower(id)) { AU.play('error'); toast(L('Not enough Stars'), L('Cash in to earn more.'), ''); return; }
      var r = b.getBoundingClientRect(); party(26, r.left + r.width / 2, r.top, true, true);
      save(); return;
    }
    if (b.id === 'starGo') {
      if (!core.canPrestige()) { AU.play('error'); return; }
      askStars(true);
    }
    if (b.id === 'starNo') askStars(false);
    if (b.id === 'starYes' && Date.now() - askAt > 500) { closeModal(); core.prestige(); save(); }   // (the second half of a double tap does not answer)
  });
  function openSettings() {
    var html =
      '<div class="srow"><h3>' + esc(L('Sound')) + '</h3><input type="range" id="sSfx" min="0" max="1" step="0.05" value="' + set.sfx + '"></div>' +
      '<div class="srow"><h3>' + esc(L('Music')) + '</h3><input type="range" id="sMus" min="0" max="1" step="0.05" value="' + set.music + '"></div>' +
      '<div class="srow"><h3>' + esc(L('Graphics')) + '</h3><div class="seg" id="sGfx">' + [['low', L('Low')], ['med', L('Medium')], ['high', L('High')]].map(function (o) { return '<button data-v="' + o[0] + '" class="' + (gfx() === o[0] ? 'on' : '') + '">' + esc(o[1]) + '</button>'; }).join('') + '</div></div>' +
      '<div class="srow"><h3>' + esc(L('Numbers')) + '</h3><div class="seg" id="sNum"><button data-v="0" class="' + (!set.sci ? 'on' : '') + '">1.2M, 3aa</button><button data-v="1" class="' + (set.sci ? 'on' : '') + '">1.2e6</button></div><p class="note">' + esc(L(LETTERS)) + '</p></div>' +
      '<div class="srow"><h3>' + esc(L('Language')) + '</h3><div data-lang-toggle></div></div>' +
      '<div class="srow"><h3>' + esc(L('Save code')) + '</h3><p class="note">' + esc(L('Copy this code to move your mine to another browser, or paste a code and load it.')) + '</p><textarea id="sCode"></textarea>' +
      '<div class="seg" style="margin-top:6px"><button id="sExp">' + esc(L('Show my code')) + '</button><button id="sImp">' + esc(L('Load this code')) + '</button></div></div>' +
      '<div class="srow" id="sOld">' + T.oldGames(store, 'cb') + '</div>' +
      '<div class="srow"><button class="cb r" id="sReset" style="width:100%">' + esc(L('Start over')) + '</button></div>';
    openModal(L('Settings'), html, true); again = openSettings;
    q('#boardHost').hidden = false;
    q('#sSfx').addEventListener('input', function () { set.sfx = +this.value; if (set.sfx > 0) set.mute = false; applySound(); });
    q('#sSfx').addEventListener('change', function () { AU.play('coin'); save(); });
    q('#sMus').addEventListener('input', function () { set.music = +this.value; if (set.music > 0) set.mute = false; applySound(); });
    q('#sGfx').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; set.gfx = b.getAttribute('data-v'); [].forEach.call(this.children, function (x) { x.classList.toggle('on', x === b); }); resize(); save(); });
    q('#sNum').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; set.sci = b.getAttribute('data-v') === '1'; T.sci = set.sci; [].forEach.call(this.children, function (x) { x.classList.toggle('on', x === b); }); save(); });
    q('#sExp').addEventListener('click', function () { save(); q('#sCode').value = store.exportText(core.save()); q('#sCode').select(); });
    q('#sImp').addEventListener('click', function () {
      var o = store.importText(q('#sCode').value);
      if (!o) { toast(L('That code didn’t work'), L('Check you copied all of it.')); return; }
      shelve(); loadState(o); closeModal(); toast(L('Save loaded'), '', 'gold');
    });
    q('#sOld').addEventListener('click', function (e) {
      var b = e.target.closest('[data-old]'); if (!b) return;
      save(); var o = store.swap(b.getAttribute('data-old'), S().totalEarn);
      if (!o) { toast(T.say('Your old game could not be loaded'), ''); return; }
      loadState(o); closeModal(); toast(T.say('Your old game is back'), '', 'gold');
    });
    q('#sReset').addEventListener('click', askReset);
  }
  // The game played until now goes on the shelf (tycoon.js, OLD GAMES) before another one takes its place.
  function shelve() { save(); store.shelve(S().totalEarn); }
  function askReset() {
    openModal(T.say('Start over from nothing?'), T.startOver(esc(L('Your mines, your cash, your Stars, the dig and your trophies all go.'))) +
      '<div class="sgo"><button class="cb" id="rNo">' + esc(T.say('Cancel')) + '</button><button class="cb r" id="rYes">' + esc(T.say('Delete my save')) + '</button></div>', true);
    again = askReset; var at = performance.now();
    q('#rNo').addEventListener('click', openSettings);
    q('#rYes').addEventListener('click', function (e) {
      if (e.timeStamp - at < 500) return;                   // the second half of a double tap does not answer (timeStamp: when it was tapped, however late a slow laptop gets to it)
      shelve(); store.wipe(); loadState(null); closeModal(); toast(L('A fresh start'), '');
    });
    q('#rNo').focus({ preventScroll: true });
  }
  var welcomeAd = null;                                     // while the card is open: shows its ad button, or hides it
  document.addEventListener('tycoon:adstate', function () { if (welcomeAd) welcomeAd(); });
  function welcome(res) {
    var capH = Math.round((res.cap || core.offlineCap()) / 3600), doubled = false;
    var html = '<div class="ctr welc"><div class="wl"><p>' + esc(L('Welcome back! Your managers kept the mine going:')) + '</p>' +
      '<div class="big" id="wAmt">+' + esc(money(res.cash)) + '</div>' +
      '<p class="note">' + esc(L('Counted: {t} ({h} h max).', { t: T.time(res.sec), h: capH })) + ' ' +
      esc(core.perks.offline ? L('Idle Pro: away earnings at 100%, up to {h} hours.', { h: capH }) : L('Away earnings are 50% of what your managed mine makes, up to {h} hours. Only parts with a manager earn.', { h: capH })) + (res.boost > 0 ? ' ' + esc(L('Your boost ran for {t} of that time.', { t: T.time(res.boost) })) : '') + '</p></div>' +
      '<button class="cb y shine" id="wGo">' + esc(L('Collect!')) + '</button>' +
      '<button class="cb adw" id="wAd" type="button" data-no-ad-refresh hidden><span class="tv" aria-hidden="true">' + pic('📺') + '</span>' + esc(L('Watch ad: +25%')) + '<small class="adt">' + esc(L('AD')) + '</small></button></div>';
    openModal(L('Welcome back'), html, true); welcoming = true;
    backToast();   // a message already up is said again when the card is gone
    hold = res.cash;                                        // the counter waits, then counts up as the coins land
    roll(q('#wAmt'), 0, res.cash, 900, function (v) { return '+' + money(v); });
    function collect() { welcoming = false; tq.forEach(function (x) { x.at = Date.now(); }); if (!tBusy) nextToast(); welcomeAd = null; core.youFirst(); hold = 0; flyCoins(WW / 2, camY + VH / SC / 2, 24); party(110); kick(0.4); AU.play('welcome'); }
    onModalClose = collect;
    q('#wGo').addEventListener('click', closeModal);
    // the ad can be ready later than this card: at the start of the page it always is (attach comes after), and Google takes seconds
    var ad = q('#wAd');
    welcomeAd = function () { ad.hidden = doubled || !(res.cash > 0 && window.TycoonAds && TycoonAds.ready && TycoonAds.ready('away')); };
    welcomeAd();
    ad.addEventListener('click', function () {
      if (doubled || !window.TycoonAds) return;
      TycoonAds.watch('away', function () {
        if (doubled) return; doubled = true;
        var more = res.cash * TycoonAds.AWAY; shopCore.grant(more, 'ad'); hold += more;
        welcomeAd();
        var a = q('#wAmt'); if (a) { a.textContent = '+' + money(res.cash + more); a.classList.remove('pop'); void a.offsetWidth; a.classList.add('pop'); }
        party(80); AU.play('big');
      });
    });
  }

  q('#minesBtn').addEventListener('click', openMines);
  q('#crewBtn').addEventListener('click', function () { openCrew(q('#goal').classList.contains('can') ? goalNow().kind : ''); });   // (a helper you can pay for is what you came for)
  q('#menuBtn').addEventListener('click', openMenu);
  q('#starBtn').addEventListener('click', openStars);
  jobLn.addEventListener('click', openJobs);
  q('#gTwo').addEventListener('click', function () { AU.play('click'); if (second === 'star') openStars(); else openDig(); });
  q('#goalB').addEventListener('click', function () {
    var gl = goalNow(), m = S().cur, M = S().mines[m];
    if (gl.kind === 'shafts' && gl.m != null && gl.m !== m) openMines();
    else if (gl.kind === 'shafts') scrollTo(M.shafts.length * ROW + 60);
    else if (gl.kind === 'liftL' || gl.kind === 'yardL' || gl.kind === 'lboss' || gl.kind === 'yboss') camGoal = minCam();
    else if (/^(fore|sup|brk|wakesG|plan)$/.test(gl.kind)) openCrew(gl.kind);
    else if (gl.kind === 'abil') { if (M.shafts.length) { openPanel(m, 'shaft', 0); var pb = q('#ppow'); if (pb) pb.scrollIntoView({ block: 'center' }); } }
    else if (gl.kind === 'mines' || gl.kind === 'tower') openMines();
    else if (gl.kind === 'prest' || gl.kind === 'powers' || gl.kind === 'stars') openStars();
    else if (gl.kind === 'handsN') { if (M.shafts.length) openPanel(m, 'shaft', M.shafts.length - 1); }
    else if (gl.i != null) scrollTo(gl.i * ROW + 80);
    AU.play('click');
  });
  // shop buttons are handled by tycoon-shop.js (data-tycoon-shop); close our panels when the shop opens
  document.addEventListener('tycoon:shop', function (e) { if (e.detail && e.detail.open) { closeModal(); } });
  document.addEventListener('tycoon:shopstate', function () { updateHud(true); });
  document.addEventListener('backroom:lang', function () { gTwoK = '?'; updateHud(true); if (pcur) openPanel(pcur.m, pcur.kind, pcur.i); if (!modalEl.hidden && again) { var y = mbody.scrollTop, y2 = mbox.scrollTop, lt = mbody.contains(document.activeElement); again(); mbody.scrollTop = y; mbox.scrollTop = y2; if (lt && (lt = mbody.querySelector('[data-lang-toggle] button'))) lt.focus(); } });

  // The goal in the box. "Cash in for Stars" is never the goal itself: the box names the next thing to build, the cheapest of a shaft
  // (also one in an old mine that was never finished), the next mine and the Golden Headframe (next: true, and it pays nothing), and
  // once cashing in is worth it that is its second line (starLine). So somebody who never cashes in is never stuck on it.
  // The endless "Earn $X in all" goal waits the same way after a cash-in, until this run has earned a tenth of it.
  function goalNow() {
    var gl = core.goal(), far = gl.kind === 'earn' && gl.endless && S().runEarn < gl.n * 0.1;
    if (gl.kind !== 'prest' && !far) return gl;
    var b = core.foreShaft(), k = core.nextMine(), c = core.towerCost(), a = [];
    S().mines.forEach(function (M, m) { var bc = M.open && (m === b || !core.isFull(m)) ? core.buildCost(m) : 0; if (bc) a.push({ kind: 'shafts', text: S().mines[1].open ? 'Shaft {n} in {m}: {c}' : 'Build Shaft {n}: {c}', n: M.shafts.length + 1, c: bc, m: m, mine: D.MINES[m].name }); });
    if (k > 0) a.push({ kind: 'mines', text: 'Open {m}: {c}', n: 1, c: core.mineCost(k), mine: D.MINES[k].name });
    if (c) a.push(core.towerNext());
    if (!a.length) return gl; a.sort(function (x, y) { return x.c - y.c; }); a[0].next = true; a[0].at = Math.min(1, S().cash / a[0].c); return a[0];
  }
  function goalTx(gl) { return L(gl.text, { c: money(gl.c || gl.n), n: gl.n, p: gl.p, m: gl.mine ? L(gl.mine) : '' }); }
  // What the goal's button costs, when one purchase does it: the box then says the price and fills up with your cash (it stood at 3% until
  // the very moment you bought it). 0 for every other goal.
  function goalCost(gl) {
    if (gl.next || gl.n - core.goalCount(gl) !== 1) return 0;
    var m = S().cur, k = gl.kind, i = gl.i || 0;
    if (k === 'mgr') { if (!S().mines[m].shafts[i]) m = 0; return S().mines[m].shafts[i] ? core.hireCost(m, 'shaft', i) : 0; }
    if (k === 'lboss' || k === 'yboss') return core.hireCost(m, k === 'lboss' ? 'lift' : 'yard', 0);
    if (k === 'fore' || k === 'sup' || k === 'brk' || k === 'plan') return core.helpCost(k, m);
    if (k === 'handsN') return core.handCost(m, S().mines[m].shafts.length - 1);
    if (k === 'mines') return core.mineCost(core.nextMine());
    if (k === 'shafts') { var b = -1; S().mines.forEach(function (M, j) { if (M.open && M.shafts.length === gl.n - 1 && (b < 0 || j === S().cur)) b = j; }); return b < 0 ? 0 : core.buildCost(b); }
    return 0;
  }
  function goalPay(gl) { return gl.next ? '' : gl.kind === 'prest' ? '+' + T.fmt(core.starsFor()) + ' ⭐' : '+' + money(core.goalReward(gl)); }

  // ---------------------------------------------------------------- HUD
  var cashEl = q('#cash'), incEl = q('#inc'), dispCash = core.S.cash, hudT = 0, hold = 0, starTold = false;
  // Sideways the goal box stands between the cash and the Stars (or the open panel), both as wide as what they say. It takes the room
  // there is and doesn't give a few pixels back, so it stays still while the numbers beside it change.
  var topFit = null;
  function fitTop() {
    var sub = q('#sub'); if (!LAND) { if (topFit) { topFit = null; sub.style.left = sub.style.maxWidth = ''; } return; }
    var a = Math.ceil(q('#money').getBoundingClientRect().right) + 7, b = Math.floor((panel && !panel.hidden ? panel : q('#topR')).getBoundingClientRect().left) - 7;
    if (topFit && a <= topFit[0] && a > topFit[0] - 24) a = topFit[0];
    if (topFit && b >= topFit[1] && b < topFit[1] + 24) b = topFit[1];
    if (topFit && a === topFit[0] && b === topFit[1]) return;
    topFit = [a, b]; sub.style.left = a + 'px'; sub.style.maxWidth = Math.max(0, b - a) + 'px';
  }
  function updateHud(force) {
    var gl = goalNow(), cnt = gl.next ? 0 : core.goalCount(gl), pr = Math.min(1, cnt / gl.n);
    AU.tune(D.MINES[S().cur].tune);                       // the music of the mine on view
    q('#goal').hidden = false;
    var gc = goalCost(gl), full = gc ? Math.min(1, S().cash / gc) : gl.at != null ? gl.at : gl.kind === 'prest' ? 1 : pr;
    q('#gtx').textContent = goalTx(gl) + (gc && VW >= 700 && !LAND ? ': ' + money(gc) : '');   // (a phone's box has no room for it, there only the bar fills)
    q('#gbar').style.width = Math.max(3, full * 100) + '%';
    q('#goal').classList.toggle('can', (gc > 0 || !!gl.next) && full >= 1);                  // you can pay for it now
    var gp = goalPay(gl); if (gp !== goalPayK) { goalPayK = gp; q('#grw').innerHTML = pic(esc(gp)); } q('#grw').hidden = !gp;
    if (welcoming) core.youFirst();                        // the Foreman's minute starts when the card closes
    // the second line: whichever matters now, never more than one (secondLine)
    var had = !!second, what = second = (!digSeen && !core.goal().endless && secondLine() === 'dig' ? '' : starLine()) || secondLine(), b2 = what === 'dig' && core.dig.now(), l2 = b2 ? L('The dig: {b}', { b: dv.of(b2.round, D.DIG.list[b2.c].bones[b2.part]) }) + '|' + b2.got + '/' + b2.of : what === 'star' ? L('Cash in for Stars') + '|x' + multTx(core.starGainMult()) : '';
    if (l2 !== gTwoK) { gTwoK = l2; q('#gTwo').hidden = !l2; l2 = l2.split('|'); q('#gTwo').innerHTML = pic(what === 'star' ? '⭐' : '🦴') + ' <span>' + esc(l2[0]) + '</span><b>' + esc(l2[1] || '') + '</b>'; }
    TycoonJobs.line(jobLn, core.jobs, what !== 'job');
    if (had !== !!second) resize();
    fitTop();
    var gr = q('#goal').getBoundingClientRect(), bb = gr.bottom, top = LAND && camGoal === null && Math.abs(camY - homeCam()) < 4;
    goalR = gr.right;
    if (bb !== boxB) { boxB = bb; if (top) camGoal = homeCam(); }
    if (tBusy) placeToasts();
    // the Stars chip: shown once Stars exist (or the first are close); gold with the multiplier once cashing in is worth it
    var sb = q('#starBtn'), ready = core.starReady(), gainS = core.starsFor();
    sb.hidden = !(S().stars > 0 || gainS > 0 || S().stats.prest > 0);
    sb.classList.toggle('ready', ready);
    q('#starBtn .sl').textContent = ready ? L('Cash in') : '';
    q('#starTx').innerHTML = ready ? 'x' + multTx(core.starGainMult()) : T.fmt(S().stars) + (gainS >= D.STAR.min ? '<span class="sg"> +' + T.fmt(gainS) + '</span>' : '');
    if (ready && !starTold) { starTold = true; toast('⭐ ' + L('Time to cash in!'), L('Stars would multiply your income by {x}.', { x: multTx(core.starGainMult()) }), 'gold'); }
    if (!ready && gainS < D.STAR.min) starTold = false;
    q('#menuN').hidden = store.ok;
    // the letters after T, said once: when the cash or the thing to save for first gets there
    if (!set.abc && !set.sci && modalEl.hidden && !tBusy && Math.max(S().cash, gl.c || 0, gl.kind === 'earn' ? gl.n : 0) >= 1e15) { set.abc = 1; toast(L('1aa = 1,000T'), L('After T come aa, ab, ac... Each one is 1,000 times the one before.'), 'gold', 6); }
    // the dock shows a button once it is useful: Crew after the first hire (or anyone slacking), Mines from the 5th shaft
    var M0 = S().mines, crewOk = S().stats.hired > 0 || core.perks.auto, minesOk = M0.some(function (M, k) { return k > 0 && M.open; }) || M0[0].shafts.length >= 5 || core.goal().kind === 'mines';
    var dk = q('#dock'), was = q('#crewBtn').hidden + ':' + q('#minesBtn').className;
    q('#crewBtn').hidden = !crewOk; q('#minesBtn').hidden = !crewOk && !minesOk;
    q('#minesBtn').classList.toggle('wait', !minesOk);     // its place is kept from the start, so that Crew never moves
    document.body.classList.toggle('adon', !!q('#ads .adb:not([hidden])'));   // a phone's dock makes room for the ad button
    if (!force && was !== q('#crewBtn').hidden + ':' + q('#minesBtn').className) { dk.classList.remove('pop'); void dk.offsetWidth; dk.classList.add('pop'); }
    // a "!" on Mines when the next mine can be opened
    var nx = -1; M0.forEach(function (M, k) { if (nx < 0 && !M.open) nx = k; });
    var mineOk = nx > 0 && S().cash >= core.mineCost(nx);
    q('#minesN').hidden = !mineOk; q('#minesBtn').classList.toggle('alert', mineOk);
    var inc = core.income(), idle = core.idleRate();
    // the lift or the minecart asleep stops the whole mine: say that, not +$0/s
    var asleep = inc < idle * 0.7 && core.slackers(S().cur).filter(function (x) { return x.kind !== 'shaft'; })[0];
    incEl.innerHTML = asleep ? pic('💤 ') + esc(asleep.kind === 'lift' ? L('Lift asleep!') : L('Minecart asleep!')) : '+' + esc(money(Math.max(inc, 0))) + '/s'; incEl.classList.toggle('slk', !!asleep);
    // boosts
    var bs = S().boosts, h = '';
    if (bs.length) { var bt = 0; bs.forEach(function (b) { bt = Math.max(bt, b.t); }); h = '<span class="chip">' + pic('⚡ ') + esc(L('x{m} income', { m: +core.boostMult().toFixed(2) })) + ' ' + T.time(bt) + '</span>'; }
    q('#boosts').innerHTML = h;
    var paid = bs.filter(function (b) { return b.id === 'paid2x'; })[0];
    q('#boostTx').textContent = paid ? T.time(paid.t) : '2x';
    q('#boostBtn').classList.toggle('on', !!paid);
    var nS = core.slackers(S().cur).length;                 // (this mine's: the card and the arrows show no other, and counting them all it said 5 with nobody to wake)
    var cb = q('#crewN'); cb.hidden = !nS; cb.textContent = nS; q('#crewBtn').classList.toggle('alert', nS > 0);
    cardT += 1; if (cardT >= 2) { cardT = 0; refreshCard(); }
  }

  // 'dig', 'job' or '': what the second line of the box is about. The dig until it has been looked at once; then whichever of the two
  // you are in the middle of (its count moved in the last minute); else a job, and once those are done, a bone that waits.
  var boxB = 0, second = '', gTwoK = '', goalPayK = null, digSeen = false, seen = { job: '', dig: '' }, movedAt = { job: -1e9, dig: -1e9 }, jobIds = '';
  function moved(k, v) { if (seen[k] !== v) { if (seen[k]) movedAt[k] = performance.now(); seen[k] = v; } return performance.now() - movedAt[k] < 60000; }
  function secondLine() {
    var today = core.jobs.today(), ids = today.map(function (j) { return j.i; }).join(); if (ids !== jobIds) { jobIds = ids; seen.job = ''; }   // a new day's list is not work you did
    var b = core.dig.now(), job = !!core.jobs.line(), bm = moved('dig', b ? b.n + ':' + b.got : ''), jm = moved('job', today.map(function (j) { return j.i + j.n; }).join('|'));
    if (b && (!b.n && !b.got && !digSeen || bm && movedAt.dig >= movedAt.job)) return 'dig';
    if (job && jm) return 'job';
    return b && bm ? 'dig' : job ? 'job' : b ? 'dig' : '';
  }

  // 'star' when cashing in is worth it and the goal, or the goals have run out (the endless ones never ask for it): for the first two minutes, then only while nothing else has the line, and
  // never while you are in the middle of a job or the dig
  var starAt = 0;
  function starLine() {
    var gl = core.goal(); if (gl.kind !== 'prest' && !gl.endless || !core.starReady()) { starAt = 0; return ''; }
    var t = performance.now(); if (!starAt) starAt = t;
    var other = secondLine(); return !other || t - starAt < 120000 && t - Math.max(movedAt.job, movedAt.dig) > 60000 ? 'star' : '';
  }

  // ---------------------------------------------------------------- loop
  var lastT = performance.now(), saveT = 0;
  function frame(now) {
    if (T.stale) return;                                  // a newer tab has the save: this one stops for good
    var dt = Math.min(0.25, Math.max(0, (now - lastT) / 1000)); lastT = now;
    tNow += dt;
    if (!adPlaying) { core.tick(dt); veinTick(); }
    // camera glide
    OX += (oxTarget() - OX) * Math.min(1, dt * 8);
    if (!down) {
      if (camGoal != null) { camY += (camGoal - camY) * Math.min(1, dt * 6); if (Math.abs(camGoal - camY) < 1) camGoal = null; }
      else if (Math.abs(vy) > 5) { camY += vy * dt; vy *= Math.pow(0.04, dt); }
      clampCam();
    }
    trauma = Math.max(0, trauma - dt * 1.5);
    if (dv.isOpen()) dv.frame(dt); else draw(dt);
    drawFx(dt);
    // the cash counter rolls up to the real value in about a third of a second, and drops to it at once after a
    // purchase (a counter still showing money that has been spent reads as a bug)
    var cash = Math.max(0, S().cash - hold);
    dispCash += (cash - dispCash) * Math.min(1, dt * (cash < dispCash || hold ? 40 : 10));
    if (Math.abs(cash - dispCash) < Math.max(0.5, cash * 0.002)) dispCash = cash;
    cashEl.textContent = money(dispCash);
    if (cashPop > 0) { cashEl.classList.remove('pop'); void cashEl.offsetWidth; cashEl.classList.add('pop'); cashPop = 0; }
    hudT += dt; if (hudT > 0.25) { hudT = 0; updateHud(); refreshPanel(); }
    saveT += dt; if (saveT > 5) { saveT = 0; save(); }
    requestAnimationFrame(frame);
  }

  // ---------------------------------------------------------------- saving
  // When the browser won't keep the save (storage full or blocked) the player hears about it once, and the menu carries a
  // "!" and points at the save code for as long as it lasts.
  var saveTold = false;
  function save() {
    if (T.stale) return;
    try { core.touch(Date.now()); store.save(core.save()); } catch (e) { store.ok = false; }
    if (store.ok || T.stale || saveTold || tBusy) return;
    saveTold = true;
    toast(L('Your game isn’t being saved'), L('This browser won’t store it. Copy your save code from Settings.'), 'pink');
  }
  addEventListener('pagehide', save);
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') save();
    else if (T.tabOk()) { var r = core.offline(Date.now()); if (r.cash > 0) welcome(r); save(); lastT = performance.now(); }
  });
  function loadState(o) {
    var perks = {}; for (var k in core.perks) perks[k] = core.perks[k];
    core = MLCore.create(o);
    window.Motherlode.core = core;
    core.setPerks(perks);
    core.on(juice);
    defSet(); applySound(); vis = {}; resize(); camY = homeCam(); dispCash = core.S.cash; closePanel(); save();
  }

  // ---------------------------------------------------------------- dev tools (localhost ?dev=1 or an automated browser)
  var devOK = (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && /[?&]dev=1/.test(location.search)) || navigator.webdriver;
  function dev() {
    var root = q('#dev'), el = q('#devB'); root.hidden = false;
    q('#devT').addEventListener('click', function () { el.hidden = !el.hidden; root.classList.toggle('open', !el.hidden); });
    var B = [
      ['+$1K', function () { core.S.cash += 1e3; }], ['+$1M', function () { core.S.cash += 1e6; }], ['x1000 $', function () { core.S.cash = core.S.cash * 1000 + 1e3; }],
      ['Skip 1h', function () { core.skipTime(3600); }], ['Away 2h', function () { core.S.lastSeen = Date.now() - 7200e3; var r = core.offline(Date.now()); if (r.cash) welcome(r); }],
      ['2x 60s', function () { core.addBoost('paid2x', 2, 60); }],
      ['Gold vein', function () { core.vein.skip(); }],
      ['Mid game', function () { var M = core.S.mines[0]; core.S.cash = 1e9; while (M.shafts.length < 6) core.build(0); M.shafts.forEach(function (s, i) { s.L = 60 - i * 8; s.mgr = true; }); M.lift.L = 70; M.yard.L = 60; M.lift.boss = M.yard.boss = true; core.S.cash = 4.2e7; core.S.stars = 12; core.S.goal = D.GOALS.map(function (x) { return x.id; }).indexOf('e5k'); }],
      ['Slack!', function () { var m = core.S.cur, M = core.S.mines[m]; M.shafts.forEach(function (s, i) { core.forceSlack(m, 'shaft', i); }); core.forceSlack(m, 'lift'); core.forceSlack(m, 'yard'); }],
      ['Helpers', function () { core.S.cash += 1e9; ['fore', 'sup', 'plan', 'brk'].forEach(function (t) { core.buyHelp(t, core.S.cur); }); }],
      ['Crew all', function () { var m = core.S.cur; core.S.cash += 1e9; core.S.mines[m].shafts.forEach(function (s, i) { core.hire(m, 'shaft', i); }); core.hire(m, 'lift'); core.hire(m, 'yard'); }],
      ['Reset', function () { store.wipe(); loadState(null); }]
    ];
    B.splice(B.length - 1, 0, ['+50 ⭐', function () { core.S.stars += 50; }], ['Star ready', function () { core.S.starEarn = Math.max(core.S.starEarn, MLCore.earnFor(core.S.stars - core.S.starOff + 5) * 40); }],
      ['Deep', function () { core.S.cash = 1e300; for (var k = 1; k < D.MINES.length; k++) { core.openMine(k); core.build(k); core.build(k); } core.S.cash = 1e12; }]);
    B.splice(B.length - 1, 0, ['Hands', function () { var m = core.S.cur; core.S.cash += 1e12; core.S.mines[m].shafts.forEach(function (s, i) { while (core.hireHand(m, i)); }); }]);
    ['x2', 'auto', 'speed', 'storage', 'offline', 'lift', 'mega', 'crew1', 'crew2', 'crew3'].forEach(function (p) { B.push(['perk ' + p, function () { var o = {}; for (var k in core.perks) o[k] = core.perks[k]; o[p] = !o[p]; core.setPerks(o); }]); });
    B.forEach(function (b) { var x = document.createElement('button'); x.textContent = b[0]; x.addEventListener('click', function () { b[1](); save(); }); el.appendChild(x); });
  }

  // ---------------------------------------------------------------- start
  // what the shop and the ads see: always the live core (a loaded save code replaces it). Everything they ask of a core
  // must be passed on here (test.js checks it): without settled(), a new player was offered ads from the first second
  var shopCore = { setPerks: function (p) { core.setPerks(p); }, addBoost: function (a, b, c) { var r = core.addBoost(a, b, c); save(); return r; },
    cashFor: function (s, running) { return core.cashFor(s, running); }, grant: function (c, w) { var r = core.grant(c, w); save(); return r; }, redeem: function (id, fn) { var r = core.redeem(id, fn); save(); return r; },
    skipTime: function (s) { return core.skipTime(s); }, settled: function () { return core.settled(); }, offlineCap: function () { return core.offlineCap(); }, offlineEff: function () { return core.offlineEff(); },
    get S() { return core.S; }, get redeemed() { return core.redeemed; } };
  window.Motherlode = { core: core, save: save, store: store, openPanel: openPanel, openMines: openMines, openSettings: openSettings, openStars: openStars, openTrophies: openTrophies,
    openCrew: openCrew, openJobs: openJobs, openMenu: openMenu, welcome: welcome, cine: cine, slackPos: slackPos, trainX: trainX,
    scrollTo: function (y) { camGoal = null; vy = 0; camY = y; clampCam(); }, openDig: openDig, dig: dv, caveRow: caveRow, toScreen: toScreen, world: { ROW: ROW, VEIN: VEIN, UPB: UPB, MGR: MGR, LIFTB: LIFTB, YARDB: YARDB, LIFTM: LIFTM, YARDM: YARDM, RAIL0: RAIL0, RAIL1: RAIL1, RAILY: RAILY }, setPerks: function (p) { core.setPerks(p); save(); }, toast: toast };
  T.onSize(function () { resize(); dv.resize(); updateHud(true); if (tBusy) placeToasts(); });
  resize(); camY = homeCam();
  applySound();
  if (window.TycoonShop) try { core.setPerks(TycoonShop.perksNow('motherlode')); } catch (e) {}
  var away = core.offline(Date.now());
  core.checkNow();
  save();
  updateHud(true);
  q('#loading').hidden = true;
  if (away.cash > 0) welcome(away);
  else if (!saved) setTimeout(function () { toast(L('Welcome to Idle Mine Tycoon!'), L('Tap the miner to dig. Every tap pays!'), 'gold'); }, 400);
  if (devOK) dev();
  document.dispatchEvent(new CustomEvent('tycoon:ready', { detail: { game: 'motherlode', core: core } }));
  if (window.TycoonShop && TycoonShop.attach) TycoonShop.attach({ game: 'motherlode', core: shopCore, looks: 'js/looks.js', toast: function (txt) { toast(txt, '', 'pink'); } });
  if (window.TycoonAds && TycoonAds.attach) TycoonAds.attach({ game: 'motherlode', core: shopCore, toast: function (txt) { toast(txt, '', 'pink'); } });
  T.labels(); T.trackpad();
  requestAnimationFrame(function (t) { lastT = t; frame(t); });
})();
