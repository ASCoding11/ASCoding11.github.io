/*
 * Starving Trials: a contender (you, another player, or a bot). One class for all three:
 *   - "owned" characters are simulated in this browser from an input object (your keys, or a bot's brain): movement,
 *     stamina, hunger, rest, climbing, swimming, sleeping, eating, the backpack.
 *   - the rest are "ghosts": other players' (and the host's bots') characters, shown from the updates they send.
 * Fighting is in combat.js; this file calls into it.
 *
 * The input object (HK.newInput) is the only way anything drives a character:
 *   mx, mz   strafe and forward, -1..1          yaw, pitch   where they are aiming
 *   sprint, crouch, block, attackHeld  held     jump, attack, heavy, use, drop, throwIt, sleep, eat   pressed this step
 */
(function () {
  'use strict';
  const HK = window.HK, T = HK.TUNING, W = HK.World, Rig = HK.Rig, clamp = HK.clamp, lerp = HK.lerp, damp = HK.damp;
  const V = () => new THREE.Vector3();
  HK.newInput = () => ({ mx: 0, mz: 0, yaw: 0, pitch: 0, sprint: false, crouch: false, block: false, attackHeld: false, jump: false, attack: false, heavy: false, use: false, drop: false, throwIt: false, sleep: false, eat: false });
  const _n = V(), _v = V(), _f = V(), _r = V();

  function Char(id, o) {
    o = o || {};
    this.id = id; this.name = o.name || 'Contender'; this.color = o.color == null ? 0xb8443a : o.color;
    this.isBot = !!o.bot; this.owned = !!o.owned; this.isLocal = !!o.local; this.isChar = true;
    this.pos = V(); this.ppos = V(); this.vel = V(); this.yaw = 0; this.pitch = 0; this.flashK = 0;
    this.alive = true; this.present = true; this.hp = T.HP; this.stamina = T.STAMINA; this.stamT = 0; this.hunger = 100; this.rest = 100;
    this.poison = null; this.sickT = 0; this.zoneT = 0;
    this.grounded = true; this.onPlat = false; this.crouch = false; this.sprinting = false; this.swimming = false; this.climb = null; this.sleeping = false; this.frozen = false;
    this.belt = [null, null, null, null]; this.pack = null; this.sel = 0; this.arrowsN = 0; this.hasPack = false; this.item = null;
    this.act = { type: 'idle', t: 0, seq: 0 }; this.actSeq = 0; this.combo = 0; this.comboT = 0; this.queued = 0; this.queuedT = 0; this.riposteT = 0; this.drawT = 0;
    this.kills = 0; this.inp = HK.newInput(); this.fallV = 0; this.deadT = 0; this.pf = null; this.dead0 = null; this.deathSeen = false; this.lastHitBy = null; this.lastHitW = '';
    let h = 7; for (let i = 0; i < String(id).length; i++) h = (h * 31 + String(id).charCodeAt(i)) | 0;
    Rig.initChar(this);
    // (the player's own: chosen on the menu; anyone else's from their id, with the build that goes with their name)
    const by = HK.Match && HK.Match.BUILD_OF ? HK.Match.BUILD_OF[o.name] : null;
    this.look = o.look ? Rig.makeLook(this.color, o.look.s, o.look) : Rig.makeLook(this.color, h, by != null ? { y: by } : null);
  }
  HK.Char = Char;
  const P = Char.prototype;

  // ------------------------------------------------------------------ backpack
  P.refreshItem = function () { const s = this.belt[this.sel]; this.item = s ? s.type : null; };
  P.select = function (i) {
    if (i === this.sel || i < 0 || i > 3) return;
    if (this.act.type === 'attack' || this.act.type === 'throw' || this.act.type === 'eat' || this.act.type === 'use' || this.act.type === 'draw') HK.Combat.idle(this);
    this.sel = i; this.refreshItem(); this.wp.fresh = false;
    if (this.isLocal) HK.emit('inv');
  };
  P.slots = function () { return this.pack ? this.belt.concat(this.pack) : this.belt; };
  // take n of an item; returns how many would not fit
  P.give = function (type, n) {
    const d = HK.ITEMS[type];
    n = n || 1;
    if (d.kind === 'ammo') { const take = Math.min(n, 40 - this.arrowsN); this.arrowsN += take; this.changed(); return n - take; }
    if (d.kind === 'pack') { if (this.hasPack) return n; this.hasPack = true; this.pack = [null, null, null, null, null, null]; this.changed(); return n - 1; }
    const max = d.stack || 1;
    const groups = d.kind === 'weapon' ? [this.belt, this.pack] : [this.pack, this.belt], quick = /heal|food|cure/.test(d.kind);
    if (max > 1) for (const g of [this.belt, this.pack]) if (g) for (const s of g) if (s && s.type === type && s.n < max && n > 0) { const k = Math.min(max - s.n, n); s.n += k; n -= k; }
    // a player's bandages, food and cures: on the belt, at the far end from the hands, while that leaves a place there for a weapon
    if (quick && !this.isBot && this.pack) for (let i = this.belt.length - 1; i >= 0 && n > 0; i--) if (!this.belt[i] && i !== this.sel && this.belt.filter(s => !s).length > 1) { const k = Math.min(max, n); this.belt[i] = { type, n: k }; n -= k; }
    for (const g of groups) {
      if (!g) continue;
      // a weapon goes to the slot in your hands first if that is empty
      if (g === this.belt && d.kind === 'weapon' && !this.belt[this.sel] && n > 0) { this.belt[this.sel] = { type, n: 1 }; n--; }
      for (let i = 0; i < g.length && n > 0; i++) if (!g[i]) { const k = Math.min(max, n); g[i] = { type, n: k }; n -= k; }
    }
    this.refreshItem(); this.changed();
    return n;
  };
  P.changed = function () { if (this.isLocal) HK.emit('inv'); };
  P.takeFromSlot = function (group, i, n) {
    const s = group[i];
    if (!s) return null;
    n = Math.min(n || s.n, s.n);
    s.n -= n;
    const out = { type: s.type, n };
    if (s.n <= 0) group[i] = null;
    this.refreshItem(); this.changed();
    return out;
  };
  // put a stack on the ground in front of you (it falls and tumbles like anything else)
  P.dropStack = function (st, toss) {
    if (!st) return;
    const f = _f.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)), sp = toss == null ? 2.6 : toss;
    HK.Match.dropItem({ type: st.type, n: st.n, x: this.pos.x + f.x * 0.5, y: this.pos.y + 1.15, z: this.pos.z + f.z * 0.5,
      v: [f.x * sp + this.vel.x + (Math.random() - 0.5) * 0.8, 1.6 + Math.random(), f.z * sp + this.vel.z + (Math.random() - 0.5) * 0.8], w: [(Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8],
      q: [this.wp.quat.x, this.wp.quat.y, this.wp.quat.z, this.wp.quat.w] });
  };
  P.dropHeld = function () { const st = this.takeFromSlot(this.belt, this.sel); if (st) { this.dropStack(st); if (this.isLocal) HK.emit('sfx', 'drop'); } };
  P.dropAll = function () {
    for (const g of [this.belt, this.pack]) if (g) for (let i = 0; i < g.length; i++) if (g[i]) this.dropStack(this.takeFromSlot(g, i), 1 + Math.random() * 2);
    if (this.arrowsN > 0) { this.dropStack({ type: 'arrows', n: this.arrowsN }, 1.5); this.arrowsN = 0; }
    if (this.hasPack) { this.dropStack({ type: 'backpack', n: 1 }, 1); this.hasPack = false; this.pack = null; }
    this.refreshItem(); this.changed();
  };

  // ------------------------------------------------------------------ one simulation step for an owned character
  P.canAct = function () { return this.alive && !this.sleeping && !this.climb && !this.swimming && !this.frozen && this.lieK < 0.45; };
  P.step = function (dt) {
    const inp = this.inp, C = HK.Combat;
    if (!this.alive) { this.deadT += dt; this.vel.x *= 0.9; this.vel.z *= 0.9; this.deadStep(dt); this.animate(dt); return; }
    this.stats(dt);
    if (!this.alive) return;
    if (this.sleeping) {
      if ((inp.jump || inp.use || inp.attack || Math.abs(inp.mx) + Math.abs(inp.mz) > 0.5) && this.act.t > 1.2) this.wake();
      this.vel.set(0, this.vel.y, 0); this.fall(dt); this.act.t += dt; this.animate(dt);
      return;
    }
    // ---- intents ----
    if (this.canAct()) {
      const d = this.item ? HK.ITEMS[this.item] : null;
      if (inp.sleep && this.grounded && this.act.type === 'idle') this.sleep();
      else if (this.item === 'bow') C.bow(this, dt);
      else {
        if (d && d.kind !== 'weapon') { if (inp.attack) this.consume(); }
        else if (inp.heavy) C.tryAttack(this, true); else if (inp.attack) C.tryAttack(this, false);
        C.setGuard(this, inp.block);
      }
      if (inp.throwIt) C.tryThrow(this);
      if (inp.drop && this.act.type === 'idle') this.dropHeld();
      if (inp.eat) this.eatKey();
    } else {
      if (this.act.type === 'guard' || this.act.type === 'draw') C.idle(this);
      // (hands full: say why nothing happens)
      if (this.isLocal && (inp.sleep || inp.eat) && (this.climb || this.swimming)) HK.emit('msg', HK.t(this.climb ? 'Your hands are full while you climb. Get up into the branches first.' : 'Not while you are swimming.'));
    }
    C.tick(this, dt);
    // ---- movement ----
    // forward, still held from climbing a tree, does nothing up on the branches until it is let go: it used to walk you off the far side
    if (this.upHeld) { if (this.onPlat && inp.mz > 0.3) inp.mz = 0; else this.upHeld = false; }
    if (this.climb) this.climbStep(dt, inp);
    else this.walk(dt, inp);
    this.animate(dt);
  };

  P.walk = function (dt, inp) {
    const a = this.act;
    // the body turns to where you aim; mid-swing it can only turn so fast, so a cut can't be spun through a crowd
    const dy = HK.angDiff(inp.yaw, this.yaw), swinging = a.type === 'attack' && a.t < a.w + a.r;
    // (getting up from the ground, they only turn once they are sitting up)
    const maxTurn = (swinging ? T.TURN_RATE_ATTACK : 16) * dt * (1 - HK.smooth(0.3, 0.6, this.lieK));
    this.yaw = HK.wrap(this.yaw + clamp(dy, -maxTurn, maxTurn));
    this.pitch = inp.pitch;
    const depth = W.waterDepth(this.pos.x, this.pos.z);
    const wasSwim = this.swimming;
    const lvl = W.levelAt(this.pos.x, this.pos.z);
    this.swimming = depth > (wasSwim ? T.SWIM_DEPTH - 0.15 : T.SWIM_DEPTH) && this.pos.y < lvl - 0.6;
    this.crouch = inp.crouch && this.grounded && !this.swimming;
    let speed = T.WALK;
    const idleAct = a.type === 'idle';
    this.sprinting = inp.sprint && inp.mz > 0.3 && this.stamina > 0.5 && !this.crouch && idleAct && this.grounded && !this.frozen;
    if (this.swimming) speed = T.SWIM;
    else if (this.crouch) speed = T.CROUCH;
    else if (this.sprinting) speed = T.SPRINT;
    if (!this.swimming) {
      if (inp.mz < -0.1) speed *= T.BACK_MULT; else if (Math.abs(inp.mx) > 0.5 && inp.mz < 0.3) speed *= T.STRAFE_MULT;
      if (a.type === 'attack') speed *= 0.5; else if (a.type === 'guard') speed *= 0.55; else if (a.type === 'stagger' || a.type === 'flinch' || a.type === 'recoil') speed *= 0.35;
      else if (a.type === 'draw' || a.type === 'eat' || a.type === 'use' || a.type === 'throw') speed *= 0.5;
      if (depth > 0.3) speed *= lerp(1, T.WADE_MULT, HK.smooth(0.3, 1, depth));
    }
    if (this.rest <= 0) speed *= 0.8;
    if (this.lieK > 0.12) speed *= 1 - HK.smooth(0.12, 0.5, this.lieK);     // getting up: not before they are on their feet
    if (this.sickT > 0) speed *= 0.75;
    if (this.frozen) speed = 0;
    const f = _f.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)), r = _r.set(-Math.cos(this.yaw), 0, Math.sin(this.yaw));
    let wx = f.x * inp.mz + r.x * inp.mx, wz = f.z * inp.mz + r.z * inp.mx;
    const wl = Math.hypot(wx, wz);
    if (wl > 1) { wx /= wl; wz /= wl; }
    const acc = (this.grounded || this.swimming ? T.ACCEL : T.AIR_ACCEL) * dt;
    let tx = wx * speed, tz = wz * speed;
    // a blow carries the body forward with it: a thrust steps in, a lunge covers ground
    if ((a.type === 'attack' || a.type === 'throw') && a.t > a.w && a.t <= a.w + a.r * 0.85 && this.grounded && !this.frozen) {
      const adv = (Rig.CLIP_INFO[a.clip] || {}).adv;
      if (adv) { const v = adv * (a.heavy ? 1.15 : 1) / (a.r * 0.85); tx += f.x * v; tz += f.z * v; }
    }
    const ex = tx - this.vel.x, ez = tz - this.vel.z, el = Math.hypot(ex, ez);
    if (el <= acc || el < 1e-6) { this.vel.x = tx; this.vel.z = tz; } else { this.vel.x += ex / el * acc; this.vel.z += ez / el * acc; }
    if (this.sprinting && wl > 0.1) { this.stamina = Math.max(0, this.stamina - T.STAM_SPRINT * dt); this.stamT = T.STAM_DELAY * 0.6; }
    if (this.swimming) {
      this.stamina = Math.max(0, this.stamina - T.STAM_SWIM * dt); this.stamT = T.STAM_DELAY;
      if (this.isLocal) {
        // (said once when there are about seven seconds left, and once when they are up, for each time in the water)
        if (this.stamina <= 0) { if (this.tiredS !== 2) { this.tiredS = 2; HK.emit('msg', HK.t('You are too tired to stay up. Get out of the water!'), 'bad'); } }
        else if (this.stamina < 25 && !this.tiredS) { this.tiredS = 1; HK.emit('msg', HK.t('You are tiring. Swim for the shore.'), 'bad'); }
      }
      if (this.stamina <= 0) this.hurt(5 * dt, { kind: W.flood ? 'flooded' : 'drown', w: 'water' }, true);
      const ty = lvl - 1.33;
      this.pos.y = damp(this.pos.y, ty, 6, dt); this.vel.y = 0; this.grounded = false;
      this.pos.x += this.vel.x * dt; this.pos.z += this.vel.z * dt;
      W.collide(this.pos, T.RADIUS, this.pos.y, this.pos.y + T.HEIGHT);
      const g = W.h(this.pos.x, this.pos.z);
      if (this.pos.y < g) this.pos.y = g;
      return;
    }
    if (this.tiredS && this.stamina > 40) this.tiredS = 0;
    if (inp.jump && this.grounded && this.stamina >= 3 && !this.frozen && a.type !== 'stagger') {
      this.vel.y = T.JUMP_V; this.grounded = false; this.stamina = Math.max(0, this.stamina - T.STAM_JUMP); this.stamT = T.STAM_DELAY;
      if (this.isLocal) HK.emit('sfx', 'jump');
    }
    // steep ground: you slide back down it
    if (this.grounded && !this.onPlat) {
      W.normal(this.pos.x, this.pos.z, _n);
      if (_n.y < 0.66) {
        const up = this.vel.x * -_n.x + this.vel.z * -_n.z;      // how fast we are going uphill
        if (up > 0) { const l = Math.hypot(_n.x, _n.z) || 1; this.vel.x += _n.x / l * up * 1.0; this.vel.z += _n.z / l * up * 1.0; }
        this.vel.x += _n.x * 14 * dt; this.vel.z += _n.z * 14 * dt;
      }
    }
    this.pos.x += this.vel.x * dt; this.pos.z += this.vel.z * dt;
    W.collide(this.pos, T.RADIUS, this.pos.y, this.pos.y + T.HEIGHT);
    this.fall(dt);
  };
  // gravity, landing and standing on things (a dead body on anything but a tree's perch: it comes down out of the tree)
  P.fall = function (dt) {
    this.vel.y -= T.GRAVITY * dt;
    this.pos.y += this.vel.y * dt;
    const g = W.support(this.pos.x, this.pos.z, this.pos.y + (this.grounded ? 0.02 : 0.3), !this.alive);
    if (this.pos.y <= g) {
      if (!this.grounded) {
        const v = -this.vel.y;
        if (v > T.FALL_SAFE_V && this.alive && this.owned && W.waterDepth(this.pos.x, this.pos.z) < 0.8) this.hurt((v - T.FALL_SAFE_V) * T.FALL_DMG_PER_MS, { kind: 'fall', w: 'the fall' }, true);
        if (v > 4 && this.isLocal) HK.emit('sfx', 'land');
        if (v > 5.5) HK.emit('fx', 'dust', this.pos.x, g + 0.06, this.pos.z);
      }
      this.pos.y = g; this.vel.y = 0; this.grounded = true;
    } else if (this.grounded && this.pos.y - g < 0.45 && this.vel.y <= 0) { this.pos.y = g; this.vel.y = 0; }
    else this.grounded = false;
    this.onPlat = this.grounded && g > W.h(this.pos.x, this.pos.z) + 0.05;
  };

  // ------------------------------------------------------------------ killed up a tree
  // Whoever is killed up a tree comes down out of it. Standing on its perch, the knees give first (for PF.hold seconds
  // the limb still holds them), then they go over the side of the limb, round the trunk the way they were falling
  // anyway (bit 2048 of pf.bits says which way) and a little out from it, PF.d metres in all, and drop to the ground.
  // In a jump over the perch they go the same way at once, and climbing the trunk they let go and go over backwards,
  // away from the bark (bit 4096), PF.dc metres. A dead body stands on no perch (P.fall), so nothing holds it up.
  // The owner sends the bits with the death (bit 1024 says there are some; net.js), and every other browser works the
  // same fall out from where the body died (net.js ghostStep), so it comes down the same way everywhere.
  const PF = Char.PF = { d: 0.45, dc: 0.5, hold: 0.22, t0: 0.05, t1: 0.45, up: 1.6 };
  // (bits: as above; from where the body died, x y z, standing on something, gr, or not: on the owner, where it is now)
  P.pfStart = function (bits, x, y, z, gr) {
    if (x == null) { x = this.pos.x; y = this.pos.y; z = this.pos.z; gr = this.grounded; }
    const out = bits & 4096, t = out ? W.nearestTree(x, z, 0.8) : W.perchOf(x, z, y, PF.up);
    this.pf = null;
    if (!t) return;
    let rx = x - t.x, rz = z - t.z;
    const rl = Math.hypot(rx, rz) || 1;
    rx /= rl; rz /= rl;
    let dx = rx, dz = rz;
    if (!out) {
      const s = bits & 2048 ? 1 : -1;
      dx = -rz * s + rx * 0.35; dz = rx * s + rz * 0.35;
      const l = Math.hypot(dx, dz); dx /= l; dz /= l;
    }
    this.pf = { bits, dx, dz, x0: x, z0: z, d: out ? PF.dc : PF.d, t: 0, hold: gr ? PF.hold : 0, land: false };
  };
  // a dead body's step: coming down out of a tree (above), or just settling where it fell
  P.deadStep = function (dt) {
    const pf = this.pf;
    if (pf && !pf.land) {
      pf.t += dt;
      const k = HK.smooth(PF.t0, PF.t1, pf.t);
      this.pos.x = pf.x0 + pf.dx * pf.d * k; this.pos.z = pf.z0 + pf.dz * pf.d * k;
      if (pf.t < pf.hold) return;
    }
    this.fall(dt);
    if (pf && !pf.land && pf.t >= pf.hold && this.grounded) pf.land = true;
  };

  // ------------------------------------------------------------------ trees
  // The tree you could climb from here: you are at its trunk on the ground, or on its perch next to the trunk.
  P.climbTarget = function () {
    if (!this.alive || this.climb || this.swimming) return null;
    const t = W.nearestTree(this.pos.x, this.pos.z, 0.95);
    if (!t) return null;
    const onPerch = Math.abs(this.pos.y - t.perchY) < 0.2;
    if (!onPerch && this.pos.y > t.y + 1.2) return null;
    return t;
  };
  P.startClimb = function (t) {
    const onPerch = Math.abs(this.pos.y - t.perchY) < 0.2;
    this.climb = { tree: t, ang: Math.atan2(this.pos.z - t.z, this.pos.x - t.x), h: onPerch ? t.perchY - t.y - 0.9 : Math.max(0.05, this.pos.y - t.y), down: onPerch, held: true };
    this.vel.set(0, 0, 0); this.grounded = false; this.crouch = false; this.sprinting = false;
    if (this.act.type !== 'idle') HK.Combat.idle(this);
    if (this.isLocal) HK.emit('sfx', 'climb');
  };
  P.climbStep = function (dt, inp) {
    const c = this.climb, t = c.tree, top = t.perchY - t.y;
    let dh = 0;
    // "Climb down" goes down by itself: forward still held from walking to the trunk doesn't turn you round, a fresh press does
    if (inp.mz <= 0.3) c.held = false; else if (!c.held) c.down = false;
    if (c.down) dh = -T.CLIMB_UP * 1.5;
    else if (inp.mz > 0.3 && this.stamina > 0) { dh = T.CLIMB_UP; this.stamina = Math.max(0, this.stamina - T.STAM_CLIMB * dt); this.stamT = T.STAM_DELAY; }
    else if (inp.mz < -0.3) dh = -T.CLIMB_UP * 1.5;
    else if (this.stamina <= 0) dh = -1;
    c.h += dh * dt;
    c.ang += -inp.mx * T.CLIMB_ORBIT * dt;
    // near the top, going up and not steering round, work round the trunk to the limb under the perch they will step
    // out onto (W.limbAt), so they come up onto a branch and not between two
    const pr = Math.min(t.perchR - 0.3, t.r + 0.55);
    if (dh > 0 && c.h > top - 2.0 && Math.abs(inp.mx) < 0.3) {
      const da = W.limbAt(t, c.ang, pr) - c.ang, st = Math.max(-2.2 * dt, Math.min(2.2 * dt, da));
      c.ang += st;
    }
    const rr = t.r + 0.36;
    this.pos.set(t.x + Math.cos(c.ang) * rr, t.y + c.h, t.z + Math.sin(c.ang) * rr);
    this.yaw = Math.atan2(t.x - this.pos.x, t.z - this.pos.z);
    this.pitch = inp.pitch;
    this.vel.set(0, 0, 0);
    if (c.h >= top - 0.75 && dh > 0) {
      // up onto the perch, onto the nearest limb if it is close (it is, unless they were steering round)
      const la = W.limbAt(t, c.ang, pr), a = Math.abs(la - c.ang) < 0.35 ? la : c.ang;
      this.pos.set(t.x + Math.cos(a) * pr, t.perchY, t.z + Math.sin(a) * pr);
      this.climb = null; this.grounded = true; this.onPlat = true;
      this.upHeld = this.isLocal;      // (still holding forward from the climb: see step)
      if (this.isLocal) HK.emit('msg', HK.t('You are up in the branches. Wolves can\'t reach you here.'));
    } else if (c.h <= 0.02) { this.pos.y = t.y; this.climb = null; this.grounded = true; this.onPlat = false; }
    else if (inp.jump) {
      this.climb = null; this.grounded = false;
      this.vel.set(Math.cos(c.ang) * 3.2, 3, Math.sin(c.ang) * 3.2);
    }
  };

  // ------------------------------------------------------------------ sleep, food, and the slow needs
  P.sleep = function () {
    if (this.rest > 92 && this.hp >= T.HP) { if (this.isLocal) HK.emit('msg', HK.t('You are not tired enough to sleep.')); return; }
    this.sleeping = true; this.crouch = false;
    HK.Combat.setAct(this, 'sleep', {});
    if (this.isLocal) HK.emit('sleep', true);
  };
  P.wake = function () {
    if (!this.sleeping) return;
    this.sleeping = false;
    HK.Combat.idle(this);
    if (this.isLocal) HK.emit('sleep', false);
  };
  // eat, bandage or take a cure. With no arguments: whatever is in your hands. With a kind ('food', 'heal', 'cure'):
  // the first thing of that kind you carry (and of that exact type, if given).
  P.consume = function (kind, type) {
    if (this.act.type !== 'idle') return false;
    let group = this.belt, i = this.sel, s = group[i];
    const kindOf = st => HK.ITEMS[st.type].kind;
    if (kind) {
      s = null;
      for (const g of [this.belt, this.pack]) { if (!g || s) continue; for (let k = 0; k < g.length; k++) if (g[k] && kindOf(g[k]) === kind && (!type || g[k].type === type)) { group = g; i = k; s = g[k]; break; } }
      if (!s) { if (this.isLocal) HK.emit('msg', HK.t(kind === 'food' ? 'You have nothing to eat.' : kind === 'heal' ? 'You have no bandages.' : 'You have no charcoal root.')); return false; }
    } else if (!s || !/food|heal|cure/.test(kindOf(s))) return false;
    const d = HK.ITEMS[s.type];
    if (d.kind === 'heal' && this.hp >= T.HP) { if (this.isLocal) HK.emit('msg', HK.t('You are not hurt.')); return false; }
    HK.Combat.setAct(this, d.kind === 'food' ? 'eat' : 'use', { dur: d.kind === 'food' ? 1.1 : d.kind === 'heal' ? 2.2 : 1.2, group: group === this.belt ? 0 : 1, slot: i, what: s.type });
    if (this.isLocal) HK.emit('sfx', d.kind === 'food' ? 'eat' : 'cloth');
    return true;
  };
  // the Eat key and button: whatever is always safe first (rations, meat). Wild food may be deadly, and the key can't tell which: with nothing
  // else to eat it names what it would eat and asks for the logbook, and a second press eats it. (Food in your hands, eaten with a click, is
  // your own choice, as before.)
  P.eatKey = function () {
    if (this.act.type !== 'idle') return false;
    // (wild food the logbook has been opened at this match is no mystery any more: what it calls safe is as good as a ration)
    const read = this.isLocal && HK.Match.mine && HK.Match.mine.read, tox = HK.Match.toxic;
    let safe = null, wild = null;
    for (const g of [this.belt, this.pack]) if (g) for (const s of g) if (s && HK.ITEMS[s.type].kind === 'food') { if (!HK.ITEMS[s.type].forage) safe = safe || s; else if (!wild || (read && tox[wild.type] && !tox[s.type])) wild = s; }
    if (read && !safe && wild && !tox[wild.type]) safe = wild;
    if (safe || !wild) return this.consume('food', safe && safe.type);
    if (this.eatAsk === wild.type && HK.now() - this.eatAskT < 8000) { this.eatAsk = null; return this.consume('food', wild.type); }
    this.eatAsk = wild.type; this.eatAskT = HK.now();
    if (this.isLocal) HK.emit('msg', HK.t(!read ? '{food}: check the logbook first, some wild food is deadly. Eat again to eat it.' : tox[wild.type] === 2 ? '{food}: the logbook says it is DEADLY. Eat again only if you mean it.' : '{food}: the logbook says it makes you sick. Eat again to eat it.', { food: HK.t(HK.ITEMS[wild.type].name) }), 'bad');
    return false;
  };
  P.finishConsume = function (a) {
    const g = a.group ? this.pack : this.belt, s = g && g[a.slot];
    if (!s || s.type !== a.what) return;
    const d = HK.ITEMS[s.type];
    this.takeFromSlot(g, a.slot, 1);
    if (d.kind === 'food') {
      const tox = d.forage ? (HK.Match.toxic[s.type] || 0) : 0;
      if (this.isLocal) HK.emit('ate', a.what, tox, !!d.forage);
      this.hunger = Math.min(100, this.hunger + d.hunger);
      const mend = d.heal || (d.forage && !tox ? T.WILD_HEAL : 0); if (mend) this.hp = Math.min(T.HP, this.hp + mend);
      if (tox === 2) { this.poison = { t: T.POISON_DEADLY_TIME, dps: T.POISON_DEADLY_DPS, by: d.name }; if (this.isLocal) HK.emit('msg', HK.t('{food} — that was poisonous. Find charcoal root, fast.', { food: HK.t(d.name) }), 'bad'); }
      else if (tox === 1) { this.sickT = T.POISON_SICK_TIME; this.hunger = Math.max(0, this.hunger - d.hunger - 18); if (this.isLocal) HK.emit('msg', HK.t('{food} has made you sick.', { food: HK.t(d.name) }), 'bad'); }
      else if (this.isLocal) HK.emit('msg', HK.t('Ate {food}.', { food: HK.t(d.name).toLowerCase() }));
    } else if (d.kind === 'heal') { this.hp = Math.min(T.HP, this.hp + d.heal); if (this.isLocal) HK.emit('msg', HK.t('Bandaged.')); }
    else if (d.kind === 'cure') { const had = this.poison || this.sickT > 0; this.poison = null; this.sickT = 0; if (this.isLocal) HK.emit('msg', HK.t(had ? 'The charcoal root settles your stomach. The poison is gone.' : 'Nothing to cure.'), had ? 'good' : ''); }
  };
  P.stats = function (dt) {
    const a = this.act;
    // stamina comes back when you stop spending it (slower while guarding, hungry or tired)
    if (this.stamT > 0) this.stamT -= dt;
    else {
      let k = T.STAM_REGEN;
      if (a.type === 'guard') k *= 0.35;
      if (this.hunger <= 0) k *= 0.6;
      this.stamina = Math.min(this.maxStamina(), this.stamina + k * dt);
    }
    if (this.stamina > this.maxStamina()) this.stamina = this.maxStamina();
    if (this.comboT > 0) this.comboT -= dt;
    if (this.riposteT > 0) this.riposteT -= dt;
    if (this.frozen || HK.Match.phase !== 'play') return;
    this.hunger = Math.max(0, this.hunger - 100 / T.HUNGER_TIME * dt * (this.sprinting ? 1.4 : 1) * (this.isBot ? 0.7 : 1));
    if (this.hunger <= 0 && this.hp > T.STARVE_FLOOR) this.hurt(T.STARVE_DPS * dt, { kind: 'hunger', w: 'hunger' }, true);
    if (this.sleeping) {
      const k = HK.Sky.night > 0.5 ? T.REST_SLEEP_NIGHT : T.REST_SLEEP_DAY;
      this.rest = Math.min(100, this.rest + k * dt);
      if (this.hunger > 0) this.hp = Math.min(T.HP, this.hp + T.SLEEP_HEAL * clamp(1 - ((this.aloneT || 0) - 45) / 90, 0.2, 1) * dt);      // (less the longer nobody has seen you: match.js)
      if (this.rest >= 100 && this.isBot) this.wake();
    } else { this.rest = Math.max(0, this.rest - 100 / T.REST_TIME * dt); }
    if (this.poison) {
      this.poison.t -= dt;
      this.hurt(this.poison.dps * dt, { kind: 'poison', w: this.poison.by || 'poison' }, true);
      if (this.poison && this.poison.t <= 0) this.poison = null;
    }
    if (this.sickT > 0) this.sickT -= dt;
  };
  P.maxStamina = function () { return T.STAMINA * (this.rest < T.TIRED_AT ? 0.62 + 0.38 * this.rest / T.TIRED_AT : 1) * (this.sickT > 0 ? 0.7 : 1); };

  // ------------------------------------------------------------------ getting hurt
  // quiet = true for slow drains (hunger, poison, fog): no flinch, no hit effect
  P.hurt = function (dmg, cl, quiet) {
    if (!this.alive || dmg <= 0 || HK.Match.phase === 'end') return;      // (once it is won nothing hurts anybody any more)
    this.hp -= dmg;
    if (cl && cl.aid != null) { this.lastHitBy = cl.aid; this.lastHitW = cl.w || ''; this.lastHitT = HK.now(); }
    if (cl && cl.kind) { this.ouchK = cl.kind; this.ouchT = HK.Match.time(); }                     // (what last hurt me: a bot learns from it)
    const clung = !!this.climb;
    if (!quiet) { if (this.sleeping) this.wake(); if (this.climb) { this.climb = null; this.grounded = false; } }
    if (this.isLocal) HK.emit('hurt', dmg, quiet, cl);
    if (this.hp <= 0) { this.hp = 0; this.die(cl, clung); }
  };
  // (clung: they were climbing a trunk when the blow came, which knocks them off it)
  P.die = function (cl, clung) {
    if (!this.alive) return;
    clung = clung || !!this.climb;
    if (this.sleeping && this.isLocal) HK.emit('sleep', false);       // (the dark over the screen goes: there is a match to watch)
    const perch = !clung && W.perchOf(this.pos.x, this.pos.z, this.pos.y, PF.up);     // (up a tree: see PF)
    this.alive = false; this.sleeping = false; this.climb = null; this.deadT = 0; this.pf = null;
    // falls away from whoever struck the blow (mostly): onto the back if it came from in front. Whoever dies sitting or
    // lying on the ground (asleep, or getting up) slumps back where they are instead, onto the back (diedSat; rig.js)
    const ax = cl && cl.ax != null ? cl.ax - this.pos.x : 0, az = cl && cl.az != null ? cl.az - this.pos.z : 0, fr = Math.sin(this.yaw) * ax + Math.cos(this.yaw) * az;
    this.diedSat = this.lieK > 0.02;
    // (running hard, they mostly go on over forward, whichever way the blow came)
    const fv = Math.sin(this.yaw) * this.vel.x + Math.cos(this.yaw) * this.vel.z;
    this.lieSide = this.diedSat || clung ? 1 : fv > 3.5 && Math.random() < 0.85 ? -1 : Math.abs(fr) > 0.05 ? ((fr > 0) === (Math.random() < 0.8) ? 1 : -1) : (Math.random() < 0.5 ? 1 : -1);
    // (and not down into a rock, a log or a tree trunk: if the way they would go down is blocked and the other way isn't,
    // they go the other way; the head comes down about 1.7 m from where they stood, forward, or 1.4 m back)
    // (up a tree, only not into the trunk: going over the side of the limb is how they come down out of it)
    if (!this.diedSat && !clung) {
      const W = HK.World, fx = Math.sin(this.yaw), fz = Math.cos(this.yaw), y = this.pos.y, onTop = !perch && y > W.h(this.pos.x, this.pos.z) + 0.05;
      const blocked = s => {
        for (let d = 0.45; d <= (s < 0 ? 1.75 : 1.45); d += 0.25) for (let w = -0.3; w <= 0.31; w += 0.3) {
          const x = this.pos.x - s * fx * d - fz * w, z = this.pos.z - s * fz * d + fx * w, top = W.support(x, z, y + 2);
          if ((top > W.h(x, z) + 0.05 && top > y + 0.18) || (!w && W.nearestTree(x, z, 0.28))) return true;
          if (onTop && !w && top < y - 0.25) return true;     // (standing on a rock or a log: not over its edge, if they can help it)
        }
        return false;
      };
      if (blocked(this.lieSide) && !blocked(-this.lieSide)) this.lieSide = -this.lieSide;
    }
    if (clung) this.pfStart(1024 | 4096);
    else if (perch) {
      // (over the side of the limb they are going over to anyway; going straight out along it or in at the trunk, either)
      const ox = this.pos.x - perch.x, oz = this.pos.z - perch.z, ol = Math.hypot(ox, oz) || 1;
      const fx = -this.lieSide * Math.sin(this.yaw), fz = -this.lieSide * Math.cos(this.yaw), side = (fz * ox - fx * oz) / ol;
      this.pfStart(1024 | ((Math.abs(side) > 0.2 ? side > 0 : Math.random() < 0.5) ? 2048 : 0));
    }
    HK.Combat.setAct(this, 'dead', {});
    const direct = cl && cl.aid != null;
    const by = direct ? cl.aid : (this.lastHitBy != null && HK.now() - (this.lastHitT || 0) < 12000 ? this.lastHitBy : null);
    const w = direct ? (cl.w || '') : (cl && cl.w) || '';
    if (this.owned) { this.dropAll(); HK.Match.onDeath(this, by, w, cl ? cl.kind : ''); }
  };

  // ------------------------------------------------------------------ animation numbers shared by owned characters and ghosts
  P.animate = function (dt) {
    const sp = Math.hypot(this.vel.x, this.vel.z), a = this.act;
    // (in the air it holds what it was, so a leap off a run keeps its stride; see rig.js)
    const air = !this.grounded && !this.climb && !this.swimming;
    const moving = this.climb || this.swimming ? (sp > 0.2 ? 1 : 0) : (this.grounded ? clamp(sp / 1.5, 0, 1) : this.moveAmt);
    this.moveAmt = damp(this.moveAmt, moving, 12, dt);
    this.runAmt = damp(this.runAmt, clamp((sp - T.WALK) / (T.SPRINT - T.WALK), 0, 1), 8, dt);
    // One step is half a turn of gait. How far a step carries the body (stepL) grows with speed: a walk's short steps,
    // a run's long bounding ones (1.3 m at the usual pace, so the legs turn over about three times a second, not in a
    // scurry) and a sprint's longest (rig.js plants each foot for the part of the stride it is down); a little shorter
    // backing away or going sideways. A foot lands as gait passes a quarter turn (the right) or three quarters (the
    // left), which is when a footstep sounds.
    this.stepL = (sp < 2 ? lerp(0.6, 0.657, clamp((sp - 1.5) / 0.5, 0, 1)) : sp < T.WALK ? lerp(0.657, 1.3, (sp - 2) / (T.WALK - 2)) : lerp(1.3, 1.8, clamp((sp - T.WALK) / (T.SPRINT - T.WALK), 0, 1)))
      * (1 - (0.15 * clamp(-this.mvz, 0, 1) + 0.12 * Math.abs(this.mvx)) * clamp((sp - 2) / 2.3, 0, 1));
    if (!air) this.gait += sp * dt * Math.PI / this.stepL;      // in the air rig.js sets the legs for a leap
    // everyone else's footsteps, heard where they fall: a sprint carries, a walk less, a crouch hardly at all, and a foot
    // in the shallows splashes, and on ground a flood has just left squelches (yours are main.js's, straight to the ears)
    if (!this.isLocal && this.alive && this.grounded && !this.climb && !this.swimming && this.moveAmt > 0.5) {
      const ph = Math.floor(this.gait / Math.PI - 0.5);
      if (ph !== this.stepPh) {
        this.stepPh = ph;
        HK.emit('sfx', W.stepSound(this.pos.x, this.pos.z), this.pos.x, this.pos.y, this.pos.z, this.crouch ? 0.22 : 0.45 + 0.55 * this.runAmt);
      }
    }
    if (sp > 0.3) {
      const f = _f.set(Math.sin(this.yaw), 0, Math.cos(this.yaw));
      const fz = (this.vel.x * f.x + this.vel.z * f.z) / sp, fx = (this.vel.x * -f.z + this.vel.z * f.x) / sp;   // forward and right parts
      this.mvz = damp(this.mvz, fz, 14, dt); this.mvx = damp(this.mvx, fx, 14, dt);
    }
    this.crouchK = damp(this.crouchK, this.crouch ? 1 : 0, 12, dt);
    // In a bush. Crouched (or asleep) in a big one you are out of sight of anyone more than a few steps away (ai.js
    // see()), until a swing, a shot, a throw or a blow gives you away for a moment. Pushing through any bush shakes it
    // and rustles.
    const bu = this.alive && !this.climb && !this.swimming && !this.onPlat ? W.bushAt(this.pos.x, this.pos.z) : null;
    const hb = !bu || bu.s >= W.HIDE_S ? bu : W.bushAt(this.pos.x, this.pos.z, W.HIDE_S);
    if (a.type === 'attack' || a.type === 'loose' || a.type === 'throw' || a.type === 'recoil' || a.type === 'stagger' || a.type === 'flinch') this.showT = 2.5;
    else if (this.showT > 0) this.showT -= dt;
    this.concealed = !!hb && (this.crouch || this.sleeping) && !(this.showT > 0) && Math.hypot(this.pos.x - hb.x, this.pos.z - hb.z) < hb.s * W.HIDE_IN;
    this.hunkK = damp(this.hunkK || 0, this.concealed && this.crouch ? 1 : 0, 6, dt);       // hunkered down lower, under the top of the leaves
    if (this.concealed && this.isLocal && !HK.hideTold) { HK.hideTold = true; HK.emit('msg', HK.t('Hidden in the bush. Keep still and they will walk right past; moving gives you away up close, and so does a blow.'), 'good'); }
    if (bu && sp > 0.7) {
      W.shakeBush(bu, dt * (sp > 3 ? 3 : 1.6));
      this.rustleT = (this.rustleT || 0) - dt;
      if (this.rustleT <= 0) { this.rustleT = sp > 3 ? 0.3 : 0.55; HK.emit('sfx', 'rustle', this.pos.x, this.pos.y + 0.6, this.pos.z); }
    }
    this.airK = damp(this.airK, this.grounded || this.climb || this.swimming ? 0 : 1, 10, dt);
    // lying down to sleep is sitting down and then lying back, at an even pace (rig.js); getting up, the other way round
    if (this.alive) { this.dying = false; this.buckleK = 0; this.flingK = 0; this.lieK = this.sleeping ? Math.min(1, this.lieK + dt / T.LIE_DOWN) : Math.max(0, this.lieK - dt / T.GET_UP); }
    else {
      // a death: the knees give first, then the body topples, slowly and then faster, and lands with a jolt
      if (!this.dying) { this.dying = true; this.lie0 = this.lieK; }
      const t = this.deadT, u = clamp((t - 0.12) / 0.5, 0, 1), land = t - 0.62, l0 = this.lie0;
      let k = u * u;
      if (land > 0) k = 1 - 0.07 * Math.exp(-land * 8) * Math.abs(Math.sin(land * 14));
      this.lieK = l0 + (1 - l0) * k;
      this.buckleK = this.diedSat ? 0 : (1 - l0) * HK.smooth(0, 0.2, t);
      this.flingK = this.diedSat ? 0 : (1 - l0) * Math.sin(Math.PI * u) * (land > 0 ? 0 : 1);
    }
    this.swimK = damp(this.swimK, this.swimming ? 1 : 0, 6, dt);
    this.climbK = damp(this.climbK, this.climb ? 1 : 0, 10, dt);
    this.sprintK = damp(this.sprintK, this.sprinting ? 1 : 0, 9, dt);
    this.bowK = damp(this.bowK, (a.type === 'draw' || a.type === 'loose' || this.aiming || this.rlP < 1) && this.item === 'bow' ? 1 : 0, 12, dt);     // (kept up through the next arrow: rig.js's c.rlP)
    this.flinchK = Math.max(0, this.flinchK - dt * (this.flinchR || 4.2));
    this.flashK = Math.max(0, this.flashK - dt * 9);
    this.kickK = Math.max(0, this.kickK - dt * 5);
    Rig.solve(this, dt);
    // where the blade has just been, for the ribbon it leaves in the air (fx.js)
    const tr = this.trail || (this.trail = []);
    if (a.type === 'attack' && a.t >= a.w - 0.03 && a.t <= a.w + a.r + 0.03 && this.item !== 'bow') {
      const s = tr.length >= 11 ? tr.shift() : { a: V(), b: V(), t: 0 };
      s.a.copy(this.wp.b0).lerp(this.wp.b1, 0.55); s.b.copy(this.wp.b1); s.t = 0;
      tr.push(s);
    }
    for (let i = 0; i < tr.length; i++) tr[i].t += dt;
    while (tr.length && tr[0].t > 0.17) tr.shift();
  };

  // ------------------------------------------------------------------ match start
  P.reset = function (x, y, z, yaw) {
    this.pos.set(x, y, z); this.ppos.set(x, y, z); this.vel.set(0, 0, 0); this.yaw = yaw; this.pitch = 0;
    this.alive = true; this.hp = T.HP; this.stamina = T.STAMINA; this.hunger = 100; this.rest = 100; this.poison = null; this.sickT = 0;
    this.belt = [null, null, null, null]; this.pack = null; this.sel = 0; this.arrowsN = 0; this.hasPack = false; this.item = null;
    this.aloneT = 0; this.stay = null; this.called = null; this.freed = null; this.foughtT = -1e9; this.climb = null; this.sleeping = false; this.swimming = false; this.crouch = false; this.grounded = true; this.kills = 0; this.deadT = 0;
    this.lieK = 0; this.diedSat = false; this.pf = null; this.dead0 = null; this.deathSeen = false; this.lastHitBy = null; this.hidden = false; this.concealed = false; this.showT = 0; this.wp.fresh = false;
    this.act = { type: 'idle', t: 0, seq: ++this.actSeq, t0: HK.now() };
    this.changed();
  };
})();
