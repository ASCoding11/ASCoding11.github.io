/* Starts Threeline: the renderer, input, the display and the title. ?ch=1..5 or ?ch=patrol opens a chapter straight away (&cp=n from a save point), ?test leaves the frame loop to the tests. */
(function () {
  'use strict';
  var T3 = THREE, $ = function (id) { return document.getElementById(id); }, cv = $('view'), q = new URLSearchParams(location.search); window.__tl = { ready: false };
  function fail(e, gl) { console.error(e && e.stack || e); __tl.err = String(e && e.message || e); $('load').classList.add('on'); $('load').querySelector('b').textContent = TL.t(gl ? 'This game needs WebGL 2' : 'That did not load'); $('load').querySelector('small').textContent = TL.t(gl ? 'Try another browser, or turn on hardware acceleration.' : 'Check the connection and try again.'); }
  if (window.TL_SPANISH) TL_SPANISH(); if (TL.test) TL.Main.go = function () {};
  try { TL.R.init(cv); } catch (e) { fail(e, true); return; }
  document.body.classList.toggle('touch', TL.touch); TL.Touch.init($('touch')); TL.In.init(cv); TL.Hud.init($('hud')); TL.Menu.init($('screens'));
  function sound() { if (TL.Audio) TL.Audio.init(); } ['pointerdown', 'keydown', 'touchend'].forEach(function (e) { window.addEventListener(e, sound, { passive: true }); });
  // a phone that is short of memory takes the graphics back, often while you are in another app. The game waits; mostly they are given back (three.js then
  // makes everything again by itself). If not, a page opened afresh gets them, and it comes back to the save point: 'threeline:back', read once
  cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); TL.R.lost = true; TL.Menu.lost(); }); cv.addEventListener('webglcontextrestored', function () { TL.R.lost = false; TL.R.back(); TL.Menu.found(); });
  window.addEventListener('error', function (e) { __tl.err = (e.error && e.error.stack) || e.message; });
  new Promise(function (ok, no) { new T3.TextureLoader().load('assets/fx/atlas.webp?v=' + TL.ASSET_V, ok, undefined, no); }).then(function (t) {
    TL.FX.init(t); var ch = q.get('ch'), b = null; __tl.ready = true; try { b = JSON.parse(sessionStorage.getItem('threeline:back')); sessionStorage.removeItem('threeline:back'); } catch (e) {} if (b && TL.Levels[b.id]) { if (b.free) TL.freeRun = b.free; return TL.Menu.play(b.id, b.cp, b.how); } if (ch && (TL.Levels[ch] || TL.Levels[+ch])) return TL.Menu.play(+ch || ch, +q.get('cp') || 0); TL.Menu.title();
  }).catch(fail);
})();
