/* WWII: Frontline, mission 5: The Battery. The night of 9 June 1944, the coast. Marcel's plans (The Clocktower) show a
   battery of four big guns in casemates along the dunes, still shelling the beach where the supply ships come in. The
   ships come back at first light. You go in through the wire with Dunning, Hale and Marsh, along the trench line to
   the command post at its west end, and down the gallery that runs under the dunes behind the four casemates: a
   charge on the breech of each gun. When the last one goes, get out of the east end to the fire-control post on the
   point, fire the flare from its roof so the ships know, hold the roof while the battery's own men come for you, and
   then go down to the beach, where the boat is.
   The beats, as intended intensity from 0 to 1: the fields 0.1 > the wire and the trench line 0.4 (quiet if you are
   careful) > the command post 0.6 (close, rooms) > the gallery and the four guns 0.7 rising to 0.9 (a long lit concrete
   corridor; men come down it from both ends once the first gun goes) > the point and the stair under fire 0.9 > the
   flare and the roof 1.0 (the ships answer: shells on the trench line and the road) > the beach 0.3.
   The gallery: inside 3 m wide (z 17 to 20), 2.8 m high, from x -60 to 60 under an earth bank, lit by caged lamps.
   A branch south to the back door of each casemate, a store room north at x -32, 0 and 32, the command post at the
   west end and a door out at the east end. Each casemate is 13 m by 12 m of concrete, its gun firing south through a
   wide slot over the beach. The trench line runs along the north foot of the bank, with bays, and a sap goes north
   from it through the wire.
   Coordinates: x east, z south, metres. */
(function () {
  'use strict';
  const MO = window.MO, PR = MO.props, PI = Math.PI;
  const WHO = 'Cpl. Dunning';
  const CX = [-48, -16, 16, 48];                 // the casemates, west to east
  const G0 = 17, G1 = 20, GX0 = -60, GX1 = 60, GH = 2.8, CEIL = 3.4;      // the gallery (inside) and its ceiling's top
  const ROOMS = [-32, 0, 32];                     // the store rooms north of the gallery
  const CPR = { x0: -72, x1: -60.6, z0: 10.4, z1: 20 };       // the command post (inside)
  const OP = { x0: 66, x1: 74, z0: 22, z1: 30, top: 4.5 };    // the fire-control post on the point; its roof
  const BZ = 9, BZ1 = 29, BX0 = -73.2, BX1 = 61.2, FOOT = 2.6;  // the earth bank over all of it; its concrete foot on the north side
  const GUN_Z = 33.4, PIV = 2.0;                  // the breech end of each gun (where the charge goes); the trunnions 2 m south of it
  const SEA = 60;                                  // the water's edge
  const EXIT = 58;                                 // the door out of the gallery's east end, in the bank's foot
  const TRENCH = [[-66.5, 9.8], [-66.5, 5.5], [-50.5, 5.5], [-50.5, 1.5], [-34.5, 1.5], [-34.5, 5.5], [-18.5, 5.5], [-18.5, 1.5], [-2.5, 1.5],
    [-2.5, 5.5], [13.5, 5.5], [13.5, 1.5], [29.5, 1.5], [29.5, 5.5], [45.5, 5.5], [45.5, 1.5], [60.5, 1.5]];
  const SAP = { x: -42.5, z0: -16.5, z1: 0.55 };   // the sap north through the wire, into the bay at z 1.5
  const WIRE_Z = -10;
  const START = { x: -57, z: -50 };
  const BOAT = { x: 77, z: 58.5 };
  const GATE = 68;                                 // the road gate in the wire's east end (x)
  /* where help comes from: up the road and through the gate, out of the trench, round the west end of the bank; and for the
     gallery, in at its two doors (the trench by the command post, the strip outside the east door). r: a narrow place */
  const G_ROAD = { x: GATE, z: -40 }, G_ROAD2 = { x: 52, z: -42 }, G_WEST = { x: -78, z: 16 }, G_TRENCH = { x: 29.5, z: 3.5, r: 0.3 };
  const G_GW = { x: -66.5, z: 7.6, r: 0.3 }, G_GE = { x: 58, z: 5.6 };
  const MGP = { x: 59.3, z: 18.6, face: -PI / 2 };      // the machine gun at the gallery's east end, laid down the gallery
  const NESTS = [{ x: -26, z: -3.5, face: PI }, { x: 22, z: -3.5, face: PI }];      // the trench line's two machine guns, laid north over the wire
  const SUP = [{ x: -1.7, z: 10.95, y: 0, ph: [2, 3] }, { x: 73.1, z: 24.6, y: 4.5, ph: [4, 6] }];      // ammunition: in the crew room, on the post's roof (ph: the phases it is there in, see PH)
  const HOLD = 60, COX = 'Coxswain';
  const inRect = (x, z, x0, z0, x1, z1, f) => Math.min(MO.smooth(x0 - f, x0, x), MO.smooth(x1 + f, x1, x), MO.smooth(z0 - f, z0, z), MO.smooth(z1 + f, z1, z));
  const nearSeg = (x, z, a, c) => { const dx = c[0] - a[0], dz = c[1] - a[1], l2 = dx * dx + dz * dz, u = MO.clamp(((x - a[0]) * dx + (z - a[1]) * dz) / l2, 0, 1); return Math.hypot(x - a[0] - dx * u, z - a[1] - dz * u); };
  const trenchD = (x, z) => { let d = 1e9; for (let i = 0; i < TRENCH.length - 1; i++) d = Math.min(d, nearSeg(x, z, TRENCH[i], TRENCH[i + 1])); return Math.min(d, nearSeg(x, z, [SAP.x, SAP.z0], [SAP.x, SAP.z1])); };

  const roofed = (x, z) => { let r = inRect(x, z, BX0, BZ, BX1, BZ1, 0.4); for (const c of CX) r = Math.max(r, inRect(x, z, c - 6.9, BZ1 - 0.4, c + 6.9, 42.4, 0.4)); return r; };
  function paint(x, z) {
    const n = MO.fbm(x * 0.11 + 5, z * 0.11 + 9, 4), n2 = MO.fbm(x * 0.47 + 3, z * 0.47 + 1, 3);
    const road = 1 - MO.smooth(2.6, 3.6, Math.abs(z + 64 + Math.sin(x * 0.05) * 1.5) + (n2 - 0.5) * 0.8);
    const track = (1 - MO.smooth(1.0, 1.8, Math.abs(x - (-50 + (z + 50) * 0.3)) + (n2 - 0.5) * 0.6)) * MO.smooth(-64, -60, z) * MO.smooth(-14, -18, z);
    const trench = 1 - MO.smooth(0.9, 1.6, trenchD(x, z));
    const gtrack = (1 - MO.smooth(1.2, 2.0, Math.abs(x - GATE + Math.sin(z * 0.08) * 0.8) + (n2 - 0.5) * 0.6)) * MO.smooth(-66, -62, z) * MO.smooth(12, 8, z);      // the track from the road through the gate to the point
    const sand = MO.smooth(BZ1 - 1, BZ1 + 6, z) * (x < BX1 + 2 ? 1 : MO.smooth(14, 26, z)) + inRect(x, z, BX1, -8, 92, 60, 3) * 0.6;      // the dunes and the point: sand, worn
    const yard = inRect(x, z, BX1, 10, 90, 34, 2) * 0.7 + inRect(x, z, -92, -9, 92, 9, 1) * 0.5;      // trodden ground behind the wire
    const beach = MO.smooth(SEA - 12, SEA - 6, z), water = MO.smooth(SEA - 0.6, SEA + 1.2, z + (n2 - 0.5) * 1.2);
    const rf = roofed(x, z);      // under the bank and the casemates: concrete floors, so no grass coming up through them, and stone underfoot
    // worn: the tracks, the trench line and the trodden ground, where no grass grows. Everywhere outside the concrete is
    // earth under the grass (the mask's mud), so the bare patches between the tufts are earth, not the stone underfoot
    const worn = MO.sat(Math.max(road, track, gtrack, trench, sand * 0.85, yard, beach)) * (1 - rf), mud = 1 - rf;
    const grass = MO.sat((1 - worn) * MO.smooth(0.2, 0.38, n + 0.15) + sand * (1 - beach) * MO.smooth(0.55, 0.7, n2) * 0.8) * (1 - water) * (1 - rf);
    // the open fields drain: they stand a little higher, so only their real hollows hold water (a field full of shallow
    // pools showed under the low moon as one white sheet, like ice); the tracks, the road and the trench keep theirs
    let low = 0.5 + 0.12 * (1 - worn) + (n - 0.5) * 0.24 + (n2 - 0.5) * 0.07 - trench * 0.12 - road * 0.05 * MO.smooth(0.4, 0.6, n2);
    low -= beach * 0.28 * MO.smooth(SEA - 8, SEA - 1, z);      // the wet sand near the water
    low -= 0.5 * water;
    return [low + (0.5 - low) * rf, mud, grass, water];
  }

  const BANK = [[BZ, FOOT], [BZ + 0.6, 3.55], [BZ + 2, 4.1], [BZ + 6, 4.9], [BZ + 10, 5.2], [BZ + 14, 4.9], [BZ + 17, 4.0], [BZ + 19, 2.6], [BZ1 - 0.2, 1.6], [BZ1, 1.4]];
  const bankY = (z) => { for (let i = 0; i < BANK.length - 1; i++) { const a = BANK[i], c = BANK[i + 1]; if (z <= c[0]) return a[1] + (c[1] - a[1]) * MO.sat((z - a[0]) / Math.max(0.01, c[0] - a[0])); } return BANK[BANK.length - 1][1]; };
  /* an open surface: a profile of (z, y) points swept along x from x0 to x1 in n pieces, facing up and out */
  function skin(prof, x0, x1, n) {
    const pos = [], idx = [], m = prof.length;
    for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n; for (const p of prof) pos.push(x, p[1], p[0]); }
    for (let i = 0; i < n; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j, c = a + m; idx.push(a, a + 1, c, a + 1, c + 1, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  /* a piece of wall that is also its collider (world space, or the builder's base) */
  function slab(b, mat, x0, x1, y0, y1, z0, z1, tag, col) {
    if (x1 - x0 < 0.01 || z1 - z0 < 0.01 || y1 - y0 < 0.01) return;
    b.box(mat, x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, { ch: 0.03, col: col });
    b.col((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, tag || 'stone');
  }
  /* a wall along x from x0 to x1 (z0..z1 thick, y0..y1 high) with gaps [[a, b], ...] in it; above each gap a lintel down to top */
  function wallX(b, x0, x1, z0, z1, y1, gaps, top, mat) {
    let at = x0; for (const g of (gaps || []).slice().sort((p, q) => p[0] - q[0])) { slab(b, mat || 'concrete', at, g[0], 0, y1, z0, z1); if (top !== undefined) slab(b, mat || 'concrete', g[0], g[1], top, y1, z0, z1); at = g[1]; }
    slab(b, mat || 'concrete', at, x1, 0, y1, z0, z1);
  }
  function wallZ(b, z0, z1, x0, x1, y1, gaps, top, mat) {
    let at = z0; for (const g of (gaps || []).slice().sort((p, q) => p[0] - q[0])) { slab(b, mat || 'concrete', x0, x1, 0, y1, at, g[0]); if (top !== undefined) slab(b, mat || 'concrete', x0, x1, top, y1, g[0], g[1]); at = g[1]; }
    slab(b, mat || 'concrete', x0, x1, 0, y1, at, z1);
  }
  /* an unseen wall along a line: it stops walking, not bullets or eyes, and the map leaves it out */
  function edge(b, x1, z1, x2, z2, h) { const k = b.colliders.length; b.colSeg(x1, z1, x2, z2, 0.5, 0, h || 3.4, 'dirt'); for (let i = k; i < b.colliders.length; i++) { b.colliders[i].thin = true; b.colliders[i].hide = true; } }
  /* a caged lamp on a ceiling at height y; adds it to the lamps the light pool follows. The light hangs over half a metre under
     the bulb: level with the lintels and the duct, it left their undersides to the blue of the night */
  function lamp(b, x, y, z, warm) {
    b.cyl('steel_dark', 0.012, 0.012, 0.25, x, y - 0.12, z, { seg: 4 }); b.sph('glow_warm', 0.07, x, y - 0.34, z, { seg: 8, seg2: 6, col: warm || 1 });
    for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; b.box('steel_dark', 0.012, 0.2, 0.012, x + Math.cos(a) * 0.09, y - 0.34, z + Math.sin(a) * 0.09, { ch: 0 }); }
    b.cyl('steel_dark', 0.1, 0.1, 0.012, x, y - 0.44, z, { seg: 8 });
    PR.lights.push({ x: x, y: y - 1, z: z, c: [1, 0.72, 0.42], i: 2.2, d: 11, gal: 1 });      // (gal: a gun firing makes it jump)
  }
  /* a shaded lantern hung on a trench wall's face; nz: the side the trench is on (+1 south, -1 north) */
  function lantern(b, x, z, nz) {
    const y = 1.5; b.box('steel_dark', 0.02, 0.02, 0.14, x, y + 0.24, z - nz * 0.06, { ch: 0 }); b.cyl('paint_dark', 0.075, 0.09, 0.05, x, y + 0.13, z + nz * 0.02, { seg: 8 });
    b.sph('glow_warm', 0.045, x, y, z + nz * 0.02, { seg: 8, seg2: 6, col: 0.8 }); b.cyl('paint_dark', 0.07, 0.07, 0.025, x, y - 0.1, z + nz * 0.02, { seg: 8 });
    for (let i = 0; i < 3; i++) { const a = i * 2.1; b.box('steel_dark', 0.01, 0.2, 0.01, x + Math.cos(a) * 0.065, y, z + nz * 0.02 + Math.sin(a) * 0.065, { ch: 0 }); }
    PR.lights.push({ x: x, y: y, z: z + nz * 0.35, c: [1, 0.66, 0.36], i: 1.2, d: 7 });
  }
  /* the trench: a centreline of axis-aligned corners (at half metres, so the path grid has one free cell down it);
     a revetted wall each side 0.95 out, run on at each corner on the outside of the turn and stopped short on the
     inside. cuts: {i: [[side, from, to]]} leaves a gap in segment i's wall on that side (from/to along the segment). */
  function trench(b, pts, cuts) {
    const W = 0.95;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], c = pts[i + 1], dx = Math.sign(c[0] - a[0]), dz = Math.sign(c[1] - a[1]), len = Math.abs(c[0] - a[0]) + Math.abs(c[1] - a[1]);
      for (const s of [-1, 1]) {
        const nx = -dz * s, nz = dx * s;      // this wall's outward side
        let e0 = 0, e1 = len;
        if (i > 0) { const p = pts[i - 1], tx = Math.sign(a[0] - p[0]), tz = Math.sign(a[1] - p[1]); e0 = (tx * nx + tz * nz) > 0 ? -W : W; }
        if (i < pts.length - 2) { const q = pts[i + 2], ox = Math.sign(q[0] - c[0]), oz = Math.sign(q[1] - c[1]); e1 = (ox * nx + oz * nz) < 0 ? len + W : len - W; }
        const pieces = [[e0, e1]];
        for (const cut of ((cuts && cuts[i]) || [])) if (cut[0] === s) for (let k = pieces.length - 1; k >= 0; k--) { const pc = pieces[k]; if (cut[2] <= pc[0] || cut[1] >= pc[1]) continue; pieces.splice(k, 1, [pc[0], cut[1]], [cut[2], pc[1]]); }
        for (const pc of pieces) { if (pc[1] - pc[0] < 0.3) continue;
          PR.trenchWall(b, a[0] + dx * pc[0] + nx * W, a[1] + dz * pc[0] + nz * W, a[0] + dx * pc[1] + nx * W, a[1] + dz * pc[1] + nz * W, nx, nz); }
      }
      PR.duckboards(b, a[0] + dx * 0.5, a[1] + dz * 0.5, c[0] - dx * 0.5, c[1] - dz * 0.5);
    }
  }

  /* ---- the gallery, the store rooms and the command post ---- */
  function gallery(b) {
    // floor, walls, ceiling
    b.box('concrete', GX1 - GX0 + 0.6, 0.06, G1 - G0, (GX0 + GX1) / 2, 0.03, (G0 + G1) / 2, { ch: 0, col: 0.5 });
    wallX(b, GX0, GX1, G0 - 0.6, G0, GH, ROOMS.map((r) => [r - 1, r + 1]).concat([[EXIT - 1, GX1]]), 2.2);
    wallX(b, GX0, GX1, G1, G1 + 0.6, GH, CX.map((c) => [c - 1.5, c + 1.5]), 2.3);
    slab(b, 'concrete', GX0 - 0.6, GX1 + 0.6, GH, CEIL, G0 - 0.6, G1 + 0.6, 'stone', 0.8);
    slab(b, 'concrete', GX1, GX1 + 0.6, 0, GH, BZ + 0.8, G1 + 0.6);      // the east end, and the passage north from it to the door out
    slab(b, 'concrete', EXIT - 1.6, EXIT - 1, 0, GH, BZ + 0.8, G0 - 0.6); slab(b, 'concrete', EXIT - 1.6, GX1 + 0.6, GH, CEIL, BZ + 0.8, G0 - 0.6, 'stone', 0.8);
    b.box('concrete', GX1 - EXIT + 1, 0.06, G0 - BZ - 0.8, (EXIT - 1 + GX1) / 2, 0.03, (BZ + 0.8 + G0) / 2, { ch: 0, col: 0.5 }); lamp(b, EXIT + 0.5, GH, 12.5);
    for (let x = GX0 + 4; x < GX1; x += 8) lamp(b, x, GH, 18.5);
    PR.sandbags(b, MGP.x - 0.9, G0 + 0.9, MGP.x - 0.9, G1 - 0.7, 4); b.box('paint_olive', 0.5, 0.3, 0.3, MGP.x + 0.2, 0.15, G1 - 0.35, { ch: 0.02 });      // the gun's sandbag rest across most of the gallery, its ammunition box
    // pipes and a cable run along the north wall, a duct along the ceiling, numbers stencilled by the branches
    for (const [y, r, m] of [[2.35, 0.07, 'steel_dark'], [2.55, 0.045, 'paint_tan'], [2.18, 0.03, 'rubber']]) b.cyl(m, r, r, GX1 - GX0, (GX0 + GX1) / 2, y, G0 + 0.16, { rz: PI / 2, seg: 8 });
    for (let x = GX0 + 2; x < GX1; x += 4) b.box('steel_dark', 0.05, 0.5, 0.12, x, 2.4, G0 + 0.06, { ch: 0 });
    b.box('paint_tan', GX1 - GX0, 0.32, 0.42, (GX0 + GX1) / 2, GH - 0.18, G1 - 0.4, { ch: 0.02 });
    CX.forEach((c, i) => { b.box('paint_dark', 0.7, 0.5, 0.04, c - 2.6, 1.9, G1 - 0.02, { ch: 0, col: 0.6 }); for (let k = 0; k <= i; k++) b.box('paint_tan', 0.06, 0.34, 0.03, c - 2.78 + k * 0.12, 1.9, G1 - 0.05, { ch: 0, col: 1.6 }); });      // the gun's number in bars by its branch
    // shell trolleys and stacked crates along the walls: something to get behind in a corridor 120 m long
    for (const [x, side] of [[-40, -1], [-24, 1], [-8, -1], [8, 1], [24, 1], [40, -1]]) {
      const z = side < 0 ? G0 + 0.38 : G1 - 0.38;
      if (Math.abs(x) % 16 === 8 && side > 0) { PR.crates(b, x + 0.5, z, 0.05, 2); continue; }      // (each crate has its own collider)
      b.box('steel_dark', 1.5, 0.06, 0.66, x, 0.5, z, { ch: 0.01 }); for (const dx of [-0.6, 0.6]) for (const dz of [-0.25, 0.25]) b.cyl('rubber', 0.12, 0.12, 0.06, x + dx, 0.12, z + dz, { rx: PI / 2, seg: 10 });
      for (const dx of [-0.6, 0.6]) b.box('steel_dark', 0.05, 0.4, 0.5, x + dx, 0.3, z, { ch: 0 });
      for (let i = 0; i < 3; i++) { b.cyl('paint_olive', 0.15, 0.15, 0.95, x - 0.32 + i * 0.32, 0.68, z, { rz: PI / 2, seg: 10, col: 0.9 }); b.cyl('brass', 0.13, 0.04, 0.22, x - 0.32 + i * 0.32 + 0.58, 0.68, z, { rz: -PI / 2, seg: 10, col: 0.7 }); }
      b.col(x, 0.42, z, 1.5, 0.84, 0.7, 'metal');
    }
    // the branches south to the casemates' back doors
    for (const c of CX) {
      b.box('concrete', 3, 0.06, BZ1 - G1 - 0.6, c, 0.03, (G1 + 0.6 + BZ1) / 2, { ch: 0, col: 0.5 });
      slab(b, 'concrete', c - 2.1, c - 1.5, 0, GH, G1 + 0.6, BZ1); slab(b, 'concrete', c + 1.5, c + 2.1, 0, GH, G1 + 0.6, BZ1);
      slab(b, 'concrete', c - 2.1, c + 2.1, GH, CEIL, G1 + 0.6, BZ1, 'stone', 0.8);
      lamp(b, c, GH, 25);
    }
    // the store rooms: shells in racks, cartridge cases, one with bunks
    ROOMS.forEach((r, k) => {
      b.box('concrete', 8, 0.06, 6, r, 0.03, 13.4, { ch: 0, col: 0.5 });
      slab(b, 'concrete', r - 4.6, r - 4, 0, GH, BZ + 0.8, G0 - 0.6); slab(b, 'concrete', r + 4, r + 4.6, 0, GH, BZ + 0.8, G0 - 0.6); slab(b, 'concrete', r - 4.6, r + 4.6, 0, GH, BZ + 0.8, BZ + 1.4);
      slab(b, 'concrete', r - 4.6, r + 4.6, GH, CEIL, BZ + 0.8, G0 - 0.6, 'stone', 0.8);
      lamp(b, r, GH, 13.4);
      if (k === 1) {      // the crew's room: bunks two high, a table, a stove
        for (const s of [-1, 1]) { for (const y of [0.45, 1.35]) { b.box('planks_dark', 0.9, 0.08, 2.0, r + s * 3.4, y, 12.8, { ch: 0.01 }); b.box('wool_grey', 0.8, 0.1, 1.9, r + s * 3.4, y + 0.08, 12.8, { ch: 0.03 }); }
          for (const z of [11.8, 13.8]) b.box('planks_dark', 0.07, 1.6, 0.07, r + s * 3.4 + s * 0.42, 0.8, z, { ch: 0 });
          b.col(r + s * 3.4, 0.9, 12.8, 1.0, 1.8, 2.1, 'wood'); }
        PR.table(b, r, 12.2, 0);
        b.cyl('loco_black', 0.28, 0.3, 0.8, r + 2.2, 0.4, 10.9, { seg: 12 }); b.cyl('steel_dark', 0.06, 0.06, 2.0, r + 2.2, 1.8, 10.9, { seg: 6 }); b.col(r + 2.2, 0.4, 10.9, 0.6, 0.8, 0.6, 'metal');
      } else {
        for (const s of [-1, 1]) { const x = r + s * 3.45;      // shell racks along both side walls
          for (const y of [0.05, 0.75, 1.45]) b.box('planks_dark', 0.9, 0.06, 5.2, x, y, 13.4, { ch: 0.01 });
          for (let i = 0; i < 9; i++) for (const y of [0.11, 0.81]) { const z = 11.2 + i * 0.55; b.cyl('brass', 0.08, 0.08, 0.62, x, y + 0.31, z, { seg: 8, col: 0.8 }); b.cyl('paint_field', 0.07, 0.03, 0.18, x, y + 0.7, z, { seg: 8 }); }
          b.col(x, 0.75, 13.4, 1.0, 1.5, 5.4, 'metal'); }
        PR.crates(b, r + 1.2, 11.2, 0.1, 3);
      }
    });
    // the command post: the gallery's west end opens into it; a door north to the trench
    b.box('concrete', CPR.x1 - CPR.x0, 0.06, CPR.z1 - CPR.z0, (CPR.x0 + CPR.x1) / 2, 0.03, (CPR.z0 + CPR.z1) / 2, { ch: 0, col: 0.5 });
    slab(b, 'concrete', CPR.x0 - 0.6, CPR.x0, 0, GH, BZ + 0.8, G1 + 0.6);
    wallX(b, CPR.x0 - 0.6, GX0, BZ + 0.8, BZ + 1.4, GH, [[-67, -65]], 2.2);
    slab(b, 'concrete', CPR.x0 - 0.6, GX0, 0, GH, G1, G1 + 0.6);
    slab(b, 'concrete', CPR.x1, GX0, 0, GH, BZ + 1.4, G0);
    slab(b, 'concrete', CPR.x0 - 0.6, GX0, GH, CEIL, BZ + 0.8, G1 + 0.6, 'stone', 0.8);
    lamp(b, -69, GH, 13); lamp(b, -64, GH, 17.5);
    PR.table(b, -69.2, 15.6, PI / 2);
    b.box('paint_tan', 0.7, 0.01, 1.2, -69.2, 0.815, 15.6, { ch: 0, col: 1.3 });
    b.box('planks_dark', 0.6, 0.9, 2.4, CPR.x0 + 0.35, 0.45, 12.5, { ch: 0.01 }); b.col(CPR.x0 + 0.35, 0.45, 12.5, 0.6, 0.9, 2.4, 'wood');      // the radio bench
    for (let i = 0; i < 3; i++) { b.box('paint_field', 0.42, 0.34, 0.5, CPR.x0 + 0.38, 1.07, 11.6 + i * 0.85, { ch: 0.02 }); b.sph('glow_warm', 0.02, CPR.x0 + 0.62, 1.12, 11.5 + i * 0.85, { seg: 4, seg2: 3 }); }
    b.cyl('steel_dark', 0.12, 0.12, GH, -63.5, GH / 2, 12.5, { seg: 10 }); b.col(-63.5, GH / 2, 12.5, 0.3, GH, 0.3, 'metal');      // the periscope's column
    for (let i = 0; i < 2; i++) { b.box('planks_dark', 2.0, 0.08, 0.9, -70.5, 0.45 + i * 0.9, 19.3, { ch: 0.01 }); b.box('wool_grey', 1.9, 0.1, 0.8, -70.5, 0.53 + i * 0.9, 19.3, { ch: 0.03 }); }
    b.col(-70.5, 0.7, 19.3, 2.1, 1.4, 1.0, 'wood');
  }

  /* ---- a casemate at x = c: thick walls, a door at the back, the slot in front, a roof with a visor over the slot ---- */
  function casemate(b, c) {
    b.box('concrete', 10.6, 0.06, 9.6, c, 0.03, 35, { ch: 0, col: 0.55 });
    wallX(b, c - 6.5, c + 6.5, BZ1, BZ1 + 1.2, CEIL, [[c - 1, c + 1]], 2.3);
    slab(b, 'concrete', c - 6.5, c - 5.3, 0, CEIL, BZ1 + 1.2, 39.8); slab(b, 'concrete', c + 5.3, c + 6.5, 0, CEIL, BZ1 + 1.2, 39.8);
    slab(b, 'concrete', c - 6.5, c - 3, 0, CEIL, 39.8, 41); slab(b, 'concrete', c + 3, c + 6.5, 0, CEIL, 39.8, 41);
    slab(b, 'concrete', c - 3, c + 3, 0, 1.0, 39.8, 41); slab(b, 'concrete', c - 3, c + 3, 2.5, CEIL, 39.8, 41);
    edge(b, c - 3, 40.4, c + 3, 40.4, 2.6);      // nobody climbs out through the slot
    slab(b, 'concrete', c - 6.9, c + 6.9, CEIL, CEIL + 1.2, BZ1 - 0.4, 42.4, 'stone', 0.85);
    for (const s of [-1, 1]) b.box('concrete', 0.9, 1.4, 1.6, c + s * 3.5, 1.75, 41.6, { ry: s * -0.5, ch: 0.05, col: 0.8 });      // the slot's splayed cheeks
    lamp(b, c - 3, CEIL - 0.05, 32.5); lamp(b, c + 3.5, CEIL - 0.05, 37.5);
    // the turntable's well and ring, shell racks on the side walls, a ready-use rack by the breech
    b.cyl('concrete', 1.6, 1.6, 0.12, c, 0.06, GUN_Z + PIV, { seg: 28, col: 0.42 }); b.cyl('steel_dark', 1.5, 1.5, 0.14, c, 0.1, GUN_Z + PIV, { seg: 28, open: true });
    for (const s of [-1, 1]) { const x = c + s * 4.75;
      for (const y of [0.05, 0.85]) b.box('planks_dark', 0.8, 0.06, 6.4, x, y, 35.2, { ch: 0.01 });
      for (let i = 0; i < 11; i++) { const z = 32.3 + i * 0.58; b.cyl('paint_olive', 0.15, 0.15, 0.62, x, 0.42, z, { seg: 10, col: 0.9 }); b.cyl('brass', 0.13, 0.04, 0.2, x, 0.83, z, { seg: 10, col: 0.7 });
        if (i % 3 !== 1) b.cyl('brass', 0.15, 0.15, 0.7, x, 1.23, z, { seg: 10, col: 0.75 }); }
      b.col(x, 0.8, 35.2, 0.9, 1.6, 6.6, 'metal'); }
    PR.crates(b, c - 3.1, BZ1 + 2.0, 0.2, 2);
    // the gun's mount, breech and barrel are solid (the target itself is drawn apart so the charge can wreck it)
    b.col(c, 1.15, GUN_Z + PIV, 2.7, 2.3, 2.7, 'metal'); b.col(c, 1.05, GUN_Z + 0.33, 1.4, 2.1, 1.35, 'metal'); b.col(c, 1.75, (GUN_Z + PIV + 1.35 + 40) / 2, 0.6, 0.6, 40 - GUN_Z - PIV - 1.35, 'metal');
    // earth heaped on the sides and roof
    b.add(MO.chamferBox(15.6, 1.4, 13.6, 0.7), 'grass', MO.xf(c, CEIL + 1.2 + 0.3, 35.3, 0, 0, 0), 0.75);
    for (const s of [-1, 1]) { b.add(MO.chamferBox(3.6, 4.0, 11.5, 1.2), 'grass', MO.xf(c + s * 8.0, 1.6, 35.3, 0, 0, s * 0.42), 0.7); b.col(c + s * 7.9, 1.6, 35.3, 2.6, 3.2, 11.5, 'dirt'); }
  }

  /* the gun: a turntable mount with side plates, a cradle and a long barrel through the slot. Its group's origin is the
     breech end (where the charge goes); the barrel group turns about the trunnions so a charge can wreck it. */
  PR.target.coastGun = (t) => {
    const group = new THREE.Group(), barrel = new THREE.Group(), b = new MO.Builder(), u = new MO.Builder(), G = 'paint_field';
    group.add(barrel); barrel.position.set(0, 1.75, PIV);
    b.cyl(G, 1.25, 1.35, 0.3, 0, 1.02, PIV, { seg: 24 }); b.cyl('steel_dark', 1.1, 1.25, 0.86, 0, 0.43, PIV, { seg: 24 });
    for (const s of [-1, 1]) {
      b.add(MO.extrude([[-1.15, 0], [1.05, 0], [0.62, 1.05], [-0.42, 1.05]], 0.1), G, MO.xf(s * 0.62, 1.17, PIV, 0, -PI / 2, 0));
      b.cyl('steel_dark', 0.14, 0.14, 0.12, s * 0.72, 1.75, PIV, { rz: PI / 2, seg: 12 });
      b.add(new THREE.TorusGeometry(0.26, 0.025, 6, 16), 'steel_dark', MO.xf(s * 0.92, 1.3, PIV - 0.5, 0, PI / 2, 0)); b.cyl('steel_dark', 0.025, 0.025, 0.22, s * 0.82, 1.3, PIV - 0.5, { rz: PI / 2, seg: 6 });
    }
    b.box(G, 0.5, 0.12, 1.3, -0.95, 1.25, PIV - 0.9, { ch: 0.02 }); b.box('steel_dark', 0.06, 0.9, 0.06, -1.15, 0.85, PIV - 1.4, { ch: 0 });      // the layer's seat
    b.box(G, 0.62, 0.08, 1.1, 0, 1.2, 0.05, { ch: 0.02 }); b.box('steel_dark', 0.08, 0.5, 0.08, 0, 0.95, 0.05, { ch: 0 });      // the loading tray
    // the barrel (along +z from the trunnions): cradle sleeve, recoil cylinders, the tube, the breech ring
    u.box(G, 0.86, 0.78, 3.0, 0, 0, 0.3, { ch: 0.06 }); for (const s of [-1, 1]) u.cyl('steel_dark', 0.11, 0.11, 2.6, s * 0.22, 0.46, 0.5, { rx: PI / 2, seg: 10 });
    u.add(MO.lathe([[0, -2.35], [0.34, -2.35], [0.37, -2.2], [0.37, -1.25], [0.29, -1.15], [0.27, 0], [0.24, 3.0], [0.2, 6.2], [0.18, 7.55], [0.22, 7.62], [0.22, 7.95], [0.1, 7.95], [0.1, 7.85], [0, 7.85]], 20), 'steel_dark', MO.xf(0, 0, 0, PI / 2, 0, 0));
    u.box('steel_dark', 0.5, 0.5, 0.36, 0, 0, -2.2, { ch: 0.03 }); u.cyl('steel', 0.03, 0.03, 0.4, 0.3, 0.1, -2.15, { rz: PI / 2, seg: 6 });
    b.build(group, { dynamic: true }); u.build(barrel, { dynamic: true, ao: false });
    return { group: group, barrel: barrel, r: 0, h: 0, my: 2.6,
      blow: () => { barrel.rotation.set(0.07, 0.05, 0.12); barrel.position.y = 1.62; PR.darken(group, 0.18); PR.burn(t, 1.3, 1.1); },
      mend: () => { barrel.rotation.set(0, 0, 0); barrel.position.y = 1.75; PR.undarken(group); PR.unburn(t); } };
  };
  /* the flare pistol in its box on the post's roof */
  PR.target.flareBox = () => {
    const group = new THREE.Group(), b = new MO.Builder();
    b.box('paint_olive', 0.6, 0.36, 0.4, 0, 0.18, 0, { ch: 0.03 }); b.box('paint_olive', 0.62, 0.04, 0.42, 0, 0.38, -0.05, { ch: 0.01, rx: -0.5 });
    b.box('steel_dark', 0.06, 0.1, 0.26, 0.08, 0.42, 0.05, { ch: 0.01 }); b.cyl('steel_dark', 0.035, 0.035, 0.2, 0.08, 0.47, 0.22, { rx: PI / 2, seg: 8 });
    for (let i = 0; i < 4; i++) b.cyl(i % 2 ? 'paint_red' : 'paint_olive', 0.026, 0.026, 0.12, -0.18 + i * 0.06, 0.42, -0.08, { seg: 8 });
    b.build(group, { dynamic: true });
    return { group: group, r: 0, h: 0, my: 1.2, blow: () => {}, mend: () => {} };
  };

  /* ---- the fire-control post on the point: a block of concrete, a stair up its north face, the roof behind a parapet ---- */
  function firePost(b) {
    const T = OP.top;
    slab(b, 'concrete', OP.x0, OP.x1, 0, T, OP.z0, OP.z1, 'stone', 0.66);
    for (const [x0, x1, z0, z1] of [[OP.x0, OP.x1, OP.z0, OP.z0 + 0.4], [OP.x0, OP.x1, OP.z1 - 0.4, OP.z1], [OP.x0, OP.x0 + 0.4, OP.z0, OP.z1], [OP.x1 - 0.4, OP.x1, OP.z0, OP.z1]]) {
      if (z1 - z0 < 1 && z0 === OP.z0) { slab(b, 'concrete', OP.x0 + 2.4, x1, T, T + 1.0, z0, z1); continue; }      // the north parapet: open where the stair comes up
      slab(b, 'concrete', x0, x1, T, T + 1.0, z0, z1); }
    // the stair: eighteen steps up the north face, rising west, onto a landing at the north-west corner
    const SZ0 = OP.z0 - 1.6, SZ1 = OP.z0, R = 0.25, TR = 0.36;
    for (let i = 0; i < 18; i++) { const xa = OP.x1 + 0.4 - (i + 1) * TR, xb = OP.x1 + 0.4 - i * TR, top = (i + 1) * R;
      b.box('concrete', xb - xa + 0.02, 0.2, SZ1 - SZ0, (xa + xb) / 2, top - 0.1, (SZ0 + SZ1) / 2, { ch: 0.02, col: 0.85 });
      b.col((xa + xb) / 2, top / 2, (SZ0 - 0.3 + SZ1) / 2, xb - xa, top, SZ1 - SZ0 + 0.3, 'stone'); }      // (out to the wall face below: until December 2026 rounds and sight went through its 30 cm)
    b.add(MO.extrude([[0, 0], [OP.x1 + 0.4 - OP.x0, 0], [OP.x1 + 0.4 - OP.x0 - 18 * TR, 18 * R], [0, 18 * R]], 0.3), 'concrete', MO.xf(OP.x0, 0, SZ0 - 0.15, 0, 0, 0), 0.8);      // the stair's outer wall face
    slab(b, 'concrete', OP.x0, OP.x1 + 0.4 - 18 * TR, 0, T, SZ0, SZ1, 'stone', 0.85);      // the landing
    { const xl = OP.x1 + 0.4 - 18 * TR; b.col((OP.x0 + xl) / 2, T / 2, SZ0 - 0.15, xl - OP.x0, T, 0.3, 'stone'); }      // and its wall face
    for (let i = 0; i <= 6; i++) { const x = OP.x0 + 0.2 + i * 1.3, y = MO.clamp((OP.x1 + 0.4 - x) / TR, 0, 18) * R; b.box('steel_dark', 0.05, 1.0, 0.05, x, Math.max(y, T * (x < OP.x1 + 0.4 - 18 * TR ? 1 : 0)) + 0.5, SZ0 - 0.15, { ch: 0 }); }
    b.add(MO.tube([[OP.x0 + 0.2, T + 1.0, SZ0 - 0.15], [OP.x1 + 0.4 - 18 * TR, T + 1.0, SZ0 - 0.15], [OP.x1 + 0.4, 1.25, SZ0 - 0.15]], 0.025, 5), 'steel_dark');
    edge(b, OP.x0, SZ0 - 0.15, OP.x1 + 0.4, SZ0 - 0.15, T + 1.2); edge(b, OP.x0 - 0.15, SZ0, OP.x0 - 0.15, SZ1, T + 1.2);
    // the rangefinder's cupola at the south side of the roof, a periscope, a telephone box
    b.cyl('steel_dark', 1.1, 1.25, 1.3, 70, T + 0.65, 27.6, { seg: 20 }); b.sph('steel_dark', 1.1, 70, T + 1.3, 27.6, { seg: 20, seg2: 8, sy: 0.45 });
    b.box('void', 1.4, 0.12, 0.3, 70, T + 1.2, 28.6, { ch: 0 }); b.col(70, T + 0.8, 27.6, 2.4, 1.6, 2.4, 'metal');
    b.box('paint_field', 0.4, 0.5, 0.25, OP.x1 - 0.7, T + 0.6, OP.z0 + 0.6, { ch: 0.02 });
    PR.lights.push({ x: 68, y: T + 2.2, z: 24, c: [0.7, 0.75, 0.9], i: 0.6, d: 9 });
  }

  /* ---- the soldiers. Every post belongs to a part of the battery (its `part`). A restart leaves out the parts already
     behind you (skipPost); the parts ahead are only posted as you get near them (spawnPart), so no more men are thinking
     than need to be; and a man you killed at his post stays dead after a checkpoint (st.dead: the posts' numbers), so the
     long way through does not fill up again behind you. ---- */
  const PH = ['out', 'trench', 'gal', 'guns', 'point', 'hold', 'boat'];      // the phases, in order
  const PART = { out: [0, 0], tw: [0, 1], cp: [0, 1], gal: [1, 3], cas: [2, 3], te: [4, 4], pt: [4, 4] };      // the first and last phase each part is posted in
  const phase = (st) => Math.max(0, PH.indexOf(st.phase));
  const isDead = (st, i) => (',' + (st.dead || '') + ',').indexOf(',' + i + ',') >= 0;
  const inside = (x, z) => x > BX0 && x < BX1 + 0.6 && z > BZ + 0.8 && z < 41.4;      // under the bank, or in a casemate
  function gunners() { for (const n of MO.level.mg) if (!n.s || !n.s.alive) n.s = MO.enemies.list.find((s) => s.alive && s.mg && Math.hypot(s.x - n.x, s.z - n.z) < 1.5) || null; }
  function spawnPart(st, part) { MO.level.posts.forEach((p, i) => { if (p.part === part && !isDead(st, i)) MO.enemies.spawn(p.k, p.x, p.z, p); }); gunners(); }
  /* men still at their posts in parts you have finished, far from you and out of your sight, are stood down as the fight
     moves on (calm: only the ones who never knew you were there): fewer to think, and room under the cap on soldiers
     alive (EN.wave sends no more while 16 are) for the men the battery sends after you */
  function standDown(parts, far, calm) {
    const L = MO.level, EN = MO.enemies, p = MO.player.pos;
    for (let i = EN.list.length - 1; i >= 0; i--) { const s = EN.list[i]; if (!s.alive || !s.post || (calm && s.state !== 'idle' && s.state !== 'patrol')) continue;
      const q = L.posts.find((o) => o.k === s.kind && Math.abs(o.x - s.post.x) < 0.01 && Math.abs(o.z - s.post.z) < 0.01);
      if (!q || parts.indexOf(q.part) < 0 || Math.hypot(s.x - p.x, s.z - p.z) < far || MO.phys.los(s.x, 1.6, s.z, p.x, p.y + 1.5, p.z)) continue;
      s.remove(); EN.list.splice(i, 1); }
    for (const n of L.mg) if (n.s && EN.list.indexOf(n.s) < 0) n.s = null;
  }
  MO.on('kill', (s) => { const L = MO.level, st = MO.mission.state_ && MO.mission.state_(); if (!st || !L.def || L.def.id !== 'battery' || !s.post) return;
    const i = L.posts.findIndex((p) => p.k === s.kind && Math.abs(p.x - s.post.x) < 0.01 && Math.abs(p.z - s.post.z) < 0.01); if (i >= 0 && !isDead(st, i)) st.dead = (st.dead ? st.dead + ',' : '') + i; });

  /* ---- the script ---- */
  let shells = [], fireT = 0, gunI = 0, dipT = 0, dustT = 0, salvoT = 0, flare = null, hemi = null, hemiC = null, hemiG = null, RED = null, godByMe = false, burn = 0;      // not part of the saved state
  /* the flare's red light over everything: the sky's fill light is tinted towards red (k from 0 to 1) */
  function tint(k) { const H = MO.sky.hemi; if (!H) return; if (!RED) RED = [new THREE.Color(0.85, 0.22, 0.17), new THREE.Color(0.45, 0.1, 0.08)];
    if (H !== hemi) { hemi = H; hemiC = H.color.clone(); hemiG = H.groundColor.clone(); } H.color.copy(hemiC).lerp(RED[0], k); H.groundColor.copy(hemiG).lerp(RED[1], k); }
  /* a gun has its crew at work: always before the alarm; after it, only while a man is still in its casemate */
  const crewed = (t, st) => !st.alarm || MO.enemies.list.some((s) => s.alive && !s.mg && Math.abs(s.x - t.x) < 5.4 && s.z > 30 && s.z < 40);
  /* a gun fires at the beach: the flash and blast out of its slot, the barrel's recoil; under the bank the lamps jump and dust comes down */
  function fireGun(t) {
    const P = MO.player, F = MO.fx, A = MO.audio, x = t.x, mz = GUN_Z + PIV + 8.3, d = Math.hypot(x - P.pos.x, mz - P.pos.z), r = () => Math.random() - 0.5;
    F.light(x, 2.4, mz + 1.5, [1, 0.7, 0.4], 90, 70, 0.3);
    for (let k = 0; k < 16; k++) F.add.add({ x: x + r() * 0.8, y: 1.75 + r() * 0.5, z: mz + Math.random() * 2, vx: r() * 4, vy: r() * 3, vz: 10 + Math.random() * 16, life: 0.16 + Math.random() * 0.18, size: 1.4 + Math.random() * 1.8, grow: 4, r: 7, g: 3.3, b: 1, a: 1, drag: 5 });
    for (let k = 0; k < 14; k++) F.smoke.add({ x: x + r() * 1.5, y: 1.6 + Math.random() * 1.2, z: mz + 1 + Math.random() * 4, vx: r() * 2.5, vy: 0.4 + Math.random(), vz: 3 + Math.random() * 6, life: 4 + Math.random() * 4, size: 1.6 + Math.random() * 1.2, grow: 1.3, r: 0.1, g: 0.095, b: 0.09, a: 0.5, drag: 1.1, grav: -0.15, spin: r() * 0.6, fade: 1 });
    A.play('explosion', { x: x, y: 2, z: mz, vol: 1, pitch: 0.55 }); A.play('explosion_far', { x: x, y: 8, z: mz + 40, vol: 0.7, pitch: 0.7 });
    F.jolt(0.5 * MO.sat(1 - d / 60)); t.kick = 1;
    if (inside(P.pos.x, P.pos.z)) { dustT = 1.4; dipT = 0.12; for (const q of MO.props.lights) if (q.gal) { q.i0 = q.i0 || q.i; q.i = q.i0 * 0.12; } }
  }
  /* the ships' answer to the flare: two heavy shells at a time on the road, the fields and the trench line, never near you */
  function salvo() {
    const P = MO.player;
    for (let n = 0; n < 2; n++) { let x = 0, z = 0;
      for (let k = 0; k < 16; k++) { const a = Math.random();
        if (a < 0.45) { x = 44 + Math.random() * 34; z = -52 + Math.random() * 40; } else if (a < 0.8) { x = -16 + Math.random() * 76; z = -28 + Math.random() * 16; } else { x = 2 + Math.random() * 52; z = 1.5 + Math.random() * 4; }
        if (Math.hypot(x - P.pos.x, z - P.pos.z) > 26) break; }
      shells.push({ x: x, z: z, t: 1.9 + n * 0.8 + Math.random() * 0.5, w: false }); }
    MO.audio.play('explosion_far', { x: P.pos.x + 30, y: 30, z: P.pos.z + 250, vol: 0.9, pitch: 0.6 });      // the ships' guns, far out to sea
  }
  function burst(q) {
    const P = MO.player, y = MO.phys.floor(q.x, 3, q.z, 0.2);
    MO.fx.explosion(q.x, y, q.z, 2.1); MO.audio.play('explosion', { x: q.x, y: y + 1, z: q.z, vol: 1, pitch: 0.72 });
    for (const s of MO.enemies.list) { const ds = Math.hypot(s.x - q.x, s.z - q.z); if (s.alive && ds < 10) s.hit(400, false, s.x - q.x, s.z - q.z, false, { x: q.x, y: y + 0.6, z: q.z, f: 6 + 5 * (1 - ds / 10), kind: 'blast' }); }
    const d = Math.hypot(q.x - P.pos.x, y - P.pos.y, q.z - P.pos.z); if (d < 9 && MO.phys.los(q.x, y + 0.8, q.z, P.pos.x, P.pos.y + 1, P.pos.z)) P.damage(110 * (1 - d / 9), q.x, q.z, 'shell');
  }
  /* the roof is not out of reach: from the second counter-attack on, one man at a time is sent up the stair (24 December 2026: until then
     nobody could, so the hold was won by standing in the middle of the roof). It is called out as he steps onto it, and the next is not
     sent until a few seconds after he is down. Leave the roof and he turns round. enemy.js's `climb` walks him where the path grid has nothing, as at the Rail Yard */
  const STAIR = [[75.7, 21.2], [67.1, 21.2], [67.2, 23.2]];
  function comeUp(M, st, dt) {
    const P = MO.player, up = P.pos.y > OP.top - 1, off = (q) => Math.hypot(q.x - STAIR[0][0], q.z - STAIR[0][1]); let on = false;
    for (const q of MO.enemies.list) { if (!q.alive || !q.climb) continue; on = true;
      if (up && !q.told && q.y > 0.4) { q.told = true; if (!st.stair) { st.stair = true; M.say(WHO, 'They are coming up the stair!', 3); } else MO.hud.msg(MO.T('One on the stair')); }
      if (q.path) continue; const k = q.y < 0.1 ? 0 : q.x > 67.6 ? 1 : 2;      // the rest of the way, up to you or back down
      if (up) { if (k < 2 || Math.hypot(q.x - STAIR[2][0], q.z - STAIR[2][1]) > 0.6) { q.path = (k ? [] : MO.phys.path(q.x, q.z, STAIR[0][0], STAIR[0][1]) || []).concat(STAIR.slice(k).map((a) => ({ x: a[0], z: a[1] }))); q.pi = 0; } }
      else if (k) { q.path = STAIR.slice(0, k).reverse().map((a) => ({ x: a[0], z: a[1] })); q.pi = 0; } else { q.climb = false; q.perch = undefined; } }
    if (on) { st.upT = 6 / (MO.diffK || 1); return; }
    if (!up || st.ca < 2 || (st.upT = (st.upT === undefined ? 3 : st.upT) - dt) > 0) return;
    const q = MO.enemies.list.filter((q) => q.alive && !q.mg && !q.job && q.perch === undefined && !(q.downT >= 0) && q.y < 0.5 && off(q) < 45).sort((a, c) => (a.kind === 's' ? 0 : 15) + off(a) - (c.kind === 's' ? 0 : 15) - off(c))[0];
    if (!q) return; const way = MO.phys.path(q.x, q.z, STAIR[0][0], STAIR[0][1]); if (!way) { st.upT = 1; return; }
    q.climb = true; q.perch = OP.top; q.nade = 0; q.cover = null; q.path = way.concat(STAIR.map((a) => ({ x: a[0], z: a[1] }))); q.pi = 0; }
  /* the flare is up: hold the roof while the ships find the range */
  const next = (n) => MO.enemies.wave(n + 1, n > 1 ? 2 : 1, [G_GW, G_GE]);      // the men who come down the gallery for the nth gun
  function hold(M, st) {
    st.phase = 'hold'; st.holdT = 0; st.ca = 0; salvoT = 8;
    M.say(WHO, 'Flare is up! Now hold that roof. The ships need a minute to find the range.', 4.5);
  }

  MO.missions.register({
    id: 'battery', num: 5, seed: 9634, title: 'The Battery', place: 'Normandy, 9 June 1944', stamp: 'Normandy, France. 9 June 1944, 03:10',
    line: 'Four big guns in the dunes are still shelling the beach. A charge on each breech, then the flare from the post on the point so the ships know.',
    mood: 'sea', edge: 92, guns: [0, 1],      // (a dry night since December 2026: it was the storm's 'night', rain and all)
    views: [[-30, 1.7, -2, 20, 3, 18], [40, 1.6, 18.5, -20, 1.6, 18.5], [80, 6, 14, 40, 2, 40]],
    paint: paint, flow: [0.05, -0.12], sea: SEA + 2, backdropSkip: (x, z) => z > 40, exitLabel: 'Boat', exitTitle: 'Get down to the boat on the beach', exitHold: true, par: [600, 900],
    mapNotes: [[-66, 15, 'Command post'], [CX[0], 35, 'Gun 1'], [CX[1], 35, 'Gun 2'], [CX[2], 35, 'Gun 3'], [CX[3], 35, 'Gun 4'], [70, 26, 'Fire-control post'], [BOAT.x, BOAT.z, 'Boat'], [START.x, START.z, 'Start']],
    build: (b, L, rnd) => {
      gallery(b); for (const c of CX) casemate(b, c); firePost(b);
      // --- the earth bank over all of it: a concrete foot 2.6 m high along the north side with the two doors in it, a lower
      //     one between the casemates on the south side, concrete ends. The grass is only a skin over the top (no underside),
      //     so none of it shows inside or across a doorway.
      wallX(b, BX0, BX1, BZ, BZ + 0.8, FOOT, [[-67, -65], [EXIT - 1, EXIT + 1]], 2.2);
      edge(b, BX0, BZ + 0.4, -67.3, BZ + 0.4, 4.5); edge(b, -64.7, BZ + 0.4, EXIT - 1.3, BZ + 0.4, 4.5); edge(b, EXIT + 1.3, BZ + 0.4, BX1, BZ + 0.4, 4.5);
      for (const [x0, x1] of [[BX0, CX[0] - 6.5], [CX[0] + 6.5, CX[1] - 6.5], [CX[1] + 6.5, CX[2] - 6.5], [CX[2] + 6.5, CX[3] - 6.5], [CX[3] + 6.5, BX1]]) {
        slab(b, 'concrete', x0, x1, 0, 1.4, BZ1 - 0.6, BZ1); edge(b, x0, BZ1 - 0.3, x1, BZ1 - 0.3, 4.2); }
      b.add(skin(BANK, BX0, BX1, 17), 'grass', null, 0.78);
      for (const x of [BX0 + 0.3, BX1 - 0.3]) { b.add(MO.extrude(BANK.concat([[BZ1, 0], [BZ, 0]]), 0.6), 'concrete', MO.xf(x, 0, 0, 0, -PI / 2, 0), 0.55);
        b.col(x, 1.6, (BZ + BZ1) / 2, 0.6, 3.2, BZ1 - BZ, 'stone'); edge(b, x, BZ, x, BZ1, 4.6); }
      for (let i = 0; i < 46; i++) { const x = BX0 + 2 + rnd() * (BX1 - BX0 - 4), z = BZ + 2 + rnd() * 16; b.blob('leaves', 0.5 + rnd() * 0.6, x, bankY(z) - 0.05, z, { i: i, sy: 0.55, col: 0.45 + rnd() * 0.2 }); }
      // --- the trench line, the sap north through the wire, the wire
      trench(b, TRENCH, { 3: [[-1, 7.05, 8.95]] });
      trench(b, [[SAP.x, SAP.z0], [SAP.x, SAP.z1]]);
      // behind a bay on the z 5.5 line the earth of its back wall stops 0.75 m short of the big bank's foot: a slot just wide
      // enough to squeeze into and too narrow for the path grid (backing away along the foot, you could end up in it), so
      // the earth is heaped on to the foot there. (The run of each back wall, as trench() and PR.trenchWall build it, past
      // the corner trench by the command post's door.)
      for (const [x0, x1] of [[-63.7, -49.05], [-35.95, -17.05], [-3.95, 14.95], [28.05, 46.95]]) {
        b.add(MO.chamferBox(0.9, 0.86, x1 - x0, 0.3), 'grass', MO.xf((x0 + x1) / 2, 0.4, 8.62, 0, PI / 2, 0), 0.6);
        b.col((x0 + x1) / 2, 0.41, 8.62, x1 - x0, 0.82, 0.86, 'dirt'); }
      for (const [x, z, nz] of [[-58.5, 4.62, 1], [-46.5, 2.38, -1], [-26.5, 4.62, 1], [-10.5, 2.38, -1], [5.5, 4.62, 1], [21.5, 2.38, -1], [37.5, 4.62, 1], [53.5, 2.38, -1]]) lantern(b, x, z, nz);
      const belt = (x0, x1, coil) => {
        if (coil) { PR.wireCoil(b, x0, WIRE_Z, x1, WIRE_Z); PR.wireCoil(b, x0, WIRE_Z - 2.2, x1, WIRE_Z - 2.2); }
        const n = Math.max(1, Math.round((x1 - x0) / 3.2));
        for (let i = 0; i <= n; i++) b.box('planks_dark', 0.08, 1.3, 0.08, x0 + (x1 - x0) * i / n, 0.6, WIRE_Z - 1.1, { ch: 0, rz: (rnd() - 0.5) * 0.15 });
        for (let i = 0; i < n; i += 4) { const xa = x0 + (x1 - x0) * i / n, xb = x0 + (x1 - x0) * Math.min(n, i + 4) / n; for (const y of [0.45, 1.15]) PR.wire(b, xa, y, WIRE_Z - 1.1, xb, y, WIRE_Z - 1.1, 0.1); }
        edge(b, x0, WIRE_Z - 1.1, x1, WIRE_Z - 1.1, 2.0); };
      belt(-92, -72, false); belt(-72, SAP.x - 1.4, true); belt(SAP.x + 1.4, -14, true); belt(-14, GATE - 1.4, false); belt(GATE + 1.4, 92, false);
      for (const n of NESTS) PR.mgNest(b, n.x, n.z, n.face);
      // the road gate: a striped pole raised to let the lorries through, its post, a sentry box outside the wire
      const GZ = WIRE_Z - 1.1, th = 1.32;
      b.box('planks_dark', 0.26, 1.15, 0.26, GATE - 1.75, 0.57, GZ, { ch: 0.03 }); b.col(GATE - 1.75, 0.57, GZ, 0.3, 1.15, 0.3, 'wood');
      b.box('paint_tan', 4.2, 0.11, 0.11, GATE - 1.75 + Math.cos(th) * 2.0, 1.12 + Math.sin(th) * 2.0, GZ, { rz: th, ch: 0.02, col: 0.85 });
      for (let k = 0; k < 4; k++) b.box('paint_dark', 0.42, 0.12, 0.12, GATE - 1.75 + Math.cos(th) * (0.6 + k * 1.0), 1.12 + Math.sin(th) * (0.6 + k * 1.0), GZ, { rz: th, ch: 0.02 });
      b.box('concrete', 0.5, 0.4, 0.5, GATE - 1.75, 0.2, GZ, { ch: 0.04, col: 0.8 }); b.box('planks_dark', 0.22, 0.9, 0.22, GATE + 1.75, 0.45, GZ, { ch: 0.03 }); b.col(GATE + 1.75, 0.45, GZ, 0.26, 0.9, 0.26, 'wood');
      { const x = GATE + 3.4, z = GZ - 2.2; b.box('planks_dark', 1.4, 2.25, 1.4, x, 1.12, z, { ch: 0.03, col: 0.8 }); b.box('void', 0.8, 1.7, 0.04, x, 1.0, z - 0.71, { ch: 0 });
        b.box('paint_dark', 1.75, 0.1, 1.75, x, 2.34, z, { rx: -0.12, ch: 0.02 }); b.col(x, 1.15, z, 1.4, 2.3, 1.4, 'wood'); }
      // --- the point: sandbags, a flak gun's pit, the path from the gallery's east door, the post
      PR.sandbags(b, 64, 15.5, 64, 20.5, 3); PR.sandbags(b, 63, 22.5, 66, 22.5, 3);
      PR.sandbagRing(b, 76, 4, 3.0, PI, 3);
      PR.crates(b, 76, 17, 0.4, 4); PR.barrel(b, 79, 19.5); PR.barrel(b, 79.6, 18.7);
      PR.hut(b, 77, 13, 0.1, 5, 4, false);
      PR.wireFence(b, 81.5, -8, 81.5, 57, {}); PR.wireFence(b, -81.5, -8, -81.5, 57, {});
      // --- the dunes and the beach: posts with mines on, steel hedgehogs, wire along the top of the beach
      for (let i = 0; i < 26; i++) { const x = -80 + i * 6.4 + (rnd() - 0.5) * 2, z = 50 + rnd() * 6; if (Math.hypot(x - BOAT.x, z - BOAT.z) < 8) continue; if (i % 2) PR.hedgehog(b, x, z);
        else { b.box('planks_dark', 0.2, 2.6, 0.2, x, 1.0, z, { ch: 0.02, rx: 0.35, col: 0.6 }); b.cyl('paint_field', 0.16, 0.16, 0.1, x, 2.25, z - 0.45, { rx: 0.35, seg: 10 }); } }
      for (let x = -80; x <= 56; x += 4) b.box('planks_dark', 0.08, 1.2, 0.08, x, 0.55, 46, { ch: 0, rx: (rnd() - 0.5) * 0.2 });
      for (let x = -80; x < 56; x += 12) PR.wire(b, x, 0.9, 46, x + 12, 0.9, 46, 0.12);
      edge(b, -80, 46, 56, 46, 2.0); edge(b, 56, 46, 56, 41.5, 2.0);
      edge(b, -92, SEA - 0.6, 92, SEA - 0.6, 3.4);
      // --- the fields north of the wire: hedges, trees, the road, a barn gone to ruin
      for (const [x1, z1, x2, z2] of [[-92, -30, -60, -30], [-52, -30, -20, -30], [-10, -30, 40, -30], [50, -30, GATE - 3, -30], [GATE + 3, -30, 92, -30], [-66, -58, -66, -34], [-32, -58, -32, -34], [10, -58, 10, -34], [56, -58, 56, -34]]) PR.hedge(b, x1, z1, x2, z2, 2.4, 1.6);
      for (let i = 0; i < 18; i++) { const x = -86 + i * 10 + (rnd() - 0.5) * 4, z = -30 + (rnd() - 0.5) * 1.5; if (Math.abs(x + 56) < 6 || Math.abs(x - 45) < 6 || Math.abs(x - GATE) < 6) continue; PR.tree(b, x, z, 0.8 + rnd() * 0.5); }
      PR.ruin(b, -82, -50, -74, -43, { s: [[-79, -77]], e: [[-48, -46]] });
      PR.signpost(b, -54, -61, 0.3);
      PR.dry.unshift({ minX: BX0, maxX: BX1, minZ: BZ, maxZ: BZ1, maxY: 4 }, ...CX.map((c) => ({ minX: c - 6.5, maxX: c + 6.5, minZ: BZ1, maxZ: 41, maxY: 4 })));      // (the first eight count: these go first)
      // --- December 2026: the fields have been shelled for days: holes everywhere north of the wire, a lorry burning on the
      //     road and a car burnt out beside it, rubble by the ruined barn (a stream of its own: PR.apart; clear of the way
      //     in from the start through the hedge gap to the sap)
      PR.apart(9635, () => {
        PR.wreckTruck(b, 20, -64.3, Math.PI / 2 + 0.06, { fire: true, fs: 1.6 }); PR.wreckCar(b, -20, -59.5, 0.4, { mat: 'wreck_olive' }); PR.rubble(b, -70, -46.5, 1.0, { h: 0.7 });
        for (const [cx, cz, r] of [[-40, -50, 1.6], [-20, -45, 1.5], [0, -40, 1.7], [25, -48, 1.5], [40, -40, 1.4], [30, -20, 1.6], [-5, -20, 1.4], [-75, -22, 1.5], [-70, -62, 1.5], [45, -72, 1.6], [-30, -72, 1.5], [5, -78, 1.4], [-48, -38, 1.2], [80, -50, 1.5]]) PR.crater(b, cx, cz, r);
        PR.litter(b, 22, -60, 6, 12); PR.kit(b, -25, -24); PR.kit(b, 12, -22);
      });
      // --- second pass (December 2026): the fields less open: a lorry burnt out in front of the wire, rubble thrown up by
      //     the shelling, a tree down north of the hedges, a car on the verge. Clear of the way in (the hedge gap at x -56
      //     and the sap at x -42.5), the road and its gates, the nests' line over the wire at the sap
      PR.apart(9636, () => {
        PR.wreckTruck(b, 8, -20, Math.PI / 2 - 0.12, {}); PR.rubble(b, -30, -18.5, 1.0, { h: 0.75 }); PR.rubble(b, 40, -18, 1.0, { h: 0.75 }); PR.rubble(b, -6, -24, 0.9, { h: 0.7 });
        PR.fallenTree(b, 25, -55, 0.4, 9, 1.1); PR.rubble(b, -12, -62, 1.0, { h: 0.75 }); PR.wreckCar(b, 56, -60, 0.5, {}); PR.timber(b, -26, -44, 0.3, 3);
      });
      L.spawn = { x: START.x, z: START.z, yaw: PI };
      L.exit = { x: BOAT.x, z: BOAT.z };
      // ammunition: a stack in the crew room, another on the post's roof (see SUP)
      for (const s of SUP) for (let k = 0; k < 2; k++) b.box('paint_olive', 0.5, 0.26, 0.3, s.x + k * 0.06, s.y + 0.13 + k * 0.26, s.z, { ch: 0.02, ry: k * 0.2 });
      L.targets = CX.map((c, i) => ({ id: 'G' + (i + 1), label: 'Gun ' + (i + 1), kind: 'coastGun', later: (M) => phase(M.state_()) < 2, x: c, z: GUN_Z, reach: 2.6, fuse: 14, big: 1.6, cp: { x: c, z: G0 + 1.5, yaw: -PI / 2 } }));
      // the flare pistol on the post's roof: there to be fired once the four guns are done (counted with them, see objective)
      L.targets.push({ id: 'F', label: 'Flare', kind: 'flareBox', x: 71.2, z: 23.0, y0: OP.top, my: OP.top + 1.3, ry: PI, instant: true, reach: 2.2, verb: 'Hold to fire the flare', work: 'flare', foot: { x: 75.5, z: 21.5 },      // (foot: where its stair starts)
       
        cp: { x: 69.4, y: OP.top, z: 25.4, yaw: 0 }, locked: (M) => M.done < 4, hidden: (M) => M.done < 4 });
      // --- the soldiers, by part of the battery (see PART)
      const post = (part, k, x, z, o) => { L.posts.push(Object.assign({ part: part, k: k, x: x, z: z }, o)); };
      // outside the wire: a man walking it, one at the foot of the sap with his back to it, one at the road gate
      post('out', 'r', -64, -14.5, { path: [[-64, -14.5], [-48.5, -14.5]], lag: 2 });
      post('out', 'r', SAP.x, -0.5, { face: 0 });
      post('out', 'r', GATE + 1, -13.5, { face: PI });
      // the west end of the trench line: the bay at the sap, a man walking the long bay, the command post's door; the two guns
      post('tw', 'r', -47.5, 1.5, { face: -PI / 2 });
      post('tw', 's', -62, 5.5, { path: [[-62, 5.5], [-53.5, 5.5]], lag: 3 });
      post('tw', 'r', -66.5, 7.6, { face: 0 });
      for (const n of NESTS) post('tw', 'r', n.x, n.z - 0.1, { face: n.face, mg: true, arc: 0.75 });      // (a narrow arc: the sap and the way to it are outside it)
      // the command post: the officer at the map table, the wireless operator, the man at the periscope, all with their backs to the door
      post('cp', 's', -67.9, 15.6, { face: -PI / 2 });
      post('cp', 'r', -70.6, 12.5, { face: -PI / 2 });
      post('cp', 'r', -63.5, 11.7, { face: 0 });
      // the gallery: a man walking each half, the store rooms, two in the crew room, the machine gun at the east end
      post('gal', 'r', -57, 18.5, { path: [[-57, 18.5], [-36, 18.5]], lag: 3 });
      post('gal', 's', 44, 18.5, { path: [[44, 18.5], [12, 18.5]], lag: 4 });
      post('gal', 'r', -32.5, 12.2, { face: PI });
      post('gal', 'r', 0.4, 13.4, { face: PI });
      post('gal', 'r', -1.6, 14.8, { face: -PI / 2 });
      post('gal', 'r', 31.5, 12.2, { face: PI });
      post('gal', 'r', MGP.x, MGP.z, { face: MGP.face, mg: true });
      // the gun crews, at their guns
      for (const [c, dx, z, k] of [[CX[0], -2.9, 36.5, 'r'], [CX[0], 2.4, 38.9, 'r'], [CX[1], 2.9, 35, 'r'], [CX[2], -2.9, 34.5, 'r'], [CX[2], 2.6, 38.6, 's'], [CX[3], 2.9, 36, 'r']]) post('cas', k, c + dx, z, { face: 0 });
      // posted when the last gun goes: the east end of the trench line, and the point (a lookout on the post's roof)
      post('te', 'r', 54, 1.5, { face: 0 });
      post('te', 's', 40, 5.5, { face: PI / 2 });
      post('te', 'r', 58, 6.2, { face: PI });
      post('pt', 'r', 70.5, 24.6, { face: PI, perch: OP.top });
      post('pt', 'r', 73.5, 15.5, { face: PI });
      post('pt', 'r', 76, 4, { face: PI });
      post('pt', 's', 65.2, 18, { face: -PI / 2 });
      L.gates = [G_ROAD, G_ROAD2, G_WEST];
    },
    after: (L, S) => {
      // the landing craft run up on the beach, its ramp down: drawn apart from the map so it can rock on the swell
      const bb = new MO.Builder(), G = 'paint_grey', W = 'planks_dark';
      bb.box(G, 2.5, 0.12, 7.2, 0, -0.32, 0, { ch: 0.03 }); for (const s of [-1, 1]) { bb.box(G, 0.1, 1.35, 7.2, s * 1.25, 0.3, 0, { rz: s * 0.07, ch: 0.02 }); bb.box(W, 0.14, 0.1, 7.3, s * 1.3, 0.98, 0, { ch: 0.02 }); bb.box(W, 0.35, 0.08, 4.6, s * 0.92, 0.48, 0.3, { ch: 0.01 }); }
      bb.box(G, 2.6, 1.35, 0.1, 0, 0.3, 3.6, { ch: 0.02 }); bb.box(W, 2.3, 0.06, 6.6, 0, 0.04, 0.2, { ch: 0, col: 0.7 });
      bb.box(G, 2.32, 0.12, 2.25, 0, 0.27, -4.62, { rx: -0.24, ch: 0.02 }); for (let i = 0; i < 5; i++) bb.box('steel_dark', 2.1, 0.03, 0.05, 0, 0.36 - i * 0.1, -4.0 - i * 0.42, { rx: -0.24, ch: 0 });      // the ramp, cleats across it
      bb.box('steel_dark', 1.1, 0.62, 1.0, -0.55, 0.36, 2.95, { ch: 0.03 }); bb.box(G, 1.3, 1.05, 0.08, 0.55, 1.35, 2.55, { ch: 0.02 }); bb.box('void', 0.5, 0.12, 0.09, 0.55, 1.62, 2.55, { ch: 0 });      // the engine's box, the coxswain's shield and its slit
      bb.add(new THREE.TorusGeometry(0.22, 0.025, 6, 16), 'steel_dark', MO.xf(0.55, 1.05, 2.85, 0.3, 0, 0)); bb.cyl('steel_dark', 0.04, 0.04, 0.5, 0.55, 0.8, 2.95, { seg: 6 });
      L.boat = new THREE.Group(); bb.build(L.boat, { dynamic: true }); L.boat.position.set(BOAT.x, 0, BOAT.z + 6.85); S.add(L.boat);
      // the machine guns (the trench line's two, the gallery's): each turned by its gunner while he lives
      L.mg = NESTS.concat([MGP]).map((n) => { const g = PR.mgGun(); g.position.set(n.x + Math.sin(n.face) * 0.85, 0.77, n.z + Math.cos(n.face) * 0.85); g.rotation.y = n.face; S.add(g); return { g: g, s: null, x: n.x, z: n.z }; });
    },
    objective: (M) => { const i = phase(M.state_());
      if (i === 0) return { title: 'Get through the wire into the trench line' };
      if (i === 1) return { title: 'Get into the command post at the west end of the trench' };
      if (i <= 3) return { title: 'Wreck the four guns', count: 'Guns', done: Math.min(4, M.done), total: 4 };
      if (i === 4) return { title: 'Fire the flare from the roof of the post on the point' };
      return { title: 'Hold the roof until the ships have the range' }; },
    exitWhen: (M) => M.state_().phase === 'boat',
    lean: () => (MO.mission.state_().phase === 'hold' ? 0.25 : 1),      // (squad.js: the roof is not held by standing still)
    marks: (M) => [
      { x: SAP.x, z: SAP.z0, y: 1.6, label: MO.T('Sap'), get hide() { return phase(M.state_()) > 0; } },
      { x: -66, z: 9.4, y: 2.4, label: MO.T('Command post'), get hide() { return phase(M.state_()) !== 1; } },
      { x: 75.5, z: 21.5, y: 1.8, label: MO.T('Fire-control post'), get hide() { return phase(M.state_()) !== 4 || MO.player.pos.y > 3; } }
    ].concat(SUP.map((s) => ({ x: s.x, z: s.z, y: s.y + 1.1, label: MO.T('Ammunition'), opt: true, ammo: true, get hide() { const i = phase(M.state_()); return i < s.ph[0] || i > s.ph[1]; } }))),
    skipPost: (p, st) => { const i = phase(st), r = PART[p.part]; return i < r[0] || i > r[1] || isDead(st, MO.level.posts.indexOf(p)); },
    intro: (M) => { M.say(WHO, 'There is a sap through the wire west of the gate. Down it into the trench line, along to the command post at the west end, and into the gallery under the guns.', 7); },
    onBegin: (M, st) => {
      const L = MO.level, P = MO.player, EN = MO.enemies, i = phase(st);
      shells.length = 0; flare = null; fireT = 5; dipT = 0; dustT = 0; salvoT = 4; tint(0);
      for (const q of MO.props.lights) if (q.i0) q.i = q.i0;
      for (const t of L.targets) if (t.kick) { t.kick = 0; if (!t.destroyed) t.k.barrel.position.z = PIV; }
      if (godByMe) { P.god = false; godByMe = false; }
      st.phase = PH[i]; st.go = 0; st.guard = 0; st.sent = 0; burn = 0;
      for (const n of L.mg) n.s = null; gunners();
      // Hale and Marsh are with you the whole way (on the post's roof, they wait at the foot of its stair)
      const spot = (k) => { if (P.pos.y > 2) return [72.4 - k * 1.4, 18.9];
        for (const [dx, dz] of [[1.2, 0], [0, 1.2], [0, -1.2], [-1.2, 0]]) { const x = P.pos.x + dx * (k + 1), z = P.pos.z + dz * (k + 1); if (MO.phys.walkable(x, z)) return [x, z]; } return [P.pos.x, P.pos.z]; };
      ['Hale', 'Marsh'].forEach((n, k) => { const s = spot(k); MO.squad.add(n, s[0], s[1]); });
      if (i === 3) EN.wave(1, 1, [G_GW, G_GE]);
      if (i === 4) EN.wave(2, 1, [G_ROAD, G_ROAD2]);
      if (i === 5) flare = { x: 73.5, y: 44, z: 22.8, vy: 0, t: 2, sm: 0 };
    },
    onBlow: (M, t, st) => {
      const EN = MO.enemies, P = MO.player;
      if (t.id === 'F') { flare = { x: t.x, y: OP.top + 1.2, z: t.z, vy: 34, t: 0, sm: 0 }; MO.audio.play('shot', { x: t.x, y: OP.top + 1.2, z: t.z, vol: 0.7, pitch: 0.55 }); hold(M, st); return; }
      EN.shout(t.x, t.z, 60, P.pos.x, P.pos.z);
      if (!st.alarm) { st.alarm = true; M.alarm(t); } else MO.audio.play('objective', { vol: 0.7, delay: 1.2 });
      if (M.done < 4) { st.phase = 'guns'; if (st.sent !== M.done) next(M.done);
        M.say(WHO, ['One. They will come down the gallery at us from both ends now.', 'Two. Keep going east.', 'Three down, one to go.'][M.done - 1], 3.5); }
      else { st.phase = 'point'; EN.queue.length = 0; standDown(['out', 'tw', 'cp', 'gal', 'cas'], 45, false); spawnPart(st, 'te'); spawnPart(st, 'pt'); EN.shout(t.x, t.z, 200, P.pos.x, P.pos.z); EN.wave(2, 1, [G_ROAD, G_ROAD2]); MO.hud.wave(MO.T('Reinforcements'));
        M.say(WHO, 'That is all four! Out of the east end, up onto the post on the point, and fire the flare from its roof.', 5.5); }
    },
    update: (M, dt, st) => {
      const L = MO.level, P = MO.player, A = MO.audio, EN = MO.enemies, p = P.pos, ph = phase(st);
      for (const n of L.mg) if (n.s && n.s.alive && n.s.mg) n.g.rotation.y = n.s.h;      // each gun follows its gunner
      const gm = L.mg[2].s; if (gm && gm.alive && gm.state === 'combat' && !st.mgSaid && inside(p.x, p.z)) { st.mgSaid = true; M.say(WHO, 'Machine gun at the east end of the gallery! Keep to the trolleys and the doorways.', 4.5); }
      // --- through the wire, along the trench line, through the command post into the gallery
      if (ph === 0 && p.z > -9) { st.phase = 'trench'; spawnPart(st, 'gal'); M.checkpoint({ x: SAP.x, z: -2.5, yaw: PI }); M.objective(); M.say(WHO, st.alarm ? 'In. The command post is at the west end of the trench line. They know we are here, so keep moving.' : 'In. The command post is at the west end of the trench line. Quietly, if we can.', 4.5); }
      if (ph <= 1 && p.x > GX0 + 1 && p.x < GX1 && p.z > G0 && p.z < G1) { st.phase = 'gal'; standDown(['out'], 25, true); spawnPart(st, 'cas'); const w = p.x < 0; M.checkpoint({ x: w ? GX0 + 2 : GX1 - 4, z: 18.5, yaw: w ? -PI / 2 : PI / 2 }); M.objective();
        M.say(WHO, 'The gallery runs under the whole battery, with a branch to the back of each gun. One charge on every breech.', 5.5); }
      // --- the last gun is guarded: three men come in at that end of the gallery as you near it, whichever gun you left for last. (Until 25 December 2026
      //     nobody was left by then: 27 s from the last man of the wave before to the bang, on the way to the gun that matters most)
      if (ph === 3 && M.done === 3 && !st.guard && inside(p.x, p.z)) { const t = L.targets.find((q) => q.kind === 'coastGun' && !q.destroyed);
        if (t && !t.planted && Math.abs(p.x - t.x) < 24) { st.guard = 1; EN.wave(2, 1, [t.x < 0 ? G_GW : G_GE]); M.say(WHO, 'They have men on the last gun. Straight through them!', 3.5); } }
      // --- once they are awake they do not wait for the bang: with nobody on you, the men a gun would bring set off while its charge burns, and two more come for
      //     the last one. (Until 26 December 2026 every charge was fourteen seconds of nothing, and their way down the gallery came after it: 28 to 36 s a gun)
      const lit = ph === 3 && M.done && st.sent !== M.done + 1 && L.targets.find((q) => q.kind === 'coastGun' && q.planted && !q.destroyed);
      burn = !lit ? 0 : EN.onYou || EN.queue.length ? burn : burn + dt;
      if (burn > 2) { burn = 0; st.sent = M.done + 1; if (M.done < 3) next(st.sent); else EN.wave(1, 1, [lit.x < 0 ? G_GW : G_GE]);
        if (!st.eager) { st.eager = 1; M.say(WHO, 'They are not waiting for the bang this time. Here they come!', 3.5); } }
      // --- seen before the guns go: the alarm, and everyone near comes
      if (!st.alarm && ph <= 2 && EN.onYou > 0) { st.alarm = true; A.play('alarm', { x: -20, y: 6, z: 12, vol: 0.8 }); EN.shout(p.x, p.z, 70, p.x, p.z);
        { const g = ph <= 1 ? [G_ROAD, G_ROAD2, G_WEST] : [G_GW, G_GE]; EN.fetch(g, () => EN.wave(2, 1, g)); } M.say(WHO, 'They have seen us. The whole battery is awake now: keep moving.', 4); }
      // --- ammunition (the crew room, the post's roof)
      for (const s of SUP) if (ph >= s.ph[0] && ph <= s.ph[1] && Math.hypot(s.x - p.x, s.z - p.z) < 1.7 && Math.abs(p.y - s.y) < 1 && MO.weapon.restock()) { MO.hud.msg(MO.T('Ammunition restocked')); A.play('mag_in', { vol: 0.7, pitch: 0.85 }); }
      // --- the hold: three counter-attacks while the ships find the range, then down to the boat
      if (st.phase === 'hold') { comeUp(M, st, dt);
        if (Math.hypot(p.x - 70, p.z - 26) < 14) st.holdT += dt; else if (!(st.warnT > MO.time)) { st.warnT = MO.time + 6; MO.hud.msg(MO.T('Stay near the post')); }      // (the minute only runs while you hold it)
        if (st.ca < 3 && st.holdT > [1, 21, 41][st.ca]) { st.ca++; MO.hud.wave(MO.T('Counter-attack {n} of 3', { n: st.ca }));
          EN.wave(st.ca + 1, st.ca === 3 ? 3 : 1, st.ca === 2 ? [G_TRENCH, G_ROAD2] : [G_ROAD, G_ROAD2, G_TRENCH]);
          M.say(WHO, ['Here they come, up the road from the village!', 'More of them, along the trench line this time.', 'Last push. Hold on!'][st.ca - 1], 3.5); }
        const left = Math.max(0, Math.ceil(HOLD - st.holdT)); MO.hud.clock(MO.T('Hold: {t}', { t: Math.floor(left / 60) + ':' + (left % 60 < 10 ? '0' : '') + (left % 60) }));
        if (st.holdT >= HOLD) { st.phase = 'boat'; MO.hud.clock(''); MO.hud.wave(MO.T('Counter-attack beaten')); M.checkpoint({ x: 69.4, y: OP.top, z: 25.4, yaw: 0 }); M.openExit();
          M.say(WHO, 'That broke them. Down to the beach: the boat is in!', 4); } }
      // --- the ships' shells, from the flare to the end
      if (ph >= 5) { salvoT -= dt; if (salvoT <= 0) { salvoT = 4 + Math.random() * 3; salvo(); if (!st.shipSaid) { st.shipSaid = true; M.say(WHO, 'There! The ships have found them. Keep your head down.', 3.5); } } }
      for (let i = shells.length - 1; i >= 0; i--) { const q = shells[i]; q.t -= dt; if (!q.w && q.t < 1.1) { q.w = true; A.play('incoming', { x: q.x, y: 22, z: q.z, vol: 1 }); } if (q.t <= 0) { shells.splice(i, 1); burst(q); } }
      // --- the boat
      if (st.phase === 'boat' && P.alive && !st.go && Math.hypot(L.exit.x - p.x, L.exit.z - p.z) < 2.8) { st.go = 2.5; if (!P.god) { P.god = true; godByMe = true; } M.say(COX, 'In! Get in, we are going!', 2.5); }
      if (st.go > 0) { st.go -= dt; if (st.go <= 0) { if (godByMe) { P.god = false; godByMe = false; } M.complete(); } }
    },
    ambient: (M, dt, st) => {      // the guns firing, the boat on the swell, the flare
      const L = MO.level, P = MO.player, F = MO.fx, tm = MO.time;
      L.boat.position.y = 0.06 * Math.sin(tm * 0.9); L.boat.rotation.z = 0.02 * Math.sin(tm * 0.7 + 1); L.boat.rotation.x = 0.012 * Math.sin(tm * 1.13);
      if (phase(st) < 4) { fireT -= dt; if (fireT <= 0) { const live = L.targets.filter((t) => t.kind === 'coastGun' && !t.planted && crewed(t, st)); fireT = (34 + Math.random() * 16) / Math.max(1, live.length);
        if (live.length) { fireGun(live[gunI++ % live.length]); if (!st.heard && phase(st) < 2) { st.heard = true; M.say(WHO, 'Hear that? Every round from those guns lands on the beach.', 4); } } } }
      for (const t of L.targets) if (t.kick > 0) { t.kick = Math.max(0, t.kick - dt * 0.7); const u = 1 - t.kick; if (!t.destroyed) t.k.barrel.position.z = PIV - 0.9 * (u < 0.05 ? u / 0.05 : Math.max(0, 1 - (u - 0.05) / 0.75)); }
      if (dipT > 0 && (dipT -= dt) <= 0) for (const q of MO.props.lights) if (q.i0) q.i = q.i0;
      if (dustT > 0) { dustT -= dt; for (let k = 0; k < 2; k++) { const x = P.pos.x + (Math.random() - 0.5) * 8, z = P.pos.z + (Math.random() - 0.5) * 5;
        if (inside(x, z)) F.smoke.add({ x: x, y: GH - 0.05, z: z, vx: 0, vy: -0.3, vz: 0, life: 2.2 + Math.random(), size: 0.18 + Math.random() * 0.25, grow: 0.9, r: 0.15, g: 0.14, b: 0.12, a: 0.4, drag: 0.5, grav: 0.35, spin: 0.3, fade: 1 }); } }
      if (flare) { const f = flare; f.t += dt;
        if (f.t < 1.7) { f.y += f.vy * dt; f.vy -= 9 * dt; } else { f.y = Math.max(14, f.y - 0.8 * dt); f.x += 0.45 * dt; f.z -= 0.25 * dt; }
        F.add.add({ x: f.x, y: f.y, z: f.z, life: 0.06, size: (0.8 + 2.4 * MO.sat(f.t / 1.7)) * (0.85 + 0.15 * Math.sin(tm * 23) * Math.sin(tm * 9.3)), r: 9, g: 1.3, b: 0.7, a: 1 });
        if ((f.sm -= dt) <= 0) { f.sm = 0.07; F.smoke.add({ x: f.x, y: f.y, z: f.z, vx: 0, vy: 0.15, vz: 0, life: 4, size: 0.45, grow: 1.5, r: 0.2, g: 0.06, b: 0.05, a: 0.3, drag: 0.4, fade: 1 }); }
        if (f.t > 48) flare = null; }
      tint(flare ? 0.5 * MO.sat((flare.t - 1.2) / 1.5) * MO.sat((48 - flare.t) / 6) * (0.92 + 0.08 * Math.sin(tm * 19)) : 0);
    },
    cpLine: 'You go back in from your last checkpoint.', startLine: 'You go back in from the fields.',
    doneLine: 'The guns on the point never fired again. At first light the supply ships came in under the dunes.'
  });
})();
