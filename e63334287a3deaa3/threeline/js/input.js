/*
 * Input (TL.In): keyboard and mouse, gamepad and on-screen touch controls, all turned into the same named actions.
 * (Made from Agent 00X's, blacktie/js/input.js.)
 *
 *   TL.In.move {x right, y forward}, length <= 1 · TL.In.look {x, y} radians this frame
 *   TL.In.down(a) held now · pressed(a) / released(a) since the last simulation step · take(a) once per press, for menus
 *   TL.In.held(a) seconds an action has been down
 *
 * Keyboard and mouse: W A S D move · Shift (held) swing, run, run up walls · Space jump, let go with a kick · C dive, drop off a wall · Q zip
 *   left mouse strike · E or right mouse pull with a line · X dodge · R the hero's own move · G all three · V trick · Z mend · F use · T turns the view to where you are going
 *   1 2 3 or Tab change hero · Esc or P pause. (Ctrl is never used: Ctrl+W closes the tab.)
 * Gamepad: left stick · right stick look · RT swing · A jump · LT dive · LB zip · X strike · Y pull · B dodge · RB own move · R3 all three
 *   d-pad: change hero, down mends · L3 use · Back where to go · Start pause
 * Touch: a stick on the left, drag on the right to look, and buttons (touch.js; data-act names the action, data-latch keeps it on)
 */
(function () {
  'use strict';
  var I = TL.In = { move: { x: 0, y: 0 }, look: { x: 0, y: 0 }, mouseDX: 0, mouseDY: 0, locked: false, pad: false, dev: 'kbm' };
  var KEYS = {
    KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right', ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
    ShiftLeft: 'sprint', ShiftRight: 'sprint', Space: 'jump', KeyC: 'crouch', KeyQ: 'zip', KeyE: 'pull', KeyR: 'special', KeyF: 'use', KeyV: 'trick', KeyX: 'dodge', KeyZ: 'heal', KeyG: 'together', KeyT: 'objective', Digit1: 'one', Digit2: 'two', Digit3: 'three', Tab: 'next', Escape: 'pause', KeyP: 'pause', Enter: 'ok'
  };
  var PAD = { 0: 'jump', 1: 'dodge', 2: 'fire', 3: 'pull', 4: 'zip', 5: 'special', 6: 'crouch', 7: 'sprint', 8: 'objective', 9: 'pause', 10: 'use', 11: 'together', 12: 'one', 13: 'heal', 14: 'three', 15: 'two' };
  var keys = {}, now = {}, prev = {}, edgeP = {}, edgeR = {}, since = {}, tapped = {}, padRun = false;

  I.down = function (a) { return !!now[a]; };
  I.pressed = function (a) { return !!edgeP[a]; };
  I.released = function (a) { return !!edgeR[a]; };
  I.held = function (a) { return now[a] ? since[a] || 0 : 0; };
  I.take = function (a) { if (edgeP[a]) { edgeP[a] = false; return true; } return false; };
  I.clearEdges = function () { edgeP = {}; edgeR = {}; };
  I.assist = function () { return TL.settings.assist || I.dev !== 'kbm'; };
  I.lock = function () { var c = I.canvas; if (!TL.touch && !TL.test && !I.locked && c && c.requestPointerLock) { try { var p = c.requestPointerLock(); if (p && p.catch) p.catch(function () {}); } catch (e) {} } };
  I.unlock = function () { if (document.pointerLockElement) document.exitPointerLock(); };

  function press(a) { keys[a] = true; tapped[a] = true; }
  I.init = function (canvas) {
    I.canvas = canvas;
    window.addEventListener('keydown', function (e) {
      var a = KEYS[e.code]; if (!a || e.ctrlKey || e.metaKey || e.altKey) return; var t = e.target && e.target.tagName; if (t === 'INPUT' || t === 'SELECT' || t === 'TEXTAREA') return;
      if (!TL.G.paused && (e.code === 'Tab' || e.code === 'Space' || /Arrow/.test(e.code))) e.preventDefault(); I.dev = 'kbm'; if (TL.G.paused && a !== 'pause' && a !== 'ok') return; if (e.repeat) return; press(a);
    });
    window.addEventListener('keyup', function (e) { var a = KEYS[e.code]; if (a) keys[a] = false; });
    window.addEventListener('blur', function () { keys = {}; });
    canvas.addEventListener('mousedown', function (e) {
      if (TL.touch && e.sourceCapabilities && e.sourceCapabilities.firesTouchEvents) return; if (!TL.G.paused && !I.locked) { I.lock(); if (!TL.test) return; }
      I.dev = 'kbm'; if (e.button === 0) press('fire'); else if (e.button === 2) press('pull'); else if (e.button === 1) { press('special'); e.preventDefault(); }
    });
    window.addEventListener('mouseup', function (e) { if (e.button === 0) keys.fire = false; else if (e.button === 2) keys.pull = false; else if (e.button === 1) keys.special = false; });
    canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    // (some mice and browsers now and then report one enormous jump: ignore it rather than spin the player round)
    window.addEventListener('mousemove', function (e) { if (I.locked || (TL.test && !TL.G.paused)) { var x = e.movementX || 0, y = e.movementY || 0; if (Math.abs(x) > 600 || Math.abs(y) > 600) return; I.mouseDX += x; I.mouseDY += y; } });
    document.addEventListener('pointerlockchange', function () { I.locked = document.pointerLockElement === canvas; if (!I.locked) { keys = {}; if (!TL.G.paused && TL.G.running && !TL.test) TL.emit('wantPause'); } });
    if (TL.touch) initTouch();
  };

  // ------------------------------------------------------------------ touch: every finger followed by its own id
  var touch = { stick: null, look: null, held: {}, latch: {} }, tEl = {};
  function setLatch(b, on) { var a = b.getAttribute('data-act'); touch.latch[a] = on; b.classList.toggle('on', on); }
  I.unlatch = function (a) { if (!touch.latch[a]) return; touch.latch[a] = false; var b = document.querySelector('#touch [data-latch][data-act="' + a + '"]'); if (b) b.classList.remove('on'); };
  function dropTouches() { for (var id in touch.held) touch.held[id].el.classList.remove('on'); touch.held = {}; touch.stick = touch.look = null; for (var a in touch.latch) I.unlatch(a); if (tEl.stick) { tEl.stick.classList.remove('on', 'run'); tEl.knob.style.transform = ''; } }
  function initTouch() {
    var tl = document.getElementById('touch'); if (!tl) return; tEl = { stick: document.getElementById('tStick'), knob: document.getElementById('tKnob') };
    tl.addEventListener('touchstart', function (e) {
      I.dev = 'touch';
      for (var i = 0; i < e.changedTouches.length; i++) {
        var t = e.changedTouches[i], b = t.target.closest && t.target.closest('[data-act]'), look = !b;
        if (b) { var a = b.getAttribute('data-act'); if (b.hasAttribute('data-latch')) { setLatch(b, !touch.latch[a]); if (touch.latch[a]) tapped[a] = true; } else { touch.held[t.identifier] = { act: a, el: b }; tapped[a] = true; b.classList.add('on'); look = a === 'fire' || a === 'sprint'; } TL.haptic('tick'); }
        else if (t.clientX < window.innerWidth * 0.42 && !touch.stick) { touch.stick = { id: t.identifier, x0: t.clientX, y0: t.clientY, x: t.clientX, y: t.clientY }; look = false; tEl.stick.style.left = (t.clientX - 60) + 'px'; tEl.stick.style.top = (t.clientY - 60) + 'px'; tEl.stick.classList.add('on'); }
        if (look && !touch.look) touch.look = { id: t.identifier, x: t.clientX, y: t.clientY };
      }
      if (e.cancelable && !(e.target.closest && e.target.closest('[data-tap]'))) e.preventDefault();
    }, { passive: false });
    tl.addEventListener('touchmove', function (e) {
      for (var i = 0; i < e.changedTouches.length; i++) {
        var t = e.changedTouches[i];
        if (touch.stick && t.identifier === touch.stick.id) { touch.stick.x = t.clientX; touch.stick.y = t.clientY; var dx = t.clientX - touch.stick.x0, dy = t.clientY - touch.stick.y0, L = Math.hypot(dx, dy), m = Math.min(L, 55); tEl.knob.style.transform = 'translate(' + (L ? dx / L * m : 0) + 'px,' + (L ? dy / L * m : 0) + 'px)'; tEl.stick.classList.toggle('run', L > 72); }
        if (touch.look && t.identifier === touch.look.id) { I.mouseDX += (t.clientX - touch.look.x) * 2.3; I.mouseDY += (t.clientY - touch.look.y) * 2.3; touch.look.x = t.clientX; touch.look.y = t.clientY; }
      }
      if (e.cancelable) e.preventDefault();
    }, { passive: false });
    function end(e) {
      for (var i = 0; i < e.changedTouches.length; i++) { var t = e.changedTouches[i], h = touch.held[t.identifier]; if (touch.stick && t.identifier === touch.stick.id) { touch.stick = null; tEl.stick.classList.remove('on', 'run'); tEl.knob.style.transform = ''; } if (touch.look && t.identifier === touch.look.id) touch.look = null; if (h) { h.el.classList.remove('on'); delete touch.held[t.identifier]; } }
    }
    tl.addEventListener('touchend', end); tl.addEventListener('touchcancel', end); document.addEventListener('visibilitychange', function () { if (document.hidden) dropTouches(); });
  }
  I.reset = function () { keys = {}; tapped = {}; now = I.now = {}; prev = {}; since = {}; padRun = false; dropTouches(); I.clearEdges(); I.mouseDX = I.mouseDY = 0; };

  // ------------------------------------------------------------------ once a frame (I.fake: a test's own hands on the controls)
  var _sx = 0, _sy = 0; I.fake = null;
  function dead(x, y) { var m = Math.hypot(x, y); if (m < 0.15) { _sx = _sy = 0; return 0; } var k = Math.min(1, (m - 0.15) / 0.85); _sx = x / m * k; _sy = y / m * k; return k; }
  I.update = function (dt) {
    prev = now; now = I.now = {}; var k;
    for (k in keys) if (keys[k]) now[k] = true; for (k in tapped) now[k] = true; tapped = {};      // a tap shorter than a frame still counts
    for (k in touch.held) now[touch.held[k].act] = true; for (k in touch.latch) if (touch.latch[k]) now[k] = true;
    if (I.fake) for (k in I.fake) if (I.fake[k]) now[k] = true;
    var mx = (now.right ? 1 : 0) - (now.left ? 1 : 0), my = (now.up ? 1 : 0) - (now.down ? 1 : 0), L = Math.hypot(mx, my); if (L > 1) { mx /= L; my /= L; }
    var sens = TL.TUNING.sens * TL.settings.sens, inv = TL.settings.invertY ? -1 : 1, lx = I.mouseDX * sens, ly = I.mouseDY * sens * inv; I.mouseDX = I.mouseDY = 0;
    if (touch.stick) { var dx = touch.stick.x - touch.stick.x0, dy = touch.stick.y - touch.stick.y0, l2 = Math.hypot(dx, dy), m = Math.min(1, l2 / 55); mx = l2 ? dx / l2 * m : 0; my = l2 ? -dy / l2 * m : 0; }
    var pads = navigator.getGamepads ? navigator.getGamepads() : [], gp = null; for (var i = 0; i < pads.length; i++) if (pads[i] && pads[i].connected) { gp = pads[i]; break; }
    if (gp) {
      var gm = dead(gp.axes[0] || 0, gp.axes[1] || 0); if (gm) { mx = _sx; my = -_sy; I.dev = 'pad'; } 
      var rm = dead(gp.axes[2] || 0, gp.axes[3] || 0); if (rm) { lx += _sx * rm * 3.4 * dt * TL.settings.sens; ly += _sy * rm * 2.5 * dt * TL.settings.sens * inv; I.dev = 'pad'; }
      for (var b in PAD) { var btn = gp.buttons[b]; if (btn && (btn.pressed || btn.value > 0.35)) { now[PAD[b]] = true; I.dev = 'pad'; } }
      
    }
    I.pad = !!gp; I.move.x = mx; I.move.y = my; I.look.x = lx; I.look.y = ly;
    if (I.fake && I.fake.look) { I.look.x += I.fake.look[0]; I.look.y += I.fake.look[1]; } if (I.fake && I.fake.stick) { I.move.x = I.fake.stick[0]; I.move.y = I.fake.stick[1]; }
    for (k in now) { since[k] = prev[k] ? (since[k] || 0) + dt : 0; if (!prev[k]) edgeP[k] = true; } for (k in prev) if (!now[k]) edgeR[k] = true;
  };
  // what to call a key on screen, for the device in the player's hands
  var NAMES = { kbm: { sprint: 'Shift', jump: 'Space', crouch: 'C', zip: 'Q', pull: 'E', fire: 'Left mouse', special: 'R', use: 'F', trick: 'V', dodge: 'X', heal: 'Z', together: 'G', objective: 'T', next: 'Tab', one: '1', two: '2', three: '3', move: 'W A S D' }, pad: { sprint: 'RT', jump: 'A', crouch: 'LT', zip: 'LB', pull: 'Y', fire: 'X', special: 'RB', use: 'L3', trick: 'A', dodge: 'B', heal: 'D-pad down', together: 'R3', objective: 'Back', next: 'D-pad', one: 'D-pad up', two: 'D-pad right', three: 'D-pad left', move: 'Left stick' } };
  I.name = function (a) { return I.dev === 'touch' || (TL.touch && I.dev !== 'pad') ? null : (NAMES[I.dev] || NAMES.kbm)[a] || a; };
})();
