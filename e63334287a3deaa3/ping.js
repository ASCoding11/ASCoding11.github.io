/*
 * Check your ping (Back Room page, home page Back Room and phone page): how long a message takes to reach the game
 * server the real-time online games use (netrelay-config.js) and come back, in milliseconds.
 *
 * THE SETTING. Every empty element with `data-ping` (both pages have one in the header) is filled with a small box: a
 * Check ping button that measures and says what the number means, and a "Show ping in games" switch, saved in
 * this browser as localStorage `ping:v1` = '1' (no key: off). Nothing is measured until the button is pressed.
 *
 * IN A GAME. netrelay-config.js, which every game on the relay loads, loads this file when the switch is on, and a game
 * page (no `data-ping` in it) gets a small "42 ms" label in a free corner. It can't be clicked, so it never takes a tap
 * from the game, and it only listens on its own: nothing about how a game talks to the server changes.
 *
 * HOW IT MEASURES. It times small requests to the relay's own /time address (what netrelay.js sets its clock by), which
 * needs no sign-in and sends nothing about the player. The first one also opens the connection, so it isn't counted.
 */
(function () {
  'use strict';
  if (window.PingCheck) return;
  var KEY = 'ping:v1', BASE = '/e63334287a3deaa3/', EVERY = 5000, WAIT = 4000, TRIES = 7;

  function on() { try { return localStorage.getItem(KEY) === '1'; } catch (e) { return false; } }
  function save(v) { try { if (v) localStorage.setItem(KEY, '1'); else localStorage.removeItem(KEY); } catch (e) {} }

  // ---------------- Measuring ----------------
  var jsP = {};
  function loadJs(src) {
    return jsP[src] || (jsP[src] = new Promise(function (ok, no) {
      var s = document.createElement('script'); s.src = src; s.onload = ok;
      s.onerror = function () { delete jsP[src]; s.remove(); no(new Error('load')); };
      document.head.appendChild(s);
    }));
  }
  // The relay's address, from its one home (netrelay-config.js): '' when the relay is switched off there.
  function address() {
    return Promise.resolve(window.NetRelay || loadJs(BASE + 'netrelay.js')).then(function () {
      return window.RELAY_ROOMS || loadJs(BASE + 'netrelay-config.js');
    }).then(function () {
      if (!window.NetRelay || !NetRelay.enabled) return '';
      return new URL(String(NetRelay.database(null, function () { return true; }).ref('rooms/ping'))).origin;
    });
  }
  var n = 0;
  // One round trip in ms; rejects when nothing comes back in time. The browser's own timing of the request is used when
  // there is one, since a busy game can be a frame or two late in hearing about the answer.
  function once(base) {
    var url = base + '/time?ping=' + Date.now().toString(36) + (n++), c = new AbortController(), t0 = performance.now();
    var to = setTimeout(function () { c.abort(); }, WAIT);
    return fetch(url, { cache: 'no-store', signal: c.signal }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      var ms = performance.now() - t0;
      return r.text().then(function () {
        var e = performance.getEntriesByName(url)[0];
        return e && e.duration > 0 && e.duration < ms ? e.duration : ms;
      });
    }).finally(function () { clearTimeout(to); });
  }
  function middle(a) { a = a.slice().sort(function (x, y) { return x - y; }); return a[a.length >> 1]; }
  // { ms, swing } from several round trips one after another (swing: the usual gap between one and the next), or null
  // when the server can't be reached. Rejects with 'off' when the relay is switched off.
  function check() {
    return address().then(function (base) {
      if (!base) throw new Error('off');
      var got = [], lost = 0, i = 0;
      return (function go() {
        if (i++ > TRIES || lost > 2) return Promise.resolve();
        return once(base).then(function (ms) { if (i > 1) got.push(ms); }, function () { lost++; }).then(go);
      })().then(function () {
        if (got.length < 3) return null;
        var gaps = got.slice(1).map(function (v, k) { return Math.abs(v - got[k]); });
        return { ms: Math.round(middle(got)), swing: Math.round(gaps.reduce(function (a, b) { return a + b; }, 0) / gaps.length), lost: lost };
      });
    });
  }
  function grade(ms) { return ms <= 60 ? 0 : ms <= 120 ? 1 : ms <= 200 ? 2 : 3; }
  var COLOR = ['#3ecf8e', '#a3d63f', '#f5b83d', '#ff6b5e'];

  // ---------------- The setting ----------------
  var SAYS = ['Great. Online games will feel instant.', 'Good. Online games will feel smooth.',
    'OK. Fast games may feel a little late.', 'Slow. Other players will react a moment late.'];
  var ICON = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true">' +
    '<path d="M4 20v-4M9.3 20v-8M14.6 20V8M20 20V4"/></svg>';

  function addSpanish(k) {
    if (!window.BackRoomLang) { if (k < 100) setTimeout(function () { addSpanish(k + 1); }, 100); return; }
    BackRoomLang.add({
      'Ping': 'Ping', 'Check ping': 'Medir ping', 'Check again': 'Medir otra vez', 'Checking…': 'Midiendo…',
      'Show ping in games': 'Mostrar ping en los juegos',
      'How fast you reach our game server. Lower is better.': 'Qué tan rápido llegas a nuestro servidor de juegos. Cuanto más bajo, mejor.',
      'Great. Online games will feel instant.': 'Excelente. Los juegos en línea se sentirán instantáneos.',
      'Good. Online games will feel smooth.': 'Bien. Los juegos en línea se sentirán fluidos.',
      'OK. Fast games may feel a little late.': 'Aceptable. Los juegos rápidos pueden sentirse con un poco de retraso.',
      'Slow. Other players will react a moment late.': 'Lento. Los demás jugadores reaccionarán con un momento de retraso.',
      'It jumps around a lot, so games may stutter. Try moving closer to your Wi-Fi.': 'Varía mucho, así que los juegos pueden trabarse. Prueba acercarte a tu Wi-Fi.',
      'The server is near New York, so it’s higher from far away.': 'El servidor está cerca de Nueva York, así que desde lejos es más alto.',
      'You’re offline. Connect to the internet and check again.': 'No tienes conexión. Conéctate a internet y vuelve a medir.',
      'Couldn’t reach the game server. Your network may be blocking it.': 'No se pudo llegar al servidor de juegos. Puede que tu red lo esté bloqueando.',
      'The game server is switched off right now.': 'El servidor de juegos está apagado en este momento.'
    });
  }

  function style() {
    var css = document.createElement('style');
    css.textContent =
      '.png{display:flex;flex-wrap:wrap;align-items:center;gap:10px 14px;margin:12px 0 0;padding:10px 14px;background:var(--panel,#fff);color:var(--ink,#111);' +
        'border:1px solid var(--line,#ccc);border-radius:14px;box-sizing:border-box;max-width:100%;font-size:14px;line-height:1.4}' +
      '.png-ic{flex:none;display:inline-flex;color:var(--png-c,var(--ink-2,#666))}' +
      '.png-tx{flex:1 1 220px;min-width:0}' +
      '.png-tx b{font-weight:600;margin-right:8px;font-variant-numeric:tabular-nums}' +
      '.png-tx span{color:var(--ink-2,#666)}' +
      '.png button{flex:none;font:inherit;font-weight:600;min-height:40px;min-width:118px;padding:0 14px;border-radius:10px;border:1px solid var(--line,#ccc);' +
        'background:var(--panel-2,#eee);color:var(--ink,#111);cursor:pointer}' +
      '.png button[aria-disabled="true"]{opacity:.65;cursor:default}' +
      '.png label{flex:none;display:inline-flex;align-items:center;gap:8px;min-height:40px;cursor:pointer}' +
      '.png input{width:18px;height:18px;margin:0;accent-color:var(--accent,#1D6A4B)}' +
      '.png button:focus-visible,.png input:focus-visible{outline:2px solid var(--accent,#1D6A4B);outline-offset:2px}' +
      '@media (hover:hover) and (pointer:fine){.png button:not([aria-disabled="true"]):hover{border-color:var(--ink-3,#888)}}';
    document.head.appendChild(css);
  }

  function fill(el) {
    if (el.firstChild) return;
    if (!style.done) { style.done = 1; style(); }
    el.classList.add('png');
    el.innerHTML = '<span class="png-ic">' + ICON + '</span>' +
      '<div class="png-tx" role="status"><b>Ping</b> <span>How fast you reach our game server. Lower is better.</span> <span></span></div>' +
      '<button type="button">Check ping</button>' +
      '<label><input type="checkbox"><span>Show ping in games</span></label>';
    var num = el.querySelector('b'), say = el.querySelector('.png-tx span'), far = say.nextElementSibling, btn = el.querySelector('button'), box = el.querySelector('input'), busy = false;
    function show(title, text, g, more) {
      num.textContent = title; say.textContent = text; far.textContent = more || '';
      if (g == null) el.style.removeProperty('--png-c'); else el.style.setProperty('--png-c', COLOR[g]);
    }
    box.checked = on();
    box.addEventListener('change', function () { save(box.checked); });
    window.addEventListener('storage', function (e) { if (e.key === KEY || e.key === null) box.checked = on(); });
    btn.addEventListener('click', function () {
      if (busy) return;   // (not `disabled`: that would drop the keyboard's place on the page)
      if (navigator.onLine === false) return show('Ping', 'You’re offline. Connect to the internet and check again.', 3);
      busy = true; btn.setAttribute('aria-disabled', 'true'); btn.textContent = 'Checking…';
      check().then(function (r) {
        if (!r) return show('Ping', 'Couldn’t reach the game server. Your network may be blocking it.', 3);
        var g = grade(r.ms), jumpy = r.lost || r.swing > Math.max(25, r.ms * .4);
        show(r.ms + ' ms', jumpy ? 'It jumps around a lot, so games may stutter. Try moving closer to your Wi-Fi.' : SAYS[g], jumpy ? Math.max(g, 2) : g,
          g > 1 && !jumpy ? 'The server is near New York, so it’s higher from far away.' : '');
      }, function (e) {
        show('Ping', e && e.message === 'off' ? 'The game server is switched off right now.' : 'Couldn’t reach the game server. Your network may be blocking it.', 3);
      }).then(function () { busy = false; btn.removeAttribute('aria-disabled'); btn.textContent = 'Check again'; });
    });
  }

  // ---------------- In a game: the label ----------------
  var SPOTS = ['left:8px;top:8px', 'right:8px;top:8px', 'left:8px;bottom:8px', 'right:8px;bottom:8px', 'left:50%;bottom:8px;transform:translateX(-50%)',
    'left:8px;top:50%', 'right:8px;top:50%'];
  function gameLabel() {
    var el = document.createElement('div'), last = [], spot = -1, hits = 0, timer = 0, going = false, base = '';
    el.id = 'ping-label'; el.setAttribute('data-noi18n', ''); el.setAttribute('aria-hidden', 'true');
    function put(i) {
      spot = i;
      el.style.cssText = 'position:fixed;z-index:2147483000;pointer-events:none;display:flex;align-items:center;gap:6px;padding:3px 8px;border-radius:999px;' +
        'background:rgba(8,10,14,.72);color:#fff;font:600 14px/1.3 system-ui,sans-serif;font-variant-numeric:tabular-nums;white-space:nowrap;' +
        'margin:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);' + SPOTS[i];
    }
    // Is there something of the game's (words, a button, a picture, a small map) where the label is now?
    function covered() {
      var r = el.getBoundingClientRect(), big = innerWidth * innerHeight * .3, all = document.body.getElementsByTagName('*');
      for (var i = 0; i < all.length; i++) {
        var x = all[i]; if (x === el || el.contains(x)) continue;
        var q = x.getBoundingClientRect();
        if (!q.width || !q.height || q.width * q.height > big || q.left >= r.right || q.right <= r.left || q.top >= r.bottom || q.bottom <= r.top) continue;
        var words = false;
        for (var c = x.firstChild; c && !words; c = c.nextSibling) words = c.nodeType === 3 && /\S/.test(c.data);
        if (!words && !/^(BUTTON|INPUT|SELECT|IMG|CANVAS|SVG|A)$/i.test(x.tagName)) {
          var s = getComputedStyle(x), m = /^rgba?\((?:[\d.]+,\s*){3}([\d.]+)\)$/.exec(s.backgroundColor);
          if (s.backgroundImage === 'none' && m && +m[1] < .05) continue;
        }
        if (!x.checkVisibility || x.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return true;
      }
      return false;
    }
    // The first free spot. Once it has one, it only moves when that one is taken twice in a row, so a passing message doesn't push it about.
    function place(now) {
      if (spot >= 0 && !covered()) { hits = 0; return; }
      if (spot >= 0 && !now && ++hits < 2) return;
      hits = 0; var was = Math.max(spot, 0);
      for (var i = 0; i < SPOTS.length; i++) { put(i); if (!covered()) return; }
      put(was);
    }
    function home() { var f = document.fullscreenElement; return f && f !== document.documentElement && !/^(CANVAS|VIDEO|IFRAME)$/.test(f.tagName) ? f : document.body; }
    function draw(ms) {
      el.innerHTML = '<i style="width:8px;height:8px;border-radius:50%;background:' + COLOR[ms == null ? 3 : grade(ms)] + '"></i><span>' + (ms == null ? '– ms' : Math.round(ms) + ' ms') + '</span>';
      if (!el.isConnected) { put(0); home().appendChild(el); spot = 0; place(true); } else place(false);
    }
    function tick() {
      clearTimeout(timer);
      if (going || document.hidden) return;   // a hidden page stops; coming back starts it again
      going = true;
      once(base).then(function (ms) { last.push(ms); if (last.length > 3) last.shift(); draw(middle(last)); }, function () { last = []; if (!document.hidden) draw(null); })
        .then(function () { going = false; timer = setTimeout(tick, EVERY); });
    }
    address().then(function (b) {
      if (!b) return;
      base = b;
      document.addEventListener('visibilitychange', tick);
      document.addEventListener('fullscreenchange', function () { if (el.isConnected) { home().appendChild(el); place(true); } });
      window.addEventListener('resize', function () { if (el.isConnected) place(true); });
      once(base).catch(function () {}).then(tick);   // the first one opens the connection
    }, function () {});
  }

  window.PingCheck = { check: check, on: on };
  function start() {
    var boxes = document.querySelectorAll('[data-ping]');
    if (boxes.length) { addSpanish(0); [].forEach.call(boxes, fill); }
    else if (on()) gameLabel();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
