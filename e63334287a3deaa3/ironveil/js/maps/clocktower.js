/* WWII: Frontline, mission 4: The Clocktower. The evening after the rail yard, 8 June 1944, a market town inland. Marcel,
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
   13 m. The belfry has an arch in each wall, with a thin sill 0.85 m above the floor: lie down to hide, stand to shoot. The bell hangs in the middle.
   Coordinates: x east, z south, metres. */
(function () {
  'use strict';
  const MO = window.MO, PR = MO.props, PI = Math.PI;
  const WHO = 'Cpl. Dunning', DRV = 'Lucien';
  const T = { x: 0, z: -11.8 }, RISE = 0.25, TREAD = 4 / 12, BELL = 13, SILL = 13.85, ARCH = 16.6, TOP = 17.6, O = 3.8, I = 3.2;
  const TRUCK = { x: 46, z: -62 }, BAKERY = { x: 22, z: -38.5 }, SUP = { x: 23.4, z: -41.7 },
    STAIR = { x: -1.8, z: -14.4 },      // where the stairs leave the belfry floor
    BOX = { x: 2.7, z: -9.1 };      // the ammunition box in the belfry's corner, behind where you stand to shoot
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
    // Across each arch only a thin parapet at the outer face, so you can step into the arch and see down into the square
    // (a sill as thick as the wall would hide everything nearer than 30 m). It stands 0.85 m: kneeling leaves only your eyes
    // over it, lying down hides you.
    for (const s of [-1, 1]) {
      const zz = s < 0 ? [-O, -I] : [I, O], xx = zz, pp = s < 0 ? [-O, -O + 0.16] : [O - 0.16, O];
      slab(b, 'stone', -O, -1, 0, BELL, zz[0], zz[1]); slab(b, 'stone', 1, O, 0, BELL, zz[0], zz[1]); slab(b, 'stone', -1, 1, 2.4, BELL, zz[0], zz[1]);
      slab(b, 'stone', -O, -1.5, BELL, ARCH, zz[0], zz[1]); slab(b, 'stone', 1.5, O, BELL, ARCH, zz[0], zz[1]); slab(b, 'stone', -1.5, 1.5, BELL, SILL - 0.1, pp[0], pp[1]); slab(b, 'stone', -O, O, ARCH, TOP, zz[0], zz[1]);
      slab(b, 'stone', xx[0], xx[1], 0, BELL, -I, I); slab(b, 'stone', xx[0], xx[1], BELL, ARCH, -I, -1.5); slab(b, 'stone', xx[0], xx[1], BELL, ARCH, 1.5, I); slab(b, 'stone', pp[0], pp[1], BELL, SILL - 0.1, -1.5, 1.5); slab(b, 'stone', xx[0], xx[1], ARCH, TOP, -I, I);
    }
    // each arch: a round head (the corners above the spring line are wall), a sill stone, a surround
    const head = [[-1.5, ARCH - 1.5], [-1.5, ARCH], [1.5, ARCH], [1.5, ARCH - 1.5]]; for (let i = 1; i < 12; i++) { const a = i / 12 * PI; head.push([Math.cos(a) * 1.5, ARCH - 1.5 + Math.sin(a) * 1.15]); }
    const hg = MO.extrude(head, 0.6);
    for (let k = 0; k < 4; k++) { const a = k * PI / 2, sx = Math.sin(a), cz = Math.cos(a), m = MO.xf(sx * 3.5, 0, cz * 3.5, 0, a, 0);
      b.add(hg, 'stone', m); b.add(MO.chamferBox(3.2, 0.1, 0.24, 0.03), 'stone', MO.xf(sx * (O - 0.07), SILL - 0.05, cz * (O - 0.07), 0, a, 0), 1.2); b.col(sx * (O - 0.08), SILL - 0.05, cz * (O - 0.08), sx ? 0.16 : 3.0, 0.1, sx ? 3.0 : 0.16, 'stone');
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
    PR.crate(b, BOX.x - T.x, BELL, BOX.z - T.z, 0.12, 0.62, 'paint_olive'); b.box('canvas', 0.4, 0.05, 0.2, BOX.x - T.x, BELL + 0.4, BOX.z - T.z, { ch: 0.02, ry: 0.4 });      // (with a bandolier and loose clips on its lid)
    for (let i = 0; i < 5; i++) b.box('brass', 0.07, 0.03, 0.075, BOX.x - T.x - 0.16 + i * 0.08, BELL + 0.44, BOX.z - T.z + 0.05 - i * 0.03, { ch: 0.006, ry: 0.4 + (i % 2) * 0.5 });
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

  /* ---- Marcel: a figure on the soldiers' rig (EN.actor 'c': long coat, beret, satchel, no weapon) that this script walks
     along ROUTE. Soldiers sent after him (focus: CR) shoot at him and call CR.hit. While any of them is near, he runs to
     the nearest place none of them can see and keeps his head down there; he moves on when they are dead, or when none
     of them has seen him for a long while (so a soldier stuck somewhere out of your sight cannot stop the mission). */
  const TC = (MO.TUNE = MO.TUNE || {}).courier = { hp: 100, dmg: { r: 6.5, s: 3.2, mg: 4 }, regenWait: 7, regen: 3, walk: 1.7, hurry: 2.6, run: 4.2, near: 48, brave: 22 };      // health; what one hit of each weapon takes; seconds unhurt before it comes back, and how much a second; walking, hurrying and running speeds (m/s); how near a hunter keeps him in cover (m); seconds unseen before he moves on anyway
  const ROUTE = [[-52, -2.4], [-31, -2.8], [-20, 1.5], [-10, 8], [0, 14.5], [9, 17], [13, 24], [14.6, 31], [14.6, 40], [13, 63]];
  const PAPERS = 1, MIDWAY = 4, THROUGH = 7;      // where he shows his papers; a checkpoint; out of the square (and out of your sight soon after)
  /* who comes for him, by the point he has just reached: post soldiers from L.posts with that wave number, and men who
     come running from further off ([kind, x, z]). Every way they come in crosses ground the belfry can see: the main
     street right under the tower cannot be seen from up there, nor the far ends of the two streets south. */
  const WAVES = {
    2: { n: 1, run: [['r', -52, -3.4]], line: 'They have made him! The two at the checkpoint, and one more from the end of the street!' },
    3: { n: 2, run: [['r', -13, 46], ['r', -11.6, 49]], line: 'More coming up the south-west street, and the sergeant from the café!' },
    4: { n: 3, run: [['r', 52, -2.6], ['r', 54, -1.4], ['s', 55, -3.2]], line: 'From the east end of the main street! Keep them off him!' },
    6: { n: 4, run: [['r', -13, 44], ['s', -11.4, 47]], line: 'Two more up the south-west street, behind him! Clear them!' }
  };
  /* the belfry's arches, where you stand to shoot: Marcel only hides where you can still see him */
  const EYES = [[0.2, BELL + 1.66, -8.5], [-3.3, BELL + 1.66, -11.8], [3.3, BELL + 1.66, -11.8]];
  const CR = { s: null, live: false, gone: false, hp: 100, x: 0, y: 0, z: 0, ay: 1.3, i: 0, way: null, wi: 0, wayI: -1, cov: null, reT: 0, hurtT: 99, stopT: 0, deadT: 0, quiet: 0, lowSaid: 0, failed: false };
  CR.hit = (by, w) => { if (!CR.live) return; CR.hp -= (TC.dmg[w] || 8) * (MO.hurtK || 1); CR.hurtT = 0; CR.by = by; if (CR.hp <= 0) down(by); };
  CR.shotAt = (by) => { if (CR.live) CR.by = by; };
  CR.from = (e) => EYES.some((q) => MO.phys.los(q[0], q[1], q[2], e.x, e.y + 1.35, e.z) || MO.phys.los(q[0], q[1], q[2], e.x, e.y + 1.62, e.z));      // they only shoot at him from where you could see them from the belfry
  function down(by) {       // the fall, from where the shot came: the same ragdoll the soldiers use
    const s = CR.s, dx = CR.x - by.x, dz = CR.z - by.z, l = Math.hypot(dx, dz) || 1, F = MO.TUNE.enemy.fall;
    CR.live = false; CR.hp = 0; CR.deadT = 0; s.alive = false; s.state = 'dead'; s.deadT = 0;
    s.kill = { x: CR.x - dx / l * 0.2, y: CR.y + 1.15, z: CR.z - dz / l * 0.2, dx: dx / l, dy: 0, dz: dz / l, f: F.base + 12 * F.perDmg, kind: 'shot', head: false, vx: 0, vz: 0 };
    MO.hud.escort(MO.T('Marcel'), 0); MO.mission.say(WHO, 'Marcel is down!', 3);
  }
  function spawnCourier(i) {
    const r = ROUTE[i]; CR.s = MO.enemies.actor('c', r[0], r[1], true); CR.s.h = PI / 2;
    Object.assign(CR, { live: true, gone: false, hp: TC.hp, i: i, way: null, wi: 0, wayI: -1, cov: null, reT: 0, hurtT: 99, stopT: 0, deadT: 0, quiet: 0, lowSaid: 0, failed: false, by: null, papers: i > PAPERS });
    CR.x = CR.s.x; CR.y = CR.s.y; CR.z = CR.s.z;
  }
  /* the best place to hide from the hunters near him: a ring of spots round him that the path grid can reach, out of
     sight of every hunter at a kneeling man's head and a little above it, and in sight of the belfry; nearer is better,
     and so is the way he is going and being further from them */
  function cover() {
    const s = CR.s, R = ROUTE[CR.i], hs = MO.enemies.list.filter((e) => e.alive && e.focus === CR && Math.hypot(e.x - s.x, e.z - s.z) < TC.near + 12);
    let best = null, bs = 1e9;
    for (const r of [1.6, 3, 4.6, 6.6, 9]) for (let k = 0; k < 16; k++) {
      const a = (k + r) / 16 * PI * 2, x = s.x + Math.sin(a) * r, z = s.z + Math.cos(a) * r; if (!MO.phys.walkable(x, z)) continue;
      const y = MO.phys.floor(x, 0, z, 0.2); let ok = true, dn = 99;
      for (const e of hs) { const ey = e.y + 1.5; if (MO.phys.los(e.x, ey, e.z, x, y + 0.8, z) || MO.phys.los(e.x, ey, e.z, x, y + 1.2, z)) { ok = false; break; } dn = Math.min(dn, Math.hypot(e.x - x, e.z - z)); }
      if (!ok || !EYES.some((q) => MO.phys.los(q[0], q[1], q[2], x, y + 1.0, z))) continue; const sc = r * 1.2 + Math.hypot(R[0] - x, R[1] - z) * 0.35 - Math.min(dn, 14) * 0.4;
      if (sc < bs) { bs = sc; best = { x: x, z: z }; } }
    return best;
  }
  const way = (s, x, z) => { const p = MO.phys.path(s.x, s.z, x, z); return p && p.length ? p : [{ x: x, z: z }]; };      // (an empty path: already in the same cell)
  function follow(s) { const w = CR.way[Math.min(CR.wi, CR.way.length - 1)]; if (Math.hypot(w.x - s.x, w.z - s.z) < 0.45 && CR.wi < CR.way.length - 1) CR.wi++; return w; }
  function courier(M, dt, st) {
    const s = CR.s, EN = MO.enemies;
    if (!CR.live) { s.deadT += dt; s.pose(dt, 0, 0); CR.deadT += dt; if (CR.deadT > 2.4 && !CR.failed) { CR.failed = true; M.fail('Marcel is down. The plans are lost.'); } return; }
    if (CR.gone) return;
    CR.hurtT += dt; if (CR.hurtT > TC.regenWait) CR.hp = Math.min(TC.hp, CR.hp + TC.regen * dt);
    if (st.phase === 'watch' && !st.through) MO.hud.escort(MO.T('Marcel'), CR.hp / TC.hp);
    if (CR.hp < 40 && !CR.lowSaid && st.phase === 'watch') { CR.lowSaid = 1; M.say(WHO, 'He is hit! Keep them off him!', 3); }
    let near = null, nd = TC.near, seen = null;
    for (const e of EN.list) if (e.alive && e.focus === CR) { const d = Math.hypot(e.x - s.x, e.z - s.z); if (d < nd) { nd = d; near = e; } if (e.fLos) seen = e; }
    CR.quiet = seen || !near ? 0 : CR.quiet + dt;      // (time with hunters near and none of them seeing him)
    let tx = s.x, tz = s.z, sp = 0, face = s.h, kneel = false;
    if (near && CR.quiet < TC.brave) {      // --- they are close: into cover, and down
      CR.reT -= dt;
      if (!CR.cov || (seen && CR.reT <= 0)) { CR.reT = 1.5; const c = cover(); CR.cov = c || { x: s.x, z: s.z }; CR.way = c ? way(s, c.x, c.z) : null; CR.wi = 0; CR.wayI = -1; }
      if (CR.way && Math.hypot(CR.cov.x - s.x, CR.cov.z - s.z) > 0.45) { const w = follow(s); tx = w.x; tz = w.z; sp = TC.run; face = Math.atan2(tx - s.x, tz - s.z); }
      else { kneel = true; const e = seen || near; face = Math.atan2(e.x - s.x, e.z - s.z); }
    } else {      // --- on his way
      if (CR.cov) { CR.cov = null; CR.wayI = -1; }
      const R = ROUTE[CR.i];
      if (CR.stopT > 0) { CR.stopT -= dt; face = PI / 2; }
      else {
        if (CR.wayI !== CR.i) { CR.way = way(s, R[0], R[1]); CR.wi = 0; CR.wayI = CR.i; }
        const w = follow(s); tx = w.x; tz = w.z; sp = st.hot ? TC.hurry : TC.walk; face = Math.atan2(tx - s.x, tz - s.z);
        if (Math.hypot(R[0] - s.x, R[1] - s.z) < 0.8) arrive(M, st);
      }
    }
    EN.drive(s, dt, tx, tz, sp, face, false, kneel, 0);
    CR.x = s.x; CR.y = s.y; CR.z = s.z; CR.ay = s.y + 1.3 - 0.5 * s.crouch;
  }
  function arrive(M, st) {
    const i = CR.i, EN = MO.enemies, w = WAVES[i];
    if (i === PAPERS && !CR.papers) { CR.papers = true; CR.stopT = 4; M.say(WHO, 'The checkpoint. If his papers hold, he walks straight through.', 4); }
    if (i === MIDWAY && (st.crI || 0) < MIDWAY && !EN.list.some((e) => e.alive && e.focus === CR)) { st.crI = i; M.checkpoint({ x: 0.2, y: BELL, z: -9.3, yaw: PI }); }
    if (w && (st.wave || 0) < w.n) {      // they go for him
      st.wave = w.n; st.hot = true; st.crI = Math.max(st.crI || 0, i);
      for (const p of MO.level.posts) if (p.wave === w.n) for (const e of EN.list) if (e.alive && e.state !== 'combat' && e.post.x === p.x && e.post.z === p.z) { e.focus = CR; e.think = Math.random() * 0.4; }
      for (const q of w.run) { const e = EN.spawn(q[0], q[1], q[2], { focus: CR, face: Math.atan2(CR.x - q[1], CR.z - q[2]) }); e.think = 0.2 + Math.random() * 0.6; }
      M.say(WHO, w.line, 4.5); CR.lowSaid = 0;
    }
    if (i === THROUGH) {      // out of the square: the plans are away, and whoever is left comes for you
      st.through = true; st.shellIn = 5; MO.hud.escort('');
      for (const e of EN.list) if (e.alive && e.focus === CR) { e.focus = null; e.alert(MO.player.pos.x, MO.player.pos.z, true); }
      M.say(WHO, 'He is out of the square. The plans are away.', 4); MO.audio.play('objective', { vol: 0.7 });
    }
    if (i === ROUTE.length - 1) { CR.gone = true; CR.s.group.visible = false; return; }
    CR.i = i + 1;
  }
  /* ---- the mortar bombs: a falling whistle, then the burst. The two on the tower are scripted. */
  let shells = [], bellT = -1, bellA = 0.3, smokeT = 0, godByMe = false;      // not part of the saved state
  function incoming(x, y, z, kind) { shells.push({ x: x, y: y, z: z, t: 1.1, kind: kind || '' }); MO.audio.play('incoming', { x: x, y: y + 22, z: z, vol: 0.9 }); }
  function burst(M, q) {
    const P = MO.player, A = MO.audio, L = MO.level;
    MO.fx.explosion(q.x, q.y, q.z, q.kind ? 1.25 : 0.9); A.play('explosion', { x: q.x, y: q.y + 1, z: q.z, vol: 1 });
    if (q.kind) { bellT = 0; bellA = q.kind === 'roof' ? 0.32 : 0.5; A.play('bell', { x: T.x, y: BELL + 2, z: T.z, vol: 1, pitch: q.kind === 'roof' ? 1 : 0.97 }); MO.fx.jolt(0.6); }
    if (q.kind === 'roof') { if (P.pos.y > BELL - 1) P.damage(40, q.x, q.z, 'mortar'); }      // the roof: anyone still in the belfry is knocked about
    else if (q.kind === 'direct') { if (P.pos.y > 9) M.fail('The belfry took a direct hit.'); }
    else { const d = Math.hypot(q.x - P.pos.x, q.y - P.pos.y, q.z - P.pos.z); if (d < 6.5 && MO.phys.los(q.x, q.y + 0.5, q.z, P.pos.x, P.pos.y + 1, P.pos.z)) P.damage(50 * (1 - d / 6.5), q.x, q.z, 'mortar'); }
    void L;
  }
  /* the belfry is not out of reach: whoever is after you comes up the stairs, one man at a time (25 December 2026: until then they ran round the
     foot of the tower for as long as you stayed up there). He is called out as he steps onto the first flight, seven to twelve seconds before he fires on
     you, and nobody is sent while Marcel is under fire or badly hurt: it fills the gaps between those after him, and never makes you choose.
     Leave the belfry and he turns round. enemy.js's `climb` walks him where the path grid has nothing, as at The Battery. WAY: the foot, the three
     landings, the belfry floor, then round the bell till he sees you */
  const WAY = [[-2.6, -14.4, 0], [-2.6, -9.2, 3.25], [2.6, -9.2, 6.5], [2.6, -14.4, 9.75], [-2.6, -14.4, BELL], [-2.5, -12.4, BELL], [-2.5, -9.4, BELL], [2.3, -9.4, BELL], [2.4, -13.0, BELL]], UPT = { first: 4, next: 9, pace: 0.62, from: 45, hp: 55 };
  function comeUp(M, st, dt) {
    const P = MO.player, EN = MO.enemies, up = st.phase === 'watch' && P.alive && P.pos.y > BELL - 1, to = (q, l) => { q.path = l.map((a) => ({ x: a[0], z: a[1] })); q.pi = 0; }; let on = false;
    for (const q of EN.list) { if (!q.alive || !q.climb) continue; on = true;
      if (up && !q.told && q.y > 0.4) { q.told = true; if (!st.stair) { st.stair = true; M.say(WHO, 'They are coming up the stair!', 3); } else MO.hud.msg(MO.T('One on the stair')); }
      if (up) { q.state = 'combat'; q.seen.x = P.pos.x; q.seen.z = P.pos.z; q.seen.t = MO.time; }      // (he knows where you are)
      if (up !== q.up) { q.up = up; q.path = null; }
      if (up && q.los && q.y > BELL - 0.2) { q.path = null; continue; }      // he has you: he stands and fights
      if (q.path) continue; const flat = q.y > BELL - 0.2; let k = 0;      // the rest of the way, round the bell till he sees you, or back down. k: the last of WAY he has passed
      if (flat) { let bd = 1e9; for (let i = 4; i < WAY.length; i++) { const d = Math.hypot(q.x - WAY[i][0], q.z - WAY[i][1]); if (d < bd) { bd = d; k = i; } } } else for (let i = 1; i < 4; i++) if (q.y > WAY[i][2] - 0.2) k = i;
      if (up && q.y < 0.2) { const w = MO.phys.path(q.x, q.z, WAY[0][0], WAY[0][1]); if (w) { to(q, WAY); q.path = w.concat(q.path); } else { q.climb = false; q.perch = undefined; q.quick = 1; } }
      else if (up) to(q, k < WAY.length - 1 ? WAY.slice(k + 1) : WAY.slice(5, 8).reverse());
      else if (q.y > 0.2) to(q, WAY.slice(0, k + 1).reverse()); else { q.climb = false; q.perch = undefined; q.quick = 1; q.told = false; } }
    if (on) { st.upT = UPT.next / (MO.diffK || 1); return; }
    if (!up) return;
    st.upT = (st.upT === undefined ? UPT.first : st.upT) - dt; if (st.upT > 0 || CR.hp < UPT.hp || EN.list.some((e) => e.alive && e.focus === CR && e.fLos)) return; st.upT = 1;
    const off = (q) => Math.hypot(q.x - WAY[0][0], q.z - WAY[0][1]), q = EN.list.filter((q) => q.alive && (q.state === 'combat' || q.state === 'alert') && !q.mg && !q.actor && !(q.focus && q.focus.live) && q.perch === undefined && !(q.downT >= 0) && q.y < 0.5 && off(q) < UPT.from).sort((a, c) => off(a) - off(c))[0];
    const way = q && MO.phys.path(q.x, q.z, WAY[0][0], WAY[0][1]); if (!way) return;
    q.climb = true; q.up = true; q.perch = BELL; q.nade = 0; q.cover = null; q.quick = UPT.pace; q.path = way.concat(WAY.map((a) => ({ x: a[0], z: a[1] }))); q.pi = 0;
  }
  /* ---- the phases */
  function watch(M, st) {
    st.phase = 'watch'; st.wave = 0; st.crI = 0; st.hot = false;
    M.checkpoint({ x: 0.2, y: BELL, z: -9.3, yaw: PI }); spawnCourier(0); M.objective();
    M.say(WHO, 'That is Marcel at the west end of the main street. Long coat, satchel. Anyone who goes for him, you put down.', 5.5);
  }
  function wakeTown() {      // when the shells come, the town is awake: they wait for you below, and their gun covers the back street
    const EN = MO.enemies, L = MO.level;
    EN.spawn('r', -3.6, -20.4, { face: PI }); EN.spawn('s', 4.2, -18.6, { face: PI + 0.4 });
    L.mg.s = EN.spawn('r', L.mg.x, L.mg.z, { face: -PI / 2, mg: true });
    EN.spawn('r', 26.6, -31.2, { face: -PI / 2 }); EN.spawn('s', 14, -30.5, { path: [[14, -30.5], [-8, -30.5]] }); EN.spawn('r', -12.2, -31.4, { face: PI / 2 });
    EN.spawn('r', 36, -57.6, { face: -PI / 2 }); EN.spawn('s', 25.5, -60.5, { path: [[25.5, -60.5], [44, -60.5]] });
  }
  function shelled(M, st) {
    st.phase = 'shelled'; st.shT = 0; st.nextSh = 0.4; st.roof = st.direct = false; wakeTown();
    M.checkpoint({ x: 0.2, y: BELL, z: -9.3, yaw: PI }); M.objective(); MO.hud.escort(''); MO.hud.wave(MO.T('Mortars!'));
    M.say(WHO, 'Mortars! They know where the shots came from. Get down those stairs, now!', 4);
  }
  function escapeSet() {
    ['Hale', 'Marsh'].forEach((n, i) => MO.squad.add(n, -3 + i * 1.5, -29.6, true));
    MO.enemies.wave(2, 1, [MO.level.gates[4], MO.level.gates[5]]);
  }
  function escape(M, st) {
    st.phase = 'escape'; MO.hud.clock(''); M.checkpoint({ x: 0, z: -14.4, yaw: 0 }); escapeSet(); M.openExit();
    M.say(WHO, 'Out the north door. Hale and Marsh are in the back street. Through the bakery, out the back, and the truck is in the orchard lane.', 6);
  }

  MO.missions.register({
    courier: CR,      // (for the tests)
    id: 'clocktower', num: 4, seed: 8521, title: 'The Clocktower', place: 'Normandy, 8 June 1944', stamp: 'Normandy, France. 8 June 1944, 21:40',
    line: 'Marcel has the plans of the coast batteries and has to cross the square. Get up the clock tower and keep him alive with the rifle.',
    mood: 'dusk', edge: 64, guns: [2, 0], figures: ['c'],      // (figures: who else the loading screen must make: Marcel, main.js)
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
      // --- second pass (December 2026): the back street and the gardens behind the town less open (none of it in the square,
      //     the main street or Marcel's way, so the watch is as it was): a car burnt out in the back street that is cover from
      //     the machine gun at its east end on the way to the bakery, rubble at its west end, and in the gardens rubble, a
      //     garden wall knocked down and a tree down. Clear of the way in, the courtyard, the bakery's doors and the lane
      PR.apart(4517, () => {
        PR.wreckCar(b, 12.5, -29.6, Math.PI / 2 + 0.15, {}); PR.rubble(b, -30, -32.8, 0.8, { h: 0.7 });
        PR.rubble(b, -20, -56, 1.0, { h: 0.75 }); PR.rubble(b, 8, -57, 0.9, { h: 0.7 }); PR.brokenWall(b, -30, -66, -24, -66, 1.4, { t: 0.45 }); PR.fallenTree(b, -8, -70, 0.25, 8, 1.0);
      });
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
        // the back street, the courtyard gate and the tower (part: 'in': gone once you are past them)
        { k: 'r', x: -24, z: -30, path: [[-24, -30], [8, -30]], part: 'in' }, { k: 'r', x: -3.2, z: -27.6, face: PI + 0.35, part: 'in' }, { k: 's', x: 3.4, z: -27.8, face: PI - 0.5, part: 'in' },
        { k: 'r', x: 3.5, z: -20.5, path: [[3.5, -20.5], [-1.5, -19.5]], part: 'in' },
        { k: 'r', x: 1.5, z: -9.7, face: 0.2, part: 'in' }, { k: 'r', x: 0.4, z: -9.6, face: 0, perch: BELL, part: 'in' },      // one inside by the south door; the lookout up in the belfry
        // the main street and the square: the checkpoint, the café, the truck, a patrol. Each goes after Marcel with its wave.
        { k: 'r', x: -26.6, z: -6.6, face: -PI / 2, wave: 1 }, { k: 'r', x: -27, z: -1.6, face: -PI / 2 + 0.4, wave: 1 },
        { k: 's', x: 19.6, z: 16.6, face: -PI / 2, wave: 2 }, { k: 'r', x: 35.6, z: -1.6, face: -PI / 2, wave: 3 },
        { k: 'r', x: 21, z: -3.6, path: [[21, -3.6], [46, -3.6]], wave: 3 }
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
    bombs: () => shells,
    objective: (M) => { const p = M.state_().phase; return { title: p === 'climb' ? 'Climb to the belfry' : p === 'watch' ? 'Keep Marcel alive across the square' : p === 'shelled' ? 'Get down from the tower' : 'Get into the clock tower' }; },
    exitWhen: (M) => M.state_().phase === 'escape',
    marks: (M) => [
      { x: 0, z: -16.4, y: 2.4, label: MO.T('Tower'), get hide() { return M.state_().phase !== 'in'; } },
      { x: 0, z: -11.8, y: BELL + 1.7, label: MO.T('Belfry'), get hide() { return M.state_().phase !== 'climb'; } },
      { x: STAIR.x, z: STAIR.z, y: BELL + 1.2, label: MO.T('Stairs'), get hide() { return M.state_().phase !== 'shelled' || MO.player.pos.y < BELL - 0.6; } },      // (under the mortars, with 17 seconds to leave and the square in front of you: the stairs are behind)
      { get x() { return CR.x; }, get z() { return CR.z; }, get y() { return CR.y + 2.3; }, label: MO.T('Marcel'), get hide() { return M.state_().phase !== 'watch' || !CR.live || CR.gone; } },
      { x: BOX.x, z: BOX.z, y: BELL + 1, label: MO.T('Ammunition'), opt: true, get hide() { return M.state_().phase !== 'watch' || !M.state_().low; } },
      { x: SUP.x + 0.4, z: SUP.z, y: 1.7, label: MO.T('Ammunition'), opt: true, get hide() { return M.state_().phase !== 'escape'; } }
    ],
    skipPost: (p, st) => (p.part === 'in' && !!st.phase && st.phase !== 'in' && st.phase !== 'climb') || (!!p.wave && ((st.wave || 0) >= p.wave || st.phase === 'shelled' || st.phase === 'escape')),      // (from the top there is no phase yet when the men are posted: until 25 December 2026 that left out all six on the way in, the lookout too)
    intro: (M) => { M.say(WHO, 'Get into the clock tower from the courtyard behind it, and up to the belfry. From there you can see every street Marcel has to use.', 6); },
    onBegin: (M, st) => {
      const L = MO.level, P = MO.player; shells.length = 0; bellT = -1; smokeT = 0; L.bell.rotation.set(0, 0, 0); L.mg.s = null; CR.s = null; CR.live = false; CR.x = CR.z = 0;
      if (godByMe) { P.god = false; godByMe = false; }
      st.phase = st.phase || 'in'; st.go = 0;
      if (st.phase === 'watch') spawnCourier(st.crI || 0);
      if (st.phase === 'shelled' || st.phase === 'escape') wakeTown();
      if (st.phase === 'escape') escapeSet();
    },
    update: (M, dt, st) => {
      const L = MO.level, P = MO.player, A = MO.audio, EN = MO.enemies, inT = Math.abs(P.pos.x - T.x) < I && Math.abs(P.pos.z - T.z) < I;
      const g = L.mg.s; if (g && g.alive && g.mg) { L.mg.g.rotation.y = g.h; if (!st.mgSaid && g.state === 'combat') { st.mgSaid = true; M.say(WHO, 'Machine gun at the east end of the back street! Keep to the carts and get across to the bakery.', 4.5); } }
      // --- in at the north door, up the stairs, the man in the belfry
      if (st.phase === 'in' && inT && P.pos.y < 2) { st.phase = 'climb'; M.checkpoint({ x: -2.6, z: -14.4, yaw: PI }); M.objective(); M.say(WHO, 'Up the stairs. There is a lookout in the belfry: he watches the square, not the stairs.', 4.5); }
      if (st.phase === 'climb' && P.pos.y > BELL - 0.6 && Math.abs(P.pos.x - T.x) < O && Math.abs(P.pos.z - T.z) < O && !EN.list.some((s) => s.alive && s.perch !== undefined && !s.climb)) watch(M, st);      // (in the belfry, arches included)
      // --- the watch: Marcel, and the men sent after him
      if (CR.s) courier(M, dt, st);
      if (st.phase !== 'in' && st.phase !== 'climb') comeUp(M, st, dt);
      /* the rifle has 30 rounds and no man falls near enough to leave you any: until 25 December 2026 whoever missed a lot stood up
         there with a submachine gun, 40 m from the men after Marcel. The marker is there only while the rifle is nearly out */
      if ((st.phase === 'climb' || st.phase === 'watch') && P.alive && P.pos.y > BELL - 0.6) {
        if (MO.weapon.scope) st.low = MO.weapon.ammo + MO.weapon.reserve <= 10;
        if (st.low && !st.lowSaid && st.phase === 'watch') { st.lowSaid = true; M.say(WHO, 'Low on rounds? There is a box of ammunition in the corner of the belfry.', 4); }
        if (Math.hypot(BOX.x - P.pos.x, BOX.z - P.pos.z) < 1.5 && MO.weapon.restock()) { st.low = false; MO.hud.msg(MO.T('Ammunition restocked')); A.play('mag_in', { vol: 0.7, pitch: 0.85 }); }
      }
      if (st.phase === 'watch' && st.through) { st.shellIn -= dt; if (st.shellIn <= 0) shelled(M, st); }
      // --- the shells: in front of the tower, then the roof, then the belfry itself
      if (st.phase === 'shelled') {
        st.shT += dt; st.nextSh -= dt;
        if (st.nextSh <= 0 && st.shT < 40) { st.nextSh = 1.6 + Math.random() * 1.4; const a = -PI / 2 + Math.random() * PI, r = 6 + Math.random() * 16, x = T.x + Math.sin(a) * r, z = T.z + 4 + Math.cos(a) * r; incoming(x, MO.phys.floor(x, 0, z, 0.2), z); }
        if (!st.roof && st.shT > 7) { st.roof = true; incoming(T.x + 0.8, TOP + 0.2, T.z - 0.6, 'roof'); }
        if (!st.direct && st.shT > 16) { st.direct = true; incoming(T.x - 0.4, BELL + 1.6, T.z + 0.5, 'direct'); }
        const left = Math.max(0, Math.ceil(17.1 - st.shT)); MO.hud.clock(P.pos.y > 9 && P.alive ? MO.T('Get down: {t}', { t: '0:' + (left < 10 ? '0' : '') + left }) : '');
        if (P.pos.y < 1) escape(M, st);      // (down the stairs, or off a sill of the belfry: until 22 December 2026 only inside the tower, so whoever jumped was left with nowhere to go)
      }
      // --- out through the bakery (ammunition on the way) to the truck
      if (st.phase === 'escape' && P.alive) {
        if (Math.hypot(SUP.x + 0.4 - P.pos.x, SUP.z - P.pos.z) < 1.8 && MO.weapon.restock()) { MO.hud.msg(MO.T('Ammunition restocked')); A.play('mag_in', { vol: 0.7, pitch: 0.85 }); }
        if (!st.go && Math.hypot(L.exit.x - P.pos.x, L.exit.z - P.pos.z) < 2.8) { st.go = 2.5; if (!P.god) { P.god = true; godByMe = true; } M.say(DRV, 'In! Get in, go!', 2.5); }
      }
      if (st.go > 0) { st.go -= dt; if (st.go <= 0) { if (godByMe) { P.god = false; godByMe = false; } M.complete(); } }
      for (let i = shells.length - 1; i >= 0; i--) { const q = shells[i]; q.t -= dt; if (q.t <= 0) { shells.splice(i, 1); burst(M, q); } }
    },
    ambient: (M, dt, st) => {      // the bell swings after a hit; once the belfry has taken one, smoke pours out of its arches
      const L = MO.level; if (bellT >= 0) { bellT += dt; L.bell.rotation.x = bellA * Math.exp(-bellT * 0.22) * Math.sin(bellT * 2.5); }
      if (st.direct && (smokeT -= dt) <= 0) { smokeT = 0.12; const a = ((Math.random() * 4) | 0) * PI / 2 + (Math.random() - 0.5) * 0.5;
        MO.fx.smoke.add({ x: T.x + Math.sin(a) * (O + 0.2), y: BELL + 1.2 + Math.random() * 2, z: T.z + Math.cos(a) * (O + 0.2), vx: Math.sin(a) * 0.9, vy: 0.8 + Math.random() * 0.6, vz: Math.cos(a) * 0.9,
          life: 4 + Math.random() * 3, size: 0.8, grow: 1.1, r: 0.07, g: 0.065, b: 0.06, a: 0.55, drag: 0.4, spin: (Math.random() - 0.5) * 0.5, fade: 1 }); }
    },
    cpLine: 'You go back to the last place you were safe.', startLine: 'You go back in from the gardens.',
    doneLine: 'The plans were on a boat before midnight.'
  });
})();
