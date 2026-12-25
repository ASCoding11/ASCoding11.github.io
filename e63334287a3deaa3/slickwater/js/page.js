/*
 * What the page does for a phone or tablet: the whole screen (Settings > Screen > Full screen, RP.settings.full), and a screen that doesn't go dark in a long scene.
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

  // the screen stays on while you play: let go when paused or away (the browser takes it back by itself when the page is hidden)
  function hold(on) {
    var W = navigator.wakeLock; if (!W || !RP.touch) return;
    if (on && !Pg.awake && performance.now() > wait) { wait = performance.now() + 20000; W.request('screen').then(function (l) { Pg.awake = l; wait = 0; l.addEventListener('release', function () { if (Pg.awake === l) Pg.awake = null; }); }).catch(function () {}); }
    else if (!on && Pg.awake) { var l = Pg.awake; Pg.awake = null; l.release().catch(function () {}); }
  }
  RP.sys.add('page', { order: 95,
    init: function () {
      row(); D.addEventListener('click', function () { if (RP.settings.full) enter(); }, true); D.addEventListener('fullscreenchange', changed); D.addEventListener('webkitfullscreenchange', changed);
      RP.on('setting', function (n) { if (n !== 'full') return; asked = 0; if (RP.settings.full) enter(); else leave(); });
    },
    frame: function (dt) { if ((t += dt) < 1) return; t = 0; hold(RP.G.running && !RP.G.paused && !D.hidden); }
  });
})();
