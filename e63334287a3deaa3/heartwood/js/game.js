/*
 * Idle Woodshop Tycoon: the page. Starts the economy (core.js) and the forest (world.js), reads the keys / mouse / touch stick,
 * runs the HUD (cash, the next goal, the labels over the pads), saving, away earnings, settings and the sound.
 * The economy steps on a fixed 1/30 s clock (Tycoon.stepper), so the money is the same at any frame rate.
 *
 * Moving: WASD or the arrow keys; or hold the mouse button and point; on a touch screen, put a finger down anywhere
 * and drag (a stick appears under it). Everything else happens by standing somewhere (see core.js); only a pad waits for its
 * button (E, or a tap), because that spends your money.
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
  // Passes bought in the shop (tycoon-shop.js) count before the save loads, so Bigger Yards keeps its double loads, and
  // before the away pay, so Idle Pro applies to it.
  core.setPerks(window.TycoonShop && TycoonShop.perksNow ? TycoonShop.perksNow('heartwood') : {});
  if (saved) core.load(saved);
  // The camp open in a newer tab: that one has the save now, so this one stops and goes quiet (tycoon.js oneTab).
  // Its sound starts with the first tap or key, stops while the page is away or an ad plays, and comes back by itself.
  var adPlaying = false, snd = T.sound({ ctx: A.ctx, start: A.init, quiet: function () { return adPlaying; } });
  T.oneTab(store, snd.check);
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
  HW.lite = S().set.q === 'low';   // Low graphics gets plainer shapes (made once, as the page opens)
  var W = HW.makeWorld(renderer, core);
  function applyQuality() {
    var q = S().set.q;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, q === 'high' ? 2 : q === 'medium' ? 1.5 : 1));
    W.setQuality(q);
  }
  applyQuality();
  var NOTCH = { t: 0, r: 0, b: 0, l: 0 };   // what the notch and the home bar take of the screen
  function resize() { var w = innerWidth, h = innerHeight; NOTCH = T.notch(); renderer.setSize(w, h, false); W.resize(w, h); }
  T.onSize(resize); resize();
  W.setGold(core.perks.tool);
  W.snap();

  // ---------------------------------------------------------------- input
  var keys = {}, stick = null, mouse = null, started = false, everMoved = false, legacyBusy = false;
  var KEYMAP = { KeyW: 'u', ArrowUp: 'u', KeyS: 'd', ArrowDown: 'd', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r' };
  function overlayOpen() { return !$('title').hidden || !$('welcome').hidden || !$('settings').hidden || !$('wipe').hidden || !$('legacy').hidden || !$('crew').hidden || !$('jobs').hidden || !$('badges').hidden || !$('hall').hidden || legacyBusy || shopIsOpen() || adOpen(); }
  function shopIsOpen() { return !!(window.TycoonShop && TycoonShop.isOpen && TycoonShop.isOpen()); }
  function adOpen() { return !!(window.TycoonAds && TycoonAds.isOpen && TycoonAds.isOpen()); }
  addEventListener('keydown', function (e) {
    if (shopIsOpen()) return;   // the shop panel has the keys
    if (adOpen()) return;       // so does a rewarded ad (tycoon-ads.js)
    if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    if (T.combo(e)) return;     // Cmd+C is the browser's, not the crew's
    var k = KEYMAP[e.code];
    if (k) { keys[k] = true; e.preventDefault(); }
    if (e.code === 'Escape') { if (!$('wipe').hidden) askWipe(false); else if (!$('settings').hidden) closeSettings(); else if (!$('legacy').hidden) { if ($('lgAsk').hidden) $('legacy').hidden = true; else askCamp(false); } else if (!$('hall').hidden) $('hall').hidden = true; else if (!$('crew').hidden) closeCrew(); else if (!$('badges').hidden) closeBadges(); else if (!$('jobs').hidden) closeJobs(); }
    if (e.code === 'KeyC' && !e.repeat && $('title').hidden && $('welcome').hidden && $('settings').hidden && $('legacy').hidden && $('jobs').hidden && $('badges').hidden && $('hall').hidden && !legacyBusy) { if ($('crew').hidden) openCrew(); else closeCrew(); }
    if (e.code === 'KeyJ' && !e.repeat && core.jobs.ready()) { if (!$('jobs').hidden) closeJobs(); else if (!overlayOpen()) openJobs(); }
    if (e.code === 'KeyB' && !e.repeat && !e.ctrlKey && !e.metaKey && core.badges.open()) { if (!$('badges').hidden) closeBadges(); else if (!overlayOpen()) openBadges(); }
    if (e.code === 'KeyE' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !overlayOpen()) act();
    if (/^(Digit|Numpad)[123]$/.test(e.code) && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !overlayOpen()) pick(+e.code.slice(-1) - 1);
    if (e.code === 'KeyU' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !overlayOpen()) buySmall();
    if (e.code === 'KeyM' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) setMute(!S().set.mute);
    if ((e.code === 'Enter' || e.code === 'Space') && !$('title').hidden) { e.preventDefault(); startGame(); }
    A.init();
  });
  addEventListener('keyup', function (e) { var k = KEYMAP[e.code]; if (k) keys[k] = false; });
  function letGo() { keys = {}; stick = null; mouse = null; $('joy').hidden = true; }
  addEventListener('blur', letGo);
  T.cmdKey(function () { keys = {}; });
  document.addEventListener('tycoon:shop', function () { keys = {}; stick = null; mouse = null; $('joy').hidden = true; });
  // a rewarded ad (tycoon-ads.js) pauses the camp and its sound while it plays
  document.addEventListener('tycoon:ad', function (e) {
    adPlaying = !!(e.detail && e.detail.playing);
    keys = {}; stick = null; mouse = null; $('joy').hidden = true;
    snd.check();
    if (!adPlaying) { last = performance.now(); save(); }
  });
  // the line of today's jobs is in the goal pill, right where a thumb walks on a phone: a tap there opens the card, a drag walks
  var jobLn = $('jobLn'), tapJob = 0;
  // (the same for a badge that is nearly there)
  var tapOpens = null; [[jobLn, openJobs], [$('bgLn'), openBadges]].forEach(function (q) {
    q[0].addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse') { pressDown(e); tapJob = stick ? performance.now() : 0; tapOpens = q[1]; } });
    q[0].addEventListener('click', q[1]);
  });
  canvas.addEventListener('pointerdown', pressDown);
  function pressDown(e) {
    A.init();
    if (overlayOpen()) return;
    if (e.pointerType === 'touch' || e.pointerType === 'pen') {
      if (!document.body.classList.contains('touch')) document.body.classList.add('touch');
      if (stick && e.pointerId !== stick.id && !e.isPrimary) return;   // a second finger on the camp doesn't take the stick from the thumb that walks
      stick = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY };
      $('keys').hidden = true;   // the hint would sit under the stick
      var j = $('joy'); j.hidden = false; j.style.left = e.clientX + 'px'; j.style.top = e.clientY + 'px'; $('joyK').style.transform = '';
    } else if (e.button === 0) mouse = { id: e.pointerId, x: e.clientX, y: e.clientY };
    try { canvas.setPointerCapture(e.pointerId); } catch (er) {}
  }
  canvas.addEventListener('pointermove', function (e) {
    if (stick && e.pointerId === stick.id) {
      stick.x = e.clientX; stick.y = e.clientY;
      var dx = stick.x - stick.x0, dy = stick.y - stick.y0, d = Math.hypot(dx, dy), R = 50;
      if (d > 10) tapJob = 0;
      if (d > R * 1.6) { stick.x0 += dx / d * (d - R * 1.6); stick.y0 += dy / d * (d - R * 1.6); var j = $('joy'); j.style.left = stick.x0 + 'px'; j.style.top = stick.y0 + 'px'; dx = stick.x - stick.x0; dy = stick.y - stick.y0; d = Math.hypot(dx, dy); }
      var k = Math.min(1, R / Math.max(d, 1e-3));
      $('joyK').style.transform = 'translate(' + (dx * Math.min(1, k)) + 'px,' + (dy * Math.min(1, k)) + 'px)';
    } else if (mouse && e.pointerId === mouse.id) { mouse.x = e.clientX; mouse.y = e.clientY; }
  });
  function endPtr(e) {
    if (stick && e.pointerId === stick.id) { stick = null; $('joy').hidden = true; if (tapJob && e.type === 'pointerup' && performance.now() - tapJob < 500) tapOpens(); tapJob = 0; }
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
  // the little pictures: written as emoji in the texts here, drawn by ../tycoon-icons.js. PLANK has no emoji
  var pic = TycoonIcons.html, PLANK = '\uE001'; TycoonIcons.page();
  function toast(html, big) {
    var el = document.createElement('div'); el.className = 'toast' + (big ? ' big' : ''); el.innerHTML = pic(html);
    var box = $('toasts'); box.appendChild(el);
    while (box.children.length > 3) box.removeChild(box.firstChild);
    setTimeout(function () { el.classList.add('out'); }, big ? 2600 : 2000);
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, big ? 3100 : 2500);
  }
  // the big moments (a new area, a new wood, a new camp) get a banner across the screen: a title and one line under it
  // (one at a time: the next one waits for the one that is up)
  var bannerT = 0, bannerQ = [];
  function banner(title, sub, cls, sec) {
    if (!$('banner').hidden) { if (bannerQ.length < 3) bannerQ.push([title, sub, cls, sec]); return; }
    var b = $('banner'); $('bnT').textContent = title; $('bnS').textContent = sub || ''; $('bnS').hidden = !sub;
    b.className = 'show ' + (cls || ''); b.hidden = false; void b.offsetWidth; b.classList.add('in'); hudN = 0;
    document.documentElement.style.setProperty('--bnb', Math.round(b.offsetTop + b.offsetHeight * (+getComputedStyle(b).getPropertyValue('--bnh') || 0.5)) + 'px'); document.body.classList.add('bn');   // toasts go under it meanwhile (--bnh: how much of it is below its top edge)
    clearTimeout(bannerT); bannerT = setTimeout(function () { b.classList.remove('in'); bannerT = setTimeout(function () { b.hidden = true; document.body.classList.remove('bn'); if (bannerQ.length) banner.apply(null, bannerQ.shift()); }, 450); }, (sec || 3.2) * 1000);
  }
  function float(text, x, y, z, cls) {
    var p = W.toScreen(x, y, z); if (!p.on) return;
    var el = document.createElement('div'); el.className = 'float ' + (cls || ''); el.textContent = text;
    el.style.left = p.x + 'px'; el.style.top = p.y + 'px'; $('floats').appendChild(el);
    // labels under a popup fade out while it rises (see declutter); it rises about 50 px
    // (its whole path: it pops up from just below the point, grows to 1.15x and rises 2.3 heights)
    var w = el.offsetWidth * 0.6, h = el.offsetHeight; floatRects.push({ l: p.x - w, r: p.x + w, t: p.y - 2.4 * h, b: p.y + 0.4 * h, until: performance.now() + 1150 });
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 1150);
  }
  // bank: money out of the register. When that is off the screen the coins come in from the edge on its side, not out of you
  function coinShower(v, bank) {
    var from = W.toScreen(D.MARKET.cash[0] + 1.1, 1.2, D.MARKET.cash[1]), box = $('cashBox').getBoundingClientRect(), W2 = innerWidth, H2 = innerHeight;
    if (bank && !(from.on && from.x > 0 && from.x < W2 && from.y > 0 && from.y < H2)) {
      var ex = D.MARKET.cash[0] + 1.1 - S().p.x, ez = D.MARKET.cash[1] - S().p.z, ek = Math.min((W2 / 2 - 36) / Math.max(0.01, Math.abs(ex)), (H2 / 2 - 24) / Math.max(0.01, Math.abs(ez)));
      from = { on: true, x: W2 / 2 + ex * ek, y: H2 / 2 + ez * ek };
    }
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
  // a percentage for people: whole numbers, and short once it is huge (1250 -> 1.25K)
  function mult(x) { return x >= 100 ? T.fmt(Math.round(x)) : String(Math.round(x * 10) / 10); }
  function padTitle(p) {
    var lv = core.padLv(p.id), max = core.padMax(p.id);
    if (max > 1 && !/^(jack|carry|fork|boss)$/.test(p.kind)) return padName(p) + ' ' + t('Lv {n}', { n: lv + 1 });
    if (lv > 0) return padName(p) + ' #' + (lv + 1);
    return padName(p);
  }

  // what a pad does for you, in one short line, with the real numbers of its next level (core.adds). It shows by the pad
  // you stand next to and in the Crew panel. Every kind of pad has one: test.js checks that.
  var DOES = {
    trees: 'Plants {n} new trees', pack: 'You carry {n} more', axe: 'Your axe hits {n}% harder', boots: 'You walk {n}% faster',
    'spd saw': 'Planks come out {n}% faster', 'spd shop': 'Furniture comes out {n}% faster', till: 'Customers are served {n}% faster',
    sign: '{n}% more customers and a longer line', ads: '{n}% more customers and bigger orders', price: 'Every sale pays {n}% more',
    kiln: 'Every sale pays {n}% more', carve: 'Furniture sells for {n}% more', nursery: 'Trees grow back {n}% faster', lodge: 'Every sale pays {n}% more, in every camp',
    crew: 'Helpers work {n}% faster and carry {m} more', bags: 'Helpers carry {n} more', coffee: 'Helpers slack off less often',
    jack: 'Chops trees and brings the logs', carry: 'Carries planks and furniture for you', cashier: 'Serves the line and collects the money',
    'op saw': 'Sawmill {n}% faster, and planks pay {m}% more', 'op shop': 'Workshop {n}% faster, and furniture pays {m}% more', boss: 'Wakes up helpers who slack off',
    fork: 'Carries {n} times as much as a carrier', build: 'Makes furniture: it sells for {n}x as much as planks',
    hall: 'One more floor: you choose who moves in and what they are good at',
    bridge: 'Cross the river and grow giant trees', logrun: 'Ring the bell, then catch the logs from the bridge'
  };
  // which part of which room of the Great Lodge that was
  function lodgeLine(lv) {
    var L = D.LODGE, f = Math.floor((lv - 1) / L.parts), r = { r: t(L.rooms[f % L.rooms.length]) };
    return lv === 1 ? t('The Great Lodge stands!') : [t('Great Lodge: walls for {r}', r), t('Great Lodge: windows for {r}', r), t('Great Lodge: {r} is open!', r)][(lv - 1) % L.parts];
  }
  function padDesc(p) {
    if (p.kind === 'area') { var w = areaWood(p.area); return w ? woodLine(w) : ''; }
    if (p.kind === 'wood') return woodLine(p.id);
    var d = DOES[p.kind] || DOES[p.kind + ' ' + p.st]; return d ? t(d, core.adds(p.id)) : '';
  }
  // the wood that grows in an area when it opens
  function areaWood(a) { var sp = null; D.TREES.forEach(function (x) { if (x.a === a && !x.req && !sp) sp = x.sp; }); return sp; }

  // the goal pill: the tutorial first, then the next big thing to build
  var TUT = [
    { ico: '🌲', txt: 'Walk up to a tree' },
    { ico: '🪚', txt: 'Bring the logs to the sawmill' },
    { ico: PLANK, txt: 'Pick up the planks' },
    { ico: '🛒', txt: 'Stand at the counter to serve customers' },
    { ico: '💰', txt: 'Collect your money' },
    { ico: '⭐', txt: 'Go to the yellow pad' }
  ];
  var goalKey = '', lastTut = S().tut;
  function onTouch() { return document.body.classList.contains('touch'); }
  function pressBuy() { return t(onTouch() ? 'Tap the button to buy it' : 'Press E to buy it'); }
  // on a phone the goal pill sits at the bottom and grows with its text: keep the walking hint just above it
  function placeHint() {
    var k = $('keys'); if (k.hidden) return;
    var g = $('goal').getBoundingClientRect();
    if (g.top > innerHeight / 2 && Math.abs(g.left + g.width / 2 - innerWidth / 2) < 40) k.style.bottom = Math.round(innerHeight - g.top + 10) + 'px';
    else k.style.bottom = '';
  }
  function updateGoal() {
    var s = S(), ico, txt, sub = '', then = '', bar = -1; starred = false;
    if (s.tut < TUT.length) {
      ico = TUT[s.tut].ico; txt = t(TUT[s.tut].txt);
      // the words follow the arrow: at a tree with room left in your arms it is still "chop", and there is no pad to stand on until you can pay
      if (s.tut === 1 && W.goal && W.goal.kind === 'tree') { ico = TUT[0].ico; txt = t('Chop until your arms are full'); sub = s.p.stack.length + '/' + core.stackCap(); bar = Math.min(1, s.p.stack.length / core.stackCap()); }
      if (s.tut === 5) {
        var np = core.aim(), nl = np ? core.padLeft(np.id) : 0;
        if (np) { bar = Math.min(1, s.cash / Math.max(1, nl)); if (s.cash >= nl) { sub = padName(np) + ' · ' + money(nl); if (s.p.pad === np.id && !core.small(np.id)) txt = pressBuy(); } else { txt = t('Next: {n}', { n: padName(np) }); sub = t('{m} to go', { m: money(nl - s.cash) }); } }
      }
    } else {
      // the pad the arrow leads to, or will once you can pay (core.aim); and, when that is an upgrade on the way, the next
      // big thing under it, so the words never say one thing while the arrow says another
      var p = core.aim(), big = core.nextPad(false), lb = core.legacyBoost(), left = p ? core.padLeft(p.id) : 0, can = p && s.cash >= left;
      // the next big thing is minutes away? Then a new camp, once it would at least double your sales (campLine)
      var camp = campLine();
      if (p && (can || !camp)) {
        ico = '⭐'; txt = t('Next: {n}', { n: padTitle(p) }); bar = Math.min(1, s.cash / Math.max(1, left));
        sub = can ? core.small(p.id) ? t('Ready! Stand still on its pad') : s.p.pad === p.id ? pressBuy() : t('Ready! Go to its pad') : t('{m} to go', { m: money(left - s.cash) });
        if (campHush && !core.stays() && !core.affords() && core.campTime()) then = '⭐ ' + t('New camp: sales ×{x}', { x: mult(1 + lb) });
        else if (big && big !== p) then = t('Then: {n}', { n: padTitle(big) }) + ' · ' + money(core.padLeft(big.id));
      } else if (lb > 0) { ico = '⭐'; txt = t('A new camp earns ×{x}', { x: mult(1 + lb) }); sub = t(core.boat.got() ? 'You keep your treehouse and presents. Stand on the star' : core.house.built() ? 'You keep your treehouse. Stand on the star' : 'Everything sells for more. Stand on the star'); }
      else { ico = '🌳'; txt = t('Keep the camp growing'); sub = t('Legacy at {m} earned this run', { m: money(D.LEGACY.unit) }); bar = Math.min(1, s.run / D.LEGACY.unit); }
    }
    // THE SECOND LINE: whichever matters now, never more than one (secondLine)
    var o = s.ord, what = second = s.tut < TUT.length ? '' : core.hall.wants() ? 'hall' : secondLine(then), l = '', r = '', h = core.house.now();
    if (what === 'hall') l = '🏡 ' + t("Makers' House: choose who moves in");
    else if (what === 'house') { l = '🏠 ' + t(h.over ? 'Make over: {p}' : 'Treehouse: {p}', { p: t(h.name) }); r = JOB[h.job] + ' ' + (h.job === 'paint' && !h.sp ? t('Pick a paint') : (h.job === 'wood' ? t(D.SPECIES[h.sp].name) + ' ' : '') + h.got + '/' + h.of); }
    else if (what === 'boat') {
      var bg = core.boat.gift(), bw = core.boat.wish().filter(function (w) { return w.got < w.of; })[0];
      l = bg ? '🎁 ' + t(core.boat.more() ? 'A chest from {w}' : 'A present from {w}', { w: t(core.boat.who()) }) : '⛵ ' + t('Boat for {w}', { w: t(core.boat.who()) });
      if (bw) r = JOB[bw.k] + ' ' + (bw.sp ? t(D.SPECIES[bw.sp].name) + ' ' : '') + bw.got + '/' + bw.of;
    }
    else if (what === 'order') { l = '📦 ' + t('Order for {w}', { w: t(D.ORDER.who[o.w]) }) + (o.pay > 0 ? ': +' + money(core.orderPay()) : ''); r = (o.k ? JOB[o.k] + ' ' : '') + Math.min(o.got, o.n) + '/' + o.n + (o.secs && o.t < o.secs ? ' · ' + T.time(o.secs - o.t) : ''); }
    else if (what === 'far') l = farLine();
    else if (what === 'then') l = then;
    if (gTwoK !== l + '|' + r) { gTwoK = l + '|' + r; $('gTwo').hidden = !l; $('gTwo').innerHTML = pic('<span>' + esc(l) + '</span>' + (r ? '<b>' + esc(r) + '</b>' : '')); }
    TycoonJobs.line(jobLn, core.jobs, what !== 'job');
    var bl = what === 'badge' ? core.badges.near() : null, bk = bl ? bl.b.id + bl.n + '/' + bl.to + lang() : '';
    if (bk !== bgLnK) { bgLnK = bk; $('bgLn').hidden = !bl; $('bgLn').innerHTML = bl ? '<i aria-hidden="true">' + pic('🏅') + '</i><span>' + esc(t(bl.b.text)) + '</span><b>' + esc(shortN(bl.n) + '/' + shortN(bl.to)) + '</b>' : ''; }
    var key = [ico, txt, sub, bar >= 0 ? Math.round(bar * 100) : -1, lang()].join('|');
    if (key !== goalKey) {
      goalKey = key;
      $('gIco').innerHTML = pic(ico); $('gTxt').textContent = txt; $('gSub').textContent = sub;
      $('gBar').hidden = bar < 0 && !sub; $('gBar').classList.toggle('plain', bar < 0); $('gBar').firstChild.style.width = Math.max(0, Math.round(bar * 100)) + '%';
    }
    if (s.tut !== lastTut) { lastTut = s.tut; var g = $('goal'); g.classList.remove('done'); void g.offsetWidth; g.classList.add('done'); A.milestone(); }
  }

  // the picture of each kind of job at the treehouse (house.js)
  var JOB = { log: '🪵', wood: '🪵', plank: PLANK, furn: '🪑', nail: '🔨', paint: '🖌️' };
  // A NEW CAMP IS THE BETTER MOVE (core.campTime: at least double and the next big thing more than eight minutes away, or x1.5 and over an hour): the box
  // says so and points to the star. Only words: nothing pops up, and they wait while there is anything you can pay for. Somebody who
  // was asked and said "Not yet" in this camp has them once a visit at most, for a minute, and then the next pad is back. Who never
  // answered has them for three minutes a visit; then the next pad is back too and the new camp is only the second line
  var campT = 0, campHush = false, starred = false;
  function campLine() {
    if (campHush || !started || core.affords() || !core.campTime()) return false;
    if (!campT) campT = performance.now(); if (performance.now() - campT > (core.stays() ? 60000 : 180000)) { campHush = true; return false; }
    return (starred = true);
  }
  // 'hall' (a floor of the Makers' House is waiting for somebody), 'boat', 'house', 'job', 'badge', 'order', 'then' or '': what the second line of the box is about. The
  // treehouse, the river boat or a job while you are in the middle of it (its count moved in the last minute, or you stand there), an
  // order that is nearly filled; then a job, a piece of the treehouse, the boat, the next big pad and the order, in that order
  var second = '', gTwoK = '', bgLnK = '', seen = { job: '', house: '', boat: '' }, movedAt = { job: -1e9, house: -1e9, boat: -1e9 };
  // over the river: what there is to do now ('' for nothing). It has the line for a while each time there is something more to do
  var farHad = 0, farAt = -1e9;
  function farLine() {
    var V = core.river, r = V.ripe(), run = V.canRun(), e = V.empty(), n = r * 10 + (run ? 5 : 0) + e; if (n > farHad) farAt = performance.now(); farHad = n;
    return r ? '🌳 ' + (r > 1 ? t('{n} giant trees are ready to cut', { n: r }) : t('A giant tree is ready to cut')) : run ? '🪵 ' + t('Log run: ring the bell over the river') : e ? '🌱 ' + t('Room to plant a giant tree') : '';
  }
  function moved(k, v) { if (seen[k] !== v) { if (seen[k]) movedAt[k] = performance.now(); seen[k] = v; } return performance.now() - movedAt[k] < 60000; }
  function secondLine(then) {
    var h = core.house.now(), job = !!core.jobs.line(), o = S().ord, P = S().p, b = core.boat.here(), bn = core.badges.near(), at = '', on = { house: !!h, job: job, boat: b };
    var now = { house: moved('house', h ? h.n + ':' + h.got + ':' + h.nail : ''), job: moved('job', core.jobs.today().map(function (j) { return j.i + j.n; }).join('|')), boat: moved('boat', b ? core.boat.got() + ':' + core.boat.wish().map(function (w) { return w.got; }).join() : '') };
    if (h && Math.hypot(P.x - D.HOUSE.at[0], P.z - D.HOUSE.at[1]) < 7) return 'house';
    if (b && Math.hypot(P.x - D.BOAT.drop[0], P.z - D.BOAT.drop[1]) < 5) return 'boat';
    var far = farLine(); if (far && (P.z > 12 || performance.now() - farAt < 20000)) return 'far';
    if (o && (o.secs && o.t < o.secs || performance.now() - pickedAt < 15000)) return 'order';   // against the clock, or just chosen
    ['house', 'job', 'boat'].forEach(function (k) { if (on[k] && now[k] && (!at || movedAt[k] > movedAt[at])) at = k; });
    if (at) return at; if (o && o.got >= o.n * 0.8) return 'order';
    if (bn && bn.hot) return 'badge';   // a badge you are working on that is nearly there
    if (then && then.charAt(0) === '⭐' && performance.now() - campT < 300000) return 'then';   // the new camp, for two minutes after it left the big line
    return job ? 'job' : h ? 'house' : b ? 'boat' : far ? 'far' : bn ? 'badge' : then ? 'then' : o ? 'order' : '';
  }
  // where the box ends, for the toasts under it on a computer
  var boxY = 0;
  function placeBox() { var b = Math.round($('goal').getBoundingClientRect().bottom); if (b && b !== boxY) { boxY = b; document.documentElement.style.setProperty('--boxb', b + 'px'); } }

  // labels over the pads, the zones and your stack
  // pri: lower wins when two labels overlap on screen (see declutter); by default the nearer one to the player wins
  var labelEls = {}, labelKeys = {}, labelMeas = {}, shown = [], floatRects = [];
  function label(id, cls, html, x, y, z, pri) {
    var el = labelEls[id];
    if (!el) { el = labelEls[id] = document.createElement('div'); $('labels').appendChild(el); }
    var p = W.toScreen(x, y, z);
    if (!p.on) { el.hidden = true; return; }
    el.hidden = false;
    if (labelKeys[id] !== cls + html) {
      // measure again only when its size may have changed (a new class or a different length of text)
      var mk = cls + '|' + html.length;
      if (!labelMeas[id] || labelMeas[id].key !== mk) labelMeas[id] = { key: mk };
      labelKeys[id] = cls + html; el.className = cls; el.innerHTML = pic(html);
    }
    var sx = Math.round(p.x), sy = Math.round(p.y);
    el.style.left = sx + 'px'; el.style.top = sy + 'px';
    if (pri == null) { var pp = S().p; pri = 10 + Math.hypot(x - pp.x, z - pp.z); }
    if (pri >= 0) shown.push({ id: id, el: el, x: sx, y: sy, pri: pri });   // pri -1: always shown, blocks nothing
    else el.style.opacity = '';
  }
  // hide labels that would sit on top of a more important one: your stack, the order and slacker bubbles and the pad
  // the goal arrow points at always show;
  // then the money popups and the HUD boxes, the HP and serve rings, the next goal's pad, then whatever is nearest you. Faded, not removed, so they come back smoothly.
  var hudRects = [], hudN = 0;
  function declutter() {
    var now = performance.now(), i, j, e, m, r, placed = [], pinned = [];
    floatRects = floatRects.filter(function (f) { return f.until > now; });
    for (i = 0; i < floatRects.length; i++) placed.push(floatRects[i]);
    // the HUD boxes (goal pill, corner buttons, the key hint) block labels too; they rarely move, so read them now and then
    if (hudN-- <= 0) {
      hudN = 20; hudRects = [];
      ['goal', 'hTL', 'hTR', 'hAds', 'keys', 'act', 'banner'].forEach(function (k) { var h = $(k); if (!h || h.hidden) return; var b = h.getBoundingClientRect(); if (k === 'banner') b = { left: h.offsetLeft - h.offsetWidth / 2, right: h.offsetLeft + h.offsetWidth / 2, top: h.offsetTop - h.offsetHeight / 2, bottom: h.offsetTop + h.offsetHeight / 2, width: 1 }; if (b.width) hudRects.push({ l: b.left, t: b.top, r: b.right, b: b.bottom }); });
    }
    for (i = 0; i < hudRects.length; i++) placed.push(hudRects[i]);
    for (i = 0; i < shown.length; i++) {
      e = shown[i]; m = labelMeas[e.id];
      if (m && m.w == null) { r = e.el.getBoundingClientRect(); m.dx = r.left - e.x; m.dy = r.top - e.y; m.w = r.width; m.h = r.height; }
    }
    shown.sort(function (a, b) { return a.pri - b.pri; });
    for (i = 0; i < shown.length; i++) {
      e = shown[i]; m = labelMeas[e.id];
      var R = { l: e.x + m.dx + 1, t: e.y + m.dy + 1, r: e.x + m.dx + m.w - 1, b: e.y + m.dy + m.h - 1 }, hit = false;
      if (e.pri < 2) {
        // always-shown labels slide back inside the screen instead of being cut off at its side
        var x0 = 4 + NOTCH.l, x1 = innerWidth - 4 - NOTCH.r, sh = R.l < x0 ? x0 - R.l : R.r > x1 ? x1 - R.r : 0;
        if (sh) { R.l += sh; R.r += sh; e.el.style.left = (e.x + sh) + 'px'; }
        // and one that would cover another always-shown label moves up just above it
        var up = 0;
        for (var pass = 0; pass < 3; pass++) {
          var moved = false;
          for (j = 0; j < pinned.length; j++) { var pq = pinned[j]; if (R.l < pq.r && R.r > pq.l && R.t < pq.b && R.b > pq.t) { var dy = pq.t - R.b - 6; R.t += dy; R.b += dy; up += dy; moved = true; } }
          if (!moved) break;
        }
        if (up) e.el.style.top = (e.y + up) + 'px';
        pinned.push(R);
      }
      // under 2 (your stack, the order and slacker bubbles) always shows; the rest also hide when cut by the screen edge
      if (e.pri >= 2) hit = R.l < 0 || R.t < 0 || R.r > innerWidth || R.b > innerHeight;
      if (e.pri >= 2) for (j = 0; j < placed.length && !hit; j++) { var q = placed[j]; hit = R.l < q.r && R.r > q.l && R.t < q.b && R.b > q.t; }
      e.el.style.opacity = hit ? '0' : '';
      if (!hit) placed.push(R);
    }
    shown.length = 0;
  }
  function hideLabel(id) { if (labelEls[id]) labelEls[id].hidden = true; }
  var ZONES = [
    { id: 'z-saw-in', txt: 'Logs in', st: 'saw', w: 'in' }, { id: 'z-saw-out', txt: 'Planks', st: 'saw', w: 'out' },
    { id: 'z-shop-in', txt: 'Planks in', st: 'shop', w: 'in' }, { id: 'z-shop-out', txt: 'Furniture', st: 'shop', w: 'out' }
  ];
  // only the pads near you (and the next goal) have a label: the rest of the camp stays quiet
  var PAD_NEAR = 6.5, ZONE_NEAR = 5.5, PAD_TELL = [1.7, 2.6];   // walking past, standing
  function updateLabels() {
    var s = S(), np = core.aim(), gl = W.goal, gid = np ? np.id : gl && gl.kind === 'pad' ? gl.id : null;
    // the bouncing goal arrow sits on top of the goal pad's label (part of it), so the two never cover each other
    var arrowPad = gl && !gl.here && gl.kind === 'pad' ? gl.id : null;
    // the pad right next to you also says what it does
    // (and when that is small change its price fills up for the second you have to stand still before it is bought)
    var tell = null, td = PAD_TELL[s.p.moving ? 0 : 1], wait = core.padWait();
    D.PADS.forEach(function (p) { var d = Math.hypot(p.x - s.p.x, p.z - s.p.z); if (d < td && core.padVisible(p)) { td = d; tell = p.id; } });
    D.PADS.forEach(function (p) {
      if (!core.padVisible(p)) { hideLabel('pad-' + p.id); return; }
      // near pads (and the next goal) show their name and price; further ones just a price chip; far ones nothing
      var d = Math.hypot(p.x - s.p.x, p.z - s.p.z), arrow = p.id === arrowPad, goal = p.id === gid || arrow;
      if (!goal && d > PAD_NEAR) { hideLabel('pad-' + p.id); return; }
      var left = core.padLeft(p.id), can = s.cash >= left;
      // its words go under the pad while you stand on it or behind it, so they don't cover you (on a phone held sideways
      // the goal pill is down there: over your head instead)
      var told = p.id === tell, low = innerHeight <= 520, under = told && !low && s.p.z < p.z + 1.3;
      label('pad-' + p.id, 'plab' + (can ? ' can' : '') + (under ? ' under' : ''), (arrow && !under ? '<span class="beacon"><i></i></span>' : '') + '<span class="nm">' + esc(padTitle(p)) + '</span>' + (told ? '<span class="ds">' + esc(padDesc(p)) + '</span>' : '') + '<span class="pr' + (wait >= 0 && p.id === s.p.pad ? ' wt" style="--p:' + Math.round(wait * 10) * 10 : '') + '"><span class="coinI">$</span>' + esc(money(left)) + '</span>', p.x, 0.3, p.z + (under ? 1.6 : told && low ? -2.4 : -0.6), told ? (low && !$('banner').hidden ? 2.5 : 1.25) : arrow && d > 4 ? 1.3 : goal ? 3 : 10 + d);
    });
    // the ground spots say what they are while you learn the loop, and later only when you're next to them
    var learn = s.tut < TUT.length;
    function zoneLabel(id, txt, x, y, z) { if (learn || Math.hypot(x - s.p.x, z - s.p.z) <= ZONE_NEAR) label(id, 'zlab', esc(txt), x, y, z); else hideLabel(id); }
    ZONES.forEach(function (z) {
      if (!core.stOpen(z.st)) { hideLabel(z.id); return; }
      var pt = D.STATIONS[z.st][z.w];
      zoneLabel(z.id, t(z.txt), pt[0], 0.1, pt[1] + 1.55);
    });
    // the tree you're chopping: a ring that fills with each hit
    if (s.p.chop >= 0) {
      var ct = D.TREES[s.p.chop], chp = s.trees[s.p.chop].hp / D.SPECIES[ct.sp].hp;
      label('thp', 'sring hp', '<i style="--p:' + Math.round((1 - chp) * 100) + '"></i>', ct.x, W.treeTop(s.p.chop) * 0.55, ct.z, 2);
    } else hideLabel('thp');
    // just out of reach of a tree, and standing there: say so
    var ot = core.closer(); if (ot >= 0) label('closer', 'slab', esc(t('Step closer')), D.TREES[ot].x, 1.5, D.TREES[ot].z, 1.4); else hideLabel('closer');
    zoneLabel('z-sell', t('Serve'), D.MARKET.sell[0], 0.1, D.MARKET.sell[1] + 1.55);
    // the counter: the ring fills while a customer is served; the front customer's order (a thought bubble when you
    // have none of it); how much stock waits on the shelf
    var need = core.shopNeed(), ICON = { plank: PLANK, furn: '🪑' };
    if (need && need.ok) {
      var fc = core.C[0], fp = W.customerPos(fc.id) || fc, nothing = need.have === 0;
      // a swatch of the wood they want (none once they'll take any wood); no count: they buy whatever you have of it,
      // up to their (hidden) order, and leave happy
      var wsp = need.any ? '' : '<i class="wd ' + need.k + '" style="background:' + D.SPECIES[need.sp].plank + '"></i>';
      label('order', 'obub' + (nothing ? ' think' : ''), ICON[need.k] + wsp, fp.x, 2.35, fp.z, 1.1);
      if (need.who !== -2 && !nothing) label('sring', 'sring', '<i style="--p:' + Math.round(Math.min(1, need.sv) * 100) + '"></i>', D.SHOP.counter[0], 1.6, D.SHOP.counter[1], 2);
      else hideLabel('sring');
    } else { hideLabel('order'); hideLabel('sring'); }
    // money waiting on the counter: no amount, just a nudge to go and grab it (the amount pops up when you do)
    if (s.counter > 0 && !core.autoBank()) label('z-cash', 'zlab collect', (gl && !gl.here && gl.kind === 'cash' ? '<span class="beacon"><i></i></span>' : '') + esc(t('Collect!')), D.MARKET.cash[0], 0.6, D.MARKET.cash[1] - 1.4, 1.5);
    else zoneLabel('z-cash', t('Cash'), D.MARKET.cash[0], 0.1, D.MARKET.cash[1] - 1.6);
    // the treehouse: what the piece needs, at the spot by the tree; a bouncing arrow over the nail to hammer in; where the zip line starts
    var hn = core.house.now(), hq = core.house.spot(), HO = D.HOUSE, th = s.th;
    // (hammering and painting: the count is by the spot that is next; the paints say what they are)
    var hs = hn ? { p: t(hn.name), a: hn.got, b: hn.of, w: hn.job === 'wood' ? t(D.SPECIES[hn.sp].name.toLowerCase() + ' logs') : '' } : null, pots = core.house.pots();
    if (hn && hn.k) zoneLabel('z-house', hn.job === 'log' ? t('{p}: {a}/{b} logs', hs) : hn.job === 'wood' ? t('{p}: {a}/{b} {w}', hs) : hn.job === 'plank' ? t('{p}: {a}/{b} planks', hs) : t('{p}: {a}/{b} chairs', hs), HO.drop[0], 0.1, HO.drop[1] + 1.55);
    else if (hq) zoneLabel('z-house', hn.job === 'nail' ? t('{p}: {a}/{b} nails', hs) : t('{p}: {a}/{b} painted', hs), hq[0], 0.1, hq[1] + 1.05);
    else if (hn) zoneLabel('z-house', t('{p}: pick a paint', hs), (pots[0].x + pots[2].x) / 2, 0.1, (pots[0].z + pots[3].z) / 2);
    else if (th && !hn && core.house.built()) zoneLabel('z-house', core.house.built() >= core.house.all ? t('Treehouse: +{p}% on every sale', { p: Math.round((core.house.mult() - 1) * 100) }) : core.house.built() >= core.house.first ? t('Made over {a}/{b}: another piece tomorrow', { a: core.house.over(), b: core.house.first }) : t('Treehouse {a}/{b}: more pieces tomorrow', { a: core.house.built(), b: core.house.first }), HO.at[0], 0.1, HO.at[1] + 4.7);
    else hideLabel('z-house');
    for (var pi = 0; pi < 4; pi++) if (pots[pi]) zoneLabel('pot-' + pi, t(pots[pi].name), pots[pi].x, 0.1, pots[pi].z + 0.95); else hideLabel('pot-' + pi);
    if (core.hall.wants()) zoneLabel('z-hall', t('Who moves in?'), D.HALL.door[0], 0.1, D.HALL.door[1] + 1.5); else hideLabel('z-hall');
    if (hq) label('nail', 'beacon', '<i></i>', hq[0], 1.7, hq[1], -1); else hideLabel('nail');
    if (core.house.zip() && !(s.p.ride > 0)) zoneLabel('z-zip', t('Zip line'), HO.ride[0], 0.1, HO.ride[1] + 0.9); else hideLabel('z-zip');
    // the river boat's landing: what it still takes, a present to pick up, or when it is back
    var bw = core.boat.wish(), BD = D.BOAT.drop, ba = core.boat.away();
    if (core.boat.gift()) { zoneLabel('z-boat', t(core.boat.more() ? 'Take your chest!' : 'Take your present!'), BD[0], 0.1, BD[1] + 1.9); label('gift', 'beacon', '<i></i>', BD[0], 1.7, BD[1], -1); }
    else { hideLabel('gift'); if (bw.length) zoneLabel('z-boat', '⛵ ' + bw.map(function (w) { return w.got >= w.of ? '✓ ' + thing(w) : thing(w) + ' ' + w.got + '/' + w.of; }).join(' · '), BD[0], 0.1, BD[1] + 1.9); else if (ba > 0) zoneLabel('z-boat', '⛵ ' + t(core.boat.more() ? 'Back with a chest in {n} min' : 'Back with a present in {n} min', { n: Math.ceil(ba / 60) }), BD[0], 0.1, BD[1] + 1.9); else hideLabel('z-boat'); }
    // over the river: what grows on each plot, the tree you are chopping, and the bell of the log run
    D.FAR.plots.forEach(function (pt, i) {
      var V = core.river, q = V.open() ? V.plot(i) : null, ripe = q && !(q.left > 0);
      if (!V.open()) { hideLabel('plot-' + i); hideLabel('grow-' + i); return; }
      zoneLabel('plot-' + i, !q ? t('Plant a giant tree') : ripe ? t('Chop it!') : t(D.FAR.seeds[q.k].name) + ' · ' + mins(q.left), pt[0], 0.1, pt[1] + 2.1);
      if (ripe && s.p.giant !== i) label('grow-' + i, 'beacon', '<i></i>', pt[0], 5.6, pt[1], -1); else if (ripe) label('grow-' + i, 'sring hp', '<i style="--p:' + Math.round(q.hit * 100) + '"></i>', pt[0], 2.6, pt[1], 2); else hideLabel('grow-' + i);
    });
    if (core.river.runs() && !core.river.running()) zoneLabel('z-run', core.river.wait() > 0 ? t('Next log run in {t}', { t: mins(core.river.wait()) }) : t('Log run'), D.FAR.run.at[0], 0.1, D.FAR.run.at[1] + 1.6); else hideLabel('z-run');
    if (starred) label('star', 'beacon', '<i></i>', D.LEGACY.zone[0], 1.6, D.LEGACY.zone[1], -1); else hideLabel('star');
    var lg = core.legacyGain();
    if (!W.legacyOn()) hideLabel('z-legacy');
    else if (lg >= 1) label('z-legacy', 'zlab', esc(t('Legacy: +{n}', { n: lg })), D.LEGACY.zone[0], 0.1, D.LEGACY.zone[1] + 1.55);
    else zoneLabel('z-legacy', t('Legacy'), D.LEGACY.zone[0], 0.1, D.LEGACY.zone[1] + 1.55);
    // the bouncing arrow over where to go next
    // (part of the pad's or the Collect! label when there is one, so it never covers the words)
    if (gl && !gl.here && gl.kind !== 'wait' && gl.kind !== 'pad' && !(gl.kind === 'cash' && s.counter > 0 && !core.autoBank())) {
      var by = gl.kind === 'tree' ? W.treeTop(gl.tree) : gl.kind === 'wake' ? 3.1 : 1.6;
      label('beacon', 'beacon', '<i></i>', gl.x, by, gl.z, -1);
    } else hideLabel('beacon');
    // your stack
    var n = s.p.stack.length, cap = core.stackCap(), hp = W.headPos();
    if (n > 0 || fullFlash > 0) {
      // just how full your stack is (no prices: you sell by serving, then collect the cash)
      label('stack', 'slab' + (n >= cap ? ' max' : ''), '<b>' + esc(n >= cap ? t('MAX') : n + '/' + cap) + '</b>', hp.x, hp.y + 0.2, hp.z, 1);
    }
    else hideLabel('stack');
    updateCrewBits();
    declutter();
  }

  // ---------------------------------------------------------------- helpers: bubbles over slackers, arrows to them
  // the words for one kind of thing the boat takes ('oak logs', 'planks', 'chairs')
  function thing(w) { return t(w.k === 'log' ? D.SPECIES[w.sp].name.toLowerCase() + ' logs' : w.k === 'plank' ? 'planks' : 'chairs'); }
  var BUB = { nap: '💤', phone: '📱', lean: '😪', 'break': '☕' };
  var edgeEls = [], slackN = -1;
  function updateCrewBits() {
    var H = core.H, ei = 0, cw = innerWidth, ch = innerHeight, m = 30, put = [];
    for (var i = 0; i < H.length; i++) {
      var h = H[i], st = core.helperStatus(h), b = BUB[st];
      if (!b) { hideLabel('hb-' + i); continue; }
      var hy = h.role === 'fork' ? 3.0 : 2.4;
      label('hb-' + i, 'hbub ' + st, b, h.x, hy, h.z, 1.2);
      if (st === 'break') continue;
      // a slacker you can't see: an arrow on the edge of the screen points the way
      edge(h.x, h.z, '💤');
    }
    // and one to the treehouse, while the box is about it
    if (second === 'house') { var ho = core.house.spot() || D.HOUSE.drop; edge(ho[0], ho[1], '🏠'); }
    if (second === 'hall') edge(D.HALL.door[0], D.HALL.door[1], '🏡');
    // to the river boat, to the present it just brought until you have seen it, and to the star while the box speaks of a new camp
    if (core.boat.gift()) edge(D.BOAT.drop[0], D.BOAT.drop[1], '🎁'); else if (second === 'boat') edge(D.BOAT.drop[0], D.BOAT.drop[1], '⛵');
    if (W.fresh) edge(W.fresh.x, W.fresh.z, '🎁');
    if (starred) edge(D.LEGACY.zone[0], D.LEGACY.zone[1], '⭐');
    function edge(x, z, to) {
      var p = W.toScreen(x, 1, z);
      if (p.x > NOTCH.l + m && p.x < cw - NOTCH.r - m && p.y > m + 50 && p.y < ch - m) return;
      var el = edgeEls[ei];
      if (!el) { el = edgeEls[ei] = document.createElement('div'); el.className = 'edgeA'; el.innerHTML = '<i></i><span></span>'; $('labels').appendChild(el); }
      if (el._to !== to) { el._to = to; el.lastChild.innerHTML = pic(to); el.className = 'edgeA' + (to === '💤' ? '' : to === '⭐' ? ' home star' : ' home'); }
      var cx = cw / 2, cy = ch / 2, dx = p.x - cx, dy = p.y - cy, half = cw / 2 - m - (dx < 0 ? NOTCH.l : NOTCH.r), k = Math.min(half / Math.max(1, Math.abs(dx)), (ch / 2 - m - 26) / Math.max(1, Math.abs(dy)));
      // two places on the same side (the landing and the star are neighbours): their arrows go side by side
      var ax = cx + dx * k, ay = cy + dy * k, side = Math.abs(dx * k) > half - 2, step = (side ? ay > cy : ax > cx) ? -46 : 46;
      for (var tries = 0; tries < 4 && put.some(function (q) { return Math.hypot(q[0] - ax, q[1] - ay) < 44; }); tries++) if (side) ay += step; else ax += step;
      // never under the cash, the goal or the corner buttons: further in, until it is clear of them
      for (tries = 0; tries < 12 && hudRects.some(function (q) { return ax > q.l - 22 && ax < q.r + 22 && ay > q.t - 22 && ay < q.b + 22; }); tries++) { ax += (cx - ax) * 0.1; ay += (cy - ay) * 0.1; }
      put.push([ax, ay]);
      el.hidden = false; el.style.left = Math.round(ax) + 'px'; el.style.top = Math.round(ay) + 'px';
      el.firstChild.style.transform = 'rotate(' + Math.atan2(dy, dx) + 'rad)';
      ei++;
    }
    for (var j = ei; j < edgeEls.length; j++) edgeEls[j].hidden = true;
    for (j = H.length; labelEls['hb-' + j]; j++) hideLabel('hb-' + j);
    var sn = core.slackers().length;
    if (sn !== slackN) { slackN = sn; $('crewN').textContent = sn ? String(sn) : ''; $('crewN').hidden = !sn; $('bCrew').classList.toggle('alert', sn > 0); }
    $('bCrew').hidden = !H.length;
    if (!$('crew').hidden) renderCrew();
    if (!$('legacy').hidden) renderLegacy();
  }

  // ---------------------------------------------------------------- the Crew panel
  var ROLE = { jack: ['🪓', 'Lumberjack'], carry: ['📦', 'Carrier'], fork: ['🚜', 'Forklift driver'], cashier: ['💰', 'Cashier'], boss: ['📋', 'Foreman'], saw: ['🪚', 'Sawyer'], shop: ['🔨', 'Carpenter'] };
  var STAT = {
    nap: 'Napping', phone: 'On the phone', lean: 'Leaning on the axe', 'break': 'Coffee break', boss: 'Keeping an eye out', 'boss-go': 'Waking someone up',
    bank: 'At the register', serve: 'Serving customers', full: 'Waiting: the shelf is full', run: 'Running the machine', walk: 'Walking', chop: 'Chopping', carry: 'Carrying', wait: 'Waiting for work'
  };
  var UPG = ['crew', 'bags', 'coffee'];
  function crewRows() {
    var out = {}, s = S();
    D.AREAS.forEach(function (a) { out[a.id] = { name: t(a.name), rows: [] }; });
    function padRow(p) {
      var lv = core.padLv(p.id), max = core.padMax(p.id), left = core.padLeft(p.id), done = lv >= max;
      return { pad: p.id, name: padName(p), does: done ? '' : padDesc(p), lv: lv, max: max, cost: done ? '' : money(left), left: left, can: !done && s.cash >= left, vis: core.padVisible(p), done: done };
    }
    D.PADS.forEach(function (p) {
      var hire = core.HIRE[p.kind] && p.kind !== 'coffee', up = UPG.indexOf(p.id) >= 0;
      if (!hire && !up) return;
      var r = padRow(p); if (!r.vis && !r.lv) return;
      r.helpers = [];
      if (hire) core.H.forEach(function (h, i) { if (core.helperPad(h) === p) r.helpers.push(i); });
      out[p.a].rows.push(r);
    });
    return out;
  }
  // an open panel changes in place (Tycoon.menu): no button is swapped under a finger, and the scrolling and the keyboard's place stay
  var crewKey = '', crewBox = T.menu($('crew')), crewM = T.menu($('crewBody'));
  // the next Extra Hands pass not owned yet (crew1-3), for the "+1 helper" button at a hire's max
  function nextCrewPass() { var pk = core.perks; return !pk.crew1 ? 'crew1' : !pk.crew2 ? 'crew2' : !pk.crew3 ? 'crew3' : ''; }
  function renderCrew() {
    if (crewKey && crewBox.held()) return;
    var areas = crewRows(), parts = [], av = shopAvail(), nx = nextCrewPass(), key = [lang(), T.sci, av, nx];
    for (var a in areas) {
      if (!areas[a].rows.length) continue;
      var h = '<div class="cArea"><h3>' + esc(areas[a].name) + '</h3>';
      areas[a].rows.forEach(function (r) {
        var isHire = !!core.HIRE[core.PAD[r.pad].kind] && core.PAD[r.pad].kind !== 'coffee';
        var free = isHire ? core.extraOf(r.pad) : 0;   // from the Extra Hands passes
        var lvTxt = r.max > 1 || (isHire && core.canExtra(r.pad)) ? (isHire ? '👷 ' + r.lv : t('Lv {n}', { n: r.lv })) + '/' + Math.max(r.lv, r.max) + (free ? ' +' + free : '') : r.lv ? '✓' : '';
        // at a hire's max: "Max", and (while the shop is open to you) one more from the next Extra Hands pass.
        // Short of cash: the button still works while the shop is open, and offers to buy the difference (instant buy).
        var extra = r.done && isHire && core.canExtra(r.pad) && av && nx ? '<button class="btn cMore" type="button" data-more="1" data-no-ad-refresh>' + esc(t('+1 helper')) + ' <span class="chip">' + esc(TycoonShop.price(nx)) + '</span></button>' : '';
        var quick = !r.done && !r.can && r.vis && av;
        h += '<div class="cPad"><div class="cTop"><b>' + esc(r.name) + '</b><span class="cLv">' + pic(esc(lvTxt)) + '</span>' +
          (r.done ? '<span class="cMax">' + esc(t('MAX')) + '</span>' + extra : '<button class="btn cBuy' + (r.can ? ' can' : '') + (quick ? ' quick' : '') + '" type="button" data-buy="' + r.pad + '"' + ((r.can || quick) && r.vis ? '' : ' disabled') + ' data-no-ad-refresh>' + esc(isHire ? t('Hire') : r.lv || r.pad !== 'coffee' ? t('Upgrade') : t('Build')) + ' · ' + esc(r.cost) + '</button>') + '</div>' + (r.does ? '<small class="cDs">' + esc(r.does) + '</small>' : '');
        key.push(r.pad, r.lv, r.can, r.vis, r.cost, r.max, free);
        r.helpers.forEach(function (i) {
          var hh = core.H[i], st = core.helperStatus(hh), ro = ROLE[hh.role === 'op' ? hh.st0 : hh.role] || ROLE.carry, slack = !!BUB[st] && st !== 'break';
          h += '<div class="cHelp' + (slack ? ' slack' : '') + '"><span class="cIco">' + pic(ro[0]) + '</span><span>' + esc(t(ro[1])) + ' #' + (hh.n + 1) + '</span><span class="cSt">' + pic(BUB[st] || '') + ' ' + esc(t(STAT[st] || 'Walking')) + '</span></div>';
          key.push(i, st);
        });
        h += '</div>';
      });
      parts.push(h + '</div>');
    }
    var sl = core.slackers().length;
    key.push(sl, crewLv());
    // what is selling: each wood's part of the last minute's sales, newest wood first
    var ws = core.woodShare();
    ws.forEach(function (w) { key.push(w.sp, Math.round(w.share * 20)); });
    var k = key.join('|');
    if (k === crewKey) return; crewKey = k;
    var wb = '', wl = '';
    ws.forEach(function (w) {
      var sp = D.SPECIES[w.sp], pc = Math.round(w.share * 100);
      wb += '<i style="width:' + (w.share * 100).toFixed(1) + '%;background:' + sp.plank + '"></i>';
      if (pc >= 1) wl += '<span><i style="background:' + sp.plank + '"></i>' + esc(t(sp.name)) + ' ' + pc + '%</span>';
    });
    $('woodBox').hidden = !ws.length;
    if (ws.length) { $('woodBar').innerHTML = wb; $('woodKey').innerHTML = wl; }
    $('crewTip').textContent = sl ? t('{n} slacking! Walk next to them to wake them up.', { n: sl }) : t('Everyone is working. Hire more helpers on the yellow pads, or here.');
    $('crewTip').classList.toggle('alert', sl > 0);
    var body = parts.join('') || '<p class="note">' + esc(t('No helpers yet. Hire your first lumberjack on a yellow pad.')) + '</p>';
    if (!crewM.patch(body)) crewM.redraw(function () { $('crewBody').innerHTML = body; });
  }
  function crewLv() { return core.padLv('crew') + ',' + core.padLv('bags'); }
  function openCrew() { A.init(); A.ui(); $('crBadges').hidden = !core.badges.open(); crewKey = ''; $('crew').hidden = false; renderCrew(); keys = {}; }
  function closeCrew() { $('crew').hidden = true; }
  $('bCrew').addEventListener('click', openCrew);
  $('crClose').addEventListener('click', closeCrew);
  $('crewBody').addEventListener('click', function (e) {
    if (e.target.closest('[data-more]')) { openShop('crew'); return; }
    var b = e.target.closest('[data-buy]'); if (!b || b.disabled) return;
    var id = b.dataset.buy;
    if (core.buyPad(id)) { crewKey = ''; renderCrew(); return; }
    A.ui();
    // not enough cash: buy the difference from the shop, then hire / build it straight away
    var short = core.padLeft(id) - S().cash;
    if (short > 0 && shopAvail()) quickBuy(id, short);
  });

  // ---------------------------------------------------------------- today's jobs: the card (what is on it is ../tycoon-jobs.js)
  var jobM = T.menu($('jobs')), jobB = T.menu($('jbBody'));
  function drawJobs(live) { if (live && (jobM.held() || jobB.patch(core.jobs.card()))) return; jobB.redraw(function () { $('jbBody').innerHTML = core.jobs.card(); }); TycoonJobs.wire($('jbBody'), core.jobs, function () { toast('⚡ ' + esc(t('2x sales boost on!')), true); A.milestone(); save(); drawJobs(); $('jbClose').focus(); }); }
  function openJobs() { A.init(); A.ui(); drawJobs(); $('jobs').hidden = false; keys = {}; $('jbClose').focus(); }
  function closeJobs() { $('jobs').hidden = true; $('jbClose').blur(); }
  $('jbClose').addEventListener('click', closeJobs);
  $('sJobs').addEventListener('click', function () { closeSettings(); openJobs(); });

  // ---------------------------------------------------------------- the camp badges (badges.js): the nearest first when it opens, and in that order until it is closed
  var bgM = T.menu($('badges')), bgB = T.menu($('bgBody')), bgOrder = [];
  function shortN(n) { return n < 1e4 ? String(Math.floor(n)) : T.fmt(n); }
  function tier(l) { return l < 1 ? 0 : l < 3 ? 1 : l < 6 ? 2 : l < 10 ? 3 : l < 15 ? 4 : 5; }
  function drawBadges(live) {
    if (live && bgM.held()) return;
    var by = {}; core.badges.list().forEach(function (x) { by[x.b.id] = x; });
    if (!live) bgOrder = Object.keys(by).sort(function (a, b) { return by[b].k - by[a].k; });
    $('bgTop').textContent = t('Every new level pays cash and 1% more on every sale, for good. All your badges: +{p}% now', { p: core.badges.total() });
    var h = bgOrder.map(function (id) {
      var x = by[id], end = x.to > 1e8;
      return '<div class="bdg l' + tier(x.lv) + '"><i aria-hidden="true">' + pic(x.b.ico) + '</i><div><div class="bdgT"><b>' + esc(t(x.b.name)) + '</b><span>' + (x.lv ? esc(t('Lv {n}', { n: x.lv })) : '') + '</span></div>' +
        '<div class="bdgB"><em style="width:' + Math.round((end ? 1 : x.k) * 100) + '%"></em></div><small><span>' + esc(t(x.b.text)) + '</span><b>' + esc(end ? '✓ ' + shortN(x.n) : shortN(x.n) + '/' + shortN(x.to)) + '</b></small></div></div>';
    }).join('');
    if (!live || !bgB.patch(h)) bgB.redraw(function () { $('bgBody').innerHTML = h; });
  }
  function openBadges() { A.init(); A.ui(); closeCrew(); drawBadges(); $('badges').hidden = false; $('badges').scrollTop = 0; keys = {}; $('bgClose').focus(); }
  function closeBadges() { $('badges').hidden = true; $('bgClose').blur(); }
  $('bgClose').addEventListener('click', closeBadges); $('crBadges').addEventListener('click', openBadges);
  $('sBadges').addEventListener('click', function () { closeSettings(); openBadges(); });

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
  // INSTANT BUY. Standing on a pad you can't afford yet (or tapping one in the Crew panel), while the shop is open to
  // you: one "Buy now" button with the price of the smallest cash pack that covers the difference. It buys the pack,
  // and the pad is finished straight away (unless you already finished it by standing on it meanwhile).
  function quickBuy(id, short) {
    if (!window.TycoonShop || !TycoonShop.quickBuy) return false;
    var lv = core.padLv(id), p = core.PAD[id];
    return TycoonShop.quickBuy(function () { return core.padLeft(id) - S().cash; }, padTitle(p), function () {
      if (core.padLv(id) !== lv || !core.padVisible(p)) return;
      if (core.buyPad(id)) { crewKey = ''; save(); }
    });
  }
  var quickPad = '', quickShort = 0;
  $('buyNow').addEventListener('click', function () { if (quickPad && quickShort > 0) quickBuy(quickPad, quickShort); });
  var shopKey = '';
  function updateShopBits() {
    var s = S(), av = shopAvail(), pad = core.padAt(), short = pad && s.p.padT > 0.5 ? core.padLeft(pad.id) - s.cash : 0;
    var offer = av && short > 0 && window.TycoonShop && TycoonShop.quickOffer ? TycoonShop.quickOffer(short) : null;
    quickPad = offer ? pad.id : ''; quickShort = short;
    var key = [av, short > 0, offer ? offer.price : '', pad ? pad.id : '', lang()].join('|');
    if (key === shopKey) return; shopKey = key;
    $('bCashPlus').hidden = !av;
    $('buyNow').hidden = !offer; $('getCash').hidden = !(av && short > 0 && !offer);
    // the walking hint sits in the same spot: it steps aside while one of these is up
    $('keys').classList.toggle('off', !($('buyNow').hidden && $('getCash').hidden && $('padBtn').hidden)); hudN = 0;
    if (offer) $('buyNowP').textContent = offer.price;
  }
  // THE PAD'S BUTTON (core.putIn). It shows as you stop on a pad: "Buy" when you can pay, else "Put in" with how much of the price
  // that is and what is left after it. Nothing goes in without it, bar small change (core.small), which needs no button.
  // E does the same; a tap counts when the finger comes up where it went down, so a drag that starts on it still walks
  // Just bought here, and the next level is more than you have: the button rests until you step off. It used to turn into "Put in all
  // your cash" under the finger that had just bought, and a second press put it all into a level far too dear (3% of it)
  var padKey = '', padOn = '', stoodOn = '', stoodLv = 0, tap = null, tapT = -1e9;
  function rests(p) {
    var lv = p ? (S().pads[p.id] || { lv: 0 }).lv : 0; if (!p || p.id !== stoodOn) { stoodOn = p ? p.id : ''; stoodLv = lv; }
    return !!p && lv > stoodLv && S().cash < core.padLeft(p.id);
  }
  function act() {
    if (padOn === 'run') { if (core.river.start()) buzz(15); return; }
    if (rests(core.padAt())) { A.deny(); return; }
    var v = core.putIn(); if (v > 0) { buzz(15); S().tips |= 16; } else if (core.padAt() && !core.pouring()) A.deny();
  }
  function updateAct() {
    updatePicks();
    var s = S(), p = core.padAt(), on = p && isFinite(core.padLeft(p.id)) && !core.small(p.id) && s.cash >= 1 && !rests(p) && (padOn === p.id || s.p.padT > 0.08) ? p.id : '';
    if (!p && core.river.atRun() && core.river.canRun() && (padOn === 'run' || !s.p.moving)) on = 'run'; padOn = on;
    if (on === 'run') {   // the bell over the river: the same button, the same key
      var rk = 'run|' + lang() + money(core.cashFor(D.FAR.run.sec)); if (rk === padKey) return; padKey = rk; var rb = $('padBtn'); if (rb.hidden) { rb.hidden = false; hudN = 0; $('keys').classList.add('off'); }
      rb.classList.remove('short'); $('pbT').textContent = t('Ring the bell'); $('pbS').hidden = false; $('pbS').textContent = t('Catch the logs: up to {m}', { m: money(core.cashFor(D.FAR.run.sec)) }); return;
    }
    var left = on ? core.padLeft(on) : 0, can = s.cash >= left, inP = on && !can ? Math.floor(s.cash / core.padCost(on) * 100) : 0;
    var key = !on ? '' : [on, can, money(can ? left : s.cash), inP, can ? '' : money(left - s.cash), lang()].join('|');
    if (key === padKey) return; padKey = key;
    var b = $('padBtn'); if (b.hidden !== !on) { b.hidden = !on; hudN = 0; $('keys').classList.toggle('off', !!on || !$('buyNow').hidden || !$('getCash').hidden); } if (!on) return;
    b.classList.toggle('short', !can);
    $('pbT').textContent = can ? t('Buy · {m}', { m: money(left) }) : t('Put in {m} ({p}%)', { m: money(s.cash), p: inP < 1 ? '<1' : inP });
    $('pbS').hidden = can; $('pbS').textContent = can ? '' : t('All your cash. Then {m} to go', { m: money(left - s.cash) });
  }
  // after a day away: one button for all the small upgrades together (core.smallUps), once five or more wait and nothing else has the place
  var smallT = 0, smallKey = '';
  function updateSmall() {
    var b = $('smallBtn'), free = started && S().tut >= TUT.length && !overlayOpen() && !core.padAt() && $('padBtn').hidden && ($('picks').hidden || innerHeight >= 600) && $('runBox').hidden;
    if (free && !b.hidden && performance.now() - smallT < 500) return; smallT = performance.now();
    var u = free ? core.smallUps() : { n: 0 }, on = u.n >= 5, key = on ? u.n + '|' + money(u.c) + lang() : '';
    if (key === smallKey) return; smallKey = key; if (b.hidden !== !on) { b.hidden = !on; hudN = 0; $('keys').classList.toggle('off', on || !$('padBtn').hidden || !$('buyNow').hidden || !$('getCash').hidden); } if (!on) return;
    $('smT').textContent = t('Buy {n} small upgrades', { n: u.n }); $('smS').textContent = money(u.c);
  }
  function buySmall() {
    if ($('smallBtn').hidden) return; var u = core.smallUps(true); smallKey = '?'; smallT = 0;
    if (u.n) { toast('⬆️ ' + esc(t('{n} upgrades bought!', { n: u.n })), true); A.milestone(); buzz(15); save(); }
  }
  function tappable(b, fn) {
    b.addEventListener('click', function () { if (performance.now() - tapT > 700) { fn(); b.blur(); } });
    b.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse') { tap = { id: e.pointerId, x: e.clientX, y: e.clientY }; tapT = performance.now(); try { b.setPointerCapture(e.pointerId); } catch (er) {} } });
    b.addEventListener('pointermove', function (e) { if (tap && e.pointerId === tap.id && !stick && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) > 14) { tap = null; pressDown(e); } });
    b.addEventListener('pointerup', function (e) { if (tap && e.pointerId === tap.id) { tapT = performance.now(); if (Math.hypot(e.clientX - tap.x, e.clientY - tap.y) <= 24) fn(); tap = null; } });
    b.addEventListener('pointercancel', function () { tap = null; });
  }
  tappable($('padBtn'), act); tappable($('smallBtn'), buySmall);
  // TWO OR THREE THINGS TO CHOOSE FROM, in the same place, with the keys 1, 2 and 3: a seed when you stand at an empty plot over the
  // river, or which shop gets the next big order (only for a moment, and doing nothing is fine: core.orderPick). Never while a
  // pad's button is there or a log run is on.
  var pickFn = [], pickKey = '', pickFor = '', pickedAt = -1e9;
  [0, 1, 2].forEach(function (i) { tappable($('pk' + i), function () { pick(i); }); });
  function pick(i) { if (!$('picks').hidden && pickFn[i]) { pickFn[i](); buzz(15); A.ui(); updatePicks(); } }
  function mins(sec) { return t('{n} min', { n: Math.ceil(sec / 60) }); }
  function cap1(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  // what an order asks for, in a few words
  function asks(o) { return o.k === 'furn' ? t('{n} chairs', { n: o.n }) : o.k === 'plank' ? t('{n} planks', { n: o.n }) : o.secs ? t('{n} pieces in {t}', { n: o.n, t: T.time(o.secs) }) : t('{n} of anything', { n: o.n }); }
  function updatePicks() {
    var V = core.river, i = V.at(), o = core.orderPick(), run = V.running(), head = '', list = [], left = 0, was = pickFor;
    if (!started || overlayOpen() || run || core.padAt() && padOn) pickFor = '';
    else if (i >= 0 && (was === 'seed' + i || !S().p.moving)) {
      pickFor = 'seed' + i; head = t('Plant a giant tree. Which seed?');
      list = D.FAR.seeds.map(function (q, k) { var n = V.next(k), seen = V.seen(k); return [t(q.name), mins(q.min * 60) + ' · +' + money(V.pay(k)), n === 1 ? t('A new kind!') : t('Kinds: {a}/{b}', { a: seen, b: D.FAR.kinds }), function () { V.plant(i, k); }]; });
    } else if (o && S().tut >= TUT.length) {
      pickFor = 'order'; head = t('Who is next? The more you help a shop, the more it pays'); left = o.left / D.ORDER.pick;
      list = [o.a, o.b].map(function (q, k) { return [D.ORDER.ico[q.w] + ' ' + cap1(t(D.ORDER.who[q.w])), asks(q), '+' + money(core.orderPay(q)) + (q.secs ? ' (' + t('late: {m}', { m: money(core.orderPay({ w: q.w, pay: q.late })) }) + ')' : ''), function () { pickedAt = performance.now(); core.orderChoose(k === 1); }]; });
    } else pickFor = '';
    var key = pickFor ? lang() + head + list.map(function (q) { return q.slice(0, 3).join(); }).join('|') : '', box = $('picks');
    if (box.hidden !== !pickFor) { box.hidden = !pickFor; document.body.classList.toggle('pks', !!pickFor); hudN = 0; $('keys').classList.toggle('off', !!pickFor || !$('padBtn').hidden || !$('buyNow').hidden || !$('getCash').hidden); }
    $('pkI').style.transform = 'scaleX(' + left.toFixed(3) + ')'; pickFn = list.map(function (q) { return q[3]; });
    if (key !== pickKey) {
      pickKey = key; if (key) { $('pkT').textContent = head; [0, 1, 2].forEach(function (n) { var b = $('pk' + n), q = list[n]; b.hidden = !q; if (q) { b.children[1].innerHTML = pic(esc(q[0])); b.children[2].textContent = q[1]; b.children[3].textContent = q[2]; } }); hudN = 0; }
    }
    // a log run: how many you caught, and what is new this time
    var rk = run ? run.got + '/' + run.of + lang() : ''; if (rk !== runKey) { runKey = rk; $('runBox').hidden = !run; hudN = 0; if (run) { $('rbT').innerHTML = pic('🪵 ') + run.got + ' / ' + run.of; $('rbS').textContent = runName(run.lv); } }
  }
  var runKey = '';
  // what comes down the river this time; 'New:' only the first time
  function runName(lv) { var L = core.river.twist(lv), s = t(L.name); return lv > L.from ? cap1(s.replace(/^(New|Nuevo): /, '')) : s; }
  // on a phone held upright the goal sits at the bottom too, and wraps to two lines on long goals: keep the buttons above it
  // (measured four times a second, and at once when a button or the goal changes: on every frame it made the phone lay the whole page out again)
  var ACT = ['padBtn', 'smallBtn', 'buyNow', 'getCash', 'picks', 'runBox'], boxT = 0, boxK = '';
  function placeBuy() {
    var b = $('padBtn').hidden && $('smallBtn').hidden && $('buyNow').hidden && $('getCash').hidden && $('picks').hidden && $('runBox').hidden ? null : $('act');
    if (!b) return;
    var g = $('goal').getBoundingClientRect(), r = b.getBoundingClientRect(), up = '';
    if (!$('goal').hidden && getComputedStyle($('goal')).visibility !== 'hidden' && g.height && g.left < r.right && g.right > r.left && g.top > innerHeight / 2) up = Math.round(innerHeight - g.top + 10) + 'px';
    if (b.style.bottom !== up) b.style.bottom = up;
  }
  document.addEventListener('tycoon:shopstate', function () { shopKey = ''; crewKey = ''; });

  // ---------------------------------------------------------------- the top-left: cash, income, boosts
  // (the number rolls to its new value instead of jumping, quicker the further it has to go)
  var cashKey = '', boostKey = '', cashShown = S().cash, chipKey = '';
  function updateCash(dt) {
    var s = S(), gap = s.cash - cashShown;
    if (Math.abs(gap) < Math.max(0.5, Math.abs(s.cash) * 0.002)) cashShown = s.cash; else cashShown += gap * Math.min(1, (dt || 0.016) * 9);
    var c = money(cashShown);
    if (c !== cashKey) { cashKey = c; $('cash').textContent = c; }
    // the Legacy button under your cash: how far the first one is, then what a new camp would add, pulsing once that
    // is at least double or the game says it is time; with nothing to gain yet it opens the upgrades
    var lg = core.legacyGain(), lb = core.legacyBoost(), on = W.legacyOn(), now = lb >= 1 || core.campTime(), ck = [on, lg, now, Math.round(lb * 20), s.legacy, Math.floor(s.run / D.LEGACY.unit * 100), lang()].join('|');
    if (ck !== chipKey) {
      chipKey = ck; var ch = $('lgChip'); ch.hidden = !on;
      if (on) {
        ch.classList.toggle('ready', now); ch.classList.toggle('some', lg >= 1);
        $('lgChipT').textContent = lg >= 1 ? t('New camp: ×{x}', { x: mult(1 + lb) }) : s.legacy > 0 ? t('Legacy {n}', { n: T.fmt(s.legacy) }) : t('Legacy {p}%', { p: Math.min(99, Math.floor(s.run / D.LEGACY.unit * 100)) });
      }
    }
    var inc = t('{m}/s', { m: money(core.income()) });
    if ($('inc').textContent !== inc) $('inc').textContent = inc;
    var bk = [], b; for (b in s.boosts) bk.push(b + ':' + Math.ceil(s.boosts[b].t));
    var key = bk.join(',') + lang();
    if (key !== boostKey) {
      boostKey = key; var h = '';
      // one chip: the boosts multiply together, so show the total and the time the first one has left
      var m = 1, tl = Infinity; for (b in s.boosts) { m *= s.boosts[b].mult; tl = Math.min(tl, s.boosts[b].t); }
      if (m > 1) h = '<div class="bchip">' + pic('⚡ ') + esc(t('{x}x sales', { x: Math.round(m * 10) / 10 })) + ' · ' + esc(T.time(tl)) + '</div>';
      $('boosts').innerHTML = h;
    }
  }

  // ---------------------------------------------------------------- events from the economy
  var news = [];   // things to say once nothing covers the camp (the title, the welcome-back card)
  var sellAcc = 0, sellT = 0, fullFlash = 0, hallT = 0;
  function handle(e) {
    W.handle(e);
    var p;
    switch (e.e) {
      case 'sell': sellAcc += e.v; break;
      case 'bank':
        coinShower(e.v, true);
        var hp = W.headPos(); if (e.by === 'you') float('+' + money(e.v), hp.x, hp.y + 0.6, hp.z, 'money big');
        else float('+' + money(e.v), D.MARKET.cash[0] + 1.1, 1.6, D.MARKET.cash[1], 'money');
        break;
      case 'unlock':
        p = core.PAD[e.pad];
        if (p.kind === 'area') {
          // which wood grows there, and how much more it is worth than your best so far
          var aw = areaWood(p.area);
          banner(t('{a} is open!', { a: t(core.AREA[p.area].name) }), aw ? woodLine(aw) : '');
        }
        else if (p.kind === 'jack') toast(esc(t('A lumberjack joined your camp!')), true);
        else if (p.kind === 'carry') toast(esc(t('A carrier joined your camp!')), true);
        else if (p.kind === 'cashier') toast(esc(t('A cashier joined your camp!')), true);
        else if (p.kind === 'op') toast(esc(t(p.st === 'saw' ? 'A sawyer joined your camp: the sawmill runs faster!' : 'A carpenter joined your camp: the workshop runs faster!')), true);
        else if (p.kind === 'fork') toast(esc(t('A forklift driver joined your camp!')), true);
        else if (p.kind === 'boss') toast(esc(t('A foreman joined your camp: no more slacking!')), true);
        else if (p.kind === 'wood') banner(t('New wood: {w}!', { w: t(D.SPECIES[p.id].name) }), woodLine(p.id));
        else if (p.kind === 'lodge') banner(lodgeLine(e.lv), t('Every sale pays {p}% more now, for good', { p: Math.round(D.LODGE.per * 100 * e.lv) }));
        // (the card to choose with opens a moment later, if you are still standing there)
        else if (p.kind === 'hall') { hallT = 1.1; toast(esc(t(e.lv === 1 ? "The Makers' House stands!" : "The Makers' House has a new floor!")), true); }
        else if (p.kind === 'bridge') banner(t('The bridge is open!'), t('Cross the river and plant a giant tree. It grows even while you are away'), '', 5);
        else if (p.kind === 'logrun') banner(t('The log run is ready!'), t('Ring the bell, then catch the logs from the bridge'), '', 5);
        else if (LADDER[p.kind] && e.lv === 1) toast(esc(t(LADDER[p.kind])), true);
        else if (p.kind === 'coffee' && e.lv === 1) toast(esc(t('Coffee stand open: helpers take proper breaks now')), true);
        else if ((p.max || 1) > 1) { float(t('Level {l}!', { l: e.lv }), p.x, 1.4, p.z, 'wake'); if (e.lv >= core.padMax(p.id)) toast(esc(t('{n}: all the way up!', { n: padName(p) })), true); }
        else toast(esc(t('{n}: done!', { n: padName(p) })), true);
        buzz(40); save();
        break;
      case 'fell':
        if (e.by < 0) { buzz(15); var ft = D.TREES[e.tree]; float(t('TIMBER!'), ft.x, W.treeTop(e.tree) * 0.8, ft.z, 'timber'); }
        break;
      case 'full': A.full(); fullFlash = 1.2; break;
      case 'boost': if (e.id !== 'paid2x' && e.id !== 'ad' && e.id !== 'job') toast(esc(t('2x sales boost on!')), true); shopKey = ''; break;   // the shop, the ads and today's jobs say it themselves
      case 'slack':
        var sh = core.H[e.h]; if (!sh) break;
        var near = Math.hypot(sh.x - S().p.x, sh.z - S().p.z) < 12;
        if (e.mode === 'nap' && near) A.snore();
        if (e.mode !== 'break' && !(S().tips & 1)) { S().tips |= 1; toast(esc(t('A helper is slacking! Walk next to them to wake them up.')), true); }
        break;
      case 'wake':
        var wh = core.H[e.h]; if (!wh) break;
        float(t('Back to work!'), wh.x, wh.role === 'fork' ? 3.0 : 2.4, wh.z, 'wake');
        if (e.by === 'you') { A.wake(); buzz(30); }
        else if (Math.hypot(wh.x - S().p.x, wh.z - S().p.z) < 12) A.wake();
        break;
      case 'grant': if (e.cash > 0) { coinShower(e.cash); float('+' + money(e.cash), W.headPos().x, W.headPos().y + 0.6, W.headPos().z, 'money big'); } break;
      case 'order':
        toast('📦 ' + esc(t(e.late ? 'Order for {w} done, a bit late: +{m}' : 'Order for {w} done: +{m}', { w: t(D.ORDER.who[e.w]), m: money(e.pay) })), true); A.milestone(); buzz(40);
        if (e.sign) toast(D.ORDER.ico[e.w] + ' ' + esc(t(e.sign === 1 ? '{w} put up a sign for you by the bridge!' : '{w} made your sign by the bridge even better!', { w: cap1(t(D.ORDER.who[e.w])) })), true);
        save();
        break;
      case 'job':
        if (e.first) { toast('📋 ' + esc(TycoonJobs.says(e, core.jobs)[0]), true); break; }
        toast('✓ ' + esc(e.title), true); TycoonJobs.says(e, core.jobs).forEach(function (s) { toast(esc(s)); });
        A.milestone(); buzz(40); save();
        break;
      // the camp badges (badges.js): the first one, and several at once, get the banner; after that a line under the box
      case 'badge': {
        var bd = D.BADGES.filter(function (b) { return b.id === e.id; })[0];
        news.push(function () {
          if (e.n > 1) banner(t('{n} badge levels!', { n: e.n }), '+' + money(e.cash) + ' · ' + t('Every sale pays {p}% more, for good', { p: e.n }), '', 5);
          else if (core.badges.total() === 1) banner(t('Your first camp badge!'), t('{b}: every sale pays 1% more. All badges are in the crew panel', { b: t(bd.name) }), '', 5);
          else toast(bd.ico + ' ' + esc(t('Badge {b}, level {n}: +{m} and 1% more on every sale', { b: t(bd.name), n: e.lv, m: money(e.cash) })), true);
        });
        A.milestone(); buzz(40); save(); break;
      }
      case 'legacy': cashShown = S().cash; chipKey = ''; break;
      // the treehouse (house.js)
      case 'houseNew': news.push(function () { banner(t('Build a treehouse!'), t('By the old maple in the Autumn Hills. Every piece is a different job'), '', 5); }); break;
      case 'houseDay': news.push(function () { if (e.first) banner(t('Make your treehouse over!'), t('A piece a day, in any color you like. Each hangs a lantern in the tree'), '', 5); else toast('🏠 ' + esc(t(e.over ? 'Treehouse pieces to make over: {n}' : 'New treehouse pieces to build: {n}', { n: core.house.left() })), true); }); break;
      case 'dip': float(t(e.name), e.x, 1.6, e.z, 'wake'); buzz(20); break;
      // what you brought is no use for this piece: what it takes, and where the things in your arms go instead
      case 'houseNo': {
        var arm = S().p.stack[S().p.stack.length - 1];
        if (!started || overlayOpen()) { news.push(function () { handle(e); }); break; }
        toast('🏠 ' + esc(e.job === 'wood' ? t('This piece takes {w}', { w: t(D.SPECIES[e.sp].name.toLowerCase() + ' logs') }) : t(e.job === 'log' ? 'This piece takes logs' : e.job === 'plank' ? 'This piece takes planks' : 'This piece takes chairs')) + '<br><small>' + esc(t(!arm || arm[0] === 'log' ? 'Take these logs to the sawmill' : arm[0] === 'plank' ? 'Take these planks to the workshop, or to Serve' : 'Take these chairs to Serve')) + '</small>', true);
        break;
      }
      // the river boat (boat.js)
      case 'boatNew': news.push(function () { banner(t('A boat on the river!'), t('It waits at the landing in the Autumn Hills. Fill it and it brings your camp a present'), '', 5); }); break;
      case 'boatMore': news.push(function () { banner(t('The boat trades now!'), t('Every load brings a chest of cash and a flag. All {n} flags: every sale pays {p}% more, for good', { n: D.ORDER.who.length, p: Math.round(D.BOAT.more.per * 100) }), '', 5.5); }); break;
      case 'boatNo':
        if (!started || overlayOpen()) { news.push(function () { handle(e); }); break; }
        toast('⛵ ' + esc(t('The boat takes {w}', { w: e.wish.filter(function (w) { return w.got < w.of; }).map(thing).join(' + ') }))); A.deny(); break;
      case 'boatOff': toast('⛵ ' + esc(t(core.boat.more() ? 'All aboard! It comes back with a chest from {w}' : 'All aboard! It comes back with a present from {w}', { w: t(e.who) })), true); buzz(40); save(); break;
      case 'boatIn': news.push(function () { toast('🎁 ' + esc(t(core.boat.more() ? 'The boat is back with a chest from {w}!' : 'The boat is back with a present from {w}!', { w: t(e.who) })), true); }); save(); break;
      case 'chest':
        banner(e.all ? t('All {n} flags are up!', { n: e.of }) : t('A chest from {w}', { w: t(e.who) }), '+' + money(e.cash) + ' · ' + (e.all ? t('Every sale pays {p}% more, for good', { p: Math.round(D.BOAT.more.per * 100) }) : t('Flags: {a} of {b}', { a: e.flags, b: e.of })), '', e.all ? 6 : 3.5);
        buzz(60); save(); break;
      case 'gift':
        banner(t('Your present: {n}', { n: t(e.name) }), t(e.all ? 'That was the last one! With all your presents, every sale pays {p}% more, for good' : 'Go and see it! With your presents, every sale pays {p}% more, for good', { p: Math.round((core.boat.mult() - 1) * 100) }), '', e.all ? 6 : 4);
        buzz(60); save(); break;
      case 'tap': buzz(10); break;
      // over the river (river.js)
      case 'ghit': buzz(15); break;
      case 'giant': {
        var gt = D.FAR.plots[e.i], nm = t(D.FAR.trees[e.look]); float(t('TIMBER!'), gt[0], 5, gt[1], 'timber'); buzz(60);
        if (e.fresh) banner(t('New: {n}!', { n: nm }), e.seen >= core.river.all ? t('That was the last one: you have seen all {n} giant trees!', { n: e.seen }) : t('You have seen {a} of {b} giant trees', { a: e.seen, b: core.river.all }), '', 3.5); else toast('🌳 ' + esc(nm + ': +' + money(e.pay)));
        save(); break;
      }
      case 'run': toast('🪵 ' + esc(runName(e.lv)), true); break;
      case 'catch': if (e.k !== 'log') float(e.k === 'gold' ? '+3' : '-2', e.x, 1.2, e.z, e.k === 'gold' ? 'money' : 'wake'); buzz(12); break;
      case 'runEnd':
        toast('🪵 ' + esc(t('Log run: {a} of {b} caught, +{m}', { a: e.got, b: e.of, m: money(e.pay) })), true); buzz(40);
        if (e.fresh) toast(esc(t('Well done! Next time something new comes down the river')), true); else if (!e.good) toast(esc(t('Stand on the ring that lights up')));
        save(); break;
      case 'nail': float(e.n + '/' + e.of, e.x, 1.6, e.z, 'wake'); break;
      case 'house':
        if (e.over) banner(e.all ? t('The old maple is in bloom!') : t('{n}: made over!', { n: t(e.name) }), '+' + money(e.cash) + ' · ' + t('Every sale pays {p}% more now, for good', { p: Math.round((core.house.mult() - 1) * 100) }), '', e.all ? 6 : 4);
        else if (e.all) banner(t('The treehouse is finished!'), t('Every sale pays {p}% more now, for good', { p: Math.round((core.house.mult() - 1) * 100) }), '', 5);
        else banner(t('{n}: done!', { n: t(e.name) }), e.part === 'zip' ? t('Stand at the foot of the ladder and hold on!') : t('Every sale pays {p}% more now, for good', { p: Math.round((core.house.mult() - 1) * 100) }));
        buzz(60); save(); break;
      case 'hand': float('+' + money(e.v), W.headPos().x, W.headPos().y + 0.3, W.headPos().z, 'money small'); break;   // your own work
      case 'served':
        // a sale you made yourself: what it paid, over the customer
        if (e.by === -1 && e.v > 0) float('+' + money(e.v), e.x, 2.3, e.z, 'money small');
        break;
      case 'lup': A.milestone(); buzz(30); save(); break;
      // you stopped on the star by the Legacy tree, or at the door of the Makers' House
      case 'star': if (started && !overlayOpen()) openLegacy(); break;
      case 'door': if (started && !overlayOpen()) openHall(); break;
      case 'hall': { var mk = MK[e.id]; banner(t('The {n} moved in!', { n: t(mk.name) }), t(mk.desc, { v: Math.round(mk.per * 100) })); buzz(40); save(); break; }
    }
  }
  // what a level of the later ladders does, said once, with the first
  var LADDER = { nursery: 'Tree nursery: every level, trees grow back faster', kiln: 'Drying kiln: every level, everything sells for more', carve: 'Carving bench: every level, furniture sells for more' };
  // "Oak sells for 5x Pine": a new wood next to the best one you had
  function woodLine(sp) {
    var i = D.WOODS.indexOf(sp), prev = D.WOODS[i - 1]; if (!prev) return '';
    return t('{w} sells for {x}x {o}', { w: t(D.SPECIES[sp].name), x: Math.round(D.SPECIES[sp].v / D.SPECIES[prev].v), o: t(D.SPECIES[prev].name).toLowerCase() });
  }
  // (your own sales pop their price over the customer; the cashier's just pile up as bills until they are banked)
  function flushSells(dt) { sellT -= dt; sellAcc = 0; }

  // ---------------------------------------------------------------- the loop
  var tick = T.stepper(1 / 30, function (dt) { core.step(dt, inp); }, 240);
  var last = performance.now(), saveT = 0, cardT = 0, clock = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    var real = Math.min(0.25, (now - last) / 1000); last = now;
    if (document.hidden || T.stale) return;
    if (adPlaying) { W.render(); return; }   // paused while a rewarded ad plays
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
    updateCash(real); updateGoal(); updateLabels(); updateShopBits(); updateAct(); updateSmall(); if (--boxT <= 0 || boxK !== (boxK = ACT.map(function (id) { return $(id).hidden ? 0 : 1; }).join('') + goalKey)) { boxT = 15; placeBuy(); placeHint(); placeBox(); }
    if (started && !overlayOpen() && $('banner').hidden) {
      if (news.length) news.shift()();
      else if (core.tellServe()) banner(t('Customers are waiting!'), t('Stand at the counter to serve them. Later on a cashier can do it'), '', 5);
      else if (core.tellCamp()) { banner(t('Time for a new camp!'), t('Purple button under your cash: start fresh, and everything sells for {x}x', { x: mult(1 + core.legacyBoost()) }), 'violet', 6); A.milestone(); save(); }
    }
    if (hallT > 0) { hallT -= real; if (S().p.moving) hallT = 0; else if (hallT <= 0 && !overlayOpen()) openHall(); }
    // once a second the open card is brought up to date (the crew and the Legacy card look after themselves, updateCrewBits)
    cardT += real; if (cardT > 1) { cardT = 0; if (!$('jobs').hidden) drawJobs(true); if (!$('badges').hidden) drawBadges(true); if (!$('hall').hidden) drawHall(true); }
    saveT += real; if (saveT > 5) { saveT = 0; save(); }
    if (DEV) devTick();
  }

  // ---------------------------------------------------------------- title, welcome back, Legacy
  // (auto: a player who is back goes straight to the camp, without the start card. The sound waits for the first tap or key)
  function startGame(auto) {
    if (started) return; started = true;
    if (auto !== true) A.init(); A.setSfx(S().set.sfx); A.setMusic(S().set.mus);
    $('title').hidden = true;
    if (firstVisit || S().tut < 2) $('keys').hidden = false;
    // a camp from before pads had a button: say once what has changed
    if (!firstVisit && S().stats.pads > 0 && !(S().tips & 16)) news.push(function () { S().tips |= 16; banner(t('New: pads wait for you'), t(onTouch() ? 'Standing on a pad no longer takes your money. Tap the button when you want to buy. What you already put in is still there' : 'Standing on a pad no longer takes your money. Press E when you want to buy. What you already put in is still there'), '', 8); save(); });
    if (offlineResult && offlineResult.paid > 0) showWelcome(offlineResult);
  }
  $('play').addEventListener('click', function () { startGame(); });
  var welcomeR = null, adPaid = false;
  function welcomeAd() { $('wAd').hidden = adPaid || !(welcomeR && welcomeR.paid > 0 && window.TycoonAds && TycoonAds.ready && TycoonAds.ready('away')); }
  document.addEventListener('tycoon:adstate', welcomeAd);   // the ad can be ready later than the card
  function showWelcome(r) {
    var real = r.real != null ? r.real : r.away, capH = Math.round((r.cap || core.offlineCap()) / 3600);
    welcomeR = r; adPaid = false;
    $('wBody').innerHTML = '<p>' + esc(t('You were away for {t}.', { t: T.time(real) })) + '</p>' +
      '<div class="bigm">+' + esc(money(r.paid)) + '</div>' +
      '<p>' + esc(t('Your helpers kept the camp going at {p}%.', { p: Math.round(r.eff * 100) })) + '</p>' +
      '<p class="note">' + esc(t('Counted: {t} ({h} h max).', { t: T.time(r.away), h: capH })) + '</p>';
    welcomeAd();
    $('welcome').hidden = false; $('wOk').focus();
  }
  $('wAd').addEventListener('click', function () {
    var r = welcomeR; if (!r || adPaid || !window.TycoonAds) return;
    TycoonAds.watch('away', function () {
      if (adPaid) return; adPaid = true;
      core.grant(r.paid * TycoonAds.AWAY, 'ad'); save();
      welcomeAd();
      $('wBody').querySelector('.bigm').textContent = '+' + money(r.paid * (1 + TycoonAds.AWAY));
    });
  });
  $('wOk').addEventListener('click', function () { A.init(); $('welcome').hidden = true; if (offlineResult) coinShower(offlineResult.paid); offlineResult = null; welcomeR = null; welcomeAd(); A.tada(); });
  // THE LEGACY CARD: the offer of a new camp on top (or how far the first one is), the upgrades seeds buy under it.
  // It opens from the button under your cash, or by stopping on the star spot next to the Legacy tree.
  var lgKey = '', lgBox = T.menu($('legacy')), lgM = T.menu($('lgUps'));
  function lupDesc(u) { var lv = core.lup(u.id); return u.id === 'start' ? t(u.desc, { v: money(u.cash[Math.min(u.max - 1, lv)]) }) : t(u.desc); }
  function renderLegacy() {
    if (lgKey && lgBox.held()) return;
    var g = core.legacyGain(), s = S(), lb = core.legacyBoost(), key = [g, s.legacy, s.seeds, lang(), T.sci, Math.floor(s.run / D.LEGACY.unit * 50), Math.floor(s.runT / 60)], h = '';
    D.LUP.forEach(function (u) { key.push(core.lup(u.id)); });
    if (key.join('|') === lgKey) return; lgKey = key.join('|');
    var now = core.legacyMult(), then = 1 + D.LEGACY.per * (s.legacy + g);
    if (g >= 1) {
      h += '<p>' + esc(t('Start a fresh camp and keep what this one taught you: every sale pays more, for good.')) + '</p>' +
        '<div class="bigm">+' + esc(T.fmt(g)) + ' ' + esc(t('Legacy')) + '</div>' +
        '<div class="lgCmp"><span>' + esc(t('Sales now')) + '<b>×' + esc(mult(now)) + '</b></span><i>➜</i><span class="to">' + esc(t('In a new camp')) + '<b>×' + esc(mult(then)) + '</b></span></div>' +
        '<p class="note">' + esc(t('You also get {n} seeds for the upgrades below.', { n: T.fmt(g) })) + '</p>' +
        (lb < 0.5 ? '<p class="note">' + esc(t('Tip: the longer this camp runs, the more Legacy it gives.')) + '</p>' : '');
    } else {
      h += '<p>' + esc(t('Earn {m} in one camp and you can start a new one with Legacy: every sale pays more, for good.', { m: money(D.LEGACY.unit) })) + '</p>' +
        '<div class="lgBar"><i style="width:' + Math.min(100, s.run / D.LEGACY.unit * 100).toFixed(1) + '%"></i></div>' +
        '<p class="note">' + esc(t('{a} of {b} earned in this camp', { a: money(s.run), b: money(D.LEGACY.unit) })) + '</p>';
    }
    if (s.prestiges > 0) h += '<p class="note">' + esc(t('Camp {n}. This camp: {a}. The one before: {b}.', { n: s.prestiges + 1, a: T.time(s.runT), b: T.time(s.lastT) })) + '</p>';
    $('lgBody').innerHTML = h;
    $('lgGoRow').hidden = g < 1 || !$('lgAsk').hidden;
    var u = '<div class="lgHead"><b>' + esc(t('Legacy upgrades')) + '</b><span class="seeds">' + pic('🌱 ') + esc(T.fmt(s.seeds)) + '</span></div>';
    D.LUP.forEach(function (up) {
      var lv = core.lup(up.id), c = core.lupCost(up.id), max = lv >= up.max, can = !max && s.seeds >= c;
      u += '<div class="lgUp"><div class="lgUpT"><b>' + esc(t(up.name)) + '</b><small>' + esc(t('Lv {n}', { n: lv })) + '/' + up.max + '</small><span>' + esc(lupDesc(up)) + '</span></div>' +
        (max ? '<span class="cMax">' + esc(t('MAX')) + '</span>' : '<button class="btn cBuy' + (can ? ' can' : '') + '" type="button" data-lup="' + up.id + '"' + (can ? '' : ' disabled') + ' data-no-ad-refresh>' + pic('🌱 ') + esc(T.fmt(c)) + '</button>') + '</div>';
    });
    u += '<p class="note">' + esc(t('Every Legacy point you earn is also a seed. Spending seeds never lowers your Legacy.')) + '</p>';
    if (!lgM.patch(u)) lgM.redraw(function () { $('lgUps').innerHTML = u; });
  }
  // before a new camp starts: what you get, what you keep and what starts over (on: that question, or back to the card)
  function askCamp(on) {
    ['lgBody', 'lgUps'].forEach(function (id) { $(id).hidden = on; }); $('lgAsk').hidden = !on; $('lgGoRow').hidden = on || core.legacyGain() < 1;
    if (!on) return;
    var s = S(), g = core.legacyGain(), hs = Math.round((core.house.mult() - 1) * 100), bs = Math.round((core.boat.mult() - 1) * 100);
    function list(title, a) { return '<div><b>' + esc(title) + '</b><ul>' + a.filter(Boolean).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>'; }
    $('lgAskBody').innerHTML = '<p class="lgQ">' + esc(t('Start a new camp now?')) + '</p><div class="lgCmp"><span>' + esc(t('Sales now')) + '<b>×' + esc(mult(core.legacyMult())) + '</b></span><i>➜</i><span class="to">' + esc(t('In a new camp')) + '<b>×' + esc(mult(1 + D.LEGACY.per * (s.legacy + g))) + '</b></span></div>' +
      '<p class="note">' + esc(t('It takes about {a} to {b} minutes of play until you sell as much as now. Then you go further.', { a: core.backMins()[0], b: core.backMins()[1] })) + '</p>' +
      '<div class="keep">' + list(t('You keep'), [t('Legacy, seeds and their upgrades'), hs ? t('Your treehouse: +{p}% on every sale', { p: hs }) : '', bs ? t('Your presents from the boat: +{p}% on every sale', { p: bs }) : '', core.badges.total() ? t('Your camp badges: +{p}% on every sale', { p: core.badges.total() }) : '', core.padLv('lodge') ? t('Your Great Lodge: +{p}% on every sale', { p: Math.round((core.lodgeMult() - 1) * 100) }) : '', core.padLv('bridge') ? t(core.padLv('logrun') ? 'The bridge, the giant trees and the log run' : 'The bridge and the giant trees') : '', S().shops.some(function (n) { return n > 0; }) ? t('The signs from the shops you helped') : '', core.jobs.ready() ? t("Today's jobs and boosts") : t('Your boosts'), shopAvail() ? t('What you bought in the shop') : '']) +
      list(t('You start over'), [t('Your cash: {m}', { m: money(s.cash) }), t('Every other pad and building'), t('Every helper and their training'), t('Logs, planks and furniture'), core.padLv('makers') ? t("The Makers' House and who lives in it") : '']) + '</div>' +
      (core.legacyBoost() < 0.5 ? '<p class="note">' + esc(t('Tip: the longer this camp runs, the more Legacy it gives.')) + '</p>' : '');
    $('legacy').scrollTop = 0; $('lgNo').focus();
  }
  function openLegacy() { A.init(); A.ui(); lgKey = ''; renderLegacy(); askCamp(false); $('legacy').hidden = false; keys = {}; }
  $('lgClose').addEventListener('click', function () { $('legacy').hidden = true; });
  $('lgChip').addEventListener('click', openLegacy);
  $('lgUps').addEventListener('click', function (e) {
    var b = e.target.closest('[data-lup]'); if (!b || b.disabled) return;
    if (core.buyLup(b.dataset.lup)) { lgKey = ''; renderLegacy(); chipKey = ''; }
  });
  // A NEW CAMP: the screen blooms white and violet with the points you earned, the old camp is swapped for the new
  // one behind it, then it clears on the fresh meadow with a party; if you can afford an upgrade, the card comes back.
  $('lgGo').addEventListener('click', function () { A.ui(); askCamp(true); });
  $('lgNo').addEventListener('click', function () { A.ui(); if (core.campTime()) { core.stays(true); campHush = true; save(); } askCamp(false); });
  $('lgYes').addEventListener('click', function () {
    var g = core.legacyGain(); if (g < 1 || legacyBusy) return;
    $('legacy').hidden = true; legacyBusy = true; keys = {}; stick = null; mouse = null; $('joy').hidden = true;
    var fx = $('lgFx'); $('lgFxN').textContent = '+' + T.fmt(g); $('lgFxL').textContent = t('Legacy'); fx.hidden = false; fx.classList.remove('go'); void fx.offsetWidth; fx.classList.add('go');
    A.legacy(); buzz(80);
    setTimeout(function () { if (core.doLegacy()) { campT = 0; campHush = false; W.resetPeople(); W.snap(); cashShown = S().cash; goalKey = ''; chipKey = ''; save(); } }, 700);
    setTimeout(function () {
      fx.hidden = true; fx.classList.remove('go'); legacyBusy = false;
      banner(t('A new camp!'), t('Everything sells for {x}x now', { x: mult(core.legacyMult() * (1 + core.LUP.fortune.per * core.lup('fortune'))) }), 'violet');
      var can = D.LUP.some(function (u) { return core.lupCost(u.id) <= S().seeds; });
      if (can) setTimeout(function () { if (!overlayOpen()) openLegacy(); }, 1500);
    }, 2300);
  });

  // THE MAKERS' HOUSE CARD: a floor is ready and one of the makers can move in. Each says what they do and how your camp stands
  // on just that, so there is something to think about. It opens after the floor is paid, or by stopping at the door.
  var MK = {}, MKI = { carver: '🪑', fiddler: '🎻', guard: '🔦', garden: '🌱', clerk: '📋' }, mkPick = '';
  D.MAKERS.forEach(function (m) { MK[m.id] = m; });
  function mkFact(id, f) {
    if (f == null) return '';
    if (id === 'carver') return t('Right now furniture is {p}% of what you sell', { p: Math.round(f * 100) });
    if (id === 'fiddler') return t('Right now you serve {p} of every 100 customers', { p: Math.round(f * 100) });
    if (id === 'guard') return t('Right now you earn {p}% of normal while away', { p: Math.round(f * 100) });
    if (id === 'garden') return t('Right now {a} of your {b} trees are growing back', { a: f[0], b: f[1] });
    return t('Your order pays {a}. With the Clerk: {b}', { a: money(f), b: money(f * (1 + MK.clerk.per)) });
  }
  var hallM = T.menu($('hall')), hallB = T.menu($('hlBody'));
  function drawHall(live) {
    if (live && hallM.held()) return;
    var f = core.hall.facts(), who = S().hall;
    $('hlIntro').textContent = t('Floor {n} is ready. Choose one: they stay until you start a new camp.', { n: who.length + 1 });
    var html = D.MAKERS.map(function (m) {
      var home = who.indexOf(m.id) >= 0, fact = home ? t('Lives here') : mkFact(m.id, f[m.id]);
      return '<button class="mk' + (home ? ' home' : '') + '" type="button" data-mk="' + m.id + '" aria-pressed="' + (mkPick === m.id) + '"' + (home ? ' disabled' : '') + ' data-no-ad-refresh><span class="mkI" aria-hidden="true">' + pic(MKI[m.id]) + '</span><span class="mkT"><b>' + esc(t(m.name)) + '</b><span>' + esc(t(m.desc, { v: Math.round(m.per * 100) })) + '</span>' + (fact ? '<small>' + esc(fact) + '</small>' : '') + '</span></button>';
    }).join('');
    if (!hallB.patch(html)) hallB.redraw(function () { $('hlBody').innerHTML = html; });
    $('hlGo').disabled = !mkPick;
  }
  function openHall() { if (!core.hall.wants()) return; A.init(); A.ui(); mkPick = ''; drawHall(); $('hall').hidden = false; $('hall').scrollTop = 0; keys = {}; }
  $('hlBody').addEventListener('click', function (e) {
    var b = e.target.closest('[data-mk]'); if (!b || b.disabled) return;
    mkPick = b.dataset.mk; A.ui(); [].forEach.call($('hlBody').children, function (x) { x.setAttribute('aria-pressed', x === b); }); $('hlGo').disabled = false;
  });
  $('hlClose').addEventListener('click', function () { $('hall').hidden = true; });
  $('hlGo').addEventListener('click', function () { if (mkPick && core.hall.choose(mkPick)) { $('hall').hidden = true; if (core.hall.wants()) hallT = 3; } });

  // ---------------------------------------------------------------- settings
  function syncSettings() {
    var s = S().set;
    [].forEach.call($('sQ').children, function (b) { b.classList.toggle('on', b.dataset.q === s.q); });
    [].forEach.call($('sNum').children, function (b) { b.classList.toggle('on', (b.dataset.n === '1') === !!s.sci); });
    $('sSfx').value = s.sfx; $('sMus').value = s.mus;
    [].forEach.call($('sSnd').children, function (b) { b.classList.toggle('on', (b.dataset.s === '0') === !!s.mute); });
    $('sJobRow').hidden = !core.jobs.ready(); $('sBadgeRow').hidden = !core.badges.open(); $('sOld').innerHTML = T.oldGames(store, 'btn');
    $('sLegacy').textContent = S().legacy ? t('Legacy: {n} points, income +{p}%', { n: S().legacy, p: Math.round(S().legacy * D.LEGACY.per * 100) }) : '';
  }
  function closeSettings() { $('settings').hidden = true; $('sText').hidden = true; $('sImpRow').hidden = true; save(); }
  $('bSet').addEventListener('click', function () { A.init(); A.ui(); syncSettings(); $('settings').hidden = false; });
  $('sClose').addEventListener('click', closeSettings);
  $('sQ').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; S().set.q = b.dataset.q; applyQuality(); T.warm(THREE, renderer, W.scene, W.camera); syncSettings(); });
  $('sNum').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; S().set.sci = b.dataset.n === '1'; T.sci = S().set.sci; cashKey = ''; goalKey = ''; labelKeys = {}; syncSettings(); });
  // one switch for all the sound: the speaker button (computers), M, or Settings (phones)
  function setMute(m) { S().set.mute = !!m; A.setMute(m); $('bMute').setAttribute('aria-pressed', m ? 'true' : 'false'); syncSettings(); save(); }
  $('bMute').addEventListener('click', function () { A.init(); setMute(!S().set.mute); });
  $('sSnd').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) setMute(b.dataset.s === '0'); });
  $('sSfx').addEventListener('input', function () { S().set.sfx = +this.value; A.setSfx(S().set.sfx); syncSettings(); });
  $('sMus').addEventListener('input', function () { S().set.mus = +this.value; A.setMusic(S().set.mus); syncSettings(); });
  $('sExport').addEventListener('click', function () {
    save(); var txt = store.exportText(core.save()), ta = $('sText'); ta.hidden = false; ta.value = txt; ta.select();
    try { navigator.clipboard.writeText(txt).then(function () { toast(esc(t('Save text copied'))); }, function () {}); } catch (e) {}
  });
  $('sImport').addEventListener('click', function () { var ta = $('sText'); ta.hidden = false; ta.value = ''; ta.focus(); $('sImpRow').hidden = false; $('sImpMsg').textContent = t('Paste a save text, then load it.'); });
  $('sImpGo').addEventListener('click', function () {
    var o = store.importText($('sText').value);
    if (!o) { $('sImpMsg').textContent = t('That save text could not be read.'); return; }
    save(); store.shelve(S().life); takeSave(o); toast(esc(t('Save loaded')));
  });
  function takeSave(o) { core.load(o); core.touch(Date.now()); T.sci = !!S().set.sci; cashShown = S().cash; campT = 0; campHush = false; W.resetPeople(); W.snap(); applyQuality(); setMute(S().set.mute); closeSettings(); }
  // the camps from before a fresh start (tycoon.js, OLD GAMES)
  $('sOld').addEventListener('click', function (e) {
    var b = e.target.closest('[data-old]'); if (!b) return;
    save(); var o = store.swap(b.dataset.old, S().life);
    if (o) takeSave(o); toast(esc(T.say(o ? 'Your old game is back' : 'Your old game could not be loaded')));
  });
  // the question before everything goes
  var wipeAt = 0;
  function askWipe(on) {
    $('wipe').hidden = !on; if (!on) { if (!$('settings').hidden) $('sReset').focus({ preventScroll: true }); return; }
    wipeAt = performance.now(); $('wpHead').textContent = T.say('Start over from nothing?'); $('wpBody').innerHTML = T.startOver(esc(t('Your whole camp goes: your cash, every building and helper, your Legacy, the treehouse and your presents.')));
    $('wpNo').textContent = T.say('Cancel'); $('wpYes').textContent = T.say('Delete my save'); $('wpNo').focus({ preventScroll: true });
  }
  $('sReset').addEventListener('click', function () { askWipe(true); });
  $('wpNo').addEventListener('click', function () { askWipe(false); });
  $('wpYes').addEventListener('click', function (e) {
    if (e.timeStamp - wipeAt < 500) return;   // the second half of a double tap does not answer (timeStamp: when it was tapped, however late a slow laptop gets to it)
    var set = S().set; save(); store.shelve(S().life); store.wipe(); core.reset(false); S().set = set; cashShown = 0; campT = 0; campHush = false; W.resetPeople(); W.snap(); save(); askWipe(false); closeSettings(); toast(esc(t('A fresh start')));
  });
  if (!document.documentElement.requestFullscreen) $('sFull').hidden = true;   // (an iPhone can't)
  $('sFull').addEventListener('click', function () { var el = document.documentElement; if (document.fullscreenElement) document.exitFullscreen(); else if (el.requestFullscreen) el.requestFullscreen().catch(function () {}); });
  document.addEventListener('backroom:lang', function () { goalKey = ''; labelKeys = {}; shopKey = ''; boostKey = ''; crewKey = ''; lgKey = ''; chipKey = ''; if (!$('jobs').hidden) drawJobs(); if (!$('badges').hidden) drawBadges(); if (!$('hall').hidden) drawHall(); if (!$('lgAsk').hidden) askCamp(true); if (!$('wipe').hidden) askWipe(true); syncSettings(); });

  // ---------------------------------------------------------------- saving and coming back
  document.addEventListener('visibilitychange', function () {
    if (T.stale) return;
    if (document.hidden) { letGo(); save(); return; }
    last = performance.now();
    var r = core.offline(Date.now());
    core.ev.length = 0;
    if (r && r.paid > 0) { offlineResult = r; save(); if (started) showWelcome(r); }
    else save();
  });
  addEventListener('pagehide', save);
  T.watchGL(canvas, save);

  // ---------------------------------------------------------------- dev tools (local or a test browser only)
  var devEl = $('dev'), zoomK = 1;
  function devTick() {}
  function lateGame() {
    // a big running camp, for testing and the preview picture
    var s = S();
    ['trees1', 'forest', 'workshop', 'cashier', 'hills', 'cherry', 'sawyer', 'crafter', 'coffee', 'foreman', 'fork', 'sign'].forEach(function (id) { s.pads[id] = { lv: 1, paid: 0 }; });
    s.pads.bags = { lv: 3, paid: 0 };
    s.pads.jack1 = { lv: 2, paid: 0 }; s.pads.jack2 = { lv: 1, paid: 0 }; s.pads.jack3 = { lv: 1, paid: 0 }; s.pads.carry = { lv: 3, paid: 0 };
    s.pads.pack = { lv: 6, paid: 0 }; s.pads.axe = { lv: 6, paid: 0 }; s.pads.boots = { lv: 4, paid: 0 }; s.pads.saw = { lv: 6, paid: 0 }; s.pads.shopspd = { lv: 3, paid: 0 }; s.pads.price = { lv: 5, paid: 0 }; s.pads.crew = { lv: 3, paid: 0 };
    s.trees.forEach(function (tr, i) { if (core.treeOn(i)) { tr.st = 0; tr.hp = D.SPECIES[D.TREES[i].sp].hp; } });
    s.stats.sold = Math.max(1, s.stats.sold); s.tut = 6; s.cash += 40000; s.run += 400000; s.life += 400000;
    core.load(core.save());
    for (var i = 0; i < 900; i++) core.step(0.1, null);
    core.ev.length = 0; W.resetPeople(); W.snap();
  }
  function farGame() {
    // everything open, for testing the far areas and the pictures
    lateGame(); var s = S();
    ['redwoods', 'golden', 'frost', 'ember', 'star'].forEach(function (id) { s.pads[id] = { lv: 1, paid: 0 }; });
    ['jack4', 'jack5', 'jack6'].forEach(function (id) { s.pads[id] = { lv: 2, paid: 0 }; });
    s.pads.carry.lv = 4; s.pads.price.lv = 14; s.pads.saw.lv = 14; s.pads.shopspd.lv = 12; s.pads.bags.lv = 8; s.pads.crew.lv = 8; s.pads.axe.lv = 12; s.pads.pack.lv = 12; s.pads.ads = { lv: 5, paid: 0 }; s.pads.till = { lv: 8, paid: 0 };
    s.trees.forEach(function (tr, i) { tr.st = 0; tr.hp = D.SPECIES[D.TREES[i].sp].hp; });
    s.cash += 5e8; s.run += 2e9; s.life += 2e9;
    core.load(core.save());
    for (var i = 0; i < 1500; i++) core.step(0.1, null);
    core.ev.length = 0; cashShown = S().cash; W.resetPeople(); W.snap();
  }
  if (DEV) {
    devEl.hidden = false;
    var perks = {};
    var btns = [
      ['+$1K', function () { core.dev(1e3); }], ['+$1M', function () { core.dev(1e6); }], ['+$1B', function () { core.dev(1e9); }],
      ['Skip 1h', function () { var r = core.skipTime(3600); showWelcome(r); }], ['Late game', lateGame], ['Far game', farGame],
      ['Slack', function () { for (var i = 0; i < core.H.length; i++) if (core.slackNow(i)) break; }], ['Boost ×2 60s', function () { core.addBoost('dev', 2, 60); }], ['Zoom', function () { zoomK = zoomK === 1 ? 0.3 : 1; W.setZoom(zoomK); }]
    ];
    ['x2', 'auto', 'speed', 'storage', 'offline', 'tool', 'mega', 'crew1', 'crew2', 'crew3'].forEach(function (k) { btns.push(['perk ' + k, function (b) { perks[k] = !perks[k]; window.Heartwood.setPerks(perks); b.classList.toggle('on', perks[k]); }]); });
    btns.forEach(function (x) { var b = document.createElement('button'); b.type = 'button'; b.textContent = x[0]; b.addEventListener('click', function () { x[1](b); }); devEl.appendChild(b); });
  }

  // ---------------------------------------------------------------- for the site's shop (see core.js SHOP HOOKS)
  window.Heartwood = {
    core: core, world: W, save: save,
    setPerks: function (p) { var r = core.setPerks(p); W.setGold(core.perks.tool); return r; },
    addBoost: core.addBoost, cashFor: core.cashFor, grant: core.grant, redeem: core.redeem,
    skipTime: function (s) { var r = core.skipTime(s); save(); return r; },
    input: inp, start: startGame,
    dev: DEV ? { info: function () { return { calls: renderer.info.render.calls, tris: renderer.info.render.triangles }; }, lateGame: lateGame, farGame: farGame, openLegacy: openLegacy, openHall: openHall, banner: banner, showWelcome: showWelcome, slackNow: core.slackNow, step: function (n) { for (var i = 0; i < n; i++) core.step(0.1, null); } } : null
  };
  syncSettings();
  A.setSfx(S().set.sfx); A.setMusic(S().set.mus); setMute(S().set.mute);
  try { document.dispatchEvent(new CustomEvent('tycoon:ready', { detail: { game: 'heartwood', core: core } })); } catch (e) {}
  // The shop sees the core through a wrapper whose setPerks also updates the lumberjack's axe (Golden Axe).
  if (window.TycoonShop) {
    var shopCore = Object.create(core); shopCore.setPerks = function (p) { var r = window.Heartwood.setPerks(p); save(); return r; };
    shopCore.redeem = function (id, fn) { var r = core.redeem(id, fn); save(); return r; };   // saved before the shop claims it on the server
    TycoonShop.attach({ game: 'heartwood', core: shopCore, looks: 'js/looks.js', toast: function (txt) { toast(esc(txt)); } });
    // rewarded ads (watch a short ad: 2x for 3 minutes, 25% more welcome-back pay)
    if (window.TycoonAds) TycoonAds.attach({ game: 'heartwood', core: shopCore, toast: function (txt) { toast(esc(txt)); } });
  }
  if (!firstVisit && S().tut > 0) startGame(true);
  T.labels(); T.trackpad();
  T.warm(THREE, renderer, W.scene, W.camera);
  requestAnimationFrame(frame);
})();
