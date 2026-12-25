/* WWII: Frontline: the weapons the soldiers carry, as everyone else sees them (December 2026; the player's own are in
   gunmodel.js). Until then each was a flat plank of a stock with boxes on it.

   Built into the soldier's own geometry on his gun bone (enemy.js), round the right hand's grip: +z toward the muzzle, metres.
   The magazine and the bolt hang on a bone of their own, `work` (c.part), so a man can work them (drill.js). GS in enemy.js says where the fists close, and the muzzle and the butt plate are where they always were, so the poses, the
   muzzle flash and the hit tests are untouched. A stock is one lofted piece (rail()): oval sections along the weapon, each
   with its own top, bottom and width. */
(function () {
  'use strict';
  const MO = window.MO, A = MO.arms = {}, PI = Math.PI, V3 = THREE.Vector3, xf = MO.xf;
  /* a lofted bar: S its sections [z, bottom, top, half its width, how square (2 an ellipse, 4 a rounded box)], n points round
     each; a section given twice over (within a hair) makes a crease. Its ends are closed */
  function rail(S, n) {
    const P = [], N = [], I = [], a = new V3(), b = new V3(), c = new V3(), at = (s, k) => { const u = k / n * 2 * PI, x = Math.cos(u), y = Math.sin(u), e = 2 / (s[4] || 3); return [Math.sign(x) * Math.pow(Math.abs(x), e) * s[3], (s[1] + s[2]) / 2 + Math.sign(y) * Math.pow(Math.abs(y), e) * (s[2] - s[1]) / 2, s[0]]; };
    const R = S.map((s) => { const r = []; for (let k = 0; k < n; k++) r.push(at(s, k + 0.5)); return r; }), m = R.length;
    for (let i = 0; i < m; i++) for (let k = 0; k < n; k++) { const p = R[i][k], q0 = R[i][(k + n - 1) % n], q1 = R[i][(k + 1) % n], z = S[i][0]; let i0 = i, i1 = i; if (i && z - S[i - 1][0] > 0.0015) i0 = i - 1; if (i < m - 1 && S[i + 1][0] - z > 0.0015) i1 = i + 1;
      a.set(q1[0] - q0[0], q1[1] - q0[1], 0); b.set(R[i1][k][0] - R[i0][k][0], R[i1][k][1] - R[i0][k][1], i1 === i0 ? 1 : R[i1][k][2] - R[i0][k][2]); c.crossVectors(a, b).normalize(); P.push(p[0], p[1], p[2]); N.push(c.x, c.y, c.z); }
    for (let i = 0; i < m - 1; i++) for (let k = 0; k < n; k++) { const k1 = (k + 1) % n, q = [i * n + k, i * n + k1, (i + 1) * n + k1, (i + 1) * n + k]; I.push(q[0], q[1], q[2], q[0], q[2], q[3]); }
    for (const e of [0, 1]) { const b0 = P.length / 3; for (const p of R[e ? m - 1 : 0]) { P.push(p[0], p[1], p[2]); N.push(0, 0, e ? 1 : -1); } for (let k = 1; k < n - 1; k++) if (e) I.push(b0, b0 + k, b0 + k + 1); else I.push(b0, b0 + k + 1, b0 + k); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
  }
  A.rail = rail;
  /* what both are given: c {b: the builder, set to the gun's bone; g: where the bone is; lo: the plainer figure} */
  const kit = (c) => { const b = c.b, g = c.g, lo = c.lo, at = xf(g[0], g[1], g[2]), M = (m) => at.clone().multiply(m || xf());
    return { lo: lo, add: (geo, mat, m, col) => b.add(geo, mat, M(m), col), bar: (S, mat, col, n, m) => b.add(rail(S, n || (lo ? 6 : 12)), mat, M(m), col),
      turn: (P, mat, x, y, z, col, n) => b.add(MO.lathe(P, n || (lo ? 6 : 12)), mat, M(xf(x, y, z, PI / 2, 0, 0)), col),      // a turned part: [radius, along +z]
      box: (mat, w, h, d, x, y, z, o) => { o = o || {}; b.add(MO.chamferBox(w, h, d, o.ch === undefined ? Math.min(w, h, d) * 0.22 : o.ch), mat, M(xf(x, y, z, o.rx, o.ry, o.rz)), o.col); },
      wire: (P, r, mat, col, n) => b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map((p) => new V3(p[0], p[1], p[2]))), (P.length - 1) * (lo ? 2 : 4), r, n || (lo ? 4 : 6), false), mat, M(), col) }; };
  const LOCK = [[0.026, -0.03], [0.022, -0.05], [0.032, -0.064], [0.056, -0.067], [0.078, -0.06], [0.088, -0.034]];      // a trigger guard's line: [z, y]

  /* a rifle. o.semi: ours, self-loading (a full-length hand guard, a gas tube under the muzzle, no bolt handle); otherwise
     theirs, bolt-action (a turned-down bolt handle, a hooded front sight, a cleaning rod). o.sling its webbing: {mat, col} */
  A.rifle = (c, o) => {
    const k = kit(c), lo = k.lo, W = 'walnut', S = 'steel_dark', semi = o.semi;
    k.bar([[-0.314, -0.111, 0.0295, 0.0195, 3.2], [-0.27, -0.1, 0.031, 0.0215, 3], [-0.2, -0.0785, 0.03, 0.0215, 2.8], [-0.14, -0.059, 0.0275, 0.0195, 2.5], [-0.1, -0.0475, 0.0255, 0.0175, 2.3], [-0.072, -0.054, 0.0235, 0.0165, 2.2], [-0.045, -0.057, 0.0215, 0.0165, 2.2],
      [-0.018, -0.046, 0.0205, 0.0175, 2.4], [0.006, -0.03, 0.0225, 0.019, 3], [0.03, -0.031, 0.0285, 0.0205, 4], [0.095, -0.031, 0.0295, 0.0212, 4], [0.125, -0.023, 0.03, 0.0208, 3.4], [0.2, -0.021, 0.03, 0.0212, 3], [0.3, -0.018, 0.0305, 0.0205, 2.8], [0.45, -0.0145, 0.03, 0.0185, 2.7], [0.6, -0.0115, 0.0295, 0.0165, 2.6], [0.632, -0.007, 0.0265, 0.0145, 2.4], [0.645, 0.002, 0.021, 0.009, 2.2]].filter((s, i) => !lo || i % 2 === 0 || i === 7 || i === 17), W, 0.64);
    // the hand guard over the barrel
    k.bar([[0.205, 0.028, 0.0625, 0.016, 2.6], [0.22, 0.028, 0.0655, 0.018, 2.6], [0.4, 0.028, 0.0615, 0.0165, 2.6], [semi ? 0.6 : 0.455, 0.028, 0.058, 0.0148, 2.6]], W, 0.6, lo ? 6 : 10);
    // butt plate, bands and nose cap: the stock's own shape a hair bigger, in steel
    k.bar([[-0.322, -0.113, 0.031, 0.0205, 3.2], [-0.313, -0.1125, 0.0305, 0.021, 3.2]], S, 1.1);
    k.bar([[0.394, -0.0175, 0.0638, 0.0205, 2.9], [0.406, -0.0172, 0.0635, 0.0203, 2.9]], S, 1.2); k.bar([[0.592, -0.0135, semi ? 0.0605 : 0.056, 0.0182, 2.8], [0.609, -0.013, semi ? 0.06 : 0.0555, 0.0178, 2.8]], S, 1.2);
    // receiver, barrel (stepped), muzzle; the magazine's floor plate; trigger and its guard
    k.turn(semi ? [[0, -0.05], [0.012, -0.05], [0.0165, -0.036], [0.0175, 0.02], [0.0175, 0.19], [0.015, 0.21], [0.0125, 0.215], [0.0115, 0.6], [0.0095, 0.612], [0.0085, 0.795], [0.0075, 0.8], [0.004, 0.8], [0.004, 0.78]] : [[0, -0.075], [0.008, -0.075], [0.0095, -0.068], [0.0095, -0.045], [0.0125, -0.04], [0.016, -0.028], [0.0165, 0.05], [0.0165, 0.195], [0.0145, 0.21], [0.0125, 0.215], [0.0115, 0.45], [0.0092, 0.46], [0.0085, 0.795], [0.0075, 0.8], [0.004, 0.8], [0.004, 0.78]], S, 0, 0.045, 0, 1, lo ? 7 : 12);
    k.box(S, 0.022, 0.006, 0.105, 0, -0.0325, 0.068, { col: 1.1 }); k.wire(LOCK.map((p) => [0, p[1], p[0]]), 0.0032, S, 1.2, 4); k.wire([[0, -0.03, 0.054], [0, -0.044, 0.05], [0, -0.056, 0.055]], 0.0026, S, 1.3, 4);
    if (semi) { k.turn([[0, 0.605], [0.0085, 0.605], [0.0095, 0.62], [0.0095, 0.715], [0.0075, 0.725], [0, 0.725]], S, 0, 0.024, 0, 1.1); k.box(S, 0.02, 0.046, 0.016, 0, 0.034, 0.715, { col: 1.1 });
      k.wire([[-0.019, 0.05, 0.02], [-0.0215, 0.045, 0.1], [-0.022, 0.034, 0.19], [-0.021, 0.026, 0.3]], 0.0042, S, 1.3, 5); c.part(1); k.box(S, 0.022, 0.009, 0.012, -0.026, 0.048, 0.055, { col: 1.3 }); c.part(0); k.box(S, 0.024, 0.014, 0.05, 0, 0.066, -0.012, { col: 1.1 }); k.box(S, 0.012, 0.014, 0.016, 0, 0.077, -0.024);
      for (const s of [-1, 1]) k.box(S, 0.0025, 0.017, 0.011, s * 0.0065, 0.066, 0.768, { ch: 0, rz: -s * 0.2 }); k.box(S, 0.0025, 0.013, 0.006, 0, 0.063, 0.768, { ch: 0 }); }
    else { c.part(1); k.wire([[-0.012, 0.043, 0.03], [-0.032, 0.036, 0.03], [-0.046, 0.022, 0.031], [-0.05, 0.004, 0.032]], 0.0046, S, 1.3, lo ? 4 : 6); k.add(new THREE.SphereGeometry(0.0098, lo ? 6 : 10, lo ? 5 : 7), S, xf(-0.05, -0.003, 0.032), 1.4); c.part(0); k.box(S, 0.007, 0.02, 0.012, -0.004, 0.065, -0.052);
      k.box('void', 0.011, 0.012, 0.075, -0.011, 0.054, 0.085, { ch: 0 }); k.box(S, 0.024, 0.01, 0.062, 0, 0.0675, 0.255, { rx: 0.05, col: 1.1 }); k.box(S, 0.016, 0.005, 0.056, 0, 0.0755, 0.258, { rx: 0.09, col: 1.3 });
      k.box(S, 0.013, 0.012, 0.024, 0, 0.055, 0.768); k.box(S, 0.0025, 0.014, 0.006, 0, 0.066, 0.768, { ch: 0 }); if (!lo) k.add(new THREE.TorusGeometry(0.0095, 0.0014, 5, 12), S, xf(0, 0.067, 0.768)); k.turn([[0, 0.64], [0.003, 0.64], [0.003, 0.73], [0.0042, 0.732], [0.0042, 0.745], [0, 0.746]], S, 0, 0.014, 0, 1.4, 6); }
    // the sling, hanging a little slack along its left side, from the band to the butt
    if (o.sling) MO.body.ribbon(c.b, o.sling.mat, [[0.0225, -0.0155, 0.4], [0.026, -0.04, 0.3], [0.0275, -0.058, 0.15], [0.027, -0.066, 0], [0.026, -0.064, -0.1], [0.0235, -0.05, -0.2]].map((p) => [c.g[0] + p[0], c.g[1] + p[1], c.g[2] + p[2]]), 0.026, 0.004, o.sling.col, { face: [1, 0, 0] });
    if (!lo) for (const [y, z] of [[-0.018, 0.4], [-0.06, -0.21]]) k.box(S, 0.012, 0.03, 0.005, 0.018, y, z, { ch: 0, col: 1.4 });
  };
  /* a submachine gun: a tube of a receiver, a bare barrel with a resting bar under it, a long straight magazine, dark bakelite
     (o.grip {mat, col}) and a steel stock, unfolded */
  A.smg = (c, o) => {
    const k = kit(c), lo = k.lo, S = 'steel_dark', HB = o.grip.mat, bk = o.grip.col;
    k.turn([[0, -0.098], [0.013, -0.098], [0.0185, -0.09], [0.0195, -0.08], [0.0195, -0.062], [0.0185, -0.06], [0.0185, 0.215], [0.02, 0.217], [0.02, 0.242], [0.0165, 0.246], [0.012, 0.256], [0.0105, 0.26], [0.0098, 0.375], [0.0135, 0.378], [0.0135, 0.408], [0.0115, 0.411], [0.005, 0.411], [0.005, 0.39]], S, 0, 0.035, 0, 1, lo ? 8 : 14);
    if (!lo) for (const z of [-0.03, 0.0, 0.03, 0.06, 0.165, 0.18, 0.195]) k.turn([[0.0184, -0.003], [0.0196, -0.002], [0.0196, 0.002], [0.0184, 0.003]], S, 0, 0.035, z, 1.2);      // ribs pressed in the tube
    k.bar([[0.25, 0.012, 0.022, 0.005, 4], [0.375, 0.013, 0.021, 0.0045, 4]], S, 1.2, lo ? 4 : 8);
    // the body under it, the pistol grip raked back, the trigger and its guard
    k.bar([[-0.075, 0.002, 0.03, 0.0115, 3.6], [-0.05, -0.012, 0.031, 0.0145, 3.6], [0.02, -0.014, 0.03, 0.0155, 3.6], [0.08, -0.013, 0.03, 0.0162, 3.6], [0.17, -0.0115, 0.029, 0.0165, 3.4], [0.212, -0.006, 0.028, 0.0145, 3]].filter((s, i) => !lo || i !== 2), HB, bk);
    k.bar([[0, -0.0165, 0.0165, 0.0135, 2.6], [0.03, -0.0155, 0.015, 0.0142, 2.6], [0.062, -0.017, 0.015, 0.0152, 2.6], [0.088, -0.0205, 0.0165, 0.016, 2.6], [0.096, -0.018, 0.014, 0.013, 2.4]], HB, bk, 0, xf(0, 0.002, -0.004, PI / 2 + 0.3, 0, 0));
    k.wire([[0, -0.012, 0.012], [0, -0.034, 0.008], [0, -0.044, 0.026], [0, -0.04, 0.052], [0, -0.012, 0.062]], 0.0028, S, 1.2, 4); k.wire([[0, -0.01, 0.032], [0, -0.022, 0.029], [0, -0.032, 0.033]], 0.0024, S, 1.3, 4);
    // the magazine in its housing, ribbed, its floor plate; the cocking handle in its slot
    { const m = xf(0, 0.02, 0.118, PI / 2 + 0.05, 0, 0); k.bar([[0.012, -0.0245, 0.0245, 0.017, 4], [0.05, -0.0245, 0.0245, 0.0172, 4], [0.056, -0.022, 0.022, 0.015, 4]], S, 1.15, 0, m); c.part(1); k.bar([[0.05, -0.0175, 0.0175, 0.0112, 4], [0.262, -0.0175, 0.0175, 0.0112, 4]], S, 0.95, 0, m); k.bar([[0.258, -0.0195, 0.0195, 0.0132, 4], [0.27, -0.0195, 0.0195, 0.0132, 4]], S, 1.2, 0, m);
      if (!lo) for (const y of [-0.0095, -0.0015, 0.0065]) k.bar([[0.066, y, y + 0.0035, 0.0121, 5], [0.246, y, y + 0.0035, 0.0121, 5]], S, 1.25, 8, m); c.part(0); }
    k.box('void', 0.004, 0.009, 0.13, -0.0175, 0.039, 0.02, { ch: 0 }); k.add(MO.lathe([[0, 0], [0.0045, 0], [0.0045, 0.016], [0.0072, 0.02], [0.0072, 0.03], [0, 0.031]], 6), S, xf(-0.017, 0.039, 0.062, 0, 0, PI / 2), 1.4);
    // sights: a hooded blade by the muzzle, a leaf at the back
    k.box(S, 0.01, 0.02, 0.014, 0, 0.05, 0.392); k.box(S, 0.0025, 0.016, 0.006, 0, 0.065, 0.392, { ch: 0 }); if (!lo) k.add(new THREE.TorusGeometry(0.0095, 0.0014, 5, 12), S, xf(0, 0.066, 0.392)); k.box(S, 0.016, 0.014, 0.03, 0, 0.058, -0.03); k.box(S, 0.014, 0.012, 0.004, 0, 0.068, -0.034, { ch: 0 });
    // the stock: its hinge, two rods running back and down, the shoulder plate
    k.turn([[0, -0.018], [0.0145, -0.018], [0.016, -0.014], [0.016, 0.014], [0.0145, 0.018], [0, 0.018]], S, 0, 0, 0, 1.2, lo ? 6 : 12);
    for (const s of [-1, 1]) k.wire([[s * 0.0165, 0.013, -0.062], [s * 0.017, 0.008, -0.14], [s * 0.0165, -0.006, -0.25], [s * 0.014, -0.018, -0.338]], 0.0044, S, 1.2, lo ? 4 : 6);
    k.bar([[-0.05, -0.0045, 0.0035, 0.0125, 3], [-0.044, -0.005, 0.0045, 0.0165, 3], [0, -0.0035, 0.006, 0.0175, 3], [0.044, -0.005, 0.0045, 0.0165, 3], [0.05, -0.0045, 0.0035, 0.0125, 3]], S, 1.1, 0, xf(0, -0.021, -0.345, PI / 2 - 0.05, 0, 0));
    if (o.sling) MO.body.ribbon(c.b, o.sling.mat, [[0.0215, 0.03, 0.2], [0.026, 0.004, 0.13], [0.028, -0.02, 0.03], [0.0275, -0.03, -0.06], [0.022, -0.005, -0.15]].map((p) => [c.g[0] + p[0], c.g[1] + p[1], c.g[2] + p[2]]), 0.024, 0.004, o.sling.col, { face: [1, 0, 0] });
  };
})();
