/* WWII: Ironwing input: keys and mouse buttons become named actions; mouse movement is gathered for the camera. Look never
   depends on the pointer lock: without it (refused, or a school browser) moving the mouse over the game still turns
   the aim, as in WWII: Frontline. `pressed(action)` is true for one simulation step after the key went down. */
(function () {
  'use strict';
  const I = IW.input = { dx: 0, dy: 0, mdx: 0, mdy: 0, locked: false };
  const MAP = {
    fire: ['Space', 'Mouse0'], bomb: ['KeyB', 'Mouse2'], rocket: ['KeyR'],
    thrUp: ['KeyW', 'ShiftLeft'], thrDown: ['KeyS', 'ControlLeft'],
    rollL: ['KeyA'], rollR: ['KeyD'], yawL: ['KeyQ'], yawR: ['KeyE'],
    pitchDown: ['ArrowUp'], pitchUp: ['ArrowDown'], rollL2: ['ArrowLeft'], rollR2: ['ArrowRight'],
    gear: ['KeyG'], flaps: ['KeyF'], land: ['KeyL'], look: ['KeyC'], target: ['KeyT'],
    pause: ['Escape', 'KeyP'], mute: ['KeyM']
  };
  const down = new Set(), sim = new Set(), swallowed = new Set();
  let edges = new Set(), stepEdges = new Set();
  const codeOf = {}; for (const a in MAP) for (const c of MAP[a]) (codeOf[c] = codeOf[c] || []).push(a);
  function press(code, on) {
    const acts = codeOf[code]; if (!acts) return false;
    for (const a of acts) { if (on && !I.held(a)) edges.add(a); }
    if (on) down.add(code); else down.delete(code);
    return true;
  }
  I.held = a => MAP[a].some(c => down.has(c)) || sim.has(a);
  I.pressed = a => stepEdges.has(a);
  I.beginStep = function () { stepEdges = edges; edges = new Set(); };
  I.sim = function (a, on) { if (on && !I.held(a)) edges.add(a); if (on) sim.add(a); else sim.delete(a); };
  /* Mouse movement that belongs to the film, the orders or the loading screen can still arrive just after play has begun: the browser
     hands over what the mouse did during the film in one late event, some time while the pointer is being locked. So nothing counts for ms
     from now, nor from asking for the lock until it is given or refused (a second and a half at the most, should no answer ever come). */
  let settle = 0, asked = 0;
  I.settle = function (ms) { settle = Math.max(settle, performance.now() + ms); I.dx = I.dy = I.mdx = I.mdy = 0; };
  I.clear = function () { down.clear(); sim.clear(); edges.clear(); stepEdges.clear(); I.dx = I.dy = 0; };
  /* a key that has just done something outside play (the second Space that skips a film) is ignored until it is let go,
     so that holding it a moment too long does not also fire the guns */
  I.swallow = code => { if (code) swallowed.add(code); };
  addEventListener('keydown', e => {
    if (e.target && /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
    if (e.code === 'Escape') { if (!e.repeat) IW.emit('escape'); e.preventDefault(); return; }     // (held down, it acts once)
    if (!IW.playing || !IW.playing()) { if (MAP.pause.includes(e.code) && !e.repeat && !swallowed.has(e.code)) IW.emit('pausekey'); return; }
    if (swallowed.has(e.code)) { e.preventDefault(); return; }
    if (press(e.code, true)) e.preventDefault();
  });
  addEventListener('keyup', e => { swallowed.delete(e.code); press(e.code, false); });
  addEventListener('blur', () => { down.clear(); swallowed.clear(); });
  const view = () => IW.$('view');
  addEventListener('mousedown', e => {
    if (e.target !== view() || !IW.playing || !IW.playing()) return;
    if (!I.locked && !IW.touch) I.requestLock();
    press('Mouse' + e.button, true);
  });
  addEventListener('mouseup', e => press('Mouse' + e.button, false));
  addEventListener('contextmenu', e => { if (IW.playing && IW.playing()) e.preventDefault(); });
  addEventListener('mousemove', e => {
    if (!IW.playing || !IW.playing() || IW.touch) return;
    if (!I.locked && e.target !== view() && e.target !== IW.$('hudc')) return;
    const now = performance.now(); if (now < settle || asked && now - asked < 1500) return;
    I.dx += e.movementX || 0; I.dy += e.movementY || 0;
  });
  I.requestLock = function () { const v = view(); if (!v.requestPointerLock) return; asked = I.locked ? 0 : performance.now(); try { const r = v.requestPointerLock(); if (r && r.catch) r.catch(() => { asked = 0; }); } catch (e) { asked = 0; } };
  document.addEventListener('pointerlockerror', () => { asked = 0; });
  I.unlock = function () { try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) {} };
  document.addEventListener('pointerlockchange', () => {
    asked = 0; const was = I.locked; I.locked = document.pointerLockElement === view(); if (I.locked) I.settle(60);
    view().style.cursor = I.locked ? 'none' : (IW.playing && IW.playing() ? 'none' : '');
    if (was && !I.locked) IW.emit('lostlock');
  });
  // touch sticks fill these
  I.stick = { x: 0, y: 0, active: false };
  I.throttle = null;   // the touch throttle bar sets a value 0..1
})();
