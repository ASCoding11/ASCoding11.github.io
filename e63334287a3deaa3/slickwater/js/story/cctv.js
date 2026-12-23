/*
 * The street cameras in Three Stories: a small gray monitor over the picture while Fenn talks.
 *   RP.emit('camera', { place: 'A' | 'B' | 'C', cam: 1..4 })   that camera      RP.emit('camera', null)   away
 * The pictures (assets/story/cctv/) are staged and taken in the game itself: tools/story/cctv.js, then cctv.py. The mission works without them.
 */
(function () {
  'use strict';
  var el = null, cv = null, x = null, img = null, t = 0, snow = 0, next = 0, tag = '';
  function make() {
    el = document.createElement('div'); el.setAttribute('data-noi18n', ''); el.setAttribute('aria-hidden', 'true');
    el.style.cssText = 'position:fixed;left:50%;top:6vh;transform:translateX(-50%);height:52vh;aspect-ratio:8/5;max-width:88vw;max-height:55vw;z-index:3;pointer-events:none;background:#0b0d0f;border:max(4px,.7vh) solid #17191c;border-radius:1.4vh;box-shadow:0 1vh 5vh rgba(0,0,0,.6);overflow:hidden';
    cv = document.createElement('canvas'); cv.width = 480; cv.height = 300; cv.style.cssText = 'width:100%;height:100%;display:block'; el.appendChild(cv); document.body.appendChild(el); x = cv.getContext('2d');
  }
  function two(n) { return (n < 10 ? '0' : '') + n; }
  function draw() {
    var i, y, n = snow > 0; x.globalAlpha = 1; x.fillStyle = '#1b1e20'; x.fillRect(0, 0, 480, 300);
    if (img && img.naturalWidth && !n) x.drawImage(img, Math.sin(t * 0.35) * 5 - 6, Math.sin(t * 0.23) * 3 - 4, 492, 308);          // (the pole sways a little)
    for (i = 0; i < (n ? 2600 : 420); i++) { x.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,' + (n ? 0.5 : 0.1) + ')' : 'rgba(0,0,0,' + (n ? 0.6 : 0.16) + ')'; x.fillRect(Math.random() * 480 | 0, Math.random() * 300 | 0, n ? 4 : 2, n ? 2 : 1); }
    x.fillStyle = 'rgba(0,0,0,.16)'; for (y = 0; y < 300; y += 3) x.fillRect(0, y, 480, 1); y = (t * 46) % 360 - 40; x.fillStyle = 'rgba(255,255,255,.045)'; x.fillRect(0, y, 480, 34);
    var s = 71520 + t | 0; x.font = '600 15px ui-monospace,Menlo,Consolas,monospace'; x.fillStyle = 'rgba(255,255,255,.86)'; x.fillText(tag, 14, 26); x.fillText(two(s / 3600 | 0) + ':' + two((s / 60 | 0) % 60) + ':' + two(s % 60), 390, 26);
    if ((t * 1.3 | 0) % 2) { x.fillStyle = 'rgba(230,60,50,.9)'; x.beginPath(); x.arc(376, 21, 4.5, 0, 7); x.fill(); }
  }
  function off() { if (el) { el.remove(); el = cv = x = img = null; } }
  RP.on('camera', function (o) {
    if (!o || !o.place || typeof document === 'undefined' || !document.body || !document.body.appendChild) return off();
    if (!el) make(); snow = 0.55; tag = { A: '07', B: '19', C: '32' }[o.place]; img = new Image(); img.src = 'assets/story/cctv/' + o.cam + o.place + '.jpg'; next = 0;
  });
  RP.sys.add('cctv', { order: 88, clear: off, step: function (dt) { if (!el) return; t += dt; snow -= dt; }, frame: function () { if (el && t >= next) { next = t + 0.09; draw(); } } });
})();
