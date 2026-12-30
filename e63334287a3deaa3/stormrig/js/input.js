/*
 * Input (SR.In): keyboard and mouse, gamepad and on-screen touch controls, all turned into the same named actions.
 * (Made from Agent 00X's, blacktie/js/input.js.)
 *
 *   SR.In.move {x right, y forward}, length <= 1 · SR.In.look {x, y} radians this frame
 *   SR.In.down(a) held now · pressed(a) / released(a) since the last simulation step · take(a) once per press, for menus
 *   SR.In.held(a) seconds an action has been down
 *   SR.In.want(a) the last press, for a third of a second, or until SR.In.spend(a): nobody waits for a blow to end before asking for the next one
 *
 * Keyboard and mouse: W A S D move · Shift run, charge, cruise (with A, D or S in the air: dash) · Space jump, take off, rise
 *   C crouch, come down · left mouse fire (punch in the Kettle, throw on foot) · right mouse charged blast (rivets in the Kettle)
 *   Q sprats (hook in the Kettle) · F Big Light (Boil Over) · V punch, dive strike (slam) · R storm catch · E use · Tab objective
 *   Esc or P pause. (Ctrl is never used: Ctrl+W closes the tab.)
 *   These are only what they start as: the Controls page has "Change keys" (the site's own helper, ../keybinds.js: SR.In.keys). Text on the screen
 *   never names a key itself but asks for it by its action: SR.Hud.key('melee'), or '{melee}' in a tip.
 * Gamepad: left stick, click to run or cruise · right stick look · RT fire · LT charged blast · A up · B down · X punch
 *   Y use, storm catch · LB sprats · RB Big Light · d-pad down objective · Start pause
 * Touch: a stick on the left (pushed past its ring: run, cruise), drag on the right to look, and buttons (#touch in index.html;
 *   data-act names the action, data-latch keeps it on until tapped again). The stick's ring comes along with a thumb that strays (LEASH), and
 *   once running it takes a good way back to stop (RUN, WALK): nobody falls out of a flight because a thumb slid by a hair.
 */
(function () {
  'use strict';
  var I = SR.In = { move: { x: 0, y: 0 }, look: { x: 0, y: 0 }, mouseDX: 0, mouseDY: 0, locked: false, pad: false, dev: 'kbm', clock: 0, hitAt: -9, taps: 0 };   // clock: seconds since the page opened; hitAt: when anything was last pressed; taps: how often a finger has come down
  // Saved in this browser as keybinds:stormrig. Enter and Esc stay what they are, and Ctrl, Alt and Cmd are the browser's
  var KB = I.keys = Keybinds.create({
    game: 'stormrig', title: 'Change keys', mouse: true, reserved: ['Enter', 'ControlLeft', 'AltLeft', 'MetaLeft'], reservedWhy: 'belongs to the browser or to the menus, so it stays as it is.',
    actions: [
      { id: 'up', group: 'Moving', label: 'Forward', keys: ['KeyW', 'ArrowUp'] }, { id: 'down', group: 'Moving', label: 'Backward', keys: ['KeyS', 'ArrowDown'] },
      { id: 'left', group: 'Moving', label: 'Left', keys: ['KeyA', 'ArrowLeft'] }, { id: 'right', group: 'Moving', label: 'Right', keys: ['KeyD', 'ArrowRight'] },
      { id: 'sprint', group: 'Moving', label: 'Run', note: 'The Kettle: charge. Kittiwake: fly', keys: ['ShiftLeft'] },
      { id: 'jump', group: 'Moving', label: 'Roll', note: 'The Kettle: hop. Kittiwake: rise', keys: ['Space'] },
      { id: 'crouch', group: 'Moving', label: 'Crouch', note: 'Kittiwake: come down', keys: ['KeyC', 'KeyX'] },
      { id: 'fire', group: 'Fighting', label: 'Blast', note: 'The Kettle: ram. On foot: throw a bolt', keys: ['Mouse0'] },
      { id: 'aim', group: 'Fighting', label: 'Heavy blast', note: 'The Kettle: rivets', keys: ['Mouse2'] },
      { id: 'sprat', group: 'Fighting', label: 'Sprats', note: 'The Kettle: hook', keys: ['KeyQ'] },
      { id: 'beam', group: 'Fighting', label: 'The Big Light', note: 'The Kettle: Boil Over', keys: ['KeyF', 'Mouse1'] },
      { id: 'melee', group: 'Fighting', label: 'Punch, or dive strike', note: 'The Kettle: slam the floor', keys: ['KeyV'] },
      { id: 'storm', group: 'Fighting', label: 'Catch the lightning', keys: ['KeyR'] },
      { id: 'use', group: 'The rest', label: 'Use, take, climb in', keys: ['KeyE'] }, { id: 'objective', group: 'The rest', label: 'Where to go', keys: ['Tab'] },
      { id: 'pause', group: 'The rest', label: 'Pause', keys: ['KeyP'], lock: ['Escape'], mouse: false }
    ]
  });
  function acts(code) { return code === 'Enter' || code === 'NumpadEnter' ? ['ok'] : KB.actionsFor(code); }
  var PAD = { 0: 'jump', 1: 'crouch', 2: 'melee', 3: 'use', 4: 'sprat', 5: 'beam', 6: 'aim', 7: 'fire', 9: 'pause', 13: 'objective' };
  var asked = {}, clock = 0, keys = {}, now = {}, prev = {}, edgeP = {}, edgeR = {}, since = {}, tapped = {}, padRun = false;

  I.down = function (a) { return !!now[a]; };
  I.pressed = function (a) { return !!edgeP[a]; };
  I.released = function (a) { return !!edgeR[a]; };
  I.held = function (a) { return now[a] ? since[a] || 0 : 0; };
  I.take = function (a) { if (edgeP[a]) { edgeP[a] = false; return true; } return false; };
  // has this been pressed (n times) since now? For the tips: they go once a thing has been tried
  var times = {}; I.tried = function (a, n) { var l = [].concat(a), c = function () { return l.reduce(function (s, k) { return s + (times[k] || 0); }, 0); }, c0 = c(); return function () { return c() >= c0 + (n || 1); }; };
  I.want = function (a, s) { return clock - (asked[a] == null ? -9 : asked[a]) < (s || .3); };
  I.spend = function (a) { asked[a] = -9; };
  I.forget = function () { asked = {}; };
  I.clearEdges = function () { edgeP = {}; edgeR = {}; };
  I.assist = function () { return SR.settings.assist || I.dev !== 'kbm'; };
  I.lock = function () { var c = I.canvas; if (!SR.touch && !SR.test && !I.locked && c && c.requestPointerLock) { try { var p = c.requestPointerLock(); if (p && p.catch) p.catch(function () {}); } catch (e) {} } };
  I.unlock = function () { if (document.pointerLockElement) document.exitPointerLock(); };

  function press(a) { keys[a] = true; tapped[a] = true; }
  function lift(a) { keys[a] = false; }
  I.init = function (canvas) {
    I.canvas = canvas;
    window.addEventListener('keydown', function (e) {
      var l = acts(e.code), t = e.target && e.target.tagName; if (!l.length || e.ctrlKey || e.metaKey || e.altKey) return; if (e.code !== 'Escape' && (t === 'INPUT' || t === 'SELECT' || t === 'TEXTAREA')) return; I.lastKey = e.code;
      if (!SR.G.paused && !SR.Menu.at && e.code !== 'Escape') e.preventDefault(); I.dev = 'kbm'; if (!e.repeat) l.forEach(function (a) { if (!SR.G.paused || a === 'pause' || a === 'ok') press(a); });
    });
    window.addEventListener('keyup', function (e) { acts(e.code).forEach(lift); });
    window.addEventListener('blur', function () { keys = {}; });
    canvas.addEventListener('mousedown', function (e) {
      if (SR.touch && e.sourceCapabilities && e.sourceCapabilities.firesTouchEvents) return; if (!SR.G.paused && !I.locked) { I.lock(); if (!SR.test) return; }
      I.dev = 'kbm'; if (e.button) e.preventDefault(); acts('Mouse' + e.button).forEach(press);
    });
    window.addEventListener('mouseup', function (e) { if (e.button > 2) e.preventDefault(); acts('Mouse' + e.button).forEach(lift); });   // (the buttons at the side would turn the page back)
    canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    // (some mice and browsers now and then report one enormous jump: ignore it rather than spin the player round)
    window.addEventListener('mousemove', function (e) { if (I.locked || (SR.test && !SR.G.paused)) { var x = e.movementX || 0, y = e.movementY || 0; if (Math.abs(x) > 600 || Math.abs(y) > 600) return; I.mouseDX += x; I.mouseDY += y; } });
    document.addEventListener('pointerlockchange', function () { I.locked = document.pointerLockElement === canvas; if (!I.locked) { keys = {}; if (!SR.G.paused && SR.G.running && !SR.test) SR.emit('wantPause'); } });
    if (SR.touch) { I.dev = 'touch'; initTouch(); }
  };

  // ------------------------------------------------------------------ touch: every finger followed by its own id
  var touch = { stick: null, look: null, held: {}, latch: {} }, tEl = {}, FULL = 55, RUN = 66, WALK = 42, LEASH = 78;   // pixels from where the thumb came down
  function ring(s) { tEl.stick.style.left = (s.x0 - 60) + 'px'; tEl.stick.style.top = (s.y0 - 60) + 'px'; }
  function setLatch(b, on) { var a = b.getAttribute('data-act'); touch.latch[a] = on; b.classList.toggle('on', on); }
  I.unlatch = function (a) { if (!touch.latch[a]) return; touch.latch[a] = false; var b = document.querySelector('#touch [data-latch][data-act="' + a + '"]'); if (b) b.classList.remove('on'); };
  function dropTouches() { for (var id in touch.held) touch.held[id].el.classList.remove('on'); touch.held = {}; touch.stick = touch.look = null; for (var a in touch.latch) I.unlatch(a); if (tEl.stick) { tEl.stick.classList.remove('on', 'run'); tEl.knob.style.transform = ''; } }
  function initTouch() {
    var tl = document.getElementById('touch'); if (!tl) return; tEl = { stick: document.getElementById('tStick'), knob: document.getElementById('tKnob') };
    tl.addEventListener('touchstart', function (e) {
      I.dev = 'touch'; I.taps++;
      for (var i = 0; i < e.changedTouches.length; i++) {
        var t = e.changedTouches[i], b = t.target.closest && t.target.closest('[data-act]'), look = !b;
        if (b) { var a = b.getAttribute('data-act'); if (b.hasAttribute('data-latch')) { setLatch(b, !touch.latch[a]); if (touch.latch[a]) tapped[a] = true; } else { touch.held[t.identifier] = { act: a, el: b }; tapped[a] = true; b.classList.add('on'); look = a === 'fire' || a === 'aim' || a === 'sprat' || a === 'beam' || SR.Touch.set === 'bird' && a !== 'pause' && a !== 'objective'; }   // (a thumb on Up can turn the view as well)
          SR.haptic('tick'); }
        else if (t.clientX < window.innerWidth * 0.42 && !touch.stick) { touch.stick = { id: t.identifier, x0: t.clientX, y0: t.clientY, x: t.clientX, y: t.clientY, run: false }; look = false; ring(touch.stick); tEl.stick.classList.add('on'); }
        if (look && !touch.look) touch.look = { id: t.identifier, x: t.clientX, y: t.clientY, t: e.timeStamp };
      }
      if (e.cancelable && !(e.target.closest && e.target.closest('[data-tap]'))) e.preventDefault();
    }, { passive: false });
    tl.addEventListener('touchmove', function (e) {
      for (var i = 0; i < e.changedTouches.length; i++) {
        var t = e.changedTouches[i];
        if (touch.stick && t.identifier === touch.stick.id) { var s = touch.stick; s.x = t.clientX; s.y = t.clientY; var dx = s.x - s.x0, dy = s.y - s.y0, L = Math.hypot(dx, dy), m = Math.min(L, FULL); if (L > LEASH) { s.x0 += dx * (1 - LEASH / L); s.y0 += dy * (1 - LEASH / L); ring(s); } s.run = L > (s.run ? WALK : RUN); tEl.knob.style.transform = 'translate(' + (L ? dx / L * m : 0) + 'px,' + (L ? dy / L * m : 0) + 'px)'; tEl.stick.classList.toggle('run', s.run); }
        // (a slow drag aims finely, a quick swipe turns twice as far)
        if (touch.look && t.identifier === touch.look.id) { var q = touch.look, qx = t.clientX - q.x, qy = t.clientY - q.y, sp = Math.hypot(qx, qy) / Math.max(4, e.timeStamp - q.t), f = 2.6 + 2.8 * SR.M.smooth((sp - .25) / .8); I.mouseDX += qx * f; I.mouseDY += qy * f; q.x = t.clientX; q.y = t.clientY; q.t = e.timeStamp; }
      }
      if (e.cancelable) e.preventDefault();
    }, { passive: false });
    function end(e) {
      for (var i = 0; i < e.changedTouches.length; i++) { var t = e.changedTouches[i], h = touch.held[t.identifier]; if (touch.stick && t.identifier === touch.stick.id) { touch.stick = null; tEl.stick.classList.remove('on', 'run'); tEl.knob.style.transform = ''; } if (touch.look && t.identifier === touch.look.id) touch.look = null; if (h) { h.el.classList.remove('on'); delete touch.held[t.identifier]; } }
    }
    tl.addEventListener('touchend', end); tl.addEventListener('touchcancel', end); document.addEventListener('visibilitychange', function () { if (document.hidden) dropTouches(); });
  }
  // (what a pad still holds down afterwards was pressed before, on a menu's button most likely: it is no new press)
  I.reset = function () { fresh = true; keys = {}; tapped = {}; now = I.now = {}; prev = {}; since = {}; padRun = false; dropTouches(); I.clearEdges(); I.forget(); I.mouseDX = I.mouseDY = 0; };

  // ------------------------------------------------------------------ once a frame (I.fake: a test's own hands on the controls)
  var _sx = 0, _sy = 0, fresh = false; I.fake = null;
  function dead(x, y) { var m = Math.hypot(x, y); if (m < 0.15) { _sx = _sy = 0; return 0; } var k = Math.min(1, (m - 0.15) / 0.85); _sx = x / m * k; _sy = y / m * k; return k; }
  I.update = function (dt) {
    prev = now; now = I.now = {}; clock += dt; var k;
    for (k in keys) if (keys[k]) now[k] = true; for (k in tapped) now[k] = true; tapped = {};      // a tap shorter than a frame still counts
    for (k in touch.held) now[touch.held[k].act] = true; for (k in touch.latch) if (touch.latch[k]) now[k] = true;
    if (I.fake) for (k in I.fake) if (I.fake[k]) now[k] = true;
    var mx = (now.right ? 1 : 0) - (now.left ? 1 : 0), my = (now.up ? 1 : 0) - (now.down ? 1 : 0), L = Math.hypot(mx, my); if (L > 1) { mx /= L; my /= L; }
    var sens = SR.TUNING.sens * SR.settings.sens, inv = SR.settings.invertY ? -1 : 1, lx = I.mouseDX * sens, ly = I.mouseDY * sens * inv; I.mouseDX = I.mouseDY = 0;
    if (touch.stick) { var dx = touch.stick.x - touch.stick.x0, dy = touch.stick.y - touch.stick.y0, l2 = Math.hypot(dx, dy), m = Math.min(1, l2 / FULL); mx = l2 ? dx / l2 * m : 0; my = l2 ? -dy / l2 * m : 0; if (touch.stick.run) now.sprint = true; }
    var pads = navigator.getGamepads ? navigator.getGamepads() : [], gp = null; for (var i = 0; i < pads.length; i++) if (pads[i] && pads[i].connected) { gp = pads[i]; break; }
    if (gp) {
      var gm = dead(gp.axes[0] || 0, gp.axes[1] || 0); if (gm) { mx = _sx; my = -_sy; I.dev = 'pad'; } if (gp.buttons[10] && gp.buttons[10].pressed) padRun = true; else if (gm < 0.2) padRun = false; if (padRun) now.sprint = true;
      var rm = dead(gp.axes[2] || 0, gp.axes[3] || 0); if (rm) { lx += _sx * rm * 3.4 * dt * SR.settings.sens; ly += _sy * rm * 2.5 * dt * SR.settings.sens * inv; I.dev = 'pad'; }
      for (var b in PAD) { var btn = gp.buttons[b]; if (btn && (btn.pressed || btn.value > 0.35)) { now[PAD[b]] = true; if (fresh) prev[PAD[b]] = true; I.dev = 'pad'; } }
      if (now.use && I.dev === 'pad') now.storm = true;
    }
    var go = Math.hypot(mx, my) > .4; if (go && !I.going) times.move = (times.move || 0) + 1; I.going = go;
    fresh = false; I.pad = !!gp; I.move.x = mx; I.move.y = my; I.look.x = lx; I.look.y = ly;
    if (I.fake && I.fake.look) { I.look.x += I.fake.look[0]; I.look.y += I.fake.look[1]; } if (I.fake && I.fake.stick) { I.move.x = I.fake.stick[0]; I.move.y = I.fake.stick[1]; }
    for (k in now) { since[k] = prev[k] ? (since[k] || 0) + dt : 0; if (!prev[k]) { edgeP[k] = true; asked[k] = clock; times[k] = (times[k] || 0) + 1; I.hitAt = clock; } } I.clock = clock; for (k in prev) if (!now[k]) edgeR[k] = true;
  };
  // what the key for an action is called, in the player's language: the player's own choice, by the letters on the player's own keyboard. (Buttons of a pad and of a touch screen: hud.js)
  var called = {}; function renamed() { called = {}; keys = {}; SR.emit('keys'); } KB.onChange(renamed); SR.on('lang', renamed);
  I.name = function (a) { if (called[a]) return called[a]; var s = function (k) { return SR.T(KB.short(k)); };
    return called[a] = a === 'look' ? SR.T('Mouse') : a === 'move' ? ['up', 'left', 'down', 'right'].map(s).join(' ') : a === 'skip' ? KB.keys('jump').length ? s('jump') : 'Enter' : a === 'dash' ? SR.t('{a} + {b}, {c} or {d}', { a: s('sprint'), b: s('left'), c: s('right'), d: s('down') }) : s(a); };
})();
