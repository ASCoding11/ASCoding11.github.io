/* Midnight Ops, mission 5: The Clocktower. The evening after the rail yard, 8 June 1944, a market town inland. Marcel,
   the driver from the rail yard, has the plans of the coast batteries in his coat and has to cross the town square to
   reach the people who will get them out. Every way across is watched. You go in from the gardens behind the town,
   up through the back street and into the clock tower on the north side of the square, and climb to the belfry. From
   there you can see the square, the main street both ways and the mouths of the two streets south. Marcel walks; the
   ones who come for him have to be stopped before they reach him. When he is through, they know where the shots came
   from: the belfry is shelled, and you go down the stairs into a town that is awake, through the bakery and back out
   across the gardens to the truck.
   The beats, as intended intensity from 0 to 1: gardens 0.1 > the back street and the courtyard 0.4 > the tower and the
   lookout 0.5 (close, quiet) > the climb 0.1 (a breath) > the watch 0.6 rising to 0.9 > the shelling 0.8 > down the
   stairs into the ones waiting below 0.9 > the back street under the gun 0.9 > the bakery 0.2 (ammunition, a breath)
   > the gardens and the truck 0.7.
   The tower: 7.6 m square, walls 0.6 thick, a door north and south. Inside, an open-well stair climbs round the walls
   in four flights of twelve steps (a quarter of a metre each) with a landing in each corner, to the belfry floor at
   13 m. The belfry has an arch in each wall; their sills are 1.1 m above the floor, so crouching hides you and you
   stand to shoot. The bell hangs in the middle.
   Coordinates: x east, z south, metres. */
(function () {
  'use strict';
  const MO = window.MO, PR = MO.props, PI = Math.PI;
  const WHO = 'Cpl. Dunning';
  const T = { x: 0, z: -11.8 }, RISE = 0.25, TREAD = 4 / 12, BELL = 13, SILL = 13.95, ARCH = 16.6, TOP = 17.6, O = 3.8, I = 3.2;
  const TRUCK = { x: 46, z: -62 }, BAKERY = { x: 22, z: -38.5 }, SUP = { x: 23.4, z: -41.7 };
  const SH = ['paint_blue', 'paint_red', 'paint_olive', 'paint_grey', 'planks_dark', 'paint_blue'];
  const inRect = (x, z, x0, z0, x1, z1, f) => Math.min(MO.smooth(x0 - f, x0, x), MO.smooth(x1 + f, x1, x), MO.smooth(z0 - f, z0, z), MO.smooth(z1 + f, z1, z));
  const PUDDLES = [[-6, 12, 1.8], [10, 5, 1.5], [-15, 19, 1.4], [-40, -2.5, 2.0], [25, -5, 1.8], [44, -2, 1.6], [-20, -29.5, 1.8], [12, -31, 2.0], [40, -28, 1.6],
    [0, -62, 2.2], [-25, -61, 2.0], [30, -63, 1.8], [-13, 40, 1.6], [13, 48, 1.8], [-2, -21, 1.4]];
  function paint(x, z) {
    const n = MO.fbm(x * 0.13 + 3, z * 0.13 + 11, 4), n2 = MO.fbm(x * 0.5 + 7, z * 0.5 + 2, 3);
    const street = Math.max(inRect(x, z, -70, -8, 70, 0, 0.4), inRect(x, z, -22, 0, 22, 22, 0.4), inRect(x, z, -70, -34, 70, -26, 0.4),
      inRect(x, z, -38, -26, -34, -8, 0.3), inRect(x, z, 34, -26, 38, -8, 0.3), inRect(x, z, -42, -50, -38, -34, 0.3), inRect(x, z, -6, -26, 6, -15, 0.3),
      inRect(x, z, -16, 22, -10, 80, 0.3), inRect(x, z, 10, 22, 16, 80, 0.3));
    const track = (1 - MO.smooth(1.7, 2.5, Math.abs(z + 62) + (n2 - 0.5) * 0.7)) * MO.smooth(-46, -50, z);
    const cob = street * (1 - 0.55 * MO.smooth(0.64, 0.74, n2));      // worn places where the setts have gone to mud
    const grass = MO.sat(MO.smooth(-44, -47, z) * MO.smooth(0.28, 0.42, n + 0.12) * (1 - track) * (1 - street) + (1 - street) * MO.smooth(9, 12, z) * MO.smooth(0.55, 0.68, n) * 0.7);
    let low = 0.5 + (n - 0.5) * 0.22 + (n2 - 0.5) * 0.06;
    for (const p of PUDDLES) { const d = Math.hypot(x - p[0], z - p[1]) / p[2]; if (d < 1) { const f = 1 - d * d; low -= 0.3 * f * f * (0.7 + 0.6 * n2); } }
    low -= track * 0.06 * MO.smooth(0.4, 0.6, n2);      // ruts
    return [low, 1 - cob, grass, 0];
  }

  /* a row of houses side by side from a0 to a1 along an axis, their fronts on the line c facing face (+1 toward +z or +x).
     Widths and heights vary (neighbours never the same height, so their roofs don't fight); stone or plaster; only the
     two end houses have windows in their gables. */
  function row(b, rnd, a0, a1, c, axis, face, o) {
    o = o || {}; const d = o.d || 9, len = a1 - a0, n = Math.max(1, Math.round(len / (o.w || 8.4))), ws = [];
    for (let i = 0; i < n; i++) ws.push(0.8 + rnd() * 0.4);
    const sum = ws.reduce((p, q) => p + q, 0); let at = a0, hp = 0;
    ws.forEach((wf, i) => { const w = wf / sum * len, m = at + w / 2; at += w;
      let h = 5.6 + rnd() * 0.8; if (Math.abs(h - hp) < 0.2) h = hp + (hp > 6 ? -0.3 : 0.3); hp = h;
      const cols = Math.max(2, Math.floor(w / 2.7)), lit = rnd() < (o.lit === undefined ? 0.3 : o.lit) ? [Math.floor(rnd() * cols * 4)] : [];
      const ry = axis === 'x' ? (face > 0 ? 0 : PI) : (face > 0 ? PI / 2 : -PI / 2), x = axis === 'x' ? m : c - face * d / 2, z = axis === 'x' ? c - face * d / 2 : m;
      PR.house(b, x, z, ry, w, d, { h: h, mat: rnd() < 0.4 ? 'plaster' : 'stone', shutter: SH[Math.floor(rnd() * SH.length)], lit: lit, ends: (i === 0 || i === n - 1) ? 'lr' : '', chimneys: rnd() < 0.5 ? 2 : 1, door: Math.floor(rnd() * cols) }); });
  }
  /* a piece of wall that is also its collider (local to the builder's base) */
  function slab(b, mat, x0, x1, y0, y1, z0, z1, tag, col) {
    b.box(mat, x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, { ch: 0.02, col: col });
    b.col((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, tag || 'stone');
  }
  /* the tower: walls, doors, belfry arches, the clock faces, the roof */
  function tower(b) {
    b.at(T.x, 0, T.z);
    // walls: up to the belfry floor (a door in the north and south walls), the piers either side of each arch, the band above.
    // Across each arch only a thin parapet at the outer face, so you can step into the arch and see down into the street
    // (a sill as thick as the wall would hide everything nearer than 30 m); it stands 0.95 m, so crouching still hides you.
    for (const s of [-1, 1]) {
      const zz = s < 0 ? [-O, -I] : [I, O], xx = zz, pp = s < 0 ? [-O, -O + 0.25] : [O - 0.25, O];
      slab(b, 'stone', -O, -1, 0, BELL, zz[0], zz[1]); slab(b, 'stone', 1, O, 0, BELL, zz[0], zz[1]); slab(b, 'stone', -1, 1, 2.4, BELL, zz[0], zz[1]);
      slab(b, 'stone', -O, -1.5, BELL, ARCH, zz[0], zz[1]); slab(b, 'stone', 1.5, O, BELL, ARCH, zz[0], zz[1]); slab(b, 'stone', -1.5, 1.5, BELL, SILL - 0.1, pp[0], pp[1]); slab(b, 'stone', -O, O, ARCH, TOP, zz[0], zz[1]);
      slab(b, 'stone', xx[0], xx[1], 0, BELL, -I, I); slab(b, 'stone', xx[0], xx[1], BELL, ARCH, -I, -1.5); slab(b, 'stone', xx[0], xx[1], BELL, ARCH, 1.5, I); slab(b, 'stone', pp[0], pp[1], BELL, SILL - 0.1, -1.5, 1.5); slab(b, 'stone', xx[0], xx[1], ARCH, TOP, -I, I);
    }
    // each arch: a round head (the corners above the spring line are wall), a sill stone, a surround
    const head = [[-1.5, ARCH - 1.5], [-1.5, ARCH], [1.5, ARCH], [1.5, ARCH - 1.5]]; for (let i = 1; i < 12; i++) { const a = i / 12 * PI; head.push([Math.cos(a) * 1.5, ARCH - 1.5 + Math.sin(a) * 1.15]); }
    const hg = MO.extrude(head, 0.6);
    for (let k = 0; k < 4; k++) { const a = k * PI / 2, sx = Math.sin(a), cz = Math.cos(a), m = MO.xf(sx * 3.5, 0, cz * 3.5, 0, a, 0);
      b.add(hg, 'stone', m); b.add(MO.chamferBox(3.2, 0.1, 0.36, 0.03), 'stone', MO.xf(sx * (O - 0.13), SILL - 0.05, cz * (O - 0.13), 0, a, 0), 1.2); b.col(sx * (O - 0.13), SILL - 0.05, cz * (O - 0.13), sx ? 0.36 : 3.0, 0.1, sx ? 3.0 : 0.36, 'stone');
      for (const q of [-1, 1]) b.add(MO.chamferBox(0.22, ARCH - SILL - 1.5, 0.14, 0.02), 'stone', MO.xf(sx * (O + 0.05) + cz * q * 1.62, SILL + (ARCH - SILL - 1.5) / 2, cz * (O + 0.05) - sx * q * 1.62, 0, a, 0), 1.18); }
    // quoins up the four corners, string courses, the cornice
    for (const cx of [-1, 1]) for (const cz of [-1, 1]) for (let y = 0.3, i = 0; y < TOP - 0.3; y += 0.62, i++) { const lng = i % 2 === 0;
      b.box('stone', lng ? 0.95 : 0.55, 0.52, 0.06, cx * (O - (lng ? 0.47 : 0.27)), y + 0.26, cz * (O + 0.03), { ch: 0.02, col: 1.12 });
      b.box('stone', 0.06, 0.52, lng ? 0.55 : 0.95, cx * (O + 0.03), y + 0.26, cz * (O - (lng ? 0.27 : 0.47)), { ch: 0.02, col: 1.12 }); }
    for (const y of [3.0, 8.75, 13.0]) for (let k = 0; k < 4; k++) { const a = k * PI / 2; b.add(MO.chamferBox(2 * O + 0.2, 0.22, 0.16, 0.03), 'stone', MO.xf(Math.sin(a) * (O + 0.05), y, Math.cos(a) * (O + 0.05), 0, a, 0), 1.15); }
    b.box('stone', 2 * O + 0.5, 0.4, 2 * O + 0.5, 0, TOP + 0.2, 0, { ch: 0.05, col: 1.1 }); b.box('stone', 2 * O + 0.2, 0.2, 2 * O + 0.2, 0, TOP - 0.08, 0, { ch: 0.03, col: 0.95 });
    // the roof: a slate pyramid with a finial; boards under it inside the belfry
    b.add(new THREE.ConeGeometry((O + 0.45) * Math.SQRT2, 6.0, 4, 1), 'slate', MO.xf(0, TOP + 0.4 + 3.0, 0, 0, PI / 4, 0));
    b.cyl('steel_dark', 0.035, 0.035, 1.5, 0, TOP + 6.9, 0, { seg: 6 }); b.sph('brass', 0.13, 0, TOP + 6.7, 0, { seg: 10, seg2: 8, col: 0.7 });
    b.box('planks_dark', 2 * I, 0.08, 2 * I, 0, ARCH + 0.3, 0, { ch: 0, col: 0.45 }); for (const x of [-1.9, 0, 1.9]) b.box('planks_dark', 0.22, 0.26, 2 * I, x, ARCH + 0.13, 0, { ch: 0.02, col: 0.55 });
    b.col(0, TOP + 2.6, 0, 2 * O, 5.2, 2 * O, 'stone');
    // doors: stone surrounds, the leaves open flat against the wall outside
    for (const s of [-1, 1]) { const z = s * (O + 0.06);
      b.box('stone', 2.7, 0.4, 0.16, 0, 2.6, z, { ch: 0.03, col: 1.22 }); for (const q of [-1, 1]) b.box('stone', 0.3, 2.4, 0.14, q * 1.15, 1.2, z, { ch: 0.03, col: 1.18 });
      b.box('stone', 2.4, 0.14, 0.7, 0, 0.07, s * (O + 0.3), { ch: 0.03 });
      for (const q of [-1, 1]) b.box('planks_dark', 0.98, 2.3, 0.08, q * 1.8, 1.16, s * (O + 0.12), { ch: 0.015, col: 0.75 }); }
    // slits that light the stair
    for (const q of [[-1, 0, 1.8], [-1, -1.6, 7.2], [1, 0, 7.6], [1, 1.4, 4.6], [0, 0, 5.0]]) {
      const a = q[0] < 0 ? -PI / 2 : q[0] > 0 ? PI / 2 : 0, px = q[0] ? q[0] * (O + 0.015) : q[1], pz = q[0] ? q[1] : O + 0.015;
      b.add(new THREE.BoxGeometry(0.2, 0.95, 0.02), 'void', MO.xf(px, q[2], pz, 0, a, 0)); b.add(MO.chamferBox(0.5, 1.25, 0.06, 0.02), 'stone', MO.xf(px, q[2], pz, 0, a, 0).multiply(MO.xf(0, 0, -0.025)), 1.2); }
    // the clock: a face on each side, showing twenty to ten
    const hr = ((21 + 40 / 60) % 12) / 12 * 2 * PI, mn = 40 / 60 * 2 * PI;
    for (let k = 0; k < 4; k++) { b.at(T.x, 0, T.z, k * PI / 2);
      b.cyl('stone', 1.42, 1.42, 0.14, 0, 11, O + 0.05, { seg: 28, rx: PI / 2, col: 1.15 }); b.cyl('plaster', 1.18, 1.18, 0.06, 0, 11, O + 0.13, { seg: 28, rx: PI / 2, col: 1.35 });
      for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI, big = i % 3 === 0; b.box('paint_dark', big ? 0.08 : 0.045, big ? 0.22 : 0.14, 0.02, Math.sin(a) * 0.97, 11 + Math.cos(a) * 0.97, O + 0.17, { ch: 0, rz: -a }); }
      for (const q of [[hr, 0.62, 0.08], [mn, 0.94, 0.055]]) b.box('steel_dark', q[2], q[1], 0.025, Math.sin(q[0]) * q[1] * 0.4, 11 + Math.cos(q[0]) * q[1] * 0.4, O + 0.19, { ch: 0, rz: -q[0] });
      b.cyl('steel_dark', 0.07, 0.07, 0.05, 0, 11, O + 0.2, { seg: 8, rx: PI / 2 }); }
    b.at();
    PR.dry.push({ minX: T.x - O, maxX: T.x + O, minZ: T.z - O, maxZ: T.z + O, maxY: TOP + 6 });
  }
  /* inside the tower: the stair, its rails, the landings, the belfry floor, lamps */
  function stair(b) {
    b.at(T.x, 0, T.z);
    b.box('stone', 2 * I, 0.04, 2 * I, 0, 0.02, 0, { ch: 0, col: 0.62 });      // flagstones (drawn, not walked on)
    // a flight of twelve: from (x0, z0) on its edge by the well, running (dx, dz), the stair band lying outward (ox, oz); its
    // first step's top k0 rises. solid: masonry down to the ground. Rails along the well: a collider over each pair of steps
    // from the lower one's top to 1.2 m above the higher one's, too high to jump.
    function flight(x0, z0, dx, dz, ox, oz, k0, solid) {
      const tp = (j) => (k0 + j) * RISE, w = Math.abs(dx) * TREAD + Math.abs(ox) * 1.2, d = Math.abs(dz) * TREAD + Math.abs(oz) * 1.2;
      for (let j = 0; j < 12; j++) { const t = tp(j), a = (j + 0.5) * TREAD, cx = x0 + dx * a + ox * 0.6, cz = z0 + dz * a + oz * 0.6, h = solid ? t : RISE;
        b.box(solid ? 'stone' : 'planks_dark', w, h, d, cx, t - h / 2, cz, { ch: 0.015, col: solid ? 0.82 : 0.72 }); b.col(cx, t - h / 2, cz, w, h, d, solid ? 'stone' : 'wood');
        b.box('planks_dark', 0.045, 0.9, 0.045, x0 + dx * a + ox * 0.05, t + 0.45, z0 + dz * a + oz * 0.05, { ch: 0, col: 0.55 });
        if (j % 2 === 0) { const a2 = (j + 1) * TREAD, rw = Math.abs(dx) * 2 * TREAD + Math.abs(ox) * 0.1, rd = Math.abs(dz) * 2 * TREAD + Math.abs(oz) * 0.1, y0 = t, y1 = tp(j + 1) + 1.2;
          b.col(x0 + dx * a2 + ox * 0.05, (y0 + y1) / 2, z0 + dz * a2 + oz * 0.05, rw, y1 - y0, rd, 'wood'); } }
      // the handrail along the tops of the balusters, and (timber flights) a string under the steps on the well side
      const p0 = [x0 + dx * TREAD / 2 + ox * 0.05, tp(0) + 0.92, z0 + dz * TREAD / 2 + oz * 0.05], p1 = [x0 + dx * 11.5 * TREAD + ox * 0.05, tp(11) + 0.92, z0 + dz * 11.5 * TREAD + oz * 0.05];
      const L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]), mx = (p0[0] + p1[0]) / 2, my = (p0[1] + p1[1]) / 2, mz = (p0[2] + p1[2]) / 2, rise = p1[1] - p0[1];
      if (dx) b.box('planks', L, 0.07, 0.09, mx, my, mz, { ch: 0.01, rz: Math.atan2(rise, p1[0] - p0[0]), col: 0.6 }); else b.box('planks', 0.09, 0.07, L, mx, my, mz, { ch: 0.01, rx: Math.atan2(-rise, p1[2] - p0[2]), col: 0.6 });
      if (!solid) { const sy = my - 0.92 - 0.5, sx = mx + ox * 0.1, sz = mz + oz * 0.1, L2 = Math.hypot(4, 3);
        if (dx) b.box('planks_dark', L2, 0.32, 0.1, sx, sy, sz, { ch: 0.015, rz: Math.atan2(rise, p1[0] - p0[0]), col: 0.6 }); else b.box('planks_dark', 0.1, 0.32, L2, sx, sy, sz, { ch: 0.015, rx: Math.atan2(-rise, p1[2] - p0[2]), col: 0.6 }); }
    }
    flight(-2, -2, 0, 1, -1, 0, 1, true);       // up the west wall, going south, masonry
    flight(-2, 2, 1, 0, 0, 1, 14, false);       // along the south wall, going east
    flight(2, 2, 0, -1, 1, 0, 27, false);       // up the east wall, going north
    flight(2, -2, -1, 0, 0, -1, 40, false);     // along the north wall, going west, to the belfry floor
    // landings: the south-west one is masonry like the flight below it; the others timber on the corner posts
    slab(b, 'stone', -I, -2, 0, 13 * RISE, 2, I, 'stone', 0.82);
    slab(b, 'planks_dark', 2, I, 26 * RISE - RISE, 26 * RISE, 2, I, 'wood', 0.72); slab(b, 'planks_dark', 2, I, 39 * RISE - RISE, 39 * RISE, -I, -2, 'wood', 0.72);
    // the corner posts of the well, each up to the landing it carries and a rail's height above it
    for (const q of [[2, 2, 26 * RISE], [2, -2, 39 * RISE], [-2, -2, BELL], [-2, 2, 13 * RISE]]) { const y0 = q[0] < 0 && q[1] > 0 ? 13 * RISE : 0, y1 = q[2] + 1.05;
      b.box('planks_dark', 0.16, y1 - y0, 0.16, q[0] * 1.0, (y0 + y1) / 2, q[1] * 1.0, { ch: 0.02, col: 0.6 }); b.col(q[0], (y0 + y1) / 2, q[1], 0.16, y1 - y0, 0.16, 'wood'); }
    // the belfry floor (over the well; open over the last flight), its joists, and the rail along its open edge
    slab(b, 'planks_dark', -I, I, BELL - 0.3, BELL, -2, I, 'wood', 0.66); slab(b, 'planks_dark', -I, -2, BELL - 0.3, BELL, -I, -2, 'wood', 0.66);
    for (let i = 0; i < 5; i++) b.box('planks_dark', 2 * I, 0.24, 0.16, 0, BELL - 0.42, -1.6 + i * 1.15, { ch: 0.02, col: 0.5 });
    b.box('planks', 5.2, 0.08, 0.1, 0.6, BELL + 1.02, -1.97, { ch: 0.01, col: 0.6 }); for (let i = 0; i < 14; i++) b.box('planks_dark', 0.045, 1.0, 0.045, -1.8 + i * 0.37, BELL + 0.5, -1.97, { ch: 0, col: 0.55 });
    b.col(0.6, BELL + 0.4, -1.95, 5.2, 1.4, 0.1, 'wood');
    // the bell frame: two trestles and the beam the bell hangs from (the bell itself is drawn apart so it can swing: see after)
    for (const s of [-1, 1]) { b.box('planks_dark', 0.24, 3.0, 0.24, s * 1.35, BELL + 1.5, 0, { ch: 0.02, col: 0.6 });
      for (const q of [-1, 1]) b.box('planks_dark', 0.16, 2.3, 0.16, s * 1.35, BELL + 0.95, q * 0.5, { ch: 0.02, rx: -q * 0.42, col: 0.55 });
      b.box('planks_dark', 0.26, 0.2, 2.0, s * 1.35, BELL + 0.1, 0, { ch: 0.02, col: 0.55 }); b.col(s * 1.35, BELL + 1.5, 0, 0.26, 3.0, 1.9, 'wood'); }
    b.box('planks_dark', 3.0, 0.3, 0.3, 0, BELL + 3.0, 0, { ch: 0.02, col: 0.6 }); b.col(0, BELL + 1.9, 0, 1.5, 1.1, 1.5, 'metal');
    // lamps: the ground floor and two landings
    for (const q of [[I - 0.08, 2.4, -0.5, -PI / 2], [I - 0.08, 26 * RISE + 2.0, 2.6, -PI / 2], [I - 0.08, 39 * RISE + 2.0, -2.6, -PI / 2], [I - 0.08, 2.6, 2.4, -PI / 2]]) {
      b.box('paint_dark', 0.12, 0.2, 0.12, q[0], q[1] + 0.12, q[2], { ch: 0.01 }); b.sph('glow_warm', 0.06, q[0] - 0.12, q[1], q[2], { seg: 6, seg2: 4 }); b.cyl('paint_dark', 0.12, 0.05, 0.08, q[0] - 0.12, q[1] + 0.08, q[2], { seg: 8 });
      const p = new THREE.Vector3(q[0] - 0.4, q[1] - 0.1, q[2]).applyMatrix4(b.base); PR.lights.push({ x: p.x, y: p.y, z: p.z, c: [1, 0.55, 0.22], i: 2.4, d: 10 }); }
    b.at();
  }
  /* the square's furniture */
  function fountain(b, x, z) {
    b.add(new THREE.CylinderGeometry(2.2, 2.28, 0.62, 8), 'stone', MO.xf(x, 0.31, z, 0, PI / 8, 0), 0.92);
    b.add(new THREE.CylinderGeometry(2.34, 2.34, 0.1, 8), 'stone', MO.xf(x, 0.66, z, 0, PI / 8, 0), 1.15);
    b.add(new THREE.CylinderGeometry(2.0, 2.0, 0.02, 8), 'steel_blue', MO.xf(x, 0.52, z, 0, PI / 8, 0), 0.32);
    b.cyl('stone', 0.26, 0.34, 1.8, x, 1.1, z, { seg: 8 }); b.cyl('stone', 0.78, 0.32, 0.26, x, 2.08, z, { seg: 12, col: 1.1 }); b.cyl('stone', 0.1, 0.18, 0.55, x, 2.45, z, { seg: 8 }); b.sph('stone', 0.16, x, 2.78, z, { seg: 8, seg2: 6 });
    b.col(x, 0.36, z, 4.4, 0.72, 4.4, 'stone'); b.col(x, 1.4, z, 0.7, 1.4, 0.7, 'stone');
  }
  function column(b, x, z) {      // an advertising column: posters under a little dome
    b.cyl('paint_olive', 0.6, 0.62, 0.3, x, 0.15, z, { seg: 16, col: 0.7 }); b.cyl('plaster', 0.55, 0.55, 2.6, x, 1.6, z, { seg: 16, col: 1.1 });
    for (let i = 0; i < 5; i++) b.box(['paint_red', 'paint_blue', 'plaster', 'paint_tan', 'paint_grey'][i], 0.5, 0.7, 0.02, x + Math.sin(i * 1.3) * 0.56, 1.3 + (i % 2) * 0.9, z + Math.cos(i * 1.3) * 0.56, { ch: 0, ry: i * 1.3, col: 0.9 });
    b.cyl('paint_olive', 0.66, 0.66, 0.16, x, 2.98, z, { seg: 16, col: 0.7 }); b.sph('paint_olive', 0.55, x, 3.06, z, { seg: 14, seg2: 6, sy: 0.6, col: 0.7 }); b.sph('brass', 0.07, x, 3.42, z, { seg: 6, seg2: 4 });
    b.col(x, 1.75, z, 1.2, 3.5, 1.2, 'stone');
  }
  function stall(b, x, z, ry, cloth) {      // a market stall: a counter on trestles under a canvas, crates under it
    b.at(x, 0, z, ry);
    b.box('planks', 2.4, 0.07, 1.0, 0, 0.9, 0, { ch: 0.012 }); for (const sx of [-1, 1]) { b.box('planks_dark', 0.08, 0.88, 0.9, sx * 1.05, 0.44, 0, { ch: 0.01 });
      for (const sz of [-1, 1]) b.box('planks_dark', 0.06, 2.2, 0.06, sx * 1.15, 1.1, sz * 0.62 + 0.05, { ch: 0.008 }); }
    b.box(cloth, 2.7, 0.04, 1.75, 0, 2.18, 0.05, { ch: 0.01, rx: -0.2, col: 0.85 }); b.box(cloth, 2.7, 0.24, 0.03, 0, 2.0, 0.9, { ch: 0, col: 0.85 });
    for (let i = 0; i < 4; i++) b.box('planks', 0.42, 0.22, 0.32, -0.8 + i * 0.52, 1.05, 0.05, { ch: 0.02, col: 0.8, ry: (i % 2) * 0.2 });
    PR.crate(b, -0.6, 0, -0.1, 0.1, 0.55); PR.crate(b, 0.5, 0, 0.05, -0.15, 0.5);
    b.col(0, 0.47, 0, 2.4, 0.94, 1.0, 'wood'); b.at();
  }
  function cafeTable(b, x, z) {
    b.cyl('planks', 0.42, 0.42, 0.04, x, 0.74, z, { seg: 12 }); b.cyl('steel_dark', 0.03, 0.03, 0.72, x, 0.37, z, { seg: 6 }); b.cyl('steel_dark', 0.22, 0.24, 0.03, x, 0.015, z, { seg: 10 });
    for (const a of [0.4, 2.6, 4.4]) { const cx = x + Math.sin(a) * 0.62, cz = z + Math.cos(a) * 0.62; b.box('planks_dark', 0.4, 0.04, 0.4, cx, 0.45, cz, { ch: 0.01, ry: a });
      b.box('planks_dark', 0.4, 0.45, 0.04, cx + Math.sin(a) * 0.19, 0.7, cz + Math.cos(a) * 0.19, { ch: 0.01, ry: a }); for (const s of [-1, 1]) b.box('steel_dark', 0.025, 0.45, 0.025, cx + Math.cos(a) * s * 0.17, 0.22, cz - Math.sin(a) * s * 0.17, { ch: 0 }); }
    b.col(x, 0.4, z, 0.9, 0.8, 0.9, 'wood');
  }

  MO.missions.register({
    id: 'clocktower', num: 5, seed: 8521, title: 'The Clocktower', place: 'Normandy, 8 June 1944', stamp: 'Normandy, France. 8 June 1944, 21:40',
    line: 'Marcel has the plans of the coast batteries and has to cross the square. Get up the clock tower and keep him alive with the rifle.',
    mood: 'dusk', edge: 64, guns: [2, 0],
    views: [[7, 1.7, 17, 0, 9, -11.8], [0.2, 14.7, -9.3, -4, 3, 12], [-30, 1.7, -30.5, 0, 4, -27]],
    paint: paint, flow: [0, 0], exitLabel: 'Truck', exitTitle: 'Get to the truck in the orchard lane', exitHold: true, par: [480, 720],
    via: [[-40, -38], [-40, -46], [-36, -30], [36, -30], [-36, -4], [36, -4], [0, -24], [0, -6], [-13, 26], [13, 26], [19, -46], [22, -32]],
    mapNotes: [[0, -11.8, 'Clocktower'], [0, 8, 'Fountain'], [-27, -4, 'Checkpoint'], [26.5, 15.5, 'Café'], [BAKERY.x, BAKERY.z, 'Bakery'], [TRUCK.x, TRUCK.z, 'Truck'], [-40, -70, 'Start']],
    build: (b, L, rnd) => {
      tower(b); stair(b);
      // --- the courtyard behind the tower: a wall to the back street with a gateway, a cart, a well
      PR.wall(b, -6, -26, -2.7, -26, 2.4, 0.5); PR.wall(b, 2.7, -26, 6, -26, 2.4, 0.5);
      for (const gx of [-2.35, 2.35]) { b.box('stone', 0.7, 2.9, 0.7, gx, 1.45, -26, { ch: 0.04, col: 1.1 }); b.box('stone', 0.85, 0.16, 0.85, gx, 2.98, -26, { ch: 0.03 }); b.col(gx, 1.45, -26, 0.7, 2.9, 0.7); }
      for (const s of [-1, 1]) b.box('steel_dark', 1.9, 2.0, 0.05, s * 3.7, 1.05, -26.3, { ch: 0, col: 0.6 });      // the gates, open flat against the wall
      PR.cart(b, -4.2, -21.5, 1.45); PR.well(b, 4.0, -21.0); PR.lamp(b, 5.5, -24.5, -PI / 2, 3.4); PR.barrel(b, -5.3, -17.8); PR.barrel(b, -4.6, -17.6, 'paint_red');
      // --- the houses. North of the main street (backs to the courtyard), the row behind them facing the back street
      row(b, rnd, -56, -38, -8, 'x', 1); row(b, rnd, -34, -3.8, -8, 'x', 1); row(b, rnd, 3.8, 34, -8, 'x', 1); row(b, rnd, 38, 56, -8, 'x', 1);
      row(b, rnd, -56, -38, -26, 'x', -1); row(b, rnd, -34, -6, -26, 'x', -1); row(b, rnd, 6, 34, -26, 'x', -1); row(b, rnd, 38, 56, -26, 'x', -1);
      // the far side of the back street, with the passage from the gardens and the bakery
      row(b, rnd, -56, -42, -34, 'x', 1); row(b, rnd, -38, 16, -34, 'x', 1); row(b, rnd, 28, 56, -34, 'x', 1);
      PR.farmhouse(b, BAKERY.x, BAKERY.z, 0, 12, 9, { mat: 'plaster', shutter: 'paint_blue', open: [['f', 0, 2, true], ['f', 4, 1.3], ['f', -4, 1.3], ['b', -3, 2, true], ['b', 2.5, 1.2]], part: [-1.5, 0.5, 2], lamps: [[-3.8, 0.5], [2.6, 0.5]], lit: [0, 2] });
      // the bakery inside: the counter, the oven, sacks of flour, and a box of ammunition left by the Resistance
      b.box('planks', 0.7, 1.0, 4.0, 25.4, 0.5, -38, { ch: 0.02, col: 0.8 }); b.box('planks', 0.8, 0.05, 4.1, 25.4, 1.02, -38, { ch: 0.01, col: 1.1 }); b.col(25.4, 0.5, -38, 0.7, 1.0, 4.0, 'wood');
      b.box('stone', 2.6, 1.9, 1.6, 26.6, 0.95, -41.9, { ch: 0.05, col: 0.75 }); b.box('void', 0.8, 0.5, 0.05, 26.6, 0.95, -41.08, { ch: 0 }); b.col(26.6, 0.95, -41.9, 2.6, 1.9, 1.6);
      for (let i = 0; i < 4; i++) b.blob('burlap', 0.32, 16.8 + (i % 2) * 0.62, 0.3, -42.2 + Math.floor(i / 2) * 0.66, { i: i, sy: 0.85, col: 1.1 });
      PR.crate(b, SUP.x, 0, SUP.z, 0.1, 0.9, 'paint_olive'); PR.crate(b, SUP.x + 0.8, 0, SUP.z + 0.1, -0.2, 0.8, 'paint_olive');
      // --- the main street, west and east of the square, and the square's sides
      row(b, rnd, -56, -22, 0, 'x', -1); row(b, rnd, 22, 56, 0, 'x', -1);
      row(b, rnd, 9, 22, -22, 'z', 1);
      PR.house(b, 26.5, 15.5, -PI / 2, 13, 9, { h: 6.1, mat: 'plaster', shutter: 'paint_red', lit: [0, 1, 4], ends: 'lr', chimneys: 2, door: 2 });      // the café
      b.box('canvas', 1.9, 0.05, 10.5, 21.15, 3.0, 15.5, { ch: 0.01, rz: 0.24, col: [1.05, 0.55, 0.45] }); b.box('canvas', 0.03, 0.3, 10.5, 20.22, 2.66, 15.5, { ch: 0, col: [1.05, 0.55, 0.45] });
      for (const t of [[20.8, 11.2], [20.8, 13.9], [18.4, 12.6], [18.4, 15.6], [20.8, 19.6]]) cafeTable(b, t[0], t[1]);
      row(b, rnd, -31, -16, 22, 'x', -1); row(b, rnd, -10, 10, 22, 'x', -1); row(b, rnd, 16, 31, 22, 'x', -1);
      // the two streets south, and the houses that close their ends and the main street's
      row(b, rnd, 31, 66, -16, 'z', 1); row(b, rnd, 31, 66, -10, 'z', -1, { d: 10 }); row(b, rnd, 31, 66, 10, 'z', 1, { d: 10 }); row(b, rnd, 31, 66, 16, 'z', -1);
      row(b, rnd, -17, -9, 66, 'x', -1, { lit: 0 }); row(b, rnd, 9, 17, 66, 'x', -1, { lit: 0 });
      for (const s of [-1, 1]) { row(b, rnd, -9, 1, s * 56, 'z', -s, { lit: 0 }); row(b, rnd, -35, -25, s * 56, 'z', -s, { lit: 0 }); }
      // --- the square
      fountain(b, 0, 8); column(b, -10.5, 3.5);
      stall(b, -17.5, 13.5, PI / 2, 'canvas'); stall(b, -17.5, 17.5, PI / 2, 'canvas_dark'); stall(b, -13, 18.5, 0, 'canvas');
      for (const t of [[-6.5, 19.5], [4.5, 19.5], [-19.5, 6.5]]) PR.tree(b, t[0], t[1], 1.1, false, 'oak');
      for (const p of [[-21.5, 9.5, PI / 2], [20.5, 0.5, -PI / 4], [-20.5, 21.5, 3 * PI / 4], [20.5, 21.5, -3 * PI / 4], [-40.5, -7.5, 0], [30.5, -7.5, 0], [-12.5, -7.5, 0]]) PR.lamp(b, p[0], p[1], p[2], 3.8);
      // the checkpoint on the main street west: sandbags either side of the way through, a barrier pole
      PR.sandbags(b, -28, -7.6, -28, -5.2, 3); PR.sandbags(b, -28, -1.8, -28, -0.4, 3);
      b.box('steel_dark', 0.12, 1.0, 0.12, -27.5, 0.5, -5.5, { ch: 0.01 }); b.box('paint_red', 0.08, 0.08, 3.0, -27.5, 2.17, -4.57, { ch: 0, rx: -0.9 }); b.col(-27.5, 0.5, -5.5, 0.12, 1.0, 0.12, 'metal');
      PR.signpost(b, -29.5, -0.6, 0.4); PR.truck(b, 31, -1.8, -PI / 2, 'paint_grey');
      PR.barrel(b, 40, -7.2); PR.crates(b, -45, -1.2, 0.2, 3); PR.cart(b, 12, -1.5, PI / 2 + 0.1);
      // --- the back street: cover along it
      PR.cart(b, -30, -32.4, PI / 2 - 0.1); PR.barrel(b, -19, -33.2); PR.barrel(b, -18.3, -33.4, 'paint_red'); PR.crates(b, -11, -33, 0.1, 3); PR.crates(b, 9, -27.3, -0.1, 3); PR.barrel(b, 14.5, -33.2);
      PR.cart(b, 28, -27.6, PI / 2 + 0.05); PR.crates(b, 42, -33, 0.3, 3); PR.lamp(b, -24.5, -33.5, PI, 3.6); PR.lamp(b, 16.5, -26.5, 0, 3.6);
      PR.mgNest(b, 37.2, -29.6, -PI / 2);      // where their gun comes up when the town is awake
      // --- the gardens behind the town: walls, the passage, orchards, the lane and the truck
      PR.wall(b, -42, -43, -42, -50, 1.4); PR.wall(b, -38, -43, -38, -50, 1.4); PR.wall(b, 16, -43, 16, -50, 1.4); PR.wall(b, 28, -43, 28, -50, 1.4);
      for (const x of [-24, 0, 42]) PR.wall(b, x, -43, x, -50, 1.3);
      PR.wall(b, -55, -50, -42, -50, 1.3); PR.wall(b, -38, -50, 17, -50, 1.3); PR.wall(b, 21, -50, 55, -50, 1.3);
      for (let x = -52; x <= 52; x += 8.5) for (const z of [-56.5, -72.5]) { if (Math.abs(x + 40) < 7 && z < -60) continue; if (Math.abs(x - 46) < 6 && z < -60) continue; if (Math.abs(x + 40) < 3 || Math.abs(x - 19) < 4) continue;
        PR.tree(b, x + (rnd() - 0.5) * 2, z + (rnd() - 0.5) * 2, 0.7 + rnd() * 0.25, false, 'apple'); }
      for (const p of [[-12, -57], [30, -56]]) PR.haystack(b, p[0], p[1], 2);
      PR.hedge(b, -55, -67, -46, -67, 1.6, 1.2); PR.hedge(b, -34, -67, 40, -67, 1.6, 1.2);
      PR.truck(b, TRUCK.x, TRUCK.z, PI / 2, 'paint_olive', { open: true });
      b.box('stone', 0.6, 0.5, 0.6, TRUCK.x - 4.4, 0.25, TRUCK.z + 1.6, { ch: 0.06 }); b.sph('glow_blue', 0.05, TRUCK.x - 4.4, 0.6, TRUCK.z + 1.6, { seg: 6, seg2: 4 });
      PR.lights.push({ x: TRUCK.x - 4.4, y: 0.9, z: TRUCK.z + 1.4, c: [0.25, 0.5, 1], i: 2.0, d: 9 });
      // --- telegraph poles along the lane
      let prev = null; for (let x = -50; x <= 54; x += 15.5) { PR.pole(b, x, -64.5, PI / 2); if (prev !== null) for (const s of [-0.75, 0.75]) PR.wire(b, prev, 7.66, -64.5 + s, x, 7.66, -64.5 + s, 0.9); prev = x; }

      L.exit = { x: TRUCK.x - 3.9, z: TRUCK.z };
      L.targets = [];
      L.spawn = { x: -40, z: -70, yaw: PI };
      L.posts = [
        // the back street and the courtyard gate
        { k: 'r', x: -24, z: -30, path: [[-24, -30], [8, -30]] }, { k: 'r', x: -3.2, z: -27.6, face: PI + 0.35 }, { k: 's', x: 3.4, z: -27.8, face: PI - 0.5 },
        { k: 'r', x: 3.5, z: -20.5, path: [[3.5, -20.5], [-1.5, -19.5]] },
        // the tower: one inside by the south door, the lookout up in the belfry
        { k: 'r', x: 1.5, z: -9.7, face: 0.2 }, { k: 'r', x: 0.4, z: -9.6, face: 0, perch: BELL },
        // the main street and the square: the checkpoint, the café, the truck
        { k: 'r', x: -26.6, z: -6.6, face: -PI / 2 }, { k: 'r', x: -27, z: -1.6, face: -PI / 2 + 0.4 },
        { k: 's', x: 19.6, z: 16.6, face: -PI / 2 }, { k: 'r', x: 35.6, z: -1.6, face: -PI / 2 },
        { k: 'r', x: 12, z: -4.5, path: [[12, -4.5], [44, -4.5]] }
      ];
      L.gates = [{ x: -52, z: -4 }, { x: 52, z: -4 }, { x: -13, z: 62 }, { x: 13, z: 62 }, { x: -52, z: -30 }, { x: 52, z: -30 }];
    },
    after: (L, S) => {
      // the bell, drawn apart so the shelling can swing it: hung from its beam
      const fb = new MO.Builder();
      fb.add(MO.lathe([[0.74, 0], [0.71, 0.07], [0.6, 0.2], [0.5, 0.5], [0.47, 0.78], [0.41, 0.94], [0.2, 1.01], [0, 1.02]], 24), 'brass', MO.xf(0, -1.55, 0), 0.55);
      fb.add(new THREE.CircleGeometry(0.7, 20), 'void', MO.xf(0, -1.54, 0, PI / 2, 0, 0)); fb.box('steel_dark', 0.2, 0.55, 0.12, 0, -0.3, 0, { ch: 0.02 }); fb.box('planks_dark', 0.5, 0.3, 0.5, 0, -0.1, 0, { ch: 0.02, col: 0.6 });
      L.bell = new THREE.Group(); fb.build(L.bell, { dynamic: false }); L.bell.position.set(T.x, BELL + 2.85, T.z); S.add(L.bell);
      const n = { x: 37.2, z: -29.6, face: -PI / 2 }, g = PR.mgGun(); g.position.set(n.x + Math.sin(n.face) * 0.85, 0.77, n.z + Math.cos(n.face) * 0.85); g.rotation.y = n.face; S.add(g); L.mg = { g: g, s: null, x: n.x, z: n.z };
    },
    objective: () => ({ title: 'Get into the clock tower' }),
    exitWhen: (M) => M.state_().phase === 'escape',
    intro: (M) => { M.say(WHO, 'Marcel crosses the square at twenty to ten. Every way over it is watched.', 5); },
    onBegin: (M, st) => { st.phase = st.phase || 'in'; },
    update: () => {},
    cpLine: 'You go back to the last place you were safe.', startLine: 'You go back in from the gardens.',
    doneLine: 'The plans were on a boat before midnight.'
  });
})();
