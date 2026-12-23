/* Slickwater: what is on the bare ground of a block. Every lot of a district listed in GROUND has a pattern drawn on it, and
   the lots in BLOCKS have one idea each: a boules pitch, a market, boats on trestles, desks somebody carried outside. An
   idea belongs to one district, so what is on the ground says where you are. All of it goes into the lot's own mesh
   (stream.js, the 'block' prop): not one more draw call.

     GROUND   { district: f(G) }: the pattern under everything, on every lot of the district (0.06 m up: under the bays, the
              paving round buildings and the named places, which are drawn over it)
     BLOCKS   { 'i,j': [idea, [x, z, w, d], ...] }: rectangles of open ground in world metres, 4.6 m from buildings (a car fits, and can turn out again), trees,
              bays, jobs, hidden things and the way to and from every ramp, with 4 m between them so that a car can get by.
              tests/blocks-check.js looks at all of that
     IDEAS    { idea: f(G, W, D, n) }: draws rectangle number n of a lot. Local metres from the middle of it, x along the longer side

   An idea is run twice: once at load for what is solid (G.wall, G.post) and where people may be (G.spot), and again each
   time stream.js builds the lot. It must not depend on anything but its own numbers, and what is solid must not depend on Low.
   Something lower than 1.1 m is solid to feet and wheels but not to eyes and cameras (box.low, city.js). */
(function () {
  'use strict';
  const SW = window.SW, C = SW.city, PI = Math.PI, CH = C.CH, RD = SW.TUNING.world.road, S = CH - RD;
  const Y0 = 0.06, Y1 = 0.1, Y2 = 0.12;                      // m: the pattern, an idea's own ground, lines on that

  const BLOCKS = {
    // ---- Old Quarter
    '0,2': ['laundry', [19, 248, 20, 15], [19, 276, 20, 9]],
    '1,2': ['market', [151.5, 234.5, 16.5, 18.5], [115, 220, 20, 12.5], [179, 234.5, 10, 18.5]],
    '2,2': ['garden', [234, 263.5, 9, 18.5], [211, 225, 20, 9], [254, 263.5, 7, 18.5]],
    '0,3': ['cafe', [19, 331, 20, 8], [19, 349, 20, 10], [19, 372, 20, 9]],
    '1,3': ['boules', [140, 316, 18, 15], [137, 344, 20, 12.5], [163, 330, 12, 18], [115, 330.5, 19, 8.5]],
    '2,3': ['laundry', [248.5, 344, 18.5, 16], [248.5, 364, 14.5, 17], [271, 344, 14, 16]],
    '0,4': ['garden', [57.5, 441.5, 18.5, 14.5], [57.5, 460, 14.5, 17], [80, 441.5, 13, 14.5]],
    '1,4': ['cafe', [115, 440, 20, 15], [139, 440, 11.5, 15], [115, 468, 20, 9], [139, 468, 20, 9]],
    '2,4': ['boules', [211, 466, 20, 11]],
    '0,5': ['fountain', [70.5, 520, 18.5, 20], [19, 520, 17, 17], [70, 544, 9, 20]],
    '1,5': ['market', [168, 508, 18, 14.5], [115, 508, 20, 13.5], [138, 564, 19, 9]],
    '2,5': ['laundry', [211, 520, 20, 17], [235, 520, 11.5, 17], [211, 562, 20, 11]],
    '0,6': ['boules', [48, 616, 20, 20], [72, 616, 20, 20], [62, 640, 17, 20], [19, 633.5, 17, 14.5]],
    '1,6': ['market', [115, 633, 20, 18], [139, 633, 20, 12.5], [163, 633, 20, 12]],
    '2,6': ['garden', [211, 632, 20, 16], [235, 616, 20, 15.5], [259, 616, 20, 15.5], [211, 658, 20, 11]],
    '0,7': ['cafe', [19, 700, 17, 13]],
    '2,7': ['boules', [263.5, 712, 18.5, 15.5], [263.5, 691, 18.5, 11]],
    '0,8': ['laundry', [72, 808, 18, 17], [42, 850, 19, 11], [65, 850, 20, 11]],
    '1,8': ['fountain', [154, 825.5, 18, 14.5], [154, 844, 14, 17], [176, 825.5, 13, 14.5]],
    '2,8': ['cafe', [235, 801, 19, 18], [226, 823, 16, 13.5], [262, 838, 18, 9]],
    '0,9': ['garden', [44, 946, 18, 11]],
    '1,9': ['market', [139, 892, 19, 20], [163, 883, 12, 20], [138, 916, 9, 18]],
    '2,9': ['fountain', [233.5, 920, 18.5, 16], [233.5, 946, 18.5, 11], [256, 946, 20, 11]],
    // ---- The Docks
    '0,0': ['boats', [52, 56, 20, 7], [79, 40, 14, 20], [52, 76, 20, 17]],
    '1,0': ['buoys', [115, 19, 20, 20], [115, 61, 20, 20], [139, 19, 13.5, 20], [139, 43, 13.5, 20]],
    '2,0': ['ropes', [249.5, 40, 18.5, 17], [249.5, 19, 14.5, 17]],
    '5,0': ['sail', [521, 19, 20, 20], [545, 40, 20, 20], [499, 43, 20, 20], [523, 64, 20, 20]],
    '6,0': ['pallets', [595, 56, 20, 16], [620, 47, 10, 20], [619, 71, 11, 20]],
    '7,0': ['ropes', [729.5, 47, 17, 20], [729.5, 71, 14.5, 20], [752, 56, 13, 16]],
    '8,0': ['berths', [825, 40, 7.5, 17], [825, 82, 7.5, 11]],
    '1,1': ['sail', [152.5, 115, 18.5, 20], [152.5, 157, 18.5, 20], [175, 115, 14, 20], [175, 157, 14, 20]],
    '2,1': ['pallets', [248, 115, 16, 20], [211, 151.5, 20, 7.5], [235, 151.5, 15, 7.5], [268, 136, 17, 17]],
    '4,1': ['boats', [403, 115, 20, 20], [456, 125, 18, 20], [427, 128.5, 20, 18.5], [403, 139, 20, 14]],
    '5,1': ['buoys', [521, 115, 20, 20], [545, 136, 20, 15], [499, 136, 18, 17], [521, 139, 20, 12]],
    '6,1': ['ropes', [613.5, 136, 18, 17], [627.5, 178, 12, 11]],
    '8,1': ['boats', [824, 115, 16, 20], [844, 136, 17, 14.5], [824, 139, 16, 11.5]],
    '9,1': ['berths', [916, 130, 20, 11], [916, 154, 20, 11], [940, 130, 17, 11], [916, 178, 20, 7]],
    // ---- Midtown
    '3,2': ['planters', [321, 230, 18, 17.5], [343, 232, 14, 15.5], [322, 211, 17, 15], [343, 211, 14, 11]],
    '4,2': ['desks', [441, 211, 15, 20], [425, 262.5, 13, 18.5], [403, 262.5, 11, 18.5], [467, 211, 10, 20]],
    '5,2': ['court', [499, 250, 20, 14], [499, 274, 20, 11]],
    '6,2': ['pool', [595, 232, 20, 14.5], [619, 211, 12, 20], [595, 211, 20, 11], [619, 235, 12, 11]],
    '3,3': ['chess', [307, 343.5, 20, 16.5], [331, 328, 20, 14.5]],
    '4,3': ['paper', [425, 307, 20, 20], [449, 328, 20, 15.5], [403, 328, 18, 15], [425, 331, 20, 12]],
    '5,3': ['planters', [499, 349, 20, 18], [499, 331.5, 20, 7.5]],
    '6,3': ['desks', [610, 307, 8, 20], [595, 358, 20, 9], [595, 321, 11, 7.5]],
    '3,4': ['pool', [345.5, 439.5, 18.5, 16.5], [344, 460, 16, 17], [368, 439.5, 13, 16.5]],
    '4,4': ['court', [440.5, 455.5, 15.5, 18.5], [425, 403, 20, 13], [467, 455.5, 10, 18.5]],
    '5,4': ['paper', [521, 456, 20, 18], [521, 403, 20, 13], [499, 456, 11, 18], [563, 455, 10, 19]],
    '6,4': ['planters', [647.5, 424, 18.5, 20], [595, 441.5, 20, 14.5], [646.5, 403, 18.5, 11], [595, 466, 20, 11]],
    '3,5': ['desks', [329, 536.5, 20, 18.5], [353, 535.5, 20, 16.5], [307, 536.5, 18, 15.5], [329, 559, 20, 14]],
    '4,5': ['planters', [441.5, 537, 18.5, 15], [441.5, 556, 14.5, 17], [464, 537, 13, 15]],
    '5,5': ['chess', [550.5, 520, 18.5, 20], [514, 537.5, 17, 18.5], [542, 544, 17, 20]]
  };

  // =====================================================================================================
  // the drawing kit
  // =====================================================================================================
  const NONE = {}; ['col', 'face', 'box'].forEach((k) => { NONE[k] = () => NONE; });
  /* Draws into three shapes: flat (ground, no shadow of its own), solid, and near (small things, High only, close by).
     ax, az: the middle of the rectangle in the lot's own metres; swap: its longer side runs along z. */
  function Kit(low, out, ax, az, swap, seed) {
    const G = { low: low }; let B = null, layer = 'solid';
    const at = (p) => (swap ? [ax + p[2], p[1], az + p[0]] : [ax + p[0], p[1], az + p[2]]), b = () => { B = out[layer]; return B; };
    let n = 0; G.rnd = () => SW.hash2(seed * 1.7 + 3.1, ++n * 0.37 + seed);
    G.on = (l) => { layer = l; return G; };                  // which of the three what follows goes into
    G.col = (key, m, surf) => { for (const k in out) out[k].col(key, m, surf); return G; };
    G.face = (pts, o) => { b().face(pts.map(at), at(o)); return G; };
    G.box = (x0, y0, z0, x1, y1, z1, skip) => {
      if (!swap) b().box(ax + x0, y0, az + z0, ax + x1, y1, az + z1, skip);
      else b().box(ax + z0, y0, az + x0, ax + z1, y1, az + x1, skip && skip.replace(/[lrbf]/g, (c) => ({ l: 'b', r: 'f', b: 'l', f: 'r' })[c])); return G;
    };
    G.flat = (x0, z0, x1, z1, y) => { const l = layer; layer = 'flat'; G.face([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], [0, -9, 0]); layer = l; return G; };
    G.poly = (pts, y) => { const l = layer; layer = 'flat'; for (let i = 1; i < pts.length - 1; i += 2) G.face([pts[0], pts[i], pts[i + 1]].concat(i + 2 < pts.length ? [pts[i + 2]] : []).map((q) => [q[0], y, q[1]]), [0, -9, 0]); layer = l; return G; };
    G.ring = (x0, z0, x1, z1, w, y) => G.flat(x0, z0, x1, z0 + w, y).flat(x0, z1 - w, x1, z1, y).flat(x0, z0 + w, x0 + w, z1 - w, y).flat(x1 - w, z0 + w, x1, z1 - w, y);      // an outline
    /* A turned shape: rings of [radius, height] from the bottom up; colour(k): the colour of side k. A last radius of 0 closes it. */
    G.turn = (x, z, rings, sides, colour) => {
      const p = (r, k) => { const a = (k + 0.5) * PI * 2 / sides; return [x + Math.sin(a) * r[0], r[1], z + Math.cos(a) * r[0]]; };
      for (let i = 0; i < rings.length - 1; i++) { const a = rings[i], c = rings[i + 1], o = a[1] === c[1] ? [x, a[1] - 5, z] : [x, (a[1] + c[1]) / 2, z]; for (let k = 0; k < sides; k++) { if (colour) colour(k); G.face(c[0] < 0.01 ? [p(a, k), p(a, k + 1), p(c, k)] : a[0] < 0.01 ? [p(a, k), p(c, k + 1), p(c, k)] : [p(a, k), p(a, k + 1), p(c, k + 1), p(c, k)], o); } }
      return G;
    };
    G.pole = (x, z, r, y0, y1) => (G.low ? G.turn(x, z, [[r * 1.3, y0], [r * 1.3, y1]], 3) : G.box(x - r, y0, z - r, x + r, y1, z + r, 'du'));
    G.disc = (x, z, r, sides, y) => { const o = []; for (let k = 0; k < sides; k++) { const a = (k + 0.5) * PI * 2 / sides; o.push([x + Math.sin(a) * r, z + Math.cos(a) * r]); } return G.poly(o, y); };
    /* A line across the whole lot at c (along x, or along z), w wide, left out where a building is close: a stub of it between a
       wall and the pavement looks like a mistake. */
    G.line = (c, w, alongX, y) => {
      const open = (u) => !G.ch.buildings.some((b) => { const x = G.ch.x + ax + (alongX ? u : c), z = G.ch.z + az + (alongX ? c : u); return x > b.x0 - 4 && x < b.x1 + 4 && z > b.z0 - 4 && z < b.z1 + 4; });
      let from = null; for (let u = -39; u <= 41; u += 2) { const ok = u < 40 && open(u); if (ok && from === null) from = u - 1; if (!ok && from !== null) { if (u - 1 - from > 5) { if (alongX) G.flat(from, c - w / 2, u - 1, c + w / 2, y); else G.flat(c - w / 2, from, c + w / 2, u - 1, y); } from = null; } } return G;
    };
    G.wall = (x0, z0, x1, z1, h) => { const p = at([x0, 0, z0]), q = at([x1, 0, z1]); G.sink.boxes.push({ x0: Math.min(p[0], q[0]), z0: Math.min(p[2], q[2]), x1: Math.max(p[0], q[0]), z1: Math.max(p[2], q[2]), h: h, low: h < 1.1 }); return G; };
    G.post = (x, z, r) => { const p = at([x, 0, z]); G.sink.circles.push({ x: p[0], z: p[2], r: r }); return G; };
    G.spot = (x, z, dx, dz, sit) => { const p = at([x, 0, z]); G.sink.spots.push({ x: p[0], z: p[2], yaw: swap ? Math.atan2(dz, dx) : Math.atan2(dx, dz), sit: !!sit }); return G; };      // (dx, dz): the way they look
    G.bench = (x, z, dz) => {                                // along x, looking the way dz points
      G.col('brick', 0.6).box(x - 0.95, 0.36, z - 0.24, x + 0.95, 0.46, z + 0.24, '').box(x - 0.95, 0.46, z - dz * 0.24 - 0.04, x + 0.95, 0.88, z - dz * 0.24 + 0.04);
      G.col('ink', 1.6).box(x - 0.8, 0, z - 0.2, x - 0.68, 0.36, z + 0.2, 'du').box(x + 0.68, 0, z - 0.2, x + 0.8, 0.36, z + 0.2, 'du'); return G.wall(x - 0.95, z - 0.28, x + 0.95, z + 0.28, 0.9).spot(x - 0.4, z + dz * 0.1, 0, dz, true);
    };
    return G;
  }

  // =====================================================================================================
  // the ground of each district: G is centred on the lot, 40 m to every side
  // =====================================================================================================
  const GROUND = {
    /* Old Quarter: warm squares, every other one a shade redder, with bands of brick every ten metres. */
    oldtown(G) {
      const n = 8, m = G.low ? 8 : 16, s = S / m; G.col('wallB', 0.84, 'paving'); for (let i = 0; i < m; i++) for (let j = i & 1; j < m; j += 2) G.flat(-40 + i * s, -40 + j * s, -40 + (i + 1) * s, -40 + (j + 1) * s, Y0);
      G.col('brick', 0.95, 'paving'); for (let k = 1; k < n; k++) { const c = -40 + k * 10; G.line(c, 0.7, true, Y0 + 0.01).line(c, 0.7, false, Y0 + 0.01); }
    },
    /* The docks: poured concrete with tarred joints, oil stains, and the yellow line nobody stays behind. */
    docks(G) {
      G.col('roof', 0.62, 'asphalt'); for (let k = 0; k < (G.low ? 2 : 5); k++) { const x = -30 + G.rnd() * 60, z = -30 + G.rnd() * 60, r = 3 + G.rnd() * 5, a = G.rnd() * 3; G.poly([0, 1, 2, 3, 4, 5].map((i) => { const t = a + i * PI / 3, q = r * (0.65 + G.rnd() * 0.5); return [x + Math.sin(t) * q, z + Math.cos(t) * q]; }), Y0); }
      G.col('steel', 0.95, 'paving'); for (let i = 0; i < 4; i++) for (let j = i & 1; j < 4; j += 2) G.flat(-40 + i * 20, -40 + j * 20, -20 + i * 20, -20 + j * 20, Y0 - 0.01);
      G.col('ink', 2.4); for (let k = 1; k < 8; k++) { const c = -40 + k * 10; G.line(c, 0.32, true, Y0 + 0.01).line(c, 0.32, false, Y0 + 0.01); }
      G.col('carE', 0.95, 'marking').ring(-37.6, -37.6, 37.6, 37.6, 0.35, Y0 + 0.015);
    },
    /* Midtown: long bands of dark granite in pale stone, along the street on one block and across it on the next. */
    downtown(G, i, j) {
      const x = (i + j) & 1; G.col('steel', 0.72, 'paving'); for (let k = 0; k < 12; k++) { const a = -40 + (k + 0.25) * S / 12; if (x) G.flat(a, -40, a + 3.2, 40, Y0); else G.flat(-40, a, 40, a + 3.2, Y0); }
      G.col('ink', 2.2, 'paving'); for (let k = -1; k < 2; k++) { const a = k * 20; G.line(a, 0.5, !!x, Y0 + 0.01); }
    }
  };

  // =====================================================================================================
  // the ideas
  // =====================================================================================================
  const each = (n, gap, f) => { for (let k = 0; k < n; k++) f((k - (n - 1) / 2) * gap, k); };
  const IDEAS = {
    // ---- Old Quarter
    boules(G, W, D) {
      const n = D > 13 ? 2 : 1, L = Math.min(W - 1, 16) / 2;
      each(n, 8, (z, k) => {
        G.col('pntCopper', 1.25, 'sand').flat(-L, z - 1.9, L, z + 1.9, Y1); G.col('paper', 0.95).flat(-L + 1.6, z - 1.9, -L + 1.72, z + 1.9, Y2).flat(L - 1.72, z - 1.9, L - 1.6, z + 1.9, Y2);
        G.col('brick', 0.55); for (const e of [-1, 1]) G.box(-L - 0.15, 0, z + e * 1.98 - 0.1, L + 0.15, 0.2, z + e * 1.98 + 0.1).box(e * (L + 0.05) - 0.1, 0, z - 1.88, e * (L + 0.05) + 0.1, 0.2, z + 1.88);
        const bx = (k ? 1 : -1) * L * 0.45; G.on('near'); G.col('carE', 1.1).turn(bx, z + 0.1, [[0.05, 0.1], [0.05, 0.19], [0, 0.2]], 5); for (let q = 0; q < 6; q++) { G.col(q & 1 ? 'carB' : 'steel', q & 1 ? 1 : 0.8, 'metal'); const x = bx + (G.rnd() - 0.5) * 3, y = z + (G.rnd() - 0.5) * 2.4; G.turn(x, y, [[0.05, 0.1], [0.14, 0.2], [0.05, 0.32], [0, 0.33]], 6); } G.on('solid');
        G.bench(-L * 0.45, z + 2.9 * (k ? 1 : -1), k ? -1 : 1); G.spot(L * 0.3 + k, z + 2.7 * (k ? 1 : -1), -0.4, k ? -1 : 1).spot(L * 0.3 + k + 1.1, z + 2.8 * (k ? 1 : -1), -0.8, k ? -0.4 : 0.4);
      });
    },
    market(G, W, D, n) {
      const nx = Math.max(1, Math.floor((W + 1.6) / 5.4)), nz = D > 12 ? 2 : 1, tops = ['carA', 'carB', 'carE', 'ok'], stripes = G.low ? 3 : 7;
      G.col('wallD', 0.95, 'paving').flat(-W / 2 + 0.3, -D / 2 + 0.3, W / 2 - 0.3, D / 2 - 0.3, Y1); G.col('sand', 1.05, 'paving'); for (let k = 0, q = Math.floor(W / 2.4); k < q; k += 2) G.flat(-W / 2 + 0.3 + k * 2.4, -D / 2 + 0.3, Math.min(W / 2 - 0.3, -W / 2 + 0.3 + (k + 1) * 2.4), D / 2 - 0.3, Y1 + 0.01);
      each(nz, 8.4, (z, r) => each(nx, 5.4, (x, c) => {
        const key = tops[(n * 2 + r + c) % 4], f = r && nz > 1 ? -1 : 1, z0 = z - f * 0.9, z1 = z + f * 1.1;      // f: the way the counter faces: into the lane between the rows
        G.col('wallB', 0.8).box(x - 1.6, 0, Math.min(z, z + f * 0.9), x + 1.6, 0.92, Math.max(z, z + f * 0.9)).wall(x - 1.65, z - 0.05, x + 1.65, z + f * 0.95, 0.92);
        for (let s = 0; s < stripes; s++) { G.col(s & 1 ? 'wallF' : key, 1); const a = x - 1.9 + s * 3.8 / stripes, b = a + 3.8 / stripes; for (const o of [[x, -9, z], [x, 9, z]]) G.face([[a, 2.75, z0], [b, 2.75, z0], [b, 2.25, z1 + f * 0.3], [a, 2.25, z1 + f * 0.3]], o); G.face([[a, 2.25, z1 + f * 0.3], [b, 2.25, z1 + f * 0.3], [b, 1.98, z1 + f * 0.3], [a, 1.98, z1 + f * 0.3]], [x, 2, z]); }
        G.col('ink', 1.8); for (const e of [-1, 1]) { if (!G.low) G.pole(x + e * 1.75, z0, 0.05, 0, 2.75); G.pole(x + e * 1.75, z1, 0.05, 0, 2.3).post(x + e * 1.75, z1, 0.08); }
        const goods = ['carA', 'carE', 'ok', 'pntPlum', 'pntCoral', 'grass'];
        if (G.low) G.col(goods[(r + c * 2 + n) % 6], 1).box(x - 1.4, 0.92, Math.min(z + f * 0.15, z + f * 0.75), x + 1.4, 1.12, Math.max(z + f * 0.15, z + f * 0.75));
        else each(3, 1.02, (u, k) => { G.col('brick', 0.7).box(x + u - 0.46, 0.92, z + f * 0.45 - 0.36, x + u + 0.46, 1.06, z + f * 0.45 + 0.36); G.col(goods[(r + c * 2 + n + k) % 6], 1.05); G.on('near'); for (let i = 0; i < 6; i++) { const gx = x + u - 0.29 + (i % 3) * 0.29, gz = z + f * 0.45 - 0.16 + (i > 2 ? 0.32 : 0); G.turn(gx, gz, [[0.07, 1.04], [0.14, 1.14], [0.07, 1.25], [0, 1.26]], 5); } G.on('solid'); });
        G.spot(x + 0.5, z - f * 0.45, 0, f); if (c === n % nx) G.spot(x - 0.6, z + f * 1.75, 0, -f);
      }));
    },
    laundry(G, W, D, n) {
      const rows = Math.max(1, Math.floor(D / 5)), L = Math.min(W - 1.5, 15) / 2, cloth = ['wallF', 'carA', 'wallE', 'carE', 'wallF', 'clothB', 'accent'];
      each(rows, 5, (z, r) => {
        G.col('curb', 0.9, 'paving').flat(-L - 0.6, z - 1.1, L + 0.6, z + 1.1, Y1);
        for (const e of [-1, 1]) { G.col('wallB', 0.7).pole(e * L, z, 0.08, 0, 2.7).box(e * L - 0.06, 2.45, z - 0.7, e * L + 0.06, 2.57, z + 0.7, '').post(e * L, z, 0.12); }
        for (const o of G.low ? [0] : [-0.6, 0.6]) G.col('ink', 2).box(-L, 2.55, z + o - 0.012, L, 2.58, z + o + 0.012, G.low ? 'dulr' : 'lr');
        let x = -L + 0.7, k = r * 3 + n; while (x < L - 1.2) {
          const w = [1.9, 0.75, 1.5, 0.6][k % 4], h = [1.55, 0.9, 1.2, 1.0][k % 4], o = G.low ? 0 : k & 1 ? -0.6 : 0.6, s = (G.rnd() - 0.5) * 0.5; G.col(cloth[(k * 3 + n) % 7], 1);
          for (const e of [-9, 9]) G.face([[x, 2.56, z + o], [x + w, 2.56, z + o], [x + w, 2.56 - h, z + o + s], [x, 2.56 - h, z + o + s * 0.6]], [x, 2, z + o + e]);
          if (w < 0.8 && !G.low) for (const e of [-9, 9]) G.face([[x - 0.22, 2.56, z + o], [x + w + 0.22, 2.56, z + o], [x + w + 0.18, 2.26, z + o + s * 0.2], [x - 0.18, 2.26, z + o + s * 0.2]], [x, 2, z + o + e]);      // sleeves
          x += w + 0.45 + G.rnd() * 0.8; k++;
        }
        G.col('pntCopper', 1.2).turn(L * 0.5, z + 1.6, [[0.3, 0], [0.42, 0.42], [0, 0.36]], 6).post(L * 0.5, z + 1.6, 0.4); if (r === 0) G.spot(L * 0.5 - 0.9, z + 1.5, 0, -1);
      });
    },
    cafe(G, W, D, n) {
      const nx = Math.max(1, Math.floor(W / 5)), nz = Math.max(1, Math.floor(D / 5.2)), sides = G.low ? 6 : 8;
      G.col('wallB', 0.9, 'paving').flat(-W / 2 + 0.2, -D / 2 + 0.2, W / 2 - 0.2, D / 2 - 0.2, Y1); G.col('carB', 0.75, 'paving').ring(-W / 2 + 0.6, -D / 2 + 0.6, W / 2 - 0.6, D / 2 - 0.6, 0.35, Y2);
      each(nz, 5.2, (z, r) => each(nx, 5, (x, c) => {
        const key = ['carA', 'carB', 'carE'][(r + c + n) % 3]; G.col('wallF', 1).turn(x, z, G.low ? [[0.62, 0.7], [0, 0.78]] : [[0.62, 0.7], [0.62, 0.77], [0, 0.77]], sides); G.col('ink', 1.8).pole(x, z, 0.05, 0, 2.3).post(x, z, 0.6);
        G.turn(x, z, [[1.75, 2.1], [0, 2.85]], sides, (k) => G.col(k & 1 ? 'wallF' : key, 1)); if (!G.low) G.turn(x, z, [[0, 2.8], [1.75, 2.1]], sides, (k) => G.col(k & 1 ? 'wallF' : key, 0.62));
        for (let k = 0; k < 3; k++) { const a = k * PI * 2 / 3 + r + c * 0.8, sx = x + Math.sin(a) * 1.15, sz = z + Math.cos(a) * 1.15; G.col(key, 0.8); if (G.low) G.turn(sx, sz, [[0.26, 0], [0.26, 0.47], [0, 0.47]], 3); else G.box(sx - 0.2, 0.4, sz - 0.2, sx + 0.2, 0.47, sz + 0.2, ''); G.on('near'); G.col('ink', 1.8).box(sx - 0.15, 0, sz - 0.15, sx + 0.15, 0.4, sz + 0.15, 'du'); G.on('solid'); if (k < 2) G.spot(sx, sz, x - sx, z - sz, true); }
        G.on('near'); G.col('paper', 1).box(x - 0.3, 0.77, z - 0.25, x - 0.16, 0.9, z - 0.11).box(x + 0.14, 0.77, z + 0.1, x + 0.28, 0.9, z + 0.24); G.on('solid');
      }));
    },
    fountain(G, W, D, n) {
      if (n) {                                               // the smaller squares round it: a tree in a tub with a seat all the way round
        G.col('wallF', 0.85, 'paving').disc(0, 0, D / 2 - 0.4, 8, Y1); G.col('brick', 0.95, 'sand').disc(0, 0, D / 2 - 1.6, 8, Y1 + 0.01); G.col('curb', 1.15, 'paving').turn(0, 0, [[1.9, 0], [1.9, 0.45], [1.3, 0.45], [1.3, 0.75], [1.1, 0.75]], 8).post(0, 0, 1.9); G.col('grass', 0.75, 'grass').turn(0, 0, [[1.1, 0.68], [0, 0.7]], 8);
        G.col('wallB', 0.5).box(-0.14, 0.6, -0.14, 0.14, 2.4, 0.14, 'du'); G.col('ok', 0.5, 'leaf').turn(0, 0, [[0.5, 2.1], [1.6, 2.9], [1.35, 4], [0, 4.7]], G.low ? 6 : 8); G.spot(0.3, 1.65, 0, 1, true).spot(-1.6, -0.4, -1, 0, true); return;
      }
      const R = D / 2; G.turn(0, 0, [[R - 0.3, Y1], [3.6, Y1]], 16, (k) => G.col(k & 1 ? 'wallF' : 'pntCopper', k & 1 ? 0.95 : 1.15, 'paving'));
      G.col('curb', 1.2, 'paving').turn(0, 0, [[3.4, 0], [3.4, 0.6], [2.95, 0.6], [2.95, 0.4]], 8).post(0, 0, 3.4); G.col('sea', 1.5, 'water').turn(0, 0, [[2.95, 0.46], [0, 0.46]], 8);
      G.col('curb', 1.05, 'paving').turn(0, 0, [[0.55, 0.4], [0.4, 1.7], [1.5, 2.1], [1.5, 2.25], [0, 2.2]], 8); G.col('carA', 0.95).turn(0, 0, [[0.2, 2.2], [0.45, 2.7], [0.3, 3.3], [0, 3.5]], 6);
      if (!G.low) { G.col('glassLit', 1.15); for (let k = 0; k < 8; k++) { const a = k * PI / 4, s = Math.sin(a), c = Math.cos(a); G.box(s * 1.55 - 0.05, 0.46, c * 1.55 - 0.05, s * 1.55 + 0.05, 2.12, c * 1.55 + 0.05, 'du'); } }      // the bowl runs over
      G.bench(-R * 0.5, -R + 1, 1).bench(R * 0.5, R - 1, -1).spot(3.6, 1.8, -1, -0.5).spot(0.4, 3.9, 0, -1);
    },
    garden(G, W, D, n) {
      const rows = Math.max(1, Math.floor((D + 2.4) / 5)), L = W / 2 - 0.8, trees = Math.max(2, Math.floor(W / 4)); G.col('sand', 0.72, 'sand').flat(-W / 2, -D / 2, W / 2, D / 2, Y1);
      each(rows, 5, (z, r) => {
        G.col('curb', 1.15, 'paving').box(-L, 0, z - 1.2, L, 0.42, z + 1.2, 'du'); if (!G.low) G.box(-L, 0.3, z - 1.2, L, 0.42, z - 0.95, 'd').box(-L, 0.3, z + 0.95, L, 0.42, z + 1.2, 'd'); G.col('ok', 0.42, 'grass').box(-L, 0.2, z - 0.95, L, 0.34, z + 0.95, 'dlrbf').wall(-L, z - 1.2, L, z + 1.2, 0.42);
        each(trees, (2 * L - 1.6) / Math.max(1, trees - 1), (x, c) => {
          G.col('wallB', 0.45).pole(x, z, 0.09, 0.3, 1.5); G.col('ok', 0.44 + G.rnd() * 0.12, 'leaf'); const h = 2.7 + G.rnd() * 0.5; G.turn(x, z, G.low ? [[0.5, 1.2], [1.1, 1.9], [0, h]] : [[0.4, 1.15], [1.1, 1.6], [1.0, 2.3], [0.45, h], [0, h + 0.05]], G.low ? 4 : 7);
          G.on('near'); G.col((r + n) & 1 ? 'carE' : 'amber', 1); for (let k = 0; k < 7; k++) { const a = G.rnd() * 6.28, y = 1.5 + G.rnd() * 0.9, q = 1.02; G.turn(x + Math.sin(a) * q, z + Math.cos(a) * q, [[0.05, y - 0.1], [0.11, y], [0, y + 0.1]], 4); } G.on('solid');
        });
      });
      if (rows > 1) { const z = rows & 1 ? 2.5 : 0; G.spot(0, z, 1, 0).spot(1.2, z + 0.1, -1, 0); }
    },

    // ---- The Docks
    boats(G, W, D, n) {
      const k0 = Math.max(1, Math.floor((D + 1) / 5.6)), paint = ['carA', 'clothB', 'carE', 'pntMoss', 'carC'];
      each(k0, 5.6, (z, k) => {
        const key = paint[(n * 2 + k) % 5], L = Math.min(4, W / 2 - 0.5), f = (k + n) & 1 ? -1 : 1, x = (W / 2 - L - 0.4) * (k & 1 ? -1 : 1);
        G.col('walk', 0.62, 'asphalt').flat(x - L - 0.4, z - 2, x + L + 0.4, z + 2, Y1); G.col('paper', 0.9, 'marking').ring(x - L - 0.4, z - 2, x + L + 0.4, z + 2, 0.12, Y2);
        // five sections from stern to bow: how far along, half its width at the rail, the height of the keel and of the rail
        const T = [[-1, 0.95, 0.95, 2.0], [-0.4, 1.3, 0.8, 1.95], [0.3, 1.25, 0.8, 2.05], [0.75, 0.75, 0.95, 2.3], [1, 0.03, 1.4, 2.55]], P = (t, e, v) => [x + f * t[0] * L, t[2] + (t[3] - t[2]) * v, z + e * t[1] * (v < 0.2 ? 0.18 : v < 0.8 ? 0.94 : 1)];
        for (const e of [-1, 1]) for (let i = 0; i < 4; i++) for (let v = 0; v < (G.low ? 1 : 2); v++) { const a = T[i], b = T[i + 1], u = v ? 0.72 : 0, w = v || G.low ? 1 : 0.72; if (v) G.col('wallF', 1.02); else G.col(key, 1, 'plaster'); G.face([P(a, e, u), P(b, e, u), P(b, e, w), P(a, e, w)], [x, 1.7, z]); }
        G.col(key, 0.85).face([P(T[0], -1, 0), P(T[0], 1, 0), P(T[0], 1, 1), P(T[0], -1, 1)], [x, 1.5, z]); G.col('brick', 0.7); for (let i = 0; i < 4; i++) { const q = (t, e) => [x + f * t[0] * L, t[3] - 0.32, z + e * t[1] * 0.96]; G.face([q(T[i], -1), q(T[i + 1], -1), q(T[i + 1], 1), q(T[i], 1)], [x, 0, z]); }
        if ((n + k) % 3 !== 1) { G.col('wallF', 1).box(x - f * 0.36 * L - 0.8, 1.7, z - 0.7, x - f * 0.36 * L + 0.8, 3.1, z + 0.7); if (!G.low) G.col('glass', 0.8, 'window').box(x - f * 0.36 * L - 0.82, 2.4, z - 0.55, x - f * 0.36 * L + 0.82, 2.85, z + 0.55, 'du'); G.col(key, 0.9).box(x - f * 0.36 * L - 0.95, 3.1, z - 0.85, x - f * 0.36 * L + 0.95, 3.2, z + 0.85, G.low ? 'd' : ''); }
        G.col('wallB', 0.55); for (const s of [-0.5, 0.45]) { if (G.low) G.box(x + f * s * L - 0.12, 0, z - 1.1, x + f * s * L + 0.12, 0.84, z + 1.1, 'du'); else G.box(x + f * s * L - 0.1, 0, z - 1.2, x + f * s * L + 0.1, 0.95, z - 0.95).box(x + f * s * L - 0.1, 0, z + 0.95, x + f * s * L + 0.1, 0.95, z + 1.2).box(x + f * s * L - 0.12, 0.66, z - 1.3, x + f * s * L + 0.12, 0.84, z + 1.3, ''); }
        G.wall(x - L, z - 1.25, x + L, z + 1.25, 2.1); if (k === 0) G.spot(x + 1, z - 1.9, 0, 1).spot(x - 0.4, z - 2, 0.4, 1);
      });
    },
    buoys(G, W, D, n) {
      const nx = Math.floor(W / 4.8), nz = Math.floor(D / 5), keys = ['carA', 'carE', 'carB', 'accent'], s = G.low ? 5 : 8;
      G.col('road', 0.95, 'asphalt').flat(-W / 2 + 0.4, -D / 2 + 0.4, W / 2 - 0.4, D / 2 - 0.4, Y1);
      each(nz, 5, (z, r) => each(nx, 4.8, (x, c) => {
        if (!G.low) G.col('carE', 1, 'marking').ring(x - 1.5, z - 1.5, x + 1.5, z + 1.5, 0.12, Y2); const key = keys[(r * 2 + c + n) % 4];
        if ((r + c * 2 + n) % 5 === 4) {                     // a stack of lobster pots
          if (G.low) G.col('wallB', 0.75).box(x - 0.95, 0, z - 0.5, x + 0.95, 1.6, z + 0.5); else for (let k = 0; k < 3; k++) { const o = (k - 1) * 0.12; G.col(k & 1 ? 'carB' : 'wallB', 0.75).box(x - 0.95 + o, k * 0.55, z - 0.5, x + 0.95 + o, k * 0.55 + 0.5, z + 0.5, k ? '' : 'd'); G.on('near'); G.col('ink', 1.6); for (let i = 0; i < 6; i++) for (const e of [-1, 1]) G.box(x - 0.9 + o + i * 0.34, k * 0.55, z + e * 0.5 - 0.02, x - 0.85 + o + i * 0.34, k * 0.55 + 0.5, z + e * 0.5 + 0.02, 'du'); G.on('solid'); } G.wall(x - 1, z - 0.55, x + 1, z + 0.55, 1.6); return;
        }
        if (G.low) G.turn(x, z, [[0.4, 0], [1.12, 1.0], [1.04, 1.4], [0.26, 2.7]], s, (k) => G.col(key, 0.9 + (k & 1) * 0.12)); else G.turn(x, z, [[0.35, 0], [1.05, 0.6], [1.1, 1.05]], s, () => G.col(key, 1, 'plaster')).turn(x, z, [[1.1, 1.05], [1.02, 1.4]], s, () => G.col('wallF', 1)).turn(x, z, [[1.02, 1.4], [0.32, 2.05], [0.24, 2.7], [0, 2.72]], s, () => G.col(key, 1, 'plaster'));
        G.on('near'); G.col('ink', 1.6).box(x - 0.05, 2.7, z - 0.22, x + 0.05, 3.1, z - 0.12).box(x - 0.05, 2.7, z + 0.12, x + 0.05, 3.1, z + 0.22).box(x - 0.05, 3.02, z - 0.22, x + 0.05, 3.12, z + 0.22, ''); G.on('solid'); G.post(x, z, 1.0);
      }));
      G.spot(nx & 1 ? 2.4 : 0, 2.5, -1, -0.3);
    },
    ropes(G, W, D, n) {
      const s = G.low ? 7 : 10; G.col('walk', 0.68, 'asphalt').disc(-W * 0.22, 0, Math.min(D / 2, W * 0.27), 8, Y1); G.col('carE', 0.95, 'marking'); each(5, 1.5, (x) => G.poly([[W * 0.25 + x - 0.9, -D * 0.32], [W * 0.25 + x - 0.4, -D * 0.32], [W * 0.25 + x + 0.9, D * 0.32], [W * 0.25 + x + 0.4, D * 0.32]], Y1));
      const coil = (x, z, r, h, key) => { const R = [[r, 0]], t = 0.36; for (let y = t; y <= h + 0.01; y += t) R.push([r + (Math.round(y / t) & 1 ? 0.07 : -0.05), y - t / 2], [r, y]); R.push([r - 0.6, h], [r - 0.6, h - 0.5], [0, h - 0.5]); let q = 0; G.turn(x, z, G.low ? [[r, 0], [r, h], [r - 0.6, h], [0, h - 0.3]] : R, s, () => G.col(key, 0.9 + (q++ % 3) * 0.05)); G.post(x, z, r); };
      coil(-W * 0.22 - 0.2, D > 12 ? -2.4 : 0, 1.9, 1.44, 'sand'); if (D > 12) coil(-W * 0.22 + 1.1, 2.9, 1.45, 1.08, n & 1 ? 'accent' : 'wallE');
      G.col('steel', 0.75, 'metal');                         // chain, one link flat and the next on its edge, thick as a leg
      each(4, 2.1, (z, k) => { const x = W * 0.25 + (k & 1 ? 0.25 : -0.1); if (k & 1) G.box(x - 0.2, 0.2, z - 1.3, x + 0.2, 0.55, z + 1.3, '').box(x - 0.2, 1.0, z - 1.3, x + 0.2, 1.35, z + 1.3, '').box(x - 0.2, 0.2, z - 1.4, x + 0.2, 1.35, z - 1.05, '').box(x - 0.2, 0.2, z + 1.05, x + 0.2, 1.35, z + 1.4, ''); else G.box(x - 0.85, 0.35, z - 1.35, x - 0.45, 0.75, z + 1.35, '').box(x + 0.45, 0.35, z - 1.35, x + 0.85, 0.75, z + 1.35, '').box(x - 0.85, 0.35, z - 1.4, x + 0.85, 0.75, z - 1.0, '').box(x - 0.85, 0.35, z + 1.0, x + 0.85, 0.75, z + 1.4, ''); });
      G.wall(W * 0.25 - 0.95, -4.3, W * 0.25 + 0.85, 4.3, 0.9); G.spot(W * 0.25 - 1.9, 0.6, 1, 0);
    },
    pallets(G, W, D, n) {
      const nx = Math.max(1, Math.floor(W / 5)), nz = Math.max(1, Math.floor(D / 5)); G.col('road', 0.9, 'asphalt').flat(-W / 2, -D / 2 + 0.2, W / 2, D / 2 - 0.2, Y1);
      each(nz, 5, (z, r) => each(nx, 5, (x, c) => {
        if (!G.low) G.col('paper', 0.95, 'marking').ring(x - 1.7, z - 1.7, x + 1.7, z + 1.7, 0.14, Y2); const k = (r * 3 + c * 2 + n) % 5;
        if (k === 4) { for (const e of [-1, 1]) for (const g of [-1, 1]) if (e + g < 2) { G.col(e > 0 ? 'carB' : 'carA', 0.9).turn(x + e * 0.5, z + g * 0.5, G.low ? [[0.44, 0], [0.44, 1.15], [0, 1.15]] : [[0.42, 0], [0.42, 0.4], [0.46, 0.42], [0.46, 0.46], [0.42, 0.48], [0.42, 1.15], [0.36, 1.15], [0, 1.1]], G.low ? 4 : 8).post(x + e * 0.5, z + g * 0.5, 0.44); } return; }
        const h = [3, 6, 2, 4][k], load = k !== 1; if (G.low) G.col('sand', 0.5).box(x - 0.95, 0, z - 0.8, x + 0.95, load ? 0.2 : h * 0.24, z + 0.8); else for (let y = 0; y < h; y++) { if (load && y) break; const o = (G.rnd() - 0.5) * 0.12; G.col('sand', 0.62).box(x - 0.95 + o, y * 0.24 + 0.1, z - 0.8, x + 0.95 + o, y * 0.24 + 0.2, z + 0.8, ''); G.col('sand', 0.4); for (const e of [-0.85, 0, 0.85]) G.box(x + e - 0.09 + o, y * 0.24, z - 0.78, x + e + 0.09 + o, y * 0.24 + 0.1, z + 0.78, 'du'); }
        if (load) { const key = ['wallA', 'carE', 'wallE', 'carA'][(k + r + n) % 4]; if (G.low) G.col(key, 0.95).box(x - 0.88, 0.2, z - 0.72, x + 0.88, 0.2 + (h - 1) * 0.42, z + 0.72); else for (let y = 0; y < h - 1; y++) { G.col(key, 1 - y * 0.07).box(x - 0.88 + y * 0.03, 0.2 + y * 0.42, z - 0.72 + y * 0.03, x - 0.02, 0.6 + y * 0.42, z + 0.72 - y * 0.03).box(x + 0.02, 0.2 + y * 0.42, z - 0.72 + y * 0.03, x + 0.88 - y * 0.03, 0.6 + y * 0.42, z + 0.72 - y * 0.03); } }
        G.wall(x - 0.95, z - 0.8, x + 0.95, z + 0.8, load ? 0.2 + (h - 1) * 0.42 : h * 0.24);
      }));
    },
    sail(G, W, D, n) {
      // a mainsail laid out to be mended: too big for any building on the quay
      const a = [-W / 2 + 0.8, -D / 2 + 1.6], b = [W / 2 - 0.8, -D / 2 + 1.6], c = [-W / 2 + 0.8, D / 2 - 0.6], P = (u, v) => [a[0] + (b[0] - a[0]) * u, a[1] + (c[1] - a[1]) * v], stripe = ['carA', 'carB', 'carE', 'clothB'][n % 4], m = 6;
      for (let k = 0; k < m; k++) { const v = k / m, w = (k + 1) / m; G.col(k & 1 ? stripe : 'pntFerry', k & 1 ? 0.95 : 1); G.poly(k < m - 1 ? [P(0, v), P(1 - v, v), P(1 - w, w), P(0, w)] : [P(0, v), P(1 - v, v), P(0, 1)], Y1); }
      G.col('ink', 2); for (let k = 1; k < m; k++) { const v = k / m; G.poly([P(0, v), P(1 - v, v), P(1 - v, v + 0.012), P(0, v + 0.012)], Y2); } G.col('paper', 1).poly([P(0.62, 0.02), P(0.8, 0.02), P(0.66, 0.24), P(0.56, 0.24)], Y2);
      G.col('brick', 0.95).box(-W / 2 + 0.6, 0.62, -D / 2 + 0.7, W / 2 - 0.6, 0.86, -D / 2 + 0.94, ''); G.col('wallB', 0.6); each(3, W * 0.36, (x) => G.box(x - 0.07, 0, -D / 2 + 0.4, x + 0.07, 0.62, -D / 2 + 1.24)); G.wall(-W / 2 + 0.6, -D / 2 + 0.55, W / 2 - 0.6, -D / 2 + 1.1, 0.86);      // its boom, on trestles
      const x = W * 0.24, z = D * 0.22; G.col('wallB', 0.8).box(x - 0.9, 0, z - 0.45, x + 0.9, 0.78, z + 0.45).wall(x - 0.9, z - 0.45, x + 0.9, z + 0.45, 0.78); G.col(stripe, 1).box(x - 0.6, 0.78, z - 0.4, x + 0.75, 0.84, z + 0.35).box(x + 0.45, 0.1, z - 0.55, x + 0.9, 0.86, z - 0.45); G.col('ink', 1.6).box(x - 0.55, 0.78, z - 0.1, x - 0.1, 1.12, z + 0.12); G.spot(x - 0.2, z + 0.95, 0, -1).spot(x + 1.6, z - 0.6, -1, -0.6);
    },
    berths(G, W, D, n) {
      const k0 = Math.floor(D / 5), SEG = { 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg' }, Q = { a: [0, 4, 2, 4.4], b: [1.6, 2, 2, 4.4], c: [1.6, 0, 2, 2.4], d: [0, 0, 2, 0.4], e: [0, 0, 0.4, 2.4], f: [0, 2, 0.4, 4.4], g: [0, 2, 2, 2.4] };      // painted figures, 3.5 m tall, read from the street
      G.col('road', 0.92, 'asphalt').flat(-W / 2, -D / 2, W / 2, D / 2, Y1); G.col('paper', 1, 'marking'); each(k0 + 1, D / k0, (z) => G.flat(-W / 2, z - (z > D / 2 - 0.1 ? 0.18 : z < -D / 2 + 0.1 ? 0 : 0.09), W / 2 - 2.2, z + (z > D / 2 - 0.1 ? 0 : 0.09), Y2));
      each(k0, D / k0, (z, k) => { G.col('paper', 1, 'marking'); for (const s of SEG[(n * k0 + k) % 8 + 1]) { const q = Q[s]; G.flat(-W / 2 + 1.2 + q[1] * 0.62, z - 1.1 + q[0], -W / 2 + 1.2 + q[3] * 0.62, z - 1.1 + q[2], Y2); }
        G.col('carE', 1).box(W / 2 - 3.4, 0, z - 1.3, W / 2 - 3.1, 0.22, z + 1.3); G.col('carE', 0.95, 'marking'); for (let q = 0; q < 3; q++) G.poly([[W / 2 - 1.9, z - 1.5 + q * 1.2], [W / 2 - 0.3, z - 0.9 + q * 1.2], [W / 2 - 0.3, z - 0.5 + q * 1.2], [W / 2 - 1.9, z - 1.1 + q * 1.2]], Y2); });
      G.col('carE', 1); for (const e of [-1, 1]) { G.turn(W / 2 - 0.4, e * (D / 2 - 0.5), [[0.16, 0], [0.16, 1.05], [0, 1.1]], 6).post(W / 2 - 0.4, e * (D / 2 - 0.5), 0.18); } G.spot(W / 2 - 1, D / k0 * 0.5, -1, 0);
    },

    // ---- Midtown
    planters(G, W, D, n) {
      const rows = D > 14 ? 3 : 2, gap = D > 14 ? 5.6 : D / 2, L = Math.min(3.4, W / 4 - 0.9); G.col('ink', 2.8, 'paving').flat(-W / 2 + 0.3, -D / 2 + 0.3, W / 2 - 0.3, D / 2 - 0.3, Y1); G.col('wallF', 0.95, 'paving').ring(-W / 2 + 0.3, -D / 2 + 0.3, W / 2 - 0.3, D / 2 - 0.3, 0.5, Y2);
      each(rows, gap, (z, r) => { for (const e of [-1, 1]) {
        const x = e * W / 4 + (r & 1 ? 0.7 : -0.7), d = 0.8; G.col('wallF', 1.0, 'paving').box(x - L, 0, z - d, x + L, 0.55, z + d, 'du').wall(x - L, z - d, x + L, z + d, 0.55); if (!G.low) G.box(x - L, 0.4, z - d, x + L, 0.55, z - d + 0.3, 'd').box(x - L, 0.4, z + d - 0.3, x + L, 0.55, z + d, 'd').box(x - L, 0.4, z - d + 0.3, x - L + 0.3, 0.55, z + d - 0.3, 'd').box(x + L - 0.3, 0.4, z - d + 0.3, x + L, 0.55, z + d - 0.3, 'd');
        G.col('ok', 0.36, 'grass').box(x - L + 0.3, 0.3, z - d + 0.3, x + L - 0.3, 0.44, z + d - 0.3, 'dlrbf'); each(G.low ? 2 : 4, (2 * L - 1.4) / (G.low ? 1.6 : 3), (u, k) => { const s = 0.45 + G.rnd() * 0.15; G.col((k + r + n) % 3 ? 'ok' : 'pntMoss', 0.5 + G.rnd() * 0.12, 'leaf').turn(x + u, z, [[s * 0.8, 0.42], [s * 1.15, 0.42 + s], [0, 0.5 + s * 2.1]], G.low ? 4 : 7);
          G.on('near'); if ((k + n) & 1) { G.col(['accent', 'carE', 'pntFerry'][(r + n + (e > 0 ? 1 : 0)) % 3], 1.05); for (let q = 0; q < 6; q++) { const a = q * 1.05, y = 0.5 + s * (1 + (q & 1) * 0.5), w = s * (q & 1 ? 0.75 : 1.08); G.turn(x + u + Math.sin(a) * w, z + Math.cos(a) * w, [[0.03, y - 0.05], [0.1, y], [0, y + 0.06]], 4); } } G.on('solid'); });
        if (!r) G.spot(x - 0.6, z + d - 0.15, 0, 1, true); } });
    },
    desks(G, W, D, n) {
      // the whole office moved outside when the lift broke. Nobody has mentioned moving back
      const nx = Math.max(1, Math.floor(W / 5.2)), nz = Math.max(1, Math.floor(D / 5)), t = 2.4; G.col('carB', 0.62, 'plain').flat(-W / 2 + 0.2, -D / 2 + 0.2, W / 2 - 0.2, D / 2 - 0.2, Y1); G.col('seaDeep', 0.8); const cx = Math.floor((W - 0.4) / t), cz = Math.floor((D - 0.4) / t); for (let i = 0; i < cx; i++) for (let j = i & 1; j < cz; j += 2) if (!G.low || !(i & 1)) G.flat(-W / 2 + 0.2 + i * t, -D / 2 + 0.2 + j * t, -W / 2 + 0.2 + (i + 1) * t, -D / 2 + 0.2 + (j + 1) * t, Y1 + 0.01);
      each(nz, 5, (z, r) => each(nx, 5.2, (x, c) => {
        if ((r * nx + c + n) % 6 === 5) { G.col('wallF', 1).box(x - 0.22, 0, z - 0.22, x + 0.22, 0.95, z + 0.22); G.col('glassLit', 1).turn(x, z, [[0.17, 0.95], [0.21, 1.4], [0, 1.45]], 6).post(x, z, 0.3); G.spot(x + 0.8, z + 0.2, -1, 0).spot(x - 0.3, z + 0.9, 0, -1); return; }      // where the talking is done
        if (G.low) G.col('wallB', 0.95).box(x - 0.95, 0, z - 0.42, x + 0.95, 0.76, z + 0.42).wall(x - 0.95, z - 0.42, x + 0.95, z + 0.42, 0.76); else G.col('wallB', 1).box(x - 0.95, 0.68, z - 0.42, x + 0.95, 0.76, z + 0.42, '').col('steel', 0.8).box(x - 0.9, 0, z - 0.38, x - 0.5, 0.68, z + 0.38, 'du').box(x + 0.82, 0, z - 0.38, x + 0.9, 0.68, z + 0.38, 'du').wall(x - 0.95, z - 0.42, x + 0.95, z + 0.42, 0.76);
        G.col('ink', 1.6).box(x - 0.36, 0.9, z - 0.25, x + 0.36, 1.36, z - 0.19, G.low ? 'dulr' : ''); G.col('glassLit', 0.9).face([[x - 0.32, 0.94, z - 0.18], [x + 0.32, 0.94, z - 0.18], [x + 0.32, 1.32, z - 0.18], [x - 0.32, 1.32, z - 0.18]], [x, 1, z - 2]); G.on('near'); G.col('ink', 1.6).box(x - 0.05, 0.76, z - 0.25, x + 0.05, 0.9, z - 0.19, 'du').box(x - 0.28, 0.76, z + 0.05, x + 0.22, 0.78, z + 0.22); G.col('paper', 1).box(x + 0.48, 0.76, z - 0.15, x + 0.75, 0.76 + 0.06 + G.rnd() * 0.3, z + 0.2); G.col('carA', 1).box(x - 0.62, 0.76, z + 0.02, x - 0.53, 0.87, z + 0.11); G.on('solid');
        const key = ['carA', 'carE', 'clothD'][(r + c) % 3]; G.col(key, 0.95).box(x - 0.24, 0.42, z + 0.6, x + 0.24, 0.5, z + 1.06, G.low ? 'dlrbf' : '').box(x - 0.24, G.low ? 0 : 0.55, z + 1.02, x + 0.24, 1.05, z + 1.1, G.low ? 'dulr' : ''); G.on('near'); G.col('ink', 1.6).box(x - 0.04, 0.06, z + 0.79, x + 0.04, 0.42, z + 0.87, 'du').box(x - 0.26, 0.04, z + 0.8, x + 0.26, 0.09, z + 0.86).box(x - 0.03, 0.04, z + 0.57, x + 0.03, 0.09, z + 1.09); G.on('solid'); G.spot(x, z + 0.8, 0, -1, true);
      }));
    },
    court(G, W, D, n) {
      const key = ['carA', 'clothB', 'pntPlum'][n % 3], X = W / 2 - 0.2, Z = Math.min(D / 2 - 0.2, 7.5), line = () => G.col('paper', 1, 'marking'); G.col(key, 0.85).flat(-X, -Z, X, Z, Y1); G.col(n % 3 === 1 ? 'carE' : 'carB', 0.8).flat(-X + 0.6, -1.8, -X + 5, 1.8, Y1 + 0.01).flat(X - 5, -1.8, X - 0.6, 1.8, Y1 + 0.01).disc(0, 0, 1.8, 10, Y1 + 0.01);
      line().ring(-X + 0.55, -Z + 0.4, X - 0.55, Z - 0.4, 0.12, Y2).flat(-0.06, -Z + 0.5, 0.06, Z - 0.5, Y2); for (const e of [-1, 1]) { const a = e * (X - 5), b = e * (X - 0.6); G.flat(Math.min(a, b), -1.86, Math.max(a, b), -1.74, Y2).flat(Math.min(a, b), 1.74, Math.max(a, b), 1.86, Y2).flat(a - 0.06, -1.74, a + 0.06, 1.74, Y2); } G.turn(0, 0, [[1.86, Y2], [1.74, Y2]], 10);
      for (const e of [-1, 1]) { const x = e * (X - 0.15); G.col('ink', 1.6).box(x - 0.1, 0, -0.1, x + 0.1, 3.6, 0.1).box(Math.min(x, x - e * 0.95), 3.3, -0.05, Math.max(x, x - e * 0.95), 3.42, 0.05, '').post(x, 0, 0.16); const q = x - e * 1.0; G.col('paper', 1).box(q - 0.04, 2.95, -0.9, q + 0.04, 4.05, 0.9, ''); G.col('accent', 1); const i = q - e * 0.06; G.box(i - 0.02, 3.1, -0.32, i + 0.02, 3.16, 0.32, '').box(i - 0.02, 3.5, -0.32, i + 0.02, 3.56, 0.32, ''); const h = q - e * 0.35; G.box(h - 0.26, 3.02, -0.28, h + 0.26, 3.07, -0.23, '').box(h - 0.26, 3.02, 0.23, h + 0.26, 3.07, 0.28, '').box(h - e * 0.26 - 0.025, 3.02, -0.23, h - e * 0.26 + 0.025, 3.07, 0.23, ''); }
      G.on('near'); G.col('pntCoral', 0.9).turn(1.4, 2.2, [[0.04, 0.12], [0.12, 0.17], [0.13, 0.27], [0.05, 0.36], [0, 0.365]], 7); G.on('solid'); G.spot(X - 5.4, 0.6, 1, 0).spot(-1.4, -2.4, 1, 0.6).spot(2.4, 2.6, -1, -0.3);
    },
    pool(G, W, D, n) {
      const X = W / 2 - 2.2, Z = D / 2 - 2.2; G.col('wallF', 0.95, 'paving').ring(-X - 1.7, -Z - 1.7, X + 1.7, Z + 1.7, 1.7, Y1); G.col('curb', 0.7, 'paving').box(-X, 0, -Z, X, 0.4, Z, 'du').box(-X, 0.3, -Z, X, 0.4, -Z + 0.35, 'd').box(-X, 0.3, Z - 0.35, X, 0.4, Z, 'd').box(-X, 0.3, -Z + 0.35, -X + 0.35, 0.4, Z - 0.35, 'd').box(X - 0.35, 0.3, -Z + 0.35, X, 0.4, Z - 0.35, 'd').wall(-X, -Z, X, Z, 0.4);
      G.col('sea', 1.35, 'water').box(-X + 0.35, 0.1, -Z + 0.35, X - 0.35, 0.28, Z - 0.35, 'dlrbf'); G.col('wallF', 1, 'paving'); const k0 = Math.floor(X); each(k0, 2 * (X - 0.9) / k0, (x, k) => { const z = Math.sin(k * 1.3 + n) * Z * 0.35; G.box(x - 0.42, 0.2, z - 0.42, x + 0.42, 0.42, z + 0.42); });
      G.col(n & 1 ? 'carE' : 'accent', 1); { const x = X * 0.55, z = -Z * 0.55; G.turn(x, z, [[0.2, 0.25], [0.5, 0.42], [0.45, 0.62], [0, 0.68]], 6).turn(x + 0.34, z, [[0.1, 0.6], [0.24, 0.85], [0.16, 1.05], [0, 1.1]], 6); G.col('amber', 0.85).box(x + 0.54, 0.8, z - 0.08, x + 0.74, 0.88, z + 0.08, ''); }      // one large bath duck, off duty
      G.spot(-X * 0.4, Z + 0.7, 0, -1).spot(X * 0.3, -Z + 0.1, 0.1, -1, true);
    },
    chess(G, W, D, n) {
      const s = (Math.min(W, D) - 1) / 8, o = -4 * s, dx = 0; G.col('wallF', 1.03, 'paving').flat(o - 0.3 + dx, o - 0.3, -o + 0.3 + dx, -o + 0.3, Y1); G.col('ink', 1.9, 'paving'); for (let i = 0; i < 8; i++) for (let j = i & 1; j < 8; j += 2) G.flat(o + i * s + dx, o + j * s, o + (i + 1) * s + dx, o + (j + 1) * s, Y1 + 0.01);
      const men = [[1, 1, 0, 0], [3, 2, 0, 0], [4, 0, 2, 0], [6, 1, 0, 0], [2, 4, 1, 0], [5, 3, 0, 1], [3, 5, 1, 1], [4, 7, 2, 1], [1, 6, 0, 1], [6, 6, 0, 1], [7, 4, 1, 1]], q = Math.min(1, s / 1.6), S6 = G.low ? 4 : 8;
      men.forEach((m, k) => { if ((k + n) % 4 === 3) return; const x = o + (m[0] + 0.5) * s + dx, z = o + (m[1] + 0.5) * s, h = [1.1, 1.6, 2.1][m[2]] * (0.6 + 0.4 * q), r = (0.36 + m[2] * 0.05) * (0.55 + 0.45 * q); G.col(m[3] ? 'pntPlum' : 'pntQuay', m[3] ? 0.9 : 1, 'plaster');
        G.turn(x, z, m[2] === 1 ? [[r, 0], [r * 0.9, 0.25], [r * 0.5, 0.35], [r * 0.45, h * 0.7], [r * 0.85, h * 0.78], [r * 0.85, h], [0, h]] : G.low ? [[r, 0], [r * 0.4, 0.4], [r * 0.35, h * 0.65], [r * 0.7, h * 0.82], [0, h]] : [[r, 0], [r * 0.95, 0.2], [r * 0.45, 0.38], [r * 0.32, h * 0.62], [r * 0.6, h * 0.66], [r * 0.62, h * 0.84], [r * 0.3, h * 0.96], [0, h]], S6);
        if (m[2] === 2) G.box(x - 0.06, h - 0.04, z - 0.06, x + 0.06, h + 0.36, z + 0.06).box(x - 0.17, h + 0.12, z - 0.05, x + 0.17, h + 0.23, z + 0.05, ''); G.post(x, z, r); });
      if (W > 14) { const e = -o + 0.9; if (e < D / 2 - 0.3 || W - 2 * e > 1) G.spot(e + 0.3, 0.8, -1, 0).spot(-e - 0.3, -0.9, 1, 0); }
    },
    paper(G, W, D, n) {
      // a sheet of ruled paper and something off the desk of somebody eighty metres tall
      G.col('pntFerry', 1.05).flat(-W / 2 + 0.3, -D / 2 + 0.3, W / 2 - 0.3, D / 2 - 0.3, Y1); G.col('carF', 1.1); const k0 = Math.floor((D - 2.4) / 1.3); for (let k = 0; k < k0; k++) G.flat(-W / 2 + 0.3, -D / 2 + 1.7 + k * 1.3, W / 2 - 0.3, -D / 2 + 1.8 + k * 1.3, Y2); G.col('carA', 1).flat(-W / 2 + 2.6, -D / 2 + 0.3, -W / 2 + 2.72, D / 2 - 0.3, Y2 + 0.005);
      G.col('ink', 2); for (const z of [-0.3, 0, 0.3]) G.disc(-W / 2 + 1.4, z * D, 0.32, 6, Y2 + 0.005);
      const x = W * 0.12; if (n % 4 === 0) {                 // a paper clip, standing up
        G.col('carB', 1.05, 'metal'); const t = 0.2, p = (u0, y0, u1, y1) => G.box(x + Math.min(u0, u1) - t, Math.min(y0, y1), -t, x + Math.max(u0, u1) + t, Math.max(y0, y1), t, ''); p(-1.7, 0, -1.7, 6.6); p(-1.7, 6.6, 1.3, 7); p(1.3, 1.1, 1.3, 6.6); p(-1.0, 0.7, 1.3, 1.1); p(-1.0, 1.1, -1.0, 5.4); p(-1.0, 5.4, 0.6, 5.8); p(0.6, 1.9, 0.6, 5.4); G.wall(x - 1.9, -0.3, x + 1.5, 0.3, 7);
      } else if (n % 4 === 1) {                              // a pencil, stuck in point down
        G.turn(x, 0, [[0.02, 0], [0.28, 0.8]], 6, () => G.col('ink', 1.3)); G.turn(x, 0, [[0.28, 0.8], [0.75, 2]], 6, () => G.col('sand', 1)); G.turn(x, 0, [[0.75, 2], [0.75, 8.2]], 6, (k) => G.col('carE', k & 1 ? 0.9 : 1.05)); G.turn(x, 0, [[0.78, 8.2], [0.78, 8.9]], 6, () => G.col('steel', 1, 'metal')); G.turn(x, 0, [[0.7, 8.9], [0.7, 9.8], [0, 9.9]], 6, () => G.col('accent', 1)); G.post(x, 0, 0.6);
      } else if (n % 4 === 2) {                              // a drawing pin
        const s = G.low ? 7 : 10; G.col('steel', 1.1, 'metal').turn(x, 0, [[0.04, 0], [0.12, 1.3]], 5); G.col('carA', 1, 'plaster').turn(x, 0, [[0.2, 1.3], [1.35, 1.35], [1.35, 1.6], [0.65, 1.9], [0.55, 3], [1, 3.35], [1, 3.65], [0, 3.7]], s).post(x, 0, 0.5);
      } else {                                               // a rubber, much used
        G.col('accent', 1.05).box(x - 2, 0, -0.9, x + 0.4, 1.1, 0.9); G.col('clothB', 1).box(x + 0.4, 0, -0.92, x + 2.2, 1.14, 0.92); G.col('paper', 1).box(x + 0.7, 0.4, 0.92, x + 1.9, 0.7, 0.94, 'dbulr').box(x + 0.7, 0.4, -0.94, x + 1.9, 0.7, -0.92, 'dfulr'); G.wall(x - 2, -0.92, x + 2.2, 0.92, 1.14);
      }
      G.spot(x - 0.4, 2.6, 0.2, -1).spot(x + 0.7, 2.8, -0.2, -1);
    }
  };

  // =====================================================================================================
  // at load: what is solid and where people may be; then one prop a lot, drawn with it
  // =====================================================================================================
  function run(ch, low, out, sink) {
    const key = ch.i + ',' + ch.j, seed = ch.i * 7 + ch.j * 31, L = BLOCKS[key];
    if (GROUND[ch.district]) { const G = Kit(low, out, RD + S / 2, RD + S / 2, false, seed); G.sink = sink; G.ch = ch; GROUND[ch.district](G, ch.i, ch.j); }
    if (L) for (let n = 1; n < L.length; n++) { const r = L[n], swap = r[3] > r[2], G = Kit(low, out, r[0] + r[2] / 2 - ch.x, r[1] + r[3] / 2 - ch.z, swap, seed + n * 17); G.sink = sink; IDEAS[L[0]](G, swap ? r[3] : r[2], swap ? r[2] : r[3], n - 1); }
  }
  const spare = { boxes: { push() {} }, circles: { push() {} }, spots: { push() {} } };
  C.chunks.forEach((ch) => {
    ch.spots = []; if (!ch.hasLot || !GROUND[ch.district]) return;
    const sink = { boxes: [], circles: [], spots: [] }; run(ch, true, { flat: NONE, solid: NONE, near: NONE }, sink);
    sink.boxes.forEach((b) => { ch.boxes.push({ x0: b.x0 + ch.x, z0: b.z0 + ch.z, x1: b.x1 + ch.x, z1: b.z1 + ch.z, h: b.h, low: b.low, kind: 'block', thin: true }); });
    sink.circles.forEach((c) => { ch.circles.push({ x: c.x + ch.x, z: c.z + ch.z, r: c.r }); }); sink.spots.forEach((p) => { ch.spots.push({ x: p.x + ch.x, z: p.z + ch.z, yaw: p.yaw, sit: p.sit, by: null }); });
    ch.props.push({ type: 'block', x: ch.x, z: ch.z, make: (low) => { const o = { flat: SW.finds.Builder(), solid: SW.finds.Builder(), near: low ? NONE : SW.finds.Builder() }; run(ch, low, o, spare); return o; } });
  });
  SW.blocks = { BLOCKS: BLOCKS, GROUND: GROUND, IDEAS: IDEAS };
})();
