/* Starts Threeline: the renderer, input, the display and the title. ?ch=1..5 or ?ch=patrol opens a chapter straight away (&cp=n from a save point), ?test leaves the frame loop to the tests. */
(function () {
  'use strict';
  var T3 = THREE, $ = function (id) { return document.getElementById(id); }, cv = $('view'), q = new URLSearchParams(location.search); window.__tl = { ready: false };
  function fail(e) { console.error(e && e.stack || e); __tl.err = String(e && e.message || e); $('load').querySelector('b').textContent = TL.t('This game needs WebGL 2'); $('load').querySelector('small').textContent = TL.t('Try another browser, or turn on hardware acceleration.'); }
  if (TL.test) TL.Main.go = function () {};
  try { TL.R.init(cv); } catch (e) { fail(e); return; }
  document.body.classList.toggle('touch', TL.touch); TL.In.init(cv); if (TL.Hud) TL.Hud.init($('hud')); if (TL.Menu) TL.Menu.init($('screens')); else TL.Menu = { play: function (id) { TL.Main.start(TL.Levels[id](), {}).then(function () { $('load').classList.remove('on'); $('load').style.display = 'none'; }).catch(fail); } }; if (TL.Touch) TL.Touch.init($('touch'));
  function sound() { if (TL.Audio) TL.Audio.init(); } ['pointerdown', 'keydown', 'touchend'].forEach(function (e) { window.addEventListener(e, sound, { passive: true }); });
  document.addEventListener('visibilitychange', function () { if (TL.Audio && TL.Audio.ok) TL.Audio.hold(document.hidden || TL.G.paused && TL.Menu.at === 'pause'); });
  window.addEventListener('error', function (e) { __tl.err = (e.error && e.error.stack) || e.message; });
  new Promise(function (ok, no) { new T3.TextureLoader().load('assets/fx/atlas.webp?v=' + TL.ASSET_V, ok, undefined, no); }).then(function (t) {
    TL.FX.init(t); var ch = q.get('ch'); __tl.ready = true; if (ch && (TL.Levels[ch] || TL.Levels[+ch])) return TL.Menu.play(+ch || ch, +q.get('cp') || 0); TL.Menu.title();
  }).catch(fail);
})();
