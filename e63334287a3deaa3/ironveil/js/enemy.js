/* WWII: Frontline: enemy soldiers. The figure is a rig declared in code: named bones, rigid pieces of geometry each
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
   are, he may throw a grenade there: one in the air at a time for the whole force, most carry one.
   The squad (squad.js) can be shot too, once the fight is on (a man who has not noticed you takes no notice of them, so
   they never give you away). A few times a second a fighting soldier finds his `mark`: the nearest of ours he can see.
   He fires at the mark and not at you when he cannot see you, when the mark is much nearer than you, or when he is one
   of the share who pick the squad for the next few seconds (`mate` in the numbers below). Those rounds go through
   shootAt(), the same cover-checked shot a hunter fires, and need no token: they are not aimed at you. */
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
    mate: { range: 45, share: 0.4, near: 0.5, again: [3, 3] },      // the squad (squad.js) as targets in a fight: how far he sees one of ours (metres); the share of his men who pick one of ours over you while both are in sight; one of ours nearer than this share of your distance is shot at first; seconds before he chooses again (at least, plus up to)
    hunt: { notice: 20, range: 75, react: [0.6, 0.6] },     // a soldier sent after someone else (a `focus`, such as mission 5's courier): he notices you only this close (metres), sees his man this far, and takes this long (at least, plus up to) before his first shot each time he sees him again
    fall: { push: 12, base: 6, perDmg: 0.19, melee: 15, blast: [2.5, 5.5] },      // how hard the killing hit shoves the body (js/ragdoll.js, which reads 6 as a light round and 22 as a rifle round): a hit that says nothing more; a bullet: base + its damage * perDmg; a rifle butt; a blast: at its edge, plus up to this much more at its middle (metres a second)
    flinch: { k: 1, aim: 0.4, wild: 0.45, acc: 0.35, step: 0.6 },      // a hit that does not kill: how hard it moves him (1 as tuned), his aim knocked down to this (0 to 1, 0.8 to fire), for this many seconds his rounds go wild, at this much of his chance to hit; how fast it shoves him a step (metres a second, for a Thompson round)
    limp: { at: 20, speed: 0.6, clutch: 0.45 },             // leg wounds (health they took) that set him limping; how much of his speed he keeps; the share of the time he walks with a hand on the wound
    down: { at: 45, acc: 0.7, again: 1.4, turn: 1.6 }       // leg wounds that put him on the ground (he sits up and fights on): his chance to hit and the time between his shots against standing, how fast he turns (radians a second)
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
     pocket the shoulder pocket the butt sits in when aiming, in the chest bone's frame (out at the front of his plate carrier);
     blade how far the hips, the waist
     and the chest turn to his right when aiming, so the support shoulder comes forward (radians); elb which way each elbow
     (left, right) points when aiming, in his own frame. Until December 2026 the rifle's support hand held it 0.3 m ahead of the
     grip with the trunk turned only 30 degrees: out of reach, so both arms were locked straight and the rifle was held out at
     arm's length; now the support hand is on the fore-end, the trunk turns about 53 degrees, the support elbow is under the
     weapon and the firing elbow out to the side */
  const GS = {
    r: { rh: [0, -0.014, -0.035], rhE: [-0.8, 0, 0.15], lh: [0, 0.002, 0.19], lhE: [0, 0, -1.75], butt: [0, -0.04, -0.315],
      low: [-0.12, 1.1, 0.15], lowR: [0.62, 0.42, 0.3], run: [-0.1, 1.17, 0.17], runR: [0.85, -0.45, 0.35], pocket: [-0.1, 0.165, 0.11], blade: [0.45, 0.18, 0.3], elb: [[0.1, -1, 0.15], [-1, -0.3, -0.35]] },
    s: { rh: [0, -0.055, -0.012], rhE: [-1.2, 0, 0.1], lh: [0, -0.03, 0.115], lhE: [0, 0, -1.75], butt: [0, -0.02, -0.34],
      low: [-0.11, 1.07, 0.19], lowR: [0.45, 0.5, 0.25], run: [-0.1, 1.15, 0.2], runR: [0.7, -0.35, 0.3], pocket: [-0.1, 0.17, 0.11], blade: [0.4, 0.15, 0.25], elb: [[0.1, -1, 0.15], [-1, -0.35, -0.3]] } };
  EN.GS = GS;      // (read by the tests and for tuning)
  const HOLE = [0.026, -0.072, 0];          // where a fist's grip is, from the wrist (x mirrored per side)
  let matsMade = false;
  function makeMats() {                     // a darker, greyer skin than the presets, so faces don't glow under warm lamps; and the soldiers' kit (gear.js)
    if (!matsMade) { matsMade = true;
      const t = MO.bake('skin'), m = new THREE.MeshStandardMaterial({ map: t.map, normalMap: t.normal, aoMap: t.orm, roughnessMap: t.orm, metalnessMap: t.orm,
        color: MO.lin(0x8c776a), roughness: 1, metalness: 1, vertexColors: true });
      MO.patchStd(m, { wet: 0.25 }); MO.addMat('mo_skin_night', m, {}); }
    MO.gear.mats();                         // (the kit's materials for the season: gear.js makes each set once)
  }
  const rigs = {}, shadowGeo = {}, shadowMat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), ONE3 = [1, 1, 1];
  /* kind: 'r' rifleman, 's' sergeant, 'f' one of ours (squad.js), 'c' a civilian (mission 5's courier); ki: which of the kind's
     loadouts he wears (gear.js). One geometry per kind, loadout, season and quality, shared by every figure that wears it; returns
     its key in rigs and shadowGeo. On Low the bevelled boxes take the plainer bevel (geo.js), the kit's round parts have fewer sides
     and its smallest details (rows of webbing, cords, laces) are left out. */
  function rig(kind, ki) {
    const lo = MO.R.Q.name === 'low', key = kind + (ki || 0) + MO.gear.tag() + (lo ? 'L' : '');      // (tag: 'w' in winter, gear.js)
    if (rigs[key]) return key;
    makeMats();
    const lb = MO.lightBoxes; MO.lightBoxes = lo;
    try { buildRig(kind, ki || 0, lo, key); } finally { MO.lightBoxes = lb; }
    return key;
  }
  function buildRig(kind, ki, lo, key) {
    // kind 'c' is a civilian (mission 5's courier): a long belted overcoat, a beret, ankle boots, a leather satchel on a strap
    // across the chest, nothing in his hands and none of the soldier's kit. (His coat is the khaki wool darkened to brown: see
    // "tint" at the end; his trousers a dark grey under it.) Everyone else is a soldier (ours, kind 'f', too: squad.js): a combat
    // shirt and trousers in camouflage, gloves and boots, and gear.js dresses him in his loadout (vest, belt, pouches, pads, helmet,
    // mask), in the enemy's greys or our tan and olive. On a winter mission (gear.js) the loadout is its winter version: snow
    // overwhites or an olive smock, mittens or leather gloves with knit cuffs, canvas leggings for ours, snow caked on the legs.
    const C = kind === 'c', K = C ? null : MO.gear.kit(kind, ki), b = new MO.Builder(), on = (n) => { b.bone = BI[n]; }, WK = !C && !!K.winter;
    const U = C ? 'wool_khaki' : MO.gear.uniform(K), SK = 'mo_skin_night', LD = 'leather_dark', NY = WK ? 'kit_nylon_w' : 'kit_nylon', HD = WK ? 'kit_hard_w' : 'kit_hard', ST = 'steel_dark';
    const BT = C ? LD : HD, BC = C ? 1.15 : MO.gear.col(HD, K.boot), UP = new THREE.Vector3(0, 1, 0);
    const TR = C ? [0.72, 0.8, 0.92] : [0.93, 0.93, 0.91];      // trousers: the civilian's dark grey under his coat; a soldier's a shade darker than his shirt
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
       over it. Each ring is { p: [[x, y, z], ...], w, sh, tint }: w is how much of it follows `bone` (the rest follows `bone2`), which
       is what lets an elbow, a knee or an ankle bend as cloth and leather instead of as two tubes meeting; sh darkens it (a number,
       or one per point): the shade in a fold, on the inside of a limb, on a sole; tint ([r, g, b]) colours it: mud on the legs.
       Skins are made at their finished size: the build pass at the end leaves them (and anything marked with raw()) alone. caps
       closes both ends. */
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
        const sh = r.sh === undefined ? 1 : (r.sh.length ? r.sh[cap ? 0 : v % n] : r.sh), tn = r.tint || ONE3;
        P[j * 3] = x; P[j * 3 + 1] = y; P[j * 3 + 2] = z; N[j * 3] = nx; N[j * 3 + 1] = ny; N[j * 3 + 2] = nz;
        if (ay >= ax && ay >= az) { UV[j * 2] = x; UV[j * 2 + 1] = z; } else if (ax >= az) { UV[j * 2] = z; UV[j * 2 + 1] = y; } else { UV[j * 2] = x; UV[j * 2 + 1] = y; }       // the same projection in metres as every other part
        C[j * 3] = cr * sh * tn[0]; C[j * 3 + 1] = cg * sh * tn[1]; C[j * 3 + 2] = cb * sh * tn[2]; W[j] = r.w === undefined ? 1 : r.w; }
      (b.b[mat] = b.b[mat] || []).push({ P: P, N: N, U: UV, C: C, bone: BI[bone], bone2: BI[bone2 || bone], W: W, raw: true });
    };
    /* a ring of n points round a limb that hangs straight down at x0: half-widths rx (across) and rz (front to back), its centre
       moved by cx, cz; sh may be a function of the angle round the limb (0 is the front, a quarter turn the figure's left) */
    const hoop = (x0, y, rx, rz, cx, cz, n, w, sh) => { const p = [], q = []; for (let k = 0; k < n; k++) { const a = k / n * 2 * PI; p.push([x0 + cx + Math.sin(a) * rx, y, cz + Math.cos(a) * rz]); q.push(typeof sh === 'function' ? sh(a) : sh === undefined ? 1 : sh); } return { p: p, w: w, sh: q }; };
    const raw = (mat) => { const L = b.b[mat]; L[L.length - 1].raw = true; }, sat = MO.sat;
    // mud and dust on a soldier's lower legs and boots: more the nearer the ground (in winter the cloth there is wet and grey
    // instead: the snow caked on it is gear.js's frost)
    const mud = (r) => { const k = C ? 0 : sat((0.52 - r.p[0][1]) / 0.3) * 0.6; if (k > 0) r.tint = WK ? [1 - 0.32 * k, 1 - 0.31 * k, 1 - 0.27 * k] : [1 - 0.12 * k, 1 - 0.2 * k, 1 - 0.34 * k]; return r; };
    /* the face (skull, jaw, brow, nose, ears, dark eye sockets, cropped hair): the civilian's, and a soldier's under a scarf, there in
       camouflage paint (pc, a colour); under a balaclava or a mask gear.js builds the whole head */
    const face = (pc, mouth) => { const k = (v) => (pc.length ? [pc[0] * v, pc[1] * v, pc[2] * v] : v);
      on('head');
      b.cyl(SK, 0.049, 0.056, 0.13, 0, 1.565, 0.004, { seg: 8, open: true, col: k(0.85) });
      sph(SK, 0.097, 0, 1.676, -0.004, 0.93, 1.08, 1.05, k(1), 12, 8);
      sph(SK, 0.066, 0, 1.613, 0.03, 0.98, 0.86, 1.04, k(0.95), 10, 6);
      sph(SK, 0.064, 0, 1.694, 0.072, 1, 0.3, 0.42, k(0.9), 10, 5);
      box(SK, 0.022, 0.044, 0.03, 0, 1.652, 0.095, { rx: -0.32, col: k(0.95) });
      for (const s of [-1, 1]) { sph(SK, 0.015, s * 0.033, 1.672, 0.086, 1.3, 0.6, 0.5, k(0.36), 6, 4); sph(SK, 0.03, s * 0.094, 1.66, -0.01, 0.4, 1, 0.7, k(0.8), 6, 4); }      // eye sockets in shadow, not black beads; ears
      box(SK, 0.094, 0.012, 0.018, 0, 1.686, 0.09, { col: k(0.7) });                                                    // brow
      if (mouth) box(SK, 0.036, 0.006, 0.01, 0, 1.607, 0.093, { col: k(0.35) });
      sph(SK, 0.03, 0, 1.586, 0.064, 0.95, 0.62, 0.8, k(0.92), 8, 5);                                                    // chin
      for (const s of [-1, 1]) sph(SK, 0.03, s * 0.047, 1.636, 0.056, 0.75, 1.05, 0.7, k(0.93), 6, 5);                    // cheeks
      sph(SK, 0.07, 0, 1.64, -0.066, 1.05, 0.55, 0.55, 0.22, 8, 5); };                                                    // cropped hair at the nape

    if (C) {
      // --- pelvis, the coat's skirt
      on('hips');
      sph(U, 0.15, 0, 0.885, 0, 1.08, 0.8, 0.8, TR, 10, 6); sph(U, 0.12, 0, 0.9, -0.05, 1.25, 0.8, 0.7, TR, 8, 5);      // pelvis and seat
      lat(U, [[0.25, 0.6], [0.236, 0.68], [0.218, 0.78], [0.196, 0.88], [0.178, 0.96], [0.168, 1.02], [0.165, 1.05]], 14, 0, 0, 0, 1, 0.76);      // the coat's skirt, to above the knee
      for (const y of [0.86, 0.97]) box('paint_grey', 0.016, 0.016, 0.01, 0.022, y, 0.006 + (y < 0.9 ? 0.152 : 0.137), { col: 0.6 });
      for (const s of [-1, 1]) box(U, 0.105, 0.04, 0.014, s * 0.085, 0.925, 0.135, { rx: -0.12, col: 0.85 });     // lower pocket flaps
      // --- waist and belt, the satchel at the back of his left hip on its strap over the right shoulder
      on('spine');
      lat(U, [[0.166, 0.98], [0.168, 1.06], [0.178, 1.15], [0.19, 1.25]], 14, 0, 0, 0, 1, 0.68);
      ell(LD, 0.176, 0.176, 0.05, 0, 1.03, 0, 0.72, 1, 14); box('paint_grey', 0.055, 0.042, 0.012, 0, 1.03, 0.131, { col: 0.8 });
      on('hips'); b.box(LD, 0.07, 0.23, 0.29, 0.17, 0.91, -0.1, { ch: 0.02, ry: -0.75, col: [2.6, 1.8, 1.1] }); box(LD, 0.076, 0.09, 0.296, 0.172, 0.985, -0.1, { ry: -0.75, col: [2.1, 1.45, 0.9] });
      on('chest'); for (const P of [[[-0.11, 1.522, 0.02], [-0.1, 1.44, 0.112], [0.04, 1.25, 0.136], [0.15, 1.06, 0.1]], [[-0.11, 1.522, 0.02], [-0.088, 1.44, -0.112], [0.03, 1.25, -0.132], [0.13, 1.06, -0.13]]]) for (let i = 0; i < P.length - 1; i++) strap(P[i], P[i + 1], 0.03);
      // --- chest, shoulders, collar, lapels, buttons
      lat(U, [[0.188, 1.19], [0.2, 1.3], [0.203, 1.38], [0.19, 1.45], [0.155, 1.5], [0.095, 1.535], [0.06, 1.545]], 14, 0, 0, 0, 1, 0.62);
      sph(U, 1, 0, 1.452, -0.008, 0.218, 0.066, 0.092, 1, 12, 6);                                                    // the yoke: muscle and padding from the neck out to each shoulder
      b.cyl(U, 0.063, 0.074, 0.065, 0, 1.55, 0.004, { seg: 10, col: 0.7 });
      for (const s of [-1, 1]) box(U, 0.05, 0.16, 0.012, s * 0.06, 1.455, 0.118, { rz: s * 0.5, rx: -0.3, col: 0.7 });      // the coat's lapels
      for (let i = 0; i < 4; i++) box('paint_grey', 0.014, 0.014, 0.01, 0, 1.18 + i * 0.075, 0.126 - Math.max(0, i - 2) * 0.006, { col: 0.9 });
      // --- head, and a beret: a band round the head and a soft flat crown pulled down to one side
      face(1, true);
      b.add(new THREE.CylinderGeometry(0.093, 0.097, 0.034, 14, 1, true), U, MO.xf(0, 1.724, -0.006, 0, 0, 0, 0.95, 1, 1.07), 0.2);
      b.add(new THREE.SphereGeometry(0.13, 14, 7), U, MO.xf(0.012, 1.756, -0.014, -0.1, 0, 0.18, 1, 0.33, 1.02), 0.24);
      b.cyl(U, 0.005, 0.004, 0.018, 0.026, 1.801, -0.018, { seg: 5, col: 0.2 });
    } else {
      // --- a soldier: pelvis and seat, the shirt tucked in under the belt, the torso, the yoke, a standing collar; the vest goes over it
      on('hips');
      sph(U, 0.15, 0, 0.885, 0, 1.08, 0.8, 0.8, TR, 10, 6); sph(U, 0.12, 0, 0.9, -0.05, 1.25, 0.8, 0.7, TR, 8, 5);
      on('spine');
      lat(U, [[0.166, 0.96], [0.168, 1.06], [0.178, 1.15], [0.19, 1.25]], 14, 0, 0, 0, 1, 0.68);
      on('chest');
      lat(U, [[0.188, 1.19], [0.2, 1.3], [0.203, 1.38], [0.19, 1.45], [0.155, 1.5], [0.095, 1.535], [0.06, 1.545]], 14, 0, 0, 0, 1, 0.62);
      sph(U, 1, 0, 1.452, -0.008, 0.218, 0.066, 0.092, 1, 12, 6);
      b.cyl(U, 0.066, 0.077, 0.07, 0, 1.55, 0.004, { seg: 10, col: 0.72 });
      if (K.face === 'scarf') face(K.paint ? [0.58, 0.63, 0.5] : 1, false);
    }
    // --- arms: the sleeve is one skin from the cap of the shoulder (a half ball about the joint, so it looks the same however
    //     the arm is raised) to the cuff, shared between upper arm and forearm round the elbow; a ball inside the elbow keeps
    //     its point when the arm folds. Then the fist with a thumb: bare for the civilian, gloved for a soldier, with a hard
    //     plate over the knuckles.
    for (const s of [1, -1]) { const n = s > 0 ? 'l' : 'r', S = J[n + 'Up'], E = J[n + 'Fo'], W = J[n + 'Ha'], x = S[0];
      const R = (y, rx, rz, cx, cz, w, sh) => hoop(x, y, rx, rz, s * cx, cz, 8, w, (a) => sh * (1 - 0.24 * sat(-s * Math.sin(a)) * sat((y - 1.0) / 0.15)));      // the side against the body sits in its shade
      skin(U, [R(1.527, 0.024, 0.026, -0.004, 0, 1, 0.85), R(1.506, 0.058, 0.063, -0.002, 0, 1, 0.96), R(1.476, 0.076, 0.082, 0, 0, 1, 1.04), R(1.45, 0.08, 0.086, 0, 0, 1, 1.02), R(1.4, 0.079, 0.086, 0.001, 0, 1, 1), R(1.33, 0.073, 0.081, 0.001, 0.002, 1, 1), R(1.26, 0.067, 0.074, 0, 0, 1, 1),
        R(1.2, 0.064, 0.07, 0, -0.002, 0.9, 0.95), R(E[1], 0.065, 0.072, 0, -0.006, 0.5, 0.86), R(1.1, 0.061, 0.066, 0, -0.002, 0.1, 0.95), R(1.02, 0.057, 0.061, 0, 0.002, 0, 1), R(0.955, 0.051, 0.055, 0, 0.002, 0, 1),
        R(0.93, 0.0545, 0.0585, 0, 0.002, 0, 0.8), R(0.905, 0.0535, 0.0575, 0, 0.002, 0, 0.8), R(0.9, 0.044, 0.048, 0, 0.002, 0, 0.35)], n + 'Up', n + 'Fo');
      on(n + 'Fo'); sph(U, 0.057, E[0], E[1], E[2] - 0.004, 1, 1, 1.06, 0.9, 8, 5); raw(U);
      on(n + 'Ha');
      if (C) { const hb = (w, h, d, x, y, z, o) => box(SK, w, h, d, W[0] + x, W[1] + y, W[2] + z, o);
        b.cyl(SK, 0.036, 0.038, 0.035, W[0], W[1] + 0.012, W[2], { seg: 6, open: true, col: 0.8 });      // (hands a shade darker than the face: weathered, and never the brightest thing on him)
        hb(0.032, 0.086, 0.08, 0, -0.045, 0, { ch: 0.012, col: 0.8 }); hb(0.06, 0.03, 0.078, -s * 0.022, -0.1, 0, { ch: 0.011, col: 0.72 }); hb(0.024, 0.056, 0.074, -s * 0.046, -0.078, 0, { col: 0.68 });
        hb(0.02, 0.052, 0.022, -s * 0.02, -0.048, 0.043, { rz: s * 0.45, col: 0.78 }); sph(SK, 0.03, W[0] + s * 0.008, W[1] - 0.052, W[2], 0.62, 1.5, 1.35, 0.8, 6, 4); }      // the back of the hand, rounded over the knuckles
      else if (WK) {      // winter: a long knit gauntlet over the cuff of the sleeve (on the forearm, its wrist end on the hand, so it bends
        //                 there), its top rolled; and wool mittens (the fingers in one bag, the thumb apart) or leather gloves
        const GM = K.mitt ? NY : HD, gw = MO.gear.col(GM, K.glove), g = (v) => [gw[0] * v, gw[1] * v, gw[2] * v], cf = MO.gear.col(NY, K.cuff || K.glove), k = K.mitt ? 1.1 : 1;
        const hb = (m, w, h, d, x, y, z, o) => box(m, w, h, d, W[0] + x, W[1] + y, W[2] + z, o);
        on(n + 'Fo'); b.cyl(NY, 0.066, 0.061, 0.11, W[0], W[1] + 0.045, W[2], { seg: 8, open: true, col: cf }); Object.assign(b.b[NY][b.b[NY].length - 1], { bl: [n + 'Ha', W[1] + 0.012, W[1] + 0.06], ns: true });
        b.cyl(NY, 0.071, 0.07, 0.024, W[0], W[1] + 0.1, W[2], { seg: 8, open: true, col: [cf[0] * 0.82, cf[1] * 0.82, cf[2] * 0.82] }); on(n + 'Ha');
        hb(GM, 0.034 * k, 0.088, 0.082 * k, 0, -0.045, 0, { ch: 0.014, col: g(0.95) });
        if (K.mitt) hb(GM, 0.072, 0.066, 0.088, -s * 0.03, -0.094, 0, { ch: 0.022, col: g(0.88) });
        else { hb(GM, 0.06, 0.03, 0.078, -s * 0.022, -0.1, 0, { ch: 0.011, col: g(0.85) }); hb(GM, 0.024, 0.056, 0.074, -s * 0.046, -0.078, 0, { col: g(0.8) }); }
        hb(GM, 0.022 * k, 0.054, 0.024 * k, -s * 0.02, -0.048, 0.045, { rz: s * 0.45, ch: K.mitt ? 0.008 : 0, col: g(0.9) }); sph(GM, 0.032, W[0] + s * 0.008, W[1] - 0.052, W[2], 0.64, 1.5, 1.4, g(0.95), 6, 4); }
      else { const gl = MO.gear.col(NY, K.side === 'f' ? 0x4f4636 : 0x222321), g = (v) => [gl[0] * v, gl[1] * v, gl[2] * v], hb = (m, w, h, d, x, y, z, o) => box(m, w, h, d, W[0] + x, W[1] + y, W[2] + z, o);
        b.cyl(NY, 0.041, 0.044, 0.05, W[0], W[1] + 0.006, W[2], { seg: 8, open: true, col: g(0.8) });      // the glove's cuff over the sleeve
        hb(NY, 0.032, 0.086, 0.08, 0, -0.045, 0, { ch: 0.012, col: g(0.95) }); hb(NY, 0.06, 0.03, 0.078, -s * 0.022, -0.1, 0, { ch: 0.011, col: g(0.85) }); hb(NY, 0.024, 0.056, 0.074, -s * 0.046, -0.078, 0, { col: g(0.8) });
        hb(NY, 0.02, 0.052, 0.022, -s * 0.02, -0.048, 0.043, { rz: s * 0.45, col: g(0.9) }); sph(NY, 0.03, W[0] + s * 0.008, W[1] - 0.052, W[2], 0.62, 1.5, 1.35, g(0.95), 6, 4);
        hb(HD, 0.012, 0.03, 0.07, s * 0.027, -0.08, 0, { ch: 0.004, col: MO.gear.col(HD, K.hard, 0.85) }); } }
    // --- legs: the trousers are one skin from the hip (a half ball about the joint) to where they go into the boot, shared
    //     between thigh and shin round the knee, fuller at the thigh and bagged at the knee, bloused over the boot top; the boot is
    //     another, shared between shin and foot round the ankle, creased there; the foot is a last with a heel, an arch and a rounded
    //     toe, its sole dark. A soldier's boots are laced combat boots, and mud and dust climb his trousers from the ground.
    const LAST = [[0, 1], [0.6, 0.9], [0.95, 0.58], [1, 0.2], [0.88, 0], [0, 0], [-0.88, 0], [-1, 0.2], [-0.95, 0.58], [-0.6, 0.9]], SOLE = [1, 1, 0.95, 0.6, 0.4, 0.35, 0.4, 0.6, 0.95, 1];
    for (const s of [1, -1]) { const n = s > 0 ? 'l' : 'r', K1 = J[n + 'Sh'], x = J[n + 'Th'][0];
      const R = (y, rx, rz, cx, cz, w, sh) => mud(hoop(x, y, rx, rz, s * cx, cz, 10, w, (a) => sh * (1 - 0.32 * sat(-s * Math.sin(a)) * sat((y - 0.42) / 0.3))));      // the inside of the thigh is in shade
      // (the top is inside the shirt or the coat: kept within it; each leg ends in a hem that hangs over the boot top and turns back up inside)
      skin(U, [R(1.026, 0.04, 0.046, -0.012, 0, 1, 0.5), R(0.99, 0.07, 0.085, -0.012, 0, 1, 0.5), R(0.92, 0.09, 0.118, -0.008, 0.002, 1, 0.55), R(0.84, 0.098, 0.121, -0.003, 0.005, 1, 0.7), R(0.775, 0.106, 0.12, 0.002, 0.008, 1, 0.92), R(0.72, 0.106, 0.117, 0.003, 0.01, 1, 1), R(0.63, 0.098, 0.107, 0.002, 0.01, 1, 1),
        R(0.555, 0.092, 0.1, 0.001, 0.01, 0.9, 0.96), R(K1[1], 0.091, 0.101, 0, 0.014, 0.5, 0.87), R(0.44, 0.088, 0.096, 0, 0.004, 0.1, 0.97), R(0.38, 0.085, 0.093, 0, -0.004, 0, 1), R(0.336, 0.09, 0.098, 0, -0.005, 0, 1.03), R(0.3, 0.086, 0.094, 0, -0.004, 0, 0.82),
        R(0.3015, 0.083, 0.091, 0, -0.004, 0, 0.45), R(0.318, 0.082, 0.09, 0, -0.004, 0, 0.4), R(0.321, 0.055, 0.06, 0, -0.004, 0, 0.35)], n + 'Th', n + 'Sh', TR);
      on(n + 'Sh'); sph(U, 0.08, x, K1[1], 0.008, 1, 1, 1.08, TR, 8, 5); raw(U);
      const Q = (y, rx, rz, cz, w, sh) => mud(hoop(x, y, rx, rz, 0, cz, 10, w, sh));
      skin(BT, [Q(0.297, 0.058, 0.064, -0.004, 1, 0.3), Q(0.303, 0.071, 0.079, -0.004, 1, 0.9), Q(0.27, 0.072, 0.081, -0.006, 1, 1)]
        .concat([Q(0.2, 0.066, 0.075, -0.004, 1, 0.95), Q(0.168, 0.067, 0.076, -0.002, 1, 1.05), Q(0.148, 0.062, 0.072, 0, 1, 0.78), Q(0.128, 0.065, 0.076, 0.002, 0.8, 1), Q(0.103, 0.06, 0.074, 0.004, 0.5, 0.82), Q(0.078, 0.058, 0.076, 0.006, 0.2, 0.9), Q(0.05, 0.054, 0.074, 0.008, 0, 0.8)]), n + 'Sh', n + 'Ft', BC);
      skin(BT, [[-0.092, 0.032, 0.075, 0.028], [-0.078, 0.048, 0.105, 0], [-0.04, 0.055, 0.128, 0], [0.005, 0.057, 0.128, 0.004], [0.045, 0.057, 0.104, 0.008], [0.09, 0.058, 0.08, 0], [0.14, 0.055, 0.064, 0], [0.178, 0.045, 0.054, 0.004], [0.197, 0.026, 0.042, 0.014]]      // heel to toe: [z, half-width, top, bottom]
        .map((f) => mud({ p: LAST.map((q) => [x + q[0] * f[1], f[3] + q[1] * (f[2] - f[3]), f[0]]), sh: SOLE })), n + 'Ft', n + 'Ft', BC, true);
      if (!C && !lo && !K.legging) { on(n + 'Sh'); for (let k = 0; k < 4; k++) box(HD, 0.034, 0.005, 0.006, x, 0.208 + k * 0.022, 0.074 + k * 0.0015, { col: MO.gear.col(HD, K.boot, 0.5) }); }      // laces
      if (!C && K.legging) { on(n + 'Sh');      // winter, ours: canvas leggings from under the knee over the boot top (the snow cakes on them), hooks up the outside
        const Gq = (y, rx, rz, cz, w, sh) => hoop(x, y, rx, rz, 0, cz, lo ? 8 : 10, w, (a) => sh * (1 - 0.22 * sat(-s * Math.sin(a))));
        skin(NY, [Gq(0.452, 0.084, 0.091, 0.004, 1, 0.55), Gq(0.445, 0.095, 0.103, 0.004, 1, 0.9), Gq(0.39, 0.093, 0.101, 0, 1, 1), Gq(0.335, 0.097, 0.105, -0.004, 1, 1.02), Gq(0.29, 0.094, 0.102, -0.004, 1, 0.96),
          Gq(0.24, 0.082, 0.09, -0.004, 1, 1), Gq(0.18, 0.076, 0.086, -0.002, 1, 0.97), Gq(0.138, 0.074, 0.086, 0.002, 0.85, 0.9), Gq(0.128, 0.066, 0.078, 0.002, 0.8, 0.5)], n + 'Sh', n + 'Ft', MO.gear.col(NY, K.legging)); b.b[NY][b.b[NY].length - 1].ns = true;
        if (!lo) for (const [y, r] of [[0.2, 0.079], [0.27, 0.089], [0.34, 0.097], [0.41, 0.094]]) box(HD, 0.008, 0.012, 0.016, x + s * (r + 0.004), y, -0.004, { col: MO.gear.col(HD, 0x2a2622) }); } }
    // --- weapon, built around its grip (the gun bone's origin). Its grips are dark bakelite and its sling webbing (the kit's
    //     hard and nylon materials, so the figure needs no leather of its own)
    on('gun'); const g = J.gun, gb = (mat, w, h, d, x, y, z, o) => box(mat, w, h, d, g[0] + x, g[1] + y, g[2] + z, o);
    const gc = (mat, r1, r2, h, x, y, z, n, col) => b.cyl(mat, r1, r2, h, g[0] + x, g[1] + y, g[2] + z, { rx: PI / 2, seg: n || 8, col: col });
    if (kind === 's') {      // submachine gun: receiver tube, barrel, long straight magazine, pistol grip, folding steel stock
      const bk = MO.gear.col(HD, 0x2a2420);
      gc(ST, 0.019, 0.019, 0.34, 0, 0.035, 0.08, 10); gc(ST, 0.0095, 0.0095, 0.16, 0, 0.035, 0.32, 8); gc(ST, 0.014, 0.014, 0.02, 0, 0.035, 0.4, 8);
      gb(HD, 0.03, 0.03, 0.27, 0, 0.004, 0.07, { col: bk }); gb(HD, 0.03, 0.095, 0.036, 0, -0.04, -0.012, { rx: 0.3, col: bk });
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
      gb(NY, 0.008, 0.024, 0.6, 0.024, -0.035, 0.08, { rx: 0.06, col: MO.gear.col(NY, 0x2c2d29) });           // sling along the left side
      if (WK && K.side === 'e') for (const [z, y, l, w, h] of [[0.29, 0.018, 0.05, 0.026, 0.044], [0.5, 0.018, 0.07, 0.026, 0.044], [-0.2, -0.024, 0.08, 0.025, 0.053]])      // winter: white tape wound round the fore-end and the butt
        b.add(new THREE.CylinderGeometry(1, 1, l, 8, 1, true), NY, MO.xf(g[0], g[1] + y, g[2] + z, PI / 2, 0, 0, w, 1, h), MO.gear.col(NY, 0xa9aaa3));
    }
    if (!C) MO.gear.dress({ b: b, J: J, lo: lo, on: on, kind: kind, BI: BI }, K);
    // --- build. The rigid parts are widened about the line of their own bone: the trunk about the spine (deeper front to back,
    //     a little narrower at the ribs so the arms stand off it), the hands about the arm, the neck thicker. Done here, on the
    //     finished parts, so pockets, straps and kit stay on the surface they were placed on. Skins are already full size, and so is
    //     what gear.js marks raw (the head and its kit, built at their finished size). A bevelled box's plain stand-in for the
    //     shadow (S) is widened with it.
    const AX = { lHa: J.lUp[0], rHa: J.rUp[0] }, KX = { hips: 1.05, spine: 1.0, chest: 0.95, lHa: 1.12, rHa: 1.12 }, KZ = { hips: 1.17, spine: 1.18, chest: 1.2 };
    for (const mat in b.b) for (const q of b.b[mat]) { const nm = NAMES[q.bone]; if (nm === 'gun' || q.raw) continue; const ax = AX[nm] || 0, trunk = nm === 'chest' || nm === 'spine';
      for (let i = 0; i < q.P.length; i += 3) { let fx = KX[nm] || 1, fz = KZ[nm] || fx; if (nm === 'head') { if (q.P[i + 1] > 1.615) continue; fx = fz = 1.17; }
        q.P[i] = ax + (q.P[i] - ax) * fx; q.P[i + 2] *= fz;
        const nx = q.N[i] / fx, nz = q.N[i + 2] / fz, l = Math.hypot(nx, q.N[i + 1], nz) || 1; q.N[i] = nx / l; q.N[i + 1] /= l; q.N[i + 2] = nz / l;
        if (trunk) { const k = 1 - 0.3 * sat((Math.abs(q.P[i]) - 0.12) / 0.06) * sat((1.47 - q.P[i + 1]) / 0.07) * sat((q.P[i + 1] - 1.0) / 0.1); q.C[i] *= k; q.C[i + 1] *= k; q.C[i + 2] *= k; } }      // the flanks, under the arms, sit in shade
      if (q.S) for (let i = 0; i < q.S.length; i += 3) { let fx = KX[nm] || 1, fz = KZ[nm] || fx; if (nm === 'head') { if (q.S[i + 1] > 1.615) continue; fx = fz = 1.17; } q.S[i] = ax + (q.S[i] - ax) * fx; q.S[i + 2] *= fz; } }
    if (C) for (const q of b.b[U]) for (let i = 0; i < q.C.length; i += 3) { q.C[i] *= 0.6; q.C[i + 1] *= 0.5; q.C[i + 2] *= 0.42; }
    if (WK) for (const q of b.b[U]) for (let i = 0; i < q.C.length; i += 3) { const x = q.P[i], y = q.P[i + 1], z = q.P[i + 2];      // winter: the cloth stained in big blotches over its own pattern, and
      const k = (K.tone || 1) * (1 - 0.26 * MO.smooth(0.5, 0.74, MO.vnoise(x * 5.3 + z * 3.1 + 2.2, y * 4.7 - z * 2.9 + 7.7)));      // worn darker if the loadout says (the greatcoat is grey: gear.js)
      q.C[i] *= k; q.C[i + 1] *= k; q.C[i + 2] *= k; }      // tint: the khaki wool darkened to a brown overcoat
    // a part marked bl: [bone, y0, y1] is shared with that bone below y1 (all of it below y0): a vest bends with the body
    for (const mat in b.b) for (const q of b.b[mat]) if (q.bl) { const c = q.P.length / 3, W = new Float32Array(c); for (let i = 0; i < c; i++) W[i] = MO.smooth(q.bl[1], q.bl[2], q.P[i * 3 + 1]); q.W = W; q.bone2 = BI[q.bl[0]]; }
    const geos = {};
    /* The figure's shadow is cast by one stand-in, not by its meshes: the bigger parts merged (positions and bone weights only),
       drawn once in the shadow pass (layer 2, which only the sun's shadow camera sees) and hidden beyond the tier's figShadow
       distance. Small things (straps, buttons, pouches, what is under 12 cm, what gear.js marks ns) are left out of it, and a
       bevelled box casts as a plain box. */
    { let n = 0; const big = [];
      for (const mat in b.b) for (const q of b.b[mat]) { if (q.ns || q.P.length <= 108) continue; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9;
        for (let i = 0; i < q.P.length; i += 3) { const x = q.P[i], y = q.P[i + 1], z = q.P[i + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
        if (Math.max(x1 - x0, y1 - y0, z1 - z0) < 0.12) continue; const S = q.S && !q.W ? q.S : q.P; big.push([q, S]); n += S.length / 3; }
      const P = new Float32Array(n * 3), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4); let o = 0;
      for (const [q, S] of big) { const c = S.length / 3; P.set(S, o * 3); for (let i = 0; i < c; i++) { const w = q.W && S === q.P ? q.W[i] : 1; si[(o + i) * 4] = q.bone; sw[(o + i) * 4] = w; if (w < 1) { si[(o + i) * 4 + 1] = q.bone2; sw[(o + i) * 4 + 1] = 1 - w; } } o += c; }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
      g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 2.2); shadowGeo[key] = g; }
    for (const mat in b.b) { const L = b.b[mat]; let n = 0; L.forEach((q) => { n += q.P.length / 3; });
      const geo = b.merged(mat, false), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4); let o = 0;
      L.forEach((q) => { const c = q.P.length / 3; for (let i = 0; i < c; i++) { const w = q.W ? q.W[i] : 1; si[(o + i) * 4] = q.bone; sw[(o + i) * 4] = w; if (w < 1) { si[(o + i) * 4 + 1] = q.bone2; sw[(o + i) * 4 + 1] = 1 - w; } } o += c; });
      geo.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
      if (WK && MO.gear.SNOWY[mat]) { const fr = new Float32Array(n); let f = 0; L.forEach((q) => { const a = MO.gear.frost(q, K.frost); fr.set(a, f); f += a.length; }); geo.setAttribute('aSnow', new THREE.BufferAttribute(fr, 1)); }      // winter: the snow on him (gear.js)
      geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 2.2); geos[mat] = geo; }
    rigs[key] = geos;
  }
  const dressed = {};
  function makeBody(kind) {
    const group = new THREE.Group(), bones = {}, list = [];
    NAMES.forEach((n) => { const bn = new THREE.Bone(); bn.name = n; bones[n] = bn; list.push(bn); });
    NAMES.forEach((n) => { const p = PARENT[n], j = J[n]; if (p) { bones[p].add(bones[n]); bones[n].position.set(j[0] - J[p][0], j[1] - J[p][1], j[2] - J[p][2]); } else { group.add(bones[n]); bones[n].position.set(j[0], j[1], j[2]); } });
    group.updateMatrixWorld(true); const sk = new THREE.Skeleton(list), kits = MO.gear.KITS[kind], ki = kits ? MO.gear.pick(kind) : 0;
    const add = (key, hide) => { const geos = rigs[key];
      for (const mat in geos) { const m = new THREE.SkinnedMesh(geos[mat], MO.mat(mat)); m.castShadow = false; m.receiveShadow = true; m.bind(sk, new THREE.Matrix4()); m.frustumCulled = true; if (hide) m.visible = false; group.add(m); }
      const sh = new THREE.SkinnedMesh(shadowGeo[key], shadowMat); sh.castShadow = true; sh.layers.set(2); sh.bind(sk, new THREE.Matrix4()); if (hide) sh.visible = false; group.add(sh); return sh; };
    const sh = add(rig(kind, ki), false);
    // The first figure of a kind (the one the loading screen draws while the shaders are built: see main.js) also carries every
    // other loadout of his kind, hidden. The warm-up draws what is hidden too, so every loadout is on the graphics card before play
    // starts, and the first time a man in a new loadout comes round a corner nothing is sent to it.
    if (kits && !dressed[kind + MO.gear.tag()]) { dressed[kind + MO.gear.tag()] = true; for (let i = 0; i < kits.length; i++) if (i !== ki) add(rig(kind, i), true); }      // (per season: a winter mission's are the winter ones)
    return { group: group, b: bones, shadow: sh, kit: ki };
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
  /* the hit reactions' springs (Soldier.rx): stiffness and damping of each (trunk pitch, roll, turn; head pitch, roll, turn; hips
     pitch, roll; weapon pitch, turn; hips dropped). About a third of a second to settle, with a little overshoot. */
  const RK = EN.RK = [170, 170, 150, 230, 230, 200, 190, 190, 140, 140, 110], RC = EN.RC = [15, 15, 14, 16, 16, 16, 16, 16, 12, 12, 12];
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
      this.mk = null; this.mkT = 0; this.mkPick = false;      // one of ours he may shoot at instead of you (see the top of this file)
      this.perch = o.perch; this.focus = o.focus || null; this.fLos = false; this.hunting = false; if (o.perch !== undefined) this.nade = 0;
      /* how a hit moves him (react(), added in pose()): rx holds twelve damped springs, angle then speed (trunk pitch, roll, turn;
         head pitch, roll, turn; hips pitch, roll; weapon pitch, turn; hips dropped, in metres; spare); sv a shove (metres a second, the
         world's frame) that he steps with. Leg wounds (legD, health each leg took) make him limp (limp 0 to 1 toward the side limpS, +1
         his left) and then put him on the ground (downT: seconds since he went down, -1 standing). */
      this.rx = new Float32Array(24); this.svx = 0; this.svz = 0; this.stagK = 0; this.hitT = -99; this.hitN = 0; this.wildT = 0; this.legD = [0, 0]; this.limp = 0; this.limpS = 1; this.clutch = 0; this.clutchT = 0; this.clutchN = 0; this.downT = -1; this.pooled = false;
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
      if (MO.time < this.noPathT || this.perch !== undefined || this.downT >= 0) return;        // nowhere to go a moment ago: don't search again every frame (and a man on a perch, or on the ground with his legs shot, never walks)
      this.path = MO.phys.path(this.x, this.z, x, z); this.pi = 0; this.repath = 0.8 + Math.random() * 0.5; if (!this.path) this.noPathT = MO.time + 1 + Math.random(); }
    alert(x, z, hard) { if (!this.alive) return; this.seen.x = x; this.seen.z = z; this.seen.t = MO.time; if (hard || this.state === 'combat') { if (this.state !== 'combat') { this.state = 'combat'; this.first = true; this.fireT = T.react[0] + Math.random() * T.react[1]; this.path = null; } } else if (this.state !== 'combat') { this.state = 'alert'; this.goTo(x, z); this.searchT = 9; } }
    /* w (optional) says more about the hit: { x, y, z: where it landed, dy: the bullet's climb, f: how hard, kind: 'blast' or
       'melee', zone: the part struck, gun: 'rifle' or 'smg', fx: true when the caller (wounds.js) has already shown the blood and
       the wound }. Without a zone, wounds.js works it out from where it landed. */
    hit(dmg, head, dx, dz, silent, w) {
      if (!this.alive) return false; w = w || HIT0; const P = MO.player, Wd = MO.wounds;
      const zone = head ? 'head' : w.kind === 'blast' ? 'blast' : w.zone || (Wd && w.x !== undefined ? Wd.zone(this, w.x, w.y, w.z, dx, w.dy || 0, dz) : 'chest');
      this.hp -= dmg; this.hitN = MO.time - this.hitT < 0.5 ? this.hitN + 1 : 1; this.hitT = MO.time;
      if (Wd && !w.fx) Wd.struck(this, dmg, head, dx, dz, w, zone);      // blood and the wound for a hit that did not come through wounds.js (the squad's rounds, a blast)
      if (this.hp <= 0) { this.alive = false; this.state = 'dead'; this.deadT = 0; if (this.tok) { this.tok = false; EN.tokens--; }
        this.kill = { x: w.x === undefined ? this.x : w.x, y: w.y === undefined ? this.y + 1.2 : w.y, z: w.z === undefined ? this.z : w.z, dx: dx, dy: w.dy || 0, dz: dz, f: w.f || T.fall.push, kind: w.kind || 'shot', head: head, vx: this.vx, vz: this.vz, zone: zone, gun: w.gun || '', burst: this.hitN };
        EN.kills++; MO.audio && MO.audio.play('enemy_down', { x: this.x, y: 1, z: this.z, vol: 0.9 }); MO.emit('kill', this, head);
        if (Math.random() < 0.55) EN.drop(this.x, this.z); if (!silent) EN.shout(this.x, this.z, 22, P.pos.x, P.pos.z); return true; }
      this.react(zone, dx, dz, dmg, w);
      if (zone === 'legL' || zone === 'legR') this.legHit(zone === 'legL' ? 0 : 1, dmg);
      this.alert(P.pos.x, P.pos.z, true); this.fireT = Math.max(this.fireT, T.stagger); EN.shout(this.x, this.z, 26, P.pos.x, P.pos.z); return false;
    }
    /* a hit that does not kill moves him: the way it was going and by where it struck (kicks to the springs in rx, which pose()
       adds to whatever he is doing), a step the way it pushed him (sv), and his aim knocked off for a moment (wildT) */
    react(zone, dx, dz, dmg, w) {
      const R = this.rx, c = Math.cos(this.h), s = Math.sin(this.h), l = Math.hypot(dx, dz) || 1, ux = (dx * c - dz * s) / l, uz = (dx * s + dz * c) / l, r = () => Math.random() * 2 - 1;
      const F = T.flinch, P = MO.clamp(dmg / 26, 0.6, 2.4) * (w.kind === 'blast' ? 1.5 : w.kind === 'melee' ? 1.7 : 1) * F.k, kick = (i, v) => { R[12 + i] += v; };
      let tx = 0, tz = 0; if (w.x !== undefined) { const hx = w.x - this.x, hz = w.z - this.z; tx = hx * c - hz * s; tz = hx * s + hz * c; }
      const tw = MO.clamp(tz * ux - tx * uz, -0.3, 0.3);      // (in his frame, x his left and z his front: a hit off his middle turns him; positive turns him to his left)
      if (zone === 'legL' || zone === 'legR') { const sd = zone === 'legL' ? 1 : -1;      // the knee gives: the hips drop and dip to that side and he bends over it
        kick(10, 2.4 * P); kick(7, 3.2 * sd * P); kick(1, 2.2 * sd * P); kick(0, 2.6 * P); kick(3, 1.5 * P); kick(8, 3.5 * P); kick(9, r() * 2 * P); }
      else if (zone === 'armL' || zone === 'armR') { const sd = zone === 'armL' ? 1 : -1;      // the struck shoulder is knocked back and the weapon off line
        kick(2, 6 * sd * P); kick(1, 1.5 * ux * P); kick(0, 2.5 * uz * P); kick(9, 7 * sd * P); kick(8, 4 * P); kick(4, -2 * sd * P); }
      else if (zone === 'gut') {      // he folds over it
        kick(0, 5.5 * P); kick(6, 2.5 * P); kick(10, 0.9 * P); kick(3, 2.5 * P); kick(8, 4.5 * P); kick(2, 16 * tw * P); }
      else {      // the chest, a blast, a blow: the trunk is knocked the way it went and the head lags; the weapon jolts
        kick(0, 6 * uz * P); kick(1, 4.5 * ux * P); kick(2, 18 * tw * P + r() * 0.8 * P); kick(3, -3.5 * uz * P); kick(4, -2.5 * ux * P); kick(6, 2.2 * uz * P); kick(7, 1.6 * ux * P); kick(8, (1.5 + r() * 1.5) * P); kick(9, r() * 3 * P); }
      kick(5, r() * 2 * P);
      const sv = F.step * Math.min(P, 2.2) * (zone === 'legL' || zone === 'legR' ? 0.3 : 1) * (w.kind === 'blast' ? 2 : 1) * (this.downT >= 0 ? 0 : 1);
      this.svx += dx / l * sv; this.svz += dz / l * sv;
      this.aim = Math.min(this.aim, F.aim); this.wildT = MO.time + F.wild;
    }
    /* a leg wound: he limps on it (the leg hurt worst), with a hand on it now and then; enough of it puts him on the ground, where
       he sits up with his legs out and fights on (not a man on a machine gun or on a perch, who stays where he is) */
    legHit(k, dmg) {
      const L = this.legD; L[k] += dmg; this.limpS = L[0] >= L[1] ? 1 : -1; const tot = L[0] + L[1];
      if (tot >= T.limp.at) this.clutchT = MO.time + 1.4 + Math.random() * 0.6;
      if (tot >= T.down.at && this.downT < 0 && !this.hold && this.perch === undefined) { this.downT = 0; this.path = null; this.cover = null; this.nade = 0; this.svx = this.svz = 0; MO.audio && MO.audio.play('cloth', { x: this.x, y: 0.5, z: this.z, vol: 1 }); }
    }
    update(dt) {
      const P = MO.player, b = this.b, px = P.pos.x, pz = P.pos.z, dx = px - this.x, dz = pz - this.z, d = Math.hypot(dx, dz);
      if (!this.alive) { this.deadT += dt; this.pose(dt, 0, d); if (!this.pooled && this.rag && (this.rag.asleep || this.rag.t > 3)) { this.pooled = true; MO.wounds && MO.wounds.settle(this); } return; }      // (once he lies still the blood pools under him)
      // --- senses, a few times a second
      this.think -= dt;
      if (this.think <= 0) { this.think = 0.14 + Math.random() * 0.06;
        const fx = Math.sin(this.h), fz = Math.cos(this.h), dot = d > 0.01 ? (dx * fx + dz * fz) / d : 1;
        const range = (this.state === 'combat' ? 70 : this.mg ? 50 : 34) * (P.proneK > 0.5 ? 0.38 : P.crouchK > 0.5 ? 0.62 : 1) * (1 + 0.5 * P.noise);
        const inArc = !this.hold || d < 2.5 || Math.abs(MO.angDiff(this.post.face, Math.atan2(dx, dz))) < this.arc;
        const fight = this.state === 'combat', Fo = this.focus, hunt = !!(Fo && Fo.live) && !fight;
        if (hunt) { const fd = Math.hypot(Fo.x - this.x, Fo.z - this.z), ey = this.y + 1.55 - this.crouch * 0.5 - this.low();      // his eyes on the man he is after: chest, else head
          const fl = fd < T.hunt.range && (MO.phys.los(this.x, ey, this.z, Fo.x, Fo.ay, Fo.z) || MO.phys.los(this.x, ey, this.z, Fo.x, Fo.ay + 0.4, Fo.z)) && (!Fo.from || Fo.from(this));      // (from: the mission may say where he may shoot from; elsewhere he keeps closing in)
          if (fl && !this.fLos) this.fireT = Math.max(this.fireT, T.hunt.react[0] + Math.random() * T.hunt.react[1]);
          this.fLos = fl; }
        else this.fLos = false;
        let see = P.alive && inArc && d < (hunt ? Math.min(range, T.hunt.notice) : range) && (dot > (fight ? -0.3 : 0.25) || d < 2.5) && firstClear(this.x, this.y + 1.55 - this.crouch * 0.5 - this.duck * 0.4 - this.low(), this.z, SIGHT, null);
        if (see && (MO.mission.state === 'intro' || MO.mission.state === 'cine') && !fight) see = false;     // nobody notices you during the opening title (or the film before it: cine.js)
        if (see) this.sawT = MO.time;
        this.los = see || fight && MO.time - this.sawT < T.losHold;      // one glimpse holds him on you for a moment (see the top of this file)
        if (see) { this.seen.x = px; this.seen.z = pz; this.seen.t = MO.time;
          if (this.state !== 'combat') { this.aware += (0.14 + 0.06) * (2.6 / Math.max(0.35, d / 9)) * (P.proneK > 0.5 ? 0.3 : P.crouchK > 0.5 ? 0.55 : 1) * (1 + P.noise); if (this.aware >= 1) { this.alert(px, pz, true); EN.shout(this.x, this.z, 30, px, pz); MO.emit('spotted', this); } } }
        else if (this.state !== 'combat') this.aware = Math.max(0, this.aware - 0.05);
        if (this.state !== 'combat' && P.noise > 0.8 && d < 9 && P.alive) this.alert(px, pz, false);
        // --- his mark: the nearest of ours in his sight (and, for a man on a machine gun, in his arc), while he is in a fight
        this.mk = null;
        if (this.state === 'combat' && MO.squad && MO.mission.state === 'play') { let bd = T.mate.range; const ey = this.y + 1.55 - this.crouch * 0.5 - this.low();
          for (const f of MO.squad.list) { if (!f.alive || (f.group && !f.group.visible)) continue; const md = Math.hypot(f.x - this.x, f.z - this.z); if (md >= bd) continue;
            if (this.hold && Math.abs(MO.angDiff(this.post.face, Math.atan2(f.x - this.x, f.z - this.z))) > this.arc) continue;
            if (MO.phys.los(this.x, ey, this.z, f.x, f.fo.ay, f.z)) { bd = md; this.mk = f; } }
          if (MO.time > this.mkT) { this.mkT = MO.time + T.mate.again[0] + Math.random() * T.mate.again[1]; this.mkPick = Math.random() < T.mate.share; } }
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
          else if (d < 6.5 || MO.time - this.hitT < 0.3) { this.hold = this.mg = false; this.b.gun.scale.setScalar(1); }       // you are on top of him, or hitting him, from outside his arc: he leaves the gun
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
      // --- on the ground with his legs shot from under him: he stays there, turns to you and, once he is sitting up, fights on
      if (this.downT >= 0) { this.downT += dt; this.path = null; this.cover = null; run = false; this.wantCrouch = this.wantDuck = false;
        if (hunt || this.state === 'combat') { face = hunt ? Math.atan2(Fo.x - this.x, Fo.z - this.z) : Math.atan2(dx, dz); wantAim = (hunt ? this.fLos : this.los) && this.downT > 1.1; } else wantAim = false; }
      // --- one of ours to shoot at instead of you (his mark): he stands, turns to him and aims
      let mk = this.mk, md = 0;
      if (mk && mk.alive && this.state === 'combat' && !this.wantDuck && !(this.downT >= 0 && this.downT <= 1.1)) { md = Math.hypot(mk.x - this.x, mk.z - this.z); if (this.los && P.alive && !this.mkPick && md >= d * T.mate.near) mk = null; } else mk = null;
      const stand = !!mk && !this.los;       // (he was on his way to where he last saw you: he stops to fire, and keeps his route for afterwards)
      if (mk) { wantAim = true; face = Math.atan2(mk.x - this.x, mk.z - this.z); }
      // --- walk the path
      let sp = 0; const ox = this.x, oz = this.z;
      if (stand) { /* stays where he is */ }
      else if (this.path && this.pi < this.path.length) { const w = this.path[this.pi]; tx = w.x; tz = w.z; const wd = Math.hypot(tx - this.x, tz - this.z); if (wd < 0.45) { this.pi++; } else { sp = (run ? (this.kind === 's' ? 4.3 : 3.7) : 1.35) * (1 - (1 - T.limp.speed) * this.limp); if (!wantAim) face = Math.atan2(tx - this.x, tz - this.z); else sp *= 0.75; } }
      else if (this.path) this.path = null;
      this.speed = MO.damp(this.speed, sp, 8, dt);
      if (this.speed > 0.05) { const wd = Math.hypot(tx - this.x, tz - this.z) || 1; let nx = this.x + (tx - this.x) / wd * this.speed * dt, nz = this.z + (tz - this.z) / wd * this.speed * dt;
        for (const o of EN.list) { if (o === this || !o.alive) continue; const ox = nx - o.x, oz = nz - o.z, od = Math.hypot(ox, oz); if (od < 0.7 && od > 1e-3) { nx += ox / od * (0.7 - od) * 0.5; nz += oz / od * (0.7 - od) * 0.5; } }
        MO.phys.move(tmp, nx, 0, nz, 0.3, 1.7); this.x = tmp.x; this.z = tmp.z; this.ph += this.speed * dt * (run ? 2.3 : 3.0);
        this.y = MO.damp(this.y, MO.phys.floor(this.x, 0, this.z, 0.2), 14, dt); }
      // --- a hit's shove: a quick step or two the way it pushed him (not a man on a gun, on a perch or on the ground)
      { const sv = Math.hypot(this.svx, this.svz); this.stagK = sv;
        if (sv > 0.02 && !this.hold && this.perch === undefined && this.downT < 0) { MO.phys.move(tmp, this.x + this.svx * dt, 0, this.z + this.svz * dt, 0.3, 1.7); this.x = tmp.x; this.z = tmp.z; this.ph += sv * dt * 3.2; this.y = MO.damp(this.y, MO.phys.floor(this.x, 0, this.z, 0.2), 14, dt); }
        const k = Math.exp(-7 * dt); this.svx *= k; this.svz *= k; if (sv < 0.02) this.svx = this.svz = 0; }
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
      if (this.downT >= 0) this.h += MO.clamp(MO.angDiff(this.h, face), -T.down.turn * dt, T.down.turn * dt);      // (sitting, he shuffles round)
      else this.h += MO.angDiff(this.h, face) * Math.min(1, dt * (wantAim ? 9 : 5));
      this.aim = MO.damp(this.aim, wantAim ? 1 : 0, 7, dt); this.crouch = MO.damp(this.crouch, this.wantCrouch ? 1 : 0, 7, dt); this.duck = MO.damp(this.duck, this.wantDuck ? 1 : 0, 8, dt);
      this.pitch = MO.damp(this.pitch, !wantAim ? 0 : mk ? Math.atan2(mk.fo.ay - (this.y + 1.4 - this.crouch * 0.45 - this.low()), Math.max(1, md)) : hunt ? Math.atan2(Fo.ay - (this.y + 1.4 - this.crouch * 0.45 - this.low()), Math.max(1, fd)) : Math.atan2((P.pos.y + P.eye - 0.3) - (this.y + 1.4 - this.crouch * 0.45 - this.low()), Math.max(1, d)), 8, dt);
      // --- shoot
      if (hunt) { if (this.tok) { this.tok = false; EN.tokens--; }
        if (this.fLos && this.aim > 0.8) { this.fireT -= dt;
          if (this.fireT <= 0) { if (this.burst <= 0) this.burst = this.kind === 's' ? T.burst.s : 1;
            this.shootAt(Fo, fd); this.burst--; if (this.burst > 0) this.fireT = T.cyclic.s; else { const g = T.again[wk(this)]; this.fireT = (g[0] + Math.random() * g[1]) * (this.downT >= 0 ? T.down.again : 1); } } } }
      else if (mk) { if (this.tok) { this.tok = false; EN.tokens--; }
        if (this.aim > 0.8) { this.fireT -= dt;
          if (this.fireT <= 0) { if (this.burst <= 0) this.burst = this.mg ? T.burst.mg[0] + ((Math.random() * T.burst.mg[1]) | 0) : this.kind === 's' ? T.burst.s : 1;
            this.shootAt(mk.fo, md); this.burst--; if (this.burst > 0) this.fireT = T.cyclic[this.mg ? 'mg' : 's']; else { const g = T.again[wk(this)]; this.fireT = (g[0] + Math.random() * g[1]) * (this.downT >= 0 ? T.down.again : 1); } } } }
      else if (this.state === 'combat' && this.los && this.aim > 0.8 && P.alive) { this.fireT -= dt;
        if (this.fireT <= 0) { if (!this.tok && (EN.tokens < (MO.diffTokens || T.tokens) || this.mg)) { this.tok = true; EN.tokens++; this.burst = this.mg ? T.burst.mg[0] + ((Math.random() * T.burst.mg[1]) | 0) : this.kind === 's' ? T.burst.s : 1; }
          if (this.tok) { this.shoot(d); this.burst--; if (this.burst > 0) this.fireT = T.cyclic[this.mg ? 'mg' : 's']; else { const g = T.again[wk(this)]; this.tok = false; EN.tokens--; this.fireT = (g[0] + Math.random() * g[1]) * (this.downT >= 0 ? T.down.again : 1); } }
          else this.fireT = 0.25; } }
      else if (this.tok) { this.tok = false; EN.tokens--; this.fireT = Math.max(this.fireT, T.reacquire); }      // lost you mid-burst: no fresh burst the instant you show again
      this.flinch = Math.max(0, this.flinch - dt * 4);
      // --- the hit reactions settle (damped springs, 8 ms at a time); the limp comes and goes with his leg wounds, and now and
      // then, walking with his weapon down, he has a hand on the wound
      { const R = this.rx; let n = Math.min(8, Math.ceil(dt / 0.008)); const h = dt / n;
        while (n-- > 0) for (let i = 0; i < 11; i++) { R[12 + i] += (-RK[i] * R[i] - RC[i] * R[12 + i]) * h; R[i] += R[12 + i] * h; } }
      this.limp = MO.damp(this.limp, this.legD[0] + this.legD[1] >= T.limp.at ? 1 : 0, 3, dt);
      if (this.limp > 0.5 && MO.time > this.clutchT && MO.time > this.clutchN) { const on = 1.2 + Math.random() * 1.4; this.clutchT = MO.time + on; this.clutchN = this.clutchT + on * (1 - T.limp.clutch) / T.limp.clutch * (0.6 + Math.random() * 0.8); }
      this.clutch = MO.damp(this.clutch, (MO.time < this.clutchT || this.downT > 0.9) && this.aim < 0.3 ? 1 : 0, 6, dt);
      this.pose(dt, sp, d);
      // where the head and chest really are this frame, for hit tests (the head moves forward when aiming and kneeling)
      this.group.updateMatrixWorld(true); HV.set(0, 0.13, 0.02).applyMatrix4(this.b.head.matrixWorld); this.hx = HV.x; this.hy = HV.y; this.hz = HV.z;
      HV.set(0, 0, 0).applyMatrix4(this.b.chest.matrixWorld); this.cx = HV.x; this.cz = HV.z; this.ctop = Math.max(this.y + 0.9, this.hy - 0.2);
    }
    shoot(d) {
      const P = MO.player, A = MO.audio, my = this.y + 1.42 - this.crouch * 0.45 - this.low(), mx = this.x + Math.sin(this.h) * 0.7, mz = this.z + Math.cos(this.h) * 0.7;
      let p = MO.clamp(T.acc.near - d * T.acc.perM, T.acc.min, T.acc.max) * (P.speed > 4.5 ? 0.55 : 1) * (P.proneK > 0.5 ? 0.6 : P.crouchK > 0.5 ? 0.8 : 1) * (this.first ? T.first : 1) * T.accK[wk(this)] * (MO.diffK || 1) * this.shaken(); this.first = false;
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
    /* how much lower his eyes and weapon are for sitting on the ground (metres) */
    low() { return this.downT >= 0 ? MO.smooth(0.18, 0.7, this.downT) * 0.62 : 0; }
    /* how much a wound spoils his shooting: just hit (his rounds go wild for a moment), or down on the ground */
    shaken() { return (MO.time < this.wildT ? T.flinch.acc : 1) * (this.downT >= 0 ? T.down.acc : 1); }
    /* a shot at the man he hunts: the same chance to hit as a shot at you, checked against cover at the moment he fires */
    shootAt(F, d) {
      const A = MO.audio, my = this.y + 1.42 - this.crouch * 0.45 - this.low(), mx = this.x + Math.sin(this.h) * 0.7, mz = this.z + Math.cos(this.h) * 0.7;
      const p = MO.clamp(T.acc.near - d * T.acc.perM, T.acc.min, T.acc.max) * T.accK[wk(this)] * (this.first ? T.first : 1) * (MO.diffK || 1) * this.shaken(); this.first = false;
      let hx = F.x, hy = F.ay, hz = F.z; const open = MO.phys.los(mx, my, mz, hx, hy, hz) || MO.phys.los(mx, my, mz, hx, (hy += 0.4), hz), good = open && Math.random() < p;
      if (!good) { const a = Math.random() * 6.28, r = open ? 0.5 + Math.random() * 1.4 : 0; hx += Math.cos(a) * r; hy += open ? (Math.random() - 0.3) * 1.1 : 0; hz += Math.sin(a) * r; }
      let dx = hx - mx, dy = hy - my, dz = hz - mz; const l = Math.hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l;
      if (good) { MO.fx.tracer(mx, my, mz, hx, hy, hz, false); F.hit(this, wk(this)); }
      else { const far = MO.phys.ray(mx, my, mz, dx, dy, dz, 120, hit, true) ? hit.t : 120; MO.fx.tracer(mx, my, mz, mx + dx * far, my + dy * far, mz + dz * far, false);
        if (far < 120) { const tag = hit.box ? hit.box.tag : MO.ground.at(hit.x, hit.z).kind; MO.fx.impact(hit.x, hit.y, hit.z, hit.nx, hit.ny, hit.nz, tag); A && A.play(tag === 'metal' ? 'hit_metal' : tag === 'wood' ? 'hit_wood' : tag === 'stone' ? 'hit_stone' : 'hit_dirt', { x: hit.x, y: hit.y, z: hit.z, vol: 0.6 }); } }
      if (F.shotAt) F.shotAt(this);
      A && A.play(this.mg || this.kind === 's' ? 'shot_smg_enemy' : 'shot_enemy', { x: mx, y: my, z: mz, vol: 1, pitch: this.mg ? 0.8 : 1 });
      MO.fx.light(mx, my, mz, [1, 0.62, 0.3], 7, 14, 0.07); MO.fx.add.add({ x: mx + dx * 0.25, y: my + dy * 0.25, z: mz + dz * 0.25, life: 0.05, size: 0.45, r: 6, g: 3.4, b: 1.2, a: 1 }); this.flinch = 0.35;
    }
    pose(dt, sp, d) {
      const b = this.b, g = this.group, PP = MO.player.pos; g.position.set(this.x, this.y, this.z);
      this.sh.visible = Math.abs(this.x - PP.x) < MO.R.Q.figShadow && Math.abs(this.z - PP.z) < MO.R.Q.figShadow;      // he casts a shadow only when near you
      if (!this.alive) { if (!this.rag) this.rag = MO.rag.make(this, this.kill); MO.rag.update(this.rag, this, dt); return; }
      g.rotation.set(0, this.h, 0); dt = MO.clamp(dt || 0.016, 1e-4, 0.1);
      const K = GS[this.kind] || GS.r, L = MO.lerp, sat = MO.sat, sm = MO.smooth, TAU = PI * 2, R = this.rx;
      // --- gait: own stride phase (advanced from this.ph, so stride length suits the speed), direction from real motion (a hit's shove too)
      if (this._gx === undefined) { this._gx = this.x; this._gz = this.z; this._gph = this.ph; this._gp = Math.random() * TAU; this._vx = 0; this._vz = 1; }
      const mx = this.x - this._gx, mz = this.z - this._gz, dph = this.ph - this._gph; this._gx = this.x; this._gz = this.z; this._gph = this.ph;
      const spd = Math.max(this.speed, this.stagK * 1.6), m = sat(spd / 0.6), runK = sat((spd - 1.8) / 1.8), c = this.crouch, dk = this.duck, aim = this.aim, f = this.flinch, st = (1 - c);
      const ch = Math.cos(this.h), sh = Math.sin(this.h), lx = mx * ch - mz * sh, lz = mx * sh + mz * ch, ll = Math.hypot(lx, lz);
      if (ll > 1e-4) { const k = 1 - Math.exp(-dt * 10); this._vx += (lx / ll - this._vx) * k; this._vz += (lz / ll - this._vz) * k; }
      let dx = this._vx, dz = this._vz; const dl = Math.hypot(dx, dz) || 1; dx /= dl; dz /= dl;
      const Lc = 0.85 + 0.3 * spd; if (dph > 0 && dph < 3) this._gp += dph / (this.state === 'combat' ? 2.3 : 3.0) * TAU / Lc;
      const u0 = ((this._gp / TAU) % 1 + 1) % 1, beta = L(0.56, 0.4, runK), stride = beta * Lc * m * st, idle = (1 - m) * (1 - aim) * st;
      const bob = Math.cos(2 * TAU * (u0 - beta / 2)), twist = Math.cos(TAU * u0) * m * st, sway = Math.sin(TAU * (u0 - beta / 2) + PI / 2) * m * (1 - runK) * st;
      // --- wounded. The limp: the hurt leg's stance is short (betaH), and while it takes his weight (onH) he sinks and leans over it.
      //     Down: the leg gives (bk, to about a quarter of a second), then he is on the ground, sitting with his legs out (sit).
      const lp = this.limp * st, ls = this.limpS, uH = (u0 + (ls > 0 ? 0 : 0.5)) % 1, betaH = beta - 0.14 * lp, onH = lp > 0.01 && uH < betaH ? Math.sin(PI * uH / betaH) * lp * m : 0;
      const dT = this.downT, bk = dT >= 0 ? sat(dT / 0.18) * (1 - sm(0.22, 0.55, dT)) : 0, sit = dT >= 0 ? sm(0.18, 0.7, dT) : 0;
      // --- pelvis and torso, as he holds them himself
      const BL = K.blade; let hpP = 0.04 + 0.13 * runK + 0.06 * c - 0.08 * f, hpY = -BL[0] * aim * st - 0.18 * aim * c - 0.12 * twist, hpR = -0.05 * idle + 0.03 * sway - 0.07 * onH * ls;
      let hX = -0.028 * idle + 0.02 * sway, hY = L(0.97 - 0.03 * m - 0.03 * runK + (0.02 - 0.03 * runK) * m * bob - 0.012 * aim, 0.53, c) - 0.17 * dk - 0.045 * onH, hZ = -0.04 * c - 0.05 * dk;
      let spP = 0.03 + 0.06 * runK + 0.07 * c + 0.04 * aim - 0.1 * f + 0.5 * dk + 0.06 * lp, spY = -BL[1] * aim + 0.08 * twist, spR = 0.04 * idle - 0.02 * sway - 0.06 * onH * ls;
      let chP = 0.015 * Math.sin(MO.time * 1.7 + this.ph) * (1 - aim) + 0.05 * aim - 0.18 * f + 0.03 * runK + 0.4 * dk, chY = -BL[2] * aim + 0.04 * twist, chR = 0.02 * idle;
      if (bk > 0 || sit > 0) {
        hpP = L(hpP + 0.25 * bk, -0.45, sit); hpY = L(hpY, 0, sit); hpR = L(hpR - 0.3 * ls * bk, 0, sit);
        spP = L(spP + 0.2 * bk, 0.22 + 0.08 * aim, sit); spY = L(spY, -0.05 * aim, sit); spR = L(spR, 0, sit);
        chP = L(chP + 0.25 * bk, 0.18 + 0.1 * aim, sit); chY = L(chY, -0.12 * aim, sit); chR = L(chR, 0, sit);
        hX = L(hX, 0, sit); hY = L(hY - 0.32 * bk, 0.2, sit); hZ = L(hZ, -0.06, sit); }
      const look = Math.sin(MO.time * 0.6 + this.ph) * 0.35 * idle;
      const hdP = -(hpP + spP + chP) + 0.06 + 0.27 * aim - 0.08 * runK + 0.05 * f + 0.5 * dk, hdY = -(hpY + spY + chY) + look - 0.04 * aim, hdR = -(hpR + spR + chR) + 0.2 * aim;
      // --- what a hit does (react()): the trunk knocked about, the head going with it and lagging, the hips dropped as a knee gives
      const rP = MO.clamp(R[0], -0.7, 0.8), rR = MO.clamp(R[1], -0.6, 0.6), rY = MO.clamp(R[2], -0.7, 0.7), drop = MO.clamp(R[10], -0.05, 0.3);
      qE(b.hips.quaternion, hpP + R[6], hpY + 0.3 * rY, hpR - R[7]);
      b.hips.position.set(hX, hY - drop, hZ);
      qE(b.spine.quaternion, spP + 0.5 * rP, spY + 0.35 * rY, spR - 0.5 * rR); qE(b.chest.quaternion, chP + 0.5 * rP, chY + 0.35 * rY, chR - 0.5 * rR);
      qE(b.head.quaternion, hdP + R[3] - 0.3 * (rP + R[6]), hdY + R[5] - 0.3 * rY, hdR - R[4] + 0.3 * (rR + R[7]));
      b.hips.updateMatrix(); b.spine.updateMatrix(); b.chest.updateMatrix();
      const Mh = b.hips.matrix, Mc = _m[0].multiplyMatrices(Mh, b.spine.matrix).multiply(b.chest.matrix), iMc = _m[1].copy(Mc).invert(), iMh = _m[2].copy(Mh).invert();
      const qcI = _q[0].setFromRotationMatrix(Mc).invert(), qhI = _q[1].copy(b.hips.quaternion).invert();
      // --- the weapon: low ready (walking) blending to port arms (running), then to the shoulder when aiming; sitting, across his lap
      const lw = K.low, rn = K.run, lr = K.lowR, rr = K.runR, gp = _v[0], gq = _q[2];
      gp.set(L(lw[0], rn[0], runK) + 0.012 * sway, L(lw[1], rn[1], runK) + 0.015 * m * bob - 0.44 * c - 0.12 * dk + 0.006 * Math.sin(MO.time * 1.7 + this.ph) - 0.25 * bk, L(lw[2], rn[2], runK));
      if (sit > 0) { gp.y = L(gp.y, 0.52, sit); gp.z = L(gp.z, 0.3, sit); }
      qE(gq, L(lr[1], rr[1], runK) - 0.25 * f + R[8] + 0.4 * bk, L(lr[0], rr[0], runK) + 0.06 * twist + R[9], L(lr[2], rr[2], runK));
      if (aim > 0.001) {
        const B = _v[1].fromArray(K.pocket).applyMatrix4(Mc), aq = qE(_q[3], -this.pitch - 0.2 * f + R[8], R[9], 0), ap = _v[2].fromArray(K.butt).applyQuaternion(aq);
        ap.subVectors(B, ap); gp.lerp(ap, aim); gq.slerp(aq, aim);
      }
      _m[3].compose(gp, gq, ONE); _m[4].multiplyMatrices(iMc, _m[3]).decompose(b.gun.position, b.gun.quaternion, _v[3]);
      // --- legs: feet planted on the ground while in stance, lifted through the swing; one knee down when crouched. Limping, the
      //     hurt leg is on the ground for less of the stride and barely lifts (it drags); sitting, the good leg is drawn up and the
      //     hurt one out straight, its toe up.
      for (const s of [-1, 1]) {
        const th = s > 0 ? b.lTh : b.rTh, sn = s > 0 ? b.lSh : b.rSh, ft = s > 0 ? b.lFt : b.rFt, u = ((u0 + (s > 0 ? 0 : 0.5)) % 1), hurt = s === ls, bl = hurt ? betaH : beta + 0.06 * lp;
        let off, lift = 0, pitch = 0; const sl = stride * bl / beta;      // (each foot's step as long as the ground goes by while it is down, so neither slides)
        if (u < bl) { const p = u / bl; off = sl * (0.5 - p); if (p > 0.72) { const k = (p - 0.72) / 0.28; pitch = 0.5 * k * k * m; } }
        else { const q = (u - bl) / (1 - bl), e = q * q * (3 - 2 * q); off = sl * (e - 0.5); lift = Math.sin(PI * q) * (0.08 + 0.14 * runK) * m * st * (hurt ? 1 - 0.65 * lp : 1); pitch = (0.5 * (1 - q) * (1 - q) - 0.35 * Math.sin(PI * q) * q) * m * (hurt ? 1 - 0.5 * lp : 1); }
        // stance spots: idle (weight on the right leg), aiming (left foot forward, bladed), kneeling (right knee down)
        let fx = L(s * 0.115, s > 0 ? 0.12 : -0.14, aim), fz = L(s > 0 ? 0.06 : -0.03, s > 0 ? 0.13 : -0.13, aim), fy = 0.085, fyaw = L(s * 0.16, s > 0 ? 0.05 : -0.55, aim);
        fx += dx * off * 0.85 + (s > 0 ? 0.01 : -0.01) * m; fz += dz * off; fy += lift + 0.11 * Math.sin(pitch) * (u < bl ? 1 : 0.4);
        if (s > 0) { fx = L(fx, 0.14, c); fz = L(fz, 0.27, c); fyaw = L(fyaw, 0.12, c); }
        else { fx = L(fx, -0.12, c); fy = L(fy, 0.15, c); fz = L(fz, -0.44, c); fyaw = L(fyaw, -0.1, c); pitch = L(pitch, 1.05, c); }
        if (sit > 0) { fx = L(fx, s * (hurt ? 0.13 : 0.17), sit); fy = L(fy, hurt ? 0.075 : 0.085, sit); fz = L(fz, hurt ? 0.72 : 0.36, sit); fyaw = L(fyaw, s * (hurt ? 0.2 : 0.35), sit); pitch = L(pitch, hurt ? -0.75 : -0.1, sit); }
        const A = _v[7].set(fx, fy, fz).applyMatrix4(iMh), pole = _v[8].set(s * 0.12, 0.9 * sit, L(1, 0.5, sit)).applyQuaternion(qhI);
        const qb = ik(th, sn, A, LEG[0], LEG[1], pole, 1);
        ft.quaternion.copy(qb).invert().multiply(qhI).multiply(qE(_q[6], pitch, fyaw, 0));
      }
      // --- arms: each fist closes on its place on the weapon. The courier has nothing in his hands: his arms hang and swing
      //     against the stride (wider and bent at the elbow when he runs), and when he is pinned down (kneeling) his hands go
      //     up over his head. A man with a leg wound, his weapon down, now and then has that side's hand pressed on it.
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
        const E = K.elb[s > 0 ? 0 : 1], pole = s > 0 ? _v[6].set(L(0.6, E[0], aim), L(-1, E[1], aim), L(-0.35, E[2], aim)) : _v[6].set(L(-0.7, E[0], aim), L(-1, E[1], aim), L(-0.5, E[2], aim));
        const cl = s === ls ? this.clutch * (1 - aim) : 0;
        if (cl > 0.001) { const th = s > 0 ? b.lTh : b.rTh;      // the front of the hurt thigh, a third of the way down: from the hips' frame to his own, then the chest's
          _v[9].set(0, -0.15, 0.085).applyQuaternion(th.quaternion).add(th.position).applyMatrix4(Mh).add(_v[3].set(s * 0.01, 0.07, 0.02)).applyMatrix4(iMc); W.lerp(_v[9], cl); pole.lerp(_v[3].set(s * 0.8, -0.3, -0.6), cl); }
        pole.applyQuaternion(qcI).normalize();
        const qb = ik(up, lo, W, ARM[0], ARM[1], pole, -1);
        ha.quaternion.copy(qb).invert().multiply(qcI).multiply(qh);
      }
    }
    remove() { if (this.wd && MO.wounds) MO.wounds.forget(this); MO.R.scene.remove(this.group); this.sh.skeleton.dispose(); }      // (the skeleton owns a small texture of its bone matrices on the graphics card: without this, every retry left one behind per soldier)
  }

  EN.spawn = (kind, x, z, o) => { const s = new Soldier(kind, x, z, o); EN.list.push(s); return s; };
  /* figures on the same rig that are not the enemy (the squad): made here, kept out of the list, moved and posed by
     whoever owns them. drive: walk toward tx,tz at sp metres a second (0 stands), turn to face, raise the weapon, kneel. */
  EN.extra = [];      // actors a mission owns (mission 5's courier): taken away with the enemy at every start, retry and quit
  EN.dress = (kind, ki) => rig(kind, ki);      // make a kit's figure ahead of time (Warzone's lobby, so nobody waits for it in the match)
  EN.actor = (kind, x, z, temp) => { const s = new Soldier(kind, x, z, {}); if (temp) EN.extra.push(s); return s; };
  EN.drive = (s, dt, tx, tz, sp, face, aim, crouch, pitch) => {
    s.state = sp > 2 ? 'combat' : 'idle'; s.speed = MO.damp(s.speed, sp, 8, dt);
    if (s.speed > 0.05) { const wd = Math.hypot(tx - s.x, tz - s.z) || 1; MO.phys.move(tmp, s.x + (tx - s.x) / wd * s.speed * dt, 0, s.z + (tz - s.z) / wd * s.speed * dt, 0.3, 1.7); s.x = tmp.x; s.z = tmp.z;
      s.ph += s.speed * dt * (sp > 2 ? 2.3 : 3.0); s.y = MO.damp(s.y, MO.phys.floor(s.x, 0, s.z, 0.2), 14, dt); }
    s.h += MO.angDiff(s.h, face) * Math.min(1, dt * (aim ? 9 : 5)); s.aim = MO.damp(s.aim, aim ? 1 : 0, 7, dt); s.crouch = MO.damp(s.crouch, crouch ? 1 : 0, 7, dt); s.duck = 0;
    s.pitch = MO.damp(s.pitch, pitch || 0, 8, dt); s.flinch = Math.max(0, s.flinch - dt * 4); s.pose(dt, sp, 0);
  };
  EN.gaveUp = 0;      // times a soldier stopped trying to walk somewhere (the tests read it: more than a few means a map has a way the path grid believes in and the world does not allow)
  EN.clear = () => { if (MO.wounds) MO.wounds.clear(); EN.list.forEach((s) => s.remove()); EN.list.length = 0; EN.extra.forEach((s) => s.remove()); EN.extra.length = 0; EN.tokens = 0; EN.queue.length = 0; EN.kills = 0; EN.alerted = false; EN.nadeAt = 0; drops.forEach((d) => { d.mesh.visible = false; d.on = false; }); };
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
  EN.rayHit = (ox, oy, oz, dx, dy, dz, max, skip) => {      // (skip: a soldier the round has already gone through)
    let best = max, be = null, head = false;
    for (const s of EN.list) { if (!s.alive || s === skip) continue; const ex = s.x - ox, ez = s.z - oz; if (ex * dx + ez * dz < -1) continue;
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
    if (MO.wounds) MO.wounds.update(dt);
    feed(dt);
    let dead = 0; for (let i = EN.list.length - 1; i >= 0; i--) { const s = EN.list[i]; if (!s.alive && s.deadT > 2) { dead++; if (dead > 7 || s.deadT > 60) { s.remove(); EN.list.splice(i, 1); } } }
    const P = MO.player; for (const d of drops) if (d.on && Math.hypot(d.x - P.pos.x, d.z - P.pos.z) < 1.1 && MO.weapon.needsAmmo()) { d.on = false; d.mesh.visible = false; MO.weapon.addAmmo(); MO.audio && MO.audio.play('mag_in', { vol: 0.5, pitch: 1.3 }); if (MO.weapon.nades < 3 && Math.random() < 0.35) { MO.weapon.nades++; MO.emit('msg', MO.T('Ammunition, +1 grenade')); } else MO.emit('msg', MO.T('Ammunition')); }
    let c = 0, y = 0; for (const s of EN.list) if (s.alive) { if (s.state === 'combat') y++; else if (s.hunting) c++; } EN.inCombat = c + y; EN.onYou = y;      // (inCombat: a man hunting someone else is in the fight too; onYou: only the men fighting you, for the HUD)
  };
})();
