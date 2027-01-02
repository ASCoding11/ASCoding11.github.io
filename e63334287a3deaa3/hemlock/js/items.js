/*
 * Starving Trials: things you can pick up. Their stats, their shapes (modelled in code), the loot placed on the map, and a small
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
  // Every shape is made twice: as it is close by, and plainer (rough on) for one lying further off than Items.nearDist,
  // where its turns of cord and its seeds could not be told apart anyway.
  let rough = false;
  const ball = (rad, d) => G.ball(rad, rough ? Math.max(0, (d == null ? 1 : d) - (d > 2 ? 2 : 1)) : d);
  // how much each part shines (Items.build's material): metal a lot, fruit and polished wood a little, cloth not at all
  const shiny = (k, g) => { g.userData.gloss = k; return g; };
  // a tube through points [x, y, z] with a radius at each
  const tube = (pts, rad, n, c) => {
    // (closed at both ends)
    const v = pts.map(p => new THREE.Vector3(p[0], p[1], p[2])), m = v.length - 1, a = v[0].clone().lerp(v[1], -1e-3), b = v[m].clone().lerp(v[m - 1], -1e-3);
    return P(G.tube([a, ...v, b], [1e-4, ...rad, 1e-4], rough ? Math.min(n, 4) : n), c);
  };
  // A blade up +Y with a ridge along each side and an edge front and back. Rows: [y, how far the edge is out in +z, and
  // in -z, half the thickness at the ridge]. The faces are flat and the bevel by the edge is bright where it is ground.
  function blade(rows, face, edge, bevel) {
    const v = [], c = [], q = new THREE.Color(), k = bevel == null ? 0.62 : bevel;
    const put = (p, t) => { v.push(p[0], p[1], p[2]); q.copy(face).lerp(edge, t); c.push(q.r, q.g, q.b); };
    const quad = (a, b, d, e, t) => { put(a, t); put(b, t); put(d, t); put(a, t); put(d, t); put(e, t); };
    for (let i = 0; i < rows.length - 1; i++) {
      const [y0, a0, b0, t0] = rows[i], [y1, a1, b1, t1] = rows[i + 1];
      for (const sx of [1, -1]) for (const sz of [1, -1]) {
        const w0 = sz > 0 ? a0 : b0, w1 = sz > 0 ? a1 : b1;
        const r0 = [sx * t0, y0, 0], r1 = [sx * t1, y1, 0], m0 = [sx * t0 * 0.62, y0, sz * w0 * k], m1 = [sx * t1 * 0.62, y1, sz * w1 * k], e0 = [0, y0, sz * w0], e1 = [0, y1, sz * w1];
        const f = sx * sz > 0;
        if (f) { quad(r0, r1, m1, m0, 0); quad(m0, m1, e1, e0, 1); } else { quad(r0, m0, m1, r1, 0); quad(m0, e0, e1, m1, 1); }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    g.computeVertexNormals();
    return shiny(1, g);
  }
  // a grip bound with cord or a leather strip: turns of it, one beside another, from y0 to y1
  function wrap(y0, y1, r, turns, c, n) {
    if (rough) return P(G.place(G.cyl(r, r, y1 - y0, 5, true), 0, (y0 + y1) / 2, 0), c);
    const pts = [], rad = [];
    for (let i = 0; i <= turns * 2; i++) { pts.push([0, y0 + (y1 - y0) * i / (turns * 2), 0]); rad.push(r * (i % 2 ? 1.1 : 0.93)); }
    return tube(pts, rad, n || 8, (x, y, z, nx, ny, nz, o) => { o.copy(c).multiplyScalar(Math.hypot(x, z) > r ? 1.12 : 0.62); });
  }
  // wood, its grain running along y
  const grain = c => (x, y, z, nx, ny, nz, o) => { o.copy(c).multiplyScalar(0.8 + 0.4 * HK.vnoise(Math.atan2(z, x) * 1.6 + 7, y * 9, 5)); };
  // a leaf: along +x from (x, y, z), turned by yaw, drooping
  function leafG(x, y, z, yaw, len, wd, c) {
    const g = new THREE.PlaneGeometry(1, 1, rough ? 2 : 4, rough ? 1 : 2), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const t = p.getX(i) + 0.5, w = p.getY(i) * 2, h = Math.sin(Math.PI * Math.pow(t, 0.8)) * wd; p.setXYZ(i, t * len, -0.35 * len * t * t + Math.abs(w) * h * 0.35 + 0.1 * len * t, w * h); }
    g.computeVertexNormals();
    const b = g.clone(), ix = b.index.array; for (let i = 0; i < ix.length; i += 3) { const k = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = k; }
    const nb = b.attributes.normal; for (let i = 0; i < nb.count; i++) nb.setXYZ(i, -nb.getX(i), -nb.getY(i), -nb.getZ(i));
    const f = (px, py, pz, nx, ny, nz, o) => o.copy(c).multiplyScalar(Math.abs(pz) < wd * 0.1 ? 1.25 : 0.95);
    return [P(G.place(g, x, y, z, 0, yaw, 0), c), P(G.place(b, x, y, z, 0, yaw, 0), c)].map(q => shiny(0.12, q));
  }
  // a shape turned on its axis: rows [radius, y]
  const turned = (rows, n, c) => P(new THREE.LatheGeometry(rows.map(r => new THREE.Vector2(Math.max(r[0], 1e-4), r[1])), rough ? Math.min(n, 7) : n), c);
  function arrowParts(dx, dz, rot) {
    const p = [], a0 = [];
    p.push(P(G.place(G.cyl(0.0055, 0.0065, 0.72, 6), dx, 0, dz), wood));
    p.push(G.place(blade([[0.345, 0.004, 0.004, 0.005], [0.352, 0.021, 0.021, 0.005], [0.38, 0.012, 0.012, 0.004], [0.43, 0.0005, 0.0005, 0.0005]], steelD, steel), dx, 0, dz, 0, rot, 0));
    p.push(P(G.place(G.cyl(0.0085, 0.0085, 0.02, 6), dx, 0.337, dz), cloth), P(G.place(G.cyl(0.0085, 0.007, 0.018, 6), dx, -0.352, dz), leather));
    // three feathers, each cut long and low toward the front
    for (let i = 0; i < 3; i++) {
      const a = i * 2.094 + rot, s = Math.sin(a), c = Math.cos(a), g = new THREE.BufferGeometry(), v = [], F = [[-0.335, 0.005], [-0.34, 0.03], [-0.315, 0.034], [-0.245, 0.018], [-0.225, 0.005]];
      const at = q => [dx + c * q[1], q[0], dz + s * q[1]];
      for (let k = 1; k < F.length - 1; k++) { const A = at(F[0]), B = at(F[k]), C = at(F[k + 1]); v.push(...A, ...B, ...C, ...A, ...C, ...B); }
      g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals();
      p.push(P(g, i ? white : col(0xb5543c)));
    }
    return p;
  }
  function berryGeo(c1, c2, leafC) {
    const p = [], pos = [[0, 0.03, 0], [0.037, 0.034, 0.012], [-0.032, 0.036, 0.022], [0.012, 0.038, -0.036], [0.002, 0.075, 0.002], [-0.028, 0.066, -0.022], [0.03, 0.068, -0.012], [0.004, 0.064, 0.034]];
    // (each lighter where the light comes through its top, with the dark dimple of the flower's end)
    pos.forEach((q, i) => p.push(shiny(0.7, P(G.place(ball(0.026 + 0.003 * (i % 3), 2), q[0], q[1], q[2]), (x, y, z, nx, ny, nz, o) => { o.copy(c1).lerp(c2, clamp(0.5 - ny * 0.6 + (i % 2) * 0.2, 0, 1)); }))));
    if (!rough) pos.slice(0, 4).forEach(q => p.push(P(G.place(ball(0.005, 0), q[0] * 1.6, q[1], q[2] * 1.6), woodD)));
    p.push(tube([[0, 0.09, 0], [0.004, 0.118, 0.003], [-0.004, 0.14, 0.01]], [0.004, 0.0035, 0.003], 5, woodD));
    return p.concat(leafG(0, 0.112, 0, 0.4, 0.085, 0.026, leafC), leafG(0, 0.112, 0, 2.6, 0.08, 0.025, leafC), leafG(0, 0.12, 0, 4.5, 0.06, 0.02, leafC));
  }
  // a mushroom: a cap with its rim rolled under, gills beneath it, a swelling stem with a torn ring
  function capGeo(capC, stemC, capR, dots) {
    const p = [], h = capR * 0.72, g = turned([[0, 0.074 + h], [capR * 0.45, 0.074 + h * 0.93], [capR * 0.8, 0.074 + h * 0.62], [capR * 0.98, 0.074 + h * 0.22], [capR, 0.074], [capR * 0.95, 0.068]].reverse(), 18, (x, y, z, nx, ny, nz, o) => { o.copy(capC).multiplyScalar(0.72 + 0.4 * clamp((y - 0.07) / h, 0, 1)); });
    p.push(shiny(0.4, g));
    if (!rough) p.push(P(turned([[capR * 0.95, 0.069], [capR * 0.6, 0.076], [0.014, 0.079]].reverse(), 36, stemC), (x, y, z, nx, ny, nz, o) => { o.copy(stemC).multiplyScalar(0.62 + 0.3 * (Math.sin(Math.atan2(z, x) * 18) > 0 ? 1 : 0)); }));
    p.push(tube([[0.004, -0.004, 0], [0.002, 0.012, 0.002], [0, 0.04, 0.001], [0, 0.082, 0]], [0.021, 0.026, 0.017, 0.016], 10, (x, y, z, nx, ny, nz, o) => { o.copy(stemC).multiplyScalar(0.78 + 0.25 * clamp(y / 0.06, 0, 1)); }));
    if (!rough) p.push(P(turned([[0.031, 0.05], [0.018, 0.06]], 10, stemC), stemC));
    if (dots) for (let i = 0; i < 11; i += rough ? 2 : 1) {
      const a = i * 2.4 + 0.3, t = 0.16 + 0.76 * (i / 10), r = capR * t, y = 0.074 + h * Math.sqrt(Math.max(0, 1 - t * t)) * 0.985;
      p.push(P(G.place(ball(1, 1), Math.cos(a) * r, y, Math.sin(a) * r, 0, 0, 0, 0.0085 - 0.003 * t, 0.0045, 0.0085 - 0.003 * t), white));
    }
    return p;
  }
  const SHAPES = {
    knife() {
      return [wrap(-0.058, 0.052, 0.0165, 6, leatherL), shiny(1, P(G.place(G.box(0.02, 0.013, 0.062, 1, 1, 1), 0, 0.062, 0), steelD)), P(G.place(ball(0.019, 1), 0, -0.064, 0, 0, 0, 0, 1, 0.7, 1), woodD),
        blade([[0.066, 0.014, 0.013, 0.004], [0.09, 0.019, 0.015, 0.004], [0.2, 0.021, 0.015, 0.0036], [0.27, 0.017, 0.014, 0.0028], [0.3, 0.009, 0.011, 0.002], [0.33, 0.0005, 0.004, 0.0005]], steelD, steel)];
    },
    sword() {
      // (its first three parts are the hilt: see hilt below)
      const guard = G.tube([[0, 0.052, -0.125], [0, 0.066, -0.075], [0, 0.071, 0], [0, 0.066, 0.075], [0, 0.052, 0.125]].map(q => new THREE.Vector3(...q)), [0.0125, 0.0095, 0.0135, 0.0095, 0.0125], 7);
      return [shiny(0.9, G.merge([turned([[0, -0.176], [0.017, -0.171], [0.028, -0.152], [0.026, -0.136], [0.015, -0.124]], 10, steelD), P(G.place(ball(0.008, 1), 0, -0.177, 0), brass)])),
        wrap(-0.126, 0.056, 0.0175, 9, leatherL), shiny(0.9, G.merge([P(guard, steelD), P(G.place(ball(0.0145, 1), 0, 0.053, -0.13), brass), P(G.place(ball(0.0145, 1), 0, 0.053, 0.13), brass)])),
        blade([[0.075, 0.027, 0.027, 0.0062], [0.12, 0.0285, 0.0285, 0.006], [0.5, 0.0262, 0.0262, 0.0053], [0.8, 0.023, 0.023, 0.0044], [0.885, 0.0165, 0.0165, 0.0034], [0.955, 0.0005, 0.0005, 0.0005]], steelD, steel, 0.56),
        // the fuller: a dark groove down the middle of both faces
        shiny(0.6, P(G.place(G.box(0.0128, 0.56, 0.008), 0, 0.37, 0), iron))];
    },
    axe() {
      // a haft that swells at the foot, and a bearded head: an iron socket, a cheek that widens to the edge, and the
      // edge itself ground bright, curving from its toe above the haft to its heel hanging below
      const p = [tube([[0, -0.315, -0.004], [0, -0.29, -0.002], [0, -0.2, 0], [0, 0.1, 0.003], [0, 0.4, 0], [0, 0.6, 0], [0, 0.612, 0]], [0.018, 0.024, 0.0185, 0.0175, 0.018, 0.019, 0.013], 9, grain(wood))];
      p.push(wrap(-0.27, -0.12, 0.0195, 7, leatherL), wrap(0.4, 0.45, 0.02, 3, cloth));
      p.push(shiny(0.7, P(G.place(G.place(G.cyl(0.036, 0.036, 0.1, 8), 0, 0, 0, 0, Math.PI / 8, 0), 0, 0.53, -0.004, 0, 0, 0, 0.72, 1, 1), iron)), shiny(0.7, P(G.place(G.box(0.03, 0.055, 0.03), 0, 0.53, -0.04), iron)));
      const N = rough ? 3 : 8, v = [], c = [], put = (a, k) => { v.push(...a); const q = k ? steel : iron; c.push(q.r, q.g, q.b); };
      // (across: at the socket, half way, where the grinding starts, the edge)
      const C = [[0.022, 0.044, -0.044, 0.018], [0.085, 0.036, -0.056, 0.0115], [0.148, 0.062, -0.112, 0.0062], [0.176, 0.076, -0.13, 0.0004]];
      const at = (i, j, s) => { const [z, up, dn, t] = C[i], f = j / N, y = 0.53 + up + (dn - up) * f, bow = i < 2 ? 0 : 0.014 * Math.sin(Math.PI * f) * (i - 1) - 0.007 * (i - 1); return [s * t, y, z + bow]; };
      for (let i = 0; i < 3; i++) for (let j = 0; j < N; j++) for (const s of [1, -1]) {
        const A = at(i, j, s), B = at(i + 1, j, s), D = at(i + 1, j + 1, s), E = at(i, j + 1, s), k = i === 2;
        for (const q of s > 0 ? [A, D, B, A, E, D] : [A, B, D, A, D, E]) put(q, k);
      }
      for (let i = 0; i < 3; i++) for (const j of [0, N]) {
        const A = at(i, j, 1), B = at(i + 1, j, 1), D = at(i + 1, j, -1), E = at(i, j, -1);
        for (const q of j ? [A, D, B, A, E, D] : [A, B, D, A, D, E]) put(q, false);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals();
      p.push(shiny(0.9, g));
      return p;
    },
    spear() {
      return [tube([[0, -0.76, 0], [0, -0.74, 0], [0.002, -0.3, 0.003], [-0.002, 0.3, 0], [0.001, 0.8, 0.003], [0, 1.27, 0]], [0.012, 0.0165, 0.017, 0.0165, 0.016, 0.0145], 8, grain(wood)), wrap(-0.12, 0.12, 0.0185, 9, leatherL), wrap(1.17, 1.24, 0.0175, 5, cloth),
        shiny(0.8, turned([[0.0205, 1.22], [0.018, 1.25], [0.012, 1.31]], 8, iron)),
        // two cords' ends hanging from the binding
        tube([[0.016, 1.18, 0], [0.026, 1.14, 0.006], [0.024, 1.09, 0.012]], [0.0035, 0.003, 0.0045], 4, cloth), tube([[0.014, 1.18, -0.006], [0.024, 1.15, -0.012], [0.028, 1.11, -0.012]], [0.0035, 0.003, 0.0045], 4, cloth),
        blade([[1.27, 0.01, 0.01, 0.011], [1.31, 0.03, 0.03, 0.0095], [1.345, 0.0425, 0.0425, 0.0085], [1.4, 0.037, 0.037, 0.0075], [1.48, 0.0205, 0.0205, 0.005], [1.555, 0.0005, 0.0005, 0.0005]], steelD, steel)];
    },
    bow() {
      // one limb above the grip and one below, tapering, bent back and curling forward again at the tips (the string runs
      // from the nocks, 0.15 behind the grip: see bowstring)
      const p = [], n = 9, pts = [], rad = [];
      for (let i = -n; i <= n; i++) { const t = i / n, a = Math.abs(t); pts.push([0, t * 0.655, -0.165 * t * t + 0.045 * Math.max(0, a - 0.8) / 0.2]); rad.push(0.0195 - 0.0125 * a); }
      p.push(P(G.place(G.tube(pts.map(q => new THREE.Vector3(...q)), rad, 7), 0, 0, 0, 0, 0, 0, 1.15, 1, 0.9), (x, y, z, nx, ny, nz, o) => { o.copy(woodD).lerp(wood, clamp(0.35 - nz * 0.5, 0, 1)).multiplyScalar(0.85 + 0.3 * HK.vnoise(x * 60, y * 9, 3)); }));
      p.push(wrap(-0.068, 0.068, 0.0225, 8, leatherL), wrap(0.2, 0.225, 0.0185, 3, cloth, 7), wrap(-0.225, -0.2, 0.0185, 3, cloth, 7));
      G.place(p[2], 0, 0, -0.018); G.place(p[3], 0, 0, -0.018);
      for (const s of [1, -1]) p.push(P(G.place(ball(0.0105, 1), 0, s * 0.64, -0.142), cloth));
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
      p.push(G.place(wrap(-0.075, -0.03, 0.029, 4, leatherL), 0, 0, 0));
      return p;
    },
    backpack() {
      const c = col(0x6b5335), cd = col(0x4f3c25), roll = col(0x7f8a5c);
      // a stuffed canvas sack: square-shouldered, bulging toward the bottom, creased under the flap
      const sack = ball(1, 3), sp = sack.attributes.position, e = v => Math.sign(v) * Math.pow(Math.abs(v), 0.62);
      for (let i = 0; i < sp.count; i++) { let x = e(sp.getX(i)), y = e(sp.getY(i)), z = e(sp.getZ(i)); const k = 1 + 0.07 * (0.3 - y) + 0.035 * Math.sin(y * 9 + x * 2); sp.setXYZ(i, x * 0.148 * k, 0.185 + y * 0.175, z * 0.088 * k); }
      G.smooth(sack);
      const flap = ball(1, 2), fp = flap.attributes.position;
      for (let i = 0; i < fp.count; i++) { const x = e(fp.getX(i)), y = fp.getY(i), z = e(fp.getZ(i)); fp.setXYZ(i, x * 0.155, 0.315 + (y > 0 ? y * 0.062 : y * 0.085 * clamp(0.2 + z, 0, 1)), z * 0.1); }
      G.smooth(flap);
      const p = [P(sack, (x, y, z, nx, ny, nz, o) => { o.copy(c).multiplyScalar(0.72 + 0.35 * clamp(y / 0.3, 0, 1) + 0.1 * HK.vnoise(x * 30, y * 30, 3)); }), P(flap, cd)];
      // a pocket on the front, two straps over the flap with buckles, the shoulder straps, and a blanket rolled on top
      const pk = ball(1, 2), pp = pk.attributes.position; for (let i = 0; i < pp.count; i++) pp.setXYZ(i, e(pp.getX(i)) * 0.075, 0.13 + e(pp.getY(i)) * 0.055, 0.088 + e(pp.getZ(i)) * 0.024);
      G.smooth(pk); p.push(P(pk, cd));
      for (const s of [1, -1]) {
        p.push(P(G.tube([[s * 0.062, 0.39, -0.06], [s * 0.062, 0.392, 0.02], [s * 0.062, 0.345, 0.099], [s * 0.062, 0.24, 0.106], [s * 0.062, 0.2, 0.102]].map(q => new THREE.Vector3(...q)), [0.009, 0.009, 0.009, 0.009, 0.007], 5), leather), shiny(0.8, P(G.place(G.box(0.026, 0.02, 0.008), s * 0.062, 0.255, 0.113), brass)));
        p.push(P(G.tube([[s * 0.075, 0.345, -0.075], [s * 0.092, 0.33, -0.118], [s * 0.098, 0.2, -0.128], [s * 0.1, 0.08, -0.108], [s * 0.105, 0.05, -0.075]].map(q => new THREE.Vector3(...q)), [0.013, 0.015, 0.015, 0.012, 0.01], 6), leatherL));
      }
      p.push(P(G.place(turned([[0, -0.165], [0.018, -0.165], [0.02, -0.158], [0.036, -0.158], [0.043, -0.15], [0.043, 0.15], [0.036, 0.158], [0.02, 0.158], [0.018, 0.165], [0, 0.165]], 12, roll), 0, 0.405, -0.018, 0, 0, Math.PI / 2), (x, y, z, nx, ny, nz, o) => { o.copy(roll).multiplyScalar(Math.abs(nx) > 0.6 ? 0.7 : 0.95); }));
      for (const s of [1, -1]) p.push(P(G.place(new THREE.TorusGeometry(0.045, 0.006, rough ? 3 : 5, rough ? 8 : 14), s * 0.085, 0.405, -0.018, 0, Math.PI / 2, 0), leather));
      return p;
    },
    bandage() {
      // a roll lying on its side, its layers showing at the ends, the loose end trailing off it, tied with red thread
      const rows = [[0, -0.034]]; for (let i = 1; i <= 5; i++) rows.push([i * 0.0078, -0.034 + (i % 2) * 0.0025]);
      const ends = rows.concat([[0.0405, -0.032], [0.0415, 0], [0.0405, 0.032]], rows.slice().reverse().map(r => [r[0], -r[1]]));
      const g = P(G.place(turned(ends, 18, white), 0, 0.041, 0, Math.PI / 2, 0, 0), (x, y, z, nx, ny, nz, o) => { const r = Math.hypot(x, y - 0.041); o.copy(white).multiplyScalar(Math.abs(nz) > 0.5 && r < 0.039 ? 0.72 + 0.28 * (Math.sin(r * 800) > 0 ? 1 : 0) : 1); });
      const tail = new THREE.PlaneGeometry(0.075, 0.062, 5, 1), t = tail.attributes.position;
      for (let i = 0; i < t.count; i++) { const x = t.getX(i) + 0.0375; t.setXYZ(i, 0.012 + x, 0.0035 + 0.006 * Math.sin(x * 60) * (x / 0.075), -t.getY(i)); }
      tail.computeVertexNormals();
      return [g, P(tail, cloth), P(G.place(new THREE.TorusGeometry(0.0418, 0.0028, rough ? 3 : 5, rough ? 8 : 18), 0, 0.041, 0.006), col(0xb03a30)), P(G.place(ball(0.0055, 1), 0, 0.084, 0.006), col(0xb03a30))];
    },
    cure() {
      const k = (x, y, z, nx, ny, nz, o) => { o.copy(col(0x2a2622)).lerp(col(0x5b5046), clamp(HK.vnoise(x * 70, y * 70 + z * 50, 2) * 1.4 - 0.5, 0, 1)); };
      return [tube([[-0.085, 0.02, 0.01], [-0.045, 0.03, 0], [0, 0.034, -0.006], [0.045, 0.03, 0.004], [0.08, 0.022, 0.012]], [0.012, 0.027, 0.031, 0.024, 0.013], 9, k), tube([[0.01, 0.03, 0.01], [0.035, 0.036, 0.05], [0.05, 0.02, 0.085], [0.052, 0.008, 0.112]], [0.018, 0.014, 0.008, 0.002], 7, k),
        tube([[-0.03, 0.03, 0], [-0.05, 0.03, -0.04], [-0.052, 0.014, -0.075]], [0.014, 0.009, 0.002], 6, k), tube([[0.078, 0.022, 0.012], [0.105, 0.012, 0.02], [0.125, 0.006, 0.012]], [0.012, 0.006, 0.0015], 6, k), shiny(0.2, P(G.place(ball(0.012, 1), -0.09, 0.02, 0.01, 0, 0, 0, 0.35, 1, 1), tan))];
    },
    ration() {
      // a parcel in waxed cloth, tied crosswise with cord in a bow, the folded ends tucked in
      const g = ball(1, 3), p = g.attributes.position, e = v => Math.sign(v) * Math.pow(Math.abs(v), 0.42);
      for (let i = 0; i < p.count; i++) { const x = e(p.getX(i)), y = e(p.getY(i)), z = e(p.getZ(i)); p.setXYZ(i, x * 0.068, 0.031 + y * 0.03 * (1 - 0.13 * Math.exp(-(x * x) * 30) - 0.1 * Math.exp(-(z * z) * 30)), z * 0.048); }
      G.smooth(g);
      const cord = (pts, c) => tube(pts, pts.map(() => 0.0036), 5, c || leather), y = 0.056;
      return [shiny(0.1, P(g, (x, yy, z, nx, ny, nz, o) => { o.copy(tan).multiplyScalar(0.82 + 0.25 * HK.vnoise(x * 60, z * 60 + yy * 40, 4) - (Math.abs(nx) > 0.6 && Math.abs(yy - 0.031) < 0.006 ? 0.3 : 0)); })),
        cord([[0, 0.003, 0.049], [0, y, 0.046], [0, y - 0.002, 0], [0, y, -0.046], [0, 0.003, -0.049]]), cord([[0.069, 0.003, 0], [0.066, y, 0], [0, y - 0.002, 0], [-0.066, y, 0], [-0.069, 0.003, 0]]),
        cord([[0, y, 0], [0.018, y + 0.014, 0.012], [0.03, y + 0.008, 0.024], [0.016, y + 0.003, 0.018], [0, y + 0.002, 0]]), cord([[0, y, 0], [-0.018, y + 0.014, 0.01], [-0.03, y + 0.008, 0.02], [-0.018, y + 0.003, 0.018], [0, y + 0.002, 0]]), P(G.place(ball(0.0065, 1), 0, y + 0.003, 0), leather)];
    },
    apple() {
      // (a dimple at the stalk and one at the foot; red on its sunny side, streaked into green)
      const g = new THREE.SphereGeometry(1, rough ? 8 : 18, rough ? 6 : 14), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, z), a = Math.atan2(z, x), w = 0.0465 * (1 + 0.02 * Math.cos(a * 5) * (y < 0 ? 1 : 0.4) + 0.05 * y); p.setXYZ(i, x * w, 0.042 + y * 0.041 - (y > 0 ? 0.018 : -0.012) * Math.exp(-r * r * 14), z * w); }
      g.computeVertexNormals();
      return [shiny(0.7, P(g, (x, y, z, nx, ny, nz, o) => { const a = Math.atan2(z, x); o.copy(col(0xb32a24)).lerp(col(0xa9b84c), clamp(0.35 + x * 13 + 0.5 * HK.vnoise(a * 5, y * 12, 4) - 0.25 + 0.5 * Math.exp(-(x * x + z * z) * 9000), 0, 1) * 0.85); })),
        tube([[0, 0.062, 0], [0.002, 0.08, 0.001], [0.008, 0.098, 0.002]], [0.0028, 0.0025, 0.0035], 5, woodD)].concat(leafG(0.003, 0.084, 0, 0.6, 0.05, 0.015, green));
    },
    meat() {
      // a joint: dark lean, a pale rim of fat, the bone through it with a knuckle at the end
      const g = ball(1, 3), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.12 * (HK.vnoise(x * 2 + 4, z * 2 + y * 2, 6) - 0.5); p.setXYZ(i, (x * 0.088 - 0.012) * k, 0.042 + y * 0.04 * k * (1 - 0.25 * x), z * 0.062 * k * (1 - 0.22 * x)); }
      G.smooth(g);
      return [shiny(0.45, P(g, (x, y, z, nx, ny, nz, o) => { const f = HK.vnoise(x * 34, z * 60 + y * 20, 3); o.copy(col(0x9a332e)).lerp(col(0xc2645a), clamp(f * 1.3 - 0.45, 0, 1)); if (ny > 0.62 && f > 0.3) o.lerp(col(0xe6cdb2), clamp((ny - 0.62) * 3, 0, 0.8)); })),
        shiny(0.3, tube([[0.045, 0.042, 0], [0.09, 0.043, 0.001], [0.122, 0.044, 0.002]], [0.014, 0.0115, 0.0125], 8, white)), shiny(0.3, P(G.place(ball(0.0145, 1), 0.126, 0.049, 0.009), white)), shiny(0.3, P(G.place(ball(0.0145, 1), 0.126, 0.041, -0.007), white))];
    },
    sunberry() { return berryGeo(col(0xf2b21c), col(0xe98a16), green); },
    duskberry() { return berryGeo(col(0x3b2f7a), col(0x241d52), greenD); },
    redcap() { return capGeo(col(0xc8382b), white, 0.055, true); },
    browncap() { return capGeo(col(0x8a5a34), col(0xd8c9a8), 0.06, false); },
    marshbulb() {
      const skin = (x, y, z, nx, ny, nz, o) => { o.copy(col(0xe8e2c6)).multiplyScalar(0.84 + 0.2 * (Math.sin(Math.atan2(z, x) * 9 + y * 20) > 0.2 ? 1 : 0)); if (y > 0.066) o.lerp(col(0x9fb860), clamp((y - 0.066) * 40, 0, 1)); };
      const p = [shiny(0.3, turned([[0.004, 0.002], [0.026, 0.004], [0.043, 0.02], [0.047, 0.036], [0.04, 0.055], [0.022, 0.072], [0.013, 0.088], [0.009, 0.1]], 14, skin))];
      for (const [a, h, o] of [[0.3, 0.2, 0.05], [2.4, 0.17, 0.045], [4.3, 0.185, 0.04]]) { const c = Math.cos(a), s = Math.sin(a); p.push(tube([[c * 0.004, 0.09, s * 0.004], [c * 0.012, 0.14, s * 0.012], [c * o, h, s * o]], [0.0065, 0.0055, 0.0012], 5, a > 2 && a < 4 ? greenD : green)); }
      if (!rough) for (let i = 0; i < 7; i++) { const a = i * 0.9, c = Math.cos(a), s = Math.sin(a); p.push(tube([[c * 0.006, 0.006, s * 0.006], [c * 0.024, -0.002, s * 0.024], [c * 0.04, 0.001, s * 0.04]], [0.0022, 0.0018, 0.0008], 4, tan)); }
      return p;
    },
    thornfruit() {
      // a round green fruit, ribbed, a thorn on every knob, blushing where the sun was
      const p = [shiny(0.4, P(G.place(G.smooth(G.lump(ball(0.045, 3), 0.05, 60, 2)), 0, 0.05, 0), (x, y, z, nx, ny, nz, o) => { o.copy(col(0x5f7f33)).lerp(col(0xa9803a), clamp(ny * 0.5 + 0.1, 0, 0.6)); }))], N = rough ? 12 : 26;
      for (let i = 0; i < N; i++) {
        const y = 1 - 2 * (i + 0.5) / N, r = Math.sqrt(1 - y * y), a = i * 2.39996, d = [r * Math.cos(a), y, r * Math.sin(a)];
        p.push(tube([[d[0] * 0.042, 0.05 + d[1] * 0.042, d[2] * 0.042], [d[0] * 0.05, 0.05 + d[1] * 0.05, d[2] * 0.05], [d[0] * 0.071, 0.05 + d[1] * 0.071, d[2] * 0.071]], [0.0075, 0.004, 0.0006], 5, (px, py, pz, nx, ny, nz, o) => { o.copy(col(0x6f8f3a)).lerp(col(0x7a3f28), clamp((Math.hypot(px, py - 0.05, pz) - 0.05) * 60, 0, 1)); }));
      }
      return p.concat(leafG(0, 0.095, 0, 1, 0.05, 0.018, greenD), leafG(0, 0.095, 0, 3.4, 0.045, 0.016, greenD));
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

  const meshes = {}, FAR = '~';         // type -> InstancedMesh; type + FAR -> the plainer one
  Items.nearDist = 11;                  // (Balanced; main.js sets it with the graphics setting)
  let mat = null;
  Items.build = function (scene) {
    // (each part shines as much as it says: metal, fruit, a mushroom's wet cap)
    mat = new THREE.MeshPhongMaterial({ vertexColors: true, specular: 0x6f6f6f, shininess: 38 });
    mat.onBeforeCompile = sh => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float gloss; varying float vGloss;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGloss = gloss;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGloss;').replace('#include <specularmap_fragment>', 'float specularStrength = vGloss;');
    };
    const make = (k, far) => {
      rough = far;
      const parts = SHAPES[k]().map(g => g.index ? Object.assign(g.toNonIndexed(), { userData: g.userData }) : g), g = G.merge(parts), gl = new Float32Array(g.attributes.position.count);
      rough = false;
      let o = 0;
      for (const q of parts) { const n = q.attributes.position.count; gl.fill(q.userData.gloss || 0, o, o + n); o += n; }
      g.setAttribute('gloss', new THREE.BufferAttribute(gl, 1));
      const cap = DEF[k] && (DEF[k].forage || k === 'arrow') ? 200 : 96, im = new THREE.InstancedMesh(G.weld(g), mat, cap);
      im.count = 0; im.frustumCulled = false; im.castShadow = true; im.matrixAutoUpdate = false;
      scene.add(im);
      return im;
    };
    for (const k in SHAPES) { meshes[k] = make(k, false); if (DEF[k]) meshes[k + FAR] = make(k, true); }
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
  Items.drawLying = function (type, pos, quat, far) {
    const sc = DRAW_SCALE[type] || 1;
    _s.set(sc, sc, sc);
    Items.drawAt(far ? type + FAR : type, _m.compose(pos, quat, _s));
    if (type === 'bow') Items.drawAt('bowstring', _m);
  };
  Items.drawLoose = function (cam, range) {
    const r2 = range * range, n2 = Items.nearDist * Items.nearDist;
    for (const it of list.values()) {
      const dx = it.pos.x - cam.x, dz = it.pos.z - cam.z;
      const d2 = dx * dx + dz * dz;
      if (d2 > r2) continue;
      Items.drawLying(it.type, it.pos, it.quat, d2 > n2);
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
