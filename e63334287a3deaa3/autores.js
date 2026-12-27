/*
 * Automatic resolution for the 3D games, so they stay smooth on school laptops.
 *
 * Each three.js game loads it right after three.min.js: <script src="../autores.js"></script>
 * It watches the frame rate. When frames start dropping (under about 45 a second), every three.js renderer on the page
 * draws at a lower resolution, a step at a time, down to half (two steps at a time under about 15 a second). When frames
 * stay smooth again (a steady 60 a second is enough), it tries a step back up, and drops it again quickly if that costs
 * frames. The game's own sharpness setting (setPixelRatio) is kept: this only multiplies it by SCALE, so "high" graphics
 * still look sharper than "low". The scale each game settles on is remembered in this browser, so the next visit starts there.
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
  // Frame times in ms: slower than SLOW steps down, faster than SMOOTH may step up (a 60 Hz screen never goes under 16.7), and
  // slower than TRIAL drops a sharper picture that is still being tried out. Then waits, in ms: WAIT before going back to a scale
  // that was too slow (doubled each time a try fails, up to MOST), and PROVEN before a sharper picture that keeps up is trusted.
  var MIN = 0.5, STEP = 0.1, SLOW = 22, SMOOTH = 18, TRIAL = 19.5, WAIT = 10000, MOST = 320000, PROVEN = 60000;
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

  function save(s) { try { localStorage.setItem(KEY, String(s)); } catch (e) {} }
  function apply(s) {
    scale = Math.round(s * 10) / 10;
    renderers.forEach(function (r) { r.__set(r.__want * scale); });
  }

  // Frame times from a requestAnimationFrame loop of our own: when the game can't keep up, these slow down too. Only times
  // when the game is drawing count: a still picture says nothing about how fast it draws, and a new size would blank its canvas.
  // A gap over 250 ms (a hidden tab, a loading pause) is skipped, unless it is one of a run of them, each with a picture
  // drawn and nothing quick in between: that is a computer that can't draw even four frames a second, and needs the help most.
  var last = 0, avg = 16, slowFor = 0, fastFor = 0, steady = 0, held = false, long = 0, seen = 0, drew = 0;
  // PROVED is the sharpest scale known to keep up here (anything above it is on trial), FAILED the one that last was too slow,
  // TRIED whether we stepped up to the scale we are at.
  var proved = scale, failed = 0, wait = WAIT, tried = false;
  function frames() { return renderers.reduce(function (n, r) { return n + r.info.render.frame; }, 0); }
  function step(s, up) { apply(s); tried = up; slowFor = fastFor = steady = 0; avg = 16; }
  function tick(now) {
    requestAnimationFrame(tick);
    var dt = now - last; last = now;
    if (!on || held || !renderers.length || dt <= 0 || document.hidden) { long = 0; return; }
    var n = frames(); if (n !== seen) { seen = n; drew = now; }
    if (now - drew > 250) { long = 0; return; }
    if (dt > 250) { long = dt < 3000 ? long + 1 : 0; if (long < 5) return; dt = 250; } else long = 0;
    avg += (dt - avg) * 0.05;
    var trial = scale > proved + 0.01;
    var slow = avg > (trial ? TRIAL : SLOW);
    slowFor = slow ? slowFor + dt : 0;
    // A hitch only takes its own length off these two: starting them again would keep a game with one now and then blurry for good.
    steady = Math.max(0, steady + (slow ? -dt : dt)); fastFor = Math.max(0, fastFor + (avg < SMOOTH ? dt : -dt));
    if (slowFor > (trial ? 900 : 1500) && scale > MIN) {
      if (tried) wait = Math.min(MOST, wait * 2);
      failed = scale; step(Math.max(MIN, scale - (avg > 50 ? 2 * STEP : STEP)), false);
      proved = Math.min(proved, scale); save(scale);
    } else if (scale < 1 && fastFor > (failed && scale + STEP > failed - 0.01 ? wait : 5000)) {
      save(scale); step(Math.min(1, scale + STEP), true);      // (remembers the one that held: the next has yet to show it can)
    } else if (trial && steady > PROVEN) {
      proved = scale; tried = false; save(scale);
      if (scale > failed - 0.01) { failed = 0; wait = WAIT; }
    }
  }
  requestAnimationFrame(tick);

  window.AutoRes = { get scale() { return scale; }, get no3d() { return no3d; }, off: function () { on = false; apply(1); save(1); }, hold: function (v) { v = !!v; if (v === held) return; held = v; avg = 16; slowFor = fastFor = steady = long = 0; } };
})();
