/* Midnight Ops: how a soldier falls. When he dies his body becomes sixteen points joined by rods (hips, waist,
   shoulders, head, elbows, hands, knees, ankles, toes; two more for the weapon he drops) that fall under gravity,
   land on the ground and on the level's boxes, and cannot bend where a body cannot. The killing hit shoves the
   points nearest the bullet's line, and decides which muscles let go first, so where he was hit, from which side,
   with what, and what he was doing at that moment decide how he goes down: no two falls are the same. Each frame
   the skinned figure is posed from the points, eased in from the pose he died in so nothing snaps.

   MO.rag.make(soldier, kill) -> state; MO.rag.update(state, soldier, dt). kill = { x, y, z (where the hit landed),
   dx, dy, dz (the way it was travelling), f (how hard), kind ('shot', 'blast' or 'melee'), head, vx, vz (how he was
   moving) }. Everything here is in metres and seconds, in the world's frame. */
(function () {
  'use strict';
  const MO = window.MO, RG = MO.rag = {}, PI = Math.PI;
  const STEP = 1 / 60, GRAV = 9.8 * STEP * STEP, VMAX = 9 * STEP, ITER = 10, SOFT = 0.0012, EASE = 0.025;      // a limit that is already overrun is made good by EASE of the overrun a pass (ten passes a step), SOFT metres a pass at most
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
  lim('HL', 'SL', 0.91, 1.03); lim('HR', 'SR', 0.91, 1.03); lim('HL', 'SR', 0.91, 1.04); lim('HR', 'SL', 0.91, 1.04);        // how far the waist bends (about fifty degrees forward) and twists
  lim('HD', 'SL', 0.9, 1.05); lim('HD', 'SR', 0.9, 1.05); lim('HD', 'W', 0.92, 1.01);                                        // the neck
  for (const s of ['L', 'R']) { const o = s === 'L' ? 'R' : 'L';
    rod('S' + s, 'E' + s); rod('E' + s, 'A' + s); apart('S' + s, 'A' + s, 0.2);                                              // arm; the elbow folds so far
    rod('H' + s, 'K' + s); rod('K' + s, 'F' + s); rod('F' + s, 'T' + s); lim('K' + s, 'T' + s, 0.86, 1.16); apart('H' + s, 'F' + s, 0.44);      // leg, foot, ankle; the knee folds so far
    // the body gets in its own way
    apart('A' + s, 'W', 0.16); apart('A' + s, 'HD', 0.17); apart('E' + s, 'W', 0.17); apart('E' + s, 'HD', 0.16); apart('A' + s, 'S' + o, 0.13); apart('A' + s, 'HL', 0.13); apart('A' + s, 'HR', 0.13); apart('E' + s, 'S' + o, 0.2);
    apart('K' + s, 'W', 0.4); apart('K' + s, 'S' + s, 0.45); apart('K' + s, 'HD', 0.22); apart('K' + s, 'H' + o, 0.36); apart('F' + s, 'K' + o, 0.15); apart('F' + s, 'H' + o, 0.2); apart('T' + s, 'F' + o, 0.1);
    apart('A' + s, 'K' + s, 0.11); apart('A' + s, 'K' + o, 0.11); }
  con('KL', 'KR', 0.15, 0.85); apart('FL', 'FR', 0.14); apart('TL', 'TR', 0.08); apart('AL', 'AR', 0.07); apart('EL', 'ER', 0.14);
  const KS0 = CI.findIndex((v, c) => v === KL && CJ[c] === SL), KS1 = CI.findIndex((v, c) => v === KR && CJ[c] === SR);       // knee to shoulder: how far the hip folds
  const CBODY = CI.length;
  for (const g of ['G0', 'G1']) { apart(g, 'W', 0.2); apart(g, 'HL', 0.18); apart(g, 'HR', 0.18); apart(g, 'SL', 0.17); apart(g, 'SR', 0.17); apart(g, 'HD', 0.17); }
  const CN = CI.length;
  /* muscle tone: for a moment after the hit he keeps the shape he had (pairs of points held at the distance they
     were at), then lets go. Which groups let go at once is what makes a leg give way or an arm hang. */
  const TONE = [], tone = (a, b, grp) => { const i = ID[a], j = ID[b]; TONE.push([i, j, grp, PT[j][5] / (PT[i][5] + PT[j][5]), CI.findIndex((v, c) => (v === i && CJ[c] === j) || (v === j && CJ[c] === i))]); };
  const CORE = 0, NECK = 1, ARML = 2, ARMR = 3, LEGL = 4, LEGR = 5;
  tone('HL', 'SL', CORE); tone('HR', 'SR', CORE); tone('HL', 'SR', CORE); tone('HR', 'SL', CORE); tone('HD', 'HL', NECK); tone('HD', 'HR', NECK); tone('HD', 'W', NECK);
  for (const s of ['L', 'R']) { const o = s === 'L' ? 'R' : 'L', A = s === 'L' ? ARML : ARMR, G = s === 'L' ? LEGL : LEGR;
    tone('S' + s, 'A' + s, A); tone('W', 'E' + s, A); tone('H' + s, 'E' + s, A); tone('S' + o, 'E' + s, A); tone('W', 'A' + s, A); tone('HD', 'A' + s, A);
    tone('H' + s, 'F' + s, G); tone('S' + s, 'K' + s, G); tone('S' + o, 'K' + s, G); tone('W', 'K' + s, G); tone('H' + o, 'K' + s, G); tone('K' + s, 'T' + s, G); tone('H' + s, 'T' + s, G); }
  tone('KL', 'KR', LEGL); tone('FL', 'FR', LEGR); tone('AL', 'AR', ARMR);
  // the parts a bullet can strike: two points, how thick the part is, what it is
  const PARTS = [[HD, HD, 0.13, 'head'], [W, SL, 0.13, 'chest'], [W, SR, 0.13, 'chest'], [SL, SR, 0.11, 'chest'], [HL, W, 0.13, 'gut'], [HR, W, 0.13, 'gut'], [HL, HR, 0.12, 'gut'],
    [SL, EL, 0.065, 'armL'], [EL, AL, 0.055, 'armL'], [SR, ER, 0.065, 'armR'], [ER, AR, 0.055, 'armR'], [HL, KL, 0.1, 'legL'], [KL, FL, 0.08, 'legL'], [FL, TL, 0.05, 'legL'], [HR, KR, 0.1, 'legR'], [KR, FR, 0.08, 'legR'], [FR, TR, 0.05, 'legR']];
  const TRUNK = [HL, HR, W, SL, SR], TRUNKW = 34;
  /* how long each group keeps its tone, by where he was hit (seconds, before the per-death variation) */
  const HOLD = { head: [0, 0, 0, 0, 0, 0], chest: [0.16, 0.1, 0.12, 0.12, 0.2, 0.2], gut: [0, 0.3, 0.3, 0.3, 0.16, 0.16], armL: [0.24, 0.2, 0, 0.2, 0.3, 0.3], armR: [0.24, 0.2, 0.2, 0, 0.3, 0.3],
    legL: [0.3, 0.3, 0.28, 0.28, 0, 0.34], legR: [0.3, 0.3, 0.28, 0.28, 0.34, 0], melee: [0.16, 0.1, 0.1, 0.1, 0.12, 0.12], blast: [0, 0, 0, 0, 0, 0] };

  const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion();
  const v0 = V(), v1 = V(), v2 = V(), X = V(), Y = V(), Z = V(), Xc = V(), Uc = V(), Zc = V(), d1 = V(), d2 = V(), cr = V(), P0 = V(), P1 = V(), P2 = V(), hipsP = V(), chestP = V();
  const Qh = Q(), Qs = Q(), Qc = Q(), Q1 = Q(), Q2 = Q(), Qt = Q(), Qi = Q(), IDQ = Q(), M4 = new THREE.Matrix4(), EU = new THREE.Euler();
  const L = []; for (let i = 0; i < N; i++) L.push(V());
  const basis = (q, x, y, z) => q.setFromRotationMatrix(M4.makeBasis(x, y, z));
  const FOOT = Q().setFromEuler(EU.set(-0.2743, 0, 0)), HAND = Q().setFromEuler(EU.set(-0.12, 0, 0));        // the foot's own line to its toe point; a slack wrist
  const sstep = (a, b, x) => { const t = MO.sat((x - a) / (b - a)); return t * t * (3 - 2 * t); };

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

  /* the trunk's own directions from its points (world frame): forward and up of the hips, how flat it lies, its middle */
  function frames(st) {
    const p = st.p; let x = p[0] - p[3], y = p[1] - p[4], z = p[2] - p[5], l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l;
    const mx = (p[0] + p[3]) / 2, my = (p[1] + p[4]) / 2, mz = (p[2] + p[5]) / 2; let ux = p[6] - mx, uy = p[7] - my, uz = p[8] - mz; const k = ux * x + uy * y + uz * z; ux -= x * k; uy -= y * k; uz -= z * k; l = Math.hypot(ux, uy, uz) || 1; ux /= l; uy /= l; uz /= l;
    st.lx = x; st.ly = y; st.lz = z; st.ux = ux; st.uy = uy; st.uz = uz; st.fx = y * uz - z * uy; st.fy = z * ux - x * uz; st.fz = x * uy - y * ux; st.cx = mx; st.cy = my; st.cz = mz; st.flat = Math.abs(st.fy);
  }
  /* joints that only bend one way. The spine does not arch back; a thigh does not swing far behind the hips; a knee
     folds backwards only, and is never quite straight (so legs that stop holding him up give way forwards); a foot
     points the way its knee does. The front of a leg is (hip to ankle) x (the hips' left side): that holds however
     far the hip is folded, where a fixed 'forward of the hips' turns over once the leg is raised past it. */
  /* How a one-way limit is made good. need: how far past the limit the points are now; was: how far past it they
     already were a step ago, measured the same way. What this step's own movement added is undone at once (that stops
     the movement dead, and adds nothing). What was already there (the limit itself moved, because the hips it is
     measured from turned, or the passes did not settle) is made good a little at a time and without counting as
     speed: undone at once it would throw the limb. The slow part is in proportion to the overrun, so two limits
     that cannot both be met settle at a point between them instead of taking turns. Leaves how far to move the
     points now in MOVE, and how much of that is the slow part (which the points' last places are moved by too) in SLOW. */
  let MOVE = 0, SLOW = 0;
  function split(need, was, sc) { const pre = was <= 0 ? 0 : was < need ? was : need; SLOW = pre * EASE; if (SLOW > SOFT * sc) SLOW = SOFT * sc; MOVE = need - pre + SLOW; }
  function joints(st) {
    const p = st.p, q = st.q, sc = st.sc; frames(st); const fx = st.fx, fy = st.fy, fz = st.fz, ax = st.lx, ay = st.ly, az = st.lz;
    // (every correction here leaves the body's momentum alone: what one point is moved, the others are moved back, by weight)
    let e = ((p[9] + p[12]) / 2 - p[6]) * fx + ((p[10] + p[13]) / 2 - p[7]) * fy + ((p[11] + p[14]) / 2 - p[8]) * fz, lim = -0.07 * sc;
    if (e < lim) { split(lim - e, lim - (((q[9] + q[12]) / 2 - q[6]) * fx + ((q[10] + q[13]) / 2 - q[7]) * fy + ((q[11] + q[14]) / 2 - q[8]) * fz), sc);
      let a = MOVE * 22 / 34, b = MOVE * 12 / 34; for (let i = 9; i <= 12; i += 3) { p[i] += fx * a; p[i + 1] += fy * a; p[i + 2] += fz * a; } for (let i = 0; i <= 6; i += 3) { p[i] -= fx * b; p[i + 1] -= fy * b; p[i + 2] -= fz * b; }
      if (SLOW > 0) { a = SLOW * 22 / 34; b = SLOW * 12 / 34; for (let i = 9; i <= 12; i += 3) { q[i] += fx * a; q[i + 1] += fy * a; q[i + 2] += fz * a; } for (let i = 0; i <= 6; i += 3) { q[i] -= fx * b; q[i + 1] -= fy * b; q[i + 2] -= fz * b; } }
      }
    for (let s = 0; s < 2; s++) { const h = s * 3, kn = (KL + s * 3) * 3, ft = kn + 3, toe = kn + 6;
      e = (p[kn] - p[h]) * fx + (p[kn + 1] - p[h + 1]) * fy + (p[kn + 2] - p[h + 2]) * fz; lim = -0.13 * sc;
      if (e < lim) { split(lim - e, lim - ((q[kn] - q[h]) * fx + (q[kn + 1] - q[h + 1]) * fy + (q[kn + 2] - q[h + 2]) * fz), sc);
        let a = MOVE * 22 / 26, b = MOVE * 4 / 26; p[kn] += fx * a; p[kn + 1] += fy * a; p[kn + 2] += fz * a; for (let i = 0; i <= 6; i += 3) { p[i] -= fx * b; p[i + 1] -= fy * b; p[i + 2] -= fz * b; }
        if (SLOW > 0) { a = SLOW * 22 / 26; b = SLOW * 4 / 26; q[kn] += fx * a; q[kn + 1] += fy * a; q[kn + 2] += fz * a; for (let i = 0; i <= 6; i += 3) { q[i] -= fx * b; q[i + 1] -= fy * b; q[i + 2] -= fz * b; } }
        }
      // the knee: in front of the line from hip to ankle
      let lx = p[ft] - p[h], ly = p[ft + 1] - p[h + 1], lz = p[ft + 2] - p[h + 2]; const ll = lx * lx + ly * ly + lz * lz || 1e-6, t = MO.sat(((p[kn] - p[h]) * lx + (p[kn + 1] - p[h + 1]) * ly + (p[kn + 2] - p[h + 2]) * lz) / ll);
      let gx = ly * az - lz * ay, gy = lz * ax - lx * az, gz = lx * ay - ly * ax, gl = Math.sqrt(gx * gx + gy * gy + gz * gz);
      if (gl * gl > 0.09 * ll) { gx /= gl; gy /= gl; gz /= gl;
        e = (p[kn] - p[h]) * gx + (p[kn + 1] - p[h + 1]) * gy + (p[kn + 2] - p[h + 2]) * gz;
        // (it may rest a touch past straight, as a leg lying on the ground does; but just after an upright leg lets go the knee is pushed well forward, so it folds at once instead of standing locked)
        const since = st.t - st.hold[LEGL + s], base = -0.03 * sc, em = base + (since > 0 ? 0.09 * sstep(0, 0.1, since) * (1 - sstep(0.3, 0.6, since)) * MO.sat(((p[h + 1] - p[ft + 1]) / sc - 0.35) / 0.3) : 0) * sc;
        if (e < em) { split(em - e, base - ((q[kn] - q[h]) * gx + (q[kn + 1] - q[h + 1]) * gy + (q[kn + 2] - q[h + 2]) * gz), sc);
          const den = 0.25 + (1 - t) * (1 - t) / 7 + t * t / 2.2; let lam = MOVE / den, a = lam / 4, bh = lam * (1 - t) / 7, bf = lam * t / 2.2;
          p[kn] += gx * a; p[kn + 1] += gy * a; p[kn + 2] += gz * a; p[ft] -= gx * bf; p[ft + 1] -= gy * bf; p[ft + 2] -= gz * bf; p[h] -= gx * bh; p[h + 1] -= gy * bh; p[h + 2] -= gz * bh;
          if (SLOW > 0) { lam = SLOW / den; a = lam / 4; bh = lam * (1 - t) / 7; bf = lam * t / 2.2; q[kn] += gx * a; q[kn + 1] += gy * a; q[kn + 2] += gz * a; q[ft] -= gx * bf; q[ft + 1] -= gy * bf; q[ft + 2] -= gz * bf; q[h] -= gx * bh; q[h + 1] -= gy * bh; q[h + 2] -= gz * bh; }
          } }
      // the foot: its toe ahead of the ankle, as the shin sees it
      lx = p[ft] - p[kn]; ly = p[ft + 1] - p[kn + 1]; lz = p[ft + 2] - p[kn + 2]; const l2 = lx * lx + ly * ly + lz * lz || 1e-6;
      gx = ly * az - lz * ay; gy = lz * ax - lx * az; gz = lx * ay - ly * ax; gl = Math.sqrt(gx * gx + gy * gy + gz * gz);
      if (gl * gl > 0.09 * l2) { gx /= gl; gy /= gl; gz /= gl;
        e = (p[toe] - p[ft]) * gx + (p[toe + 1] - p[ft + 1]) * gy + (p[toe + 2] - p[ft + 2]) * gz; lim = 0.05 * sc;
        if (e < lim) { split(lim - e, lim - ((q[toe] - q[ft]) * gx + (q[toe + 1] - q[ft + 1]) * gy + (q[toe + 2] - q[ft + 2]) * gz), sc);
          let a = MOVE * 2.2 / 3, b = MOVE * 0.8 / 3; p[toe] += gx * a; p[toe + 1] += gy * a; p[toe + 2] += gz * a; p[ft] -= gx * b; p[ft + 1] -= gy * b; p[ft + 2] -= gz * b;
          if (SLOW > 0) { a = SLOW * 2.2 / 3; b = SLOW * 0.8 / 3; q[toe] += gx * a; q[toe + 1] += gy * a; q[toe + 2] += gz * a; q[ft] -= gx * b; q[ft + 1] -= gy * b; q[ft + 2] -= gz * b; }
          } } }
  }
  /* the ground and the level's boxes. A point inside a box goes out by the face it came in through; if it was already
     inside a step ago, by the nearest face on the side his hips are; failing that, by the nearest face. */
  function collide(st) {
    const p = st.p, q = st.q, on = st.on, n = st.n, sc = st.sc, B = st.boxes, hx = st.cx, hy = st.cy, hz = st.cz;
    for (let i = 0, a = 0; i < n; i++, a += 3) { const r = (i < 5 ? PT[i][4] + (DEPTH[i] - PT[i][4]) * st.flat : PT[i][4]) * sc; let x = p[a], y = p[a + 1], z = p[a + 2];
      for (let k = 0; k < B.length; k++) { const b = B[k]; if (b.dead) continue;
        const x0 = b.minX - r, x1 = b.maxX + r, y0 = b.minY - r, y1 = b.maxY + r, z0 = b.minZ - r, z1 = b.maxZ + r; if (x <= x0 || x >= x1 || y <= y0 || y >= y1 || z <= z0 || z >= z1) continue;
        const ox = q[a], oy = q[a + 1], oz = q[a + 2]; let ax = -1, best = 1e9, to = 0, m;
        if (ox <= x0 && (m = x - x0) < best) { best = m; ax = 0; to = x0; } if (ox >= x1 && (m = x1 - x) < best) { best = m; ax = 0; to = x1; }
        if (oy >= y1 && (m = y1 - y) < best) { best = m; ax = 1; to = y1; } if (oy <= y0 && (m = y - y0) < best) { best = m; ax = 1; to = y0; }
        if (oz <= z0 && (m = z - z0) < best) { best = m; ax = 2; to = z0; } if (oz >= z1 && (m = z1 - z) < best) { best = m; ax = 2; to = z1; }
        if (ax < 0) { if (hx <= b.minX && (m = x - x0) < best) { best = m; ax = 0; to = x0; } if (hx >= b.maxX && (m = x1 - x) < best) { best = m; ax = 0; to = x1; }
          if (hz <= b.minZ && (m = z - z0) < best) { best = m; ax = 2; to = z0; } if (hz >= b.maxZ && (m = z1 - z) < best) { best = m; ax = 2; to = z1; } if (hy >= b.maxY && (m = y1 - y) < best) { best = m; ax = 1; to = y1; } }
        if (ax < 0) { best = x - x0; ax = 0; to = x0; if ((m = x1 - x) < best) { best = m; to = x1; } if ((m = y1 - y) < best) { best = m; ax = 1; to = y1; } if ((m = z - z0) < best) { best = m; ax = 2; to = z0; } if ((m = z1 - z) < best) { best = m; ax = 2; to = z1; } }
        if (ax === 0) { x = to; q[a] = x; on[i] |= 2; } else if (ax === 2) { z = to; q[a + 2] = z; on[i] |= 2; } else { if (to === y1) { st.nr[i] += to - y; on[i] |= 1; } y = to; q[a + 1] = y; } }
      if (y < r) { st.nr[i] += r - y; y = r; q[a + 1] = y; on[i] |= 1; }
      p[a] = x; p[a + 1] = y; p[a + 2] = z; }
  }
  function relax(st, iters) {
    const p = st.p, q = st.q, sc = st.sc, cn = st.n < N ? CBODY : CN, t = st.t, TK = st.tk;
    for (let g = 0; g < 6; g++) { const T = st.hold[g]; TK[g] = t < T ? 0.3 * (1 - t / T) * (1 - t / T) : 0; } if (st.tr) { TK[CORE] = Math.max(TK[CORE], 0.035); TK[NECK] = Math.max(TK[NECK], 0.025); }      // (a spine is not a hinge: the trunk and neck keep a little stiffness for good)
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
      for (let c = 0; c < st.act.length; c++) { const A = st.act[c]; if (t >= A[4]) continue; const i = A[0] * 3, j = A[1] * 3, dx = p[j] - p[i], dy = p[j + 1] - p[i + 1], dz = p[j + 2] - p[i + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6;
        const want = A[5] + (A[2] - A[5]) * sstep(0, 0.35, t); if (d <= want) continue; const k = (d - want) / d * A[3] * sstep(A[4], A[4] * 0.7, t), wi = PT[A[1]][5] / (PT[A[0]][5] + PT[A[1]][5]), wj = 1 - wi; p[i] += dx * k * wi; p[i + 1] += dy * k * wi; p[i + 2] += dz * k * wi; p[j] -= dx * k * wj; p[j + 1] -= dy * k * wj; p[j + 2] -= dz * k * wj; }
      if (st.n === N) { const i = G0 * 3, j = G1 * 3, dx = p[j] - p[i], dy = p[j + 1] - p[i + 1], dz = p[j + 2] - p[i + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6, k = (d - st.gunLen) / d * 0.5;      // the weapon: one stiff rod
        p[i] += dx * k; p[i + 1] += dy * k; p[i + 2] += dz * k; p[j] -= dx * k; p[j + 1] -= dy * k; p[j + 2] -= dz * k; }
      joints(st); collide(st);
    }
  }
  function step(st) {
    const p = st.p, q = st.q, o = st.o, on = st.on, nr = st.nr, n = st.n, drag = st.t > 2.5 ? 0.9 : 0.992; o.set(p);
    for (let i = 0, a = 0; i < n; i++, a += 3) { let vx = (p[a] - q[a]) * drag, vy = (p[a + 1] - q[a + 1]) * drag - GRAV, vz = (p[a + 2] - q[a + 2]) * drag; const s2 = vx * vx + vy * vy + vz * vz;
      if (s2 > VMAX * VMAX) { const k = VMAX / Math.sqrt(s2); vx *= k; vy *= k; vz *= k; }
      q[a] = p[a]; q[a + 1] = p[a + 1]; q[a + 2] = p[a + 2]; p[a] += vx; p[a + 1] += vy; p[a + 2] += vz; on[i] = 0; nr[i] = 0; }
   
    // face down and propped on his knees, the thighs do not stay folded under him: the hips open, and he slides out flat (sitting slumped over his legs, hips on the ground, he stays as he is)
    { const want = (0.45 + 0.35 * sstep(0.35, 1.0, st.t) * sstep(-0.2, -0.6, st.fy) * sstep(0.15, 0.22, st.cy / st.sc)) * st.sc; st.ks += MO.clamp(want - st.ks, -0.01, 0.006); }
    relax(st, ITER);
    // what rests on the ground rubs, the harder it is pressed down the more (and holds still if that is enough to stop it); against a wall it drags
    let big = 0;
    for (let i = 0, a = 0; i < n; i++, a += 3) {
      if (on[i] & 1) { const vx = p[a] - q[a], vz = p[a + 2] - q[a + 2], v = Math.sqrt(vx * vx + vz * vz), f = 0.8 * nr[i] + 0.0006; if (v <= f) { q[a] = p[a]; q[a + 2] = p[a + 2]; } else { const k = 1 - f / v; q[a] = p[a] - vx * k; q[a + 2] = p[a + 2] - vz * k; } }
      else if (on[i] & 2) { const vy = p[a + 1] - q[a + 1]; q[a + 1] = p[a + 1] - vy * 0.9; }
      const mx = p[a] - o[a], my = p[a + 1] - o[a + 1], mz = p[a + 2] - o[a + 2], m2 = mx * mx + my * my + mz * mz; if (m2 > big) big = m2; }
   
    st.t += STEP; st.calm = big < 7e-7 ? st.calm + STEP : 0; if ((st.calm > 0.4 && st.t > 0.7) || st.t > 6) st.asleep = true;
  }

  /* set v to the place of a point between the last step and this one, in the soldier's own frame (the group: turned by his heading, scaled) */
  function local(st, g, alpha, co, si) {
    const p = st.p, o = st.o, gx = g.position.x, gy = g.position.y, gz = g.position.z, ix = 1 / g.scale.x, iy = 1 / g.scale.y;
    for (let i = 0, a = 0; i < st.n; i++, a += 3) { const x = o[a] + (p[a] - o[a]) * alpha - gx, y = o[a + 1] + (p[a + 1] - o[a + 1]) * alpha - gy, z = o[a + 2] + (p[a + 2] - o[a + 2]) * alpha - gz;
      L[i].set((x * co - z * si) * ix, y * iy, (x * si + z * co) * ix); }
  }
  /* a limb of two bones from the joint at P0 through the points mid and end. The joint between them is a hinge: its
     axis is carried from frame to frame (kept square to the upper bone) and turned towards the axis of the bend
     itself the more the joint is bent, so a straight limb does not spin. sign: +1 a knee, -1 an elbow. Leaves the
     upper bone's rotation in Q1, the lower's in Q2 (both in the soldier's frame) and the end joint in P2. */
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
    const b = s.b, g = s.group, O = st.O, e = st.O ? sstep(0, 0.32, st.t + alpha * STEP) : 1, rate = st.O ? MO.sat(dt * 14) : 1;
    // the group goes with the hips, so the figure stays inside its own bounds and s.x, s.z say where the body lies
    const p = st.p, o = st.o; s.x = (o[0] + (p[0] - o[0]) * alpha + o[3] + (p[3] - o[3]) * alpha) / 2; s.z = (o[2] + (p[2] - o[2]) * alpha + o[5] + (p[5] - o[5]) * alpha) / 2; g.position.set(s.x, s.y, s.z);
    local(st, g, alpha, Math.cos(st.h), Math.sin(st.h));
    const put = (n, q) => { const bn = b[n]; bn.quaternion.copy(q); if (O) bn.quaternion.multiply(Qt.copy(O[n]).slerp(IDQ, e)); };
    // trunk
    X.subVectors(L[HL], L[HR]).normalize(); v0.addVectors(L[HL], L[HR]).multiplyScalar(0.5); Y.subVectors(L[W], v0); Y.addScaledVector(X, -Y.dot(X)).normalize(); Z.crossVectors(X, Y); basis(Qh, X, Y, Z);
    hipsP.copy(v0).addScaledVector(Y, 0.05);
    Xc.subVectors(L[SL], L[SR]).normalize(); v1.addVectors(L[SL], L[SR]).multiplyScalar(0.5); Uc.subVectors(v1, L[W]); Uc.addScaledVector(Xc, -Uc.dot(Xc)).normalize(); Zc.crossVectors(Xc, Uc); basis(Qc, Xc, Uc, Zc);
    Qs.copy(Qh).slerp(Qc, 0.5);
    b.hips.position.copy(hipsP); if (O) b.hips.position.addScaledVector(st.Op, 1 - e);
    put('hips', Qh); put('spine', Qi.copy(Qh).invert().multiply(Qs)); put('chest', Qi.copy(Qs).invert().multiply(Qc));
    chestP.copy(hipsP).add(v0.set(0, 0.11, 0).applyQuaternion(Qh)).add(v0.set(0, 0.18, 0).applyQuaternion(Qs));
    // head: along the line from the neck to its point, turned to one side as he comes to rest (further when he lies face down)
    P0.copy(chestP).add(v0.set(0, 0.27, 0).applyQuaternion(Qc)); Y.subVectors(L[HD], P0).normalize(); X.copy(Xc).addScaledVector(Y, -Xc.dot(Y)).normalize(); Z.crossVectors(X, Y); basis(Q1, X, Y, Z);
    st.turn = MO.damp(st.turn, st.side * MO.lerp(0.4, 1.15, MO.sat(-Zc.y * 1.6)) * sstep(0.25, 1.2, st.t), 6, dt); Q1.multiply(Qt.setFromEuler(EU.set(0, st.turn, 0)));
    put('head', Qi.copy(Qc).invert().multiply(Q1));
    // arms
    for (let k = 0; k < 2; k++) { const n = k ? 'r' : 'l';
      P0.copy(chestP).add(v0.set(k ? -0.2 : 0.2, 0.19, 0).applyQuaternion(Qc)); limb(st.hinge[k], k ? ER : EL, k ? AR : AL, 0.3, 0.26, -1, rate);
      put(n + 'Up', Qi.copy(Qc).invert().multiply(Q1)); put(n + 'Fo', Qi.copy(Q1).invert().multiply(Q2)); b[n + 'Ha'].quaternion.copy(st.hand[k]).slerp(HAND, e); }
    // legs and feet
    for (let k = 0; k < 2; k++) { const n = k ? 'r' : 'l', H = st.hinge[2 + k];
      P0.copy(hipsP).add(v0.set(k ? -0.105 : 0.105, -0.05, 0).applyQuaternion(Qh)); limb(H, k ? KR : KL, k ? FR : FL, 0.425, 0.41, 1, rate);
      put(n + 'Th', Qi.copy(Qh).invert().multiply(Q1)); put(n + 'Sh', Qi.copy(Q1).invert().multiply(Q2));
      Z.subVectors(L[k ? TR : TL], P2).normalize(); X.copy(H).addScaledVector(Z, -H.dot(Z)); if (X.lengthSq() < 1e-6) X.copy(Xc).addScaledVector(Z, -Xc.dot(Z)); X.normalize(); Y.crossVectors(Z, X); basis(Q1, X, Y, Z); Q1.multiply(FOOT);
      put(n + 'Ft', Qi.copy(Q2).invert().multiply(Q1)); }
    // the weapon: along its two points, rolling onto its side as it comes to rest; placed in the frame of the chest as it now is
    if (st.n === N) {
      Z.subVectors(L[G1], L[G0]).normalize(); const X0 = st.gunX; X0.addScaledVector(Z, -X0.dot(Z)).normalize();
      v0.set(0, st.gunUp, 0).addScaledVector(Z, -st.gunUp * Z.y); if (v0.lengthSq() > 0.02) { v0.normalize(); X0.lerp(v0, MO.sat(dt * 9) * sstep(0.12, 0.5, st.t)).addScaledVector(Z, -X0.dot(Z)).normalize(); }
      Y.crossVectors(Z, X0); basis(Q1, X0, Y, Z); P1.copy(L[G0]).addScaledVector(Z, st.gunAt);
      Qt.copy(b.hips.quaternion).multiply(b.spine.quaternion); v1.copy(b.hips.position).add(v0.copy(b.spine.position).applyQuaternion(b.hips.quaternion)).add(v0.copy(b.chest.position).applyQuaternion(Qt)); Qt.multiply(b.chest.quaternion).invert();
      b.gun.quaternion.copy(Qt).multiply(Q1); b.gun.position.copy(P1).sub(v1).applyQuaternion(Qt);
    }
  }

  /* the killing hit: a shove on the points nearest the bullet's line (a blast shoves them all, outwards), and which
     muscles let go when. Returns the part struck. */
  function strike(st, k, sc) {
    const p = st.p, q = st.q, n = st.n, rnd = Math.random; let part = 'chest';
    const add = (i, x, y, z) => { q[i * 3] -= x * STEP; q[i * 3 + 1] -= y * STEP; q[i * 3 + 2] -= z * STEP; };
    for (let i = 0; i < n; i++) add(i, (k.vx || 0) + (rnd() - 0.5) * 0.3, (rnd() - 0.5) * 0.2, (k.vz || 0) + (rnd() - 0.5) * 0.3);       // he keeps the speed he had; and a little of his own, so two falls never match
    const yaw = (rnd() - 0.5) * 0.9; for (let i = 0; i < n; i++) add(i, -(p[i * 3 + 2] - st.cz) * yaw, 0, (p[i * 3] - st.cx) * yaw);          // (a slight turn about his own middle)
    if (k.kind === 'blast') {
      for (let i = 0; i < n; i++) { let x = p[i * 3] - k.x, y = p[i * 3 + 1] - (k.y - 0.5), z = p[i * 3 + 2] - k.z; const l = Math.hypot(x, y, z) || 1, f = k.f * (0.85 + rnd() * 0.3); add(i, x / l * f, y / l * f + k.f * 0.3, z / l * f); }
      part = 'blast';
    } else {
      let dx = k.dx, dy = k.dy, dz = k.dz; const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l;
      let best = 1e9, a = W, b2 = SL, u = 0.5;
      if (k.head) { a = b2 = HD; part = 'head'; }
      else for (const P of PARTS) { const i = P[0] * 3, j = P[1] * 3, d = Math.sqrt(segSeg(k.x - dx * 0.4, k.y - dy * 0.4, k.z - dz * 0.4, dx * 1.3, dy * 1.3, dz * 1.3, p[i], p[i + 1], p[i + 2], p[j] - p[i], p[j + 1] - p[i + 1], p[j + 2] - p[i + 2])) - P[2] * sc;
        if (d < best) { best = d; a = P[0]; b2 = P[1]; u = seg.t; part = P[3]; } }
      if (part === 'head' && !k.head) part = 'chest';                                    // (a graze past the head that was not counted as a head shot)
      if (k.kind === 'melee') part = 'melee';
      const J = k.f * (0.8 + rnd() * 0.45), cap = 6.5, leg = part === 'legL' || part === 'legR', push = (i, w) => { const dv = Math.min(cap, J * 0.7 * w / PT[i][5]); add(i, dx * dv, dy * dv, dz * dv); };
      if (leg && a < 2) { push(b2, 1); push(b2 + 1, 0.4); }                              // a leg is knocked from under him: the knee and ankle go, not the hips with them
      else if (a === b2) push(a, 1); else { push(a, 1 - u); push(b2, u); }
      if (!leg) for (const i of TRUNK) add(i, dx * J * 0.3 / TRUNKW, dy * J * 0.3 / TRUNKW, dz * J * 0.3 / TRUNKW);
    }
    const H = HOLD[part] || HOLD.chest, v = 0.75 + rnd() * 0.5; for (let g = 0; g < 6; g++) st.hold[g] = H[g] * v * (0.85 + rnd() * 0.3);
    if (part === 'gut') {      // doubles over: both hands to the wound, head and shoulders down
      const T = 0.6 + rnd() * 0.35, D = (i, j) => Math.hypot(p[j * 3] - p[i * 3], p[j * 3 + 1] - p[i * 3 + 1], p[j * 3 + 2] - p[i * 3 + 2]);       // [point, point, the distance pulled to, how firmly, until when, the distance now]
      st.act.push([AL, W, 0.17 * sc, 0.12, T, D(AL, W)], [AR, W, 0.17 * sc, 0.12, T, D(AR, W)], [HD, HL, 0.66 * sc, 0.06, T, D(HD, HL)], [HD, HR, 0.66 * sc, 0.06, T, D(HD, HR)]); }
    return part;
  }

  RG.make = (s, k) => {
    const g = s.group, b = s.b, n = s.mg ? N - 2 : N, sc = (g.scale.x + g.scale.y) / 2;
    const st = { n: n, p: new Float32Array(N * 3), q: new Float32Array(N * 3), o: new Float32Array(N * 3), on: new Uint8Array(N), nr: new Float32Array(N), ks: 0.45 * sc, sc: sc, t: 0, acc: 0, calm: 0, asleep: false, h: g.rotation.y,
      hold: [0, 0, 0, 0, 0, 0], tk: [0, 0, 0, 0, 0, 0], tr: null, act: [], boxes: [], hinge: [V(), V(), V(), V()], hand: [b.lHa.quaternion.clone(), b.rHa.quaternion.clone()],
      gunX: V(), gunUp: 1, gunLen: 0.8, gunAt: s.kind === 's' ? 0.3 : 0.25, O: null, Op: V(), turn: 0, gy: s.y, side: Math.random() < 0.5 ? 1 : -1, part: '', flat: 0, cx: 0, cy: 0, cz: 0, fx: 0, fy: 0, fz: 1, ux: 0, uy: 1, uz: 0, lx: 1, ly: 0, lz: 0 };
    g.updateMatrixWorld(true); const p = st.p, set = (i, v) => { p[i * 3] = v.x; p[i * 3 + 1] = v.y; p[i * 3 + 2] = v.z; };
    for (const nm in FROM) { const F = FROM[nm]; set(ID[nm], v0.set(F[1] || 0, F[2] || 0, F[3] || 0).applyMatrix4(b[F[0]].matrixWorld)); }
    set(W, v0.setFromMatrixPosition(b.spine.matrixWorld).add(v1.setFromMatrixPosition(b.chest.matrixWorld)).multiplyScalar(0.5));
    if (n === N) { const a = s.kind === 's' ? -0.3 : -0.25, c = s.kind === 's' ? 0.35 : 0.55; set(G0, v0.set(0, 0, a).applyMatrix4(b.gun.matrixWorld)); set(G1, v0.set(0, 0, c).applyMatrix4(b.gun.matrixWorld)); st.gunLen = Math.hypot(p[G1 * 3] - p[G0 * 3], p[G1 * 3 + 1] - p[G0 * 3 + 1], p[G1 * 3 + 2] - p[G0 * 3 + 2]); }
    // the boxes he could land on or against: everything within a few metres
    const R = k && k.kind === 'blast' ? 6 : 3.5; for (const bx of MO.phys.boxes) if (!bx.dead && bx.maxX > s.x - R && bx.minX < s.x + R && bx.maxZ > s.z - R && bx.minZ < s.z + R) st.boxes.push(bx);
    // settle the points into a shape the rods allow (the pose he died in is close to one, not exactly one), without that counting as movement
    st.q.set(p); frames(st); relax(st, 12); st.q.set(p); st.o.set(p); frames(st);
    st.tr = new Float32Array(TONE.length);      // (the shape his muscles hold: the settled one, kept inside what the limits allow so the two never pull against each other)
    for (let c = 0; c < TONE.length; c++) { const i = TONE[c][0] * 3, j = TONE[c][1] * 3, m = TONE[c][4]; let d = Math.hypot(p[j] - p[i], p[j + 1] - p[i + 1], p[j + 2] - p[i + 2]);
      if (m >= 0) d = MO.clamp(d, CLO[m] * sc + 0.004, Math.max(CLO[m] * sc + 0.004, CHI[m] * sc - 0.004)); st.tr[c] = d; }
    // hinge axes as the bones have them now (their own x, in the soldier's frame); the weapon's side
    const inv = Qi.copy(g.quaternion).invert(), ax = (bn, out) => out.set(1, 0, 0).applyQuaternion(bn.getWorldQuaternion(Qt)).applyQuaternion(inv).normalize();
    ax(b.lUp, st.hinge[0]); ax(b.rUp, st.hinge[1]); ax(b.lTh, st.hinge[2]); ax(b.rTh, st.hinge[3]); ax(b.gun, st.gunX); st.gunUp = st.gunX.y < 0 ? -1 : 1;
    // how far the pose he died in is from the points' own pose, bone by bone: that difference fades over the first third of a second
    { const nx = (p[0] + p[3]) / 2, nz = (p[2] + p[5]) / 2, ex = nx - s.x, ez = nz - s.z, co = Math.cos(st.h), si = Math.sin(st.h);      // (the group moves to the hips; the hips bone takes up the difference, so nothing is seen to move)
      b.hips.position.x -= (ex * co - ez * si) / g.scale.x; b.hips.position.z -= (ex * si + ez * co) / g.scale.x; s.x = nx; s.z = nz; g.position.set(nx, s.y, nz); }
    const A = {}, names = ['hips', 'spine', 'chest', 'head', 'lUp', 'lFo', 'rUp', 'rFo', 'lTh', 'lSh', 'lFt', 'rTh', 'rSh', 'rFt']; names.forEach((nm) => { A[nm] = b[nm].quaternion.clone(); }); const hp = b.hips.position.clone(), gq = b.gun.quaternion.clone(), gp = b.gun.position.clone();
    pose(st, s, 1, 0); st.O = {}; names.forEach((nm) => { st.O[nm] = b[nm].quaternion.clone().invert().multiply(A[nm]); b[nm].quaternion.copy(A[nm]); }); st.Op.copy(hp).sub(b.hips.position); b.hips.position.copy(hp); b.gun.quaternion.copy(gq); b.gun.position.copy(gp);
    b.lHa.quaternion.copy(st.hand[0]); b.rHa.quaternion.copy(st.hand[1]); st.turn = 0;
    st.part = strike(st, k || { x: s.x, y: s.y + 1.2, z: s.z, dx: 0, dy: 0, dz: 1, f: 12 }, sc);
    return st;
  };
  RG.update = (st, s, dt) => {
    if (st.asleep) return;
    st.acc += Math.min(dt, 0.05); let k = 0; while (st.acc >= STEP && k < 3 && !st.asleep) { step(st); st.acc -= STEP; k++; } if (st.acc > STEP) st.acc = STEP;
    pose(st, s, st.asleep ? 1 : st.acc / STEP, dt);
  };
})();
