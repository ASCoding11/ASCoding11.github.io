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
 *          prev camera pause map phone horn radio (the next station) switch (Mara or Jonah)
 *   RP.In.tap(a)  as if it had been pressed · RP.In.screen = true while the phone is up: then firing, aiming and the pad's d-pad, A and B
 *                 are not the game's; those presses come as RP.In.nav = ['u','d','l','r','a','b'] · RP.In.lookK slows the view (zoomed in)
 *
 * Keyboard and mouse (December 2026 layout):
 *   W A S D move · double-tap W to sprint (it lasts while W is held) · Alt walk
 *   Shift or the right mouse button aim (the right button also latches on a quick tap, so a trackpad can aim and click)
 *   Left mouse fire · Space jump/vault/roll · C stealth (never Ctrl by itself: Ctrl and W closes the tab) · Q cover · R reload · Z melee · G throw · Tab wheel
 *   E use/swap · F vehicle · B drop · X previous weapon · V camera · M map · T phone · H horn · N radio · Y Mara or Jonah · Esc or P pause
 *   Every key and button can be changed in Controls: I.bind, I.unbind, I.binds, and I.label(action, pad) for what to print in a prompt.
 * Gamepad (standard layout), before any change: left stick move, click it to sprint; right stick look, click it for stealth; LT aim,
 *   RT fire, A jump, B melee, X reload, Y use, LB wheel (a quick tap: the weapon before), RB cover, d-pad up phone / down throw / left Mara or Jonah /
 *   right camera, View map, Start pause. In a car: RT go, LT brake, RB handbrake, LB aim and fire, B weapons, left stick click horn, d-pad down radio, click the right stick: look back, d-pad right the view. Drop is on nothing until you give it a button.
 * Touch: a move stick on the left (push past its ring to sprint), drag on the right to look, and buttons; in a car the
 *   stick steers and Go and Brake are buttons (actions go and stop).
 */
(function () {
  'use strict';
  var I = RP.In = { move: { x: 0, y: 0 }, look: { x: 0, y: 0 }, wheel: 0, mouseDX: 0, mouseDY: 0, locked: false, pad: false, lastDevice: 'kbm', screen: false, nav: [], lookK: 1 };

  // what each action is on, before anyone changes it (Controls, js/menu.js, writes the changes to RP.settings.keys and .pad)
  var BASE = {
    keys: { up: ['KeyW', 'ArrowUp'], down: ['KeyS', 'ArrowDown'], left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'], sprint: [], walk: ['AltLeft'], jump: ['Space'], stealth: ['KeyC'], cover: ['KeyQ'], interact: ['KeyE'],
      aim: ['Mouse2', 'ShiftLeft'], fire: ['Mouse0'], reload: ['KeyR'], melee: ['KeyZ'], throw: ['KeyG'], wheel: ['Tab'], prev: ['KeyX'], drop: ['KeyB'], enter: ['KeyF'], horn: ['KeyH'], phone: ['KeyT'], map: ['KeyM'], camera: ['KeyV', 'Mouse1'], pause: ['KeyP'], switch: ['KeyY'], radio: ['KeyN'] },
    pad: { jump: [0], melee: [1], reload: [2], interact: [3], wheel: [4], cover: [5], aim: [6], fire: [7], map: [8], sprint: [10], stealth: [11], phone: [12], throw: [13], switch: [14], camera: [15], drop: [] }
  };
  var KEYS = {}, PAD = {}, binds = { keys: {}, pad: {} };   // code -> action, button -> action, action -> [codes]
  function twin(c) { return String(c).replace(/^(Shift|Control|Alt)Right$/, '$1Left'); }   // left and right of a pair are one key
  function readBinds() {
    ['keys', 'pad'].forEach(function (d) {
      var ch = RP.settings[d], out = binds[d] = {}, by = {}, a, B = BASE[d];
      for (a in B) out[a] = (ch && Array.isArray(ch[a]) ? ch[a].filter(function (c) { return d === 'pad' ? c >= 0 && c < 16 && c !== 9 : typeof c === 'string'; }) : B[a]).slice(0, 2);
      for (a in out) out[a].forEach(function (c) { if (!(c in by)) by[c] = a; });
      if (d === 'pad') PAD = by; else { by.Escape = 'pause'; KEYS = by; }
    });
  }
  function keepBinds(d) { var ch = {}, n = 0, a; for (a in BASE[d]) if (binds[d][a].join() !== BASE[d][a].join()) { ch[a] = binds[d][a]; n++; } RP.settings[d] = n ? ch : null; RP.saveSettings(); readBinds(); RP.emit('setting', d); }
  I.binds = function (d, a) { return binds[d][a] || []; };
  // puts an action on a key: whatever was there gets the key this one had. -> the action that had to move, or ''
  I.bind = function (d, a, slot, code) {
    var L = binds[d], old = L[a][slot], had = '', k, i; if (d === 'keys' && code != null) code = twin(code);
    if (code != null) for (k in L) { i = L[k].indexOf(code); if (i < 0) continue; if (k === a && i === slot) return ''; if (old !== undefined) L[k][i] = old; else L[k].splice(i, 1); if (k !== a) had = k; }
    if (code == null) L[a].splice(slot, 1); else L[a][Math.min(slot, L[a].length)] = code;
    keepBinds(d); I.reset(); return had;
  };
  I.unbind = function (d) { RP.settings[d] = null; RP.saveSettings(); readBinds(); I.reset(); RP.emit('setting', d); };
  I.canBind = function (code) { return !/^(Escape|F\d+|Meta.*|OS.*|ContextMenu|PrintScreen|Pause|ScrollLock|NumLock|Unidentified|)$/.test(code); };
  // ---- what is printed on them. Letters follow the player's own keyboard where the browser tells us
  var layout = null, NAMES = { Mouse0: 'Click', Mouse1: 'Middle mouse', Mouse2: 'Right mouse', Mouse3: 'Mouse 4', Mouse4: 'Mouse 5', Space: 'Space', ShiftLeft: 'Shift', ControlLeft: 'Ctrl', AltLeft: 'Alt', ArrowUp: '\u2191', ArrowDown: '\u2193', ArrowLeft: '\u2190', ArrowRight: '\u2192', CapsLock: 'Caps', Escape: 'Esc', Delete: 'Del', Insert: 'Ins', PageUp: 'PgUp', PageDown: 'PgDn',
    Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/', Backslash: '\\', Backquote: '`', IntlBackslash: '<', NumpadAdd: 'Num +', NumpadSubtract: 'Num -', NumpadMultiply: 'Num *', NumpadDivide: 'Num /', NumpadDecimal: 'Num .', NumpadEnter: 'Num Enter' };
  try { if (navigator.keyboard && navigator.keyboard.getLayoutMap) navigator.keyboard.getLayoutMap().then(function (m) { layout = m; }, function () {}); } catch (e) {}
  var XB = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu', 'L3', 'R3', '\u2191', '\u2193', '\u2190', '\u2192'], PS = ['\u2715', '\u25CB', '\u25A1', '\u25B3', 'L1', 'R1', 'L2', 'R2', 'Create', 'Options'].concat(XB.slice(10));
  I.padId = '';
  I.padName = function (n) { return (/sony|playstation|dualsense|dualshock|054c/i.test(I.padId) ? PS : XB)[n] || ''; };
  I.keyName = function (c) { if (NAMES[c]) return NAMES[c]; var l = layout && layout.get(c); if (l && l.trim()) return l.toUpperCase(); return c.replace(/^(Key|Digit)/, '').replace(/^Numpad/, 'Num '); };
  I.label = function (a, pad) { if (pad && a === 'enter') a = 'interact'; var c = binds[pad ? 'pad' : 'keys'][a]; return !c || c[0] == null ? '' : pad ? I.padName(c[0]) : I.keyName(c[0]); };

  var TAP = 0.3;             // s: double-tap W = a press of W shorter than this, then another press within this of letting go

  var keys = {};             // actions held on the keyboard and mouse
  var now = {}, prev = {};   // every source merged, this frame and last
  var edgeP = {}, edgeR = {};
  I.now = now;

  // ---- aim from the mouse: hold the right button, or tap it to keep aiming until the next tap (trackpads can't hold
  // a right click while clicking to fire). Shift is hold only.
  var mouseAim = false, latched = false, aimT0 = 0;
  function rmbDown() { if (RP.settings.aimMode === 'toggle') { mouseAim = true; return; } if (latched) { latched = false; mouseAim = false; } else { aimT0 = performance.now(); mouseAim = true; } }
  function rmbUp() { if (RP.settings.aimMode === 'toggle') { mouseAim = false; return; } if (aimT0 && performance.now() - aimT0 < 280) latched = true; else if (!latched) mouseAim = false; aimT0 = 0; }
  var aimOn = false, aimRaw = false;   // (Aim set to press once, press again)
  function letGoOfAim() { aimOn = false; latched = false; mouseAim = false; aimT0 = 0; }

  // ---- sprint from the keyboard: tap W, then press it again at once, and you sprint until W is let go
  var wDownT = -9, wUpT = -9, kbSprint = false;
  function wDown() { var t = performance.now() / 1000; if (wUpT - wDownT < TAP && t - wUpT < TAP) { kbSprint = true; letGoOfAim(); } wDownT = t; }
  function wUp() { wUpT = performance.now() / 1000; kbSprint = false; }
  // ---- sprint from the pad: a click of the left stick sprints until the stick comes back to the middle
  var padSprint = false;

  I.down = function (a) { return !!now[a]; };
  I.pressed = function (a) { return !!edgeP[a]; };
  I.released = function (a) { return !!edgeR[a]; };
  // read once a picture, not in a step: they wait for that, whatever the simulation has done with the rest
  var ONCE = { phone: false, horn: false, radio: false };
  I.take = function (a) { if (ONCE[a]) { ONCE[a] = edgeP[a] = false; return true; } if (a in ONCE) return false; if (edgeP[a]) { edgeP[a] = false; return true; } return false; };
  // edges wait until a simulation step has read them, so a quick tap on a frame that runs no step isn't lost
  I.clearEdges = function () { edgeP = {}; edgeR = {}; };
  I.tap = function (a) { edgeP[a] = true; };
  I.edges = function () {
    for (var k in now) if (now[k] && (!prev[k] || fresh[k])) { edgeP[k] = true; if (k in ONCE) ONCE[k] = true; }
    for (k in prev) if (prev[k] && !now[k]) edgeR[k] = true;
    if (RP.settings.holdSneak && prev.stealth && !now.stealth && RP.G.player && RP.G.player.stealth) edgeP.stealth = true;   // sneak only while held
  };
  I.assist = function () { return I.lastDevice !== 'kbm' || RP.settings.targeting !== 'free'; };

  // keys and mouse buttons by the code of the key itself, so two keys on one action don't let go of each other
  var heldC = {}, tapped = {}, fresh = {};   // (tapped: down since the last picture. On a slow laptop a quick tap can be over before the next one, and Esc or E did nothing)
  function press(code) { var a = KEYS[code]; if (!a) return; heldC[code] = a; if (a === 'aim' && /^Mouse/.test(code)) rmbDown(); else keys[a] = tapped[a] = true; }
  function letGo(code) { var a = heldC[code], c; if (!a) return; delete heldC[code]; if (a === 'aim' && /^Mouse/.test(code)) { rmbUp(); return; } for (c in heldC) if (heldC[c] === a && !(a === 'aim' && /^Mouse/.test(c))) return; keys[a] = false; }
  I.init = function (canvas) {
    I.canvas = canvas; readBinds();
    window.addEventListener('keydown', function (e) {
      var code = twin(e.code), a = KEYS[code]; if (!a || I.capture) return;
      if (/^(Tab|Space|Alt|Arrow|Control|Quote|Slash|Backspace)/.test(code) && !(RP.G.paused && /^(Tab|Space|Backspace)/.test(code)) || e.ctrlKey && RP.G.running && !RP.G.paused) e.preventDefault();
      I.lastDevice = 'kbm'; I.shift = e.shiftKey;
      if (RP.G.paused && a !== 'pause' && a !== 'map') return;
      if (e.repeat) return;
      if (a === 'up' && !keys.up) wDown();
      press(code);
    });
    window.addEventListener('keyup', function (e) { var code = twin(e.code), was = keys.up; letGo(code); if (was && !keys.up) wUp(); });
    window.addEventListener('blur', function () { keys = {}; heldC = {}; tapped = {}; kbSprint = false; letGoOfAim(); });
    canvas.addEventListener('mousedown', function (e) {
      if (RP.touch && e.sourceCapabilities && e.sourceCapabilities.firesTouchEvents) return;
      if (!I.locked && !RP.G.paused && !RP.test && canvas.requestPointerLock) canvas.requestPointerLock();
      if (e.button) e.preventDefault(); press('Mouse' + e.button); I.lastDevice = 'kbm';
    });
    window.addEventListener('mouseup', function (e) { if (e.button > 2 && RP.G.running) e.preventDefault(); letGo('Mouse' + e.button); });
    canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    window.addEventListener('mousemove', function (e) { if (I.locked || RP.test) { I.mouseDX += e.movementX || 0; I.mouseDY += e.movementY || 0; } });
    window.addEventListener('wheel', function (e) { wheelAcc += Math.sign(e.deltaY); }, { passive: true });
    document.addEventListener('pointerlockchange', function () {
      I.locked = document.pointerLockElement === canvas;
      if (!I.locked) { letGoOfAim(); kbSprint = false; if (!RP.G.paused && RP.G.running && !RP.test) RP.emit('wantPause'); }
    });
    if (RP.touch) initTouch();
  };
  var wheelAcc = 0;

  // ------------------------------------------------------------------ touch
  // Left thumb: a stick that appears where it lands (push past its ring to sprint). Right thumb: drag to look, buttons to
  // act; a drag that starts on Fire or Aim looks as well. Every finger is followed by its own id, so a button that
  // changes or hides under a thumb can't stick.
  var touch = { stick: null, look: null, held: {}, aim: false }, tEl = {};
  function setTouchAim(on) { if (touch.aim !== on) { touch.aim = on; if (tEl.aim) tEl.aim.classList.toggle('on', on); } }
  // the radio's button lies where the left thumb steers, under the layer for the thumbs: a drag from there steers, a short tap is the next station (it did nothing at all before)
  function overRadio(t) { var b = document.getElementById('radioBtn'); return !!b && document.elementsFromPoint(t.clientX, t.clientY).indexOf(b) >= 0 && getComputedStyle(b).opacity > 0.1; }
  function dropTouches() {
    for (var id in touch.held) touch.held[id].el.classList.remove('on');
    touch.held = {}; touch.stick = touch.look = null; setTouchAim(false);
    if (tEl.stick) { tEl.stick.classList.remove('on'); tEl.knob.style.transform = ''; }
  }
  function initTouch() {
    var tl = document.getElementById('touch'); if (!tl) return;
    tEl = { stick: document.getElementById('tStick'), knob: document.getElementById('tKnob'), aim: document.getElementById('tAim') };
    tl.addEventListener('touchstart', function (e) {
      I.lastDevice = 'touch';
      for (var i = 0; i < e.changedTouches.length; i++) {
        var t = e.changedTouches[i], b = t.target.closest && t.target.closest('[data-act]'), look = !b;
        if (b) {
          var act = b.getAttribute('data-act');
          if (act === 'aim') { setTouchAim(!touch.aim); look = true; }
          else { touch.held[t.identifier] = { act: act, el: b }; tapped[act] = true; b.classList.add('on'); look = act === 'fire'; }
          if (RP.haptic) RP.haptic('tick');
        } else if (t.clientX < window.innerWidth * 0.42 && !touch.stick) {
          touch.stick = { id: t.identifier, x0: t.clientX, y0: t.clientY, x: t.clientX, y: t.clientY, at: performance.now(), radio: overRadio(t) }; look = false;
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
        if (touch.stick && t.identifier === touch.stick.id) { if (e.type === 'touchend' && touch.stick.radio && performance.now() - touch.stick.at < 400 && Math.hypot(t.clientX - touch.stick.x0, t.clientY - touch.stick.y0) < 12) { tapped.radio = true; if (RP.haptic) RP.haptic('tick'); } touch.stick = null; tEl.stick.classList.remove('on', 'run'); tEl.knob.style.transform = ''; }
        if (touch.look && t.identifier === touch.look.id) touch.look = null;
        if (h) { h.el.classList.remove('on'); delete touch.held[t.identifier]; }
      }
    }
    tl.addEventListener('touchend', end); tl.addEventListener('touchcancel', end);
    document.addEventListener('visibilitychange', function () { if (document.hidden) dropTouches(); });
  }
  // a mission starts: nothing is still held from the last one
  I.reset = function () { keys = {}; heldC = {}; tapped = {}; kbSprint = padSprint = false; letGoOfAim(); dropTouches(); I.clearEdges(); ONCE.phone = ONCE.horn = ONCE.radio = false; };

  // the pad as a menu sees it, while a screen of the game's own (the phone) is up: held directions repeat
  var pn = { d: '', t: 0, a: true, b: true };
  function padNav(gp, dt) {
    var B = function (n) { return !!(gp.buttons[n] && gp.buttons[n].pressed); }, d = B(12) ? 'u' : B(13) ? 'd' : B(14) ? 'l' : B(15) ? 'r' : '';
    if (d !== pn.d) { pn.d = d; pn.t = 0.38; if (d) I.nav.push(d); } else if (d && (pn.t -= dt) <= 0) { pn.t = 0.13; I.nav.push(d); }
    if (B(0) && !pn.a) I.nav.push('a'); if (B(1) && !pn.b) I.nav.push('b'); pn.a = B(0); pn.b = B(1);
  }

  // ------------------------------------------------------------------ once a frame
  var _sx = 0, _sy = 0;
  function deadZone(x, y) {   // a round dead zone on a stick as a whole: -> its push past the zone (0..1), direction in _sx, _sy
    var z = RP.settings.deadZone, m = Math.hypot(x, y); if (!(z >= 0.02 && z <= 0.6)) z = 0.15; if (m < z) { _sx = _sy = 0; return 0; }
    var k = Math.min(1, (m - z) / (1 - z)); _sx = x / m * k; _sy = y / m * k; return k;
  }
  function firstPad() { var L = navigator.getGamepads ? navigator.getGamepads() : [], i; for (i = 0; i < L.length; i++) if (L[i] && L[i].connected) return L[i]; return null; }
  I.firstPad = firstPad;
  function val(gp, n) { var b = gp.buttons[n]; return b ? b.pressed ? Math.max(b.value || 0, 0.5) : b.value || 0 : 0; }
  // in a car these are the same for everyone: LB aims and fires, RB the handbrake, B the weapons, a click of the left stick the horn, d-pad down the next station; the triggers drive
  var CAR = { 1: ['wheel'], 4: ['aim', 'fire'], 5: ['jump'], 6: [], 7: [], 10: ['horn'], 11: ['stealth'], 13: ['radio'], 15: ['camera'] };   // (stealth at the wheel: look back)
  I.update = function (dt) {
    prev = now; now = I.now = {}; if (I.capture) { tapped = {}; fresh = {}; I.mouseDX = I.mouseDY = wheelAcc = 0; I.move.x = I.move.y = I.look.x = I.look.y = I.wheel = 0; return; }
    var k;
    for (k in keys) if (keys[k]) now[k] = true;
    for (k in tapped) now[k] = true;
    for (k in touch.held) now[touch.held[k].act] = true;
    fresh = tapped; tapped = {};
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
    // driving by touch: the stick only steers, the pedals are buttons
    if (I.lastDevice === 'touch' && RP.G.player && RP.G.player.vehicle) { my = (now.go ? 1 : 0) - (now.stop ? 1 : 0); now.sprint = false; }

    var gp = firstPad();
    if (gp) {
      if (gp.id !== I.padId) I.padId = gp.id;
      var gm = deadZone(gp.axes[0] || 0, gp.axes[1] || 0), pl = RP.G.player, car = pl && pl.vehicle && RP.settings.padDrive !== 'stick', b, a, n;
      if (gm) { mx = _sx; my = -_sy; I.lastDevice = 'pad'; }
      if (car && I.lastDevice === 'pad' || car && val(gp, 7) + val(gp, 6) > 0.1) {   // at the wheel: triggers for the pedals, like a pedal, all the way or a little
        var go = val(gp, 7), br = val(gp, 6); my = (go > 0.08 ? go : 0) - (br > 0.08 ? br : 0); if (go + br > 0.1) I.lastDevice = 'pad';
      }
      var rm = deadZone(gp.axes[2] || 0, gp.axes[3] || 0), cv = Math.pow(rm, (RP.settings.stickCurve || 2) - 1);
      if (rm) { lx += _sx * cv * 3.2 * dt * RP.settings.sens; ly += _sy * cv * 2.4 * dt * RP.settings.sens * inv; I.lastDevice = 'pad'; }
      var answers = RP.Talk && RP.Talk.choice;   // the d-pad picks an answer then (js/talk.js)
      if (I.screen && !answers) padNav(gp, dt); else { pn.d = 'x'; pn.a = pn.b = true; }
      var run = false;
      for (b in PAD) {
        n = +b; if (val(gp, n) < 0.4) continue; I.lastDevice = 'pad'; if (n > 11 && (answers || I.screen) || n < 2 && I.screen) continue;
        a = PAD[b]; if (car && CAR[n]) CAR[n].forEach(function (x) { now[x] = true; }); else if (a === 'sprint') run = true; else now[a] = true;
      }
      if (val(gp, 9) > 0.4) { now.pause = true; I.lastDevice = 'pad'; }
      if (run) padSprint = true; else if (gm < 0.2) padSprint = false;
      if (padSprint && gm && !car) now.sprint = true;
    }
    if (RP.settings.aimMode === 'toggle' && I.lastDevice !== 'touch') { var raw = !!now.aim; if (raw && !aimRaw) aimOn = !aimOn; aimRaw = raw; now.aim = aimOn; }
    I.pad = !!gp; if (I.screen) now.fire = now.aim = false;
    I.move.x = mx; I.move.y = my; I.look.x = lx * I.lookK; I.look.y = ly * I.lookK;
    I.wheel = wheelAcc; wheelAcc = 0;
  };
})();
