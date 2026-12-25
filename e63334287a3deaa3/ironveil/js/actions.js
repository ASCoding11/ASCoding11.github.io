/* WWII: Frontline: grenades (G) and pings (V).
   Throwing one is a sequence you watch your own hands do (December 2026; until then it left the middle of the screen
   the moment you pressed G, with nothing holding it): the gun drops on its sling, you look down at the webbing on your
   chest where the grenades hang, your right hand closes on one and pulls it off its strap, brings it up, your left
   hand hooks the ring and pulls the pin, the right arm goes back and throws, and the gun comes up again. It takes 1.2 s
   from the key to the grenade leaving your hand (THROW below), and you can walk and look while it happens, but not
   shoot: so a grenade is something you decide on behind cover, not a second trigger. Dying before it leaves your hand
   cancels it and keeps the grenade.
   Once thrown it flies along the view, bounces off walls and the ground (ray cast each step, the velocity reflected
   and damped), and goes off 3.2 s after it left the hand: it kills or wounds soldiers within 7 m that it can "see",
   hurts you within 6 m, and the bang brings everyone nearby. Two per life; ammunition pouches sometimes hold one more.
   Soldiers throw them too (AC.launch with foe set: see enemy.js): the same grenade, half as hard on their own side,
   and the HUD warns you while one lies near you.
   A ping marks whatever you are looking at for 10 seconds. */
(function () {
  'use strict';
  const MO = window.MO, AC = MO.actions = { live: [], ping: null, throwT: -1 };
  const FUSE = 3.2, MAX = 6, hit = {}, v = new THREE.Vector3(), v2 = new THREE.Vector3(), PI = Math.PI;
  let pool = [];
  /* the throw's clock, seconds from the key: the hand reaches the grenade on the webbing; it comes off; it is up in front
     of you; the left hand has the ring; the pin is out; the arm is back; the grenade leaves the hand; all over */
  const THROW = AC.THROW = { reach: 0.3, off: 0.4, hold: 0.66, hook: 0.8, pull: 0.92, back: 1.1, rel: 1.2, end: 1.72 };

  /* A fragmentation grenade's parts (metres, upright, its middle at the origin), added to a Builder: the cast body in
     rows of blocks over a darker core, the fuse on top. lever: the safety lever from the fuse down the side (it flies off
     when the grenade is thrown, so the ones in the air have none). pin: the pin through the fuse and its pull ring. */
  function nadeBody(b) {
    b.add(MO.lathe([[0, -0.054], [0.019, -0.052], [0.0265, -0.04], [0.0285, -0.004], [0.0268, 0.028], [0.018, 0.043], [0.0125, 0.048], [0, 0.048]], 12), 'steel_dark', null, 0.7);
    for (let r = 0; r < 5; r++) { const y = -0.04 + r * 0.0185, R = 0.0262 - Math.abs(r - 1.8) * 0.0017, w = 2 * Math.PI * R / 8 - 0.0028;
      for (let c = 0; c < 8; c++) { const a = (c + (r % 2) * 0) / 8 * PI * 2; b.add(new THREE.BoxGeometry(w, 0.0158, 0.0085), 'paint_olive', MO.xf(Math.sin(a) * R, y, Math.cos(a) * R, 0, a, 0), 0.62 + 0.07 * ((c * 3 + r) % 3)); } }
    b.cyl('steel_dark', 0.0105, 0.0125, 0.014, 0, 0.055, 0, { seg: 8 }); b.box('steel_dark', 0.017, 0.012, 0.021, 0, 0.068, 0, { ch: 0.002 });
  }
  function nadeLever(b) { b.box('steel_dark', 0.026, 0.0028, 0.0125, 0.012, 0.0755, 0, { ch: 0, col: 1.5 }); b.box('steel_dark', 0.0028, 0.03, 0.0125, 0.0262, 0.062, 0, { ch: 0, rz: -0.22, col: 1.5 }); b.box('steel_dark', 0.0028, 0.066, 0.012, 0.0335, 0.016, 0, { ch: 0, rz: 0.05, col: 1.5 }); }
  function nadePin(b, x, y) { b.cyl('steel_dark', 0.0013, 0.0013, 0.03, x + 0.014, y, 0, { rz: PI / 2, seg: 6, col: 3 }); b.add(new THREE.TorusGeometry(0.0105, 0.0013, 5, 14), 'steel_dark', MO.xf(x - 0.009, y - 0.004, 0.0015, 0, 0.25, 0), 3); }
  const PINX = -0.012, PINY = 0.068, RING = new THREE.Vector3(PINX - 0.009, PINY - 0.004, 0.0015);      // the ring's middle, from the grenade's
  const VO = { layer: 1, cast: false, receive: false, ao: false };
  function part(parent, fn) { const g = new THREE.Group(), b = new MO.Builder(); fn(b); b.build(g, VO); parent.add(g); return g; }

  /* ---- what you see of it in the hands: all of it hangs off the camera on the gun's layer, hidden between throws */
  let V = null;
  const K = (t, x, y, z, rx, ry, rz) => ({ t: t, p: new THREE.Vector3(x, y, z), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0, 'YXZ')) });
  const RIG_UP = [0.02, -0.25, -0.42], RIG_DN = [0.02, -0.56, -0.34], SLOT = [[0.055, 0.15, 0.05], [-0.075, 0.15, 0.05]];      // the webbing in view and out of it (camera space); where the two grenades hang on it (its own space)
  const HOLD = K(0, 0.062, -0.078, -0.37, 0.1, -0.5, 0.2);
  /* the right hand: up from the hip to the grenade (those two keys are placed on the webbing each throw), a tug as it
     comes off, up to where you can see it, a twitch as the pin comes out, back past your ear, forward and through, away */
  const RK = [K(0, 0.3, -0.34, -0.3), K(THROW.reach, 0, 0, 0), K(THROW.off, 0, 0, 0), K(THROW.hold, HOLD.p.x, HOLD.p.y, HOLD.p.z, 0.1, -0.5, 0.2), K(THROW.pull - 0.02, HOLD.p.x, HOLD.p.y, HOLD.p.z, 0.1, -0.5, 0.2),
    K(THROW.pull + 0.05, HOLD.p.x + 0.022, HOLD.p.y - 0.004, HOLD.p.z, 0.1, -0.42, 0.05), K(THROW.back, 0.25, 0.05, -0.17, -0.75, -0.25, -0.5), K(THROW.rel + 0.03, 0.04, 0.03, -0.6, 0.15, 0.3, 1.15), K(THROW.rel + 0.3, 0.16, -0.42, -0.45, 0.3, 0.3, 1.3)];
  /* the left hand: in from the left to the ring (placed on the grenade each frame), then out and down with the pin */
  const LK = [K(THROW.hold - 0.14, -0.3, -0.3, -0.32, 0, 0.3, 0.3), K(THROW.hook, 0, 0, 0, 0.1, 0.25, 0.35), K(THROW.pull - 0.03, 0, 0, 0, 0.1, 0.25, 0.35), K(THROW.pull + 0.07, -0.1, -0.06, -0.36, 0.1, 0.5, 0.6), K(THROW.rel + 0.12, -0.34, -0.36, -0.3, 0.2, 0.6, 0.9)];
  const ease = MO.smoother;
  function track(o, keys, t, acc) {       // put o where the keys say at time t (acc: this key is arrived at speeding up, a throw)
    let i = 0; while (i < keys.length - 2 && t > keys[i + 1].t) i++;
    const a = keys[i], b = keys[i + 1]; let k = MO.sat((t - a.t) / (b.t - a.t)); k = acc === i + 1 ? k * k : ease(k);
    o.position.lerpVectors(a.p, b.p, k); o.quaternion.slerpQuaternions(a.q, b.q, k);
  }
  function buildView() {
    const H = MO.gunModel && MO.gunModel.buildNadeHands ? MO.gunModel.buildNadeHands() : null; if (!H) return null;
    const root = new THREE.Group(), rig = new THREE.Group(), q = new THREE.Quaternion();
    // the jacket and webbing: a patch of wool, the two shoulder straps coming down to the belt, a pouch, and a grenade hooked on each strap by its lever
    const B = H.builder();
    B.add(MO.chamferBox(0.74, 0.52, 0.08, 0.035), 'wool_olive', MO.xf(0, 0, -0.04), 2.1);
    B.add(MO.chamferBox(0.2, 0.07, 0.012, 0.004), 'wool_olive', MO.xf(-0.21, 0.14, 0.006, 0, 0, -0.06), 2.6); B.add(new THREE.SphereGeometry(0.0075, 8, 6), 'gun_dark', MO.xf(-0.21, 0.122, 0.014, 0, 0, 0, 1, 1, 0.5), 2);      // a breast pocket's flap and its button
    for (const sx of [-1, 1]) { B.add(MO.chamferBox(0.052, 0.54, 0.008, 0.002), 'gun_web', MO.xf(sx * 0.065 - 0.01, 0, 0.004, 0, 0, sx * -0.05), 2.4); B.add(MO.chamferBox(0.06, 0.02, 0.012, 0.003), 'gun_dark', MO.xf(sx * 0.065 - 0.012, 0.215, 0.008), 2); }
    B.add(MO.chamferBox(0.76, 0.062, 0.012, 0.003), 'gun_web', MO.xf(0, -0.19, 0.006)); B.add(MO.chamferBox(0.07, 0.05, 0.016, 0.004), 'gun_dark', MO.xf(0.0, -0.19, 0.01), 1.7);      // the belt and its buckle
    B.add(MO.chamferBox(0.11, 0.13, 0.05, 0.012), 'gun_web', MO.xf(0.25, -0.1, 0.022), 0.9); B.add(MO.chamferBox(0.115, 0.05, 0.054, 0.01), 'gun_web', MO.xf(0.25, -0.05, 0.023), 1.1);      // an ammunition pouch
    H.done(B, rig);
    const hung = SLOT.map((s) => { const g = part(rig, (b) => { nadeBody(b); nadeLever(b); nadePin(b, PINX, PINY); }); g.position.set(s[0], s[1], s[2]); g.rotation.set(0.6, 0.25, 0.05); return g; });
    rig.rotation.set(-1.05, 0, 0); root.add(rig);
    // the hands; the grenade in the right one, its pin a part of its own; the pin again in the left, shown once it is out
    const nade = part(H.rhand, (b) => { nadeBody(b); nadeLever(b); }), pin = part(nade, (b) => nadePin(b, PINX, PINY)), lpin = part(H.lhand, (b) => nadePin(b, 0.009, 0.004));
    lpin.visible = false; root.add(H.rhand); root.add(H.lhand); root.visible = false; MO.R.camera.add(root);
    return { root: root, rig: rig, hung: hung, r: H.rhand, l: H.lhand, nade: nade, pin: pin, lpin: lpin, q: q, slot: 0, st: 0 };
  }

  AC.init = () => {
    const S = MO.R.scene;
    for (let i = 0; i < MAX; i++) {     // the grenade in the air: the body and its fuse (the lever has gone)
      const b = new MO.Builder(); nadeBody(b);
      const g = new THREE.Group(); b.build(g, { ao: false, dynamic: true }); g.visible = false; S.add(g);
      pool.push({ g: g, on: false, foe: false, p: new THREE.Vector3(), v: new THREE.Vector3(), w: new THREE.Vector3(), t: 0, acc: 0, bounces: 0 });
    }
    AC.nades = pool;
    try { V = buildView(); } catch (e) { MO.errors.push('grenade hands: ' + (e && e.message || e)); V = null; }
  };
  /* put a grenade in the air: where from, its velocity, seconds to the bang, foe = thrown by the enemy. Returns it, or null if all are in use. */
  let thrown = 0;
  AC.launch = (x, y, z, vx, vy, vz, fuse, foe) => {
    const n = pool.find((q) => !q.on); if (!n) return null;
    n.on = true; n.acc = 0; n.no = ++thrown; n.foe = !!foe; n.by = null; n.t = fuse; n.bounces = 0; n.p.set(x, y, z); n.v.set(vx, vy, vz); n.w.set(Math.random() * 12 - 6, Math.random() * 12 - 6, Math.random() * 12 - 6);
    n.g.position.copy(n.p); n.g.visible = true; return n;
  };
  /* A grenade in the air and on the ground. It moves in steps of one size, whatever the screen: until 25 December 2026 the steps followed the
     pictures and there were two different bounces, and which of them it got was chance, so the same throw came down up to 5 m apart on a 60
     and a 120 Hz screen (tests/lands.js). One bounce now, as a lump of iron does it: it comes up a quarter as fast as it went down, and the
     harder it comes down the more the ground holds it, so a lob stops where it lands and a flat throw runs on a little. */
  const NADE = AC.NADE = { step: 1 / 180, up: 0.25, grip: 0.7, wall: 0.62 };
  function strike(n, nx, ny, nz) {
    const vn = n.v.x * nx + n.v.y * ny + n.v.z * nz; if (vn >= 0) return;
    n.v.x -= vn * nx; n.v.y -= vn * ny; n.v.z -= vn * nz;      // what is left runs along the surface
    const vt = n.v.length(), k = ny > 0.7 ? Math.max(0, 1 + NADE.grip * (1 + NADE.up) * vn / Math.max(vt, 1e-4)) : NADE.wall; n.v.multiplyScalar(k); n.w.multiplyScalar(vn < -0.5 ? 0.6 : k);
    if (vn < -0.3) { n.v.x -= NADE.up * vn * nx; n.v.y -= NADE.up * vn * ny; n.v.z -= NADE.up * vn * nz; }
    if (vn < -0.5 && n.bounces++ < 3 && vn < -1) MO.audio && MO.audio.play('shell', { x: n.p.x, y: n.p.y, z: n.p.z, vol: 0.9, pitch: 0.55 });
  }
  function fly(n, h) {
    n.v.y -= 9.8 * h; const sp = n.v.length(), d = sp * h;
    if (d > 1e-5 && MO.phys.ray(n.p.x, n.p.y, n.p.z, n.v.x / sp, n.v.y / sp, n.v.z / sp, d + 0.04, hit, true)) {
      n.p.set(hit.x + hit.nx * 0.045, Math.max(0.045, hit.y + hit.ny * 0.045), hit.z + hit.nz * 0.045); strike(n, hit.nx, hit.ny, hit.nz);
    } else n.p.addScaledVector(n.v, h);
    if (n.p.y < 0.045) { n.p.y = 0.045; strike(n, 0, 1, 0); }
  }
  /* (Warzone's, as it was: every player's page works out the flight of every grenade, so it changes there for everybody at once or not at all) */
  function flyMp(n, dt) {
    const steps = 3, h = dt / steps;
    for (let s = 0; s < steps; s++) {
      n.v.y -= 9.8 * h; const sp = n.v.length(), d = sp * h;
      if (d > 1e-5 && MO.phys.ray(n.p.x, n.p.y, n.p.z, n.v.x / sp, n.v.y / sp, n.v.z / sp, d + 0.04, hit, true)) {
        n.p.set(hit.x + hit.nx * 0.045, Math.max(0.045, hit.y + hit.ny * 0.045), hit.z + hit.nz * 0.045);
        const vn = n.v.x * hit.nx + n.v.y * hit.ny + n.v.z * hit.nz; n.v.x -= 1.4 * vn * hit.nx; n.v.y -= 1.4 * vn * hit.ny; n.v.z -= 1.4 * vn * hit.nz; n.v.multiplyScalar(0.62); n.w.multiplyScalar(0.6); if (hit.ny > 0.7) { n.v.x *= 0.45; n.v.z *= 0.45; }      // the ground grips: it doesn't skid far
        if (n.bounces++ < 3 && sp > 2) MO.audio && MO.audio.play('shell', { x: n.p.x, y: n.p.y, z: n.p.z, vol: 0.9, pitch: 0.55 });
      } else n.p.addScaledVector(n.v, h);
      if (n.p.y < 0.05) { n.p.y = 0.045; if (n.v.y < 0) n.v.y *= -0.3; n.v.x *= 0.82; n.v.z *= 0.82; }
    }
  }
  function stopThrow() { AC.throwT = -1; MO.weapon.stowK = 0; if (V) V.root.visible = false; }
  AC.reset = () => { for (const n of pool) { n.on = false; n.g.visible = false; } AC.ping = null; MO.hud && MO.hud.ping(null); stopThrow(); };

  /* G: start the throw, if there is a grenade and the hands are free */
  AC.throwNade = () => {
    const W = MO.weapon, P = MO.player, A = MO.audio;
    if (AC.throwT >= 0) return;
    if (W.nades <= 0) { W.asked = ''; MO.hud.msg(MO.T('No grenades left')); return; }
    if (W.canThrow && !W.canThrow()) return;
    if (!pool.some((q) => !q.on)) return;
    if (!MO.mp) { W.asked = ''; W.leave(); W.scopeK = 0; }
    AC.throwT = 0; P.kickP -= 0.02; A && A.play('cloth', { vol: 0.9 });
    if (V) { V.st = 0; V.slot = W.nades >= 2 ? 1 : 0; V.root.visible = true; V.nade.visible = false; V.pin.visible = true; V.lpin.visible = false; V.l.visible = false; V.hung.forEach((g, i) => { g.visible = i < Math.min(2, W.nades); }); }
  };
  /* the grenade leaves the hand: from beside your right shoulder, along the view, a little up */
  function release() {
    const W = MO.weapon, P = MO.player, A = MO.audio, cam = MO.R.camera, e = cam.matrixWorld.elements; cam.getWorldDirection(v); const up = MO.clamp(0.25 - v.y * 0.3, 0.05, 0.35);
    let ox = cam.position.x + v.x * 0.5 + e[0] * 0.12, oy = cam.position.y + v.y * 0.5 - 0.04, oz = cam.position.z + v.z * 0.5 + e[2] * 0.12;
    if (!MO.phys.los(cam.position.x, cam.position.y, cam.position.z, ox, oy, oz)) { ox = cam.position.x + v.x * 0.2; oy = cam.position.y - 0.08; oz = cam.position.z + v.z * 0.2; }      // (your shoulder against a wall: from in front of your face instead)
    const n = AC.launch(ox, oy, oz, v.x * 13 + P.vel.x, v.y * 13 + P.vel.y + 13 * up, v.z * 13 + P.vel.z, FUSE, false); if (!n) return;
    MO.emit('nade', n);      // (Versus, mp.js: the others are sent the same throw)
    W.nades--; W.throwKick(); P.kickP += 0.018; P.kickY -= 0.012; A && A.play('swing', { vol: 0.55, pitch: 1.25 }); A && A.play('nade_lever', { vol: 0.8 });
  }
  function stepThrow(dt) {
    const W = MO.weapon, P = MO.player, A = MO.audio, t0 = AC.throwT, t = AC.throwT = t0 + dt, at = (q) => t0 < q && t >= q;
    if (!P.alive || MO.R.hideWeapon) { stopThrow(); return; }
    W.stowK = ease(t / 0.2) * (1 - ease((t - (THROW.end - 0.36)) / 0.36));
    if (at(THROW.off - 0.05)) { A && A.play('nade_off', { vol: 0.9 }); P.kickP += 0.006; }
    if (at(THROW.pull)) { A && A.play('nade_pin', { vol: 0.9 }); P.kickY += 0.006; }
    if (at(THROW.back - 0.12)) A && A.play('cloth', { vol: 0.8, pitch: 1.2 });
    if (at(THROW.rel)) release();
    if (t >= THROW.end) { stopThrow(); return; }
    if (!V) return;
    // the webbing comes up into view as you look down for the grenade, and goes again once it is off
    const up = ease(t / 0.24) * (1 - ease((t - THROW.off - 0.04) / 0.3)), rig = V.rig;
    rig.position.set(MO.lerp(RIG_DN[0], RIG_UP[0], up), MO.lerp(RIG_DN[1], RIG_UP[1], up) + (t > THROW.off - 0.06 && t < THROW.off + 0.1 ? 0.006 * Math.sin((t - THROW.off + 0.06) / 0.16 * PI) : 0), MO.lerp(RIG_DN[2], RIG_UP[2], up));
    rig.visible = up > 0.01; rig.updateMatrix();
    // where the grenade it takes hangs, and how it hangs, in the camera's space: the hand closes on it there
    const s = SLOT[V.slot], hg = V.hung[V.slot];
    RK[1].p.set(s[0], s[1], s[2]).applyMatrix4(rig.matrix); RK[1].q.copy(rig.quaternion).multiply(hg.quaternion);
    RK[2].p.copy(RK[1].p).add(v2.set(0, 0.035, 0.012)); RK[2].q.copy(RK[1].q);
    RK[0].q.copy(RK[1].q);
    track(V.r, RK, t, 7);
    const got = t >= THROW.reach; V.nade.visible = got && t < THROW.rel; hg.visible = !got && V.hung[V.slot].visible;
    V.pin.visible = t < THROW.pull; V.lpin.visible = t >= THROW.pull;
    // the left hand: its fist is built round the ring, so it goes where the ring is
    V.l.visible = t > LK[0].t && t < LK[LK.length - 1].t;
    if (V.l.visible) { V.r.updateMatrix(); LK[1].p.copy(RING).applyMatrix4(V.r.matrix); LK[2].p.copy(LK[1].p); track(V.l, LK, t, 0); }
  }
  function blast(n) {
    const P = MO.player, x = n.p.x, y = Math.max(0.15, n.p.y), z = n.p.z;
    MO.fx.explosion(x, y - 0.3, z, 0.8); MO.audio && MO.audio.play('explosion', { x: x, y: y, z: z, vol: 1 });
    for (const s of MO.enemies.list) { if (!s.alive) continue; const d = Math.hypot(s.x - x, s.z - z); if (d > 7) continue;
      if (!MO.phys.los(x, y + 0.3, z, s.x, 1.0, s.z)) continue; const F = MO.TUNE.enemy.fall.blast; s.hit(Math.round((260 * Math.pow(1 - d / 7, 1.2) + 10) * (n.foe ? 0.5 : 1)), false, s.x - x, s.z - z, false, { x: x, y: y, z: z, f: F[0] + F[1] * Math.pow(1 - d / 7, 1.2), kind: 'blast' }); }
    const dp = Math.hypot(P.pos.x - x, P.pos.z - z), mk = dp < 6 && MO.mp ? MO.mp.blast(n) : 1;      // (Versus, mp.js: your own and the other side's hurt you, your side's do not (0), and harder than the campaign's; it notes whose it was)
    if (dp < 6 && mk > 0 && MO.phys.los(x, y + 0.3, z, P.pos.x, P.pos.y + 1, P.pos.z)) P.damage(Math.round(95 * (1 - dp / 6) * mk), x, z, n.foe ? 'nade' : 'own');
    if (MO.mp) MO.mp.boom(n, x, y, z);      // (Versus: the computer soldiers)
    if (n.foe && MO.squad && !MO.mp) MO.squad.blast(x, y, z, 6, 95);      // his grenades reach the squad too (yours never do)
    MO.emit('shot', x, z); MO.enemies.shout(x, z, 35, P.pos.x, P.pos.z);
  }
  AC.update = (dt) => {
    const I = MO.input, P = MO.player;
    if ((MO.mp ? I.nadeP && !MO.weapon.reloading : MO.weapon.asked === 'g') && P.alive && !MO.R.hideWeapon && (MO.mission.state === 'play')) AC.throwNade();      // (the campaign keeps the press until the hands are free: weapon.js)
    if (AC.throwT >= 0) stepThrow(dt);
    if (I.pingP && P.alive) { const cam = MO.R.camera; cam.getWorldDirection(v);
      const d = MO.phys.ray(cam.position.x, cam.position.y, cam.position.z, v.x, v.y, v.z, 160, hit, true) ? hit.t : 70;      // nothing in the way: mark a spot in the distance
      AC.ping = { x: cam.position.x + v.x * d, y: Math.max(0.3, cam.position.y + v.y * d + 0.3), z: cam.position.z + v.z * d, t: 10 }; MO.hud.ping(AC.ping); MO.audio && MO.audio.play('ui_click', { vol: 0.5 }); }
    if (AC.ping) { AC.ping.t -= dt; if (AC.ping.t <= 0) { AC.ping = null; MO.hud.ping(null); } }
    for (const n of pool) { if (!n.on) continue;
      n.t -= dt;
      if (MO.mp) flyMp(n, dt); else { n.acc += dt; while (n.acc >= NADE.step) { n.acc -= NADE.step; fly(n, NADE.step); } }
      n.g.position.copy(n.p); if (n.acc) { n.g.position.addScaledVector(n.v, n.acc); n.g.position.y = Math.max(n.g.position.y, 0.045); }      // (drawn where it is by now, between two steps)
      n.g.rotation.x += n.w.x * dt; n.g.rotation.y += n.w.y * dt; n.g.rotation.z += n.w.z * dt;
      if (n.t <= 0) { n.on = false; n.g.visible = false; blast(n); }
    }
  };
})();
