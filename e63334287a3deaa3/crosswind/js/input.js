/* Crosswind input: keys (rebindable through ../keybinds.js), mouse, controller (../controls.js) and the touch controls' values,
   turned each step into the aircraft's controls. Keys are slowed, spring back and have less travel at speed, so they can fly. */
(function () {
  'use strict';
  const I = CW.input = { look: { dx: 0, dy: 0, wheel: 0, zoom: false }, stick: { x: 0, y: 0 }, binds: null, pad: null,
    // written by js/touch.js: the stick (x right, y down: pull), the rudder, the throttle once when moved, brake and trim while held
    touch: { x: 0, y: 0, rudder: 0, throttle: null, brake: false, trim: 0 } };
  const down = new Set(), padHeld = new Set(), padStick = { x: 0, y: 0 }, mouse = { x: 0, y: 0, on: false };
  const HOLD = {}; for (const a of CW.ACTIONS) HOLD[a.id] = !!a.hold;
  const { clamp } = CW;
  let kp = 0, kr = 0, ky = 0, wheels = 0, brakeWas = false, spoiled = false;

  I.held = id => padHeld.has(id) || (!!I.binds && I.binds.held(id, down));
  I.clear = () => {
    down.clear(); padHeld.clear(); padStick.x = padStick.y = 0; mouse.on = false; kp = kr = ky = 0;
    const t = I.touch; t.x = t.y = t.rudder = t.trim = 0; t.throttle = null; t.brake = false;
  };
  I.reset = () => { I.clear(); I.look.dx = I.look.dy = I.look.wheel = 0; I.look.zoom = false; I.stick.x = I.stick.y = 0; wheels = 0; brakeWas = false; spoiled = false; };

  // toward a target: slower away from the middle, quicker back to it
  function ramp(v, to, dt) { const rate = v * to < 0 ? 6 : Math.abs(to) > Math.abs(v) ? 2.2 : 4.5; return v < to ? Math.min(to, v + rate * dt) : Math.max(to, v - rate * dt); }
  const curve = v => v * (0.4 + 0.6 * Math.abs(v)), most = (a, b) => Math.abs(b) > Math.abs(a) ? b : a;

  I.step = function (dt, c, forced) {
    const k = c.controls, o = c.out, s = c.spec, S = CW.S, t = I.touch, ap = CW.sim && CW.sim.ap;
    // how far a key or a thumb moves the elevator: less the faster it goes, all of it near the ground's speeds
    const ref = s.v.app * 1.15, fast = Math.min(1, (ref / Math.max(o.ias, ref)) ** 2), pt = Math.max(0.24, 0.52 * fast), rt = 0.62 + 0.25 * fast;
    kp = ramp(kp, ((I.held('noseUp') ? 1 : 0) - (I.held('noseDown') ? 1 : 0)) * pt, dt);
    kr = ramp(kr, ((I.held('rollR') ? 1 : 0) - (I.held('rollL') ? 1 : 0)) * rt, dt);
    ky = ramp(ky, (I.held('yawR') ? 1 : 0) - (I.held('yawL') ? 1 : 0), dt);
    const ps = curve(padStick.x), qs = curve(padStick.y), mx = S.mouseFly && mouse.on ? curve(mouse.x) : 0, my = S.mouseFly && mouse.on ? curve(mouse.y) : 0;
    const flip = S.invert ? -1 : 1, travel = Math.max(0.55, fast);
    let pitch = most(kp, most(qs * travel, most(curve(t.y) * travel, my * travel))) * flip * S.sens;
    let roll = most(kr, most(ps * rt, most(curve(t.x) * rt, mx * rt))) * S.sens;
    // Easy hides the touch rudder, so on the ground the stick's left and right steers too (it comes in over half a second, or a bank held at touchdown would swerve)
    wheels = o.onGround && c.assist === 'easy' ? Math.min(1, wheels + dt * 2) : 0;
    const yaw = most(ky, most(t.rudder, curve(t.x) * wheels));
    I.stick.x = clamp(roll, -1, 1); I.stick.y = clamp(pitch, -1, 1);

    // a firm push takes the aircraft back from the autopilot
    if (ap && ap.on) {
      const push = Math.max(Math.abs(kp) / pt, Math.abs(kr) / rt, Math.abs(padStick.x), Math.abs(padStick.y), Math.abs(t.x), Math.abs(t.y), Math.abs(mx), Math.abs(my), forced ? Math.abs(forced.pitch || 0) : 0, forced ? Math.abs(forced.roll || 0) : 0);
      if (push > 0.4) ap.off('stick');
    }
    k.pitch = clamp(pitch, -1, 1); k.roll = clamp(roll, -1, 1); k.yaw = clamp(yaw, -1, 1);
    const thr = (I.held('thrUp') ? 1 : 0) - (I.held('thrDown') ? 1 : 0);
    if (thr) k.throttle = clamp(k.throttle + thr * 0.55 * dt, 0, 1);
    if (t.throttle != null) { k.throttle = clamp(t.throttle, 0, 1); t.throttle = null; }
    const trim = clamp((I.held('trimUp') ? 1 : 0) - (I.held('trimDown') ? 1 : 0) + t.trim, -1, 1);
    if (trim) k.trim = clamp(k.trim + trim * 0.14 * dt, -1, 1);
    const brake = I.held('brake') || t.brake;
    if (brake && !brakeWas && k.parkBrake && o.gs < 1) k.parkBrake = false;       // stepping on the brakes lets the parking brake off
    brakeWas = brake; k.brake = brake ? 1 : 0;
    // on a phone there is no reverse or spoiler button: braking an airliner fast uses both
    const all = s.jet && t.brake && o.onGround && o.gs > 35;
    k.reverse = I.held('reverse') || all;
    if (all) { k.spoilers = 1; spoiled = true; } else if (spoiled && (o.gs < 5 || !o.onGround || k.throttle > 0.3)) { k.spoilers = 0; spoiled = false; }      // and they fold away again
    if (forced) Object.assign(k, forced);
  };

  // the things said once
  function act(a) {
    if (CW.state() !== 'play') return; const sim = CW.sim, c = sim.craft; if (!c || c.crashed) return;
    const k = c.controls, o = c.out, s = c.spec, id = a.id;
    if (id === 'flapsDown') k.flaps = Math.min(k.flaps + 1, s.flaps.length - 1);
    else if (id === 'flapsUp') k.flaps = Math.max(0, k.flaps - 1);
    else if (id === 'gear') { if (s.retract && !o.onGround) k.gear = k.gear ? 0 : 1; }
    else if (id === 'parkBrake') k.parkBrake = !k.parkBrake;
    else if (id === 'spoilers') k.spoilers = k.spoilers > 0.5 ? 0 : 1;
    else if (id === 'engine') { if (!c.setEngine(!o.engines.some(Boolean))) CW.hud.say(CW.t('The engine will not start.'), { kind: 'caution', hold: 3 }); }
    else if (id === 'lights') o.lights.landing = !o.lights.landing;
    else if (id === 'autopilot') autopilot(sim, c);
  }
  const LOW = 'Below 1,000 feet you fly this landing yourself.';
  function autopilot(sim, c) {
    if (sim.ap.on) { sim.ap.off(); return; }
    const o = c.out, e = sim.tuned;
    if (CW.flights.apLow(sim)) { CW.hud.say(CW.t(LOW), { kind: 'caution', hold: 4 }); return; }
    if (!CW.flights.set() && c.spec.jet && !o.onGround && e && e.ils) {
      const a = CW.nav.approach(c.pos, e, {});
      if (a.ok && a.dist < 15 * CW.NM && Math.abs(CW.wrap(o.hdg - e.hdg)) < 1.2) { sim.ap.engage({ nav: 'ils', end: e }); return; }
    }
    if (!o.onGround) sim.ap.engage({ hdg: o.hdg, alt: o.alt, spd: o.ias });
  }

  I.frame = function () { if (I.pad) I.pad.poll(); };

  I.init = function () {
    I.binds = Keybinds.create({ game: 'crosswind', title: 'Controls', mouse: false,
      actions: CW.ACTIONS.map(a => ({ id: a.id, label: a.label, keys: a.keys, fixed: a.id === 'pause' })) });
    CW.on('action', act);
    addEventListener('keydown', e => {
      if (I.binds.busy() || e.ctrlKey && !/^Control/.test(e.code) || e.metaKey || e.altKey && !/^Alt/.test(e.code)) return;
      if (e.target && /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return;
      const ids = I.binds.actionsFor(e.code), st = CW.state(); if (!ids.length) return;
      if (st === 'play') { e.preventDefault(); down.add(e.code); if (!e.repeat) for (const id of ids) if (!HOLD[id]) CW.emit('action', { id }); }
      else if (st === 'paused' && !e.repeat && ids.indexOf('pause') >= 0) { e.preventDefault(); CW.emit('action', { id: 'pause' }); }
    });
    addEventListener('keyup', e => down.delete(e.code));
    if (window.Controls) {
      Controls.letGo(I.clear);
      const buttons = { a: 'brake', b: 'gear', x: 'flapsDown', y: 'flapsUp', lb: 'yawL', rb: 'yawR', rt: 'thrUp', lt: 'thrDown', up: 'trimDown', down: 'trimUp', left: 'spoilers', right: 'autopilot', view: 'view', ls: 'lights', rs: 'lookReset' };
      const labels = {}; for (const a of CW.ACTIONS) labels[a.id] = a.label; labels.move = 'Bank and pitch'; labels.look = 'Look around'; labels.pause = 'Pause';
      I.pad = Controls.pad({
        playing: () => CW.state() === 'play', buttons, labels,
        press: (id, on) => { if (HOLD[id]) { if (on) padHeld.add(id); else padHeld.delete(id); } else if (on && CW.state() === 'play') CW.emit('action', { id }); },
        move: (x, y) => { padStick.x = x; padStick.y = y; },
        look: (x, y, dt) => { I.look.dx += x * 620 * dt; I.look.dy += y * 620 * dt; },
        pause: () => CW.emit('action', { id: 'pause' }),
        resume: () => { if (CW.state() === 'paused') CW.emit('action', { id: 'pause' }); }
      });
    }
    view(CW.$('view'));
  };

  // the picture: drag to look (with the mouse as the yoke, the right button drags), wheel to move the outside camera,
  // two fingers tapped to look ahead again, a double tap on the panel to look closer
  function view(v) {
    const at = new Map(); let twoAt = 0, moved = 0, tapAt = 0, tapX = 0, tapY = 0;
    v.addEventListener('pointerdown', e => {
      if (CW.S.mouseFly && e.pointerType === 'mouse' && e.button !== 2) return;
      at.set(e.pointerId, { x: e.clientX, y: e.clientY }); try { v.setPointerCapture(e.pointerId); } catch (x) {}
      if (at.size === 1) moved = 0; else if (at.size === 2) twoAt = performance.now();
    });
    const up = e => {
      if (!at.delete(e.pointerId) || at.size) return; const now = performance.now();
      if (twoAt && now - twoAt < 350 && moved < 24) CW.emit('action', { id: 'lookReset' });
      else if (!twoAt && moved < 8 && e.clientY > innerHeight * 0.55 && CW.inside && CW.inside()) {
        if (now - tapAt < 320 && Math.hypot(e.clientX - tapX, e.clientY - tapY) < 40) { I.look.zoom = !I.look.zoom; tapAt = 0; } else { tapAt = now; tapX = e.clientX; tapY = e.clientY; }
      }
      twoAt = 0;
    };
    v.addEventListener('pointerup', up); v.addEventListener('pointercancel', up);
    v.addEventListener('pointermove', e => { const p = at.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; moved += Math.abs(dx) + Math.abs(dy); I.look.dx += dx / at.size; I.look.dy += dy / at.size; });
    addEventListener('pointermove', e => {
      if (!CW.S.mouseFly || e.pointerType !== 'mouse') return; const r = innerHeight * 0.36, x = (e.clientX - innerWidth / 2) / r, y = (e.clientY - innerHeight / 2) / r;
      mouse.x = Math.abs(x) < 0.05 ? 0 : clamp(x, -1, 1); mouse.y = Math.abs(y) < 0.05 ? 0 : clamp(y, -1, 1); mouse.on = !at.size;
    });
    v.addEventListener('wheel', e => { I.look.wheel += e.deltaY; }, { passive: true });
    v.addEventListener('contextmenu', e => e.preventDefault());
  }
})();
