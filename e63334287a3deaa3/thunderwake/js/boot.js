/* Starts Thunderwake: the renderer, input, the display and the title. ?ch=1..5 or ?ch=patrol opens a chapter straight away (&cp=n from a save point), ?test leaves the frame loop to the tests. */
(function () {
  'use strict';
  var T3 = THREE, $ = function (id) { return document.getElementById(id); }, cv = $('view'), q = new URLSearchParams(location.search); window.__tw = { ready: false };
  function fail(e) { console.error(e && e.stack || e); $('load').querySelector('b').textContent = TW.t('This game needs WebGL 2'); $('load').querySelector('small').textContent = TW.t('Try another browser, or turn on hardware acceleration.'); }
  if (TW.test) TW.Main.go = function () {};
  try { TW.R.init(cv); } catch (e) { fail(e); return; }
  document.body.classList.toggle('touch', TW.touch); TW.In.init(cv); TW.Hud.init($('hud')); TW.Menu.init($('screens')); if (TW.Touch) TW.Touch.init($('touch'));
  function sound() { TW.Audio.init(); } ['pointerdown', 'keydown', 'touchend'].forEach(function (e) { window.addEventListener(e, sound, { passive: true }); });
  document.addEventListener('visibilitychange', function () { if (TW.Audio.ok) TW.Audio.hold(document.hidden || TW.G.paused && TW.Menu.at === 'pause'); });
  window.addEventListener('error', function (e) { __tw.err = (e.error && e.error.stack) || e.message; });
  new Promise(function (ok, no) { new T3.TextureLoader().load('assets/fx/atlas.webp?v=' + TW.ASSET_V, ok, undefined, no); }).then(function (t) {
    TW.FX.init(t); var ch = q.get('ch'); __tw.ready = true; if (ch && (TW.Levels[ch] || TW.Levels[+ch])) return TW.Menu.play(+ch || ch, +q.get('cp') || 0); TW.Menu.title();
  }).catch(fail);
})();
