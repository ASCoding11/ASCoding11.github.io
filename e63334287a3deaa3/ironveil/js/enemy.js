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
  const MO = window.MO, EN = MO.enemies = { list: [], tokens: 0, queue: [], alerted: false, kills: 0, nadeAt: 0, glareT: 0 }      // (glareT: until then nobody who is not fighting sees further than 5 m: a mission's blaze in their eyes, mission 3);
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
    unseen: { hit: 0.5, vet: 0.8, edge: [0.6, 1.1], calm: 5 },      // a man you cannot see, because he is outside your view, warns you first: his first shot or burst goes past you, and until you have him in view the next ones hit this much less often (vet: on Veteran, and there without the warning). edge: how far off the middle of the view that starts, radians (the real edge of the picture, kept between these: a phone held upright shows very little to the sides). calm: seconds without a shot from him, or a look at him, after which he warns you again
    stagger: 0.35,                                          // seconds a hit that does not kill puts off his next shot
    losHold: 0.35,                                          // seconds one glimpse of you keeps him on you in a fight (no gun raised and lowered at a corner)
    reacquire: 0.15,                                        // seconds, after losing you for longer, before his first shot once his aim is back on you
    tokens: 3,                                              // how many may be shooting at once (machine-gunners are not counted); the Difficulty setting's MO.diffTokens takes its place: 2, 2 and 3
    mate: { range: 45, share: 0.4, near: 0.5, again: [3, 3], stop: [4, 3], go: [5, 3], sent: 3.5 },      // the squad (squad.js) as targets in a fight: how far he sees one of ours (metres); the share of his men who pick one of ours over you while both are in sight; one of ours nearer than this share of your distance is shot at first; seconds before he chooses again (at least, plus up to); on his way to you he stops for one of ours for so long, and then goes on for so long before he stops for another (the same); sent: a man whose turn it is to come in for you, or to go round (flank.js), stops for this many times less: long enough for a shot
    hunt: { notice: 20, range: 75, react: [0.6, 0.6] },     // a soldier sent after someone else (a `focus`, such as mission 5's courier): he notices you only this close (metres), sees his man this far, and takes this long (at least, plus up to) before his first shot each time he sees him again
    fall: { push: 12, base: 6, perDmg: 0.19, melee: 15, blast: [2.5, 5.5] },      // how hard the killing hit shoves the body (js/ragdoll.js, which reads 6 as a light round and 22 as a rifle round): a hit that says nothing more; a bullet: base + its damage * perDmg; a rifle butt; a blast: at its edge, plus up to this much more at its middle (metres a second)
    flinch: { k: 1, aim: 0.4, wild: 0.45, acc: 0.35, step: 0.6 },      // a hit that does not kill: how hard it moves him (1 as tuned), his aim knocked down to this (0 to 1, 0.8 to fire), for this many seconds his rounds go wild, at this much of his chance to hit; how fast it shoves him a step (metres a second, for a Thompson round)
    limp: { at: 20, speed: 0.6, clutch: 0.45 },             // leg wounds (health they took) that set him limping; how much of his speed he keeps; the share of the time he walks with a hand on the wound
    back: { hp: 0.5, stay: 12 },                           // campaign: below this share of his health a rifleman falls back to cover, once, and keeps to it for up to this many seconds
    down: { at: 45, acc: 0.7, again: 1.4, turn: 1.6 }       // leg wounds that put him on the ground (he sits up and fights on): his chance to hit and the time between his shots against standing, how fast he turns (radians a second)
  };
  const wk = (s) => (s.mg ? 'mg' : s.kind === 's' ? 's' : 'r');
  /* the skeleton in its rest pose (metres, facing +z, the soldier's left is +x): arms hang straight down and the legs
     are straight, so every limb's rest direction is -y, which is what the two-bone solver in pose() assumes */
  const J = { hips: [0, 0.97, 0], spine: [0, 1.08, 0], chest: [0, 1.26, 0], head: [0, 1.53, 0],
    lUp: [0.2, 1.45, 0], lFo: [0.2, 1.15, 0], lHa: [0.2, 0.89, 0], rUp: [-0.2, 1.45, 0], rFo: [-0.2, 1.15, 0], rHa: [-0.2, 0.89, 0],
    lTh: [0.105, 0.92, 0], lSh: [0.105, 0.495, 0], lFt: [0.105, 0.085, 0], rTh: [-0.105, 0.92, 0], rSh: [-0.105, 0.495, 0], rFt: [-0.105, 0.085, 0], gun: [-0.25, 1.0, 0.3], work: [-0.25, 1.0, 0.3] };      // (work: what moves on his weapon, the magazine or the bolt: arms.js, drill.js)
  const NAMES = Object.keys(J), PARENT = { hips: null, spine: 'hips', chest: 'spine', head: 'chest', lUp: 'chest', lFo: 'lUp', lHa: 'lFo', rUp: 'chest', rFo: 'rUp', rHa: 'rFo',
    lTh: 'hips', lSh: 'lTh', lFt: 'lSh', rTh: 'hips', rSh: 'rTh', rFt: 'rSh', gun: 'chest', work: 'gun' };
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
  EN.J = J; EN.BI = BI; EN.GS = GS;      // (read by the tests and for tuning)
  const HOLE = [0.026, -0.072, 0];          // where a fist's grip is, from the wrist (x mirrored per side)
  let matsMade = false;
  function makeMats() {                     // a darker, greyer skin than the presets, so faces don't glow under warm lamps; and the soldiers' kit (gear.js)
    if (!matsMade) { matsMade = true;
      const t = MO.bake('skin'), m = new THREE.MeshStandardMaterial({ map: t.map, normalMap: t.normal, aoMap: t.orm, roughnessMap: t.orm, metalnessMap: t.orm,
        color: MO.lin(0x8c776a), roughness: 1, metalness: 1, vertexColors: true });
      MO.patchStd(m, { wet: 0.25 }); MO.addMat('mo_skin_night', m, {}); }
    MO.gear.mats();                         // (the kit's materials for the season: gear.js makes each set once)
  }
  const rigs = {}, shadowGeo = {}, shadowMat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  /* kind: 'r' rifleman, 's' sergeant, 'f' one of ours (squad.js), 'c' a civilian (mission 5's courier); ki: which of the kind's
     loadouts he wears (gear.js). One geometry per kind, loadout, season and quality, shared by every figure that wears it; returns
     its key in rigs and shadowGeo. On Low the bevelled boxes take the plainer bevel (geo.js), the kit's round parts have fewer sides
     and its smallest details (rows of webbing, cords, laces) are left out. That plain figure is also what Medium and High draw
     for a man far enough away (plain: see Soldier.detail). */
  function rig(kind, ki, plain) {
    const lo = plain || MO.R.Q.name === 'low', key = kind + (ki || 0) + MO.gear.tag() + (lo ? 'L' : '');      // (tag: 'w' in winter, gear.js)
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
    const C = kind === 'c', K = C ? null : MO.gear.kit(kind, ki), b = new MO.Builder(), on = (n) => { b.bone = BI[n]; }, WK = !C && !!K.winter, coat = C ? MO.real.coat(EN) : null, RL = C ? !!coat : MO.real.on, face = RL && (C || K.face === 'scarf') ? MO.real.face(EN, MO.real.who(kind, ki), !C && K.side !== 'f') : null;      // (RL: he has a photo-real body, real.js; face: and a face)
    const U = C ? 'wool_khaki' : MO.gear.uniform(K), SK = 'mo_skin_night', LD = 'leather_dark', NY = WK ? 'kit_nylon_w' : 'kit_nylon', HD = WK ? 'kit_hard_w' : 'kit_hard', ST = 'steel_dark';
    const BT = C ? LD : HD, BC = C ? 1.15 : MO.gear.col(HD, K.boot);
    const TR = C ? [0.72, 0.8, 0.92] : [0.93, 0.93, 0.91];      // trousers: the civilian's dark grey under his coat; a soldier's a shade darker than his shirt
    const sph = (mat, r, x, y, z, sx, sy, sz, col, n, n2) => b.add(new THREE.SphereGeometry(r, n || 8, n2 || 6), mat, MO.xf(x, y, z, 0, 0, 0, sx, sy, sz), col);
    const box = (mat, w, h, d, x, y, z, o) => b.box(mat, w, h, d, x, y, z, Object.assign({ ch: 0 }, o || {}));
    const raw = (mat) => { const L = b.b[mat]; L[L.length - 1].raw = true; }, sat = MO.sat, lerp = MO.lerp;      // (the last part added is at its finished size: the build pass at the end leaves it alone)
    /* the parts of him that are not kit (body.js): what each is given is the builder, the bones, the quality and the cloth */
    const BD = MO.body, cx = { b: b, BI: BI, lo: lo, U: U }, HAIR = [0.24, 0.19, 0.16], PAINT = (k) => (x, y, z) => { const n = MO.vnoise(x * 34 + y * 21 + 3.3, y * 40 - z * 26 + 8.1); return n > 0.6 ? [k[0] * 0.4, k[1] * 0.46, k[2] * 0.4] : n > 0.4 ? k : [k[0] * 1.2, k[1] * 1.1, k[2] * 1.02]; };      // (camouflage paint: three colours in broad smears)

    if (C) {
      // --- the civilian: the coat to above the knee, belted, over his trousers
      Object.assign(cx, { col: 1, loose: 1.1 }); if (!RL) BD.shirt(cx);
      if (!RL) BD.skirt(cx, { hem: 0.6, top: 1.03, rx: [0.262, 0.178], rz: [0.2, 0.141], keep: 0.7, folds: 0.011, col: 1 });
      on('hips'); if (!RL) for (const y of [0.86, 0.96]) b.cyl('paint_grey', 0.0085, 0.0085, 0.006, 0.02, y, lerp(0.152, 0.2, (1.03 - y) / 0.43) + 0.008, { rx: PI / 2, seg: 8, col: 0.6 });
      if (!RL) for (const s of [-1, 1]) b.add(BD.pad({ a0: s > 0 ? 0.42 : -0.98, a1: s > 0 ? 0.98 : -0.42, y0: 0.87, y1: 0.925, rx: [0.206, 0.196], rz: [0.163, 0.158], t: 0.012, n: 6, m: 4 }), U, null, 0.85);      // lower pocket flaps
      // --- the belt, the satchel at the back of his left hip on its strap over the right shoulder
      on('spine'); b.add(BD.pad({ a0: -PI, a1: PI, y0: 1.006, y1: 1.052, rx: 0.172, rz: 0.134, t: 0.01, n: 20, m: 4, e: 0.006 }), LD, null, 1); raw(LD); box('paint_grey', 0.052, 0.04, 0.008, 0, 1.029, 0.124, { ch: 0.003, col: 0.8 });
      on('hips'); b.add(BD.soft(0.29, 0.23, 0.07, { r: 0.018, puff: 0.02, sag: 0.4, lo: lo }), LD, MO.xf(0.19, 0.9, -0.115, 0, PI - 0.75, 0), [2.6, 1.8, 1.1]); b.add(BD.soft(0.3, 0.13, 0.03, { r: 0.012, puff: 0.012, lo: lo }), LD, MO.xf(0.215, 0.95, -0.142, 0.06, PI - 0.75, 0), [2.1, 1.45, 0.9]);
      on('chest'); for (const g of [[0.0, 1], [PI, -1]]) { const L = []; for (let i = 0; i <= 6; i++) { const t = i / 6; L.push(BD.onTrunk(g[0] + g[1] * lerp(-0.62, 1.05, t), lerp(1.47, 1.05, t), 0.008 + (coat ? 0.022 * (1 - t) : 0))); } L.unshift([-0.105, coat ? 1.546 : 1.532, g[1] * 0.012]); BD.ribbon(b, LD, L, 0.032, 0.004, [2.3, 1.6, 1.0], { m: lo ? 7 : 16 }).bl = ['spine', 1.08, 1.26]; }
      // --- the collar turned down, the lapels, the buttons
      if (!RL) { b.add(MO.lathe([[0.071, 1.515], [0.079, 1.54], [0.076, 1.572], [0.072, 1.585], [0.082, 1.58], [0.1, 1.545], [0.112, 1.522], [0.106, 1.519]], lo ? 10 : 18), U, MO.xf(0, 0, -0.004, 0, 0, 0, 1, 1, 0.96), 0.8); raw(U);
      for (const s of [-1, 1]) { b.add(MO.extrude([[0, 0], [0.052, 0.1], [0.062, 0.135], [0.03, 0.15], [0.004, 0.138]], 0.004, null, 0.0015), U, MO.xf(s * 0.006, 1.375, 0.1515, -0.27, s * 0.12, 0, s, 1, 1), 0.92); raw(U); }
      for (let i = 0; i < 4; i++) { const y = 1.1 + i * 0.082, q = BD.onTrunk(0.06, y, 0.006); b.cyl('paint_grey', 0.009, 0.009, 0.006, q[0], y, q[2], { rx: PI / 2, seg: 8, col: 0.9 }); raw('paint_grey'); } }
      // --- his head, bare-faced and unshaven, and a beret: a band round it and a soft crown pulled down to one side
      if (!face) BD.head({ b: b, BI: BI, lo: lo, mat: SK, col: 1, hair: HAIR, beard: 1 }); on('head');
      b.add(new THREE.CylinderGeometry(0.0935, 0.0955, 0.026, 18, 1, true), U, MO.xf(0, 1.722, 0.001, 0.05, 0, 0, 0.99, 1, 1.17), 0.3);
      { const g = new THREE.SphereGeometry(0.13, lo ? 12 : 20, lo ? 7 : 11), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = MO.vnoise(x * 24 + 3, z * 24 + 9) - 0.5; p.setXYZ(i, x * (1 + n * 0.05), y * (y > 0 ? 0.3 : 0.24) + n * 0.02 - 0.2 * Math.max(0, x) * 0.6, z); } g.computeVertexNormals(); b.add(g, U, MO.xf(0.014, 1.747, -0.01, -0.02, 0, 0.1), 0.24); }
      b.cyl(U, 0.005, 0.004, 0.018, 0.02, 1.789, -0.016, { seg: 5, col: 0.2 });
    } else {
      // --- a soldier: the shirt tucked in under the belt, a standing collar; gear.js puts the vest over it
      Object.assign(cx, { col: 1, loose: WK ? 1.25 : 1 }); if (!RL) BD.shirt(cx); on('chest');
      if (!RL) b.add(BD.pad({ a0: -PI, a1: PI, y0: 1.512, y1: (a) => 1.585 - 0.012 * Math.max(0, Math.cos(a)), rx: [0.079, 0.068], rz: [0.074, 0.068], cz: -0.003, t: 0.009, n: lo ? 10 : 18, m: 4, e: 0.01 }), U, null, 0.86), raw(U);
      if (K.face === 'scarf' && !face) BD.head({ b: b, BI: BI, lo: lo, mat: SK, col: 1, hair: HAIR, paint: K.paint ? PAINT([0.6, 0.66, 0.5]) : null });
    }
    // --- arms and hands: bare for the civilian; gloved for a soldier, with a hard plate over the knuckles
    cx.col = 1; if (C) cx.loose = 0.75; for (const s of [1, -1]) { const n = s > 0 ? 'l' : 'r', W = J[n + 'Ha'];
      if (!RL) BD.sleeve(cx, s); on(n + 'Ha');
      if (C && RL) continue;
      if (C) { b.add(new THREE.CylinderGeometry(0.03, 0.034, 0.05, 8, 1, true), SK, MO.xf(W[0], W[1] + 0.018, W[2]), 0.8); raw(SK); BD.hand({ b: b, lo: lo, mat: SK, col: 0.8, k: 0.94 }, s); }      // (hands a shade darker than the face: weathered, and never the brightest thing on him)
      else if (WK) {      // winter: a long knit gauntlet over the cuff of the sleeve (on the forearm, its wrist end on the hand, so it bends
        //                 there), its top rolled; and wool mittens (the fingers in one bag, the thumb apart) or leather gloves
        const GM = K.mitt ? NY : HD, gw = MO.gear.col(GM, K.glove), g = (v) => [gw[0] * v, gw[1] * v, gw[2] * v], cf = MO.gear.col(NY, K.cuff || K.glove), P = lo ? 10 : 16;
        on(n + 'Fo'); b.add(MO.lathe([[0.043, -0.022], [0.049, -0.012], [0.053, 0.01], [0.057, 0.036], [0.0605, 0.066], [0.0625, 0.084], [0.0665, 0.086], [0.0695, 0.093], [0.0695, 0.103], [0.0655, 0.109], [0.058, 0.108]], P), NY, MO.xf(W[0], W[1], W[2], 0, 0, 0, 1, 1, 1.07), cf);
        { const L = b.b[NY], q = L[L.length - 1]; Object.assign(q, { bl: [n + 'Ha', W[1] - 0.006, W[1] + 0.05], ns: true, raw: true }); for (let i = 0; i < q.C.length; i += 3) { const a = Math.atan2(q.P[i] - W[0], q.P[i + 2]), k = 0.88 + 0.12 * Math.cos(a * P / 2 + q.P[i + 1] * 90); q.C[i] *= k; q.C[i + 1] *= k; q.C[i + 2] *= k; } }
        on(n + 'Ha');
        if (K.mitt) { b.add(BD.soft(0.052, 0.112, 0.094, { r: 0.022, puff: 0.004, lo: lo }), GM, MO.xf(W[0] + s * 0.002, W[1] - 0.05, W[2]), g(0.95)); raw(GM); b.add(BD.soft(0.07, 0.056, 0.092, { r: 0.024, puff: 0.004, lo: lo }), GM, MO.xf(W[0] - s * 0.022, W[1] - 0.096, W[2], 0, 0, s * 0.1), g(0.88)); raw(GM);
          b.add(BD.soft(0.028, 0.064, 0.03, { r: 0.012, puff: 0.002, lo: lo }), GM, MO.xf(W[0] - s * 0.022, W[1] - 0.05, W[2] + 0.05, 0, 0, s * 0.45), g(0.9)); raw(GM); }
        else BD.hand({ b: b, lo: lo, mat: GM, col: g(0.95), k: 1.14 }, s); }
      else { const gl = MO.gear.col(NY, K.side === 'f' ? 0x4f4636 : 0x222321), g = (v) => [gl[0] * v, gl[1] * v, gl[2] * v];
        on(n + 'Fo'); b.add(MO.lathe([[0.034, -0.024], [0.0385, -0.012], [0.0415, 0.004], [0.047, 0.02], [0.0525, 0.034], [0.055, 0.05], [0.055, 0.056], [0.052, 0.059], [0.046, 0.058]], lo ? 8 : 14), NY, MO.xf(W[0], W[1], W[2], 0, 0, 0, 1, 1, 1.07), g(0.8)); Object.assign(b.b[NY][b.b[NY].length - 1], { bl: [n + 'Ha', W[1] - 0.006, W[1] + 0.04], raw: true, ns: true });      // the glove's cuff, over the sleeve
        on(n + 'Ha'); if (!RL) BD.hand({ b: b, lo: lo, mat: NY, col: g(0.98), k: 1.1 }, s); b.bone = BI[n + 'Ha'];
        b.add(BD.soft(0.012, 0.03, 0.078, { r: 0.005, puff: 0.002, lo: lo }), HD, MO.xf(W[0] + s * 0.0225, W[1] - 0.072, W[2], 0, 0, s * -0.12), MO.gear.col(HD, K.hard, 0.85)); raw(HD); } }
    // --- legs: trousers bloused over laced boots, mud and dust climbing them from the ground (in winter the cloth there is wet and
    //     grey instead: the snow caked on it is gear.js's frost)
    Object.assign(cx, { col: TR, loose: C ? 0.8 : 1, plain: C, mud: !C, wet: WK, tuck: !C && K.legging, pad: !C && K.knee });
    for (const s of [1, -1]) { const n = s > 0 ? 'l' : 'r', x = J[n + 'Th'][0]; if (!RL) BD.trousers(cx, s);
      if (!RL) BD.boot({ b: b, BI: BI, lo: lo, mat: BT, col: BC, sole: C ? 0.5 : MO.gear.col(HD, 0x17150f), lace: C || K.legging ? null : MO.gear.col(HD, K.boot, 0.45), mud: !C, wet: WK }, s);
      if (!C && K.legging) {      // winter, ours: canvas leggings from under the knee over the boot top (the snow cakes on them), hooks up the outside
        const cr = BD.creases([{ m: 1, k: 80, p: 1.4, d: 0.004, w: 5 }, { m: -2, k: 40, p: 3, d: 0.003, w: 4 }], 7 + s), m = lo ? 9 : 16, R = [[0.455, 0.08, 0.087, 0.004, 0.55], [0.449, 0.0925, 0.1, 0.004, 0.9], [0.42, 0.092, 0.1, 0.002, 1], [0.385, 0.092, 0.1, 0, 1], [0.35, 0.095, 0.103, -0.003, 1.02], [0.315, 0.0955, 0.1035, -0.004, 1], [0.28, 0.091, 0.099, -0.004, 0.97], [0.245, 0.083, 0.091, -0.004, 1], [0.21, 0.078, 0.087, -0.003, 1], [0.175, 0.0745, 0.085, -0.001, 0.97], [0.148, 0.074, 0.087, 0.003, 0.9], [0.13, 0.072, 0.09, 0.008, 0.85], [0.122, 0.064, 0.08, 0.008, 0.5]];
        const P = (r, q, flat) => { const p = [], sh = []; for (let k = 0; k < q; k++) { const a = -PI / 2 + k / q * 2 * PI, g = flat || r[0] > 0.44 || r[0] < 0.14 ? [0, 1] : cr(a, r[0]); p.push([s * (x * s + Math.sin(a) * (r[1] + g[0])), r[0], r[3] + Math.cos(a) * (r[2] + g[0])]); sh.push(r[4] * g[1] * (1 - 0.22 * sat(-Math.sin(a)))); } return { p: p, sh: sh, b: [BI[n + 'Sh'], BI[n + 'Ft']], w: r[0] > 0.15 ? 1 : 0.85 }; };
        BD.loft(b, NY, (lo ? R.filter((r, i) => i < 2 || i % 2) : R).map((r) => P(r, m)), { col: MO.gear.col(NY, K.legging), flip: s < 0, ns: true });
        on(n + 'Sh'); if (!lo) for (const [y, r] of [[0.2, 0.077], [0.26, 0.087], [0.32, 0.096], [0.38, 0.093], [0.43, 0.093]]) { b.add(new THREE.SphereGeometry(0.0065, 6, 4), HD, MO.xf(x + s * r, y, -0.004), MO.gear.col(HD, 0x3a342c)); raw(HD); BD.cord(b, HD, [[x + s * (r + 0.004), y, -0.004], [x + s * (r - 0.001), y + 0.018, -0.026]], 0.0022, MO.gear.col(HD, 0x2a2622), 4); } } }
    // --- weapon, built around its grip (the gun bone's origin). Its grips are dark bakelite and its sling webbing (the kit's
    //     hard and nylon materials, so the figure needs no leather of its own)
    on('gun'); const g = J.gun, AC = { b: b, g: g, lo: lo, part: (w) => on(w ? 'work' : 'gun') }, SL = { mat: NY, col: MO.gear.col(NY, 0x2c2d29) };      // (what each looks like: arms.js)
    if (kind === 's') MO.arms.smg(AC, { grip: { mat: HD, col: MO.gear.col(HD, 0x2a2420) } });
    else if (!C) { MO.arms.rifle(AC, { semi: kind === 'f', sling: SL });
      if (WK && K.side === 'e') for (const [z, y, l, w, h] of [[0.29, 0.018, 0.05, 0.026, 0.044], [0.5, 0.018, 0.07, 0.026, 0.044], [-0.2, -0.024, 0.08, 0.025, 0.053]])      // winter: white tape wound round the fore-end and the butt
        b.add(new THREE.CylinderGeometry(1, 1, l, 8, 1, true), NY, MO.xf(g[0], g[1] + y, g[2] + z, PI / 2, 0, 0, w, 1, h), MO.gear.col(NY, 0xa9aaa3));
    }
    if (!C) MO.gear.dress({ b: b, J: J, lo: lo, on: on, kind: kind, BI: BI, real: RL, face: !!face }, K);
    // --- build. The rigid parts are widened about the line of their own bone: the trunk about the spine (deeper front to back,
    //     a little narrower at the ribs so the arms stand off it), the hands about the arm, the neck thicker. Done here, on the
    //     finished parts, so pockets, straps and kit stay on the surface they were placed on. Skins are already full size, and so is
    //     what gear.js marks raw (the head and its kit, built at their finished size). A bevelled box's plain stand-in for the
    //     shadow (S) is widened with it.
    const AX = { lHa: J.lUp[0], rHa: J.rUp[0] }, KX = { hips: 1.05, spine: 1.0, chest: 0.95, lHa: 1.12, rHa: 1.12 }, KZ = { hips: 1.17, spine: 1.18, chest: 1.2 };
    for (const mat in b.b) for (const q of b.b[mat]) { const nm = NAMES[q.bone]; if (nm === 'gun' || nm === 'work' || q.raw) continue; const ax = AX[nm] || 0, trunk = nm === 'chest' || nm === 'spine';
      for (let i = 0; i < q.P.length; i += 3) { let fx = KX[nm] || 1, fz = KZ[nm] || fx; if (nm === 'head') { if (q.P[i + 1] > 1.615) continue; fx = fz = 1.17; }
        q.P[i] = ax + (q.P[i] - ax) * fx; q.P[i + 2] *= fz;
        const nx = q.N[i] / fx, nz = q.N[i + 2] / fz, l = Math.hypot(nx, q.N[i + 1], nz) || 1; q.N[i] = nx / l; q.N[i + 1] /= l; q.N[i + 2] = nz / l;
        if (trunk) { const k = 1 - 0.3 * sat((Math.abs(q.P[i]) - 0.12) / 0.06) * sat((1.47 - q.P[i + 1]) / 0.07) * sat((q.P[i + 1] - 1.0) / 0.1); q.C[i] *= k; q.C[i + 1] *= k; q.C[i + 2] *= k; } }      // the flanks, under the arms, sit in shade
      if (q.S) for (let i = 0; i < q.S.length; i += 3) { let fx = KX[nm] || 1, fz = KZ[nm] || fx; if (nm === 'head') { if (q.S[i + 1] > 1.615) continue; fx = fz = 1.17; } q.S[i] = ax + (q.S[i] - ax) * fx; q.S[i + 2] *= fz; } }
    if (C) for (const q of b.b[U] || []) for (let i = 0; i < q.C.length; i += 3) { q.C[i] *= 0.6; q.C[i + 1] *= 0.5; q.C[i + 2] *= 0.42; }
    if (WK) for (const q of b.b[U]) for (let i = 0; i < q.C.length; i += 3) { const x = q.P[i], y = q.P[i + 1], z = q.P[i + 2];      // winter: the cloth stained in big blotches over its own pattern, and
      const k = (K.tone || 1) * (1 - 0.26 * MO.smooth(0.5, 0.74, MO.vnoise(x * 5.3 + z * 3.1 + 2.2, y * 4.7 - z * 2.9 + 7.7)));      // worn darker if the loadout says (the greatcoat is grey: gear.js)
      q.C[i] *= k; q.C[i + 1] *= k; q.C[i + 2] *= k; }      // tint: the khaki wool darkened to a brown overcoat
    // a part marked bl: [bone, y0, y1] is shared with that bone below y1 (all of it below y0): a vest bends with the body
    for (const mat in b.b) for (const q of b.b[mat]) if (q.bl) { const c = q.P.length / 3, W = new Float32Array(c); for (let i = 0; i < c; i++) W[i] = MO.smooth(q.bl[1], q.bl[2], q.P[i * 3 + 1]); q.W = W; q.bone2 = BI[q.bl[0]]; }
    // a point with no normal (the tip of a cord) takes its triangle's: with none it was drawn as a black speck in a white glow
    for (const mat in b.b) for (const q of b.b[mat]) for (let i = 0; i < q.N.length; i += 3) if (Math.abs(q.N[i]) + Math.abs(q.N[i + 1]) + Math.abs(q.N[i + 2]) < 0.5) { const t = i - i % 9, P = q.P, u = [0, 1, 2].map((h) => P[t + 3 + h] - P[t + h]), v = [0, 1, 2].map((h) => P[t + 6 + h] - P[t + h]), x = u[1] * v[2] - u[2] * v[1], y = u[2] * v[0] - u[0] * v[2], z = u[0] * v[1] - u[1] * v[0], l = Math.hypot(x, y, z); q.N[i] = l ? x / l : 0; q.N[i + 1] = l ? y / l : 1; q.N[i + 2] = l ? z / l : 0; }
    const geos = {}, col0 = MO.gear.col, real = C ? coat && coat.lod : RL ? MO.real.body(EN, { cut: WK, tone: 0.92 * (WK ? K.tone || 1 : 1), wet: WK, boot: col0(null, K.boot, 1.5), glove: col0(null, K.side === 'f' ? 0x4f4636 : 0x222321, 1.3), frost: WK ? (q) => MO.gear.frost(q, K.frost) : null }) : null;      // (the photo-real body in its three sizes: real.js)
    if (real) { const g = geos[C ? coat.mat : 'real_' + U] = real[lo ? 1 : 0]; g.userData.thin = real[2]; }
    if (face) { const g = geos[face.mat] = face.lod[lo ? 1 : 0]; g.userData.thin = face.lod[2]; }
    /* The figure's shadow is cast by one stand-in, not by its meshes: the bigger parts merged (positions and bone weights only),
       drawn once in the shadow pass (layer 2, which only the sun's shadow camera sees) and hidden beyond the tier's figShadow
       distance. Small things (straps, buttons, pouches, what is under 12 cm, what gear.js marks ns) are left out of it, and a
       bevelled box casts as a plain box. */
    { let n = 0; const big = [];
      for (const mat in b.b) for (const q of b.b[mat]) { if (q.ns || q.P.length <= 108) continue; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9;
        for (let i = 0; i < q.P.length; i += 3) { const x = q.P[i], y = q.P[i + 1], z = q.P[i + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
        if (Math.max(x1 - x0, y1 - y0, z1 - z0) < 0.12) continue; const S = q.SH ? q.SH.P : q.S && !q.W ? q.S : q.P; big.push([q, S]); n += S.length / 3; }
      const RG = [real && real[2], face && face.lod[2]].filter(Boolean); for (const g of RG) n += g.index.count;      // (a little inside the body it is the shadow of, or it shades it)
      const P = new Float32Array(n * 3), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4); let o = 0;
      for (const g of RG) { const A = g.attributes; for (let i = 0; i < g.index.count; i++, o++) { const j = g.index.getX(i); for (let h = 0; h < 3; h++) P[o * 3 + h] = A.position.array[j * 3 + h] - A.normal.array[j * 3 + h] * 0.016; for (let h = 0; h < 4; h++) { si[o * 4 + h] = A.skinIndex.array[j * 4 + h]; sw[o * 4 + h] = A.skinWeight.array[j * 4 + h]; } } }
      for (const [q0, S] of big) { const c = S.length / 3, q = q0.SH || q0; P.set(S, o * 3); for (let i = 0; i < c; i++) { const w = q.W && S === q.P ? q.W[i] : 1; si[(o + i) * 4] = q.VB ? q.VB[i] : q.bone; sw[(o + i) * 4] = w; if (w < 1) { si[(o + i) * 4 + 1] = q.VB ? q.V2[i] : q.bone2; sw[(o + i) * 4 + 1] = 1 - w; } } o += c; }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
      g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 2.2); shadowGeo[key] = BD.weld(g); }
    for (const mat in b.b) { const L = b.b[mat]; let n = 0; L.forEach((q) => { n += q.P.length / 3; });
      const geo = b.merged(mat, false), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4); let o = 0;
      L.forEach((q) => { const c = q.P.length / 3; for (let i = 0; i < c; i++) { const w = q.W ? q.W[i] : 1; si[(o + i) * 4] = q.VB ? q.VB[i] : q.bone; sw[(o + i) * 4] = w; if (w < 1) { si[(o + i) * 4 + 1] = q.VB ? q.V2[i] : q.bone2; sw[(o + i) * 4 + 1] = 1 - w; } } o += c; });
      geo.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
      if (WK && MO.gear.SNOWY[mat]) { const fr = new Float32Array(n); let f = 0; L.forEach((q) => { const a = MO.gear.frost(q, K.frost); fr.set(a, f); f += a.length; }); geo.setAttribute('aSnow', new THREE.BufferAttribute(fr, 1)); }      // winter: the snow on him (gear.js)
      geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 2.2); geos[mat] = BD.weld(geo); }
    rigs[key] = geos;
  }
  /* the figure once more for a man further off than figThin metres (MO.body.thin), made with the rig, before play */
  const thins = {}, CELL = 0.035;
  const thinOf = (key) => { if (!thins[key]) { const o = thins[key] = {}; for (const mat in rigs[key]) o[mat] = rigs[key][mat].userData.thin || MO.body.thin(rigs[key][mat], CELL, BI.gun); } return thins[key]; };
  const dressed = {};
  function makeBody(kind) {
    const group = new THREE.Group(), bones = {}, list = [];
    NAMES.forEach((n) => { const bn = new THREE.Bone(); bn.name = n; bones[n] = bn; list.push(bn); });
    NAMES.forEach((n) => { const p = PARENT[n], j = J[n]; if (p) { bones[p].add(bones[n]); bones[n].position.set(j[0] - J[p][0], j[1] - J[p][1], j[2] - J[p][2]); } else { group.add(bones[n]); bones[n].position.set(j[0], j[1], j[2]); } });
    group.updateMatrixWorld(true); const sk = new THREE.Skeleton(list), kits = MO.gear.KITS[kind], ki = kits ? MO.gear.pick(kind) : 0;
    const lo = MO.R.Q.name === 'low', add = (key, hide, far, spare) => { const geos = rigs[key], fg = rigs[far || key], tg = thinOf(far || key);
      for (const mat in geos) { const m = new THREE.SkinnedMesh(geos[mat], MO.mat(mat)); if (m.material.userData.live) m.onBeforeRender = m.material.userData.live; m.userData.fine = geos[mat]; m.userData.plain = fg[mat] || geos[mat]; m.userData.thin = tg[mat] || m.userData.plain; if (spare) m.userData.spare = true; m.castShadow = false; m.receiveShadow = true; m.bind(sk, new THREE.Matrix4()); m.frustumCulled = true; if (hide) m.visible = false; group.add(m); }
      const sh = new THREE.SkinnedMesh(shadowGeo[key], shadowMat); sh.castShadow = true; sh.layers.set(2); sh.bind(sk, new THREE.Matrix4()); if (hide) sh.visible = false; group.add(sh); return sh; };
    const sh = add(rig(kind, ki), false, lo ? null : rig(kind, ki, true));
    // The first figure of a kind (the one the loading screen draws while the shaders are built: see main.js) also carries every
    // other loadout of his kind, hidden. The warm-up draws what is hidden too, so every loadout is on the graphics card before play
    // starts, and the first time a man in a new loadout comes round a corner nothing is sent to it.
    if (kits && !dressed[kind + MO.gear.tag()]) { dressed[kind + MO.gear.tag()] = true; for (let i = 0; i < kits.length; i++) { if (i !== ki) add(rig(kind, i), true); if (!lo) add(rig(kind, i, true), true, null, true); } }      // (per season: a winter mission's are the winter ones)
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

  /* THE FEET (25 December 2026). A foot that is down stays where it landed, on the ground and not on him: he moves and turns over it until it
     has to leave. Moving, the two take turns by a clock that runs with the ground he really covers (u: 0 it lands, b it leaves, 1 it
     lands again), each step going to where he will be by then; standing, a foot steps only when he has turned, raised his weapon or knelt
     so far that it is out of place, one after the other. The sole rolls: down on the heel, off the toe, the point it rolls on held still.
     Until then the feet were hung on the body: they skated 47 cm when he turned on the spot and 55 when he stopped, and a crouched man
     slid along on one knee without a step. Numbers in metres, seconds and radians; how far, how high and how long a foot is down at each speed
     are as measured from people walking and running. */
  const WALK = MO.TUNE.walk = {
    stride: 1.1,                       // a full stride (two steps) is this times the root of his speed
    down: [0.6, 0.36, 0.29],           // the share of a stride a foot is on the ground: walking, running (3.6 m/s), sprinting (5.6)
    lift: [0.05, 0.25, 0.33],          // how high the ankle swings through, over and above its roll: the same three
    bob: [0.016, -0.03, -0.034],       // the hips highest over the foot when he walks, lowest over it when he runs
    step: 0.24, off: 0.13, turn: 0.55, // standing: seconds a step takes; how far out of place, and how far turned, before a foot moves
    creep: 0.6                         // the height of the hips, crouched and moving (kneeling they are at 0.53)
  };
  const BL0 = (K, aim, st, c) => K.blade[0] * aim * st + 0.18 * aim * c;      // how far his hips are turned to his right behind his weapon
  const BALL = [0.075, 0.13], HEEL = [0.082, -0.06], AT = [0, 0];      // the points the sole rolls on, below the ankle and along the foot
  /* the ankle when the sole is turned p (toe down positive) about the ball or the heel: how far along the foot from where it is flat, and how high */
  function rolled(p) { const s = Math.sin(p), c = Math.cos(p), y = p > 0 ? BALL[0] : HEEL[0], z = p > 0 ? BALL[1] : HEEL[1]; AT[0] = z + y * s - z * c; AT[1] = 0.085 - y + y * c + z * s; return AT; }
  const newFoot = () => ({ down: true, x: 0, z: 0, yaw: 0, p: 0, q: 0, x0: 0, y0: 0, z0: 0, yaw0: 0, p0: 0, ax: 0, ay: 0.085, az: 0, dur: 0.24, h: 0.07 });
  const newGait = () => ({ px: NaN, pz: 0, vx: 0, vz: 0, ox: 0, oz: 0, sx: 0, sz: 0, dx: 0, dz: 1, u: Math.random(), on: false, mv: 0, hip: 0, back: false, c: 0, a: 0, cT: 0, aT: 0, lag: 0, f: [newFoot(), newFoot()] });      // f: left, right

  const smart = () => !!MO.flank && !MO.mp;      // the campaign's men act on what they know and look after themselves (flank.js is only loaded there; Warzone's practice men stay as they were)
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
  const MZ = new THREE.Vector3(), MUZ = { r: [0.024, 0.81], s: [0.035, 0.42] };      // (how high over the grip and how far ahead of it each weapon's muzzle is: arms.js)
  EN.muzzle = (s) => { const m = MUZ[s.kind === 's' ? 's' : 'r']; return MZ.set(0, m[0], m[1]).applyMatrix4(s.b.gun.matrixWorld); };
  /* what you see of a shot: k its size (F.flash), n its smoke. Drawn once he is posed (the end of pose()), because the kick lifts the barrel at once
     and the flash hung in the air under it */
  EN.flash = (s, dx, dy, dz, k, n) => { s.shot = [dx, dy, dz, k, n]; };
  const showShot = (s) => { const o = s.shot, d = _v[3].set(o[0], o[1], o[2]); s.shot = null; if (!s.mg) { s.group.updateMatrixWorld(true); d.set(0, 0, 1).transformDirection(s.b.gun.matrixWorld); }
    const q = s.muzzle ? s.muzzle() : EN.muzzle(s); MO.fx.light(q.x + d.x * 0.15, q.y + d.y * 0.15, q.z + d.z * 0.15, [1, 0.62, 0.3], 7, 14, 0.07); MO.fx.flash(q.x, q.y, q.z, d.x, d.y, d.z, o[3], o[4]); };
  const JO = { aim: false, run: false, face: 0, crouch: false }, FO = { aim: false, face: 0, crouch: false };
  class Soldier {
    constructor(kind, x, z, o) {
      o = o || {}; this.kind = kind; this.x = x; this.z = z; this.h = o.face || 0; this.hp = T.hp[kind] || T.hp.r; this.alive = true;
      this.mg = !!o.mg; this.hold = this.mg; this.arc = o.arc || 1.15; if (this.mg) this.hp = T.hp.mg;
      this.cover = null; this.duck = 0; this.wantDuck = false; this.noLosT = 0; this.nade = !this.mg && Math.random() < 0.65 ? 1 : 0;
      this.state = o.state || (o.path ? 'patrol' : 'idle'); this.post = { x: x, z: z, face: o.face || 0, drowsy: o.drowsy || 0, part: o.part }; this.route = o.path || null; this.ri = 0; this.wait = o.lag || 0;
      this.aware = 0; this.seen = { x: 0, z: 0, t: -99 }; this.path = null; this.pi = 0; this.repath = 0; this.speed = 0; this.ph = Math.random() * 6; this.ph0 = Math.random() * 6; this.gt = null; this.aim = 0; this.crouch = 0; this.wantCrouch = false;
      this.fireT = 1 + Math.random() * 1.5; this.burst = 0; this.tok = false; this.think = Math.random() * 0.2; this.strafeT = 2 + Math.random() * 3; this.flinch = 0; this.deadT = 0; this.vx = 0; this.vz = 0; this.kill = null; this.rag = null; this.los = false; this.sawT = -99; this.first = true; this.shoutT = 0; this.searchT = 0; this.pitch = 0; this.noPathT = 0; this.stT = 0; this.stD = 0; this.stN = 0; this.stAt = -99;
      this.y = o.perch !== undefined ? o.perch : MO.phys.floor(x, 0, z, 0.2);        // feet height: the ground, or a low raised floor such as a bridge deck
      /* perch: he stands on a floor the path grid knows nothing about (the belfry of mission 5) at that height, and stays there: he
         turns, looks and fights, but never walks. focus: someone else he is sent to kill (an object with x, y, z, ay (where to
         aim), live, hit(by, weapon) and shotAt(by), and optionally from(soldier): false where he may not shoot at it from): while it
         lives he hunts it, not you, unless you come close or hurt him. */
      this.goT = 0; this.stopT = T.mate.stop[0] + Math.random() * T.mate.stop[1];      // (until goT he does not stop for one of ours either: he has done that for long enough)
      this.onto = 0;      // (until then he does not stop for one of ours: he is coming round something to get at you, mission 3)
      this.mk = null; this.mkT = 0; this.mkPick = false;      // one of ours he may shoot at instead of you (see the top of this file)
      this.perch = o.perch; this.focus = o.focus || null; this.fLos = false; this.hunting = false; if (o.perch !== undefined) this.nade = 0;
      /* how a hit moves him (react(), added in pose()): rx holds twelve damped springs, angle then speed (trunk pitch, roll, turn;
         head pitch, roll, turn; hips pitch, roll; weapon pitch, turn; hips dropped, in metres; spare); sv a shove (metres a second, the
         world's frame) that he steps with. Leg wounds (legD, health each leg took) make him limp (limp 0 to 1 toward the side limpS, +1
         his left) and then put him on the ground (downT: seconds since he went down, -1 standing). */
      this.rx = new Float32Array(24); this.svx = 0; this.svz = 0; this.stagK = 0; this.hitT = -99; this.hitN = 0; this.wildT = 0; this.warnT = -99; this.warnB = false; this.legD = [0, 0]; this.limp = 0; this.limpS = 1; this.clutch = 0; this.clutchT = 0; this.clutchN = 0; this.downT = -1; this.pooled = false;
      this.job = ''; this.dazeT = this.rushT = this.windT = 0; this.runTo = null; if (MO.jobs) MO.jobs.give(this, o);      // (jobs.js: the campaign's officers, grenadiers and runners)
      const body = makeBody(kind); this.group = body.group; this.ki = body.kit; this.b = body.b; if (MO.jobs) MO.jobs.given(this); this.sh = body.shadow; this.group.position.set(x, this.y, z); this.group.rotation.y = this.h; MO.R.scene.add(this.group);
      if (this.mg) this.b.gun.scale.setScalar(0.001);        // his hands are on the nest's gun, not a rifle of his own
      const tall = 0.965 + Math.random() * 0.07, wide = tall * (0.97 + Math.random() * 0.075); this.group.scale.set(wide, tall, wide);      // no two quite the same height and girth
    }
    /* low cover near him: hidden from the player kneeling, a clear view standing; the best of a dozen tries, or null: the near
       one at a fair range that (campaign) no mate has. Without a line to you he goes by where he last saw or heard you,
       whatever he was given. back: a way out for a badly hurt man: further from you than he is, hidden, seeing or not. */
    findCover(px, pz, ey, back) {
      const camp = smart();
      if (camp && !this.los) { px = this.seen.x; pz = this.seen.z; ey = MO.phys.floor(px, this.y, pz, 0.2) + 1.45; }
      const now = Math.hypot(this.x - px, this.z - pz); let best = null, bc = 1e9;
      /* falling back, only the half that leads away from you is tried, and well: few spots will do, and a man who found none at his first look had walked on
         towards you by the next, out of reach of them all */
      const off = Math.atan2(this.x - px, this.z - pz);
      for (let k = 0; k < (back ? 240 : 12); k++) { const a = back ? off + (Math.random() - 0.5) * 3 : Math.random() * 6.283, r = 1.5 + Math.random() * (back ? 8.5 : 6.5), x = this.x + Math.sin(a) * r, z = this.z + Math.cos(a) * r;
        if (!MO.phys.walkable(x, z)) continue; const dd = Math.hypot(x - px, z - pz); if (dd < 7 || dd > (back ? 45 : 34)) continue;
        if (back && dd < now + 1.5) continue;
        let c = r + (back ? 0 : Math.abs(dd - 16) * 0.3);
        if (camp) for (const o of EN.list) if (o !== this && o.alive && Math.hypot(x - (o.cover ? o.cover.x : o.x), z - (o.cover ? o.cover.z : o.z)) < 1.6) c += 5;
        if (c >= bc) continue;      // (the lines of sight cost the most, so only a spot that would win is tried)
        if (camp && MO.phys.blocked(x, this.y, z, 0.3, 0.6)) continue;      // (the walking map is in squares, so the skin of a wall can count as ground: from in there nobody is seen, and he stood against your side of it)
        if (MO.phys.los(x, this.y + 0.62, z, px, ey, pz) || !back && !MO.phys.los(x, this.y + 1.5, z, px, ey, pz)) continue;
        if (back) { const ux = -(z - pz) / dd * 0.4, uz = (x - px) / dd * 0.4; if (MO.phys.los(x + ux, this.y + 0.62, z + uz, px, ey, pz) || MO.phys.los(x - ux, this.y + 0.62, z - uz, px, ey, pz)) continue; }      // (well behind it, not at its edge: he stops a little short or wide)
        if (back) { const way = MO.phys.path(this.x, this.z, x, z); if (!way) continue; let len = 0, ax = this.x, az = this.z; for (const w of way) { len += Math.hypot(w.x - ax, w.z - az); ax = w.x; az = w.z; } if (len > r * 1.5 + 3) continue; }      // (not a spot that looks near but is a long way round)
        bc = c; best = { x: x, z: z }; }
      return best;
    }
    /* campaign: where a hit (or a mate's fall) tells him you are. His own eyes first; else what he heard (your gun, a few
       metres out, as for any shot: below) or felt: the way the round came. Never your true place through a wall. */
    heard(dx, dz, w) {
      const P = MO.player;
      if (!smart() || this.los || w.kind === 'melee') return { x: P.pos.x, z: P.pos.z };
      if (w.gun && w.kind !== 'blast') return { x: P.pos.x + (Math.random() - 0.5) * 6, z: P.pos.z + (Math.random() - 0.5) * 6 };
      if (MO.time - this.seen.t < 6) return { x: this.seen.x, z: this.seen.z };
      if (w.kind === 'blast') return { x: w.x === undefined ? this.x - dx : w.x, z: w.z === undefined ? this.z - dz : w.z };
      const l = Math.hypot(dx, dz) || 1; return { x: this.x - dx / l * 14, z: this.z - dz / l * 14 };
    }
    goTo(x, z) {
      if (MO.time < this.noPathT || this.perch !== undefined || this.downT >= 0) return;        // nowhere to go a moment ago: don't search again every frame (and a man on a perch, or on the ground with his legs shot, never walks)
      this.path = MO.phys.path(this.x, this.z, x, z); this.pi = 0; this.repath = 0.8 + Math.random() * 0.5; if (!this.path) this.noPathT = MO.time + 1 + Math.random(); }
    /* stay: he keeps his post, and stands ready there facing it (see `stays`, above EN.shout) */
    alert(x, z, hard, stay) { if (!this.alive) return; this.stay = !!stay; this.seen.x = x; this.seen.z = z; this.seen.t = MO.time; if (hard || this.state === 'combat') { if (this.state !== 'combat') { this.state = 'combat'; this.first = true; this.fireT = (T.react[0] + Math.random() * T.react[1]) * (this.sharp ? 0.6 : 1); this.path = null; } } else if (this.state !== 'combat') { this.state = 'alert'; if (stay) this.path = null; else this.goTo(x, z); this.searchT = 9; } }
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
        EN.kills++; if (MO.jobs) MO.jobs.fell(this); MO.audio && MO.audio.play('enemy_down', { x: this.x, y: 1, z: this.z, vol: 0.9 }); MO.emit('kill', this, head);
        if (Math.random() < 0.55) EN.drop(this.x, this.z, this.perch !== undefined && Math.abs(this.y - P.pos.y) > 1.6 ? 0 : this.y); if (!silent) { const at = this.heard(dx, dz, w); EN.shout(this.x, this.z, 22, at.x, at.z); } return true; }
      this.react(zone, dx, dz, dmg, w);
      if (zone === 'legL' || zone === 'legR') this.legHit(zone === 'legL' ? 0 : 1, dmg);
      const at = this.heard(dx, dz, w); this.alert(at.x, at.z, true); this.fireT = Math.max(this.fireT, T.stagger); EN.shout(this.x, this.z, 26, at.x, at.z); return false;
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
    /* a grenade at a place 9 to 26 m off where you still are, if nothing is in the way of the throw. It is thrown at the floor you stand on
       (until 24 December 2026 at the ground under it, so on The Battery's roof none could ever reach you). True: he let it go */
    lob(tx, tz) {
      const P = MO.player; let td = Math.hypot(tx - this.x, tz - this.z); if (!(td > 9 && td < 26 && (smart() || Math.hypot(P.pos.x - tx, P.pos.z - tz) < 4.5))) return false;      // (campaign: he throws at where he saw you, and you may well have left)
      const a = Math.random() * 6.283, r = 1.5 * Math.sqrt(Math.random()), dx = tx - this.x, dz = tz - this.z;      // two metres long and not exact: a grenade rolls about two more, and you should be able to get away from it
      tx += dx / td * 2 + Math.cos(a) * r; tz += dz / td * 2 + Math.sin(a) * r; td = Math.hypot(tx - this.x, tz - this.z);
      const T = MO.clamp(td / 11, 1.0, 1.9), y0 = this.y + 1.6, vx = (tx - this.x) / T, vy = (MO.phys.floor(tx, P.pos.y, tz, 0.2) + 0.2 - y0) / T + 4.9 * T, vz = (tz - this.z) / T;
      let ax = this.x, ay = y0, az = this.z;        // (a house, a high wall): follow the arc in eight steps
      for (let k = 1; k <= 7; k++) { const t = T * k / 8, bx = this.x + vx * t, by = y0 + vy * t - 4.9 * t * t, bz = this.z + vz * t, l = Math.hypot(bx - ax, by - ay, bz - az);
        if (MO.phys.ray(ax, ay, az, (bx - ax) / l, (by - ay) / l, (bz - az) / l, l, hit, true)) { this.noLosT = 0.8; this.windT = 0; return false; } ax = bx; ay = by; az = bz; }        // try again in a moment, from wherever he is by then
      if (MO.drill && MO.drill.busy(this)) return false;      // (both hands full: drill.js)
      if (MO.jobs && !MO.jobs.wind(this)) return false;        // he is holding it up (jobs.js)
      if (!MO.actions.launch(this.x, y0, this.z, vx, vy, vz, 3.4, true)) return false;
      this.nade--; EN.nadeAt = MO.time + (13 + Math.random() * 9) / (MO.diffK || 1); this.flinch = 0.6; MO.audio && MO.audio.play('cloth', { x: this.x, y: 1.5, z: this.z, vol: 1 }); return true;
    }
    update(dt) {
      const P = MO.player, b = this.b, px = P.pos.x, pz = P.pos.z, dx = px - this.x, dz = pz - this.z, d = Math.hypot(dx, dz);
      if (!this.alive) { this.deadT += dt; this.pose(dt, 0, d); if (!this.pooled && this.rag && (this.rag.asleep || this.rag.t > 3)) { this.pooled = true; MO.wounds && MO.wounds.settle(this); } return; }      // (once he lies still the blood pools under him)
      // --- senses, a few times a second
      this.think -= dt;
      if (this.think <= 0) { this.think = 0.14 + Math.random() * 0.06;
        const fx = Math.sin(this.h), fz = Math.cos(this.h), dot = d > 0.01 ? (dx * fx + dz * fz) / d : 1;
        const range = (this.state === 'combat' ? 70 : this.mg ? 50 : 34) * (P.proneK > 0.5 ? 0.38 : P.crouchK > 0.5 ? 0.62 : 1) * (1 + 0.5 * P.noise) * (this.state === 'combat' || !this.post || !this.post.drowsy || P.crouchK <= 0.5 && P.proneK <= 0.5 ? 1 : this.post.drowsy);      // (drowsy: a post where a man kept low is to have a chance, 0 to 1 of the usual distance and speed of noticing, and none at all close behind his back)
        const inArc = !this.hold || d < 2.5 || Math.abs(MO.angDiff(this.post.face, Math.atan2(dx, dz))) < this.arc;
        const fight = this.state === 'combat', Fo = this.focus, hunt = !!(Fo && Fo.live) && !fight;
        if (hunt) { const fd = Math.hypot(Fo.x - this.x, Fo.z - this.z), ey = this.y + 1.55 - this.crouch * 0.5 - this.low();      // his eyes on the man he is after: chest, else head
          const fl = fd < T.hunt.range && (MO.phys.los(this.x, ey, this.z, Fo.x, Fo.ay, Fo.z) || MO.phys.los(this.x, ey, this.z, Fo.x, Fo.ay + 0.4, Fo.z)) && (!Fo.from || Fo.from(this));      // (from: the mission may say where he may shoot from; elsewhere he keeps closing in)
          if (fl && !this.fLos) this.fireT = Math.max(this.fireT, T.hunt.react[0] + Math.random() * T.hunt.react[1]);
          this.fLos = fl; }
        else this.fLos = false;
        const dark = d > 9 && (this.state === 'patrol' || this.state === 'idle') && MO.missions.current.shade;      // (shade: a part of a mission's map where a man who isn't looking for you doesn't make you out: the woods before The Château)
        let see = P.alive && inArc && !(!fight && d > 5 && MO.time < EN.glareT) && !(dark && dark(px, pz)) && d < (hunt ? Math.min(range, T.hunt.notice) : range) && (dot > (fight ? -0.3 : 0.25) || d < 2.5 && !(this.post && this.post.drowsy && !fight && dot < 0 && P.crouchK > 0.5)) && firstClear(this.x, this.y + 1.55 - this.crouch * 0.5 - this.duck * 0.4 - this.low(), this.z, SIGHT, null);
        if (see && (MO.mission.state === 'intro' || MO.mission.state === 'cine') && !fight) see = false;     // nobody notices you during the opening title (or the film before it: cine.js)
        if (see) this.sawT = MO.time;
        this.los = see || fight && MO.time - this.sawT < T.losHold;      // one glimpse holds him on you for a moment (see the top of this file)
        if (see) { this.seen.x = px; this.seen.z = pz; this.seen.t = MO.time;
          if (this.state !== 'combat') { this.aware += (0.14 + 0.06) * (2.6 / Math.max(0.35, d / 9)) * (P.proneK > 0.5 ? 0.3 : P.crouchK > 0.5 ? 0.55 : 1) * (1 + P.noise) * (this.post && this.post.drowsy && (P.crouchK > 0.5 || P.proneK > 0.5) ? this.post.drowsy : 1); if (this.aware >= 1) { this.alert(px, pz, true); if (MO.tells) MO.tells.start(this, 1); if (EN.shout(this.x, this.z, 30, px, pz) && MO.tells && !this.sharp) MO.tells.point(this); MO.emit('spotted', this); } } }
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
      // --- where he takes you to be: in the campaign, without a line to you, the last place he saw or heard you
      const know = this.los || !smart(), kx = know ? px : this.seen.x, kz = know ? pz : this.seen.z, toYou = know ? Math.atan2(dx, dz) : Math.atan2(kx - this.x, kz - this.z);
      // --- decide where to go
      let tx = this.x, tz = this.z, run = false, face = this.h, wantAim = false; this.wantCrouch = false; this.wantDuck = false;
      const Fo = this.focus, hunt = this.hunting = !!(Fo && Fo.live) && this.state !== 'combat', fd = hunt ? Math.hypot(Fo.x - this.x, Fo.z - this.z) : 0;
      if (this.seek && (hunt || this.state !== 'alert')) MO.flank.found(this);
      if (hunt) { run = true; this.cover = null;
        if (this.fLos) { this.path = null; wantAim = true; face = Math.atan2(Fo.x - this.x, Fo.z - this.z); this.wantCrouch = this.kind !== 's' && fd > 12; }      // in sight: stop, aim (a rifleman kneels for a long shot)
        else { this.repath -= dt; if (!this.path || this.repath <= 0) this.goTo(Fo.x, Fo.z); if (this.perch !== undefined) face = Math.atan2(Fo.x - this.x, Fo.z - this.z); } }      // out of sight: after him (he moves, so a new route every second or so)
      else if (this.hold) {
        this.path = null; this.wantCrouch = true; face = this.post.face;
        if (this.state === 'combat') {
          if (this.los) { wantAim = true; face = Math.atan2(dx, dz); }
          else if (d < 6.5 && (know || P.noise > 0.3 || Math.hypot(kx - this.x, kz - this.z) < 6.5) || MO.time - this.hitT < 0.3) { this.hold = this.mg = false; this.b.gun.scale.setScalar(1); }       // you are on top of him, or hitting him, from outside his arc: he leaves the gun
          else if (MO.time - this.seen.t > 20) { this.state = 'idle'; this.aware = 0; } }
        else if (this.state === 'alert') { this.searchT -= dt; if (this.searchT <= 0) { this.state = 'idle'; this.aware = 0; } }
      }
      else if (this.state === 'patrol') { if (this.wait > 0) this.wait -= dt; else { const w = this.route[this.ri]; if (Math.hypot(w[0] - this.x, w[1] - this.z) < 0.8) { this.ri = (this.ri + 1) % this.route.length; this.wait = 1.5 + Math.random() * 2; this.path = null; } else if (!this.path) this.goTo(w[0], w[1]); } }
      else if (this.seek && (FO.face = face, FO.aim = false, MO.flank.look(this, dt, FO))) { face = FO.face; wantAim = FO.aim; }      // (flank.js: he looks for you)
      else if (this.state === 'alert') { if (this.dash) run = true; if (this.perch !== undefined || this.stay) face = Math.atan2(this.seen.x - this.x, this.seen.z - this.z); this.searchT -= dt; if (this.searchT <= 0) { this.state = this.route ? 'patrol' : 'idle'; this.path = null; if (!this.route) this.goTo(this.post.x, this.post.z); this.aware = 0; } else if (!this.path && !this.stay && Math.hypot(this.seen.x - this.x, this.seen.z - this.z) > 2) this.goTo(this.seen.x, this.seen.z); }
      else if (this.state === 'combat') { run = true;
        const back = this.job === 'officer', near = back ? 16 : this.kind === 's' ? 7 : 13, far = back ? 26 : this.kind === 's' ? 15 : 30, cv = this.cover;
        // --- you dropped out of sight a moment ago and he knows where: a grenade to flush you out
        if (this.nade > 0 && MO.time > EN.nadeAt && this.noLosT > 2.2 && MO.time - this.seen.t < 6 && !(cv && cv.up) && MO.mission.state === 'play' && P.alive) {
          this.lob(this.seen.x, this.seen.z); }
        if (cv && (MO.time > cv.until || know && (d < 5.5 || Math.hypot(cv.px - px, cv.pz - pz) > 6))) this.cover = null;       // time is up, you are close, or you have moved round him (as far as he can tell)
        /* a badly hurt rifleman falls back, once, to something solid further from you (campaign; not an officer, a man on
           his charge or anyone the mission has sent) */
        if (smart() && !this.fell && this.kind === 'r' && this.hp < T.hp.r * T.back.hp && this.job !== 'officer' && !(this.rushT > MO.time) && Math.hypot(kx - this.x, kz - this.z) >= 5.5 && !this.runTo && !this.climb && !(this.onto > MO.time) && this.perch === undefined && this.downT < 0 && MO.time > (this.backT || 0) && MO.time - this.seen.t < 8) {
          this.backT = MO.time + 0.7; const c = this.findCover(px, pz, P.pos.y + P.eye - 0.15, true);
          if (c) { this.fell = true; if (this.role) MO.flank.drop(this, true); this.cover = { x: c.x, z: c.z, px: kx, pz: kz, until: MO.time + T.back.stay, t: 2, up: false, back: true }; this.path = null; this.noPathT = 0; this.goTo(c.x, c.z); } }
        if (this.cover) { const c = this.cover; face = toYou;
          if (Math.hypot(c.x - this.x, c.z - this.z) > (c.back ? 0.47 : 0.7)) { if (!this.path) this.goTo(c.x, c.z); wantAim = this.los && !c.back; if (c.back) this.mk = null; }
          else { this.path = null; c.t -= dt; if (c.t <= 0) { c.up = !c.up; c.t = c.up ? 1.8 + Math.random() * 2.2 : 1.2 + Math.random() * 2; }
            this.wantCrouch = this.wantDuck = !c.up; wantAim = c.up; } }
        else if (this.los) { wantAim = true; face = Math.atan2(dx, dz); this.strafeT -= dt; if (this.role) MO.flank.drop(this, true);
          if (d > far) { this.repath -= dt; if (!this.path || this.repath <= 0) this.goTo(px, pz); }
          else if (d < near * 0.5 && this.kind !== 's') { if (!this.path) { const a = Math.atan2(-dx, -dz) + (Math.random() - 0.5); this.goTo(this.x + Math.sin(a) * 6, this.z + Math.cos(a) * 6); } }
          else if (this.strafeT <= 0) { this.strafeT = 2.5 + Math.random() * 3.5;
            const c = this.perch === undefined && Math.random() < (this.kind === 's' ? 0.35 : 0.7) ? this.findCover(px, pz, P.pos.y + P.eye - 0.15) : null;
            if (c) { this.cover = { x: c.x, z: c.z, px: px, pz: pz, until: MO.time + 9 + Math.random() * 8, t: 0.3, up: false }; this.goTo(c.x, c.z); }
            else { const s = Math.random() < 0.5 ? 1 : -1, a = Math.atan2(dx, dz) + s * PI / 2, r = 2 + Math.random() * 4; const gx = this.x + Math.sin(a) * r, gz = this.z + Math.cos(a) * r; if (MO.phys.walkable(gx, gz)) this.goTo(gx, gz); this.crouchPick = Math.random() < 0.45; } }
          else if (d <= far && this.path && this.pi >= this.path.length) this.path = null;
          this.wantCrouch = !!this.crouchPick && !this.path && d > 6; }
        else { this.repath -= dt; const ld = Math.hypot(this.seen.x - this.x, this.seen.z - this.z);
          if (MO.time - this.seen.t > 14 && ld < 4) { this.state = 'alert'; this.searchT = 7; this.path = null; this.aware = 0.5; if (MO.flank) MO.flank.lost(this); }
          else if (MO.flank && (FO.face = face, FO.aim = FO.crouch = false, MO.flank.tick(this, dt, ld, FO))) { face = FO.face; wantAim = FO.aim; this.wantCrouch = FO.crouch; }      // (flank.js: one comes in, one goes round, the others watch)
          else if (!this.path || this.repath <= 0) this.goTo(this.seen.x + (Math.random() - 0.5) * 3, this.seen.z + (Math.random() - 0.5) * 3); } }
      else if (this.state === 'idle') { if (Math.hypot(this.post.x - this.x, this.post.z - this.z) < 0.9) { this.path = null; this.dash = false; face = this.post.face + Math.sin(MO.time * 0.25 + this.ph) * 0.5; } else { if (this.dash) run = true; if (!this.path) this.goTo(this.post.x, this.post.z); } }      // (dash: a mission sent him running, there and back to his post)
      // --- on the ground with his legs shot from under him: he stays there, turns to you and, once he is sitting up, fights on
      if (this.downT >= 0) { this.downT += dt; this.path = null; this.cover = null; run = false; this.wantCrouch = this.wantDuck = false;
        if (hunt || this.state === 'combat') { face = hunt ? Math.atan2(Fo.x - this.x, Fo.z - this.z) : toYou; wantAim = (hunt ? this.fLos : this.los) && this.downT > 1.1; } else wantAim = false; }
      // --- his job, if it has something for him to do (jobs.js)
      if (MO.jobs) { JO.aim = wantAim; JO.run = run; JO.face = face; JO.crouch = this.wantCrouch; if (MO.jobs.tick(this, dt, d, JO)) { wantAim = JO.aim; run = JO.run; face = JO.face; this.wantCrouch = JO.crouch; this.wantDuck = false; } }
      // --- your rounds close by, or a grenade at his feet (nerve.js)
      if (MO.nerve) { JO.aim = wantAim; JO.run = run; JO.face = face; JO.crouch = this.wantCrouch; if (MO.nerve.tick(this, dt, JO)) { wantAim = JO.aim; run = JO.run; face = JO.face; this.wantCrouch = JO.crouch; this.wantDuck = JO.duck; } }
      // --- one of ours to shoot at instead of you (his mark): he stands, turns to him and aims
      let mk = this.mk, md = 0;
      if (mk && mk.alive && this.state === 'combat' && !((this.onto > MO.time || this.goT > MO.time) && !this.los) && !this.wantDuck && !(this.downT >= 0 && this.downT <= 1.1)) { md = Math.hypot(mk.x - this.x, mk.z - this.z); if (this.los && P.alive && !this.mkPick && md >= d * T.mate.near) mk = null; } else mk = null;
      const stand = !!mk && !this.los && !this.climb;       // (he was on his way to where he last saw you: he stops to fire, and keeps his route for afterwards; a man sent up a stair to you keeps going)
      if (stand && this.path && (this.stopT -= dt * (this.role === 'in' || this.role === 'round' ? T.mate.sent : 1)) <= 0) { this.stopT = T.mate.stop[0] + Math.random() * T.mate.stop[1]; this.goT = MO.time + T.mate.go[0] + Math.random() * T.mate.go[1]; }      // (until 25 December 2026 he stood there for as long as he saw him: on The Crossroads two of them shot at each other for a minute and a half while you waited; and until that evening the one man sent in for you stood 4 to 7 s, out of your sight, and no other was sent while he did)
      if (mk) { wantAim = true; face = Math.atan2(mk.x - this.x, mk.z - this.z); }
      const halt = !!MO.tells && MO.tells.hold(this); if (halt) wantAim = false;      // (he starts at the sight of you, or stands and points: tells.js)
      // --- his magazine is empty: he reloads, on one knee if he is not on his way somewhere (drill.js)
      if (MO.drill && MO.drill.tick(this)) { wantAim = false; if ((!this.path || stand) && this.perch === undefined && this.downT < 0) { this.wantCrouch = true; if (this.cover) this.wantDuck = true; } }
      // --- walk the path
      let sp = 0; const ox = this.x, oz = this.z;
      if (stand || halt) { /* stays where he is */ }
      else if (this.path && this.pi < this.path.length) { const w = this.path[this.pi]; tx = w.x; tz = w.z; const wd = Math.hypot(tx - this.x, tz - this.z); if (wd < 0.45) { this.pi++; } else { sp = (run ? (this.kind === 's' ? 4.3 : 3.7) : 1.35) * (this.quick || 1) * (1 - (1 - T.limp.speed) * this.limp); if (!wantAim) face = Math.atan2(tx - this.x, tz - this.z); else sp *= 0.75; } }
      else if (this.path) this.path = null;
      if (MO.flank && !this.climb) { const g = MO.flank.steer(this, dt, sp, tx, tz, this.path, this.pi, wantAim); if (g) { tx = g.x; tz = g.z; if (sp > 0 && !wantAim) face = g.h; sp = g.sp; } }      // (flank.js: how he takes a corner, sets off and stops)
      this.speed = MO.damp(this.speed, sp, 8, dt);
      if (this.speed > 0.05) { const wd = Math.hypot(tx - this.x, tz - this.z) || 1; let nx = this.x + (tx - this.x) / wd * this.speed * dt, nz = this.z + (tz - this.z) / wd * this.speed * dt;
        /* the others: kept 0.7 m apart, and one in his way he goes round, on the side he is already nearer to (else to his right: two who
           meet both do). Held up for most of a second all the same (a corner with a man on it), he squeezes past. Until December
           2026 two men could stand pushing at each other until one gave up. */
        { const hx = (tx - this.x) / wd, hz = (tz - this.z) / wd, apart = this.stT > 0.7 && this.stD < this.stT * 0.35 ? 0.3 : 0.7; let side = 0;
          for (const o of EN.list) { if (o === this || !o.alive) continue; const ox = nx - o.x, oz = nz - o.z, od = Math.hypot(ox, oz); if (od < 1e-3) continue;
            if (od < 0.95 && -(ox * hx + oz * hz) > od * 0.3) { const r = ox * -hz + oz * hx; side = r < -0.12 ? -1 : 1; }
            if (od < apart) { nx += ox / od * (apart - od) * 0.5; nz += oz / od * (apart - od) * 0.5; } }
          if (side) { nx += -hz * side * this.speed * dt * 0.8; nz += hx * side * this.speed * dt * 0.8; } }
        if (P.alive && Math.abs(P.pos.y - this.y) < 1.4) { const ex = nx - P.pos.x, ez = nz - P.pos.z, ed = Math.hypot(ex, ez); if (ed < 1.15 && ed > 1e-3) { const k = Math.min(1.15 - ed, this.speed * 1.2 * dt) / ed; nx += ex * k; nz += ez * k; } }      // (nor through you: he stops at arm's length)
        const ly = this.climb ? this.y + 0.05 : 0;      // (climb: a mission walks him up or down a stair the path grid does not know, with a path of its own; from the height he is at, not the ground's)
        MO.phys.move(tmp, nx, ly, nz, 0.3, 1.7); this.x = tmp.x; this.z = tmp.z; this.ph += this.speed * dt * (run ? 2.3 : 3.0);
        this.y = MO.damp(this.y, MO.phys.floor(this.x, ly, this.z, 0.2), 14, dt); }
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
      this.pitch = MO.damp(this.pitch, !wantAim || MO.flank && !hunt && !mk && !this.los ? 0 : mk ? Math.atan2(mk.fo.ay - (this.y + 1.4 - this.crouch * 0.45 - this.low()), Math.max(1, md)) : hunt ? Math.atan2(Fo.ay - (this.y + 1.4 - this.crouch * 0.45 - this.low()), Math.max(1, fd)) : Math.atan2((P.pos.y + P.eye - 0.3) - (this.y + 1.4 - this.crouch * 0.45 - this.low()), Math.max(1, d)), 8, dt);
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
      this.pose(dt, sp, d); if (MO.jobs && this.job === 'nade') MO.jobs.posed(this);
      // where the head and chest really are this frame, for hit tests (the head moves forward when aiming and kneeling)
      this.group.updateMatrixWorld(true); HV.set(0, 0.13, 0.02).applyMatrix4(this.b.head.matrixWorld); this.hx = HV.x; this.hy = HV.y; this.hz = HV.z;
      HV.set(0, 0, 0).applyMatrix4(this.b.chest.matrixWorld); this.cx = HV.x; this.cz = HV.z; this.ctop = Math.max(this.y + 0.9, this.hy - 0.2);
    }
    /* where his weapon's muzzle is (as he was last posed), into MZ: for what you see of a shot, the flash, its light, the smoke and the tracer. Where the
       round itself goes from is worked out in shoot(), as it always was. A nest's gun stands 0.85 m ahead of the post and turns with him (props.js, mgGun) */
    muzzle() { if (this.mg) return MZ.set(this.x + Math.sin(this.post.face) * 0.85 + Math.sin(this.h) * 0.8, this.y + 1.07, this.z + Math.cos(this.post.face) * 0.85 + Math.cos(this.h) * 0.8); return EN.muzzle(this); }
    shoot(d) {
      EN.firedT = MO.time;      // (somebody fires at YOU: the HUD's 'Under fire')
      const P = MO.player, A = MO.audio, my = this.y + 1.42 - this.crouch * 0.45 - this.low(), mx = this.x + Math.sin(this.h) * 0.7, mz = this.z + Math.cos(this.h) * 0.7;
      let p = MO.clamp(T.acc.near - d * T.acc.perM, T.acc.min, T.acc.max) * (P.speed > 4.5 ? 0.55 : 1) * (P.proneK > 0.5 ? 0.6 : P.crouchK > 0.5 ? 0.8 : 1) * (this.first ? T.first : 1) * T.accK[wk(this)] * (MO.diffK || 1) * this.shaken(); this.first = false;
      if (this.sharp && (P.speed > 4.5 || P.speed < 1 && P.crouchK < 0.4 && P.proneK < 0.4 && Math.hypot(MO.level.exit.x - P.pos.x, MO.level.exit.z - P.pos.z) < 8)) p = Math.max(p, (this.kind === 's' ? 0.55 : 0.75) * (MO.diffK || 1));      // (sharp: a guard who is waiting for you, mission 3: running straight at him in the open makes you easy to hit, not hard, and so does standing upright at the way out while he shoots)
      p *= this.fromUnseen() * (!MO.mp && (MO.diffK || 1) <= 1 && MO.missions.current.ease || 1);      // (ease: a mission's own share of that chance, below Veteran; only the first mission has one)
      // checked now, not when he last looked: the first part of you with a clear line from his gun, or (all of you behind cover) the round goes into it
      const open = firstClear(this.x, my, this.z, ROUND, AIMPT); if (!open) { AIMPT.x = P.pos.x; AIMPT.y = P.pos.y + P.eye - 0.35 * MO.lerp(1, 0.35, P.proneK); AIMPT.z = P.pos.z; }
      let hx = AIMPT.x, hy = AIMPT.y, hz = AIMPT.z; const good = open && Math.random() < p;
      if (open && !good) { const a = Math.random() * 6.28, r = 0.6 + Math.random() * 1.6; hx += Math.cos(a) * r; hy += (Math.random() - 0.4) * 1.3; hz += Math.sin(a) * r; }
      const ox = open ? mx : this.x, oz = open ? mz : this.z;      // into cover: traced from his body, so it stops on the cover even with the muzzle past a corner
      let dx = hx - ox, dy = hy - my, dz = hz - oz; const l = Math.hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l;
      const q = this.muzzle(); if (good) { MO.fx.tracer(q.x, q.y, q.z, hx, hy, hz, false); P.damage(T.dmg[wk(this)], this.x, this.z, wk(this)); }
      else { const far = MO.phys.ray(ox, my, oz, dx, dy, dz, 120, hit, true) ? hit.t : 120; if (open || far > 0.9) MO.fx.tracer(q.x, q.y, q.z, ox + dx * far, my + dy * far, oz + dz * far, false);
        if (far < 120) { const tag = hit.box ? hit.box.tag : MO.ground.at(hit.x, hit.z).kind; MO.fx.impact(hit.x, hit.y, hit.z, hit.nx, hit.ny, hit.nz, tag); A && A.play(tag === 'metal' ? 'hit_metal' : tag === 'wood' ? 'hit_wood' : tag === 'stone' ? 'hit_stone' : 'hit_dirt', { x: hit.x, y: hit.y, z: hit.z, vol: 0.6 }); }
        if (far > l - 1) A && A.play('whiz', { x: hx, y: hy, z: hz, vol: 0.8 }); }
      A && A.play(this.mg || this.kind === 's' ? 'shot_smg_enemy' : 'shot_enemy', { x: mx, y: my, z: mz, vol: 1, pitch: this.mg ? 0.8 : 1 });
      EN.flash(this, dx, dy, dz, this.mg ? 0.95 : this.kind === 's' ? 0.8 : 1, this.mg || this.kind === 's' ? 1 : 3); this.flinch = 0.35; if (MO.drill) MO.drill.fired(this);
    }
    /* he fires from outside your view: what that leaves of his chance to hit (T.unseen), and the mark at the edge of the picture that says from where */
    fromUnseen() {
      const P = MO.player, U = T.unseen, C = MO.R.camera, vet = (MO.diffK || 1) > 1.2, off = Math.abs(MO.angDiff(P.yaw, Math.atan2(P.pos.x - this.x, P.pos.z - this.z))), side = Math.atan(Math.tan(C.fov * PI / 360) * C.aspect);
      if (MO.mp || off < MO.clamp(side, U.edge[0], U.edge[1])) { this.warnT = -99; this.warnB = false; return 1; }
      const since = MO.time - this.warnT; this.warnT = MO.time; if (vet) return U.vet;
      if (this.warnB && since < 0.5) { this.warnB = this.burst > 1; return 0; }      // the rest of the burst that is his warning
      this.warnB = since > U.calm && this.burst > 1; if (since <= U.calm) return U.hit;
      MO.emit('warn', this.x, this.z); return 0;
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
      const q = this.muzzle(); if (good) { MO.fx.tracer(q.x, q.y, q.z, hx, hy, hz, false); F.hit(this, wk(this)); }
      else { const far = MO.phys.ray(mx, my, mz, dx, dy, dz, 120, hit, true) ? hit.t : 120; MO.fx.tracer(q.x, q.y, q.z, mx + dx * far, my + dy * far, mz + dz * far, false);
        if (far < 120) { const tag = hit.box ? hit.box.tag : MO.ground.at(hit.x, hit.z).kind; MO.fx.impact(hit.x, hit.y, hit.z, hit.nx, hit.ny, hit.nz, tag); A && A.play(tag === 'metal' ? 'hit_metal' : tag === 'wood' ? 'hit_wood' : tag === 'stone' ? 'hit_stone' : 'hit_dirt', { x: hit.x, y: hit.y, z: hit.z, vol: 0.6 }); } }
      if (F.shotAt) F.shotAt(this);
      A && A.play(this.mg || this.kind === 's' ? 'shot_smg_enemy' : 'shot_enemy', { x: mx, y: my, z: mz, vol: 1, pitch: this.mg ? 0.8 : 1 });
      EN.flash(this, dx, dy, dz, this.mg ? 0.95 : this.kind === 's' ? 0.8 : 1, this.mg || this.kind === 's' ? 1 : 3); this.flinch = 0.35; if (MO.drill) MO.drill.fired(this);
    }
    /* which of his three figures is drawn: the plain one once he is small on the screen (figFine metres from the camera, further
       when it is zoomed in) and the thinned one beyond figThin, where a pixel covers more than its corners were moved, with a little between going and coming back so he never flickers from one to the other. close: always
       the full one (the Locker's, held up in front of its own camera). */
    detail() {
      const C = MO.R.camera, d = Math.hypot(this.x - C.position.x, this.y + 1 - C.position.y, this.z - C.position.z) * Math.tan(C.fov * PI / 360) * 1.57, Q = MO.R.Q, was = this.far || 0, far = this.close ? 0 : d > Q.figThin * (was > 1 ? 0.88 : 1) ? 2 : d > (Q.figFine || 0) * (was ? 0.88 : 1) ? 1 : 0;
      if (far === was) return; this.far = far; for (const m of this.group.children) if (m.userData.fine) m.geometry = far > 1 ? m.userData.thin : far ? m.userData.plain : m.userData.fine;
    }
    /* where each ankle is this frame (see THE FEET above): F.ax, ay, az, ayaw and the sole's turn F.p. Returns the highest his hips may be for
       both legs to reach. */
    feet(dt, o) {
      const G = o.G, W = WALK, L = MO.lerp, sat = MO.sat, c = this.crouch, aim = this.aim, ch = o.ch, sh = o.sh; let low = 9;
      // what he is on his way to (kneeling, aiming), so a foot goes there at once and not after his body
      if (c > G.c + 1e-3) G.cT = 1; else if (c < G.c - 1e-3) G.cT = 0; if (aim > G.a + 1e-3) G.aT = 1; else if (aim < G.a - 1e-3) G.aT = 0; G.c = c; G.a = aim;
      const px = this.svx / 7, pz = this.svz / 7, push = Math.hypot(px, pz) > 0.05; let lag = 0;      // (pushed by a hit: where that will leave him, so a foot goes there at once)
      for (let k = 0; k < 2; k++) { const F = G.f[k], O = G.f[1 - k], s = k ? -1 : 1, hurt = o.lp > 0 && s === o.ls, u = (G.u + (k ? 0.5 : 0)) % 1, bl = hurt ? o.betaH : o.beta + 0.06 * o.lp;
        // where it belongs: standing, a spot under him; moving, where he will be when it lands, and as far ahead again as he covers in half the time it is down
        let tx, tz, tyaw, tp = 0;
        if (G.on) { const rem = F.down ? 0 : u >= bl ? (1 - u) * o.Lc : (1 - Math.min(1, F.q)) * 0.09 * o.spd, r = (rem + bl * o.Lc * 0.5 - 0.05 * o.runK) * (1 - 0.75 * o.slow), bx = s * L(0.1, 0.055, o.runK) * (1 + 0.35 * c), bz = s * 0.07 * aim * (1 - o.runK);
          tx = this.x + G.dx * r + bx * ch + bz * sh; tz = this.z + G.dz * r - bx * sh + bz * ch; tyaw = this.h + o.hipT * 0.7 + s * 0.1 * (1 - 0.6 * o.runK); tp = L(0.3, L(-0.3, -0.12, o.runK), o.fk) * (1 - 0.6 * c); }
        else { const a = G.aT; let bx = a ? (k ? -0.14 : 0.12) : s * 0.115, bz = a ? s * 0.13 : k ? -0.03 : 0.06, by = a ? (k ? -0.55 : 0.05) : s * 0.16;
          if (G.cT) { if (k) { bx = -0.12; bz = -0.57; by = -0.1; tp = 1.05; } else { bx = 0.14; bz = 0.27; by = 0.12; } }      // (kneeling: the right knee down, its foot up on the toes)
          tx = this.x + px + bx * ch + bz * sh; tz = this.z + pz - bx * sh + bz * ch; tyaw = this.h + by; }
        if (o.fresh) { F.down = true; F.x = tx; F.z = tz; F.yaw = tyaw; F.p = tp; F.ay = 0.085; }
        const off = Math.hypot(tx - F.x, tz - F.z), ty = MO.angDiff(F.yaw, tyaw);
        if (F.down) { const far = Math.hypot(this.x - F.x, this.z - F.z);
          const go = G.on ? u >= bl && u < 0.95 || far > 0.62 : (off > W.off || Math.abs(ty) > W.turn || off > 0.05 && Math.abs(F.p - tp) > 0.3) && (O.down || O.q > 0.6) && !(push && O.down && (F.x - O.x) * px + (F.z - O.z) * pz < 0);      // (one at a time; pushed, the foot on that side first)
          if (go) { F.down = false; F.q = 0; F.x0 = F.ax; F.y0 = F.ay; F.z0 = F.az; F.yaw0 = F.ayaw; F.p0 = F.p; F.dur = MO.clamp(W.step - 0.08 * (Math.abs(ty) - W.turn) - 0.25 * (off - 0.2), 0.14, W.step); F.h = 0.045 + 0.16 * Math.min(0.4, off); } }
        if (!F.down) {
          F.q += G.on ? (u >= bl ? (1 - F.q) * Math.min(1, dt * o.spd / (Math.max(0, 0.985 - u) * o.Lc + dt * o.spd)) : dt / 0.09) : dt / F.dur;
          if (F.q >= 0.985) { F.down = true; F.x = tx; F.z = tz; F.yaw = tyaw; F.p = tp; if (G.on && MO.tread) MO.tread(this, o.spd); } }      // (tread: what you hear of it, flank.js)
        if (F.down) {      // on the ground: flat after the heel, then up on the toe as he goes over it
          let p = tp; if (G.on) { const w = u < bl ? u / bl : 1; p = w < 0.18 ? tp * (1 - w / 0.18) : w > 0.5 ? L(0, L(0.62, 0.72, o.runK), o.fk) * (1 - 0.35 * c) * Math.pow((w - 0.5) / 0.5, 1.6) * (hurt ? 1 - 0.6 * o.lp : 1) : 0; }
          F.p += (p - F.p) * (1 - Math.exp(-dt * (G.on ? 45 : 14))); const q = rolled(F.p); F.ax = F.x + Math.sin(F.yaw) * q[0]; F.az = F.z + Math.cos(F.yaw) * q[0]; F.ay = q[1]; F.ayaw = F.yaw; }
        else { const q = F.q, e = q * q * (3 - 2 * q), r = rolled(tp), ex = tx + Math.sin(tyaw) * r[0], ez = tz + Math.cos(tyaw) * r[0], ey = r[1], n = 1 - q;
          const h = G.on ? L(W.lift[0] * 7.3 * q * n * n * Math.sqrt(n), L(W.lift[1], W.lift[2], o.sprK) * 6.8 * Math.pow(q, 1.2) * Math.pow(n, 1.6), o.runK) * (0.4 + 0.6 * o.fk) * (1 - 0.35 * c) * (hurt ? 1 - 0.45 * o.lp : 1) + (0.012 + 0.03 * c) * 4 * q * n : F.h * 4 * q * n;
          F.ax = L(F.x0, ex, e); F.az = L(F.z0, ez, e); F.ay = L(F.y0, ey, e) + h; F.ayaw = F.yaw0 + MO.angDiff(F.yaw0, tyaw) * e;
          F.p = n * n * F.p0 + 2 * q * n * (G.on ? L(0.1, 1, o.runK) * o.fk : 0.2) + q * q * tp; }
        lag += MO.angDiff(tyaw, F.ayaw) * 0.5;
        // how high the hip may be for this leg to reach (a foot in the air only as it comes down)
        if (F.down || F.q > 0.8) { const wx = (F.ax - this.x) / this.group.scale.x, wz = (F.az - this.z) / this.group.scale.x, jx = o.hX + s * 0.105 * Math.cos(o.hipT), jz = o.hZ - s * 0.105 * Math.sin(o.hipT), ex = wx * ch - wz * sh - jx, ez = wx * sh + wz * ch - jz;
          low = Math.min(low, F.ay + 0.055 + Math.sqrt(Math.max(0.05, 0.6806 - ex * ex - ez * ez))); } }
      G.lag = MO.damp(G.lag, G.on ? 0 : MO.clamp(lag * 0.6, -0.55, 0.55), 14, dt);      // (turning on the spot his hips wait for his feet; his shoulders and weapon go first)
      return low;
    }
    pose(dt, sp, d) {
      const b = this.b, g = this.group, PP = MO.player.pos; g.position.set(this.x, this.y, this.z);
      this.sh.visible = Math.abs(this.x - PP.x) < MO.R.Q.figShadow && Math.abs(this.z - PP.z) < MO.R.Q.figShadow;      // he casts a shadow only when near you
      this.detail();
      if (!this.alive) { if (this.dr) MO.drill.end(this); if (!this.rag) this.rag = MO.rag.make(this, this.kill); MO.rag.update(this.rag, this, dt); return; }
      g.rotation.set(0, this.h, 0); dt = MO.clamp(dt || 0.016, 1e-4, 0.1);
      const tl = MO.tells ? MO.tells.pose(this, dt) : null;      // (looking at you, or about him: tells.js)
      const dr = this.dr ? MO.drill.step(this, dt) : null;      // (working his bolt, or reloading)
      const K = GS[this.kind] || GS.r, L = MO.lerp, sat = MO.sat, sm = MO.smooth, TAU = PI * 2, R = this.rx;
      // --- how he really moves (a hit's shove too): his speed and its direction in his own frame, and the stride's clock
      const G = this.gt || (this.gt = newGait()), W0 = WALK, ch = Math.cos(this.h), sh = Math.sin(this.h), fresh = !(Math.abs(this.x - G.px) + Math.abs(this.z - G.pz) < 1.2);      // (fresh: his first picture, or he was put somewhere else)
      if (fresh) { G.vx = G.vz = G.sx = G.sz = G.ox = G.oz = 0; G.dx = sh; G.dz = ch; G.on = false; G.mv = 0; G.c = G.cT = this.crouch; G.a = G.aT = this.aim; }
      else { const k = 1 - Math.exp(-dt * 14), k2 = 1 - Math.exp(-dt * 5); G.ox += (this.svx - G.ox) * k; G.oz += (this.svz - G.oz) * k; G.vx += ((this.x - G.px) / dt - G.vx) * k; G.vz += ((this.z - G.pz) / dt - G.vz) * k; G.sx += (G.vx - G.sx) * k2; G.sz += (G.vz - G.sz) * k2; }
      G.px = this.x; G.pz = this.z;
      const spd = Math.hypot(G.vx, G.vz), m = sat(spd / 0.6), runK = sat((spd - 1.8) / 1.8), sprK = sat((spd - 3.7) / 1.9), c = this.crouch, dk = this.duck, aim = this.aim, f = this.flinch, st = (1 - c);
      if (spd > 0.15) { G.dx = G.vx / spd; G.dz = G.vz / spd; }
      const dx = G.dx * ch - G.dz * sh, dz = G.dx * sh + G.dz * ch, fk = 0.5 + 0.5 * dz;      // (which way he goes, as he faces: dx to his left, dz ahead; fk 1 forward, 0 backward)
      const Lc = Math.max(0.55, W0.stride * Math.sqrt(spd)) * (1 - 0.22 * c) * (0.76 + 0.24 * fk), beta = Math.min(0.68, L(L(W0.down[0], W0.down[1], runK), W0.down[2], sprK) + 0.08 * c);
      const was = G.on, own = Math.hypot(G.vx - G.ox, G.vz - G.oz); G.on = this.downT < 0 && (was ? own > 0.2 : own > 0.32);      // (own: a shove does not set him walking. He catches himself with a step, below)
      if (G.on && !was) { const a = G.f[0], b2 = G.f[1], back = (a.x - b2.x) * G.dx + (a.z - b2.z) * G.dz; G.u = a.down && (back < 0 || !b2.down) ? beta : (beta + 0.5) % 1; }      // off he goes: the foot that is behind first
      G.u = (G.u + (G.on ? spd * dt / Lc : 0)) % 1; G.mv = MO.damp(G.mv, G.on ? 1 : 0, 9, dt);
      const u0 = G.u, idle = (1 - m) * (1 - aim) * st, cm = c * G.mv;      // (cm: crouched and moving)
      // his hips turn part of the way toward where he is going, or away from it when he backs off; and lean with what speeds him up or stops him
      { let a = Math.atan2(dx, dz); G.back = Math.abs(a) > (G.back ? 1.5 : 1.8); if (G.back) a -= Math.sign(a) * PI; G.hip = MO.damp(G.hip, G.on ? MO.clamp(a * 0.6, -0.9, 0.9) : 0, 8, dt); }
      const lax = G.vx - G.sx, laz = G.vz - G.sz, slow = sat(-(lax * G.dx + laz * G.dz) / Math.max(0.4, Math.hypot(G.sx, G.sz)) * 2.2), leanF = MO.clamp((lax * sh + laz * ch) * 0.055, -0.13, 0.13) * (1 - 0.5 * aim), leanS = MO.clamp((lax * ch - laz * sh) * 0.05, -0.11, 0.11) * (1 - 0.5 * aim);
      const bob = Math.cos(2 * TAU * (u0 - beta / 2)), twist = Math.cos(TAU * u0) * m, sway = Math.sin(TAU * (u0 - beta / 2) + PI / 2) * m * (1 - runK);
      // --- wounded. The limp: the hurt leg's stance is short (betaH), and while it takes his weight (onH) he sinks and leans over it.
      //     Down: the leg gives (bk, to about a quarter of a second), then he is on the ground, sitting with his legs out (sit).
      const lp = this.limp * st, ls = this.limpS, uH = (u0 + (ls > 0 ? 0 : 0.5)) % 1, betaH = beta - 0.14 * lp, onH = lp > 0.01 && uH < betaH ? Math.sin(PI * uH / betaH) * lp * m : 0;
      const dT = this.downT, sit = dT >= 0 ? sm(0.18, 0.7, dT) : 0, bk = dT >= 0 ? sat(dT / 0.18) * (1 - sit) : 0;      // (down in one go: he used to come half up again before he sat)
      // --- pelvis and torso, as he holds them himself
      //     (his weight goes from one leg to the other now and then while he stands; crouched and moving he is bent over, his head no
      //     higher than kneeling)
      const wt = MO.clamp(1.7 * Math.sin(MO.time * 0.31 + this.ph0) + 0.5, -1, 1), tw = twist * (1 - 0.6 * c), hipT = MO.clamp(G.hip - BL0(K, aim, st, c), -0.95, 0.75) + G.lag;
      const BL = K.blade; let hpP = 0.04 + 0.1 * runK + 0.07 * sprK + 0.06 * c + 0.14 * cm - 0.08 * f + leanF, hpY = hipT - 0.12 * tw, hpR = -0.05 * idle * wt + 0.03 * sway - 0.07 * onH * ls - leanS;
      let hX = -0.028 * idle * wt + 0.02 * sway, hY = L(0.97 - 0.03 * m - 0.03 * runK + L(L(W0.bob[0], W0.bob[1], runK), W0.bob[2], sprK) * m * bob - 0.012 * aim, L(0.53, W0.creep + 0.01 * bob, G.mv), c) - 0.17 * dk * (1 - 0.5 * G.mv) - 0.045 * onH, hZ = -0.04 * c * (1 + G.mv) - 0.05 * dk;
      let spP = 0.03 + 0.07 * runK + 0.03 * sprK + 0.07 * c + 0.15 * cm + 0.04 * aim - 0.1 * f + 0.5 * dk + 0.06 * lp + 0.4 * leanF, spY = -BL[1] * aim + 0.12 * tw + (BL0(K, aim, st, c) * -1 - hipT) * 0.6, spR = 0.04 * idle * wt - 0.02 * sway - 0.06 * onH * ls;
      let chP = 0.015 * Math.sin(MO.time * 1.7 + this.ph0) * (1 - 0.7 * aim) + 0.05 * aim - 0.18 * f + 0.03 * runK + 0.4 * dk, chY = -BL[2] * aim + L(0.04, 0.1, runK) * tw + (BL0(K, aim, st, c) * -1 - hipT) * 0.4, chR = 0.02 * idle * wt;
      if (tl) { chY += tl.cy; chP += tl.cp; }
      if (bk > 0 || sit > 0) {
        hpP = L(hpP + 0.25 * bk, -0.45, sit); hpY = L(hpY, 0, sit); hpR = L(hpR - 0.3 * ls * bk, 0, sit);
        spP = L(spP + 0.2 * bk, 0.22 + 0.08 * aim, sit); spY = L(spY, -0.05 * aim, sit); spR = L(spR, 0, sit);
        chP = L(chP + 0.25 * bk, 0.18 + 0.1 * aim, sit); chY = L(chY, -0.12 * aim, sit); chR = L(chR, 0, sit);
        hX = L(hX, 0, sit); hY = L(hY - 0.32 * bk, 0.2, sit); hZ = L(hZ, -0.06, sit); }
      const look = tl ? tl.y : Math.sin(MO.time * 0.6 + this.ph0) * 0.35 * idle * (MO.tells ? 0.3 : 1);
      const hdP = -(hpP + spP + chP) + 0.06 + 0.27 * aim - 0.08 * runK + 0.05 * f + 0.5 * dk + (dr ? 0.3 * dr.K.down * dr.env : 0) + (tl ? tl.p : 0), hdY = -(hpY + spY + chY) + look - 0.04 * aim, hdR = -(hpR + spR + chR) + 0.2 * aim + (tl ? tl.r : 0);
      // --- what a hit does (react()): the trunk knocked about, the head going with it and lagging, the hips dropped as a knee gives
      const rP = MO.clamp(R[0], -0.7, 0.8), rR = MO.clamp(R[1], -0.6, 0.6), rY = MO.clamp(R[2], -0.7, 0.7), drop = MO.clamp(R[10], -0.05, 0.3);
      const low = this.feet(dt, { G: G, spd: spd, Lc: Lc, beta: beta, betaH: betaH, lp: lp, ls: ls, fk: fk, runK: runK, sprK: sprK, hipT: hpY, hX: hX, hZ: hZ, slow: slow, fresh: fresh || sit > 0, ch: ch, sh: sh }), hy = Math.min(hY - drop, L(low, 9, sit));
      qE(b.hips.quaternion, hpP + R[6], hpY + 0.3 * rY, hpR - R[7]);
      b.hips.position.set(hX, hy, hZ);
      qE(b.spine.quaternion, spP + 0.5 * rP, spY + 0.35 * rY, spR - 0.5 * rR); qE(b.chest.quaternion, chP + 0.5 * rP, chY + 0.35 * rY, chR - 0.5 * rR);
      qE(b.head.quaternion, hdP + R[3] - 0.3 * (rP + R[6]), hdY + R[5] - 0.3 * rY, hdR - R[4] + 0.3 * (rR + R[7]));
      b.hips.updateMatrix(); b.spine.updateMatrix(); b.chest.updateMatrix();
      const Mh = b.hips.matrix, Mc = _m[0].multiplyMatrices(Mh, b.spine.matrix).multiply(b.chest.matrix), iMc = _m[1].copy(Mc).invert(), iMh = _m[2].copy(Mh).invert();
      const qcI = _q[0].setFromRotationMatrix(Mc).invert(), qhI = _q[1].copy(b.hips.quaternion).invert();
      // --- the weapon: low ready (walking) blending to port arms (running), then to the shoulder when aiming; sitting, across his lap
      const lw = K.low, rn = K.run, lr = K.lowR, rr = K.runR, gp = _v[0], gq = _q[2];
      gp.set(L(lw[0], rn[0], runK) + 0.012 * sway + 0.03 * tw * runK, L(lw[1], rn[1], runK) + hy - L(0.97, 0.91, runK) + 0.006 * Math.sin(MO.time * 1.7 + this.ph0), L(lw[2], rn[2], runK) + 0.1 * cm + 0.25 * leanF);      // (it rides on his body: up and down with the hips, round with the shoulders)
      if (sit > 0) { gp.y = L(gp.y, 0.52, sit); gp.z = L(gp.z, 0.3, sit); }
      qE(gq, L(lr[1], rr[1], runK) - 0.25 * f + R[8] + 0.4 * bk, L(lr[0], rr[0], runK) + L(0.06, 0.13, runK) * tw + R[9], L(lr[2], rr[2], runK) + 0.05 * tw * runK);
      if (aim > 0.001) {
        const B = _v[1].fromArray(K.pocket).applyMatrix4(Mc), aq = qE(_q[3], -this.pitch - 0.2 * f + R[8], R[9], 0), ap = _v[2].fromArray(K.butt).applyQuaternion(aq);
        ap.subVectors(B, ap); gp.lerp(ap, aim); gq.slerp(aq, aim);
      }
      if (dr) MO.drill.gun(dr, gp, gq, hy, this.duck);
      _m[3].compose(gp, gq, ONE); _m[4].multiplyMatrices(iMc, _m[3]).decompose(b.gun.position, b.gun.quaternion, _v[3]);
      // --- legs: to where feet() has put the ankles; the knee points between the foot and the hips. Sitting, the good leg is drawn up and the
      //     hurt one out straight, its toe up.
      const SC = g.scale.x;
      for (let k = 0; k < 2; k++) {
        const s = k ? -1 : 1, F = G.f[k], th = k ? b.rTh : b.lTh, sn = k ? b.rSh : b.lSh, ft = k ? b.rFt : b.lFt, hurt = s === ls, wx = F.ax - this.x, wz = F.az - this.z;
        let fx = (wx * ch - wz * sh) / SC, fz = (wx * sh + wz * ch) / SC, fy = F.ay, fyaw = MO.angDiff(this.h, F.ayaw), pitch = F.p;
        const ky = (fyaw + hpY) * 0.5;
        if (sit > 0) { fx = L(fx, s * (hurt ? 0.13 : 0.17), sit); fy = L(fy, hurt ? 0.075 : 0.085, sit); fz = L(fz, hurt ? 0.72 : 0.36, sit); fyaw = L(fyaw, s * (hurt ? 0.2 : 0.35), sit); pitch = L(pitch, hurt ? -0.75 : -0.1, sit); }
        const A = _v[7].set(fx, fy, fz).applyMatrix4(iMh), pole = _v[8].set(L(Math.sin(ky) + s * 0.12, s * 0.12, sit), 0.9 * sit, L(Math.cos(ky), 0.5, sit)).applyQuaternion(qhI);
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
        const W = _v[4].fromArray(hold).applyQuaternion(gq).add(gp); if (dr) MO.drill.hand(this, dr, s, W, qh, gp, gq, Mh); else if (tl && s > 0) MO.tells.hand(this, tl, W, qh, Mc);
        W.sub(_v[5].set(-s * HOLE[0], HOLE[1], HOLE[2]).applyQuaternion(qh)).applyMatrix4(iMc);
        const E = K.elb[s > 0 ? 0 : 1], pole = s > 0 ? _v[6].set(L(0.6, E[0], aim), L(-1, E[1], aim), L(-0.35, E[2], aim)) : _v[6].set(L(-0.7, E[0], aim), L(-1, E[1], aim), L(-0.5, E[2], aim));
        const cl = s === ls ? this.clutch * (1 - aim) : 0;
        if (cl > 0.001) { const th = s > 0 ? b.lTh : b.rTh;      // the front of the hurt thigh, a third of the way down: from the hips' frame to his own, then the chest's
          _v[9].set(0, -0.15, 0.085).applyQuaternion(th.quaternion).add(th.position).applyMatrix4(Mh).add(_v[3].set(s * 0.01, 0.07, 0.02)).applyMatrix4(iMc); W.lerp(_v[9], cl); pole.lerp(_v[3].set(s * 0.8, -0.3, -0.6), cl); }
        pole.applyQuaternion(qcI).normalize();
        const qb = ik(up, lo, W, ARM[0], ARM[1], pole, -1);
        ha.quaternion.copy(qb).invert().multiply(qcI).multiply(qh);
      }
      if (this.shot) showShot(this);
    }
    remove() { if (this.wd && MO.wounds) MO.wounds.forget(this); MO.R.scene.remove(this.group); this.sh.skeleton.dispose(); }      // (the skeleton owns a small texture of its bone matrices on the graphics card: without this, every retry left one behind per soldier)
  }

  EN.spawn = (kind, x, z, o) => { const s = new Soldier(kind, x, z, o); EN.list.push(s); return s; };
  /* figures on the same rig that are not the enemy (the squad): made here, kept out of the list, moved and posed by
     whoever owns them. drive: walk toward tx,tz at sp metres a second (0 stands), turn to face, raise the weapon, kneel. */
  EN.extra = [];      // actors a mission owns (mission 5's courier): taken away with the enemy at every start, retry and quit
  EN.figures = () => Object.keys(rigs);        // every figure made so far (for the tests: play must not add one)
  EN.dress = (kind, ki) => rig(kind, ki);      // make a kit's figure ahead of time (Warzone's lobby, so nobody waits for it in the match)
  /* TELLING YOUR OWN MEN FROM THEIRS without the name tags: in the campaign every one of yours wears a pale blue band of cloth round each upper arm, the colour your side wears in Warzone (the
     other side wears nothing there). Its own plain colour, not lit, or at night on Low it would be as dark as the sleeve; how bright goes by
     the mood's light, so it is cloth and not a lamp. Past 15 m it grows with the distance, as Warzone's do (mp.js, which has its own). The distance is the one he looks to be at:
     a scope or a film's long lens brings him nearer, and a band sized for 25 m was a glaring plate on his arm there. */
  /* THE BAND ITSELF, for both games (Warzone's side marks are made here too). It is measured on the man who wears it: one plain
     tube for everybody let the sleeve and the pocket on it poke out, and only scraps of the band showed. So: cut every triangle of his
     upper arm at a few heights, draw the tightest closed line round what is there (pocket and all), and stand the cloth 4 mm off that.
     It bends with the sleeve too: each point of it takes its bones from the sleeve under it. A stiff band stayed straight while a bent
     elbow pushed the sleeve out through its lower edge, which cut a notch in it.
     Not lit, but not flat either: it fades towards its edges as a round thing does, is a little lighter from above, and has hems and folds. */
  const bandGeos = {}, BSEG = 28, COS = [], SIN = [];
  for (let i = 0; i < BSEG; i++) { COS.push(Math.cos(i / BSEG * Math.PI * 2)); SIN.push(Math.sin(i / BSEG * Math.PI * 2)); }
  function bandGeo(s, bone, h) {
    const arm = s.group.children.filter((m) => m.isSkinnedMesh && m.visible && m.userData.fine && !m.userData.spare), key = bone + h + arm.map((m) => m.userData.fine.uuid).join();
    if (bandGeos[key]) return bandGeos[key];
    const j = J[bone], id = BI[bone], ROWS = 4, out = [], from = [], cuts = [];
    for (let r = 0; r < ROWS; r++) { out.push(new Array(BSEG).fill(0)); from.push(new Array(BSEG).fill(null)); }
    for (let c = 0; c <= 8; c++) cuts.push(BAND.y + h * (c / 8 - 0.5));
    for (const m of arm) {
      const g = m.userData.fine, P = g.attributes.position, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, ix = g.index, n = ix ? ix.count : P.count, at = (i) => ix ? ix.getX(i) : i;
      const on = (v) => (SI.getX(v) === id ? SW.getX(v) : 0) + (SI.getY(v) === id ? SW.getY(v) : 0) + (SI.getZ(v) === id ? SW.getZ(v) : 0) + (SI.getW(v) === id ? SW.getW(v) : 0) > 0.4;
      for (let i = 0; i < n; i += 3) {
        const t = [at(i), at(i + 1), at(i + 2)], y = t.map((v) => P.getY(v) - j[1]);
        if (Math.max(...y) < cuts[0] || Math.min(...y) > cuts[8] || !t.every(on)) continue;
        cuts.forEach((cy, c) => { for (let e = 0; e < 3; e++) { const a = e, b = (e + 1) % 3; if ((y[a] < cy) === (y[b] < cy)) continue;
          const k = (cy - y[a]) / (y[b] - y[a]), x = P.getX(t[a]) + (P.getX(t[b]) - P.getX(t[a])) * k - j[0], z = P.getZ(t[a]) + (P.getZ(t[b]) - P.getZ(t[a])) * k - j[2];
          for (let r = 0; r < ROWS; r++) if (Math.abs(c / 8 - r / (ROWS - 1)) < 0.26) for (let q = 0; q < BSEG; q++) { const d = x * COS[q] + z * SIN[q]; if (d > out[r][q]) { out[r][q] = d; from[r][q] = [SI, SW, t[a], t[b], k]; } } } }); } }
    const line = (H) => H.map((_, i) => { let r = 1; for (let q = 0; q < BSEG; q++) { const c = COS[(q - i + BSEG) % BSEG]; if (c > 0.2) r = Math.min(r, H[q] / c); } return r; }).map((v, i, L) => Math.max(v, (L[(i + 1) % BSEG] + L[(i + BSEG - 1) % BSEG]) / 2));      // the closed line itself, from how far it reaches each way (and its corners eased)
    const rows = out.map((H) => line(H.map((v) => MO.clamp(v || 0.082, 0.05, 0.13)))), pos = [], nor = [], col = [], idx = [], si = [], sw = [];
    const bonesAt = from.map((F) => F.map((_, q) => { const w = {}; for (let e = -2; e <= 2; e++) { const f = F[(q + e + BSEG) % BSEG]; if (!f) { w[id] = (w[id] || 0) + 1; continue; }
      for (const [v, k] of [[f[2], 1 - f[4]], [f[3], f[4]]]) for (let c = 0; c < 4; c++) { const n = f[0].getComponent(v, c); w[n] = (w[n] || 0) + f[1].getComponent(v, c) * k; } }
      const L = Object.keys(w).map(Number).sort((a, b) => w[b] - w[a]).slice(0, 4), sum = L.reduce((a, n) => a + w[n], 0); while (L.length < 4) { L.push(id); w[id] = w[id] || 0; } return [L, L.map((n, i) => L.indexOf(n) < i ? 0 : w[n] / sum)]; }));
    const ring = (row, y, off, lit, f) => { const R = rows[row]; for (let i = 0; i <= BSEG; i++) { const q = i % BSEG, w = Math.sin(q * 0.6732 + y * 60) * Math.sin(q * 1.571 - y * 35), r = R[q] + off + w * 0.0016; pos.push(j[0] + COS[q] * r, j[1] + BAND.y + y, j[2] + SIN[q] * r); si.push(...bonesAt[row][q][0]); sw.push(...bonesAt[row][q][1]); nor.push(COS[q], f, SIN[q]); const l = lit * (1 + w * 0.13); col.push(l, l, l); } };
    ring(0, -h / 2 + 0.006, -0.016, 0.4, -1); ring(0, -h / 2, 0.003, 0.8, -0.3); ring(0, -h / 2 + 0.012, 0.0045, 0.9, 0);
    for (let r = 1; r < ROWS - 1; r++) ring(r, h * (r / (ROWS - 1) - 0.5), 0.005, 1, 0);
    ring(ROWS - 1, h / 2 - 0.012, 0.0045, 0.92, 0); ring(ROWS - 1, h / 2, 0.003, 0.84, 0.3); ring(ROWS - 1, h / 2 - 0.006, -0.018, 0.5, 1);
    const W = BSEG + 1; for (let r = 0; r < pos.length / 3 / W - 1; r++) for (let i = 0; i < BSEG; i++) { const a = r * W + i, b = a + W; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); g.setIndex(idx);
    return (bandGeos[key] = g);
  }
  /* grow: how much wider and taller than the cloth really is (set by how far off he is), about the middle of the arm, before it bends */
  const bandMat = (at, grow) => { const m = new THREE.MeshBasicMaterial({ vertexColors: true }); m.customProgramCacheKey = () => 'armband';
    m.onBeforeCompile = (sh) => { sh.uniforms.bandAt = { value: at }; sh.uniforms.bandGrow = { value: grow }; sh.vertexShader = 'uniform vec3 bandAt; uniform vec2 bandGrow;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed = (transformed - bandAt) * bandGrow.xyx + bandAt;\n vColor.rgb *= 0.62 + 0.44 * max(0.0, normalize(transformedNormal).z) + 0.12 * normalize(mat3(modelMatrix) * objectNormal).y;')
      .replace('#include <project_vertex>', '#include <project_vertex>\n vec4 nearer = projectionMatrix * (mvPosition + vec4(0.0, 0.0, 0.035, 0.0)); gl_Position.z = nearer.z / nearer.w * gl_Position.w;'); }; return m; };      // drawn as if it were 3.5 cm nearer, so a fold of the sleeve in the crook of the arm can't cut a piece out of it
  EN.armBands = (s, h, name) => ['lUp', 'rUp'].map((k) => { const grow = new THREE.Vector2(1, 1), m = new THREE.SkinnedMesh(bandGeo(s, k, h), bandMat(new THREE.Vector3(J[k][0], J[k][1] + BAND.y, J[k][2]), grow));
    m.userData.grow = grow; m.castShadow = false; m.name = name; m.bind(s.sh.skeleton, new THREE.Matrix4()); m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 1.6); s.group.add(m); if (MO.wounds) MO.wounds.ready(m.geometry); return m; });      // (his whole body's size, so a raised arm is never cut at the edge of the screen)
  const BAND = { night: 0.6, day: 0.8, near: 0.14, y: -0.16 };      // near: how much of that within 4 m (in full from 20 m). y: how far down the arm
  EN.band = (s) => { s.bands = EN.armBands(s, 0.11, 'band'); EN.bandSize(s); };
  EN.bandSize = (s) => { if (!s.bands) return; const cam = MO.R.camera, c = cam.position, d = Math.hypot(s.x - c.x, s.z - c.z) * Math.min(1, Math.tan(cam.fov * Math.PI / 360) / 0.7536), k = MO.clamp(d / 15, 1, 2.2), h = (MO.mood && MO.mood.hor) || [0, 0, 0];
    for (const m of s.bands) m.userData.grow.set(1 + (k - 1) * 0.5, k);
    for (const m of s.bands) m.material.color.setRGB(0.3, 0.66, 1).multiplyScalar(MO.lerp(BAND.night, BAND.day, MO.sat((h[1] - 0.07) / 0.08)) * MO.lerp(BAND.near, 1, MO.sat((d - 4) / 16))); };      // (the sky at the horizon: about 0.05 at night, 0.15 to 0.18 at dawn and dusk)
  EN.actor = (kind, x, z, temp) => { const s = new Soldier(kind, x, z, { actor: true }); if (kind === 'f' && !MO.mp && !window.IV_MP) EN.band(s); if (temp) EN.extra.push(s); return s; };
  EN.drive = (s, dt, tx, tz, sp, face, aim, crouch, pitch) => {
    s.state = sp > 2 ? 'combat' : 'idle'; s.speed = MO.damp(s.speed, sp, 8, dt);
    if (s.speed > 0.05) { const wd = Math.hypot(tx - s.x, tz - s.z) || 1; MO.phys.move(tmp, s.x + (tx - s.x) / wd * s.speed * dt, 0, s.z + (tz - s.z) / wd * s.speed * dt, 0.3, 1.7); s.x = tmp.x; s.z = tmp.z;
      s.ph += s.speed * dt * (sp > 2 ? 2.3 : 3.0); s.y = MO.damp(s.y, MO.phys.floor(s.x, 0, s.z, 0.2), 14, dt); }
    s.h += MO.angDiff(s.h, face) * Math.min(1, dt * (aim ? 9 : 5)); s.aim = MO.damp(s.aim, aim ? 1 : 0, 7, dt); s.crouch = MO.damp(s.crouch, crouch ? 1 : 0, 7, dt); s.duck = 0;
    s.pitch = MO.damp(s.pitch, pitch || 0, 8, dt); s.flinch = Math.max(0, s.flinch - dt * 4); s.pose(dt, sp, 0);
  };
  EN.gaveUp = 0;      // times a soldier stopped trying to walk somewhere (the tests read it: more than a few means a map has a way the path grid believes in and the world does not allow)
  EN.clear = () => { if (MO.wounds) MO.wounds.clear(); EN.list.forEach((s) => s.remove()); EN.list.length = 0; EN.extra.forEach((s) => s.remove()); EN.extra.length = 0; EN.tokens = 0; EN.queue.length = 0; EN.kills = 0; EN.alerted = false; EN.nadeAt = 0; EN.glareT = 0; if (MO.jobs) MO.jobs.reset(); if (MO.flank) MO.flank.reset(); drops.forEach((d) => { d.mesh.visible = false; d.on = false; }); };
  /* in the puddles' mirror the figures near you are drawn in their plainer shape (ground.js) */
  MO.on('reflect', (on) => { for (const l of [EN.list, EN.extra, MO.squad.list]) for (const s of l) if (!s.far && !s.close) for (const m of s.group.children) if (m.userData.fine) m.geometry = on ? m.userData.plain : m.userData.fine; });
  EN.alive = () => { let n = 0; for (const s of EN.list) if (s.alive) n++; return n; };
  /* a mission may keep some of its men at their posts: its stays(s, x, z) says whether this one stays although a call or a shot
     from x,z has reached him. He then turns to it and stands ready, and joins in when he sees you himself, is hit, or hears
     you close by (chateau.js: the men in the house) */
  const stays = (s, x, z) => { const m = MO.missions.current; return !!(m && m.stays && m.stays(s, x, z)); };
  /* a shout: soldiers within r of x,z learn where the player was. Gives back how many were told */
  EN.shout = (x, z, r, px, pz) => { let told = 0; for (const s of EN.list) if (s.alive && s.state !== 'combat' && !(s.focus && s.focus.live) && Math.hypot(s.x - x, s.z - z) < r) { if (stays(s, x, z)) { s.alert(px, pz, false, true); continue; } s.stay = false; s.seen.x = px; s.seen.z = pz; s.seen.t = MO.time; s.think = 0.3 + Math.random() * 0.9; s.state = 'combat'; s.first = true; s.fireT = (T.reactTold[0] + Math.random() * T.reactTold[1]) * (s.sharp ? 0.6 : 1); s.path = null; told++; if (MO.tells) MO.tells.start(s, 0.55); } EN.alerted = true; return told; };
  MO.on('shot', (x, z) => { for (const s of EN.list) if (s.alive && s.state !== 'combat') { const d = Math.hypot(s.x - x, s.z - z); if (s.focus && s.focus.live && d > 8) continue; if (d < 55) { const st = stays(s, x, z); s.alert(x + (Math.random() - 0.5) * 6, z + (Math.random() - 0.5) * 6, d < 22 && !st, st); } } });
  /* reinforcements: come in from the gates that are far from the player and out of sight. A wave may name its own
     gates (a counter-attack from one side); otherwise the level's gates are used. */
  EN.wave = (rifles, smgs, gates) => { for (let i = 0; i < rifles; i++) EN.queue.push({ k: 'r', g: gates }); for (let i = 0; i < smgs; i++) EN.queue.push({ k: 's', g: gates }); };
  /* help that a man has to run for (jobs.js); without that file it comes at once */
  EN.fetch = (gates, then) => { if (MO.jobs) MO.jobs.run(gates, then); else then(); };
  let spawnT = 0;
  /* would you see a man standing there? a clear line from your eye to his head or his chest, and no farther than the fog lets you make one out */
  const inSight = (x, z) => { const e = MO.R.camera.position, f = MO.R.scene.fog; if (f && Math.hypot(x - e.x, z - e.z) > 1.5 / f.density) return false; return MO.phys.los(e.x, e.y, e.z, x, 1.65, z) || MO.phys.los(e.x, e.y, e.z, x, 1.0, z); };
  function feed(dt) {
    spawnT -= dt; if (!EN.queue.length || spawnT > 0 || (EN.inCombat || 0) >= 8 || EN.alive() >= 16) return; spawnT = 0.9;
    const P = MO.player, q = EN.queue[0], all = q.g || MO.level.gates, far = (g) => Math.hypot(g.x - P.pos.x, g.z - P.pos.z);
    let gs = all.filter((g) => far(g) > 38).sort((a, c) => far(a) - far(c));
    if (!gs.length && q.g) gs = all.slice().sort((a, c) => far(c) - far(a)).slice(0, 1);      // a wave with its own gates always arrives: by the farthest one
    if (!MO.mp) { const hid = gs.filter((g) => !inSight(g.x, g.z)); if (hid.length) gs = hid; }                                  // nobody appears in front of your eyes while there is another way in
    const g = gs[Math.min(gs.length - 1, (Math.random() * 2) | 0)]; if (!g) return;
    EN.queue.shift(); const w = g.r === undefined ? 3 : g.r * 2; let x, z, n = MO.mp ? 1 : 6; do { x = g.x + (Math.random() - 0.5) * w; z = g.z + (Math.random() - 0.5) * w; } while (--n && inSight(x, z));
    const s = EN.spawn(q.k, x, z, { state: 'combat' }); s.seen.x = P.pos.x; s.seen.z = P.pos.z; s.seen.t = MO.time;      // (a gate in a narrow place, a trench, gives its own spread r)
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
  /* ammunition pouches left by the fallen, on the floor he stood on (y; Warzone gives none: the ground, and so
     does a man up at a window or in a loft you are not in yourself, whose pouch would be out of your reach). Eight at most: the ninth
     takes the place of the one furthest from you (in Warzone only while online play is off: WZ_ONLINE, ../index.html; until 25 December 2026 there was no ninth, so past eight you had left lying
     nobody dropped anything, and one from a man on a raised floor lay on the ground under it) */
  const drops = [];
  const pouch = () => { const b = new MO.Builder(); b.box('canvas', 0.2, 0.12, 0.13, 0, 0.07, 0, { ch: 0.03 }); b.box('leather_dark', 0.21, 0.03, 0.14, 0, 0.1, 0, { ch: 0.006 }); b.box('brass', 0.03, 0.03, 0.02, 0, 0.1, 0.07, { ch: 0.005 });
      const g = new THREE.Group(); b.build(g, { ao: false, dynamic: true }); MO.R.scene.add(g); const d = { mesh: g, on: false, x: 0, z: 0 }; g.visible = false; drops.push(d); return d; };
  EN.prime = () => { if (!drops.length) pouch(); };      // (one, unseen, behind the loading screen: its shader and shapes are ready when the first man falls)
  EN.drop = (x, z, y) => { let d = drops.find((q) => !q.on), P = MO.player.pos;
    if (!d && drops.length >= 8) { if (MO.mp && window.WZ_ONLINE === true) return; for (const q of drops) if (!d || Math.hypot(q.x - P.x, q.z - P.z) > Math.hypot(d.x - P.x, d.z - P.z)) d = q; }
    if (!d) d = pouch();
    d.on = true; d.x = x + (Math.random() - 0.5); d.z = z + (Math.random() - 0.5); if (y > 0.05 && !(MO.phys.floor(d.x, y, d.z, 0.1) > y - 0.3)) { d.x = x; d.z = z; } d.y = y ? MO.phys.floor(d.x, y, d.z, 0.1) : 0; d.mesh.position.set(d.x, d.y, d.z); d.mesh.rotation.y = Math.random() * 6; d.mesh.visible = true; };
  EN.update = (dt) => {
    for (const s of EN.list) s.update(dt);
    if (MO.wounds) MO.wounds.update(dt);
    feed(dt); if (MO.jobs) MO.jobs.update(dt);
    let dead = 0; for (let i = EN.list.length - 1; i >= 0; i--) { const s = EN.list[i]; if (!s.alive && s.deadT > 2) { dead++; if (dead > 7 || s.deadT > 60) { s.remove(); EN.list.splice(i, 1); } } }
    const P = MO.player; for (const d of drops) if (d.on && Math.hypot(d.x - P.pos.x, d.z - P.pos.z) < 1.1 && (MO.mp || Math.abs(d.y - P.pos.y) < 1.6) && MO.weapon.needsAmmo()) { d.on = false; d.mesh.visible = false; MO.weapon.addAmmo(); MO.audio && MO.audio.play('mag_in', { vol: 0.5, pitch: 1.3 }); if (MO.weapon.nades < 3 && Math.random() < 0.35) { MO.weapon.nades++; MO.emit('msg', MO.T('Ammunition, +1 grenade')); } else MO.emit('msg', MO.T('Ammunition')); }
    let c = 0, y = 0; for (const s of EN.list) if (s.alive) { if (s.state === 'combat') y++; else if (s.hunting) c++; } EN.inCombat = c + y; EN.onYou = y;      // (inCombat: a man hunting someone else is in the fight too; onYou: only the men fighting you, for the HUD)
  };
})();
