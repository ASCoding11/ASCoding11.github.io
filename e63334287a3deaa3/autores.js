/*
 * Automatic resolution for the 3D games, so they stay smooth on school laptops.
 *
 * Each three.js game loads it right after three.min.js: <script src="../autores.js"></script>
 * It watches the frame rate. When frames start dropping (under about 45 a second), every three.js renderer on the page
 * draws at a lower resolution, a step at a time, down to half (two steps at a time under about 15 a second). When frames
 * stay smooth again, it steps back up. The game's own sharpness setting (setPixelRatio) is kept: this only multiplies it
 * by SCALE, so "high" graphics still look sharper than "low". The scale each game settles on is remembered in this browser, so the next visit starts there.
 * Quarry has its own version of this and doesn't load it.
 * window.AutoRes.scale shows the current scale; AutoRes.off() turns it off for this visit (for testing).
 * AutoRes.hold(true) stops it judging frames while a game is busy getting ready (hold(false) after): those say nothing about drawing.
 *
 * It also speaks up when the browser can't draw 3D at all (no WebGL: an old or locked-down browser, or one with its
 * graphics switched off). three.js throws when a game makes its renderer there, which used to leave the menu on screen
 * with empty lists and buttons that did nothing. Now the page says so, in English or Spanish, and the error goes on to
 * the game as before. AutoRes.no3d is true once that has happened.
 */
(function () {
  'use strict';
  if (!window.THREE || !THREE.WebGLRenderer || window.AutoRes) return;
  var MIN = 0.5, STEP = 0.1, SLOW = 22, FAST = 15;   // frame times in ms: slower than SLOW steps down, faster than FAST steps up
  var KEY = 'autores:' + location.pathname, scale = 1, on = true, renderers = [];
  try { var s = parseFloat(localStorage.getItem(KEY)); if (s >= MIN && s <= 1) scale = s; } catch (e) {}

  var Orig = THREE.WebGLRenderer, no3d = false;
  function sayNo3d() {
    if (no3d) return; no3d = true;
    try {
      var H1 = 'This browser can’t draw 3D', P1 = 'This game needs 3D graphics, and this browser has them switched off or doesn’t support them. Try an up-to-date Chrome, Edge, Firefox or Safari, or another device.',
        A1 = 'Games that work without 3D';
      var L = window.BackRoomLang;
      if (L && L.add) { var es = {}; es[H1] = 'Este navegador no puede dibujar en 3D'; es[P1] = 'Este juego necesita gráficos 3D, y este navegador los tiene apagados o no los admite. Prueba con Chrome, Edge, Firefox o Safari actualizado, o con otro dispositivo.'; es[A1] = 'Juegos que funcionan sin 3D'; L.add(es); }
      var box = document.createElement('div'), card = document.createElement('div'), h = document.createElement('h2'), p = document.createElement('p'), a = document.createElement('a');
      box.id = 'autores-no3d'; box.setAttribute('role', 'alert');
      box.style.cssText = 'position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:24px;box-sizing:border-box;background:rgba(8,9,11,.94);color:#F1F2F4;font:16px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;text-align:center';
      card.style.cssText = 'max-width:30em';
      h.style.cssText = 'margin:0 0 10px;font:700 26px/1.15 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#fff;letter-spacing:0;text-transform:none';
      p.style.cssText = 'margin:0 0 18px;color:#C9CDD3';
      a.style.cssText = 'display:inline-block;padding:11px 18px;border-radius:10px;background:#F1F2F4;color:#0B0C0E;font-weight:600;text-decoration:none';
      h.textContent = H1; p.textContent = P1; a.textContent = A1; a.href = '/play/#puzzle'; a.target = '_top';
      card.appendChild(h); card.appendChild(p); card.appendChild(a); box.appendChild(card);
      (document.body || document.documentElement).appendChild(box);
    } catch (e) {}
  }
  function Renderer(p) {
    var r;
    try { r = new Orig(p); } catch (e) { sayNo3d(); throw e; }
    var set = r.setPixelRatio.bind(r);
    r.__want = r.getPixelRatio();
    r.setPixelRatio = function (v) { if (v === undefined) return; r.__want = v; set(v * scale); };
    r.__set = set;
    if (scale < 1) set(r.__want * scale);
    renderers.push(r);
    return r;
  }
  Renderer.prototype = Orig.prototype;
  THREE.WebGLRenderer = Renderer;

  function apply(s) {
    scale = Math.round(s * 10) / 10;
    renderers.forEach(function (r) { r.__set(r.__want * scale); });
    try { localStorage.setItem(KEY, String(scale)); } catch (e) {}
  }

  // Frame times from a requestAnimationFrame loop of our own: when the game can't keep up, these slow down too.
  // A gap over 250 ms (a hidden tab, a loading pause) is skipped, unless it is one of a run of them, each with a picture
  // drawn and nothing quick in between: that is a computer that can't draw even four frames a second, and needs the help most.
  var last = 0, avg = 16, slowFor = 0, fastFor = 0, failed = 0, held = false, long = 0, drawn = 0;
  function frames() { return renderers.reduce(function (n, r) { return n + r.info.render.frame; }, 0); }
  function tick(now) {
    requestAnimationFrame(tick);
    var dt = now - last; last = now;
    if (!on || held || !renderers.length || dt <= 0 || document.hidden) { long = 0; return; }
    if (dt > 250) {
      var n = frames(); long = n > drawn && dt < 3000 ? long + 1 : 0; drawn = n;
      if (long < 5) return;
      dt = 250;
    } else long = 0;
    avg += (dt - avg) * 0.05;
    if (avg > SLOW) { slowFor += dt; fastFor = 0; } else if (avg < FAST) { fastFor += dt; slowFor = 0; } else { slowFor = fastFor = 0; }
    if (slowFor > 1500 && scale > MIN) {
      failed = scale; apply(Math.max(MIN, scale - (avg > 50 ? 2 * STEP : STEP))); slowFor = 0; avg = 16;
    } else if (fastFor > (failed && scale + STEP > failed - 0.01 ? 20000 : 5000) && scale < 1) {
      // stepping back up to a scale that was too slow before waits longer, so it doesn't keep flipping
      apply(Math.min(1, scale + STEP)); fastFor = 0;
    }
  }
  requestAnimationFrame(tick);

  window.AutoRes = { get scale() { return scale; }, get no3d() { return no3d; }, off: function () { on = false; apply(1); }, hold: function (v) { held = !!v; avg = 16; slowFor = fastFor = long = 0; } };
})();
