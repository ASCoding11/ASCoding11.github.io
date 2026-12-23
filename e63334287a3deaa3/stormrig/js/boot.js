/* Starts Stormrig: the renderer, input, the display and the title. ?ch=1..5 or ?ch=patrol opens a chapter straight away (&cp=n from a save point), ?test leaves the frame loop to the tests. */
(function () {
  'use strict';
  var T3 = THREE, $ = function (id) { return document.getElementById(id); }, cv = $('view'), q = new URLSearchParams(location.search); window.__sr = { ready: false };
  function fail(e) { console.error(e && e.stack || e); $('load').querySelector('b').textContent = SR.t('This game needs WebGL 2'); $('load').querySelector('small').textContent = SR.t('Try another browser, or turn on hardware acceleration.'); }
  if (SR.test) SR.Main.go = function () {};
  try { SR.R.init(cv); } catch (e) { fail(e); return; }
  document.body.classList.toggle('touch', SR.touch); SR.In.init(cv); SR.Hud.init($('hud')); SR.Menu.init($('screens')); if (SR.Touch) SR.Touch.init($('touch'));
  function sound() { SR.Audio.init(); } ['pointerdown', 'keydown', 'touchend'].forEach(function (e) { window.addEventListener(e, sound, { passive: true }); });
  document.addEventListener('visibilitychange', function () { if (SR.Audio.ok) SR.Audio.hold(document.hidden || SR.G.paused && SR.Menu.at === 'pause'); });
  window.addEventListener('error', function (e) { __sr.err = (e.error && e.error.stack) || e.message; });
  new Promise(function (ok, no) { new T3.TextureLoader().load('assets/fx/atlas.webp?v=' + SR.ASSET_V, ok, undefined, no); }).then(function (t) {
    SR.FX.init(t); var ch = q.get('ch'); __sr.ready = true; if (ch && (SR.Levels[ch] || SR.Levels[+ch])) return SR.Menu.play(+ch || ch, +q.get('cp') || 0); SR.Menu.title();
  }).catch(fail);
})();
