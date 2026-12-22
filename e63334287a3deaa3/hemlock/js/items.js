/*
 * Hunger Trials: things you can pick up. Their stats, their shapes (modelled in code), the loot placed on the map, and a small
 * rigid-body simulation so nothing floats: a dropped or thrown item falls, bounces, tumbles and comes to rest on the
 * ground, and walking into a loose item knocks it along.
 *
 * Every weapon is modelled with its grip at the origin and its tip along +Y; "b" is the part that does damage
 * (from, to, thickness in metres along +Y), which is what the hit test sweeps through the air.
 *
 *   Items.genLoot(seed)       place this match's loot (the same list in every browser for the same seed)
 *   Items.spawn(o)            add a loose item to the world        Items.remove(id)
 *   Items.step(dt)            simulate the ones that are moving
 *   Items.draw(camPos)        fill the instanced meshes (loose items and whatever characters are holding)
 */
(function () {
  'use strict';
  const HK = window.HK, G = HK.Geo, W = HK.World, col = HK.col, clamp = HK.clamp;
  const Items = HK.Items = {};
  const DEF = HK.ITEMS = {
    //                                                  damage, hurting part, [windup, swing, recover] s, stamina to swing, stamina to block it, how badly it blocks
    knife: { name: 'Knife', kind: 'weapon', cls: 'knife', dmg: 12, b: [0.05, 0.31, 0.035], tm: [0.15, 0.11, 0.2], stam: 8, hitCost: 9, guardEff: 1.5, throwDmg: 22, mass: 0.35, rank: 2 },
    sword: { name: 'Sword', kind: 'weapon', cls: 'sword', dmg: 23, b: [0.1, 0.94, 0.04], tm: [0.3, 0.15, 0.36], stam: 15, hitCost: 16, guardEff: 1, throwDmg: 18, mass: 1.2, rank: 5 },
    axe: { name: 'Axe', kind: 'weapon', cls: 'axe', dmg: 31, b: [0.16, 0.63, 0.12], tm: [0.42, 0.17, 0.44], stam: 20, hitCost: 27, guardEff: 1.15, throwDmg: 34, mass: 1.6, g2: -0.2, rank: 5 },
    spear: { name: 'Spear', kind: 'weapon', cls: 'spear', dmg: 24, b: [0.95, 1.52, 0.05], tm: [0.34, 0.14, 0.4], stam: 16, hitCost: 15, guardEff: 1.05, throwDmg: 40, mass: 1.3, g2: 0.55, rank: 4 },
    bow: { name: 'Bow', kind: 'weapon', cls: 'bow', dmg: 6, b: [0.1, 0.6, 0.05], tm: [0.25, 0.14, 0.3], stam: 8, hitCost: 6, guardEff: 2.2, throwDmg: 6, mass: 0.6, rank: 3 },
    arrows: { name: 'Arrows', kind: 'ammo', n: 6, mass: 0.3 },
    arrow: { name: 'Arrow', kind: 'ammo', n: 1, mass: 0.08 },
    backpack: { name: 'Backpack', kind: 'pack', mass: 1 },
    bandage: { name: 'Bandage', kind: 'heal', heal: 40, stack: 3, mass: 0.2 },
    cure: { name: 'Charcoal root', kind: 'cure', stack: 3, mass: 0.2 },
    ration: { name: 'Dried ration', kind: 'food', hunger: 45, heal: 6, stack: 5, mass: 0.3 },
    apple: { name: 'Wild apple', kind: 'food', hunger: 20, heal: 3, stack: 5, mass: 0.2 },
    meat: { name: 'Raw meat', kind: 'food', hunger: 34, heal: 0, stack: 5, mass: 0.5 },
    // the six things you can forage. Three of them are bad each match (which three is in the logbook).
    sunberry: { name: 'Sunberries', kind: 'food', forage: 1, hunger: 15, stack: 5, mass: 0.1 },
    duskberry: { name: 'Duskberries', kind: 'food', forage: 1, hunger: 15, stack: 5, mass: 0.1 },
    redcap: { name: 'Redcap', kind: 'food', forage: 1, hunger: 18, stack: 5, mass: 0.1 },
    browncap: { name: 'Browncap', kind: 'food', forage: 1, hunger: 18, stack: 5, mass: 0.1 },
    marshbulb: { name: 'Marsh bulb', kind: 'food', forage: 1, hunger: 22, stack: 5, mass: 0.15 },
    thornfruit: { name: 'Thornfruit', kind: 'food', forage: 1, hunger: 20, stack: 5, mass: 0.15 }
  };
  HK.FIST = { name: 'Fists', kind: 'weapon', cls: 'fist', dmg: 5, b: [-0.06, 0.1, 0.07], tm: [0.17, 0.11, 0.2], stam: 6, hitCost: 5, guardEff: 2.4, rank: 0 };
  HK.FORAGE = ['sunberry', 'duskberry', 'redcap', 'browncap', 'marshbulb', 'thornfruit'];
  Object.keys(DEF).forEach((k, i) => { DEF[k].id = k; DEF[k].idx = i; });
  Items.TYPES = Object.keys(DEF);

  // ------------------------------------------------------------------ shapes
  const steel = col(0xc5cad2), steelD = col(0x8d939c), wood = col(0x7b5a3c), woodD = col(0x4f3826), leather = col(0x3d2c22), leatherL = col(0x5a4232), iron = col(0x5f646c), cloth = col(0xd9d2bf),
    leatherS = col(0x6e4b30), brass = col(0x9c7c46), tan = col(0xb89b6a), white = col(0xe9e6dc), green = col(0x5d9a3e), greenD = col(0x35662c);
  const P = (g, c) => G.paint(g, c);
  // a flat case or a fitting round one, from y0 to y1 up y (r0 and r1 across its corners at each end), pressed to s across x
  const kase = (y0, y1, r0, r1, s, c) => P(G.place(G.place(G.cyl(r1, r0, y1 - y0, 4), 0, 0, 0, 0, Math.PI / 4, 0), 0, (y0 + y1) / 2, 0, 0, 0, 0, s, 1, 1), c);
  function arrowParts(dx, dz, rot) {
    const p = [];
    p.push(P(G.place(G.cyl(0.007, 0.007, 0.72, 5), dx, 0, dz), wood));
    p.push(P(G.place(new THREE.ConeGeometry(0.018, 0.07, 4), dx, 0.395, dz), steelD));
    for (let i = 0; i < 3; i++) p.push(P(G.place(G.box(0.002, 0.1, 0.028), dx + Math.cos(i * 2.094 + rot) * 0.014, -0.29, dz + Math.sin(i * 2.094 + rot) * 0.014, 0, -(i * 2.094 + rot), 0), white));
    return p;
  }
  function berryGeo(c1, c2, leafC) {
    const p = [], pos = [[0, 0.03, 0], [0.035, 0.035, 0.01], [-0.03, 0.04, 0.02], [0.01, 0.045, -0.035], [0, 0.075, 0], [-0.02, 0.07, -0.02]];
    pos.forEach((q, i) => p.push(P(G.place(G.ball(0.03, 1), q[0], q[1], q[2]), i % 2 ? c2 : c1)));
    p.push(P(G.place(G.ball(1, 0), 0.03, 0.1, 0.02, 0.3, 0.4, 0.2, 0.05, 0.008, 0.028), leafC));
    p.push(P(G.place(G.ball(1, 0), -0.03, 0.1, -0.01, -0.2, 2.2, 0.1, 0.05, 0.008, 0.028), leafC));
    return p;
  }
  function capGeo(capC, stemC, capR, dots) {
    const p = [];
    p.push(P(G.place(G.cyl(0.018, 0.026, 0.09, 7), 0, 0.045, 0), stemC));
    const cap = new THREE.SphereGeometry(capR, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.5);
    p.push(P(G.place(cap, 0, 0.075, 0, 0, 0, 0, 1, 0.75, 1), capC));
    p.push(P(G.place(G.cyl(capR, capR * 0.9, 0.006, 10), 0, 0.074, 0), stemC));
    if (dots) for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.3, r = capR * (0.35 + (i % 2) * 0.35); p.push(P(G.place(G.ball(0.009, 0), Math.cos(a) * r, 0.075 + capR * 0.75 * Math.sqrt(Math.max(0, 1 - (r / capR) * (r / capR))), Math.sin(a) * r), white)); }
    return p;
  }
  const SHAPES = {
    knife() {
      return [P(G.place(G.cyl(0.016, 0.018, 0.12, 7), 0, 0, 0), leather), P(G.place(G.box(0.02, 0.014, 0.06), 0, 0.065, 0), steelD),
        P(G.place(G.box(0.006, 0.2, 0.034), 0, 0.17, 0), steel), P(G.place(new THREE.ConeGeometry(0.02, 0.06, 4), 0, 0.3, 0, 0, Math.PI / 4, 0, 0.32, 1, 1.2), steel)];
    },
    sword() {
      return [P(G.place(G.ball(0.027, 1), 0, -0.145, 0), steelD), P(G.place(G.cyl(0.017, 0.019, 0.18, 7), 0, -0.04, 0), leather),
        P(G.place(G.box(0.03, 0.028, 0.24), 0, 0.07, 0), steelD), P(G.place(G.box(0.009, 0.78, 0.052), 0, 0.475, 0), steel),
        P(G.place(G.box(0.014, 0.76, 0.014), 0, 0.47, 0), steelD),
        P(G.place(new THREE.ConeGeometry(0.037, 0.09, 4), 0, 0.905, 0, 0, Math.PI / 4, 0, 0.26, 1, 1), steel)];
    },
    axe() {
      // the head: an iron socket round the haft, a cheek that flares out to the edge with a beard hanging below, and a
      // bright ground edge along it
      return [P(G.place(G.cyl(0.017, 0.02, 0.92, 7), 0, 0.15, 0), wood), P(G.place(G.box(0.04, 0.095, 0.07), 0, 0.53, 0.01), iron),
        P(G.place(G.place(G.cyl(0.115, 0.06, 0.12, 4), 0, 0, 0, 0, Math.PI / 4, 0), 0, 0.511, 0.102, Math.PI / 2 + 0.33, 0, 0, 0.1, 1, 1), iron),
        P(G.place(G.box(0.008, 0.165, 0.02), 0, 0.49, 0.166, 0.33, 0, 0), steel), P(G.place(G.cyl(0.022, 0.022, 0.05, 7), 0, -0.29, 0), leather)];
    },
    spear() {
      return [P(G.place(G.cyl(0.015, 0.017, 2.04, 7), 0, 0.27, 0), wood), P(G.place(G.cyl(0.021, 0.021, 0.1, 7), 0, 1.27, 0), leather),
        P(G.place(new THREE.ConeGeometry(0.045, 0.27, 4), 0, 1.42, 0, 0, Math.PI / 4, 0, 0.42, 1, 1), steel)];
    },
    bow() {
      const p = [], n = 8;
      const pt = t => [0, t * 0.64, -0.15 * t * t];
      for (let i = 0; i < n; i++) {
        const a = pt(-1 + i * 2 / n), b = pt(-1 + (i + 1) * 2 / n), len = Math.hypot(b[1] - a[1], b[2] - a[2]), ang = Math.atan2(b[2] - a[2], b[1] - a[1]);
        const r = 0.011 + 0.008 * (1 - Math.abs(-1 + (i + 0.5) * 2 / n));
        p.push(P(G.place(G.cyl(r, r, len * 1.04, 6), 0, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, ang, 0, 0), woodD));
      }
      p.push(P(G.place(G.cyl(0.021, 0.021, 0.13, 7), 0, 0, 0), leather));
      return p;
    },
    bowstring() { return [P(G.place(G.cyl(0.003, 0.003, 1.28, 4), 0, 0, -0.15), cloth)]; },
    // carried, not in hand (rig.js draws them on the body): a sword's hilt and the scabbard it sits in, and a knife's
    // handle and its sheath, each in its weapon's own frame, so the hilt sits on the mouth of the case. The cases are
    // brown leather, flat (a square turned to face the axes, then pressed thin: case(), from y0 to y1, r0 and r1 across
    // the corners there) and tapering, with brass fittings a little proud of the leather: on a scabbard a locket round
    // its mouth, a ring a third of the way down that the hanger strap from the belt holds (hanger, rig.js), a dark band
    // and a long chape over the tip, so it reads as a scabbard and not a stick even from behind, edge on.
    hilt() { return SHAPES.sword().slice(0, 3); },
    scabbard() {
      return [kase(0.08, 0.88, 0.046, 0.038, 0.34, leatherS), kase(0.075, 0.15, 0.0495, 0.0485, 0.4, brass),
        kase(0.3, 0.318, 0.0462, 0.046, 0.4, brass), kase(0.6, 0.635, 0.0428, 0.0425, 0.38, leather),
        kase(0.8, 0.886, 0.0408, 0.0402, 0.4, brass),
        P(G.place(G.place(new THREE.ConeGeometry(0.0402, 0.06, 4), 0, 0, 0, 0, Math.PI / 4, 0), 0, 0.916, 0, 0, 0, 0, 0.4, 1, 1), brass)];
    },
    // a strap one metre long up y (rig.js stretches it from the scabbard's ring to the belt)
    hanger() { return [P(G.place(G.box(0.0055, 1, 0.022), 0, 0.5, 0), leather)]; },
    khilt() { return SHAPES.knife().slice(0, 2); },
    sheath() {
      return [kase(0.06, 0.28, 0.032, 0.026, 0.42, leatherS), P(G.place(G.box(0.03, 0.02, 0.05), 0, 0.09, 0), leather),
        kase(0.255, 0.282, 0.0272, 0.0262, 0.5, brass),
        P(G.place(G.place(new THREE.ConeGeometry(0.0262, 0.05, 4), 0, 0, 0, 0, Math.PI / 4, 0), 0, 0.307, 0, 0, 0, 0, 0.5, 1, 1), brass)];
    },
    arrow() { return arrowParts(0, 0, 0); },
    arrows() {
      let p = [];
      [[0, 0], [0.016, 0.008], [-0.014, 0.01], [0.004, -0.016], [-0.008, -0.012]].forEach((o, i) => { p = p.concat(arrowParts(o[0], o[1], i)); });
      p.push(P(G.place(G.cyl(0.03, 0.03, 0.04, 8), 0, -0.05, 0), leather));
      return p;
    },
    backpack() {
      return [P(G.place(G.ball(1, 1), 0, 0.2, 0, 0, 0, 0, 0.17, 0.21, 0.1), col(0x6b5335)), P(G.place(G.box(0.26, 0.1, 0.17), 0, 0.33, 0.005), col(0x574229)),
        P(G.place(G.box(0.04, 0.3, 0.02), 0.09, 0.2, -0.09), leather), P(G.place(G.box(0.04, 0.3, 0.02), -0.09, 0.2, -0.09), leather),
        P(G.place(G.box(0.1, 0.07, 0.03), 0, 0.14, 0.1), col(0x574229))];
    },
    bandage() { return [P(G.place(G.cyl(0.04, 0.04, 0.07, 10), 0, 0.04, 0, Math.PI / 2, 0, 0), white), P(G.place(G.cyl(0.012, 0.012, 0.072, 6), 0, 0.04, 0, Math.PI / 2, 0, 0), col(0xb03a30))]; },
    cure() { return [P(G.place(G.lump(G.cyl(0.02, 0.032, 0.16, 6), 0.3, 9, 2), 0, 0.03, 0, 0, 0, 1.3), col(0x2a2622)), P(G.place(G.cyl(0.012, 0.02, 0.09, 5), 0.05, 0.04, 0.03, 0.3, 0, 0.6), col(0x3a342e))]; },
    ration() { return [P(G.place(G.box(0.13, 0.055, 0.09), 0, 0.03, 0), tan), P(G.place(G.box(0.135, 0.012, 0.02), 0, 0.045, 0), leather), P(G.place(G.box(0.02, 0.058, 0.094), 0, 0.03, 0), leather)]; },
    apple() { return [P(G.place(G.ball(0.045, 1), 0, 0.045, 0, 0, 0, 0, 1, 0.92, 1), (x, y, z, nx, ny, nz, o) => { o.copy(col(0xb5372c)).lerp(col(0x9bb04a), clamp(0.5 + x * 14, 0, 1) * 0.8); }), P(G.place(G.cyl(0.004, 0.004, 0.03, 4), 0, 0.095, 0), woodD)]; },
    meat() { return [P(G.place(G.lump(G.ball(1, 1), 0.2, 2, 6), 0, 0.045, 0, 0, 0, 0, 0.085, 0.045, 0.06), col(0xa8463f)), P(G.place(G.cyl(0.012, 0.012, 0.09, 5), 0.08, 0.045, 0, 0, 0, 1.57), white)]; },
    sunberry() { return berryGeo(col(0xf2b21c), col(0xe98a16), green); },
    duskberry() { return berryGeo(col(0x3b2f7a), col(0x241d52), greenD); },
    redcap() { return capGeo(col(0xc8382b), white, 0.055, true); },
    browncap() { return capGeo(col(0x8a5a34), col(0xd8c9a8), 0.06, false); },
    marshbulb() { return [P(G.place(G.ball(0.045, 1), 0, 0.04, 0, 0, 0, 0, 1, 0.85, 1), col(0xe8e2c6)), P(G.place(G.cyl(0.004, 0.012, 0.13, 5), 0, 0.13, 0, 0.12, 0, 0.1), green), P(G.place(G.cyl(0.003, 0.01, 0.1, 5), 0.012, 0.12, 0.01, -0.2, 0, -0.3), greenD)]; },
    thornfruit() {
      const p = [P(G.place(G.ball(0.045, 1), 0, 0.05, 0), col(0x6f8f3a))];
      for (let i = 0; i < 9; i++) { const a = i * 2.4, e = 0.5 + (i % 3) * 0.75; p.push(P(G.place(new THREE.ConeGeometry(0.009, 0.035, 4), Math.sin(e) * Math.cos(a) * 0.055, 0.05 + Math.cos(e) * 0.055, Math.sin(e) * Math.sin(a) * 0.055, Math.sin(a) * e, 0, -Math.cos(a) * e), col(0x44642a))); }
      return p;
    }
  };
  // where each shape touches the ground (local points) and how thick it is there; a long item needs more than one
  const BODY = {
    knife: { pts: [[0, -0.06, 0], [0, 0.31, 0], [0, 0.07, 0.03]], r: 0.016 },
    sword: { pts: [[0, -0.15, 0], [0, 0.45, 0], [0, 0.94, 0], [0, 0.07, 0.12], [0, 0.07, -0.12]], r: 0.016 },
    axe: { pts: [[0, -0.3, 0], [0, 0.6, 0], [0, 0.52, 0.18]], r: 0.02 },
    spear: { pts: [[0, -0.75, 0], [0, 0.3, 0], [0, 1.52, 0]], r: 0.02 },
    bow: { pts: [[0, -0.64, -0.15], [0, 0.64, -0.15], [0, 0, 0.02]], r: 0.016 },
    arrow: { pts: [[0, -0.36, 0], [0, 0.42, 0]], r: 0.012 },
    arrows: { pts: [[0, -0.36, 0], [0, 0.42, 0], [0.02, 0, 0.02]], r: 0.03 },
    backpack: { pts: [[0.13, 0.05, 0.07], [-0.13, 0.05, 0.07], [0.13, 0.05, -0.07], [-0.13, 0.05, -0.07], [0.1, 0.36, 0], [-0.1, 0.36, 0]], r: 0.05 },
    ration: { pts: [[0.06, 0.03, 0.04], [-0.06, 0.03, 0.04], [0.06, 0.03, -0.04], [-0.06, 0.03, -0.04]], r: 0.03 }
  };
  const ROUND = { bandage: 0.04, cure: 0.035, apple: 0.045, meat: 0.045, sunberry: 0.04, duskberry: 0.04, redcap: 0.03, browncap: 0.03, marshbulb: 0.04, thornfruit: 0.05 };
  for (const k in ROUND) BODY[k] = { pts: [[0, ROUND[k], 0]], r: ROUND[k], round: true };
  Items.BODY = BODY;
  // small things are drawn a little larger than life so they can be spotted in the grass
  const DRAW_SCALE = { bandage: 1.5, cure: 1.6, ration: 1.4, apple: 1.6, meat: 1.5, sunberry: 1.7, duskberry: 1.7, redcap: 1.8, browncap: 1.8, marshbulb: 1.7, thornfruit: 1.6 };

  const meshes = {};         // type -> InstancedMesh
  let mat = null;
  Items.build = function (scene) {
    mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    for (const k in SHAPES) {
      const g = G.merge(SHAPES[k]()), cap = DEF[k] && (DEF[k].forage || k === 'arrow') ? 200 : 96;
      const im = new THREE.InstancedMesh(g, mat, cap);
      im.count = 0; im.frustumCulled = false; im.castShadow = true; im.matrixAutoUpdate = false;
      scene.add(im);
      meshes[k] = im;
    }
  };

  // ------------------------------------------------------------------ loose items
  const list = Items.list = new Map();
  let nextLocal = 1;
  Items.myTag = 'L';            // set to something unique per browser online, so two players never mint the same id
  Items.newId = () => Items.myTag + (nextLocal++);
  const _v = new THREE.Vector3(), _n = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3();

  // Lay an item down as if it had already come to rest: long things flat along the ground, round things sitting on it.
  function restPose(it, yaw) {
    const d = DEF[it.type], body = BODY[it.type];
    const gy = W.support(it.pos.x, it.pos.z, it.pos.y + 0.6);
    const onGround = Math.abs(gy - W.h(it.pos.x, it.pos.z)) < 0.02;
    if (onGround) W.normal(it.pos.x, it.pos.z, _n); else _n.set(0, 1, 0);
    if (body.round || it.type === 'backpack' || it.type === 'ration') {
      _a.set(Math.sin(yaw), 0, Math.cos(yaw)); _a.addScaledVector(_n, -_a.dot(_n)).normalize();   // forward along the ground
      _b.crossVectors(_n, _a);                                                                    // right
      _m.makeBasis(_b, _n, _a);
      it.quat.setFromRotationMatrix(_m);
      it.pos.y = gy + 0.005;
    } else {
      // local +Y (the length) along the ground, local +X (the flat side) up
      _a.set(Math.sin(yaw), 0, Math.cos(yaw)); _a.addScaledVector(_n, -_a.dot(_n)).normalize();
      _b.crossVectors(_n, _a);
      _m.makeBasis(_n, _a, _b);
      it.quat.setFromRotationMatrix(_m);
      it.pos.y = gy + body.r + 0.004;
    }
    it.state = 0; it.vel.set(0, 0, 0); it.ang.set(0, 0, 0);
    void d;
  }
  Items.known = type => typeof type === 'string' && Object.prototype.hasOwnProperty.call(DEF, type) && !!BODY[type];
  Items.spawn = function (o) {
    const it = {
      id: o.id || Items.newId(), type: o.type, n: o.n || (DEF[o.type].n || 1),
      pos: new THREE.Vector3(o.x, o.y, o.z), quat: new THREE.Quaternion(), vel: new THREE.Vector3(), ang: new THREE.Vector3(),
      state: 0, restT: 0, age: 0, thrownBy: o.thrownBy || null, hitDone: false, mine: !!o.mine, stuck: false
    };
    if (o.q) it.quat.set(o.q[0], o.q[1], o.q[2], o.q[3]).normalize();
    if (o.v) { it.vel.set(o.v[0], o.v[1], o.v[2]); it.state = 1; }
    if (o.w) it.ang.set(o.w[0], o.w[1], o.w[2]);
    if (o.rest) restPose(it, o.yaw || 0);
    if (o.stuck) { it.stuck = true; it.state = 0; }
    list.set(it.id, it);
    return it;
  };
  Items.remove = function (id) { list.delete(id); };
  Items.get = id => list.get(id);
  Items.clear = function () { list.clear(); nextLocal = 1; };

  // ------------------------------------------------------------------ rigid bodies
  const GRAV = 13;
  const _rel = new THREE.Vector3(), _vp = new THREE.Vector3(), _rn = new THREE.Vector3(), _t = new THREE.Vector3(), _rt = new THREE.Vector3(), _w = new THREE.Vector3(), _qd = new THREE.Quaternion();
  function stepBody(it, dt) {
    const body = BODY[it.type], d = DEF[it.type], invM = 1 / (d.mass || 0.3);
    let ext = 0.05;
    for (const p of body.pts) ext = Math.max(ext, Math.hypot(p[0], p[1], p[2]));
    const invI = invM / (ext * ext * 0.34 + 0.0006);
    it.vel.y -= GRAV * dt;
    it.pos.addScaledVector(it.vel, dt);
    const w = it.ang;
    _qd.set(w.x * dt * 0.5, w.y * dt * 0.5, w.z * dt * 0.5, 0).multiply(it.quat);
    it.quat.x += _qd.x; it.quat.y += _qd.y; it.quat.z += _qd.z; it.quat.w += _qd.w; it.quat.normalize();
    let contacts = 0, maxPen = 0;
    for (let i = 0; i < body.pts.length; i++) {
      const p = body.pts[i];
      _rel.set(p[0], p[1], p[2]).applyQuaternion(it.quat);
      const wx = it.pos.x + _rel.x, wy = it.pos.y + _rel.y, wz = it.pos.z + _rel.z;
      const th = W.h(wx, wz), gh = W.support(wx, wz, wy + 0.25), pen = gh + body.r - wy;
      if (pen <= 0) continue;
      contacts++;
      if (pen > maxPen) maxPen = pen;
      if (gh - th < 0.02) W.normal(wx, wz, _n); else _n.set(0, 1, 0);
      _vp.crossVectors(it.ang, _rel).add(it.vel);
      const vn = _vp.dot(_n);
      if (vn < 0) {
        _rn.crossVectors(_rel, _n);
        const j = -(1 + (vn < -1.2 ? 0.28 : 0)) * vn / (invM + _rn.lengthSq() * invI);
        it.vel.addScaledVector(_n, j * invM); it.ang.addScaledVector(_rn, j * invI);
        _t.copy(_vp).addScaledVector(_n, -vn);
        const vt = _t.length();
        if (vt > 1e-4) {
          _t.multiplyScalar(1 / vt);
          _rt.crossVectors(_rel, _t);
          const jt = Math.min(0.75 * j, vt / (invM + _rt.lengthSq() * invI));
          it.vel.addScaledVector(_t, -jt * invM); it.ang.addScaledVector(_rt, -jt * invI);
        }
      }
    }
    if (maxPen > 0) it.pos.y += maxPen * 0.85;
    if (it.fly && contacts) {
      // a spear that lands point first stays stuck in the ground
      it.fly = 0;
      if (it.vel.lengthSq() > 30) { it.state = 0; it.vel.set(0, 0, 0); it.ang.set(0, 0, 0); if (it.mine) HK.emit('itemRest', it); HK.emit('sfx', 'thunk', it.pos.x, it.pos.y, it.pos.z); return; }
    }
    // trunks, rocks and stones
    const ox = it.pos.x, oz = it.pos.z;
    if (W.collide(it.pos, body.r + 0.06, it.pos.y, it.pos.y + 0.15)) {
      _n.set(it.pos.x - ox, 0, it.pos.z - oz);
      const l = _n.length();
      if (l > 1e-5) { _n.multiplyScalar(1 / l); const vn = it.vel.dot(_n); if (vn < 0) it.vel.addScaledVector(_n, -1.35 * vn); it.ang.multiplyScalar(0.7); }
    }
    // water slows things and they sink to the bottom
    const lv = W.levelAt(it.pos.x, it.pos.z);
    if (it.pos.y < lv && W.h(it.pos.x, it.pos.z) < lv) { it.vel.multiplyScalar(1 - 3.2 * dt); it.vel.y += GRAV * 0.55 * dt; it.ang.multiplyScalar(1 - 3 * dt); }
    it.ang.multiplyScalar(1 - (contacts ? 5 : 0.4) * dt);
    if (contacts) { it.vel.x *= 1 - 2.2 * dt; it.vel.z *= 1 - 2.2 * dt; }
    if (contacts && it.vel.lengthSq() < 0.05 && it.ang.lengthSq() < 0.5) { it.restT += dt; if (it.restT > 0.35) { it.state = 0; it.vel.set(0, 0, 0); it.ang.set(0, 0, 0); if (it.mine) HK.emit('itemRest', it); } }
    else it.restT = 0;
    if (it.pos.y < -30) { it.pos.y = W.h(it.pos.x, it.pos.z) + 0.2; it.vel.set(0, 0, 0); }
  }
  Items.step = function (dt) {
    for (const it of list.values()) {
      it.age += dt;
      if (it.state !== 1) continue;
      // two half steps keep fast throws from tunnelling through the ground
      stepBody(it, dt * 0.5);
      if (it.state === 1) stepBody(it, dt * 0.5);
    }
  };
  // give a resting item a shove (someone walked into it)
  Items.kick = function (it, vx, vy, vz) {
    if (it.stuck) return;
    it.state = 1; it.restT = 0; it.mine = true;
    it.vel.set(vx, vy, vz);
    it.ang.set((Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9);
  };

  // ------------------------------------------------------------------ this match's loot
  Items.genLoot = function (seed) {
    Items.clear();
    const r = HK.rng(seed), ch = W.CENTER_H + 0.5;
    let id = 1;
    const put = (type, x, z, n, y) => { Items.spawn({ id: 'i' + (id++), type, n, x, y: y == null ? W.h(x, z) + 1 : y, z, rest: true, yaw: r() * 6.283 }); };
    const ring = (types, r0, r1) => {
      types.forEach(t => {
        for (let k = 0; k < 30; k++) {
          const a = r() * 6.283, d = r.range(r0, r1), x = Math.cos(a) * d, z = Math.sin(a) * d;
          if (W.pillars.some(p => Math.hypot(p.x - x, p.z - z) < 0.9) || d < 1.6) continue;
          put(t, x, z); return;
        }
      });
    };
    void ch;
    // the best of it is on the stone dais; lesser things lie between the dais and the starting stones
    ring(['sword', 'sword', 'axe', 'axe', 'spear', 'spear', 'bow', 'bow', 'arrows', 'arrows', 'arrows', 'backpack', 'backpack', 'backpack', 'bandage', 'bandage', 'cure', 'cure', 'ration', 'ration', 'ration', 'knife', 'knife'], 1.8, 5.6);
    ring(['knife', 'knife', 'knife', 'knife', 'ration', 'ration', 'apple', 'apple', 'apple', 'bandage', 'bandage', 'arrows', 'backpack', 'knife', 'apple', 'ration'], 8.5, 17);
    // caches by fallen logs
    const table = [['knife', 22], ['sword', 9], ['axe', 9], ['spear', 10], ['bow', 9], ['arrows', 15], ['bandage', 12], ['ration', 10], ['cure', 5], ['backpack', 6]];
    const tot = table.reduce((s, t) => s + t[1], 0);
    const roll = () => { let k = r() * tot; for (const t of table) { k -= t[1]; if (k <= 0) return t[0]; } return 'knife'; };
    W.caches.forEach(c => {
      const n = r.int(2, 4);
      for (let i = 0; i < n; i++) { const a = r() * 6.283, d = r.range(0.7, 1.9); put(roll(), c.x + Math.cos(a) * d, c.z + Math.sin(a) * d); }
      if (r() < 0.5) put('arrows', c.x + r.range(-1.5, 1.5), c.z + r.range(-1.5, 1.5));
    });
    // landmarks: a good find at each (the Elder Oak's is up on its branches)
    for (const l of (W.landmarks || [])) {
      const ring = (t, d, y) => { const a = r() * 6.283; put(t, l.x + Math.cos(a) * d, l.z + Math.sin(a) * d, undefined, y); };
      if (l.kind === 'spire') { ring('bow', 3.6); ring('arrows', 3.9); ring('arrows', 4.2); ring('bandage', 3.4); }
      else if (l.kind === 'arch') { ring(r() < 0.5 ? 'sword' : 'axe', 1.2); ring('backpack', 1.6); ring('ration', 1.4); ring('cure', 1.1); }
      else if (l.kind === 'elder' && l.tree) { const y = l.tree.perchY + 0.6; ring('spear', 2.1, y); ring('ration', 1.9, y); ring('bandage', 2.3, y); ring('arrows', 2.0, y); }
      else if (l.kind === 'stones') { const q = l.list[l.list.length - 1]; put('knife', q.x, q.z, undefined, W.WATER_Y + 1); put('cure', q.x + 0.2, q.z + 0.2, undefined, W.WATER_Y + 1); }
    }
    // forage: berries by bushes, mushrooms under trees, bulbs at the water's edge, thornfruit among rocks, apples under oaks
    const bush = W.bushes;
    for (let i = 0; i < bush.length; i += 5) {
      const b = bush[(i + r.int(0, 4)) % bush.length], t = r() < 0.5 ? 'sunberry' : 'duskberry', n = r.int(1, 3);
      for (let k = 0; k < n; k++) { const a = r() * 6.283, d = b.s * 0.95 + r.range(0, 0.5); put(t, b.x + Math.cos(a) * d, b.z + Math.sin(a) * d); }
    }
    const trees = W.trees;
    for (let i = 0; i < trees.length; i += 14) {
      const t = trees[(i + r.int(0, 13)) % trees.length];
      if (t.type === 'oak' && r() < 0.45) { for (let k = 0; k < 2; k++) { const a = r() * 6.283, d = r.range(1.2, 3.2); put('apple', t.x + Math.cos(a) * d, t.z + Math.sin(a) * d); } continue; }
      const ty = r() < 0.5 ? 'redcap' : 'browncap', n = r.int(1, 3);
      for (let k = 0; k < n; k++) { const a = r() * 6.283, d = t.r + r.range(0.25, 0.9); put(ty, t.x + Math.cos(a) * d, t.z + Math.sin(a) * d); }
    }
    W.ponds.forEach(p => {
      for (let k = 0; k < 7; k++) { const a = r() * 6.283, d = p.r * r.range(1.04, 1.22), x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d; if (W.h(x, z) > 0.05) put('marshbulb', x, z); }
    });
    const rocks = W.rocks;
    for (let i = 0; i < rocks.length; i += 6) {
      const k = rocks[(i + r.int(0, 5)) % rocks.length];
      if (k.s < 0.7) continue;
      const a = r() * 6.283, d = k.s * 0.9 + r.range(0.3, 0.8);
      put('thornfruit', k.x + Math.cos(a) * d, k.z + Math.sin(a) * d);
    }
    Items.lootCount = id - 1;
  };

  // ------------------------------------------------------------------ drawing
  const counts = {};
  Items.beginDraw = function () { for (const k in meshes) counts[k] = 0; };
  // draw one instance of a shape at a matrix (used for items in hands, arrows in flight, bow strings)
  Items.drawAt = function (type, m) {
    const im = meshes[type];
    if (!im || counts[type] >= im.instanceMatrix.count) return;
    im.setMatrixAt(counts[type]++, m);
  };
  // one lying loose (also something being picked up, until the hand gets to it: rig.js)
  Items.drawLying = function (type, pos, quat) {
    const sc = DRAW_SCALE[type] || 1;
    _s.set(sc, sc, sc);
    Items.drawAt(type, _m.compose(pos, quat, _s));
    if (type === 'bow') Items.drawAt('bowstring', _m);
  };
  Items.drawLoose = function (cam, range) {
    const r2 = range * range;
    for (const it of list.values()) {
      const dx = it.pos.x - cam.x, dz = it.pos.z - cam.z;
      if (dx * dx + dz * dz > r2) continue;
      Items.drawLying(it.type, it.pos, it.quat);
    }
  };
  Items.endDraw = function () {
    for (const k in meshes) { const im = meshes[k]; im.count = counts[k]; im.instanceMatrix.needsUpdate = true; }
  };
  // the loose item a player is most likely reaching for: near them, and closest to where they are looking
  Items.pickTarget = function (pos, eye, dir, reach) {
    let best = null, bs = 1e9;
    for (const it of list.values()) {
      const dx = it.pos.x - pos.x, dz = it.pos.z - pos.z, dy = it.pos.y - pos.y, d2 = dx * dx + dz * dz;
      if (d2 > reach * reach || dy > 2.2 || dy < -1.2) continue;
      if (it.state === 1 && it.vel.lengthSq() > 9) continue;
      _v.subVectors(it.pos, eye);
      const along = _v.dot(dir), perp = Math.sqrt(Math.max(0, _v.lengthSq() - along * along));
      const score = perp + (along < 0 ? 2 : 0) + Math.sqrt(d2) * 0.25;
      if (score < bs) { bs = score; best = it; }
    }
    return best;
  };
})();
