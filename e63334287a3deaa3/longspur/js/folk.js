/*
 * Longspur: people and horses. Everyone on two legs is an Actor (the player, townsfolk, the Kell gang) and every horse
 * is a Mount; both are only bodies here: where they stand, how they move over the land, how they are posed and what
 * happens when they are hit. What they decide to do comes from outside (player.js, life.js) through a few fields:
 *
 *   actor.mvx, mvz       the speed it wants over the ground, m/s          actor.aiming, aimYaw, aimPitch   where it points
 *   actor.gun            'revolver' | 'rifle' | 'shot' | null             actor.drawn                      gun in hand
 *   mount.ctl            { a: heading it wants (or null), v: speed it wants }
 *
 * People are MK.human (../modelkit.js) dressed for the 1880s: a long-sleeved shirt, often a waistcoat, boots, and a hat,
 * bandana, badge, holster or long skirt added through its `extra` hook. Horses are the animals in animals.js.
 *
 *   LS.folk.person(look) -> MK rig         look: { seed, woman, hat, mask, star, holster, shirt, vest, pants, skin, h }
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
const V1 = new T.Vector3(), V2 = new T.Vector3(), V3 = new T.Vector3(), Q1 = new T.Quaternion(), N3 = { x: 0, y: 1, z: 0 }, P2 = { x: 0, z: 0 };

// ---------- how people look ----------
const SKIN = ['#e0ac84', '#c68a62', '#a8704a', '#8a5a3c', '#6b4530', '#d9a078'], HAIRC = ['#2a1c14', '#3d2b1c', '#59402a', '#1a1412', '#8a6a44', '#9a958e', '#6b2f1a'];
const SHIRT = ['#b8a98c', '#8f9aa6', '#a65b45', '#6d7a5e', '#c9c2b2', '#77634f', '#93846a', '#5d6a7d'], VEST = ['#3a2e23', '#4b3a2c', '#2b2f3a', '#5a4632', '#3d4034', '#5b2f28'];
const PANTS = ['#3a3530', '#4a4034', '#2f3640', '#5b4a38', '#44403a'], HATC = ['#3a2c20', '#5a4632', '#1f1b18', '#8a7658', '#b9a888', '#4a4038'], DRESS = ['#6b4a5a', '#4f6272', '#7a6a48', '#5a6b4f', '#8a5348', '#77706a'];
folk.person = function (o) {
  const r = LS.rand((o.seed || 1) * 7919 + 13), pk = (a) => a[Math.floor(r() * a.length)], woman = !!o.woman, H = o.h || (woman ? 1.6 + r() * 0.08 : 1.73 + r() * 0.12);
  const skin = o.skin || pk(SKIN), shirt = o.shirt || pk(woman ? DRESS : SHIRT), vest = woman || o.vest === 0 ? null : o.vest || (r() < 0.62 ? pk(VEST) : null), pants = o.pants || pk(PANTS);
  const hatC = o.hat === 0 ? null : o.hat || (woman ? (r() < 0.45 ? pk(HATC) : null) : r() < 0.9 ? pk(HATC) : null), hairC = o.hair || pk(HAIRC), beard = woman ? 0 : o.beard != null ? o.beard : r() < 0.55 ? 0.3 + r() * 0.7 : 0;
  const top = { kind: 'long', c: vest || shirt, sleeve: shirt, tuck: true }; if (vest) top.paint = (x, y, z) => (z > 0.02 && y > 0.6 && Math.abs(x) < 0.012 + (y - 0.6) * 0.14 ? shirt : vest);
  const extra = (add, J) => {
    const pt = (g, c, rr, m) => MK.paint(g, c, { r: rr == null ? 0.85 : rr, m: m || 0 });
    if (hatC) { const y = J.head + 0.03 * H, w = (woman ? 0.092 : 0.108) * H, dk = MK.mix(hatC, '#000000', 0.35);
      add(pt(MK.at(MK.blob(16, 6, (d) => [d[0] * w, d[1] * 0.005 * H + 0.026 * H * d[0] * d[0] - 0.008 * H * d[2] * d[2], d[2] * w * 1.14]), 0, y, 0.004 * H), hatC, 0.9), 'head');
      add(pt(MK.at(MK.blob(14, 9, (d) => { const up = Math.max(0, d[1]); return [d[0] * 0.052 * H * (1 - 0.14 * up), d[1] > 0 ? d[1] * 0.074 * H - 0.014 * H * Math.exp(-d[0] * d[0] * 26) * up * up : d[1] * 0.008 * H, d[2] * 0.062 * H * (1 - 0.1 * up)]; }), 0, y + 0.004 * H, 0.002 * H), (x, yy) => (yy < y + 0.02 * H ? dk : hatC), 0.9), 'head'); }
    if (o.mask) add(pt(MK.at(MK.ball(0.0465 * H, 0.031 * H, 0.057 * H, 10), 0, J.head - 0.037 * H, 0.011 * H), o.mask, 0.95), 'head');
    if (o.star) add(pt(MK.at(MK.ball(0.015 * H, 0.015 * H, 0.004 * H, 6), 0.046 * H, 0.742 * H, 0.066 * H), '#e0a83a', 0.3, 1), 'chest');
    if (o.holster) { add(pt(MK.at(MK.box(0.03 * H, 0.09 * H, 0.05 * H, 0.008 * H), -0.103 * H, 0.47 * H, 0.004 * H), '#2f1c12', 0.6), 'thR'); add(pt(MK.at(MK.box(0.022 * H, 0.04 * H, 0.03 * H, 0.006 * H), -0.106 * H, 0.525 * H, -0.004 * H), '#4a2f1c', 0.6), 'thR'); }
    if (woman) add(pt(MK.loft([{ y: 0.6 * H, w: 0.082 * H, f: 0.06 * H, b: 0.056 * H }, { y: 0.5 * H, w: 0.118 * H, f: 0.092 * H, b: 0.1 * H }, { y: 0.3 * H, w: 0.152 * H, f: 0.132 * H, b: 0.14 * H }, { y: 0.06 * H, w: 0.19 * H, f: 0.17 * H, b: 0.18 * H }], { seg: 14, sub: 2, cap: 'none' }), (x, y) => MK.mix(shirt, '#000000', 0.12 + 0.1 * Math.sin(Math.atan2(x, 0.1) * 9)), 0.9), 'hips');
  };
  return MK.human({ h: H, detail: o.detail == null ? 1 : o.detail, skin, hair: { style: woman ? 'long' : hatC ? 'short' : pk(['short', 'side', 'buzz', 'fade']), color: hairC }, face: { beard },
    build: { shoulder: (woman ? 0.9 : 1) + r() * 0.1, chest: (woman ? 0.94 : 1) + r() * 0.1, waist: 0.94 + r() * (o.stout ? 0.4 : 0.16), arm: 1 + r() * 0.08, leg: 1 },
    top, bottom: { kind: 'pants', c: woman ? MK.mix(shirt, '#000000', 0.3) : pants, belt: '#2a1d14' }, shoes: { c: o.boots || pk(['#3a2618', '#2a1d14', '#4a3423']), sole: '#17110d', high: 1 }, gloves: o.gloves || null, extra });
};

// ---------- guns as shapes: barrel along +z, the trigger hand at the origin ----------
const gunGeo = {}, STEEL = '#2b2d30', GWOOD = '#5a3320';
let gunMat = null;
folk.gunMesh = function (kind) {
  if (!gunGeo[kind]) { const L = [], st = (g, c) => L.push(MK.paint(g, c || STEEL, { r: 0.34, m: 0.85 })), wd = (g) => L.push(MK.paint(g, GWOOD, { r: 0.55 }));
    if (kind === 'revolver') { st(MK.tube([[0, 0.046, 0.05], [0, 0.046, 0.26]], 0.0085, 6, { straight: true })); st(MK.at(MK.ball(0.019, 0.022, 0.03, 8), 0, 0.04, 0.045)); st(MK.at(MK.box(0.014, 0.03, 0.06, 0.004), 0, 0.03, 0.01)); wd(MK.at(MK.box(0.024, 0.085, 0.034, 0.008), 0, -0.022, -0.016, 0.32)); }
    else if (kind === 'rifle') { st(MK.tube([[0, 0.052, 0.1], [0, 0.052, 0.8]], 0.009, 6, { straight: true })); st(MK.tube([[0, 0.032, 0.12], [0, 0.032, 0.7]], 0.008, 6, { straight: true })); st(MK.at(MK.box(0.03, 0.06, 0.2, 0.006), 0, 0.036, 0.04), '#a8863c'); wd(MK.at(MK.box(0.03, 0.085, 0.34, 0.012), 0, 0.0, -0.24, 0.14)); wd(MK.at(MK.box(0.034, 0.04, 0.24, 0.01), 0, 0.03, 0.3)); }
    else { for (const sx of [-0.0115, 0.0115]) st(MK.tube([[sx, 0.05, 0.08], [sx, 0.05, 0.74]], 0.0112, 6, { straight: true })); st(MK.at(MK.box(0.04, 0.06, 0.16, 0.008), 0, 0.036, 0.02)); wd(MK.at(MK.box(0.032, 0.09, 0.34, 0.012), 0, 0.0, -0.24, 0.14)); wd(MK.at(MK.box(0.044, 0.036, 0.22, 0.01), 0, 0.028, 0.26)); }
    gunGeo[kind] = MK.join(L); }
  if (!gunMat) gunMat = MK.mat({});
  const m = new T.Mesh(gunGeo[kind], gunMat); m.castShadow = true; m.len = kind === 'revolver' ? 0.26 : kind === 'rifle' ? 0.8 : 0.74; m.fore = kind === 'revolver' ? 0 : 0.3; return m;
};

// ---------- moving a body over the land ----------
// p: { x, z, y }; tries to go by (dx, dz); r radius, tall height, slope: tan of the steepest climb, deep: deepest water
function travel(p, dx, dz, r, tall, slope, deep, nofloor) {
  const d = Math.hypot(dx, dz); if (d < 1e-6) { p.y = col.ground(p.x, p.z, p.y); return; }
  let nx = p.x + dx, nz = p.z + dz;
  const h0 = land.h(p.x, p.z), h1 = land.h(nx, nz);
  if (h1 - h0 > slope * d && h1 > col.ground(nx, nz, p.y) - 0.01) { land.n(nx, nz, N3); const gl = Math.hypot(N3.x, N3.z); if (gl > 1e-4) { const ux = -N3.x / gl, uz = -N3.z / gl, up = dx * ux + dz * uz; if (up > 0) { dx -= ux * up; dz -= uz * up; nx = p.x + dx; nz = p.z + dz; if (land.h(nx, nz) - h0 > slope * Math.hypot(dx, dz) + 0.02) { nx = p.x; nz = p.z; } } } }
  const w1 = land.depth(nx, nz); if (w1 > deep && w1 > land.depth(p.x, p.z)) { nx = p.x; nz = p.z; p.wet = 2; }
  if (nofloor) { const g2 = col.ground(nx, nz, p.y); if (col.kind && g2 > land.h(nx, nz) + 0.12) { nx = p.x; nz = p.z; } }   // a horse stays off the porches
  const lim = 1930; nx = clamp(nx, -lim, lim); nz = clamp(nz, -lim, lim);
  P2.x = nx; P2.z = nz; for (let i = 0; i < 2; i++) if (!col.push(P2, r, p.y, tall)) break;
  p.x = P2.x; p.z = P2.z; const g = col.ground(p.x, p.z, p.y); p.floor = col.kind; p.y = g > p.y ? Math.min(g, p.y + 9 * Math.max(d, 0.02)) : Math.max(g, p.y - 14 * Math.max(d, 0.02));
}
folk.travel = travel;

// A rider's leg goes round the horse: the ankle to a place beside its barrel (`to`, in the world), the knee forward and
// `out` to the side, the foot level with the heel down. The same two-bone reach MK.reach does for an arm.
const LT = new T.Vector3(), LA = new T.Vector3(), LB = new T.Vector3(), LC = new T.Vector3(), LM1 = new T.Matrix4(), LM2 = new T.Matrix4(), LIM = new T.Matrix4(), LQ = new T.Quaternion(), LQ2 = new T.Quaternion(), LE = new T.Euler(0, 0, 0, 'YXZ');
function basis(m, a, b) { a.normalize(); b.addScaledVector(a, -a.dot(b)).normalize(); LC.crossVectors(a, b); return m.makeBasis(a, b, LC); }
function legTo(rig, left, to, out) {
  const B = rig.B, th = left ? B.thL : B.thR, kn = left ? B.knL : B.knR, ft = left ? B.ftL : B.ftR, l1 = rig.thigh, l2 = rig.shin, sg = left ? 1 : -1;
  B.hips.updateWorldMatrix(true, false); LIM.copy(B.hips.matrixWorld).invert(); LT.copy(to).applyMatrix4(LIM).sub(th.position);
  const d = clamp(LT.length(), Math.abs(l1 - l2) + 0.02, l1 + l2 - 0.004), e = PI - Math.acos(clamp((l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2), -1, 1));
  basis(LM1, LA.set(0, -l1 - l2 * Math.cos(e), -l2 * Math.sin(e)), LB.set(0, 0, 1)); basis(LM2, LA.copy(LT), LB.set(sg * out, 0.1, 1));
  th.quaternion.setFromRotationMatrix(LM2.multiply(LM1.transpose())); kn.rotation.set(e, 0, 0);
  kn.updateWorldMatrix(true, false); kn.getWorldQuaternion(LQ).invert(); rig.g.getWorldQuaternion(LQ2); ft.quaternion.copy(LQ).multiply(LQ2).multiply(LQ2.setFromEuler(LE.set(-0.16, sg * 0.3, 0)));
}

// ---------- a person ----------
class Actor {
  constructor(look, x, z, a) {
    this.look = look || {}; this.rig = folk.person(this.look); this.g = this.rig.g; this.g.rotation.order = 'YXZ'; this.rig.mesh.castShadow = true; this.H = this.rig.H;
    this.x = x; this.z = z; this.y = land.h(x, z); this.a = a || 0; this.vx = 0; this.vz = 0; this.mvx = 0; this.mvz = 0; this.r = TU.player.radius; this.tall = this.H;
    this.hp = this.hpMax = this.look.hp || 60; this.team = this.look.team || 'town'; this.name = this.look.name || ''; this.dead = false; this.deadT = 0; this.fall = 0; this.flinch = 0; this.cower = 0; this.crouch = 0;
    this.gun = null; this.gunMesh = null; this.drawn = false; this.aiming = false; this.aimK = 0; this.aimYaw = this.a; this.aimPitch = 0; this.kick = 0;
    this.mount = null; this.phase = LS.rnd() * 6; this.seed = LS.rnd() * 100; this.P = {}; this.sp = 0; this.back = false; this.wet = 0; this.floor = null; this.data = {}; this.far = false;
    gfx.scene.add(this.g); folk.list.push(this); this.place();
  }
  setGun(kind) { if (this.gun === kind) return; if (this.gunMesh) gfx.scene.remove(this.gunMesh); this.gun = kind; this.gunMesh = kind ? folk.gunMesh(kind) : null; if (this.gunMesh) { this.gunMesh.visible = false; gfx.scene.add(this.gunMesh); } }
  place(x, z, a) { if (x != null) { this.x = x; this.z = z; this.y = col.ground(x, z, land.h(x, z) + 0.6); } if (a != null) this.a = this.aimYaw = a; this.g.position.set(this.x, this.y, this.z); this.g.rotation.set(0, this.a, 0); }
  eye(v) { return v.set(this.g.position.x, this.g.position.y + this.H * (0.9 - 0.3 * this.crouch), this.g.position.z); }
  muzzle(v) { if (this.gunMesh && this.gunMesh.visible) return v.set(0, 0.05, this.gunMesh.len).applyMatrix4(this.gunMesh.matrixWorld); return this.eye(v); }
  ride(m) { if (this.mount || m.rider || m.dead) return false; this.mount = m; m.rider = this; this.vx = this.vz = this.mvx = this.mvz = 0; this.a = m.a; return true; }
  off(side) { const m = this.mount; if (!m) return; this.mount = null; m.rider = null; const s = side || 1; this.x = m.x - Math.cos(m.a) * 1.15 * s; this.z = m.z + Math.sin(m.a) * 1.15 * s; P2.x = this.x; P2.z = this.z; col.push(P2, this.r, m.y, this.tall); this.x = P2.x; this.z = P2.z; this.y = col.ground(this.x, this.z, m.y + 0.6); this.a = m.a; this.g.rotation.x = 0; }
  // dmg points; by: who did it (an Actor, or null); part: 'head' | 'body' | 'leg'
  hurt(dmg, by, part) {
    if (this.dead || this.safe) return false; this.hp -= dmg; this.flinch = 1; this.lastHurt = LS.time.t; this.hurtBy = by || null; LS.emit('hurt', this, by, part);
    if (this.hp <= 0) { this.hp = 0; this.dead = true; this.deadT = 0; this.aiming = false; this.mvx = this.mvz = 0; this.fallA = by ? Math.atan2(this.x - by.x, this.z - by.z) : this.a + PI; if (this.mount) { const m = this.mount; this.off(); m.spook(by); } LS.emit('death', this, by, part); }
    return true;
  }
  step(dt) {
    if (this.dead) { this.deadT += dt; this.fall = Math.min(1, this.fall + dt * 1.9); this.vx = this.vz = 0; this.sp = 0; return; }
    this.flinch = Math.max(0, this.flinch - dt * 3.2); this.kick = Math.max(0, this.kick - dt * 7); this.aimK = lerp(this.aimK, this.aiming && this.gun ? 1 : 0, ease(13, dt));
    if (this.mount) { this.x = this.mount.x; this.z = this.mount.z; this.y = this.mount.y; this.sp = 0; this.a = this.mount.a; return; }
    const k = ease(TU.player.accel * (this.floor || this.y <= land.h(this.x, this.z) + 0.05 ? 1 : 1), dt), wet = land.depth(this.x, this.z), slow = 1 - 0.55 * smooth(0.25, 1.1, wet);
    this.vx = lerp(this.vx, this.mvx * slow, k); this.vz = lerp(this.vz, this.mvz * slow, k); this.wet = wet > 0.15 ? 1 : 0;
    const ox = this.x, oz = this.z; travel(this, this.vx * dt, this.vz * dt, this.r, this.tall, TU.player.slope, 1.25);
    const mx = (this.x - ox) / dt, mz = (this.z - oz) / dt; this.sp = Math.hypot(mx, mz); if (this.sp < Math.hypot(this.vx, this.vz) * 0.5) { this.vx = mx; this.vz = mz; }
    const want = this.aimK > 0.3 || this.face != null ? (this.face != null && this.aimK <= 0.3 ? this.face : this.aimYaw) : this.sp > 0.25 ? Math.atan2(this.vx, this.vz) : this.a;
    this.back = this.aimK > 0.3 && this.sp > 0.3 && Math.cos(Math.atan2(this.vx, this.vz) - this.a) < -0.2;
    this.a = turnTo(this.a, want, TU.player.turn * dt);
  }
  anim(dt) {
    const rig = this.rig, P = this.P, H = this.H, g = this.g, t = LS.time.t + this.seed; for (const k in P) P[k] = 0; P.float = false;
    if (this.dead) {
      const f = this.fall, e = f * f * (3 - 2 * f); P.la = P.ra = -0.5 * e; P.lo = 0.9 * e; P.ro = 0.7 * e; P.le = 0.5 * e; P.re = 0.9 * e; P.ll = 0.25 * e; P.lk = 0.5 * e; P.rl = -0.05; P.rk = 0.15 * e; P.nx = -0.3 * e; P.float = true;
      MK.pose(rig, P, ease(9, dt)); const gy = col.ground(this.x, this.z, this.y + 0.5); g.position.set(this.x, gy + 0.13 * e, this.z); g.rotation.set(-e * PI / 2 * 0.985, this.fallA + PI, 0); this.hideGun(); return;
    }
    const m = this.mount;
    if (m) {
      const gal = smooth(7, 12, m.v), mv = smooth(0.3, 2, m.v), bob = Math.sin(m.rig.phase * PI * 2 * (m.v > 6 ? 1 : 2));
      P.float = true; P.ll = P.rl = 1.02 - 0.1 * gal; P.lz = P.rz = 0.42; P.lk = P.rk = 1.12 + 0.12 * gal; P.lf = P.rf = 0.25; P.sx = 0.06 + 0.2 * gal + 0.03 * bob * mv; P.cx = 0.05 + 0.12 * gal; P.nx = -0.1 - 0.3 * gal; P.up = (0.02 + 0.05 * gal) * (0.5 + 0.5 * bob) * mv;
      P.la = 0.62 + 0.1 * gal; P.ra = 0.62 + 0.1 * gal; P.le = 1.0; P.re = 1.0; P.lo = 0.12; P.ro = 0.12; P.cy = 0;
      MK.pose(rig, P, ease(12, dt)); m.seat.getWorldPosition(V1); g.position.set(V1.x, V1.y - 0.5 * H, V1.z); const tw = this.aimK > 0.3 ? clamp(wrap(this.aimYaw - m.a), -2.2, 2.2) : 0; g.rotation.set(-m.g.rotation.x * 0.6, m.a + tw * 0.75, 0); this.a = m.a + tw;
      // the legs stay round the horse whichever way the body turns: ankles beside the barrel, a little higher and further back at a gallop
      g.updateMatrixWorld(true); const lo = 0.322 * m.size, ct = Math.cos(tw * 0.75), st = Math.sin(tw * 0.75);
      for (let sd = 1; sd >= -1; sd -= 2) { const lx = sd * lo, lz = 0.25 - 0.07 * gal; legTo(rig, sd > 0, V2.set(lx * ct - lz * st, rig.hipY - 0.6 + 0.05 * gal, lx * st + lz * ct).applyMatrix4(g.matrixWorld), 0.55); }
    } else {
      if (this.sp > 0.18) { this.phase += MK.cadence(this.sp, H) * dt; MK.stride(P, this.phase, this.sp, { back: this.back }); } else MK.idle(P, t);
      const cr = Math.max(this.cower, this.crouch * 0.7);
      if (cr > 0.01) { P.ll = lerp(P.ll, 1.25, cr); P.rl = lerp(P.rl, 1.05, cr); P.lk = lerp(P.lk, 2.05, cr); P.rk = lerp(P.rk, 2.1, cr); P.sx += 0.4 * cr; P.cx += 0.25 * cr; if (this.cower > 0.01) { const c = this.cower; P.la = lerp(P.la, 2.5, c); P.ra = lerp(P.ra, 2.6, c); P.le = lerp(P.le, 2.0, c); P.re = lerp(P.re, 1.9, c); P.nx += 0.35 * c; } }
      if (this.flinch > 0) { P.cx += 0.3 * this.flinch; P.cy += 0.25 * this.flinch; P.nx += 0.2 * this.flinch; }
      if (this.aimK > 0.05) { P.cy += 0.18 * this.aimK * (this.gun === 'revolver' ? 0 : 1); P.nx -= this.aimPitch * 0.5 * this.aimK; }
      MK.pose(rig, P, ease(this.sp > 0.18 ? 20 : 10, dt)); g.position.set(this.x, this.y, this.z); g.rotation.set(0, this.a, 0);
    }
    // the gun: on the aim line while aiming, carried in the hand otherwise
    const gm = this.gunMesh; if (!gm) return;
    if (!this.drawn && this.aimK < 0.05) { gm.visible = false; return; }
    gm.visible = true; g.updateMatrixWorld(true);
    if (this.aimK > 0.5) {
      const cy = Math.cos(this.aimPitch), dx = Math.sin(this.aimYaw) * cy, dy = Math.sin(this.aimPitch), dz = Math.cos(this.aimYaw) * cy, rx = -Math.cos(this.a), rz = Math.sin(this.a), long = this.gun !== 'revolver', kb = this.kick;
      const fw = (long ? 0.2 : 0.5) - 0.07 * kb, up = (long ? 0.775 : 0.79) * H + (long ? 0.01 : 0.02) * kb - (m ? 0 : 0.3 * H * this.crouch), sd = long ? 0.14 : 0.17;
      gm.position.set(g.position.x + rx * sd + dx * fw, g.position.y + up + dy * fw, g.position.z + rz * sd + dz * fw); V2.set(gm.position.x + dx, gm.position.y + dy + 0.12 * kb, gm.position.z + dz); gm.lookAt(V2); gm.updateMatrixWorld(true);
      MK.reach(rig, false, gm.position, this.aimK, 0.35); if (long) { V3.set(0, 0.02, gm.fore).applyMatrix4(gm.matrixWorld); MK.reach(rig, true, V3, this.aimK, 0.55); }
    } else { const grip = rig.hand(false); grip.updateWorldMatrix(true, false); grip.getWorldPosition(gm.position); grip.getWorldQuaternion(Q1); gm.quaternion.copy(Q1); gm.updateMatrixWorld(true); }
  }
  hideGun() { if (this.gunMesh) this.gunMesh.visible = false; }
  // the shapes a bullet can hit, as [x, y, z, radius, part] in the world
  hitShapes(out) {
    out.length = 0; if (this.dead) return out; const p = this.g.position, H = this.H, c = this.cower > 0.5 || this.crouch > 0.5 ? 0.62 : 1;
    out.push([p.x, p.y + H * 0.935 * c, p.z, 0.125, 'head'], [p.x, p.y + H * 0.77 * c, p.z, 0.2, 'body'], [p.x, p.y + H * 0.6 * c, p.z, 0.19, 'body'], [p.x, p.y + H * 0.42 * c, p.z, 0.17, 'leg'], [p.x, p.y + H * 0.2 * c, p.z, 0.15, 'leg']); return out;
  }
  remove() { gfx.scene.remove(this.g); if (this.gunMesh) gfx.scene.remove(this.gunMesh); this.rig.dispose(); const i = folk.list.indexOf(this); if (i >= 0) folk.list.splice(i, 1); if (this.mount) { this.mount.rider = null; this.mount = null; } this.gone = true; }
}
folk.Actor = Actor;

// ---------- a horse ----------
const GAITS = TU.horse.gaits;
class Mount {
  constructor(coat, x, z, a, tack) {
    this.coat = coat || 'bay'; this.tack = tack !== false; this.rig = new LS.A.Rig((this.tack ? 'horse_' : 'mustang_') + this.coat); this.g = this.rig.g; this.size = this.rig.size;
    this.seat = new T.Object3D(); this.seat.position.set(0, 0.31, 0.47); this.rig.B.root.add(this.seat);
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
    const ox = this.x, oz = this.z; travel(this, Math.sin(this.a) * this.v * dt, Math.cos(this.a) * this.v * dt, this.r, 1.7, TU.horse.slope, 1.75, true);
    const moved = Math.hypot(this.x - ox, this.z - oz) / Math.max(dt, 1e-4); if (moved < this.v * 0.45) this.v = Math.max(moved, this.v - 30 * dt);
    this.turn = turn;
  }
  anim(dt) {
    const s = this.s, g = this.g; s.v = this.v; s.turn = clamp((this.turn || 0) * 0.5, -1, 1); s.fall = this.fall; s.alert = this.rider || this.mode !== 'stay' ? 0.6 : 0.15;
    s.graze = !this.rider && this.mode === 'stay' && this.v < 0.1 && Math.sin(this.t * 0.21 + this.home.x) > 0.25 ? 1 : 0;
    this.rig.update(dt, s);
    const e = 1.1, sl = (land.h(this.x + Math.sin(this.a) * e, this.z + Math.cos(this.a) * e) - land.h(this.x - Math.sin(this.a) * e, this.z - Math.cos(this.a) * e)) / (2 * e); this.pitch = lerp(this.pitch, this.floor ? 0 : -Math.atan(sl) * 0.85, ease(6, dt));
    const f = this.fall, fe = f * f * (3 - 2 * f); g.position.set(this.x, this.y + fe * 0.05, this.z); g.rotation.set(this.pitch * (1 - fe), this.a, fe * 1.5); g.updateMatrixWorld(true);
  }
  // [x, y, z, r, part]: a bullet's targets; head and chest count for more
  hitShapes(out) {
    out.length = 0; if (this.dead) return out; const s = Math.sin(this.a), c = Math.cos(this.a), z = this.size, y = this.y;
    out.push([this.x + s * 0.3 * z, y + 1.05 * z, this.z + c * 0.3 * z, 0.36 * z, 'body'], [this.x - s * 0.35 * z, y + 1.05 * z, this.z - c * 0.35 * z, 0.36 * z, 'body'], [this.x + s * 1.05 * z, y + 1.55 * z, this.z + c * 1.05 * z, 0.2 * z, 'head']); return out;
  }
  remove() { gfx.scene.remove(this.g); this.rig.dispose(); const i = folk.mounts.indexOf(this); if (i >= 0) folk.mounts.splice(i, 1); if (this.rider) { this.rider.mount = null; this.rider = null; } this.gone = true; }
}
folk.Mount = Mount;
folk.clear = function (keep) { for (const a of folk.list.slice()) if (!keep || !keep(a)) a.remove(); for (const m of folk.mounts.slice()) if (!keep || !keep(m)) m.remove(); };

LS.system({ name: 'folk', order: 7,
  init() { LS.A = LS.makeAnimals(T, MK); },
  step(dt) { const L = folk.list, M = folk.mounts; for (let i = 0; i < M.length; i++) M[i].step(dt); for (let i = 0; i < L.length; i++) L[i].step(dt); },
  frame(dt) {
    const d = dt * LS.time.scale, f = LS.focus, U = LS.A.U, sk = LS.sky, day = sk ? sk.day == null ? 1 - sk.night : sk.day : 1;
    U.uFill.value.set(0.035, 0.04, 0.05).multiplyScalar(0.3 + 0.7 * day); U.uRim.value.set(1, 0.92, 0.8).multiplyScalar(0.5 * day);
    if (LS.state !== 'play' && LS.state !== 'title') return;
    const M = folk.mounts, L = folk.list;
    for (let i = 0; i < M.length; i++) { const m = M[i], dd = (m.x - f.x) * (m.x - f.x) + (m.z - f.z) * (m.z - f.z); m.g.visible = dd < 520 * 520; if (m.g.visible) m.anim(dd < 200 * 200 ? d : 0); }
    for (let i = 0; i < L.length; i++) { const a = L[i], dd = (a.x - f.x) * (a.x - f.x) + (a.z - f.z) * (a.z - f.z); a.far = dd > 260 * 260; a.g.visible = dd < 420 * 420 && !a.hidden; a.rig.mesh.castShadow = dd < 70 * 70; if (a.g.visible) { if (!a.far || a.mount) a.anim(d); else { a.g.position.set(a.x, a.y, a.z); a.hideGun(); } } else a.hideGun(); }
  }
});
})();
