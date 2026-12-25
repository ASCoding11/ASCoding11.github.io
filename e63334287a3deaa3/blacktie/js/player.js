/*
 * The player (RP.Player): one controller for walking, jogging, sprinting, stealth, cover, aiming and firing,
 * reloading, switching weapons, melee and fist fights, jumping, vaulting, climbing, rolling, dodging, throwing,
 * takedowns, damage, ragdoll and getting up. Runs in the fixed 60 Hz step (step) and once per rendered frame
 * (frame: animation and aim pose).
 *
 * States: move | air | vault | climb | roll | dodge | cover | takedown | ragdoll | getup | dead
 * Things that overlap a state (aiming, firing, reloading, switching weapon, a melee swing, a throw) are flags and
 * timers, so the upper body can do them while the legs keep doing whatever they were doing: e.g. reload while
 * jogging into cover, aim around a corner from cover, fire from the hip while strafing.
 */
(function () {
  'use strict';
  var T = THREE, M = RP.M, W = RP.W, TU = RP.TUNING, WP = RP.Weapons;
  var D2R = Math.PI / 180;
  var P = RP.Player = {};

  P.create = function (spot, loadout) {
    var a = RP.Chars.spawn('agent'); a.isPlayer = true; if (RP.Locker) RP.Locker.person(a);
    RP.R.scene.add(a.root);
    var p = {
      actor: a, team: 'player', alive: true, radius: TU.radius, height: 1.8,
      pos: new T.Vector3(spot.x, spot.y, spot.z), vel: new T.Vector3(), yaw: spot.yaw || 0, onGround: true, gy: spot.y, gmat: 'stone',
      state: 'move', st: 0, stealth: false, sprinting: false, stamina: 1, speed: 0, turnRate: 0, accel: 0, lastSpeed: 0,
      hp: TU.maxHealth, armour: 0, lastHit: -99, headMult: 1.6, inv: {}, cur: 'fists', prevW: 'fists', throwId: 'frag',
      aiming: false, aimW: 0, fireCd: 0, recoilP: 0, recoilY: 0, bloom: 0, hipT: 0, reload: null, swap: null,
      melee: null, combo: 0, comboT: 0, guardT: 0, dodgeCd: 0, rollCd: 0, counterT: 0,
      cover: null, fallStart: spot.y, noise: 0, vis: 1, lock: null, takedown: null, kills: 0, shots: 0, hits: 0, wheelOpen: false
    };
    // loadout: {id: rounds in reserve} (mag fills first)
    Object.keys(loadout || {}).forEach(function (id) { giveWeapon(p, id, loadout[id]); });
    giveWeapon(p, 'fists', 0);
    p.takeDamage = function (amt, info) { takeDamage(p, amt, info); };
    p.ownGun = function (id) { return ownGun(p, id); };
    p.suppress = function (k) { p.suppressT = Math.max(p.suppressT || 0, k); };
    a.root.position.copy(p.pos); a.root.rotation.y = p.yaw;
    RP.G.player = p; RP.G.ents.push(p);
    if (loadout && loadout._throw) p.throwId = loadout._throw;
    equip(p, loadout && loadout._start ? loadout._start : bestWeapon(p), true);
    return p;
  };
  function giveWeapon(p, id, reserve) {
    if (id[0] === '_') return;
    var d = WP.DEFS[id]; if (!d) return;
    var e = p.inv[id];
    if (!e) e = p.inv[id] = { mag: d.mag || 0, reserve: 0 };
    e.reserve = Math.min((d.reserve || 0) * 2, e.reserve + (reserve == null ? d.reserve || 0 : reserve));
    if (d.cat === 'throw') { e.mag = 0; e.reserve = Math.max(e.reserve, 0); }
  }
  P.give = giveWeapon;
  function bestWeapon(p) { var pref = ['tern', 'vespa', 'corsa', 'knife', 'fists']; for (var i = 0; i < pref.length; i++) if (p.inv[pref[i]]) return pref[i]; return 'fists'; }
  // nothing left in it and nothing to put in it
  function spent(p, id) { var d = WP.DEFS[id], e = p.inv[id]; return !!(e && d.mag && d.cat !== 'throw' && e.mag <= 0 && e.reserve <= 0); }
  // the gun to go to when the one in hand is spent: the last one held if it has rounds, or the first of these that has
  // (never one that throws grenades or rockets: those are only ever picked by hand); fists if there is none
  var NEXT = ['tern', 'gale', 'vespa', 'corsa', 'breaker', 'bastion', 'twinbore', 'mauler', 'longreach'];
  function loaded(p) { return [p.prevW].concat(NEXT).filter(function (id) { return id !== p.cur && NEXT.indexOf(id) >= 0 && p.inv[id] && !spent(p, id); })[0] || 'fists'; }
  function def(p) { var e = p.inv[p.cur]; return e && e.mods ? WP.eff(p.cur, e.mods) : WP.DEFS[p.cur]; }
  P.def = def;

  // ------------------------------------------------------------------ equip / holster
  function equip(p, id, instant) {
    if (!p.inv[id] || WP.DEFS[id].cat === 'throw') return;
    if (id === p.cur && !instant) { if (p.swap && !p.swap.drawn) { p.swap = null; p.actor.endMove(/^holster/); } return; }   // (changed your mind: it stays in the hand)
    if (p.reload) p.reload = null;
    if (!instant) { p.prevW = p.cur; p.swap = { to: id, t: 0, out: p.cur === 'fists' ? 0.05 : 0.24, inn: 0.32 * (WP.DEFS[id].aimTime ? 1 + WP.DEFS[id].aimTime : 1) }; if (p.cur !== 'fists') p.actor.move(stowMove(p.cur, false)); RP.Audio.mech('holster', p.pos); return; }
    setHeld(p, id);
  }
  // where each weapon is carried: pistols in a shoulder holster under the jacket, long guns slung on the back,
  // knives and throwables in pockets
  function stowMove(id, draw) {
    var d = WP.DEFS[id], m = d.cat === 'pistol' ? 'Chest' : (d.cat === 'melee' || d.cat === 'throw') ? '' : 'Back';
    return (draw ? 'draw' : 'holster') + m;
  }
  P.stowMove = stowMove;
  // a gun of the player's as it looks: its add-ons on, the Locker's finish on it
  function ownGun(p, id) { var m = WP.dress(WP.model(id), p.inv[id] && p.inv[id].mods); if (RP.Locker) RP.Locker.gun(id, m); return m; }
  function setHeld(p, id) {
    p.cur = id;
    var m = id === 'fists' ? null : ownGun(p, id);
    p.actor.hold(m); p.model = m;
    RP.emit('weapon', p);
  }
  P.equip = equip;
  P.refit = function (p) { if (p.cur !== 'fists') setHeld(p, p.cur); };

  // ------------------------------------------------------------------ helpers
  function camYaw() { return RP.Cam.yaw; }
  function fwdOf(y, out) { return (out || new T.Vector3()).set(Math.sin(y), 0, Math.cos(y)); }
  var _v = new T.Vector3(), _v2 = new T.Vector3(), _g = {}, _edge = {};
  function wishDir(out) {
    var I = RP.In, cy = camYaw(), fx = Math.sin(cy), fz = Math.cos(cy), rx = -Math.cos(cy), rz = Math.sin(cy);
    out.set(fx * I.move.y + rx * I.move.x, 0, fz * I.move.y + rz * I.move.x);
    return out;
  }
  // a wall in front of the feet: returns {box, top (above feet), dist, nx, nz, depth}
  function probeAhead(p, dir, reach) {
    var best = null, l = W.near(p.pos.x, p.pos.z, reach + 2, []);
    for (var i = 0; i < l.length; i++) {
      var b = l[i]; if (b.nocol || b.y0 > p.pos.y + 1.2) continue;
      for (var hh = 0.35; hh <= 1.2; hh += 0.42) {
        var h = rayBoxH(b, p.pos.x, p.pos.y + hh, p.pos.z, dir.x, dir.z, reach);
        if (h && (!best || h.t < best.dist)) {
          var lx = W.toLocal(b, p.pos.x + dir.x * (h.t + 0.05), p.pos.z + dir.z * (h.t + 0.05), {});
          var top = W.topAt(b, M.clamp(lx.z, -b.hz, b.hz)) - p.pos.y;
          if (top > TU.stepUp) best = { box: b, top: top, dist: h.t, nx: h.nx, nz: h.nz };
        }
      }
    }
    return best;
  }
  // horizontal ray vs box sides
  function rayBoxH(b, ox, oy, oz, dx, dz, maxT) {
    if (oy < b.y0 || oy > b.y1 + 0.05) return null;
    var px = ox - b.x, pz = oz - b.z, lx = px * b.c - pz * b.s, lz = px * b.s + pz * b.c, ldx = dx * b.c - dz * b.s, ldz = dx * b.s + dz * b.c;
    var t0 = 0, t1 = maxT, n = -1, sg = 0, o = [lx, lz], d = [ldx, ldz], hh = [b.hx, b.hz];
    for (var a = 0; a < 2; a++) {
      if (Math.abs(d[a]) < 1e-9) { if (o[a] < -hh[a] || o[a] > hh[a]) return null; continue; }
      var inv = 1 / d[a], ta = (-hh[a] - o[a]) * inv, tb = (hh[a] - o[a]) * inv, s = -1;
      if (ta > tb) { var tt = ta; ta = tb; tb = tt; s = 1; }
      if (ta > t0) { t0 = ta; n = a; sg = s; } if (tb < t1) t1 = tb; if (t0 > t1) return null;
    }
    if (n < 0 || t0 <= 0) return null;
    var w = W.toWorldDir(b, n === 0 ? sg : 0, n === 1 ? sg : 0, {});
    if (oy > W.topAt(b, M.clamp(lz + ldz * t0, -b.hz, b.hz))) return null;
    return { t: t0, nx: w.x, nz: w.z };
  }
  P.rayBoxH = rayBoxH;

  // ------------------------------------------------------------------ the fixed step
  P.step = function (p, dt) {
    var I = RP.In;
    if (!p.alive) { stepDead(p, dt); return; }
    p.st += dt;
    p.fireCd = Math.max(-0.5, p.fireCd - dt); p.dodgeCd = Math.max(0, p.dodgeCd - dt); p.rollCd = Math.max(0, p.rollCd - dt);
    p.counterT = Math.max(0, p.counterT - dt); p.comboT = Math.max(0, p.comboT - dt); p.guardT = Math.max(0, p.guardT - dt);
    p.suppressT = Math.max(0, (p.suppressT || 0) - dt * 0.8);
    // sprinting and reloading use the same hands, so whichever was asked for last goes first (startReload, stepMove).
    // sprintNew: a sprint asked for since the last reload began; holding on to an older one is not asking again. (A
    // thumb trembling on the edge of the touch stick's ring is not either.)
    if (I.down('sprint')) { if (I.pressed('sprint') && (I.lastDevice !== 'touch' || p.sprintOff > 0.25)) p.sprintNew = true; p.sprintOff = 0; }
    else { p.sprintNew = false; p.sprintOff = Math.min(9, (p.sprintOff == null ? 9 : p.sprintOff) + dt); }
    var d = def(p), busy = p.state !== 'move' && p.state !== 'cover' && p.state !== 'air';
    if (d.melee && RP.AI.squad.brawl) p.guardT = Math.max(p.guardT, 0.4);   // somebody means to fight: he puts his hands up
    // ---- toggles
    if (I.pressed('stealth') && (p.state === 'move' || p.state === 'cover')) { p.stealth = !p.stealth; RP.emit('stealth', p.stealth); }
    if (I.pressed('prev') && !busy) equip(p, !p.inv[p.prevW] ? 'fists' : spent(p, p.prevW) ? loaded(p) : p.prevW);   // (never back to an empty gun)
    // ---- aim (hold); assisted lock-on handled in camera/aim
    var wantAim = I.down('aim') && !p.wheelOpen && p.state !== 'roll' && p.state !== 'vault' && p.state !== 'climb' && p.state !== 'ragdoll' && p.state !== 'getup' && p.state !== 'takedown' && !p.swap;
    if (d.melee) wantAim = wantAim && p.state === 'move';
    p.aiming = wantAim && !(RP.G.time < p.busyT);
    p.aimW = M.approach(p.aimW, p.aiming ? 1 : 0, 1 / Math.max(0.08, d.aimTime || 0.15), dt);
    // ---- weapon switching (holster -> draw)
    if (p.swap) {
      p.swap.t += dt;
      if (p.swap.t >= p.swap.out && !p.swap.drawn) { p.swap.drawn = true; setHeld(p, p.swap.to); p.actor.move(stowMove(p.swap.to, true)); }
      if (p.swap.t >= p.swap.out + p.swap.inn) p.swap = null;
    }
    // ---- states
    switch (p.state) {
      case 'move':   // (busyT: getting out of a car; then: what he does straight after)
        if (RP.G.time < p.busyT) { p.speed = 0; p.sprinting = false; groundSnap(p, dt); } else if (p.then) { var th = p.then; p.then = null; th(); } else stepMove(p, dt); break;
      case 'air': stepAir(p, dt); break;
      case 'vault': case 'climb': stepTraverse(p, dt); break;
      case 'roll': case 'dodge': stepRoll(p, dt); break;
      case 'cover': stepCover(p, dt); break;
      case 'takedown': stepTakedown(p, dt); break;
      case 'ragdoll': stepRagdoll(p, dt); break;
      case 'drive': RP.Vehicles.stepDriver(p, dt); break;
      case 'swim': stepSwim(p, dt); break;
      case 'getup': if (p.st > 0.95) setState(p, 'move'); groundSnap(p, dt); break;
    }
    // ---- weapons, melee, throwing (any state that allows the upper body)
    var upperFree = p.state === 'move' || p.state === 'cover' || (p.state === 'air' && !d.melee) || (p.state === 'drive' && !d.melee);
    if (upperFree && !p.wheelOpen) { if (!p.lob) stepWeapon(p, dt); else { p.fireHeld = false; p.tdTarget = null; } stepThrow(p, dt); }
    else if (p.lob) dropThrow(p);
    if (p.melee) stepMelee(p, dt);
    // ---- health regen, stamina, noise, visibility
    var calm = !RP.AI.hunted(), upTo = TU.maxHealth * (calm ? 1 : TU.regenTo);
    if (p.hp < upTo && RP.G.time - p.lastHit > (calm ? TU.calmDelay : TU.regenDelay)) p.hp = Math.min(upTo, p.hp + (calm ? TU.calmRate : TU.regenRate) * dt);
    p.recoilP = M.approach(p.recoilP, 0, (d.recover || 15) * D2R * (p.fireHeld ? 0.25 : 1), dt);
    p.recoilY = M.approach(p.recoilY, 0, (d.recover || 15) * D2R, dt);
    p.bloom = M.approach(p.bloom, 0, 3, dt);
    p.hipT = Math.max(0, p.hipT - dt);
    var sp = p.speed;
    p.noise = p.stealth ? (sp > 0.3 ? TU.noiseStealth : 0) : sp > 5 ? TU.noiseSprint : sp > 2.5 ? TU.noiseJog : sp > 0.4 ? TU.noiseWalk : 0;
    footsteps(p, dt);
    // in the evening the dark hides you where no lamp reaches; under one, or in the helicopter's light, you are seen as if by day
    p.lit = M.damp(p.lit == null ? 1 : p.lit, !RP.G.night || RP.Searchlight.lit() ? 1 : M.clamp(RP.Lamps.at(p.pos.x, p.pos.y + 1.1, p.pos.z) / 0.3, 0, 1), 5, dt);
    p.vis = (p.stealth ? 0.55 : 1) * M.lerp(0.6, 1, p.lit) * (p.state === 'cover' && !p.aiming ? 0.6 : 1);
    // interact (objectives, weapon swaps), drop the weapon in hand
    if (I.pressed('interact')) RP.emit('interact', p);
    if (I.pressed('enter') && p.state === 'move' && !p.swap) RP.Vehicles.interact(p);
    if (I.pressed('drop') && p.state === 'move' && !p.swap && !p.reload) RP.Items.playerDrop(p);
  };

  function setState(p, s) { p.state = s; p.st = 0; if (s !== 'move') p.then = null; if (s !== 'move' && s !== 'drive') p.busyT = 0; }   // (knocked over on his way out of a car: what was to come after it is off)
  P.setState = setState;

  // ---- ground
  // people are solid: walking into someone standing (a guard, a passer-by) stops you against them and slides you round
  // them, instead of through. Bodies on the ground are stepped over; a takedown or a cover move does not come here.
  function bodyBlock(p) {
    var ents = RP.G.ents, R = p.radius * 2 - 0.04;
    for (var i = 0; i < ents.length; i++) {
      var o = ents[i]; if (o === p || !o.alive || o.heli || o.down || o.ko || (o.actor && o.actor.rag)) continue;
      var dx = p.pos.x - o.pos.x, dz = p.pos.z - o.pos.z, d2 = dx * dx + dz * dz;
      if (d2 >= R * R || Math.abs(p.pos.y - o.pos.y) > 1.2) continue;
      var d = Math.sqrt(d2); if (d < 1e-3) { dx = -Math.sin(p.yaw); dz = -Math.cos(p.yaw); d = 1; }
      W.move(p.pos, dx / d * (R - Math.sqrt(d2)), dz / d * (R - Math.sqrt(d2)), p.radius, 1.7);
    }
  }
  function groundSnap(p, dt) {
    var g = W.tread(p.pos.x, p.pos.z, p.pos.y, 0.05, TU.stepUp + 0.05, _g);
    p.gmat = g.mat;
    // out of your depth: swim
    if (g.y < W.water - SWIM_DEPTH && p.pos.y < W.water + 0.6 && (p.state === 'move' || p.state === 'cover')) { startSwim(p); return false; }
    if (p.pos.y - g.y > 0.45) { if (p.state === 'move' || p.state === 'cover') { setState(p, 'air'); p.fallStart = p.pos.y; p.vel.y = 0; p.actor.move('jump', { w: 0.6 }); } return false; }
    // smooth stepping up and down stairs
    // (up: fast enough to keep the feet on the steepest stairs at this speed; falling behind by more than a step made
    // the staircase count as a wall, which threw the walker off its side)
    p.pos.y = g.y > p.pos.y ? M.approach(p.pos.y, g.y, Math.max(4.5, p.speed * 1.7), dt) : M.damp(p.pos.y, g.y, 30, dt);
    if (Math.abs(p.pos.y - g.y) < 0.002) p.pos.y = g.y;
    if (g.water && p.pos.y < W.water - 1.0) { p.pos.y = W.water - 1.0; }
    return true;
  }

  // ---- locomotion (walk, jog, sprint, stealth, strafing when aiming)
  function stepMove(p, dt) {
    var I = RP.In, d = def(p), wish = wishDir(_v), mag = Math.min(1, wish.length());
    if (mag > 0.01) wish.divideScalar(Math.max(mag, 1e-3));
    // hand to hand: once blows have been struck he keeps his face to whoever is before him, and steps round him; running (sprint) or
    // turning the view away from him ends it
    var foe = p.foe = d.melee && p.guardT > 0 && !p.aiming && !p.stealth && !I.down('sprint') ? foeFor(p, 3.8, camYaw(), 1.1, p.foe) : null;
    var strafe = p.aiming || p.hipT > 0 || !!p.lob || !!foe || !!p.melee;
    // sprint: stamina, not while aiming or reloading heavy, not in stealth (stealth + sprint = stealth jog)
    var wantSprint = I.down('sprint') && mag > 0.3 && !p.aiming && p.stamina > 0.02 && !p.melee && !p.lob;
    if (wantSprint && !p.stealth && p.reload && p.sprintNew) stopReload(p);   // starting to sprint stops a reload; one begun during a sprint slows it to a jog until it is done
    p.sprinting = wantSprint && !p.stealth && !p.reload;
    if (p.sprinting) p.stamina = Math.max(0, p.stamina - dt / TU.stamina);
    else p.stamina = Math.min(1, p.stamina + dt / TU.stamina * TU.staminaRegen);
    var target;
    if (p.stealth) target = (wantSprint ? TU.stealthJog : TU.stealthWalk) * (mag > 0.55 && !I.down('walk') ? 1 : 0.7);
    else if (p.aiming || P.lobbing(p)) target = (I.down('walk') || mag < 0.55 ? TU.aimWalk : TU.aimJog);
    else if (p.sprinting) target = TU.sprint;
    else target = I.down('walk') || mag < 0.55 ? TU.walk : TU.jog;
    target *= (d.weight || 1) * mag;
    if (p.grade > 0.7) target *= M.clamp(1.35 - p.grade * 0.5, 0.55, 1);   // a steep climb (cliff steps, a scramble up a bank) is slower
    if (foe) target = Math.min(target, 3);
    if (p.melee && p.melee.def && !p.melee.def.push) target *= 0.35;
    if (p.reload && p.reload.heavy) target = Math.min(target, TU.walk);
    // facing
    var face = p.yaw, turnR = TU.turnRate;
    if (p.melee) { face = p.melee.face; turnR = p.melee.turn; }
    else if (foe) { face = Math.atan2(foe.pos.x - p.pos.x, foe.pos.z - p.pos.z); turnR = 11; }
    else if (strafe) { face = camYaw(); turnR = 14; }
    else if (mag > 0.05) {
      face = Math.atan2(wish.x, wish.z);
      if (p.sprinting) turnR = TU.sprintTurnRate;
      if (p.speed < 0.6) turnR = 7;   // turning from standing: a quick step round
      // sharp turn at a sprint: momentum, lose speed
      if (p.sprinting && Math.abs(M.wrap(face - p.yaw)) > 1.75 && p.speed > 5) { p.speed *= TU.sharpTurnSlow; p.actor.move('stumble', { w: 0.35 }); }
    }
    var prevYaw = p.yaw;
    p.yaw = M.approachAngle(p.yaw, face, turnR, dt);
    p.turnRate = M.wrap(p.yaw - prevYaw) / dt;
    // speed with weight: accelerate and stop over a short distance
    var acc = target > p.speed ? (p.sprinting ? TU.sprintAccel : TU.accel) : (p.speed > TU.jog + 0.5 ? TU.sprintDecel : TU.decel);
    var prevSpeed = p.speed;
    p.speed = M.approach(p.speed, target, acc, dt);
    p.accel = (p.speed - prevSpeed) / dt;
    // move direction: forward when free, the wish direction when strafing
    var dir = strafe && mag > 0.05 ? wish : fwdOf(p.yaw, _v2);
    if (strafe && mag <= 0.05) dir = p.lastDir || fwdOf(p.yaw, _v2);
    p.lastDir = (p.lastDir || new T.Vector3()).copy(dir);
    p.moveDir = Math.atan2(dir.x, dir.z) - p.yaw;
    var ox = p.pos.x, oz = p.pos.z;
    W.move(p.pos, dir.x * p.speed * dt, dir.z * p.speed * dt, p.radius, 1.7);
    if (p.speed > 1 && W.edge(p.pos.x, p.pos.z, 2.5, _edge).k > 0.19 && dir.x * _edge.x + dir.z * _edge.z < -0.3) P.edge(p, 'Nothing for you out that way');
    bodyBlock(p);
    // walking into a wall: slow down (no running on the spot)
    var moved = Math.hypot(p.pos.x - ox, p.pos.z - oz) / dt;
    if (moved < p.speed * 0.3 && p.speed > 1) p.speed = Math.max(moved, p.speed * 0.6);
    p.vel.set((p.pos.x - ox) / dt, 0, (p.pos.z - oz) / dt);
    groundSnap(p, dt);
    // how steeply the ground rises just ahead (rise over run), smoothed so a kerb doesn't count
    p.grade = M.damp(p.grade || 0, mag > 0.05 ? (W.ground(p.pos.x + p.lastDir.x * 0.3, p.pos.z + p.lastDir.z * 0.3, p.pos.y + 0.05, TU.stepUp + 0.05).y - p.pos.y) / 0.3 : 0, 8, dt);
    // Space: roll (aiming + direction), dodge (fist fight, not at a run), vault / climb / jump
    if (I.pressed('jump')) {
      if (p.aiming && mag > 0.3 && p.rollCd <= 0 && !d.melee) startRoll(p, wish);
      else if (d.melee && !p.sprinting && (p.guardT > 0 || p.aiming || RP.AI.squad.brawl)) { if (p.dodgeCd <= 0) startDodge(p, mag > 0.3 ? wish : fwdOf(p.yaw + Math.PI)); }   // (at a run he is getting away: over the wall, not a step aside)
      else traverseOrJump(p, mag > 0.2 ? wish : fwdOf(p.yaw));
    }
    // Q: cover
    if (I.pressed('cover')) tryCover(p);
  }

  // ---- jump / vault / climb decision
  function traverseOrJump(p, dir) {
    // reach further the faster you're going (running at a wall and pressing jump a stride away still vaults it)
    if (tryTraverse(p, dir, 0.95 + M.clamp(p.speed, 0, 6) * 0.22, TU.climbMax)) return;
    // a plain jump, keeping momentum
    setState(p, 'air'); p.fallStart = p.pos.y;
    var f = fwdOf(p.yaw);
    p.vel.set(p.vel.x, TU.jumpV, p.vel.z);
    if (p.speed < 0.5) p.vel.set(0, TU.jumpV, 0);
    p.actor.move(p.speed < 1.2 ? 'jumpUp' : 'jump');
    RP.Audio.step(p.gmat, p.pos, 1.5);
  }
  // vault over or climb onto what is in front, if it is in reach and there's room: true if it started
  function tryTraverse(p, dir, reach, maxTop) {
    var ob = probeAhead(p, dir, reach);
    if (ob && ob.top <= maxTop) {
      // where would we end up?
      var n = new T.Vector3(-ob.nx, 0, -ob.nz);   // into the obstacle
      var topY = p.pos.y + ob.top;
      // depth of the obstacle along the move: vault over if there's floor within ~1.6 m on the other side at a lower level
      var over = p.pos.clone().addScaledVector(n, ob.dist + 1.4);
      var gOver = W.ground(over.x, over.z, topY + 0.1, 0.1);
      var onTop = p.pos.clone().addScaledVector(n, ob.dist + 0.45);
      var deep = gOver.water || p.pos.y - gOver.y > 1.5, downY = deep ? p.pos.y - 0.3 : gOver.y;   // (a drop behind it, or water: over the wall, then a fall like any other)
      if (ob.top <= TU.vaultMax && gOver.y < topY - 0.3 && !W.blocked(over.x, downY, over.z, 0.3, 1.6)) {
        startTraverse(p, 'vault', n, over, downY, 1.0, topY, ob.dist); p.trav.drop = deep; return true;
      }
      if (!W.blocked(onTop.x, topY, onTop.z, 0.28, 1.6)) { startTraverse(p, ob.top <= TU.vaultMax ? 'climbLow' : 'climb', n, onTop, topY, ob.top <= TU.vaultMax ? 0.6 : 0.95, null, ob.dist); return true; }
    }
    return false;
  }
  // kind: 'vault' (over and down the far side), 'climbLow' (a mantle onto a low top), 'climb' (a ledge up to 2.35 m);
  // face is how far ahead the obstacle's side is, so the hands can grip its top edge (gripLedge)
  function startTraverse(p, kind, n, to, toY, dur, overY, face) {
    setState(p, kind === 'vault' ? 'vault' : 'climb');
    var f = face == null ? 0.5 : face, edgeY = kind === 'vault' ? overY : toY, H = toY - p.pos.y;
    if (kind === 'climb') dur = M.clamp(0.8 + H * 0.12, 0.9, 1.1);   // a higher ledge takes a little longer to get up
    // a vault's root peaks just under a metre below the top: the clip tucks the feet up about that far, so they clear it
    p.trav = { kind: kind, from: p.pos.clone(), to: new T.Vector3(to.x, toY, to.z), dur: dur, top: Math.max(p.pos.y, toY, overY == null ? -1e9 : overY - 0.9),
      n: new T.Vector3(n.x, 0, n.z).normalize(), face: f, grip: new T.Vector3(p.pos.x + n.x * f, edgeY, p.pos.z + n.z * f) };
    p.trav.yaw = Math.atan2(n.x, n.z);   // (he turns to it as he goes: stepTraverse)
    if (kind === 'vault') { p.actor.playFull('vault', { fade: 0.08, speed: 1.1 / dur }); p.actor.move('vaultLean', { speed: 1 / dur }); }
    else p.actor.move(kind === 'climb' ? 'climb' : 'mantle', { speed: (kind === 'climb' ? 0.95 : 0.6) / dur });
    p.reload = null;
    RP.Audio.step('cloth', p.pos, 2.4); RP.Audio.mech('rustle', p.pos, 3);
  }
  // up onto a quay from a launch's deck: n towards it, its top, and how far its edge is
  P.climb = function (p, n, top, face) { var H = top - p.pos.y; startTraverse(p, H <= TU.vaultMax ? 'climbLow' : 'climb', n, p.pos.clone().addScaledVector(n, face + 0.45), top, 0.6, null, face); };
  function seg(u, a, b) { return M.smooth(M.clamp((u - a) / (b - a), 0, 1)); }
  function stepTraverse(p, dt) {
    var t = p.trav, u = Math.min(1, p.st / t.dur); p.yaw = M.approachAngle(p.yaw, t.yaw, 15, dt);
    if (t.kind === 'vault') {
      // across: the clip's feet are tucked highest at about 0.42, so the body is just past the near side then
      // (steady up to there, keeping the run-up's speed, then easing out down the far side)
      var all2 = Math.hypot(t.to.x - t.from.x, t.to.z - t.from.z), d1 = Math.min(all2 * 0.7, t.face + 0.3), hy = M.smooth(Math.min(1, u / 0.35));
      var dv = u < 0.42 ? d1 * u / 0.42 : d1 + (all2 - d1) * (1 - Math.pow(1 - Math.min(1, (u - 0.42) / 0.48), 2)), hx = all2 > 1e-3 ? dv / all2 : 1;
      p.pos.x = t.from.x + (t.to.x - t.from.x) * hx; p.pos.z = t.from.z + (t.to.z - t.from.z) * hx;
      // up and over the top, then down to the far ground
      var arc = Math.sin(Math.min(1, u) * Math.PI) * 0.12;
      var topY = t.top;   // (the vault clip lifts the legs over; the root rides the obstacle's top less the hip clearance)
      p.pos.y = (u < 0.5 ? M.lerp(t.from.y, topY, hy) : M.lerp(topY, t.to.y, M.smooth((u - 0.5) / 0.5))) + arc;
    } else {
      // the feet's path (the body is posed on top of it by the climb / mantle move): distance along the move and height
      var H = t.to.y - t.from.y, f = t.face, all = t.from.distanceTo(_v.set(t.to.x, t.from.y, t.to.z)), d, y;
      if (t.kind === 'climb') {
        // spring up to hang from the edge, pull up to the chest, a knee over the edge, stand up onto the top
        var yA = Math.max(0, H - 2.0), yB = Math.max(yA, H - 1.3), yC = Math.max(yB, H - 0.85);
        y = yA * seg(u, 0, 0.2) + (yB - yA) * seg(u, 0.2, 0.45) + (yC - yB) * seg(u, 0.45, 0.7) + (H - yC) * seg(u, 0.7, 1);
        var dA = Math.max(0, f - 0.32), dC = Math.max(dA, f - 0.05);
        d = dA * seg(u, 0, 0.2) + (dC - dA) * seg(u, 0.45, 0.7) + (all - dC) * seg(u, 0.7, 0.95);
      } else {
        // a mantle: hands on the top, a foot up on it, push up and step on
        y = H * (0.5 * seg(u, 0, 0.3) + 0.5 * seg(u, 0.28, 0.75));
        var dM = Math.max(0, f - 0.25);
        d = dM * seg(u, 0, 0.22) + (all - dM) * seg(u, 0.25, 0.85);
      }
      var k = all > 1e-3 ? d / all : 1;
      p.pos.x = t.from.x + (t.to.x - t.from.x) * k; p.pos.z = t.from.z + (t.to.z - t.from.z) * k; p.pos.y = t.from.y + y;
    }
    p.speed = 0;
    if (u >= 1) {
      p.pos.copy(t.to);
      if (t.drop) { setState(p, 'air'); p.fallStart = Math.max(t.from.y, t.to.y); p.vel.set(t.n.x * 2.5, 0, t.n.z * 2.5); p.actor.move('jump', { w: 0.6 }); return; }
      setState(p, 'move'); p.speed = t.kind === 'vault' ? 2.5 : 0;
      RP.Audio.step(p.gmat, p.pos, 1.2);
    }
  }

  // ---- swimming: the head above water, slow, no weapons; out again where it is shallow enough to stand
  var SWIM_DEPTH = 1.3, SWIM_Y = 1.32;   // water deeper than this is swum; the feet hang this far below the surface
  function startSwim(p) {
    setState(p, 'swim'); p.cover = null; p.reload = null; p.melee = null; p.aiming = false; p.sprinting = false; p.stealth = false;
    p.vel.y = 0; p.speed = Math.min(p.speed, 2);
    if (p.cur !== 'fists') { p.swimHeld = p.cur; equip(p, 'fists', true); }
    RP.FX.splash(p.pos.x, W.water, p.pos.z, 1.2); RP.Audio.splash(p.pos, 0.7);
  }
  P.startSwim = startSwim;
  // the end of the map, on land (an invisible line) or at sea (a current): said in a few words, not over and over
  P.edge = function (p, text) { if (RP.G.time < (p.edgeT || 0)) return; p.edgeT = RP.G.time + 15; RP.emit('callout', text); };
  function stepSwim(p, dt) {
    var I = RP.In, wish = wishDir(_v), mag = Math.min(1, wish.length());
    if (mag > 0.01) wish.divideScalar(Math.max(mag, 1e-3));
    var target = (I.down('sprint') ? 2.7 : 1.7) * mag;
    p.speed = M.approach(p.speed, target, 2.2, dt);
    if (mag > 0.05) p.yaw = M.approachAngle(p.yaw, Math.atan2(wish.x, wish.z), 3.5, dt);
    var dir = fwdOf(p.yaw, _v2), ox = p.pos.x, oz = p.pos.z, ed = W.edge(ox, oz, 26, _edge), ek = ed.k * 3;   // (far out a current carries a swimmer back)
    W.move(p.pos, (dir.x * p.speed + ed.x * ek) * dt, (dir.z * p.speed + ed.z * ek) * dt, p.radius, 1.2, 0.1);
    if (ek > 0.2 && mag > 0.2 && dir.x * ed.x + dir.z * ed.z < 0) P.edge(p, 'The current turns you back');
    p.vel.set((p.pos.x - ox) / dt, 0, (p.pos.z - oz) / dt);
    p.pos.y = M.damp(p.pos.y, W.water + RP.Sea.height(p.pos.x, p.pos.z, RP.Sea.t) - SWIM_Y + M.clamp(p.speed / 1.7, 0, 1) * 0.3 + Math.sin(RP.G.time * 2.2) * 0.04, 6, dt);   // a swimmer moving forward rides higher
    p.noise = p.speed > 2 ? 8 : 3; p.vis = 0.75;
    // splashes now and then while swimming
    p._swT = (p._swT || 0) - dt; if (p.speed > 0.6 && p._swT <= 0) { p._swT = 0.55; RP.FX.splash(p.pos.x + dir.x * 0.6, W.water, p.pos.z + dir.z * 0.6, 0.4); }
    // shallow enough to stand: walk out
    var g = W.ground(p.pos.x, p.pos.z, W.water + 0.5, 0.3, _g);
    if (g.y > W.water - SWIM_DEPTH + 0.12) {
      p.pos.y = Math.max(p.pos.y, g.y); setState(p, 'move'); p.vel.set(0, 0, 0);
      if (p.swimHeld && p.inv[p.swimHeld]) equip(p, p.swimHeld); p.swimHeld = null;
      return;
    }
    // a quay or a boat side in front: climb out (Space), as on land
    if (I.pressed('jump')) traverseOrJump(p, mag > 0.2 ? wish : fwdOf(p.yaw));
    // get into a boat alongside
    if (I.pressed('enter') || I.pressed('interact')) { var bt = RP.Vehicles.near(p); if (bt && bt.ty.water) { p.state = 'move'; p.st = 1; if (!RP.Vehicles.enter(p, bt)) setState(p, 'swim'); } }
  }

  // ---- in the air: gravity, keep momentum, land by height
  function stepAir(p, dt) {
    p.vel.y -= TU.gravity * dt;
    var I = RP.In, wish = wishDir(_v);
    // a little air control
    p.vel.x += wish.x * 2.5 * dt; p.vel.z += wish.z * 2.5 * dt;
    var ox = p.pos.x, oz = p.pos.z;
    W.move(p.pos, p.vel.x * dt, p.vel.z * dt, p.radius, 1.7, 0.1);
    if (Math.abs(p.pos.x - ox - p.vel.x * dt) > 0.001) p.vel.x *= 0.3;
    if (Math.abs(p.pos.z - oz - p.vel.z * dt) > 0.001) p.vel.z *= 0.3;
    p.pos.y += p.vel.y * dt;
    p.fallStart = Math.max(p.fallStart, p.pos.y);
    // jumped into a low wall while pushing toward it: go over it (a mantle), as on the ground
    if (p.st > 0.06 && wish.lengthSq() > 0.09 && p.pos.y - p.fallStart > -0.6 && tryTraverse(p, fwdOf(p.yaw), 0.9, TU.vaultMax + 0.25)) { p.actor.endMove(/^jump/); return; }
    // grab a ledge in front while falling or near the top of a jump
    if (I.down('jump') && p.vel.y < 2 && p.st > 0.12) {
      var ob = probeAhead(p, fwdOf(p.yaw), 0.6);
      if (ob && ob.top > 0.4 && ob.top < 1.9) { var n = new T.Vector3(-ob.nx, 0, -ob.nz), to = p.pos.clone().addScaledVector(n, ob.dist + 0.45); if (!W.blocked(to.x, p.pos.y + ob.top, to.z, 0.28, 1.6)) { p.actor.endMove(/^jump/); startTraverse(p, 'climb', n, to, p.pos.y + ob.top, 0.8, null, ob.dist); return; } }
    }
    var g = W.tread(p.pos.x, p.pos.z, p.pos.y, 0.3, 0.3, _g);
    if (g.y < W.water - SWIM_DEPTH && p.pos.y <= W.water - SWIM_Y && p.vel.y <= 0) { RP.FX.splash(p.pos.x, W.water, p.pos.z, 1.5); RP.Audio.splash(p.pos); startSwim(p); return; }
    if (p.pos.y <= g.y && p.vel.y <= 0) {
      p.pos.y = g.y; var h = p.fallStart - g.y;
      p.actor.endMove(/^jump/);
      p.speed = Math.hypot(p.vel.x, p.vel.z) * 0.7; p.vel.set(0, 0, 0);
      if (g.water) { RP.FX.splash(p.pos.x, W.water, p.pos.z, 1.5); RP.Audio.splash(p.pos); }
      if (g.y < W.water - SWIM_DEPTH) { startSwim(p); return; }   // into deep water: no landing, no fall damage
      if (h > TU.fallLethal) { takeDamage(p, 999, { fall: true }); return; }
      if (h > TU.fallRagdoll) { takeDamage(p, (h - TU.fallRagdoll) * 9 + 15, { fall: true }); startRagdoll(p, new T.Vector3(0, -2, 0)); return; }
      if (h > TU.fallStagger) { p.actor.move('hardLand'); setState(p, 'getup'); p.st = 0.35; takeDamage(p, (h - TU.fallStagger) * 4, { fall: true }); RP.Audio.thud(p.pos, 1); RP.Cam.shake(0.4); return; }
      p.actor.move('land', { w: M.clamp(h / 2, 0.3, 1) });
      RP.Audio.step(p.gmat, p.pos, 1.6);
      setState(p, 'move');
    }
  }

  // ---- combat roll and dodge
  function startRoll(p, dir) {
    setState(p, 'roll'); p.rollDir = dir.clone().normalize(); p.rollCd = TU.rollCooldown + TU.rollTime;
    p.actor.move('roll', { speed: 0.62 / TU.rollTime });
    p.reload = null;
    RP.Audio.mech('rustle', p.pos, 3); RP.Audio.step('cloth', p.pos, 2);
  }
  function startDodge(p, dir) {
    setState(p, 'dodge'); p.rollDir = dir.clone().normalize(); p.dodgeCd = TU.dodgeCooldown + TU.dodgeTime;
    p.counterT = TU.dodgeTime + 0.25;   // an attack that misses during the dodge opens a counter
    p.melee = null; p.actor.strikeAt = null; p.guardT = Math.max(p.guardT, 2);   // (his own blow is broken off for it)
    p.actor.move('dodge', { speed: 0.42 / TU.dodgeTime });
  }
  // a blow slipped (guards.js): the next one of his own goes to that man, from further off, and hits twice as hard
  P.slipped = function (p, g) { p.countered = true; p.counterT = 0.95; p.slip = g; RP.emit('callout', 'Counter'); };
  function stepRoll(p, dt) {
    var dur = p.state === 'roll' ? TU.rollTime : TU.dodgeTime, sp = p.state === 'roll' ? TU.rollSpeed : TU.dodgeSpeed;
    var u = p.st / dur, k = u < 0.75 ? 1 : 1 - (u - 0.75) / 0.25 * 0.8;   // recovery: slow down at the end
    W.move(p.pos, p.rollDir.x * sp * k * dt, p.rollDir.z * sp * k * dt, p.radius, 1.0);
    groundSnap(p, dt);
    if (p.state === 'roll') p.yaw = M.approachAngle(p.yaw, Math.atan2(p.rollDir.x, p.rollDir.z), 12, dt);
    p.speed = sp * k * 0.6;
    if (u >= 1) { var rolled = p.state === 'roll'; setState(p, 'move'); p.speed = rolled ? 1.5 : 0; }
  }

  // ---- cover
  function tryCover(p) {
    var cy = camYaw(), best = null;
    var wish = wishDir(_v); var wl = wish.length();
    // search a fan of directions, preferring the camera's forward and the stick direction
    for (var i = 0; i < 16; i++) {
      var a = cy + (i / 16) * Math.PI * 2, dir = fwdOf(a);
      var pref = 1 - Math.abs(M.wrap(a - cy)) / Math.PI * 0.5 + (wl > 0.2 ? dir.dot(wish.clone().normalize()) * 0.4 : 0);
      var l = W.near(p.pos.x, p.pos.z, 3.5, []);
      for (var k = 0; k < l.length; k++) {
        var b = l[k]; if (b.nocol || b.see && b.kind !== 'balustrade') continue;
        var h = rayBoxH(b, p.pos.x, p.pos.y + 0.6, p.pos.z, dir.x, dir.z, 3.2);
        if (!h) continue;
        var hit = p.pos.clone().addScaledVector(dir, h.t);
        var lx = W.toLocal(b, hit.x - h.nx * 0.05, hit.z - h.nz * 0.05, {});
        var top = W.topAt(b, M.clamp(lx.z, -b.hz, b.hz)) - p.pos.y;
        if (top < 0.75) continue;
        var score = pref - h.t * 0.35;
        if (!best || score > best.score) best = { score: score, box: b, nx: h.nx, nz: h.nz, t: h.t, hit: hit, top: top };
      }
    }
    if (!best) { RP.emit('callout', 'No cover nearby'); return; }
    var c = p.cover = { box: best.box, n: new T.Vector3(best.nx, 0, best.nz), low: best.top < 1.45, top: best.top, side: 1, edge: 0, enterFrom: p.pos.clone(), entering: true, out: 0, peek: 0, blind: false };
    c.target = best.hit.clone().addScaledVector(c.n, p.radius + 0.06); c.target.y = p.pos.y; tuck(p, c.target, c);
    // face along the wall toward the camera's side
    var t = new T.Vector3(-c.n.z, 0, c.n.x);   // tangent (to the character's left when facing the wall)
    c.side = t.dot(fwdOf(cy)) > 0 ? 1 : -1;
    setState(p, 'cover'); p.sprinting = false;
    c.dur = Math.max(0.18, best.t / 6.5);
    RP.Audio.step(p.gmat, p.pos, 1.3);
  }
  P.tryCover = tryCover;
  function stepCover(p, dt) {
    var I = RP.In, c = p.cover, d = def(p);
    if (c.entering) {
      var u = Math.min(1, p.st / c.dur);
      p.pos.x = M.lerp(c.enterFrom.x, c.target.x, M.smooth(u)); p.pos.z = M.lerp(c.enterFrom.z, c.target.z, M.smooth(u));
      p.speed = c.enterFrom.distanceTo(c.target) / c.dur * (1 - u);
      p.yaw = M.approachAngle(p.yaw, coverFace(c), 14, dt);
      groundSnap(p, dt);
      if (u >= 1) { c.entering = false; if (u >= 1 && c.dur > 0.3) { p.actor.move('land', { w: 0.4 }); RP.Audio.mech('rustle', p.pos, 2.5); RP.Audio.step('cloth', p.pos, 2.2); } }
      return;
    }
    var tan = new T.Vector3(-c.n.z, 0, c.n.x);   // +tan is the character's left when facing the wall
    // stick: along the wall relative to the camera
    var wish = wishDir(_v), along = wish.dot(tan), away = wish.dot(c.n);
    var I2 = RP.In;
    // just swung round a corner: finish turning the camera, and don't read the held stick as "leave"
    if (c.camTurn) { var ct = c.camTurn * Math.min(1, dt * 6); if (Math.abs(c.camTurn) < 0.01) ct = c.camTurn; RP.Cam.yaw += ct; c.camTurn -= ct; }
    if (c.swingT > 0) c.swingT -= dt;
    // leave cover: Q, sprint away, or holding away from the wall
    if (away > 0.6 && !(c.swingT > 0)) c.out += dt; else c.out = 0;
    if (I2.pressed('cover') || c.out > 0.22 || (I2.down('sprint') && away > 0.3)) { exitCover(p); return; }
    // aiming behind high cover: along to the nearer end of it and out; with no end near, step away from the wall to aim
    var gun = !d.melee && !d.throw, shootOut = !c.low && gun && !p.reload && I.down('fire');   // (firing without aiming: from the hip, round the end of high cover; blind, over low cover)
    if ((p.aiming || shootOut) && !c.low && !c.edge) {
      if (!c.seek) { c.seek = seekEnd(p, c, tan); if (!c.seek && fwdOf(camYaw()).dot(c.n) > -0.3) { exitCover(p, true); return; } }
      if (c.seek) along = c.seek * 1.5;
    } else c.seek = 0;
    if (Math.abs(along) > 0.2) c.side = along > 0 ? 1 : -1;
    // slide along the wall while there's wall behind all of the body
    var sp = (c.low || p.stealth ? 1.5 : 1.9) * Math.min(c.seek ? 1.5 : 1, Math.abs(along));
    var aimingOut = (p.aiming || shootOut) && (c.low || c.edge);
    if (aimingOut) sp = 0;
    var step = tan.clone().multiplyScalar(Math.sign(along) * sp * dt);
    var np = p.pos.clone().add(step).addScaledVector(tan, c.side * (BODY + (sp > 0 ? 0 : 0.08)));
    var wall = coverCheck(p, np, c);
    if (Math.abs(along) > 0.2 && sp > 0) {
      if (wall) { W.move(p.pos, step.x, step.z, p.radius, 1.2); c.edge = 0; c.edgeT = 0; }
      else {
        c.edge = c.side;   // at the end of the wall: can aim round it
        c.edgeT = (c.edgeT || 0) + dt;
        // keep pushing past the edge: a corner of the same box round the side -> swing round it
        if (c.edgeT > 0.35) cornerSwing(p, c, tan);
      }
    } else if (!wall) c.edge = c.side;
    p.speed = sp > 0 && wall ? sp : 0;
    // facing: back to the wall, turned toward the side we look; when aiming, toward the aim; blind fire faces over it
    p.yaw = M.approachAngle(p.yaw, p.aiming || c.blind || p.lob ? camYaw() : coverFace(c), 10, dt);
    p.moveDir = M.wrap(Math.atan2(tan.x * c.side, tan.z * c.side) - p.yaw);   // the slide along the wall, seen from the body
    // pop out to aim: over low cover (stand), round the edge of high cover (lean out sideways)
    var peekT = aimingOut ? 1 : 0;
    c.peek = M.approach(c.peek, peekT, c.low ? 6 : 4.6, dt);
    if (!c.low && c.edge && c.peek > 0) {
      if (!c.anchor) { c.anchor = p.pos.clone(); c.lean = 0.55 + coverRoom(p, p.pos, c, c.edge); }
      var base = c.anchor, lk = M.smooth(c.peek);
      p.pos.x = base.x + tan.x * c.edge * c.lean * lk + c.n.x * 0.15 * lk; p.pos.z = base.z + tan.z * c.edge * c.lean * lk + c.n.z * 0.15 * lk;
    } else if (c.peek <= 0) c.anchor = null;
    // blind fire: firing without aiming from cover
    c.blind = c.low && I.down('fire') && !p.aiming && gun;
    groundSnap(p, dt);
    if (I.pressed('jump') && c.low) {   // vault over low cover
      var n = c.n.clone().negate(); exitCover(p, true); traverseOrJump(p, n);
    }
  }
  function coverCheck(p, np, c) {
    // still wall behind the new position (a short ray into the wall at hip height)
    var dir = c.n.clone().negate();
    var l = W.near(np.x, np.z, 1.5, []);
    for (var i = 0; i < l.length; i++) {
      var b = l[i]; if (b.nocol) continue;
      var h = rayBoxH(b, np.x, p.pos.y + 0.6, np.z, dir.x, dir.z, 0.8);
      if (h) { var lx = W.toLocal(b, np.x + dir.x * (h.t + 0.05), np.z + dir.z * (h.t + 0.05), {}); if (W.topAt(b, M.clamp(lx.z, -b.hz, b.hz)) - p.pos.y > 0.75) return b; }
    }
    return null;
  }
  // behind cover all of the body is behind it: its middle stays BODY inside the wall's end (behind the middle of a post)
  var BODY = 0.42, _cr = new T.Vector3();
  function coverRoom(p, pos, c, s, far) {   // how much wall there is behind, that way along it, up to BODY
    for (var q = 0.06, m = far || BODY; q <= m + 0.001; q += 0.06) if (!coverCheck(p, _cr.set(pos.x - c.n.z * s * q, pos.y, pos.z + c.n.x * s * q), c)) return q - 0.06;
    return m;
  }
  function tuck(p, pos, c) {
    for (var i = 0; i < 2; i++) {
      var a = coverRoom(p, pos, c, 1), b = coverRoom(p, pos, c, -1), k = a < BODY ? b < BODY ? (a - b) / 2 : a - BODY : b < BODY ? BODY - b : 0;
      if (Math.abs(k) < 0.03) return;
      var x = pos.x - c.n.z * k, z = pos.z + c.n.x * k; if (W.blocked(x, pos.y, z, p.radius - 0.02, 1.2)) return;
      pos.x = x; pos.z = z;
    }
  }
  // which way to the end of the wall: the way the camera looks if there is one there, else the other (0: none within reach)
  function seekEnd(p, c, tan) {
    var s = fwdOf(camYaw()).dot(tan) > 0 ? 1 : -1; if (Math.abs(fwdOf(camYaw()).dot(tan)) < 0.25) s = c.side;
    return coverRoom(p, p.pos, c, s, 1.5) < 1.5 ? s : coverRoom(p, p.pos, c, -s, 1.5) < 1.5 ? -s : 0;
  }
  function cornerSwing(p, c, tan) {
    // try the side face round the corner: new normal = the tangent direction
    var newN = tan.clone().multiplyScalar(c.side);
    // a point just past the corner and half a metre along the side face, then a ray back toward that face
    // (the old probe started ~1.5 m out with a 1.2 m ray, so it never reached the face and the swing never happened)
    var from = p.pos.clone().addScaledVector(tan, c.side * (0.95 + coverRoom(p, p.pos, c, c.side))).addScaledVector(c.n, -0.5);
    var dir = newN.clone().negate();
    var l = W.near(from.x, from.z, 1.5, []);
    for (var i = 0; i < l.length; i++) {
      var b = l[i]; if (b.nocol) continue;
      var h = rayBoxH(b, from.x, p.pos.y + 0.6, from.z, dir.x, dir.z, 1.6);
      if (h) {
        c.enterFrom = p.pos.clone(); c.target = from.clone().addScaledVector(dir, h.t - p.radius - 0.06); c.target.y = p.pos.y;
        var oldFace = Math.atan2(-c.n.x, -c.n.z);
        c.n = new T.Vector3(h.nx, 0, h.nz); c.entering = true; c.dur = 0.35; c.edge = 0; c.edgeT = 0; c.box = b; p.st = 0; tuck(p, c.target, c);
        // the camera turns with you round the corner, so the stick held the same way keeps you moving along the new face
        c.camTurn = M.wrap(Math.atan2(-c.n.x, -c.n.z) - oldFace); c.swingT = 0.8;
        return true;
      }
    }
    c.edgeT = 0;
    return false;
  }
  // in cover the back is to the wall (c.n points out of it), the body turned 35 degrees toward c.side, the way it last
  // moved or will peek (+tan is the character's right when facing out)
  function coverFace(c) { return Math.atan2(c.n.x, c.n.z) - c.side * 0.6; }
  function exitCover(p, quiet) { p.cover = null; setState(p, 'move'); if (!quiet) RP.Audio.step(p.gmat, p.pos, 0.8); }

  // ---- stealth takedown
  P.takedownTarget = function (p) {
    if (!p.stealth || p.state !== 'move' || def(p).cat === 'heavy') return null;
    var best = null;
    RP.G.guards.forEach(function (g) {
      if (!g.alive || g.ko || g.seat || g.aware > 0.7) return;
      var to = g.pos.clone().sub(p.pos); if (Math.abs(to.y) > 0.6) return; to.y = 0;
      var d = to.length(); if (d > 1.6) return;
      var gf = fwdOf(g.yaw), behind = to.clone().normalize().dot(gf);   // > 0: we're behind them
      if (behind < 0.35) return;
      if (!best || d < best.d) best = { g: g, d: d };
    });
    return best && best.g;
  };
  var _td = new T.Vector3();
  function startTakedown(p, g) {
    setState(p, 'takedown');
    p.takedown = { g: g }; p.tdTarget = null;   // (or its button and prompt stay up while it plays)
    p.yaw = g.yaw; p.tdFrom = p.pos.clone(); p.tdFwd = fwdOf(g.yaw);
    // the clip says how far behind him the agent stands as it goes (he steps back to lay him down): less far with a wall there
    p.tdPath = RP.Anim.clips.takedown.path; p.tdBack = 0.6;
    while (p.tdBack < 1.22 && !RP.W.blocked(g.pos.x - p.tdFwd.x * (p.tdBack + 0.1), g.pos.y + 0.1, g.pos.z - p.tdFwd.z * (p.tdBack + 0.1), TU.radius, 1.5)) p.tdBack += 0.1;
    p.actor.playFull('takedown', { fade: 0.15 });
    RP.AI.takenDown(g, p);
    RP.Combat.noise(p.pos, 3, 'fight', p);
  }
  function stepTakedown(p, dt) {
    var k = p.tdPath, i = 0, g = p.takedown.g; while (i < k.length - 2 && p.st > k[i + 1][0]) i++;
    var z = M.lerp(k[i][1], k[i + 1][1], M.smooth((p.st - k[i][0]) / (k[i + 1][0] - k[i][0])));
    _td.copy(g.pos).addScaledVector(p.tdFwd, Math.max(z, -p.tdBack)); p.pos.lerpVectors(p.tdFrom, _td, M.smooth(p.st / 0.2));
    p.speed = 0;
    if (p.st > 1.95) { setState(p, 'move'); p.actor.stopFull(0.3); p.takedown = null; }
  }

  // ---- weapons
  function stepWeapon(p, dt) {
    var I = RP.In, d = def(p), inv = p.inv[p.cur];
    p.fireHeld = I.down('fire');
    if (p.dryT && !I.down('fire')) p.dryT = false;   // (the gun that came up for an empty one waits for a new pull of the trigger)
    if (p.swap) return;
    // takedown takes over the attack button when one is available
    var td = P.takedownTarget(p);
    p.tdTarget = td;
    if (td && (I.pressed('fire') || I.pressed('reload') || I.pressed('melee'))) { startTakedown(p, td); return; }
    if (d.melee) {
      if (I.pressed('fire') || I.pressed('melee') || I.pressed('reload')) startMelee(p);
      return;
    }
    // R with a full magazine (or nothing to load): melee with the gun
    if (I.pressed('melee') || (I.pressed('reload') && (inv.mag >= d.mag || inv.reserve <= 0))) { if (p.state === 'move') startMelee(p, true); return; }
    if (I.pressed('reload') && inv.mag < d.mag && inv.reserve > 0) startReload(p);
    // an empty gun that a sprint kept from reloading does it as soon as the sprint is over
    if (p.reloadDue && !p.sprinting) { if (p.reloadDue === p.cur && inv.mag === 0) startReload(p); p.reloadDue = null; }
    // reloading
    if (p.reload) {
      stepReload(p, dt);
      // shell-by-shell and single loads can be interrupted by firing
      if (p.reload && I.pressed('fire') && (p.reload.type === 'shell') && inv.mag > 0) stopReload(p);
      else if (p.reload) return;
    }
    if (p.sprinting && I.down('fire')) { p.sprinting = false; }
    var c = p.cover;
    var canFire = !p.sprinting && !(RP.G.time < p.busyT) && (p.state === 'move' || p.state === 'air' || p.state === 'drive' || (p.state === 'cover' && !c.entering && (p.aiming || !c.low ? c.peek > (c.low ? 0.5 : 0.7) : c.blind)));
    var trig = d.auto ? I.down('fire') && !p.dryT : I.pressed('fire');
    if (trig && canFire && p.fireCd <= 0) {
      if (inv.mag <= 0) {
        RP.Audio.dry(p.pos); p.fireCd = 0.3;
        if (inv.reserve > 0) startReload(p);
        else { var to = loaded(p); p.dryT = true; equip(p, to); if (to === 'fists') RP.emit('callout', 'Out of ammo'); }
        return;
      }
      shoot(p, d, inv);
    }
  }
  // the cone of fire in degrees: hip or aimed, wider while moving and as shots follow each other (bloom). The first
  // aimed shot from a steady stance goes where the sights are; the crosshair (hud.js) draws this same number.
  P.spreadOf = function (p, d) {
    var s = M.lerp(d.spread[0], d.spread[1], p.aimW) + p.bloom + Math.min(1.5, p.speed * 0.35) * (1 - p.aimW * 0.6);
    if (p.aimW > 0.9 && p.speed < 0.6 && p.bloom < 0.05 && !d.pellets) s *= 0.35;
    if (p.stealth) s *= 0.8;
    return s;
  };
  var _o = new T.Vector3(), _dir = new T.Vector3(), _st = new T.Vector3();
  function shoot(p, d, inv) {
    // shots are scheduled on a clock: the part of the interval already used up carries over, so a gun fires at its
    // own rate (rounding each interval up to whole 60 Hz steps made the 820 rpm SMG fire at 720)
    var iv = 60 / d.rpm; inv.mag--; p.fireCd = (p.fireCd < -iv ? 0 : p.fireCd) + iv; p.shots++;
    if (!p.aiming) p.hipT = 1.2;   // hip fire turns the body to the crosshair for a moment
    // the sight line: from the camera through the crosshair, to whatever it meets
    var aim = RP.Cam.aimRay();
    // aim assist: a sight line passing close to a guard bends onto him (camera.js, C.magnet; not for launchers)
    var mag = !d.proj && RP.Cam.magnet ? RP.Cam.magnet(p, aim) : null;
    if (mag) aim.dir.copy(mag.dir);
    var aimPoint = RP.Cam.aimPoint(aim, 300);
    // muzzle (from the model if held, else the chest)
    var mz = p.model && p.model.userData.muzzle ? p.model.userData.muzzle.getWorldPosition(_o) : p.actor.chest(_o).add(_dir.set(0, 0.2, 0));
    // Up against a wall the gun reaches into it or out the far side, and a ray that starts inside a wall does not see
    // that wall, so rounds used to leave from beyond it (through a whole house, if it was a house). When the crosshair
    // is on something the muzzle has already reached, the round goes down the sight line from just short of that
    // point and lands where the crosshair is.
    var dir = _dir.subVectors(aimPoint, mz), reached = dir.dot(aim.dir) < 0.35;
    if (reached) { var room = RP.Cam.aimStart(aim, _st).distanceTo(aimPoint); mz.copy(aimPoint).addScaledVector(aim.dir, -Math.min(0.3, room * 0.9)); dir.copy(aim.dir); }
    else dir.normalize();
    // spread: hip/aimed, moving, stealth, bloom, blind fire
    var c = p.cover, blind = c && c.blind && !p.aiming;
    var spread = P.spreadOf(p, d);
    if (mag) spread *= 1 - mag.k * (d.pellets ? 0.3 : 0.7);   // assisted shots keep most of their rounds on the body
    if (blind) { spread = d.spread[0] * 2.2 + 3; dir.y += 0.04; mz.y = Math.max(mz.y, p.pos.y + c.top + 0.08); }   // (held up over the edge)
    if (p.state === 'air') spread += 3;
    if (d.proj) {
      var v = dir.clone().multiplyScalar(d.vel); if (d.proj === 'grenade') v.y += 3.5;
      RP.Combat.throwProj(d.proj, p, mz.clone().addScaledVector(dir, reached ? 0 : 0.3), v, d);
      RP.Combat.noise(p.pos, 60, 'shot', p);
    } else {
      var res = RP.Combat.fire(p, mz.clone(), dir, d, { spread: spread, suppressed: d.suppressed });
      if (res && res.ent) {
        p.hits++; RP.emit('hitmark', !res.ent.alive ? 'kill' : res.region === 'head' ? 'head' : 'hit');
        if (!res.ent.alive) RP.G.hitstop = Math.max(RP.G.hitstop || 0, d.auto ? 0.03 : 0.06);   // a kill lands: the world catches for a beat
      }
    }
    // feedback
    var big = d.dmg > 50 || d.pellets || d.cat === 'heavy';
    if (!d.suppressed || Math.random() < 0.3) RP.FX.muzzle(mz, dir, big && !d.suppressed);
    RP.Audio.shot(d.snd, mz.clone(), { suppressed: d.suppressed, own: true });
    // weight: the view is pushed back a touch, and the phone or pad kicks with it
    RP.Cam.punch(d.suppressed ? 0.3 : (big ? 2.2 : d.auto ? 0.55 : 1.1) * (p.aiming ? 0.7 : 1));
    RP.haptic(big ? 'fireBig' : 'fire', d.auto ? 0.8 : 1);
    // the case: at once, or when the bolt or the pump is drawn back (barrels that break open and a drum keep theirs until then: chars.js)
    var out = d.pump ? 0.42 : d.bolt ? 0.32 : d.rtype === 'break' || d.rtype === 'revolver' || d.proj ? -1 : 0, od = dir.clone(), oo = d.pump ? { k: 2.3, c: 1 } : d.bolt ? { k: 1.7 } : null;
    var eject = function () { if (p.cur === d.id && p.model) RP.FX.eject(p.model, od, oo, p.vel && p.vel.x, p.vel && p.vel.z); };
    if (out > 0) RP.after(out, eject); else if (!out) eject();
    // recoil: the first rounds of a burst climb hard, then the muzzle settles into a smaller, weaving pattern
    // (a learnable spray, not noise); a pause of a quarter second starts a new burst with a new weave
    var nowT = RP.G.time || 0;
    if (nowT - (p.lastShotT || -9) > 0.25) { p.burstN = 0; p.burstPh = Math.random() * 6.28; }
    p.lastShotT = nowT; var bn = p.burstN++;
    var kick = d.recoil[0] * (p.aiming ? 0.75 : 1) * (p.stealth ? 0.85 : 1) * (bn < 7 ? 1 : 0.5) * (0.85 + Math.random() * 0.3);
    var side = (bn < 3 ? (Math.random() - 0.5) * 0.6 : Math.sin(bn * 0.57 + p.burstPh)) * d.recoil[1];
    p.recoilP += kick * D2R; p.recoilY += side * D2R;
    RP.Cam.kick(kick * D2R, side * 0.5 * D2R);
    RP.Cam.shake(d.auto ? 0.07 + d.recoil[0] * 0.03 : 0.16 + d.recoil[0] * 0.045);   // a jolt with every shot, bigger for the hard hitters
    p.bloom = Math.min(6, p.bloom + d.recoil[0] * 0.5);
    p.actor.playUpper(p.aiming && /pistol/.test(d.cat) ? 'firePistol' : d.oneHand ? 'firePistol' : (p.stealth ? 'fireCrouch' : 'fire'), { fade: 0.03, speed: 1.4 });
    if (d.pump) { RP.after(0.25, function () { if (p.cur === d.id) pump(p); }); p.fireCd = Math.max(p.fireCd, d.pump); }
    if (d.bolt) { RP.after(0.3, function () { RP.Audio.mech('bolt', p.pos); }); p.actor.playUpper('boltCycle', { fade: 0.1, speed: 1.2 }); }
    if (inv.reserve > 0 && (d.proj || inv.mag === 0)) RP.after(d.proj ? 0.3 : 0.2, function () { if (p.cur !== d.id || p.swap || p.reload || !p.alive) return; if (p.sprinting || p.lob) p.reloadDue = p.cur; else startReload(p); });
    RP.emit('shot', p);
  }
  function pump(p) { RP.Audio.mech('pump', p.pos); p.actor.playUpper('pump'); }
  // reload: per type. Events are fractions of the reload time (the hands go by the same ones: LOAD in chars.js)
  function startReload(p) {
    var d = def(p), inv = p.inv[p.cur]; if (!d.mag || inv.mag >= d.mag || inv.reserve <= 0 || p.reload) return;
    var r = p.reload = { type: d.rtype, t: 0, dur: d.reload, ev: 0, heavy: d.rtype === 'belt' };
    if (r.type === 'shell') r.per = d.reload;
    p.sprintNew = false; p.reloadDue = null;
    RP.emit('reload', p);
  }
  // give up a reload half way: rounds already in stay in (shell by shell, or once the magazine is), the rest wait in the pocket
  function stopReload(p) {
    p.reload = null;
    if (p.inv[p.cur].mag === 0) p.reloadDue = p.cur;
  }
  function stepReload(p, dt) {
    var r = p.reload, d = def(p), inv = p.inv[p.cur];
    r.t += dt;
    if (r.type === 'shell') {
      if (r.t >= r.per) {
        inv.mag++; inv.reserve--; RP.Audio.mech('shell', p.pos); r.t = 0;
        if (inv.mag >= d.mag || inv.reserve <= 0) { p.reload = null; pump(p); return; }
      }
      return;
    }
    var u = r.t / r.dur;
    var ev = [[0.2, r.type === 'revolver' ? 'open' : r.type === 'break' ? 'open' : 'magOut'], [0.62, r.type === 'revolver' ? 'shell' : r.type === 'break' ? 'shell' : 'magIn'], [0.85, r.type === 'mag' ? (d.cat === 'pistol' ? 'slide' : 'bolt') : 'close']];
    while (r.ev < ev.length && u >= ev[r.ev][0]) {
      RP.Audio.mech(ev[r.ev][1], p.pos);
      // the magazine is in: from here on the rounds count, whatever stops the rest (a sprint, another gun)
      if (r.ev++ === 1) { var take = Math.min(d.mag - inv.mag, inv.reserve); inv.mag += take; inv.reserve -= take; }
    }
    if (u >= 1) p.reload = null;
  }

  // ---- melee: combos with fists, swings with weapons, gun butt with firearms
  function startMelee(p, withGun) {
    if (p.melee && p.melee.t < p.melee.def.dur * 0.62 / p.melee.speed) { p.melee.queued = true; return; }
    var d = def(p), move, dmg, reach, knock = 1, speed = 1;
    var I = RP.In;
    // a target on the ground nearby: stomp
    var down = null;
    RP.G.guards.forEach(function (g) { if (g.alive && (g.down || g.actor.rag) && g.pos.distanceTo(p.pos) < 1.6) down = g; });
    if (withGun) { move = 'gunWhip'; dmg = 22; reach = 1.15; knock = 1.2; }
    else if (d.unarmed) {
      if (down) { move = 'stomp'; dmg = 26; reach = 1.4; }
      else if (p.speed > 4.5) { move = 'runPunch'; dmg = 26; reach = 1.4; knock = 2.2; }
      else if (p.aiming) { move = 'kick'; dmg = 24; reach = 1.35; knock = 1.8; }
      else {
        var seq = ['jab', 'cross', 'hook', 'uppercut'];
        p.combo = p.comboT > 0 ? (p.combo + 1) % seq.length : 0;
        move = seq[p.combo]; dmg = [12, 15, 20, 26][p.combo]; reach = 1.05; knock = p.combo === 3 ? 2.6 : p.combo === 2 ? 1.3 : 0.8;
      }
    } else if (d.move && RP.Chars.MOVES[d.move]) { move = d.move; dmg = d.dmg; reach = d.reach; knock = d.knock || 1; speed = d.speed || 1; }
    else { withGun = true; move = 'gunWhip'; dmg = 22; reach = 1.15; knock = 1.2; }   // a gun with no strike of its own: the butt
    var md = RP.Chars.MOVES[move];
    // soft lock: turn to the nearest enemy in front, and step in so that the blow lands. He closes whatever is left beyond
    // arm's length (up to 2 m) while the arm comes round, and the blow waits for the step rather than hit the air
    // (towards whoever the stick is pushed at, or, standing, whoever you look at; with nobody there, straight ahead)
    var pushed = Math.hypot(I.move.x, I.move.y) > 0.3 && !p.aiming, way = pushed ? (wishDir(_v), Math.atan2(_v.x, _v.z)) : camYaw(), stand = move === 'kick' ? 1.05 : d.unarmed ? 0.76 : withGun ? 0.82 : Math.max(0.85, reach * 0.7);
    var ctr = p.countered && p.counterT > 0 && p.slip && p.slip.alive && !p.slip.down ? p.slip : null;
    var tgt = move === 'stomp' ? down : ctr && ctr.pos.distanceTo(p.pos) < stand + 3 ? ctr : foeFor(p, stand + 2, way, 1.9), gap = tgt ? Math.hypot(tgt.pos.x - p.pos.x, tgt.pos.z - p.pos.z) - stand : 9;
    if (tgt && gap > 0 && md.hit) speed = Math.max(speed * 0.5, Math.min(speed, md.hit[0] / (gap / 8.5)));
    p.melee = { move: move, def: md, t: 0, face: way, turn: 14, speed: speed, dmg: dmg, reach: reach, knock: knock, hit: false, blade: !!(d.id === 'knife' || d.id === 'machete'), weapon: d, withGun: !!withGun, tgt: tgt, stand: stand };
    p.actor.move(move, { speed: speed, side: 1 });
    p.guardT = 3; p.comboT = md.dur / speed + 0.45;
    RP.Audio.mech('swing', p.pos);
  }
  // Who a blow is meant for: a man on his feet within r metres, the nearer and the closer to the direction `way` the better; no more than `wide`
  // (radians) to either side of it, unless he is near enough to touch. `was`: who it was last, kept unless another is clearly better
  function foeFor(p, r, way, wide, was) {
    var best = null, bs = 1e9;
    RP.G.guards.forEach(function (g) {
      if (!g.alive || g.down || g.seat || g.actor.rag) return;
      var dx = g.pos.x - p.pos.x, dz = g.pos.z - p.pos.z, d = Math.hypot(dx, dz); if (d > r || Math.abs(g.pos.y - p.pos.y) > 1) return;
      var a = Math.abs(M.wrap(Math.atan2(dx, dz) - way)); if (a > wide && d > 1.7) return;
      var s = d + a * 1.3 - (g === was ? 0.6 : 0); if (s < bs) { bs = s; best = g; }
    });
    return best;
  }
  function stepMelee(p, dt) {
    var m = p.melee; m.t += dt * m.speed;
    var hw = m.def.hit, at = hw && RP.Chars.contactT(m.def);   // at: when the fist is on him
    // where the blow should land: the victim's head for punches (chest for a body shot), tracked while it flies
    if (m.tgt && m.tgt.actor && (m.move === 'stomp' || !m.tgt.actor.rag)) { p.actor.strikeAt = (p.actor.strikeAt || new T.Vector3()); (m.move === 'hook' || m.move === 'kick' || m.move === 'stab' || m.move === 'stomp' ? m.tgt.actor.chest(p.actor.strikeAt) : m.tgt.actor.head(p.actor.strikeAt)); }
    else p.actor.strikeAt = null;
    if (hw && m.t < at && p.state === 'move') {
      var g = m.tgt, left = (at - m.t) / m.speed;
      if (g && g.alive) {   // the step in, after him if he moves
        var gx = g.pos.x - p.pos.x, gz = g.pos.z - p.pos.z, gd = Math.hypot(gx, gz) || 1, far = gd - m.stand; m.face = Math.atan2(gx, gz);
        if (far > 0.01) { var v = Math.min(9, far / Math.max(left, dt)); W.move(p.pos, gx / gd * v * dt, gz / gd * v * dt, p.radius, 1.7); }
      } else if (m.move === 'runPunch') W.move(p.pos, Math.sin(p.yaw) * 5 * dt, Math.cos(p.yaw) * 5 * dt, p.radius, 1.7);
      m.turn = Math.max(9, Math.abs(M.wrap(m.face - p.yaw)) / Math.max(dt, left * 0.6));   // round to him before it lands, however far round he is
    }
    if (hw && !m.hit && m.t >= at && m.t <= hw[1] + 0.02) {
      var bonus = p.counterT > 0 && p.countered ? 2 : 1;
      var e = RP.Combat.melee(p, m.reach, 100, m.dmg * bonus, { knock: m.knock * bonus, blade: m.blade, quiet: m.weapon.quiet, weapon: m.weapon });
      if (e) {
        m.hit = true; p.countered = false;
        if (RP.Combat.stopped) RP.Cam.shake(0.08); else { RP.Cam.shake(0.12 * m.knock); RP.G.hitstop = 0.05; RP.emit('hitmark', e.alive ? 'hit' : 'kill'); }
      }
    }
    if (m.t >= m.def.dur) {
      var q = m.queued; p.melee = null; p.actor.strikeAt = null;
      if (q) startMelee(p, m.withGun);
    }
  }

  // ---- throwing (G): the selected throwable, to where the crosshair points. A tap throws at once; while the key is held the
  // arm stays back and the way it will go is drawn (fx.js, F.lob), and letting go, or the trigger, throws it. Reload or
  // another weapon puts it away. With a sticky charge out, G sets it off.
  // p.lob: { id, w (seconds into the throw's clip), m (that move), held, way (combat.js, C.throwTo), show }
  var WIND = 0.35, LEAVE = 0.55, PACE = 1.9, _hand = new T.Vector3();   // the arm is right back; the hand opens; how fast the clip runs
  function stepThrow(p, dt) {
    var I = RP.In, L = p.lob, id = L ? L.id : p.throwId, inv = p.inv[id];
    if (!L) {
      p.lobT = Math.max(0, (p.lobT || 0) - dt);
      if (!I.pressed('throw')) return;
      if (id === 'sticky' && RP.Combat.detonateSticky(p)) { RP.Audio.ui('tick'); return; }
      if (!inv || inv.reserve <= 0) { RP.emit('callout', RP.t('No ' + (WP.DEFS[id] ? WP.DEFS[id].name.toLowerCase() + 's' : 'throwables') + ' left')); return; }
      if (p.lobT > 0 || p.swap || p.melee) return;
      if (p.reload) stopReload(p);
      L = p.lob = { id: id, w: 0, m: p.actor.move('_throw', { stack: true, speed: PACE }), held: true, way: P._way = P._way || RP.Combat.way(), show: false, n: 0 };
      RP.Audio.mech('pin', p.pos); return;
    }
    if (L.held) {
      if (p.swap || I.pressed('reload')) { dropThrow(p); return; }
      if (!I.down('throw') || I.pressed('fire')) { L.held = false; RP.Combat.throwSpot(id, L.way.to); }   // (where it goes is settled now, and not by what the view does while the arm comes round)
    }
    L.w = L.held ? Math.min(WIND, L.w + dt * PACE) : L.w + dt * PACE;
    if (L.m) L.m.speed = L.held && L.w >= WIND ? 0 : PACE;
    if (L.held) {
      // (a tap shows nothing: only a key held on)
      if (L.w >= WIND - 0.04 && (L.n++ % (RP.touch || RP.R.qname === 'low' ? 3 : 2)) === 0) { RP.Combat.throwSpot(id, L.way.to); aimLob(p, L); L.show = true; }
      return;
    }
    if (L.w < LEAVE) return;
    aimLob(p, L); L.show = false;
    if (L.way.near) { RP.emit('callout', 'No room to throw here'); dropThrow(p); return; }
    p.lob = null; p.lobT = 0.2; inv.reserve--;
    RP.Combat.throwProj(id, p, _hand, L.way.v, WP.DEFS[id]);
    RP.Audio.mech('swing', p.pos, 0.5); RP.haptic('fire', 0.6);
    if (p.inv[p.cur].mag === 0) p.reloadDue = p.cur;
  }
  function aimLob(p, L) {
    RP.Combat.throwTo(L.id, handOut(p, L.way.to, _hand, 1), L.way.to, L.way);
    // beside a wall's end the view goes past it and the hand doesn't: then round the other side of him
    if (L.way.near) RP.Combat.throwTo(L.id, handOut(p, L.way.to, _hand, -2.4), L.way.to, L.way);
  }
  // where the hand opens, for somebody facing `to`: over the left shoulder, an arm's length forward; over the top of low
  // cover, or at the end of a raised arm where what is in front of him is taller than his shoulder but not than his reach
  // (C.throwSpot looks past the same things); and never beyond a wall he stands against
  function handOut(p, to, out, side) {
    if (p.state === 'drive') { p.actor.bones.hand_l.getWorldPosition(out); out.y += 0.3; return out; }
    var y = Math.atan2(to.x - p.pos.x, to.z - p.pos.z), c = p.cover, low = p.stealth || (c && !c.entering && c.low), up = low ? 1.48 : 1.67, s = low ? 0.15 : 0.22, f = low ? 0.35 : 0.41;
    if (c && c.low) up = Math.max(1.25, c.top + 0.2);
    s *= side; out.set(p.pos.x + Math.cos(y) * s + Math.sin(y) * f, p.pos.y + up, p.pos.z - Math.sin(y) * s + Math.cos(y) * f);
    var dx = out.x - p.pos.x, dz = out.z - p.pos.z, l = Math.hypot(dx, dz), h = W.ray(p.pos.x, out.y, p.pos.z, dx / l, 0, dz / l, l + 0.3);
    if (h && h.box && !low && h.box.y1 < p.pos.y + RP.Combat.OVER) { out.y = h.box.y1 + 0.14; h = W.ray(p.pos.x, out.y, p.pos.z, dx / l, 0, dz / l, l + 0.06); }
    if (h && h.t < l + 0.06) { l = Math.max(0, h.t - 0.08) / l; out.x = p.pos.x + dx * l; out.z = p.pos.z + dz * l; }
    return out;
  }
  function dropThrow(p) {
    if (!p.lob) return; if (p.lob.m) p.lob.m.fadeOut = 0.2;
    p.lob = null; if (p.inv[p.cur] && p.inv[p.cur].mag === 0) p.reloadDue = p.cur;
  }
  P.dropThrow = dropThrow;
  P.lobbing = function (p) { return !!p.lob && p.lob.held && p.lob.w >= WIND; };   // the arm is back and stays there

  // ------------------------------------------------------------------ damage, ragdoll, death
  function takeDamage(p, amt, info) {
    if (!p.alive || p.godT > 0) return;
    if (p.state === 'roll' && info && info.bullet) amt *= 0.5;   // rolling is harder to hit cleanly
    if (info && info.from && info.from !== p && !info.fall) amt *= RP.diff().dmgTaken * RP.Run.mercy();
    if (info && info.melee && p.state === 'dodge') return;
    if (p.armour > 0 && info && info.region === 'torso' && !info.fall) { var ab = Math.min(p.armour, amt * 0.66); p.armour -= ab; amt -= ab; }
    p.hp -= amt; p.lastHit = RP.G.time;
    RP.emit('hurt', p, info);
    RP.haptic(info && info.explosion ? 'boom' : 'hurt', 0.5 + amt / 40);
    if (info && info.dir) p.actor.flinch(-info.dir.x, -info.dir.z, Math.min(1, amt / 25));
    if (RP.Cam) RP.Cam.shake(Math.min(0.5, amt / 60));
    if (p.hp <= 0) { p.hp = 0; die(p, info); return; }
    // big hits knock you over (a blast only from near by: further out it rocks you, and you stay on your feet)
    if (info && ((info.explosion && !(info.force < 11)) || (info.melee && info.force > 2.4) || info.car) && p.state !== 'ragdoll') startRagdoll(p, info.dir ? info.dir.clone().multiplyScalar(info.force || 4).setY(info.explosion ? 4 : 1.5) : null);
    else if (info && info.melee && info.force > 1.2 && p.state === 'move') { p.actor.playFull('stagger', { fade: 0.08, speed: 1.4 }); p.speed = 0; }
    else if (info && info.melee && p.state === 'move' && !p.melee) p.actor.playFull('hitHead', { fade: 0.05, speed: 1.3 });
  }
  P.tumble = function (p, imp, from) { startRagdoll(p, imp, from); };   // from: the box of the car he falls out of
  function startRagdoll(p, imp, from) {
    if (p.cover) p.cover = null;
    p.melee = null; p.reload = null;
    p.actor._vel = p.vel.clone().add(fwdOf(p.yaw).multiplyScalar(p.speed));
    RP.Rag.start(p.actor, imp || new T.Vector3(), p.actor.chest(), from ? { from: from } : null);
    setState(p, 'ragdoll');
    RP.Audio.thud(p.pos, 1);
  }
  P.ragdoll = startRagdoll;
  function stepRagdoll(p, dt) {
    var rag = p.actor.rag; if (!rag) { setState(p, 'move'); return; }
    p.pos.set(rag.p.pelvis.x, W.ground(rag.p.pelvis.x, rag.p.pelvis.z, rag.p.pelvis.y).y, rag.p.pelvis.z);
    if (p.alive && RP.Rag.settled(p.actor)) {
      var r = RP.Rag.release(p.actor);
      p.pos.set(r.x, W.ground(r.x, r.z, p.pos.y + 1).y, r.z); p.yaw = r.yaw;
      p.actor.root.position.copy(p.pos); p.actor.root.rotation.y = p.yaw;
      p.actor.move('getUp'); setState(p, 'getup'); p.speed = 0;
    }
  }
  function die(p, info) {
    p.alive = false; p.cover = null; p.melee = null; dropThrow(p);
    // falls by a death clip (chars.js AP.die); a body already knocked down by the ragdoll stays down where it lies
    if (p.actor.rag) p.actor.rag.alive = false;
    else p.actor.die({ dir: info && info.dir, speed: p.speed, cover: p.state === 'cover' || p.stealth, shove: info && (info.explosion || info.car) ? Math.min(2.2, (info.force || 3) * 0.35) : 0 });
    p.speed = 0; p.vel.set(0, 0, 0);
    setState(p, 'dead');
    RP.emit('playerDead', p);
  }
  function stepDead(p, dt) { if (p.actor.rag) { var r = p.actor.rag.p.pelvis; p.pos.set(r.x, r.y, r.z); } }

  // ------------------------------------------------------------------ footsteps: the noise the guards may hear (what you hear yourself is audio.js's: it goes by the walk)
  function footsteps(p, dt) {
    if (p.state !== 'move' && p.state !== 'cover') return;
    if (p.speed < 0.4) return;
    p.stepAcc = (p.stepAcc || 0) + dt * p.speed / (p.speed > 5 ? 1.7 : p.speed > 2.5 ? 1.4 : 0.85);
    if (p.stepAcc >= 1) {
      p.stepAcc -= 1;
      if (p.noise > 0) RP.Combat.noise(p.pos, p.noise, 'step', p);
    }
  }

  // ------------------------------------------------------------------ per rendered frame: pose
  // the long gun you are not holding hangs on its sling across your back (rifle first, then SMG, shotgun, sniper)
  function backGun(p) {
    var order = ['rifle', 'smg', 'shotgun', 'sniper', 'heavy'];
    for (var i = 0; i < order.length; i++) { var id = RP.Items.slotOf(p, order[i]); if (id && id !== p.cur && !(p.swap && !p.swap.drawn && p.swap.to === id)) return id; }
    return null;
  }
  var _gm = new T.Matrix4(), _gm2 = new T.Matrix4(), _gs = new T.Vector3();
  P.frame = function (p, dt) {
    var a = p.actor, d = def(p);
    var way = a.way; a.setBack(p.state === 'drive' || (way && (!way.out || way.t < way.lead + way.dur * 0.6)) ? null : backGun(p), p.ownGun); a.holdLeft(p.lob && p.lob.w > 0.06 ? p.lob.id : null);
    if (RP.Rag.atRest(a)) return;
    if (way) { if (a.rag || p.state !== (way.out ? 'move' : 'drive')) RP.Aboard.stop(a); else if (RP.Aboard.moving(a, dt)) return; }   // getting into or out of a car
    a.root.position.copy(p.rpos || p.pos); a.root.rotation.y = p.ryaw != null ? p.ryaw : p.yaw;   // drawn between simulation steps (main.js blend)
    // in cover the body is drawn a little nearer the wall than the collision circle allows, so the back rests on it,
    // but never so near that the slung gun or an arm goes into the wall (`coverClear` measures it after posing)
    var cb = p.cover && p.state === 'cover' && !p.cover.entering && !p.aiming && !p.cover.blind && !p.lob ? (1 - p.cover.peek) : 0;
    var covT = Math.min(cb * (p.cover && p.cover.low ? 0.1 : 0.15), p._covMax == null ? 1 : p._covMax);
    p._covOff = M.damp(p._covOff || 0, covT, covT < (p._covOff || 0) ? 20 : 8, dt);
    if (p.cover) (p._covN || (p._covN = new T.Vector3())).copy(p.cover.n);   // (kept for the moment after he has left it)
    if (p._covOff > 0.002 && p._covN) a.root.position.addScaledVector(p._covN, -p._covOff);
    if (p.state === 'dead' || p.state === 'ragdoll') { a.update(dt); return; }
    if (p.state === 'swim') {
      // breaststroke when moving (body tipped forward, arms and legs sweeping), treading water when still
      var sw = M.clamp(p.speed / 1.7, 0, 1);
      a.setUpper(null, 0.2); a.weaponAim = 0; a.reloadU = -1; a.airborne = true;
      if (!a.moveOf('swim')) a.move('swim', { stack: true });
      var mv = a.moveOf('swim'); mv.w = 1; mv.speed = 0.8 + sw * 0.6; mv.pitch = M.smooth(sw); a.waterY = W.water + RP.Sea.height(p.pos.x, p.pos.z, RP.Sea.t);
      a.drive({ speed: 0, dir: 0, strafe: 0, stealth: 0, sprint: 0, turnRate: 0, accel: 0 });
      a.setAim(0, 0); a.update(dt);
      return;
    }
    if (a.moveOf('swim')) a.endMove('swim');
    if (p.state === 'drive' && p.vehicle) {
      // at the wheel: seated, hands on the wheel; a one-handed gun comes up over the door when aimed or fired
      var shooting = p.aiming || p.hipT > 0;
      a.setUpper(shooting && p.model ? 'aimPistol' : null, 0.15);
      a.weaponAim = shooting ? 1 : 0; a.weaponPitch = RP.Cam.pitch; a.reloadU = -1; a.airborne = true;
      a.drive({ speed: 0, dir: 0, strafe: 0, stealth: 0, sprint: 0, turnRate: 0, accel: 0 });
      // (shooting behind the car: over the door as far as the arm goes across, otherwise the other way round, over the seat beside)
      var ay = M.wrap(RP.Cam.yaw - p.yaw); p.overR = shooting && (ay < 0 || ay > (p.overR ? 2.6 : 2.85)); if (shooting && ay > 0 && p.overR) ay -= Math.PI * 2;
      a.setAim(shooting ? RP.Cam.pitch : 0, shooting ? M.clamp(ay, -2.85, 2.25) : M.clamp(ay, -1, 1) * 0.4);
      // the gun hand goes up from the wheel and back to it, and the gun with it; at rest both hands are the wheel's and it is put by
      p.wheelW = M.approach(p.wheelW == null ? 1 : p.wheelW, shooting ? 0 : 1, shooting ? 9 : 4.5, dt); a.update(dt);
      var g = a.held, h = a.bones.hand_r, mv = g && p.wheelW > 0 && p.wheelW < 0.8; if (g) { g.visible = p.wheelW < 0.8; if (mv) { a.root.updateMatrixWorld(true); _gm.copy(h.matrixWorld).invert().multiply(g.matrixWorld); } }
      RP.Vehicles.pose(p); if (mv) { a.root.updateMatrixWorld(true); _gm2.copy(a.root.matrixWorld).invert().multiply(h.matrixWorld).multiply(_gm).decompose(g.position, g.quaternion, _gs); }
      return;
    }
    var aimingPose = p.aiming || p.hipT > 0 || (p.cover && (p.cover.peek > 0.3 || p.cover.blind));
    // upper body: held weapon pose, aim pose, fight guard, cover lean
    var up = null, cv = p.cover && !p.cover.entering;
    var long = p.model && !p.model.userData.oneHand, pistol = p.model && p.model.userData.oneHand && !d.melee && !d.throw;
    if (d.melee) up = null;
    else if (aimingPose) up = long ? (p.stealth || (cv && p.cover.low && p.cover.peek < 0.5) ? 'crouchAim' : 'aimIdle') : 'aimPistol';
    else if (p.sprinting) up = long ? 'sprintRifle' : null;
    // a pistol is carried ready in the right hand, the elbow bent, the left arm free; it comes into both hands when it
    // matters: sneaking, and in cover
    else up = long ? 'holdRifle' : pistol ? (p.stealth || cv ? 'holdPistol' : 'readyPistol') : null;
    if (p.swap && !p.swap.drawn) up = null;
    a.setUpper(up, 0.18);
    // fist fight guard stance
    var fighting = d.unarmed && (p.guardT > 0 || p.aiming);
    if (fighting && !a.moveOf('guard')) a.move('guard', { stack: true, w: 1 });
    if (!fighting && a.moveOf('guard')) a.endMove('guard');
    // cover body: low cover crouched; high cover stand pressed to the wall; blind fire
    var stealthW = p.stealth ? 1 : 0;
    if (cv) {
      if (p.cover.low || p.cover.top < 1.8) stealthW = 1 - p.cover.peek;   // (knees bent behind chest-high cover too, or the head shows over it)
      if (p.cover.blind && !a.moveOf('blindFire')) a.move('blindFire', { stack: true });
    }
    if (!(cv && p.cover.blind) && a.moveOf('blindFire')) a.endMove('blindFire');
    a.weaponAim = aimingPose ? 1 : 0; a.weaponPitch = RP.Cam.pitch;
    var iv = p.inv[p.cur]; a.empty = !!(iv && def(p).mag && iv.mag <= 0);
    a.reloadU = p.reload && !p.swap ? (p.reload.type === 'shell' ? p.reload.t / p.reload.per : p.reload.t / p.reload.dur) : -1;
    a.airborne = p.state === 'air' || p.state === 'vault' || p.state === 'climb' || p.state === 'roll';
    // braking: letting go of the stick at a run plants a foot and leans back
    var moving = p.speed > 3.2 && p.state === 'move';
    if (p._wasFast && p.state === 'move' && p.accel < -6 && p.speed < 3 && !a.moveOf('brake') && !p.melee) a.move('brake', { stack: true });
    p._wasFast = moving;
    a.setIdle(cv && p.cover.low && !aimingPose && !p.lob ? 'hide' : null);
    a.duckTo = cv && p.cover.low && p.cover.peek < 0.3 ? p.cover.top : 0;
    if (p.state === 'air') a.airU = M.clamp((1 - p.vel.y / TU.jumpV) / 2, 0, 1);
    a.drive({ speed: p.speed, dir: p.moveDir || 0, strafe: (p.aiming || p.hipT > 0 || p.lob || cv || fighting || p.foe || p.melee) ? 1 : 0, ready: aimingPose || fighting ? 1 : 0, stealth: stealthW,
      sprint: p.sprinting ? 1 : 0, turnRate: p.turnRate || 0, accel: p.accel || 0 });
    // aim offsets: pitch from the camera, yaw from the gap between body and crosshair
    if (aimingPose || fighting) a.setAim(RP.Cam.pitch + (p.recoilP || 0) * 0.5, M.clamp(M.wrap(RP.Cam.yaw - p.yaw), -0.9, 0.9) * (aimingPose ? 1 : 0.3));
    else if (RP.Cine.on) a.setAim(0, p.gaze || 0);   // (a film says where to look)
    else a.setAim(RP.Cam.pitch * 0.35, M.clamp(M.wrap(RP.Cam.yaw - p.yaw), -1, 1) * 0.35);   // head follows the camera a little
    a.update(dt);
    if (p.cover && p.state === 'cover' && (cb > 0 || p._covOff > 0.002)) coverClear(p, a); else p._covMax = null;
    if (p.trav && (p.state === 'climb' || p.state === 'vault')) gripLedge(p, a);
    if (RP.Cam.fp && !RP.Cam.scoped && !aimingPose && !fighting && !p.melee && !p.reload) fpArms(p, a);
  };
  // How near the wall the body may be drawn in cover (p._covMax, used next frame): the slung gun's box corners and the
  // arms, chest and head (bones, with the flesh round them) stay 2 cm clear of the wall's face, which a ray finds. With
  // the body turned toward the side, one end of a rifle across the back reached 11 cm into the wall, and an arm 7 cm
  var _cc = new T.Vector3(), CLEAR = [['hand_l', 0.05], ['hand_r', 0.05], ['lowerarm_l', 0.05], ['lowerarm_r', 0.05], ['upperarm_l', 0.07], ['upperarm_r', 0.07], ['spine_03', 0.14], ['Head', 0.11]];
  // a shape's outermost points in 26 directions (worked out once per geometry): how far it reaches any way it is turned,
  // near enough, from a handful of points
  function extremes(g) {
    if (g.userData.ext) return g.userData.ext;
    var P = g.attributes.position, best = [], out = [], dx, dy, dz, i, j, v;
    for (dx = -1; dx <= 1; dx++) for (dy = -1; dy <= 1; dy++) for (dz = -1; dz <= 1; dz++) if (dx || dy || dz) best.push([dx, dy, dz, -1e9, -1]);
    for (i = 0; i < P.count; i++) for (j = 0; j < best.length; j++) { v = P.getX(i) * best[j][0] + P.getY(i) * best[j][1] + P.getZ(i) * best[j][2]; if (v > best[j][3]) { best[j][3] = v; best[j][4] = i; } }
    var seen = {};
    for (j = 0; j < best.length; j++) { i = best[j][4]; if (i < 0 || seen[i]) continue; seen[i] = 1; out.push(P.getX(i), P.getY(i), P.getZ(i)); }
    return (g.userData.ext = out);
  }
  function coverClear(p, a) {
    var c = p.cover, n = c.n, hit = W.ray(p.pos.x, p.pos.y + (c.low ? 0.5 : 1.1), p.pos.z, -n.x, 0, -n.z, 1.2);
    if (!hit) { p._covMax = 0; return; }
    var wall = p.pos.x * n.x + p.pos.z * n.z - hit.t, top = c.low ? p.pos.y + c.top : 1e9, min = 1e9, i, d;
    a.root.updateMatrixWorld(true);
    for (i = 0; i < CLEAR.length; i++) {
      var b = a.bones[CLEAR[i][0]]; if (!b) continue;
      b.getWorldPosition(_cc); if (_cc.y > top + CLEAR[i][1]) continue;
      d = _cc.x * n.x + _cc.z * n.z - wall - CLEAR[i][1]; if (d < min) min = d;
    }
    if (a._back) a._back.traverse(function (o) {
      if (!o.isMesh || !o.visible || /^far/.test(o.name)) return;
      var e = extremes(o.geometry);
      for (var k = 0; k < e.length; k += 3) {
        _cc.set(e[k], e[k + 1], e[k + 2]).applyMatrix4(o.matrixWorld);
        if (_cc.y > top) continue;
        d = _cc.x * n.x + _cc.z * n.z - wall; if (d < min) min = d;
      }
    });
    p._covMax = Math.max(0, (p._covOff || 0) + min - 0.02);
  }
  // climbing, mantling and vaulting: the hands grip the obstacle's top edge (arm IK onto two points either side of
  // the middle of the edge, elbows out and back), taking hold as the body reaches it and letting go as it rises past
  var _gT = new T.Vector3(), _gP = new T.Vector3();
  function gripLedge(p, a) {
    var t = p.trav, b = a.bones; if (!t.grip || !b.hand_l || !RP.Chars.ikPole) return;
    var u = Math.min(1, p.st / t.dur), w = t.kind === 'climb' ? seg(u, 0.04, 0.2) * (1 - seg(u, 0.74, 0.9))
      : t.kind === 'climbLow' ? seg(u, 0, 0.16) * (1 - seg(u, 0.5, 0.72)) : seg(u, 0.1, 0.24) * (1 - seg(u, 0.42, 0.56));
    if (w < 0.01) return;
    var fx = t.n.x, fz = t.n.z, sp = t.kind === 'vault' ? 0.17 : 0.22, inset = t.kind === 'vault' ? 0.12 : 0.04;
    for (var i = 0; i < 2; i++) {
      var sd = i ? 'r' : 'l', s = i ? -1 : 1;   // the character's left is (fz, -fx)
      _gT.set(t.grip.x + fz * sp * s + fx * inset, t.grip.y + 0.05, t.grip.z - fx * sp * s + fz * inset);
      b['upperarm_' + sd].getWorldPosition(_gP); _gP.x += fz * s * 0.45 - fx * 0.35; _gP.z += -fx * s * 0.45 - fz * 0.35; _gP.y -= 0.2;
      RP.Chars.ikPole(b['upperarm_' + sd], b['lowerarm_' + sd], b['hand_' + sd], _gT, _gP, w);
    }
    if (a.held) a._handsFar();   // (the gun goes with the hand: it hung in the air where the hand had been)
  }
  // first person: the run and sprint clips pump the hands up to face height, right in front of the eye; keep them
  // below the chest (arm IK onto the same point, lowered) so the view stays clear. Aiming, fighting and reloads are left alone.
  var _fh = new T.Vector3(), _fc = new T.Vector3(), _fp = new T.Vector3(), _ff = new T.Vector3();
  function fpArms(p, a) {
    var b = a.bones; if (!b.hand_l || !RP.Chars.ikPole) return;
    a.chest(_fc); _ff.set(Math.sin(p.yaw), 0, Math.cos(p.yaw));
    var lim = _fc.y - 0.12;
    ['l', 'r'].forEach(function (sd) {
      var hand = b['hand_' + sd]; hand.getWorldPosition(_fh);
      var ahead = (_fh.x - _fc.x) * _ff.x + (_fh.z - _fc.z) * _ff.z;
      if (_fh.y <= lim || ahead < 0.05) return;
      _fh.y = lim - Math.min(0.12, (_fh.y - lim) * 0.5);                      // down, keeping some of the swing
      _fh.addScaledVector(_ff, -Math.min(0.12, ahead * 0.4));               // and a little back toward the body
      b['upperarm_' + sd].getWorldPosition(_fp);
      _fp.add(_ff.clone().multiplyScalar(-0.3)); _fp.y -= 0.4; _fp.x += (sd === 'l' ? 1 : -1) * Math.cos(p.yaw) * 0.25; _fp.z -= (sd === 'l' ? 1 : -1) * Math.sin(p.yaw) * 0.25;
      RP.Chars.ikPole(b['upperarm_' + sd], b['lowerarm_' + sd], hand, _fh, _fp, 1);
    });
  }
})();
