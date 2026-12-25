/*
 * Curb Club: how a skater moves: every pose, the push, tricks, landings and falls. Needs look.js and crew.js.
 */
(function () {
'use strict';
const T = window.THREE, MK = window.MK, CC = window.CC, PI = Math.PI, TAU = PI * 2, { clamp, lerp, smooth } = MK;
const CG = window.CG, DECKS = CG.DECKS, { RIDE, BL, BW } = CG;
/*
 * A skater on screen. look: { crew: index, deck: index, fit: index }. draw(s, dt) poses it from a CC.Skater, or from any
 * object with the same fields (other players): p f n st sw spin flip grab gd man bal rev crouch v landT hard.
 */
// How each grab throws the whole skater about, as seen from behind: [nose up, twist, lean] in radians. This is what tells
// one grab from another at a glance, so keep them far apart.
const TWEAK = { Indy: [0.15, -0.75, -0.3], Melon: [0.1, 0.75, 0.35], Nosegrab: [-0.75, 0.35, 0.1], Tailgrab: [0.8, -0.3, -0.1], Mute: [-0.2, 1.15, 0.55], Stalefish: [0.1, -1.15, -0.6], Method: [0.35, 0.95, 0.95], Roastbeef: [0.35, -0.95, -0.95] };
class Rider {
  constructor(S, look, detail) {
    this.S = S; this.g = new T.Group(); this.tilt = new T.Group(); this.bodyG = new T.Group(); this.boardG = new T.Group(); this.g.add(this.tilt); this.tilt.add(this.bodyG, this.boardG); this.q = new T.Quaternion(); this.has = false; this.P = {}; this.k = {}; this.flail = 0; this.bq = new T.Quaternion(); this.t = 0; this.lift = 0; this.crouch = 0.3; this.detail = detail == null ? 1 : detail; this.setLook(look); S.scene.add(this.g);
  }
  setLook(l) {
    const c = CG.CREW[l.crew] || CG.CREW[0], f = CG.FITS[l.fit] || CG.FITS[0], key = [c.id, f.id, l.deck].join(); if (key === this.key) return; this.key = key; this.goofy = !!c.goofy; if (this.rig) { this.bodyG.remove(this.rig.g); this.rig.dispose(); this.boardG.clear(); }
    this.rig = CG.person(l, this.detail, this.S.low); this.bodyG.add(this.rig.g);
    this.board = CG.board(DECKS[l.deck] || DECKS[0]); this.boardG.add(this.board);
  }
  dispose() { this.S.scene.remove(this.g); this.rig.dispose(); }
  draw(s, dt, pos) {
    this.sw = !!s.sw !== this.goofy; const P = this.P, r = this.rig, k = this.k; for (const n in P) P[n] = 0; r.B.ftL.rotation.set(0, 0, 0); r.B.ftR.rotation.set(0, 0, 0); this.t += dt; const sp = Math.hypot(s.v[0], s.v[1], s.v[2]), air = s.st === 'air', gr = s.st === 'grind', lip = s.st === 'lip', bail = s.st === 'bail';
    const p = pos || s.p; this.g.position.set(p[0], p[1], p[2]);
    // stand the skater up on the surface, easing so facets and landings never snap
    _z.set(...s.f); _y.set(...s.n); _x.crossVectors(_y, _z).normalize(); _z.crossVectors(_x, _y); _m.makeBasis(_x, _y, _z); _q.setFromRotationMatrix(_m);
    if (!this.has || s.flipped || this.q.angleTo(_q) > 2.6) this.q.copy(_q); else this.q.slerp(_q, 1 - Math.exp(-dt * (air ? 12 : 22))); this.has = true; this.g.quaternion.copy(this.q); this.g.visible = true;
    const rev = s.rev > 0 ? PI * smooth(0, 1, s.rev / 0.32) * (s.revD || 1) : 0, g = s.gd, bal = s.bal || 0; let yaw = (s.spin || 0) + rev, by = 0, bp = 0, br = 0, bh = 0, roll = 0;
    const want = bail ? 0.4 : s.chgOn ? 1.2 : air ? (s.grab ? 1.1 : s.popped && s.air < 0.13 ? 0.12 : s.v[1] < -5.5 && !s.flip ? 0.6 : 1.0) : gr ? 0.72 : s.man ? 0.5 : s.landT < 0.3 ? 0.55 + (0.35 + (s.hard || 0) * 0.5) * (1 - s.landT / 0.3) : sp > 11 ? 0.6 : 0.42; this.crouch += (want - this.crouch) * (1 - Math.exp(-dt * 16)); const c = this.crouch;
    // the board
    let up = 0; if (s.flip) { const d = s.flip.d, t = clamp(s.flip.t / d.t, 0, 1), e = t < 1 ? 1 - Math.pow(1 - t, 1.5) : 1, dir = this.sw ? -1 : 1; br = (d.roll || 0) * TAU * e * dir; by = (d.yaw || 0) * TAU * e * dir; bp = (d.pitch || 0) * TAU * e; up = Math.sin(PI * t) * 0.5; }
    this.lift += (up - this.lift) * (1 - Math.exp(-dt * 30));
    if (gr && g) { by = g.yaw * TAU * (this.sw ? -1 : 1); bp = -g.pit; } if (lip) { yaw += PI / 2 * 0; bp = -0.1; by = s.lip && /Axle|Rock/.test(s.lip.d.n) ? PI / 2 * (s.lip.d.n[0] === 'A' ? 1 : 0) : 0; } if (s.man) { const w = s.man.nose ? 1 : -1; bp = w * (0.24 + bal * 0.16 * w); }
    if (air && !s.flip && s.air < 0.2 && s.popped) bp = -0.5 * Math.sin(PI * clamp(s.air / 0.2, 0, 1));
    const E = 1 - Math.exp(-dt * 20); k.by = lerpA(k.by, by, s.flip ? 1 : E); k.bp = s.flip ? bp : lerp(k.bp || 0, bp, E); k.br = s.flip ? br : 0; if (!s.flip) { k.by = Math.abs(by) < 0.01 && Math.abs(Math.abs(k.by) % PI) < 0.02 ? 0 : k.by; }
    this.tilt.rotation.set(0, yaw, 0); const bd = this.boardG; bd.position.set(0, RIDE, 0); bd.rotation.set(0, 0, 0); bd.rotation.order = 'YXZ'; bd.rotation.set(k.bp, k.by, k.br); if (s.man) bd.position.y += 0.05; if (this.lift > 0.02) bd.position.y -= this.lift * 0.22;
    // the body: sideways on the board, front foot leading
    let th = 0.95 * c, kn = 1.75 * c, ln = 0.12 + 0.55 * c; P.ll = th + 0.1; P.rl = th + 0.1; P.lk = kn + 0.06; P.rk = kn + 0.06; P.lz = P.rz = 0.2 + 0.1 * c; P.ly = 0.25; P.ry = 0.1; P.sx = ln * 0.55; P.cx = ln * 0.45; P.hx = ln * 0.25; P.lf = P.rf = -0.02; const fw = this.sw ? -1 : 1; P.cy = 0.35 * fw; P.ny = 0.75 * fw; P.nx = -ln * 0.7; // chest and eyes to the front, whichever foot leads
    const wob = Math.sin(this.t * 2.2) * 0.06; P.lo = 0.55 + 0.35 * c + wob; P.ro = 0.6 + 0.35 * c - wob; P.la = 0.15; P.ra = 0.1; P.le = 0.5; P.re = 0.55; const steer = clamp((s.I && s.I.x) || 0, -1, 1); if (s.st === 'ground') { roll = -steer * 0.16 * Math.min(1, sp / 8) * -1; P.cy += steer * -0.2; }
    // the feet are held to the deck except while a flip has the board, a handplant or a fall; `up` drops the hips to match
    { const on = !bail && !s.flip && !(lip && (by || s.lip.d.n === 'Handplant')); k.st = on ? lerp(k.st == null ? 1 : k.st, 1, 1 - Math.exp(-dt * 22)) : bail ? 0 : (k.st || 0) * Math.exp(-dt * 30); P.up = -(0.015 + 0.08 * c) * k.st; }
    const pw = this.pushPose(s, P, dt, k);
    if (s.chgOn) { P.la = -0.9; P.ra = -1.0; P.lo = 0.95; P.ro = 0.95; P.le = P.re = 0.25; P.sx += 0.22; }
    if (air) { const snap = s.popped && s.air < 0.16; P.lo = snap ? 2.3 : 1.65; P.ro = snap ? 2.2 : 1.7; P.la = 0.2; P.le = 0.25; P.re = 0.25; P.sx *= 0.8; if (s.om) P.cy = 0.35 * fw + clamp(s.om * 0.07, -0.6, 0.6); if (s.flip) { P.ll += 0.55; P.rl += 0.55; P.lk += 0.45; P.rk += 0.45; P.lz += 0.18; P.rz += 0.18; } if (s.vertOn) { P.sx += 0.2; } }
    if (gr) { P.lo = 1.35 - bal * 0.5; P.ro = 1.35 + bal * 0.5; roll = bal * 0.55; P.cz = -bal * 0.3; if (g && g.yaw) P.cy += 0.2 * fw; }
    if (s.man) { const w = s.man.nose ? 1 : -1; P.lo = 1.2 + bal * 0.4; P.ro = 1.2 - bal * 0.4; if (w < 0) { P.ll += 0.18; P.lk -= 0.1; P.rl -= 0.05; P.rk += 0.35; } else { P.rl += 0.18; P.lk += 0.35; } if (fw < 0) { [P.ll, P.rl] = [P.rl, P.ll]; [P.lk, P.rk] = [P.rk, P.lk]; } P.hz = w * -0.1 * fw; }
    let hand = 0; if (s.grab) { const d = s.grab.d.n, pz = s.grab.d.pose; P.ll = 1.55; P.rl = 1.55; P.lk = 2.0; P.rk = 2.0; P.sx = 0.5; P.cx = 0.4; hand = /Melon|Mute|Method|Nosegrab|Starfish/.test(d) ? 1 : 2; P.lo = hand === 1 ? 1.5 : 2.35; P.ro = hand === 1 ? 2.35 : 1.5; P.le = P.re = 0.2; if (d === 'Method') { P.ll = P.rl = 0.7; P.lk = P.rk = 2.1; P.sx = -0.2; } if (d === 'Nosegrab') P.rk = 1.4; if (d === 'Tailgrab') P.lk = 1.3; if (pz) { P.sx = 0.1; P.cx = 0; if (pz === 'star') { P.ll = 0.2; P.rl = 0.2; P.lz = P.rz = 0.9; P.lk = P.rk = 0.1; hand = 2; P.lo = 2.4; } if (pz === 'chair') { P.ll = P.rl = 1.5; P.lk = P.rk = 0.5; P.lo = P.ro = 1.6; } if (pz === 'glide') { P.ll = P.rl = -0.5; P.lk = P.rk = 0.5; P.sx = 0.9; P.lo = P.ro = 1.9; hand = 0; } if (pz === 'tower') { P.ll = P.rl = 0; P.lk = P.rk = 0; P.lo = 2.9; hand = 0; P.ro = 0.4; } } }
    if (lip) { const d = s.lip.d.n; roll = bal * 0.5; if (d === 'Handplant') { P.ll = P.rl = 1.2; P.lk = P.rk = 1.4; } P.lo = P.ro = 1.3; }
    // the twist and lean of the trick, about the skater's middle; a flip opens the body a little so the deck shows
    { const w = s.grab && TWEAK[s.grab.d.n], a = w && !bail ? clamp(s.grab.t * 7, 0, 1) : 0, f = air && s.flip ? 1 : 0, m = this.sw ? -1 : 1, K = 1 - Math.exp(-dt * 14), tw = this.tw || (this.tw = [0, 0, 0, 0, 0, 0]);
      tw[0] = lerp(tw[0], w ? -w[0] * a : f * -0.12, K); tw[1] = lerp(tw[1], w ? w[1] * a * m : f * 0.6 * m, K); tw[2] = lerp(tw[2], w ? w[2] * a * m : f * 0.12 * m, K); if (!air) for (let i = 0; i < 3; i++) tw[i] *= Math.exp(-dt * 16);
      const b = air && s.flip && s.flip.d.body, q = b ? smooth(0, 1, clamp(s.flip.t / s.flip.d.t, 0, 1)) * TAU : 0; for (let i = 0; i < 3; i++) tw[i + 3] = b ? b[i] * q * (i ? m : 1) : 0; /* a signature flip takes the whole skater round */ }
    this.bodyG.rotation.set(0, (this.sw ? PI / 2 : -PI / 2) + (gr && g ? g.yaw * TAU * (this.sw ? -1 : 1) : 0) + (lip ? 0 : 0), 0); this.bodyG.position.set(0, RIDE + 0.01 + this.lift * 0.62 + (s.man ? 0.05 : 0), 0); const vault = lip && s.lip.d.n === 'Handplant' ? 1 : 0; this.inv = lerp(this.inv || 0, vault, E * 0.6);
    this.g.rotateZ(-(this.roll = lerp(this.roll || 0, roll, E))); if (this.inv > 0.01) { this.tilt.rotation.order = 'XYZ'; this.tilt.position.set(0, 0, 0); this.tilt.rotation.x = -PI * 0.92 * this.inv; this.tilt.position.y = 1.5 * this.inv; } else { const w = this.tw; this.tilt.rotation.order = 'XZY'; this.tilt.rotation.set(w[0] + w[3], yaw + w[1] + w[4], w[2] + w[5]); _v.set(0, 0.75, 0).applyEuler(this.tilt.rotation); this.tilt.position.set(-_v.x, 0.75 - _v.y, -_v.z); }
    if (bail) { // a tumble: over the shoulder, then flat out, then up again
      const t = s.t, a = clamp(t / 0.5, 0, 1); this.bodyG.rotation.y = -PI / 2; this.g.quaternion.setFromAxisAngle(_y.set(0, 1, 0), Math.atan2(s.f[0], s.f[2])); this.bodyG.rotation.x = 0; this.tilt.rotation.set(-0 + a * PI * 0.5 + (1 - a) * t * 5, 0, 0); this.tilt.position.set(0, 0.16 + Math.sin(PI * a) * 0.5, 0); P.ll = Math.sin(t * 13) * 0.7 * (1 - a) + 0.3; P.rl = Math.cos(t * 11) * 0.7 * (1 - a); P.lk = 0.7; P.rk = 0.4; P.lo = 1.9; P.ro = 1.6; P.sx = 0.2; P.cx = 0.1; P.float = 1;
      bd.position.set(Math.min(1.6, t * 2.6), 0.1 + 0.7 * Math.abs(Math.sin(Math.min(PI, t * 5))) * (t < 0.65 ? 1 : 0), 0.4 + t * 0.6); bd.rotation.set(t < 0.65 ? t * 11 : PI, t * 3, 0); this.g.add(bd);
    } else if (bd.parent !== this.tilt) this.tilt.add(bd);
    if (pw > 0.001 && !bail) { const m = this.sw ? 1 : -1, o = k.po * pw; this.bodyG.rotation.y = m * lerp(PI / 2, 0.16, o); this.bodyG.position.x = m * 0.06 * o; this.bodyG.position.z = 0.06 * o; }
    MK.pose(r, P, 1 - Math.exp(-dt * 20));
    if (k.st > 0.01 && !bail) this.stand(k.st, gr); if (pw > 0.001 && !bail) this.pushLegs(s, pw);
    if (hand && !bail) { this.g.updateMatrixWorld(true); const d = s.grab.d.n; _v.set(d === 'Nosegrab' ? 0 : d === 'Tailgrab' ? 0 : hand === 1 ? -BW : BW, 0.01, /Nose|Mute|Star/.test(d) ? BL * 0.8 : /Tail|Stale|Deck/.test(d) ? -BL * 0.8 : 0); if (this.sw) _v.multiplyScalar(-1); this.board.localToWorld(_v); MK.reach(r, hand === 1, _v, clamp(s.grab.t * 9, 0, 1), 0.6); }
  }
  // Both feet flat on the deck, over the bolts, however the board is tipped.
  stand(w, turned) {
    const m = this.sw ? 1 : -1, b = this.boardG, A = this.rig.J.ankle * this.rig.H; this.g.updateMatrixWorld(true); _e.set(b.rotation.x, turned ? b.rotation.y : 0, b.rotation.z, 'YXZ'); this.bq.setFromEuler(_e);
    for (const e of [1, -1]) { _v.set(m * -0.05, 0.012 + A, e * 0.19).applyQuaternion(this.bq).add(b.position); this.leg(e > 0 ? !this.sw : !!this.sw, _v.x, _v.y, _v.z, m * 1.32, 0, w, this.bq); }
  }
  // The push (CC.pushing's 0 to 4). The front foot stays over the front bolts and turns to point the way you roll, hips and
  // shoulders open up, the front knee bends, and the back foot reaches forward, stands on the ground beside the board and is
  // left behind by it. Sets the body here and the two feet in pushLegs, which bends the legs to reach them.
  pushPose(s, P, dt, k) {
    const u = s.st === 'ground' ? s.pu || 0 : 0; k.pw = u ? Math.min(1, (k.pw || 0) + dt / (u < 1 ? 0.12 : 0.07)) : (k.pw || 0) * Math.exp(-dt * 16); if (k.pw < 0.02 && !u) { k.pw = k.po = 0; return 0; }
    const r = this.rig, H = r.H, L = r.thigh + r.shin, A = r.J.ankle * H, F = this.feet || (this.feet = { x: 0, y: 0, z: 0, yaw: 0, pit: 0, fy: 0 }), top = RIDE + 0.012 + A, Z0 = 0.46, Z1 = Z0 - CC.PH.reach, stance = 1.32;
    if (u) {
      const open = u < 1 ? smooth(0, 0.85, u) : u < 3 ? 1 : 1 - smooth(0.2, 1, u - 3), ball = 0.105 * H / 1.7; k.po = open; let bz, by, bx, pit, yaw = 0.1; // the ball of the foot, and how far its heel is up
      const off = 0.95; if (u < 1) { const q = smooth(0, 1, u); bz = lerp(-0.2, Z0, q); by = lerp(RIDE + 0.012, 0, smooth(0.55, 1, u)) + 0.07 * Math.sin(PI * q); bx = lerp(0.04, 0.25, smooth(0, 0.5, u)); pit = -0.12 * Math.sin(PI * q); yaw = lerp(stance, 0.1, smooth(0, 0.8, u)); }
      else if (u < 2) { const q = u - 1; bz = lerp(Z0, Z1, q); by = 0; bx = 0.25; pit = off * smooth(0.35, 1, q); }
      else if (u < 3) { const q = u - 2, e = q * q * (3 - 2 * q); bz = lerp(Z1, Z0, e) - 0.14 * Math.sin(PI * Math.min(1, q * 2.4)) * (q < 0.42 ? 1 : 0); by = 0.13 * Math.sin(PI * Math.min(1, q * 1.04)) ; bx = 0.25 - 0.03 * Math.sin(PI * q); pit = off * (1 - smooth(0.15, 0.7, q)) - 0.1 * Math.sin(PI * smooth(0.5, 1, q)); }
      else { const q = u - 3, e = smooth(0, 1, q); bz = lerp(Z1, -0.2, e); by = lerp(0, RIDE + 0.012, smooth(0, 0.75, q)) + 0.11 * Math.sin(PI * q); bx = lerp(0.25, 0.04, smooth(0.3, 0.95, q)); pit = off * (1 - smooth(0, 0.7, q)); yaw = lerp(0.1, stance, smooth(0.25, 1, q)); }
      // from the ball back to the ankle, along the foot as it points
      const c = Math.cos(pit), d = Math.sin(pit), back = ball * c - A * d; F.x = bx + back * -Math.sin(yaw); F.z = bz - back * Math.cos(yaw); F.y = by + A * c + ball * d; F.yaw = yaw; F.pit = pit; F.fy = lerp(stance, 0.14, open); F.fz = lerp(0.2, 0.13, open);
      const low = u < 1 ? smooth(0.2, 1, u) : u < 2 ? 1 : u < 3 ? 1 - 0.45 * Math.sin(PI * (u - 2)) : 1 - smooth(0, 1, u - 3); F.hip = top + L * lerp(0.93, 0.79, low); F.low = low;
    }
    const w = k.pw, o = k.po, lean = w * o, q = u >= 1 && u < 2 ? u - 1 : u >= 2 && u < 3 ? 1 - smooth(0, 1, u - 2) : u >= 3 ? (1 - smooth(0, 0.8, u - 3)) : 0, sg = this.sw ? -1 : 1, mix = (n, v) => { P[n] = lerp(P[n] || 0, v, lean); };
    P.float = 1; P.up = lerp(-0.06, F.hip - RIDE - 0.01 - r.hipY, w); mix('hx', 0.24 + 0.1 * F.low); mix('sx', 0.26 + 0.08 * q); mix('cx', 0.14); mix('nx', -0.42); mix('ny', 0); mix('cy', (0.22 - 0.44 * q) * sg); mix('hy', 0);
    const f = this.sw ? 'r' : 'l', b = this.sw ? 'l' : 'r'; mix(b + 'a', -0.15 + 1.55 * q); mix(f + 'a', 1.35 - 1.6 * q); mix(b + 'e', 0.55 + 0.5 * q); mix(f + 'e', 0.95 - 0.5 * q); mix(b + 'o', 0.38); mix(f + 'o', 0.42); return w;
  }
  pushLegs(s, w) {
    const F = this.feet, m = this.sw ? 1 : -1, r = this.rig; this.g.updateMatrixWorld(true);
    this.leg(!this.sw, m * lerp(-0.05, -0.005, this.k.po), RIDE + 0.012 + r.J.ankle * r.H, F.fz - 0.04, m * F.fy, 0, w); this.leg(!!this.sw, m * F.x, F.y, F.z, m * F.yaw, F.pit, w);
  }
  // Bend one leg so its ankle is at x y z in the board's own space, the foot turned by yaw with its heel up by pit.
  leg(left, x, y, z, yaw, pit, w, bq) {
    const r = this.rig, B = r.B, th = left ? B.thL : B.thR, kn = left ? B.knL : B.knR, ft = left ? B.ftL : B.ftR, l1 = r.thigh, l2 = r.shin;
    _m.copy(B.hips.matrixWorld).invert().multiply(this.tilt.matrixWorld); _q.setFromRotationMatrix(_m); // board space to hip space
    const t = _t1.set(x, y, z).applyMatrix4(_m).sub(th.position), d = clamp(t.length(), 0.2, l1 + l2 - 0.002), e = PI - Math.acos(clamp((l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2), -1, 1));
    const pole = _t2.set(Math.sin(yaw * 0.6), 0.25, Math.cos(yaw * 0.6)).applyQuaternion(_q); span(_m1, _x.set(0, -l1 - l2 * Math.cos(e), -l2 * Math.sin(e)), _y.set(0, 0, 1)); span(_m2, _x.copy(t), pole); _q1.setFromRotationMatrix(_m2.multiply(_m1.transpose()));
    th.quaternion.slerp(_q1, w); kn.rotation.x = lerp(kn.rotation.x, e, w); // and the foot, flat to the board or the ground whatever the shin does
    _q2.setFromAxisAngle(_x.set(0, 1, 0), yaw); _q3.setFromAxisAngle(_x.set(1, 0, 0), pit); if (bq) _q2.premultiply(bq); _q2.premultiply(_q).multiply(_q3); _q3.setFromAxisAngle(_x.set(1, 0, 0), kn.rotation.x); _q1.copy(th.quaternion).multiply(_q3).invert().multiply(_q2); ft.quaternion.slerp(_q1, w);
  }
}
CG.Rider = Rider;
const _x = new T.Vector3(), _y = new T.Vector3(), _z = new T.Vector3(), _v = new T.Vector3(), _m = new T.Matrix4(), _q = new T.Quaternion();
const _e = new T.Euler(), _t1 = new T.Vector3(), _t2 = new T.Vector3(), _t3 = new T.Vector3(), _m1 = new T.Matrix4(), _m2 = new T.Matrix4(), _q1 = new T.Quaternion(), _q2 = new T.Quaternion(), _q3 = new T.Quaternion();
const span = (m, a, b) => { a.normalize(); b.addScaledVector(a, -a.dot(b)).normalize(); return m.makeBasis(a, b, _t3.crossVectors(a, b)); };
const lerpA = (a, b, k) => { a = a || 0; let d = (b - a) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return k >= 1 ? b : a + d * k; };
})();
