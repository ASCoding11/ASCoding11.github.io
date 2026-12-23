/* Starts Groundbreaker: the renderer, input, the display and the title. ?ch=1..5 opens a chapter straight away (&cp=n from a save point), ?test leaves the frame loop to the tests. */
(function () {
  'use strict';
  var T3 = THREE, $ = function (id) { return document.getElementById(id); }, cv = $('view'), q = new URLSearchParams(location.search); window.__gb = { ready: false };
  function fail(e) { console.error(e && e.stack || e); __gb.err = String(e && e.stack || e); $('load').querySelector('b').textContent = GB.t('This game needs WebGL 2'); $('load').querySelector('small').textContent = GB.t('Try another browser, or turn on hardware acceleration.'); }
  if (GB.test) GB.Main.go = function () {};
  try { GB.R.init(cv); } catch (e) { fail(e); return; }
  document.body.classList.toggle('touch', GB.touch); GB.In.init(cv); GB.Hud.init($('hud')); GB.Menu.init($('screens')); if (GB.Touch) GB.Touch.init($('touch'));
  function sound() { GB.Audio.init(); } ['pointerdown', 'keydown', 'touchend'].forEach(function (e) { window.addEventListener(e, sound, { passive: true }); });
  document.addEventListener('visibilitychange', function () { if (GB.Audio.ok) GB.Audio.hold(document.hidden || GB.G.paused && GB.Menu.at === 'pause'); });
  window.addEventListener('error', function (e) { __gb.err = (e.error && e.error.stack) || e.message; });
  new Promise(function (ok, no) { new T3.TextureLoader().load('assets/fx/atlas.webp?v=' + GB.ASSET_V, ok, undefined, no); }).then(function (t) {
    GB.FX.init(t); var ch = q.get('ch'); __gb.ready = true; if (ch && (GB.Levels[ch] || GB.Levels[+ch])) { GB.G.fromUrl = 1; return GB.Menu.play(+ch || ch, +q.get('cp') || 0); }; GB.Menu.title();
  }).catch(fail);
})();
