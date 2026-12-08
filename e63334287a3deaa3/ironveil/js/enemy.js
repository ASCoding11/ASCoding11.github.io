/* Midnight Ops: enemy soldiers. The figure is a rig declared in code: named bones, rigid pieces of geometry each
   bound to one bone (trunk, head, hands, kit, weapon; the trunk is then widened into a sturdier build: see "build"
   in rig()), and skins for what bends: each sleeve, each trouser leg and each boot is one continuous surface shared
   between two bones round the elbow, knee or ankle (see skin() in rig()). There are no animation clips: the
   controller sets bone rotations directly every frame from the soldier's state (stride phase, aiming, crouching,
   flinching, falling).
   Two kinds: riflemen (80 health, a slow, aimed shot) and sergeants with a submachine gun (140 health, short
   bursts, push forward). Sight is a cone with line of sight; a gunshot is heard; a soldier who spots you shouts to
   those nearby. Only three may shoot at once, so a crowd never fires as one. Hits are tested against spheres and
   capsules, not the mesh.
   Fair fire: every round he fires is checked at that moment against what is between his gun and you. It goes to your
   chest, or your head when only that shows over cover; with both behind cover it goes into the cover. Nothing else
   of you counts (not a shoulder past a corner), so he never hits you while your own view of him is blocked. One
   glimpse holds him on you for a moment in a fight (`losHold`), so you half round a corner do not make him lower and
   raise his gun every few frames; lose him for longer and he takes a moment to bring his aim back (`reacquire`).
   A post marked `mg` is a machine-gunner: he stays low on his gun behind the sandbags, covers an arc either side of
   the way he faces (and sees further along it), and fires long bursts that count for little each. He cannot turn
   the gun outside the arc: come at him from the side or behind and he only reacts when you are close, by leaving
   the gun and fighting as a rifleman.
   In a fight a soldier looks for low cover: a spot close by where he is hidden from you ducked right down and can
   see you standing (behind sandbags, a low wall, crates). He goes there, ducks out of sight (the `duck` pose: lower
   than kneeling, bent over his weapon), and comes up to shoot, over and over, until you close in or move round him. And when you drop out of his sight while he still knows where you
   are, he may throw a grenade there: one in the air at a time for the whole force, most carry one. */
(function () {
  'use strict';
  const MO = window.MO, EN = MO.enemies = { list: [], tokens: 0, queue: [], alerted: false, kills: 0, nadeAt: 0 };
  const PI = Math.PI, xf = MO.xf;
  /* The numbers that set how a fight feels, in one place. They were chosen from a time-to-kill table (see the README):
     a rifleman should take about a quarter of a second of Thompson fire to bring down, not a tenth, so a fight is an
     exchange and not a click. Change them here, not in the code below. */
  const T = (MO.TUNE = MO.TUNE || {}).enemy = {
    hp: { r: 80, s: 140, mg: 80 },                          // health: rifleman, sergeant, machine-gunner (a Thompson round takes 26, the rifle 85, a headshot everything)
    dmg: { r: 20, s: 8, mg: 9 },                            // what one of his hits takes from your 100, before the Difficulty setting
    react: [0.55, 0.55],                                    // seconds before his first shot once he has seen you: at least, plus up to (0.45 and 0.5 until December 2026)
    reactTold: [0.7, 0.8],                                  // the same when a shout told him where you are
    again: { r: [1.7, 1.2], s: [1.1, 1.2], mg: [1.2, 1.3] },      // seconds between aimed shots (bursts for the other two): at least, plus up to
    cyclic: { s: 0.115, mg: 0.085 },                        // seconds between rounds inside a burst
    burst: { s: 4, mg: [9, 6] },                            // rounds in a burst (the machine gun: at least, plus up to)
    acc: { near: 0.62, perM: 0.012, min: 0.1, max: 0.56 },        // his chance to hit: near, less perM for each metre, kept between min and max (until December 2026 0.78, 0.013, 0.14, 0.72: a third more hits)
    accK: { r: 1, s: 0.55, mg: 0.4 },                       // how each weapon scales that chance
    first: 0.3,                                             // his first shot at you is this much less likely to hit: a deliberate early miss (0.45 until December 2026)
    stagger: 0.35,                                          // seconds a hit that does not kill puts off his next shot
    losHold: 0.35,                                          // seconds one glimpse of you keeps him on you in a fight (no gun raised and lowered at a corner)
    reacquire: 0.15,                                        // seconds, after losing you for longer, before his first shot once his aim is back on you
    tokens: 3,                                              // how many may be shooting at once (machine-gunners are not counted); the Difficulty setting's MO.diffTokens takes its place: 2, 2 and 3
    hunt: { notice: 20, range: 75, react: [0.6, 0.6] },     // a soldier sent after someone else (a `focus`, such as mission 5's courier): he notices you only this close (metres), sees his man this far, and takes this long (at least, plus up to) before his first shot each time he sees him again
    fall: { push: 12, base: 6, perDmg: 0.19, melee: 15, blast: [2.5, 5.5] }      // how hard the killing hit shoves the body (js/ragdoll.js): a hit that says nothing more; a bullet: base + its damage * perDmg; a rifle butt; a blast: at its edge, plus up to this much more at its middle (metres a second)
  };
  const wk = (s) => (s.mg ? 'mg' : s.kind === 's' ? 's' : 'r');
  /* the skeleton in its rest pose (metres, facing +z, the soldier's left is +x): arms hang straight down and the legs
     are straight, so every limb's rest direction is -y, which is what the two-bone solver in pose() assumes */
  const J = { hips: [0, 0.97, 0], spine: [0, 1.08, 0], chest: [0, 1.26, 0], head: [0, 1.53, 0],
    lUp: [0.2, 1.45, 0], lFo: [0.2, 1.15, 0], lHa: [0.2, 0.89, 0], rUp: [-0.2, 1.45, 0], rFo: [-0.2, 1.15, 0], rHa: [-0.2, 0.89, 0],
    lTh: [0.105, 0.92, 0], lSh: [0.105, 0.495, 0], lFt: [0.105, 0.085, 0], rTh: [-0.105, 0.92, 0], rSh: [-0.105, 0.495, 0], rFt: [-0.105, 0.085, 0], gun: [-0.25, 1.0, 0.3] };
  const NAMES = Object.keys(J), PARENT = { hips: null, spine: 'hips', chest: 'spine', head: 'chest', lUp: 'chest', lFo: 'lUp', lHa: 'lFo', rUp: 'chest', rFo: 'rUp', rHa: 'rFo',
    lTh: 'hips', lSh: 'lTh', lFt: 'lSh', rTh: 'hips', rSh: 'rTh', rFt: 'rSh', gun: 'chest' };
  const BI = {}; NAMES.forEach((n, i) => { BI[n] = i; });
  const ARM = [0.3, 0.26], LEG = [0.425, 0.41];
  /* how each weapon is held, in the weapon's own frame (origin at the right hand's grip, +z towards the muzzle):
     rh / lh where each fist closes, rhE / lhE the turn of each hand against the weapon, butt the middle of the butt
     plate; low / run the grip's place (body frame) and yaw, pitch, roll of the weapon at low ready and at the run;
     pocket the shoulder pocket the butt sits in when aiming, in the chest bone's frame */
  const GS = {
    r: { rh: [0, -0.014, -0.035], rhE: [-0.8, 0, 0.15], lh: [0, 0.004, 0.3], lhE: [0, 0, -1.75], butt: [0, -0.04, -0.315],
      low: [-0.12, 1.1, 0.15], lowR: [0.62, 0.42, 0.3], run: [-0.1, 1.17, 0.17], runR: [0.85, -0.45, 0.35], pocket: [-0.1, 0.165, 0.075] },
    s: { rh: [0, -0.055, -0.012], rhE: [-1.2, 0, 0.1], lh: [0, -0.03, 0.115], lhE: [0, 0, -1.75], butt: [0, -0.02, -0.34],
      low: [-0.11, 1.07, 0.19], lowR: [0.45, 0.5, 0.25], run: [-0.1, 1.15, 0.2], runR: [0.7, -0.35, 0.3], pocket: [-0.1, 0.17, 0.075] } };
  const HOLE = [0.026, -0.072, 0];          // where a fist's grip is, from the wrist (x mirrored per side)
  let matsMade = false;
  function makeMats() {                     // a darker, greyer skin than the presets, so faces don't glow under warm lamps
    if (matsMade) return; matsMade = true;
    const t = MO.bake('skin'), m = new THREE.MeshStandardMaterial({ map: t.map, normalMap: t.normal, aoMap: t.orm, roughnessMap: t.orm, metalnessMap: t.orm,
      color: MO.lin(0x8c776a), roughness: 1, metalness: 1, vertexColors: true });
    MO.patchStd(m, { wet: 0.25 }); MO.addMat('mo_skin_night', m, {});
  }
  const rigs = {}, shadowGeo = {}, shadowMat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  function rig(kind) {
    if (rigs[kind]) return rigs[kind];
    makeMats();
    // kind 'f' is one of ours (see squad.js): the same rig in a paratrooper's tan jump suit, a round helmet, brown boots, a musette bag
    // kind 'c' is a civilian (mission 5's courier): a long belted overcoat, a beret, ankle boots, a leather satchel on a strap
    // across the chest, nothing in his hands and none of the soldier's kit. (His coat is the khaki wool darkened to brown: see
    // "tint" at the end; his trousers a dark grey under it.)
    const F = kind === 'f', C = kind === 'c', b = new MO.Builder(), U = F || C ? 'wool_khaki' : 'wool_grey', SK = 'mo_skin_night', LD = 'leather_dark', BT = LD, BC = F ? [2.3, 1.5, 0.9] : 1.15, ST = 'steel_dark', on = (n) => { b.bone = BI[n]; };
    const TR = C ? [0.72, 0.8, 0.92] : [0.68, 0.68, 0.66], DK = 0.72, UP = new THREE.Vector3(0, 1, 0);      // trousers a shade darker and greyer than the tunic
    const lat = (mat, pts, n, x, y, z, sx, sz, col, rx) => b.add(MO.lathe(pts, n), mat, MO.xf(x, y, z, rx || 0, 0, 0, sx, 1, sz), col);
    const seg = (mat, a, c, r1, r2, n, col) => {      // a tapered tube from a (radius r1) to c (radius r2)
      const d = new THREE.Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2]), h = d.length(); d.normalize();
      const m = new THREE.Matrix4().compose(new THREE.Vector3((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2), new THREE.Quaternion().setFromUnitVectors(UP, d), new THREE.Vector3(1, 1, 1));
      b.add(new THREE.CylinderGeometry(r2, r1, h, n || 8, 1, true), mat, m, col); };
    const strap = (a, c, w, t) => {                   // a flat strap from a to c, its face turned away from the body's axis
      const Y = new THREE.Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2]), h = Y.length(); Y.normalize();
      const Z = new THREE.Vector3((a[0] + c[0]) / 2, 0, (a[2] + c[2]) / 2); Z.addScaledVector(Y, -Z.dot(Y)).normalize(); const X = new THREE.Vector3().crossVectors(Y, Z);
      const m = new THREE.Matrix4().makeBasis(X, Y, Z).setPosition((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2);
      b.add(new THREE.BoxGeometry(w, h + 0.012, t || 0.008), LD, m); };
    const sph = (mat, r, x, y, z, sx, sy, sz, col, n, n2) => b.add(new THREE.SphereGeometry(r, n || 8, n2 || 6), mat, MO.xf(x, y, z, 0, 0, 0, sx, sy, sz), col);
    const ell = (mat, r1, r2, h, x, y, z, sz, col, n) => b.add(new THREE.CylinderGeometry(r1, r2, h, n || 12, 1, false), mat, MO.xf(x, y, z, 0, 0, 0, 1, 1, sz), col);
    const box = (mat, w, h, d, x, y, z, o) => b.box(mat, w, h, d, x, y, z, Object.assign({ ch: 0 }, o || {}));
    /* a skin over rings of points (the same number in each, wound the same way). Vertices are shared, so shading runs smoothly
       over it. Each ring is { p: [[x, y, z], ...], w, sh }: w is how much of it follows `bone` (the rest follows `bone2`), which is
       what lets an elbow, a knee or an ankle bend as cloth and leather instead of as two tubes meeting; sh darkens it (a number,
       or one per point): the shade in a fold, on the inside of a limb, on a sole. Skins are made at their finished size: the
       build pass at the end leaves them (and anything marked with raw()) alone. caps closes both ends. */
    const skin = (mat, rings, bone, bone2, col, caps) => {
      const n = rings[0].p.length, R = rings.length, pos = [], idx = [];
      for (const r of rings) for (const p of r.p) pos.push(p[0], p[1], p[2]);
      for (let i = 0; i < R - 1; i++) for (let k = 0; k < n; k++) { const a = i * n + k, c = i * n + (k + 1) % n; idx.push(a, a + n, c, c, a + n, c + n); }
      if (caps) for (const e of [0, R - 1]) { const c = pos.length / 3; let x = 0, y = 0, z = 0; for (const p of rings[e].p) { x += p[0] / n; y += p[1] / n; z += p[2] / n; } pos.push(x, y, z);
        for (let k = 0; k < n; k++) { const a = e * n + k, d = e * n + (k + 1) % n; if (e) idx.push(c, d, a); else idx.push(c, a, d); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
      const nr = g.attributes.normal, cnt = idx.length, P = new Float32Array(cnt * 3), N = new Float32Array(cnt * 3), UV = new Float32Array(cnt * 2), C = new Float32Array(cnt * 3), W = new Float32Array(cnt);
      const cr = col === undefined ? 1 : (col.length ? col[0] : col), cg = col === undefined ? 1 : (col.length ? col[1] : col), cb = col === undefined ? 1 : (col.length ? col[2] : col);
      for (let j = 0; j < cnt; j++) { const v = idx[j], cap = v >= R * n, r = rings[cap ? (v === R * n ? 0 : R - 1) : (v / n) | 0];
        const x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2], nx = nr.getX(v), ny = nr.getY(v), nz = nr.getZ(v), ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz);
        const sh = r.sh === undefined ? 1 : (r.sh.length ? r.sh[cap ? 0 : v % n] : r.sh);
        P[j * 3] = x; P[j * 3 + 1] = y; P[j * 3 + 2] = z; N[j * 3] = nx; N[j * 3 + 1] = ny; N[j * 3 + 2] = nz;
        if (ay >= ax && ay >= az) { UV[j * 2] = x; UV[j * 2 + 1] = z; } else if (ax >= az) { UV[j * 2] = z; UV[j * 2 + 1] = y; } else { UV[j * 2] = x; UV[j * 2 + 1] = y; }       // the same projection in metres as every other part
        C[j * 3] = cr * sh; C[j * 3 + 1] = cg * sh; C[j * 3 + 2] = cb * sh; W[j] = r.w === undefined ? 1 : r.w; }
      (b.b[mat] = b.b[mat] || []).push({ P: P, N: N, U: UV, C: C, bone: BI[bone], bone2: BI[bone2 || bone], W: W, raw: true });
    };
    /* a ring of n points round a limb that hangs straight down at x0: half-widths rx (across) and rz (front to back), its centre
       moved by cx, cz; sh may be a function of the angle round the limb (0 is the front, a quarter turn the figure's left) */
    const hoop = (x0, y, rx, rz, cx, cz, n, w, sh) => { const p = [], q = []; for (let k = 0; k < n; k++) { const a = k / n * 2 * PI; p.push([x0 + cx + Math.sin(a) * rx, y, cz + Math.cos(a) * rz]); q.push(typeof sh === 'function' ? sh(a) : sh === undefined ? 1 : sh); } return { p: p, w: w, sh: q }; };
    const raw = (mat) => { const L = b.b[mat]; L[L.length - 1].raw = true; }, sat = MO.sat;

    // --- pelvis, tunic skirt flaring below the belt
    on('hips');
    sph(U, 0.15, 0, 0.885, 0, 1.08, 0.8, 0.8, TR, 10, 6); sph(U, 0.12, 0, 0.9, -0.05, 1.25, 0.8, 0.7, TR, 8, 5);      // pelvis and seat
    if (C) { lat(U, [[0.25, 0.6], [0.236, 0.68], [0.218, 0.78], [0.196, 0.88], [0.178, 0.96], [0.168, 1.02], [0.165, 1.05]], 14, 0, 0, 0, 1, 0.76);      // the coat's skirt, to above the knee
      for (const y of [0.86, 0.97]) box('paint_grey', 0.016, 0.016, 0.01, 0.022, y, 0.006 + (y < 0.9 ? 0.152 : 0.137), { col: 0.6 }); }
    else lat(U, [[0.205, 0.78], [0.196, 0.83], [0.182, 0.91], [0.17, 0.98], [0.165, 1.05]], 14, 0, 0, 0, 1, 0.7);
    for (const s of [-1, 1]) box(U, 0.105, 0.04, 0.014, s * 0.085, 0.925, C ? 0.135 : 0.123, { rx: -0.12, col: 0.85 });     // lower pocket flaps
    // --- waist, belt and what hangs on it
    on('spine');
    lat(U, [[0.166, 0.98], [0.168, 1.06], [0.178, 1.15], [0.19, 1.25]], 14, 0, 0, 0, 1, 0.68);
    ell(LD, 0.176, 0.176, 0.05, 0, 1.03, 0, 0.72, 1, 14); box('paint_grey', 0.055, 0.042, 0.012, 0, 1.03, 0.131, { col: 0.8 });
    if (kind === 's') {
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const a = s * (0.28 + i * 0.2); box(LD, 0.05, 0.19, 0.032, Math.sin(a) * 0.15, 0.95, Math.cos(a) * 0.112 + 0.02, { ry: a, rz: -s * 0.12, col: 1.25 }); }
      box(LD, 0.035, 0.2, 0.23, 0.2, 0.92, -0.01, { ch: 0.012, rz: -0.08, col: 1.3 });                         // map case on the left hip
    } else if (!C) {
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const a = s * (0.3 + i * 0.27); box(LD, 0.052, 0.075, 0.036, Math.sin(a) * 0.178, 1.02, Math.cos(a) * 0.13 + 0.012, { ry: a, col: 1.2 }); }
    }
    if (C) { on('hips'); b.box(LD, 0.07, 0.23, 0.29, 0.17, 0.91, -0.1, { ch: 0.02, ry: -0.75, col: [2.6, 1.8, 1.1] }); box(LD, 0.076, 0.09, 0.296, 0.172, 0.985, -0.1, { ry: -0.75, col: [2.1, 1.45, 0.9] });      // the satchel, at the back of his left hip
      on('chest'); for (const P of [[[-0.11, 1.522, 0.02], [-0.1, 1.44, 0.112], [0.04, 1.25, 0.136], [0.15, 1.06, 0.1]], [[-0.11, 1.522, 0.02], [-0.088, 1.44, -0.112], [0.03, 1.25, -0.132], [0.13, 1.06, -0.13]]]) for (let i = 0; i < P.length - 1; i++) strap(P[i], P[i + 1], 0.03); }      // its strap, over the right shoulder
    else b.box(U, 0.19, 0.17, 0.075, -0.13, 0.93, -0.11, { ch: 0.025, ry: 0.75, col: [1.05, 0.97, 0.72] });              // bread bag
    on('chest');                                                                                                 // canister on the back
    if (C) { /* (nothing on his back) */ }
    else if (F) b.box(U, 0.24, 0.2, 0.09, 0, 1.2, -0.185, { ch: 0.03, col: [0.72, 0.74, 0.6] });                        // musette bag
    else { b.cyl('paint_grey', 0.056, 0.056, 0.27, 0.07, 1.14, -0.175, { seg: 10, rz: -0.25, col: [0.62, 0.62, 0.5] });
      for (const k of [-1, 0, 1]) b.cyl('paint_grey', 0.06, 0.06, 0.016, 0.07 + k * 0.03, 1.14 + k * 0.11, -0.175, { seg: 10, rz: -0.25, col: [0.5, 0.5, 0.4], open: true }); }
    // --- chest, shoulders, collar, pockets, Y-straps
    lat(U, [[0.188, 1.19], [0.2, 1.3], [0.203, 1.38], [0.19, 1.45], [0.155, 1.5], [0.095, 1.535], [0.06, 1.545]], 14, 0, 0, 0, 1, 0.62);
    sph(U, 1, 0, 1.452, -0.008, 0.218, 0.066, 0.092, 1, 12, 6);                                                    // the yoke: muscle and padding from the neck out to each shoulder
    if (!C) for (const s of [-1, 1]) box(U, 0.1, 0.012, 0.05, s * 0.15, 1.512, 0, { rz: -s * 0.22, col: 0.8 });           // shoulder straps
    b.cyl(U, 0.063, 0.074, 0.065, 0, 1.55, 0.004, { seg: 10, col: 0.7 });
    if (C) for (const s of [-1, 1]) box(U, 0.05, 0.16, 0.012, s * 0.06, 1.455, 0.118, { rz: s * 0.5, rx: -0.3, col: 0.7 });      // the coat's lapels
    else for (const s of [-1, 1]) { box(U, 0.085, 0.07, 0.012, s * 0.085, 1.355, 0.117, { col: 0.92 }); box(U, 0.092, 0.026, 0.016, s * 0.085, 1.39, 0.12, { col: 0.78 }); }
    for (let i = 0; i < 4; i++) box('paint_grey', 0.014, 0.014, 0.01, 0, 1.18 + i * 0.075, 0.126 - Math.max(0, i - 2) * 0.006, { col: 0.9 });
    if (!C) { for (const s of [-1, 1]) {
      const P = [[s * 0.085, 1.06, 0.122], [s * 0.094, 1.3, 0.12], [s * 0.104, 1.44, 0.104], [s * 0.112, 1.522, 0.02], [s * 0.088, 1.44, -0.108], [s * 0.012, 1.31, -0.128]];
      for (let i = 0; i < P.length - 1; i++) strap(P[i], P[i + 1], 0.034);
    }
    strap([0, 1.31, -0.128], [0, 1.07, -0.124], 0.036); }
    // (the kit below stays on materials the figure already has: each material is one more draw call per soldier, two with shadows)
    if (!C) { b.cyl(U, 0.052, 0.052, 0.34, 0, 1.415, -0.168, { rz: PI / 2, seg: 8, col: [0.62, 0.66, 0.5] });                 // rolled shelter quarter across the shoulders
      for (const s of [-1, 1]) box(LD, 0.014, 0.112, 0.112, s * 0.1, 1.415, -0.168, { col: 1.2 }); }
    if (!F && !C) { box('paint_grey', 0.115, 0.125, 0.06, -0.035, 1.265, -0.172, { col: 0.4 });                            // mess tin
      for (const s of [-1, 1]) box(U, 0.034, 0.03, 0.012, s * 0.042, 1.548, 0.068, { rz: s * 0.5, col: 0.45 }); }    // collar patches
    on('spine');
    if (kind !== 's' && !C) { box('steel_dark', 0.02, 0.2, 0.15, 0.2, 0.915, -0.045, { rz: -0.06 }); b.cyl('walnut', 0.014, 0.014, 0.2, 0.2, 1.06, -0.045, { seg: 6, col: 0.6 });      // entrenching tool
      box('steel_dark', 0.02, 0.3, 0.032, 0.208, 0.875, 0.035, { rz: -0.06, rx: 0.1 }); }                             // bayonet scabbard
    on('chest');
    // --- head: neck, skull, jaw, brow, nose, ears, dark eye sockets
    on('head');
    b.cyl(SK, 0.049, 0.056, 0.13, 0, 1.565, 0.004, { seg: 8, open: true, col: 0.85 });
    sph(SK, 0.097, 0, 1.676, -0.004, 0.93, 1.08, 1.05, 1, 12, 8);
    sph(SK, 0.066, 0, 1.613, 0.03, 0.98, 0.86, 1.04, 0.95, 10, 6);
    sph(SK, 0.064, 0, 1.694, 0.072, 1, 0.3, 0.42, 0.9, 10, 5);
    box(SK, 0.022, 0.044, 0.03, 0, 1.652, 0.095, { rx: -0.32, col: 0.95 });
    for (const s of [-1, 1]) { sph(SK, 0.015, s * 0.033, 1.672, 0.086, 1.3, 0.6, 0.5, 0.36, 6, 4); sph(SK, 0.03, s * 0.094, 1.66, -0.01, 0.4, 1, 0.7, 0.8, 6, 4); }      // eye sockets in shadow, not black beads; ears
    box(SK, 0.094, 0.012, 0.018, 0, 1.686, 0.09, { col: 0.7 });                                                    // brow
    box(SK, 0.036, 0.006, 0.01, 0, 1.607, 0.093, { col: 0.35 });
    sph(SK, 0.03, 0, 1.586, 0.064, 0.95, 0.62, 0.8, 0.92, 8, 5);                                                    // chin
    for (const s of [-1, 1]) sph(SK, 0.03, s * 0.047, 1.636, 0.056, 0.75, 1.05, 0.7, 0.93, 6, 5);                    // cheeks
    sph(SK, 0.07, 0, 1.64, -0.066, 1.05, 0.55, 0.55, 0.22, 8, 5);                                                   // cropped hair at the nape
    if (C) {                 // a beret: a band round the head and a soft flat crown pulled down to one side
      b.add(new THREE.CylinderGeometry(0.093, 0.097, 0.034, 14, 1, true), U, MO.xf(0, 1.724, -0.006, 0, 0, 0, 0.95, 1, 1.07), 0.2);
      b.add(new THREE.SphereGeometry(0.13, 14, 7), U, MO.xf(0.012, 1.756, -0.014, -0.1, 0, 0.18, 1, 0.33, 1.02), 0.24);
      b.cyl(U, 0.005, 0.004, 0.018, 0.026, 1.801, -0.018, { seg: 5, col: 0.2 });
    } else if (F) {                 // a round steel pot with a net, its chinstrap hanging loose
      lat('paint_olive', [[0.119, -0.036], [0.124, -0.012], [0.123, 0.03], [0.113, 0.068], [0.09, 0.1], [0.055, 0.122], [0, 0.13]], 16, 0, 1.672, -0.01, 0.97, 1.08, 0.95);
      lat('paint_olive', [[0.126, -0.03], [0.1255, 0.03], [0.115, 0.07], [0.091, 0.103], [0.055, 0.125], [0, 0.133]], 10, 0, 1.672, -0.01, 0.97, 1.08, 0.55);
      for (const s of [-1, 1]) strap([s * 0.112, 1.64, 0.01], [s * 0.1, 1.575, 0.03], 0.013, 0.006);
    } else if (kind === 's') {      // soft field cap with a visor, short hair under it
      b.add(new THREE.SphereGeometry(0.1, 10, 6, PI + 0.35, PI - 0.7, 0, 1.75), LD, MO.xf(0, 1.676, -0.008, 0, 0, 0, 0.95, 1.08, 1.07), 0.9);
      lat(U, [[0.108, 1.7], [0.111, 1.74], [0.113, 1.775], [0.106, 1.79], [0, 1.793]], 14, 0, 0, -0.008, 0.95, 1.08, 0.9);
      ell(U, 0.112, 0.112, 0.042, 0, 1.718, -0.008, 1.08, 0.8, 14);
      b.add(new THREE.CylinderGeometry(0.092, 0.092, 0.008, 10, 1, false, -PI / 2, PI), U, MO.xf(0, 1.703, 0.097, 0.28, 0, 0, 1, 1, 0.62), 0.55);
    } else {                 // steel helmet: a lathe, then the front lifted into a short visor and the sides left as a skirt
      const helm = (pts, col) => { const gq = MO.lathe(pts, 16), p = gq.attributes.position;
        for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, z) || 1, c = z / r, t = MO.sat((0.012 - y) / 0.1);
          const fr = Math.pow(MO.sat((c - 0.2) / 0.8), 1.2), bk = MO.sat((-c - 0.3) / 0.7); p.setY(i, y + (0.125 * fr - 0.012 * bk) * t); }
        gq.computeVertexNormals(); b.add(gq, 'paint_grey', MO.xf(0, 1.668, -0.012, 0.05, 0, 0, 0.97, 1, 1.09), col); };
      helm([[0.153, -0.09], [0.141, -0.077], [0.126, -0.046], [0.12, -0.005], [0.126, 0.012], [0.124, 0.032], [0.117, 0.066], [0.098, 0.099], [0.066, 0.122], [0.03, 0.132], [0, 0.134]], [0.6, 0.6, 0.5]);
      helm([[0, 0.12], [0.06, 0.11], [0.1, 0.08], [0.112, 0.03], [0.111, -0.008], [0.12, -0.05], [0.136, -0.076], [0.149, -0.087]], 0.18);
      for (const s of [-1, 1]) { strap([s * 0.106, 1.672, 0.004], [s * 0.076, 1.606, 0.04], 0.013, 0.006); strap([s * 0.076, 1.606, 0.04], [s * 0.012, 1.572, 0.07], 0.013, 0.006); }      // chinstrap
    }
    // --- arms: the sleeve is one skin from the cap of the shoulder (a half ball about the joint, so it looks the same however
    //     the arm is raised) to the cuff, shared between upper arm and forearm round the elbow; a ball inside the elbow keeps
    //     its point when the arm folds. Then the fist with a thumb.
    for (const s of [1, -1]) { const n = s > 0 ? 'l' : 'r', S = J[n + 'Up'], E = J[n + 'Fo'], W = J[n + 'Ha'], x = S[0];
      const R = (y, rx, rz, cx, cz, w, sh) => hoop(x, y, rx, rz, s * cx, cz, 8, w, (a) => sh * (1 - 0.24 * sat(-s * Math.sin(a)) * sat((y - 1.0) / 0.15)));      // the side against the body sits in its shade
      skin(U, [R(1.527, 0.024, 0.026, -0.004, 0, 1, 0.85), R(1.506, 0.058, 0.063, -0.002, 0, 1, 0.96), R(1.476, 0.076, 0.082, 0, 0, 1, 1.04), R(1.45, 0.08, 0.086, 0, 0, 1, 1.02), R(1.4, 0.079, 0.086, 0.001, 0, 1, 1), R(1.33, 0.073, 0.081, 0.001, 0.002, 1, 1), R(1.26, 0.067, 0.074, 0, 0, 1, 1),
        R(1.2, 0.064, 0.07, 0, -0.002, 0.9, 0.95), R(E[1], 0.065, 0.072, 0, -0.006, 0.5, 0.86), R(1.1, 0.061, 0.066, 0, -0.002, 0.1, 0.95), R(1.02, 0.057, 0.061, 0, 0.002, 0, 1), R(0.955, 0.051, 0.055, 0, 0.002, 0, 1),
        R(0.93, 0.0545, 0.0585, 0, 0.002, 0, 0.8), R(0.905, 0.0535, 0.0575, 0, 0.002, 0, 0.8), R(0.9, 0.044, 0.048, 0, 0.002, 0, 0.35)], n + 'Up', n + 'Fo');
      on(n + 'Fo'); sph(U, 0.057, E[0], E[1], E[2] - 0.004, 1, 1, 1.06, 0.9, 8, 5); raw(U);
      on(n + 'Ha'); const hb = (w, h, d, x, y, z, o) => box(SK, w, h, d, W[0] + x, W[1] + y, W[2] + z, o);
      b.cyl(SK, 0.036, 0.038, 0.035, W[0], W[1] + 0.012, W[2], { seg: 6, open: true, col: 0.8 });      // (hands a shade darker than the face: weathered, and never the brightest thing on him)
      hb(0.032, 0.086, 0.08, 0, -0.045, 0, { ch: 0.012, col: 0.8 }); hb(0.06, 0.03, 0.078, -s * 0.022, -0.1, 0, { ch: 0.011, col: 0.72 }); hb(0.024, 0.056, 0.074, -s * 0.046, -0.078, 0, { col: 0.68 });
      hb(0.02, 0.052, 0.022, -s * 0.02, -0.048, 0.043, { rz: s * 0.45, col: 0.78 }); sph(SK, 0.03, W[0] + s * 0.008, W[1] - 0.052, W[2], 0.62, 1.5, 1.35, 0.8, 6, 4); }       // the back of the hand, rounded over the knuckles
    // --- legs: the trousers are one skin from the hip (a half ball about the joint) to where they go into the boot, shared
    //     between thigh and shin round the knee, fuller at the thigh and bagged at the knee; the boot is another, shared between
    //     shin and foot round the ankle, creased there; the foot is a last with a heel, an arch and a rounded toe, its sole dark.
    //     The enemy wears tall marching boots. Ours wear jump boots laced to the calf, the trousers bloused over them, and
    //     the big pocket of a jump suit on each thigh.
    const LAST = [[0, 1], [0.6, 0.9], [0.95, 0.58], [1, 0.2], [0.88, 0], [0, 0], [-0.88, 0], [-1, 0.2], [-0.95, 0.58], [-0.6, 0.9]], SOLE = [1, 1, 0.95, 0.6, 0.4, 0.35, 0.4, 0.6, 0.95, 1];
    for (const s of [1, -1]) { const n = s > 0 ? 'l' : 'r', K = J[n + 'Sh'], x = J[n + 'Th'][0];
      const R = (y, rx, rz, cx, cz, w, sh) => hoop(x, y, rx, rz, s * cx, cz, 10, w, (a) => sh * (1 - 0.32 * sat(-s * Math.sin(a)) * sat((y - 0.42) / 0.3)));      // the inside of the thigh is in shade
      // (the top is inside the tunic skirt: kept within it; each leg ends in a hem that hangs over the boot top and turns back up inside)
      skin(U, [R(1.026, 0.04, 0.046, -0.012, 0, 1, 0.5), R(0.99, 0.07, 0.085, -0.012, 0, 1, 0.5), R(0.92, 0.09, 0.118, -0.008, 0.002, 1, 0.55), R(0.84, 0.098, 0.121, -0.003, 0.005, 1, 0.7), R(0.775, 0.106, 0.12, 0.002, 0.008, 1, 0.92), R(0.72, 0.106, 0.117, 0.003, 0.01, 1, 1), R(0.63, 0.098, 0.107, 0.002, 0.01, 1, 1),
        R(0.555, 0.092, 0.1, 0.001, 0.01, 0.9, 0.96), R(K[1], 0.091, 0.101, 0, 0.014, 0.5, 0.87)].concat(F || C
        ? [R(0.44, 0.088, 0.096, 0, 0.004, 0.1, 0.97), R(0.38, 0.085, 0.093, 0, -0.004, 0, 1), R(0.336, 0.09, 0.098, 0, -0.005, 0, 1.03), R(0.3, 0.086, 0.094, 0, -0.004, 0, 0.82), R(0.3015, 0.083, 0.091, 0, -0.004, 0, 0.45), R(0.318, 0.082, 0.09, 0, -0.004, 0, 0.4), R(0.321, 0.055, 0.06, 0, -0.004, 0, 0.35)]
        : [R(0.462, 0.09, 0.097, 0, 0.004, 0.15, 0.97), R(0.436, 0.0895, 0.0955, 0, -0.002, 0, 0.9), R(0.4375, 0.0868, 0.0925, 0, -0.002, 0, 0.45), R(0.458, 0.0866, 0.0922, 0, -0.002, 0, 0.4), R(0.461, 0.06, 0.064, 0, -0.002, 0, 0.35)]), n + 'Th', n + 'Sh', TR);
      on(n + 'Sh'); sph(U, 0.08, x, K[1], 0.008, 1, 1, 1.08, TR, 8, 5); raw(U);
      const Q = (y, rx, rz, cz, w, sh) => hoop(x, y, rx, rz, 0, cz, 10, w, sh);
      skin(BT, (F || C ? [Q(0.297, 0.058, 0.064, -0.004, 1, 0.3), Q(0.303, 0.071, 0.079, -0.004, 1, 0.9), Q(0.27, 0.072, 0.081, -0.006, 1, 1)]
        : [Q(0.447, 0.07, 0.074, -0.002, 1, 0.3), Q(0.453, 0.083, 0.088, -0.002, 1, 0.9), Q(0.43, 0.084, 0.089, -0.003, 1, 1.05), Q(0.36, 0.081, 0.089, -0.008, 1, 1), Q(0.27, 0.073, 0.082, -0.008, 1, 1)])
        .concat([Q(0.2, 0.066, 0.075, -0.004, 1, 0.95), Q(0.168, 0.067, 0.076, -0.002, 1, 1.05), Q(0.148, 0.062, 0.072, 0, 1, 0.78), Q(0.128, 0.065, 0.076, 0.002, 0.8, 1), Q(0.103, 0.06, 0.074, 0.004, 0.5, 0.82), Q(0.078, 0.058, 0.076, 0.006, 0.2, 0.9), Q(0.05, 0.054, 0.074, 0.008, 0, 0.8)]), n + 'Sh', n + 'Ft', BC);
      skin(BT, [[-0.092, 0.032, 0.075, 0.028], [-0.078, 0.048, 0.105, 0], [-0.04, 0.055, 0.128, 0], [0.005, 0.057, 0.128, 0.004], [0.045, 0.057, 0.104, 0.008], [0.09, 0.058, 0.08, 0], [0.14, 0.055, 0.064, 0], [0.178, 0.045, 0.054, 0.004], [0.197, 0.026, 0.042, 0.014]]      // heel to toe: [z, half-width, top, bottom]
        .map((f) => ({ p: LAST.map((q) => [x + q[0] * f[1], f[3] + q[1] * (f[2] - f[3]), f[0]]), sh: SOLE })), n + 'Ft', n + 'Ft', BC, true);
      if (F) { on(n + 'Th'); const pc = [TR[0] * 0.93, TR[1] * 0.93, TR[2] * 0.93];
        b.box(U, 0.03, 0.17, 0.14, x + s * 0.102, 0.635, 0.008, { ch: 0.012, rz: s * 0.03, col: pc }); raw(U); box(U, 0.034, 0.045, 0.146, x + s * 0.106, 0.708, 0.008, { rz: s * 0.03, col: [pc[0] * 0.82, pc[1] * 0.82, pc[2] * 0.82] }); raw(U); } }
    // --- weapon, built around its grip (the gun bone's origin)
    on('gun'); const g = J.gun, gb = (mat, w, h, d, x, y, z, o) => box(mat, w, h, d, g[0] + x, g[1] + y, g[2] + z, o);
    const gc = (mat, r1, r2, h, x, y, z, n, col) => b.cyl(mat, r1, r2, h, g[0] + x, g[1] + y, g[2] + z, { rx: PI / 2, seg: n || 8, col: col });
    if (kind === 's') {      // submachine gun: receiver tube, barrel, long straight magazine, pistol grip, folding steel stock
      gc(ST, 0.019, 0.019, 0.34, 0, 0.035, 0.08, 10); gc(ST, 0.0095, 0.0095, 0.16, 0, 0.035, 0.32, 8); gc(ST, 0.014, 0.014, 0.02, 0, 0.035, 0.4, 8);
      gb(LD, 0.03, 0.03, 0.27, 0, 0.004, 0.07, { col: 1.4 }); gb(LD, 0.03, 0.095, 0.036, 0, -0.04, -0.012, { rx: 0.3, col: 1.4 });
      gb(ST, 0.032, 0.05, 0.048, 0, -0.012, 0.115); gb(ST, 0.022, 0.22, 0.034, 0, -0.14, 0.12, { rx: 0.05 }); gb(ST, 0.012, 0.016, 0.05, 0, -0.03, 0.02);
      gb(ST, 0.014, 0.014, 0.03, -0.022, 0.035, 0.1); gb(ST, 0.006, 0.02, 0.012, 0, 0.06, 0.38); gb(ST, 0.012, 0.02, 0.02, 0, 0.058, -0.04);
      for (const s of [-1, 1]) gb(ST, 0.007, 0.008, 0.29, s * 0.014, 0.0, -0.21, { rx: 0.09 });
      gb(ST, 0.036, 0.1, 0.014, 0, -0.02, -0.345, { rx: -0.05 }); gb(ST, 0.03, 0.012, 0.02, 0, 0.018, -0.055);
    } else if (!C) {                 // bolt-action rifle: walnut stock with a pistol-grip wrist, receiver, barrel, bands, bolt handle
      const stock = MO.extrude([[-0.318, 0.03], [-0.07, 0.024], [-0.015, 0.02], [0.02, 0.03], [0.62, 0.03], [0.645, 0.016], [0.625, -0.012], [0.12, -0.022], [0.09, -0.036],
        [0.03, -0.036], [0.005, -0.026], [-0.025, -0.052], [-0.06, -0.058], [-0.09, -0.042], [-0.318, -0.112]], 0.042);
      b.add(stock, 'walnut', MO.xf(g[0], g[1], g[2], 0, -PI / 2, 0), 0.8);
      gb('walnut', 0.032, 0.02, 0.25, 0, 0.053, 0.33, { col: 0.75 });
      gc(ST, 0.016, 0.016, 0.23, 0, 0.045, 0.085, 10); gc(ST, 0.0085, 0.0095, 0.6, 0, 0.045, 0.5, 8);
      gb(ST, 0.046, 0.075, 0.012, 0, 0.018, 0.4); gb(ST, 0.044, 0.07, 0.014, 0, 0.022, 0.6); gb(ST, 0.046, 0.146, 0.008, 0, -0.041, -0.318, { rx: 0.0 });
      gb(ST, 0.006, 0.022, 0.012, 0, 0.062, 0.79); gb(ST, 0.024, 0.012, 0.04, 0, 0.061, 0.24); gb(ST, 0.012, 0.014, 0.055, 0, -0.04, 0.045);
      b.cyl(ST, 0.0045, 0.0045, 0.055, g[0] - 0.038, g[1] + 0.035, g[2] + 0.03, { rz: PI / 2 + 0.5, seg: 5 }); sph(ST, 0.011, g[0] - 0.062, g[1] + 0.02, g[2] + 0.03, 1, 1, 1, 1, 6, 4);
      gb(LD, 0.008, 0.02, 0.6, 0.024, -0.035, 0.08, { rx: 0.06, col: 1.3 });           // sling along the left side
    }
    // --- build. The rigid parts are widened about the line of their own bone: the trunk about the spine (deeper front to back,
    //     a little narrower at the ribs so the arms stand off it), the hands about the arm, the neck thicker. Done here, on the
    //     finished parts, so pockets, straps and kit stay on the surface they were placed on. Skins are already full size.
    const AX = { lHa: J.lUp[0], rHa: J.rUp[0] }, KX = { hips: 1.05, spine: 1.0, chest: 0.95, lHa: 1.12, rHa: 1.12 }, KZ = { hips: 1.17, spine: 1.18, chest: 1.2 };
    for (const mat in b.b) for (const q of b.b[mat]) { const nm = NAMES[q.bone]; if (nm === 'gun' || q.raw) continue; const ax = AX[nm] || 0, trunk = nm === 'chest' || nm === 'spine';
      for (let i = 0; i < q.P.length; i += 3) { let fx = KX[nm] || 1, fz = KZ[nm] || fx; if (nm === 'head') { if (q.P[i + 1] > 1.615) continue; fx = fz = 1.17; }
        q.P[i] = ax + (q.P[i] - ax) * fx; q.P[i + 2] *= fz;
        const nx = q.N[i] / fx, nz = q.N[i + 2] / fz, l = Math.hypot(nx, q.N[i + 1], nz) || 1; q.N[i] = nx / l; q.N[i + 1] /= l; q.N[i + 2] = nz / l;
        if (trunk) { const k = 1 - 0.3 * sat((Math.abs(q.P[i]) - 0.12) / 0.06) * sat((1.47 - q.P[i + 1]) / 0.07) * sat((q.P[i + 1] - 1.0) / 0.1); q.C[i] *= k; q.C[i + 1] *= k; q.C[i + 2] *= k; } } }      // the flanks, under the arms, sit in shade
    if (C) for (const q of b.b[U]) for (let i = 0; i < q.C.length; i += 3) { q.C[i] *= 0.6; q.C[i + 1] *= 0.5; q.C[i + 2] *= 0.42; }      // tint: the khaki wool darkened to a brown overcoat
    const geos = {};
    /* The figure's shadow is cast by one stand-in, not by its six meshes: the bigger parts merged (positions and bone weights
       only), drawn once in the shadow pass (layer 2, which only the sun's shadow camera sees) and hidden beyond the tier's
       figShadow distance. Small things (straps, buttons, pouches: 12-triangle boxes) are left out of it. */
    { let n = 0; const big = []; for (const mat in b.b) for (const q of b.b[mat]) if (q.P.length > 108) { big.push(q); n += q.P.length / 3; }
      const P = new Float32Array(n * 3), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4); let o = 0;
      for (const q of big) { const c = q.P.length / 3; P.set(q.P, o * 3); for (let i = 0; i < c; i++) { const w = q.W ? q.W[i] : 1; si[(o + i) * 4] = q.bone; sw[(o + i) * 4] = w; if (w < 1) { si[(o + i) * 4 + 1] = q.bone2; sw[(o + i) * 4 + 1] = 1 - w; } } o += c; }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
      g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 2.2); shadowGeo[kind] = g; }
    for (const mat in b.b) { const L = b.b[mat]; let n = 0; L.forEach((q) => { n += q.P.length / 3; });
      const geo = b.merged(mat, false), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4); let o = 0;
      L.forEach((q) => { const c = q.P.length / 3; for (let i = 0; i < c; i++) { const w = q.W ? q.W[i] : 1; si[(o + i) * 4] = q.bone; sw[(o + i) * 4] = w; if (w < 1) { si[(o + i) * 4 + 1] = q.bone2; sw[(o + i) * 4 + 1] = 1 - w; } } o += c; });
      geo.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
      geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 2.2); geos[mat] = geo; }
    return (rigs[kind] = geos);
  }
  function makeBody(kind) {
    const group = new THREE.Group(), bones = {}, list = [];
    NAMES.forEach((n) => { const bn = new THREE.Bone(); bn.name = n; bones[n] = bn; list.push(bn); });
    NAMES.forEach((n) => { const p = PARENT[n], j = J[n]; if (p) { bones[p].add(bones[n]); bones[n].position.set(j[0] - J[p][0], j[1] - J[p][1], j[2] - J[p][2]); } else { group.add(bones[n]); bones[n].position.set(j[0], j[1], j[2]); } });
    group.updateMatrixWorld(true); const sk = new THREE.Skeleton(list), geos = rig(kind);
    for (const mat in geos) { const m = new THREE.SkinnedMesh(geos[mat], MO.mat(mat)); m.castShadow = false; m.receiveShadow = true; m.bind(sk, new THREE.Matrix4()); m.frustumCulled = true; group.add(m); }
    const sh = new THREE.SkinnedMesh(shadowGeo[kind], shadowMat); sh.castShadow = true; sh.layers.set(2); sh.bind(sk, new THREE.Matrix4()); group.add(sh);
    return { group: group, b: bones, shadow: sh };
  }

  /* posing: a two-bone solver puts the hands on the weapon and the feet on the ground. Everything below works in
     the soldier's own frame (the group), then converts into each bone's parent frame. */
  const _v = [], _q = [], _m = []; for (let i = 0; i < 10; i++) { _v.push(new THREE.Vector3()); _q.push(new THREE.Quaternion()); _m.push(new THREE.Matrix4()); }
  const _e = new THREE.Euler(), ONE = new THREE.Vector3(1, 1, 1), IK = { d: new THREE.Vector3(), p: new THREE.Vector3(), E: new THREE.Vector3(), u: new THREE.Vector3(), w: new THREE.Vector3(),
    X: new THREE.Vector3(), Y: new THREE.Vector3(), Z: new THREE.Vector3(), m: new THREE.Matrix4(), qb: new THREE.Quaternion() };
  const qE = (q, x, y, z, ord) => q.setFromEuler(_e.set(x, y, z, ord || 'YXZ'));
  /* upper bone at S (parent frame), reach T; pole = the side the joint bends towards; front = +1 for a knee (the
     lower limb folds back), -1 for an elbow (it folds forward). Sets up.quaternion, lo.quaternion and returns the
     lower bone's rotation in the parent frame (for the hand or foot after it). */
  function ik(up, lo, T, L1, L2, pole, front) {
    const S = up.position, d = IK.d.subVectors(T, S); let len = d.length(); d.multiplyScalar(1 / Math.max(len, 1e-6));
    len = MO.clamp(len, Math.abs(L1 - L2) + 0.01, L1 + L2 - 0.0005);
    const ca = (L1 * L1 + len * len - L2 * L2) / (2 * L1 * len), sa = Math.sqrt(Math.max(0, 1 - ca * ca));
    const p = IK.p.copy(pole).addScaledVector(d, -pole.dot(d)).normalize();
    const E = IK.E.copy(S).addScaledVector(d, L1 * ca).addScaledVector(p, L1 * sa);
    const u = IK.u.subVectors(E, S).normalize(), w = IK.w.copy(S).addScaledVector(d, len).sub(E).normalize();
    IK.Y.copy(u).negate(); IK.Z.copy(p).addScaledVector(u, -p.dot(u)).normalize().multiplyScalar(front); IK.X.crossVectors(IK.Y, IK.Z);
    up.quaternion.setFromRotationMatrix(IK.m.makeBasis(IK.X, IK.Y, IK.Z));
    IK.Y.copy(w).negate(); IK.Z.crossVectors(IK.X, IK.Y);
    IK.qb.setFromRotationMatrix(IK.m.makeBasis(IK.X, IK.Y, IK.Z));
    lo.quaternion.copy(up.quaternion).invert().multiply(IK.qb);
    return IK.qb;
  }

  const hit = {}, tmp = { x: 0, z: 0 }, HV = new THREE.Vector3(), HIT0 = {}, AIMPT = { x: 0, y: 0, z: 0 };
  /* where on the player a soldier looks and shoots, as heights below your eye (less when you lie flat): he sees your
     face; a round goes to your chest, else your head. Only these, so you are never hit where your own view is blocked. */
  const SIGHT = [0.15], ROUND = [0.35, 0.1];
  /* the first of those points with a clear line (hedges block it) from x, y, z; its place goes in out; false when none */
  const firstClear = (x, y, z, list, out) => {
    const P = MO.player, px = P.pos.x, pz = P.pos.z, e = P.pos.y + P.eye, k = MO.lerp(1, 0.35, P.proneK);
    for (let i = 0; i < list.length; i++) { const ty = e - list[i] * k; if (MO.phys.los(x, y, z, px, ty, pz)) { if (out) { out.x = px; out.y = ty; out.z = pz; } return true; } }
    return false; };
  class Soldier {
    constructor(kind, x, z, o) {
      o = o || {}; this.kind = kind; this.x = x; this.z = z; this.h = o.face || 0; this.hp = T.hp[kind] || T.hp.r; this.alive = true;
      this.mg = !!o.mg; this.hold = this.mg; this.arc = o.arc || 1.15; if (this.mg) this.hp = T.hp.mg;
      this.cover = null; this.duck = 0; this.wantDuck = false; this.noLosT = 0; this.nade = !this.mg && Math.random() < 0.65 ? 1 : 0;
      this.state = o.state || (o.path ? 'patrol' : 'idle'); this.post = { x: x, z: z, face: o.face || 0 }; this.route = o.path || null; this.ri = 0; this.wait = o.lag || 0;
      this.aware = 0; this.seen = { x: 0, z: 0, t: -99 }; this.path = null; this.pi = 0; this.repath = 0; this.speed = 0; this.ph = Math.random() * 6; this.aim = 0; this.crouch = 0; this.wantCrouch = false;
      this.fireT = 1 + Math.random() * 1.5; this.burst = 0; this.tok = false; this.think = Math.random() * 0.2; this.strafeT = 2 + Math.random() * 3; this.flinch = 0; this.deadT = 0; this.vx = 0; this.vz = 0; this.kill = null; this.rag = null; this.los = false; this.sawT = -99; this.first = true; this.shoutT = 0; this.searchT = 0; this.pitch = 0; this.noPathT = 0; this.stT = 0; this.stD = 0; this.stN = 0; this.stAt = -99;
      this.y = o.perch !== undefined ? o.perch : MO.phys.floor(x, 0, z, 0.2);        // feet height: the ground, or a low raised floor such as a bridge deck
      /* perch: he stands on a floor the path grid knows nothing about (the belfry of mission 5) at that height, and stays there: he
         turns, looks and fights, but never walks. focus: someone else he is sent to kill (an object with x, y, z, ay (where to
         aim), live, hit(by, weapon) and shotAt(by), and optionally from(soldier): false where he may not shoot at it from): while it
         lives he hunts it, not you, unless you come close or hurt him. */
      this.perch = o.perch; this.focus = o.focus || null; this.fLos = false; this.hunting = false; if (o.perch !== undefined) this.nade = 0;
      const body = makeBody(kind); this.group = body.group; this.b = body.b; this.sh = body.shadow; this.group.position.set(x, this.y, z); this.group.rotation.y = this.h; MO.R.scene.add(this.group);
      if (this.mg) this.b.gun.scale.setScalar(0.001);        // his hands are on the nest's gun, not a rifle of his own
      const tall = 0.965 + Math.random() * 0.07, wide = tall * (0.97 + Math.random() * 0.075); this.group.scale.set(wide, tall, wide);      // no two quite the same height and girth
    }
    /* low cover near him: hidden from the player kneeling, a clear view standing; the nearest of a dozen tries, or null */
    findCover(px, pz, ey) {
      let best = null, bc = 1e9;
      for (let k = 0; k < 12; k++) { const a = Math.random() * 6.283, r = 1.5 + Math.random() * 6.5, x = this.x + Math.sin(a) * r, z = this.z + Math.cos(a) * r;
        if (!MO.phys.walkable(x, z)) continue; const dd = Math.hypot(x - px, z - pz); if (dd < 7 || dd > 34) continue;
        if (MO.phys.los(x, this.y + 0.62, z, px, ey, pz) || !MO.phys.los(x, this.y + 1.5, z, px, ey, pz)) continue;
        const c = r + Math.abs(dd - 16) * 0.3; if (c < bc) { bc = c; best = { x: x, z: z }; } }
      return best;
    }
    goTo(x, z) {
      if (MO.time < this.noPathT || this.perch !== undefined) return;        // nowhere to go a moment ago: don't search again every frame (and a man on a perch never walks)
      this.path = MO.phys.path(this.x, this.z, x, z); this.pi = 0; this.repath = 0.8 + Math.random() * 0.5; if (!this.path) this.noPathT = MO.time + 1 + Math.random(); }
    alert(x, z, hard) { if (!this.alive) return; this.seen.x = x; this.seen.z = z; this.seen.t = MO.time; if (hard || this.state === 'combat') { if (this.state !== 'combat') { this.state = 'combat'; this.first = true; this.fireT = T.react[0] + Math.random() * T.react[1]; this.path = null; } } else if (this.state !== 'combat') { this.state = 'alert'; this.goTo(x, z); this.searchT = 9; } }
    /* w (optional) says more about the hit, for the fall: { x, y, z: where it landed, dy: the bullet's climb, f: how hard, kind: 'blast' or 'melee' } */
    hit(dmg, head, dx, dz, silent, w) {
      if (!this.alive) return false; this.hp -= dmg; this.flinch = 1; const P = MO.player;
      if (this.hp <= 0) { this.alive = false; this.state = 'dead'; this.deadT = 0; if (this.tok) { this.tok = false; EN.tokens--; }
        w = w || HIT0; this.kill = { x: w.x === undefined ? this.x : w.x, y: w.y === undefined ? this.y + 1.2 : w.y, z: w.z === undefined ? this.z : w.z, dx: dx, dy: w.dy || 0, dz: dz, f: w.f || T.fall.push, kind: w.kind || 'shot', head: head, vx: this.vx, vz: this.vz };
        EN.kills++; MO.audio && MO.audio.play('enemy_down', { x: this.x, y: 1, z: this.z, vol: 0.9 }); MO.emit('kill', this, head);
        if (Math.random() < 0.55) EN.drop(this.x, this.z); if (!silent) EN.shout(this.x, this.z, 22, P.pos.x, P.pos.z); return true; }
      this.alert(P.pos.x, P.pos.z, true); this.fireT = Math.max(this.fireT, T.stagger); EN.shout(this.x, this.z, 26, P.pos.x, P.pos.z); return false;
    }
    update(dt) {
      const P = MO.player, b = this.b, px = P.pos.x, pz = P.pos.z, dx = px - this.x, dz = pz - this.z, d = Math.hypot(dx, dz);
      if (!this.alive) { this.deadT += dt; this.pose(dt, 0, d); return; }
      // --- senses, a few times a second
      this.think -= dt;
      if (this.think <= 0) { this.think = 0.14 + Math.random() * 0.06;
        const fx = Math.sin(this.h), fz = Math.cos(this.h), dot = d > 0.01 ? (dx * fx + dz * fz) / d : 1;
        const range = (this.state === 'combat' ? 70 : this.mg ? 50 : 34) * (P.proneK > 0.5 ? 0.38 : P.crouchK > 0.5 ? 0.62 : 1) * (1 + 0.5 * P.noise);
        const inArc = !this.hold || d < 2.5 || Math.abs(MO.angDiff(this.post.face, Math.atan2(dx, dz))) < this.arc;
        const fight = this.state === 'combat', Fo = this.focus, hunt = !!(Fo && Fo.live) && !fight;
        if (hunt) { const fd = Math.hypot(Fo.x - this.x, Fo.z - this.z), ey = this.y + 1.55 - this.crouch * 0.5;      // his eyes on the man he is after: chest, else head
          const fl = fd < T.hunt.range && (MO.phys.los(this.x, ey, this.z, Fo.x, Fo.ay, Fo.z) || MO.phys.los(this.x, ey, this.z, Fo.x, Fo.ay + 0.4, Fo.z)) && (!Fo.from || Fo.from(this));      // (from: the mission may say where he may shoot from; elsewhere he keeps closing in)
          if (fl && !this.fLos) this.fireT = Math.max(this.fireT, T.hunt.react[0] + Math.random() * T.hunt.react[1]);
          this.fLos = fl; }
        else this.fLos = false;
        let see = P.alive && inArc && d < (hunt ? Math.min(range, T.hunt.notice) : range) && (dot > (fight ? -0.3 : 0.25) || d < 2.5) && firstClear(this.x, this.y + 1.55 - this.crouch * 0.5 - this.duck * 0.4, this.z, SIGHT, null);
        if (see && MO.mission.state === 'intro' && !fight) see = false;     // nobody notices you during the opening title
        if (see) this.sawT = MO.time;
        this.los = see || fight && MO.time - this.sawT < T.losHold;      // one glimpse holds him on you for a moment (see the top of this file)
        if (see) { this.seen.x = px; this.seen.z = pz; this.seen.t = MO.time;
          if (this.state !== 'combat') { this.aware += (0.14 + 0.06) * (2.6 / Math.max(0.35, d / 9)) * (P.proneK > 0.5 ? 0.3 : P.crouchK > 0.5 ? 0.55 : 1) * (1 + P.noise); if (this.aware >= 1) { this.alert(px, pz, true); EN.shout(this.x, this.z, 30, px, pz); MO.emit('spotted', this); } } }
        else if (this.state !== 'combat') this.aware = Math.max(0, this.aware - 0.05);
        if (this.state !== 'combat' && P.noise > 0.8 && d < 9 && P.alive) this.alert(px, pz, false);
      }
      this.noLosT = this.los ? 0 : this.noLosT + dt;
      // --- decide where to go
      let tx = this.x, tz = this.z, run = false, face = this.h, wantAim = false; this.wantCrouch = false; this.wantDuck = false;
      const Fo = this.focus, hunt = this.hunting = !!(Fo && Fo.live) && this.state !== 'combat', fd = hunt ? Math.hypot(Fo.x - this.x, Fo.z - this.z) : 0;
      if (hunt) { run = true; this.cover = null;
        if (this.fLos) { this.path = null; wantAim = true; face = Math.atan2(Fo.x - this.x, Fo.z - this.z); this.wantCrouch = this.kind !== 's' && fd > 12; }      // in sight: stop, aim (a rifleman kneels for a long shot)
        else { this.repath -= dt; if (!this.path || this.repath <= 0) this.goTo(Fo.x, Fo.z); if (this.perch !== undefined) face = Math.atan2(Fo.x - this.x, Fo.z - this.z); } }      // out of sight: after him (he moves, so a new route every second or so)
      else if (this.hold) {
        this.path = null; this.wantCrouch = true; face = this.post.face;
        if (this.state === 'combat') {
          if (this.los) { wantAim = true; face = Math.atan2(dx, dz); }
          else if (d < 6.5 || this.flinch > 0.5) { this.hold = this.mg = false; this.b.gun.scale.setScalar(1); }       // you are on top of him, or hitting him, from outside his arc: he leaves the gun
          else if (MO.time - this.seen.t > 20) { this.state = 'idle'; this.aware = 0; } }
        else if (this.state === 'alert') { this.searchT -= dt; if (this.searchT <= 0) { this.state = 'idle'; this.aware = 0; } }
      }
      else if (this.state === 'patrol') { if (this.wait > 0) this.wait -= dt; else { const w = this.route[this.ri]; if (Math.hypot(w[0] - this.x, w[1] - this.z) < 0.8) { this.ri = (this.ri + 1) % this.route.length; this.wait = 1.5 + Math.random() * 2; this.path = null; } else if (!this.path) this.goTo(w[0], w[1]); } }
      else if (this.state === 'alert') { if (this.perch !== undefined) face = Math.atan2(this.seen.x - this.x, this.seen.z - this.z); this.searchT -= dt; if (this.searchT <= 0) { this.state = this.route ? 'patrol' : 'idle'; this.path = null; if (!this.route) this.goTo(this.post.x, this.post.z); this.aware = 0; } else if (!this.path && Math.hypot(this.seen.x - this.x, this.seen.z - this.z) > 2) this.goTo(this.seen.x, this.seen.z); }
      else if (this.state === 'combat') { run = true;
        const near = this.kind === 's' ? 7 : 13, far = this.kind === 's' ? 15 : 30, cv = this.cover;
        // --- you dropped out of sight a moment ago and he knows where: a grenade to flush you out
        if (this.nade > 0 && MO.time > EN.nadeAt && this.noLosT > 2.2 && MO.time - this.seen.t < 6 && !(cv && cv.up) && MO.mission.state === 'play' && P.alive) {
          const tx = this.seen.x, tz = this.seen.z, td = Math.hypot(tx - this.x, tz - this.z);
          if (td > 9 && td < 26 && Math.hypot(px - tx, pz - tz) < 4.5) { const T = MO.clamp(td / 11, 1.0, 1.9), y0 = this.y + 1.6, vx = (tx - this.x) / T, vy = (0.2 - y0) / T + 4.9 * T, vz = (tz - this.z) / T;
            let clear = true, ax = this.x, ay = y0, az = this.z;        // nothing in the way of the throw (a house, a high wall): follow the arc in eight steps
            for (let k = 1; k <= 7 && clear; k++) { const t = T * k / 8, bx = this.x + vx * t, by = y0 + vy * t - 4.9 * t * t, bz = this.z + vz * t, l = Math.hypot(bx - ax, by - ay, bz - az);
              if (MO.phys.ray(ax, ay, az, (bx - ax) / l, (by - ay) / l, (bz - az) / l, l, hit, true)) clear = false; ax = bx; ay = by; az = bz; }
            if (!clear) this.noLosT = 0.8;        // try again in a moment, from wherever he is by then
            else if (MO.actions.launch(this.x, y0, this.z, vx, vy, vz, 3.4, true)) { this.nade--; EN.nadeAt = MO.time + (13 + Math.random() * 9) / (MO.diffK || 1); this.flinch = 0.6; MO.audio && MO.audio.play('cloth', { x: this.x, y: 1.5, z: this.z, vol: 1 }); } } }
        if (cv && (MO.time > cv.until || d < 5.5 || Math.hypot(cv.px - px, cv.pz - pz) > 6)) this.cover = null;       // time is up, you are close, or you have moved round him
        if (this.cover) { const c = this.cover; face = Math.atan2(dx, dz);
          if (Math.hypot(c.x - this.x, c.z - this.z) > 0.7) { if (!this.path) this.goTo(c.x, c.z); wantAim = this.los; }
          else { this.path = null; c.t -= dt; if (c.t <= 0) { c.up = !c.up; c.t = c.up ? 1.8 + Math.random() * 2.2 : 1.2 + Math.random() * 2; }
            this.wantCrouch = this.wantDuck = !c.up; wantAim = c.up; } }
        else if (this.los) { wantAim = true; face = Math.atan2(dx, dz); this.strafeT -= dt;
          if (d > far) { this.repath -= dt; if (!this.path || this.repath <= 0) this.goTo(px, pz); }
          else if (d < near * 0.5 && this.kind !== 's') { if (!this.path) { const a = Math.atan2(-dx, -dz) + (Math.random() - 0.5); this.goTo(this.x + Math.sin(a) * 6, this.z + Math.cos(a) * 6); } }
          else if (this.strafeT <= 0) { this.strafeT = 2.5 + Math.random() * 3.5;
            const c = this.perch === undefined && Math.random() < (this.kind === 's' ? 0.35 : 0.7) ? this.findCover(px, pz, P.pos.y + P.eye - 0.15) : null;
            if (c) { this.cover = { x: c.x, z: c.z, px: px, pz: pz, until: MO.time + 9 + Math.random() * 8, t: 0.3, up: false }; this.goTo(c.x, c.z); }
            else { const s = Math.random() < 0.5 ? 1 : -1, a = Math.atan2(dx, dz) + s * PI / 2, r = 2 + Math.random() * 4; const gx = this.x + Math.sin(a) * r, gz = this.z + Math.cos(a) * r; if (MO.phys.walkable(gx, gz)) this.goTo(gx, gz); this.crouchPick = Math.random() < 0.45; } }
          else if (d <= far && this.path && this.pi >= this.path.length) this.path = null;
          this.wantCrouch = !!this.crouchPick && !this.path && d > 6; }
        else { this.repath -= dt; const ld = Math.hypot(this.seen.x - this.x, this.seen.z - this.z);
          if (MO.time - this.seen.t > 14 && ld < 4) { this.state = 'alert'; this.searchT = 7; this.path = null; this.aware = 0.5; }
          else if (!this.path || this.repath <= 0) this.goTo(this.seen.x + (Math.random() - 0.5) * 3, this.seen.z + (Math.random() - 0.5) * 3); } }
      else if (this.state === 'idle') { if (Math.hypot(this.post.x - this.x, this.post.z - this.z) < 0.9) { this.path = null; face = this.post.face + Math.sin(MO.time * 0.25 + this.ph) * 0.5; } else if (!this.path) this.goTo(this.post.x, this.post.z); }
      // --- walk the path
      let sp = 0; const ox = this.x, oz = this.z;
      if (this.path && this.pi < this.path.length) { const w = this.path[this.pi]; tx = w.x; tz = w.z; const wd = Math.hypot(tx - this.x, tz - this.z); if (wd < 0.45) { this.pi++; } else { sp = run ? (this.kind === 's' ? 4.3 : 3.7) : 1.35; if (!wantAim) face = Math.atan2(tx - this.x, tz - this.z); else sp *= 0.75; } }
      else if (this.path) this.path = null;
      this.speed = MO.damp(this.speed, sp, 8, dt);
      if (this.speed > 0.05) { const wd = Math.hypot(tx - this.x, tz - this.z) || 1; let nx = this.x + (tx - this.x) / wd * this.speed * dt, nz = this.z + (tz - this.z) / wd * this.speed * dt;
        for (const o of EN.list) { if (o === this || !o.alive) continue; const ox = nx - o.x, oz = nz - o.z, od = Math.hypot(ox, oz); if (od < 0.7 && od > 1e-3) { nx += ox / od * (0.7 - od) * 0.5; nz += oz / od * (0.7 - od) * 0.5; } }
        MO.phys.move(tmp, nx, 0, nz, 0.3, 1.7); this.x = tmp.x; this.z = tmp.z; this.ph += this.speed * dt * (run ? 2.3 : 3.0);
        this.y = MO.damp(this.y, MO.phys.floor(this.x, 0, this.z, 0.2), 14, dt); }
      // --- getting nowhere: he means to walk and has covered under half a metre of ground in two seconds (a mate in a doorway, a
      // corner cut too close, something the path grid does not know about). First he thinks again from where he stands; if it happens
      // again within ten seconds he steps aside; a third time and he stays put for a few seconds. He never just pushes at it.
      // (Ground covered, not how far he ended up from where he began: a man who turns back on his own steps is not stuck.)
      if (dt > 1e-4) { this.vx = (this.x - ox) / dt; this.vz = (this.z - oz) / dt; }        // how he is moving, for the fall if he is killed now
      if (sp > 0) { this.stT += dt; this.stD += Math.hypot(this.x - ox, this.z - oz);
        if (this.stT >= 2) { const mv = this.stD; this.stT = 0; this.stD = 0;
          if (mv < 0.5) { if (MO.time - this.stAt > 10) this.stN = 0; this.stAt = MO.time; this.stN++; this.path = null;
            if (this.stN === 2) { for (let k = 0; k < 6; k++) { const a = Math.random() * PI * 2, gx = this.x + Math.sin(a) * 2.5, gz = this.z + Math.cos(a) * 2.5; if (MO.phys.walkable(gx, gz) && !MO.phys.blocked(gx, 0, gz, 0.3, 1.7)) { this.goTo(gx, gz); break; } } }
            else if (this.stN > 2) { this.noPathT = MO.time + 5 + Math.random() * 3; this.stN = 0; EN.gaveUp++; } } } }
      else { this.stT = 0; this.stD = 0; }
      this.h += MO.angDiff(this.h, face) * Math.min(1, dt * (wantAim ? 9 : 5));
      this.aim = MO.damp(this.aim, wantAim ? 1 : 0, 7, dt); this.crouch = MO.damp(this.crouch, this.wantCrouch ? 1 : 0, 7, dt); this.duck = MO.damp(this.duck, this.wantDuck ? 1 : 0, 8, dt);
      this.pitch = MO.damp(this.pitch, !wantAim ? 0 : hunt ? Math.atan2(Fo.ay - (this.y + 1.4 - this.crouch * 0.45), Math.max(1, fd)) : Math.atan2((P.pos.y + P.eye - 0.3) - (this.y + 1.4 - this.crouch * 0.45), Math.max(1, d)), 8, dt);
      // --- shoot
      if (hunt) { if (this.tok) { this.tok = false; EN.tokens--; }
        if (this.fLos && this.aim > 0.8) { this.fireT -= dt;
          if (this.fireT <= 0) { if (this.burst <= 0) this.burst = this.kind === 's' ? T.burst.s : 1;
            this.shootAt(Fo, fd); this.burst--; if (this.burst > 0) this.fireT = T.cyclic.s; else { const g = T.again[wk(this)]; this.fireT = g[0] + Math.random() * g[1]; } } } }
      else if (this.state === 'combat' && this.los && this.aim > 0.8 && P.alive) { this.fireT -= dt;
        if (this.fireT <= 0) { if (!this.tok && (EN.tokens < (MO.diffTokens || T.tokens) || this.mg)) { this.tok = true; EN.tokens++; this.burst = this.mg ? T.burst.mg[0] + ((Math.random() * T.burst.mg[1]) | 0) : this.kind === 's' ? T.burst.s : 1; }
          if (this.tok) { this.shoot(d); this.burst--; if (this.burst > 0) this.fireT = T.cyclic[this.mg ? 'mg' : 's']; else { const g = T.again[wk(this)]; this.tok = false; EN.tokens--; this.fireT = g[0] + Math.random() * g[1]; } }
          else this.fireT = 0.25; } }
      else if (this.tok) { this.tok = false; EN.tokens--; this.fireT = Math.max(this.fireT, T.reacquire); }      // lost you mid-burst: no fresh burst the instant you show again
      this.flinch = Math.max(0, this.flinch - dt * 4);
      this.pose(dt, sp, d);
      // where the head and chest really are this frame, for hit tests (the head moves forward when aiming and kneeling)
      this.group.updateMatrixWorld(true); HV.set(0, 0.13, 0.02).applyMatrix4(this.b.head.matrixWorld); this.hx = HV.x; this.hy = HV.y; this.hz = HV.z;
      HV.set(0, 0, 0).applyMatrix4(this.b.chest.matrixWorld); this.cx = HV.x; this.cz = HV.z; this.ctop = Math.max(this.y + 0.9, this.hy - 0.2);
    }
    shoot(d) {
      const P = MO.player, A = MO.audio, my = this.y + 1.42 - this.crouch * 0.45, mx = this.x + Math.sin(this.h) * 0.7, mz = this.z + Math.cos(this.h) * 0.7;
      let p = MO.clamp(T.acc.near - d * T.acc.perM, T.acc.min, T.acc.max) * (P.speed > 4.5 ? 0.55 : 1) * (P.proneK > 0.5 ? 0.6 : P.crouchK > 0.5 ? 0.8 : 1) * (this.first ? T.first : 1) * T.accK[wk(this)] * (MO.diffK || 1); this.first = false;
      // checked now, not when he last looked: the first part of you with a clear line from his gun, or (all of you behind cover) the round goes into it
      const open = firstClear(this.x, my, this.z, ROUND, AIMPT); if (!open) { AIMPT.x = P.pos.x; AIMPT.y = P.pos.y + P.eye - 0.35 * MO.lerp(1, 0.35, P.proneK); AIMPT.z = P.pos.z; }
      let hx = AIMPT.x, hy = AIMPT.y, hz = AIMPT.z; const good = open && Math.random() < p;
      if (open && !good) { const a = Math.random() * 6.28, r = 0.6 + Math.random() * 1.6; hx += Math.cos(a) * r; hy += (Math.random() - 0.4) * 1.3; hz += Math.sin(a) * r; }
      const ox = open ? mx : this.x, oz = open ? mz : this.z;      // into cover: traced from his body, so it stops on the cover even with the muzzle past a corner
      let dx = hx - ox, dy = hy - my, dz = hz - oz; const l = Math.hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l;
      if (good) { MO.fx.tracer(mx, my, mz, hx, hy, hz, false); P.damage(T.dmg[wk(this)], this.x, this.z); }
      else { const far = MO.phys.ray(ox, my, oz, dx, dy, dz, 120, hit, true) ? hit.t : 120; if (open || far > 0.9) MO.fx.tracer(mx, my, mz, ox + dx * far, my + dy * far, oz + dz * far, false);
        if (far < 120) { const tag = hit.box ? hit.box.tag : MO.ground.at(hit.x, hit.z).kind; MO.fx.impact(hit.x, hit.y, hit.z, hit.nx, hit.ny, hit.nz, tag); A && A.play(tag === 'metal' ? 'hit_metal' : tag === 'wood' ? 'hit_wood' : tag === 'stone' ? 'hit_stone' : 'hit_dirt', { x: hit.x, y: hit.y, z: hit.z, vol: 0.6 }); }
        if (far > l - 1) A && A.play('whiz', { x: hx, y: hy, z: hz, vol: 0.8 }); }
      A && A.play(this.mg || this.kind === 's' ? 'shot_smg_enemy' : 'shot_enemy', { x: mx, y: my, z: mz, vol: 1, pitch: this.mg ? 0.8 : 1 });
      MO.fx.light(mx, my, mz, [1, 0.62, 0.3], 7, 14, 0.07); MO.fx.add.add({ x: mx + dx * 0.25, y: my + dy * 0.25, z: mz + dz * 0.25, life: 0.05, size: 0.45, r: 6, g: 3.4, b: 1.2, a: 1 }); this.flinch = 0.35;
    }
    /* a shot at the man he hunts: the same chance to hit as a shot at you, checked against cover at the moment he fires */
    shootAt(F, d) {
      const A = MO.audio, my = this.y + 1.42 - this.crouch * 0.45, mx = this.x + Math.sin(this.h) * 0.7, mz = this.z + Math.cos(this.h) * 0.7;
      const p = MO.clamp(T.acc.near - d * T.acc.perM, T.acc.min, T.acc.max) * T.accK[wk(this)] * (this.first ? T.first : 1) * (MO.diffK || 1); this.first = false;
      let hx = F.x, hy = F.ay, hz = F.z; const open = MO.phys.los(mx, my, mz, hx, hy, hz) || MO.phys.los(mx, my, mz, hx, (hy += 0.4), hz), good = open && Math.random() < p;
      if (!good) { const a = Math.random() * 6.28, r = open ? 0.5 + Math.random() * 1.4 : 0; hx += Math.cos(a) * r; hy += open ? (Math.random() - 0.3) * 1.1 : 0; hz += Math.sin(a) * r; }
      let dx = hx - mx, dy = hy - my, dz = hz - mz; const l = Math.hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l;
      if (good) { MO.fx.tracer(mx, my, mz, hx, hy, hz, false); F.hit(this, wk(this)); }
      else { const far = MO.phys.ray(mx, my, mz, dx, dy, dz, 120, hit, true) ? hit.t : 120; MO.fx.tracer(mx, my, mz, mx + dx * far, my + dy * far, mz + dz * far, false);
        if (far < 120) { const tag = hit.box ? hit.box.tag : MO.ground.at(hit.x, hit.z).kind; MO.fx.impact(hit.x, hit.y, hit.z, hit.nx, hit.ny, hit.nz, tag); A && A.play(tag === 'metal' ? 'hit_metal' : tag === 'wood' ? 'hit_wood' : tag === 'stone' ? 'hit_stone' : 'hit_dirt', { x: hit.x, y: hit.y, z: hit.z, vol: 0.6 }); } }
      if (F.shotAt) F.shotAt(this);
      A && A.play(this.kind === 's' ? 'shot_smg_enemy' : 'shot_enemy', { x: mx, y: my, z: mz, vol: 1 });
      MO.fx.light(mx, my, mz, [1, 0.62, 0.3], 7, 14, 0.07); MO.fx.add.add({ x: mx + dx * 0.25, y: my + dy * 0.25, z: mz + dz * 0.25, life: 0.05, size: 0.45, r: 6, g: 3.4, b: 1.2, a: 1 }); this.flinch = 0.35;
    }
    pose(dt, sp, d) {
      const b = this.b, g = this.group, PP = MO.player.pos; g.position.set(this.x, this.y, this.z);
      this.sh.visible = Math.abs(this.x - PP.x) < MO.R.Q.figShadow && Math.abs(this.z - PP.z) < MO.R.Q.figShadow;      // he casts a shadow only when near you
      if (!this.alive) { if (!this.rag) this.rag = MO.rag.make(this, this.kill); MO.rag.update(this.rag, this, dt); return; }
      g.rotation.set(0, this.h, 0); dt = MO.clamp(dt || 0.016, 1e-4, 0.1);
      const K = GS[this.kind] || GS.r, L = MO.lerp, sat = MO.sat, TAU = PI * 2;
      // --- gait: own stride phase (advanced from this.ph, so stride length suits the speed), direction from real motion
      if (this._gx === undefined) { this._gx = this.x; this._gz = this.z; this._gph = this.ph; this._gp = Math.random() * TAU; this._vx = 0; this._vz = 1; }
      const mx = this.x - this._gx, mz = this.z - this._gz, dph = this.ph - this._gph; this._gx = this.x; this._gz = this.z; this._gph = this.ph;
      const spd = this.speed, m = sat(spd / 0.6), runK = sat((spd - 1.8) / 1.8), c = this.crouch, dk = this.duck, aim = this.aim, f = this.flinch, st = (1 - c);
      const ch = Math.cos(this.h), sh = Math.sin(this.h), lx = mx * ch - mz * sh, lz = mx * sh + mz * ch, ll = Math.hypot(lx, lz);
      if (ll > 1e-4) { const k = 1 - Math.exp(-dt * 10); this._vx += (lx / ll - this._vx) * k; this._vz += (lz / ll - this._vz) * k; }
      let dx = this._vx, dz = this._vz; const dl = Math.hypot(dx, dz) || 1; dx /= dl; dz /= dl;
      const Lc = 0.85 + 0.3 * spd; if (dph > 0 && dph < 3) this._gp += dph / (this.state === 'combat' ? 2.3 : 3.0) * TAU / Lc;
      const u0 = ((this._gp / TAU) % 1 + 1) % 1, beta = L(0.56, 0.4, runK), stride = beta * Lc * m * st, idle = (1 - m) * (1 - aim) * st;
      const bob = Math.cos(2 * TAU * (u0 - beta / 2)), twist = Math.cos(TAU * u0) * m * st, sway = Math.sin(TAU * (u0 - beta / 2) + PI / 2) * m * (1 - runK) * st;
      // --- pelvis and torso
      const hpP = 0.04 + 0.13 * runK + 0.06 * c - 0.08 * f, hpY = -0.3 * aim * st - 0.18 * aim * c - 0.12 * twist, hpR = -0.05 * idle + 0.03 * sway;
      qE(b.hips.quaternion, hpP, hpY, hpR);
      b.hips.position.set(-0.028 * idle + 0.02 * sway, L(0.97 - 0.03 * m - 0.03 * runK + (0.02 - 0.03 * runK) * m * bob - 0.012 * aim, 0.53, c) - 0.17 * dk, -0.04 * c - 0.05 * dk);
      const spP = 0.03 + 0.06 * runK + 0.07 * c + 0.04 * aim - 0.1 * f + 0.5 * dk, spY = -0.1 * aim + 0.08 * twist, spR = 0.04 * idle - 0.02 * sway;
      const chP = 0.015 * Math.sin(MO.time * 1.7 + this.ph) * (1 - aim) + 0.05 * aim - 0.18 * f + 0.03 * runK + 0.4 * dk, chY = -0.14 * aim + 0.04 * twist, chR = 0.02 * idle;
      qE(b.spine.quaternion, spP, spY, spR); qE(b.chest.quaternion, chP, chY, chR);
      const look = Math.sin(MO.time * 0.6 + this.ph) * 0.35 * idle;
      qE(b.head.quaternion, -(hpP + spP + chP) + 0.06 + 0.27 * aim - 0.08 * runK + 0.05 * f + 0.5 * dk, -(hpY + spY + chY) + look - 0.04 * aim, -(hpR + spR + chR) + 0.2 * aim);
      b.hips.updateMatrix(); b.spine.updateMatrix(); b.chest.updateMatrix();
      const Mh = b.hips.matrix, Mc = _m[0].multiplyMatrices(Mh, b.spine.matrix).multiply(b.chest.matrix), iMc = _m[1].copy(Mc).invert(), iMh = _m[2].copy(Mh).invert();
      const qcI = _q[0].setFromRotationMatrix(Mc).invert(), qhI = _q[1].copy(b.hips.quaternion).invert();
      // --- the weapon: low ready (walking) blending to port arms (running), then to the shoulder when aiming
      const lw = K.low, rn = K.run, lr = K.lowR, rr = K.runR, gp = _v[0], gq = _q[2];
      gp.set(L(lw[0], rn[0], runK) + 0.012 * sway, L(lw[1], rn[1], runK) + 0.015 * m * bob - 0.44 * c - 0.12 * dk + 0.006 * Math.sin(MO.time * 1.7 + this.ph), L(lw[2], rn[2], runK));
      qE(gq, L(lr[1], rr[1], runK) - 0.25 * f, L(lr[0], rr[0], runK) + 0.06 * twist, L(lr[2], rr[2], runK));
      if (aim > 0.001) {
        const B = _v[1].fromArray(K.pocket).applyMatrix4(Mc), aq = qE(_q[3], -this.pitch - 0.2 * f, 0, 0), ap = _v[2].fromArray(K.butt).applyQuaternion(aq);
        ap.subVectors(B, ap); gp.lerp(ap, aim); gq.slerp(aq, aim);
      }
      _m[3].compose(gp, gq, ONE); _m[4].multiplyMatrices(iMc, _m[3]).decompose(b.gun.position, b.gun.quaternion, _v[3]);
      // --- arms: each fist closes on its place on the weapon. The courier has nothing in his hands: his arms hang and swing
      //     against the stride (wider and bent at the elbow when he runs), and when he is pinned down (kneeling) his hands go
      //     up over his head.
      if (this.kind === 'c') for (const s of [-1, 1]) {
        const up = s > 0 ? b.lUp : b.rUp, lo = s > 0 ? b.lFo : b.rFo, ha = s > 0 ? b.lHa : b.rHa, sw = -s * Math.cos(TAU * u0) * (0.15 + 0.1 * runK) * m * st;
        const S = _v[4].set(s * 0.2, 0.19, 0).applyMatrix4(Mc), W = _v[5].set(S.x + s * 0.03, S.y - 0.55 + 0.1 * Math.max(0, sw) + 0.24 * runK, S.z + 0.03 + sw + 0.08 * runK);
        W.lerp(_v[9].set(S.x - s * 0.08, S.y + 0.24, S.z + 0.14), c).applyMatrix4(iMc);
        const pole = _v[6].set(L(s * 0.3, s, c), L(0, -0.3, c), L(-1, 0.4, c)).applyQuaternion(qcI).normalize();
        ik(up, lo, W, ARM[0], ARM[1], pole, -1); qE(ha.quaternion, 0.12 + 0.3 * c, 0, -s * 0.1);
      }
      else for (const s of [-1, 1]) {
        const up = s > 0 ? b.lUp : b.rUp, lo = s > 0 ? b.lFo : b.rFo, ha = s > 0 ? b.lHa : b.rHa, hold = s > 0 ? K.lh : K.rh, he = s > 0 ? K.lhE : K.rhE;
        const qh = _q[4].copy(gq).multiply(qE(_q[5], he[0], he[1], he[2], 'XYZ'));
        const W = _v[4].fromArray(hold).applyQuaternion(gq).add(gp).sub(_v[5].set(-s * HOLE[0], HOLE[1], HOLE[2]).applyQuaternion(qh)).applyMatrix4(iMc);
        const pole = s > 0 ? _v[6].set(L(0.6, 0.25, aim), -1, L(-0.35, 0, aim)) : _v[6].set(L(-0.7, -0.35, aim), -1, L(-0.5, -0.1, aim));
        pole.applyQuaternion(qcI).normalize();
        const qb = ik(up, lo, W, ARM[0], ARM[1], pole, -1);
        ha.quaternion.copy(qb).invert().multiply(qcI).multiply(qh);
      }
      // --- legs: feet planted on the ground while in stance, lifted through the swing; one knee down when crouched
      for (const s of [-1, 1]) {
        const th = s > 0 ? b.lTh : b.rTh, sn = s > 0 ? b.lSh : b.rSh, ft = s > 0 ? b.lFt : b.rFt, u = ((u0 + (s > 0 ? 0 : 0.5)) % 1);
        let off, lift = 0, pitch = 0;
        if (u < beta) { const p = u / beta; off = stride * (0.5 - p); if (p > 0.72) { const k = (p - 0.72) / 0.28; pitch = 0.5 * k * k * m; } }
        else { const q = (u - beta) / (1 - beta), e = q * q * (3 - 2 * q); off = stride * (e - 0.5); lift = Math.sin(PI * q) * (0.08 + 0.14 * runK) * m * st; pitch = (0.5 * (1 - q) * (1 - q) - 0.35 * Math.sin(PI * q) * q) * m; }
        // stance spots: idle (weight on the right leg), aiming (left foot forward, bladed), kneeling (right knee down)
        let fx = L(s * 0.115, s > 0 ? 0.12 : -0.14, aim), fz = L(s > 0 ? 0.06 : -0.03, s > 0 ? 0.13 : -0.13, aim), fy = 0.085, fyaw = L(s * 0.16, s > 0 ? 0.05 : -0.55, aim);
        fx += dx * off * 0.85 + (s > 0 ? 0.01 : -0.01) * m; fz += dz * off; fy += lift + 0.11 * Math.sin(pitch) * (u < beta ? 1 : 0.4);
        if (s > 0) { fx = L(fx, 0.14, c); fz = L(fz, 0.27, c); fyaw = L(fyaw, 0.12, c); }
        else { fx = L(fx, -0.12, c); fy = L(fy, 0.15, c); fz = L(fz, -0.44, c); fyaw = L(fyaw, -0.1, c); pitch = L(pitch, 1.05, c); }
        const A = _v[7].set(fx, fy, fz).applyMatrix4(iMh), pole = _v[8].set(s * 0.12, 0.0, 1).applyQuaternion(qhI);
        const qb = ik(th, sn, A, LEG[0], LEG[1], pole, 1);
        ft.quaternion.copy(qb).invert().multiply(qhI).multiply(qE(_q[6], pitch, fyaw, 0));
      }
    }
    remove() { MO.R.scene.remove(this.group); this.sh.skeleton.dispose(); }      // (the skeleton owns a small texture of its bone matrices on the graphics card: without this, every retry left one behind per soldier)
  }

  EN.spawn = (kind, x, z, o) => { const s = new Soldier(kind, x, z, o); EN.list.push(s); return s; };
  /* figures on the same rig that are not the enemy (the squad): made here, kept out of the list, moved and posed by
     whoever owns them. drive: walk toward tx,tz at sp metres a second (0 stands), turn to face, raise the weapon, kneel. */
  EN.extra = [];      // actors a mission owns (mission 5's courier): taken away with the enemy at every start, retry and quit
  EN.actor = (kind, x, z, temp) => { const s = new Soldier(kind, x, z, {}); if (temp) EN.extra.push(s); return s; };
  EN.drive = (s, dt, tx, tz, sp, face, aim, crouch, pitch) => {
    s.state = sp > 2 ? 'combat' : 'idle'; s.speed = MO.damp(s.speed, sp, 8, dt);
    if (s.speed > 0.05) { const wd = Math.hypot(tx - s.x, tz - s.z) || 1; MO.phys.move(tmp, s.x + (tx - s.x) / wd * s.speed * dt, 0, s.z + (tz - s.z) / wd * s.speed * dt, 0.3, 1.7); s.x = tmp.x; s.z = tmp.z;
      s.ph += s.speed * dt * (sp > 2 ? 2.3 : 3.0); s.y = MO.damp(s.y, MO.phys.floor(s.x, 0, s.z, 0.2), 14, dt); }
    s.h += MO.angDiff(s.h, face) * Math.min(1, dt * (aim ? 9 : 5)); s.aim = MO.damp(s.aim, aim ? 1 : 0, 7, dt); s.crouch = MO.damp(s.crouch, crouch ? 1 : 0, 7, dt); s.duck = 0;
    s.pitch = MO.damp(s.pitch, pitch || 0, 8, dt); s.flinch = Math.max(0, s.flinch - dt * 4); s.pose(dt, sp, 0);
  };
  EN.gaveUp = 0;      // times a soldier stopped trying to walk somewhere (the tests read it: more than a few means a map has a way the path grid believes in and the world does not allow)
  EN.clear = () => { EN.list.forEach((s) => s.remove()); EN.list.length = 0; EN.extra.forEach((s) => s.remove()); EN.extra.length = 0; EN.tokens = 0; EN.queue.length = 0; EN.kills = 0; EN.alerted = false; EN.nadeAt = 0; drops.forEach((d) => { d.mesh.visible = false; d.on = false; }); };
  EN.alive = () => { let n = 0; for (const s of EN.list) if (s.alive) n++; return n; };
  /* a shout: soldiers within r of x,z learn where the player was */
  EN.shout = (x, z, r, px, pz) => { for (const s of EN.list) if (s.alive && s.state !== 'combat' && !(s.focus && s.focus.live) && Math.hypot(s.x - x, s.z - z) < r) { s.seen.x = px; s.seen.z = pz; s.seen.t = MO.time; s.think = 0.3 + Math.random() * 0.9; s.state = 'combat'; s.first = true; s.fireT = T.reactTold[0] + Math.random() * T.reactTold[1]; s.path = null; } EN.alerted = true; };
  MO.on('shot', (x, z) => { for (const s of EN.list) if (s.alive && s.state !== 'combat') { const d = Math.hypot(s.x - x, s.z - z); if (s.focus && s.focus.live && d > 8) continue; if (d < 55) s.alert(x + (Math.random() - 0.5) * 6, z + (Math.random() - 0.5) * 6, d < 22); } });
  /* reinforcements: come in from the gates that are far from the player and out of sight. A wave may name its own
     gates (a counter-attack from one side); otherwise the level's gates are used. */
  EN.wave = (rifles, smgs, gates) => { for (let i = 0; i < rifles; i++) EN.queue.push({ k: 'r', g: gates }); for (let i = 0; i < smgs; i++) EN.queue.push({ k: 's', g: gates }); };
  let spawnT = 0;
  function feed(dt) {
    spawnT -= dt; if (!EN.queue.length || spawnT > 0 || (EN.inCombat || 0) >= 8 || EN.alive() >= 16) return; spawnT = 0.9;
    const P = MO.player, q = EN.queue[0], all = q.g || MO.level.gates, far = (g) => Math.hypot(g.x - P.pos.x, g.z - P.pos.z);
    let gs = all.filter((g) => far(g) > 38).sort((a, c) => far(a) - far(c));
    if (!gs.length && q.g) gs = all.slice().sort((a, c) => far(c) - far(a)).slice(0, 1);      // a wave with its own gates always arrives: by the farthest one
    const g = gs[Math.min(gs.length - 1, (Math.random() * 2) | 0)]; if (!g) return;
    EN.queue.shift(); const w = g.r === undefined ? 3 : g.r * 2, s = EN.spawn(q.k, g.x + (Math.random() - 0.5) * w, g.z + (Math.random() - 0.5) * w, { state: 'combat' }); s.seen.x = P.pos.x; s.seen.z = P.pos.z; s.seen.t = MO.time;      // (a gate in a narrow place, a trench, gives its own spread r)
  }
  function segRay(ox, oy, oz, dx, dy, dz, x, y0, y1, z, r, max) {       // ray against an upright capsule; returns distance or -1
    const wx = ox - x, wz = oz - z, a = dx * dx + dz * dz; let t;
    if (a < 1e-6) { if (wx * wx + wz * wz > r * r) return -1; t = dy > 0 ? (y0 - oy) / dy : (y1 - oy) / dy; return t > 0 && t < max ? t : -1; }
    const bq = wx * dx + wz * dz, c = wx * wx + wz * wz - r * r, disc = bq * bq - a * c; if (disc < 0) return -1; t = (-bq - Math.sqrt(disc)) / a; if (t < 0 || t > max) return -1;
    const y = oy + dy * t; if (y < y0 - r * 0.5 || y > y1 + r * 0.5) return -1; return t;
  }
  const res = { e: null, t: 0, head: false };
  EN.rayHit = (ox, oy, oz, dx, dy, dz, max) => {
    let best = max, be = null, head = false;
    for (const s of EN.list) { if (!s.alive) continue; const ex = s.x - ox, ez = s.z - oz; if (ex * dx + ez * dz < -1) continue;
      const k = 1 - s.crouch * 0.3, hx = s.hx === undefined ? s.x : s.hx, hy = s.hy === undefined ? s.y + 1.66 * k - s.crouch * 0.1 : s.hy, hz = s.hz === undefined ? s.z : s.hz;
      const bx = s.cx === undefined ? s.x : (s.x + s.cx) / 2, bz = s.cz === undefined ? s.z : (s.z + s.cz) / 2;
      let t = segRay(ox, oy, oz, dx, dy, dz, bx, s.y + 0.1, s.ctop || s.y + 1.42 * k, bz, 0.25, best); if (t >= 0) { best = t; be = s; head = false; }
      const cx = hx - ox, cy = hy - oy, cz = hz - oz, tc = cx * dx + cy * dy + cz * dz; if (tc > 0 && tc < best + 0.3) { const px = cx - dx * tc, py = cy - dy * tc, pz = cz - dz * tc, d2 = px * px + py * py + pz * pz; if (d2 < 0.0256) { const th = tc - Math.sqrt(0.0256 - d2); if (th < best + 0.25) { best = Math.min(best, th); be = s; head = true; } } } }
    if (!be) return null; res.e = be; res.t = best; res.head = head; return res;
  };
  // ammunition pouches left by the fallen
  const drops = [];
  EN.drop = (x, z) => { let d = drops.find((q) => !q.on);
    if (!d) { if (drops.length >= 8) return; const b = new MO.Builder(); b.box('canvas', 0.2, 0.12, 0.13, 0, 0.07, 0, { ch: 0.03 }); b.box('leather_dark', 0.21, 0.03, 0.14, 0, 0.1, 0, { ch: 0.006 }); b.box('brass', 0.03, 0.03, 0.02, 0, 0.1, 0.07, { ch: 0.005 });
      const g = new THREE.Group(); b.build(g, { ao: false, dynamic: true }); MO.R.scene.add(g); d = { mesh: g, on: false, x: 0, z: 0 }; drops.push(d); }
    d.on = true; d.x = x + (Math.random() - 0.5); d.z = z + (Math.random() - 0.5); d.mesh.position.set(d.x, 0, d.z); d.mesh.rotation.y = Math.random() * 6; d.mesh.visible = true; };
  EN.update = (dt) => {
    for (const s of EN.list) s.update(dt);
    feed(dt);
    let dead = 0; for (let i = EN.list.length - 1; i >= 0; i--) { const s = EN.list[i]; if (!s.alive && s.deadT > 2) { dead++; if (dead > 7 || s.deadT > 60) { s.remove(); EN.list.splice(i, 1); } } }
    const P = MO.player; for (const d of drops) if (d.on && Math.hypot(d.x - P.pos.x, d.z - P.pos.z) < 1.1 && MO.weapon.needsAmmo()) { d.on = false; d.mesh.visible = false; MO.weapon.addAmmo(); MO.audio && MO.audio.play('mag_in', { vol: 0.5, pitch: 1.3 }); if (MO.weapon.nades < 3 && Math.random() < 0.35) { MO.weapon.nades++; MO.emit('msg', MO.T('Ammunition, +1 grenade')); } else MO.emit('msg', MO.T('Ammunition')); }
    let c = 0, y = 0; for (const s of EN.list) if (s.alive) { if (s.state === 'combat') y++; else if (s.hunting) c++; } EN.inCombat = c + y; EN.onYou = y;      // (inCombat: a man hunting someone else is in the fight too; onYou: only the men fighting you, for the HUD)
  };
})();
