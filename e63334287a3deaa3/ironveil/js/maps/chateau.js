/* WWII: Frontline, mission 7: The Château. Night, 13 June 1944. The armour you stopped at the crossroads came on orders
   from a corps headquarters in the Château de Mérival, a few kilometres behind their line. Marcel, who drove supplies
   to the house before the war, brings you, Hale and Marsh to the woods north of its park (Dunning talks you through it
   on the radio). In through a breach in the park wall, across the lawn and in by the kitchen door; along the house to
   the general's study at its east end; a charge on the safe, and the plans out of it. That wakes the house: out by the
   study's door, across the terrace into the stable yard, and a charge on the radio in the signals office, so that
   nobody can warn the roadblocks. Then through the coach-house arch to Marcel's car at the back gate.
   The beats, as intended intensity from 0 to 1: the woods 0.1 > the lawn and its patrols 0.3 (quiet, if you can) > the
   kitchen 0.4 > the salon, the hall and the operations room 0.8 > the study and the safe 0.3 (the fuse) > the alarm: the
   house fills from the forecourt, men at the upper windows 0.9 > the terrace and the yard 0.8 > the radio 0.3 > the run
   to the car under fire 1.0 > the road 0.1.
   The house is 40 m by 16, two storeys and a mansard roof. Only its ground floor is walked: a corridor along the north
   side (the kitchen fills the west end), rooms off it, and a line of doors (an enfilade) through every room along the
   south side. The upper floor is a hollow shell on a floor slab, so the men posted at its windows (perch) see out and
   can be shot, and the path grid ignores it (it ignores everything above 1.7 m). Doorways are 2 m wide and centred on
   whole metres, inner walls stand on half metres, so the path grid gets through every door. Coordinates: x east, z
   south, metres. */
(function () {
  'use strict';
  const MO = window.MO, PR = MO.props, PI = Math.PI, xf = MO.xf;
  const WHO = 'Cpl. Dunning', DRV = 'Marcel';
  /* the house: outer walls T thick on the centre lines N, S, W, E; the ground floor's ceiling H1, the upper floor U0, the
     walls' top H2; a window's sill and head, an inner door's head (above the floor) */
  const T = 0.6, H1 = 4.2, U0 = 4.4, H2 = 8.0, SILL = 0.9, TOP = 3.2, DH = 2.7, USILL = 0.95, UTOP = 2.65;
  const N = -29.7, S = -14.3, W = -19.7, E = 19.7;
  const CZ = -26.5, EZ = -17;                        // the corridor's south wall; the line of doors along the south side
  const BAYS = [-18, -14.4, -10.8, -7.2, -3.6, 3.6, 7.2, 10.8, 14.4, 18];      // the windows along each front (the front door between -3.6 and 3.6)
  const SAFE = { x: 18.95, z: -24.6 };
  const START = { x: -34, z: -72 }, EXIT = { x: 60.4, z: -20 };
  const SUP = [{ x: -15.5, z: -29.05, ph: [1, 2] }, { x: 21.1, z: -28.9, ph: [2, 4] }];      // ammunition: in the kitchen, on the terrace (ph: the phases it is there in, see PH)
  /* where the soldiers sent after you come from: the road past the main gate, the huts, the north-east of the park, the
     formal garden, and (at the very end) the lane outside the east wall */
  const G_S = { x: 0, z: 70 }, G_HUT = { x: 37, z: 38 }, G_NE = { x: 50, z: -54 }, G_W = { x: -50, z: 0 }, G_E = { x: 62, z: 30 };
  const inRect = (x, z, x0, z0, x1, z1, f) => Math.min(MO.smooth(x0 - f, x0, x), MO.smooth(x1 + f, x1, x), MO.smooth(z0 - f, z0, z), MO.smooth(z1 + f, z1, z));
  const PUDDLES = [[1.2, 6, 1.4], [-6, -9, 1.2], [11, 4, 1.1], [-1, 24, 1.5], [1.4, 47, 1.7], [36, -20, 1.4], [42, -15, 1.0], [55, -21, 1.6], [62, 2, 1.8], [62, -46, 1.5], [24, -21, 1.2], [-30, -2, 1.1]];

  function paint(x, z) {
    const n = MO.fbm(x * 0.12 + 7, z * 0.12 + 3, 4), n2 = MO.fbm(x * 0.5 + 1, z * 0.5 + 8, 3);
    const house = inRect(x, z, -21, -31, 21, -13, 0.3);
    const fore = inRect(x, z, -21, -13.5, 22, 10, 2.5), terr = inRect(x, z, 20, -31, 28, -13, 0.8);      // the forecourt's gravel; the terrace east of the house
    const drive = Math.max(inRect(x, z, -3, 9, 3, 77, 0.5), inRect(x, z, -80, 64, 80, 70, 0.8));          // the drive to the main gate, the road past it
    const yard = inRect(x, z, 28, -32, 52, -8, 0.3);                                                         // the stable yard: setts
    const lane = Math.max(inRect(x, z, 52, -23, 61, -17, 0.8), inRect(x, z, 59.5, -80, 64.5, 80, 0.8));   // through the arch and the back gate; the lane outside
    const huts = inRect(x, z, 22, 22, 52, 52, 2.5), kg = inRect(x, z, 4.5, -57.6, 23.5, -44.4, 0.3);      // trodden round the huts; the kitchen garden's beds
    const paths = Math.max(inRect(x, z, -56, -1.5, -24, 1.5, 0.3), inRect(x, z, -41.5, -22, -38.5, 18, 0.3), inRect(x, z, -21, -1.5, -14, 1.5, 0.6));      // the formal garden's gravel walks
    const worn = MO.sat(Math.max(house, fore * 0.95, terr, drive, yard, lane * 0.9, huts * 0.8, paths, kg * 0.9));
    const cob = yard * (1 - 0.5 * MO.smooth(0.66, 0.78, n2));
    const grass = MO.sat((1 - worn) * MO.smooth(0.2, 0.36, n + 0.14));
    let low = 0.5 + 0.15 * (1 - worn) + (n - 0.5) * 0.2 + (n2 - 0.5) * 0.06;
    for (const p of PUDDLES) { const d = Math.hypot(x - p[0], z - p[1]) / p[2]; if (d < 1) { const f = 1 - d * d; low -= 0.3 * f * f * (0.7 + 0.6 * n2); } }
    return [low, 1 - cob, grass, 0];
  }

  /* ---- the house's walls. One wall along x (at z = c) or along z (at x = c), from a0 to a1 and from o.y0 up to o.top,
     o.th thick, with its holes [centre, width, sill, head] (heights above y0; a sill of 0 is a door). Each solid piece is
     a box with its collider. o.skin: plaster faces on the inside, [side, colour] each (side +1 is the +z or +x face);
     o.dado adds walnut panelling to waist height on them, o.drape curtains beside each window; o.out is the outside's
     side, for the stone dressings round each hole (jambs, a lintel with its keystone, a sill or a doorstep). */
  function wall(b, ax, c, a0, a1, holes, o) {
    const th = o.th || T, y0 = o.y0 || 0, top = o.top, mat = o.mat || 'stone', f = th / 2;
    const put = (m, u0, u1, ya, yb, off, d, col, ch) => { if (u1 - u0 < 0.01 || yb - ya < 0.01) return; const mu = (u0 + u1) / 2, my = (ya + yb) / 2;
      if (ax === 'x') b.box(m, u1 - u0, yb - ya, d, mu, my, c + off, { ch: ch, col: col }); else b.box(m, d, yb - ya, u1 - u0, c + off, my, mu, { ch: ch, col: col }); };
    const solid = (u0, u1, ya, yb) => { if (u1 - u0 < 0.01 || yb - ya < 0.01) return; const mu = (u0 + u1) / 2, my = (ya + yb) / 2;
      put(mat, u0, u1, ya, yb, 0, th, o.col, 0.02);
      if (ax === 'x') b.col(mu, my, c, u1 - u0, yb - ya, th, 'stone'); else b.col(c, my, mu, th, yb - ya, u1 - u0, 'stone');
      for (const sk of o.skin || []) { put('plaster_in', u0, u1, ya, yb, sk[0] * (f + 0.011), 0.02, sk[1], 0);
        if (o.dado && ya < y0 + 0.01) { put('walnut', u0, u1, ya, Math.min(yb, y0 + 1.0), sk[0] * (f + 0.03), 0.04, 0.42, 0.008); put('walnut', u0, u1, Math.min(yb, y0 + 1.0) - 0.05, Math.min(yb, y0 + 1.0) + 0.02, sk[0] * (f + 0.05), 0.05, 0.6, 0.01); } } };
    let at = a0;
    for (const g of holes.slice().sort((p, q) => p[0] - q[0])) {
      const u = g[0], w = g[1], g0 = u - w / 2, g1 = u + w / 2, sl = y0 + g[2], hd = y0 + g[3];
      solid(at, g0, y0, top); if (g[2] > 0) solid(g0, g1, y0, sl); solid(g0, g1, hd, top); at = g1;
      if (o.out) { const s = o.out;
        for (const q of [-1, 1]) { const m = u + q * (w / 2 + 0.11); put('stone', m - 0.11, m + 0.11, sl, hd, s * (f + 0.03), 0.08, 1.2, 0.015); }
        put('stone', g0 - 0.26, g1 + 0.26, hd, hd + 0.3, s * (f + 0.04), 0.1, 1.25, 0.02); put('stone', u - 0.16, u + 0.16, hd - 0.05, hd + 0.38, s * (f + 0.07), 0.12, 1.3, 0.02);
        if (g[2] > 0) put('stone', g0 - 0.2, g1 + 0.2, sl - 0.1, sl + 0.02, s * (f + 0.06), 0.18, 1.25, 0.02);
        else if (!y0) put('stone', g0 - 0.25, g1 + 0.25, 0, 0.12, s * (f + 0.25), 0.5, 1.1, 0.02); }      // (a doorstep under 0.45 m is nothing to the path grid)
      if (o.drape && g[2] > 0) for (const sk of o.skin || []) { const s = sk[0];
        for (const q of [-1, 1]) put('silk', u + q * (w / 2 + 0.05) - 0.2, u + q * (w / 2 + 0.05) + 0.2, y0 + 0.05, hd + 0.35, s * (f + 0.09), 0.1, o.drape, 0.04);
        put('brass', g0 - 0.5, g1 + 0.5, hd + 0.4, hd + 0.44, s * (f + 0.12), 0.03, 0.9, 0); }
      const pm = o.pane && g[2] > 0 && o.pane(u);      // the glass, half way through the wall (the upper floor's windows): since December 2026 a room behind dirty, broken glass (tex.js)
      if (pm && o.out) { const ry = ax === 'x' ? (o.out > 0 ? 0 : PI) : (o.out > 0 ? PI / 2 : -PI / 2), m = ax === 'x' ? xf(u, (sl + hd) / 2, c + o.out * 0.02, 0, ry, 0) : xf(c + o.out * 0.02, (sl + hd) / 2, u, 0, ry, 0);
        b.add(MO.paneGeo(g1 - g0, hd - sl, pm === 'window_lit'), 'window', m, 1, { keepUV: true }); }
      else if (pm) put(pm, g0, g1, sl, hd, 0, 0.03, 1, 0);
    }
    solid(at, a1, y0, top);
  }

  /* a hipped roof's sloping sides (and its flat top, if it has one) as one geometry: the rectangle x0..x1, z0..z1 at y0
     rising to the same rectangle inset by `ins` at y1 (half the short side makes a ridge). Each face is wound to face out. */
  function hip(x0, x1, z0, z1, y0, y1, ins) {
    const X0 = x0 + ins, X1 = x1 - ins, Z0 = z0 + ins, Z1 = z1 - ins, p = [];
    const q = (a, b2, c, d) => { p.push(...a, ...b2, ...c, ...a, ...c, ...d); };
    const b00 = [x0, y0, z0], b10 = [x1, y0, z0], b11 = [x1, y0, z1], b01 = [x0, y0, z1], t00 = [X0, y1, Z0], t10 = [X1, y1, Z0], t11 = [X1, y1, Z1], t01 = [X0, y1, Z1];
    q(b01, b11, t11, t01); q(b11, b10, t10, t11); q(b10, b00, t00, t10); q(b00, b01, t01, t00);
    if (Z1 - Z0 > 0.01 && X1 - X0 > 0.01) q(t01, t11, t10, t00);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g;
  }

  // ---- furniture. Each piece is drawn in its own frame (b.at), its front toward local +z.
  function chair(b, x, z, ry, tip) {
    b.at(x, 0, z, ry); if (tip) b.base.multiply(xf(0, 0.22, 0, -1.35, 0, 0.3));      // knocked over
    b.box('leather_dark', 0.44, 0.06, 0.44, 0, 0.47, 0, { ch: 0.02 }); b.box('walnut', 0.44, 0.5, 0.05, 0, 0.75, -0.2, { ch: 0.015 });
    for (const sx of [-0.19, 0.19]) for (const sz of [-0.19, 0.19]) b.box('walnut', 0.04, sz < 0 ? 1.0 : 0.45, 0.04, sx, sz < 0 ? 0.5 : 0.225, sz, { ch: 0 });
    b.at();
  }
  function table(b, x, z, ry, w, d, mat, h) {
    h = h || 0.78; mat = mat || 'walnut'; b.at(x, 0, z, ry);
    b.box(mat, w, 0.05, d, 0, h - 0.025, 0, { ch: 0.012 }); b.box(mat, w - 0.14, 0.1, d - 0.14, 0, h - 0.1, 0, { ch: 0.01, col: 0.8 });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(mat, 0.07, h - 0.05, 0.07, sx * (w / 2 - 0.09), (h - 0.05) / 2, sz * (d / 2 - 0.09), { ch: 0.01, col: 0.85 });
    b.col(0, h / 2, 0, w, h, d, 'wood'); b.at();
  }
  const BOOKS = [[1.5, 0.45, 0.35], [0.55, 0.75, 1.1], [1.6, 1.25, 0.7], [0.7, 0.95, 0.55], [1.9, 1.75, 1.35], [1.2, 0.3, 0.3], [0.9, 0.8, 0.6]];
  // One run of books `bw` wide: single spines, each its own width, height, depth and colour, now and then a set of volumes that match, and one that
  // leans on its neighbour at the end. `own` is the case's own dice, so the rest of the house stays exactly where it was.
  const CLOTH = [[1.2, 1.0, 0.8], [0.55, 1.25, 1.0], [0.4, 0.85, 1.9], [1.1, 0.4, 0.4], [2.1, 2.9, 3.3], [0.7, 0.75, 0.75], [1.5, 1.9, 1.9], [0.35, 0.5, 0.65]];
  function shelf(b, own, at, bw, y, bh, tone) {
    const set = own() < 0.2, end = at + bw, pick = () => CLOTH[Math.floor(own() * CLOTH.length)], base = own() < 0.35 ? tone : pick(); let x = at, sw = 0.034 + own() * 0.014, sh = bh * (0.86 + own() * 0.1);
    while (x < end - 0.016) {
      const w = Math.min(end - x, set ? sw : 0.018 + own() * own() * 0.05), h = set ? sh : bh * (0.66 + own() * 0.34), d = set ? 0.22 : 0.17 + own() * 0.07;
      const c = set ? base : own() < 0.15 ? tone : pick(), k = set ? 0.88 + own() * 0.2 : 0.7 + own() * 0.45, col = [c[0] * k, c[1] * k, c[2] * k];
      const room = end - x - w, lean = !set && room < 0.05 && room > 0.012 ? Math.min(0.16, room / h) : 0, z = 0.145 - d / 2 - own() * 0.012;
      b.box('leather', w - 0.002, h, d, x + w / 2 + lean * h / 2, y + h / 2, z, { ch: 0, col, rz: lean }); if (lean) break;
      if (set || own() < 0.35) for (const k of set ? [0.2, 0.8] : [0.78]) b.box('leather', w - 0.004, 0.012, 0.004, x + w / 2, y + h * k, z + d / 2, { ch: 0, col: [4.2, 4.6, 3] });
      x += w; }
  }
  function bookcase(b, x, z, ry, w, rnd) {
    const h = 2.3, d = 0.38, own = MO.rng(Math.round(x * 100) + 77); b.at(x, 0, z, ry);
    b.box('walnut', w, h, 0.04, 0, h / 2, -d / 2 + 0.02, { ch: 0, col: 0.55 });
    for (const s of [-1, 1]) b.box('walnut', 0.05, h, d, s * (w / 2 - 0.025), h / 2, 0, { ch: 0.01 });
    b.box('walnut', w + 0.08, 0.08, d + 0.05, 0, h + 0.04, 0.01, { ch: 0.02 }); b.box('walnut', w, 0.1, d, 0, 0.05, 0, { ch: 0.01, col: 0.7 });
    for (let r = 0; r < 5; r++) { const y = 0.1 + r * 0.44; if (r) b.box('walnut', w - 0.1, 0.03, d - 0.04, 0, y, 0.01, { ch: 0 });
      let at = -w / 2 + 0.07; for (;;) { const bw = 0.18 + rnd() * 0.32, bh = 0.25 + rnd() * 0.11; if (at + bw > w / 2 - 0.06) break; if (rnd() < 0.08) { at += bw; continue; }
        shelf(b, own, at, bw, y + 0.015, bh, BOOKS[Math.floor(rnd() * BOOKS.length)]); at += bw + 0.012; } }
    b.col(0, h / 2, 0, w, h, d, 'wood'); b.at();
  }
  /* a fireplace against a wall, its embers low: a dim warm light */
  function fireplace(b, x, z, ry) {
    b.at(x, 0, z, ry);
    for (const s of [-1, 1]) b.box('stone', 0.4, 1.05, 0.38, s * 0.72, 0.525, 0.19, { ch: 0.03, col: 1.35 });
    b.box('stone', 1.84, 0.3, 0.4, 0, 1.2, 0.2, { ch: 0.03, col: 1.35 }); b.box('stone', 2.06, 0.07, 0.5, 0, 1.385, 0.25, { ch: 0.02, col: 1.4 });
    b.box('void', 1.04, 1.05, 0.02, 0, 0.525, 0.02, { ch: 0 }); b.box('steel_dark', 1.04, 0.04, 0.36, 0, 0.02, 0.18, { ch: 0 });
    b.box('glow_warm', 0.5, 0.05, 0.16, 0, 0.1, 0.16, { ch: 0.02, col: 0.22 });
    for (let i = 0; i < 3; i++) b.cyl('charred', 0.05, 0.05, 0.52, -0.12 + i * 0.12, 0.16 + (i % 2) * 0.05, 0.16, { rz: PI / 2, ry: 0.3 * i - 0.3, seg: 6 });
    b.box('brass', 0.32, 0.36, 0.12, 0.62, 1.6, 0.12, { ch: 0.03, col: 0.8 });      // a clock on the mantel
    const p = new THREE.Vector3(0, 0.5, 0.8).applyMatrix4(b.base); PR.lights.push({ x: p.x, y: p.y, z: p.z, c: [1, 0.42, 0.14], i: 1.1, d: 6 });
    b.col(0, 0.7, 0.2, 2.06, 1.4, 0.4, 'stone'); b.at();
  }
  function chandelier(b, x, y, z, s) {
    b.cyl('brass', 0.008, 0.008, H1 - y, x, (H1 + y) / 2, z, { seg: 4 });
    b.add(new THREE.TorusGeometry(0.45 * s, 0.025, 6, 18), 'brass', xf(x, y, z, PI / 2, 0, 0)); b.sph('brass', 0.09, x, y - 0.1, z, { seg: 8, seg2: 6 });
    for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2, cx = x + Math.cos(a) * 0.45 * s, cz = z + Math.sin(a) * 0.45 * s;
      b.cyl('silk', 0.02, 0.02, 0.12, cx, y + 0.08, cz, { seg: 5, col: 1.5 }); b.sph('glow_warm', 0.024, cx, y + 0.17, cz, { seg: 5, seg2: 3 }); }
    PR.lights.push({ x: x, y: y - 0.2, z: z, c: [1, 0.62, 0.32], i: 2.4, d: 12 });
  }
  /* a lantern on a bracket on a wall, at height y, the wall's face toward local +z */
  function lantern(b, x, y, z, ry, i) {
    b.at(x, y, z, ry); b.box('steel_dark', 0.05, 0.05, 0.45, 0, 0.32, 0.22, { ch: 0.01 }); b.box('steel_dark', 0.2, 0.04, 0.2, 0, 0.21, 0.42, { ch: 0.01 });
    b.box('glass', 0.16, 0.24, 0.16, 0, 0.06, 0.42, { ch: 0 }); b.sph('glow_warm', 0.04, 0, 0.05, 0.42, { seg: 6, seg2: 4 }); b.box('steel_dark', 0.2, 0.03, 0.2, 0, -0.07, 0.42, { ch: 0.01 });
    const p = new THREE.Vector3(0, -0.1, 0.6).applyMatrix4(b.base); PR.lights.push({ x: p.x, y: p.y, z: p.z, c: [1, 0.55, 0.22], i: i || 1.8, d: 10 }); b.at();
  }
  function range(b, x, z, ry) {      // the kitchen's iron range under a plastered hood
    b.at(x, 0, z, ry);
    b.box('steel_dark', 2.2, 0.85, 0.75, 0, 0.425, 0.375, { ch: 0.03 }); b.box('steel', 2.26, 0.04, 0.8, 0, 0.87, 0.38, { ch: 0.01, col: 0.6 });
    for (let i = 0; i < 3; i++) { b.box('steel_dark', 0.52, 0.42, 0.02, -0.7 + i * 0.7, 0.42, 0.76, { ch: 0, col: 0.55 }); b.box('brass', 0.12, 0.03, 0.03, -0.7 + i * 0.7, 0.56, 0.78, { ch: 0 }); }
    b.box('brass', 2.1, 0.025, 0.025, 0, 0.76, 0.82, { ch: 0 }); b.box('glow_warm', 0.3, 0.06, 0.01, 0.7, 0.24, 0.766, { ch: 0, col: 0.35 });
    b.box('plaster_in', 2.7, 0.9, 0.95, 0, 2.7, 0.47, { ch: 0.04, col: 0.75 }); b.box('planks_dark', 2.8, 0.08, 1.0, 0, 2.21, 0.5, { ch: 0.01 });
    b.cyl('steel', 0.15, 0.13, 0.2, -0.5, 0.99, 0.35, { seg: 10, col: 0.7 }); b.cyl('brass', 0.13, 0.11, 0.16, 0.25, 0.97, 0.42, { seg: 10, col: [1.15, 0.55, 0.38] });
    for (let i = 0; i < 4; i++) b.cyl('brass', 0.1, 0.09, 0.14, -0.9 + i * 0.6, 2.0, 1.02, { seg: 8, col: [1.1, 0.55, 0.38] });      // pans hung from the hood's shelf
    const p = new THREE.Vector3(0.7, 0.5, 1.2).applyMatrix4(b.base); PR.lights.push({ x: p.x, y: p.y, z: p.z, c: [1, 0.45, 0.15], i: 1.0, d: 5 });
    b.col(0, 0.45, 0.375, 2.2, 0.9, 0.75, 'metal'); b.at();
  }
  function dresser(b, x, z, ry) {
    b.at(x, 0, z, ry);
    b.box('planks', 1.8, 0.9, 0.5, 0, 0.45, 0.25, { ch: 0.02, col: 0.85 }); b.box('planks', 1.8, 1.25, 0.04, 0, 1.52, 0.02, { ch: 0, col: 0.65 }); b.box('planks', 1.86, 0.06, 0.28, 0, 2.17, 0.14, { ch: 0.01 });
    for (let r = 0; r < 3; r++) { b.box('planks', 1.8, 0.03, 0.22, 0, 1.06 + r * 0.38, 0.12, { ch: 0 });
      for (let i = 0; i < 5; i++) b.cyl('concrete_in', 0.13, 0.13, 0.015, -0.68 + i * 0.34, 1.21 + r * 0.38, 0.07, { rx: PI / 2 - 0.15, seg: 12, col: 1.7 }); }
    b.col(0, 0.9, 0.25, 1.8, 1.8, 0.5, 'wood'); b.at();
  }
  function armchair(b, x, z, ry) {
    b.at(x, 0, z, ry);
    b.box('leather', 0.85, 0.42, 0.8, 0, 0.21, 0.02, { ch: 0.08 }); b.box('leather', 0.85, 0.58, 0.22, 0, 0.64, -0.3, { ch: 0.08 });
    for (const s of [-1, 1]) b.box('leather', 0.17, 0.3, 0.78, s * 0.42, 0.55, 0.02, { ch: 0.07 });
    b.col(0, 0.47, 0, 0.9, 0.94, 0.86, 'cloth'); b.at();
  }
  function piano(b, x, z, ry) {
    b.at(x, 0, z, ry);
    b.box('walnut', 1.52, 1.28, 0.62, 0, 0.64, 0.31, { ch: 0.02, col: 0.4 }); b.box('walnut', 1.44, 0.07, 0.28, 0, 0.73, 0.75, { ch: 0.01, col: 0.4 });
    b.box('concrete_in', 1.3, 0.025, 0.16, 0, 0.775, 0.72, { ch: 0, col: 1.8 }); for (let i = 0; i < 18; i++) if (i % 7 !== 2 && i % 7 !== 6) b.box('steel_dark', 0.035, 0.03, 0.09, -0.62 + i * 0.073, 0.795, 0.68, { ch: 0 });
    b.box('walnut', 1.4, 0.4, 0.05, 0, 1.05, 0.64, { ch: 0.01, col: 0.45, rx: -0.15 }); b.box('silk', 0.32, 0.22, 0.01, 0.1, 1.08, 0.66, { ch: 0, rx: -0.15, col: 1.6 });
    for (const s of [-1, 1]) b.box('walnut', 0.06, 0.7, 0.06, s * 0.68, 0.35, 0.84, { ch: 0.01, col: 0.4 });
    b.col(0, 0.64, 0.4, 1.52, 1.28, 0.8, 'wood'); b.at();
  }
  function desk(b, x, z, ry) {      // the general's desk: drawers each side, papers, a telephone, a green-shaded lamp
    b.at(x, 0, z, ry);
    b.box('walnut', 1.9, 0.06, 0.95, 0, 0.77, 0, { ch: 0.015 }); for (const s of [-1, 1]) b.box('walnut', 0.5, 0.74, 0.88, s * 0.66, 0.37, 0, { ch: 0.015, col: 0.85 });
    b.box('walnut', 0.8, 0.55, 0.03, 0, 0.47, -0.42, { ch: 0, col: 0.7 });
    b.box('silk', 0.3, 0.008, 0.42, 0.25, 0.804, 0.08, { ch: 0, ry: 0.25, col: 1.5 }); b.box('silk', 0.3, 0.008, 0.42, 0.32, 0.81, 0.1, { ch: 0, ry: -0.1, col: 1.3 }); b.box('leather_dark', 0.6, 0.012, 0.45, -0.1, 0.806, 0.05, { ch: 0 });
    b.box('steel_dark', 0.16, 0.08, 0.2, 0.7, 0.84, -0.22, { ch: 0.02 }); b.box('steel_dark', 0.2, 0.04, 0.05, 0.7, 0.92, -0.22, { ch: 0.015 });
    b.cyl('brass', 0.08, 0.1, 0.03, -0.66, 0.815, -0.22, { seg: 10 }); b.cyl('brass', 0.012, 0.012, 0.36, -0.66, 0.99, -0.22, { seg: 5 });
    b.cyl('paint_olive', 0.06, 0.15, 0.13, -0.66, 1.2, -0.2, { seg: 10, open: true, col: 1.3 }); b.sph('glow_warm', 0.035, -0.66, 1.16, -0.2, { seg: 5, seg2: 3 });
    const p = new THREE.Vector3(-0.66, 1.05, -0.1).applyMatrix4(b.base); PR.lights.push({ x: p.x, y: p.y, z: p.z, c: [1, 0.6, 0.3], i: 1.3, d: 7 });
    b.col(0, 0.4, 0, 1.9, 0.8, 0.95, 'wood'); b.at();
  }
  function cabinets(b, x, z, ry, n) {
    b.at(x, 0, z, ry);
    for (let i = 0; i < n; i++) { const cx = (i - (n - 1) / 2) * 0.5; b.box('paint_grey', 0.48, 1.32, 0.6, cx, 0.66, 0.3, { ch: 0.02, col: 0.75 });
      for (let k = 0; k < 4; k++) { b.box('paint_grey', 0.42, 0.27, 0.02, cx, 0.2 + k * 0.31, 0.605, { ch: 0.005, col: 0.85 }); b.box('steel', 0.12, 0.02, 0.03, cx, 0.3 + k * 0.31, 0.62, { ch: 0 }); } }
    b.col(0, 0.66, 0.3, n * 0.5, 1.32, 0.6, 'metal'); b.at();
  }
  function clerk(b, x, z, ry) {      // a desk with a typewriter and a field telephone, and its chair
    table(b, x, z, ry, 1.2, 0.7, 'planks'); b.at(x, 0, z, ry);
    b.box('steel_dark', 0.36, 0.12, 0.3, 0, 0.84, 0.05, { ch: 0.02 }); b.box('steel_dark', 0.4, 0.06, 0.07, 0, 0.94, -0.07, { ch: 0.01 }); b.box('silk', 0.22, 0.2, 0.005, 0, 0.99, -0.09, { ch: 0, rx: -0.2, col: 1.5 });
    b.box('paint_olive', 0.2, 0.11, 0.24, 0.42, 0.835, -0.05, { ch: 0.015 }); b.box('steel_dark', 0.04, 0.04, 0.2, 0.42, 0.91, -0.05, { ch: 0 });
    b.box('silk', 0.25, 0.006, 0.33, -0.38, 0.783, 0.05, { ch: 0, ry: 0.3, col: 1.4 }); b.at();
    chair(b, x + Math.sin(ry) * 0.62, z + Math.cos(ry) * 0.62, ry + PI);
  }
  /* the map table in the operations room: a big sheet, roads and rivers drawn on it, coloured blocks for units, a lamp over it */
  function mapTable(b, x, z, rnd) {
    table(b, x, z, 0, 1.5, 3.0, 'planks', 0.9);
    b.box('silk', 1.38, 0.004, 2.84, x, 0.902, z, { ch: 0, col: [1.3, 1.24, 0.98] });
    for (let i = 0; i < 6; i++) b.box('paint_dark', 0.02, 0.003, 0.5 + rnd() * 1.6, x - 0.55 + rnd() * 1.1, 0.905, z - 0.6 + rnd() * 1.2, { ch: 0, ry: (rnd() - 0.5) * 1.4, col: 0.8 });
    b.box('paint_blue', 0.06, 0.003, 2.6, x + 0.15, 0.906, z, { ch: 0, ry: 0.35, col: 1.4 });
    for (let i = 0; i < 16; i++) b.box(i % 3 ? 'paint_red' : 'paint_blue', 0.06, 0.035, 0.04, x + (rnd() - 0.5) * 1.2, 0.92, z + (rnd() - 0.5) * 2.6, { ch: 0, ry: rnd() * 0.5, col: 1.6 });
    b.box('walnut', 0.04, 0.01, 0.6, x - 0.4, 0.91, z + 0.9, { ch: 0, ry: 0.4, col: 1.3 });
    b.cyl('steel_dark', 0.006, 0.006, H1 - 2.1, x, (H1 + 2.1) / 2, z, { seg: 4 }); b.cyl('paint_olive', 0.08, 0.32, 0.22, x, 2.0, z, { seg: 14, open: true, col: 1.1 }); b.sph('glow_warm', 0.05, x, 1.94, z, { seg: 6, seg2: 4 });
    PR.lights.push({ x: x, y: 1.8, z: z, c: [1, 0.66, 0.36], i: 2.2, d: 10 });
  }
  function picture(b, ax, c, u, y, s, w, h, rnd, half) {
    half = half || T / 2;      // a dark landscape in a gilt frame on a wall (s: the side it hangs on)
    const put = (m, ww, hh, d, off, col) => { if (ax === 'x') b.box(m, ww, hh, d, u, y, c + s * off, { ch: 0.01, col: col }); else b.box(m, d, hh, ww, c + s * off, y, u, { ch: 0.01, col: col }); };
    put('brass', w + 0.14, h + 0.14, 0.05, half + 0.03, 0.55); put(rnd() < 0.5 ? 'paint_olive' : 'canvas_dark', w, h, 0.02, half + 0.06, 0.6 + rnd() * 0.5);
  }
  function rug(b, x, z, w, d, col) { b.box('wool_grey', w, 0.012, d, x, 0.047, z, { ch: 0, col: col }); b.box('wool_grey', w - 0.3, 0.012, d - 0.3, x, 0.05, z, { ch: 0, col: col.map((v) => v * 0.6) }); }
  /* a garden shed: plank walls, a lean-to roof falling to its door; solid (as in The Crossroads) */
  function shed(b, x, z, ry, w, d) {
    b.at(x, 0, z, ry);
    b.box('planks_dark', w, 2.1, d, 0, 1.05, 0, { ch: 0.02 }); b.box('planks_dark', w, 0.36, 0.1, 0, 2.28, -d / 2 + 0.05, { ch: 0.01 });
    b.box('slate', w + 0.4, 0.08, d + 0.5, 0, 2.3, 0, { rx: 0.15, ch: 0.02 }); b.box('planks', 0.8, 1.8, 0.05, w * 0.22, 0.92, d / 2 + 0.03, { ch: 0.01, col: 0.8 });
    b.col(0, 1.15, 0, w, 2.3, d, 'wood'); b.at();
  }
  /* an open staff car (or, closed, Marcel's black saloon), its nose toward local +z */
  function car(b, x, z, ry, mat, closed) {
    b.at(x, 0, z, ry); PR.staffCar(b, mat, closed);      // vehicles.js
    /* colliders fitted to it (until December 2026 one 1.5 m box over the whole car): the running gear and running boards,
       the body (stand on it), the bonnet and grille, the windscreen; closed, the saloon's roof; open, the seat backs, the
       folded hood and the spare wheel. A round over the body and past the windscreen goes on through */
    b.col(0, 0.44, -0.05, 1.84, 0.88, 4.84, 'metal'); b.col(0, 0.97, -0.15, 1.66, 0.18, 4.3, 'metal'); b.col(0, 1.025, 1.59, 1.04, 0.29, 1.42, 'metal'); b.col(0, 1.3, 0.7, 1.5, 0.48, 0.12, 'metal');
    if (closed) b.col(0, 1.36, -0.55, 1.6, 0.62, 2.4, 'metal');
    else { b.col(0, 1.29, -0.18, 1.36, 0.46, 0.14, 'cloth'); b.col(0, 1.29, -1.32, 1.36, 0.46, 0.14, 'cloth'); b.col(0, 1.18, -2.05, 1.56, 0.3, 0.55, 'cloth'); b.col(0, 0.78, -2.52, 0.74, 0.74, 0.2, 'metal'); }
    b.at();
  }

  /* ---- the soldiers. Every post belongs to a part of the grounds (its `part`): the lawn, the house, the forecourt are
     put out at a (re)start in the phases they belong to (PART); the men who take up posts when the alarm goes (at the
     upper windows, in the yard, in the stables' loft) are put out by the script (spawnPart). A man you killed at his
     post stays dead after a checkpoint (st.dead: the posts' numbers). ---- */
  const PH = ['park', 'house', 'alarm', 'yard', 'out'];      // the phases, in order
  const PART = { lawn: [0, 0], house: [0, 1], front: [0, 2] }, LATE = { win: [2, 3], yard: [2, 4], loft: [2, 4] };
  const phase = (st) => Math.max(0, PH.indexOf(st.phase));
  const ROOM = 11;      // m: how far a call or a shot brings the house's men to it once you are inside (see `stays`)
  const isDead = (st, i) => (',' + (st.dead || '') + ',').indexOf(',' + i + ',') >= 0;
  const inHouse = (x, z) => x > -19.4 && x < 19.4 && z > -29.4 && z < -14.6;
  const tg = (id) => MO.level.targets.find((t) => t.id === id);
  function spawnPart(st, part, near) { const p = MO.player.pos; MO.level.posts.forEach((q, i) => { if (q.part === part && !isDead(st, i) && !(near && Math.hypot(q.x - p.x, q.z - p.z) < near)) MO.enemies.spawn(q.k, q.x, q.z, q); }); }
  MO.on('kill', (s) => { const L = MO.level, st = MO.mission.state_ && MO.mission.state_(); if (!st || !L.def || L.def.id !== 'chateau' || !s.post) return;
    const i = L.posts.findIndex((p) => p.k === s.kind && Math.abs(p.x - s.post.x) < 0.01 && Math.abs(p.z - s.post.z) < 0.01); if (i >= 0 && !isDead(st, i)) st.dead = (st.dead ? st.dead + ',' : '') + i; });
  /* where you come back in when you get into the house: inside the door you came in by */
  function entry(p) {
    const D = [{ x: -17, z: -28.5, yaw: PI, dx: -17, dz: -29.7 }, { x: 0, z: -16, yaw: 0, dx: 0, dz: -14.3 }, { x: 18, z: -20, yaw: PI / 2, dx: 19.7, dz: -20 }];
    let best = D[0], bd = 1e9; for (const d of D) { const k = Math.hypot(p.x - d.dx, p.z - d.dz); if (k < bd) { bd = k; best = d; } } return { x: best.x, z: best.z, yaw: best.yaw };
  }

  let godByMe = false, rumbleT = 0;      // not part of the saved state
  MO.missions.register({
    figures: ['c'],      // (Marcel, in the film that opens it: main.js)
    id: 'chateau', num: 7, seed: 8123, title: 'The Château', place: 'Normandy, 13 June 1944', stamp: 'Château de Mérival, Normandy. 13 June 1944, 01:50',
    line: 'Raid their corps headquarters in a château behind the line: blow the general\'s safe, take the plans, silence their radio and get out.',
    mood: 'moon', edge: 74, guns: [0, 1],      // (a dry night since December 2026: it was the storm's 'night', rain and all)
    views: [[9, 1.9, 8, -1, 4.2, -14], [-28, 1.8, -52, -6, 3.5, -30], [30.5, 1.8, -15.5, 44, 2.6, -27]],
    paint: paint, par: [600, 900],
    exitLabel: 'Car', exitTitle: 'Get to Marcel\'s car at the back gate', exitHold: true,
    mapNotes: [[-6, -22, 'House'], [16, -21, 'Study'], [37, -5, 'Signals office'], [38, -17.2, 'Stable yard'], [-34, -66, 'Breach'], [58.5, -24.5, 'Back gate'], [0, 4, 'Forecourt'], [37, 37, 'Huts'], [-40, 6, 'Garden'], [-14, -48, 'Lawn']],
    build: (b, L, rnd) => {
      const HX = [-19.4, -12.65, -12.35, -5.65, -5.35, 5.35, 5.65, 12.35, 12.65, 19.4];      // the rooms' inner faces, west to east
      const C = { kit: [1.0, 0.98, 0.9], cor: [0.92, 0.86, 0.76], mess: [1.0, 0.84, 0.7], hall: [1.08, 1.02, 0.92], ops: [0.82, 0.86, 0.9], study: [0.72, 0.84, 0.68] };
      const win = (u) => [u, 1.4, SILL, TOP], DOOR = (u) => [u, 2, 0, DH];
      // --- the ground floor's outer walls, room by room so each room has its own plaster
      const sw = (a0, a1, holes, col, o) => wall(b, 'x', S, a0, a1, holes, Object.assign({ top: H1, out: 1, skin: [[-1, col]] }, o));
      sw(-20, -12.5, [win(-18), win(-14.4)], C.kit);
      sw(-12.5, -5.5, [win(-10.8), win(-7.2)], C.mess, { dado: 1, drape: [0.9, 0.3, 0.25] });
      sw(-5.5, 5.5, [win(-3.6), win(3.6), [0, 2, 0, 3.0]], C.hall, { dado: 1, drape: [0.9, 0.3, 0.25] });
      sw(5.5, 12.5, [win(7.2), win(10.8)], C.ops);
      sw(12.5, 20, [win(14.4), win(18)], C.study, { dado: 1, drape: [0.35, 0.55, 0.35] });
      const nw = (a0, a1, holes, col, o) => wall(b, 'x', N, a0, a1, holes, Object.assign({ top: H1, out: -1, skin: [[1, col]] }, o));
      nw(-20, -12.5, [DOOR(-17), [-14.4, 1.4, SILL + 0.3, TOP]], C.kit);
      nw(-12.5, 20, [-10.8, -7.2, -3.6, 0, 3.6, 7.2, 10.8, 14.4, 18].map(win), C.cor, { dado: 1 });
      wall(b, 'z', W, -30, -14, [[-26, 1.4, SILL, TOP], [-18.5, 1.4, SILL, TOP]], { top: H1, out: -1, skin: [[1, C.kit]] });
      wall(b, 'z', E, -30, -26.5, [[-28, 1.2, SILL, TOP]], { top: H1, out: 1, skin: [[-1, C.cor]], dado: 1 });
      wall(b, 'z', E, -26.5, -14, [DOOR(-20), [-16.6, 1.4, SILL, TOP]], { top: H1, out: 1, skin: [[-1, C.study]], dado: 1, drape: [0.35, 0.55, 0.35] });
      // --- the inner walls: the kitchen's east wall (two doors), the corridor's south wall (a door into each room but the
      //     hall, which is open to it), and the walls between the rooms, each with its door on the enfilade
      const pw = (ax, c, a0, a1, holes, ca, cb, dado) => wall(b, ax, c, a0, a1, holes, { th: 0.3, top: H1, mat: 'plaster_in', skin: [[-1, ca], [1, cb]], dado: dado });
      pw('z', -12.5, -29.4, -14.6, [DOOR(-28), DOOR(EZ)], C.kit, C.mess);
      pw('x', CZ, -12.35, -5.35, [DOOR(-9)], C.cor, C.mess, 1); pw('x', CZ, 5.35, 12.5, [DOOR(9)], C.cor, C.ops, 1); pw('x', CZ, 12.5, 19.4, [DOOR(16)], C.cor, C.study, 1);
      pw('z', -5.5, -26.35, -14.6, [DOOR(EZ)], C.mess, C.hall, 1); pw('z', 5.5, -26.35, -14.6, [DOOR(EZ)], C.hall, C.ops);
      pw('z', 12.5, -26.35, -14.6, [DOOR(EZ)], C.ops, C.study, 1);
      // --- floors: flags in the kitchen, a black-and-white chequer in the hall, parquet elsewhere; the ceiling
      b.box('stone', 6.75, 0.04, 14.8, -16.025, 0.02, -22, { ch: 0, col: 0.75 });
      for (let i = -6; i < 6; i++) for (let j = -30; j < -14; j++) { const x0 = Math.max(-5.35, i), x1 = Math.min(5.35, i + 1), z0 = Math.max(-29.4, j), z1 = Math.min(-14.6, j + 1);
        if (x1 > x0 && z1 > z0) b.box('concrete_in', x1 - x0, 0.04, z1 - z0, (x0 + x1) / 2, 0.02, (z0 + z1) / 2, { ch: 0, col: (i + j) & 1 ? 0.22 : 1.55 }); }
      const PQ = [0.78, 0.56, 0.38];
      for (const r of [[-12.35, -5.65], [5.65, 12.35], [12.65, 19.4]]) b.box('planks', r[1] - r[0], 0.04, 11.75, (r[0] + r[1]) / 2, 0.02, -20.475, { ch: 0, col: PQ });
      b.box('planks', 7.0, 0.04, 2.75, -8.85, 0.02, -28.025, { ch: 0, col: PQ }); b.box('planks', 14.05, 0.04, 2.75, 12.375, 0.02, -28.025, { ch: 0, col: PQ });
      rug(b, -8.85, -28.02, 6.6, 1.2, [1.2, 0.45, 0.35]); rug(b, 12.4, -28.02, 13.6, 1.2, [1.2, 0.45, 0.35]);
      rug(b, -9, -20.5, 4.2, 6.4, [0.9, 0.5, 0.42]); rug(b, 16, -20.5, 4.6, 5.2, [0.6, 0.65, 0.85]);
      // the upper floor (and so the ground floor's ceiling), with the stairwell left open over the stair
      const SW = { x0: -5.35, x1: -3.15, z0: -25.6, z1: -18.6 };
      const slab = (x0, x1, z0, z1) => { b.box('plaster', x1 - x0, U0 - H1, z1 - z0, (x0 + x1) / 2, (H1 + U0) / 2, (z0 + z1) / 2, { ch: 0, col: 0.92 });
        const cx0 = Math.max(x0, W + T / 2), cx1 = Math.min(x1, E - T / 2), cz0 = Math.max(z0, N + T / 2), cz1 = Math.min(z1, S - T / 2);
        b.box('plaster_in', cx1 - cx0, 0.02, cz1 - cz0, (cx0 + cx1) / 2, H1 - 0.01, (cz0 + cz1) / 2, { ch: 0, col: 1 });      // the ceiling of the rooms below
        b.col((x0 + x1) / 2, (H1 + U0) / 2, (z0 + z1) / 2, x1 - x0, U0 - H1, z1 - z0, 'stone'); };
      slab(-20, SW.x0, -30, -14); slab(SW.x1, 20, -30, -14); slab(SW.x0, SW.x1, -30, SW.z0); slab(SW.x0, SW.x1, SW.z1, -14);
      for (let i = 0; i < 9; i++) b.box('plaster_in', 39, 0.12, 0.12, 0, H1 - 0.06, -29.4 + i * 1.85, { ch: 0, col: 0.85 });      // ceiling ribs (mouldings)
      // --- the upper storey: a shell. Every window is a hole; most have glass (some lit), the ones men are posted at are open
      const OPEN = { 's-10.8': 1, 's10.8': 1, 's0': 1, 'e-26': 1 }, LIT = { 's-18': 1, 's7.2': 1, 'n-7.2': 1, 'n14.4': 1, 'n-18': 1, 'w-22': 1 };
      const up = (side) => (u) => OPEN[side + u] ? null : (LIT[side + u] ? 'window_lit' : 'glass');
      const uw = (u) => [u, 1.3, USILL, UTOP];
      wall(b, 'x', S, -20, 20, BAYS.map(uw).concat([[0, 1.5, 0, UTOP + 0.15]]), { y0: U0, top: H2, out: 1, pane: (u) => (u === 0 ? null : up('s')(u)) });
      wall(b, 'x', N, -20, 20, BAYS.concat([0]).map(uw), { y0: U0, top: H2, out: -1, pane: up('n') });
      wall(b, 'z', W, -30, -14, [-26, -22, -18].map(uw), { y0: U0, top: H2, out: -1, pane: up('w') });
      wall(b, 'z', E, -30, -14, [-26, -22, -18].map(uw), { y0: U0, top: H2, out: 1, pane: up('e') });
      b.box('plaster', 39, 0.1, 15, 0, H2 - 0.05, -22, { ch: 0, col: 0.5 });      // the upper storey's ceiling (seen only through its windows)
      // where the windows are open, a dim room behind (a bare wall would read as daylight through the glass of the others)
      b.box('planks_dark', 39, 0.04, 15, 0, U0 + 0.02, -22, { ch: 0, col: 0.5 });
      // --- the outside: base course, the band at the upper floor, the cornice, quoins at the corners, pilasters round the centre
      const band = (y0, y1, out, col, gaps) => { for (const [ax, c, a0, a1, s] of [['x', S, -20 - out, 20 + out, 1], ['x', N, -20 - out, 20 + out, -1], ['z', W, -30, -14, -1], ['z', E, -30, -14, 1]]) {
        const segs = []; let at = a0; for (const g of (gaps || []).filter((q) => q[0] === ax && q[1] === c)) { segs.push([at, g[2]]); at = g[3]; } segs.push([at, a1]);
        for (const sg of segs) { const l = sg[1] - sg[0], m = (sg[0] + sg[1]) / 2, off = c + s * (T / 2 + out / 2);
          if (ax === 'x') b.box('stone', l, y1 - y0, out, m, (y0 + y1) / 2, off, { ch: 0.02, col: col }); else b.box('stone', out, y1 - y0, l, off, (y0 + y1) / 2, m, { ch: 0.02, col: col }); } } };
      band(0, 0.55, 0.08, 0.8, [['x', S, -1.25, 1.25], ['x', N, -18.25, -15.75], ['z', E, -21.25, -18.75]]);
      band(H1 - 0.06, U0 + 0.06, 0.1, 1.15); band(H2 - 0.1, H2 + 0.25, 0.22, 1.1); band(H2 + 0.25, H2 + 0.5, 0.38, 1.2);
      for (const [cx, cz] of [[-20, -30], [20, -30], [-20, -14], [20, -14]]) for (let k = 0; k < 16; k++) { const y = 0.55 + k * 0.46, l = k % 2 ? 0.5 : 0.9, sx = Math.sign(cx), sz = Math.sign(cz + 22);
        b.box('stone', l, 0.42, 0.06, cx - sx * (l / 2 - 0.03), y + 0.21, cz + sz * 0.03, { ch: 0.02, col: 1.22 }); b.box('stone', 0.06, 0.42, k % 2 ? 0.9 : 0.5, cx + sx * 0.03, y + 0.21, cz - sz * ((k % 2 ? 0.9 : 0.5) / 2 - 0.03), { ch: 0.02, col: 1.22 }); }
      for (const px of [-5.45, -1.85, 1.85, 5.45]) b.box('stone', 0.55, H2 - 0.65, 0.08, px, 0.55 + (H2 - 0.65) / 2, -13.96, { ch: 0.02, col: 1.12 });
      // the front door: its leaves open against the hall's wall, a lantern each side; the balcony over it
      for (const s of [-1, 1]) { b.box('walnut', 1.0, 3.0, 0.08, s * 1.5, 1.5, -14.66, { ch: 0.02, col: 0.6 }); for (let k = 0; k < 3; k++) b.box('walnut', 0.7, 0.75, 0.03, s * 1.5, 0.55 + k * 0.95, -14.71, { ch: 0.01, col: 0.75 }); }
      lantern(b, -1.75, 3.25, -14.0, 0, 1.6); lantern(b, 1.75, 3.25, -14.0, 0, 1.6); lantern(b, -12.6, 3.4, -14.0, 0, 1.3); lantern(b, 12.6, 3.4, -14.0, 0, 1.3);
      b.box('stone', 3.4, 0.16, 1.1, 0, U0 - 0.08, -13.45, { ch: 0.03, col: 1.15 }); b.col(0, U0 - 0.08, -13.45, 3.4, 0.16, 1.1, 'stone');
      for (const s of [-1, 1]) b.box('stone', 0.25, 0.5, 0.9, s * 1.3, U0 - 0.42, -13.5, { ch: 0.04, col: 1.1 });
      b.box('steel_dark', 3.3, 0.05, 0.05, 0, U0 + 0.95, -12.93, { ch: 0 }); for (const s of [-1, 1]) b.box('steel_dark', 0.05, 0.05, 1.0, s * 1.65, U0 + 0.95, -13.45, { ch: 0 });
      for (let i = 0; i < 17; i++) b.box('steel_dark', 0.025, 0.95, 0.025, -1.6 + i * 0.2, U0 + 0.47, -12.93, { ch: 0 });
      // --- the mansard: a steep slate slope with dormers, a low hip over it, the pediment over the centre, chimneys
      const RB = H2 + 0.5;
      b.add(hip(-20.3, 20.3, -30.3, -13.7, RB, RB + 3.0, 1.0), 'slate', null, 0.85); b.add(hip(-19.3, 19.3, -29.3, -14.7, RB + 3.0, RB + 4.3, 7.3), 'slate', null, 0.65);
      const dormer = (x, z, ry, lit) => { b.at(x, RB, z, ry);
        b.box('slate', 1.5, 1.95, 1.4, 0, 0.98, -0.7, { ch: 0.02, col: 0.75 }); b.box('stone', 1.3, 1.7, 0.1, 0, 0.95, 0.02, { ch: 0.02, col: 1.2 }); b.box(lit ? 'window_lit' : 'glass', 0.78, 1.15, 0.02, 0, 0.92, 0.075, { ch: 0 });
        b.box('stone', 0.06, 1.15, 0.03, 0, 0.92, 0.09, { ch: 0, col: 1.1 }); b.add(MO.extrude([[-0.9, 0], [0.9, 0], [0, 0.55]], 1.55), 'slate', xf(0, 1.92, -0.66), 0.8); b.at(); };
      for (const x of [-18, -14.4, -10.8, -7.2, 7.2, 10.8, 14.4, 18]) { dormer(x, -13.85, 0, x === 10.8 || x === -14.4); dormer(x, -30.15, PI, x === -7.2); }
      for (const z of [-25, -19]) { dormer(20.15, z, PI / 2, false); dormer(-20.15, z, -PI / 2, z === -19); }
      b.add(MO.extrude([[-6, 0], [6, 0], [0, 1.9]], 0.7), 'stone', xf(0, RB, -14.05), 1.12);
      for (const s of [-1, 1]) b.box('stone', 6.45, 0.22, 0.85, s * 2.95, RB + 0.95, -14.0, { ch: 0.03, col: 1.2, rz: -s * Math.atan2(1.9, 6) });
      b.cyl('stone', 0.6, 0.6, 0.12, 0, RB + 0.8, -13.68, { rx: PI / 2, seg: 20, col: 1.25 }); b.cyl('glass', 0.42, 0.42, 0.04, 0, RB + 0.8, -13.62, { rx: PI / 2, seg: 18 });
      for (const cx of [-13, -6, 6, 13]) { b.box('stone', 1.0, 3.6, 2.2, cx, RB + 3.4, -22, { ch: 0.04, col: 0.9 }); b.box('stone', 1.2, 0.16, 2.4, cx, RB + 5.25, -22, { ch: 0.03, col: 1.1 });
        for (const pz of [-22.6, -22, -21.4]) b.cyl('paint_red', 0.12, 0.15, 0.45, cx, RB + 5.55, pz, { seg: 8, col: 0.8 }); }
      PR.dry.push({ minX: -20.4, maxX: 20.4, minZ: -30.4, maxZ: -13.6, maxY: H2 });
      // --- the kitchen: the range under its hood, a long scrubbed table, the dresser, a counter, sacks and a lamp
      range(b, -19.4, -21.6, PI / 2); table(b, -15.6, -21, 0, 1.1, 2.8, 'planks'); dresser(b, -12.65, -23.3, -PI / 2);
      for (const [x, z, r] of [[-16.4, -22.2, PI / 2], [-14.8, -20.6, -PI / 2], [-16.4, -19.8, PI / 2]]) chair(b, x, z, r);
      table(b, -19.05, -28.25, PI / 2, 1.5, 0.6, 'planks', 0.9); b.box('concrete_in', 0.45, 0.18, 0.6, -19.05, 0.99, -28.5, { ch: 0.03, col: 1.5 });
      for (let i = 0; i < 3; i++) b.box('burlap', 0.5, 0.75, 0.38, -14.2 + i * 0.55, 0.38, -16.2 + (i % 2) * 0.12, { ch: 0.12, ry: i * 0.4 });
      PR.barrel(b, -13.5, -18.6);
      b.cyl('steel_dark', 0.006, 0.006, 1.0, -15.6, 3.7, -24.5, { seg: 4 }); b.cyl('paint_dark', 0.25, 0.05, 0.14, -15.6, 3.15, -24.5, { seg: 12, open: true }); b.sph('glow_warm', 0.05, -15.6, 3.1, -24.5, { seg: 6, seg2: 4 });
      PR.lights.push({ x: -15.6, y: 2.9, z: -24.5, c: [1, 0.56, 0.24], i: 1.9, d: 10 });
      // --- the corridor: sconces between the windows, chests and side tables against the walls (never more than 0.4 m deep, so
      //     the corridor's two rows of the path grid stay open), pictures
      for (const x of [-9, 9, 16.2]) { b.box('brass', 0.08, 0.3, 0.1, x, 2.5, -29.34, { ch: 0.02, col: 0.8 }); b.sph('glow_warm', 0.05, x, 2.72, -29.22, { seg: 6, seg2: 4 }); PR.lights.push({ x: x, y: 2.4, z: -28.6, c: [1, 0.58, 0.28], i: 1.5, d: 8 }); }
      for (const x of [-5, 1.8, 12.5]) { b.box('walnut', 1.3, 0.8, 0.38, x, 0.4, -29.18, { ch: 0.02, col: 0.85 }); b.col(x, 0.4, -29.18, 1.3, 0.8, 0.38, 'wood'); }
      for (const x of [-11, 5]) { b.box('paint_olive', 0.6, 0.4, 0.38, x, 0.2, -29.18, { ch: 0.02 }); b.box('paint_olive', 0.6, 0.4, 0.38, x + 0.65, 0.2, -29.18, { ch: 0.02, col: 0.85 }); b.col(x + 0.32, 0.2, -29.18, 1.25, 0.4, 0.38, 'wood'); }
      for (const x of [-11, -7, 7, 11, 18.2]) picture(b, 'x', CZ, x, 2.3, -1, 1.1, 0.8, rnd, 0.15);
      // --- the salon, now the officers' mess: the long table, chairs, the fireplace, a piano, armchairs by the windows
      table(b, -9, -21, 0, 1.2, 3.6, 'walnut');
      for (let i = 0; i < 4; i++) { chair(b, -9.95, -22.4 + i * 0.95, PI / 2, i === 2); chair(b, -8.05, -22.4 + i * 0.95, -PI / 2); }
      b.box('glass', 0.08, 0.3, 0.08, -9.2, 0.93, -21.6, { ch: 0.02 }); b.box('glass', 0.08, 0.3, 0.08, -8.8, 0.93, -20.3, { ch: 0.02 }); b.cyl('brass', 0.18, 0.12, 0.05, -9, 0.81, -21, { seg: 12 });
      fireplace(b, -12.35, -21, PI / 2); piano(b, -5.65, -24.6, -PI / 2); armchair(b, -7.2, -15.55, PI + 0.3); armchair(b, -11.1, -19.0, PI / 2 - 0.5);
      chandelier(b, -9, 3.3, -21, 1.1);
      for (const z of [-24.5, -20.5]) picture(b, 'z', -5.5, z, 2.4, -1, 1.2, 0.85, rnd, 0.15);
      // --- the hall: the stair up its west side, barricaded at its foot; a desk; sandbags inside the front door; the chandelier
      const NS = 24, rise = U0 / NS, run = (SW.z1 - SW.z0) / NS;
      for (let i = 0; i < NS; i++) b.box('stone', SW.x1 - SW.x0, (i + 1) * rise, run + 0.01, (SW.x0 + SW.x1) / 2, (i + 1) * rise / 2, SW.z1 - (i + 0.5) * run, { ch: 0.01, col: 1.1 });
      const RA = Math.atan2(U0, SW.z1 - SW.z0), RL = Math.hypot(U0, SW.z1 - SW.z0);
      b.box('walnut', 0.08, 0.1, RL, SW.x1 - 0.05, 0.95 + U0 / 2, (SW.z0 + SW.z1) / 2, { ch: 0.02, rx: RA });
      for (let i = 0; i < NS; i += 2) { const zc = SW.z1 - (i + 0.5) * run, yb = (i + 1) * rise; b.cyl('stone', 0.035, 0.045, 0.92, SW.x1 - 0.05, yb + 0.46, zc, { seg: 6, col: 1.2 }); }
      b.box('stone', 0.3, 1.3, 0.3, SW.x1 - 0.05, 0.65, SW.z1 + 0.05, { ch: 0.03, col: 1.25 });
      b.col((SW.x0 + SW.x1) / 2, 0.7, SW.z1 - 1, SW.x1 - SW.x0, 1.4, 2, 'stone'); b.col((SW.x0 + SW.x1) / 2, 1.5, SW.z1 - 3.25, SW.x1 - SW.x0, 3.0, 2.5, 'stone'); b.col((SW.x0 + SW.x1) / 2, 2.2, SW.z0 + 1.25, SW.x1 - SW.x0, 4.4, 2.5, 'stone');
      b.box('walnut', 2.1, 1.0, 0.6, -4.25, 1.0, -19.4, { ch: 0.03, col: 0.55, rz: 0.12 }); chair(b, -3.6, -18.8, 0.4, true); chair(b, -4.9, -18.9, -0.6, true);
      b.box('planks', 1.2, 0.06, 0.8, -4.3, 1.55, -19.9, { ch: 0.01, rx: 1.2, col: 0.7 });
      desk(b, 2.6, -22.5, PI); chair(b, 2.6, -23.4, PI); cabinets(b, 5.35, -20.5, -PI / 2, 2);
      PR.sandbags(b, -3.4, -15.6, -1.6, -15.6, 3); PR.sandbags(b, 1.6, -15.6, 3.4, -15.6, 3);
      chandelier(b, 0, 3.1, -21, 1.5);
      for (const z of [-24.5, -18.6]) picture(b, 'z', 5.5, z, 2.5, -1, 1.3, 0.9, rnd, 0.15);
      // --- the operations room: the map table under its lamp, clerks' desks, filing cabinets, a wall map
      mapTable(b, 9, -21.5, rnd); clerk(b, 11.6, -24.6, -PI / 2); clerk(b, 11.6, -20.6, -PI / 2); clerk(b, 6.4, -21.4, PI / 2); cabinets(b, 5.65, -25.2, PI / 2, 3);
      b.box('walnut', 0.04, 1.62, 2.72, 5.67, 2.25, -23.0, { ch: 0.01, col: 0.5 }); b.box('silk', 0.01, 1.5, 2.6, 5.695, 2.25, -23.0, { ch: 0, col: [1.25, 1.2, 0.95] });
      for (let i = 0; i < 9; i++) b.box(i % 2 ? 'paint_red' : 'paint_blue', 0.03, 0.05, 0.05, 5.71, 1.7 + rnd() * 1.1, -24.1 + rnd() * 2.2, { ch: 0, col: 1.5 });
      PR.crate(b, 11.7, 0, -15.1, 0.05, 0.62, 'paint_olive'); PR.crate(b, 11.7, 0.37, -15.1, -0.1, 0.55, 'planks');
      // --- the study: the general's desk, books, the fireplace, armchairs, and the safe (a target, below) by the east wall
      desk(b, 15.6, -20.6, 0); chair(b, 15.6, -21.6, 0); bookcase(b, 13.85, -26.15, 0, 2.3, rnd); bookcase(b, 18.2, -26.15, 0, 2.2, rnd);
      fireplace(b, 12.65, -22.6, PI / 2); armchair(b, 13.9, -24.3, PI / 2 + 0.5); armchair(b, 13.9, -18.6, PI / 2 - 0.6);
      b.cyl('walnut', 0.04, 0.06, 0.8, 18.4, 0.4, -16.4, { seg: 8 }); b.sph('silk', 0.28, 18.4, 1.0, -16.4, { seg: 14, seg2: 10, col: [1.0, 0.85, 0.6] });      // a globe
      chandelier(b, 16, 3.3, -21, 0.9);
      // --- the park wall: 2.6 m, with the breach in the north side, the main gate in the south, the back gate in the east
      const pwall = (x1, z1, x2, z2) => { const len = Math.hypot(x2 - x1, z2 - z1), a = Math.atan2(x2 - x1, z2 - z1), mx = (x1 + x2) / 2, mz = (z1 + z2) / 2;
        b.add(MO.chamferBox(0.6, 2.6, len + 0.6, 0.05), 'stone', xf(mx, 1.3, mz, 0, a, 0), 0.72); b.add(MO.chamferBox(0.8, 0.16, len + 0.7, 0.04), 'stone', xf(mx, 2.68, mz, 0, a, 0), 0.95);
        const n = Math.floor(len / 9); for (let i = 1; i < n; i++) { const u = i / n; b.add(MO.chamferBox(0.9, 2.5, 0.7, 0.04), 'stone', xf(x1 + (x2 - x1) * u, 1.25, z1 + (z2 - z1) * u, 0, a, 0), 0.68); }
        b.colSeg(x1, z1, x2, z2, 0.6, 0, 2.76, 'stone'); };
      pwall(-58, -64, -37.7, -64); pwall(-30.3, -64, 58, -64); pwall(-58, 62, -3.3, 62); pwall(3.3, 62, 58, 62);
      pwall(-58, -63.7, -58, 61.7); pwall(58, -63.7, 58, -22.3); pwall(58, -17.7, 58, 61.7);
      // the breach: the wall stepped down either side of the gap (each step solid), rubble, and the beech that brought it down
      for (const [x0, sd] of [[-37.4, 1], [-30.6, -1]]) for (let k = 0; k < 3; k++) { const xa = x0 + sd * k * 0.467, xm = xa + sd * 0.233, h = 2.0 - k * 0.65;
        b.box('stone', 0.467, h, 0.6, xm, h / 2, -64, { ch: 0.05, col: 0.72 }); b.col(xm, h / 2, -64, 0.467, h, 0.6, 'stone');
        for (let q = 0; q < 2; q++) b.box('stone', 0.3 + rnd() * 0.15, 0.18, 0.45, xm + (rnd() - 0.5) * 0.2, h + 0.06, -64 + (rnd() - 0.5) * 0.2, { ch: 0.05, rz: (rnd() - 0.5) * 0.6, ry: rnd() * 0.5, col: 0.7 }); }
      for (let k = 0; k < 16; k++) b.box('stone', 0.25 + rnd() * 0.4, 0.15 + rnd() * 0.15, 0.25 + rnd() * 0.4, -34 + (rnd() - 0.5) * 5, 0.06, -64 + (rnd() - 0.5) * 3.5, { ch: 0.05, ry: rnd() * 3, rx: rnd() * 0.4, col: 0.7 });
      b.add(MO.tube([[-21.8, 0.75, -72.7], [-26, 0.62, -69], [-30.4, 0.9, -65.3]], 0.4, 9), 'bark');
      b.add(MO.blob(3), 'mud', xf(-21.4, 0.95, -73.05, 0, -0.85, 0, 1.25, 1.15, 0.42), 1.3);      // the root plate, earth still in its roots
      for (const [dx, dy, dz] of [[-1.6, 1.3, 0.8], [-1.2, -0.3, 1.5], [-0.9, 1.6, -1.0], [-2.0, 0.6, -0.4]]) b.add(MO.tube([[-29.6, 0.85, -66], [-29.6 + dx * 0.6, 0.85 + dy * 0.6, -66 + dz * 0.6], [-29.6 + dx, 0.85 + dy, -66 + dz]], 0.08, 5), 'bark');
      b.colSeg(-21.8, -72.7, -30.4, -65.3, 0.8, 0, 1.2, 'wood');
      // the main gate's piers and open iron gates; the back gate's piers and its plank gate standing open
      for (const s of [-1, 1]) { b.box('stone', 0.95, 3.4, 0.95, s * 3.47, 1.7, 62, { ch: 0.04, col: 1.05 }); b.sph('stone', 0.32, s * 3.47, 3.75, 62, { seg: 10, seg2: 8, col: 1.15 }); b.col(s * 3.47, 1.7, 62, 0.95, 3.4, 0.95, 'stone');
        b.box('steel_dark', 0.05, 2.4, 2.6, s * 2.85, 1.3, 60.6, { ch: 0, ry: s * 0.25 }); }
      for (const s of [-1, 1]) { b.box('stone', 0.8, 3.0, 0.8, 58, 1.5, -20 + s * 2.4, { ch: 0.04, col: 1.0 }); b.col(58, 1.5, -20 + s * 2.4, 0.8, 3.0, 0.8, 'stone'); }
      b.box('planks_dark', 0.08, 2.2, 1.95, 59.3, 1.2, -22.6, { ch: 0.01, ry: 1.2 }); b.box('planks_dark', 0.08, 2.2, 1.95, 59.3, 1.2, -17.4, { ch: 0.01, ry: -1.2 });
      // --- the forecourt: the fountain, staff cars and a truck, sandbags by the front door
      b.add(MO.lathe([[3.1, 0], [3.2, 0.05], [3.2, 0.56], [3.0, 0.64], [2.85, 0.58], [2.85, 0.22], [0, 0.22]], 32), 'stone', xf(0, 0, -1), 1.1);
      b.cyl('glass', 2.86, 2.86, 0.02, 0, 0.44, -1, { seg: 32 });
      b.add(MO.lathe([[0.5, 0], [0.4, 0.2], [0.3, 0.5], [0.28, 1.4], [0.4, 1.5], [1.2, 1.62], [1.25, 1.75], [1.1, 1.78], [0.2, 1.7], [0.15, 2.2], [0.25, 2.35], [0, 2.5]], 20), 'stone', xf(0, 0.22, -1), 1.15);
      b.col(0, 0.35, -1, 5.6, 0.7, 5.6, 'stone'); b.col(0, 1.3, -1, 1.0, 2.6, 1.0, 'stone');
      car(b, -9.5, -6.5, 0.25, 'paint_field'); car(b, -13.4, -3.2, 0.32, 'paint_field'); PR.truck(b, 12.5, -3.5, -0.3, 'paint_field');
      PR.sandbags(b, -3.6, -12.3, -1.6, -12.3, 4); PR.sandbags(b, 1.6, -12.3, 3.6, -12.3, 4);
      PR.crates(b, 16.6, -10.8, 0.2, 3); PR.barrel(b, 17.8, -12.4); PR.barrel(b, 18.4, -11.8);
      // the drive: lime trees each side, lamps; the lodge by the gate
      for (const z of [17, 26, 35, 44, 53]) { PR.tree(b, -6.5, z, 0.95); PR.tree(b, 6.5, z, 0.95); }
      PR.lamp(b, 4.4, 21.2, -PI / 2, 3.4); PR.lamp(b, -4.4, 42.2, PI / 2, 3.4);
      PR.house(b, 12.5, 55.5, -PI / 2, 7, 5.5, { h: 5.0, mat: 'stone', shutter: 'paint_olive', lit: [3], chimneys: 1, door: 1 });
      // --- the terrace between the house and the stable yard: stone planters, a bench, jerrycans
      for (const z of [-24.5, -16.5]) { b.box('stone', 1.6, 0.85, 0.8, 24, 0.425, z, { ch: 0.04, col: 1.05 }); b.col(24, 0.425, z, 1.6, 0.85, 0.8, 'stone'); PR.bush(b, 0.55, 24, z, 0.3); }
      b.box('stone', 1.8, 0.1, 0.5, 21.2, 0.48, -26.6, { ch: 0.02, col: 1.1 }); for (const s of [-0.7, 0.7]) b.box('stone', 0.2, 0.44, 0.4, 21.2 + s, 0.22, -26.6, { ch: 0.02 });
      for (let i = 0; i < 4; i++) PR.jerry(b, 21 + i * 0.4, -13.9, 0.1 * i);
      // --- the stable yard. North: the stables, solid below, a loft above with its door over the middle (a man is posted in it)
      b.box('stone', 24, 3.0, 6, 40, 1.5, -29, { ch: 0.04, col: 0.85 }); b.col(40, 1.5, -29, 24, 3.0, 6, 'stone');
      wall(b, 'x', -26.25, 28, 52, [[40, 1.4, 0.5, 2.0]], { y0: 3.0, top: 5.2, th: 0.5, out: 1, col: 0.85 });
      b.box('planks_dark', 23, 0.04, 5, 40, 3.02, -29, { ch: 0, col: 0.6 }); for (const x of [37.6, 42.4]) b.add(MO.chamferBox(1.1, 0.48, 0.55, 0.07), 'burlap', xf(x, 3.28, -28.2, 0, 0.2, 0), [1.25, 1.1, 0.7]);
      wall(b, 'x', -31.75, 28, 52, [], { y0: 3.0, top: 5.2, th: 0.5, col: 0.85 }); wall(b, 'z', 28.25, -31.5, -26.5, [], { y0: 3.0, top: 5.2, th: 0.5, col: 0.85 }); wall(b, 'z', 51.75, -31.5, -26.5, [], { y0: 3.0, top: 5.2, th: 0.5, col: 0.85 });
      b.add(MO.extrude([[-3.5, 0], [3.5, 0], [0, 2.6]], 24.6), 'slate', xf(40, 5.2, -29, 0, PI / 2, 0), 0.8);
      for (const x of [31, 34.5, 45.5, 49]) { b.box('paint_olive', 1.3, 1.1, 0.08, x, 0.6, -25.97, { ch: 0.01, col: 0.8 }); b.box('paint_olive', 1.3, 0.9, 0.08, x, 1.75, -25.9, { ch: 0.01, col: 0.65, ry: 0.0 });
        b.box('stone', 1.6, 0.25, 0.14, x, 2.35, -25.96, { ch: 0.02, col: 1.2 }); }
      b.box('planks_dark', 0.2, 0.2, 1.6, 40, 5.45, -25.6, { ch: 0.02 }); b.cyl('steel_dark', 0.1, 0.1, 0.06, 40, 5.3, -24.95, { rx: PI / 2, seg: 10 });
      for (const s of [-1, 1]) b.box('planks_dark', 0.7, 1.4, 0.06, 40 + s * 1.05, 4.2, -25.86, { ch: 0.01, ry: s * 1.2 });
      // east: the coach house, its arch through to the back gate; big doors onto the yard
      b.box('stone', 6, 4.8, 4, 49, 2.4, -24, { ch: 0.04, col: 0.85 }); b.col(49, 2.4, -24, 6, 4.8, 4, 'stone');
      b.box('stone', 6, 4.8, 10, 49, 2.4, -13, { ch: 0.04, col: 0.85 }); b.col(49, 2.4, -13, 6, 4.8, 10, 'stone');
      b.box('stone', 6, 1.2, 4, 49, 4.2, -20, { ch: 0.04, col: 0.85 }); b.col(49, 4.2, -20, 6, 1.2, 4, 'stone');
      for (const s of [-1, 1]) b.box('stone', 6.1, 0.3, 0.3, 49, 3.5, -20 + s * 1.85, { ch: 0.03, col: 1.2 });
      b.add(MO.extrude([[-3.3, 0], [3.3, 0], [0, 2.2]], 18.4), 'slate', xf(49, 4.8, -17), 0.8);
      for (const z of [-25.9, -8.1]) b.add(MO.extrude([[-3, 0], [3, 0], [0, 2.0]], 0.3), 'stone', xf(49, 4.8, z), 0.85);
      for (const z of [-11, -15]) { b.box('planks_dark', 0.1, 3.0, 2.9, 45.96, 1.5, z, { ch: 0.01, col: 0.75 }); b.box('stone', 0.2, 0.35, 3.5, 45.95, 3.15, z, { ch: 0.02, col: 1.2 }); }
      b.box('planks_dark', 0.1, 3.0, 2.9, 45.96, 1.5, -24, { ch: 0.01, col: 0.75 });
      // south: the signals office, with the radio (a target, below) against its back wall; its door onto the yard
      const OC = [0.9, 0.9, 0.82];
      wall(b, 'x', -13.75, 28, 46, [DOOR(37), [31, 1.2, SILL, 2.3], [34, 1.2, SILL, 2.3], [40, 1.2, SILL, 2.3], [43, 1.2, SILL, 2.3]], { top: 3.4, th: 0.5, out: -1, skin: [[1, OC]], col: 0.85 });
      wall(b, 'x', -8.25, 28, 46, [[31, 1.2, SILL, 2.3], [43, 1.2, SILL, 2.3]], { top: 3.4, th: 0.5, out: 1, skin: [[-1, OC]], col: 0.85 });
      wall(b, 'z', 28.25, -13.5, -8.5, [], { top: 3.4, th: 0.5, skin: [[1, OC]], col: 0.85 }); wall(b, 'z', 45.75, -13.5, -8.5, [], { top: 3.4, th: 0.5, skin: [[-1, OC]], col: 0.85 });
      b.box('plaster', 18, 0.1, 6, 37, 3.35, -11, { ch: 0, col: 0.8 }); b.box('planks', 17, 0.04, 5, 37, 0.02, -11, { ch: 0, col: 0.7 });
      b.add(hip(27.75, 46.1, -14.25, -7.75, 3.4, 5.3, 3.2), 'slate', null, 0.8);
      PR.dry.push({ minX: 28, maxX: 46, minZ: -14, maxZ: -8, maxY: 3.4 });
      table(b, 31.2, -9.3, 0, 2.0, 0.8, 'planks'); b.box('paint_grey', 1.6, 0.9, 0.35, 31.2, 1.25, -9.1, { ch: 0.02, col: 0.7 });      // the switchboard
      for (let i = 0; i < 24; i++) b.cyl('brass', 0.015, 0.015, 0.02, 30.55 + (i % 8) * 0.18, 1.0 + Math.floor(i / 8) * 0.25, -8.92, { rx: PI / 2, seg: 5 });
      clerk(b, 43.2, -9.5, PI); cabinets(b, 45.5, -11.5, -PI / 2, 2); chair(b, 31.2, -10.1, PI);
      const ol = { x: 37, y: 2.9, z: -11.2, c: [1, 0.62, 0.3], i: 2.0, d: 10 }; PR.lights.push(ol);
      b.cyl('steel_dark', 0.006, 0.006, 0.4, 37, 3.1, -11.2, { seg: 4 }); b.cyl('paint_dark', 0.25, 0.05, 0.14, 37, 2.84, -11.2, { seg: 12, open: true }); b.sph('glow_warm', 0.05, 37, 2.8, -11.2, { seg: 6, seg2: 4 });
      PR.lights.push({ x: 31.5, y: 2.6, z: -10.5, c: [1, 0.58, 0.26], i: 1.2, d: 7 });
      b.cyl('steel_dark', 0.05, 0.08, 9, 41, 7.9, -10.6, { seg: 6 }); for (const y of [9.5, 11.2]) b.box('steel_dark', 2.2, 0.05, 0.05, 41, y, -10.6, { ch: 0 });
      for (const [dx, dz] of [[-3, -3], [3, -3], [-3, 2.6], [3, 2.6]]) PR.wire(b, 41, 12, -10.6, 41 + dx, 4.6, -10.6 + dz, 0.15);
      // the yard's west wall, its gateway onto the terrace; the yard: a trough, a cart, a staff car, crates, a lamp
      for (const [z0, z1] of [[-26, -22], [-18, -14]]) { b.box('stone', 0.5, 2.8, z1 - z0, 28.25, 1.4, (z0 + z1) / 2, { ch: 0.04, col: 0.85 }); b.col(28.25, 1.4, (z0 + z1) / 2, 0.5, 2.8, z1 - z0, 'stone'); }
      for (const s of [-1, 1]) { b.box('stone', 0.8, 3.2, 0.8, 28.25, 1.6, -20 + s * 2.35, { ch: 0.04, col: 1.05 }); b.col(28.25, 1.6, -20 + s * 2.35, 0.8, 3.2, 0.8, 'stone'); }
      b.box('stone', 2.6, 0.7, 0.7, 31.4, 0.35, -24.9, { ch: 0.06, col: 0.9 }); b.box('glass', 2.3, 0.02, 0.45, 31.4, 0.62, -24.9, { ch: 0 }); b.col(31.4, 0.35, -24.9, 2.6, 0.7, 0.7, 'stone');
      PR.cart(b, 43, -23.8, 0.4); car(b, 38.6, -23.4, PI / 2 + 0.06, 'paint_field'); PR.crates(b, 44.4, -15.6, 0.3, 3); PR.barrel(b, 29.6, -15.4); PR.barrel(b, 30.3, -15.0);
      PR.haystack(b, 34.2, -25.2, 2); PR.lamp(b, 40.6, -14.9, PI, 3.4);
      // --- the lawn north of the house: the kitchen garden's walls, a greenhouse, the shed by the kitchen, cedars and oaks
      const kw = (x1, z1, x2, z2) => { const l = Math.hypot(x2 - x1, z2 - z1), mx = (x1 + x2) / 2, mz = (z1 + z2) / 2, a = Math.atan2(x2 - x1, z2 - z1);
        b.add(MO.chamferBox(0.4, 1.8, l + 0.4, 0.04), 'stone', xf(mx, 0.9, mz, 0, a, 0), 0.8); b.add(MO.chamferBox(0.55, 0.12, l + 0.5, 0.03), 'stone', xf(mx, 1.86, mz, 0, a, 0), 1.0); b.colSeg(x1, z1, x2, z2, 0.4, 0, 1.92, 'stone'); };
      kw(4, -58, 24, -58); kw(4, -57.6, 4, -52.2); kw(4, -49.8, 4, -44.4); kw(24, -57.6, 24, -44.4); kw(4, -44, 12.8, -44); kw(15.2, -44, 24, -44);
      for (let i = 0; i < 5; i++) b.box('mud', 12, 0.14, 1.1, 14, 0.07, -54 + i * 2.1, { ch: 0.05, col: 0.75 });
      b.box('glass', 10, 2.2, 2.2, 14, 1.1, -56.6, { ch: 0 }); b.add(MO.extrude([[-1.1, 0], [1.1, 0], [-1.1, 0.9]], 10), 'glass', xf(14, 2.2, -56.6, 0, PI / 2, 0));
      for (let i = 0; i <= 10; i++) b.box('steel_dark', 0.04, 2.2, 2.24, 9 + i, 1.1, -56.6, { ch: 0 }); b.col(14, 1.4, -56.6, 10, 2.8, 2.2, 'glass');
      shed(b, -27.5, -41, PI, 3.2, 2.4); PR.crates(b, -24.8, -40.2, 0.1, 2); for (let i = 0; i < 3; i++) b.cyl('planks_dark', 0.12, 0.12, 1.6, -29.8, 0.12 + i * 0.22, -42.5 + (i % 2) * 0.12, { rx: PI / 2, seg: 6, col: 0.8 });
      lantern(b, -18.6, 2.9, -30.0, PI, 1.4);
      for (const [x, z, s] of [[-47, -50, 1.25], [-22, -57, 1.1], [33, -47, 1.2], [47, -35, 1.15], [-52, -28, 1.1]]) PR.tree(b, x, z, s, false, 'pine');
      for (const [x, z, s] of [[42, -58, 1.0], [-6, -56, 0.95], [28, -38, 0.85], [-38, -36, 0.9]]) PR.tree(b, x, z, s);
      // --- the formal garden west of the forecourt: box hedges round four beds, gravel walks, an urn at the crossing
      const box = (x0, z0, x1, z1) => { b.box('hedge', x1 - x0, 0.9, z1 - z0, (x0 + x1) / 2, 0.45, (z0 + z1) / 2, { ch: 0.15, col: 0.8 }); b.col((x0 + x1) / 2, 0.45, (z0 + z1) / 2, x1 - x0, 0.9, z1 - z0, 'leaf'); };
      for (const [x0, x1] of [[-54, -43], [-37, -26]]) for (const [z0, z1] of [[-19, -3], [3, 19]]) { box(x0, z0, x1, z0 + 0.7); box(x0, z1 - 0.7, x1, z1); box(x0, z0 + 0.7, x0 + 0.7, z1 - 0.7); box(x1 - 0.7, z0 + 0.7, x1, z1 - 0.7);
        for (let k = 0; k < 3; k++) PR.bush(b, 0.6, (x0 + x1) / 2 + (k - 1) * 3.2, (z0 + z1) / 2, 0.35); }
      b.box('stone', 0.8, 1.0, 0.8, -40, 0.5, 0, { ch: 0.04, col: 1.15 }); b.add(MO.lathe([[0.15, 0], [0.4, 0.15], [0.45, 0.4], [0.3, 0.55], [0.35, 0.62], [0, 0.62]], 16), 'stone', xf(-40, 1.0, 0), 1.15); b.col(-40, 0.8, 0, 0.8, 1.6, 0.8, 'stone');
      for (const [x, z] of [[-55, -24], [-55, 24], [-25, 24]]) PR.tree(b, x, z, 1.0);
      // --- the huts in the south-east, and their vehicles
      PR.hut(b, 30, 31, 0, 9, 5, [0, 3]); PR.hut(b, 44, 31, 0, 9, 5, [1]); PR.hut(b, 37, 44, 0, 9, 5, [2]);
      PR.truck(b, 25, 42, 0.15, 'paint_field'); PR.truck(b, 48, 21, PI - 0.1, 'paint_field'); PR.lamp(b, 37.2, 24.5, 0, 3.2);
      // --- outside the park: the woods north (where you start), trees along the lane and the road, Marcel's car
      for (let k = 0; k < 30; k++) { const x = -64 + rnd() * 128, z = -76 + rnd() * 9; if (Math.abs(x - START.x) < 4.5 || (x > -38 && x < -18 && z > -75)) continue; PR.tree(b, x, z, 0.85 + rnd() * 0.35, false, 'woods'); }
      for (const z of [-58, -42, 0, 18, 40, 56]) PR.tree(b, 63.6, z, 0.9, false, 'field');
      for (const z of [-50, -20, 12, 44]) PR.tree(b, -62, z, 0.95, false, 'field');
      for (const x of [-50, -28, 26, 48]) PR.tree(b, x, 74, 1.0, false, 'field');
      car(b, 62.4, -19.4, PI, 'paint_dark', true);
      L.spawn = { x: START.x, z: START.z, yaw: PI };
      L.exit = { x: EXIT.x, z: EXIT.z };
      for (const s of SUP) for (let k = 0; k < 2; k++) b.box('paint_olive', 0.5, 0.26, 0.3, s.x + k * 0.06, 0.13 + k * 0.26, s.z, { ch: 0.02, ry: k * 0.2 });
      // --- the targets: the safe, the plans in it (not to be had until the safe is open), the radio; and, if you want
      //     them, the maps on the operations room's table
      const safeOpen = () => tg('S').destroyed;
      L.targets = [
        { id: 'S', label: 'Safe', kind: 'safe', later: (M) => phase(M.state_()) < 1, x: SAFE.x, z: SAFE.z, ry: -PI / 2, reach: 2.4, big: 0.7, verb: 'Hold to set the charge on the safe door', cp: { x: 13.5, z: -20.5, yaw: -PI / 2 } },
        { id: 'P', label: 'Plans', kind: 'papers', x: SAFE.x, z: SAFE.z, ry: -PI / 2, py: 0.52, reach: 2.3, instant: true, verb: 'Hold to take the plans', work: 'papers', doneMsg: 'Plans taken',
          locked: () => !safeOpen(), hidden: () => !safeOpen(), cp: { x: 18, z: -20, yaw: -PI / 2 } },
        { id: 'R', label: 'Radio', kind: 'radio', later: (M) => phase(M.state_()) < 3, x: 37, z: -9.0, ry: PI / 2, my: 2.2, light: ol, reach: 2.8, cp: { x: 37, z: -12, yaw: 0 } },
        { id: 'O', label: 'Maps', kind: 'papers', later: (M) => phase(M.state_()) !== 1, x: 9, z: -21.5, py: 0.9, flat: true, optional: true, instant: true, reach: 2.2, verb: 'Hold to take the maps', work: 'papers', doneMsg: 'Maps taken', cp: { x: 7.4, z: -21.5, yaw: -PI / 2 } }
      ];
      b.col(37, 0.9, -8.95, 2.3, 1.8, 0.6, 'metal');      // the radio's cabinets (the target has no collider of its own)
      // --- the soldiers (see PART)
      const post = (part, k, x, z, o) => { L.posts.push(Object.assign({ part: part, k: k, x: x, z: z }, part === 'lawn' ? { drowsy: 0.6 } : {}, o)); };      // (the lawn's five: Dunning says quietly, and kept low you have a chance of it)
      post('lawn', 'r', -33.5, -48.5, { face: -PI / 2, path: [[-44.5, -48.5], [-25.5, -48.5]] }); post('lawn', 'r', 14.5, -35.5, { path: [[14.5, -35.5], [-4.5, -35.5]], lag: 5 });
      post('lawn', 'r', -17.5, -32.5, { face: PI / 2 }); post('lawn', 'r', -27.5, -38.5, { face: -PI / 2 });      // (each looks along the house and away from the way in, so his back can be reached)
      post('lawn', 'r', 14.5, -42.5, { face: 0.3 });
      post('house', 'r', -17.5, -21.5, { face: 0 }); post('house', 's', -14.5, -25.5, { face: PI / 2 });
      post('house', 'r', -10.5, -27.5, { path: [[-10.5, -27.5], [17.5, -27.5]], lag: 3 });
      post('house', 's', -10.5, -23.5, { face: PI / 2 }); post('house', 'r', -7.5, -18.5, { face: -PI / 2 });
      post('house', 'r', 2.5, -17.5, { face: 0 }); post('house', 'r', 3.5, -24.5, { face: PI }); post('house', 's', -1.5, -27.5, { face: PI / 2 });
      post('house', 's', 7.5, -24.5, { face: PI / 2 }); post('house', 'r', 10.5, -19.5, { face: -PI / 2 }); post('house', 'r', 7.5, -18.5, { face: PI / 2 }); post('house', 'r', 10.5, -16.5, { face: PI });
      post('house', 'r', 14.5, -16.5, { face: PI / 2 }); post('house', 's', 17.5, -22.5, { face: -PI / 2 });
      post('front', 'r', -1.5, -11.5, { face: 0 }); post('front', 'r', -9.5, -10.5, { face: 0.4 }); post('front', 's', 6.5, 2.5, { face: PI });
      post('win', 'r', -10.8, -15.0, { face: 0, perch: U0 }); post('win', 'r', 10.8, -15.0, { face: 0, perch: U0 }); post('win', 'r', 0, -13.4, { face: 0, perch: U0 }); post('win', 'r', 19.0, -26, { face: PI / 2, perch: U0 });
      post('yard', 'r', 33.5, -20.5, { face: -PI / 2 }); post('yard', 'r', 41.5, -16.5, { face: PI / 2 }); post('yard', 's', 38.5, -11.5, { face: PI }); post('yard', 'r', 31.5, -11.5, { face: PI });
      post('yard', 'r', 49.5, -19.5, { face: -PI / 2 }); post('yard', 'r', 55.5, -18.5, { face: -PI / 2 });
      post('loft', 'r', 40, -27.0, { face: 0, perch: 3.0 });
      L.gates = [G_S, G_HUT, G_NE, G_W, G_E];

      // --- December 2026: the park has been shelled and fought over: a staff car burning in the drive, a lorry burnt out
      //     at the east end of the lawn, shell holes in the grounds, litter by the front (a stream of its own: PR.apart)
      PR.apart(8124, () => {
        PR.wreckCar(b, 2.5, 30, 0.15, { fire: true, fs: 1.2 }); PR.wreckTruck(b, 25, -45, 0.6, { mat: 'wreck' });
        for (const [cx, cz, r] of [[-45, -20, 1.5], [40, 20, 1.6], [-40, 40, 1.5], [30, 45, 1.4], [-24, 28, 1.3], [-48, -48, 1.4], [44, -50, 1.5], [-12, 48, 1.3], [48, 4, 1.3]]) PR.crater(b, cx, cz, r);
        PR.litter(b, 0, -8, 6, 16); PR.kit(b, 7, -9); PR.litter(b, 20, -40, 5, 10); PR.timber(b, 33, 8, 0.4, 2);
      });
      // --- second pass (December 2026): the lawn less bare to cross: a tree down, the rubble of a garden statue between the
      //     two patrols' beats, a garden wall knocked down at its west side, a car burnt out by the trees; and rubble on the
      //     forecourt. Clear of the way in (the breach to the kitchen door), the patrols' beats, the posts and the gates
      PR.wear.push({ minX: W - T / 2, maxX: E + T / 2, minZ: N - T / 2, maxZ: S + T / 2, wear: 0.55, burnt: 0, top: H2, seed: 0.47 });      // the house's wear (tex.js: grime, damp, stains, pocks; a headquarters, so not much of its plaster gone)
      PR.apart(8125, () => {
        PR.fallenTree(b, 5, -55, 0.3, 8, 1.1); PR.rubble(b, -2, -42, 1.0, { h: 0.8 }); PR.brokenWall(b, -36, -42, -36, -36, 1.3, { t: 0.45 });
        PR.wreckCar(b, -48, -56, 0.8, {}); PR.rubble(b, 31, -52, 0.9, { h: 0.7 });
        /* the quiet way in (23 December 2026): an old clipped walk from the breach to behind the man at the kitchen door. Kept
           low you are hidden along all of it from the two patrols and the lawn's sentries; upright you show over the top. */
        const clip = (x0, z0, x1, z1) => { const n = Math.max(1, Math.round((z1 - z0 + x1 - x0) / 3)), lz = z1 - z0 > x1 - x0; for (let k = 0; k < n; k++) { const u = lz ? (z1 - z0) / n : (x1 - x0) / n, h = 1.2 + ((k * 7) % 3) * 0.04;
            if (lz) b.box('hedge', x1 - x0, h, u + 0.05, (x0 + x1) / 2, h / 2, z0 + u * (k + 0.5), { ch: 0.12, col: 0.8 }); else b.box('hedge', u + 0.05, h, z1 - z0, x0 + u * (k + 0.5), h / 2, (z0 + z1) / 2, { ch: 0.12, col: 0.8 }); }
          b.col((x0 + x1) / 2, 0.6, (z0 + z1) / 2, x1 - x0, 1.2, z1 - z0, 'leaf'); };
        clip(-32, -54.4, -21.5, -53.6); clip(-22.3, -53.6, -21.5, -36.5); clip(-18.3, -57.5, -17.5, -36.5);
        PR.rubble(b, -14, -4, 0.9, { h: 0.7 }); PR.rubble(b, 14.5, -3, 0.9, { h: 0.7 });
      });
    },
    objective: (M) => { const i = phase(M.state_());
      if (i === 0) return { title: 'Get into the house by the kitchen door on the north side' };
      if (i === 1) return { title: 'Find the general\'s study at the east end and blow the safe', count: 'Objectives', done: M.done, total: 3 };
      if (i === 2) return { title: 'Take the plans from the safe', count: 'Objectives', done: M.done, total: 3 };
      if (i === 3) return { title: 'Blow up the radio in the stable yard', count: 'Objectives', done: M.done, total: 3 };
      return { title: 'Get to Marcel\'s car at the back gate' }; },
    exitWhen: (M) => phase(M.state_()) >= 4,
    marks: (M) => [
      { x: -17, z: -30.4, y: 2.6, label: MO.T('Kitchen door'), get hide() { return phase(M.state_()) !== 0; } }
    ].concat(SUP.map((s) => ({ x: s.x, z: s.z, y: 1.1, label: MO.T('Ammunition'), opt: true, ammo: true, get hide() { const i = phase(M.state_()); return i < s.ph[0] || i > s.ph[1]; } }))),
    shade: (x, z) => z < -64.4,      // the woods outside the wall: nobody on the lawn makes you out there (enemy.js). Until 24 December 2026 the first patrol saw you through the breach two to four seconds after you got control, before Dunning had said to keep low
    // until the safe goes up the men of the house and its front keep their posts: a call or a shot puts them on their guard and no
    // more (enemy.js), save for one a room away once you are in the house. A man who sees you himself still fights. Until 25
    // December 2026 each man shot on the lawn called the ones within 22 to 30 m, and the calls ran on through the walls until
    // most of the house was out there: up to 14 men on you at once
    stays: (s, x, z) => { const ph = phase(MO.mission.state_()); return (s.post.part === 'house' || s.post.part === 'front') && (ph === 0 || (ph === 1 && Math.hypot(s.x - x, s.z - z) > ROOM)); },
    skipPost: (p, st) => { const r = PART[p.part], i = phase(st); return !r || i < r[0] || i > r[1] || isDead(st, MO.level.posts.indexOf(p)); },
    intro: (M) => { M.say(WHO, 'They can\'t see you in these trees. Go through the breach when the patrol turns his back, then left. The old hedge walk runs to the kitchen door. Keep low in it, and take the man at the end from behind.', 9); },
    onBegin: (M, st) => {
      const P = MO.player, EN = MO.enemies, i = phase(st);
      if (godByMe) { P.god = false; godByMe = false; }
      st.phase = PH[i]; st.go = 0; rumbleT = 5;
      // Hale and Marsh are with you all the way
      const spot = (k) => MO.squad.near(k);
      ['Hale', 'Marsh'].forEach((n, k) => { const s = spot(k); MO.squad.add(n, s[0], s[1]); });
      for (const k in LATE) if (i >= LATE[k][0] && i <= LATE[k][1]) spawnPart(st, k, 12);
      if (i === 2) EN.wave(3, 1, [G_S, G_HUT]);
      if (i === 3) EN.wave(2, 1, [G_S, G_HUT]);
      if (i === 4) EN.wave(2, 2, [G_NE, G_HUT]);
    },
    onBlow: (M, t, st) => {
      const EN = MO.enemies, P = MO.player;
      if (t.id === 'S') { st.phase = 'alarm'; st.t = 0; M.alarm(t); for (const k in LATE) spawnPart(st, k, 12); EN.wave(3, 1, [G_S, G_HUT]);
        M.say(WHO, 'That has woken the whole house! Get the plans out of the safe, quick.', 4); }
      else if (t.id === 'P') { st.phase = 'yard'; st.t = 0; EN.wave(2, 1, [G_S, G_HUT]); MO.audio.play('objective', { vol: 0.7, delay: 0.6 });
        M.say(WHO, 'Got them! Now their radio, in the stable yard past the terrace. If they get a message out, every road will be shut before we are clear. Out by the study door!', 6.5); }
      else if (t.id === 'R') { st.phase = 'out'; EN.queue.length = 0; M.openExit(); EN.shout(t.x, t.z, 70, P.pos.x, P.pos.z); EN.wave(2, 2, [G_NE, G_HUT]); MO.hud.wave(MO.T('Reinforcements'));
        M.say(WHO, 'The radio is finished. Marcel is waiting outside the back gate: through the arch and out. Go!', 4.5); }
      else if (t.id === 'O') M.say(WHO, 'Their maps as well. Good: keep going.', 3);
    },
    update: (M, dt, st) => {
      const P = MO.player, p = P.pos, EN = MO.enemies, A = MO.audio, ph = phase(st);
      st.t = (st.t || 0) + dt;
      // --- seen in the park before you are inside: the alarm, and the huts turn out. The call reaches the men round you
      //     (30 m, as far as a man who spots you calls out), not the house: its men stay at their posts, so the fight in
      //     there is still room by room (a 60 m call from the breach used to bring the whole house out onto the lawn)
      if (ph === 0 && !st.alarm && EN.onYou > 0) { st.alarm = 1; A.play('alarm', { x: 30, y: 6, z: 30, vol: 0.7 }); EN.shout(p.x, p.z, 30, p.x, p.z); EN.fetch([G_HUT, G_W], () => EN.wave(2, 1, [G_HUT, G_W]));
        M.say(WHO, 'They have seen us! Never mind quiet now: into the house, fast.', 4); }
      // --- the lawn is held for you: past the first beat unseen, or three more of theirs down and nobody shooting, and you come back in
      //     at the breach (never among them) with those men still down and the alarm not raised a second time
      if (ph === 0 && P.alive && !EN.onYou) { const n = (st.dead || '').split(',').filter(Boolean).length; if (n >= (st.lawnN || 0) + 3 || (!st.lawnN && !n && !st.alarm && !st.past && p.z > -46)) { st.past = 1; st.lawnN = n; M.checkpoint({ x: START.x, z: START.z, yaw: PI }); } }
      // --- in (by the kitchen door, or any door)
      if (ph === 0 && inHouse(p.x, p.z)) { st.phase = 'house'; M.checkpoint(entry(p)); M.objective();
        M.say(WHO, st.alarm ? 'We are in. The corridor runs along the back of the house, all the way to the study at the far end.' : 'In, and not one of them knows it. The corridor runs along the back of the house to the study at the far end.', 5); }
      // --- half way: the hall
      if (ph === 1 && !st.mid && p.x > -5.3 && p.x < 5.3 && inHouse(p.x, p.z)) { st.mid = 1; M.checkpoint({ x: 0, z: -28, yaw: -PI / 2 });
        M.say(WHO, 'The hall. Their operations room is next, then the study.', 3.5); }
      if (ph === 1 && !st.safeSaid && Math.hypot(p.x - SAFE.x, p.z - SAFE.z) < 6) { st.safeSaid = 1; M.say(WHO, 'There is the safe. A charge on its door, then out of the room before it goes.', 4.5); }
      // --- the alarm: a second lot from the road a little after the first
      if (ph === 2 && !st.w2 && st.t > 30) { st.w2 = 1; EN.wave(2, 1, [G_S, G_W]); }
      if (ph === 3 && !st.yardSaid && p.x > 26) { st.yardSaid = 1; M.say(WHO, 'The signals office is on the far side of the yard. Watch the hayloft over the stables.', 4.5); }
      // --- ammunition (in the kitchen, on the terrace)
      for (const s of SUP) if (ph >= s.ph[0] && ph <= s.ph[1] && Math.hypot(s.x - p.x, s.z - p.z) < 1.7 && MO.weapon.restock()) { MO.hud.msg(MO.T('Ammunition restocked')); A.play('mag_in', { vol: 0.7, pitch: 0.85 }); }
      // --- the car
      if (ph === 4 && P.alive && !st.go && Math.hypot(EXIT.x - p.x, EXIT.z - p.z) < 2.8) { st.go = 2.5; if (!P.god) { P.god = true; godByMe = true; } M.say(DRV, 'In, in! Heads down. I know a way round their roadblocks.', 3); }
      if (st.go > 0) { st.go -= dt; if (st.go <= 0) { if (godByMe) { P.god = false; godByMe = false; } M.complete(); } }
    },
    ambient: (M, dt) => {      // the front: guns a long way off
      const P = MO.player; rumbleT -= dt;
      if (rumbleT <= 0) { rumbleT = 10 + Math.random() * 18; const a = Math.random() * PI - PI / 2; MO.audio.play('explosion_far', { x: P.pos.x + Math.sin(a) * 260, y: 40, z: P.pos.z + Math.cos(a) * 260, vol: 0.5, pitch: 0.55 + Math.random() * 0.2 }); }
    },
    cpLine: 'You go back in from your last checkpoint.', startLine: 'You go back in through the breach in the park wall.',
    doneLine: 'By noon the plans were across the Channel. When their counter-attack came two days later, our guns were waiting for it.'
  });
})();
