/*
 * What the page does for a phone or tablet: the Back key or swipe, the whole screen (Settings > Screen > Full screen, RP.settings.full), and a screen that doesn't go dark in a long scene.
 *   Back (Android's swipe from the edge, two fingers sideways on a Mac): in play it pauses, in a menu it goes to the one before it, on the pause screen or the title it leaves the page.
 *   For that one more entry stands in the browser's history while there is something to go back to. Not inside the phone page, which has its own.
 *   A browser gives the whole screen only for a tap, so with the switch on it is asked for at the first tap of each visit (and after the reload a new graphics setting takes).
 *   Leaving it by hand turns the switch off, or the next tap would bring it back. Where it can't be had (iPhone; inside the phone page, which does it itself) there is no switch.
 */
(function () {
  'use strict';
  var Pg = RP.Page = { awake: null }, D = document, E = D.documentElement, asked = 0, wait = 0, t = 0;
  Pg.can = function () { return RP.touch && window.top === window && !!(D.fullscreenEnabled && E.requestFullscreen || D.webkitFullscreenEnabled && E.webkitRequestFullscreen); };
  Pg.full = function () { return !!(D.fullscreenElement || D.webkitFullscreenElement); };
  function enter() {
    if (Pg.full() || !Pg.can() || performance.now() - asked < 800) return; asked = performance.now();
    try { var q = E.requestFullscreen ? E.requestFullscreen({ navigationUI: 'hide' }) : E.webkitRequestFullscreen(); if (q && q.catch) q.catch(function () {}); } catch (e) {}
  }
  function leave() { if (!Pg.full()) return; try { var q = (D.exitFullscreen || D.webkitExitFullscreen).call(D); if (q && q.catch) q.catch(function () {}); } catch (e) {} }
  function row() { var b = D.getElementById('sFs'), can = Pg.can(); if (!b) return; b.hidden = !can; D.querySelector('label[for=sFs]').hidden = !can; b.checked = !!RP.settings.full; }
  // (left by hand, not because the page went: that one is hidden or gone a moment later)
  function changed() { if (Pg.full() || !RP.settings.full) return; setTimeout(function () { if (Pg.full() || D.hidden || !RP.settings.full) return; RP.settings.full = false; RP.saveSettings(); row(); }, 500); }

  // one entry in the history while there is something to go back to; Back takes it away again and says so
  var H = window.history, more = false, away = false;
  function depth() { var s = RP.Menu.open(); return s ? !/^(title|pause|results|lost)$/.test(s.id) : RP.G.running; }
  function guard() { if (more || away || window.top !== window || !depth()) return; try { H.pushState({ rp: 1 }, ''); more = true; } catch (e) {} }
  function went(e) {
    if (e.state && e.state.rp) { more = true; return; } if (!more) return; more = false; var s = RP.Menu.open();
    if (!depth()) { away = true; setTimeout(function () { away = false; }, 1500); H.back(); } else if (s) RP.Menu.back(); else RP.Game.pause(true);   // (while a place loads neither does anything, and the entry comes back)
  }

  // the screen stays on while you play: let go when paused or away (the browser takes it back by itself when the page is hidden)
  function hold(on) {
    var W = navigator.wakeLock; if (!W || !RP.touch) return;
    if (on && !Pg.awake && performance.now() > wait) { wait = performance.now() + 20000; W.request('screen').then(function (l) { Pg.awake = l; wait = 0; l.addEventListener('release', function () { if (Pg.awake === l) Pg.awake = null; }); }).catch(function () {}); }
    else if (!on && Pg.awake) { var l = Pg.awake; Pg.awake = null; l.release().catch(function () {}); }
  }
  RP.sys.add('page', { order: 95,
    init: function () {
      more = !!(H.state && H.state.rp); window.addEventListener('popstate', went);
      row(); D.addEventListener('click', function () { if (RP.settings.full) enter(); }, true); D.addEventListener('fullscreenchange', changed); D.addEventListener('webkitfullscreenchange', changed);
      RP.on('setting', function (n) { if (n !== 'full') return; asked = 0; if (RP.settings.full) enter(); else leave(); });
    },
    frame: function (dt) { if ((t += dt) < 0.3) return; t = 0; guard(); hold(RP.G.running && !RP.G.paused && !D.hidden); }
  });
})();
