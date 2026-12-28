/*
 * Curb Club: how a skater moves: stance, carving, the push, tricks, landings and falls. Needs look.js and crew.js.
 *
 *   const r = new CG.Rider(stage, { crew, deck, fit }, detail);   r.draw(skater, dt, pos);   r.setLook(look);   r.dispose();
 *
 * The skater drawn is a CC.Skater or any object with some of its fields (other players): p f n v st sw spin flip grab gd man
 * bal rev landT hard pu chgOn. Everything else (turning, pumping, how hard it was pushed) is measured here from how those
 * change, so everyone moves alike.
 *
 * Space: this.g sits where the wheels touch, y out of the ground. The body's own left is +x and it faces +z, sideways on the
 * board, so the board lies along x and its front end is at F * x (F = 1 left foot forward, -1 right foot forward). Poses are
 * written as front and back: a = along the board to the front, t = across it to the toes, y = up. Most numbers go through
 * springs (SPR) that carry on and settle, which is where the weight comes from; feet and gripping hands are put exactly where
 * they belong by bending the limb to reach (leg, arm). A fall is a loose body of points and rods (class Fall), and so is the
 * board that shoots away (class Loose).
 */
(function () {
'use strict';
const T = window.THREE, MK = window.MK, CC = window.CC, PI = Math.PI, TAU = PI * 2, { clamp, lerp, smooth } = MK;
const CG = window.CG, DECKS = CG.DECKS, { RIDE, BL, BW } = CG, G = CC.PH.g;
const V = () => new T.Vector3(), Qn = () => new T.Quaternion(), X = new T.Vector3(1, 0, 0), Y = new T.Vector3(0, 1, 0), Z = new T.Vector3(0, 0, 1);
const _a = V(), _b = V(), _c = V(), _d = V(), _e = V(), _f = V(), _g = V(), _h = V(), _q = Qn(), _r = Qn(), _s = Qn(), _t = Qn(), _u = Qn(), _m = new T.Matrix4();
const ease = (dt, k) => 1 - Math.exp(-dt * k), soft = (x, m) => m * Math.tanh(x / m), hump = (t) => Math.sin(PI * clamp(t, 0, 1)), ok = (v) => !!v && isFinite(v[0] + v[1] + v[2]);
// How each grab throws the whole skater about: [nose up, twist, lean] in radians. This is what tells one grab from another at
// a glance, so keep them far apart.
const TWEAK = { Indy: [0.15, -0.55, -0.3], Melon: [0.1, 0.55, 0.35], Nosegrab: [-0.7, 0.35, 0.1], Tailgrab: [0.75, -0.3, -0.1], Mute: [-0.2, 0.95, 0.5], Stalefish: [0.1, -0.95, -0.5], Method: [0.35, 0.8, 0.8], Roastbeef: [0.3, -0.8, -0.8] };
// Which hand goes where: h 1 the front hand, -1 the back one; a, t where on the deck; the body: x leg length, p s pelvis and
// back bent forward, y turned to the front, z hips to the toes
const HOLD = {
  Indy: { h: -1, a: -0.02, t: 1, x: 0.36, p: 0.62, s: 0.75, y: 0.1, z: -0.10 }, Melon: { h: 1, a: 0.02, t: -1, x: 0.34, p: 0.38, s: 0.62, y: 0.80, z: 0.04, r: 0.42 },
  Nosegrab: { h: 1, a: 0.385, t: 0, x: 0.38, p: 0.55, s: 0.75, y: 0.35, z: -0.06, l: 0.16 }, Tailgrab: { h: -1, a: -0.385, t: 0, x: 0.36, p: 0.50, s: 0.70, y: -0.40, z: -0.04, l: -0.20 },
  Mute: { h: 1, a: 0.10, t: 1, x: 0.34, p: 0.62, s: 0.78, y: -0.15, z: -0.10 }, Stalefish: { h: -1, a: -0.10, t: -1, x: 0.34, p: 0.38, s: 0.62, y: -0.80, z: 0.04, r: 0.42 },
  Method: { h: 1, a: 0.10, t: -1, x: 0.50, p: -0.30, s: -0.38, y: 0.55, z: 0.12, back: 1 }, Roastbeef: { h: -1, a: 0.0, t: -1, x: 0.33, p: 0.72, s: 0.80, y: -0.25, z: -0.04, r: 0.36 }
};
// Springs: [how quick (radians a second), how much it settles without swinging back (1 = none)]. Leg length and hips, pelvis,
// back, each hand (l r), and the lean along the board (la) and to the toes (lt). Light things are quick, heavy ones are not.
const SPR = { hx: [12, 0.8], hy: [15, 0.58], hz: [12, 0.8], pp: [11, 0.72], py: [10, 0.8], pr: [10, 0.75], sp: [10, 0.6], sy: [8.5, 0.68], sr: [9, 0.65], lx: [9, 0.5], ly: [9, 0.46], lz: [9, 0.5], rx: [9, 0.5], ry: [9, 0.46], rz: [9, 0.5], la: [15, 0.8], lt: [14, 0.8], t0: [9, 0.75], t1: [9, 0.75], t2: [9, 0.75] };
const SK = Object.keys(SPR), HANDS = ['lx', 'ly', 'lz', 'rx', 'ry', 'rz'];

class Rider {
  constructor(S, look, detail) {
    this.S = S; this.detail = detail == null ? 1 : detail; this.g = new T.Group(); this.boardG = new T.Group(); this.g.add(this.boardG); this.q = Qn(); this.c = {}; for (const k of SK) this.c[k] = [0, 0];
    this.P = {}; this.t = (look && look.crew || 0) * 1.7; this.has = false; this.lp = V(); this.lv = V(); this.acc = V(); this.lf = V(); this.ex = Qn(); this.gaze = V(); this.look = [0, 0];
    this.end = 0; this.bp = this.by = this.br = 0; this.bo = V(); this.bQ = Qn(); this.tQ = Qn(); this.bP = V(); this.F = 1; this.idle = 1; this.still = 1; this.at = 0; this.gw = 0; this.pw = 0; this.po = this.pu = this.sk = 0; this.gt = 0; this.jo = V(); this.roll = 0; this.turn = 0; this.dr = 0; this.spinW = 0; this.slide = 0; this.inv = 0; this.fade = 0; this.st = ''; this.y0 = 0; this.v0 = 0; this.fo = V(); this.lock = null; this.tl = 1; this.snap = this.fresh = 1;
    this.ft = [0, 1].map(() => ({ p: V(), q: Qn(), s: V(), sq: Qn(), o: V(), oq: Qn(), a: 0, t: -0.05, y: 0, w: 1 })); // the feet: 0 front, 1 back; a t y where on the deck and how far turned to the front
    this.setLook(look); S.scene.add(this.g);
  }
  setLook(l) {
    const c = CG.CREW[l.crew] || CG.CREW[0], f = CG.FITS[l.fit] || CG.FITS[0], key = [c.id, f.id, l.deck, window.CurbHeads && window.CurbHeads.for(c.id)].join(); if (key === this.key) return; this.key = key; this.goofy = !!c.goofy; if (this.rig) { this.g.remove(this.rig.g); this.rig.dispose(); this.boardG.clear(); }
    const r = this.rig = CG.person(l, this.detail, this.S.low), H = r.H, J = r.J; this.g.add(r.g); this.board = CG.board(DECKS[l.deck] || DECKS[0]); this.boardG.add(this.board);
    this.k = H / 1.7; this.L = r.thigh + r.shin; this.A = J.ankle * H; this.arm1 = (J.sh - J.elbow) * H; this.arm2 = (J.elbow - J.wrist + 0.045) * H; this.AL = this.arm1 + this.arm2; for (const n in r.B) r.B[n].rotation.order = 'YXZ';
    // what the deck is like: how high its top is along its length, and where the trucks are, read off the model itself
    const u = this.board.userData, g = u.deck && u.deck.geometry, p = g && g.attributes.position; this.top = new Float32Array(45).fill(-9); if (p) for (let i = 0; i < p.count; i++) if (Math.abs(p.getX(i)) < 0.055) { const j = Math.round((p.getZ(i) / BL + 1) * 22); if (j >= 0 && j < 45) this.top[j] = Math.max(this.top[j], p.getY(i)); }
    for (let j = 0, last = -1; j < 45; j++) if (this.top[j] > -9) { for (let i = last + 1; i < j; i++) this.top[i] = last < 0 ? this.top[j] : lerp(this.top[last], this.top[j], (i - last) / (j - last)); last = j; } else if (j === 44) for (let i = last + 1; i < 45; i++) this.top[i] = last < 0 ? 0.012 : this.top[last];
    this.tz = u.trucks && u.trucks[0] ? clamp(Math.abs(u.trucks[0].position.z), 0.15, 0.3) || 0.22 : 0.23; this.fall = null; this.has = false;
  }
  dispose() { this.S.scene.remove(this.g); this.rig.dispose(); }
  deckY(a) { const x = clamp(((this.end ? -a : a) / BL + 1) * 22, 0, 43.999), i = x | 0; return lerp(this.top[i], this.top[i + 1], x - i); }

  draw(s, dt, pos) {
    dt = clamp(+dt || 0, 0, 0.1); const w = this.S.B && this.S.B.w, p = ok(pos) ? pos : ok(s.p) ? s.p : [0, 0, 0], st = s.st || 'ground'; this.t += dt; this.g.visible = true; this.sw = !!s.sw !== this.goofy; const F = this.sw ? -1 : 1; this.w = w && w.ray ? w : null; this.net = !s.step;
    if (st === 'bail') { if (!this.has) this.draw({ st: 'ground', p, f: s.f, v: s.v, landT: 9, sw: s.sw }, 0, p); if (!this.fall) this.fall = new Fall(this, s, p); this.fall.tick(s, p, dt); this.st = st; return; }
    const v = ok(s.v) ? s.v : [0, 0, 0], n = ok(s.n) ? s.n : [0, 1, 0], f = ok(s.f) ? s.f : [0, 0, 1], sp = Math.hypot(v[0], v[1], v[2]), P = this.P;
    if (this.fall) this.rise(); if (F !== this.F) { this.F = F; this.end ^= 1; const q = this.ft[0]; this.ft[0] = this.ft[1]; this.ft[1] = q; for (const e of this.ft) { e.a = -e.a; } this.by = -this.by; } // riding the other way round: the front foot is now the back one, and nothing else moves
    this.measure(s, dt, p, v, n, f, sp, st);

    // ---- the pose: easy riding first, then whatever is going on is laid over it ----
    const fast = clamp((sp - 5) / 8, 0, 1), t = this.t, S1 = Math.sin(t * 1.13) * 0.6 + Math.sin(t * 2.71 + 1) * 0.4, S2 = Math.sin(t * 0.83 + 2) * 0.6 + Math.sin(t * 2.17) * 0.4;
    P.x = lerp(0.89, 0.80, fast) - 0.012 * S1; P.ha = 0.0 + 0.012 * S2; P.ht = -0.035 + 0.012 * S1; P.pp = 0.13 + 0.09 * fast; P.py = 0.42 + 0.03 * S2; P.pr = 0; P.sp = 0.20 + 0.22 * fast; P.sy = 0.42 + 0.04 * S1; P.sr = 0; P.la = 0.02; P.lt = 0;
    this.arms(P, 0.50 + 0.03 * S2, -0.70, 0.26 + 0.05 * S1, 0.52 - 0.03 * S1, -0.69, 0.10 + 0.05 * S2); P.stiff = 1; P.hands = 1; P.look = 0; P.cm = 1;
    const B = this.bd || (this.bd = {}); B.y = RIDE; B.on = ''; B.a = B.t = B.piv = B.hit = 0; B.pit = B.yaw = B.roll = 0; B.k = 20; const f0 = this.f0 || (this.f0 = {}), f1 = this.f1 || (this.f1 = {}); foot(f0, 0.185, -0.05, 0.34); foot(f1, -0.215, -0.045, 0.02);
    let yaw = (s.spin || 0) + (s.rev > 0 ? PI * smooth(0, 1, s.rev / 0.32) * (s.revD || 1) : 0), tilt = this.phi * -F; this.tw = [0, 0, 0]; this.fl = st === 'air' && s.flip && s.flip.d ? s.flip : null;
    if (st === 'ground' || st === 'lip') { P.x += clamp(-this.an * 0.0095, -0.24, 0.06); P.la += clamp(this.af * 0.011, -0.20, 0.16); } // pressed down through the bottom of a ramp, tall over the top of it
    if (st !== 'ground' && this.pu > 0) { this.skip(); this.pu = this.pw = this.po = 0; this.lock = null; }
    if (st === 'ground') this.ride(s, P, B, f0, f1, dt, sp, tilt); if (this.slide > 0.01) yaw += F * 1.32 * this.slide;
    if (st === 'air') this.fly(s, P, B, f0, f1, dt, sp, v); else if (this.gn && (this.gw = Math.max(0, this.gw - dt * 8)) === 0) this.letGo(); /* a grab still held at touchdown fades out on the ground */
    if (st === 'grind' && s.gd) { yaw += s.gd.yaw * TAU * F; this.grind(s, P, B, f0, f1, dt); } if (st === 'lip') yaw += this.lip(s, P, B, f0, f1, dt); else this.inv *= Math.exp(-dt * 14);
    this.root(p, f, n, yaw, dt, st); this.springs(P, dt); this.deck(B, dt, sp, v, st, tilt); this.pose(s, P, f0, f1, dt); this.st = st;
  }
  arms(P, fo, fu, ff, bo, bu, bf) { P.fo = fo; P.fu = fu; P.ff = ff; P.bo = bo; P.bu = bu; P.bf = bf; } // hands from their shoulders, in arm lengths: out to the side, up, to the chest's front. Front hand, then back

  // ---- what is happening to the skater, from how the numbers change ----
  measure(s, dt, p, v, n, f, sp, st) {
    const was = this.st, net = this.net, c = this.c; if (!this.has) { this.lp.set(...p); this.lv.set(...v); this.lf.set(...f); this.acc.set(0, 0, 0); this.om = 0; this.phi = 0; this.an = this.af = 0; }
    if (dt > 0) {
      _a.set(v[0], v[1], v[2]).sub(this.lv).divideScalar(dt); if (_a.length() > 90 || was !== st) _a.multiplyScalar(0); this.acc.lerp(_a, ease(dt, net ? 7 : 16));
      // how fast the line it rolls along is bending: + is to its left
      _b.crossVectors(this.lf, _c.set(...f)); let w = Math.atan2(_b.x * n[0] + _b.y * n[1] + _b.z * n[2], this.lf.dot(_c)) / dt; if (was !== st || Math.abs(w) > (net ? 30 : 9) || st !== 'ground') w = 0; this.om = lerp(this.om || 0, w, ease(dt, net ? 5 : 13));
    }
    if (this.has) { _a.set(p[0] - this.lp.x - v[0] * dt, p[1] - this.lp.y - v[1] * dt, p[2] - this.lp.z - v[2] * dt); const j = _a.length(); if (j > 0.06 + sp * dt * 0.6) { if (j < 1.8 && was !== '') this.jo.sub(_a); else this.jo.set(0, 0, 0); } this.jo.multiplyScalar(Math.exp(-dt * 13)); } else this.jo.set(0, 0, 0);
    this.lp.set(p[0], p[1], p[2]); this.lv.set(v[0], v[1], v[2]); this.lf.set(f[0], f[1], f[2]); this.bal = +s.bal || 0; this.manned = s.man ? (s.man.nose ? 1 : -1) : 0; const a = this.acc; this.an = a.x * n[0] + a.y * n[1] + a.z * n[2]; this.af = st === 'ground' ? a.x * f[0] + a.y * f[1] + a.z * f[2] + G * f[1] : 0; if (n[1] > 0.995) this.an = 0;
    this.phi = st === 'ground' ? soft(Math.atan(sp * this.om / 13), 0.50) : (this.phi || 0) * Math.exp(-dt * 8);
    // taking off and touching down
    if (st === 'air' && was !== 'air') { this.at = 0; this.y0 = p[1]; this.v0 = Math.max(0.1, v[1]); this.pop = s.popped != null ? !!s.popped : v[1] > 2.4 && n[1] > 0.5; this.ground = was === 'ground' || !was; if (this.pop) { c.hy[1] += 2.6; for (const k of ['ly', 'ry']) c[k][1] += 3.5; } } else if (st === 'air') { this.at += dt; if (net && this.at < 0.15) this.v0 = Math.max(this.v0, v[1]); }
    if (st !== 'air' && was === 'air') { const h = st === 'ground' ? (s.hard > 0 ? s.hard * 12 : clamp(-this.vy, 0, 12)) : 3.5; c.hy[1] -= h * 0.66; c.sp[1] += h * 0.62; c.pp[1] += h * 0.42; c.ly[1] -= h * 0.95; c.ry[1] -= h * 0.95; c.lx[1] += h * 0.3; c.rx[1] += h * 0.3; this.hit = h; this.lt = 0; }
    this.lt = (this.lt == null ? 9 : this.lt) + dt; this.vy = st === 'air' ? v[1] : 0;
    // standing about: one foot down. Rolling, or about to do something: both on
    const busy = sp > 0.5 || st !== 'ground' || s.chgOn || s.man || s.pu > 0; this.still = busy ? 0 : this.still + dt; this.idle = clamp(this.idle + (this.still > 0.35 || !this.has ? dt * 2.6 : busy ? -dt * 6 : 0), 0, 1); if (!this.has && !busy) this.idle = 1;
    // how long until the ground: from the arc, then by looking
    if (st === 'air') { const h = p[1] - this.y0, q = v[1] * v[1] + 2 * G * Math.max(0, h); this.tl = clamp((v[1] + Math.sqrt(q)) / G, 0, 3); if (this.w && !(s.vert >= 0 || s.vertOn) && v[1] < 1.5) { let x = p[0], y = p[1] + 0.1, z = p[2], vy = v[1], hit = 0; for (let i = 0; i < 4 && !hit; i++) { const dy = vy * 0.1 - G * 0.005, r = this.w.ray(x, y, z, v[0] * 0.1, dy, v[2] * 0.1); if (r && r.n[1] > 0.1) { this.tl = (i + r.t) * 0.1; hit = 1; } x += v[0] * 0.1; y += dy; z += v[2] * 0.1; vy -= G * 0.1; } if (!hit) this.tl = Math.max(this.tl, 0.42); } } else this.tl = 0;
  }

  // ---- rolling: the push, carving, sliding to a stop, the crouch before an ollie, two wheels ----
  ride(s, P, B, f0, f1, dt, sp, tilt) {
    const lean = Math.abs(tilt), toe = clamp(tilt / 0.3, 0, 1), heel = clamp(-tilt / 0.3, 0, 1);
    // carving: the hips go over the edge and the back works the other way to stay on top of the feet; shoulders lead the turn
    P.lt = tilt * 0.92; P.x -= lean * 0.26; P.ht += toe * 0.035 - heel * 0.05; P.pp += heel * 0.30 - toe * 0.16; P.sp += heel * 0.20 - toe * 0.22; P.sy += heel * 0.30 - toe * 0.42; P.py += heel * 0.12 - toe * 0.16; P.fu += lean * 0.42; P.bu += lean * 0.62; P.fo += lean * 0.35; P.bo += lean * 0.45; P.ff += heel * 0.22 - toe * 0.05; P.bf += heel * 0.28 - toe * 0.12; P.look = this.om * 0.16;
    // hard on the brakes: the board turned across the way it is going, weight back on the heels
    const br = !s.man && !(s.pu > 0) && sp > 2.2 && this.af < -5.5 && !s.chgOn ? 1 : 0; this.slide += (br - this.slide) * ease(dt, br ? 9 : 8); if (this.slide < 0.003) this.slide = 0; const w = this.slide;
    if (w) { P.lt = lerp(P.lt, -0.34, w); P.x = lerp(P.x, 0.72, w); P.py = lerp(P.py, 0.12, w); P.sy = lerp(P.sy, 0.12, w); P.pp += 0.30 * w; P.sp += 0.22 * w; P.la *= 1 - w; P.ht += 0.05 * w; this.armsTo(P, w, 0.72, -0.28, 0.46, 0.78, -0.20, 0.40); }
    // after a landing the knees go on soaking it up
    const q = this.lt < 0.5 ? (1 - smooth(0.05, 0.5, this.lt)) * clamp((this.hit || 0) / 9, 0.25, 1) : 0; if (q) { P.x -= 0.20 * q; P.pp += 0.16 * q; P.sp += 0.20 * q; P.fu += 0.12 * q; P.bu += 0.12 * q; }
    if (s.chgOn) { // loaded up: low, weight on the balls of the feet, back foot on the tail, arms down behind ready to swing
      P.x = 0.55; P.ha = -0.02; P.ht = -0.075; P.pp = 0.58; P.sp = 0.62; P.py = 0.22; P.sy = 0.20; P.la = 0.03; this.arms(P, 0.34, -0.80, -0.14, 0.42, -0.78, -0.26); foot(f0, 0.075, -0.04, 0.30); foot(f1, -0.335, -0.045, 0.0); f1.pit = 0.24; f0.pit = 0.05; P.look = 0;
    }
    if (s.man) { const m = s.man.nose ? 1 : -1, bal = clamp(s.bal || 0, -1, 1), J = Math.sin(this.t * 9.1) * 0.02 + Math.sin(this.t * 13.7 + 1) * 0.012; // on two wheels: hips over them, the other leg long, everything making small corrections
      B.pit = m < 0 ? 0.25 - bal * 0.13 + J * 0.5 : -0.25 - bal * 0.13 + J * 0.5; B.piv = m; P.x = 0.80; P.ha = m * 0.19 - bal * 0.07 + J; P.la = m * 0.10 - bal * 0.10; P.pp = 0.30 + Math.abs(bal) * 0.12; P.sp = 0.36 + bal * m * -0.10; P.pr = -m * 0.08 + bal * 0.12; P.py = 0.30; P.sy = 0.40; P.hands = 1.5;
      this.arms(P, 0.86, 0.02 - bal * 0.34 + J * 3, 0.20, 0.86, -0.02 + bal * 0.34 - J * 3, 0.10); if (m < 0) { foot(f0, 0.215, -0.045, 0.30); foot(f1, -0.33, -0.045, 0.0); } else { foot(f0, 0.33, -0.05, 0.30); foot(f1, -0.20, -0.045, 0.04); } P.look = 0; }
    this.push(s, P, dt); this.rest(s, P, dt);
  }
  armsTo(P, w, fo, fu, ff, bo, bu, bf) { P.fo = lerp(P.fo, fo, w); P.fu = lerp(P.fu, fu, w); P.ff = lerp(P.ff, ff, w); P.bo = lerp(P.bo, bo, w); P.bu = lerp(P.bu, bu, w); P.bf = lerp(P.bf, bf, w); }
  // The push (CC.pushing's 0 to 4). The front foot turns to point down the board and takes all the weight on a bent knee, hips
  // and chest turn to the front, and the back foot reaches forward, lands beside the board and stands still on the ground while
  // the skater rolls past it; heel up, toes last, then the leg swings through, long and loose. this.G is that foot.
  push(s, P, dt) {
    const u = s.pu > 0 ? Math.min(4, s.pu) : 0; if (!u && this.pu > 0) { if (this.pu < 3.75) this.skip(); this.pu = 0; this.pw = this.po = 0; } this.pw = u ? Math.min(1, this.pw + dt / (u < 1 ? 0.10 : 0.06)) : this.pw * Math.exp(-dt * 13); const w = this.pw, A = this.G || (this.G = { a: 0, y: 0, t: 0, pit: 0, yaw: 0 }), Z0 = 0.46, Z1 = Z0 - CC.PH.reach; if (w < 0.01 && !u) { this.pw = this.po = 0; this.lock = null; return; }
    let q = this.pq || 0, low = this.pl || 0;
    if (u) {
      const top = RIDE + this.deckY(-0.2); let e;
      if (u < 1) { e = smooth(0, 1, u); this.po = smooth(0, 0.8, u); A.a = lerp(-0.20, Z0, e); A.y = lerp(top, 0, smooth(0.5, 1, u)) + 0.085 * hump(u); A.t = lerp(0.03, 0.235, smooth(0, 0.5, u)); A.pit = 0.35 * hump(u * 1.6) - 0.16 * smooth(0.5, 0.95, u); A.yaw = lerp(0.02, 1.42, smooth(0, 0.75, u)); q = 0.15 - 0.15 * e; low = smooth(0.25, 1, u); }
      else if (u < 2) { e = u - 1; this.po = 1; A.a = lerp(Z0, Z1, e); A.y = 0; A.t = 0.235; A.pit = -0.16 * (1 - smooth(0, 0.12, e)) + 0.98 * smooth(0.42, 1, e); A.yaw = 1.42; q = e; low = 1 - 0.25 * smooth(0.6, 1, e); }
      else if (u < 3) { const k = u - 2; e = smooth(0.16, 1, k); this.po = 1; A.a = lerp(Z1, Z0, e) - 0.17 * hump(k / 0.45); A.y = 0.17 * hump(k / 0.62) * (1 - 0.3 * k) + 0.045 * hump((k - 0.35) / 0.65); A.t = 0.235 + 0.02 * hump(k); A.pit = 0.98 + 0.35 * hump(k / 0.5) - 1.14 * smooth(0.22, 0.86, k); A.yaw = 1.42; q = 1 - smooth(0.12, 0.95, k); low = 0.75 - 0.72 * hump(k) + 0.25 * k; }
      else { const k = u - 3; e = smooth(0.05, 1, k); this.po = 1 - smooth(0.25, 1, k); A.a = lerp(Z1, -0.215, e) - 0.10 * hump(k / 0.5); A.y = lerp(0, top, smooth(0.1, 0.8, k)) + 0.13 * hump(k / 0.95); A.t = lerp(0.235, -0.045, smooth(0.35, 1, k)); A.pit = 0.98 * (1 - smooth(0.1, 0.8, k)); A.yaw = lerp(1.42, 0.02, smooth(0.35, 1, k)); q = 1 - smooth(0, 0.9, k); low = 0.75 * (1 - smooth(0, 0.6, k)); }
      this.pq = q; this.pl = low;
    } else { this.po *= Math.exp(-dt * 13); }
    this.pu = u; const o = w * this.po, mix = (k, v) => { P[k] = lerp(P[k], v, o); };
    mix('x', 0.905 - 0.15 * low); mix('ha', 0.075 + 0.035 * low - 0.02 * q); mix('ht', 0.035 + 0.02 * low); mix('py', 1.28 - 0.20 * q); mix('sy', -0.10 + 0.34 * q); mix('pp', 0.34 + 0.08 * q); mix('sp', 0.34 + 0.10 * low); mix('pr', 0); mix('la', 0.10 + 0.04 * q); P.cm = 1 - o; P.lt *= 1 - 0.6 * o; P.leg = o;
    // arms swing against the legs, bent and loose, the elbows trailing
    const b = 1 - q; this.armsTo(P, o, 0.26, -0.80 + 0.16 * b, -0.30 + 0.78 * b, 0.28, -0.80 + 0.18 * q, -0.34 + 0.88 * q);
  }
  // From wherever the feet are to where they are now wanted, in one quick step
  skip() { this.sk = 1; const q = _qi.copy(this.tQ).invert(); this.ft.forEach((e) => { e.o.copy(e.s).sub(this.bP).applyQuaternion(q); e.oq.copy(q).multiply(e.sq); }); } // kept as seen from the deck: if that jumps up now, so do they
  // Waiting: one foot on the board, the other on the ground beside it, weight on that leg, looking about
  rest(s, P, dt) {
    const i = this.idle, R = this.R || (this.R = { a: 0, y: 0, t: 0, pit: 0, yaw: 0, l: 0, n: 2 }); if (i <= 0) return; const t = this.t, w = smooth(0, 1, i), mix = (k, v) => { P[k] = lerp(P[k], v, w); }, br = Math.sin(t * 1.55), sh = Math.sin(t * 0.47) * 0.6 + Math.sin(t * 0.31 + 1.3) * 0.4;
    mix('x', 0.995 - 0.004 * br); P.hg = 0; mix('ha', -0.045 + 0.02 * sh); mix('ht', 0.13 + 0.015 * sh); mix('py', 0.78 + 0.05 * sh); mix('sy', -0.10 - 0.06 * sh); mix('pp', 0.03); mix('sp', 0.10 + 0.018 * br); mix('pr', 0.075 + 0.02 * sh); mix('sr', -0.075 - 0.02 * sh); mix('la', 0); mix('lt', 0); P.cm = 1 - w; this.armsTo(P, w, 0.18, -0.945 - 0.01 * br, 0.06 + 0.02 * sh, 0.20, -0.935 - 0.01 * br, 0.10 - 0.02 * sh);
    if ((R.n -= dt) < 0) { R.n = 1.6 + 2.6 * Math.abs(Math.sin(t * 7.3)); R.l = Math.sin(t * 5.1) > -0.2 ? Math.sin(t * 3.7) * 0.75 : 0; } P.look = R.l; P.rest = w; P.roll = Math.sin(t * 1.3) * Math.max(0, Math.sin(t * 0.37)) * 0.035 * w; // now and then the board is rolled back and forth under the foot
    R.a = -0.11; R.y = 0; R.t = 0.275; R.pit = 0; R.yaw = 0.62;
  }

  // ---- in the air ----
  fly(s, P, B, f0, f1, dt, sp, v) {
    const F = this.F, at = this.at, ph = clamp((this.v0 - v[1]) / Math.max(2, this.v0), 0, 2.4), vert = s.vert >= 0 || !!s.vertOn, h = s.p ? Math.max(0, this.lp.y - this.y0) : 0, land = smooth(0.26, 0.05, this.tl), pop = this.pop, up = pop ? smooth(0.16, 0.05, at) : 0;
    // jump off long legs, then the knees come up to the chest as the board rises to meet them; reach for the ground again before it comes
    P.x = lerp(lerp(0.47, 0.66, smooth(0.9, 1.9, ph)), 0.87, land); if (!pop) P.x = lerp(0.68, 0.86, land); if (up) P.x = lerp(P.x, 0.97, up); if (vert) P.x = lerp(0.60, 0.80, land); P.stiff = up > 0 ? 1.9 : 1.05; const tuck = 1 - land;
    P.ha = 0.02; P.ht = -0.03; P.pp = lerp(0.30, 0.20, land) + 0.12 * tuck * (1 - up); P.sp = lerp(0.42, 0.30, land) - 0.20 * up; P.py = 0.26; P.sy = 0.34; P.lt = 0; P.la = up * 0.06; const fl = smooth(0.9, 1.7, ph); // hands float up on the way down
    const wb = Math.sin(at * 7.5); this.arms(P, lerp(0.62, 0.80, fl), lerp(-0.22, 0.14, fl) + 0.48 * up + 0.05 * wb, lerp(0.38, 0.12, fl), lerp(0.70, 0.80, fl), lerp(-0.02, 0.10, fl) + 0.30 * up - 0.06 * wb, lerp(0.10, -0.08, fl)); if (land > 0) { P.fu -= 0.16 * land; P.bu -= 0.16 * land; }
    const w = clamp(this.spinV || 0, -9, 9), lead = Math.abs(w) / 9; if (lead > 0.1) { const d = w * F > 0 ? 1 : -1; P.sy += d * 0.42 * lead; P.py += d * 0.14 * lead; P.fo -= 0.22 * lead; P.bo -= 0.22 * lead; P.fu -= 0.18 * lead; P.bu -= 0.12 * lead; P.ff += d > 0 ? -0.1 : 0.2 * lead; P.bf += d > 0 ? 0.35 * lead : -0.15; P.look = d * 0.5 * lead; } // winding round: head and shoulders first, arms drawn in
    foot(f0, 0.20, -0.05, 0.32); foot(f1, -0.23, -0.045, 0.02);
    if (pop && this.ground && !vert) { // the ollie: the tail is snapped to the ground, the front foot drags up on its side and pushes the nose down level
      const g0 = Math.min(0.78, Math.asin(clamp((h + 0.085) / BL, 0, 0.98))), lev = smooth(0.12, 0.92, ph); B.pit = at < 0.085 ? g0 : 0.78 * (1 - lev) - 0.09 * hump((ph - 0.8) / 0.7); B.k = at < 0.1 ? 90 : 26; const dr = smooth(0.0, 0.55, ph);
      f0.a = lerp(0.075, 0.235, dr); f0.roll = 0.62 * hump(ph / 0.72) * (s.flip ? 0.5 : 1); f0.y = lerp(0.30, 0.42, dr); f0.pit = 0.18 * hump(ph / 0.8); f1.a = lerp(-0.335, -0.25, smooth(0.5, 1.5, ph)); f1.pit = 0.62 * smooth(0.10, 0.02, at) + 0.16 * hump(ph / 1.2);
    } else if (this.pop && vert) B.pit = 0.14 * hump(ph / 0.8);
    if (vert) { P.pp += 0.10; P.sp += 0.10; P.sy += 0.12; }
    if (this.fl) this.flip(s, P, B, f0, f1, dt); else this.fk = 0;
    this.grab(s, P, B, f0, f1, dt);
  }
  // A flip: how far round the board is (quick off the foot, then caught), and the feet out of its way until it comes round
  flip(s, P, B, f0, f1, dt) {
    const D = s.flip.d, F = this.F, tt = clamp(s.flip.t / D.t, 0, 1), k = this.fk = this.fk > tt + 0.3 || !this.fk ? tt : Math.max(this.fk, lerp(this.fk, tt, this.net ? ease(dt, 25) : 1)), C = 0.87, u = Math.min(1, k / C), e = lerp(u * u, 1 - Math.pow(1 - u, 1.45), smooth(0, 0.22, u)), r = (D.roll || 0) * TAU, y = (D.yaw || 0) * TAU, pi = D.pitch > 0.4 ? D.pitch * TAU : 0;
    B.k = 400; B.roll = -F * r * e; B.yaw = -F * y * e; B.pit = (B.pit || 0) * (1 - smooth(0, 0.6, k)); if (D.pitch && !pi) B.pit += 0.35 * hump(k / C); const left = Math.max(Math.abs(r), Math.abs(y) * 0.5) * (1 - e);
    const out = smooth(0.0, 0.16, k), c1 = k > 0.4 ? smooth(0.62, 0.10, left) : 0, c0 = k > 0.4 ? smooth(0.40, 0.03, left) : 0, kick = D.roll ? Math.sign(D.roll) : 0, sn = Math.abs(Math.sin(r * e)), cs = Math.cos(r * e);
    P.x = Math.max(P.x, lerp(0.66, 0.74, k)); P.pp += 0.06; P.sp -= 0.04; P.fu += 0.06; P.bu += 0.10; P.look = 0; P.down = 1; // eyes on the board
    if (pi) { // wrapped round the back foot, which it turns about; the front foot kicks out past the nose, out of its way
      const a = pi * e, x = -0.17 * F, m = hump(k / C); B.pit = a; const d = 0.085; /* the grip always faces the foot, half a shoe away from its middle */ B.a = F * x + d * Math.sin(a) + 0.17 * Math.cos(a); B.y = RIDE + 0.03 * smooth(0, 0.08, k) * (1 - smooth(0.9, 1, k)) + d * (1 - Math.cos(a)) + 0.17 * Math.sin(a); B.t = 0.15 * m; f1.w = Math.max(1 - smooth(0, 0.1, k), smooth(0.86, 0.96, k)); f1.fa = -0.17; f1.fy = RIDE + 0.06 + 0.035 * Math.max(0, Math.sin(a)); f1.ft = 0.0 - 0.07 * m; f0.w = Math.max(1 - smooth(0, 0.10, k), smooth(0.86, 0.97, k)); const go = smooth(0, 0.10, k) * (1 - smooth(0.62, 0.90, k)); f0.fr = f1.fr = 1; f0.fa = 0.24 + 0.27 * go; f0.fy = RIDE + 0.06 + 0.26 * go; f0.ft = -0.05 - 0.06 * m; P.x += 0.16 * m; P.la -= 0.05 * m; return;
    }
    const clr = r ? Math.max(0.115 * sn + 0.012 * cs, 0.112 * sn - 0.092 * cs, 0.02) + 0.03 : 0.075, fw = this.bo.y, nose = Math.max(0, Math.sin(this.bp), Math.sin(B.pit)); // the feet clear the edge as it comes past, and the nose while that is still up
    f1.w = Math.max(1 - smooth(0.0, 0.09, k), c1); f1.fa = -0.24 - 0.05 * hump(k * 1.4); f1.ft = -0.045 - (y ? 0.09 * hump(k / 0.4) * Math.sign(D.yaw) : 0); f1.fy = RIDE + fw + clr + 0.035 * hump(k); f1.fp = 0.30 * hump(k / 0.8);
    f0.w = Math.max(1 - out, c0); const flick = hump(k / 0.62); f0.fa = lerp(0.24, 0.20, k) + (kick ? 0.15 : 0.04) * flick; f0.ft = -0.05 - kick * 0.17 * flick; f0.fy = RIDE + fw + clr + f0.fa * nose + 0.05 * hump(k) + (kick ? 0.04 * flick : 0); f0.fp = kick > 0 ? 0.40 * flick : kick < 0 ? -0.35 * flick : 0.15 * hump(k); f0.fyaw = 0.35 + kick * 0.25 * flick;
    P.ff += kick * 0.10 * flick;
  }
  // Grabs: the body folds down to where the hand can hold the deck; TWEAK then turns the lot. The signature ones are shapes of their own.
  grab(s, P, B, f0, f1, dt) {
    const g = s.grab, on = g && g.d; this.gw = clamp(this.gw + dt * (on ? 7.5 : -8), 0, 1); if (on && this.gn !== g.d) { this.gn = g.d; } if (!on && this.gn && this.gn.pose === 'star' && this.bo.y > 0.02) this.gw = Math.max(this.gw, 0.01); /* feet that are off the board wait for it to come back down */ if (this.gw <= 0) { this.letGo(); return; } const d = this.gn; if (!d) return; this.gt += dt; const w = smooth(0, 1, this.gw), hold = HOLD[d.n]; P.cm = 1 - 0.6 * w; const mix = (k, v) => { P[k] = lerp(P[k], v, w); }, tw = TWEAK[d.n], F = this.F; P.down = 0;
    if (tw) { const b = Math.min(1, w) * (0.92 + 0.08 * Math.sin(this.gt * 3)); this.tw = [tw[0] * b, tw[1] * b * F, tw[2] * b * F]; }
    if (hold) { mix('x', hold.x); mix('pp', hold.p); mix('sp', hold.s); mix('py', hold.y * 0.45); mix('sy', hold.y * 0.8); mix('ht', hold.z); mix('pr', (hold.l || 0)); mix('ha', hold.l ? hold.l * 0.5 : 0); mix('sr', hold.h * (hold.r || 0.16)); const mi = this.mi = clamp((this.mi || 0) + (this.miss > 0.004 ? this.miss * 9 : -0.15) * dt, 0, 0.32); P.x -= mi * 0.5; P.sp += mi * 1.3 * (hold.back ? 0 : 1); P.sr += hold.h * mi * 1.6; /* not quite there: fold a little further */ const o = Math.sin(this.gt * 2.6) * 0.05; // the free arm is up and out for balance
      if (hold.h > 0) this.armsTo(P, w, 0.4, -0.8, 0.2, 0.80, 0.42 + o, -0.18); else this.armsTo(P, w, 0.80, 0.40 + o, 0.10, 0.4, -0.8, 0.2); B.k = 20;
      if (hold.back) { B.t = -0.30 * w; B.y = RIDE + 0.36 * w; B.roll = F * 1.0 * w; f0.y = f1.y = 0; } else B.y = RIDE + 0.03 * w; this.hold = { h: hold.h, a: hold.a, t: hold.t, w }; return; }
    const o = Math.sin(this.gt * 3) * 0.05; B.k = 16; mix('pr', 0); mix('ht', 0); mix('ha', 0);
    if (d.pose === 'star') { mix('x', 0.98); mix('pp', 0); mix('sp', -0.12); mix('py', 0); mix('sy', 0); this.armsTo(P, w, 0.86, 0.46 + o, 0, 0.90, 0.36 - o, 0.05); /* the feet are off the ends before the board swings up between them, and wait there until it is back down */ const wb = smooth(0.3, 1, this.gw), wf = Math.max(smooth(0, 0.5, this.gw), smooth(0.02, 0.3, this.bo.y)); this.free(f0, 0.62, 0.02, 0, wf); this.free(f1, -0.62, 0.02, 0, wf); this.carry(B, -0.78, 1.50, 0.06, 0.9, 0, wb); this.hold = { h: -1, a: 0.16, t: 1, w: wb }; }
    else if (d.pose === 'chair') { mix('x', 0.80); mix('pp', -0.30); mix('sp', 0.10); mix('py', 0); mix('sy', 0); this.armsTo(P, w, 0.80, 0.10 + o, -0.42, 0.80, 0.10 - o, -0.42); B.t = 0.62 * w; B.y = lerp(RIDE, 0.62, w); B.roll = -F * 1.15 * w; }
    else if (d.pose === 'glide') { mix('x', 0.95); mix('pp', 0.62); mix('sp', 0.10); mix('py', 0); mix('sy', 0); this.armsTo(P, w, 0.35, 0.85, 0.3, 0.35, 0.85, 0.3); this.free(f0, 0.12, 0.42, -0.60, w); this.free(f1, -0.12, 0.34, -0.66, w); this.carry(B, 0, 1.78, 0.62, 0, 0.25 * F, w); this.hold = { h: 2, a: 0.24, t: 0.4, w }; }
    else if (d.pose === 'tower') { mix('x', 0.985); mix('pp', 0); mix('sp', -0.06); mix('py', 0.1); mix('sy', 0.1); this.armsTo(P, w, 0.16, 0.97 + o * 0.3, 0.05, 0.12, -0.96, 0.02); foot(f0, 0.10, -0.05, 0.1); foot(f1, -0.10, -0.045, 0); }
  }
  free(f, a, y, t, w) { f.w = 1 - w; f.fa = a; f.fy = y; f.ft = t; f.fp = 0.7; f.fyaw = 0; }
  carry(B, a, y, t, pit, roll, w) { B.a = a * w; B.y = lerp(RIDE, y, w); B.t = t * w + 0.42 * hump(w); /* round the front of the legs, not through them */ B.pit = pit * w; B.roll = roll * w; }

  // ---- on a rail or ledge: which part of the board is on it, soft knees that buzz with the metal, arms out ----
  grind(s, P, B, f0, f1) {
    const d = s.gd, bal = clamp(s.bal || 0, -1, 1), F = this.F, t = this.t, side = Math.abs(d.yaw) > 0.2, hum = Math.sin(t * 61) * 0.5 + Math.sin(t * 47) * 0.5, J = Math.sin(t * 8.3) * 0.03 + Math.sin(t * 12.9 + 1) * 0.02; let pit = d.pit; if (/^Smith/.test(d.n)) pit = -0.20; else if (/^Feeble/.test(d.n)) pit = 0.05;
    B.pit = pit; B.piv = side ? 0 : d.pit > 0 ? -1 : d.pit < 0 ? 1 : 0; B.on = side ? 'deck' : 'truck'; B.hit = side && d.pit ? (d.pit > 0 ? -1 : 1) : 0; const over = B.piv || B.hit;
    P.x = 0.73 + 0.006 * hum - 0.05 * Math.abs(bal); P.ha = over * -0.02; P.ht = -0.03; P.pp = 0.34; P.sp = 0.40; P.py = side ? 0.10 : 0.34; P.sy = side ? (d.yaw > 0 ? 0.05 : 0.75) : 0.42; P.hands = 1.4;
    // bal is to the right of the way it travels: the hips go that way and the arms fight it
    const right = side ? 0 : F * bal; P.lt = right * 0.30; P.la = side ? -Math.sign(d.yaw) * F * bal * 0.26 * F : 0; P.pr = side ? P.la * 0.5 : 0; P.sp -= right * 0.22; const e = side ? P.la * 2.2 : bal * 0.30;
    this.arms(P, 0.86, 0.04 + J * 2 + e, 0.24, 0.88, 0.02 - J * 2 - e, 0.06); P.down = 0; P.look = 0; P.rail = 1;
    foot(f0, over > 0 ? 0.30 : 0.20, -0.05, 0.30); foot(f1, over < 0 ? -0.33 : -0.22, -0.045, 0.02); if (side) { f0.y = 0.12; f1.y = -0.04; f0.a = B.hit ? f0.a : 0.24; f1.a = B.hit ? f1.a : -0.25; }
  }
  // ---- stopped on the coping ----
  lip(s, P, B, f0, f1, dt) {
    const n = (s.lip && s.lip.d && s.lip.d.n) || '', bal = clamp(s.bal || 0, -1, 1), F = this.F, J = Math.sin(this.t * 7.7) * 0.03; let yaw = 0; P.hands = 1.4; P.look = 0;
    P.x = 0.74; P.pp = 0.32; P.sp = 0.36; P.py = 0.2; P.sy = 0.25; P.la = 0; P.lt = 0; P.ha = 0; this.arms(P, 0.84, 0.02 + J * 2, 0.22, 0.86, -0.02 - J * 2, 0.08); const hp = /Handplant/.test(n) ? 1 : 0; this.inv += (hp - this.inv) * ease(dt, 9);
    if (/^Axle/.test(n)) { yaw = -F * PI / 2; B.on = 'truck'; P.lt = bal * 0; P.la = bal * 0.22; P.pr = bal * 0.12; P.fu -= bal * 0.35; P.bu += bal * 0.35; }
    else if (/^Rock/.test(n)) { B.on = 'deck'; B.pit = 0.20 + 0.05 * Math.sin(this.t * 5); P.ha = -0.05; P.la = -0.10; P.lt = F * bal * 0.24; foot(f0, 0.25, -0.05, 0.3); foot(f1, -0.27, -0.045, 0); }
    else if (/^Nose/.test(n)) { B.on = 'truck'; B.piv = 1; B.pit = -0.52; P.ha = 0.02; P.la = 0.05; P.lt = F * bal * 0.24; P.x = 0.66; foot(f0, 0.33, -0.05, 0.3); foot(f1, -0.20, -0.045, 0.05); }
    else if (/^Tail/.test(n)) { yaw = PI; B.on = 'deck'; B.hit = -1; B.pit = 0.16; P.ha = -0.02; P.la = -0.10; P.lt = -F * bal * 0.24; foot(f0, 0.20, -0.05, 0.3); foot(f1, -0.345, -0.045, 0); }
    else if (/^Blunt/.test(n)) { B.on = 'deck'; B.hit = -1; B.pit = 0.86; P.ha = 0.0; P.la = 0.03; P.x = 0.60; P.lt = F * bal * 0.24; foot(f0, 0.21, -0.05, 0.3); foot(f1, -0.33, -0.045, 0); f1.pit = 0.25; }
    if (hp) { P.cm = 0; P.x = 0.52; P.pp = 0.30; P.sp = 0.10; P.py = 0; P.sy = 0; P.ht = -0.02; this.arms(P, 0.4, -0.8, 0.2, 0.10, 0.99, 0.06); this.hold = { h: 1, a: 0.04, t: 1, w: smooth(0.1, 0.8, this.inv) }; }
    return yaw;
  }

  // ---- where the whole thing is: feet on the ground, up along the surface, and the extra turns of a tweak or a signature flip ----
  root(p, f, n, yaw, dt, st) {
    const F = this.F, g = this.g; _c.set(...n).normalize(); _a.set(...f).multiplyScalar(F); _a.addScaledVector(_c, -_a.dot(_c)); if (_a.lengthSq() < 1e-6) _a.set(_c.y, -_c.x, 0).addScaledVector(_c, 0); _a.normalize(); _b.crossVectors(_a, _c); _q.setFromRotationMatrix(_m.makeBasis(_a, _c, _b)); _q.multiply(_r.setFromAxisAngle(Y, yaw));
    const had = this.has, q = this.q; _s.copy(q); if (!had) { q.copy(_q); this.spinV = 0; } else { const a = q.angleTo(_q), k = ease(dt, this.net ? 13 : st === 'air' ? 32 : 38), lim = (11 + a * 5) * dt; if (a > 1e-5) q.slerp(_q, Math.min(k, lim / a)); }
    if (had && dt > 0) { // the body keeps its own upright for a moment when the ground tips under it, and we learn how fast it is turning
      _t.copy(_s).invert().multiply(q); if (_t.w < 0) _t.set(-_t.x, -_t.y, -_t.z, -_t.w); this.spinV = lerp(this.spinV || 0, clamp(2 * _t.y / dt, -14, 14), ease(dt, 14)); const c = this.c; _d.set(Math.tan(clamp(c.la[0], -1, 1)), 1, Math.tan(clamp(c.lt[0], -1, 1))).applyQuaternion(_s).applyQuaternion(_u.copy(q).invert()); if (_d.y > 0.2) { c.la[0] = lerp(c.la[0], clamp(Math.atan2(_d.x, _d.y), -0.7, 0.7), 0.6); c.lt[0] = lerp(c.lt[0], clamp(Math.atan2(_d.z, _d.y), -0.7, 0.7), 0.6); }
    }
    this.has = true; const c = this.c, tw = this.tw, e = this.ex; if (!had) { c.t0[0] = c.t1[0] = c.t2[0] = 0; } this.twT = tw;
    // [over, round, sideways], about the middle of the body
    let b = null, k = 0; if (this.fl && this.fl.d.body) { b = this.fl.d.body; k = smooth(0, 1, clamp(this.fl.t / this.fl.d.t, 0, 1)) * TAU; } const ox = -c.t0[0] + (b ? b[0] * k : 0), oy = c.t1[0] + (b ? b[1] * k * F : 0), oz = c.t2[0] + (b ? b[2] * k * F : 0);
    e.setFromAxisAngle(Y, oy); e.multiply(_r.setFromAxisAngle(Z, -F * ox)).multiply(_r.setFromAxisAngle(X, F * oz)); g.quaternion.copy(q); g.position.set(p[0], p[1], p[2]).add(this.jo);
    const big = b || Math.abs(ox) + Math.abs(oy) + Math.abs(oz) > 0.002; if (this.inv > 0.01) { const i = smooth(0, 1, this.inv); e.premultiply(_r.setFromAxisAngle(_d.set(0.25, 0, F).normalize(), 2.95 * i)); _e.set(-F * 0.05, 1.62 * this.k, 0.03); _f.copy(_e).applyQuaternion(e); _g.set(0, 0.55, 0); _h.copy(_g).applyQuaternion(e); _g.sub(_h).lerp(_f.multiplyScalar(-1), i); g.position.add(_g.applyQuaternion(q)); g.quaternion.multiply(e); }
    else if (big) { _g.set(0, 0.62, 0); _h.copy(_g).applyQuaternion(e); g.position.add(_g.sub(_h).applyQuaternion(q)); g.quaternion.multiply(e); }
  }

  // ---- springs ----
  springs(P, dt) {
    const F = this.F, c = this.c, T0 = this.tg || (this.tg = {}), l = F > 0; T0.hx = F * P.ha; T0.hy = P.x; T0.hz = P.ht - P.cm * 0.24 * (Math.sin(c.pp[0] + 0.6 * c.sp[0]) - 0.25); // the hips go back as far as the chest comes forward, or they would topple
    T0.pp = P.pp; T0.py = F * P.py; T0.pr = -F * P.pr; T0.sp = P.sp; T0.sy = F * P.sy; T0.sr = -F * P.sr; T0.la = F * P.la; T0.lt = P.lt; T0.t0 = this.tw[0]; T0.t1 = this.tw[1]; T0.t2 = this.tw[2];
    T0.lx = l ? P.fo : P.bo; T0.ly = l ? P.fu : P.bu; T0.lz = l ? P.ff : P.bf; T0.rx = l ? P.bo : P.fo; T0.ry = l ? P.bu : P.fu; T0.rz = l ? P.bf : P.ff;
    if (this.snap) { for (const k of SK) { c[k][0] = T0[k]; c[k][1] = 0; } if (this.snap > 1) { c.hy[0] = 0.46; c.pp[0] = 0.55; c.sp[0] = 0.85; c.ly[0] = c.ry[0] = -0.92; c.lz[0] = c.rz[0] = 0.3; } this.snap = 0; return; } // after a fall they come up out of a crouch
    if (dt <= 0) return; const n = this.detail < 1 || this.S.low ? 1 : Math.max(1, Math.ceil(dt / 0.009)), h = dt / n; // solved so that a slow frame can't blow them up
    _d.copy(this.acc).applyQuaternion(_u.copy(this.q).invert()); const push = this.st === 'ground' ? 0.10 : 0.03; // and arms are left behind when the body is thrown about
    for (const k of SK) { const s = SPR[k], hand = HANDS.indexOf(k), w = s[0] * (hand >= 0 ? P.hands : 1) * P.stiff, z = s[1], C = c[k]; if (hand >= 0) { const i = hand % 3; C[1] -= dt * push * (i === 0 ? (hand < 3 ? _d.x : -_d.x) : i === 1 ? _d.y : _d.z); } for (let i = 0; i < n; i++) { C[1] = (C[1] + h * w * w * (T0[k] - C[0])) / (1 + 2 * z * w * h + w * w * h * h); C[0] += C[1] * h; } }
    if (c.hy[0] < 0.30) { c.hy[0] = 0.30; c.hy[1] = Math.max(0, c.hy[1]); } if (c.hy[0] > 1.0) { c.hy[0] = 1.0; c.hy[1] = Math.min(0, c.hy[1]); } c.sp[0] = clamp(c.sp[0], -0.5, 1.15); c.pp[0] = clamp(c.pp[0], -0.6, 1.2); c.sy[0] = clamp(c.sy[0], -1.05, 1.05);
  }

  // ---- the board: tipped, turned and rolled, on its wheels, its trucks or its belly; and its moving parts ----
  deck(B, dt, sp, v, st, tilt) {
    const F = this.F, k = ease(dt, B.k); if (B.k > 100) { this.bp = lerp(this.bp, B.pit, ease(dt, 60)); this.by = B.yaw; this.br = B.roll; this.flipped = 1; } else { if (this.flipped) { this.flipped = 0; const h = Math.round(this.by / PI); this.by -= h * PI; if (h & 1) this.end ^= 1; this.br -= Math.round(this.br / TAU) * TAU; this.bp -= Math.round(this.bp / TAU) * TAU; } this.bp += (B.pit - this.bp) * k; this.by += (B.yaw - this.by) * k; this.br += (B.roll - this.br) * k; }
    // the point that stays put: a wheel or truck when it is tipped on to one end, the belly on a rail
    const c = Math.cos(this.bp), s = Math.sin(this.bp); let a = B.a, y = B.y; const truck = B.on === 'truck', belly = B.on === 'deck', pv = belly ? B.hit * 0.345 : (B.piv || 0) * this.tz, low = belly ? 0.014 - (B.hit ? this.deckY(0.345) - this.deckY(0) : 0) : truck ? 0.068 : RIDE; if (pv || truck || belly) { a = -(pv * c - low * s * (pv ? 1 : 0)) + (truck || belly ? 0 : pv); y = pv * -s + low * c; }
    const o = this.bo, ko = B.k > 100 ? 1 : ease(dt, st === 'grind' || st === 'lip' ? 30 : 24); _a.set(F * (a + (this.P.roll || 0)), y - RIDE, B.t); this.P.roll = 0; o.lerp(_a, ko); this.bP.set(o.x, RIDE + o.y, o.z);
    _q.setFromAxisAngle(Y, F * PI / 2 + this.by); this.bQ.copy(_q).multiply(_r.setFromAxisAngle(X, -this.bp)).multiply(_r.setFromAxisAngle(Z, this.br)); this.boardG.position.copy(this.bP); this.boardG.quaternion.copy(this.bQ); const m = this.board, u = m.userData, e = this.end; m.rotation.y = e ? PI : 0; m.position.set(0, 0, 0);
    // leaning on an edge tips the deck, and that is what steers the trucks
    const r = clamp(tilt * 0.36, -0.15, 0.15) * (st === 'ground' ? 1 : 0) + (st === 'ground' && !this.idle ? Math.sin(this.t * 3.1) * 0.006 : 0); this.dr = lerp(this.dr, r, ease(dt, 16)); if (u.deck) u.deck.rotation.z = (e ? -1 : 1) * F * this.dr; const q = -F * this.dr * 1.5; if (u.trucks && u.trucks[1]) { u.trucks[e ? 1 : 0].rotation.y = q; u.trucks[e ? 0 : 1].rotation.y = -q; }
    const h = Math.round(this.by / PI); this.tQ.setFromAxisAngle(Y, F * PI / 2 + this.by - h * PI).multiply(_r.setFromAxisAngle(X, -(this.bp - Math.round(this.bp / TAU) * TAU))).multiply(_r.setFromAxisAngle(Z, this.br - Math.round(this.br / TAU) * TAU + F * this.dr)).multiply(_s.setFromAxisAngle(Y, -F * PI / 2)); // how the top of the deck is tipped, for the feet: they wait for it to come round, whichever end is then in front
    const along = st === 'ground' ? _a.set(v[0], v[1], v[2]).dot(_b.set(F, 0, 0).applyQuaternion(this.g.quaternion)) : null; this.wv = along == null ? (this.wv || 0) * Math.exp(-dt * (st === 'grind' && !belly ? 2.5 : 0.5)) : along; this.wa = ((this.wa || 0) + this.wv / 0.027 * dt * (e ? -1 : 1)) % TAU; for (const w of u.wheels || []) if (w) w.rotation.x = this.wa;
  }

  // ---- the body, from the springs, then feet and hands put exactly where they belong ----
  pose(s, P, f0, f1, dt) {
    const B = this.rig.B, c = this.c, F = this.F, feet = this.ft, st = s.st || 'ground'; _a.set(Math.tan(clamp(c.la[0], -0.9, 0.9)), 1, Math.tan(clamp(c.lt[0], -0.9, 0.9))).normalize(); const lean = this.lq || (this.lq = Qn()); lean.setFromUnitVectors(Y, _a);
    // where each foot is on the deck, and the deck in space
    const kf = ease(dt, st === 'air' ? 26 : 15); [f0, f1].forEach((q, i) => { const e = feet[i]; e.a = lerp(e.a, q.a, this.fresh ? 1 : kf); e.t = lerp(e.t, q.t, kf); e.y = lerp(e.y, q.y, kf); e.pit = lerp(e.pit || 0, q.pit, kf); e.roll = lerp(e.roll || 0, q.roll, kf); e.w = q.w; this.onDeck(e, e.a, e.t, e.y, e.pit, e.roll, i ? -F : F); if (e.w < 1) { _s.setFromAxisAngle(Y, F * q.fyaw).multiply(_r.setFromAxisAngle(X, q.fp)); this.ankle(_e.set(F * q.fa, q.fy, q.ft), F * q.fyaw, q.fp, 0, _s, _f); e.p.lerp(_f, 1 - e.w); e.q.slerp(_s, 1 - e.w); this.over(e, dt, st === 'air' && !q.fr); } else if (e.up > 0.001) this.over(e, dt, false); }); this.fresh = 0;
    if (P.leg > 0.001 && st === 'ground') this.pushFeet(P.leg, dt); P.leg = 0; const rest = P.rest || 0; P.rest = 0;
    if (rest > 0) { const R = this.R, e = feet[1], up = 0.10 * hump(rest); _s.setFromAxisAngle(Y, F * R.yaw); this.ankle(_e.set(F * R.a, up, R.t), F * R.yaw, 0, 0, _s, _f); e.p.lerp(_f, rest); e.q.slerp(_s, rest); this.onDeck(_ft, 0.20, -0.02, 0.85, 0, 0, F); feet[0].p.lerp(_ft.p, rest); feet[0].q.slerp(_ft.q, rest); }
    if (this.sk > 0) { this.sk = Math.max(0, this.sk - dt / 0.2); const w = smooth(0, 1, this.sk); for (const e of feet) { _e.copy(e.o).applyQuaternion(this.tQ).add(this.bP); const d = _e.distanceTo(e.p); e.p.lerp(_e, w); e.p.y += hump(this.sk) * Math.min(0.09, d * 0.3); e.q.slerp(_t.copy(this.tQ).multiply(e.oq), w); } } for (const e of feet) { e.s.copy(e.p); e.sq.copy(e.q); }
    // hips: so much leg above the feet (above the ground foot when waiting), over the board
    const base = _g.set(this.bP.x * (st === 'ground' || st === 'grind' ? 0 : 0.6), lerp(RIDE + this.bo.y * (st === 'grind' ? 0.7 : 1) * (this.gw > 0 ? 0.4 : 1), 0, rest) + this.deckY(0) * (1 - rest), 0); _h.set(c.hx[0], this.A + this.L * c.hy[0], c.hz[0]).applyQuaternion(lean).add(base); B.hips.position.copy(_h);
    B.hips.quaternion.copy(lean).multiply(_q.setFromAxisAngle(Y, c.py[0])).multiply(_q.setFromAxisAngle(X, c.pp[0])).multiply(_q.setFromAxisAngle(Z, c.pr[0])); const sp = c.sp[0], sy = c.sy[0], sr = c.sr[0]; B.spine.quaternion.setFromEuler(_eu.set(sp * 0.46, sy * 0.42, sr * 0.5, 'YXZ')); B.chest.quaternion.setFromEuler(_eu.set(sp * 0.54, sy * 0.58, sr * 0.5, 'YXZ'));
    const hq = B.hips.quaternion, cq = this.cq || (this.cq = Qn()), cp = this.cp || (this.cp = V()); cq.copy(hq).multiply(B.spine.quaternion); cp.copy(B.chest.position).applyQuaternion(cq); _a.copy(B.spine.position).applyQuaternion(hq); cp.add(_a).add(B.hips.position); cq.multiply(B.chest.quaternion);
    this.head(s, P, dt, st); B.hips.position.y -= this.reachUp(feet, dt);
    for (const i of [0, 1]) this.leg(i ? F < 0 : F > 0, feet[i].p, feet[i].q);
    // arms hang in a frame that turns with the chest but stays upright
    const aq = this.aq || (this.aq = Qn()); aq.copy(lean).multiply(_q.setFromAxisAngle(Y, c.py[0] + sy * 0.92)); for (const l of [true, false]) { const n = l ? 'l' : 'r', sg = l ? 1 : -1, sh = l ? B.shL : B.shR; _a.set(sg * c[n + 'x'][0], c[n + 'y'][0], c[n + 'z'][0]); if (_a.x * sg < 0.05) _a.x = sg * 0.05; const len = _a.length(); if (len > 0.985) _a.multiplyScalar(0.985 / len); if (len < 0.45) _a.multiplyScalar(0.45 / Math.max(0.01, len)); _a.multiplyScalar(this.AL).applyQuaternion(aq); _b.copy(sh.position).applyQuaternion(cq).add(cp); _a.add(_b); _c.set(sg * 0.55, -0.45, -0.75).applyQuaternion(aq); this.arm(l, _b, _a, _c, 1); }
    const h = this.hold; if (h) { this.hold = null; for (const sd of h.h === 2 ? [1, -1] : [h.h]) { const l = sd * F > 0; _a.set(-F * h.t * BW, 0, h.h === 2 ? sd * h.a : h.a).applyQuaternion(this.bQ).add(this.bP); _b.copy((l ? B.shL : B.shR).position).applyQuaternion(cq).add(cp); _c.set(l ? 0.8 : -0.8, 0.1, h.t < 0 ? -0.3 : 0.3).applyQuaternion(aq); this.miss = this.arm(l, _b, _a, _c, h.w); } }
  }
  // The most a leg can stretch: if a foot is out of reach the hips come down to it rather than the foot coming off
  reachUp(feet, dt) {
    const B = this.rig.B, F = this.F, m = this.L - 0.004, n = 0.2, soft = 0.022; let d = 0, up = 0, room = 9; const g = this.lg || (this.lg = [[0, 0], [0, 0]]);
    for (const i of [0, 1]) { const th = (i ? F < 0 : F > 0) ? B.thL : B.thR; _a.copy(th.position).applyQuaternion(B.hips.quaternion).add(B.hips.position).sub(feet[i].p); const h2 = g[i][0] = _a.x * _a.x + _a.z * _a.z; g[i][1] = _a.y; if (feet[i].w >= 1) d = Math.max(d, _a.y - Math.sqrt(Math.max(0.01, m * m - h2))); }
    this.dip = Math.max(0, d, (this.dip || 0) * Math.exp(-dt * 13)); if (this.dip < 0.0005) this.dip = 0;
    // nor can it fold away to nothing: when the board comes up under a deep crouch it carries the hips up with it, or the shoe would be pushed out through the deck
    for (const i of [0, 1]) { if (feet[i].w < 1) continue; const h2 = g[i][0], y = g[i][1] - this.dip, o = n * n - h2, lo = o > 0 ? Math.sqrt(o) : -Math.sqrt(-o), x = (y - lo) / soft; if (x < 6) up = Math.max(up, x < -20 ? lo - y : soft * Math.log(1 + Math.exp(-x))); room = Math.min(room, Math.sqrt(Math.max(0.01, m * m - h2)) - y); }
    return this.dip - Math.min(up, Math.max(0, room));
  }
  // the ankle, for a foot standing at p (under the ankle), turned by yaw, heel up by pit (about the ball of the foot), rolled on to its outer edge
  ankle(p, yaw, pit, roll, q, out) { const b = (pit >= 0 ? 0.105 : -0.05) * this.k * Math.min(1, Math.abs(pit) * 12), x = roll * 0.055; return out.set(x, 0, b).applyAxisAngle(Y, yaw).add(_h.set(-x, this.A, -b).applyQuaternion(q)).add(p); }
  // a loose foot stays above the deck, kicked ends and all, however it is turned just now. The push comes and goes smoothly as the board passes under.
  over(e, dt, on) {
    let up = 0; const N = _c.set(0, 1, 0).applyQuaternion(this.bQ), ny = Math.abs(N.y); if (on && ny > 0.12) { _u.copy(this.bQ).invert(); for (const z of SHOE) for (const x of WIDE) { _b.set(x, -this.A, z).applyQuaternion(e.q).add(e.p).sub(this.bP).applyQuaternion(_u); const need = N.y > 0 ? (this.deckY(this.end ? -_b.z : _b.z) + 0.015 - _b.y) / N.y : _b.y / ny + 0.03; if (need > 0) up = Math.max(up, Math.min(need, 0.32) * smooth(BW + 0.05, BW, Math.abs(_b.x)) * smooth(BL + 0.04, BL - 0.01, Math.abs(_b.z)) * smooth(0.12, 0.35, ny) * smooth(0.50, 0.34, need)); } }
    e.up = up > (e.up || 0) ? Math.min(up, (e.up || 0) + dt * 3) : lerp(e.up || 0, up, ease(dt, 16)); e.p.y += e.up;
  }
  onDeck(e, a, t, yaw, pit, roll, side) {
    const F = this.F, R = roll * side; _s.setFromAxisAngle(Y, F * yaw); _s.multiply(_r.setFromAxisAngle(X, pit)); if (R) _s.multiply(_r.setFromAxisAngle(Z, -R)); this.ankle(_e.set(F * a, this.deckY(a) + 0.002, t), F * yaw, pit, R ? Math.sign(R) * Math.min(1, Math.abs(R) * 4) : 0, _s, e.p); if (Math.abs(a) > 0.27) { /* on a kicked end the foot tips with it */ const g = (this.deckY(a + 0.03) - this.deckY(a - 0.03)) / 0.06; _s.premultiply(_r.setFromAxisAngle(Z, F * g * 0.6)); }
    if (pit || R) { let up = 0; for (const z of FOOT) { _f.set(0, -this.A, z).applyQuaternion(_s).add(e.p); if (Math.abs(_f.z) < BW + 0.02) up = Math.max(up, this.deckY(_f.x * F) + 0.002 - _f.y); } e.p.y += up; } // up on its edge it stands on the deck, not in it
    e.p.applyQuaternion(this.tQ).add(this.bP); e.q.copy(this.tQ).multiply(_s);
  }
  pushFeet(w, dt) {
    const F = this.F, A = this.G, u = this.pu, f = this.ft; // front foot turned down the board
    this.onDeck(_ft, 0.105, 0.0, 1.36, 0, 0, F); f[0].p.lerp(_ft.p, w); f[0].q.slerp(_ft.q, w);
    _g.set(F * A.a, A.y, A.t); const plant = u >= 1 && u < 2, g = this.g; // the planted foot is pinned to its spot on the ground, not to the board
    if (plant) { if (!this.lock) this.lock = V().copy(_g).add(this.fo).applyQuaternion(g.quaternion).add(g.position); _h.copy(this.lock).sub(g.position).applyQuaternion(_u.copy(g.quaternion).invert()); _h.y = 0; this.fo.copy(_h).sub(_g); if (this.fo.length() > 0.3) { this.fo.multiplyScalar(0.3 / this.fo.length()); this.lock = null; } } else { this.lock = null; this.fo.multiplyScalar(Math.exp(-dt * 9)); this.fo.y = 0; } _g.add(this.fo);
    const e = f[1], b = 0.105 * this.k; _s.setFromAxisAngle(Y, F * A.yaw).multiply(_r.setFromAxisAngle(X, A.pit)); // A is where the ball of the foot is
    _f.set(0, this.A, -b).applyQuaternion(_s).add(_g); const wb = u ? 1 : w; e.p.lerp(_f, wb); e.q.slerp(_s, wb);
  }
  // Bend a leg so its ankle is at p with the foot turned to q. The knee goes where the toes point.
  leg(left, p, q, pole) {
    const B = this.rig.B, th = left ? B.thL : B.thR, kn = left ? B.knL : B.knR, ft = left ? B.ftL : B.ftR, l1 = this.rig.thigh, l2 = this.rig.shin, hq = B.hips.quaternion; _a.copy(th.position).applyQuaternion(hq).add(B.hips.position);
    _b.copy(p).sub(_a); const d = clamp(_b.length(), 0.17, l1 + l2 - 0.0015); _b.normalize(); if (pole) _c.copy(pole); else { _c.set(0, 0, 1).applyQuaternion(q); _d.set(left ? 0.10 : -0.10, 0.12, 0.30).applyQuaternion(hq); _c.multiplyScalar(0.8).add(_d); } _c.addScaledVector(_b, -_c.dot(_b)); if (_c.lengthSq() < 1e-5) _c.set(0, 0, 1).applyQuaternion(hq).addScaledVector(_b, -_b.z); _c.normalize();
    bend(l1, l2, d, 1); kn.rotation.set(BE, 0, 0); th.quaternion.copy(_u.copy(hq).invert()).multiply(_q); _t.copy(_q).multiply(kn.quaternion).invert(); ft.quaternion.copy(_t.multiply(q));
  }
  // The same for an arm: palm at p, elbow towards o. Returns how far short it fell.
  arm(left, sh, p, o, w) {
    const B = this.rig.B, S = left ? B.shL : B.shR, E = left ? B.elL : B.elR, H = left ? B.haL : B.haR, l1 = this.arm1, l2 = this.arm2; _e.copy(p).sub(sh); const far = _e.length(), d = clamp(far, 0.14, l1 + l2 - 0.002); _b.copy(_e).normalize(); _c.copy(o); _c.addScaledVector(_b, -_c.dot(_b)); if (_c.lengthSq() < 1e-5) _c.set(0, 0, -1).addScaledVector(_b, _b.z); _c.normalize();
    bend(l1, l2, d, -1); _u.copy(this.cq).invert().multiply(_q); if (w >= 1) { S.quaternion.copy(_u); E.rotation.set(-BE, 0, 0); H.rotation.set(-0.10, 0, left ? 0.12 : -0.12); } else { S.quaternion.slerp(_u, w); E.rotation.set(lerp(E.rotation.x, -BE, w), 0, 0); } return Math.max(0, far - l1 - l2);
  }
  // Eyes on where they are going (or the board, or the landing), and the head turned on the neck to look there
  head(s, P, dt, st) {
    const B = this.rig.B, F = this.F, v = this.lv, sp = v.length(), w = _a; if (sp > 0.6) w.copy(v).divideScalar(sp); else w.copy(this.lf); const flat = Math.hypot(w.x, w.z); if (st === 'ground' || st === 'lip') w.y = w.y - 0.16 * Math.max(0.3, flat); else if (st === 'grind') w.y -= 0.30; else w.y = clamp(w.y * 0.5 - 0.45, -1.1, 0.1);
    if (st === 'lip') { w.multiplyScalar(-1); w.y = -0.4; } _q.copy(this.g.quaternion).invert(); w.applyQuaternion(_q); if (P.look) w.applyAxisAngle(Y, st === 'air' ? P.look * F : P.rest ? P.look : P.look); if (P.down) w.lerp(_b.set(F * 0.30, -1, 0.35), 0.62 * hump(this.fk / 0.95)); P.down = 0;
    if (P.rest && this.net && !this.w0) { /* in the menus: look at whoever is looking */ const m = this.S.cam; if (m) { _b.copy(m.position).sub(this.g.position); _b.y -= 1.5; _b.applyQuaternion(_q); const L = _b.length(); if (L < 9) { _b.divideScalar(L); w.normalize().lerp(_b, 0.8 * P.rest * (Math.abs(P.look) > 0.45 ? 0.25 : 1)); } } }
    w.applyQuaternion(_r.copy(this.cq).invert()); let y = Math.atan2(w.x, w.z); const pt = clamp(-Math.atan2(w.y, Math.hypot(w.x, w.z)), -0.75, 0.80); if (y * F < -2.0) y += F * TAU; y = clamp(y, -1.35, 1.35); const L = this.look, k = this.snapHead ? 1 : ease(dt, st === 'air' ? 12 : 9); this.snapHead = 0; L[0] += (y - L[0]) * k; L[1] += (pt - L[1]) * k; const r = -this.c.lt[0] * 0.25;
    B.neck.quaternion.setFromEuler(_eu.set(L[1] * 0.42, L[0] * 0.42, 0, 'YXZ')); B.head.quaternion.setFromEuler(_eu.set(L[1] * 0.58, L[0] * 0.58, r * 0.4, 'YXZ'));
  }

  // ---- back on the board after a fall ----
  letGo() { this.gw = this.gt = this.mi = this.miss = 0; this.gn = null; }
  rise() { this.letGo(); this.fall = null; this.has = false; this.snap = 2; this.fresh = 1; this.sk = 0; this.pu = 0; this.end = 0; this.bp = this.by = this.br = 0; this.bo.set(0, 0, 0); this.slide = 0; this.pw = 0; this.idle = 0; this.still = 0; }
}
CG.Rider = Rider;
const FOOT = [-0.04, 0.04, 0.12], SHOE = [...FOOT, 0.16], WIDE = [-0.04, 0, 0.04], _eu = new T.Euler(), _ft = { p: V(), q: Qn() }; let BE = 0;
const foot = (f, a, t, y) => { f.a = a; f.t = t; f.y = y; f.pit = f.roll = 0; f.w = 1; f.fa = a; f.ft = t; f.fy = 0; f.fp = 0; f.fyaw = y; f.fr = 0; };
// Two bones from _a... along _b (a unit vector) with the middle joint towards _c (square to _b): _q is how the upper one is
// turned and BE the bend. way: 1 the lower bone folds back (a knee), -1 forward (an elbow)
function bend(l1, l2, d, way) {
  const al = clamp((l1 * l1 - l2 * l2 + d * d) / (2 * d), -l1, l1), h = Math.sqrt(Math.max(0, l1 * l1 - al * al)); BE = PI - Math.acos(clamp((l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2), -1, 1)); _d.copy(_b).multiplyScalar(-al).addScaledVector(_c, -h).normalize(); _f.crossVectors(_c, _b).multiplyScalar(way); _g.crossVectors(_f, _d); _q.setFromRotationMatrix(_m.makeBasis(_f, _d, _g));
}
// ---- falling ----
// The body as 17 points held by rods: hips, waist, shoulders, neck, head, then for each side elbow, palm, knee, ankle, toe.
const HL = 0, HR = 1, WA = 2, SL = 3, SR = 4, NK = 5, HD = 6, EL = 7, PL = 8, KL = 9, AL = 10, TL = 11, ER = 12, PR = 13, KR = 14, AR = 15, TR = 16, NP = 17;
const FAT = [0.115, 0.115, 0.11, 0.10, 0.10, 0.10, 0.115, 0.052, 0.03, 0.06, 0.055, 0.03, 0.052, 0.03, 0.06, 0.055, 0.03]; // how thick the body is at each point
const LIGHT = [0.55, 0.55, 0.5, 0.7, 0.7, 0.9, 1, 2, 3, 1.3, 2, 3, 2, 3, 1.3, 2, 3], SOLE = { [AL]: 1, [TL]: 1, [AR]: 1, [TR]: 1 }, PALM = { [PL]: 1, [PR]: 1 }; // the lighter, the more it gives way
// which joint each point is on, to read it off the skeleton: [bone, how far down it, how far forward]
const ON = [['thL'], ['thR'], ['spine'], ['shL'], ['shR'], ['neck'], ['head', 0.075], ['elL'], ['haL', -0.045], ['knL'], ['ftL'], ['ftL', -0.030, 0.090], ['elR'], ['haR', -0.045], ['knR'], ['ftR'], ['ftR', -0.030, 0.090]];
const RODS = [[HL, HR], [HL, WA], [HR, WA], [SL, SR], [SL, NK], [SR, NK], [WA, NK], [NK, HD], [WA, SL], [WA, SR], [SL, EL], [EL, PL], [SR, ER], [ER, PR], [HL, KL], [KL, AL], [AL, TL], [HR, KR], [KR, AR], [AR, TR]];
// how near and how far two points may be, as a share of the distance when standing straight: what the back, neck, knees and ankles allow, and keeping limbs out of each other
const REACH = [[HL, SL, 0.70, 1.01], [HR, SR, 0.70, 1.01], [HL, SR, 0.76, 1.02], [HR, SL, 0.76, 1.02], [HD, SL, 0.86, 1.12], [HD, SR, 0.86, 1.12], [HD, WA, 0.88, 1.01], [HL, AL, 0.30, 0.995], [HR, AR, 0.30, 0.995], [KL, KR, 0, 3.4], [AL, AR, 0, 4.9], [KL, TL, 0.80, 1.12], [KR, TR, 0.80, 1.12], [SL, PL, 0.30, 0.99], [SR, PR, 0.30, 0.99]];
const APART = [[KL, KR, 0.13], [AL, AR, 0.12], [KL, AR, 0.12], [KR, AL, 0.12], [PL, WA, 0.17], [PR, WA, 0.17], [EL, WA, 0.17], [ER, WA, 0.17], [KL, NK, 0.26], [KR, NK, 0.26], [KL, SL, 0.24], [KR, SR, 0.24], [HD, KL, 0.2], [HD, KR, 0.2], [HD, PL, 0.15], [HD, PR, 0.15], [PL, PR, 0.09], [EL, HL, 0.16], [ER, HR, 0.16], [PL, HL, 0.14], [PR, HR, 0.14]];
// the parts of a limb between two points, and the two sides of the back. A ledge's edge can come in between the points, so each is held off edges along its whole length
const LIMBS = [[SL, EL], [EL, PL], [SR, ER], [ER, PR], [HL, KL], [KL, AL], [HR, KR], [KR, AR], [HL, SL], [HR, SR]];
// Does an edge cut through the line from (x, y, z) to (x + dx, ...)? Looking along it from both ends, one face is met going in and another coming out, and they meet at the edge. Gives how deep, which way is out (CUT.n), how far along (CUT.t) and the place on the edge
const CUT = { n: [0, 1, 0], t: 0, x: 0, y: 0, z: 0 };
function cut(w, x, y, z, dx, dy, dz) {
  const p = w.ray(x, y, z, dx, dy, dz); if (!p) return 0; const g = p.T.g, t1 = p.t, q = w.ray(x + dx, y + dy, z + dz, -dx, -dy, -dz); if (!q || 1 - q.t <= t1) return 0; const f = q.T.g;
  const ex = g[1] * f[2] - g[2] * f[1], ey = g[2] * f[0] - g[0] * f[2], ez = g[0] * f[1] - g[1] * f[0]; let nx = ey * dz - ez * dy, ny = ez * dx - ex * dz, nz = ex * dy - ey * dx; const l = Math.hypot(nx, ny, nz); if (l < 0.03) return 0;
  const o = (nx * (g[0] + f[0]) + ny * (g[1] + f[1]) + nz * (g[2] + f[2]) < 0 ? -1 : 1) / l; nx *= o; ny *= o; nz *= o; const m1 = g[0] * nx + g[1] * ny + g[2] * nz, m2 = f[0] * nx + f[1] * ny + f[2] * nz, d1 = g[0] * dx + g[1] * dy + g[2] * dz, d2 = f[0] * dx + f[1] * dy + f[2] * dz, a = m2 / d2 - m1 / d1; if (!(a > 1e-6)) return 0;
  const s = (1 - q.t - t1) / a, t = clamp(t1 - s * m1 / d1, 0, 1), n = CUT.n; n[0] = nx; n[1] = ny; n[2] = nz; CUT.t = t; CUT.x = x + dx * t + nx * s; CUT.y = y + dy * t + ny * s; CUT.z = z + dz * t + nz * s; return s;
}
// The ground near a point, followed as the point moves over it: a flat patch touching the surface (n, d), or none
class Patch {
  constructor(flat) { this.n = [0, 1, 0]; this.d = flat; this.on = flat != null; this.k = 0; }
  find(w, x, y, z) {
    const n = this.n; let h = this.on ? w.ray(x + n[0] * 0.4, y + n[1] * 0.4, z + n[2] * 0.4, -n[0] * 0.9, -n[1] * 0.9, -n[2] * 0.9) : null; if (!h) h = w.ray(x, y + 0.35, z, 0, -3, 0);
    if (h) { const g = h.n; n[0] = g[0]; n[1] = g[1]; n[2] = g[2]; this.d = g[0] * h.x + g[1] * h.y + g[2] * h.z; this.on = true; this.k = h.T.kind; } else if (this.on && n[0] * x + n[1] * y + n[2] * z - this.d > 0.3) this.on = false;
  }
}
class Fall {
  constructor(r, s, p) {
    this.r = r; this.t = 0; const g = r.g, B = r.rig.B, H = r.rig.H, was = r.st; g.updateMatrixWorld(true); this.P = new Float64Array(NP * 3); this.Q = new Float64Array(NP * 3); this.U = new Float64Array(NP * 3); this.R = FAT.map((x) => x * H / 1.7); this.V0 = new Float64Array(NP); this.wt = new Float64Array(NP); this.down = 0;
    ON.forEach((o, i) => { _a.set(0, (o[1] || 0) * H, (o[2] || 0) * H).applyMatrix4(B[o[0]].matrixWorld); this.P[i * 3] = _a.x; this.P[i * 3 + 1] = _a.y; this.P[i * 3 + 2] = _a.z; });
    // lengths, from the skeleton itself: bone offsets add up to where each point is when standing straight
    const rest = ON.map((o) => { const v = new T.Vector3(0, (o[1] || 0) * H, (o[2] || 0) * H); for (let b = B[o[0]]; b && b !== B.hips; b = b.parent) v.add(b.position); return v; }), D = (a, b) => rest[a].distanceTo(rest[b]); this.rods = RODS.map(([a, b]) => [a, b, D(a, b), D(a, b)]).concat(REACH.map(([a, b, lo, hi]) => [a, b, D(a, b) * lo, D(a, b) * hi]), APART.map(([a, b, d]) => [a, b, d * H / 1.7, 99]));
    // which way they are thrown. The board stops and they carry on over it, or it shoots out from under them, or they go off the side
    const v = r.lv, k = Math.hypot(v.x, v.z), F = r.F, L = _b.set(v.x, 0, v.z); if (k < 0.4) L.copy(r.lf).setY(0); if (L.lengthSq() < 1e-6) L.set(0, 0, 1); L.normalize(); const R = _c.set(-L.z, 0, L.x), dice = Math.abs(Math.sin((r.t + p[0]) * 91.7)) % 1, bal = r.bal || 0; // R is their right as they travel
    let kind = dice < 0.62 ? 'trip' : 'slip', side = (dice * 7 % 1 - 0.5) * 0.8; if (was === 'grind' || was === 'lip') { kind = 'side'; side = bal >= 0 ? 1 : -1; } else if (r.manned) kind = r.manned * bal > 0 || r.manned > 0 ? 'trip' : 'slip'; else if (Math.abs(r.spinV || 0) > 2.5 || k < 2) kind = 'trip'; this.kind = kind;
    const over = kind === 'trip' ? 2.9 : kind === 'slip' ? -2.6 : 0.8, off = side * (kind === 'side' ? 2.8 : 1.3), keep = kind === 'trip' ? 0.72 : kind === 'slip' ? 0.86 : 0.7, y0 = p[1], up = clamp(Math.max(v.y, 0) * 0.5 + (kind === 'slip' ? 0.7 : 0.9), 0, 3) + Math.min(0, v.y) * 0.35, w0 = clamp(r.spinV || 0, -7, 7) * 0.6, cx = (this.P[0] + this.P[3]) / 2, cz = (this.P[2] + this.P[5]) / 2; this.dir = L.clone(); this.side = side;
    for (let i = 0; i < NP; i++) { const j = i * 3, h = this.P[j + 1] - y0 - 0.55, x = this.P[j] - cx, z = this.P[j + 2] - cz; this.U[j] = v.x * keep + L.x * over * h + R.x * off * h + w0 * z; this.U[j + 1] = up; this.U[j + 2] = v.z * keep + L.z * over * h + R.z * off * h - w0 * x; }
    if (kind === 'trip') for (const i of [AL, TL, AR, TR]) { this.U[i * 3] *= 0.45; this.U[i * 3 + 2] *= 0.45; } else if (kind === 'slip') for (const i of [KL, AL, TL, KR, AR, TR]) { this.U[i * 3 + 1] += 1.4; }
    const flat = r.w ? null : was === 'air' ? Math.min(r.y0, p[1]) : p[1]; this.G = []; for (let i = 0; i < NP; i++) this.G.push(new Patch(flat)); this.flat = flat;
    this.hq = Qn(); this.cq = Qn(); this.front = V(); this.loose = new Loose(r, kind, side, L, R, flat); this.body = {}; for (const n in B) this.body[n] = Qn(); this.ends = [0, 1, 2, 3].map(() => ({ p: V(), q: Qn(), o: V(), g: null })); this.bend = [0, 1, 2, 3].map(() => ({ v: V(), ax: V(), push: V(), on: false })); this.fl = []; this.hp = V(); this.wall = new Float64Array(NP * 4); this.ease = this.lift = 0; this.was = null; this.edge = LIMBS.map(([a, b]) => ({ a, b, r: Math.min(this.R[a], this.R[b]) * 0.95, n: [0, 1, 0], x: 0, y: 0, z: 0, t: 0, left: 0, push: 0, most: 0, v: 0 }));
  }
  tick(s, p, dt) {
    const r = this.r, cheap = r.detail < 1 || r.S.low, n = Math.max(1, Math.ceil(dt * (cheap ? 60 : 120) - 0.01)), h = dt / n; this.t += dt; if (dt > 0) for (let i = 0; i < n; i++) { this.step(h, cheap ? 4 : 8, p); this.loose.step(h, r.w); } this.dress(dt);
  }
  step(h, its, p) {
    const { P, Q, U, G, R, V0, rods, wall, r } = this, w = r.w, t = this.t, tone = 1 - Math.exp(-h * (t < 0.5 ? 2.5 : 7)), nerve = smooth(0.02, 0.14, t) * (1 - smooth(0.45, 0.8, t));
    // arms go out towards the ground in front of the fall, and the head is held off it
    const mx = (P[SL * 3] + P[SR * 3]) / 2, my = (P[SL * 3 + 1] + P[SR * 3 + 1]) / 2, mz = (P[SL * 3 + 2] + P[SR * 3 + 2]) / 2, dx = P[HD * 3] - P[0], dz = P[HD * 3 + 2] - P[2], dl = Math.hypot(dx, dz) || 1; if (nerve > 0) for (const i of [PL, PR]) { const j = i * 3, q = i === PL ? SL * 3 : SR * 3, sx = (P[q] - mx) * 1.5, sz = (P[q + 2] - mz) * 1.5, ax = mx + sx + dx / dl * 0.22 + this.dir.x * 0.16, ay = my - 0.44, az = mz + sz + dz / dl * 0.22 + this.dir.z * 0.16; const f = 60 * nerve * h; U[j] += clamp(ax - P[j], -0.4, 0.4) * f; U[j + 1] += clamp(ay - P[j + 1], -0.4, 0.4) * f; U[j + 2] += clamp(az - P[j + 2], -0.4, 0.4) * f; }
    if (G[HD].on && t < 1) { const g = G[HD], d = g.n[0] * P[18] + g.n[1] * P[19] + g.n[2] * P[20] - g.d; if (d < 0.4) for (let a = 0; a < 3; a++) U[HD * 3 + a] += g.n[a] * 26 * h * (1 - d / 0.4); }
    // a tired body: limbs give up their own motion to what they hang from
    let ax = 0, ay = 0, az = 0; for (let i = 0; i < 7; i++) { ax += U[i * 3] / 7; ay += U[i * 3 + 1] / 7; az += U[i * 3 + 2] / 7; }
    for (let i = 0; i < NP; i++) { const j = i * 3; U[j] += (ax - U[j]) * tone; U[j + 1] += (ay - U[j + 1]) * tone - CC.PH.g * h; U[j + 2] += (az - U[j + 2]) * tone; const s = Math.hypot(U[j], U[j + 1], U[j + 2]); if (s > 16) { U[j] *= 16 / s; U[j + 1] *= 16 / s; U[j + 2] *= 16 / s; } Q[j] = P[j]; Q[j + 1] = P[j + 1]; Q[j + 2] = P[j + 2]; if ((this.wt[i] -= h) < 0) wall[i * 4 + 3] = 1e9;
      if (w && s > 1) { const k = h + R[i] / s, q = w.ray(P[j], P[j + 1], P[j + 2], U[j] * k, U[j + 1] * k, U[j + 2] * k); if (q && q.T.g[1] < 0.75) { const g = q.T.g; this.wt[i] = 0.12; wall[i * 4] = g[0]; wall[i * 4 + 1] = g[1]; wall[i * 4 + 2] = g[2]; wall[i * 4 + 3] = g[0] * q.x + g[1] * q.y + g[2] * q.z; } } // something in the way
      P[j] += U[j] * h; P[j + 1] += U[j + 1] * h; P[j + 2] += U[j + 2] * h; if (w) G[i].find(w, P[j], P[j + 1], P[j + 2]); const n = G[i].n; V0[i] = U[j] * n[0] + U[j + 1] * n[1] + U[j + 2] * n[2]; }
    const press = this.press || (this.press = new Float64Array(NP)), deep = this.deep || (this.deep = new Float64Array(NP)); press.fill(0); // deep: found well inside something, a point is eased out rather than shot out
    if (w) this.edges(h, w);
    const brace = lerp(0.30, 0.68, 1 - smooth(0.35, 0.75, t)); for (const q of rods) if (q[1] === PL && q[0] === SL || q[1] === PR && q[0] === SR) q[2] = q[3] / 0.99 * brace; // arms hold them off the floor at first, then give
    for (let k = 0; k < its; k++) {
      for (const [a, b, lo, hi] of rods) { const i = a * 3, j = b * 3; let x = P[j] - P[i], y = P[j + 1] - P[i + 1], z = P[j + 2] - P[i + 2]; const d = Math.sqrt(x * x + y * y + z * z) || 1e-6, m = d < lo ? lo : d > hi ? hi : 0; if (!m) continue; const f = (d - m) / d / (LIGHT[a] + LIGHT[b]); x *= f; y *= f; z *= f; P[i] += x * LIGHT[a]; P[i + 1] += y * LIGHT[a]; P[i + 2] += z * LIGHT[a]; P[j] -= x * LIGHT[b]; P[j + 1] -= y * LIGHT[b]; P[j + 2] -= z * LIGHT[b]; }
      this.joints();
      for (let i = 0; i < NP; i++) { const j = i * 3, g = G[i]; if (g.on) { const n = g.n; let d = n[0] * P[j] + n[1] * P[j + 1] + n[2] * P[j + 2] - g.d - R[i]; if (!k) deep[i] = d < -0.06 ? Math.max(0, -V0[i]) * h + 0.015 : 9; const most = press[i] - deep[i]; if (d < 0 && most < 0) { if (d < most) d = most; P[j] -= n[0] * d; P[j + 1] -= n[1] * d; P[j + 2] -= n[2] * d; press[i] -= d; } } if (wall[i * 4 + 3] < 1e8) { const x = wall[i * 4], y = wall[i * 4 + 1], z = wall[i * 4 + 2], d = x * P[j] + y * P[j + 1] + z * P[j + 2] - wall[i * 4 + 3] - R[i] * 0.9; if (d < 0) { P[j] -= x * d; P[j + 1] -= y * d; P[j + 2] -= z * d; } } }
      if (w) for (const c of this.edge) if (c.left > 0) { const i = c.a * 3, j = c.b * 3, n = c.n, t = c.t, u = 1 - t, d = Math.max(n[0] * (P[i] * u + P[j] * t - c.x) + n[1] * (P[i + 1] * u + P[j + 1] * t - c.y) + n[2] * (P[i + 2] * u + P[j + 2] * t - c.z) - c.r, c.push - c.most); if (d >= 0) continue; const la = LIGHT[c.a] * u, lb = LIGHT[c.b] * t, f = -d / (la * u + lb * t); c.push -= d; for (let q = 0; q < 3; q++) { P[i + q] += n[q] * f * la; P[j + q] += n[q] * f * lb; } }
    }
    // rubbing: skin and cloth drag, shoes grip, and a smooth ramp lets go
    for (let i = 0; i < NP; i++) { const j = i * 3, g = G[i]; if (press[i] > 0) { const n = g.n; let x = P[j] - Q[j], y = P[j + 1] - Q[j + 1], z = P[j + 2] - Q[j + 2]; const d = x * n[0] + y * n[1] + z * n[2]; x -= n[0] * d; y -= n[1] * d; z -= n[2] * d; const l = Math.sqrt(x * x + y * y + z * z), mu = (n[1] < 0.8 ? 0.22 : g.k === 1 ? 0.45 : 1) * (SOLE[i] ? 0.7 : PALM[i] ? 0.4 : 0.55), k = l > 1e-9 ? Math.min(1, mu * press[i] / l) : 0; P[j] -= x * k; P[j + 1] -= y * k; P[j + 2] -= z * k; }
      if (w) { const x = P[j] - Q[j], y = P[j + 1] - Q[j + 1], z = P[j + 2] - Q[j + 2], q = x * x + y * y + z * z > 1e-7 ? w.ray(Q[j], Q[j + 1], Q[j + 2], x, y, z) : null; if (q) { const n = q.T.g; P[j] = q.x + n[0] * 0.012; P[j + 1] = q.y + n[1] * 0.012; P[j + 2] = q.z + n[2] * 0.012; } } // whatever pushed it, nothing goes through a surface
      U[j] = (P[j] - Q[j]) / h; U[j + 1] = (P[j + 1] - Q[j + 1]) / h; U[j + 2] = (P[j + 2] - Q[j + 2]) / h; if (press[i] > 0) { const n = g.n, a = U[j] * n[0] + U[j + 1] * n[1] + U[j + 2] * n[2], m = Math.max(0.3, V0[i]); if (a > m) { U[j] -= n[0] * (a - m); U[j + 1] -= n[1] * (a - m); U[j + 2] -= n[2] * (a - m); } } } // pushed out of the floor, not thrown
    if (w) for (const c of this.edge) if (c.push > 0) { const i = c.a * 3, j = c.b * 3, n = c.n, t = c.t, u = 1 - t, v = n[0] * (U[i] * u + U[j] * t) + n[1] * (U[i + 1] * u + U[j + 1] * t) + n[2] * (U[i + 2] * u + U[j + 2] * t) - Math.max(0.3, c.v); if (v <= 0) continue; const la = LIGHT[c.a] * u, lb = LIGHT[c.b] * t, f = v / (la * u + lb * t); for (let q = 0; q < 3; q++) { U[i + q] -= n[q] * f * la; U[j + q] -= n[q] * f * lb; } }
    if (this.down > 0.1) for (let i = 0; i < NP; i++) if (U[i * 3 + 1] > 0) U[i * 3 + 1] *= Math.exp(-h * 16); // once down they stay down: no cartwheels
    if (press[HL] + press[HR] + press[WA] + press[SL] + press[SR] > 0) this.down += h;
    const e = Math.hypot(P[0] - p[0], P[2] - p[2]); if (e > 2.2) { const k = Math.exp(-h * 3 * (e - 2.2)); for (let i = 0; i < NP; i++) { U[i * 3] *= k; U[i * 3 + 2] *= k; } } // not so far that the camera loses them
  }
  // Find the edges that have come in between the two ends of a limb
  edges(h, w) {
    const { P, U } = this;
    for (const c of this.edge) {
      const i = c.a * 3, j = c.b * 3, dx = P[j] - P[i], dy = P[j + 1] - P[i + 1], dz = P[j + 2] - P[i + 2], n = c.n; c.push = 0; c.left -= h;
      // look a little to the side it is moving to, or the side the edge was on, so the skin meets it and not the bone
      let sx = -n[0], sy = -n[1], sz = -n[2]; if (c.left <= 0) { sx = U[i] + U[j]; sy = U[i + 1] + U[j + 1]; sz = U[i + 2] + U[j + 2]; const l = Math.hypot(sx, sy, sz); if (l > 0.6) { sx /= l; sy /= l; sz /= l; } else { sx = sz = 0; sy = -1; } }
      for (const k of [c.r * 0.7, 0]) {
        if (cut(w, P[i] + sx * k, P[i + 1] + sy * k, P[i + 2] + sz * k, dx, dy, dz) > 0) { n[0] = CUT.n[0]; n[1] = CUT.n[1]; n[2] = CUT.n[2]; c.x = CUT.x; c.y = CUT.y; c.z = CUT.z; c.left = 0.1; break; }
      }
      if (c.left <= 0) continue;
      const t = c.t = clamp(((c.x - P[i]) * dx + (c.y - P[i + 1]) * dy + (c.z - P[i + 2]) * dz) / (dx * dx + dy * dy + dz * dz || 1), 0, 1), u = 1 - t; if (t === 0 || t === 1) { c.left = 0; continue; } // slid off the end of it
      c.v = n[0] * (U[i] * u + U[j] * t) + n[1] * (U[i + 1] * u + U[j + 1] * t) + n[2] * (U[i + 2] * u + U[j + 2] * t); c.most = Math.max(0, -c.v) * h + 0.02; // eased out when it was already deep
    }
  }
  // what rods can't say: knees fold one way, thighs only go so far back, the back arches less than it folds
  joints() {
    const P = this.P; let ux = P[NK * 3] - (P[0] + P[3]) / 2, uy = P[NK * 3 + 1] - (P[1] + P[4]) / 2, uz = P[NK * 3 + 2] - (P[2] + P[5]) / 2; const ul = Math.hypot(ux, uy, uz) || 1; ux /= ul; uy /= ul; uz /= ul; const lx = P[0] - P[3], ly = P[1] - P[4], lz = P[2] - P[5]; let fx = ly * uz - lz * uy, fy = lz * ux - lx * uz, fz = lx * uy - ly * ux; const fl = Math.hypot(fx, fy, fz) || 1; fx /= fl; fy /= fl; fz /= fl; // f: the way the hips face
    const a = (P[6] - (P[0] + P[3]) / 2) * fx + (P[7] - (P[1] + P[4]) / 2) * fy + (P[8] - (P[2] + P[5]) / 2) * fz; if (a > 0.07 || a < -0.17) { const c = (a > 0 ? 0.07 : -0.17) - a, q = c * 0.35; P[6] += fx * q; P[7] += fy * q; P[8] += fz * q; for (const i of [0, 3, 15]) { P[i] -= fx * q * 0.3; P[i + 1] -= fy * q * 0.3; P[i + 2] -= fz * q * 0.3; } }
    for (const [H, K, A] of [[0, KL * 3, AL * 3], [3, KR * 3, AR * 3]]) {
      let tx = P[K] - P[H], ty = P[K + 1] - P[H + 1], tz = P[K + 2] - P[H + 2]; const tl = Math.hypot(tx, ty, tz) || 1; tx /= tl; ty /= tl; tz /= tl; const back = tx * fx + ty * fy + tz * fz; if (back < -0.42) { const q = (-0.42 - back) * tl * 0.5; P[K] += fx * q; P[K + 1] += fy * q; P[K + 2] += fz * q; }
      // the knee's front, carried round with the thigh from standing
      const dn = -(tx * ux + ty * uy + tz * uz), c = 1 + dn; let gx = fx, gy = fy, gz = fz; if (c > 0.05) { const s = back / c; gx = fx - (tx - ux) * s; gy = fy - (ty - uy) * s; gz = fz - (tz - uz) * s; }
      let sx = P[A] - P[K], sy = P[A + 1] - P[K + 1], sz = P[A + 2] - P[K + 2]; const f = (sx * gx + sy * gy + sz * gz) - (sx * tx + sy * ty + sz * tz) * (gx * tx + gy * ty + gz * tz); if (f > 0) { const q = f * 0.5; P[A] -= gx * q; P[A + 1] -= gy * q; P[A + 2] -= gz * q; P[K] += gx * q * 0.5; P[K + 1] += gy * q * 0.5; P[K + 2] += gz * q * 0.5; } }
  }
  at(i, v) { const P = this.P, g = this.r.g.position; return v.set(P[i * 3] - g.x, P[i * 3 + 1] - g.y, P[i * 3 + 2] - g.z); }
  // Which way a knee or elbow points. It is remembered, carried round with the limb and only ever swings at the rate a joint can, so a limb that folds the other way sweeps there instead of snapping. Then it is turned as far as it must be to stay off the floor.
  hinge(i, root, tip, l1, l2, want, dt, g, o) {
    const b = this.bend[i], raw = _p1.copy(tip), was = _p2.copy(b.push); if (b.push.lengthSq() > 0) { b.push.multiplyScalar(Math.max(0, 1 - dt * 2 / b.push.length())); tip.add(b.push); } const ax = _a.copy(tip).sub(root), len = clamp(ax.length(), 0.14, l1 + l2 - 0.002); ax.normalize(); if (b.on) b.v.applyQuaternion(_q.setFromUnitVectors(b.ax, ax)); else b.v.copy(want); b.ax.copy(ax); b.v.addScaledVector(ax, -b.v.dot(ax)); if (b.v.lengthSq() < 1e-6) b.v.set(ax.y, -ax.x, 0.01).addScaledVector(ax, -0.01 * ax.z); b.v.normalize();
    _b.copy(want).addScaledVector(ax, -want.dot(ax)); const sure = Math.min(1, _b.length() * 6); if (b.on && sure > 0.02) { _b.normalize(); const a = Math.atan2(_c.crossVectors(b.v, _b).dot(ax), b.v.dot(_b)); b.v.applyAxisAngle(ax, clamp(a * (1 - Math.exp(-dt * 24)), -dt * (this.up ? 13 : 22), dt * (this.up ? 13 : 22)) * sure); } b.on = true;
    if (g.on) { const n = _d.set(g.n[0], g.n[1], g.n[2]), a = (l1 * l1 - l2 * l2 + len * len) / (2 * len), rad = Math.sqrt(Math.max(1e-6, l1 * l1 - a * a)), h = n.dot(root) + n.dot(ax) * a + n.dot(this.r.g.position) - g.d, up = n.addScaledVector(ax, -n.dot(ax)), ul = up.length(), q = (0.055 - h) / rad; if (ul > 0.05) { up.divideScalar(ul); const c = b.v.dot(up), m = Math.min(1, q / ul); if (c < m) { _c.copy(b.v).addScaledVector(up, -c); if (_c.lengthSq() < 1e-8) _c.crossVectors(ax, up); _c.normalize(); b.v.copy(up).multiplyScalar(m).addScaledVector(_c, Math.sqrt(Math.max(0, 1 - m * m))); } } }
    // and off any edge between its ends: the joint swings clear of it as fast as it can, and if that isn't enough the hand or foot gives way
    _v.copy(b.v); if (this.r.w) for (let k = 0; k < 4; k++) {
      const w = this.r.w, at = this.r.g.position, a = (l1 * l1 - l2 * l2 + len * len) / (2 * len), rad = Math.sqrt(Math.max(1e-6, l1 * l1 - a * a)); _c.copy(root).addScaledVector(ax, a).addScaledVector(b.v, rad); let hit = false;
      for (const low of [0, 1]) {
        const p = low ? _c : root, q = low ? tip : _c, s = cut(w, p.x + at.x, p.y + at.y, p.z + at.z, q.x - p.x, q.y - p.y, q.z - p.z); if (!(s > 0.002)) continue; hit = true; _d.set(CUT.n[0], CUT.n[1], CUT.n[2]); const m = Math.min(0.2, (s + 0.02) / Math.max(0.15, low ? 1 - CUT.t : CUT.t));
        if (low && (k > 1 || rad < 0.03)) { tip.addScaledVector(_d, Math.min(0.12, (s + 0.01) / Math.max(0.25, CUT.t))); continue; } _b.copy(b.v).multiplyScalar(rad).addScaledVector(_d, m); _b.addScaledVector(ax, -_b.dot(ax)); if (_b.lengthSq() < 1e-6) continue; _b.normalize();
        const turn = Math.atan2(_c.crossVectors(_v, _b).dot(ax), _v.dot(_b)), far = dt * 26; b.v.copy(_v).applyAxisAngle(ax, clamp(turn, -far, far)); break; // no faster than a joint can swing
      }
      if (!hit) break;
    }
    // how far it gives way comes and goes over a few frames, never all at once
    b.push.copy(tip).sub(raw).sub(was); const far = dt * (this.up ? 4 : 9), l = b.push.length(); if (l > far) b.push.multiplyScalar(far / l); b.push.add(was); tip.copy(raw).add(b.push);
    return o.copy(b.v);
  }
  // From points to bones
  dress(dt) {
    const r = this.r, B = r.rig.B, P = this.P, g = r.g; g.position.set((P[0] + P[3]) / 2, (P[1] + P[4]) / 2, (P[2] + P[5]) / 2); g.quaternion.identity(); const hq = B.hips.quaternion, frame = (q, x, y) => { _g.crossVectors(x, y).normalize(); _h.crossVectors(_g, x).normalize(); q.setFromRotationMatrix(_m.makeBasis(x, _h, _g)); };
    this.at(HL, _a).sub(this.at(HR, _b)).normalize(); this.at(WA, _c); frame(hq, _a, _c); B.hips.position.set(0, -B.thL.position.y, -B.thL.position.z).applyQuaternion(hq); this.front.set(0, 0, 1).applyQuaternion(hq);
    this.at(SL, _a).sub(this.at(SR, _b)).normalize(); this.at(NK, _c).sub(this.at(WA, _d)); const cq = r.cq || (r.cq = Qn()), cp = r.cp || (r.cp = V()); frame(cq, _a, _c); _s.copy(hq).slerp(cq, 0.46); B.spine.quaternion.copy(_t.copy(hq).invert()).multiply(_s); B.chest.quaternion.copy(_t.copy(_s).invert()).multiply(cq);
    cp.copy(B.spine.position).applyQuaternion(hq).add(B.hips.position).add(_b.copy(B.chest.position).applyQuaternion(_s));
    this.at(HD, _a).sub(this.at(NK, _b)).normalize(); _b.set(1, 0, 0).applyQuaternion(cq).addScaledVector(_a, 0); _b.addScaledVector(_a, -_b.dot(_a)).normalize(); _c.crossVectors(_b, _a); _q.setFromRotationMatrix(_m.makeBasis(_b, _a, _c)); _q.premultiply(_t.copy(cq).invert()); _r.identity().slerp(_q, 0.5); B.neck.quaternion.copy(_r); B.head.quaternion.copy(_r);
    for (const l of [0, 1]) { // where hands and feet are, and which way elbows and knees point (a straight limb says little about that)
      const W = l ? PR : PL, A = l ? AR : AL, f = this.ends[l], h = this.ends[2 + l]; this.at(W, h.p); this.at(l ? ER : EL, h.o).addScaledVector(this.at(l ? SR : SL, _b), -0.5).addScaledVector(h.p, -0.5); h.o.addScaledVector(_c.set(l ? -0.4 : 0.4, -0.2, -1).applyQuaternion(cq), 0.01); h.g = this.G[l ? ER : EL];
      this.at(A, f.p); this.at(l ? TR : TL, _a).sub(f.p).normalize(); this.at(l ? KR : KL, _b); _c.copy(_b).sub(f.p); _c.addScaledVector(_a, -_c.dot(_a)); if (_c.lengthSq() < 1e-5) _c.set(0, 1, 0); _c.normalize(); _d.crossVectors(_c, _a).normalize(); f.q.setFromRotationMatrix(_m.makeBasis(_d, _c, _a)).multiply(_r.setFromAxisAngle(X, -0.30)); // the toe point is a little below the ankle
      f.o.copy(_b).addScaledVector(this.at(l ? HR : HL, _a), -0.5).addScaledVector(f.p, -0.5).addScaledVector(this.front, 0.01); f.g = this.G[l ? KR : KL];
    }
    this.rise(dt);
    for (const l of [0, 1]) { const f = this.ends[l], h = this.ends[2 + l], th = l ? B.thR : B.thL;
      _sl.copy(th.position).applyQuaternion(hq).add(B.hips.position); r.leg(!l, f.p, f.q, this.hinge(l, _sl, f.p, r.rig.thigh, r.rig.shin, f.o, dt, f.g, _oo)); _sl.copy((l ? B.shR : B.shL).position).applyQuaternion(cq).add(cp); r.arm(!l, _sl, h.p, this.hinge(2 + l, _sl, h.p, r.arm1, r.arm2, h.o, dt, h.g, _oo), 1); }
    this.loose.dress(r);
  }
  // Then up on to one knee, a hand on the ground, ready for the board: hips and back come round while feet and hands travel to where they will take the weight
  rise(dt) {
    const r = this.r, B = r.rig.B, at = r.g.position, g = this.G[HL].on ? this.G[HL] : this.G[HR]; let sp = 0; for (let i = 0; i < 3; i++) sp = Math.max(sp, Math.hypot(this.U[i * 3], this.U[i * 3 + 1], this.U[i * 3 + 2])); if (!this.up) { if (this.t < 0.72 || this.down < 0.2 || !g.on || g.n[1] < 0.85 || (sp > 1.6 && this.t < 0.95) || g.n[0] * at.x + g.n[1] * at.y + g.n[2] * at.z - g.d > 0.5) return; this.up = 0.001; const x = this.P[HD * 3] - this.P[0], z = this.P[HD * 3 + 2] - this.P[2], prone = _a.set(0, 0, 1).applyQuaternion(r.cq).y < 0.1 ? 1 : -1; this.yaw = Math.atan2(x * prone, z * prone);
      if (r.w) { const y = (g.d - g.n[0] * at.x - g.n[2] * at.z) / g.n[1] + 0.5; for (const a of [0, 0.8, -0.8, 1.6, -1.6, 2.4, -2.4, Math.PI]) { const b = this.yaw + a; if (!r.w.ray(at.x, y, at.z, Math.sin(b) * 0.85, 0, Math.cos(b) * 0.85)) { this.yaw = b; break; } } } } // face away from a wall to get up
    this.up = Math.min(1, this.up + dt / 0.5); const u = this.up, w = smooth(0.08, 1, u), wf = smooth(0, 0.72, u), wh = smooth(0.1, 0.6, u), q = this.body, k = r.k, W = r.w, hp = B.hips.position, flat = (x, z) => (g.d - g.n[0] * (x + at.x) - g.n[2] * (z + at.z)) / g.n[1] - at.y + this.ease;
    // sliding off a ledge while getting up changes the ground's height at once: the body follows it down (or up) instead of jumping
    const hip = (n, d) => (d - n[0] * (hp.x + at.x) - n[2] * (hp.z + at.z)) / n[1], o = this.was; if (o) this.ease += hip(o, o[3]) - hip(g.n, g.d); this.ease = clamp(this.ease - clamp(this.ease, -dt * 2.5, dt * 2.5), -1, 1); this.was = [g.n[0], g.n[1], g.n[2], g.d];
    // the ground under where a hand, foot or knee is going (a step or a kerb may be there), and never through a wall to get to it
    const set = (v, h, i) => { let y = flat(v.x, v.z); if (W) { const c = W.ray(at.x + hp.x, at.y + hp.y, at.z + hp.z, v.x - hp.x, 0, v.z - hp.z); if (c && c.T.g[1] < 0.7) { v.x = c.x + c.T.g[0] * 0.08 - at.x; v.z = c.z + c.T.g[2] * 0.08 - at.z; } const e = W.ray(v.x + at.x, at.y + hp.y + 0.12, v.z + at.z, 0, -1.2, 0); if (e) y = e.y - at.y; } const f = this.fl; f[i] = f[i] == null ? y : f[i] + clamp(y - f[i], -dt * 3, dt * 3); if (v.y < Math.max(y, f[i]) + h) v.y = Math.max(y, f[i]) + h; return v; };
    const arc = (p, to, o, u) => { const a = _a.copy(p).sub(o), b = _b.copy(to).sub(o), la = a.length() || 1e-3, lb = b.length(); a.divideScalar(la); b.divideScalar(lb); _q.setFromUnitVectors(a, b); _r.identity().slerp(_q, u); p.copy(a).applyQuaternion(_r).multiplyScalar(lerp(la, lb, u)).add(o); }; // hands and feet swing round the shoulder or hip, never through it
    for (const n of ['hips', 'spine', 'chest', 'neck', 'head']) q[n].copy(B[n].quaternion); this.hp.copy(hp);
    _y0.setFromAxisAngle(Y, this.yaw); const gy = flat(0, 0), place = (x, h, z, o) => o.set(x * k, h * k + gy, z * k).applyQuaternion(_y0), hq = B.hips.quaternion; place(0, 0.51, 0, hp).lerp(this.hp, 1 - w); hp.y = Math.max(hp.y, flat(hp.x, hp.z) + 0.12); hq.copy(_y0).multiply(_r.setFromAxisAngle(X, 0.55)).slerp(q.hips, 1 - w); [['spine', 0.38], ['chest', 0.42], ['neck', -0.35], ['head', -0.35]].forEach(([n, a]) => B[n].quaternion.setFromAxisAngle(X, a).slerp(q[n], 1 - w));
    const cq = r.cq, cp = r.cp, wk = smooth(0, 0.5, u); _s.copy(hq).multiply(B.spine.quaternion); cq.copy(_s).multiply(B.chest.quaternion); cp.copy(B.spine.position).applyQuaternion(hq).add(hp).add(_b.copy(B.chest.position).applyQuaternion(_s));
    let up = 0; for (const n of ['shL', 'shR', 'neck', 'head']) { if (n === 'head') _b.copy(B.head.position).applyQuaternion(_t.copy(cq).multiply(B.neck.quaternion)).add(_c); else _b.copy(B[n].position).applyQuaternion(cq).add(cp); if (n === 'neck') _c.copy(_b); up = Math.max(up, flat(_b.x, _b.z) + 0.095 - _b.y); } up = this.lift += clamp(up - this.lift, -dt * 2.5, dt * 2.5); hp.y += up; cp.y += up; // chest and head stay off the floor on the way
    for (const l of [0, 1]) { const e = this.ends[l], h = this.ends[2 + l]; _qf.copy(_y0).multiply(_r.setFromAxisAngle(X, l ? 0.75 : 0)); if (l) place(-0.12, 0.15, -0.30, _pp); else place(0.11, r.A / k, 0.16, _pp); arc(e.p, _pp, _sl.copy((l ? B.thR : B.thL).position).applyQuaternion(hq).add(hp), wf); e.p.y += 0.07 * hump(wf); set(e.p, 0.055, l); e.q.slerp(_qf, wf); e.o.normalize().lerp(_n.set(0, 0.35, 1).applyQuaternion(_y0), wk); e.g = g;
      if (l) place(-0.30, 0.03, 0.30, _pp); else place(0.27, 0.04, 0.40, _pp); arc(h.p, _pp, _sl.copy((l ? B.shR : B.shL).position).applyQuaternion(cq).add(cp), wh); set(h.p, 0.03, 2 + l); h.o.normalize().lerp(_n.set(l ? -0.8 : 0.8, -0.1, -0.6).applyQuaternion(_y0), wk); }
  }
}
const _pp = V(), _p1 = V(), _p2 = V(), _v = V(), _oo = V(), _sl = V(), _qf = Qn(), _y0 = Qn();
// The board on its own: it shoots away, tumbles, and rolls off if it lands on its wheels
const EDGE = [[0.092, -RIDE, 0.23, 1], [-0.092, -RIDE, 0.23, 1], [0.092, -RIDE, -0.23, 1], [-0.092, -RIDE, -0.23, 1], [0.03, 0.05, BL], [-0.03, 0.05, BL], [0.03, 0.05, -BL], [-0.03, 0.05, -BL], [BW, 0.012, 0.27], [-BW, 0.012, 0.27], [BW, 0.012, -0.27], [-BW, 0.012, -0.27]], EASY = [16, 14.6, 150]; // EASY: how willingly it turns about its width, height and length
class Loose {
  constructor(r, kind, side, L, R, flat) {
    const b = r.boardG; b.updateWorldMatrix(true, false); this.x = V().setFromMatrixPosition(b.matrixWorld); this.q = Qn(); b.getWorldQuaternion(this.q); const v = r.lv, d = Math.abs(Math.sin(r.t * 57.3)), s = side || (d > 0.5 ? 1 : -1); this.v = V().copy(v); this.v.y = Math.max(0, v.y * 0.4) + 0.9 + d; const k = kind === 'trip' ? 0.35 : kind === 'slip' ? 1.15 : 0.85; this.v.x = v.x * k - R.x * s * (0.9 + d) + (kind === 'slip' ? L.x * 0.8 : 0); this.v.z = v.z * k - R.z * s * (0.9 + d) + (kind === 'slip' ? L.z * 0.8 : 0);
    this.w = V().set((d - 0.5) * 5, (d - 0.4) * 9 * s, s * (kind === 'slip' ? 2 : 7 + d * 5)).applyQuaternion(this.q); this.G = new Patch(flat); this.spin = r.wv || 0; r.dr = 0;
  }
  turn(a, o) { _qi.copy(this.q).invert(); o.copy(a).applyQuaternion(_qi); o.set(o.x * EASY[0], o.y * EASY[1], o.z * EASY[2]); return o.applyQuaternion(this.q); } // what a twist does to its spin
  hit(at, d, j) { this.v.addScaledVector(d, j); this.w.add(this.turn(_h.crossVectors(at, d).multiplyScalar(j), _g)); }
  give(at, d) { this.turn(_h.crossVectors(at, d), _g); return 1 + _f.crossVectors(_g, at).dot(d); }
  step(h, w) {
    const { x, v, q } = this, W = this.w, G = this.G; v.y -= CC.PH.g * h; if (w) { const s = v.length(); if (s > 1.5) { const k = h + 0.2 / s, r = w.ray(x.x, x.y + 0.03, x.z, v.x * k, v.y * k, v.z * k); if (r && r.T.g[1] < 0.5) { const g = r.T.g, d = v.x * g[0] + v.y * g[1] + v.z * g[2]; if (d < 0) { v.x -= g[0] * d * 1.45; v.y -= g[1] * d * 1.45; v.z -= g[2] * d * 1.45; W.multiplyScalar(0.7); W.y += d; } } } }
    x.addScaledVector(v, h); const a = W.length(); if (a > 25) W.multiplyScalar(25 / a); if (a > 1e-4) q.premultiply(_r.setFromAxisAngle(_a.copy(W).normalize(), Math.min(a, 25) * h)).normalize(); W.multiplyScalar(1 - 0.5 * h); if (w) G.find(w, x.x, x.y, x.z); if (!G.on) return;
    const n = _n.set(G.n[0], G.n[1], G.n[2]); let deep = 0; const upright = _a.set(0, 1, 0).applyQuaternion(q).dot(n) > 0.55; this.rolls = false;
    for (const e of EDGE) { const at = _b.set(e[0], e[1], e[2]).applyQuaternion(q), d = n.dot(at) + n.dot(x) - G.d; if (d > 0) continue; deep = Math.max(deep, -d); _c.crossVectors(W, at).add(v); const vn = _c.dot(n); if (vn > 0) continue; const j = -(1 + (vn < -1 ? 0.32 : 0)) * vn / this.give(at, n); this.hit(at, n, j); const wheel = e[3] && upright; if (wheel) this.rolls = true;
      _c.crossVectors(W, at).add(v); _c.addScaledVector(n, -_c.dot(n)); if (wheel) { _d.set(1, 0, 0).applyQuaternion(q); _d.addScaledVector(n, -_d.dot(n)).normalize(); const s = _c.dot(_d), m = Math.min(0.75 * j, Math.abs(s) / this.give(at, _d)); this.hit(at, _d, -Math.sign(s) * m); v.multiplyScalar(1 - 0.12 * h); } else { const s = _c.length(); if (s > 1e-5) { _d.copy(_c).divideScalar(s); this.hit(at, _d, -Math.min(0.38 * j, s / this.give(at, _d))); } } }
    if (deep > 0.002) x.addScaledVector(n, (deep - 0.002) * 0.4); if (deep && !this.rolls) W.multiplyScalar(1 - 3 * h);
  }
  dress(r) { r.boardG.position.copy(this.x).sub(r.g.position); r.boardG.quaternion.copy(this.q); r.bQ.copy(this.q); const u = r.board.userData, along = _a.set(0, 0, 1).applyQuaternion(this.q).dot(this.v); this.spin = this.rolls ? along : this.spin * 0.99; r.wa = ((r.wa || 0) + this.spin / 0.027 / 60) % TAU; for (const w of u.wheels || []) if (w) w.rotation.x = r.wa; if (u.deck) u.deck.rotation.z = 0; for (const t of u.trucks || []) t.rotation.y = 0; }
}
const _n = V(), _qi = Qn();
})();
