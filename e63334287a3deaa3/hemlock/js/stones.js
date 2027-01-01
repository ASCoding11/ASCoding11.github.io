/*
 * Starving Trials: worked and unworked stone, modelled in code (world.js stands it where it goes and paints it; its grain,
 * lichen and cracks are drawn by the tree material's stone shader, which goes by where a point is in the world).
 *
 * Only looks: what stops a body, a blade or an arrow is the round posts and flat tops world.js keeps. The shapes here are
 * made to fit those: a boulder is flat on top just where someone standing on it stands, the paving of the ring in the
 * middle is level with its top, and nothing sticks out further than it stops you by more than a hand.
 *
 *   Stones.rock(seed, lite)        a boulder, 1 across from its middle, standing on y = -0.2, flat at y = TOP
 *   Stones.block(w, h, d, o)       a cut block with worn edges and corners
 *   Stones.menhir(w, h, d)         the tall stone in the middle: tapered, its top broken off at a slant
 *   Stones.column(h, seed)         a broken column: fluted drums, one on another, on a square foot
 *   Stones.dais(r, y)              the paved floor they stand on, its top at y
 *   Stones.mark(i)                 a starting stone: a turned disc with a groove round it, its top at y = 0.08
 *   Stones.needle(h, r0, r1)       the Spire: a crag with ribs and ledges
 *   Stones.slab(seed)              a stepping stone
 */
(function () {
  'use strict';
  const HK = window.HK, G = HK.Geo, clamp = HK.clamp, lerp = HK.lerp, smooth = HK.smooth;
  const S = HK.Stones = {};
  const TAU = Math.PI * 2;
  S.TOP = 0.62;
  // noise in three directions, from the game's flat noise laid three ways (about -1 to 1)
  const n3 = (x, y, z, s) => (HK.vnoise(x + y * 0.61 + s * 3.1, z - y * 0.47, 71 + s) + HK.vnoise(y + z * 0.53, x - s * 1.7 + z * 0.29, 137 + s)) * 0.7;
  // Bend every corner of a shape by fn(x, y, z, out), then work out how it is lit. Corners in the same place move and
  // are lit together, however the shape was built.
  function shape(g, fn) {
    const p = g.attributes.position, v = new THREE.Vector3(), keep = new THREE.BufferGeometry(), at = new Map(), pos = [], ix = [];
    const n = g.index ? g.index.count : p.count;
    for (let i = 0; i < n; i++) {
      const k = g.index ? g.index.getX(i) : i, x = p.getX(k), y = p.getY(k), z = p.getZ(k), key = Math.round(x * 5e3) + ',' + Math.round(y * 5e3) + ',' + Math.round(z * 5e3);
      let j = at.get(key);
      if (j === undefined) { j = pos.length / 3; at.set(key, j); fn(x, y, z, v); pos.push(v.x, v.y, v.z); }
      ix.push(j);
    }
    keep.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); keep.setIndex(ix); keep.computeVertexNormals();
    return keep;
  }

  // A boulder: a ball cut by a dozen flat faces whose edges have worn round. One face is its top.
  // (lite: the same boulder with under half the corners, for Fast)
  S.rock = function (seed, lite) {
    const r = HK.rng(7000 + seed * 91), P = [], side = 8 + (seed % 2);
    P.push([(r() - 0.5) * 0.1, 1, (r() - 0.5) * 0.1, S.TOP]);
    for (let i = 0; i < side; i++) { const a = (i + (r() - 0.5) * 0.7) / side * TAU, e = -0.1 + r() * 0.5; P.push([Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e), 0.8 + r() * 0.18]); }
    for (let i = 0; i < 4; i++) { const a = (i + r()) / 4 * TAU, e = 0.62 + r() * 0.4; P.push([Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e), 0.71 + r() * 0.09]); }
    P.push([0, -1, 0, 0.7]);
    for (const q of P) { const l = Math.hypot(q[0], q[1], q[2]); q[0] /= l; q[1] /= l; q[2] /= l; }
    const K = 34;
    return shape(new THREE.IcosahedronGeometry(1, lite ? 3 : 5), (x, y, z, o) => {
      const l = Math.hypot(x, y, z); x /= l; y /= l; z /= l;
      let s = Math.pow(1 / 1.03, K);
      for (const q of P) { const d = (x * q[0] + y * q[1] + z * q[2]) / q[3]; if (d > 0.2) s += Math.pow(d, K); }
      let d = Math.pow(s, -1 / K);
      // (rough on the sides, all but smooth on the top, where people stand)
      const rough = 1 - 0.8 * smooth(0.6, 0.9, y);
      d *= 1 + rough * (0.05 * n3(x * 2.3, y * 2.3, z * 2.3, seed) + 0.028 * n3(x * 6, y * 6, z * 6, seed + 5));
      o.set(x * d, y * d, z * d);
    });
  };

  // where the grid lines go along an edge of a cut block: close together at the ends, where it is worn round
  const lines = (half, b, n) => { const l = [-half, -half + b * 0.35, -half + b]; for (let i = 1; i < n; i++) l.push(lerp(-half + b, half - b, i / n)); l.push(half - b, half - b * 0.35, half); return l; };
  // o: { b: how much of the edges has worn round, n: [splits each way], rough, chip: how much is knocked off the corners, seed, bend(o) }
  S.block = function (w, h, d, o) {
    o = Object.assign({ b: 0.08, n: [2, 2, 2], rough: 0.012, chip: 0.5, seed: 1 }, o);
    const X = lines(w / 2, o.b, o.n[0]), Y = lines(h / 2, o.b, o.n[1]), Z = lines(d / 2, o.b, o.n[2]);
    const g = new THREE.BoxGeometry(X.length - 1, Y.length - 1, Z.length - 1, X.length - 1, Y.length - 1, Z.length - 1);
    return shape(g, (i, j, k, out) => {
      const x = X[Math.round(i + (X.length - 1) / 2)], y = Y[Math.round(j + (Y.length - 1) / 2)], z = Z[Math.round(k + (Z.length - 1) / 2)];
      const cx = clamp(x, -w / 2 + o.b, w / 2 - o.b), cy = clamp(y, -h / 2 + o.b, h / 2 - o.b), cz = clamp(z, -d / 2 + o.b, d / 2 - o.b);
      const dx = x - cx, dy = y - cy, dz = z - cz, l = Math.hypot(dx, dy, dz) || 1, edge = (Math.abs(dx) > 1e-4) + (Math.abs(dy) > 1e-4) + (Math.abs(dz) > 1e-4);
      const nx = dx / l, ny = dy / l, nz = dz / l, q = o.rough * n3(x * 2.1, y * 2.1, z * 2.1, o.seed) - (edge > 1 ? o.b * o.chip * Math.max(0, n3(x * 3.3, y * 3.3, z * 3.3, o.seed + 9) + 0.15) : 0);
      out.set(cx + nx * (o.b + q), cy + ny * (o.b + q), cz + nz * (o.b + q));
      if (o.bend) o.bend(out);
    });
  };

  S.menhir = function (w, h, d) {
    return S.block(w, h, d, { b: 0.13, n: [4, 16, 3], rough: 0.05, chip: 0.9, seed: 3, bend(o) {
      const t = o.y / h + 0.5;
      // narrower as it goes up, a little twisted, and broken off at a slant with a bite out of the high side
      const k = 1.05 - 0.2 * t, a = 0.09 * t, x = o.x * k, z = o.z * k;
      o.x = x * Math.cos(a) - z * Math.sin(a); o.z = x * Math.sin(a) + z * Math.cos(a);
      const top = smooth(0.8, 1, t);
      o.y -= top * (0.5 - 0.75 * o.x / w + 0.22 * n3(o.x * 2.4, 0, o.z * 2.4, 8));
      // three bands cut round it
      for (const y of [-1.9, -1.55, 1.1]) { const q = 1 - 0.035 * Math.max(0, 1 - Math.abs(o.y - y) / 0.22); o.x *= q; o.z *= q; }
    } });
  };

  // a fluted drum's outline at angle a
  const flute = a => 1 - 0.055 * Math.pow(Math.abs(Math.sin(a * 6)), 0.7);
  S.column = function (h, seed) {
    const r = HK.rng(500 + seed * 17), parts = [], seg = 48;
    parts.push(G.place(S.block(1.02, 0.2, 1.02, { b: 0.035, n: [2, 1, 2], rough: 0.01, seed }), 0, 0.1, 0));
    let y = 0.2, k = 0;
    while (y < h - 0.05) {
      const last = h - y < 0.95, H = last ? h - y : 0.62 + 0.24 * r(), r0 = lerp(0.46, 0.4, y / 3.6), r1 = lerp(0.46, 0.4, (y + H) / 3.6), rows = [[0, 0.955], [0.02, 0.99], [0.06, 1], [0.35, 1], [0.65, 1], [0.94, 1], [0.98, 0.99], [1, 0.955]];
      const g = new THREE.CylinderGeometry(1, 1, rows.length - 1, seg, rows.length - 1), ox = (r() - 0.5) * 0.035, oz = (r() - 0.5) * 0.035, tw = r() * TAU, slant = last ? 0.5 + r() * 0.2 : 0;
      parts.push(shape(g, (x, j, z, o) => {
        const q = Math.hypot(x, z), a = Math.atan2(z, x), row = rows[Math.round(j + (rows.length - 1) / 2)], t = row[0], R = lerp(r0, r1, t) * row[1] * flute(a);
        // (a bite or two out of it, and the last drum broken across at a slant)
        const bite = 1 - 0.13 * smooth(0.35, 0.8, n3(Math.cos(a) * 1.7, (y + t * H) * 1.6, Math.sin(a) * 1.7, seed + k));
        let yy = y + t * H; const px = Math.cos(a) * R * q * bite, pz = Math.sin(a) * R * q * bite;
        if (last && t > 0.6) yy -= smooth(0.6, 1, t) * Math.min(H * 0.8, 0.95) * clamp(slant * (0.5 + px * Math.cos(tw) + pz * Math.sin(tw)) + 0.16 * n3(px * 5, 1, pz * 5, seed), 0, 1);
        o.set(px + ox, yy, pz + oz);
      }));
      y += H + 0.004; k++;
    }
    return parts;
  };

  // one paving stone: a slice of a ring from angle a0 to a1 and radius r0 to r1, h thick with its top at 0, edges worn
  function wedge(a0, a1, r0, r1, h, seed) {
    const A = [0, 0.03, 0.09, 0.36, 0.64, 0.91, 0.97, 1], R = [0, 0.02, 0.07, 0.5, 0.93, 0.98, 1], pos = [], ix = [], n = A.length, m = R.length;
    const drop = t => Math.pow(1 - Math.min(t, 1 - t, 0.09) / 0.09, 2), id = (i, j) => i * m + j;
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
      const a = lerp(a0, a1, A[i]), r = lerp(r0, r1, R[j]), e = Math.max(drop(A[i]) * 0.8, drop(R[j])), y = -0.035 * e + 0.007 * n3(Math.cos(a) * r * 1.3, 0, Math.sin(a) * r * 1.3, seed) * (1 - e);
      pos.push(Math.cos(a) * r, y, Math.sin(a) * r);
    }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < m - 1; j++) ix.push(id(i, j), id(i + 1, j), id(i + 1, j + 1), id(i, j), id(i + 1, j + 1), id(i, j + 1));
    // its sides, straight down from the rim
    const rim = []; for (let j = 0; j < m; j++) rim.push(id(0, j)); for (let i = 1; i < n; i++) rim.push(id(i, m - 1)); for (let j = m - 2; j >= 0; j--) rim.push(id(n - 1, j)); for (let i = n - 2; i > 0; i--) rim.push(id(i, 0));
    const b = pos.length / 3; for (const q of rim) pos.push(pos[q * 3], pos[q * 3 + 1], pos[q * 3 + 2]); for (const q of rim) pos.push(pos[q * 3], -h, pos[q * 3 + 2]);
    for (let q = 0; q < rim.length; q++) { const u = b + q, v = b + (q + 1) % rim.length, w = u + rim.length, x = v + rim.length; ix.push(u, v, x, u, x, w); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals();
    return g;
  }
  // the ring's floor: rings of paving round a middle stone, on a base that shows dark in the joints, and a step round it
  S.dais = function (r, y) {
    const parts = [], rnd = HK.rng(81), rings = [[1.0, 2.35, 8], [2.38, 3.75, 13], [3.78, 5.05, 18], [5.08, r, 22]];
    parts.push(G.place(new THREE.CylinderGeometry(r - 0.05, r + 0.02, 0.9, 60), 0, y - 0.05 - 0.45, 0));
    parts.push(G.place(new THREE.CylinderGeometry(1.0, 1.0, 0.3, 24), 0, y - 0.16, 0));
    rings.forEach(([r0, r1, n], k) => {
      const tw = rnd() * TAU; let a = tw; const w = []; let sum = 0;
      for (let i = 0; i < n; i++) { const q = 0.8 + 0.4 * rnd(); w.push(q); sum += q; }
      for (let i = 0; i < n; i++) { const s = w[i] / sum * TAU, gap = 0.014 / r1 + 0.004; parts.push(G.place(wedge(a + gap, a + s - gap, r0 + 0.012, r1 - 0.012, k === 3 ? 0.42 : 0.12, k * 31 + i), 0, y - 0.012 * rnd() * (k === 3 ? 1 : 0.6), 0)); a += s; }
    });
    // the step: long low kerbstones, half sunk in the grass
    { const n = 26, w = TAU / n; for (let i = 0; i < n; i++) parts.push(G.place(wedge(i * w + 0.006, (i + 1) * w - 0.006, r + 0.02, r + 0.52 + 0.05 * rnd(), 0.6, 200 + i), 0, y - 0.29 - 0.03 * rnd(), 0)); }
    return parts;
  };

  // A starting stone, turned like a millstone: a worn rim, a groove round the top, and a notch cut toward the middle of the ring
  S.mark = function (i) {
    const P = [[0, 0.08], [0.3, 0.08], [0.6, 0.079], [0.64, 0.062], [0.68, 0.062], [0.72, 0.078], [0.8, 0.074], [0.86, 0.056], [0.895, 0.02], [0.91, -0.04], [0.98, -0.28]].reverse().map(q => new THREE.Vector2(q[0], q[1]));
    const g = new THREE.LatheGeometry(P, 40);
    return shape(g, (x, y, z, o) => {
      const r = Math.hypot(x, z), a = Math.atan2(z, x), rim = smooth(0.8, 0.9, r);
      const q = 1 - 0.03 * rim * Math.max(0, n3(Math.cos(a) * 2.6, y * 2, Math.sin(a) * 2.6, i + 3)), n = r > 0.62 && r < 0.9 ? 0.045 * smooth(0.07, 0.03, Math.abs(a)) : 0;
      o.set(x * q, y - n - 0.012 * rim * Math.max(0, n3(x * 3, 0, z * 3, i)), z * q);
    });
  };

  // The Spire: ribs and gullies running up it, broken across by ledges
  S.needle = function (h, r0, r1) {
    const g = new THREE.CylinderGeometry(1, 1, 1, 34, 46);
    return shape(g, (x, y, z, o) => {
      const t = y + 0.5, q = Math.hypot(x, z), a = Math.atan2(z, x), cx = Math.cos(a), cz = Math.sin(a), Y = t * h;
      // (each ledge up is a rough block with corners of its own, set a little differently on the one below)
      const st = Y / 2.3 + 0.45 * n3(cx * 0.7, 0, cz * 0.7, 4) + 0.1, lv = Math.floor(st), f = st - lv, cut = (l) => {
        const n = 6 + Math.floor(HK.hash(l, 3, 5) * 3), b = a + HK.hash(l, 1, 9) * TAU, w = TAU / n, m = ((b % w) + w) % w - w / 2;
        return (0.93 + 0.16 * HK.hash(l, 8, 2)) * Math.pow(Math.cos(w / 2) / Math.cos(m), 0.8);
      };
      let R = lerp(r0, r1, Math.pow(t, 0.8)) * 1.12 * lerp(cut(lv), cut(lv + 1), smooth(0.84, 1, f)) * (1.03 - 0.07 * smooth(0, 0.85, f)) * (1 + 0.07 * n3(cx * 1.5, Y * 0.2, cz * 1.5, 2) + 0.05 * n3(cx * 4, Y * 0.9, cz * 4, 6));
      R *= 1 - 0.5 * smooth(0.95, 1, t);
      o.set(cx * R * q, (t - 0.5) * h, cz * R * q);
    });
  };
  // a stepping stone: a flat slab, worn in the middle
  S.slab = function (seed) {
    return shape(new THREE.IcosahedronGeometry(1, 4), (x, y, z, o) => {
      const l = Math.hypot(x, y, z); x /= l; y /= l; z /= l;
      const a = Math.atan2(z, x), q = Math.hypot(x, z), e = 1 + 0.12 * n3(Math.cos(a) * 1.4, 0, Math.sin(a) * 1.4, seed), k = Math.pow(Math.pow(q, 7) + Math.pow(Math.abs(y), 7), -1 / 7);
      o.set(x * k * e, y * k + 0.05 * n3(x * 2, 0, z * 2, seed + 3), z * k * e);
    });
  };
})();
