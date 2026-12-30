/*
 * Offline mode: turns on the site's service worker (/sw.js) and shows what works without internet.
 *
 *   <script src="/offline.js" defer></script>      on the home, projects/, productivity/ and engineering/ pages,
 *                                                    the Back Room page and the phone page (any one of them turns it on
 *                                                    for the whole site, installed app included)
 *   <script src="/offline.js" data-note="Offline · …" defer></script>   on a study tool: its own words for the note,
 *                                                    which fades after 6 seconds there
 *   <script src="/offline.js" data-game async></script>   on every game (node .claude/scripts/offline_tag.mjs adds it): no
 *                                                    note over the game, and "old scripts" below
 *
 * - Registers /sw.js for the whole site. From then on, every page and game opened on this device is kept, and opens
 *   again with no internet (see sw.js for what is and isn't kept).
 * - On every visit it sends the worker the list of files this page already loaded (the worker skips ones it has),
 *   so the page itself works offline right away, even on the first visit before the worker was running.
 * - While the device is offline: a small "Offline" note at the bottom of the page, and game cards (the Back Room's
 *   Play buttons and the phone page's tiles, .tile[data-path]) for games not yet kept on this device are faded with
 *   "Not saved offline". Games kept here play as normal; their online modes wait for the connection to come back.
 * - Old scripts, on a game's page: ascoding11.com tells browsers to keep scripts for 4 hours and pages not at all, so after an
 *   update a new page can meet an old script, and the game may not start. The worker prevents that (it checks every script).
 *   Where it isn't in charge yet, or can't be (some private windows and in-app browsers), freshen() below finds the old ones and
 *   opens the page again with the new ones. So no game needs version numbers on its files.
 * Nothing is stored online and nothing is sent anywhere.
 */
(function () {
  if (window.SiteOffline) return;
  window.SiteOffline = true;
  var GAME = !!document.currentScript && document.currentScript.hasAttribute('data-game');
  if (GAME) freshen();
  if (!('serviceWorker' in navigator) || !window.isSecureContext) return;
  var BR = '/e63334287a3deaa3/';
  // A study tool's own words. There the note goes after a few seconds: it would cover the tool's buttons and messages.
  var OWN = document.currentScript && document.currentScript.getAttribute('data-note');

  // One worker for the whole site; registering again from another page just finds the same one.
  // Once the page has finished loading, so the files the worker saves for itself never hold up a first visit.
  new Promise(function (go) { if (document.readyState === 'complete') go(); else window.addEventListener('load', go, { once: true }); }).then(function () {
    return navigator.serviceWorker.register('/sw.js', { scope: '/' });
  }).then(function () {
    return navigator.serviceWorker.ready;
  }).then(function (reg) {
    // Sent on every visit (the worker skips files it already has), so nothing is missed if the page loaded while
    // the worker was still starting up.
    if (!reg.active) return;
    var urls = [location.href.split('#')[0]];
    try { performance.getEntriesByType('resource').forEach(function (r) { urls.push(r.name); }); } catch (e) {}
    reg.active.postMessage({ cache: urls });
  }).catch(function () {});
  if (GAME) return;   // the rest is the note and the cards

  var css = '.off-note{position:fixed;left:50%;bottom:calc(14px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);' +
    'z-index:2147483000;display:flex;align-items:center;gap:8px;box-sizing:border-box;width:max-content;max-width:calc(100vw - 24px);padding:8px 14px;border-radius:999px;' +
    'background:#1d1b26;color:#f2f0ea;border:1px solid rgba(255,255,255,.14);box-shadow:0 6px 24px rgba(0,0,0,.35);' +
    'font:500 13px/1.3 "IBM Plex Sans",system-ui,sans-serif;pointer-events:none}' +
    '.off-note i{width:8px;height:8px;border-radius:50%;background:#f0a23b;flex:none}' +
    '.off-toast{border-radius:14px;width:max-content;max-width:min(360px,calc(100vw - 24px))}' +
    '.off-dim>:not(.off-tag){opacity:.42;filter:grayscale(.7)}' +
    '.off-tag{position:absolute;top:8px;left:50%;transform:translateX(-50%);white-space:nowrap;z-index:3;padding:3px 8px;border-radius:999px;background:#1d1b26;color:#f2f0ea;' +
    'font:600 11px/1.2 "IBM Plex Sans",system-ui,sans-serif;letter-spacing:.02em;pointer-events:none}';
  var note = null, saved = {}, obs = null, timer = 0;

  function cached(path) {
    if (path in saved) return Promise.resolve(saved[path]);
    return caches.match(path, { ignoreVary: true }).then(function (r) { return (saved[path] = !!r); }).catch(function () { return true; });
  }
  function cards() {
    var out = [];
    document.querySelectorAll('a.btn.primary[href^="' + BR + '"]').forEach(function (a) {
      var c = a.closest('article') || a;
      out.push([c, a.getAttribute('href').split(/[?#]/)[0]]);
    });
    document.querySelectorAll('.tile[data-path]').forEach(function (t) {
      var p = t.getAttribute('data-path');
      if (p && p.charAt(0) === '/') out.push([t, p.split(/[?#]/)[0]]);
    });
    return out;
  }
  function mark() {
    cards().forEach(function (pair) {
      var el = pair[0];
      if (el.hasAttribute('data-off')) return;
      el.setAttribute('data-off', '');
      cached(pair[1]).then(function (ok) {
        if (ok || navigator.onLine) return;
        el.classList.add('off-dim');
        if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
        var t = document.createElement('span'); t.className = 'off-tag'; t.textContent = 'Not saved offline';
        el.appendChild(t);
      });
    });
  }
  function unmark() {
    document.querySelectorAll('[data-off]').forEach(function (el) { el.removeAttribute('data-off'); el.classList.remove('off-dim'); });
    document.querySelectorAll('.off-tag').forEach(function (t) { t.remove(); });
  }
  // Spanish for the Back Room (lang.js translates these as they appear).
  var ES = { 'Offline \u00b7 games you\u2019ve played here still work': 'Sin conexi\u00f3n \u00b7 los juegos que ya jugaste aqu\u00ed siguen funcionando',
    'Not saved offline': 'No guardado sin conexi\u00f3n',
    'This game isn\u2019t saved on this device yet. Play it once with internet and it will work offline after that.': 'Este juego todav\u00eda no est\u00e1 guardado en este dispositivo. J\u00fagalo una vez con internet y despu\u00e9s funcionar\u00e1 sin conexi\u00f3n.' };
  var MSG = 'This game isn\u2019t saved on this device yet. Play it once with internet and it will work offline after that.';
  function update() {
    if (window.BackRoomLang && !update.es) { update.es = 1; try { BackRoomLang.add(ES); } catch (e) {} }
    if (!document.getElementById('off-css')) {
      var s = document.createElement('style'); s.id = 'off-css'; s.textContent = css; document.head.appendChild(s);
    }
    if (navigator.onLine) {
      if (note) { note.remove(); note = null; }
      var ot = document.querySelector('.off-toast'); if (ot) ot.remove();
      if (obs) { obs.disconnect(); obs = null; }
      unmark(); saved = {};
      return;
    }
    if (window.top === window && !note) {
      note = document.createElement('div'); note.className = 'off-note'; note.setAttribute('role', 'status');
      var dot = document.createElement('i'), txt = document.createElement('span');
      txt.textContent = OWN || 'Offline \u00b7 games you\u2019ve played here still work';
      note.append(dot, txt); document.body.appendChild(note);
      if (OWN) setTimeout(function (n) { n.style.transition = 'opacity .4s'; n.style.opacity = 0; }, 6000, note);
    }
    mark();
    // The home page swaps the Back Room in later, and the phone page draws its tiles from script: mark new cards too.
    if (!obs) {
      obs = new MutationObserver(function () { clearTimeout(timer); timer = setTimeout(mark, 150); });
      obs.observe(document.body, { childList: true, subtree: true });
    }
  }
  // While offline, a tap on a faded game says why instead of opening an empty page.
  var toastT = 0;
  document.addEventListener('click', function (e) {
    if (navigator.onLine || !e.target.closest) return;
    var el = e.target.closest('.off-dim');
    if (!el) return;
    e.preventDefault(); e.stopImmediatePropagation();
    var t = document.querySelector('.off-toast');
    if (!t) { t = document.createElement('div'); t.className = 'off-note off-toast'; t.setAttribute('role', 'alert'); document.body.appendChild(t); }
    t.textContent = window.BackRoomLang ? BackRoomLang.t(MSG) : MSG;
    t.style.bottom = 'calc(62px + env(safe-area-inset-bottom,0px))';
    clearTimeout(toastT); toastT = setTimeout(function () { t.remove(); }, 3500);
  }, true);
  window.addEventListener('online', update);
  window.addEventListener('offline', update);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', update); else update();

  // Every script, style and JSON file this page took from the browser's own store without asking the server (one that came over the
  // network is new, and costs nothing here) is compared with the server's. If one was old, the page opens again: by then the store
  // holds the new ones. It doesn't pull the page away from somebody who has begun to play (a press, a key, a gamepad, or the party pressing
  // Join for them: a click made by a script), unless a script of the page failed while starting (up to 10 seconds after loading). After 30 seconds only a page that
  // failed and that nobody has touched opens again, so a slow connection still gets a working game.
  function freshen() {
    if (!window.PerformanceObserver || !window.fetch || (navigator.serviceWorker && navigator.serviceWorker.controller)) return;
    var seen = {}, checking = 0, old = false, used = false, failed = false, late = false, begun = false, gone = false, KEY = 'fresh:' + location.pathname;
    var tag = function (r) { return (r.headers.get('etag') || '').replace(/^W\//, ''); };
    var drop = function (r) { if (r.body && r.body.cancel) r.body.cancel().catch(function () {}); };
    function check(url) {
      return fetch(url, { cache: 'only-if-cached', mode: 'same-origin' }).then(function (a) {
        if (!a.ok) return;
        return fetch(url, { cache: 'no-cache' }).then(function (b) {
          if (!b.ok || (tag(a) && tag(a) === tag(b))) { drop(a); drop(b); return; }
          return Promise.all([a.text(), b.text()]).then(function (t) { if (t[0] !== t[1]) old = true; });
        });
      }).catch(function () { /* no connection, or not in the store after all */ });
    }
    function look(list) {
      list.getEntries().forEach(function (r) {
        var u = new URL(r.name, location.href);
        if (seen[u.href] || u.origin !== location.origin || !/\.(m?js|css|json)$/i.test(u.pathname) || r.transferSize > 0 || r.workerStart > 0) return;
        seen[u.href] = 1; checking++;
        check(u.href).then(function () { checking--; done(); });
      });
    }
    function done() {
      if (!old || checking || gone || document.readyState !== 'complete' || (used && !failed) || (late && (used || !failed))) return;
      try {   // twice a minute at most, whatever the browser's store does
        var now = Date.now(), before = (sessionStorage.getItem(KEY) || '').split(',').filter(function (t) { return now - t < 6e4; });
        if (before.length > 1) return;
        sessionStorage.setItem(KEY, before.concat(now).join(','));
      } catch (e) { return; }
      gone = true;
      // This page stays live until the server answers. With its buttons off, the party (party.js, autoJoin) waits and presses Join on
      // the new page instead of this one. autocomplete: so Firefox doesn't bring them back switched off.
      document.querySelectorAll('button').forEach(function (b) { b.setAttribute('autocomplete', 'off'); b.disabled = true; });
      location.reload();
    }
    ['pointerdown', 'keydown', 'click', 'gamepadconnected'].forEach(function (n) { window.addEventListener(n, function () { used = true; }, { capture: true, once: true }); });
    window.addEventListener('error', function (e) { if (!begun && e.filename && e.filename.indexOf(location.origin) === 0) { failed = true; done(); } });
    try { new PerformanceObserver(look).observe({ type: 'resource', buffered: true }); } catch (e) { return; }
    var loaded = function () { setTimeout(done, 0); setTimeout(function () { begun = true; }, 1e4); setTimeout(function () { late = true; }, 3e4); };
    if (document.readyState === 'complete') loaded(); else window.addEventListener('load', loaded, { once: true });
  }
})();
