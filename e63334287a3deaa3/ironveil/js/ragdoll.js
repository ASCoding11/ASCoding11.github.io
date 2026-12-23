/* WWII: Frontline: how a soldier falls (rebuilt December 2026).
   A death has two parts. First a short directed fall (a quarter to two thirds of a second), chosen from where the killing
   hit landed, the way it was travelling, what it was and what he was doing (plan()): a head shot drops him where he stands,
   knees first, the head knocked the way the round went; a round in the chest from the front knocks him back a step with
   his arms coming up and puts him on his back (a rifle round much further than a submachine-gun round); from behind he
   arches, stumbles forward and goes down on his face; a hit off to one side or in an arm spins him round the shoulder that
   was struck; a leg hit knocks that foot away and he topples to that side; in the belly he doubles over with both hands on
   the wound and sinks; hit on the run he pitches forward and tumbles on; kneeling or ducked he slumps where he is; down on
   the ground he falls back; a blast throws him, with no directed part at all. That part moves the body's points along a
   pose built from the one he died in (drive(): the hips carried and turned, the trunk bent about the waist, the head about
   the neck, the feet planted or stepping, knees and elbows by a two-bone solve), so it starts exactly where he was and
   keeps every bone its length. Then the body is handed over with the speed it has, a last shove from the round on the part
   it struck, and the rest is physics: sixteen points (hips, waist, shoulders, head, elbows, hands, knees, ankles, toes; two
   more for the weapon he drops) joined by rods and the limits a body has (the waist bends about sixty degrees, knees and
   elbows fold one way, the spine does not arch back, a thigh does not swing far behind him), falling on the ground and the
   level's boxes with friction. For a moment after the hand-over his muscles keep the shape they had, then let go. The
   points stop being worked out once he lies still (2 to 3 s; 6 s at most). Each frame the skinned figure is posed from the
   points, eased in from the pose he died in over the first 0.15 s.
   Until December 2026 the whole fall was the physics alone, with muscles that let go part by part: most deaths sat him down
   as if on a chair and folded him into a heap, and a chest shot from the front put him on his face.

   MO.rag.make(soldier, kill) -> state; MO.rag.update(state, soldier, dt). kill = { x, y, z (where the hit landed), dx, dy,
   dz (the way it was travelling), f (how hard: MO.TUNE.enemy.fall), kind ('shot', 'blast' or 'melee'), head, vx, vz (how
   he was moving), zone (the part struck, when the caller knows it), gun ('rifle' or 'smg'), burst (his hits in the last half
   second) }. The state keeps the points in p (x, y, z each; the first sixteen in the order above), the part struck in part,
   the plan in kind, t (seconds), asleep, the trunk's middle (cx, cy, cz) and which way the chest faces (fy > 0: on his
   back). Everything is in metres and seconds, in the world's frame. */
(function () {
  'use strict';
  const MO = window.MO, RG = MO.rag = {}, PI = Math.PI;
  const STEP = 1 / 60, GRAV = 9.8 * STEP * STEP, VMAX = 9.5 * STEP, ITER = 10, SOFT = 0.0012, EASE = 0.025;      // a limit that is already overrun is made good by EASE of the overrun a pass (ten passes a step), SOFT metres a pass at most
  // the points: name, place on the standing figure (his left is +x, he faces +z), radius, weight
  const PT = [
    ['HL', 0.105, 0.92, 0, 0.09, 7], ['HR', -0.105, 0.92, 0, 0.09, 7], ['W', 0, 1.17, 0, 0.1, 8], ['SL', 0.2, 1.45, 0, 0.08, 6], ['SR', -0.2, 1.45, 0, 0.08, 6], ['HD', 0, 1.67, 0, 0.12, 5],
    ['EL', 0.2, 1.15, 0, 0.06, 1.6], ['AL', 0.2, 0.84, 0, 0.045, 1], ['ER', -0.2, 1.15, 0, 0.06, 1.6], ['AR', -0.2, 0.84, 0, 0.045, 1],
    ['KL', 0.105, 0.495, 0, 0.085, 4], ['FL', 0.105, 0.085, 0, 0.08, 2.2], ['TL', 0.105, 0.04, 0.16, 0.035, 0.8], ['KR', -0.105, 0.495, 0, 0.085, 4], ['FR', -0.105, 0.085, 0, 0.08, 2.2], ['TR', -0.105, 0.04, 0.16, 0.035, 0.8],
    ['G0', 0, 0, -0.25, 0.03, 1.5], ['G1', 0, 0, 0.55, 0.03, 1.5]];
  const N = PT.length, ID = {}; PT.forEach((p, i) => { ID[p[0]] = i; });
  const HL = 0, HR = 1, W = 2, SL = 3, SR = 4, HD = 5, EL = 6, AL = 7, ER = 8, AR = 9, KL = 10, FL = 11, TL = 12, KR = 13, FR = 14, TR = 15, G0 = 16, G1 = 17;
  const DEPTH = [0.13, 0.13, 0.12, 0.125, 0.125];        // the trunk is deeper front to back than its points are wide: the radius it lies on when it is flat on the ground
  // where each point is on the figure at the moment of death: a bone, and a place in that bone's frame
  const FROM = { HL: ['lTh'], HR: ['rTh'], SL: ['lUp'], SR: ['rUp'], HD: ['head', 0, 0.14, 0], EL: ['lFo'], AL: ['lHa', 0, -0.05, 0], ER: ['rFo'], AR: ['rHa', 0, -0.05, 0],
    KL: ['lSh'], FL: ['lFt'], TL: ['lFt', 0, -0.045, 0.16], KR: ['rSh'], FR: ['rFt'], TR: ['rFt', 0, -0.045, 0.16] };
  /* rods and limits: two points kept between lo and hi apart (metres on a figure of scale 1) */
  const CI = [], CJ = [], CLO = [], CHI = [], CW = [];
  const rest = (a, b) => Math.hypot(PT[a][1] - PT[b][1], PT[a][2] - PT[b][2], PT[a][3] - PT[b][3]);
  const con = (a, b, lo, hi) => { const i = ID[a], j = ID[b]; CI.push(i); CJ.push(j); CLO.push(lo); CHI.push(hi); CW.push(PT[j][5] / (PT[i][5] + PT[j][5])); };
  const rod = (a, b) => { const d = rest(ID[a], ID[b]); con(a, b, d, d); }, lim = (a, b, lo, hi) => { const d = rest(ID[a], ID[b]); con(a, b, d * lo, d * hi); }, apart = (a, b, lo) => con(a, b, lo, 1e9);
  rod('HL', 'HR'); rod('HL', 'W'); rod('HR', 'W'); rod('SL', 'SR'); rod('SL', 'W'); rod('SR', 'W');                          // hips and ribs: two stiff triangles hinged at the waist
  lim('HL', 'SL', 0.88, 1.03); lim('HR', 'SR', 0.88, 1.03); lim('HL', 'SR', 0.88, 1.04); lim('HR', 'SL', 0.88, 1.04);        // how far the waist bends (about sixty degrees forward) and twists
  lim('HD', 'SL', 0.9, 1.05); lim('HD', 'SR', 0.9, 1.05); lim('HD', 'W', 0.92, 1.01);                                        // the neck
  for (const s of ['L', 'R']) { const o = s === 'L' ? 'R' : 'L';
    rod('S' + s, 'E' + s); rod('E' + s, 'A' + s); apart('S' + s, 'A' + s, 0.2);                                              // arm; the elbow folds so far
    rod('H' + s, 'K' + s); rod('K' + s, 'F' + s); rod('F' + s, 'T' + s); lim('K' + s, 'T' + s, 0.86, 1.16); apart('H' + s, 'F' + s, 0.27);      // leg, foot, ankle; the knee folds about 145 degrees (sitting back on the heels)
    // the body gets in its own way
    apart('A' + s, 'W', 0.16); apart('A' + s, 'HD', 0.17); apart('E' + s, 'W', 0.17); apart('E' + s, 'HD', 0.16); apart('A' + s, 'S' + o, 0.13); apart('A' + s, 'HL', 0.13); apart('A' + s, 'HR', 0.13); apart('E' + s, 'S' + o, 0.2);
    apart('K' + s, 'W', 0.4); apart('K' + s, 'S' + s, 0.45); apart('K' + s, 'HD', 0.22); apart('K' + s, 'H' + o, 0.36); apart('F' + s, 'K' + o, 0.15); apart('F' + s, 'H' + o, 0.2); apart('T' + s, 'F' + o, 0.1);
    apart('A' + s, 'K' + s, 0.11); apart('A' + s, 'K' + o, 0.11); }
  con('KL', 'KR', 0.15, 0.85); apart('FL', 'FR', 0.14); apart('TL', 'TR', 0.08); apart('AL', 'AR', 0.07); apart('EL', 'ER', 0.14);
  const KS0 = CI.findIndex((v, c) => v === KL && CJ[c] === SL), KS1 = CI.findIndex((v, c) => v === KR && CJ[c] === SR);       // knee to shoulder: how far the hip folds
  const CBODY = CI.length;
  for (const g of ['G0', 'G1']) { apart(g, 'W', 0.2); apart(g, 'HL', 0.18); apart(g, 'HR', 0.18); apart(g, 'SL', 0.17); apart(g, 'SR', 0.17); apart(g, 'HD', 0.17); }
  const CN = CI.length;
  /* muscle tone after the hand-over: pairs of points held for a moment at the distance they had, by group */
  const TONE = [], tone = (a, b, grp) => { const i = ID[a], j = ID[b]; TONE.push([i, j, grp, PT[j][5] / (PT[i][5] + PT[j][5]), CI.findIndex((v, c) => (v === i && CJ[c] === j) || (v === j && CJ[c] === i))]); };
  const CORE = 0, NECK = 1, ARMS = 2, LEGS = 3;
  tone('HL', 'SL', CORE); tone('HR', 'SR', CORE); tone('HL', 'SR', CORE); tone('HR', 'SL', CORE); tone('HD', 'HL', NECK); tone('HD', 'HR', NECK); tone('HD', 'W', NECK);
  for (const s of ['L', 'R']) { const o = s === 'L' ? 'R' : 'L';
    tone('S' + s, 'A' + s, ARMS); tone('W', 'E' + s, ARMS); tone('H' + s, 'E' + s, ARMS); tone('S' + o, 'E' + s, ARMS); tone('W', 'A' + s, ARMS); tone('HD', 'A' + s, ARMS);
    tone('H' + s, 'F' + s, LEGS); tone('S' + s, 'K' + s, LEGS); tone('S' + o, 'K' + s, LEGS); tone('W', 'K' + s, LEGS); tone('H' + o, 'K' + s, LEGS); tone('K' + s, 'T' + s, LEGS); tone('H' + s, 'T' + s, LEGS); }
  tone('KL', 'KR', LEGS); tone('FL', 'FR', LEGS); tone('AL', 'AR', ARMS);
  const TONEK = [1, 1, 0.8, 0.55];      // (the legs hold least: what gives way first when a body drops is the knees)
  // the parts a bullet can strike: two points, how thick the part is, what it is
  const PARTS = [[HD, HD, 0.13, 'head'], [W, SL, 0.13, 'chest'], [W, SR, 0.13, 'chest'], [SL, SR, 0.11, 'chest'], [HL, W, 0.13, 'gut'], [HR, W, 0.13, 'gut'], [HL, HR, 0.12, 'gut'],
    [SL, EL, 0.065, 'armL'], [EL, AL, 0.055, 'armL'], [SR, ER, 0.065, 'armR'], [ER, AR, 0.055, 'armR'], [HL, KL, 0.1, 'legL'], [KL, FL, 0.08, 'legL'], [FL, TL, 0.05, 'legL'], [HR, KR, 0.1, 'legR'], [KR, FR, 0.08, 'legR'], [FR, TR, 0.05, 'legR']];
  // the points each part moves when the round's last shove lands on it at the hand-over
  const SHOVE = { head: [HD], chest: [SL, SR, W, HD], gut: [W, HL, HR], armL: [EL, AL, SL], armR: [ER, AR, SR], legL: [KL, FL], legR: [KR, FR], melee: [HD, SL, SR] };
  const PELV = [HL, HR, W], ARMPTS = [EL, AL, ER, AR], LEGPTS = [KL, FL, TL, KR, FR, TR];

  const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion();
  const v0 = V(), v1 = V(), X = V(), Y = V(), Z = V(), Xc = V(), Uc = V(), Zc = V(), d1 = V(), d2 = V(), cr = V(), P0 = V(), P1 = V(), P2 = V(), hipsP = V(), chestP = V(), u3 = V();
  const Qh = Q(), Qs = Q(), Qc = Q(), Q1 = Q(), Q2 = Q(), Qt = Q(), Qi = Q(), IDQ = Q(), M4 = new THREE.Matrix4(), EU = new THREE.Euler();
  const qP = Q(), qT = Q(), qH = Q(), qPT = Q(), qPTH = Q();
  const L = []; for (let i = 0; i < N; i++) L.push(V());
  const TG = new Float32Array(N * 3), kv = [0, 0, 0];      // this step's targets for the directed part (in his frame at death) and a key's values
  const basis = (q, x, y, z) => q.setFromRotationMatrix(M4.makeBasis(x, y, z));
  const FOOT = Q().setFromEuler(EU.set(-0.2743, 0, 0)), HAND = Q().setFromEuler(EU.set(-0.12, 0, 0));        // the foot's own line to its toe point; a slack wrist
  const sstep = (a, b, x) => { const t = MO.sat((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

  /* closest approach of two segments (p + s*d, q + t*e); returns the distance squared, the place along the second in seg.t */
  const seg = { t: 0 };
  function segSeg(px, py, pz, dx, dy, dz, qx, qy, qz, ex, ey, ez) {
    const rx = px - qx, ry = py - qy, rz = pz - qz, a = dx * dx + dy * dy + dz * dz, e = ex * ex + ey * ey + ez * ez, f = ex * rx + ey * ry + ez * rz; let s = 0, t = 0;
    if (a > 1e-9 || e > 1e-9) { if (a <= 1e-9) t = MO.sat(f / e);
      else { const c = dx * rx + dy * ry + dz * rz; if (e <= 1e-9) s = MO.sat(-c / a);
        else { const b = dx * ex + dy * ey + dz * ez, den = a * e - b * b; s = den > 1e-9 ? MO.sat((b * f - c * e) / den) : 0; t = (b * s + f) / e;
          if (t < 0) { t = 0; s = MO.sat(-c / a); } else if (t > 1) { t = 1; s = MO.sat((b - c) / a); } } } }
    const cx = rx + dx * s - ex * t, cy = ry + dy * s - ey * t, cz = rz + dz * s - ez * t; seg.t = t; return cx * cx + cy * cy + cz * cz;
  }

  /* ---------------- the directed part ---------------- */
  /* a channel's keys: [[t, pitch, roll, yaw], ...] in order of time, eased from one to the next; o gets the values at t */
  function key(A, t, o) {
    if (t <= A[0][0]) { o[0] = A[0][1]; o[1] = A[0][2]; o[2] = A[0][3]; return o; }
    for (let i = 1; i < A.length; i++) if (t < A[i][0]) { const a = A[i - 1], b = A[i], u = ease((t - a[0]) / (b[0] - a[0])); o[0] = a[1] + (b[1] - a[1]) * u; o[1] = a[2] + (b[2] - a[2]) * u; o[2] = a[3] + (b[3] - a[3]) * u; return o; }
    const z = A[A.length - 1]; o[0] = z[1]; o[1] = z[2]; o[2] = z[3]; return o;
  }
  const rotq = (q, A, t) => { key(A, t, kv); return q.setFromEuler(EU.set(kv[0], kv[2], -kv[1], 'YXZ')); };      // (pitch forward +, roll toward his left +, turn to his left +)
  function put(i, ox, oy, oz, q, x, y, z) { u3.set(x, y, z).applyQuaternion(q); TG[i * 3] = ox + u3.x; TG[i * 3 + 1] = oy + u3.y; TG[i * 3 + 2] = oz + u3.z; }
  /* a two-bone limb from the root a to the end target t (lengths l1, l2), bending toward the pole: the middle joint into
     TG[j], the end (moved in if out of reach) into TG[e] */
  function ik2(ax, ay, az, tx, ty, tz, l1, l2, px, py, pz, j, e) {
    let dx = tx - ax, dy = ty - ay, dz = tz - az; let d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6; dx /= d; dy /= d; dz /= d;
    d = MO.clamp(d, Math.abs(l1 - l2) + 0.02, l1 + l2 - 0.002);
    const ca = MO.clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1), sa = Math.sqrt(1 - ca * ca), k = px * dx + py * dy + pz * dz;
    let qx = px - dx * k, qy = py - dy * k, qz = pz - dz * k; const ql = Math.sqrt(qx * qx + qy * qy + qz * qz);
    if (ql < 1e-5) { qx = 0; qy = 0; qz = 1; } else { qx /= ql; qy /= ql; qz /= ql; }
    TG[j * 3] = ax + (dx * ca + qx * sa) * l1; TG[j * 3 + 1] = ay + (dy * ca + qy * sa) * l1; TG[j * 3 + 2] = az + (dz * ca + qz * sa) * l1;
    TG[e * 3] = ax + dx * d; TG[e * 3 + 1] = ay + dy * d; TG[e * 3 + 2] = az + dz * d;
  }
  /* this step's pose of the directed part, in his frame at death, built from the pose he died in (st.L0) */
  function drive(st) {
    const C = st.clip, t = st.t, L0 = st.L0, c0 = st.c0, w0 = st.w0, n0 = st.n0;
    // the hips: carried along (most of it early), dropping as the knees give, and turned
    const tr = 1 - Math.exp(-t / C.tau), dt0 = Math.max(0, t - C.d0), drop = Math.min(C.dmax, 0.5 * C.g * dt0 * dt0);
    rotq(qP, C.P, t); const cx = c0[0] + C.sx * tr + C.vx * t, cy = c0[1] - drop, cz = c0[2] + C.sz * tr + C.vz * t;
    for (let k = 0; k < 3; k++) { const i = PELV[k]; put(i, cx, cy, cz, qP, L0[i * 3] - c0[0], L0[i * 3 + 1] - c0[1], L0[i * 3 + 2] - c0[2]); }
    // the trunk about the waist, carrying the arms and the weapon while he still holds it
    rotq(qT, C.Tq, t); qPT.copy(qP).multiply(qT); const wx = TG[W * 3], wy = TG[W * 3 + 1], wz = TG[W * 3 + 2], held = t < C.rel;
    for (const i of [SL, SR, EL, AL, ER, AR, G0, G1]) if (i < st.n) put(i, wx, wy, wz, qPT, L0[i * 3] - w0[0], L0[i * 3 + 1] - w0[1], L0[i * 3 + 2] - w0[2]);
    u3.set(n0[0] - w0[0], n0[1] - w0[1], n0[2] - w0[2]).applyQuaternion(qPT); const nx = wx + u3.x, ny = wy + u3.y, nz = wz + u3.z;
    rotq(qH, C.Hd, t); qPTH.copy(qPT).multiply(qH); put(HD, nx, ny, nz, qPTH, L0[HD * 3] - n0[0], L0[HD * 3 + 1] - n0[1], L0[HD * 3 + 2] - n0[2]);
    // once the weapon has gone the hands go where the plan sends them (in the trunk's frame, from the neck); elbows by the solve
    if (!held) for (let k = 0; k < 2; k++) { const S = k ? SR : SL, E = k ? ER : EL, A = k ? AR : AL, a = C.arm, u = ease((t - a[0]) / (a[1] - a[0]));
      u3.set(a[2 + k * 3], a[3 + k * 3], a[4 + k * 3]).applyQuaternion(qPT); const hx = TG[A * 3] + (nx + u3.x - TG[A * 3]) * u, hy = TG[A * 3 + 1] + (ny + u3.y - TG[A * 3 + 1]) * u, hz = TG[A * 3 + 2] + (nz + u3.z - TG[A * 3 + 2]) * u;
      u3.set(st.ep[k * 3], st.ep[k * 3 + 1], st.ep[k * 3 + 2]).applyQuaternion(qPT);
      ik2(TG[S * 3], TG[S * 3 + 1], TG[S * 3 + 2], hx, hy, hz, st.len[0], st.len[1], u3.x, u3.y, u3.z, E, A); }
    // the legs: feet planted, stepping or knocked away; knees by the solve, toward the front of the knee as the hips turn
    for (let k = 0; k < 2; k++) { const H = k ? HR : HL, K = k ? KR : KL, F = k ? FR : FL, T = k ? TR : TL;
      let fx = L0[F * 3] + C.spread * (k ? -1 : 1) * ease(t / 0.3), fy = L0[F * 3 + 1], fz = L0[F * 3 + 2];
      for (const p of C.steps) if (p.leg === k && t > p.t0) { const v = MO.sat((t - p.t0) / (p.t1 - p.t0)), u = ease(v); fx += p.x * u; fz += p.z * u; fy += p.lift * Math.sin(PI * v); }
      u3.set(st.kp[k * 3], st.kp[k * 3 + 1], st.kp[k * 3 + 2]).applyQuaternion(qP);
      ik2(TG[H * 3], TG[H * 3 + 1], TG[H * 3 + 2], fx, fy, fz, st.len[2], st.len[3], u3.x, u3.y, u3.z, K, F);
      TG[T * 3] = TG[F * 3] + L0[T * 3] - L0[F * 3]; TG[T * 3 + 1] = Math.max(TG[F * 3 + 1] + L0[T * 3 + 1] - L0[F * 3 + 1], 0.03); TG[T * 3 + 2] = TG[F * 3 + 2] + L0[T * 3 + 2] - L0[F * 3 + 2]; }
  }
  /* move the points toward this step's pose: all the way while the plan holds him, letting go over its last tenth of a second
     (the legs when the plan says they give, the arms loosely once the weapon has gone, the weapon not at all once dropped) */
  function track(st) {
    const C = st.clip, t = st.t, p = st.p, ox = st.ox, oy = st.oy, oz = st.oz, c = st.ch, s = st.sh;
    const kb = 1 - ease((t - (C.T - 0.1)) / 0.1), gone = t >= C.rel;
    for (let i = 0; i < st.n; i++) { let k = kb;
      if (i >= G0) k = gone ? 0 : kb;
      else if (i >= KL) { const g = C.legGo[i < KR ? 0 : 1]; k = Math.min(kb, 1 - ease((t - (g - 0.08)) / 0.08)); }
      else if (i >= EL && gone) k *= C.kArm;
      if (k <= 0) continue;
      const lx = TG[i * 3], ly = TG[i * 3 + 1], lz = TG[i * 3 + 2], wx = ox + lx * c + lz * s, wy = oy + ly, wz = oz - lx * s + lz * c;
      p[i * 3] += (wx - p[i * 3]) * k; p[i * 3 + 1] += (wy - p[i * 3 + 1]) * k; p[i * 3 + 2] += (wz - p[i * 3 + 2]) * k; }
  }
  /* the plan: which fall, and its numbers. In his frame: x his left, z his front; pitch forward +, roll toward his left +,
     turn to his left +. Keys are [t, pitch, roll, yaw]. arm: [from, by, left hand x, y, z, right hand x, y, z] (from the
     neck, in the trunk's frame). steps: a foot moved (x, z) and lifted between t0 and t1 (a step, or a foot knocked away). */
  function plan(st, s, k) {
    const rnd = Math.random, r2 = () => rnd() * 2 - 1, c = st.ch, sn = st.sh, L0 = st.L0, part = st.part, hipY = st.c0[1];
    let dx = k.dx || 0, dz = k.dz || 0; const l = Math.hypot(dx, dz); if (l < 1e-6) { dx = -sn; dz = -c; } else { dx /= l; dz /= l; }
    const ux = dx * c - dz * sn, uz = dx * sn + dz * c, fb = -uz, sd = ux;      // fb > 0: from in front (it pushes him back); sd > 0: it pushes him to his left
    const pw = MO.clamp(((k.f || 12) - 6) / 16, 0.25, 1.25) * (k.burst > 2 && k.gun !== 'rifle' ? 0.85 : 1);      // how hard: about 0.3 a Thompson round, 1 a rifle round
    const hx = (k.x === undefined ? st.ox : k.x) - st.ox, hz = (k.z === undefined ? st.oz : k.z) - st.oz, rx = hx * c - hz * sn - st.c0[0], rz = hx * sn + hz * c - st.c0[2];
    const twist = MO.clamp((rz * ux - rx * uz) * 3.2, -0.7, 0.7) * (k.burst > 2 ? 1.5 : 1) + r2() * 0.12;      // a hit off the middle turns him about his spine
    const vx = k.vx || 0, vz = k.vz || 0, mx = vx * c - vz * sn, mz = vx * sn + vz * c, speed = Math.hypot(mx, mz);
    const C = { T: 0.42, rel: 0.06, d0: 0.12, g: 9.5, dmax: Math.max(0, hipY - 0.42), sx: 0, sz: 0, tau: 0.2, vx: 0, vz: 0, P: [[0, 0, 0, 0]], Tq: [[0, 0, 0, 0]], Hd: [[0, 0, 0, 0]], steps: [], spread: 0.04,
      arm: [0.06, 0.3, 0.24, -0.48, 0.1, -0.24, -0.48, 0.1], kArm: 0.4, legGo: [9, 9], tone: 0.15, toneT: 0.35, imp: 0.4, hands: false, kind: '', tip: 0 };
    const lead = L0[FL * 3 + 2] > L0[FR * 3 + 2] ? 0 : 1;      // the foot further forward
    let B;
    if (k.kind === 'blast') B = 'blast';
    else if (s.downT > 0.4) B = 'sit';
    else if (speed > 2.4 && k.kind !== 'melee') B = 'run';
    else if (s.crouch > 0.55 || s.duck > 0.4) B = 'kneel';
    else if (part === 'head') B = 'head';
    else if (part === 'legL' || part === 'legR') B = 'leg';
    else if (part === 'gut' && pw < 0.8 && fb > -0.3) B = 'gut';
    else if (fb < -0.45) B = 'back';
    else if (Math.abs(sd) > 0.72 || part === 'armL' || part === 'armR') B = 'spin';
    else B = 'front';
    C.kind = B;
    if (B === 'head') {      // the knees go at once and he drops where he stands; the head is knocked the way the round went
      C.T = 0.3 + rnd() * 0.05; C.rel = 0.015; C.d0 = 0; C.g = 12.5; C.dmax = Math.max(0, hipY - 0.38);
      const a = 0.1 + 0.08 * pw; C.sx = ux * a; C.sz = uz * a; C.tau = 0.12;
      if (fb < -0.3) { C.g = 9; C.vx = ux * 0.55; C.vz = uz * 0.55; }      // (from behind he goes forward over his knees, not down onto them)
      C.P.push([C.T, -0.3 * fb + 0.06, 0.26 * sd, twist * 0.6]);
      C.Tq.push([0.05, -0.2 * fb, 0.15 * sd, twist * 0.3], [C.T, -0.08 * fb + 0.12, 0.25 * sd, twist * 0.5]);
      C.Hd.push([0.045, -0.55 * fb, 0.38 * sd, r2() * 0.25], [0.13, -0.36 * fb, 0.3 * sd, r2() * 0.3], [C.T, -0.22 * fb + 0.2, 0.3 * sd + r2() * 0.2, r2() * 0.45]);
      C.arm = [0.02, 0.24, 0.23, -0.54, 0.04, -0.23, -0.54, 0.04]; C.kArm = 0.3; C.legGo = [C.T - 0.06, C.T - 0.06]; C.spread = 0.05 + rnd() * 0.06; C.tone = 0.04; C.toneT = 0.25; C.imp = 0.3;
    } else if (B === 'front') {      // knocked back a step, arms coming up, the knees giving as he goes: onto his back
      C.T = 0.42 + 0.06 * pw; C.rel = 0.04; C.d0 = 0.17 - 0.05 * pw; C.g = 9.5;
      const a = 0.16 + 0.3 * pw; C.sx = ux * a * 0.7; C.sz = uz * a; C.tau = 0.2;
      C.P.push([C.T, -0.3 - 0.12 * pw, 0.25 * sd, twist * 0.5]);
      C.Tq.push([0.07, -0.18 - 0.22 * pw, 0.12 * sd, twist * 0.5], [C.T, -0.12 - 0.1 * pw, 0.2 * sd, twist]);
      C.Hd.push([0.05, 0.22, 0, 0], [0.16, -0.32, 0.12 * r2(), 0.15 * r2()], [C.T, -0.12, 0.2 * r2(), 0.3 * r2()]);
      C.steps.push({ leg: lead, t0: 0.05, t1: 0.3, x: ux * 0.16, z: uz * (0.24 + 0.26 * pw), lift: 0.11 });
      C.arm = [0.09, 0.32, 0.26, 0.02, 0.42, -0.26, -0.04, 0.45]; C.kArm = 0.45; C.legGo = [C.T - 0.03, C.T - 0.03]; C.tone = 0.18; C.toneT = 0.4; C.imp = 0.5 * pw;
    } else if (B === 'back') {      // arches as the round goes in, stumbles forward a step and folds: onto his face
      C.T = 0.46; C.rel = 0.05; C.d0 = 0.2; C.g = 7.5; C.dmax = Math.max(0, hipY - 0.45);
      const a = 0.18 + 0.22 * pw; C.sx = ux * a * 0.7; C.sz = uz * a; C.tau = 0.22; C.vx = ux * (0.35 + 0.3 * pw) * 0.7; C.vz = uz * (0.35 + 0.3 * pw);
      C.P.push([0.12, 0.08, 0, 0], [C.T, 0.6, 0.2 * sd, twist * 0.5]);
      C.Tq.push([0.08, -0.26, 0.1 * sd, 0], [0.22, 0.1, 0.12 * sd, twist * 0.3], [C.T, 0.5, 0.2 * sd, twist * 0.6]);
      C.Hd.push([0.06, -0.42, 0.1 * r2(), 0], [0.2, -0.15, 0.15 * r2(), 0.2 * r2()], [C.T, 0.25, 0.2 * r2(), 0.3 * r2()]);
      C.steps.push({ leg: 1 - lead, t0: 0.06, t1: 0.3, x: ux * 0.15, z: uz * (0.3 + 0.2 * pw), lift: 0.13 });
      C.arm = [0.06, 0.34, 0.3, -0.3, 0.38, -0.3, -0.26, 0.4]; C.legGo = [C.T - 0.04, C.T - 0.04]; C.tone = 0.16; C.toneT = 0.35; C.imp = 0.6 * pw;
    } else if (B === 'spin') {      // turned round the shoulder that was struck, a step across, and down to that side
      const sg = Math.abs(twist) > 0.15 ? Math.sign(twist) : part === 'armL' ? 1 : part === 'armR' ? -1 : (rnd() < 0.5 ? 1 : -1), yw = sg * (0.45 + 0.3 * pw);
      C.T = 0.42; C.rel = 0.05; C.d0 = 0.13; C.g = 9;
      const a = 0.18 + 0.22 * pw; C.sx = ux * a; C.sz = uz * a * 0.7; C.tau = 0.2;
      C.P.push([C.T, -0.12 * fb + 0.1, 0.32 * sd, yw * 0.6]);
      C.Tq.push([0.08, -0.1 * fb, 0.22 * sd, yw * 0.6], [C.T, 0.15, 0.3 * sd, yw]);
      C.Hd.push([0.06, -0.2 * fb, -0.3 * sd, -yw * 0.4], [C.T, 0.15, 0.2 * sd, yw * 0.3]);
      C.steps.push({ leg: ux > 0 ? 0 : 1, t0: 0.05, t1: 0.28, x: ux * 0.3, z: uz * 0.15, lift: 0.1 });
      C.arm = sg > 0 ? [0.05, 0.28, 0.42, -0.2, -0.22, -0.05, -0.3, 0.38] : [0.05, 0.28, 0.05, -0.3, 0.38, -0.42, -0.2, -0.22]; C.legGo = [C.T - 0.04, C.T - 0.04]; C.tone = 0.12; C.toneT = 0.3; C.imp = 0.4 * pw;
    } else if (B === 'leg') {      // the foot is knocked away and that knee goes to the ground; he leans over it and goes down sideways onto that hip
      const side = part === 'legL' ? 1 : -1, leg = side > 0 ? 0 : 1;
      C.T = 0.4; C.rel = 0.06; C.d0 = 0.02; C.g = 7; C.dmax = Math.max(0, Math.min(0.36, hipY - 0.55));      // (down to kneeling height and no further: the physics takes him the rest of the way)
      C.sx = ux * 0.06 + side * 0.24; C.sz = uz * 0.06; C.tau = 0.25; C.vx = side * 0.35;
      C.P.push([0.15, 0.05, 0.25 * side, 0], [C.T, 0.05 - 0.08 * fb, 0.75 * side, side * 0.2 * rnd()]);
      C.Tq.push([0.1, 0.06, 0.12 * side, 0], [C.T, 0.1, 0.38 * side, twist * 0.4]);
      C.Hd.push([0.08, 0.15, -0.25 * side, 0], [C.T, 0.05, 0.2 * side, r2() * 0.3]);
      C.steps.push({ leg: leg, t0: 0, t1: 0.16, x: ux * 0.16 + side * 0.08, z: uz * 0.16, lift: 0.05 });
      C.legGo = leg === 0 ? [0.16, C.T - 0.04] : [C.T - 0.04, 0.16]; C.tip = side * (1.9 + 0.5 * rnd());      // (at the hand-over he is tipped over onto that side: see handOver())
      C.arm = side > 0 ? [0.05, 0.26, 0.32, -0.62, 0.2, -0.46, 0.0, 0.12] : [0.05, 0.26, 0.46, 0.0, 0.12, -0.32, -0.62, 0.2]; C.tone = 0.12; C.toneT = 0.3; C.imp = 0.3;
    } else if (B === 'gut') {      // doubles over, both hands to the wound, and sinks to his knees
      C.T = 0.62; C.rel = 0.05; C.d0 = 0.22; C.g = 6; C.dmax = Math.max(0, hipY - 0.44); C.sx = ux * 0.08; C.sz = uz * 0.08; C.tau = 0.25;
      C.P.push([C.T, 0.25, 0.1 * sd, twist * 0.3]);
      C.Tq.push([0.12, 0.35, 0, twist * 0.2], [0.4, 0.85, 0.1 * sd, twist * 0.4], [C.T, 0.95, 0.15 * sd, twist * 0.4]);
      C.Hd.push([0.25, 0.3, 0, 0], [C.T, 0.45, 0.15 * r2(), 0.2 * r2()]);
      C.arm = [0.05, 0.3, 0.06, -0.42, 0.17, -0.06, -0.44, 0.16]; C.kArm = 0.6; C.legGo = [C.T - 0.1, C.T - 0.1]; C.tone = 0.25; C.toneT = 0.6; C.imp = 0.2; C.hands = true;
    } else if (B === 'run') {      // the legs stop working and the rest keeps going: he pitches forward and tumbles on
      C.T = 0.26; C.rel = 0.04; C.d0 = 0; C.g = 9; C.dmax = Math.max(0, hipY - 0.45); C.tau = 0.8; C.sx = mx * 0.68; C.sz = mz * 0.68;
      C.P.push([C.T, 0.5, 0.12 * r2(), 0.2 * r2()]); C.Tq.push([C.T, 0.4, 0.1 * r2(), twist * 0.3]); C.Hd.push([0.08, -0.25, 0, 0], [C.T, 0.05, 0.2 * r2(), 0.2 * r2()]);
      const go = C.sx * (1 - Math.exp(-C.T / C.tau)), gz = C.sz * (1 - Math.exp(-C.T / C.tau)), back = L0[FL * 3] * mx + L0[FL * 3 + 2] * mz < L0[FR * 3] * mx + L0[FR * 3 + 2] * mz ? 0 : 1;
      C.steps.push({ leg: 1 - back, t0: 0, t1: C.T, x: go * 0.55, z: gz * 0.55, lift: 0.04 }, { leg: back, t0: 0, t1: C.T, x: go * 0.85, z: gz * 0.85, lift: 0.22 });
      C.arm = [0.04, 0.22, 0.25, -0.25, 0.45, -0.25, -0.2, 0.45]; C.legGo = [0.16, 0.16]; C.tone = 0.1; C.toneT = 0.3; C.imp = 0.2;
    } else if (B === 'kneel') {      // already low: he slumps where he is
      C.T = 0.3; C.rel = 0.04; C.d0 = 0; C.g = 5; C.dmax = Math.max(0, hipY - 0.32); C.sx = ux * 0.12; C.sz = uz * 0.12; C.tau = 0.2;
      C.P.push([C.T, -0.2 * fb + 0.1, 0.2 * sd, twist * 0.4]);
      C.Tq.push([0.06, -0.22 * fb, 0.15 * sd, twist * 0.3], [C.T, 0.35 - 0.3 * fb, 0.3 * sd, twist * 0.6]);
      C.Hd.push([0.05, -0.45 * fb, 0.2 * sd, 0], [C.T, 0.3, 0.2 * r2(), 0.3 * r2()]);
      C.arm = [0.04, 0.22, 0.22, -0.5, 0.18, -0.22, -0.5, 0.18]; C.kArm = 0.35; C.legGo = [0.12, 0.12]; C.tone = 0.08; C.toneT = 0.3; C.imp = 0.3;
    } else if (B === 'sit') {      // down on the ground already: he falls back
      C.T = 0.2; C.rel = 0.02; C.d0 = 0; C.g = 3; C.dmax = 0.05; C.sx = ux * 0.06; C.sz = uz * 0.06; C.tau = 0.15;
      C.Tq.push([0.05, -0.15 * fb, 0.15 * sd, 0], [C.T, -0.25 - 0.1 * fb, 0.25 * sd, twist * 0.5]); C.Hd.push([0.04, -0.4 * fb, 0, 0], [C.T, 0.3, 0.2 * r2(), 0.3 * r2()]);
      C.arm = [0.02, 0.18, 0.3, -0.4, -0.1, -0.3, -0.4, -0.1]; C.kArm = 0.3; C.legGo = [0.05, 0.05]; C.tone = 0.05; C.toneT = 0.25; C.imp = 0.3;
    }
    if (k.kind === 'melee' && B !== 'blast') { C.Hd[1] = [0.05, C.Hd[1] ? C.Hd[1][1] * 1.4 : -0.4, C.Hd[1] ? C.Hd[1][2] - 0.25 : -0.25, 0.3]; C.imp = 0.6; }      // (a rifle butt: the head goes harder)
    st.pw = pw; st.ux = dx; st.uz = dz;
    return B === 'blast' ? null : C;
  }

  /* ---------------- the physics ---------------- */
  /* the trunk's own directions from its points (world frame): forward and up of the hips, how flat it lies, its middle */
  function frames(st) {
    const p = st.p; let x = p[0] - p[3], y = p[1] - p[4], z = p[2] - p[5], l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l;
    const mx = (p[0] + p[3]) / 2, my = (p[1] + p[4]) / 2, mz = (p[2] + p[5]) / 2; let ux = p[6] - mx, uy = p[7] - my, uz = p[8] - mz; const k = ux * x + uy * y + uz * z; ux -= x * k; uy -= y * k; uz -= z * k; l = Math.hypot(ux, uy, uz) || 1; ux /= l; uy /= l; uz /= l;
    st.lx = x; st.ly = y; st.lz = z; st.ux = ux; st.uy = uy; st.uz = uz; st.fx = y * uz - z * uy; st.fy = z * ux - x * uz; st.fz = x * uy - y * ux; st.cx = mx; st.cy = my; st.cz = mz; st.flat = Math.abs(st.fy);
  }
  /* How a one-way limit is made good. need: how far past the limit the points are now; was: how far past it they already
     were a step ago, measured the same way. What this step's own movement added is undone at once (that stops the movement
     dead, and adds nothing). What was already there (the limit itself moved, because the hips it is measured from turned,
     or the passes did not settle) is made good a little at a time and without counting as speed: undone at once it would
     throw the limb. The slow part is in proportion to the overrun, so two limits that cannot both be met settle at a point
     between them instead of taking turns. Leaves how far to move the points now in MOVE, and how much of that is the slow
     part (which the points' last places are moved by too) in SLOW. */
  let MOVE = 0, SLOW = 0;
  function split(need, was, sc) { const pre = was <= 0 ? 0 : was < need ? was : need; SLOW = pre * EASE; if (SLOW > SOFT * sc) SLOW = SOFT * sc; MOVE = need - pre + SLOW; }
  /* joints that only bend one way. The spine does not arch far back; a thigh does not swing far behind the hips; a knee
     folds backwards only, and is never quite straight (so legs that stop holding him up give way forwards); a foot points the
     way its knee does. The front of a leg is (hip to ankle) x (the hips' left side): that holds however far the hip is
     folded, where a fixed 'forward of the hips' turns over once the leg is raised past it. Every correction leaves the
     body's momentum alone: what one point is moved, the others are moved back, by weight. */
  function joints(st) {
    const p = st.p, q = st.q, sc = st.sc; frames(st); const fx = st.fx, fy = st.fy, fz = st.fz, ax = st.lx, ay = st.ly, az = st.lz;
    let e = ((p[9] + p[12]) / 2 - p[6]) * fx + ((p[10] + p[13]) / 2 - p[7]) * fy + ((p[11] + p[14]) / 2 - p[8]) * fz, lim = -0.1 * sc;
    if (e < lim) { split(lim - e, lim - (((q[9] + q[12]) / 2 - q[6]) * fx + ((q[10] + q[13]) / 2 - q[7]) * fy + ((q[11] + q[14]) / 2 - q[8]) * fz), sc);
      let a = MOVE * 22 / 34, b = MOVE * 12 / 34; for (let i = 9; i <= 12; i += 3) { p[i] += fx * a; p[i + 1] += fy * a; p[i + 2] += fz * a; } for (let i = 0; i <= 6; i += 3) { p[i] -= fx * b; p[i + 1] -= fy * b; p[i + 2] -= fz * b; }
      if (SLOW > 0) { a = SLOW * 22 / 34; b = SLOW * 12 / 34; for (let i = 9; i <= 12; i += 3) { q[i] += fx * a; q[i + 1] += fy * a; q[i + 2] += fz * a; } for (let i = 0; i <= 6; i += 3) { q[i] -= fx * b; q[i + 1] -= fy * b; q[i + 2] -= fz * b; } } }
    for (let s = 0; s < 2; s++) { const h = s * 3, kn = (KL + s * 3) * 3, ft = kn + 3, toe = kn + 6;
      e = (p[kn] - p[h]) * fx + (p[kn + 1] - p[h + 1]) * fy + (p[kn + 2] - p[h + 2]) * fz; lim = -0.13 * sc;
      if (e < lim) { split(lim - e, lim - ((q[kn] - q[h]) * fx + (q[kn + 1] - q[h + 1]) * fy + (q[kn + 2] - q[h + 2]) * fz), sc);
        let a = MOVE * 22 / 26, b = MOVE * 4 / 26; p[kn] += fx * a; p[kn + 1] += fy * a; p[kn + 2] += fz * a; for (let i = 0; i <= 6; i += 3) { p[i] -= fx * b; p[i + 1] -= fy * b; p[i + 2] -= fz * b; }
        if (SLOW > 0) { a = SLOW * 22 / 26; b = SLOW * 4 / 26; q[kn] += fx * a; q[kn + 1] += fy * a; q[kn + 2] += fz * a; for (let i = 0; i <= 6; i += 3) { q[i] -= fx * b; q[i + 1] -= fy * b; q[i + 2] -= fz * b; } } }
      // the knee: in front of the line from hip to ankle (just after the hand-over an upright leg is pushed to fold, not to lock)
      let lx = p[ft] - p[h], ly = p[ft + 1] - p[h + 1], lz = p[ft + 2] - p[h + 2]; const ll = lx * lx + ly * ly + lz * lz || 1e-6, t = MO.sat(((p[kn] - p[h]) * lx + (p[kn + 1] - p[h + 1]) * ly + (p[kn + 2] - p[h + 2]) * lz) / ll);
      let gx = ly * az - lz * ay, gy = lz * ax - lx * az, gz = lx * ay - ly * ax, gl = Math.sqrt(gx * gx + gy * gy + gz * gz);
      if (gl * gl > 0.09 * ll) { gx /= gl; gy /= gl; gz /= gl;
        e = (p[kn] - p[h]) * gx + (p[kn + 1] - p[h + 1]) * gy + (p[kn + 2] - p[h + 2]) * gz;
        const since = st.clip ? -1 : st.t - st.free, base = -0.03 * sc, em = base + (since > 0 && since < 0.6 ? 0.07 * sstep(0, 0.08, since) * (1 - sstep(0.3, 0.6, since)) * MO.sat(((p[h + 1] - p[ft + 1]) / sc - 0.35) / 0.3) : 0) * sc;
        if (e < em) { split(em - e, base - ((q[kn] - q[h]) * gx + (q[kn + 1] - q[h + 1]) * gy + (q[kn + 2] - q[h + 2]) * gz), sc);
          const den = 0.25 + (1 - t) * (1 - t) / 7 + t * t / 2.2; let lam = MOVE / den, a = lam / 4, bh = lam * (1 - t) / 7, bf = lam * t / 2.2;
          p[kn] += gx * a; p[kn + 1] += gy * a; p[kn + 2] += gz * a; p[ft] -= gx * bf; p[ft + 1] -= gy * bf; p[ft + 2] -= gz * bf; p[h] -= gx * bh; p[h + 1] -= gy * bh; p[h + 2] -= gz * bh;
          if (SLOW > 0) { lam = SLOW / den; a = lam / 4; bh = lam * (1 - t) / 7; bf = lam * t / 2.2; q[kn] += gx * a; q[kn + 1] += gy * a; q[kn + 2] += gz * a; q[ft] -= gx * bf; q[ft + 1] -= gy * bf; q[ft + 2] -= gz * bf; q[h] -= gx * bh; q[h + 1] -= gy * bh; q[h + 2] -= gz * bh; } } }
      // the foot: its toe ahead of the ankle, as the shin sees it
      lx = p[ft] - p[kn]; ly = p[ft + 1] - p[kn + 1]; lz = p[ft + 2] - p[kn + 2]; const l2 = lx * lx + ly * ly + lz * lz || 1e-6;
      gx = ly * az - lz * ay; gy = lz * ax - lx * az; gz = lx * ay - ly * ax; gl = Math.sqrt(gx * gx + gy * gy + gz * gz);
      if (gl * gl > 0.09 * l2) { gx /= gl; gy /= gl; gz /= gl;
        e = (p[toe] - p[ft]) * gx + (p[toe + 1] - p[ft + 1]) * gy + (p[toe + 2] - p[ft + 2]) * gz; lim = 0.05 * sc;
        if (e < lim) { split(lim - e, lim - ((q[toe] - q[ft]) * gx + (q[toe + 1] - q[ft + 1]) * gy + (q[toe + 2] - q[ft + 2]) * gz), sc);
          let a = MOVE * 2.2 / 3, b = MOVE * 0.8 / 3; p[toe] += gx * a; p[toe + 1] += gy * a; p[toe + 2] += gz * a; p[ft] -= gx * b; p[ft + 1] -= gy * b; p[ft + 2] -= gz * b;
          if (SLOW > 0) { a = SLOW * 2.2 / 3; b = SLOW * 0.8 / 3; q[toe] += gx * a; q[toe + 1] += gy * a; q[toe + 2] += gz * a; q[ft] -= gx * b; q[ft + 1] -= gy * b; q[ft + 2] -= gz * b; } } } }
  }
  /* the ground and the level's boxes. A point inside a box goes out by the face it came in through; if it was already
     inside a step ago, by the nearest face on the side his hips are; failing that, by the nearest face. */
  function collide(st) {
    const p = st.p, q = st.q, on = st.on, n = st.n, sc = st.sc, B = st.boxes, hx = st.cx, hy = st.cy, hz = st.cz;
    for (let i = 0, a = 0; i < n; i++, a += 3) { const r = (i < 5 ? PT[i][4] + (DEPTH[i] - PT[i][4]) * st.flat : PT[i][4]) * sc; let x = p[a], y = p[a + 1], z = p[a + 2];
      for (let k = 0; k < B.length; k++) { const b = B[k]; if (b.dead) continue;
        /* a turned box (phys.js, ob): the same test in its own frame, with x and z (now, a step ago, the hips') turned into
           it and the answer turned back; bx0..bz1 are the box's sides in that frame */
        const T = b.ob, tc = T ? b.oc : 1, ts = T ? b.os : 0, cx0 = T ? b.ox : 0, cz0 = T ? b.oz : 0;
        const lx = T ? tc * (x - cx0) - ts * (z - cz0) : x, lz = T ? ts * (x - cx0) + tc * (z - cz0) : z;
        const bx0 = T ? -b.hx : b.minX, bx1 = T ? b.hx : b.maxX, bz0 = T ? -b.hz : b.minZ, bz1 = T ? b.hz : b.maxZ;
        const x0 = bx0 - r, x1 = bx1 + r, y0 = b.minY - r, y1 = b.maxY + r, z0 = bz0 - r, z1 = bz1 + r; if (lx <= x0 || lx >= x1 || y <= y0 || y >= y1 || lz <= z0 || lz >= z1) continue;
        const ox = T ? tc * (q[a] - cx0) - ts * (q[a + 2] - cz0) : q[a], oy = q[a + 1], oz = T ? ts * (q[a] - cx0) + tc * (q[a + 2] - cz0) : q[a + 2];
        const hxl = T ? tc * (hx - cx0) - ts * (hz - cz0) : hx, hzl = T ? ts * (hx - cx0) + tc * (hz - cz0) : hz;
        let ax = -1, best = 1e9, to = 0, m;
        if (ox <= x0 && (m = lx - x0) < best) { best = m; ax = 0; to = x0; } if (ox >= x1 && (m = x1 - lx) < best) { best = m; ax = 0; to = x1; }
        if (oy >= y1 && (m = y1 - y) < best) { best = m; ax = 1; to = y1; } if (oy <= y0 && (m = y - y0) < best) { best = m; ax = 1; to = y0; }
        if (oz <= z0 && (m = lz - z0) < best) { best = m; ax = 2; to = z0; } if (oz >= z1 && (m = z1 - lz) < best) { best = m; ax = 2; to = z1; }
        if (ax < 0) { if (hxl <= bx0 && (m = lx - x0) < best) { best = m; ax = 0; to = x0; } if (hxl >= bx1 && (m = x1 - lx) < best) { best = m; ax = 0; to = x1; }
          if (hzl <= bz0 && (m = lz - z0) < best) { best = m; ax = 2; to = z0; } if (hzl >= bz1 && (m = z1 - lz) < best) { best = m; ax = 2; to = z1; } if (hy >= b.maxY && (m = y1 - y) < best) { best = m; ax = 1; to = y1; } }
        if (ax < 0) { best = lx - x0; ax = 0; to = x0; if ((m = x1 - lx) < best) { best = m; to = x1; } if ((m = y1 - y) < best) { best = m; ax = 1; to = y1; } if ((m = lz - z0) < best) { best = m; ax = 2; to = z0; } if ((m = z1 - lz) < best) { best = m; ax = 2; to = z1; } }
        if (ax === 1) { if (to === y1) { st.nr[i] += to - y; on[i] |= 1; } y = to; q[a + 1] = y; continue; }
        const nlx = ax === 0 ? to : lx, nlz = ax === 2 ? to : lz; on[i] |= 2;
        if (!T) { x = nlx; z = nlz; if (ax === 0) q[a] = x; else q[a + 2] = z; continue; }
        x = cx0 + tc * nlx + ts * nlz; z = cz0 - ts * nlx + tc * nlz;      // (back to the world; the step ago loses its speed across that face only)
        const qx = ax === 0 ? to : ox, qz = ax === 2 ? to : oz; q[a] = cx0 + tc * qx + ts * qz; q[a + 2] = cz0 - ts * qx + tc * qz; }
      if (y < r) { st.nr[i] += r - y; y = r; q[a + 1] = y; on[i] |= 1; }
      p[a] = x; p[a + 1] = y; p[a + 2] = z; }
  }
  function relax(st, iters) {
    const p = st.p, q = st.q, sc = st.sc, cn = st.n < N ? CBODY : CN, t = st.t, TK = st.tk;
    const tf = st.clip ? 0 : MO.sat(1 - (t - st.free) / st.toneT), tn = st.tone * tf * tf; for (let g = 0; g < 4; g++) TK[g] = tn * TONEK[g];
    if (st.tr) { TK[CORE] = Math.max(TK[CORE], 0.035); TK[NECK] = Math.max(TK[NECK], 0.025); }      // (a spine is not a hinge: the trunk and neck keep a little stiffness for good)
    for (let it = 0; it < iters; it++) {
      for (let c = 0; c < cn; c++) { const i = CI[c] * 3, j = CJ[c] * 3, dx = p[j] - p[i], dy = p[j + 1] - p[i + 1], dz = p[j + 2] - p[i + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6, lo = c === KS0 || c === KS1 ? st.ks : CLO[c] * sc, hi = CHI[c] * sc;
        if (d >= lo && d <= hi) continue; const under = d < lo, wi = CW[c], wj = 1 - wi; let k = (d - (under ? lo : hi)) / d;
        if (lo !== hi) {      // a limit, not a rod: see split()
          const ex = q[j] - q[i], ey = q[j + 1] - q[i + 1], ez = q[j + 2] - q[i + 2], dq = Math.sqrt(ex * ex + ey * ey + ez * ez); split(under ? lo - d : d - hi, under ? lo - dq : dq - hi, sc);
          if (SLOW > 0) { const ks = (under ? -SLOW : SLOW) / d; q[i] += dx * ks * wi; q[i + 1] += dy * ks * wi; q[i + 2] += dz * ks * wi; q[j] -= dx * ks * wj; q[j + 1] -= dy * ks * wj; q[j + 2] -= dz * ks * wj; }
          k = (under ? -MOVE : MOVE) / d; }
        p[i] += dx * k * wi; p[i + 1] += dy * k * wi; p[i + 2] += dz * k * wi; p[j] -= dx * k * wj; p[j + 1] -= dy * k * wj; p[j + 2] -= dz * k * wj; }
      if (st.tr) for (let c = 0; c < TONE.length; c++) { const tk = TK[TONE[c][2]]; if (!tk) continue; const i = TONE[c][0] * 3, j = TONE[c][1] * 3, dx = p[j] - p[i], dy = p[j + 1] - p[i + 1], dz = p[j + 2] - p[i + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6;
        const k = (d - st.tr[c]) / d * tk, wi = TONE[c][3], wj = 1 - wi; p[i] += dx * k * wi; p[i + 1] += dy * k * wi; p[i + 2] += dz * k * wi; p[j] -= dx * k * wj; p[j + 1] -= dy * k * wj; p[j + 2] -= dz * k * wj; }
      for (let c = 0; c < st.act.length; c++) { const A = st.act[c]; if (t >= A[3]) continue; const i = A[0] * 3, j = A[1] * 3, dx = p[j] - p[i], dy = p[j + 1] - p[i + 1], dz = p[j + 2] - p[i + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6;
        if (d <= A[2]) continue; const k = (d - A[2]) / d * 0.1 * sstep(A[3], A[3] * 0.7, t), wi = PT[A[1]][5] / (PT[A[0]][5] + PT[A[1]][5]), wj = 1 - wi; p[i] += dx * k * wi; p[i + 1] += dy * k * wi; p[i + 2] += dz * k * wi; p[j] -= dx * k * wj; p[j + 1] -= dy * k * wj; p[j + 2] -= dz * k * wj; }
      if (st.n === N) { const i = G0 * 3, j = G1 * 3, dx = p[j] - p[i], dy = p[j + 1] - p[i + 1], dz = p[j + 2] - p[i + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6, k = (d - st.gunLen) / d * 0.5;      // the weapon: one stiff rod
        p[i] += dx * k; p[i + 1] += dy * k; p[i + 2] += dz * k; p[j] -= dx * k; p[j + 1] -= dy * k; p[j + 2] -= dz * k; }
      joints(st); collide(st);
    }
  }
  /* a shove: velocity (metres a second) added to point i */
  const shove = (st, i, x, y, z) => { st.q[i * 3] -= x * STEP; st.q[i * 3 + 1] -= y * STEP; st.q[i * 3 + 2] -= z * STEP; };
  /* the moment the plan lets go: the shape he has is what his muscles hold for a moment, and the round's last shove lands
     on the part it struck */
  function handOver(st) {
    const C = st.clip, p = st.p; st.clip = null; st.free = st.t; st.tone = C.tone; st.toneT = C.toneT;
    for (let c = 0; c < TONE.length; c++) { const i = TONE[c][0] * 3, j = TONE[c][1] * 3, m = TONE[c][4]; let d = Math.hypot(p[j] - p[i], p[j + 1] - p[i + 1], p[j + 2] - p[i + 2]);
      if (m >= 0) d = MO.clamp(d, CLO[m] * st.sc + 0.004, Math.max(CLO[m] * st.sc + 0.004, CHI[m] * st.sc - 0.004)); st.tr[c] = d; }
    const pts = SHOVE[st.part] || SHOVE.chest, v = C.imp; for (const i of pts) shove(st, i, st.ux * v, 0.05 * v, st.uz * v);
    if (C.tip) { const tx = st.ch * C.tip, tz = -st.sh * C.tip;      // tipped over sideways (a leg kill): his left is (cos h, -sin h) in the world; each point the more the higher it is, so he goes over as one piece
      for (let i = 0; i < G0; i++) { const k = Math.max(0, p[i * 3 + 1] - st.oy - 0.15); shove(st, i, tx * k, 0, tz * k); } }
    if (C.hands) { const D = (i, j) => Math.hypot(p[j * 3] - p[i * 3], p[j * 3 + 1] - p[i * 3 + 1], p[j * 3 + 2] - p[i * 3 + 2]), T = st.t + 0.5 + Math.random() * 0.4;      // the hands stay on the wound a while: [point, point, the distance pulled to, until when]
      st.act.push([AL, W, Math.min(D(AL, W), 0.2 * st.sc), T], [AR, W, Math.min(D(AR, W), 0.2 * st.sc), T]); }
  }
  /* the weapon leaves his hands: it keeps the speed his hips have (not the swing of his trunk, which threw it up in the air
     when he was knocked back), tossed a little ahead of him and turning as it goes */
  function drop(st) {
    st.dropped = true; if (st.n < N) return; const r = Math.random, f = 0.25 + r() * 0.35, sx = Math.sin(st.h), sz = Math.cos(st.h), sp = (r() - 0.5) * 1.6, p = st.p, q = st.q;
    for (let k = 0; k < 3; k++) { const v = ((p[k] - q[k]) + (p[3 + k] - q[3 + k])) / 2; q[G0 * 3 + k] = p[G0 * 3 + k] - v; q[G1 * 3 + k] = p[G1 * 3 + k] - v; }
    shove(st, G0, sx * f + st.ux * 0.3 - sz * sp * 0.5, -0.2 + r() * 0.3, sz * f + st.uz * 0.3 + sx * sp * 0.5); shove(st, G1, sx * f + st.ux * 0.3 + sz * sp * 0.5, -0.5 + r() * 0.3, sz * f + st.uz * 0.3 - sx * sp * 0.5);
  }
  /* a blast throws him: every point away from it, the nearer ones harder (so he turns over as he goes), and up; arms and
     legs flung */
  function blast(st, k) {
    const p = st.p, n = st.n, r = Math.random, bx = k.x, by = (k.y || 0) - 0.4, bz = k.z, f = k.f || 4;
    for (let i = 0; i < n; i++) { const x = p[i * 3] - bx, y = p[i * 3 + 1] - by, z = p[i * 3 + 2] - bz, l = Math.hypot(x, y, z) || 1, near = MO.clamp(1.9 / (0.7 + l), 0.55, 1.6), v = f * near * (0.85 + r() * 0.3);
      shove(st, i, x / l * v, Math.max(0.3, y / l) * v * 0.55 + f * 0.3, z / l * v); }
    for (const i of [EL, AL, ER, AR, KL, FL, KR, FR]) shove(st, i, (r() - 0.5) * 3, r() * 1.5, (r() - 0.5) * 3);
  }
  function step(st) {
    const p = st.p, q = st.q, o = st.o, on = st.on, nr = st.nr, n = st.n, drag = st.t > 2.5 ? 0.9 : 0.992; o.set(p);
    for (let i = 0, a = 0; i < n; i++, a += 3) { let vx = (p[a] - q[a]) * drag, vy = (p[a + 1] - q[a + 1]) * drag - GRAV, vz = (p[a + 2] - q[a + 2]) * drag; const s2 = vx * vx + vy * vy + vz * vz;
      if (s2 > VMAX * VMAX) { const k = VMAX / Math.sqrt(s2); vx *= k; vy *= k; vz *= k; }
      q[a] = p[a]; q[a + 1] = p[a + 1]; q[a + 2] = p[a + 2]; p[a] += vx; p[a + 1] += vy; p[a + 2] += vz; on[i] = 0; nr[i] = 0; }
    if (st.clip) { if (st.t >= st.clip.rel && !st.dropped) drop(st); drive(st); track(st); if (st.t >= st.clip.T) handOver(st); }
    // face down and propped on his knees, the thighs do not stay folded under him: the hips open nearly straight (the knee to the
    // shoulder 0.93 m; 0.8 until December 2026 left him kneeling with his hips up), and he slides out flat (sitting slumped over his
    // legs, hips on the ground, he stays as he is)
    { const want = (0.45 + 0.48 * sstep(0.1, 0.5, st.t - st.free) * sstep(-0.2, -0.6, st.fy) * sstep(0.14, 0.2, st.cy / st.sc)) * st.sc; st.ks += MO.clamp(want - st.ks, -0.01, 0.012); }
    relax(st, ITER);
    // what rests on the ground rubs, the harder it is pressed down the more (and holds still if that is enough to stop it); against a wall it drags
    let big = 0;
    for (let i = 0, a = 0; i < n; i++, a += 3) {
      if (on[i] & 1) { const vx = p[a] - q[a], vz = p[a + 2] - q[a + 2], v = Math.sqrt(vx * vx + vz * vz), f = 0.8 * nr[i] + 0.0006; if (v <= f) { q[a] = p[a]; q[a + 2] = p[a + 2]; } else { const k = 1 - f / v; q[a] = p[a] - vx * k; q[a + 2] = p[a + 2] - vz * k; } }
      else if (on[i] & 2) { const vy = p[a + 1] - q[a + 1]; q[a + 1] = p[a + 1] - vy * 0.9; }
      const mx = p[a] - o[a], my = p[a + 1] - o[a + 1], mz = p[a + 2] - o[a + 2], m2 = mx * mx + my * my + mz * mz; if (m2 > big) big = m2; }
    st.t += STEP; st.calm = !st.clip && big < 7e-7 ? st.calm + STEP : 0; if ((st.calm > 0.4 && st.t > st.free + 0.6) || st.t > 6) st.asleep = true;
  }

  /* ---------------- the figure from the points ---------------- */
  /* set L[i] to the place of each point between the last step and this one, in the soldier's own frame (the group: turned by his heading, scaled) */
  function local(st, g, alpha, co, si) {
    const p = st.p, o = st.o, gx = g.position.x, gy = g.position.y, gz = g.position.z, ix = 1 / g.scale.x, iy = 1 / g.scale.y;
    for (let i = 0, a = 0; i < st.n; i++, a += 3) { const x = o[a] + (p[a] - o[a]) * alpha - gx, y = o[a + 1] + (p[a + 1] - o[a + 1]) * alpha - gy, z = o[a + 2] + (p[a + 2] - o[a + 2]) * alpha - gz;
      L[i].set((x * co - z * si) * ix, y * iy, (x * si + z * co) * ix); }
  }
  /* a limb of two bones from the joint at P0 through the points mid and end. The joint between them is a hinge: its axis is
     carried from frame to frame (kept square to the upper bone) and turned towards the axis of the bend itself the more the
     joint is bent, so a straight limb does not spin. sign: +1 a knee, -1 an elbow. Leaves the upper bone's rotation in Q1,
     the lower's in Q2 (both in the soldier's frame) and the end joint in P2. */
  function limb(hinge, mid, end, len1, len2, sign, rate) {
    d1.subVectors(L[mid], P0).normalize(); P1.copy(P0).addScaledVector(d1, len1); d2.subVectors(L[end], P1).normalize(); P2.copy(P1).addScaledVector(d2, len2);
    hinge.addScaledVector(d1, -hinge.dot(d1)); if (hinge.lengthSq() < 1e-6) { if (Math.abs(d1.z) < 0.9) hinge.set(d1.y, -d1.x, 0); else hinge.set(0, d1.z, -d1.y); } hinge.normalize();
    cr.crossVectors(d1, d2); const cl = cr.length();
    if (cl > 0.06) { cr.multiplyScalar(sign / cl); const w = sstep(0.06, 0.4, cl) * rate; hinge.lerp(cr, w).addScaledVector(d1, -hinge.dot(d1)); if (hinge.lengthSq() < 1e-6) hinge.copy(cr); hinge.normalize(); }
    Y.copy(d1).negate(); Z.crossVectors(hinge, Y); basis(Q1, hinge, Y, Z);
    X.copy(hinge).addScaledVector(d2, -hinge.dot(d2)).normalize(); Y.copy(d2).negate(); Z.crossVectors(X, Y); basis(Q2, X, Y, Z);
  }
  /* pose the figure from the points. e: how far the pose he died in has given way to the points' own (0 to 1). */
  function pose(st, s, alpha, dt) {
    const b = s.b, g = s.group, O = st.O, tt = st.t + alpha * STEP, e = st.O ? sstep(0, 0.15, tt) : 1, rate = st.O ? MO.sat(dt * 14) : 1, eh = st.O ? sstep(st.rel, st.rel + 0.22, tt) : 1;
    // the group goes with the hips, so the figure stays inside its own bounds and s.x, s.z say where the body lies
    const p = st.p, o = st.o; s.x = (o[0] + (p[0] - o[0]) * alpha + o[3] + (p[3] - o[3]) * alpha) / 2; s.z = (o[2] + (p[2] - o[2]) * alpha + o[5] + (p[5] - o[5]) * alpha) / 2; g.position.set(s.x, s.y, s.z);
    local(st, g, alpha, Math.cos(st.h), Math.sin(st.h));
    const put2 = (n, q) => { const bn = b[n]; bn.quaternion.copy(q); if (O) bn.quaternion.multiply(Qt.copy(O[n]).slerp(IDQ, e)); };
    // trunk
    X.subVectors(L[HL], L[HR]).normalize(); v0.addVectors(L[HL], L[HR]).multiplyScalar(0.5); Y.subVectors(L[W], v0); Y.addScaledVector(X, -Y.dot(X)).normalize(); Z.crossVectors(X, Y); basis(Qh, X, Y, Z);
    hipsP.copy(v0).addScaledVector(Y, 0.05);
    Xc.subVectors(L[SL], L[SR]).normalize(); v1.addVectors(L[SL], L[SR]).multiplyScalar(0.5); Uc.subVectors(v1, L[W]); Uc.addScaledVector(Xc, -Uc.dot(Xc)).normalize(); Zc.crossVectors(Xc, Uc); basis(Qc, Xc, Uc, Zc);
    Qs.copy(Qh).slerp(Qc, 0.5);
    b.hips.position.copy(hipsP); if (O) b.hips.position.addScaledVector(st.Op, 1 - e);
    put2('hips', Qh); put2('spine', Qi.copy(Qh).invert().multiply(Qs)); put2('chest', Qi.copy(Qs).invert().multiply(Qc));
    chestP.copy(hipsP).add(v0.set(0, 0.11, 0).applyQuaternion(Qh)).add(v0.set(0, 0.18, 0).applyQuaternion(Qs));
    // head: along the line from the neck to its point, turned to one side as he comes to rest (further when he lies face down)
    P0.copy(chestP).add(v0.set(0, 0.27, 0).applyQuaternion(Qc)); Y.subVectors(L[HD], P0).normalize(); X.copy(Xc).addScaledVector(Y, -Xc.dot(Y)).normalize(); Z.crossVectors(X, Y); basis(Q1, X, Y, Z);
    st.turn = MO.damp(st.turn, st.clip ? 0 : st.side * MO.lerp(0.4, 1.15, MO.sat(-Zc.y * 1.6)) * sstep(0.25, 1.2, st.t - st.free), 6, dt); Q1.multiply(Qt.setFromEuler(EU.set(0, st.turn, 0)));
    put2('head', Qi.copy(Qc).invert().multiply(Q1));
    // arms (the hands keep their grip while the weapon is held, then go slack)
    for (let k = 0; k < 2; k++) { const n = k ? 'r' : 'l';
      P0.copy(chestP).add(v0.set(k ? -0.2 : 0.2, 0.19, 0).applyQuaternion(Qc)); limb(st.hinge[k], k ? ER : EL, k ? AR : AL, 0.3, 0.26, -1, rate);
      put2(n + 'Up', Qi.copy(Qc).invert().multiply(Q1)); put2(n + 'Fo', Qi.copy(Q1).invert().multiply(Q2)); b[n + 'Ha'].quaternion.copy(st.hand[k]).slerp(HAND, eh); }
    // legs and feet
    for (let k = 0; k < 2; k++) { const n = k ? 'r' : 'l', H = st.hinge[2 + k];
      P0.copy(hipsP).add(v0.set(k ? -0.105 : 0.105, -0.05, 0).applyQuaternion(Qh)); limb(H, k ? KR : KL, k ? FR : FL, 0.425, 0.41, 1, rate);
      put2(n + 'Th', Qi.copy(Qh).invert().multiply(Q1)); put2(n + 'Sh', Qi.copy(Q1).invert().multiply(Q2));
      Z.subVectors(L[k ? TR : TL], P2).normalize(); X.copy(H).addScaledVector(Z, -H.dot(Z)); if (X.lengthSq() < 1e-6) X.copy(Xc).addScaledVector(Z, -Xc.dot(Z)); X.normalize(); Y.crossVectors(Z, X); basis(Q1, X, Y, Z); Q1.multiply(FOOT);
      put2(n + 'Ft', Qi.copy(Q2).invert().multiply(Q1)); }
    // the weapon: along its two points, rolling onto its side as it comes to rest; placed in the frame of the chest as it now is
    if (st.n === N) {
      Z.subVectors(L[G1], L[G0]).normalize(); const X0 = st.gunX; X0.addScaledVector(Z, -X0.dot(Z)).normalize();
      v0.set(0, st.gunUp, 0).addScaledVector(Z, -st.gunUp * Z.y); if (v0.lengthSq() > 0.02) { v0.normalize(); X0.lerp(v0, MO.sat(dt * 9) * sstep(0.12, 0.5, st.t - st.rel)).addScaledVector(Z, -X0.dot(Z)).normalize(); }
      Y.crossVectors(Z, X0); basis(Q1, X0, Y, Z); P1.copy(L[G0]).addScaledVector(Z, st.gunAt);
      Qt.copy(b.hips.quaternion).multiply(b.spine.quaternion); v1.copy(b.hips.position).add(v0.copy(b.spine.position).applyQuaternion(b.hips.quaternion)).add(v0.copy(b.chest.position).applyQuaternion(Qt)); Qt.multiply(b.chest.quaternion).invert();
      b.gun.quaternion.copy(Qt).multiply(Q1); b.gun.position.copy(P1).sub(v1).applyQuaternion(Qt);
    }
  }

  RG.make = (s, k) => {
    k = k || { x: s.x, y: s.y + 1.2, z: s.z, dx: 0, dy: 0, dz: 1, f: 12, kind: 'shot' };
    const g = s.group, b = s.b, n = s.mg ? N - 2 : N, sc = (g.scale.x + g.scale.y) / 2;
    const st = { n: n, p: new Float32Array(N * 3), q: new Float32Array(N * 3), o: new Float32Array(N * 3), on: new Uint8Array(N), nr: new Float32Array(N), ks: 0.45 * sc, sc: sc, t: 0, acc: 0, calm: 0, asleep: false, h: g.rotation.y,
      tk: [0, 0, 0, 0], tr: null, act: [], boxes: [], hinge: [V(), V(), V(), V()], hand: [b.lHa.quaternion.clone(), b.rHa.quaternion.clone()], tone: 0, toneT: 0.3, free: 0, clip: null, dropped: false, rel: 0, kind: '',
      gunX: V(), gunUp: 1, gunLen: 0.8, gunAt: s.kind === 's' ? 0.3 : 0.25, O: null, Op: V(), turn: 0, side: Math.random() < 0.5 ? 1 : -1, part: '', flat: 0, cx: 0, cy: 0, cz: 0, fx: 0, fy: 0, fz: 1, ux: 0, uy: 1, uz: 0, lx: 1, ly: 0, lz: 0,
      ox: s.x, oy: s.y, oz: s.z, ch: Math.cos(g.rotation.y), sh: Math.sin(g.rotation.y), L0: new Float32Array(N * 3), c0: [0, 0, 0], w0: [0, 0, 0], n0: [0, 0, 0], kp: new Float32Array(6), ep: new Float32Array(6), len: [0.3, 0.26, 0.425, 0.41], pw: 0 };
    g.updateMatrixWorld(true); const p = st.p, set = (i, v) => { p[i * 3] = v.x; p[i * 3 + 1] = v.y; p[i * 3 + 2] = v.z; };
    for (const nm in FROM) { const F = FROM[nm]; set(ID[nm], v0.set(F[1] || 0, F[2] || 0, F[3] || 0).applyMatrix4(b[F[0]].matrixWorld)); }
    set(W, v0.setFromMatrixPosition(b.spine.matrixWorld).add(v1.setFromMatrixPosition(b.chest.matrixWorld)).multiplyScalar(0.5));
    if (n === N) { const a = s.kind === 's' ? -0.3 : -0.25, c = s.kind === 's' ? 0.35 : 0.55; set(G0, v0.set(0, 0, a).applyMatrix4(b.gun.matrixWorld)); set(G1, v0.set(0, 0, c).applyMatrix4(b.gun.matrixWorld)); st.gunLen = Math.hypot(p[G1 * 3] - p[G0 * 3], p[G1 * 3 + 1] - p[G0 * 3 + 1], p[G1 * 3 + 2] - p[G0 * 3 + 2]); }
    // the boxes he could land on or against: everything within a few metres
    const R = k.kind === 'blast' ? 6 : 3.5; for (const bx of MO.phys.boxes) if (!bx.dead && bx.maxX > s.x - R && bx.minX < s.x + R && bx.maxZ > s.z - R && bx.minZ < s.z + R) st.boxes.push(bx);
    // settle the points into a shape the rods allow (the pose he died in is close to one, not exactly one), without that counting as movement
    st.q.set(p); frames(st); relax(st, 12); st.q.set(p); st.o.set(p); frames(st);
    st.tr = new Float32Array(TONE.length);
    for (let c = 0; c < TONE.length; c++) { const i = TONE[c][0] * 3, j = TONE[c][1] * 3; st.tr[c] = Math.hypot(p[j] - p[i], p[j + 1] - p[i + 1], p[j + 2] - p[i + 2]); }
    // hinge axes as the bones have them now (their own x, in the soldier's frame); the weapon's side
    const inv = Qi.copy(g.quaternion).invert(), ax = (bn, out) => out.set(1, 0, 0).applyQuaternion(bn.getWorldQuaternion(Qt)).applyQuaternion(inv).normalize();
    ax(b.lUp, st.hinge[0]); ax(b.rUp, st.hinge[1]); ax(b.lTh, st.hinge[2]); ax(b.rTh, st.hinge[3]); ax(b.gun, st.gunX); st.gunUp = st.gunX.y < 0 ? -1 : 1;
    // the pose he died in, in his own frame (x his left, z his front, from his feet), for the directed part
    const L0 = st.L0, c = st.ch, sn = st.sh;
    for (let i = 0; i < N; i++) { const x = p[i * 3] - st.ox, z = p[i * 3 + 2] - st.oz; L0[i * 3] = x * c - z * sn; L0[i * 3 + 1] = p[i * 3 + 1] - st.oy; L0[i * 3 + 2] = x * sn + z * c; }
    const at = (i, k) => L0[i * 3 + k];
    for (let k = 0; k < 3; k++) { st.c0[k] = (at(HL, k) + at(HR, k)) / 2; st.w0[k] = at(W, k); st.n0[k] = (at(SL, k) + at(SR, k)) / 2; }
    const dist = (i, j) => Math.hypot(at(j, 0) - at(i, 0), at(j, 1) - at(i, 1), at(j, 2) - at(i, 2)); st.len[0] = dist(SL, EL); st.len[1] = dist(EL, AL); st.len[2] = dist(HL, KL); st.len[3] = dist(KL, FL);
    // which way each knee and elbow bends now (off the line from its root to its end); the front, or behind and out, when straight
    for (let k = 0; k < 4; k++) { const R0 = [HL, HR, SL, SR][k], M = [KL, KR, EL, ER][k], E = [FL, FR, AL, AR][k], o = (k & 1) * 3, out = k < 2 ? st.kp : st.ep;
      let lx = at(E, 0) - at(R0, 0), ly = at(E, 1) - at(R0, 1), lz = at(E, 2) - at(R0, 2); const ll = lx * lx + ly * ly + lz * lz || 1e-6, t = ((at(M, 0) - at(R0, 0)) * lx + (at(M, 1) - at(R0, 1)) * ly + (at(M, 2) - at(R0, 2)) * lz) / ll;
      let px = at(M, 0) - at(R0, 0) - lx * t, py = at(M, 1) - at(R0, 1) - ly * t, pz = at(M, 2) - at(R0, 2) - lz * t, pl = Math.hypot(px, py, pz);
      if (k < 2 && (pl < 0.025 || pz < 0)) { px = 0; py = 0; pz = 1; pl = 1; } else if (k >= 2 && pl < 0.025) { px = (k === 2 ? 0.35 : -0.35); py = -0.3; pz = -0.85; pl = Math.hypot(px, py, pz); }
      out[o] = px / pl; out[o + 1] = py / pl; out[o + 2] = pz / pl; }
    // the part struck
    if (k.kind === 'blast') st.part = 'blast';
    else if (k.kind === 'melee') st.part = 'melee';
    else if (k.head || k.zone === 'head') st.part = 'head';
    else if (k.zone && SHOVE[k.zone]) st.part = k.zone;
    else { let dx = k.dx || 0, dy = k.dy || 0, dz = k.dz || 0; const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l; let best = 1e9; st.part = 'chest';
      for (const P of PARTS) { if (P[3] === 'head') continue; const i = P[0] * 3, j = P[1] * 3, d = Math.sqrt(segSeg(k.x - dx * 0.4, k.y - dy * 0.4, k.z - dz * 0.4, dx * 1.3, dy * 1.3, dz * 1.3, p[i], p[i + 1], p[i + 2], p[j] - p[i], p[j + 1] - p[i + 1], p[j + 2] - p[i + 2])) - P[2] * sc;
        if (d < best) { best = d; st.part = P[3]; } } }
    st.clip = plan(st, s, k); st.kind = st.clip ? st.clip.kind : 'blast'; st.rel = st.clip ? st.clip.rel : 0;
    // the group moves to the hips; the hips bone takes up the difference, so nothing is seen to move
    { const nx = (p[0] + p[3]) / 2, nz = (p[2] + p[5]) / 2, ex = nx - s.x, ez = nz - s.z, co = Math.cos(st.h), si = Math.sin(st.h);
      b.hips.position.x -= (ex * co - ez * si) / g.scale.x; b.hips.position.z -= (ex * si + ez * co) / g.scale.x; s.x = nx; s.z = nz; g.position.set(nx, s.y, nz); }
    // how far the pose he died in is from the points' own pose, bone by bone: that difference fades over the first 0.15 s
    const A = {}, names = ['hips', 'spine', 'chest', 'head', 'lUp', 'lFo', 'rUp', 'rFo', 'lTh', 'lSh', 'lFt', 'rTh', 'rSh', 'rFt']; names.forEach((nm) => { A[nm] = b[nm].quaternion.clone(); }); const hp = b.hips.position.clone(), gq = b.gun.quaternion.clone(), gp = b.gun.position.clone();
    pose(st, s, 1, 0); st.O = {}; names.forEach((nm) => { st.O[nm] = b[nm].quaternion.clone().invert().multiply(A[nm]); b[nm].quaternion.copy(A[nm]); }); st.Op.copy(hp).sub(b.hips.position); b.hips.position.copy(hp); b.gun.quaternion.copy(gq); b.gun.position.copy(gp);
    b.lHa.quaternion.copy(st.hand[0]); b.rHa.quaternion.copy(st.hand[1]); st.turn = 0;
    if (!st.clip) { blast(st, k); drop(st); st.tone = 0; st.free = 0; }
    return st;
  };
  RG.update = (st, s, dt) => {
    if (st.asleep) return;
    st.acc += Math.min(dt, 0.05); let k = 0; while (st.acc >= STEP && k < 3 && !st.asleep) { step(st); st.acc -= STEP; k++; } if (st.acc > STEP) st.acc = STEP;
    pose(st, s, st.asleep ? 1 : st.acc / STEP, dt);
  };
})();
