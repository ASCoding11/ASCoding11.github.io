/* Starts Stormrig: the renderer, input, the display and the title. ?ch=1..5 or ?ch=patrol opens a chapter straight away (&cp=n from a save point), ?test leaves the frame loop to the tests. */
(function () {
  'use strict';
  var T3 = THREE, $ = function (id) { return document.getElementById(id); }, cv = $('view'), q = new URLSearchParams(location.search); window.__sr = { ready: false };
  function fail(e) { console.error(e && e.stack || e); if (SR.Wait.up()) return SR.Wait.fail('This game needs WebGL 2, which is switched off here. Try another browser, or turn on hardware acceleration.'); $('load').querySelector('b').textContent = SR.t('This game needs WebGL 2'); $('load').querySelector('small').textContent = SR.t('Try another browser, or turn on hardware acceleration.'); }
  if (SR.test) SR.Main.go = function () {}; else window.LoadScreen.step('Lighting the lamp');
  try { SR.R.init(cv); } catch (e) { fail(e); return; }
  document.body.classList.toggle('touch', SR.touch); SR.Touch.init($('touch')); SR.In.init(cv); SR.Hud.init($('hud')); SR.Menu.init($('screens'));
  SR.R.watchLoss(cv, SR.Menu.lost);
  function sound() { SR.Audio.init(); } ['pointerdown', 'keydown', 'touchend'].forEach(function (e) { window.addEventListener(e, sound, { passive: true }); });
  document.addEventListener('visibilitychange', function () { if (SR.Audio.ok) SR.Audio.hold(document.hidden || SR.G.paused && /^(pause|ready|set|ctl|jam)$/.test(SR.Menu.at)); });
  window.addEventListener('error', function (e) { __sr.err = (e.error && e.error.stack) || e.message; });
  function pic(name) { return new Promise(function (ok, no) { new T3.TextureLoader().load('assets/fx/' + name + '.webp?v=' + SR.ASSET_V, ok, undefined, no); }); }
  function maybe(name) { return pic(name).catch(function () { return null; }); }
  Promise.all([pic('atlas'), maybe('foam'), maybe('cloud'), maybe('blow')]).then(function (t) {
    if (t[1]) SR.Water.pic = t[1].image; if (t[2]) SR.R.cloudPic(t[2].image); SR.FX.init(t[0], t[3]); var ch = q.get('ch'); __sr.ready = true; SR.Main.go();   // (the title needs the loop too: Esc, and a pad)
    if (ch && (SR.Levels[ch] || SR.Levels[+ch])) return SR.Menu.play(+ch || ch, +q.get('cp') || 0); SR.Menu.title();
  }).catch(fail);
})();
