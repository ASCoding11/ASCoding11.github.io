/*
 * Longspur: people and horses. Everyone on two legs is an Actor (the player, townsfolk, the Kell gang) and every horse
 * is a Mount; both are only bodies here: where they stand, how they move over the land, how they are posed and what
 * happens when they are hit. What they decide to do comes from outside (player.js, life.js) through a few fields:
 *
 *   actor.mvx, mvz       the speed it wants over the ground, m/s          actor.aiming, aimYaw, aimPitch   where it points
 *   actor.gun            'revolver' | 'rifle' | 'shot' | null             actor.drawn                      gun in hand
 *   mount.ctl            { a: heading it wants (or null), v: speed it wants }
 *
 * People are made in people.js (real bodies and faces from files, dressed for the 1880s, with a hat, bandana, badge,
 * gun belt or long skirt fitted to each); their guns are the shapes in arms.js. Horses are the animals in animals.js.
 *
 *   LS.folk.person(look) -> rig            look: { seed, woman, team, hat, mask, star, holster, shirt, vest, pants, body, head, nth }
 *   new LS.folk.Actor(look, x, z, heading) .place() .hurt(damage, by, part) .eye(v) .muzzle(v) .ride(mount) .off()
 *   new LS.folk.Mount(coat, x, z, heading, tack)    coat: bay | chestnut | black | palomino | grey
 *   LS.folk.list, LS.folk.mounts           everyone alive in the world
 *
 * A heading h faces (sin h, cos h). A shot is worked out in guns.js against the shapes hitShapes() gives.
 */
(function () {
'use strict';
const LS = window.LS, T = LS.T, MK = LS.MK, { clamp, lerp, smooth, ease, wrap, turnTo, land, col, gfx } = LS, TU = LS.TUNING, PI = Math.PI;
const folk = LS.folk = { list: [], mounts: [] };
const V1 = new T.Vector3(), V2 = new T.Vector3(), V3 = new T.Vector3(), V4 = new T.Vector3(), V5 = new T.Vector3(), V6 = new T.Vector3(), V7 = new T.Vector3(), V8 = new T.Vector3(), Q1 = new T.Quaternion(), Q2 = new T.Quaternion(), Q3 = new T.Quaternion(), E1 = new T.Euler(0, 0, 0, 'YXZ'), N3 = { x: 0, y: 1, z: 0 }, P2 = { x: 0, z: 0 };
const UP = new T.Vector3(0, 1, 0), XA = new T.Vector3(1, 0, 0), ONE = ['neck', 'elL', 'elR', 'haL', 'haR', 'knL', 'knR', 'ftL', 'ftR'], EYE_LOW = 0.2;
// taking cover with the hands over the head: both upper arms, both elbows, the head tucked
const COWER = [[-2.5, 0, 0.1], [-2.6, 0, -0.1], [-2.0, 0, 0], [-1.9, 0, 0], [0.35, 0, 0]].map((e) => new T.Quaternion().setFromEuler(new T.Euler(e[0], e[1], e[2])));
// How a hand sits on a gun, in the gun's own space (z along the barrel, y up, x to its left). grab(fingers, palm, left, at):
// which way the knuckles point from the wrist, which way the palm faces, and where the middle of the palm goes; q turns
// the hand bone's own axes into the gun's. The right hand on a revolver's grip or the wrist of a stock, the left under a
// fore-end. The fingers close round what they hold (rig.curl: thumb, index, middle, ring, little; 0 loose, 1 shut).
const grab = (f, n, left, at) => { const y = new T.Vector3(-f[0], -f[1], -f[2]).normalize(), x = new T.Vector3(n[0], n[1], n[2]).multiplyScalar(left ? -1 : 1); x.addScaledVector(y, -x.dot(y)).normalize();
  const q = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, new T.Vector3().crossVectors(x, y))); return { q, qi: q.clone().invert(), p: new T.Vector3(at[0], at[1], at[2]) }; };
const HOLD = [grab([0, -0.34, 0.94], [1, 0, 0], false, [0, -0.012, -0.0355]), grab([0, 0.36, 0.93], [1, 0.3, 0], false, [0, 0.02, -0.105])];
const FORE = grab([-0.72, 0.42, 0.55], [-0.4, 0.9, 0], true, [0, 0.03, 0]), LOOSE = [0, 0, 0, 0, 0], GRIP = [0.55, 0.5, 0.92, 1, 1], STOCK = [0.5, 0.45, 0.85, 0.95, 1], CUP = [0.35, 0.72, 0.78, 0.8, 0.8], F5 = [0, 0, 0, 0, 0];

// ---------- how people look ----------
// A look is the game's own words for someone: { seed, woman, team, hat, mask, star, holster, shirt, vest, pants, body,
// head, nth, ... }. people.js makes the person: a real body and face, dressed and fitted with what the look asks for.
folk.person = (o) => LS.people.person(o);

// ---------- a gun to carry: the shapes are in arms.js ----------
folk.gunMesh = function (kind) {
  const m = new T.Mesh(LS.arms.geo(kind), LS.arms.mat()), D = LS.arms.DIM[kind]; m.castShadow = true; m.len = D.len; m.fore = D.fore; m.butt = D.butt; return m;      // len: to the muzzle; fore: where the other hand holds it; butt: how far back the stock ends
};

// ---------- moving a body over the land ----------
// p: { x, z, y }; tries to go by (dx, dz); r radius, tall height, slope: tan of the steepest climb, deep: deepest water
const porch = (x, z, y) => { const g = col.ground(x, z, y); return !!col.kind && g > land.h(x, z) + 0.12; };
function travel(p, dx, dz, r, tall, slope, deep, nofloor) {
  const d = Math.hypot(dx, dz); if (d < 1e-6) { p.y = col.ground(p.x, p.z, p.y); return; }
  let nx = p.x + dx, nz = p.z + dz;
  const h0 = land.h(p.x, p.z), h1 = land.h(nx, nz);
  if (h1 - h0 > slope * d && h1 > col.ground(nx, nz, p.y) - 0.01) { land.n(nx, nz, N3); const gl = Math.hypot(N3.x, N3.z); if (gl > 1e-4) { const ux = -N3.x / gl, uz = -N3.z / gl, up = dx * ux + dz * uz; if (up > 0) { dx -= ux * up; dz -= uz * up; nx = p.x + dx; nz = p.z + dz; if (land.h(nx, nz) - h0 > slope * Math.hypot(dx, dz) + 0.02) { nx = p.x; nz = p.z; } } } }
  const w1 = land.depth(nx, nz); if (w1 > deep && w1 > land.depth(p.x, p.z)) { nx = p.x; nz = p.z; p.wet = 2; }
  if (nofloor && porch(nx, nz, p.y)) { if (nofloor > 1 && !porch(p.x, nz, p.y)) nx = p.x; else if (nofloor > 1 && !porch(nx, p.z, p.y)) nz = p.z; else { nx = p.x; nz = p.z; } }   // a horse stays off the porches
  const lim = 1930; nx = clamp(nx, -lim, lim); nz = clamp(nz, -lim, lim);
  P2.x = nx; P2.z = nz; for (let i = 0; i < 2; i++) if (!col.push(P2, r, p.y, tall)) break;
  p.x = P2.x; p.z = P2.z; const g = col.ground(p.x, p.z, p.y); p.floor = col.kind; p.y = g > p.y ? Math.min(g, p.y + 9 * Math.max(d, 0.02)) : Math.max(g, p.y - 14 * Math.max(d, 0.02));
}
folk.travel = travel;

// ---------- a person ----------
class Actor {
  constructor(look, x, z, a) {
    this.look = look || {}; this.rig = folk.person(this.look); this.g = this.rig.g; this.g.rotation.order = 'YXZ'; this.H = this.rig.H; this.eyeH = this.rig.eyeY / this.H;
    this.x = x; this.z = z; this.y = land.h(x, z); this.a = a || 0; this.vx = 0; this.vz = 0; this.mvx = 0; this.mvz = 0; this.r = TU.player.radius; this.tall = this.H;
    this.hp = this.hpMax = this.look.hp || 60; this.team = this.look.team || 'town'; this.name = this.look.name || ''; this.dead = false; this.deadT = 0; this.fall = 0; this.flinch = 0; this.cower = 0; this.crouch = 0;
    this.gun = null; this.gunMesh = null; this.drawn = false; this.aiming = false; this.aimK = 0; this.aimYaw = this.a; this.aimPitch = 0; this.kick = 0;
    this.mount = null; this.seed = LS.rnd() * 100; this.P = {}; this.sp = 0; this.wet = 0; this.floor = null; this.data = {}; this.far = false; this.stun = 0; this.posed = -9;
    // how this person moves: a character from motion.js, by who they are
    const L = this.look, kind = L.moves || (L.team === 'gang' ? 'outlaw' : L.woman ? (L.star ? 'lawwoman' : 'townswoman') : L.star ? 'lawman' : L.stout ? 'stout' : 'townsman');
    this.mo = new LS.motion.Mover(this.rig, kind, (L.seed || 1) + Math.floor(this.seed)); this.ground = (gx, gz) => col.ground(gx, gz, this.y + 0.6); this.mo.onStep = (f) => LS.emit('step', this, f);
    gfx.scene.add(this.g); folk.list.push(this); this.place();
  }
  setGun(kind) { if (this.gun === kind) return; if (this.gunMesh) gfx.scene.remove(this.gunMesh); this.gun = kind; this.gunMesh = kind ? folk.gunMesh(kind) : null; if (this.gunMesh) { this.gunMesh.visible = false; gfx.scene.add(this.gunMesh); } }
  place(x, z, a) { if (x != null) { this.way = null; this.x = x; this.z = z; this.y = col.ground(x, z, land.h(x, z) + 0.6); } if (a != null) this.a = this.aimYaw = a; this.g.position.set(this.x, this.y, this.z); this.g.rotation.set(0, this.a, 0); if (this.mo) this.mo.snap(this.x, this.y, this.z, this.a); }
  eye(v) { return v.set(this.g.position.x, this.g.position.y + this.H * (this.eyeH - EYE_LOW * this.crouch), this.g.position.z); }
  muzzle(v) { if (this.gunMesh && this.gunMesh.visible) return v.set(0, 0.05, this.gunMesh.len).applyMatrix4(this.gunMesh.matrixWorld); return this.eye(v); }
  ride(m) { if (this.mount || m.rider || m.dead) return false; this.mount = m; m.rider = this; this.vx = this.vz = this.mvx = this.mvz = 0; this.a = m.a; return true; }
  off(side) { const m = this.mount; if (!m) return; this.mount = null; m.rider = null; const s = side || 1; this.x = m.x - Math.cos(m.a) * 1.15 * s; this.z = m.z + Math.sin(m.a) * 1.15 * s; P2.x = this.x; P2.z = this.z; col.push(P2, this.r, m.y, this.tall); this.x = P2.x; this.z = P2.z; this.y = col.ground(this.x, this.z, m.y + 0.6); this.a = m.a; this.g.rotation.x = 0; this.mo.snap(this.x, this.y, this.z, this.a); }
  // dmg points; by: who did it (an Actor, or null); part: 'head' | 'body' | 'leg'
  hurt(dmg, by, part) {
    if (this.dead || this.safe) return false; this.hp -= dmg; this.flinch = 1; this.lastHurt = LS.time.t; this.hurtBy = by || null; LS.emit('hurt', this, by, part);
    if (this.hp <= 0) {
      this.hp = 0; this.dead = true; this.deadT = 0; this.aiming = false; this.mvx = this.mvz = 0; this.stun = 0; if (this.mount) { const m = this.mount; this.off(); m.spook(by); }
      // shot from in front they go over backwards (thrown, by a head shot or a heavy one), from behind onto their face
      this.mo.drop(!!by && Math.sin(this.a) * (by.x - this.x) + Math.cos(this.a) * (by.z - this.z) < 0, part === 'head' || dmg >= 40); LS.emit('death', this, by, part);
    } else if (!this.mount) {
      // someone standing takes it with the whole body and is held to the spot while they do; someone moving, and the player always, only above the hips
      const whole = this.team !== 'player' && this.sp < 0.7 && this.cower < 0.3, t = this.mo.hit(part === 'head' ? 'hitHead' : whole && (dmg >= 24 || this.team === 'gang') ? 'stagger' : 'hitChest', whole); if (whole) this.stun = t * 0.72;
    }
    return true;
  }
  step(dt) {
    if (this.dead) { this.vx = this.vz = 0; this.sp = 0; return; }
    this.flinch = Math.max(0, this.flinch - dt * 3.2); this.kick = Math.max(0, this.kick - dt * 7); this.aimK = lerp(this.aimK, this.aiming && this.gun ? 1 : 0, ease(13, dt));
    if (this.mount) { this.x = this.mount.x; this.z = this.mount.z; this.y = this.mount.y; this.sp = 0; this.a = this.mount.a; return; }
    const k = ease(TU.player.accel * (this.floor || this.y <= land.h(this.x, this.z) + 0.05 ? 1 : 1), dt), wet = land.depth(this.x, this.z), slow = 1 - 0.55 * smooth(0.25, 1.1, wet);
    if (this.stun > 0) { this.stun -= dt; this.vx = this.vz = 0; } else { this.vx = lerp(this.vx, this.mvx * slow, k); this.vz = lerp(this.vz, this.mvz * slow, k); } this.wet = wet > 0.15 ? 1 : 0;
    const ox = this.x, oz = this.z; travel(this, this.vx * dt, this.vz * dt, this.r, this.tall, TU.player.slope, 1.25);
    const mx = (this.x - ox) / dt, mz = (this.z - oz) / dt; this.sp = Math.hypot(mx, mz); if (this.sp < Math.hypot(this.vx, this.vz) * 0.5) { this.vx = mx; this.vz = mz; }
    const want = this.aimK > 0.3 || this.face != null ? (this.face != null && this.aimK <= 0.3 ? this.face : this.aimYaw) : this.sp > 0.25 ? Math.atan2(this.vx, this.vz) : this.a;
    this.a = turnTo(this.a, want, TU.player.turn * dt);
  }
  anim(dt) {
    const rig = this.rig, B = rig.B, P = this.P, H = this.H, g = this.g, mo = this.mo, m = this.dead ? null : this.mount; this.posed = LS.time.real;
    if (m) {
      // riding is posed by hand (nobody captures it): the seat and back from the horse's own stride, the legs round its barrel
      const gal = smooth(7, 12, m.v), mv = smooth(0.3, 2, m.v), bob = Math.sin(m.rig.phase * PI * 2 * (m.v > 6 ? 1 : 2)); for (const k in P) P[k] = 0;
      P.float = true; P.sx = 0.06 + 0.2 * gal + 0.03 * bob * mv; P.cx = 0.05 + 0.12 * gal + 0.3 * this.flinch; P.cy = 0.25 * this.flinch; P.nx = -0.1 - 0.3 * gal + 0.2 * this.flinch; P.up = (0.02 + 0.05 * gal) * (0.5 + 0.5 * bob) * mv;
      P.la = 0.62 + 0.1 * gal; P.ra = 0.62 + 0.1 * gal; P.le = 1.0; P.re = 1.0; P.lo = 0.12; P.ro = 0.12;
      for (let i = 0; i < ONE.length; i++) B[ONE[i]].rotation.set(0, 0, 0); B.hips.position.x = B.hips.position.z = 0;      // (a captured move may have left these turned on other axes)
      MK.pose(rig, P, ease(12, dt)); m.seat.getWorldPosition(V1); g.position.set(V1.x, V1.y - rig.hipY + 0.045, V1.z); const tw = this.aimK > 0.3 ? clamp(wrap(this.aimYaw - m.a), -2.2, 2.2) : 0; g.rotation.set(-m.g.rotation.x * 0.6, m.a + tw * 0.75, 0); this.a = m.a + tw;
      // the legs stay round the horse whichever way the body turns: ankles beside the barrel, a little higher and further back at a gallop
      g.updateMatrixWorld(true); const rd = m.rig.ride, lo = rd ? rd.lo : 0.322 * m.size, ct = Math.cos(tw * 0.75), st = Math.sin(tw * 0.75); g.getWorldQuaternion(Q2);
      for (let sd = 1; sd >= -1; sd -= 2) { const lx = sd * lo, lz = (rd ? rd.lz : 0.19) - 0.07 * gal, kn = sd > 0 ? B.knL : B.knR, ft = sd > 0 ? B.ftL : B.ftR; LS.motion.limb(rig, 'leg', sd > 0, V2.set(lx * ct - lz * st, rig.hipY - (rd ? rd.drop : 0.57) + 0.05 * gal, lx * st + lz * ct).applyMatrix4(g.matrixWorld), 1, 0.55);
        kn.updateWorldMatrix(true, false); kn.getWorldQuaternion(Q1).invert(); ft.quaternion.copy(Q1).multiply(Q2).multiply(Q3.setFromEuler(E1.set(-0.16, sd * 0.3 - tw * 0.75, 0))); }       // feet level, heels down, toes a little out
      // on the sculpted horse the reins end at the saddle horn: the left hand holds them there, the right rests on the thigh
      if (m.rig.hold) { m.rig.hold.getWorldPosition(V3); LS.motion.limb(rig, 'arm', true, V3, 1, 0.3, 0); LS.motion.limb(rig, 'arm', false, V3.set(-0.2 * H / 1.75, rig.hipY - 0.03, 0.2 * H / 1.75).applyMatrix4(g.matrixWorld), 1, 0.45, 0); }
      this.riding = true;
    } else {
      // on their own feet everything is a captured move (motion.js): the Mover follows where the game has put them
      if (this.riding) { this.riding = false; mo.snap(this.x, this.y, this.z, this.a); } if (mo.down && !this.dead) { mo.up(); mo.snap(this.x, this.y, this.z, this.a); }      // (back on their feet: off a horse, or carried to the doctor)
      mo.follow(dt, this.x, this.y, this.z, this.a, Math.max(this.cower, this.crouch), this.dist2 < 45 * 45 ? this.ground : null);
      if (mo.dx || mo.dz) { travel(this, mo.dx, mo.dz, this.r, this.tall, TU.player.slope, 1.25); mo.act.pos[0] = this.x; mo.act.pos[2] = this.z; }      // a stagger or a fall carried them: the game takes that step
      mo.put(); g.position.set(this.x, mo.y == null ? this.y : mo.y, this.z);
      if (this.dead) {
        // lying where they fell, along the slope of the ground under them
        this.deadT += dt; this.fall = Math.min(1, this.fall + dt * 1.9); const e = smooth(0.5, 1.6, mo.still), sy = Math.sin(mo.yaw), cy = Math.cos(mo.yaw); land.n(this.x, this.z, N3);
        g.rotation.set(Math.atan2(N3.x * sy + N3.z * cy, N3.y) * e, mo.yaw, -Math.asin(clamp(N3.x * cy - N3.z * sy, -0.7, 0.7)) * e); this.hideGun(); return;
      }
      g.rotation.set(0, mo.yaw, 0);
      if (this.cower > 0.01) { const c = this.cower * this.cower * (3 - 2 * this.cower); B.shL.quaternion.slerp(COWER[0], c); B.shR.quaternion.slerp(COWER[1], c); B.elL.quaternion.slerp(COWER[2], c); B.elR.quaternion.slerp(COWER[3], c); B.head.quaternion.slerp(COWER[4], c * 0.6); }   // hands over the head: nobody captures that
      if (this.aimK > 0.05) {
        // a long gun is shot across the body, left shoulder to the target; a revolver off the right shoulder, turned a little the other way. The head stays on the target.
        const ak = this.aimK * this.aimK * (3 - 2 * this.aimK), tw = (this.gun !== 'revolver' ? -0.6 : 0.22) * ak;
        B.spine.quaternion.multiply(Q3.setFromAxisAngle(UP, tw * 0.45)); B.chest.quaternion.multiply(Q3.setFromAxisAngle(UP, tw * 0.55)); B.neck.quaternion.multiply(Q3.setFromAxisAngle(UP, -tw * 0.4));
        B.head.quaternion.multiply(Q3.setFromAxisAngle(UP, -tw * 0.6)).multiply(Q3.setFromAxisAngle(XA, -this.aimPitch * 0.5 * ak));
      }
    }
    // the gun: on the aim line while aiming, carried in the hand otherwise
    const gm = this.gunMesh, held = !!gm && (this.drawn || this.aimK >= 0.05), long = this.gun !== 'revolver', k = this.aimK * this.aimK * (3 - 2 * this.aimK), two = held && long && k > 0.002;
    rig.curl(false, held ? (long ? STOCK : GRIP) : LOOSE); if (two) { for (let i = 0; i < 5; i++) F5[i] = CUP[i] * k; rig.curl(true, F5); } else rig.curl(true, this.mount && this.mount.rig.hold ? GRIP : LOOSE);
    rig.holstered(!(held && !long)); if (!gm) return; if (!held) { gm.visible = false; return; }
    gm.visible = true; g.updateMatrixWorld(true);
    const hold = HOLD[long ? 1 : 0], grip = rig.hand(false);
    if (k > 0.002) {
      // where the gun belongs: on the aim line in front of the right shoulder, wherever the move has put that, so a crouch or a flinch takes the gun with it.
      // A long gun's butt is against the front of that shoulder, a little in from the joint
      const cy = Math.cos(this.aimPitch), dx = Math.sin(this.aimYaw) * cy, dy = Math.sin(this.aimPitch), dz = Math.cos(this.aimYaw) * cy, rx = -Math.cos(this.a), rz = Math.sin(this.a), kb = this.kick;
      const fw = (long ? gm.butt + 0.05 : 0.55) - 0.07 * kb, up = (long ? -0.021 : -0.006) * H + (long ? 0.01 : 0.02) * kb, sd = long ? 0.03 : 0; V1.setFromMatrixPosition(B.shR.matrixWorld);
      gm.position.set(V1.x + rx * sd + dx * fw, V1.y + up + dy * fw, V1.z + rz * sd + dz * fw); V2.set(gm.position.x + dx, gm.position.y + dy + 0.12 * kb, gm.position.z + dz); gm.lookAt(V2); Q2.copy(gm.quaternion);
      // the right hand takes the grip: the wrist goes where that puts it, and the hand turns to the gun however the arm has had to bend
      V5.copy(grip.position).applyQuaternion(hold.q).negate().add(hold.p).applyQuaternion(Q2).add(gm.position);
      LS.motion.limb(rig, 'arm', false, V5, this.aimK, 0.35, 0); B.elR.getWorldQuaternion(Q1); B.haR.quaternion.slerp(Q3.copy(Q1).invert().multiply(Q2).multiply(hold.q), this.aimK);
    }
    // the gun is in that hand all the way up from the hip, so it never jumps from the hand to the aim line. A revolver hangs
    // muzzle down in the same grip; a long gun is carried level at the hand's side and slides to the stock as it comes up
    const rel = long ? k : 1; B.haR.getWorldQuaternion(Q1); grip.getWorldPosition(V6);
    gm.quaternion.copy(Q1).multiply(Q3.identity().slerp(hold.qi, rel)); gm.position.copy(hold.p).multiplyScalar(-rel).applyQuaternion(gm.quaternion).add(V6); gm.updateMatrixWorld(true);
    if (two) {
      // the other hand comes up under the fore-end
      const gl = rig.hand(true); V5.copy(gl.position).applyQuaternion(FORE.q).negate().add(V7.set(FORE.p.x, FORE.p.y, gm.fore)).applyMatrix4(gm.matrixWorld);
      LS.motion.limb(rig, 'arm', true, V5, this.aimK, 0.12, 0); B.elL.getWorldQuaternion(Q1); B.haL.quaternion.slerp(Q3.copy(Q1).invert().multiply(gm.quaternion).multiply(FORE.q), this.aimK);
    }
  }
  hideGun() { if (this.gunMesh) this.gunMesh.visible = false; this.rig.curl(false, LOOSE); this.rig.curl(true, LOOSE); this.rig.holstered(true); }
  // the shapes a bullet can hit, as [x, y, z, radius, part] in the world: where the body really is in its move
  // (crouched, staggering, in the saddle), read from its bones as they were last drawn
  hitShapes(out) {
    out.length = 0; if (this.dead) return out; const H = this.H, B = this.rig.B, p = this.g.position;
    if (LS.time.real - this.posed > 0.25) {       // not drawn lately (far off, or only just arrived): stood up straight where they are
      out.push([p.x, p.y + H * 0.935, p.z, 0.125, 'head'], [p.x, p.y + H * 0.77, p.z, 0.2, 'body'], [p.x, p.y + H * 0.6, p.z, 0.19, 'body'], [p.x, p.y + H * 0.42, p.z, 0.17, 'leg'], [p.x, p.y + H * 0.2, p.z, 0.15, 'leg']); return out; }
    const at = (b, v) => v.setFromMatrixPosition(b.matrixWorld), mid = (a, b, k) => [a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k, a.z + (b.z - a.z) * k];
    const hd = at(B.head, V1), nk = at(B.neck, V2), ch = at(B.chest, V3), sp = at(B.spine, V4), hp = at(B.hips, V5), kn = at(B.knL, V6).add(at(B.knR, V7)).multiplyScalar(0.5), ft = at(B.ftL, V7).add(at(B.ftR, V8)).multiplyScalar(0.5);
    const up = mid(nk, hd, 1); up[0] += (hd.x - nk.x) * 1.4; up[1] += (hd.y - nk.y) * 1.4; up[2] += (hd.z - nk.z) * 1.4;      // the middle of the head is past its joint
    out.push([up[0], up[1], up[2], 0.125, 'head'], mid(ch, nk, 0.5).concat(0.2, 'body'), [sp.x, sp.y, sp.z, 0.19, 'body'], mid(hp, kn, 0.5).concat(0.17, 'leg'), mid(kn, ft, 0.5).concat(0.15, 'leg')); return out;
  }
  remove() { gfx.scene.remove(this.g); if (this.gunMesh) gfx.scene.remove(this.gunMesh); this.rig.dispose(); const i = folk.list.indexOf(this); if (i >= 0) folk.list.splice(i, 1); if (this.mount) { this.mount.rider = null; this.mount = null; } this.gone = true; }
}
folk.Actor = Actor;

// ---------- a horse ----------
const GAITS = TU.horse.gaits;
class Mount {
  constructor(coat, x, z, a, tack) {
    this.coat = coat || 'bay'; this.tack = tack !== false; this.rig = new LS.A.Rig((this.tack ? 'horse_' : 'mustang_') + this.coat); this.g = this.rig.g; this.size = this.rig.size;
    if (this.rig.seat) this.seat = this.rig.seat; else { this.seat = new T.Object3D(); this.seat.position.set(0, 0.31, 0.47); this.rig.B.root.add(this.seat); }      // (the sculpted horse says where its saddle is: horse.js)
    this.x = x; this.z = z; this.y = land.h(x, z); this.a = a || 0; this.v = 0; this.ctl = { a: null, v: 0 }; this.rider = null; this.owner = null; this.mode = 'stay'; this.home = { x, z };
    this.stam = TU.horse.stamina; this.hp = this.hpMax = 130; this.dead = false; this.fall = 0; this.pitch = 0; this.s = { v: 0, graze: 0, alert: 0, yaw: 0, pitch: 0, fall: 0, side: 1, lie: 0, turn: 0 }; this.t = LS.rnd() * 20; this.r = TU.horse.radius; this.wet = 0; this.fear = 0; this.name = '';
    gfx.scene.add(this.g); folk.mounts.push(this); this.g.position.set(x, this.y, z); this.g.rotation.set(0, this.a, 0);
  }
  place(x, z, a) { this.x = x; this.z = z; this.y = land.h(x, z); if (a != null) this.a = a; this.v = 0; this.g.position.set(x, this.y, z); this.g.rotation.y = this.a; }
  spook(by) { if (this.owner === 'player' || this.dead) return; this.mode = 'flee'; this.fear = 6; this.fleeA = by ? Math.atan2(this.x - by.x, this.z - by.z) : this.a; }
  hurt(dmg, by) { if (this.dead || this.owner === 'player') return false; this.hp -= dmg; if (this.hp <= 0) { this.dead = true; if (this.rider) { const r = this.rider; r.off(); r.hurt(12, by, 'leg'); } LS.emit('horseDown', this, by); } else this.spook(by); return true; }
  step(dt) {
    this.t += dt; if (this.dead) { this.fall = Math.min(1, this.fall + dt * 1.5); this.v = 0; return; }
    if (this.mode === 'pull') return;   // harnessed: whatever it pulls moves it (story.js)
    const c = this.ctl; let wa = null, wv = 0;
    if (this.rider) { wa = c.a; wv = c.v; }
    else if (this.mode === 'come' && this.target) { const dx = this.target.x - this.x, dz = this.target.z - this.z, d = Math.hypot(dx, dz); if (d < TU.horse.follow) { this.mode = 'stay'; } else { wa = Math.atan2(dx, dz); wv = d > 30 ? GAITS[4] : d > 10 ? GAITS[3] : GAITS[2]; } }
    else if (this.mode === 'flee') { this.fear -= dt; wa = this.fleeA + Math.sin(this.t * 0.7) * 0.4; wv = GAITS[3]; if (this.fear <= 0) this.mode = 'stay'; }
    else if (this.mode === 'lead' && this.target) { const dx = this.target.x - this.x, dz = this.target.z - this.z, d = Math.hypot(dx, dz); if (d > 2.2) { wa = Math.atan2(dx, dz); wv = Math.min(this.leadV || GAITS[2], d * 1.2); } }
    const gi = this.v < 1 ? 0 : this.v < 3 ? 1 : this.v < 6.2 ? 2 : this.v < 10.5 ? 3 : 4, wet = land.depth(this.x, this.z); this.wet = wet > 0.2 ? 1 : 0;
    if (wv > GAITS[3] + 0.5) { if (this.stam <= 0) wv = GAITS[3]; else this.stam = Math.max(0, this.stam - TU.horse.gallopCost * dt * (this.owner === 'player' && LS.save.took.shoes ? 0.66 : 1)); } else this.stam = Math.min(TU.horse.stamina, this.stam + TU.horse.staminaBack * dt * (this.v < 1 ? 1.6 : 1));
    wv *= 1 - 0.5 * smooth(0.3, 1.4, wet);
    let turn = 0; if (wa != null && wv > 0.05) { const na = turnTo(this.a, wa, TU.horse.turn[gi] * dt * (this.v < 0.5 ? 1.5 : 1)); turn = wrap(na - this.a) / Math.max(dt, 1e-4); this.a = na; if (Math.abs(wrap(wa - this.a)) > 1.3) wv = Math.min(wv, GAITS[1]); }
    this.v += clamp(wv - this.v, -TU.horse.brake * dt, TU.horse.accel * dt);
    const ox = this.x, oz = this.z; travel(this, Math.sin(this.a) * this.v * dt, Math.cos(this.a) * this.v * dt, this.r, 1.7, TU.horse.slope, 1.75, this.owner === 'player' ? 1 : 2);
    const moved = Math.hypot(this.x - ox, this.z - oz) / Math.max(dt, 1e-4); if (moved < this.v * 0.45) this.v = Math.max(moved, this.v - 30 * dt);
    this.turn = turn;
  }
  anim(dt) {
    const s = this.s, g = this.g; s.v = this.v; this.rig.rider = !!this.rider; s.turn = clamp((this.turn || 0) * 0.5, -1, 1); s.fall = this.fall; s.alert = this.rider || this.mode !== 'stay' ? 0.6 : 0.15;
    s.graze = !this.rider && this.mode === 'stay' && this.v < 0.1 && Math.sin(this.t * 0.21 + this.home.x) > 0.25 ? 1 : 0;
    this.rig.update(dt, s);
    const e = 1.1, sl = (land.h(this.x + Math.sin(this.a) * e, this.z + Math.cos(this.a) * e) - land.h(this.x - Math.sin(this.a) * e, this.z - Math.cos(this.a) * e)) / (2 * e); this.pitch = lerp(this.pitch, this.floor ? 0 : -Math.atan(sl) * 0.85, ease(6, dt));
    const f = this.fall, fe = f * f * (3 - 2 * f); g.position.set(this.x, this.y + fe * 0.05, this.z); g.rotation.set(this.pitch * (1 - fe), this.a, fe * 1.5); g.updateMatrixWorld(true);
  }
  // [x, y, z, r, part]: a bullet's targets; head and chest count for more
  hitShapes(out) {
    out.length = 0; if (this.dead) return out; if (this.rig.hitShapes) return this.rig.hitShapes(out, this.x, this.y, this.z, this.a); const s = Math.sin(this.a), c = Math.cos(this.a), z = this.size, y = this.y;
    out.push([this.x + s * 0.3 * z, y + 1.05 * z, this.z + c * 0.3 * z, 0.36 * z, 'body'], [this.x - s * 0.35 * z, y + 1.05 * z, this.z - c * 0.35 * z, 0.36 * z, 'body'], [this.x + s * 1.05 * z, y + 1.55 * z, this.z + c * 1.05 * z, 0.2 * z, 'head']); return out;
  }
  remove() { gfx.scene.remove(this.g); this.rig.dispose(); const i = folk.mounts.indexOf(this); if (i >= 0) folk.mounts.splice(i, 1); if (this.rider) { this.rider.mount = null; this.rider = null; } this.gone = true; }
}
folk.Mount = Mount;
folk.clear = function (keep) { for (const a of folk.list.slice()) if (!keep || !keep(a)) a.remove(); for (const m of folk.mounts.slice()) if (!keep || !keep(m)) m.remove(); };

LS.system({ name: 'folk', order: 7,
  async init() { LS.A = LS.makeAnimals(T, MK); await Promise.all([LS.motion.load(), LS.people.load(), LS.horse ? LS.horse.load().catch(() => {}) : 0]); if (LS.horse) LS.horse.adopt(LS.A); },     // the captured moves and the people's bodies have been arriving since the page opened
  step(dt) { const L = folk.list, M = folk.mounts; for (let i = 0; i < M.length; i++) M[i].step(dt); for (let i = 0; i < L.length; i++) L[i].step(dt); },
  frame(dt) {
    const d = dt * LS.time.scale, f = LS.focus, U = LS.A.U, sk = LS.sky, day = sk ? sk.day == null ? 1 - sk.night : sk.day : 1;
    U.uFill.value.set(0.035, 0.04, 0.05).multiplyScalar(0.3 + 0.7 * day); U.uRim.value.set(1, 0.92, 0.8).multiplyScalar(0.5 * day);
    if (LS.state !== 'play' && LS.state !== 'title') return;
    const M = folk.mounts, L = folk.list;
    for (let i = 0; i < M.length; i++) { const m = M[i], dd = (m.x - f.x) * (m.x - f.x) + (m.z - f.z) * (m.z - f.z); m.g.visible = dd < 520 * 520; if (m.g.visible) m.anim(dd < 200 * 200 ? d : 0); }
    for (let i = 0; i < L.length; i++) { const a = L[i], dd = (a.x - f.x) * (a.x - f.x) + (a.z - f.z) * (a.z - f.z); a.far = dd > 260 * 260; a.dist2 = dd; a.g.visible = dd < 420 * 420 && !a.hidden; a.rig.shadow(dd < 70 * 70);
      a.rig.lod(a.team === 'player' ? 0 : Math.max(LS.people.small ? 1 : 0, dd < 11 * 11 ? 0 : dd < 36 * 36 ? 1 : 2));      // less of a body the further off it is; phones never draw the fullest
      // people a long way off are moved every second or third frame: nobody can tell, and a busy street costs half as much
      if (a.g.visible) { if (!a.far || a.mount) { a.owed = (a.owed || 0) + d; if ((a.turn = (a.turn || 0) + 1) >= (dd < 70 * 70 || a.mount ? 1 : dd < 150 * 150 ? 2 : 3)) { a.turn = 0; a.anim(a.owed); a.owed = 0; } } else { a.g.position.set(a.x, a.y, a.z); a.hideGun(); } } else a.hideGun(); }
  }
});
})();
