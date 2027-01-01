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
  // moving (metres, seconds): quicker off the mark than Agent 00X's hero, the same weight in the stop
  TU.accel = 11.5; TU.sprintAccel = 7;
  // the controls, or none at all while a scene holds the player (p.locked)
  var NONE = { move: { x: 0, y: 0 }, look: { x: 0, y: 0 }, down: function () { return false; }, pressed: function () { return false; } };
  function In() { var p = RP.G.player; return p && p.locked || RP.Switch && RP.Switch.busy ? NONE : RP.In; }
  // what they carry tells (p.load, kilos): from about 4 kg slower, over 10 no climbing. p.strong: 1, or more for Jonah
  // out of breath, no more than a pistol in hand and nothing else to do for half a second: hands on the knees. Any step, act or scene ends it at once
  function breathless(p, a, dt, free) {
    if (!p.puffed || !free || p.state !== 'move' || p.speed > 0.15 || p.wantSpeed > 0 || p.stealth || p.locked || p.melee || a.held && !a.held.userData.oneHand || a.moves.length || a.fulls.length) { p.stillT = 0; return null; }
    p.stillT = (p.stillT || 0) + dt; if (p.stillT < 0.5) return null;
    a.feel('tired', 1.5); return a.held ? 'breatheGun' : 'breathe';
  }
  function heavy(p) { return Math.max(0, (p.load || 0) / (p.strong || 1) - 4); }
  // a car isn't a crate: its bonnet and boot are lower than its roof, for feet, cover, bullets and the camera (`prof` in
  // world.js). Shares of its length and height, back to front; a type can bring its own (ty.prof); vans and buses stay boxes
  var CARS = { city: [-0.5, 0.72, -0.4, 1, 0.1, 1, 0.26, 0.7, 0.5, 0.6], spider: [-0.5, 0.74, 0.04, 0.76, 0.06, 1, 0.2, 0.76, 0.5, 0.62] }, SALOON = [-0.5, 0.64, -0.34, 0.72, -0.2, 1, 0.08, 1, 0.25, 0.7, 0.5, 0.58];
  function shapeCars() {
    var l = RP.Vehicles.list; for (var i = 0; i < l.length; i++) { var v = l[i], b = v.box, ty = v.ty; if (!b || b.prof !== undefined) continue; b.prof = null; if (ty.water || ty.h > 1.75 && !ty.prof) continue; b.prof = (ty.prof || CARS[v.type] || SALOON).map(function (n, j) { return j & 1 ? n * ty.h : n * ty.len; }); }
  }

  P.create = function (spot, loadout) {
    var who = RP.Switch ? RP.Switch.next() : 'mara', a = RP.Chars.spawn(who); a.isPlayer = true; if (RP.Locker) RP.Locker.person(a);
    RP.R.scene.add(a.root);
    var p = {
      actor: a, who: who, team: 'player', alive: true, radius: TU.radius, height: 1.8,
      pos: new T.Vector3(spot.x, spot.y, spot.z), vel: new T.Vector3(), yaw: spot.yaw || 0, onGround: true, gy: spot.y, gmat: 'stone',
      state: 'move', st: 0, stealth: false, sprinting: false, stamina: 1, speed: 0, turnRate: 0, accel: 0, lastSpeed: 0,
      hp: TU.maxHealth, armour: 0, lastHit: -99, inv: {}, cur: 'fists', prevW: 'fists', throwId: 'coin',
      aiming: false, aimW: 0, fireCd: 0, recoilP: 0, recoilY: 0, bloom: 0, hipT: 0, reload: null, swap: null,
      melee: null, combo: 0, comboT: 0, guardT: 0, dodgeCd: 0, rollCd: 0, counterT: 0,
      cover: null, fallStart: spot.y, noise: 0, vis: 1, lock: null, takedown: null, kills: 0, shots: 0, hits: 0, wheelOpen: false
    };
    // loadout: {id: rounds in reserve} (mag fills first)
    Object.keys(loadout || {}).forEach(function (id) { giveWeapon(p, id, loadout[id]); });
    giveWeapon(p, 'fists', 0); if (!p.inv.coin) giveWeapon(p, 'coin', 6);
    p.takeDamage = function (amt, info) { takeDamage(p, amt, info); };
    p.suppress = function (k) { p.suppressT = Math.max(p.suppressT || 0, k); };
    a.root.position.copy(p.pos); a.root.rotation.y = p.yaw;
    RP.G.player = p; RP.G.ents.push(p);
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
  function bestWeapon(p) { var pref = ['tern', 'vespa', 'corsa', 'hush', 'knife', 'fists']; for (var i = 0; i < pref.length; i++) if (p.inv[pref[i]]) return pref[i]; return 'fists'; }
  function def(p) { var e = p.inv[p.cur]; return e && e.mods ? WP.eff(p.cur, e.mods) : WP.DEFS[p.cur]; }
  P.def = def;
  // nothing left in it and nothing to put in it; and the gun to go to then: the last one held if it has rounds, or the first of these that has. Somebody
  // working with a quiet gun gets another quiet one, or none: never a loud one unasked, unless they are being shot at already. Fists if there is none
  var NEXT = ['corsa', 'wren', 'vespa', 'tern', 'gale', 'breaker', 'bastion', 'twinbore', 'hush', 'longreach'];
  function spent(p, id) { var d = WP.DEFS[id], e = p.inv[id]; return !!(e && d.mag && d.cat !== 'throw' && e.mag <= 0 && e.reserve <= 0); }
  function loaded(p) {
    var hush = def(p).suppressed && !RP.G.guards.some(function (g) { return g.alive && !g.out && g.state === 'combat'; });
    return [p.prevW].concat(NEXT).filter(function (id) { var e = p.inv[id]; return id !== p.cur && NEXT.indexOf(id) >= 0 && e && !spent(p, id) && (!hush || (e.mods ? WP.eff(id, e.mods) : WP.DEFS[id]).suppressed); })[0] || (hush ? null : 'fists');
  }

  // ------------------------------------------------------------------ equip / holster
  function equip(p, id, instant) {
    if (!p.inv[id] || WP.DEFS[id].cat === 'throw') return;
    if (id === p.cur && !instant) return;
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
  function setHeld(p, id) {
    p.cur = id;
    var m = id === 'fists' ? null : WP.dress(WP.model(id), p.inv[id] && p.inv[id].mods);
    if (RP.Locker) RP.Locker.gun(id, m);
    p.actor.hold(m); p.model = m;
    RP.emit('weapon', p);
  }
  P.equip = equip;
  // another body for the same player (js/switch.js); gives back the one they had
  P.body = function (p, who) {
    var old = p.actor, a = RP.Chars.spawn(who); a.isPlayer = true; if (RP.Locker) RP.Locker.person(a); old.hold(null); old.setBack(null); old.root.visible = true; if (old.bones.Head) old.bones.Head.scale.setScalar(1); old.strikeAt = null;
    p.model = null; p.reload = p.swap = p.melee = p.takedown = p.lock = null; p.cover = null; p.aiming = false; p.stealth = false; p.sprinting = false; p.puffed = false; p.speed = 0; p.lunge = 0; if (!p.vehicle) setState(p, 'move');
    RP.R.scene.add(a.root); a.root.position.copy(p.pos); a.root.rotation.y = p.yaw; p.actor = a; if (p.vehicle) a.playFull('sitIdle', { fade: 0, loop: true, hold: true }); return old;
  };
  // put down somewhere else (Game.go: a ride by phone, the other lead, a jump in the story): nothing of the old place holds on. Cover, a ladder or a vault would pull them straight back
  P.loose = function (p) {
    p.cover = p.stepOut = p.lad = p.lock = p.melee = p.takedown = null; p.aiming = p.sprinting = false; p.lunge = 0; if (!p.alive || p.vehicle || /^(move|dead|ragdoll|getup)$/.test(p.state)) return;
    if (p.actor) p.actor.stopFull(0); setState(p, 'move');
  };
  P.refit = function (p) { if (p.cur !== 'fists') setHeld(p, p.cur); };

  // ------------------------------------------------------------------ helpers
  function camYaw() { return RP.Cam.yaw; }
  function fwdOf(y, out) { return (out || new T.Vector3()).set(Math.sin(y), 0, Math.cos(y)); }
  var _v = new T.Vector3(), _v2 = new T.Vector3(), _g = {};
  function wishDir(out) {
    var I = In(), cy = camYaw(), fx = Math.sin(cy), fz = Math.cos(cy), rx = -Math.cos(cy), rz = Math.sin(cy);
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
    // the city's own ledges (a quay seen from the water, the edge of a sunken yard) are steps in the ground, not boxes
    for (var s = 0.1, far = best ? best.dist : reach; s < far; s += 0.1) {
      var gx = p.pos.x + dir.x * s, gz = p.pos.z + dir.z * s, gh = W.terrainH(gx, gz) - p.pos.y; if (gh <= TU.stepUp) continue;
      // which way it faces: away from the higher ground round that point
      var ax = 0, az = 0; for (var a = 0; a < 16; a++) { var ca = Math.cos(a * Math.PI / 8), sa = Math.sin(a * Math.PI / 8); if (W.terrainH(gx + ca * 0.9, gz + sa * 0.9) - p.pos.y > TU.stepUp) { ax -= ca; az -= sa; } }
      var al = Math.hypot(ax, az); if (al < 0.5) { ax = -dir.x; az = -dir.z; al = 1; }
      // (the drawn wall runs smoothly in front of the ground's half-metre steps: count it from there, so nobody hangs inside it)
      return { box: null, top: W.terrainH(gx + dir.x * 0.3, gz + dir.z * 0.3) - p.pos.y, dist: s - 0.4, nx: ax / al, nz: az / al };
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
    shapeCars();
    var I = In();
    if (!p.alive) { stepDead(p, dt); return; }
    p.st += dt;
    p.fireCd = Math.max(-0.5, p.fireCd - dt); p.dodgeCd = Math.max(0, p.dodgeCd - dt); p.rollCd = Math.max(0, p.rollCd - dt);
    p.counterT = Math.max(0, p.counterT - dt); p.comboT = Math.max(0, p.comboT - dt); p.guardT = Math.max(0, p.guardT - dt);
    p.suppressT = Math.max(0, (p.suppressT || 0) - dt * 0.8);
    // sprintNew: a sprint asked for since the last reload began; holding on to an older one is not asking again (nor is a thumb trembling on the ring's edge)
    if (I.down('sprint')) { if (I.pressed('sprint') && (I.lastDevice !== 'touch' || p.sprintOff > 0.25)) p.sprintNew = true; p.sprintOff = 0; } else { p.sprintNew = false; p.sprintOff = Math.min(9, (p.sprintOff == null ? 9 : p.sprintOff) + dt); }
    var d = def(p), busy = p.state !== 'move' && p.state !== 'cover' && p.state !== 'air';
    // ---- toggles
    if (I.pressed('stealth') && (p.state === 'move' || p.state === 'cover')) { p.stealth = !p.stealth; RP.emit('stealth', p.stealth); }
    if (I.pressed('prev') && !busy) equip(p, !p.inv[p.prevW] ? 'fists' : spent(p, p.prevW) ? loaded(p) || 'fists' : p.prevW);   // (never back to an empty gun)
    // ---- aim (hold); assisted lock-on handled in camera/aim
    var wantAim = I.down('aim') && !p.wheelOpen && p.state !== 'roll' && p.state !== 'vault' && p.state !== 'climb' && p.state !== 'ladder' && p.state !== 'ragdoll' && p.state !== 'getup' && p.state !== 'takedown' && !p.swap;
    if (d.melee) wantAim = wantAim && p.state === 'move';
    p.aiming = wantAim;
    p.aimW = M.approach(p.aimW, p.aiming ? 1 : 0, 1 / Math.max(0.08, d.aimTime || 0.15), dt);
    // ---- weapon switching (holster -> draw)
    if (p.swap) {
      p.swap.t += dt;
      if (p.swap.t >= p.swap.out && !p.swap.drawn) { p.swap.drawn = true; setHeld(p, p.swap.to); p.actor.move(stowMove(p.swap.to, true)); }
      if (p.swap.t >= p.swap.out + p.swap.inn) p.swap = null;
    }
    // ---- states
    switch (p.state) {
      case 'move': stepMove(p, dt); break;
      case 'air': stepAir(p, dt); break;
      case 'vault': case 'climb': stepTraverse(p, dt); break;
      case 'roll': case 'dodge': stepRoll(p, dt); break;
      case 'cover': stepCover(p, dt); break;
      case 'takedown': stepTakedown(p, dt); break;
      case 'ragdoll': stepRagdoll(p, dt); break;
      case 'drive': RP.Vehicles.stepDriver(p, dt); break;
      case 'swim': stepSwim(p, dt); break;
      case 'ladder': RP.Escape.step(p, dt); break;
      case 'getup': if (p.st > 0.95) setState(p, 'move'); groundSnap(p, dt); break;
    }
    // ---- weapons, melee, throwing (any state that allows the upper body)
    var upperFree = p.state === 'move' || p.state === 'cover' || (p.state === 'air' && !d.melee) || (p.state === 'drive' && !d.melee);
    if (upperFree && !p.wheelOpen) { stepWeapon(p, dt); stepThrow(p, dt); }
    if (p.melee) stepMelee(p, dt);
    stepHands(p, dt);
    // ---- health regen, stamina, noise, visibility
    if (RP.G.time - p.lastHit > TU.regenDelay && p.hp < TU.maxHealth * TU.regenTo) p.hp = Math.min(TU.maxHealth * TU.regenTo, p.hp + TU.regenRate * dt);
    p.recoilP = M.approach(p.recoilP, 0, (d.recover || 15) * D2R * (p.fireHeld ? 0.25 : 1), dt);
    p.recoilY = M.approach(p.recoilY, 0, (d.recover || 15) * D2R, dt);
    // (a gun that fires once a pull gets three quarters of it back by its next round, so a slow heavy one isn't thrown wider with every careful shot)
    var bd = def(p); p.bloom = M.approach(p.bloom, 0, bd.recoil && !bd.auto ? Math.max(3, bd.recoil[0] * 0.5 * bd.rpm / 60 * 0.75) : 3, dt);
    p.hipT = Math.max(0, p.hipT - dt);
    var sp = p.speed;
    p.noise = p.stealth ? (sp > 0.3 ? TU.noiseStealth : 0) : sp > 5 ? TU.noiseSprint : sp > 2.5 ? TU.noiseJog : sp > 0.4 ? TU.noiseWalk : 0; p.noise *= p.quiet || 1;
    footsteps(p, dt);
    p.vis = (p.stealth ? 0.55 : 1) * (RP.G.night ? 0.7 : 1) * (p.state === 'cover' && !p.aiming ? 0.6 : 1);
    // interact (objectives, weapon swaps), drop the weapon in hand
    if (I.pressed('interact')) RP.emit('interact', p);
    // (a pad and a phone have one button for both: a thing on the ground or something to use there comes first, as the prompt does)
    if ((I.pressed('enter') || I.pressed('interact') && I.lastDevice !== 'kbm' && !RP.Items.near && !(RP.Use && RP.Use.best)) && p.state === 'move' && !p.swap) RP.Vehicles.interact(p);
    if (I.pressed('drop') && p.state === 'move' && !p.swap && !p.reload) RP.Items.playerDrop(p);
  };

  function setState(p, s) { p.state = s; p.st = 0; p.leap = false; p.dash = null; }
  // what the street hears of it (traffic, people, patrol): at most twice a second for each kind
  var crimeT = {};
  function crime(p, kind, victim, loud) {
    var t = RP.G.time; if (t >= (crimeT[kind] || 0) - 0.5 && t < (crimeT[kind] || 0)) return; crimeT[kind] = t + 0.5;
    RP.emit('crime', { kind: kind, pos: p.pos.clone(), by: p, victim: victim || null, loud: loud });
  }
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
    var g = W.ground(p.pos.x, p.pos.z, p.pos.y + 0.05, TU.stepUp + 0.05, _g);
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
  // how fast a stick pushed so far goes: a slow walk at a touch, a walk at half way, a jog at the edge, smoothly (keys are the edge, or the walk key)
  function pace(mag, slow, fast) { if (mag <= 0.02) return 0; return RP.In.down('walk') ? slow : mag < 0.5 ? slow * (0.5 + mag) : slow + (fast - slow) * (mag - 0.5) * 2; }
  function stepMove(p, dt) {
    var I = In(), d = def(p), wish = wishDir(_v), mag = Math.min(1, wish.length());
    if (mag > 0.01) wish.divideScalar(Math.max(mag, 1e-3));
    if (p.dash) { if (dash(p, wish, mag, dt)) { if (p.state !== 'move') return; mag = 1; } }
    var strafe = p.aiming || p.hipT > 0 || (d.melee && p.guardT > 0 && p.lockT);
    // sprint: stamina, not while aiming or reloading heavy, not in stealth (stealth + sprint = stealth jog)
    // (sprinting and reloading use the same hands: whichever was asked for last goes first. A reload begun during a sprint slows it to a jog)
    var wantSprint = (p.dash || I.down('sprint')) && mag > 0.3 && !p.aiming && p.stamina > 0.02 && !p.melee;
    if (wantSprint && !p.stealth && p.reload && p.sprintNew) stopReload(p);
    p.sprinting = wantSprint && !p.stealth && !p.reload;
    if (p.sprinting) p.stamina = Math.max(0, p.stamina - dt / TU.stamina * (1 + heavy(p) * 0.1));
    else p.stamina = Math.min(1, p.stamina + dt / TU.stamina * TU.staminaRegen);
    // run until there is little breath left, and they need a moment: standing still they bend over, hands on the knees (breathless)
    if (p.sprinting && p.stamina < 0.35) p.puffed = true; else if (p.stamina > 0.75) p.puffed = false;
    var target;
    if (p.stealth) { target = wantSprint ? TU.stealthJog : TU.stealthWalk; target = pace(mag, target * 0.7, target); }
    else if (p.aiming) target = pace(mag, TU.aimWalk, TU.aimJog);
    else if (p.sprinting) target = TU.sprint * Math.max(0.8, mag);
    else target = pace(mag, TU.walk, TU.jog);
    if (p.esc) target = Math.min(target, 2.6);   // the stairs of a fire escape are steep and as wide as you are
    target *= (d.weight || 1) / (1 + heavy(p) * 0.028);
    if (p.grade > 0.7) target *= M.clamp(1.35 - p.grade * 0.5, 0.55, 1);   // a steep climb (cliff steps, a scramble up a bank) is slower
    if (p.melee && p.melee.def && !p.melee.def.push) target *= 0.35;
    if (p.reload && p.reload.heavy) target = Math.min(target, TU.walk);
    // facing
    var face = p.yaw, turnR = TU.turnRate;
    if (strafe) { face = camYaw(); turnR = 14; }
    else if (mag > 0.05) {
      face = Math.atan2(wish.x, wish.z);
      if (p.sprinting) turnR = TU.sprintTurnRate;
      if (p.esc) turnR = 14; else if (p.speed < 0.6) turnR = 7;   // turning from standing: a quick step round
      // sharp turn at a sprint: momentum, lose speed
      if (p.sprinting && Math.abs(M.wrap(face - p.yaw)) > 1.75 && p.speed > 5) { p.speed *= TU.sharpTurnSlow; p.actor.move('stumble', { w: 0.35 }); }
    }
    var prevYaw = p.yaw;
    p.yaw = M.approachAngle(p.yaw, face, turnR, dt);
    p.turnRate = M.wrap(p.yaw - prevYaw) / dt;
    // speed with weight: accelerate and stop over a short distance
    p.wantSpeed = target;
    var acc = target > p.speed ? (p.sprinting ? TU.sprintAccel : TU.accel) : (p.speed > TU.jog + 0.5 ? TU.sprintDecel : TU.decel);
    var prevSpeed = p.speed;
    p.speed = M.approach(p.speed, target, acc, dt);
    p.accel = (p.speed - prevSpeed) / dt;
    // move direction: forward when free, the wish direction when strafing
    // (on a fire escape as well: there is no room there to walk a curve while turning)
    var dir = (strafe || p.esc) && mag > 0.05 ? wish : fwdOf(p.yaw, _v2);
    if (strafe && mag <= 0.05) dir = p.lastDir || fwdOf(p.yaw, _v2);
    p.lastDir = (p.lastDir || new T.Vector3()).copy(dir);
    p.moveDir = Math.atan2(dir.x, dir.z) - p.yaw;
    var ox = p.pos.x, oz = p.pos.z;
    W.move(p.pos, dir.x * p.speed * dt, dir.z * p.speed * dt, p.radius, 1.7);
    bodyBlock(p);
    // walking into a wall: slow down (no running on the spot)
    var moved = Math.hypot(p.pos.x - ox, p.pos.z - oz) / dt;
    if (moved < p.speed * 0.3 && p.speed > 1) p.speed = Math.max(moved, p.speed * 0.6);
    p.vel.set((p.pos.x - ox) / dt, 0, (p.pos.z - oz) / dt);
    groundSnap(p, dt);
    // how steeply the ground rises just ahead (rise over run), smoothed so a kerb doesn't count
    p.grade = M.damp(p.grade || 0, mag > 0.05 ? (W.ground(p.pos.x + p.lastDir.x * 0.3, p.pos.z + p.lastDir.z * 0.3, p.pos.y + 0.05, TU.stepUp + 0.05).y - p.pos.y) / 0.3 : 0, 8, dt);
    // Space: roll (aiming + direction), dodge (fist fight), vault / climb / jump
    if (I.pressed('jump')) {
      if (p.aiming && mag > 0.3 && p.rollCd <= 0 && !d.melee) startRoll(p, wish);
      else if ((d.melee) && (p.guardT > 0 || p.aiming) && p.dodgeCd <= 0) startDodge(p, mag > 0.3 ? wish : fwdOf(p.yaw + Math.PI));
      else traverseOrJump(p, mag > 0.2 ? wish : fwdOf(p.yaw));
    }
    // stepped out of tall cover to aim: letting go, still beside it, is a step back in
    if (p.stepOut) { if (Math.hypot(p.pos.x - p.stepOut.x, p.pos.z - p.stepOut.z) > 1) p.stepOut = null; else if (!p.aiming) { p.stepOut = null; if (mag < 0.2) tryCover(p); } }
    // Q: cover
    if (I.pressed('cover')) { p.stepOut = null; if (p.dash) p.dash = null; else tryCover(p); }
  }

  // ---- jump / vault / climb decision
  function traverseOrJump(p, dir) {
    if (RP.Escape && RP.Escape.grab(p, In().move.x || In().move.y ? dir : null)) return;   // a ladder in reach
    if (leap(p, dir)) return;
    // reach further the faster you're going (running at a wall and pressing jump a stride away still vaults it)
    if (tryTraverse(p, dir, 0.95 + M.clamp(p.speed, 0, 6) * 0.22, p.state === 'swim' ? OUT : heavy(p) > 6 ? 0.95 : TU.climbMax)) return;
    // a plain jump, keeping momentum
    setState(p, 'air'); p.fallStart = p.pos.y;
    var f = fwdOf(p.yaw);
    p.vel.set(p.vel.x, TU.jumpV, p.vel.z);
    if (p.speed < 0.5) p.vel.set(0, TU.jumpV, 0);
    p.actor.move(p.speed < 1.2 ? 'jumpUp' : 'jump');
    RP.Audio.step(p.gmat, p.pos, 1.5);
  }
  // Running at the edge of a roof: over the parapet and across to the next one, if it is in reach. The jump is as strong as the gap needs
  // (up to 8.3 m/s, a sprint and a push), and lands past the parapet over there. False: too far, too high, or no edge
  var LG = 15;
  function leap(p, dir) {
    if (p.speed < 3.8 || p.pos.y < 4 || heavy(p) > 8) return false;
    var y = p.pos.y, edge = 0, wall = 0, near = 0, land = 0, far = -1e9, s, h, at = function (d) { return W.ground(p.pos.x + dir.x * d, p.pos.z + dir.z * d, y + 1.4, 0).y - y; };
    for (s = 0.2; s < 2.8; s += 0.1) { h = at(s); if (h < -2.2) { edge = s; break; } if (h > 0.4 && !near) near = s; wall = Math.max(wall, h); } if (!edge || wall > 1.3) return false;
    for (s = edge + 0.1; s < edge + 7; s += 0.1) { h = at(s); if (h > -7) { land = s; break; } } if (!land) return false;
    for (s = land; s < land + 0.8; s += 0.1) far = Math.max(far, at(s)); if (far > 1.3 || W.blocked(p.pos.x + dir.x * (land + 0.6), y + far + 0.05, p.pos.z + dir.z * (land + 0.6), 0.28, 1.5)) return false;
    var up = Math.max(wall, far, 0.2) + 0.3, v, vy, D = land + 0.5; for (; up < 2.1; up += 0.1) { vy = Math.sqrt(2 * LG * up); v = D / (vy / LG + Math.sqrt(2 * (up - far) / LG)); if (v > 8.3) continue; var t = Math.max(0, near - 0.3) / v; if (!near || vy * t - LG * t * t / 2 > wall - 0.55) break; } if (up >= 2.1) return false;
    v = Math.max(v, 3.5); setState(p, 'air'); p.fallStart = y - 0.6; p.leap = true; p.vel.set(dir.x * v, vy, dir.z * v); p.yaw = Math.atan2(dir.x, dir.z); p.actor.move('jump'); RP.Audio.step(p.gmat, p.pos, 1.8); return true;
  }
  function deep(q, n, y) { for (var k = -1; k < 2; k++) if (W.ground(q.x - n.z * k * 0.22, q.z + n.x * k * 0.22, y + 4.6, 0.1).y < y) return true; return false; }
  // vault over or climb onto what is in front, if it is in reach and there's room: true if it started
  function tryTraverse(p, dir, reach, maxTop) {
    var ob = probeAhead(p, dir, reach);
    if (ob && ob.top <= maxTop) {
      // where would we end up?
      var n = new T.Vector3(-ob.nx, 0, -ob.nz);   // into the obstacle
      var topY = p.pos.y + ob.top;
      // depth of the obstacle along the move: vault over if there's floor within ~1.6 m on the other side at a lower level
      // (a car's bonnet is deeper: as far as it takes, up to 2.1 m)
      var dep = 1.4; if (ob.box && ob.box.kind === 'car') { dep = 0.4; while (dep < 2.3 && W.ground(p.pos.x + n.x * (ob.dist + dep), p.pos.z + n.z * (ob.dist + dep), topY + 0.3, 0.1).y > topY - 0.35) dep += 0.15; dep += 0.35; }
      var over = p.pos.clone().addScaledVector(n, ob.dist + dep);
      var gOver = W.ground(over.x, over.z, topY + 0.1, 0.1);
      var onTop = p.pos.clone().addScaledVector(n, ob.dist + 0.45);
      // nothing below on the far side (the edge of a roof): onto it, not over it
      // (or right behind it or beside where he would stand, with another wall further on: a narrow shaft)
      if ((gOver.y < topY - 4.5 || deep(onTop, n, topY - 4.5)) && p.pos.y > 4 && !p.esc) { onTop.addScaledVector(n, -0.33); if (W.ground(onTop.x, onTop.z, topY + 0.1, 0).y < topY - 0.2) return false; }
      else if (ob.top <= TU.vaultMax && gOver.y < topY - 0.3 && !W.blocked(over.x, gOver.y, over.z, 0.3, 1.6)) {
        startTraverse(p, 'vault', n, over, gOver.y, 1 + Math.max(0, dep - 1.4) * 0.2, topY, ob.dist); return true;
      }
      // out of the water, and a railing stands right at the quay's edge: over that too, if there is floor to stand on behind it
      if (p.state === 'swim') for (var far = 0; far < 3 && W.blocked(onTop.x, topY, onTop.z, 0.28, 1.6) && !W.blocked(onTop.x, topY + 1.35, onTop.z, 0.2, 0.4); far++) onTop.addScaledVector(n, 0.35);
      if (p.state === 'swim' && far && Math.abs(W.ground(onTop.x, onTop.z, topY + 0.2, 0.1).y - topY) > 0.3) return false;
      if (!W.blocked(onTop.x, topY, onTop.z, 0.28, 1.6)) { startTraverse(p, ob.top <= TU.vaultMax ? 'climbLow' : 'climb', n, onTop, topY, ob.top <= TU.vaultMax ? 0.6 : 0.95, null, ob.dist); return true; }
    }
    return false;
  }
  // kind: 'vault' (over and down the far side), 'climbLow' (a mantle onto a low top), 'climb' (a ledge up to 2.35 m);
  // face is how far ahead the obstacle's side is, so the hands can grip its top edge (gripLedge)
  function startTraverse(p, kind, n, to, toY, dur, overY, face) {
    setState(p, kind === 'vault' ? 'vault' : 'climb');
    var f = face == null ? 0.5 : face, edgeY = kind === 'vault' ? overY : toY, H = toY - p.pos.y;
    if (kind === 'climb') dur = M.clamp(0.8 + H * 0.12, 0.9, 1.1) * (H > 2.5 ? 1.35 : 1) / (p.nimble || 1);   // a higher ledge takes a little longer to get up
    // a vault's root peaks just under a metre below the top: the clip tucks the feet up about that far, so they clear it
    p.trav = { out: H > 2.5, kind: kind, from: p.pos.clone(), to: new T.Vector3(to.x, toY, to.z), dur: dur, top: Math.max(p.pos.y, toY, overY == null ? -1e9 : overY - 0.9),
      n: new T.Vector3(n.x, 0, n.z).normalize(), face: f, grip: new T.Vector3(p.pos.x + n.x * f, edgeY, p.pos.z + n.z * f) };
    p.yaw = Math.atan2(n.x, n.z);
    if (kind === 'vault') { p.actor.playFull('vault', { fade: 0.08, speed: 1.1 / dur }); p.actor.move('vaultLean', { speed: 1 / dur }); }
    else p.actor.move(kind === 'climb' ? 'climb' : 'mantle', { speed: (kind === 'climb' ? 0.95 : 0.6) / dur });
    p.reload = null;
    RP.Audio.step('stone', p.pos, 1.4); RP.Audio.mech('holster', p.pos);
  }
  P.traverse = startTraverse;
  function seg(u, a, b) { return M.smooth(M.clamp((u - a) / (b - a), 0, 1)); }
  function stepTraverse(p, dt) {
    var t = p.trav, u = Math.min(1, p.st / t.dur);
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
        var dA = f < 0.32 && t.out ? f - 0.32 : Math.max(0, f - 0.32), dC = Math.max(dA, f - 0.05);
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
      p.pos.copy(t.to); setState(p, 'move'); p.speed = t.kind === 'vault' ? 2.5 : 0;
      if (p.swimHeld) { if (p.inv[p.swimHeld]) equip(p, p.swimHeld); p.swimHeld = null; }   // (out of the water: the gun again)
      RP.Audio.step(p.gmat, p.pos, 1.2);
    }
  }

  // ---- swimming: the head above water, slow, no weapons; out again where it is shallow enough to stand
  var OUT = 3.7, SWIM_DEPTH = 1.3, SWIM_Y = 1.32;   // water deeper than this is swum; the feet hang this far below the surface
  function startSwim(p) {
    setState(p, 'swim'); p.cover = null; p.reload = null; p.melee = null; p.aiming = false; p.sprinting = false; p.stealth = false;
    p.vel.y = 0; p.speed = Math.min(p.speed, 2);
    if (p.cur !== 'fists') { p.swimHeld = p.cur; equip(p, 'fists', true); }
    RP.FX.splash(p.pos.x, W.water, p.pos.z, 1.2); RP.Audio.impact('water', p.pos, 1);
  }
  P.startSwim = startSwim;
  function stepSwim(p, dt) {
    if (RP.Shore && RP.Shore.swim(p, dt)) return;     // the current, and the launch that brings you back (shore.js)
    var I = In(), wish = wishDir(_v), mag = Math.min(1, wish.length());
    if (mag > 0.01) wish.divideScalar(Math.max(mag, 1e-3));
    var target = (I.down('sprint') ? 2.7 : 1.7) * mag;
    p.speed = M.approach(p.speed, target, 2.2, dt);
    if (mag > 0.05) p.yaw = M.approachAngle(p.yaw, Math.atan2(wish.x, wish.z), 3.5, dt);
    var dir = fwdOf(p.yaw, _v2), ox = p.pos.x, oz = p.pos.z;
    W.move(p.pos, dir.x * p.speed * dt, dir.z * p.speed * dt, p.radius, 1.2, 0.1);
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
    // swimming on against it does the same after a moment: nobody pushes at a quay for any other reason
    p._outT = mag > 0.5 && Math.hypot(p.vel.x, p.vel.z) < p.speed * 0.5 ? (p._outT || 0) + dt : 0;
    if (I.pressed('jump') || p._outT > 0.3) { p._outT = 0; if (tryTraverse(p, mag > 0.2 ? wish : fwdOf(p.yaw), 1.1, OUT)) { RP.FX.splash(p.pos.x, W.water, p.pos.z, 1); RP.Audio.impact('water', p.pos, 0.8); return; } }
    // get into a boat alongside
    if (I.pressed('enter') || I.pressed('interact')) { var bt = RP.Vehicles.near(p); if (bt) { p.state = 'move'; p.st = 1; if (!RP.Vehicles.enter(p, bt)) setState(p, 'swim'); } }
  }

  // ---- in the air: gravity, keep momentum, land by height
  function stepAir(p, dt) {
    p.vel.y -= (p.leap ? LG : TU.gravity) * dt;
    var I = In(), wish = wishDir(_v);
    // a little air control
    p.vel.x += wish.x * 2.5 * dt; p.vel.z += wish.z * 2.5 * dt;
    var ox = p.pos.x, oz = p.pos.z;
    W.move(p.pos, p.vel.x * dt, p.vel.z * dt, p.radius, 1.7, p.leap ? 0.6 : 0.1);
    if (Math.abs(p.pos.x - ox - p.vel.x * dt) > 0.001) p.vel.x *= 0.3;
    if (Math.abs(p.pos.z - oz - p.vel.z * dt) > 0.001) p.vel.z *= 0.3;
    p.pos.y += p.vel.y * dt;
    if (p.vel.y < -4 && RP.Escape) RP.Escape.cloth(p, p.pos.y - p.vel.y * dt);   // an awning takes the fall
    p.fallStart = Math.max(p.fallStart, p.pos.y);
    // jumped into a low wall while pushing toward it: go over it (a mantle), as on the ground
    if (p.st > 0.06 && !(p.leap && p.vel.y > 0) && wish.lengthSq() > 0.09 && p.pos.y - p.fallStart > -0.6 && tryTraverse(p, fwdOf(p.yaw), 0.9, TU.vaultMax + 0.25)) { p.actor.endMove(/^jump/); return; }
    // grab a ledge in front while falling or near the top of a jump
    if (I.down('jump') && p.vel.y < 2 && p.st > 0.12) {
      var ob = probeAhead(p, fwdOf(p.yaw), 0.6);
      if (ob && ob.top > 0.4 && ob.top < 1.9) { var n = new T.Vector3(-ob.nx, 0, -ob.nz), to = p.pos.clone().addScaledVector(n, ob.dist + 0.45); if (!W.blocked(to.x, p.pos.y + ob.top, to.z, 0.28, 1.6)) { p.actor.endMove(/^jump/); startTraverse(p, 'climb', n, to, p.pos.y + ob.top, 0.8, null, ob.dist); return; } }
    }
    var g = W.ground(p.pos.x, p.pos.z, p.pos.y + 0.3, 0.3, _g);
    if (g.y < W.water - SWIM_DEPTH && p.pos.y <= W.water - SWIM_Y && p.vel.y <= 0) { RP.FX.splash(p.pos.x, W.water, p.pos.z, 1.5); RP.Audio.impact('water', p.pos, 1.5); startSwim(p); return; }
    if (p.pos.y <= g.y && p.vel.y <= 0) {
      p.pos.y = g.y; var h = p.fallStart - g.y;
      p.actor.endMove(/^jump/);
      p.speed = Math.hypot(p.vel.x, p.vel.z) * 0.7; p.vel.set(0, 0, 0);
      if (g.water) { RP.FX.splash(p.pos.x, W.water, p.pos.z, 1.5); RP.Audio.impact('water', p.pos, 1.5); }
      if (g.y < W.water - SWIM_DEPTH) { startSwim(p); return; }   // into deep water: no landing, no fall damage
      if (h > TU.fallLethal) { takeDamage(p, 999, { fall: true }); return; }
      if (h > TU.fallRagdoll) { takeDamage(p, (h - TU.fallRagdoll) * 9 + 15, { fall: true }); startRagdoll(p, new T.Vector3(0, -2, 0)); return; }
      if (h > TU.fallStagger) { p.actor.move('hardLand'); setState(p, 'getup'); p.st = 0.35; takeDamage(p, (h - TU.fallStagger) * 4, { fall: true }); RP.Audio.thud(p.pos, 1); RP.Cam.shake(0.4); return; }
      RP.Cam.bump(M.clamp(h * 0.07, 0, 0.2));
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
    RP.Audio.mech('swing', p.pos);
  }
  function startDodge(p, dir) {
    setState(p, 'dodge'); p.rollDir = dir.clone().normalize(); p.dodgeCd = TU.dodgeCooldown + TU.dodgeTime;
    p.counterT = TU.dodgeTime + 0.25;   // an attack that misses during the dodge opens a counter
    p.actor.move('dodge', { speed: 0.42 / TU.dodgeTime });
  }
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
  // whoever is after you, the nearest
  function foeOf(p) {
    var foe = null, fd = 45; RP.G.guards.forEach(function (g) { if (!g.alive || g.ko || g.mate || g.state !== 'combat') return; var d = Math.hypot(g.pos.x - p.pos.x, g.pos.z - p.pos.z); if (d < fd) { fd = d; foe = g; } });
    return foe;
  }
  // Nothing in arm's reach: run to the nearest spot that shields you from whoever is after you (nobody: the way you look or push the stick).
  // Pushing the stick another way, aiming or Q again lets go of it
  var DASH = 15, _dc = [];
  function runToCover(p) {
    var L = W.coverNear(p.pos.x, p.pos.z, DASH, _dc), foe = foeOf(p), w = wishDir(new T.Vector3()), look = w.length() > 0.3 ? Math.atan2(w.x, w.z) : camYaw(), list = [], i;
    for (i = 0; i < L.length; i++) {
      var c = L[i], dx = c.x - p.pos.x, dz = c.z - p.pos.z, d = Math.hypot(dx, dz), off = Math.abs(M.wrap(Math.atan2(dx, dz) - look)); if (c.taken || Math.abs(c.y - p.pos.y) > 1) continue;
      if (foe) { var fx = foe.pos.x - c.x, fz = foe.pos.z - c.z, fl = Math.hypot(fx, fz); if (fl < 4 || (fx * c.dx + fz * c.dz) / fl < 0.5 || W.los(foe.pos.x, foe.pos.y + 1.5, foe.pos.z, c.x, c.y + 0.6, c.z)) continue; }
      else if (off > 1.7) continue;
      list.push([d + off * (w.length() > 0.3 ? 3 : 1.2), c]);
    }
    list.sort(function (a, b) { return a[0] - b[0]; });
    for (i = 0; i < Math.min(4, list.length); i++) { c = list[i][1]; var P = W.path(p.pos.x, p.pos.z, c.x, c.z, 900, p.pos.y); if (!P || !P.length) continue; var len = 0, x = p.pos.x, z = p.pos.z; P.forEach(function (q) { len += Math.hypot(q.x - x, q.z - z); x = q.x; z = q.z; }); if (len > DASH * 1.4 || Math.hypot(x - c.x, z - c.z) > 1.6) continue; p.dash = { c: c, P: P, i: 0, t: 0, max: len / 3 + 1.2 }; return true; }
    return false;
  }
  // one step of that run: turns the wish; false once it's over
  function dash(p, wish, mag, dt) {
    var D = p.dash, dx = D.c.x - p.pos.x, dz = D.c.z - p.pos.z, l; D.t += dt;
    if (Math.hypot(dx, dz) < 0.9) { p.dash = null; tryCover(p, D.c.box); return p.state !== 'move'; }
    var last = D.i >= D.P.length - 1 || Math.hypot(dx, dz) < 1.6, q = last ? D.c : D.P[D.i]; dx = q.x - p.pos.x; dz = q.z - p.pos.z; l = Math.hypot(dx, dz); if (!last && l < 0.7) D.i++;
    if (D.t > D.max || p.aiming || D.t > 0.3 && mag > 0.3 && (wish.x * dx + wish.z * dz) / (l || 1) < 0.3) { p.dash = null; return false; }
    wish.set(dx / (l || 1), 0, dz / (l || 1)); return true;
  }
  function tryCover(p, only) {
    var cy = camYaw(), best = null, foe = only ? null : foeOf(p), fx = foe ? foe.pos.x - p.pos.x : 0, fz = foe ? foe.pos.z - p.pos.z : 0, fl = Math.hypot(fx, fz) || 1;
    var wish = wishDir(_v); var wl = wish.length();
    // search a fan of directions, preferring the camera's forward and the stick direction
    for (var i = 0; i < 16; i++) {
      var a = cy + (i / 16) * Math.PI * 2, dir = fwdOf(a);
      var pref = 1 - Math.abs(M.wrap(a - cy)) / Math.PI * 0.5 + (wl > 0.2 ? dir.dot(wish.clone().normalize()) * 0.4 : 0);
      var l = W.near(p.pos.x, p.pos.z, 3.5, []);
      for (var k = 0; k < l.length; k++) {
        var b = l[k]; if (only && b !== only) continue; if (b.nocol || b.see && b.kind !== 'balustrade') continue;
        var h = rayBoxH(b, p.pos.x, p.pos.y + 0.6, p.pos.z, dir.x, dir.z, 3.2);
        if (!h) continue;
        var hit = p.pos.clone().addScaledVector(dir, h.t);
        var lx = W.toLocal(b, hit.x - h.nx * 0.05, hit.z - h.nz * 0.05, {});
        var top = W.topAt(b, M.clamp(lx.z, -b.hz, b.hz)) - p.pos.y;
        if (top < 0.75) continue;
        var score = pref - h.t * 0.35, safe = !foe || (h.nx * fx + h.nz * fz) / fl < -0.45 && (Math.abs(h.nx * b.c - h.nz * b.s) > 0.7 ? b.hz : b.hx) > 0.24 && !W.los(foe.pos.x, foe.pos.y + 1.5, foe.pos.z, hit.x + h.nx * 0.36, p.pos.y + 0.6, hit.z + h.nz * 0.36);
        if (safe && foe) score += 10;   // it stands between you and whoever is shooting
        if (!best || score > best.score) best = { score: score, safe: safe, box: b, nx: h.nx, nz: h.nz, t: h.t, hit: hit, top: top };
      }
    }
    if (!only && (!best || !best.safe) && runToCover(p)) return;
    if (!best) { if (only) return; RP.emit('callout', 'No cover nearby'); return; }
    var c = p.cover = { box: best.box, n: new T.Vector3(best.nx, 0, best.nz), low: best.top < 1.45, top: best.top, side: 1, edge: 0, enterFrom: p.pos.clone(), entering: true, out: 0, peek: 0, blind: false };
    c.target = best.hit.clone().addScaledVector(c.n, p.radius + 0.06); c.target.y = p.pos.y;
    // face along the wall toward the camera's side
    var t = new T.Vector3(-c.n.z, 0, c.n.x);   // tangent (to the character's left when facing the wall)
    c.side = t.dot(fwdOf(cy)) > 0 ? 1 : -1;
    setState(p, 'cover'); p.sprinting = false;
    c.dur = Math.max(0.18, best.t / 6.5);
    RP.Audio.step(p.gmat, p.pos, 1.3);
  }
  P.tryCover = tryCover;
  function stepCover(p, dt) {
    var I = In(), c = p.cover, d = def(p);
    if (c.entering) {
      var u = Math.min(1, p.st / c.dur);
      p.pos.x = M.lerp(c.enterFrom.x, c.target.x, M.smooth(u)); p.pos.z = M.lerp(c.enterFrom.z, c.target.z, M.smooth(u));
      p.speed = c.enterFrom.distanceTo(c.target) / c.dur * (1 - u);
      p.yaw = M.approachAngle(p.yaw, coverFace(c), 14, dt);
      groundSnap(p, dt);
      if (u >= 1) { c.entering = false; if (u >= 1 && c.dur > 0.3) { p.actor.move('land', { w: 0.4 }); RP.Audio.impact('cloth', p.pos, 0.6); } }
      return;
    }
    var tan = new T.Vector3(-c.n.z, 0, c.n.x);   // +tan is the character's left when facing the wall
    // stick: along the wall relative to the camera
    var wish = wishDir(_v), along = wish.dot(tan), away = wish.dot(c.n);
    var I2 = In();
    // just swung round a corner: finish turning the camera, and don't read the held stick as "leave"
    if (c.camTurn) { var ct = c.camTurn * Math.min(1, dt * 6); if (Math.abs(c.camTurn) < 0.01) ct = c.camTurn; RP.Cam.yaw += ct; c.camTurn -= ct; }
    if (c.swingT > 0) c.swingT -= dt;
    // leave cover: Q, sprint away, or holding away from the wall
    if (away > 0.6 && !(c.swingT > 0)) c.out += dt; else c.out = 0;
    if (I2.pressed('cover') || c.out > 0.22 || (I2.down('sprint') && away > 0.3)) { exitCover(p); return; }
    if (Math.abs(along) > 0.2) c.side = along > 0 ? 1 : -1;
    // slide along the wall while there's wall behind the new spot
    var sp = (c.low || p.stealth ? 1.5 : 1.9) * Math.min(1, Math.abs(along));
    var aimingOut = p.aiming && (c.low || c.edge);
    if (aimingOut) sp = 0;
    else if (p.aiming) {   // aiming with a tall wall in front: along to its end when that is close, else a step out into the open
      var end = fwdOf(camYaw()).dot(c.n) > 0.25 ? 0 : wallEnd(p, c, tan);
      if (!end) { exitCover(p); p.stepOut = { x: p.pos.x, z: p.pos.z }; return; }
      along = c.side = end; sp = 2.6;
    }
    var step = tan.clone().multiplyScalar(Math.sign(along) * sp * dt);
    var np = p.pos.clone().add(step);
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
    p.yaw = M.approachAngle(p.yaw, p.aiming || c.blind ? camYaw() : coverFace(c), 10, dt);
    p.moveDir = M.wrap(Math.atan2(tan.x * c.side, tan.z * c.side) - p.yaw);   // the slide along the wall, seen from the body
    // pop out to aim: over low cover (stand), round the edge of high cover (lean out sideways)
    var peekT = aimingOut ? 1 : 0;
    c.peek = M.approach(c.peek, peekT, 6, dt);
    if (!c.low && c.edge && c.peek > 0) {
      var base = c.anchor || (c.anchor = p.pos.clone());
      p.pos.x = base.x + tan.x * c.edge * 0.55 * c.peek + c.n.x * 0.15 * c.peek; p.pos.z = base.z + tan.z * c.edge * 0.55 * c.peek + c.n.z * 0.15 * c.peek;
    } else if (c.peek <= 0) c.anchor = null;
    // blind fire: firing without aiming from cover
    c.blind = I.down('fire') && !p.aiming && !d.melee && !d.throw;
    groundSnap(p, dt);
    if (I.pressed('jump') && c.low) {   // vault over low cover
      var n = c.n.clone().negate(); exitCover(p, true); traverseOrJump(p, n);
    }
  }
  // which way the wall ends within a metre and a half: 1, -1, or 0 for neither (the side they already look to first)
  function wallEnd(p, c, tan) {
    for (var d = 0.15; d < 1.6; d += 0.15) for (var i = 0, s = c.side; i < 2; i++, s = -s) if (!coverCheck(p, _st.copy(p.pos).addScaledVector(tan, s * d), c)) return s;
    return 0;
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
  function cornerSwing(p, c, tan) {
    // try the side face round the corner: new normal = the tangent direction
    var newN = tan.clone().multiplyScalar(c.side);
    // a point just past the corner and half a metre along the side face, then a ray back toward that face
    // (the old probe started ~1.5 m out with a 1.2 m ray, so it never reached the face and the swing never happened)
    var from = p.pos.clone().addScaledVector(tan, c.side * 0.95).addScaledVector(c.n, -0.5);
    var dir = newN.clone().negate();
    var l = W.near(from.x, from.z, 1.5, []);
    for (var i = 0; i < l.length; i++) {
      var b = l[i]; if (b.nocol) continue;
      var h = rayBoxH(b, from.x, p.pos.y + 0.6, from.z, dir.x, dir.z, 1.6);
      if (h) {
        c.enterFrom = p.pos.clone(); c.target = from.clone().addScaledVector(dir, h.t - p.radius - 0.06); c.target.y = p.pos.y;
        var oldFace = Math.atan2(-c.n.x, -c.n.z);
        c.n = new T.Vector3(h.nx, 0, h.nz); c.entering = true; c.dur = 0.35; c.edge = 0; c.edgeT = 0; c.box = b; p.st = 0;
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
    if (!p.stealth || p.state !== 'move' ) return null;
    var best = null;
    RP.G.guards.forEach(function (g) {
      if (!g.alive || g.ko || g.aware > 0.7) return;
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
    p.takedown = { g: g };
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

  // ---- without shooting: a gun pointed at somebody, tying, taking a gun, throwing somebody down, a whistle
  // a body moves with the blow (never through a wall)
  function shove(e, yaw, d) { if (e.pos && e.radius) W.move(e.pos, Math.sin(yaw) * d, Math.cos(yaw) * d, e.radius, 1.7); }
  // the nearest of theirs within r who can hear it goes to look; the others only prick up their ears (ai.js, ears)
  P.lure = function (p, pos, r) {
    var b = null, bd = r; RP.G.guards.forEach(function (g) { if (!g.alive || g.ko || g.asleep || g.passive || g.state === 'combat') return; var d = g.pos.distanceTo(pos); if (d < bd) { bd = d; b = g; } });
    RP.Combat.noise(pos, r, 'lure', p); var N = RP.Combat.noises; if (N.length) N[N.length - 1].who = b; return b;
  };
  function whistle(p) {
    if (RP.G.time < (p.whistleT || 0)) return; p.whistleT = RP.G.time + 1.6; P.lure(p, p.pos, 17); RP.emit('whistle', p);
    var A = RP.Audio, c = A.ctx; if (!A.ok || !c) return;   // two notes, breath and a wobble
    var t = c.currentTime + 0.02, o = c.createOscillator(), v = c.createOscillator(), vg = c.createGain(), g = c.createGain();
    o.type = 'sine'; v.frequency.value = 27; vg.gain.value = 22; v.connect(vg); vg.connect(o.frequency); o.connect(g); g.connect(A.bus.fx || A.master);
    o.frequency.setValueAtTime(1500, t); o.frequency.exponentialRampToValueAtTime(2150, t + 0.16); o.frequency.setValueAtTime(2150, t + 0.24); o.frequency.exponentialRampToValueAtTime(1420, t + 0.5);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.1, t + 0.04); g.gain.setValueAtTime(0.1, t + 0.17); g.gain.linearRampToValueAtTime(0.02, t + 0.21); g.gain.linearRampToValueAtTime(0.09, t + 0.26); g.gain.linearRampToValueAtTime(0, t + 0.52);
    o.start(t); v.start(t); o.stop(t + 0.55); v.stop(t + 0.55); o.onended = function () { g.disconnect(); };
  }
  // what the hands can do to somebody close by: one thing at a time, on the Use button
  var hands = { g: null, act: null }, useHands = {
    id: 'hands', r: 2, rank: 1, label: 'Tie them up', hold: 0, at: function () { return hands.g && hands.g.pos; }, when: function () { return !!hands.g; }, fn: function (p) { var g = hands.g, a = hands.act; hands.g = null; if (g && g.alive) ACT[a](p, g); }
  };
  var LABEL = { tie: 'Tie them up', gun: 'Take the gun', fling: 'Throw them down' };
  var ACT = {
    tie: function (p, g) { g.tied = true; g.outT = 0; g.yaw = p.yaw; RP.Audio.play('cloth', { pos: g.pos, gain: 0.5 }); RP.Audio.mech('holster', g.pos); RP.emit('guardTied', g); },
    gun: function (p, g) {
      g.alerted = true; p.yaw = Math.atan2(g.pos.x - p.pos.x, g.pos.z - p.pos.z); p.guardT = 3;
      if (g.type === 'elite') { p.actor.playFull('stagger', { fade: 0.08, speed: 1.4 }); p.speed = 0; shove(p, g.yaw, 0.5); RP.Audio.punch(p.pos, 1); RP.Cam.shake(0.3); g.noGrab = true; RP.emit('callout', RP.t('Too strong')); return; }   // the Heavy only shrugs
      // a step in, and the gun goes when the hand gets there
      p.actor.move('cross', { side: 1 }); p.lunge = Math.min(1, Math.max(0, (g.pos.distanceTo(p.pos) - 0.8) * 2)); g.stagger = Math.max(g.stagger || 0, 0.4); g.noGrab = true; RP.after(0.15, function () { g.noGrab = false; if (p.alive && g.alive && g.model && !g.down) wrench(p, g); });
    },
    fling: null
  };
  function wrench(p, g) {
      var id = g.weapon, mag = g.mag || 0; g.actor.hold(null); g.model = null; g.weapon = 'fists'; g.def = WP.DEFS.fists; g.mag = 0; g.reloadT = 0; g.actor.reloadU = -1; g.windup = 0;
      RP.Audio.punch(g.pos, 0.8); RP.G.hitstop = 0.06; RP.Cam.shake(0.18); g.stagger = 1.1; g.actor.playFull('stagger', { fade: 0.05, speed: 1.1 }); shove(g, p.yaw, 0.45); RP.Combat.noise(p.pos, 8, 'fight', p); crime(p, 'assault', g, 8);
      var had = p.inv[id]; giveWeapon(p, id, had ? mag : 0); if (!had && p.inv[id]) p.inv[id].mag = mag; p.reload = null; RP.after(0.25, function () { if (p.alive && p.inv[id]) equip(p, id); }); RP.emit('disarm', g, id);
      RP.AI.alertGuard(g, p.pos, false); if (RP.AI.nerve) RP.AI.nerve(g, 0.55);
  }
  ACT.fling = function (p, g) {
      p.yaw = Math.atan2(g.pos.x - p.pos.x, g.pos.z - p.pos.z); p.actor.move('hook', { side: 1 }); p.guardT = 3; p.countered = false; var a = p.yaw + 1.9;   // round the hip and down beside you
      g.takeDamage(20 * (p.strong || 1), { from: p, dir: new T.Vector3(Math.sin(a), 0, Math.cos(a)), point: g.actor.chest(new T.Vector3()), region: 'torso', melee: true, force: 3.4, weapon: WP.DEFS.fists });
      RP.Audio.punch(g.pos, 1); RP.G.hitstop = 0.08; RP.Cam.shake(0.3); RP.Combat.noise(p.pos, 11, 'fight', p); crime(p, 'assault', g, 11);
  };
  function handsFor(p, g) {
    if (!g.alive || g.down || g.actor.rag || g.passive || g.asleep) return null;
    if (g.out === 'yield') return g.tied || g.outT < 0.6 ? null : 'tie';
    if (g.ko || g.noGrab || g.pos.distanceTo(p.pos) > 1.55) return null;
    if (g.model && !g.def.melee && g.state === 'combat') return 'gun';
    return (g.stagger > 0 || p.countered && p.counterT > 0) && g.type !== 'elite' ? 'fling' : null;
  }
  function stepHands(p, dt) {
    var L = RP.G.guards, b = null, act = null, bd = 1.9, i, g, d, f = _f1.set(Math.sin(p.yaw), 0, Math.cos(p.yaw));
    if (p.state === 'move' && !p.swap) for (i = 0; i < L.length; i++) {
      g = L[i]; if (!g.alive) continue; d = g.pos.distanceTo(p.pos); if (d >= bd || (g.pos.x - p.pos.x) * f.x + (g.pos.z - p.pos.z) * f.z < d * 0.2) continue;
      var a = handsFor(p, g); if (a) { b = g; act = a; bd = d; }
    }
    if (hands.g !== b || hands.act !== act) { if (RP.Use.best === useHands) RP.Use.held = 0; hands.g = b; hands.act = act; if (act) { useHands.label = LABEL[act]; useHands.hold = act === 'tie' ? 1.1 : 0; } }
    if (b && !RP.Use.all.hands) RP.Use.add(useHands);
    if (p.lunge > 0 && !p.melee && p.state === 'move') { W.move(p.pos, f.x * p.lunge * 4 * dt, f.z * p.lunge * 4 * dt, p.radius, 1.7); p.lunge = Math.max(0, p.lunge - dt * 4); }
    holdUp(p, dt);
  }
  // A gun held on somebody for a moment, close enough to mean it: from behind, or on somebody already in trouble. They may think better of it
  var held = null, heldT = 0;
  function holdUp(p, dt) {
    var g = null, bd = 0.1, d = def(p), c = RP.R.camera, L = RP.G.guards;
    if (p.aiming && !d.melee && !d.taser && p.state === 'move' && !p.stealth && !p.fireHeld) for (var i = 0; i < L.length; i++) {
      var o = L[i]; if (!o.alive || o.ko || o.down || o.passive || o.asleep || o.heldUp) continue; var far = o.pos.distanceTo(p.pos), calm = o.state !== 'combat';
      if (far > (calm ? 7 : 11) || calm && o.sees || !calm && o.model && !(o.stagger > 0) && o.hp > o.maxHp * 0.4) continue;
      _td.set(o.pos.x, o.pos.y + 1.25, o.pos.z).sub(c.position).normalize(); var off = c.getWorldDirection(_f1).angleTo(_td); if (off < bd && W.los(p.pos.x, p.pos.y + 1.5, p.pos.z, o.pos.x, o.pos.y + 1.25, o.pos.z)) { bd = off; g = o; }
    }
    if (g !== held) { held = g; heldT = 0; } if (!g) return; heldT += dt;
    if (heldT < 0.55) return; g.heldUp = true; held = null; crime(p, 'brandish', g, 6);
    RP.emit('sub', (RP.Talk && RP.Talk.NAMES && RP.Talk.NAMES[p.who] || RP.t('You')) + ': ' + RP.t(['Hands up. Slowly.', 'Drop it. Hands where I can see them.', 'Don\'t. Just don\'t.'][Math.floor(Math.random() * 3)]), 2);
    RP.after(0.5, function () { if (!g.alive || g.ko || g.down || !p.alive) return; if (!(RP.AI.nerve(g, g.state === 'combat' ? 0.5 : 0.75))) { if (g.state !== 'combat') { RP.AI.alertGuard(g, p.pos, false); g.react = Math.max(g.react || 0, 0.9); } } });
  }
  var _f1 = new T.Vector3();

  // ---- weapons
  // round the two pools of the World Trade Center memorial nobody fights: what you hold is put away, and nothing is fired, thrown or swung
  P.hallowed = function (p) { return Math.abs(p.pos.x - 458) < 90 && Math.abs(p.pos.z - 5628) < 100; };
  function awayNow() { if (RP.G.time - (P._told || -9) > 4) { P._told = RP.G.time; RP.emit('callout', RP.t('Not here. This is a memorial.')); } }
  function stepWeapon(p, dt) {
    var I = In(), d = def(p), inv = p.inv[p.cur];
    p.fireHeld = I.down('fire');
    if (p.swap) return;
    if (P.hallowed(p)) {
      p.tdTarget = null; if (I.pressed('fire') || I.pressed('melee')) awayNow();
      if (p.cur !== 'fists') equip(p, 'fists'); return;
    }
    if (I.pressed('melee') && (p.stealth || p.state === 'cover') && !nearestEnemy(p, 3, 360)) { whistle(p); return; }   // nobody in reach and keeping low: a whistle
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
    var canFire = !p.sprinting && (p.state === 'move' || p.state === 'air' || p.state === 'drive' || (p.state === 'cover' && !c.entering && (p.aiming ? c.peek > 0.7 || c.low && c.peek > 0.5 : c.blind)));
    if (p.dryT && !I.down('fire')) p.dryT = false;   // (the gun that came up for an empty one waits for a new pull of the trigger)
    // (by touch the thumb that fires also aims: held down, a gun that fires once a press goes on firing, a third slower than quick taps)
    var trig = d.auto ? I.down('fire') : I.pressed('fire') || I.lastDevice === 'touch' && I.down('fire') && !d.taser && RP.G.time - (p.shotAt || 0) > 80 / d.rpm;
    if (trig && canFire && !p.dryT && p.fireCd <= 0) {
      if (inv.mag <= 0) {
        RP.Audio.dry(p.pos); p.fireCd = 0.3;
        if (inv.reserve > 0) startReload(p); else { var to = loaded(p); p.dryT = true; if (to) equip(p, to); if (!to || to === 'fists') RP.emit('callout', RP.t('Out of ammo')); }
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
    var iv = 60 / d.rpm; p.shotAt = RP.G.time; inv.mag--; p.fireCd = (p.fireCd < -0.02 ? 0 : p.fireCd) + iv; p.shots++;
    if (!p.aiming) p.hipT = 1.2;   // hip fire turns the body to the crosshair for a moment
    // the sight line: from the camera through the crosshair, to whatever it meets
    var aim = RP.Cam.aimRay();
    // aim assist: a sight line passing close to a guard bends onto him (camera.js, C.magnet; not for launchers)
    var mag = RP.Cam.magnet ? RP.Cam.magnet(p, aim) : null;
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
    if (blind) { spread = d.spread[0] * 2.2 + 3; if (c.low) dir.y += 0.04; }
    if (p.state === 'air') spread += 3;
    var res = RP.Combat.fire(p, mz, dir, d, { spread: spread, suppressed: d.suppressed });
    if (res && res.ent) {
      p.hits++; RP.emit('hitmark', !res.ent.alive ? 'kill' : res.region === 'head' ? 'head' : 'hit');
      if (!res.ent.alive) { RP.G.hitstop = Math.max(RP.G.hitstop || 0, d.auto ? 0.03 : 0.06); RP.Cam.flickT = 0.75; }   // a kill lands: the world catches for a beat, and a flick of the look takes you to the next one
    }
    // feedback
    var big = d.dmg > 50 || d.pellets;
    RP.GunModels.shot(p.model);
    if (d.taser) RP.FX.zap(mz, res && res.point); else RP.FX.muzzle(mz, dir, d.suppressed ? 'quiet' : big ? 'big' : d.shell === 1 ? 'long' : 'small');
    if (d.taser) RP.FX.zapSound(mz); else RP.Audio.shot(d.snd, mz.clone(), { suppressed: d.suppressed, own: true });
    // weight: the view is pushed back a touch, and the phone or pad kicks with it
    RP.Cam.punch(d.suppressed ? 0.3 : (big ? 2.2 : d.auto ? 0.55 : 1.1) * (p.aiming ? 0.7 : 1));
    if (!d.taser) RP.Cam.jolt((d.suppressed ? 0.25 : big ? 1.4 : d.auto ? 0.5 : 0.7) * (p.aiming ? 0.8 : 1));
    RP.haptic(big ? 'fireBig' : 'fire', d.auto ? 0.8 : 1);
    if (!d.pellets && d.rtype !== 'revolver' && !d.taser && !d.bolt) casing(p, d, mz);
    // recoil (after WWII: Frontline): the first six rounds climb hard, then half as much. Sideways each gun follows a path of its own that
    // can be learned (weapons.js); every burst takes it wider or narrower and a slow wander lies over it, so no two are the same
    var nowT = RP.G.time || 0;
    if (nowT - (p.lastShotT || -9) > 0.3) { p.burstN = 0; p.burstK = 0.65 + Math.random() * 0.7; p.drift = 0; }
    p.lastShotT = nowT; var bn = p.burstN++;
    p.drift = M.clamp((p.drift || 0) + (Math.random() - 0.5), -1, 1);
    var kick = d.recoil[0] * (p.aiming ? 0.75 : 1) * (p.stealth ? 0.85 : 1) * (bn < 6 ? 1 : 0.5) * (0.78 + Math.random() * 0.44);
    var side = (WP.path(d, bn) * (p.burstK || 1) + p.drift * 0.35 + (Math.random() - 0.5) * 0.3) * d.recoil[1];
    p.recoilP += kick * D2R; p.recoilY += side * D2R;
    RP.Cam.kick(kick * D2R, side * 0.6 * D2R);
    RP.Cam.shake(d.auto ? 0.07 + d.recoil[0] * 0.03 : 0.16 + d.recoil[0] * 0.045);   // a jolt with every shot, bigger for the hard hitters
    p.bloom = Math.min(6, p.bloom + d.recoil[0] * 0.5);
    p.actor.playUpper(p.aiming && /pistol/.test(d.cat) ? 'firePistol' : d.oneHand ? 'firePistol' : (p.stealth ? 'fireCrouch' : 'fire'), { fade: 0.03, speed: 1.4 });
    if (d.pump) { RP.after(0.2, function () { RP.Audio.mech('pump', p.pos); if (p.cur === d.id) casing(p, d, p.pos); }); p.fireCd = Math.max(p.fireCd, d.pump); }
    if (d.bolt) { RP.after(0.3, function () { RP.Audio.mech('bolt', p.pos); }); RP.after(0.55, function () { if (p.cur === d.id) casing(p, d, p.pos); }); p.actor.playUpper('boltCycle', { fade: 0.1, speed: 1.2 }); }
    if (inv.mag === 0 && inv.reserve > 0) RP.after(d.pellets ? 0.45 : 0.25, function () { if (p.cur !== d.id || p.reload || p.swap || !p.alive) return; if (p.sprinting) p.reloadDue = p.cur; else startReload(p); });
    RP.emit('shot', p); crime(p, d.taser || d.suppressed ? 'muffled' : 'shot', res && res.ent, d.taser ? 9 : d.suppressed ? 18 : 80);
  }
  // an empty case out of the port, to the right and up
  var _ej = new T.Vector3(), _er = new T.Vector3();
  function casing(p, d, at, drop) { var g = p.model, e = g && g.userData.eject; if (e) e.getWorldPosition(_ej); else _ej.copy(at); _er.set(-Math.cos(p.yaw), 0, Math.sin(p.yaw)); RP.FX.shell(_ej, _er, d.shell || 0, drop ? 0.12 : d.pump ? 0.8 : 1); }
  // reload: per type. Events are fractions of the reload time.
  // give up a reload half way: what is in stays in; an empty gun goes on with it as soon as the sprint is over
  function stopReload(p) { p.reload = null; p.actor.endMove('shellLoad'); if (p.inv[p.cur].mag === 0) p.reloadDue = p.cur; }
  function startReload(p) {
    var d = def(p), inv = p.inv[p.cur]; if (!d.mag || inv.mag >= d.mag || inv.reserve <= 0 || p.reload) return; p.sprintNew = false; p.reloadDue = null;
    var r = p.reload = { type: d.rtype, t: 0, dur: d.reload, ev: 0, in: false, empty: inv.mag === 0 };
    if (r.type === 'mag' && inv.mag > 0) r.dur *= 0.86;   // one still in the chamber: no need to work the slide
    if (r.type === 'shell') { r.per = d.reload; p.actor.move('shellLoad', { speed: 0.48 / r.per }); }
    else if (r.type === 'revolver') r.dur = d.reload;   // the hands are driven by the actor's reload path (chars.js)
    RP.emit('reload', p);
  }
  function stepReload(p, dt) {
    var r = p.reload, d = def(p), inv = p.inv[p.cur];
    r.t += dt;
    if (r.type === 'shell') {
      if (r.t >= r.per) {
        inv.mag++; inv.reserve--; RP.Audio.mech('shell', p.pos); r.t = 0;
        if (inv.mag >= d.mag || inv.reserve <= 0) { p.reload = null; RP.Audio.mech('pump', p.pos); return; }
        p.actor.move('shellLoad', { speed: 0.48 / r.per });
      }
      return;
    }
    var u = r.t / r.dur;
    var ev = [[0.2, r.type === 'revolver' ? 'open' : r.type === 'break' ? 'open' : 'magOut'], [0.62, r.type === 'revolver' ? 'shell' : r.type === 'break' ? 'shell' : 'magIn'], [0.85, r.type === 'mag' ? (d.cat === 'pistol' ? 'slide' : 'bolt') : 'close']];
    while (r.ev < ev.length && u >= ev[r.ev][0]) {
      if (r.ev < 2 || r.type !== 'mag' || r.empty) RP.Audio.mech(ev[r.ev][1], p.pos);
      if (r.ev === 0 && d.mag <= 6 && (r.type === 'revolver' || r.type === 'break')) for (var k = d.mag - inv.mag; k > 0; k--) casing(p, d, p.pos, true);   // the empties fall out
      r.ev++;
    }
    // the rounds are yours from the moment the magazine is in: break off before that and nothing has changed, after it and you can shoot
    if (u >= 0.62 && !r.in) { r.in = true; var take = Math.min(d.mag - inv.mag, inv.reserve); inv.mag += take; inv.reserve -= take; }
    if (u >= 1 || r.in && u > 0.86 && In().pressed('fire')) p.reload = null;
  }

  // ---- melee: combos with fists, swings with weapons, gun butt with firearms
  function startMelee(p, withGun) {
    if (p.melee && p.melee.t < p.melee.def.dur * 0.62 / p.melee.speed) { p.melee.queued = true; return; }
    var d = def(p), move, dmg, reach, knock = 1, speed = 1;
    var I = In();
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
    p.melee = { move: move, def: md, t: 0, speed: speed, dmg: dmg, reach: reach, knock: knock, hit: false, blade: !!(d.id === 'knife' || d.id === 'machete'), weapon: d, withGun: !!withGun };
    p.actor.move(move, { speed: speed, side: 1 });
    p.guardT = 3; p.comboT = md.dur / speed + 0.45;
    // soft lock: turn to the nearest enemy in front
    var tgt = move === 'stomp' ? down : nearestEnemy(p, 3.2, 120);
    // nobody to fight here: whoever stands in front. A blade never touches the people in the street, and at a parked car the blow is for its window unless he is the one faced
    p.melee.street = !p.melee.blade;
    if (!tgt && p.melee.street) {
      tgt = nearestPerson(p, 1.9, 110);
      var kc = RP.Use.best && RP.Use.best.id === 'kerb' && RP.Parked ? RP.Parked.nearest(p.pos.x, p.pos.z, 3.4) : null;
      if (kc && (!tgt || Math.abs(M.wrap(Math.atan2(kc.x - p.pos.x, kc.z - p.pos.z) - p.yaw)) < Math.abs(M.wrap(Math.atan2(tgt.pos.x - p.pos.x, tgt.pos.z - p.pos.z) - p.yaw)))) { tgt = null; p.melee.street = false; }
    }
    if (tgt) p.yaw = Math.atan2(tgt.pos.x - p.pos.x, tgt.pos.z - p.pos.z);
    p.melee.tgt = tgt && tgt.pos.distanceTo(p.pos) < 2 ? tgt : null;
    // step in so the blow lands: close most of the gap beyond arm's length
    if (tgt && move !== 'runPunch') { var gap = tgt.pos.distanceTo(p.pos) - 0.78; if (gap > 0.05 && gap < 1.6) p.lunge = Math.max(p.lunge || 0, Math.min(1, gap * 0.9)); }
    if (move === 'runPunch') p.lunge = 1.6;
    RP.Audio.mech('swing', p.pos);
  }
  // somebody in the street, close and in front: no enemy near, so the blow is meant for him
  function nearestPerson(p, r, cone) {
    var best = null, bd = r, f = fwdOf(p.yaw), E = RP.G.ents, i, e, dx, dz, d;
    for (i = 0; i < E.length; i++) {
      e = E[i]; if (!e.ped || !e.alive || e.keep || e.state === 'down' || Math.abs(e.pos.y - p.pos.y) > 1.2) continue;
      dx = e.pos.x - p.pos.x; dz = e.pos.z - p.pos.z; d = Math.hypot(dx, dz); if (d > bd || d > 0.3 && (dx * f.x + dz * f.z) / d < Math.cos(cone * D2R / 2)) continue;
      bd = d; best = e;
    }
    return best;
  }
  function nearestEnemy(p, r, cone) {
    var best = null, bd = r, f = fwdOf(p.yaw);
    RP.G.guards.forEach(function (g) {
      if (!g.alive || g.out) return; var to = g.pos.clone().sub(p.pos); to.y = 0; var d = to.length(); if (d > bd) return;
      if (Math.acos(M.clamp(to.normalize().dot(f), -1, 1)) > cone * D2R / 2) return;
      bd = d; best = g;
    });
    return best;
  }
  P.nearestEnemy = nearestEnemy;
  function stepMelee(p, dt) {
    var m = p.melee; m.t += dt * m.speed;
    var hw = m.def.hit;
    // where the blow should land: the victim's head for punches (chest for a body shot), tracked while it flies
    if (m.tgt && m.tgt.actor && (m.move === 'stomp' || !m.tgt.actor.rag)) { p.actor.strikeAt = (p.actor.strikeAt || new T.Vector3()); (m.move === 'hook' || m.move === 'kick' || m.move === 'stab' || m.move === 'stomp' ? m.tgt.actor.chest(p.actor.strikeAt) : m.tgt.actor.head(p.actor.strikeAt)); }
    else p.actor.strikeAt = null;
    if (p.lunge) { var k = Math.max(0, p.lunge); W.move(p.pos, Math.sin(p.yaw) * k * 4 * dt, Math.cos(p.yaw) * k * 4 * dt, p.radius, 1.7); p.lunge -= dt * 4; if (p.lunge <= 0) p.lunge = 0; }
    if (hw && !m.hit && m.t >= hw[0] && m.t <= hw[1] + 0.02) {
      var bonus = p.counterT > 0 && p.countered ? 2 : 1;
      var e = RP.Combat.melee(p, m.reach, 100, m.dmg * bonus * (p.strong || 1), { knock: m.knock * bonus, part: m.move === 'hook' || m.move === 'kick' || m.move === 'stab' || m.move === 'stomp' ? 'torso' : 'head', blade: m.blade, street: m.street, quiet: m.weapon.quiet, weapon: m.weapon });
      if (!e && !m.def.push && RP.Use.best && RP.Use.best.id === 'kerb' && RP.Parked) { var kc = RP.Parked.nearest(p.pos.x, p.pos.z, 3.4); if (kc && Math.abs(M.wrap(Math.atan2(kc.x - p.pos.x, kc.z - p.pos.z) - p.yaw)) < 1.3) { m.hit = true; RP.Parked.smash(p); RP.Cam.shake(0.12); } }   // (at the door of a locked car: the window goes. The only quick way in on a pad or a phone)
      if (e) { m.hit = true; if (!e.civ) crime(p, 'assault', e, 10); RP.Cam.shake(0.12 * m.knock); RP.G.hitstop = e.alive ? 0.02 + 0.03 * Math.min(2.4, m.knock) : 0.1; RP.haptic('hurt', 0.3 * m.knock); if (e.alive && !e.down && !e.civ) shove(e, p.yaw, 0.1 + 0.16 * m.knock); RP.emit('hitmark', e.alive ? 'hit' : 'kill'); p.countered = false; }
    }
    if (m.t >= m.def.dur) {
      var q = m.queued; p.melee = null; p.actor.strikeAt = null;
      if (q) startMelee(p, m.withGun);
    }
  }

  // ---- throwing (G): the selected throwable; with a sticky charge out, G sets it off
  function stepThrow(p, dt) {
    var I = In();
    if (!I.pressed('throw')) return;
    if (P.hallowed(p)) { awayNow(); return; }
    var id = p.throwId, inv = p.inv[id];
    if (id === 'sticky' && RP.Combat.detonateSticky(p)) { RP.Audio.ui('tick'); return; }
    if (!inv || inv.reserve <= 0) { RP.emit('callout', WP.DEFS[id] ? RP.t('None left: {w}', { w: RP.t(WP.DEFS[id].name) }) : RP.t('Nothing to throw')); return; }
    inv.reserve--;
    p.actor.playUpper('throw', { fade: 0.08, speed: 1.6 });
    p.reload = null;
    var d = WP.DEFS[id];
    RP.after(0.38, function () {
      if (!p.alive) return;
      var aim = RP.Cam.aimRay(), hand = p.actor.bones.hand_l.getWorldPosition(new T.Vector3());
      var dir = aim.dir.clone(); dir.y += 0.28; dir.normalize();
      var v = dir.multiplyScalar(id === 'sticky' ? 13 : id === 'brick' ? 17 : id === 'coin' ? 12 : 15).add(p.vel.clone().multiplyScalar(0.5));
      RP.Combat.throwProj(id, p, hand, v, d);
      if (id === 'coin') RP.Audio.play('coins', { pos: p.pos, gain: 0.12, len: 0.12 }); else if (id !== 'brick' && id !== 'sticky') RP.Audio.mech('pin', p.pos);
    });
  }

  // ------------------------------------------------------------------ damage, ragdoll, death
  function takeDamage(p, amt, info) {
    if (!p.alive || p.godT > 0) return;
    if (p.state === 'roll' && info && info.bullet) amt *= 0.5;   // rolling is harder to hit cleanly
    if (info && info.from && info.from !== p && !info.fall) amt *= RP.diff().dmgTaken;
    // a melee attack during a dodge misses and opens a counter
    if (info && info.melee && p.state === 'dodge') { p.countered = true; p.counterT = 0.9; RP.emit('callout', 'Counter'); return; }
    if (p.armour > 0 && info && info.region === 'torso' && !info.fall) { var ab = Math.min(p.armour, amt * 0.66); p.armour -= ab; amt -= ab; }
    p.hp -= amt; p.lastHit = RP.G.time;
    RP.emit('hurt', p, info);
    RP.haptic(info && info.explosion ? 'boom' : 'hurt', 0.5 + amt / 40);
    if (info && info.dir) p.actor.flinch(-info.dir.x, -info.dir.z, Math.min(1, amt / 25), info.part || info.region, info.point);
    if (RP.Cam) RP.Cam.shake(Math.min(0.5, amt / 60));
    if (p.hp <= 0) { p.hp = 0; die(p, info); return; }
    // big hits knock you over
    if (info && (info.explosion || (info.melee && info.force > 2.4) || info.car) && p.state !== 'ragdoll') startRagdoll(p, info.dir ? info.dir.clone().multiplyScalar(info.force || 4).setY(info.explosion ? 4 : 1.5) : null);
    else if (info && info.melee && info.force > 1.2 && p.state === 'move') { p.actor.playFull('stagger', { fade: 0.08, speed: 1.4 }); p.speed = 0; }
  }
  P.tumble = function (p, imp) { startRagdoll(p, imp); };
  function startRagdoll(p, imp) {
    if (p.cover) p.cover = null;
    p.melee = null; p.reload = null;
    p.actor._vel = p.vel.clone().add(fwdOf(p.yaw).multiplyScalar(p.speed));
    RP.Rag.start(p.actor, imp || new T.Vector3(), p.actor.chest());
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
    p.alive = false; p.cover = null; p.melee = null;
    // falls by a death clip (chars.js AP.die); a body already knocked down by the ragdoll stays down where it lies
    if (p.actor.rag) p.actor.rag.alive = false;
    else p.actor.die({ dir: info && info.dir, speed: p.speed, cover: p.state === 'cover' || p.stealth, shove: info && (info.explosion || info.car) ? Math.min(2.2, (info.force || 3) * 0.35) : 0 });
    p.speed = 0; p.vel.set(0, 0, 0);
    setState(p, 'dead');
    RP.emit('playerDead', p);
  }
  function stepDead(p, dt) { if (p.actor.rag) { var r = p.actor.rag.p.pelvis; p.pos.set(r.x, r.y, r.z); } }

  // ------------------------------------------------------------------ footsteps (sound + noise for the AI)
  function footsteps(p, dt) {
    if (p.state !== 'move' && p.state !== 'cover') return;
    if (p.speed < 0.4) return;
    p.stepAcc = (p.stepAcc || 0) + dt * p.speed / (p.speed > 5 ? 1.7 : p.speed > 2.5 ? 1.4 : 0.85);
    if (p.stepAcc >= 1) {
      p.stepAcc -= 1;
      RP.Audio.step(p.gmat, p.pos, p.stealth ? 0.35 : p.speed > 5 ? 1.3 : 1);
      var crunch = RP.Scars && RP.Scars.glassAt(p.pos.x, p.pos.z, p.pos.y); if (crunch) RP.Audio.impact('glass', p.pos, p.stealth ? 0.12 : 0.3);     // broken glass underfoot: they hear you coming
      if (p.noise > 0) RP.Combat.noise(p.pos, crunch ? Math.max(9, p.noise * 1.5) : p.noise, 'step', p);
    }
  }

  // ------------------------------------------------------------------ per rendered frame: pose
  // the long gun you are not holding hangs on its sling across your back (rifle first, then SMG, shotgun, sniper)
  function backGun(p) {
    var order = ['rifle', 'smg', 'shotgun', 'sniper'];
    for (var i = 0; i < order.length; i++) { var id = RP.Items.slotOf(p, order[i]); if (id && !WP.DEFS[id].oneHand && id !== 'twinbore' && id !== p.cur && !(p.swap && !p.swap.drawn && p.swap.to === id)) return id; }
    return null;
  }
  P.frame = function (p, dt) {
    var a = p.actor, d = def(p);
    a.setBack((p.load || 0) >= 4 && a._holds !== 'cake' ? 'lootbag' : backGun(p));
    if (p.model && p.model.userData.w) {   // the slide, the pump, the bolt; and a hot barrel smokes
      var gs = p._gs || (p._gs = {}), e = p.inv[p.cur], gw = p.model.userData.w; gs.empty = !!(e && d.mag && e.mag === 0 && !d.taser); gs.reload = p.reload ? (p.reload.type === 'shell' ? -1 : p.reload.t / p.reload.dur) : -1; gs.wasEmpty = !!(p.reload && p.reload.empty); gs.trig = p.fireHeld && !d.melee; RP.GunModels.work(p.model, dt, gs);
      if (gw.heat > 0.45 && gw.t > 0.14 && gw.t < 1.6) { p._smk = (p._smk || 0) - dt; if (p._smk <= 0) { p._smk = 0.07; RP.FX.wisp(p.model.userData.muzzle.getWorldPosition(_o), gw.heat * (1 - gw.t / 1.6)); } }
    }
    if (RP.Rag.atRest(a)) return;
    a.root.position.copy(p.rpos || p.pos); a.root.rotation.y = p.ryaw != null ? p.ryaw : p.yaw;   // drawn between simulation steps (main.js blend)
    // in cover the body is drawn a little nearer the wall than the collision circle allows, so the back rests on it,
    // but never so near that the slung gun or an arm goes into the wall (`coverClear` measures it after posing)
    var cb = p.cover && p.state === 'cover' && !p.cover.entering && !p.aiming && !p.cover.blind ? (1 - p.cover.peek) : 0;
    var covT = Math.min(cb * (p.cover && p.cover.low ? 0.1 : 0.15), p._covMax == null ? 1 : p._covMax);
    p._covOff = M.damp(p._covOff || 0, covT, covT < (p._covOff || 0) ? 20 : 8, dt);
    if (p._covOff > 0.002 && p.cover) a.root.position.addScaledVector(p.cover.n, -p._covOff);
    if (p.state === 'dead' || p.state === 'ragdoll') { a.update(dt); return; }
    if (p.state === 'swim') {
      // breaststroke when moving (body tipped forward, arms and legs sweeping), treading water when still
      var sw = M.clamp(p.speed / 1.7, 0, 1);
      a.setUpper(null, 0.2); a.weaponAim = 0; a.reloadU = -1; a.airborne = true;
      if (!a.moveOf('swim')) a.move('swim', { stack: true });
      var mv = a.moveOf('swim'); mv.w = 1; mv.speed = 0.8 + sw * 0.6; mv.pitch = M.smooth(sw); a.waterY = W.water + RP.Sea.height(p.pos.x, p.pos.z, RP.Sea.t);
      a.drive({ speed: 0, dir: 0, strafe: 0, stealth: 0, sprint: 0, turnRate: 0, accel: 0, want: 0 });
      a.setAim(0, 0); a.update(dt);
      return;
    }
    if (a.moveOf('swim')) a.endMove('swim');
    if (p.state === 'ladder') {   // the body stands, hands and feet go to the rungs (escape.js)
      a.setUpper(null, 0.2); a.weaponAim = 0; a.reloadU = -1; a.airborne = true; a.setIdle(null); a.drive({ speed: 0, dir: 0, strafe: 0, stealth: 0, sprint: 0, turnRate: 0, accel: 0, want: 0 });
      a.setAim(p.lad && p.lad.v < -0.2 ? -0.35 : 0.25, M.clamp(M.wrap(RP.Cam.yaw - p.yaw), -1, 1) * 0.3); a.update(dt); RP.Escape.pose(p, a); return;
    }
    if (p.state === 'drive' && p.vehicle) {
      // at the wheel: seated, hands on the wheel; a one-handed gun comes up over the door when aimed or fired
      var shooting = p.aiming || p.hipT > 0;
      a.setUpper(shooting && p.model ? 'aimPistol' : null, 0.15);
      a.weaponAim = shooting ? 1 : 0; a.weaponPitch = RP.Cam.pitch; a.reloadU = -1; a.airborne = true; a.setBack(null);
      a.drive({ speed: 0, dir: 0, strafe: 0, stealth: 0, sprint: 0, turnRate: 0, accel: 0, want: 0 });
      a.setAim(shooting ? RP.Cam.pitch : 0, shooting ? M.clamp(M.wrap(RP.Cam.yaw - p.yaw), -1.5, 1.5) : M.clamp(M.wrap(RP.Cam.yaw - p.yaw), -1, 1) * 0.4);
      a.update(dt); RP.Vehicles.pose(p);
      return;
    }
    var aimingPose = p.aiming || p.hipT > 0 || (p.cover && (p.cover.peek > 0.3 || p.cover.blind));
    // upper body: held weapon pose, aim pose, fight guard, cover lean
    var up = null, cv = p.cover && !p.cover.entering;
    var long = p.model && !p.model.userData.oneHand, pistol = p.model && p.model.userData.oneHand && !d.melee && !d.throw;
    if (d.melee) up = null;
    else if (aimingPose) up = long ? (p.stealth || (cv && p.cover.low && p.cover.peek < 0.5) ? 'crouchAim' : 'aimIdle') : 'aimPistol';
    else if (p.sprinting) up = long ? 'sprintRifle' : null;
    // a pistol is carried down at the side in one hand, the arms swinging as they would with nothing in them; it comes
    // up into both hands only when it matters: sneaking, and in cover
    else up = long ? 'holdRifle' : pistol && (p.stealth || cv) ? 'holdPistol' : null;
    if (p.swap && !p.swap.drawn) up = null;
    a.setUpper(up, 0.18);
    // fist fight guard stance
    var fighting = d.unarmed && (p.guardT > 0 || p.aiming);
    if (fighting && !a.moveOf('guard')) a.move('guard', { stack: true, w: 1 });
    if (!fighting && a.moveOf('guard')) a.endMove('guard');
    // cover body: low cover crouched; high cover stand pressed to the wall; blind fire
    var stealthW = p.stealth ? 1 : 0;
    if (cv) {
      if (p.cover.low) stealthW = 1 - p.cover.peek;
      if (p.cover.blind && !a.moveOf('blindFire')) a.move('blindFire', { stack: true });
    }
    if (!(cv && p.cover.blind) && a.moveOf('blindFire')) a.endMove('blindFire');
    a.weaponAim = aimingPose ? 1 : 0; a.weaponPitch = RP.Cam.pitch;
    a.reloadU = p.reload && !p.swap ? (p.reload.type === 'shell' ? p.reload.t / p.reload.per : p.reload.t / p.reload.dur) : -1;
    a.airborne = p.state === 'air' || p.state === 'vault' || p.state === 'climb' || p.state === 'roll';
    // braking: letting go of the stick at a run plants a foot and leans back
    var moving = p.speed > 3.2 && p.state === 'move';
    if (p._wasFast && p.state === 'move' && p.accel < -6 && p.speed < 3 && !a.moveOf('brake') && !p.melee) a.move('brake', { stack: true });
    p._wasFast = moving;
    a.setIdle(cv && p.cover.low && !aimingPose ? 'hide' : breathless(p, a, dt, (d.unarmed || pistol) && !fighting && !aimingPose), p.stillT > 0 ? 0.5 : 0.35);
    if (p.state === 'air') a.airU = M.clamp((1 - p.vel.y / TU.jumpV) / 2, 0, 1);
    a.drive({ speed: p.speed, dir: p.moveDir || 0, strafe: (p.aiming || p.hipT > 0 || cv || fighting) ? 1 : 0, ready: aimingPose || fighting ? 1 : 0, stealth: stealthW,
      sprint: p.sprinting ? 1 : 0, turnRate: p.turnRate || 0, accel: p.accel || 0, want: p.state === 'move' ? p.wantSpeed || 0 : 0 });
    // aim offsets: pitch from the camera, yaw from the gap between body and crosshair
    if (aimingPose || fighting) a.setAim(RP.Cam.pitch + (p.recoilP || 0) * 0.5, M.clamp(M.wrap(RP.Cam.yaw - p.yaw), -0.9, 0.9) * (aimingPose ? 1 : 0.3));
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
