/* WWII: Ironwing units: AI aircraft, ships, airfields and ground targets, and the gameplay volumes everything is tested
   against (hit spheres for aircraft, oriented boxes for hulls and buildings, deck rectangles for landing).
   AI aircraft fly a kinematic model in the fixed step (they turn toward where they want to go, limited by a g load in
   TUNING.ai, and bank into the turn); the player's aircraft has the full flight model (flight.js).
   Roles: 'fighter' (hunts enemy aircraft, wingmen also keep formation on you), 'bomber' (level bombing from height),
   'torpedo' (drops low and runs in on a ship), 'dive' (climbs high and dives on its target). Bombers carry gunners. */
(function () {
  'use strict';
  const T = IW.TUNING, A = T.ai, V3 = THREE.Vector3, Q = THREE.Quaternion, deg = IW.deg;
  const U = IW.units = { planes: [], ships: [], structures: [], targets: [], airfields: [] };
  const tA = new V3(), tB = new V3(), tC = new V3(), UPW = new V3(0, 1, 0), mB = new THREE.Matrix4(), tq = new Q();
  const diff = () => IW.diff();
  const aaAim = () => diff().aaAim * (IW.mission.def && IW.mission.def.aa || 1);      // a mission can have gentler gunners (`aa`)
  function segSphere(p0, p1, c, r) {
    const dx = p1.x - p0.x, dy = p1.y - p0.y, dz = p1.z - p0.z, fx = p0.x - c.x, fy = p0.y - c.y, fz = p0.z - c.z;
    const a = dx * dx + dy * dy + dz * dz, b = 2 * (fx * dx + fy * dy + fz * dz), cc = fx * fx + fy * fy + fz * fz - r * r;
    if (cc < 0) return 0; const disc = b * b - 4 * a * cc; if (disc < 0 || a < 1e-9) return -1;
    const t = (-b - Math.sqrt(disc)) / (2 * a); return t >= 0 && t <= 1 ? t : -1;
  }
  // segment against a box given in an object's local frame (toLocal converts a world point)
  function segBox(l0, l1, hx, y0, y1, hz) {
    let t0 = 0, t1 = 1; const d = [l1.x - l0.x, l1.y - l0.y, l1.z - l0.z], o = [l0.x, l0.y, l0.z], mn = [-hx, y0, -hz], mx = [hx, y1, hz];
    for (let i = 0; i < 3; i++) {
      if (Math.abs(d[i]) < 1e-9) { if (o[i] < mn[i] || o[i] > mx[i]) return -1; continue; }
      let a = (mn[i] - o[i]) / d[i], b = (mx[i] - o[i]) / d[i]; if (a > b) { const t = a; a = b; b = t; }
      t0 = Math.max(t0, a); t1 = Math.min(t1, b); if (t0 > t1) return -1;
    }
    return t0;
  }
  // the player is a target like any other aircraft
  const P = IW.player;
  P.isPlane = true; P.radius = 8;
  P.test = function (p0, p1) { let best = -1; for (const [c, r] of P.hitSpheres()) { const t = segSphere(p0, p1, c, r); if (t >= 0 && (best < 0 || t < best)) best = t; } return best; };

  U.clear = function () {
    U.planes.length = U.ships.length = U.structures.length = U.targets.length = U.airfields.length = 0;
    U.planes.push(P); U.targets.push(P);
  };
  U.alive = tag => U.targets.filter(e => e.alive && e.tag === tag).length;
  U.byTag = tag => U.targets.filter(e => e.tag === tag);

  /* A raid: everything that comes in one attack, its bombers and their fighters (U.newRaid; a wave from two sides is one raid). It is
     `met` while you are up: in the air, with a hand on the controls (U.meet). But flying is not fighting: when two raids with bombers in a row have gone by
     without a shot from you near any of theirs (mission.flags.quiet, U.fought), the next is met only once you fire or hit one of its aircraft,
     so circling over the field wins nothing either.
     Until then nobody does your job for you, on any difficulty: its bombers take careful aim, their hits on our ships count half as much again,
     and our guns and your wingmen wound them but turn back one bomber in four, no more, and finish nobody (AIPlane.damage, attacker).
     A raid you have met can still get through, and then it costs you: its bombers aim just as well, but all of them together take no more than
     `cost`, a share of what they attack (TUNING.ai.raidCost), and each bomber that never drops takes its part of that with it (toll).
     They are there to be stopped: they hold their course, one hit hard by you lets its bombs go into the sea and turns back (TUNING.ai.turn), and
     when that is the one in front (lead(), marked on the HUD) while none has dropped yet, another gives up with it.
     Your side follows your lead there too: until you have hit one of its bombers yourself (yours) they turn back one in four at most.
     n: its bombers; dropped: how many of them got their load away; over: the mission has
     done with it (hud.js then marks those flying home no more). hits: how many of its bombs and torpedoes did harm; paid: how many of those that dropped were
     shot down for it (both only for the words: a raid is not "beaten off" in the moment its torpedo goes in, nor has one whose bombers all fell got away with it). coming(): bombers still on the way in with their load; falling(): bombs
     and torpedoes of theirs not down yet; stopped(): at least half of its bombers never got to drop. */
  U.newRaid = function () {
    const r = { met: false, fought: false, n: 0, turned: 0, dropped: 0, over: false, yours: false, gun: A.raidGun[IW.mission.diff], cost: A.raidCost, spent: 0, hits: 0, paid: 0, leader: null }, own = L => L.filter(b => b.owner && b.owner.raid === r).length;
    r.coming = () => U.planes.filter(e => e.raid === r && e.alive && e.role !== 'fighter' && e.st !== 'egress'); r.lead = () => { const L = r.coming(); return r.leader && L.includes(r.leader) ? r.leader : r.leader = L[0] || null; }; r.falling = () => own(IW.combat.bombs) + own(IW.combat.torps); r.stopped = () => r.dropped * 2 <= r.n; r.end = () => { r.over = true; if (!r.fought && r.n) IW.mission.flags.quiet = (IW.mission.flags.quiet || 0) + 1; }; return r;
  };
  // what a hit by one of a raid's bombers takes off e: no more than the raid still has to give. whole: the health of all it is after
  // (a raid of fighters only, Scramble's first waves, has nothing to give and no bombers to share it among, n is 0: a stray hit of theirs counts as it is)
  const toll = (e, from, a, whole) => { const r = from && from.raid; if (!r) return a; if (r.met && r.n) { a = Math.max(0, Math.min(a, e.hp, r.cost * whole * r.dropped / r.n - r.spent)); r.spent += a; } if (a > whole * 0.004) r.hits++; return a; };
  U.meet = function () { if (P.grounded || !P.alive || P.hands > 20 || IW.mission.flags.quiet >= 2) return; for (const e of U.planes) if (e.raid) e.raid.met = true; };
  U.fought = function () { if (P.grounded || !U.planes.some(e => e.team === 'red' && e.alive && e.pos.distanceTo(P.pos) < A.shot)) return; IW.mission.flags.quiet = 0; for (const e of U.planes) if (e.raid && !e.raid.over) e.raid.met = e.raid.fought = true; };

  // ================================================================ aircraft
  const SPHERES = { fighter: [[0, 0, 0, 1.8], [3.6, 0, 0.4, 1.5], [-3.6, 0, 0.4, 1.5], [0, 0, -3.8, 1.3]], raider: [[0, 0, 0, 1.8], [3.4, 0, 0.4, 1.5], [-3.4, 0, 0.4, 1.5], [0, 0, -3.6, 1.3]],
    bomber: [[0, 0, 2, 2.6], [0, 0, -3, 2.2], [6, 0.2, 0.6, 2.4], [-6, 0.2, 0.6, 2.4], [0, 0.4, -7, 1.8]], heron: [[0, 0, 2, 2.5], [0, 0, -3, 2.1], [6, 0.8, 0.6, 2.3], [-6, 0.8, 0.6, 2.3], [0, 0.4, -7, 1.7]],
    jet: [[0, 0, 0.5, 1.8], [3.3, 0, -0.6, 1.4], [-3.3, 0, -0.6, 1.4], [0, 0.2, -4.2, 1.3]], ejet: [[0, 0, 0.5, 1.8], [3.4, -0.2, -0.6, 1.5], [-3.4, -0.2, -0.6, 1.5], [0, 0.2, -4.0, 1.3]], torpedo: [[0, 0, 0, 2], [4.2, -0.3, 0.4, 1.7], [-4.2, -0.3, 0.4, 1.7], [0, 0, -4.4, 1.4]], dive: [[0, 0, 0, 2], [3.8, -0.3, 0.4, 1.6], [-3.8, -0.3, 0.4, 1.6], [0, 0, -4.2, 1.4]] };
  const HILL = 60, SKIM = 10;      // m a fighter means to keep over a hill in his way (clearHills), and the least he ever has over one (skim)
  const ROLLOUT = 2.6;      // radians a second: how quickly it rolls upright after going over the top
  class AIPlane {
    constructor(o) {
      Object.assign(this, { role: 'fighter', team: 'red', skill: 1, hpK: 1 }, o);
      this.kind = o.kind || (this.team === 'blue' ? 'fighter' : 'raider');
      this.isPlane = true; this.alive = true; this.falling = false;
      this.big = this.kind === 'bomber' || this.kind === 'heron'; this.jet = this.kind === 'jet' || this.kind === 'ejet'; this.sk = this.jet ? 1.5 : 1;      // sk: a jet does everything half as fast again
      this.pos = o.pos.clone(); this.dir = (o.dir || new V3(0, 0, 1)).clone().normalize(); this.speed = o.speed || (this.role === 'fighter' ? A.fighterSpeed : o.raid ? A.raidSpeed : A.bomberSpeed);
      this.vel = this.dir.clone().multiplyScalar(this.speed); this.bank = 0; this.q = new Q(); this.prev = this.pos.clone(); this.prevQ = new Q();
      this.maxHp = this.hp = this.role === 'drone' ? 22 : (this.role === 'fighter' || this.role === 'ferry' ? A.fighterHp : this.role === 'bomber' ? A.bomberHp : this.role === 'torpedo' ? A.torpHp : A.diveHp) * this.hpK;
      if (this.role === 'drone' || this.role === 'scout') this.speed = this.droneSpeed || 85;
      this.radius = this.big ? 12 : 8;
      this.model = IW.art.plane(this.kind, this.team, false); IW.world.world.add(this.model.root);
      this.st = 'cruise'; this.stT = 0; this.tgt = null; this.retarget = Math.random(); this.burst = 0; this.pause = Math.random(); this.gunN = 0; this.smokeT = 0;
      this.gunners = (IW.art.TYPES[this.kind].gunners || []).map(g => ({ o: new V3(g[0], g[1], g[2]), cd: Math.random() }));
      this.payload = this.role === 'bomber' ? 4 : this.role === 'torpedo' || this.role === 'dive' ? 1 : 0;
      this.orient();
      this.prev.copy(this.pos); this.prevQ.copy(this.q);
    }
    // which way up it is: level (wings to the horizon), turned by its bank. Over the top of a loop, or out of a dive past the vertical, "level" is
    // suddenly the other way up: with dt it keeps the way up it had (`top`, carried along with the nose) and rolls out of it, as a pilot does,
    // instead of being upright again in one frame. Without dt it is simply level: a new place.
    orient(dt) {
      const f = this.dir, flat = 1 - f.y * f.y, up = tA.copy(UPW).addScaledVector(f, -f.y); if (up.lengthSq() < 1e-4) up.set(0, 0, 1).addScaledVector(f, -f.z); up.normalize();
      if (!this.top) this.top = up.clone();
      else if (!dt) this.top.copy(up);
      else {
        const top = this.top.addScaledVector(f, -this.top.dot(f)); if (top.lengthSq() < 1e-4) top.copy(up); top.normalize();
        const off = Math.atan2(tB.crossVectors(top, up).dot(f), top.dot(up));      // how far it is from level, about the nose; nose straight up or down there is no level to roll to
        top.applyAxisAngle(f, off * Math.min(1 - Math.exp(-7 * dt), ROLLOUT * dt * Math.min(1, flat * 3) / Math.max(1e-6, Math.abs(off)))); up.copy(top);
      }
      const x = tB.crossVectors(up, f).normalize(); mB.makeBasis(x, up, f); this.q.setFromRotationMatrix(mB);
      tq.setFromAxisAngle(tC.set(0, 0, 1), this.bank); this.q.multiply(tq);
    }
    spheres() { const out = []; for (const s of SPHERES[this.kind]) out.push([new V3(s[0], s[1], s[2]).applyQuaternion(this.q).add(this.pos), s[3]]); return out; }
    test(p0, p1) { if (this.falling) return -1; let best = -1; for (const [c, r] of this.spheres()) { const t = segSphere(p0, p1, c, r * (this.team === 'red' && IW.mission.diff === 0 ? 1.25 : 1)); if (t >= 0 && (best < 0 || t < best)) best = t; } return best; }
    damage(a, from, kind, point) {
      if (!this.alive || this.role === 'drone' && !(from && from.isPlayer)) return;      // the target drones are yours to hit
      // where the smoke trail starts (visual only): the first hit's spot in the aircraft's own frame, else the engine
      if (!this.smokeAt) this.smokeAt = point ? point.clone().sub(this.pos).applyQuaternion(tq.copy(this.q).invert()).clampLength(0, this.big ? 7 : 4) : new V3(0, 0, 3);
      if (this.raid && from && from.isPlayer) { this.raid.met = this.raid.fought = true; if (this.role !== 'fighter') this.raid.yours = true; IW.mission.flags.quiet = 0; }
      const own = this.raid && !(this.raid.met && (this.raid.yours || this.role === 'fighter')) && this.team === 'red' && from ? this.raid : null;
      if (this.tough && from && !from.isPlayer) a *= this.tough;      // tough: how much of the AI's fire an escorted aircraft feels (so an escort lasts minutes, not seconds)
      if (this.team === 'red' && from && from.isPlane) a *= !from.isPlayer ? diff().hitWing : this.role === 'fighter' ? diff().hitYou : 1;
      // a raid you have not met, or a bomber of one you have not hit yet: this one is badly hit, but it flies on (unless it is the one in four that turns back)
      if (own && !this.turned && this.hp - a <= this.maxHp * A.lame) {
        if (this.role === 'fighter' || own.turned >= Math.round(own.n / 4)) { this.hp = Math.min(this.hp, this.maxHp * A.lame + 1); this.lastHit = from; return; }
        own.turned++; this.turned = true;
      }
      // the finish is yours: on Recruit and Regular whatever anyone else does to an enemy aircraft stops short of killing it.
      // It is lame then: out of the fight, slow and smoking, and they leave it to you (lameStep)
      if (this.team === 'red' && from && !from.isPlayer && IW.mission.diff < 2) {
        if (this.lame) return; const left = this.maxHp * A.lame;
        // two are waiting for you already: the rest they only keep busy, unless it is after an aircraft you are escorting
        if (!IW.mission.wards.includes(this.tgt) && U.planes.filter(e => e.lame && e.alive).length >= A.queue) a *= 0.1;
        if (this.hp - a <= left) { this.hp = Math.min(this.hp, left); this.lame = from; this.lameT = 0; this.lastHit = from; if (this.role === 'fighter') { this.st = 'lame'; this.tgt = null; this.wait = false; } else { this.payload = 0; this.st = 'egress'; this.stT = 0; }      // a bomber lets its bombs go and turns for home
          IW.emit('lame', this, from); return; }
      }
      this.hp -= a; this.lastHit = from; if (this.role === 'fighter' && Math.random() < 0.08 * a && this.st !== 'evade' && !this.lame) this.evade();
      const led = this.raid && this.payload > 0 && !this.dropped && !this.raid.dropped && this.raid.lead() === this;
      if (this.hp <= 0) this.die(from);
      else if (this.raid && from && from.isPlayer && this.payload > 0 && !this.dropped && this.hp < this.maxHp * A.turn) this.turnBack();
      if (led && this.raid.yours && (!this.alive || !this.payload)) { const w = this.raid.coming().sort((x, y) => x.pos.distanceTo(this.pos) - y.pos.distanceTo(this.pos))[0]; if (w) w.turnBack(); }
    }
    turnBack() { this.payload = 0; this.st = 'egress'; this.stT = 0; IW.emit('turnedBack', this); }      // its bombs go into the sea, and it makes for home
    die(from) {
      if (this.dropped && this.raid) this.raid.paid++;
      this.alive = false; this.falling = true; this.fallT = 0; this.spin = (Math.random() < 0.5 ? -1 : 1) * (1.5 + Math.random() * 2);
      IW.fx.explode(this.pos, this.big ? 1.4 : 0.9, 'air');
      IW.fx.debris(this.pos, this.vel, this.big ? 7 : 4, this.big ? 1.2 : 0.8, 'air');
      // a wing panel may tear off (the model is mirrored for half of these, so it can be either wing); the wreck then
      // rolls toward the missing wing and spirals down. Visual only: the kill has already counted.
      const br = IW.art.breakup && IW.art.breakup(this.model, this.vel, IW.forceBreak || Math.random() < (this.big ? 0.45 : 0.6));
      if (br) { this.lostWing = br.side; this.spin = br.side * (2.6 + Math.random() * 1.6); this.smokeAt = br.at; }
      else if (!this.smokeAt) this.smokeAt = new V3(0, 0, 3);
      this.trailSt = {};
      IW.emit('kill', this, from);
    }
    // lame (see damage): it goes in by itself in the end, and its killer is whoever crippled it, so nothing ever waits on it;
    // hardly while you are near, though
    lameStep(dt) { this.lameT += P.alive && !P.safe && this.pos.distanceTo(P.pos) < 2200 ? dt * 0.25 : dt; if (this.lameT > A.lameFor) this.die(this.lame); }
    // ------------------------------------------------------------ the brain
    think(dt) {
      this.stT += dt; this.retarget -= dt;
      const R = this.role;
      let want = null, speed = R === 'fighter' ? A.fighterSpeed : R === 'torpedo' ? A.torpSpeed : A.bomberSpeed;
      if (R === 'drone' || R === 'scout') { if (this.quit) { if (this.pos.distanceTo(P.pos) > 6500) this.gone = true; return [this.quit.clone().setY(IW.clamp((900 - this.pos.y) / 700, -0.1, 0.3)).normalize(), 130]; } const c = this.home, to = this.pos.clone().sub(c); to.y = 0; const r = to.length() || 1; const tang = new V3(-to.z, 0, to.x).multiplyScalar(1 / r); want = tang.addScaledVector(to, -(r - this.ring) / r / 300).normalize(); want.y = IW.clamp((this.alt - this.pos.y) / 200, -0.2, 0.2); want.normalize(); speed = this.droneSpeed || 85; }
      else if (R === 'ferry') {
        // a flight being delivered: it flies its route (points with heights) and does nothing else; at the last point it has
        // arrived, or, given a runway (landOn), it lands there (landStep)
        const w = this.route[0], to = w.clone().sub(this.pos);
        if (Math.hypot(to.x, to.z) < 600) { if (this.route.length > 1) this.route.shift(); else if (this.landOn) { this.st = 'land'; } else if (!this.arrived) { this.arrived = true; this.gone = true; IW.emit('arrived', this); } }
        to.y = IW.clamp(w.y - this.pos.y, -1, 1) * Math.hypot(to.x, to.z) * 0.12; want = to.normalize(); speed = this.cruise || 150;
      }
      else if (R === 'fighter') { const r = this.fighter(dt); want = r[0]; speed = r[1]; }
      else { const r = this.attacker(dt); want = r[0]; speed = r[1]; }
      // never into the sea or a hill
      const ahead = this.pos.clone().addScaledVector(this.dir, Math.max(150, this.speed * 3));
      const floor = Math.max(this.low ? 18 : A.floor, IW.world.landAt(ahead.x, ahead.z) + (this.low ? 40 : 120), IW.world.landAt(this.pos.x, this.pos.z) + (this.low ? 30 : 90));
      const margin = this.low ? 10 : 60;
      if (this.pos.y < floor + margin && want.y < 0.25) { want.y = Math.max(want.y, IW.clamp((floor + margin - this.pos.y) / 120, 0, 0.7)); want.normalize(); }
      if (R === 'fighter') this.clearHills(want);
      if (this.pos.y > 4200 && want.y > 0) { want.y = 0; want.normalize(); }
      return [want, speed];
    }
    // a fighter looks ten seconds on, along his nose and the way he wants to go (ten times a second), and starts up in time for a hill: `climb` is the
    // steepest rise that clears what is there. drop: the height he still loses before he is level, so he comes out of a dive above it as well.
    // No chance in it: where no hill is near, every fighter flies exactly as if this were not here
    clearHills(want) {
      if ((this.lookN = (this.lookN || 0) - 1) <= 0) {
        this.lookN = 6; this.climb = -9; const p = this.pos, y = this.dir.y, r = this.speed / (this.turn || 0.3), drop = y < 0 ? r * (1 - Math.sqrt(Math.max(0, 1 - y * y))) : 0;
        for (const v of [this.dir, want]) {
          const h = Math.max(0.01, Math.hypot(v.x, v.z)); for (let t = 0; t <= 10; t++) {
            const d = this.speed * t, land = IW.world.landAt(p.x + v.x / h * d, p.z + v.z / h * d); if (land > 0 && p.y < land + HILL + drop) this.climb = Math.max(this.climb, (land + HILL + drop - p.y) / Math.max(d, this.speed * 0.5));
          }
        }
      }
      if (this.climb > -9) { const c = this.climb + 0.1, h = Math.hypot(want.x, want.z); if (want.y < c * h) { if (h < 0.05) want.set(this.dir.x, 0, this.dir.z); want.setY(0).normalize().setY(c).normalize(); } }
    }
    evade() { this.st = 'evade'; this.stT = 0; this.evDur = 2.2 + Math.random() * 2; const s = Math.random() < 0.5 ? 1 : -1; this.evAxis = new V3().crossVectors(this.dir, UPW).normalize().multiplyScalar(s).add(new V3(0, Math.random() - 0.4, 0)).normalize(); }
    pickTarget() {
      if (this.sent) { if (this.sent.alive && !this.sent.safe && this.sent.pos.distanceTo(this.pos) > 1500) { this.tgt = this.sent; this.wait = false; this.retarget = 1; return; } this.sent = null; }      // on his way to meet somebody far off (M.behind)
      let best = null, bd = this.team === 'blue' ? 5200 : 6500; this.wait = false;
      // only so many fighters press home on you at once (TUNING.diff.onYou); the rest take your wingmen, or circle and wait
      const full = this.team === 'red' && U.planes.filter(e => e !== this && e.alive && e.team === 'red' && e.role === 'fighter' && e.tgt === P && !e.wait && !(e.sent && e.pos.distanceTo(P.pos) > 2600)).length >= diff().onYou;      // (one who is still on his way to you holds nobody else off)
      // your wingmen cover you (Recruit, Regular): fighters first, and only near you, so what they cripple is in your reach. They
      // leave you only for a bomber about to reach its target, for whoever is after an aircraft you are escorting, or while
      // you are on the deck
      const cover = this.leader === P && P.alive && !P.safe && !P.grounded && IW.mission.diff < 2;
      for (const e of U.planes) {
        if (!e.alive || e.team === this.team || e.safe || e.lame || e.role === 'scout') continue;      // (a scout is yours to catch)
        let d = e.pos.distanceTo(this.pos);
        if (cover) {
          const t = e.role !== 'fighter' && e.st !== 'egress' && e.target && (e.target.pos || e.target), close = t && Math.hypot(t.x - e.pos.x, t.z - e.pos.z) < 4000 || e.tgt && IW.mission.wards.includes(e.tgt);
          if (!close && e.pos.distanceTo(P.pos) > A.cover) continue; if (e.role !== 'fighter' && !close) d *= 2;
        } else
        if (this.escort && this.escort.alive && e.pos.distanceTo(this.escort.pos) > 3500) d += 2500;   // escorts stay near their bombers
        if (this.team === 'blue' && e.role && e.role !== 'fighter') d *= 0.7;                          // wingmen go for the bombers first
        if (cover && e.tgt === P && !e.wait) d *= 0.5;                                                 // covering you: before anyone, whoever is on you
        if (e.isPlayer && this.team === 'red') d *= diff().seek;                                       // better pilots go for the leader rather than whoever is nearest
        if (e.isPlayer && full) d += 5000;
        if (this.hunt && e.tag === this.hunt) d *= 0.3;                                                // sent after one flight (interceptors after the bombers you escort)
        if (d < bd || (e.isPlayer && full && !best && d < bd + 5000)) { bd = d; best = e; }
      }
      this.wait = full && best === P;
      this.tgt = best; this.retarget = 1.2 + Math.random();
    }
    fighter(dt) {
      // quit (a direction): it has broken off and is going home at full speed; gone once it is far from you
      if (this.lame) {      // limping (whatever else it was told): slow, nearly straight and sinking, so it is an easy chase even from low down; it bends back only when it is getting out of your reach
        const to = P.pos.clone().sub(this.pos).setY(0), d = to.length() || 1, w = this.dir.clone().setY(0).normalize().applyAxisAngle(UPW, 0.12 * Math.sin(this.lameT * 0.9)); if (d > 1900) w.addScaledVector(to, 0.8 / d);
        w.normalize(); w.y = IW.clamp((280 - this.pos.y) / 900, -0.2, 0.1); return [w.normalize(), 92 * this.sk];
      }
      if (this.quit) { if (this.pos.distanceTo(IW.player.pos) > 6500) this.gone = true; const d = this.quit.clone(); d.y = IW.clamp((1600 - this.pos.y) / 700, -0.1, 0.3); return [d.normalize(), 175 * this.sk]; }
      if (this.retarget <= 0 || (this.tgt && (!this.tgt.alive || this.tgt.safe || this.tgt.lame))) this.pickTarget();
      const D = diff();
      if (this.st === 'evade') {
        if (this.stT > this.evDur) this.st = 'attack';
        return [this.dir.clone().addScaledVector(this.evAxis, 1.6).normalize(), A.chase * this.sk];
      }
      if (this.st === 'extend') {
        if (this.stT > 2.6) this.st = 'attack';
        return [this.extDir, A.chase * this.sk];
      }
      if (this.tgt === P && this.team === 'red' && U.cover(this)) { if ((this.under = (this.under || 0) + dt) > T.autoland.drive[IW.mission.diff]) { this.under = 0; this.tgt = null; this.retarget = 9; this.evade(); return [this.dir.clone(), A.chase * this.sk]; } }      // the deck's guns have him in their sights: he leaves you to it for a while
      const t = this.tgt;
      if (!t) {
        // no one to fight: keep formation (wingmen), escort, or fly the patrol route
        if (this.leader && this.leader.alive) {
          const L = this.leader, f = L.isPlayer ? L.fwd() : L.dir, side = new V3().crossVectors(f, UPW).normalize();
          const slot = L.pos.clone().addScaledVector(side, this.slot[0]).addScaledVector(f, this.slot[2]); slot.y += this.slot[1];
          const to = slot.clone().addScaledVector(f, 120).sub(this.pos); const d = to.length();
          const ls = L.isPlayer ? Math.max(70, IW.player.speed) : L.speed;
          return [to.normalize(), IW.clamp(ls + (slot.distanceTo(this.pos) > 60 ? 30 : 0) * Math.sign(f.dot(slot.clone().sub(this.pos))), 60, 190 * this.sk)];
        }
        if (this.escort && this.escort.alive) { const e = this.escort; const p = e.pos.clone().addScaledVector(e.dir, 300); p.y += 250 + this.slotH; return [p.sub(this.pos).normalize(), e.speed + (p.distanceTo(this.pos) > 500 ? 40 : 15)]; }
        if (this.home) { const p = this.home.clone(); p.y = 1200; const to = p.sub(this.pos); if (to.length() < 600) return [this.dir.clone().applyAxisAngle(UPW, 0.35 * dt * 4).setY(0).normalize(), 120 * this.sk]; return [to.normalize(), 130 * this.sk]; }
        return [this.dir.clone().setY(this.pos.y < 900 ? 0.15 : 0).normalize(), 130 * this.sk];
      }
      // waiting its turn: a wide circle round you, out of gun range
      if (this.wait) {
        const r = this.pos.clone().sub(t.pos).setY(0), d = r.length() || 1; r.multiplyScalar(1 / d);
        const w = new V3(-r.z, 0, r.x).multiplyScalar(this.dir.x * -r.z + this.dir.z * r.x >= 0 ? 1 : -1).addScaledVector(r, IW.clamp((1300 - d) / 500, -1.5, 1.5)); w.y = IW.clamp((t.pos.y + 250 - this.pos.y) / 500, -0.3, 0.3);
        if (this.stT > 1.5 && d < 700 && Math.random() < dt * this.skill && t.isPlayer && t.fwd().angleTo(this.pos.clone().sub(t.pos).normalize()) < 12 * deg) this.evade();
        return [w.normalize(), 125 * this.sk];
      }
      // lead pursuit with the guns' flight time
      const rv = t.vel.clone().sub(this.vel), tt = IW.intercept(this.pos, t.pos, rv, T.guns.speed) || 0.5;
      const lead = t.pos.clone().addScaledVector(t.vel, Math.min(tt, 2)); lead.y += 0.5 * T.g * tt * tt;
      const to = lead.clone().sub(this.pos), dist = t.pos.distanceTo(this.pos), dirT = to.clone().normalize();
      const ang = this.dir.angleTo(dirT);
      // overshoot: break away instead of ramming
      if (dist < 180 && ang < 40 * deg && this.dir.dot(t.vel.clone().normalize()) < 0.6) { this.st = 'extend'; this.stT = 0; this.extDir = this.dir.clone().add(new V3((Math.random() - 0.5) * 1.2, 0.5, (Math.random() - 0.5) * 1.2)).normalize(); }
      // someone on my tail?
      if (this.stT > 2 && Math.random() < dt * (this.team === 'red' ? D.react : 0.35) * this.skill) {
        for (const e of U.planes) { if (!e.alive || e.team === this.team) continue; const d = e.pos.distanceTo(this.pos); if (d > 700) continue; const ef = e.isPlayer ? e.fwd() : e.dir; if (ef.angleTo(this.pos.clone().sub(e.pos).normalize()) < 12 * deg) { this.evade(); break; } }
      }
      // fire when the lead point is in the gun cone
      this.burst -= dt;
      if (dist < A.fireRange && ang < A.fireCone * deg * (1.2 + (1 - D.aiAim) * 0.6)) {
        if (this.burst > -1.3) {
          if (this.burst < 0) this.burst = 1.1 + Math.random() * 0.6;
          this.gunTick = (this.gunTick || 0) + dt;
          const rate = 1 / 26;
          while (this.gunTick > rate) {
            this.gunTick -= rate; this.gunN++;
            const err = 0.012 / (this.team === 'blue' ? 1.05 : D.aiAim) * (t.isPlayer ? 1.2 : 1), d = dirT.clone(); d.x += (Math.random() - 0.5) * err * 2; d.y += (Math.random() - 0.5) * err * 2; d.z += (Math.random() - 0.5) * err * 2; d.normalize();
            const side = new V3(-1, 0, 0).applyQuaternion(this.q), o = this.pos.clone().addScaledVector(side, this.gunN % 2 ? 2.2 : -2.2).addScaledVector(this.dir, 2);
            IW.combat.shoot(o, d, this, T.guns.speed, T.guns.dmg * (t.isPlayer ? 0.9 : 1), this.gunN % 3 === 0);
            if (this.gunN % 6 === 0) IW.audio.gun(o, false);
          }
        }
      } else if (this.burst < -1.3) this.burst = 0;
      const sp = dist > 900 ? A.chase * this.sk : IW.clamp(t.isPlayer ? IW.player.speed + 10 : t.speed + 8, 95, A.chase * this.sk);
      return [dirT, sp];
    }
    attacker(dt) {
      const R = this.role, tgt = this.target, cruise = this.raid ? A.raidSpeed : R === 'torpedo' ? A.torpSpeed : A.bomberSpeed;
      if (this.among && this.raid && !this.raid.met && this.st === 'cruise' && !this.split && tgt && Math.hypot(tgt.pos.x - this.pos.x, tgt.pos.z - this.pos.z) < 5000) {      // nobody is coming for them: each takes a building of its own, and nothing is left standing
        this.split = true; const L = this.among.filter(e => e.alive); if (L.length) { this.target = L[this.nth % L.length]; return this.attacker(dt); }
      }
      if (tgt && tgt.alive === false && this.st === 'cruise' && this.among && this.raid && !this.raid.met) {      // what it came for is gone, and nobody is stopping it: the next building
        const L = this.among.filter(e => e.alive); if (L.length) { this.target = L.reduce((a, e) => e.pos.distanceTo(tgt.pos) < a.pos.distanceTo(tgt.pos) ? e : a); return this.attacker(dt); }
      }
      if (!tgt || (tgt.alive === false && this.st !== 'egress')) { if (this.st !== 'egress') { this.st = 'egress'; this.stT = 0; } }
      const tp = tgt ? (tgt.pos || tgt).clone() : this.pos.clone();
      const flat = tp.clone().sub(this.pos); flat.y = 0; const hd = flat.length();
      const care = !!this.raid && this.payload > 0;      // a raid takes its time and aims well
      if (this.st === 'cruise' || this.st === 'run') {
        if (R === 'bomber') {
          const alt = this.alt || 1900, tf = Math.sqrt(2 * Math.max(10, this.pos.y - tp.y) / T.g);
          const tv = tgt && tgt.vel ? tgt.vel : tA.set(0, 0, 0);
          const aimP = tp.clone().addScaledVector(tv, tf), rel = aimP.clone().sub(this.pos); rel.y = 0;
          const drop = rel.length() - this.speed * tf;
          const want = rel.normalize(); want.y = IW.clamp((alt - this.pos.y) / 400, -0.25, 0.25); want.normalize();
          if (care && this.st === 'cruise') {      // the stick is let go so that its middle falls on the target
            if (drop < 900 && (this.sightT = (this.sightT || 0) - dt) <= 0) { this.sightT = 0.1; const b = IW.combat.predictBomb(this); if (b && tp.clone().addScaledVector(tv, b.t).sub(b.p).setY(0).dot(this.dir) < this.speed * 0.45) this.st = 'run'; }
          } else if (drop < 40 && this.payload > 0 && rel.dot(this.dir) > -0.2) { this.st = 'run'; }
          if (this.st === 'run') { this.dropT = (this.dropT || 0) - dt; if (this.dropT <= 0 && this.payload > 0) { this.dropT = 0.3; if (!this.dropped) this.letGo(); this.payload--; IW.combat.dropBomb(this); if (!this.payload) { this.st = 'egress'; this.stT = 0; IW.emit('bombsAway', this); } } return [this.dir.clone().setY(0).normalize(), this.speed]; }
          return [want, cruise];
        }
        if (R === 'torpedo') {
          this.low = hd < 7000;
          const alt = hd > 7000 ? 600 : 32, tv = tgt && tgt.vel ? tgt.vel : tA.set(0, 0, 0);
          // with care: from nearer, and led for the side it comes from (from astern a torpedo is a long time catching her up, and the plain sum falls short)
          const near = care ? 800 : 950, chase = care && IW.intercept(tA.set(0, 0, 0), flat.clone().setY(0).setLength(near - 140), tv, T.torpedo.speed);
          const tt = Math.max(0, hd - near) / Math.max(60, this.speed) + (chase ? 2.4 + chase : 0.6 + 800 / T.torpedo.speed), aimP = tp.clone().addScaledVector(tv, Math.min(tt, 90));   // where the ship will be when the torpedo gets there
          const rel = aimP.sub(this.pos); rel.y = 0; const want = rel.clone().normalize(); want.y = IW.clamp((alt - this.pos.y) / 300, -0.35, 0.3); want.normalize();
          if (hd < near && this.payload > 0 && this.pos.y < 70 && rel.normalize().dot(this.dir) > 0.9) { this.payload = 0; this.letGo(); IW.combat.torpedo(this, this.pos.clone().setY(this.pos.y - 1.5), this.dir); this.st = 'egress'; this.stT = 0; IW.emit('torpAway', this); }
          return [want, cruise];
        }
        if (R === 'dive') {
          const alt = this.alt || 2300;
          if (this.st === 'cruise') {
            const want = flat.clone().normalize(); want.y = IW.clamp((alt - this.pos.y) / 500, -0.2, 0.35); want.normalize();
            if (hd < (care ? 2000 : 1100) && this.pos.y > Math.min(1500, alt - 150)) { this.st = 'run'; this.stT = 0; }
            return [want, cruise];
          }
          const tv = tgt && tgt.vel ? tgt.vel : tA.set(0, 0, 0), tf = this.pos.y / 160;
          const aimP = tp.clone().addScaledVector(tv, tf);
          const d = aimP.sub(this.pos).normalize();
          // with care: down a line to the point 620 m up from which the bomb falls on the target (left alone it pulls out long, and hardly ever hits a ship under way)
          this.steep = care;
          if (care) {
            const v = Math.max(120, this.speed), H = Math.max(1, this.pos.y - tp.y - 620), f = this.fall || (this.fall = { x: 450, t: 4 });      // f: how far on, and how long, its bomb falls
            d.copy(tp).addScaledVector(tv, H / 110 + f.t).sub(this.pos).setY(0); const r = Math.max(1, d.length() - f.x), s = H / Math.hypot(H, r), t = (Math.sqrt(v * v * s * s + 2 * T.g * 620) - v * s) / T.g;
            f.t += (t - f.t) * 0.05; f.x += (v * Math.sqrt(1 - s * s) * t - f.x) * 0.05;
            d.normalize().multiplyScalar(r).setY(-H).normalize();
          }
          if (this.pos.y < tp.y + 620 || this.stT > 14) { if (this.payload > 0) { this.payload = 0; this.letGo(); IW.combat.dropBomb(this, { big: true }); IW.emit('bombsAway', this); } this.st = 'egress'; this.stT = 0; }
          return [d, 170];
        }
      }
      // egress: pull out, climb away from the target, and leave the area
      this.low = false;
      const away = this.exit ? this.exit.clone().sub(this.pos) : this.pos.clone().sub(tp); away.y = 0; if (away.lengthSq() < 1) away.copy(this.dir); away.normalize();   // exit: where it goes home to (the bombers you escort)
      const want = this.dir.clone().setY(0).normalize().lerp(away, IW.clamp(this.stT * 0.3, 0, 1)).setY(0); if (want.lengthSq() < 0.09) want.set(-away.z, 0, away.x);      // (home is straight behind it: round one side. Half way between the two there is nothing left of either, and it used to go straight down)
      want.normalize(); want.y = IW.clamp(((this.lame ? 350 : 1200) - this.pos.y) / 300, this.lame ? -0.2 : -0.1, this.lame ? 0.1 : 0.5); want.normalize();
      if (this.stT > 50 && this.pos.distanceTo(IW.player.pos) > 7000 && !this.exit) this.gone = true;
      return [want, cruise + 10];
    }
    letGo() { this.dropped = true; if (this.raid) this.raid.dropped++; }      // its load is on the way down (or in the water)
    gunnersStep(dt) {
      if (!this.gunners.length) return;
      const D = diff();
      for (const g of this.gunners) {
        g.cd -= dt; if (g.cd > 0) continue;
        const o = g.o.clone().applyQuaternion(this.q).add(this.pos);
        let best = null, bd = 520;
        for (const e of U.planes) { if (!e.alive || e.team === this.team || e.lame || e.role && e.role !== 'fighter' && !e.isPlayer) continue; const d = e.pos.distanceTo(o); if (d < bd) { bd = d; best = e; } }
        if (!best) { g.cd = 0.5; continue; }
        const tt = bd / T.guns.speed, aim = best.pos.clone().addScaledVector(best.vel.clone().sub(this.vel), tt).sub(o).normalize();
        const err = 0.03 / D.aiAim; aim.x += (Math.random() - 0.5) * err; aim.y += (Math.random() - 0.5) * err; aim.z += (Math.random() - 0.5) * err; aim.normalize();
        IW.combat.shoot(o, aim, this, T.guns.speed * 0.95, best.isPlayer ? (this.raid ? this.raid.gun : 1.4) : 0.55, Math.random() < 0.4);
        g.n = (g.n || 0) + 1; g.cd = g.n % 14 === 0 ? 1.2 + Math.random() : 1 / 9;
      }
    }
    step(dt) {
      this.prev.copy(this.pos); this.prevQ.copy(this.q);
      if (this.falling) {
        // a spinning fall: the path curls round as the wreck rolls (faster with a wing gone)
        this.fallT += dt; this.vel.y -= T.g * dt * 0.9;
        this.vel.applyAxisAngle(UPW, this.spin * (this.lostWing ? 0.3 : 0.12) * Math.min(1, this.fallT) * dt);
        this.pos.addScaledVector(this.vel, dt); this.bank += this.spin * dt * (this.lostWing ? 1.5 : 1);
        this.dir.copy(this.vel).normalize(); this.orient(dt);
        IW.fx.trail(tA.copy(this.smokeAt).applyQuaternion(this.q).add(this.pos), this.vel, 1, dt, this.trailSt);
        if (this.pos.y < IW.world.groundAt(this.pos.x, this.pos.z) + 1 || this.fallT > 25) {
          const sea = IW.world.landAt(this.pos.x, this.pos.z) < 0, big = this.big;
          IW.fx.explode(this.pos, big ? 1.6 : 1.1, sea ? 'air' : 'ground');
          if (sea) { IW.fx.splash(this.pos, big ? 2 : 1.4); IW.fx.foam(this.pos, 4, big ? 26 : 16, 30, 0.9); }
          else IW.fx.burn(this.pos.clone().setY(IW.world.landAt(this.pos.x, this.pos.z)), big ? 30 : 20, big ? 1.6 : 1);
          this.gone = true;
        }
        return;
      }
      if (this.st === 'land') return this.landStep(dt);
      const [want, sp0] = this.think(dt), sp = this.lame ? Math.min(sp0, (this.role === 'fighter' ? 92 : 80) * this.sk) : sp0;
      const D = diff(), gmax = this.steep && this.st === 'run' ? 5 : (this.role === 'fighter' ? A.fighterG : A.bomberG) * (this.team === 'red' ? D.aiTurn : 1) * (this.role === 'fighter' ? this.skill * 0.15 + 0.85 : 1);
      // a fighter obeys the same sums as yours: slow, the wing cannot give full g; and a hard turn costs speed that the engine
      // only wins back slowly (TUNING.ai.lift, bleed, push: the Kestrel's own figures)
      const ftr = this.role === 'fighter', vk = this.speed / this.sk;
      const rate = Math.min(1.6, (ftr ? Math.min(gmax, A.lift * vk * vk * (this.team === 'red' ? D.aiTurn : 1)) : gmax) * T.g / Math.max(45, this.speed));
      this.turn = rate;
      const ang = this.dir.angleTo(want), old = tC.copy(this.dir);
      if (ang > 1e-4) { const ax = tA.crossVectors(this.dir, want); if (ax.lengthSq() < 1e-10) ax.set(0, 1, 0); ax.normalize(); this.dir.applyAxisAngle(ax, Math.min(ang, rate * dt)).normalize(); }
      const gs = ftr ? Math.min(ang / dt, rate) * this.speed / T.g : 0;
      const acc = (ftr ? Math.min((sp - this.speed) * 0.45, A.push * this.sk) - A.bleed * gs * gs / (vk * vk) : (sp - this.speed) * 0.45) - this.dir.y * T.g * 0.55; this.speed = IW.clamp(this.speed + acc * dt, 55, 230 * this.sk);
      this.vel.copy(this.dir).multiplyScalar(this.speed); this.pos.addScaledVector(this.vel, dt); if (ftr) this.skim(dt);
      // bank into the turn (left turn about +up = left bank)
      const w = tA.crossVectors(old, this.dir).multiplyScalar(1 / dt); const up = tB.set(0, 1, 0);
      const wantBank = IW.clamp(-Math.atan(w.dot(up) * this.speed / T.g), -1.4, 1.4);
      this.bank = IW.damp(this.bank, wantBank, 3, dt); this.orient(dt);
      if (this.lame) this.lameStep(dt); else if (this.role !== 'fighter' && this.role !== 'drone' && this.role !== 'ferry') this.gunnersStep(dt);
      // damage shows: a thin grey trail from about a third down, black smoke past half, fire near the end
      const dk = 1 - this.hp / this.maxHp;
      if (dk > 0.3 && this.smokeAt) IW.fx.trail(tA.copy(this.smokeAt).applyQuaternion(this.q).add(this.pos), this.vel, IW.clamp((dk - 0.3) / 0.6, 0, 1) * 0.85, dt, this.trailSt || (this.trailSt = {}));
    }
    // seen too late (a wall of rock in a chase): he scrapes over the hill (or the water beside it), nose coming up along the slope, and is never inside it. Hills do not
    // kill them: that would hand out kills nobody made
    skim(dt) {
      const p = this.pos, at = IW.world.landAt(p.x, p.z), land = Math.max(0, at); if (at <= -50 || p.y > land + SKIM) return; p.y = land + SKIM;      // (-50: open sea, no island here)
      const f = this.dir, h = Math.max(0.05, Math.hypot(f.x, f.z)), up = Math.max(0, IW.world.landAt(p.x + f.x / h * 60, p.z + f.z / h * 60) - land) / 60 * h; if (f.y < up) { f.y = Math.min(up, f.y + 2.5 * dt); f.normalize(); }
    }
    // a scripted landing on this.landOn (a runway deck), in the runway's own frame: down a shallow slope to the touchdown
    // point (landX metres off the centre line), a roll, a taxi to parkAt [lx, lz], then parked. It has `arrived` (and
    // is `safe`: nothing shoots at it any more) from the moment its wheels are down.
    landStep(dt) {
      if (this.parked) return;
      const d = this.landOn, td = d.touchdown(), l = d.toLocal(this.pos), ground = d.y + 1.7, turn = 1 - Math.exp(-1.6 * dt);
      let np, face = d.dir;
      if (!this.rolled) {
        const dz = td.z - l.z;
        this.speed = IW.damp(this.speed, dz > 1100 ? 96 : 64, 0.5, dt);
        const lx = (this.landX || 0) + (l.x - (this.landX || 0)) * Math.exp(-0.7 * dt);
        const y = dz > 0 ? IW.damp(l.y, ground + dz * 0.07, 1.5, dt) : Math.max(ground, l.y - 2.2 * dt);
        np = d.toWorld(lx, y, l.z + this.speed * dt);
        if (y <= ground + 0.03) { this.rolled = true; this.arrived = true; this.safe = true; IW.emit('arrived', this); }
      } else if (this.speed > 13 || !this.parkAt) {
        this.speed = Math.max(0, this.speed - 8 * dt); np = d.toWorld(l.x, ground, l.z + this.speed * dt);
        if (this.speed <= 0.01) this.parked = true;
      } else {
        const tx = this.parkAt[0] - l.x, tz = this.parkAt[1] - l.z, dist = Math.hypot(tx, tz);
        if (dist < 2) { this.parked = true; this.speed = 0; np = this.pos.clone(); face = this.dir.clone().setY(0).normalize(); }
        else { this.speed = IW.damp(this.speed, 11, 1, dt); const st = Math.min(dist, this.speed * dt); np = d.toWorld(l.x + tx / dist * st, ground, l.z + tz / dist * st); face = d.dirToWorld(tA.set(tx / dist, 0, tz / dist)).clone(); }
      }
      this.vel.copy(np).sub(this.pos).multiplyScalar(1 / dt); this.pos.copy(np);
      const want = tB.copy(face); want.y = this.rolled ? 0 : -0.05; this.dir.lerp(want.normalize(), turn).normalize();
      this.bank = IW.damp(this.bank, 0, 3, dt); this.orient(dt);
      if (this.parked) { this.vel.set(0, 0, 0); this.speed = 0; }
    }
    frame(alpha, dt) {
      const r = this.model.root, d2 = this.pos.distanceToSquared(IW.world.camera.position);
      r.visible = d2 < 14000 * 14000;
      if (!r.visible) return;
      r.position.lerpVectors(this.prev, this.pos, alpha); r.quaternion.copy(this.prevQ).slerp(this.q, alpha);
      // what the moving parts should do (art.js eases them there): gear down only when low and slow (a scramble from a
      // runway), bomb-bay doors open for a level bomber's run
      const c = this.ctlA || (this.ctlA = { ai: true, gear: 0, bay: 0 });
      c.gear = !this.falling && this.speed < 95 && this.pos.y - IW.world.groundAt(this.pos.x, this.pos.z) < 60 ? 1 : 0;
      c.bay = this.role === 'bomber' && !this.falling && (this.st === 'run' || (this.st === 'egress' && this.stT < 3)) ? 1 : 0;
      this.model.animate(dt, this.falling ? 0.2 : this.parked ? 0.12 : 0.85, c);
    }
    remove() { this.model.root.parent && this.model.root.parent.remove(this.model.root); }
  }
  U.spawnPlane = function (o) { const p = new AIPlane(o); U.planes.push(p); U.targets.push(p); return p; };
  // a formation of attackers with optional fighter escort: returns { planes, escorts }. raid: the attack it is part of (U.newRaid), if any
  U.raid = function (o) {
    if (o.raid) o.raid.n += o.count || 3;
    const out = { planes: [], escorts: [] }, n = o.count || 3, dir = o.dir.clone().normalize(), side = new V3().crossVectors(dir, UPW).normalize();
    for (let i = 0; i < n; i++) {
      const row = Math.ceil(i / 2), s = i === 0 ? 0 : (i % 2 ? 1 : -1);
      const p = o.pos.clone().addScaledVector(side, s * row * 70).addScaledVector(dir, -row * 60); p.y += row * 15;
      out.planes.push(U.spawnPlane({ kind: o.kind, role: o.role, team: o.team || 'red', pos: p, dir, target: o.target, alt: o.alt, tag: o.tag, wave: o.wave, hpK: o.hpK || 1, name: o.names && o.names[i], raid: o.raid }));
    }
    for (let i = 0; i < (o.escort || 0); i++) {
      const p = o.pos.clone().addScaledVector(side, (i % 2 ? 1 : -1) * (180 + i * 50)).addScaledVector(dir, 150); p.y += 300;
      out.escorts.push(U.spawnPlane({ kind: o.escortKind || ((o.team || 'red') === 'blue' ? 'fighter' : 'raider'), role: 'fighter', team: o.team || 'red', pos: p, dir, escort: out.planes[0], slotH: i * 40, tag: o.escortTag || 'escort', wave: o.wave, skill: o.skill || 1, raid: o.raid }));
    }
    return out;
  };

  // ================================================================ ships
  class Ship {
    constructor(o) {
      Object.assign(this, { team: 'red', speed: 10, heading: 0, turn: 1.2 * deg }, o);
      this.isShip = true; this.alive = true; this.sinking = false; this.sinkT = 0;
      this.art = IW.art.ship(o.kind, this.team); this.model = this.art.root; IW.world.world.add(this.model);
      if (o.kind === 'carrier') this.model.add(this.marks = IW.art.deckMarks(this.art));
      this.len = this.art.len; this.beam = this.art.beam; this.deckY = this.art.deckY; this.radius = this.len / 2;
      this.maxHp = this.hp = o.hp || (o.kind === 'carrier' ? 3000 : o.kind === 'cruiser' ? 1500 : o.kind === 'tanker' ? 900 : 650);
      this.pos = o.pos.clone(); this.pos.y = 0; this.dir = new V3(Math.sin(this.heading), 0, Math.cos(this.heading)); this.vel = this.dir.clone().multiplyScalar(this.speed);
      this.wantHeading = this.heading; this.prev = this.pos.clone(); this.prevH = this.heading;
      this.wake = IW.fx.wake(this, this.beam); IW.world.world.add(this.wake.mesh);
      this.guns = this.art.aa.map(m => ({ l: new V3(m.x, m.y, m.z), heavy: m.heavy, cd: Math.random() * 2, n: 0 }));
      this.fireT = 0; this.smokeT = 0;
      if (this.kind === 'carrier') { this.deck = this.makeDeck(); if (this.team === 'blue') U.decks.list.push(this.deck); }   // you cannot land on theirs
    }
    toLocal(p, out) { const c = Math.cos(-this.heading), s = Math.sin(-this.heading), x = p.x - this.pos.x, z = p.z - this.pos.z; return (out || new V3()).set(x * c + z * s, p.y - this.pos.y, -x * s + z * c); }
    toWorld(x, y, z) { const c = Math.cos(this.heading), s = Math.sin(this.heading); return new V3(this.pos.x + x * c + z * s, y, this.pos.z - x * s + z * c); }
    test(p0, p1) { if (this.sinking) return -1; const a = this.toLocal(p0, tA), b = this.toLocal(p1, tB); const t = segBox(a, b, this.beam / 2, -2, this.deckY + 4, this.len / 2); return t; }
    contains(p, pad) { const l = this.toLocal(p, tC); return Math.abs(l.x) < this.beam / 2 + (pad || 0) && Math.abs(l.z) < this.len / 2 && l.y < this.deckY + (this.kind === 'carrier' ? 0 : 3) && l.y > -10; }
    solid(p) {
      if (this.sinking) return false; const l = this.toLocal(p, tC);
      if (Math.abs(l.z) < this.len / 2 - 2 && Math.abs(l.x) < this.beam / 2 - 1 && l.y < this.deckY - 0.5 && l.y > -10) return true;
      const I = this.art.island; if (I && Math.abs(l.x - I.x) < I.hx && Math.abs(l.z - I.z) < I.hz && l.y < I.top) return true;
      if (this.kind !== 'carrier' && Math.abs(l.z) < this.len * 0.3 && Math.abs(l.x) < this.beam * 0.3 && l.y < this.deckY + 9) return true;
      return false;
    }
    distToHull(p) { const l = this.toLocal(p, tC); const dx = Math.max(0, Math.abs(l.x) - this.beam / 2), dz = Math.max(0, Math.abs(l.z) - this.len / 2); return Math.hypot(dx, dz); }
    damage(a, from, kind, point) {
      if (!this.alive) return;
      if (this.team === 'blue') a *= from && from.raid && !from.raid.met ? 1.5 : [0.5, 0.8, 1][IW.mission.diff];   // our own ships are tougher on easier settings, but not against a raid you never went for: any one attack of Fleet Shield can sink her then
      a = toll(this, from, a, this.maxHp);
      this.hp -= a; this.lastHit = from; if (kind !== 'gun') IW.emit('shipHit', this, a);
      if (this.hp <= 0) {
        this.alive = false; this.sinking = true; this.sinkT = 0; if (IW.art.crew && this.art.root) IW.art.crew(this.art.root, false); this.rollDir = Math.random() < 0.5 ? -1 : 1; this.plunged = false; this.boomT = 1.5;
        IW.fx.explode(this.pos.clone().setY(this.deckY + 4), 3, 'ship'); IW.fx.debris(this.pos.clone().setY(this.deckY + 3), null, 10, 1.6, 'ship');
        IW.fx.splash(this.toWorld(this.beam * 0.6 * this.rollDir, 0, 0), 2.4); IW.fx.foam(this.pos, this.len * 0.3, this.len * 0.7, 40, 0.7);
        if (this.kind === 'tanker') { IW.fx.explode(this.pos.clone().setY(this.deckY + 10), 4.5, 'ship'); for (const k of [-0.3, 0.05, 0.3]) IW.fx.burn(this.toWorld(0, 1.5, this.len * k), 90, 3); }   // her cargo burns on the water long after she is gone
        IW.emit('kill', this, from);
      }
    }
    makeDeck() {
      const s = this;
      return {
        ship: s, runway: false, wires: [-88, -52], get y() { return s.pos.y + s.deckY; }, get vel() { return s.vel; }, get heading() { return s.heading; }, get dir() { return s.dir; },
        toLocal: p => s.toLocal(p), toWorld: (x, y, z) => s.toWorld(x, y, z),
        dirToLocal: v => v.clone().applyAxisAngle(UPW, -s.heading), dirToWorld: v => v.clone().applyAxisAngle(UPW, s.heading),
        inside: (x, z, m) => !s.sinking && Math.abs(x) < 17 + (m || 0) && z > -116 - (m || 0) && z < 116,
        touchdown: () => ({ z: -72 }), launch: () => ({ lx: 4, lz: -98 }), name: s.name || 'carrier'
      };
    }
    step(dt) {
      this.prev.copy(this.pos); this.prevH = this.heading;
      if (this.sinking) {
        this.sinkT += dt; this.speed = Math.max(0, this.speed - dt * 0.8); this.pos.y -= dt * (0.15 + this.sinkT * 0.02);
        if ((this.fireT -= dt) <= 0) { this.fireT = 0.12; const p = this.toWorld((Math.random() - 0.5) * this.beam, this.pos.y + this.deckY + 2, (Math.random() - 0.5) * this.len * 0.8); if (p.y > 0.5) { IW.fx.firePuff(p, null, 6); IW.fx.smokePuff(p, null, 6, true, 9); } else IW.fx.smokePuff(p.setY(1), null, 5, false, 6); }
        // going down: secondary blasts, foam boiling up along the hull, and a last surge of spray as the deck goes under
        if ((this.boomT -= dt) <= 0 && this.sinkT < 20) { this.boomT = 2 + Math.random() * 3; IW.fx.explode(this.toWorld((Math.random() - 0.5) * this.beam * 0.6, this.pos.y + this.deckY + 1, (Math.random() - 0.5) * this.len * 0.6), 0.9, 'ship'); }
        if ((this.foamT = (this.foamT || 0) - dt) <= 0) { this.foamT = 0.7; const p = this.toWorld((Math.random() - 0.5) * this.beam * 1.4, 0, (Math.random() - 0.5) * this.len * 0.95); IW.fx.foam(p, 6, 14 + Math.random() * 10, 18, 0.75); }
        if (!this.plunged && this.pos.y + this.deckY < 0.5) { this.plunged = true; for (let i = -1; i <= 1; i++) IW.fx.splash(this.toWorld(0, 0, i * this.len * 0.3), 2.6); IW.fx.foam(this.pos, this.len * 0.25, this.len * 0.8, 45, 0.9); }
        if (this.sinkT > 70) this.gone = true;
      } else {
        // a route: steer for the next waypoint; or hold a heading with a slow zigzag
        if (this.route && this.route.length) { const w = this.route[0]; const dx = w.x - this.pos.x, dz = w.z - this.pos.z; if (dx * dx + dz * dz < 400 * 400) { this.route.push(this.route.shift()); } this.wantHeading = Math.atan2(dx, dz); }
        else if (this.zigzag) this.wantHeading = this.baseHeading + Math.sin(IW.time / this.zigzag) * 0.35;
        const dh = IW.wrapPi(this.wantHeading - this.heading); this.heading += IW.clamp(dh, -this.turn * dt, this.turn * dt);
        if (this.hp < this.maxHp * 0.5 && (this.fireT -= dt) <= 0) { this.fireT = 0.25; const p = this.toWorld((Math.random() - 0.5) * this.beam * 0.6, this.deckY + 2, (Math.random() - 0.3) * this.len * 0.5); IW.fx.smokePuff(p, null, 5, true, 8); if (this.hp < this.maxHp * 0.3) IW.fx.firePuff(p, null, 4); }
      }
      this.dir.set(Math.sin(this.heading), 0, Math.cos(this.heading)); this.vel.copy(this.dir).multiplyScalar(this.speed);
      this.pos.x += this.vel.x * dt; this.pos.z += this.vel.z * dt;
      if (!this.sinking) this.aa(dt);
    }
    aa(dt) {
      const D = diff(), L = T.light, F = T.flak;
      let lightBudget = 2;   // light guns firing at once per ship
      for (const g of this.guns) {
        g.cd -= dt; if (g.cd > 0) continue;
        const o = this.toWorld(g.l.x, g.l.y, g.l.z); let best = null, bd = g.heavy ? F.range : L.range, on = false;
        for (const e of U.planes) { if (!e.alive || e.team === this.team || e.role === 'drone' || e.lame) continue; let d = e.pos.distanceTo(o); const c = this.team === 'blue' && d < bd && U.cover(e); if (c) d *= 0.2; if (d < bd && e.pos.y > o.y - 5) { bd = d; best = e; on = c; } }
        if (on) bd = best.pos.distanceTo(o);
        if (!best) { g.cd = 0.6 + Math.random() * 0.5; continue; }
        if (g.heavy) { if (bd > 500) IW.combat.flak(o, best, 1 / aaAim(), this); g.cd = F.cool * (0.8 + Math.random() * 0.5); continue; }
        if (lightBudget-- <= 0) { g.cd = 0.2; continue; }
        const tt = bd / L.speed, aim = best.pos.clone().addScaledVector(best.vel, tt); aim.y += 0.5 * T.g * tt * tt; aim.sub(o).normalize();
        const err = L.spread / aaAim() * (on ? 0.5 : 1); aim.x += (Math.random() - 0.5) * err * 2; aim.y += (Math.random() - 0.5) * err * 2; aim.z += (Math.random() - 0.5) * err * 2; aim.normalize();
        IW.combat.shoot(o, aim, this, L.speed, L.dmg, g.n % 2 === 0, 2.4); g.n++;
        g.cd = g.n % 18 === 0 ? 1.5 + Math.random() * 1.5 : 1 / L.rate;
      }
    }
    frame(alpha, dt) {
      const p = this.prev.clone().lerp(this.pos, alpha), h = this.prevH + IW.wrapPi(this.heading - this.prevH) * alpha;
      // ride the waves: sample the same wave function the sea draws
      const W = IW.world, c = Math.cos(h), s = Math.sin(h), L = this.len * 0.4, B = this.beam * 0.45;
      const hb = W.waveAt(p.x + s * L, p.z + c * L), hs = W.waveAt(p.x - s * L, p.z - c * L), hp = W.waveAt(p.x + c * B, p.z - s * B), hsb = W.waveAt(p.x - c * B, p.z + s * B);
      const k = this.kind === 'carrier' ? 0.25 : 0.6;
      let pitch = Math.atan2(hs - hb, 2 * L) * k, roll = Math.atan2(hp - hsb, 2 * B) * k;
      if (this.sinking) { pitch += Math.min(0.3, this.sinkT * 0.006); roll += this.rollDir * Math.min(0.9, this.sinkT * 0.012); }
      if (IW.art.shipLod) IW.art.shipLod(this.art, this.model.position.distanceTo(IW.world.camera.position));
      this.model.position.set(p.x, p.y + (hb + hs + hp + hsb) * 0.25 * k, p.z);
      this.model.rotation.set(pitch, h, roll, 'YXZ');
      if (this.art.radars && !this.sinking) for (const r of this.art.radars) r.rotation.y += dt * 1.1;
      this.wake.update(dt, this.art.stern.getWorldPosition(tA), this.dir, this.speed);
      if (!this.sinking && this.art.funnels.length && (this.smokeF = (this.smokeF || 0) - dt) <= 0) { this.smokeF = 0.4; for (const f of this.art.funnels) { const w = this.toWorld(f.x, f.y + this.pos.y, f.z); IW.fx.smokePuff(w, this.vel, 3, false, 6); } }
    }
    remove() { this.model.parent && this.model.parent.remove(this.model); this.wake.mesh.parent && this.wake.mesh.parent.remove(this.wake.mesh); this.wake.dispose(); if (this.marks) { this.marks.userData.dispose(); this.marks = null; } }
  }
  U.decks = function () { return U.decks.list; };
  // coming home (Land held, or the wheels down) within reach of a deck's guns: they look to whoever is on your tail first, and aim better at him, and he does not stay long (fighter())
  U.cover = e => (IW.input.held('land') || P.gearWant > 0.5 && !P.launched) && !P.grounded && P.alive && e.tgt === P && U.decks.list.some(d => { const l = d.toLocal(P.pos); return Math.hypot(l.x, l.z) < T.autoland.home; });
  U.decks.list = [];
  U.spawnShip = function (o) { const s = new Ship(o); s.baseHeading = s.heading; U.ships.push(s); U.targets.push(s); return s; };
  U.shipAt = function (p) { for (const s of U.ships) if (s.alive && s.contains(p)) return s; return null; };

  // ================================================================ ground structures, AA sites and airfields
  const BOX = { hangar: [13, 13, 22], fuel: [7, 10, 7], aa: [3.4, 3, 3.4], flak: [4.4, 3.5, 4.4], radar: [3, 30, 3], tower: [4.5, 14, 4.5], barracks: [5, 7, 13], bunker: [6, 4, 4.5], depot: [3.5, 2.5, 3.5], raft: [13, 3, 13] };
  const HP = { hangar: 520, fuel: 220, aa: 110, flak: 180, radar: 200, tower: 260, barracks: 260, bunker: 600, depot: 150, raft: 1 };
  class Structure {
    constructor(o) {
      Object.assign(this, { team: 'red', yaw: 0 }, o);
      this.isGround = true; this.alive = true;
      const b = BOX[o.kind]; this.hx = b[0]; this.hy = b[1]; this.hz = b[2]; this.wide = o.wide || 0; this.radius = Math.hypot(b[0], b[1], b[2]);
      this.maxHp = this.hp = o.hp || HP[o.kind];
      this.art = IW.art.structure(o.kind, this.team); this.model = this.art.root;
      this.pos = o.pos.clone(); this.pos.y = o.y != null ? o.y : IW.world.landAt(o.pos.x, o.pos.z);
      this.model.position.copy(this.pos); this.model.rotation.y = this.yaw; IW.world.world.add(this.model);
      this.cd = Math.random() * 2; this.n = 0; this.burnT = 0;
    }
    toLocal(p, out) { const c = Math.cos(-this.yaw), s = Math.sin(-this.yaw), x = p.x - this.pos.x, z = p.z - this.pos.z; return (out || new V3()).set(x * c + z * s, p.y - this.pos.y, -x * s + z * c); }
    test(p0, p1) { const a = this.toLocal(p0, tA), b = this.toLocal(p1, tB); return segBox(a, b, this.hx + this.wide, 0, this.hy, this.hz + this.wide); }      // (wide: m around it where a shot still counts, `contains` does not know it)
    contains(p) { if (!this.alive) return false; const l = this.toLocal(p, tC); return Math.abs(l.x) < this.hx && Math.abs(l.z) < this.hz && l.y < this.hy && l.y > -1; }
    damage(a, from, kind) {
      if (!this.alive) return; if (kind === 'gun') a *= this.kind === 'aa' || this.kind === 'flak' || this.kind === 'fuel' || this.kind === 'radar' ? 0.8 : 0.25;
      if (this.tag === 'base') a = toll(this, from, a, U.byTag('base').reduce((n, e) => n + e.maxHp, 0));
      this.hp -= a; this.lastHit = from;
      if (this.hp <= 0) {
        this.alive = false; this.art.live.visible = false; this.art.dead.visible = true; if (this.art.gun) this.art.gun.yaw.visible = false; if (this.art.antenna) this.art.antenna.visible = false;
        IW.fx.explode(this.pos.clone().setY(this.pos.y + this.hy * 0.4), this.kind === 'fuel' ? 3.2 : this.kind === 'hangar' ? 2.6 : 1.6, 'ground');
        this.burnT = this.kind === 'fuel' ? 40 : 18;
        IW.emit('kill', this, from);
      }
    }
    step(dt) {
      if (IW.art.structLod) IW.art.structLod(this.art, this.model.position.distanceTo(IW.world.camera.position), this.alive);
      if (this.tag === 'base') this.smoulder(dt);
      if (!this.alive) {
        if (this.burnT > 0) { this.burnT -= dt; if ((this.fT = (this.fT || 0) - dt) <= 0) { this.fT = 0.4; const p = this.pos.clone(); p.x += (Math.random() - 0.5) * this.hx; p.z += (Math.random() - 0.5) * this.hz; p.y += 2; IW.fx.firePuff(p, null, this.kind === 'fuel' ? 3.2 : 2.4); IW.fx.smokePuff(p, null, 6, true, 10); } }
        return;
      }
      if (this.art.antenna) this.art.antenna.rotation.y += dt * 1.4;
      if (!this.art.gun || this.asleep) return;      // asleep: a gun whose crew has not been warned yet (a mission wakes it)
      const heavy = this.kind === 'flak', D = diff(), L = T.light, F = T.flak;
      this.cd -= dt;
      const o = this.pos.clone(); o.y += heavy ? 2.8 : 2.4;
      let best = null, bd = heavy ? F.range : L.range, on = false;
      if (this.cd <= 0 || this.track) for (const e of U.planes) { if (!e.alive || e.team === this.team || e.role === 'drone' || e.lame) continue; let d = e.pos.distanceTo(o); const c = this.team === 'blue' && d < bd && U.cover(e); if (c) d *= 0.2; if (d < bd && e.pos.y > o.y) { bd = d; best = e; on = c; } }
      if (on) bd = best.pos.distanceTo(o);
      this.track = best;
      if (best) { const to = best.pos.clone().sub(o); const yaw = Math.atan2(to.x, to.z) - this.yaw; this.art.gun.yaw.rotation.y = IW.wrapPi(yaw); this.art.gun.pitch.rotation.x = -Math.atan2(to.y, Math.hypot(to.x, to.z)); }
      if (this.cd > 0 || !best) { if (!best && this.cd <= 0) this.cd = 0.7; return; }
      if (heavy) { if (bd > 400) IW.combat.flak(o, best, 1 / aaAim(), this); this.cd = F.cool * (0.7 + Math.random() * 0.5); return; }
      const tt = bd / L.speed, aim = best.pos.clone().addScaledVector(best.vel, tt); aim.y += 0.5 * T.g * tt * tt; aim.sub(o).normalize();
      const err = L.spread / aaAim() * (on ? 0.5 : 1); aim.x += (Math.random() - 0.5) * err * 2; aim.y += (Math.random() - 0.5) * err * 2; aim.z += (Math.random() - 0.5) * err * 2; aim.normalize();
      IW.combat.shoot(o.addScaledVector(aim, 3), aim, this, L.speed, L.dmg, this.n % 2 === 0, 2.4); this.n++;
      if (this.n % 4 === 0) IW.audio.gun(o, false);
      this.cd = this.n % 16 === 0 ? 1.6 + Math.random() * 1.4 : 1 / L.rate;
    }
    // a building of ours that has been bombed goes on smoking until the mission ends: a thin plume from one badly hit, a black column you can see from far out over one that is gone
    smoulder(dt) {
      const k = this.alive ? (1 - this.hp / this.maxHp) * 0.9 : 1; if (k < 0.15 || (this.plumeT = (this.plumeT || 0) - dt) > 0) return;
      this.plumeT = 1.1 + Math.random() * 0.4; IW.fx.plume(tA.copy(this.pos).setY(this.pos.y + (this.alive ? this.hy * 0.8 : 2)), k);
    }
    wreck() { this.alive = false; this.hp = 0; this.art.live.visible = false; this.art.dead.visible = true; if (this.art.gun) this.art.gun.yaw.visible = false; if (this.art.antenna) this.art.antenna.visible = false; }
    frame() {}
    remove() { this.model.parent && this.model.parent.remove(this.model); }
  }
  U.spawnStructure = function (o) { const s = new Structure(o); U.structures.push(s); U.targets.push(s); return s; };
  U.structureAt = function (p) { for (const s of U.structures) if (s.contains(p)) return s; return null; };
  U.solidAt = function (p) {
    for (const s of U.ships) if (s.alive && s.solid(p)) return true;
    for (const s of U.structures) if (s.alive && s.kind !== 'aa' && s.contains(p)) return true;
    return false;
  };
  // an airfield: a flattened strip on an island, with a runway deck to land on
  U.airfield = function (o) {
    const c = Math.cos(o.heading), s = Math.sin(o.heading), len = o.len || 1300, wd = o.width || 46, y = o.y;
    const m = IW.art.runway(len, wd); m.position.set(o.x, y + 0.08, o.z); m.rotation.y = o.heading; IW.world.world.add(m);
    const deck = {
      runway: true, wires: null, y: y + 0.1, vel: new V3(), heading: o.heading, dir: new V3(s, 0, c), team: o.team, name: o.name,
      toLocal: p => { const x = p.x - o.x, z = p.z - o.z; return new V3(x * c - z * s, p.y, x * s + z * c); },
      toWorld: (lx, ly, lz) => new V3(o.x + lx * c + lz * s, ly, o.z - lx * s + lz * c),
      dirToLocal: v => v.clone().applyAxisAngle(UPW, -o.heading), dirToWorld: v => v.clone().applyAxisAngle(UPW, o.heading),
      inside: (x, z, mg) => Math.abs(x) < wd / 2 + (mg || 0) + 6 && Math.abs(z) < len / 2 + (mg || 0),
      touchdown: () => ({ z: -len / 2 + 260 }), launch: () => ({ lx: 0, lz: -len / 2 + 60 })
    };
    if (o.team === 'blue') U.decks.list.push(deck);
    U.airfields.push(deck);
    return deck;
  };

  // ================================================================ per step / per frame
  let meetT = 0;
  U.step = function (dt) {
    for (let i = U.planes.length - 1; i >= 0; i--) { const p = U.planes[i]; if (p.isPlayer) continue; p.step(dt); if (p.gone) { p.remove(); U.planes.splice(i, 1); U.targets.splice(U.targets.indexOf(p), 1); if (p.alive && !p.arrived) IW.emit('escaped', p); } }
    for (let i = U.ships.length - 1; i >= 0; i--) { const s = U.ships[i]; s.step(dt); if (s.gone) { s.remove(); U.ships.splice(i, 1); U.targets.splice(U.targets.indexOf(s), 1); } }
    for (const s of U.structures) s.step(dt);
    if ((meetT -= dt) <= 0) { meetT = 0.5; U.meet(); }
    // aircraft that collide with ships or hills (AI only; the player's own crash checks are in flight.js)
    for (const p of U.planes) if (!p.isPlayer && p.alive && U.solidAt(p.pos)) p.die(null);
  };
  U.frame = function (alpha, dt) { for (const p of U.planes) if (!p.isPlayer) p.frame(alpha, dt); for (const s of U.ships) s.frame(alpha, dt); };
  U.remove = function () { for (const p of U.planes) if (!p.isPlayer) p.remove(); for (const s of U.ships) s.remove(); for (const s of U.structures) s.remove(); U.decks.list.length = 0; U.clear(); };
  U.clear();
})();
