/*
 * Heartwood: the page. Starts the economy (core.js) and the forest (world.js), reads the keys / mouse / touch stick,
 * runs the HUD (cash, the next goal, the labels over the pads), saving, away earnings, settings and the sound.
 * The economy steps on a fixed 1/30 s clock (Tycoon.stepper), so the money is the same at any frame rate.
 *
 * Moving: WASD or the arrow keys; or hold the mouse button and point; on a touch screen, put a finger down anywhere
 * and drag (a stick appears under it). Everything else happens by standing somewhere (see core.js).
 *
 * Save: localStorage 'heartwood:v2' through Tycoon.store (with a ':bak' backup), every 5 s and when the page is hidden
 * or closed. ('heartwood:v1' was the old menu-and-departments game; it is left alone and not read.) Away earnings are
 * paid once, on load (or when the tab comes back after a minute or more): core.offline moves lastSeen to now before
 * it pays, and the save is written straight after.
 * Dev tools: ?dev=1, only on localhost / 127.0.0.1 or when a test browser drives the page (navigator.webdriver).
 * For the site's shop: window.Heartwood = { core, ... } and a 'tycoon:ready' event on document once the save is
 * loaded. See the SHOP HOOKS comment in core.js.
 */
(function () {
  'use strict';
  var HW = window.HW, T = window.Tycoon, D = HW.DATA, A = HW.Audio;
  function $(id) { return document.getElementById(id); }
  function t(en, v) {
    if (window.BackRoomLang) return BackRoomLang.t(en, v);
    return v ? en.replace(/\{(\w+)\}/g, function (m, k) { return v[k] != null ? v[k] : m; }) : en;
  }
  function lang() { return window.BackRoomLang ? BackRoomLang.get() : 'en'; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var money = T.money;
  var touchDev = window.matchMedia && matchMedia('(pointer:coarse)').matches;
  function buzz(ms) { if (touchDev && navigator.vibrate) try { navigator.vibrate(ms); } catch (e) {} }

  // ---------------------------------------------------------------- the economy and the save
  var core = HW.makeCore(), store = T.store('heartwood:v2', 1, HW.makeCore.migrate);
  function S() { return core.S; }
  var saved = store.load(), firstVisit = !saved, offlineResult = null;
  if (saved) core.load(saved);
  // Passes bought in the shop (tycoon-shop.js) count before the away pay, so Idle Pro applies to it.
  core.setPerks(window.TycoonShop ? TycoonShop.perksNow('heartwood') : {});
  T.sci = !!S().set.sci;
  var DEV = /[?&]dev=1\b/.test(location.search) && (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) || navigator.webdriver === true);
  if (saved) offlineResult = core.offline(Date.now());
  else core.touch(Date.now());
  core.ev.length = 0;
  function save() { core.touch(Date.now()); store.save(core.save()); }
  save();

  // ---------------------------------------------------------------- renderer and world
  if (!S().set.q) S().set.q = touchDev ? 'low' : 'medium';
  var canvas = $('view');
  var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: S().set.q !== 'low', powerPreference: 'high-performance' });
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = true;
  var W = HW.makeWorld(renderer, core);
  function applyQuality() {
    var q = S().set.q;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, q === 'high' ? 2 : q === 'medium' ? 1.5 : 1));
    W.setQuality(q);
  }
  applyQuality();
  function resize() { var w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); W.resize(w, h); }
  addEventListener('resize', resize); resize();
  W.setGold(core.perks.tool);
  W.snap();

  // ---------------------------------------------------------------- input
  var keys = {}, stick = null, mouse = null, started = false, everMoved = false;
  var KEYMAP = { KeyW: 'u', ArrowUp: 'u', KeyS: 'd', ArrowDown: 'd', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r' };
  function overlayOpen() { return !$('title').hidden || !$('welcome').hidden || !$('settings').hidden || !$('legacy').hidden || shopIsOpen(); }
  function shopIsOpen() { return !!(window.TycoonShop && TycoonShop.isOpen && TycoonShop.isOpen()); }
  addEventListener('keydown', function (e) {
    if (shopIsOpen()) return;   // the shop panel has the keys
    if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    var k = KEYMAP[e.code];
    if (k) { keys[k] = true; e.preventDefault(); }
    if (e.code === 'Escape') { if (!$('settings').hidden) closeSettings(); else if (!$('legacy').hidden) $('legacy').hidden = true; }
    if ((e.code === 'Enter' || e.code === 'Space') && !$('title').hidden) { e.preventDefault(); startGame(); }
    A.init();
  });
  addEventListener('keyup', function (e) { var k = KEYMAP[e.code]; if (k) keys[k] = false; });
  addEventListener('blur', function () { keys = {}; stick = null; mouse = null; $('joy').hidden = true; });
  document.addEventListener('tycoon:shop', function () { keys = {}; stick = null; mouse = null; $('joy').hidden = true; });
  canvas.addEventListener('pointerdown', function (e) {
    A.init();
    if (overlayOpen()) return;
    if (e.pointerType === 'touch' || e.pointerType === 'pen') {
      if (!document.body.classList.contains('touch')) document.body.classList.add('touch');
      stick = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY };
      $('keys').hidden = true;   // the hint would sit under the stick
      var j = $('joy'); j.hidden = false; j.style.left = e.clientX + 'px'; j.style.top = e.clientY + 'px'; $('joyK').style.transform = '';
    } else if (e.button === 0) mouse = { id: e.pointerId, x: e.clientX, y: e.clientY };
    try { canvas.setPointerCapture(e.pointerId); } catch (er) {}
  });
  canvas.addEventListener('pointermove', function (e) {
    if (stick && e.pointerId === stick.id) {
      stick.x = e.clientX; stick.y = e.clientY;
      var dx = stick.x - stick.x0, dy = stick.y - stick.y0, d = Math.hypot(dx, dy), R = 50;
      if (d > R * 1.6) { stick.x0 += dx / d * (d - R * 1.6); stick.y0 += dy / d * (d - R * 1.6); var j = $('joy'); j.style.left = stick.x0 + 'px'; j.style.top = stick.y0 + 'px'; dx = stick.x - stick.x0; dy = stick.y - stick.y0; d = Math.hypot(dx, dy); }
      var k = Math.min(1, R / Math.max(d, 1e-3));
      $('joyK').style.transform = 'translate(' + (dx * Math.min(1, k)) + 'px,' + (dy * Math.min(1, k)) + 'px)';
    } else if (mouse && e.pointerId === mouse.id) { mouse.x = e.clientX; mouse.y = e.clientY; }
  });
  function endPtr(e) {
    if (stick && e.pointerId === stick.id) { stick = null; $('joy').hidden = true; }
    if (mouse && e.pointerId === mouse.id) mouse = null;
  }
  canvas.addEventListener('pointerup', endPtr); canvas.addEventListener('pointercancel', endPtr);
  canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  addEventListener('touchstart', function () { if (!document.body.classList.contains('touch')) document.body.classList.add('touch'); }, { passive: true });
  if (touchDev) document.body.classList.add('touch');
  var inp = { mx: 0, mz: 0 };
  function readInput() {
    var x = 0, y = 0;
    if (!overlayOpen()) {
      if (keys.l) x -= 1; if (keys.r) x += 1; if (keys.u) y -= 1; if (keys.d) y += 1;
      if (stick) {
        var dx = stick.x - stick.x0, dy = stick.y - stick.y0, d = Math.hypot(dx, dy);
        if (d > 8) { var m = Math.min(1, (d - 8) / 42); x = dx / d * m; y = dy / d * m; }
      } else if (mouse) {
        var hp = W.toScreen(S().p.x, 1, S().p.z), mx = mouse.x - hp.x, my = mouse.y - hp.y, md = Math.hypot(mx, my);
        if (md > 24) { x = mx / md; y = my / md; }
      }
    }
    if (DEV && window.__hwBot) { x = window.__hwBot.mx; y = window.__hwBot.mz; }   // a test browser walking for you
    var l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
    inp.mx = x; inp.mz = y;
    if (l > 0.1 && !everMoved) { everMoved = true; setTimeout(function () { $('keys').hidden = true; }, 600); }
  }

  // ---------------------------------------------------------------- HUD helpers
  function toast(html, big) {
    var el = document.createElement('div'); el.className = 'toast' + (big ? ' big' : ''); el.innerHTML = html;
    var box = $('toasts'); box.appendChild(el);
    while (box.children.length > 3) box.removeChild(box.firstChild);
    setTimeout(function () { el.classList.add('out'); }, big ? 2600 : 2000);
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, big ? 3100 : 2500);
  }
  function float(text, x, y, z, cls) {
    var p = W.toScreen(x, y, z); if (!p.on) return;
    var el = document.createElement('div'); el.className = 'float ' + (cls || ''); el.textContent = text;
    el.style.left = p.x + 'px'; el.style.top = p.y + 'px'; $('floats').appendChild(el);
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 1150);
  }
  function coinShower(v) {
    var from = W.toScreen(D.MARKET.cash[0] + 1.1, 1.2, D.MARKET.cash[1]), box = $('cashBox').getBoundingClientRect();
    var tx = box.left + 22, ty = box.top + box.height / 2, n = Math.max(3, Math.min(12, 3 + Math.floor(Math.log10(1 + v) * 2)));
    for (var i = 0; i < n; i++) (function (i) {
      setTimeout(function () {
        var c = document.createElement('div'); c.className = 'flyc';
        var sx = (from.on ? from.x : innerWidth / 2) + (Math.random() - 0.5) * 60, sy = (from.on ? from.y : innerHeight / 2) + (Math.random() - 0.5) * 30;
        c.style.left = sx + 'px'; c.style.top = sy + 'px'; $('coins').appendChild(c);
        requestAnimationFrame(function () { requestAnimationFrame(function () { c.style.transform = 'translate(' + (tx - sx) + 'px,' + (ty - sy) + 'px) scale(.8)'; c.style.opacity = '0'; }); });
        setTimeout(function () { A.jingle(i); var ce = $('cash'); ce.classList.remove('pop'); void ce.offsetWidth; ce.classList.add('pop'); }, 520);
        setTimeout(function () { if (c.parentNode) c.parentNode.removeChild(c); }, 800);
      }, i * 45);
    })(i);
  }
  function padName(p) { return t(p.name); }
  function padTitle(p) {
    var lv = core.padLv(p.id), max = p.max || 1;
    if (max > 1 && (p.kind !== 'jack' && p.kind !== 'carry')) return padName(p) + ' ' + t('Lv {n}', { n: lv + 1 });
    if (lv > 0) return padName(p) + ' #' + (lv + 1);
    return padName(p);
  }

  // the goal pill: the tutorial first, then the next big thing to build
  var TUT = [
    { ico: '🌲', txt: 'Walk up to a tree' },
    { ico: '🪚', txt: 'Bring the logs to the sawmill' },
    { ico: '🪵', txt: 'Pick up the planks' },
    { ico: '🚚', txt: 'Sell the planks at the market' },
    { ico: '💰', txt: 'Collect your money' },
    { ico: '⭐', txt: 'Stand on a yellow pad to build' }
  ];
  var goalKey = '', lastTut = S().tut;
  // on a phone the goal pill sits at the bottom and grows with its text: keep the walking hint just above it
  function placeHint() {
    var k = $('keys'); if (k.hidden) return;
    var g = $('goal').getBoundingClientRect();
    if (g.top > innerHeight / 2 && Math.abs(g.left + g.width / 2 - innerWidth / 2) < 40) k.style.bottom = Math.round(innerHeight - g.top + 10) + 'px';
    else k.style.bottom = '';
  }
  function updateGoal() {
    var s = S(), ico, txt, sub = '', bar = -1;
    if (s.tut < TUT.length) {
      ico = TUT[s.tut].ico; txt = t(TUT[s.tut].txt);
      if (s.tut === 5) { var np = core.nextPad(false); if (np) { sub = padName(np) + ' · ' + money(core.padLeft(np.id)); bar = Math.min(1, s.cash / Math.max(1, core.padLeft(np.id))); } }
    } else {
      var p = core.nextPad(false);
      if (p) {
        var left = core.padLeft(p.id);
        ico = '⭐'; txt = t('Next: {n}', { n: padName(p) }); bar = Math.min(1, s.cash / Math.max(1, left));
        sub = s.cash >= left ? t('Ready! Stand on its pad') : t('{m} to go', { m: money(left - s.cash) });
      } else if (core.legacyGain() >= 1) { ico = '💜'; txt = t('Plant a Legacy forest'); sub = t('Visit the Legacy stone'); }
      else { ico = '🌳'; txt = t('Keep the camp growing'); sub = t('Legacy at {m} earned this run', { m: money(D.LEGACY.unit) }); bar = Math.min(1, s.run / D.LEGACY.unit); }
    }
    var key = [ico, txt, sub, bar >= 0 ? Math.round(bar * 100) : -1, lang()].join('|');
    if (key !== goalKey) {
      goalKey = key;
      $('gIco').textContent = ico; $('gTxt').textContent = txt; $('gSub').textContent = sub;
      $('gSub').hidden = !sub; $('gBar').hidden = bar < 0; if (bar >= 0) $('gBar').firstChild.style.width = Math.round(bar * 100) + '%';
    }
    if (s.tut !== lastTut) { lastTut = s.tut; var g = $('goal'); g.classList.remove('done'); void g.offsetWidth; g.classList.add('done'); A.milestone(); }
  }

  // labels over the pads, the zones and your stack
  var labelEls = {}, labelKeys = {};
  function label(id, cls, html, x, y, z) {
    var el = labelEls[id];
    if (!el) { el = labelEls[id] = document.createElement('div'); $('labels').appendChild(el); }
    var p = W.toScreen(x, y, z);
    if (!p.on) { el.hidden = true; return; }
    el.hidden = false;
    if (labelKeys[id] !== cls + html) { labelKeys[id] = cls + html; el.className = cls; el.innerHTML = html; }
    el.style.left = Math.round(p.x) + 'px'; el.style.top = Math.round(p.y) + 'px';
  }
  function hideLabel(id) { if (labelEls[id]) labelEls[id].hidden = true; }
  var ZONES = [
    { id: 'z-saw-in', txt: 'Logs in', st: 'saw', w: 'in' }, { id: 'z-saw-out', txt: 'Planks', st: 'saw', w: 'out' },
    { id: 'z-shop-in', txt: 'Planks in', st: 'shop', w: 'in' }, { id: 'z-shop-out', txt: 'Furniture', st: 'shop', w: 'out' }
  ];
  function updateLabels() {
    var s = S();
    D.PADS.forEach(function (p) {
      if (!core.padVisible(p)) { hideLabel('pad-' + p.id); return; }
      var left = core.padLeft(p.id), can = s.cash >= left;
      label('pad-' + p.id, 'plab' + (can ? ' can' : ''), '<span class="nm">' + esc(padTitle(p)) + '</span><span class="pr"><span class="coinI">$</span>' + esc(money(left)) + '</span>', p.x, 0.3, p.z - 0.6);
    });
    ZONES.forEach(function (z) {
      if (!core.stOpen(z.st)) { hideLabel(z.id); return; }
      var pt = D.STATIONS[z.st][z.w];
      label(z.id, 'zlab', esc(t(z.txt)), pt[0], 0.1, pt[1] + 1.55);
    });
    label('z-sell', 'zlab', esc(t('Sell')), D.MARKET.sell[0], 0.1, D.MARKET.sell[1] + 1.55);
    label('z-cash', 'zlab', esc(s.counter > 0 ? money(s.counter) : t('Cash')), D.MARKET.cash[0], 0.1, D.MARKET.cash[1] - 1.6);
    var lg = core.legacyGain();
    label('z-legacy', 'zlab', esc(lg >= 1 ? t('Legacy: +{n}', { n: lg }) : t('Legacy')), D.LEGACY.zone[0], 0.1, D.LEGACY.zone[1] + 1.55);
    // the bouncing arrow over where to go next
    var gl = W.goal;
    if (gl && !gl.here && gl.kind !== 'wait') {
      var by = gl.kind === 'tree' ? W.treeTop(gl.tree) : gl.kind === 'pad' ? 1.2 : 1.6;
      label('beacon', 'beacon', '<i></i>', gl.x, by, gl.z);
    } else hideLabel('beacon');
    // your stack
    var n = s.p.stack.length, cap = core.stackCap(), hp = W.headPos();
    if (n > 0 || fullFlash > 0) label('stack', 'slab' + (n >= cap ? ' max' : ''), n >= cap ? t('MAX') : n + '/' + cap, hp.x, hp.y + 0.2, hp.z);
    else hideLabel('stack');
  }

  // ---------------------------------------------------------------- the shop's buttons in the game
  function shopAvail() {
    try { if (window.TycoonShop && TycoonShop.available) return !!TycoonShop.available(); } catch (e) {}
    return !$('bShop').hidden;
  }
  function openShop(section) {
    if (!window.TycoonShop) return;
    A.ui();
    try { if (TycoonShop.open) { TycoonShop.open(section); return; } } catch (e) {}
    $('bShop').click();
  }
  $('bCashPlus').addEventListener('click', function () { openShop('cash'); });
  $('getCash').addEventListener('click', function () { openShop('cash'); });
  $('bBoost').addEventListener('click', function () { openShop('boost'); });
  var shopKey = '';
  function updateShopBits() {
    var s = S(), av = shopAvail(), pad = core.padAt(), short = !!(pad && s.cash < core.padLeft(pad.id) && s.p.padT > 0.5);
    var bt = 0; for (var b in s.boosts) bt = Math.max(bt, s.boosts[b].t);
    var key = [av, short, bt > 0 ? T.time(bt) : '', lang()].join('|');
    if (key === shopKey) return; shopKey = key;
    $('bCashPlus').hidden = !av; $('bBoost').hidden = !av; $('getCash').hidden = !(av && short);
    $('bBoostT').textContent = bt > 0 ? ' ' + T.time(bt) : '';
  }
  document.addEventListener('tycoon:shopstate', function () { shopKey = ''; });

  // ---------------------------------------------------------------- the top-left: cash, income, boosts
  var cashKey = '', boostKey = '';
  function updateCash() {
    var s = S(), c = money(s.cash);
    if (c !== cashKey) { cashKey = c; $('cash').textContent = c; }
    var inc = t('{m}/s', { m: money(core.income()) });
    if ($('inc').textContent !== inc) $('inc').textContent = inc;
    var bk = []; for (var b in s.boosts) bk.push(b + ':' + Math.ceil(s.boosts[b].t));
    var key = bk.join(',') + lang();
    if (key !== boostKey) {
      boostKey = key; var h = '';
      for (b in s.boosts) h += '<div class="bchip">⚡ ' + esc(t('{x}x sales', { x: s.boosts[b].mult })) + ' · ' + esc(T.time(s.boosts[b].t)) + '</div>';
      $('boosts').innerHTML = h;
    }
  }

  // ---------------------------------------------------------------- events from the economy
  var sellAcc = 0, sellT = 0, fullFlash = 0, legacyNear = false;
  function handle(e) {
    W.handle(e);
    var p;
    switch (e.e) {
      case 'sell': sellAcc += e.v; break;
      case 'bank':
        coinShower(e.v);
        var hp = W.headPos(); if (e.by === 'you') float('+' + money(e.v), hp.x, hp.y + 0.6, hp.z, 'money big');
        else float('+' + money(e.v), D.MARKET.cash[0] + 1.1, 1.6, D.MARKET.cash[1], 'money');
        break;
      case 'unlock':
        p = core.PAD[e.pad];
        if (p.kind === 'area') toast(esc(t('{a} is open!', { a: t(core.AREA[p.area].name) })), true);
        else if (p.kind === 'jack') toast(esc(t('A lumberjack joined your camp!')), true);
        else if (p.kind === 'carry') toast(esc(t('A carrier joined your camp!')), true);
        else if (p.kind === 'cashier') toast(esc(t('A cashier joined your camp!')), true);
        else if ((p.max || 1) > 1) toast(esc(t('{n}: level {l}', { n: padName(p), l: e.lv })), false);
        else toast(esc(t('{n}: done!', { n: padName(p) })), true);
        buzz(40); save();
        break;
      case 'fell': if (e.by < 0) buzz(15); break;
      case 'full': A.full(); fullFlash = 1.2; break;
      case 'boost': toast(esc(t('2x sales boost on!')), true); break;
      case 'grant': if (e.cash > 0) { coinShower(e.cash); float('+' + money(e.cash), W.headPos().x, W.headPos().y + 0.6, W.headPos().z, 'money big'); } break;
      case 'legacy': toast(esc(t('A new camp, with +{n} Legacy!', { n: e.gain })), true); break;
    }
  }
  function flushSells(dt) {
    sellT -= dt;
    if (sellAcc > 0 && sellT <= 0) {
      float('+' + money(sellAcc), D.MARKET.sell[0] + 1.5, 2.6, D.MARKET.sell[1] - 0.5, 'money');
      sellAcc = 0; sellT = 0.35;
    }
  }

  // ---------------------------------------------------------------- the loop
  var tick = T.stepper(1 / 30, function (dt) { core.step(dt, inp); }, 240);
  var last = performance.now(), saveT = 0, clock = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    var real = Math.min(0.25, (now - last) / 1000); last = now;
    if (document.hidden) return;
    readInput();
    tick(real);
    clock += real;
    var evs = core.ev.splice(0, core.ev.length);
    for (var i = 0; i < evs.length; i++) handle(evs[i]);
    flushSells(real);
    fullFlash = Math.max(0, fullFlash - real);
    W.goal = core.goal();
    W.update(real, clock);
    W.render();
    updateCash(); updateGoal(); updateLabels(); updateShopBits(); placeHint();
    // the Legacy stone opens its card when you step on it
    var st = D.LEGACY.zone, near = Math.hypot(S().p.x - st[0], S().p.z - st[1]) < 1.45;
    if (near && !legacyNear && $('title').hidden) openLegacy();
    legacyNear = near;
    saveT += real; if (saveT > 5) { saveT = 0; save(); }
    if (DEV) devTick();
  }

  // ---------------------------------------------------------------- title, welcome back, Legacy
  function startGame() {
    if (started) return; started = true;
    A.init(); A.setSfx(S().set.sfx); A.setMusic(S().set.mus);
    $('title').hidden = true;
    if (firstVisit || S().tut < 2) $('keys').hidden = false;
    if (offlineResult && offlineResult.paid > 0) showWelcome(offlineResult);
  }
  $('play').addEventListener('click', startGame);
  function showWelcome(r) {
    $('wBody').innerHTML = '<p>' + esc(t('You were away for {t}.', { t: T.time(r.away) })) + '</p>' +
      '<div class="bigm">+' + esc(money(r.paid)) + '</div>' +
      '<p>' + esc(t('Your helpers kept the camp going at {p}%.', { p: Math.round(r.eff * 100) })) + '</p>';
    $('welcome').hidden = false;
  }
  $('wOk').addEventListener('click', function () { $('welcome').hidden = true; if (offlineResult) coinShower(offlineResult.paid); offlineResult = null; A.tada(); });
  function openLegacy() {
    var g = core.legacyGain(), s = S();
    if (g < 1) { toast(esc(t('Earn {m} in one camp to plant a Legacy forest', { m: money(D.LEGACY.unit) }))); return; }
    $('lgBody').innerHTML = '<p>' + esc(t('Start a fresh camp with the forest you have grown inside you: every sale pays more, for good.')) + '</p>' +
      '<div class="bigm">+' + g + ' ' + esc(t('Legacy')) + '</div>' +
      '<p>' + esc(t('Income +{a}% now, +{b}% after.', { a: Math.round(s.legacy * D.LEGACY.per * 100), b: Math.round((s.legacy + g) * D.LEGACY.per * 100) })) + '</p>' +
      '<p class="note">' + esc(t('Your cash, pads and helpers start over. Legacy, passes and boosts stay.')) + '</p>';
    $('legacy').hidden = false;
  }
  $('lgClose').addEventListener('click', function () { $('legacy').hidden = true; });
  $('lgGo').addEventListener('click', function () {
    if (core.doLegacy()) { W.resetPeople(); W.snap(); save(); }
    $('legacy').hidden = true;
  });

  // ---------------------------------------------------------------- settings
  function syncSettings() {
    var s = S().set;
    [].forEach.call($('sQ').children, function (b) { b.classList.toggle('on', b.dataset.q === s.q); });
    [].forEach.call($('sNum').children, function (b) { b.classList.toggle('on', (b.dataset.n === '1') === !!s.sci); });
    $('sSfx').value = s.sfx; $('sMus').value = s.mus;
    $('bSound').classList.toggle('off', !(s.sfx > 0 || s.mus > 0));
    $('sLegacy').textContent = S().legacy ? t('Legacy: {n} points, income +{p}%', { n: S().legacy, p: Math.round(S().legacy * D.LEGACY.per * 100) }) : '';
  }
  function closeSettings() { $('settings').hidden = true; $('sText').hidden = true; $('sImpRow').hidden = true; save(); }
  $('bSet').addEventListener('click', function () { A.init(); A.ui(); syncSettings(); $('settings').hidden = false; });
  $('sClose').addEventListener('click', closeSettings);
  $('sQ').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; S().set.q = b.dataset.q; applyQuality(); syncSettings(); });
  $('sNum').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; S().set.sci = b.dataset.n === '1'; T.sci = S().set.sci; cashKey = ''; goalKey = ''; labelKeys = {}; syncSettings(); });
  $('sSfx').addEventListener('input', function () { S().set.sfx = +this.value; A.setSfx(S().set.sfx); syncSettings(); });
  $('sMus').addEventListener('input', function () { S().set.mus = +this.value; A.setMusic(S().set.mus); syncSettings(); });
  var muted = null;
  $('bSound').addEventListener('click', function () {
    A.init(); var s = S().set;
    if (s.sfx > 0 || s.mus > 0) { muted = { sfx: s.sfx, mus: s.mus }; s.sfx = 0; s.mus = 0; }
    else { s.sfx = muted ? muted.sfx || 0.8 : 0.8; s.mus = muted ? muted.mus || 0.45 : 0.45; }
    A.setSfx(s.sfx); A.setMusic(s.mus); syncSettings(); save();
  });
  $('sExport').addEventListener('click', function () {
    save(); var txt = store.exportText(core.save()), ta = $('sText'); ta.hidden = false; ta.value = txt; ta.select();
    try { navigator.clipboard.writeText(txt).then(function () { toast(esc(t('Save text copied'))); }, function () {}); } catch (e) {}
  });
  $('sImport').addEventListener('click', function () { var ta = $('sText'); ta.hidden = false; ta.value = ''; ta.focus(); $('sImpRow').hidden = false; $('sImpMsg').textContent = t('Paste a save text, then load it.'); });
  $('sImpGo').addEventListener('click', function () {
    var o = store.importText($('sText').value);
    if (!o) { $('sImpMsg').textContent = t('That save text could not be read.'); return; }
    core.load(o); core.touch(Date.now()); T.sci = !!S().set.sci; W.resetPeople(); W.snap(); applyQuality(); syncSettings(); save(); closeSettings(); toast(esc(t('Save loaded')));
  });
  var resetArmed = false;
  $('sReset').addEventListener('click', function () {
    if (!resetArmed) { resetArmed = true; $('sResetMsg').textContent = t('This deletes your whole camp, Legacy too. Click again to confirm.'); setTimeout(function () { resetArmed = false; $('sResetMsg').textContent = ''; }, 6000); return; }
    resetArmed = false; var set = S().set; store.wipe(); core.reset(false); S().set = set; W.resetPeople(); W.snap(); save(); closeSettings(); toast(esc(t('A fresh start')));
  });
  $('sFull').addEventListener('click', function () { var el = document.documentElement; if (document.fullscreenElement) document.exitFullscreen(); else if (el.requestFullscreen) el.requestFullscreen().catch(function () {}); });
  document.addEventListener('backroom:lang', function () { goalKey = ''; labelKeys = {}; shopKey = ''; boostKey = ''; syncSettings(); });

  // ---------------------------------------------------------------- saving and coming back
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { save(); A.suspend(true); return; }
    A.suspend(false); last = performance.now();
    var r = core.offline(Date.now());
    core.ev.length = 0;
    if (r && r.paid > 0) { offlineResult = r; save(); if (started) showWelcome(r); }
    else save();
  });
  addEventListener('pagehide', save);

  // ---------------------------------------------------------------- dev tools (local or a test browser only)
  var devEl = $('dev');
  function devTick() {}
  function lateGame() {
    // a big running camp, for testing and the preview picture
    var s = S();
    ['trees1', 'forest', 'workshop', 'cashier', 'hills'].forEach(function (id) { s.pads[id] = { lv: 1, paid: 0 }; });
    s.pads.jack1 = { lv: 2, paid: 0 }; s.pads.jack2 = { lv: 1, paid: 0 }; s.pads.jack3 = { lv: 1, paid: 0 }; s.pads.carry = { lv: 3, paid: 0 };
    s.pads.pack = { lv: 6, paid: 0 }; s.pads.axe = { lv: 6, paid: 0 }; s.pads.boots = { lv: 4, paid: 0 }; s.pads.saw = { lv: 6, paid: 0 }; s.pads.shopspd = { lv: 3, paid: 0 }; s.pads.price = { lv: 5, paid: 0 }; s.pads.crew = { lv: 3, paid: 0 };
    s.trees.forEach(function (tr, i) { if (core.treeOn(i)) { tr.st = 0; tr.hp = D.SPECIES[D.TREES[i].sp].hp; } });
    s.stats.sold = Math.max(1, s.stats.sold); s.tut = 6; s.cash += 40000; s.run += 400000; s.life += 400000;
    core.load(core.save());
    for (var i = 0; i < 900; i++) core.step(0.1, null);
    core.ev.length = 0; W.resetPeople(); W.snap();
  }
  if (DEV) {
    devEl.hidden = false;
    var perks = {};
    var btns = [
      ['+$1K', function () { core.dev(1e3); }], ['+$1M', function () { core.dev(1e6); }], ['+$1B', function () { core.dev(1e9); }],
      ['Skip 1h', function () { var r = core.skipTime(3600); showWelcome(r); }], ['Late game', lateGame], ['Boost ×2 60s', function () { core.addBoost('dev', 2, 60); }]
    ];
    ['x2', 'auto', 'speed', 'storage', 'offline', 'tool'].forEach(function (k) { btns.push(['perk ' + k, function (b) { perks[k] = !perks[k]; window.Heartwood.setPerks(perks); b.classList.toggle('on', perks[k]); }]); });
    btns.forEach(function (x) { var b = document.createElement('button'); b.type = 'button'; b.textContent = x[0]; b.addEventListener('click', function () { x[1](b); }); devEl.appendChild(b); });
  }

  // ---------------------------------------------------------------- for the site's shop (see core.js SHOP HOOKS)
  window.Heartwood = {
    core: core, world: W, save: save,
    setPerks: function (p) { var r = core.setPerks(p); W.setGold(core.perks.tool); return r; },
    addBoost: core.addBoost, cashFor: core.cashFor, grant: core.grant, redeem: core.redeem,
    skipTime: function (s) { var r = core.skipTime(s); save(); return r; },
    input: inp, start: startGame,
    dev: DEV ? { lateGame: lateGame, step: function (n) { for (var i = 0; i < n; i++) core.step(0.1, null); } } : null
  };
  syncSettings();
  A.setSfx(S().set.sfx); A.setMusic(S().set.mus);
  try { document.dispatchEvent(new CustomEvent('tycoon:ready', { detail: { game: 'heartwood', core: core } })); } catch (e) {}
  // The shop sees the core through a wrapper whose setPerks also updates the lumberjack's axe (Golden Axe).
  if (window.TycoonShop) {
    var shopCore = Object.create(core); shopCore.setPerks = function (p) { var r = window.Heartwood.setPerks(p); save(); return r; };
    TycoonShop.attach({ game: 'heartwood', core: shopCore, toast: function (txt) { toast(esc(txt)); } });
  }
  requestAnimationFrame(frame);
})();
