/*
 * The shop inside every game: a Shop button in the game's menu that opens the site's one shop (shop/) over the game, on
 * that game's own drops, with the Back Room chests, the emerald packs and the player's last drops beside it. The emeralds,
 * mangos and items are the player's one wallet, the same in every game (functions/_wallet.js).
 *
 *   <script src="/e63334287a3deaa3/gameshop.js" data-game="boostball" data-locker="#garageBtn"></script>
 *
 *   data-game     the game's folder name: the shop opens as shop/?in=<game>
 *   data-name     the game's name, only for a game cosmetics.js doesn't know (its tab then says drops are coming soon)
 *   data-after    where the button goes. Left out: beside the game's Leaderboard button (stats.js), dressed like it, and in
 *                 the row that pins itself to the corner while that button is scrolled away. Otherwise: right after this
 *                 element of the menu, wearing its class. Several selectors with | between them: the first one on the page
 *                 is used. data-at="before" or "append" puts it before that element, or in it
 *   data-class    the button's class instead of the neighbour's;  data-label  its words instead of "Shop"
 *   data-icon     only the gem, no words, for a row of round icon buttons
 *   data-inner    a class for a span around the gem and the word, for a game whose buttons are drawn by one
 *   data-style    extra CSS for the button, for a menu whose layout needs it
 *   data-locker   the game's own button that opens its locker: "Wear it" in the shop closes the shop and presses it. (First
 *                 comes a 'gameshop:wear' event with { id } on document: a game that puts the look on itself calls
 *                 preventDefault() on it, and its locker stays shut.)
 *   data-items    what this game's item ids start with (cosmetics.js '<prefix>-<slot>'), for any() below: "bb-decal bb-trail"
 *   data-looks    the game's own locker.js, where its looks are drawn on ../lockerkit.js (and any file it needs before it, with
 *                 a space between, such as "../lookfx.js locker.js"). The catalogue file, the kit and that
 *                 file are fetched, in this order, only for someone who may see the Locker (the captains, a test with
 *                 ?locker=1, everyone once payments open), so nobody else's game opens any slower for it
 *   data-gate     the name the game's locker asks captains.js about, may(open, '<name>'): while the shop is open that is also
 *                 true for a player who has won something of this game, and captains.js's onChange tells the game to look again
 *
 * Load it plainly (not deferred) after captains.js in a game whose locker asks GameShop about what is owned; anywhere else
 * `defer` is fine. It fetches captains.js itself where the game hasn't.
 *
 * WHO SEES IT: nobody but the captains until payments open (wallet.js PAYMENTS.enabled, THE switch). OPEN below is that
 * switch's copy, so no game has to load the wallet to know it: shop/tools/server-data.js writes the line, and its --check
 * fails while the two disagree. LIVE lists the games whose catalogue file is on sale (`live: true`), for the shop page.
 *
 * WHAT IS OWNED, for a game's locker (looks a game draws may only be worn by a player who won them):
 *   GameShop.any()        shop open, and this account has something of this game: the locker opens for them (data-gate)
 *   GameShop.has(slot, no) may this player wear number `no` of this catalogue slot (cosmetics.js)? Before the shop opens
 *                         (a captain's preview, a test switch) and for captains: anything; number 0 (nothing on): always
 *   GameShop.mine(list)   the items ({ id }) of a list this player may wear, as an array that is refilled in place when
 *                         that changes
 *   GameShop.can(id)      the same for one item id
 *   GameShop.onChange(fn) fn() when any of these answers changes (signed in or out, a drop opened, a reroll)
 * The list comes from the public /api/owned (functions/api/owned.js), is asked for only while OPEN and only for a signed-in
 * Google account, and is remembered in this browser (localStorage gameshop:v1) so looks don't flicker at the start. The
 * catalogue (cosmetics.js), which knows an item's number, is fetched only for a player who has something of this game.
 * What a player wears is still only looks; owners.js is what keeps others from being shown looks nobody owns.
 *
 * GameShop.open(tab), .close(), .isOpen() open it from anywhere else in a game (tab: 'game', 'packs', 'emeralds' or
 * 'history'; a second argument names another game whose drops to show, for two games that share their looks); GameShop.on() says whether this player may.
 */
(function () {
  'use strict';
  if (window.GameShop) return;
  var OPEN = false, LIVE = ['backrooms-escape', 'beatvault', 'blitzline', 'bunkfall', 'deepword', 'ebbwork', 'fairwild', 'fastbreak', 'flipline', 'forkful', 'glidepuck', 'halfsky', 'hotspot', 'hunch', 'hush-pools', 'kerfuffle', 'longhunt', 'lunge-line', 'mainstream', 'nearword', 'ninefold', 'pitchside', 'poopdle', 'putterby', 'rimshot', 'ringout', 'rollaway', 'sandspike', 'sketchy', 'stringwatch', 'thereabouts', 'tread-duel', 'trivium', 'windrow', 'yardstick'];   // written by shop/tools/server-data.js from wallet.js PAYMENTS and shop/catalog/: don't edit by hand
  var me = document.currentScript, D = (me && me.dataset) || {}, GAME = D.game || '';
  var BASE = '/e63334287a3deaa3/', CACHE = 'gameshop:v1';
  var API = /(^|\.)ascoding11\.com$/.test(location.hostname) ? '/api/' : 'https://ascoding11.com/api/';

  if (navigator.webdriver && window.__gameshopOpen) OPEN = true;   // tests only: as if payments were open

  function K() { return window.BackRoomCaptains || null; }
  function captain() { var k = K(); return !!(k && k.captain && k.captain()); }
  function account() { var k = K(); return (k && k.account && k.account()) || ''; }
  function on() { return OPEN || captain(); }

  // ---------------- What this account owns ----------------
  var who = '', owned = {}, won = {}, lists = [], fns = [], last = '';   // won: { 'slot:number': 1 } of this game
  function read() { try { var o = JSON.parse(localStorage.getItem(CACHE) || 'null'); return o && typeof o === 'object' && Array.isArray(o.o) ? o : null; } catch (e) { return null; } }
  function set(uid, ids, keep) {
    who = uid; owned = {};
    ids.forEach(function (x) { if (typeof x === 'string') owned[x] = 1; });
    if (keep) try { localStorage.setItem(CACHE, JSON.stringify({ u: uid, o: Object.keys(owned) })); } catch (e) {}
    tell();
  }
  function can(id) { return !OPEN || captain() || owned[id] === 1; }
  function fill(l) { l.live.length = 0; l.all.forEach(function (it) { if (can(it.id)) l.live.push(it); }); }
  function mine(list) { var l = { all: list, live: [] }; lists.push(l); fill(l); return l.live; }
  // A game's items are '<prefix>-<slot>-<name>' (cosmetics.js): owning one (data-items, written on the tag) is reason enough
  // to fetch the catalogue, which says which numbers of which slots they are.
  var PRE = (D.items || '').split(' ').filter(Boolean), asking = 0;
  function some() { return OPEN && !captain() && Object.keys(owned).some(function (id) { return PRE.some(function (p) { return id.indexOf(p + '-') === 0; }); }); }
  function count() {
    won = {};
    if (!some()) return;
    var C = window.BackRoomCosmetics;
    if (C && C.gameItems) { C.gameItems(GAME).forEach(function (it) { if (owned[it.id] || it.give === 'free') won[it.slot + ':' + it.no] = 1; }); return; }
    if (asking) return; asking = 1;
    var s = document.createElement('script'); s.src = BASE + 'cosmetics.js'; s.onload = tell; s.onerror = function () { asking = 0; s.remove(); }; document.head.appendChild(s);
  }
  function any() { return Object.keys(won).length > 0; }
  function has(slot, no) { return !(no > 0) || !OPEN || captain() || won[slot + ':' + no] === 1; }
  function tell() {
    count();
    var now = [OPEN, captain(), Object.keys(owned).sort().join(), any()].join('|');
    if (now === last) return; last = now;
    lists.forEach(fill);
    document.documentElement.classList.toggle('gs-player', OPEN && !captain());
    if (D.gate && K() && K().changed) K().changed();   // the game's own captains.js listeners: its locker opens, shuts or is dressed again
    fns.forEach(function (f) { try { f(); } catch (e) { try { console.error(e); } catch (_) {} } });
  }
  var asked = 0;
  function refresh(force) {
    if (!OPEN) return tell();
    var u = account();
    if (!u || captain()) return set(u, [], false);
    if (u !== who) { var c = read(); set(u, c && c.u === u ? c.o : [], false); force = true; }
    if (!force && Date.now() - asked < 60000) return;
    asked = Date.now();
    fetch(API + 'owned?uids=' + encodeURIComponent(u)).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
      var l = d && d.players && d.players[u]; if (u === account() && Array.isArray(l)) set(u, l, true);
    }).catch(function () {});
  }

  // ---------------- The button ----------------
  var GEM = '<svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" style="vertical-align:-.12em;margin-inline-end:.4em;flex:none;stroke:none"><path d="M8 1 L14 6 L8 15 L2 6 Z" fill="#2FBF71"/><path d="M8 1 L10.5 6 L8 15 L5.5 6 Z" fill="#7CF0B0" opacity=".7"/></svg>';
  var btn = null, pin = null, AFTER = D.after || '#brlb-open';
  function find() { var l = AFTER.split('|'); for (var i = 0; i < l.length; i++) { var e = l[i].trim() && document.querySelector(l[i].trim()); if (e) return e; } return null; }
  function make() {
    var b = document.createElement('button'); b.type = 'button';
    b.innerHTML = GEM + '<span></span>'; b.lastChild.textContent = D.label || 'Shop';
    b.setAttribute('data-no-ad-refresh', ''); b.setAttribute('aria-haspopup', 'dialog');
    b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); open(); });
    // the game's own listeners on the page (tap to start, shoot, steer) never see the button being pressed
    ['pointerdown', 'mousedown', 'touchstart', 'pointerup', 'mouseup', 'touchend'].forEach(function (t) { b.addEventListener(t, function (e) { e.stopPropagation(); }, { passive: true }); });
    return b;
  }
  // the Leaderboard button's own look, as a pill with words or (where that one is a round icon) as an icon
  function dress(b, like, icon) {
    b.style.cssText = like.style.cssText; b.style.visibility = ''; b.style.display = 'inline-flex'; b.style.gap = '0';
    if (icon || !like.querySelector('span')) { b.lastChild.remove(); b.firstChild.style.margin = '0'; b.firstChild.style.width = b.firstChild.style.height = '18px'; b.setAttribute('aria-label', 'Shop'); b.title = 'Shop'; }
    if (icon) { b.style.padding = '0'; b.style.width = b.style.minWidth = '38px'; }
  }
  function place() {
    if (!on()) { if (btn) btn.remove(); if (pin) pin.remove(); return; }
    var a = find(); if (!a) return;
    var board = a.id === 'brlb-open', at = D.at || 'after';
    if (!btn) {
      btn = make(); btn.id = 'gameShopBtn';
      if (board) {
        dress(btn, a);
        var row = a.parentNode; if (row && row.style.position === 'fixed') { row.style.flexWrap = 'wrap'; row.style.maxWidth = 'calc(100vw - 20px)'; }   // the corner row is one button longer now
      }
      else btn.className = D.class !== undefined ? D.class : at === 'append' ? '' : a.className.replace(/\b(on|active|sel|selected|primary|hidden)\b/g, '').trim();
      if (D.icon !== undefined) { btn.lastChild.remove(); btn.firstChild.style.margin = '0'; btn.setAttribute('aria-label', 'Shop'); btn.title = 'Shop'; }
      if (D.inner) { var w = document.createElement('span'); w.className = D.inner; while (btn.firstChild) w.appendChild(btn.firstChild); btn.appendChild(w); }
      if (D.style) btn.style.cssText += ';' + D.style;
    }
    if (at === 'append' ? btn.parentNode !== a : at === 'before' ? btn.nextElementSibling !== a : btn.previousElementSibling !== a) {
      if (at === 'append') a.appendChild(btn); else a.parentNode.insertBefore(btn, at === 'before' ? a : a.nextSibling);
    }
    if (board) {
      if (btn.style.visibility !== a.style.visibility) btn.style.visibility = a.style.visibility;   // a game that hides its Leaderboard button for a moment
      var p = document.getElementById('brlb-pin');
      if (p && !pin) { pin = make(); pin.id = 'gameShopPin'; dress(pin, p, true); p.parentNode.style.flexWrap = 'wrap'; p.parentNode.style.maxWidth = 'calc(100vw - 24px)'; }
      if (p && pin.previousElementSibling !== p) p.parentNode.insertBefore(pin, p.nextSibling);
    }
  }

  // ---------------- The shop over the game ----------------
  var box = null, frame = null, back = null, shows = GAME;
  function open(tab, game) {
    if (box || !on()) return;
    if (typeof game !== 'string' || !game) game = GAME; shows = game;
    try { if (document.exitPointerLock && document.pointerLockElement) document.exitPointerLock(); } catch (e) {}
    back = document.activeElement;
    box = document.createElement('div'); box.id = 'gameShop'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Shop');
    box.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:#0b1026;touch-action:auto';
    frame = document.createElement('iframe'); frame.title = 'Shop'; frame.allow = 'payment';
    frame.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;border:0;display:block;color-scheme:dark';
    frame.src = BASE + 'shop/?in=' + encodeURIComponent(game) + (D.name && game === GAME ? '&name=' + encodeURIComponent(D.name) : '') + (tab && /^[a-z]+$/.test(tab) ? '#' + tab : '');
    frame.addEventListener('load', function () { try { frame.contentWindow.focus(); } catch (e) {} });
    box.appendChild(frame);
    (document.fullscreenElement || document.body).appendChild(box);
    frame.focus();
    try { document.dispatchEvent(new CustomEvent('gameshop', { detail: { open: true } })); } catch (e) {}
  }
  function close() {
    if (!box) return;
    box.remove(); box = frame = null;
    try { if (back && back.isConnected) back.focus({ preventScroll: true }); else window.focus(); } catch (e) {}
    try { document.dispatchEvent(new CustomEvent('gameshop', { detail: { open: false } })); } catch (e) {}
  }
  // "Wear it": the game's own locker, which may only now be loading (this was the player's first look in this game).
  function locker(n) {
    var b = D.locker && document.querySelector(D.locker);
    if (b && b.getClientRects().length) { b.click(); return; }
    if (n > 0) setTimeout(function () { locker(n - 1); }, 250);
  }
  window.addEventListener('message', function (e) {
    if (!frame || e.source !== frame.contentWindow || e.origin !== location.origin || !e.data || typeof e.data.gs !== 'string') return;
    var m = e.data;
    if (m.gs === 'changed' || m.gs === 'wear') { var u = account(); if (OPEN && u && !captain() && Array.isArray(m.owned)) { asked = Date.now(); set(u, m.owned, true); } }
    var w = window.BackRoomWallet; if (w && w.refresh && (m.gs === 'changed' || m.gs === 'close')) w.refresh();   // a game that reads the wallet itself (its own locker)
    if (m.gs === 'close') close();
    else if (m.gs === 'wear') {
      close(); if (m.game !== shows) return;
      // a game that can put the look on by itself says so with preventDefault(); otherwise its locker opens
      if (document.dispatchEvent(new CustomEvent('gameshop:wear', { detail: { id: String(m.id || '') }, cancelable: true }))) locker(16);
    }
  });
  // The page behind gets no keys while the shop is open (they'd steer the game); Escape closes it from either side.
  ['keydown', 'keyup', 'keypress'].forEach(function (t) { window.addEventListener(t, function (e) { if (!box) return; e.stopImmediatePropagation(); if (t === 'keydown' && e.key === 'Escape') { e.preventDefault(); close(); } }, true); });

  window.GameShop = { OPEN: OPEN, LIVE: LIVE, game: GAME, on: on, open: open, close: close, isOpen: function () { return !!box; },
    any: any, has: has, mine: mine, can: can, unlocks: function (name) { return !!D.gate && name === D.gate && any(); }, onChange: function (f) { if (typeof f === 'function') fns.push(f); }, refresh: function () { refresh(true); } };

  if (!GAME) return;                                    // the shop page itself: only OPEN and LIVE are wanted there
  var css = document.createElement('style'); css.textContent = 'html.gs-player .gs-cap{display:none!important}#gameShopBtn{cursor:pointer}'; document.head.appendChild(css);
  function sync() { refresh(); place(); looks(); }
  var looked = false;
  function looks() {
    if (looked || !D.looks || !(on() || (K().test && K().test('locker', GAME + ':locker')))) return;
    looked = true;
    [BASE + 'shop/catalog/' + GAME + '.js', BASE + 'lockerkit.js'].concat(D.looks.split(' ')).forEach(function (src) { var s = document.createElement('script'); s.async = false; s.src = src; document.head.appendChild(s); });
  }
  function start() {
    var k = K(); if (!k) return;
    k.ready.then(sync); k.onChange(sync); if (k.onAccount) k.onAccount(sync);
    // A menu drawn again by the game (or drawn late) gets its button back. Cheap: one look a second, only while there is a shop.
    setInterval(function () { if (on() && !document.hidden) place(); }, 1000);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) refresh(); });
  }
  function boot() {
    if (K()) return start();
    var s = document.createElement('script'); s.src = BASE + 'captains.js'; s.onload = start; document.head.appendChild(s);
  }
  // Not the shop's, but this is the one file every game loads: sound that comes back after leaving the app.
  var snd = document.createElement('script'); snd.src = BASE + 'soundback.js'; document.head.appendChild(snd);
  // Also for every game, on touch screens. First in the head and :where(), so any rule a game has of its own wins:
  //  - two quick taps no longer zoom the page in on an iPhone (pinching still does), and holding a button doesn't pick up its words
  //  - dragging down in a game doesn't pull the page to refresh, which would end it
  //  - a button dims under the finger, in place of the browser's grey flash
  //  - iPhones and iPads: Safari doesn't blow the text up when the phone turns sideways (Android's own text setting is left alone)
  var tap = document.createElement('style'); tap.textContent = '@media (pointer:coarse){:where(html){touch-action:manipulation;-webkit-tap-highlight-color:transparent}:where(html,body){overscroll-behavior-y:none}' +
    ':where(button,[role=button]){-webkit-user-select:none;user-select:none}:where(button,[role=button],a.btn):where(:active:not(:disabled)){filter:brightness(.82)}' +
    '@supports (-webkit-touch-callout:none){:where(html){-webkit-text-size-adjust:100%}}}'; document.head.prepend(tap);
  // A finger can't hover, so phones leave a button's mouse-over look on after a tap, as if it were still chosen. With no mouse
  // those looks are taken out: here, once the page is read, and from any style a script adds later.
  if (window.matchMedia && matchMedia('(hover:none)').matches) {
    var noHover = function (box) {
      for (var i = box.cssRules.length - 1; i >= 0; i--) {
        var r = box.cssRules[i], s = r.selectorText;
        if (!s) { if (r.cssRules) noHover(r); continue; }
        if (s.indexOf(':hover') < 0 || /:not\([^)]*:hover/.test(s)) continue;
        var keep = s.split(/,(?![^(]*\))/).filter(function (x) { return x.indexOf(':hover') < 0; });
        if (keep.length) r.selectorText = keep.join(','); else box.deleteRule(i);
      }
    };
    var sweep = function (el) { if (el && el.sheet && !el._nh) try { noHover(el.sheet); el._nh = 1; } catch (e) {} };   // (a sheet from another site can't be read)
    var sweepAll = function () { document.querySelectorAll('style,link[rel=stylesheet]').forEach(sweep); };
    sweepAll(); document.addEventListener('DOMContentLoaded', sweepAll); window.addEventListener('load', sweepAll);
    if (window.MutationObserver) new MutationObserver(function (l) { l.forEach(function (m) { m.addedNodes.forEach(function (n) { if (n.nodeName === 'STYLE') sweep(n); }); }); }).observe(document.head, { childList: true });
  }
  // The bar around a phone's browser takes the game's own background (the one on html) when the game doesn't name a colour,
  // so a dark game isn't framed in white.
  document.addEventListener('DOMContentLoaded', function () {
    var c = getComputedStyle(document.documentElement).backgroundColor, m;
    if (document.querySelector('meta[name="theme-color"]') || !/^rgb\(/.test(c)) return;
    m = document.createElement('meta'); m.name = 'theme-color'; m.content = c; document.head.appendChild(m);
  });
  // Also for every game: a thumb that starts on a slider and scrolls the page moves the slider first, so sensitivity or volume
  // changed without the player knowing. When the browser takes the touch over to scroll, the slider goes back.
  var held = null, heldAt = '';
  function slider(e) { var r = e.target; return r && r.type === 'range' && e.pointerType === 'touch' ? r : null; }
  window.addEventListener('pointerdown', function (e) { held = slider(e); if (held) heldAt = held.value; }, true);
  window.addEventListener('pointercancel', function (e) {
    var r = slider(e); if (!r || r !== held || r.value === heldAt) return;
    r.value = heldAt; r.dispatchEvent(new Event('input', { bubbles: true }));
  }, true);
  // captains.js is only fetched here once the game itself has loaded.
  if (K()) start(); else if (document.readyState === 'complete') boot(); else window.addEventListener('load', boot);
})();
