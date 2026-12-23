/* Slickwater: input. Systems never read keys: they read named actions.
     SW.input.axis('moveX')   -1..1, left is -1          SW.input.axis('moveZ')   -1..1, forward is +1
     SW.input.held('sprint' | 'brake' | 'horn')            true while down (brake is the handbrake in a car)
     SW.input.pressed('use' | 'pause' | 'map' | 'jump' | 'camera' | 'radio')   true once per press, for the fixed step that sees it
     SW.input.look()          { dx, dy } in pixels since the last call (mouse or touch drag); the caller scales it
   Touch controls (hud.js) and tests drive the same actions through SW.input.set(name, value) and SW.input.addLook. */
(function () {
  'use strict';
  const SW = window.SW, I = SW.input = {}, v = {}, hits = {}, lk = { dx: 0, dy: 0 }, out = { dx: 0, dy: 0 };
  const KEYS = { KeyW: ['moveZ', 1], ArrowUp: ['moveZ', 1], KeyS: ['moveZ', -1], ArrowDown: ['moveZ', -1], KeyA: ['moveX', -1], ArrowLeft: ['moveX', -1], KeyD: ['moveX', 1], ArrowRight: ['moveX', 1],
    ShiftLeft: ['sprint', 1], ShiftRight: ['sprint', 1], Space: ['brake', 1], KeyE: ['use', 1], KeyF: ['use', 1], Enter: ['use', 1], KeyH: ['horn', 1], Escape: ['pause', 1], KeyP: ['pause', 1], KeyM: ['map', 1], KeyC: ['camera', 1], KeyR: ['radio', 1] };
  const down = {};
  I.set = (name, val) => { if (val && !v[name]) hits[name] = true; v[name] = val; };
  I.axis = (name) => +v[name] || 0;
  I.held = (name) => !!v[name];
  I.pressed = (name) => !!hits[name];
  I.addLook = (dx, dy) => { lk.dx += dx; lk.dy += dy; };
  I.look = () => { out.dx = lk.dx; out.dy = lk.dy; lk.dx = lk.dy = 0; return out; };
  I.endStep = () => { for (const k in hits) delete hits[k]; };          // main.js calls this after each fixed step
  I.clear = () => { for (const k in v) v[k] = 0; for (const k in down) delete down[k]; I.endStep(); lk.dx = lk.dy = 0; };
  function axes() { ['moveX', 'moveZ'].forEach((a) => { let s = 0; for (const c in down) if (KEYS[c][0] === a) s += KEYS[c][1]; if (!SW.touch || s || Object.keys(down).length) v[a] = SW.clamp(s, -1, 1); }); }
  I.init = (canvas) => {
    window.addEventListener('keydown', (e) => { const k = KEYS[e.code]; if (!k || e.repeat || e.metaKey || e.ctrlKey) return; if (e.code === 'Space' || e.code.indexOf('Arrow') === 0) e.preventDefault();
      down[e.code] = 1; if (k[0] === 'moveX' || k[0] === 'moveZ') axes(); else { I.set(k[0], 1); if (e.code === 'Space') I.set('jump', 1); } });
    window.addEventListener('keyup', (e) => { const k = KEYS[e.code]; if (!k) return; delete down[e.code];
      if (k[0] === 'moveX' || k[0] === 'moveZ') axes(); else { let still = false; for (const c in down) if (KEYS[c][0] === k[0]) still = true; if (!still) { I.set(k[0], 0); if (e.code === 'Space') I.set('jump', 0); } } });
    window.addEventListener('blur', I.clear);
    if (!SW.touch) {
      canvas.addEventListener('click', () => { if (SW.state === 'play' && document.pointerLockElement !== canvas && canvas.requestPointerLock) canvas.requestPointerLock(); });
      document.addEventListener('mousemove', (e) => { if (document.pointerLockElement === canvas) I.addLook(e.movementX || 0, e.movementY || 0); });
      document.addEventListener('pointerlockchange', () => { SW.emit('pointerlock', document.pointerLockElement === canvas); });
    }
  };
})();
