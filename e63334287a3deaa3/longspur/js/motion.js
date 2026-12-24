/*
 * Longspur: how people move on their own feet. Standing, walking, running, creeping, being hit and going down are real
 * captured moves from the site's MotionKit (../../motionkit/, sources in its CREDITS.md and in ../CREDITS.md), mixed by
 * its Actor. This file fits them to the people folk.js draws (people.js): bodies posed by 17 main joints with their
 * arms hanging down, plus toes and fingers, where MotionKit thinks in 22 joints with the arms out.
 *
 *   LS.motion.load()                       fetches the moves, while the loading screen is up
 *   new LS.motion.Mover(rig, kind, seed)   kind: a name in LS.motion.TEXT
 *     .follow(dt, x, y, z, heading, low, ground)   keep up with where the game has put this person; low 0..1 = crouched
 *     .put()                               write the pose to the rig's bones
 *     .hit(move, legsToo)                  flinch: 'hitChest' | 'hitHead' | 'stagger'
 *     .drop(forward, hard)                 go down and stay down: onto the face, or onto the back (hard: thrown)
 *     .snap(x, y, z, heading)              after being put somewhere (off a horse, a loaded save)
 *     .walk .run .sprint                   the speeds this character's own gaits cover the ground at, m/s
 *   LS.motion.limb(rig, 'arm' | 'leg', left, to, w, out, palm)   a hand or an ankle to a place in the world, over the pose
 *
 * The game still decides where everybody is (folk.js: travel, walls, slopes). A Mover is only told the velocity that
 * takes it from where it was to where the game now has it, which is what lets MotionKit keep a planted foot planted;
 * when a move carries the body itself (a stagger, a fall) the Mover hands that step back in .dx and .dz for the game
 * to make with its own collisions. Nobody captures riding or aiming a gun, so folk.js still poses those by hand.
 *
 * Every kind of person has a character of its own, written the way Motion Lab (ascoding11.com/motion-lab) reads and
 * writes it: Share, paste one of these, Load this text, move the sliders, and paste what Share gives back here.
 */
(function () {
'use strict';
const LS = window.LS, T = LS.T, MKit = window.MotionKit, { clamp, lerp } = LS;
const motion = LS.motion = { ready: false };

motion.TEXT = {
  // the player: a rider a long way from anywhere. Unhurried, weight low, shoulders quiet so the gun hand is free
  drifter: `character: Drifter
style: real 85
all moves: head=34 hipSway=40 bounce=42 armSwing=42 weight=58
standing: idle
walk: walkSure stride=74
run: jog stride=54
sprint: sprint
get hit: hitChest
knocked out: ko`,
  // a man of the town on his way somewhere, in no hurry about it
  townsman: `character: Townsman
style: real 80
all moves: armSwing=44 bounce=46
standing: idleBreathe
walk: walk
run: run
sprint: sprint stride=44
get hit: stagger
knocked out: ko`,
  // the heavier men: the rancher, the boss of the gang
  stout: `character: Stout man
style: real 80
all moves: weight=66 hipSway=58 armsOut=60
standing: idleBreathe
walk: walkHeavy stride=70
run: jog bounce=58
sprint: sprint stride=40
get hit: stagger
knocked out: ko`,
  // a woman in a long skirt: shorter steps, the arms close in
  townswoman: `character: Townswoman
style: real 80
all moves: stride=44 armSwing=42 lift=38
standing: idleF
walk: walkF
run: runF
sprint: sprint
get hit: stagger
knocked out: ko`,
  // the Sheriff and anyone else wearing a star: upright, sure of the street
  lawman: `character: Lawman
style: real 85
all moves: head=40 armSwing=42 bounce=44
standing: idle
walk: walkSure stride=62
run: run
sprint: sprint
get hit: hitChest
knocked out: ko`,
  // the same star over a long skirt: Sheriff Brandt. Shorter steps, the back just as straight
  lawwoman: `character: Sheriff
style: real 85
all moves: head=40 armSwing=40 lift=38 bounce=44
standing: idle
walk: walkF stride=47
run: runF stride=46
sprint: sprint stride=44
get hit: hitChest
knocked out: ko`,
  // the Kell gang: loose, low and ready
  outlaw: `character: Kell rider
style: real 80
all moves: hipSway=58 loose=10 head=40
standing: idleReady
walk: walkCool stride=70
run: run stride=56 lean=56
sprint: sprint
get hit: stagger
knocked out: ko`,
  // anyone keeping low: the player creeping, townsfolk taking cover
  low: `character: Keeping low
style: real 80
all moves: head=36
standing: idleCrouch low=45
walk: sneak stride=70 low=38
run: sneakRun low=26
sprint: sneakRun stride=58 low=26`
};

// ---------- fetching ----------
motion.KIT = {};
motion.dir = document.currentScript ? document.currentScript.src.replace(/js\/[^/]*$/, '') + '../motionkit/' : '../motionkit/';
let loading = null;
motion.load = function () {
  if (!MKit) return Promise.reject(new Error('MotionKit did not load'));
  if (!loading) { loading = MKit.load(motion.dir + 'clips/').then(() => MKit.loadAll()).then(() => { for (const k in motion.TEXT) motion.KIT[k] = MKit.character.read(motion.TEXT[k]).kit;
    const fall = (text, at) => ({ r: MKit.recipe.read(text), at: at || 0 });       // at: seconds of the move's own opening to skip
    FALLS.back = fall('ko speed=64'); FALLS.flat = fall('rugPull speed=58', 0.42); FALLS.thrown = fall('knockback'); FALLS.face = fall('facePlant speed=58', 0.9); motion.ready = true; }); }
  return loading;
};
motion.load().catch(() => {});      // start now, under the loading screen; folk.js waits for it and reports a failure

// ---------- a MotionKit body the size of one of the game's people ----------
// MotionKit's joints, each from its parent with the arms straight out. The rig has no upper chest or collar bones, so
// those sit where they do no harm: the upper chest on the chest, the collar a third of the way to the shoulder.
motion.body = function (rig) {
  const B = rig.B, J = MKit.B, s = rig.H / 1.75, R = MKit.REST.map((v) => [v[0] * s, v[1] * s, v[2] * s]), p = (b) => [b.position.x, b.position.y, b.position.z], len = (b) => b.position.length();
  R[J.hips] = [0, rig.hipY, 0]; R[J.spine] = p(B.spine); R[J.chest] = p(B.chest); R[J.upperChest] = [0, 0, 0]; R[J.neck] = p(B.neck); R[J.head] = p(B.head);
  const ankle = rig.hipY - rig.thigh - rig.shin;
  for (const S of ['L', 'R']) { const sg = S === 'L' ? 1 : -1, sh = p(B['sh' + S]);
    R[J['shoulder' + S]] = [sh[0] * 0.34, sh[1], sh[2]]; R[J['upperArm' + S]] = [sh[0] * 0.66, 0, 0]; R[J['foreArm' + S]] = [sg * len(B['el' + S]), 0, 0]; R[J['hand' + S]] = [sg * len(B['ha' + S]), 0, 0];
    R[J['thigh' + S]] = p(B['th' + S]); R[J['shin' + S]] = [0, -rig.thigh, 0]; R[J['foot' + S]] = [0, -rig.shin, 0]; R[J['toe' + S]] = B['to' + S] ? p(B['to' + S]) : [sg * 0.03 * s, 0.0012 - ankle, 0.125 * s]; }
  return MKit.body(R, { ankle });
};

// ---------- pose to bones ----------
// MotionKit turns are measured from arms straight out; the rig's arms hang. DL and DR are the quarter turns between.
const DL = new T.Quaternion(0, 0, Math.SQRT1_2, Math.SQRT1_2), DR = new T.Quaternion(0, 0, -Math.SQRT1_2, Math.SQRT1_2), DLi = DL.clone().invert(), DRi = DR.clone().invert(), QA = new T.Quaternion(), QB = new T.Quaternion();
function put(rig, pose) {
  const B = rig.B, q = pose.q, J = MKit.B, set = (o, j) => o.set(q[j * 4], q[j * 4 + 1], q[j * 4 + 2], q[j * 4 + 3]);
  B.hips.position.set(pose.p[0], pose.p[1], pose.p[2]); set(B.hips.quaternion, J.hips); set(B.spine.quaternion, J.spine); set(B.chest.quaternion, J.chest).multiply(set(QA, J.upperChest)); set(B.neck.quaternion, J.neck); set(B.head.quaternion, J.head);
  set(B.shL.quaternion, J.shoulderL).multiply(set(QA, J.upperArmL)).multiply(DL); B.elL.quaternion.copy(DLi).multiply(set(QA, J.foreArmL)).multiply(DL); B.haL.quaternion.copy(DLi).multiply(set(QA, J.handL)).multiply(DL);
  set(B.shR.quaternion, J.shoulderR).multiply(set(QA, J.upperArmR)).multiply(DR); B.elR.quaternion.copy(DRi).multiply(set(QA, J.foreArmR)).multiply(DR); B.haR.quaternion.copy(DRi).multiply(set(QA, J.handR)).multiply(DR);
  set(B.thL.quaternion, J.thighL); set(B.knL.quaternion, J.shinL); set(B.ftL.quaternion, J.footL); set(B.thR.quaternion, J.thighR); set(B.knR.quaternion, J.shinR); set(B.ftR.quaternion, J.footR);
  if (B.toL) { set(B.toL.quaternion, J.toeL); set(B.toR.quaternion, J.toeR); }      // a boot bends at the ball of the foot as it pushes off
}
motion.put = put;

// ---------- one person ----------
const NB = MKit ? MKit.BONES.length : 52, turn = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
const FALLS = {};       // filled in once the moves are in (motion.load)
class Mover {
  constructor(rig, kind, seed) {
    this.rig = rig; this.kind = motion.KIT[kind] ? kind : 'townsman'; this.body = motion.body(rig); this.act = this.make(motion.KIT[this.kind], seed); this.lowAct = null; this.low = 0; this.seed = seed || 1;
    this.pose = this.act.pose; this.mix = null; this.dx = 0; this.dz = 0; this.down = false; this.still = 0; this.busy = false; this.onStep = null;
    const S = this.act.speeds; this.walk = S.walk; this.run = S.run; this.sprint = S.sprint;
  }
  make(kit, seed) {
    const a = new MKit.Actor(this.body, kit), r = LS.rand((seed || 1) * 613 + 7); a.phase = r(); a.P.idle.t = r() * a.P.idle.TL.T; a.turnTime = 0.06;
    a.on = (e) => { if (e.type === 'step' && this.onStep && a === this.lead()) this.onStep(e.force); }; return a;
  }
  lead() { return this.low > 0.5 && this.lowAct ? this.lowAct : this.act; }
  snap(x, y, z, heading) { for (const a of [this.act, this.lowAct]) if (a) { a.pos[0] = x; a.pos[1] = y; a.pos[2] = z; a.yaw = heading; a.vel[0] = a.vel[1] = 0; a.want[0] = a.want[1] = 0; a.feet.L.on = a.feet.R.on = false; a.feet.L.ox = a.feet.L.oz = a.feet.R.ox = a.feet.R.oz = 0; } this.dx = this.dz = 0; }
  // one Actor a step on: told the velocity that brings it to (x, z), so its own bookkeeping of where the feet are stays true
  drive(a, dt, x, y, z, heading, ground, free) {
    let vx = (x - a.pos[0]) / dt, vz = (z - a.pos[2]) / dt; const v = Math.hypot(vx, vz);
    if (v > 16) { a.pos[0] = x; a.pos[2] = z; a.feet.L.on = a.feet.R.on = false; vx = vz = 0; } else if (v < 0.1) { a.pos[0] = x; a.pos[2] = z; vx = vz = 0; }
    if (free) vx = vz = 0;                                  // a move that carries the body: it goes where the move takes it
    a.vel[0] = vx; a.vel[1] = vz; a.want[0] = vx; a.want[1] = vz; a.aim = heading; a.ground = ground; a.pos[1] = ground ? y : 0; a.update(dt);
    if (!free) { a.pos[0] = x; a.pos[2] = z; }             // (the Actor never steps more than a twentieth of a second: someone far off, moved every third frame, is put where they are)
  }
  follow(dt, x, y, z, heading, low, ground) {
    if (dt <= 0) return; dt = Math.min(dt, 0.12); const act = this.act; low = this.down ? 0 : clamp(low || 0, 0, 1); this.low = low;
    if (this.down && this.still > 3.2) { this.dx = this.dz = 0; return; }                 // lying where they fell: nothing left to work out
    const sh = act.shot, full = !!(sh && !sh.upper) && (this.down || act.busy()); this.busy = full && !this.down;
    if (low < 0.995) { this.drive(act, dt, x, y, z, heading, ground, full); if (full) { this.dx = act.pos[0] - x; this.dz = act.pos[2] - z; } else this.dx = this.dz = 0; } else this.dx = this.dz = 0;
    if (this.down) this.still += dt;
    if (low > 0.005) { if (!this.lowAct) { this.lowAct = this.make(motion.KIT.low, this.seed + 3); this.lowAct.pos[0] = x; this.lowAct.pos[1] = y; this.lowAct.pos[2] = z; this.lowAct.yaw = act.yaw; } this.drive(this.lowAct, dt, x, y, z, heading, ground, false); if (low >= 0.995) act.yaw = this.lowAct.yaw; }
    if (low > 0.005 && low < 0.995) { const A = act.pose, Lo = this.lowAct.pose, M = this.mix || (this.mix = { q: new Float32Array(NB * 4), p: [0, 0, 0] }), k = low * low * (3 - 2 * low);
      for (let j = 0; j < 22; j++) { const b = j * 4; QA.set(A.q[b], A.q[b + 1], A.q[b + 2], A.q[b + 3]).slerp(QB.set(Lo.q[b], Lo.q[b + 1], Lo.q[b + 2], Lo.q[b + 3]), k); M.q[b] = QA.x; M.q[b + 1] = QA.y; M.q[b + 2] = QA.z; M.q[b + 3] = QA.w; }
      for (let i = 0; i < 3; i++) M.p[i] = lerp(A.p[i], Lo.p[i], k); this.pose = M; this.yaw = act.yaw + turn(this.lowAct.yaw - act.yaw) * k; }
    else { const a = low >= 0.995 ? this.lowAct : act; this.pose = a.pose; this.yaw = a.yaw; }
    this.y = ground ? this.lead().pos[1] : y;
  }
  put() { put(this.rig, this.pose); }
  // legsToo: the whole body takes it (someone standing); otherwise only the body above the hips, and the legs carry on
  hit(move, legsToo) {
    const a = this.act; if (this.down || !MKit.moves[move] || !MKit.moves[move].ready) return 0; const v0 = a.vel[0], v1 = a.vel[1];
    if (!legsToo) { a.vel[0] = 0; a.vel[1] = a.speeds.walk; } else a.vel[0] = a.vel[1] = 0;      // the Actor gives a mover only its top half
    const ok = a.act(move, { now: true }); a.vel[0] = v0; a.vel[1] = v1; return ok ? a.S.duration : 0;
  }
  // forward: onto the face (shot from behind); otherwise onto the back. hard: thrown off their feet. Each fall is a captured one;
  // two of them open with a long wind-up nobody shot has time for, so those start part of the way in
  drop(forward, hard) {
    const a = this.act; if (this.down) return; this.down = true; this.still = 0; this.low = 0; a.shot = null; a.sw = 0; a.queue = null; a.air = false; a.vel[0] = a.vel[1] = 0;
    const f = forward ? FALLS.face : hard ? FALLS.thrown : this.seed % 3 === 1 ? FALLS.flat : FALLS.back; a.kit.ko = f.r;
    if (!a.act('ko', { now: true })) { a.kit.ko = 'ko'; a.act('ko', { now: true }); return; }
    if (f.at) { const S = a.S; S.seek(S.TL.to(f.at)); a.shot.root = [S.pose.root[0], S.pose.root[2]]; }
  }
  up() { const a = this.act; this.down = false; this.still = 0; a.shot = null; a.sw = 0; a.queue = null; }
}
motion.Mover = Mover;

// ---------- a hand or an ankle to a place in the world, over whatever the pose is ----------
// Two bones and a hinge. kind 'arm': shoulder, elbow (bends forward), the hand follows the forearm. kind 'leg': thigh,
// knee (bends back). to: THREE.Vector3 in the world. w: how much, 0..1. out: how far the middle joint points away
// from the body (arm) or forward and out (leg). palm 0: `to` is where the wrist goes, not the middle of the palm.
const LT = new T.Vector3(), LA = new T.Vector3(), LB = new T.Vector3(), LC = new T.Vector3(), LM1 = new T.Matrix4(), LM2 = new T.Matrix4(), LIM = new T.Matrix4(), LQ = new T.Quaternion(), LQ2 = new T.Quaternion(), XA = new T.Vector3(1, 0, 0);
function basis(m, a, b) { a.normalize(); b.addScaledVector(a, -a.dot(b)); if (b.lengthSq() < 1e-8) b.set(0.3, 0.1, 1).addScaledVector(a, -a.dot(b)); b.normalize(); LC.crossVectors(a, b); return m.makeBasis(a, b, LC); }
motion.limb = function (rig, kind, left, to, w, out, palm) {
  const B = rig.B, arm = kind === 'arm', S = left ? 'L' : 'R', sg = left ? 1 : -1, up = B[(arm ? 'sh' : 'th') + S], mid = B[(arm ? 'el' : 'kn') + S], end = B[(arm ? 'ha' : 'ft') + S], par = arm ? B.chest : B.hips;
  w = w == null ? 1 : w; if (w <= 0.001) return 0; const l1 = mid.position.length(), l2 = end.position.length() + (arm && palm !== 0 ? 0.045 * rig.H : 0);
  par.updateWorldMatrix(true, false); LIM.copy(par.matrixWorld).invert(); LT.copy(to).applyMatrix4(LIM).sub(up.position);
  const far = LT.length(), d = clamp(far, Math.abs(l1 - l2) + 0.02, l1 + l2 - 0.004), e = Math.PI - Math.acos(clamp((l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2), -1, 1)), bend = arm ? -e : e;
  basis(LM1, LA.set(0, -l1 - l2 * Math.cos(e), (arm ? 1 : -1) * l2 * Math.sin(e)), arm ? LB.set(0, -1, 0) : LB.set(0, 0, 1));
  basis(LM2, LA.copy(LT), arm ? LB.set(sg * (out == null ? 0.5 : out), -0.75, -0.45) : LB.set(sg * (out == null ? 0.5 : out), 0.1, 1));
  LQ.setFromRotationMatrix(LM2.multiply(LM1.transpose())); LQ2.setFromAxisAngle(XA, bend);
  if (w >= 1) { up.quaternion.copy(LQ); mid.quaternion.copy(LQ2); } else { up.quaternion.slerp(LQ, w); mid.quaternion.slerp(LQ2, w); }
  return Math.max(0, far - l1 - l2);
};
})();
