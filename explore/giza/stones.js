/*
 * Explore, Giza: laying stones (see explore/ in README.md). Runs in the Web Worker after pyramids.js, before everything that is
 * built of blocks: the rooms inside, the temples, the tombs.
 */
(function (G) {
  'use strict';
  const EX = G.EX, L = EX.landmarks, K = G.ASKit, S = EX.surf, GZ = L.GIZA, clamp = K.clamp, noise = GZ.noise = (x, y) => K.vnoise(x + 700.5, y + 700.5) - 0.5;
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = v => Math.hypot(v[0], v[1], v[2]), add = (a, u, s, v, t) => [a[0] + u[0] * s + (v ? v[0] * t : 0), a[1] + u[1] * s + (v ? v[1] * t : 0), a[2] + u[2] * s + (v ? v[2] * t : 0)];

  /*
   * Flat pieces and walls of blocks, in map coordinates [x, y, h], each part of them (pre + part) a cell of its own.
   * lit(part, x, y, h, nx, ny, nz): how light it is there, worked out beforehand; none for what stands in the open.
   */
  GZ.mason = (T, pre, lit, R) => {
    const det = T.detail, step = det > 1 ? 0.5 : det > 0 ? 0.8 : 1.3, raws = {}, raw = id => raws[id] || (raws[id] = (T.cells[pre + id] = { w: new EX.Walls(), raw: new EX.Raw(2048) }).raw);
    // a flat piece from its corner o along U and V, seen from the side where U runs to the left when V runs up. t: its own colour.
    // slab: the same for floors, seen from the side where U runs to the right
    const patch = (part, o, U, V, key, t, off, st) => {
      const B = raw(part), lay = S.layer[key] || 0, z = S.SIZES[key] || 3, n = cross(V, U), ln = len(n) || 1, N = n.map(v => v / ln), lu = len(U), lv = len(V), a = lit ? Math.max(1, Math.ceil(lu / (st || step))) : 1, c = lit ? Math.max(1, Math.ceil(lv / (st || step))) : 1, ou = off ? off[0] : 0, ov = off ? off[1] : 0, g = [];
      for (let j = 0; j <= c; j++) for (let i = 0; i <= a; i++) { const p = add(o, U, i / a, V, j / c), s = lit ? lit(part, p[0], p[1], p[2], N[0], N[1], N[2]) : 1; g.push([p, t.map(v => clamp(v * s * 255, 0, 255)), (i / a * lu) / z + ou, (j / c * lv) / z + ov]); }
      const w = a + 1, V4 = q => B.v(q[0][0], q[0][2], -q[0][1], N[0], N[2], -N[1], q[2], q[3], lay, q[1][0], q[1][1], q[1][2]); for (let j = 0; j < c; j++) for (let i = 0; i < a; i++) { const k = j * w + i; V4(g[k]); V4(g[k + w]); V4(g[k + w + 1]); V4(g[k + 1]); }
    };
    const slab = (part, o, U, V, key, t, off, st) => patch(part, o, V, U, key, t, off, st);
    // the same, laid in blocks: rows of the heights in `rows` (along V), each block about l long, with thin dark joints
    const wall = (part, o, U, V, rows, l, key, tone, q) => {
      q = q || {}; const lu = len(U), lv = len(V), u = U.map(v => v / lu), v = V.map(s => s / lv), n = cross(v, u), sum = rows.reduce((a, c) => a + c, 0), g = q.gap === undefined ? 0.004 : q.gap; patch(part, add(o, n, -0.012 - (q.rough || 0) / 2), U, V, key, [0.16, 0.14, 0.12], null, 2);
      let y = 0; rows.forEach((r0, i) => { const h = r0 / sum * lv; let x = -(i % 2) * l * 0.5 * R(); while (x < lu - 0.02) { let w = l * (0.7 + 0.6 * R()), a = Math.max(0, x), c = Math.min(lu, x + w); if (lu - c < l * 0.3) c = lu; x = c; const t = tone(R), d = (R() - 0.5) * (q.rough || 0.006); if (c - a > 0.03 && !(q.skip && q.skip((a + c) / 2, y + h / 2))) patch(part, add(add(o, n, d), u, a + g, v, y + g), u.map(s => s * (c - a - 2 * g)), v.map(s => s * (h - 2 * g)), key, t, [R() * 5, R() * 5]); } y += h; });
    };
    return { patch, slab, wall, raw, cross, len, add };
  };

  // one worn block lying at x, y, turned by a (radians, from east), from h0 to h1: lx along, ly across, its corners knocked about by e
  GZ.block = (B, key, x, y, a, h0, h1, lx, ly, e, t, R, ends) => {
    const lay = S.layer[key], z = S.SIZES[key], c = Math.cos(a), s = Math.sin(a), j = () => (R() - 0.5) * 2 * e, ch = Math.min(0.16, (h1 - h0) * 0.16) * (0.5 + R()), P = [[-1, -1], [1, -1], [1, 1], [-1, 1]], at = (px, py, h) => [x + c * px - s * py, y + s * px + c * py, h], lo = P.map(p => at(p[0] * lx / 2 + j(), p[1] * ly / 2 + j(), h0)), hi = P.map((p, i) => at(p[0] * lx / 2 + j(), p[1] * ly / 2 + j(), h1 - ch + j() * 0.4)), tp = P.map((p, i) => [hi[i][0] + (x - hi[i][0]) * ch / (lx / 2) * 0.8, hi[i][1] + (y - hi[i][1]) * ch / (ly / 2) * 0.8, h1 + j() * 0.5]), ou = R() * 7, ov = R() * 7, C = k => t.map(v => clamp(v * k * 255, 0, 255));
    const beds = key === 'strata', topKey = beds ? 'bedrock' : key, layT = S.layer[topKey], zT = S.SIZES[topKey], face = (p, q, r, w, k0, k1, up) => { const n = cross([q[0] - p[0], q[1] - p[1], q[2] - p[2]], [w[0] - p[0], w[1] - p[1], w[2] - p[2]]), l = len(n) || 1, N = n.map(v => v / l), f = Math.abs(N[0]) > Math.abs(N[1]); [[p, k0], [q, k0], [r, k1], [w, k1]].forEach(([v, k]) => { const m = C(k); B.v(v[0], v[2], -v[1], N[0], N[2], -N[1], ((up || !f ? v[0] : v[1]) + ou) / (up ? zT : z), ((up ? v[1] : v[2]) + ov) / (up ? zT : z), up ? layT : lay, m[0], m[1], m[2]); }); };
    for (let i = 0; i < 4; i++) { if (ends && ends[i]) continue; const k = (i + 1) % 4; face(lo[i], lo[k], hi[k], hi[i], 0.8, 1.02); face(hi[i], hi[k], tp[k], tp[i], 1.02, 1.05); } face(tp[0], tp[1], tp[2], tp[3], 1.05, 1.05, true);
  };

  /*
   * A thick wall along a line on the map, of blocks that go right through it. o: { id, key, w: how thick, h(s, p): how high it still stands,
   * base(x, y): its foot, len, course: the size of a block, e: how worn, tone(R), seed, gone: share of the top course missing, open: no collision }
   */
  GZ.wallOf = (T, pts, o) => {
    const R = K.RNG(o.seed || 7), det = T.detail, B = (T.cells[o.id] || (T.cells[o.id] = { w: new EX.Walls(), raw: new EX.Raw(4096) })).raw, k = det > 1 ? 1 : det > 0 ? 1.3 : 1.9; let s0 = 0;
    for (let i = 1; i < pts.length; i++) {
      const p = pts[i - 1], q = pts[i], l = Math.hypot(q[0] - p[0], q[1] - p[1]), ux = (q[0] - p[0]) / l, uy = (q[1] - p[1]) / l, a = Math.atan2(uy, ux); let lo = 1e9; for (let s = 0; s <= l; s += 3) lo = Math.min(lo, o.base(p[0] + ux * s, p[1] + uy * s)); const ch = o.course * k; let top = 0; for (let s = 0; s <= l; s += 1) top = Math.max(top, o.h(s0 + s, [p[0] + ux * s, p[1] + uy * s]));
      for (let c = 0, h = lo - 0.3; h < lo + top; c++) { const hh = ch * (0.85 + 0.3 * R()); let s = -(c % 2) * o.len * 0.4 * R() - o.w * 0.35; while (s < l + o.w * 0.3) { const bl = o.len * k * (0.65 + 0.7 * R()), e = Math.min(l + o.w * 0.35, s + bl), m = (s + e) / 2, x = p[0] + ux * m, y = p[1] + uy * m, b = o.base(x, y), want = b + o.h(s0 + clamp(m, 0, l), [x, y]); s = e; if (h + hh * 0.6 > want + (R() - 0.5) * hh || h + hh < b - 0.4) continue; if (h + hh * 1.6 > want && R() < (o.gone || 0)) continue; GZ.block(B, o.key, x, y, a, h, h + hh, e - (m * 2 - e) - 0.03, o.w * (0.92 + 0.14 * R()), o.e || 0.09, o.tone(R), R); } h += hh; }
      if (!o.open) { const nx = -uy * (o.w / 2 - 0.1), ny = ux * (o.w / 2 - 0.1); let tp = 0; for (let k = 0; k < 9; k++) { const x = p[0] + ux * l * k / 8, y = p[1] + uy * l * k / 8; tp += (o.base(x, y) + o.h(s0 + l * k / 8, [x, y])) / 9; } const sw = (x0, y0, x1, y1) => T.solidWalls.push([x0, y0, x1, y1, -99, tp + 0.4]); if (o.w > 0.9) { const c = [[p[0] + nx - ux * 0.2, p[1] + ny - uy * 0.2], [q[0] + nx + ux * 0.2, q[1] + ny + uy * 0.2], [q[0] - nx + ux * 0.2, q[1] - ny + uy * 0.2], [p[0] - nx - ux * 0.2, p[1] - ny - uy * 0.2]]; c.forEach((v, j) => sw(...v, ...c[(j + 1) % 4])); if (o.w > 1.2) T.decks.push({ p: [c], h: tp }); } else sw(p[0], p[1], q[0], q[1]); }
      s0 += l;
    }
  };

  /*
   * A face of living rock along a line, seen from its left: soft beds worn back between hard ones. o: { id, top(x, y), foot(x, y),
   * key, tone: [r, g, b], deep: how much it has worn, back: how far the ground behind is made good, step, beds: how high one bed is, open,
   * sand: blown up against its foot, solid: [low, high] of what stops people }
   */
  GZ.cliff = (T, pts, o) => {
    const det = T.detail, A = EX.parts.along(pts, o.step || (det > 1 ? 0.9 : det > 0 ? 1.4 : 2.4)), key = o.key || 'strata', lay = S.layer[key], z = S.SIZES[key], B = (T.cells[o.id] || (T.cells[o.id] = { w: new EX.Walls(), raw: new EX.Raw(4096) })).raw, dp = o.deep === undefined ? 0.5 : o.deep, bd = o.beds || 1.7, col = [], t = o.tone || [0.95, 0.9, 0.82];
    A.forEach(p => { const x = p.x - p.nx * (o.back || 3), y = p.y - p.ny * (o.back || 3), hi = o.top(x, y, p), lo = o.foot(p.x, p.y, p), n = Math.max(2, Math.round((o.high || 9) / (det > 1 ? 0.42 : det > 0 ? 0.7 : 1.3))), c = []; for (let i = 0; i <= n; i++) { const f = i / n, h = lo - 0.3 + (hi - lo + 0.3) * f, v = (h + noise(p.s * 0.05, 3) * 1.4) / bd, w = v - Math.floor(v), bed = K.sstep(0.0, 0.25, w) * (1 - K.sstep(0.62, 0.98, w)), d = (bed - 0.6) * dp * (0.5 + 1.2 * K.vnoise(p.s * 0.11 + 9, Math.floor(v) * 3.7 + 40)) + noise(p.s * 0.21, h * 0.3) * dp * 1.5 + noise(p.s * 0.8, h * 1.1) * dp * 0.45 - f * dp * 0.9; c.push([p.x + p.nx * d, p.y + p.ny * d, h, 0.78 + 0.3 * bed + noise(p.s * 0.3, h * 0.5) * 0.25]); } c.hi = [x, y, hi - 0.02]; col.push(c); });
    const nr = (i, j) => { const a = col[Math.max(0, i - 1)], b = col[Math.min(col.length - 1, i + 1)], c = col[i], u = [b[j][0] - a[j][0], b[j][1] - a[j][1], b[j][2] - a[j][2]], q = c[Math.min(c.length - 1, j + 1)], r = c[Math.max(0, j - 1)], v = [q[0] - r[0], q[1] - r[1], q[2] - r[2]], n = cross(v, u), l = len(n) || 1; return n.map(k => k / l); };
    const V = (p, N, s, h) => { const c = t.map(v => clamp(v * p[3] * 255, 0, 255)); B.v(p[0], p[2], -p[1], N[0], N[2], -N[1], s / z, h / z, lay, c[0], c[1], c[2]); };
    for (let i = 1; i < col.length; i++) { const a = col[i - 1], b = col[i], s0 = A[i - 1].s, s1 = A[i].s; for (let j = 1; j < a.length; j++) { V(b[j - 1], nr(i, j - 1), s1, b[j - 1][2]); V(a[j - 1], nr(i - 1, j - 1), s0, a[j - 1][2]); V(a[j], nr(i - 1, j), s0, a[j][2]); V(b[j], nr(i, j), s1, b[j][2]); }
      const e = a.length - 1, up = [0, 0, 1], l2 = S.layer.bedrock, z2 = S.SIZES.bedrock; [b[e], a[e], a.hi, b.hi].forEach(p => B.v(p[0], p[2], -p[1], 0, 1, 0, p[0] / z2, p[1] / z2, l2, 178, 176, 180)); if (!o.open) T.solidWalls.push([A[i - 1].x, A[i - 1].y, A[i].x, A[i].y, ...(o.solid || [])]);
      if (o.sand && det > 0) { const D = S.layer.desert, zd = S.SIZES.desert, up = p => clamp(noise(p.s * 0.09, 6) * 2.2 + 0.7, 0.1, 1.5), ft = (p, d, h) => { const x = p.x + p.nx * d, y = p.y + p.ny * d, l = Math.hypot(p.nx * 0.35, p.ny * 0.35, 1); B.v(x, T.ground(x, y) + h, -y, p.nx * 0.35 / l, 1 / l, -p.ny * 0.35 / l, x / zd, y / zd, D, 192, 189, 190); }; ft(A[i], 0.8 + up(A[i]) * 2.6, -0.03); ft(A[i - 1], 0.8 + up(A[i - 1]) * 2.6, -0.03); ft(A[i - 1], -0.8, up(A[i - 1]) * 1.25); ft(A[i], -0.8, up(A[i]) * 1.25); } }
  };
})(typeof self !== 'undefined' ? self : this);
