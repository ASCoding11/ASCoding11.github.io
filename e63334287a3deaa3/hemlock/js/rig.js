/*
 * Starving Trials: bodies and animation. Characters are not model files: each frame Rig.solve() works out where every joint is
 * (hips, chest, head, shoulders, elbows, hands, knees, feet) from the character's state, with arms and legs placed by
 * two-bone IK. Each contender's body is one skinned mesh (body.js) bent to those joints; animals, packs and quivers are
 * drawn from instanced balls and tubes.
 *
 * The same joints are the hit boxes, and the weapon's position comes from the same maths that draws it, so a blade
 * only hurts what it is seen to pass through (see combat.js).
 *
 * A pose is a row of numbers (see the list under NP): where the weapon hand is and which way the blade points, how the
 * chest twists, leans and tips, where the other hand is (free, or on the weapon and how far along it), how the pelvis
 * turns and shifts, and where the feet want to stand. Hands are in "chest space": right, up, forward in metres from
 * the chest pivot. An attack is three poses: wound up (W), the middle of the cut (M) and the end (E); the whole body
 * follows a smooth arc through them during the swing.
 *
 * Feet are not slid about by the pose: each foot stays planted where it is until it is too far from where the pose
 * wants it, then takes a step there. So a lunge really steps, a turn on the spot shuffles round, a shove back is caught
 * with a step, and a stance is something the contender walks into.
 */
(function () {
  'use strict';
  const HK = window.HK, G = HK.Geo, clamp = HK.clamp, lerp = HK.lerp, smooth = HK.smooth, col = HK.col;
  const Rig = HK.Rig = {};
  const V = () => new THREE.Vector3();
  const D = Rig.DIM = { HIP: 0.985, SPINE: 0.31, SH_UP: 0.2, SH_W: 0.185, NECK: 0.27, HEAD: 0.125, UA: 0.285, FA: 0.265, TH: 0.445, SHIN: 0.44, HIPW: 0.095, ANKLE: 0.07 };
  const ARM = (D.UA + D.FA) * 0.985;
  // ---- what the numbers of a pose are
  const NP = Rig.NP = 23;
  const HR = 0, HU = 1, HF = 2,       // weapon hand: right, up, forward
    DR = 3, DU = 4, DF = 5,           // which way the blade points
    TW = 6, LN = 7, ED = 8,           // chest twist (+ to the left), forward lean, which way the edge faces (0 down the swing, +-1 sideways)
    LR = 9, LU = 10, LF = 11,         // the other hand when it is free
    LG = 12, GS = 13,                 // 1 = the other hand is on the weapon, GS metres along it from the weapon hand
    HY = 14, HZ = 15, HD = 16,        // pelvis: turned (+ to the left), shifted forward, dropped
    FL = 17, FR = 18, SW = 19,        // feet: how far forward the left and the right want to be, and how much wider apart
    RL = 20,                          // chest tipped sideways (+ to the right)
    EO = 21,                          // weapon arm's elbow: 0 down and back as usual, 1 out to the side at shoulder height (a hook)
    SHO = 22;                         // 1 = the weapon rests on the shoulder (that arm doesn't swing; see SHOULDER)
  // x (optional): l = [right, up, forward] the free hand; g = other hand on the weapon, that far along it;
  // hy, hz, hd = pelvis; f = [left foot forward, right foot forward, extra half width]; rl = tip; eo = elbow out;
  // sho = on the shoulder
  const P = (hr, hu, hf, dr, du, df, tw, ln, e, x) => {
    const p = new Float64Array(NP);
    p[HR] = hr; p[HU] = hu; p[HF] = hf; p[DR] = dr; p[DU] = du; p[DF] = df; p[TW] = tw || 0; p[LN] = ln || 0; p[ED] = e || 0;
    p[LR] = -0.235; p[LU] = -0.315; p[LF] = 0.06;
    if (x) {
      if (x.l) { p[LR] = x.l[0]; p[LU] = x.l[1]; p[LF] = x.l[2]; }
      if (x.g != null) { p[LG] = 1; p[GS] = x.g; }
      p[HY] = x.hy || 0; p[HZ] = x.hz || 0; p[HD] = x.hd || 0; p[RL] = x.rl || 0; p[EO] = x.eo || 0; p[SHO] = x.sho || 0;
      if (x.f) { p[FL] = x.f[0]; p[FR] = x.f[1]; p[SW] = x.f[2] || 0; }
    }
    return p;
  };
  // the same, with hands and blade given as the body stands (right, up, forward from the chest pivot, before the chest
  // leans and twists): easier for a thrust or a punch, which has to stay on its line and at its height while the
  // shoulders turn and the body leans in behind it
  const B = (hx, hu, hz, dx, du, dz, tw, ln, e, x) => {
    const c = Math.cos(tw || 0), s = Math.sin(tw || 0), cl = Math.cos(ln || 0), sl = Math.sin(ln || 0), y = x ? Object.assign({}, x) : null;
    const cv = (vx, vu, vz) => { const u = vu * cl + vz * sl, z = vz * cl - vu * sl; return [vx * c + z * s, u, -vx * s + z * c]; };
    if (y && y.l) y.l = cv(y.l[0], y.l[1], y.l[2]);
    const h = cv(hx, hu, hz), d = cv(dx, du, dz);
    return P(h[0], h[1], h[2], d[0], d[1], d[2], tw, ln, e, y);
  };
  // two stances: left foot leading (fists, axe, spear, bow) and right foot leading (sword, knife)
  const SL = [0.17, -0.15, 0.03], SR = [-0.15, 0.17, 0.03];

  // ---- standing about: the weapon hangs at the side
  // (a bow is held in the left hand, the bow hand, LEFTY: its poses here are written as if it were in the right, and
  // mirrored. Standing about it is upright at the side, its top leaning in a little, held by its grip with the hand a
  // little forward: archery starts from there, see Rig.solve)
  const LEFTY = { bow: 1 };
  const IDLE = {
    fist: P(0.235, -0.315, 0.075, 0, -0.3, 1), knife: P(0.245, -0.3, 0.08, 0.05, -0.2, 0.98), sword: P(0.25, -0.29, 0.07, 0.07, -0.52, 0.85),
    axe: P(0.25, -0.3, 0.06, 0.06, -0.55, 0.83), spear: P(0.26, -0.14, 0.1, -0.03, 0.97, 0.22), bow: P(0.24, -0.2, 0.15, -0.17, 0.985, 0), item: P(0.22, -0.2, 0.2, 0, 1, 0.1)
  };
  // ---- wary (someone close, or just been fighting): weapon up, feet set
  const READY = {
    fist: P(0.13, 0.14, 0.2, 0, 0.3, 1, -0.35, 0.15, 0, { l: [-0.1, 0.16, 0.33], f: SL, hy: -0.3, hz: -0.02, hd: 0.03 }),
    knife: P(0.14, 0.0, 0.34, -0.2, 0.55, 0.8, 0.25, 0.18, 0, { l: [-0.2, 0.06, 0.22], f: SR, hy: 0.3, hz: -0.02, hd: 0.04 }),
    sword: P(0.18, -0.08, 0.32, -0.22, 0.78, 0.58, 0.2, 0.13, 0, { l: [-0.24, -0.1, 0.1], f: SR, hy: 0.25, hz: -0.02, hd: 0.03 }),
    axe: P(0.04, 0.12, 0.18, 0.42, 0.8, -0.42, -0.3, 0.13, 0, { g: -0.28, f: SL, hy: -0.3, hz: -0.02, hd: 0.03 }),
    spear: B(0.2, -0.08, -0.12, 0, 0.1, 1, -0.6, 0.13, 0, { g: 0.46, f: SL, hy: -0.45, hz: -0.02, hd: 0.04 }),
    bow: P(0.2, -0.12, 0.2, -0.2, 0.9, 0.38, 0, 0.1, 0, { l: [-0.2, -0.12, 0.14], f: SL, hy: -0.2, hz: -0.02, hd: 0.02 }),
    item: P(0.2, -0.1, 0.22, 0, 1, 0.1, -0.3, 0.12, 0, { l: [-0.1, 0.16, 0.33], f: SL, hy: -0.3, hz: -0.02, hd: 0.02 })
  };
  const CARRY = Rig.CARRY = {   // sprinting: weapon held low and back in one hand
    knife: P(0.27, -0.3, 0.0, 0.1, -0.4, 0.9), sword: P(0.28, -0.3, -0.02, 0.15, -0.45, 0.88), axe: P(0.27, -0.28, 0.0, 0.1, 0.2, 0.97), spear: P(0.27, -0.24, 0.0, 0, 0.12, 1)
  };
  // ---- going about with an axe and nothing to fight: it rests on the shoulder, the haft over the top of it and rising
  // about 33 degrees behind, a little outward so the head is behind the shoulder rather than the head, its blade up, and
  // the hand in front of the shoulder holding the haft near its end (Rig.solve slides the axe up through the hand for
  // that: SHO_SLIDE); that arm doesn't swing with the stride, walking, running or sprinting. Not with a quiver on the
  // back (its arrows stand out over that shoulder), crouched, winded or just landing hard (see shoulders)
  const SHOULDER = Rig.SHOULDER = { axe: P(0.15, 0.1, 0.29, 0.1, 0.545, -0.832, 0, 0, 0, { sho: 1 }) }, SHO_SLIDE = 0.2;
  const shoulders = c => !(c.arrowsN > 0) && c.crouchK < 0.5 && (c.windK || 0) < 0.3 && (c.hardDip || 0) < 0.2 && c.swimK < 0.3 && c.climbK < 0.3 && c.lieK < 0.3;
  // ---- guards: the ordinary one, one held high against a blow coming down, and for the weapons one each side, against
  // a cut from the right (r) and from the left (l): the weapon upright on that side and leaning a little into the cut,
  // the chest turned to meet it (fists and a bow just shift across toward the cut: see guardPose). The hands are kept
  // out of the way of the blow: a cut comes in at about shoulder height and an overhead a little left of the middle, so
  // a sword or axe is held below a cut with the blade or haft standing up into it, the spear with its hands above and
  // below, and up high the hands are either side of the line a blow comes down. The axe's lower hand is at the knob on
  // the end of the haft (0.27 below the other; past -0.3 it would be holding air), or up by the head for the high one.
  const GUARD = {
    fist: { mid: P(0.11, 0.2, 0.24, 0, 1, 0.2, -0.12, 0.18, 0, { l: [-0.11, 0.2, 0.26], f: SL, hy: -0.25, hz: -0.03, hd: 0.05 }),
      high: P(0.07, 0.37, 0.22, 0, 1, 0.2, -0.1, 0.13, 0, { l: [-0.07, 0.37, 0.24], f: SL, hy: -0.25, hz: -0.03, hd: 0.07 }) },
    knife: { mid: P(0.1, 0.06, 0.36, -0.55, 0.8, 0.2, 0.15, 0.17, 0, { l: [-0.12, 0.14, 0.3], f: SR, hy: 0.25, hz: -0.03, hd: 0.05 }),
      high: P(0.08, 0.31, 0.3, -0.9, 0.35, 0.2, 0.1, 0.12, 0, { l: [-0.1, 0.3, 0.28], f: SR, hy: 0.25, hz: -0.03, hd: 0.07 }),
      r: B(0.21, 0.02, 0.32, 0.25, 0.9, 0.3, -0.15, 0.15, 0, { l: [-0.12, 0.12, 0.28], f: SR, hy: 0.15, hz: -0.03, hd: 0.05 }),
      l: B(-0.08, 0.04, 0.34, -0.45, 0.85, 0.3, 0.3, 0.15, 0, { l: [-0.26, 0.1, 0.22], f: SR, hy: 0.3, hz: -0.03, hd: 0.05 }) },
    sword: { mid: P(0.1, -0.04, 0.38, -0.5, 0.82, 0.26, 0, 0.15, 0, { g: -0.11, f: SR, hy: 0.2, hz: -0.03, hd: 0.05 }),
      high: P(0.1, 0.33, 0.3, -0.92, 0.3, 0.2, 0, 0.1, 0, { g: -0.11, f: SR, hy: 0.2, hz: -0.03, hd: 0.07 }),
      r: B(0.24, -0.06, 0.3, 0.2, 0.95, 0.22, -0.25, 0.12, 0, { g: -0.11, f: SR, hy: 0.05, hz: -0.03, hd: 0.06 }),
      l: B(-0.12, -0.06, 0.34, -0.25, 0.95, 0.2, 0.3, 0.12, 0, { g: -0.11, f: SR, hy: 0.3, hz: -0.03, hd: 0.06 }) },
    axe: { mid: P(0.2, 0.18, 0.34, 0.6, 0.7, 0.2, -0.1, 0.15, 0, { g: -0.27, f: SL, hy: -0.25, hz: -0.03, hd: 0.05 }),
      high: P(0.2, 0.4, 0.26, -1, 0.1, 0.05, -0.05, 0.1, 0, { g: 0.42, f: SL, hy: -0.25, hz: -0.03, hd: 0.07 }),
      r: B(0.24, -0.04, 0.3, 0.18, 0.95, 0.22, -0.2, 0.12, 0, { g: -0.27, f: SL, hy: -0.3, hz: -0.03, hd: 0.06 }),
      l: B(-0.08, -0.02, 0.32, -0.22, 0.95, 0.2, 0.3, 0.12, 0, { g: -0.27, f: SL, hy: -0.05, hz: -0.03, hd: 0.06 }) },
    spear: { mid: P(0.24, -0.12, 0.26, -0.72, 0.66, 0.2, 0, 0.15, 0, { g: 0.5, f: SL, hy: -0.25, hz: -0.03, hd: 0.05 }),
      high: P(0.3, 0.38, 0.28, -1, 0.08, 0.06, 0, 0.1, 0, { g: 0.6, f: SL, hy: -0.25, hz: -0.03, hd: 0.07 }),
      r: B(0.24, -0.12, 0.31, 0.06, 0.97, 0.14, -0.2, 0.12, 0, { g: 0.62, f: SL, hy: -0.35, hz: -0.03, hd: 0.06 }),
      l: B(0.02, -0.12, 0.3, -0.4, 0.9, 0.15, 0.25, 0.12, 0, { g: 0.62, f: SL, hy: -0.1, hz: -0.03, hd: 0.06 }) },
    bow: { mid: P(0.16, 0.05, 0.36, -0.3, 0.9, 0.2, 0, 0.15, 0, { l: [-0.12, 0.1, 0.3], f: SL, hy: -0.2, hz: -0.03, hd: 0.04 }),
      high: P(0.2, 0.31, 0.3, -0.9, 0.3, 0.15, 0, 0.1, 0, { l: [-0.14, 0.32, 0.28], f: SL, hy: -0.2, hz: -0.03, hd: 0.06 }) }
  };
  GUARD.item = GUARD.fist;
  const STAGGER = P(0.32, -0.3, 0.06, 0.55, -0.5, 0.67, -0.35, 0.3, 0, { l: [-0.32, -0.2, 0.12], f: [-0.08, -0.16, 0.07], hz: -0.08, hd: 0.09 });
  const EAT = P(0.04, 0.3, 0.17, 0, 0.9, 0.3, 0, 0.05);
  // winding a bandage round the other arm above the elbow (the shoulders turned a little toward it)
  const WRAP = P(-0.18, 0.06, 0.06, 0, 1, 0.2, 0.14, 0.1);
  // picking something up: down in a crouch with a hand to where it lay (pickAt, eased in and out with pickK). With
  // empty hands the hand on its side reaches, the other braced on its knee (but the right, if it is to end up in the
  // right hand: a weapon picked up comes up in it, lying along the ground as it is taken); with something already in
  // the right hand, that is held up out of the way and the left hand reaches. How far down and over they go, and
  // which way they turn, is fitted to where it lies (pickReach)
  const PICK = P(0.16, -0.78, 0.42, 0.3, 0.81, 0.58, 0.12, 0.95, 0, { l: [-0.14, -0.1, 0.3], hd: 0.42, hz: -0.05, rl: 0.16, f: [0.12, -0.1, 0.04] });
  const PICK_L = Float64Array.from(PICK); mirrorPose(PICK_L);
  const PICK_GRAB = 0.14;      // (when the hand gets there and takes it)
  // (held up and a little forward, not straight up, so it is lowered tip first in front on the way back to the stance
  // instead of swinging out round the side: straight up is nearly the opposite of where it hangs)
  const PICK_A = P(0.26, 0.02, 0.1, 0.12, 0.97, -0.21, -0.12, 0.85, 0, { l: [-0.16, -0.78, 0.42], hd: 0.36, hz: -0.05, rl: -0.16, f: [0.1, -0.12, 0.04] });
  // (the wrist goes this far above what it takes, the fingers closing round it from there, and the shoulder is brought
  // this near to that: a little short of the straight arm)
  const PICK_UP = 0.085, PICK_ARM = (D.UA + D.FA) * 0.91;
  // Fitting a pickup to where the thing lies (lr to the right of their feet, lf ahead of them, ly above them): the
  // reaching shoulder (s: 1 the right, -1 the left) is brought where that arm gets to it, by the shallowest bend that
  // does it if a crouch and a long reach can (searched over the lean, how far the hips drop and how far forward they
  // go, the chest turned toward it and bent to the reaching side, as Rig.solve builds the chest); something well out of
  // reach is taken at the end of the longest reach. Worked out once, as the pickup starts (crouch: how far they were
  // crouching, which bends them too).
  function pickReach(base, s, lr, lf, ly, crouch, out) {
    out.set(base);
    const ty = ly + PICK_UP, tw = clamp(Math.atan2(s * 0.12 - lr, Math.max(0.25, lf)) * 0.7, -0.6, 0.6), rl = s * clamp(0.1 + 0.3 * s * lr, 0.04, 0.3);
    const ctw = Math.cos(tw), stw = Math.sin(tw), crl = Math.cos(rl), srl = Math.sin(rl), L = D.SPINE + D.SH_UP, W = s * D.SH_W;
    let best = 1e9, bl = base[LN], bh = base[HD], bz = base[HZ];
    for (let ln = 0.1; ln <= 1.36 - 0.3 * crouch; ln += 0.06) {
      const l = ln + 0.3 * crouch, cl = Math.cos(l), sl = Math.sin(l);
      // the chest's up and right (x to the right, y up, z ahead): leaned, turned, then tipped sideways
      const ux = ctw * srl, uy = cl * crl - sl * stw * srl, uz = sl * crl + cl * stw * srl;
      const rx = ctw * crl, ry = -sl * stw * crl - cl * srl, rz = cl * stw * crl - sl * srl;
      const ox = ux * L + rx * W, oy = uy * L + ry * W, oz = uz * L + rz * W;
      for (let hd = 0; hd <= 0.58 - 0.3 * crouch; hd += 0.035) {
        const dx = lr - ox, dy = ty - (D.HIP - 0.3 * crouch - hd + oy);
        for (let hz = -0.12; hz <= 0.26; hz += 0.038) {
          const dz = lf - hz - oz, d = Math.sqrt(dx * dx + dy * dy + dz * dz);
          const cost = 12 * Math.max(0, d - PICK_ARM) + 0.3 * ln * ln + 0.8 * hd * hd + hz * hz + 3 * Math.max(0, -dz - 0.05);
          if (cost < best) { best = cost; bl = ln; bh = hd; bz = hz; }
        }
      }
    }
    // (what the right hand holds upright, or a weapon being taken lying along the ground, keeps its angle however far
    // the chest leans)
    const dl = bl - base[LN], cd = Math.cos(dl), sd = Math.sin(dl), du = base[DU], df = base[DF];
    out[DU] = du * cd + df * sd; out[DF] = df * cd - du * sd;
    out[LN] = bl; out[HD] = bh; out[HZ] = bz; out[TW] = tw; out[RL] = rl;
    return out;
  }
  Rig.pickReach = pickReach;
  // ---- the cuts. mir = thrown with the left hand (written as if right-handed, then mirrored)
  const CLIPS = Rig.CLIPS = {
    // sword: one hand for the quick cuts, both for the overhead
    slashR: { W: P(0.44, 0.24, -0.12, 0.7, 0.5, -0.5, -0.62, -0.03, 1, { l: [-0.2, 0.06, 0.34], f: SR, hy: -0.2, hz: -0.05, hd: 0.04, rl: -0.06 }),
      M: P(0.22, 0.12, 0.52, 0.1, 0.12, 0.99, 0, 0.04, 1, { l: [-0.28, -0.04, 0.16], f: SR, hy: 0.25, hz: 0.05, hd: 0.07 }),
      E: P(-0.26, 0, 0.34, -0.92, -0.08, 0.38, 0.62, 0.1, 1, { l: [-0.34, -0.12, -0.08], f: SR, hy: 0.6, hz: 0.1, hd: 0.08, rl: 0.08 }) },
    slashL: { W: P(-0.22, 0.22, 0.16, -0.8, 0.52, -0.28, 0.55, 0, -1, { l: [-0.22, -0.16, 0.1], f: SR, hy: 0.55, hz: -0.03, hd: 0.05, rl: 0.06 }),
      M: P(0.18, 0.12, 0.52, 0, 0.1, 1, 0, 0.04, -1, { l: [-0.3, -0.1, 0.0], f: SR, hy: 0.15, hz: 0.05, hd: 0.07 }),
      E: P(0.5, -0.02, 0.18, 0.93, -0.06, 0.34, -0.55, 0.08, -1, { l: [-0.36, 0.0, -0.14], f: SR, hy: -0.25, hz: 0.09, hd: 0.07, rl: -0.08 }) },
    over: { W: P(0.25, 0.56, 0.08, 0.08, 0.8, -0.6, -0.15, -0.12, 0, { g: -0.11, f: SR, hz: -0.04, hd: -0.02 }),
      M: P(0.15, 0.34, 0.44, 0, 0.62, 0.78, 0, 0.1, 0, { g: -0.11, f: SR, hz: 0.06, hd: 0.06 }),
      E: P(0.07, -0.2, 0.44, 0, -0.42, 0.9, 0.1, 0.3, 0, { g: -0.11, f: [-0.42, 0.2, 0.04], hz: 0.08, hd: 0.1 }) },
    thrust: { W: B(0.27, 0.0, -0.08, -0.14, 0.05, 1, -0.45, 0.02, 0, { l: [-0.02, 0.12, 0.38], f: SR, hy: -0.3, hz: -0.07, hd: 0.07 }),
      M: B(0.18, 0.05, 0.25, -0.08, 0.03, 1, 0, 0.12, 0, { l: [-0.18, 0.06, 0.16], f: SR, hy: 0.1, hz: 0.04, hd: 0.1 }),
      E: B(0.06, 0.1, 0.57, -0.03, 0, 1, 0.35, 0.2, 0, { l: [-0.3, 0.02, -0.1], f: [-0.45, 0.2, 0.03], hy: 0.4, hz: 0.08, hd: 0.06 }) },
    // axe: both hands, the lower one sliding up the haft as the head comes round
    diagR: { W: P(0.4, 0.46, -0.1, 0.55, 0.7, -0.45, -0.6, -0.05, 1, { g: -0.28, f: SL, hy: -0.45, hz: -0.07, hd: 0.03, rl: -0.08 }),
      M: P(0.2, 0.22, 0.5, 0.05, 0.35, 0.94, 0, 0.08, 1, { g: -0.24, f: SL, hy: 0.1, hz: 0.05, hd: 0.09 }),
      E: P(-0.22, -0.18, 0.36, -0.75, -0.45, 0.48, 0.6, 0.22, 1, { g: -0.16, f: SL, hy: 0.55, hz: 0.12, hd: 0.14, rl: 0.1 }) },
    diagL: { W: P(-0.2, 0.44, 0.14, -0.7, 0.66, -0.25, 0.55, -0.03, -1, { g: -0.28, f: SL, hy: 0.4, hz: -0.05, hd: 0.03, rl: 0.08 }),
      M: P(0.16, 0.22, 0.5, 0, 0.3, 0.95, 0, 0.08, -1, { g: -0.22, f: SL, hy: -0.05, hz: 0.05, hd: 0.09 }),
      E: P(0.32, -0.17, 0.26, 0.8, -0.42, 0.42, -0.7, 0.2, -1, { g: -0.16, f: SL, hy: -0.5, hz: 0.1, hd: 0.13, rl: -0.1 }) },
    chop: { W: P(0.1, 0.66, 0.16, 0.0, 0.75, -0.66, -0.1, -0.22, 0, { g: -0.28, f: [0.14, -0.12, 0.07], hz: -0.06, hd: -0.03 }),
      M: P(0.1, 0.46, 0.4, 0, 0.879, 0.476, 0, 0.05, 0, { g: -0.24, f: [0.14, -0.12, 0.07], hz: 0.04, hd: 0.04 }),
      E: P(0.04, -0.12, 0.42, 0, -0.6, 0.8, 0.05, 0.4, 0, { g: -0.16, f: [0.2, -0.4, 0.07], hz: 0.08, hd: 0.14 }) },
    // knife: quick, close, the empty hand out in front
    kslashR: { W: P(0.36, 0.18, 0.0, 0.6, 0.45, -0.3, -0.4, 0, 1, { l: [-0.16, 0.1, 0.34], f: SR, hy: -0.1, hd: 0.06 }),
      M: P(0.2, 0.1, 0.5, 0, 0.15, 1, 0, 0.05, 1, { l: [-0.22, 0.04, 0.2], f: SR, hy: 0.25, hz: 0.04, hd: 0.08 }),
      E: P(-0.18, 0.02, 0.38, -0.85, 0, 0.5, 0.42, 0.08, 1, { l: [-0.26, 0.0, 0.06], f: SR, hy: 0.5, hz: 0.07, hd: 0.08 }) },
    kslashL: { W: P(-0.16, 0.18, 0.2, -0.7, 0.45, -0.1, 0.4, 0, -1, { l: [-0.22, -0.04, 0.12], f: SR, hy: 0.5, hd: 0.06 }),
      M: P(0.16, 0.1, 0.5, 0, 0.15, 1, 0, 0.05, -1, { l: [-0.28, 0.0, 0.1], f: SR, hy: 0.2, hz: 0.04, hd: 0.08 }),
      E: P(0.42, 0.0, 0.24, 0.88, 0, 0.45, -0.42, 0.08, -1, { l: [-0.3, 0.06, 0.08], f: SR, hy: -0.15, hz: 0.07, hd: 0.08 }) },
    stab: { W: B(0.24, 0.0, -0.04, -0.1, 0.06, 1, -0.4, 0.04, 0, { l: [-0.02, 0.12, 0.36], f: SR, hy: -0.2, hz: -0.05, hd: 0.07 }),
      M: B(0.16, 0.05, 0.26, -0.06, 0.03, 1, 0, 0.1, 0, { l: [-0.14, 0.08, 0.2], f: SR, hy: 0.15, hz: 0.04, hd: 0.09 }),
      E: B(0.05, 0.1, 0.58, -0.02, 0, 1, 0.4, 0.17, 0, { l: [-0.26, 0.02, 0.0], f: [-0.42, 0.2, 0.03], hy: 0.4, hz: 0.07, hd: 0.05 }) },
    shank: { W: P(0.26, 0.38, -0.08, 0.1, 0.7, -0.7, -0.4, -0.08, 0, { l: [-0.14, 0.12, 0.38], f: SR, hy: -0.25, hz: -0.06, hd: 0.02 }),
      M: P(0.2, 0.32, 0.34, 0, 0.55, 0.83, 0, 0.1, 0, { l: [-0.22, 0.04, 0.16], f: SR, hy: 0.15, hz: 0.05, hd: 0.08 }),
      E: P(0.1, -0.08, 0.5, 0, -0.5, 0.87, 0.3, 0.32, 0, { l: [-0.28, -0.04, -0.06], f: [-0.42, 0.2, 0.03], hy: 0.4, hz: 0.08, hd: 0.1 }) },
    // spear: the back hand drives the shaft through the front one, the chest stays side-on. The back hand holds the spear
    // 0.75 m up from its butt, so it is out at the right side (for the high jab, beside the head), the shaft angled in so
    // the point comes to the middle in front, where it always went: held in the middle, the shaft behind that hand went
    // through the body and out of the back
    jab: { W: B(0.2, -0.03, -0.3, -0.04, 0.037, 1, -0.6, -0.02, 0, { g: 0.56, f: SL, hy: -0.5, hz: -0.06, hd: 0.05 }),
      M: B(0.19, 0.0, 0.065, -0.079, 0.026, 1, -0.5, 0.08, 0, { g: 0.34, f: SL, hy: -0.3, hz: 0.03, hd: 0.07 }),
      E: B(0.16, 0.05, 0.39, -0.106, 0.003, 1, -0.4, 0.2, 0, { g: 0.12, f: [0.2, -0.33, 0.03], hy: -0.1, hz: 0.07, hd: 0.05 }) },
    jabH: { W: B(0.2, 0.32, -0.22, -0.05, -0.05, 1, -0.6, -0.04, 0, { g: 0.5, f: SL, hy: -0.5, hz: -0.06, hd: 0.03 }),
      M: B(0.2, 0.33, 0.085, -0.066, -0.067, 1, -0.5, 0.08, 0, { g: 0.32, f: SL, hy: -0.3, hz: 0.03, hd: 0.06 }),
      E: B(0.18, 0.32, 0.39, -0.119, -0.084, 1, -0.4, 0.22, 0, { g: 0.12, f: [0.2, -0.33, 0.03], hy: -0.1, hz: 0.07, hd: 0.05 }) },
    lunge: { W: B(0.21, -0.05, -0.34, -0.033, 0.047, 1, -0.7, -0.06, 0, { g: 0.58, f: SL, hy: -0.55, hz: -0.1, hd: 0.08 }),
      M: B(0.2, 0.0, 0.045, -0.079, 0.05, 1, -0.55, 0.14, 0, { g: 0.34, f: SL, hy: -0.3, hz: 0.06, hd: 0.12 }),
      E: B(0.17, 0.04, 0.41, -0.113, 0.06, 1, -0.4, 0.34, 0, { g: 0.12, f: [0.24, -0.5, 0.03], hy: -0.05, hz: 0.12, hd: 0.08 }) },
    // fists: a jab with the leading hand, a straight right behind it, a hook, and a big swing
    jabL: { mir: 1, W: B(0.11, 0.17, 0.26, 0, 0.3, 1, 0.3, 0.12, 0, { l: [-0.17, 0.15, 0.14], f: SR, hy: 0.3, hd: 0.05 }),
      M: B(0.05, 0.18, 0.46, 0, 0.3, 1, 0.45, 0.19, 0, { l: [-0.17, 0.15, 0.14], f: SR, hy: 0.35, hz: 0.04, hd: 0.05, rl: -0.03 }),
      E: B(0.0, 0.19, 0.62, 0, 0.3, 1, 0.6, 0.25, 0, { l: [-0.16, 0.15, 0.14], f: SR, hy: 0.4, hz: 0.08, hd: 0.07, rl: -0.06 }) },
    cross: { W: B(0.2, 0.15, 0.06, 0, 0.3, 1, -0.55, 0.08, 0, { l: [0.0, 0.17, 0.34], f: SL, hy: -0.4, hz: -0.03, hd: 0.05 }),
      M: B(0.1, 0.17, 0.36, 0, 0.3, 1, 0.05, 0.16, 0, { l: [-0.1, 0.16, 0.26], f: SL, hy: 0.05, hz: 0.05, hd: 0.07 }),
      E: B(0.0, 0.19, 0.63, 0, 0.3, 1, 0.6, 0.26, 0, { l: [-0.15, 0.15, 0.17], f: [0.17, -0.3, 0.03], hy: 0.45, hz: 0.1, hd: 0.07, rl: -0.05 }) },
    hookL: { mir: 1, W: P(0.36, 0.17, 0.1, 0.5, 0.2, 0.6, -0.35, 0.04, 1, { l: [-0.13, 0.15, 0.2], f: SR, hy: -0.1, hd: 0.07, rl: -0.06, eo: 0.6 }),
      M: P(0.21, 0.19, 0.4, -0.3, 0.1, 0.9, 0.15, 0.08, 1, { l: [-0.13, 0.15, 0.19], f: SR, hy: 0.3, hz: 0.04, hd: 0.08, eo: 1 }),
      E: P(-0.05, 0.18, 0.37, -0.9, 0.05, 0.3, 0.62, 0.14, 1, { l: [-0.14, 0.14, 0.18], f: SR, hy: 0.6, hz: 0.07, hd: 0.08, rl: 0.08, eo: 1 }) },
    hay: { W: P(0.44, 0.2, -0.14, 0.6, 0.3, 0.3, -0.7, -0.05, 1, { l: [-0.14, 0.16, 0.36], f: SL, hy: -0.5, hz: -0.08, hd: 0.03, rl: -0.12, eo: 0.5 }),
      M: P(0.28, 0.2, 0.46, -0.3, 0.1, 0.9, 0, 0.08, 1, { l: [-0.16, 0.14, 0.24], f: SL, hy: 0.1, hz: 0.05, hd: 0.08, eo: 1 }),
      E: P(-0.18, 0.1, 0.42, -0.9, 0, 0.3, 0.62, 0.18, 1, { l: [-0.2, 0.1, 0.14], f: [-0.16, 0.16, 0.05], hy: 0.6, hz: 0.1, hd: 0.08, rl: 0.14, eo: 0.7 }) },
    // the bow as a club
    bash: { W: P(0.34, 0.2, 0.0, 0.4, 0.7, -0.3, -0.4, 0, 1, { l: [-0.16, 0.08, 0.32], f: SL, hy: -0.35, hz: -0.04, hd: 0.04 }),
      M: P(0.2, 0.12, 0.48, 0, 0.4, 0.9, 0, 0.05, 1, { l: [-0.24, 0.0, 0.14], f: SL, hy: 0.05, hz: 0.04, hd: 0.07 }),
      E: P(-0.1, 0.02, 0.4, -0.6, 0.2, 0.6, 0.4, 0.1, 1, { l: [-0.3, -0.06, -0.04], f: SL, hy: 0.4, hz: 0.08, hd: 0.07 }) },
    throw: { W: P(0.3, 0.44, -0.24, 0.15, 0.55, -0.8, -0.62, -0.1, 0, { l: [-0.14, 0.14, 0.42], f: SL, hy: -0.5, hz: -0.09, hd: 0.03, rl: -0.08 }),
      M: P(0.24, 0.42, 0.2, 0, 0.5, 0.86, 0, 0.1, 0, { l: [-0.24, 0.02, 0.18], f: SL, hy: 0.1, hz: 0.05, hd: 0.06 }),
      E: P(0.12, 0.2, 0.58, 0, -0.1, 1, 0.5, 0.26, 0, { l: [-0.3, -0.1, -0.12], f: [0.22, -0.24, 0.04], hy: 0.5, hz: 0.1, hd: 0.06, rl: 0.06 }) },
    // a spear is thrown like a javelin: drawn back level at head height, the arm all but straight behind, the point by
    // the ear and the other arm out at the mark, the body turned side-on and leaning back with the weight on the back
    // foot; then hurled over the shoulder, the elbow high, the hips and shoulders turning through and the chest coming
    // down over the front foot as the other arm pulls in. (Given as the body stands, so the shaft keeps to the line of
    // the throw however far the shoulders turn; it leaves the hand just past the middle pose, already pointing the way
    // it flies)
    throwS: { W: B(0.37, 0.3, -0.53, -0.05, 0.12, 0.99, -0.8, -0.14, 0, { l: [-0.07, 0.25, 0.6], f: [0.3, -0.24, 0.05], hy: -0.65, hz: -0.11, hd: 0.06, rl: 0.12 }),
      M: B(0.2, 0.52, 0.18, -0.03, 0.2, 0.98, -0.15, 0.1, 0, { l: [-0.2, 0.08, 0.3], f: [0.3, -0.24, 0.05], hy: -0.05, hz: 0.04, hd: 0.06, rl: -0.08, eo: 0.8 }),
      E: B(0.06, 0.06, 0.56, -0.02, -0.15, 0.99, 0.45, 0.32, 0, { l: [-0.3, -0.2, -0.04], f: [0.3, -0.26, 0.05], hy: 0.45, hz: 0.13, hd: 0.09, rl: -0.04, eo: 0.2 }) }
  };
  // which cuts each kind of weapon makes: a light chain (press again to follow up) and a heavy one (hold)
  Rig.ATTACKS = {
    fist: { light: ['jabL', 'cross', 'hookL'], heavy: 'hay' }, knife: { light: ['kslashR', 'kslashL', 'stab'], heavy: 'shank' },
    sword: { light: ['slashR', 'slashL', 'thrust'], heavy: 'over' }, axe: { light: ['diagR', 'diagL'], heavy: 'chop' },
    spear: { light: ['jab', 'jabH'], heavy: 'lunge' }, bow: { light: ['bash'], heavy: 'bash' }, item: { light: ['jabL', 'hookL'], heavy: 'hookL' }
  };
  // damage multiplier, how far the blow carries the body forward (metres, over the cut), and where it comes from as its
  // target sees it arrive: r / l = from the attacker's right / left, o = from overhead, c = straight in
  Rig.CLIP_INFO = {
    slashR: { dm: 1, adv: 0.12, from: 'r' }, slashL: { dm: 1, adv: 0.1, from: 'l' }, over: { dm: 1.15, adv: 0.25, from: 'o' }, thrust: { dm: 0.95, adv: 0.34, from: 'c' },
    diagR: { dm: 1, adv: 0.14, from: 'r' }, diagL: { dm: 1, adv: 0.1, from: 'l' }, chop: { dm: 1.15, adv: 0.24, from: 'o' },
    kslashR: { dm: 1, adv: 0.1, from: 'r' }, kslashL: { dm: 1, adv: 0.08, from: 'l' }, stab: { dm: 1.3, adv: 0.3, from: 'c' }, shank: { dm: 1.3, adv: 0.3, from: 'o' },
    jab: { dm: 1, adv: 0.2, from: 'c' }, jabH: { dm: 1, adv: 0.2, from: 'c' }, lunge: { dm: 1.4, adv: 0.55, from: 'c' },
    jabL: { dm: 0.9, adv: 0.1, from: 'c', snap: 3 }, cross: { dm: 1.15, adv: 0.17, from: 'c', snap: 3 }, hookL: { dm: 1.3, adv: 0.12, from: 'l', snap: 2 }, hay: { dm: 1.9, adv: 0.3, from: 'r', snap: 2 },
    bash: { dm: 1, adv: 0.1, from: 'r' }, throw: { dm: 0, adv: 0.12 }, throwS: { dm: 0, adv: 0.16 }
  };
  // where along each weapon a second hand can hold it (metres from the weapon hand)
  const GRIP = { sword: [-0.13, -0.09], axe: [-0.28, -0.1], spear: [-0.4, 0.9] };
  // how much the weapon arm swings when walking
  const SWING = { fist: 1, item: 0.5, knife: 0.8, sword: 0.5, axe: 0.5, spear: 0.3, bow: 0.6 };
  const FIGHT = { attack: 1, guard: 1, recoil: 1, flinch: 1, stagger: 1, draw: 1, throw: 1, loose: 1 };
  const HOSTILE = { wolf: 1, boar: 1, hound: 1 };

  Rig.clsOf = item => item ? (HK.ITEMS[item].cls || 'item') : 'fist';
  Rig.defOf = item => item && HK.ITEMS[item].cls ? HK.ITEMS[item] : HK.FIST;

  const foot = () => ({ x: 0, z: 0, yaw: 0, k: -1, fx: 0, fz: 0, fyaw: 0, dur: 0.2, h: 0.08, lift: 0, ok: false, dx: 0, dz: 0, dyaw: 0, err: 0, l0: 0, gm: 0, gx: 0, gz: 0, ox: 0, oz: 0, gv: 0, gt: 0, gu: 0, gb0: 0.3, gl0: 1, gd: 0.3, sx: 0, sz: 0, gh: 0, lf: 0 });
  Rig.initChar = function (c) {
    c.J = {};
    ['hips', 'chest', 'neck', 'head', 'shR', 'shL', 'elR', 'elL', 'haR', 'haL', 'hjR', 'hjL', 'knR', 'knL', 'ftR', 'ftL'].forEach(k => { c.J[k] = V(); });
    c.fr = { R: V(), Ub: V(), Fb: V(), cr: V(), cu: V(), cf: V(), hr: V(), hu: V(), hf: V(), pR: V(), pF: V(), fR: V(0, 0, 1), fL: V(0, 0, 1) };
    c.up = new Float64Array(IDLE.fist);
    c.wp = { pos: V(), dir: V(0, 1, 0), z: V(0, 0, 1), quat: new THREE.Quaternion(), b0: V(), b1: V(), pb0: V(), pb1: V(), fresh: false, str: V(), arw: V(0, 0, 1), sl: 0 };
    c.eye = V();
    const J = c.J;
    // hit boxes: [from, to, radius, part]. Part multiplies damage: head 1.5, torso 1, limbs less.
    c.caps = [[J.head, J.head, 0.125, 'head'], [J.hips, J.neck, 0.175, 'torso'],
      [J.shR, J.elR, 0.055, 'arm'], [J.elR, J.haR, 0.05, 'arm'], [J.shL, J.elL, 0.055, 'arm'], [J.elL, J.haL, 0.05, 'arm'],
      [J.hjR, J.knR, 0.085, 'leg'], [J.knR, J.ftR, 0.07, 'leg'], [J.hjL, J.knL, 0.085, 'leg'], [J.knL, J.ftL, 0.07, 'leg']];
    c.gait = 0; c.moveAmt = 0; c.runAmt = 0; c.mvx = 0; c.mvz = 1; c.crouchK = 0; c.hunkK = 0; c.swapT = 1; c.swapMask = 0; c.wetK = 0; c.rainK = 0; c.rainChk = 0; c.airK = 0; c.lieK = 0; c.lieSide = 1; c.diedSat = false; c.swimK = 0; c.climbK = 0; c.swimMv = 0; c.swimPh = 0; c.swimDy = 0; c.stowSw = false;
    c.fid = ''; c.fidP = 0; c.fidT = 3 + Math.random() * 5; c.fidK = 0; c.fdH = [0, 0, 0]; c.lookStillT = 0;
    c.flinchK = 0; c.flinchSide = 1; c.flinchF = 1; c.flinchA = 1; c.flinchP = 0; c.flinchR = 4.2; c.guardK = 0; c.sprintK = 0; c.bowK = 0; c.aimK = 0; c.drawK = 0; c.rlP = 1; c.rlA = null; c.rlD = 0; c.drawKL = 0; c.nockd = false; c.combatK = 0; c.pitchK = 0.2; c.kickK = 0; c.animT = Math.random() * 10;
    c.kick = V();
    // feet (right, left), and how the body is carrying itself
    c.fp = [foot(), foot()];
    c.buckleK = 0; c.flingK = 0; c.lookYaw = 0; c.lookTo = 0; c.blinkT = 0.5 + Math.random() * 3; c.blinkS = 1; c.blinkK = 0;
    c.alertT = 0; c.alertK = 0; c.runArmK = 0; c.gSpd = 0; c.easeK = 0; c.tallK = 0; c.band = [0, 0, 0, 0]; c.bandArm = -1; c.bandP = 0; c.scanT = Math.random() * 0.3; c.gS = 0; c.gH = 0; c.mir = 0; c.gaitK = 0; c.standK = 1; c.hipH = D.HIP; c.stillT = 0; c.gKeep = false; c.pss = 0; c.pth = 0; c.accF = 0; c.accR = 0; c.leapF = -1; c.wasStand = true; c.airTop = null; c.landK = 0; c.landT = 9; c.hardK = 0; c.hardH = 0; c.hardDip = 0; c.hardDrop = 0; c.hardHand = 0;
    c.grip = [0, 0];          // how firmly each hand (right, left) is closed round the weapon: body.js turns the fist to suit
    c.upY = c.upO = 0; c.upT = 9; c.upD = 0.24; c.riseY = null;     // (going up a step: see stepUp)
    c.clWas = false; c.clWasP = V(); c.outO = V(); c.outT = 9; c.outD = CL.out; c.turnO = 0; c.clWasY = c.dYaw = c.yaw || 0; c.drO = V(); c.drP = V(); c.cyH = [{}, {}];     // (climbing out at the top: see CL.out)
  };
  Rig.PART_MULT = { head: 1.35, torso: 1, arm: 0.85, leg: 0.8, body: 1 };

  function mix(a, b, k, out) { for (let i = 0; i < NP; i++) out[i] = a[i] + (b[i] - a[i]) * k; }
  function lagr(a, m, b, u, out) { const ka = (1 - u) * (1 - 2 * u), km = 4 * u * (1 - u), kb = u * (2 * u - 1); for (let i = 0; i < NP; i++) out[i] = a[i] * ka + m[i] * km + b[i] * kb; }
  const lag1 = (a, m, b, u) => a * (1 - u) * (1 - 2 * u) + m * 4 * u * (1 - u) + b * u * (2 * u - 1);
  // the chest leaned to ln and turned to tw instead of out[LN] and out[TW], with the hand and the blade left where they
  // were in the world. As Rig.solve builds it: the chest's pivot is SPINE up the leaned body from the hips; the chest
  // leans about the body's right, turns about its leaned up, then tips (RL), and a hand's offset is turned by the pitch,
  // p, before all that. (Leaning further, or turning further, in the solve, it all still lines up: the leans and the
  // turns each add up about one axis.)
  function rebody(out, ln, tw, p) {
    const cp = Math.cos(p), sp = Math.sin(p), cr = Math.cos(out[RL]), sr = Math.sin(out[RL]);
    const ct0 = Math.cos(out[TW]), st0 = Math.sin(out[TW]), cl0 = Math.cos(out[LN]), sl0 = Math.sin(out[LN]);
    const ct = Math.cos(tw), st = Math.sin(tw), cl = Math.cos(ln), sl = Math.sin(ln);
    for (let i = HR; i <= DR; i += 3) {
      // out to the body's right, up and forward
      const x = out[i], y = out[i + 1] * cp + out[i + 2] * sp, z = out[i + 2] * cp - out[i + 1] * sp;
      const xr = x * cr + y * sr, yr = y * cr - x * sr, a = xr * ct0 - z * st0, c = xr * st0 + z * ct0;
      let by = yr * cl0 - c * sl0, bz = yr * sl0 + c * cl0;
      if (i === HR) { by += D.SPINE * (cl0 - cl); bz += D.SPINE * (sl0 - sl); }
      // and back into the chest as it now is
      const yr1 = by * cl + bz * sl, c1 = bz * cl - by * sl, xr1 = a * ct + c1 * st, z1 = c1 * ct - a * st;
      const x1 = xr1 * cr - yr1 * sr, y1 = xr1 * sr + yr1 * cr;
      out[i] = x1; out[i + 1] = y1 * cp - z1 * sp; out[i + 2] = z1 * cp + y1 * sp;
    }
    out[LN] = ln; out[TW] = tw;
  }
  // swap a pose between "right hand leads" and "left hand leads"
  function mirrorPose(p) {
    const a = p[HR], b = p[HU], c = p[HF];
    p[HR] = -p[LR]; p[HU] = p[LU]; p[HF] = p[LF]; p[LR] = -a; p[LU] = b; p[LF] = c;
    p[DR] = -p[DR]; p[TW] = -p[TW]; p[ED] = -p[ED]; p[HY] = -p[HY]; p[RL] = -p[RL];
    const f = p[FL]; p[FL] = p[FR]; p[FR] = f;
  }
  Rig.mirrorPose = mirrorPose;
  const tmpPose = new Float64Array(NP), tgt = new Float64Array(NP), idleM = new Float64Array(NP), _ga = [0, 0];
  // the pose they come back to when nothing else is going on
  // (an axe stays on the shoulder sprinting too, wary or not: see SHOULDER)
  const shouldered = (c, cls) => SHOULDER[cls] && shoulders(c) && (c.sprintK > 0.5 || c.alertK <= 0.5);
  const restOf = (c, cls) => (shouldered(c, cls) && SHOULDER[cls]) || (c.sprintK > 0.5 && CARRY[cls]) || (c.alertK > 0.5 ? READY[cls] || READY.item : IDLE[cls] || IDLE.item);
  // ---- something to do, standing about (FIDGET) ----
  // Standing at ease for a while (easeK), now and then a small gesture of their own, one at a time, chosen at random
  // from those that suit what is in hand (never the same one twice running): roll the neck, glance back over a
  // shoulder, wipe the brow with the back of the free wrist, look a blade over, turning it in the light, or press the
  // knuckles into the other palm and shake the hands out. Each runs over its own length (u, 0 to 1) and is laid over
  // the rest pose, and over where the head looks (c.fdH: down, turned to the left, tipped to the right). Anything else
  // at all (moving, wary, hurt, out of breath, an action, looking round with the camera) ends it at once, and it is a
  // while before the next. Each browser picks its own for everyone: nothing is sent, and none of it matters to play.
  const FIDGET = {
    neck: { dur: 2.6 }, look: { dur: 2.5 }, brow: { dur: 1.9 },
    blade: { dur: 3.0, cls: { knife: 1, sword: 1 } }, knuck: { dur: 2.3, cls: { fist: 1 } }
  };
  const FID_N = Object.keys(FIDGET), _fidCan = [], bladeP = new Float64Array(NP), ZERO3 = [0, 0, 0];
  const fidgetOn = (c, a) => c.alive && !c.sleeping && a.type === 'idle' && c.easeK > 0.85 && c.hurtK < 0.25 && (c.windK || 0) < 0.08 && c.swapT >= SWAP &&
    c.lieK < 0.02 && c.climbK < 0.02 && c.swimK < 0.02 && c.setK < 0.02 && !(c.winT > 0) && (c.pickK || 0) < 0.05 && !c.aiming && c.lookStillT > 1.5;
  function fidget(c, cls, a, dt) {
    const H = c.fdH || (c.fdH = [0, 0, 0]), yw = (c.inp && c.inp.yaw) || 0;
    // (how long since they last looked round, or turned: the camera, for a player)
    if (c.fdYw == null) { c.fdYw = yw; c.fdY = c.yaw; c.fdPt = c.pitch || 0; c.lookStillT = 0; }
    const dl = Math.abs(HK.angDiff(yw, c.fdYw)) + Math.abs(HK.angDiff(c.yaw, c.fdY)) + Math.abs((c.pitch || 0) - c.fdPt);
    c.fdYw = yw; c.fdY = c.yaw; c.fdPt = c.pitch || 0;
    c.lookStillT = dl > 0.01 ? 0 : c.lookStillT + dt;
    H[0] = H[1] = H[2] = 0; c.fidK = 0;
    if (!fidgetOn(c, a)) { c.fid = ''; c.fidT = Math.max(c.fidT || 0, 2 + 3 * Math.random()); return; }
    if (!c.fid) {
      if ((c.fidT -= dt) > 0) return;
      let n = 0;
      for (const f of FID_N) if ((!FIDGET[f].cls || FIDGET[f].cls[cls]) && f !== c.fidLast) _fidCan[n++] = f;
      c.fid = c.fidLast = _fidCan[Math.floor(Math.random() * n)]; c.fidP = 0; c.fidS = Math.random() < 0.5 ? -1 : 1;
    }
    c.fidP += dt;
    if (c.fidP >= FIDGET[c.fid].dur || (FIDGET[c.fid].cls && !FIDGET[c.fid].cls[cls])) { c.fid = ''; c.fidT = 5 + 8 * Math.random(); }
  }
  // the gesture's share of the pose (tgt, the leading hand's frame: m) and of the head (c.fdH, as the body stands)
  const env = (u, a, b) => smooth(0, a, u) * (1 - smooth(1 - b, 1, u));
  function fidgetPose(c, cls, m, tgt) {
    const u = c.fidP / FIDGET[c.fid].dur, H = c.fdH, s = c.fidS;
    let k = 0;
    if (c.fid === 'neck') {
      // tipped to one side, rolled forward chin down, over to the other side and back up; the chest gives a little
      k = env(u, 0.14, 0.14);
      const th = Math.PI * smooth(0.08, 0.92, u);
      H[2] = s * 0.3 * Math.cos(th) * k; H[0] = -0.3 * Math.sin(th) * k;
      tgt[RL] -= 0.05 * H[2] * m;
    } else if (c.fid === 'look') {
      // a glance back over one shoulder, the chest and hips turning with it
      k = env(u, 0.3, 0.32);
      H[1] = s * 1.3 * k; H[0] = 0.04 * k;
      tgt[TW] += s * 0.42 * k * m; tgt[HY] += s * 0.12 * k * m;
    } else if (c.fid === 'brow') {
      // the free hand: up to the temple on its own side, the back of the wrist across the forehead, and down again
      k = smooth(0, 0.32, u) * (1 - smooth(0.66, 0.96, u));
      const x = lerp(-0.085, 0.075, smooth(0.3, 0.64, u));
      tgt[LG] *= 1 - k;
      tgt[LR] += (x - tgt[LR]) * k; tgt[LU] += (0.41 - tgt[LU]) * k; tgt[LF] += (0.16 - tgt[LF]) * k;
      H[0] = -0.14 * k; H[2] = 0.05 * m * k;
    } else if (c.fid === 'blade') {
      // up in front of the chest, the blade standing up and out, turned over and back as they look along it
      k = env(u, 0.22, 0.24);
      const kn = cls === 'knife', tv = Math.sin(Math.PI * 2 * smooth(0.25, 0.8, u));
      bladeP[HR] = kn ? 0.1 : 0.12; bladeP[HU] = kn ? 0.04 : 0.06; bladeP[HF] = kn ? 0.28 : 0.31;
      bladeP[DR] = kn ? 0.22 : 0.26; bladeP[DU] = kn ? 0.72 : 0.86; bladeP[DF] = kn ? 0.66 : 0.44; bladeP[ED] = 0.85 * tv;
      for (const i of [HR, HU, HF, DR, DU, DF, ED]) tgt[i] += (bladeP[i] - tgt[i]) * k;
      H[0] = (kn ? -0.2 : -0.06) * k; H[1] = -0.22 * m * k;
    } else if (c.fid === 'knuck') {
      // the hands meet in front of the chest, the knuckles pressed into the other palm (twice), then shaken out
      k = smooth(0, 0.25, u) * (1 - smooth(0.6, 0.78, u));
      const pr = Math.abs(Math.sin(Math.PI * 2 * smooth(0.28, 0.56, u)));
      tgt[HR] += (0.045 - tgt[HR]) * k; tgt[HU] += (0.06 - tgt[HU]) * k; tgt[HF] += (0.25 + 0.025 * pr - tgt[HF]) * k;
      tgt[LR] += (-0.045 - tgt[LR]) * k; tgt[LU] += (0.06 - tgt[LU]) * k; tgt[LF] += (0.25 + 0.02 * pr - tgt[LF]) * k;
      const sh = smooth(0.6, 0.7, u) * (1 - smooth(0.86, 1, u)), w = Math.sin(c.fidP * 48);
      tgt[HU] += 0.022 * w * sh; tgt[LU] -= 0.022 * w * sh;
      H[0] = -0.2 * k;
      k = Math.max(k, sh);
    }
    c.fidK = k;
  }
  // the pose an action wants at its current time
  Rig.actionPose = function (c, cls, out) {
    const a = c.act;
    let idle = restOf(c, cls);
    // (a blow thrown with the other hand starts from and comes back to the rest pose as the body stands in it: mirrored
    // into the blow's pose, the other hand leading; a bow's rest poses are already written that way, LEFTY)
    if (c.mir !== (LEFTY[cls] ? 1 : 0)) { idleM.set(idle); mirrorPose(idleM); idle = idleM; }
    if (a.type === 'attack' || a.type === 'throw') {
      const cl = CLIPS[a.clip], t = a.t;
      if (t < a.w) mix(a.from, cl.W, HK.easeOut(t / a.w), out);
      else if (t < a.w + a.r) {
        // (the arm comes through slowly at first, behind the body, and fastest at the middle of the cut, where it meets
        // what it hits; the follow-through slows as it goes)
        let u = (t - a.w) / a.r; u = u * 0.35 + u * u * (3 - 2 * u) * 0.65;
        lagr(cl.W, cl.M, cl.E, u, out);
        // The body leads the blow: the hips turn into it first, then the shoulders turn and the chest leans into it, and the
        // arm comes through last, so the cut is whipped round (or down) by the body instead of swung by a body moving with
        // it. Only the body is ahead: the hand and the blade stay exactly where the plain blend of the three poses puts them
        // (so what the cut can hit doesn't change)
        const uh = 1 - (1 - u) * (1 - u) * (1 - u), uc = 1 - (1 - u) * (1 - u);
        out[HY] = lag1(cl.W[HY], cl.M[HY], cl.E[HY], uh);
        rebody(out, lag1(cl.W[LN], cl.M[LN], cl.E[LN], uc), lag1(cl.W[TW], cl.M[TW], cl.E[TW], uc), clamp(c.pitch || 0, -1.1, 1.1) * c.pitchK);
      }
      else {
        // back to the stance: a punch snaps back as fast as it went out (snap: how sharply), a weapon comes round
        const k = Math.min(1, (t - a.w - a.r) / a.rc), sn = (Rig.CLIP_INFO[a.clip] || 0).snap;
        mix(cl.E, idle, sn ? 1 - Math.pow(1 - k, sn) : HK.easeInOut(k), out);
      }
      return true;
    }
    if (a.type === 'recoil') {
      const k = a.t / a.dur;
      if (k < 0.3) mix(a.from, a.to, HK.easeOut(k / 0.3), out); else mix(a.to, idle, HK.easeInOut((k - 0.3) / 0.7), out);
      return true;
    }
    return false;
  };
  // is anyone near enough that this contender would have their guard up?
  // where a bot's head turns: to the nearest contender or animal in view, or, standing about with nobody near, a look round
  // (never to someone hidden in a bush or behind something, or its head would give away what it doesn't know. `mark`: who
  // it is after, whom it may know about all the same. Only the page that runs the bots has that: everywhere else the
  // bush and the clear view decide alone)
  const mark = c => (c.owned && c.ai && c.ai.target) || null;
  function lookFor(c) {
    const M = HK.Match, after = mark(c);
    let best = 14 * 14, rel = null;
    const chk = o => {
      const dx = o.pos.x - c.pos.x, dz = o.pos.z - c.pos.z, d2 = dx * dx + dz * dz;
      if (d2 < best && d2 > 0.04) { const r = HK.angDiff(Math.atan2(dx, dz), c.yaw); if (Math.abs(r) < 1.9 && (!o.isChar || o === after || HK.World.clear(c.eye, o.eye, 0))) { best = d2; rel = r; } }
    };
    if (M && M.chars) { for (const o of M.chars) if (o !== c && o.alive && !o.hidden && (!o.concealed || o === after)) chk(o); for (const o of M.animals || []) if (o.alive && !o.hidden) chk(o); }
    if (rel != null) return clamp(rel, -1.05, 1.05);
    if (c.stillT < 1.2) return 0;
    if (Math.random() < 0.12) return (Math.random() * 2 - 1) * 0.8;
    return Math.random() < 0.2 ? 0 : c.lookTo;
  }
  function wary(c) {
    const M = HK.Match;
    if (!M || M.phase !== 'play') return false;
    const after = mark(c);
    for (const o of M.chars) {
      if (o === c || !o.alive || o.hidden || (c.isBot && o.concealed && o !== after)) continue;
      const dx = o.pos.x - c.pos.x, dz = o.pos.z - c.pos.z;
      if (dx * dx + dz * dz < 42 && Math.abs(o.pos.y - c.pos.y) < 3 && (!c.isBot || o === after || HK.World.clear(c.eye, o.eye, 0))) return true;
    }
    for (const o of M.animals) {
      if (!o.alive || !HOSTILE[o.kind]) continue;
      const dx = o.pos.x - c.pos.x, dz = o.pos.z - c.pos.z;
      if (dx * dx + dz * dz < 36) return true;
    }
    return false;
  }
  // where a guard should go: to the side a cut is coming from (-1 my left .. +1 my right) and up for one coming down
  function guardAim(c) {
    const M = HK.Match;
    let bs = 0, bh = 0, bd = 12.5;
    if (M) for (const o of M.chars) {
      if (o === c || !o.alive) continue;
      const a = o.act;
      if (a.type !== 'attack' || a.t > a.w + a.r) continue;
      const dx = o.pos.x - c.pos.x, dz = o.pos.z - c.pos.z, d2 = dx * dx + dz * dz;
      if (d2 > bd || Math.abs(HK.angDiff(Math.atan2(dx, dz), c.yaw)) > 1.3) continue;
      const info = Rig.CLIP_INFO[a.clip];
      if (!info) continue;
      bd = d2; bs = info.from === 'r' ? -1 : info.from === 'l' ? 1 : 0; bh = info.from === 'o' ? 1 : 0;
    }
    _ga[0] = bs; _ga[1] = bh;
  }
  // (s: the side, h: how high, both easing toward where guardAim says; were both somehow full at once, they share)
  function guardPose(c, cls, out) {
    const g = GUARD[cls] || GUARD.item, s = c.gS, a = Math.abs(s), n = Math.max(1, a + c.gH), h = c.gH / n, sd = s > 0 ? g.r : g.l, k = a / n;
    for (let i = 0; i < NP; i++) out[i] = g.mid[i] + (g.high[i] - g.mid[i]) * h + (sd ? (sd[i] - g.mid[i]) * k : 0);
    if (!sd) {
      out[HR] += 0.13 * s; out[DR] += 0.3 * s; out[TW] -= 0.18 * s;
      if (out[LG] < 0.5) out[LR] += 0.13 * s;
    }
    return out;
  }
  Rig.poses = { IDLE, READY, CARRY, GUARD, STAGGER, EAT, PICK };

  const _ra = [0, 0, 0], F = V(), R = V(), U = new THREE.Vector3(0, 1, 0), _swT = V(), _swP = V(), _swL = V(), _bA = V(), _bd = V(), _bS = V(), _bQ = V(), _bq = V(), _bW = V(), _bP = V(), _cL = V(), _cR = V(), _pL = V(), _pR = V(), Ub = V(), Fb = V(), cu = V(), cf0 = V(), cf = V(), cr = V(), crP = V(), t1 = V(), t2 = V(), t3 = V(), pole = V(), aimF = V(), aimU = V(), hand = V(), dirW = V(), tg = V();
  const _m = new THREE.Matrix4();
  function ik(S, T, a, b, pl, E, H, mx) {
    t1.subVectors(T, S);
    let L = t1.length();
    const maxL = (a + b) * (mx || 0.995), minL = Math.abs(a - b) + 0.03;
    if (L < 1e-5) { t1.set(0, -1, 0); L = minL; } else t1.multiplyScalar(1 / L);
    L = clamp(L, minL, maxL);
    H.copy(S).addScaledVector(t1, L);
    const ca = clamp((a * a + L * L - b * b) / (2 * a * L), -1, 1), sa = Math.sqrt(1 - ca * ca);
    t2.copy(pl).addScaledVector(t1, -pl.dot(t1));
    if (t2.lengthSq() < 1e-6) t2.set(t1.y, -t1.x, 0.01);
    t2.normalize();
    E.copy(S).addScaledVector(t1, a * ca).addScaledVector(t2, a * sa);
  }

  // where a handle lies across a hand (body.js's SEAT, in hand units), from the hand's joint: the hand turns about its
  // forearm (GD, from the elbow) so the handle (dir) runs through the fist, as body.js's grip() turns it
  const _s0 = V(), _s1 = V(), _s2 = V(), _up = V(), _eo = V(), _pk = V();
  // where an elbow is pushed to with the hand up at the mouth (s: 1 the leading arm, -1 the other), or with w = 1
  // reaching across the body to the other arm
  const upPole = (crP, cu, cf, s, w) => _up.copy(crP).multiplyScalar(s * (0.2 + 0.3 * w)).addScaledVector(cu, -0.9 + 0.4 * w).addScaledVector(cf, 0.35 + 0.35 * w);
  function seatAt(GD, dir, sg, S, out) {
    out.copy(dir).addScaledVector(GD, -dir.dot(GD));
    const l = out.length(), k = smooth(0.12, 0.35, l);
    if (k <= 0) return out.set(0, 0, 0);
    out.divideScalar(l);
    _s2.crossVectors(out, GD).multiplyScalar(sg);
    // bent at the wrist as body.js bends it, which turns the hand's length (GD) toward the handle's thumb side (out)
    const Wr = HK.Body.WRIST, dv = clamp(Math.atan2(dir.dot(GD), l), -Wr[0], Wr[1]) * k, A = HK.Body.SEAT;
    return out.multiplyScalar(-Math.sin(dv) * A[0] * S).addScaledVector(GD, Math.cos(dv) * A[0] * S).addScaledVector(_s2, A[1] * S);
  }
  // Eating or using something that isn't what they hold (from the pack, a bot, the eat key): the hand that brings it up,
  // -1 the right (nothing in hand) or 1 the left (the right keeps hold of its weapon, lowered); 0 when it is the thing
  // in hand that is eaten, or nothing is.
  // using a bandage: it is wound round the other arm rather than brought to the mouth
  Rig.wraps = a => a.type === 'use' && !!a.what && !!HK.ITEMS[a.what] && HK.ITEMS[a.what].kind === 'heal';
  Rig.eatHand = function (c) {
    const a = c.act;
    if ((a.type !== 'eat' && a.type !== 'use') || !a.what || a.what === c.item || !c.alive) return 0;
    if (!c.item) return -1;
    // (a bow is in the left hand, LEFTY, so the right brings it up; not while the bow is up, both hands on it)
    if (c.item === 'bow') return c.bowK > 0.01 ? 0 : -1;
    return 1;
  };
  // How each hand is held (body.js's HAND poses, eased toward): round the weapon or whatever is carried, and the other
  // hand round the weapon too when it is on it; a fist to fight with bare hands; three fingers hooked on a drawn
  // bowstring, let go as it looses; round the trunk while climbing; flat while swimming; spread when falling, flung or
  // thrown off balance, or letting go of a throw; slack when asleep or dead; a loose fist running; otherwise loosely
  // curled.
  function hands(c, cls, a, dt) {
    const H = HK.Body.HAND, J = c.J, wp = c.wp;
    if (!c.handR) { c.handR = Float32Array.from(H.relax); c.handL = Float32Array.from(H.relax); }
    const inR = !!c.item && wp.pos.distanceToSquared(J.haR) < 1e-6, inL = !!c.item && !inR && wp.pos.distanceToSquared(J.haL) < 1e-6;
    let tR, tL;
    if (!c.alive) tR = tL = c.seatK > 0.4 ? H.flat : c.lieK > 0.5 ? H.limp : H.open;
    else if (c.seatK > 0.4) tR = tL = H.flat;     // (pressed flat on the ground, sitting down or getting up)
    else if (c.sleeping) tR = tL = H.limp;
    else if (c.climbK > 0.3) {
      // (open as it reaches for a new hold, closing on the bark as it gets there)
      const k = c.cl && c.cl.ok ? c.cl.k : null;
      tR = k && k[0] >= 0 && k[0] < 0.8 ? H.open : H.claw; tL = k && k[1] >= 0 && k[1] < 0.8 ? H.open : H.claw;
    }
    else if (c.swimK > 0.3) tR = tL = H.flat;
    else {
      const fall = (!c.grounded && c.vel.y < -5) || c.flingK > 0.3 || a.type === 'stagger';
      const free = fall ? H.open : cls === 'fist' && (c.combatK > 0.25 || c.alertK > 0.5) ? H.fist : c.runArmK > 0.45 ? H.run : H.relax;
      tR = inR ? (cls === 'item' ? H.hold : H.grip) : free;
      tL = inL || c.grip[1] > 0.5 || c.sheathK > 0.5 ? H.grip : free;
      // (a hand held to a hurt side lies flat on it)
      if (c.clutchK > 0.4 && !fall) { if (c.clutchL) tL = H.press; else tR = H.press; }
      // (a fist pressed into the other palm, FIDGET)
      if (c.fid === 'knuck' && c.fidK > 0.3 && c.fidP < 0.62 * FIDGET.knuck.dur && !fall) { if (!inR) tR = H.fist; if (!inL) tL = H.grip; }
      // (and resting on the knees, catching their breath)
      if (!fall) { const kR = c.mir ? c.kneeS : c.kneeP, kL = c.mir ? c.kneeP : c.kneeS; if (kR > 0.4 && !inR) tR = H.press; if (kL > 0.4 && !inL) tL = H.press; }
      // (and landing hard, open, the fingers to the ground)
      // (and clenched, celebrating a win)
      if (c.winUp > 0.3 && !fall) { const h = c.winOpen ? H.open : H.fist; if (!inR) tR = h; if (!inL) tL = h; }
      if ((c.plantP || c.plantS) && !fall) { const pR = c.mir ? c.plantS : c.plantP, pL = c.mir ? c.plantP : c.plantS; if (pR > 0.3 && !inR) tR = H.open; if (pL > 0.3 && !inL) tL = H.open; }
      // (and taking the next arrow: open to let go and reach for it, pinching it from the quiver to the string)
      if (inL && cls === 'bow') tR = c.aimK > 0.6 || (c.rlP < BOW_NOCK && c.aimK > 0.05) ? (c.rlP < 0.47 ? H.open : c.rlP < BOW_NOCK && c.arrowsN > 0 ? H.hold : H.hook) : free;
      if (a.type === 'throw' && a.t > (a.w || 0) && !c.item) { if (c.mir) tL = H.open; else tR = H.open; }
      const eh = Rig.eatHand(c);
      if (eh > 0) tL = H.hold; else if (eh < 0) tR = H.hold;
      // (the hand that reaches for something opens on the way down and closes round it at the bottom)
      if (a.type === 'pickup') { const sh = a.t < PICK_GRAB ? H.open : H.hold; if (c.pickL) { if (!inL) tL = sh; } else if (!inR) tR = sh; }
      // reaching for a carried weapon (a bow: the left), and holding on to it as it comes out and slides to its grip
      if (c.swapT < SWAP) { const sh = c.swapT < SWAP * SW_GRAB ? H.open : H.grip; if (c.mir) tL = sh; else tR = sh; }
    }
    const slow = t => t === H.relax || t === H.limp || t === H.run, kR = 1 - Math.exp(-(slow(tR) ? 7 : 18) * dt), kL = 1 - Math.exp(-(slow(tL) ? 7 : 18) * dt);
    for (let i = 0; i < 20; i++) { c.handR[i] += (tR[i] - c.handR[i]) * kR; c.handL[i] += (tL[i] - c.handL[i]) * kL; }
  }

  // Dirt, built up over a match (body.js shows it), in c.dirt: [0] mud up the boots and trouser legs with every step on
  // the ground, a little on dry ground and much faster on wet (the edges of the ponds, the shallows, ground a flood has
  // just left, out in a stormfront's rain); [1] the knees and hands, from going about crouched, kneeling, climbing and picking things up;
  // [2] all over, from sleeping on the ground, hard landings, being knocked flat and the fall when dying. A swim washes nearly all of it off in a
  // few seconds, wading the boots, and rain a little. Each creeps toward 1 and never past it. Only for show, and worked
  // out in every browser from what it can see, like the soaking.
  function dirt(c, a, dt) {
    const D = c.dirt || (c.dirt = [0, 0, 0]), up = (i, k) => { D[i] += (1 - D[i]) * Math.min(1, k); };
    if (!((c.mudT -= dt) > 0)) {
      c.mudT = 0.5;
      const W = HK.World;
      c.wade = W.levelAt(c.pos.x, c.pos.z) - W.h(c.pos.x, c.pos.z);      // how deep the water is (below 0: how far above it)
      c.mudK = (1 + 4 * Math.max(smooth(-0.5, -0.12, c.wade), 0.8 * W.wetAt(c.pos.x, c.pos.z))) * (1 + 3 * c.rainK);
    }
    const mud = c.mudK, alive = c.alive;
    const step = alive && c.grounded && !c.climb && !c.swimming && !c.onPlat ? Math.hypot(c.vel.x, c.vel.z) * dt : 0;
    if (step > 0) {
      up(0, step * 0.0004 * mud * (1 + 0.8 * c.runAmt));
      if (c.crouchK > 0.5) up(1, step * 0.005 * mud);
    }
    if (alive) {
      if (c.hunkK > 0.5 || (c.crouchK > 0.5 && step < 0.002 * dt)) up(1, dt * 0.0025 * mud);
      if (c.climbK > 0.5) up(1, dt * 0.012);
      if (a.type === 'pickup') up(1, dt * 0.15);
      // knocked flat, or a guard broken (a stumble): dust, and a hand down
      if (a.type === 'stagger' && c.dirtSeq !== a.seq) { c.dirtSeq = a.seq; up(2, 0.15); up(1, 0.1); }
    }
    if (alive && c.lieK > 0.5) up(2, dt * 0.006 * Math.min(mud, 3));
    // a hard landing: a drop of more than about half a second (from a tree, a ledge, being thrown)
    if (!c.grounded && !c.climb && !c.swimming) c.airT = (c.airT || 0) + dt;
    else { if (c.airT > 0.55 && c.grounded) { up(0, 0.08 * mud); up(1, 0.12); up(2, 0.06); } c.airT = 0; }
    if (!alive && !c.dirtDead && c.lieK > 0.9) { c.dirtDead = true; up(2, 0.35); }
    if (c.swimK > 0.3) { const k = Math.min(1, dt * 0.6); D[0] -= D[0] * k; D[1] -= D[1] * k; D[2] -= D[2] * k; }
    else if (c.wade > 0.2) D[0] -= D[0] * Math.min(1, dt * 0.2);
    if (c.rainK > 0.05) { const k = dt * c.rainK / 150; D[1] -= D[1] * k; D[2] -= D[2] * k; }
  }

  // ---- swimming (c.swimK): a front crawl with the head up when moving, treading water when not (c.swimMv between the
  // two), c.swimPh going round once for each full turn of the arms. CRAWL is one arm's turn (from u = 0 to 1, the other
  // arm half a turn behind): where the hand is from the shoulder (f forward, r out to that side, y up, metres) and which
  // way the elbow points (pf, pr, py). In at arm's length ahead of the shoulder, a reach down for the catch, the pull back
  // under the chest with the elbow high, a push past the hip and out of the water there, then the recovery forward
  // through the air, the elbow up and the hand low.
  const CRAWL = [
    [0.00, 0.42, 0.02, -0.03, 0.0, 0.6, 0.6],
    [0.10, 0.50, 0.03, -0.16, 0.0, 0.7, 0.5],
    [0.25, 0.24, -0.04, -0.36, -0.2, 0.8, 0.4],
    [0.38, -0.06, 0.0, -0.36, -0.6, 0.5, 0.5],
    [0.48, -0.32, 0.1, -0.2, -0.6, 0.3, 0.6],
    [0.55, -0.36, 0.16, 0.02, -0.4, 0.3, 0.8],
    [0.68, -0.14, 0.25, 0.08, -0.2, 0.8, 0.5],
    [0.82, 0.14, 0.2, 0.1, 0.0, 0.8, 0.5],
    [0.92, 0.34, 0.09, 0.05, 0.0, 0.6, 0.6]];
  const _swK = new Float64Array(6);
  // a smooth curve through keys like CRAWL's, round and round (u wraps), into o
  function cyc(K, u, o) {
    const n = K.length; u -= Math.floor(u);
    let i = n - 1;
    for (let j = 1; j < n; j++) if (K[j][0] > u) { i = j - 1; break; }
    const a = K[(i + n - 1) % n], b = K[i], c = K[(i + 1) % n], d = K[(i + 2) % n], u1 = i + 1 < n ? K[i + 1][0] : 1;
    const t = (u - b[0]) / (u1 - b[0]), t2 = t * t, t3 = t2 * t;
    for (let k = 1; k < 7; k++) o[k - 1] = 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t3);
    return o;
  }
  // where a swimming arm's hand goes (tg) from its shoulder (sh), and which way its elbow points (pl); s: 1 the right
  // arm, -1 the left. Treading water, both hands scull out and in together just under the surface in front of the
  // chest, the elbows out.
  function swimArm(c, s, sh, tg, pl) {
    const mv = c.swimMv, ph = c.swimPh, sc = Math.sin(ph);
    cyc(CRAWL, ph / (2 * Math.PI) + (s > 0 ? 0 : 0.5), _swK);
    tg.copy(sh).addScaledVector(F, lerp(0.26, _swK[0], mv)).addScaledVector(R, s * lerp(0.13 + 0.12 * sc, _swK[1], mv)).addScaledVector(U, lerp(-0.17 + 0.03 * Math.sin(2 * ph), _swK[2], mv));
    pl.set(0, 0, 0).addScaledVector(F, lerp(-0.3, _swK[3], mv)).addScaledVector(R, s * lerp(0.8, _swK[4], mv)).addScaledVector(U, lerp(-0.35, _swK[5], mv));
  }

  // A blow landing (combat.js's C.jolt): the shape of the jolt over the time t since it landed, lasting T: up in 45 ms,
  // back down past nothing a little, and still again by T
  // the swing's lift (w: how far through it, eased): up and back down like a sine, but coming down it can stay up longer
  // (q under 1) and then drop onto the ground
  const liftB = (w, q) => { const b = Math.sin(Math.PI * w); return w > 0.5 && q !== 1 ? Math.pow(b, q) : b; };
  function joltCurve(t, T) {
    if (t <= 0 || t >= T) return 0;
    if (t < 0.045) return Math.sin(t / 0.045 * Math.PI / 2);
    const u = (t - 0.045) / (T - 0.045), v = 1 - u;
    return v * v * Math.cos(u * Math.PI * 1.3);
  }
  // how much of it each part takes (the body, the head, the arms, the knees), by where it landed (c.flinchP: anywhere
  // else, the head, an arm, a leg)
  const JOLT_W = [[1, 1, 0.8, 0.6], [0.8, 1.7, 0.6, 0.4], [0.6, 0.7, 1.8, 0.3], [0.6, 0.7, 0.5, 1.6]];

  // Taking the next arrow (Rig.solve's archery, c.rlP): when each part ends, as parts of BOW_RL. The follow-through
  // to BOW_FT, the reach to the quiver to BOW_AT, the fingers closing on an arrow to BOW_PULL, the pull to BOW_OUT,
  // round to the string by BOW_NOCK, then a moment settling the fingers on it before the string can come back.
  const BOW_RL = 0.62, BOW_FT = 0.12, BOW_AT = 0.45, BOW_PULL = 0.52, BOW_OUT = 0.68, BOW_NOCK = 0.92, BOW_SHOW = 0.6;
  // where the drawing wrist is at each key (o): 0 the anchor, the string drawn ft of the way back (the wrist behind and
  // beside the nock); 1 followed through, back along the jaw and out a little (as far as the shot was drawn); 2 at
  // the quiver's mouth, over the ends of the arrows; 3 an arrow pulled up out of it; 4 at the string, at rest
  function bowKey(k, ft, o) {
    if (k === 0) return o.copy(_bS).lerp(_bA, ft).addScaledVector(aimF, -0.06).addScaledVector(R, 0.03);
    if (k === 1) return bowKey(0, ft, o).addScaledVector(aimF, -0.03 - 0.09 * ft).addScaledVector(R, 0.04 * ft).addScaledVector(aimU, 0.01 * ft);
    if (k === 2) return o.copy(_bQ).addScaledVector(_bq, 0.12).addScaledVector(U, 0.06).addScaledVector(cf, 0.02);
    if (k === 3) return o.copy(_bQ).addScaledVector(_bq, 0.4).addScaledVector(U, 0.06).addScaledVector(cf, 0.02);
    return bowKey(0, 0, o);
  }
  // t3 from key k0 to key k1, u of the way, lifted arc metres at the middle
  function bowSeg(k0, k1, u, arc, ft) {
    bowKey(k0, ft, _bP); bowKey(k1, ft, _bW);
    t3.copy(_bP).lerp(_bW, u).addScaledVector(U, arc * Math.sin(Math.PI * u));
  }

  // going to sleep: how far the hips end up behind where they stood, how far in front of them the feet are while
  // sitting, how high the hip joints are sitting on the ground, where the hands go down beside the seat (out to the
  // side, back) and how far out the legs reach lying down
  const SIT = Rig.SIT = { back: 0.3, foot: 0.48, hip: 0.15, handOut: 0.25, handBack: 0.17, legs: 0.9 };
  // where a hand goes down on the ground beside the seat (side + the right), palm down, taking some of the weight
  function seatHand(c, side, out) {
    out.copy(c.J.hips).addScaledVector(R, side * SIT.handOut).addScaledVector(F, -SIT.handBack);
    out.y = gnd(c, out.x, out.z, c.pos.y + 0.3) + 0.045;     // (on the ground, or on the rock or log they sit on)
    return out;
  }
  // Where the ground is at (x, z) for a hand, a knee or a foot (support for a body whose feet are at y). A dead body
  // still in the air (deathFall's gk 0: falling out of a tree, or killed in a jump) comes down as it is, so for it the
  // ground is level with its feet, and only the ground once it is down on it (gk 1), and never below it; and no tree's
  // perch holds it.
  function gnd(c, x, z, y) {
    const g = HK.World.support(x, z, y, !c.alive), k = c.alive || !c.df ? 1 : c.df.gk;
    return k >= 1 ? g : Math.max(g, lerp(c.pos.y, g, k));
  }
  // ---- catching their breath ----
  // Out of breath (stamina under WIND.on, until it is back over WIND.off) and standing still, a contender bends over
  // with their hands on their knees (windK): the hips drop (drop) and go back (back), the pelvis tips forward (tilt) and
  // the chest further (lean), the head comes up to look ahead (head), and each empty hand rests on the front of the
  // thigh just above the knee (kneeAt), palm down, the elbow out to the side (kneePole)
  const WIND = Rig.WIND = { on: 18, off: 70, drop: 0.11, back: 0.08, lean: 0.55, tilt: 0.3, head: 0.45 };
  const _wa = V(), _wb = V();
  function kneeAt(c, right, out) {
    const J = c.J, kn = right ? J.knR : J.knL;
    _wa.subVectors(right ? J.hjR : J.hjL, kn).normalize();
    _wb.copy(F).addScaledVector(_wa, -F.dot(_wa)).normalize();
    return out.copy(kn).addScaledVector(_wa, 0.14).addScaledVector(_wb, 0.075).addScaledVector(R, right ? 0.02 : -0.02);
  }
  function kneePole(right, out) { return out.copy(R).multiplyScalar(right ? 0.8 : -0.8).addScaledVector(F, -0.35).addScaledVector(U, 0.15); }
  // (a spear is stood up on its butt beside that knee and held like a staff: the hand as high up the shaft as its butt
  // is long, 0.75 m on the spear in items.js, so the butt is on the ground)
  function spearRest(c, right, out) {
    out.copy(right ? c.J.knR : c.J.knL).addScaledVector(R, right ? 0.13 : -0.13).addScaledVector(F, 0.05);
    out.y = HK.World.support(out.x, out.z, c.pos.y + 0.3) + 0.73;
    return out;
  }
  // ---- a hard landing ----
  // Coming down fast (from LAND.v0 m/s, the whole of it from v1: a drop of about 2 to 4 m, off a tree's limb or a crag),
  // the landing goes deep (c.hardK, worked out from how far they fell, so every browser sees it): down into a crouch
  // in LAND.down seconds, the hips dropping (drop) and going back (back), the pelvis and chest tipping forward over the
  // knees (tilt, lean), the head up (head); held until hold, and up again by up. A free hand goes down to the ground in
  // front and to its side, the fingers touching it (plantAt; c.hardH, none landing at a run). Landing at a run it is
  // shallower, and moving off or acting cuts it short. The camera dips with the hips (c.hardDrop, main.js)
  const LAND = Rig.LAND = { v0: 8, v1: 12, drop: 0.42, back: 0.1, tilt: 0.4, lean: 0.55, head: 0.4, down: 0.08, hold: 0.2, up: 0.75 };
  function plantAt(c, right, out) {
    out.copy(c.pos).addScaledVector(F, 0.4).addScaledVector(R, right ? 0.26 : -0.26);
    out.y = HK.World.support(out.x, out.z, c.pos.y + 0.3) + 0.17;
    return out;
  }
  // ---- the last one standing ----
  // Once the match is won (HK.Match's phase 'end' and winner), the winner, standing and doing nothing else, waits a beat
  // (WIN.wait seconds) and then throws their weapon up over their head with a shout (in WIN.up seconds), the other hand
  // a clenched fist at the shoulder (empty-handed, both fists go up), the chest out and the head back to look up at it;
  // they pump it twice (pump, each pumpD long) and bring it down again from down to end, then stand at ease (and catch
  // their breath if they are winded). c.winS: seconds since they won; c.winT: how far into the celebration (-1 until
  // it starts: it waits for a swing to finish or a landing to settle); c.winK: how much of it shows (moving cuts it
  // off, and it doesn't come back once it is over); c.winUp: how far up the arm is. Every browser knows who won, so
  // nothing about it is sent. (main.js holds the winner still and swings the camera round in front of them.)
  const WIN = Rig.WIN = { wait: 0.5, up: 0.3, pump: [0.95, 1.45], pumpD: 0.26, down: 2.25, end: 2.9, head: 0.4 };
  const WSTAND = [0.03, -0.03, 0.09];
  const WIN_P = {
    fist: P(0.26, 0.6, 0.12, 0, 1, 0.1, 0, -0.1, 0, { l: [-0.26, 0.6, 0.12], f: WSTAND }),
    knife: P(0.27, 0.6, 0.14, 0.12, 0.96, 0.22, 0, -0.1, 0, { l: [-0.27, 0.14, 0.2], f: WSTAND }),
    sword: P(0.27, 0.6, 0.14, 0.12, 0.96, 0.22, 0, -0.1, 0, { l: [-0.27, 0.14, 0.2], f: WSTAND }),
    axe: P(0.27, 0.6, 0.14, 0.12, 0.96, 0.22, 0, -0.1, 0, { l: [-0.27, 0.14, 0.2], f: WSTAND }),
    spear: P(0.27, 0.57, 0.14, 0.06, 0.99, 0.12, 0, -0.1, 0, { l: [-0.27, 0.14, 0.2], f: WSTAND }),
    bow: P(0.27, 0.58, 0.14, 0.12, 0.96, 0.22, 0, -0.1, 0, { l: [-0.27, 0.14, 0.2], f: WSTAND }),
    item: P(0.22, -0.2, 0.2, 0, 1, 0.1, 0, -0.1, 0, { l: [-0.26, 0.6, 0.12], f: WSTAND })
  };
  const winP = new Float64Array(NP);
  // ---- set to run ----
  // On the starting stones, for the last SET.lead seconds of the countdown (HK.Match's time is negative until the go),
  // empty-handed contenders get set to run: a foot goes back and the knees bend, the weight forward over the front
  // foot and the chest leaning over it, the arm on the other side forward and the near one back, the head up to look
  // ahead at the middle (c.setK, easing in over a second or so and gone quickly at the go). Before that, a bot glances round
  // at the others either side and back to the middle now and then (countLook), instead of staring at one of them.
  const SET = Rig.SET = { lead: 3, head: 0.36 };
  const SET_P = P(0.19, -0.02, 0.27, 0, -0.3, 1, 0.12, 0.45, 0, { l: [-0.21, -0.22, -0.13], f: [0.23, -0.22, 0.02], hy: -0.12, hz: 0.09, hd: 0.07 });
  const setP = new Float64Array(NP);
  function countLook(c, cdT) {
    if (cdT < SET.lead + 0.3) return 0;
    if ((c.glT = (c.glT || 0) - 0.33) > 0) return c.lookTo;
    c.glT = 0.9 + Math.random() * 1.8;
    return Math.random() < 0.35 ? 0 : (Math.random() < 0.5 ? -1 : 1) * (0.55 + Math.random() * 0.5);
  }
  function winPose(c, cls, rest) {
    if (HK.Locker && HK.Locker.win(c, cls, rest, winP)) return winP;
    const t = c.winT, w = c.winUp;
    mix(rest, WIN_P[cls] || WIN_P.item, w, winP);
    // each pump: the raised hand (both, empty-handed) dips and thrusts back up
    let pu = 0;
    for (const p of WIN.pump) { const u = (t - p) / WIN.pumpD; if (u > 0 && u < 1) pu = Math.sin(Math.PI * u); }
    if (cls !== 'item') winP[HU] -= 0.08 * pu * w;
    if (cls === 'fist' || cls === 'item') winP[LU] -= 0.08 * pu * w;
    return winP;
  }
  // ---- a death fall ----
  // Struck down on their feet (not sitting or lying already: they slump back where they are, diedSat), a contender doesn't
  // topple over stiff, like a felled tree. Falling forward (lieSide -1) the knees give and they drop onto them, slumped,
  // the arms hanging, and then go over forward from the knees onto their front, the head turned to one side; falling back
  // (+1) they sit down hard, the arms thrown forward, and go over onto their back, the arms flung out and one knee left up.
  // It is all worked out from the time since the death (deadT) in every browser, so nothing more is sent; which arm and
  // which knee (df.v) comes from look.seed. FALL: the times in seconds (forward: on the knees by kneel, going over from
  // tip, flat by flat; back: on the seat by sit, going over from back0, flat by back), how far in front of where they
  // stood the knees come down (kneeF) and how high the knee joints are then (kneeY)
  const FALL = Rig.FALL = { kneel: 0.34, tip: 0.4, flat: 0.86, kneeF: 0.25, kneeY: 0.075, sit: 0.34, back0: 0.24, back: 0.72 };
  function deathFall(c, dt) {
    const f = c.df || (c.df = { on: false, fwd: false, v: 1, kv: 1, gk: 1, gi: false, air: false, landT: -1, spd: -1, a: 0, b: 0, knock: 0, land: 0, hp: 0, hy: 0 }), t = c.deadT || 0;
    // (struck down in the air, in a jump or up a tree, they come down as they are and only lie along the ground as
    // they get to it: gk, 0 in the air and 1 on the ground, from over the last metre or so of the drop, so they don't
    // land through a slope; a body coming down out of a tree, c.pf, is in the air until it is down (entity.js). air: it
    // has been in the air since the death, and landT is when it came down, for the bounce as it hits the ground)
    const onG = c.grounded && (!c.pf || c.pf.land);
    if (c.alive) { f.gk = 1; f.gi = false; }
    else {
      const near = onG ? 1 : 1 - clamp((c.pos.y - HK.World.support(c.pos.x, c.pos.z, c.pos.y + 0.3, true)) / 1.2, 0, 1);
      if (!f.gi) { f.gi = true; f.gk = near; f.air = !onG; f.landT = -1; }
      else {
        f.gk = onG ? Math.min(1, f.gk + 8 * dt) : Math.max(near, f.gk - 4 * dt);
        if (!onG) f.air = true;
        else if (f.air && f.landT < 0) f.landT = t;
      }
    }
    f.on = !c.alive && !c.diedSat && c.swimK < 0.3;
    if (!f.on) { f.spd = -1; return f; }
    f.fwd = c.lieSide < 0;
    f.v = c.look && Math.floor((c.look.seed || 0) * 11) % 2 ? 1 : -1;
    // (struck down running, going forward, there is no stop on the knees: they go straight on over, sliding, as if diving;
    // falling back, the knee left up (kv: the other leg goes out straight) falls out to its own side, so not that side if
    // a rock or a log is there and the other side is clear)
    if (f.spd < 0) {
      f.spd = Math.hypot(c.vel.x, c.vel.z); f.kv = f.v;
      if (!f.fwd) {
        const W = HK.World, y = c.pos.y, hit = s => {
          const x = c.pos.x + R.x * s * 0.42, z = c.pos.z + R.z * s * 0.42, top = W.support(x, z, y + 2);
          return (top > W.h(x, z) + 0.05 && top > y + 0.12) || !!W.nearestTree(x, z, 0.12);
        };
        if (hit(-f.v) && !hit(f.v)) f.kv = -f.v;
      }
    }
    const run = f.fwd ? smooth(2.5, 6, f.spd) : 0;
    const T1 = f.fwd ? FALL.kneel * (1 - 0.3 * run) : FALL.sit, T2 = f.fwd ? FALL.tip - 0.22 * run : FALL.back0, T3 = f.fwd ? FALL.flat - 0.24 * run : FALL.back;
    const p = clamp(t / T1, 0, 1), q = clamp((t - T2) / (T3 - T2), 0, 1);
    f.a = p * p * (2.2 - 1.2 * p);                    // down onto the knees (or the seat): slowly at first, then a drop
    f.b = 1 - Math.cos(q * Math.PI / 2);              // over onto the ground: a topple, faster as it goes
    f.knock = t > T1 ? f.gk * Math.exp(-(t - T1) * 14) * Math.sin(Math.min((t - T1) * 30, Math.PI)) : 0;     // (the jolt as the knees or the seat hit)
    const L3 = f.air ? (f.landT < 0 ? Infinity : Math.max(T3, f.landT)) : T3;      // (and the bounce as the body hits: when it is down, if it fell)
    f.land = t > L3 ? Math.exp(-(t - L3) * 9) * Math.abs(Math.sin((t - L3) * 16)) : 0;
    // the head: dropping forward onto the chest, and turned to one side as it comes down on the ground (on the front, the
    // cheek to the ground); falling back, the chin tucked in, and back and to the side once it is down
    const hk = smooth(0.7, 1, f.b);
    if (f.fwd) { f.hp = lerp(-0.55 * smooth(0, 0.3, t), 0.02, hk); f.hy = f.v * 1.25 * hk; }
    else { f.hp = lerp(-0.4 * smooth(0, 0.25, t), 0.06, hk) + 0.2 * f.land; f.hy = f.v * 0.7 * smooth(0.8, 1, f.b); }
    return f;
  }
  // a dead arm as they fall (deathFall): side +1 the leading arm (out to the side crP), -1 the other one; hand: where the
  // hand goes, pole: which way the elbow points
  const _da = V(), _db = V(), _dc = V();
  function deadArm(c, df, side, sh, crP, cu, cf, hand, pole) {
    const W = HK.World, t = c.deadT || 0, up = df.v * side > 0;     // (up: this arm ends up beside the head)
    _da.copy(crP).multiplyScalar(side);
    if (df.fwd) {
      // hanging straight down from the shoulder as they drop onto their knees, then trailing back along the body as it goes
      // over, so it comes down on its front with the arms by its sides; one (up) is thrown on, bent up beside the head,
      // as the body hits the ground, and the other ends by the hip
      const kb = smooth(0.05, 0.55, df.b), k = smooth(0.7, 1, df.b);
      hand.copy(sh).addScaledVector(U, -0.5).addScaledVector(cf, 0.05).addScaledVector(_da, 0.05);
      pole.copy(_da).multiplyScalar(0.5).addScaledVector(cf, -0.6).addScaledVector(U, -0.2);
      if (kb > 0) { hand.lerp(_db.copy(sh).addScaledVector(cu, -0.46).addScaledVector(_da, 0.13).addScaledVector(cf, 0.06), kb); pole.lerp(_dc.copy(_da).multiplyScalar(0.6).addScaledVector(cf, -0.6), kb); }
      if (k > 0) {
        if (up) { _db.copy(sh).addScaledVector(cu, 0.16).addScaledVector(_da, 0.34); _dc.copy(_da).multiplyScalar(0.7).addScaledVector(cu, -0.7); }
        else { _db.copy(sh).addScaledVector(cu, -0.5).addScaledVector(_da, 0.1); _dc.copy(_da).multiplyScalar(0.8).addScaledVector(cf, 0.3); }
        _db.y = gnd(c, _db.x, _db.z, sh.y + 0.3) + 0.05;
        hand.lerp(_db, k); pole.lerp(_dc, k);
      }
    } else {
      // hanging, coming forward and a little up as the seat drops (the elbows bent), up and out as they go over, and out on
      // the ground beside them as they land (one, up, beside the head)
      const k1 = smooth(0.02, 0.22, t) * (1 - smooth(0.2, 0.6, df.b)), k2 = smooth(0.15, 0.7, df.b) * (1 - smooth(0.75, 1, df.b)), k3 = smooth(0.75, 1, df.b);
      hand.copy(sh).addScaledVector(cu, -0.5).addScaledVector(_da, 0.05);
      hand.lerp(_db.copy(sh).addScaledVector(cf, 0.3).addScaledVector(cu, -0.3).addScaledVector(_da, 0.06), k1);
      hand.lerp(_db.copy(sh).addScaledVector(cf, 0.2).addScaledVector(cu, -0.05).addScaledVector(_da, 0.42), k2);
      _db.copy(sh).addScaledVector(_da, up ? 0.36 : 0.3).addScaledVector(cu, up ? 0.34 : -0.36);
      _db.y = gnd(c, _db.x, _db.z, sh.y + 0.3) + 0.05;
      hand.lerp(_db, k3);
      pole.copy(_da).multiplyScalar(0.5).addScaledVector(cu, -0.6).addScaledVector(cf, -0.3);
      pole.lerp(_dc.copy(cf).multiplyScalar(-1).addScaledVector(_da, 0.4).addScaledVector(cu, up ? -0.3 : 0.2), k3);
    }
    const g = gnd(c, hand.x, hand.z, sh.y + 0.3) + 0.05;
    if (hand.y < g) hand.y = g;
  }
  // ---- climbing: hands and feet on the bark ----
  // A climber holds the trunk with both hands and both feet. Each stays where it took hold while the body goes up past
  // it (going down, the same backwards), then lets go and reaches up (or down) for a new hold: the right hand with the
  // left foot, then the left hand with the right foot. Whose turn it is keeps time with how far they have climbed (a
  // whole round of all four every CL.L metres; going round the trunk counts CL.side times as far), so it is the same for
  // someone seen over the network. A reach goes from the old hold to where that hand or foot belongs now, which moves
  // with the body, so it always gets there, even if they stop half way (it takes CL.reach seconds then, and never less
  // than CL.fast, however fast they go, so it doesn't flicker); it is ahead of the body the way they are going,
  // so the hold has its whole range to come back through before its next turn. A hold left too far from where it
  // belongs (they turned back, or went round the trunk) is let go at once. The holds are on the bark as drawn
  // (World.barkR), round the trunk from where they are: the hands either side of their line, the feet closer together.
  // For the hands and the feet: [lowest and highest (above pos.y), how far out from the bark (the wrist; the ankle, the
  // toes against it), how far round to either side (metres across the bark), how far off the bark it comes reaching].
  // The hips stay CL.hip out from the bark.
  const CL = Rig.CLIMB = { L: 1, side: 1.5, reach: 0.3, fast: 0.15, out: 0.45, hip: 0.24, hand: [1.14, 1.86, 0.055, 0.2, 0.08], foot: [0.1, 0.52, 0.135, 0.1, 0.1] };
  const CL_H = (CL.hand[1] - CL.hand[0]) / CL.L, CL_F = (CL.foot[1] - CL.foot[0]) / CL.L, CL_D = (CL_F - CL_H) / 2;
  const CL_PH = [0, 0.5, 0.5 + CL_D, CL_D];     // (each one's turn: right hand, left hand, right foot, left foot)
  const _clI = V();
  // c.cl: P how far through the rounds, A where each one holds, at where it is shown, Fm where a reach set off from, k
  // how far through a reach (-1 holding), w its turn already taken this round, vy and va how fast they climb and go
  // round (smoothed), shift how far the hips come in toward the trunk
  function climbHolds(c, dt) {
    const W = HK.World, s = c.cl || (c.cl = { ok: false, P: 0, tree: null, vy: 0, va: 0, py: 0, pa: 0, shift: 0, A: [V(), V(), V(), V()], at: [V(), V(), V(), V()], Fm: [V(), V(), V(), V()], k: [-1, -1, -1, -1], w: [0, 0, 0, 0] });
    // the tree: their climb's, or the one they were on, or (someone seen over the network) the nearest trunk
    let t = (c.climb && c.climb.tree) || s.tree;
    if (!t || Math.hypot(c.pos.x - t.x, c.pos.z - t.z) > t.r + 1.4) t = W.nearestTree(c.pos.x, c.pos.z, 1.2);
    if (!t) { s.ok = false; return false; }
    if (t !== s.tree) { s.tree = t; s.ok = false; }
    const dx = c.pos.x - t.x, dz = c.pos.z - t.z, th = Math.atan2(dz, dx), rr = Math.hypot(dx, dz);
    // how far they came this step (not counting the step up off the top onto the perch)
    let dP = 0;
    if (s.ok && c.climb && dt > 0) {
      const dy = c.pos.y - s.py, da = HK.angDiff(th, s.pa) * rr;
      if (Math.abs(dy) < 0.5 && Math.abs(da) < 0.5) {
        dP = Math.hypot(dy, CL.side * da) / CL.L; s.P += dP;
        s.vy = HK.damp(s.vy, dy / dt, 8, dt); s.va = HK.damp(s.va, da / dt, 8, dt);
      }
    } else { s.vy = HK.damp(s.vy, 0, 8, dt); s.va = HK.damp(s.va, 0, 8, dt); }
    if (s.P > 1e4) s.P -= 1e4;
    s.py = c.pos.y; s.pa = th;
    s.shift = rr - W.barkR(t, c.pos.y + 0.9) - CL.hip;
    // the way they are going: up (uy +1), down, or round the trunk (ua, + the way its angle grows: to their left)
    const sp = Math.hypot(s.vy, CL.side * s.va), g = smooth(0.15, 0.5, sp) / Math.max(sp, 1e-4), uy = s.vy * g, ua = CL.side * s.va * g;
    for (let i = 0; i < 4; i++) {
      const S = i < 2 ? CL.hand : CL.foot, sg = i % 2 ? -1 : 1, rng = S[1] - S[0], H = i < 2 ? CL_H : CL_F, mid = c.pos.y + (S[0] + S[1]) / 2;
      const f = s.P + CL_PH[i] - Math.floor(s.P + CL_PH[i]), lat = H * CL.L / CL.side / 2;
      // where it belongs now: the middle of its range, ahead the way they are going
      const y = mid + uy * rng / 2, rb = W.barkR(t, y), a0 = th - sg * clamp(S[3] / rb, 0.15, 0.95), a = a0 + ua * lat / rb;
      _clI.set(t.x + Math.cos(a) * (rb + S[2]), y, t.z + Math.sin(a) * (rb + S[2]));
      // just taking hold: each reaches from where it was
      if (!s.ok) { s.Fm[i].copy(i === 0 ? c.J.haR : i === 1 ? c.J.haL : i === 2 ? c.J.ftR : c.J.ftL); s.k[i] = 0; s.w[i] = f >= H ? 1 : 0; }
      if (s.k[i] < 0) {
        // holding: let go when its turn comes round, or if the hold is out of its range
        const A = s.A[i], off = Math.abs(A.y - mid) > rng / 2 + 0.12 || Math.abs(HK.angDiff(Math.atan2(A.z - t.z, A.x - t.x), a0)) * rb > lat + 0.15;
        if ((f >= H && !s.w[i]) || off) { s.Fm[i].copy(A); s.k[i] = 0; s.w[i] = 1; }
      }
      if (f < H && s.k[i] < 0) s.w[i] = 0;
      const P = s.at[i];
      if (s.k[i] >= 0) {
        s.k[i] = Math.min(1, s.k[i] + Math.min(Math.max(dP / (1 - H), dt / CL.reach), dt / CL.fast));
        const k = s.k[i], lift = S[4] * Math.sin(Math.PI * k);
        P.copy(s.Fm[i]).lerp(_clI, smooth(0, 1, k));
        P.x += Math.cos(a) * lift; P.z += Math.sin(a) * lift;
        if (k >= 1) { s.A[i].copy(_clI); s.k[i] = -1; }
      } else P.copy(s.A[i]);
    }
    s.ok = true;
    return true;
  }
  // Work out every joint and the weapon's position for one character. Called once a simulation step for everyone.
  // where a badly hurt contender's free hand holds their side, from the chest joint (x out to its side, y up, z
  // forward), and which way its elbow points (px out, py up, pz forward)
  Rig.HURT = { x: 0.165, y: -0.1, z: 0.02, px: 0.8, py: -0.3, pz: -0.5 };
  // where the hand goes for what is being picked up: to it, or toward it as far as that arm goes (sent all the way to something a
  // stride off, the arm was straight two frames after it set out)
  function pickTo(c, sh) {
    _pk.set(c.pickAt[0], c.pickAt[1] + PICK_UP, c.pickAt[2]).sub(sh); const l = _pk.length(), mx = D.UA + D.FA;
    if (l > mx) _pk.multiplyScalar(mx / l); return _pk.add(sh);
  }
  // Where a hand or a foot is to be (x), when it turns out to be somewhere else from one step to the next, both against the
  // body (at) and over the ground: more than 12 cm from where it was heading is carried (jx, jy, jz) and let go over a tenth of
  // a second or so. Once, and then whatever it is doing now is how it goes (jw). on: false while it has to be exactly where it
  // is put (a blow: where a blade goes decides what it hits).
  function carry(o, x, at, dt, on) {
    const nx = x.x - at.x, ny = x.y - at.y, nz = x.z - at.z;
    if (o.n > 1) {
      const ax = nx - o.x - o.vx, ay = ny - o.y - o.vy, az = nz - o.z - o.vz, bx = ax + at.x - o.px - o.qx, by = ay + at.y - o.py - o.qy, bz = az + at.z - o.pz - o.qz, a = Math.hypot(ax, ay, az);
      if (on && !o.jw && a > 0.12 && a < 1.2 && Math.hypot(bx, by, bz) > 0.12) { o.jx -= ax; o.jy -= ay; o.jz -= az; o.jw = true; }
      else { o.jw = false; o.vx = nx - o.x; o.vy = ny - o.y; o.vz = nz - o.z; }
      o.qx = at.x - o.px; o.qy = at.y - o.py; o.qz = at.z - o.pz;
    } else { o.n = (o.n || 0) + 1; o.vx = o.vy = o.vz = o.qx = o.qy = o.qz = o.jx = o.jy = o.jz = 0; }
    o.x = nx; o.y = ny; o.z = nz; o.px = at.x; o.py = at.y; o.pz = at.z;
    if (!on) { o.jx = o.jy = o.jz = 0; return; }
    const k = Math.exp(-15 * dt); o.jx *= k; o.jy *= k; o.jz *= k; x.x += o.jx; x.y += o.jy; x.z += o.jz;
  }
  // Going up a step (the stone in the middle, a rock, a log): entity.js puts them on top in one simulation step, up to 55 cm,
  // which threw the whole body, and the camera with it, up half a metre between two frames. What is drawn goes up over about
  // a quarter of a second instead: c.upY, how far below where they are the hips are drawn (0 when nothing is going on), and
  // each foot by itself (f.up, in the feet below), the leading one first. Only what is drawn: pos is never touched.
  function stepUp(c, dt) {
    const rise = c.riseY == null ? 0 : c.pos.y - c.riseY;
    c.riseY = c.pos.y;
    if (rise > 0.12 && rise < 0.9 && c.alive && !c.climb && !c.clWas && c.swimK < 0.3) {
      c.upO = c.upY - rise; c.upT = 0; c.upD = lerp(0.34, 0.23, clamp(Math.hypot(c.vel.x, c.vel.z) / 6, 0, 1));
      for (let i = 0; i < 2; i++) c.fp[i].up = (c.fp[i].up || 0) - rise;
    } else if (Math.abs(rise) >= 0.9 || c.climb) c.upT = 9;
    c.upT += dt; c.upY = c.upT < c.upD ? c.upO * (1 - smooth(0, c.upD, c.upT)) : 0;
    // taking hold of a trunk, and stepping off the top of a climb onto the perch (a pull up on the last holds and a step up
    // onto the limb), go the same way: entity.js puts them there in one step, and the body is drawn going over from where it
    // was, eased over CL.out seconds
    if (!!c.climb !== c.clWas && c.alive && c.clWasP.distanceToSquared(c.pos) < 6 && (c.climb || c.pos.y - c.clWasP.y > 0.3)) { c.outT = 0; c.outO.subVectors(c.clWasP, c.pos).add(c.drO); c.outD = c.climb ? 0.26 : CL.out; c.turnO = c.climb ? HK.angDiff(c.clWasY, c.yaw) : 0; }
    c.clWas = !!c.climb; c.clWasY = c.yaw; c.clWasP.copy(c.pos);
    // drO: how far from where they are the body is drawn, all told, and drP the same a step ago (Rig.draw and the camera go
    // from one to the other between steps)
    c.drP.copy(c.drO); c.drO.set(0, c.upY, 0);
    if (c.outT < c.outD) { c.outT += dt; c.drO.addScaledVector(c.outO, 1 - smooth(0, c.outD, c.outT)); }
    // (and turning to face the trunk: dYaw, which way the body is drawn facing)
    c.dYaw = c.yaw + (c.outT < c.outD ? c.turnO * (1 - smooth(0, c.outD, c.outT)) : 0);
  }
  Rig.solve = function (c, dt) {
    stepUp(c, dt);
    const J = c.J, fr = c.fr, up = c.up, cls = Rig.clsOf(c.item), def = Rig.defOf(c.item), a = c.act, damp = HK.damp;
    c.animT += dt;
    if (c.swimK > 0.01 || c.swimMv > 0) {
      // swimming along or treading water, and the stroke going round: a turn of both arms a little over a second at
      // full speed, slower treading
      const sv = Math.hypot(c.vel.x, c.vel.z);
      c.swimMv = damp(c.swimMv, sv > 0.4 && c.swimK > 0.5 ? 1 : 0, 3.5, dt);
      c.swimPh += dt * lerp(3.4, 5.6 * clamp(sv / 2.3, 0.6, 1.2), c.swimMv);
      if (c.swimPh > 1e4) c.swimPh -= 2 * Math.PI * 1500;
      // (near the edge the bottom holds them up, entity.js keeping them on the ground: the body stays down in the water)
      c.swimDy = c.pos.y <= HK.World.h(c.pos.x, c.pos.z) + 0.01 ? Math.min(0, HK.World.levelAt(c.pos.x, c.pos.z) - 1.33 - c.pos.y) : 0;
    } else c.swimDy = 0;
    // the next arrow (c.rlP, 0 to 1: from a loose to the next arrow on the string, BOW_RL long; see bowKey). A loose that
    // shot starts it over (c.rlD: how far the string was drawn); one that let the string down without shooting (drawn
    // less than 0.22) leaves the arrow on. It goes three times as fast once a new draw has begun, so the arrow is on the
    // string before it can fly. Raising a bow with nothing on the string (c.nockd) starts it at the reach.
    if (c.item === 'bow') {
      if (a.type === 'draw') c.drawKL = c.drawK;
      const p0 = c.rlP;
      if (a.type === 'loose' && c.rlA !== a) {
        c.rlA = a;
        if (c.drawKL > 0.22) { c.rlD = c.drawKL; c.rlP = 0; c.nockd = false; }
        c.drawKL = 0;
      } else if (c.rlP < 1) c.rlP = Math.min(1, c.rlP + dt / BOW_RL * (a.type === 'draw' ? 3 : 1));
      else if (!c.nockd && c.arrowsN > 0 && c.bowK > 0.3) { c.rlD = 0; c.rlP = BOW_FT; }
      if (p0 < BOW_NOCK && c.rlP >= BOW_NOCK && c.arrowsN > 0) c.nockd = true;
    }
    const sy = Math.sin(c.dYaw), cy = Math.cos(c.dYaw);
    F.set(sy, 0, cy); R.set(-cy, 0, sy);
    // ---- the last one standing (WIN): no longer wary of anything; the celebration starts once they stand still ----
    const MT = HK.Match, won = c.alive && !!MT && MT.phase === 'end' && MT.winner === c.id;
    if (!won) { c.winS = -1; c.winT = -1; c.winK = 0; c.winUp = 0; c.winOk = false; }
    else {
      c.winS = (c.winS == null || c.winS < 0 ? 0 : c.winS) + dt;
      c.winOk = c.grounded && !c.sleeping && c.lieK < 0.2 && c.swimK < 0.2 && c.climbK < 0.2 && a.type === 'idle' && c.moveAmt < 0.3;
      if (c.winT >= 0) c.winT += dt; else if (c.winOk && c.winS >= WIN.wait) c.winT = 0;
      c.winK = damp(c.winK || 0, c.winOk && c.winT >= 0 && c.winT < WIN.end ? 1 : 0, c.winOk ? 14 : 9, dt);
      c.winUp = c.winT < 0 ? 0 : smooth(0, WIN.up, c.winT) * (1 - smooth(WIN.down, WIN.end, c.winT)) * c.winK;
      c.alertT = 0;
    }
    const cdT = MT && MT.phase === 'count' ? -MT.time() : -1;      // (seconds to the go)
    c.setK = damp(c.setK || 0, c.alive && c.frozen && cdT >= 0 && cdT < SET.lead ? 1 : 0, cdT >= 0 ? 2.4 : 9, dt);
    // ---- how wary they are: the guard stays up for a while after any fighting, or while someone is close ----
    const fighting = FIGHT[a.type] === 1;
    if (fighting) c.alertT = 4.5; else if (c.alertT > 0) c.alertT -= dt;
    c.scanT -= dt;
    if (c.scanT <= 0) { c.scanT = 0.33; if (c.alive && !won && c.alertT < 0.8 && wary(c)) c.alertT = 0.8; c.lookTo = c.isBot && c.alive && !c.sleeping ? (cdT >= 0 ? countLook(c, cdT) : lookFor(c)) : 0; }
    c.lookYaw = damp(c.lookYaw, c.lookTo * (1 - 0.75 * c.combatK), 5, dt);
    // blinking: every few seconds; shut while asleep, and as the body goes down when dead
    c.blinkT -= dt; c.blinkS += dt;
    if (c.blinkT <= 0) { c.blinkT = 1.6 + Math.random() * 4.4; c.blinkS = 0; if (Math.random() < 0.15) c.blinkT = 0.28; }
    const bs = c.blinkS, bl = bs < 0.06 ? bs / 0.06 : bs < 0.17 ? 1 - (bs - 0.06) / 0.11 : 0;
    c.blinkK = Math.max(bl, c.alive ? (c.sleeping ? smooth(0.4, 0.9, c.lieK) : 0) : smooth(0.2, 0.8, c.lieK));
    // the face (body.js's morph targets): the mouth opens to gasp when hurt, pant, shout with a heavy cut, chew, and
    // hangs slack in death; a wince knits the brows over narrowed eyes and bares clenched teeth (hurt, winding up a
    // heavy cut, drawing a bow, bracing behind a guard, climbing, burning, poisoned)
    if (c.flinchK > (c.flk0 || 0) + 0.3 || (c.hp0 != null && c.hp < c.hp0 - 3)) c.painT = 0.8;
    c.flk0 = c.flinchK; c.hp0 = c.hp;
    if (c.painT > 0) c.painT -= dt;
    // ---- badly hurt (from 40% of their health down; someone else's comes over the network): they limp on one leg
    // (hurtS, + the right, the same leg for a contender all match), hunch, hold a free hand to their side, breathe hard
    // and look pained. hurtK eases in over a second or two after the blow, and out as they heal.
    c.hurtK = damp(c.hurtK || 0, c.alive && !c.sleeping && c.hp != null ? smooth(0.4, 0.15, c.hp / HK.TUNING.HP) : 0, 1.6, dt);
    // how much stamina they have left (c.stam): known where the contender is simulated; other browsers reckon it from the
    // sprint flag they are sent, spent and got back at the same rates, for the breathing and for catching their breath
    const TN = HK.TUNING;
    if (c.owned) c.stam = c.stamina;
    else {
      if (c.stam == null) c.stam = TN.STAMINA;
      if (c.sprinting && c.alive) { c.stam = Math.max(0, c.stam - TN.STAM_SPRINT * dt); c.stEstT = TN.STAM_DELAY * 0.6; }
      else if (!((c.stEstT = (c.stEstT || 0) - dt) > 0)) c.stam = Math.min(TN.STAMINA, c.stam + TN.STAM_REGEN * dt);
    }
    if (c.stam < WIND.on && c.alive) c.windOn = true; else if (c.stam > WIND.off || !c.alive) c.windOn = false;
    if (c.hurtS == null) c.hurtS = c.look && Math.floor(c.look.seed * 7) % 2 ? 1 : -1;
    let op = 0, wn = 0;
    if (!c.alive) op = 0.55 * smooth(0.1, 0.7, c.lieK);
    else if (c.sleeping) op = 0.14;
    else {
      const pain = c.painT > 0 ? Math.min(1, c.painT / 0.5) : 0, puff = Math.max(clamp((30 - c.stam) / 30, 0, 1), c.windK || 0, 0.7 * smooth(0.55, 1, c.runAmt), 0.6 * c.hurtK);
      wn = Math.max(pain, 0.32 * c.hurtK, 0.6 * (c.hardDip || 0), c.burnT > 0 || c.poison ? 0.6 : 0, c.climb ? 0.3 : 0, a.type === 'guard' ? 0.3 : 0, a.type === 'draw' ? 0.45 : 0, Rig.wraps(a) ? 0.4 : 0);
      op = Math.max(0.45 * pain, puff * (0.3 + 0.14 * Math.sin(c.animT * 6.5)));
      if (a.type === 'attack' && a.w != null) {
        if (a.t < a.w) { if (a.heavy || a.held) wn = Math.max(wn, 0.7 * smooth(0, 0.25, a.t)); }
        else if (a.t < a.w + a.r + 0.12) { op = Math.max(op, a.heavy ? 0.9 : 0.28); if (a.heavy) wn = Math.max(wn, 0.35); }
      } else if (a.type === 'throw' && a.t > (a.w || 0)) op = Math.max(op, 0.4);
      if (a.type === 'eat') op = Math.max(op, 0.18 + 0.2 * Math.sin(c.animT * 15));
      // (the winner's shout as the weapon goes up, WIN)
      if (c.winT > 0) { const sh = c.winK * smooth(0, 0.2, c.winT) * (1 - smooth(1.6, 2.1, c.winT)); op = Math.max(op, 0.8 * sh); wn = Math.max(wn, 0.3 * sh); }
    }
    c.mouthK = damp(c.mouthK || 0, op, 14, dt); c.winceK = damp(c.winceK || 0, wn, 10, dt);
    c.alertK = damp(c.alertK, c.alertT > 0 && c.alive && !c.sleeping ? 1 : 0, 7, dt);
    // ---- a blow thrown with the other hand: the pose is kept mirrored while it plays; and a bow is held in the left
    // hand all the time (LEFTY), so its poses are kept mirrored, and a throw with it is thrown with the left ----
    // (a throw keeps the hand it started with once the weapon has left it, so it ends as it began: a.lefty)
    if (a.type === 'throw' && a.lefty == null) a.lefty = LEFTY[cls] ? 1 : 0;
    const wantMir = (a.type === 'attack' && CLIPS[a.clip] && CLIPS[a.clip].mir ? 1 : 0) ^ (a.type === 'throw' ? a.lefty : LEFTY[cls] ? 1 : 0);
    if (wantMir !== c.mir) { c.mir = wantMir; mirrorPose(up); if (a.from) mirrorPose(a.from); if (a.to) mirrorPose(a.to); }
    const m = c.mir ? -1 : 1;
    // ---- a weapon taken from where it was carried (SWAP): spotted by the thing in hand changing to one that was in
    // the carried set last step ----
    if (c.item !== c.swapItem) {
      const bit = GEAR[c.item];
      c.swapT = bit && (c.swapMask & bit) && c.alive ? 0 : SWAP; c.swapOf = c.item; c.swapItem = c.item;
    }
    c.swapMask = Rig.carryMask(c);
    // into deep water or up a tree a weapon in hand is put away where it is carried (c.stowSw: drawHuman draws it
    // there), so both arms are free to swim or climb, and drawn again on the way out or once up on the perch
    if ((c.swimK > 0.5 || c.climbK > 0.5) && c.alive && GEAR[c.item]) c.stowSw = true;
    else if (c.stowSw && ((c.swimK < 0.2 && c.climbK < 0.2) || !c.alive || !GEAR[c.item])) {
      c.stowSw = false;
      if (c.alive && GEAR[c.item] && c.swimK < 0.2 && c.climbK < 0.2) { c.swapT = 0; c.swapOf = c.item; }
    }
    if (c.swapT < SWAP) {
      const t0 = c.swapT;
      c.swapT += dt;
      if (a.type !== 'idle' || c.lieK > 0.2 || c.swimK > 0.2 || c.climbK > 0.2 || c.bowK > 0.05) c.swapT = SWAP;
      else if (t0 < SW_GRAB * SWAP && c.swapT >= SW_GRAB * SWAP) HK.emit('sfx', GEAR[c.swapOf] & 3 ? 'unsheathe' : 'cloth', J.hips.x, J.hips.y, J.hips.z);
    }
    // ---- wet through after a swim, or slowly out in a stormfront's rain; drying over a minute and a half (body.js
    // darkens and glosses the clothes and hair, and drawHuman lets drops fall from them). Worked out the same way in
    // every browser, from where each contender is.
    if (!((c.rainChk -= dt) > 0)) { c.rainChk = 0.5; c.rainK = HK.Arena && HK.Arena.rainAt && HK.Match ? HK.Arena.rainAt(c.pos.x, c.pos.z, HK.Match.time()) : 0; }
    if (c.swimK > 0.3) c.wetK = Math.min(1, c.wetK + 2 * dt);
    else if (c.rainK > 0.05) c.wetK = Math.min(1, c.wetK + c.rainK * dt / 18);
    else if (c.wetK > 0) c.wetK = Math.max(0, c.wetK - dt / 90);
    dirt(c, a, dt); woundAge(c, dt);
    // ---- the pose ----
    const clipDriven = Rig.actionPose(c, cls, tmpPose), eh = Rig.eatHand(c), wrap = Rig.wraps(a);
    c.eatLK = damp(c.eatLK || 0, eh > 0 ? 1 : 0, 10, dt); c.eatRK = damp(c.eatRK || 0, eh < 0 ? 1 : 0, 10, dt); c.wrapK = damp(c.wrapK || 0, wrap ? 1 : 0, 10, dt);
    // (eating with the other hand, the one not holding the weapon: eatO; or with the leading hand, eatP: nothing in hand,
    // or eating what is in it, never a bow; eatLK and eatRK above are the left and right hands themselves, for body.js)
    const eating = a.type === 'eat' || a.type === 'use', eatO = eh * m > 0, eatP = eating && !eatO && !LEFTY[cls];
    c.upRK = damp(c.upRK || 0, eatP ? 1 : 0, 10, dt);
    // A bandage wound round an arm stays there for the rest of the match (round the left arm when the right hand winds
    // it, the right when the left does). c.band: how much shows on the left and the right, then how much is kept on
    // each: it grows as it is wound and is kept once the winding is done; cut short, it comes off again. Every browser
    // sees the winding, so nothing about it is sent.
    const BD = c.band;
    if (wrap && c.alive) { const arm = eh > 0 ? 1 : 0; c.bandArm = arm; c.bandP = clamp(a.t / (a.dur || 2.2), 0, 1); BD[arm] = Math.max(BD[2 + arm], c.bandP); }
    else if (c.bandArm >= 0) { const arm = c.bandArm; if (c.bandP > 0.9) { BD[2 + arm] = 1; if (c.lodged) c.lodged.length = 0; } BD[arm] = BD[2 + arm]; c.bandArm = -1; }
    const acting = clipDriven || a.type === 'guard' || a.type === 'stagger' || a.type === 'draw';
    if (a.type === 'guard') { guardAim(c); c.gS = damp(c.gS, _ga[0], 16, dt); c.gH = damp(c.gH, _ga[1], 16, dt); }
    else { c.gS = damp(c.gS, 0, 10, dt); c.gH = damp(c.gH, 0, 10, dt); }
    // picking something up: which hand (pickL: the left), where to (somewhere just in front if it isn't known where it
    // lay), and how far down and over to get there (pickP; see PICK). Already holding something, the other hand takes it;
    // something that goes straight into the hand, the hand that will hold it (the left for a bow: LEFTY); otherwise the
    // hand on the side it lies. (pickReach fits the pose as the weapon hand leads, as the rest of the pose is kept: so
    // mirrored, the other way round, for a bow)
    if (a.type === 'pickup' && c.pickSeq !== a.seq) {
      const armed = a.armed != null ? !!a.armed : cls !== 'fist', byL = armed ? m > 0 : a.inHand ? m < 0 : null, sd = byL ? -0.1 : 0.1;
      const at = a.at || [c.pos.x + F.x * 0.45 + R.x * sd, c.pos.y, c.pos.z + F.z * 0.45 + R.z * sd], dx = at[0] - c.pos.x, dz = at[2] - c.pos.z, lr = dx * R.x + dz * R.z;
      c.pickSeq = a.seq; c.pickAt = at; c.pickL = byL != null ? byL : lr < -0.06;
      const po = c.pickL === (m > 0);
      pickReach(armed ? PICK_A : po ? PICK_L : PICK, po ? -1 : 1, lr * m, dx * F.x + dz * F.z, at[1] - c.pos.y, c.crouchK, c.pickP || (c.pickP = new Float64Array(NP)));
    }
    // (it sets off gently and gets there gently, with the hand on it by PICK_GRAB: going most of the way in the first frame,
    // as a plain ease does, threw the head, the shoulders and the arm 20 to 60 cm between two frames)
    c.pickS = clamp((c.pickS || 0) + dt / (a.type === 'pickup' ? PICK_GRAB - 0.01 : -0.24), 0, 1); c.pickK = smooth(0, 1, c.pickS);
    // (the same for the pose below, whatever it is turning into: poseT is how long it has been on its way there)
    const pw0 = a.type + cls; if (c.poseW !== pw0) { c.poseW = pw0; c.poseT = 0; } c.poseT += dt;
    fidget(c, cls, a, dt);
    if (clipDriven) {
      if (a.t < 0.09 && a.type !== 'recoil') mix(a.from, tmpPose, smooth(0, 0.09, a.t), up); else up.set(tmpPose);
    } else {
      let tp = restOf(c, cls), rate = 13;
      if (a.type === 'guard') { tp = guardPose(c, cls, tmpPose); rate = 24; }
      else if (a.type === 'stagger') { tp = STAGGER; rate = 12; }
      else if (eating) { tp = !eatP ? (shouldered(c, cls) && SHOULDER[cls]) || IDLE[cls] || IDLE.item : wrap ? WRAP : EAT; rate = 10; }
      else if (a.type === 'pickup') { tp = c.pickP || PICK; rate = 38; }
      else if (c.pickK > 0.02) rate = 13 - 5 * c.pickK;     // (getting up again from a pickup: down quickly, up less so)
      if (c.winUp > 0.001 && a.type === 'idle') { tp = winPose(c, cls, tp); rate = 20; }
      if (c.setK > 0.001 && cls === 'fist' && a.type === 'idle') { mix(tp, SET_P, c.setK, setP); tp = setP; }
      tgt.set(tp);
      if (a.type === 'eat' || a.type === 'use') {
        // food bobs at the mouth; a bandage goes round and round the arm
        const E = wrap ? WRAP : EAT, w = wrap ? 0.025 : 0, bx = w * Math.cos(c.animT * 9), bf = w * Math.sin(c.animT * 9), bu = wrap ? 0 : Math.sin(c.animT * 9) * 0.03;
        // a weapon in the hand stays down at the side, and the other hand does it instead
        if (eatO) { tgt[LG] = 0; tgt[LR] = -E[HR] - bx; tgt[LU] = E[HU] + bu; tgt[LF] = E[HF] + bf; tgt[LN] = E[LN]; tgt[TW] = -E[TW]; }
        else if (eatP) { tgt[HR] += bx; tgt[HU] += bu; tgt[HF] += bf; }
      }
      if (cls === 'bow' && c.bowK > 0.001) {     // an archer stands side-on, left foot to the target
        // (the pose is kept mirrored, LEFTY: so the turn, the hips and the feet are mirrored here too, as the body stands)
        const k = c.bowK, fl = m > 0 ? FL : FR, fr2 = m > 0 ? FR : FL;
        tgt[TW] += -0.95 * k * m; tgt[HY] += (-0.6 * m - tgt[HY]) * k; tgt[fl] += (0.2 - tgt[fl]) * k; tgt[fr2] += (-0.16 - tgt[fr2]) * k; tgt[SW] += (0.04 - tgt[SW]) * k; tgt[HD] += (0.03 - tgt[HD]) * k;
      }
      if (c.fid) fidgetPose(c, cls, m, tgt);
      const k = 1 - Math.exp(-rate * smooth(0, 0.085, c.poseT) * dt);
      for (let i = 0; i < NP; i++) up[i] += (tgt[i] - up[i]) * k;
    }
    c.combatK = damp(c.combatK, acting ? 1 : 0, 8, dt);
    c.pitchK = damp(c.pitchK, acting ? 0.85 : 0.15, 10, dt);
    // ---- body frame (tilted when lying down or swimming) ----
    // Going to sleep they sit down and then lie back, and getting up they sit up and then stand: sitK (the first half of
    // lieK) takes the hips down to the ground and back behind the feet (sitZ), and backK (the second half) lays the body
    // back onto the ground. A death is a fall instead, the whole body toppling (onto the back, lieSide +1, or the front),
    // except for whoever dies sitting or lying (diedSat, entity.js): they slump back the same way as going to sleep
    // A death on their feet is a fall of its own (deathFall): forward onto the knees and over from them (dF), or back onto
    // the seat and over (dB), which goes like lying back to sleep, only quicker and limp (seat: sitting down and lying back)
    const df = deathFall(c, dt), dF = df.on && df.fwd, dB = df.on && !df.fwd;
    const sleeper = c.lieK > 0 && (c.alive || c.diedSat), seat = sleeper || dB;
    const sitK = sleeper ? smooth(0, 0.5, c.lieK) : dB ? df.a : 0, backK = sleeper ? smooth(0.42, 1, c.lieK) : dB ? df.b - 0.04 * df.land : 0;
    // (falling forward: dPh, the thighs' angle forward from upright as they go over from the knees; and the hips forward
    // of where they stood, sitZ less than nothing: kneeling, and then going over)
    const dPh = dF ? 1.42 * df.b - 0.05 * df.land : 0;
    c.footPt = dF ? smooth(0.2, 0.9, df.a) : 0;
    if (c.alive || c.diedSat || dB) c.sitZ = SIT.back * sitK;
    else if (dF) c.sitZ = -(FALL.kneeF * Math.pow(df.a, 1.5) + D.TH * Math.sin(dPh));
    // (on a slope the body comes down along it: dSl, how steeply the ground rises from under the hips to where the head
    // comes down, and dGy, the ground they are on, from where they stood to under the hips as they come down)
    let dSl = 0, dGy = c.pos.y;
    if (df.on && df.gk > 0) {
      const Wd = HK.World, hx = c.pos.x - F.x * c.sitZ, hz = c.pos.z - F.z * c.sitZ, gH = Wd.support(hx, hz, c.pos.y + 0.4, true), dd = dF ? 0.9 : -0.9;
      dSl = df.gk * Math.atan2(Wd.support(hx + F.x * dd, hz + F.z * dd, c.pos.y + 0.4, true) - gH, 0.9);
      dGy = lerp(c.pos.y, gH, (dF ? df.b : df.a) * df.gk);
    }
    const tilt = (seat ? 1.48 * backK - dSl * backK : dF ? dSl * df.b - 0.12 * df.a * (1 - df.b) - dPh : c.lieK * 1.48 * c.lieSide) - c.swimK * (0.3 + 0.92 * c.swimMv) - WIND.tilt * (c.windK || 0) - LAND.tilt * (c.hardDip || 0);
    const ct = Math.cos(tilt), st = Math.sin(tilt);
    Ub.set(0, ct, 0).addScaledVector(F, -st);
    Fb.copy(F).multiplyScalar(ct); Fb.y += st;
    const mv = c.moveAmt, run = c.runAmt, spd = Math.hypot(c.vel.x, c.vel.z), W = HK.World;
    const bodyMode = Math.max(c.lieK, c.swimK), stand = c.alive && c.grounded && bodyMode < 0.2 && c.climbK < 0.2;
    // ---- feet: the walk cycle when walking; otherwise planted, stepping to where the pose wants them ----
    c.standK = damp(c.standK, stand ? 1 : 0, stand ? 14 : 20, dt);
    c.gaitK = damp(c.gaitK, mv > 0.45 && !(fighting && spd < 2.6) ? 1 : 0, 9, dt);
    c.stillT = spd < 0.3 ? c.stillT + dt : 0;
    const pw = c.standK * (1 - c.gaitK), fp = c.fp;
    // during a blow the feet go straight to where its end wants them, so the step lands with the hit and not after it
    const blow = clipDriven && a.type !== 'recoil' && a.t > a.w - 0.07 && a.t < a.w + a.r, fpose = blow ? CLIPS[a.clip].E : up;
    // Going sideways in the stride the pelvis turns (sB, to the right) toward the way they are going, by up to 40 degrees,
    // and each foot keeps to a line half a stance out along the turned hips, so the leg that crosses over passes in front
    // of the other instead of through it; the chest turns a quarter as far. Going back and to the side the hips turn the
    // other way, so the legs walk backwards in line; somewhere between there and straight sideways the turn has to go
    // through nothing, and is made to do it quickly. (hy: the pelvis turned to the left)
    const gz = c.mvz < 0 ? clamp(1 + 2.83 * c.mvz, -1, 1) : 1, sB = 0.7 * c.mvx * gz * mv * c.gaitK * (1 - c.combatK) * c.standK;
    const fwR = m > 0 ? fpose[FR] : fpose[FL], fwL = m > 0 ? fpose[FL] : fpose[FR], hy = up[HY] * m * c.standK - sB;
    let advL = 0;
    if (blow) advL = (Rig.CLIP_INFO[a.clip].adv || 0) * (a.heavy ? 1.15 : 1) * (1 - clamp((a.t - a.w) / (a.r * 0.85), 0, 1));     // how far the blow has yet to carry the body
    for (let i = 0; i < 2; i++) {
      const s = i ? -1 : 1, f = fp[i], side = s * (0.105 + fpose[SW] + 0.05 * c.crouchK), fw = (i ? fwL : fwR) + advL;
      f.dx = c.pos.x + R.x * side + F.x * fw; f.dz = c.pos.z + R.z * side + F.z * fw; f.dyaw = c.dYaw + hy * 0.6;
      f.err = Math.hypot(f.dx - f.x, f.dz - f.z) + 0.2 * Math.abs(HK.angDiff(f.dyaw, f.yaw));
    }
    if (pw > 0.5 && fp[0].ok) {
      // a foot still in the air when the stride hands over to standing (they stopped mid-stride) comes straight down
      // from the height it is at (dropping it onto where it should stand could drag it a long way just over the ground);
      // if that isn't where it should stand, it takes a proper step there after
      for (let i = 0; i < 2; i++) { const f = fp[i]; if (f.k < 0 && f.lift > 0.004) { f.k = 0; f.fx = f.x; f.fz = f.z; f.fyaw = f.yaw; f.dur = 0.15; f.h = 0; f.l0 = f.lift; } }
      const wi = fp[0].err > fp[1].err ? 0 : 1, w = fp[wi], o = fp[1 - wi];
      if (w.err > 1.3) { for (let i = 0; i < 2; i++) { const f = fp[i]; f.x = f.dx; f.z = f.dz; f.yaw = f.dyaw; f.k = -1; f.lift = 0; } }      // moved a long way at once: just be there
      else if (w.k < 0 && w.err > (blow ? 0.09 : c.stillT > 0.45 ? 0.13 : 0.24) && (o.k < 0 || o.k > 0.6 || w.err > 0.75)) {
        const d = Math.hypot(w.dx - w.x, w.dz - w.z);
        w.k = 0; w.fx = w.x; w.fz = w.z; w.fyaw = w.yaw; w.dur = clamp(0.12 + d * 0.2, 0.13, 0.24) * (spd > 2 ? 0.8 : 1); w.h = clamp(0.035 + d * 0.16, 0.04, 0.13); w.l0 = 0;
      }
      for (let i = 0; i < 2; i++) {
        const f = fp[i];
        if (f.k < 0) continue;
        f.k += dt / f.dur;
        // aim a little ahead of a moving body, so the foot comes down where it should be by then
        const lead = blow ? 0 : Math.max(0, 1 - f.k) * f.dur * 0.85, drop = f.h === 0 && f.l0 > 0, tx = drop ? f.fx : f.dx + c.vel.x * lead, tz = drop ? f.fz : f.dz + c.vel.z * lead, e = smooth(0, 1, f.k);
        f.x = f.fx + (tx - f.fx) * e; f.z = f.fz + (tz - f.fz) * e; f.yaw = f.fyaw + HK.angDiff(f.dyaw, f.fyaw) * e; f.lift = Math.max(Math.sin(Math.PI * Math.min(1, f.k)) * f.h, f.l0 * (1 - e));
        if (f.k >= 1) { f.k = -1; f.lift = 0; f.l0 = 0; if (c.isLocal && f.h > 0.06) HK.emit('footfall'); }
      }
    }
    // ---- the stride: each foot lands a little ahead of the hips and stays where it landed while the body goes over it
    // (it moves back against the body exactly as fast as the body goes, since gait advances with the speed), and leaves
    // the ground well behind with the heel already coming up; then it swings through, lifted (on a sprint the heel kicks
    // up behind), to land again. The share of the stride a foot is down (gb) is most of it walking, a third running and a
    // quarter sprinting, so a run has moments with both feet off the ground. A foot lands as its phase passes a quarter
    // turn (entity.js), with that side's arm swung back.
    // (running, the long strides keep the foot down for a shorter share of each one, centred nearer under the hips, so
    // the leg can reach both ends of it; in the air it kicks up high behind, gLift, the heel coming up toward the seat
    // and highest a third of the way through the swing, gP, then the knee comes through and the foot reaches out to land)
    // (how the legs, arms and body move, jg: from a walk, 0, to a run, 1, and sk: to a sprint, follows the speed over a
    // sixth of a second or so, so turning back or stopping short doesn't snap a knee straight in one frame; the stride's
    // timing and span keep to the speed itself)
    // Wading (c.wadeD: how deep the water is where they stand, in metres, below 0 dry; eased over a sixth of a second
    // or so). In the shallows, up to the knees (wS), each foot comes up out of the water as it swings through, the knee
    // up in front, and comes down into it at the end; deeper, up the thighs to the waist (wDp), they push through it
    // instead, in a walk even at a running pace, leaning into it, the shoulders turning with each step and the arms held
    // up over the water. (Splashes and rings on the water: wadeFx.)
    const wLv = W.levelAt(c.pos.x, c.pos.z), wdep = c.alive && !c.climb ? wLv - c.pos.y : -1;
    c.wadeD = c.wadeD == null ? wdep : damp(c.wadeD, wdep, 6, dt);
    const wS = smooth(0.05, 0.25, c.wadeD) * (1 - smooth(0.55, 0.85, c.wadeD)), wDp = smooth(0.45, 0.95, c.wadeD);
    c.gSpd = damp(c.gSpd, spd, 7, dt);
    const wk = Math.max(1 - clamp((spd - 2) / 2.3, 0, 1), wDp), gL = c.stepL || 0.92, sk = clamp((spd - 4.3) / 2.4, 0, 1);
    const jg = clamp((c.gSpd - 2) / 2.3, 0, 1) * (1 - 0.85 * wDp), skS = clamp((c.gSpd - 4.3) / 2.4, 0, 1);
    const gb = spd < 4.3 ? lerp(0.27, 0.6, wk) : lerp(0.27, 0.2, sk), gR = lerp(lerp(0.4, 0.36, sk), 0.45, wk);
    const gHeel = mv * lerp(0.03, lerp(0.09, 0.12, skS), jg) * (1 - 0.5 * c.crouchK);
    let gLift = mv * (jg < 1 ? lerp(0.05, 0.25, jg) : lerp(0.25, 0.38, skS)) * (1 - 0.6 * c.crouchK);
    // (and stays up as the knee comes through, gQ, so the leg reaching out to land is still bent, and comes down onto the
    // ground in the last tenth of the swing; gE: how much sooner than a plain ease the foot sets off forward, less running,
    // or it would reach far out in front and come back to land)
    let gP = lerp(1, lerp(0.62, 0.75, skS), jg), gQ = lerp(1, lerp(0.75, 0.55, skS), jg);
    const gE = 0.6 * (1 - 0.7 * jg);
    // (wading in the shallows the foot comes up clear of the water, by up to 36 cm, highest later in the swing, with the
    // knee up in front, and stays up until it comes down into the water at the end)
    if (wS > 0.001) { gLift = lerp(gLift, mv * Math.min(0.36, (c.wadeD + 0.1) * (1 + 0.2 * jg)) * (1 - 0.6 * c.crouchK), wS); gP = lerp(gP, 1.2, wS); gQ = lerp(gQ, 0.6, wS); }
    // That holds while the speed stays the same; starting, stopping and turning change the stride under a foot that is
    // down, so (standing, with the stride having any say) a foot keeps to the spot where it came down (gm 1: gx, gz) for
    // as long as the stride has it down, and when it lifts, how far that is from where the stride would have lifted it
    // is carried into the swing and fades out over most of it (gm 2: ox, oz, gone 60% of the way on from gv, or a quarter
    // of a second on, gt, if the stride slows so much that the swing hardly goes on). Standing still or in the air this
    // is forgotten, and when the stride starts again it takes each foot from where it is shown (ft, last frame's), so a
    // foot that is down stays there and one the stride has in the air sets off from there. Remembering starts once the
    // stride has a tenth of the say and only stops when it has none to speak of (a stop lets go of a foot left behind
    // where the stride has no say to make it jump).
    if (!stand || pw > 0.995) c.gKeep = false; else if (pw < 0.9) c.gKeep = true;
    const keep = c.gKeep;
    // Setting off from standing, the stride starts from where the feet are: the foot further back along the way they are
    // going has just lifted and swings through, and the other stays down while the body goes over it (if the phase were
    // left where it stopped, a foot the stride has down could be left far behind and drag the hips down after it). It is
    // set only while they are barely moving, when the arms' swing, which follows the same phase, is too small to jump.
    if (stand && !keep && pw > 0.9 && mv > 0.02 && mv < 0.3) {
      const mx = R.x * c.mvx + F.x * c.mvz, mz = R.z * c.mvx + F.z * c.mvz, leftBack = (J.ftR.x - J.ftL.x) * mx + (J.ftR.z - J.ftL.z) * mz > 0;
      c.gait = 2 * Math.PI * (Math.floor(c.gait / (2 * Math.PI)) + gb + 0.2 * (1 - gb) + 0.25) - (leftBack ? Math.PI : 0);
    }
    // In the air off a run, a leap: the stride's phase stops going round with the speed (entity.js) and is brought here,
    // only ever forward and no faster than one and a half times a running stride, to where one foot has just pushed off
    // behind and the other swings through in front with its knee up; as they come down it goes on to where that foot
    // reaches out ahead to land on, so they come down onto it and run on. Not off a walk (its stride never has both feet
    // off the ground): there the legs hold where they were. leapF: which foot leads (0 the right), the one nearer to it
    // as they take off; a foot a little past it already counts as there (it holds), so a leg that is already out in front
    // stays in front instead of the legs swapping over.
    if (!stand && c.alive && !c.climb && !c.swimming && c.airK > 0.01 && mv > 0.3 && gb < 0.4) {
      const ut = lerp(gb + 0.55, 0.96, clamp(-c.vel.y / 5.6, 0, 1)), uR = c.gait / (2 * Math.PI) - 0.25;
      const togo = u => { const d = ((ut - u) % 1 + 1) % 1; return d > 0.85 ? 0 : d; };
      if (c.leapF < 0) c.leapF = togo(uR) <= togo(uR + 0.5) ? 0 : 1;
      const d = togo(uR + 0.5 * c.leapF);
      if (d > 0) c.gait += Math.min(d, 0.75 * spd * dt / gL) * 2 * Math.PI;
    } else if (stand) c.leapF = -1;
    // In the air the feet draw up (airLift: up to 16 cm, easing in as they leave the ground); coming down they reach for
    // what they will land on (the ground, a rock, a limb) over the last 0.3 s before they get there (by how fast they are
    // falling and how far they have to go), so they land on their feet rather than with them tucked up, hanging over the
    // ground until airK fades.
    let airLift = 0;
    if (!stand && c.airK > 0.001) {
      const room = Math.max(0, c.pos.y - W.support(c.pos.x, c.pos.z, c.pos.y)), tl = c.vel.y < -0.1 ? room / -c.vel.y : 9;
      airLift = Math.min(0.16 * smooth(0, 1, c.airK) * smooth(0.04, 0.3, tl), room);
    }
    // (limping, hurtK: the hurt leg, hurtS, is down for a shorter share of each stride and the good one for a longer one,
    // so the good leg steps through quickly to take the weight off the hurt one, which swings through stiffly, its knee
    // and heel coming up less; limpD: how far the hurt leg is through its time down, for the dip onto it)
    let gComp = 0, limpD = 0;
    const gLim = 0.1 * c.hurtK * lerp(1, 0.5, jg);
    const ex = R.x * c.mvx + F.x * c.mvz, ez = R.z * c.mvx + F.z * c.mvz, el = Math.hypot(ex, ez), gT = 2 * gL * mv;     // the way they are going; how far the body goes per turn of a foot's phase
    // (landing this frame, where a foot was last frame is a frame behind: it was going along with the body)
    const lx = stand && !c.wasStand ? c.vel.x * dt : 0, lz = stand && !c.wasStand ? c.vel.z * dt : 0;
    for (let i = 0; i < 2; i++) {
      const s = i ? -1 : 1, f = fp[i], ft = i ? J.ftL : J.ftR, mem = keep && f.ok, hurtL = s === c.hurtS;
      // this foot's share of the stride down, and the span it is down for: as far ahead of the hips it lands, as far
      // behind them it lifts
      const gbF = gb + (hurtL ? -gLim : gLim), gSpan = 2 * gbF * gL * mv, gaf = gSpan * gR, gab = gSpan - gaf, gst = hurtL ? 1 - 0.55 * c.hurtK : 1;
      // the line the foot keeps to: half a stance out to its side along the hips (turned going sideways, sB) (lnx, lnz:
      // the line's offset to the right and forward)
      const sw = s * (0.105 + 0.05 * c.crouchK + 0.03 * wDp), sf = s * (0.1 * c.airK - 0.03 * c.crouchK);
      const lnx = sw * Math.cos(sB), lnz = sf - sw * Math.sin(sB);
      const ox0 = c.pos.x + R.x * lnx + F.x * lnz, oz0 = c.pos.z + R.z * lnx + F.z * lnz;
      let u = ((c.gait + (s > 0 ? 0 : Math.PI)) / (2 * Math.PI) - 0.25) % 1, along, lift, v = -1, b0 = gbF, rel = false;
      if (u < 0) u += 1;
      if (!mem) f.gm = 0;
      // coming down without going anywhere (a standing jump, a drop), a foot the stride would have in the air is really on
      // the ground: it stays where it landed, like the other one, until they move off or it steps back under them
      else if (f.gm === 0 && !c.wasStand && mv < 0.3) { f.gm = 3; f.gx = ft.x + lx; f.gz = ft.z + lz; f.gu = u; f.gh = 0; }
      // Down or in the air. Remembering, a foot in the air stays in the air until its phase comes round to land, its swing
      // timed from where it lifted (gb0), however the share of the stride a foot is down changes meanwhile (slowing down
      // it grows); a swing also goes on in its own time (gd, a little longer than it would take at the speed it began at,
      // so it only counts when the stride stalls; stopping, no more than 0.4 s: gdE, and all but stopped, three quarters of
      // that), so a foot in the air when they stop or turn back still comes down, and then stays down until its phase
      // comes round (gm 3: early). (Turning back, the stride all but stops and then goes on the other way: a swing done in
      // its own time but not yet in phase used to be carried along over the ground with the body, as if still in the air.)
      // A foot coming down early settles from the height it had (gh, at half a metre a second) instead of dropping to the
      // ground in one frame.
      // A foot down early that the body has gone on and left behind the spot the stride lifts a foot from lifts then (rel,
      // its heel from flat), and so does a foot down in step that has been left more than a few centimetres beyond that
      // spot (turning back, the foot that was in front would stay planted, the leg stretched out behind on tiptoe), both
      // only while they are really going (over 1.2 m/s; stopping, a foot left behind stays put and standing brings it in).
      // So does a foot that is down but has been left well behind where the stride would have it (slowing down keeps it
      // down longer), if it has been down a while, but not while the way they are going swings through nothing as they
      // turn back (el, how much of a way there is), when where the stride would have it jumps about.
      let down = u < gbF, early = false;
      const gdE = f.gm === 2 ? lerp(Math.min(f.gd, 0.4), f.gd, smooth(0.5, 1, spd)) : 1;
      if (f.gm === 2) { b0 = f.gb0; down = u < f.gu - 0.5; if (!down && (f.gt >= gdE || (spd < 1 && f.gt >= 0.75 * gdE))) { down = early = true; f.gh = f.lf; } }
      else if (f.gm === 3) {
        down = true;
        if (u < f.gu - 0.5) f.gm = 1;
        else if (spd > 1.2 && (f.gx - ox0) * ex + (f.gz - oz0) * ez < -gab - 0.05) { down = false; rel = true; b0 = u; f.gl0 = 0; }
        else early = true;
      }
      else if (f.gm === 1 && down) {
        const fa = (f.gx - ox0) * ex + (f.gz - oz0) * ez;
        if ((u > 0.5 * gbF && gaf - gSpan * u / gbF - fa > 0.12 && (spd > 1 || el > 0.9)) || (spd > 1.2 && fa < -gab - 0.08)) { down = false; rel = true; b0 = u; }
      }
      if (down) { const k = Math.min(1, u / gbF); along = gaf - gSpan * k; lift = early ? (f.gh = Math.max(0, f.gh - 0.5 * dt)) : gHeel * gst * smooth(0.55, 1, k); gComp = Math.max(gComp, Math.sin(Math.PI * k)); if (hurtL) limpD = Math.sin(Math.PI * k); }
      else {
        // (where the foot is against the hips, from a swing that eases in and out over the ground: it leaves still, a
        // little quicker than a plain ease so it doesn't trail far behind (not when it lifts early from flat, gl0, when its
        // toe would scuff along the ground), and comes down still, where it will stay; it covers the ground from where the
        // stride leaves it to where it lands, plus however far the body goes meanwhile)
        v = clamp(Math.max((u - b0) / (1 - b0), f.gm === 2 ? f.gv + (1 - f.gv) * f.gt / gdE : 0), 0, 0.999); const e = gE * (f.gm === 2 || rel ? f.gl0 : 1) * v * (1 - v) * (1 - v) + v * v * (3 - 2 * v), bt = (1 - b0) * gT;
        along = -gab + (gSpan + bt) * e - bt * v; lift = (gHeel * (f.gm === 2 || rel ? f.gl0 : 1) * (1 - v) * (1 - v) + gLift * liftB(Math.pow(v, gP), gQ)) * gst;
      }
      t3.set(ox0 + ex * along, c.pos.y, oz0 + ez * along);
      if (mem) {
        const near = Math.hypot(ft.x - c.pos.x, ft.z - c.pos.z) < 1.2;
        if (down) {
          // landing, it stays where it comes down; come down early from a swing, where the stride had it last frame (sx)
          // rather than where it was shown (ft, mixed with standing), so what is shown doesn't jump as standing takes over
          if ((f.gm !== 1 && f.gm !== 3) || Math.hypot(f.gx - c.pos.x, f.gz - c.pos.z) > 1.2) { const fs = early && f.gm === 2; f.gm = early ? 3 : 1; f.gx = fs ? f.sx + lx : near ? ft.x + lx : t3.x; f.gz = fs ? f.sz + lz : near ? ft.z + lz : t3.z; }
          // while standing has most of the say and that foot takes a step, the spot the stride remembers goes with it
          // (else the foot would creep the rest of the way after landing, as the stride's last say fades)
          if (f.k >= 0 && pw > 0.5) { f.gx = f.x; f.gz = f.z; }
          t3.x = f.gx; t3.z = f.gz;
        } else {
          if (f.gm === 1) {
            // lifting: carry how far it is from where the stride would have had it, had it stayed down this frame (not
            // from where its swing has got to); lifted early, from where its swing starts, and from the heel's height
            const b = rel ? 0 : gaf - gSpan * u / gbF - along;
            f.gm = 2; f.ox = f.gx - t3.x - ex * b; f.oz = f.gz - t3.z - ez * b; f.gv = v; f.gt = 0; f.gb0 = b0; f.gd = clamp(1.12 * (1 - v) * (1 - b0) * 2 * gL / Math.max(spd, 1), 0.1, 1.2);
            f.gl0 = rel ? smooth(0.55, 1, u / gbF) : 1;
            if (rel) lift = gHeel * f.gl0;
          }
          else if (f.gm !== 2) { f.gm = 2; f.ox = near ? ft.x + lx - t3.x : 0; f.oz = near ? ft.z + lz - t3.z : 0; f.gv = v; f.gt = 0; f.gb0 = b0; f.gl0 = rel ? 0 : 1; f.gd = clamp(1.12 * (1 - v) * (1 - b0) * 2 * gL / Math.max(spd, 1), 0.1, 1.2); }
          f.gt += dt;
          const fo = 1 - Math.max(smooth(f.gv, f.gv + 0.6, v), smooth(0, 0.25, f.gt));
          t3.x += f.ox * fo; t3.z += f.oz * fo;
          // a foot in the air never goes back the way they are going: when they slow down or stop the stride shrinks and
          // its swing's end comes back toward the hips, so the foot stops going forward and comes straight down instead of
          // raking back over the ground
          const bk = (t3.x - f.sx) * ex + (t3.z - f.sz) * ez;
          if (bk < 0 && Math.hypot(t3.x - f.sx, t3.z - f.sz) < 0.6) { t3.x -= ex * bk; t3.z -= ez * bk; }
        }
        f.gu = u;
      }
      f.sx = t3.x; f.sz = t3.z; f.lf = lift;
      if (!f.ok) { f.x = t3.x; f.z = t3.z; f.yaw = f.dyaw; f.k = -1; f.lift = 0; f.ok = true; }
      if (pw > 0.001) { t3.x += (f.x - t3.x) * pw; t3.z += (f.z - t3.z) * pw; lift += (f.lift - lift) * pw; }
      // while the stride has most of the say, the spot the foot will be planted on when they stop follows where it is
      // shown (and so does its height), so handing over either way doesn't make it jump
      if (pw < 0.5) { f.x = t3.x; f.z = t3.z; f.lift = lift; f.yaw = f.dyaw; f.k = -1; }
      if (stand && !c.onPlat) { const gy = W.h(t3.x, t3.z); t3.y = clamp(gy, c.pos.y - 0.28, c.pos.y + 0.28); }
      // (a step, stepUp: a foot over the top of something they can step onto goes up onto it before the body does, and one
      // still behind its edge stays down there until it comes over)
      const gUp = stand ? clamp(W.support(t3.x, t3.z, c.pos.y + 0.02) - t3.y, c.upT < 0.6 ? -0.56 : 0, 0.56) : 0;
      f.up = Math.abs(gUp - (f.up || 0)) < 0.002 ? gUp : damp(f.up || 0, gUp, 15, dt);
      t3.y += D.ANKLE + lift + airLift + f.up;
      // (stopping dead, taking off or being knocked about can still put a foot somewhere else at once)
      carry(f.cy || (f.cy = {}), t3, c.pos, dt, true);
      ft.copy(t3);
    }
    // ---- standing at ease: now and then the weight goes onto one leg ----
    // Only standing still and not on guard; it comes on slowly after they stop and goes at once when they move. Which leg
    // (ws: + the right) wanders slowly, held at either end for several seconds. The hips slide over that foot and the
    // pelvis tips up on that side (the hip joints, tip), so the other knee softens; the shoulders tip the other way.
    const easy = stand && pw > 0.9 && c.stillT > 0.8 && c.setK < 0.1 && c.combatK < 0.15 && c.alertK < 0.5 && c.crouchK < 0.15 && c.hunkK < 0.1 && c.bowK < 0.05 && !blow;
    c.easeK = damp(c.easeK, easy ? 1 : 0, easy ? 1.1 : 8, dt);
    // Standing still and not on guard, the legs straighten: a leg can reach 99.9% of its length instead of 98.5%, and the
    // hips rise 7 mm, so the knee of a leg taking the weight is nearly straight (about 5 degrees) and the other one soft,
    // instead of both bent by 20 degrees or more as if about to sit. Walking, fighting, wary, crouching or drawing a bow
    // they keep the soft knees (and the guards' own hip drop bends them further).
    const tall = stand && pw > 0.9 && c.stillT > 0.2 && c.setK < 0.1 && c.combatK < 0.15 && c.alertK < 0.5 && c.crouchK < 0.15 && c.hunkK < 0.1 && c.bowK < 0.05 && !blow;
    c.tallK = damp(c.tallK, tall ? 1 : 0, tall ? 4 : 10, dt);
    // catching their breath (WIND): it comes on over a second once they stand still, and goes slowly as the breath comes
    // back; moving, acting, on guard or wary, they straighten up at once
    const wind = c.windOn && !c.sprinting && !(won && c.winT < WIN.end) && stand && pw > 0.9 && c.stillT > 0.3 && c.combatK < 0.15 && c.alertK < 0.5 && c.crouchK < 0.15 && c.hunkK < 0.1 && c.bowK < 0.05 && !blow && a.type === 'idle';
    c.windK = c.alive ? damp(c.windK || 0, wind ? 1 : 0, wind ? 3 : c.windOn || c.stillT < 0.3 ? 10 : 2.2, dt) : 0;
    const legX = (D.TH + D.SHIN) * (0.985 + 0.014 * c.tallK), legX2 = legX * legX;
    let ws = 0;
    if (c.easeK > 0.001) { const wt = c.animT * 0.33; ws = c.easeK * lerp(Math.tanh(2.4 * (Math.sin(wt) + 0.6 * Math.sin(wt * 2.37 + 1.7))), -c.hurtS, c.hurtK); }
    const tip = 0.008 * ws;
    // ---- a blow landing: a jolt that peaks 45 ms after it lands and settles back with a small overshoot (flinchK runs
    // down from 1 at flinchR a second), the head a beat behind the body; as hard as flinchA says, and taken most by the
    // part it hit (JOLT_W). The body is thrown back (or forward, hit from behind) and turned and tipped the way the blade
    // was going, the head snaps after it, the guard is knocked open and the knees give a little
    const jT = 1 / (c.flinchR || 4.2), jt = (1 - c.flinchK) * jT, jA = c.flinchK > 0 ? c.flinchA || 1 : 0, jW = JOLT_W[c.flinchP || 0];
    const jolt = jA * joltCurve(jt, jT), joltH = jA * joltCurve(jt - 0.04, jT - 0.04);
    // ---- hips: as high as the pose says, but no higher than the legs can reach (a long step or a wide stance sinks) ----
    // (running, they sink as a foot takes the weight and rise with both feet off the ground; walking, they ride highest over
    // the foot that is down)
    // landing from a jump or a fall the knees give, more the faster they came down: down in a few hundredths of a second
    // and back up over a third of one
    // (how hard: from how far they came down since the top of the jump or the drop, airTop, which for someone simulated
    // elsewhere is steadier than a speed worked out from positions that come in ten times a second; and for them, once
    // they are down on the ground where they are drawn, which can be a moment after the flag says so)
    const landed = stand && (c.owned || c.pos.y - W.support(c.pos.x, c.pos.z, c.pos.y + 0.3) < 0.1);
    if (c.airTop == null || c.climb || c.swimK > 0.3) c.airTop = c.pos.y;
    else if (!landed) c.airTop = Math.max(c.airTop, c.pos.y);
    if (landed && !c.wasStand) {
      const v = Math.sqrt(2 * HK.TUNING.GRAVITY * Math.max(0, c.airTop - c.pos.y)), hs = Math.hypot(c.vel.x, c.vel.z);
      c.landK = clamp((v - 2) / 6, 0, 1); c.landT = 0;
      c.hardK = clamp((v - LAND.v0) / (LAND.v1 - LAND.v0), 0, 1) * lerp(1, 0.3, smooth(2.5, 6, hs)); c.hardH = 1 - smooth(1.5, 3, hs);
    }
    if (landed) c.airTop = c.pos.y;
    c.wasStand = landed; c.landT += dt;
    const landDip = c.landK * (c.landT < 0.06 ? c.landT / 0.06 : 1 - smooth(0.06, 0.4, c.landT));
    // (a hard landing, LAND: cut short by moving off or acting once the knees have taken it)
    if (c.hardK > 0 && c.landT > LAND.down && (mv > 0.3 || a.type !== 'idle' || c.combatK > 0.3)) c.hardK = damp(c.hardK, 0, 8, dt);
    const hardDip = stand && c.hardK > 0.001 ? c.hardK * (c.landT < LAND.down ? smooth(0, LAND.down, c.landT) : 1 - smooth(LAND.hold, LAND.up, c.landT)) : 0;
    c.hardDip = hardDip; c.hardDrop = LAND.drop * hardDip;
    c.hardHand = hardDip * (c.hardH || 0) * smooth(0.02, 0.09, c.landT) * (1 - smooth(LAND.hold, LAND.hold + 0.3, c.landT));
    let hipH = D.HIP - 0.09 * landDip - LAND.drop * hardDip - WIND.drop * c.windK + 0.007 * c.tallK - 0.3 * c.crouchK - 0.19 * c.hunkK + mv * (jg * (0.05 + 0.01 * run) * (0.4 - gComp) - (1 - jg) * 0.012 * (1 - gComp)) - 0.05 * c.airK - up[HD] * c.standK - 0.05 * Math.max(0, jolt) * jW[3] - c.hurtK * (0.012 + 0.045 * mv * limpD * (1 - pw)) * (1 - bodyMode);
    const hipH0 = hipH, hz = up[HZ] * c.standK - WIND.back * c.windK - LAND.back * hardDip, hpx = c.pos.x + F.x * hz + R.x * 0.035 * ws, hpz = c.pos.z + F.z * hz + R.z * 0.035 * ws;
    if (c.standK > 0.5) for (let i = 0; i < 2; i++) {
      const s = i ? -1 : 1, ft = i ? J.ftL : J.ftR, ddx = ft.x - (hpx + R.x * s * D.HIPW), ddz = ft.z - (hpz + R.z * s * D.HIPW);
      const lim = ft.y - c.pos.y - c.upY + 0.04 - s * tip + Math.sqrt(Math.max(0.09, legX2 - ddx * ddx - ddz * ddz));
      // a stride never drags the hips down far: the leg just stretches (or the foot leaves the ground) instead, and
      // nor does a foot left behind as they stop, which steps in once they are standing
      if (lim < hipH) hipH = Math.max(lim, hipH0 - 0.035 - 0.5 * smooth(0.5, 1, 1 - c.gaitK));
    }
    c.hipH = Math.abs(hipH - c.hipH) > 0.5 ? hipH : damp(c.hipH, hipH, 30, dt);
    hipH = seat ? lerp(c.hipH, SIT.hip, sitK) + 0.02 * backK - (dB ? 0.03 * df.knock : 0) : dF ? lerp(c.hipH, FALL.kneeY + D.TH * Math.cos(dPh), df.a) - 0.025 * df.knock : lerp(c.hipH - 0.32 * c.buckleK, 0.17, c.lieK); hipH = lerp(hipH, lerp(0.8, 1.08, c.swimMv) + 0.018 * Math.sin(2 * c.swimPh) + c.swimDy, c.swimK); hipH = lerp(hipH, 0.9, c.climbK);
    // (climbing: where the hands and feet hold the bark, and the hips in close to it)
    const clOn = c.climbK > 0.01 ? climbHolds(c, dt) : (c.cl && (c.cl.ok = false), false);
    J.hips.set(hpx, (df.on ? dGy : c.pos.y) + hipH, hpz).add(c.drO);     // (drO: stepUp)
    if (c.sitZ) J.hips.addScaledVector(F, -c.sitZ);
    if (c.climbK > 0) J.hips.addScaledVector(F, (clOn ? c.cl.shift : -0.12) * c.climbK);
    // ---- pelvis and legs ----
    const chy = Math.cos(hy), shy = Math.sin(hy), pF = fr.pF, pR = fr.pR;
    pF.copy(Fb).multiplyScalar(chy).addScaledVector(R, -shy);
    pR.copy(R).multiplyScalar(chy).addScaledVector(Fb, shy);
    for (let i = 0; i < 2; i++) {
      const s = i ? -1 : 1, f = fp[i], hj = i ? J.hjL : J.hjR, kn = i ? J.knL : J.knR, ft = i ? J.ftL : J.ftR, fd = i ? fr.fL : fr.fR;
      hj.copy(J.hips).addScaledVector(pR, s * D.HIPW).addScaledVector(Ub, -0.04 + s * tip);
      t3.copy(ft);
      // a foot left behind comes up onto its toes
      if (pw > 0.01) { const back = (hj.x - t3.x) * pF.x + (hj.z - t3.z) * pF.z; t3.y += clamp((back - 0.16) * 0.4, 0, 0.09) * pw; }
      if (seat && c.swimK < 0.01) {
        // sitting down, the feet stay where they stand while the hips go down behind them, and slide out a little as the
        // seat reaches the ground, the knees up; lying back, the legs straighten out along the ground (falling back dead,
        // only the leg on df.kv's side does; the other is left bent, its knee falling out to the side)
        const k0 = dB ? smooth(0, 0.5, df.a) : smooth(0, 0.2, c.lieK), sl = smooth(0.5, 1, sitK), lo = smooth(0.15, 0.85, backK) * (dB ? (s === df.kv ? 0.92 : 0.3) : 1);
        const hx = c.pos.x - F.x * c.sitZ, hz = c.pos.z - F.z * c.sitZ;
        const x = lerp(lerp(c.pos.x + R.x * s * 0.11, hx + F.x * SIT.foot + R.x * s * 0.15, sl), hx + F.x * SIT.legs + R.x * s * 0.12, lo);
        const z = lerp(lerp(c.pos.z + R.z * s * 0.11, hz + F.z * SIT.foot + R.z * s * 0.15, sl), hz + F.z * SIT.legs + R.z * s * 0.12, lo);
        t3.x += (x - t3.x) * k0; t3.z += (z - t3.z) * k0; t3.y += (gnd(c, x, z, c.pos.y + 0.3) + lerp(D.ANKLE, 0.075, lo) - t3.y) * k0;
      } else if (dF) {
        // falling forward: the feet slide back a little as the knees go forward and down onto the ground, then stay put,
        // the shins flat behind the knees and the tops of the feet on the ground (c.footPt), while the body goes over
        const kx = c.pos.x + F.x * FALL.kneeF + R.x * s * 0.12, kz = c.pos.z + F.z * FALL.kneeF + R.z * s * 0.12;
        t1.set(kx - F.x * D.SHIN, 0, kz - F.z * D.SHIN); t1.y = gnd(c, t1.x, t1.z, c.pos.y + 0.3) + 0.085;
        t3.lerp(t1, smooth(0, 0.7, df.a));
      } else if (bodyMode > 0.01) {
        // lying, straight out along the body; swimming, a flutter kick two beats to each arm's stroke, or treading
        // water, the feet going round under the hips
        t1.copy(hj).addScaledVector(Ub, -0.85).addScaledVector(Fb, 0.02).addScaledVector(R, s * 0.03);
        if (c.swimK > 0.01) {
          const kick = Math.sin(2 * c.swimPh + (s > 0 ? 0 : Math.PI)) * 0.13, ep = c.swimPh + (s > 0 ? 0 : Math.PI);
          t2.copy(hj).addScaledVector(Ub, -0.84).addScaledVector(Fb, kick + 0.04).addScaledVector(R, s * 0.05);
          _swL.copy(hj).addScaledVector(U, -0.6).addScaledVector(F, 0.15 + 0.08 * Math.cos(ep)).addScaledVector(R, s * (0.12 + 0.07 * Math.sin(ep)));
          t1.lerp(t2.lerp(_swL, 1 - c.swimMv), c.swimK / bodyMode);
          t1.y = Math.max(t1.y, W.h(t1.x, t1.z) + 0.06);
        }
        t3.lerp(t1, bodyMode);
      }
      // (taking hold of a trunk, the feet come over to it with the body as it is drawn: stepUp)
      if (c.climb && c.outT < c.outD) t3.addScaledVector(c.outO, 1 - smooth(0, c.outD, c.outT));
      // climbing, on its hold on the bark (climbHolds: 2 the right foot, 3 the left)
      if (c.climbK > 0.01) {
        if (clOn) t1.copy(c.cl.at[2 + i]); else t1.copy(hj).addScaledVector(Ub, -0.62).addScaledVector(Fb, 0.36).addScaledVector(R, s * 0.05);
        t3.lerp(t1, c.climbK);
      }
      // (getting on or off the bark, or falling off it)
      carry(f.cz || (f.cz = {}), t3, c.pos, dt, c.alive);
      // which way the foot points: the way it was planted, or with the pelvis when it is not carrying weight
      const ky = pw * (1 - bodyMode);
      fd.set(Math.sin(f.yaw) * ky, 0, Math.cos(f.yaw) * ky).addScaledVector(pF, 1 - ky).normalize();
      // (climbing, the toes to the bark, turned out a little, and the knees out to the sides)
      if (clOn) fd.lerp(t1.copy(F).multiplyScalar(0.94).addScaledVector(R, s * 0.34), c.climbK).normalize();
      // (which way the knee bends turns with the leg: a thigh well out in front has its knee above it, not ahead of it. Held
      // straight ahead, it lay along a leg stretched forward out of a crouch, and the knee flipped over from frame to frame)
      const lgF = (t3.x - hj.x) * fd.x + (t3.z - hj.z) * fd.z, lgD = Math.max(0.05, hj.y - t3.y), lgL = Math.hypot(lgF, lgD), lgK = 1 - bodyMode;
      pole.copy(fd).multiplyScalar(lerp(1, lgD / lgL, lgK)).addScaledVector(U, lgK * lgF / lgL).addScaledVector(pR, s * 0.18).addScaledVector(Ub, 0.25 * bodyMode);
      if (seat) pole.lerp(t1.copy(F).addScaledVector(U, 0.8).addScaledVector(R, s * 0.12), dB ? smooth(0, 0.4, df.a) : smooth(0, 0.2, c.lieK));     // (the knees up)
      if (dB && s !== df.kv) pole.lerp(t1.copy(R).multiplyScalar(s * 0.9).addScaledVector(U, 0.45), smooth(0.4, 1, df.b));     // (left bent, falling out to the side)
      if (dF) pole.copy(Fb).addScaledVector(pR, s * 0.12);     // (forward and down onto the ground)
      if (clOn) pole.lerp(t1.copy(R).multiplyScalar(s).addScaledVector(F, 0.1).addScaledVector(U, 0.3), c.climbK);
      ik(hj, t3, D.TH, D.SHIN, pole, kn, ft, 0.995 + 0.004 * c.tallK);
    }
    // ---- spine and chest frame ----
    // Leaning into the speed: a touch forward walking (back a touch walking backwards), more running and most sprinting;
    // well forward over the first strides of speeding up and back a little while braking (the way they are going, so
    // speeding up sideways leans that way); and into a turn. Only in the stride, not fighting; from how the speed and the
    // heading change, smoothed (more for a player seen over the network, whose speed jumps a little with each update,
    // so they don't wobble).
    if (dt > 0) {
      const ag = stand ? c.gaitK * (1 - c.combatK) : 0, k1 = c.owned ? 16 : 8, k2 = c.owned ? 12 : 8;
      const ss = damp(c.pss, spd, k1, dt), at = (ss - c.pss) / dt, th = Math.atan2(c.vel.x, c.vel.z);
      const wv = spd > 0.5 ? HK.angDiff(th, c.pth) / dt : 0;     // how fast the heading turns (to the left, +)
      c.pss = ss; c.pth = th;
      c.accF = damp(c.accF, clamp(at * c.mvz * ag, -30, 30), k2, dt); c.accR = damp(c.accR, clamp((at * c.mvx - ss * wv) * ag, -30, 30), k2, dt);
    }
    let lean = up[LN] + WIND.lean * c.windK + LAND.lean * hardDip + mv * (0.03 * c.mvz + Math.max(0, c.mvz) * (0.1 * jg + 0.09 * run + 0.14 * wDp) * (1 - c.combatK)) + clamp(0.011 * c.accF, -0.1, 0.2) + c.crouchK * (0.3 + 0.14 * mv * Math.max(0, c.mvz)) + 0.16 * c.hunkK - jolt * 0.34 * jW[0] * c.flinchF - c.pitch * 0.22 * c.pitchK - 0.05 * c.kickK + 0.22 * c.buckleK * (1 - c.lieK) + 0.1 * c.hurtK * (1 - 0.6 * c.combatK) * (1 - bodyMode) + 0.45 * Math.sin(Math.PI * sitK) * (1 - backK);
    let tw = up[TW] * m - 0.25 * sB + jolt * 0.3 * jW[0] * c.flinchSide + (-Math.sin(c.gait) * (0.05 + 0.05 * jg + 0.07 * wDp) * mv * (1 - c.combatK) + 0.18 * c.lookYaw * (1 - c.combatK) * (1 - c.lieK)) * (1 - c.swimK) + 0.3 * c.swimK * c.swimMv * Math.sin(c.swimPh - 0.314);
    let rl = up[RL] * m + 0.04 * ws + clamp(0.008 * c.accR, -0.1, 0.1) - jolt * 0.14 * jW[0] * c.flinchSide + c.hurtS * 0.08 * c.hurtK * mv * limpD * (1 - pw) * (1 - bodyMode);
    if (df.on) {
      // a death: falling forward, slumped over the knees, the chest going down onto the ground ahead of the hips (no
      // further over than lying flat along the ground); falling back, a little forward as the seat drops, then limp; and
      // lying a little turned and over to one side
      if (dF) { const pa = 0.12 * df.a * (1 - df.b) + dPh - dSl * df.b; lean = Math.min(pa + 0.45 * df.a + 0.1 * df.knock, Math.PI / 2 + 0.04 - dSl * df.b) - pa; }
      else lean = 0.2 * Math.sin(Math.PI * sitK) * (1 - backK) - 0.05 * df.land;
      tw = 0.08 * df.v * df.b; rl = 0.1 * df.v * df.b;
      // (and the killing blow still jolts them, as any other does)
      lean -= jolt * 0.34 * jW[0] * c.flinchF; tw += jolt * 0.3 * jW[0] * c.flinchSide; rl -= jolt * 0.14 * jW[0] * c.flinchSide;
    }
    if (clOn) {
      // climbing: leaning in to the trunk, the shoulders turned and tipped toward the hand that is higher
      const dH = clamp((c.cl.at[0].y - c.cl.at[1].y) / 0.7, -1, 1), k = c.climbK;
      lean = lerp(lean, 0.1, k); tw = lerp(tw, 0.12 * dH, k); rl = lerp(rl, -0.07 * dH, k);
    }
    const cl = Math.cos(lean), sl = Math.sin(lean);
    cu.copy(Ub).multiplyScalar(cl).addScaledVector(Fb, sl);
    cf0.copy(Fb).multiplyScalar(cl).addScaledVector(Ub, -sl);
    const ctw = Math.cos(tw), stw = Math.sin(tw);
    cf.copy(cf0).multiplyScalar(ctw).addScaledVector(R, -stw);
    cr.copy(R).multiplyScalar(ctw).addScaledVector(cf0, stw);
    if (rl !== 0) { const crl = Math.cos(rl), srl = Math.sin(rl); t1.copy(cu); cu.multiplyScalar(crl).addScaledVector(cr, srl); cr.multiplyScalar(crl).addScaledVector(t1, -srl); }
    // breathing: slow at rest, hard when winded. The chest swells and the shoulders rise with it, more than the chest;
    // the neck sinks back by most of it, so the head stays nearly still
    const puff = Math.max(1 - clamp(c.stam / 55, 0, 1), 0.6 * c.hurtK), br = Math.sin(c.animT * (1.7 + 3.4 * puff)) * (1 - bodyMode) * (c.alive ? 1 : 0);
    const brC = br * (0.0025 + 0.0075 * puff), brS = br * (0.002 + 0.003 * puff);
    J.chest.copy(J.hips).addScaledVector(cu, D.SPINE + brC);
    J.shR.copy(J.chest).addScaledVector(cu, D.SH_UP + brS).addScaledVector(cr, D.SH_W);
    J.shL.copy(J.chest).addScaledVector(cu, D.SH_UP + brS).addScaledVector(cr, -D.SH_W);
    J.neck.copy(J.chest).addScaledVector(cu, D.NECK - 0.7 * brC);
    // (swimming along, the neck arches back to keep the chin out of the water)
    if (c.swimK > 0.01) J.neck.addScaledVector(U, 0.06 * c.swimK * c.swimMv);
    // (a gesture's share of where the head looks, FIDGET: eased, so one broken off doesn't snap the head back; and a
    // glance back over the shoulder takes the place of wherever else they were looking)
    const fH = c.fdHs || (c.fdHs = [0, 0, 0]), fT = c.fdH || ZERO3, lkK = c.fid === 'look' ? c.fidK : 0;
    for (let i = 0; i < 3; i++) fH[i] = damp(fH[i], fT[i], 12, dt);
    // head: follows where the character is looking (and snaps back from a blow)
    const hp = df.on ? df.hp + clamp(joltH * 0.34 * jW[1], -0.5, 0.5) * c.flinchF : (clamp(c.pitch * 0.7 + clamp(joltH * 0.34 * jW[1], -0.5, 0.5) * c.flinchF, -0.75, 0.75) - 0.5 * c.buckleK + fH[0] - 0.13 * c.hurtK * (1 - c.combatK) + c.windK * (WIND.head + 0.05 * br) + LAND.head * (c.hardDip || 0) + (c.winHd == null ? WIN.head : c.winHd) * c.winUp + SET.head * c.setK + c.swimK * lerp(0.28, 1.2, c.swimMv)) * (1 - c.lieK), chp = Math.cos(hp), shp = Math.sin(hp);
    fr.hf.copy(Fb).multiplyScalar(chp).addScaledVector(Ub, shp);
    const hyw = df.on ? df.hy + clamp(joltH * 0.3 * jW[1], -0.45, 0.45) * c.flinchSide : (c.lookYaw * (1 - lkK) + fH[1] + clamp(joltH * 0.3 * jW[1], -0.45, 0.45) * c.flinchSide) * (1 - c.lieK) * (1 - c.swimK) * (1 - c.climbK);
    if (Math.abs(hyw) > 0.002) {
      // turned about the body's up axis (from the hips' forward, so the chest's own turn is part of it)
      const ch = Math.cos(hyw), sh = Math.sin(hyw), d = Ub.dot(fr.hf);
      t1.crossVectors(Ub, fr.hf); fr.hf.multiplyScalar(ch).addScaledVector(t1, sh).addScaledVector(Ub, d * (1 - ch));
    }
    fr.hu.copy(Ub).multiplyScalar(chp).addScaledVector(Fb, -shp).lerp(cu, 0.35 * (1 - 0.8 * c.swimK)).normalize();
    // (tipped to one side, rolling the neck: FIDGET)
    if (Math.abs(fH[2]) > 1e-4 && !df.on) { t1.crossVectors(fr.hf, fr.hu); fr.hu.addScaledVector(t1, Math.sin(fH[2])).normalize(); }
    fr.hr.crossVectors(fr.hf, fr.hu).normalize();
    fr.hf.crossVectors(fr.hu, fr.hr).normalize();
    // (hr above is forward x up, which is the character's right)
    J.head.copy(J.neck).addScaledVector(fr.hu, D.HEAD);
    c.eye.copy(J.head).addScaledVector(fr.hu, 0.03);
    // ---- hands ----
    const calm = a.type !== 'attack' && a.type !== 'recoil' && a.type !== 'throw' && a.type !== 'draw' && a.type !== 'loose';     // (carry: not during a blow or a shot)
    const shK = clamp(up[SHO], 0, 1);     // (an axe on the shoulder: SHOULDER)
    // (which hand picks something up, and the other hand's share of eating: pickL and eatLK/eatRK are the left and
    // right hands themselves, and here it goes by the leading hand and the other, the left leading with c.mir)
    const pkO = !!c.pickL === (m > 0), eO = m > 0 ? c.eatLK : c.eatRK;
    const p = clamp(c.pitch, -1.1, 1.1) * c.pitchK * (1 - shK), cp = Math.cos(p), sp = Math.sin(p);
    const hu2 = up[HU] * cp + up[HF] * sp, hf2 = up[HF] * cp - up[HU] * sp;
    const du2 = up[DU] * cp + up[DF] * sp, df2 = up[DF] * cp - up[DU] * sp;
    // the leading hand is the right one, except for a blow thrown with the left
    crP.copy(cr).multiplyScalar(m);
    c.kneeP = c.kneeS = c.plantP = c.plantS = 0;
    const shP = m > 0 ? J.shR : J.shL, elP = m > 0 ? J.elR : J.elL, haP = m > 0 ? J.haR : J.haL, shS = m > 0 ? J.shL : J.shR, elS = m > 0 ? J.elL : J.elR, haS = m > 0 ? J.haL : J.haR;
    // arms swing against the legs (aS: how far forward an arm has swung, -1 to 1); walking nearly straight, the elbows a
    // little bent and the hand coming up a little as it swings forward. Running each arm swings from the shoulder with
    // the elbow bent near a right angle (runArm: the upper arm th off straight down, the forearm a further ph on), the
    // hand coming up to the chest in front and in toward the middle, and back to the hip behind; sprinting the swing
    // is wider and the elbow opens behind and closes in front, the hand pumping up to the chin. (The offsets are from
    // where a hand hangs standing, IDLE's 0.235 out, 0.315 down and 0.07 forward of the chest.) Crouching, the arms
    // come forward and the elbows bend, the hands held low in front for balance, swinging less (snk)
    const snk = c.alive ? c.crouchK * (1 - c.combatK) * (1 - c.bowK) : 0;
    const armA = mv * (1 - c.combatK) * (1 - 0.8 * c.alertK) * (1 - 0.45 * wDp), sg = Math.sin(c.gait) * m;
    // (wading deep, wArmK: the hands are held up over the water, out to the sides a little, the elbows bent and out;
    // only going about, not fighting, drawing a bow or busy with something)
    c.wArmK = damp(c.wArmK || 0, stand && a.type === 'idle' && c.bowK < 0.05 ? wDp * (1 - c.combatK) : 0, 5, dt);
    const wTop = wLv + 0.24;
    const runArm = aS => {
      const th = lerp(-0.1, -0.15, run) + aS * lerp(0.55, 0.8, run), ph = lerp(1.55, 1.65, run) + aS * lerp(0.15, 0.3, run);
      _ra[0] = 0.07 + (0.045 + 0.02 * run) * aS;
      _ra[1] = D.SH_UP + 0.315 - D.UA * Math.cos(th) - D.FA * Math.cos(th + ph);
      _ra[2] = D.UA * Math.sin(th) + D.FA * Math.sin(th + ph) - 0.07;
      return _ra;
    };
    // (armI in toward the middle, armU up, armF forward)
    const armI = aS => armA * jg * runArm(aS)[0];
    const armU = aS => armA * lerp(0.02 + 0.03 * Math.max(0, aS), runArm(aS)[1], jg);
    const armF = aS => armA * lerp(0.2 * aS * (1 - 0.5 * snk), runArm(aS)[2], jg), tuck = 1 - 0.75 * jg * armA;     // (running, the elbows go back, not out)
    c.runArmK = jg * armA;
    // lying down: a sleeper's hands rest on the belly; the dead's lie out on the ground (flung wide as they fall)
    const ar = (c.alive ? 0.16 : 0.28) + 0.22 * c.flingK, au = (c.alive ? -0.42 : -0.36) + 0.14 * c.flingK,
      af = c.alive ? 0.06 + 0.1 * c.lieK : 0.06 * (1 - c.lieK) - 0.07 * c.lieSide * c.lieK;
    const swk = (SWING[cls] || 0.5) * (1 - shK);
    // in the air the arms come up a little, out and forward, for balance, and go back down as they land (airK fading)
    const airA = c.alive ? c.airK * (1 - c.combatK) : 0;
    hand.copy(J.chest).addScaledVector(crP, up[HR] + (0.07 * airA - armI(-sg)) * swk + 0.03 * snk).addScaledVector(cu, hu2 + (armU(-sg) + 0.14 * airA) * swk + 0.1 * snk).addScaledVector(cf, hf2 + (0.05 * airA + armF(-sg)) * swk + 0.15 * snk);
    if (c.kickK > 0.001) hand.addScaledVector(c.kick, c.kickK);
    if (jolt !== 0) hand.addScaledVector(cf, -0.07 * jolt * jW[2] * c.flinchF).addScaledVector(cr, -0.06 * jolt * jW[2] * c.flinchSide).addScaledVector(cu, 0.03 * jolt * jW[2]);
    if (c.pickAt && !pkO && c.pickK > 0.01) hand.lerp(pickTo(c, shP), c.pickK);
    // (sneaking, a weapon in hand is carried flatter, pointing ahead: crouched that low, a sword's tip or a spear's butt
    // would otherwise drag on the ground; a bow stays upright)
    dirW.set(0, 0, 0).addScaledVector(crP, up[DR]).addScaledVector(cu, du2).addScaledVector(cf, df2).addScaledVector(F, cls === 'bow' ? 0 : 0.9 * snk * (1 - shK)).normalize();
    // (and wading deep, a blade is held up out of the water, pointing ahead and up; an axe on the shoulder is already)
    const wkW = c.wArmK * (1 - shK);
    if (wkW > 0.001 && cls !== 'bow' && cls !== 'fist' && cls !== 'item') dirW.addScaledVector(U, 1.1 * wkW).addScaledVector(F, 0.3 * wkW).normalize();
    const wp = c.wp;
    wp.pb0.copy(wp.b0); wp.pb1.copy(wp.b1);
    let fistHit = false;
    c.grip[0] = c.item ? 1 : 0; c.grip[1] = 0; c.sheathK = 0; c.clutchK = 0; c.seatK = 0; wp.sl = 0;
    {
      // the weapon arm (the leading one: the right, or the left with c.mir)
      pole.copy(crP).multiplyScalar(0.3 * tuck).addScaledVector(cu, -0.45).addScaledVector(cf, -0.85 + 0.6 * c.combatK);
      // (an axe on the shoulder: the elbow down in front of the chest, a little out)
      if (shK > 0.001) pole.lerp(_eo.copy(crP).multiplyScalar(0.3).addScaledVector(cu, -0.9).addScaledVector(cf, 0.15), shK);
      // bringing something up to the mouth, or reaching across to wind a bandage round the other arm: the elbow comes
      // down and round in front, not back into the chest
      if (c.upRK > 0.001) pole.lerp(upPole(crP, cu, cf, 1, c.wrapK), c.upRK);
      // a hook or a swinging punch: the elbow up and out, the upper arm level with the shoulder
      if (up[EO] > 0.001) pole.lerp(_eo.copy(crP).addScaledVector(cu, 0.25).addScaledVector(cf, -0.3), clamp(up[EO], 0, 1));
      // (raised over the head for the win, the elbow out to the side)
      if (c.winUp > 0.001 && cls !== 'item') pole.lerp(_eo.copy(crP).multiplyScalar(0.85).addScaledVector(cf, 0.15).addScaledVector(cu, -0.3), c.winUp);
      const limp = sleeper ? smooth(0.35, 0.9, backK) : smooth(0.1, 0.45, Math.max(c.lieK, c.buckleK * 0.9));
      // (sitting down to sleep or getting up, a hand goes back to the ground beside the seat)
      const pk = sleeper ? smooth(0.3, 0.75, sitK) * (1 - limp) : 0;
      if (pk > 0.001) { seatHand(c, m, t2); hand.lerp(t2, pk); pole.lerp(t2.copy(F).multiplyScalar(-0.8).addScaledVector(cr, 0.3 * m).addScaledVector(U, -0.2), pk); }
      c.seatK = Math.max(pk, c.seatK || 0);
      // (asleep, this hand rests on the belly, the elbow out to the side on the ground; the other arm lies beside them)
      if (limp > 0) {
        if (sleeper) { t2.copy(shP).addScaledVector(crP, -0.12).addScaledVector(cu, -0.37).addScaledVector(cf, 0.12); pole.lerp(_eo.copy(crP).addScaledVector(cf, -0.6), limp); }
        else t2.copy(shP).addScaledVector(crP, ar).addScaledVector(cu, au).addScaledVector(cf, af);
        hand.lerp(t2, limp);
      }
      // (catching their breath, an empty hand rests on the knee, and a spear is stood up beside it)
      const wkP = c.item ? 0 : c.windK * (1 - limp);
      if (wkP > 0.001) { hand.lerp(kneeAt(c, m > 0, t2), wkP); pole.lerp(kneePole(m > 0, t2), wkP); }
      else if (cls === 'spear' && c.windK > 0.001) { hand.lerp(spearRest(c, m > 0, t2), c.windK); pole.lerp(kneePole(m > 0, t2), c.windK); }
      // (landing hard, an empty hand goes down to the ground too)
      const hlP = c.item ? 0 : (c.hardHand || 0) * (1 - limp);
      if (hlP > 0.001) { hand.lerp(plantAt(c, m > 0, t2), hlP); pole.lerp(kneePole(m > 0, t2), hlP); }
      c.plantP = hlP;
      c.kneeP = wkP;
      if (df.on) deadArm(c, df, 1, shP, crP, cu, cf, hand, pole);
      if (c.swimK > 0.25) { const k = smooth(0.25, 0.6, c.swimK); swimArm(c, m, shP, _swT, _swP); hand.lerp(_swT, k); pole.lerp(_swP, k); }
      // climbing: on its hold on the bark (climbHolds: 0 the right hand, 1 the left), the elbow out and down
      if (c.climbK > 0.01) {
        const k = smooth(0.05, 0.6, c.climbK);
        if (clOn) t1.copy(c.cl.at[m > 0 ? 0 : 1]); else t1.copy(J.chest).addScaledVector(cu, 0.36).addScaledVector(cf, 0.36).addScaledVector(crP, 0.14);
        hand.lerp(t1, k); pole.lerp(t1.copy(crP).multiplyScalar(0.8).addScaledVector(cu, -0.5).addScaledVector(cf, -0.25), k);
      }
      // taking a weapon from where it was carried (SWAP): to it, along its case, then round to the pose
      _GF.pR = fr.pR; _GF.pF = fr.pF;
      const sw = c.swapT < SWAP && gearAt(c, GEAR[c.swapOf], _GF, _go, _gy, _gz) ? c.swapT / SWAP : -1, gb = GEAR[c.swapOf], hold = SW_HOLD[gb] || 0;
      if (sw >= 0) {
        // a sword: the other hand takes the scabbard just below its mouth as this one reaches the hilt, holds it while
        // the blade comes out and lets go as it clears (the other arm, below; body.js turns the hand to it)
        if (gb === 1) {
          c.sheathK = smooth(0.02, SW_GRAB + 0.04, sw) * (1 - smooth(SW_PULL - 0.02, SW_PULL + 0.22, sw));
          _sh.copy(_go).addScaledVector(_gy, SH_AT); (c.sheathDir || (c.sheathDir = V())).copy(_gy).negate();
        }
        t1.copy(_go).addScaledVector(_gy, hold);
        if (sw < SW_GRAB) hand.lerp(t1, smooth(0, SW_GRAB, sw));
        else hand.lerp(t1.addScaledVector(_gy, -(SW_PULLD[gb] || 0) * smooth(SW_GRAB, SW_PULL, sw)), 1 - smooth(SW_PULL, 1, sw));
        // (a bow, reached for over the left shoulder: the elbow comes up in front, out to the side)
        if (gb === 16) pole.lerp(_eo.copy(crP).multiplyScalar(0.55).addScaledVector(cf, 0.8).addScaledVector(cu, 0.15), smooth(0, SW_GRAB, sw) * (1 - smooth(SW_PULL, 1, sw)));
      }
      // (wading deep, over the water)
      const wa = sw < 0 ? c.wArmK * (1 - limp) * (1 - wkP) * (1 - c.upRK) * (1 - shK) : 0;
      if (wa > 0.001) {
        hand.addScaledVector(crP, 0.08 * wa).addScaledVector(cf, 0.2 * wa);
        if (hand.y < wTop) hand.y += (wTop - hand.y) * wa;
        pole.lerp(_eo.copy(crP).multiplyScalar(0.75).addScaledVector(cu, -0.3).addScaledVector(cf, -0.55), 0.7 * wa);
      }
      carry(c.cyH[m > 0 ? 0 : 1], hand, J.chest, dt, calm);
      ik(shP, hand, D.UA, D.FA, pole, elP, haP);
      // what is in the hand (something being carried stays in the right hand whichever fist is thrown)
      if (m < 0 && cls === 'item') { wp.pos.copy(J.haR); fistHit = true; }
      else {
        wp.pos.copy(haP);
        if (cls === 'fist') wp.dir.subVectors(haP, elP).normalize(); else wp.dir.copy(dirW);
        // (catching their breath, the weapon's point rests on the ground in front, or hangs down toward it if it is too
        // short to reach: not straight down into the ground as the chest leans over; a spear stands upright; and the
        // same for a moment landing hard)
        const rk = Math.max(c.windK, cls === 'spear' ? 0 : c.hardDip || 0);
        if (rk > 0.01 && cls !== 'fist' && cls !== 'bow' && cls !== 'item') {
          if (cls === 'spear') t1.copy(U).addScaledVector(F, 0.1).addScaledVector(R, 0.06 * m);
          else {
            const L = def.b[1], h = Math.max(0.05, haP.y - W.support(haP.x, haP.z, haP.y)), on = L > h;
            t1.copy(F).multiplyScalar(on ? Math.sqrt(L * L - h * h) : 0.35 * L).addScaledVector(R, 0.08 * m).addScaledVector(U, on ? -h : -0.94 * L);
          }
          wp.dir.lerp(t1.normalize(), rk).normalize();
        }
        // (on the shoulder the hand holds the haft near its end, not at its grip, once it is out of the belt if it was
        // just drawn: wp.sl, how far the weapon is drawn and swept further along its length than its grip in the hand)
        wp.sl = SHO_SLIDE * shK * (sw >= 0 ? smooth(SW_PULL, 1, sw) : 1);
      }
      // which way the edge faces: down the swing, or sideways for horizontal cuts
      t1.crossVectors(crP, wp.dir);
      t2.crossVectors(wp.dir, cu).multiplyScalar(up[ED] * m);
      wp.z.copy(t1).multiplyScalar(1 - Math.abs(up[ED])).add(t2);
      if (wp.z.lengthSq() < 1e-4) wp.z.copy(cf);
      wp.z.addScaledVector(wp.dir, -wp.z.dot(wp.dir)).normalize();
      if (cls === 'bow') { wp.z.copy(cf); wp.z.addScaledVector(wp.dir, -wp.z.dot(wp.dir)).normalize(); wp.str.copy(wp.pos).addScaledVector(wp.z, -0.15); }
      if (sw >= SW_GRAB) {
        // in hand: still lying along its case until it is drawn clear, then turning to the pose; a spear or a bow taken
        // by its shaft or limb slides through the hand to its grip
        const k = smooth(SW_PULL, 1, sw);
        t1.copy(_gy).lerp(wp.dir, k);
        if (t1.lengthSq() > 0.04) wp.dir.copy(t1).normalize();
        t2.copy(_gz).lerp(wp.z, k);
        t2.addScaledVector(wp.dir, -t2.dot(wp.dir));
        if (t2.lengthSq() > 0.01) wp.z.copy(t2).normalize(); else wp.z.addScaledVector(wp.dir, -wp.z.dot(wp.dir)).normalize();
        if (hold) wp.pos.addScaledVector(wp.dir, -hold * (1 - smooth(SW_GRAB, SW_PULL + 0.15, sw)));
        if (cls === 'bow') wp.str.copy(wp.pos).addScaledVector(wp.z, -0.15);
      }
    }
    t1.crossVectors(wp.dir, wp.z);
    _m.makeBasis(t1, wp.dir, wp.z);
    wp.quat.setFromRotationMatrix(_m);
    if (fistHit) { t1.subVectors(haP, elP).normalize(); wp.b0.copy(haP).addScaledVector(t1, def.b[0]); wp.b1.copy(haP).addScaledVector(t1, def.b[1]); }
    else { wp.b0.copy(wp.pos).addScaledVector(wp.dir, def.b[0] + wp.sl); wp.b1.copy(wp.pos).addScaledVector(wp.dir, def.b[1] + wp.sl); }
    if (!wp.fresh) { wp.pb0.copy(wp.b0); wp.pb1.copy(wp.b1); wp.fresh = true; }
    // ---- the other arm: free, or on the weapon ----
    {
      const prone = c.lieK > 0.3 || c.swimK > 0.3 || c.climbK > 0.3;
      let lg = prone || !c.item ? 0 : clamp(up[LG], 0, 1);
      const lu2 = up[LU] * cp + up[LF] * sp, lf2 = up[LF] * cp - up[LU] * sp;
      t3.copy(J.chest).addScaledVector(crP, up[LR] + (armI(sg) - 0.07 * airA - 0.03 * snk) * (1 - eO)).addScaledVector(cu, lu2 + (armU(sg) + 0.14 * airA + 0.1 * snk) * (1 - eO)).addScaledVector(cf, lf2 + (armF(sg) + 0.05 * airA + 0.15 * snk) * (1 - eO));
      if (lg > 0.001) {
        // on the weapon, as near the place the pose asks for as this arm can reach
        let gs = up[GS];
        const rg = GRIP[cls];
        tg.copy(wp.pos).addScaledVector(wp.dir, gs);
        if (rg && tg.distanceTo(shS) > ARM) {
          const s0 = clamp(t1.subVectors(shS, wp.pos).dot(wp.dir), rg[0], rg[1]);
          let lo = 0, hi = 1;
          for (let it = 0; it < 6; it++) { const md = (lo + hi) / 2; tg.copy(wp.pos).addScaledVector(wp.dir, gs + (s0 - gs) * md); if (tg.distanceTo(shS) > ARM) lo = md; else hi = md; }
          gs += (s0 - gs) * hi; tg.copy(wp.pos).addScaledVector(wp.dir, gs);
        }
        // the weapon is drawn across the holding hand's palm (body.js's SEAT): this hand goes where the same handle
        // lies across its own (its forearm as it was last step, near enough)
        const S = c.look ? c.look.hand : 1;
        tg.add(seatAt(_s0.subVectors(haP, elP).normalize(), wp.dir, m > 0 ? -1 : 1, S, _s1));
        tg.sub(seatAt(_s0.subVectors(haS, elS).normalize(), wp.dir, m > 0 ? 1 : -1, S, _s1));
        const over = tg.distanceTo(shS) - ARM;
        if (over > 0) lg *= 1 - smooth(0.02, 0.1, over);        // out of reach altogether: let go rather than hold thin air
        t3.lerp(tg, lg);
      }
      c.grip[1] = lg;
      if (c.sheathK > 0.001) {
        // on the scabbard, where its line runs through this hand's palm (thumb toward the hilt)
        tg.copy(_sh).sub(seatAt(_s0.subVectors(haS, elS).normalize(), c.sheathDir, 1, c.look ? c.look.hand : 1, _s1));
        t3.lerp(tg, c.sheathK);
      }
      if (jolt !== 0) t3.addScaledVector(cf, -0.07 * jolt * jW[2] * c.flinchF).addScaledVector(cr, -0.06 * jolt * jW[2] * c.flinchSide).addScaledVector(cu, 0.03 * jolt * jW[2]);
      if (c.pickAt && pkO && c.pickK > 0.01) t3.lerp(pickTo(c, shS), c.pickK);
      // badly hurt, a free hand holds the hurt side: pressed to the front of it, the forearm across it (not while it
      // holds anything, a bow or a weapon held in both hands, steadies a scabbard, fights, eats or picks something up)
      const hk = c.hurtK * (1 - c.winUp) * (1 - lg) * (1 - c.sheathK) * (1 - c.combatK) * (1 - eO) * (pkO ? 1 - c.pickK : 1) * (1 - bodyMode) * (1 - c.climbK);
      const HU = Rig.HURT;
      if (hk > 0.001) { t2.copy(J.chest).addScaledVector(crP, -HU.x).addScaledVector(cu, HU.y).addScaledVector(cf, HU.z); t3.lerp(t2, hk); }
      c.clutchK = hk; c.clutchL = m > 0;      // (body.js turns its palm to the body)
      const wkS = c.windK * (1 - lg) * (1 - hk) * (1 - eO) * (1 - c.sheathK) * (pkO ? 1 - c.pickK : 1);
      if (wkS > 0.001) t3.lerp(kneeAt(c, m < 0, t2), wkS);
      c.kneeS = wkS;
      const hlS = (c.hardHand || 0) * (1 - lg) * (1 - hk) * (1 - eO) * (1 - c.sheathK) * (1 - c.climbK);
      if (hlS > 0.001) t3.lerp(plantAt(c, m < 0, t2), hlS);
      c.plantS = hlS;
      const limpL = sleeper ? smooth(0.35, 0.9, backK) : smooth(0.1, 0.45, Math.max(c.lieK, c.buckleK * 0.9)), pkL = sleeper ? smooth(0.3, 0.75, sitK) * (1 - limpL) : 0;
      if (pkL > 0.001) { seatHand(c, -m, t2); t3.lerp(t2, pkL); }
      c.seatK = Math.max(pkL, c.seatK || 0);
      if (limpL > 0) {
        if (sleeper) t2.copy(shS).addScaledVector(crP, -0.12).addScaledVector(cu, -0.44).addScaledVector(cf, -0.05);
        else t2.copy(shS).addScaledVector(crP, -ar).addScaledVector(cu, au).addScaledVector(cf, af);
        t3.lerp(t2, limpL);
      }
      const clk = c.climbK > 0.01 ? smooth(0.05, 0.6, c.climbK) : 0;
      if (clk > 0) { if (clOn) t2.copy(c.cl.at[m > 0 ? 1 : 0]); else t2.copy(J.chest).addScaledVector(cu, 0.36).addScaledVector(cf, 0.36).addScaledVector(crP, -0.14); t3.lerp(t2, clk); }
      const waS = c.wArmK * (1 - lg) * (1 - hk) * (1 - wkS) * (1 - hlS) * (1 - eO) * (1 - c.sheathK) * (1 - limpL) * (pkO ? 1 - c.pickK : 1);
      if (waS > 0.001) { t3.addScaledVector(crP, -0.08 * waS).addScaledVector(cf, 0.2 * waS); if (t3.y < wTop) t3.y += (wTop - t3.y) * waS; }
      pole.copy(crP).multiplyScalar(-0.3 * tuck).addScaledVector(cu, -0.45).addScaledVector(cf, -0.85 + 0.6 * c.combatK);
      if (waS > 0.001) pole.lerp(t2.copy(crP).multiplyScalar(-0.75).addScaledVector(cu, -0.3).addScaledVector(cf, -0.55), 0.7 * waS);
      if (hk > 0.001) pole.lerp(t2.copy(crP).multiplyScalar(-HU.px).addScaledVector(cf, HU.pz).addScaledVector(cu, HU.py), hk);
      if (wkS > 0.001) pole.lerp(kneePole(m < 0, t2), wkS);
      if (hlS > 0.001) pole.lerp(kneePole(m < 0, t2), hlS);
      if (eO > 0.001) pole.lerp(upPole(crP, cu, cf, -1, c.wrapK), eO);
      if (pkL > 0.001) pole.lerp(t2.copy(F).multiplyScalar(-0.8).addScaledVector(cr, -0.3 * m).addScaledVector(U, -0.2), pkL);
      if (c.winUp > 0.001) pole.lerp(cls === 'fist' || cls === 'item' ? t2.copy(crP).multiplyScalar(-0.85).addScaledVector(cf, 0.15).addScaledVector(cu, -0.3) : t2.copy(crP).multiplyScalar(-0.4).addScaledVector(cu, -0.9).addScaledVector(cf, 0.1), c.winUp);
      if (c.swimK > 0.25) { const k = smooth(0.25, 0.6, c.swimK); swimArm(c, -m, shS, _swT, _swP); t3.lerp(_swT, k); pole.lerp(_swP, k); }
      if (clk > 0) pole.lerp(t2.copy(crP).multiplyScalar(-0.8).addScaledVector(cu, -0.5).addScaledVector(cf, -0.25), clk);
      if (df.on) deadArm(c, df, -1, shS, crP, cu, cf, t3, pole);
      carry(c.cyH[m > 0 ? 1 : 0], t3, J.chest, dt, calm);
      ik(shS, t3, D.UA, D.FA, pole, elS, haS);
    }
    // ---- archery: a bow drawn or aimed (c.bowK; c.aimK, how far the arms are given over to it). Both arms go from
    // wherever the carry above has them (the bow upright in the left hand, walking, wary, hurt...) to where archery
    // wants them, so the bow stays in the left hand all the way up and back down (LEFTY). The string comes back to an
    // anchor at the jaw under the right eye (from the head's own frame, so it stays on the face however they aim); the
    // bow hand is on the arrow's line, as far out as keeps the left arm all but straight (0.545 of its 0.55), its elbow
    // turned out to the side; the drawing elbow goes out behind, at the height of the arrow
    const aimK = c.aimK = cls === 'bow' ? c.bowK * (1 - smooth(0.05, 0.2, c.lieK)) * (1 - smooth(0.2, 0.5, c.climbK)) * (1 - smooth(0.1, 0.4, c.swimK)) : 0;
    if (aimK > 0.001) {
      const k = aimK;
      // (where the carry had the hands, and which way it had the elbows)
      _cL.copy(J.haL); _cR.copy(J.haR); _pL.subVectors(J.elL, J.shL).normalize(); _pR.subVectors(J.elR, J.shR).normalize();
      const ap = clamp(c.pitch, -1.2, 1.2), cap = Math.cos(ap), sap = Math.sin(ap);
      aimF.copy(F).multiplyScalar(cap).addScaledVector(U, sap);
      aimU.copy(U).multiplyScalar(cap).addScaledVector(F, -sap);
      _bA.copy(J.head).addScaledVector(fr.hf, 0.11).addScaledVector(fr.hu, -0.065).addScaledVector(fr.hr, 0.045);
      _bd.copy(_bA).addScaledVector(aimU, -0.05).sub(J.shL);
      const dA = _bd.dot(aimF), disc = dA * dA - _bd.lengthSq() + 0.545 * 0.545;
      t3.copy(_bA).addScaledVector(aimF, clamp(Math.sqrt(Math.max(0, disc)) - dA, 0.45, 0.74)).addScaledVector(aimU, -0.05).lerp(_cL, 1 - k);
      pole.copy(R).multiplyScalar(-0.85).addScaledVector(aimU, -0.45).addScaledVector(aimF, -0.1).normalize().lerp(_pL, 1 - k);
      ik(J.shL, t3, D.UA, D.FA, pole, J.elL, J.haL);
      wp.pos.copy(J.haL);
      // (the bow comes upright as it comes up, its top leaning a little to the right, its belly to the target)
      t1.copy(aimU).multiplyScalar(0.985).addScaledVector(R, 0.17).normalize();
      wp.dir.lerp(t1, k).normalize();
      wp.z.lerp(aimF, k); wp.z.addScaledVector(wp.dir, -wp.z.dot(wp.dir)).normalize();
      // the string at rest is 15 cm behind the grip; drawn, the nock comes back to the anchor (only once the next arrow
      // is on it: c.rlP)
      _bS.copy(J.haL).addScaledVector(wp.z, -0.15);
      const p = c.rlP, on = p >= BOW_NOCK;
      if (on) {
        // the wrist behind and beside the nock: the fingers reach forward round the string (body.js's HOOKAT)
        bowKey(0, c.drawK * smooth(BOW_NOCK, 1, p), t3);
        pole.copy(R).multiplyScalar(0.75).addScaledVector(aimF, -0.55).addScaledVector(aimU, 0.12);
      } else {
        // reloading: the quiver's mouth and its line, where drawHuman draws it
        const bk = -0.15 - (c.hasPack ? 0.11 : 0);
        _bQ.copy(J.chest).addScaledVector(cf, bk).addScaledVector(cr, 0.13).addScaledVector(cu, 0.24);
        _bq.copy(J.chest).addScaledVector(cf, bk).addScaledVector(cr, -0.08).addScaledVector(cu, -0.14);
        _bq.subVectors(_bQ, _bq).normalize();
        // the follow-through, then (with arrows left) up over the shoulder to the quiver, a hold while the fingers close
        // on an arrow, the pull, and round to the string; the elbow goes up for the reach (kq)
        const ft = c.rlD;
        let kq = 0;
        if (p < BOW_FT) bowSeg(0, 1, 1 - (1 - p / BOW_FT) * (1 - p / BOW_FT), 0, ft);
        else if (c.arrowsN <= 0) bowSeg(1, 4, smooth(BOW_FT, BOW_NOCK, p), 0, ft);
        else if (p < BOW_AT) { const u = smooth(BOW_FT, BOW_AT, p); bowSeg(1, 2, u, 0.1, ft); kq = u; }
        else if (p < BOW_PULL) { bowKey(2, ft, t3); kq = 1; }
        else if (p < BOW_OUT) { bowSeg(2, 3, smooth(BOW_PULL, BOW_OUT, p), 0, ft); kq = 1; }
        else { const u = smooth(BOW_OUT, BOW_NOCK, p); bowSeg(3, 4, u, 0.08, ft); kq = 1 - u; }
        t2.copy(R).multiplyScalar(0.75).addScaledVector(aimF, -0.55).addScaledVector(aimU, 0.12);
        pole.copy(U).multiplyScalar(0.85).addScaledVector(cr, 0.35).addScaledVector(cf, -0.1).lerp(t2, 1 - kq);
        // the arrow in the hand points down the quiver to its foot as it comes out (drawHuman shows it once its point is
        // inside, BOW_SHOW), then its point swings out past the right shoulder, clear of the head, and round to the aim
        const u2 = smooth(BOW_OUT, BOW_NOCK, p);
        _bP.copy(_bQ).addScaledVector(_bq, -0.4).sub(t3).normalize();
        wp.arw.copy(_bP).multiplyScalar(1 - u2).addScaledVector(aimF, u2).addScaledVector(R, 0.7 * Math.sin(Math.PI * u2)).normalize();
      }
      t3.lerp(_cR, 1 - k);
      pole.normalize().lerp(_pR, 1 - k);
      ik(J.shR, t3, D.UA, D.FA, pole, J.elR, J.haR);
      wp.str.copy(on && k > 0.6 ? J.haR : _bS);
      c.grip[1] = k;
      // (the right hand has gone to the string, whatever the carry had it doing)
      c.clutchK *= 1 - k; c.kneeS *= 1 - k; c.plantS *= 1 - k;
      t1.crossVectors(wp.dir, wp.z);
      _m.makeBasis(t1, wp.dir, wp.z);
      wp.quat.setFromRotationMatrix(_m);
      wp.b0.copy(wp.pos).addScaledVector(wp.dir, def.b[0]); wp.b1.copy(wp.pos).addScaledVector(wp.dir, def.b[1]);
    }
    fr.R.copy(R); fr.Ub.copy(Ub); fr.Fb.copy(Fb); fr.cr.copy(cr); fr.cu.copy(cu); fr.cf.copy(cf);
    swivel(c, 0, J.shR, J.elR, J.haR, dt); swivel(c, 1, J.shL, J.elL, J.haL, dt); swivel(c, 2, J.hjR, J.knR, J.ftR, dt); swivel(c, 3, J.hjL, J.knL, J.ftL, dt);
    hands(c, cls, a, dt);
  };
  // An elbow or a knee goes round the line from the shoulder to the hand (the hip to the foot) no faster than SWIV radians a
  // second. With the arm nearly along the way its elbow is pushed, that way changes from one side to the other in one frame,
  // and the elbow went 20 to 40 cm with it. c.sw: which way each pointed last step, against the way they face.
  const SWIV = 17, _sv0 = V(), _sv1 = V(), _sv2 = V(), _sv3 = V();
  function swivel(c, i, S, E, H, dt) {
    const w = (c.sw || (c.sw = [V(), V(), V(), V()]))[i], sy = Math.sin(c.dYaw), cy = Math.cos(c.dYaw);
    _sv0.subVectors(H, S); const L = _sv0.length(); if (L < 1e-4) return; _sv0.multiplyScalar(1 / L);
    _sv1.subVectors(E, S); const al = _sv1.dot(_sv0); _sv1.addScaledVector(_sv0, -al); const rad = _sv1.length(); if (rad < 0.004) return; _sv1.multiplyScalar(1 / rad);
    if (w.lengthSq() > 0.5) {
      _sv2.set(-cy * w.x + sy * w.z, w.y, sy * w.x + cy * w.z).addScaledVector(_sv0, -(_sv0.x * (-cy * w.x + sy * w.z) + _sv0.y * w.y + _sv0.z * (sy * w.x + cy * w.z)));
      if (_sv2.lengthSq() > 0.02) {
        _sv2.normalize(); const an = Math.atan2(_sv3.crossVectors(_sv2, _sv1).dot(_sv0), _sv2.dot(_sv1)), mx = SWIV * dt;
        if (Math.abs(an) > mx) { _sv3.crossVectors(_sv0, _sv2); const g = Math.sign(an) * mx; _sv1.copy(_sv2).multiplyScalar(Math.cos(g)).addScaledVector(_sv3, Math.sin(g)); E.copy(S).addScaledVector(_sv0, al).addScaledVector(_sv1, rad); }
      }
    }
    w.set(-cy * _sv1.x + sy * _sv1.z, _sv1.y, sy * _sv1.x + cy * _sv1.z);
  }

  // ------------------------------------------------------------------ animals
  const AN = Rig.ANIMALS = {
    wolf: { len: 0.66, h: 0.6, br: 0.17, headR: 0.115, snout: 0.17, neckF: 0.24, neckU: 0.13, leg: 0.5, tail: 0.42, c: col(0x6d7075), c2: col(0x9a9c9e), dark: col(0x2c2c30) },
    boar: { len: 0.72, h: 0.52, br: 0.27, headR: 0.2, snout: 0.2, neckF: 0.3, neckU: -0.02, leg: 0.36, tail: 0.15, c: col(0x4a3a2e), c2: col(0x5e4b3a), dark: col(0x211a15) },
    deer: { len: 0.82, h: 0.88, br: 0.19, headR: 0.1, snout: 0.15, neckF: 0.26, neckU: 0.45, leg: 0.8, tail: 0.14, c: col(0x9a7448), c2: col(0xc9b08a), dark: col(0x2a2018) },
    // the hunting pack's hounds: a wolf's build, a hand taller, black with a rust-coloured underside
    hound: { len: 0.76, h: 0.7, br: 0.19, headR: 0.125, snout: 0.2, neckF: 0.27, neckU: 0.15, leg: 0.58, tail: 0.46, c: col(0x1c1a1b), c2: col(0x6b3a22), dark: col(0x0c0b0b) },
    // the stampede's wild oxen (arena.js): never a hunted animal, only ever part of the herd. "drop": how far below the
    // head joint the muzzle is (the face points down)
    ox: { len: 1.1, h: 1.36, br: 0.36, headR: 0.2, snout: 0.3, drop: 0.2, neckF: 0.4, neckU: -0.06, leg: 0.95, tail: 0.75, c: col(0x2a1f18), c2: col(0x6b4a30), dark: col(0x120e0c) }
  };
  // the animals' skeletons, bodies and walk are in fauna.js
  Rig.initAnimal = a => HK.Fauna.init(a);
  Rig.solveAnimal = (a, dt) => HK.Fauna.solve(a, dt);

  // ------------------------------------------------------------------ drawing
  // Contenders are skinned meshes (body.js). Three instanced meshes draw everything else that moves with a body: balls
  // (also squashed into packs and animal bodies), straight tubes and tapered tubes. Each part is one instance with its
  // own colour, so every animal, pack and quiver together cost a handful of draw calls.
  let sphIM, sphLoIM, cylIM, tapIM, nS = 0, nL = 0, nC = 0, nT = 0, _flash = 0, _flashE = 0, _lo = false;
  const CAP_S = 700, CAP_L = 2200, CAP_C = 1200, CAP_T = 1000;
  const cDark = col(0x1a1614), cString = col(0xd8cfb8), cLeather = col(0x5a4630), cBelt = col(0x35261a), cLid = col(0x46331f), cShaft = col(0x8a6a44), cFeather = col(0xe6e0d2), cFeatherR = col(0x9a3b2c), cLip = col(0x8f4d42), cBuckle = col(0xb9a26a);
  const WHITE = new THREE.Color(1, 1, 1), _col = new THREE.Color();
  let _scene = null, _d2 = 0;
  Rig.build = function (scene) {
    _scene = scene;
    const mat = new THREE.MeshLambertMaterial({ color: 0xffffff });
    sphIM = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 9), mat, CAP_S);
    sphLoIM = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 5), mat, CAP_L);   // small parts: eyes, ears, joints, hands
    cylIM = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 10, 1, true), mat, CAP_C);
    tapIM = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.7, 1, 1, 10, 1, true), mat, CAP_T);
    for (const im of [sphIM, sphLoIM, cylIM, tapIM]) {
      im.count = 0; im.frustumCulled = false; im.castShadow = true; im.receiveShadow = false; im.matrixAutoUpdate = false;
      im.setColorAt(0, cDark);
      scene.add(im);
    }
  };
  const _mm = new THREE.Matrix4(), _x = V(), _y = V(), _z = V(), _c0 = V(), _c1 = V(), _c2 = V(), _c3 = V(), _off = V(), _pq = new THREE.Quaternion();
  // the quiver's: its line and two ways square to it; an arrow's inner and outer ends, its own line and two ways square to that
  const _qa = V(), _q1 = V(), _q2 = V(), _qi = V(), _qo = V(), _qd = V(), _qp = V(), _qq = V();
  // where the arrows stand in the quiver's mouth (across it, and how much further out each stands)
  const QUIV = [[0, 0, 0], [0.017, 0.009, 1], [-0.015, 0.011, -1], [0.005, -0.017, 0.5], [-0.012, -0.013, -0.5]];
  // the gear of a body hit this instant flashes with it (body.js's B.hit: _flash the brightening in its own colours,
  // _flashE the warm glow of the first frames), brighter, with only a touch of white, so dark leather doesn't go grey
  const tint = c => _flash > 0.01 ? _col.copy(c).multiplyScalar(1 + 0.6 * _flash).lerp(WHITE, 0.3 * _flashE) : c;
  const shift = m => { const e = m.elements; e[12] += _off.x; e[13] += _off.y; e[14] += _off.z; return m; };
  function putBall(c) {
    if (_lo || nS >= CAP_S) { if (nL < CAP_L) { sphLoIM.setMatrixAt(nL, shift(_mm)); sphLoIM.setColorAt(nL++, tint(c)); } }
    else { sphIM.setMatrixAt(nS, shift(_mm)); sphIM.setColorAt(nS++, tint(c)); }
  }
  function ball(p, r, c) { _mm.makeScale(r, r, r).setPosition(p); putBall(c); }
  // a ball squashed along three axes. A ball is the same shape mirrored, but a mirroring matrix turns its faces inside
  // out (it is drawn from the inside, dark and with the body showing through), and a body's right, up and forward
  // (c.fr's cr, cu, cf, which packs use) are such a set of axes: so one axis is turned round when they are.
  const _hd = V();
  function ell(p, x, y, z, sx, sy, sz, c) {
    _x.copy(x).multiplyScalar(sx); _y.copy(y).multiplyScalar(sy); _z.copy(z).multiplyScalar(sz);
    if (_hd.crossVectors(_x, _y).dot(_z) < 0) _x.negate();
    _mm.makeBasis(_x, _y, _z).setPosition(p); putBall(c);
  }
  function limb(a, b, r, c) { if (nC >= CAP_C) return; cylIM.setMatrixAt(nC, shift(G.limbMatrix(a, b, r, _mm))); cylIM.setColorAt(nC++, tint(c)); }
  // a tube that narrows from a (radius r) to b (0.7 r)
  function taper(a, b, r, c) { if (nT >= CAP_T) return; tapIM.setMatrixAt(nT, shift(G.limbMatrix(b, a, r, _mm))); tapIM.setColorAt(nT++, tint(c)); }
  // a tube set by its own axes (y is its length): belts, and with flare = true the skirt of a tunic (wider at the bottom)
  function tube(p, x, y, z, sx, sy, sz, c, flare) {
    _x.copy(x).multiplyScalar(sx); _y.copy(y).multiplyScalar(sy); _z.copy(z).multiplyScalar(sz);
    _mm.makeBasis(_x, _y, _z).setPosition(p);
    if (flare) { if (nT < CAP_T) { tapIM.setMatrixAt(nT, shift(_mm)); tapIM.setColorAt(nT++, tint(c)); } }
    else if (nC < CAP_C) { cylIM.setMatrixAt(nC, shift(_mm)); cylIM.setColorAt(nC++, tint(c)); }
  }
  Rig.limb = limb; Rig.ball = ball;

  // ---- wading: splashes and rings on the water round the legs (within 30 m of the camera)
  // A foot coming down into the water throws up spray, more the faster they are going, and starts a ring spreading over
  // the surface; one coming up out of it sheds drops. Where a leg goes through the surface (up the shin, the thigh, or
  // deeper round the hips) rings spread out, left behind one after another as they go, closer together the faster;
  // going quickly it throws spray up off the front of the leg, and standing still a ring spreads slowly from each leg
  // now and then. All from where the legs are drawn, so everyone online sees the same. (c.wF: whether each foot, the
  // right then the left, was in the water when last drawn, 1 out and 2 in; c.wRT: when that leg's next ring is due)
  function wadeFx(c) {
    const W = HK.World, J = c.J, FX = HK.FX;
    if (!c.alive || !FX.ring || c.swimK > 0.3 || c.climbK > 0.3 || c.lieK > 0.3 || !(c.wadeD > -0.3)) { c.wF = null; return; }
    const st = c.wF || (c.wF = [0, 0]), rt = c.wRT || (c.wRT = [0, 0]), now = c.animT;
    const vx = c.vel.x, vz = c.vel.z, sp = Math.hypot(vx, vz), still = sp < 0.4;
    for (let i = 0; i < 2; i++) {
      const ft = i ? J.ftL : J.ftR, kn = i ? J.knL : J.knR, hj = i ? J.hjL : J.hjR;
      const x = ft.x + _off.x, z = ft.z + _off.z, lv = W.levelAt(x, z);
      if (lv - W.h(x, z) < 0.03) { st[i] = 0; continue; }
      const inW = ft.y + _off.y - D.ANKLE < lv;
      if (st[i] === 1 && inW) {
        const k = clamp(0.35 + 0.2 * sp, 0.35, 1.6);
        FX.burst('wade', x, lv + 0.01, z, vx, k, vz);
        FX.ring(x, lv, z, 0.07, 0.4 + 0.2 * k, 0.9, 0.22 + 0.07 * k);
      } else if (st[i] === 2 && !inW) {
        FX.burst('strokeOut', x, lv + 0.03, z, vx, 0, vz);
        FX.ring(x, lv, z, 0.06, 0.28, 0.6, 0.12);
      }
      st[i] = inW ? 2 : 1;
      // (where this leg goes through the surface: a pale line round it there, and rings spreading from it)
      const fy = ft.y + _off.y, ky = kn.y + _off.y, hy = hj.y + _off.y;
      let px, pz, r0;
      if (fy < lv && ky >= lv) { const u = (lv - fy) / (ky - fy); px = lerp(ft.x, kn.x, u); pz = lerp(ft.z, kn.z, u); r0 = 0.075; }
      else if (ky < lv && hy >= lv) { const u = (lv - ky) / (hy - ky); px = lerp(kn.x, hj.x, u); pz = lerp(kn.z, hj.z, u); r0 = 0.1; }
      else if (hy < lv && i === 0) { px = J.hips.x; pz = J.hips.z; r0 = 0.22; }
      else continue;
      px += _off.x; pz += _off.z;
      FX.collar(px, lv, pz, r0, 0.13 + 0.03 * Math.min(sp, 3));
      if (now < rt[i]) continue;
      if (still) { rt[i] = now + 1.1 + Math.random() * 0.9; FX.ring(px, lv, pz, r0, r0 + 0.45, 1.8, 0.11); continue; }
      rt[i] = now + clamp(0.75 / (0.3 + sp), 0.15, 0.6);
      FX.ring(px, lv, pz, r0, r0 + 0.3 + 0.08 * sp, 0.85, 0.09 + 0.02 * sp);
      if (sp > 2.2 && r0 < 0.15) FX.burst('wake', px, lv + 0.02, pz, vx, 0, vz);
    }
  }

  function drawHuman(c, near) {
    const J = c.J, f = c.fr;
    // ---- the body itself: one skinned mesh per contender (body.js), bent to this step's joints
    let b = c.body;
    if (!b) b = c.body = HK.Locker ? HK.Locker.body(_scene, c) : HK.Body.make(_scene, c.look);
    HK.Body.show(b, near, HK.World.shadows && _d2 < 55 * 55);
    HK.Body.pack(b, near && c.hasPack);       // the pack's shoulder straps (the pack itself is drawn below)
    HK.Body.pose(b, c, _off);
    b.sphere.center.copy(J.chest).add(_off);
    HK.Body.hit(b.mat, c.flashK); _flash = b.mat.userData.hit.value.y; _flashE = b.mat.userData.hit.value.x;
    b.mat.userData.wet.value = c.wetK;
    if (c.dirt) b.mat.userData.dirt.value.fromArray(c.dirt);
    if (c.band) b.mat.userData.band.value.set(c.band[0], c.band[1]);
    HK.Body.wounds(b, c);
    // drops falling from wet clothes, hands and hair (close by, and not while still in the water)
    if (c.wetK > 0.2 && near && c.swimK < 0.2 && c.lieK < 0.5) {
      const now = performance.now();
      if (!(c.dripAt > now)) {
        c.dripAt = now + (70 + Math.random() * 230) / c.wetK;
        const r = Math.random(), a = Math.random() * 6.283;
        if (r < 0.45) _c0.copy(J.hips).addScaledVector(f.Ub, -0.17).addScaledVector(f.pR, Math.cos(a) * 0.17).addScaledVector(f.pF, Math.sin(a) * 0.12);
        else if (r < 0.75) _c0.copy(r < 0.6 ? J.haR : J.haL).addScaledVector(f.Ub, -0.06);
        else _c0.copy(J.head).addScaledVector(f.hu, -0.1).addScaledVector(f.hr, Math.cos(a) * 0.08).addScaledVector(f.hf, -0.05 + Math.sin(a) * 0.03);
        _c0.add(_off);
        HK.FX.burst('drip', _c0.x, _c0.y, _c0.z);
      }
    }
    // swimming along (close by): a splash and its sound where each hand goes into the water, and drops off it as it
    // comes out (c.swU: how far round the stroke was when last drawn)
    if (near && c.alive && c.swimK > 0.6 && c.swimMv > 0.5) {
      const u = c.swimPh / (2 * Math.PI), pu = c.swU != null && Math.abs(u - c.swU) < 0.5 ? c.swU : u;
      c.swU = u;
      for (let i = 0; i < 2; i++) {
        const o = i ? 0.5 : 0, ha = i ? J.haL : J.haR, inW = Math.floor(u + o) > Math.floor(pu + o);
        if (inW || Math.floor(u + o - 0.55) > Math.floor(pu + o - 0.55)) {
          const ly = HK.World.levelAt(ha.x, ha.z);
          HK.FX.burst(inW ? 'stroke' : 'strokeOut', ha.x + _off.x, inW ? ly : Math.max(ly, ha.y + _off.y), ha.z + _off.z, c.vel.x, 0, c.vel.z);
          if (inW) HK.emit('sfx', 'splash', ha.x, ly, ha.z, 0.55);
        }
      }
    } else c.swU = null;
    if (_d2 < 30 * 30) wadeFx(c); else c.wF = null;
    // ---- what is on their back
    if (c.hasPack && !(near && b.pkOwn)) {          // (pkOwn: a pack from the Locker, drawn with its straps; far off, the plain one in its colours)
      _c0.copy(J.chest).addScaledVector(f.cf, -0.2).addScaledVector(f.cu, 0.02); ell(_c0, f.cr, f.cu, f.cf, 0.15, 0.2, 0.1, b.pkA || cLeather);
      _c0.addScaledVector(f.cu, 0.14).addScaledVector(f.cf, -0.005); ell(_c0, f.cr, f.cu, f.cf, 0.142, 0.075, 0.095, b.pkB || cLid);
      if (near) {
        _c0.copy(J.chest).addScaledVector(f.cf, -0.3).addScaledVector(f.cu, -0.06); ell(_c0, f.cr, f.cu, f.cf, 0.085, 0.07, 0.035, cBelt);
      }
    }
    // ---- a quiver slung across the back, its mouth over the right shoulder: a leather case narrowing a little to its
    // capped foot, a darker rim round the mouth (dark inside), and the ends of up to five arrows standing out of it,
    // fanned a little, each a shaft with two crossed vanes and a dark nock
    if (c.arrowsN > 0 && near) {
      const bk = -0.15 - (c.hasPack ? 0.11 : 0);
      _c0.copy(J.chest).addScaledVector(f.cf, bk).addScaledVector(f.cr, 0.13).addScaledVector(f.cu, 0.24);
      _c1.copy(J.chest).addScaledVector(f.cf, bk).addScaledVector(f.cr, -0.08).addScaledVector(f.cu, -0.14);
      _qa.subVectors(_c0, _c1).normalize(); _q1.crossVectors(_qa, f.cf).normalize(); _q2.crossVectors(_qa, _q1);
      taper(_c0, _c1, 0.043, cLeather);
      _c2.copy(_c0).addScaledVector(_qa, -0.035); limb(_c2, _c0, 0.047, cBelt);
      _lo = true;
      _c2.copy(_c0).addScaledVector(_qa, -0.012); ell(_c2, _q1, _qa, _q2, 0.041, 0.004, 0.041, cDark);
      ell(_c1, _q1, _qa, _q2, 0.031, 0.012, 0.031, cBelt);
      const aOut = c.item === 'bow' && ((c.rlP >= BOW_SHOW && c.rlP < BOW_NOCK && c.aimK > 0.3) || (c.nockd && c.rlP >= BOW_NOCK && c.aimK > 0.6)) ? 1 : 0;
      for (let i = 0, n = Math.min(QUIV.length, c.arrowsN - aOut); i < n; i++) {
        const o = QUIV[i];
        _qi.copy(_c0).addScaledVector(_qa, -0.06).addScaledVector(_q1, o[0]).addScaledVector(_q2, o[1]);
        _qo.copy(_c0).addScaledVector(_qa, 0.15 + 0.012 * o[2]).addScaledVector(_q1, o[0] * 1.7).addScaledVector(_q2, o[1] * 1.7);
        limb(_qi, _qo, 0.0045, cShaft);
        _qd.subVectors(_qo, _qi).normalize(); _qp.crossVectors(_qd, _q2).normalize(); _qq.crossVectors(_qd, _qp);
        _c2.copy(_qo).addScaledVector(_qd, -0.045);
        ell(_c2, _qp, _qd, _qq, 0.011, 0.038, 0.0018, cFeather); ell(_c2, _qq, _qd, _qp, 0.011, 0.038, 0.0018, i % 2 ? cFeather : cFeatherR);
        ball(_qo, 0.0055, cDark);
      }
      _lo = false;
    }
    // ---- something being picked up (match.js take): drawn where it lay until the hand gets to it, then, if it isn't
    // what is now in the right hand (drawn below), something small in the hand that took it as it comes up
    const pa = c.act, pk = pa.type === 'pickup' && pa.at && pa.at.length === 7 && pa.got ? pa : null, got = pk && pk.t >= PICK_GRAB;
    if (pk && !got) HK.Items.drawLying(pk.got, _c0.set(pk.at[0], pk.at[1], pk.at[2]), _pq.set(pk.at[3], pk.at[4], pk.at[5], pk.at[6]));
    if (got && !pk.inHand && c.lieK < 0.9 && HK.ITEMS[pk.got].kind !== 'weapon' && HK.ITEMS[pk.got].kind !== 'pack') {
      const sg = c.pickL ? 1 : -1, S = c.look ? c.look.hand : 1, e = HK.Body.handBone(b, sg).elements;
      _x.set(e[0], e[1], e[2]).multiplyScalar(sg).normalize(); _y.set(-e[4], -e[5], -e[6]).normalize(); _z.crossVectors(_x, _y);
      HK.Body.handAt(b, sg, HK.Body.HOLDAT, S, _c2);
      _c0.copy(sg < 0 ? c.J.haR : c.J.haL).add(_c2).add(_off);
      _mm.makeBasis(_x, _y, _z).setPosition(_c0);
      HK.Items.drawAt(pk.got, _mm);
    }
    // ---- what they are holding
    // (while the hand is still reaching for it, it is drawn where it was carried instead: see SWAP; and something just
    // picked up into it is still lying on the ground until the hand gets there; climbing, both hands hold the bark and
    // anything else in hand is out of sight)
    const reaching = c.swapT < SWAP * SW_GRAB;
    if (c.item && c.lieK < 0.9 && !reaching && !(pk && !got && pk.inHand) && !c.stowSw && c.swimK <= 0.5 && c.climbK <= 0.5) {
      const wp = c.wp, I = HK.Items, J = c.J, S = c.look ? c.look.hand : 1;
      // across the palm of the hand that holds it, where the fingers close round it (body.js's SEAT)
      const R2 = wp.pos.distanceToSquared(J.haR) < 1e-6, L2 = !R2 && wp.pos.distanceToSquared(J.haL) < 1e-6;
      if (R2 || L2) HK.Body.handAt(b, R2 ? -1 : 1, HK.Body.SEAT, S, _c2); else _c2.set(0, 0, 0);
      _c0.copy(wp.pos).add(_c2).addScaledVector(wp.dir, wp.sl).add(_off);
      const k = c.act.what === c.item ? bitten(c.act) : 1;
      _mm.compose(_c0, wp.quat, _x.set(k, k, k));
      if (!(HK.Locker && HK.Locker.bow(c, c.item, _mm))) I.drawAt(c.item, _mm);
      if (c.item === 'bow') {
        // the string, from the bow's tips to its middle, or once drawn to the fingers hooked on it (body.js's HOOKAT)
        const h = L2 && c.rlP >= BOW_NOCK ? smooth(0.5, 0.75, c.aimK) : 0;
        HK.Body.handAt(b, -1, HK.Body.HOOKAT, S, _c3).multiplyScalar(h).addScaledVector(_c2, 1 - h).add(wp.str);
        _c1.copy(wp.pos).add(_c2).addScaledVector(wp.dir, 0.64).addScaledVector(wp.z, -0.15); limb(_c1, _c3, 0.004, cString);
        _c1.copy(wp.pos).add(_c2).addScaledVector(wp.dir, -0.64).addScaledVector(wp.z, -0.15); limb(_c1, _c3, 0.004, cString);
        if (c.aimK > 0.6 && c.nockd && c.rlP >= BOW_NOCK) {
          // the arrow, from the string over the knuckles of the hand on the bow
          _y.copy(wp.pos).add(_c2).addScaledVector(wp.dir, 0.05).sub(_c3).normalize(); _x.crossVectors(_y, wp.dir).normalize(); _z.crossVectors(_x, _y);
          _mm.makeBasis(_x, _y, _z); _c0.copy(_c3).addScaledVector(_y, 0.36).add(_off); _mm.setPosition(_c0);
          I.drawAt('arrow', _mm);
        }
        if (c.arrowsN > 0 && c.rlP >= BOW_SHOW && c.rlP < BOW_NOCK && c.aimK > 0.3) {
          // the next arrow, pinched by its nock end in the drawing hand (body.js's HOLDAT), pointing wp.arw
          HK.Body.handAt(b, -1, HK.Body.HOLDAT, S, _c3).add(J.haR);
          _y.copy(wp.arw); _x.crossVectors(_y, Math.abs(_y.y) > 0.95 ? R : U).normalize(); _z.crossVectors(_x, _y);
          _mm.makeBasis(_x, _y, _z); _c0.copy(_c3).addScaledVector(_y, 0.33).add(_off); _mm.setPosition(_c0);
          I.drawAt('arrow', _mm);
        }
      }
    }
    // ---- something eaten or used that isn't what they hold (Rig.eatHand): on the palm of the hand that brings it up
    const eh = Rig.eatHand(c);
    if (eh && c.lieK < 0.9) {
      const a = c.act, S = c.look ? c.look.hand : 1, e = HK.Body.handBone(b, eh).elements, k = bitten(a);
      _x.set(e[0], e[1], e[2]).multiplyScalar(eh).normalize();      // along the hand, to the fingers
      _y.set(-e[4], -e[5], -e[6]).normalize();                       // out of the palm
      _z.crossVectors(_x, _y);
      HK.Body.handAt(b, eh, HK.Body.HOLDAT, S, _c2);
      _c0.copy(eh < 0 ? c.J.haR : c.J.haL).add(_c2).add(_off);
      _mm.makeBasis(_x, _y, _z).scale(_c1.set(k, k, k)).setPosition(_c0);
      HK.Items.drawAt(a.what, _mm);
    }
    // ---- the weapons they carry besides (Rig.carryMask), close enough to make out
    // (and a sword's or knife's empty scabbard or sheath stays on the belt while it is in hand; swimming, the weapon in
    // hand is back where it is carried: c.stowSw)
    const gearOK = c.alive && c.lieK < 0.3 && _d2 < 60 * 60;
    const cm = gearOK ? Rig.carryMask(c) | (reaching ? GEAR[c.swapOf] || 0 : 0) | (c.stowSw ? GEAR[c.item] || 0 : 0) : 0, hb = gearOK && c.item && !reaching && !c.stowSw ? (GEAR[c.item] || 0) & 3 : 0;
    if (cm || hb) carried(c, cm, hb);
    if (c.lodged && c.lodged.length && _d2 < 60 * 60) lodgedDraw(c);
    _flash = _flashE = 0;
  }
  // Weapons in the belt or the pack, other than the one in hand, as bits (GEAR). Someone else's character online has
  // no belt here: theirs comes with their state (net.js), as c.carry.
  const GEAR = Rig.GEAR = { sword: 1, knife: 2, axe: 4, spear: 8, bow: 16 };
  // Taking a weapon from where it was carried (only the look: the switch itself is instant, and anything the contender
  // does cancels it): for the first SW_GRAB of SWAP seconds the open hand reaches for it, then draws it straight out of
  // its case (SW_PULLD metres, until SW_PULL) and brings it round to where the pose holds it. A spear is taken by its
  // shaft at the right hip, and a bow (by the left hand, which holds it: LEFTY) by its upper limb over the left
  // shoulder, lifted up out of the sling (SW_HOLD, along its length from its grip; SW_PULLD less than nothing goes up
  // along it), and they slide through the hand to the grip as they come round. Other browsers do the same when someone's weapon in hand changes to one
  // their carried set (c.carry) had a moment before.
  const SWAP = 0.55, SW_GRAB = 0.28, SW_PULL = 0.62, SW_HOLD = { 8: -0.45, 16: 0.42 }, SW_PULLD = { 1: 0.6, 2: 0.2, 16: -0.12 };
  const _go = V(), _gy = V(), _gz = V(), _GF = { pR: null, pF: null, Ub, cu, cr, cf };
  // where the other hand holds a sword's scabbard as it is drawn: SH_AT metres down it from the hilt's grip, just under
  // the steel at its mouth (items.js)
  const SH_AT = 0.19, _sh = V();
  Rig.carryMask = function (c) {
    if (!c.owned && c.net) return c.carry | 0;
    let m = 0;
    const g = c.belt, p = c.hasPack && c.pack;
    if (g) for (let i = 0; i < g.length; i++) { const s = g[i]; if (s && GEAR[s.type] && !(i === c.sel && s.type === c.item)) m |= GEAR[s.type]; }
    if (p) for (let i = 0; i < p.length; i++) { const s = p[i]; if (s && GEAR[s.type]) m |= GEAR[s.type]; }
    return m;
  };
  // Where a carried weapon (one GEAR bit) sits on the body: o where its grip is, y the way its length runs, z (square to
  // y) the way its edge or its bow's belly faces. f is the body's frame: c.fr when drawing, this step's own while
  // Rig.solve works out the arms (so a weapon being drawn is taken from where it is now). A sword in its scabbard hangs
  // back from the left hip and out from the leg; a knife stands in its sheath at the front of the right hip; an axe goes
  // through the belt behind the right hip, head up, haft down behind the leg; a bow and a spear are slung crossing on
  // the back with both tops over the left shoulder (over the pack, if there is one), the spear outside the quiver.
  const _cy = V(), _cz = V(), _cx = V(), _co = V(), _hu = V(), _hf = V(), _hr = V();
  function gearAt(c, bit, f, o, y, z) {
    const J = c.J, pR = f.pR, pF = f.pF, Ub = f.Ub, back = 0.14 + (c.hasPack ? 0.11 : 0);
    if (bit === 1 || bit === 4) {
      // the sword and the axe hang from the belt by straps, so they keep to the world's up and only turn with the hips:
      // the scabbard angled well back (clear of a running stride, and further back when crouched) and a little out
      // from the leg (at a sprint the leg still passes 6 cm clear of it), the axe more upright with its blade to the back
      _hu.set(0, 1, 0); _hr.set(pR.x, 0, pR.z).normalize(); _hf.set(pF.x, 0, pF.z);
      const hl = _hf.length(), k = Math.min(1, c.crouchK + 0.6 * c.hunkK);
      if (hl < 0.2) return false;
      _hf.multiplyScalar(1 / hl);
      if (bit === 1) {
        y.copy(_hu).multiplyScalar(-0.67 + 0.3 * k).addScaledVector(_hf, -0.74 - 0.35 * k).addScaledVector(_hr, -0.1).normalize();
        o.copy(J.hips).addScaledVector(pR, -0.19).addScaledVector(pF, 0.03).addScaledVector(Ub, 0.04).addScaledVector(y, -0.08);
        // (its flat turned a little out to the back, as a strap at its back edge would leave it, so from behind more of
        // it shows than its edge)
        z.copy(_hf).multiplyScalar(0.94).addScaledVector(_hr, -0.34);
      } else {
        y.copy(_hu).multiplyScalar(0.85 - 0.25 * k).addScaledVector(_hf, 0.45 + 0.35 * k).addScaledVector(_hr, -0.15).normalize();
        o.copy(J.hips).addScaledVector(pR, 0.18).addScaledVector(pF, -0.12).addScaledVector(Ub, 0.04).addScaledVector(y, -0.4);
        z.copy(_hf).negate();
      }
    } else if (bit === 2) {
      y.copy(Ub).multiplyScalar(-0.95).addScaledVector(pF, -0.12).addScaledVector(pR, 0.12).normalize();
      o.copy(J.hips).addScaledVector(pR, 0.15).addScaledVector(pF, 0.1).addScaledVector(Ub, 0.02).addScaledVector(y, -0.06);
      z.copy(pF);
    } else if (bit === 16) {
      y.copy(f.cu).multiplyScalar(0.85).addScaledVector(f.cr, -0.53).normalize();
      o.copy(J.chest).addScaledVector(f.cf, -back).addScaledVector(f.cu, 0.02);
      z.copy(f.cf);
    } else {
      // the spear's tip goes over the left shoulder too, like the bow's top end: the camera looks over the right one
      y.copy(f.cu).multiplyScalar(0.96).addScaledVector(f.cr, -0.28).normalize();
      o.copy(J.chest).addScaledVector(f.cf, -back - 0.06).addScaledVector(f.cu, -0.1).addScaledVector(f.cr, 0.05);
      z.copy(f.cf);
    }
    z.addScaledVector(y, -z.dot(y)).normalize();
    return true;
  }
  const GEAR_ORDER = [1, 2, 4, 16, 8], GEAR_SHAPES = { 1: ['hilt', 'scabbard'], 2: ['khilt', 'sheath'], 4: ['axe'], 8: ['spear'], 16: ['bow', 'bowstring'] };
  // ---- arrows that hit stay in them (Rig.lodge) ----
  // An arrow that strikes a contender stays where it went in, and moves with the part it is in: it is kept in the
  // frame the body's skin uses for that part (body.js's set and chain: the chest, the hips, each upper arm and forearm,
  // thigh and shin), so it moves exactly as the body does there. Its point is kept inside, near the middle of the part,
  // and the shaft stands out the way it came. Not in the head (it glances off), at most LODGE_N each (the oldest goes),
  // and a bandage wound on draws them all out (c.band, above). They stay in the fallen. Every browser lodges its own
  // from the hit it sees or is told of (combat.js, net.js: key, so the same hit isn't lodged twice), so nothing more
  // is sent, and none of it matters to play.
  const LODGE_N = 5, _lP = V(), _lD = V(), _lA = V(), _lB = V(), _lO = V(), _lX = V(), _lY = V(), _lZ = V(), _lS = V(), _lQ = new THREE.Quaternion();
  // part p's frame into _lX, _lY, _lZ and its origin into _lO: 0 the chest, 1 the hips; then the right upper arm and
  // forearm (2, 3), the left (4, 5), the right thigh and shin (6, 7), the left (8, 9): the hit capsules' order (c.caps);
  // and 10 the head. Each frame is the body's left, up and forward as it stands with its arms straight out (the bind
  // pose, body.js), turned with that part
  function partFrame(c, p) {
    const J = c.J, f = c.fr;
    if (p === 0) { _lX.copy(f.cr).negate(); _lY.copy(f.cu); _lZ.copy(f.cf); _lO.copy(J.chest); return; }
    if (p === 1) { _lX.copy(f.pR).negate(); _lY.copy(f.Ub); _lZ.copy(f.pF); _lO.copy(J.hips); return; }
    if (p === 10) { _lX.copy(f.hr).negate(); _lY.copy(f.hu); _lZ.copy(f.hf); _lO.copy(J.head); return; }      // (the head: wounds only)
    const arm = p < 6, R = arm ? p < 4 : p < 8, lower = (p & 1) === 1;
    const A = arm ? (R ? J.shR : J.shL) : (R ? J.hjR : J.hjL), M = arm ? (R ? J.elR : J.elL) : (R ? J.knR : J.knL), C = arm ? (R ? J.haR : J.haL) : (R ? J.ftR : J.ftL);
    if (arm) { _lX.copy(f.cr).negate(); _lY.copy(f.cu); _lZ.copy(f.cf); _lS.copy(f.cr); if (!R) _lS.negate(); }
    else { _lX.copy(f.pR).negate(); _lY.copy(f.Ub); _lZ.copy(f.pF); _lS.copy(f.Ub).negate(); }
    _lA.subVectors(M, A).normalize(); _lQ.setFromUnitVectors(_lS, _lA);
    _lX.applyQuaternion(_lQ); _lY.applyQuaternion(_lQ); _lZ.applyQuaternion(_lQ); _lO.copy(A);
    if (lower) { _lB.subVectors(C, M).normalize(); _lQ.setFromUnitVectors(_lA, _lB); _lX.applyQuaternion(_lQ); _lY.applyQuaternion(_lQ); _lZ.applyQuaternion(_lQ); _lO.copy(M); }
  }
  // an arrow at (px, py, pz), flying (dx, dy, dz), has struck c
  Rig.lodge = function (c, key, px, py, pz, dx, dy, dz) {
    if (!c || !c.J || !c.caps || !c.fr) return;
    const L = c.lodged || (c.lodged = []);
    for (let i = 0; i < L.length; i++) if (L[i].key === key) return;
    _lP.set(px, py, pz); _lD.set(dx || 0, dy || 0, dz || 0);
    if (_lD.lengthSq() < 1e-6) return;
    _lD.normalize();
    // the part it struck: the hit capsule nearest the point (the head's glances off)
    let best = -1, bd = 1e9, bs = 0;
    for (let i = 0; i < c.caps.length; i++) {
      const cp = c.caps[i];
      _lB.subVectors(cp[1], cp[0]);
      const l2 = _lB.lengthSq(), t = l2 > 1e-8 ? clamp(_lA.subVectors(_lP, cp[0]).dot(_lB) / l2, 0, 1) : 0;
      const d = _lA.copy(cp[0]).addScaledVector(_lB, t).distanceTo(_lP) - cp[2];
      if (d < bd) { bd = d; best = i; bs = t; }
    }
    if (best < 1 || bd > 0.35) return;
    // its point: where its line passes nearest the middle of that part, then no further out than half the part's girth
    const cp = c.caps[best];
    _lO.copy(cp[0]).addScaledVector(_lB.subVectors(cp[1], cp[0]), bs);
    _lP.addScaledVector(_lD, _lA.subVectors(_lO, _lP).dot(_lD));
    _lA.subVectors(_lP, _lO);
    if (_lA.length() > cp[2] * 0.45) _lA.setLength(cp[2] * 0.45);
    _lP.copy(_lO).add(_lA);
    // the torso's lower half is the hips'
    const part = best === 1 ? (_lA.subVectors(_lP, c.J.hips).dot(c.fr.Ub) < 0.15 ? 1 : 0) : best;
    partFrame(c, part);
    _lA.subVectors(_lP, _lO);
    if (L.length >= LODGE_N) L.shift();
    L.push({ key, part, p: [_lA.dot(_lX), _lA.dot(_lY), _lA.dot(_lZ)], d: [_lD.dot(_lX), _lD.dot(_lY), _lD.dot(_lZ)] });
  };
  // each drawn where its part is now (the arrow's point, items.js, is 0.43 up its length)
  function lodgedDraw(c) {
    const L = c.lodged;
    for (let i = 0; i < L.length; i++) {
      const e = L[i];
      partFrame(c, e.part);
      _lP.copy(_lO).addScaledVector(_lX, e.p[0]).addScaledVector(_lY, e.p[1]).addScaledVector(_lZ, e.p[2]).add(_off);
      _lD.set(0, 0, 0).addScaledVector(_lX, e.d[0]).addScaledVector(_lY, e.d[1]).addScaledVector(_lZ, e.d[2]).normalize();
      _lB.set(0, 1, 0); if (Math.abs(_lD.y) > 0.9) _lB.set(1, 0, 0);
      _lX.crossVectors(_lB, _lD).normalize(); _lZ.crossVectors(_lX, _lD);
      _mm.makeBasis(_lX, _lD, _lZ).setPosition(_lP.addScaledVector(_lD, -0.43));
      HK.Items.drawAt('arrow', _mm);
    }
  }
  // ------------------------------------------------------------------ wounds
  // A blow that lands leaves a wound where it went in, drawn on the body by its shader (body.js, B.wounds), so it costs
  // no triangles: a grey scuff on the cloth round a tear along the way a blade was going (a sword, an axe or a knife),
  // round a hole (a spear, an arrow or a thrown weapon) or in a ragged patch (a bite). Never blood, and nothing on bare
  // skin. Each is kept in the frame of the part
  // it is on (partFrame), so it moves with the body: o, the point on the part's middle line it is round; n, out from
  // there to where the blow went in; u, along the cut; a and b, its half width and half length; L, how far out from the
  // middle line it reaches (through that part's near side, not on into the next). It ages over most of
  // a minute (age, in the simulation's time) and a swim washes it to a third (s). At most WOUND_N (the oldest goes); a
  // blow close by one already there makes that one bigger instead. The browser that decides a hit works out where on
  // the part it went in (woundAt, from where it struck relative to the one hit, combat.js) and sends that with the
  // result (net.js), so it is in the same place in every browser; the attacker's own guess is put right by it, or taken
  // off if the blow didn't land after all. Only the look: nothing else reads them.
  const WOUND_N = 8;
  // each part's middle line in its own frame (up the torso and the head, out along each arm, down each leg), and how far
  // out from it a wound reaches
  const PAXIS = [[0, 1, 0], [0, 1, 0], [-1, 0, 0], [-1, 0, 0], [1, 0, 0], [1, 0, 0], [0, -1, 0], [0, -1, 0], [0, -1, 0], [0, -1, 0], [0, 1, 0]],
    PDEEP = [0.26, 0.26, 0.09, 0.085, 0.09, 0.085, 0.125, 0.105, 0.125, 0.105, 0.15];
  // by what made it (Rig.woundKind's 1 to 7): half width, half length, a cut (1) or a hole (0), how ragged its edge is
  const WSZ = [null, [0.028, 0.085, 1, 0.5], [0.036, 0.075, 1, 0.55], [0.02, 0.06, 1, 0.45], [0.034, 0.034, 0, 0.5], [0.026, 0.026, 0, 0.45], [0.032, 0.04, 0, 0.5], [0.046, 0.046, 0, 0.9]];
  const WCLS = { sword: 1, axe: 2, knife: 3, spear: 4 };
  // what a hit makes (a claim's kind, weapon and heavy): 0 nothing (a fist, or a bow swung or thrown), else 1 to 7,
  // plus 8 for a heavy blow
  Rig.woundKind = (kind, w, heavy) => {
    const bl = WCLS[w && HK.ITEMS[w] ? Rig.clsOf(w) : ''] || 0;
    const k = kind === 'arrow' ? 5 : kind === 'bite' ? 7 : kind === 'thrown' ? (bl ? 6 : 0) : bl;
    return k ? k + (heavy ? 8 : 0) : 0;
  };
  // where on c a blow at (px, py, pz), going (dx, dy, dz), went in: [part, x, y, z, and the way it was going x, y, z] in
  // that part's frame, to the centimetre (it is sent like that), or null if it is nowhere near
  Rig.woundAt = function (c, px, py, pz, dx, dy, dz) {
    if (!c || !c.J || !c.caps || !c.fr) return null;
    _lP.set(px, py, pz); _lD.set(dx || 0, dy || 0, dz || 0);
    if (_lD.lengthSq() > 1e-8) _lD.normalize();
    let best = -1, bd = 1e9;
    for (let i = 0; i < c.caps.length; i++) {
      const cp = c.caps[i];
      _lB.subVectors(cp[1], cp[0]);
      const l2 = _lB.lengthSq(), t = l2 > 1e-8 ? clamp(_lA.subVectors(_lP, cp[0]).dot(_lB) / l2, 0, 1) : 0;
      const d = _lA.copy(cp[0]).addScaledVector(_lB, t).distanceTo(_lP) - cp[2];
      if (d < bd) { bd = d; best = i; }
    }
    if (best < 0 || bd > 0.4) return null;
    const part = best === 0 ? 10 : best === 1 ? (_lA.subVectors(_lP, c.J.hips).dot(c.fr.Ub) < 0.15 ? 1 : 0) : best;
    partFrame(c, part);
    _lA.subVectors(_lP, _lO);
    const r = v => Math.round(v * 100) / 100;
    return [part, r(_lA.dot(_lX)), r(_lA.dot(_lY)), r(_lA.dot(_lZ)), r(_lD.dot(_lX)), r(_lD.dot(_lY)), r(_lD.dot(_lZ))];
  };
  // put the wound key made (rec from woundAt, wk from woundKind) on c, or put right the one it already made
  Rig.wound = function (c, key, rec, wk) {
    const z = WSZ[wk & 7], part = rec && rec[0], ax = PAXIS[part];
    if (!c || !z || !ax) return;
    const W = c.wounds || (c.wounds = []);
    const px = rec[1], py = rec[2], pz = rec[3], dx = rec[4], dy = rec[5], dz = rec[6], hv = wk & 8 ? 1.25 : 1;
    // round the point on the middle line nearest where it went in; out from there toward it (or, struck right at the
    // middle, toward where the blow came from)
    const al = px * ax[0] + py * ax[1] + pz * ax[2], o = [ax[0] * al, ax[1] * al, ax[2] * al];
    let nx = px - o[0], ny = py - o[1], nz = pz - o[2], nl = Math.hypot(nx, ny, nz);
    if (nl < 0.02) {
      const da = dx * ax[0] + dy * ax[1] + dz * ax[2];
      nx = da * ax[0] - dx; ny = da * ax[1] - dy; nz = da * ax[2] - dz; nl = Math.hypot(nx, ny, nz);
      if (nl < 1e-3) { nx = 0; ny = 0; nz = 1; nl = 1; }      // (straight along it: the front)
    }
    nx /= nl; ny /= nl; nz /= nl;
    // along the cut: the way the blow was going, across the body there (for a hole, or a blow straight in, along the part)
    const dn = dx * nx + dy * ny + dz * nz;
    let ux = dx - dn * nx, uy = dy - dn * ny, uz = dz - dn * nz, ul = Math.hypot(ux, uy, uz), cut = z[2];
    if (ul < 0.3) {
      cut = 0;
      const an = ax[0] * nx + ax[1] * ny + ax[2] * nz;
      ux = ax[0] - an * nx; uy = ax[1] - an * ny; uz = ax[2] - an * nz; ul = Math.hypot(ux, uy, uz) || 1;
    }
    ux /= ul; uy /= ul; uz /= ul;
    const a = z[0] * hv, b = (cut ? z[1] : z[0]) * hv, head = part === 10 ? 0.45 : 1;
    // (the same blow again: its own guess, put right by the result, net.js)
    const near = q => q.part === part && Math.hypot(q.o[0] - o[0], q.o[1] - o[1], q.o[2] - o[2]) < 0.05 && q.n[0] * nx + q.n[1] * ny + q.n[2] * nz > 0.75;
    let w = null;
    for (let i = 0; i < W.length; i++) if (W[i].keys.indexOf(key) >= 0) { w = W[i]; break; }
    // (a guess that went into a wound close by stays in it if where it really went in is close by too; else it comes
    // out of it, to be put where it went in)
    if (w && w.keys.length > 1) {
      if (near(w)) return;
      w.keys.splice(w.keys.indexOf(key), 1); w = null;
    }
    if (!w) {
      // close by one already there, on the same side: that one gets bigger
      for (let i = 0; i < W.length; i++) {
        const q = W[i];
        if (near(q)) {
          q.keys.push(key); q.a = Math.min(q.a * 1.15, q.a0 * 1.6); q.b = Math.min(q.b * 1.15, q.b0 * 1.6); q.age = 0; q.s = 1;
          return;
        }
      }
      if (W.length >= WOUND_N) W.shift();
      // (its ragged edge from the blow's own name, so it is the same in every browser)
      let h = 7;
      for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) % 9973;
      w = { keys: [key], age: 0, s: 1, no: h % 10 };
      W.push(w);
    }
    w.part = part; w.o = o; w.n = [nx, ny, nz]; w.u = [ux, uy, uz]; w.cut = cut;
    w.a = w.a0 = a * head; w.b = w.b0 = b * head; w.L = PDEEP[part]; w.rag = z[3];
    c.woundsV = (c.woundsV || 0) + 1;
  };
  // the attacker's guess that a blow landed was wrong (key): its wound comes off
  Rig.unwound = function (c, key) {
    const W = c && c.wounds;
    if (!W) return;
    for (let i = 0; i < W.length; i++) {
      const k = W[i].keys.indexOf(key);
      if (k < 0) continue;
      W[i].keys.splice(k, 1);
      if (!W[i].keys.length) W.splice(i, 1);
      c.woundsV = (c.woundsV || 0) + 1;
      return;
    }
  };
  // the marks age; a swim washes them out
  function woundAge(c, dt) {
    const W = c.wounds;
    if (!W) return;
    for (let i = 0; i < W.length; i++) { const w = W[i]; w.age += dt; if (c.swimK > 0.5 && w.s > 0.35) w.s = Math.max(0.35, w.s - dt / 10); }
  }
  // cm: what is carried (each drawn whole); empty: the sword or knife in hand, whose scabbard or sheath is drawn alone
  function carried(c, cm, empty) {
    for (let i = 0; i < GEAR_ORDER.length; i++) {
      const bit = GEAR_ORDER[i];
      if (!((cm | empty) & bit) || !gearAt(c, bit, c.fr, _co, _cy, _cz)) continue;
      _co.add(_off); _cx.crossVectors(_cy, _cz);
      _mm.makeBasis(_cx, _cy, _cz).setPosition(_co);
      const sh = GEAR_SHAPES[bit];
      for (let j = cm & bit ? 0 : 1; j < sh.length; j++) if (!(HK.Locker && HK.Locker.bow(c, sh[j], _mm))) HK.Items.drawAt(sh[j], _mm);
      if (bit === 1) hanger(c);
    }
  }
  // A scabbard's hanger strap: from the brass ring on its upper edge (HANG.at metres down it from the hilt's grip,
  // items.js) up to the belt behind the hip, worked out each frame so it stays on both however the hips turn and
  // however far back the scabbard hangs (crouching). The strap is drawn flat to the side, like the scabbard.
  const HANG = { at: 0.309, edge: 0.03, r: -0.115, f: -0.085, u: 0.024 }, _hA = V(), _hB = V(), _hX = V(), _hZ = V();
  function hanger(c) {
    const f = c.fr;
    _hA.copy(_co).addScaledVector(_cy, HANG.at).addScaledVector(_cz, -HANG.edge);
    _hB.copy(c.J.hips).addScaledVector(f.pR, HANG.r).addScaledVector(f.pF, HANG.f).addScaledVector(f.Ub, HANG.u).add(_off);
    _hB.sub(_hA);
    const L = _hB.length();
    if (L < 0.02 || L > 0.5) return;
    _hB.multiplyScalar(1 / L);
    _hZ.crossVectors(_cx, _hB).normalize(); _hX.crossVectors(_hB, _hZ);
    _mm.makeBasis(_hX, _hB.multiplyScalar(L), _hZ).setPosition(_hA);
    HK.Items.drawAt('hanger', _mm);
  }
  // how much of the food is left as it is eaten (anything else stays whole)
  const bitten = a => a.type === 'eat' && a.dur ? 1 - 0.55 * smooth(0.25, 1, a.t / a.dur) : 1;
  // chars: every character; animals: every animal; cam: camera position (for dropping detail far away);
  // alpha: how far between the last two simulation steps this frame is (bodies are drawn in between, so motion is smooth
  // on screens faster than 60 Hz)
  Rig.draw = function (chars, animals, cam, alpha, dt) {
    nS = 0; nL = 0; nC = 0; nT = 0;
    const k = alpha == null ? 0 : alpha - 1;
    HK.Body.hideAll(); HK.Body.tick(dt);
    const sk = HK.Sky, hd = HK.Body.hiDist * HK.Body.hiDist;
    if (sk && sk.hemi) HK.Body.rim.value.copy(sk.hemi.color).multiplyScalar(sk.hemi.intensity * 1.1);
    for (const c of chars) {
      if (c.hidden) continue;
      const d2 = c.pos.distanceToSquared(cam);
      if (d2 > 260 * 260) continue;
      if (c.ppos) { _off.subVectors(c.pos, c.ppos); if (c.drO) _off.add(c.drO).sub(c.drP); _off.multiplyScalar(k); } else _off.set(0, 0, 0);
      if (_off.lengthSq() > 1) _off.set(0, 0, 0);
      _d2 = d2;
      drawHuman(c, d2 < hd);
    }
    const Fa = HK.Fauna, fd = Fa.hiDist * Fa.hiDist;
    Fa.hideAll();
    for (const a of animals) {
      if (a.hidden) continue;
      const d2 = a.pos.distanceToSquared(cam);
      if (d2 > 150 * 150) continue;
      if (a.ppos) _off.subVectors(a.pos, a.ppos).multiplyScalar(k); else _off.set(0, 0, 0);
      if (_off.lengthSq() > 1) _off.set(0, 0, 0);
      Fa.draw(a, _scene, d2 < fd, HK.World.shadows && d2 < 55 * 55, _off, a.flashK, d2 < HK.Fur.coatDist * HK.Fur.coatDist);
    }
    _off.set(0, 0, 0);
    // a stampede's herd (arena.js): not animals of the simulation, but posed and drawn the same way
    // (dozens at once: the fine mesh only as close as people get theirs, and shadows from the nearest ten)
    const herd = HK.Arena && HK.Arena.herdDraw;
    if (herd && herd.n) {
      const hd = (HK.Body.hiDist + 2) * (HK.Body.hiDist + 2), sh = HK.World.shadows;
      let ns = 0;
      for (let i = 0; i < herd.n; i++) { const a = herd.list[i], s = sh && a.d2 < 32 * 32 && ns < 10; if (s) ns++; Fa.draw(a, _scene, a.d2 < hd, s, _off, 0); }
    }
    return true;
  };
  Rig.endDraw = function () {
    sphIM.count = nS; sphLoIM.count = nL; cylIM.count = nC; tapIM.count = nT;
    for (const im of [sphIM, sphLoIM, cylIM, tapIM]) { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; }
  };
  Rig.counts = () => [nS, nL, nC, nT];

  // how a contender looks is decided in body.js (Body.look): their own colour on the tunic, the rest from their id
  Rig.makeLook = (colorHex, seed, pick) => HK.Body.look(colorHex, seed, pick);
})();
