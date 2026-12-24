/*
 * Explore: looking and walking about (see explore/ in README.md).
 *
 * EX.Walk(world, stage) moves the camera: WASD or the arrow keys and the mouse on a computer, a stick for the left thumb
 * and a dragged view for the right on a touch screen, or a game controller. Shift runs, F flies. Walls stop you; archways
 * don't. It also takes the camera on short flights, for the opening view of each sight.
 */
(function (G) {
  'use strict';
  const EX = G.EX = G.EX || {}, { clamp, lerp } = EX.util, D = G.document, EYE = 1.68, BODY = 0.36, HASH = 8;
  EX.Walk = function (W, stage, opts) {
    const A = this, cam = W.camera, keys = {}, hash = new Map(), solid = W.built.solid, touch = { move: null, look: null, mx: 0, my: 0 };
    A.x = 0; A.y = 0; A.z = 0; A.yaw = 0; A.pitch = 0; A.fly = false; A.on = false; A.speed = 0; A.dist = 0; A.fov = 62; A.sens = 1; let vx = 0, vy = 0, vz = 0, bob = 0, h = 0, flight = null, tyaw = 0, tpitch = 0, eye = EYE;
    // walls and trunks, kept by the square they stand in
    const put = (i, j, v) => { const k = i * 100003 + j, a = hash.get(k); if (a) a.push(v); else hash.set(k, [v]); };
    for (let n = 0; n < solid.length; n += 4) { const x0 = solid[n], y0 = solid[n + 1], x1 = solid[n + 2], y1 = solid[n + 3], a = Math.floor(Math.min(x0, x1) / HASH - 0.1), b = Math.floor(Math.max(x0, x1) / HASH + 0.1), c = Math.floor(Math.min(y0, y1) / HASH - 0.1), d = Math.floor(Math.max(y0, y1) / HASH + 0.1); for (let i = a; i <= b; i++) for (let j = c; j <= d; j++) put(i, j, n); }
    const trees = W.trees.list.slice(0, W.trees.surveyed); trees.forEach((e, i) => { if (e.k !== 3) put(Math.floor(e.x / HASH), Math.floor(-e.z / HASH), -1 - i); });
    const solidH = W.built.solidH;
    function push(x, y, z) {   // out of whatever is being walked into; z: how high the feet are
      const f = z === undefined ? h : z;
      for (let pass = 0; pass < 3; pass++) {
        let hit = false; const ci = Math.floor(x / HASH), cj = Math.floor(y / HASH);
        for (let i = ci - 1; i <= ci + 1; i++) for (let j = cj - 1; j <= cj + 1; j++) { const a = hash.get(i * 100003 + j); if (!a) continue; for (const n of a) {
          let px, py, r = BODY; if (n < 0) { const e = trees[-1 - n]; px = e.x; py = -e.z; r += 0.3 * e.sw; } else { if (solidH && (f + 1.5 < solidH[n / 2] || f + 0.45 > solidH[n / 2 + 1])) continue; const x0 = solid[n], y0 = solid[n + 1], dx = solid[n + 2] - x0, dy = solid[n + 3] - y0, t = clamp(((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy || 1), 0, 1); px = x0 + dx * t; py = y0 + dy * t; }
          const ex = x - px, ey = y - py, d = Math.hypot(ex, ey); if (d >= r || d < 1e-6) continue; x = px + ex / d * r; y = py + ey / d * r; hit = true;
        } } if (!hit) break;
      }
      return [x, y];
    }
    // place.js may say how high your eyes can be somewhere low (stoop), and what flyers have to go round (hulls): pyramids, each
    // { x, y, a, b: half its sides, g: the level of its foot, h: how high its sides would meet, top: how high it stands }
    const PL = EX.place || {}, stoop = (x, y, z) => PL.stoop && PL.stoop(x, y, z) || EYE, roof = (x, y, z) => PL.roofed && PL.roofed(x, y, z);
    const keepOut = () => { for (const q of PL.hulls || []) { const z = A.z - q.g - 1.6; if (z > q.top) continue; const f = Math.max(0, 1 - Math.max(0, z) / q.h), a = q.a * f + 1.5, b = q.b * f + 1.5, dx = A.x - q.x, dy = A.y - q.y; if (Math.abs(dx) >= a || Math.abs(dy) >= b) continue; if (a - Math.abs(dx) < b - Math.abs(dy)) A.x = q.x + (dx < 0 ? -a : a); else A.y = q.y + (dy < 0 ? -b : b); } };
    A.put = (x, y, yaw, pitch, z) => { flight = null; h = W.floor(x, y, z); [A.x, A.y] = push(x, y); A.yaw = tyaw = yaw; A.pitch = tpitch = pitch || 0; h = W.floor(A.x, A.y, z); A.z = h + (eye = stoop(A.x, A.y, h)); vx = vy = vz = 0; A.fly = false; place(); };
    const place = () => { cam.position.set(A.x, A.z, -A.y); cam.rotation.set(A.pitch, -A.yaw, 0); };
    // a slow flight along a few points, each [x, y, height above the ground] looking at another, for looking at a sight
    A.glide = (from, at, secs, done) => { const V = q => new G.THREE.Vector3(q[0], (W.opts.place && W.opts.place.level ? 0 : W.ground(q[0], q[1])) + q[2], -q[1]); flight = { p: from.map(V), a: at.map(V), t: 0, secs, done }; flight.cp = new G.THREE.CatmullRomCurve3(flight.p, false, 'centripetal'); flight.ca = flight.a.length > 1 ? new G.THREE.CatmullRomCurve3(flight.a, false, 'centripetal') : null; };
    A.gliding = () => !!flight; A.stopGlide = () => { flight = null; };

    /* keys and mouse */
    const code = { KeyW: 'f', ArrowUp: 'f', KeyS: 'b', ArrowDown: 'b', KeyA: 'l', KeyD: 'r', ArrowLeft: 'tl', ArrowRight: 'tr', ShiftLeft: 'run', ShiftRight: 'run', Space: 'up', KeyC: 'dn', KeyQ: 'dn', KeyE: 'up' };
    const typing = e => e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName);
    const kd = e => { if (typing(e) || e.ctrlKey || e.metaKey || e.altKey) return; const k = code[e.code]; if (k && A.on) { keys[k] = true; e.preventDefault(); } if (A.on && e.code === 'KeyF' && !e.repeat) A.toggleFly(); }, ku = e => { const k = code[e.code]; if (k) keys[k] = false; }, clear = () => { for (const k in keys) keys[k] = false; touch.mx = touch.my = 0; };
    D.addEventListener('keydown', kd); D.addEventListener('keyup', ku); G.addEventListener('blur', clear);
    A.toggleFly = () => { if (!A.fly && roof(A.x, A.y, h)) return; A.fly = !A.fly; if (!A.fly) h = W.floor(A.x, A.y, A.z - EYE + 0.4); vz = A.fly ? 5 : 0; opts.onFly && opts.onFly(A.fly); };
    const turn = (dx, dy, k) => { tyaw += dx * k * A.sens; tpitch = clamp(tpitch - dy * k * A.sens, -1.5, 1.5); };
    let drag = null;
    stage.addEventListener('click', () => { if (A.on && !A.touch && D.pointerLockElement !== stage && stage.requestPointerLock) { const p = stage.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } });
    D.addEventListener('mousemove', e => { if (!A.on) return; if (D.pointerLockElement === stage) turn(clamp(e.movementX, -200, 200), clamp(e.movementY, -200, 200), 0.0021); else if (drag) { turn(e.clientX - drag[0], e.clientY - drag[1], -0.0034); drag = [e.clientX, e.clientY]; } });
    stage.addEventListener('mousedown', e => { if (A.on && D.pointerLockElement !== stage) drag = [e.clientX, e.clientY]; }); G.addEventListener('mouseup', () => { drag = null; });
    stage.addEventListener('wheel', e => { if (!A.on) return; e.preventDefault(); A.fov = clamp(A.fov + Math.sign(e.deltaY) * 4, 18, 78); }, { passive: false });

    /* touch: the left half of the screen walks, the right half looks */
    const stick = opts.stick, knob = opts.knob, R = 52; let pinch = 0;
    const ts = e => { if (!A.on) return; for (const t of e.changedTouches) { if (t.target.closest && t.target.closest('button,input,a,[data-ui]')) continue; A.touch = true; if (!touch.move && t.clientX < G.innerWidth * 0.42) { touch.move = { id: t.identifier, x: t.clientX, y: t.clientY }; if (stick) { stick.style.left = t.clientX + 'px'; stick.style.top = t.clientY + 'px'; stick.classList.add('on'); } } else if (!touch.look) touch.look = { id: t.identifier, x: t.clientX, y: t.clientY }; } if (e.cancelable) e.preventDefault(); };
    const tm = e => { if (!A.on) return; for (const t of e.changedTouches) { if (touch.move && t.identifier === touch.move.id) { let dx = t.clientX - touch.move.x, dy = t.clientY - touch.move.y; const l = Math.hypot(dx, dy), k = l > R ? R / l : 1; dx *= k; dy *= k; touch.mx = dx / R; touch.my = -dy / R; touch.run = l > R * 1.5; if (knob) knob.style.transform = `translate(${dx}px,${dy}px)`; } else if (touch.look && t.identifier === touch.look.id) { turn(t.clientX - touch.look.x, t.clientY - touch.look.y, 0.0046); touch.look.x = t.clientX; touch.look.y = t.clientY; } } if (e.cancelable) e.preventDefault(); };
    const te = e => { for (const t of e.changedTouches) { if (touch.move && t.identifier === touch.move.id) { touch.move = null; touch.mx = touch.my = 0; touch.run = false; if (stick) { stick.classList.remove('on'); stick.style.left = stick.style.top = ''; } if (knob) knob.style.transform = ''; } if (touch.look && t.identifier === touch.look.id) touch.look = null; } };
    stage.addEventListener('touchstart', ts, { passive: false }); stage.addEventListener('touchmove', tm, { passive: false }); stage.addEventListener('touchend', te); stage.addEventListener('touchcancel', te);
    A.press = (k, v) => { keys[k] = v; }; A.face = (yaw, pitch) => { A.yaw = tyaw = yaw; if (pitch !== undefined) A.pitch = tpitch = pitch; };

    A.step = dt => {
      if (flight) { const f = flight; f.t = Math.min(1, f.t + dt / f.secs); const e = f.t * f.t * (3 - 2 * f.t), p = f.cp.getPoint(e), a = f.ca ? f.ca.getPoint(e) : f.a[0]; const dx = a.x - p.x, dy = a.y - p.y, dz = a.z - p.z; A.x = p.x; A.y = -p.z; A.z = p.y; A.yaw = tyaw = Math.atan2(dx, -dz); A.pitch = tpitch = Math.atan2(dy, Math.hypot(dx, dz)); place(); if (f.t >= 1) { flight = null; h = W.floor(A.x, A.y, A.z - EYE); if (f.done) f.done(); } return; }
      let f = 0, s = 0, u = 0, run = keys.run || touch.run; if (A.on) { f = (keys.f ? 1 : 0) - (keys.b ? 1 : 0) + touch.my; s = (keys.r ? 1 : 0) - (keys.l ? 1 : 0) + touch.mx; u = (keys.up ? 1 : 0) - (keys.dn ? 1 : 0); tyaw += ((keys.tr ? 1 : 0) - (keys.tl ? 1 : 0)) * dt * 1.7; }
      const pads = A.on && navigator.getGamepads ? navigator.getGamepads() : []; for (const p of pads) if (p && p.connected && p.axes.length > 3) { const z = v => Math.abs(v) < 0.16 ? 0 : v; s += z(p.axes[0]); f -= z(p.axes[1]); tyaw += z(p.axes[2]) * dt * 2.4; tpitch = clamp(tpitch - z(p.axes[3]) * dt * 1.8, -1.5, 1.5); if (p.buttons[7] && p.buttons[7].pressed) run = true; if (A.fly) u += (p.buttons[0] && p.buttons[0].pressed ? 1 : 0) - (p.buttons[1] && p.buttons[1].pressed ? 1 : 0); break; }
      const l = Math.hypot(f, s); if (l > 1) { f /= l; s /= l; }
      const k = 1 - Math.exp(-dt * 26); A.yaw += (tyaw - A.yaw) * k; A.pitch += (tpitch - A.pitch) * k; const sy = Math.sin(A.yaw), cy = Math.cos(A.yaw);
      if (A.fly) {
        const v = run ? 42 : 15, sp = Math.sin(A.pitch), cp = Math.cos(A.pitch), a = 1 - Math.exp(-dt * 3.5); vx += ((sy * cp * f + cy * s) * v - vx) * a; vy += ((cy * cp * f - sy * s) * v - vy) * a; vz += ((sp * f + u) * v - vz) * a; A.x += vx * dt; A.y += vy * dt; A.z += vz * dt;
        const w = W.place.world; A.x = clamp(A.x, w[0] - 60, w[1] + 60); A.y = clamp(A.y, w[2] - 60, w[3] + 60); A.z = clamp(A.z, W.ground(A.x, A.y) + 1.2, W.ground(A.x, A.y) + (EX.place.ceiling || 260)); A.speed = 0; if (PL.hulls) keepOut();
      } else {
        const v = run ? 6.4 : 2.15, a = 1 - Math.exp(-dt * 9); vx += ((sy * f + cy * s) * v - vx) * a; vy += ((cy * f - sy * s) * v - vy) * a; const x0 = A.x, y0 = A.y, n = Math.max(1, Math.ceil(Math.hypot(vx, vy) * dt / 0.25)); for (let i = 0; i < n; i++) [A.x, A.y] = push(A.x + vx * dt / n, A.y + vy * dt / n);
        if (W.deep(A.x, A.y, h) && !W.deep(x0, y0, h)) { A.x = x0; A.y = y0; vx = vy = 0; }
        const w = W.place.world; A.x = clamp(A.x, w[0] + 12, w[1] - 12); A.y = clamp(A.y, w[2] + 12, w[3] - 12); const moved = Math.hypot(A.x - x0, A.y - y0); A.speed = dt > 0 ? moved / dt : 0; A.dist += moved; h += (W.floor(A.x, A.y, h) - h) * (1 - Math.exp(-dt * 14)); bob += moved * (run ? 1.9 : 3.3);
        const b = A.still ? 0 : Math.min(1, A.speed / 2) * (run ? 0.034 : 0.02), goal = h + (eye += (stoop(A.x, A.y, h) - eye) * (1 - Math.exp(-dt * 7))) + Math.sin(bob * 2) * b; A.z = A.z > goal + 0.6 ? A.z - Math.min(A.z - goal, dt * 26) : goal; if (Math.floor(bob / Math.PI) !== A.stepNo) { A.stepNo = Math.floor(bob / Math.PI); if (A.speed > 0.4 && opts.onStep) opts.onStep(A.x, A.y, run); }
      }
      if (Math.abs(cam.fov - A.fov) > 0.05) { cam.fov += (A.fov - cam.fov) * Math.min(1, dt * 12); cam.updateProjectionMatrix(); }
      place();
    };
    A.collide = push; A.feet = () => A.fly ? A.z - EYE : h;
    A.dispose = () => { D.removeEventListener('keydown', kd); D.removeEventListener('keyup', ku); };
  };
})(window);
