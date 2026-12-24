/*
 * Tycoon rewarded ads: "watch a short ad, get something" for the tycoon games (Idle Woodshop Tycoon, Idle Mine Tycoon, Idle Garage Tycoon).
 * The player chooses to watch (it is never forced), and only gets the reward if they watch to the end.
 *
 * REWARDS (per game, per day, counted in this browser; the day turns over at local midnight):
 *   boost   2x on every sale for 3 minutes  (core.addBoost('ad', 2, BOOST); stacks with a bought boost and 2x Profits)
 *   cash    2 minutes of income, now        (core.grant(core.cashFor(CASH, true), 'ad'); true: only what is really running in
 *           this run, without boosts, where a game's packs count more than that)
 *   away    25% more of what you earned while away (TycoonAds.AWAY; the game pays it: TycoonAds.watch('away', fn))
 *   any other kind: TycoonAds.watch(kind, fn) runs fn() after the ad, for a game's own offer. LIMITS below caps each kind.
 * Each is a third to a half of the smallest thing the shop sells of its kind (a 10-minute boost, a 5-minute Cash Bag; Idle Pro
 * at least doubles away pay), so an ad helps and never replaces buying. A free player who watches every ad every day builds
 * everything 10 to 25% sooner than one who watches none (shop/PRICING.md); 2x Profits alone saves about 40%. Until December
 * 2026 they were an hour of 2x, 10 minutes of income and double the away pay, worth more than any pass but 2x Profits.
 * No ad is offered in a new player's first minutes: core.settled(), where a game has it.
 *
 * HOW ADS ARE SERVED. Google AdSense "H5 Games Ads" (the Ad Placement API: adBreak({type: 'reward'})), on the site's
 * existing AdSense account (CLIENT, the same publisher id as ads.txt). That program is by application: Arjun applies
 * for H5 Games Ads in AdSense for ascoding11.com, and once it is approved, sets ADS.enabled to true. Until then nobody
 * sees an ad button, except captains (captains.js) and localhost or automated browsers, who get a 5-second practice ad
 * drawn by this file, so the whole flow (button, prompt, reward, daily limit) can be tried without Google.
 * ADS.test = true serves Google's test ads (data-adbreak-test) instead of real ones, for checking the live page.
 * Web rewarded ads can't be verified on a server, so the reward is given in the browser, like the rest of these
 * single-player games' progress.
 *
 * A GAME USES IT like this (after ../tycoon-shop.js; captains.js is already in its <head>):
 *   TycoonAds.attach({ game: 'heartwood', core, toast: fn(text) })   once the save is loaded (the same core as the shop)
 *   <button data-tycoon-ad="boost" hidden>…<span data-ad-left></span></button>   shown only while an ad is ready and the
 *       daily limit isn't reached; a click asks "Watch a short ad for …?" and plays it. [data-ad-left] gets "3 left".
 *   TycoonAds.ready(kind)   whether that offer can be made right now; TycoonAds.watch(kind[, fn]) asks and plays.
 *   A button of the game's own (welcome back) looks at ready('away') each time 'tycoon:adstate' fires, and keeps its room while it
 *       is hidden: an ad can come seconds after the card opened, and must not move Collect under a finger.
 *   document events: 'tycoon:adstate' { detail: { available, ready } } when buttons should change, and
 *   'tycoon:ad' { detail: { playing } } around the ad itself, so the game can pause and mute.
 */
(function () {
  'use strict';
  if (window.TycoonAds) return;

  var ADS = {
    enabled: false,                       // the switch: true once H5 Games Ads is approved for the site
    test: false,                          // true: Google serves test ads (for checking the live page)
    CLIENT: 'ca-pub-1712937102765568'
  };
  var LIMITS = { boost: 3, cash: 3, away: 3 };      // ads a day per game, per kind (others: 3)
  var BOOST = 180, CASH = 120, AWAY = 0.25;          // seconds of 2x; seconds of income; the share of the away pay added
  var KINDS = {
    boost: { ask: 'Watch a short ad to double every sale for 3 minutes?' },
    cash: { ask: 'Watch a short ad to get {m} right now?' },
    away: { ask: 'Watch a short ad to get 25% more of what you earned while away?' }
  };
  var KEY = 'tycoonads:v1';
  var api = window.TycoonAds = { ADS: ADS, LIMITS: LIMITS, BOOST: BOOST, CASH: CASH, AWAY: AWAY };
  var G = null;                // { game, core, toast }
  var pending = null;          // the showAdFn Google gave us while a rewarded ad is ready
  var waiting = false, retryT = 0, retryMs = 20000, chosen = null, playing = false, scriptP = null;

  function L(s, v) { try { return window.BackRoomLang ? BackRoomLang.t(s, v) : fill(s, v); } catch (e) { return fill(s, v); } }
  function fill(s, v) { return v ? s.replace(/\{(\w+)\}/g, function (m, k) { return k in v ? v[k] : m; }) : s; }
  function captain() { try { var c = window.BackRoomCaptains; return !!(c && c.captain && c.captain()); } catch (e) { return false; } }
  function local() { return /^(localhost|127\.0\.0\.1)$/.test(location.hostname) || !!navigator.webdriver; }
  function practice() { return !ADS.enabled && (captain() || local()); }
  function on() { return !!G && (ADS.enabled || practice()); }
  function money(n) { return window.Tycoon ? Tycoon.money(n) : '$' + Math.round(n); }
  function emit(name, detail) { try { document.dispatchEvent(new CustomEvent(name, { detail: detail })); } catch (e) {} }

  // ---------------------------------------------------------------- daily limits
  function today() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function counts() {
    var o = null; try { o = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
    if (!o || typeof o !== 'object' || o.day !== today() || typeof o.n !== 'object' || !o.n) o = { day: today(), n: {} };
    return o;
  }
  function limit(kind) { return LIMITS[kind] || 3; }
  function used(kind) { var n = counts().n[G.game + ':' + kind]; return typeof n === 'number' && n > 0 ? n : 0; }
  function left(kind) { return G ? Math.max(0, limit(kind) - used(kind)) : 0; }
  function count(kind) { var o = counts(), k = G.game + ':' + kind; o.n[k] = (o.n[k] || 0) + 1; try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} }

  // ---------------------------------------------------------------- Google's Ad Placement API
  function loadGoogle() {
    if (scriptP) return scriptP;
    window.adsbygoogle = window.adsbygoogle || [];
    window.adBreak = window.adConfig = function (o) { window.adsbygoogle.push(o); };
    scriptP = new Promise(function (res) {
      var s = document.createElement('script');
      s.async = true; s.crossOrigin = 'anonymous';
      s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + ADS.CLIENT;
      s.setAttribute('data-ad-client', ADS.CLIENT);
      if (ADS.test) s.setAttribute('data-adbreak-test', 'on');
      s.onload = function () { res(true); }; s.onerror = function () { res(false); };
      document.head.appendChild(s);
    });
    window.adConfig({ preloadAdBreaks: 'on', sound: 'on' });
    return scriptP;
  }
  // Ask Google for a rewarded ad. If one is ready it calls beforeReward(showAdFn) and we light the buttons; the ad only
  // plays when the player says yes (showAdFn). Only one request is open at a time.
  function request() {
    if (!ADS.enabled || !G || waiting || pending || playing) return;
    waiting = true;
    loadGoogle().then(function (ok) {
      if (!ok) { waiting = false; later(); return; }
      window.adBreak({
        type: 'reward', name: 'tycoon-' + G.game,
        beforeAd: function () { playing = true; emit('tycoon:ad', { playing: true }); },
        afterAd: function () { playing = false; emit('tycoon:ad', { playing: false }); },
        beforeReward: function (showAdFn) { pending = showAdFn; waiting = false; retryMs = 20000; refreshButtons(); },
        adDismissed: function () { chosen = null; say(L('No reward: the ad was closed early.')); },
        adViewed: function () { var c = chosen; chosen = null; if (c) reward(c.kind, c.fn, c.min); },
        adBreakDone: function () { pending = null; waiting = false; playing = false; refreshButtons(); later(); }
      });
    });
  }
  function later() { clearTimeout(retryT); retryT = setTimeout(request, retryMs); retryMs = Math.min(retryMs * 2, 300000); }

  // ---------------------------------------------------------------- rewards
  function say(t) { if (G && G.toast) try { G.toast(t); return; } catch (e) {} toastEl(t); }
  function value(kind) { if (kind !== 'cash' || !G) return 0; try { return Math.max(0, +G.core.cashFor(CASH, true) || 0); } catch (e) { return 0; } }
  function reward(kind, fn, min) {   // min: the cash the prompt promised; income may have dropped while the ad played
    if (!G) return;
    count(kind);
    try {
      if (fn) fn();
      else if (kind === 'boost') { G.core.addBoost('ad', 2, BOOST); say(L('Every sale pays double for 3 minutes!')); }
      else if (kind === 'cash') { var v = Math.max(value('cash'), min || 0); G.core.grant(v, 'ad'); say(L('Ad reward: +{m}', { m: money(v) })); }
    } catch (e) {}
    emit('tycoon:adreward', { kind: kind });
    refreshButtons();
  }

  // ---------------------------------------------------------------- the prompt and the practice ad
  var CSS =
    '.ta-ov{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;background:rgba(10,14,30,.62);font:600 15px/1.4 Nunito,system-ui,sans-serif;color:#1d2340;padding:16px;box-sizing:border-box}' +
    '.ta-card{background:#fff;border-radius:22px;max-width:360px;width:100%;padding:22px 20px 18px;box-shadow:0 18px 50px rgba(0,0,0,.35);text-align:center;border:4px solid #ffd34d}' +
    '.ta-card h2{margin:4px 0 6px;font-size:21px;line-height:1.2}.ta-card p{margin:0 0 16px;color:#4a5274}' +
    '.ta-tv{font-size:44px;line-height:1}' +
    '.ta-row{display:flex;gap:10px;justify-content:center;flex-wrap:wrap}' +
    '.ta-b{font:800 16px Nunito,system-ui,sans-serif;border:0;border-radius:14px;padding:12px 18px;cursor:pointer;min-width:120px;color:#fff;background:linear-gradient(#3fd27e,#1fa55c);box-shadow:0 4px 0 #157a43}' +
    '.ta-b.alt{background:#e9ecf5;color:#4a5274;box-shadow:0 4px 0 #c6cbdb}' +
    '.ta-b:active{transform:translateY(2px);box-shadow:none}' +
    '.ta-small{display:block;margin-top:12px;font-size:12px;color:#8a90aa;font-weight:600}' +
    '.ta-fake{width:100%;aspect-ratio:16/9;border-radius:14px;margin:4px 0 14px;display:flex;align-items:center;justify-content:center;flex-direction:column;color:#fff;font-weight:800;' +
    'background:linear-gradient(135deg,#7a5cff,#ff5ca8,#ffb54d);animation:taBg 3s linear infinite}' +
    '.ta-fake b{font-size:40px}@keyframes taBg{0%{filter:hue-rotate(0)}100%{filter:hue-rotate(360deg)}}';
  var ov = null;
  function ensureCss() { if (document.getElementById('ta-css')) return; var s = document.createElement('style'); s.id = 'ta-css'; s.textContent = CSS; document.head.appendChild(s); }
  function toastEl(t) {
    ensureCss(); var el = document.createElement('div');
    el.style.cssText = 'position:fixed;left:50%;bottom:18%;transform:translateX(-50%);z-index:2147483001;background:#1d2340;color:#fff;padding:10px 16px;border-radius:12px;font:700 15px Nunito,system-ui,sans-serif;transition:opacity .4s';
    el.textContent = t; document.body.appendChild(el);
    setTimeout(function () { el.style.opacity = '0'; }, 2400); setTimeout(function () { el.remove(); }, 2900);
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function closeOv() { if (ov && ov.parentNode) ov.parentNode.removeChild(ov); ov = null; }
  function showOv(html) {
    ensureCss(); closeOv();
    ov = document.createElement('div'); ov.className = 'ta-ov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
    ov.setAttribute('data-no-ad-refresh', '');
    ov.innerHTML = '<div class="ta-card">' + html + '</div>';
    ['keydown', 'keyup', 'wheel', 'touchstart', 'touchmove', 'mousedown', 'pointerdown', 'contextmenu'].forEach(function (t) { ov.addEventListener(t, function (e) { e.stopPropagation(); }, { passive: t !== 'contextmenu' && t !== 'keydown' }); });
    document.body.appendChild(ov);
    return ov;
  }
  // While the prompt or practice ad is up it has the keyboard: Esc says no, and the game never sees a key.
  window.addEventListener('keydown', function (e) {
    if (!ov) return;
    if (e.key === 'Escape' && !playing) { e.preventDefault(); closeOv(); chosen = null; }
    e.stopImmediatePropagation();
  }, true);

  function ask(kind, fn) {
    var k = KINDS[kind] || { ask: 'Watch a short ad for a reward?' }, min = value(kind), txt = L(k.ask, { m: money(min) });
    var o = showOv('<div class="ta-tv" aria-hidden="true">\uD83D\uDCFA</div><h2>' + esc(txt) + '</h2>' +
      '<p>' + (kind === 'boost' ? esc(L('It keeps counting down while you are away.')) + '<br>' : '') + esc(L('{n} left today', { n: left(kind) })) + '</p>' +
      '<div class="ta-row"><button type="button" class="ta-b" data-a="yes">' + esc(L('Watch ad')) + '</button><button type="button" class="ta-b alt" data-a="no">' + esc(L('No thanks')) + '</button></div>' +
      (practice() ? '<small class="ta-small">' + esc(L('Practice ad: real ads start when ads are switched on.')) + '</small>' : ''));
    o.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-a]');
      if (e.target === o || (b && b.getAttribute('data-a') === 'no')) { closeOv(); return; }
      if (!b) return;
      closeOv();
      if (!ready(kind)) return;
      chosen = { kind: kind, fn: fn || null, min: min };
      if (practice()) playPractice();
      else if (pending) { var show = pending; pending = null; refreshButtons(); try { show(); } catch (err) { chosen = null; } }
    });
    var y = o.querySelector('[data-a="yes"]'); if (y) try { y.focus(); } catch (e) {}
  }
  function playPractice() {
    playing = true; emit('tycoon:ad', { playing: true });
    var n = 5, o = showOv('<div class="ta-fake"><span>' + esc(L('Practice ad')) + '</span><b>5</b></div><button type="button" class="ta-b alt" data-a="skip">' + esc(L('Close (no reward)')) + '</button>');
    var num = o.querySelector('.ta-fake b');
    var t = setInterval(function () {
      n--; if (num) num.textContent = String(n);
      if (n <= 0) { clearInterval(t); done(true); }
    }, 1000);
    o.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-a="skip"]'); if (b) { clearInterval(t); done(false); } });
    function done(ok) {
      closeOv(); playing = false; emit('tycoon:ad', { playing: false });
      var c = chosen; chosen = null;
      if (ok && c) reward(c.kind, c.fn, c.min); else say(L('No reward: the ad was closed early.'));
    }
  }

  // ---------------------------------------------------------------- buttons
  function settled() { try { return !G.core.settled || !!G.core.settled(); } catch (e) { return true; } }
  function ready(kind) { return on() && !playing && left(kind) > 0 && settled() && (practice() || !!pending); }
  var last = '';
  function refreshButtons() {
    var els = document.querySelectorAll('[data-tycoon-ad]'), st = { away: ready('away') }, any = false;   // away has no button here, but its games listen
    for (var i = 0; i < els.length; i++) {
      var k = els[i].getAttribute('data-tycoon-ad') || 'boost', r = ready(k);
      st[k] = r; any = any || r;
      els[i].hidden = !r;
      var l = els[i].querySelector('[data-ad-left]'); if (l && G) l.textContent = L('{n} left', { n: left(k) });
    }
    var sig = on() + JSON.stringify(st);
    if (sig !== last) { last = sig; emit('tycoon:adstate', { available: on(), ready: st }); }
  }
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest && e.target.closest('[data-tycoon-ad]');
    if (!b) return;
    e.preventDefault(); e.stopPropagation();
    api.watch(b.getAttribute('data-tycoon-ad') || 'boost');
  }, true);

  document.addEventListener('backroom:lang', function () { refreshButtons(); });   // "4 left" in the new language

  // ---------------------------------------------------------------- API
  api.available = function () { return on(); };
  api.ready = function (kind) { return !!G && ready(kind || 'boost'); };
  api.left = function (kind) { return left(kind || 'boost'); };
  api.watch = function (kind, fn) { if (!G || playing || ov) return false; kind = kind || 'boost'; if (!ready(kind)) return false; ask(kind, fn); return true; };
  api.isOpen = function () { return !!ov || playing; };
  api.attach = function (opts) {
    if (!opts || !opts.game || !opts.core) return;
    G = { game: opts.game, core: opts.core, toast: opts.toast || null };
    refreshButtons();
    try { if (window.BackRoomCaptains && BackRoomCaptains.onChange) BackRoomCaptains.onChange(refreshButtons); } catch (e) {}
    function go() { refreshButtons(); if (ADS.enabled) request(); }
    if (document.readyState === 'complete') setTimeout(go, 600); else addEventListener('load', function () { setTimeout(go, 600); });
    setInterval(refreshButtons, 15000);          // the day turning over, a captain signing in
  };
  if (navigator.webdriver) api._test = { reward: reward, counts: counts, left: left, setPending: function (f) { pending = f; refreshButtons(); } };

  // ---------------------------------------------------------------- Spanish
  if (window.BackRoomLang) BackRoomLang.add({
    'Watch a short ad to double every sale for 3 minutes?': '¿Ver un anuncio corto para que cada venta pague el doble durante 3 minutos?',
    'It keeps counting down while you are away.': 'Sigue corriendo mientras no estás.',
    'Watch a short ad to get {m} right now?': '¿Ver un anuncio corto para recibir {m} ahora mismo?',
    'Watch a short ad to get 25% more of what you earned while away?': '¿Ver un anuncio corto para recibir un 25% más de lo que ganaste mientras no estabas?',
    'Watch a short ad for a reward?': '¿Ver un anuncio corto a cambio de un premio?',
    '{n} left today': 'Quedan {n} hoy', '{n} left': 'Quedan {n}', 'Watch ad': 'Ver anuncio', 'No thanks': 'No, gracias',
    'Practice ad: real ads start when ads are switched on.': 'Anuncio de práctica: los anuncios reales empiezan cuando se activen.',
    'Practice ad': 'Anuncio de práctica', 'Close (no reward)': 'Cerrar (sin premio)',
    'No reward: the ad was closed early.': 'Sin premio: el anuncio se cerró antes de terminar.',
    'Every sale pays double for 3 minutes!': '¡Cada venta paga el doble durante 3 minutos!', 'Ad reward: +{m}': 'Premio del anuncio: +{m}'
  });
})();
