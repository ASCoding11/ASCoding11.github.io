/*
 * Shell Crackers' map dressing (Pretty only): what the six block maps are drawn with on top of, or in place of, their plain blocks.
 *
 *   const PROPS = window.SCProps(THREE, S, X)     S: ../chromaflage/shapes.js. X: the block world (index.html)
 *   PROPS.reset()                                 a new map is being built
 *   PROPS.rec(kind, boxes, o, mirrored)           the map builder says what it just made out of blocks (a car, a tank, stairs ...)
 *   PROPS.plan()                                  works out what will be drawn, and marks in PROPS.hid the blocks that are drawn as
 *                                                 something else (meshBlocks leaves those out)
 *   PROPS.draw(out, light)                        adds the shapes to meshBlocks' lists, one per texture, so they cost no draw call
 *
 * LOOKS ONLY. The blocks are never changed: walking, shots, sight lines and the bots all still use them. So a shape has to fill the
 * blocks it stands for: nothing solid-looking where there is no block and no gap where there is one, to within about 15 cm (thin
 * things like leaves, a lamp's arm or a rail excepted), or somebody would hide behind nothing or shoot at a wall that isn't there.
 * Trees, crates, hay, sandbags, containers, lamps, window and door frames, wall tops and roof edges are found by looking at the
 * finished blocks, so a new map gets them for nothing; the rest is recorded by the builder. A recorded thing that a later wall or
 * tunnel has cut into is left as blocks.
 */
window.SCProps = function (THREE, S, X) {
  'use strict';
  const { W, HY, G, M_, MATV, vget, vIdx, vox } = X, WW = W * W, PI = Math.PI, TAU = PI * 2, { sin, cos, abs, max, min, floor } = Math, GY = G * .5;
  const { rbox, turn, curve, tube, beam, slab, roundRect } = S, hid = new Uint8Array(W * W * HY);
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t;
  const rnd = (x, y, z) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const noise = (x, y, z) => { const i = floor(x), j = floor(y), k = floor(z), f = (v) => v * v * (3 - 2 * v), a = f(x - i), b = f(y - j), c = f(z - k), r = (p, q, s) => rnd(i + p, j + q, k + s); return lerp(lerp(lerp(r(0, 0, 0), r(1, 0, 0), a), lerp(r(0, 1, 0), r(1, 1, 0), a), b), lerp(lerp(r(0, 0, 1), r(1, 0, 1), a), lerp(r(0, 1, 1), r(1, 1, 1), a), b), c); };
  const tone = (hex, k) => { const f = (v) => clamp(Math.round(v * k), 0, 255); return f(hex >> 16) << 16 | f(hex >> 8 & 255) << 8 | f(hex & 255); };
  const solid = (x, y, z) => { const m = vget(x, y, z); return m !== 0 && m !== M_.WATER && m !== M_.BARRIER; }, air = (x, y, z) => !solid(x, y, z);
  let recs = [], jobs = [], out = null, light = null, tris = 0; const col = new THREE.Color();

  // ---- adding a shape. key: the texture it is drawn with, hex: its colour, sc: metres per repeat [across, up]
  // This is S.finish (shapes.js) and the copying after it in one go, with no lists made on the way, because it handles every point of
  // every shape on the map. A point is split where the triangles that share it face different ways, as there; `slot` remembers which
  // new point an old one became for each way (0 to 5, +6 with the grain turned, 12 its own u and v).
  let slot = new Int32Array(13 * 4096);
  function put(key, hex, g, sc, tint) {
    const B = out[key] || (out[key] = X.list()), P = g.P, N = g.N, U = g.U, I = g.I, H = g.H, n = g.n, s0 = sc ? sc[0] : 2, s1 = sc ? sc[1] || sc[0] : 2, F = Math.fround; col.set(hex);
    if (slot.length < n * 13) slot = new Int32Array(n * 16); else slot.fill(0, 0, n * 13);
    B.room(I.length, I.length); const BP = B.p, BN = B.n, BU = B.uv, BC = B.c, BI = B.ix; let nv = B.nv, ni = B.ni;
    for (let t = 0; t < I.length; t += 3) {
      const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, ax = P[a], ay = P[a + 1], az = P[a + 2], px = P[b] - ax, py = P[b + 1] - ay, pz = P[b + 2] - az, qx = P[c] - ax, qy = P[c + 1] - ay, qz = P[c + 2] - az;
      const mx = py * qz - pz * qy, my = pz * qx - px * qz, mz = px * qy - py * qx, x_ = abs(mx), y_ = abs(my) * 1.02, z_ = abs(mz) * 1.01; if (x_ + y_ + z_ < 1e-12) continue;
      const how = H[t / 3], way = how === 2 ? 12 : (y_ >= x_ && y_ >= z_ ? (my > 0 ? 2 : 3) : z_ >= x_ ? (mz > 0 ? 4 : 5) : (mx > 0 ? 0 : 1)) + how * 6;
      for (let e = 0; e < 3; e++) {
        const q = I[t + e], k = q * 13 + way; let v = slot[k];
        if (v === 0) {
          const x = F(P[q * 3]), y = F(P[q * 3 + 1]), z = F(P[q * 3 + 2]), nx = F(N[q * 3]), ny = F(N[q * 3 + 1]), nz = F(N[q * 3 + 2]), f = (way % 6) >> 1; let u, w;
          if (way >= 12) { u = F(U[q * 2]); w = F(U[q * 2 + 1]); } else { if (f === 1) { u = x / s0; w = z / s0; } else if (f === 0) { u = z / s0; w = y / s1; } else { u = x / s0; w = y / s1; } if (way >= 6) { const o = u; u = w * s1 / s0; w = o * s0 / s1; } }
          const l = light(x, y, z, nx, ny, nz) * (tint ? tint(x, y, z, nx, ny, nz) : 1), i3 = nv * 3;
          BP[i3] = x; BP[i3 + 1] = y; BP[i3 + 2] = z; BN[i3] = nx; BN[i3 + 1] = ny; BN[i3 + 2] = nz; BU[nv * 2] = u; BU[nv * 2 + 1] = w; BC[i3] = col.r * l; BC[i3 + 1] = col.g * l; BC[i3 + 2] = col.b * l;
          slot[k] = v = ++nv;
        }
        BI[ni++] = v - 1;
      }
    }
    tris += (ni - B.ni) / 3; B.nv = nv; B.ni = ni;
  }
  // Smooth shading, as Shape.soft in shapes.js (points in the same place are shaded as one), without a text key for every point: the
  // places are kept in a small table by their rounded numbers. Set on this game's own copy of the shapes only.
  Object.getPrototypeOf(S.G()).soft = function (from, crease) {
    const P = this.P, N = this.N, I = this.I, n = this.n, m = n - from; if (m <= 0) return this;
    let size = 16; while (size < m * 2) size *= 2; const mask = size - 1, tab = new Int32Array(size), K = new Int32Array(m * 3), id = new Int32Array(n), acc = new Float64Array(m * 3); let k = 0;
    for (let i = 0; i < m; i++) {
      const o = (from + i) * 3, x = Math.round(P[o] * 2e4), y = Math.round(P[o + 1] * 2e4), z = Math.round(P[o + 2] * 2e4); let h = Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791); h = (h ^ h >>> 15) & mask;
      for (;;) { const j = tab[h]; if (!j) { K[k * 3] = x; K[k * 3 + 1] = y; K[k * 3 + 2] = z; id[from + i] = k; tab[h] = ++k; break; } const q = (j - 1) * 3; if (K[q] === x && K[q + 1] === y && K[q + 2] === z) { id[from + i] = j - 1; break; } h = h + 1 & mask; }
    }
    for (let t = 0; t < I.length; t += 3) {
      const a = I[t], b = I[t + 1], c = I[t + 2]; if (a < from) continue; const A = a * 3, B = b * 3, C = c * 3, ax = P[A], ay = P[A + 1], az = P[A + 2], px = P[B] - ax, py = P[B + 1] - ay, pz = P[B + 2] - az, qx = P[C] - ax, qy = P[C + 1] - ay, qz = P[C + 2] - az, nx = py * qz - pz * qy, ny = pz * qx - px * qz, nz = px * qy - py * qx;
      let q = id[a] * 3; acc[q] += nx; acc[q + 1] += ny; acc[q + 2] += nz; q = id[b] * 3; acc[q] += nx; acc[q + 1] += ny; acc[q + 2] += nz; q = id[c] * 3; acc[q] += nx; acc[q + 1] += ny; acc[q + 2] += nz;
    }
    for (let i = 0; i < m; i++) {
      const q = id[from + i] * 3, x = acc[q], y = acc[q + 1], z = acc[q + 2], l = Math.hypot(x, y, z) || 1, nx = x / l, ny = y / l, nz = z / l, o = (from + i) * 3; if (abs(x) + abs(y) + abs(z) < 1e-12) continue;
      if (crease && nx * N[o] + ny * N[o + 1] + nz * N[o + 2] < crease) continue; N[o] = nx; N[o + 1] = ny; N[o + 2] = nz;
    }
    return this;
  };
  // a local drawing board: shapes are made round (0, 0, 0) facing +x, then turned and moved into place
  const board = (x, y, z, ry) => (key, hex, fn, sc, tint) => { const g = S.G(); fn(g); if (g.n) put(key, hex, g.move(0, { x, y, z, ry: ry || 0 }), sc, tint); };
  const boxAt = (g, x0, y0, z0, x1, y1, z1, r, skip) => rbox(g, x0, y0, z0, x1, y1, z1, r || 0, r ? 1 : 0, skip ? { skip } : null);
  const ENDS = [2, 3];   // (faces: 0 +x, 1 -x, 2 top, 3 underside, 4 +z, 5 -z)
  const outline = (o, r, n) => { const q = []; o.forEach((p, i) => { const a = o[(i + o.length - 1) % o.length], c = o[(i + 1) % o.length], k = p[2] == null ? r : p[2], d1 = Math.hypot(a[0] - p[0], a[1] - p[1]), d2 = Math.hypot(c[0] - p[0], c[1] - p[1]), t = min(k, d1 * .48, d2 * .48); if (t < 1e-3) { q.push([p[0], p[1]]); return; } const A = [p[0] + (a[0] - p[0]) / d1 * t, p[1] + (a[1] - p[1]) / d1 * t], B = [p[0] + (c[0] - p[0]) / d2 * t, p[1] + (c[1] - p[1]) / d2 * t]; for (let j = 0; j <= n; j++) { const u = j / n, v = 1 - u; q.push([v * v * A[0] + 2 * u * v * p[0] + u * u * B[0], v * v * A[1] + 2 * u * v * p[1] + u * u * B[1]]); } }); return q; };
  const area = (o) => o.reduce((s, p, i) => { const q = o[(i + 1) % o.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0);
  // a shape seen from the side (x along, y up), hw to each side in z
  const side = (g, o, hw, b, z) => slab(g, area(o) < 0 ? o.slice().reverse() : o, { o: [0, 0, (z || 0) - hw], u: [1, 0, 0], v: [0, 1, 0] }, hw * 2, b || 0, b || 0);
  // rings of an outline [[x, z] ...] stacked up: rows of [height, how far in, extra], closed on top
  function stack(g, o, rows, fn) {
    const st = g.n, n = o.length, nor = o.map((p, i) => { const a = o[(i + n - 1) % n], b = o[(i + 1) % n], x = b[1] - a[1], z = a[0] - b[0], l = Math.hypot(x, z) || 1; return [x / l, z / l]; }), sg = area(o) > 0 ? 1 : -1;
    rows.forEach((r, k) => o.forEach((p, i) => { let x = p[0] - nor[i][0] * sg * r[1], z = p[1] - nor[i][1] * sg * r[1], y = r[0]; if (fn) { const q = fn(x, y, z, nor[i][0] * sg, nor[i][1] * sg, k, i); x = q[0]; y = q[1]; z = q[2]; } g.v(x, y, z, nor[i][0] * sg, 0, nor[i][1] * sg); }));
    for (let k = 0; k < rows.length - 1; k++) for (let i = 0; i < n; i++) { const a = st + k * n + i, b = st + k * n + (i + 1) % n, c = b + n, d = a + n; if (sg > 0) g.q(a, d, c, b); else g.q(a, b, c, d); }
    const top = st + (rows.length - 1) * n; let cx = 0, cz = 0, cy = 0; for (let i = 0; i < n; i++) { cx += g.P[(top + i) * 3]; cy += g.P[(top + i) * 3 + 1]; cz += g.P[(top + i) * 3 + 2]; } const c = g.v(cx / n, cy / n + (rows.dome || 0), cz / n, 0, 1, 0); for (let i = 0; i < n; i++) if (sg > 0) g.t(c, top + (i + 1) % n, top + i); else g.t(c, top + i, top + (i + 1) % n);
    return g.soft(st, rows.crease == null ? .35 : rows.crease);
  }
  // the outline of a set of blocks seen from above, its corners cut twice so steps read as a curve
  function footprint(cells, cuts) {
    const has = new Set(cells.map(([x, z]) => x + ',' + z)), next = new Map(); for (const [x, z] of cells) { const e = (a, b) => next.set(a.join(), b); if (!has.has(x + ',' + (z - 1))) e([x, z], [x + 1, z]); if (!has.has((x + 1) + ',' + z)) e([x + 1, z], [x + 1, z + 1]); if (!has.has(x + ',' + (z + 1))) e([x + 1, z + 1], [x, z + 1]); if (!has.has((x - 1) + ',' + z)) e([x, z + 1], [x, z]); }
    let k = next.keys().next().value, o = []; for (let i = 0; i < 400 && next.has(k); i++) { const p = next.get(k); o.push(p); next.delete(k); k = p.join(); }
    o = o.filter((p, i) => { const a = o[(i + o.length - 1) % o.length], b = o[(i + 1) % o.length]; return (p[0] - a[0]) * (b[1] - p[1]) !== (p[1] - a[1]) * (b[0] - p[0]); });
    for (let c = 0; c < cuts; c++) { const q = []; o.forEach((p, i) => { const b = o[(i + 1) % o.length]; q.push([lerp(p[0], b[0], .25), lerp(p[1], b[1], .25)], [lerp(p[0], b[0], .75), lerp(p[1], b[1], .75)]); }); o = q; }
    return o;
  }

  // =====================================================================
  //  Leaves: every exposed leaf block face, halved and pulled into a lumpy crown, with leaves sticking out of it
  // =====================================================================
  function* crown(cells, hex) {
    const L = new Set(cells.map((c) => c.join())), V = new Map(), quads = [], isL = (x, y, z) => L.has(x + ',' + y + ',' + z);
    const key = (x, y, z) => x + ',' + y + ',' + z, vert = (x, y, z) => { const k = key(x, y, z); let v = V.get(k); if (!v) { v = { p: [x * .5, y * .5, z * .5], n: [0, 0, 0], a: [], i: V.size }; V.set(k, v); } return v; };   // (half-metre lattice)
    for (const [x, y, z] of cells) for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) {
      if (isL(x + dx, y + dy, z + dz)) continue; const X0 = x * 2, Z0 = z * 2;
      const add = (c) => { const q = c.map((p) => vert(p[0], p[1], p[2])); for (const v of q) { v.n[0] += dx; v.n[1] += dy; v.n[2] += dz; } for (let i = 0; i < 4; i++) { q[i].a.push(q[(i + 1) % 4], q[(i + 3) % 4]); } quads.push([q, dx, dy, dz]); };
      for (let i = 0; i < 2; i++) if (dx) { const a = X0 + (dx > 0 ? 2 : 0), c = [[a, y, Z0 + i], [a, y + 1, Z0 + i], [a, y + 1, Z0 + i + 1], [a, y, Z0 + i + 1]]; add(dx > 0 ? c : c.reverse()); } else if (dz) { const a = Z0 + (dz > 0 ? 2 : 0), c = [[X0 + i, y, a], [X0 + i + 1, y, a], [X0 + i + 1, y + 1, a], [X0 + i, y + 1, a]]; add(dz > 0 ? c : c.reverse()); }
        else for (let j = 0; j < 2; j++) { const a = y + (dy > 0 ? 1 : 0), c = [[X0 + i, a, Z0 + j], [X0 + i, a, Z0 + j + 1], [X0 + i + 1, a, Z0 + j + 1], [X0 + i + 1, a, Z0 + j]]; add(dy > 0 ? c : c.reverse()); }
    }
    yield; const vs = [...V.values()]; for (let k = 0; k < 2; k++) { const np = vs.map((v) => { const m = [0, 0, 0]; for (const a of v.a) for (let e = 0; e < 3; e++) m[e] += a.p[e] / v.a.length; return m.map((q, e) => lerp(v.p[e], q, .5)); }); vs.forEach((v, i) => (v.p = np[i])); }
    for (const v of vs) { const l = Math.hypot(...v.n) || 1, n = v.n.map((q) => q / l), k = .1 + (noise(v.p[0] * 1.15 + 9, v.p[1] * 1.3, v.p[2] * 1.15) - .5) * .46 + (rnd(v.p[0] * 40, v.p[1] * 40, v.p[2] * 40) - .5) * .08; v.p = v.p.map((q, e) => q + n[e] * k); v.k = k; }
    yield; const g = S.G(); for (const v of vs) v.g = g.v(...v.p, 0, 1, 0); for (const [q] of quads) if (((q[0].i + q[1].i) & 1)) g.q(q[0].g, q[1].g, q[2].g, q[3].g); else g.q(q[1].g, q[2].g, q[3].g, q[0].g);
    g.soft(0); const lo = Math.min(...vs.map((v) => v.p[1])), hi = Math.max(...vs.map((v) => v.p[1])), shade = (y) => lerp(.72, 1.12, clamp((y - lo) / (hi - lo), 0, 1));
    const lump = new Map(vs.map((v) => [v.p.map((q) => Math.round(q * 1e3)).join(), v.k]));
    put('leaves', hex, g, [2, 2], (x, y, z) => shade(y) * lerp(.74, 1.1, clamp(((lump.get([x, y, z].map((q) => Math.round(q * 1e3)).join()) || .1) + .1) / .38, 0, 1)));
    // loose leaves, seen from both sides
    yield; const h = S.G(); quads.forEach(([q, dx, dy, dz], i) => {
      if (rnd(i, 1, 0) < (dy < 0 ? .75 : .42)) return; for (let k = 0; k < 1; k++) {
        const r = (e) => rnd(q[0].p[0] * 97 + i, k * 7 + e, q[0].p[2] * 97), u = r(0), v = r(1), c = [0, 1, 2].map((e) => lerp(lerp(q[0].p[e], q[1].p[e], u), lerp(q[3].p[e], q[2].p[e], u), v)), n = [dx + (r(2) - .5) * 1.3, dy + (r(3) - .35) * 1.3, dz + (r(4) - .5) * 1.3], l = Math.hypot(...n), d = n.map((e) => e / l);
        let s = [d[2], (r(5) - .5) * .8, -d[0]]; const sl = Math.hypot(...s) || 1; s = s.map((e) => e / sl); const len = .2 + r(6) * .17, w = .085 + r(7) * .035, a = c.map((e, j) => e - d[j] * .05), m = c.map((e, j) => e + d[j] * len * .5), t = c.map((e, j) => e + d[j] * len - (j === 1 ? .05 : 0));
        for (const f of [1, -1]) { const nn = [s[1] * d[2] - s[2] * d[1], s[2] * d[0] - s[0] * d[2], s[0] * d[1] - s[1] * d[0]].map((e) => e * f * .35 + .3 * (e * f > 0 ? 1 : 0)); nn[1] += .7; const nl = Math.hypot(...nn), N = nn.map((e) => e / nl), A = h.v(...a, ...N), B = h.v(m[0] + s[0] * w, m[1] + s[1] * w, m[2] + s[2] * w, ...N), C = h.v(...t, ...N), D = h.v(m[0] - s[0] * w, m[1] - s[1] * w, m[2] - s[2] * w, ...N); if (f > 0) h.q(A, B, C, D); else h.q(A, D, C, B); }
      }
    });
    yield; put('leaves', tone(hex, 1.12), h, [2, 2], (x, y) => shade(y));
  }
  const BARK = 0x7d5433;
  // a trunk filling one column of blocks, y0 to y1 in metres: a rounded square, ridged, spreading a little at the foot
  function trunk(cx, cz, y0, y1, hex, slim) {
    const n = 16, o = []; for (let i = 0; i < n; i++) { const a = i / n * TAU, c = cos(a), s = sin(a), k = .5 / Math.pow(Math.pow(abs(c), 3.6) + Math.pow(abs(s), 3.6), 1 / 3.6); o.push([c * k, s * k]); }
    const H = y1 - y0, rows = []; for (let k = 0; k <= 5; k++) { const t = k / 5; rows.push([y0 + H * Math.pow(t, 1.25), (slim || .03) + .05 * sin(t * PI * .9) - .07 * Math.pow(1 - t, 6)]); }
    const g = S.G(); rows.crease = -1; stack(g, o.map((p) => [p[0] + cx, p[1] + cz]), rows, (x, y, z, nx, nz, k, i) => { const q = (i % 2 ? .022 : -.022) + (noise(i * .9 + cx, y * .9, cz) - .5) * .05; return [x + nx * q, y, z + nz * q]; });
    put('plain', hex, g, [1, 1], (x, y, z, nx, ny, nz) => { const d = Math.hypot(x - cx, z - cz) / .5; return .82 + .5 * clamp(d - .82, -.2, .3) + (noise(x * 3, y * 1.2, z * 3) - .5) * .3; });
  }
  function tree(cx, cz, y0, y1, seed) {
    trunk(cx, cz, y0, y1, BARK); const b = board(cx, 0, cz);
    b('plain', BARK, (g) => { for (let i = 0; i < 4; i++) { const a = i * PI / 2 + .5 + rnd(seed, i, 1) * .6, l = 1 + rnd(seed, i, 2) * .45, y = y1 - 1.45 + rnd(seed, i, 3) * .35; S.sweep(g, curve([[cos(a) * .32, y, sin(a) * .32], [cos(a) * (.32 + l * .4), y + .2, sin(a) * (.32 + l * .4)], [cos(a) * (.4 + l), y + .85, sin(a) * (.4 + l)]], 2), S.ringSec(.1, 5), { size: (t) => [1.1 - .5 * t, 1.1 - .5 * t], caps: 0 }); } }, [1, 1]);
  }
  function palmTree(cx, cz, y0, y1, seed) {
    const g = S.G(), rows = [], H = y1 - y0, m = 9; for (let k = 0; k < m; k++) { rows.push([y0 + H * k / m, .02 + (k ? .05 : -.02)], [y0 + H * (k + .86) / m, .07 + .02 * k / m]); } rows.push([y1, .16]); rows.crease = .5;
    const o = []; for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, c = cos(a), s = sin(a), k = .5 / Math.pow(Math.pow(abs(c), 3) + Math.pow(abs(s), 3), 1 / 3); o.push([cx + c * k, cz + s * k]); } stack(g, o, rows); put('plain', 0x9a7448, g, [1, 1], (x, y) => .82 + .28 * (((y - y0) / H * m) % 1));
    // fronds: a rib with leaflets each side, arching out and down; the four along the blocks are the fullest
    const top = y1 + .1, f = S.G(); f.own = false;
    for (let i = 0; i < 12; i++) {
      const main = i < 4, a = main ? i * PI / 2 : i * PI / 4 + (i > 7 ? .4 : .02) + rnd(seed, i, 5) * .2, len = main ? 2.5 : 2.1 + rnd(seed, i, 6) * .5, up = main ? .34 : i > 7 ? .85 : .5, dr = main ? .62 : i > 7 ? .7 : 1.15, n = 7, dir = [cos(a), sin(a)], P = (t) => [cx + dir[0] * len * t, top + up * sin(t * PI * .62) - dr * t * t, cz + dir[1] * len * t];
      for (let k = 0; k < n; k++) for (const s of [1, -1]) { const t0 = k / n + .02, t1 = min(1, t0 + .16), A = P(t0), B = P(t1), w = (main ? .52 : .42) * sin(PI * (.2 + .78 * (k + .5) / n)), tp = [lerp(A[0], B[0], .9) - dir[1] * s * w + dir[0] * .16, lerp(A[1], B[1], .9) - w * .42, lerp(A[2], B[2], .9) + dir[0] * s * w + dir[1] * .16];
        for (const q of [1, -1]) { const N = [-dir[1] * s * .35, .94 * (q > 0 ? 1 : .4), dir[0] * s * .35], x = f.v(...A, ...N), y = f.v(...B, ...N), z = f.v(...tp, ...N); if (s * q > 0) f.t(x, z, y); else f.t(x, y, z); } }
    }
    put('leaves', 0x63ab45, f, [2, 2], (x, y, z) => .8 + .3 * clamp(Math.hypot(x - cx, z - cz) / 2, 0, 1)); const b = board(cx, y1, cz); b('plain', 0x7a4f28, (h) => { for (let i = 0; i < 5; i++) { const st = h.n; turn(h, [[0, -.14], [.1, -.09], [.14, 0], [.1, .09], [0, .14]], 8); h.move(st, { x: cos(i * 1.3) * .3, z: sin(i * 1.3) * .3, y: -.16 }); } }, [1, 1]);
    // the crown is one block thick: something solid where shots stop
    b('leaves', 0x4f8a38, (h) => { for (let i = 0; i < 4; i++) { const st = h.n; boxAt(h, .3, -.42, -.2, 2.2, -.16, .2, .1); h.bend(st, (p) => { const t = clamp((p[0] - .3) / 1.9, 0, 1); p[1] += .16 - .3 * t * t; p[2] *= 1.3 - .8 * t; }); h.move(st, { ry: i * PI / 2 }); } }, [2, 2]);
  }
  function cactusAt(cells, seed) {
    // each run of blocks is one ribbed, round-ended limb
    const o = []; const n = 16; for (let i = 0; i < n; i++) { const a = i / n * TAU, c = cos(a), s = sin(a), k = .5 / Math.pow(Math.pow(abs(c), 3.4) + Math.pow(abs(s), 3.4), 1 / 3.4) - (i % 2 ? .055 : 0); o.push([c * k, s * k]); }
    const [main, ...arms] = cells; const G0 = 0x4c9a57; const limb = (x, z, y0, y1, k) => { const g = S.G(), rows = [[y0, .02 + k], [y0 + .12, k], [y1 - .3, k], [y1 - .13, .06 + k], [y1 - .03, .18 + k], [y1, .32 + k]]; rows.crease = -1; rows.dome = .02; stack(g, o.map((p) => [p[0] + x, p[1] + z]), rows); put('plain', G0, g, [1, 1], (X0, y, Z0) => .72 + .9 * clamp(Math.hypot(X0 - x, Z0 - z) - .36, 0, .24) + .08 * noise(X0 * 5, y * 3, Z0 * 5)); };
    limb(main[0] + .5, main[2] + .5, main[1] * .5, main[4] * .5 + .5, 0); for (const a of arms) { const dx = a[0] - main[0], dz = a[2] - main[2]; limb(a[0] + .5 - dx * .06, a[2] + .5 - dz * .06, a[1] * .5, a[4] * .5 + .5, .05); const b = board(main[0] + .5, a[1] * .5 + .22, main[2] + .5, Math.atan2(-dz, dx)); b('plain', G0, (g) => { const st = g.n; turn(g, [[.2, .3], [.21, .8]], 10); g.move(st, { rz: -PI / 2 }); }, [1, 1], () => .85); }
    // spines and a flower
    board(main[0] + .5, 0, main[2] + .5)('plain', 0xf4ead0, (g) => { for (let i = 0; i < 16; i++) { const a = (floor(rnd(seed, i, 0) * 8) + .5) / 8 * TAU, y = lerp(main[1] * .5 + .2, main[4] * .5 + .3, rnd(seed, i, 1)), c = cos(a), s = sin(a), r = .49; const A = g.v(c * r - s * .012, y, s * r + c * .012, c, .3, s), B = g.v(c * r + s * .012, y, s * r - c * .012, c, .3, s), C = g.v(c * (r + .1), y + .05, s * (r + .1), c, .3, s); g.t(A, C, B); g.t(A, B, C); } }, [1, 1]);
    board(main[0] + .5, main[4] * .5 + .5, main[2] + .5)('plain', 0xf26d8f, (g) => { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, P = (t, w, h) => [cos(a) * t - sin(a) * w, h, sin(a) * t + cos(a) * w], v = [P(.02, 0, 0), P(.09, -.055, .07), P(.15, 0, .12), P(.09, .055, .07)].map((p) => g.v(...p, 0, 1, 0)); g.q(v[0], v[3], v[2], v[1]); g.q(v[0], v[1], v[2], v[3]); } turn(g, [[.05, 0], [.04, .05], [0, .07]], 6); }, [1, 1]);
  }

  // =====================================================================
  //  Crates, hay, sandbags
  // =====================================================================
  const WOODS = [0xc99a5e, 0xd6aa6c, 0xb98850, 0xcfa262];
  // one exposed side of a crate: planks set back inside a frame of boards, a brace across. c: middle of the face, U V: its axes, N: outwards
  function crateFace(g, h, c, U, V, N, w, t, seed, lid) {
    const P = (u, v, n) => [0, 1, 2].map((e) => c[e] + U[e] * u + V[e] * v + N[e] * n), quad = (G_, a, b, d, e, nn) => { const i = [a, b, d, e].map((p) => G_.v(...p, ...nn)); G_.q(i[0], i[1], i[2], i[3]); };
    const F = .115, D = -.04, a = w / 2, b = t / 2, m = P(0, 0, 0).map((_, e) => N[e]); quad(h, P(-a + F * .8, -b + F * .8, D), P(a - F * .8, -b + F * .8, D), P(a - F * .8, b - F * .8, D), P(-a + F * .8, b - F * .8, D), m);
    // a board from (u0, v0) to (u1, v1), q wide, standing from D to n with its long edges cut
    const plank = (u0, v0, u1, v1, q, n) => { const l = Math.hypot(u1 - u0, v1 - v0), du = (u1 - u0) / l, dv = (v1 - v0) / l, k = .012, at = (s, x, z) => P(u0 + du * s - dv * x, v0 + dv * s + du * x, z), nn = (x) => [0, 1, 2].map((e) => N[e] * .5 + (-dv * U[e] + du * V[e]) * x * .86); quad(g, at(0, -q + k, n), at(l, -q + k, n), at(l, q - k, n), at(0, q - k, n), m); quad(g, at(0, q - k, n), at(l, q - k, n), at(l, q, D), at(0, q, D), nn(1)); quad(g, at(0, -q, D), at(l, -q, D), at(l, -q + k, n), at(0, -q + k, n), nn(-1)); };
    const f = F / 2, e = lid ? 0 : .003; if (!lid) { if (seed < .5) plank(-a + F, -b + F, a - F, b - F, .05, -.014); else plank(-a + F, b - F, a - F, -b + F, .05, -.014); } else { plank(-a, 0, a, 0, .055, -.012); }
    const lo = lid ? 0 : .014, E = F - .022; plank(-a, -b + f - lo, a, -b + f - lo, f, 0); plank(-a, b - f, a, b - f, f, 0); plank(-a + f, -b + E - lo, -a + f, b - E, f, -e); plank(a - f, -b + E - lo, a - f, b - E, f, -e);   // (posts run a little way under the rails, and the lowest rail into the floor, so no light shows at the corners)
  }
  function* crates(list) {
    let n = 0; for (const [x, y, z, h] of list) {
      if (++n % 6 === 0) yield;
      const s = rnd(x, y, z), hex = WOODS[floor(s * 4)], g = S.G(), k = S.G(), y0 = y * .5, H = h * .5, open = (dx, dz) => { for (let i = 0; i < h; i++) if (air(x + dx, y + i, z + dz) || hid[vIdx(x + dx, y + i, z + dz)] && vget(x + dx, y + i, z + dz) !== M_.CRATE) return true; return false; };
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (open(dx, dz)) crateFace(g, k, [x + .5 + dx * .5, y0 + H / 2, z + .5 + dz * .5], [dz, 0, -dx], [0, 1, 0], [dx, 0, dz], 1, H, rnd(x + dx, y, z + dz), 0);
      if (air(x, y + h, z)) crateFace(g, k, [x + .5, y0 + H, z + .5], [1, 0, 0], [0, 0, -1], [0, 1, 0], 1, 1, 0, 1);
      put('plank', hex, g, [1.6, 1.6], () => .94 + s * .1); put('plank', tone(hex, .74), k, [1, 1]);
    }
  }
  function hayStack(b) {
    const [x0, y0, z0, x1, y1, z1] = b, X = x1 - x0 + 1, Z = z1 - z0 + 1, n = y1 - y0 + 1, g = S.G(), t = S.G(), s = S.G();
    boxAt(s, x0 + .1, y0 * .5, z0 + .1, x1 + .9, (y1 + 1) * .5 - .1, z1 + .9); put('hay', 0x9a7a38, s, [1, 1]);
    for (let k = 0; k < n; k++) { const ax = X % 2 && Z % 2 ? X >= Z : X % 2 ? false : Z % 2 ? true : k % 2 === 0, LX = ax ? 2 : 1, LZ = ax ? 1 : 2;
      for (let z = z0; z <= z1; z += LZ) for (let x = x0; x <= x1; x += LX) { const w = min(LX, x1 + 1 - x), d = min(LZ, z1 + 1 - z), j = (e) => (rnd(x, k * 3 + e, z) - .5) * .03, ya = (y0 + k) * .5, A = [x + .012 + j(0) * .4, ya + .004, z + .012 + j(1) * .4], B = [x + w - .012 + j(2) * .4, ya + .5 - .004, z + d - .012 + j(3) * .4]; rbox(g, ...A, ...B, .07, 1);
        for (const q of [.28, .72]) if (ax) { const c = lerp(A[0], B[0], q); boxAt(t, c - .018, A[1] - .003, A[2] - .008, c + .018, B[1] + .008, B[2] + .008, 0, [0, 1, 3]); } else { const c = lerp(A[2], B[2], q); boxAt(t, A[0] - .008, A[1] - .003, c - .018, B[0] + .008, B[1] + .008, c + .018, 0, [4, 5, 3]); }
        // stray straws
        for (let i = 0; i < 7; i++) { const a = rnd(x * 7 + i, k, z) * TAU, px = lerp(A[0], B[0], rnd(x, i, z + k)), pz = lerp(A[2], B[2], rnd(z, i, x + k)), e = i % 2; const p = e ? [i % 4 === 1 ? A[0] : B[0], lerp(A[1], B[1], rnd(i, x, z)), pz] : [px, B[1], pz], d = e ? [i % 4 === 1 ? -.1 : .1, .04, cos(a) * .12] : [cos(a) * .14, .07, sin(a) * .14]; const N = [0, 1, 0], v = [g.v(p[0], p[1], p[2], ...N), g.v(p[0] + .012, p[1] + .004, p[2] + .012, ...N), g.v(p[0] + d[0], p[1] + d[1], p[2] + d[2], ...N)]; g.t(...v); g.t(v[0], v[2], v[1]); } } }
    put('hay', 0xffffff, g, [1, 1], (x, y, z) => .94 + .12 * noise(x * 1.4, y * 2, z * 1.4)); put('plain', 0xb5502f, t, [1, 1]);
  }
  function sandbags(b) {
    const [x0, y0, z0, x1, y1, z1] = b, X = x1 - x0 + 1, Z = z1 - z0 + 1, ax = X >= Z, L = ax ? X : Z, D = ax ? Z : X, n = (y1 - y0 + 1) * 2, g = S.G(), core = S.G(); boxAt(core, x0 + .12, y0 * .5, z0 + .12, x1 + .88, (y1 + 1) * .5 - .1, z1 + .88); put('plain', 0x8f7d57, core, [1, 1]);
    for (let k = 0; k < n; k++) for (let r = 0; r < D * 2; r++) for (let i = k % 2 ? -.5 : 0; i < L; i++) { const a = max(0, i), e = min(L, i + 1); if (e - a < .1) continue; const y = y0 * .5 + k * .25, st = g.n, w = e - a, q = rnd(x0 + i * 4, k, z0 + r); rbox(g, -w / 2 + .008, .002, -.247, w / 2 - .008, .262, .247, .085, 1, { skip: [3] }); g.bend(st, (p) => { const u = p[0] / (w / 2), v = p[2] / .247; p[1] = .13 + (p[1] - .13) * (1.06 - .26 * u * u - .1 * v * v); p[2] *= 1 - .1 * u * u; }); const c = a + w / 2, o = r * .5 + .25; g.move(st, ax ? { x: x0 + c, y, z: z0 + o + (q - .5) * .03, ry: (q - .5) * .05 } : { x: x0 + o + (q - .5) * .03, y, z: z0 + c, ry: PI / 2 + (q - .5) * .05 }); }
    put('plain', 0xd4bf90, g, [.5, .5], (x, y, z) => .88 + .22 * rnd(floor(x + (floor(y * 4) % 2) * .5) * 3, floor(y * 4 + .01), floor(z * 2)));
  }

  // =====================================================================
  //  Vehicles. Each is made facing +x round the middle of its blocks, its wheels on y = 0
  // =====================================================================
  const GLASS = 0x35506a, TYRE = 0x2a272c, HUB = 0xc9ced6, CHROME = 0xb9bec6;
  // a wheel in the plane of the side it is on; s: which side (+1 or -1 in z), z: its outer face
  function wheel(b, x, r, z, w, s) { b('plain', TYRE, (g) => { const st = g.n; turn(g, [[r * .97, 0], [r, w * .2], [r, w * .84], [r * .94, w, 1], [r * .6, w - .02]], r > .6 ? 20 : 15); g.move(st, { rx: s * PI / 2 }); g.move(st, { x, y: r, z: z - s * w }); }, [1, 1], (x0, y, z0, nx, ny, nz) => .85 + .3 * abs(nz)); b('plain', HUB, (g) => { const st = g.n; turn(g, [[r * .61, w - .03], [r * .54, w - .015, 1], [r * .46, w - .055], [r * .17, w - .05], [0, w - .012]], r > .6 ? 14 : 10); g.move(st, { rx: s * PI / 2 }); g.move(st, { x, y: r, z: z - s * w }); }, [1, 1]); }
  const both = (fn) => { fn(1); fn(-1); };
  // a flat pane on the side of a body: outline [[x, y] ...] at z, a hair proud
  const pane = (g, o, z, s, t) => side(g, o, t || .012, .006, z + s * (t || .012) * .4);
  const disc = (g, x, y, z, r, dir, d) => { const st = g.n; turn(g, [[r, 0], [r * .94, d || .03, 1], [0, (d || .03) * 1.4]], 10); g.move(st, { rz: dir === 'x' ? -PI / 2 : dir === '-x' ? PI / 2 : 0, rx: dir === 'z' ? PI / 2 : dir === '-z' ? -PI / 2 : 0 }); g.move(st, { x, y, z }); };
  function car(b, hex, q) {
    const R = .36, wx = 1.17, arch = (c) => [[c + .45, .2], [c + .4, .48], [c + .22, .74], [c, .82], [c - .22, .74], [c - .4, .48], [c - .45, .2]].map((p) => [p[0], p[1], .03]);
    b('plain', hex, (g) => side(g, outline([[-1.97, .2, .04], [-1.98, .8, .2], [-1.9, .97, .12], [1.9, .96, .14], [1.98, .74, .2], [1.98, .2, .04], ...arch(wx), ...arch(-wx)], .06, 3), .97, .07), [2, 2]);
    b('plain', hex, (g) => { const st = g.n; side(g, outline([[-1.06, .93], [-.94, 1.38, .16], [-.72, 1.49, .1], [.62, 1.49, .12], [.98, .93]], .03, 3), .93, .06); g.bend(st, (p) => { if (p[1] > 1) p[2] *= 1 - (p[1] - 1) * .16; }); }, [2, 2]);
    b('plain', 0x2b2830, (g) => { boxAt(g, -1.9, .14, -.88, 1.9, .5, .88); for (const c of [wx, -wx]) both((s) => { const st = g.n; turn(g, [[.44, 0], [0, .004]], 14); g.move(st, { rx: s * PI / 2 }); g.move(st, { x: c, y: .4, z: s * .72 }); }); }, [1, 1]);
    // glass: sides split by a pillar, front and back
    b('plain', GLASS, (g) => { both((s) => { for (const o of [[[-.86, 1], [-.78, 1.34], [-.68, 1.41], [-.12, 1.41], [-.12, 1]], [[-.03, 1], [-.03, 1.41], [.55, 1.41], [.78, 1]]]) { const st = g.n; pane(g, outline(o, .05, 2), s * .905, s); g.bend(st, (p) => { p[2] -= s * (p[1] - 1) * .13; }); } }); for (const [x0, y0, x1, y1] of [[1.0, .98, .73, 1.42], [-1.055, 1.0, -.955, 1.38]]) { const n = [y1 - y0, x0 - x1], l = Math.hypot(...n), nx = n[0] / l * Math.sign(x0), ny = abs(n[1]) / l, o = .012, A = g.v(x0 + nx * o, y0, -.76, nx, ny, 0), B = g.v(x0 + nx * o, y0, .76, nx, ny, 0), C = g.v(x1 + nx * o, y1 + ny * o, .68, nx, ny, 0), D = g.v(x1 + nx * o, y1 + ny * o, -.68, nx, ny, 0); if (x0 > 0) g.q(A, D, C, B); else g.q(A, B, C, D); } }, [1, 1], (x, y, z) => .8 + 1.1 * clamp(y - 1, 0, .5) + (abs((x + y * .8 + z * .3) % .7) < .12 ? .35 : 0));
    b('plain', CHROME, (g) => { rbox(g, 1.9, .24, -.93, 2.0, .42, .93, .04, 1); rbox(g, -2.0, .24, -.93, -1.9, .42, .93, .04, 1); both((s) => { for (const x of [-.32, .3]) boxAt(g, x, .82, s * .965, x + .16, 0.85, s * 1.0); }); }, [1, 1]);
    b('plain', 0xfff3cf, (g) => both((s) => disc(g, 1.955, .66, s * .66, .13, 'x', .035)), [1, 1], () => 1.25); b('plain', 0xe23b2e, (g) => both((s) => boxAt(g, -1.995, .6, s * .66 - .16, -1.94, .74, s * .66 + .16)), [1, 1], () => 1.2);
    b('plain', 0x2b2830, (g) => { boxAt(g, 1.95, .52, -.4, 1.99, .68, .4); both((s) => { for (const x of [-.95, -.07, .86]) boxAt(g, x, .3, s * .955, x + .014, .95, s * .981); rbox(g, .72, .98, s * .92, .9, 1.1, s * .92 + s * .12, .03, 1); }); boxAt(g, -.5 + q, .955, -.012, 1.86, .966, .012); }, [1, 1]);
    for (const x of [wx, -wx]) both((s) => wheel(b, x, R, s * .985, .26, s));
  }
  function bus(b, hex, L, H) {
    const h = L / 2, R = .42, wx = [h - 1.15, -h + 1.3], arch = (c) => [[c + .52, .22], [c + .46, .58], [c + .24, .84], [c, .92], [c - .24, .84], [c - .46, .58], [c - .52, .22]].map((p) => [p[0], p[1], .03]);
    b('plain', hex, (g) => side(g, outline([[-h + .02, .22, .03], [-h + .02, H - .02, .22], [h - .06, H - .02, .3], [h - .02, 1.1, .2], [h - .02, .22, .03], ...arch(wx[0]), ...arch(wx[1])], .06, 4), .97, .1), [2, 2]);
    b('plain', 0x2b2830, (g) => { boxAt(g, -h + .1, .16, -.88, h - .1, .6, .88); for (const c of wx) both((s) => { const st = g.n; turn(g, [[.5, 0], [0, .004]], 14); g.move(st, { rx: s * PI / 2 }); g.move(st, { x: c, y: .44, z: s * .7 }); }); both((s) => { boxAt(g, -h + .06, .98, s * .955, h - .06, 1.03, s * .985); }); }, [1, 1]);
    b('plain', GLASS, (g) => { both((s) => { const n = Math.round((L - 1.4) / .92), w = (L - 1.3) / n; for (let i = 0; i < n; i++) pane(g, outline([[-h + .3 + i * w, 1.2], [-h + .3 + i * w, H - .42], [-h + .2 + (i + 1) * w, H - .42], [-h + .2 + (i + 1) * w, 1.2]], .08, 2), s * .965, s); }); for (const e of [1, -1]) { const st = g.n; side(g, outline([[-.8, 1.12], [-.8, H - .4], [.8, H - .4], [.8, 1.12]], .1, 3), .012, .006, h - .012); g.move(st, { ry: e * PI / 2 }); } }, [1, 1], (x, y, z) => .85 + .45 * clamp(y - 1.2, 0, 1) + (abs((x + y * .8 + z * .4) % .9) < .13 ? .35 : 0));
    b('plain', CHROME, (g) => { for (const e of [1, -1]) rbox(g, e * (h - .07), .26, -.93, e * h, .5, .93, .03, 1); }, [1, 1]); b('plain', 0xfff3cf, (g) => both((s) => disc(g, h - .03, .76, s * .7, .13, 'x', .03)), [1, 1], () => 1.25); b('plain', 0xe23b2e, (g) => both((s) => rbox(g, -h, .68, s * .74 - .1, -h + .05, .88, s * .74 + .1, .02, 1)), [1, 1], () => 1.2);
    b('plain', tone(hex, .8), (g) => { rbox(g, -h + .5, H - .06, -.6, h - .7, H + .05, .6, .05, 1); }, [2, 2]); b('plain', 0xfffaf0, (g) => { const st = g.n; side(g, outline([[-.5, H - .33], [-.5, H - .13], [.5, H - .13], [.5, H - .33]], .05, 2), .012, .006, h - .02); g.move(st, { ry: PI / 2 }); }, [1, 1]);
    for (const x of wx) both((s) => wheel(b, x, R, s * .985, .28, s));
  }
  // the farm's tractor: 4 m long, a cab over the back half, big wheels outside the cab. Its nose is at +x
  function tractor(b) {
    const C = 0xd2493a, T = 0x3a3338;
    b('plain', C, (g) => { side(g, outline([[-.05, .42], [-.05, 1.0, .02], [1.72, .98, .2], [1.96, .74, .16], [1.96, .36, .06]], .05, 4), .82, .12); side(g, outline([[-1.96, .3], [-1.96, 1.05, .05], [.02, 1.05], [.02, .3]], .05, 2), .97, .05); }, [2, 2]);
    b('plain', T, (g) => { side(g, [[-1.8, .16], [-1.8, .45], [1.85, .45], [1.85, .16]], .6, .03); for (let i = 0; i < 6; i++) boxAt(g, 1.93, .44 + i * .075, -.5, 1.985, .475 + i * .075, .5); both((s) => { for (let i = 0; i < 4; i++) boxAt(g, .4 + i * .16, .55, s * .8, .48 + i * .16, .84, s * .832); }); const st = g.n; turn(g, [[.055, 0], [.055, .62], [.075, .63], [.075, .95], [.05, .97], [.05, 1.12]], 10); g.move(st, { x: 1.1, y: .95, z: -.45 }); }, [1, 1]);
    // cab: four posts, a roof, glass you can't see through (the blocks behind it stop shots)
    b('plain', C, (g) => { for (const x of [-1.93, -.11]) both((s) => boxAt(g, x, 1.0, s * .97, x + .13, 2.52, s * .84, .02)); }, [2, 2]);
    b('plain', GLASS, (g) => boxAt(g, -1.87, 1.04, -.92, -.05, 2.5, .92), [1, 1], (x, y, z) => .85 + .35 * clamp(y - 1.2, 0, 1) + (abs((x + y * .8 + z * .7) % .8) < .1 ? .35 : 0));
    b('metal', 0xf3eee4, (g) => { const st = g.n; rbox(g, -2.02, 2.5, -1.03, .06, 2.99, 1.03, .16, 2); }, [1, 2]); b('plain', 0xffb52e, (g) => { const st = g.n; turn(g, [[.09, 0], [.09, .1], [.05, .16], [0, .17]], 10); g.move(st, { x: -1, y: 2.98 }); }, [1, 1], () => 1.2);
    b('plain', 0xfff3cf, (g) => both((s) => disc(g, 1.93, .82, s * .62, .1, 'x', .05)), [1, 1], () => 1.25);
    both((s) => {   // (each big wheel's blocks are 2 m by 1.5 m: a mudguard fills the corners the tyre leaves)
      wheel(b, -1, .74, s * 1.97, .8, s); b('plain', C, (g) => side(g, [...Array.from({ length: 9 }, (_, i) => { const a = i / 8 * PI; return [-1 + cos(a) * .99, .62 + sin(a) * .88]; }), ...Array.from({ length: 9 }, (_, i) => { const a = PI - i / 8 * PI; return [-1 + cos(a) * .84, .62 + sin(a) * .78]; })], .47, .02, s * 1.49), [2, 2]); b('plain', T, (g) => side(g, Array.from({ length: 11 }, (_, i) => { const a = i / 10 * PI; return [-1 + cos(a) * .9, .5 + sin(a) * .9]; }), .1, 0, s * 1.12), [1, 1]);
      b('plain', T, (g) => { for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, st = g.n; boxAt(g, -.05, .71, -.36, .05, .775, .36); g.move(st, { rz: a }); g.move(st, { x: -1, y: .74, z: s * 1.57 }); } }, [1, 1]);
      wheel(b, 1.5, .48, s * 1.9, .72, s); b('plain', C, (g) => side(g, outline([[1.02, .86], [1.12, 1.0], [1.88, 1.0], [1.98, .86]], .05, 2), .4, .02, s * 1.5), [2, 2]);
    });
  }
  // a tipper: 6 m of bed full of rubble, 2 m of cab. Its nose is at +x
  function tipper(b, hex) {
    b('plain', hex, (g) => { side(g, outline([[-3.98, .55], [-3.98, 1.46, .05], [1.96, 1.46], [1.96, .55]], .05, 2), 1.48, .04); for (let i = 0; i < 6; i++) both((s) => rbox(g, -3.8 + i * 1.1, .55, s * 1.44, -3.62 + i * 1.1, 1.48, s * 1.52, .02, 1)); both((s) => rbox(g, -4.0, 1.36, s * 1.36, 1.98, 1.54, s * 1.53, .03, 1)); }, [2, 2]);
    b('stone', 0xa89a86, (g) => { const st = g.n, nx = 12, nz = 6; for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) { const u = i / nx, v = j / nz; g.v(lerp(-3.9, 1.88, u), 1.42 + .22 * sin(u * PI) * sin(v * PI) + (rnd(i, j, 3) - .4) * .1 * (sin(u * PI) * sin(v * PI) > .05 ? 1 : 0), lerp(-1.36, 1.36, v), 0, 1, 0); } for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const a = st + i * (nz + 1) + j; g.q(a, a + 1, a + nz + 2, a + nz + 1); } g.soft(st); }, [3, 3]);
    b('plain', 0x2b2830, (g) => { boxAt(g, -3.9, .3, -1.2, 3.8, .75, 1.2); }, [1, 1]);
    b('plain', hex, (g) => side(g, outline([[2.02, .4], [2.02, 2.47, .12], [3.7, 2.47, .2], [3.97, 1.42, .1], [3.98, .4]], .05, 4), 1.47, .1), [2, 2]);
    b('plain', GLASS, (g) => { both((s) => pane(g, outline([[2.35, 1.5], [2.35, 2.2], [3.5, 2.2], [3.72, 1.5]], .09, 2), s * 1.468, s)); const A = g.v(3.975, 1.5, -1.25, .96, .25, 0), B = g.v(3.975, 1.5, 1.25, .96, .25, 0), C = g.v(3.795, 2.24, 1.2, .96, .25, 0), D = g.v(3.795, 2.24, -1.2, .96, .25, 0); g.q(A, D, C, B); }, [1, 1], (x, y, z) => .85 + .45 * clamp(y - 1.5, 0, 1) + (abs((x + y * .8 + z * .4) % .9) < .13 ? .35 : 0));
    b('plain', CHROME, (g) => { rbox(g, 3.9, .42, -1.44, 4.02, .68, 1.44, .03, 1); for (let i = 0; i < 4; i++) boxAt(g, 3.95, .82 + i * .11, -.7, 4.0, .87 + i * .11, .7); }, [1, 1]); b('plain', 0xfff3cf, (g) => both((s) => disc(g, 3.95, .98, s * 1.12, .14, 'x', .04)), [1, 1], () => 1.25);
    for (const x of [3.05, -.4, -2.6]) both((s) => wheel(b, x, .56, s * 1.49, .42, s));
  }
  // a shipping container: a frame round corrugated sides, doors at one end. Along x, L by H by D
  function container(b, hex, L, H, D, seed) {
    const h = L / 2, d = D / 2, dk = tone(hex, .72); b('metal', hex, (g) => boxAt(g, -h + .05, .05, -d + .05, h - .05, H - .04, d - .05), [1, 2.5]);
    b('plain', dk, (g) => { for (const x of [-h, h]) for (const z of [-d, d]) rbox(g, x, 0, z, x - Math.sign(x) * .16, H, z - Math.sign(z) * .16, 0, 0); for (const z of [-d, d]) { boxAt(g, -h + .1, 0, z, h - .1, .16, z - Math.sign(z) * .1); boxAt(g, -h + .1, H - .13, z, h - .1, H, z - Math.sign(z) * .12); } for (const x of [-h, h]) { boxAt(g, x, 0, -d + .1, x - Math.sign(x) * .1, .16, d - .1); boxAt(g, x, H - .13, -d + .1, x - Math.sign(x) * .12, H, d - .1); } }, [2, 2]);
    const e = seed < .5 ? 1 : -1; b('plain', tone(hex, .9), (g) => { for (const z of [-1, 1]) boxAt(g, e * (h - .09), .18, z * .02, e * (h - .02), H - .15, z * (d - .18)); }, [2, 2]); b('plain', CHROME, (g) => { for (const z of [-.62, -.2, .2, .62]) { const st = g.n; turn(g, [[.022, .2], [.022, H - .2]], 7); g.move(st, { x: e * (h - .005), z: z * (d - .1) }); boxAt(g, e * (h - .03), H * .42, z * (d - .1) - .11, e * (h + .02), H * .42 + .05, z * (d - .1) + .02); } }, [1, 1]);
  }

  // =====================================================================
  //  Tanks, barrels, boulders and spires (vcyl), from the outline of their blocks
  // =====================================================================
  function round(o, y0, y1, m, seed) {
    const H = y1 - y0;
    if (m === M_.METAL || m === M_.CBLUE || m === M_.CYEL || m === M_.CRED) {
      const hex = MATV[m].c, g = S.G(), rows = [[y0, -.02], [y0 + .08, -.02], [y0 + .1, .03], [y1 - .12, .03]]; rows.crease = .5; stack(g, o, rows); put('metal', hex, g, [1, 2.5]);
      const r = S.G(), n = max(2, Math.round(H / 1.1)); for (let i = 0; i <= n; i++) { const y = lerp(y0 + .06, y1 - .1, i / n), q = [[y - .055, .035], [y - .035, -.035], [y + .035, -.035], [y + .055, .035]]; q.crease = .4; stack(r, o, q); } const cap = [[y1 - .14, -.04], [y1 - .02, -.04], [y1, 0], [y1, .3], [y1 + .04, .36], [y1 + .05, .7]]; cap.crease = .5; stack(r, o, cap); put('plain', tone(hex, .82), r, [2, 2]); return;
    }
    // rock: a lumpy column, layered, wider at the foot and rounded over the top
    const hex = MATV[m].c, g = S.G(), n = max(3, Math.round(H / .42)), rows = [[y0 - .02, -.1]]; for (let k = 1; k < n; k++) { const t = k / n; rows.push([y0 + H * t, .02 + .05 * sin(k * 2.4 + seed * 9) - .06 * Math.pow(1 - t, 3)]); } rows.push([y1 - .12, .06], [y1 - .015, .24], [y1 + .02, .6]); rows.crease = -1;
    stack(g, o, rows, (x, y, z, nx, nz) => { const q = (noise(x * .9 + seed * 50, y * 1.1, z * .9) - .5) * .3 + (noise(x * 2.6, y * 2.4 + seed * 9, z * 2.6) - .5) * .12; return [x + nx * q, y + (y > y1 - .2 ? (noise(x * 1.7, 5, z * 1.7) - .5) * .12 : 0), z + nz * q]; });
    put(MATV[m].tex, hex, g, MATV[m].s, (x, y, z) => .8 + .34 * noise(x * 1.3 + 4, y * 2.2, z * 1.3) + .06 * sin(y * 9 + noise(x, 1, z) * 5));
  }

  // =====================================================================
  //  Buildings: frames in the openings, wall tops, roof edges, skirtings, corner boards, stair edges
  // =====================================================================
  // what a wall's woodwork (or stonework) is made of, by the wall: [frame colour, texture, shutters or none]
  const FR = {}; const fr = (m, c, t, sh) => { FR[m] = [c, t || 'plain', sh]; };
  fr(M_.PLANK, 0x8a5a35, 'plank'); fr(M_.DARKWOOD, 0xb98850, 'plank'); fr(M_.REDWOOD, 0xf3eee4, 'plank'); fr(M_.WHITEWOOD, 0x6b4a33, 'plank', 0x4f7f5a); fr(M_.SIDING, 0xf8f4ea, 'plank', 0xe08a4a); fr(M_.GREENWALL, 0xf3eee4, 'plank'); fr(M_.BRICK, 0xd9d2c4, 'concrete'); fr(M_.CONCRETE, 0x8b8a86); fr(M_.STONE, 0xd6cfc0, 'concrete');
  fr(M_.METAL, 0x6d747c); fr(M_.PANEL, 0x3f79bd); fr(M_.ICE, 0x7fb4d4); fr(M_.STUCCO, 0x7a5236, 'plank', 0x3f8f9a); fr(M_.PLASTER, 0x9c5a44, 'plank', 0x5f7f9a); fr(M_.SANDSTONE, 0xb98f5c, 'stone'); fr(M_.TRIM, 0x7d6250); fr(M_.TILE, 0x8fa6ad); fr(M_.CRED, 0x8f2f26); fr(M_.CBLUE, 0x27578f); fr(M_.CYEL, 0xb07f1c); fr(M_.CGRN, 0x2f7549);
  const CAP = Object.assign({}, FR, { [M_.BRICK]: [0xd9d2c4, 'concrete'], [M_.WHITEWOOD]: [0xc9bfae, 'plank'], [M_.STUCCO]: [0xc98f5e, 'concrete'], [M_.PLASTER]: [0xcdbfae, 'concrete'], [M_.PANEL]: [0x9fb4c4], [M_.CONCRETE]: [0xa7a49d, 'concrete'], [M_.STONE]: [0xd0c9bb, 'concrete'], [M_.REDROCK]: null, [M_.ROOF]: [0xa8412b], [M_.SLATE]: [0x4a5664] });
  // (u, v) in the plane of a wall to x, z. ax 0: the wall runs along x and is crossed along z; ax 1: the other way
  const HARD = new Uint8Array(256).fill(1); for (const m of [0, M_.WATER, M_.BARRIER, M_.LEAVES]) HARD[m] = 0;
  function* openings() {
    const F = {}, box = (c, t, ax, u0, y0, w0, u1, y1, w1, r, sk) => { const k = t + c, g = F[k] || (F[k] = { c, t, g: S.G() }); if (ax === 0) boxAt(g.g, u0, y0, w0, u1, y1, w1, r, sk); else boxAt(g.g, w0, y0, u0, w1, y1, u1, r, sk); };
    for (let ax = 0; ax < 2; ax++) {
      const su = ax ? W : 1, sw = ax ? 1 : W, at = (u, y, w) => vox[y * WW + w * sw + u * su], S_ = (u, y, w) => HARD[at(u, y, w)] === 1, thin = (u, y, w) => S_(u, y, w) && !S_(u, y, w - 1) && !S_(u, y, w + 1);
      for (let w = 1; w < W - 1; w++, w % 12 || (yield)) for (let y = 1; y < HY - 2; y++) for (let u = 1; u < W - 1; u++) {   // (every place looked up below is inside the map)
        if (S_(u, y, w) || !thin(u - 1, y, w) || !S_(u, y - 1, w)) continue; let u1 = u, y1 = y, ok = true; while (u1 < W - 1 && u1 - u < 7 && !S_(u1, y, w)) u1++; if (!thin(u1, y, w)) continue; while (y1 < HY - 1 && y1 - y < 10 && !S_(u, y1, w)) y1++; if (!S_(u, y1, w)) continue;
        for (let a = u; a < u1 && ok; a++) { if (!S_(a, y1, w) || !S_(a, y - 1, w)) ok = false; for (let b = y; b < y1 && ok; b++) if (S_(a, b, w) || S_(a, b, w - 1) || S_(a, b, w + 1)) ok = false; } for (let b = y; b < y1 && ok; b++) if (!thin(u - 1, b, w) || !thin(u1, b, w)) ok = false; if (!ok) continue;
        const m = at(u - 1, y, w), f = FR[m]; if (!f) continue; const [c, t, sh] = f, win = !S_(u, y - 1, w - 1) && !S_(u, y - 1, w + 1), a0 = u, a1 = u1, b0 = y * .5, b1 = y1 * .5, p = .045, k = .13, j = .035;
        const lin = !S_(u, y1, w - 1) && !S_(u, y1, w + 1);   // (a lintel with a ceiling behind it gets no board that would stick into the slab)
        box(c, t, ax, a0 - k, b0, w - p, a0 + j, b1 - j, w + 1 + p, 0, ENDS); box(c, t, ax, a1 - j, b0, w - p, a1 + k, b1 - j, w + 1 + p, 0, ENDS); box(c, t, ax, a0 - k - .03, b1 - j, w - p - (lin ? .02 : 0), a1 + k + .03, b1 + (lin ? .15 : .04), w + 1 + p + (lin ? .02 : 0)); if (win) box(c, t, ax, a0 - k - .05, b0 - .1, w - p - .055, a1 + k + .05, b0 + .035, w + 1 + p + .055);
        if (win && sh && u1 - u <= 2) for (const s of [-1, 1]) { const o = ax ? [w + s, u] : [u, w + s]; if (X.covered(o[0], y, o[1])) continue; for (const e of [-1, 1]) { const q = e < 0 ? u - 1 : u1; if (!(S_(q, y, w) && S_(q, y1 - 1, w))) continue; const z = s < 0 ? w - .05 : w + 1, x0 = e < 0 ? a0 - k - .44 : a1 + k, x1 = x0 + .44; box(sh, 'plank', ax, x0 + .02, b0 - .04, z, x1 - .02, b1 + .05, z + .05, 0, ax ? [s > 0 ? 1 : 0] : [s > 0 ? 5 : 4]); for (let i = 0; i < 4; i++) box(tone(sh, .78), 'plank', ax, x0 + .08, lerp(b0 + .05, b1 - .04, (i + .15) / 4), z - (s < 0 ? .014 : 0), x1 - .08, lerp(b0 + .05, b1 - .04, (i + .65) / 4), z + .05 + (s > 0 ? .014 : 0), 0, ax ? [s > 0 ? 1 : 0, 4, 5] : [s > 0 ? 5 : 4, 0, 1]); } }
      }
    }
    for (const k in F) { yield; put(F[k].t, F[k].c, F[k].g, [2, 2]); }
  }
  // long thin pieces laid along rows of blocks: test(u, y, w) says where, piece(u0, u1, y, w, m, ax) draws one
  function* rows(test, piece) { for (let ax = 0; ax < 2; ax++) { const at = (a, b, c) => (ax ? vget(c, b, a) : vget(a, b, c)), su = ax ? W : 1, sw = ax ? 1 : W; for (let y = 1; y < HY - 1; y++, y % 6 || (yield)) for (let w = 0; w < W; w++) for (let u = 0; u < W; u++) { if (vox[y * WW + w * sw + u * su] === 0) continue; const m = test(at, u, y, w, ax); if (!m) continue; let e = u + 1; while (e < W && test(at, e, y, w, ax) === m) e++; piece(u, e, y, w, m, ax); u = e - 1; } } }   // (test says no to an empty place, so those are passed over)
  const S1 = (m) => m !== 0 && m !== M_.WATER && m !== M_.BARRIER && m !== 255;
  function* wallTops() {
    const F = {}, box = (c, t, ax, u0, y0, w0, u1, y1, w1, r) => { const k = t + c, g = F[k] || (F[k] = { c, t, g: S.G() }); if (ax === 0) boxAt(g.g, u0, y0, w0, u1, y1, w1, r); else boxAt(g.g, w0, y0, u0, w1, y1, u1, r); };
    // a coping along the top of every wall, fence and rail one block thick
    yield* rows((at, u, y, w, ax) => { const m = at(u, y, w); if (!S1(m) || !CAP[m] || S1(at(u, y + 1, w)) || S1(at(u, y, w - 1)) || S1(at(u, y, w + 1))) return 0; if (hid[ax ? vIdx(w, y, u) : vIdx(u, y, w)]) return 0; const run = S1(at(u - 1, y, w)) || S1(at(u + 1, y, w)); return run ? m : 0; }, (u0, u1, y, w, m, ax) => {
      if (u1 - u0 < 2) return; const [c, t] = CAP[m]; if (!ax) { const more = (u) => vget(u, y, w) === m && !S1(vget(u, y + 1, w)) && !(S1(vget(u, y, w - 1)) && S1(vget(u, y, w + 1))); if (more(u0 - 1)) u0--; if (more(u1)) u1++; } box(c, t || 'plain', ax, u0 - .04, y * .5 + .42, w - .055, u1 + .04, y * .5 + .54, w + 1.055, .02); });
    // roofs: every step of tiles ends in a rounded nose, with tiles running up from it
    const T = {}; for (const s of [-1, 1]) yield* rows((at, u, y, w) => { const m = at(u, y, w); return (m === M_.ROOF || m === M_.SLATE) && !S1(at(u, y + 1, w)) && !S1(at(u, y, w + s)) && !S1(at(u, y - 1, w + s) && 0) && S1(at(u, y + 1, w - s)) && at(u, y + 1, w - s) === m ? m : 0; }, (u0, u1, y, w, m, ax) => {
      const c = MATV[m].c, k = 'plain' + tone(c, .86), g = F[k] || (F[k] = { c: tone(c, .86), t: 'plain', g: S.G() }), e = s > 0 ? w + 1 : w, yt = y * .5 + .5; if (ax === 0) boxAt(g.g, u0 - .03, yt - .12, e - .07, u1 + .03, yt + .03, e + .07, .03); else boxAt(g.g, e - .07, yt - .12, u0 - .03, e + .07, yt + .03, u1 + .03, .03);
      const q = T[m] || (T[m] = S.G()); for (let i = 0; i < (u1 - u0) * 2; i++) { const st = q.n, r = .15; for (const [z, h] of [[.05, .02], [-1.02, .1]]) for (const [a, b, nx, ny] of [[-r, 0, -.8, .6], [-r * .55, .085, -.45, .9], [r * .55, .085, .45, .9], [r, 0, .8, .6]]) q.v(a, b + h, z, nx, ny, 0); for (let j = 0; j < 3; j++) q.q(st + j, st + j + 1, st + j + 5, st + j + 4); q.move(st, ax === 0 ? { x: u0 + .25 + i * .5, y: yt - .03, z: e, ry: s > 0 ? 0 : PI } : { x: e, y: yt - .03, z: u0 + .25 + i * .5, ry: s > 0 ? PI / 2 : -PI / 2 }); }
    });
    for (const m in T) { yield; put('plain', MATV[m].c, T[m], [1, 1], (x, y, z) => .84 + .26 * rnd(floor(x * 2 + .01), floor(y * 2 + .5), floor(z * 2 + .01))); }
    for (const k in F) { yield; put(F[k].t, F[k].c, F[k].g, [2, 2]); }
  }
  // a building's outside: a skirting, a moulded band at each floor, boards down the corners
  function shell(o) {
    const { x0, z0, x1, z1, stories, wall, trim } = o, f = FR[wall] || FR[M_.CONCRETE], SH = 6, F = [S.G(), S.G()], P = (g, ax, u0, y0, w0, u1, y1, w1, r, sk) => (ax === 0 ? boxAt(g, u0, y0, w0, u1, y1, w1, r, sk) : boxAt(g, w0, y0, u0, w1, y1, u1, r, sk));
    const tc = trim ? MATV[trim].c : null, tt = trim ? MATV[trim].tex : null, top = G + stories * SH;
    for (const [ax, w, s] of [[0, z0, -1], [0, z1, 1], [1, x0, -1], [1, x1, 1]]) {
      const a0 = ax ? z0 : x0, a1 = ax ? z1 : x1, at = (u, y, v) => (ax ? vget(v, y, u) : vget(u, y, v)), e = s > 0 ? w + 1 : w, run = (y, m, fn) => { for (let u = a0; u <= a1; u++) { const ok = (v) => v <= a1 && at(v, y, w) === m && !S1(at(v, y, w + s)); if (!ok(u)) continue; let k = u + 1; while (ok(k)) k++; fn(u, k); u = k - 1; } };
      run(G, wall, (u, k) => P(F[0], ax, u - (u === a0 ? .05 : 0), GY, e - .05, k + (k > a1 ? .05 : 0), GY + .24, e + s * .05, 0, [3]));
      if (trim) for (let k = 1; k <= stories; k++) run(G + k * SH - 1, trim, (u, q) => { const y = (G + k * SH - 1) * .5; P(F[1], ax, u - (u === a0 ? .05 : 0), y + .04, e - .05, q + (q > a1 ? .05 : 0), y + .4, e + s * .05, 0); P(F[1], ax, u - (u === a0 ? .1 : 0), y + .38, e - .05, q + (q > a1 ? .1 : 0), y + .5, e + s * .1); });
    }
    for (const [cx, sx] of [[x0, -1], [x1, 1]]) for (const [cz, sz] of [[z0, -1], [z1, 1]]) {
      let ok = true; for (let y = G; y < top - 1; y++) if (!S1(vget(cx, y, cz)) || S1(vget(cx + sx, y, cz)) || S1(vget(cx, y, cz + sz))) ok = false; if (!ok) continue; const px = sx > 0 ? cx + 1 : cx, pz = sz > 0 ? cz + 1 : cz, b = wall === M_.BRICK || wall === M_.STONE || wall === M_.CONCRETE;
      if (b) { for (let y = 0, i = 0; y < (top - G) * .5 - .1; y += .5, i++) { const l = i % 2 ? .52 : .32, q = i % 2 ? .32 : .52; boxAt(F[0], px + sx * .035, GY + y + .02, pz + sz * .035, px - sx * l, GY + y + .48, pz - sz * q, 0, [sx > 0 ? 1 : 0, sz > 0 ? 5 : 4]); } } else boxAt(F[0], px + sx * .035, GY, pz + sz * .035, px - sx * .16, GY + (top - G) * .5, pz - sz * .16, 0, [2, 3]);
    }
    if (F[0].n) put(f[1], f[0], F[0], [2, 2]); if (F[1].n) put(tt, tc, F[1], MATV[trim].s);
  }
  function stairEdge(o) {
    const { x, z, dx, dz, y0, n, w, m, down } = o, D = MATV[m] || MATV[M_.CONCRETE], g = S.G(), px = dz ? 1 : 0, pz = dx ? 1 : 0;
    for (let k = 1; k <= n; k++) { const y = down ? y0 - k - 1 : y0 + k - 1, cx = x + dx * (k - 1), cz = z + dz * (k - 1), f = down ? 1 : -1, yt = (y + 1) * .5; let a = -1, b = -1; for (let s = 0; s < w; s++) { const X0 = cx + px * s, Z0 = cz + pz * s; if (S1(vget(X0, y, Z0)) && air(X0, y + 1, Z0) && air(X0 + dx * f, y, Z0 + dz * f)) { if (a < 0) a = s; b = s + 1; } } if (a < 0) continue;
      if (dx) { const e = dx * f > 0 ? cx + 1 : cx; boxAt(g, e - .05, yt - .09, cz + a + .01, e + .04, yt + .022, cz + b - .01); } else { const e = dz * f > 0 ? cz + 1 : cz; boxAt(g, cx + a + .01, yt - .09, e - .05, cx + b - .01, yt + .022, e + .04); } }
    if (g.n) put('plain', tone(D.c, .78), g, [2, 2]);
  }
  // the wall round the map: a pier every six metres and a coping
  function boundary(h, m) {
    const f = CAP[m] || [tone(MATV[m].c, 1.1), MATV[m].tex], g = S.G(), y1 = GY + h * .5, sq = (x0, z0, x1, z1) => boxAt(g, x0, GY - .02, z0, x1, y1 + .1, z1);
    for (let i = 3; i < W - 1; i += 6) for (const e of [1, W - 1]) { const s = e === 1 ? 1 : -1, ok = (x, z, x2, z2) => vget(x, G, z) === m && vget(x, G + h - 1, z) === m && air(x2, G, z2) && air(x2, G + h - 1, z2) && air(x2, G + 2, z2), c = e === 1 ? 0 : W - 1; if (ok(i, c, i, c + s)) sq(i + .1, e - s * .3, i + .9, e + s * .09); if (ok(c, i, c + s, i)) sq(e - s * .3, i + .1, e + s * .09, i + .9); }
    if (g.n) put(MATV[m].tex, tone(MATV[m].c, m === M_.REDROCK ? .92 : 1.12), g, MATV[m].s);
  }

  // =====================================================================
  //  Lamps
  // =====================================================================
  function* lamps(list) {
    const g = S.G(), post = []; for (const [x, y, z] of list) {
      let n = 0; while (vget(x, y - 1 - n, z) === M_.TRIM) n++; if (n >= 4 && air(x + 1, y - 1, z) && air(x - 1, y - 1, z) && air(x, y - 1, z + 1) && air(x, y - 1, z - 1)) { post.push([x, y, z, n]); continue; }
      for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { if (!air(x + dx, y + dy, z + dz)) continue; const p = .035, L = (a, b, c) => vget(x + a, y + b, z + c) === M_.LAMP;
        const c = [x + .5 + dx * .5, y * .5 + .25 + dy * .25, z + .5 + dz * .5], bar = (u0, v0, u1, v1) => { if (dy) boxAt(g, c[0] + u0, c[1] - p, c[2] + v0, c[0] + u1, c[1] + .02, c[2] + v1); else if (dx) boxAt(g, c[0] - (dx > 0 ? .02 : p), c[1] + v0, c[2] + u0, c[0] + (dx > 0 ? p : .02), c[1] + v1, c[2] + u1); else boxAt(g, c[0] + u0, c[1] + v0, c[2] - (dz > 0 ? .02 : p), c[0] + u1, c[1] + v1, c[2] + (dz > 0 ? p : .02)); };
        const h = dy ? .5 : .25, uA = dy || dz ? [1, 0, 0] : [0, 0, 1], vA = dy ? [0, 0, 1] : [0, 1, 0]; if (!L(-uA[0], -uA[1], -uA[2])) bar(-.5, -h, -.42, h); if (!L(...uA)) bar(.42, -h, .5, h); if (!L(-vA[0], -vA[1], -vA[2])) bar(-.5, -h, .5, -h + .07); if (!L(...vA)) bar(-.5, h - .07, .5, h); bar(-.02, -h, .02, h); }
    }
    if (g.n) put('plain', 0x4a4650, g, [1, 1]);
    for (const [x, y, z, n] of post) {   // a street lamp: a moulded post and a lantern
      yield;
      const b = board(x + .5, 0, z + .5), yb = (y - n) * .5, yt = y * .5, I = 0x3f4a4a, sq = (r, k) => outline([[-r, -r], [r, -r], [r, r], [-r, r]], k, 3);
      b('plain', I, (g) => { const q = [[yb, 0], [yb + .34, 0], [yb + .4, .06], [yb + .5, .1], [yb + .56, .05], [yb + .64, .11], [yb + .8, .13], [yt - .5, .15], [yt - .42, .08], [yt - .34, .08], [yt - .26, .14], [yt - .08, .03], [yt, .02]]; q.crease = .55; stack(g, sq(.5, .14), q); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + .39, st = g.n; boxAt(g, -.03, yb + .86, .34, .03, yt - .55, .385); g.move(st, { ry: a }); } }, [1, 1]);
      b('lamp', 0xffffff, (g) => { const q = [[yt + .02, .1], [yt + .48, .05]]; stack(g, sq(.5, .05), q); }, [1, 1]);
      b('plain', I, (g) => { for (const a of [-1, 1]) for (const c of [-1, 1]) boxAt(g, a * .5, yt, c * .5, a * .42, yt + .5, c * .42, .01); const q = [[yt + .48, -.05], [yt + .56, -.05], [yt + .6, .06], [yt + .8, .34], [yt + .86, .42], [yt + .98, .43], [yt + 1.0, .47]]; q.crease = .5; stack(g, sq(.5, .05), q); }, [1, 1]);
    }
  }

  // =====================================================================
  //  On the ground: tufts of grass, flowers, pebbles. Low enough to hide nothing
  // =====================================================================
  function* ground() {
    let tuft = S.G(), dry = S.G(); const tufts = [tuft], dries = [dry], pet = S.G(), mid = S.G(), peb = S.G(); let n = 0;
    const blade = (g, x, y, z, a, h, w, lean) => { const c = cos(a), s = sin(a), N = [s * .3, .95, -c * .3], A = [x - c * w, y, z - s * w], B = [x + c * w, y, z + s * w], C = [x + s * lean, y + h, z - c * lean], v = (p) => g.v(...p, ...N), a1 = v(A), b1 = v(B), c1 = v(C); g.t(a1, b1, c1); g.t(a1, c1, b1); };
    for (let z = 1; z < W - 1; z++) { if (z % 6 === 0) { yield; if (tuft.n > 3000) tufts.push(tuft = S.G()); if (dry.n > 3000) dries.push(dry = S.G()); } for (let x = 1; x < W - 1; x++) {   // (the grass is kept in a few lots, so none takes long to add)
      let y = -1; for (let k = G + 9; k >= G - 5; k--) if (S1(vget(x, k, z))) { y = k; break; } if (y < 0 || X.covered(x, y + 1, z)) continue; let flat = 0; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (S1(vget(x + dx, y, z + dz)) && !S1(vget(x + dx, y + 1, z + dz))) flat++; if (flat < 3) continue; const m = vget(x, y, z), r = rnd(x, 77, z), gy = (y + 1) * .5; if (vget(x, y + 1, z) !== 0) continue;
      const near = S1(vget(x + 1, y + 1, z)) || S1(vget(x - 1, y + 1, z)) || S1(vget(x, y + 1, z + 1)) || S1(vget(x, y + 1, z - 1));
      if (m === M_.GRASS && r < (near ? .42 : .12)) { const px = x + .2 + rnd(x, 1, z) * .6, pz = z + .2 + rnd(x, 2, z) * .6; for (let i = 0; i < 5; i++) blade(tuft, px + (rnd(x, i, z) - .5) * .28, gy, pz + (rnd(z, i, x) - .5) * .28, rnd(x + i, 3, z) * TAU, .13 + rnd(x, i + 9, z) * .13, .016, (rnd(x, i, z + 5) - .5) * .16);
        if (!near && r < .045) for (let f = 0; f < 3; f++) { const fx = px + (rnd(f, x, z) - .5) * .5, fz = pz + (rnd(f, z, x) - .5) * .5, h = .14 + rnd(f, x, z + 1) * .08, st = pet.n; blade(tuft, fx, gy, fz, f, h, .008, 0); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU, c = pet.v(0, 0, 0, 0, 1, 0), p = pet.v(cos(a - .5) * .05, .014, sin(a - .5) * .05, 0, 1, 0), q = pet.v(cos(a) * .068, .02, sin(a) * .068, 0, 1, 0), t = pet.v(cos(a + .5) * .05, .014, sin(a + .5) * .05, 0, 1, 0); pet.q(c, t, q, p); } pet.move(st, { x: fx, y: gy + h, z: fz, rx: .3 }); const s2 = mid.n; turn(mid, [[.02, 0], [.014, .016], [0, .02]], 5); mid.move(s2, { x: fx, y: gy + h + .004, z: fz, rx: .3 }); } }
      else if ((m === M_.SAND || m === M_.DIRT) && r < (near ? .22 : .05) && y > G - 5) { const px = x + .5, pz = z + .5; for (let i = 0; i < 8; i++) blade(dry, px + (rnd(x, i, z) - .5) * .2, gy, pz + (rnd(z, i, x) - .5) * .2, rnd(x + i, 3, z) * TAU, .16 + rnd(x, i + 9, z) * .16, .012, (rnd(x, i, z + 5) - .5) * .3); }
      if ((m === M_.SAND || m === M_.DIRT || m === M_.GRASS || m === M_.SANDSTONE || m === M_.STONE) && rnd(x, 5, z) < (near ? .2 : .035)) for (let i = 0; i < 2; i++) { const st = peb.n, k = .05 + rnd(x, i, z + 2) * .08; const o = Array.from({ length: 6 }, (_, q) => { const a = q / 6 * TAU, l = k * (.85 + .4 * rnd(q, x + i, z)); return [cos(a) * l, sin(a) * l * .8]; }), w = [[0, 0], [k * .5, k * .02], [k * .8, k * .4]]; w.crease = .6; w.dome = k * .06; stack(peb, o, w); peb.move(st, { x: x + .15 + rnd(i, x, z) * .7, y: gy - .012, z: z + .15 + rnd(i, z, x) * .7, ry: rnd(i, x, z) * 6 }); }
      n++;
    } }
    for (const g of tufts) { yield; put('low', 0x4f9438, g, [1, 1], (x, y) => .82 + 1.6 * (y * 2 % 1) * .5); } for (const g of dries) { yield; put('low', 0xb59a58, g, [1, 1]); } yield; if (pet.n) put('low', 0xffffff, pet, [1, 1], (x, y, z) => 1.05); if (mid.n) put('low', 0xffc22e, mid, [1, 1]); yield; if (peb.n) put('low', X.mapPebble(), peb, [1, 1], (x, y, z) => .85 + .3 * rnd(x * 3, 1, z * 3));
  }

  // =====================================================================
  //  Finding things and planning
  // =====================================================================
  const hide = (b) => { for (let y = b[1]; y <= b[4]; y++) for (let z = b[2]; z <= b[5]; z++) for (let x = b[0]; x <= b[3]; x++) hid[vIdx(x, y, z)] = 1; };
  const whole = (b) => { for (let y = b[1]; y <= b[4]; y++) for (let z = b[2]; z <= b[5]; z++) for (let x = b[0]; x <= b[3]; x++) if (vget(x, y, z) !== b[6] || hid[vIdx(x, y, z)]) return false; return true; };
  const mir = (b) => [W - 1 - b[3], b[1], W - 1 - b[5], W - 1 - b[0], b[4], W - 1 - b[2], b[6]];
  // whole boxes of one material: each block not taken yet starts the biggest box it can
  function boxes(m, minY, fn) {
    const seen = new Set(), is = (a, b, c) => { if (vget(a, b, c) !== m) return false; const i = vIdx(a, b, c); return !seen.has(i) && !hid[i]; };
    for (let at = vox.indexOf(m, minY * WW); at >= 0; at = vox.indexOf(m, at + 1)) {
      const y = floor(at / WW), z = floor(at / W) % W, x = at % W; if (!is(x, y, z)) continue; let x1 = x, z1 = z, y1 = y; while (is(x1 + 1, y, z)) x1++; grow: for (;;) { for (let a = x; a <= x1; a++) if (!is(a, y, z1 + 1)) break grow; z1++; } up: for (;;) { for (let c = z; c <= z1; c++) for (let a = x; a <= x1; a++) if (!is(a, y1 + 1, c)) break up; y1++; }
      for (let b = y; b <= y1; b++) for (let c = z; c <= z1; c++) for (let a = x; a <= x1; a++) seen.add(vIdx(a, b, c)); fn([x, y, z, x1, y1, z1, m]);
    }
  }
  const walled = (B) => { const own = new Set(B.map((q) => q[0] + ',' + q[2])); return B.some((q) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => { const x = q[0] + dx, z = q[2] + dz; if (own.has(x + ',' + z)) return false; for (let y = q[1]; y <= q[4]; y++) if (!S1(vget(x, y, z))) return false; return true; })); };
  function* plan() {
    hid.fill(0); jobs = []; const todo = (kind, fn) => jobs.push([kind, fn]);
    for (const r of recs) {
      if (r.kind === 'building') { todo('shell', () => shell(r.o)); continue; } if (r.kind === 'stairs') { todo('stairs', () => stairEdge(r.o)); continue; } if (r.kind === 'wall') { todo('boundary', () => boundary(r.o.h, r.o.m)); continue; }
      let B = r.boxes; if (!B.length) continue;
      // a tree may have lost some leaves to a wall, or share some with its neighbour: what is left makes its crown
      if (r.kind === 'tree') { if (!whole(B[0])) continue; const n = B.length; B = B.filter((q, i) => !i || vget(q[0], q[1], q[2]) === M_.LEAVES); if (B.length < n * .5) continue; } else if (!B.every(whole)) continue;
      if (r.kind === 'round' && X.small() && walled(B)) continue;   // (a small arena's wall runs through it: rounding it would leave gaps in the wall)
      B.forEach(hide); let x0 = 99, y0 = 99, z0 = 99, x1 = 0, y1 = 0, z1 = 0; for (const b of B) { x0 = min(x0, b[0]); y0 = min(y0, b[1]); z0 = min(z0, b[2]); x1 = max(x1, b[3] + 1); y1 = max(y1, b[4] + 1); z1 = max(z1, b[5] + 1); } const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, ry = (r.o.turn || 0) + (r.m ? PI : 0), b = board(cx, y0 * .5, cz, ry), seed = rnd(x0, y0, z0);
      if (r.kind === 'tree') { const t = B[0]; todo('tree', function* () { tree(t[0] + .5, t[2] + .5, t[1] * .5, t[4] * .5 + .5, x0); yield; yield* crown(r.leaves, tone(0x58a544, .92 + seed * .2)); }); r.leaves = []; for (const q of B.slice(1)) for (let y = q[1]; y <= q[4]; y++) for (let z = q[2]; z <= q[5]; z++) for (let x = q[0]; x <= q[3]; x++) r.leaves.push([x, y, z]); }
      else if (r.kind === 'palm') { const t = B[0]; todo('palm', () => palmTree(t[0] + .5, t[2] + .5, t[1] * .5, t[4] * .5 + .5, x0)); } else if (r.kind === 'cactus') todo('cactus', () => cactusAt(B, x0)); else if (r.kind === 'car') todo('car', () => car(b, r.o.hex, seed * .1)); else if (r.kind === 'bus') todo('bus', () => bus(b, r.o.hex, r.o.turn ? z1 - z0 : x1 - x0, (y1 - y0) * .5)); else if (r.kind === 'tractor') todo('tractor', () => tractor(b)); else if (r.kind === 'tipper') todo('tipper', () => tipper(b, r.o.hex));
      else if (r.kind === 'round') todo('round', () => round(footprint(B.map((q) => [q[0], q[2]]), B.length > 14 ? 1 : 2), B[0][1] * .5, B[0][4] * .5 + .5, B[0][6], seed));
    }
    yield;
    // crates, each a metre (or half a metre) high; whole stacks of hay; sandbags; containers; lamps
    const cr = [], la = []; for (let z = 0; z < W; z++) for (let x = 0; x < W; x++) for (let y = 1; y < HY; y++) { const m = vox[y * WW + z * W + x]; if (m === 0) continue; if (m === M_.LAMP) la.push([x, y, z]); if (m !== M_.CRATE) continue; let h = 1; while (vget(x, y + h, z) === M_.CRATE) h++; for (let k = 0; k < h; k += 2) cr.push([x, y + k, z, min(2, h - k)]); y += h; } for (const [x, y, z, h] of cr) hide([x, y, z, x, y + h - 1, z]); todo('crates', () => crates(cr));
    yield; boxes(M_.HAY, G, (b) => { if (b[4] - b[1] < 1 && b[3] - b[0] > 2) return; hide(b); todo('hay', () => hayStack(b)); }); boxes(M_.SANDBAG, G, (b) => { hide(b); todo('sandbags', () => sandbags(b)); });
    yield; for (const m of [M_.CRED, M_.CBLUE, M_.CYEL, M_.CGRN]) boxes(m, G, (b) => { const w = b[3] - b[0] + 1, d = b[5] - b[2] + 1, h = b[4] - b[1] + 1; if (h !== 5 || min(w, d) !== 2 || max(w, d) < 4) return; hide(b); todo('container', () => container(board((b[0] + b[3] + 1) / 2, b[1] * .5, (b[2] + b[5] + 1) / 2, d > w ? PI / 2 : 0), MATV[m].c, max(w, d), h * .5, 2, rnd(b[0], b[1], b[2]))); });
    for (const [x, y, z] of la) { let n = 0; while (vget(x, y - 1 - n, z) === M_.TRIM) n++; if (n >= 4 && air(x + 1, y - 1, z) && air(x - 1, y - 1, z) && air(x, y - 1, z + 1) && air(x, y - 1, z - 1)) hide([x, y - n, z, x, y, z]); } todo('lamps', () => lamps(la));
    todo('openings', openings); todo('wallTops', wallTops); todo('ground', ground);
  }
  const count = {};   // triangles by kind of thing, for tests
  return {
    hid, plan, count, reset() { recs = []; jobs = []; hid.fill(0); },
    rec(kind, bx, o, mirrored) { recs.push({ kind, boxes: bx, o: o || {}, m: 0 }); if (!mirrored) return; const q = Object.assign({}, o); if (kind === 'building') Object.assign(q, { x0: W - 1 - o.x1, x1: W - 1 - o.x0, z0: W - 1 - o.z1, z1: W - 1 - o.z0 }); if (kind === 'stairs') { const px = o.dz ? o.w - 1 : 0, pz = o.dx ? o.w - 1 : 0; Object.assign(q, { x: W - 1 - o.x - px, z: W - 1 - o.z - pz, dx: -o.dx, dz: -o.dz }); } if (kind !== 'wall') recs.push({ kind, boxes: bx.map(mir), o: q, m: 1 }); },
    // Both of these stop now and then (yield) so the page can build a map a few milliseconds at a time (index.html). A map that is
    // given up halfway leaves nothing behind that the next one doesn't clear.
    * draw(o, l) { out = o; light = l; S.hi = true; for (const k in count) delete count[k]; for (const [k, f] of jobs) { tris = 0; const r = f(); if (r) yield* r; else yield; count[k] = (count[k] || 0) + tris; } out = light = null; jobs = []; },
  };
};
