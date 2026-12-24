/*
 * Input (RP.In): keyboard and mouse, gamepad and on-screen touch controls, all turned into the same named actions.
 *
 * Game code reads:
 *   RP.In.move   {x right, y forward}, length <= 1
 *   RP.In.look   {x, y} radians this frame
 *   RP.In.wheel  mouse-wheel notches this frame
 *   RP.In.down(a) held now · RP.In.pressed(a) went down since the last simulation step · RP.In.released(a)
 *   RP.In.take(a) true once per press, for things handled once a frame rather than in a step (pause, camera)
 *
 * Actions: up down left right sprint walk aim fire jump stealth cover reload melee throw wheel interact enter drop
 *          prev camera pause map, and slot1 to slot8 (the weapon wheel's slices)
 *
 * Keyboard and mouse (December 2026 layout):
 *   W A S D move · double-tap W to sprint (it lasts while W is held) · Alt walk
 *   Shift or the right mouse button aim (the right button also latches on a quick tap, so a trackpad can aim and click)
 *   Left mouse fire · Space jump/vault/roll · C or Ctrl stealth · Q cover · R reload · T melee · G throw (held: aim it) · Tab wheel
 *   mouse wheel next weapon · 1 to 8 the wheel's slices · E use/swap · F vehicle · B drop · X previous weapon · V camera · M map · Esc or P pause
 * Gamepad (standard layout): left stick move, click it to sprint; right stick look, click it for stealth; LT aim,
 *   RT fire, A jump, B melee, X reload, Y use, LB wheel, RB cover, d-pad up previous / down throw / left drop /
 *   right camera, Start pause.
 * Touch: a move stick on the left (push past its ring to sprint), drag on the right to look, and buttons; in a car the
 *   stick steers and Go and Brake are buttons (actions go and stop).
 */
(function () {
  'use strict';
  var I = RP.In = { move: { x: 0, y: 0 }, look: { x: 0, y: 0 }, wheel: 0, mouseDX: 0, mouseDY: 0, locked: false, pad: false, lastDevice: 'kbm' };

  var KEYS = {
    KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right', ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
    ShiftLeft: 'aim', ShiftRight: 'aim', Space: 'jump', ControlLeft: 'stealth', ControlRight: 'stealth', KeyC: 'stealth',
    KeyQ: 'cover', KeyR: 'reload', Tab: 'wheel', KeyV: 'camera', KeyG: 'throw', KeyE: 'interact', KeyX: 'prev',
    Escape: 'pause', KeyP: 'pause', KeyM: 'map', KeyF: 'enter', KeyB: 'drop', KeyT: 'melee', AltLeft: 'walk', AltRight: 'walk'
  };
  for (var dg = 1; dg <= 8; dg++) KEYS['Digit' + dg] = KEYS['Numpad' + dg] = 'slot' + dg;
  var PAD = { 0: 'jump', 1: 'melee', 2: 'reload', 3: 'interact', 4: 'wheel', 5: 'cover', 6: 'aim', 7: 'fire', 9: 'pause', 11: 'stealth', 12: 'prev', 13: 'throw', 14: 'drop', 15: 'camera' };
  var TAP = 0.3;             // s: double-tap W = a press of W shorter than this, then another press within this of letting go

  var keys = {};             // actions held on the keyboard and mouse
  var fresh = {}, again = {}; // pressed since the last frame: it counts even if it has been let go again, or was held just before
  var now = {}, prev = {};   // every source merged, this frame and last
  var edgeP = {}, edgeR = {};
  I.now = now;

  // ---- aim from the mouse: hold the right button, or tap it to keep aiming until the next tap (trackpads can't hold
  // a right click while clicking to fire). Shift is hold only.
  var mouseAim = false, latched = false, aimT0 = 0;
  function rmbDown() { if (latched) { latched = false; mouseAim = false; } else { aimT0 = performance.now(); mouseAim = true; } }
  function rmbUp() { if (aimT0 && performance.now() - aimT0 < 280) latched = true; else if (!latched) mouseAim = false; aimT0 = 0; }
  function letGoOfAim() { latched = false; mouseAim = false; aimT0 = 0; }

  // ---- sprint from the keyboard: tap W, then press it again at once, and you sprint until W is let go
  var wDownT = -9, wUpT = -9, kbSprint = false;
  function wDown() { var t = performance.now() / 1000; if (wUpT - wDownT < TAP && t - wUpT < TAP) { kbSprint = edgeP.sprint = true; letGoOfAim(); } wDownT = t; }
  function wUp() { wUpT = performance.now() / 1000; kbSprint = false; }
  // ---- sprint from the pad: a click of the left stick sprints until the stick comes back to the middle
  var padSprint = false, padClick = false;

  I.down = function (a) { return !!now[a]; };
  I.pressed = function (a) { return !!edgeP[a]; };
  I.released = function (a) { return !!edgeR[a]; };
  I.take = function (a) { if (edgeP[a]) { edgeP[a] = false; return true; } return false; };
  // edges wait until a simulation step has read them, so a quick tap on a frame that runs no step isn't lost
  I.clearEdges = function () { edgeP = {}; edgeR = {}; };
  I.edges = function () {
    for (var k in now) if (now[k] && (!prev[k] || again[k])) edgeP[k] = true;
    for (k in prev) if (prev[k] && !now[k]) edgeR[k] = true;
  };
  I.assist = function () { return I.lastDevice !== 'kbm' || RP.settings.targeting !== 'free'; };

  var ctrl = false;   // Ctrl is held
  function gameKey(e) {
    if (e.code === 'Tab' || e.code === 'Space' || e.code === 'AltLeft' || e.code === 'AltRight' || /Arrow|Control/.test(e.code)) e.preventDefault();
    // sneaking on Ctrl, the other game keys are the browser's shortcuts (Ctrl+S, D, F, R): not while playing
    else if (e.ctrlKey && RP.G.running && !RP.G.paused) e.preventDefault();
  }
  I.init = function (canvas) {
    I.canvas = canvas;
    window.addEventListener('keydown', function (e) {
      ctrl = e.ctrlKey; var a = KEYS[e.code]; if (!a) return;
      gameKey(e); I.lastDevice = 'kbm';
      if (RP.G.paused && a !== 'pause' && a !== 'map') return;
      if (e.repeat) return;
      if (e.code === 'KeyW' || e.code === 'ArrowUp') wDown();
      keys[a] = fresh[a] = true;
    });
    window.addEventListener('keyup', function (e) {
      ctrl = e.ctrlKey; var a = KEYS[e.code]; if (!a) return;
      keys[a] = false;
      if (e.code === 'KeyW' || e.code === 'ArrowUp') wUp();
    });
    window.addEventListener('blur', function () { keys = {}; fresh = {}; ctrl = false; kbSprint = false; letGoOfAim(); });
    canvas.addEventListener('mousedown', function (e) {
      if (RP.touch && e.sourceCapabilities && e.sourceCapabilities.firesTouchEvents) return;
      if (!I.locked && !RP.G.paused) RP.lockPointer();
      if (e.button === 0) keys.fire = fresh.fire = true;
      else if (e.button === 2) rmbDown();
      else if (e.button === 1) keys.camera = fresh.camera = true;
      I.lastDevice = 'kbm';
    });
    window.addEventListener('mouseup', function (e) { if (e.button === 0) keys.fire = false; else if (e.button === 2) rmbUp(); else if (e.button === 1) keys.camera = false; });
    canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    window.addEventListener('mousemove', function (e) { if (I.locked || RP.test) { I.mouseDX += e.movementX || 0; I.mouseDY += e.movementY || 0; } });
    // a notch of a mouse's wheel is a step; a swipe over a trackpad is a long run of small ones, and one step all together
    window.addEventListener('wheel', function (e) {
      var t = performance.now(), notch = e.deltaMode !== 0 || Math.abs(e.deltaY) >= 80; if (!e.deltaY) return;
      if (notch || t - wheelT > 160) wheelAcc += Math.sign(e.deltaY); wheelT = t;
    }, { passive: true });
    document.addEventListener('pointerlockchange', function () {
      I.locked = document.pointerLockElement === canvas;
      if (!I.locked) { letGoOfAim(); kbSprint = false; if (!RP.G.paused && RP.G.running && !RP.test) RP.emit('wantPause'); }
    });
    // Ctrl+W (sneaking forward on Ctrl) closes the tab and no page may stop that key: ask first, and only then
    window.addEventListener('beforeunload', function (e) { if (ctrl && RP.G.running && !RP.G.paused) { e.preventDefault(); e.returnValue = ''; } });
    if (RP.touch) initTouch();
  };
  var wheelAcc = 0, wheelT = -1e9;

  // ------------------------------------------------------------------ touch
  // Left thumb: a stick that appears where it lands (push past its ring to sprint). Right thumb: drag to look, buttons to
  // act; a drag that starts on Fire, Aim or Throw looks as well. Every finger is followed by its own id, so a button that
  // changes or hides under a thumb can't stick.
  var touch = { stick: null, look: null, held: {}, aim: false }, tEl = {};
  function setTouchAim(on) { if (touch.aim !== on) { touch.aim = on; if (tEl.aim) tEl.aim.classList.toggle('on', on); } }
  function dropTouches() {
    for (var id in touch.held) touch.held[id].el.classList.remove('on');
    touch.held = {}; touch.stick = touch.look = null; setTouchAim(false);
    if (tEl.stick) { tEl.stick.classList.remove('on'); tEl.knob.style.transform = ''; }
  }
  function initTouch() {
    var tl = document.getElementById('touch'); if (!tl) return;
    tEl = { stick: document.getElementById('tStick'), knob: document.getElementById('tKnob'), aim: document.getElementById('tAim'), go: document.getElementById('tGo') };
    tl.addEventListener('touchstart', function (e) {
      I.lastDevice = 'touch';
      for (var i = 0; i < e.changedTouches.length; i++) {
        var t = e.changedTouches[i], b = t.target.closest && t.target.closest('[data-act]'), look = !b;
        if (b) {
          var act = b.getAttribute('data-act');
          if (act === 'aim') { setTouchAim(!touch.aim); look = true; }
          else { fresh[act] = true; touch.held[t.identifier] = { act: act, el: b }; b.classList.add('on'); look = act === 'fire' || act === 'throw'; }
          if (RP.haptic) RP.haptic('tick');
        } else if (t.clientX < window.innerWidth * 0.42 && !touch.stick) {
          touch.stick = { id: t.identifier, x0: t.clientX, y0: t.clientY, x: t.clientX, y: t.clientY }; look = false;
          tEl.stick.style.left = (t.clientX - 60) + 'px'; tEl.stick.style.top = (t.clientY - 60) + 'px'; tEl.stick.classList.add('on');
        }
        if (look && !touch.look) touch.look = { id: t.identifier, x: t.clientX, y: t.clientY };
      }
      if (e.cancelable && !(e.target.closest && e.target.closest('[data-tap]'))) e.preventDefault();
    }, { passive: false });
    tl.addEventListener('touchmove', function (e) {
      for (var i = 0; i < e.changedTouches.length; i++) {
        var t = e.changedTouches[i];
        if (touch.stick && t.identifier === touch.stick.id) {
          touch.stick.x = t.clientX; touch.stick.y = t.clientY;
          var dx = t.clientX - touch.stick.x0, dy = t.clientY - touch.stick.y0, L = Math.hypot(dx, dy), m = Math.min(L, 55);
          tEl.knob.style.transform = 'translate(' + (L ? dx / L * m : 0) + 'px,' + (L ? dy / L * m : 0) + 'px)';
          tEl.stick.classList.toggle('run', L > 75);
        }
        if (touch.look && t.identifier === touch.look.id) {
          I.mouseDX += (t.clientX - touch.look.x) * 2.2; I.mouseDY += (t.clientY - touch.look.y) * 2.2;
          touch.look.x = t.clientX; touch.look.y = t.clientY;
        }
      }
      if (e.cancelable) e.preventDefault();
    }, { passive: false });
    function end(e) {
      for (var i = 0; i < e.changedTouches.length; i++) {
        var t = e.changedTouches[i], h = touch.held[t.identifier];
        if (touch.stick && t.identifier === touch.stick.id) { touch.stick = null; tEl.stick.classList.remove('on', 'run'); tEl.knob.style.transform = ''; }
        if (touch.look && t.identifier === touch.look.id) touch.look = null;
        if (h) { h.el.classList.remove('on'); delete touch.held[t.identifier]; }
      }
    }
    tl.addEventListener('touchend', end); tl.addEventListener('touchcancel', end);
    document.addEventListener('visibilitychange', function () { if (document.hidden) dropTouches(); });
    secondFinger();
  }
  // Browsers make a click only of a finger that is alone on the screen. With another one down (the stick, say) a tap on any
  // button that listens for a click presses it here instead, and the touch is used up, so no click of the browser's follows it.
  function secondFinger() {
    var on = {}, used = 0;
    var press = function (e) { return e.target.closest && e.target.closest('button:not([data-act]), a.btn'); };
    document.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'touch') return; var many = false; for (var k in on) many = on[k].many = true;
      on[e.pointerId] = { b: press(e), many: many, x: e.clientX, y: e.clientY };
    }, true);
    document.addEventListener('pointercancel', function (e) { delete on[e.pointerId]; }, true);
    document.addEventListener('pointerup', function (e) {
      var o = on[e.pointerId]; delete on[e.pointerId]; if (!o || !o.b || !o.many || o.b.disabled) return;
      var at = document.elementFromPoint(e.clientX, e.clientY); if (!at || !o.b.contains(at) || Math.hypot(e.clientX - o.x, e.clientY - o.y) > 24) return;
      used = performance.now(); o.b.click();
    }, true);
    document.addEventListener('touchend', function (e) { if (performance.now() - used < 60 && e.cancelable) e.preventDefault(); }, { capture: true, passive: false });
    document.addEventListener('click', function (e) { if (e.isTrusted && performance.now() - used < 350) { e.stopPropagation(); e.preventDefault(); } }, true);
  }
  // a mission starts: nothing is still held from the last one
  I.reset = function () { keys = {}; fresh = {}; again = {}; kbSprint = padSprint = false; letGoOfAim(); dropTouches(); I.clearEdges(); };

  // ------------------------------------------------------------------ once a frame
  var _sx = 0, _sy = 0, goT = 0;
  function deadZone(x, y) {   // a round dead zone on a stick as a whole: -> its push past the zone (0..1), direction in _sx, _sy
    var m = Math.hypot(x, y); if (m < 0.15) { _sx = _sy = 0; return 0; }
    var k = Math.min(1, (m - 0.15) / 0.85); _sx = x / m * k; _sy = y / m * k; return k;
  }
  I.update = function (dt) {
    prev = now; now = I.now = {};
    var k;
    for (k in keys) if (keys[k]) now[k] = true;
    for (k in touch.held) now[touch.held[k].act] = true;
    again = fresh; for (k in fresh) now[k] = true; fresh = {};
    if (touch.aim) now.aim = true;
    if (mouseAim) now.aim = true;
    if (kbSprint && now.up) now.sprint = true;

    var mx = (now.right ? 1 : 0) - (now.left ? 1 : 0), my = (now.up ? 1 : 0) - (now.down ? 1 : 0), L = Math.hypot(mx, my);
    if (L > 1) { mx /= L; my /= L; }
    var sens = RP.TUNING.sens * RP.settings.sens, inv = RP.settings.invertY ? -1 : 1;
    var lx = I.mouseDX * sens, ly = I.mouseDY * sens * inv;
    I.mouseDX = I.mouseDY = 0;

    if (touch.stick) {
      var dx = touch.stick.x - touch.stick.x0, dy = touch.stick.y - touch.stick.y0, l2 = Math.hypot(dx, dy), m = Math.min(1, l2 / 55);
      mx = l2 ? dx / l2 * m : 0; my = l2 ? -dy / l2 * m : 0;
      if (l2 > 75 && !touch.aim) now.sprint = true;   // (aiming, a thumb pushed too far just runs)
    }
    // driving by touch: the stick only steers, the pedals are buttons. A thumb that leaves Go for the trigger, the sights or a look round
    // keeps its foot down; the brake, or lifting it for more than a moment, lets go (Go stays lit as long as the car is going by itself)
    if (I.lastDevice === 'touch' && RP.G.player && RP.G.player.vehicle) {
      var busy = now.fire || now.aim || !!touch.look; goT = now.stop ? 0 : now.go ? 0.7 : goT > 0 ? (busy ? 0.7 : goT - dt) : 0;
      var by = !now.go && busy && goT > 0; my = (now.go || by ? 1 : 0) - (now.stop ? 1 : 0); now.sprint = false; if (tEl.go) tEl.go.classList.toggle('lit', by);
    } else goT = 0;

    var pads = navigator.getGamepads ? navigator.getGamepads() : [], gp = null;
    for (var i = 0; i < pads.length; i++) if (pads[i] && pads[i].connected) { gp = pads[i]; break; }
    if (gp) {
      var gm = deadZone(gp.axes[0] || 0, gp.axes[1] || 0);
      if (gm) { mx = _sx; my = -_sy; I.lastDevice = 'pad'; }
      var b10 = gp.buttons[10] && gp.buttons[10].pressed;
      if (b10 && !padClick) edgeP.sprint = true;   // (a new click is a new sprint, even while the last one is still on)
      padClick = b10; if (b10) padSprint = true; else if (gm < 0.2) padSprint = false;
      if (padSprint && gm) now.sprint = true;
      var rm = deadZone(gp.axes[2] || 0, gp.axes[3] || 0);
      if (rm) { lx += _sx * rm * 3.2 * dt * RP.settings.sens; ly += _sy * rm * 2.4 * dt * RP.settings.sens * inv; I.lastDevice = 'pad'; }
      for (var b in PAD) { var btn = gp.buttons[b]; if (btn && (btn.pressed || btn.value > 0.4)) { now[PAD[b]] = true; I.lastDevice = 'pad'; } }
    }
    I.pad = !!gp;
    I.move.x = mx; I.move.y = my; I.look.x = lx; I.look.y = ly;
    I.wheel = wheelAcc; wheelAcc = 0;
  };
})();
