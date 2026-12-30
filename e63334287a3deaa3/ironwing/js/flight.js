/* WWII: Ironwing flight: the player's aircraft and the camera.
   The flight model runs in the fixed 60 Hz step: lift from angle of attack (with a stall), drag (parasite, induced,
   gear, flaps), side force from sideslip, propeller thrust that fades with speed, and gravity. The stick commands
   rotation rates scaled by airspeed; the nose weathervanes into the airflow. Every number is in IW.TUNING.fighter
   (the Kestrel) or IW.TUNING.jet (the Whistler of the last missions): P.create(kind) picks the type.
   Mouse aim (the default on a computer) is an instructor: the camera points where you want to go and the stick is
   flown for you toward it, keeping the wing under TUNING.fighter.aoaLimit. On a touch screen the same instructor flies
   what the thumb asks for (askTurn): sideways is a turn, up and down a climb or a dive. Direct mode, and touch with
   "Full stick control" on (settings, fullStick), fly the stick itself.
   Decks and runways come from IW.units.decks() (moving with their ship); touching down with the gear down, slowly
   enough and wings level is a landing, anything else a crash. A carrier's wires stop you in its landing zone. */
(function () {
  'use strict';
  const REARM = IW.byTouch('Go and land to rearm: hold L', 'Go and land to rearm: hold Land');
  const READY = IW.byTouch('Ready to launch: full throttle (W)', 'Ready to launch: full throttle');
  const T = IW.TUNING, V3 = THREE.Vector3, Q = THREE.Quaternion, deg = IW.deg;
  let F = T.fighter;      // the numbers of the type being flown (P.create sets it: 'fighter' or 'jet')
  const P = IW.player = {
    pos: new V3(), prev: new V3(), vel: new V3(), q: new Q(), prevQ: new Q(), w: { p: 0, r: 0, y: 0 },
    throttle: 0, rpm: 0, gear: 1, gearWant: 1, flaps: 0, flapsWant: 0, hp: F.hp, alive: true, team: 'blue', kind: 'fighter',
    state: 'fly', grounded: false, deck: null, arrest: false, aoa: 0, beta: 0, gload: 1, stalled: false, speed: 0,
    ammo: T.guns.ammo, bombs: 0, rockets: 0, loadout: { bombs: 0, rockets: 0 }, ctl: { pitch: 0, roll: 0, yaw: 0, flaps: 0, gear: 1 },
    render: new V3(), renderQ: new Q(), landedByHand: 0, landings: 0, rearmT: 0, deadT: 0, smokeT: 0, hits: [], radius: 6, isPlayer: true
  };
  const tF = new V3(), tU = new V3(), tR = new V3(), tA = new V3(), tB = new V3(), tW = new V3(), tq = new Q();
  P.fwd = (out) => (out || new V3()).set(0, 0, 1).applyQuaternion(P.q);
  P.up = (out) => (out || new V3()).set(0, 1, 0).applyQuaternion(P.q);
  P.hitSpheres = function () {   // gameplay hit volumes (world space), never read from the mesh
    const f = P.fwd(tA), r = tB.set(-1, 0, 0).applyQuaternion(P.q);
    return [[P.pos.clone(), 1.7], [P.pos.clone().addScaledVector(r, 3.6).addScaledVector(f, 0.4), 1.5], [P.pos.clone().addScaledVector(r, -3.6).addScaledVector(f, 0.4), 1.5], [P.pos.clone().addScaledVector(f, -3.8), 1.2]];
  };

  // kind: 'fighter' (the Kestrel) or 'jet' (the Whistler, the later missions): a mission names it as def.aircraft
  /* your own aircraft stands right where a bomb ring lies on a level run, and a rocket's target in a shallow dive: with a bomb or a rocket left
     and an enemy ship or building close in front, it goes more than half see-through until you are past (art.js, seeThrough) */
  let see = null, seeK = 1;
  function inTheWay() {
    if (P.state !== 'fly' || P.grounded || !P.alive || !(P.bombs > 0 || P.rockets > 0) || !IW.playing()) return false;
    const f = P.fwd(tA).setY(0).normalize(), near = e => { if (!e.alive || e.team === 'blue') return false; const d = tB.copy(e.pos).sub(P.pos).setY(0).length(); return d < T.cam.clear && (d < 120 || tB.dot(f) > d * 0.8); };
    return IW.units.ships.some(near) || IW.units.structures.some(near);
  }
  P.create = function (kind) {
    kind = T[kind] && kind !== 'fighter' ? kind : 'fighter';
    if (P.model && P.kind === kind) return;
    if (P.model) P.model.root.parent && P.model.root.parent.remove(P.model.root);
    P.kind = kind; F = T[kind]; P.jet = kind === 'jet';
    P.model = IW.art.plane(kind, 'blue', true);
    IW.world.scene.add(P.model.root); see = IW.art.seeThrough(P.model.root); seeK = 1;
    IW.emit('aircraft', P.model);      // (js/locker.js paints it)
  };
  // put the aircraft somewhere: spot = { deck, lx, lz, heading } on a deck, or { pos, dir, speed } in the air
  P.place = function (spot) {
    P.alive = true; P.hands = 1e9; P.hp = F.hp; P.state = 'fly'; P.arrest = false; P.landed = false; P.catT = 0; P.stalled = false; P.deadT = 0; P.w.p = P.w.r = P.w.y = 0;
    P.ammo = T.guns.ammo; P.bombs = P.loadout.bombs; P.rockets = P.loadout.rockets; P.landingAt = null; P.burst = []; IW.debrief.clear();
    if (spot.deck) {
      const d = spot.deck; P.deck = d; P.grounded = true; P.gear = P.gearWant = 1; P.flaps = P.flapsWant = 0.5; P.throttle = 0; P.rpm = 0.25; P.launched = P.tookOff = true; P.flapsIn = false;
      P.pos.copy(d.toWorld(spot.lx || 0, d.y + F.gearH, spot.lz)); P.vel.copy(d.vel);
      P.q.setFromAxisAngle(new V3(0, 1, 0), d.heading + (spot.yaw || 0)); tq.setFromAxisAngle(new V3(1, 0, 0), -(F.sit == null ? 6 : F.sit) * deg); P.q.multiply(tq);
    } else {
      P.deck = null; P.grounded = false; P.gear = P.gearWant = 0; P.flaps = P.flapsWant = 0; P.launched = P.tookOff = P.flapsIn = false; P.throttle = 0.8; P.rpm = 0.8;
      P.pos.copy(spot.pos); const d = spot.dir.clone().normalize();
      P.q.setFromUnitVectors(new V3(0, 0, 1), d); P.vel.copy(d).multiplyScalar(spot.speed || 120);
    }
    P.prev.copy(P.pos); P.prevQ.copy(P.q); P.render.copy(P.pos); P.renderQ.copy(P.q);
    cutFade(0);
    if (P.model.reset) P.model.reset();   // a wing torn off last time goes back on
    P.trailSt = {}; P.spinRate = 3.2; P.smokeAt = null;
    P.model.root.visible = true;
    IW.camera.reset();
  };

  // on a deck or the ground, or only just off it
  P.low = () => P.grounded || P.pos.y - Math.max(IW.world.groundAt(P.pos.x, P.pos.z), ...IW.units.decks().map(d => { const l = d.toLocal(P.pos); return d.inside(l.x, l.z, 30) ? d.y : -99; })) < F.gearH + 6;
  // ---------------------------------------------------------------- controls
  const I = IW.input;
  const HANDS = ['thrUp', 'thrDown', 'fire', 'rocket', 'bomb'], handAim = new V3();
  let mouseStick = { x: 0, y: 0 }, landHold = 0, waiting = false, easing = false;      // (waiting: Land is being held until the enemies are gone)
  function controls(dt) {
    const S = IW.S, k = (a) => I.held(a) ? 1 : 0;
    /* P.hold (a direction, with P.holdY the height to keep): an opening film is playing, and the aircraft flies itself
       straight and level until play begins. The nose is aimed above the horizon by the wing's own angle, a little more
       or less for any drift, so play starts at the height the mission chose. */
    if (P.hold) {
      I.mdx = I.mdy = 0; if (P.grounded) return { pitch: 0, roll: 0, yaw: 0 };
      tF.copy(P.hold).setY(0).normalize(); tF.y = Math.tan(IW.clamp(P.aoa + ((P.holdY == null ? P.pos.y : P.holdY) - P.pos.y) * 0.003 - P.vel.y * 0.006, -0.2, 0.2));
      return instructor(tF.normalize(), 0);
    }
    // throttle
    if (I.throttle != null) P.throttle = I.throttle;
    else P.throttle = IW.clamp(P.throttle + (k('thrUp') - k('thrDown')) * F.throttleRate * dt, 0, 1);
    if (I.pressed('gear')) {
      // a weight-on-wheels interlock: the gear will not come up on (or just above) a deck or the ground
      if (P.gearWant > 0.5 && P.low()) IW.hud.toast('Climb first: the gear stays down near the ground');
      else { P.gearWant = P.gearWant > 0.5 ? 0 : 1; if (P.gearWant) { P.tookOff = false; if (P.flapsWant < 0.5) P.flapsWant = 0.5; } else { P.launched = false; P.flapsIn = P.flapsWant > 0; } IW.audio.clunk(); IW.hud.toast(P.gearWant ? 'Gear down' : P.flapsIn ? 'Gear up: the flaps follow' : 'Gear up'); }
    }
    if (I.pressed('flaps')) { const first = P.tookOff && !P.grounded; if (first) P.tookOff = false; P.flapsIn = false; P.flapsWant = P.flapsWant > (first ? 0.2 : 0.6) ? 0 : P.flapsWant > 0.2 ? 1 : 0.5; IW.hud.toast(P.flapsWant ? IW.t('Flaps {n}%', { n: Math.round(P.flapsWant * 100) }) : 'Flaps up'); }
    let roll = (k('rollR') - k('rollL')) + (k('rollR2') - k('rollL2')), pitch = k('pitchUp') - k('pitchDown'), yaw = k('yawR') - k('yawL');
    const manual = roll !== 0 || pitch !== 0;
    const st = IW.touch ? P.thumb() : I.stick;
    let mode = IW.touch ? S.fullStick ? 'stick' : 'turn' : S.control === 'direct' ? 'direct' : 'aim';
    if (mode === 'direct') {
      mouseStick.x = IW.clamp(mouseStick.x + I.mdx * 0.004 * S.sens, -1, 1); mouseStick.y = IW.clamp(mouseStick.y + I.mdy * 0.004 * S.sens * (S.invert ? -1 : 1), -1, 1);
      mouseStick.x *= Math.exp(-2.2 * dt); mouseStick.y *= Math.exp(-1.2 * dt);
      roll += mouseStick.x; pitch += mouseStick.y;
    }
    I.mdx = I.mdy = 0;
    // P.hands: seconds since you last did anything with the aircraft (units.js, U.meet): a stick, a key, or the mouse moved by a couple of degrees
    if (st.active || manual || yaw || HANDS.some(I.held) || Math.abs(mouseStick.x) + Math.abs(mouseStick.y) > 0.05 || !IW.touch && handAim.distanceToSquared(IW.camera.aim) > 1e-3) { P.hands = 0; handAim.copy(IW.camera.aim); } else P.hands += dt;
    const out = { pitch: 0, roll: 0, yaw: IW.clamp(yaw, -1, 1) };
    if (mode === 'turn') {
      const ins = instructor(drawn(askTurn(IW.clamp(st.x + roll, -1, 1), IW.clamp(st.y + pitch, -1, 1), dt), st), out.yaw, st.y + pitch < -T.touch.deep); if (ins.avoid) levelY = null;
      else if (bankAsk != null) ins.roll = IW.clamp((bankAsk - bankAngle()) * 2.6 - P.w.r * 0.2, -1, 1);
      Object.assign(out, ins);
    } else if (mode === 'stick') {
      out.pitch = IW.clamp(st.y + pitch, -1, 1); out.roll = IW.clamp(st.x + roll, -1, 1);
      // let go of the stick, or hold the thumb still at its middle, and the wings level themselves; with nobody pulling she comes out of a dive by herself too
      if (!manual && !st.x && !st.y) { out.roll = IW.clamp(-bankAngle() * 1.6, -0.6, 0.6); if (!P.grounded && !P.finalDeck() && (easing = mustPull(easing ? 60 : 30)) && Math.abs(bankAngle()) < 1.2) out.pitch = 1; } else easing = false;
      out.pitch = aoaLimit(out.pitch);
    } else if (mode === 'aim' && steer(manual, roll, pitch, dt)) {
      Object.assign(out, instructor(IW.camera.aim, out.yaw));
    } else if (mode === 'aim' && !manual) {
      Object.assign(out, instructor(IW.camera.aim, out.yaw));
    } else {
      out.pitch = aoaLimit(IW.clamp(pitch, -1, 1)); out.roll = IW.clamp(roll, -1, 1);
      if (mode === 'aim') { const ins = instructor(IW.camera.aim, out.yaw); if (!pitch) out.pitch = ins.pitch; if (!roll) out.roll = ins.roll; }
    }
    return out;
  }
  // no mouse (a trackpad player, or a hand off it): if it has not moved for three seconds when a key goes down, the arrows and
  // A D move the circle instead of the stick, up to 28 degrees ahead of the nose, and the instructor flies the turn. Let go
  // and the aircraft keeps the heading it has reached
  let keySteer = false, keyWas = false;
  function steer(on, roll, pitch, dt) {
    const C = IW.camera; C.quiet = (C.quiet || 0) + dt;
    if (on && !keyWas) keySteer = C.quiet > 3 && !P.grounded; keyWas = on;
    if (!keySteer) return false;
    const f = P.fwd(tF), h = Math.atan2(f.x, f.z), e = Math.asin(IW.clamp(f.y, -1, 1)), a = C.aim, lim = 28 * deg;
    if (!on) { keySteer = false; C.point(h, e); return true; }
    const y = IW.clamp(IW.wrapPi(Math.atan2(a.x, a.z) - h) - roll * 70 * deg * dt, -lim, lim), ap = Math.asin(IW.clamp(a.y, -1, 1));
    const p = IW.clamp(ap + pitch * 45 * deg * dt, Math.max(e - lim, -65 * deg), Math.min(e + lim, 65 * deg)); C.point(h + y, p); return true;
  }
  /* The stick of a touch screen (unless "Full stick control" is on): what the thumb asks for, as a direction for the same
     instructor to fly. Sideways is a turn: a third of the way banks about 40 degrees, all the way is as tight as she goes.
     Down or up is a climb or a dive at an angle that grows with it (nearly straight up is a straight dive, wings level); with neither she keeps her height, in a turn too. Let go
     and she levels on the heading she has reached. On a deck it steers, and she lifts off by herself; coming in to land with
     the thumb off, the direction is the spot to touch down on, as if the mouse held its circle there.
     turnH: the heading asked for. levelY: the height to keep (null: not level yet). diveE: how far down the nose should be by now, in a dive with a turn in it. */
  const askAim = new V3(0, 0, 1); let turnH = 0, turning = false, bankAsk = null, diveE = null, settle = 0, levelY = null, aoaS = 0;
  function askTurn(x, y, dt) {
    const less = (a, b, k) => Math.sign(a) * Math.max(0, Math.abs(a) - k * Math.abs(b)) / (1 - k * Math.abs(b)), x0 = x; x = less(x, y, 0.15); y = less(y, x0, 0.3); if (Math.abs(x) < -y * (diveE == null ? 0.11 : 0.07)) x = 0;      // a thumb is never quite straight: a turn meant level stays level
    const K = T.touch, f = P.fwd(tF), h = Math.atan2(f.x, f.z), ax = Math.abs(x), dive = -y > ax * 1.2, q = dive ? ax / -y : 1, slant = IW.lerp(3, 12, IW.sstep(0, 0.45, q)) * deg; let e;      // (slant: how fast she comes round in a dive with a turn in it, rad/s)
    aoaS = P.grounded ? 0 : IW.damp(aoaS, P.aoa, 5, dt);
    if (P.grounded) { levelY = null; bankAsk = null; if (x) turnH = h - x * 25 * deg; else if (turning) turnH = h; turning = !!x; e = (4 + Math.max(0, y) * 12) * deg; }
    else {
      if (x) {
        const hard = IW.sstep(0.85, 1, ax), w = dive ? slant : IW.lerp(T.g * Math.tan(K.bank * Math.pow(ax, 0.6)) / Math.max(50, P.speed), 70 * deg, hard), lim = IW.lerp(8, 28, hard) * deg;
        let d = IW.wrapPi(turnH - h); if (d * x > 0) d = 0;      // (the thumb went over to the other side: the turn starts from the nose)
        turnH = h + IW.clamp(d - Math.sign(x) * w * dt, -lim, lim); turning = true; settle = 0.8;
      } else if (turning) { turnH = h; if (Math.abs(bankAngle()) < 6 * deg) settle -= dt; turning = settle > 0; }      // let go: the wings level first and stay so for a moment, and the heading is the one she has then
      if (!x && y) turnH = h;
      // the bank: the instructor's in a turn, but none until she is level after one and none in a straight dive or climb (left to himself he rolls her right over there, to pull down)
      bankAsk = !x && (turning || y) ? 0 : null;
      const fin = P.finalDeck(), ask = Math.sign(y) * Math.pow(Math.abs(y), 0.8) * (y > 0 ? K.climb : K.dive);
      if (fin) { const l = fin.toLocal(P.pos); e = ask + Math.atan2(fin.y + F.gearH - P.pos.y, Math.max(60, fin.touchdown().z - l.z)); levelY = null; }
      else if (y) { levelY = null; e = ask + aoaS * Math.cos(bankAngle()); }
      else {
        const vy = P.vel.y; if (levelY == null && Math.abs(vy) < 6) levelY = P.pos.y;
        let c = levelY == null ? 0 : IW.clamp((levelY - P.pos.y) * 0.003 - vy * 0.006, -0.12, 0.12);
        if (P.launched && P.pos.y < IW.world.groundAt(P.pos.x, P.pos.z) + 90) { c = 0.07; levelY = null; }      // just off the deck: a gentle climb
        e = c + aoaS * Math.cos(bankAngle());
      }
      // near the sea or the ground a dive flattens out by itself, later with the thumb right up (a dive meant for a target)
      if (!fin && e < 0) {
        const deep = y < -K.deep, land = Math.max(IW.world.landAt(P.pos.x, P.pos.z), IW.world.landAt(P.pos.x + P.vel.x * 1.5, P.pos.z + P.vel.z * 1.5)), over = P.pos.y - (land > 0 ? land + (deep ? 24 : 40) : deep ? 15 : 25) - 20 * Math.min(1, Math.abs(bankAngle()));
        e = Math.max(e, -Math.asin(IW.clamp(over / (deep ? 1.2 : 1.6) / Math.max(40, P.speed), -0.06, 1)) + (over < 60 ? aoaS * Math.cos(bankAngle()) : 0));
      }
      const n = Math.asin(IW.clamp(f.y, -1, 1));
      /* a dive with a turn in it: she comes round while her nose goes down. The wing can do both at once only when banked right over, a little past upright on
         her side while the nose is still going down and less once it is there: the bank is the one at which the lift gives that turn and that much drop.
         (Pushed down with a gentle bank she swung the other way first, and came round only when the dive was reached.) */
      if (x && dive && !fin) {
        if (diveE == null) diveE = n; const e0 = diveE, V = Math.max(50, P.speed); diveE = IW.clamp(Math.max(e, diveE - IW.lerp(18, 8, Math.min(1, q / 0.8)) * deg * dt), n - 8 * deg, n + 8 * deg);
        bankAsk = Math.sign(x) * Math.min(Math.atan2(V * slant, T.g * Math.cos(n) + V * Math.min(0, (diveE - e0) / dt)), IW.lerp(85, 105, IW.sstep(0.07, 0.2, q)) * deg); e = diveE;
      } else diveE = null;
      e = IW.clamp(e, n - IW.lerp(12, 5, Math.min(1, ax * 3)) * deg, n + 20 * deg);
    }
    return askAim.set(Math.sin(turnH) * Math.cos(e), Math.sin(e), Math.cos(turnH) * Math.cos(e));
  }
  /* the thumb's stick while an enemy aircraft is close in front (not a ship: a bomb run needs its small corrections): its middle turns slower, so that a mark can be held on him; pushed all the way it is the whole stick */
  const thumb = { x: 0, y: 0, active: false }; let nearT = 0, slowK = 1;
  P.thumb = function () {
    const s = I.stick, K = T.touch, f = P.fwd(tF); thumb.active = s.active;
    if (IW.time - nearT >= 0.1 || IW.time < nearT) {
      nearT = IW.time; const by = e => { if (!e.alive || e.team === 'blue' || e.falling) return false; const d = tB.copy(e.pos).sub(P.pos), l = d.length(); return l < K.near && d.dot(f) > Math.cos(K.cone + Math.min(0.5, 12 / l)) * l; };
      const on = !P.grounded && P.state === 'fly' && (IW.units.planes.some(by)); slowK = IW.clamp(slowK + (on ? -0.2 : 0.2), K.slow, 1);
    }
    const c = v => v * (slowK + (1 - slowK) * Math.abs(v)); thumb.x = c(s.x); thumb.y = c(s.y); return thumb;
  };
  /* and with the thumb on the stick the nose is drawn a little towards where the guns have to point for the enemy aircraft nearest to it: less the further off he is and the
     harder the stick is pushed, nothing outside the cone, and as much as Aim assist and the difficulty say. A mouse puts its circle on him and leaves it there; a thumb would have to hold the turn as well. */
  const drawTo = new V3();
  function drawn(v, st) {
    const K = T.touch, push = Math.hypot(st.x, st.y), help = Math.min(1, IW.S.assist * IW.diff().assist); if (!st.active || P.grounded || P.gear > 0.5 || push > 0.9 || !(help > 0)) return v;
    const f = P.fwd(tF); let best = K.cone;
    for (const e of IW.units.planes) {
      if (!e.alive || e.team === 'blue' || e.falling || e.pos.distanceToSquared(P.pos) > K.near * K.near) continue;
      const t = IW.intercept(P.pos, e.pos, tA.copy(e.vel).sub(P.vel), T.guns.speed); if (!t) continue;
      const d = tB.copy(e.pos).sub(P.pos).addScaledVector(tA, t); d.y += 0.5 * T.g * t * t; d.normalize(); const a = d.angleTo(f); if (a < best) { best = a; drawTo.copy(d); }
    }
    if (best >= K.cone) return v;
    const sx = -IW.wrapPi(Math.atan2(drawTo.x, drawTo.z) - Math.atan2(f.x, f.z)), sy = Math.asin(IW.clamp(drawTo.y, -1, 1)) - Math.asin(IW.clamp(f.y, -1, 1)), away = Math.max(0, -(st.x * sx + st.y * sy) / (push * Math.hypot(sx, sy) + 1e-6)) * Math.min(1, push / 0.15);      // (a thumb that pushes away from him is after somebody else, or leaving: then he does not hold the nose)
    const k = K.draw * help * Math.min(1, 2 * (1 - best / K.cone)) * (1 - 0.6 * push) * (1 - away); if (k > 0.2) { bankAsk = null; diveE = null; }
    return v.lerp(drawTo.multiplyScalar(2).sub(f), k).normalize();      // (as far again past him as he is off the nose: she comes round a little behind what is asked)
  }
  P.bank = bankAngle;
  function bankAngle() { tU.set(0, 1, 0).applyQuaternion(tq.copy(P.q).invert()); return Math.atan2(tU.x, tU.y); }
  function aoaLimit(p) {
    if (p > 0) {
      const lim = (F.aoaLimit + 2) * deg; if (P.aoa > F.aoaLimit * deg) p = Math.min(p, IW.clamp((lim - P.aoa) / (2 * deg), 0, 1));
      if (F.gLimit && P.gload > F.gLimit - 1.5) p = Math.min(p, IW.clamp((F.gLimit - P.gload) / 1.5, -0.25, 1));   // the jet eases off the pull at its g limit
    }
    return p;
  }
  // the friendly deck or runway you are coming in to land on: gear down, behind it (or over its near end) and heading its way
  P.finalDeck = function () {
    if (P.gearWant < 0.5 || P.grounded || !P.alive) return null;
    const v = Math.hypot(P.vel.x, P.vel.z);
    for (const d of IW.units.decks()) {
      const l = d.toLocal(P.pos), dz = d.touchdown().z - l.z; if (dz > 3000 || dz < -60 || Math.abs(l.x) > 40 + Math.max(0, dz) * 0.25) continue;
      if (P.vel.x * d.dir.x + P.vel.z * d.dir.z > v * 0.85) return d;
    }
    return null;
  };
  // must the pull-out start now? Fly the next few seconds as a hard pull from here and see whether it clears the sea and the
  // land ahead (along the turn you are in). Asked every step, so a dive at a target goes on until the last safe moment and
  // rising ground is seen coming
  const LOOK = [0.3, 0.6, 0.9, 1.2, 1.5, 1.8, 2.1, 2.4, 2.8, 3.2, 3.6, 4, 4.5, 5, 5.7, 6.5], FAR = LOOK.concat(7.3, 8.2, 9.2);
  // (late: s before the pull begins, for a person who has to read the warning first; g: how much of the wing is used; dry: only land counts, flying low over the sea is no danger)
  function mustPull(margin, late, g, dry) {
    const V = P.speed, vy = P.vel.y, a = IW.clamp(Math.min(0.5 * T.rho * V * V * F.wing * 1.2 / F.mass, (F.gLimit || 7) * T.g) * (g || 0.75) - T.g, 1.5, 40), bank = bankAngle(), wait = (late || 0) + 0.3 + Math.abs(bank) / 1.8;
    const fall = T.g * (1 - Math.cos(bank)) * 0.6, v1 = vy - fall * wait;      // what it loses while the wings come level
    const top = Math.max(v1, V * 0.6), tc = (top - v1) / a;      // it climbs no steeper than about 37 degrees
    for (const t of late ? FAR : LOOK) {
      const u = Math.max(0, t - wait), w = Math.min(u, tc), s = Math.min(t, wait), y = P.pos.y + vy * s - 0.5 * fall * s * s + v1 * w + 0.5 * a * w * w + top * (u - w);
      const h = turnW * t * 0.5, k = Math.abs(h) > 0.01 ? Math.sin(h) / h : 1, c = Math.cos(h) * k * t, q = Math.sin(h) * k * t;      // the chord of the turn
      const land = IW.world.landAt(P.pos.x + P.vel.x * c + P.vel.z * q, P.pos.z + P.vel.z * c - P.vel.x * q); if (y < (land > 0 ? land + margin * 1.6 : dry ? -99 : margin)) return true;
    }
    return false;
  }
  /* PULL UP on the screen (hud.js): the same question, asked for a person. It is said while there is still time to read it and to pull no harder than most
     do: 1.6 s in a dive (less in a shallow one). Level or climbing only a hillside dead ahead is worth a warning, and later (0.7 s), or it would be up all the way through a valley */
  let warnT = -1, warn = false, ahead = 0, keepT = -9;      // (ahead: for how many looks in a row a hillside has been in the way. Three, 0.3 s, and seven in a hard turn: at the bend of a valley the path sweeps over a wall that the turn then clears)
  P.pullUp = function () {
    const t = IW.mission.time; if (t >= warnT && t - warnT < 0.1) return warn; warnT = t;
    const dive = P.vel.y < -12; if (P.grounded || P.state !== 'fly' || P.finalDeck() || P.gear > 0.5 && P.pos.y - Math.max(0, IW.world.landAt(P.pos.x, P.pos.z)) < 60) return warn = false;
    if (dive && mustPull(warn ? 34 : 22, IW.lerp(0.7, 1.6, IW.sstep(12, 45, -P.vel.y)), 0.6)) { if (P.vel.y < -30) keepT = t + 1.2; return warn = true; }
    if (t < keepT && keepT - t < 1.3 && IW.world.landAt(P.pos.x + P.vel.x * 2, P.pos.z + P.vel.z * 2) > 0) return warn = true;      // out of a steep dive among mountains: not "clear" the moment the nose is level, there is the next slope
    ahead = !dive && mustPull(4, 0.7, 0.7, true) ? ahead + 1 : 0; return warn = ahead > (Math.abs(bankAngle()) > 1 ? 6 : 2);
  };
  let pulling = false, holdP = 0, turnW = 0, lastPsi = 0; const aimW = new V3(), lastAim = new V3(0, 0, 1);      // turnW: how fast the flight path is turning (rad/s, left is plus); aimW: how fast the circle is
  // the mouse-aim instructor: fly the stick so the nose follows the aim direction
  // (deep: the dive is held on purpose, so the pull-out waits a little longer)
  function instructor(aim, yawIn, deep) {
    tA.copy(aim).applyQuaternion(tq.copy(P.q).invert());   // aim in the aircraft's own frame
    const off = Math.acos(IW.clamp(tA.z, -1, 1));
    const pErr = Math.atan2(tA.y, Math.max(0.05, tA.z)), yErr = Math.atan2(-tA.x, Math.max(0.05, tA.z));
    // far off: bank so the aim is overhead and pull; close: bank in proportion to the sideways error (lift turns the
    // flight path; rudder alone would only skid)
    let rAim = Math.atan2(-tA.x, Math.abs(tA.y) + 0.06 + Math.max(0, tA.z) * 0.02);
    // a hard turn with the aim near the horizon holds its height: bank a little less than fully over, and less still while
    // the flight path sags below the aim
    const hold = IW.sstep(-0.45, -0.12, aim.y) * IW.sstep(8 * deg, 25 * deg, off);
    if (hold > 0 && P.speed > 30) {
      const up = (0.15 + 1.6 * IW.clamp(aim.y - P.vel.y / P.speed, -0.09, 0.5)) * Math.max(0.35, Math.sin(off)) * hold;
      tB.set(aim.x, aim.y + up, aim.z).applyQuaternion(tq); rAim = Math.atan2(-tB.x, Math.abs(tB.y) + 0.06 + Math.max(0, tB.z) * 0.02);
    }
    // the circle is moving: bank and pull for its turn as well as for the error, or the nose trails it all the way round.
    // What is still missing after that builds up slowly (holdP)
    tB.crossVectors(lastAim, aim).multiplyScalar(60).clampLength(0, 1); lastAim.copy(aim); aimW.lerp(tB, 0.1);
    const w = Math.max(P.speed, 40), lead = Math.atan(-w * aimW.y / T.g); tW.copy(aimW).applyQuaternion(tq);
    const close = off < 12 * deg && !P.grounded; holdP = close ? IW.clamp(holdP + pErr * 2.5 / 60, -0.2, 0.4) : holdP * 0.9;
    const rSmall = IW.clamp(yErr * 14 + lead * 0.9, -1.35, 1.35) - bankAngle();
    const b = IW.sstep(5 * deg, 22 * deg, off);
    const rollErr = IW.lerp(rSmall, rAim, b);
    let pitch = IW.clamp(pErr * 4.5 + holdP + IW.clamp(-tW.x * 0.9, -0.5, 0.8) - P.w.p * 0.35, -0.6, 1);
    if (tA.z < 0) pitch = 1 * (tA.y >= -0.3 ? 1 : 0.6);                 // behind you: pull through
    pitch = aoaLimit(pitch);
    const roll = IW.clamp(rollErr * 2.6 - P.w.r * 0.25, -1, 1);
    const yaw = yawIn || IW.clamp(yErr * 3 * (1 - b), -1, 1);
    // coming in to land: the deck is the ground, not the sea under it. Hold the circle on or near the deck and the
    // instructor flies the path (not the nose) down to the touchdown spot, at the speed and line you keep; point well away
    // from it and the aircraft is all yours again. It pulls up by itself only if you sink below the deck behind the stern
    const fin = P.finalDeck();
    if (fin) {
      const l = fin.toLocal(P.pos), dz = fin.touchdown().z - l.z, hd = P.pos.y - F.gearH - fin.y;
      if (dz > 30 && hd < 1.5) return { pitch: aoaLimit(1), roll: IW.clamp(-bankAngle() * 2.6 - P.w.r * 0.2, -1, 1), yaw: 0, avoid: true };
      tB.copy(fin.toWorld(0, fin.y + F.gearH, fin.touchdown().z)).sub(P.pos); const near = tB.angleTo(aim) < IW.lerp(14, 7, IW.sstep(80, 400, dz)) * deg || dz < 80 && Math.abs(aim.y) < 0.2;
      if (near && Math.abs(bankAngle()) < 0.7) {
        const v = Math.max(20, P.vel.distanceTo(fin.vel)), path = Math.asin(IW.clamp((P.vel.y - fin.vel.y) / v, -1, 1));
        const run = dz - 14, flare = -Math.asin(IW.clamp((4.2 + hd * (F.gLimit ? 0.3 : 0.45)) / v, 0, 0.16)), want = run > 40 ? Math.max(IW.clamp(Math.atan2(-hd, run), -9 * deg, 0), flare) : Math.max(flare, -0.12);      // flare: never sinking faster than the height left allows, so a steep approach starts to round out sooner (the heavy jet soonest)
          // (a little short of the spot: there is more deck behind the wires than there is time after them)
        let p = IW.clamp((want - path) * 7 - P.w.p * 0.35, -0.6, 1); if (hd < 8 && P.fwd(tB).y < -0.115) p = Math.max(p, 0.3);      // never nose first, after a bounce least of all
        return { pitch: aoaLimit(p), roll, yaw };
      }
      return { pitch, roll, yaw };
    }
    // the instructor will not fly you into the sea or a hillside: at the last safe moment it levels the wings and pulls
    pulling = !P.grounded && mustPull(deep ? pulling ? 22 : 12 : pulling ? 34 : 22);
    if (pulling) {
      const bank = bankAngle(), lvl = IW.clamp(-bank * 2.6 - P.w.r * 0.2, -1, 1); holdP = 0;
      return { pitch: Math.abs(bank) < 1.2 ? aoaLimit(1) : 0, roll: lvl, yaw: 0, avoid: true };
    }
    return { pitch, roll, yaw };
  }

  // ---------------------------------------------------------------- the fixed step
  P.step = function (dt) {
    P.prev.copy(P.pos); P.prevQ.copy(P.q);
    P.safe = P.state === 'autoland' || P.state === 'rearm';      // enemy fighters leave you alone while you cannot fly
    if (P.state === 'dead') return deadStep(dt);
    if (P.state === 'autoland') return autolandStep(dt);
    if (P.state === 'rearm') return rearmStep(dt);
    if (!P.alive) return;
    { const psi = Math.atan2(P.vel.x, P.vel.z); turnW = IW.damp(turnW, IW.clamp(IW.wrapPi(psi - lastPsi) / dt, -1, 1), 5, dt); lastPsi = psi; }
    const c = controls(dt);
    if (I.held('land')) { if (!P.grounded) landHold += dt; if (landHold > 0.5) landHold = tryAutoland(waiting) ? -99 : 0.25; } else { landHold = 0; waiting = false; }
    if (P.arrest) c.pitch = c.roll = c.yaw = 0;      // on the wire the aircraft is not yours to fly
    P.ctl.pitch = c.pitch; P.ctl.roll = c.roll; P.ctl.yaw = c.yaw;
    // gear and flaps move over time; the engine spools
    P.gear = IW.clamp(P.gear + Math.sign(P.gearWant - P.gear) * dt / F.gearTime, 0, 1); if (Math.abs(P.gear - P.gearWant) < 0.01) P.gear = P.gearWant;
    // the flaps go with the gear: they come in by themselves after the wheels, once you are fast enough, and are half out again with the
    // gear down. F still sets them by hand. (Left out, as they were after every launch, they cost 70 km/h, and a phone has no flaps button.)
    if (P.flapsIn && P.gear === 0 && P.speed > F.rotateSpeed * 1.7) { P.flapsIn = P.tookOff = false; P.flapsWant = 0; IW.hud.toast('Flaps up'); }
    P.flaps += IW.clamp(P.flapsWant - P.flaps, -dt * 0.5, dt * 0.5);
    P.rpm = IW.damp(P.rpm, 0.22 + P.throttle * 0.78, F.spool || 1.6, dt);
    P.ctl.flaps = P.flaps; P.ctl.gear = P.gear;
    physics(dt, c);
    contact(dt, c);
    weapons(dt); dry(dt);
    effects(dt);
  };
  const g = new V3(0, -T.g, 0);
  function physics(dt, c) {
    const fwd = P.fwd(tF), up = P.up(tU), right = tR.crossVectors(fwd, up);
    const V = P.vel.length(), vh = V > 0.5 ? P.vel.clone().multiplyScalar(1 / V) : fwd.clone();
    const vf = P.vel.dot(fwd), vu = P.vel.dot(up), vr = P.vel.dot(right);
    const rel = P.grounded && P.deck ? P.vel.clone().sub(P.deck.vel) : P.vel;   // speed over the deck (for steering)
    const air = V;                                                             // still air: a ship's own speed is wind over the deck
    const aoa = P.aoa = V > 3 ? Math.atan2(-vu, Math.max(0.1, vf)) : 0, beta = P.beta = V > 3 ? Math.atan2(vr, Math.max(0.1, vf)) : 0;
    const sA = (F.stall - P.flaps * 2) * deg, qd = 0.5 * T.rho * air * air, S = F.wing;
    let CL;
    if (Math.abs(aoa) < sA) CL = F.cl0 + F.cla * aoa;
    else { const peak = F.cl0 + F.cla * sA * Math.sign(aoa); CL = peak * Math.max(0.4, 1 - (Math.abs(aoa) - sA) / (22 * deg)); }
    CL += P.flaps * F.flapCl;
    CL = IW.clamp(CL, -F.clMax, F.clMax + P.flaps * F.flapCl);
    P.stalled = Math.abs(aoa) > sA && air > 8 && !P.grounded;
    const lift = tA.copy(up).addScaledVector(vh, -up.dot(vh)); if (lift.lengthSq() > 1e-6) lift.normalize();
    const CD = F.cd0 + F.k * CL * CL + P.gear * F.gearCd + P.flaps * F.flapCd + Math.abs(beta) * 0.25 + (P.stalled ? 0.08 : 0);
    const thrust = P.rpm * P.throttle > 0 ? F.thrust * P.throttle * (P.rpm / Math.max(0.3, P.throttle * 0.78 + 0.22)) * (1 - F.thrustFade * Math.min(1, air / F.vThrust)) : 0;
    const acc = new V3().addScaledVector(lift, qd * S * CL / F.mass).addScaledVector(vh, -qd * S * CD / F.mass)
      .addScaledVector(right, -F.side * beta * qd * S * 0.12 / F.mass).addScaledVector(fwd, thrust / F.mass);
    P.gload = acc.dot(up) / T.g + up.y;
    acc.add(g);
    P.vel.addScaledVector(acc, dt);
    P.pos.addScaledVector(P.vel, dt);
    P.speed = air;
    // rotation: the stick asks for rates; authority grows with airspeed; the nose follows the airflow
    let eff = IW.clamp(air / F.vRef, 0.08, 1) * (air > F.vStiff ? F.vStiff / air : 1);
    if (P.stalled) eff *= 0.55;
    const R = F.rate;
    let wp = c.pitch * R.pitch * deg * eff, wr = c.roll * R.roll * deg * eff, wy = c.yaw * R.yaw * deg * eff;
    // auto-trim: the nose settles at the angle of attack that holds level flight at this speed, so a centred stick
    // flies level instead of sinking whenever you are slower than cruise
    const trim = IW.clamp((F.mass * T.g * Math.max(0, up.y) / Math.max(1, qd * S) - F.cl0 - P.flaps * F.flapCl) / F.cla, -2 * deg, F.aoaLimit * deg);
    if (!P.grounded) { wp -= (aoa - trim) * F.stab * IW.clamp(air / 40, 0.2, 1); wy += beta * F.stab * 0.9 * IW.clamp(air / 40, 0.2, 1); }
    if (P.stalled) wr += (IW.noise(IW.time * 0.7, 1, 3) - 0.5) * 1.6;      // a wing drops
    if (P.grounded) { wr = -bankAngle() * 6; wy = c.yaw * 28 * deg * IW.clamp(rel.length() / 6, 0.25, 1); }
    const k = 1 - Math.exp(-F.response * dt);
    P.w.p += (wp - P.w.p) * k; P.w.r += (wr - P.w.r) * k; P.w.y += (wy - P.w.y) * k;
    tB.set(-P.w.p * dt, -P.w.y * dt, P.w.r * dt); const ang = tB.length();
    if (ang > 1e-7) { tq.setFromAxisAngle(tB.multiplyScalar(1 / ang), ang); P.q.multiply(tq).normalize(); }
  }

  // ---------------------------------------------------------------- ground, decks and crashes
  const NOSE = 16 * deg;      // a second: how quickly the nose comes down onto its wheel after touchdown
  function contact(dt, c) {
    const decks = IW.units.decks(), x = P.pos.x, z = P.pos.z;
    let deck = null, surf = -1e9;
    for (const d of decks) { const l = d.toLocal(P.pos); if (d.inside(l.x, l.z, 2) && P.pos.y > d.y - 4) { deck = d; surf = d.y; break; } }
    if (!deck) { surf = Math.max(IW.world.landAt(x, z), IW.world.waveAt(x, z)); }
    const gearH = P.gear > 0.95 ? F.gearH : 0.8; let bottom = P.pos.y - gearH;
    // solid things: ship hulls below the deck, the carrier's island, buildings
    if (IW.units.solidAt(P.pos)) return crash('Hit a structure.');
    // the hook hangs below the wheels: skimming or hopping over the wires within its reach still takes one (not at full power)
    if (deck && deck.wires && !P.arrest && (P.landed || !P.grounded) && P.gear > 0.95 && P.throttle < 0.9 && bottom > surf && bottom < surf + T.hook) {
      const lz = deck.toLocal(P.pos).z, v = P.vel.distanceTo(deck.vel);
      if (lz > deck.wires[0] && lz < deck.wires[1] && v > 8 && v < F.maxRel && Math.abs(bankAngle()) < F.crashRoll * deg && P.vel.dot(deck.dir) > 0) { P.pos.y = surf + F.gearH; bottom = surf; }
    }
    // the wire holds the aircraft down until it has stopped, whatever its wings or its speed would do
    if (P.arrest && deck) { P.pos.y = surf + F.gearH; P.vel.y = deck.vel.y; }
    else if (bottom > surf + 0.3) { if (P.grounded && P.deck) P.deck = null; P.grounded = false; P.arrest = false; return; }
    else if (bottom > surf) { if (!P.grounded) return; }
    if (!deck || P.gear < 0.95) return crash(deck ? 'Landed with the gear up.' : (IW.world.landAt(x, z) > IW.world.waveAt(x, z) ? 'Flew into the ground.' : 'Hit the sea.'));
    const rel = P.vel.clone().sub(deck.vel), vy = rel.y, bank = Math.abs(bankAngle()) / deg;
    const fwd = P.fwd(tF); const pitch = Math.asin(IW.clamp(fwd.y, -1, 1)) / deg;
    const touched = !P.grounded;
    if (touched) {
      if (-vy > F.crashVy) return crash('Came down too hard.');
      if (bank > F.crashRoll) return crash('Caught a wingtip.');
      if (rel.length() > F.maxRel) return crash('Too fast for the deck.');
      if (pitch < -9) return crash('Touched down nose first.');
      P.grounded = true; P.deck = deck; P.landed = true; IW.audio.clunk();
      IW.emit('touchdown', { deck, byHand: !P.autolanded, vy });
      P.autolanded = false;
    }
    P.deck = deck;
    // the hook takes a wire anywhere in their zone, on the first touch or while still rolling after a short one (not at full
    // power: that is going round again)
    if (deck.wires && P.landed && !P.arrest && (touched || P.throttle < 0.9)) { const z = deck.toLocal(P.pos).z; if (z > deck.wires[0] && z < deck.wires[1] && rel.dot(deck.dir) > 8) { P.arrest = true; IW.hud.toast('Wire caught'); } }
    if (P.pos.y < surf + F.gearH) P.pos.y = surf + F.gearH;
    // wheels: rolling friction along the heading, no sideways slide, brakes at idle, wires on a carrier
    const head = tA.copy(fwd); head.y = 0; head.normalize();
    let along = rel.dot(head); const side = rel.clone().addScaledVector(head, -along); side.y = 0;
    rel.sub(side.multiplyScalar(1 - Math.exp(-10 * dt)));
    let dec = F.roll * T.g + (P.throttle < 0.03 && !IW.input.held('thrUp') ? F.brake * T.g : 0);
    if (P.arrest) { dec = 24; P.throttle = 0; }
    // the carrier's catapult: full throttle at the launch spot throws you down the deck
    if (deck.wires && !P.arrest && P.throttle > 0.9 && (P.catT = (P.catT || 0) + dt) < 1.5) { rel.addScaledVector(head, 14 * dt); along += 14 * dt; dec = 0; if (P.catT < dt * 1.5) { IW.audio.whoosh(P.pos); IW.hud.toast('Catapult'); } }
    const na = Math.sign(along) * Math.max(0, Math.abs(along) - dec * dt); rel.addScaledVector(head, na - along); along = na;
    if (rel.y < 0) rel.y = 0;
    P.vel.copy(rel).add(deck.vel);
    // sit level on the wheels: wings flat, nose between level and a rotation attitude
    const p = Math.asin(IW.clamp(fwd.y, -1, 1));
    const maxP = P.speed > F.rotateSpeed ? 14 * deg : 0;
    if (p < -1 * deg || p > maxP) { const want = p > maxP ? Math.max(maxP, p - NOSE * dt) : -1 * deg; const yaw = Math.atan2(fwd.x, fwd.z); const roll = bankAngle(); P.q.setFromEuler(new THREE.Euler(-want, yaw, roll * Math.exp(-9 * dt), 'YXZ')); P.w.p = 0; }      // (the nose comes down as the speed goes, and the wings settle: both used to be flat from one frame to the next)
    // stopped on the deck: refuel, rearm and repair
    if (P.landed && Math.abs(along) < 1.2 && P.throttle < 0.05) startRearm(deck);
  }
  function crash(why) {
    if (!P.alive) return;
    P.landingAt = P.finalDeck();      // (coming in to land? the failed screen's advice asks)
    P.alive = false; P.state = 'dead'; P.hp = 0; P.grounded = false; cutFade(0);
    const sea = IW.world.landAt(P.pos.x, P.pos.z) < 0;
    IW.fx.explode(P.pos, 1.6, sea ? 'air' : 'ground'); IW.fx.debris(P.pos, P.vel, 5, 0.8, 'air');
    if (sea) { IW.fx.splash(P.pos, 1.2); IW.fx.foam(P.pos, 4, 16, 30, 0.9); } else IW.fx.burn(P.pos.clone().setY(Math.max(0, IW.world.landAt(P.pos.x, P.pos.z))), 20, 1);
    P.model.root.visible = false; P.deadT = 0;
    IW.emit('playerDown', why);
  }
  P.crash = crash;
  P.damage = function (amt, from, how) {
    if (!P.alive || P.state === 'autoland' && amt < 0) return;
    let k = IW.diff().dmgTaken; const most = T.ai.burst[IW.mission.diff] * F.hp;
    if (most && amt > 0 && from && from.isPlane && from.role === 'fighter' && from.team !== P.team) {      // no more than a third in one go
      const t = IW.mission.time, L = P.burst = P.burst.filter(b => t >= b[0] && t - b[0] < T.ai.burstT), left = Math.max(0, most - L.reduce((n, b) => n + b[1], 0));
      if (amt * k > left) k = left / amt; L.push([t, amt * k]); if (!k) return;
    }
    P.hp -= amt * k; IW.mission.stats.damage += amt * k; IW.debrief.hit(amt * k, from, how);
    IW.hud.hurt(Math.min(1, amt * k / 12), from); IW.audio.hurt();
    if (P.hp <= 0) shotDown();
  };
  function shotDown() {
    if (!P.alive) return;
    P.alive = false; P.state = 'dead'; P.deadT = 0; P.hp = 0; cutFade(0);
    IW.fx.explode(P.pos, 0.8, 'air'); IW.fx.debris(P.pos, P.vel, 4, 0.7, 'air');
    // as with the AI: maybe a wing panel tears off, and the wreck rolls toward it
    const br = IW.art.breakup && IW.art.breakup(P.model, P.vel, IW.forceBreak || Math.random() < 0.5);
    P.spinRate = br ? br.side * 4.2 : 3.2; P.smokeAt = br ? br.at : new V3(0, 0, 3); P.trailSt = {};
    IW.emit('playerShotDown');
  }
  function deadStep(dt) {
    P.deadT += dt;
    if (P.model.root.visible) {
      P.vel.y -= T.g * dt; P.vel.multiplyScalar(Math.exp(-0.3 * dt)); P.pos.addScaledVector(P.vel, dt);
      tq.setFromAxisAngle(new V3(0, 0, 1), (P.spinRate || 3.2) * dt); P.q.multiply(tq);
      P.vel.applyAxisAngle(new V3(0, 1, 0), (P.spinRate || 3.2) * 0.08 * Math.min(1, P.deadT) * dt);
      IW.fx.trail(tA.copy(P.smokeAt || new V3(0, 0, 3)).applyQuaternion(P.q).add(P.pos), P.vel, 1, dt, P.trailSt || (P.trailSt = {}));
      if (P.pos.y < IW.world.groundAt(P.pos.x, P.pos.z) + 1 || P.deadT > 14) {
        const sea = IW.world.landAt(P.pos.x, P.pos.z) < 0;
        IW.fx.explode(P.pos, 1.5, sea ? 'air' : 'ground');
        if (sea) { IW.fx.splash(P.pos, 1.5); IW.fx.foam(P.pos, 4, 18, 30, 0.9); } else IW.fx.burn(P.pos.clone().setY(Math.max(0, IW.world.landAt(P.pos.x, P.pos.z))), 20, 1);
        P.model.root.visible = false; IW.emit('playerDown', 'Shot down.');
      }
    }
  }

  // ---------------------------------------------------------------- rearm and relaunch
  function startRearm(deck) {
    if (P.state === 'rearm') return;
    P.state = 'rearm'; P.rearmT = 0; P.back = undefined; P.deck = deck; P.throttle = 0; P.landings++; P.landed = false;
    IW.hud.toast('Refuel, rearm, repair');
    IW.emit('landed', deck);
  }
  function rearmStep(dt) {
    P.rearmT += dt; const d = P.deck;
    // ride the deck (it moves with the ship)
    P.vel.copy(d.vel); P.pos.addScaledVector(P.vel, dt); P.rpm = IW.damp(P.rpm, 0.2, 2, dt);
    if (P.rearmT > T.rearm - 0.7 && P.back === undefined && (P.back = wayBack(d))) cutFade(1);
    if (P.rearmT > T.rearm) {
      const back = P.back; if (back) {
        P.state = 'fly'; P.place({ pos: back.pos, dir: back.dir, speed: P.jet ? T.rejoin.jetSpeed : T.rejoin.speed }); IW.mission.gather(); if (IW.touchUI) IW.touchUI.syncThrottle();
        IW.hud.toast('Back to the fight'); IW.emit('rearmed', d); return;
      }
      const spot = d.launch(); P.state = 'fly'; P.loadout && P.place({ deck: d, lx: spot.lx, lz: spot.lz });
      IW.hud.toast(READY); IW.emit('rearmed', d);
    }
  }

  /* rearmed on a strike mission (def.strike) with the target still far off: the way back out is cut as the way home is. The
     picture fades and comes back in the air short of the nearest target, your wingmen beside you. Never where an enemy aircraft
     is near or heavy guns already reach; if there is no such place, or it is no distance, you launch from the deck. */
  function wayBack(d) {
    const M = IW.mission, U = IW.units, R = T.rejoin, o = M.def && M.def.strike && M.objs.find(o => o.state === 'active' && !o.optional && o.marker), m = o && o.id !== 'land' && o.marker(); if (!m) return null;
    const from = d.toWorld(0, 0, 0).setY(0), L = [].concat(m).map(e => (e.pos || e).clone().setY(0)).sort((a, b) => a.distanceTo(from) - b.distanceTo(from)); if (!L.length) return null;
    const line = L[0].clone().sub(from), far = line.length(); line.normalize(); if (far < R.from + 500) return null;
    for (const r of [0, 700, 1400]) for (const turn of [0, 25, -25, 50, -50, 75, -75]) {      // straight on first, then further round to either side, then further out
      const dir = line.clone().applyAxisAngle(new V3(0, 1, 0), turn * deg), pos = L[0].clone().addScaledVector(dir, -R.from - r); pos.y = Math.max(P.jet ? R.jetAlt : R.alt, IW.world.landAt(pos.x, pos.z) + 250);
      if (U.planes.some(e => e.alive && !e.isPlayer && e.team === 'red' && !e.lame && e.pos.distanceTo(pos) < R.clear)) continue;
      if (U.ships.concat(U.structures).some(e => e.alive && e.team === 'red' && (e.isShip || e.kind === 'flak') && e.pos.distanceTo(pos) < R.flak)) continue;
      return { pos, dir };
    }
    return null;
  }

  /* ---------------------------------------------------------------- auto-land: a scripted approach in the deck's frame.
     From far out the picture fades and comes back on short finals (TUNING.autoland.cut), so a trip home takes about twenty
     seconds. Land, Gear or a push of the throttle hands the aircraft back. */
  let path = null, faded = false;
  function cutFade(on) { if (!on && !faded) return; faded = !!on; IW.$('fade').style.opacity = on ? 1 : 0; }
  P.canAutoland = function () {
    if (!P.alive || P.state !== 'fly' || P.grounded) return null;
    let best = null, bd = T.autoland.range;
    for (const d of IW.units.decks()) { const l = d.toLocal(P.pos); const dist = Math.hypot(l.x, l.z); if (dist < bd) { bd = dist; best = d; } }
    if (!best) return null;
    /* who stops it. Close to the deck only a fighter right behind you with his guns on you, and on Recruit nobody: the deck's guns look
       after you there (units.js, U.cover). Further out a fighter that is after you, or that close. (Never a bomber, or a fighter busy
       with somebody else: it was refused for a minute and more when you came home hurt and out of rounds) */
    const A = T.autoland, near = bd < A.home; if (near && IW.mission.diff === 0) return best;
    for (const e of IW.units.planes) {
      if (!e.alive || e.team === 'blue' || e.role !== 'fighter' || e.lame || e.quit) continue; const to = tW.copy(P.pos).sub(e.pos), d = to.length();
      if (d < A.tail && e.dir.dot(to) > d * 0.9 && P.fwd(tA).dot(to) > 0 || !near && d < A.clear && e.tgt === P && !e.wait) return 'enemy';
    }
    return best;
  };
  let landAsk = 0, asked = 0;
  function nearDeck() { let b = null; for (const d of IW.units.decks()) { const l = d.toLocal(P.pos), m = Math.hypot(l.x, l.z); if (!b || m < b.d) b = { d: m, name: d.name }; } return b; }
  /* out of rounds: said at once, and again every half a minute until you go (not on the way home anyway) */
  let dryT = 0, dryN = 0; P.REARM = REARM;
  function dry(dt) {
    if (P.ammo > 0 || P.grounded) { dryT = dryN = 0; return; } if ((dryT -= dt) > 0) return; dryT = 30;
    if (IW.mission.objs.some(o => o.id === 'land' && o.state === 'active')) return;
    if (IW.hud.rearms && dryN) { dryT = 1; return; } dryN = 1;      // (after the first time the prompt at the foot of the screen says it, js/hud.js, and this only where that one cannot)
    const n = nearDeck(); IW.hud.toast(!n ? 'Out of ammunition' : n.d < T.autoland.range ? REARM : IW.t('Out of ammunition: fly back to {deck}', { deck: IW.t(n.name || 'the deck') }), 3.5);
  }
  // true: it has begun. false: not yet (a fighter after you, or too far from a deck), so it is asked again a moment later for as long as Land is held
  function tryAutoland(again) {
    const d = P.canAutoland();
    if (!d || d === 'enemy') {      // not yet: what to do about it, and it is asked again for as long as Land is held
      if (!again) { landAsk = 0; asked = 0; } else landAsk += 0.25; waiting = true; if (again && landAsk < 6) return false;
      const n = nearDeck(), deck = n && IW.t(n.name || 'the deck'); landAsk = 0;
      IW.hud.toast(!n ? 'No friendly deck in range' : !d ? IW.t('Too far to land: {n} km to {deck}', { deck, n: Math.round(n.d / 1000) }) : asked++ % 2 && n.d > T.autoland.home ? 'Or fly home: the guns there will help' : 'Shake him off first: turn hard', 3); return false;
    }
    waiting = false;
    const l0 = d.toLocal(P.pos), lv = d.dirToLocal(P.vel.clone().sub(d.vel)).normalize();
    const td = d.touchdown(), F0 = new V3(0, d.y + 70, td.z - 1500), Tz = new V3(0, d.y + F.gearH, td.z);
    // approach: a curve from where you are to the start of the final glide, then straight down the glide slope
    const pts = [], c1 = new V3(l0.x, l0.y, l0.z).addScaledVector(lv, 900), c2 = F0.clone().add(new V3(0, 0, -900));
    for (let i = 0; i <= 60; i++) { const t = i / 60, u = 1 - t; pts.push(new V3(l0.x, l0.y, l0.z).multiplyScalar(u * u * u).addScaledVector(c1, 3 * u * u * t).addScaledVector(c2, 3 * u * t * t).addScaledVector(F0, t * t * t)); }
    for (let i = 1; i <= 30; i++) pts.push(F0.clone().lerp(Tz, i / 30));
    const len = [0]; for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + pts[i].distanceTo(pts[i - 1]));
    const tan = pts.map((q, i) => pts[Math.min(i + 1, pts.length - 1)].clone().sub(pts[Math.max(i - 1, 0)]).normalize());      // where the path points at each of them
    path = { d, pts, len, tan, s: 0, t: 0, q0: P.q.clone(), turn: 0, cut: len[len.length - 1] > T.autoland.cut * 2 && (IW.mission.stats.autolands ? T.autoland.again : T.autoland.cut), v: P.vel.clone().sub(d.vel).length(), yaw: null };
    P.state = 'autoland'; P.gearWant = 1; P.flapsWant = 1; P.autolanded = true;
    IW.hud.toast('Auto-land: on approach'); IW.emit('autoland'); return true;
  }
  function endAutoland() {
    cutFade(0); landHold = -99; P.state = 'fly'; P.autolanded = false; P.gearWant = I.pressed('gear') ? 0 : 1; P.flapsWant = 0.5; P.flapsIn = !P.gearWant; P.throttle = Math.max(P.throttle, 0.8);
    IW.camera.reset(true); if (IW.touchUI) IW.touchUI.syncThrottle(); IW.hud.toast('You have control');
  }
  function autolandStep(dt) {
    const A = path, d = A.d, L = A.len[A.len.length - 1];
    A.t += dt;
    if (A.t > 0.6 && (I.pressed('land') || I.pressed('gear') || I.pressed('thrUp') || I.throttle > 0.95)) return endAutoland();
    // the cut to short finals
    let cut = false;
    if (A.cut && A.t > 1) cutFade(1);
    if (A.cut && A.t > 1.7) { A.s = L - A.cut; A.cut = 0; cut = true; A.v = 62; P.gear = P.flaps = 1; cutFade(0); }
    P.gear = IW.clamp(P.gear + dt / F.gearTime, 0, 1); P.flaps = IW.clamp(P.flaps + dt * 0.5, 0, 1); P.ctl.gear = P.gear; P.ctl.flaps = P.flaps;
    const far = L - A.s > 2400; A.v = IW.damp(A.v, far ? 105 : T.autoland.speed - (A.s > L - 1700 ? 8 : 0), far ? 0.5 : 0.35, dt); A.s = Math.min(L, A.s + A.v * dt);
    let i = 1; while (i < A.len.length - 1 && A.len[i] < A.s) i++;
    const t = (A.s - A.len[i - 1]) / Math.max(0.01, A.len[i] - A.len[i - 1]);
    const lp = A.pts[i - 1].clone().lerp(A.pts[i], t), tang = A.tan[i - 1].clone().lerp(A.tan[i], t).normalize();      // (the direction of the straight piece it is on changed all at once at every joint, and a wing dipped 34 degrees for one frame)
    P.pos.copy(d.toWorld(lp.x, lp.y, lp.z));
    const wt = d.dirToWorld(tang);
    P.vel.copy(wt).multiplyScalar(A.v).add(d.vel);
    const yaw = Math.atan2(wt.x, wt.z), dy = A.yaw === null || cut ? 0 : IW.wrapPi(yaw - A.yaw) / dt; A.yaw = yaw; A.turn = cut ? 0 : IW.damp(A.turn, dy, 4, dt);
    const bank = IW.clamp(Math.atan(A.turn * A.v / T.g), -0.6, 0.6), pit = Math.asin(IW.clamp(wt.y, -1, 1)) + 4 * deg;
    P.q.setFromEuler(new THREE.Euler(-pit, yaw, -bank, 'YXZ'));
    if (cut) A.q0 = null; else if (A.q0 && A.t < 1.2) { const k = A.t / 1.2; P.q.copy(A.q0.clone().slerp(P.q, k * k * (3 - 2 * k))); }      // from however you were flying into the approach
    P.throttle = far ? 0.8 : 0.45; P.rpm = IW.damp(P.rpm, P.throttle, 1.5, dt); P.speed = A.v;
    if (cut) { P.prev.copy(P.pos); P.prevQ.copy(P.q); P.render.copy(P.pos); P.renderQ.copy(P.q); P.trailSt = {}; IW.camera.reset(); }
    if (A.s >= L - 0.5) {
      P.state = 'fly'; P.grounded = false; P.vel.copy(d.dirToWorld(new V3(0, -0.04, 1).normalize())).multiplyScalar(A.v).add(d.vel);
      P.pos.y = d.y + F.gearH - 0.05; P.q.setFromEuler(new THREE.Euler(-3 * deg, yaw, 0, 'YXZ'));
      contact(dt, { yaw: 0 }); P.throttle = 0;
      /* a touch throttle bar follows at once. Left for the next frame to notice, a second step inside this frame would
         take the approach's power back from the bar, and a runway has no wire to hold you. */
      if (IW.touchUI) IW.touchUI.syncThrottle();
    }
  }

  // ---------------------------------------------------------------- weapons, effects
  function weapons(dt) {
    if (!P.alive || P.grounded) { IW.combat.gunsOff(P); }
    else if (I.held('fire')) IW.combat.guns(P, dt); else IW.combat.gunsOff(P);
    if (I.pressed('bomb') && !P.grounded) { if (P.bombs > 0) { IW.combat.dropBomb(P); P.bombs--; } else IW.hud.toast('No bombs left'); }
    if (I.pressed('rocket') && !P.grounded) { if (P.rockets > 0) { IW.combat.rocket(P); P.rockets--; } else IW.hud.toast('No rockets left'); }
    if (I.pressed('target')) IW.hud.nextTarget();
  }
  function effects(dt) {
    P.smokeT -= dt;
    // damage shows as a trail from the engine that thickens and darkens, with fire when it is nearly gone
    if (P.hp < 60 && P.alive) IW.fx.trail(P.pos.clone().addScaledVector(P.fwd(tA), 3), P.vel, IW.clamp((60 - P.hp) / 55, 0, 1) * 0.9, dt, P.trailSt || (P.trailSt = {}));
    if (P.gload > 5.5 && P.speed > 90 && !IW.S.motion) { const r = tB.set(-1, 0, 0).applyQuaternion(P.q); for (const s of [1, -1]) IW.fx.contrail(P.pos.clone().addScaledVector(r, 5.6 * s)); }
  }
  P.frame = function (alpha, dt) {
    P.render.lerpVectors(P.prev, P.pos, alpha); P.renderQ.copy(P.prevQ).slerp(P.q, alpha);
    if (!P.model) return;
    P.model.root.position.copy(P.render); P.model.root.quaternion.copy(P.renderQ);
    const want = inTheWay() ? T.cam.faint : 1; if (seeK !== want) { seeK += IW.clamp(want - seeK, -dt * 2.5, dt * 2.5); see(seeK); }
    P.ctl.canopy = P.alive && (P.state === 'rearm' || (P.grounded && P.throttle < 0.5)) ? 1 : 0;   // the hood opens on the deck
    P.model.animate(dt, P.rpm, P.ctl); if (P.model.stores) P.model.stores(P.bombs, P.rockets, P.loadout.rockets);
    IW.audio.engine(P.rpm, P.throttle, P.speed, P.alive && IW.playing(), P.jet);
    IW.audio.stallHorn(P.alive && (P.stalled || (P.aoa > (F.aoaLimit + 1) * deg && P.speed > 20)) && !P.grounded);
  };

  // ---------------------------------------------------------------- camera
  const C = IW.camera = { aim: new V3(0, 0, 1), look: { yaw: 0, pitch: 0 }, fov: T.cam.fov, pos: new V3() };
  let cy = 0, cp = 0, freeLook = false, chaseQ = new Q();
  /* who points the view changes in flight: the mouse, the nose (auto-land, rearming, the stick), the wreck. The view swings from the one to the other in SWING seconds
     instead of jumping. seen: who it was; null after a cut (a new place), where it does jump. */
  const SWING = 0.7, was = new V3(), swing = new Q(), none = new Q(), tqS = new Q(); let seen = null, swung = 1, upK = 0;
  C.reset = function (stay) {      // stay: the same place in the same flight, no cut
    if (!stay) { seen = null; swung = 1; }
    mouseStick.x = mouseStick.y = 0; I.mdx = I.mdy = 0; freeLook = false;
    const f = P.fwd(); cy = Math.atan2(f.x, f.z); cp = Math.asin(IW.clamp(f.y, -1, 1)) + (P.grounded ? 4 * deg : 0);
    C.aim.set(Math.sin(cy) * Math.cos(cp), Math.sin(cp), Math.cos(cy) * Math.cos(cp)); handAim.copy(C.aim);
    turnH = cy; turning = false; bankAsk = null; diveE = null; levelY = null; aoaS = 0; askAim.copy(C.aim);
    C.look.yaw = C.look.pitch = 0; chaseQ.copy(P.q); C.pos.copy(P.pos).addScaledVector(f, -T.cam.dist);
  };
  // mouse movement: in aim mode it moves the aim; in direct mode it moves the stick (input.js keeps mdx/mdy for that)
  C.point = function (h, e) { cy = h; cp = e; C.aim.set(Math.sin(h) * Math.cos(e), Math.sin(e), Math.cos(h) * Math.cos(e)); };      // put the circle on a heading and a climb angle
  C.mouse = function (dx, dy) {
    C.quiet = 0;
    const S = IW.S, k = 0.0022 * S.sens;
    if (IW.input.held('look')) { C.look.yaw -= dx * k; C.look.pitch = IW.clamp(C.look.pitch - dy * k, -1.2, 1.2); return; }
    if (S.control === 'direct' || IW.touch) { IW.input.mdx = (IW.input.mdx || 0) + dx; IW.input.mdy = (IW.input.mdy || 0) + dy; return; }
    cy -= dx * k; cp = IW.clamp(cp - dy * k, -1.45, 1.45);
    C.aim.set(Math.sin(cy) * Math.cos(cp), Math.sin(cp), Math.cos(cy) * Math.cos(cp));
  };
  C.drag = function (dx, dy) { C.look.yaw -= dx * 0.006; C.look.pitch = IW.clamp(C.look.pitch - dy * 0.006, -1.2, 1.2); freeLook = true; };
  C.release = function () { freeLook = false; };
  C.frame = function (dt) {
    const cam = IW.world.camera, R = P.render;
    const holding = IW.input.held('look') || freeLook;
    if (!holding) { C.look.yaw = IW.damp(C.look.yaw, 0, 5, dt); C.look.pitch = IW.damp(C.look.pitch, 0, 5, dt); }
    const aimMode = !IW.touch && IW.S.control !== 'direct' && P.state !== 'autoland' && P.state !== 'rearm' && P.alive;
    const who = aimMode ? 'aim' : P.state === 'dead' ? 'dead' : 'nose'; if (who === 'nose' && seen === 'aim') chaseQ.copy(P.renderQ);      // (nobody kept it up while the mouse pointed the view: it was where the nose had been at the last take-off)
    let dir;
    const f = new V3(0, 0, 1).applyQuaternion(P.renderQ);
    if (aimMode) dir = C.aim.clone();
    else {
      // chase: follow the nose with a little lag, keep the horizon mostly level
      chaseQ.slerp(P.renderQ, 1 - Math.exp(-T.cam.lag * dt)); dir = new V3(0, 0, 1).applyQuaternion(chaseQ);
      if (P.state === 'dead') dir.copy(P.vel).normalize().lerp(new V3(0, -0.3, 0), 0.3).normalize();
      // keep the aim in step so switching back to mouse aim does not jerk
      cy = Math.atan2(f.x, f.z); cp = Math.asin(IW.clamp(f.y, -1, 1)); C.aim.copy(f);
    }
    if (Math.abs(C.look.yaw) > 1e-4 || Math.abs(C.look.pitch) > 1e-4) {
      const by = Math.atan2(dir.x, dir.z) + C.look.yaw, bp = IW.clamp(Math.asin(IW.clamp(dir.y, -1, 1)) + C.look.pitch, -1.5, 1.5);
      dir = new V3(Math.sin(by) * Math.cos(bp), Math.sin(bp), Math.cos(by) * Math.cos(bp));
    }
    if (who === 'dead' && seen) dir.copy(was.lerp(dir, 1 - Math.exp(-4 * dt)).normalize());      // after the wreck, wherever it goes
    else {
      if (seen && who !== seen) { swing.setFromUnitVectors(dir, was); swung = 0; }
      if (swung < 1) { swung = Math.min(1, swung + dt / SWING); dir.applyQuaternion(tqS.copy(none).slerp(swing, 1 - swung * swung * (3 - 2 * swung))); }
    }
    upK = seen ? IW.damp(upK, aimMode ? 0 : 0.25, 5, dt) : aimMode ? 0 : 0.25; seen = who; was.copy(dir);
    let upW = new V3(0, 1, 0);
    if (upK > 1e-3) upW.lerp(new V3(0, 1, 0).applyQuaternion(P.renderQ), upK).normalize();
    const side = new V3().crossVectors(dir, upW).normalize(), camUp = new V3().crossVectors(side, dir).normalize();
    const far = IW.touch && (innerHeight > innerWidth ? T.cam.tall : T.cam.side) || [T.cam.dist, T.cam.up], dist = far[0] + Math.min(6, P.speed * 0.02);
    const want = R.clone().addScaledVector(dir, -dist).addScaledVector(camUp, far[1]);
    const gy = IW.world.groundAt(want.x, want.z) + 2; if (want.y < gy) want.y = gy;
    // on a ship the camera stays above her deck, and as far behind you as ever: with the circle pushed up it went down through the deck, and the picture was the black inside of the hull
    for (const d of IW.units.decks()) {
      if (R.y < d.y) continue; const l = d.toLocal(want), dy = d.y + 1.8; if (want.y > dy || !d.inside(l.x, l.z, P.grounded ? 40 : 1)) continue; want.y = dy;
      if (P.grounded) { const h = Math.hypot(dir.x, dir.z) || 1, back = Math.sqrt(Math.max(0, dist * dist - (R.y - dy) ** 2)); want.x = R.x - dir.x / h * back; want.z = R.z - dir.z / h * back; }
    }
    C.pos.copy(want);
    cam.position.copy(want); cam.up.copy(camUp); cam.lookAt(want.clone().addScaledVector(dir, 100));
    const sh = IW.fx.shakeAmt; if (sh > 0) { cam.rotation.x += (Math.random() - 0.5) * 0.012 * sh; cam.rotation.y += (Math.random() - 0.5) * 0.012 * sh; }
    if (IW.touch && innerHeight > innerWidth) cam.rotateX(-7 * deg);      // a phone held upright: look a little lower, so the aircraft flies above the panels and the controls
    const wantFov = T.cam.fov + T.cam.fovBoost * IW.clamp((P.speed - 100) / 100, 0, 1);
    if (Math.abs(cam.fov - wantFov) > 0.05) { cam.fov = IW.damp(cam.fov, wantFov, 2, dt); cam.updateProjectionMatrix(); }
    cam.updateMatrixWorld();      // the marks of the HUD are worked out from this before the picture is drawn: without it they were those of the picture before
  };
})();
